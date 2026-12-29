// A small, permanent civilian service addition at a single resource camp.
// It adds one accepted delivery resource; no extra cargo, income or labor.
import {housingPlanner as standardSolo} from './housing_planner.mjs'
import {planReceipt} from './plan_receipts.mjs'
export const depotAnnex=standardSolo
export const COST=Object.freeze([0,35,20,0,40]),DURATION=200
const BASE=Object.freeze({farm:0,lumber:1,mine:2})
export const CHOICES=Object.freeze({annexFood:0,annexTimber:1,annexSteel:2})
const NAME=['Food','Timber','Steel']
export const CANCEL='annexCancel'
export const eligible=k=>Object.hasOwn(BASE,k)
export const isOrder=k=>k===CANCEL||Object.hasOwn(CHOICES,k)
const completed=u=>eligible(u?.k)&&u.hp>0&&!u.build&&!u.plan
const active=u=>completed(u)&&u.depotAnnex?.left===0&&Object.hasOwn(CHOICES,u.depotAnnex.kind)&&CHOICES[u.depotAnnex.kind]!==BASE[u.k]
export const accepts=(u,r)=>!!u.depotAnnex&&active(u)&&CHOICES[u.depotAnnex.kind]===r
// Only paid, completed and surviving annexes are a standing investment.
export const value=u=>u.depotAnnex&&active(u)?u.depotAnnex.paid.reduce((a,b)=>a+b,0):0
export function blocked(p,u,key){
 if(!completed(u)||u.i!==p.id)return 'Select your completed civilian resource camp.'
 if(key===CANCEL)return u.depotAnnex?.left>0?'':'No installation to cancel.'
 if(!Object.hasOwn(CHOICES,key)||CHOICES[key]===BASE[u.k])return 'Choose a different delivery resource.'
 if(u.depotAnnex)return u.depotAnnex.left>0?'An annex is installing.':'This camp already has its permanent annex.'
 if(!p.god&&COST.some((v,r)=>v>p.stock[r]))return 'Insufficient supplies.'
 return ''
}
export function invoke(w,p,u,key){
 if(!depotAnnex(w.room)||p.id!==0||p.bot||!isOrder(key))return false
 const why=blocked(p,u,key)
 if(why){w.note(p.id,why);return false}
 if(key===CANCEL){
  const stock=p.god?(p.savedStock||p.stock):p.stock
  u.depotAnnex.paid.forEach((v,r)=>{if(v){stock[r]+=v;p.record.spent-=v}})
  delete u.depotAnnex
  w.note(p.id,'Depot annex canceled and supplies refunded.')
  return true
 }
 const paid=planReceipt(p,COST)
 paid.forEach((v,r)=>{p.stock[r]-=v;p.record.spent+=v})
 u.depotAnnex={kind:key,left:DURATION,paid}
 w.note(p.id,NAME[CHOICES[key]]+' depot annex installation started.')
 return true
}
export function tick(w,u){
 const a=u.depotAnnex
 if(!a?.left||!completed(u))return
 a.left=w.players[u.i].god?0:a.left-1
 if(!a.left)w.note(u.i,NAME[CHOICES[a.kind]]+' depot annex is open for deliveries.')
}
export function report(p,u){
 if(!completed(u)||u.i!==p.id)return null
 const a=u.depotAnnex
 const choices=Object.keys(CHOICES).filter(k=>CHOICES[k]!==BASE[u.k])
 return {base:BASE[u.k],kind:a?.kind||'',resource:a?CHOICES[a.kind]:-1,left:a?.left||0,total:DURATION,
  options:Object.fromEntries([...choices,CANCEL].map(key=>[key,{cost:key===CANCEL?(a?.paid||[]):COST,time:key===CANCEL?0:DURATION,blocked:blocked(p,u,key)}]))}
}
