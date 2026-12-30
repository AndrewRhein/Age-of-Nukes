// Worker crews and scout dogs: one worker per field with the rest waiting,
// weak hand-tool fighting, and dogs that run through forest without fighting.
import {nodeStage,workTicks,capacity} from '../engine/gathering.mjs'
import {spec} from '../engine/doctrine.mjs'
import {unitAction} from '../engine/labor.mjs'
import {observeResources} from '../engine/recon.mjs'
import {regions} from '../engine/regions.mjs'
import {encode,decode} from '../engine/save.mjs'
import assert from 'node:assert/strict'
import {World,types,cell,N,T} from '../engine/sim.mjs'

const start=()=>new World({players:[{civ:0},{civ:1}],seed:301,map:0})
const run=(w,n)=>{while(n--)w.step()}
function arena(){
 const w=start()
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 w.recount()
 return w
}
const command=(w,units,c)=>{w.recount();w.command(units[0]?.i??0,{ids:units.map(u=>u.id),x:0,y:0,...c})}
const build=(w,units,k,x,y,queue=false)=>command(w,units,{kind:'build',what:k,x:x*100,y:y*100,queue})
const go=(w,units,o,queue=false)=>command(w,units,{kind:'go',what:'line',x:o.x*100,y:o.y*100,target:o.id,queue})

// --- One worker per field -------------------------------------------------
{
 // Five workers, two Shift-placed fields: exactly one builder each, the
 // other three wait beside the plots instead of doubling up.
 const w=arena(),crew=[0,1,2,3,4].map(i=>w.add(0,'worker',90.5+i,100.5))
 w.add(0,'farm',86.5,96.5)
 build(w,crew,'field',100.5,100.5,true)
 build(w,crew,'field',100.5,104.5,true)
 const fields=w.owned.filter(o=>o.k==='field')
 assert.equal(fields.length,2)
 const builders=fields.map(f=>f.crew)
 assert.equal(new Set(builders).size,2,'two different workers took the fields')
 const extras=crew.filter(u=>!builders.includes(u.id))
 assert.equal(extras.length,3)
 run(w,2)
 for(const u of extras)assert.equal(u.job,'move','extra workers walk to wait')
 for(const f of fields){
  const u=w.ids[f.crew]
  assert(u.job==='build'&&u.target===f.id,'builder works its own field')
 }
 // Nobody else is ever on a field's site.
 for(let t=0;t<1040;t++){
  w.step()
  for(const u of extras)assert(!(u.job==='build'&&fields.some(f=>f.id===u.target)),'no doubling up')
 }
 for(const f of fields)assert.equal(f.build,0,'field finished')
 for(const u of extras){
  assert.equal(u.job,'idle')
  const near=fields.some(f=>Math.abs(u.x-f.x)<=f.size/2+3.5&&Math.abs(u.y-f.y)<=f.size/2+3.5)
  assert(near,'extras pile up beside the fields')
 }
 // Each builder farms the plot it built.
 for(const f of fields){
  const u=w.ids[f.crew]
  assert(['gather','return'].includes(u.job)&&u.task,'builder farms its field')
 }
}
{
 // A plain (unqueued) field order to a group: one builds, the rest wait.
 const w=arena(),crew=[0,1,2].map(i=>w.add(0,'worker',94.5,98.5+i))
 build(w,crew,'field',100.5,100.5)
 const f=w.owned.find(o=>o.k==='field')
 run(w,3)
 assert.equal(crew.filter(u=>u.job==='build'&&u.target===f.id).length,1)
 assert.equal(crew.filter(u=>u.job==='move').length,2)
 run(w,800)
 assert.equal(f.build,0)
}
{
 // More fields than workers: the extra plots queue on the lightest load.
 const w=arena(),crew=[0,1].map(i=>w.add(0,'worker',94.5,99.5+i))
 for(const y of [96.5,100.5,104.5])build(w,crew,'field',100.5,y,true)
 const fields=w.owned.filter(o=>o.k==='field')
 const load=crew.map(u=>fields.filter(f=>f.crew===u.id).length).sort()
 assert.deepEqual(load,[1,2])
 run(w,2400)
 assert(fields.every(f=>!f.build),'all fields finished')
}
// A plot remains reserved while its builder is on the way or has it
// queued. Stopping or retasking the builder releases that unfinished job.
for(const order of ['stop','move','queued','active','retaken']){
 const w=arena(),first=w.add(0,'worker',83.5,101.5),helper=w.add(0,'worker',99.5,100.5)
 if(order==='queued')go(w,[first],{x:50.5,y:100.5})
 build(w,[first],'field',99.5,104.5,true)
 const plot=w.owned.at(-1)
 assert.equal(plot.k,'field')
 assert.equal(w.fieldLoad(first),1)
 if(order==='stop')command(w,[first],{kind:'stop'})
 if(order==='move'||order==='retaken')go(w,[first],{x:50.5,y:100.5})
 if(order==='retaken')go(w,[first],plot,true)
 const released=order==='stop'||order==='move'
 assert.equal(w.fieldLoad(first),released?0:1,order)
 build(w,[helper],'home',101,100)
 run(w,280)
 assert.equal(helper.target===plot.id,released,order+' field handoff')
 if(released){
  assert.equal(w.fieldLoad(helper),1)
  assert.equal(plot.crew,helper.id)
  run(w,400)
  assert.equal(plot.build,0)
  assert.equal(plot.farmer,helper.id)
  assert.notEqual(first.target,plot.id)
 }
}
{
 // Two builders finish on the same tick. A soldier's queued move to the
 // plot neither reserves it nor causes both builders to work it.
 const w=arena(),a=w.add(0,'worker',94.5,100.5),b=w.add(0,'worker',106.5,100.5)
 const plot=w.add(0,'field',100.5,100.5,true),soldier=w.add(0,'rifle',83.5,104.5)
 go(w,[soldier],{x:40.5,y:104.5})
 go(w,[soldier],plot,true)
 build(w,[a],'home',93,100)
 build(w,[b],'home',108,100)
 run(w,260)
 assert.equal([a,b].filter(u=>u.job==='build'&&u.target===plot.id).length,1)
 assert.equal(w.fieldLoad(a)+w.fieldLoad(b),1)
 run(w,600)
 assert.equal(plot.build,0)
 assert.equal(plot.farmer,plot.crew)
}
console.log('Pass: one worker per field, handoffs after cancellation and queued field reservations')

