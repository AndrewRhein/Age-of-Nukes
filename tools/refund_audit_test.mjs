// Exercise retired civic systems in the developer-only regression harness.
process.env.AON_TEST_CIVIC_REVIEW='1'
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {price} from '../engine/roster.mjs'
import {Results} from '../engine/results.mjs'
import {report as prosperity} from '../engine/prosperity.mjs'
import {count as recruitmentCount} from '../engine/recruitment.mjs'
import {DEFAULT_CASH_FLOOR} from '../engine/market.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
const setup={players:[{civ:3},{civ:3}],map:0,size:0,seed:194,resources:1}
const issue=(w,seat,u,kind,what='',target=0)=>w.command(seat,{kind,what,ids:u?[u.id]:[],target,x:0,y:0,queue:false})
const toggle=(w,i)=>issue(w,i,null,'chat','/god')
const run=(w,t)=>{while(t--){w.step();w.results?.record(w)}}
const snapshot=w=>w.players.map(p=>({stock:p.stock.slice(),spent:p.record.spent,income:p.record.income,pending:p.pending}))
const costOf=p=>price(p,'worker')
const plus=(stock,cost)=>stock.map((v,i)=>v+(cost[i]||0))
const minus=(stock,cost)=>stock.map((v,i)=>v-(cost[i]||0))
const cancel=(w,p,q)=>issue(w,p.id,p.hq,'cancel','',q.serial)

// This exact case failed before the fix: a normally paid repeat worker
// cost 48 Food (435 -> 387); canceling it during God mode discarded that
// refund, leaving normal stock at 387 when cheats were disabled.
{
 const w=new World({...setup,code:'refund',cheats:true},true),[p,q]=w.players
 const before=p.stock.slice(),spent=p.record.spent,cost=costOf(p)
 issue(w,0,p.hq,'up','repeatWorkers',10)
 run(w,10)
 assert.equal(p.hq.q[0]?.k,'worker');assert.equal(p.hq.repeatWorkers.target,10)
 assert.deepEqual(p.hq.q[0].paid,cost)
 assert.equal(p.stock[0],before[0]-(cost[0]||0))
 // A second seat independently pays a normal order, then also queues a
 // zero-cost worker under cheats. Repeated toggles do not alter receipts.
 const qBefore=q.stock.slice(),qSpent=q.record.spent
 issue(w,1,q.hq,'train','worker');assert.deepEqual(q.hq.q[0].paid,costOf(q))
 toggle(w,1);assert(q.god);issue(w,1,q.hq,'train','worker')
 assert.deepEqual(q.hq.q[1].paid,costOf(q).map(()=>0))
 toggle(w,1);toggle(w,1);assert(q.god)
 toggle(w,0);toggle(w,0);toggle(w,0);assert(p.god)
 const saved=decode(encode(w)),copied=clone(w)
 for(const world of [w,saved,copied]){
  const [a,b]=world.players
  const real=a.savedStock.slice(),normal=a.hq.q[0].paid.slice()
  const other=b.savedStock.slice(),otherPaid=b.hq.q[0].paid.slice()
  const income=[a.record.income,b.record.income]
  cancel(world,a,a.hq.q[0])
  assert.equal(a.hq.q.length,0);assert(!a.hq.repeatWorkers)
  assert.deepEqual(a.savedStock,plus(real,normal))
  assert.equal(a.record.spent,spent);assert.equal(a.pending,0)
  assert.deepEqual(b.savedStock,other,'Other seat stock was changed by cancellation')
  toggle(world,0);assert.deepEqual(a.stock,plus(real,normal))
  assert.equal(a.stock[0],before[0])
  // Cancel a paid receipt while God is active, then a free receipt after
  // switching off. Before the fix the free receipt manufactured 48 Food
  // and drove record.spent below zero.
  cancel(world,b,b.hq.q[0]);assert.deepEqual(b.savedStock,plus(other,otherPaid))
  assert.equal(b.record.spent,qSpent);assert.equal(b.pending,1)
  toggle(world,1);assert.deepEqual(b.stock,qBefore)
  const realBefore=b.stock.slice()
  cancel(world,b,b.hq.q[0])
  assert.deepEqual(b.stock,realBefore);assert.equal(b.record.spent,qSpent);assert.equal(b.pending,0)
  assert.deepEqual([a.record.income,b.record.income],income,'Refund entered income accounting')
 }
 assert.deepEqual(snapshot(w),snapshot(saved));assert.deepEqual(snapshot(w),snapshot(copied))
}

