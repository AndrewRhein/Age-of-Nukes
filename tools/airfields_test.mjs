import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {available,report,recall,runwayPose} from '../engine/airfields.mjs'
const setup=()=>{
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:19,conquest:true})
 const base=w.add(0,'airport',81.5,88.5)
 w.players[0].stock.fill(9000);w.recount()
 return {w,base}
}
const run=(w,n)=>{while(n--)w.step()}
const train=(w,b,k)=>w.command(0,{kind:'train',ids:[b.id],what:k,x:0,y:0})
{
 const {w,base}=setup()
 for(let i=0;i<6;i++)train(w,base,'fighter')
 assert.equal(available(base),0)
 const cash=w.players[0].stock.slice()
 train(w,base,'fighter')
 assert.equal(base.q.length,6);assert.deepEqual(w.players[0].stock,cash)
 w.command(0,{kind:'cancel',ids:[base.id]})
 assert.equal(available(base),1)
 train(w,base,'jet')
 for(const q of base.q)q.left=1
 run(w,1)
 const plane=w.ids[base.strip],x=plane.x
 assert(plane.landed);assert.equal(plane.flight,'takeoff')
 const rifle=w.add(1,'rocket',66,92)
 rifle.stance='passive'
 assert(w.can(rifle,plane))
 run(w,7)
 assert(plane.x>x&&plane.landed)
 assert.equal(base.q.length,5)
 assert.equal(base.q[0].left,0)
 run(w,25)
 assert(!plane.landed)
 assert(!w.can(rifle,plane))
 assert(base.q.length<5)
 run(w,150)
 assert.equal(base.q.length,0)
 assert.equal(report(w,base).planes.length,6)
 plane.hp=0;run(w,1)
 assert.equal(available(base),1)
}
{
 const {w,base}=setup()
 const bomber=w.spawn(base,'bomber')
 w.recount();run(w,32)
 assert.equal(bomber.bombs,3)
 const targets=[0,1,2].map(n=>w.add(1,'home',90+n,88))
 w.recount()
 targets.forEach((t,i)=>w.command(0,{kind:'go',ids:[bomber.id],what:'line',target:t.id,x:t.x*100,y:t.y*100,queue:i!==0}))
 const phases=new Set(),shots=[]
 let hidden=false
 for(let n=0;n<230;n++){
  w.step()
  phases.add(bomber.flight)
  if(bomber.fired===w.tick)shots.push(w.fx.find(f=>f.from===bomber.id&&f.t===w.tick).tx)
  if(bomber.inside){
   hidden=true
   assert(!w.active.includes(bomber))
   assert.equal(bomber.inside,base.id)
   assert.equal(w.players[0].used,34)
  }
  if(hidden&&!bomber.inside&&bomber.flight==='airborne')break
 }
 assert.deepEqual(shots,[90,91,92])
 assert(hidden&&phases.has('approach')&&phases.has('landing')&&phases.has('takeoff'))
 assert.equal(bomber.bombs,3)
 assert.equal(bomber.fuel,480)
}
{
 const {w,base}=setup()
 const a=w.spawn(base,'fighter')
 w.recount();run(w,30)
 const alt=w.add(0,'airport',104.5,87.5)
 w.recount()
 a.x=105;a.y=86
 recall(w,a)
 assert.equal(a.home,alt.id)
 alt.hp=0;run(w,1)
 assert.equal(a.home,base.id)
 assert(a.hp>0)
 run(w,90)
 assert.equal(a.inside,base.id)
 base.hp=0;run(w,1)
 assert(!w.ids[a.id])
}
{
 const {w,base}=setup()
 const a=w.spawn(base,'jet')
 w.recount();run(w,32)
 base.hp=0;a.fuel=3;run(w,4)
 assert(!w.ids[a.id])
}
console.log('Pass: aircraft reservations, serialized runway, vulnerability, three targeted drops, hangar service, diversion and fuel exhaustion')

// Pose samples are visual only. A queueing aircraft must stay high with
// another aircraft on the strip, then descend on the cleared approach.
{
 const {w,base}=setup()
 const jet=w.add(0,'jet',base.x+9,base.y)
 jet.home=base.id;jet.flight='approach'
 assert.equal(runwayPose(w,jet),.5)
 base.strip=w.add(0,'fighter',base.x,base.y).id
 assert.equal(runwayPose(w,jet),0)
 base.strip=0;jet.x=base.x+5
 assert.equal(runwayPose(w,jet),1)
 assert.equal(jet.flight,'approach')
 jet.flight='landing';jet.landed=true
 assert.equal(runwayPose(w,jet),0)
 jet.flight='takeoff';jet.x=base.x+4
 assert(runwayPose(w,jet)<-.5)
 jet.flight='airborne';jet.landed=false
 assert.equal(runwayPose(w,jet),0)
 base.hp=0;jet.flight='approach'
 assert.equal(runwayPose(w,jet),0)
}
console.log('Pass: runway rotation, approach, occupied strip and diversion pose')
