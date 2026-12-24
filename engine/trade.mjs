// Fixed-step freight. Only a completed round trip credits the owner's Steel.
// Both classes use the existing model IDs so art can be swapped independently.
import {N,cell,T} from './sim.mjs'
import {types} from './roster.mjs'
import {clearStep,steer} from './traffic.mjs'

const terminal=(k,b)=>b?.hp>0&&!b.build&&(k==='trade'?b.k==='depot'||b.k==='market':b.k==='port'||b.k==='dock')
// Trucks carry a small load. A container vessel still carries a large one,
// but it crawls, so its Steel per minute is far below the old rate.
const freight=(k,d)=>Math.max(1,Math.round(d*(.56+d/105)*(k==='cargo'?1.4:.35)))
const round=x=>Math.round(x*10000)/10000

// Seed the faces, never diagonal corners. One reverse flood per destination
// serves all trucks on that network. No world-sized grid for every vehicle.
function directions(w,b){
 if(!w.roadCache||w.roadCache.version!==w.roadVersion)w.roadCache={version:w.roadVersion,ends:new Map()}
 const ends=w.roadCache.ends
 if(ends.has(b.id))return ends.get(b.id)
 const next=new Map(),queue=[]
 const steps=[1,N,-1,-N]
 function visit(j,to){
  if(!next.has(j)&&paved(w,j)){next.set(j,to);queue.push(j)}
 }
 w.footprint(b,j=>{for(const d of steps)visit(j+d,0)})
 for(let h=0;h<queue.length;h++){
  const j=queue[h]
  for(const d of steps)visit(j+d,j)
 }
 ends.set(b.id,next)
 return next
}
export function paved(w,j){
 const a=w.ids[w.fields[j]]
 return a?.hp>0&&!a.build&&(a.k==='road'||a.k==='bridge')&&!w.closed?.has(j)
}

// A warehouse with exits on disconnected roads should use the one serving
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
 u.trade={home:start.id,partner:{id,x,y,i,size,k,b:true},load:0,value:freight(u.k,dist)}
 u.job='trade';leg(u,'home')
 return true
}

function wait(w,u){
 u.retryAt=w.tick+12+u.id%8;u.retryLayout=w.layout
 u.trade.retryRoad=w.roadVersion;u.trade.stall=0;u.path=null
}

// Two lanes share a one-tile road. Join the entry and exit lanes *inside*
// the corner, then cross the next edge squarely. Steering around a queue
// would put a truck in the opposing lane. Brake behind the leader instead.
function drive(w,u,next,j){
 const t=u.trade
 let budget=types.trade.speed/T*1.35
 while(budget>.001){
  const to=next.get(j),d=to?to-j:t.entry
  if(!d||to&&!paved(w,to))break
  const dx=d%N,dy=(d-dx)/N
  const bend=t.entry&&t.entry!==d&&t.entry!==-d?t.entry:0
  const leaving=t.aligned===to
  // Turn across the terminal before accelerating into the return lane.
  // Moving toward the queue during that turn can deadlock the front pair.
  const along=(u.x-(j%N+.5))*dx+(u.y-((j/N|0)+.5))*dy
  const forward=leaving ? .51 : !to ? .15 : t.entry ? 0 : Math.min(0,along)
  const x=j%N+.5-.29*(dy+(leaving?0:Math.trunc(bend/N)))+dx*forward
  const y=(j/N|0)+.5+.29*(dx+(leaving?0:bend%N))+dy*forward
  const len=Math.hypot(x-u.x,y-u.y)
  if(len>.001){
   let ds=Math.min(len,budget)
   while(ds>.001&&steer(w,u,(x-u.x)*ds/len,(y-u.y)*ds/len,N)!==0)ds*=.5
   if(ds<=.001)break
   const a=round(u.x+(x-u.x)*ds/len),b=round(u.y+(y-u.y)*ds/len)
   if(!clearStep(w,u,a,b,N))break
   u.angle=Math.atan2(b-u.y,a-u.x);u.x=a;u.y=b;u.move=true;u.walk+=ds
   budget-=ds
  }
  if(cell(u.x,u.y)!==j){
   j=to;t.entry=d;t.aligned=null
  }else if(Math.hypot(x-u.x,y-u.y)<=.001){
   if(!to){t.entry=0;break}
   t.aligned=to
  }else break
 }
 return u.move
}

export function tradeStep(w,u){
 const t=u.trade,a=w.ids[t.home],b=t.partner
 if(!terminal(u.k,a)||a.i!==u.i){w.idle(u);return}
 const live=terminal(u.k,w.ids[b.id])
 if(!live&&b.i===u.i&&t.phase!=='recall')leg(u,'recall')
 if(u.retryAt>w.tick&&u.retryLayout===w.layout&&t.retryRoad===w.roadVersion)return
 const dest=t.phase==='out'?b:a,j=cell(u.x,u.y)
 const road=u.k==='trade'?directions(w,dest):null
 if(road ? !paved(w,j)||!road.has(j) : !w.walkable(u,j)){wait(w,u);return}
 if(road ? road.get(j)===0&&!t.entry : w.gap(u,dest)<=.95){
  if(dest===b){
   if(live)t.load=t.value
   leg(u,live?'back':'recall')
  }else{
   w.players[u.i].stock[2]+=t.load
   t.load=0
   if(t.phase==='recall'){w.idle(u);return}
   leg(u,'out')
  }
  return
 }
 if(road){
  if(drive(w,u,road,j))t.stall=0
  else if(++t.stall>=12)wait(w,u)
 }else if(!w.moveTo(u,dest,.8))wait(w,u)
}
