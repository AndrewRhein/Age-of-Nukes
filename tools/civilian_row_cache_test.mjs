// Real local bridge snapshot, generated terrain/neutral deposits and
// civilian-only authored workers. No public networking or combat orders.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {encodeCivilianDelta as probeDelta} from '../engine/civilian_row_cache.mjs'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
const oldRoot=resolve(process.argv[2]||'')
assert(process.argv[2],'Usage: CIVS=none node tools/civilian_row_cache_test.mjs /path/to/exact-baseline-checkout')
const currentRoot=fileURLToPath(new URL('..',import.meta.url))
const out=mkdtempSync(resolve(tmpdir(),'aon-row-cache-test-'))
process.on('exit',()=>rmSync(out,{recursive:true,force:true}))
function authored(count,size,workers,reveal=2){
 const s={format:'age-of-nukes-scenario',version:2,name:'Civilian overview benchmark',description:'Generated city overview fixture',tags:['qa'],
  template:{map:'heartland',size,seed:42,kind:'generated',opening:'minimal',fairStarts:false},
  rules:{level:0,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal,speed:1},
  seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%BUILTIN_KEYS.length],team:i%2+1,color:i,bot:i>1,stock:null,era:null,start:null})),
  terrain:[],resources:[],removals:[],sites:[],units:[],triggers:null}
 const w=new World(scenarioRoom(s,{watch:true})),occupied=new Set(w.wild.map(o=>Math.floor(o.x)+Math.floor(o.y)*w.n))
 for(const [i,p] of w.players.entries()){
  const [bx,by]=w.bases[i],targets=Math.floor(workers/count)+(i<workers%count?1:0)
  const homes=Math.max(0,Math.ceil((targets-p.cap)/8))
  let found=0
  for(let y=Math.floor(by)-32;y<=by+32&&found<homes;y+=2)for(let x=Math.floor(bx)-32;x<=bx+32&&found<homes;x+=2){
   if(x<2||y<2||x>=w.n-2||y>=w.n-2)continue
   const spot=w.snap('home',x+.5,y+.5)
   if(!w.site('home',spot,i))continue
   let touched=false;w.footprint(spot,j=>{if(occupied.has(j))touched=true})
   if(touched)continue
   w.add(i,'home',spot.x,spot.y,false,spot);s.sites.push([i,'home',x,y]);found++
  }
  assert.equal(found,homes,'legal homes')
 }
 w.recount()
 for(const [i,p] of w.players.entries()){
  const [bx,by]=w.bases[i],targets=Math.floor(workers/count)+(i<workers%count?1:0)
  let found=0
  for(let y=Math.floor(by)-32;y<=by+32&&found<targets;y++)for(let x=Math.floor(bx)-32;x<=bx+32&&found<targets;x++){
   const j=x+y*w.n;if(x<2||y<2||x>=w.n-2||y>=w.n-2||occupied.has(j)||!w.walkable({k:'worker',i},j))continue
   occupied.add(j);s.units.push([i,'worker',x,y]);found++
  }
  assert.equal(found,targets,'legal workers')
 }
 const {canonical}=canonicalScenario(s),check=new World(scenarioRoom(s,{watch:true}))
 assert.equal(check.owned.filter(x=>x.k==='worker').length,workers)
 return canonical
}

