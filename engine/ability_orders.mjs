// Deterministic orders for targeted fantasy/hero abilities in the RTS.
// Existing game command fields and ordinary movement; no changes to effects.
import {types,sight} from './roster.mjs'
import {strikeBlocked} from './hero_power_status.mjs'
import * as frontier from './frontier.mjs'
import {heroRange,heroPower} from './hero_powers/index.mjs'
import * as prophet from './prophet_spells.mjs'
import * as invoker from './invocation.mjs'
import {observe} from './recon.mjs'
export const isTargeted=k=>k==='airstrike'||prophet.isOrder(k)||Object.hasOwn(invoker.SPELLS,k)
const validPoint=(w,x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=1&&y>=1&&x<w.n-1&&y<w.n-1
const distance=(u,o)=>Math.hypot(u.x-o.x,u.y-o.y)
// The range check and actual existing command use the same centitile point.
const snapped=t=>({x:Math.round(t.x*100)/100,y:Math.round(t.y*100)/100})
const range=(w,p,u,k)=>k==='airstrike'?heroRange(u,p):prophet.isOrder(k)?Math.min(prophet.RANGE,sight(u,p)):invoker.RANGE
const readiness=(w,p,u,k)=>k==='airstrike'?strikeBlocked(w,p,u):prophet.isOrder(k)?prophet.blocked(w,p,u):invoker.abilityBlocked(w,p,u,k)
const targetReason=(w,p,u,k,point,atRange)=>Object.hasOwn(invoker.SPELLS,k)?invoker.abilityPointBlocked(w,u,point,k,atRange):''
const label=k=>k==='airstrike'?'Hero ability':prophet.isOrder(k)?prophet.SPELLS[k.slice(8)].name:invoker.SPELLS[k]?.name||'Ability'
const fail=(w,p,msg)=>{w.note(p.id,msg);return false}
// Derived ephemeral vision, one observation per seat/tick for tracking.
// Requests and actual release revalidate fresh.
const frames=new WeakMap()
function visible(w,p,point,cached=false){
 if(p.god||w.room.reveal===2)return true
 let vis
 if(cached){let frame=frames.get(w);if(!frame||frame.tick!==w.tick){frame={tick:w.tick,seats:new Map()};frames.set(w,frame)}
  vis=frame.seats.get(p.id);if(!vis){vis=new Uint8Array(w.n*w.n);observe(w,p,vis);frame.seats.set(p.id,vis)}
 }else{vis=new Uint8Array(w.n*w.n);observe(w,p,vis)}
 return !!vis[Math.floor(point.x)+w.n*Math.floor(point.y)]
}
function tracked(w,p,id,cached=false){
 const t=w.ids[id]
 if(!t||t.i<0||t.hp<=0||t.inside||t.plan||t.k==='seaMine'||types[t.k]?.transient||!validPoint(w,t.x,t.y)||!visible(w,p,t,cached))return null
 return t
}
function request(w,p,u,k,c){
 if(!Number.isSafeInteger(c.x)||!Number.isSafeInteger(c.y))return null
 const x=c.x/100,y=c.y/100
 if(!validPoint(w,x,y))return null
 const t=Number.isSafeInteger(c.target)&&c.target>0&&c.target!==u.id?c.target:0
 if(t){const unit=tracked(w,p,t);if(!unit||distance(unit,{x,y})>Math.max(3,unit.size||0))return null;return {k,...snapped(unit),target:t}}
 return {k,x,y,target:0}
}
const queuedWork=u=>u.route.length||u.abilityOrder||u.invocation?.cast||u.surgeCast||['move','advance','attack','attackTo','board','hunt'].includes(u.job)
function execute(w,p,u,a,keepQueue=false){
 const c={x:Math.round(a.x*100),y:Math.round(a.y*100)}
 if(a.k==='airstrike')return frontier.callStrike(w,u,a.x,a.y)
 if(prophet.isOrder(a.k))return prophet.cast(w,p,u,a.k,c)
 return invoker.invoke(w,p,u,a.k,c,{keepQueue})
}
function destination(w,u,a){u.dest={x:a.x,y:a.y};u.path=null;u.routeId=undefined;u.repath=0}
function stop(w,u,msg){
 const a=u.abilityOrder;if(!a)return false
 delete u.abilityOrder
 if(u.job==='move')w.idle(u)
 if(msg)w.note(u.i,msg)
 return true
}
export const cancel=stop
export function clear(u){delete u.abilityOrder}
function begin(w,p,u,a,queued=false){
 const why=readiness(w,p,u,a.k);if(why)return fail(w,p,why)
 if(a.target){const t=tracked(w,p,a.target);if(!t)return fail(w,p,'Ability target no longer available.');a={...a,...snapped(t)}}
 const r=range(w,p,u,a.k),near=distance(u,a)<=r
 const bad=targetReason(w,p,u,a.k,a,near);if(bad)return fail(w,p,bad)
 // In-range hero/Prophet retain existing movement; a replacement stops a pending approach.
 if(near){if(u.abilityOrder){w.clearRoute(u);w.idle(u)}return execute(w,p,u,a,queued)}
 if(!queued)w.clearRoute(u)
 w.idle(u);u.braced=false;u.follow=[];u.job='move'
 const deadline=w.tick+Math.max(900,Math.ceil(distance(u,a)/Math.max(.5,types[u.k].speed)*30)+300)
 u.abilityOrder={...a,start:w.tick,deadline,trackAt:w.tick+5,goalX:a.x,goalY:a.y}
 destination(w,u,a);w.note(p.id,label(a.k)+': moving into range.');return true
}
export function order(w,p,u,k,c){
 if(!isTargeted(k)||!u)return false
 const why=readiness(w,p,u,k);if(why)return fail(w,p,why)
 const a=request(w,p,u,k,c);if(!a)return fail(w,p,'Choose a valid map point or visible unit.')
 const bad=targetReason(w,p,u,k,a,distance(u,a)<=range(w,p,u,k));if(bad)return fail(w,p,bad)
 if(c.queue&&queuedWork(u)){if(u.route.length>=20)return fail(w,p,'Order queue full.');u.route.push({ability:a,x:a.x,y:a.y});return true}
 return begin(w,p,u,a,!!c.queue)
}
export function dispatch(w,u,a){
 const p=w.players[u.i];if(!p||!isTargeted(a?.k)||!validPoint(w,a.x,a.y))return false
 return begin(w,p,u,a,true)
}
export function advance(w,u){
 const a=u.abilityOrder,p=w.players[u.i];if(!a)return false
 if(u.job!=='move'||u.inside||u.hp<=0||!p||p.dead||p.forfeit||w.win!==-1){stop(w,u);return true}
 const why=readiness(w,p,u,a.k);if(why){stop(w,u,why);return true}
 if(w.tick>a.deadline){stop(w,u,'Ability approach timed out.');return true}
 const r=range(w,p,u,a.k)
 if(a.target&&(w.tick>=a.trackAt||distance(u,a)<=r)){
  const t=tracked(w,p,a.target,distance(u,a)>r);if(!t){stop(w,u,'Ability target no longer available.');return true}
  const q=snapped(t);a.x=q.x;a.y=q.y;a.trackAt=w.tick+5
  if(Math.hypot(a.x-a.goalX,a.y-a.goalY)>.6||distance(u,a)<=r){a.goalX=a.x;a.goalY=a.y;destination(w,u,a)}
 }
 if(distance(u,a)<=r){
  const bad=targetReason(w,p,u,a.k,a,true);if(bad){stop(w,u,bad);return true}
  delete u.abilityOrder;w.idle(u);execute(w,p,u,a,true);return true
 }
 if(!w.moveTo(u,u.dest,Math.max(.72,r-.65))){if(u.abilityOrder)stop(w,u,'No reachable position in ability range.');else w.note(u.i,'No reachable position in ability range.')}
 return true
}
export function report(w,u){const a=u.abilityOrder;return a?{kind:a.k,x:a.x,y:a.y,range:range(w,w.players[u.i],u,a.k),name:label(a.k)}:null}
