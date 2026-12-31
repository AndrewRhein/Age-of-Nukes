// What the units of single nations can do that nobody else can. The fields are
// explained at the top of national_units.mjs. Everything here is simulated state
// with whole ticks, so it survives saves, rewinds and multiplayer.
import {types,foot} from './roster.mjs'
import {spec} from './doctrine.mjs'
import {damage} from './dispatch.mjs'

export const DRONES=new Set(['drone','strikeDrone','fpv','shahed','harop'])
export const AIR_DEFENSE=new Set(['sam','aa','flak','samSite','radar','lab','manpad','skyranger','ironBeam','dragonfire','daring'])
const EYES=new Set(['radar','lab','awacs'])
// How often the fields below are refreshed, and how long an effect outlasts
// the last refresh. A shot gives a hidden unit away for GLARE ticks.
const PULSE=5,LAST=PULSE+3,GLARE=40

const near=(w,u,r,f)=>{for(const v of w.nearby(u,r+1))if(v!==u&&v.hp>0&&!v.inside&&!v.plan&&Math.hypot(v.x-u.x,v.y-u.y)<=r+(v.b?v.size/2:0))f(v)}

// Hidden units show themselves to a seat that has someone close by.
export function hidden(w,t,seat){
 const r=types[t.k].stealth
 if(!r||w.allied(t.i,seat))return false
 return !(t.exposed>>seat&1)&&w.tick-(t.fired??-Infinity)>GLARE
}

export function tick(w){
 const pulse=w.tick%PULSE===0
 if(w.shells.length)intercept(w)
 if(!pulse)return
 // Blindness has no clock of its own, because sight() is asked without one.
 for(const u of w.active)if(u.blind)u.blind=false
 for(const u of w.active){
  const d=types[u.k]
  if(!d.native||u.hp<=0||u.build||u.empUntil>w.tick)continue
  if(d.stealth)expose(w,u,d.stealth)
  if(d.jam)jam(w,u,d.jam)
  if(d.aura)near(w,u,d.aura.range,v=>{if(v.i===u.i)v.linkUntil=w.tick+LAST})
  if(d.heal&&w.tick%10===0)heal(w,u,d.heal)
  if(d.hunts&&u.job==='idle'&&u.stance!=='passive')hunt(w,u)
 }
}
function expose(w,u,r){
 let mask=0
 near(w,u,r,v=>{if(v.i>=0&&v.i!==u.i&&!v.build&&!types[v.k].transient)mask|=1<<v.i})
 // Allies share what they see.
 let shared=0
 if(mask)for(const p of w.players)for(const q of w.players)if(mask>>q.id&1&&w.allied(p.id,q.id))shared|=1<<p.id
 u.exposed=shared
}
function jam(w,u,j){
 near(w,u,Math.max(j.drones||0,j.airDefense||0,j.blind||0),v=>{
  if(v.i<0||!w.hostile(u.i,v.i))return
  const r=Math.hypot(v.x-u.x,v.y-u.y)-(v.b?v.size/2:0)
  if(j.airDefense>=r&&AIR_DEFENSE.has(v.k))v.jamUntil=w.tick+LAST
  if(j.blind>=r&&EYES.has(v.k))v.blind=true
  // Out of control: a drone comes down within about two seconds.
  if(j.drones>=r&&DRONES.has(v.k))damage(w,v,Math.max(4,v.max*.25),u.i,u.id)
 })
}
function heal(w,u,h){
 near(w,u,h.range,v=>{
  if(v.i!==u.i||v.hp>=v.max||v.build)return
  const d=types[v.k],n=foot(v)?h.foot:v.b?h.b:d.sea?h.sea:d.rotor?h.rotor:0
  // One helper at a time, like the hospital and the repair depot.
  if(!n||v.fixed===w.tick||v.treated===w.tick)return
  v.hp=Math.min(v.max,v.hp+n);v.fixed=v.treated=w.tick
 })
}
function hunt(w,u){
 let best=null,least=Infinity
 near(w,u,types[u.k].vision,v=>{
  if(!AIR_DEFENSE.has(v.k)||!w.can(u,v))return
  const r=Math.hypot(v.x-u.x,v.y-u.y)
  if(r<least||r===least&&v.id<best.id){best=v;least=r}
 })
 if(best)w.order(u,best.x,best.y,best,true)
}
// Point defense takes shells out of the air in their last half second. Bombs
// and one-way drones are aircraft business; nuclear missiles are out of reach.
function intercept(w){
 let guards=null
 const kept=[]
 for(const s of w.shells){
  let shot=false
  if(!s.bomb&&s.due>w.tick&&s.due-w.tick<=5){
   guards??=w.active.filter(u=>types[u.k].intercept&&u.hp>0&&!u.inside&&!(u.empUntil>w.tick))
   for(const u of guards){
    const d=types[u.k].intercept
    if((u.guardAt||0)>w.tick||!w.hostile(u.i,s.i)||types[s.k].ballistic&&!d.ballistic)continue
    if(Math.hypot(s.x-u.x,s.y-u.y)>d.range)continue
    u.guardAt=w.tick+d.every;shot=true
    // The burst hangs over the point the shell was meant for.
    w.fx.push({from:u.id,seat:u.i,k:u.k,x:u.x,y:u.y,tx:s.x,ty:s.y,t:w.tick,travel:1,angle:Math.atan2(s.y-u.y,s.x-u.x),toAir:true,height:4,intercept:true})
    break
   }
  }
  if(!shot)kept.push(s)
 }
 if(kept.length!==w.shells.length)w.shells=kept
}

// Damage of one shot beyond the shared table in ballistics.mjs.
export function power(w,u,t){
 const d=types[u.k]
 let f=1
 if(d.versus?.landed&&t.landed)f*=d.versus.landed
 if(d.close&&w.gap(u,t)<=d.close.range)f*=d.close.damage
 if(d.ambush&&w.tick-(u.fired??-Infinity)>=d.ambush.wait+d.delay)f*=d.ambush.damage
 return f
}
// Factor on the time between two shots.
export function reload(w,u){
 const d=types[u.k]
 let f=1
 if(u.linkUntil>w.tick)f/=1.25
 if(u.jamUntil>w.tick)f*=2
 if(d.pack){
  let n=0
  near(w,u,d.pack.range,v=>{if(v.i===u.i&&v.k===u.k)n++})
  f/=1+Math.min(d.pack.max,n*d.pack.per)
 }
 return f
}
export function struck(w,t,k){
 const s=types[k].slow
 if(s&&!t.b){t.slowUntil=w.tick+s.time;t.slowRate=s.rate}
}
export const drag=(w,u)=>u.slowUntil>w.tick?u.slowRate:1

// Six small drones leave the tubes in a fan and find their own way.
export function launchSwarm(w,u,t){
 const d=spec(w.players[u.i],u.k),{n,damage:each}=d.swarm,power=each*(w.players[u.i].tech.guns?1.25:1)
 for(let i=0;i<n;i++){
  const v=w.add(u.i,'fpv',u.x,u.y),a=u.angle+(i-(n-1)/2)*.5
  v.x+=Math.cos(a)*(.5+.12*i);v.y+=Math.sin(a)*(.5+.12*i)
  v.owner=u.id;v.lock=t.id;v.angle=a;v.height=.8;v.life=70;v.power=power
 }
 u.cd=Math.round(d.delay*reload(w,u));u.fired=w.tick
}
