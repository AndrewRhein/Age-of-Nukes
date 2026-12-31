// Actual paid peaceful Market policies and standing purchase/sale receipts
// for the native current-selection test. No simulation or protocol edits.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {World,useSize,nations} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Results} from '../engine/results.mjs'
import {price} from '../engine/roster.mjs'
import {view as marketView,quote} from '../engine/market.mjs'
const [phase,dir]=process.argv.slice(2),file=k=>join(dir,k),write=(k,v)=>writeFileSync(file(k),JSON.stringify(v)),read=k=>JSON.parse(readFileSync(file(k),'utf8'))
// The native fixture uses the UK, which now receives 10% extra sale proceeds.
// Independent oracle: the market buy quote is unchanged; floor the raw sell
// quote once after the nation bonus. Do not use the product's proceeds helper.
const uk=nations.findIndex(n=>n[0]==='United Kingdom');assert.equal(uk,3,'native fixture UK seat index')
const prices=(w,p)=>{
 assert.equal(p.civ,uk)
 const buy=quote(w.market,1).buy,rawSell=quote(w.market,2).sell,sell=Math.floor(rawSell*1.1),view=marketView(w.market,p)
 assert.equal(buy,115);assert.equal(rawSell,119);assert.equal(sell,130)
 assert.equal(view.buy[1],buy,'displayed timber buy quote');assert.equal(view.sell[2],sell,'displayed UK steel sale proceeds')
 return {buy,sell,view}
}
const emptyReceipt=()=>({bought:[0,0,0,0],sold:[0,0,0,0],moneySpent:0,moneyReceived:0})
if(phase==='prepare'){
 const w=new World({players:[{civ:uk},{civ:uk}],map:0,size:0,seed:194,resources:1},true)
 for(const p of w.players){p.hq.x=20.5+12*p.id;p.hq.y=170.5;p.bot=false;p.stock.fill(10000)}
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.wild=[];w.carcasses=[]
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const worker=w.add(0,'worker',96.5,100.5);w.recount();const p=w.players[0],cost=price(p,'market')
 // The direct World fixture has no desktop bridge to instantiate the observer.
 // Start the actual recorder at tick zero and carry it through both saved worlds.
 assert.equal(w.tick,0);w.results=new Results(w);assert.deepEqual(w.results.rows[0].marketExchange,emptyReceipt())
 function build(x,y){const before=p.stock.slice(),last=w.last;w.command(0,{ids:[worker.id],kind:'build',what:'market',x:x*100,y:y*100});const site=w.ids[w.last];assert(w.last>last&&site.k==='market'&&site.plan);assert.deepEqual(p.stock,before.map((v,i)=>v-(cost[i]||0)));while(site.build)w.step();assert.equal(site.hp,site.max);return site}
 const market=build(100,100),other=build(110,100)
 p.stock[1]=450;p.stock[2]=650;p.stock[4]=2000
 assert(!p.marketRestock?.some(Boolean)&&!p.marketReserve?.some(Boolean))
 const row=u=>{const a=Array(38).fill(null);a[0]=u.id;a[1]=u.k;a[2]=u.i;a[3]=u.x;a[4]=u.y;a[7]=u.hp;a[8]=u.max;a[9]=u.build;a[14]=0;a[15]='idle';a[17]=w.orders(u);a[18]=u.q.map(q=>[q.k,q.left,q.serial]);a[19]=[];a[21]=0;a[23]=0;a[24]=[];a[26]=-1;a[27]=13;a[28]='defensive';a[29]=0;a[30]=[];a[31]='';a[32]=-1;a[33]=0;a[36]=0;a[37]=false;return a}
 const fixture=()=>({market:row(market),other:row(other),worker:row(worker),hq:row(p.hq),state:{stock:p.stock.map(Math.floor),used:p.used,cap:p.cap,pending:p.pending,era:p.era,tech:p.tech,locks:{},win:w.win,dead:p.dead,tick:w.tick,market:prices(w,p).view,researchPrices:{},finances:{gain:{}}},popLimit:w.pop})
 const base=fixture();writeFileSync(file('base.bin'),encode(w))
 const before=p.stock.slice(),truck=price(p,'trade');w.command(0,{ids:[market.id],kind:'train',what:'trade',target:0,x:0,y:0});assert.equal(market.q.length,1);assert.deepEqual(market.q[0].paid,truck);assert.deepEqual(p.stock,before.map((v,i)=>v-(truck[i]||0)))
 const queued=fixture();writeFileSync(file('queued.bin'),encode(w));write('rows.json',{base,queued})
 console.log('Pass: two actual paid Markets, all standing policies Off, real paid Trade Truck queue for price/queue-view transition')
}else{
 assert.equal(phase,'verify');const cases=read('packets.json');assert(cases.length>0)
 for(const c of cases){const bytes=readFileSync(file(c.snapshot+'.bin')),w=decode(bytes),clean=decode(bytes);useSize(w.n);const p=w.players[0],control=clean.players[0],before=p.stock.slice()
  const {buy,sell}=prices(w,p),ids=w.owned.filter(o=>o.k==='market'&&o.i===p.id).map(o=>o.id)
  assert.deepEqual(w.results.rows[0].marketExchange,emptyReceipt())
  assert.equal(c.packets.length,c.keys.length)
  for(const [j,packet] of c.packets.entries()){assert.equal(packet.op,'command');assert.equal(packet.data.kind,'up');assert.equal(packet.data.what,c.keys[j]);assert.deepEqual(packet.data.ids,[c.id]);assert(ids.includes(c.id));w.command(0,packet.data)}
  assert.deepEqual(p.stock,before,'policy selection itself must not immediately trade');assert.deepEqual(w.results.rows[0].marketExchange,emptyReceipt())
  const target=Math.ceil((w.tick+1)/50)*50+1
  if(c.kind==='all'){
   assert.deepEqual(p.marketRestock,[500,500,500,500]);assert.deepEqual(p.marketReserve,[0,0,0,0]);assert.equal(p.marketCashFloor,2000)
   // Exact ordinary policy cycles/sequence, not an invented batch order.
   continue
  }
  if(c.kind==='other'){assert.equal(p.marketReserve[3],500);continue}
  if(c.kind==='valid'){assert.equal(p.marketRestock[1],500);assert.equal(p.marketReserve[2],500);assert.equal(p.marketCashFloor,2000)}
  if(c.kind==='return'){assert.equal(p.marketRestock[1],500);assert.equal(p.marketReserve?.[2]||0,0);assert.equal(p.marketCashFloor??1000,1000)}
  while(w.tick<target)w.step();while(clean.tick<target)clean.step()
  const delta=p.stock.map((v,i)=>v-control.stock[i]);assert.equal(clean.market.bought[1],0);assert.equal(clean.market.sold[2],0);assert.deepEqual(clean.results.rows[0].marketExchange,emptyReceipt())
  if(c.kind==='valid'){assert.equal(w.market.bought[1],1);assert.equal(w.market.sold[2],1);assert.deepEqual(delta,[0,100,-100,0,sell-buy]);assert.deepEqual(w.results.rows[0].marketExchange,{bought:[0,1,0,0],sold:[0,0,1,0],moneySpent:buy,moneyReceived:sell});assert(p.stock[4]>=2000)}
  else if(c.kind==='return'){assert.equal(w.market.bought[1],1);assert.equal(w.market.sold[2],0);assert.deepEqual(delta,[0,100,0,0,-buy]);assert.deepEqual(w.results.rows[0].marketExchange,{bought:[0,1,0,0],sold:[0,0,0,0],moneySpent:buy,moneyReceived:0});assert(p.stock[4]>=1000)}
  else{assert.equal(c.kind,'stale');assert.deepEqual(w.market,clean.market);assert.deepEqual(delta,[0,0,0,0,0]);assert.deepEqual(w.results.rows[0].marketExchange,emptyReceipt());assert.deepEqual(marketView(w.market,p),marketView(clean.market,control));assert(!p.marketRestock?.some(Boolean)&&!p.marketReserve?.some(Boolean));assert.equal(p.marketCashFloor??1000,1000)}
 }
 console.log(`Pass: ${cases.length} actual native policy sequences: valid ordinary cycles, exact automatic paid purchase/sale/cash floor, queue return, and exact clean stale controls with no unrequested trade`)
}
