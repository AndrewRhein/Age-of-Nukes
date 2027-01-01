// Real civilian gathering continuation at the end of a resource patch.
// Optional paired run: node tools/depleted_patch_test.mjs /path/to/base
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {createHash} from 'node:crypto'
import {Session} from 'node:inspector'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

async function load(path){
 const mod=name=>import(pathToFileURL(resolve(path,'engine',name+'.mjs')).href)
 const [sim,gathering,economy,save,cloning,results,timeline]=await Promise.all(
  ['sim','gathering','economy','save','clone','results','timeline'].map(mod))
 return {...sim,...gathering,...economy,...save,...cloning,...results,...timeline}
}
// Some V8 deserialized typed arrays can view input buffer storage. Reusing
// that buffer for another replay could silently carry the previous run's
// changed terrain cells. Each restoration owns independent checkpoint bytes.
const restore=(e,b)=>e.decode(Buffer.from(b))
const digest=b=>createHash('sha256').update(b).digest('hex')
const graph=b=>deserialize(b)
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a),graph(b)),why)
const current=await load(fileURLToPath(new URL('..',import.meta.url)))
const base=process.argv[2]?await load(process.argv[2]):null

// Four seats, each with up to 20 resource districts and 25 workers at
// each district, plus a stress case with one large crew per seat.
// All trees/metal deposits are genuine World.node objects;
// all jobs use the normal gathering assignment path. The last swing is
// prepared at an intermediate labor count so the first worker actually
// exhausts the source and carries its final fractional load.
function fixture(e,perSeat,remaining,crewSize,r=2){
 const w=new e.World({players:[0,1,2,3].map(civ=>({civ})),seed:301,map:0,size:perSeat<=25?1:5})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 w.results=new e.Results(w)
 const sites=[],crew=[]
 for(const [i,p] of w.players.entries()){
  const X=20+(i%2)*180,Y=20+Math.floor(i/2)*160
  for(let j=0;j<Math.ceil(perSeat/crewSize);j++){
   const x=X+j%5*30,y=Y+(j/5|0)*30
   const source=w.node(x,y,r)
   const drop=w.add(i,r===2?'mine':'lumber',x+2,y+.5)
   const hands=[]
   const width=crewSize>25?20:5
   for(let k=0;k<Math.min(crewSize,perSeat-j*crewSize);k++){
    // The finisher stands on the next tile, within hand-tool reach;
    // other crew approach in adjacent lanes.
    const u=w.add(i,'worker',k===0?x-.24:x-2-(k%width)*.8,k===0?y+.5:y-1+(k/width|0)*.8)
    hands.push(u);crew.push(u)
   }
   sites.push({source,drop,hands})
  }
 }
 w.recount()
 for(const {source,hands} of sites){
  for(const u of hands)e.startPatch(w,u,{patch:e.assignment(source),id:source.id})
  assert(hands.every(u=>u.job==='gather'&&u.target===source.id&&u.task))
 }
 if(remaining)for(const {source} of sites){
  w.node(source.x+5.5,source.y+2.5,r)
  if(remaining>1)w.node(source.x+7.5,source.y-2.5,r)
 }
 for(const {source,hands} of sites){
  const u=hands[0];source.stock=7.5;u.busy=e.workTicks(w.players[u.i],r)-1
  w.work(u)
  assert.equal(source.stock,0,'actual final fractional load')
  assert.equal(source.hp,0)
  assert.equal(u.cargo,7.5)
  assert.equal(u.job,'return')
  assert.equal(e.patch(w,hands[1].task).length,remaining,'actual replacement count')
 }
 return {w,sites,crew:crew.filter(u=>u.job==='gather')}
}
const run=(w,ids)=>{for(const id of ids)w.work(w.ids[id])}
function checkState(w,layout,ids,live){
 for(const id of ids){
  const u=w.ids[id]
  if(live)assert(u.job==='gather'&&u.task&&u.source!==layout.sources[id]&&w.ids[u.source]?.stock>0)
  else assert(u.job==='idle'&&!u.task&&u.source===0)
 }
 for(const id of layout.finishers)assert.equal(w.ids[id].cargo,7.5)
}
function describe(f){
 return {sources:Object.fromEntries(f.sites.flatMap(({source,hands})=>hands.map(u=>[u.id,source.id]))),
  finishers:f.sites.map(({hands})=>hands[0].id)}
}
function cpu(fn){const t=process.cpuUsage();fn();const c=process.cpuUsage(t);return (c.user+c.system)/1000}
function median(list){
 const sorted=list.slice().sort((a,b)=>a-b),mid=sorted.length>>1
 return (sorted[mid]+sorted[(sorted.length-1)>>1])/2
}
function p95(list){return list.slice().sort((a,b)=>a-b)[Math.ceil(list.length*.95)-1]}

