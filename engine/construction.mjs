import {label} from './doctrine.mjs'
// Reservations occupy the placement grid only. Turn a reservation into
// an obstacle atomically, after all ground units have cleared the site.
import {gateGap,gatePanel} from './barriers.mjs'
import {N,cell,World} from './sim.mjs'
import {types,canBuild,sight} from './roster.mjs'
import {REACH,access,fieldOwner,patch,sourceFor} from './economy.mjs'
import {civilianPlan} from './plan_receipts.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'

// Same-tick civilian completion bursts repeatedly ask for the ordered
// building rows. The product owned list only appends or replaces; keep
// no live eligibility, coordinates, owner, or route information here.
const completionRows=new WeakMap()
function buildingsFor(w){
 const owned=w.owned
 if(owned.length<512||Object.getPrototypeOf(w)!==World.prototype)return owned
 let entry=completionRows.get(owned)
 if(!entry||entry.tick!==w.tick||entry.layout!==w.layout||entry.length>owned.length){
  entry={tick:w.tick,layout:w.layout,queries:0,length:0,rows:null}
  completionRows.set(owned,entry)
 }
 // Ordinary one-off completions do not build an index.
 if(!entry.rows&&++entry.queries<=8)return owned
 if(!entry.rows)entry.rows=[]
 for(let j=entry.length;j<owned.length;j++){
  const o=owned[j]
  if(o.b||o.k==='field')entry.rows.push(o)
 }
 entry.length=owned.length
 return entry.rows
}

const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const covers=(o,v)=>o.diagonal?gateGap(o,v.x,v.y)===0:Math.abs(o.x-v.x)<(o.span||o.size)/2&&Math.abs(o.y-v.y)<o.size/2

// Distance to the four strips directly alongside the footprint. A tile
// center is half a tile from its face. Diagonal cells never touch a face.
export function buildDistance(o,x,y){
 const t=o.diagonal?gatePanel(o,x,y):0
 const dx=t?Math.abs(x-o.x-t*o.diagonal)-.5:Math.abs(x-o.x)-(o.span||o.size)/2
 const dy=t?Math.abs(y-o.y-t)-.5:Math.abs(y-o.y)-o.size/2
 return Math.min(Math.max(0,-dx,dx-.5,dy),Math.max(0,-dy,dy-.5,dx))
}

