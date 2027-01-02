import {types as nodeTypes} from 'node:util'
import {freightBonus} from './freight_research.mjs'
import {tideActive} from './invocation.mjs'
import {earn as earnProsperity} from './prosperity.mjs'
// Fixed-step freight. Only a completed round trip credits the owner's Steel.
// Both classes use the existing model IDs so art can be swapped independently.
import {N,cell,T} from './sim.mjs'
import {types} from './roster.mjs'
import {spec,trait} from './doctrine.mjs'
import {clearStep,makeWay,nearTraffic} from './traffic.mjs'
import {activeLocalPlaytestRoom} from './local_playtest_rules.mjs'
import {localEconomicProfile} from './economic_personality.mjs'
import {regions} from './regions.mjs'

const terminal=(k,b)=>b?.hp>0&&!b.build&&(k==='trade'?b.k==='market':b.k==='port')
// Trucks carry a small load. A container vessel still carries a large one,
// but it crawls, so its Steel per minute is far below the old rate.
const freight=(k,d)=>Math.max(1,Math.round(d*(.56+d/105)*(k==='cargo'?1.4:.35)))
const routeValue=(w,p,k,d)=>{
 const base=freight(k,d),national=trait(p,'trade')||1,bonus=freightBonus(w,p,k)
 // Preserve legacy rounding exactly without research. For the researched
 // sum, avoid binary floating point underpaying a true half-Steel boundary.
 return bonus?Math.round(base*national+base*bonus+1e-9):Math.round(base*national)
}
const round=x=>Math.round(x*10000)/10000

// The upper left tile of the two-by-two road plate a tile belongs to.
export const plate=j=>j-(j%N&1)-((j/N|0)&1)*N
const ordinaryRoadSetHas=Set.prototype.has,ordinaryRoadSetSize=Object.getOwnPropertyDescriptor(Set.prototype,'size').get
// Seed the faces, never diagonal corners. One reverse flood per destination
// serves all trucks on that network. No world-sized grid for every vehicle.
function directions(w,b){
 if(!w.roadCache||w.roadCache.version!==w.roadVersion)w.roadCache={version:w.roadVersion,ends:new Map()}
 const ends=w.roadCache.ends
 if(ends.has(b.id))return ends.get(b.id)
 const next=new Map(),queue=[]
 const steps=[2,2*N,-2,-2*N],faces=[1,N,-1,-N]
 function visit(j,to){
  if(!next.has(j)&&paved(w,j)){next.set(j,to);queue.push(j)}
 }
 w.footprint(b,j=>{for(const d of faces)visit(plate(j+d),0)})
 // After the exact terminal seeds, ordinary empty cells have no road
 // object to inspect. Read own data descriptors so custom getters,
 // proxies, projected worlds and zero sentinels keep the original path.
 // Every occupied, bridge, closed and out-of-grid candidate still visits
 // the original predicate; the queue and predecessor order are unchanged.
 let fields,skipEmpty=false
 if(!nodeTypes.isProxy(w)){
  fields=Object.getOwnPropertyDescriptor(w,'fields')?.value
  const ids=Object.getOwnPropertyDescriptor(w,'ids')?.value,desc=Object.getOwnPropertyDescriptor(w,'closed'),closed=desc?.value
  const ordinaryClosed=!desc?!('closed' in w):Object.hasOwn(desc,'value')&&(!closed||
   !nodeTypes.isProxy(closed)&&Object.getPrototypeOf(closed)===Set.prototype&&!Object.hasOwn(closed,'has')&&!Object.hasOwn(closed,'size')&&
   Set.prototype.has===ordinaryRoadSetHas&&Object.getOwnPropertyDescriptor(Set.prototype,'size')?.get===ordinaryRoadSetSize)
  skipEmpty=!!fields&&!nodeTypes.isProxy(fields)&&Object.getPrototypeOf(fields)===Int32Array.prototype&&
   !!ids&&!nodeTypes.isProxy(ids)&&Object.getPrototypeOf(ids)===Object.prototype&&!('0' in ids)&&ordinaryClosed
 }
 for(let h=0;h<queue.length;h++){
  const j=queue[h]
  for(const d of steps){const k=j+d;if(!skipEmpty||fields[k]!==0)visit(k,j)}
 }
 ends.set(b.id,next)
 return next
}
const shut=(w,j)=>w.closed.has(j)||w.closed.has(j+1)||w.closed.has(j+N)||w.closed.has(j+N+1)
export function paved(w,j){
 const a=w.ids[w.fields[j]]
 return a?.hp>0&&!a.build&&(a.k==='road'||a.k==='bridge')&&!(w.closed?.size&&shut(w,plate(j)))
}

