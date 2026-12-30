import {types,foot} from './roster.mjs'
import {damage} from './dispatch.mjs'
import {reserve} from './oil.mjs'
import {healWithFeedback} from './unit_effect_feedback.mjs'

const skill=(name,icon,effect,cost,needs,seconds,radius,description)=>({name,icon,effect,cost,needs,cd:seconds*10,radius,description})
export const operations={
 recon:skill('Satellite recon','sanctuaryArchive','stormArc',5,[],95,15,'Scan even unexplored terrain for 20s.'),
 smoke:skill('Smoke screen','invokerHush','sanctuaryVeil',5,[],80,6,'Conceal troops inside from distant weapons for 14s.'),
 emp:skill('EMP','invokerCancel','stormArc',10,['recon'],135,7,'Shut down enemy vehicles and defenses for 9s.'),
 blitz:skill('Blitzkrieg','wayfarer','dawnWave',10,['smoke'],135,8,'Land vehicles move and fire 50% faster for 20s.'),
 propaganda:skill('Propaganda','communityWorkday','brimstoneRain',15,['emp'],190,8,'Enemy villagers riot for 25s. Each has a 5% Molotov chance.'),
 covid:skill('COVID','invoker','sanctuaryVeil',15,['emp','blitz'],200,5,'Target enemies. Spreads to nearby troops on either side for 30s each.'),
 nano:skill('Nanobot swarm','renewal','verdantMend',15,['blitz'],150,7,'Repair structures and machines by 3% per second for 12s.'),
 stimulus:skill('Stimulus checks','civicRelief','verdantMend',5,[],150,8,'Gain 35 Money per local worker, up to 700.'),
 firestorm:skill('Wildfire','invokerStone','brimstoneRain',5,[],115,6,'A spreading fire burns enemy ground targets for 10s.'),
 boom:skill('Economic boom','harvest','sanctuaryVeil',10,['stimulus'],180,10,'Double local gathering speed and national taxes for 30s.'),
 quake:skill('Earthquake','mason','dawnWave',10,['firestorm'],170,8,'Five tremors batter enemy buildings and ground units.'),
 oilFind:skill('Oil discovery','workshop','verdantMend',15,['boom'],240,1.5,'Create an oil deposit on clear land. Build a pump to use it.'),
 tornado:skill('Tornado','invokerTide','frostNova',15,['quake'],210,5,'Moving storm for 14s. Becomes a wider hurricane over water.')
}
const inside=(u,e,r=e.radius)=>(u.x-e.x)**2+(u.y-e.y)**2<=r*r
const machine=u=>!u.b&&u.k!=='seaMine'&&(types[u.k].armor||types[u.k].sea||types[u.k].air||types[u.k].category==='Vehicles'||u.k==='trade')
const surface=u=>!types[u.k].air||u.landed
const dry=u=>surface(u)&&!types[u.k].sea
const live=u=>u.hp>0&&!u.inside&&!u.plan&&!u.support&&!types[u.k].transient
const impact=(w,e,u,n)=>damage(w,u,n,e.i,0,e.god)
function storm(w,e){
 e.hurricane=!w.land[Math.floor(e.x)+w.n*Math.floor(e.y)]
 e.radius=e.hurricane?8:5
}
export function cast(w,p,e){
 const k=e.k
 e.radius=operations[k].radius
 const group=w.active.filter(u=>live(u)&&inside(u,e))
 const own=group.filter(u=>u.i===p.id)
 const foes=group.filter(u=>w.hostile(p.id,u.i))
 if(k==='oilFind'){
  if(!reserve(w,Math.floor(e.x),Math.floor(e.y),5))return 'Choose clear land away from existing wells.'
  e.x=Math.floor(e.x)+.5;e.y=Math.floor(e.y)+.5
  w.oilDirty=true
  ;(w.discoveries??=[]).push([e.x,e.y])
 }
 if(k==='stimulus'||k==='boom'){
  const workers=own.filter(u=>u.k==='worker'&&!u.riot)
  if(!workers.length)return 'Choose your villagers.'
  if(k==='stimulus'){
   const cash=Math.min(700,workers.length*35)
   p.stock[4]+=cash;p.record.income+=cash
   w.results?.earn(p.id,4,cash)
   w.note(p.id,'Stimulus checks: +'+cash+' Money')
  }else{
   p.boomUntil=w.tick+300
   for(const u of workers)u.boomUntil=p.boomUntil
  }
 }
 if(k==='blitz'||k==='emp'){
  const targets=k==='blitz'?own.filter(u=>machine(u)&&dry(u)):
   foes.filter(u=>machine(u)||u.b&&(types[u.k].damage||['radar','airport','silo'].includes(u.k)))
  if(!targets.length)return 'No eligible machinery here.'
  for(const u of targets)if(k==='blitz')u.blitzUntil=w.tick+200
  else u.empUntil=w.tick+90
 }
 if(k==='covid'){
  const targets=foes.filter(u=>eligibleToken(w,u,e))
  if(!targets.length)return 'Choose enemy personnel.'
  for(const u of targets)tag(w,u,e)
 }
 if(k==='propaganda'){
  const mob=foes.filter(u=>u.k==='worker'&&!u.riot)
  if(!mob.length)return 'Choose enemy villagers.'
  for(const u of mob){
   w.clearRoute(u);w.idle(u);u.task=null
   u.riot={id:e.id,end:w.tick+250,molotov:w.random()<.05,next:0,hit:0}
  }
  for(const i of new Set(mob.map(u=>u.i)))w.note(i,'Riot! Attack one rioter to authorize fire on that mob for your forces.')
 }
 if(k==='firestorm'&&!w.land[Math.floor(e.x)+w.n*Math.floor(e.y)])return 'Choose dry land.'
 if(k==='nano'&&!own.some(u=>u.b||machine(u)))return 'Choose buildings or vehicles.'
 if(k==='tornado'){e.startX=e.x;e.startY=e.y;storm(w,e)}
 const duration={smoke:140,recon:200,nano:120,quake:50,firestorm:100,tornado:140}[k]
 if(duration)e.until=w.tick+duration
}
export function pulse(w,e){
 const age=w.tick-e.t
 if(!e.until||age<=0||age>e.until-e.t)return
 if(e.k==='tornado'){
  const clamp=x=>Math.max(.5,Math.min(w.n-.5,x))
  e.x=clamp(e.startX+age*.065);e.y=clamp(e.startY+2.4*Math.sin(age*.045))
  storm(w,e)
 }
 if(age%10||e.k==='recon'||e.k==='smoke')return
 const r=e.k==='firestorm'?1+age*.05:e.radius
 for(const u of w.active){
  if(!live(u)||!inside(u,e,r))continue
  if(e.k==='nano'){
   if(u.i===e.i&&!u.build&&(u.b||machine(u))&&u.hp<u.max)healWithFeedback(w,u,u.max*.03)
  }else if(w.hostile(e.i,u.i)&&u.depth!=='submerged'){
   if(e.k==='quake'&&dry(u))impact(w,e,u,u.b?85:8)
   if(e.k==='firestorm'&&dry(u))impact(w,e,u,u.b?14:9)
   if(e.k==='tornado')impact(w,e,u,e.hurricane?(types[u.k].sea?24:8):(u.b?12:10))
  }
 }
}
export const suppressed=(w,u,t)=>u.empUntil>w.tick||(!t.b&&w.battleEvents?.length&&w.gap(u,t)>2.5&&
 w.battleEvents?.some(e=>e.k==='smoke'&&e.until>w.tick&&inside(t,e)))
