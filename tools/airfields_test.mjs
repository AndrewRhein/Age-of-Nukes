import assert from 'node:assert/strict'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {World} from '../engine/sim.mjs'
import {types} from '../engine/roster.mjs'
import {available,report,recall,runwayPose,DOOR,doors,space,STICK} from '../engine/airfields.mjs'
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
 const jet=w.spawn(base,'jet')
 jet.hp=41.25
 assert.deepEqual(report(w,base).planes[0].slice(4),[jet.id,42,jet.max])
 dispatch(w,base,jet)
 assert.deepEqual(report(w,base).planes[0].slice(4),[0,42,jet.max])
 assert.equal(jet.hp,41.25,'roster rounding must not heal the plane')
}
{
 const {w,base}=setup()
 w.players[0].cap=200
 for(let i=0;i<12;i++)train(w,base,'fighter')
 assert.equal(available(base),0)
 const cash=w.players[0].stock.slice()
 train(w,base,'fighter')
 assert.equal(base.q.length,12);assert.deepEqual(w.players[0].stock,cash)
 w.command(0,{kind:'cancel',ids:[base.id]})
 assert.equal(available(base),1)
 train(w,base,'jet')
 for(const q of base.q)q.left=1
 run(w,60)
 const planes=report(w,base).planes
 assert.equal(planes.length,12);assert.equal(base.q.length,0)
 assert.equal(available(base),0);assert.equal(w.spawn(base,'jet'),null)
 assert.equal(report(w,base).strip,'clear')
 for(const [k,phase,wait,fuel,id] of planes){
  const a=w.ids[id]
  assert.equal(a.k,k);assert.equal(phase,'ready');assert.equal(fuel,960)
  assert.equal(a.inside,base.id);assert(!w.active.includes(a))
 }
 const used=w.players[0].used,plane=w.ids[planes[2][4]],next=w.ids[planes[11][4]]
 const wrong=w.add(0,'airport',110,90)
 dispatch(w,wrong,plane);dispatch(w,base,plane,1)
 w.command(0,{kind:'go',ids:[plane.id],x:12000,y:9000})
 assert.equal(plane.flight,'ready');assert.equal(plane.job,'idle')
 dispatch(w,base,plane);dispatch(w,base,plane);dispatch(w,base,next)
 // The hangar doors slide open before the first plane rolls out.
 assert.equal(doors(base),0)
 for(let n=1;n<DOOR;n++){w.step();assert(plane.inside&&doors(base)>0)}
 w.step()
 assert.equal(doors(base),1)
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
 assert.equal(report(w,base).planes.filter(a=>a[1]==='ready').length,10)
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
  for(const f of w.fx)if(f.from===bomber.id&&f.t===w.tick&&f.bomb)shots.push([w.tick,f.tx,f.ty])
  if(bomber.inside){
   serviceTicks++
   dispatch(w,base,bomber)
   assert.equal(bomber.flight,'servicing')
   assert(!w.active.includes(bomber))
   assert.equal(bomber.inside,base.id)
   assert.equal(w.players[0].used,29) // Conquest start 27 plus the 2-population bomber
  }
  if(serviceTicks&&!bomber.inside&&bomber.flight==='airborne')break
 }
 // Three runs, each a stick of six bombs released on successive ticks,
 // walking along the run line and centred on its target.
 const sticks=[]
 for(const shot of shots){
  if(!sticks.length||shot[0]-sticks.at(-1).at(-1)[0]>1)sticks.push([])
  sticks.at(-1).push(shot)
 }
 assert.equal(sticks.length,3)
 sticks.forEach((stick,i)=>{
  assert.equal(stick.length,6)
  const cx=stick.reduce((a,s)=>a+s[1],0)/6,cy=stick.reduce((a,s)=>a+s[2],0)/6
  assert(Math.hypot(cx-90-i,cy-88)<.01,cx+' '+cy)
  for(let j=1;j<6;j++)assert(Math.abs(Math.hypot(stick[j][1]-stick[j-1][1],stick[j][2]-stick[j-1][2])-.55)<.01)
 })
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
 // Air separation spreads the holding stack, so the last arrival may have
 // to go around once behind the plane still rolling out.
 for(let tick=0;tick<520;tick++){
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
 a.hp=0;run(w,DOOR)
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
  // Rotors and drones hover. Sharing one post, they ease apart into their
  // own airspace instead of stacking, and never drift far from it.
  assert(hover.every(a=>!a.move&&Math.hypot(a.x-91,a.y-88)<3.5))
 }
 assert(planes.every(a=>a.job==='idle'))
 for(const a of hover)for(const b of hover)if(a!==b)assert(Math.hypot(a.x-b.x,a.y-b.y)>=.9*(space(a.k)+space(b.k)),a.k+' '+b.k)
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
 w.recount();run(w,DOOR)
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