// Normal cancellation and old save records from before actual price
// receipts existed retain the legacy fallback. No God-free newly queued
// order has a missing receipt, and cancelling one while God is still on
// also leaves the backed-up stock and spending unchanged.
{
 const w=new World(setup,true),p=w.players[0],before=p.stock.slice(),spent=p.record.spent
 issue(w,0,p.hq,'train','worker')
 const old=clone(w);delete old.players[0].hq.q[0].paid
 const loaded=decode(encode(old)),lp=loaded.players[0]
 cancel(loaded,lp,lp.hq.q[0]);assert.deepEqual(lp.stock,before);assert.equal(lp.record.spent,spent)
 cancel(w,p,p.hq.q[0]);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent)
 toggle(w,0);issue(w,0,p.hq,'train','worker')
 assert.deepEqual(p.hq.q[0].paid,costOf(p).map(()=>0))
 cancel(w,p,p.hq.q[0]);assert.deepEqual(p.savedStock,before)
 toggle(w,0);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent)
}

// The actual shared Timeline can receive a cancellation late. Restore a
// pre-command checkpoint or replay from the beginning; duplicate relay
// deliveries never give another refund or a different repeat policy.
{
 const original=new World({...setup,code:'refund-replay',cheats:true},true)
 const start=clone(original),hq=original.players[0].hq.id,timeline=new Timeline(0,100)
 const ord=(kind,what,target=0,ids=[hq])=>({kind,what,target,ids,x:0,y:0,queue:false})
 const add=(seq,stamp,c)=>timeline.add({seat:0,seq,stamp,nonce:'refund-'+seq},c)
 assert.equal(add(1,0,ord('up','repeatWorkers',10)),3)
 assert.equal(add(2,800,ord('chat','/god',0,[])),11)
 assert.equal(add(4,800,ord('chat','/god',0,[])),11)
 const advance=(world,until)=>{
  while(world.tick<until){
   for(const order of timeline.due(world.tick))world.command(order.seat,order.c)
   world.step()
  }
 }
 advance(original,10)
 assert(original.players[0].hq.q.length===1)
 const checkpoint=clone(original)
 advance(original,20)
 assert(original.players[0].hq.q.length===1)
 assert.equal(add(3,800,ord('cancel','',1)),11)
 assert.equal(add(3,800,ord('cancel','',1)),-1)
 timeline.rewind(10);advance(checkpoint,20)
 timeline.rewind();advance(start,20)
 const p=checkpoint.players[0]
 assert.equal(p.hq.q.length,0);assert(!p.hq.repeatWorkers);assert.equal(p.record.spent,0)
 assert.equal(p.stock[0],435)
 assert.deepEqual(snapshot(checkpoint),snapshot(start))
}

// Combined non-cheat civilian controls: a standing purchase precedes the
// ordinary paid repeat-worker order on the same tick. Sales/buys do not
// generate Prosperity earnings, and cancellation restores only the paid
// Food, not the market price or trade counter. Repeat stays off afterward.
{
 const w=new World({...setup,victory:'prosperity',minutes:90,handicaps:[25,200]},true),[p,q]=w.players
 assert.equal(p.stock[0],109);assert.equal(q.stock[0],870)
 const m=w.add(0,'market',80.5,80.5),rival=w.add(1,'market',110.5,80.5)
 w.recount();w.results=new Results(w)
 p.stock[0]=0;p.stock[4]=1115;q.stock[0]=0;q.stock[4]=3000
 issue(w,0,m,'up','restock0');issue(w,1,rival,'up','restock0')
 issue(w,0,p.hq,'up','repeatWorkers',10)
 const control=clone(w);delete control.players[0].marketRestock;delete control.players[1].marketRestock
 run(w,49);run(control,49)
 assert.equal(p.hq.q.length,0)
 assert.equal(p.hq.repeatWorkers.status,'Waiting for resources')
 assert.equal(p.stock[0],0);assert.equal(w.market.bought[0],0)
 run(w,1);run(control,1)
 assert.equal(w.market.bought[0],2)
 assert.equal(p.hq.q[0].k,'worker');assert.equal(p.stock[0],100-costOf(p)[0])
 assert.equal(p.record.spent,costOf(p).reduce((a,b)=>a+b,0))
 assert(p.stock[4]>=(p.marketCashFloor??DEFAULT_CASH_FLOOR))
 assert.deepEqual(prosperity(w).earned,prosperity(control).earned)
 assert.deepEqual(w.results.rows.map(r=>r.income),control.results.rows.map(r=>r.income))
 const priceBefore=w.market.price[0],paid=p.hq.q[0].paid
 const incomeBefore=prosperity(w).earned.slice()
 cancel(w,p,p.hq.q[0])
 assert.equal(p.stock[0],100);assert.equal(p.record.spent,0);assert(!p.hq.repeatWorkers)
 assert.equal(w.market.price[0],priceBefore);assert.equal(w.market.bought[0],2)
 assert.deepEqual(prosperity(w).earned,incomeBefore)
 assert.equal(p.pending,0);assert(paid[0]>0)
 const after=decode(encode(w)),copied=clone(w)
 for(const game of [w,after,copied])run(game,50)
 assert.deepEqual(snapshot(w),snapshot(after));assert.deepEqual(snapshot(w),snapshot(copied))
 assert.equal(w.players[0].hq.q.length,0)
}

