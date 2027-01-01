import {types,sight} from '../roster.mjs'
import {heroPowers} from './list.mjs'
import {hurt,ground,near,flying,foes,own} from './kit.mjs'
export {heroPowers}
export const heroPower=p=>heroPowers[p?.heroModel]
export const heroCooldown=p=>heroPower(p)?.cooldown??450
export const heroRange=(u,p)=>{const d=heroPower(p);return d?.global?Infinity:sight(u,p)*(d?.reach??1)}
// Called by frontier.callStrike after the common readiness and range checks.
export function castPower(w,hero,x,y){
 const p=w.players[hero.i],d=heroPower(p)
 const e={id:'hero:'+((w.heroSerial||0)+1),i:p.id,k:'h'+p.heroModel,hero:hero.id,t:w.tick,x,y,hx:hero.x,hy:hero.y,radius:d.radius,effect:d.effect,hits:[],...p.god?{god:true}:{}}
 const done=d.cast(w,p,e,hero)
 if(done!==true){if(!p.bot)w.note(p.id,typeof done==='string'?done:'Choose another spot.');return false}
 hero.cd=d.cooldown;p.strikeReady=w.tick+d.cooldown
 w.heroSerial=(w.heroSerial||0)+1
 e.until??=Math.max(w.tick+30,...e.hits.map(h=>h.t+20))
 ;(w.heroEvents??=[]).push(e)
 return true
}
function land(w,e,h){
 for(const u of w.active){
  if(!ground(u)&&!(h.air&&flying(u)&&u.hp>0)||u.i<0||!w.hostile(e.i,u.i)||!near(u,h.x,h.y,h.r))continue
  const falloff=1-.5*Math.hypot(u.x-h.x,u.y-h.y)/h.r
  hurt(w,e,u,h.amount*falloff*(u.b?h.building??.55:h.troops??1))
 }
}
export function step(w){
 if(w.heroEvents?.length){
  for(const e of w.heroEvents){
   for(const h of e.hits)if(h.t===w.tick)land(w,e,h)
   if(w.tick>e.t&&w.tick<=e.until)heroPowers[e.k.slice(1)]?.pulse?.(w,e)
  }
  w.heroEvents=w.heroEvents.filter(e=>w.tick<e.until)
 }
 if(w.tick%10===0)for(const u of w.owned)if(u.heroGuest&&u.heroGuest<=w.tick&&u.hp>0){u.departed=u.replaced=true;u.hp=0}
}
// A computer player uses its hero when the circle is worth it.
export function bot(w,p){
 const d=heroPower(p)
 if(!d||p.dead||(p.strikeReady||0)>w.tick||w.tick%10)return
 const u=w.active.find(a=>a.i===p.id&&a.k==='president'&&a.hp>0&&!a.inside)
 if(!u)return
 const spot=d.aim?d.aim(w,p,u):aim(w,p,u,d)
 if(spot&&(d.global||Math.hypot(spot.x-u.x,spot.y-u.y)<=heroRange(u,p)))castPower(w,u,spot.x,spot.y)
}
function aim(w,p,u,d){
 const r=sight(u,p),list=d.offensive?foes(w,p.id,u.x,u.y,r):own(w,p.id,u.x,u.y,r,a=>!a.b&&!!types[a.k].damage)
 let best=null,most=d.offensive?2:3
 for(const a of list.slice(0,40)){let n=0;for(const b of list)if(near(b,a.x,a.y,d.radius))n++;if(n>most){most=n;best=a}}
 // Help for troops waits for a fight.
 if(best&&!d.offensive&&!foes(w,p.id,best.x,best.y,12).length)return null
 return best
}
// What the seat may see: its own casts and any cast on visible ground.
export function report(w,p,vis,watch){
 const list=(w.heroEvents||[]).filter(e=>watch||e.i===p.id||vis[Math.floor(e.x)+w.n*Math.floor(e.y)])
 return list.length?{heroEvents:list}:{}
}
