// Development-only reliability/security audit of the actual scenario bridge.
// Every relay request is redirected to an in-process loopback HTTP double.
// Two separate desktop bridge processes use separate content caches and
// identities. No remote relay, uploaded scenario or external service.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {createServer as http} from 'node:http'
import {createServer as tcp} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {deserialize,serialize} from 'node:v8'
import {registerV6Cases} from './scenario_v6_peer_cases.mjs'
import {registerV7Cases} from './scenario_v7_peer_cases.mjs'
import {registerV5Cases,scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
import {registerConfiguredTemplateCase} from './scenario_template_config_peer_case.mjs'

const backend=resolve(process.argv[2]||fileURLToPath(new URL('..',import.meta.url)))
const engine=name=>import(pathToFileURL(join(backend,'engine',name+'.mjs')).href)
const {canonicalScenario,hashPrefix,scenarioAnnouncement}=await engine('scenario_data')
const {encode:encodeRoom,roomToken}=await engine('lobby')
const {mark:civMark}=await engine('civs')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const waitFor=async(fn,label,ms=12000)=>{
 const end=Date.now()+ms
 do{const hit=fn();if(hit)return hit;await sleep(10)}while(Date.now()<end)
 throw Error('Timed out: '+label)
}
let serial=0
const clients=new Set(),relays=new Set()
const temp=mkdtempSync(join(fileURLToPath(new URL('..',import.meta.url)),'.scenario-qa-'))
const fail=[],only=process.env.AON_SCENARIO_CASE||''
let ran=0
const scenarioBase=()=>{
 return {format:'age-of-nukes-scenario',version:1,name:'River Market QA',template:{map:'sapphire-coast',size:'small',seed:417},
  rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:15,reveal:2,speed:1},
  seats:[
   {civ:'builtin:france',team:1,color:4,bot:false,stock:[550,500,450,25,700],era:0},
   {civ:'builtin:united-states',team:2,color:7,bot:false,stock:[620,540,480,35,750],era:1},
   {civ:'builtin:germany',team:3,color:9,bot:true,stock:null,era:null}
  ],terrain:[],resources:[]}
}
const clone=o=>structuredClone(o)
const changed=s=>{const o=clone(s);o.seats[0].stock[0]++;return o}
const conflictHash=h=>h.slice(0,40)+(h.slice(40)==='f'.repeat(24)?'e':'f').repeat(24)
function fakeRelay({maxCap=8,chatLines=30}={}){
 const rooms=new Map(),log=[],faults=[]
 let count=0,orderMode='',clock=Date.now()
 const view=(r,seat=0)=>({name:r.title,code:r.code,cap:r.cap,map:0,
  // Deliberately stale civilization numbers: the canonical scenario
  // decides seat nation and color, not mutable relay metadata.
  players:r.members.map((m,i)=>({name:m.name,civ:r.title.includes(" !")?(m.civ+5)%9:m.civ,ready:i===0||m.ready===true,...r.title.includes(" !")?{team:0,color:(i+2)%12}:{}})),
  chat:r.chat.slice(-chatLines),...r.start?{start:r.start,seed:999999}:{} })
 const order=(r,seat,c,stamp=r.clock)=>{
  const n=r.orders.length+1;r.orders.push({seq:n,nonce:n,stamp,seat,data:JSON.stringify(c)})
 }
 const replyFor=b=>{
  // No scenario document or local path should ever leave a bridge.
  if(Object.hasOwn(b,'scenario')||Object.hasOwn(b,'canonical')||Object.hasOwn(b,'path')||JSON.stringify(b).includes('age-of-nukes-scenario'))throw Error('Scenario payload/path reached relay')
  const r=rooms.get(b.code),seat=r?r.members.findIndex(m=>m.key===b.key):-1
  if(b.op==='list')return {rooms:[...rooms.values()].filter(v=>!v.start).map(v=>view(v))}
  if(b.op==='create'){
   if(b.cap>maxCap)return {error:'Too many players.'}
   const code='QA'+String(++count).padStart(4,'0')
   const opened={code,title:b.title,cap:b.cap,members:[{key:b.key,name:b.name,civ:b.civ,ready:true}],chat:[],orders:[],batches:new Set(),clock,start:0}
   rooms.set(code,opened);return {room:view(opened),seat:0}
  }
  if(!r)return {error:'Room unavailable.'}
  if(b.op==='peek')return {room:view(r)}
  if(b.op==='join'||b.op==='poll'){
   if(seat>=0)return {room:view(r,seat),seat}
   if(b.op==='poll')return {error:'Not in this room.'}
   if(r.start)return {error:'The match has already started.'}
   if(r.members.length>=r.cap)return {error:'Room is full.'}
   r.members.push({key:b.key,name:b.name,civ:b.civ,ready:false})
   return {room:view(r,r.members.length-1),seat:r.members.length-1}
  }
  if(b.op==='leave'){
   if(seat>=0&&!r.start){if(!seat)rooms.delete(r.code);else r.members.splice(seat,1)}
   return {ok:true}
  }
  if(seat<0)return {error:'Not in this room.'}
  if(b.op==='chat'){
   // Emulate the relay's 90-code-unit message limit and untrusted
   // display-name prefix. Duplicate names are legal.
   r.chat.push(r.members[seat].name+': '+String(b.msg).slice(0,90))
   return {room:view(r,seat),seat}
  }
  if(b.op==='ready'){
   r.members[seat].ready=b.ready===true
   return {room:view(r,seat),seat}
  }
  if(b.op==='start'){
   if(seat!==0)return {error:'Only the host can start.'}
   if(r.members.length<2||!r.members.every((m,i)=>!i||m.ready))return {error:'Not everyone is ready.'}
   r.start=r.clock+1500
   return {room:view(r,seat),seat}
  }
  if(b.op==='sync'){
   const batch=b.key+'/'+b.batch
   if(b.q?.length&&!r.batches.has(batch)){
    r.batches.add(batch)
    for(const input of b.q){
     let c=clone(input)
     if(seat===1&&orderMode==='omit'&&c.kind==='setup')continue
     if(seat===1&&orderMode==='wrong'&&c.kind==='setup')c.what='!scenario-v1 '+'f'.repeat(64)
     if(seat===1&&orderMode==='wrongVersion'&&c.kind==='setup')c.what=c.what.replace('!scenario-v2 ','!scenario-v1 ')
     if(seat===1&&orderMode==='wrongV3Version'&&c.kind==='setup')c.what=c.what.replace('!scenario-v3 ','!scenario-v2 ')
     if(seat===1&&orderMode==='wrongV4Version'&&c.kind==='setup')c.what=c.what.replace('!scenario-v4 ','!scenario-v3 ')
     if(seat===1&&orderMode==='wrongV5Version'&&c.kind==='setup')c.what=c.what.replace('!scenario-v5 ','!scenario-v4 ')
     if(seat===1&&orderMode==='ordinarySetup'&&c.kind==='setup')c.what=encodeRoom({map:3,seats:[{civ:0},{civ:1}]})
     if(seat===1&&orderMode==='wrongCiv'&&c.kind==='pick')c.what='8'
     order(r,seat,c)
    }
   }
   return {orders:r.orders.slice(+b.after||0,(+b.after||0)+256),clock:r.clock}
  }
  return {error:'Unexpected request'}
 }
 const server=http(async(req,res)=>{
  let body='';for await(const c of req)body+=c
  let data,b
  try{
   b=JSON.parse(body);log.push(clone(b));data=replyFor(b)
   const i=faults.findIndex(f=>f.op===b.op&&(!f.name||f.name===b.name))
   if(i>=0){
    const fault=faults.splice(i,1)[0]
    fault.seen=true
    if(fault.hold)await fault.hold
    if(fault.mutate)data=fault.mutate(data,b)||data
   }
  }catch(e){data={error:'Fake relay assertion: '+e.message}}
  if(!res.destroyed){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 }).listen(0,'127.0.0.1')
 const api={rooms,log,server,faults,scene:()=>[...rooms.values()][0],
  count:(op,name)=>log.filter(b=>b.op===op&&(!name||b.name===name)).length,
  advance:(r,tick)=>{r.clock=Math.max(r.clock,r.start+tick*100)},
  mode:value=>{orderMode=value},
  inject:(r,seat,c,stamp)=>order(r,seat,c,stamp),
  defer(op,name){let release;const fault={op,name,hold:new Promise(r=>release=r),seen:false,release};faults.push(fault);return fault},
  fault(op,name,mutate){faults.push({op,name,mutate})},
  close(){server.closeAllConnections();server.close();relays.delete(api)}}
 relays.add(api)
 return api
}

const shim=port=>`
const real=globalThis.fetch
globalThis.fetch=async(_url,options)=>real('http://127.0.0.1:${port}/',{...options,redirect:'error'})
`
class Client{
 constructor(relay,name,tag,home=null,backendPath=backend){
  this.relay=relay;this.name=name;this.tag=tag;this.home=home||mkdtempSync(join(temp,tag+'-'));this.backendPath=backendPath
  this.messages=[];this.stderr=[];this.seq=0;clients.add(this)
 }
 async launch(digestAt=this.digestAt??650){
  this.digestAt=digestAt;this.messages=[];this.stderr=[];this.exited=false;clients.add(this)
  const server=tcp().listen(0,'127.0.0.1');await once(server,'listening')
  const processEnv={...process.env,AON_DIGEST_AT:String(digestAt),...process.env.AON_SCENARIO_V6_QA==='1'?{AON_SCENARIO_V6_QA_RELAY:'http://127.0.0.1:'+this.relay.server.address().port+'/'}:{},...process.env.AON_SCENARIO_V7_QA==='1'?{AON_SCENARIO_V7_QA_RELAY:'http://127.0.0.1:'+this.relay.server.address().port+'/'}:{}}
  this.child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(shim(this.relay.server.address().port)),
   join(this.backendPath,'engine/bridge.mjs'),String(server.address().port),this.tag,this.home],{cwd:this.backendPath,stdio:['ignore','ignore','pipe'],env:processEnv})
  this.child.stderr.on('data',d=>this.stderr.push(String(d)))
  this.child.on('exit',()=>{this.exited=true})
  let timer
  let socket
  try{
   [socket]=await Promise.race([once(server,'connection'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Bridge did not connect: '+this.tag)),10000)})])
  }finally{clearTimeout(timer);server.close()}
  this.socket=socket
  socket.on('error',()=>{})
  createInterface({input:socket}).on('line',line=>{try{this.messages.push(JSON.parse(line))}catch(e){this.stderr.push('Bad JSON '+e.message)}})
  await this.wait(p=>p.token===this.tag,'bridge token',0)
  this.send({op:'changes'});this.send({op:'reuse-fog'})
  return this
 }
 send(v){assert(!this.socket.destroyed,'closed client '+this.tag);this.socket.write(JSON.stringify(v)+'\n')}
 wait(pred,label,from=0,ms=15000){
  return waitFor(()=>{
   const v=this.messages.slice(from).find(pred)
   if(v)return v
   if(this.exited)throw Error('Bridge exited '+this.tag+': '+this.stderr.join(''))
  },this.tag+' '+label,ms)
 }
 async scenario(op,params={}){
  const requestId=++this.seq,from=this.messages.length
  this.send({op:'scenario_'+op,name:this.name,requestId,...params})
  const action=op==='room'?'room_'+params.action:op
  return this.wait(p=>p.scenario_result&&p.requestId===requestId&&p.action===action,action,from)
 }
 room(action,params={}){return this.scenario('room',{action,...params})}
 async ordinary(action,args={}){
  const from=this.messages.length
  this.send({op:'room',name:this.name,civ:this.civ??0,action,args})
  return this.wait(p=>p.lobby||p.error||p.init||p.starting,'ordinary '+action,from)
 }
 async stop(){
  if(this.socket&&!this.socket.destroyed)this.socket.destroy()
  if(this.child&&!this.exited){this.child.kill();await waitFor(()=>this.exited,'client exit '+this.tag,5000).catch(()=>this.child.kill('SIGKILL'))}
  clients.delete(this)
 }
}
async function pair({digestAt=650,maxCap=8,guestBackend=backend}={}){
 const relay=fakeRelay({maxCap});await once(relay.server,'listening')
 // Duplicate human display names deliberately exercise digest handling:
 // a textual name prefix is not an authenticated seat identity.
 const host=new Client(relay,'Same','host'+(++serial)),guest=new Client(relay,'Same','guest'+serial,null,guestBackend)
 await Promise.all([host.launch(digestAt),guest.launch(digestAt)])
 return {relay,host,guest}
}
async function dispose(p){
 await Promise.all([p.host.stop(),p.guest.stop()]);p.relay.close()
}
const ok=(v,label)=>{assert(v.ok,label+': '+v.error);return v}
const no=(v,re,label)=>{
 assert.equal(v.ok,false,label+' unexpectedly succeeded')
 if(re)assert.match(v.error,re,label)
 return v
}
async function importFile(client,s){const v=ok(await client.scenario('import',{scenario:s}),'import');return v}
async function hostFile(p,s){return ok(await p.host.room('create',{scenario:s}),'create scenario')}
async function joinFile(p,code){return ok(await p.guest.room('join',{code}),'join scenario')}
async function ready(p,value=true){return ok(await p.guest.room('ready',{args:{ready:value}}),'ready scenario')}
async function launchMatch(p){
 const h=ok(await p.host.room('start'),'start scenario');assert(h.starting||h.lobby?.room?.start)
 const g=ok(await p.guest.room('poll'),'guest start poll');assert(g.starting||g.lobby?.room?.start)
 return p.relay.scene()
}
async function runCase(name,fn){
 if(only&&only!==name)return
 ran++
 try{await fn();console.log('PASS:',name)}
 catch(e){fail.push(name);console.error('FAIL:',name,e.stack||e.message)}
}

async function authored(client){
 const s=scenarioBase(),p=ok(await client.scenario('preview',{scenario:s}),'scenario preview')
 const edit=Buffer.from(p.editMask,'base64'),land=Buffer.from(p.preview,'base64'),resource=Buffer.from(p.resourceMask,'base64')
 const cell=edit.findIndex((v,i)=>v&&land[i]<128)
 assert(cell>=0,'template has editable water')
 const free=resource.findIndex((v,i)=>v&&i!==cell)
 assert(free>=0,'template has free resource tile')
 s.terrain=[[cell%p.n,cell/p.n|0,1,'land']]
 s.resources=[[free%p.n,free/p.n|0,'food',1234]]
 return s
}
await runCase('schema',async()=>{
 const p=await pair()
 try{
  const s=await authored(p.host),expected=canonicalScenario(s)
  const canonical=ok(await p.host.scenario('validate',{scenario:s}),'schema validation')
  assert.equal(canonical.canonical,expected.canonical);assert.equal(canonical.hash,expected.hash)
  const reordered=Object.fromEntries(Object.entries(s).reverse())
  const pretty=await importFile(p.guest,JSON.stringify(reordered,null,2))
  assert.equal(pretty.hash,expected.hash);assert.equal(pretty.canonical,expected.canonical)
  const bad=[]
  const mutate=(label,f)=>{const doc=clone(s);f(doc);bad.push([label,doc])}
  mutate('unknown root',d=>d.script='return 1')
  mutate('unknown nested',d=>d.template.extra=true)
  mutate('prototype key',d=>Object.defineProperty(d.rules,'__proto__',{value:{polluted:true},enumerable:true}))
  mutate('wrong version',d=>d.version=2)
  mutate('unsafe integer',d=>d.template.seed=Number.MAX_SAFE_INTEGER)
  mutate('negative seed',d=>d.template.seed=-1)
  mutate('nonintegral coordinate',d=>d.resources[0][0]=1.5)
  mutate('unknown civ',d=>d.seats[0].civ='custom:missing')
  mutate('duplicate colors',d=>d.seats[1].color=d.seats[0].color)
  mutate('bad seat stock',d=>d.seats[0].stock=[1,2,3,4])
  mutate('bots before human',d=>{d.seats[1].bot=true;d.seats[2].bot=false})
  mutate('duplicate resource cell',d=>d.resources.push(d.resources[0].slice()))
  mutate('overlap terrain',d=>d.terrain.push(d.terrain[0].slice()))
  mutate('invalid resource type',d=>d.resources[0][2]='custom')
  mutate('too many seats',d=>{while(d.seats.length<=12)d.seats.push(clone(d.seats[2]))})
  mutate('malformed UTF16',d=>d.name='Bad\ud800')
  mutate('invalid map',d=>d.template.map='unknown')
  bad.push(['duplicate JSON key',expected.canonical.replace('"version":1','"version":1,"version":1')])
  bad.push(['overflowing JSON number',expected.canonical.replace('"seed":417','"seed":1e309')])
  bad.push(['oversized JSON',' '.repeat(512*1024+8)+expected.canonical])
  bad.push(['malformed JSON','{"format":'])
  for(const [label,doc] of bad)no(await p.host.scenario('validate',{scenario:doc}),/scenario|invalid|field|seat|seed|terrain|resource|JSON|number|color|stock|run|civilization/i,label)
  assert.equal(p.relay.log.length,0,'Schema validation/import touched relay')
  assert.equal({}.polluted,undefined)
 }finally{await dispose(p)}
})

await runCase('lobby-security',async()=>{
 const p=await pair(),s=scenarioBase()
 try{
  const hash=canonicalScenario(s).hash
  const opened=await hostFile(p,s),r=p.relay.scene(),code=r.code,title=r.title
  assert.equal(opened.lobby.room.scenarioHash,hash)
  assert.equal(opened.lobby.room.humans,2)
  assert(title.length<=48&&title.includes('!'+hashPrefix(hash)))
  assert(r.chat.some(l=>l.endsWith(scenarioAnnouncement(hash))))
  const listed=ok(await p.guest.room('list'),'scenario list').lobby.rooms
  assert.equal(listed.length,1);assert(listed[0].missingScenario)
  assert.equal((await p.guest.ordinary('list')).lobby.rooms.length,0,'Ordinary rooms listed a scenario')
  assert((await p.guest.ordinary('join',{code})).error,'Ordinary client joined a scenario')
  const joins=()=>p.relay.count('join')
  let before=joins()
  no(await p.guest.room('join',{code}),/Import|identical|digest/i,'missing file')
  assert.equal(joins(),before)
  await importFile(p.guest,changed(s))
  no(await p.guest.room('join',{code}),/Import|identical|digest/i,'wrong file')
  assert.equal(joins(),before)
  await importFile(p.guest,JSON.stringify(Object.fromEntries(Object.entries(s).reverse()),null,2))
  const chat=r.chat.slice()
  r.chat=[]
  no(await p.guest.room('join',{code}),/digest|announce/i,'missing full digest')
  assert.equal(joins(),before)
  r.chat=[...chat,'Same: '+scenarioAnnouncement(conflictHash(hash))]
  no(await p.guest.room('join',{code}),/conflict|digest|announce/i,'conflicting prefix digest')
  no(await p.host.room('poll'),/conflict|digest|announce/i,'known host conflicting digest')
  assert.equal(joins(),before)
  r.chat=chat.slice()
  r.title=title.replace('!'+hashPrefix(hash),'!'+hashPrefix(canonicalScenario(changed(s)).hash))
  no(await p.guest.room('join',{code}),/digest|announce|version/i,'wrong immutable prefix')
  r.title=title.replace(/^AoNx[^ ]+/,'AoNx000000')
  no(await p.guest.room('join',{code}),/version|scenario/i,'wrong PC version')
  const otherMark=civMark==='beef'?'cafe':'beef'
  const token=title.split(' ')[0]
  r.title=title.replace(token,token.slice(0,10)+otherMark)
  no(await p.guest.room('join',{code}),/version|scenario/i,'wrong civ mark')
  r.title=title
  assert.equal(joins(),before)
  // Cancel after the actual peek request reaches the fake relay but
  // before its delayed response can authorize a join.
  const delayed=p.relay.defer('peek'),requestId=++p.guest.seq
  p.guest.send({op:'scenario_room',action:'join',requestId,code,name:p.guest.name})
  await waitFor(()=>delayed.seen,'delayed scenario peek')
  p.guest.send({op:'reset'})
  await sleep(80);delayed.release();await sleep(200)
  assert.equal(joins(),before,'Canceled stale peek still sent join')
  assert(!p.guest.messages.some(v=>v.scenario_result&&v.requestId===requestId&&v.ok),'Canceled stale result adopted scenario')
  // A matching peek followed by a different room identity must fail.
  p.relay.fault('join',null,data=>({...data,room:{...data.room,code:'OTHER'}}))
  no(await p.guest.room('join',{code}),/changed|room|code/i,'swapped join response')
  assert.equal(r.members.length,1,'Failed join did not clean up membership')
  p.relay.fault('join',null,data=>({...data,room:{...data.room,chat:[...data.room.chat,'Same: '+scenarioAnnouncement(conflictHash(hash))]}}))
  no(await p.guest.room('join',{code}),/conflict|digest|changed/i,'join response conflicting digest')
  assert.equal(r.members.length,1,'Conflicting join did not clean up membership')
  const joined=await joinFile(p,code)
  assert.equal(joined.lobby.room.scenarioHash,hash)
  assert.equal(joined.lobby.room.options.seats[1].civ,1)
  assert.equal(r.members.length,2)
  // Cancel a fresh ready verification while its poll is outstanding.
  // No ready RPC can run from that stale pre-cancel room observation.
  const verify=p.relay.defer('poll'),readyNonce=++p.guest.seq,readyCalls=p.relay.count('ready')
  p.guest.send({op:'scenario_room',action:'ready',args:{ready:true},requestId:readyNonce,name:p.guest.name})
  await waitFor(()=>verify.seen,'delayed fresh ready poll')
  p.guest.send({op:'reset'})
  await sleep(80);verify.release();await sleep(150)
  assert.equal(p.relay.count('ready'),readyCalls,'Canceled fresh poll still sent ready')
  assert(!p.guest.messages.some(v=>v.scenario_result&&v.requestId===readyNonce&&v.ok))
  assert.equal(r.members.length,1,'Ready cancellation did not leave previous lobby')
  await joinFile(p,code)
  // Cancel when the ready RPC itself has already changed the relay flag
  // but the result is still held. Leaving clears it, and no stale result
  // can silently adopt the old room again.
  const heldReady=p.relay.defer('ready'),heldNonce=++p.guest.seq
  p.guest.send({op:'scenario_room',action:'ready',args:{ready:true},requestId:heldNonce,name:p.guest.name})
  await waitFor(()=>heldReady.seen,'delayed ready result')
  assert.equal(r.members[1].ready,true)
  p.guest.send({op:'reset'});await sleep(80);heldReady.release();await sleep(150)
  assert.equal(r.members.length,1,'Already-sent ready cancellation did not clear membership')
  assert(!p.guest.messages.some(v=>v.scenario_result&&v.requestId===heldNonce&&v.ok))
  await joinFile(p,code)
  assert(!r.members[1].ready,'Rejoined seat inherited canceled ready')
  no(await p.guest.room('set',{args:{options:{map:13}}}),/fixed/i,'scenario set rejected')
  assert((await p.guest.ordinary('set',{options:{map:13}})).error,'Ordinary setup edited scenario room')
  const chatBefore=p.relay.count('chat')
  no(await p.guest.room('chat',{args:{msg:scenarioAnnouncement(hash)}}),/chat|invalid/i,'reserved user chat rejected')
  assert.equal(p.relay.count('chat'),chatBefore)
  r.chat.push('Same: set '+encodeRoom({map:0,seats:[{civ:0},{civ:1}]})+' '+encodeRoom({map:13,seats:[{civ:0},{civ:1}]}))
  const afterSet=ok(await p.host.room('poll'),'scenario ignored ordinary set')
  assert.deepEqual(afterSet.lobby.room.options,opened.lobby.room.options)
  const starts=()=>p.relay.count('start'),readies=()=>p.relay.count('ready')
  let startBefore=starts(),readyBefore=readies()
  no(await p.host.room('start'),/ready/i,'host cannot start unready')
  assert.equal(starts(),startBefore)
  no(await p.guest.room('ready',{args:{ready:'true'}}),/true|false|ready/i,'ready type validation')
  assert.equal(readies(),readyBefore)
  r.chat.push('Same: '+scenarioAnnouncement(conflictHash(hash)))
  no(await p.guest.room('ready',{args:{ready:true}}),/conflict|digest/i,'ready fresh digest check')
  assert.equal(readies(),readyBefore)
  r.chat=r.chat.filter(l=>!l.endsWith(scenarioAnnouncement(conflictHash(hash))))
  await ready(p,true);assert(r.members[1].ready)
  await ready(p,false);assert(!r.members[1].ready)
  no(await p.host.room('start'),/ready/i,'host rechecks canceled ready')
  assert.equal(starts(),startBefore)
  await ready(p,true)
  r.members.push({name:'Uninvited extra',key:'extra',civ:0,ready:true})
  no(await p.host.room('start'),/full|seat|count|human/i,'extra member despite relay cap')
  assert.equal(starts(),startBefore)
  r.members.pop()
  r.chat=r.chat.filter(l=>!l.endsWith(scenarioAnnouncement(hash)))
  ok(await p.host.room('poll'),'host refreshes scrolled-out digest')
  assert(r.chat.some(l=>l.endsWith(scenarioAnnouncement(hash))))
  ok(await p.guest.room('leave'),'guest leave')
  ok(await p.host.room('leave'),'host leave')
  assert(!p.relay.rooms.has(code))
 }finally{await dispose(p)}
})

await runCase('create-cancel',async()=>{
 const p=await pair({maxCap:12}),s=scenarioBase()
 try{
  const f=p.relay.defer('create'),requestId=++p.host.seq
  p.host.send({op:'scenario_room',action:'create',scenario:s,name:p.host.name,requestId})
  await waitFor(()=>f.seen,'delayed create response')
  p.host.send({op:'reset'});await sleep(80);f.release()
  await waitFor(()=>p.relay.rooms.size===0,'canceled created room cleaned up')
  assert.equal(p.relay.count('chat'),0,'Canceled creation posted digest after reset')
  assert(!p.host.messages.some(v=>v.scenario_result&&v.requestId===requestId&&v.ok))
  p.relay.fault('create',null,data=>({...data,room:{...data.room,name:data.room.name.slice(0,-3)}}))
  no(await p.host.room('create',{scenario:s}),/title|changed|room/i,'truncated create title')
  assert.equal(p.relay.rooms.size,0,'Truncated room not cleaned up')
  const opened=await hostFile(p,s);assert(opened.lobby.room.scenarioHash)
  ok(await p.host.room('leave'),'leave valid room')
 }finally{await dispose(p)}
})

async function prepareMatch(p,s){
 await importFile(p.guest,s)
 const open=await hostFile(p,s)
 await joinFile(p,open.lobby.room.code)
 await ready(p,true)
 return open
}
const first=(client,pred,label,from=0)=>client.wait(pred,label,from,30000)
const initFor=(c,from=0)=>first(c,v=>v.init,'match init',from)
const tickFor=(c,tick,from=0)=>first(c,v=>v.tick>=tick,'match tick '+tick,from)
const confirmations=r=>r.orders.filter(o=>JSON.parse(o.data).kind==='setup')
const picks=r=>r.orders.filter(o=>JSON.parse(o.data).kind==='pick')
async function awaitConfirmations(r,count=2){
 await waitFor(()=>confirmations(r).length>=count&&picks(r).length>=2,'on-wire scenario declarations',15000)
}
function readCheckpoint(client){
 const meta=JSON.parse(readFileSync(join(client.home,'match.json'),'utf8'))
 const bytes=readFileSync(join(client.home,'match.bin'))
 return {meta,bytes}
}
const sessionFor=client=>JSON.parse(readFileSync(join(client.home,'session.json'),'utf8'))
async function restart(client,code,options={}){
 await client.stop()
 if(options.mutate)options.mutate(client)
 await client.launch()
 await first(client,v=>v.resume?.code===code,'rejoin announcement')
 const cursor=client.messages.length
 client.send({op:'rejoin'})
 if(options.error){
  const reply=await first(client,v=>v.error,'rejoin error',cursor)
  assert.match(reply.error,options.error)
  assert(!client.messages.slice(cursor).some(v=>v.init),'Wrong rejoin published a battlefield')
  return {cursor,reply}
 }
 return {cursor,init:await initFor(client,cursor)}
}
await runCase('match-save-rejoin',async()=>{
 const p=await pair()
 try{
  const s=await authored(p.host),expected=canonicalScenario(s)
  const reference=ok(await p.host.scenario('preview',{scenario:s}),'canonical template preview')
  await prepareMatch(p,s)
  const r=await launchMatch(p)
  await awaitConfirmations(r)
  const declarations=confirmations(r).map(o=>JSON.parse(o.data).what)
  assert.deepEqual(declarations,[scenarioAnnouncement(expected.hash),scenarioAnnouncement(expected.hash)])
  p.relay.advance(r,10)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  for(const init of [a,b]){
   assert.equal(init.scenarioHash,expected.hash)
   assert.equal(init.scenarioName,s.name);assert(init.online&&!init.watch)
   assert.deepEqual(init.players.map(x=>x.civ),[0,1,2])
   assert.deepEqual(init.players.map(x=>x.team),[1,2,3])
   assert.deepEqual(init.players.map(x=>x.color),[4,7,9])
   const [x,y]=s.resources[0]
   assert(init.nodes.some(o=>o[1]===x+.5&&o[2]===y+.5&&o[5]===0),'Authored neutral resource missing')
  }
  assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
  assert.equal(a.n,reference.n);assert.equal(a.terrain,reference.preview,'Relay seed changed the authored scenario terrain')
  const initial=await first(p.host,v=>v.tick===0&&v.units?.length,'initial civilian rows')
  assert.deepEqual(initial.stock,s.seats[0].stock);assert.equal(initial.era,s.seats[0].era)
  const guestInitial=await first(p.guest,v=>v.tick===0&&v.units?.length,'guest initial civilian rows')
  assert.deepEqual(guestInitial.stock,s.seats[1].stock);assert.equal(guestInitial.era,s.seats[1].era)
  const worker=initial.units.find(u=>u[1]==='worker'&&u[2]===0),food=a.nodes.find(n=>n[5]===0&&Math.hypot(n[1]-a.center[0],n[2]-a.center[1])<10)
  assert(worker&&food,'Civilian late order fixture')
  p.relay.advance(r,80)
  await Promise.all([tickFor(p.host,80),tickFor(p.guest,80)])
  const cursors=[p.host.messages.length,p.guest.messages.length]
  // The relay can deliver a previously delayed ordinary civilian command
  // stamped before the displayed tick. Both engines must rewind.
  p.relay.inject(r,0,{kind:'go',what:'line',ids:[worker[0]],target:food[0],x:food[1]*100,y:food[2]*100},r.start+1000)
  await Promise.all([first(p.host,v=>v.correction,'late civilian correction',cursors[0]),first(p.guest,v=>v.correction,'late civilian correction',cursors[1])])
  p.relay.advance(r,350)
  await Promise.all([tickFor(p.host,330),tickFor(p.guest,330)])
  await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&existsSync(join(c.home,'match.bin'))),'both actual saved matches',30000)
  const x=readCheckpoint(p.host),y=readCheckpoint(p.guest)
  assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash)
  assert.equal(x.meta.tick,y.meta.tick);assert(x.meta.tick>0)
  assert.equal(x.meta.orders,y.meta.orders)
  assert.equal(sessionFor(p.guest).scenarioHash,expected.hash)
  assert(isDeepStrictEqual(deserialize(Buffer.from(x.bytes)),deserialize(Buffer.from(y.bytes))),'Independent saved World graphs differ')
  const valid=await restart(p.guest,r.code)
  assert.equal(valid.init.scenarioHash,expected.hash)
  assert.equal(valid.init.from,y.meta.tick,'Matching saved scenario did not resume from verified checkpoint')
  const wrongMeta=await restart(p.guest,r.code,{mutate:c=>writeFileSync(join(c.home,'match.json'),JSON.stringify({...y.meta,scenarioHash:conflictHash(expected.hash)}))})
  assert.equal(wrongMeta.init.scenarioHash,expected.hash)
  assert(!wrongMeta.init.from,'Mismatched scenario metadata loaded saved binary')
  const wrongBinary=await restart(p.guest,r.code,{mutate:c=>{
   const world=deserialize(Buffer.from(y.bytes));world.room.scenarioHash=conflictHash(expected.hash)
   writeFileSync(join(c.home,'match.bin'),serialize(world))
   writeFileSync(join(c.home,'match.json'),JSON.stringify(y.meta))
  }})
  assert.equal(wrongBinary.init.scenarioHash,expected.hash)
  assert(!wrongBinary.init.from,'Tampered binary scenario identity was loaded')
  const tampered=await restart(p.guest,r.code,{mutate:c=>writeFileSync(join(c.home,'scenario-cache',expected.hash+'.json'),canonicalScenario(changed(s)).canonical),error:/Import|identical|scenario/i})
  assert(tampered.reply.error)
  // A changed canonical document under the right filename cannot
  // satisfy a content hash. Reimport before trying the missing case.
  await importFile(p.guest,s)
  const missing=await restart(p.guest,r.code,{mutate:c=>rmSync(join(c.home,'scenario-cache',expected.hash+'.json'),{force:true}),error:/Import|identical|scenario/i})
  assert(missing.reply.error)
  // Explicitly importing the identical file is the only way to resume;
  // the relay never supplied scenario JSON or downloaded content.
  await importFile(p.guest,s)
  const cursor=p.guest.messages.length
  p.guest.send({op:'rejoin'})
  const recovered=await initFor(p.guest,cursor)
  assert.equal(recovered.scenarioHash,expected.hash)
  p.relay.advance(r,670)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'host final digest'),first(p.guest,v=>v.digest&&v.at===650,'rejoined final digest')])
  assert.equal(da.digest,db.digest,'Two actual scenario bridge clients diverged after replay/rejoin')
  assert(da.rewinds>=1,'Host did not rewind delayed order')
  console.log('  exact saved world tick',x.meta.tick,'and matching actual scenario digest tick650',da.digest)
  // Missing session identity must not turn a scenario into an ordinary
  // room even when the matching file is present locally.
  await restart(p.guest,r.code,{mutate:c=>{
   const session=sessionFor(c);delete session.scenarioHash
   writeFileSync(join(c.home,'session.json'),JSON.stringify(session))
  },error:/ended|scenario|version|match/i})
 }finally{await dispose(p)}
})

