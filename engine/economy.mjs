// The same connectivity rules as movement, including hostile gates and
// units holding chokepoints. A worker needs one reachable working cell,
// not a path into the center of an occupied building or resource node.
import {regions} from './regions.mjs'
import {types} from './roster.mjs'
import {N,T,cell,World} from './sim.mjs'
import {accepts as annexAccepts} from './depot_annex.mjs'
import {observe} from './recon.mjs'
import {municipalRoom} from './municipal.mjs'
import {exhaustedField,fieldWait} from './finite_farms.mjs'

export function access(w,u,o,distance=null){
 const {labels}=regions(w,u,N,false)
 const id=labels[cell(u.x,u.y)]
 return touches(labels,id,o,distance)
}
function touches(labels,id,o,distance){
 if(!id)return false
 const half=o.size/2,wide=(o.span||o.size)/2
 for(let y=Math.max(0,Math.floor(o.y-half-.8));y<Math.min(N,Math.ceil(o.y+half+.8));y++){
  for(let x=Math.max(0,Math.floor(o.x-wide-.8));x<Math.min(N,Math.ceil(o.x+wide+.8));x++){
   if(labels[x+y*N]!==id)continue
   if(distance&&distance(o,x+.5,y+.5)>0)continue
   const dx=Math.max(0,Math.abs(x+.5-o.x)-wide),dy=Math.max(0,Math.abs(y+.5-o.y)-half)
   if(dx*dx+dy*dy<=.8**2)return true
  }
 }
 return false
}
// Within one group order workers don't move and the layout cannot change.
// Each connected region has exactly the same access to a particular node. Share those answers among a large crew, never across orders.
function crewAccess(w){
 const byWorker=new Map(),byLabels=new Map()
 return (_world,u,o)=>{
  let component=byWorker.get(u)
  if(!component){
   const {labels}=regions(w,u,N,false),id=labels[cell(u.x,u.y)]
   let map=byLabels.get(labels)
   if(!map)byLabels.set(labels,map=new Map())
   component=map.get(id)
   if(!component)map.set(id,component={labels,id,seen:new Map()})
   byWorker.set(u,component)
  }
  if(!component.seen.has(o))component.seen.set(o,touches(component.labels,component.id,o))
  return component.seen.get(o)
 }
}
export const sourceFor=(u,o,r=u.resource)=>o?.hp>0&&o.r===r&&o.stock>0&&!o.build&&(o.i<0||o.i===u.i)
// Explicit field orders may also renew an empty, owned plot. Do not
// turn empty fields into ordinary available food sources.
const orderedField=(w,u,f)=>sourceFor(u,f,0)||exhaustedField(w,f)&&f.i===u.i
export const dropFor=(u,o,r=u.carry)=>o?.hp>0&&o.i===u.i&&!o.build&&(o.k==='hq'||(o.depotAnnex?types[o.k].drop?.includes(r)||annexAccepts(o,r):types[o.k].drop?.includes(r)))

