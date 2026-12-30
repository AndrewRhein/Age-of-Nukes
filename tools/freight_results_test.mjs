// Final-only observer accounting, with genuine paid production and loaded returns.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World,cell} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {brief} from '../engine/dispatch.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'

const empty=()=>({truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0})
const expected=(k,trips,steel)=>({...empty(),...(k==='trade'?{truckTrips:trips,truckSteel:steel}:{shipTrips:trips,shipSteel:steel})})
const order=(w,a,kind,what='',target=null)=>w.command(a.i,{kind,what,ids:[a.id],target:target?.id||0,x:(target?.x||0)*100,y:(target?.y||0)*100,queue:false})
const step=w=>{w.step();w.results.record(w)}
const run=(w,done,max=4500)=>{for(let i=0;i<max;i++){if(done())return;step(w)}assert(done(),'Freight fixture timed out at tick '+w.tick)}
const graph=(world,copy,save)=>{const w=copy(world);for(const row of w.results.rows)delete row.freightDelivered;return deserialize(save(w))}
const metric=w=>w.results.rows[0].freightDelivered
// Only an explicitly selected older recorder can omit the newly added
// market observer (this freight fixture performs no commodity exchanges).
const sameGraphs=(left,right,legacy=false)=>{
 if(legacy&&right.results.rows.every(row=>row.marketExchange===undefined)){
  for(const row of left.results.rows){assert.deepEqual(row.marketExchange,{bought:[0,0,0,0],sold:[0,0,0,0],moneySpent:0,moneyReceived:0});delete row.marketExchange}
 }
 assert.deepEqual(left,right)
}
const equalGraph=(a,b,legacy=false)=>sameGraphs(graph(a,clone,encode),graph(b,clone,encode),legacy)

function arena(seats,k,Engine=World,Recorder=Results,extra={}){
 const room={players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:347,map:0,size:0,peace:true,era:2,reveal:2,victory:'conquest',...extra}
 const w=new Engine(room,true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(k==='trade'?1:0);w.terrain.fill(k==='trade'?1:-9);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock.fill(5000)
 const site=k==='trade'?'market':'port',a=w.add(0,site,78,87),b=w.add(0,site,114,87)
 if(k==='trade')for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87)
 w.recount();w.results=new Recorder(w)
 return {w,a,b}
}
function paidRoute(f,k,Price=price){
 const {w,a,b}=f,p=w.players[0],stock=p.stock.slice(),spent=p.record.spent
 order(w,a,'go','',b);order(w,a,'train',k)
 const cost=Price(p,k)
 assert.deepEqual(a.q[0].paid,cost);assert.deepEqual(p.stock,stock.map((n,i)=>n-(cost[i]||0)));assert.equal(p.record.spent,spent+cost.reduce((n,v)=>n+v,0))
 run(w,()=>w.owned.some(a=>a.k===k&&a.i===0))
 const u=w.owned.find(a=>a.k===k&&a.i===0)
 assert(u.trade&&u.trade.load===0)
 return u
}
const baseline=process.env.AON_FREIGHT_BASELINE?pathToFileURL(resolve(process.env.AON_FREIGHT_BASELINE)+'/').href:null
const old=baseline?{...(await import(baseline+'sim.mjs')),...(await import(baseline+'results.mjs')),...(await import(baseline+'save.mjs')),...(await import(baseline+'clone.mjs')),...(await import(baseline+'roster.mjs'))}:null