// Whether finished road joins two terminals, as a truck would drive it.
export function linked(w,a,b){
 const next=directions(w,b)
 for(const [j,to] of directions(w,a))if(!to&&next.has(j))return true
 return false
}

// A working truck keeps to finished pavement. One that has been told to go
// somewhere, or is on its way back to its road, drives like any vehicle.
export const onRoad=u=>u.k==='trade'&&u.job==='trade'&&!u.trade?.join

// A market with exits on disconnected roads should use the one serving
// its rally partner. With no route yet, allow deployment on a waiting spur.
export function truckExit(w,a){
 const b=w.ids[a.rally?.id]
 if(!terminal('trade',b)||b===a)return null
 const next=directions(w,b)
 for(const [j,to] of directions(w,a))if(!to&&next.has(j))return next
 return null
}

function leg(u,phase){
 const t=u.trade
 t.entry=0;t.aligned=null
 t.phase=phase;u.target=phase==='out'?t.partner.id:t.home
 u.path=null;u.retryAt=0;u.march=null;t.stall=0
}

// Desktop display metadata only. The foreign terminal is the last known
// endpoint of this player's own order, not a query against the live world.
export function freightReport(u,seat,watch=false){
 if(u.i!==seat||u.job!=='trade'||!u.trade)return null
 const {load,value,phase,home,partner}=u.trade
 return {load,value,phase,...(!watch&&partner?{home,partner:{id:partner.id,i:partner.i}}:{})}
}

// A plain repeat of an existing ordinary assignment is not a new route.
// Only compare the explicitly clicked terminal and the owner's live home;
// do not reset cargo, route leg, path, or the existing retry state.
export function sameTradeAssignment(w,u,end){
 const t=u.trade,partner=t?.partner,home=w.ids[t?.home]
 return u.job==='trade'&&['trade','cargo'].includes(u.k)&&['home','out','back'].includes(t?.phase)&&!u.route?.length&&
  terminal(u.k,end)&&partner?.id===end.id&&partner.i===end.i&&partner.k===end.k&&partner.x===end.x&&partner.y===end.y&&
  home!==end&&home?.i===u.i&&terminal(u.k,home)
}

export function startTrade(w,u,end){
 if(!terminal(u.k,end))return false
 const valid=a=>a?.i===u.i&&a!==end&&terminal(u.k,a)
 let start=w.ids[u.home]
 if(!valid(start))start=w.near(u,valid)
 const dist=start&&Math.hypot(start.x-end.x,start.y-end.y)
 if(!start||dist<8){
  w.note(u.i,'Choose two trade sites at least 8 tiles apart.')
  w.idle(u);return true
 }
 // Keep only the last known foreign endpoint. A destroyed rival facility
 // is discovered on arrival, not reported through fog by a remote callback.
 const {id,x,y,i,size,k}=end
 u.braced=false
 u.trade={home:start.id,partner:{id,x,y,i,size,k,b:true},load:0,value:routeValue(w,w.players[u.i],u.k,dist)}
 u.job='trade';leg(u,'home')
 return true
}

function wait(w,u){
 u.retryAt=w.tick+12+u.id%8;u.retryLayout=w.layout
 u.trade.retryRoad=w.roadVersion;u.trade.stall=0;u.path=null
}

