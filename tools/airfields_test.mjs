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
const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const dispatch=(w,b,a,i=0)=>w.command(i,{kind:'up',ids:[b.id],what:'dispatch',target:a.id})
const launch=(w,b,k)=>{
 const a=w.spawn(b,k)
 dispatch(w,b,a)
 return a
}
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
 run(w,60)
 const planes=report(w,base).planes
 assert.equal(planes.length,6);assert.equal(base.q.length,0)
 assert.equal(available(base),0);assert.equal(w.spawn(base,'jet'),null)
 assert.equal(report(w,base).strip,'clear')
 for(const [k,phase,wait,fuel,id] of planes){
  const a=w.ids[id]
  assert.equal(a.k,k);assert.equal(phase,'ready');assert.equal(fuel,960)
  assert.equal(a.inside,base.id);assert(!w.active.includes(a))
 }
 const used=w.players[0].used,plane=w.ids[planes[2][4]],next=w.ids[planes[5][4]]
 const wrong=w.add(0,'airport',110,90)
 dispatch(w,wrong,plane);dispatch(w,base,plane,1)
 w.command(0,{kind:'go',ids:[plane.id],x:12000,y:9000})
 assert.equal(plane.flight,'ready');assert.equal(plane.job,'idle')
 dispatch(w,base,plane);dispatch(w,base,plane);dispatch(w,base,next)
 w.step()
 const x=plane.x
 assert(plane.landed);assert.equal(plane.flight,'takeoff')
 assert.equal(next.flight,'queued');assert(!w.active.includes(next))
 assert.equal(w.players[0].used,used)
 const rifle=w.add(1,'rocket',66,92)
 rifle.stance='passive'
 assert(w.can(rifle,plane))
 run(w,7)
 assert(plane.x>x&&plane.landed)
 run(w,25)
 assert(!plane.landed)
 assert(!w.can(rifle,plane))
 assert.equal(next.flight,'takeoff')
 assert.equal(report(w,base).planes.filter(a=>a[1]==='ready').length,4)
 plane.hp=0;run(w,1)
 assert.equal(available(base),1)
}
{
 const {w,base}=setup()
 const bomber=launch(w,base,'bomber')
 w.recount();run(w,32)
 assert.equal(bomber.bombs,3)
 const targets=[0,1,2].map(n=>w.add(1,'home',90+n,88))
 w.recount()
 targets.forEach((t,i)=>w.command(0,{kind:'go',ids:[bomber.id],what:'line',target:t.id,x:t.x*100,y:t.y*100,queue:i!==0}))
 const phases=new Set(),shots=[]
 let serviceTicks=0
 for(let n=0;n<420;n++){
  const {x,y,angle,flight}=bomber
  w.step()
  if(flight==='airborne'&&bomber.flight==='airborne'){
   assert(bomber.move&&Math.hypot(bomber.x-x,bomber.y-y)>.12)
   assert(turned(bomber.angle,angle)<=.121)
  }
  phases.add(bomber.flight)
  if(bomber.fired===w.tick)shots.push(w.fx.find(f=>f.from===bomber.id&&f.t===w.tick).tx)
  if(bomber.inside){
   serviceTicks++
   dispatch(w,base,bomber)
   assert.equal(bomber.flight,'servicing')
   assert(!w.active.includes(bomber))
   assert.equal(bomber.inside,base.id)
   assert.equal(w.players[0].used,31) // Conquest start 29 plus the 2-population bomber
  }
  if(serviceTicks&&!bomber.inside&&bomber.flight==='airborne')break
 }
 assert.deepEqual(shots,[90,91,92])
 assert.equal(serviceTicks,50)
 assert(phases.has('approach')&&phases.has('landing')&&phases.has('takeoff'))
 assert.equal(bomber.bombs,3)
 assert.equal(bomber.fuel,960)
}
{
 const {w,base}=setup()
 const a=launch(w,base,'fighter')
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
 const a=launch(w,base,'jet')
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

// Unassigned aircraft spread out. Player orders must override the orbit.
{
 const {w,base}=setup()
 const group=[]
 for(let i=0;i<6;i++){
  group.push(launch(w,base,i%2?'jet':'fighter'))
  w.recount();run(w,25)
 }
 run(w,65)
 for(const a of group){
  assert(a.move&&!a.landed)
  const r=Math.hypot(a.x-base.x,a.y-base.y)
  assert(r>4.5&&r<15,a.k+' '+r)
  for(const b of group)if(a!==b)assert(Math.hypot(a.x-b.x,a.y-b.y)>.9,a.k)
 }
 const [stop,move]=group
 const position=[stop.x,stop.y]
 w.command(0,{kind:'stop',ids:[stop.id]})
 w.command(0,{kind:'go',ids:[move.id],x:9400,y:9500,what:'line'})
 let closest=Infinity
 for(let j=0;j<65;j++){
  w.step()
  assert(stop.move&&Math.hypot(stop.x-position[0],stop.y-position[1])<7.6)
  closest=Math.min(closest,Math.hypot(move.x-94,move.y-95))
 }
 assert(closest<1.25&&move.move&&move.job==='idle')
}

// A whole wing can return on the same tick. Prioritize the aircraft with
// least fuel, keep its slot and hold serviced aircraft until arrivals clear.
{
 const {w,base}=setup()
 const group=Array.from({length:6},(_,i)=>{
  const u=w.add(0,'bomber',90.5,88.5+i*.5)
  u.home=base.id;u.fuel=420-i
  return u
 })
 base.berths=new Set(group.map(a=>a.id))
 w.recount()
 for(const u of group)recall(w,u)
 w.step()
 assert.equal(base.final,group[5].id)
 assert.equal(report(w,base).strip,'final')
 group[4].fuel-=10
 w.step()
 assert.equal(base.final,group[5].id)
 const arrived=new Set()
 for(let tick=0;tick<400;tick++){
  w.step()
  assert(group.every(a=>a.hp>0))
  assert(group.filter(a=>a.landed&&!a.inside).length<=1)
  for(const a of group){
   if(a.flight==='holding')assert(a.move&&runwayPose(w,a)===0)
   if(a.flight==='landing')arrived.add(a.id)
   if(a.flight==='takeoff')assert.equal(arrived.size,6)
  }
 }
 assert.equal(arrived.size,6)
 run(w,180)
 assert(group.every(a=>a.flight==='airborne'&&a.hp>0))
}
// A destroyed aircraft releases its approach. A rally order survives taxi.
{
 const {w,base}=setup()
 const a=launch(w,base,'fighter')
 w.recount();run(w,30)
 a.x=90;a.y=89
 recall(w,a);w.step()
 assert.equal(base.final,a.id)
 const b=launch(w,base,'jet')
 w.command(0,{kind:'stop',ids:[a.id]})
 w.command(0,{kind:'go',ids:[a.id],what:'line',x:6000,y:6000})
 w.recount();w.step()
 assert.equal(a.job,'fuel');assert.equal(b.flight,'queued')
 base.rally={x:96,y:89}
 a.hp=0;run(w,2)
 assert.equal(report(w,base).strip,'takeoff')
 assert.equal(b.dest.x,96)
 run(w,60)
 assert.equal(b.job,'idle')
 assert(Math.hypot(b.x-96,b.y-89)<7.2&&b.move)
}
console.log('Pass: base circuits, rally and manual overrides, six simultaneous returns, fuel priority and approach release')

// Stop, stand ground and an about-face never park a fixed wing in midair.
// A helicopter or drone at the same post can still hover.
{
 const {w,base}=setup()
 const planes=['fighter','jet','cas','bomber','airlift','awacs'].map(k=>w.add(0,k,91,88))
 const hover=['apache','lift','drone','strikeDrone'].map(k=>w.add(0,k,91,88))
 w.recount()
 const ids=planes.concat(hover).map(v=>v.id)
 w.command(0,{kind:'stop',ids})
 w.command(0,{kind:'up',what:'stand',ids})
 for(let tick=0;tick<110;tick++){
  if(tick===40)for(const a of planes){
   w.order(a,a.x-9*Math.cos(a.angle),a.y-9*Math.sin(a.angle))
  }
  const prior=planes.map(a=>[a.x,a.y,a.angle])
  w.step()
  for(const [j,a] of planes.entries()){
   const [x,y,angle]=prior[j]
   assert.equal(a.home,base.id)
   assert(a.move&&Math.hypot(a.x-x,a.y-y)>.12,a.k)
   assert(turned(a.angle,angle)<=.241,a.k)
  }
  assert(hover.every(a=>!a.move&&a.x===91&&a.y===88))
 }
 assert(planes.every(a=>a.job==='idle'))
}
{
 const {w}=setup()
 const a=w.add(0,'jet',4,4)
 a.angle=Math.PI/4
 w.recount()
 w.order(a,1,1)
 for(let tick=0;tick<120;tick++){
  const {x,y}=a
  w.step()
  assert(a.x>=0&&a.y>=0&&Math.hypot(a.x-x,a.y-y)>.12)
 }
 assert.equal(a.job,'idle')
}
{
 const {w,base}=setup()
 w.players[0].bot=true
 const a=w.spawn(base,'jet')
 assert.equal(a.flight,'queued')
 w.recount();w.step()
 assert.equal(a.flight,'takeoff')
}
{
 const {w,base}=setup()
 const a=w.spawn(base,'jet')
 w.recount();base.hp=0;w.step()
 assert(!w.ids[a.id])
}
console.log('Pass: moving turns, corner waypoints, rotor and drone hover, bot launch and hangar loss')

// Attack jets strafe along the nose, stop firing as they pass over the
// target, extend and come back. They never fire sideways or hover.
{
 const {w,base}=setup()
 const jet=w.add(0,'cas',70,70)
 jet.home=base.id;jet.angle=0
 const tank=w.add(1,'tank',84,74)
 tank.stance='passive';tank.hp=tank.max=1e6
 w.recount()
 w.command(0,{kind:'go',ids:[jet.id],target:tank.id,x:tank.x*100,y:tank.y*100})
 let shots=0,extended=0,closest=Infinity
 for(let tick=0;tick<260;tick++){
  const {x,y}=jet
  w.step()
  assert(jet.move&&Math.hypot(jet.x-x,jet.y-y)>.3)
  const gap=Math.hypot(tank.x-jet.x,tank.y-jet.y)
  closest=Math.min(closest,gap)
  if(jet.fired===w.tick){
   shots++
   const off=Math.atan2(tank.y-jet.y,tank.x-jet.x)-jet.angle
   assert(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<.33)
  }
  if(jet.extend>0)extended++
 }
 assert(shots>=6&&extended>0)
}
// Fighters engage aircraft only inside a forward cone.
{
 const {w,base}=setup()
 const fighter=w.add(0,'fighter',60,60)
 fighter.home=base.id;fighter.angle=Math.PI
 const drone=w.add(1,'strikeDrone',66,60)
 drone.stance='passive';drone.hp=drone.max=1e6
 w.recount()
 w.command(0,{kind:'go',ids:[fighter.id],target:drone.id,x:drone.x*100,y:drone.y*100})
 let shots=0
 for(let tick=0;tick<120;tick++){
  w.step()
  if(fighter.fired===w.tick){
   shots++
   const off=Math.atan2(drone.y-fighter.y,drone.x-fighter.x)-fighter.angle
   assert(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<.51)
  }
 }
 assert(shots>=3)
}
// Bombers can attack a point on the ground. Bombs are released just short
// of the aim point and hit it when they land, almost a second later.
{
 const {w,base}=setup()
 const bomber=w.add(0,'bomber',70,80)
 bomber.home=base.id;bomber.angle=0;bomber.bombs=3
 const target=w.add(1,'home',90,88)
 w.recount()
 const hp=target.hp
 w.command(0,{kind:'go',ids:[bomber.id],what:'line bombard',x:9000,y:8800})
 assert.equal(bomber.job,'bombard')
 let release=0
 for(let tick=0;tick<200&&!release;tick++){
  w.step()
  if(bomber.fired===w.tick)release=w.tick
 }
 assert(release)
 const along=(90-bomber.x)*Math.cos(bomber.angle)+(88-bomber.y)*Math.sin(bomber.angle)
 assert(along>-.4&&along<1.4)
 assert.equal(target.hp,hp)
 assert.equal(bomber.bombs,2)
 run(w,8)
 assert(target.hp<hp)
}
console.log('Pass: strafing passes, forward-cone air combat, ground bombing and falling bombs')
