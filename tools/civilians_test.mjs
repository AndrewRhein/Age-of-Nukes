import './economy_plan_test.mjs'
import assert from 'node:assert/strict'
import {deliver,visiblePatch} from '../engine/economy.mjs'
import {World,types,cell,N} from '../engine/sim.mjs'
import {gathering,workTicks,capacity,nodeStage} from '../engine/gathering.mjs'
import {observeResources} from '../engine/recon.mjs'

const start=(options={})=>new World({players:[{civ:0},{civ:1}],seed:301,map:0,...options})
const run=(w,n)=>{while(n--)w.step()}
function arena(){
 const w=start()
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged();w.players[0].stock.fill(5000)
 w.recount()
 return w
}
function issue(w,actors,kind,what='',o={},queue=false){
 w.recount()
 w.command(0,{ids:[actors].flat().map(a=>a.id),kind,what,x:(o.x||0)*100,y:(o.y||0)*100,target:o.id,queue})
}
const go=(w,a,o,queue=false)=>issue(w,a,'go','line',o,queue)
const workers=w=>w.owned.filter(u=>u.i===0&&u.k==='worker')
for(const opts of [{},{city:true},{conquest:true}]){
 const w=start(opts)
 run(w,80)
 assert(workers(w).length>=8&&workers(w).every(u=>u.job==='idle'&&!u.task&&!u.cargo))
}
{
 const w=start(),h=w.players[0].hq
 const n=workers(w).length
 issue(w,h,'train','worker')
 run(w,types.worker.time*10+3)
 assert.equal(workers(w).length,n+1)
 assert.equal(workers(w).at(-1).job,'idle')
 const f=w.owned.find(o=>o.i===0&&o.k==='field')
 go(w,h,f);issue(w,h,'train','worker')
 run(w,types.worker.time*10+3)
 assert.equal(workers(w).at(-1).task?.field,f.id)
}
{
 const w=arena(),crew=[98,99,100].map(x=>w.add(0,'worker',x+.5,97.5))
 const trees=[99,100,101].map(x=>w.node(x,100,1))
 w.node(100,99,2)
 go(w,crew,trees[1])
 assert.deepEqual(new Set(crew.map(u=>u.source)),new Set(trees.map(o=>o.id)))
 assert(crew.every(u=>u.task.x===100.5))
}
{
 const w=arena(),u=w.add(0,'worker',99.5,100.5),p=w.players[0]
 const a=w.node(100,100,1),b=w.node(108,100,1),far=w.node(113,100,1),steel=w.node(102,100,2)
 w.add(0,'lumber',97,101)
 a.stock=14;b.stock=9
 go(w,u,a);run(w,1800)
 assert.equal(p.stock[1],5023)
 assert.equal(u.job,'idle')
 assert(!u.task&&far.stock===150&&steel.stock===4400)
}
{
 const w=arena(),u=w.add(0,'worker',99.5,100.5),f=w.add(0,'field',101.5,100.5,true)
 w.add(0,'farm',96.5,100.5)
 go(w,u,f);run(w,320)
 assert(!f.build&&f.crop>0&&u.job==='gather')
 const firstCrop=f.crop
 const other=w.add(0,'field',102.5,105.5,true)
 go(w,u,other);go(w,u,other,true)
 run(w,4400)
 assert.equal(f.crop,firstCrop)
 assert.equal(u.task.field,other.id)
 assert(w.players[0].stock[0]>=5070)
 issue(w,u,'stop')
 const crop=other.crop
 run(w,100)
 assert.equal(other.crop,crop)
 assert(!u.task&&u.job==='idle')
}
{
 const w=arena(),u=w.add(0,'worker',99.5,100.5),a=w.node(100,100,1),b=w.node(101,101,2)
 const d=w.add(0,'lumber',97,101)
 go(w,u,a);run(w,10);d.hp-=20;go(w,u,d);run(w,20)
 assert(d.hp===d.max&&u.task?.r===1)
 go(w,u,b,true);run(w,600)
 assert.equal(w.players[0].stock[1],5017.5)
 assert.equal(u.task?.r,2)
 go(w,u,{x:100,y:95});run(w,60)
 assert(!u.task&&u.job==='idle')
 d.hp-=10;go(w,u,d);run(w,60)
 assert.equal(u.job,'idle')
}
for(const kind of ['gather','build']){
 const w=arena(),u=w.add(0,'worker',99.5,100.5)
 const dest=kind==='gather'?w.node(106,100,1):w.add(0,'home',106,100,true)
 const wall=Array.from({length:208},(_,y)=>w.add(0,'reinforced',102.5,y+.5))
 go(w,u,dest);run(w,90)
 assert.equal(u.x,99.5,'an inaccessible job led the worker into a wall')
 assert.equal(u.job,kind==='build'?'build':'blocked')
 assert(dest.build||dest.stock===150)
 wall[100].hp=0;run(w,920)
 assert(kind==='build'?!dest.build:dest.stock<150)
}
// A new wall during a haul must redirect the load immediately, even
// when the worker already has a path to the first camp.
{
 const w=arena(),u=w.add(0,'worker',100.5,99.5)
 const near=w.add(0,'mine',111,100),far=w.add(0,'mine',86,100)
 u.carry=2;u.cargo=9
 go(w,u,near);run(w,5)
 assert(u.path.length&&u.target===near.id)
 for(let y=0;y<208;y++)w.add(0,'reinforced',107.5,y+.5)
 w.step()
 assert(u.target===far.id&&u.cargo===9)
 run(w,130)
 assert.equal(w.players[0].stock[2],5009)
}
console.log('Pass: idle starts, rallies, local jobs, field orders, repairs, shift, stop and blockades')

