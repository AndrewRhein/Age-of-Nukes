import assert from 'node:assert/strict'
import {arrive} from '../engine/ballistics.mjs'
import {World,N,types} from '../engine/sim.mjs'
import {formations} from '../engine/formations.mjs'

function arena(){
 const w=new World({players:[{civ:0},{civ:1}],map:0,seed:97})
 w.objs=w.players.map(p=>p.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 w.recount()
 return w
}
const run=(w,n)=>{w.recount();for(let i=0;i<n;i++)w.step()}
const focus=(w,a,t)=>w.command(0,{kind:'go',ids:[a.id],what:'line',target:t.id,x:t.x*100,y:t.y*100})
const key=({x,y})=>[+x.toFixed(4),+y.toFixed(4)].join()
for(const what of formations){
 const w=arena()
 const group=Array.from({length:40},(_,i)=>w.add(0,i%4?'rifle':'tank',50+i%8,80+(i/8|0)))
 const invalid=w.add(1,'rifle',95,96)
 for(const queue of [false,true]){
  const c={kind:'go',what,queue,ids:[...group.map(a=>a.id),group[0].id,w.players[0].hq.id,invalid.id],x:queue?14150:10600,y:queue?5115:11570}
  const preview=w.markers(0,c)
  assert.equal(preview.length,40)
  assert.equal(new Set(preview.map(String)).size,40)
  assert(group.every(a=>a.route.length===0&&a.job===(queue?'move':'idle')))
  w.command(0,c)
  assert.deepEqual(preview.map(String).sort(),group.map(a=>key(queue?a.route[0]:a.dest)).sort())
  assert.deepEqual(w.markers(0,{...c,target:invalid.id}),[])
  assert.deepEqual(w.markers(0,{...c,what:'box bombard'}),[])
 }
}
console.log('Pass: live and queued formation markers, ownership, duplicates, ground attack and focus')

// Engage the closer decoy first. Direct damage should interrupt only
// automatic targeting, including when the old target remains in range.
for(const manual of [false,true]){
 const w=arena(),u=w.add(0,'rifle',91,91),decoy=w.add(1,'tank',93,91),shooter=w.add(1,'rifle',95,91)
 decoy.stance=shooter.stance='passive'
 if(manual)focus(w,u,decoy)
 run(w,1)
 assert.equal(decoy.hp,decoy.max,'the shot has not arrived yet')
 run(w,2)
 assert(decoy.hp<decoy.max)
 w.fire(shooter,u)
 run(w,12)
 if(manual){
  assert.equal(u.target,decoy.id)
  assert.equal(shooter.hp,shooter.max)
  decoy.hp=0;run(w,10)
  assert(shooter.hp<shooter.max)
 }else{
  assert.equal(u.foe,shooter.id)
  assert(shooter.hp<shooter.max)
  shooter.x=99
  run(w,7)
  assert(u.x>92,'Pursue the automatic target while it is visible')
 }
}
for(const stance of ['stand','passive']){
 const w=arena(),u=w.add(0,'rifle',90,90),t=w.add(1,'tank',96,90)
 u.stance=stance;t.stance='passive'
 const originalFire=u.fired
 w.fire(t,u)
 const due=w.hits.find(h=>h.target===u).due
 run(w,due-1)
 assert.equal(u.x,90);assert.equal(u.y,90);assert.equal(u.hp,u.max)
 assert(!u.surgeReaction,'No displacement before the confirmed game hit')
 const unchanged=()=>{
  assert.equal(u.stance,stance)
  assert.equal(u.job,'idle')
  assert(!u.target&&!u.foe&&!u.dest&&!u.route.length&&!u.move,'Stand/passive must not pursue or accept an order')
  assert.equal(u.fired,originalFire,'Stand/passive must not voluntarily retaliate against this distant attacker')
  assert.equal(t.hp,t.max)
 }
 // A confirmed game hit may displace an otherwise stationary unit:
 // four authored 0.45-tile steps away from the attacker, then recovery.
 for(let j=1;j<=4;j++){
  w.step()
  assert(Math.abs(u.x-(90-j*.45))<1e-9)
  assert.equal(u.y,90)
  assert(u.hp>0&&u.hp<u.max,'The ordinary game hit is nonlethal in this fixture')
  assert.deepEqual(u.surgeReaction,{start:due,end:due+16,dx:-1,dy:0,steps:4-j,stride:.45})
  unchanged()
 }
 const settled=u.x
 while(w.tick<due+16+12){
  w.step()
  assert.equal(u.x,settled);assert.equal(u.y,90)
  if(w.tick<due+16)assert(u.surgeReaction)
  else assert(!u.surgeReaction,'Recovery must complete at its original tick')
  unchanged()
 }
}
// A direct attack outlives a temporarily illegal shot and resumes
// without allowing an intervening attacker to steal the order.
{
 const w=arena(),u=w.add(0,'tank',90,90),plane=w.add(1,'jet',94,90),r=w.add(1,'rifle',92,91)
 plane.landed=true
 focus(w,u,plane)
 plane.landed=false
 r.stance='passive';w.fire(r,u)
 for(let i=0;i<10;i++){w.tick++;w.stepUnit(u)}
 assert.equal(u.job,'attack');assert.equal(u.target,plane.id)
 assert.equal(r.hp,r.max)
 plane.landed=true
 for(let i=0;i<10;i++){w.tick++;arrive(w);w.stepUnit(u)}
 assert(plane.hp<plane.max)
 focus(w,u,r);assert.equal(u.target,r.id)
 w.command(0,{ids:[u.id],kind:'stop'})
 assert.equal(u.target,0)
}
{
 const w=arena(),u=w.add(0,'rifle',98.5,90.5),t=w.add(1,'worker',111.5,90.5)
 const rival=w.add(1,'rifle',96,90)
 rival.stance='passive'
 const wall=Array.from({length:N},(_,y)=>w.add(1,'reinforced',100.5,y+.5))
 focus(w,u,t);w.fire(rival,u);run(w,60)
 assert.equal(u.job,'attack');assert.equal(u.target,t.id)
 assert.equal(rival.hp,rival.max)
 wall[90].hp=0;run(w,55)
 assert(u.x>101&&t.hp<t.max)
}
console.log('Pass: retaliation, pursuit, passive and stand ground, focus through lost access, breach, death, stop and retarget')

// Anything armed goes after an enemy it can see, even one out of range.
// Stand ground, No attack and unarmed units do not.
{
 for(const [k,stance,goes] of [['rifle','aggressive',true],['tank','aggressive',true],['mortar','aggressive',true],['rifle','stand',false],['rifle','passive',false],['worker','aggressive',false],['medic','aggressive',false]]){
  const w=arena(),u=w.add(0,k,80,91),far=Math.max(3,types[k].vision-1)
  u.stance=stance
  const foe=w.add(1,'home',80+far,91)
  foe.hp=foe.max=1e6
  run(w,60)
  const moved=Math.hypot(u.x-80,u.y-91)>.3
  if(types[k].range&&types[k].range>=far-1)continue
  assert.equal(moved,goes,`${k} on ${stance} ${goes?'ignored':'chased'} an enemy ${far} tiles off`)
 }
}
console.log('Pass: units move to attack whatever they can see, by stance')
// Damage waits for the round. A longer shot takes longer to hurt.
{
 const delay=far=>{
  const w=arena(),u=w.add(0,'tank',80,91),foe=w.add(1,'tank',80+far,91)
  u.stance='stand';foe.stance='passive';foe.hp=foe.max=1e6
  w.recount()
  let fired=0
  for(let i=0;i<80;i++){
   w.step()
   if(!fired&&w.fx.some(f=>f.from===u.id))fired=w.tick
   if(foe.hp<foe.max){assert(fired,'damage before the shot');return w.tick-fired}
  }
  assert.fail('no hit')
 }
 const near=delay(2),long=delay(types.tank.range-.5)
 assert(near>=1&&long>=near,`${near} then ${long} ticks`)
}
console.log('Pass: damage lands when the round arrives')

// Same-team units from multiple seats occupy one bin. A hostile contact
// entering that bin must make it eligible immediately, including a tie.
{
 const w=new World({players:[{civ:0,team:1},{civ:1,team:1},{civ:2,team:2}],seed:301,map:0})
 const rifle=w.add(0,'rifle',90.5,91.5)
 const friend=w.add(1,'tank',91.5,91.5)
 const first=w.add(2,'rifle',105.5,91.5)
 const second=w.add(2,'rifle',105.5,92.5)
 w.active=[rifle,friend,first,second];w.indexTargets()
 const key=18*128+18
 assert(w.bins.get(key).includes(friend))
 assert.equal(w.bins.get(key).alliance,w.alliance[0])
 assert.equal(w.enemy(rifle,5),null)
 first.x=92.5;first.y=92.5
 second.x=92.5;second.y=90.5
 w.indexTargets()
 assert.equal(w.bins.get(key).alliance,-1)
 assert.equal(w.enemy(rifle,5),first)
 first.hp=0
 assert.equal(w.enemy(rifle,5),second)
 second.x=110;w.active=[rifle,friend,second];w.indexTargets()
 assert.equal(w.bins.get(key).alliance,w.alliance[0])
 assert.equal(w.enemy(rifle,5),null)
}
console.log('Pass: allied combat bins skip together and acquire a hostile entrant in stable order')