for(const attack of ['wrong','omit','ordinarySetup','wrongCiv']){
 await runCase('handshake-'+attack,async()=>{
  const p=await pair()
  try{
   const s=scenarioBase();await prepareMatch(p,s);p.relay.mode(attack)
   const r=await launchMatch(p)
   await awaitConfirmations(r,attack==='omit'?1:2)
   // Advance the relay clock beyond the bounded handshake window.
   p.relay.advance(r,170)
   for(const c of [p.host,p.guest]){
    await first(c,v=>v.error&&/different|confirm|civilization|scenario/i.test(v.error),'fail closed handshake')
    assert(!c.messages.some(v=>v.init),'A failed scenario handshake published a battlefield')
    assert(!c.messages.some(v=>v.tick!==undefined),'A failed scenario handshake played a visible tick')
   }
  }finally{await dispose(p)}
 })
}

await runCase('start-response-race',async()=>{
 const p=await pair()
 try{
  const s=scenarioBase();await prepareMatch(p,s)
  const r=p.relay.scene()
  // The host's fresh pre-start poll was valid. A third member appears
  // in the returned start document, after the relay already marked start.
  // That stale/altered response cannot create a different scenario roster.
  p.relay.fault('start',null,data=>{
   if(data.room){
    r.members.push({name:'Extra',key:'race',civ:0,ready:true})
    data.room.players.push({name:'Extra',civ:0,ready:true})
   }
   return data
  })
  no(await p.host.room('start'),/seat|human|full|count/i,'changed start roster')
  no(await p.guest.room('poll'),/seat|human|full|count/i,'peer rejects changed start roster')
  assert(!p.host.messages.some(v=>v.init)&&!p.guest.messages.some(v=>v.init))
 }finally{await dispose(p)}
})

