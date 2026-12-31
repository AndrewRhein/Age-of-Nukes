// Fictional game carrier production, paid queue reservations and shared berths.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {available,report,recall} from '../engine/airfields.mjs'
import {clone} from '../engine/clone.mjs'
const w=new World({players:[{civ:0},{civ:1}],map:0,seed:19,conquest:true})
const p=w.players[0],carrier=w.add(0,'carrier',81.5,88.5)
p.era=2;p.stock.fill(9000);w.recount();p.cap=200
const train=(k)=>w.command(0,{kind:'train',ids:[carrier.id],what:k,x:0,y:0})
const before=p.stock.slice(),cost=price(p,'fighter'),pending=p.pending
assert.deepEqual(w.orders(carrier),['fighter'])
train('bomber')
assert.equal(carrier.q.length,0);assert.deepEqual(p.stock,before)
assert.equal(w.spawn(carrier,'bomber'),null)
train('fighter');train('fighter')
assert.equal(carrier.q.length,2);assert.equal(available(carrier),1)
assert.deepEqual(p.stock,before.map((v,i)=>v-2*(cost[i]||0)))
const serial=carrier.q[1].serial
w.command(0,{kind:'cancel',ids:[carrier.id],target:serial})
assert.equal(carrier.q.length,1);assert.deepEqual(p.stock,before.map((v,i)=>v-(cost[i]||0)))
assert.equal(available(carrier),2)
w.recount();assert.equal(p.pending,pending+(types.fighter.pop||1))
const copied=clone(w)
assert.deepEqual(copied.ids[carrier.id].q,carrier.q)
assert.equal(available(copied.ids[carrier.id]),available(carrier))
carrier.q[0].left=0;w.stepUnit(carrier);w.recount()
assert.equal(carrier.q.length,0);assert.equal(available(carrier),2)
const [plane]=report(w,carrier).planes
assert.equal(plane[0],'fighter');assert.equal(plane[1],'ready')
const fighter=w.ids[plane[4]]
assert.equal(fighter.inside,carrier.id);assert.equal(fighter.home,carrier.id)
const bomber=w.add(0,'bomber',carrier.x,carrier.y)
w.recount();recall(w,bomber)
assert.equal(bomber.home,carrier.id);assert(carrier.berths.has(bomber.id))
assert.equal(available(carrier),1)
w.command(0,{kind:'up',ids:[carrier.id],what:'dispatch',target:fighter.id})
assert.equal(fighter.flight,'queued')
console.log('Pass: carrier fighter paid queue, cancellation, capacity, clone, native roster and existing bomber berth eligibility')