// What a truck may not drive into on its next step. Trucks at work queue
// behind each other nose to tail and pass each other in the two lanes. For
// anyone else on the road, or about to step onto it, they stop and wait.
const GAP=.86,LOOK=2.2
function obstacle(w,u,dx,dy){
 const step=Math.hypot(dx,dy)
 if(step<1e-6)return null
 const fx=dx/step,fy=dy/step
 let found=null
 for(const b of nearTraffic(w,u,3.6)){
  const x=b.x-u.x,y=b.y-u.y
  if(b.job==='trade'&&b.k==='trade'){
   if(u.trade.pass>w.tick||x*fx+y*fy<=0)continue
   // A tractor and its trailer are more than three tiles long. In line, leave
   // room for them. In the other lane, only keep clear of each other.
   if(fx*Math.cos(b.angle)+fy*Math.sin(b.angle)>.6){
    if(x*fx+y*fy<2.5&&Math.abs(y*fx-x*fy)<.6)return b
    continue
   }
   const t=Math.min(step,x*fx+y*fy)
   if((x-fx*t)**2+(y-fy*t)**2<GAP*GAP)return b
   continue
  }
  if(u.trade.squeeze>w.tick&&b.i===u.i)continue
  const wide=b.radius+u.radius+.12
  for(const t of [0,4,8]){
   const px=x+(b.vx||0)*t,py=y+(b.vy||0)*t,ahead=px*fx+py*fy
   if(ahead<=.05||ahead>=LOOK+b.radius||Math.abs(py*fx-px*fy)>=wide)continue
   // Someone walking off the road ahead of us is already out of the way.
   if(t&&x*fx+y*fy<=0)continue
   found=b;break
  }
 }
 return found
}
// Two trucks turning across each other can each wait for the other. Follow
// who waits for whom; when the chain comes back around, one of them goes.
function circle(w,u,b){
 for(let n=0,a=b;n<12&&a?.trade;n++){
  if(a===u)return true
  a=a.trade.heldAt>=w.tick-1?w.ids[a.trade.held]:null
 }
 return false
}
// Decide what to do about whoever is in front. Returns true to drive on.
function yields(w,u,b,dx,dy){
 const t=u.trade
 t.held=b.id;t.heldAt=w.tick
 if(b.trade&&b.job==='trade'){
  t.patience=0
  if(!circle(w,u,b))return false
  t.pass=w.tick+14
  return true
 }
 // Ask a friend who is only standing there to step aside. One who cannot
 // get off the road does not hold up the convoy for good. Units told to
 // Stop or Stand ground are a road block, and so is anybody else's army.
 if(t.lastHeld!==b.id){t.lastHeld=b.id;t.patience=0}
 t.patience++
 if(b.i!==u.i||b.k!=='trade'&&(b.braced||b.stance==='stand'))return false
 if(b.job==='idle'){
  if(b.k==='trade')b.braced=false
  w.blocker=b;makeWay(w,u,dx,dy,N)
 }
 if(b.move||t.patience<30)return false
 t.squeeze=w.tick+12;t.patience=0
 return true
}