// Collection buildings have grid-aligned footprints. Their ring of cell
// centers extends half a tile beyond each face (corners included). Minimum
// octile distance to any ring is a lower bound even with walls in the way.
function estimate(sites,x,y){
 let best=Infinity
 for(const site of sites){
  const a=Math.max(0,Math.abs(x-site.x)-site.wide)
  const b=Math.max(0,Math.abs(y-site.y)-site.half)
  best=Math.min(best,Math.max(a,b)+.4142*Math.min(a,b))
 }
 return best
}
// Only the exact scalar heuristic is shared, never a route or a depot
// decision. A tick can contain construction, annex completion, removal or
// ownership changes, so compare the ordered *live* candidate footprint
// snapshot on every haul. Re-evaluate eligibility and access beforehand.
// The existing scalar haul heuristic is pure with respect to world layout.
// Scope its identity to this exact synchronous ordinary worker request;
// neither a captured callback nor another worker/world can inherit it.
let activeCivilianHaul=null
export const activeCivilianHaulGoal=(w,u,fn)=>activeCivilianHaul?.w===w&&activeCivilianHaul?.u===u&&activeCivilianHaul?.fn===fn
const haulEstimates=new WeakMap()
const ESTIMATE_SITE_MIN=8,ESTIMATE_SITE_LIMIT=128,ESTIMATE_LIMIT=16384,ESTIMATE_BUCKET_LIMIT=4096
function depotRing(o){
 return {o,x:o.x,y:o.y,wide:(o.span||o.size)/2+.5,half:o.size/2+.5}
}
function sameEstimateSites(signature,sites){
 if(signature.length!==sites.length)return false
 for(let i=0;i<sites.length;i++){
  const o=sites[i],v=signature[i]
  if(v.o!==o||v.x!==o.x||v.y!==o.y||v.wide!==(o.span||o.size)/2+.5||v.half!==o.size/2+.5)return false
 }
 return true
}
function haulEstimate(w,u,sites){
 // Small or huge live lists and unusual old save state retain the original
 // cheap uncached behavior. Only a repeated substantial haul allocates cells.
 if(sites.length<ESTIMATE_SITE_MIN||sites.length>ESTIMATE_SITE_LIMIT||!Number.isInteger(u.i)||u.i<0||u.i>=12||!Number.isInteger(u.carry)||u.carry<0||u.carry>=3){
  const rings=sites.map(depotRing)
  return (x,y)=>estimate(rings,x,y)
 }
 let frame=haulEstimates.get(w)
 // Staggered crews revisit the same cells over several ticks. Keep the
 // bounded scalar cache for one simulation second, without extending its
 // lifetime on hits. Live access and ordered geometry still gate every use.
 if(!frame||w.tick<frame.start||w.tick-frame.start>=T||frame.layout!==w.layout||frame.n!==N){
  frame={start:w.tick,layout:w.layout,n:N,count:0,buckets:new Map()}
  haulEstimates.set(w,frame)
 }
 const key=u.i*3+u.carry
 // Crews can alternate between disconnected districts. Keep two
 // ordered ring lists per owner and cargo type, sharing the same cell
 // budget. Even a hit must match every live object and its geometry.
 let pair=frame.buckets.get(key)
 if(!pair){
  pair={first:null,second:null,count:0}
  frame.buckets.set(key,pair)
 }
 let bucket=pair.first
 if(!bucket||!sameEstimateSites(bucket.signature,sites)){
  bucket=pair.second
  if(!bucket||!sameEstimateSites(bucket.signature,sites)){
   const signature=sites.map(depotRing)
   pair.second=pair.first
   pair.first={signature,goal:null}
   return (x,y)=>estimate(signature,x,y)
  }
 }
 if(!bucket.goal){
  const values=new Map()
  bucket.goal=(x,y)=>{
   // World.route visits only tile centers; use the same cell identifier.
   const j=cell(x,y),old=values.get(j)
   if(old!==undefined)return old
   const result=estimate(bucket.signature,x,y)
   if(pair.count<ESTIMATE_BUCKET_LIMIT&&frame.count<ESTIMATE_LIMIT){
    values.set(j,result);pair.count++;frame.count++
   }
   return result
  }
 }
 return bucket.goal
}
// World.owned appends newly added objects and replaces the array when
// removing them. Cache only the static building flag in array order; do
// not cache ownership, completion, health, access or routes. Save/clone
// arrays are new keys, and a building added since the last haul is visible.
const buildingCandidates=new WeakMap()
function dropBuildings(owned){
 let index=buildingCandidates.get(owned)
 if(!index||index.length>owned.length){
  index={length:0,buildings:[]}
  buildingCandidates.set(owned,index)
 }
 for(let j=index.length;j<owned.length;j++){
  const o=owned[j]
  if(o.b)index.buildings.push(o)
 }
 index.length=owned.length
 return index.buildings
}
// A region label array is immutable once built. A new layout, loaded
// save or clone gets its own labels. Keep at most two component tests
// per live depot on that map, so workers on opposite banks can alternate.
// Eligibility, exclusions and immediate unloading remain live decisions.
const haulAccess=new WeakMap()
function depotAccess(cache,labels,component,o){
 let entry=cache.get(o)
 if(!entry||entry.n!==N||entry.x!==o.x||entry.y!==o.y||entry.size!==o.size||entry.span!==o.span){
  entry={n:N,x:o.x,y:o.y,size:o.size,span:o.span,first:0,second:0,firstHit:false,secondHit:false}
  cache.set(o,entry)
 }
 if(component===entry.first)return entry.firstHit
 if(component===entry.second)return entry.secondHit
 entry.second=entry.first;entry.secondHit=entry.firstHit
 entry.first=component;entry.firstHit=touches(labels,component,o)
 return entry.firstHit
}
function haul(w,u,exclude){
 const candidates=[]
 let labels,component
 // Immediate unloads win in building order. Defer checking the rest of
 // the depot rings until we know the worker actually needs a route.
 for(const o of dropBuildings(w.owned)){
  if(o.i!==u.i||!o.b||o===exclude||!dropFor(u,o))continue
  if(!labels){
   labels=regions(w,u,N,false).labels
   component=labels[cell(u.x,u.y)]
   if(!component)return
  }
  const nearby=o.diagonal||(Math.abs(o.x-u.x)-(o.span||o.size)/2<=REACH&&Math.abs(o.y-u.y)-o.size/2<=REACH)
  if(nearby&&w.gap(u,o)<=REACH){
   if(touches(labels,component,o))return {o}
   continue
  }
  candidates.push(o)
 }
 // Short candidate lists and adjacent unloads need no extra index.
 let cache
 if(candidates.length>=ESTIMATE_SITE_MIN){
  cache=haulAccess.get(labels)
  if(!cache)haulAccess.set(labels,cache=new WeakMap())
 }
 // Compact in place without disturbing tie order.
 let count=0
 for(let i=0;i<candidates.length;i++){
  const o=candidates[i]
  if(cache?depotAccess(cache,labels,component,o):touches(labels,component,o))candidates[count++]=o
 }
 if(!count)return
 if(count===1)return {o:candidates[0]}
 if(count<candidates.length)candidates.length=count
 // One search, terminating at the first legal unloading cell. All sites
 // have already passed the component check, so no fallback projection.
 const goals=haulEstimate(w,u,candidates)
 const marked=u.k==='worker'&&u.cargo>0&&(u.job==='gather'||u.job==='return')&&!u.defending&&!u.foe
 const priorHaul=activeCivilianHaul
 activeCivilianHaul=marked?{w,u,fn:goals}:null
 let path
 try{path=w.route(u,candidates[0],.8,true,null,goals)}finally{activeCivilianHaul=priorHaul}
 const j=path[0]??cell(u.x,u.y),x=j%N+.5,y=(j/N|0)+.5
 const site=candidates.find(o=>Math.abs(x-o.x)<=(o.span||o.size)/2+.5&&Math.abs(y-o.y)<=o.size/2+.5)
 if(site)return {o:site,path}
}
export function nearestDrop(w,u,exclude){
 return haul(w,u,exclude)?.o??null
}
export function deliver(w,u,exclude){
 const trip=haul(w,u,exclude)
 w.idle(u)
 if(!trip){u.job='blocked';u.waitDrop=w.tick+20+u.id%10;u.retryLayout=w.layout;return false}
 u.job='return';u.target=trip.o.id
 if(trip.path){
  u.workLayout=w.layout;u.routeId=u.target;u.path=trip.path;u.segment=false;u.repath=w.tick+1200
 }
 return true
}

