// Versioned opt-in only. Existing ordinary matches and immutable authored
// scenario versions retain exactly their original renewable field rules.
// The ordinary room protocol must be coordinated before enabling by default.
import {level} from './gathering.mjs'
import {sharedEnabled} from './shared_rules.mjs'
import {price} from './roster.mjs'
import {spec} from './doctrine.mjs'
import {planReceipt} from './plan_receipts.mjs'

export const FINITE_FARM_RULES=1
// Online activation remains closed until the ordinary room protocol is
// advanced in a separate reviewed release. A remote marker alone cannot
// opt two peers into different simulation rules.
export const finiteFarms=room=>sharedEnabled(room,'finiteFarms')||room?.localPlaytestRulesVersion===1&&room.mode===0&&room.finiteFarmRules===FINITE_FARM_RULES&&!room.scenario&&!room.code&&
 !room.watch&&!room.city&&!room.front&&!room.stress&&!room.conquest&&!room.regicide
export const fieldYield=p=>[300,400,500][level(p,0)]
export const FARM_SUPPLIES_WAIT='Waiting for field supplies'

// A crop's total is fixed at planting completion. Later research applies
// only to the next planting, including automatic paid replanting.
export function plantField(o,p,resetCrop=true){
 o.fieldCapacity=fieldYield(p)
 o.stock=o.fieldCapacity
 if(resetCrop){o.crop=0;o.labor=0}
}
export function initialField(w,o,p,unfinished){
 if(!finiteFarms(w.room))return
 if(unfinished){o.stock=0;o.fieldCapacity=0}
 else plantField(o,p,false)
}
export function finalizeOpeningFields(w){
 if(!finiteFarms(w.room))return
 // Opening fields are placed before all start-era/national research is
 // applied. No field labor has occurred yet; preserve their visual stage.
 for(const o of w.owned)if(o.k==='field'&&!o.build)plantField(o,w.players[o.i],false)
}
export function exhaustedField(w,o){
 return finiteFarms(w.room)&&o?.k==='field'&&o.hp>0&&!o.build&&
  Number.isFinite(o.fieldCapacity)&&o.fieldCapacity>0&&o.stock===0
}
export function finishFieldHarvest(w,o){
 // The ordinary depletion path destroys exhausted neutral nodes. A finite
 // field is instead a vacant but still selectable, walkable plot.
 if(!exhaustedField(w,o))return false
 o.crop=0;o.labor=0
 return true
}
export function fieldWait(w,u,o,supplies=false){
 w.idle(u)
 u.job='blocked';u.target=o.id;u.retryAt=w.tick+20+u.id%10;u.retryLayout=w.layout
 if(supplies)u.fieldReplantWait=true
}
// A due but still unaffordable field keeps its truthful waiting status
// without bouncing through a one-tick gather job. Explicit queues or
// changed/missing plot ownership always return to normal dispatch logic.
export function keepFieldSupplyWait(w,u,p){
 const o=w.ids[u.task?.field]
 if(!u.fieldReplantWait||u.route.length||!exhaustedField(w,o)||o.i!==u.i||o.farmer!==u.id||p.god)return false
 if(price(p,'field').every((v,j)=>v<=p.stock[j]))return false
 u.retryAt=w.tick+20+u.id%10;u.retryLayout=w.layout
 return true
}
// Called only after the assigned farmer has delivered its final cargo and
// walked back into normal working distance of the same plot.
export function replantField(w,u,o,ticksPerSecond){
 if(!exhaustedField(w,o)||u.k!=='worker'||u.i!==o.i||u.task?.field!==o.id||
    o.farmer!==u.id||u.cargo||u.route.length||u.inside||w.gap(u,o)>.8)return false
 const p=w.players[u.i],cost=price(p,'field')
 if(!p.god&&cost.some((v,j)=>v>p.stock[j])){fieldWait(w,u,o,true);return false}
 const receipt=planReceipt(p,cost)
 if(!w.pay(p,'field')){fieldWait(w,u,o,true);return false}
 // Reuse precisely the existing field footprint and ID. This is a real
 // paid, unfinished construction plan, not a free crop reset. Existing
 // unstarted-plan refund and labor rules apply.
 o.plan=true;o.planPaid=receipt;o.hp=o.max*.12;o.build=spec(p,'field').time*ticksPerSecond
 o.stock=0;o.fieldCapacity=0;o.crop=0;o.labor=0;o.crew=u.id
 w.idle(u)
 u.project={x:o.x,y:o.y};u.job='build';u.target=o.id;u.dest={x:o.x,y:o.y}
 return true
}
