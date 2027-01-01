// Hand-to-hand squads: whom each soldier goes for, the last-yards charge,
// the knock-down blow and the riot shield. Everything is id and tick based.
import {types,foot} from './roster.mjs'
import {spec} from './doctrine.mjs'
import {beginReaction} from './dome_surge.mjs'

export const CHARGE=6       // tiles out from which a soldier breaks into a run
export const CHARGE_PACE=1.25
export const CHASE=14       // idle troops give up this far from their post
const CROWD=1.1             // tiles of detour worth one fewer rival at a target
const KNOCK={samurai:2,breacher:3,legion:3} // one landed blow in this many
const SHIELD=.5,FRONT=Math.cos(Math.PI/3)   // 60 degrees either side

export const fighter=k=>!!types[k].melee&&!types[k].civilian&&!types[k].hero

// How many already go for each enemy. Counted once a tick, only when asked,
// then kept current as soldiers choose.
function crowd(w){
 if(crowds.get(w)?.tick===w.tick)return crowds.get(w).count
 const count=new Map()
 for(const u of w.army)if(u.hp>0&&!u.inside&&u.foe&&fighter(u.k))count.set(u.foe,(count.get(u.foe)||0)+1)
 crowds.set(w,{tick:w.tick,count})
 return count
}
const crowds=new WeakMap()
// Someone already in contact stays put. Anyone else looks again every few
// ticks for an enemy nearby with room around it, instead of queueing.
export function pick(w,u,current,scan,squad=0){
 const fits=t=>t&&t.hp>0&&w.can(u,t)
 const held=fits(current)?current:null,gap=held?w.gap(u,held):Infinity
 if(held&&(gap<=w.meleeReach(u,held)||(w.tick+u.id)%5))return held
 const count=crowd(w)
 // A far target is only a direction to march in. Spread out on the charge.
 const radius=Math.min(scan,held?Math.min(gap+1,CHARGE):CHARGE)
 const score=(t,g)=>g+CROWD*Math.max(0,(count.get(t.id)||0)-(t.id===u.foe?1:0))*(t.b?.2:1)+
  (t.b?4:types[t.k].armor&&!types[u.k].breach?3:0)
 let best=held,value=held?score(held,gap)-.4:Infinity
 for(const t of w.nearby(u,radius)){
  if(t===held||t.hp<=0||t.inside||!w.hostile(t.i,u.i)||types[t.k].peaceful||squad&&t.sq!==squad||!w.can(u,t))continue
  const g=w.gap(u,t)
  if(g>radius)continue
  const s=score(t,g)
  if(s<value||s===value&&t.id<best.id){best=t;value=s}
 }
 if(!best&&!squad)best=w.enemy(u,scan)
 if(best&&best.id!==u.foe){
  if(u.foe)count.set(u.foe,Math.max(0,(count.get(u.foe)||0)-1))
  count.set(best.id,(count.get(best.id)||0)+1)
 }
 return best
}
// Ordered at one soldier of a squad, the squad takes on that whole squad.
export function spread(w,u,target){
 if(target.b||!target.sq||w.gap(u,target)>CHARGE)return target
 const old=w.ids[u.foe],t=pick(w,u,old?.sq===target.sq?old:target,CHARGE,target.sq)||target
 u.foe=t.id
 return t
}
export const charging=(w,u)=>u.charge>=w.tick-1

// A heavy blow floors a soldier who survives it, now and then.
export function knock(w,h,v){
 const every=KNOCK[h.k],d=types[v.k]
 if(!every||v.hp<=0||v.b||!(d.squad>1)||!w.hostile(h.i,v.i))return
 // Mix in the victim, so one attacker's steady rhythm cannot always miss.
 if((h.u.id*7+v.id*3+Math.floor(w.tick/types[h.k].delay))%every)return
 beginReaction(w,v,h.u.x,h.u.y,{duration:12,steps:2,stride:.3})
}
// A raised shield stops half of every bullet that comes at its face.
export function shielded(w,h,v){
 if(v.k!=='shield'||v.surgeReaction||types[h.k].melee)return 1
 const dx=h.u.x-v.x,dy=h.u.y-v.y,d=Math.hypot(dx,dy)
 return d<.01||(dx*Math.cos(v.angle)+dy*Math.sin(v.angle))/d>=FRONT?SHIELD:1
}
// A rifle is a poor club. A foot soldier with an opponent on top of him gets
// off four fifths of his fire at that opponent; at range nothing changes.
const TANGLED=1.35,FUMBLE=.8
export function tangled(w,h,v){
 if(!fighter(v.k)||types[h.k].melee||!foot(h.u))return 1
 return (h.u.x-v.x)**2+(h.u.y-v.y)**2<=TANGLED*TANGLED?FUMBLE:1
}
