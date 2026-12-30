import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {common} from '../engine/battle_powers.mjs'
import {feedbackRows,SHIELD} from '../engine/unit_effect_feedback.mjs'
import {protectedAt} from '../engine/invocation.mjs'
import {squadRoutes} from '../engine/unit_rows.mjs'
import {SPELLS} from '../engine/prophet_spells.mjs'

function arena(reveal=2){
 const w=new World({players:[{civ:0,bot:false},{civ:1,bot:false}],map:0,seed:3,reveal},true)
 const [p]=w.players
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 p.record.damage=1e6
 w.recount()
 for(const k of ['heal','fury','shield','renew'])assert(power(w,'+'+k))
 return w
}
function power(w,k,x=90,y=90){return w.command(0,{kind:'up',what:'pp'+k,x:x*100,y:y*100,ids:[]})}
function make(w,k,n,owner=0,x=90,y=90){
 const sq=w.newSquad(),m=[]
 for(let j=0;j<n;j++){
  const u=w.add(owner,k,x+(j%5)*.8,y+Math.floor(j/5)*.8)
  u.sq=sq;u.stance='passive';m.push(u)
 }
 w.recount()
 return m
}
const live=(w,sq)=>w.owned.filter(u=>u.sq===sq&&u.hp>0)
const move=(w,sq,x,y,queue=false,what='unit@90')=>w.command(0,{kind:'go',ids:[-sq],x:x*100,y:y*100,queue,what})
const run=(w,n)=>{while(n--)w.step()}
const retire=(w,m)=>{for(const u of m)u.hp=0;w.recount()}
const fingerprint=w=>w.owned.filter(u=>u.sq&&u.hp>0).map(u=>[u.id,u.sq,u.squadCapacity,u.k,u.hp,u.x,u.y,u.stance,u.job,u.target,u.angle,u.rankFacing,u.effectHealAt,u.battleShield,u.route.map(r=>[r.x,r.y,r.facing,r.id])])
{
 const w=arena(),p=w.players[0],base=p.used
 const m=make(w,'rifle',15),sq=m[0].sq,other=make(w,'flamer',6,0,95,92)
 const legacy=w.add(0,'mg',90,84);const enemy=make(w,'rifle',3,1,92,95)
 const gone=make(w,'medic',2,0,96,88)
 const remote=make(w,'scout',4,0,125,125)
 retire(w,[...m.slice(3),...other.slice(1),...gone,...remote.slice(1),...enemy.slice(1)])
 const still=p.used,stock=p.stock.slice(),spent=p.record.spent,points=p.battleBook.spent
 assert.equal(still,base+10+6+1+4)
 for(const u of [m[0],other[0],legacy])u.hp=u.max*.3
 assert(power(w,'!heal'));assert.equal(live(w,sq).length,3);assert.equal(live(w,other[0].sq).length,1)
 // Prophet Verdant Mend and passive hero regen must not restore members.
 const prophet=w.add(0,'prophet',88,90);w.recount()
 assert(w.command(0,{kind:'up',what:'testVfx_verdantMend',ids:[prophet.id],x:9000,y:9000}))
 run(w,SPELLS.verdantMend.pulses[0])
 assert.equal(live(w,sq).length,3)
 const before=p.stock.slice(),oldLast=w.last,oldUsed=p.used
 const variants=[w,clone(w),decode(encode(w))]
 for(const world of variants){
  assert(power(world,'!renew'))
  const a=live(world,sq),b=live(world,other[0].sq)
  assert.equal(a.length,15);assert.equal(b.length,6)
  assert(a.concat(b).every(u=>u.hp===u.max&&u.battleShield===world.tick+120))
  assert(a.concat(b).every(u=>u.squadCapacity===types[u.k].squad))
  assert.equal(world.players[0].used,oldUsed,'no extra reserved population')
  assert.deepEqual(world.players[0].stock,before)
  assert.equal(world.players[0].record.spent,spent)
  assert.equal(world.players[0].battleBook.spent,points)
  assert.equal(live(world,gone[0].sq).length,0)
  assert.equal(live(world,remote[0].sq).length,1)
  assert.equal(live(world,enemy[0].sq).length,1)
  assert(!world.ids[legacy.id].sq)
  const newborn=a.concat(b).filter(u=>u.id>oldLast)
  assert.equal(newborn.length,17)
  const rows=feedbackRows(world,newborn.map(u=>[u.id]),0,false,true,protectedAt)
  assert.deepEqual(rows,newborn.map(u=>[u.id,SHIELD,world.tick]))
  assert.equal(world.selection(0,{ids:[-sq]}).length,15)
  assert(!power(world,'!renew'),'normal cooldown')
  assert.equal(world.players[0].battleBook.ready.renew,world.tick+common.renew.cd)
 }
 assert.deepEqual(fingerprint(variants[1]),fingerprint(w))
 assert.deepEqual(fingerprint(variants[2]),fingerprint(w))
 for(const game of variants)run(game,80)
 assert.deepEqual(fingerprint(variants[1]),fingerprint(w))
 assert.deepEqual(fingerprint(variants[2]),fingerprint(w))
 retire(w,live(w,sq));assert.equal(p.used,oldUsed-10)
 w.tick=p.battleBook.ready.renew;assert(power(w,'!renew'));assert.equal(live(w,sq).length,0)
 console.log('Pass paid capacity, rifle and flamer squads, other healing remains HP-only, actual recipient feedback, cooldown, ownership, full death, save/clone determinism')
}
{
 const w=arena(),m=make(w,'rifle',15),sq=m[0].sq
 retire(w,m.slice(5))
 move(w,sq,112,90,false,'unit@0');move(w,sq,115,108,true,'unit@90');move(w,sq,105,120,true,'unit@180')
 run(w,20)
 const order=m[0].route.map(v=>v.squadLeg),march=m[0].march,routeBefore=squadRoutes(w.active,0)[sq]
 assert(routeBefore&&routeBefore.turns.length===2)
 assert(power(w,'!renew',94,90))
 const a=live(w,sq)
 assert.equal(a.length,15)
 assert(a.every(u=>u.job==='move'&&u.stance==='passive'&&u.route.length===2&&u.march===march))
 for(const u of a)assert(u.route.every((v,i)=>v.squadLeg===order[i]))
 const saved=decode(encode(w)),copy=clone(w)
 for(const game of [w,saved,copy])run(game,950)
 assert.deepEqual(fingerprint(saved),fingerprint(w))
 assert.deepEqual(fingerprint(copy),fingerprint(w))
 assert(a.every(u=>u.job==='idle'&&!u.route.length&&Math.hypot(u.x-105,u.y-120)<4),JSON.stringify(a.map(u=>[u.job,u.x,u.y,u.route.length])))
 assert(a.every(u=>Math.abs(Math.abs(u.rankFacing)-Math.PI)<.0001),'explicit final facing')
 console.log('Pass marching squad ID, shared queue/march objects, saved continuation, coherent arrival and final drag-facing')
}
{
 const w=arena(),m=make(w,'flamer',6,0,90.5,90.5),sq=m[0].sq
 retire(w,m.slice(1))
 // Lone survivor sealed by a wall: a clear patch beyond cannot refill it.
 for(let x=89;x<=91;x++)for(let y=89;y<=91;y++)if(x!==90||y!==90)w.block[x+w.n*y]=-1
 w.layoutChanged()
 assert(power(w,'!renew',90.5,90.5));assert.equal(live(w,sq).length,1)
 // Open one cell only; occupancy and water leave exactly one safe slot.
 w.block[91+w.n*90]=0
 for(let x=92;x<=95;x++)for(let y=85;y<=95;y++)w.land[x+w.n*y]=0
 for(let y=85;y<90;y++)w.block[91+w.n*y]=-1
 for(let y=91;y<=95;y++)w.block[91+w.n*y]=-1
 const guard=w.add(1,'rifle',91.5,90.5);guard.stance='passive';w.recount()
 w.tick=w.players[0].battleBook.ready.renew;w.battleEvents=[]
 assert(power(w,'!renew',90.5,90.5));assert.equal(live(w,sq).length,1)
 retire(w,[guard]);w.tick=w.players[0].battleBook.ready.renew;w.battleEvents=[]
 assert(power(w,'!renew',90.5,90.5));assert.equal(live(w,sq).length,2)
 assert(live(w,sq).some(u=>u.x===91.5&&u.y===90.5))
 console.log('Pass sealed terrain, water and occupied cell guards; partial safe fill only')
}
{
 const w=arena(0),m=make(w,'mg',6,0,90,90),sq=m[0].sq
 retire(w,m.slice(2));const truck=w.add(0,'apc',89,90)
 m[1].inside=truck.id;truck.passengers.push(m[1].id);w.recount()
 const base=w.players[0].used
 assert(!power(w,'!renew',130,130),'unseen cast')
 assert(power(w,'!renew'))
 assert.equal(live(w,sq).length,6)
 assert.equal(truck.passengers.length,1);assert.equal(w.players[0].used,base)
 // A loaded-only squad cannot refill on land from its transport.
 const other=make(w,'medic',2,0,88,90)
 retire(w,other.slice(1));other[0].inside=truck.id;truck.passengers.push(other[0].id);w.recount()
 const p=w.players[0];w.tick=p.battleBook.ready.renew;w.battleEvents=[]
 assert(power(w,'!renew'));assert.equal(live(w,other[0].sq).length,1)
 const partial=make(w,'rifle',3,0,97,90);retire(w,partial.slice(1))
 // Older paid partial deployment owns its future members already.
 const camp=w.add(0,'camp',98,100)
 camp.q.push({k:'rifle',left:10,made:3,sq:partial[0].sq})
 w.recount();w.tick=p.battleBook.ready.renew;w.battleEvents=[]
 assert(power(w,'!renew'))
 assert.equal(live(w,partial[0].sq).length,1)
 // Starting/authored partial capacity is remembered, never expanded to a
 // standard full paid rifle squad. Scenarios continue disabling powers.
 camp.q=[];partial[0].squadCapacity=3;w.recount();w.tick=p.battleBook.ready.renew;w.battleEvents=[]
 assert(power(w,'!renew'));assert.equal(live(w,partial[0].sq).length,3)
 w.room.scenario={};assert(!power(w,'!renew'))
 console.log('Pass fog, boarding, legacy pending reservation, smaller opening capacity, scenario guard')
}
{
 // Only the last survivor received these orders, so they had no group
 // march object or barrier until Second Wind restored the original squad.
 const w=arena(),m=make(w,'flamer',6),sq=m[0].sq
 retire(w,m.slice(1))
 move(w,sq,105,91,false,'unit@0')
 move(w,sq,105,105,true,'unit@90')
 move(w,sq,93,105,true,'unit@180')
 assert.equal(m[0].route.length,2)
 assert(!m[0].march&&!m[0].route[0].squadLeg)
 assert(power(w,'!renew'))
 const a=live(w,sq)
 assert.equal(a.length,6)
 assert(a.every(u=>u.route.length===2&&u.march===m[0].march&&u.route.every((v,i)=>v.squadLeg&&v.squadLeg===m[0].route[i].squadLeg)))
 assert.equal(squadRoutes(w.active,0)[sq].turns.length,2)
 const saved=decode(encode(w))
 for(const game of [w,saved])run(game,700)
 assert.deepEqual(fingerprint(saved),fingerprint(w))
 assert(a.every(u=>u.job==='idle'&&!u.route.length&&Math.hypot(u.x-93,u.y-105)<3.5))
 console.log('Pass last surviving member regains shared marching and queued-turn state before replenishment')
}
for(const k of ['mg','rocket','manpad','sniper','mortar','medic','engineer','scout','operator','special']){
 const w=arena(),m=make(w,k,types[k].squad),sq=m[0].sq
 retire(w,m.slice(1))
 const base=w.players[0].used
 assert(power(w,'!renew'))
 const after=live(w,sq)
 assert.equal(after.length,types[k].squad,k)
 assert(after.every(u=>u.k===k&&u.squadCapacity===types[k].squad&&u.hp===u.max))
 assert.equal(w.players[0].used,base)
}
console.log('Pass all remaining specialist classes restore their own original kind and reservation')
