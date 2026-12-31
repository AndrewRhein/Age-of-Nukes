// Opt-in local Standard Solo road/bridge corridors. The validated new-match
// rule is frozen in the room; all old default saves, online and immutable
// scenarios keep their original road and bridge commands.
import {types,price} from './roster.mjs'
import {sharedEnabled} from './shared_rules.mjs'
import {REACH,nearest,detour,bridgeAxis} from './barriers.mjs'
import {planReceipt} from './plan_receipts.mjs'

export const unifiedRoads=room=>sharedEnabled(room,'unifiedRoads')||room?.localPlaytestRulesVersion===1&&room.unifiedRoads===true&&room.mode===0&&
 !room.code&&!room.watch&&!room.scenario&&!room.authored&&!room.city&&!room.front&&!room.stress&&!room.conquest&&!room.regicide&&!room.deathMatch
const empty=reason=>({infrastructure:true,valid:false,reason,route:[],segments:[],path:[],roadCount:0,bridgeCount:0,cost:[0,0,0,0,0]})
const HORIZONTAL=1,VERTICAL=0
const axis=d=>d%2===0?HORIZONTAL:VERTICAL
const paved=k=>k==='road'||k==='bridge'
const isBridge=s=>s?.kind==='bridge'
// Direction-biased A* for construction plates, never movement. Turns may
// occur on roads, not on bridge decks: the existing art is straight/ramp
// only. The search has the same bounded margin and reach as ordinary roads.
function corridorDetour(open,stepAllowed,start,end,g){
 const sx=start%g,sy=Math.floor(start/g),ex=end%g,ey=Math.floor(end/g)
 const x0=Math.max(2,Math.min(sx,ex)-14),x1=Math.min(g-3,Math.max(sx,ex)+14)
 const y0=Math.max(2,Math.min(sy,ey)-14),y1=Math.min(g-3,Math.max(sy,ey)+14)
 const steps=[1,g,-1,-g],far=j=>1000*(Math.abs(j%g-ex)+Math.abs(Math.floor(j/g)-ey))
 const scores=new Map(),from=new Map(),heap=[]
 const less=(a,b)=>a[0]!==b[0]?a[0]<b[0]:a[1]!==b[1]?a[1]<b[1]:a[2]<b[2]
 const push=node=>{let i=heap.length;heap.push(node);while(i){const p=i-1>>1;if(!less(node,heap[p]))break;heap[i]=heap[p];i=p}heap[i]=node}
 const pop=()=>{const first=heap[0],last=heap.pop();if(!heap.length)return first;let i=0;while(true){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&less(heap[c+1],heap[c]))c++;if(!less(heap[c],last))break;heap[i]=heap[c];i=c}heap[i]=last;return first}
 // A fifth direction represents the initial tile. Keeping one state for
 // each arrival direction is necessary when a wet deck cannot bend.
 const first=start*5+4;scores.set(first,0);push([far(start),0,first,1])
 while(heap.length){
  const [,paid,key,count]=pop();if(scores.get(key)!==paid)continue
  const j=Math.floor(key/5),prev=key%5
  if(j===end){const route=[];for(let k=key;k!==undefined;k=from.get(k))route.push(Math.floor(k/5));return route.reverse()}
  if(count>=REACH/2)continue
  for(let d=0;d<4;d++){
   if(prev!==4&&(d+2&3)===prev)continue
   const k=j+steps[d],x=k%g,y=Math.floor(k/g)
   if(x<x0||x>x1||y<y0||y>y1||Math.abs(x-j%g)+Math.abs(y-Math.floor(j/g))!==1||!open(k))continue
   if(!stepAllowed(j,k,prev===4?-1:prev,d))continue
   // Prefer shorter, fewer-bend alternatives; a small wet surcharge is
   // only a tie-break on detours, not an automatic expensive reroute.
   const total=paid+1000+(d===prev||prev===4?0:6)+(isBridge(open(k))&&!open(k).existing?2:0),next=k*5+d
   if(total>=(scores.get(next)??Infinity))continue
   scores.set(next,total);from.set(next,key);push([total+far(k),total,next,count+1])
  }
 }
 return []
}