const profileOnly=process.env.AON_DEPLETION_PROFILE==='1'
const waves=[[3,0],[3,1],[3,2],[500,0],[500,1],[500,2],[500,1,500],
 [500,0,25,true],[500,2,25,true],[500,2,25,false,true],[500,2,500,false,true]]
for(const [size,remaining,crewSize=Math.min(size,25),interleaved=false,isolated=false] of profileOnly?[[500,0]]:waves){
 const live=remaining>0
 console.log('Fixture',size,remaining,crewSize)
 const f=fixture(current,size,remaining,crewSize),layout=describe(f)
 // Simulate workers recruited across districts in rounds. Each crew's
 // first worker already carried away the last load in fixture().
 const ids=interleaved
  ?f.sites[0].hands.slice(1).flatMap((_,i)=>f.sites.map(site=>site.hands[i+1].id))
  :f.crew.map(u=>u.id)
 assert.equal(new Set(ids).size,f.crew.length)
 console.log('Fixture ready',f.w.objs.length)
 if(isolated){
  // Two stocked deposits per district, but the northern one's work
  // tiles are closed. Warm connectivity outside the timed section.
  const {w,sites}=f
  w.closed=new Set()
  for(const {source} of sites){
   const [north,south]=current.patch(w,current.assignment(source))
   assert(north.y<south.y)
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
    w.closed.add(current.cell(north.x+dx,north.y+dy))
  }
  w.layoutChanged()
  for(const {source,hands} of sites){
   const [north,south]=current.patch(w,current.assignment(source))
   assert(!current.access(w,hands[1],north)&&current.access(w,hands[1],south))
  }
 }
 const prepared=current.encode(f.w),checkpoint=digest(prepared)
 if(profileOnly){
  const session=new Session();session.connect()
  const post=(name,args={})=>new Promise((ok,no)=>session.post(name,args,(err,data)=>err?no(err):ok(data)))
  await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:100})
  const counts=new Map(),times=[]
  for(let n=0;n<8;n++){
   const w=restore(current,prepared)
   await post('Profiler.start')
   const ms=cpu(()=>run(w,ids))
   const {profile}=await post('Profiler.stop')
   const nodes=new Map(profile.nodes.map(q=>[q.id,q.callFrame.functionName+' '+q.callFrame.url.split('/').at(-1)]))
   for(const id of profile.samples)counts.set(nodes.get(id),(counts.get(nodes.get(id))||0)+1)
   if(n>1)times.push(ms)
   checkState(w,layout,ids,live)
  }
  assert.equal(digest(prepared),checkpoint,'immutable profile checkpoint')
  session.disconnect()
  console.log('Wave median CPU under profiler (ms)',median(times),'top self samples', [...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12))
  continue
 }
 const test=current.clone(f.w)
 run(test,ids);checkState(test,layout,ids,live)
 if(isolated)for(const {source,hands} of f.sites){
  const south=current.patch(test,current.assignment(source))[1]
  for(const u of hands.slice(1))assert.equal(test.ids[u.id].source,south.id)
 }
 const expected=current.encode(test)
 const restored=restore(current,prepared)
 run(restored,ids);checkState(restored,layout,ids,live)
 same(current.encode(restored),expected,'restored continuation')
 if(base){
  base.useSize(f.w.n)
  const old=restore(base,prepared)
  run(old,ids);checkState(old,layout,ids,live)
  same(base.encode(old),expected,'exact previous world graph after civilian wave')
  // Alternate paired samples to reduce drift. State preparation and
  // whole-world serialization are explicitly outside the CPU region.
  const times=[[],[]],warmup=4,samples=20
  for(let rep=0;rep<warmup+samples;rep++){
   for(const i of rep%2?[1,0]:[0,1]){
    const e=i?current:base,w=restore(e,prepared)
    const ms=cpu(()=>run(w,ids))
    if(rep>=warmup)times[i].push(ms)
    same(e.encode(w),expected,'paired graph')
   }
  }
  console.log(JSON.stringify({workers:size*4,reassignments:ids.length,live,remaining,crewSize,interleaved,isolated,warmup,samples,
   oldCpuMs:median(times[0]),newCpuMs:median(times[1]),oldP95CpuMs:p95(times[0]),newP95CpuMs:p95(times[1])}))
 }
 assert.equal(digest(prepared),checkpoint,'immutable paired checkpoint')
 console.log('Pass:',size*4,'workers,',live?'reachable replacement resources':'exhausted patch',ids.length,'actual work continuations; exact restore')
}

