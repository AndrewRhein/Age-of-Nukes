// A civilian reservation retains the exact supplies paid until labor
// begins. Keep this bookkeeping separate from placement and build pacing.
// Armed/defensive structures and military production facilities are excluded.
import {types,price} from './roster.mjs'
const CIVILIAN_PLANS=new Set(['home','flats','office','farm','field','lumber','mine','market','university','oil','refinery','bridge','road','pipe'])
export const civilianPlan=k=>CIVILIAN_PLANS.has(k)
export const planReceipt=(p,cost)=>cost.map(v=>p.god?0:v)

// Line quotes are the authoritative charge (roads intentionally use the
// fixed per-section cost). Each newly reserved section receives its exact
// share; use integer division and a deterministic remainder distribution
// so deleting any subset can never refund more than the line actually paid.
export function assignLineReceipts(sites,paid){
 for(let i=0;i<sites.length;i++)sites[i].planPaid=paid.map(v=>
  Math.floor(v/sites.length)+Number(i<v%sites.length))
}

export function refundCivilianPlan(p,o){
 if(!o.plan||!civilianPlan(o.k))return false
 // Legacy normal reservations preceded receipts. Their original road
 // charge used the fixed cost, not a nation's nominal adjusted price.
 // Older God-mode reservations are ambiguous; we cannot reconstruct
 // their historical charge, so retain the legacy normal-price fallback.
 const paid=o.planPaid??(o.k==='road'?types.road.cost:price(p,o.k))
 const stock=p.god?(p.savedStock||p.stock):p.stock
 paid.forEach((v,r)=>{if(v){stock[r]+=v;p.record.spent-=v}})
 delete o.planPaid
 return true
}
