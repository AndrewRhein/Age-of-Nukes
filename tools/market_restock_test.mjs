// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {report as race} from '../engine/prosperity.mjs'
import {quote,view,trade,recover,RESERVE_INTERVAL,DEFAULT_CASH_FLOOR,RESERVE_LEVELS} from '../engine/market.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
function arena(victory='prosperity'){
 const w=new World({players:[{civ:3},{civ:3},{civ:3}],seed:41,map:0,victory,minutes:90},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players){p.stock=[0,0,0,0,5000];p.taxCarry=0}
 w.recount();w.results=new Results(w)
 return w
}
const run=(w,n)=>{while(n--){w.step();w.results?.record(w)}}
const command=(w,seat,u,what)=>w.command(seat,{kind:'up',ids:[u.id],what,x:0,y:0,target:0,queue:false})
const policy=(w,seat)=>view(w.market,w.players[seat])
const stocks=w=>w.players.map(p=>p.stock.slice())
const earnings=w=>w.players.map(p=>p.record.income)

{
 const w=arena(),[p,q,r]=w.players
 const a=w.add(0,'market',80,80),extra=w.add(0,'market',90,80),b=w.add(1,'market',110,80)
 const unfinished=w.add(0,'market',100,80,true);w.recount()
 assert.deepEqual(policy(w,0).restock,[0,0,0,0])
 assert.equal(policy(w,0).cashFloor,DEFAULT_CASH_FLOOR)
 command(w,0,b,'restock0');command(w,0,unfinished,'restock0');command(w,0,p.hq,'restock0')
 command(w,0,b,'marketFloor');command(w,0,unfinished,'marketFloor')
 assert.deepEqual(policy(w,0).restock,[0,0,0,0])
 assert.equal(policy(w,0).cashFloor,1000)
 // Genuine market commands, including multiple markets, change the seat's
 // standing order once. Another seat sees only its own policy.
 command(w,0,a,'restock0');command(w,0,extra,'restock1');command(w,1,b,'restock0')
 assert.deepEqual(policy(w,0).restock,[500,500,0,0])
 assert.deepEqual(policy(w,1).restock,[500,0,0,0])
 assert.deepEqual(policy(w,2).restock,[0,0,0,0])
 for(const field of ['restock','reserve','cashFloor'])assert(!(field in view(w.market,p,false)))
 p.stock=[450,400,800,800,1115];q.stock=[400,800,800,800,2000]
 const before=stocks(w),recorded=earnings(w),spent=w.players.map(p=>p.record.spent),income=w.results.rows.map(row=>row.income.slice())
 run(w,RESERVE_INTERVAL-1)
 assert.deepEqual(stocks(w),before)
 // Exact expected prices in seat/resource order, including the next buyer
 // seeing the first purchase's price change. Floor makes p's Timber wait.
 const expected=structuredClone(w.market),first=quote(expected,0).buy
 assert.equal(first,115)
 const fake={stock:before[0].slice()}
 trade(expected,fake,0,false)
 const second=quote(expected,0).buy
 assert(second>first)
 run(w,1)
 assert.deepEqual(p.stock,[550,400,800,800,1000])
 assert.deepEqual(q.stock,[500,800,800,800,2000-second])
 assert.equal(w.market.bought[0],2);assert.equal(w.market.bought[1],0)
 assert(w.market.price[0]>expected.price[0])
 assert.deepEqual(race(w).earned,[0,0,0]);assert.deepEqual(earnings(w),recorded)
 assert.deepEqual(w.results.rows.map(row=>row.income),income)
 assert.deepEqual(w.players.map(p=>p.record.spent),spent)
 // Target met and no cash above floor means no extra buying or selling.
 run(w,50);assert.equal(w.market.bought[0],2);assert.equal(w.market.bought[1],0)
 assert.equal(p.stock[4],1000);assert.equal(p.stock[0],550)
 // Changing the buy floor does not change market quotes or stock.
 for(const cash of [2000,5000,10000,15000,20000,0,500,1000]){
  const s=p.stock.slice();command(w,0,a,'marketFloor')
  assert.equal(policy(w,0).cashFloor,cash);assert.deepEqual(p.stock,s)
 }
 for(let i=0;i<RESERVE_LEVELS.length-2;i++)command(w,0,a,'marketFloor')
 assert.equal(policy(w,0).cashFloor,0)
 // Switching a good to auto-sell clears buy; switching back clears sale.
 command(w,0,a,'reserve0');assert.equal(policy(w,0).reserve[0],500);assert.equal(policy(w,0).restock[0],0)
 p.stock[0]=700
 run(w,50);assert.equal(p.stock[0],600);assert.equal(w.market.sold[0],1)
 assert.equal(p.stock[1],500);assert.equal(w.market.bought[1],1)
 command(w,0,a,'restock0');assert.equal(policy(w,0).restock[0],500);assert.equal(policy(w,0).reserve[0],0)
 p.stock[0]=480;const sold=w.market.sold[0]
 run(w,50);assert.equal(p.stock[0],580);assert.equal(w.market.sold[0],sold)
 run(w,100);assert.equal(p.stock[0],580);assert.equal(w.market.sold[0],sold)
 // Legacy/malformed input keeps valid sales, clears conflicting buy, and
 // restores a bounded floor. A valid save or clone keeps exact policy state.
 const damaged=clone(w)
 damaged.players[0].marketReserve=[500,900,0,1000]
 damaged.players[0].marketRestock=[500,5000,999999,500]
 damaged.players[0].marketCashFloor=-100
 const cleaned=decode(encode(damaged))
 assert.deepEqual(policy(cleaned,0).reserve,[500,0,0,1000])
 assert.deepEqual(policy(cleaned,0).restock,[0,5000,0,0])
 assert.equal(policy(cleaned,0).cashFloor,1000)
 const old=clone(w)
 for(const key of ['marketRestock','marketCashFloor'])delete old.players[0][key]
 assert.deepEqual(policy(decode(encode(old)),0).restock,[0,0,0,0])
 assert.equal(policy(decode(encode(old)),0).cashFloor,1000)
 // Persist settings and purchase price across both kinds of checkpoint.
 p.stock[0]=0;p.stock[4]=5000
 const saved=decode(encode(w)),copied=clone(w)
 for(const game of [w,saved,copied])run(game,100)
 for(const game of [saved,copied]){
  assert.deepEqual(stocks(game),stocks(w));assert.deepEqual(game.market,w.market)
  assert.deepEqual(policy(game,0),policy(w,0));assert.deepEqual(race(game),race(w))
 }
 // All completed markets are lost: no purchase, even with a paid plan.
 a.hp=extra.hp=0;w.recount()
 const count=w.market.bought[0]
 run(w,50);assert.equal(w.market.bought[0],count)
 const replacement=w.add(0,'market',84,84)
 w.recount();run(w,50);assert.equal(w.market.bought[0],count+1)
 // Turn off the standing policy, then manually buy below the cash floor.
 for(let j=0;j<RESERVE_LEVELS.length-1;j++)command(w,0,replacement,'restock0')
 assert.equal(policy(w,0).restock[0],0)
 command(w,0,replacement,'marketFloor');assert.equal(policy(w,0).cashFloor,500)
 p.stock[4]=quote(w.market,0).buy
 const prev=p.stock[0];command(w,0,replacement,'buy0')
 assert.equal(p.stock[0],prev+100);assert.equal(p.stock[4],0)
 assert.deepEqual(race(w).earned,[0,0,0])
}
{
 // Full live quote, not base price or stale snapshot, must fit above floor.
 const w=arena(),p=w.players[0],m=w.add(0,'market',80,80),rival=w.add(1,'market',110,80)
 w.recount();command(w,0,m,'restock2')
 for(let i=0;i<5;i++)command(w,1,rival,'buy2')
 const next=structuredClone(w.market)
 recover(next)
 w.tick=49;p.stock[4]=1000+quote(next,2).buy-1
 run(w,1)
 assert.equal(p.stock[2],0);assert.equal(w.market.bought[2],5)
 w.tick=99;const after=structuredClone(w.market);recover(after)
 p.stock[4]=1000+quote(after,2).buy
 run(w,1);assert.equal(p.stock[2],100);assert.equal(p.stock[4],1000)
}
{
 // Sale proceeds are available first, but an automatic purchase cannot
 // manufacture income or use disabled/God/forfeit/dead sides' markets.
 const w=arena('conquest'),[p,q,r]=w.players
 const m=w.add(0,'market',80,80),b=w.add(1,'market',110,80),c=w.add(2,'market',120,80)
 w.recount()
 command(w,0,m,'reserve2');command(w,0,m,'restock0')
 command(w,1,b,'restock0');command(w,2,c,'restock0')
 p.stock=[400,400,600,400,1000];q.stock[4]=2000;r.stock[4]=2000
 w.godMode(q,true);r.forfeit='resigned'
 run(w,50)
 assert.equal(w.market.bought[0],1);assert.equal(w.market.sold[2],1)
 assert.equal(p.stock[0],500);assert(p.stock[4]>=1000)
 assert(r.dead)
}
{
 // A relayed late standing order integrates at the same timestamp on a
 // rewound client and a fresh replay. A duplicate cannot cycle twice.
 const a=arena(),p=a.players[0],m=a.add(0,'market',80,80);a.recount()
 p.stock=[300,400,400,400,5000]
 const start=clone(a),timeline=new Timeline(0,100)
 const cmd={kind:'up',ids:[m.id],what:'restock0',x:0,y:0,target:0,queue:false}
 const item={seq:1,seat:0,nonce:'buy-stock',stamp:500}
 const advance=(w,n)=>{while(w.tick<n){for(const o of timeline.due(w.tick))w.command(o.seat,o.c);w.step()}}
 advance(a,5);const checkpoint=clone(a);advance(a,150)
 assert.equal(a.market.bought[0],0)
 assert.equal(timeline.add(item,cmd),8);assert.equal(timeline.add(item,cmd),-1)
 timeline.rewind(5);advance(checkpoint,150);timeline.rewind();advance(start,150)
 assert.deepEqual(stocks(checkpoint),stocks(start));assert.deepEqual(checkpoint.market,start.market)
 assert.deepEqual(policy(checkpoint,0),policy(start,0));assert.equal(checkpoint.market.bought[0],2)
 assert.equal(policy(start,0).restock[0],500)
}
// Cross-feature lifecycle: standing market purchases and reserve sales coexist
// with paid repeat workers and an active civilian mentor, without race income.
{
 const w=arena(),p=w.players[0]
 const market=w.add(0,'market',80,80),hq=p.hq
 const hero=w.add(0,'president',hq.x+4.5,hq.y-1.5)
 p.heroXp=75;p.stock=[400,800,700,800,5000]
 w.recount()
 command(w,0,hero,'communityWorkday')
 assert(p.workday)
 command(w,0,market,'restock0');command(w,0,market,'reserve2')
 w.command(0,{kind:'up',ids:[hq.id],what:'repeatWorkers',x:0,y:0,target:10})
 run(w,RESERVE_INTERVAL)
 assert.equal(hq.repeatWorkers.target,10)
 assert(hq.q.some(q=>q.k==='worker')||w.owned.some(u=>u.i===0&&u.k==='worker'))
 assert.equal(w.market.bought[0],1);assert.equal(w.market.sold[2],1)
 assert(p.stock[4]>=policy(w,0).cashFloor)
 assert.deepEqual(race(w).earned,[0,0,0])
 assert(p.record.spent>0)
 const saved=decode(encode(w)),copied=clone(w)
 for(const game of [w,saved,copied])run(game,RESERVE_INTERVAL)
 for(const game of [saved,copied]){
  assert.deepEqual(stocks(game),stocks(w))
  assert.deepEqual(game.market,w.market)
  assert.deepEqual(game.players[0].workday,p.workday)
  assert.deepEqual(race(game),race(w))
 }
 assert.deepEqual(race(w).earned,[0,0,0])
}
console.log('Pass: private standing buys, actual shared market prices, exact cash floor, 5-second cadence, mutual exclusion, no race/results earnings, save/replay, legacy sanitation, lost markets and God/forfeit restrictions')

