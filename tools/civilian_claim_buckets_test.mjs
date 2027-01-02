// Differential civilian claim cache gate: actual ordinary economy calls,
// not synthetic ranking or live combat. Supply exact unchanged engine dir.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readdirSync,readFileSync} from 'node:fs'

// The source membership audit must stay explicit as the rest of the
// simulation evolves. Check the actual audited civilian row assignments.
const currentDir=new URL('../engine/',import.meta.url)
const writes=[]
for(const name of readdirSync(currentDir).filter(n=>n.endsWith('.mjs'))){
 const lines=readFileSync(new URL(name,currentDir),'utf8').split('\n')
 for(const line of lines)if(/(?:\.source|\[['\"]source['\"]\])\s*=(?!=)/.test(line))writes.push([name,line.trim()])
}
assert.deepEqual(writes,[['economy.mjs','prior.source=row.source;prior.count++'],['economy.mjs','u.source=source'],['economy.mjs','rec.source=source']])
if(process.argv[2]==='--audit-only'){console.log('Pass: all civilian source membership writes are indexed');process.exit(0)}
const base=process.argv[2]
assert(base,'Usage: CIVS=none node tools/civilian_claim_buckets_test.mjs /path/to/unchanged/engine')
assert.equal(process.env.CIVS,'none','Use built-in fixtures')
const paths=[pathToFileURL(resolve(base)+'/'),new URL('../engine/',import.meta.url)]
async function engine(path){
 const load=name=>import(new URL(name+'.mjs',path))
 const [sim,E,save,copy,data,templates,scenario,gathering]=await Promise.all(['sim','economy','save','clone','scenario_data','scenario_templates','scenario_world','gathering'].map(load))
 return {sim,E,save,copy,data,templates,scenario,gathering}
}
const api=await Promise.all(paths.map(engine))
// Stronger than ordinary deep equality: decoded key order, collection
// order, typed data and forward/reverse alias topology must all match.
function compare(a,b,forward=new WeakMap(),reverse=new WeakMap(),path='root'){
 if(a===null||typeof a!=='object'){assert(Object.is(a,b),path);return}
 assert(b!==null&&typeof b==='object',path)
 if(forward.has(a)||reverse.has(b)){assert(forward.get(a)===b&&reverse.get(b)===a,'alias '+path);return}
 forward.set(a,b);reverse.set(b,a)
 assert.equal(a.constructor,b.constructor,path)
 if(ArrayBuffer.isView(a)){assert.deepEqual(a,b,path);return}
 const walk=(x,y,key)=>compare(x,y,forward,reverse,path+'.'+key)
 if(a instanceof Map){
  assert.equal(a.size,b.size,path)
  const x=[...a],y=[...b];for(let i=0;i<x.length;i++){walk(x[i][0],y[i][0],i+'key');walk(x[i][1],y[i][1],i+'val')}return
 }
 if(a instanceof Set){assert.equal(a.size,b.size,path);const x=[...a],y=[...b];for(let i=0;i<x.length;i++)walk(x[i],y[i],i);return}
 assert.deepEqual(Object.keys(a),Object.keys(b),path)
 for(const key of Object.keys(a))walk(a[key],b[key],key)
}
const graph=(e,w)=>deserialize(e.save.encode(w))
function check(a,b,label){compare(graph(api[0],a),graph(api[1],b),new WeakMap(),new WeakMap(),label)}
// V8 can return typed arrays backed by the input bytes. Give each
// engine its own copy so stepping one world cannot edit the other.
function restorePair(bytes){
 const pair=api.map(e=>e.save.decode(Buffer.from(bytes)))
 assert.notEqual(pair[0].land.buffer,pair[1].land.buffer,'independent checkpoint storage')
 return pair
}
const players=n=>Array.from({length:n},(_,i)=>({name:'Civilian '+i,civ:i%4,color:i,bot:false}))
function order(w,u,o){w.order(u,o.x,o.y,o)}
function issue(w,u,kind,o,queue=false){
 w.recount()
 w.command(u.i,{ids:[u.id],kind,what:'line',x:(o?.x??u.x)*100,y:(o?.y??u.y)*100,target:o?.id,queue})
}
function prepare(e,n,concentrated=false){
 const w=new e.sim.World({players:players(n),seed:301+n,map:0,size:n===2?0:n===4?1:5,peace:true,reveal:2})
 // Civilians-only controlled land and actual resource nodes/depot methods.
 // No live animal, weapon or attack operation is part of these fixtures.
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 // The candidate deliberately stays on the original scan for small
 // or quiet waves. Stage enough irrelevant idle civilian rows that
 // the same-tick invalidation cases exercise the activated index.
 for(let j=0;j<520;j++)w.add(j%n,'worker',3.5+j%26*.3,5.5+Math.floor(j/26)*.3)
 const groups=w.players.map((p,i)=>{
  const x=35+i%4*37,y=35+Math.floor(i/4)*37
  const a=w.node(x,y,1),b=w.node(x-1,y+1,1),c=w.node(x+1,y+1,1),d=w.node(x+2,y,1)
  const depot=w.add(i,'lumber',x+6,y+4)
  const crew=Array.from({length:concentrated&&i===0?48:12},(_,j)=>w.add(i,'worker',x+.5+(j%5-2)*.2,y-2.5+(Math.floor(j/5)%3)*.2))
  const warm=Array.from({length:10},(_,j)=>w.add(i,'worker',x+.5+j%5*.2,y-4.5+Math.floor(j/5)*.2))
  for(const u of [...crew,...warm])order(w,u,a)
  order(w,crew[1],b);order(w,crew[3],c)
  a.stock=0 // Staged finite resource, not a change in how it depletes.
  return {a:a.id,b:b.id,c:c.id,d:d.id,depot:depot.id,crew:crew.map(u=>u.id),warm:warm.map(u=>u.id),x,y}
 })
 w.recount()
 return {w,groups}
}
const h=(w,g,id)=>w.ids[g[id]]
function resume(e,w,g,i){
 const u=w.ids[g.crew[i]]
 e.E.resumeGather(w,u,h(w,g,'a'))
 return u
}
// Successive workers can search the same square but must not inherit
// the first worker's live sources, even within a single tick.
{
 const worlds=api.map(e=>{
  const {w,groups:[g]}=prepare(e,2)
  const a=h(w,g,'a'),b=h(w,g,'b'),c=h(w,g,'c'),d=h(w,g,'d')
  b.stock=c.stock=d.stock=0
  const edge=w.node(g.x+12,g.y,1),outside=w.node(g.x+12,g.y+1,1)
  const neighbor=w.node(g.x,g.y+13,1)
  const hp=edge.hp
  edge.hp=0
  assert.equal(resume(e,w,g,0).job,'idle','empty circle with a stocked corner outside it')
  edge.hp=hp
  assert.equal(resume(e,w,g,2).source,edge.id,'live node on the radius')
  edge.stock=0
  b.stock=10
  assert.equal(resume(e,w,g,4).source,b.id,'stock restored without a layout change')
  b.stock=0
  assert.equal(resume(e,w,g,5).job,'idle','last source emptied')
  const fresh=w.node(g.x+3,g.y-2,1)
  assert.equal(resume(e,w,g,6).source,fresh.id,'new occupied cell in the same tick')
  fresh.stock=0
  // Move one tile south. This source was outside the old search square.
  outside.stock=0
  const worker=w.ids[g.crew[7]]
  worker.task.y=a.y+1
  assert.equal(resume(e,w,g,7).source,neighbor.id,'neighboring anchor')
  assert.equal(resume(e,w,g,8).job,'idle','return to the original anchor')
  return w
 })
 check(...worlds,'same-tick replacement patch membership and circle boundary')
}
// A blocked second deposit cannot influence the result. Prewarm regions
// so visits to the owned array here measure claim indexing alone.
{
 const worlds=api.map(e=>{
  const {w,groups:[g]}=prepare(e,2)
  const b=h(w,g,'b'),c=h(w,g,'c'),d=h(w,g,'d'),worker=w.ids[g.crew[0]]
  d.stock=0
  w.closed=new Set()
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)w.closed.add(e.sim.cell(c.x+dx,c.y+dy))
  w.layoutChanged()
  assert(e.E.access(w,worker,b)&&!e.E.access(w,worker,c))
  const rows=w.owned
  let visits=0
  w.owned=new Proxy(rows,{get(list,key){
   if(key==='0')visits++
   return list[key]
  }})
  assert.equal(resume(e,w,g,0).source,b.id)
  if(e===api[1])assert.equal(visits,0,'no claims needed with one reachable source')
  w.closed.clear()
  w.layoutChanged()
  assert(e.E.access(w,worker,c))
  visits=0
  // The new worker on b must count when the route to c reopens.
  assert.equal(resume(e,w,g,2).source,c.id)
  assert(visits>0,'two reachable sources require live claims')
  w.owned=rows
  return w
 })
 check(...worlds,'unreachable competitor and same-tick reopening')
}
// A lone replacement needs no ranking, but the next worker may have
// two options in the same tick. Its ranking must see the new claim.
{
 const worlds=api.map(e=>{
  const {w,groups:[g]}=prepare(e,2)
  const a=h(w,g,'a'),b=h(w,g,'b'),c=h(w,g,'c'),d=h(w,g,'d')
  for(const id of g.warm)e.E.resumeGather(w,w.ids[id],a)
  for(const id of g.warm)order(w,w.ids[id],d)
  const stock=c.stock
  c.stock=d.stock=0
  assert.deepEqual(e.E.patch(w,e.E.assignment(a)).map(v=>v.id),[b.id])
  const first=resume(e,w,g,0)
  assert.equal(first.source,b.id)
  c.stock=stock
  // The initial claims on b and c were tied. The new claim breaks it.
  assert.equal(resume(e,w,g,2).source,c.id)
  return w
 })
 check(...worlds,'single replacement followed by a ranked pick')
}
// An appended reference to an existing worker counts twice in a full
// scan. Its two claims must move together when the worker changes jobs.
{
 const worlds=api.map(e=>{
  const {w,groups:[g]}=prepare(e,2)
  const a=h(w,g,'a'),b=h(w,g,'b'),c=h(w,g,'c'),d=h(w,g,'d')
  for(const id of g.warm)e.E.resumeGather(w,w.ids[id],a)
  for(const id of g.warm)order(w,w.ids[id],d)
  d.stock=0
  const claimant=w.ids[g.crew[1]],picker=w.ids[g.crew[2]]
  function expectSource(node){
   // Equal distances favor b unless it has more live claims than c.
   order(w,picker,d)
   e.E.resumeGather(w,picker,d)
   assert.equal(picker.source,node.id)
  }
  expectSource(b)
  w.owned.push(claimant)
  expectSource(c)
  order(w,claimant,c)
  expectSource(b)
  order(w,claimant,b)
  expectSource(c)
  return w
 })
 check(...worlds,'appended duplicate claimant and source changes')
}
function phase(e,w,groups,n){
 if(n===6)w.tick++ // Exact derived-cache epoch boundary; no other match hooks.
 for(const g of groups){
  const u=i=>w.ids[g.crew[i]]
  const a=h(w,g,'a'),b=h(w,g,'b'),c=h(w,g,'c'),d=h(w,g,'d')
  if(n===0){
   // Before checking live source mutations, cross the measured quiet
   // threshold in one actual blocked resource patch; both engines
   // perform the same simulation calls in the same order.
   for(const id of g.warm)e.E.resumeGather(w,w.ids[id],a)
   const r=resume(e,w,g,0)
   assert.equal(r.job,'gather');assert.notEqual(r.source,a.id)
   // Actual direct order changes source after the first bucket read.
   order(w,u(1),d);resume(e,w,g,2)
   // New current-main peaceful wild-food orders clear old patch
   // membership after the cache is live. Stage an already-existing
   // carcass only: no live animal, combat or damage fixture.
   const corpse={id:++w.wildId,k:'cow',x:g.x,y:g.y-2,angle:0,hp:0,max:95,move:false,food:30}
   w.carcasses.push(corpse)
   w.command(u(1).i,{kind:'up',what:'harvestWild',ids:[u(1).id,u(3).id],target:corpse.id})
   assert([u(1),u(3)].every(row=>row.task?.carcass===corpse.id&&row.source===0))
   resume(e,w,g,4)
   w.carcasses=w.carcasses.filter(v=>v!==corpse)
   e.E.resumeGather(w,u(1));w.work(u(3))
   assert([u(1),u(3)].every(row=>!row.task&&row.source===0))
   order(w,u(1),d);order(w,u(3),c);resume(e,w,g,5)
  }else if(n===1){
   issue(w,u(3),'stop');assert(!u(3).task&&!u(3).source)
   resume(e,w,g,4)
   // Same tick add deliberately before recount, like a new HQ recruit.
   const recruit=w.add(u(0).i,'worker',g.x+.5,g.y-3.5)
   order(w,recruit,b);resume(e,w,g,5)
  }else if(n===2){
   // Live predicates, independent of the indexed source. These are
   // temporary staged rows and do not simulate damage or conversion.
   const row=u(1),task=row.task,owner=row.i,hp=row.hp
   row.task=null;resume(e,w,g,6);row.task=task
   row.i=(owner+1)%w.players.length;resume(e,w,g,7);row.i=owner
   row.hp=0;resume(e,w,g,8);row.hp=hp
  }else if(n===3){
   issue(w,u(0),'go',c,true);assert(u(0).route.length>0)
   e.E.resumeGather(w,u(0));assert(u(0).route.length>0&&!u(0).task)
   resume(e,w,g,9)
  }else if(n===4){
   // Actual normal cargo returns and deposits before source resumption.
   const loader=u(1),depot=h(w,g,'depot')
   loader.cargo=17.5;loader.carry=1
   loader.x=depot.x-depot.size/2-.5;loader.y=depot.y
   e.E.resumeGather(w,loader)
   assert.equal(loader.job,'return');assert.equal(loader.target,depot.id)
   w.work(loader);assert.equal(loader.cargo,0)
   resume(e,w,g,10)
  }else if(n===5){
   w.owned=w.owned.slice() // Existing replacement contract, same tick.
   resume(e,w,g,11)
  }else if(n===6){
   b.stock=0
   // Stagger a second exhaustion after the first wave, including all
   // workers in the concentrated single patch.
   for(const id of g.crew){
    const row=w.ids[id]
    if(row.source===b.id&&row.task&&!row.cargo)e.E.resumeGather(w,row,b)
   }
   for(let i=12;i<g.crew.length;i++)resume(e,w,g,i)
  }
 }
}
for(const n of [2,4,12]){
 const prepared=api.map(e=>prepare(e,n,n===2))
 const groups=prepared[0].groups;assert.deepEqual(prepared[1].groups,groups)
 let worlds=prepared.map(v=>v.w)
 check(...worlds,n+' opening')
 // Same operation stream replayed from a pre-cache old save is a
 // deterministic civilian-command replay fixture, not a TCP test.
 const older=api[0].save.encode(worlds[0])
 for(let p=0;p<=2;p++){worlds.forEach((w,j)=>phase(api[j],w,groups,p));check(...worlds,n+' phase '+p)}
 const cloneWorlds=worlds.map((w,j)=>api[j].copy.clone(w)),oldMid=api[0].save.encode(worlds[0])
 const savedWorlds=restorePair(oldMid)
 check(...cloneWorlds,n+' clone with cold derived cache');check(...savedWorlds,n+' old saved graph')
 compare(graph(api[0],worlds[0]),graph(api[0],cloneWorlds[0]))
 compare(graph(api[1],worlds[1]),graph(api[1],cloneWorlds[1]))
 for(let p=3;p<=6;p++){
  for(const pair of [worlds,cloneWorlds,savedWorlds]){
   pair.forEach((w,j)=>phase(api[j],w,groups,p));check(...pair,n+' continued phase '+p)
  }
  for(let j=0;j<2;j++){
   compare(graph(api[j],worlds[j]),graph(api[j],cloneWorlds[j]))
   compare(graph(api[j],worlds[j]),graph(api[j],savedWorlds[j]))
  }
 }
 const replay=restorePair(older)
 for(let p=0;p<=6;p++)replay.forEach((w,j)=>phase(api[j],w,groups,p))
 check(...replay,n+' replay')
 replay.forEach((w,j)=>compare(graph(api[j],worlds[j]),graph(api[j],w)))
 console.log('Pass '+n+' seats: concentrated/staggered resource assignment, same-tick source/Stop/append/live predicates/queue/cargo/replacement, save/clone/civilian-command replay')
}
// A source ID can appear more than once in a row-major patch scan.
// Stage duplicate occupancy with a live claimant. Warm the claim index
// before hiding the other sources and changing live predicates.
{
 const prepared=api.map(e=>prepare(e,2,true)),groups=prepared[0].groups
 assert.deepEqual(prepared[1].groups,groups)
 const worlds=prepared.map(v=>v.w)
 function duplicate(e,w,phase){
  const g=groups[0],a=h(w,g,'a'),b=h(w,g,'b'),c=h(w,g,'c'),d=h(w,g,'d')
  if(!phase){
   for(const id of g.warm)e.E.resumeGather(w,w.ids[id],a)
   c.stock=0;d.stock=0
   const j=Math.floor(b.x)-1+Math.floor(b.y)*w.n
   assert.equal(w.block[j],0);w.block[j]=b.id;w.layoutChanged()
   const nodes=e.E.patch(w,e.E.assignment(a))
   assert.equal(nodes.filter(v=>v===b).length,2);assert(nodes.every(v=>v===b))
   const u=resume(e,w,g,0);assert.equal(u.job,'gather');assert.equal(u.source,b.id)
  }else{
   const row=w.ids[g.crew[1]],hp=row.hp,task=row.task,owner=row.i
   row.hp=0;resume(e,w,g,2);row.hp=hp
   row.task=null;resume(e,w,g,4);row.task=task
   row.i=(owner+1)%w.players.length;resume(e,w,g,5);row.i=owner
   c.stock=100;order(w,row,c);resume(e,w,g,6)
  }
 }
 worlds.forEach((w,j)=>duplicate(api[j],w,0));check(...worlds,'duplicate indexed source')
 const clones=worlds.map((w,j)=>api[j].copy.clone(w)),saved=api[0].save.encode(worlds[0]),restored=restorePair(saved)
 for(const pair of [worlds,clones,restored]){
  pair.forEach((w,j)=>duplicate(api[j],w,1));check(...pair,'duplicate source live continuation')
 }
 for(let j=0;j<2;j++){
  compare(graph(api[j],worlds[j]),graph(api[j],clones[j]))
  compare(graph(api[j],worlds[j]),graph(api[j],restored[j]))
 }
 console.log('Pass duplicate source query, live predicates, ordered graph, save/clone continuation')
}
// Use actual canonical authored documents, compare the unmodified
// scenario rules/initial graphs and exercise real existing worker jobs.
// V1 has generated workers; V2-V7 use civilian settlement templates.
const scenarioFor=(v,version)=>{
 if(version===1)return v.templates.scenarioTemplate('river-valley-classic').scenario
 const s=v.templates.scenarioTemplate('balanced-two-townships').scenario
 s.version=version
 if(version>=3)s.units=s.units.map(row=>[...row,null])
 if(version>=4){s.sites=s.sites.map(row=>[...row,0]);s.berths=[]}
 if(version>=6)s.surfaces=[[25,25,4,'grass']]
 return s
}
for(let v=1;v<=7;v++){
 const docs=api.map(e=>e.data.canonicalScenario(scenarioFor(e,v)))
 assert.equal(docs[0].canonical,docs[1].canonical);assert.equal(docs[0].hash,docs[1].hash)
 const worlds=api.map((e,i)=>new e.sim.World(e.data.scenarioRoom(docs[i].scenario,{watch:false,seat:0})))
 assert.deepEqual(api[0].scenario.scenarioPreview(worlds[0]),api[1].scenario.scenarioPreview(worlds[1]))
 check(...worlds,'authored V'+v+' opening')
 worlds.forEach((w,j)=>{
  const e=api[j],u=w.owned.find(o=>o.k==='worker'&&o.i===0&&o.hp>0)
  assert(u,'authored civilian worker')
  const node=w.objs.find(o=>o.i===-1&&o.r===1&&o.hp>0&&o.stock>0&&Math.hypot(o.x-u.x,o.y-u.y)<80)
  assert(node,'authored timber source')
  order(w,u,node);node.stock=0
  e.E.resumeGather(w,u,node)
 })
 check(...worlds,'authored V'+v+' civilian exhaustion')
 console.log('Pass authored V'+v+' canonical SHA, preview, actual opening and civilian assignment graph')
}
// A normal paid Gaul bridge opens the southern bank during a work pass.
// Stage a small crew and then one large enough for both patch and depot
// indexes. The source is steel so its last swing does not itself fell a
// tree or change accessibility. No test-only terrain or region edits.
function crossing(e,large){
 const w=new e.sim.World({players:players(4),map:17,seed:731,mode:0,pop:2000,resources:1,peace:true})
 const p=w.players[0],builder=w.spawn(p.hq,'worker')
 builder.x=144.5;builder.y=70.5;builder.path=null
 const stock=p.stock.slice()
 w.command(0,{kind:'build',what:'bridge',ids:[builder.id],x:14500,y:7300,target:0,queue:false})
 const bridge=w.owned.find(o=>o.i===0&&o.k==='bridge'&&o.x===145&&o.y===73)
 assert(bridge?.build>0&&stock.some((v,i)=>v>p.stock[i]),'paid bridge foundation')
 while(bridge.build>1&&w.tick<1600)w.step()
 assert.equal(bridge.build,1,'next builder action must open the crossing')
 const mine=(x,y)=>{
  assert(w.site('mine',w.snap('mine',x,y),0))
  return w.add(0,'mine',x,y)
 }
 const home=mine(144,56),south=mine(146,76),north=[home]
 if(large)for(const x of [140,136,132,148,152,156,160])north.push(mine(x,56))
 const steel=(x,y)=>{assert(w.free(x,y));return w.node(x,y,2)}
 const last=steel(143,69),west=steel(139,63),east=steel(148,62),far=steel(144,74)
 const hand=(x,y)=>w.add(0,'worker',x,y)
 const finisher=hand(142.76,69.5)
 const crew=Array.from({length:large?24:4},(_,i)=>hand(144.5+i%4*.3,70.5-Math.floor(i/4)*.3))
 if(large)for(let i=0;i<450;i++)hand(128.5+i%25*.4,58.5+Math.floor(i/25)*.4)
 w.recount()
 assert.equal(w.owned.length>=512,large)
 for(const u of [finisher,...crew])order(w,u,last)
 assert(!e.E.access(w,finisher,south)&&!e.E.access(w,finisher,far))
 assert(north.every(o=>e.E.access(w,finisher,o)),'reachable northern depots')
 // Excluding the current node forces competing replacements without
 // mutating stock. The large crew crosses the eight-query threshold.
 for(const u of crew.slice(1)){
  e.E.resumeGather(w,u,last)
  assert([west.id,east.id].includes(u.source),'only northern deposits before completion')
 }
 for(const deposit of [west,east])assert(crew.some(u=>u.source===deposit.id))
 last.stock=7.5
 finisher.busy=e.gathering.workTicks(p,2)-1
 finisher.carry=2
 for(let j=0;j<3;j++)assert.equal(e.E.nearestDrop(w,finisher),home)
 return {w,ids:{builder:builder.id,bridge:bridge.id,last:last.id,far:far.id,south:south.id,finisher:finisher.id,picker:crew[0].id}}
}
function cross(w,ids){
 const builder=w.ids[ids.builder],bridge=w.ids[ids.bridge],last=w.ids[ids.last]
 const finisher=w.ids[ids.finisher],picker=w.ids[ids.picker]
 const before=w.layout,tick=w.tick
 w.work(builder)
 assert.equal(bridge.build,0)
 assert.equal(w.layout,before+1)
 w.work(finisher)
 w.work(picker)
 assert.equal(w.tick,tick)
 assert.equal(last.stock,0)
 assert.equal(last.hp,0)
 assert.equal(finisher.cargo,7.5)
 assert.equal(finisher.job,'return')
 assert.equal(picker.job,'gather')
 assert.equal(finisher.target,ids.south,'loaded worker must take the nearer newly accessible mine')
 assert.equal(picker.source,ids.far,'replacement across the new bridge')
 const deck=new Set()
 w.footprint(bridge,j=>{if(!w.land[j])deck.add(j)})
 assert(finisher.path.some(j=>deck.has(j)),'route uses the wet deck')
}
function deliverAcross(w,ids,delay){
 const builder=w.ids[ids.builder],finisher=w.ids[ids.finisher],tick=w.tick
 const p=w.players[0],delivered=p.delivered?.[2]??0
 // Leave the builder at the narrow approach briefly in the stress
 // case, then clear the lane with an ordinary move order.
 for(let i=0;i<delay&&finisher.cargo;i++)w.step()
 w.command(0,{kind:'go',what:'line',ids:[builder.id],x:13850,y:6750,target:0,queue:false})
 while(finisher.cargo&&w.tick-tick<150)w.step()
 assert.equal(finisher.cargo,0)
 assert.equal(p.delivered[2]-delivered,7.5,'credit the actual final load once')
 return w.tick-tick
}
for(const large of [false,true]){
 const prepared=api.map(e=>crossing(e,large)),ids=prepared[0].ids
 assert.deepEqual(ids,prepared[1].ids)
 const worlds=prepared.map(v=>v.w)
 check(...worlds,'paid crossing before completion')
 const saved=restorePair(api[0].save.encode(worlds[0]))
 const clones=worlds.map((w,i)=>api[i].copy.clone(w))
 const elapsed=[]
 let dispatched
 for(const pair of [worlds,clones,saved]){
  for(const w of pair)cross(w,ids)
  check(...pair,'dispatch across wet bridge and replacement before movement')
  if(pair===worlds)dispatched=api[0].save.encode(pair[0])
  for(const w of pair)elapsed.push(deliverAcross(w,ids,large?40:0))
  check(...pair,'paid crossing delivery')
  if(pair!==worlds)for(let i=0;i<2;i++)compare(graph(api[i],worlds[i]),graph(api[i],pair[i]))
 }
 // A second restore must resume an existing route over the wet deck.
 const resumed=restorePair(dispatched)
 check(...resumed,'restored route before movement')
 for(const w of resumed)elapsed.push(deliverAcross(w,ids,large?40:0))
 check(...resumed,'restored cargo in transit')
 for(let i=0;i<2;i++)compare(graph(api[i],worlds[i]),graph(api[i],resumed[i]))
 assert.equal(new Set(elapsed).size,1)
 console.log('Pass paid Gaul bridge, same-tick exhaustion, reassignment and delivery, clone and saved checkpoint',large?'large':'small',elapsed[0],'ticks')
}
// Count grid reads separately from CPU benchmarks. No reachable candidates
// means no region flood fill, so only the replacement search reads tiles.
{
 const e=api[1],{w,groups:[g,other]}=prepare(e,2)
 for(const group of [g,other])for(const key of ['b','c','d'])h(w,group,key).stock=0
 const block=w.block
 let reads=0
 const observe=tiles=>new Proxy(tiles,{get(grid,key){
  if(typeof key==='string'&&/^\d+$/.test(key))reads++
  return grid[key]
 }})
 const measure=(i,group=g)=>{
  reads=0
  assert.equal(resume(e,w,group,i).job,'idle')
  return reads
 }
 w.block=observe(block)
 const full=25*25,cold=measure(0),warm=measure(2)
 assert.equal(cold,full+warm,'first search indexes the square before checking occupied cells')
 assert(warm>0&&warm<full,'second crew member should skip empty ground')
 const otherCold=measure(0,other)
 assert.equal(measure(9),warm,'a different seat searching elsewhere did not evict this crew')
 assert.equal(measure(2,other),otherCold-full,'both crews can reuse their tile lists')
 w.ids[g.crew[10]].task.x+=.25
 assert.equal(measure(10),full,'different anchor within the same tile takes the direct path')
 assert.equal(measure(11),warm,'a fractional anchor did not replace the original entry')
 w.tick++
 assert.equal(measure(4),cold,'new tick scans the full square')
 w.block=observe(block.slice())
 assert.equal(measure(5),cold,'a new occupancy grid cannot borrow the old square')
 // A dense square must fall back to the full scan. Place the only
 // live source after all the dead ones in row-major order.
 for(let y=-8;y<=-3;y++)for(let x=-5;x<=5;x++)w.node(g.x+x,g.y+y,1).stock=0
 const last=w.node(g.x,g.y+9,1)
 last.stock=0
 assert(measure(6)>=full,'layout change invalidates sparse cells')
 assert.equal(measure(7),full,'dense patch stays on the direct scan')
 last.stock=10
 assert.equal(resume(e,w,g,8).source,last.id,'late source after dense fallback')
 // More depleted anchors than the bounded index can hold. Searches
 // beyond the limit must still see stock changes on the same tick.
 const anchors=Array.from({length:129},(_,i)=>w.node(16+i%13*7,85+Math.floor(i/13)*7,1))
 for(const node of anchors)node.stock=0
 const worker=w.ids[g.crew[0]]
 const search=node=>{
  reads=0
  e.E.startPatch(w,worker,{id:node.id,patch:e.E.assignment(node)})
  return reads
 }
 for(const node of anchors){
  search(node)
  assert.equal(worker.job,'idle')
 }
 assert(search(anchors[0])<full,'first anchor retained at capacity')
 assert.equal(search(anchors.at(-1)),full,'overflow falls back to direct scan')
 anchors.at(-2).stock=10
 search(anchors.at(-1))
 assert.equal(worker.source,anchors.at(-2).id,'overflow search found newly available timber')
 console.log('Pass: exhausted patch grid reads',cold,'then',warm,'with live checks')
}
console.log('Civilian claim cache differential gate passed')