// Quote exactly the same way on the detached observed PlacementView and
// authoritative World. The caller marks fog uncertainty; no live hidden
// obstacle is ever consulted by the cursor view.
export function infrastructureQuote(w,i,start,end,n,observe=null){
 start=start||end
 const valid=j=>Number.isInteger(j)&&j>=0&&j<n*n
 if(!valid(start)||!valid(end)||n%2)return empty('bounds')
 const g=n>>1,down=j=>(j%n>>1)+(Math.floor(j/n)>>1)*g,corner=b=>b%g*2+Math.floor(b/g)*2*n,center=b=>corner(b)+n+1
 const from=w.block[start],to=w.block[end],cache=new Map()
 const four=b=>{const j=corner(b);return [j,j+1,j+n,j+n+1]}
 const state=b=>{
  if(cache.has(b))return cache.get(b)
  const x=b%g,y=Math.floor(b/g)
  let s=null
  if(x>=2&&y>=2&&x<g-2&&y<g-2){
   const cells=four(b)
   // Cursor quotes may report precisely the detached candidate footprints
   // inspected, including rejected alternatives. Authoritative construction
   // supplies no observer and never exposes these cells to a client.
   if(observe)for(const j of cells)observe(j)
   const v=w.ids[w.fields[cells[0]]]
   if(cells.every(j=>{const o=w.ids[w.block[j]];return o?.k==='market'&&o.i===i&&(o.id===from||o.id===to)}))s={kind:'market',existing:true}
   else if(v?.i===i&&v.hp>0&&paved(v.k)&&cells.every(j=>w.fields[j]===v.id))s={kind:v.k,existing:true,site:v}
   else if(cells.every(j=>!w.block[j]&&!w.fields[j]&&!w.oilLand[j]))s={kind:cells.every(j=>w.land[j])?'road':'bridge',existing:false}
  }
  cache.set(b,s);return s
 }
 const aim=(b,other)=>b===other?b:nearest(state,b,g,other)
 const a=aim(down(start),down(end)),z=aim(down(end),down(start))
 if(!state(a)||!state(z))return empty('blocked')
 if(2*(Math.abs(z%g-a%g)+Math.abs(Math.floor(z/g)-Math.floor(a/g)))>=REACH)return empty('reach')
 const steps=[1,g,-1,-g],neighbor=(b,d)=>{const k=b+steps[d];return Math.abs(k%g-b%g)+Math.abs(Math.floor(k/g)-Math.floor(b/g))===1?k:-1}
 const knownAxis=b=>{
  const s=state(b)
  if(!isBridge(s)||!s.existing)return null
  // Existing isolated plates may choose either direction when first
  // connected. Otherwise preserve the actual straight frame orientation.
  const connected=steps.some((_,d)=>{const k=neighbor(b,d),v=k>=0?state(k):null;return v?.existing&&paved(v.kind)})
  return connected?bridgeAxis(w,s.site,center(b),n):null
 }
 const sideExisting=(b,d)=>{
  if(state(b)?.existing)return false
  for(const side of [(d+1)&3,(d+3)&3]){const k=neighbor(b,side),v=k>=0?state(k):null;if(isBridge(v)&&v.existing)return true}
  return false
 }
 const stepAllowed=(at,next,prev,d)=>{
  if(isBridge(state(at))){
   if(prev>=0&&prev!==d)return false
   const fixed=knownAxis(at);if(fixed!==null&&fixed!==axis(d)||sideExisting(at,d))return false
  }
  if(isBridge(state(next))){const fixed=knownAxis(next);if(fixed!==null&&fixed!==axis(d)||sideExisting(next,d))return false}
  return true
 }
 const inspect=path=>{
  if(!path.length||path.some(b=>!state(b)))return 'blocked'
  if(path.length*2>REACH)return 'reach'
  // A useful crossing must at least join dry land or existing pavement.
  // The player can extend an existing approach in multiple paid drags.
  if(path.every(b=>isBridge(state(b))&&!state(b).existing))return 'bank'
  let prev=-1
  const pathSet=new Set(path)
  for(let j=0;j<path.length-1;j++){
   const at=path[j],next=path[j+1],d=steps.indexOf(next-at)
   if(d<0||neighbor(at,d)!==next)return 'blocked'
   if(!stepAllowed(at,next,prev,d))return 'straight_bridge'
   // A neighbouring parallel new deck needs the deferred curve/parallel
   // art. Do not silently draw disconnected rails until that work ships.
   for(const b of [at,next])if(isBridge(state(b))&&!state(b).existing){
    for(const side of [(d+1)&3,(d+3)&3]){const k=neighbor(b,side);if(pathSet.has(k)&&isBridge(state(k)))return 'straight_bridge'}
   }
   prev=d
  }
  return ''
 }
 const bend=first=>{
  let b=a;const out=[b],dx=z%g-a%g,dy=Math.floor(z/g)-Math.floor(a/g),legs=[[Math.abs(dx),Math.sign(dx)],[Math.abs(dy),g*Math.sign(dy)]]
  for(const [count,step] of first?legs:legs.reverse())for(let t=0;t<count;t++)out.push(b+=step)
  return out
 }
 const direct=[bend(true),bend(false)]
 const legal=direct.filter(path=>!inspect(path))
 const wetCount=path=>path.filter(b=>isBridge(state(b))&&!state(b).existing).length
 // A drag across water follows a valid direct crossing, selecting the
 // lower bridge count for equal-length bends. Longer dry detours remain
 // explicit choices: the player may drag along a different set of points.
 let path=legal.sort((a,b)=>wetCount(a)-wetCount(b))[0]
 if(!path){
  const dry=b=>{const s=state(b);return s&&!isBridge(s)}
  const old=detour(dry,a,z,g,14)
  if(!inspect(old))path=old
 }
 if(!path){const mixed=corridorDetour(state,stepAllowed,a,z,g);if(!inspect(mixed))path=mixed}
 if(!path){
  const reasons=direct.map(inspect)
  return empty(reasons.includes('straight_bridge')?'straight_bridge':reasons.includes('bank')?'bank':reasons.includes('reach')?'reach':'blocked')
 }
 const plates=path.filter(b=>!state(b).existing)
 if(!plates.length)return {...empty('existing'),path:path.map(center)}
 const covered=new Set(plates.flatMap(four))
 const occupied=w.army?.some(u=>u.i!==i&&!types[u.k].air&&covered.has(Math.floor(u.x)+Math.floor(u.y)*n))
 const owner=w.players[i],cost=[0,0,0,0,0],segments=[]
 let roadCount=0,bridgeCount=0
 for(const b of plates){
  const k=state(b).kind
  // Roads historically use fixed cost; bridges retain actual nation price.
  const section=k==='road'?types.road.cost:price(owner,'bridge')
  for(let r=0;r<section.length;r++)cost[r]+=section[r]
  segments.push([center(b),k]);if(k==='road')roadCount++;else bridgeCount++
 }
 const supplies=cost.every((v,r)=>v<=owner.stock[r])
 return {infrastructure:true,route:segments.map(a=>a[0]),segments,path:path.map(center),roadCount,bridgeCount,cost,valid:!occupied&&supplies,reason:occupied?'occupied':supplies?'':'supplies'}
}

