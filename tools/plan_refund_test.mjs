import assert from 'node:assert/strict'
import {World,cell,N} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {lineQuote} from '../engine/barriers.mjs'
import {quote as pipeQuote,breaks} from '../engine/oil.mjs'
import {report as prosperity} from '../engine/prosperity.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Timeline} from '../engine/timeline.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn,spawnSync} from 'node:child_process'
const setup={players:[{civ:3},{civ:3}],map:0,size:0,seed:194,resources:1}
function arena(victory='conquest'){
 const w=new World({...setup,victory,minutes:90,code:'plan-refund',cheats:true},true)
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players){p.stock.fill(5000);p.taxCarry=0}
 const worker=w.add(0,'worker',75.5,75.5)
 w.recount()
 return {w,p:w.players[0],worker}
}
const toggle=(w,i=0)=>w.command(i,{kind:'chat',what:'/god',ids:[],x:0,y:0})
const remove=(w,site,seat=site.i)=>w.command(seat,{kind:'delete',what:'',ids:[site.id],x:0,y:0,target:0})
const plus=(stock,cost)=>stock.map((v,i)=>v+(cost[i]||0))
const minus=(stock,cost)=>stock.map((v,i)=>v-(cost[i]||0))
const sum=cost=>cost.reduce((a,b)=>a+b,0)
const invoices=sites=>sites.reduce((v,s)=>plus(v,s.planPaid),[0,0,0,0,0])
const run=(w,n)=>{while(n--)w.step()}
function build(w,worker,k,x=100,y=100,start=0){
 const old=new Set(w.owned.map(o=>o.id))
 const p=w.players[worker.i],q=k==='road'?lineQuote(w,p.id,k,start,cell(x,y),N):k==='pipe'?pipeQuote(w,p.id,start,cell(x,y)):null
 if(q)assert(q.valid)
 const cost=q?.cost??price(p,k)
 w.command(p.id,{kind:'build',what:k,ids:[worker.id],x:x*100,y:y*100,target:start,queue:false})
 const sites=w.owned.filter(o=>o.k===k&&!old.has(o.id))
 assert.equal(sites.length,q?.route.length??1);assert(sites.length&&sites.every(s=>s.plan&&s.build))
 return {sites,cost}
}
// Previously failed both directions: a paid unstarted Market deleted under
// cheats lost the saved-stock refund; a free Market deleted after cheats
// were off manufactured 180 Timber /45 Steel and negative spending.
{
 const {w,p,worker}=arena(),before=p.stock.slice(),other=w.players[1].stock.slice()
 const rival=w.players[1],rivalWorker=w.add(1,'worker',130.5,110.5);w.recount()
 const {sites:[site],cost}=build(w,worker,'market')
 assert.deepEqual(site.planPaid,cost);assert.deepEqual(p.stock,minus(before,cost))
 assert.equal(p.record.spent,sum(cost))
 assert.equal(site.plan,true)
 // Another seat cannot cancel the reservation or receive its receipt.
 remove(w,site,1);assert(site.hp>0);assert.deepEqual(w.players[1].stock,other)
 toggle(w);toggle(w);toggle(w)
 assert(p.god)
 for(const game of [w,decode(encode(w)),clone(w)]){
  const owner=game.players[0],s=game.ids[site.id],income=owner.record.income
  remove(game,s);assert.equal(s.hp,0);assert.equal(owner.record.spent,0)
  assert.deepEqual(owner.savedStock,before)
  remove(game,s);assert.deepEqual(owner.savedStock,before,'Duplicate delete paid twice')
  toggle(game);assert.deepEqual(owner.stock,before);assert.equal(owner.record.income,income)
  assert.deepEqual(game.players[1].stock,other)
 }
 toggle(w)
 const rivalPlan=build(w,rivalWorker,'market',130,120),rivalCost=rivalPlan.cost
 assert.deepEqual(rival.stock,minus(other,rivalCost))
 toggle(w,1);assert(rival.god)
 const {sites:[free]}=build(w,worker,'market',110,100)
 assert(free.planPaid.every(v=>v===0));assert.equal(p.record.spent,0)
 toggle(w);toggle(w);toggle(w);assert(!p.god)
 remove(w,free);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
 remove(w,rivalPlan.sites[0]);toggle(w,1)
 assert.deepEqual(rival.stock,other);assert.equal(rival.record.spent,0)
 assert.deepEqual(p.stock,before)
}
// Both paid and free infrastructure lines allocate their exact command
// charge, preserve remaining receipts through partial deletion + checkpoints,
// and permit a subsequent identical rebuild with no phantom stock gain.
for(const k of ['road','pipe']){
 const {w,p,worker}=arena(),before=p.stock.slice(),start=cell(80,100)
 const {sites,cost}=build(w,worker,k,88,100,start)
 assert(sites.length>=5)
 assert.deepEqual(invoices(sites),plus([0,0,0,0,0],cost))
 assert.deepEqual(p.stock,minus(before,cost));assert.equal(p.record.spent,sum(cost))
 const subset=sites.filter((_,i)=>i%2===0),remaining=sites.filter((_,i)=>i%2!==0)
 const owed=invoices(subset),left=invoices(remaining)
 toggle(w);assert(p.god)
 for(const s of subset)remove(w,s)
 assert.deepEqual(p.savedStock,plus(minus(before,cost),owed))
 assert.equal(p.record.spent,sum(left))
 const saved=decode(encode(w)),copied=clone(w)
 for(const game of [w,saved,copied]){
  const owner=game.players[0],live=remaining.map(s=>game.ids[s.id])
  assert.deepEqual(invoices(live),left)
  toggle(game);assert(!owner.god)
  for(const s of live)remove(game,s)
  assert.deepEqual(owner.stock,before);assert.equal(owner.record.spent,0)
  assert.equal(owner.record.income,0)
 }
 // Rebuild on exactly the released coordinates using the real planner.
 run(w,1)
 const again=build(w,worker,k,88,100,start)
 assert.deepEqual(again.cost,cost)
 assert.deepEqual(p.stock,minus(before,cost))
 for(const s of again.sites)remove(w,s)
 assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
 run(w,1)
 toggle(w)
 const free=build(w,worker,k,88,100,start)
 assert(free.sites.every(s=>s.planPaid.every(v=>v===0)))
 assert.equal(p.record.spent,0);assert.deepEqual(invoices(free.sites),[0,0,0,0,0])
 toggle(w)
 for(const s of free.sites)remove(w,s)
 assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
}
// Beginning labor closes the refund regardless of progress, and every
// remaining unstarted section of the same line still carries its receipt.
for(const k of ['market','road','pipe']){
 const {w,p,worker}=arena('prosperity'),before=p.stock.slice(),start=cell(90,100)
 const {sites,cost}=build(w,worker,k,100,100,start)
 const first=sites[0],paid=first.planPaid.slice()
 worker.x=first.x-first.size/2-.24;worker.y=first.y+.25
 w.idle(worker);worker.job='build';worker.target=first.id;worker.dest={x:first.x,y:first.y}
 w.recount()
 const full=first.build
 for(let n=0;n<40&&first.build===full;n++)w.step()
 assert(first.build<full,'Actual civilian labor never started: '+k)
 assert(!first.plan&&!Object.hasOwn(first,'planPaid'))
 const earned=prosperity(w).earned.slice(),moneyBefore=p.stock.slice(),expense=p.record.spent
 remove(w,first)
 assert.deepEqual(p.stock,moneyBefore,'Started site returned a refund')
 assert.equal(p.record.spent,expense)
 for(const s of sites.slice(1))remove(w,s)
 assert.deepEqual(p.stock,minus(before,paid))
 assert.equal(p.record.spent,sum(paid))
 assert.deepEqual(prosperity(w).earned,earned)
}
// Actual completed market is also non-refundable, and no receipt remains.
{
 const {w,p,worker}=arena(),before=p.stock.slice()
 const {sites:[site],cost}=build(w,worker,'market')
 worker.x=site.x-site.size/2-.24;worker.y=site.y+.25;w.recount()
 for(let n=0;n<900&&site.build;n++)w.step()
 assert.equal(site.build,0);assert(!site.plan&&!Object.hasOwn(site,'planPaid'))
 const stock=p.stock.slice(),expense=p.record.spent
 remove(w,site)
 assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,expense)
 assert.equal(expense,sum(cost))
 assert.equal(stock[1],before[1]-cost[1])
}
// The ordinary single-site Bridge placement uses the same exact receipt;
// its water footprint and normal placement requirements are unchanged.
{
 const {w,p,worker}=arena(),before=p.stock.slice()
 const spot=w.snap('bridge',108,110)
 w.footprint({...spot,size:types.bridge.size},j=>w.land[j]=0)
 const {sites:[bridge],cost}=build(w,worker,'bridge',spot.x,spot.y)
 assert.deepEqual(bridge.planPaid,cost);assert.deepEqual(p.stock,minus(before,cost))
 remove(w,bridge);assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
}
// The actual patch order uses the same receipt accounting and only bills
// the missing sections, not the old completed line. Legacy paid saves
// without receipts still refund their historical normal command costs.
{
 const {w,p,worker}=arena(),before=p.stock.slice()
 const old=[w.add(0,'pipe',110.5,110.5),w.add(0,'pipe',111.5,110.5)]
 w.recount()
 for(const s of old)remove(w,s)
 run(w,1)
 assert.deepEqual(p.stock,before)
 const gap=breaks(w,p).find(a=>a.includes(cell(110,110)))
 assert.equal(gap.length,2)
 const cost=price(p,'pipe').map(v=>v*gap.length),known=new Set(w.owned.map(o=>o.id))
 w.command(0,{kind:'up',what:'patch',ids:[worker.id],x:11050,y:11050,target:2,queue:false})
 const replacement=w.owned.filter(o=>o.k==='pipe'&&!known.has(o.id))
 assert.equal(replacement.length,2)
 assert.deepEqual(invoices(replacement),plus([0,0,0,0,0],cost))
 assert.deepEqual(p.stock,minus(before,cost))
 for(const s of replacement)delete s.planPaid
 const legacy=decode(encode(w))
 for(const s of replacement)remove(legacy,legacy.ids[s.id])
 assert.deepEqual(legacy.players[0].stock,before);assert.equal(legacy.players[0].record.spent,0)
}
// Test the actual late-order path: the build is paid, a God toggle and
// deletion are stamped next, and an arriving-late deletion is replayed
// exactly once on a rewind and on a fresh client.
{
 const {w,p,worker}=arena(),before=p.stock.slice(),start=clone(w),id=w.last+1
 const timeline=new Timeline(0,100)
 const add=(seq,stamp,cmd)=>timeline.add({seat:0,seq,stamp,nonce:'plan-'+seq},cmd)
 assert.equal(add(1,0,{kind:'build',what:'market',ids:[worker.id],x:12000,y:12000,target:0}),3)
 assert.equal(add(2,100,{kind:'chat',what:'/god',ids:[]}),4)
 assert.equal(add(4,100,{kind:'chat',what:'/god',ids:[]}),4)
 const play=(world,until)=>{while(world.tick<until){for(const o of timeline.due(world.tick))world.command(o.seat,o.c);world.step()}}
 play(w,3);const checkpoint=clone(w);play(w,7)
 assert(w.ids[id]?.plan)
 assert.equal(add(3,100,{kind:'delete',what:'',ids:[id],x:0,y:0,target:0}),4)
 assert.equal(add(3,100,{kind:'delete',what:'',ids:[id],x:0,y:0,target:0}),-1)
 timeline.rewind(3);play(checkpoint,7);timeline.rewind();play(start,7)
 assert(!checkpoint.ids[id]&&!start.ids[id])
 assert.deepEqual(checkpoint.players[0].stock,before);assert.equal(checkpoint.players[0].record.spent,0)
 assert.deepEqual(checkpoint.players.map(a=>a.stock),start.players.map(a=>a.stock))
}
console.log('Pass: exact civilian Market and line receipts, paid/free God toggles, both seats, partial refunds and rebuilds, begun/completed no refund, patch/legacy receipts, save/clone/late Timeline and zero false Prosperity income')


