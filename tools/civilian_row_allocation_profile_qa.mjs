// Real local bridge snapshot, generated terrain/neutral deposits and
// civilian-only authored workers. No public networking or combat orders.
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
const out=resolve(process.argv[2]||'.minimap-fixtures')
mkdirSync(out,{recursive:true})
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

const bridgeSource=readFileSync(new URL('../engine/bridge.mjs',import.meta.url),'utf8')
const reportStart=bridgeSource.indexOf('function report(news,units){')
const start=bridgeSource.indexOf(' const now=new Map(),rows=[],gone=[]',reportStart)
const finish=bridgeSource.indexOf('\n socket.write(',start)
assert(reportStart>=0&&start>reportStart&&finish>start,'exact current delta row loop')
const exactLoop=bridgeSource.slice(start,finish)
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
for(const [seats,size,workers,watch,name] of [[2,'small',30,false,'small-normal'],[12,'colossal',2000,false,'colossal-normal'],[12,'colossal',2000,true,'colossal-watch']]){
 const actual=await sample(seats,size,workers,watch,name)
 isolatedStable(actual,name)
 describe([actual.units,actual.units],name+' stable')
}
for(const watch of [false,true]){
 const frames=await activeFullFrames(12,'colossal',2000,watch)
 const label=watch?'Colossal active Watch':'Colossal active normal'
 describe(frames,label);isolatedActive(frames,label)
}
console.log('PASS actual paused and active civilian packet row allocation/encoding profile, no product or candidate optimization')
