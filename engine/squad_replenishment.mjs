// Second Wind may refill a surviving deployed squad, never a dead squad,
// legacy individual, or an order that is still paid and awaiting assembly.
import {types} from './roster.mjs'
import {observe} from './recon.mjs'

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

// Look only for nearby, visible, connected and unoccupied dry land.
// Flood from an actual surviving unit: never cross even an unfinished
// structure, a wall, water, unseen land, or an enemy occupied cell.
function cells(w,p,a,x,y,r,vis){
 const n=w.n,j0=tile(a,n),near=w.objs.filter(o=>o.hp>0&&!o.b&&!o.inside&&(!types[o.k]?.air||o.landed)&&!types[o.k]?.buoy&&
  Math.abs(o.x-a.x)<=LOCAL+3&&Math.abs(o.y-a.y)<=LOCAL+3)
 const hostile=new Set(near.filter(o=>o.i!==p.id&&!w.allied(o.i,p.id)).map(o=>tile(o,n)))
 const center=j=>({x:j%n+.5,y:Math.floor(j/n)+.5})
 const queue=[j0],seen=new Set(queue),free=[]
 const open=j=>{
  const q=center(j)
  return q.x>=1&&q.x<n-1&&q.y>=1&&q.y<n-1&&d2(q,a)<=LOCAL**2&&d2(q,{x,y})<=r*r&&
   vis[j]&&w.land[j]&&!w.block[j]&&!hostile.has(j)&&w.walkable(a,j)
 }
 if(!open(j0))return free
 for(let i=0;i<queue.length;i++){
  const j=queue[i],q=center(j)
  if(!near.some(o=>d2(q,o)<(Math.max(.55,(o.radius||.25)+(o.ext||0)+.3))**2))free.push(q)
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(q.x+dx<1||q.x+dx>=n-1||q.y+dy<1||q.y+dy>=n-1)continue
   const next=j+dx+dy*n
   if(seen.has(next)||!open(next))continue
   seen.add(next);queue.push(next)
  }
 }
 return free
}

export function replenishSquads(w,p,affected,x,y,r){
 const anchors=new Map()
 for(const a of affected)if(a.sq&&types[a.k].squad&&a.squadCapacity>1&&!a.inside&&a.job!=='board'){
  let group=anchors.get(a.sq)
  if(!group)anchors.set(a.sq,group=[])
  group.push(a)
 }
 if(!anchors.size)return 0
 const groups=new Map(),pending=new Set()
 for(const a of w.owned)if(a.i===p.id&&a.hp>0){
  if(a.sq&&anchors.has(a.sq)){
   let m=groups.get(a.sq)
   if(!m)groups.set(a.sq,m=[])
   m.push(a)
  }
  if(a.b)for(const q of a.q||[])if(q.made&&q.sq)pending.add(q.sq)
 }
 const vis=new Uint8Array(w.n*w.n)
 observe(w,p,vis)
 let added=0
 for(const [sq,eligible] of anchors){
  if(pending.has(sq))continue
  const m=groups.get(sq)||[],a=eligible[0],cap=a.squadCapacity
  if(!Number.isInteger(cap)||cap>types[a.k].squad||m.length>=cap||
     m.some(u=>u.k!==a.k||u.squadCapacity!==cap))continue
  // Restore beside the main body of the affected survivors, not at a
  // separated member across the map or in a loaded transport.
  const anchor=eligible.reduce((best,u)=>eligible.reduce((s,v)=>s+d2(u,v),0)<eligible.reduce((s,v)=>s+d2(best,v),0)?u:best)
  const candidates=cells(w,p,anchor,x,y,r,vis)
  const local=eligible.filter(u=>d2(u,anchor)<=LOCAL**2)
  const mid={x:local.reduce((s,u)=>s+u.x,0)/local.length,y:local.reduce((s,u)=>s+u.y,0)/local.length}
  // Fill nearest gaps first. Cell centers give deterministic clearance
  // from walls and enough room for ordinary rank dressing afterwards.
  candidates.sort((a,b)=>d2(a,mid)-d2(b,mid)||a.y-b.y||a.x-b.x)
  const chosen=candidates.slice(0,cap-m.length)
  // Orders issued while only one member survived did not need a shared
  // formation/queue reference. Restore it once before adding new files,
  // keeping the same original destinations and order of all legs.
  if(chosen.length&&m.filter(u=>!u.inside).length===1){
   const march=v=>({x:v.x,y:v.y,rx:0,ry:0,width:0})
   if((anchor.job==='move'||anchor.job==='advance')&&anchor.dest&&!anchor.march&&!anchor.convoy)anchor.march=march(anchor.dest)
   for(const v of anchor.route)if(!v.id&&!v.mode&&!v.sites&&!v.patch){
    v.squadLeg??={}
    if(!v.march&&!v.convoy)v.march=march(v)
   }
  }
  for(const q of chosen){
   const u=w.add(p.id,a.k,q.x,q.y)
   u.sq=sq;u.squadCapacity=cap
   inherit(w,u,anchor)
   u.battleShield=w.tick+120;u.effectHealAt=w.tick
   added++
  }
 }
 if(added)w.recount()
 return added
}
