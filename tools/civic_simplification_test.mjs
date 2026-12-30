// New default entry points must not offer or execute the retired options.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {dropFor} from '../engine/economy.mjs'
import {COST} from '../engine/depot_annex.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
// No developer review opt-in is allowed here.
delete process.env.AON_TEST_CIVIC_REVIEW
const setup={map:0,seed:72,size:0,mode:0,players:[{name:'A',civ:3},{name:'B',civ:3}],peace:true,era:1}
const command=(w,u,what,kind='up',target=0)=>w.command(0,{kind,what,ids:[u.id],x:0,y:0,target,queue:false,attack:false})
const w=new World(setup,true),p=w.players[0]
p.stock.fill(3000);p.civic={credits:8,carry:0,ready:{}}
const farm=w.add(0,'farm',78,78),center=w.add(0,'townCenter',85,85),house=w.add(0,'home',88,88)
house.hp=house.max/2;w.recount()
const stock=p.stock.slice(),workerCount=()=>w.owned.filter(u=>u.i===0&&u.k==='worker').length,count=workerCount(),hp=house.hp
for(const k of ['civicRelief','civicSettlers','civicRenewal','repeatWorkers'])command(w,p.hq,k,'up',25)
for(const k of ['districtHousing','districtExchange','districtCancel'])command(w,center,k)
for(const k of ['annexFood','annexTimber','annexSteel','annexCancel'])command(w,farm,k)
assert.deepEqual(p.stock,stock);assert.equal(workerCount(),count);assert.equal(house.hp,hp)
assert.equal(p.civic.credits,8);assert(!p.hq.repeatWorkers&&!center.district&&!farm.depotAnnex)
const worker=w.owned.find(u=>u.i===0&&u.k==='worker')
assert(dropFor(worker,farm,0)&&!dropFor(worker,farm,1)&&!dropFor(worker,farm,2))
// Credits are not earned, even by a computer. Ordinary paid worker orders still work.
const fresh=new World({...setup,players:[setup.players[0],{...setup.players[1],bot:true}]}),q=fresh.players[0]
for(let i=0;i<610;i++)fresh.step()
assert.equal(q.civic?.credits??0,0);assert.equal(fresh.players[1].civic?.credits??0,0)
command(w,p.hq,'worker','train');assert.equal(p.hq.q[0].k,'worker')
const queue=structuredClone(p.hq.q)
// Simulate paid legacy state and verify migration is exact and idempotent.
p.hq.repeatWorkers={owner:0,target:25,status:'Checking next recruitment tick'}
farm.depotAnnex={kind:'annexTimber',left:0,paid:Array.from(COST)}
const paid=Array.from(COST);paid.forEach((v,r)=>{p.stock[r]-=v;p.record.spent+=v})
const before=p.stock.slice(),spent=p.record.spent
worker.cargo=17.5;worker.carry=1;worker.job='return';worker.target=farm.id
const original=clone(w),restored=decode(encode(w)),rp=restored.players[0],rf=restored.ids[farm.id],rw=restored.ids[worker.id]
assert(original.ids[farm.id].depotAnnex&&original.players[0].hq.repeatWorkers)
assert(!rf.depotAnnex&&!rp.hq.repeatWorkers);assert.deepEqual(rp.hq.q,queue)
assert.deepEqual(rp.stock,before.map((v,r)=>v+paid[r]));assert.equal(rp.record.spent,spent-paid.reduce((a,b)=>a+b,0))
assert(!dropFor(rw,rf,1));assert.equal(rw.cargo,17.5)
restored.work(rw);assert.equal(rw.cargo,17.5);assert.notEqual(rw.target,rf.id)
const twice=decode(encode(restored));assert.deepEqual(twice.players[0].stock,rp.stock);assert.equal(twice.players[0].record.spent,rp.record.spent)
// Existing paid and free installations while God mode is active refund the real stock only.
const g=new World(setup,true),gp=g.players[0],paidCamp=g.add(0,'farm',80,80),freeCamp=g.add(0,'mine',83,83)
gp.stock.fill(1000);paidCamp.depotAnnex={kind:'annexTimber',left:100,paid:Array.from(COST)}
COST.forEach((v,r)=>{gp.stock[r]-=v;gp.record.spent+=v})
g.godMode(gp,true);freeCamp.depotAnnex={kind:'annexFood',left:1,paid:[0,0,0,0,0]}
const gv=decode(encode(g)),gvp=gv.players[0];assert(!gv.ids[paidCamp.id].depotAnnex&&!gv.ids[freeCamp.id].depotAnnex)
assert.deepEqual(gvp.savedStock,[1000,1000,1000,1000,1000]);assert.equal(gvp.record.spent,0)
// Actual desktop bridge: default session lacks the capabilities and stale client
// packets cannot activate them, while a normal worker can still be paid for.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'civics-off'],{stdio:'inherit'})
const timer=setTimeout(()=>{child.kill();throw Error('Default civic bridge timed out')},25000)
try{
 const [socket]=await once(server,'connection'),input=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=m=>socket.write(JSON.stringify(m)+'\n')
 const read=async check=>{for(;;){const m=await input.next();assert(!m.done);const v=JSON.parse(m.value);assert(!v.error,v.error);if(check(v))return v}}
 await read(p=>p.token==='civics-off')
 send({op:'solo',name:'Default civil economy',civ:3,level:0,map:0,size:0,count:2})
 const init=await read(p=>p.init);assert(!init.civicReview&&!init.depotAnnex);assert(init.housingPlanner&&init.invoker)
 send({op:'speed',speed:1,pause:true});let frame=await read(p=>p.pause&&p.units)
 assert(!('civic' in frame));const hq=frame.units.find(u=>u[1]==='hq'&&u[2]===0);assert(hq&&!hq[34]?.repeat)
 const initial=frame.stock.slice(),cmd=(kind,what,target=0)=>send({op:'command',data:{kind,what,ids:[hq[0]],x:0,y:0,target}})
 for(const k of ['civicRelief','civicSettlers','civicRenewal','repeatWorkers'])cmd('up',k,25)
 send({op:'speed',speed:1,pause:true});frame=await read(p=>p.pause&&p.units)
 assert.deepEqual(frame.stock,initial);assert(!('civic'in frame));assert(!frame.units.find(u=>u[0]===hq[0])[34]?.repeat)
 cmd('train','worker');frame=await read(p=>p.units?.some(u=>u[0]===hq[0]&&u[18].some(q=>q[0]==='worker')))
 assert(frame.stock[0]<initial[0]);socket.destroy()
}finally{clearTimeout(timer);child.kill();server.close()}
console.log('Pass: default World and desktop bridge reject retired civics; ordinary recruitment and default drop-offs, exact one-time save migration, cargo rerouting, paid queues retained')
