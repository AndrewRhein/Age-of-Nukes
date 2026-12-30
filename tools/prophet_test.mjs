// Actual paid training and local-only authority boundary for a harmless
// original fictional local test unit. Unlimited paid recruitment, normal cap.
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
 assert(w.orders(p.hq).includes("prophet"),"Completed own HQ has the same local Prophet offer")
 assert(!w.orders(other).includes("prophet"))
 const before=p.stock.slice(),cost=price(p,"prophet")
 const sites=[tc,p.hq]
 // Enemy and incomplete sites are not legal providers; no paid debit.
 train(w,0,other);assert.equal(other.q.length,0);assert.deepEqual(p.stock,before)
 tc.build=10;assert(!w.orders(tc).includes("prophet"));train(w,0,tc);assert.equal(tc.q.length,0);tc.build=0
 const beforePending=p.pending
 for(const site of sites){
  train(w,0,site)
  assert.equal(site.q.length,1)
  assert.deepEqual(site.q[0].paid,cost)
  train(w,0,site)
  assert.equal(site.q.length,2,"Multiple queued Prophets should be allowed")
 }
 assert.deepEqual(p.stock,before.map((v,i)=>v-cost[i]*4))
 assert.equal(p.pending,beforePending+4)
 // Both facilities use the exact ordinary refund and blocked-exit receipt.
 for(const site of sites){
  const q=site.q[1],old=p.stock.slice()
  w.command(0,{kind:"cancel",what:"",ids:[site.id],x:0,y:0,target:q.serial,queue:false})
  assert.equal(site.q.length,1);assert.deepEqual(p.stock,old.map((v,i)=>v+cost[i]))
  train(w,0,site);assert.equal(site.q.length,2);assert.deepEqual(p.stock,old)
  const receipt=site.q[0],blocked=w.block.slice(),paid=p.stock.slice()
  w.block.fill(1);w.layoutChanged();receipt.left=0;w.stepUnit(site)
  assert.equal(site.q[0],receipt);assert.equal(receipt.left,0);assert.deepEqual(p.stock,paid)
  w.block.set(blocked);w.layoutChanged();w.stepUnit(site)
  assert.equal(site.q.length,1);assert.deepEqual(p.stock,paid)
 }
 const trained=()=>w.owned.filter(u=>u.k==="prophet"&&u.i===0&&u.hp>0)
 for(let n=0;n<240&&trained().length<4;n++)w.step()
 assert.equal(trained().length,4,"Real multiple training failed: "+nations[civ][0])
 assert.deepEqual(new Set(trained().map(u=>u.home)),new Set(sites.map(u=>u.id)))
 const used=p.used
 p.stock.fill(0)
 for(const site of sites){train(w,0,site);assert.equal(site.q.length,0,"Normal supplies still enforced")}
 p.stock.fill(5000);p.cap=p.used
 for(const site of sites){train(w,0,site);assert.equal(site.q.length,0,"Normal population still enforced")}
 assert.equal(p.used,used)
}
for(const extra of [{watch:true},{code:"TEST12"},{city:true},{stress:true},{mode:1},{front:true},{conquest:true},{mode:5},{players:[{civ:0,bot:true},{civ:1,bot:false}]}]){
 const {w,p,tc}=arena(0,extra)
 for(const site of [tc,p.hq]){
  assert(!w.orders(site).includes("prophet"),"A non-test mode exposed the Prophet")
  train(w,0,site);assert.equal(site.q.length,0)
 }
}
console.log("Pass: every civilization ("+builtIn+" built-in, "+(nations.length-builtIn)+" installed custom) has real paid local HQ and Town Center Prophet training, four paid recruits, exact canceled and blocked receipts, ordinary resources/population, no AI/online/Watch offer")