export function begin(w,u,o){
 const solid=o.k!=='field'&&!types[o.k].surface
 if(solid){
  // Builders can receive the order from inside the proposed building.
  // Walk them to a reachable perimeter cell before closing the footprint.
  // Two crew members can be standing on each other's unfinished
  // panels. Clear the one underfoot before waiting for the next one.
  const under=w.ids[w.block[cell(u.x,u.y)]]
  const ownLine=under?.plan&&under.i===u.i&&u.follow?.includes(under.id)&&
   (under.k==='wall'||under.k==='reinforced')
  if(covers(o,u)||ownLine){
   const site=ownLine?under:o
   if(u.k==='worker'&&stepAside(w,u,(x,y)=>covers(site,{x,y})))return false
   const dx=(site.span||site.size)/2+.5,dy=site.size/2+.5
   const ring=[]
   for(let y=site.y-dy;y<=site.y+dy;y++)for(let x=site.x-dx;x<=site.x+dx;x++){
    if(site.diagonal?buildDistance(site,x,y)>0:Math.abs(site.x-x)<dx&&Math.abs(site.y-y)<dy)continue
    const j=cell(x,y)
    if(w.walkable(u,j))ring.push({x,y,id:-j,score:distance({x,y},u)+(w.block[j]?1000:0)})
   }
   for(const pt of ring.sort((a,b)=>a.score-b.score)){
    if(w.moveTo(u,pt,.36))return false
   }
  }
  if(buildDistance(o,u.x,u.y)>0)return false
  const blocker=w.owned.find(v=>!v.b&&!v.inside&&v.hp>0&&!types[v.k].air&&covers(o,v))
  if(blocker){
   // An unstarted site needs an empty footprint before the next builder
   // can begin. Hold the approaching crew temporarily so they do not
   // refill the footprint while their own worker is clearing it.
   if(u.k==='worker'&&blocker.k==='worker'&&blocker.i===u.i&&!o.constructionClearance)
    o.constructionClearance={lead:u.id,until:w.tick+90}
   // Our own troops step off the plot. Only allies' or stuck units warn.
   let own=false
   for(const v of w.owned)if(v.i===u.i&&v!==u&&ground(v)&&covers(o,v)&&
    (v.k==='worker'||!(v.job==='build'&&v.target===o.id))){
    own=true
    if(!v.move&&!v.constructionAside)stepAside(w,v,(x,y)=>covers(o,{x,y}))
   }
   // Our own boats moored on a shore plot sail off it to open water.
   for(const v of w.owned)if(v.i===u.i&&!v.b&&!v.inside&&v.hp>0&&types[v.k].sea&&!v.move&&covers(o,v)){
    own=true
    sailOff(w,v,o)
   }
   const silent=own&&!w.owned.some(v=>v.i!==u.i&&!v.b&&!v.inside&&v.hp>0&&!types[v.k].air&&covers(o,v))
   if(blocker.i===u.i&&blocker.job==='build'&&blocker.target===o.id&&blocker!==u){
    // Back away to let the builder inside exit. Only members of the
    // same active crew yield, using normal movement and collision rules.
    const dx=u.x-o.x,dy=u.y-o.y
    const x=Math.floor(u.x)+.5+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0)
    const y=Math.floor(u.y)+.5+(Math.abs(dx)<=Math.abs(dy)?Math.sign(dy):0)
    const j=cell(x,y)
    if(w.walkable(u,j)&&!w.block[j])w.moveTo(u,{x,y,id:-j},.36)
    if(w.gap(u,o)>REACH){u.retryAt=w.tick+7;u.retryLayout=w.layout}
    return false
   }
   if(!silent&&!(o.warning>w.tick)){
    w.note(o.i,'Clear the '+label(w.players[o.i].civ,o.k)+' site to start construction.')
    o.warning=w.tick+50
   }
   u.retryAt=w.tick+5;u.retryLayout=w.layout;u.path=null
   return false
  }
  if(o.k==='gate'&&o.span)w.footprint(o,j=>{
   const panel=w.ids[w.block[j]]
   if(panel&&panel!==o){panel.replaced=true;panel.hp=0}
   if(w.fields[j]===o.id)w.fields[j]=0
   w.block[j]=o.id
  })
  w.layoutChanged()
 }
 o.plan=false
 delete o.constructionClearance
 delete o.planPaid
 return true
}

// Only an unstarted own construction site can briefly reserve clearance.
// The worker's paid target, route, follow list and gathering task remain
// authoritative. Once construction starts, every builder helps normally.
export function constructionHold(w,u,o){
 const hold=o?.constructionClearance
 if(!hold)return false
 const lead=w.ids[hold.lead]
 if(!o.plan||!o.build||hold.until<=w.tick||!lead||lead.hp<=0||lead.i!==o.i||lead.job!=='build'||lead.target!==o.id){delete o.constructionClearance;return false}
 if(u.id===hold.lead||u.k!=='worker'||u.i!==o.i||u.job!=='build'||u.target!==o.id)return false
 if(w.gap(u,o)<2.2)stepAside(w,u,(x,y)=>covers(o,{x,y})||buildDistance(o,x,y)<1.5)
 u.path=null;u.busy=0
 return true
}

