// Worker crews and scout dogs: one worker per field with the rest waiting,
// weak hand-tool fighting, and dogs that run through forest without fighting.
import assert from 'node:assert/strict'
import {World,types,cell,N} from '../engine/sim.mjs'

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
 u.attacker=foe.id;u.hit=w.tick
 run(w,30)
 assert(foe.hp<foe.max,'gatherer fights back')
 assert(['gather','return'].includes(u.job),'job kept while defending')
 foe.hp=0;run(w,2)
 const stock=w.players[0].stock[1]
 run(w,800)
 assert(w.players[0].stock[1]>stock&&u.task?.r===1,'back to gathering')
}
{
 // A worker hits armor for almost nothing.
 const w=arena(),u=w.add(0,'worker',100.5,100.5),tank=w.add(1,'tank',102,100.5)
 tank.stance='passive'
 go(w,[u],tank);run(w,100)
 assert(tank.max-tank.hp<tank.max*.05)
}
console.log('Pass: workers attack on order, hit back when attacked, never pick fights, and are weak')

// --- Scout dogs -----------------------------------------------------------
{
 const d=types.dog
 assert(d&&types.townCenter.train.includes('dog')&&!types.camp.train.includes('dog')&&!d.damage&&d.speed>types.scout.speed&&d.vision>=types.rifle.vision)
 assert(d.woods&&d.cost.reduce((a,b)=>a+b,0)<types.scout.cost.reduce((a,b)=>a+b,0))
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
