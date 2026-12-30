// Read-only civilian CPU benchmark. Actual game methods; no World.step,
// combat, renderer, networking, data-file writes or game rule edits.
// Both baseline and candidate must produce identical ordered outcomes and
// serialized World graphs before a timing comparison is accepted.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'

const opts={only:'all',warmup:4,samples:12,baseline:null}
for(const a of process.argv.slice(2)){
 const m=/^--(only|warmup|samples|baseline-engine)=(.*)$/.exec(a)
 if(!m)throw Error('Use --only=all|reassign|cargo --warmup=N --samples=N --baseline-engine=/path/to/engine')
 const [,key,value]=m
 if(key==='baseline-engine'){if(!value)throw Error('Missing baseline engine directory');opts.baseline=value}
 else if(key==='only'){if(!['all','reassign','cargo'].includes(value))throw Error('Unknown benchmark');opts.only=value}
 else{
  if(!/^\d+$/.test(value))throw Error('Invalid '+key)
  const n=Number(value)
  if(!Number.isSafeInteger(n)||(key==='samples'?(n<5||n>100):(n<0||n>20)))throw Error(key+' outside supported range')
  opts[key]=n
 }
}
assert.equal(process.env.CIVS,'none','Run with CIVS=none for comparable built-in fixture data')
assert(!process.env.AGE_OF_NUKES_CIVS,'Unset custom civilization file overrides for this benchmark')
const baselinePath=opts.baseline?pathToFileURL(resolve(opts.baseline)+'/'):null
const current={
 World:(await import('../engine/sim.mjs')).World,
 encode:(await import('../engine/save.mjs')).encode,
 economy:await import('../engine/economy.mjs')
}
const prior=baselinePath?{
 World:(await import(new URL('sim.mjs',baselinePath))).World,
 encode:(await import(new URL('save.mjs',baselinePath))).encode,
 economy:await import(new URL('economy.mjs',baselinePath))
}:current
const engines=[prior,current]
const labels=[baselinePath?'prior engine':'same-engine control','current engine']
const options={players:[{civ:0},{civ:1},{civ:2},{civ:3}],seed:301,map:0,size:5}
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const stats=a=>{
 const s=[...a].sort((x,y)=>x-y),n=s.length
 assert(n>0)
 const rounded=v=>+v.toFixed(3)
 return {p50:rounded((s[(n-1)/2|0]+s[n/2|0])/2),p95:rounded(s[Math.min(n-1,Math.ceil(n*.95)-1)]),max:rounded(s[n-1])}
}
function timed(call){
 const startWall=performance.now(),startCpu=process.cpuUsage()
 call()
 const c=process.cpuUsage(startCpu)
 return {cpu:(c.user+c.system)/1000,wall:performance.now()-startWall}
}
const ordered=crew=>crew.map(u=>[
 u.id,u.i,u.job,u.source??null,u.target??null,u.resource??null,u.carry??null,u.cargo??null,
 u.task??null,u.dest??null,u.path??null,u.route??null,u.retryAt??null,u.retryLayout??null,u.waitDrop??null,u.busy??null,u.move??null
])
function graphEqual(a,b,label){
 // Expensive full state comparison is deliberately outside CPU timings.
 assert(isDeepStrictEqual(deserialize(prior.encode(a)),deserialize(current.encode(b))),label+' saved World graph diverged')
}
function paired(label,records,extra){
 const timing=records.map(r=>({cpuMs:stats(r.map(v=>v.time.cpu)),wallMs:stats(r.map(v=>v.time.wall))}))
 const ratios=records[1].map((v,i)=>v.time.cpu/Math.max(.001,records[0][i].time.cpu))
 const hashes=records.map(r=>digest(r.map(v=>v.hash)))
 assert.equal(hashes[0],hashes[1],label+' paired ordered digest')
 console.log(JSON.stringify({
  benchmark:label,labels,warmup:opts.warmup,samples:opts.samples,node:process.version,
  measurement:'CPU and elapsed wall milliseconds for isolated civilian operation, NOT complete simulation tick or GPU FPS',
  baselineProvided:!!baselinePath,timing,pairedCpuRatio:stats(ratios),orderedDigest:hashes[1],...extra
 }))
}