await runCase('start-cancel-after-send',async()=>{
 const p=await pair()
 try{
  const s=scenarioBase();await prepareMatch(p,s)
  const r=p.relay.scene(),held=p.relay.defer('start'),requestId=++p.host.seq
  p.host.send({op:'scenario_room',action:'start',requestId,name:p.host.name})
  await waitFor(()=>held.seen,'delayed start response')
  assert(r.start,'The relay already accepted the start before cancellation')
  p.host.send({op:'reset'});await sleep(80);held.release();await sleep(150)
  assert(!p.host.messages.some(v=>v.init||v.scenario_result&&v.requestId===requestId&&v.ok),'Canceled start adopted stale scenario')
  const guestPoll=ok(await p.guest.room('poll'),'guest sees already-started room')
  assert(guestPoll.starting||guestPoll.lobby?.room?.start)
  await waitFor(()=>confirmations(r).length===1&&picks(r).length===1,'only noncancelled peer confirms')
  p.relay.advance(r,170)
  await first(p.guest,v=>v.error&&/confirm|scenario/i.test(v.error),'canceled host handshake fail closed')
  assert(!p.guest.messages.some(v=>v.init||v.tick!==undefined),'Guest saw a battlefield without canceled host confirmation')
 }finally{await dispose(p)}
})

// Optional cross-language roundtrip: this file must be exported by the real
// native editor fixture, rather than authored by this JavaScript test.
if(only==='native-authored'||process.env.AON_SCENARIO_AUTHORED_FILE)await runCase('native-authored',async()=>{
 const file=process.env.AON_SCENARIO_AUTHORED_FILE
 assert(file,'Set AON_SCENARIO_AUTHORED_FILE to the native editor QA export')
 const raw=readFileSync(file,'utf8'),s=JSON.parse(raw),expected=canonicalScenario(raw)
 assert.equal(raw,expected.canonical,'Native export was not canonical')
 assert.equal(s.seats.filter(seat=>!seat.bot).length,2,'Native export must have two human seats')
 assert(s.terrain.length&&s.resources.length,'Native export lacked actual authored edits')
 const p=await pair({digestAt:80})
 try{
  const reference=ok(await p.host.scenario('preview',{scenario:raw}),'native file terrain preview')
  assert.equal(reference.hash,expected.hash)
  if(s.version>=3){
   const groups=s.units.filter(u=>u[4]!==null).map(u=>[u[0],u[4]])
   assert.deepEqual(reference.authoredUnits.filter(u=>u[6]!==null).map(u=>[u[0],u[6]]),groups,'Actual native exported group identity absent in backend preview')
  }
  if(s.version===7){
   const headings=s.units.filter(u=>u.length===6).map(u=>[u[0],u[2],u[3],u[5]])
   assert.deepEqual(reference.authoredUnits.filter(u=>u.length===8).map(u=>[u[0],u[2],u[3],u[7]]),headings,'Native authored worker heading missing in backend preview')
  }
  if(s.version>=4){
   assert.deepEqual(reference.authoredSites.map(u=>[u[0],u[1],u[2],u[3],u[6]]),s.sites,'Actual native V4 site orientation absent in backend preview')
   assert.deepEqual(reference.authoredBerths.map(u=>u.slice(0,4)),s.berths,'Actual native V4 ready facility placements absent in backend preview')
   assert(reference.authoredBerths.every(u=>['inside-ready','at-helipad'].includes(u[7])))
  }
  if(s.version>=5)assert.deepEqual(reference.authoredRegions,s.triggers?.version>=3?s.triggers.regions:[],'Actual native named regions missing from canonical preview')
  await prepareMatch(p,raw)
  const r=await launchMatch(p)
  if(s.version===7)assert(r.title.startsWith(roomToken('AoN2027010267',civMark)+' '),'native exported V7 uses production identity')
  await awaitConfirmations(r)
  assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,s.version),scenarioAnnouncement(expected.hash,s.version)])
  p.relay.advance(r,95)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  for(const init of [a,b]){
   assert(init.online&&!init.watch);assert.equal(init.scenarioHash,expected.hash)
   assert.equal(init.scenarioName,s.name);assert.equal(init.terrain,reference.preview)
   if(s.version>=6){assert.equal(init.surfaceMask,reference.surfaceMask);assert(reference.surfaceMask,'Native V6 exact canonical surface mask absent')}
   if(s.version>=2){assert.equal(init.scenarioVersion,s.version);assert.equal(init.scenarioDescription,s.description);assert.deepEqual(init.scenarioTags,s.tags)}
   assert.deepEqual(init.players.map(x=>x.team),s.seats.map(x=>x.team))
   assert.deepEqual(init.players.map(x=>x.color),s.seats.map(x=>x.color))
   for(const [x,y,kind] of s.resources){
    if(kind==='oil')assert(init.oilFields.some(o=>Math.floor(o[0])===x&&Math.floor(o[1])===y),'Native oil reserve missing')
    else{const index=['food','timber','steel'].indexOf(kind);assert(init.nodes.some(o=>o[1]===x+.5&&o[2]===y+.5&&o[5]===index),'Native resource missing')}
   }
  }
  assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
  if(s.version===7&&s.units.some(u=>u.length===6))for(const client of [p.host,p.guest]){
   const opening=await first(client,v=>v.tick===0&&v.units?.length,'actual native headed civilian opening')
   for(const row of s.units.filter(u=>u.length===6)){const unit=opening.units.find(u=>u[1]==='worker'&&u[2]===row[0]&&u[3]===row[2]+.5&&u[4]===row[3]+.5);assert(unit&&Math.abs(unit[5]-row[5]*Math.PI/2)<.0011,'Native exported opening pose missing')}
  }
  if(s.version>=2&&s.triggers){
   const reports=await Promise.all([p.host,p.guest].map(c=>first(c,v=>v.tick>=5&&v.scenarioObjectives,'native trigger report')))
   // Privacy depends on the canonical audience, not fixed fixture IDs;
   // original native V2/V3 objective fixtures also retain their timed assertions.
   for(let seat=0;seat<reports.length;seat++){
    const visible=s.triggers.objectives.filter(o=>o.audience==='all'||o.audience===seat).map(o=>o.id)
    assert.deepEqual(reports[seat].scenarioObjectives.objectives.map(o=>o.id),visible)
   }
   if(s.triggers.objectives.some(o=>o.id==='arrival'&&o.audience===0)&&s.triggers.objectives.some(o=>o.id==='done'&&o.audience==='all')){
    assert(reports[0].scenarioObjectives.objectives.some(o=>o.id==='arrival'&&o.completedAt===1))
    for(const v of reports)assert(v.scenarioObjectives.objectives.some(o=>o.id==='done'&&o.completedAt===5))
   }
  }
  if(s.version===5&&s.triggers?.objectives.some(o=>o.id==='native_dwell')){
   const host=await first(p.host,v=>v.scenarioObjectives?.objectives.some(o=>o.id==='native_dwell'&&o.completedAt!==null),'V5 native dwell completion')
   assert(host.scenarioObjectives.objectives.some(o=>o.id==='native_dwell'&&o.completedAt===10))
   const guest=await first(p.guest,v=>v.tick>=15&&v.scenarioObjectives,'V5 native private scope')
   assert(!guest.scenarioObjectives.objectives.some(o=>o.id==='native_dwell'))
  }
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'native host digest'),first(p.guest,v=>v.digest&&v.at===80,'native guest digest')])
  assert.equal(da.digest,db.digest)
  console.log('  native actual canonical file SHA256',expected.hash,'matching peer digest tick80',da.digest)
 }finally{await dispose(p)}
})