// Run a genuine order timeline across two resource kinds, both a save
// and a rewind/clone, without synthesizing cargo or accounting. The
// original patch contains just 20 resource units across two real nodes;
// another node outside its boundary remains untouched.
function replaySetup(e,r){
 const w=new e.World({players:[{civ:0},{civ:1}],seed:302,map:0,size:0})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const o of w.owned)w.footprint(o,j=>w.block[j]=o.id)
 w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const worker=w.add(0,'worker',99.5,100.5)
 const near=w.node(100,100,r),next=w.node(108,100,r),far=w.node(113,100,r)
 near.stock=7.5;next.stock=12.5
 w.add(0,r===2?'mine':'lumber',97,101)
 w.recount();w.results=new e.Results(w)
 return {w,id:worker.id,target:near.id,next:next.id,far:far.id,farStock:far.stock}
}
// A temporarily closed worker tile rules out all candidates for this
// search only. Keep the task and retry on a layout change before timeout.
function blockedSearch(e){
 const {w,id,target,next}=replaySetup(e,2),u=w.ids[id],source=w.ids[target]
 const east=w.ids[next],stock=east.stock
 e.startPatch(w,u,{patch:e.assignment(source),id:target})
 east.stock=0
 w.layoutChanged()
 e.resumeGather(w,u,source)
 assert.equal(w.regions,null,'an excluded-only patch must not populate the saved region map')
 assert.equal(u.job,'blocked')
 source.stock=0;east.stock=stock
 const north=w.node(99,91,2) // Same distance as east, earlier in row-major order.
 const tile=e.cell(u.x,u.y)
 w.closed=new Set([tile]);w.layoutChanged()
 e.resumeGather(w,u,source)
 assert.equal(w.regions[u.i].labels[tile],0)
 assert.equal(u.job,'blocked');assert.equal(u.source,target)
 assert.deepEqual(u.task,e.assignment(source))
 assert.equal(u.retryAt,w.tick+20+id%10);assert.equal(u.retryLayout,w.layout)
 const blocked=e.encode(w)
 const snapshots=[blocked]
 for(const state of [w,restore(e,blocked),e.clone(w)]){
  const worker=state.ids[id]
  state.closed.clear();state.layoutChanged()
  state.stepOrders(worker,state.players[worker.i],e.types.worker)
  assert.equal(worker.job,'gather');assert.equal(worker.target,north.id)
  assert.equal(worker.source,north.id);assert.equal(worker.retryAt,0)
  if(state===w)snapshots.push(e.encode(state))
  else same(e.encode(state),snapshots[1],'reopened worker tile after restore or clone')
 }
 // A reachable worker can still fail the first node's edge test. Keep
 // searching when only that node is isolated from the worker's region.
 const isolated=restore(e,blocked),worker=isolated.ids[id]
 isolated.closed.clear()
 for(let y=90;y<=92;y++)for(let x=98;x<=100;x++)isolated.closed.add(e.cell(x,y))
 isolated.layoutChanged()
 isolated.stepOrders(worker,isolated.players[worker.i],e.types.worker)
 assert.equal(worker.job,'gather');assert.equal(worker.target,east.id)
 // With no alternative, the same isolated node must still fail access.
 const lone=restore(e,blocked),waiting=lone.ids[id]
 lone.ids[next].stock=0
 lone.closed=new Set(isolated.closed);lone.layoutChanged()
 assert.deepEqual(e.patch(lone,waiting.task).map(v=>v.id),[north.id])
 lone.stepOrders(waiting,lone.players[waiting.i],e.types.worker)
 assert.equal(waiting.job,'blocked');assert.equal(waiting.source,target)
 assert.equal(waiting.retryLayout,lone.layout)
 return [...snapshots,e.encode(isolated),e.encode(lone)]
}
if(!profileOnly){
 const snapshots=blockedSearch(current)
 if(base)blockedSearch(base).forEach((bytes,i)=>same(bytes,snapshots[i],'blocked search parity '+i))
 console.log('Pass: excluded source, blocked worker, layout retry and equal-distance source order')
}
function timeline(e,id,target,w,at=0){
 const o=w.ids[target],tl=new e.Timeline(1000,100)
 tl.add({seat:0,nonce:'gather',stamp:1000,seq:1},
  {kind:'go',what:'line',ids:[id],target,x:o.x*100,y:o.y*100})
 tl.rewind(at)
 return tl
}
function play(w,tl,until){
 while(w.tick<until){
  assert.equal(w.win,-1)
  for(const {seat,c} of tl.due(w.tick))w.command(seat,c)
  w.step();w.results.record(w)
 }
}
if(!profileOnly)for(const r of [1,2]){
 const {w,id,target,far,farStock}=replaySetup(current,r),initial=current.encode(w),checkpoint=digest(initial),tl=timeline(current,id,target,w)
 play(w,tl,60)
 const partial=current.encode(w),saved=restore(current,partial),copied=current.clone(w)
 play(w,tl,1800)
 const out=current.encode(w)
 const check=(state,encoded)=>{
  assert.equal(state.players[0].stock[r],5020)
  assert.equal(state.results.rows[0].income[r],20)
  assert.equal(state.players[0].record.income,w.players[0].record.income)
  assert.equal(state.ids[far].stock,farStock)
  assert.equal(state.ids[id].job,'idle');assert(!state.ids[id].task)
  same(encoded,out,'whole-world order timeline continuation')
 }
 check(w,out)
 // After the spent first node disappears, the command does not need
 // its object again: reconstruct the identical order from the initial save.
 const initialWorld=restore(current,initial)
 for(const other of [saved,copied,initialWorld]){
  const replay=timeline(current,id,target,restore(current,initial),other.tick)
  play(other,replay,1800);check(other,current.encode(other))
 }
 if(base){
  // A newly created previous-engine world and an independently restored
  // previous-engine checkpoint must both match, not just one replay.
  const fresh=replaySetup(base,r)
  assert.equal(fresh.id,id);assert.equal(fresh.target,target)
  same(base.encode(fresh.w),initial,'independently constructed base fixture')
  for(const other of [fresh.w,restore(base,initial)]){
   play(other,timeline(base,id,target,other),1800);check(other,base.encode(other))
  }
 }
 assert.equal(digest(initial),checkpoint,'immutable replay checkpoint')
 console.log('Pass: actual',r===1?'timber':'steel','depletion, exact timeline replay/save/clone and 20 collected resource units')
}