// Airborne units own their space. A wing sent to one point, or a flight of
// helicopters ordered onto one spot, spreads out instead of stacking.
{
 const {w,base}=setup()
 const wing=['fighter','fighter','jet','jet','cas','bomber','fighter','jet'].map((k,i)=>{
  const a=w.add(0,k,60+i*.05,70)
  a.home=base.id;a.angle=0
  return a
 })
 const rotors=['apache','apache','lift','lift','drone','strikeDrone'].map(k=>w.add(0,k,100,60))
 w.recount()
 w.command(0,{kind:'go',ids:wing.map(a=>a.id),what:'line',x:9000,y:7000})
 w.command(0,{kind:'go',ids:rotors.map(a=>a.id),what:'line',x:11000,y:6000})
 for(const a of rotors){w.order(a,110,60)}
 // Paths may cross for a tick or two, as they would at different heights,
 // but no two aircraft fly stacked: overlaps are brief and never deep.
 const runs=new Map()
 let worst=0,stacked=0
 for(let tick=0;tick<400;tick++){
  w.step()
  if(tick<20)continue
  for(const [n,a] of wing.entries())for(const b of wing.slice(n+1)){
   const r=Math.hypot(a.x-b.x,a.y-b.y)/(space(a.k)+space(b.k)),key=a.id*1e4+b.id
   if(r<.25)stacked++
   runs.set(key,r<.7?(runs.get(key)||0)+1:0)
   worst=Math.max(worst,runs.get(key))
  }
 }
 assert(worst<15&&stacked<=4,'wing overlap '+worst+' '+stacked)
 assert(wing.every(a=>a.move&&!a.landed))
 for(const [n,a] of rotors.entries()){
  assert(Math.hypot(a.x-110,a.y-60)<3.5)
  for(const b of rotors.slice(n+1))assert(Math.hypot(a.x-b.x,a.y-b.y)>=.95*(space(a.k)+space(b.k)),a.k+' '+b.k)
 }
}
// Helicopters never need fuel. Fixed wings still burn it and go home.
{
 const {w,base}=setup()
 const heli=w.add(0,'apache',90,70),lift=w.add(0,'lift',92,70),jet=w.add(0,'jet',95,70)
 jet.home=base.id
 w.recount()
 const fuel=jet.fuel
 for(let leg=0;leg<12;leg++){
  const x=leg%2?60:120
  w.order(heli,x,70);w.order(lift,x,74)
  run(w,250)
  for(const a of [heli,lift]){assert.notEqual(a.job,'fuel');assert(!a.landed)}
 }
 assert(Math.hypot(heli.x-60,heli.y-70)<1&&Math.hypot(lift.x-60,lift.y-74)<1)
 assert(jet.fuel<fuel||jet.inside||jet.job==='fuel')
 assert(/Twelve aircraft berths/.test(types.airport.desc))
}
// Strike fighters bomb surface targets with a stick of three bombs per pass.
{
 const {w,base}=setup()
 const jet=w.add(0,'jet',70,88)
 jet.home=base.id;jet.angle=0
 const depot=w.add(1,'home',90,88)
 depot.hp=depot.max=1e6
 w.recount()
 w.command(0,{kind:'go',ids:[jet.id],target:depot.id,x:9000,y:8800})
 const shots=[]
 for(let tick=0;tick<200;tick++){
  w.step()
  for(const f of w.fx)if(f.from===jet.id&&f.t===w.tick)shots.push([w.tick,f.bomb,f.tx,f.ty])
 }
 assert(shots.length>=6&&shots.every(s=>s[1]))
 const first=shots.slice(0,3)
 assert.deepEqual(first.map(s=>s[0]-first[0][0]),[0,1,2])
 const cx=first.reduce((a,s)=>a+s[2],0)/3,cy=first.reduce((a,s)=>a+s[3],0)/3
 assert(Math.hypot(cx-90,cy-88)<.01)
 assert(depot.hp<depot.max)
 assert.equal(STICK.jet.n,3);assert.equal(STICK.bomber.n,6)
}
console.log('Pass: air separation for wings and rotors, rotors without fuel, twelve berths and bomb sticks')