// Same generated-map staging as the earlier worker-reassignment audit.
// Four peaceful timber crews converge on one deliberately depleted
// resource anchor per seat. Some of these artificial starting positions
// are inaccessible; count actual reassigned workers rather than pretending
// every staged worker finds a new source. No World.step is invoked.
function reassignFixture(engine,count){
 const {World,economy:E}=engine,w=new World(structuredClone(options))
 const nodes=w.objs.filter(o=>o.i<0&&o.r===1&&o.stock>0)
 const groups=w.players.map((p,i)=>{
  const node=nodes.find(o=>Math.hypot(o.x-p.origin.x,o.y-p.origin.y)<30&&Math.hypot(o.x-p.origin.x,o.y-p.origin.y)>10&&E.patch(w,E.assignment(o),12).length>=4)
  assert(node,'generated timber anchor')
  const crew=Array.from({length:count},(_,j)=>w.add(i,'worker',p.origin.x+(j%25-12)*.6,p.origin.y+((j/25|0)-Math.ceil(count/25)*.5)*.6))
  // Exercise the same original allocation preparation outside timing.
  E.distribute(w,crew,node)
  for(const u of crew){
   u.task=E.assignment(node);u.resource=u.task.r;u.source=node.id;u.job='gather';u.target=node.id;u.cargo=0;u.dest={x:node.x,y:node.y}
  }
  node.stock=0
  return {node,crew}
 })
 assert.equal(groups.length,4)
 w.recount()
 return {w,groups}
}
function reassignWave(engine,f){
 const time=timed(()=>{
  for(const {node,crew} of f.groups)for(const u of crew)engine.economy.resumeGather(f.w,u,node)
 })
 const crew=f.groups.flatMap(g=>g.crew)
 const oldShape=crew.map(u=>[u.id,u.job,u.source,u.target,u.task?.x,u.task?.y])
 const result=ordered(crew)
 const reassigned=crew.filter(u=>u.job==='gather').length
 assert(reassigned>0,'staged crew must actually reassign some civilians')
 return {time,result,hash:digest(result),legacyHash:digest(oldShape),reassigned}
}
function reassignBenchmark(count){
 const records=[[],[]],seen=[new Set(),new Set()],legacy=[new Set(),new Set()],counts=[new Set(),new Set()]
 for(let k=0;k<opts.warmup+opts.samples;k++){
  // Fresh deterministic fixture each run, setup never inside timed region.
  // Alternate baseline/current order to reduce host-load ordering bias.
  const worlds=[],runs=[]
  for(const j of k%2?[1,0]:[0,1]){
   worlds[j]=reassignFixture(engines[j],count)
   runs[j]=reassignWave(engines[j],worlds[j])
  }
  assert.deepEqual(runs[0].result,runs[1].result,'reassignment ordered outcomes differ')
  graphEqual(worlds[0].w,worlds[1].w,'reassignment '+count+' wave '+k)
  for(let j=0;j<2;j++){
   seen[j].add(runs[j].hash);legacy[j].add(runs[j].legacyHash);counts[j].add(runs[j].reassigned)
   if(k>=opts.warmup)records[j].push(runs[j])
  }
 }
 for(let j=0;j<2;j++){
  assert.equal(seen[j].size,1,'same generated reassignment fixture is nondeterministic')
  assert.equal(legacy[j].size,1);assert.equal(counts[j].size,1)
 }
 paired('resource-reassignment',records,{
  map:448,seats:4,workers:4*count,reassigned:records[1][0].reassigned,
  legacyAssignmentDigest:records[1][0].legacyHash,
  fixture:'simultaneous depleted timber anchors; staged worst-case, not ordinary match'
 })
}