// Friendly troops always make way for a builder. A unit standing on a
// site, or parked on the next few cells of a builder's route to one,
// walks to the nearest open cell clear of both. Units on the move pass
// by themselves, and other builders of the same site use their own rule.
function sailOff(w,v,o){
 const x0=Math.floor(v.x),y0=Math.floor(v.y)
 for(let r=1;r<=8;r++)for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++){
  if(Math.max(Math.abs(x-x0),Math.abs(y-y0))!==r||x<1||y<1||x>=N-1||y>=N-1)continue
  const j=x+N*y
  if(!w.walkable(v,j)||w.block[j]||covers(o,{x:x+.5,y:y+.5}))continue
  w.order(v,x+.5,y+.5,null,false)
  return true
 }
 return false
}
const ground=v=>!v.b&&!v.inside&&v.hp>0&&!types[v.k].air&&!types[v.k].sea
const parked=v=>!v.move&&!v.path?.length&&['idle','attack','returnPost'].includes(v.job)
export function stepAside(w,v,keep){
 if(v.asideAt>w.tick||v.constructionAside)return false
 const building=v.k==='worker'&&v.job==='build'
 const x0=Math.floor(v.x),y0=Math.floor(v.y)
 const crowd=w.nearby(v,4).filter(a=>a!==v&&ground(a))
 for(let r=1;r<=4;r++){
  let best=null,score=Infinity
  for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++){
   if(Math.max(Math.abs(x-x0),Math.abs(y-y0))!==r||x<1||y<1||x>=N-1||y>=N-1)continue
   const j=x+N*y,cx=x+.5,cy=y+.5
   if(!w.walkable(v,j)||w.block[j]||keep(cx,cy))continue
   if(crowd.some(a=>Math.hypot(a.x-cx,a.y-cy)<a.radius+v.radius+.1||
     building&&a.constructionAside&&Math.hypot(a.constructionAside.x-cx,a.constructionAside.y-cy)<a.radius+v.radius+.1))continue
   const d=(cx-v.x)**2+(cy-v.y)**2
   if(d<score){score=d;best={x:cx,y:cy}}
  }
  if(best){
   if(building){
    // A temporary clearance move never replaces the paid construction
    // target, explicit follow-up tasks or the worker's current job.
    v.constructionAside={...best,until:w.tick+80};v.path=null;v.checkAt=0;v.busy=0
   }else w.order(v,best.x,best.y,null)
   v.anchor=null;v.asideAt=w.tick+15
   return true
  }
 }
 return false
}
// Called by a builder walking to its site. Cheap: only the next three
// path cells and the site itself are checked, every fourth tick.
export function clearWay(w,u,o){
 if((w.tick+u.id)%4)return
 const ahead=new Set((u.path||[]).slice(-3))
 if(!ahead.size&&w.gap(u,o)>3)return
 const onSite=(x,y)=>covers(o,{x,y})
 const inWay=(x,y)=>ahead.has(Math.floor(x)+N*Math.floor(y))||onSite(x,y)
 for(const v of w.nearby(u,3)){
  if(v===u||v.i!==u.i||!ground(v)||!parked(v))continue
  if(v.k==='worker'&&v.job==='build'&&v.target===o.id)continue
  // A hull whose length reaches over the next cells is in the way too.
  const reach=v.radius+(v.ext||0)+u.radius
  const over=v.ext&&[...ahead].some(j=>Math.hypot(j%N+.5-v.x,Math.floor(j/N)+.5-v.y)<reach)
  if(!inWay(v.x,v.y)&&!over&&!(o.plan&&covers(o,v)))continue
  stepAside(w,v,(x,y)=>inWay(x,y)||(o.plan&&onSite(x,y))||v.ext&&[...ahead].some(j=>Math.hypot(j%N+.5-x,Math.floor(j/N)+.5-y)<reach))
 }
}

