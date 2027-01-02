// Exact civilian cargo parity: warm distance memo versus a cold clone, or
// the optional pristine engine supplied by release QA. No engine test flag,
// cached routes, combat, timing threshold, or synthetic resource credit.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
process.env.AON_TEST_CIVIC_REVIEW='1'
const from=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const load=async base=>{
 const get=p=>import(new URL(p,base))
 const sim=await get('sim.mjs'),economy=await get('economy.mjs'),save=await get('save.mjs'),cloning=await get('clone.mjs'),gathering=await get('gathering.mjs')
 return {World:sim.World,T:sim.T,deliver:economy.deliver,dropFor:economy.dropFor,encode:save.encode,decode:save.decode,clone:cloning.clone,workTicks:gathering.workTicks,capacity:gathering.capacity}
}
const candidate=await load(new URL('../engine/',import.meta.url)),baseline=from?await load(from):candidate
const graph=(api,w)=>deserialize(api.encode(w))
const equal=(a,b,label)=>assert(isDeepStrictEqual(graph(a.api,a.w),graph(b.api,b.w)),label+' complete saved World graph diverged')
const id=(f,k)=>f.w.ids[f.ids[k]]
function arena(api,count,size){
 const players=Array.from({length:count},(_,i)=>({civ:i%4,bot:false,name:'Seat '+i}))
 const w=new api.World({players,map:0,size,seed:907,mode:0,era:1,resources:2,peace:true},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 for(const [i,p] of w.players.entries()){
  p.stock.fill(5000)
  p.hq.x=i? w.n-20-12*((i-1)%4):12
  p.hq.y=i? w.n-20-12*Math.floor((i-1)/4):12
  w.footprint(p.hq,j=>w.block[j]=p.hq.id)
 }
 w.layoutChanged()
 const ids={},add=(name,...args)=>{ids[name]=w.add(...args).id}
 add('west',0,'mine',32,40);add('east',0,'mine',50,40);add('far',0,'mine',66,40)
 add('pending',0,'mine',44,40,true)
 add('farm',0,'farm',40,46);add('farm2',0,'farm',32,55)
 add('lumber',0,'lumber',50,50);add('lumber2',0,'lumber',53,55)
 add('other',1,'mine',38,50)
 // Keep every principal resource at >=8 live candidates, so the lazy
 // large-list memo is actually warm during the dynamic transitions.
 for(const [r,k] of ['farm','lumber','mine'].entries())for(let j=0;j<6;j++)
  add('remote'+r+'-'+j,0,k,85+(j%3)*8,65+(j/3|0)*8+r*20)
 ids.source=w.node(42,49,2).id
 add('worker',0,'worker',40.5,40.5);add('second',0,'worker',41.5,40.5)
 add('builder',0,'worker',46.5,40.5);add('otherWorker',1,'worker',40.5,48.5)
 w.recount()
 return {api,w,ids}
}
function dispatch(f,key='worker',r=2,exclude=null){
 const w=f.w,u=id(f,key)
 u.job='gather';u.cargo=17.5;u.carry=r;u.target=f.ids.source;u.task=null;u.source=f.ids.source
 return f.api.deliver(w,u,exclude?id(f,exclude):undefined)
}
const target=(f,key='worker')=>id(f,key).target
function fresh(f){f.w=f.api.clone(f.w)}
// Observe the actual distance callback passed to the route search. Probe
// the same tile after each edit, even if the new path avoids that tile.
function probe(f){
 const proto=f.api.World.prototype,original=proto.route
 let goal
 proto.route=function(u,o,range,projected,busy,goals){
  goal=goals
  return original.call(this,u,o,range,projected,busy,goals)
 }
 try{assert(dispatch(f))}finally{proto.route=original}
 assert.equal(typeof goal,'function')
 return goal
}
function staggered(count,size){
 const a=arena(baseline,count,size),b=arena(candidate,count,size)
 const check=(tick,edit=()=>{})=>{
  if(!from)fresh(a)
  for(const f of [a,b]){f.w.tick=tick;edit(f)}
  const old=probe(a),now=probe(b)
  assert.equal(now(34.5,40.5),old(34.5,40.5))
  equal(a,b,count+' seats staggered cargo tick '+tick)
  return now
 }
 check(0)
 const warm=check(0)
 assert.equal(check(1),warm,'reuse identical live rings across ticks')
 assert.equal(check(candidate.T-1),warm,'hits do not slide the expiry')
 assert.notEqual(check(candidate.T),warm,'expire after one simulation second')
 const next=check(candidate.T)
 assert.notEqual(check(1),next,'rewind before the window')
 const rewound=check(1)
 assert.notEqual(check(2,f=>f.w.layoutChanged()),rewound,'layout revision')
 const stable=check(2)
 const wider=check(3,f=>{id(f,'west').span=4})
 assert.notEqual(wider(34.5,40.5),stable(34.5,40.5),'live span change without a layout revision')
 check(3)
 const transferred=check(4,f=>{id(f,'west').i=1})
 assert.notEqual(transferred(34.5,40.5),wider(34.5,40.5),'foreign depot dropped')
 assert.notEqual(target(b),b.ids.west)
}
// One connected depot on each island keeps World.route out of this
// probe. Count reads of the real immutable region map, including the
// worker's own tile. Restore the typed array before serializing.
function islandAccess(api){
 const f=arena(api,2,0),{w}=f,u=id(f,'worker'),west=id(f,'west')
 w.land.fill(0)
 for(const cx of [32,50])for(let y=35;y<=45;y++)for(let x=cx-5;x<=cx+5;x++)w.land[x+y*w.n]=1
 w.layoutChanged()
 u.x=28.5;u.y=40.5
 assert(dispatch(f));assert.equal(target(f),west.id)
 const map=w.regions[0],original=map.labels
 let reads=0
 map.labels=new Proxy(original,{get(grid,key){
  if(typeof key==='string'&&/^\d+$/.test(key))reads++
  return grid[key]
 }})
 const check=(x,name)=>{
  u.x=x;reads=0
  assert(dispatch(f));assert.equal(target(f),f.ids[name])
  return reads
 }
 try{
  const cold=check(28.5,'west')
  assert(cold>1)
  check(54.5,'east')
  const warm=check(28.5,'west')
  if(api===candidate)assert.equal(warm,1,'returning to the first component only reads the worker tile')
  // The building moves without a region rebuild in this staged case.
  // Width and height alone can restore access to the island's edge.
  west.x=24
  assert(!dispatch(f));assert.equal(u.job,'blocked')
  west.span=6
  check(28.5,'west')
  west.span=0;west.x=32;west.y=32
  assert(!dispatch(f))
  west.size=6
  check(28.5,'west')
 }finally{map.labels=original}
 return f
}
equal(islandAccess(baseline),islandAccess(candidate),'alternating disconnected depots and live footprint changes')
// Each bank has enough depots for a separate multi-goal estimate.
// Alternating banks must reuse both while keeping their distances distinct.
function islandEstimates(api){
 const f=arena(api,2,0),{w}=f,u=id(f,'worker')
 w.land.fill(0,60*w.n,61*w.n)
 w.layoutChanged()
 for(let j=0;j<5;j++){
  w.add(0,'mine',80+j*6,40)
  w.add(0,'mine',30+j*6,80)
 }
 const visit=y=>{
  u.y=y
  return probe(f)
 }
 visit(40.5)
 const north=visit(40.5)
 visit(77.5)
 const south=visit(77.5)
 assert.notEqual(north(33.5,40.5),south(33.5,40.5))
 const northAgain=visit(40.5),southAgain=visit(77.5)
 if(api===candidate){
  assert.equal(northAgain,north,'retain north bank distance estimates')
  assert.equal(southAgain,south,'retain south bank distance estimates')
 }
 // A third ordered list displaces the oldest. Even when the original
 // span returns, that bank must start cold again.
 const depot=id(f,'west')
 const span=depot.span
 depot.span=4
 const wider=visit(40.5)
 assert.notEqual(wider(34.5,40.5),north(34.5,40.5))
 if(span===undefined)delete depot.span
 else depot.span=span
 const restored=visit(40.5)
 assert.equal(restored(34.5,40.5),north(34.5,40.5))
 if(api===candidate)assert.notEqual(restored,north,'evict the oldest of three lists')
 const warm=visit(40.5)
 w.tick+=api.T
 const expired=visit(40.5)
 if(api===candidate)assert.notEqual(expired,warm,'new window starts cold')
 return f
}
equal(islandEstimates(baseline),islandEstimates(candidate),'split city haul estimates')
for(const [count,size] of [[2,0],[4,2],[12,5]]){
 staggered(count,size)
 const edges=[arena(baseline,count,size),arena(candidate,count,size)]
 for(const f of edges){
  const {w}=f,u=id(f,'worker'),o=id(f,'west'),p=w.players[u.i]
  for(const [dx,dy,immediate] of [
   [.8-1e-8,0,true],[.8+1e-8,0,false],[0,.8-1e-8,true],[0,.8+1e-8,false],
   [.55,.55,true],[.6,.6,false]
  ]){
   u.x=o.x+(dx?(o.span||o.size)/2+dx:0)
   u.y=o.y+(dy?o.size/2+dy:0)
   const stock=p.stock[2],serial=w.nav?.serial
   assert(dispatch(f));assert.equal(u.target,o.id)
   // A route can have zero steps when the current cell center is in
   // range even though the worker's exact position is outside it.
   assert.equal(w.nav?.serial===serial,immediate)
   assert.equal(u.cargo,17.5);assert.equal(p.stock[2],stock)
   if(immediate){
    w.work(u)
    assert.equal(u.cargo,0);assert.equal(p.stock[2],stock+17.5)
   }
  }
 }
 equal(...edges,count+' seats unload boundary and corner paths')

 for(const f of edges){
  const {w}=f,u=id(f,'worker'),west=id(f,'west'),p=w.players[0]
  // A one-tile lane between two valid camps. The distant HQ precedes
  // both, and only the facing edges of the two camps are accessible.
  const neighbor=w.add(0,'mine',35,40)
  u.x=33.5;u.y=40.5
  w.land.fill(0)
  const j=33+40*w.n
  w.land[j]=1;w.layoutChanged()
  const serial=w.nav?.serial,stock=p.stock[2]
  assert(dispatch(f));assert.equal(target(f),west.id,'first adjacent depot in building order')
  assert(dispatch(f,'worker',2,'west'));assert.equal(target(f),neighbor.id,'exclude first adjacent depot')
  assert.equal(w.nav?.serial,serial,'neither adjacent handoff starts a route')
  assert.equal(p.stock[2],stock)
  w.work(u);assert.equal(p.stock[2],stock+17.5);assert.equal(u.cargo,0)
  w.land[j]=0;w.layoutChanged()
  assert(!dispatch(f));assert.equal(u.job,'blocked');assert.equal(u.cargo,17.5)
  assert.equal(p.stock[2],stock+17.5,'no second receipt without access')
 }
 equal(...edges,count+' seats competing adjacent depots and lost access')

 const a=arena(baseline,count,size),b=arena(candidate,count,size)
 const both=[a,b]
 const tick=a.w.tick
 const run=(label,action,check=()=>{})=>{
  if(!from)fresh(a) // control has no module-private memo from preceding orders
  for(const f of both){action(f);check(f)}
  equal(a,b,count+' seats '+label)
 }
 equal(a,b,'initial')
 run('warm route',f=>{assert(dispatch(f));assert(id(f,'worker').path?.length)})
 run('repeat and second worker',f=>{assert(dispatch(f));assert(dispatch(f,'second'))})
 run('filter disconnected depots before routing and restore them in order',f=>{
  const {w}=f,u=id(f,'worker')
  w.land.fill(0)
  for(let x=39;x<=48;x++)w.land[x+40*w.n]=1
  w.layoutChanged()
  const serial=w.nav?.serial
  assert(dispatch(f));assert.equal(target(f),f.ids.east)
  assert.equal(w.nav?.serial,serial,'one reachable site skips multi-goal search')
  for(let x=33;x<39;x++)w.land[x+40*w.n]=1
  w.layoutChanged()
  assert(dispatch(f));assert.equal(target(f),f.ids.west);assert(u.path?.length)
  w.land.fill(1);w.layoutChanged()
  assert(dispatch(f));assert(dispatch(f,'second'))
 })
 run('exclude ordered chosen depot',f=>{
  const prior=target(f)
  const exclude=['west','east','far','pending'].find(k=>f.ids[k]===prior)
  assert(exclude);assert(dispatch(f,'worker',2,exclude));assert.notEqual(target(f),prior)
 })
 run('same tick unfinished depot ignored',f=>{assert(dispatch(f));assert.notEqual(target(f),f.ids.pending)})
 run('same tick real last building labor',f=>{
  const w=f.w,o=id(f,'pending'),u=id(f,'builder')
  // A fixture at the last paid construction tick; finish through ordinary work.
  o.build=1;delete o.plan;o.hp=o.max-1
  u.job='build';u.target=o.id;u.x=o.x+(o.span||o.size)/2+.5;u.y=o.y
  for(let j=0;j<30&&o.build;j++)w.work(u)
  assert.equal(o.build,0,'actual construction completed')
  assert(dispatch(f));assert.equal(target(f),o.id)
 })
 run('same tick owner reassignment invalidates eligibility',f=>{
  id(f,'pending').i=1;assert(dispatch(f));assert.notEqual(target(f),f.ids.pending)
  id(f,'pending').i=0;assert(dispatch(f));assert.equal(target(f),f.ids.pending)
 })
 run('same worker changes owner between same-tick haul scans',f=>{
  const u=id(f,'worker');u.i=1
  assert(dispatch(f));assert.equal(f.w.ids[target(f)].i,1)
  u.i=0;assert(dispatch(f));assert.equal(f.w.ids[target(f)].i,0)
 })
 run('same tick staged duplicate depot reference preserves ordered choice',f=>{
  const o=id(f,'pending');f.w.owned.push(o)
  assert(dispatch(f));assert.equal(target(f),o.id)
  const at=f.w.owned.lastIndexOf(o);assert(at>=0)
  f.w.owned=f.w.owned.filter((_,j)=>j!==at)
  assert(dispatch(f));assert.equal(target(f),o.id)
 })
 run('same tick live footprint changed in place',f=>{
  const w=f.w,o=id(f,'pending')
  w.footprint(o,j=>{if(w.block[j]===o.id)w.block[j]=0})
  o.x+=.2
  w.footprint(o,j=>w.block[j]=o.id)
  assert(dispatch(f))
 })
 run('same tick dead depot excluded before cleanup',f=>{
  id(f,'pending').hp=0;assert(dispatch(f));assert.notEqual(target(f),f.ids.pending)
 })
 run('newly appended completed depot visible immediately',f=>{
  const w=f.w,o=w.add(0,'mine',34,39);f.ids.appended=o.id;w.recount()
  assert(dispatch(f));assert.equal(target(f),o.id)
 })
 run('actual final resource extraction and source depletion',f=>{
  const w=f.w,u=id(f,'worker'),o=id(f,'source'),p=w.players[0],amount=f.api.capacity(p)
  o.stock=amount;u.x=o.x-.51;u.y=o.y;u.job='gather';u.resource=2;u.source=o.id;u.target=o.id
  u.task={x:o.x,y:o.y,r:2,field:0};u.cargo=0;u.busy=f.api.workTicks(p,2)-1;u.path=null
  for(let j=0;j<30&&!u.cargo;j++)w.work(u)
  assert.equal(o.stock,0);assert.equal(o.hp,0);assert.equal(u.cargo,amount);assert.equal(u.job,'return')
  u.x=40.5;u.y=40.5
 })
 run('mixed resources and owners',f=>{
  for(const r of [0,1,2,0,2,1]){
   assert(dispatch(f,'worker',r))
   assert(f.api.dropFor(id(f,'worker'),f.w.ids[target(f)],r))
  }
  assert(dispatch(f,'otherWorker'));assert(f.api.dropFor(id(f,'otherWorker'),f.w.ids[target(f,'otherWorker')]))
 })
 run('paid annex installed while memo warm',f=>{
  const w=f.w,camp=id(f,'farm'),p=w.players[0],before=p.stock.slice()
  w.command(0,{kind:'up',what:'annexSteel',ids:[camp.id],x:0,y:0,target:0})
  assert(camp.depotAnnex?.left>0)
  assert.deepEqual(p.stock,before.map((v,i)=>v-[0,35,20,0,40][i]))
  while(camp.depotAnnex.left>1)w.stepUnit(camp)
  assert(dispatch(f));assert.notEqual(target(f),camp.id)
  w.stepUnit(camp);assert.equal(camp.depotAnnex.left,0)
  assert(dispatch(f));assert.equal(target(f),camp.id)
 })
 run('actual delivery exact cargo stock and ledger',f=>{
  const w=f.w,u=id(f,'worker'),o=w.ids[u.target],p=w.players[0],stock=p.stock[2],credit=p.delivered?.[2]||0
  u.x=o.x-(o.span||o.size)/2-.5;u.y=o.y+.5;u.path=null;u.job='return'
  w.work(u)
  assert.equal(u.cargo,0);assert.equal(p.stock[2],stock+17.5);assert.equal(p.delivered[2],credit+17.5)
  u.x=40.5;u.y=40.5
 })
 run('worker changes disconnected components between same-tick hauls',f=>{
  const w=f.w,u=id(f,'worker')
  w.land.fill(0)
  for(const cx of [32,50])for(let y=35;y<=45;y++)for(let x=cx-5;x<=cx+5;x++)w.land[x+y*w.n]=1
  w.layoutChanged()
  u.x=28.5;u.y=40.5;assert(dispatch(f));assert.equal(target(f),f.ids.west)
  u.x=54.5;u.y=40.5;assert(dispatch(f));assert.equal(target(f),f.ids.east)
  w.land.fill(1);w.layoutChanged();u.x=40.5;u.y=40.5
 })
 run('blocked disconnected cargo retained',f=>{
  const w=f.w;w.land.fill(0)
  for(let y=39;y<=41;y++)for(let x=39;x<=41;x++)w.land[x+y*w.n]=1
  w.layoutChanged()
  assert(!dispatch(f));assert.equal(id(f,'worker').job,'blocked');assert.equal(id(f,'worker').cargo,17.5)
 })
 run('same tick reconnected and reconsidered',f=>{f.w.land.fill(1);f.w.layoutChanged();assert(dispatch(f))})
 assert.equal(a.w.tick,tick);assert.equal(b.w.tick,tick)
 run('next tick live candidates',f=>{f.w.tick++;assert(dispatch(f));assert(dispatch(f,'second'))})
 run('actual cleanup of dead source and depot',f=>{f.w.step();assert(!f.w.ids[f.ids.source]);assert(!f.w.ids[f.ids.pending]);assert(dispatch(f))})
 // A loaded or cloned World must not inherit any module-private memo.
 const c={...b,w:candidate.clone(b.w)},d={...b,w:candidate.decode(candidate.encode(b.w))}
 for(const f of [b,c,d])assert(dispatch(f))
 equal(b,c,'clone after warm');equal(b,d,'save after warm')
 if(count===12){
  const probes=[]
  for(const f of both){
   const proto=f.api.World.prototype,original=proto.route,values=[]
   proto.route=function(u,o,range,projected,busy,goals){
    if(goals&&u.k==='worker'&&!values.length){
     // Exercise more unique cells than the bounded per-bucket cache.
     for(let j=0;j<5000;j++)values.push(goals(j%this.n+.5,(j/this.n|0)+.5))
     for(let j=0;j<5000;j+=13)assert.equal(goals(j%this.n+.5,(j/this.n|0)+.5),values[j])
    }
    return original.call(this,u,o,range,projected,busy,goals)
   }
   try{assert(dispatch(f));assert.equal(values.length,5000)}finally{proto.route=original}
   probes.push(values)
  }
  assert.deepEqual(probes[0],probes[1],'bounded memo returns exact scalar values')
  // Both worlds had one extra route in save/clone test only on candidate;
  // compare a fresh independent pair for the large live candidate fallback.
  const x=arena(baseline,12,5),y=arena(candidate,12,5)
  for(const f of [x,y]){
   for(let j=0;j<130;j++)f.w.add(0,'mine',100+(j%20)*5,100+(j/20|0)*5)
   f.w.recount();assert(dispatch(f));assert(dispatch(f,'second'))
  }
  equal(x,y,'over 128 eligible live candidates uncached fallback')
 }
 console.log('Pass: '+count+' seats, full saved graph after every same-tick civilian cargo transition; mixed resources, owner, footprint, exclusion, paid annex, delivery, blocked/reconnected, save/clone')
}
console.log('Pass: exact civilian cargo memo parity (2/4/12 seats, bounded cells and candidate snapshots)'+(from?' with frozen old engine':' with cold-clone control'))
