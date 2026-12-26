import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {report,echoes,SHALLOW} from '../engine/naval.mjs'
const deepAt=(w,u)=>w.terrain[cell(u.x,u.y)]<=-SHALLOW

for(const k of ['sub','missileSub']){
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:91})
 const boat=w.add(0,k,8,85),ship=w.add(1,'boat',8,88)
 for(const u of [boat,ship])u.stance='passive'
 const order=what=>w.command(0,{ids:[boat.id],kind:'up',what})
 const run=n=>{while(n--)w.step()}
 w.recount()
 assert(w.can(ship,boat))
 order('dive')
 assert.equal(boat.depth,'submerged')
 assert(!report(w,boat,1).track)
 assert(report(w,boat,0).track)
 assert(!w.can(ship,boat))
 const radar=w.add(1,'radar',20,85)
 w.recount()
 assert(report(w,boat,1).track)
 assert(!w.can(ship,boat))
 radar.hp=0
 const escort=w.add(1,'frigate',8,97)
 escort.stance='passive';w.recount()
 assert(report(w,boat,1).track)
 assert(w.can(escort,boat))
 escort.hp=0
 run(300)
 assert.equal(boat.depth,'surface')
 assert.equal(boat.charge,150)
 w.fire(boat,ship)
 assert.equal(ship.hp,ship.max)
 assert(w.can(ship,boat))
 run(150);w.fire(boat,ship)
 assert.equal(boat.depth,'submerged')
 assert.equal(ship.hp,ship.max,'the round is still in flight')
 const hit=w.hits.find(h=>h.u===boat),flight=hit.due-w.tick
 run(flight-1)
 assert.equal(ship.hp,ship.max)
 assert(!w.fx.some(f=>f.k===k&&f.impact))
 w.step()
 assert(ship.hp<ship.max)
 const blasts=w.fx.filter(f=>f.k===k&&f.impact)
 if(k==='missileSub')assert.deepEqual(blasts,[{k,t:w.tick,x:ship.x,y:ship.y,impact:true}])
 else assert.equal(blasts.length,0)
 run(20-flight)
 assert(report(w,boat,1).track)
 assert.equal(echoes(w,0,new Set()).length,0)
 assert.equal(echoes(w,1,new Set([boat.id])).length,0)
 boat.x=11
 assert.equal(echoes(w,1,new Set())[0][0],8)
 run(32)
 assert.equal(boat.depth,'surface')
 run(1168)
 order('dive')
 assert(!report(w,boat,1).track)
 assert.equal(echoes(w,1,new Set()).length,0)
 order('surface')
 assert.equal(boat.depth,'surface')
}
for(let map=0;map<3;map++){
 const w=new World({players:[{civ:1},{civ:0}],seed:24129,map,city:true})
 const subs=w.army.filter(u=>u.k==='sub'||u.k==='missileSub')
 assert.equal(subs.length,2)
 for(const u of subs)assert(w.terrain[cell(u.x,u.y)]<-3.3)
}
// Dive is refused, with a reason, in shallow water near the shore, while
// recharging and when already under. A boat that drifts into the shallows
// surfaces, and fires from the surface there.
{
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:91})
 const boat=w.add(0,'sub',8.5,85.5),ship=w.add(1,'boat',8.5,88.5)
 for(const u of [boat,ship])u.stance='passive'
 w.recount()
 const order=what=>w.command(0,{ids:[boat.id],kind:'up',what})
 const j=cell(boat.x,boat.y),depth=w.terrain[j]
 assert(depth<-2.5)
 assert.equal(report(w,boat,0).dive,'')
 assert.equal(report(w,boat,1).dive,undefined)
 w.terrain[j]=-1.2
 assert.match(report(w,boat,0).dive,/shallow/)
 order('dive')
 assert.equal(boat.depth,'surface')
 w.fire(boat,ship)
 assert.equal(boat.depth,'surface')
 for(let t=0;t<20;t++)w.step()
 assert(ship.hp<ship.max)
 w.terrain[j]=depth
 order('dive')
 assert.equal(boat.depth,'submerged')
 assert.match(report(w,boat,0).dive,/submerged/)
 w.terrain[j]=-1.2
 w.step()
 assert.equal(boat.depth,'surface')
 w.terrain[j]=depth
 assert.match(report(w,boat,0).dive,/Recharging/)
}
console.log('Pass: dive endurance, recharge, surfaced weapons lock, escort sonar, radar contacts, two-minute last firing positions, shallow water')
// Submarines keep to deep water: they stop at the edge of the shallows on
// any order, while a patrol boat carries on to the beach.
{
 let checked=0
 for(const map of [0,1,2]){
  const w=new World({players:[{civ:0},{civ:1}],map,seed:91})
  const deep=j=>w.terrain[j]<=-SHALLOW
  // A stretch of shore with open deep water about ten tiles out.
  let spot=null
  for(let y=20;y<N-20&&!spot;y++)for(let x=20;x<N-20&&!spot;x++){
   if(w.terrain[cell(x,y)]>-1||w.terrain[cell(x,y)]<-2)continue
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])
    if(Array.from({length:9},(_,i)=>w.terrain[cell(x+a*(i+5),y+b*(i+5))]).every(v=>v<-6))spot={x:x+.5,y:y+.5,a,b}
  }
  if(!spot)continue
  checked++
  for(const k of ['sub','missileSub','boat']){
   const u=w.add(0,k,spot.x+spot.a*11,spot.y+spot.b*11)
   u.stance='passive';w.recount()
   w.command(0,{kind:'go',what:'line',ids:[u.id],x:spot.x*100,y:spot.y*100})
   for(let t=0;t<220;t++){
    w.step()
    if(k!=='boat')assert(deep(cell(u.x,u.y)),k+' entered the shallows')
   }
   const gap=Math.hypot(u.x-spot.x,u.y-spot.y)
   assert(k==='boat'?gap<1:gap>1&&gap<9,k+' '+gap)
   u.hp=0;w.step()
  }
 }
 assert(checked)
 // A shipyard still launches them, past its own shallow berth.
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:91,city:true})
 const yard=w.owned.find(a=>a.i===0&&a.k==='shipyard'),u=w.spawn(yard,'sub')
 assert(u&&deepAt(w,u))
}
console.log('Pass: submarines stay out of the shallows')

// The momentum pass runs after normal steering, including on a stop order.
// A moving ship keeps its way in clear water, but cannot coast through a ship
// holding a channel. Once the channel is clear, coasting works normally.
{
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:91})
 const cargo=w.add(0,'cargo',8.5,85.5),guard=w.add(1,'boat',9.7,85.5)
 cargo.stance='passive';guard.stance='stand';guard.braced=true
 cargo.vx1=.18
 w.recount();w.command(0,{ids:[cargo.id],kind:'stop'});w.step()
 assert(guard.x-cargo.x>=cargo.radius+guard.radius,'momentum penetrated a ship holding position')
 assert.equal(guard.x,9.7)
 guard.hp=0
 cargo.vx1=.18
 w.step()
 assert(cargo.x>8.6,'open water incorrectly stopped coasting')
}
console.log('Pass: ship momentum respects a held channel')