// --- Workers fight back, badly --------------------------------------------
for(const [dx,dy,offset] of [[-1,0,.5],[Math.SQRT1_2,Math.SQRT1_2,0]]){
 // Six workers in single file must fan out along the wall when the first
 // contact point fills up. Reload while the rear workers are still moving.
 const w=arena(),camp=w.add(1,'camp',106,100)
 const crew=Array.from({length:6},(_,i)=>{
  const d=7+i*.75
  return w.add(0,'worker',camp.x+d*dx,camp.y+d*dy+offset)
 })
 go(w,crew,camp)
 const hits=new Set()
 let copy
 for(let i=0;i<10*T;i++){
  const from=crew.map(u=>[u.x,u.y])
  w.step()
  if(i===28)copy=decode(encode(w))
  else if(copy)copy.step()
  for(const [j,u] of crew.entries()){
   assert(Math.hypot(u.x-from[j][0],u.y-from[j][1])<=types.worker.speed/T+.001,'worker exceeded walking speed')
   if(copy){
    const v=copy.ids[u.id]
    assert.deepEqual([v.x,v.y,v.fired],[u.x,u.y,u.fired],'approach diverged after reload')
   }
   if(u.fired!==w.tick)continue
   hits.add(u.id)
   const gap=w.gap(u,camp)
   assert(gap>=u.radius&&gap<=u.radius+.025,'swing missed the wall')
  }
 }
 assert.equal(hits.size,crew.length,'workers stalled behind the first attacker')
}
{
 // A solid row in front of the camp still forces the long way around.
 const w=arena(),camp=w.add(1,'camp',106,100),u=w.add(0,'worker',99,100.5)
 for(let y=98;y<102;y++)w.add(1,'reinforced',103.5,y+.5)
 go(w,[u],camp)
 for(let i=0;i<10*T&&!u.fired;i++){
  w.step()
  assert(u.x<103||u.y<98||u.y>=102,'crossed a blocked cell')
 }
 assert(u.fired&&w.gap(u,camp)<=u.radius+.025,'failed to round the wall')
}
for(const sign of [-1,1]){
 // At the far end, the nearest panel lies opposite the gate center.
 const w=arena(),gate=w.add(1,'gate',106,100,false,{size:6,span:6,diagonal:sign})
 const u=w.add(0,'worker',106+sign*1.74,102.5)
 go(w,[u],gate);w.step()
 assert.equal(u.fired,w.tick)
 assert.equal(Math.cos(u.angle),sign,'swing should face the adjacent gate panel')
}
for(const k of ['rifle','reinforced','camp']){
 // All three used to be in range without touching. Measure the first hit
 // against the target's actual edge, including a multi-tile building.
 const w=arena(),foe=w.add(1,k,104.5,100.5)
 const u=w.add(0,'worker',foe.x-(foe.b?foe.size/2:0)-.8,foe.y)
 foe.stance='passive'
 go(w,[u],foe);w.step()
 assert.equal(foe.hp,foe.max,k+' was struck from a distance')
 for(let i=0;i<25&&foe.hp===foe.max;i++)w.step()
 assert(foe.hp<foe.max,k+' never struck')
 assert(w.gap(u,foe)<=u.radius+(foe.b?0:foe.radius)+.025,k+' hit before contact')
}
{
 const d=types.worker
 // Riflemen lost 15% of their damage on Dec 27; workers kept theirs.
 assert(d.damage>0&&d.damage<=types.rifle.damage/2&&d.range<=1.5,'weak, short reach')
 // An explicit attack order works.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),foe=w.add(1,'rifle',103.5,100.5)
 foe.stance='passive'
 go(w,[u],foe)
 assert.equal(u.job,'attack')
 run(w,80)
 assert(foe.hp<foe.max&&foe.hp>foe.max*.5,'hits, but barely hurts')
}
{
 // Idle workers do not start fights with soldiers in sight.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),foe=w.add(1,'rifle',104.5,100.5)
 foe.stance='passive'
 run(w,60)
 assert(foe.hp===foe.max&&u.job==='idle')
}
{
 // An idle worker attacked at close range hits back.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),foe=w.add(1,'rifle',102.5,100.5)
 foe.stance='passive'
 w.ids[foe.id].hp=foe.max
 u.attacker=foe.id;u.hit=w.tick
 run(w,40)
 assert(foe.hp<foe.max,'idle worker retaliates')
}
{
 // A gatherer attacked by a nearby soldier defends itself, then goes back
 // to the same tree once the attacker is gone.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),tree=w.node(103,100,1)
 w.add(0,'lumber',96,100)
 go(w,[u],tree);run(w,30)
 assert.equal(u.task?.r,1)
 const foe=w.add(1,'rifle',101.5,102.5);foe.stance='passive'
 const progress=u.busy
 assert.equal(unitAction(u),2,'working at the tree')
 u.attacker=foe.id;u.hit=w.tick
 w.step()
 assert.equal(unitAction(u),1,'walk to the attacker')
 for(let i=0;i<30&&!u.fired;i++)w.step()
 assert(foe.hp<foe.max,'gatherer fights back')
 assert.equal(unitAction(u),0,'let the strike play instead of chopping')
 assert.equal(u.busy,progress,'fighting must not advance or reset gathering')
 assert(['gather','return'].includes(u.job),'job kept while defending')
 foe.hp=0;run(w,2)
 assert.equal(unitAction(u),1,'walk back to the tree')
 for(let i=0;i<30&&u.busy===progress;i++)w.step()
 assert.equal(u.busy,progress+1,'resume the same load')
 assert.equal(unitAction(u),2,'resume chopping')
 const stock=w.players[0].stock[1]
 run(w,800)
 assert(w.players[0].stock[1]>stock&&u.task?.r===1,'back to gathering')
}
{
 // Contact at an angle must clear the collision boundary of a braced
 // soldier. A rounded step inside that boundary can stall forever.
 const w=arena(),foe=w.add(1,'rifle',104.5,100.5)
 foe.stance='passive';foe.braced=true
 for(const offset of [.3,.75]){
  const u=w.add(0,'worker',102.5,foe.y+offset)
  const hp=foe.hp
  go(w,[u],foe);run(w,35)
  assert(foe.hp<hp,'stalled outside melee reach at offset '+offset)
  u.hp=0;w.step()
 }
}
{
 // A worker hits armor for almost nothing.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),tank=w.add(1,'tank',102,100.5)
 tank.stance='passive'
 go(w,[u],tank);run(w,100)
 assert(tank.hp<tank.max&&tank.max-tank.hp<tank.max*.05)
}
for(const [k,a] of [['rifle',0],['tank',Math.PI/4]]){
 // A single file used to leave two workers walking behind the first
 // attackers forever. Keep the defender alive to check sustained contact.
 const w=arena(),foe=w.add(1,k,106.5,100.5)
 Object.assign(foe,{stance:'passive',braced:true,hp:1e5,max:1e5})
 const crew=Array.from({length:6},(_,i)=>{
  const d=4+i*.75
  return w.add(0,'worker',foe.x-d*Math.cos(a),foe.y-d*Math.sin(a))
 })
 go(w,crew,foe)
 const hits=new Set()
 let copy
 for(let i=0;i<12*T;i++){
  w.step()
  if(i===28)copy=decode(encode(w))
  else if(copy)copy.step()
  for(const [j,u] of crew.entries()){
   if(copy){
    const v=copy.ids[u.id]
    assert.deepEqual([v.x,v.y,v.fired],[u.x,u.y,u.fired],'mobile approach diverged after reload')
   }
   if(u.fired!==w.tick)continue
   hits.add(u.id)
   assert(w.gap(u,foe)<=w.meleeReach(u,foe),'swing outside tool reach')
  }
 }
 assert.equal(hits.size,crew.length,'stalled behind another worker attacking '+k)
}
{
 // The nose of a tank reaches close enough to swing through a wall.
 // Go around instead, without crossing or damaging the intervening wall.
 const w=arena(),tank=w.add(1,'tank',103.25,100.5),u=w.add(0,'worker',101.9,100.5)
 Object.assign(tank,{angle:0,stance:'passive',braced:true})
 for(let y=98;y<103;y++)w.add(1,'reinforced',102.5,y+.5)
 go(w,[u],tank)
 let rounded=false
 for(let i=0;i<10*T&&!u.fired;i++){
  w.step()
  if(u.y<98||u.y>=103)rounded=true
  else assert(u.x<102||u.x>=103,'worker crossed the wall')
  if(!rounded)assert.equal(tank.hp,tank.max,'hit the tank through the wall')
 }
 assert(rounded&&u.fired&&tank.hp<tank.max,'never reached the far side of the wall')
}
{
 // Both centers are within hand-tool range across the shared corner of
 // two blockers. The diagonal must stay closed in both directions.
 const w=arena(),u=w.add(0,'worker',101.875,99.875),foe=w.add(1,'worker',102.125,100.125)
 w.add(1,'reinforced',102.5,99.5)
 w.add(1,'reinforced',101.5,100.5)
 assert(w.gap(u,foe)<u.radius+foe.radius)
 w.fire(u,foe);w.fire(foe,u)
 assert.equal(u.hp,u.max,'hit through the corner from above')
 assert.equal(foe.hp,foe.max,'hit through the corner from below')
 foe.stance='passive'
 go(w,[u],foe)
 for(let i=0;i<10*T&&!u.fired;i++)w.step()
 assert(u.fired&&foe.hp<foe.max,'did not reach the worker around the corner')
}
{
 // Stand ground still permits self-defense in reach while gathering.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),tree=w.node(103,100,1)
 go(w,[u],tree);run(w,30)
 const foe=w.add(1,'rifle',101.5,102.5)
 foe.stance='passive'
 command(w,[u],{kind:'up',what:'stand'})
 const {x,y,busy}=u
 u.attacker=foe.id;u.hit=w.tick
 run(w,8)
 assert.deepEqual([u.x,u.y],[x,y],'left work to chase an attacker on stand ground')
 assert(u.busy>busy&&foe.hp===foe.max)
 foe.x=x-.51;foe.y=y
 w.step()
 assert(foe.hp<foe.max,'ignored a contact attack on stand ground')
 foe.x=101.5;foe.y=102.5
 w.step()
 assert(!u.defending&&unitAction(u)===2,'did not resume gathering when the attacker withdrew')
}
console.log('Pass: workers attack on order, hit back when attacked, never pick fights, and are weak')