// Gross worker deliveries only. Expire the exact tick one game minute ago.
// No market exchanges, starting resources, production refunds or estimates.
export function expireLoads(p,tick){
 if(!p.loads)return
 const offset=tick%(60*T)*3
 for(let i=0;i<3;i++){
  p.delivered[i]-=p.loads[offset+i]
  p.loads[offset+i]=0
 }
}
export function unloadCargo(p,u,tick){
 const r=u.carry
 // Older saves store whole units. Keep their unexpired deliveries when
 // the first fractional load arrives.
 if(!(p.loads instanceof Float64Array))p.loads=new Float64Array(p.loads??(60*T*3))
 p.delivered??=[0,0,0]
 p.loads[tick%(60*T)*3+r]+=u.cargo
 p.delivered[r]+=u.cargo;p.stock[r]+=u.cargo;if(p.record)p.record.income+=u.cargo;u.cargo=0
}

// A job stays anchored to the original click. Clearing a forest cannot
// gradually pull a crew across the map. Fields have their own explicit job.
export function assignment(o){
 return {x:o.x,y:o.y,r:o.r,field:o.k==='field'?o.id:0}
}
const patchRadius=12
export function patch(w,task,radius=patchRadius){
 if(task.field)return [w.ids[task.field]].filter(Boolean)
 const result=[],radius2=radius**2
 const left=Math.max(0,Math.floor(task.x-radius)),right=Math.min(N-1,Math.floor(task.x+radius))
 const top=Math.max(0,Math.floor(task.y-radius)),bottom=Math.min(N-1,Math.floor(task.y+radius))
 for(let y=top;y<=bottom;y++){
  // Empty ground dominates a real patch. Skip it before a dictionary lookup
  // and retain the row-major order used to break equal resource scores.
  for(let j=y*N+left,end=y*N+right;j<=end;j++){
   const id=w.block[j]
   if(!id)continue
   const o=w.ids[id]
   if(o?.i===-1&&o.r===task.r&&o.hp>0&&o.stock>0&&(o.x-task.x)**2+(o.y-task.y)**2<=radius2)result.push(o)
  }
 }
 return result
}