export const authorized=(w,u,t)=>!!(t.riot?.open&&t.riot.end>w.tick&&u.i===t.i&&!u.riot)
// A transferable game debuff. Store the latest cast number by seat so
// a recovered actor cannot take the same cast again, even after a rewind.
const eligibleToken=(w,u,e)=>live(u)&&!u.covid&&u.k!=='dog'&&(foot(u)||u.k==='president')&&
 u.i>=0&&(u.covidSeen?.[e.i]||0)<Number(e.id.slice(7))
function tag(w,u,e){
 ;(u.covidSeen??={})[e.i]=Number(e.id.slice(7))
 u.covid={id:e.id,i:e.i,god:!!e.god,t:w.tick,severe:w.random()<.1}
 w.covidUntil=w.tick+300
}
export function statusTick(w){
 if(!(w.covidUntil>=w.tick))return
 for(const u of w.owned){
  const mark=u.covid
  if(!mark)continue
  const age=w.tick-mark.t
  if(age>0&&age<=300&&age%10===0&&u.hp>0){
   impact(w,mark,u,u.max*(mark.severe?.60:.09)/30)
   if(age<300&&live(u))for(const v of w.nearby(u,2)){
    if(inside(v,u,2)&&eligibleToken(w,v,mark))tag(w,v,mark)
   }
  }
  if(age>=300)delete u.covid
 }
}
export function riotStep(w,u){
 const r=u.riot
 if(w.tick>=r.end){
  delete u.riot;w.clearRoute(u);w.idle(u);return
 }
 let t=w.ids[r.target]
 if(w.tick>=r.next||(t&&(!live(t)||t.riot))||(!t&&!r.dest)){
  const choices=w.nearby(u,10).filter(v=>v!==u&&v.i===u.i&&!v.riot&&live(v)&&dry(v)&&w.gap(u,v)<10)
  t=choices.length?choices[Math.floor(w.random()*choices.length)]:null
  r.dest=null;r.target=t?.id;r.next=w.tick+24+Math.floor(w.random()*18)
  u.path=null
  if(!t)r.dest={x:Math.max(1,Math.min(w.n-1,u.x+w.random()*8-4)),y:Math.max(1,Math.min(w.n-1,u.y+w.random()*8-4))}
 }
 const reach=r.molotov?4:.95
 if(!t||w.gap(u,t)>reach){
  if(!t)r.target=0
  w.moveTo(u,t||r.dest,t?reach*.85:.5)
  return
 }
 if(w.tick<r.hit)return
 r.hit=w.tick+(r.molotov?22:14)
 u.fired=w.tick;u.angle=Math.atan2(t.y-u.y,t.x-u.x)
 damage(w,t,r.molotov?3:2,u.i,u.id)
 if(r.molotov){
  for(const v of w.nearby(t,1.8))if(v!==t&&v.i===u.i&&!v.riot&&live(v)&&dry(v)&&inside(v,t,1.8))damage(w,v,2,u.i,u.id)
  r.flame={x:t.x,y:t.y,t:w.tick}
 }
}