// Two lanes share a road two tiles wide. Join the entry and exit lanes *inside*
// the corner, then cross the next edge squarely. Steering around a queue
// would put a truck in the opposing lane. Brake behind the leader instead.
// Crowds never shove a working truck off its line (see step in sim.mjs).
const LANE=.56
function drive(w,u,next,j){
 const t=u.trade
 let budget=spec(w.players[u.i],'trade').speed/T*1.35
 while(budget>.001){
  const to=next.get(j),d=to?(to-j)/2:t.entry
  if(!d||to&&!paved(w,to))break
  const dx=d%N,dy=(d-dx)/N
  const bend=t.entry&&t.entry!==d&&t.entry!==-d?t.entry:0
  const leaving=t.aligned===to
  // Turn across the terminal before accelerating into the return lane.
  // Moving toward the queue during that turn can deadlock the front pair.
  const along=(u.x-(j%N+1))*dx+(u.y-((j/N|0)+1))*dy
  const forward=leaving ? 1.01 : !to ? .3 : t.entry ? 0 : Math.min(0,along)
  const x=j%N+1-LANE*(dy+(leaving?0:Math.trunc(bend/N)))+dx*forward
  const y=(j/N|0)+1+LANE*(dx+(leaving?0:bend%N))+dy*forward
  const len=Math.hypot(x-u.x,y-u.y)
  if(len>.001){
   let ds=Math.min(len,budget)
   const other=obstacle(w,u,(x-u.x)*ds/len,(y-u.y)*ds/len)
   if(other&&!yields(w,u,other,(x-u.x)/len,(y-u.y)/len)){
    // Close up on the truck ahead rather than stopping a length short.
    if(other.job!=='trade')break
    while(ds>.004&&obstacle(w,u,(x-u.x)*ds/len,(y-u.y)*ds/len))ds*=.5
    if(ds<=.004)break
   }
   const a=round(u.x+(x-u.x)*ds/len),b=round(u.y+(y-u.y)*ds/len)
   if(!clearStep(w,u,a,b,N))break
   u.angle=Math.atan2(b-u.y,a-u.x);u.x=a;u.y=b;u.move=true;u.walk+=ds
   budget-=ds
  }
  if(plate(cell(u.x,u.y))!==j){
   j=to;t.entry=d;t.aligned=null
  }else if(Math.hypot(x-u.x,y-u.y)<=.001){
   if(!to){t.entry=0;break}
   t.aligned=to
  }else break
 }
 return u.move
}

// Off the pavement: drive to the nearest stretch of road that leads to the
// current stop, over open ground like any other vehicle.
function rejoin(w,u,road){
 const t=u.trade
 if(!t.join||t.joinRoad!==w.roadVersion||!road.has(t.join)){
  let best=0,score=Infinity
  for(const j of road.keys()){
   const d=(j%N+1-u.x)**2+((j/N|0)+1-u.y)**2
   if(d<score){score=d;best=j}
  }
  if(!best){wait(w,u);return}
  t.join=best;t.joinRoad=w.roadVersion;u.path=null
 }
 const j=t.join
 if(!w.moveTo(u,{x:j%N+.5,y:(j/N|0)+.5,id:-j},.47))wait(w,u)
}

// Recover only an ordinary already-loaded return whose original owned
// home has become invalid. A replacement is a final recall, not a new
// route or pickup. All quotes and actual delivery/credit stay ordinary.
function alternateRecall(w,u,t,old){
 const p=w.players[u.i],r=w.room,b=t.partner
 if(!activeLocalPlaytestRoom(r)||!localEconomicProfile(r)||r.authored||r.sharedRulesVersion||r.sharedRules||r.civilianPlanner!==1||!p||p.dead||p.forfeit||p.god||w.win!==-1||
  !['trade','cargo'].includes(u.k)||u.hp<=0||u.inside||u.braced||u.abilityOrder||u.route?.length||u.follow?.length||u.patrol||u.escort||u.task||u.project||
  u.support||u.defending||u.fled>w.tick||u.target!==t.home||!['back','recall'].includes(t.phase)||
  !Number.isSafeInteger(t.load)||t.load<=0||t.load!==t.value||!b||b.k!==(u.k==='trade'?'market':'port')||!Number.isSafeInteger(b.id)||!Number.isFinite(b.x)||!Number.isFinite(b.y))return null
 const distance=a=>Math.hypot(a.x-b.x,a.y-b.y)
 // The load must be no larger than an ordinary pickup for the alternate.
 // When the old footprint is still known, require no shorter separation.
 const minimum=old?Math.max(8,distance(old)):8
 const candidates=w.owned.filter(a=>a.id!==t.home&&a.id!==b.id&&a.i===u.i&&a.b&&w.ids[a.id]===a&&terminal(u.k,a)&&!a.plan&&!a.ghost&&
  distance(a)>=minimum&&routeValue(w,p,u.k,distance(a))>=t.load)
 candidates.sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y)||a.id-b.id)
 if(!candidates.length)return null
 // Existing connectivity, projected cache only: a failed recovery must
 // not leave derived state on the authoritative World.
 const probe=Object.create(w),j=cell(u.x,u.y)
 if(u.k==='trade'){
  const road=plate(j)
  if(t.join||!paved(w,road))return null
  probe.roadCache=null
  return candidates.find(a=>directions(probe,a).has(road))||null
 }
 probe.regions={}
 const labels=regions(probe,u,N,true).labels,id=labels[j]
 if(!id||!w.walkable(u,j))return null
 for(const a of candidates){
  const contacts=new Set(),half=a.size/2,wide=(a.span||a.size)/2
  for(let y=Math.max(0,Math.floor(a.y-half-.8));y<Math.min(N,Math.ceil(a.y+half+.8));y++)
   for(let x=Math.max(0,Math.floor(a.x-wide-.8));x<Math.min(N,Math.ceil(a.x+wide+.8));x++){
    const component=labels[x+y*N]
    if(component&&w.gap({x:x+.5,y:y+.5},a)<=.8)contacts.add(component)
   }
  if(contacts.size===1&&contacts.has(id))return a
 }
 return null
}