for(const seats of [2,4,12])for(const k of ['trade','cargo']){
 const f=arena(seats,k),{w,b}=f,u=paidRoute(f,k),p=w.players[0],stock=p.stock[2]
 assert.deepEqual(metric(w),empty());assert(!brief(w,1).report)
 const prior=old?arena(seats,k,old.World,old.Results):null
 if(prior)paidRoute(prior,k,old.price)
 const checkpoints=()=>{if(prior){while(prior.w.tick<w.tick)step(prior.w);assert.equal(prior.w.tick,w.tick);sameGraphs(graph(w,clone,encode),graph(prior.w,old.clone,old.encode),true)}}
 checkpoints()
 // Genuine pickup never credits, including a saved in-flight cargo.
 run(w,()=>u.trade.load>0);const amount=u.trade.load
 assert(amount>0);assert.equal(p.stock[2],stock);assert.deepEqual(metric(w),empty());assert.equal(w.results.rows[0].income[2],0);checkpoints()
 const loaded=clone(w),saved=decode(encode(w)),legacy=old?decode(old.encode(prior.w)):clone(w)
 for(const row of legacy.results.rows)delete row.freightDelivered
 // Near-home replay, loaded return/recall and empty recall are intentional.
 for(const copy of [w,loaded,saved,legacy]){
  order(copy,copy.ids[b.id],'delete') // Owned partner disappears after legitimate pickup.
  run(copy,()=>copy.players[0].stock[2]>stock)
  assert.equal(copy.players[0].stock[2],stock+amount);assert.equal(copy.results.rows[0].income[2],amount)
  assert.equal(copy.ids[u.id].job,'idle')
  assert.deepEqual(metric(copy),copy===legacy?undefined:expected(k,1,amount))
  for(let i=0;i<5;i++)step(copy)
  assert.equal(copy.players[0].stock[2],stock+amount);assert.deepEqual(metric(copy),copy===legacy?undefined:expected(k,1,amount))
 }
 equalGraph(w,loaded);equalGraph(w,saved);equalGraph(w,legacy,!!old)
 if(prior){order(prior.w,prior.w.ids[prior.b.id],'delete');checkpoints()}
 // Replay the same late command from a pre-return checkpoint. Replaying
 // its original sequence must count the credit once, not twice.
 const replay=decode(encode(w));const finish=copy=>{for(const q of copy.players.slice(1))copy.command(q.id,{kind:'giveup',ids:[]});step(copy);assert.equal(copy.win,0)}
 finish(w);finish(replay);assert.deepEqual(w.results.rows,replay.results.rows)
 assert.deepEqual(metric(w),expected(k,1,amount));assert(w.results.rows.slice(1).every(row=>JSON.stringify(row.freightDelivered)===JSON.stringify(empty())))
 if(prior){finish(prior.w);checkpoints()}
 console.log('Pass: '+seats+' seats '+k+' paid training, pickup/load recall credit once, old save unknown, save/clone and exact gameplay/result graph'+(old?' vs exact prior engine':''))
}
// No delivery means known zero, never free income. Repeat paid routes on
// actual World for cancel, destruction, empty recall and disconnected roads.
for(const k of ['trade','cargo'])for(const action of ['stop','destroy','empty','cut']){
 if(action==='cut'&&k!=='trade')continue
 const f=arena(2,k),{w,b}=f,u=paidRoute(f,k),p=w.players[0],stock=p.stock[2]
 if(action!=='empty')run(w,()=>u.trade.load>0)
 if(action==='stop')order(w,u,'stop')
 else if(action==='destroy')u.hp=0
 else if(action==='empty')order(w,b,'delete')
 else w.ids[w.fields[cell(94,86)]].hp=0
 for(let i=0;i<500;i++)step(w)
 assert.equal(p.stock[2],stock);assert.equal(w.results.rows[0].income[2],0);assert.deepEqual(metric(w),empty())
 if(action==='cut'){
  assert(u.trade.load>0);w.add(0,'road',95,87)
  run(w,()=>p.stock[2]>stock);assert.deepEqual(metric(w),expected(k,1,p.stock[2]-stock))
 }
}
{
 const f=arena(2,'trade'),{w,a,b}=f,u=paidRoute(f,'trade'),p=w.players[0],stock=p.stock[2]
 run(w,()=>u.trade.load>0);const amount=u.trade.load,checkpoint=clone(w),tick=w.tick
 // Timeline delivers the same actual command after restoring a checkpoint.
 const tl=new Timeline(0,100);tl.add({seat:0,seq:1,nonce:'recall',stamp:(tick-3)*100},{kind:'delete',ids:[b.id]})
 const play=copy=>{tl.rewind(tick);for(const o of tl.due(tick))copy.command(o.seat,o.c);run(copy,()=>copy.players[0].stock[2]>stock)}
 play(w);play(checkpoint);assert.deepEqual(metric(w),expected('trade',1,amount));assert.deepEqual(metric(w),metric(checkpoint));equalGraph(w,checkpoint)
 checkpoint.results=new Results(checkpoint);assert.equal(metric(checkpoint),undefined)
 console.log('Pass: canceled/destroyed/empty/blocked freight never earns; loaded repair, timeline rewind and incomplete midgame recorder')
}

