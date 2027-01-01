import assert from 'node:assert/strict'
import {World,types,nations,price,cell,sight,canBuild,dist} from '../engine/sim.mjs'
import {offered} from '../engine/doctrine.mjs'
import {formations,slots} from '../engine/formations.mjs'
import {passing} from '../engine/traffic.mjs'
import {CHARTER,CHARTER_TIME,sanctuary} from '../engine/invocation.mjs'

const buildings=Object.values(types).filter(d=>d.b)
const units=Object.values(types).filter(d=>!d.tech&&!d.b)
// Local-only civilian visual test units: Invoker and Prophet.
// Jan 1: two melee troops for everyone and twelve national units (was 62).
assert.equal(units.length,76)
assert.equal(units.filter(d=>!['invoker','prophet'].includes(d.k)).length,74)
assert.equal(types.invoker.pop,3)
assert.equal(types.invoker.magicLocal,true)
assert.equal(types.invoker.look,'worker')
assert(!types.university.train.includes('invoker'))
assert.equal(types.prophet.visualTest,true)
assert.equal(types.prophet.damage,0)
assert(!types.townCenter.train.includes('prophet'))
// Dec 27: seven buildings removed or merged (was 48).
assert.equal(buildings.length,41)
const w=new World({players:nations.map(([name])=>({name,civ:3})),map:0,seed:301})
const p=w.players[0]
function reset(){
 w.objs=w.players.map(a=>a.hq)
 w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(u=>[u.id,u]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0)
 for(const a of w.players){a.era=2;a.stock=[9000,9000,9000,9000,9000];a.tech={}}
 w.recount()
}
const run=n=>{w.recount();for(let j=0;j<n;j++)w.step()}
const cmd=(u,kind,what,options={})=>w.command(0,{ids:[u.id],kind,what,x:10050,y:10050,...options})
reset()
{
 const camp=w.add(0,'camp',80,80)
 // Twenty-five six-person specialist orders need room for 150 members.
 for(let j=0;j<9;j++)w.add(0,'flats',60+j*5,65)
 w.recount()
 // A producer queues 25 orders, no more.
 for(let i=0;i<25;i++)cmd(camp,'train','mg')
 assert.equal(camp.q.length,25)
 const stock=p.stock.slice()
 cmd(camp,'train','mg')
 assert.equal(camp.q.length,25)
 assert.deepEqual(p.stock,stock)
 const serial=camp.q[12].serial
 cmd(camp,'cancel','',{target:serial})
 assert.equal(camp.q.length,24)
 assert(!camp.q.some(v=>v.serial===serial))
 cmd(camp,'train','mg')
 assert.deepEqual(p.stock,stock)
}
reset()
for(const a of w.players){
 for(const d of [...units,...buildings]){
  assert.deepEqual(price(a,d.k),price(p,d.k))
  assert.ok(d.vision>0)
  if(d.transient||!offered(a.civ,d.k))continue
  // The Invoker is the sole local fictional unit offered by an installed
  // building service, not by a static producer. All ordinary offers retain
  // the unchanged generic assertion. Verify the live service below.
  if(d.k==='prophet'){
   assert.equal(d.facility,'townCenter');assert.equal(d.visualTest,true)
   assert(!types.townCenter.train.includes(d.k))
  }else if(d.k==='invoker'){
   assert.equal(d.facility,'university');assert.equal(d.magicLocal,true)
   assert(!w.orders({k:d.facility,b:true,i:a.id}).includes(d.k),d.name)
  }else if(!d.b)assert.ok(w.orders({k:d.facility,b:true,i:a.id}).includes(d.k),d.name)
  else assert.ok(canBuild({k:'worker'},d))
 }
}
// A real completed paid Charter enables the one local civilian Invoker.
// Ineligible seats and modes never acquire the dynamic producer offer.
{
 const setup={players:[{civ:3,bot:false},{civ:3,bot:false}],map:0,seed:301,mode:0}
 const game=new World(setup,true),p=game.players[0],a=game.add(0,'university',75,75),foreign=game.add(1,'university',85,75)
 p.stock.fill(5000);game.recount();assert(!game.orders(a).includes('invoker'))
 assert(game.command(0,{kind:'up',what:CHARTER,ids:[a.id],x:0,y:0,target:0}));assert(!game.orders(a).includes('invoker'))
 for(let j=0;j<CHARTER_TIME;j++)game.stepUnit(a)
 assert(sanctuary(a)&&game.orders(a).includes('invoker')&&game.orders(a).includes('tools'))
 foreign.sanctuaryCharter={left:0,paid:a.sanctuaryCharter.paid.slice()};assert(sanctuary(foreign)&&!game.orders(foreign).includes('invoker'))
 const watcher=new World({...setup,watch:true},true),b=watcher.add(0,'university',75,75)
 b.sanctuaryCharter={left:0,paid:a.sanctuaryCharter.paid.slice()};assert(sanctuary(b)&&!watcher.orders(b).includes('invoker'))
}
for(const category of new Set(buildings.map(d=>d.category))){
 const n=buildings.filter(d=>(d.k==='hq'?'Military':d.category)===category).length
 assert.ok(n+(canBuild({k:'engineer'},{category})?1:0)<=15)
}
const members=Array.from({length:12},(_,id)=>({id,x:80+id%4,y:80+Math.floor(id/4)}))
const patterns=new Set()
for(const shape of formations){
 const out=slots(members,{x:110,y:80},shape,1)
 assert.deepEqual(out,slots(members.slice().reverse(),{x:110,y:80},shape,1))
 assert.equal(new Set(out.map(u=>[u.x,u.y].join())).size,12)
 assert.ok(Math.abs(out.reduce((sum,u)=>sum+u.x,0)/12-110)<1e-5)
 patterns.add(JSON.stringify(out))
}
assert.equal(patterns.size,4)
for(const stance of ['aggressive','stand','passive','defensive']){
 reset()
 const r=w.add(0,'rifle',90.5,100.5),t=w.add(1,'worker',101.5,100.5)
 cmd(r,'up',stance)
 run(3)
 assert.equal(r.x,90.5)
 assert.equal(sight(r,p),10)
 p.tech.sensors=true
 assert.equal(sight(r,p),12)
 t.x=98.5
 run(25)
 if(['stand','passive'].includes(stance)){
  assert.equal(r.x,90.5)
  assert.equal(t.hp,t.max)
  t.x=93.5;run(2)
  assert.equal(t.hp<t.max,stance==='stand')
  t.x=98.5;cmd(r,'go','line',{target:t.id});run(25)
  assert.ok(r.x>91&&t.hp<t.max)
 }else{
  assert.ok(r.x>91&&t.hp<t.max,stance)
  t.x=120.5;run(32)
  if(stance==='defensive')assert.ok(r.x<91.5)
 }
}
reset()
const mill=w.add(0,'mill',90,90)
cmd(mill,'train','heavyTank')
assert.equal(mill.q.length,0)
w.add(0,'armory',80.5,85.5);w.recount()
for(const id of ['tank','lightTank','heavyTank'])cmd(mill,'train',id)
run(2)
const first=mill.q[0].left,before=p.stock.slice()
cmd(mill,'cancel','',{target:2})
assert.deepEqual(mill.q.map(q=>q.k),['tank','heavyTank'])
assert.equal(mill.q[0].left,first)
assert.deepEqual(p.stock,before.map((v,i)=>v+(types.lightTank.cost[i]||0)))
cmd(mill,'cancel','',{target:2})
assert.equal(mill.q.length,2)
reset()
const scout=w.add(0,'rifle',95.5,100.5)
cmd(scout,'go','line patrol')
// Test both reversals at the endpoints regardless of infantry speed.
for(const x of [100.5,95.5]){
 assert.equal(scout.dest.x,x)
 for(let j=0;j<32&&scout.dest.x===x;j++)run(1)
 assert.ok(Math.abs(scout.x-x)<.75)
 assert.equal(scout.dest.x,196-x)
}
cmd(scout,'stop','')
assert.equal(scout.patrol,null)
cmd(scout,'go','line')
cmd(scout,'go','line',{queue:true,y:10550})
assert.equal(scout.route.length,1)
run(70);assert.ok(scout.y>104.8)
const friend=w.add(0,'worker',108.5,105.5)
const foe=w.add(1,'worker',102.5,106.5)
cmd(scout,'go','box follow',{target:friend.id})
run(14);assert.ok(scout.x>102&&foe.hp===foe.max)
cmd(scout,'go','box guard',{target:friend.id})
run(2);assert.ok(foe.hp<foe.max)
reset()
const passenger=w.add(0,'worker',91.5,88.5),vehicle=w.add(0,'apc',90.5,88.5)
cmd(passenger,'go','line',{target:vehicle.id});run(2)
assert.equal(passenger.inside,vehicle.id)
assert.ok(!w.active.includes(passenger))
cmd(vehicle,'up','unload');run(1)
assert.ok(!passenger.inside&&w.active.includes(passenger))
assert.ok(dist(passenger,vehicle)<2)
const gate=w.add(0,'gate',100,100),enemy=w.add(1,'rifle',80,80)
assert.ok(w.walkable(passenger,cell(gate.x,gate.y)))
assert.ok(!w.walkable(enemy,cell(gate.x,gate.y)))
const j=cell(92,92);w.land[j]=0
assert.ok(!w.walkable(passenger,j))
w.add(0,'bridge',92.5,92.5)
assert.ok(w.walkable(passenger,j))
console.log('Pass: shared roster, menus, four formations, sight, four stances, manual overrides, queue, patrol, waypoints, escort, transport, gates and bridges')