// Explicitly selected V2 tests, requiring a V2 backend checkout. Do not run
// them against frozen V1 automatically; use the actual independent V1 bridge
// for the version-compatibility test, not a mocked protocol response.
const scenarioV2=()=>{
 const s=scenarioBase();s.version=2;s.name='Blank city TCP QA';s.description='Authored civilian settlement';s.tags=['city','qa']
 s.template={...s.template,kind:'blank',opening:'minimal',fairStarts:false};s.seats=s.seats.slice(0,2)
 s.seats[0].start=[40,40];s.seats[1].start=[140,140];s.seats[0].stock=[100,200,300,400,500]
 s.terrain=Array.from({length:8},(_,i)=>[70,70+i,12,'water']);s.resources=[[48,48,'food',180],[32,48,'timber',300],[48,40,'steel',500],[65,65,'oil',2000]]
 s.removals=[];s.sites=[[0,'home',34,36],[0,'farm',48,37],[0,'road',56,56],[0,'bridge',72,71],[0,'port',69,75],[1,'home',134,136]]
 s.units=[[0,'worker',42,45],[0,'worker',43,45],[0,'fishing',74,73],[0,'cargo',78,74],[1,'worker',142,145]]
 s.triggers={format:'age-of-nukes-scenario-triggers',version:2,objectives:[{id:'arrival',audience:0,title:'Private arrival'},{id:'done',audience:'all',title:'Public task'}],triggers:[{id:'welcome',name:'Arrival',when:[{kind:'start'}],effects:[{kind:'message',audience:0,title:'Welcome',text:'Private note'},{kind:'complete',objective:'arrival'},{kind:'grant',seat:0,resource:'food',amount:50}]},{id:'later',name:'Later',when:[{kind:'timer',ticks:5}],effects:[{kind:'complete',objective:'done'}]}]}
 return s
}
if(only.startsWith('v2-')){
 await runCase('v2-blank-rejoin',async()=>{
  const p=await pair({digestAt:650})
  try{
   const s=scenarioV2(),expected=canonicalScenario(s)
   const reference=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'V2 real preview')
   assert.equal(reference.hash,expected.hash);assert.deepEqual(reference.bases,[[40,40],[140,140]])
   assert.equal(reference.authoredSites.length,s.sites.length);assert.equal(reference.authoredUnits.length,s.units.length)
   const wrong=clone(s);wrong.triggers.triggers[0].effects[2].amount++
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   await importFile(p.guest,wrong)
   no(await p.guest.room('join',{code}),/Import|identical/i,'nested altered trigger changes file identity')
   await importFile(p.guest,expected.canonical);await joinFile(p,code);await ready(p)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,2),scenarioAnnouncement(expected.hash,2)])
   p.relay.advance(r,10)
   const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){
    assert.equal(init.scenarioVersion,2);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.scenarioName,s.name)
    assert.equal(init.scenarioDescription,s.description);assert.deepEqual(init.scenarioTags,s.tags)
    assert.equal(init.terrain,reference.preview);assert.deepEqual(init.players.map(x=>x.team),s.seats.map(x=>x.team))
    assert.deepEqual(init.players.map(x=>x.color),s.seats.map(x=>x.color))
   }
   assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   const initial=await first(p.host,v=>v.tick===0&&v.units?.length,'V2 initial civilian rows')
   assert.deepEqual(initial.stock,s.seats[0].stock);assert.equal(initial.units.filter(u=>u[2]===0&&u[1]==='worker').length,2)
   const hostReport=await first(p.host,v=>v.tick>=5&&v.scenarioObjectives?.objectives.some(o=>o.id==='done'&&o.completedAt===5),'V2 private and public trigger report')
   const guestReport=await first(p.guest,v=>v.tick>=5&&v.scenarioObjectives?.objectives.some(o=>o.id==='done'&&o.completedAt===5),'V2 public trigger report')
   assert(hostReport.scenarioObjectives.objectives.some(o=>o.id==='arrival'&&o.completedAt===1))
   assert(!guestReport.scenarioObjectives.objectives.some(o=>o.id==='arrival'))
   assert.equal(hostReport.scenarioObjectives.authoredGrants[0],50);assert.equal(guestReport.scenarioObjectives.authoredGrants[0],0)
   p.relay.advance(r,350);await Promise.all([tickFor(p.host,330),tickFor(p.guest,330)])
   await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&existsSync(join(c.home,'match.bin'))),'V2 actual saves',30000)
   const x=readCheckpoint(p.host),y=readCheckpoint(p.guest)
   assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash);assert.equal(x.meta.tick,y.meta.tick)
   assert(isDeepStrictEqual(deserialize(Buffer.from(x.bytes)),deserialize(Buffer.from(y.bytes))),'V2 saved World graphs differ')
   const saved=deserialize(Buffer.from(y.bytes));assert.equal(saved.scenarioTriggers.granted[0][0],50)
   const valid=await restart(p.guest,r.code);assert.equal(valid.init.scenarioVersion,2);assert.equal(valid.init.scenarioHash,expected.hash);assert.equal(valid.init.from,y.meta.tick)
   p.relay.advance(r,670)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===650,'V2 host digest'),first(p.guest,v=>v.digest&&v.at===650,'V2 rejoined digest')])
   assert.equal(da.digest,db.digest);console.log('  V2 blank real save tick',x.meta.tick,'identical peer digest tick650',da.digest)
  }finally{await dispose(p)}
 })
 await runCase('v2-generated-removal',async()=>{
  const p=await pair({digestAt:80})
  try{
   const s=scenarioV2();s.template={...s.template,map:'river-valley',kind:'generated',opening:'standard'};s.terrain=[];s.resources=[];s.sites=[];s.units=[];s.triggers=null
   const before=ok(await p.host.scenario('preview',{scenario:s}),'V2 generated preview')
   const mask=Buffer.from(before.removalMask,'base64'),j=mask.findIndex(v=>v>=1&&v<=3),x=j%before.n,y=j/before.n|0,kind=['food','timber','steel'][mask[j]-1];assert(j>=0)
   s.removals=[[x,y,kind]];s.terrain=[[x,y,1,'land']];s.resources=[[x,y,'steel',333]]
   const wrong=clone(s);wrong.removals[0][2]=kind==='food'?'timber':'food';no(await p.host.scenario('validate',{scenario:wrong}),/matching generated/i,'wrong neutral removal blocked')
   const expected=canonicalScenario(s),reference=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'V2 removal real preview')
   assert(reference.nodes.some(n=>n[0]===x&&n[1]===y&&n[2]===2&&n[3]===333));assert.equal(Buffer.from(reference.removalMask,'base64')[j],0)
   await prepareMatch(p,expected.canonical);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,95)
   for(const init of await Promise.all([initFor(p.host),initFor(p.guest)])){
    assert.equal(init.scenarioVersion,2);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.terrain,reference.preview)
    assert(init.nodes.some(n=>n[1]===x+.5&&n[2]===y+.5&&n[5]===2),'replaced resource absent on actual peer')
   }
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'V2 removal host digest'),first(p.guest,v=>v.digest&&v.at===80,'V2 removal guest digest')]);assert.equal(da.digest,db.digest)
   console.log('  V2 generated neutral removal/replacement identical peer digest tick80',da.digest)
  }finally{await dispose(p)}
 })
 await runCase('v2-legacy-v1-peer',async()=>{
  const oldPath=process.env.AON_SCENARIO_V1_BACKEND;assert(oldPath,'Set AON_SCENARIO_V1_BACKEND to frozen V1 checkout')
  const p=await pair({digestAt:80,guestBackend:resolve(oldPath)})
  try{
   const s=scenarioBase(),expected=canonicalScenario(s);await prepareMatch(p,expected.canonical)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,1),scenarioAnnouncement(expected.hash,1)])
   p.relay.advance(r,95);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   assert(!a.scenarioVersion&&!b.scenarioVersion);assert.equal(a.scenarioHash,expected.hash);assert.equal(b.scenarioHash,expected.hash)
   assert.equal(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'new V1 protocol digest'),first(p.guest,v=>v.digest&&v.at===80,'frozen V1 protocol digest')]);assert.equal(da.digest,db.digest,'V2 upgrade diverged on V1 scenario protocol')
   console.log('  V2 and frozen V1 bridge on V1 scenario, matching peer digest tick80',da.digest)
  }finally{await dispose(p)}
 })
 await runCase('v2-version-mismatch',async()=>{
  const oldPath=process.env.AON_SCENARIO_V1_BACKEND;assert(oldPath,'Set AON_SCENARIO_V1_BACKEND to frozen V1 checkout')
  const p=await pair({guestBackend:resolve(oldPath)})
  try{
   const s=scenarioV2(),opened=await hostFile(p,s),code=opened.lobby.room.code
   no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'V1 bridge rejects V2 document')
   assert.equal(ok(await p.guest.room('list'),'old V1 list').lobby.rooms.length,0)
   no(await p.guest.room('join',{code}),/version|scenario/i,'V1 bridge rejects V2 room before join')
   assert.equal(p.relay.scene().members.length,1)
   no(await p.guest.scenario('import',{scenario:{...scenarioBase(),version:2}}),/version/i,'V1 bridge rejects unsupported version even without V2 fields')
  }finally{await dispose(p)}
  const q=await pair()
  try{
   const s=scenarioV2(),expected=canonicalScenario(s);await prepareMatch(q,expected.canonical);q.relay.mode('wrongVersion')
   const r=await launchMatch(q);await awaitConfirmations(r);q.relay.advance(r,170)
   for(const c of [q.host,q.guest]){
    await first(c,v=>v.error&&/different|confirm|scenario/i.test(v.error),'wrong announcement version fails before battlefield')
    assert(!c.messages.some(v=>v.init||v.tick!==undefined))
   }
  }finally{await dispose(q)}
 })
}

// V3 authoring interoperability: existing fictional game roster placement,
// canonical group identity and generic saved state only. No tactical orders,
// weapon behavior, targeting, firing or combat assertions.
const scenarioV3=()=>{
 const s=scenarioV2();s.version=3;s.name='Grouped authoring QA';s.description='Existing roster placement';s.tags=['grouped','qa']
 s.template={...s.template,map:'heartland',kind:'blank',opening:'minimal'};s.rules.era=1;s.seats.forEach(seat=>{seat.era=1;seat.stock=null})
 s.terrain=[];s.resources=[];s.removals=[];s.triggers=null
 s.sites=[[0,'home',32,35],[0,'camp',36,50],[1,'home',132,135]]
 const group=(seat,x,y,id,count)=>Array.from({length:count},(_,i)=>[seat,'rifle',x+i%5,y+(i/5|0),id])
 s.units=[...group(0,50,50,1,15),...group(0,50,57,2,3),[0,'worker',42,45,null],...group(1,150,150,1,15),[1,'worker',142,145,null]]
 return s
}
if(only.startsWith('v3-')){
 await runCase('v3-grouped-rejoin',async()=>{
  const p=await pair({digestAt:350})
  try{
   const s=scenarioV3()
   s.units.push(...Array.from({length:6},(_,i)=>[0,'flamer',58+i%3,54+(i/3|0),4]))
   const expected=canonicalScenario(s)
   const reference=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'V3 actual grouped preview')
   assert.equal(reference.hash,expected.hash);assert.deepEqual(reference.bases,[[40,40],[140,140]])
   assert.equal(reference.authoredUnits.length,s.units.length)
   assert.deepEqual(reference.authoredUnits.filter(u=>u[6]!==null).map(u=>[u[0],u[6]]),expected.scenario.units.filter(u=>u[4]!==null).map(u=>[u[0],u[4]]))
   const changed=clone(s);for(const u of changed.units)if(u[0]===0&&u[4]===2)u[4]=3
   assert.notEqual(canonicalScenario(changed).hash,expected.hash,'Group identity not part of canonical content')
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   await importFile(p.guest,changed)
   no(await p.guest.room('join',{code}),/Import|identical/i,'Different valid group identity cannot join')
   await importFile(p.guest,expected.canonical);await joinFile(p,code);await ready(p)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,3),scenarioAnnouncement(expected.hash,3)])
   p.relay.advance(r,10);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){
    assert.equal(init.scenarioVersion,3);assert.equal(init.scenarioHash,expected.hash);assert.equal(init.scenarioName,s.name);assert.equal(init.terrain,reference.preview)
    assert.deepEqual(init.players.map(x=>x.team),s.seats.map(x=>x.team));assert.deepEqual(init.players.map(x=>x.color),s.seats.map(x=>x.color))
   }
   assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   // No orders are issued. Verify group membership persists across independent
   // synchronized generic state graphs and the actual saved rejoin path.
   p.relay.advance(r,300);await Promise.all([tickFor(p.host,280),tickFor(p.guest,280)])
   await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&existsSync(join(c.home,'match.bin'))),'V3 actual saved matches',30000)
   const x=readCheckpoint(p.host),y=readCheckpoint(p.guest)
   assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash);assert.equal(x.meta.tick,y.meta.tick)
   const left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   assert(isDeepStrictEqual(left,right),'V3 independent saved World graphs differ')
   const groups=Map.groupBy(right.owned.filter(o=>o.sq),o=>o.sq)
   assert.equal(groups.size,4);assert.deepEqual([...groups.values()].map(g=>g.length).sort((a,b)=>a-b),[3,6,15,15])
   const specialist=[...groups.values()].find(g=>g[0].k==='flamer')
   assert(specialist?.length===6&&specialist.every(o=>o.squadCapacity===6))
   assert([...groups.values()].every(list=>list.every(u=>u.i===list[0].i)))
   assert.equal(right.owned.filter(o=>o.k==='worker'&&!o.sq).length,2)
   const valid=await restart(p.guest,r.code);assert.equal(valid.init.scenarioVersion,3);assert.equal(valid.init.scenarioHash,expected.hash);assert.equal(valid.init.from,y.meta.tick)
   p.relay.advance(r,370)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===350,'V3 host generic digest'),first(p.guest,v=>v.digest&&v.at===350,'V3 rejoined generic digest')])
   assert.equal(da.digest,db.digest);console.log('  V3 groups 3/6/15/15 distinct saved tick',x.meta.tick,'matching rejoined peer digest tick350',da.digest)
  }finally{await dispose(p)}
 })
 await runCase('v3-version-mismatch',async()=>{
  for(const key of ['AON_SCENARIO_V1_BACKEND','AON_SCENARIO_V2_BACKEND']){
   const oldPath=process.env[key];assert(oldPath,'Set '+key+' to frozen actual backend')
   const p=await pair({guestBackend:resolve(oldPath)})
   try{
    const s=scenarioV3(),opened=await hostFile(p,s),code=opened.lobby.room.code
    no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'Old actual bridge rejects V3 file')
    assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
    no(await p.guest.room('join',{code}),/version|scenario/i,'Old actual bridge rejects V3 room')
    assert.equal(p.relay.scene().members.length,1)
   }finally{await dispose(p)}
  }
  const p=await pair()
  try{
   const s=scenarioV3();await prepareMatch(p,s);p.relay.mode('wrongV3Version')
   const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,170)
   for(const c of [p.host,p.guest]){
    await first(c,v=>v.error&&/different|confirm|scenario/i.test(v.error),'V3 wrong version timeline confirmation')
    assert(!c.messages.some(v=>v.init||v.tick!==undefined),'Mismatched version published actual battlefield')
   }
  }finally{await dispose(p)}
 })
 for(const [version,make] of [[1,scenarioBase],[2,scenarioV2]])await runCase('v3-legacy-v'+version+'-peer',async()=>{
  const oldPath=process.env['AON_SCENARIO_V'+version+'_BACKEND'];assert(oldPath,'Set frozen actual legacy backend checkout')
  const p=await pair({digestAt:80,guestBackend:resolve(oldPath)})
  try{
   const s=make(),expected=canonicalScenario(s);await prepareMatch(p,expected.canonical);const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,version),scenarioAnnouncement(expected.hash,version)])
   p.relay.advance(r,95);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion??1,version);assert.equal(init.scenarioHash,expected.hash)}
   assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'upgraded legacy protocol digest'),first(p.guest,v=>v.digest&&v.at===80,'frozen legacy protocol digest')]);assert.equal(da.digest,db.digest)
   console.log('  V3 + frozen V'+version+' bridge on legacy scenario matching digest tick80',da.digest)
  }finally{await dispose(p)}
 })
}