// Every control reaches the requested late-game limits through real orders.
// Preserve one-lot cadence, private state, exact cash protection and old saves.
{
 const w=arena(),p=w.players[0],m=w.add(0,'market',80,80)
 w.recount()
 assert.deepEqual(RESERVE_LEVELS,[0,500,1000,2000,5000,10000,15000,20000])
 for(const level of RESERVE_LEVELS.slice(1)){
  command(w,0,m,'reserve0');command(w,0,m,'restock1')
  assert.equal(policy(w,0).reserve[0],level);assert.equal(policy(w,0).restock[1],level)
 }
 for(const level of RESERVE_LEVELS.slice(3)){
  command(w,0,m,'marketFloor');assert.equal(policy(w,0).cashFloor,level)
 }
 assert.equal(policy(w,0).cashFloor,20000)
 const saved=decode(encode(w)),copied=clone(w)
 for(const g of [w,saved,copied]){
  const player=g.players[0]
  assert.equal(policy(g,0).reserve[0],20000)
  assert.equal(policy(g,0).restock[1],20000)
  assert.equal(policy(g,0).cashFloor,20000)
  player.stock=[20100,19900,0,0,20200]
  run(g,RESERVE_INTERVAL)
  assert.equal(player.stock[0],20000);assert.equal(player.stock[1],20000)
  assert(player.stock[4]>=20000)
  const sold=g.market.sold[0],bought=g.market.bought[1]
  run(g,RESERVE_INTERVAL)
  assert.equal(g.market.sold[0],sold);assert.equal(g.market.bought[1],bought)
 }
 command(w,0,m,'reserve0');command(w,0,m,'restock1');command(w,0,m,'marketFloor')
 assert.equal(policy(w,0).reserve[0],0);assert.equal(policy(w,0).restock[1],0);assert.equal(policy(w,0).cashFloor,0)
 console.log('Pass: 20,000 sell/buy/floor policy cycles, actual late-game trade, cap and save/clone')
}