// Wall art follows the actual blocking grid, including losses and rebuilds.
import {tileFrame} from '../engine/barriers.mjs'
import {N} from '../engine/sim.mjs'
const variant=a=>tileFrame(w,a,cell(a.x,a.y),N)
for(const k of ['reinforced'])for(let turn=0;turn<4;turn++){
 reset()
 const tile=w.add(0,k,100.5,100.5)
 const arms=[[0,-1],[1,0],[0,1],[-1,0]]
 for(let j=turn;j<=turn+1;j++){
  const [x,y]=arms[j%4]
  w.add(0,k,100.5+x,100.5+y)
 }
 assert.equal(variant(tile),2+turn)
}
for(const k of ['reinforced']){
 reset()
 const g=w.add(0,'gate',100.5,100.5)
 for(let x=96;x<105;x++)if(x!==100)w.add(0,k,x+.5,100.5)
 const closed=5
 assert.equal(variant(g),closed)
 const visitor=w.add(1,'worker',100.5,99.5)
 run(1)
 assert.equal(variant(g),closed)
 assert(!w.walkable(visitor,cell(g.x,g.y)))
 const friend=w.add(0,'worker',100.5,98.5)
 w.order(friend,100.5,103.5)
 run(8)
 assert.equal(variant(g),closed+2)
 run(38)
 assert(friend.y>102)
 assert.equal(variant(g),closed)
}
console.log('Pass: wall corners, gate families, friendly passage and hostile exclusion')

