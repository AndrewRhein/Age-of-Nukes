// Two independently authenticated production bridge processes over a loopback
// relay with the actual immutable title, setup/ready/start/sync protocol.
// No external service, and exclusively peaceful civilian orders.
import assert from 'node:assert/strict'
import {createServer as http} from 'node:http'
import {createServer as tcp} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {encode,parse,change} from '../engine/lobby.mjs'
import {price} from '../engine/roster.mjs'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn,label,ms=30000){const end=Date.now()+ms;do{const v=fn();if(v)return v;await wait(10)}while(Date.now()<end);throw Error('Timeout: '+label)}
const options=(mask,map=12)=>({title:'Shared QA',map,size:0,mode:0,level:0,resources:3,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2,cheats:false,sharedRules:mask,seats:[{civ:0,color:0,team:1,bot:false},{civ:1,color:1,team:2,bot:false},{civ:2,color:2,team:3,bot:true},{civ:3,color:3,team:4,bot:true}]})
function makeRelay(){
 const rooms=new Map(),log=[];let serial=0,mode='',joinCalls=0,gate=null
 const view=r=>({name:r.title,code:r.code,cap:r.cap,players:r.members.map((p,i)=>({name:p.name,civ:p.civ,ready:i===0||p.ready})),chat:r.chat.slice(-30),...r.start?{start:r.start,seed:301}:{},...mode==='growth-extras'?{aiGrowthTarget:500,aiGrowthVersion:9,aiTargets:Array(12).fill(500)}:{}})
 const add=(r,seat,c,stamp=r.clock)=>{const seq=r.orders.length+1;r.orders.push({seq,nonce:seq,seat,stamp,data:JSON.stringify(c)})}
 function reply(b){
  log.push(structuredClone(b))
  if(b.op==='list')return {rooms:[...rooms.values()].filter(r=>!r.start).map(view)}
  if(b.op==='create'){
   assert(b.title.length<=48);const code='QA'+(++serial),r={code,title:b.title,cap:b.cap,members:[{key:b.key,name:b.name,civ:b.civ,ready:true}],chat:[],start:0,clock:Date.now(),orders:[],batches:new Set()}
   rooms.set(code,r);return {room:view(r),seat:0}
  }
  const r=rooms.get(b.code);if(!r)return {error:'Room unavailable'}
  let seat=r.members.findIndex(m=>m.key===b.key)
  if(b.op==='peek')return {room:view(r)}
  if(b.op==='join'){
   joinCalls++
   if(seat>=0)return {room:view(r),seat}
   if(r.start||r.members.length>=r.cap)return {error:'Already started or full'}
   seat=r.members.length;r.members.push({key:b.key,name:b.name,civ:b.civ,ready:false});return {room:view(r),seat}
  }
  if(seat<0)return {error:'Not in room'}
  if(b.op==='poll')return {room:view(r),seat}
  if(b.op==='chat'){assert(String(b.msg).length<=90);r.chat.push(r.members[seat].name+': '+b.msg);return {room:view(r),seat}}
  if(b.op==='ready'){r.members[seat].ready=b.ready===true;return {room:view(r),seat}}
  if(b.op==='start'){
   if(seat!==0||r.members.length<2||!r.members.every((m,i)=>!i||m.ready))return {error:'Not ready'}
   r.start=r.clock+1500;return {room:view(r),seat}
  }
  if(b.op==='leave'){return {ok:true}}
  if(b.op==='sync'){
   const batch=b.key+'/'+b.batch
   if(b.q?.length&&!r.batches.has(batch)){
    r.batches.add(batch)
    for(const input of b.q){const c=structuredClone(input)
     if(seat===1&&c.kind==='pick'&&Object.hasOwn(c,'readySetup')){
      if(mode==='growth-bad-ready')c.readySetup=encode({...parse(c.readySetup),aiGrowthTarget:0})
      if(mode==='ready-missing')delete c.readySetup
      if(mode==='ready-forged')c.readySeat=0
      if(mode==='ready-civ')c.readyCiv=(c.readyCiv+1)%9
      if(mode==='ready-hero')c.readyHero=c.readyHero===189?190:189
      if(mode==='ready-conflict'){add(r,seat,c);c.readySetup=encode({...parse(c.readySetup),map:14});add(r,seat,c,r.start+1000);continue}
      if(mode==='ready-duplicate'){add(r,seat,c);add(r,seat,c,r.start+1000);continue}
     }
     if(seat===1&&c.kind==='pick'&&Object.hasOwn(c,'heroModel')){
      if(mode==='hero-missing')delete c.heroModel
      if(mode==='hero-wrong')c.heroModel=999
      if(mode==='hero-forged')c.seat=0
      if(mode==='hero-conflict'){add(r,seat,c);c.heroModel=c.heroModel===189?190:189;add(r,seat,c,r.start+1000);continue}
      if(mode==='hero-late'){add(r,seat,c,r.start+16000);continue}
     }
     if(seat===1&&c.kind==='setup'){
      if(mode==='growth-bad-setup')c.what=encode({...parse(c.what),aiGrowthTarget:0})
      if(mode==='omit')continue
      if(mode==='wrong-mask')c.what=encode({...parse(c.what),sharedRules:3})
      if(mode==='different-setup')c.what=encode({...parse(c.what),map:14})
      if(mode==='late-conflict'){add(r,seat,c);c.what=encode({...parse(c.what),sharedRules:3});add(r,seat,c,r.start+12000);continue}
     }
     add(r,seat,c)
    }
   }
   return {orders:r.orders.filter(o=>o.seq>(+b.after||0)).slice(0,256),clock:r.clock}
  }
  return {error:'Unexpected '+b.op}
 }
 const server=http(async(req,res)=>{let body='';for await(const c of req)body+=c;let data;try{const request=JSON.parse(body);data=reply(request);if(gate&&gate.op===request.op){const current=gate;gate=null;current.seen=true;await current.promise}}catch(e){data={error:e.message}};res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}).listen(0,'127.0.0.1')
 const api={server,rooms,log,get scene(){return [...rooms.values()][0]},get joins(){return joinCalls},set mode(v){mode=v},defer(op){let release;const value={op,seen:false,promise:new Promise(r=>release=r),release:()=>release()};gate=value;return value},advance(ms){const r=this.scene;r.clock=Math.max(r.clock,r.start+ms)},close(){server.closeAllConnections();server.close();relays.delete(api)}}
 relays.add(api);return api
}
const scratch=mkdtempSync(join(tmpdir(),'shared-rules-peer-'))
const relays=new Set(),clients=[];let serial=0
class Client{
 constructor(relay,name,civ,home){this.relay=relay;this.name=name;this.civ=civ;this.home=home||mkdtempSync(join(scratch,'client-'));this.messages=[];this.stderr='';clients.push(this)}
 async launch(digest=0){
  const server=tcp().listen(0,'127.0.0.1');await once(server,'listening');const token='peer'+(++serial)
  const shim=`const f=globalThis.fetch;globalThis.fetch=async(_,o)=>f('http://127.0.0.1:${this.relay.server.address().port}/',o)`
  this.child=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(shim),'engine/bridge.mjs',String(server.address().port),token,this.home],{env:{...process.env,CIVS:'none',AON_DIGEST_AT:String(digest)},stdio:['ignore','ignore','pipe']});this.child.stderr.on('data',d=>this.stderr+=d);this.child.on('exit',()=>this.exited=true)
  this.socket=await Promise.race([once(server,'connection').then(v=>v[0]),wait(10000).then(()=>{throw Error('Bridge not connected')})]);server.close();this.socket.on('error',()=>{})
  createInterface({input:this.socket}).on('line',l=>this.messages.push(JSON.parse(l)))
  await this.find(p=>p.token===token,'token');return this
 }
 send(v){this.socket.write(JSON.stringify(v)+'\n')}
 find(fn,label,from=0,ms=30000){return until(()=>{const p=this.messages.slice(from).find(fn);if(p)return p;if(this.exited)throw Error(this.stderr||'Bridge exited');return null},this.name+' '+label,ms)}
 async room(action,args={}){const from=this.messages.length;this.send({op:'room',name:this.name,civ:this.civ,action,args});return this.find(p=>p.lobby||p.error&&!p.sharedHeroDraft||p.starting||p.init,action,from)}
 async stop(){if(this.socket)this.socket.destroy();if(!this.exited&&this.child){this.child.kill();await until(()=>this.exited,'bridge exit',5000)}}
}
const last=(c,pred)=>c.messages.findLast(pred)
async function opened(mask,map,mode='',digest=0,heroChoices=null,extra={}){
 const relay=makeRelay();await once(relay.server,'listening');relay.mode=mode
 const host=await new Client(relay,'Same',0).launch(digest),guest=await new Client(relay,'Same',1).launch(digest)
 const create=await host.room('create',{...options(mask,map),...extra});assert(create.lobby&&!create.error,create.error)
 const code=create.lobby.room.code,join=await guest.room('join',{code});assert(join.lobby&&!join.error,join.error)
 const setup=create.lobby.room.setup
 if(mask){
  assert.equal(join.lobby.room.options.sharedRules,mask)
  // Textual impersonation of a host cannot alter the immutable title mask.
  const wrong=encode({...parse(setup),sharedRules:mask===7?3:7})
  await guest.room('chat',{msg:change(setup,wrong)});await guest.room('chat',{msg:'sync '+setup+' '+wrong})
  assert.equal((await host.room('poll')).lobby.room.setup,setup)
  assert.match((await guest.room('set',{base:parse(setup),options:parse(wrong)})).error,/fixed/)
  assert.match((await guest.room('start')).error,/host/)
 }
 const choose=async(client,seat,id,claimed=seat)=>{const from=client.messages.length;client.send({op:'shared_hero_choice',roomCode:code,seat:claimed,heroModel:id});return client.find(v=>v.sharedHeroDraft,'local opening draft',from)}
 if(heroChoices){
  assert(!(await choose(guest,1,heroChoices[1],0)).ok,'Guest cannot choose for host')
  assert(!(await choose(guest,1,999)).ok,'Unknown stable identity rejected')
  const [h,g]=await Promise.all([choose(host,0,heroChoices[0]),choose(guest,1,heroChoices[1])]);assert(h.ok&&g.ok);assert.equal(h.heroModel,heroChoices[0]);assert.equal(g.heroModel,heroChoices[1])
  const hold=relay.defer('ready'),pending=guest.room('ready',{ready:true})
  try{await until(()=>hold.seen,'Ready response held');assert(!(await choose(guest,1,heroChoices[1]===189?190:189)).ok,'Pending authenticated Ready locks draft immediately')}finally{hold.release()}
  assert((await pending).lobby)
  assert(!(await choose(guest,1,heroChoices[1]===189?190:189)).ok,'Guest must cancel ready before changing choice')
 }else assert((await guest.room('ready',{ready:true})).lobby)
 if(heroChoices){const hold=relay.defer('start'),pending=host.room('start');try{await until(()=>hold.seen,'Start response held');assert(!(await choose(host,0,heroChoices[0]===189?190:189)).ok,'Pending authenticated Start locks host draft immediately')}finally{hold.release()}assert((await pending).starting)}else assert((await host.room('start')).starting);assert((await guest.room('poll')).starting)
 await until(()=>relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='pick').length>=2,'both opening picks')
 if(mode!=='omit')await until(()=>relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='setup').length>=2,'both setup requests')
 return {relay,host,guest,code,setup}
}
async function cleanup(p){await Promise.all([p.host.stop(),p.guest.stop()]);p.relay.close()}
const units=p=>p.units&&Array.isArray(p.units),field=(p,seat)=>p.units?.find(u=>u[1]==='field'&&u[2]===seat)
export {opened,cleanup,Client,last,until,wait,makeRelay,options}
export async function closeHarness(){await Promise.all(clients.map(c=>c.stop().catch(()=>{})));for(const relay of relays)relay.close();rmSync(scratch,{recursive:true,force:true})}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href)try{
 const p=await opened(7,12,'',500)
 try{
  p.relay.advance(10000);await wait(400)
  assert(!last(p.host,v=>v.init||v.digest||v.units)&&!last(p.guest,v=>v.init||v.digest||v.units),'No world output before authenticated agreement window closes')
  p.relay.advance(15100)
  const [hi,gi]=await Promise.all([p.host.find(v=>v.init,'host init'),p.guest.find(v=>v.init,'guest init')])
  assert.deepEqual(hi.sharedRules,{version:2,mask:7});assert.deepEqual(gi.sharedRules,hi.sharedRules);assert.equal(hi.seat,0);assert.equal(gi.seat,1);assert.equal(hi.map,12);assert.deepEqual(hi.terrain,gi.terrain)
  const [h,g]=await Promise.all([p.host.find(v=>units(v)&&field(v,0)&&field(v,1),'host field snapshot'),p.guest.find(v=>units(v)&&field(v,0)&&field(v,1),'guest field snapshot')])
  assert.equal(field(h,0)[34].field.capacity,300);assert.equal(field(g,1)[34].field.capacity,300);assert.equal(field(h,1)[34],null);assert.equal(field(g,0)[34],null)
  // Both independent peers use real placement/ordinary paid field commands.
  let id=0
  async function fieldOrder(client,snapshot,seat){
   const f=field(snapshot,seat),worker=snapshot.units.find(u=>u[1]==='worker'&&u[2]===seat);let site
   find:for(const rad of [4,6,8,10,12])for(let d=0;d<8;d++){
    const a=d*Math.PI/4,request=++id,from=client.messages.length;client.send({op:'check',request,k:'field',x:f[3]+Math.cos(a)*rad,y:f[4]+Math.sin(a)*rad})
    const q=await client.find(v=>v.check==='field'&&v.request===request,'field quote',from)
    if(q.valid&&!q.uncertain){site=q;break find}
   }
   assert(site);client.send({op:'command',data:{kind:'build',what:'field',ids:[worker[0]],x:Math.round(site.x*100),y:Math.round(site.y*100)}})
   return {site,worker,f,seat}
  }
  const [a,b]=await Promise.all([fieldOrder(p.host,h,0),fieldOrder(p.guest,g,1)])
  await until(()=>p.relay.scene.orders.filter(o=>JSON.parse(o.data).kind==='build').length>=2,'both actual field orders')
  p.relay.advance(18000)
  const row=(v,o)=>v.units?.find(u=>u[1]==='field'&&u[2]===o.seat&&u[0]!==o.f[0]&&u[3]===o.site.x&&u[4]===o.site.y)
  const [hp,gp]=await Promise.all([p.host.find(v=>row(v,a),'host actual paid field'),p.guest.find(v=>row(v,b),'guest actual paid field')])
  assert(row(hp,a)[34].field);assert(row(gp,b)[34].field);assert.equal(hp.stock[1],h.stock[1]-price({civ:0,tech:{}},'field')[1]);assert.equal(gp.stock[1],g.stock[1]-price({civ:1,tech:{}},'field')[1])
  // Search the received actual map for a real inland river crossing. The
  // host requests its typed paid quote through the same live native API.
  const n=hi.n,terrain=Buffer.from(hi.terrain,'base64'),wet=(x,y)=>[[-1,-1],[0,-1],[-1,0],[0,0]].some(([dx,dy])=>terrain[x+dx+(y+dy)*n]<128)
  let corridor
  find:for(let y=10;y<n-10;y+=2){
   if(y<n*.22||y>n*.78||Math.abs(y-n/2)<n*.065)continue
   let first=null
   for(let x=10;x<n-10;x+=2){
    if(wet(x,y)){first??=x;continue}
    if(first===null)continue
    const left=first,right=x-2;first=null;if(left<25||right>n-25||right-left<2)continue
    const request=++id,from=p.host.messages.length,start=left-4+y*n,tx=right+4
    p.host.send({op:'check',request,k:'road',x:tx,y,start})
    const quote=await p.host.find(v=>v.check==='road'&&v.request===request,'live road/bridge quote',from)
    if(quote.infrastructure&&quote.valid&&!quote.uncertain&&quote.roadCount>=2&&quote.bridgeCount>=2){corridor={quote,start,x:tx,y};break find}
   }
  }
  assert(corridor,'actual live typed mixed corridor');const otherWorker=h.units.find(u=>u[1]==='worker'&&u[2]===0&&u[0]!==a.worker[0]);assert(otherWorker)
  p.host.send({op:'command',data:{kind:'buildInfrastructure',what:'road',ids:[otherWorker[0]],target:corridor.start,x:corridor.x*100,y:corridor.y*100}})
  await until(()=>p.relay.scene.orders.some(o=>JSON.parse(o.data).kind==='buildInfrastructure'),'actual shared corridor command')
  p.relay.advance(20000)
  const corridorRows=v=>v.units?.filter(u=>u[2]===0&&['road','bridge'].includes(u[1])&&corridor.quote.segments.some(([j,k])=>Math.floor(u[3])+Math.floor(u[4])*n===j&&u[1]===k))||[]
  const hr=await p.host.find(v=>corridorRows(v).length===corridor.quote.segments.length,'host paid corridor')
  assert.equal(hr.stock[1],hp.stock[1]-corridor.quote.cost[1])
  // The other seat's unfinished reserved sites remain private; verify the
  // same actual transaction through the deterministic peer digest instead.
  console.log('Pass: actual shared typed road/bridge corridor, owner paid all approved plates',corridor.quote.roadCount,corridor.quote.bridgeCount)
  // Save on the normal stable mark; reopen the same authenticated guest.
  p.relay.advance(23000)
  await until(()=>existsSync(join(p.guest.home,'match.json')),'ordinary persisted shared save',40000)
  const meta=JSON.parse(readFileSync(join(p.guest.home,'match.json'),'utf8'));assert.equal(meta.sharedRules,7);assert.equal(meta.sharedRulesVersion,2);assert.equal(meta.setup,p.setup);assert.equal(meta.build,'AoN2027010260')
  const home=p.guest.home;await p.guest.stop();p.guest=await new Client(p.relay,'Same',1,home).launch(500)
  p.guest.send({op:'rejoin',name:'Same'})
  const resumed=await p.guest.find(v=>v.init,'verified shared rejoin',0,35000)
  assert.equal(resumed.from,meta.tick);assert.deepEqual(resumed.sharedRules,hi.sharedRules)
  p.relay.advance(27000)
  const [d1,d2]=await Promise.all([p.host.find(v=>v.digest&&v.at===500,'host tick500'),p.guest.find(v=>v.digest&&v.at===500,'guest tick500')]);assert.equal(d1.digest,d2.digest)
  console.log('Pass: same authenticated host/guest setup, no premature terrain, two actual paid civilian field orders, owner privacy, stable disk rejoin and identical civilian-aware tick500 digest',d1.digest)
  // A stale local save cannot override the canonical room's immutable rules.
  await p.guest.stop();const stale=JSON.parse(readFileSync(join(home,'match.json'),'utf8'));stale.sharedRules=3;writeFileSync(join(home,'match.json'),JSON.stringify(stale))
  p.guest=await new Client(p.relay,'Same',1,home).launch(500);p.guest.send({op:'rejoin',name:'Same'})
  const rebuilt=await p.guest.find(v=>v.init,'rejoin from original authenticated orders',0,35000)
  assert(!rebuilt.from);assert.deepEqual(rebuilt.sharedRules,hi.sharedRules);assert.equal((await p.guest.find(v=>v.digest&&v.at===500,'replayed civilian digest')).digest,d1.digest)
  await p.guest.stop();const session=JSON.parse(readFileSync(join(home,'session.json'),'utf8'));session.sharedRules=3;writeFileSync(join(home,'session.json'),JSON.stringify(session))
  p.guest=await new Client(p.relay,'Same',1,home).launch();p.guest.send({op:'rejoin',name:'Same'})
  assert.match((await p.guest.find(v=>v.error,'stale session rejected')).error,/shared room rules/);assert(!last(p.guest,v=>v.init||v.units))
  console.log('Pass: stale saved marker discarded and replayed exact tick500; stale session binding rejected before world output')
 }finally{await cleanup(p)}
 for(const fault of ['omit','wrong-mask','different-setup','late-conflict']){
  const p=await opened(7,12,fault)
  try{
   p.relay.advance(16000)
   const [h,g]=await Promise.all([p.host.find(v=>v.sharedRoomError,'host refused'),p.guest.find(v=>v.sharedRoomError,'guest refused')])
   assert.match(h.error,/confirm|conflicting/);assert.match(g.error,/confirm|conflicting/)
   assert(!last(p.host,v=>v.init||v.units||v.digest)&&!last(p.guest,v=>v.init||v.units||v.digest),fault+' allowed world output')
   console.log('Pass: refused',fault,'without any world output on either peer')
  }finally{await cleanup(p)}
 }
 {const p=await opened(0,14,'',80)
 try{
  p.relay.advance(5000)
  const [h,g]=await Promise.all([p.host.find(v=>v.init,'default Willow host'),p.guest.find(v=>v.init,'default Willow guest')]);assert.equal(h.map,14);assert.deepEqual(h.terrain,g.terrain);assert(!h.sharedRules&&!g.sharedRules);assert(!h.finiteFarmRules&&!g.unifiedRoads)
  const [a,b]=await Promise.all([p.host.find(v=>v.digest&&v.at===80,'default host digest'),p.guest.find(v=>v.digest&&v.at===80,'default guest digest')]);assert.equal(a.digest,b.digest)
  console.log('Pass: ordinary default Willow map no shared marker and same tick80')
 }finally{await cleanup(p)}}
 console.log('Pass: actual independent ordinary shared peers, immutable room authority, rule agreement, civilian transactions, owner privacy, disk rejoin, failure closed, default Willow compatibility')
}finally{await closeHarness()}