for(const [k,site,r] of [['trade','market',2],['cargo','port',2]]){
 const w=arena(),p=w.players[0]
 if(k==='cargo')w.land.fill(0)
 const far=k==='trade'?116:111
 const a=w.add(0,site,k==='trade'?90:91,100),b=w.add(0,site,far,100)
 if(k==='trade')for(let x=92;x<114;x+=2)w.add(0,'road',x+1,101)
 const u=w.add(0,k,94.5,100.5)
 u.home=a.id;w.recount();run(w,80)
 assert.equal(p.stock[r],5000)
 go(w,u,b);run(w,10)
 assert.equal(p.stock[r],5000)
 // A container vessel is very slow: one round trip takes about a minute.
 run(w,k==='cargo'?700:400)
 assert(p.stock[r]>5000)
 issue(w,u,'stop');const n=p.stock[r];run(w,100)
 assert.equal(p.stock[r],n)
}
{
 const w=arena(),p=w.players[0],u=w.add(0,'fishing',95,101)
 w.land.fill(0);w.recount();run(w,30)
 assert.equal(p.stock[0],5000)
 issue(w,u,'up','fish');run(w,30);issue(w,u,'stop');run(w,30)
 assert.equal(p.stock[0],5006)
}
console.log('Pass: fishing and both trade routes require orders and stop on command')

