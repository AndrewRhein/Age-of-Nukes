// Local fictional civilian AI recovery only. Track an actual loss of a
// completed drop-off; never replace manual jobs, cargo, invested labor or
// queued actions. Ordinary gathering, extraction, unload and routing remain
// authoritative.
import {access,dropFor,sourceFor} from './economy.mjs'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const raw=(w,u)=>[0,1,2].includes(u.resource)&&u.task&&!u.task.field&&sourceFor(u,w.ids[u.source])&&w.ids[u.source].k==='supply'
const live=(p,s,r)=>s.sites.filter(o=>dropFor({i:p.id,carry:r},o))
export function observeDropLoss(w,p,m,s){
 const current=[0,1,2].map(r=>live(p,s,r).map(o=>({id:o.id,x:o.x,y:o.y})))
 const previous=m.recoveryDrops
 m.recoveryDrops=current
 let pending=m.recoveryWorkers
 if(previous)for(let r=0;r<3;r++){
  const now=new Set(current[r].map(o=>o.id))
  const lost=previous[r].filter(o=>!now.has(o.id))
  if(!lost.length)continue
  for(const u of s.workers){
   if(u.resource!==r||!raw(w,u)||!['gather','return','blocked'].includes(u.job))continue
   const source=w.ids[u.source],nearest=Math.min(...previous[r].map(o=>gap(source,o)))
   // A worker whose source lay near this actual lost drop is affected;
   // the direct old return target is also sufficient evidence.
   if(!lost.some(o=>u.job==='return'&&u.target===o.id||gap(source,o)<=12&&gap(source,o)<=nearest+1))continue
   ;(pending??=new Map()).set(u.id,{resource:r,task:u.task,until:w.tick+1200})
  }
 }
 if(!pending?.size)return
 const crew=new Map(s.workers.map(u=>[u.id,u]))
 for(const [id,v] of pending){
  const u=crew.get(id)
  if(!u||u.hp<=0||v.until<=w.tick||u.task!==v.task||u.resource!==v.resource)pending.delete(id)
 }
 if(pending.size)m.recoveryWorkers=pending
 else delete m.recoveryWorkers
}
export function recoverDropWork(w,p,m,s,assigned,short,allowed){
 const pending=m.recoveryWorkers
 if(!pending?.size||w.tick-(m.moved||0)<40)return false
 const drops=[0,1,2].map(r=>live(p,s,r))
 // At most six eligible workers examined and one ordinary order per
 // planning turn. Rotate a large eligible list on the existing cadence so
 // an inaccessible early row does not prevent the rest recovering.
 const eligible=s.workers.filter(u=>{
  const v=pending.get(u.id)
  return v&&u.job==='gather'&&!u.busy&&!u.cargo&&!u.route.length&&!u.defending&&!(u.fled>w.tick)&&raw(w,u)&&short(v.resource)>=-1.5
 })
 const offset=eligible.length>6?Math.floor(w.tick/40)%eligible.length:0
 const choices=eligible.length>6?[...eligible.slice(offset),...eligible.slice(0,offset)].slice(0,6):eligible
 for(const u of choices){
  const v=pending.get(u.id)
  const r=v.resource,src=w.ids[u.source]
  const reachable=drops[r].filter(o=>access(w,u,o))
  if(!reachable.length)continue
  const current=Math.min(...reachable.map(o=>gap(src,o)))
  if(current<12)continue
  // A real paid replacement near this crew's existing patch can restore
  // its own normal work without moving them away from their assignment.
  if(s.sites.some(o=>o.i===p.id&&o.hp>0&&o.build&&['hq','farm','lumber','mine'].includes(o.k)&&
    dropFor({i:p.id,carry:r},{...o,build:0})&&gap(src,o)<=8&&access(w,u,o)))continue
  let best=null,score=Infinity
  for(const {a} of m.sources[r]||[]){
   if(a.id===src.id||!sourceFor(u,a,r)||a.k!=='supply'||!allowed(a))continue
   const crowd=assigned.get(a.id)||0
   if(crowd>=(r===2?6:r===0?3:1))continue
   const haul=Math.min(...reachable.map(o=>gap(a,o))),saving=current-haul
   const travel=gap(u,a)
   if(saving<8||travel>Math.min(35,saving*2+8)||!access(w,u,a))continue
   const rank=haul*2.2+travel*.4+crowd*4
   if(rank<score||rank===score&&(!best||a.id<best.id)){score=rank;best=a}
  }
  if(!best)continue
  // This is an ordinary player-equivalent order while empty and at zero
  // invested work. No resource credit, route override, or forced idle.
  w.order(u,best.x,best.y,best)
  if(u.job!=='gather'||u.source!==best.id)continue
  pending.delete(u.id);if(!pending.size)delete m.recoveryWorkers
  m.moved=w.tick
  return true
 }
 return false
}