// Keep sparse searches out of the direct scan above. A dense timber
// patch (55+ trees in the generated benchmark) is faster to walk in
// grid order. Stop building the index as soon as it would overflow.
function sparseCells(block,x,y){
 const cells=[]
 const left=Math.max(0,Math.floor(x-patchRadius)),right=Math.min(N-1,Math.floor(x+patchRadius))
 const top=Math.max(0,Math.floor(y-patchRadius)),bottom=Math.min(N-1,Math.floor(y+patchRadius))
 for(let row=top;row<=bottom;row++){
  for(let j=row*N+left,end=row*N+right;j<=end;j++){
   if(!block[j])continue
   if(cells.length===32)return null
   cells.push(j)
  }
 }
 return cells
}

// Workers from different crews can alternate in the same tick. Keep
// each anchor's occupied cells in scan order, including repeated tiles
// of a multi-cell object. Layout changes invalidate all anchors. Never
// cache stock, life, claims, ownership or the worker's chosen source.
const patchIndex=new WeakMap()
const maxPatchAnchors=128 // At most 4,096 sparse tile indices per grid.
function replacementPatch(w,task){
 if(task.field||w.owned.length<MIN_CLAIM_ROWS)return patch(w,task)
 let index=patchIndex.get(w.block)
 if(!index||index.tick!==w.tick||index.layout!==w.layout||index.n!==N){
  index={tick:w.tick,layout:w.layout,n:N,anchors:new Map()}
  patchIndex.set(w.block,index)
 }
 const {x,y}=task,key=cell(x,y)
 let prior=index.anchors.get(key)
 if(!prior){
  if(index.anchors.size>=maxPatchAnchors)return patch(w,task)
  prior={x,y,cells:sparseCells(w.block,x,y)}
  index.anchors.set(key,prior)
 }
 if(!prior.cells||prior.x!==x||prior.y!==y)return patch(w,task)
 const result=[],radius2=patchRadius**2
 for(const j of prior.cells){
  const id=w.block[j]
  if(!id)continue
  const o=w.ids[id]
  if(o?.i===-1&&o.r===task.r&&o.hp>0&&o.stock>0&&(o.x-task.x)**2+(o.y-task.y)**2<=radius2)result.push(o)
 }
 return result
}

