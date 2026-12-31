// Game-only civilian freight regression: active routes cannot create an
// off-pavement bypass after losing the road under a moving truck.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World,N,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {plate,paved,linked,freightReport,onRoad} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const order=(w,a,kind,what='',target=null)=>w.command(a.i,{kind,what,ids:[a.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false})
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=4500)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'Timeout '+w.tick)}
const metric=w=>w.results.rows[0].freightDelivered
const empty={truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0}
const paid=(load)=>({...empty,truckTrips:1,truckSteel:load})
function fixture(seats,phase='back',Engine=World,Recorder=Results,Price=price,Cell=cell,Paved=paved){
 const w=new Engine({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,peace:true,era:2,reveal:2,victory:'conquest'},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const a=w.add(0,'market',78,87),b=w.add(0,'market',114,87)
 for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87)
 const worker=w.add(0,'worker',93.5,91.5)
 w.recount();w.results=new Recorder(w)
 const p=w.players[0],before=p.stock.slice(),cost=Price(p,'trade')
 order(w,a,'go','',b);order(w,a,'train','trade')
 assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,before.map((n,i)=>n-(cost[i]||0)))
 run(w,()=>w.owned.some(v=>v.k==='trade'&&v.i===0))
 const u=w.owned.find(v=>v.k==='trade'&&v.i===0),stock=p.stock[2]
 run(w,()=>u.trade?.phase===phase&&u.x>=94&&u.x<98&&Paved(w,Cell(u.x,u.y)))
 assert.equal(p.stock[2],stock);assert.deepEqual(metric(w),empty)
 return {w,p,a,b,u,worker,stock,load:u.trade.load}
}
function paidRepair(w,j,worker){
 const p=w.players[0],before=p.stock.slice(),cost=price(p,'road'),x=j%N,y=j/N|0
 w.command(0,{kind:'build',what:'road',ids:[worker.id],target:cell(x,y),x:(x+.5)*100,y:(y+.5)*100,queue:false})
 assert.deepEqual(p.stock,before.map((n,i)=>n-(cost[i]||0)),'Actual paid road repair, no free placement or double charge')
 return cost
}
function blocked(w,u,j,phase,load,stock,steps=300){
 const pos=[u.x,u.y]
 for(let i=0;i<steps;i++)step(w)
 assert.deepEqual([u.x,u.y],pos,'Active freight moved off-road while blocked')
 assert.equal(u.job,'trade');assert.equal(u.trade.phase,phase);assert.equal(u.trade.load,load);assert(!u.trade.join&&onRoad(u))
 assert(!paved(w,j)&&u.retryAt>w.tick&&u.retryLayout===w.layout&&u.trade.retryRoad===w.roadVersion)
 assert.equal(w.players[0].stock[2],stock);assert.deepEqual(metric(w),empty)
 assert.deepEqual(freightReport(u,0),{home:u.trade.home,partner:{id:u.trade.partner.id,i:u.trade.partner.i},load,value:u.trade.value,phase})
 assert.equal(freightReport(u,1),null)
}
function finishRepair(w,u,worker,a,b,j,stock,load){
 const amount=u.trade.value,cost=paidRepair(w,j,worker)
 assert(!paved(w,j),'Paid plan not immediately paved')
 // While the road is unfinished the truck must keep its exact load/leg.
 for(let t=0;t<4500&&!paved(w,j);t++){step(w);if(!paved(w,j)){assert.equal(u.trade.load,load);assert.equal(w.players[0].stock[2],stock-cost[2])}}
 assert(paved(w,j)&&linked(w,a,b),'Worker actually rebuilt the occupied plate and linked the route')
 run(w,()=>w.players[0].stock[2]>stock-cost[2])
 assert.equal(w.players[0].stock[2],stock-cost[2]+amount);assert.deepEqual(metric(w),paid(amount));assert.equal(u.trade.load,0)
 return amount
}
for(const seats of [2,4,12])for(const phase of ['out','back']){
 const {w,p,a,b,u,worker,stock,load}=fixture(seats,phase),j=plate(cell(u.x,u.y)),section=w.ids[w.fields[j]]
 assert(section?.k==='road'&&section.i===0&&linked(w,a,b))
 order(w,section,'delete');step(w)
 blocked(w,u,j,phase,load,stock)
 assert(!linked(w,a,b))
 const copies=[w,clone(w),decode(encode(w))]
 for(const copy of copies){
  const truck=copy.ids[u.id],builder=copy.ids[worker.id],home=copy.ids[a.id],partner=copy.ids[b.id]
  blocked(copy,truck,j,phase,load,stock,10)
  const amount=finishRepair(copy,truck,builder,home,partner,j,stock,load)
  order(copy,truck,'stop');for(let i=0;i<5;i++)step(copy)
  assert.equal(truck.trade,null);assert.equal(copy.players[0].stock[2],stock-price(copy.players[0],'road')[2]+amount);assert.deepEqual(metric(copy),paid(amount))
 }
 assert.deepEqual(deserialize(encode(copies[0])),deserialize(encode(copies[1])))
 assert.deepEqual(deserialize(encode(copies[0])),deserialize(encode(copies[2])))
 console.log('Pass: '+seats+' seats '+phase+' occupied pavement lost: blocked without pickup/delivery, exact paid repair and one receipt, clone/save identical')
}
{
 const {w,p,a,b,u,worker,stock,load}=fixture(2),j=plate(cell(90,86)),section=w.ids[w.fields[j]]
 assert(plate(cell(u.x,u.y))!==j&&section?.k==='road')
 order(w,section,'delete');for(let i=0;i<400;i++)step(w)
 assert(!linked(w,a,b)&&p.stock[2]===stock&&u.trade.load===load&&u.retryAt>w.tick,'Cut ahead still blocks normally')
 finishRepair(w,u,worker,a,b,j,stock,load)
 order(w,u,'stop');assert.equal(u.trade,null)
 order(w,u,'go','',{x:86.5,y:94.5});run(w,()=>Math.hypot(u.x-86.5,u.y-94.5)<1)
 assert(!paved(w,cell(u.x,u.y)))
 const before=p.stock[2];order(w,u,'go','',b)
 let manualJoin=false
 run(w,()=>{manualJoin ||=u.trade?.phase==='home'&&!!u.trade.join&&!paved(w,cell(u.x,u.y));return u.trade?.load>0})
 assert(manualJoin&&paved(w,cell(u.x,u.y))&&p.stock[2]===before)
 order(w,u,'stop');for(let i=0;i<100;i++)step(w)
 assert.equal(p.stock[2],before);assert.equal(u.trade,null)
 console.log('Pass: ordinary unoccupied cut/paid repair, explicit Stop/offroad move/new homeward assignment and canceled cargo unchanged')
}
const oldBase=process.env.AON_FREIGHT_BASELINE
if(oldBase){
 const url=pathToFileURL(resolve(oldBase)+'/').href
 const old={...(await import(url+'sim.mjs')),...(await import(url+'trade.mjs')),...(await import(url+'results.mjs')),...(await import(url+'roster.mjs')),...(await import(url+'save.mjs'))}
 for(const phase of ['out','back']){
  const {w,u,a,b,worker,stock,load}=fixture(2,phase,old.World,old.Results,old.price,old.cell,old.paved),j=old.plate(old.cell(u.x,u.y)),section=w.ids[w.fields[j]]
  order(w,section,'delete');run(w,()=>u.trade?.join&&!old.paved(w,old.cell(u.x,u.y)),10)
  assert.equal(old.plate(old.cell(u.x,u.y)),j,'True old saved active join still on removed plate')
  const saved=decode(old.encode(w)),truck=saved.ids[u.id]
  assert(truck.trade.join&&truck.trade.phase===phase&&truck.trade.load===load)
  step(saved);blocked(saved,truck,j,phase,load,stock,20)
  finishRepair(saved,truck,saved.ids[worker.id],saved.ids[a.id],saved.ids[b.id],j,stock,load)
  console.log('Pass: true old saved '+phase+' bug join blocks in new engine without cargo/phase loss; paid repair exactly once')
 }
 const {w,u,b,stock}=fixture(2,'back',old.World,old.Results,old.price,old.cell,old.paved)
 order(w,u,'stop');order(w,u,'go','',{x:86.5,y:94.5});run(w,()=>Math.hypot(u.x-86.5,u.y-94.5)<1)
 order(w,u,'go','',b);run(w,()=>u.trade?.phase==='home'&&u.trade.join&&!old.paved(w,old.cell(u.x,u.y)))
 const saved=decode(old.encode(w)),truck=saved.ids[u.id];assert(truck.trade.phase==='home'&&truck.trade.join)
 run(saved,()=>truck.trade?.load>0)
 assert(paved(saved,cell(truck.x,truck.y))&&saved.players[0].stock[2]===stock)
 console.log('Pass: true old saved manual homeward offroad join still reaches pavement and pickup without credit before return')
}