// --- Scout dogs -----------------------------------------------------------
{
 const d=types.dog
 assert(d&&types.townCenter.train.includes('dog')&&!types.camp.train.includes('dog')&&!d.damage&&d.speed>types.scout.speed&&d.vision>=types.rifle.vision)
 assert(d.woods&&d.cost.reduce((a,b)=>a+b,0)<types.scout.cost.reduce((a,b)=>a+b,0)/types.scout.squad)
 // A solid band of forest: a rifleman cannot cross, a dog runs straight through.
 const w=arena()
 for(let y=1;y<N-1;y++)for(let x=104;x<108;x++)w.node(x,y,1)
 w.layoutChanged()
 const dog=w.add(0,'dog',100.5,100.5),rifle=w.add(0,'rifle',100.5,102.5)
 const tree=w.ids[w.block[cell(105,100)]]
 assert(w.walkable(dog,cell(105,100))&&!w.walkable(rifle,cell(105,100)))
 go(w,[dog],{x:112.5,y:100.5});go(w,[rifle],{x:112.5,y:102.5})
 run(w,60)
 assert(dog.x>110,'dog crossed the forest')
 assert(rifle.x<104,'rifleman stopped at the trees')
 assert(tree.hp>0&&tree.stock===tree.initialStock,'running through does not cut trees')
 // No fighting, even when attacked or ordered to.
 const foe=w.add(1,'rifle',113.5,100.5);foe.stance='passive'
 dog.attacker=foe.id;dog.hit=w.tick
 go(w,[dog],foe);run(w,40)
 assert(foe.hp===foe.max&&dog.job!=='attack')
 // Trained at the town center.
 const camp=w.add(0,'townCenter',90,90)
 w.recount()
 w.command(0,{kind:'train',what:'dog',ids:[camp.id],x:0,y:0})
 run(w,types.dog.time*10+5)
 assert(w.owned.some(o=>o.k==='dog'&&o.home===camp.id),'the town center trains dogs')
}
console.log('Pass: scout dogs train at the town center, outrun scouts, cross forest and never fight')