// Existing owned reservations/works on the returned corridor. This is
// presentation-only metadata; never changes the quoted or scheduled sites.
export function unfinishedRoadSections(w,i,path){
 const ids=new Set()
 for(const j of path||[]){
  const o=w.ids[w.fields[j]]
  if(o?.i===i&&o.hp>0&&o.build>0&&paved(o.k))ids.add(o.id)
 }
 return ids.size
}

const NOTICES={bounds:'Choose an in-map road.',reach:'Drag a shorter road (up to 240 tiles).',blocked:'Choose a clear road or bridge crossing.',bank:'Start on dry land or extend an existing bridge.',straight_bridge:'Bridge decks must run straight. Turn on land; curved or parallel bridge art is pending.',existing:'This stretch is already paved.',occupied:'Clear the road or bridge site.',supplies:'Need supplies for the full road and bridge quote.'}
export function buildInfrastructure(w,p,workers,start,end,queue,n){
 if(!unifiedRoads(w.room)||!workers.length)return false
 const q=infrastructureQuote(w,p.id,start,end,n)
 if(!q.valid){
  const unfinished=q.reason==='existing'?unfinishedRoadSections(w,p.id,q.path):0
  w.note(p.id,unfinished?`${unfinished} unfinished section${unfinished===1?'':'s'}. Right-click with a worker to resume; no new purchase.`:NOTICES[q.reason]||NOTICES.blocked)
  return false
 }
 if(!w.canSchedule(workers,queue))return false
 const paid=planReceipt(p,q.cost)
 for(let r=0;r<paid.length;r++){p.stock[r]-=paid[r];if(p.record)p.record.spent+=paid[r]}
 const sites=q.segments.map(([j,k])=>{
  const o=w.add(p.id,k,j%n,Math.floor(j/n),true)
  // Receipts differ per section; never divide the high bridge charge
  // across cheap roads. Unstarted refunds use exactly these receipts.
  o.planPaid=planReceipt(p,k==='road'?types.road.cost:price(p,'bridge'))
  o.roadCorridor=true
  return o
 })
 w.schedule(workers,sites,queue)
 return true
}