// Hangar doors stay shut until a plane is about to roll out or one is
// arriving, and close again once the runway is clear.
{
 const {w,base}=setup()
 const a=launch(w,base,'fighter')
 w.recount()
 const seen=[]
 for(let tick=0;tick<60;tick++){w.step();seen.push([doors(base),a.flight])}
 assert(seen.some(([d,f])=>d===1&&f==='takeoff'))
 assert.equal(doors(base),0)
 assert(!a.landed)
 run(w,10)
 assert.equal(doors(base),0)
 a.x=base.x+12;a.y=base.y;a.angle=Math.PI
 recall(w,a)
 let opened=false
 for(let tick=0;tick<300&&!a.inside;tick++){
  w.step()
  if(a.flight==='landing')assert(doors(base)>0)
  opened||=doors(base)===1
 }
 assert(opened&&a.inside)
 run(w,DOOR)
 assert.equal(doors(base),0)
}
// The airfield's launch buttons: all planes, fighters only, bombers only.
// A plain right-click with the airfield selected sends every plane too.
{
 const {w,base}=setup()
 const kinds=['fighter','jet','bomber','cas','awacs']
 const planes=kinds.map(k=>w.spawn(base,k))
 w.recount()
 const ids=[base.id]
 w.command(0,{kind:'go',ids,what:'line sortieBombers',x:12000,y:7000})
 assert.deepEqual(planes.map(a=>a.flight),['ready','ready','queued','queued','ready'])
 assert.equal(base.rally,undefined)
 w.command(0,{kind:'go',ids,what:'line sortieFighters',x:12000,y:7000})
 assert.deepEqual(planes.map(a=>a.flight),['queued','queued','queued','queued','ready'])
 const out=new Set()
 for(let tick=0;tick<400&&out.size<4;tick++){
  w.step()
  for(const a of planes.slice(0,4))if(!out.has(a.id)&&!a.inside&&!a.landed){
   out.add(a.id)
   assert.equal(a.job,'advance',a.k)
   assert.deepEqual([a.dest.x,a.dest.y],[120,70])
  }
 }
 assert.equal(out.size,4)
 assert(planes[4].inside)
 // Right-click elsewhere: the airborne planes turn at once and the last
 // one in the hangar launches. The click also sets the rally point.
 w.command(0,{kind:'go',ids,what:'line ',x:6000,y:11000})
 assert.equal(base.rally.x,60)
 assert.equal(planes[4].flight,'queued')
 for(const a of planes.slice(0,4)){
  assert.equal(a.job,'advance')
  assert(Math.hypot(a.dest.x-60,a.dest.y-110)<4)
 }
 for(let tick=0;tick<120&&planes[4].inside;tick++)w.step()
 run(w,40)
 assert(Math.hypot(planes[4].dest.x-60,planes[4].dest.y-110)<4)
 // An enemy target makes the sortie an attack on it.
 const tank=w.add(1,'tank',70,100)
 w.recount()
 w.command(0,{kind:'go',ids,what:'line sortie',target:tank.id,x:7000,y:10000})
 assert(planes.filter(a=>a.k!=='awacs'&&a.k!=='fighter').every(a=>a.job==='attack'&&a.target===tank.id))
 // Another player's command never moves these planes.
 w.command(1,{kind:'go',ids,what:'line sortie',x:2000,y:2000})
 assert(planes.every(a=>!a.dest||a.dest.x!==20))
}
console.log('Pass: hangar doors for departures and arrivals, sortie buttons and right-click sorties')
// A turned airfield launches and lands along its own runway. Every plane
// touches down on the outer end, rolls straight in and is serviced again.
for(const turn of [1,2,3]){
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:19,conquest:true})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.layoutChanged()
 const spot=w.snap('airport',100,100,turn)
 const base=w.add(0,'airport',spot.x,spot.y,false,spot)
 const c=[1,0,-1,0][turn],s=[0,1,0,-1][turn]
 const along=u=>(u.x-base.x)*c+(u.y-base.y)*s,across=u=>(u.y-base.y)*c-(u.x-base.x)*s
 w.recount()
 const planes=['fighter','bomber'].map(k=>launch(w,base,k)),seen=new Map(planes.map(u=>[u,new Set()]))
 for(let t=0;t<1500;t++){
  w.step()
  for(const u of planes){
   seen.get(u).add(u.flight)
   if(!u.landed||u.inside)continue
   assert(Math.abs(across(u))<.01,'left the centerline')
   assert(along(u)>-2.8&&along(u)<5.1,'off the strip')
   const facing=Math.cos(u.angle)*c+Math.sin(u.angle)*s
   assert(Math.abs(facing-(u.flight==='takeoff'?1:-1))<1e-6)
  }
  if(t===200)for(const u of planes)recall(w,u)
 }
 for(const [u,phases] of seen)for(const p of ['takeoff','landing','servicing'])assert(phases.has(p),turn+' '+u.k+' '+p)
 assert(planes.every(u=>u.hp>0))
}
console.log('Pass: airfields turned four ways launch, land and service along their own runway')

