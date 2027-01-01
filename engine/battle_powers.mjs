import {operations,cast,pulse} from './operations.mjs'
import {magicEnabled} from './match_options.mjs'
import {healWithFeedback} from './unit_effect_feedback.mjs'
import {replenishSquads} from './squad_replenishment.mjs'
// Match ticks are tenths of a second. Costs apply once, at unlock.
import {types} from './roster.mjs'
import {observe} from './recon.mjs'
import {damage} from './dispatch.mjs'
import {blast} from './knockback.mjs'

const power=(name,icon,effect,cost,needs,seconds,radius,description)=>({
 name,icon,effect,cost,needs,cd:seconds*10,radius,description
})
export const common={
 ...operations,
 heal:power('Field medicine','invokerMend','verdantMend',5,[],90,6,'Restore 40% of maximum health to your units.'),
 fury:power('Battle cry','invokerStone','dawnWave',5,[],120,7,'Your troops deal 35% more weapon damage for 20s.'),
 labor:power('Golden harvest','harvest','sanctuaryVeil',5,[],135,8,'Your villagers gather and build 50% faster for 35s.'),
 shield:power('Aegis','renewal','frostNova',10,['heal','fury'],150,7,'Your units take 40% less damage for 20s.'),
 bolt:power('Thunderbolt','invokerHush','stormArc',10,['fury','labor'],120,4,'Lightning hits enemy ground forces for up to 145 damage.'),
 renew:power('Second wind','wayfarer','verdantMend',15,['shield'],180,10,'Heal fully, refill surviving squads on clear ground, shield for 12s.'),
 raid:power('Bomber wing','workshop','raid',15,['bolt'],210,3,'Two bombers drop six bombs across a 14-tile corridor.'),
 tempest:power('Skyfall','invokerTide','brimstoneRain',25,['renew','raid'],300,8,'Seven fiery impacts strike enemies over three seconds.')
}
// Override individual entries by civilization index. Every nation starts identical.
export const byCiv=new Map()
export const tree=p=>byCiv.get(p.civ)??common
const supported=w=>!w.room.scenario&&!w.room.stress&&magicEnabled(w.room)
const empty=()=>({spent:0,ready:{}})
const MAX_EVENTS_PER_SEAT=12,MAX_GOD_EVENTS=24
const eventRoom=(w,p)=>(w.battleEvents||[]).filter(e=>e.i===p.id).length<MAX_EVENTS_PER_SEAT&&(!p.god||(w.battleEvents||[]).filter(e=>e.god).length<MAX_GOD_EVENTS)
// No points from elapsed time, economy, or match setup. Actual HP removed
// from a hostile opponent is already capped against their remaining HP by
// dispatch.damage; the separate God ledger excludes cheat-origin impacts.
export const DAMAGE_PER_POINT=700
function wallet(w,p){
 const s=p.battleBook??empty()
 const damage=Math.max(0,p.record.damage-(p.battleGodDamage||0))
 const earned=Math.floor(damage/DAMAGE_PER_POINT),spent=s.spent||0
 // Preserve learned powers in old saves without minting their old time and
 // cargo points into this wallet. If old spending exceeds the new earned
 // balance, the next spendable point requires paying off that earlier spend.
 const nextAt=(Math.max(earned,spent)+1)*DAMAGE_PER_POINT
 return {points:Math.max(0,earned-spent),progress:Math.max(0,1-(nextAt-damage)/DAMAGE_PER_POINT),damagePerPoint:DAMAGE_PER_POINT,damageToNext:Math.ceil(nextAt-damage)}
}
const knows=(s,k)=>Object.hasOwn(s.ready,k)
const connected=(s,d)=>!d.needs.length||d.needs.some(k=>knows(s,k))
const eligible=(w,p)=>supported(w)&&p&&!p.dead&&!p.forfeit&&w.win===-1
const inRange=(u,x,y,r)=>(u.x-x)**2+(u.y-y)**2<=r*r
const living=u=>u.hp>0&&!u.inside&&!u.plan&&!u.support&&!types[u.k].transient
const ally=(p,u,k)=>living(u)&&u.i===p.id&&!u.b&&
 (k!=='labor'||u.k==='worker')&&(k!=='heal'||u.hp<u.max)&&(k!=='fury'||types[u.k].damage)