// Raw actual TCP scenario play: no result fields while a route is loaded
// or credited. The ordinary economy_results gate separately tests an early
// eliminated commander. This fixture is authored using legal ordinary assets, not injected state.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'freight-results'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),90000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const noResults=p=>assert(!p.results&&!p.report&&!Object.hasOwn(p,'freightDelivered'),'End-only accounting exposed')
 const s={format:'age-of-nukes-scenario',version:2,name:'Freight accounting',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[5000,5000,5000,5000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:null,era:null,start:[140,140]}],terrain:Array.from({length:17},(_,i)=>[70,100+i,38,'deep-water']),resources:[],removals:[],sites:[[0,'market',78,87],[0,'market',94,87],...Array.from({length:6},(_,i)=>[0,'road',80+i*2,86]),[0,'port',78,99],[0,'port',94,99]],units:[[0,'trade',80,86],[0,'cargo',79,108]],triggers:null}
 await read(p=>p.token==='freight-results')
 send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Author',requestId:1})
 const init=await read(p=>p.init);assert.equal(init.scenarioVersion,2)
 const before=await read(p=>Array.isArray(p.units)&&p.units.some(u=>u[1]==='trade'));noResults(before)
 const u=before.units.find(u=>u[1]==='trade'&&u[2]===0),markets=before.units.filter(u=>u[1]==='market'&&u[2]===0),b=markets.at(-1)
 assert.equal(markets.length,2)
 send({op:'command',data:{kind:'go',ids:[u[0]],target:b[0],x:9400,y:8800}})
 const paid=await read(p=>{if(p.tick!==undefined&&p.win===-1)noResults(p);return p.stock?.[2]>before.stock[2]})
 assert(paid.stock[2]>before.stock[2]);noResults(paid)
 send({op:'command',data:{kind:'stop',ids:[u[0]]}})
 const ship=before.units.find(u=>u[1]==='cargo'&&u[2]===0),ports=before.units.filter(u=>u[1]==='port'&&u[2]===0),partner=ports.at(-1)
 assert(ship&&ports.length===2)
 send({op:'command',data:{kind:'go',ids:[ship[0]],target:partner[0],x:9500,y:10000}})
 const seaPaid=await read(p=>{if(p.tick!==undefined&&p.win===-1)noResults(p);return p.stock?.[2]>paid.stock[2]})
 assert(seaPaid.stock[2]>paid.stock[2]);noResults(seaPaid)
 send({op:'speed',speed:2,pause:true});send({op:'command',data:{kind:'giveup',ids:[]}});send({op:'speed',speed:2,pause:false})
 const final=await read(p=>p.results&&p.win!==-1)
 const credited=final.stock[2]-before.stock[2]
 assert(credited>0);assert(final.results.rows[0].freightDelivered.truckTrips>0)
 const totals=final.results.rows[0].freightDelivered
 assert.equal(totals.truckSteel,paid.stock[2]-before.stock[2]);assert.equal(totals.shipSteel,final.stock[2]-paid.stock[2]);assert(totals.shipTrips>0)
 assert.equal(totals.truckSteel+totals.shipSteel,credited)
 assert.equal(final.results.rows[0].income[2],credited)
 assert.deepEqual(final.results.rows[1].freightDelivered,empty())
 socket.end()
 console.log('Pass: raw actual authored TCP mixed truck/ship freight remains private until final, real credited Steel segregated by mode')
}finally{clearTimeout(timer);child.kill();server.close()}