const count=160
const CIVILIAN=new Set(['hq','home','flats','worker','townCenter','farm','lumber','mine','market','road','bridge','warehouse','trade','cargo','university'])
function verifyRows(p){
 assert(p.units.every(u=>CIVILIAN.has(u[1])),'civilian-only captured packet')
}
function profileSummary(file,requests){
 const data=JSON.parse(readFileSync(file,'utf8')),byId=new Map(data.nodes.map(n=>[n.id,n]))
 const parent=new Map()
 for(const n of data.nodes)for(const c of n.children||[])parent.set(c,n.id)
 const belongs=(id,root)=>{
  for(let x=id;x!==undefined;x=parent.get(x))if(x===root)return true
  return false
 }
 const rows=[]
 for(const name of ['report','snapshot']){
  const nodes=data.nodes.filter(n=>n.callFrame.functionName===name&&n.callFrame.url.includes('/engine/'))
  const ids=nodes.map(n=>n.id),self=new Set(ids)
  let selfUs=0,inclusiveUs=0
  for(let i=0;i<data.samples.length;i++){
   const id=data.samples[i],dt=data.timeDeltas[i]||0
   if(self.has(id))selfUs+=dt
   if(ids.some(root=>belongs(id,root)))inclusiveUs+=dt
  }
  rows.push({fn:name,profileInstances:ids.length,selfSampledUsec:selfUs,inclusiveSampledUsec:inclusiveUs,inclusiveSampledUsecPerPausedRequest:inclusiveUs/requests})
 }
 return rows
}
async function sample(countSeats,size,workers,watch,name){
 const scenario=authored(countSeats,size,workers,watch?2:0)
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const profileName=name+'.cpuprofile'
 const child=spawn(process.execPath,['--cpu-prof','--cpu-prof-dir='+out,'--cpu-prof-name='+profileName,'--cpu-prof-interval=100','engine/bridge.mjs',String(server.address().port),'overview-fixture',out],{stdio:'inherit'})
 const done=once(child,'exit'),timer=setTimeout(()=>child.kill(),90000)
 let socket,first,pausedTick,stable=0
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  await read(p=>p.token==='overview-fixture')
  for(const op of ['changes','reuse-fog'])socket.write(JSON.stringify({op})+'\n')
  socket.write(JSON.stringify({op:'scenario_play',scenario,watch,seat:0,requestId:1})+'\n')
  const init=await read(p=>p.init),news=await read(p=>Array.isArray(p.units))
  assert.equal(init.players.length,countSeats)
  verifyRows(news);assert(news.fog&&news.shade)
  first={fog:news.fog,shade:news.shade,n:init.n,rows:news.units.length,units:news.units}
  if(watch)assert.equal(news.units.filter(u=>u[1]==='worker').length,workers)
  // Pause immediately after the actual minimal civilian scenario opening.
  // Repeated actual snapshot requests never advance the simulation.
  const ask=()=>socket.write(JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
  ask();const paused=await read(p=>Array.isArray(p.units)&&p.pause)
  pausedTick=paused.tick;verifyRows(paused)
  for(let k=0;k<count;k++){
   ask();const q=await read(p=>Array.isArray(p.units)&&p.pause)
   verifyRows(q);assert.equal(q.tick,pausedTick,'paused snapshot no simulation advance')
   if(!q.fog&&!q.shade)stable++
  }
  assert.equal(stable,count,'actual ordered unchanged-fog local omission')
  socket.end()
  const [code,signal]=await done
  assert.equal(code,0,'graceful profiled bridge exit');assert.equal(signal,null)
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill();if(socket&&!socket.destroyed)socket.destroy();server.close()}
 const samples=profileSummary(resolve(out,profileName),count)
 console.log(JSON.stringify({workload:'actual paused civilian bridge, CPU profiler sampling only',name,map:first.n,seats:countSeats,workers,initialRows:first.rows,snapshots:count,pausedTick,unchangedFogOmissions:stable,node:process.version,profileSamples:samples}))
 return first
}