// Only a completed construction order can start another job. A drop-off
// sends its builder to the resource it accepts. Any other building sends
// them to the nearest unfinished friendly site they can see, and so on
// from site to site, until nothing is left in sight or the player gives
// another order. Otherwise the caller leaves them idle.
export const HARVEST_RADIUS=9
// Sites farther than the worker's own sight are left for other crews.
export const helpRadius=(w,u)=>sight(u,w.players[u.i])
export function accepts(k){
 if(k==='field')return [0]
 if(k==='hq')return [0,1,2]
 return types[k]?.drop||[]
}
function harvest(w,u,done){
 const list=accepts(done.k)
 if(!list.length)return null
 // Measured from the walls of a large building, not from its middle.
 const near=HARVEST_RADIUS+Math.max(0,done.size-3)/2
 const options=done.k==='field'?[]:list.flatMap(r=>patch(w,{x:done.x,y:done.y,r},near))
 if(list.includes(0))
  for(const f of buildingsFor(w))if(f.k==='field'&&f.i===u.i&&distance(f,done)<=near**2)options.push(f)
 // In the explicit local civilian trial, an automatic assignment must
 // not consume a plot already named by another worker's Shift route.
 // The route still dispatches normally; no claim or persistent state
 // is created here, so canceling that route immediately frees the plot.
 const local=activeLocalPlaytestRoom(w.room)&&w.room.civilianPlanner===1
 let queued
 if(local&&options.some(v=>v.k==='field'&&v.hp===v.max&&sourceFor(u,v,0))){
  queued=new Set()
  for(const other of w.owned)if(other!==u&&other.k==='worker'&&other.i===u.i&&other.hp>0&&!other.inside)
   for(const order of other.route||[])if(order.id&&order.patch?.field===order.id)queued.add(order.id)
 }
 // A damaged finished field is an ordinary repair target, not a
 // harvest order. Avoid sending this automatic crew to repair and then
 // idle when a healthy field or raw food source is available. Explicit
 // direct repair and queued player orders still dispatch unchanged.
 const free=options.filter(v=>sourceFor(u,v,v.r)&&(v.k!=='field'||(!local||v.hp===v.max)&&!queued?.has(v.id)&&(!fieldOwner(w,v)||fieldOwner(w,v)===u)))
 // Barns fill their own plots first. Mixed drop-offs take the nearest work.
 const farm=done.k==='farm'||done.k==='field'
 free.sort((a,b)=>farm&&Number(b.k==='field')-Number(a.k==='field')||distance(a,done)-distance(b,done))
 return free.find(v=>access(w,u,v))||null
}
// A plot's original builder may have stopped or received a new order.
// Count live assignments, including Shift-clicks on existing foundations.
// Other buildings can accept helpers while their builders are active.
export function reservedSites(w,u,ids=new Set()){
 if(u.hp<=0||u.inside||u.k!=='worker'&&u.k!=='engineer')return ids
 for(const id of u.follow||[])ids.add(id)
 for(const order of u.route){
  for(const id of order.sites||[])ids.add(id)
  if(order.id&&!order.mode&&u.k==='worker'&&w.ids[order.id]?.k==='field')ids.add(order.id)
 }
 if(u.job==='build'&&w.ids[u.target]?.k==='field')ids.add(u.target)
 return ids
}

// Priority is a preference for existing authorized follow-on work, not
// a new assignment or a purchase. Explicit queues and harvesting win.
export const prioritySite=o=>!!(o?.b&&o.hp>0&&o.build>0&&civilianPlan(o.k))
export function setPriority(p,o,value){
 if(p.bot||!prioritySite(o)||o.i!==p.id||(value!==0&&value!==1))return false
 if(value)o.buildPriority=true
 else delete o.buildPriority
 return true
}
function preferred(w,u,o,reserved){
 if(o.buildPriority!==true||!prioritySite(o)||o.k==='field'&&reserved.has(o.id))return false
 // A site occupied by another seat will not actually begin. Leave its
 // priority set for the future, but don't redirect a crew into the wait.
 return !o.plan||o.k==='field'||types[o.k].surface||!w.owned.some(v=>v.i!==u.i&&!v.b&&!v.inside&&v.hp>0&&!types[v.k].air&&covers(o,v))
}

export function afterBuild(w,u,done){
 // A gathering job retained through Shift construction takes priority
 // over automatic harvesting and nearby sites, just like queued orders.
 if(u.k!=='worker'||u.route.length||u.task||w.players[u.i].bot)return false
 const source=harvest(w,u,done)
 if(source){
  w.order(u,source.x,source.y,source)
  return true
 }
 // Any unfinished site in sight qualifies. Prefer one no other crew has
 // queued, then ordinary buildings over pipeline sections, then the nearest.
 const radius=helpRadius(w,u)
 const sites=buildingsFor(w).filter(o=>o.i===u.i&&o.b&&o.build&&o.hp>0&&
  w.gap(u,o)<=radius&&canBuild(u,types[o.k]))
 if(!sites.length)return false
 const reserved=new Set()
 for(const v of w.army)if(v.i===u.i&&v!==u)reservedSites(w,v,reserved)
 const rank=o=>distance(o,u)+(reserved.has(o.id)?4*radius**2:0)+(o.k==='pipe'?2*radius**2:0)
 const ordered=sites.sort((a,b)=>rank(a)-rank(b)||a.id-b.id)
 const eligible=o=>!(o.k==='field'&&reserved.has(o.id))&&access(w,u,o,buildDistance)
 // Maintain the old rank order within each group; when all flags are
 // absent, this is precisely the previous search and result.
 const next=ordered.find(o=>preferred(w,u,o,reserved)&&eligible(o))||ordered.find(eligible)
 if(!next)return false
 if(next.k==='field')next.crew=u.id
 w.order(u,next.x,next.y,next)
 return true
}