// Custom national prices are particularly important here: the road quote
// uses fixed base cost even where the nominal class price is cheaper.
// The old deletion credited the cheaper nominal amount and lost 15 Timber
// and 10 Steel on a normal five-section road in this fixture.
const pack=fs.mkdtempSync(path.join(os.tmpdir(),'plan-receipt-civ-'))
try{
 fs.writeFileSync(path.join(pack,'civilian-fixture.json'),JSON.stringify({name:'Civilian receipt fixture',bonuses:[
  {who:'road',cost:-50},{who:'market',cost:-20,buildTime:-7},{who:'pipe',cost:17,buildTime:-7}]}))
 const probe=`
 import assert from 'node:assert/strict'
 import {World,cell,N,nations,price,types} from './engine/sim.mjs'
 import {lineQuote} from './engine/barriers.mjs'
 import {quote as pipeQuote} from './engine/oil.mjs'
 import {assignLineReceipts} from './engine/plan_receipts.mjs'
 import {encode,decode} from './engine/save.mjs'
 const civ=nations.length-1
 assert.equal(nations[civ][0],'Civilian receipt fixture')
 const w=new World({players:[{civ},{civ:3}],map:0,size:0,seed:194},true),p=w.players[0]
 w.objs=w.players.map(a=>a.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 p.stock.fill(5000);const worker=w.add(0,'worker',75.5,75.5);w.recount()
 const before=p.stock.slice(),start=cell(80,100),end=cell(88,100)
 const allocate=()=>{const sites=[{},{},{}];assignLineReceipts(sites,[0,5,7]);return sites.map(s=>s.planPaid)}
 assert.deepEqual(allocate(),[[0,2,3],[0,2,2],[0,1,2]])
 const remove=(world,s)=>world.command(0,{ids:[s.id],kind:'delete',what:'',x:0,y:0,target:0})
 for(const k of ['road','pipe']){
  const quote=k==='road'?lineQuote(w,0,k,start,end,N):pipeQuote(w,0,start,end),old=new Set(w.owned)
  assert(quote.valid)
  if(k==='road')assert.notDeepEqual(price(p,k).map(v=>v*quote.route.length),quote.cost)
  w.command(0,{ids:[worker.id],kind:'build',what:k,x:8800,y:10000,target:start,queue:false})
  const sites=w.owned.filter(o=>o.k===k&&!old.has(o));assert.equal(sites.length,quote.route.length)
  assert.deepEqual(quote.cost.map((v,r)=>sites.reduce((n,s)=>n+s.planPaid[r],0)),quote.cost)
  const saved=decode(encode(w)),legacy=decode(encode(w))
  for(const site of sites){
   delete legacy.ids[site.id].planPaid
   remove(w,site);remove(saved,saved.ids[site.id]);remove(legacy,legacy.ids[site.id])
  }
  assert.deepEqual(p.stock,before);assert.equal(p.record.spent,0)
  assert.deepEqual(saved.players[0].stock,before);assert.equal(saved.players[0].record.spent,0)
  assert.deepEqual(legacy.players[0].stock,before);assert.equal(legacy.players[0].record.spent,0)
  w.step()
 }
 // A genuine fractional construction timer remains untouched. The first
 // labor tick consumes the receipt even though the site is unfinished.
 const marketCost=price(p,'market'),old=new Set(w.owned),spot=w.snap('market',110,100)
 assert(w.site('market',spot,0))
 w.command(0,{ids:[worker.id],kind:'build',what:'market',x:spot.x*100,y:spot.y*100,target:0})
 const market=w.owned.find(o=>o.k==='market'&&!old.has(o))
 assert(market&&!Number.isInteger(market.build));assert.deepEqual(market.planPaid,marketCost)
 const expected=Math.ceil(market.build)
 worker.x=market.x-market.size/2-.24;worker.y=market.y+.25;w.recount()
 let labor=0
 for(let t=0;t<900&&market.build;t++){const left=market.build;w.step();if(market.build<left)labor++}
 assert.equal(market.build,0);assert.equal(labor,expected);assert(!Object.hasOwn(market,'planPaid'))
 const stock=p.stock.slice(),expense=p.record.spent
 remove(w,market);assert.deepEqual(p.stock,stock);assert.equal(p.record.spent,expense)
 console.log('Pass: actual custom road/pipe quotes refunded exactly and fractional civilian construction pace preserved')
 `
 const r=spawnSync(process.execPath,['--input-type=module','-e',probe],{encoding:'utf8',env:{...process.env,AGE_OF_NUKES_CIVS:pack,CIVS:''}})
 assert.equal(r.status,0,r.stderr+r.stdout);console.log(r.stdout.trim())
}finally{fs.rmSync(pack,{recursive:true,force:true})}