// V4 independent peer QA: actual authored facility rotation, owner-ready
// transport berths and ordinary deep-water objects. No attack, departure,
// flight, weapon or tactical orders/tests; only initial placement,
// content identity, saved generic state and verified actual peer rejoin.
const scenarioV4=()=>{
 if(process.env.AON_SCENARIO_V4_NATIVE_FILE){
  const raw=readFileSync(resolve(process.env.AON_SCENARIO_V4_NATIVE_FILE),'utf8'),parsed=canonicalScenario(raw)
  assert.equal(parsed.canonical,raw,'Actual native V4 export must be byte-canonical')
  return parsed.scenario
 }
 return {
 format:'age-of-nukes-scenario',version:4,name:'Terminal QA',description:'Owned civilian transports and authored facilities',tags:['terminal','qa'],
 template:{map:'heartland',size:'small',seed:42,kind:'blank',opening:'minimal',fairStarts:false},
 rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:[{civ:'builtin:france',team:1,color:4,bot:false,stock:null,era:null,start:[40,40]},{civ:'builtin:united-states',team:2,color:7,bot:false,stock:null,era:null,start:[140,140]}],
 terrain:Array.from({length:20},(_,i)=>[75,75+i,20,'deep-water']),resources:[],removals:[],
 sites:[[0,'airport',60,46,1],[0,'heliport',60,60,0],[0,'home',32,35,0],[1,'airport',120,146,0],[1,'heliport',120,160,0],[1,'home',132,135,0]],
 units:[[0,'landing',80,80,null],[1,'cargo',90,90,null]],triggers:null,
 berths:[[0,'airlift',60,46],[0,'lift',60,60],[1,'airlift',120,146],[1,'lift',120,160]]
 }
}
const scenarioV3Civilian=()=>{
 const s=scenarioV2()
 s.version=3;s.name='Civilian legacy V3';s.units=s.units.map(row=>[...row,null])
 return s
}
const expandedUnits=p=>{
 const rows=p.units.map(row=>row.slice())
 if(!p.unitWidth)return rows
 for(const row of rows)if(row.length<p.unitWidth){
  const base=rows[row.pop()]
  assert(base&&base.length>=p.unitWidth)
  row.push(...base.slice(row.length,p.unitWidth))
 }
 return rows
}
// Generic fictional game formation envelopes through two independent actual
// desktop bridges, the existing isolated relay and saved rejoin. Movement only.
if(only==='v3-formation-envelope')await runCase('v3-formation-envelope',async()=>{
 const p=await pair({digestAt:350})
 try{
  const s=scenarioV3();s.name='Formation envelope peer QA'
  await prepareMatch(p,s);const room=await launchMatch(p);await awaitConfirmations(room);p.relay.advance(room,10)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  assert.equal(a.scenarioHash,b.scenarioHash)
  const frame=await first(p.host,v=>v.tick===0&&v.units?.length,'actual initial game formation rows')
  const owned=expandedUnits(frame).filter(u=>u[2]===0)
  const groups=[...new Set(owned.filter(u=>u[36]>0).map(u=>u[36]))]
  const independent=owned.find(u=>u[1]==='worker')
  assert.equal(groups.length,2);assert(independent)
  const ids=[...groups.map(id=>-id),independent[0]].sort((x,y)=>x-y)
  const send=async(data,serial)=>{
   const at=p.host.messages.length
   p.host.send({op:'squadPreview',request:serial,data})
   const preview=await first(p.host,v=>v.squadPreview===serial,'actual local envelope preview',at)
   assert.deepEqual(preview.entities.map(x=>x.token),ids,'Preview lost canonical game entity identity')
   const from=room.orders.length
   p.host.send({op:'command',mark:serial,data})
   const marked=await first(p.host,v=>v.mark===serial,'actual local confirmed envelope mark',at)
   assert.deepEqual(marked.entities.map(x=>[x.token,x.kind,x.count]),preview.entities.map(x=>[x.token,x.kind,x.count]))
   await waitFor(()=>room.orders.slice(from).some(o=>o.seat===0&&isDeepStrictEqual(JSON.parse(o.data),data)),'actual envelope movement relay order',15000)
  }
  await send({kind:'go',what:'unit@90:1',ids,x:6500,y:6200,target:0,queue:false,attack:false},701)
  p.relay.advance(room,45);await Promise.all([tickFor(p.host,35),tickFor(p.guest,35)])
  await send({kind:'go',what:'unit@315:'+ids.length,ids,x:7000,y:6600,target:0,queue:true,attack:false},702)
  p.relay.advance(room,300);await Promise.all([tickFor(p.host,280),tickFor(p.guest,280)])
  await waitFor(()=>[p.host,p.guest].every(client=>existsSync(join(client.home,'match.json'))&&existsSync(join(client.home,'match.bin'))),'formation envelope actual saved matches',30000)
  const x=readCheckpoint(p.host),y=readCheckpoint(p.guest)
  const left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
  assert.equal(x.meta.tick,y.meta.tick)
  assert(isDeepStrictEqual(left,right),'Independent saved game formation Worlds differ')
  for(const id of groups)assert.equal(left.owned.filter(u=>u.sq===id&&u.i===0).length,owned.filter(u=>u[36]===id).length)
  const resumed=await restart(p.guest,room.code)
  assert.equal(resumed.init.from,y.meta.tick)
  p.relay.advance(room,370)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===350,'host movement envelope digest'),first(p.guest,v=>v.digest&&v.at===350,'rejoined movement envelope digest')])
  assert.equal(da.digest,db.digest)
  console.log('  actual independent formation movement peer orders, saved tick',x.meta.tick,'and identical rejoined game digest tick350',da.digest)
 }finally{await dispose(p)}
})

const verifyReadyReport=(packet,seat)=>{
 const rows=expandedUnits(packet)
 const own=rows.find(u=>u[1]==='airport'&&u[2]===seat),other=rows.find(u=>u[1]==='airport'&&u[2]!==seat)
 assert(own&&other,'Both authored facilities must be present')
 const report=own.find(v=>v&&typeof v==='object'&&Array.isArray(v.planes))
 assert(report,'Owner has no actual berth report')
 assert.equal(report.limit,12)
 assert.deepEqual(report.planes.map(v=>v.slice(0,2)),[['airlift','ready']])
 assert(!other.find(v=>v&&typeof v==='object'&&Array.isArray(v.planes)),'Other owner berth inventory leaked')
 assert(rows.some(u=>u[1]==='lift'&&u[2]===seat),'Owned authored transport helipad member missing')
}
const verifySavedV4=world=>{
 for(const seat of [0,1]){
  const airport=world.owned.find(o=>o.k==='airport'&&o.i===seat)
  const pad=world.owned.find(o=>o.k==='heliport'&&o.i===seat)
  assert(airport&&pad)
  assert.equal(airport.turn??0,seat===0?1:0)
  assert.equal(airport.berths.size,1)
  const [id]=airport.berths
  const transport=world.ids[id],lift=world.owned.find(o=>o.k==='lift'&&o.i===seat)
  assert(transport&&lift)
  assert.equal(transport.k,'airlift');assert.equal(transport.i,seat)
  assert.equal(transport.home,airport.id);assert.equal(transport.inside,airport.id);assert.equal(transport.flight,'ready')
  assert.equal(lift.home,pad.id);assert.equal(lift.job,'idle')
 }
 for(const [seat,kind,x,y] of [[0,'landing',80,80],[1,'cargo',90,90]]){
  const transport=world.owned.find(o=>o.k===kind&&o.i===seat)
  assert(transport);assert.equal(Math.floor(transport.x),x);assert.equal(Math.floor(transport.y),y)
 }
}
// Real desktop TCP clients in the same authored fictional-squad match.
// No production relay, protocol switch or injected combat orders: the two
// ordinary command packets travel through the existing loopback relay.
if(only==='v4-infantry-air-classes')await runCase('v4-infantry-air-classes',async()=>{
 const p=await pair({digestAt:180})
 try{
  const s=scenarioV4();s.name='Infantry class QA';s.description='Grouped units and an ordinary flight';s.tags=['qa'];s.terrain=[]
  s.sites=[[0,'home',32,35,0],[1,'airport',83,110,0],[1,'home',132,135,0]]
  s.berths=[[1,'airlift',83,110]]
  s.units=[...Array.from({length:15},(_,i)=>[0,'rifle',113+i%5,109+(i/5|0),1]),[0,'mortar',55,45,2],[0,'mortar',56,45,2]]
  await prepareMatch(p,s);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,10)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  assert.equal(a.scenarioVersion,4);assert.equal(a.scenarioHash,b.scenarioHash)
  const initial=await first(p.host,v=>v.tick===0&&v.units?.length,'initial grouped infantry'),rows=expandedUnits(initial)
  const rifle=rows.filter(u=>u[1]==='rifle'&&u[2]===0&&u[36]&&u[3]>110&&u[3]<120)
  const mortars=rows.filter(u=>u[1]==='mortar'&&u[2]===0)
  assert.equal(rifle.length,15);assert(rifle.every(u=>u[36]===rifle[0][36]))
  assert.equal(mortars.length,2);assert(mortars[0][36]&&mortars.every(u=>u[36]===mortars[0][36]))
  const field=rows.find(u=>u[1]==='airport'&&u[2]===1);assert(field)
  const send=async(client,seat,data)=>{
   const from=r.orders.length;client.send({op:'command',data})
   await waitFor(()=>r.orders.slice(from).some(o=>o.seat===seat&&isDeepStrictEqual(JSON.parse(o.data),data)),'actual desktop command on relay',15000)
  }
  const fly={kind:'go',what:'line sortie',ids:[field[0]],x:12100,y:11000,target:0,queue:false}
  await send(p.guest,1,fly);p.relay.advance(r,90)
  const visible=v=>v.units?.length&&expandedUnits(v).find(u=>u[1]==='airlift'&&u[2]===1&&!u[13]&&u[3]>109&&u[3]<128)
  const frame=await first(p.host,visible,'real airborne plane near rifle squad'),plane=visible(frame)
  const data={kind:'go',what:'unit',ids:[-rifle[0][36]],x:Math.round(plane[3]*100),y:Math.round(plane[4]*100),target:plane[0],queue:false}
  await send(p.host,0,data);p.relay.advance(r,125)
  await Promise.all([tickFor(p.host,120),tickFor(p.guest,120)])
  const contactFrames=p.host.messages.filter(v=>v.tick>frame.tick&&v.units?.length).flatMap(expandedUnits).filter(u=>u[1]==='rifle'&&u[36]===rifle[0][36])
  assert(contactFrames.length>0,'no actual squad update after explicit target packet')
  assert(contactFrames.every(u=>u[25]!==plane[0]&&u[15]!=='attack'),'non-AA squad accepted an airborne plane attack')
  const advance={kind:'go',what:'unit',ids:data.ids,x:12200,y:11000,target:0,attack:true,queue:false}
  await send(p.host,0,advance);p.relay.advance(r,190)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===180,'host targeting digest'),first(p.guest,v=>v.digest&&v.at===180,'guest targeting digest')])
  assert.equal(da.digest,db.digest,'actual independent peers disagree on infantry class rules')
  const after=p.host.messages.filter(v=>v.tick>=120&&v.units?.length).flatMap(expandedUnits).filter(u=>u[1]==='rifle'&&u[36]===rifle[0][36])
  assert(after.length&&after.every(u=>u[25]!==plane[0]&&u[16]<0),'attack-move reacquired or fired at the excluded airborne plane')
  const flightFrames=p.host.messages.filter(v=>v.tick>=frame.tick&&v.units?.length).flatMap(expandedUnits).filter(u=>u[0]===plane[0]&&!u[13])
  assert(flightFrames.length&&flightFrames.every(u=>u[7]===u[8]),'airborne plane took damage from a non-AA squad')
  console.log('  Real V4 grouped rifle and mortar units, real guest flight, explicit and attack-move TCP orders and identical tick180 digest',da.digest)
 }finally{await dispose(p)}
})


// Actual authored game fixture, two independent desktop peers. The same
// ordinary game commands must yield identical reaction state and digest.
if(only==='v4-vehicle-squad-reactions')await runCase('v4-vehicle-squad-reactions',async()=>{
 const p=await pair({digestAt:250})
 try{
  const s=scenarioV4();s.name='Vehicle squad reaction QA';s.description='Fictional game squad reaction fixture';s.tags=['qa'];s.terrain=[]
  s.sites=[[0,'home',32,35,0],[1,'home',132,135,0]];s.berths=[]
  s.units=[[0,'tank',100,95,null],
   ...Array.from({length:15},(_,i)=>[1,'rifle',95+i%5,100+(i/5|0),1]),
   ...Array.from({length:15},(_,i)=>[1,'rifle',101+i%5,100+(i/5|0),2])]
  await prepareMatch(p,s);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,10)
  await Promise.all([initFor(p.host),initFor(p.guest)])
  const initial=await first(p.host,v=>v.tick===0&&v.units?.length,'initial vehicle and infantry'),rows=expandedUnits(initial)
  const tank=rows.find(u=>u[1]==='tank'&&u[2]===0&&u[3]>90&&u[3]<110)
  const rifles=rows.filter(u=>u[1]==='rifle'&&u[2]===1&&u[36]&&u[3]>90&&u[3]<110)
  assert(tank&&rifles.length===30)
  const ids=new Set(rifles.map(u=>u[0])),squads=[...new Set(rifles.map(u=>-u[36]))];assert.equal(squads.length,2)
  const send=async(client,seat,data)=>{
   const from=r.orders.length;client.send({op:'command',data})
   await waitFor(()=>r.orders.slice(from).some(o=>o.seat===seat&&isDeepStrictEqual(JSON.parse(o.data),data)),'actual desktop order on relay',15000)
  }
  await send(p.host,0,{kind:'up',what:'stand',ids:[tank[0]],x:0,y:0,target:0,queue:false})
  await send(p.guest,1,{kind:'go',what:'unit',ids:squads,x:Math.round(tank[3]*100),y:Math.round(tank[4]*100),target:tank[0],attack:true,queue:false})
  p.relay.advance(r,260)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===250,'host game reaction digest'),first(p.guest,v=>v.digest&&v.at===250,'guest game reaction digest')])
  assert.equal(da.digest,db.digest,'independent peers disagree after game reactions')
  for(const c of [p.host,p.guest]){
   const hits=c.messages.filter(v=>v.surgeReactions?.some(row=>ids.has(row[0])))
   assert(hits.length>0,'ordinary visible game reaction packet absent')
   assert(hits.some(f=>f.surgeReactions.filter(row=>ids.has(row[0])).length>1),'no simultaneous unit reactions')
   assert(hits.every(f=>f.surgeReactions.every(row=>row.length===3&&row[2]>row[1])))
  }
  const end=await first(p.host,v=>v.tick>=246&&Array.isArray(v.units),'final ordinary game rows')
  // Respect the ordinary bridge delta contract: an empty delta is valid
  // after all visible objects have settled, not an absent full frame.
  const known=new Map()
  for(const f of p.host.messages){
   if(!Array.isArray(f.units)||f.tick>end.tick)continue
   if(f.full||f.correction)known.clear()
   for(const id of f.gone??[])known.delete(id)
   for(const u of expandedUnits(f))known.set(u[0],u)
  }
  const alive=[...known.values()].filter(u=>ids.has(u[0])&&u[7]>0)
  assert(alive.length<15,'vehicle did not defeat multiple exposed ranks: '+alive.length)
  assert(known.get(tank[0])?.[7]>0,'representative game vehicle did not survive')
  console.log('  Actual two authored peers, two ordinary squads, per-unit visible reaction packets, identical tick250 digest',da.digest)
 }finally{await dispose(p)}
})