{
 const {w,base}=setup()
 const fighter=w.spawn(base,'fighter')
 w.recount()
 dispatch(w,base,fighter)
 for(let tick=0;tick<100&&fighter.flight!=='airborne';tick++)w.step()
 assert.equal(fighter.flight,'airborne')
 fighter.hp=1
 recall(w,fighter)
 for(let tick=0;tick<360&&!fighter.inside;tick++){
  w.step()
  assert.equal(fighter.hp,1,'repair started before entering the hangar')
 }
 assert.equal(fighter.inside,base.id)
 run(w,20)
 assert(fighter.hp>1&&fighter.hp<fighter.max)
 for(let tick=0;tick<120&&fighter.inside;tick++)w.step()
 assert.equal(fighter.flight,'takeoff')
 assert.equal(fighter.hp,fighter.max)
}
console.log('Pass: damaged aircraft repair inside the airport during service')

const cancel=(w,base,i=0)=>w.command(i,{kind:'up',what:'cancelLaunch',ids:[base.id]})
{
 const {w,base}=setup()
 const other=w.add(0,'airport',100.5,88.5)
 const a=launch(w,base,'fighter'),b=w.spawn(base,'bomber'),c=launch(w,other,'jet')
 w.command(0,{kind:'go',what:'line sortieBombers',ids:[base.id],x:11500,y:8800})
 w.recount()
 run(w,DOOR-1)
 cancel(w,base,1)
 assert.equal(b.flight,'queued','rival cannot cancel departures')
 cancel(w,base);cancel(w,base)
 assert.equal(a.flight,'ready')
 assert.equal(b.flight,'ready')
 assert(!b.resumeFlight)
 assert.equal(c.flight,'queued')
 run(w,DOOR)
 assert.equal(doors(base),0)
 assert.equal(c.flight,'takeoff')
 b.hp=b.max/4
 run(w,50)
 assert.equal(b.hp,b.max,'parked aircraft should repair too')
 dispatch(w,base,b)
 run(w,DOOR)
 assert.equal(b.flight,'takeoff')
 assert.equal(b.job,'idle','canceled destination must not survive dispatch')
 cancel(w,base)
 run(w,60)
 assert.equal(b.flight,'airborne','never interrupt runway traffic')
 b.hp=1
 recall(w,b)
 for(let n=0;n<360&&!b.inside;n++)w.step()
 assert.equal(b.inside,base.id)
 run(w,12)
 assert(b.hp>1&&b.hp<b.max)
 // A rewind or rejoin during repairs must not restart a canceled flight.
 const rewind=clone(w),back=decode(encode(rewind))
 run(w,65)
 for(const copy of [rewind,back]){
  run(copy,65)
  assert.deepEqual(report(copy,copy.ids[base.id]),report(w,base))
 }
 assert.equal(b.flight,'ready')
 assert.equal(b.hp,b.max)
 assert.equal(b.fuel,960)
 assert.equal(b.bombs,3)
 assert.equal(report(w,base).planes.find(p=>p[0]==='bomber')[4],b.id)
}
{
 const {w,base}=setup()
 const jet=launch(w,base,'jet')
 w.recount()
 run(w,65)
 recall(w,jet)
 for(let n=0;n<360&&!jet.inside;n++)w.step()
 assert.equal(jet.flight,'servicing')
 cancel(w,base)
 w.command(0,{kind:'go',what:'line sortieFighters',ids:[base.id],x:11500,y:8800})
 run(w,50)
 assert.equal(jet.flight,'takeoff','fresh orders override parking after service')
 assert.equal(jet.dest.x,115)
}
console.log('Pass: cancel queued and repeat launches, finish runway rolls, park after repairs and resume on new orders')