// Count teammates already working or returning from each node. Include
// recruits spawned earlier this tick, before the army is recounted.
function claimsFor(w,i,skip){
 const claims=new Map()
 for(const u of w.owned)if(u.i===i&&u.k==='worker'&&u.hp>0&&u.task&&u.source&&!skip.has(u)){
  claims.set(u.source,(claims.get(u.source)||0)+1)
 }
 return claims
}
// Reassignment alone may ask for the same patch's claims hundreds of times
// in one tick. Index only each owned row's source membership, never its
// current job/task, health, seat, access, position, or the resource stock.
// This is disposable derived state, outside the World/save/clone graph.
// World.owned appends new rows and replaces its array when removing them.
// Key by the owned array, so a replaced list and its old rows are not kept
// alive by a World that happens not to reassign again for many ticks.
const claimBuckets=new WeakMap()
// Measured quiet 1/8-query and 200-worker waves lost time to setup. Keep
// ordinary small arrays and the first eight requests on the proven scan;
// build the index only for sustained, larger same-tick work bursts.
const MIN_CLAIM_ROWS=512,SCAN_FIRST=8
// Reuse each row's membership record in the source Set. A live tally
// can then visit it directly without creating a [row, count] pair per
// entry. Appending the same row updates its multiplicity in place.
function putClaimRow(index,rec){
 if(!rec.source)return
 let bucket=index.buckets.get(rec.source)
 if(!bucket)index.buckets.set(rec.source,bucket=new Set())
 bucket.add(rec)
}
function removeClaimRow(index,rec){
 const bucket=index.buckets.get(rec.source)
 if(!bucket)return
 bucket.delete(rec)
 if(!bucket.size)index.buckets.delete(rec.source)
}
function currentClaimIndex(w){
 const owned=w.owned
 let index=claimBuckets.get(owned)
 if(!index||!index.rows||index.tick!==w.tick||index.length>owned.length){
  index={tick:w.tick,length:0,rows:new WeakMap(),buckets:new Map()}
  claimBuckets.set(owned,index)
 }
 for(let j=index.length;j<owned.length;j++){
  const row=owned[j],prior=index.rows.get(row)
  // World rows are unique; count even duplicate references in a staged
  // list exactly as the original full scan would have counted them.
  if(prior){
   if(prior.source!==row.source)removeClaimRow(index,prior)
   prior.source=row.source;prior.count++
   putClaimRow(index,prior)
  }else{
   const rec={row,source:row.source,count:1}
   index.rows.set(row,rec);putClaimRow(index,rec)
  }
 }
 index.length=owned.length
 return index
}
// All actual civilian source assignments pass through this helper at their
// original statement locations. New rows still awaiting the next append
// scan are read directly then. A stale tick/array is simply rebuilt.
export function setGatherSource(w,u,source){
 u.source=source
 const index=claimBuckets.get(w.owned)
 if(!index||!index.rows||index.tick!==w.tick||index.length>w.owned.length)return
 const rec=index.rows.get(u)
 if(!rec||rec.source===source)return
 removeClaimRow(index,rec)
 rec.source=source
 putClaimRow(index,rec)
}
function patchClaims(w,u){
 const owned=w.owned
 if(owned.length<MIN_CLAIM_ROWS)return claimsFor(w,u.i,new Set([u]))
 let index=claimBuckets.get(owned)
 if(!index||index.tick!==w.tick||index.length>owned.length){
  index={tick:w.tick,length:owned.length,queries:0}
  claimBuckets.set(owned,index)
 }
 if(!index.rows&&++index.queries<=SCAN_FIRST)return claimsFor(w,u.i,new Set([u]))
 index=currentClaimIndex(w)
 return {get(id){
  let count=0
  const bucket=index.buckets.get(id)
  if(bucket)for(const {row:v,count:n} of bucket){
   // Re-evaluate the original live tally predicates. Rows may have been
   // stopped, reassigned, returned, removed, transferred, or have a new
   // task since the index was built. Only source membership is cached.
   if(v!==u&&v.i===u.i&&v.k==='worker'&&v.hp>0&&v.task&&v.source===id)count+=n
  }
  return count
 }}
}