// The tank's physical pass opens a trail. Previewing a route, revving in
// place, or sending a dog through the same tiles must not touch the trees.
{
 const w=arena(),tank=w.add(0,'tank',99.5,100.5),scout=w.add(0,'dog',98.5,104.5)
 const light=w.add(0,'lightTank',96.5,100.5),worker=w.add(0,'worker',95.5,103.5)
 const belt=[]
 for(let y=0;y<N;y++)for(let x=104;x<108;x++)belt.push(w.node(x,y,1))
 const tree=w.ids[w.block[cell(105,100)]],stock=tree.stock
 const memory=[{tile:cell(tree.x,tree.y),id:tree.id,stage:0}],vis=new Uint8Array(N*N)
 const end={x:114.5,y:100.5},connected=u=>{
  const labels=regions(w,u,N,false).labels
  return labels[cell(99,100)]===labels[cell(end.x,end.y)]
 }
 assert(!connected(light)&&!connected(worker)&&connected(scout)&&connected(tank))
 go(w,[scout],{x:end.x,y:104.5})
 go(w,[light],end)
 run(w,55)
 assert(scout.x>110&&light.x<104&&belt.every(o=>!nodeStage(o)))
 go(w,[light],{x:91.5,y:99.5})
 run(w,45)
 assert(w.route(tank,end,.47).length)
 go(w,[tank],end)
 assert(belt.every(o=>!nodeStage(o)))
 run(w,16)
 const saved=decode(encode(w))
 // Slower forest traversal still opens the exact same trail and finishes.
 for(const match of [w,saved])run(match,145)
 assert(tank.x>112&&connected(worker)&&connected(light))
 assert.deepEqual(belt.filter(nodeStage).map(o=>o.id),belt.filter(o=>o.y===100.5).map(o=>o.id))
 assert.deepEqual(belt.map(o=>nodeStage(saved.ids[o.id])),belt.map(nodeStage))
 assert.equal(tree.stock,stock)
 assert.equal(w.block[cell(tree.x,tree.y)],tree.id)
 assert.equal(observeResources(w,memory,vis).drain.length,0,'hidden cuts must not reveal a tank')
 vis[memory[0].tile]=255
 assert.deepEqual(observeResources(w,memory,vis).drain,[[tree.id,1]])
 assert.deepEqual(observeResources(w,memory,vis).drain,[])
 assert.equal(nodeStage(decode(encode(w)).ids[tree.id]),1)
 go(w,[light],{x:111.5,y:100.5});run(w,130)
 assert(light.x>109,'light tank can follow through the gap')
 // Workers can start a job even when already standing on the logs.
 w.add(0,'lumber',101,103)
 worker.x=tree.x;worker.y=tree.y
 go(w,[worker],tree)
 const p=w.players[0],before=p.stock[1]
 run(w,workTicks(p,1)+80)
 assert.equal(p.stock[1],before+capacity(p))
 assert.equal(tree.stock,stock-capacity(p))
 assert.equal(nodeStage(tree),1)
}
{
 const w=arena(),tree=w.node(104,100,1),tile=cell(104,100)
 const ore=w.node(106,100,2),bush=w.node(107,100,0)
 const wall=w.add(1,'reinforced',108.5,100.5)
 for(const k of ['lightTank','humvee','lav','apc','destroyer','arty','aa','rifle','worker'])
  assert(!w.walkable({k,i:0},tile),k+' cannot enter standing forest')
 for(const [index,k] of ['tank','heavyTank','flameTank','superTank','superArty'].entries()){
  const u={k,i:1}
  assert(w.walkable(u,tile))
  for(const o of [ore,bush,wall])assert(!w.walkable(u,cell(o.x,o.y)))
  const v=w.add(1,k,99.5,110.5+3*index)
  v.stance='passive'
  const trunk=w.node(104,Math.floor(v.y),1)
  go(w,[v],{x:110.5,y:v.y});run(w,180)
  assert(v.x>109&&nodeStage(trunk)===1&&trunk.stock===trunk.initialStock,k)
 }
 const u=w.add(0,'worker',103.5,100.5)
 w.add(0,'lumber',100,100)
 go(w,[u],tree)
 const layout=w.layout
 run(w,workTicks(w.players[0],1)+5)
 assert(w.layout>layout&&w.walkable(u,tile),'a worker cut also opens the tile')
 assert.equal(nodeStage(tree),1)
}
console.log('Pass: heavy hulls fell trees, lighter units follow, fog hides cuts and crews recover timber')

