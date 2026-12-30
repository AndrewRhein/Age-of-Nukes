// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {Results,marketSummary} from '../engine/results.mjs'
import {brief} from '../engine/dispatch.mjs'
import {startTrade} from '../engine/trade.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import {report as race} from '../engine/prosperity.mjs'

const options={players:Array.from({length:3},(_,i)=>({name:'Seat '+i,civ:3})),seed:301,map:0,size:0,peace:true}
function arena(opts={}){
 const w=new World({...options,...opts},true)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear()
 for(const a of w.owned)w.footprint(a,j=>w.block[j]=a.id)
 w.layoutChanged()
 for(const p of w.players){p.stock.fill(5000);p.taxCarry=0}
 w.recount();w.results=new Results(w)
 return w
}
const cmd=(w,i,u,kind,what='',extra={})=>w.command(i,{kind,what,ids:u?[u.id]:[],x:0,y:0,target:0,...extra})
const step=w=>{w.step();w.results.record(w)}
const sum=a=>a.reduce((x,y)=>x+y,0)
const run=(w,n)=>{while(n--)step(w)}

{
 const w=arena(),[p,q,r]=w.players
 const u=w.add(0,'worker',70.5,70.5)
 const a=w.add(0,'market',78,87),b=w.add(0,'market',114,87)
 const home=w.add(0,'townCenter',60,80),exchange=w.add(0,'townCenter',60,90),unfinished=w.add(0,'townCenter',60,100)
 w.recount()
 // Ordinary paid construction and cancellation use the existing receipt
 // and net recorded spending; the final report must not add refunds.
 const initial=p.stock.slice()
 cmd(w,0,u,'build','home',{x:7500,y:7000})
 const plan=w.owned.find(v=>v.i===0&&v.k==='home'&&v.plan)
 assert(plan&&p.record.spent>0)
 cmd(w,0,plan,'delete')
 assert.equal(p.record.spent,0)
 assert.deepEqual(p.stock,initial)
 cmd(w,0,home,'up','districtHousing')
 cmd(w,0,exchange,'up','districtExchange')
 assert(p.record.spent>0)
 const spent=p.record.spent
 // Commodity buys/sales use real player commands and only update the
 // shared market totals. They are excluded from ordinary income/spend.
 const beforeIncome=p.record.income
 cmd(w,0,a,'up','sell0');cmd(w,0,a,'up','buy1')
 assert.equal(p.record.spent,spent)
 assert.equal(p.record.income,beforeIncome)
 assert.deepEqual(marketSummary(w),{lot:100,bought:[0,1,0,0],sold:[1,0,0,0]})
 const marketCopy=marketSummary(w);marketCopy.bought[1]=999
 assert.equal(w.market.bought[1],1)
 // A real civic relief is credited as recorded income, not a market sale
 // or a manufactured "gathered" amount.
 p.civic={credits:6,carry:0,ready:{}}
 cmd(w,0,p.hq,'up','civicRelief')
 assert.equal(p.record.income,beforeIncome+240)
 assert.equal(sum(w.results.rows[0].income),240)
 run(w,300)
 assert.equal(home.district.left,0);assert.equal(exchange.district.left,0)
 cmd(w,0,unfinished,'up','districtExchange')
 assert(unfinished.district.left>0)
 // Assigned vehicles can be blocked or awaiting a return. Idle ships
 // count in the surviving fleet, not in assigned freight jobs. Dead ones
 // or unfinished town services are not counted at exit.
 const truck=w.add(0,'trade',81,87),idle=w.add(0,'trade',81,92)
 const cargo=w.add(0,'cargo',86,95)
 truck.home=a.id
 assert(startTrade(w,truck,b));assert.equal(truck.job,'trade')
 const dead=w.add(0,'trade',86,85);dead.hp=0
 w.recount()
 const exitScore=w.worth(p)
 assert(exitScore>0)
 assert(!w.results.rows[0].civilian)
 cmd(w,0,null,'giveup')
 step(w)
 assert(p.dead&&w.win===-1)
 const row=w.results.rows[0]
 assert.deepEqual(row.civilian.stock,p.stock)
 assert.equal(row.civilian.spent,p.record.spent)
 assert.equal(row.civilian.freight,3)
 assert.equal(row.civilian.assignedFreight,1)
 assert.equal(row.civilian.civicCredits,p.civic.credits)
 assert.equal(row.civilian.residential,1)
 assert.equal(row.civilian.exchange,1)
 assert.equal(row.total,row.economy+row.army)
 assert.equal(row.workers,1)
 assert(!('report' in brief(w,1)),'Opponent reports exposed while sides still playing')
 const frozen=structuredClone(row)
 assert.notEqual(row.civilian.stock,p.stock)
 const saved=decode(encode(w)),copied=clone(w)
 // Legacy save missing the exit-only field must remain unknown, never
 // retroactively use the post-defeat stockpile.
 const legacy=clone(w);delete legacy.results.rows[0].civilian
 for(const game of [w,saved,copied,legacy]){
  game.godMode(game.players[1],true)
  cmd(game,1,null,'giveup')
  step(game)
  assert.equal(game.win,2)
  if(game===legacy)assert.equal(game.results.rows[0].civilian,undefined)
  else assert.deepEqual(game.results.rows[0],frozen)
  assert(game.results.rows[1].civilian.god)
  assert.equal(game.results.rows[1].civilian.stock,null)
  assert.deepEqual(game.results.rows[2].civilian.stock,game.players[2].stock)
  assert.deepEqual(marketSummary(game),marketSummary(w))
 }
 assert.deepEqual(saved.results.rows,w.results.rows)
 assert.deepEqual(copied.results.rows,w.results.rows)
 // A result is frozen and not a reference to mutable stock.
 w.players[0].stock[0]+=123
 assert.deepEqual(w.results.rows[0],frozen)
}
// Same-time score adjudication must not depend on unspent stock, the
// extra recorder fields, or a rewind that changes the exit side.
{
 const w=arena({players:options.players.slice(0,2),victory:'time',minutes:5})
 w.add(1,'home',70,70);w.recount()
 w.players[0].stock.fill(900000)
 w.tick=w.deadlineTick-1
 const checkpoint=clone(w)
 step(w);assert.equal(w.win,1)
 assert(w.results.rows[1].timeValue>w.results.rows[0].timeValue)
 const restored=decode(encode(checkpoint))
 step(restored);assert.deepEqual(restored.results.rows,w.results.rows)
 const timeline=new Timeline(0,100)
 timeline.add({seat:1,seq:1,nonce:'late',stamp:(checkpoint.tick-3)*100},{kind:'giveup',ids:[]})
 for(const o of timeline.due(checkpoint.tick))checkpoint.command(o.seat,o.c)
 step(checkpoint);assert.equal(checkpoint.win,0)
 assert(checkpoint.results.rows.every(row=>row.timeValue===undefined))
 assert(checkpoint.results.rows.every(row=>row.civilian))
}
assert.equal(marketSummary({market:{bought:[1,2],sold:[0,0,0,0]}}),undefined)
console.log('Pass: frozen exit balances, actual net costs/refunds and civic/freight states, shared market lots, God/legacy unknown, privacy, scoring and deterministic save/clone/rewind')