// Real local desktop bridge: build actual paid and God-free civilian
// Market plans while paused, delete across God mode toggles and inspect
// restored real resources. No cheat injection or simulation test hook.
const {createServer}=await import('node:net')
const {once}=await import('node:events')
const {createInterface}=await import('node:readline')
const server=createServer().listen(0,'127.0.0.1')
await once(server,'listening')
const child=spawn(process.execPath,['engine/bridge.mjs',server.address().port,'plan-refund'],{stdio:'inherit'})
const timeout=setTimeout(()=>{child.kill();throw Error('Plan refund bridge test timed out')},25000)
try{
 const [socket]=await once(server,'connection'),it=createInterface({input:socket})[Symbol.asyncIterator]()
 const send=data=>socket.write(JSON.stringify(data)+'\n')
 const read=async check=>{for(;;){const v=await it.next();if(v.done)throw Error('Plan refund bridge closed');const p=JSON.parse(v.value);if(p.error)throw Error(p.error);if(check(p))return p}}
 const order=(kind,what,ids=[],x=0,y=0)=>send({op:'command',data:{kind,what,ids,x:x*100,y:y*100,target:0}})
 await read(p=>p.token==='plan-refund')
 send({op:'solo',name:'Civilian reservation audit',civ:3,level:0,map:0,size:0,count:2,resources:1,seed:194,god:false,reveal:2})
 await read(p=>p.init)
 send({op:'speed',speed:2,pause:true})
 const opening=await read(p=>p.units&&p.pause&&!p.god)
 const hq=opening.units.find(u=>u[1]==='hq'&&u[2]===0),workers=opening.units.filter(u=>u[1]==='worker'&&u[2]===0).map(u=>u[0])
 let request=0,used=[]
 const newSpot=async()=>{
  for(const r of [7,10,13,16])for(let a=0;a<12;a++){
   send({op:'check',request:++request,k:'market',x:hq[3]+Math.cos(a*Math.PI/6)*r,y:hq[4]+Math.sin(a*Math.PI/6)*r})
   const t=await read(p=>p.check==='market'&&p.request===request)
   if(t.valid&&!t.uncertain&&!used.some(s=>Math.hypot(s.x-t.x,s.y-t.y)<6)){used.push(t);return t}
  }
  throw Error('No legal civilian market site')
 }
 const marketOf=p=>p.units?.find(u=>u[2]===0&&u[1]==='market'&&u[7]>0&&u[9]>0)
 let spot=await newSpot()
 order('build','market',workers,spot.x,spot.y)
 const paid=await read(p=>!!marketOf(p))
 assert.deepEqual(paid.stock,minus(opening.stock,price({civ:3},'market')))
 const id=marketOf(paid)[0]
 order('chat','/god');await read(p=>p.units&&p.god&&p.pause)
 order('delete','',[id]);await read(p=>p.units&&!marketOf(p))
 order('chat','/god');const recovered=await read(p=>p.units&&!p.god&&p.pause)
 assert.deepEqual(recovered.stock,opening.stock)
 order('chat','/god');await read(p=>p.units&&p.god&&p.pause)
 spot=await newSpot()
 order('build','market',workers,spot.x,spot.y)
 const free=await read(p=>!!marketOf(p)),freeId=marketOf(free)[0]
 assert(free.god&&free.pause)
 order('chat','/god');const normal=await read(p=>p.units&&!p.god&&p.pause)
 assert.deepEqual(normal.stock,recovered.stock)
 order('delete','',[freeId]);const final=await read(p=>p.units&&!marketOf(p))
 assert.deepEqual(final.stock,normal.stock)
 socket.destroy()
 console.log('Pass: actual local desktop civilian Market placement and deletion across both God transitions preserves exact normal resources')
}finally{clearTimeout(timeout);child.kill();server.close()}