function pick(w,u,nodes,origin,claims,exclude,reachable){
 let best,score=Infinity,labels,component,firstBase
 for(const v of nodes){
  if(v===exclude||!sourceFor(u,v,origin.r))continue
  const base=(v.x-origin.x)**2+(v.y-origin.y)**2
  // The penalty is a nonnegative integer. A tied geometric lower bound
  // cannot win the existing strict comparison, even with zero claims.
  if(base>=score)continue
  // Direct orders supply a shared claim map. For a replacement, defer
  // counting until two different sources actually compete. Keep score
  // infinite until then: the first reachable node may be heavily claimed.
  const ranked=!!claims
  if(!ranked){
   if(v===best||!(base<Infinity))continue
   if(!labels){
    labels=regions(w,u,N,false).labels
    component=labels[cell(u.x,u.y)]
    if(!component)return
   }
   if(!touches(labels,component,v))continue
   if(!best){best=v;firstBase=base;continue}
   claims=patchClaims(w,u)
   score=firstBase+9*(claims.get(best.id)||0)
  }
  const rank=base+9*(claims.get(v.id)||0)
  if(!(rank<score))continue
  // The second reachable node already passed the same access check.
  if(ranked&&!(reachable?reachable(w,u,v):touches(labels,component,v)))continue
  score=rank;best=v
 }
 return best
}

// Survey the same initial area a crew searches, without implying every
// source is reachable or including remembered stock behind fog.
const crewRadius=5
export function visiblePatch(w,o,vis){
 if(o?.i!==-1||o.stock<=0||o.hp<=0||vis[cell(o.x,o.y)]!==255)return
 const summary={radius:crewRadius,stock:0,ids:[]}
 for(const node of patch(w,o,crewRadius)){
  if(vis[cell(node.x,node.y)]!==255)continue
  summary.stock+=node.stock
  summary.ids.push(node.id)
 }
 return summary
}

// A single direct order still starts at the exact node.
export function distribute(w,units,o){
 if(o?.i!==-1||o.r===undefined)return
 const crew=units.filter(u=>u.k==='worker')
 if(crew.length<2)return
 const task=assignment(o),nodes=patch(w,task,crewRadius)
 const claims=claimsFor(w,crew[0].i,new Set(crew)),plan=new Map(),reachable=crewAccess(w)
 for(const u of crew){
  const best=pick(w,u,nodes,task,claims,null,reachable)||o
  claims.set(best.id,(claims.get(best.id)||0)+1);plan.set(u.id,best)
 }
 return plan
}

// Keep a plot reserved while its farmer unloads or makes a temporary repair.
export function fieldOwner(w,f){
 const u=w.ids[f.farmer]
 return u?.hp>0&&!u.inside&&u.task?.field===f.id?u:null
}
// Hands on the job: a worker digs, chops, loads and unloads from the tile
// next to it. Diagonal tile centers are .71 from a corner.
export const REACH=.8
export function claimField(w,u,f){
 const owner=fieldOwner(w,f)
 if(owner&&owner!==u)return false
 f.farmer=u.id
 return true
}

