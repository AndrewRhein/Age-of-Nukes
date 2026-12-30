// Second Wind may refill a surviving deployed squad, never a dead squad,
// legacy individual, or an order that is still paid and awaiting assembly.
import {types} from './roster.mjs'
import {observe} from './recon.mjs'
import {hullRadius} from './traffic.mjs'

const LOCAL=4
const round=n=>Math.round(n*10000)/10000
const bound=(v,n)=>Math.max(1,Math.min(n-1,round(v)))
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const tile=(u,n)=>Math.floor(u.x)+Math.floor(u.y)*n

// A replacement inherits orders, not the old soldier's personal state
// (cooldown, path cache, cargo, attachment, stagger, or damage history).
// Shared leg/convoy/march references keep queued turns synchronized.
function inherit(w,u,a){
 const dx=u.x-a.x,dy=u.y-a.y
 const point=(p,shift=true)=>p&&{...p,...shift?{x:bound(p.x+dx,w.n),y:bound(p.y+dy,w.n)}:{}}
 const offset=p=>p&&{x:round(p.x+dx),y:round(p.y+dy)}
 const widen=(m,p)=>{if(m&&p&&!m.pursuit){m.rx=Math.max(m.rx||0,Math.abs(p.x-m.x));m.ry=Math.max(m.ry||0,Math.abs(p.y-m.y))}}
 const join=c=>{if(c){c.members=c.members.filter(v=>v.hp>0);if(!c.members.includes(u))c.members.push(u);c.tick=-1}}
 const order=v=>{
  const next=point(v,!v.id&&!v.patch&&!v.sites)
  if(v.offset)next.offset=offset(v.offset)
  widen(v.march,next)
  join(v.convoy)
  return next
 }
 for(const k of ['stance','formation','angle','rankFacing','facing','braced','home'])if(a[k]!==undefined)u[k]=a[k]
 u.route=a.route.map(order)
 if(a.patrol)u.patrol=a.patrol.map(order)
 if(a.escort)u.escort={...a.escort}
 if(a.anchor)u.anchor=point(a.anchor)
 // Do not duplicate a boarding reservation; the replacement stays on
 // the ground and can join future shared orders after the transport move.
 if(['move','advance','attack','build'].includes(a.job)){
  u.job=a.job;u.target=a.target
  if(a.dest){
   u.dest=point(a.dest,a.job==='move'||a.job==='advance'||!!a.dest.offset)
   if(a.dest.offset)u.dest.offset=offset(a.dest.offset)
  }
  if(a.follow)u.follow=a.follow.slice()
  if(a.project)u.project={...a.project}
  u.march=a.march;widen(u.march,u.dest)
  u.convoy=a.convoy;join(u.convoy)
 }
}

// Shared deterministic bounded exit search. Default callers can refill
// idle squads only. A confirmed cast adds current sight/range guards and
// may restore on the march. Neither mode crosses a blocked cell, water,
// unfinished structure or hostile/held foreign footprint.
function vacancies(w,anchor,members,nearby,cast){
 const n=w.n,r=hullRadius(anchor.k),limit=cast?LOCAL:3
 const local=members.filter(u=>d2(u,anchor)<=limit**2)
 const mid={x:local.reduce((s,u)=>s+u.x,0)/local.length,y:local.reduce((s,u)=>s+u.y,0)/local.length}
 // A braced squad can surround its own center. Search through its ranks,
 // but keep every soldier in the final clearance check (including those
 // added by an earlier squad in the same cast).
 const blockers=new Set(nearby.filter(u=>(u.i!==anchor.i||u.sq!==anchor.sq)&&
  (u.i!==anchor.i||u.braced||u.stance==='stand')).map(u=>tile(u,n)))
 const j0=tile(anchor,n),center=j=>({x:j%n+.5,y:Math.floor(j/n)+.5})
 const queue=[j0],seen=new Set(queue),free=[]
 const open=j=>{
  const q=center(j)
  return q.x>=1&&q.x<n-1&&q.y>=1&&q.y<n-1&&d2(q,anchor)<=limit**2&&
   (!cast||cast.vis[j]&&d2(q,cast)<=cast.radius**2)&&
   w.land[j]&&!w.block[j]&&w.ids[w.fields[j]]?.k!=='bridge'&&!blockers.has(j)&&w.walkable(anchor,j)
 }
 if(!open(j0))return free
 for(let i=0;i<queue.length;i++){
  const j=queue[i],q=center(j)
  if(nearby.every(u=>{
   const clearance=Math.max(types[u.k]?.armor?1.4:.85,r+(u.radius||.25)+(u.ext||0))
   return d2(q,u)>=clearance**2
  }))free.push(q)
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(q.x+dx<1||q.x+dx>=n-1||q.y+dy<1||q.y+dy>=n-1)continue
   const next=j+dx+dy*n
   if(seen.has(next)||!open(next))continue
   seen.add(next);queue.push(next)
  }
 }
 return free.sort((a,b)=>d2(a,mid)-d2(b,mid)||a.y-b.y||a.x-b.x)
}

