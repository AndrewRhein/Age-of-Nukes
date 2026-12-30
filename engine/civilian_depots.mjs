// Ordinary fictional RTS city planning only. A depot should shorten the
// trips of workers already harvesting a viable patch, not merely sit near
// a dense collection of dots elsewhere on the map.
import {access,dropFor,sourceFor} from './economy.mjs'
import {capacity} from './gathering.mjs'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function depotDemand(w,p,s,r,allowed){
 const drops=s.sites.filter(o=>dropFor({i:p.id,carry:r},o))
 const size=capacity(p)
 const groups=new Map()
 for(const u of s.workers){
  if(!['gather','return'].includes(u.job)||u.resource!==r||u.route.length||u.defending)continue
  const a=w.ids[u.source]
  if(!sourceFor(u,a,r)||!allowed(a)||a.stock<size*.5||!access(w,u,a))continue
  const haul=Math.min(Infinity,...drops.filter(d=>access(w,u,d)).map(d=>gap(a,d)))
  if(!Number.isFinite(haul)||haul<7||haul>38)continue
  const item=groups.get(a.id)||{a,u,haul,n:0}
  item.n++;groups.set(a.id,item)
 }
 const rows=[...groups.values()].map(v=>{
  // A nearly empty node cannot support many future trips. Count each
  // crew's remaining capacity only once, including shared steel deposits.
  // Timber may move to neighboring trees through the existing patch job,
  // but no unassigned tree is asserted to have a future worker.
  return {...v,weight:Math.min(v.n,v.a.stock/size)}
 }).filter(v=>v.weight>=.5)
 function benefit(spot){
  let saved=0,weight=0
  for(const v of rows){
   const distance=gap(v.a,spot)
   if(distance>10||v.haul-distance<3||!access(w,v.u,spot))continue
   saved+=(v.haul-distance)*v.weight;weight+=v.weight
  }
  return weight>=1.5?saved:0
 }
 // Stable finite list with no extra calls to the random generator.
 // Ordinary groups keep the literal original inner loop. Only dense
 // districts have enough distant pairs for the conservative broad phase.
 const anchorScore=rows.length>=256?v=>rows.reduce((n,o)=>{
  // Outside either axis of the 9-tile circle the old contribution is
  // exactly zero. A tiny conservative margin retains every fractional
  // boundary in the original hypot test and preserves the reduction order.
  if(Math.abs(v.a.x-o.a.x)>9.000001||Math.abs(v.a.y-o.a.y)>9.000001)return n
  const d=gap(v.a,o.a)
  return n+(d<=9?Math.max(0,o.haul-d-2)*o.weight:0)
 },0):v=>rows.reduce((n,o)=>{
  const d=gap(v.a,o.a)
  return n+(d<=9?Math.max(0,o.haul-d-2)*o.weight:0)
 },0)
 const anchors=rows.map(v=>({a:v.a,score:anchorScore(v)})).filter(v=>v.score>=9).sort((a,b)=>b.score-a.score||a.a.id-b.a.id).slice(0,4)
 return {anchors,benefit}
}