for(const [civ,[key,,site]] of gathering.entries()){
 const w=arena(),p=w.players[0],a=w.add(0,site,93,100),b=w.add(0,site,100,100)
 p.civ=civ
 const first=key+'II',second=key+'III'
 const train=(a,k)=>issue(w,a,'train',k)
 train(a,first)
 assert.equal(a.q.length,0)
 p.era=2
 train(a,second)
 assert.equal(a.q.length,0)
 p.era=1
 const initial=[...p.stock]
 train(a,first);train(b,first)
 assert.equal(a.q.length,1)
 assert.equal(b.q.length,0)
 assert(p.stock[4]<initial[4])
 issue(w,a,'cancel')
 assert.deepEqual(p.stock,initial)
 train(a,first);run(w,139)
 assert(!p.tech[first]);run(w,1)
 assert(p.tech[first]&&!w.orders(b).includes(first))
 train(b,second);assert.equal(b.q.length,0)
 p.era=2
 train(b,second);run(w,190)
 assert(p.tech[second]&&!w.orders(a).includes(second))
 if(civ<3)for(const r of [0,1,2])assert.equal(workTicks(p,r),civ===r?308:480)
}
for(const [tier,ticks] of [480,384,308].entries()){
 for(const r of [0,1,2,'field']){
  const w=arena(),p=w.players[0],u=w.add(0,'worker',100.75,100.5)
  const o=r==='field'?w.add(0,'field',100.5,100.5):w.node(101,100,r)
  go(w,u,o)
  if(tier)p.tech[gathering[o.r][0]+(tier===1?'II':'III')]=true
  if(tier===2)p.tech.tools=true
  run(w,ticks*(r==='field'?2:1)-1)
  assert(!u.cargo)
  run(w,1)
  assert.equal(u.cargo,tier===2?25:17.5)
 }
}
{
 const w=start({conquest:true}),p=w.players[0],a=w.owned.find(o=>o.i===0&&o.k==='refinery')
 assert.equal(p.flow,4)
 issue(w,a,'train','extractionII');run(w,140)
 assert.equal(p.flow,5)
 p.era=2
 issue(w,a,'train','extractionIII');run(w,190)
 assert.equal(p.flow,6)
 const before=p.stock[3]
 p.pad.stock=7
 // 6, then the field is down to its last barrel and seeps 2 a second.
 run(w,10);assert.equal(p.flow,2)
 run(w,20)
 assert.equal(p.stock[3],before+6+2+2)
 assert.equal(p.pad.stock,0);assert.equal(p.flow,2)
}
{
 const w=start({players:[{civ:0},{civ:1,bot:true}],conquest:true,peace:true})
 run(w,6000)
 assert(gathering.some(([key])=>w.players[1].tech[key+'II']))
}
console.log('Pass: four gathering lines, costs, refunds, prerequisites, labor, yields, finite reserves and bot research')

// Include the selected stump and the exact five-tile edge. Neither a
// remembered tree nor unseen changes to it may affect the readout.
{
 const w=arena(),vis=new Uint8Array(N*N)
 const stump=w.node(10,10,1),edge=w.node(13,14,1),hidden=w.node(9,10,1)
 w.node(14,14,1)
 w.node(10,11,2)
 stump.stock=12
 vis.fill(255)
 const tile=cell(hidden.x,hidden.y)
 vis[tile]=108
 assert.equal(visiblePatch(w,hidden,vis),undefined)
 const seen={radius:5,stock:162,ids:[stump.id,edge.id]}
 assert.deepEqual(visiblePatch(w,stump,vis),seen)
 hidden.stock=7
 vis[tile]=0
 assert.deepEqual(visiblePatch(w,stump,vis),seen)
 vis[tile]=255
 assert.deepEqual(visiblePatch(w,stump,vis),{radius:5,stock:169,ids:[hidden.id,...seen.ids]})
 hidden.stock=0
 assert.deepEqual(visiblePatch(w,stump,vis),seen)
}

// A finite resource order binds to the patch, not a vacant coordinate.
// Successive HQ recruits share surviving sources. A different resource
// or another forest beyond the original radius must never attract them.
{
 const w=arena(),h=w.players[0].hq,tree=w.node(54,54,1)
 const a=w.node(55,54,1),b=w.node(54,55,1),ore=w.node(53,54,2),far=w.node(67,54,1)
 go(w,h,tree)
 tree.hp=0;run(w,1)
 const recruits=[w.spawn(h,'worker'),w.spawn(h,'worker')]
 assert.deepEqual(new Set(recruits.map(u=>u.source)),new Set([a.id,b.id]))
 assert(recruits.every(u=>u.task.x===tree.x&&u.task.y===tree.y))
 a.hp=b.hp=0;run(w,3)
 const last=w.spawn(h,'worker')
 assert([...recruits,last].every(u=>u.job==='idle'&&!u.task))
 assert.equal(ore.stock,4400);assert.equal(far.stock,150)
}
{
 const w=arena(),u=w.add(0,'worker',98.5,100.5),a=w.node(100,100,2),b=w.node(101,101,2)
 const c=w.node(98,98,1)
 w.add(0,'townCenter',94.5,100.5)
 go(w,u,{x:99.5,y:100.5})
 go(w,u,a,true);go(w,u,c,true)
 a.hp=0;run(w,20)
 assert.equal(u.source,b.id)
 assert.equal(u.task.x,a.x)
 assert.equal(u.route.length,1)
 run(w,880)
 assert.equal(w.players[0].stock[2],5017.5)
 assert.equal(u.source,c.id)
}
{
 const w=arena(),a=w.node(100,100,1)
 const crew=[98,99,100].map(x=>w.add(0,'worker',x+.5,97.5))
 const fresh=[99,100,101].map(x=>w.node(x,101,1))
 for(const u of crew)go(w,u,a)
 a.hp=0;run(w,1)
 assert.deepEqual(new Set(crew.map(u=>u.source)),new Set(fresh.map(o=>o.id)))
 issue(w,crew,'stop')
 run(w,50)
 assert(crew.every(u=>!u.task&&u.job==='idle'))
}