if(only.startsWith('v4-')){
 await runCase('v4-facility-rejoin',async()=>{
  const frozen=process.env.AON_SCENARIO_V4_BACKEND
  const p=await pair({digestAt:350,...frozen?{guestBackend:resolve(frozen)}:{}})
  if(frozen)console.log('  Cross-build V4 actual guest from frozen backend:',resolve(frozen))
  try{
   const s=scenarioV4(),expected=canonicalScenario(s)
   const reference=ok(await p.host.scenario('preview',{scenario:expected.canonical}),'V4 actual authoring preview')
   assert.equal(reference.hash,expected.hash);assert.deepEqual(reference.bases,[[40,40],[140,140]])
   assert.deepEqual(reference.authoredSites.filter(a=>a[1]==='airport').map(a=>[a[0],a[6]]),[[0,1],[1,0]])
   assert.deepEqual(reference.authoredBerths.map(b=>[b[0],b[1],b[7]]),[[0,'airlift','inside-ready'],[0,'lift','at-helipad'],[1,'airlift','inside-ready'],[1,'lift','at-helipad']])
   assert.deepEqual(reference.authoredUnits.map(u=>u.slice(0,4)),[[0,'landing',80,80],[1,'cargo',90,90]])
   const wrong=clone(s);wrong.berths.pop()
   assert.notEqual(canonicalScenario(wrong).hash,expected.hash,'Berth identity not part of canonical hash')
   const opened=await hostFile(p,expected.canonical),code=opened.lobby.room.code
   await importFile(p.guest,wrong)
   no(await p.guest.room('join',{code}),/Import|identical/i,'Different valid berth assignment cannot join')
   assert.equal(p.relay.scene().members.length,1,'Mismatched guest actually joined relay')
   await importFile(p.guest,expected.canonical);await joinFile(p,code);await ready(p)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,4),scenarioAnnouncement(expected.hash,4)])
   p.relay.advance(r,10);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){
    assert.equal(init.scenarioVersion,4);assert.equal(init.scenarioHash,expected.hash)
    assert.equal(init.scenarioName,expected.scenario.name);assert.equal(init.scenarioDescription,expected.scenario.description);assert.deepEqual(init.scenarioTags,expected.scenario.tags)
    assert.equal(init.terrain,reference.preview);assert.deepEqual(init.players.map(x=>x.team),s.seats.map(x=>x.team));assert.deepEqual(init.players.map(x=>x.color),s.seats.map(x=>x.color))
   }
   assert.equal(a.seat,0);assert.equal(b.seat,1)
   assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   const opening=await Promise.all([first(p.host,v=>v.tick===0&&v.units?.length,'V4 owner zero opening'),first(p.guest,v=>v.tick===0&&v.units?.length,'V4 owner one opening')])
   verifyReadyReport(opening[0],0);verifyReadyReport(opening[1],1)
   // Idle transport and civilian authored state only; no field orders.
   p.relay.advance(r,300);await Promise.all([tickFor(p.host,280),tickFor(p.guest,280)])
   await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&existsSync(join(c.home,'match.bin'))),'V4 actual saved matches',30000)
   const x=readCheckpoint(p.host),y=readCheckpoint(p.guest)
   assert.equal(x.meta.scenarioHash,expected.hash);assert.equal(y.meta.scenarioHash,expected.hash);assert.equal(x.meta.tick,y.meta.tick)
   const left=deserialize(Buffer.from(x.bytes)),right=deserialize(Buffer.from(y.bytes))
   // An explicitly selected actual frozen backend may not have the new
   // observer-only final counters. Never strip known metrics or normalize
   // a same-build save; every other gameplay/result byte stays in the check.
   if(frozen)for(const key of ['freightDelivered','marketExchange'])if(right.results.rows.every(row=>row[key]===undefined))for(const row of left.results.rows)delete row[key]
   assert(isDeepStrictEqual(left,right),'V4 independent decoded saved World graphs differ')
   verifySavedV4(right)
   const valid=await restart(p.guest,r.code);assert.equal(valid.init.scenarioVersion,4);assert.equal(valid.init.scenarioHash,expected.hash);assert.equal(valid.init.from,y.meta.tick)
   p.relay.advance(r,370)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===350,'V4 host digest'),first(p.guest,v=>v.digest&&v.at===350,'V4 rejoined digest')])
   assert.equal(da.digest,db.digest)
   console.log('  V4 owner rotated facilities, ready transport berths and deep-water placements: identical decoded save tick',x.meta.tick,'and rejoined digest tick350',da.digest)
   // Corrupt only the test guest's private cache, not the repository or
   // relay. A wrong content file must fail before publishing a battlefield.
   await restart(p.guest,r.code,{mutate:c=>writeFileSync(join(c.home,'scenario-cache',expected.hash+'.json'),canonicalScenario(wrong).canonical),error:/Import|identical|scenario|digest/i})
  }finally{await dispose(p)}
 })
 await runCase('v4-version-mismatch',async()=>{
  for(const key of ['AON_SCENARIO_V1_BACKEND','AON_SCENARIO_V2_BACKEND','AON_SCENARIO_V3_BACKEND']){
   const oldPath=process.env[key];assert(oldPath,'Set '+key+' to frozen actual backend')
   const p=await pair({guestBackend:resolve(oldPath)})
   try{
    const s=scenarioV4(),opened=await hostFile(p,s),code=opened.lobby.room.code
    no(await p.guest.scenario('import',{scenario:s}),/version|unknown|field/i,'Old actual bridge rejects V4 file')
    assert.equal(ok(await p.guest.room('list'),'old scenario list').lobby.rooms.length,0)
    no(await p.guest.room('join',{code}),/version|scenario/i,'Old actual bridge rejects V4 room')
    assert.equal(p.relay.scene().members.length,1)
   }finally{await dispose(p)}
  }
  const p=await pair()
  try{
   const s=scenarioV4();await prepareMatch(p,s);p.relay.mode('wrongV4Version')
   const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,170)
   for(const client of [p.host,p.guest]){
    await first(client,v=>v.error&&/different|confirm|scenario/i.test(v.error),'Wrong V4 version confirmation')
    assert(!client.messages.some(v=>v.init||v.tick!==undefined),'Wrong version published actual battlefield')
   }
  }finally{await dispose(p)}
 })
 for(const [version,make] of [[1,scenarioBase],[2,scenarioV2],[3,scenarioV3Civilian]])await runCase('v4-legacy-v'+version+'-peer',async()=>{
  const oldPath=process.env['AON_SCENARIO_V'+version+'_BACKEND'];assert(oldPath,'Set frozen actual legacy backend checkout')
  const p=await pair({digestAt:80,guestBackend:resolve(oldPath)})
  try{
   const s=make(),expected=canonicalScenario(s);await prepareMatch(p,expected.canonical)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,version),scenarioAnnouncement(expected.hash,version)])
   p.relay.advance(r,95);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion??1,version);assert.equal(init.scenarioHash,expected.hash)}
   assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'V4 upgraded legacy digest'),first(p.guest,v=>v.digest&&v.at===80,'Frozen legacy digest')])
   assert.equal(da.digest,db.digest)
   console.log('  V4 + frozen V'+version+' actual bridge matching legacy digest tick80',da.digest)
  }finally{await dispose(p)}
 })
}

if(only==='configured-template-peers')await registerConfiguredTemplateCase({runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,launchMatch,awaitConfirmations,confirmations,initFor,first,ok,no})

if(only.startsWith('v5-'))await registerV5Cases({runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no,legacyFixtures:[[1,scenarioBase],[2,scenarioV2],[3,scenarioV3Civilian],[4,scenarioV4]]})
if(only.startsWith('v6-'))await registerV6Cases({runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no})
if(only.startsWith('v7-'))await registerV7Cases({runCase,pair,dispose,canonicalScenario,scenarioAnnouncement,hostFile,importFile,joinFile,ready,prepareMatch,launchMatch,awaitConfirmations,confirmations,initFor,tickFor,first,readCheckpoint,restart,waitFor,ok,no})

await runCase('ordinary-room',async()=>{
 const frozen=process.env.AON_ORDINARY_PEER_BACKEND
 const p=await pair({digestAt:80,...frozen?{guestBackend:resolve(frozen)}:{}})
 if(frozen)console.log('  Cross-build ordinary actual guest from same-protocol frozen backend:',resolve(frozen))
 try{
  const options={title:'Normal QA',map:0,size:0,level:0,mode:0,seats:[{civ:0,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
  const made=await p.host.ordinary('create',options)
  assert(made.lobby&&!made.error)
  const code=made.lobby.room.code
  assert(!made.lobby.room.scenarioHash)
  no(await p.guest.room('join',{code}),/scenario|version/i,'scenario client blocked ordinary room')
  assert.equal(ok(await p.guest.room('list'),'scenario list excludes ordinary rooms').lobby.rooms.length,0)
  assert((await p.guest.ordinary('join',{code})).lobby)
  assert((await p.guest.ordinary('ready',{ready:true})).lobby)
  const open=await p.host.ordinary('start')
  assert(open.starting||open.init||open.lobby?.room.start)
  const guestOpen=await p.guest.ordinary('poll')
  assert(guestOpen.starting||guestOpen.init||guestOpen.lobby?.room.start)
  const r=p.relay.scene()
  await waitFor(()=>picks(r).length>=2,'ordinary opening picks')
  p.relay.advance(r,95)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  assert(a.online&&b.online);assert(!a.scenarioHash&&!b.scenarioHash)
  assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'ordinary host digest'),first(p.guest,v=>v.digest&&v.at===80,'ordinary guest digest')])
  assert.equal(da.digest,db.digest,'Ordinary room lockstep regressed')
  console.log('  matching actual ordinary-room digest tick80',da.digest)
 }finally{await dispose(p)}
})