// Same city haul arrangement as tools/city_haul_benchmark.mjs (unchanged).
// Four civilian districts of 500 workers each and 80 existing depots.
// Actual World.work dispatches cargo or unloads it at a legal adjacent site.
function cargoFixture(engine,route){
 const w=new engine.World(structuredClone(options)),crew=[],sites=[]
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const a of w.owned)w.footprint(a,j=>w.block[j]=a.id)
 w.layoutChanged()
 for(const [i,p] of w.players.entries()){
  const X=40+(i%2)*180,Y=40+Math.floor(i/2)*180
  for(let j=0;j<500;j++){
   const n=j%20,x=X+(n%5)*9,y=Y+(n/5|0)*9
   const a=(j/20|0)%4,b=((j/20|0)/4|0)-3
   const r=route?2.1+(j%3)*.1:1.5
   crew.push(w.add(i,'worker',x+([0,2].includes(a)?r*(1-a):b*.22),y+([1,3].includes(a)?r*(2-a):b*.22)))
  }
  for(let n=0;n<20;n++)sites.push(w.add(i,'mine',X+(n%5)*9,Y+(n/5|0)*9))
 }
 w.recount();assert.equal(crew.length,2000);assert.equal(sites.length,80)
 return {w,crew,sites}
}
function cargoWave(f,k,route){
 const {w,crew,sites}=f
 w.tick++
 if(k%7===1)w.owned=w.owned.slice()
 if(k%7===2)w.add(0,'worker',34.5,34.5)
 for(let j=0;j<crew.length;j++){
  const u=crew[j],site=sites[(j/500|0)*20+j%20]
  u.job='gather';u.cargo=17.5;u.carry=2;u.target=site.id;u.task=null;u.source=0
 }
 const before=w.players.map(p=>p.stock[2])
 const time=timed(()=>{
  w.recount()
  for(const u of crew)w.work(u)
  if(!route)for(const u of crew)w.work(u)
 })
 if(route)assert(crew.every((u,j)=>u.job==='return'&&u.cargo===17.5&&u.path?.length&&u.target===sites[(j/500|0)*20+j%20].id),'actual dispatch routes to its assigned depot')
 else{
  assert(crew.every(u=>!u.cargo),'actual adjacent cargo unloading')
  assert.deepEqual(w.players.map(p=>p.stock[2]),before.map(s=>s+8750),'exact actual delivered cargo')
 }
 const result=[ordered(crew),w.players.map(p=>p.stock.slice())]
 return {time,result,hash:digest(result)}
}
function cargoBenchmark(route){
 const worlds=engines.map(e=>cargoFixture(e,route)),records=[[],[]],rebuild=[[],[]]
 for(let k=0;k<opts.warmup+opts.samples;k++){
  const runs=[]
  for(const j of k%2?[1,0]:[0,1])runs[j]=cargoWave(worlds[j],k,route)
  assert.deepEqual(runs[0].result,runs[1].result,'cargo ordered outcome diverged')
  graphEqual(worlds[0].w,worlds[1].w,'cargo '+route+' wave '+k)
  if(k>=opts.warmup)for(let j=0;j<2;j++){
   records[j].push(runs[j])
   if(k%7===1)rebuild[j].push(runs[j].time.cpu)
  }
 }
 paired(route?'cargo-route-dispatch':'cargo-adjacent-unload',records,{
  map:448,seats:4,workers:2000,depots:80,
  arrayRebuildCpuMs:rebuild.map(r=>r.length?stats(r):null)
 })
}
if(opts.only!=='cargo')for(const count of [50,250,500])reassignBenchmark(count)
if(opts.only!=='reassign')for(const route of [false,true])cargoBenchmark(route)
console.log('Pass: exact ordered civilian outcomes and saved World graphs; timing is descriptive only')