// Actual desktop TCP bridge: a real finished market, local settings packet,
// pause below the floor, then a paid standing purchase and observer privacy.
const {createServer}=await import('node:net')
const {spawn}=await import('node:child_process')
const {once}=await import('node:events')
const {createInterface}=await import('node:readline')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'restock'],{stdio:'inherit'})
const timeout=setTimeout(()=>{child.kill();throw Error('Market bridge test timed out')},40000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=data=>socket.write(JSON.stringify(data)+'\n')
 const read=async check=>{for(;;){const v=await it.next();if(v.done)throw Error('Market bridge closed');const packet=JSON.parse(v.value);if(packet.error)throw Error(packet.error);if(check(packet))return packet}}
 const order=(kind,what,ids=[],x=0,y=0)=>send({op:'command',data:{kind,what,ids,x:x*100,y:y*100,target:0}})
 await read(p=>p.token==='restock')
 const setup={op:'solo',name:'Market restock',civ:3,level:0,map:0,size:0,count:2,god:true,resources:1,seed:41}
 send(setup);await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 const opening=await read(p=>p.units&&p.pause)
 assert(opening.god);assert.deepEqual(opening.market.restock,[0,0,0,0]);assert.equal(opening.market.cashFloor,1000)
 const hq=opening.units.find(u=>u[2]===0&&u[1]==='hq')
 const crew=opening.units.filter(u=>u[2]===0&&u[1]==='worker').map(u=>u[0])
 let spot,request=0
 for(const r of [7,10,13,16])for(let a=0;a<12&&!spot;a++){
  send({op:'check',request:++request,k:'market',x:hq[3]+Math.cos(a*Math.PI/6)*r,y:hq[4]+Math.sin(a*Math.PI/6)*r})
  const t=await read(p=>p.check==='market'&&p.request===request)
  if(t.valid&&!t.uncertain)spot=t
 }
 assert(spot,'No legal market placement')
 order('build','market',crew,spot.x,spot.y)
 send({op:'speed',speed:2,pause:false})
 const marketOf=p=>p.units?.find(u=>u[1]==='market'&&u[2]===0&&!u[9])
 const finished=await read(p=>!!marketOf(p)),id=marketOf(finished)[0]
 send({op:'speed',speed:2,pause:true});await read(p=>p.pause)
 order('chat','god mode')
 const normal=await read(p=>p.units&&!p.god&&p.pause)
 assert(normal.stock[0]<500&&normal.stock[4]<1000)
 order('up','restock0',[id])
 const armed=await read(p=>p.market?.restock[0]===500)
 assert.equal(armed.market.reserve[0],0)
 send({op:'speed',speed:2,pause:false})
 const waiting=await read(p=>p.tick>=Math.ceil((armed.tick+1)/50)*50&&p.market)
 assert.equal(waiting.market.buy[0],normal.market.buy[0])
 assert.equal(waiting.stock[0],normal.stock[0])
 send({op:'speed',speed:2,pause:true});await read(p=>p.pause)
 for(const floor of [2000,5000,10000,15000,20000,0]){
  order('up','marketFloor',[id])
  await read(p=>p.market?.cashFloor===floor)
 }
 send({op:'speed',speed:2,pause:false})
 const purchased=await read(p=>p.market?.buy[0]>waiting.market.buy[0])
 assert.equal(purchased.stock[0],waiting.stock[0]+100)
 assert(purchased.stock[4]<waiting.stock[4])
 send({...setup,watch:true,god:false})
 const init=await read(p=>p.init)
 assert(init.watch)
 const watched=await read(p=>p.units&&p.market)
 assert.equal(watched.market.restock,undefined)
 assert.equal(watched.market.reserve,undefined);assert.equal(watched.market.cashFloor,undefined)
 socket.destroy()
 console.log('Pass: actual desktop market placement, private restock/floor commands, live price and paid purchase, observer packet privacy')
}finally{
 clearTimeout(timeout);child.kill();server.close()
}
