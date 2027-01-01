// Shared building blocks for invented-hero powers (engine/hero_powers/h20xx.mjs).
// Everything here runs inside the lockstep simulation: no Math.random, Date,
// wall clock, renderer state or iteration over unordered keys. World.random()
// is the only chance, and only from cast() or pulse().
import {types,foot} from '../roster.mjs'
import {damage} from '../dispatch.mjs'
import {healWithFeedback} from '../unit_effect_feedback.mjs'
export {types,foot}
export const near=(u,x,y,r)=>(u.x-x)**2+(u.y-y)**2<=r*r
export const live=u=>u.hp>0&&!u.inside&&!u.plan&&!u.support&&!types[u.k].transient
export const flying=u=>!!types[u.k].air&&!u.landed
export const machine=u=>!u.b&&u.k!=='seaMine'&&!!(types[u.k].armor||types[u.k].sea||types[u.k].air||types[u.k].category==='Vehicles'||u.k==='trade')
export const person=u=>!u.b&&!machine(u)&&(foot(u)||u.k==='president'||u.k==='worker')
export const ground=u=>live(u)&&!flying(u)&&u.depth!=='submerged'&&u.k!=='seaMine'
// Living things within r of a point, in the world's stable order.
export const own=(w,seat,x,y,r,ok=()=>true)=>w.active.filter(u=>live(u)&&u.i===seat&&near(u,x,y,r)&&ok(u))
export const friends=(w,seat,x,y,r,ok=()=>true)=>w.active.filter(u=>live(u)&&u.i>=0&&w.allied(seat,u.i)&&near(u,x,y,r)&&ok(u))
export const foes=(w,seat,x,y,r,ok=()=>true)=>w.active.filter(u=>live(u)&&u.i>=0&&w.hostile(seat,u.i)&&near(u,x,y,r)&&ok(u))
export const heal=(w,u,amount)=>healWithFeedback(w,u,amount)
// e: the cast event (or {i:seat}). Damage is credited to the caster.
export const hurt=(w,e,u,amount)=>damage(w,u,amount,e.i,0,e.god)
const until=(w,u,key,ticks)=>{u[key]=Math.max(u[key]||0,w.tick+ticks)}
export const fury=(w,u,ticks)=>until(w,u,'battleFury',ticks)     // +35% weapon damage
export const shield=(w,u,ticks)=>until(w,u,'battleShield',ticks) // -40% damage taken
export const labor=(w,u,ticks)=>until(w,u,'battleLabor',ticks)   // workers gather and build 50% faster
export const haste=(w,u,ticks)=>until(w,u,'heroHaste',ticks)     // +30% move speed
export const slow=(w,u,ticks)=>until(w,u,'heroSlow',ticks)       // -40% move speed
export const doubt=(w,u,ticks)=>until(w,u,'heroDoubt',ticks)     // -30% weapon damage
export const jam=(w,u,ticks)=>until(w,u,'empUntil',ticks)        // cannot fire
export const earn=(w,seat,resource,amount)=>{const p=w.players[seat];p.stock[resource]+=amount;if(resource===4)p.record.income+=amount;w.results?.earn(seat,resource,amount)}
// A shell due `delay` ticks after the cast. Push these into e.hits in cast().
export const shell=(w,e,x,y,delay,r,amount,more={})=>{(e.hits??=[]).push({x,y,t:w.tick+delay,r,amount,...more})}
// Temporary helpers that leave by themselves after `ticks`, on free ground near a point.
export function summon(w,e,k,count,x,y,ticks){
 const list=[]
 for(let ring=0;ring<7&&list.length<count;ring++)for(let j=0;j<Math.max(1,ring*6)&&list.length<count;j++){
  const a=ring?j*Math.PI/(ring*3):0,sx=Math.floor(x+ring*.9*Math.cos(a))+.5,sy=Math.floor(y+ring*.9*Math.sin(a))+.5
  if(sx<1||sy<1||sx>=w.n-1||sy>=w.n-1||!w.free(Math.floor(sx),Math.floor(sy))||list.some(u=>near(u,sx,sy,.5)))continue
  const u=w.add(e.i,k,sx,sy)
  u.heroGuest=w.tick+ticks
  list.push(u)
 }
 return list
}