export function tradeStep(w,u){
 const t=u.trade,b=t.partner
 let a=w.ids[t.home]
 if(!terminal(u.k,a)||a.i!==u.i){
  a=alternateRecall(w,u,t,a)
  if(!a){w.idle(u);return}
  t.home=a.id;leg(u,'recall')
 }
 const live=terminal(u.k,w.ids[b.id])
 if(!live&&b.i===u.i&&t.phase!=='recall')leg(u,'recall')
 if(u.retryAt>w.tick&&u.retryLayout===w.layout&&t.retryRoad===w.roadVersion)return
 const dest=t.phase==='out'?b:a,here=cell(u.x,u.y)
 const j=u.k==='trade'?plate(here):here
 const road=u.k==='trade'?directions(w,dest):null
 if(road&&(t.join||!paved(w,j))){
  if(paved(w,j)&&road.has(j)){t.join=0;u.path=null}
  else if(t.phase==='home'){rejoin(w,u,road);return}
  else{
   // Only an explicit new assignment's initial homeward leg can
   // rejoin pavement over open ground. An established freight trip
   // waits on a lost plate, including old saved active rejoin state.
   if(t.join)t.join=0
   wait(w,u);return
  }
 }
 if(road ? !paved(w,j)||!road.has(j) : !w.walkable(u,j)){wait(w,u);return}
 if(road ? road.get(j)===0&&!t.entry : w.gap(u,dest)<=.95){
  // Fictional local magic delays only civilian handling, never sailing.
  if(u.k==='cargo'&&tideActive(w,u))return
  if(dest===b){
   if(live){
    // Only a real new pickup can adopt research. A loaded return keeps its
    // original cargo and ordinary delivered credit, including old saves.
    const p=w.players[u.i]
    if(freightBonus(w,p,u.k))t.value=routeValue(w,p,u.k,Math.hypot(a.x-b.x,a.y-b.y))
    t.load=t.value
   }
   leg(u,live?'back':'recall')
  }else{
   earnProsperity(w,u.i,t.load)
   w.results?.earn(u.i,2,t.load)
   w.players[u.i].stock[2]+=t.load
   if(w.players[u.i].record)w.players[u.i].record.income+=t.load
   w.results?.freightReturn(u.i,u.k,t.load)
   t.load=0
   if(t.phase==='recall'){w.idle(u);return}
   leg(u,'out')
  }
  return
 }
 if(road){
  drive(w,u,road,j)
 }else if(!w.moveTo(u,dest,.8))wait(w,u)
}
