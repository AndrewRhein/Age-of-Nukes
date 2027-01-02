// Paid ordinary Worker recruitment: compare the exact original filter path
// (native filter installed as an own property) with the large-roster path.
// No test-only World gameplay methods or free recruitment orders.
import assert from 'node:assert/strict'
import {World,useSize} from '../engine/sim.mjs'
import {price,types} from '../engine/roster.mjs'
import {encode,decode} from '../engine/save.mjs'

function fixture(seats){
 const w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),map:0,size:5,seed:301,mode:0,peace:true,era:1,pop:2000},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[];w.recount()
 const rows=[]
 for(const p of w.players){
  const i=p.id,X=10+(i%3)*140,Y=10+(i/3|0)*104
  p.hq.x=X;p.hq.y=Y;w.footprint(p.hq,j=>w.block[j]=p.hq.id);p.stock=[100000,100000,100000,5000,100000]
  const add=(k,x,y)=>{const spot=w.snap(k,x,y);assert(w.site(k,spot,i));return w.add(i,k,spot.x,spot.y,false,spot)}
  for(let j=0;j<26;j++)add('flats',X+5+j*5,Y+1)
  const halls=[p.hq];for(let j=0;j<4;j++)halls.push(add('townCenter',X+20+j*25,Y+16))
  for(let j=0;j<500;j++)w.add(i,'worker',X+3+(j%25)*4+.5,Y+40+(j/25|0)*2.5)
  rows.push({p,halls,X,Y})
 }
 w.layoutChanged();w.recount();assert(w.players.every(p=>p.used<=p.cap))
 for(const {p,halls,X,Y} of rows){
  const before=p.stock.slice(),spent=p.record.spent,cost=price(p,'worker')
  for(const [j,a] of halls.entries()){
   w.command(p.id,{ids:[a.id],kind:'go',what:'line',target:0,x:(X+8+j*24)*100,y:(Y+30)*100})
   for(let k=0;k<25;k++)w.command(p.id,{ids:[a.id],kind:'train',what:'worker',target:0,x:0,y:0})
   assert.equal(a.q.length,25);assert(a.q.every(q=>q.k==='worker'))
   for(const q of a.q)assert.deepEqual(q.paid,cost)
  }
  assert.deepEqual(p.stock,before.map((x,j)=>x-(cost[j]||0)*125));assert.equal(p.record.spent,spent+cost.reduce((a,b)=>a+b,0)*125);assert.equal(p.pending,125)
 }
 return w
}
function forceOld(w){Object.defineProperty(w.owned,'filter',{configurable:true,writable:true,value:Array.prototype.filter});return w}
function cancelLast(w){
 for(const p of w.players){
  const hall=p.hq,q=hall.q.at(-1),stock=p.stock.slice(),spent=p.record.spent,pending=p.pending,length=hall.q.length
  w.command(p.id,{ids:[hall.id],kind:'cancel',what:'',target:q.serial,x:0,y:0})
  assert.equal(hall.q.length,length-1);assert.deepEqual(p.stock,stock.map((v,r)=>v+(q.paid[r]||0)));assert.equal(p.record.spent,spent-q.paid.reduce((a,b)=>a+b,0));assert.equal(p.pending,pending-1)
 }
}
function workers(w){return w.owned.filter(o=>o.k==='worker').length}
const initial=encode(fixture(12));let old=forceOld(decode(initial)),next=decode(initial);useSize(next.n)
assert.deepEqual(encode(old),encode(next))
for(let i=0;i<250;i++){
 if(i===30){cancelLast(old);cancelLast(next);assert.deepEqual(encode(old),encode(next))}
 if(i===90){old=forceOld(decode(encode(old)));next=decode(encode(next));useSize(next.n);assert.deepEqual(encode(old),encode(next));for(const w of [old,next])for(const p of w.players)assert.equal(w.ids[p.hq.id],p.hq)}
 old.step();next.step()
 if([60,120,180,240,250].includes(next.tick)){
  assert.deepEqual(encode(old),encode(next),'complete World, ordered objects and queue/paid state at tick '+next.tick)
  const waves=Math.floor(next.tick/60);assert.equal(workers(next),6000+waves*60);assert.equal(next.players.reduce((n,p)=>n+p.pending,0),1500-12-waves*60)
 }
}
console.log('Pass: 12-seat 6000 live civilians, 60 legal producers, 1500 paid orders, exact cancellation, save continuation and 240 actual Worker births')

