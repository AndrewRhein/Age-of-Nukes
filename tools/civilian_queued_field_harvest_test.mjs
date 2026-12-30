// A paid civilian building's automatic follow-on work should not silently
// consume another worker's explicitly Shift-queued completed field.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {price} from '../engine/roster.mjs'
import {capacity} from '../engine/gathering.mjs'
const current={World,encode,decode,clone,price,capacity}
let previous=current
if(process.argv[2]){
 const root=pathToFileURL(resolve(process.argv[2])+'/')
 previous=Object.assign({},...await Promise.all(['sim.mjs','save.mjs','clone.mjs','roster.mjs','gathering.mjs'].map(f=>import(new URL(f,root)))))
}
const trial={mode:0,localPlaytestRulesVersion:1,civilianPlanner:1}
const issue=(w,u,kind,what='',target=0,queue=false,x=0,y=0)=>w.command(u.i,{ids:[u.id],kind,what,target,queue,x:x*100,y:y*100})
const go=(w,u,o,queue=false)=>issue(w,u,'go','line',o.id,queue,o.x,o.y)
function arena(api,seats,flags=trial,variant='single'){
 const w=new api.World({players:Array.from({length:seats},()=>({civ:3})),map:0,size:0,seed:194,resources:1},true)
 Object.assign(w.room,flags)
 // All starting centers are far from the controlled peaceful work lane.
 for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));
 w.wild=[];w.carcasses=[];w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players){p.bot=false;p.stock.fill(5000)}
 const a=w.add(0,'worker',96.5,100.5),b=w.add(0,'worker',15.5,90.5),f=w.add(0,'field',104.5,100.5)
 let alternate=0,berry=0,farmer=0
 if(variant==='alternate')alternate=w.add(0,'field',100.5,106.5).id
 if(variant==='berry')berry=w.node(99,106,0).id
 if(variant==='active')farmer=w.add(0,'worker',104.5,101.5).id
 w.recount()
 go(w,b,{x:95.5,y:90.5});go(w,b,f,true)
 assert.equal(b.job,'move');assert.equal(b.route.length,1);assert.equal(b.route[0].id,f.id);assert.equal(b.route[0].patch.field,f.id)
 // A canceled task no longer reserves a plot. A stale route copied across
 // ownership or a damaged save must not become a foreign reservation.
 if(variant==='cancel')issue(w,b,'stop')
 if(variant==='dead')b.hp=0
 if(variant==='foreign')b.i=1
 if(variant==='stale')b.route[0].id=f.id+100000
 if(variant==='follow'){b.route=[];b.follow=[f.id]}
 if(variant==='active')go(w,w.ids[farmer],f)
 const p=w.players[0],cost=api.price(p,'farm')
 if(variant==='no-funds')p.stock=cost.map(v=>v||0).concat(Array(Math.max(0,5-cost.length)).fill(0))
 const before=p.stock.slice(),spent=p.record.spent,last=w.last
 issue(w,a,'build','farm',0,false,100,100)
 const farm=w.ids[w.last]
 assert(w.last>last&&farm.k==='farm'&&farm.plan&&farm.build>0,'actual paid farm reservation')
 assert.deepEqual(farm.planPaid,cost);assert.deepEqual(p.stock,before.map((v,i)=>v-(cost[i]||0)))
 assert(p.record.spent>spent)
 return {w,ids:{a:a.id,b:b.id,f:f.id,farm:farm.id,alternate,berry,farmer},paidStock:p.stock.slice(),paidSpent:p.record.spent}
}
const runUntil=(w,test,max=2400)=>{let i=0;while(!test()&&i++<max)w.step();assert(test(),'actual civilian state did not complete at tick '+w.tick)}
function complete(w,ids){
 const farm=w.ids[ids.farm]
 runUntil(w,()=>farm.build===0,650)
 assert.equal(farm.hp,farm.max);assert.equal(farm.plan,false)
 return w.ids[ids.a]
}
function proveQueued(w,ids,paidStock,paidSpent){
 const a=complete(w,ids),b=w.ids[ids.b],f=w.ids[ids.f]
 assert.equal(a.job,'idle');assert.equal(a.task,null);assert.equal(b.route[0].patch.field,f.id)
 assert.equal(w.players[0].record.spent,paidSpent);assert.deepEqual(w.players[0].stock,paidStock)
 const start=w.tick,delivered=w.players[0].delivered?.[0]||0
 runUntil(w,()=>b.task?.field===f.id,1000)
 assert.equal(b.job,'gather');assert.equal(b.hp,b.max);assert.equal(f.farmer,b.id);assert.equal(a.job,'idle');assert.equal(b.route.length,0)
 const load=current.capacity(w.players[0])
 runUntil(w,()=>w.players[0].stock[0]>=paidStock[0]+load,2000)
 assert.equal(w.players[0].stock[0],paidStock[0]+load);assert(f.crop>0);assert.equal(w.players[0].delivered[0],delivered+load);assert.equal(b.task.field,f.id)
 assert.equal(w.players[0].record.spent,paidSpent)
 return {completion:start,deposit:w.tick,load}
}
const graph=(api,w)=>deserialize(api.encode(w))
// World.nav holds transient route-search work arrays, heap and ranks.
// Stepped clone can vary those scratch cells even in the prior engine,
// so clone comparison excludes only that exact root cache. Cold save
// decode and all legacy same-method graphs remain entirely strict.
const gameplayGraph=({nav,...rest})=>rest
for(const seats of [2,4,12]){
 const {w,ids,paidStock,paidSpent}=arena(current,seats)
 const result=proveQueued(w,ids,paidStock,paidSpent)
 // Actual old behavior: the queued farmer loses its only selected plot.
 const old=arena(previous,seats,{mode:0})
 const a=complete(old.w,old.ids),b=old.w.ids[old.ids.b]
 assert.equal(a.task?.field,old.ids.f);assert.equal(b.route[0].patch.field,old.ids.f)
 runUntil(old.w,()=>b.route.length===0,1000)
 assert.equal(b.job,'idle');assert.equal(b.task,null)
 console.log(`Pass: ${seats} seats ordinary paid Farm complete ${result.completion}, queued field retained and ${result.load} real Food deposited ${result.deposit}; old queue silently lost tick ${old.w.tick}`)
}
for(const seats of [2,4,12]){
 for(const [variant,select] of [['alternate','alternate'],['berry','berry'],['cancel','f'],['dead','f'],['foreign','f'],['stale','f'],['follow','f'],['active',null],['no-funds',null]]){
  const {w,ids,paidStock,paidSpent}=arena(current,seats,trial,variant)
  const a=complete(w,ids),b=w.ids[ids.b]
  assert.equal(w.players[0].record.spent,paidSpent)
  assert.equal(w.players[0].stock[1],paidStock[1]);assert.equal(w.players[0].stock[2],paidStock[2])
  if(select){assert.equal(a.target,ids[select]);assert.equal(a.job,'gather');if(select==='berry')assert.equal(a.task.field,0)}
  else {assert.equal(a.job,'idle');assert.equal(a.task,null)}
  if(variant==='alternate'||variant==='berry'||variant==='no-funds'){
   runUntil(w,()=>b.task?.field===ids.f,1000);assert.equal(w.ids[ids.f].farmer,b.id)
  }
  if(variant==='active')assert.equal(w.ids[ids.f].farmer,ids.farmer)
 }
 // Explicit direct commands remain authoritative, not a new field claim
 // system. The automatic finish simply avoids the other pending queue.
 const e=arena(current,seats);const a=complete(e.w,e.ids)
 go(e.w,a,e.w.ids[e.ids.f]);assert.equal(a.task?.field,e.ids.f);assert.equal(e.w.ids[e.ids.f].farmer,a.id)
 console.log(`Pass: ${seats} seats alternate plot/raw berry fallback, canceled/dead/foreign/stale/follow routes ignored, active farmer preserved, zero remaining funds, ordinary explicit manual order unchanged`)
}
// Default and malformed/nonlocal flags must retain the exact prior graph.
const guards=[{mode:0},{mode:0,civilianPlanner:1},{...trial,localPlaytestRulesVersion:0},{...trial,localPlaytestRulesVersion:'1'},{...trial,civilianPlanner:true},{...trial,mode:1},{...trial,code:'room'},{...trial,watch:true},{...trial,scenario:{}},{...trial,city:true},{...trial,conquest:true},{...trial,front:true},{...trial,stress:true}]
for(const seats of [2,4,12]){
 for(const flags of guards){
  const prepared=arena(current,seats,flags),ids=prepared.ids
  const snapshot=current.encode(prepared.w)
  const w=current.decode(snapshot),prior=previous.decode(snapshot)
  for(const g of [w,prior]){
   const a=complete(g,ids),b=g.ids[ids.b];assert.equal(a.task?.field,ids.f)
   runUntil(g,()=>b.route.length===0,1000);assert.equal(b.job,'idle');assert.equal(b.task,null)
  }
  assert.deepEqual(graph(current,w),graph(previous,prior),'legacy complete graph changed '+JSON.stringify(flags))
 }
 // Save/clone while the original paid farm is still in construction and
 // the explicit route remains pending. Check complete decision graph and
 // the actual continuation until the first collected load.
 const ready=arena(current,seats);const {w,ids,paidStock,paidSpent}=ready
 runUntil(w,()=>w.tick===200,200)
 assert(w.ids[ids.farm].build>0&&w.ids[ids.b].route[0].patch.field===ids.f)
 const bytes=current.encode(w),base=current.decode(bytes)
 const a=complete(base,ids);assert.equal(a.job,'idle')
 const expected=graph(current,base)
 const decoded=current.decode(bytes);assert.equal(complete(decoded,ids).job,'idle')
 assert.deepEqual(graph(current,decoded),expected,'complete cold save construction graph')
 const copied=current.clone(current.decode(bytes));assert.equal(complete(copied,ids).job,'idle')
 assert.deepEqual(gameplayGraph(graph(current,copied)),gameplayGraph(expected),'clone construction graph except transient nav scratch')
 // Reproduce any scratch difference against the exact previous engine,
 // not merely against a second run of the candidate.
 const oldSaved=previous.decode(bytes),oldCopied=previous.clone(previous.decode(bytes))
 complete(oldSaved,ids);complete(oldCopied,ids)
 const oldA=graph(previous,oldSaved),oldB=graph(previous,oldCopied)
 assert.deepEqual(gameplayGraph(oldA),gameplayGraph(oldB),'prior clone graph except transient nav scratch')
 let oldNavDiffers=false
 try{assert.deepEqual(oldA.nav,oldB.nav)}catch{oldNavDiffers=true}
 const first=proveQueued(decoded,ids,paidStock,paidSpent),second=proveQueued(copied,ids,paidStock,paidSpent)
 assert.deepEqual(first,second);assert.deepEqual(gameplayGraph(graph(current,decoded)),gameplayGraph(graph(current,copied)),'actual clone/save harvest continuation graph except transient nav scratch')
 console.log(`Pass: ${seats} seats ${guards.length} exact legacy/nonlocal graphs, full cold save graph and clone gameplay graph/real subsequent harvest; prior nav scratch differs=${oldNavDiffers}`)
}