// Airfield aircraft only. Helicopters and drone classes retain their own stats.
for(const [k,hp] of Object.entries({fighter:440,jet:436,cas:540,bomber:620,airlift:690,awacs:500,
 heavyBomber:840,kamikaze:260,apache:180,shahed:60}))assert.equal(types[k].hp,hp,k)
for(const k of ['kamikaze','shahed']){
 const {w}=setup()
 const u=w.add(0,k,90,90)
 w.recount()
 for(let tick=0;tick<120;tick++){
  if(tick===40)w.command(0,{kind:'go',ids:[u.id],x:11000,y:9000})
  if(tick===60)w.command(0,{kind:'stop',ids:[u.id]})
  const {x,y,angle}=u
  w.step()
  assert(u.move&&Math.hypot(u.x-x,u.y-y)>.2,k+' hovered on tick '+tick)
  assert(turned(angle,u.angle)<=.201,k+' pivoted in place')
  assert(u.hp>0&&!u.landed&&!u.inside)
 }
}
console.log('Pass: plane durability and continuous one-way flight before, during and after orders')

// A staggered four-plane crossing through the center of one defender’s arc.
// Count kills after projectile travel, before the wing can circle for another pass.
for(const era of [1,2])for(const [k,expected] of Object.entries({sam:2,samSite:2,aa:1,flak:1})){
 const w=new World({players:[{civ:3},{civ:3}],map:0,seed:19,era})
 const gun=w.add(0,k,100,100)
 gun.stance='stand'
 const wing=[0,1,2,3].map(n=>{
  const u=w.add(1,'bomber',72-n*2,96+n*2)
  u.angle=0;u.stance='passive'
  w.order(u,152,u.y,null,false)
  return u
 })
 w.recount()
 run(w,122)
 assert.equal(wing.filter(u=>u.hp<=0).length,expected,k+' versus era '+era)
 assert(wing.every(u=>u.hp<=0||u.x>125),'survivors completed the pass')
}
console.log('Pass: single SAM and AA defenses against bomber flyovers in two eras')