// A parked unit keeps its position. Traffic passes on a flank. Opposing
// vehicles must make it through a narrow opening without swapping centers.
for(const k of ['tank','rifle'])for(const mode of ['parked','held','head-on','gate']){
 reset()
 const a=w.add(0,k,80.5,85.5),b=w.add(0,k,90.5,85.5)
 if(mode==='gate')for(let z=70;z<100;z++)w.add(0,z===85?'gate':'reinforced',85.5,z+.5)
 w.order(a,100.5,85.5)
 if(mode==='held'){b.braced=true;b.stance='stand'}
 else if(mode!=='parked')w.order(b,76.5,85.5)
 w.recount()
 for(let tick=0;tick<175;tick++){
  w.step()
  // Moving friendly infantry may shoulder past at the documented narrower
  // clearance, but full-size vehicles and held ground retain a solid core.
  const narrow=passing(a,b)
  if(k==='tank'||mode==='held')assert(!narrow,'held or armored ground cannot use infantry clearance')
  assert(dist(a,b)>(a.radius+b.radius)*(narrow?.475:.68),`${k} ${mode}: ${dist(a,b)}`)
  for(const u of [a,b])assert(w.walkable(u,cell(u.x,u.y)))
 }
 assert(a.x>99)
 if(mode==='parked'||mode==='held')assert.deepEqual([b.x,b.y],[90.5,85.5])
 else assert(b.x<78)
}
console.log('Pass: infantry and armor sidestep parked and opposing units, including at gates')
