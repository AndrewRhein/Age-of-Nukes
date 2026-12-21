import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {report,echoes} from '../engine/naval.mjs'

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
 assert(ship.hp<ship.max)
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
console.log('Pass: dive endurance, recharge, surfaced weapons lock, escort sonar, radar contacts, two-minute last firing positions')