// Engine operation from #378 retained for future authorized callers. It
// stays idle-only by default; a confirmed Second Wind cast is the sole
// caller that supplies a visibility/range context and restores live orders.
// Amount is an upper bound, never a capacity or a kind supplied by a client.
export function replenishSquad(w,seat,anchorId,amount,cast=null){
 const p=w.players[seat],anchor=w.ids[anchorId]
 if(!p||p.dead||p.forfeit||w.win!==-1||!Number.isSafeInteger(amount)||amount<=0)return []
 if(!anchor||anchor.i!==seat||anchor.inside||anchor.hp<=0||!anchor.sq||anchor.support)return []
 if(cast&&(anchor.job==='board'||!cast.vis[tile(anchor,w.n)]||d2(anchor,cast)>cast.radius**2))return []
 const {k,sq,squadCapacity:cap}=anchor
 if(!types[k]?.squad||!Number.isSafeInteger(cap)||cap<2||cap>types[k].squad)return []
 const members=[]
 let living=0
 for(const u of w.owned){
  if(u.hp<=0||u.i!==seat)continue
  if(u.b&&u.q.some(q=>q.sq===sq))return []
  if(u.sq!==sq)continue
  living++
  if(u.k!==k||u.squadCapacity!==cap||living>=cap)return []
  if(u.inside)continue
  if(!cast&&(u.job!=='idle'||u.route.length||u.patrol||u.escort||u.foe))return []
  members.push(u)
 }
 if(!members.includes(anchor))return []
 const nearby=w.objs.filter(o=>o.hp>0&&!o.b&&!o.inside&&(!types[o.k]?.air||o.landed)&&!types[o.k]?.buoy&&
  Math.abs(o.x-anchor.x)<=LOCAL+3&&Math.abs(o.y-anchor.y)<=LOCAL+3)
 const chosen=vacancies(w,anchor,members,nearby,cast).slice(0,Math.min(amount,cap-living))
 const ids=[]
 // Orders issued while only one member survived did not need a shared
 // formation/queue reference. Restore it as the cast adds missing files,
 // keeping the original destinations and order of all legs.
 if(cast&&chosen.length&&members.length===1){
  const march=v=>({x:v.x,y:v.y,rx:0,ry:0,width:0})
  if((anchor.job==='move'||anchor.job==='advance')&&anchor.dest&&!anchor.march&&!anchor.convoy)anchor.march=march(anchor.dest)
  for(const v of anchor.route)if(!v.id&&!v.mode&&!v.sites&&!v.patch){
   v.squadLeg??={}
   if(!v.march&&!v.convoy)v.march=march(v)
  }
 }
 for(const q of chosen){
  const u=w.add(seat,k,q.x,q.y)
  u.sq=sq;u.squadCapacity=cap
  if(cast){
   inherit(w,u,anchor)
   u.battleShield=w.tick+120;u.effectHealAt=w.tick
  }else{
   u.stance=anchor.stance;u.angle=anchor.rankFacing??anchor.angle
   u.rankFacing=u.angle;u.braced=!!anchor.braced
   if(anchor.home!=null)u.home=anchor.home
   if(anchor.formation)u.formation=anchor.formation
  }
  ids.push(u.id)
 }
 if(ids.length&&!cast)w.recount()
 return ids
}

// Battlefield power has already checked cost, cooldown, ownership and
// the cast's visible ground. Choose one nearby member of each affected
// squad, not an outlier or passenger on the other side of the map.
export function replenishSquads(w,p,affected,x,y,r){
 const anchors=new Map()
 for(const a of affected)if(a.sq&&types[a.k].squad&&a.squadCapacity>1&&!a.inside&&a.job!=='board'){
  let group=anchors.get(a.sq)
  if(!group)anchors.set(a.sq,group=[])
  group.push(a)
 }
 if(!anchors.size)return 0
 const vis=new Uint8Array(w.n*w.n)
 observe(w,p,vis)
 const cast={x,y,radius:r,vis}
 let added=0
 for(const eligible of anchors.values()){
  const anchor=eligible.reduce((best,u)=>eligible.reduce((s,v)=>s+d2(u,v),0)<eligible.reduce((s,v)=>s+d2(best,v),0)?u:best)
  added+=replenishSquad(w,p.id,anchor.id,anchor.squadCapacity,cast).length
 }
 if(added)w.recount()
 return added
}