if(only==='ordinary-previous-build')await runCase('ordinary-previous-build',async()=>{
 const frozen=process.env.AON_SCENARIO_V4_BACKEND;assert(frozen,'Set frozen scenario core checkout')
 const p=await pair({guestBackend:resolve(frozen)})
 try{
  const options={title:'New normal QA',map:0,size:0,level:0,mode:0,seats:[{civ:0,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
  const opened=await p.host.ordinary('create',options)
  assert(opened.lobby&&!opened.error)
  const code=opened.lobby.room.code,r=p.relay.scene()
  assert.equal((await p.guest.ordinary('list')).lobby.rooms.length,0,'Old ordinary backend listed a new ordinary room')
  assert((await p.guest.ordinary('join',{code})).error,'Old ordinary backend joined a new ordinary room')
  assert.equal(r.members.length,1)
  console.log('  Frozen scenario-core ordinary 2937 bridge rejects deeper ordinary 2938 room')
 }finally{await dispose(p)}
})

// Actual preceding desktop release with SAME installed civ mark, not a
// fabricated title. Both directions reject before relay join or World.
if(only==='civilization-previous-build')await runCase('civilization-previous-build',async()=>{
 const old=process.env.AON_PREVIOUS_DESKTOP_BACKEND;assert(old,'Set exact PC207, PC212, civilization-calibration, PC231/237/247/254/Gaul or V6/V7 backend')
 const text=readFileSync(join(resolve(old),'engine/bridge.mjs'),'utf8')
 const previousTokens=['protocol','scenarioProtocol',...Array.from({length:4},(_,i)=>'scenarioProtocolV'+(i+2))].map(key=>text.match(new RegExp("^const "+key+"='([^']+)'$",'m'))?.[1])
 const previousV6=text.match(/^const scenarioProtocolV6='([^']+)'$/m)?.[1];if(previousV6)previousTokens.push(previousV6)
 const previousV7=text.match(/^const scenarioProtocolV7='([^']+)'$/m)?.[1];if(previousV7)previousTokens.push(previousV7)
 const oldBlocks=[...['AoN202612319','AoN202612320'].map(prefix=>[prefix+'0',...Array.from({length:5},(_,i)=>prefix+(i+2))]),['AoN2027010100','AoN2027010101','AoN2027010102','AoN2027010103','AoN2027010104','AoN2027010105'],['AoN2027010110','AoN2027010112','AoN2027010113','AoN2027010114','AoN2027010115','AoN2027010116'],['AoN2027010120','AoN2027010122','AoN2027010123','AoN2027010124','AoN2027010125','AoN2027010126','AoN2027010127'],['AoN2027010130',...Array.from({length:7},(_,i)=>'AoN202701013'+(i+2))],['AoN2027010190',...Array.from({length:7},(_,i)=>'AoN202701019'+(i+1))],['AoN2027010200',...Array.from({length:7},(_,i)=>'AoN202701020'+(i+1))],['AoN2027010210',...Array.from({length:7},(_,i)=>'AoN202701021'+(i+1))],['AoN2027010220',...Array.from({length:7},(_,i)=>'AoN202701022'+(i+1))],['AoN2027010230',...Array.from({length:7},(_,i)=>'AoN202701023'+(i+1))],['AoN2027010240',...Array.from({length:7},(_,i)=>'AoN202701024'+(i+1))],['AoN2027010250',...Array.from({length:7},(_,i)=>'AoN202701025'+(i+1))]]
 const known=oldBlocks.some(tokens=>JSON.stringify(previousTokens)===JSON.stringify(tokens))
 assert(known,'expected exact known previous desktop protocol block, got '+previousTokens.join(','))
 const currentTokens=['AoN2027010260','AoN2027010261','AoN2027010262','AoN2027010263','AoN2027010264','AoN2027010265','AoN2027010266','AoN2027010267']
 const previous=await import(pathToFileURL(join(resolve(old),'engine/civs.mjs')).href)
 assert.equal(previous.mark,civMark,'equal pack marks isolate the desktop version')
 const cases=[[0,null],[1,scenarioBase],[2,scenarioV2],[3,scenarioV3Civilian],[4,scenarioV4],[5,scenarioV5RegionFixture]]
 if(previousV6)cases.push([6,()=>({...scenarioV5RegionFixture(),version:6,surfaces:[[25,25,4,'grass']]})])
 if(previousV7)cases.push([7,()=>({...scenarioV5RegionFixture(),version:7,surfaces:[[25,25,4,'grass']],triggers:{format:'age-of-nukes-scenario-triggers',version:4,regions:[],objectives:[],triggers:[{id:'boot',name:'Start',initiallyEnabled:true,maxFires:1,cooldownTicks:0,when:[{kind:'start'}],effects:[{kind:'message',title:'QA',text:'Civilian update',audience:'all'}]}]}})])
 for(const [version,make] of cases){
  const p=await pair({guestBackend:resolve(old)})
  try{
   const opts={title:'Desktop compatibility QA',map:0,size:0,level:0,mode:0,seats:[{civ:0,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
   const doc=make?.(),expected=doc&&canonicalScenario(doc)
   if(doc){const a=await importFile(p.host,expected.canonical),b=await importFile(p.guest,expected.canonical);assert.equal(a.hash,expected.hash);assert.equal(b.hash,expected.hash);assert.equal(a.canonical,b.canonical)}
   const open=async c=>version?ok(await c.room('create',{scenario:expected.canonical}),'create same canonical file'):await c.ordinary('create',opts)
   const list=async c=>version?ok(await c.room('list'),'scenario list').lobby.rooms:(await c.ordinary('list')).lobby.rooms
   const join=async(c,code)=>version?no(await c.room('join',{code}),/version|scenario/i,'previous desktop mismatch'):assert.match((await c.ordinary('join',{code})).error,/version/i)
   const leave=async c=>{
    if(version)return ok(await c.room('leave'),'scenario leave')
    const left=await c.ordinary('leave');assert(left.lobby&&!left.error)
    // Ordinary desktop Leave is followed by the native reset. The
    // accepted membership state is not cleared by a bare relay reply.
    c.send({op:'reset'})
    const cleared=await c.ordinary('list')
    assert(cleared.lobby&&!cleared.error);assert.equal(cleared.lobby.rooms.length,0)
   }
   const a=await open(p.host);assert(a.lobby&&!a.error)
   const currentTitle=p.relay.scene().title,joins=p.relay.count('join')
   assert(currentTitle.startsWith(roomToken(currentTokens[version],civMark)+' '))
   assert.equal((await list(p.guest)).length,0)
   await join(p.guest,a.lobby.room.code)
   assert.equal(p.relay.count('join'),joins);assert.equal(p.relay.scene().members.length,1)
   await leave(p.host)
   const b=await open(p.guest);assert(b.lobby&&!b.error)
   const oldToken=previousTokens[version]
   assert(p.relay.scene().title.startsWith(roomToken(oldToken,civMark)+' '))
   assert.equal((await list(p.host)).length,0)
   await join(p.host,b.lobby.room.code)
   assert.equal(p.relay.count('join'),joins);assert.equal(p.relay.scene().members.length,1)
   assert(![p.host,p.guest].some(c=>c.messages.some(v=>v.init||v.units)))
   console.log('  actual previous desktop/new',version?'authored V'+version:'ordinary','reject each other with equal civ mark',civMark||'(built-in)')
  }finally{await dispose(p)}
 }
})

// New ordinary room: two independent actual desktop bridges, shared local
// relay, map changed after joining, matching deterministic civilian opening.
if(only==='ordinary-willow-marsh')await runCase('ordinary-willow-marsh',async()=>{
 const p=await pair({digestAt:80})
 try{
  const options={title:'Willow Marsh QA',map:0,size:0,level:0,mode:0,seats:[{civ:0,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
  const opened=await p.host.ordinary('create',options);assert(opened.lobby&&!opened.error)
  const code=opened.lobby.room.code
  assert((await p.guest.ordinary('join',{code})).lobby)
  const base=opened.lobby.room.options,changed={...base,map:14}
  const edited=await p.host.ordinary('set',{options:changed,base});assert.equal(edited.lobby.room.options.map,14)
  const seen=await p.guest.ordinary('poll');assert.equal(seen.lobby.room.options.map,14)
  assert((await p.guest.ordinary('ready',{ready:true})).lobby)
  const h=await p.host.ordinary('start');assert(h.starting||h.init||h.lobby?.room.start)
  const g=await p.guest.ordinary('poll');assert(g.starting||g.init||g.lobby?.room.start)
  const r=p.relay.scene();await waitFor(()=>picks(r).length>=2,'marsh opening picks')
  p.relay.advance(r,95)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  assert(a.online&&b.online);assert.equal(a.map,14);assert.equal(b.map,14);assert.equal(a.n,184)
  assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'ordinary marsh host digest'),first(p.guest,v=>v.digest&&v.at===80,'ordinary marsh guest digest')]);assert.equal(da.digest,db.digest)
  console.log('  Two actual new ordinary peers changed joined room to Willow Marsh and match tick80 digest',da.digest)
 }finally{await dispose(p)}
})
// The three geographic maps are normal room choices, not scenario rooms.
if(only.startsWith('ordinary-geographic-'))for(const map of [15,16,17])for(const [count,mode] of [[2,0],[4,0],[8,0],[12,0],[8,6]])await runCase('ordinary-geographic-'+map+'-'+count+(mode===6?'-deathmatch':''),async()=>{
 const mark=count===8&&mode===0?500:80,p=await pair({digestAt:mark,maxCap:12})
 try{
  const options={title:'Geographic QA',map:0,size:0,level:0,mode,seats:Array.from({length:count},(_,i)=>({civ:i%9,color:i,team:i%2+1,bot:i>1}))}
  const opened=await p.host.ordinary('create',options);assert(opened.lobby&&!opened.error)
  const code=opened.lobby.room.code
  assert((await p.guest.ordinary('join',{code})).lobby)
  const base=opened.lobby.room.options,modified={...base,map,size:0}
  const edited=await p.host.ordinary('set',{options:modified,base});assert.equal(edited.lobby.room.options.map,map);assert.equal(edited.lobby.room.options.size,5)
  const seen=await p.guest.ordinary('poll');assert.equal(seen.lobby.room.options.map,map);assert.equal(seen.lobby.room.options.size,5);assert.equal(seen.lobby.room.options.seats.length,count)
  assert((await p.guest.ordinary('ready',{ready:true})).lobby)
  const h=await p.host.ordinary('start');assert(h.starting||h.init||h.lobby?.room.start)
  const g=await p.guest.ordinary('poll');assert(g.starting||g.init||g.lobby?.room.start)
  const r=p.relay.scene();await waitFor(()=>picks(r).length>=2,'geographic opening picks')
  p.relay.advance(r,95)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  for(const x of [a,b]){assert(x.online);assert.equal(x.map,map);assert.equal(x.n,448);assert.equal(x.players.length,count);assert(!x.scenarioHash)}
  assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
  if(count===8&&mode===0){
   p.relay.advance(r,350);await Promise.all([tickFor(p.host,330),tickFor(p.guest,330)])
   await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&readCheckpoint(c).meta.tick>=100),'real geographic ordinary checkpoint',40000)
   const m=readCheckpoint(p.guest).meta;assert.equal(m.tick,100)
   const reopened=await restart(p.guest,code);assert.equal(reopened.init.from,m.tick);assert.equal(reopened.init.map,map);assert.equal(reopened.init.n,448)
   p.relay.advance(r,530)
  }
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===mark,'geographic host digest'),first(p.guest,v=>v.digest&&v.at===mark,'geographic guest digest')]);assert.equal(da.digest,db.digest)
  console.log('  Actual ordinary map',map,count,'seats, Colossal, matching digest',da.digest,count===8&&mode===0?'with disk rejoin':mode===6?'Death Match':'')
 }finally{await dispose(p)}
})
// An ordinary geographic match uses the same held group movement syntax.
// Only civilian game actors and local isolated relay traffic are exercised.
if(only==='ordinary-formation-envelope')await runCase('ordinary-formation-envelope',async()=>{
 const p=await pair({digestAt:350})
 try{
  const custom=process.env.AON_FORMATION_CUSTOM_SEAT==='1'
  const {civs}=await engine('civs'),{builtIn}=await engine('sim')
  if(custom)assert(civs.length>0,'custom formation proof requires actual installed packs')
  const civ=custom?builtIn:0
  // The ordinary bridge uses the actual player's civ on each room request,
  // not the editable seat list alone, including the opening pick.
  p.host.civ=civ
  const options={title:'Ordinary formation QA',map:15,size:5,level:0,mode:0,seats:[{civ,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
  const opened=await p.host.ordinary('create',options);assert(opened.lobby&&!opened.error)
  const code=opened.lobby.room.code
  assert((await p.guest.ordinary('join',{code})).lobby)
  assert((await p.guest.ordinary('ready',{ready:true})).lobby)
  const h=await p.host.ordinary('start');assert(h.starting||h.init||h.lobby?.room.start)
  const g=await p.guest.ordinary('poll');assert(g.starting||g.init||g.lobby?.room.start)
  const room=p.relay.scene();await waitFor(()=>picks(room).length>=2,'ordinary formation opening picks')
  p.relay.advance(room,10)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
  for(const x of [a,b]){assert(x.online);assert.equal(x.map,15);assert.equal(x.n,448);assert(!x.scenarioHash);assert.equal(x.players[0].civ,civ)}
  const frame=await first(p.host,v=>v.tick===0&&v.units?.length,'ordinary opening game rows')
  const workers=expandedUnits(frame).filter(u=>u[2]===0&&u[1]==='worker'&&u[7]>0)
  assert(workers.length>=2,'ordinary opening starts with multiple civilian actors')
  const ids=workers.map(u=>u[0]).sort((x,y)=>x-y)
  const center=[3,4].map(axis=>Math.round(workers.reduce((n,u)=>n+u[axis],0)*100/workers.length))
  const send=async(data,serial)=>{
   const at=p.host.messages.length
   p.host.send({op:'squadPreview',request:serial,data})
   const preview=await first(p.host,v=>v.squadPreview===serial,'ordinary held preview',at)
   assert.deepEqual(preview.entities.map(e=>e.token),ids)
   assert(preview.entities.every(e=>e.kind==='worker'&&e.count===1))
   const from=room.orders.length
   p.host.send({op:'command',mark:serial,data})
   const mark=await first(p.host,v=>v.mark===serial,'ordinary committed mark',at)
   assert.deepEqual(mark.entities.map(e=>[e.token,e.kind,e.count]),preview.entities.map(e=>[e.token,e.kind,e.count]))
   await waitFor(()=>room.orders.slice(from).some(o=>o.seat===0&&isDeepStrictEqual(JSON.parse(o.data),data)),'ordinary exact movement order',15000)
  }
  await send({kind:'go',what:'unit@90:1',ids,x:center[0],y:center[1],target:0,queue:false,attack:false},801)
  p.relay.advance(room,45);await Promise.all([tickFor(p.host,35),tickFor(p.guest,35)])
  await send({kind:'go',what:'unit@315:'+ids.length,ids,x:center[0]+100,y:center[1]+100,target:0,queue:true,attack:false},802)
  p.relay.advance(room,300);await Promise.all([tickFor(p.host,280),tickFor(p.guest,280)])
  await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&readCheckpoint(c).meta.tick>=100),'ordinary held formation checkpoint',40000)
  const x=readCheckpoint(p.host),y=readCheckpoint(p.guest)
  assert.equal(x.meta.tick,y.meta.tick)
  assert(isDeepStrictEqual(deserialize(Buffer.from(x.bytes)),deserialize(Buffer.from(y.bytes))),'ordinary saved Worlds diverged')
  const reopened=await restart(p.guest,code);assert.equal(reopened.init.from,y.meta.tick);assert.equal(reopened.init.map,15)
  p.relay.advance(room,370)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===350,'ordinary host formation digest'),first(p.guest,v=>v.digest&&v.at===350,'ordinary rejoin formation digest')]);assert.equal(da.digest,db.digest)
  console.log('  Actual ordinary Colossal civilian formation peers, exact queued order, disk rejoin and tick350 digest',da.digest,custom?'installed custom seat':'built-in seat')
 }finally{await dispose(p)}
})

