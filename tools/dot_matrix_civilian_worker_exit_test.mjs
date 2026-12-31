import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {price,types} from '../engine/roster.mjs'
import {raiseForces} from '../engine/forces.mjs'
import {fixture,moat,pulse,workers,queues,graph,wait,snapshot} from './civilian_worker_exit_fixture.mjs'
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a),graph(b)),why)
function probe(w,hall,expected){
 const before=graph(w),p=w.players[0],ids=Object.keys(w.ids),random=w.random.state,pop=[p.used,p.pending,p.cap],stock=p.stock.slice(),owned=w.owned.length
 assert.equal(w.spawn(hall,'worker',true),expected)
 assert(isDeepStrictEqual(graph(w),before),'normal worker probe pure full graph')
 assert.equal(w.random.state,random);assert.deepEqual(Object.keys(w.ids),ids);assert.equal(w.owned.length,owned)
 assert.deepEqual([p.used,p.pending,p.cap],pop);assert.deepEqual(p.stock,stock)
}
for(const n of [2,4,12]){
 const {w,p,h,hall}=fixture(n),cost=price(p,'worker')
 probe(w,h,null);probe(w,hall,true)
 const stock=p.stock[0],pending=p.pending
 const first=pulse(w)
 assert.equal(first,7);assert.equal(p.mind.crew,18)
 const q=queues(w);assert.equal(q.length,1);assert.equal(q[0].hall,hall);assert.deepEqual(q[0].q.paid,cost)
 assert.equal(h.q.length,0);assert.equal(p.stock[0],stock-cost[0]);assert.equal(p.pending,pending+(types.worker.pop||1))
 assert.equal(workers(w).length,17,'no instant spawn')
 const restored=decode(encode(w)),copied=clone(w),games=[w,restored,copied]
 for(const g of games){assert.equal(pulse(g),27);const q2=queues(g);assert.equal(q2.length,1);assert.equal(q2[0].hall.id,hall.id);assert.equal(q2[0].q.serial,q[0].q.serial);assert.deepEqual(q2[0].q.paid,cost)}
 assert.equal(p.stock[0],stock-cost[0]);same(w,restored,'pending paid worker and pulse exact restore');same(w,copied,'pending paid worker and pulse clone')
 let ticks=0
 for(;ticks<200&&workers(w).length===17;ticks++)for(const g of games)g.step()
 assert.equal(workers(w).length,18);assert.equal(workers(w).at(-1).home,hall.id);assert.equal(queues(w).length,0)
 assert.equal(p.stock[0],stock-cost[0]);assert.equal(p.pending,pending)
 same(w,restored,'ordinary completion paid prior save');same(w,copied,'ordinary completion clone')
 console.log('Pass:',n,'generated seats, actual pulse7 chooses open hall and pays exactly',cost[0],'Food, same pending receipt at27, ordinary worker completes by',w.tick)
}
// No genuinely viable hall means no new payment. The next normal
// decision after the ordinary exit reopens can purchase a worker.
{
 const {w,p,h,hall}=fixture(2,{blockHall:true}),before=p.stock[0]
 probe(w,h,null);probe(w,hall,null);pulse(w)
 assert.equal(queues(w).length,0);assert.equal(p.stock[0],before);assert.equal(workers(w).length,17)
 moat(w,hall,false);probe(w,hall,true);pulse(w)
 assert.equal(queues(w).length,1);assert.equal(queues(w)[0].hall,hall);assert.deepEqual(queues(w)[0].q.paid,price(p,'worker'))
 wait(w,()=>workers(w).length===18)
 assert.equal(p.stock[0],before-price(p,'worker')[0])
}
// A prior ordinary paid blocked HQ worker stays paid, queued, and
// occupies the existing target count. No refund, duplicate or lost order.
{
 const {w,p,h,hall}=fixture(),cost=price(p,'worker'),starting=p.stock[0]
 w.command(0,{kind:'train',what:'worker',ids:[h.id]})
 const q=h.q[0];assert.deepEqual(q.paid,cost)
 pulse(w);assert.equal(h.q[0],q);assert.equal(queues(w).length,1);assert(!hall.q.length)
 for(let t=0;t<100;t++)w.step()
 assert.equal(h.q[0],q);assert.equal(q.left,0);assert.equal(workers(w).length,17);assert.equal(p.stock[0],starting-cost[0])
 moat(w,h,false);probe(w,h,true);wait(w,()=>workers(w).length===18)
 assert.equal(workers(w).at(-1).home,h.id);assert.equal(queues(w).length,0);assert.equal(p.stock[0],starting-cost[0])
}
// The veteran queue depth and actual target remain the ordinary values.
{
 const {w,p,h,hall}=fixture(2,{count:18,flags:{hard:true,era:1}}),cost=price(p,'worker'),before=p.stock[0]
 w.command(0,{kind:'train',what:'worker',ids:[hall.id]});assert.equal(hall.q.length,1)
 pulse(w);assert.equal(p.mind.crew,20);assert.equal(h.q.length,0);assert.equal(hall.q.length,2)
 assert(hall.q.every(q=>isDeepStrictEqual(q.paid,cost)));assert.equal(p.stock[0],before-2*cost[0])
 pulse(w);assert.equal(hall.q.length,2);assert.equal(p.stock[0],before-2*cost[0])
}
// A real manually ordered worker can still be queued at a blocked hall.
{
 const {w,p,h}=fixture(),before=p.stock[0];w.command(0,{kind:'train',what:'worker',ids:[h.id]})
 assert.equal(h.q.length,1);assert.deepEqual(h.q[0].paid,price(p,'worker'));assert.equal(p.stock[0],before-price(p,'worker')[0])
}
// Actual cost, full live pop, and held budget take priority over probing.
for(const mode of ['funds','cap','hold']){
 const {w,p,hall,d}=fixture(),cost=price(p,'worker')
 if(mode==='funds')p.stock[0]=cost[0]-1
 if(mode==='cap'){
  // Recount actual parked civilian commerce units at a legal remote
  // location so worker count stays17 but real population reaches cap.
  let j=0
  while(p.used+p.pending<p.cap){
   const x=hall.x+d*(14+j%5),y=hall.y+14+Math.floor(j/5)
   assert(w.land[Math.floor(x)+Math.floor(y)*w.n]);w.add(0,'trade',x,y);w.recount();j++
   assert(j<100)
  }
  assert.equal(p.used+p.pending,p.cap);probe(w,hall,true)
 }
 if(mode==='hold'){
  p.stock[0]=cost[0]-1;pulse(w);assert.equal(queues(w).length,0)
  p.stock[0]=1000;p.mind.hold=[1000,0,0,0,0]
 }
 const before=p.stock[0],original=w.spawn
 let probes=0;w.spawn=function(...args){if(args[1]==='worker'&&args[2])probes++;return original.call(this,...args)}
 if(mode==='hold'){
  const old=p.bot;p.bot=true;try{raiseForces(w,p,p.mind,snapshot(w))}finally{p.bot=old}
 }else pulse(w)
 delete w.spawn
 assert.equal(probes,0,mode+' normal checks before probe');assert.equal(queues(w).length,0,mode);assert.equal(p.stock[0],before,mode)
}
console.log('Pass: both blocked/reopened, prior paid blocked queue eventual ordinary spawn, veteran queue depth, manual paid order, real cost/cap/held budget before pure probe')

for(const seats of [2,4,12])for(const mask of currentSharedMasks){
 const {w,p,h,hall}=fixture(seats);markShared(w.room,mask,true)
 const legacy=fixture(seats);legacy.w.room.code='ORDINARY';const before=p.stock[0];pulse(w);pulse(legacy.w);const q=queues(w),old=queues(legacy.w)
 const orders=rows=>rows.map(({hall,q})=>[hall.id,q.k,q.serial,q.paid]);assert.deepEqual(orders(q),orders(old));assert(q.length>0);assert.equal(q[0].hall,h);assert(q.every(a=>a.hall.i===p.id));assert(q.every(a=>a.q.paid[0]===price(p,'worker')[0]));assert.equal(p.stock[0],before-q.length*price(p,'worker')[0]);assert.equal(p.stock[0],legacy.p.stock[0])
 console.log('Shared legacy paid worker halls',seats,mask,JSON.stringify(orders(q)))
}
