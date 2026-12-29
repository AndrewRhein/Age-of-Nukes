import {earn as earnProsperity} from './prosperity.mjs'
import {trait} from './doctrine.mjs'

// Each town center can commission one local civilian service wing. This
// is not a national technology: choosing one use of the building forecloses
// the other and destroying the site removes the investment and its benefits.
export const CHOICES=Object.freeze({
 districtHousing:{name:'Residential wing',cost:[0,170,60,0,100],time:300,homes:2,cap:16},
 districtExchange:{name:'Exchange wing',cost:[0,190,90,0,120],time:300,commission:10},
})
export const CANCEL='districtCancel'
export const isOrder=k=>k===CANCEL||Object.hasOwn(CHOICES,k)
const completeSite=(p,u)=>u?.k==='townCenter'&&u.i===p.id&&u.hp>0&&!u.build&&!u.plan
const active=(u,key)=>u?.k==='townCenter'&&u.hp>0&&!u.build&&!u.plan&&u.district?.kind===key&&u.district?.left===0
export const residential=u=>active(u,'districtHousing')?1:0
export const housing=u=>residential(u)*CHOICES.districtHousing.cap
// An installed wing is attached to its surviving building, like any other
// standing economic investment; an uncompleted order has no score.
export const value=u=>active(u,u?.district?.kind)?CHOICES[u.district.kind].cost.reduce((a,b)=>a+b,0):0

export function blocked(p,u,key){
 if(!completeSite(p,u))return 'Select your completed town center.'
 if(key===CANCEL)return u.district?.left>0?'':'There is no installation to cancel.'
 const choice=CHOICES[key]
 if(!choice)return 'Unknown town service.'
 if(u.district){
  if(u.district.left>0)return CHOICES[u.district.kind].name+' installing ('+Math.ceil(u.district.left/10)+'s).'
  return CHOICES[u.district.kind].name+' permanently installed here.'
 }
 if(!p.god&&choice.cost.some((v,r)=>v>p.stock[r]))return 'Insufficient supplies.'
 return ''
}

export function invoke(w,p,u,key){
 if(!isOrder(key))return false
 const why=blocked(p,u,key)
 if(why){w.note(p.id,why);return false}
 if(key===CANCEL){
  // Refund precisely what this site paid, even if God mode was toggled
  // after purchase. It was never part of a unit's production queue.
  for(const [r,v] of u.district.paid.entries()){
   if(v){(p.god?(p.savedStock||p.stock):p.stock)[r]+=v;p.record.spent-=v}
  }
  const name=CHOICES[u.district.kind].name
  delete u.district
  w.note(p.id,name+' canceled and supplies refunded.')
  return true
 }
 const choice=CHOICES[key],paid=choice.cost.map(v=>p.god?0:v)
 paid.forEach((v,r)=>{p.stock[r]-=v;p.record.spent+=v})
 u.district={kind:key,left:choice.time,paid,carry:0,earned:0}
 w.note(p.id,choice.name+' installation started.')
 return true
}

export function tick(w,u){
 const d=u.district
 if(!d?.left||!completeSite(w.players[u.i],u))return
 d.left=w.players[u.i].god?0:d.left-1
 if(!d.left)w.note(u.i,CHOICES[d.kind].name+' open at the town center.')
}

// Only genuine resource loads arriving at this exact upgraded center count.
// Fractions carry over between deliveries. No tax on refunds, market trades,
// starting stocks, transferred supplies or loads that are still aboard.
export function delivery(w,p,u,resource,amount){
 if(!active(u,'districtExchange')||u.i!==p.id||!Number.isInteger(resource)||resource<0||resource>2||!Number.isFinite(amount)||amount<=0)return 0
 const d=u.district,rate=CHOICES.districtExchange.commission
 // This is fresh Money income, not a market sale, so the general national
 // income modifier applies. Carry the weighted remainder across trips so
 // small and fractional deliveries receive the same total as a single load.
 const total=d.carry+amount*(trait(p,'income')||1),earned=Math.floor((total+1e-9)/rate)
 d.carry=Math.max(0,total-earned*rate)
 if(earned){
  p.stock[4]+=earned
  p.record.income+=earned
  earnProsperity(w,p.id,earned)
  w.results?.earn(p.id,4,earned)
  d.earned+=earned
 }
 return earned
}
export function report(p,u){
 const s=u.district
 return {kind:s?.kind||'',left:s?.left||0,total:s?CHOICES[s.kind].time:0,
  earned:s?.earned||0,capacity:housing(u),commissionRate:trait(p,'income')||1,options:Object.fromEntries([...Object.entries(CHOICES),[CANCEL,{}]].map(([key,c])=>[key,{
   cost:c.cost||s?.paid||[],time:c.time||0,blocked:blocked(p,u,key)}]))}
}

// Late, wealthy computer towns may choose the same service through the
// ordinary rules when it fits their local need. Leave early research money
// and normal construction plans alone.
export function aidComputer(w,p){
 if(w.tick<3600||w.tick%300!==p.id||!p.sites.townCenter||p.stock[1]<900||p.stock[2]<600||p.stock[4]<700)return
 const centers=w.owned.filter(u=>completeSite(p,u)&&!u.district)
 if(!centers.length)return
 if(p.cap<w.pop&&p.cap-p.used-p.pending<25)return invoke(w,p,centers[0],'districtHousing')
 const crew=w.army.filter(u=>u.i===p.id&&u.k==='worker'&&['gather','return'].includes(u.job))
 for(const u of centers)if(crew.filter(a=>w.gap(a,u)<12).length>=4)return invoke(w,p,u,'districtExchange')
}