// The closest roof is on the wrong side of a long wall. A friendly
// gate changes the best route, unless a unit is holding the opening.
for(const mode of ['reinforced','friendly','held','enemy']){
 const w=arena(),u=w.add(0,'worker',100.5,100.76),a=w.node(100,101,1)
 const near=w.add(0,'lumber',104,100),far=w.add(0,'lumber',93,100)
 for(let y=80;y<=120;y++)w.add(mode==='enemy'?1:0,y===100&&mode!=='reinforced'?'gate':'reinforced',102.5,y+.5)
 if(mode==='held')w.add(0,'rifle',102.5,100.5)
 go(w,u,a);run(w,480)
 assert.equal(u.target,mode==='friendly'?near.id:far.id,mode)
 assert.equal(u.cargo,17.5)
 assert.equal(w.players[0].stock[1],5000)
 if(mode==='reinforced'){
  assert.equal(u.path.length,6)
  run(w,4800)
  // The long way round still brings the whole tree home.
  assert.equal(w.players[0].stock[1],5150)
  // A manual unloading order is still binding.
  u.cargo=4;u.carry=1
  go(w,u,near);w.step()
  assert.equal(u.target,near.id)
 }
}

// Only real deliveries count. A partial load counts once, for its exact
// resource, even when a new job has already been assigned.
{
 // The market is a 4 x 4 lot: both workers stand against its sides.
 const w=arena(),p=w.players[0],d=w.add(0,'market',100,100)
 const u=w.add(0,'worker',97.5,100.5),v=w.add(0,'worker',102.5,100.5)
 // A pre-change save has integer delivery history, including one food
 // delivery that must still expire at its original time.
 p.loads=new Uint32Array(1800);p.loads[9]=7;p.delivered=[7,0,0]
 u.carry=2;u.cargo=17.5;v.carry=2;v.cargo=14
 go(w,u,w.node(92,99,1));go(w,v,d)
 run(w,2)
 assert.deepEqual(p.delivered,[7,0,31.5])
 assert.equal(p.stock[2],5031.5)
 assert.equal(w.players[1].delivered,undefined)
 issue(w,[u,v],'stop')
 issue(w,p.hq,'train','worker');issue(w,p.hq,'cancel')
 run(w,598);assert.deepEqual(p.delivered,[0,0,31.5])
 w.step();assert.deepEqual(p.delivered,[0,0,17.5])
 w.step();assert.deepEqual(p.delivered,[0,0,0])
}
console.log('Pass: depleted rallies, queued patch orders, crew distribution, wall and gate haul choices, rolling deliveries')

// Workers sent to one field spread over the free ones around it. Distant, unfinished,
// hostile and unreachable plots stay fallow. Count pre-existing workers.
{
 const w=arena(),a=w.add(0,'field',100.5,100.5),b=w.add(0,'field',104.5,100.5)
 const untouched=[w.add(0,'field',114.5,100.5),w.add(0,'field',100.5,104.5,true),
  w.add(1,'field',100.5,96.5),w.add(0,'field',94.5,100.5)]
 for(let y=0;y<208;y++)w.add(0,'reinforced',97.5,y+.5)
 const crew=[99,100,101,102].map(x=>w.add(0,'worker',x+.5,98.5))
 const idle=w.add(0,'worker',101.5,97.5)
 go(w,crew,a)
 assert.equal(crew.filter(u=>u.task?.field===a.id).length,1)
 assert.equal(crew.filter(u=>u.task?.field===b.id).length,1)
 assert.equal(crew.filter(u=>u.job==='move').length,2,'the rest wait beside the crops')
 issue(w,crew.slice(1),'go','line farm',a)
 assert.equal(crew.filter(u=>u.task?.field===a.id).length,1)
 assert.equal(crew.filter(u=>u.task?.field===b.id).length,1)
 run(w,80)
 assert(a.crop>0&&b.crop>0&&untouched.every(f=>!f.crop))
 assert.equal(idle.job,'idle')
 issue(w,crew,'stop')
 const u=idle
 go(w,u,{x:100,y:97})
 issue(w,u,'go','line farm',a,true)
 assert.equal(u.job,'move')
 const gone=w.ids[u.route[0].id]
 gone.hp=0
 run(w,100)
 assert.equal(u.job,'idle')
 assert(!u.task)
}
console.log('Pass: opt-in field crews, existing claims, terrain, ownership and lost queued fields')

