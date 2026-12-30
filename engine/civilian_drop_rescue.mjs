// The optional local civilian planner can restore an unloading point for
// actual cargo-stranded workers. No cargo, income or route state is changed
// here: the caller uses the ordinary paid construction order.
import {access,dropFor} from './economy.mjs'
import {buildDistance} from './construction.mjs'
import {price} from './roster.mjs'
import {regions} from './regions.mjs'
const depots=['farm','lumber','mine']
const within=(a,b,range)=>(a.x-b.x)**2+(a.y-b.y)**2<=range**2
const squared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const eligible=(w,p,u)=>u.i===p.id&&u.k==='worker'&&u.hp>0&&!u.inside&&!u.support&&!u.defending&&!(u.fled>w.tick)
const idleBuilder=(w,p,s,u)=>eligible(w,p,u)&&u.job==='idle'&&!u.cargo&&!u.task&&!u.target&&!u.move&&!u.prev&&!u.project&&!u.escort&&!u.patrol&&!u.route?.length&&!u.follow?.length&&!s.hired.has(u.id)
const carrying=(w,p,u)=>eligible(w,p,u)&&u.job==='blocked'&&Number.isFinite(u.cargo)&&u.cargo>0&&[0,1,2].includes(u.carry)
export const dropRescueRoom=room=>room?.localPlaytestRulesVersion===1&&room.civilianPlanner===1&&room.mode===0&&
 !room.code&&!room.scenario&&!room.watch&&!room.city&&!room.conquest&&!room.front&&!room.stress&&!room.regicide
const offsets=[]
for(const d of [3,5,7])for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]])offsets.push([x*d,y*d])

// Return at most one real candidate. A static component key makes all
// co-located workers share availability checks; no new search cache or
// saved AI state is required, and this rare rescue never consumes RNG.
export function strandedDropPlan(w,p,s,allowed=()=>true){
 if(!p.bot||p.dead||p.forfeit||w.win!==-1||!dropRescueRoom(w.room))return null
 const stranded=s.workers.filter(u=>carrying(w,p,u))
 if(stranded.length<2)return null
 const hands=s.hands.filter(u=>idleBuilder(w,p,s,u))
 if(!hands.length)return null
 const n=w.n
 const region=u=>regions(w,u,n,false).labels[Math.floor(u.x)+Math.floor(u.y)*n]||0
 const groups=new Map()
 for(const u of stranded){
  const area=region(u)
  if(!area)continue
  const key=area*3+u.carry
  if(!groups.has(key))groups.set(key,{area,r:u.carry,crew:[],total:0})
  const g=groups.get(key);g.crew.push(u);g.total+=u.cargo
 }
 const byArea=new Map()
 for(const u of hands){const area=region(u);if(!area)continue;const list=byArea.get(area)||[];list.push(u);byArea.set(area,list)}
 // A compatible already-paid unfinished drop is sufficient. The normal
 // upkeep planner resumes it rather than creating a duplicate purchase.
 // Use live owned records, including a plan just created this same turn.
 const owned=w.owned.filter(o=>o.i===p.id&&o.b&&o.hp>0)
 const candidates=[...groups.values()].filter(g=>g.crew.length>=2&&byArea.has(g.area)).sort((a,b)=>b.total-a.total||a.r-b.r||a.area-b.area)
 const costs=depots.map(k=>price(p,k))
 let checked=0
 for(const g of candidates){
  if(checked++>=4)break
  const u=g.crew[0],k=depots[g.r],cost=costs[g.r]
  if(cost.some((v,j)=>v>p.stock[j]))continue
  if(owned.some(o=>dropFor(u,o.build?{...o,build:0}:o,g.r)&&access(w,u,o)))continue
  // Three deterministic local anchors, no random map scan. Prefer the
  // largest concentration of real held cargo within twelve tiles.
  const sorted=g.crew.slice().sort((a,b)=>a.id-b.id)
  const anchors=[sorted[0],sorted[Math.floor(sorted.length/2)],sorted.at(-1)]
  const seen=new Set(),builders=byArea.get(g.area)
  let best=null
  for(const a of anchors)for(const [dx,dy] of offsets){
   const spot=w.snap(k,a.x+dx,a.y+dy),key=spot.x+','+spot.y
   if(seen.has(key))continue
   seen.add(key)
   if(spot.x<4||spot.y<4||spot.x>n-4||spot.y>n-4||!w.site(k,spot,p.id)||!allowed(spot))continue
   // Keep the established lot clearance around other solid buildings;
   // a deposit is allowed to sit beside the source, not across a lane.
   const wide=(spot.span||spot.size)/2,deep=spot.size/2
   if(owned.some(o=>o.k!=='field'&&o.k!=='road'&&o.k!=='bridge'&&o.k!=='pipe'&&
     Math.abs(o.x-spot.x)<(o.span||o.size)/2+wide+1-.01&&Math.abs(o.y-spot.y)<o.size/2+deep+1-.01))continue
   const served=g.crew.filter(v=>within(v,spot,12))
   if(served.length<2||!access(w,served[0],spot))continue
   // All eligible builders are in the same component: one normal
   // construction-perimeter check is enough. Closest stable ID wins.
   const builder=builders.reduce((best,v)=>!best||squared(v,spot)<squared(best,spot)||squared(v,spot)===squared(best,spot)&&v.id<best.id?v:best,null)
   if(!builder||!access(w,builder,spot,buildDistance))continue
   const total=served.reduce((v,u)=>v+u.cargo,0),travel=squared(builder,spot)+served.reduce((v,u)=>v+squared(u,spot),0)/served.length
   const choice={k,spot,builder,total,travel}
   if(!best||total>best.total||total===best.total&&(travel<best.travel||travel===best.travel&&(spot.y<best.spot.y||spot.y===best.spot.y&&spot.x<best.spot.x)))best=choice
  }
  if(best)return best
 }
 return null
}