// The preferred geometric route for existing tree crushers is still the
// direct one, never a new route around woods to avoid the slower pace.
// Every eligible kind uses 40% of its own ordinary speed while felling,
// resumes normal speed outside the wood, and does not slow a later hull
// over the same cleared path or penalize a merely adjacent stand of trees.
{
 const w=arena(),trials=[],endX=122.5
 for(const [i,k] of Object.keys(types).filter(k=>types[k].fellsTrees).entries()){
  const row=72+10*i
  const tank=w.add(0,k,99.5,row+.5),open=w.add(0,k,99.5,row+3.5)
  tank.stance=open.stance='passive';tank.angle=open.angle=0
  const trunks=[],side=[]
  for(let x=104;x<110;x++){
   trunks.push(w.node(x,row,1))
   // Standing forest immediately next to the planned path is not a
   // blanket terrain debuff: only trees touching the hull slow it.
   side.push(w.node(x,row+1,1))
  }
  const goal={x:endX,y:tank.y},route=w.route(tank,goal,.47)
  assert(route.length&&route.every(j=>Math.floor(j/N)===row),k+' must plan directly through the forest')
  assert(trunks.every(o=>route.includes(cell(o.x,o.y)))&&trunks.every(o=>!nodeStage(o)),k+' preview must not fell trees')
  go(w,[tank],goal);go(w,[open],{x:endX,y:open.y})
  trials.push({k,tank,open,trunks,side,row,speed:spec(w.players[0],k).speed/T,inside:[],outside:[],unobstructed:[]})
 }
 let saved=null,mirrorTick=0
 for(let i=0;i<450;i++){
  const before=trials.map(({tank,open})=>[tank.x,open.x])
  w.step()
  for(const [j,t] of trials.entries()){
   const [x,o]=before[j],delta=t.tank.x-x,ordinary=t.open.x-o
   assert(Math.abs(t.tank.y-t.row-.5)<.001,t.k+' wandered around the forest')
   if(x>=104.8&&x<=109.2)t.inside.push(delta/t.speed)
   if(x>=100.5&&x<=102||x>=112&&x<=119)t.outside.push(delta/t.speed)
   if(o>=104&&o<=109)t.unobstructed.push(ordinary/t.speed)
  }
  if(!saved&&trials[0].tank.crushedTrees?.length&&trials[0].tank.x>=105){
   saved=decode(encode(w));mirrorTick=w.tick
  }else if(saved){
   saved.step()
  }
  if(trials.every(({tank,open})=>tank.job==='idle'&&open.job==='idle'))break
 }
 assert(saved&&mirrorTick>0&&saved.tick===w.tick,'save while a hull was plowing through a tree')
 const verify=(samples,expected,label,min=4)=>{
  assert(samples.length>=min,label+' missing movement samples')
  for(const ratio of samples)assert(Math.abs(ratio-expected)<.005,label+' ratio '+ratio)
 }
 for(const t of trials){
  assert(t.tank.x>endX-1&&t.open.x>endX-1,t.k+' never reached the far side')
  verify(t.inside,.4,t.k+' plowing')
  verify(t.outside,1,t.k+' clear path')
  verify(t.unobstructed,1,t.k+' ordinary pace')
  assert(t.trunks.every(tree=>nodeStage(tree)===1&&tree.stock===tree.initialStock),t.k+' trail and remaining timber')
  assert(t.side.every(tree=>!nodeStage(tree)),t.k+' must not fell adjacent trunks')
  const twin=saved.ids[t.tank.id]
  assert.deepEqual([twin.x,twin.y,twin.job,twin.walk,twin.crushedTrees],[t.tank.x,t.tank.y,t.tank.job,t.tank.walk,t.tank.crushedTrees],t.k+' deterministic movement after mid-tree reload')
  for(const tree of [...t.trunks,...t.side])assert.equal(nodeStage(saved.ids[tree.id]),nodeStage(tree))
  // Put a following hull along the original cleared trail. Its neighbor
  // remains standing, but it neither fells it nor loses pace.
  const follower=w.add(0,t.k,101.5,t.row+.5)
  follower.stance='passive';follower.angle=0;t.follower=follower
  go(w,[follower],{x:119.5,y:follower.y})
 }
 const samples=trials.map(()=>[])
 for(let i=0;i<220;i++){
  const before=trials.map(({follower})=>follower.x)
  w.step()
  for(const [j,t] of trials.entries())if(before[j]>=104&&before[j]<=109)samples[j].push((t.follower.x-before[j])/t.speed)
 }
 for(const [j,t] of trials.entries()){
  verify(samples[j],1,t.k+' cleared trail alongside intact trees')
  assert(t.side.every(tree=>!nodeStage(tree)),t.k+' follower must leave adjacent trees intact')
 }
 console.log('Pass: '+trials.length+' tree-crushing kinds take direct routes, 40% pace through stems, full pace before/after and across cleared trail; save while felling stays identical')
}