// A mass return must not trace the entire far side of this wall for
// every worker. Count searches and tile probes instead of using a timer.
{
 const w=arena(),open=w.add(0,'lumber',85,100)
 w.add(0,'lumber',104,100)
 for(let y=10;y<=190;y++)w.add(0,'reinforced',102.5,y+.5)
 const crew=Array.from({length:100},(_,i)=>w.add(0,'worker',100.5-i%10,95.5+Math.floor(i/10)))
 w.recount()
 let probes=0,searches=0
 const walk=w.walkable.bind(w),route=w.route.bind(w)
 w.walkable=(...args)=>{probes++;return walk(...args)}
 w.route=(...args)=>{searches++;return route(...args)}
 for(const u of crew){
  u.cargo=14;u.carry=1
  assert(deliver(w,u))
  assert.equal(u.target,open.id)
  assert(u.path.length&&u.path.every(j=>!w.block[j]))
 }
 assert.equal(searches,100)
 assert(probes<250000,'excessive work comparing depot routes')
 console.log('Pass: 100 simultaneous hauls,',searches,'searches,',probes,'tile probes')
}

{
 // Resource art stages: a tree shows felled once cut, bushes and ore heaps shrink in thirds.
 const w=start(),tree=w.objs.find(o=>o.i<0&&o.r===1),bush=w.objs.find(o=>o.i<0&&o.r===0),ore=w.objs.find(o=>o.i<0&&o.r===2)
 assert.equal(nodeStage(tree),0);tree.stock--;assert.equal(nodeStage(tree),1)
 for(const o of [bush,ore]){
  assert.equal(nodeStage(o),0)
  o.stock=Math.floor(o.initialStock*.6);assert.equal(nodeStage(o),1)
  o.stock=Math.floor(o.initialStock*.2);assert.equal(nodeStage(o),2)
 }
 // Every tree and resource sprite number the engine hands out has baked art.
 const art=JSON.parse((await import('node:fs')).readFileSync('data/nature-sprites.json','utf8'))
 for(const o of w.objs.filter(o=>o.i<0))assert(art.kinds[o.sprite]?.length>=(o.r===1?2:3),'no nature art for sprite '+o.sprite)
 for(const k of [11,12,13])assert(art.kinds[k],'desert palms missing')
 console.log('Pass: resource depletion stages and nature art')
}

{
 // A node may disappear and later return during a correction without
 // the commander ever seeing either change. Remember the tile, not the object.
 const w=start(),node=w.objs.find(o=>o.i<0&&o.r===2)
 const id=node.id,tile=cell(node.x,node.y)
 const memory=[{id,tile,stage:0}],vis=new Uint8Array(N*N)
 const see=value=>{
  vis[tile]=value
  return observeResources(w,memory,vis)
 }
 const unchanged={lost:[],restored:[],drain:[]}
 node.stock=2000
 assert.deepEqual(see(255).drain,[[id,1]])
 delete w.ids[id]
 assert.deepEqual(see(108),unchanged)
 assert.deepEqual(see(0),unchanged)
 assert.deepEqual(see(255).lost,[id])
 assert.deepEqual(see(255),unchanged)
 w.ids[id]={...node,stock:100}
 assert.deepEqual(see(108),unchanged)
 assert.deepEqual(see(255),{lost:[],restored:[id],drain:[[id,2]]})
 assert.deepEqual(see(255),unchanged)
 w.ids[id].stock=node.initialStock
 assert.deepEqual(see(255).drain,[[id,0]])
 console.log('Pass: delayed resource loss, partial restoration and fresh sight')
}
