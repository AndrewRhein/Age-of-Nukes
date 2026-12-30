// Actual successful commodity transactions: paid/received amounts, lots,
// standing policies, final-only report and observer-free gameplay parity.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World} from '../engine/sim.mjs'
import {Results,marketSummary} from '../engine/results.mjs'
import {quote,proceeds,LOT} from '../engine/market.mjs'
import {brief} from '../engine/dispatch.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const empty=()=>({bought:[0,0,0,0],sold:[0,0,0,0],moneySpent:0,moneyReceived:0})
const stock=w=>w.players.map(p=>p.stock.slice())
const metrics=w=>w.results.rows.map(r=>r.marketExchange)
const order=(w,i,a,what,queue=false)=>w.command(i,{kind:'up',ids:[a.id],what,x:0,y:0,target:0,queue})
const step=(w,n=1)=>{while(n--){w.step();w.results.record(w)}}
const normalized=(w,copy,save)=>{const c=copy(w);for(const row of c.results.rows)delete row.marketExchange;return deserialize(save(c))}
// This fixture never sends a freight order. Only an explicitly selected
// prior recorder may legitimately lack the other new freight observer.
const sameGraphs=(left,right,legacy=false)=>{
 if(legacy&&right.results.rows.every(row=>row.freightDelivered===undefined)){
  for(const row of left.results.rows){assert.deepEqual(row.freightDelivered,{truckTrips:0,truckSteel:0,shipTrips:0,shipSteel:0});delete row.freightDelivered}
 }
 assert.deepEqual(left,right)
}
const equalGraph=(a,b,legacy=false)=>sameGraphs(normalized(a,clone,encode),normalized(b,clone,encode),legacy)
function arena(seats,Engine=World,Recorder=Results){
 const w=new Engine({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed:41,map:0,size:0,peace:true,victory:'conquest'},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]));w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(const p of w.players){p.stock=[1000,1000,1000,1000,5000];p.taxCarry=0}
 const markets=w.players.map((p,i)=>w.add(i,'market',60+i%4*20,70+(i/4|0)*20))
 w.recount();w.results=new Recorder(w);return {w,markets}
}
const baseline=process.env.AON_MARKET_BASELINE?pathToFileURL(resolve(process.env.AON_MARKET_BASELINE)+'/').href:null
const old=baseline?{...(await import(baseline+'sim.mjs')),...(await import(baseline+'results.mjs')),...(await import(baseline+'save.mjs')),...(await import(baseline+'clone.mjs'))}:null
function receipt(expect,i,before,after,r,sell){
 const lots=Math.abs(after[r]-before[r])/LOT,delta=sell?after[4]-before[4]:before[4]-after[4]
 assert(Number.isSafeInteger(lots)&&lots>=0);assert(delta>=0)
 if(lots===0)assert.equal(delta,0)
 if(sell){expect[i].sold[r]+=lots;expect[i].moneyReceived+=delta}
 else{expect[i].bought[r]+=lots;expect[i].moneySpent+=delta}
 return {lots,delta}
}
function checkSummary(w,expect){
 const m=marketSummary(w)
 for(let r=0;r<4;r++){
  assert.equal(m.bought[r],expect.reduce((n,e)=>n+e.bought[r],0))
  assert.equal(m.sold[r],expect.reduce((n,e)=>n+e.sold[r],0))
 }
}
for(const seats of [2,4,12]){
 const current=arena(seats),{w,markets}=current,reference=old&&arena(seats,old.World,old.Results)
 const expect=w.players.map(empty),checkpoint=()=>{
  assert.deepEqual(metrics(w),expect);checkSummary(w,expect)
  assert(w.results.rows.every(r=>r.income.slice(0,4).every(n=>n===0)))
  assert(w.players.every(p=>p.record.spent===0&&p.record.income===w.results.rows[p.id].income[4]))
  if(reference)sameGraphs(normalized(w,clone,encode),normalized(reference.w,old.clone,old.encode),true)
 }
 const both=fn=>{fn(current);if(reference)fn(reference)}
 const transact=(i,r,sell,queued=false)=>{
  const before=w.players[i].stock.slice()
  both(({w,markets})=>order(w,i,markets[i],(sell?'sell':'buy')+r,queued))
  return receipt(expect,i,before,w.players[i].stock,r,sell)
 }
 // Genuine dynamic Shift lots: every paid lot changes shared prices and
 // national proceeds. Ordinary single transactions use the same entry.
 for(let i=0;i<seats;i++){
  const first=quote(w.market,2).buy
  const buy=transact(i,2,false,true);assert.equal(buy.lots,5);assert(buy.delta>=first*5)
  const q=quote(w.market,2).sell,at=proceeds(w.players[i],q)
  const sold=transact(i,2,true,true);assert.equal(sold.lots,5);assert(sold.delta<=at*5)
  assert.equal(transact(i,1,false).lots,1)
  assert.equal(transact(i,1,true).lots,1)
 }
 checkpoint()
 // No funds/goods or unauthorized market: neither lots nor Money are
 // fabricated. A partial Shift buy books only the two affordable lots.
 both(({w})=>{w.players[0].stock[4]=0;w.players[0].stock[0]=0})
 assert.equal(transact(0,1,false,true).lots,0);assert.equal(transact(0,0,true,true).lots,0)
 both(({w,markets})=>{order(w,0,markets[1],'buy2',true);order(w,0,w.players[0].hq,'sell1',true)})
 const quoteNow=quote(w.market,1).buy
 both(({w})=>{w.players[0].stock[4]=quoteNow*2+20})
 const partial=transact(0,1,false,true);assert.equal(partial.lots,2)
 checkpoint()
 // Real standing sell policy, then mutually exclusive standing purchase
 // policy. Exact receipt calculations are independent of new counters.
 both(({w,markets})=>{for(const p of w.players){p.stock[0]=700;p.stock[4]=5000;order(w,p.id,markets[p.id],'reserve0')}})
 const balances=()=>({stocks:stock(w),income:w.results.rows.map(r=>r.income[4])})
 const standingReceipt=(b,sell)=>{for(const p of w.players){const after=p.stock.slice();after[4]-=w.results.rows[p.id].income[4]-b.income[p.id];assert.equal(receipt(expect,p.id,b.stocks[p.id],after,0,sell).lots,1)}}
 let before=balances();both(({w})=>step(w,50));standingReceipt(before,true)
 checkpoint()
 both(({w,markets})=>{for(const p of w.players){p.stock[0]=450;order(w,p.id,markets[p.id],'restock0')}})
 before=balances();both(({w})=>step(w,50));standingReceipt(before,false)
 checkpoint()
 // Checkpoint before another real standing buy. Restored old recorder
 // cannot know earlier receipts; do not fabricate a partial match total.
 both(({w})=>{for(const p of w.players)p.stock[0]=400})
 const saved=decode(encode(w)),copied=clone(w),legacy=reference?decode(old.encode(reference.w)):clone(w)
 for(const row of legacy.results.rows)delete row.marketExchange
 before=balances();both(({w})=>step(w,50));step(saved,50);step(copied,50);step(legacy,50);standingReceipt(before,false)
 checkpoint();assert.deepEqual(metrics(saved),expect);assert.deepEqual(metrics(copied),expect);assert(metrics(legacy).every(v=>v===undefined))
 equalGraph(w,saved);equalGraph(w,copied);equalGraph(w,legacy,!!reference)
 // Finish all but the surviving seat. Existing final aggregates are
 // unchanged; no extra income/spend from these commodity exchanges.
 const finish=game=>{for(const p of game.players.slice(1))game.command(p.id,{kind:'giveup',ids:[]});step(game);assert.equal(game.win,0)}
 assert(!brief(w,1).report)
 finish(w);finish(saved);finish(copied);finish(legacy);if(reference)finish(reference.w)
 checkpoint();assert.deepEqual(w.results.rows,saved.results.rows);assert.deepEqual(w.results.rows,copied.results.rows);assert(metrics(legacy).every(v=>v===undefined));equalGraph(w,legacy,!!reference)
 console.log('Pass: '+seats+' seats actual manual/standing buy/sell, dynamic quote, partial/rejected fill, exact observer-free gameplay graph, save/clone/legacy unknown'+(old?' and exact prior source':''))
}
{
 const {w,markets}=arena(2),p=w.players[0],before=p.stock.slice(),copy=clone(w),tick=w.tick
 const tl=new Timeline(0,100);tl.add({seat:0,seq:1,nonce:'market',stamp:0},{kind:'up',ids:[markets[0].id],what:'buy2',queue:true})
 const play=game=>{tl.rewind(tick);while(game.tick<7){for(const o of tl.due(game.tick))game.command(o.seat,o.c);step(game)}}
 play(w);play(copy);assert.equal(metrics(w)[0].bought[2],5);assert.equal(metrics(w)[0].moneySpent,before[4]+w.results.rows[0].income[4]-p.stock[4]);assert.deepEqual(w.results.rows,copy.results.rows);equalGraph(w,copy)
 copy.results=new Results(copy);assert(metrics(copy).every(v=>v===undefined))
 console.log('Pass: timeline replay books paid market order once; midgame recorder remains unknown')
}
// Actual desktop TCP from legal ordinary authored markets. No final
// result while the match is active; both manual and standing receipts.
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'market-results'],{stdio:'inherit'})
const timer=setTimeout(()=>child.kill(),60000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const read=async check=>{for(;;){const r=await it.next();if(r.done)throw Error('Bridge timed out');const p=JSON.parse(r.value);if(p.error&&!p.scenario_result)throw Error(p.error);if(p.tick!==undefined&&p.win===-1)assert(!p.results&&!p.report&&!Object.hasOwn(p,'marketExchange'));if(check(p))return p}}
 const send=p=>socket.write(JSON.stringify(p)+'\n')
 const s={format:'age-of-nukes-scenario',version:2,name:'Market cash flow',description:'',tags:[],template:{map:'heartland',size:'small',seed:0,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:200,victory:'conquest',minutes:30,reveal:2,speed:2},seats:[{civ:'builtin:france',team:0,color:0,bot:false,stock:[700,1000,1000,1000,5000],era:null,start:[40,40]},{civ:'builtin:united-states',team:0,color:1,bot:false,stock:[1000,1000,1000,1000,5000],era:null,start:[140,140]}],terrain:[],resources:[],removals:[],sites:[[0,'market',78,87]],units:[],triggers:null}
 await read(p=>p.token==='market-results')
 send({op:'scenario_play',scenario:s,watch:false,seat:0,name:'Author',requestId:1})
 await read(p=>p.init)
 const before=await read(p=>Array.isArray(p.units)&&p.units.some(u=>u[1]==='market'&&u[2]===0)),a=before.units.find(u=>u[1]==='market'&&u[2]===0)
 const command=(what,queue=false)=>send({op:'command',data:{kind:'up',ids:[a[0]],what,x:0,y:0,target:0,queue}})
 command('buy2',true)
 const bought=await read(p=>p.stock?.[2]===before.stock[2]+500);command('reserve0')
 const sold=await read(p=>p.stock?.[0]===before.stock[0]-100)
 send({op:'command',data:{kind:'giveup',ids:[]}})
 const final=await read(p=>p.results&&p.win!==-1)
 const totals=final.results.rows[0].marketExchange
 assert.deepEqual(totals,{bought:[0,0,5,0],sold:[1,0,0,0],moneySpent:before.stock[4]-bought.stock[4],moneyReceived:sold.stock[4]-bought.stock[4]-final.results.rows[0].income[4]})
 assert.deepEqual(final.results.rows[1].marketExchange,empty());assert.equal(final.stock[4],before.stock[4]+final.results.rows[0].income[4]-totals.moneySpent+totals.moneyReceived);assert.equal(final.results.rows[0].civilian.spent,0)
 assert.deepEqual(final.results.marketLots,{lot:100,bought:[0,0,5,0],sold:[1,0,0,0]})
 socket.end();console.log('Pass: real native TCP manual and standing market cash flow hidden until final')
}finally{clearTimeout(timer);child.kill();server.close()}
