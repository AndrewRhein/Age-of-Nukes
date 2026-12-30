// One commodity exchange per match, shared by every player, ally or rival.
// Each lot bought by anyone raises that commodity's price; each lot sold
// lowers it. Prices drift slowly back toward their base. Money is the
// currency, so it has no price of its own.
import {MONEY} from './rules.mjs'
import {trait} from './doctrine.mjs'

export const LOT=100
export const RESERVE_LEVELS=[0,500,1000,2000,5000,10000,15000,20000]
export const DEFAULT_CASH_FLOOR=1000
export const RESERVE_INTERVAL=50 // one lot per good per five simulated seconds
export const GOODS=[0,1,2,3] // Food, Timber, Steel, Oil
// Money per 100 units with nobody trading.
export const BASE=[100,100,140,200]
// Every lot moves the price by 3%. Buying pays a 15% premium and selling
// takes a 15% discount on the mid price, so a round trip always loses.
const STEP=1.03,SPREAD=.15,FLOOR=.25,CEILING=25
// Each second the price closes 0.4% of its gap to base: about a three
// minute half-life, slow enough that heavy buying keeps prices high.
const RECOVER=.004
const cents=x=>Math.round(x*100)/100

export function createMarket(){
 return {price:BASE.slice(),bought:[0,0,0,0],sold:[0,0,0,0]}
}
export function quote(m,r){
 const mid=m.price[r]
 return {buy:Math.ceil(mid*(1+SPREAD)),sell:Math.max(1,Math.floor(mid*(1-SPREAD)))}
}
// What a seller is paid. Some nations have better terms; the price is the same.
export const proceeds=(p,v)=>Math.floor(v*(trait(p,'trade')||1))
const clampPrice=(r,v)=>cents(Math.min(BASE[r]*CEILING,Math.max(BASE[r]*FLOOR,v)))

// Trade whole lots for one player. Returns the number of lots completed.
export function trade(m,p,r,sell,lots=1){
 if(!GOODS.includes(r))return 0
 let done=0
 for(;done<lots;done++){
  const q=quote(m,r)
  if(sell){
   if(!p.god&&p.stock[r]<LOT)break
   p.stock[r]-=LOT;p.stock[MONEY]+=proceeds(p,q.sell)
   m.price[r]=clampPrice(r,m.price[r]/STEP);m.sold[r]++
  }else{
   if(!p.god&&p.stock[MONEY]<q.buy)break
   p.stock[MONEY]-=q.buy;p.stock[r]+=LOT
   m.price[r]=clampPrice(r,m.price[r]*STEP);m.bought[r]++
  }
 }
 return done
}

// The three actual in-match entry points share this observer wrapper.
// Keep trade's quotes, rounding, partial fills and stock mutation intact.
// The synchronous before/after Money difference is the actual cash flow,
// not an estimate from a new quote or the net project-spend record.
export function recordedTrade(w,p,r,sell,lots=1){
 const before=p.stock[MONEY],done=trade(w.market,p,r,sell,lots)
 if(done)w.results?.marketReceipt(p.id,r,sell,done,sell?p.stock[MONEY]-before:before-p.stock[MONEY])
 return done
}

// Call once per simulated second.
export function recover(m){
 for(const r of GOODS){
  const v=m.price[r],gap=BASE[r]-v
  if(Math.abs(gap)<.01){m.price[r]=BASE[r];continue}
  m.price[r]=clampPrice(r,v+gap*RECOVER)
 }
}

// A standing sale is voluntary, private, and never crosses its reserve.
export function cycleReserve(p,r){
 if(!GOODS.includes(r))return
 const levels=p.marketReserve??=Array(4).fill(0)
 levels[r]=nextLevel(levels[r])
 if(levels[r]&&p.marketRestock)p.marketRestock[r]=0
}
const nextLevel=value=>RESERVE_LEVELS[(RESERVE_LEVELS.indexOf(value)+1)%RESERVE_LEVELS.length]
export function cycleRestock(p,r){
 if(!GOODS.includes(r))return
 const levels=p.marketRestock??=Array(4).fill(0)
 levels[r]=nextLevel(levels[r])
 if(levels[r]&&p.marketReserve)p.marketReserve[r]=0
}
export function cycleCashFloor(p){
 p.marketCashFloor=nextLevel(p.marketCashFloor??DEFAULT_CASH_FLOOR)
}
// Legacy saves have no buy policy or cash floor. If an imported save has
// conflicting or malformed values, keep valid sales and clear conflicts.
export function sanitizePolicy(p){
 const levels=a=>GOODS.map(r=>RESERVE_LEVELS.includes(a?.[r])?a[r]:0)
 if(p.marketReserve!==undefined)p.marketReserve=levels(p.marketReserve)
 if(p.marketRestock!==undefined)p.marketRestock=levels(p.marketRestock).map((v,r)=>p.marketReserve?.[r]?0:v)
 if(p.marketCashFloor!==undefined&&!RESERVE_LEVELS.includes(p.marketCashFloor))p.marketCashFloor=DEFAULT_CASH_FLOOR
}
export function sellSurplus(w){
 if(w.tick%RESERVE_INTERVAL!==0)return
 for(const p of w.players){
  if(p.dead||p.forfeit||p.god||!p.marketReserve?.some(Boolean))continue
  if(!hasMarket(w,p))continue
  for(const r of GOODS){
   const reserve=p.marketReserve[r]
   if(reserve>0&&p.stock[r]>=reserve+LOT)recordedTrade(w,p,r,true)
  }
 }
}

const hasMarket=(w,p)=>w.owned.some(a=>a.i===p.id&&a.k==='market'&&a.hp>0&&!a.build&&!a.plan)

// Purchases use the same market as manual transactions. Process after the
// established standing sales, in stable seat and resource order. Cash
// is checked afresh before every lot; several enabled goods cannot spend
// the same Money twice. A corrupt/legacy conflicting policy favors sale.
export function buyShortages(w){
 if(w.tick%RESERVE_INTERVAL!==0)return
 for(const p of w.players){
  if(p.dead||p.forfeit||p.god||!p.marketRestock?.some(Boolean)||!hasMarket(w,p))continue
  const floor=p.marketCashFloor??DEFAULT_CASH_FLOOR
  for(const r of GOODS){
   const target=p.marketRestock[r]
   if(!(target>0)||p.marketReserve?.[r]>0||p.stock[r]>=target)continue
   if(p.stock[MONEY]-quote(w.market,r).buy>=floor)recordedTrade(w,p,r,false)
  }
 }
}

// Quotes are public. The standing policies are only for the local seat.
export function view(m,p,privatePolicy=true){
 return {lot:LOT,buy:GOODS.map(r=>quote(m,r).buy),sell:GOODS.map(r=>proceeds(p,quote(m,r).sell)),
  trend:GOODS.map(r=>Math.round(m.price[r]/BASE[r]*100)),
  ...(privatePolicy?{reserve:p?.marketReserve?.slice()??[0,0,0,0],restock:p?.marketRestock?.slice()??[0,0,0,0],
   cashFloor:p?.marketCashFloor??DEFAULT_CASH_FLOOR}:{})}
}
