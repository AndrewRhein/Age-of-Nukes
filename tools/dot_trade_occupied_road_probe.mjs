import assert from 'node:assert/strict'
import {World,N,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {plate,paved,linked,freightReport} from '../engine/trade.mjs'
const order=(w,a,kind,what='',target=null)=>w.command(a.i,{kind,what,ids:[a.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false})
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=4500)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'Timeout '+w.tick)}
function fixture(seats,phase='back'){
 const w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,peace:true,era:2,reveal:2,victory:'conquest'},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.terrain.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const a=w.add(0,'market',78,87),b=w.add(0,'market',114,87)
 for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87)
 const worker=w.add(0,'worker',93.5,91.5)
 w.recount();w.results=new Results(w)
 const p=w.players[0],before=p.stock.slice(),cost=price(p,'trade')
 order(w,a,'go','',b);order(w,a,'train','trade')
 assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,before.map((n,i)=>n-(cost[i]||0)))
 run(w,()=>w.owned.some(v=>v.k==='trade'&&v.i===0))
 const u=w.owned.find(v=>v.k==='trade'&&v.i===0),stock=p.stock[2]
 run(w,()=>u.trade?.phase===phase&&u.x>=94&&u.x<98&&paved(w,cell(u.x,u.y)),4500)
 assert.equal(p.stock[2],stock)
 return {w,p,a,b,u,worker,stock,load:u.trade.load}
}
for(const seats of [2,4,12]){
 const f=fixture(seats),{w,p,a,b,u,stock,load}=f
 const j=plate(cell(u.x,u.y)),section=w.ids[w.fields[j]]
 assert(section?.k==='road'&&section.i===0&&linked(w,a,b)&&paved(w,j))
 const pos=[u.x,u.y],before=w.results.rows[0].freightDelivered
 assert.deepEqual(before,{truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0})
 order(w,section,'delete')
 let offroad=false,join=false,moved=false
 run(w,()=>{offroad ||= !paved(w,cell(u.x,u.y))&&u.job==='trade';join ||= !!u.trade?.join;moved ||=u.move&&!paved(w,cell(u.x,u.y));return p.stock[2]>stock},1600)
 assert(offroad&&join&&moved&&!linked(w,a,b),'Baseline should show active offroad rejoin across disconnected plate')
 assert.equal(p.stock[2],stock+load);assert.equal(w.results.rows[0].freightDelivered.truckTrips,1);assert.equal(w.results.rows[0].freightDelivered.truckSteel,load)
 console.log(seats+' seats occupied plate '+(j%N)+','+(j/N|0)+' deleted at '+pos.map(n=>n.toFixed(2))+'; still disconnected, loaded truck drove offroad and delivered '+load+' Steel, exact paid receipt once')
 // Once parked at home, next outbound on pavement blocks at same missing road.
 for(let i=0;i<400;i++)step(w)
 assert.equal(p.stock[2],stock+load);assert(u.trade&&u.trade.load===0&&u.retryAt>w.tick)
}
for(const seats of [2,4,12]){
 const {w,p,a,b,u,worker,stock}=fixture(seats,'out'),j=plate(cell(u.x,u.y)),section=w.ids[w.fields[j]]
 assert.equal(u.trade.load,0);assert(section?.k==='road'&&linked(w,a,b))
 order(w,section,'delete')
 let moved=false,join=false
 run(w,()=>{moved ||= u.move&&!paved(w,cell(u.x,u.y));join ||= !!u.trade?.join;return u.trade?.load>0},1600)
 const load=u.trade.load
 assert(moved&&join&&!linked(w,a,b)&&p.stock[2]===stock,'Baseline outbound active truck bypasses deleted occupied road, illegally starts cargo pickup')
 for(let i=0;i<400;i++)step(w)
 assert(!linked(w,a,b)&&u.trade.load===load&&u.retryAt>w.tick&&p.stock[2]===stock)
 const cost=price(p,'road'),before=p.stock.slice(),x=j%N,y=j/N|0
 w.command(0,{kind:'build',what:'road',ids:[worker.id],target:cell(x,y),x:(x+.5)*100,y:(y+.5)*100,queue:false})
 assert.deepEqual(p.stock,before.map((n,i)=>n-(cost[i]||0)))
 run(w,()=>p.stock[2]>stock-cost[2])
 assert.equal(p.stock[2],stock-cost[2]+load);assert.equal(w.results.rows[0].freightDelivered.truckTrips,1)
 console.log(seats+' seats outbound occupied road loss: active empty truck offroad bypassed gap and picked up '+load+' Steel while disconnected, return blocked until actual paid repair, then exact one credit.')
}
{
 const {w,p,a,b,u,worker,stock,load}=fixture(2),j=plate(cell(90,86)),section=w.ids[w.fields[j]]
 assert(plate(cell(u.x,u.y))!==j&&section?.k==='road')
 order(w,section,'delete');for(let i=0;i<400;i++)step(w)
 assert(!linked(w,a,b)&&p.stock[2]===stock&&u.trade.load===load&&u.retryAt>w.tick,'Control cut ahead blocks active loaded truck without income')
 const before=p.stock.slice(),cost=price(p,'road')
 const x=j%N,y=j/N|0
 w.command(0,{kind:'build',what:'road',ids:[worker.id],target:cell(x,y),x:(x+.5)*100,y:(y+.5)*100,queue:false})
 assert.deepEqual(p.stock,before.map((n,i)=>n-(cost[i]||0)),'Actual paid road repair')
 run(w,()=>p.stock[2]>stock-cost[2])
 assert(linked(w,a,b));assert.equal(p.stock[2],stock-cost[2]+load);assert.equal(w.results.rows[0].freightDelivered.truckTrips,1)
 console.log('Control: unoccupied cut blocked with cargo retained/no credit; actual paid repair restored road and credited exact original load once.')
 // Intentional new order after manually moving an idle truck off-road
 // preserves supported initial return to pavement, not an automatic bypass.
 order(w,u,'stop');assert.equal(u.trade,null)
 order(w,u,'go','',{x:86.5,y:94.5})
 run(w,()=>Math.hypot(u.x-86.5,u.y-94.5)<1)
 assert(!paved(w,cell(u.x,u.y)))
 order(w,u,'go','',b)
 run(w,()=>u.trade?.load>0)
 assert(paved(w,cell(u.x,u.y))&&u.trade.load===load)
 console.log('Control: explicit offroad movement and new trade order legitimately rejoin intact pavement, no automatic cargo duplication.')
}
console.log('Pass: baseline actual paid civilian freight occupied road-loss bypass and normal disconnected/repair/manual-rejoin controls.')