// How far around a chosen field the rest of a crew looks for its own plot.
const FIELDS=12
// Ordinary World rows append or replace on removals. Index only the
// immutable field kind in exact owned order, never the live eligibility,
// position, reservations or path connectivity. Small/custom Worlds use
// the original scan; replace/shrink/tick change invalidates the index.
const fieldRows=new WeakMap()
function fieldsFor(w){
 const owned=w.owned
 if(owned.length<512||Object.getPrototypeOf(w)!==World.prototype)return owned
 let entry=fieldRows.get(owned)
 if(!entry||entry.tick!==w.tick||entry.layout!==w.layout||entry.length>owned.length){
  entry={tick:w.tick,layout:w.layout,length:0,queries:0,rows:null}
  fieldRows.set(owned,entry)
 }
 if(!entry.rows&&++entry.queries<=4)return owned
 if(!entry.rows)entry.rows=[]
 for(let j=entry.length;j<owned.length;j++)if(owned[j].k==='field')entry.rows.push(owned[j])
 entry.length=owned.length
 return entry.rows
}
// The closest finished field near this one that nobody is farming.
export function openField(w,u,near){
 let best=null,score=FIELDS**2
 for(const f of fieldsFor(w)){
  if(f.k!=='field'||!sourceFor(u,f,0))continue
  const owner=fieldOwner(w,f)
  if(owner&&owner!==u)continue
  const d=(f.x-near.x)**2+(f.y-near.y)**2
  if(d<=score&&(d<score||!best)&&access(w,u,f)){best=f;score=d}
 }
 return best
}
// Send a crew to farm around one plot. Commit each worker to one field.
// A later field in the same district does not inherit an old order.
export function fieldPlan(w,units,o){
 const plan=new Map(),crew=units.filter(u=>u.k==='worker')
 if(!crew.length||o?.k!=='field'||!orderedField(w,crew[0],o))return plan
 const members=new Set(crew)
 // A reservation held outside this order is unavailable to every member.
 // Record that fact once instead of looking up the same farmer for every
 // worker. Keep the original owned-array order for equally near plots.
 const fields=fieldsFor(w).filter(f=>{
  if(f.k!=='field'||!orderedField(w,crew[0],f)||(f.x-o.x)**2+(f.y-o.y)**2>FIELDS**2)return false
  const owner=fieldOwner(w,f)
  return !owner||members.has(owner)
 })
 // The field that was clicked always goes to the closest worker.
 const holder=fieldOwner(w,o),free=!holder||members.has(holder)
 if(free){
  const near=u=>(o.x-u.x)**2+(o.y-u.y)**2
  const u=[...crew].sort((a,b)=>near(a)-near(b)||a.id-b.id).find(u=>access(w,u,o))
  if(u){
   plan.set(u.id,o)
   const index=fields.findIndex(f=>f.id===o.id)
   if(index!==-1)fields.splice(index,1)
  }
 }
 for(const u of crew){
  // When every eligible plot is assigned, the rest of a large crew waits.
  // Remove claimed candidates in place; unassigned plots keep their order.
  if(!fields.length)break
  if(plan.has(u.id))continue
  let best=-1,score=Infinity
  for(let i=0;i<fields.length;i++){
   const f=fields[i],rank=(f.x-u.x)**2+(f.y-u.y)**2
   if(rank>=score||!access(w,u,f))continue
   best=i;score=rank
  }
  if(best!==-1)plan.set(u.id,fields.splice(best,1)[0])
 }
 return plan
}

// A queued order or HQ rally can outlive its tree. Keep the original
// patch, even when the replacement is on its edge. Do not consume the
// next queued order merely because this job has not started yet.
export function startPatch(w,u,v){
 const plot=v.patch.field&&w.ids[v.id]
 if(plot&&!claimField(w,u,plot)){
  // Somebody is on it already. Take the nearest free field instead.
  const f=openField(w,u,plot)
  if(!f)return
  v={patch:assignment(f),id:f.id};claimField(w,u,f)
 }
 w.idle(u);u.braced=false;u.follow=[]
 u.task=v.patch;u.resource=v.patch.r;setGatherSource(w,u,v.id)
 const o=w.ids[v.id]
 if(v.patch.field&&exhaustedField(w,o)&&o.i===u.i){
  if(!access(w,u,o)){fieldWait(w,u,o);return}
  u.job='gather';u.target=o.id;u.dest={x:o.x,y:o.y};return
 }
 if(!v.spread&&sourceFor(u,o)&&access(w,u,o)){
  u.job='gather';u.target=o.id;u.dest={x:o.x,y:o.y}
 }else reassign(w,u,v.patch)
}

function reassign(w,u,origin,exclude){
 const list=replacementPatch(w,u.task)
 const o=list.length?pick(w,u,list,origin,null,exclude):null
 if(o){
  u.job='gather';setGatherSource(w,u,o.id);u.target=o.id;u.dest={x:o.x,y:o.y}
 }else if(list.some(v=>sourceFor(u,v))){
  u.job='blocked';u.retryAt=w.tick+20+u.id%10;u.retryLayout=w.layout
 }else{
  u.task=null;setGatherSource(w,u,0)
  if(u.cargo)deliver(w,u)
 }
}

