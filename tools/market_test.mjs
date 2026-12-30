// The live market: one order book per match, shared by every player.
import assert from 'node:assert/strict'
import {World,types,N,cell} from '../engine/sim.mjs'
import {BASE,LOT,quote,view,createMarket,trade,recover,RESERVE_INTERVAL,RESERVE_LEVELS} from '../engine/market.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

function arena(){
 const w=new World({players:[{civ:0},{civ:1},{civ:2}],seed:41,map:0})
 w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice()
 w.ids=Object.fromEntries(w.objs.map(a=>[a.id,a]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0)
 w.reserves.clear();w.layoutChanged()
 for(const p of w.players)p.stock=[5000,5000,5000,5000,20000]
 w.recount()
 return w
}
const run=(w,n)=>{for(let i=0;i<n;i++)w.step()}
const swap=(w,i,a,what,queue=false)=>w.command(i,{kind:'up',ids:[a.id],what,x:0,y:0,queue})

// Prices start at base. Buying pays more than selling, so a round trip loses.
{
 const m=createMarket()
 for(let r=0;r<4;r++){
  const q=quote(m,r)
  assert(q.buy>BASE[r]&&q.sell<BASE[r],'spread '+r)
 }
 const p={stock:[0,0,0,0,1000]}
 assert.equal(trade(m,p,2,false),1)
 assert.equal(p.stock[2],LOT)
 assert.equal(trade(m,p,2,true),1)
 assert.equal(p.stock[2],0)
 assert(p.stock[4]<1000,'buy then sell made Money')
}
console.log('Pass: base prices, spread and no round-trip profit')

// Every buy raises the price for everyone, and it keeps rising.
{
 const w=arena(),[a,b,c]=w.players
 const ma=w.add(0,'market',80.5,80.5),mb=w.add(1,'market',120.5,120.5),mc=w.add(2,'market',80.5,120.5)
 w.recount()
 const start=quote(w.market,3).buy
 let last=start
 for(let i=0;i<10;i++){
  const before=a.stock[4]
  swap(w,0,ma,'buy3')
  assert.equal(before-a.stock[4],last,'charged the quoted price')
  const now=quote(w.market,3).buy
  assert(now>last,'price did not rise')
  last=now
 }
 assert.equal(a.stock[3],5000+10*LOT)
 // Player 1 never traded, yet pays the higher price that player 0 caused.
 const before=b.stock[4]
 swap(w,1,mb,'buy3')
 assert.equal(before-b.stock[4],last)
 assert(last>start*1.3)
 // Selling by a third player lowers it again for everyone.
 const high=w.market.price[3]
 swap(w,2,mc,'sell3',true) // Shift sells five lots
 assert.equal(c.stock[3],5000-5*LOT)
 assert(w.market.price[3]<high)
 assert.equal(w.market.sold[3],5)
 assert.equal(w.market.bought[3],11)
 // Other commodities did not move.
 for(const r of [0,1,2])assert.equal(w.market.price[r],BASE[r])
}
console.log('Pass: shared prices between players, rising with buying, falling with selling, Shift for five lots')

// Selling floods the market: each lot brings less Money.
{
 const w=arena(),p=w.players[0],m=w.add(0,'market',80.5,80.5)
 w.recount()
 let last=Infinity
 for(let i=0;i<20;i++){
  const before=p.stock[4]
  swap(w,0,m,'sell1')
  const got=p.stock[4]-before
  assert(got<=last&&got>0)
  last=got
 }
 assert.equal(p.stock[1],5000-20*LOT)
 assert(last<quote(createMarket(),1).sell*.6)
}
console.log('Pass: heavy selling drives the price down')

// Every resource can be sold for Money and bought with Money; nothing else.
{
 const w=arena(),p=w.players[0],m=w.add(0,'market',80.5,80.5)
 w.recount()
 for(let r=0;r<4;r++){
  const stock=p.stock.slice()
  swap(w,0,m,'sell'+r)
  assert.equal(p.stock[r],stock[r]-LOT)
  assert(p.stock[4]>stock[4])
  swap(w,0,m,'buy'+r)
  assert.equal(p.stock[r],stock[r])
 }
 const stock=p.stock.slice()
 for(const what of ['buy4','sell4','swap0','buy9'])swap(w,0,m,what)
 assert.deepEqual(p.stock,stock)
}
console.log('Pass: all four goods trade for Money, Money itself is not a good')

// Short of stock or Money, or with an unfinished or foreign market, nothing trades.
{
 const w=arena(),p=w.players[0],m=w.add(0,'market',80.5,80.5)
 const site=w.add(0,'market',100.5,80.5,true),rival=w.add(1,'market',120.5,80.5)
 w.recount()
 p.stock=[50,0,0,0,40]
 swap(w,0,m,'sell0');swap(w,0,m,'buy2')
 swap(w,0,site,'buy2');swap(w,0,rival,'buy2')
 assert.deepEqual(p.stock,[50,0,0,0,40])
 assert.deepEqual(w.market.price,BASE)
 p.stock=[1000,0,0,0,40]
 swap(w,0,site,'sell0')
 assert.equal(p.stock[0],1000)
 swap(w,0,m,'sell0',true)
 assert.equal(p.stock[0],500)
}
console.log('Pass: no trade without goods, Money or a finished market of your own')

// Prices drift back toward base slowly: still high after a minute,
// close to base after twenty. Overselling recovers the same way.
{
 const m=createMarket(),p={stock:[0,0,0,0,1e9],god:false}
 trade(m,p,0,false,30)
 const peak=m.price[0]
 assert(peak>BASE[0]*2)
 for(let s=0;s<60;s++)recover(m)
 assert(m.price[0]<peak&&m.price[0]>BASE[0]*1.6,'recovered too fast '+m.price[0])
 for(let s=0;s<1140;s++)recover(m)
 assert(Math.abs(m.price[0]-BASE[0])<BASE[0]*.02,'did not recover '+m.price[0])
 p.stock[1]=1e6
 trade(m,p,1,true,30)
 assert(m.price[1]<BASE[1]*.5)
 for(let s=0;s<1200;s++)recover(m)
 assert(Math.abs(m.price[1]-BASE[1])<BASE[1]*.02)
 // The simulation recovers once per second.
 const w=arena(),a=w.players[0],mk=w.add(0,'market',80.5,80.5)
 w.recount()
 swap(w,0,mk,'buy0',true);swap(w,0,mk,'buy0',true)
 const high=w.market.price[0]
 run(w,9)
 assert.equal(w.market.price[0],high)
 run(w,1)
 assert(w.market.price[0]<high)
}
console.log('Pass: slow recovery toward base after buying or selling')

// The client sees one price list for everybody.
{
 const w=arena(),m=w.add(0,'market',80.5,80.5)
 w.recount()
 const v=view(w.market)
 assert.equal(v.lot,LOT)
 assert.equal(v.buy.length,4)
 assert.deepEqual(v.trend,[100,100,100,100])
 swap(w,0,m,'buy2',true)
 const after=view(w.market)
 assert(after.buy[2]>v.buy[2]&&after.sell[2]>v.sell[2]&&after.trend[2]>100)
}
console.log('Pass: live price view')

// Markets train trade trucks, and a market is a trade terminal.
{
 const w=arena(),p=w.players[0]
 // A 4 x 4 market sits one tile in from where a 6 x 6 one did, touching the same road.
 const depot=w.add(0,'market',78,86),m=w.add(0,'market',114,86)
 for(let x=80;x<=110;x+=2)w.add(0,'road',x+1,87)
 w.recount()
 assert(w.orders(m).includes('trade'))
 w.command(0,{kind:'go',ids:[m.id],target:depot.id,x:depot.x*100,y:depot.y*100})
 w.command(0,{kind:'train',ids:[m.id],what:'trade',x:0,y:0})
 assert.equal(m.q.length,1)
 const steel=p.stock[2]
 let truck
 for(let t=0;t<900&&p.stock[2]===steel;t++){
  w.step()
  truck??=w.owned.find(u=>u.k==='trade')
 }
 assert(truck,'market released no truck')
 assert.equal(truck.job,'trade')
 assert(p.stock[2]>steel,'market route did not pay')
 // Short trips pay little: a 40 tile route brings about 13 Steel.
 assert(truck.trade.value<=14,'truck load '+truck.trade.value)
}
console.log('Pass: markets sell trade trucks and receive them, with small loads')

// A reserve is opt-in and private, not extra revenue from multiple markets.
{
 const w=arena(),p=w.players[0],rival=w.add(1,'market',110,80)
 const m=w.add(0,'market',80,80),m2=w.add(0,'market',90,80),site=w.add(0,'market',100,80,true)
 w.recount();p.stock[0]=650
 swap(w,0,rival,'reserve0');swap(w,0,site,'reserve0')
 assert.deepEqual(view(w.market,p).reserve,[0,0,0,0])
 swap(w,0,m,'reserve0')
 assert.deepEqual(view(w.market,p).reserve,[500,0,0,0])
 assert.deepEqual(view(w.market,w.players[1]).reserve,[0,0,0,0])
 run(w,RESERVE_INTERVAL-1);assert.equal(p.stock[0],650)
 run(w,1);assert.equal(p.stock[0],550);assert.equal(w.market.sold[0],1)
 run(w,RESERVE_INTERVAL);assert.equal(p.stock[0],550)
 // Saved or cloned orders produce the same subsequent outcome.
 p.stock[0]=950
 const copied=clone(w),saved=decode(encode(w))
 for(const world of [w,copied,saved])run(world,RESERVE_INTERVAL)
 for(const world of [copied,saved]){
  assert.deepEqual(world.players[0].stock,p.stock)
  assert.deepEqual(world.market,w.market)
  assert.deepEqual(world.players[0].marketReserve,p.marketReserve)
 }
 m.hp=0;m2.hp=0
 run(w,RESERVE_INTERVAL);assert.equal(p.stock[0],850)
 const replacement=w.add(0,'market',84,84)
 w.recount();run(w,RESERVE_INTERVAL);assert.equal(p.stock[0],750)
 for(let i=0;i<RESERVE_LEVELS.length-1;i++)swap(w,0,replacement,'reserve0')
 assert.equal(p.marketReserve[0],0)
 run(w,RESERVE_INTERVAL);assert.equal(p.stock[0],750)
 // Each good has an independent threshold; exact reserves are protected.
 for(const r of [1,2,3])swap(w,0,replacement,'reserve'+r)
 p.stock[1]=600;p.stock[2]=599;p.stock[3]=500
 run(w,RESERVE_INTERVAL)
 assert.deepEqual(p.stock.slice(0,4),[750,500,599,500])
 assert.deepEqual(p.marketReserve,[0,500,500,500])
}
console.log('Pass: private automatic sales, exact reserve, cadence, one order across markets, rebuilding and checkpoint persistence')