function customControls(w,legacy){
 const hall=w.players[0].hq;hall.q[0].left=0
 // Actual civilian rows exercising inside, dead, different owner, boundary
 // and ordered nearby blockers, plus a live key getter during the scan.
 const inside=w.add(0,'worker',hall.x+1,hall.y+3);inside.inside=hall.id
 const dead=w.add(0,'worker',hall.x+2,hall.y+3);dead.hp=0
 w.add(1,'worker',hall.x-1,hall.y+3)
 const a=w.add(0,'worker',hall.x+.5,hall.y+4.5),origin={x:a.x,k:a.k};w.owned.unshift(w.owned.pop())
 if(legacy)forceOld(w)
 const trace=[],rows=[]
 const snap=(name,fn)=>{const start=trace.length,result=fn();rows.push({name,result:result===true?true:result?{id:result.id,x:result.x,y:result.y}:null,trace:trace.slice(start)})}
 let n=0
 Object.defineProperty(a,'k',{configurable:true,get(){trace.push('k'+(++n));return n===2?'trade':'worker'}})
 Object.defineProperty(a,'x',{configurable:true,get(){trace.push('x');return origin.x}})
 snap('live key and coordinate access',()=>w.spawn(hall,'worker'))
 Object.defineProperty(a,'k',{configurable:true,writable:true,value:origin.k});Object.defineProperty(a,'x',{configurable:true,writable:true,value:origin.x})
 let buoyReads=0,airReads=0
 const buoy=Object.getOwnPropertyDescriptor(types.worker,'buoy'),air=Object.getOwnPropertyDescriptor(types.worker,'air')
 try{
  Object.defineProperty(types.worker,'buoy',{configurable:true,get(){buoyReads++;return false}})
  Object.defineProperty(types.worker,'air',{configurable:true,get(){airReads++;return false}})
  snap('live custom roster flags',()=>w.spawn(hall,'worker'))
 }finally{
  if(buoy)Object.defineProperty(types.worker,'buoy',buoy);else delete types.worker.buoy
  if(air)Object.defineProperty(types.worker,'air',air);else delete types.worker.air
 }
 rows.at(-1).reads=[buoyReads,airReads];assert(buoyReads>=500&&airReads>0)
 Object.defineProperty(w.owned,'filter',{configurable:true,get(){trace.push('filter-get');return function(fn,...args){trace.push('filter-call');const blockers=Array.prototype.filter.call(this,fn,...args);trace.push(blockers.map(o=>o.id));return blockers}}})
 snap('own custom filter must be called once',()=>w.spawn(hall,'worker'));assert.deepEqual(rows.at(-1).trace.slice(0,2),['filter-get','filter-call'])
 delete w.owned.filter;if(legacy)forceOld(w)
 const paidQ=hall.q;Object.defineProperty(hall,'q',{configurable:true,get(){trace.push('q-get');return paidQ}})
 snap('queue accessor fallback must not read q',()=>w.spawn(hall,'worker'));assert(!rows.at(-1).trace.includes('q-get'))
 Object.defineProperty(hall,'q',{configurable:true,writable:true,value:paidQ})
 const normalPaid=paidQ[0].paid
 paidQ[0].paid=[0];snap('zero-cost receipt fallback',()=>w.spawn(hall,'worker'))
 const alteredPaid=[0];Object.defineProperty(alteredPaid,'0',{configurable:true,get(){trace.push('paid-get');return 48}})
 paidQ[0].paid=alteredPaid;snap('custom payment accessor fallback',()=>w.spawn(hall,'worker'));assert(!rows.at(-1).trace.includes('paid-get'))
 paidQ[0].paid=normalPaid
 // A fully blocked paid ready-order scan remains pure; this fixture has
 // all-land terrain, so restore it exactly before retrying the same receipt.
 const receipt=hall.q[0],priorStock=w.players[0].stock.slice()
 w.land.fill(0);const blocked=encode(w)
 snap('blocked paid ready exit',()=>w.spawn(hall,'worker'));assert.equal(rows.at(-1).result,null);assert.deepEqual(encode(w),blocked)
 w.land.fill(1)
 snap('same paid ready exit reopened',()=>w.spawn(hall,'worker'));assert(rows.at(-1).result);assert.equal(hall.q[0],receipt);assert.deepEqual(w.players[0].stock,priorStock)
 // Probe and opening routes never depend on a current paid queue.
 snap('probe fallback',()=>w.spawn(hall,'worker',true))
 snap('opening fallback',()=>w.spawn(hall,'worker',false,true))
 return {rows,graph:encode(w)}
}
for(const seats of [4,12]){
 const bytes=encode(fixture(seats)),a=decode(bytes),b=decode(bytes);useSize(a.n)
 assert.deepEqual(customControls(a,true),customControls(b,false))
 console.log('Pass: '+seats+' seats, exact small/large roster and custom filter/queue access, live flags, probe/opening and exit ordering')
}