export function resumeGather(w,u,exclude){
 w.idle(u)
 if(u.route.length){
  const next=u.route[0]
  if(!next.sites&&!next.repair)u.task=null
  return
 }
 if(u.cargo){deliver(w,u);return}
 if(!u.task)return
 if(u.task.carcass){
  const v=w.carcasses?.find(v=>v.id===u.task.carcass&&v.food>0)
  if(!v){u.task=null;setGatherSource(w,u,0);return}
  u.job='gather';u.target=0;u.dest={x:v.x,y:v.y}
  return
 }
 if(u.task.field&&w.ids[u.task.field]&&!claimField(w,u,w.ids[u.task.field])){
  const f=openField(w,u,w.ids[u.task.field])
  u.task=null
  if(f)startPatch(w,u,{patch:assignment(f),id:f.id})
  return
 }
 const o=w.ids[u.source]
 // After the last load's ordinary delivery, keep the same field task.
 // Never jump to a new plot or pay from the barn. A blocked path waits.
 if(u.task.field&&o?.id===u.task.field&&exhaustedField(w,o)&&o.i===u.i){
  if(o===exclude||!access(w,u,o)){fieldWait(w,u,o);return}
  u.job='gather';u.target=o.id;u.dest={x:o.x,y:o.y};return
 }
 if(o===exclude||!sourceFor(u,o)||!access(w,u,o)){
  reassign(w,u,{x:u.x,y:u.y,r:u.resource},exclude)
  return
 }
 u.job='gather';u.target=o.id;u.dest={x:o.x,y:o.y}
}


// Explicit, one-shot local civilian assignment. No tick hook, new persistent
// task shape, cost, yield, automated purchase or change to normal commands.
export const IDLE_ASSIGN_COUNTS=[5,10,25,50]
const IDLE_ASSIGN_RES=['food','timber','steel'],IDLE_ASSIGN_RADIUS=18
export const idleAssignmentRoom=r=>municipalRoom(r)&&!r.watch
export const idleAssignmentAllowed=(w,p)=>idleAssignmentRoom(w.room)&&p?.id===0&&!p.bot&&!p.dead&&!p.forfeit&&w.win===-1
export const idleAssignable=u=>u?.k==='worker'&&u.hp>0&&!u.inside&&!u.support&&u.job==='idle'&&!u.move&&!u.cargo&&!u.task&&!u.target&&!u.escort&&!u.patrol&&!u.project&&!u.prev&&!u.route?.length&&!u.follow?.length
export function assignIdle(w,p,units,what,count){
 if(!idleAssignmentAllowed(w,p)||!IDLE_ASSIGN_COUNTS.includes(count))return
 const r=IDLE_ASSIGN_RES.indexOf(what)
 if(r<0)return
 const workers=units.filter(u=>u.i===p.id&&idleAssignable(u)).sort((a,b)=>a.id-b.id).slice(0,count)
 if(!workers.length){w.note(p.id,'No eligible idle workers.');return}
 const vis=new Uint8Array(w.n*w.n)
 if(p.god||w.room.reveal===2)vis.fill(255);else observe(w,p,vis)
 const visible=o=>vis[cell(o.x,o.y)]===255
 const reach=crewAccess(w),claims=claimsFor(w,p.id,new Set(workers))
 const drops=dropBuildings(w.owned).filter(o=>dropFor(workers[0],o,r))
 const fields=r===0?w.owned.filter(o=>o.k==='field'&&o.i===p.id&&o.hp>=o.max&&sourceFor(workers[0],o,r)&&!fieldOwner(w,o)&&visible(o)):[]
 let assigned=0
 for(const u of workers){
  // A reachable source is worthwhile only with a completed same-region
  // drop-off. Reuse ordinary region/access and current annex rules.
  if(!drops.some(o=>reach(w,u,o)))continue
  const origin={x:u.x,y:u.y,r}
  const nodes=[...new Set(patch(w,origin,IDLE_ASSIGN_RADIUS))].filter(visible)
  for(const f of fields)if(!fieldOwner(w,f)&&(f.x-u.x)**2+(f.y-u.y)**2<=IDLE_ASSIGN_RADIUS**2)nodes.push(f)
  nodes.sort((a,b)=>a.id-b.id)
  const source=pick(w,u,nodes,origin,claims,null,reach)
  if(!source)continue
  startPatch(w,u,{patch:assignment(source),id:source.id})
  if(u.job!=='gather')continue
  claims.set(source.id,(claims.get(source.id)||0)+1)
  assigned++
 }
 w.note(p.id,assigned+' idle worker'+(assigned===1?'':'s')+' assigned to '+what+'; '+(workers.length-assigned)+' remained idle.')
 return {assigned,idle:workers.length-assigned}
}
