// Original fictional RTS ability. Numbers are abstract game tiles, ticks and
// HP only. No real-world force, weapon, or biological model is used.
import {localInvoker} from './invocation.mjs'
import {types} from './roster.mjs'
import {COOLDOWN,owner,cooldown,blocked,startCooldown,eventId} from './prophet_spells.mjs'
export {COOLDOWN}
export const KEY='prophetSurge'
export const RADIUS=14
export const DOME=5
export const WARMUP=12
export const WAVE=8
export const REACTION=22
export const PUSH_TICKS=6
export const PUSH=3
export const DAMAGE=28
// Ticks a soldier keeps his feet after getting up, so that steady shelling
// cannot hold a squad down for ever.
export const STEADY=30
export function report(w,p,u){
 if(!owner(w,p,u))return null
 const reason=blocked(w,p,u)
 return {radius:RADIUS,charge:u.surgeCast?Math.max(0,u.surgeCast.release-w.tick):0,cooldown:cooldown(w,p,u),ready:!reason,reason}
}
export function cast(w,p,u){
 if(!owner(w,p,u))return false
 const why=blocked(w,p,u)
 if(why){w.note(p.id,why);return false}
 const start=w.tick,release=start+WARMUP
 const event={id:eventId(w,u),caster:u.id,seat:p.id,x:u.x,y:u.y,start,release,end:release+WAVE+REACTION+5,radius:RADIUS,dome:DOME,wave:WAVE,hit:[],canceled:false,...p.god?{god:true}:{}}
 // Charged aura is centered on the actual stationary caster; queued
 // movement is not accepted until the local ability is released/canceled.
 w.idle(u)
 u.surgeCast={id:event.id,release}
 ;(w.surgeEvents??=[]).push(event)
 w.note(p.id,'Dome Surge: gathering energy.')
 return true
}
export function cancel(w,u){
 if(!u?.surgeCast)return
 const e=w.surgeEvents?.find(e=>e.id===u.surgeCast.id)
 if(e&&!e.released){e.canceled=true;e.end=w.tick+4}
 delete u.surgeCast
}
export function publicEvents(w,p){
 if(!localInvoker(w,p))return []
 return (w.surgeEvents??[]).filter(e=>e.seat===p.id).map(({id,caster,x,y,start,release,end,radius,dome,wave,canceled})=>({id,caster,x,y,start,release,end,radius,dome,wave,canceled}))
}
export function visibleReactions(w,rows){
 const out=[]
 for(const row of rows){
  const u=w.ids[row[0]],r=u?.surgeReaction
  if(r&&r.end>w.tick&&types[u.k]?.category==='Infantry')out.push([u.id,r.start,r.end,r.power||0])
 }
 return out
}
function hit(w,e,u,damage){
 if(u.hp<=0||u.inside||u.b||u.i<0||!w.hostile(e.seat,u.i)||types[u.k].air||types[u.k].sea||types[u.k].transient)return
 damage(w,u,DAMAGE,e.seat,e.caster,e.god)
 if(u.hp<=0)return
 beginReaction(w,u,e.x,e.y,{restart:true})
}
// Shared abstract game reaction: existing authored fall, rest and recover.
// Only one active game reaction at a time, except the original ability
// which retains its former behavior. No physical model is used.
export function beginReaction(w,u,x,y,{duration=REACTION,steps=PUSH_TICKS,stride=PUSH/PUSH_TICKS,restart=false,power=0,steady=STEADY}={}){
 if(u.hp<=0||u.inside||!restart&&(u.surgeReaction?.end>w.tick||steady&&u.steady>w.tick))return false
 const dx=u.x-x,dy=u.y-y,d=Math.hypot(dx,dy)
 const angle=((u.id*2.399963)%(Math.PI*2))
 u.surgeReaction={start:w.tick,end:w.tick+duration,dx:d>0.0001?dx/d:Math.cos(angle),dy:d>0.0001?dy/d:Math.sin(angle),steps,...stride!==PUSH/PUSH_TICKS?{stride}:{},...power?{power}:{}}
 if(steady)u.steady=w.tick+duration+steady
 // Temporary interruption does not remove the ordered destination,
 // target, queued waypoints or squad ID. Recompute the path after recovery.
 u.path=null
 // A displaced squad must dress around its new center after recovery.
 // Old halt/arrival hints belong to the pre-displacement position.
 if(u.sq){u.halt=null;u.rankStep=null;u.laneCheck=null;u.arrival=null}
 u.move=false
 u.busy=0
 return true
}
export function advance(w,damage){
 if(!w.surgeEvents)return
 for(const e of w.surgeEvents){
  const caster=w.ids[e.caster],p=w.players[e.seat]
  if(e.canceled||w.tick>=e.end)continue
  if(!e.released){
   if(!owner(w,p,caster)||!caster.surgeCast||caster.surgeCast.id!==e.id||Math.hypot(caster.x-e.x,caster.y-e.y)>.35){
    e.canceled=true;e.end=w.tick+4;if(caster?.surgeCast?.id===e.id)delete caster.surgeCast;continue
   }
   if(w.tick<e.release)continue
   delete caster.surgeCast;startCooldown(w,caster);e.released=true;if(p.god)e.god=true
   w.note(p.id,'Dome Surge released.')
  }
  if(w.tick>=e.release+WAVE)continue
  const reach=DOME+(RADIUS-DOME)*Math.min(1,(w.tick-e.release+1)/WAVE)
  const hitIds=new Set(e.hit)
  // Evaluate only the finite set of actual game mobile ground entities.
  for(const u of w.army){
   if(hitIds.has(u.id)||u.hp<=0||u.inside||u.i<0||!w.hostile(e.seat,u.i)||u.b||types[u.k].air||types[u.k].sea||types[u.k].transient)continue
   if(Math.hypot(u.x-e.x,u.y-e.y)>reach)continue
   e.hit.push(u.id);hitIds.add(u.id);hit(w,e,u,damage)
  }
 }
 w.surgeEvents=w.surgeEvents.filter(e=>w.tick<e.end)
 if(!w.surgeEvents.length)delete w.surgeEvents
}
function tile(w,x,y){return Math.floor(x)+Math.floor(y)*w.n}
function allowed(w,u,x,y){
 if(x<1||y<1||x>=w.n-1||y>=w.n-1)return false
 // Ordinary game walkability and diagonal corner rules still apply.
 if(!w.walkable(u,tile(w,x,y)))return false
 if(Math.floor(u.x)!==Math.floor(x)&&Math.floor(u.y)!==Math.floor(y))
  if(!w.walkable(u,tile(w,x,u.y))||!w.walkable(u,tile(w,u.x,y)))return false
 return true
}
export function react(w,u){
 const r=u.surgeReaction
 if(!r)return false
 if(w.tick>=r.end||u.inside){delete u.surgeReaction;u.path=null;return false}
 if(r.steps>0){
  const step=r.stride??PUSH/PUSH_TICKS,x=u.x+r.dx*step,y=u.y+r.dy*step
  if(allowed(w,u,x,y)){u.x=x;u.y=y;r.steps--}
  else r.steps=0
 }
 u.move=false;u.busy=0
 return true
}