const bridgeSource=readFileSync(resolve(oldRoot,'engine/bridge.mjs'),'utf8')
const currentBridge=readFileSync(new URL('../engine/bridge.mjs',import.meta.url),'utf8')
const reportStart=bridgeSource.indexOf('function report(news,units){')
const start=bridgeSource.indexOf(' const now=new Map(),rows=[],gone=[]',reportStart)
const finish=bridgeSource.indexOf('\n socket.write(',start)
assert(reportStart>=0&&start>reportStart&&finish>start,'exact current delta row loop')
const exactLoop=bridgeSource.slice(start,finish)
const replacement=' const delta=encodeCivilianDelta(told,news,units)\n told=delta.told\n const rows=delta.rows'
const fogBefore="function fogFrame(vis,god){\n for(let j=0;j<vis.length;j++){\n  if(vis[j]){if(!god)explored[j]=108}\n  else vis[j]=explored[j]\n }\n if(reuseFog){",fogAfter="function fogFrame(vis,god){\n mergeExplored(vis,explored,god)\n if(reuseFog){"
assert.equal(currentBridge.split(fogAfter).length,2,'exactly one tested generic fog loop replacement')
const shadeAfter=' const shade=fogShade(vis)',shadeBefore=" const shade=Buffer.alloc(vis.length*2)\n for(let j=0;j<vis.length;j++)shade[2*j+1]=vis[j]===255?0:vis[j]?112:222"
const fogImportBefore="\nimport {mergeExplored} from './fog_transport.mjs'",fogImportAfter="\nimport {mergeExplored,fogShade} from './fog_transport.mjs'"
const shaded=currentBridge.includes(fogImportAfter)
assert.equal(currentBridge.split(shadeAfter).length,shaded?2:1,'exact tested generic fog shade expansion replacement')
const base64Import="\nimport {byteBase64 as b64} from './byte_encoding.mjs'",base64Original="const b64=a=>Buffer.from(a).toString('base64')\n"
const encoded=currentBridge.includes(base64Import)
assert.equal(currentBridge.split(base64Original).length,encoded?1:2,'exact original or no-copy base64 declaration')
const comparable=encoded?currentBridge.replace(base64Import,'').replace('const round=n=>Math.round(n*1000)/1000',base64Original+'const round=n=>Math.round(n*1000)/1000'):currentBridge
assert.equal(comparable.replace(replacement,exactLoop).replace(fogAfter,fogBefore).replace(shadeAfter,shadeBefore).replace("\nimport {encodeCivilianDelta} from './civilian_row_cache.mjs'",'').replace(shaded?fogImportAfter:fogImportBefore,''),bridgeSource,'exact current core bridge outside the three approved transport helpers')
const encodeDelta=new Function('told','news','units',exactLoop+'\nreturn {told,news,rows,gone}')
const simple=v=>v===null||v===undefined||['string','number','boolean'].includes(typeof v)||Array.isArray(v)&&v.length===0
const simpleWorker=r=>r[1]==='worker'&&r.every(simple)
const stats=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return {p50:+((s[(n-1)/2|0]+s[n/2|0])/2).toFixed(4),p95:+s[Math.ceil(.95*n)-1].toFixed(4),max:+s.at(-1).toFixed(4)}}
function describe(frames,label){
 let prior=new Map(),priorEligible=new Set()
 const facts=[]
 for(const units of frames){
  const now=new Map(),eligible=new Set()
  let stable=0,stableSimple=0,simpleRows=0,bytes=0
  for(const row of units){
   const text=JSON.stringify(row),id=row[0]
   now.set(id,text);bytes+=Buffer.byteLength(text)
   const same=prior.get(id)===text
   if(same)stable++
   if(simpleWorker(row)){
    eligible.add(id);simpleRows++
    if(same&&priorEligible.has(id))stableSimple++
   }
  }
  let gone=0
  for(const id of prior.keys())if(!now.has(id))gone++
  facts.push({rows:units.length,stable,changed:units.length-stable,gone,simpleWorkerRows:simpleRows,stableSimpleWorkers:stableSimple,serializedRowBytes:bytes})
  prior=now;priorEligible=eligible
 }
 console.log(JSON.stringify({workload:'actual civilian row shapes, no proposed cache',label,frames:facts}))
}
function isolatedStable(first,name){
 const rows=first.units,initial=encodeDelta(new Map(),{},rows),samples=[]
 assert.equal(initial.rows.length,rows.length)
 for(let i=0;i<58;i++){
  let told=initial.told
  const t=process.cpuUsage()
  let result
  for(let j=0;j<20;j++){result=encodeDelta(told,{},rows);told=result.told}
  const d=process.cpuUsage(t)
  assert.equal(result.rows.length,0);assert.equal(result.gone.length,0)
  assert.deepEqual(told,initial.told)
  if(i>=10)samples.push((d.user+d.system)/1000/20)
 }
 console.log(JSON.stringify({workload:'isolated exact current delta row loop, stable actual civilian rows',name,rows:rows.length,map:first.n,warmupBatches:10,samples:48,callsPerBatch:20,cpuMs:stats(samples),orderedParity:true}))
}
async function activeFullFrames(countSeats,size,workers,watch){
 const scenario=authored(countSeats,size,workers,watch?2:0)
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'active-overview-fixture',out],{stdio:'inherit'})
 const done=once(child,'exit'),timer=setTimeout(()=>child.kill(),90000)
 let socket
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
  await read(p=>p.token==='active-overview-fixture')
  // Existing full packet transport exposes the exact ordered native
  // rows at each real opening packet; no reconstruction of delta order.
  socket.write(JSON.stringify({op:'scenario_play',scenario,watch,seat:0,requestId:1})+'\n')
  const init=await read(p=>p.init),frames=[]
  for(let j=0;j<9;j++){
   const p=await read(p=>Array.isArray(p.units))
   if(!p.units.every(u=>CIVILIAN.has(u[1]))){
    console.log(JSON.stringify({workload:'end active sampling before noncivil row',watch,retainedCivilianFrames:frames.length}))
    break
   }
   frames.push(p.units)
  }
  assert(frames.length>=2,'at least two peaceful civilian full snapshots')
  socket.write(JSON.stringify({op:'speed',speed:1,pause:true})+'\n')
  const p=await read(p=>Array.isArray(p.units)&&p.pause)
  socket.end();const [code,signal]=await done
  assert.equal(code,0);assert.equal(signal,null)
  console.log(JSON.stringify({workload:'actual civilian opening full packet rows',map:init.n,seats:countSeats,workers,frames:frames.length,lastPausedTick:p.tick,watch}))
  return frames
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill();if(socket&&!socket.destroyed)socket.destroy();server.close()}
}
function isolatedActive(frames,label){
 const initial=encodeDelta(new Map(),{},frames[0]),samples=[]
 const run=()=>{
  let told=initial.told,out=[]
  for(const rows of frames.slice(1)){
   const r=encodeDelta(told,{},rows)
   out.push([r.rows,r.gone,r.news.full]);told=r.told
  }
  return {out,told}
 }
 const expected=run()
 for(let i=0;i<58;i++){
  const t=process.cpuUsage(),actual=run(),d=process.cpuUsage(t)
  assert.deepEqual(actual,expected)
  if(i>=10)samples.push((d.user+d.system)/1000/(frames.length-1))
 }
 console.log(JSON.stringify({workload:'isolated exact delta row loop, actual active civilian full-row snapshots',label,packets:frames.length-1,warmupBatches:10,measuredBatches:48,cpuMsPerPacket:stats(samples),changes:expected.out.map(x=>x[0].length),gone:expected.out.map(x=>x[1].length),orderedParity:true}))
}
function privateRows(p,owner){
 for(const u of p.units)if(u[2]!==owner){
  assert.deepEqual(u[18],[],'no other-seat queue details')
  assert.deepEqual(u[19],[],'no other-seat rally details')
 }
}
async function wireSession(root,scenario,watch,name,{reuse=true,ordinary=false}={}){
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
 const storage=resolve(out,name+'-'+(root===oldRoot?'old':'new'));mkdirSync(storage,{recursive:true})
 const child=spawn(process.execPath,[resolve(root,'engine/bridge.mjs'),String(server.address().port),'fog-proof',storage],{cwd:root,stdio:'inherit'})
 const done=once(child,'exit'),timer=setTimeout(()=>child.kill(),90000)
 let socket,owner=0,mask,packets=[]
 try{
  ;[socket]=await once(server,'connection')
  const it=createInterface({input:socket})[Symbol.asyncIterator]()
  async function read(check){for(;;){const q=await it.next();if(q.done)throw Error('Bridge closed');const p=JSON.parse(q.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return {p,raw:q.value}}}
  const send=m=>socket.write(JSON.stringify(m)+'\n')
  const snap=async(check=()=>true)=>{
   const x=await read(p=>Array.isArray(p.units)&&check(p))
   packets.push(x.raw);privateRows(x.p,owner)
   if(!ordinary)assert(x.p.units.every(u=>CIVILIAN.has(u[1])),'peaceful civilian scenario rows only')
   return x.p
  }
  const pause=async()=>{send({op:'speed',speed:1,pause:true});const p=await snap(x=>x.pause);assert.equal(p.tick,0,'actual peaceful fixture stays at opening tick');return p}
  await read(p=>p.token==='fog-proof')
  send({op:'changes'});if(reuse)send({op:'reuse-fog'})
  if(ordinary)send({op:'solo',count:2,civ:0,seed:301,map:0,size:0,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1,god:false})
  else send({op:'scenario_play',scenario,watch,seat:0,requestId:1})
  const init=await read(p=>p.init),first=await snap()
  assert.equal(first.tick,0);assert(first.fog&&first.shade)
  const initialLight=Buffer.from(first.fog,'base64')
  mask={fog:first.fog,shade:first.shade,n:init.p.n}
  if(!watch)assert(initialLight.some(x=>x!==255),'normal private sight')
  await pause()
  for(let i=0;i<3;i++){
   const p=await pause()
   if(reuse)assert(!p.fog&&!p.shade,'unchanged exact omission')
   else assert(p.fog&&p.shade,'legacy full payload')
  }
  if(!ordinary&&!watch){
   // Actual ordinary gathering/queued/Stop commands on a peaceful
   // authored civilian row while the match remains paused at tick zero.
   const worker=first.units.find(u=>u[1]==='worker'&&u[2]===0)
   assert(worker,'local civilian worker')
   const candidates=init.p.nodes.filter(r=>initialLight[Math.floor(r[1])+Math.floor(r[2])*init.p.n]===255)
   candidates.sort((x,y)=>Math.hypot(x[1]-worker[3],x[2]-worker[4])-Math.hypot(y[1]-worker[3],y[2]-worker[4]))
   assert(candidates.length>=2,'two actually visible civilian resources')
   for(let i=0;i<2;i++){
    const node=candidates[i]
    send({op:'command',data:{kind:'go',what:'line',ids:[worker[0]],target:node[0],x:node[1]*100,y:node[2]*100,queue:i===1}})
    const p=await snap();assert.equal(p.tick,0)
   }
   send({op:'command',data:{kind:'stop',what:'',ids:[worker[0]],target:0,x:worker[3]*100,y:worker[4]*100}})
   assert.equal((await snap()).tick,0)
  }
  if(ordinary){
   const god=()=>send({op:'command',data:{kind:'chat',what:'/god',ids:[],x:100,y:100}})
   god();const entered=await snap(p=>p.god===true)
   assert.equal(entered.tick,0);assert(Buffer.from(entered.fog,'base64').every(x=>x===255))
   god();const left=await snap(p=>p.god===false)
   assert.equal(left.tick,0);assert.deepEqual(Buffer.from(left.fog,'base64'),initialLight,'temporary God sight never becomes persistent exploration')
  }else if(watch){
   owner=1;send({op:'follow',seat:1});await snap()
   owner=0;send({op:'follow',seat:0});await snap()
  }
  // Real local full/delta renegotiation and fog reset used by fresh
  // viewers/corrections: current terrain and ownership remain unchanged.
  send({op:'changes'});if(reuse)send({op:'reuse-fog'})
  const reset=await pause()
  assert(reset.full&&reset.fog&&reset.shade)
  assert.deepEqual(Buffer.from(reset.fog,'base64'),initialLight)
  if(reuse){const p=await pause();assert(!p.fog&&!p.shade)}
  socket.end();const [code,signal]=await done;assert.equal(code,0);assert.equal(signal,null)
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill();if(socket&&!socket.destroyed)socket.destroy();server.close()}
 return {packets,mask}
}

for(const setup of [
 {count:2,size:'small',workers:30,watch:false,name:'wire-small-normal'},
 {count:12,size:'colossal',workers:2000,watch:false,name:'wire-colossal-normal'},
 {count:12,size:'colossal',workers:2000,watch:true,name:'wire-colossal-watch'},
 {count:2,size:'small',workers:30,watch:false,name:'wire-legacy',reuse:false},
 {ordinary:true,watch:false,name:'wire-ordinary-god'}
]){
 const scene=setup.ordinary?null:authored(setup.count,setup.size,setup.workers,setup.watch?2:0)
 const a=await wireSession(oldRoot,scene,setup.watch,setup.name,setup)
 const b=await wireSession(currentRoot,scene,setup.watch,setup.name,setup)
 assert.equal(a.packets.length,b.packets.length)
 for(let i=0;i<a.packets.length;i++){
  assert.deepEqual(JSON.parse(b.packets[i]),JSON.parse(a.packets[i]),setup.name+' exact actual parsed TCP packet '+i)
  assert.equal(b.packets[i],a.packets[i],setup.name+' exact actual raw TCP packet '+i)
 }
 assert.deepEqual(b.mask,a.mask)
 console.log(JSON.stringify({workload:'actual paused TCP snapshot bytes, worker delta serialization',case:setup.name,packets:a.packets.length,exact:true,peacefulTick:0,privateQueueAndRally:true}))
}

const stableFixtures=[],activeFixtures=[]
for(const [seats,size,workers,watch,name] of [[2,'small',30,false,'small-normal'],[12,'colossal',2000,false,'colossal-normal'],[12,'colossal',2000,true,'colossal-watch']]){
 const actual=await sample(seats,size,workers,watch,name)
 stableFixtures.push({name,rows:actual.units})
}
for(const watch of [false,true]){
 const frames=await activeFullFrames(12,'colossal',2000,watch)
 activeFixtures.push({name:watch?'Colossal active Watch':'Colossal active normal',frames})
}

// Actual product helper is imported above; only canonical text is used
// when comparing its private transient Map entries to the old strings.
const MIN_ROWS=512,MAX_RECORDS=4096
const textOf=x=>typeof x==='string'||x===undefined?x:x.text

function wire(r){return JSON.stringify(r.news).slice(0,-1)+',"units":['+r.rows.join(',')+']}\n'}
function flatten(map){return [...map].map(([id,e])=>[id,textOf(e)])}
function exactPair(a,b,label){
 assert.equal(wire(b),wire(a),label+' exact row payload JSON')
 assert.deepEqual(flatten(b.told),flatten(a.told),label+' exact ordered retained text')
 assert.deepEqual(b.gone,a.gone,label+' exact gone order')
}
const current=[encodeDelta,probeDelta]
function runSequence(frames,prewarm=[]){
 const maps=current.map(()=>new Map())
 for(const rows of prewarm){
  const a=current[0](maps[0],{},rows),b=current[1](maps[1],{},rows)
  exactPair(a,b,'prewarm');maps[0]=a.told;maps[1]=b.told
 }
 for(const frame of frames){
  if(frame.reset){maps[0].clear();maps[1].clear()}
  const news=frame.news||{},rows=frame.rows||frame
  const a=current[0](maps[0],{...news},rows),b=current[1](maps[1],{...news},rows)
  exactPair(a,b,'actual/staged row sequence');maps[0]=a.told;maps[1]=b.told
 }
 return maps
}
function retained(map){return [...map.values()].filter(x=>x&&typeof x!=='string')}
function checkEdge(rows){
 const copy=rows.map(u=>u.slice()),index=copy.findIndex(r=>r[1]==='worker')
 const original=copy[index],frame=v=>{const next=copy.slice();const row=original.slice();row[3]=v;next[index]=row;return next}
 // Previous stable worker signature is challenged by real JSON special
 // values and empty/nonempty/nonplain arrays. No game behavior is tested.
 const custom={toJSON(){return "encoded object"}}
 const odd=[];odd.toJSON=()=>["encoded"]
 class OtherArray extends Array{}
 const sub=new OtherArray()
 const prox=new Proxy([],{})
 const specials=[null,undefined,NaN,Infinity,-Infinity,-0,0,[],[1],custom,odd,sub,prox,new Number(3),Symbol('special')]
 const changes=[]
 for(const v of specials)changes.push(frame(v),frame(v),copy,copy)
 // Same ID changing owner/queue/rally/private content, gone and recreate,
 // full/correction clears with order retained. These are wire-row data only.
 const transfer=copy.slice(),other=original.slice();other[2]=(Number(other[2])+1)%12
 other[18]=[['worker',2,1]];other[19]=[11,12];transfer[index]=other
 const removed=copy.filter((_,i)=>i!==index),reordered=[...copy.slice(1),copy[0]]
 changes.push(transfer,transfer,removed,copy,reordered,
  {rows:copy,reset:true,news:{correction:{stable:500,restored:[]},god:true}},
  {rows:copy,news:{god:false}})
 const subclassRows=copy.slice();subclassRows[index]=OtherArray.from(original)
 const proxyRows=copy.slice();proxyRows[index]=new Proxy(original.slice(),{})
 changes.push(subclassRows,subclassRows,proxyRows,proxyRows,copy)
 runSequence(changes,[copy,copy,copy])
 // Conservative global toJSON fallback. Do not retain old signatures if
 // the wire semantics have an unusual prototype override.
 Object.defineProperty(Array.prototype,'toJSON',{configurable:true,value(){return 'unusual array JSON'}})
 try{runSequence([copy,copy])}finally{delete Array.prototype.toJSON}
 // The previous text must not alias a mutable formerly empty follow
 // array even if it has been updated between two snapshots.
 const alias=original.slice(),nested=[]
 alias[24]=nested
 const aliasRows=copy.slice();aliasRows[index]=alias
 const a=encodeDelta(new Map(),{},aliasRows),b=probeDelta(new Map(),{},aliasRows)
 const x=encodeDelta(a.told,{},aliasRows),y=probeDelta(b.told,{},aliasRows)
 exactPair(x,y,'promote empty array')
 nested.push(123)
 const aa=encodeDelta(x.told,{},aliasRows),bb=probeDelta(y.told,{},aliasRows)
 exactPair(aa,bb,'mutable nested array transition')
 nested.pop()
 exactPair(encodeDelta(aa.told,{},aliasRows),probeDelta(bb.told,{},aliasRows),'empty restoration')
 // Original JSON errors are not hidden by a prior simple signature.
 const big=frame(1n)
 for(const f of current)assert.throws(()=>f(new Map(),{},big),TypeError)
 console.log('Pass QA candidate special/nonplain/nested mutation, owner/queue/gone/order/correction wire parity')
}
const median=a=>{const x=[...a].sort((x,y)=>x-y);return (x[x.length/2|0]+x[(x.length-1)/2|0])/2}
function timeCase(label,frames,prewarm=[]){
 // Prewarm setup outside timings but exact graph/text comparison before
 // every timed pair; all measured packets go through actual old loop.
 const results=[[],[]],ratios=[]
 for(let k=0;k<58;k++){
  const maps=[new Map(),new Map()]
  for(const rows of prewarm){
   const a=encodeDelta(maps[0],{},rows),b=probeDelta(maps[1],{},rows)
   exactPair(a,b,label+' setup')
   maps[0]=a.told;maps[1]=b.told
  }
  const outs=[],times=[]
  for(const j of (k%2?[1,0]:[0,1])){
   let told=maps[j],o=[]
   const start=process.cpuUsage()
   for(const rows of frames){const r=current[j](told,{},rows);told=r.told;o.push([r.rows,r.gone,r.news.full])}
   const d=process.cpuUsage(start);times[j]=(d.user+d.system)/1000/frames.length
   outs[j]={packets:o,told}
  }
  assert.deepEqual(outs[1].packets,outs[0].packets,label+' exact timed packet rows/gone/full')
  assert.deepEqual(flatten(outs[1].told),flatten(outs[0].told),label+' exact timed final row order/text')
  if(k>=10){for(let j=0;j<2;j++)results[j].push(times[j]);ratios.push(times[1]/Math.max(.0001,times[0]))}
 }
 const state=runSequence(frames,prewarm)[1],records=retained(state)
 assert(records.length<=MAX_RECORDS)
 console.log(JSON.stringify({workload:'exact current vs product simple-worker row text cache',label,rows:frames[0].length,packetsPerBatch:frames.length,warmupPairs:10,measuredPairs:48,cpuMsPerPacket:results.map(stats),pairedRatio:stats(ratios),retainedRecords:records.length,retainedScalarSlots:records.reduce((x,r)=>x+r.signature.length,0),orderedWireParity:true}))
}
function changedFrames(rows,n=8){
 return Array.from({length:n},(_,i)=>rows.map(u=>{
  const r=u.slice()
  r[3]=Number(r[3])+((i+1)*.03125) // synthetic row-change stress only
  return r
 }))
}
for(const f of stableFixtures){
 const rows=f.rows,prewarm=[rows,rows,rows]
 assert(rows.length>0)
 timeCase(f.name+' stable warmed',Array(20).fill(rows),prewarm)
 timeCase(f.name+' first full + repeated startup',[rows,rows,rows],[])
 if(rows.length>=MIN_ROWS)timeCase(f.name+' all rows changed stress',changedFrames(rows),prewarm)
}
for(const f of activeFixtures)timeCase(f.name+' actual full opening sequence',f.frames.slice(1),[f.frames[0]])
checkEdge(stableFixtures.at(-1).rows)
if(global.gc){
 // Descriptive approximate retained heap bytes; exact number of records
 // and slots above are the bounded structural evidence. No timing assert.
 for(const f of stableFixtures.filter(x=>x.rows.length>=MIN_ROWS)){
  const sizes=[]
  for(const fn of current){
   global.gc();const before=process.memoryUsage().heapUsed
   let map=new Map()
   for(let i=0;i<3;i++)map=fn(map,{},f.rows).told
   global.gc();const after=process.memoryUsage().heapUsed
   sizes.push({approxRetainedDeltaBytes:after-before,entries:map.size,workerSignatureRecords:retained(map).length})
   map=null;global.gc()
  }
  console.log(JSON.stringify({workload:'approximate retained heap in QA simple row cache',name:f.name,sizes}))
 }
}
console.log('PASS exact civilian worker row text cache product, current stable/active/changed/small/edge wire parity and measured paired timings')