// New geographic choices must not admit an older ordinary client.
if(only==='ordinary-geographic-previous-build')await runCase('ordinary-geographic-previous-build',async()=>{
 const old=process.env.AON_PREVIOUS_DESKTOP_BACKEND;assert(old,'Set exact previous desktop source')
 const previous=await import(pathToFileURL(join(resolve(old),'engine/civs.mjs')).href);assert.equal(previous.mark,civMark)
 for(const map of [15,16,17]){
  const p=await pair({guestBackend:resolve(old)})
  try{
   const options={title:'New geographic QA',map,size:5,level:0,mode:0,seats:[{civ:0,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
   const opened=await p.host.ordinary('create',options);assert(opened.lobby&&!opened.error);assert.equal(opened.lobby.room.options.map,map)
   const joins=p.relay.count('join'),code=opened.lobby.room.code
   assert.equal((await p.guest.ordinary('list')).lobby.rooms.length,0)
   assert.match((await p.guest.ordinary('join',{code})).error,/version/i)
   assert.equal(p.relay.count('join'),joins);assert.equal(p.relay.scene().members.length,1)
  }finally{await dispose(p)}
 }
 console.log('  Actual previous desktop rejects all new geographic ordinary rooms before membership')
})
// Run against the exact frozen pre-Willow main checkout for release QA.
if(only==='ordinary-willow-previous-build')await runCase('ordinary-willow-previous-build',async()=>{
 const old=process.env.AON_ORDINARY_OLD_BACKEND;assert(old,'Set exact frozen pre-Willow backend')
 const p=await pair({guestBackend:resolve(old)})
 try{
  const options={title:'New ordinary QA',map:0,size:0,level:0,mode:0,seats:[{civ:0,color:0,team:0,bot:false},{civ:1,color:1,team:0,bot:false}]}
  const opened=await p.host.ordinary('create',options);assert(opened.lobby&&!opened.error)
  const code=opened.lobby.room.code,r=p.relay.scene(),joins=p.relay.count('join')
  assert.equal((await p.guest.ordinary('list')).lobby.rooms.length,0)
  assert((await p.guest.ordinary('join',{code})).error);assert.equal(p.relay.count('join'),joins);assert.equal(r.members.length,1)
  const base=opened.lobby.room.options,changed={...base,map:14}
  assert.equal((await p.host.ordinary('set',{options:changed,base})).lobby.room.options.map,14)
  assert.equal((await p.guest.ordinary('list')).lobby.rooms.length,0)
  assert((await p.guest.ordinary('join',{code})).error);assert.equal(p.relay.count('join'),joins);assert.equal(r.members.length,1)
  await p.host.ordinary('leave')
  const older=await p.guest.ordinary('create',{...options,title:'Old ordinary QA',map:13});assert(older.lobby&&!older.error)
  assert.equal((await p.host.ordinary('list')).lobby.rooms.length,0)
  assert((await p.host.ordinary('join',{code:older.lobby.room.code})).error)
  console.log('  Exact frozen ordinary 3120 and new 3121 reject each other before relay join, including old map0 and new map14')
 }finally{await dispose(p)}
})
// Scenario map keys and immutable protocol tokens V1–V5 were not extended.
// Verify actual frozen-main guest peers still load identical authored files
// and reach identical civilian world digests in all five versions.
if(only==='willow-legacy-scenarios')await runCase('willow-legacy-scenarios',async()=>{
 const old=process.env.AON_ORDINARY_OLD_BACKEND;assert(old,'Set exact frozen pre-Willow backend')
 const oldData=await import(pathToFileURL(join(old,'engine/scenario_data.mjs')).href)
 for(const [version,make] of [[1,scenarioBase],[2,scenarioV2],[3,scenarioV3Civilian],[4,scenarioV4],[5,scenarioV5RegionFixture]]){
  const p=await pair({digestAt:80,guestBackend:resolve(old)})
  try{
   const expected=canonicalScenario(make()),previous=oldData.canonicalScenario(make())
   assert.equal(expected.canonical,previous.canonical);assert.equal(expected.hash,previous.hash)
   await prepareMatch(p,expected.canonical)
   const r=await launchMatch(p);await awaitConfirmations(r)
   assert.deepEqual(confirmations(r).map(o=>JSON.parse(o.data).what),[scenarioAnnouncement(expected.hash,version),scenarioAnnouncement(expected.hash,version)])
   p.relay.advance(r,95);const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)])
   for(const init of [a,b]){assert.equal(init.scenarioVersion??1,version);assert.equal(init.scenarioHash,expected.hash)}
   assert.deepEqual(a.terrain,b.terrain);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.oilFields,b.oilFields)
   const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===80,'new scenario digest'),first(p.guest,v=>v.digest&&v.at===80,'frozen-main scenario digest')]);assert.equal(da.digest,db.digest)
   console.log('  Frozen-main scenario V'+version+' canonical/hash and actual peer digest80',da.digest)
  }finally{await dispose(p)}
 }
})

// Two actual loopback desktop clients, only ordinary civilian freight orders.
// Save at the pre-return mark, restart a process, then compare final receipts
// and the public gameplay fingerprint against the uninterrupted client.
if(only==='v2-freight-rejoin')await runCase('v2-freight-rejoin',async()=>{
 const frozen=process.env.AON_FREIGHT_PEER_BASELINE,p=await pair({digestAt:700,...frozen?{guestBackend:resolve(frozen)}:{}})
 try{
  const s=scenarioV2();s.name='Freight accounting rejoin';s.template.map='heartland';s.template.seed=0
  s.rules={...s.rules,era:2,speed:1};for(const seat of s.seats){seat.era=2;seat.stock=[5000,5000,5000,5000,5000]}
  s.terrain=Array.from({length:17},(_,i)=>[70,100+i,38,'deep-water']);s.resources=[];s.removals=[];s.triggers=null
  s.sites=[[0,'market',78,87],[0,'market',94,87],...Array.from({length:6},(_,i)=>[0,'road',80+i*2,86]),[0,'port',78,99],[0,'port',94,99]]
  s.units=[[0,'trade',80,86],[0,'cargo',79,108]]
  await prepareMatch(p,s);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,10)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)]);assert.equal(a.scenarioHash,b.scenarioHash)
  const frame=await first(p.host,v=>v.tick===0&&v.units?.length,'freight initial civilian rows'),rows=expandedUnits(frame)
  const truck=rows.find(u=>u[1]==='trade'&&u[2]===0),ship=rows.find(u=>u[1]==='cargo'&&u[2]===0)
  const market=rows.filter(u=>u[1]==='market'&&u[2]===0).at(-1),port=rows.filter(u=>u[1]==='port'&&u[2]===0).at(-1)
  assert(truck&&ship&&market&&port)
  const send=async(client,seat,data)=>{
   const from=r.orders.length;client.send({op:'command',data})
   await waitFor(()=>r.orders.slice(from).some(o=>o.seat===seat&&isDeepStrictEqual(JSON.parse(o.data),data)),'actual freight order on relay',15000)
  }
  const go=(u,b)=>({kind:'go',what:'',ids:[u[0]],x:Math.round(b[3]*100),y:Math.round(b[4]*100),target:b[0],queue:false})
  await send(p.host,0,go(truck,market));await send(p.host,0,go(ship,port));p.relay.advance(r,90)
  const paid=await first(p.host,v=>v.stock?.[2]>5000&&v.tick>=80,'first real truck credit')
  assert(!paid.results&&!paid.report)
  await send(p.host,0,{kind:'stop',ids:[truck[0]],what:'',x:0,y:0,target:0,queue:false})
  // Let the asynchronous first checkpoint settle before advancing another
  // 300 simulated ticks; the real bridge intentionally skips overlapping writes.
  p.relay.advance(r,350);await Promise.all([tickFor(p.host,330),tickFor(p.guest,330)])
  await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&readCheckpoint(c).meta.tick===100),'first real checkpoint',30000)
  await sleep(100)
  p.relay.advance(r,650);await Promise.all([tickFor(p.host,620),tickFor(p.guest,620)])
  await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&readCheckpoint(c).meta.tick>=400),'actual freight checkpoint',30000)
  const x=readCheckpoint(p.host),y=readCheckpoint(p.guest);assert.equal(x.meta.tick,y.meta.tick);assert.equal(x.meta.tick,400)
  let wx=deserialize(Buffer.from(x.bytes)),wy=deserialize(Buffer.from(y.bytes))
  const carried=wx.ids[ship[0]].trade?.load
  assert(carried>0,'checkpoint must hold real undelivered cargo')
  const recorded=wx.results.rows[0].freightDelivered
  assert(recorded.truckTrips>0&&recorded.truckSteel>0);assert.equal(recorded.shipTrips,0);assert.equal(recorded.shipSteel,0)
  if(frozen)for(const key of ['freightDelivered','marketExchange'])if(wy.results.rows.every(row=>row[key]===undefined))for(const row of wx.results.rows)delete row[key]
  assert(isDeepStrictEqual(wx,wy),'saved gameplay graph differs before restart')
  const rejoined=await restart(p.guest,r.code);assert.equal(rejoined.init.from,y.meta.tick)
  p.relay.advance(r,730)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===700,'freight host digest'),first(p.guest,v=>v.digest&&v.at===700,'freight rejoined digest')]);assert.equal(da.digest,db.digest)
  for(const c of [p.host,p.guest])assert(!c.messages.some(v=>v.tick!==undefined&&v.win===-1&&(v.results||v.report||Object.hasOwn(v,'freightDelivered'))),'premature freight results')
  await send(p.guest,1,{kind:'giveup',ids:[],what:'',x:0,y:0,target:0,queue:false})
  p.relay.advance(r,770)
  const [fa,fb]=await Promise.all([first(p.host,v=>v.results&&v.win!==-1,'host final freight'),first(p.guest,v=>v.results&&v.win!==-1,'rejoined final freight')])
  const totals=fa.results.rows[0].freightDelivered
  assert.equal(totals.truckTrips,recorded.truckTrips);assert.equal(totals.truckSteel,recorded.truckSteel)
  assert.equal(totals.shipTrips,1);assert.equal(totals.shipSteel,carried)
  assert.equal(totals.truckSteel+totals.shipSteel,fa.results.rows[0].income[2]);assert.equal(fa.stock[2]-5000,fa.results.rows[0].income[2])
  if(frozen)for(const key of ['freightDelivered','marketExchange'])if(fb.results.rows.every(row=>row[key]===undefined))for(const row of fa.results.rows)delete row[key]
  assert.deepEqual(fa.results,fb.results)
  console.log('  actual freight save tick',x.meta.tick,'carried',carried,'credited',totals,'rejoin digest',da.digest)
 }finally{await dispose(p)}
})

// Actual two-peer manual/standing commodity trade, stable save and restart.
// With a prior same-protocol build, restart that player's old checkpoint
// in the new recorder: unavailable complete history must remain unknown.
if(only==='v2-market-rejoin')await runCase('v2-market-rejoin',async()=>{
 const frozen=process.env.AON_MARKET_PEER_BASELINE,p=await pair({digestAt:500,...frozen?{guestBackend:resolve(frozen)}:{}})
 try{
  const s=scenarioV2();s.name='Market cash flow rejoin';s.template.map='heartland';s.template.seed=0
  s.rules={...s.rules,era:2,speed:1};for(const seat of s.seats){seat.era=2;seat.stock=[700,1000,1000,1000,5000]}
  s.terrain=[];s.resources=[];s.removals=[];s.triggers=null;s.sites=[[0,'market',78,87],[1,'market',94,87]];s.units=[]
  await prepareMatch(p,s);const r=await launchMatch(p);await awaitConfirmations(r);p.relay.advance(r,10)
  const [a,b]=await Promise.all([initFor(p.host),initFor(p.guest)]);assert.equal(a.scenarioHash,b.scenarioHash)
  const initial=await Promise.all([first(p.host,v=>v.tick===0&&v.units?.length,'seat0 market opening'),first(p.guest,v=>v.tick===0&&v.units?.length,'seat1 market opening')])
  const market0=expandedUnits(initial[0]).find(u=>u[1]==='market'&&u[2]===0),market1=expandedUnits(initial[1]).find(u=>u[1]==='market'&&u[2]===1)
  assert(market0&&market1)
  const send=async(client,seat,data)=>{
   const from=r.orders.length;client.send({op:'command',data})
   await waitFor(()=>r.orders.slice(from).some(o=>o.seat===seat&&isDeepStrictEqual(JSON.parse(o.data),data)),'ordinary market order on relay',15000)
  }
  const command=(client,seat,market,what,queue=false)=>send(client,seat,{kind:'up',what,ids:[market[0]],x:0,y:0,target:0,queue})
  await command(p.host,0,market0,'buy2',true);await command(p.guest,1,market1,'sell2',true)
  await command(p.host,0,market0,'reserve0');await command(p.guest,1,market1,'restock2');await command(p.guest,1,market1,'restock2')
  p.relay.advance(r,350);await Promise.all([tickFor(p.host,330),tickFor(p.guest,330)])
  await waitFor(()=>[p.host,p.guest].every(c=>existsSync(join(c.home,'match.json'))&&readCheckpoint(c).meta.tick===100),'real market checkpoint',30000)
  const x=readCheckpoint(p.host),y=readCheckpoint(p.guest);assert.equal(x.meta.tick,y.meta.tick)
  const wx=deserialize(Buffer.from(x.bytes)),wy=deserialize(Buffer.from(y.bytes)),recorded=wx.results.rows.map(row=>row.marketExchange)
  assert.deepEqual(recorded[0].bought,[0,0,5,0]);assert.deepEqual(recorded[0].sold,[2,0,0,0])
  assert.deepEqual(recorded[1].sold,[0,0,5,0]);assert.deepEqual(recorded[1].bought,[0,0,2,0])
  if(frozen){assert(wy.results.rows.every(row=>row.marketExchange===undefined));for(const key of ['marketExchange','freightDelivered'])if(wy.results.rows.every(row=>row[key]===undefined))for(const row of wx.results.rows)delete row[key]}
  assert(isDeepStrictEqual(wx,wy),'market checkpoint gameplay graph differs')
  // Real executable upgrade during rejoin; the saved previous recorder is
  // unknown even after this now-current process receives further trades.
  if(frozen)p.guest.backendPath=backend
  const restored=await restart(p.guest,r.code);assert.equal(restored.init.from,y.meta.tick)
  await command(p.guest,1,market1,'buy1')
  p.relay.advance(r,530)
  const [da,db]=await Promise.all([first(p.host,v=>v.digest&&v.at===500,'market host digest'),first(p.guest,v=>v.digest&&v.at===500,'market rejoined digest')]);assert.equal(da.digest,db.digest)
  for(const c of [p.host,p.guest])assert(!c.messages.some(v=>v.tick!==undefined&&v.win===-1&&(v.results||v.report||Object.hasOwn(v,'marketExchange'))),'premature market results')
  await send(p.guest,1,{kind:'giveup',ids:[],what:'',x:0,y:0,target:0,queue:false});p.relay.advance(r,570)
  const [fa,fb]=await Promise.all([first(p.host,v=>v.results&&v.win!==-1,'host final market'),first(p.guest,v=>v.results&&v.win!==-1,'rejoined final market')])
  const [left,right]=fa.results.rows.map(row=>row.marketExchange)
  assert.deepEqual(left.bought,[0,0,5,0]);assert.deepEqual(left.sold,[2,0,0,0])
  assert.deepEqual(right.bought,[0,1,5,0]);assert.deepEqual(right.sold,[0,0,5,0])
  assert.equal(5000+fa.results.rows[0].income[4]-left.moneySpent+left.moneyReceived,fa.stock[4]);assert.equal(5000+fa.results.rows[1].income[4]-right.moneySpent+right.moneyReceived,fb.stock[4])
  assert.deepEqual(fa.results.marketLots,{lot:100,bought:[0,1,10,0],sold:[2,0,5,0]})
  if(frozen){assert(fb.results.rows.every(row=>row.marketExchange===undefined));for(const key of ['marketExchange','freightDelivered'])if(fb.results.rows.every(row=>row[key]===undefined))for(const row of fa.results.rows)delete row[key]}
  assert.deepEqual(fa.results,fb.results)
  console.log('  actual market save tick',x.meta.tick,'final receipts',left,right,'rejoin digest',da.digest,'legacy upgrade',!!frozen)
 }finally{await dispose(p)}
})

await Promise.all([...clients].map(c=>c.stop()))
for(const relay of relays)relay.close()
rmSync(temp,{recursive:true,force:true})
if(!ran){console.error('Unknown selected scenario QA case:',only);process.exitCode=1}
else if(fail.length){console.error('Failed scenario QA cases:',fail.join(', '));process.exitCode=1}
else console.log('All selected scenario multiplayer/security QA cases passed (local relay double only).')
