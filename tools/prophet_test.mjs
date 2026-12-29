// Actual paid training and local-only authority boundary for a harmless
// original fictional presentation test unit. No effects are game commands.
import assert from 'node:assert/strict'
import {World,types} from '../engine/sim.mjs'
import {nations,builtIn,price} from '../engine/roster.mjs'
import {offered} from '../engine/doctrine.mjs'
const setup={players:[{civ:0,bot:false},{civ:1,bot:false}],seed:198,map:0,size:0,mode:0,peace:true,reveal:2,resources:2,era:1}
const arena=(civ,extra={})=>{
 const w=new World({...setup,players:[{civ,bot:false},{civ:1,bot:false}],...extra},true)
 const p=w.players[0]
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 p.stock.fill(5000)
 const tc=w.add(0,"townCenter",75,75),other=w.add(1,"townCenter",90,90)
 w.recount()
 return {w,p,tc,other}
}
const train=(w,i,tc)=>w.command(i,{kind:"train",what:"prophet",ids:[tc.id],x:0,y:0,target:0,queue:false})
assert(!types.townCenter.train.includes("prophet"))
assert.equal(types.prophet.pop,1)
assert.equal(types.prophet.damage,0)
assert.equal(types.prophet.range,0)
assert.equal(types.prophet.facility,"townCenter")
for(let civ=0;civ<nations.length;civ++){
 assert(offered(civ,"prophet"),nations[civ][0])
 const {w,p,tc,other}=arena(civ)
 assert(w.orders(tc).includes("prophet"),nations[civ][0])
 assert(!w.orders(p.hq).includes("prophet"))
 assert(!w.orders(other).includes("prophet"))
 const before=p.stock.slice(),cost=price(p,"prophet")
 train(w,0,tc)
 assert.equal(tc.q.length,1)
 assert.deepEqual(tc.q[0].paid,cost)
 assert.deepEqual(p.stock,before.map((v,i)=>v-cost[i]))
 train(w,0,tc)
 assert.equal(tc.q.length,1,"The per-seat test-unit limit counts the queue")
 for(let n=0;n<240&&!w.owned.some(u=>u.k==="prophet"&&u.i===0);n++)w.step()
 const prophet=w.owned.find(u=>u.k==="prophet"&&u.i===0)
 assert(prophet&&prophet.hp>0,"Real training failed: "+nations[civ][0])
 const stock=p.stock.slice(),hp=other.hp,fx=w.fx.length
 w.command(0,{kind:"up",what:"testVfx_fireball",ids:[prophet.id],x:9000,y:9000,target:0,queue:false})
 assert.deepEqual(p.stock,stock);assert.equal(other.hp,hp);assert.equal(w.fx.length,fx)
}
for(const extra of [{watch:true},{code:"TEST12"},{city:true},{stress:true},{mode:1},{players:[{civ:0,bot:true},{civ:1,bot:false}]}]){
 const {w,tc}=arena(0,extra)
 assert(!w.orders(tc).includes("prophet"),"A non-test mode exposed the Prophet")
 train(w,0,tc)
 assert.equal(tc.q.length,0)
}
console.log("Pass: every civilization ("+builtIn+" built-in, "+(nations.length-builtIn)+" installed custom) has real paid local Town Center Prophet training, one limit, no AI/online/Watch offer, no game-cast authority")
