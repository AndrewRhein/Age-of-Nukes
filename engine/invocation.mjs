import {healWithFeedback} from './unit_effect_feedback.mjs'
import {magicEnabled} from './match_options.mjs'
// Original fantasy RTS abilities. All effects concern abstract game-only
// civilian entities; no weapons, real-world physical or biological model.
import {housingPlanner as standardSolo} from './housing_planner.mjs'
import {planReceipt} from './plan_receipts.mjs'
export const CHARTER='sanctuaryCharter',CANCEL_CHARTER='sanctuaryCancel',CANCEL_CAST='invokerCancel'
export const ARCHIVE='sanctuaryArchive',CANCEL_ARCHIVE='sanctuaryArchiveCancel'
export const ARCHIVE_COST=Object.freeze([0,90,60,0,180]),ARCHIVE_TIME=250,ARCHIVE_RADIUS=8
export const CHARTER_COST=Object.freeze([0,120,60,0,150]),CHARTER_TIME=200,PROTECTION=6
export const FAITH_CAP=1000,FAITH_START=400,RANGE=8,CHANNEL=30,EVENT_TIME=44
export const SPELLS=Object.freeze({
 invokerHush:{name:'Lantern Hush',cost:450,radius:4,duration:120},
 invokerStone:{name:'Stonewake',cost:650,radius:4,fraction:.10},
 invokerTide:{name:'Tidemirror',cost:550,radius:4,duration:180,water:true},
 invokerMend:{name:'Mending Light',cost:500,radius:3,fraction:.10}
})
const CIVILIAN_SITES=new Set(['home','flats','office','farm','lumber','mine','market','university'])
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
export const localInvoker=(w,p)=>magicEnabled(w.room)&&standardSolo(w.room)&&p?.id===0&&!p.bot
export const isOrder=k=>k===CHARTER||k===CANCEL_CHARTER||k===ARCHIVE||k===CANCEL_ARCHIVE||k===CANCEL_CAST||Object.hasOwn(SPELLS,k)
const university=u=>u?.k==='university'&&u.hp>0&&!u.build&&!u.plan
export const sanctuary=u=>university(u)&&u.sanctuaryCharter?.left===0
export const archived=u=>sanctuary(u)&&u.sanctuaryArchive?.left===0
export const protectionRadius=u=>archived(u)?ARCHIVE_RADIUS:PROTECTION
export const charterValue=u=>sanctuary(u)?u.sanctuaryCharter.paid.reduce((a,b)=>a+b,0)+(archived(u)?u.sanctuaryArchive.paid.reduce((a,b)=>a+b,0):0):0
export const canTrain=(w,p,u)=>sanctuary(u)&&localInvoker(w,p)&&u.i===p.id
export function protectedAt(w,point){
 return w.owned.some(o=>o.sanctuaryCharter&&sanctuary(o)&&sq(o,point)<=protectionRadius(o)**2)
}
export function charterBlocked(p,u,key){
 if(!university(u)||u.i!==p.id)return 'Select your completed University.'
 if(key===CANCEL_CHARTER)return u.sanctuaryCharter?.left>0?'':'No Sanctuary installation to cancel.'
 if(u.sanctuaryCharter)return u.sanctuaryCharter.left>0?'Sanctuary Charter is installing.':'Sanctuary Charter permanently installed.'
 if(!p.god&&CHARTER_COST.some((v,r)=>v>p.stock[r]))return 'Insufficient supplies.'
 return ''
}
function charter(w,p,u,key){
 const why=charterBlocked(p,u,key)
 if(why){w.note(p.id,why);return false}
 if(key===CANCEL_CHARTER){
  const stock=p.god?(p.savedStock||p.stock):p.stock
  u.sanctuaryCharter.paid.forEach((v,r)=>{if(v){stock[r]+=v;p.record.spent-=v}})
  delete u.sanctuaryCharter;w.note(p.id,'Sanctuary installation canceled and supplies refunded.');return true
 }
 const paid=planReceipt(p,CHARTER_COST)
 paid.forEach((v,r)=>{p.stock[r]-=v;p.record.spent+=v})
 u.sanctuaryCharter={left:CHARTER_TIME,paid}
 w.note(p.id,'Sanctuary Charter installation started.');return true
}
export function archiveBlocked(p,u,key){
 if(!sanctuary(u)||u.i!==p.id)return 'Select your completed Sanctuary.'
 if(key===CANCEL_ARCHIVE)return u.sanctuaryArchive?.left>0?'':'No Archive research to cancel.'
 if(u.sanctuaryArchive)return u.sanctuaryArchive.left>0?'Archive research is in progress.':'Archive permanently researched.'
 if(!p.god&&ARCHIVE_COST.some((v,r)=>v>p.stock[r]))return 'Insufficient supplies.'
 return ''
}
function archive(w,p,u,key){
 const why=archiveBlocked(p,u,key)
 if(why){w.note(p.id,why);return false}
 if(key===CANCEL_ARCHIVE){const stock=p.god?(p.savedStock||p.stock):p.stock;u.sanctuaryArchive.paid.forEach((v,r)=>{if(v){stock[r]+=v;p.record.spent-=v}});delete u.sanctuaryArchive;w.note(p.id,'Archive research canceled and paid supplies refunded.');return true}
 const paid=planReceipt(p,ARCHIVE_COST);paid.forEach((v,r)=>{p.stock[r]-=v;p.record.spent+=v});u.sanctuaryArchive={left:ARCHIVE_TIME,paid};w.note(p.id,'Sanctuary Archive research started.');return true
}
export function tickArchive(w,u){
 const a=u.sanctuaryArchive
 if(!a?.left||!sanctuary(u))return
 a.left=w.players[u.i].god?0:a.left-1
 if(!a.left)w.note(u.i,'Archive complete: radius 8 protection and faster personal Faith nearby.')
}
export function tickCharter(w,u){
 const s=u.sanctuaryCharter
 if(!s?.left||!university(u))return
 s.left=w.players[u.i].god?0:s.left-1
 if(!s.left)w.note(u.i,'Sanctuary open: Invoker training and protection available.')
}
export function charterReport(p,u){
 if(!university(u)||u.i!==p.id)return null
 const s=u.sanctuaryCharter
 return {installed:!!s,left:s?.left||0,total:CHARTER_TIME,radius:protectionRadius(u),active:sanctuary(u),cost:CHARTER_COST,archive:{installed:!!u.sanctuaryArchive,left:u.sanctuaryArchive?.left||0,total:ARCHIVE_TIME,active:archived(u),cost:ARCHIVE_COST,blocked:archiveBlocked(p,u,ARCHIVE),cancel:archiveBlocked(p,u,CANCEL_ARCHIVE)},
  blocked:charterBlocked(p,u,CHARTER),cancel:charterBlocked(p,u,CANCEL_CHARTER),paid:s?.paid||[]}
}
export function init(u){u.invocation={faith:FAITH_START,cast:null}}
const caster=(p,u)=>u?.k==='invoker'&&u.i===p.id&&u.hp>0&&!u.inside&&!!u.invocation
function basic(p,u,key){
 if(!caster(p,u))return 'Select your living, unboarded Invoker.'
 if(key===CANCEL_CAST)return u.invocation.cast||u.abilityOrder?'':'No concentration or approach to cancel.'
 if(!Object.hasOwn(SPELLS,key))return 'Unknown invocation.'
 if(u.invocation.cast)return 'Concentrating. Cancel the current invocation first.'
 if(!p.god&&u.invocation.faith<SPELLS[key].cost)return 'Not enough Faith.'
 return ''
}
export function abilityBlocked(w,p,u,key){
 if(!localInvoker(w,p)||p.dead||p.forfeit||w.win!==-1)return 'Select your living Invoker in Standard Solo.'
 return basic(p,u,key)
}
// Before approaching check static terrain, not the hidden Sanctuary state.
export function abilityPointBlocked(w,u,point,key,checkProtection=true){
 if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<1||point.y<1||point.x>=w.n-1||point.y>=w.n-1)return 'Choose a valid map point.'
 const water=!w.land[Math.floor(point.x)+Math.floor(point.y)*w.n]
 if(!!SPELLS[key].water!==water)return SPELLS[key].water?'Choose water.':'Choose dry ground.'
 if(checkProtection&&protectedAt(w,point))return 'Sanctuary protection covers this point.'
 return ''
}
function targetBlocked(w,u,point,key){
 if(sq(u,point)>RANGE**2)return 'Choose a point within 8 tiles of the Invoker.'
 return abilityPointBlocked(w,u,point,key)
}
export function cancel(w,u,reason='Concentration canceled. Faith retained.'){
 if(!u.invocation?.cast)return false
 u.invocation.cast=null
 w.note(u.i,reason)
 return true
}
export function invoke(w,p,u,key,c,{keepQueue=false}={}){
 if(!localInvoker(w,p)||!isOrder(key))return false
 if(key===CHARTER||key===CANCEL_CHARTER)return charter(w,p,u,key)
 if(key===ARCHIVE||key===CANCEL_ARCHIVE)return archive(w,p,u,key)
 const why=basic(p,u,key)
 if(why){w.note(p.id,why);return false}
 if(key===CANCEL_CAST){if(u.abilityOrder){w.idle(u);w.note(p.id,'Invocation approach canceled. Faith retained.');return true}return cancel(w,u)}
 if(!Number.isSafeInteger(c.x)||!Number.isSafeInteger(c.y)){w.note(p.id,'Choose a valid map point.');return false}
 const point={x:c.x/100,y:c.y/100},invalid=targetBlocked(w,u,point,key)
 if(invalid){w.note(p.id,invalid);return false}
 // All physical motion ceases while gathering Faith for the invocation.
 // No cost is charged yet; interruption or an invalid final area is free.
 if(!keepQueue)w.clearRoute(u)
 w.idle(u)
 u.invocation.cast={kind:key,x:point.x,y:point.y,start:w.tick,end:w.tick+CHANNEL,hp:u.hp,fromX:u.x,fromY:u.y,...p.god?{god:true}:{}}
 w.note(p.id,SPELLS[key].name+' concentration started.');return true
}
function finish(w,u,cast){
 const p=w.players[u.i],spell=SPELLS[cast.kind],why=targetBlocked(w,u,cast,cast.kind)
 if(why||!cast.god&&u.invocation.faith<spell.cost){cancel(w,u,(why||'Not enough Faith.')+' Faith retained.');return}
 let affected=0
 for(const o of w.owned){
  if(o.hp<=0||o.inside||sq(o,cast)>spell.radius**2||protectedAt(w,o))continue
  if(cast.kind==='invokerHush'&&o.k==='worker'){
   o.invocationHushUntil=Math.max(o.invocationHushUntil||0,w.tick+spell.duration);affected++
  }else if(cast.kind==='invokerStone'&&CIVILIAN_SITES.has(o.k)&&!o.build&&!o.plan&&o.hp>1){
   o.hp=Math.max(1,o.hp-o.max*spell.fraction);affected++
  }else if(cast.kind==='invokerTide'&&['fishing','cargo'].includes(o.k)&&!w.land[Math.floor(o.x)+Math.floor(o.y)*w.n]){
   o.invocationTideUntil=Math.max(o.invocationTideUntil||0,w.tick+spell.duration);affected++
  }else if(cast.kind==='invokerMend'&&o.i===u.i&&CIVILIAN_SITES.has(o.k)&&!o.build&&!o.plan&&o.hp<o.max){
   healWithFeedback(w,o,o.max*spell.fraction);affected++
  }
 }
 if(!affected){cancel(w,u,'No unprotected eligible civilian targets. Faith retained.');return}
 if(!cast.god)u.invocation.faith-=spell.cost
 u.invocation.cast=null
 ;(w.invocationEvents??=[]).push({kind:cast.kind,x:cast.x,y:cast.y,radius:spell.radius,t:w.tick,end:w.tick+EVENT_TIME})
 w.note(p.id,spell.name+' affected '+affected+' civilian '+(cast.kind==='invokerHush'?'workers.':cast.kind==='invokerTide'?'vessels.':'sites.'))
}
// Return true for the concentration step so ordinary movement/order
// processing is paused. Injury, displacement, boarding or death interrupt.
export function tickUnit(w,u){
 const state=u.invocation,cast=state.cast
 if(cast){
  if(u.inside||u.hp<cast.hp||u.job!=='idle'||Math.hypot(u.x-cast.fromX,u.y-cast.fromY)>.35){cancel(w,u,'Concentration interrupted. Faith retained.');return false}
  if(w.tick>=cast.end)finish(w,u,cast)
  return true
 }
 if(!u.inside&&!w.players[u.i].god)state.faith=Math.min(FAITH_CAP,state.faith+faithRate(w,u))
 return false
}
// Pauses half of labor ticks, not movement, loaded returns or delivery.
// Entering sanctuary ends a hush immediately.
export function hushLabor(w,u){
 if(!(u.invocationHushUntil>w.tick))return false
 if(protectedAt(w,u)){delete u.invocationHushUntil;return false}
 return w.tick%2===1
}
export const faithRate=(w,u)=>w.owned.some(o=>o.i===u.i&&archived(o)&&sq(o,u)<=ARCHIVE_RADIUS**2)?2:1
export function tideActive(w,u){
 if(!(u.invocationTideUntil>w.tick))return false
 if(protectedAt(w,u)){delete u.invocationTideUntil;return false}
 return true
}
export function report(w,p,u){
 if(!caster(p,u))return null
 const state=u.invocation,cast=state.cast
 return {faith:(p.god?FAITH_CAP:state.faith)/10,cap:FAITH_CAP/10,...p.god?{unlimited:true}:{},recharge:p.god?0:faithRate(w,u),range:RANGE,channel:CHANNEL,cast:cast?{kind:cast.kind,x:cast.x,y:cast.y,start:cast.start,end:cast.end}:null,
  options:Object.fromEntries(Object.entries(SPELLS).map(([k,d])=>[k,{cost:d.cost/10,radius:d.radius,duration:d.duration||0,water:!!d.water,blocked:basic(p,u,k)}])),cancel:basic(p,u,CANCEL_CAST)}
}