// Civic invitations respect the last slot already reserved by a standing
// paid worker. After a normal refund frees that slot, exactly one visiting
// worker can arrive, without cost or phantom Prosperity income.
{
 const w=new World({...setup,victory:'prosperity',minutes:90},true),p=w.players[0]
 w.objs=w.players.map(v=>v.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 for(let i=0;i<13;i++)w.add(0,'worker',80+i,80)
 w.recount();assert.equal(p.used,13);assert.equal(p.cap,14)
 p.stock[0]=500;p.civic={credits:3,carry:0,ready:{}}
 issue(w,0,p.hq,'up','repeatWorkers',25);run(w,10)
 assert.equal(p.pending,1);assert(recruitmentCount(w,0).queued===1)
 const queued=p.hq.q[0],cash=p.stock[0]
 issue(w,0,p.hq,'up','civicSettlers')
 assert.equal(p.civic.credits,3);assert.equal(p.used,13);assert.equal(p.pending,1)
 cancel(w,p,queued)
 assert.equal(p.stock[0],cash+costOf(p)[0]);assert.equal(p.pending,0);assert(!p.hq.repeatWorkers)
 const earned=prosperity(w).earned.slice()
 issue(w,0,p.hq,'up','civicSettlers')
 assert.equal(p.civic.credits,2);assert.equal(p.used,14);assert.equal(p.pending,0)
 assert.equal(recruitmentCount(w,0).workers,14)
 assert.deepEqual(prosperity(w).earned,earned)
}
console.log('Pass: actual paid/free receipts, repeat cancellation, God toggle/re-toggle, multiple seats, old saves, save/clone, late Timeline replay, standing buy then recruitment, civic reserved housing and no phantom Prosperity income')

// Real desktop bridge queues the paid repeat worker, pauses the simulation,
// toggles God, cancels, then disables God. A second worker is queued free
// while paused in God mode and canceled after leaving cheats. No test hook
// modifies the game state; all steps are ordinary client command packets.
const {createServer}=await import('node:net')
const {spawn}=await import('node:child_process')
const {once}=await import('node:events')
const {createInterface}=await import('node:readline')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'refund-audit'],{stdio:'inherit'})
const timeout=setTimeout(()=>{child.kill();throw Error('Production refund bridge test timed out')},25000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=data=>socket.write(JSON.stringify(data)+'\n')
 const read=async check=>{for(;;){const v=await it.next();if(v.done)throw Error('Refund bridge closed');const p=JSON.parse(v.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 const order=(kind,what,ids=[],target=0)=>send({op:'command',data:{kind,what,ids,x:0,y:0,target,queue:false}})
 const hqOf=p=>p.units?.find(u=>u[2]===0&&u[1]==='hq')
 await read(p=>p.token==='refund-audit')
 send({op:'solo',name:'Worker refund audit',civ:3,level:0,map:0,size:0,count:2,resources:1,seed:194,god:false})
 await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 const opening=await read(p=>p.units&&p.pause)
 assert(!opening.god)
 const hq=hqOf(opening),id=hq[0]
 order('up','repeatWorkers',[id],10)
 await read(p=>hqOf(p)?.[34]?.repeat?.target===10)
 send({op:'speed',speed:2,pause:false})
 await read(p=>hqOf(p)?.[18]?.some(q=>q[0]==='worker'))
 send({op:'speed',speed:2,pause:true})
 const paid=await read(p=>p.pause&&hqOf(p)?.[18]?.length===1)
 assert.equal(hqOf(paid)[34].repeat.target,10)
 const serial=hqOf(paid)[18][0][2],workerCost=price({civ:3},'worker')[0]
 assert.equal(paid.stock[0],opening.stock[0]-workerCost)
 order('chat','/god')
 await read(p=>p.god&&p.pause)
 order('cancel','',[id],serial)
 const canceled=await read(p=>hqOf(p)?.[18]?.length===0&&hqOf(p)[34].repeat.target===0)
 assert(canceled.god)
 order('chat','/god')
 const restored=await read(p=>p.units&&!p.god&&p.pause)
 assert.equal(restored.stock[0],opening.stock[0])
 assert(hqOf(restored)[18].length===0)
 order('chat','/god');await read(p=>p.units&&p.god&&p.pause)
 order('train','worker',[id])
 const free=await read(p=>hqOf(p)?.[18]?.length===1)
 assert(free.god&&free.pause)
 const freeSerial=hqOf(free)[18][0][2]
 order('chat','/god')
 const normal=await read(p=>p.units&&!p.god&&p.pause)
 assert.deepEqual(normal.stock,restored.stock)
 order('cancel','',[id],freeSerial)
 const final=await read(p=>hqOf(p)?.[18]?.length===0)
 assert.deepEqual(final.stock,normal.stock)
 socket.destroy()
 console.log('Pass: actual desktop paused repeat worker paid cancellation and free worker cancellation across God toggles preserve real stock and exact queue state')
}finally{clearTimeout(timeout);child.kill();server.close()}