const ground=u=>living(u)&&(!types[u.k].air||u.landed)&&u.depth!=='submerged'&&u.k!=='seaMine'
const attacks=new Set(['bolt','raid','tempest'])
function visible(w,p,x,y){
 if(p.god||w.room.reveal===2)return true
 const vis=new Uint8Array(w.n*w.n)
 observe(w,p,vis)
 return !!vis[Math.floor(x)+w.n*Math.floor(y)]
}
function strike(w,e){
 for(const u of w.active){
  if(!ground(u)||!w.hostile(e.i,u.i)||!inRange(u,e.x,e.y,e.r))continue
  const falloff=1-.55*Math.hypot(u.x-e.x,u.y-e.y)/e.r
  damage(w,u,e.amount*falloff*(u.b?.55:1),e.i,0,e.god)
  if(!u.b)blast(w,u,e.x,e.y,.9*falloff)
 }
}
function attack(w,p,k,x,y){
 const hits=[]
 function push(dx,dy,delay,r,amount,lane=0){
  hits.push({i:p.id,x:x+dx,y:y+dy,t:w.tick+delay,r,amount,lane,...p.god?{god:true}:{}})
 }
 if(k==='bolt')push(0,0,2,4,145)
 if(k==='raid'){
  for(const lane of [-1,1])for(let j=-1;j<=1;j++)push(j*4,lane*1.55,24+j*3+(lane===1?3:0),3,155,lane)
 }
 if(k==='tempest'){
  push(0,0,6,4,245)
  for(let j=0;j<6;j++)push(4.6*Math.cos(j*Math.PI/3),4.6*Math.sin(j*Math.PI/3),10+j*4,3.4,180)
 }
 return hits
}
export function act(w,p,command,x,y){
 if(!eligible(w,p))return
 const k=command.slice(3),book=tree(p)
 if(!Object.hasOwn(book,k))return
 const d=book[k],s=p.battleBook??=empty()
 const fail=msg=>{if(!p.bot)w.note(p.id,msg)}
 if(command.startsWith('pp+')){
  if(p.god){w.note(p.id,'Every power is temporarily unlocked in God mode.');return true}
  if(knows(s,k)||!connected(s,d)||wallet(w,p).points<d.cost)return fail('Check power points and prerequisites.')
  s.spent+=d.cost
  s.ready[k]=0
  return true
 }
 if(!command.startsWith('pp!')||!p.god&&(!knows(s,k)||s.ready[k]>w.tick))return fail('Power unavailable or recharging.')
 if(!eventRoom(w,p))return fail('Power effect limit reached; wait for an earlier effect to finish.')
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=w.n||y>=w.n||(k!=='recon'&&!visible(w,p,x,y)))return fail('Choose visible ground.')
 const hits=attack(w,p,k,x,y)
 const event={id:'battle:'+((w.battleSerial||0)+1),i:p.id,k,t:w.tick,x,y,effect:d.effect,hits,...p.god?{god:true}:{}}
 if(Object.hasOwn(operations,k)){
  const error=cast(w,p,event)
  if(error)return fail(error)
 }else if(!attacks.has(k)){
  const group=w.active.filter(u=>ally(p,u,k)&&inRange(u,x,y,d.radius))
  if(!group.length)return fail(k==='heal'?'Choose wounded units.':k==='labor'?'Choose villagers.':'Choose eligible troops.')
  for(const u of group){
   if(k==='heal'||k==='renew')healWithFeedback(w,u,u.max*(k==='heal'?.4:1))
   if(k==='fury')u.battleFury=w.tick+200
   if(k==='labor')u.battleLabor=w.tick+350
   if(k==='shield'||k==='renew')u.battleShield=Math.max(u.battleShield||0,w.tick+(k==='shield'?200:120))
  }
  if(k==='renew')replenishSquads(w,p,group,x,y,d.radius)
 }
 if(knows(s,k))s.ready[k]=w.tick+d.cd
 w.battleSerial=(w.battleSerial||0)+1
 ;(w.battleEvents??=[]).push(event)
 return true
}
export function step(w){
 if(!magicEnabled(w.room)||!w.battleEvents?.length)return
 for(const e of w.battleEvents){
  pulse(w,e)
  for(const h of e.hits)if(h.t===w.tick)strike(w,h)
 }
 w.battleEvents=w.battleEvents.filter(e=>w.tick<(e.until??e.t+61))
}
export function report(w,p,vis,watch){
 if(!supported(w))return {}
 const events=(w.battleEvents||[]).filter(e=>watch||e.i===p.id||vis[Math.floor(e.x)+w.n*Math.floor(e.y)])
 if(watch)return {battleEvents:events}
 const s=p.battleBook??empty()
 const powers=tree(p),ready=p.god?Object.fromEntries(Object.keys(powers).map(k=>[k,0])):s.ready
 return {battleEvents:events,battleBook:{...wallet(w,p),...p.god?{unlimited:true}:{},...eventRoom(w,p)?{}:{blocked:'Power effect limit reached; wait for an earlier effect to finish.'},ready,powers}}
}
export function bot(w,p){
 if(!eligible(w,p))return
 const plan=['labor','fury','heal','bolt','shield','raid','renew','tempest','recon','emp','smoke','blitz','propaganda','covid','nano','stimulus','boom','firestorm','quake','tornado','oilFind']
 const s=p.battleBook??empty(),book=tree(p)
 const next=plan.find(k=>Object.hasOwn(book,k)&&!knows(s,k)&&connected(s,book[k]))
 if(next&&wallet(w,p).points>=book[next].cost)act(w,p,'pp+'+next)
 let vis
 for(const k of Object.keys(s.ready)){
  if(s.ready[k]>w.tick)continue
  const offensive=attacks.has(k)||['firestorm','quake','tornado','emp','propaganda','covid'].includes(k)
  if(k==='oilFind'){
   const {x,y}=p.origin
   let found=false
   for(const [dx,dy] of [[-7,5],[8,6],[0,-9],[-9,-7]]){
    if(act(w,p,'pp!oilFind',x+dx,y+dy)){found=true;break}
   }
   if(found)break
   continue
  }
  if(k==='recon'){
   const enemy=w.players.find(a=>!a.dead&&w.hostile(a.id,p.id))
   if(enemy&&act(w,p,'pp!recon',enemy.origin.x,enemy.origin.y))break
   continue
  }
  if(offensive&&!vis){vis=new Uint8Array(w.n*w.n);observe(w,p,vis)}
  const u=w.active.find(a=>offensive?
   (k!=='covid'||a.k==='worker'||types[a.k].category==='Infantry')&&(k!=='propaganda'||a.k==='worker')&&(k!=='emp'||types[a.k].armor)&&ground(a)&&w.hostile(p.id,a.i)&&vis[Math.floor(a.x)+w.n*Math.floor(a.y)]:
   ally(p,a,k)&&(['stimulus','boom'].includes(k)?a.k==='worker':k==='labor'||a.hp<a.max||a.job==='attack'))
  if(u&&act(w,p,'pp!'+k,u.x,u.y))break
 }
}