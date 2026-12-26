// One commodity exchange per match, shared by every player, ally or rival.
// Each lot bought by anyone raises that commodity's price; each lot sold
// lowers it. Prices drift slowly back toward their base. Money is the
// currency, so it has no price of its own.
import {MONEY} from './rules.mjs'
import {trait} from './doctrine.mjs'

export const LOT=100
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

// Call once per simulated second.
export function recover(m){
 for(const r of GOODS){
  const v=m.price[r],gap=BASE[r]-v
  if(Math.abs(gap)<.01){m.price[r]=BASE[r];continue}
  m.price[r]=clampPrice(r,v+gap*RECOVER)
 }
}

// What every client sees: the price for one lot and the trend against base.
export function view(m,p){
 return {lot:LOT,buy:GOODS.map(r=>quote(m,r).buy),sell:GOODS.map(r=>proceeds(p,quote(m,r).sell)),
  trend:GOODS.map(r=>Math.round(m.price[r]/BASE[r]*100))}
}
