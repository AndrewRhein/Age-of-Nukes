import assert from 'node:assert/strict'
import {World,N,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {plate,paved,linked,freightReport} from '../engine/trade.mjs'
const order=(w,a,kind,what='',target=null)=>w.command(a.i,{kind,what,ids:[a.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false})
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=6500)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'Timeout '+w.tick)}
const noCredit={truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0}
function fixture(k,seats=2){
 const land=k==='trade',w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,peace:true,era:2,reveal:2,victory:'conquest'},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(land?1:0);w.terrain.fill(land?1:-9);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const site=land?'market':'port',a=w.add(0,site,78,87),b=w.add(0,site,114,87),c=w.add(0,site,150,87)
 if(land){for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87);for(let x=116;x<=146;x+=2)w.add(0,'road',x+1,87)}
 w.recount();w.results=new Results(w)
 const p=w.players[0],stock0=p.stock.slice(),cost=price(p,k)
 order(w,a,'go','',b);order(w,a,'train',k)
 assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,stock0.map((n,i)=>n-(cost[i]||0)))
 run(w,()=>w.owned.some(o=>o.k===k&&o.i===0))
 const u=w.owned.find(o=>o.k===k&&o.i===0),stock=p.stock[2]
 run(w,()=>u.trade?.phase==='back'&&u.trade.load>0)
 assert.equal(p.stock[2],stock);assert.deepEqual(w.results.rows[0].freightDelivered,noCredit)
 return {w,p,a,b,c,u,stock,load:u.trade.load}
}
for(const k of ['trade','cargo'])for(const seats of [2,4,12]){
 const {w,p,a,b,c,u,stock,load}=fixture(k,seats)
 const old=freightReport(u,0);assert.equal(old.partner.id,b.id);assert.equal(old.home,a.id);assert.equal(old.load,load)
 order(w,u,'go','',b)
 assert.deepEqual(freightReport(u,0),{...old,load:0,phase:'home'},'Baseline repeated exact partner order resets cargo while route endpoints unchanged')
 assert.equal(p.stock[2],stock);assert.deepEqual(w.results.rows[0].freightDelivered,noCredit)
 console.log(seats+' seat '+k+' same partner '+b.id+' clicked on loaded return: cargo '+load+' -> 0, same endpoints, phase back -> home, no delivery credit.')
 run(w,()=>u.trade?.load===load)
 order(w,u,'go','',c)
 assert.equal(u.trade.load,0);assert.equal(u.trade.partner.id,c.id);assert.equal(u.trade.phase,'home');assert.equal(p.stock[2],stock)
 // Different partner is a genuinely new route; canceled load does not pay.
 order(w,u,'stop');for(let i=0;i<200;i++)step(w)
 assert.equal(u.job,'idle');assert.equal(u.trade,null);assert.equal(p.stock[2],stock);assert.deepEqual(w.results.rows[0].freightDelivered,noCredit)
}
{
 const {w,p,a,b,u,stock,load}=fixture('trade')
 run(w,()=>u.x>=94&&u.x<98&&paved(w,cell(u.x,u.y)))
 const j=plate(cell(u.x,u.y)),road=w.ids[w.fields[j]]
 order(w,road,'delete');for(let i=0;i<100;i++)step(w)
 assert(!linked(w,a,b)&&u.retryAt>w.tick&&u.trade.load===load&&u.trade.phase==='back'&&p.stock[2]===stock)
 const prior=freightReport(u,0);order(w,u,'go','',b)
 assert.equal(u.trade.load,0);assert.equal(u.trade.phase,'home');assert.equal(u.trade.partner.id,prior.partner.id);assert.equal(p.stock[2],stock);assert.deepEqual(w.results.rows[0].freightDelivered,noCredit)
 console.log('Blocked loaded truck: repeating same partner rather than Stop forfeits original load and restarts home, no receipt.')
}
{
 const {w,p,a,b,u,stock,load}=fixture('cargo')
 // Controlled game-map path obstruction: a full land strip across the
 // authored water fixture leaves the returning civilian vessel in a
 // disconnected water component. No injected cargo/route flags.
 for(let y=0;y<N;y++){const j=94+y*N;w.land[j]=1;w.terrain[j]=1}
 w.layoutChanged();for(let i=0;i<500;i++)step(w)
 assert(u.trade?.phase==='back'&&u.trade.load===load&&u.retryAt>w.tick&&p.stock[2]===stock,'Actual returning vessel path blocked across altered map geometry')
 const prior=freightReport(u,0);order(w,u,'go','',b)
 assert.equal(u.trade.load,0);assert.equal(u.trade.phase,'home');assert.equal(u.trade.partner.id,prior.partner.id);assert.equal(p.stock[2],stock);assert.deepEqual(w.results.rows[0].freightDelivered,noCredit)
 console.log('Blocked loaded vessel in controlled disconnected water geometry: repeating same partner forfeits original load/restarts home, no receipt.')
}
for(const k of ['trade','cargo']){
 const {w,p,u,stock,load}=fixture(k)
 run(w,()=>p.stock[2]>stock)
 assert.equal(p.stock[2],stock+load)
 const result=w.results.rows[0].freightDelivered
 assert.equal(k==='trade'?result.truckTrips:result.shipTrips,1);assert.equal(k==='trade'?result.truckSteel:result.shipSteel,load)
 console.log('Control '+k+' uninterrupted exact real '+load+' Steel one receipt.')
}
console.log('Pass: baseline paid civilian freight same-route reissue discards actual load on truck/vessel, true retarget/Stop and uninterrupted controls.')