// Real local bridge: no cross-seat economic snapshots while even an
// eliminated commander waits; final-only summary has actual market lots.
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',String(server.address().port),'econ-results'],{stdio:'inherit'})
const [socket]=await once(server,'connection'),inbox=[]
let wake
createInterface({input:socket}).on('line',line=>{inbox.push(JSON.parse(line));wake?.()})
const send=m=>socket.write(JSON.stringify(m)+'\n')
async function until(test){
 const end=Date.now()+25000
 for(;;){
  while(inbox.length){
   const p=inbox.shift()
   if(p.error)throw Error(p.error)
   if(test(p))return p
  }
  if(Date.now()>end)throw Error('Actual bridge timed out')
  await new Promise(ok=>{wake=ok;setTimeout(ok,100)})
 }
}
const local={op:'solo',name:'Economy',civ:3,map:0,size:0,count:3,mode:0,level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:0,speed:1,seed:711}
const giveup=()=>send({op:'command',data:{kind:'giveup',ids:[]}})
try{
 await until(p=>p.token==='econ-results')
 send(local);await until(p=>p.init)
 let state=await until(p=>'tick' in p)
 assert(!state.results&&!state.report)
 giveup()
 state=await until(p=>p.dead&&p.win===-1)
 assert(!state.results&&!state.report&&!state.marketLots)
 send({...local,count:2,city:true});await until(p=>p.init)
 state=await until(p=>Array.isArray(p.units)&&p.units.some(u=>u[1]==='market'&&u[2]===0))
 const market=state.units.find(u=>u[1]==='market'&&u[2]===0)
 const pay=what=>send({op:'command',data:{kind:'up',what,ids:[market[0]],x:0,y:0,target:0}})
 pay('sell0');pay('buy1')
 const afterTrade=await until(p=>p.stock&&p.stock[0]<state.stock[0]&&p.stock[1]>state.stock[1])
 assert(!afterTrade.results&&!afterTrade.report)
 giveup()
 const final=await until(p=>p.results&&p.win!==-1)
 assert(final.results.rows.every(row=>row.civilian&&Array.isArray(row.civilian.stock)))
 assert.deepEqual(final.results.marketLots,{lot:100,bought:[0,1,0,0],sold:[1,0,0,0]})
 assert.deepEqual(final.results.rows[0].civilian.stock.map(Math.floor),final.stock)
 // A spectator cannot read final report data while the match is live,
 // even after following another seat or trying an unauthorized order.
 send({...local,watch:true,count:3});await until(p=>p.init&&p.watch)
 send({op:'speed',speed:1,pause:true})
 state=await until(p=>'tick' in p&&p.pause)
 assert(!state.results&&!state.report&&!state.marketLots)
 send({op:'follow',seat:2})
 giveup()
 state=await until(p=>'tick' in p&&p.pause)
 assert(!state.dead&&state.win===-1&&!state.results&&!state.report&&!state.marketLots)
 console.log('Pass: actual desktop bridge final-only exit balances, real market totals, eliminated and Watch privacy, and no early opponent reports')
}finally{socket.destroy();server.close();child.kill()}
