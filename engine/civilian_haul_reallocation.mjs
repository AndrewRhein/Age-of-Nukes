// The optional local bot planner can reconsider a long raw-material haul
// immediately after a real full delivery. Normal orders, labor and unloads
// remain authoritative. No speculative task history or resource credit.
import {access,dropFor,sourceFor,REACH} from './economy.mjs'
import {capacity} from './gathering.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'
import {localEconomicProfile} from './economic_personality.mjs'

const WINDOW=20, MIN_GAIN=8, WORKERS=2, SOURCES=2
const raw=(w,u)=>[0,1,2].includes(u.resource)&&u.task&&!u.task.field&&!u.task.carcass&&
 sourceFor(u,w.ids[u.source],u.resource)&&w.ids[u.source].k==='supply'
export const haulReallocationRoom=room=>activeLocalPlaytestRoom(room)&&localEconomicProfile(room)&&room.civilianPlanner===1
const active=(w,p)=>p.bot&&!p.dead&&!p.forfeit&&w.win===-1&&haulReallocationRoom(w.room)
export function fullUnloadMark(w,p,u,drop){
 if(u.k!=='worker'||!active(w,p)||u.cargo+1e-9<capacity(p)||u.carry!==u.resource||!raw(w,u)||u.route.length||u.follow?.length||
  !dropFor(u,drop,u.resource))return null
 return {tick:w.tick,resource:u.resource,source:u.source,drop:drop.id,task:u.task}
}
const eligible=(w,p,u,v)=>u.i===p.id&&u.k==='worker'&&u.hp>0&&!u.inside&&!u.support&&!u.defending&&!(u.fled>w.tick)&&
 u.job==='gather'&&!u.cargo&&!u.busy&&!u.route.length&&!u.follow?.length&&!u.escort&&!u.patrol&&!u.project&&!u.prev&&
 u.task===v.task&&u.source===v.source&&u.resource===v.resource&&u.target===v.source&&raw(w,u)

// Expire during the existing crew scan, including a decision that is still
// cooling down after a different ordinary workforce transfer.
export function pruneCivilianUnload(w,p,u){
 const v=u.civilianUnload
 if(!v)return null
 const drop=w.ids[v.drop]
 if(!active(w,p)||w.tick-v.tick<0||w.tick-v.tick>WINDOW||!eligible(w,p,u,v)||!dropFor(u,drop,v.resource)||w.gap(u,drop)>4.5){
  delete u.civilianUnload;return null
 }
 return v
}

// Projected route quotes use the existing pathfinder on a temporary
// worker. No movement state, fallback, or issued route is changed. Verify
// the endpoint really is a working cell and count diagonal distances.
function pathLength(w,u,target){
 const probe={...u}
 const path=w.route(probe,target,REACH,true)
 let x=u.x,y=u.y,distance=0
 for(let i=path.length-1;i>=0;i--){
  const j=path[i],xx=j%w.n+.5,yy=Math.floor(j/w.n)+.5
  distance+=Math.hypot(xx-x,yy-y);x=xx;y=yy
 }
 if(w.gap({x,y},target)>REACH+1e-9)return null
 return {x,y,distance}
}
function cycle(w,u,source,drop){
 const out=pathLength(w,u,source)
 if(!out)return Infinity
 const returnPath=pathLength(w,{...u,x:out.x,y:out.y},drop)
 if(!returnPath)return Infinity
 return out.distance+returnPath.distance
}
export function reconsiderHaul(w,p,m,s,assigned,allowed){
 if(!active(w,p))return false
 const candidates=[]
 for(const u of s.workers){
  const v=pruneCivilianUnload(w,p,u)
  if(!v)continue
  if(m.recoveryWorkers?.has(u.id)||s.hired?.has(u.id))continue
  candidates.push(u)
 }
 if(w.tick-(m.moved||0)<40)return false
 // At most two workers, two shortlisted sources each, and twelve
 // projected route calls per existing planner decision. No RNG or global
 // map scan beyond the established source survey.
 for(const u of candidates.sort((a,b)=>a.civilianUnload.tick-b.civilianUnload.tick||a.id-b.id).slice(0,WORKERS)){
  const v=u.civilianUnload,src=w.ids[v.source],drop=w.ids[v.drop],r=v.resource
  delete u.civilianUnload
  const oldHaul=w.gap(src,drop)
  if(oldHaul<MIN_GAIN+4||!access(w,u,drop))continue
  if(s.sites.some(o=>o.i===p.id&&o.hp>0&&o.build&&dropFor(u,{...o,build:0},r)&&
    w.gap(src,o)<=8&&access(w,u,o)))continue
  const list=[]
  for(const {a} of m.sources[r]||[]){
   if(a.id===src.id||a.k!=='supply'||!sourceFor(u,a,r)||a.stock<2*capacity(p)||assigned.get(a.id)||!allowed(a)||
    oldHaul-w.gap(a,drop)<MIN_GAIN||!access(w,u,a))continue
   const cost=w.gap(a,drop)+Math.hypot(a.x-u.x,a.y-u.y)
   const row={a,cost}
   list.push(row);list.sort((x,y)=>x.cost-y.cost||x.a.id-y.a.id)
   if(list.length>SOURCES)list.pop()
  }
  if(!list.length)continue
  const current=cycle(w,u,src,drop)
  if(!Number.isFinite(current))continue
  let best=null
  for(const {a} of list){
   const alternative=cycle(w,u,a,drop)
   if(current-alternative<=2*MIN_GAIN||!Number.isFinite(alternative))continue
   if(!best||alternative<best.cost||alternative===best.cost&&a.id<best.a.id)best={a,cost:alternative}
  }
  if(!best)continue
  w.order(u,best.a.x,best.a.y,best.a)
  if(u.job!=='gather'||u.source!==best.a.id)continue
  m.moved=w.tick
  const count=(assigned.get(src.id)||0)-1
  if(count>0)assigned.set(src.id,count);else assigned.delete(src.id)
  assigned.set(best.a.id,(assigned.get(best.a.id)||0)+1)
  return true
 }
 return false
}
