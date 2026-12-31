import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World,types,price,builtIn,nations,queuePrice,useSize} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'

// Peaceful controlled economy, identical layouts; no opponents or gameplay
// actions influence resource collection. Amounts are fictional game resources.
function arena(civ=0,farmers=0){
 const w=new World({players:[{civ,bot:false},{civ:0,bot:false}],seed:301,map:0})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 const p=w.players[0];p.stock.fill(0);w.add(0,'farm',100,100)
 for(let i=0;i<4;i++)w.add(0,'home',65+(i%4)*3,65+Math.floor(i/4)*3)
 const camp=w.add(0,'camp',65,95)
 for(let i=0;i<farmers;i++){
  const x=104+(i%4)*5,y=96+Math.floor(i/4)*5
  const f=w.add(0,'field',x,y),u=w.add(0,'worker',x-1,y+.5)
  w.order(u,f.x,f.y,f)
 }
 w.recount()
 return {w,p,camp}
}
const train=(w,camp)=>w.command(0,{kind:'train',ids:[camp.id],what:'rifle'})
const cancel=(w,camp,serial)=>w.command(0,{kind:'cancel',ids:[camp.id],target:serial})
const run=(w,n)=>{useSize(w.n);while(n--)w.step()}
assert.equal(types.rifle.squad,15);assert.equal(types.rifle.pop,10);assert.equal(types.rifle.time,18)
for(let civ=0;civ<builtIn;civ++){
 const {w,p,camp}=arena(civ),quote=price(p,'rifle')
 const discount=nations[civ][0]==='China'?.8:1
 const legacy=[315,0,0,0,25].map(n=>Math.round(n*discount))
 assert.deepEqual(quote,[260,0,0,0,25].map(n=>Math.round(n*discount)))
 // New paid receipt, exact cancellation and no duplicate refund.
 p.stock.fill(1000);const stock=p.stock.slice();train(w,camp)
 let q=camp.q[0];assert(q);assert.deepEqual(q.paid,quote)
 assert.equal(p.pending,10)
 assert.deepEqual(p.stock,stock.map((n,i)=>n-(quote[i]||0)))
 cancel(w,camp,q.serial);cancel(w,camp,q.serial)
 assert.deepEqual(p.stock,stock);assert.equal(p.pending,0)
 // A real old paid receipt, and an old order that predates receipts.
 train(w,camp);train(w,camp);assert.equal(camp.q.length,2)
 const [oldPaid,oldBare]=camp.q
 oldPaid.paid=legacy.slice();delete oldBare.paid
 p.stock=stock.map((n,i)=>n-2*(legacy[i]||0))
 const saved=decode(encode(w)),savedCamp=saved.ids[camp.id]
 assert.deepEqual(queuePrice(saved.players[0],savedCamp.q[1]),legacy)
 cancel(saved,savedCamp,oldBare.serial);cancel(saved,savedCamp,oldPaid.serial)
 assert.deepEqual(saved.players[0].stock,stock)
}
// Mature peaceful economies, five minutes, identical real harvest fixture.
for(const [farmers,food,expected] of [[4,227.5,0],[8,455,1],[16,875,3]]){
 const {w,p,camp}=arena(0,farmers);run(w,3000)
 assert.equal(p.stock[0],food)
 assert.equal(p.stock[4],600)
 assert.equal(p.cap,46);assert.equal(p.used,farmers)
 const stock=p.stock.slice(),quote=price(p,'rifle')
 for(let i=0;i<10;i++)train(w,camp)
 assert.equal(camp.q.length,expected);assert.equal(p.pending,expected*10)
 assert.deepEqual(p.stock,stock.map((n,i)=>n-expected*(quote[i]||0)))
 assert(p.stock.every(v=>v>=0));assert(p.used+p.pending<=p.cap)
 for(const q of camp.q)assert.deepEqual(q.paid,quote)
 if(expected){
  const restored=decode(encode(w)),copied=clone(w)
  for(const match of [w,restored,copied])run(match,types.rifle.time*10+10)
  assert.deepEqual(deserialize(encode(w)),deserialize(encode(restored)))
  assert.deepEqual(deserialize(encode(w)),deserialize(encode(copied)))
  assert.equal(w.owned.filter(u=>u.k==='rifle'&&u.i===0).length,15)
 }
 console.log('Budget',farmers,'farmers',food,'food after five minutes:',expected,'paid squad orders')
}
console.log('Pass: measured peaceful rifle order affordability, national quotes, paid and legacy refunds, cap and deterministic save/clone continuation')
