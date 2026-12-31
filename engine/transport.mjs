import {label} from './doctrine.mjs'
import {types,foot} from './roster.mjs'
import * as air from './airfields.mjs'

// Transport capacity is counted in slots. A soldier or worker takes one.
// Only transport aircraft take vehicles, which use several slots by weight:
// a C-17 class airlifter holds 32 soldiers, five main battle tanks or
// eight personnel carriers.
const WEIGHT={truck:3,humvee:3,radar:3,lav:4,apc:4,bradley:4,aa:4,sam:4,recovery:4,lightTank:4,
 tank:6,destroyer:6,arty:6,mlrs:6,heavyTank:8}
// Overflow never sends a soldier across the map to find a seat.
const REACH=30
// A boarding order lapses after a minute if no seat is reachable.
const PATIENCE=600
// An airlifter lands on a straight strip of open ground: it touches down,
// rolls ROLL tiles to a stop, and needs TAKE tiles ahead to take off again.
const ROLL=2.5,TAKE=3.5

// A helicopter takes this many ticks to settle on the ground or climb away.
export const SETTLE=26
const copter=t=>!!types[t.k].air&&!air.fixed(t.k)&&!!types[t.k].carry

export const slots=k=>WEIGHT[k]||types[k].airmobile||1
export const capacity=t=>types[t.k]?.carry||0
export const vehicle=k=>Object.hasOwn(WEIGHT,k)||!!types[k].airmobile
const size=w=>Math.sqrt(w.land.length)
const tile=(w,x,y)=>Math.floor(x)+size(w)*Math.floor(y)
// A soldier can be inside an APC in an airlift in a hangar. Follow
// the links before the casualty sweep, independent of spawn order.
// A broken chain has no surviving unit to show, move or count.
export function outerUnit(w,u){
 if(!u||u.hp<=0)return null
 let outer=u
 for(let depth=0;outer.inside;depth++){
  if(depth>=3)return null
  outer=w.ids[outer.inside]
  if(!outer||outer.i!==u.i||outer.hp<=0)return null
 }
 return outer
}
export const stranded=(w,u)=>u.inside&&!outerUnit(w,u)

export function load(w,t){
 let n=0
 for(const id of t.passengers){const a=w.ids[id];if(a)n+=slots(a.k)}
 return n
}
// Whether this kind of transport takes this unit at all, full or not.
export function accepts(t,u){
 const d=types[t.k]
 if(!d?.carry||t===u||t.i!==u.i||t.build||t.hp<=0||u.b||u.inside||t.inside)return false
 if(u.k==='worker'&&t.hp<t.max)return false
 if(foot(u)||types[u.k].airmobile&&!d.sea)return true
 return !!d.vehicles&&vehicle(u.k)
}
export const fits=(w,t,u)=>accepts(t,u)&&load(w,t)+slots(u.k)<=capacity(t)
// Seats already promised to units walking or driving to this transport.
function reserved(w,t,skip){
 let n=0
 for(const a of w.owned)if(a.job==='board'&&a.target===t.id&&a.hp>0&&!a.inside&&!skip?.has(a.id))n+=slots(a.k)
 return n
}
export const room=(w,t,skip)=>capacity(t)-load(w,t)-reserved(w,t,skip)
// A unit may climb in only once the transport is down: an airlifter has
// rolled to a stop on its strip and a helicopter has settled on the ground.
export function ready(t){
 if(air.fixed(t.k))return !!t.landed&&t.field?.phase==='ground'
 if(types[t.k].air)return !!t.landed
 return true
}
// The next nearest transport of the same kind (mobile or garrison) with a
// free seat for this unit. added counts seats handed out in this order.
function next(w,u,from,skip,added){
 let best=null,score=REACH*REACH
 for(const t of w.owned){
  if(t===from||!!t.b!==!!from.b||t.inside||!accepts(t,u))continue
  const d=(t.x-u.x)**2+(t.y-u.y)**2
  if(d>=score)continue
  if(room(w,t,skip)-(added?.get(t.id)||0)<slots(u.k))continue
  best=t;score=d
 }
 return best
}
// A group told to board one transport: the nearest units fill it, the rest
// take the next nearest transports with space. Returns unit id ->
// transport, or null for a unit with nowhere to go.
export function assign(w,group,t){
 const plan=new Map(),added=new Map(),skip=new Set(group.map(u=>u.id))
 const want=group.filter(u=>accepts(t,u))
  .sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y)||a.id-b.id)
 for(const u of want){
  const seat=room(w,t,skip)-(added.get(t.id)||0)>=slots(u.k)?t:next(w,u,t,skip,added)
  plan.set(u.id,seat)
  if(seat)added.set(seat.id,(added.get(seat.id)||0)+slots(u.k))
 }
 return plan
}
// The transport comes to meet its passengers.
export function pickup(w,t){
 if(t.b||t.inside||t.hp<=0||t.job==='fuel'||t.job==='pickup')return
 // A plane on its home runway finishes the taxi first.
 if(air.fixed(t.k)&&t.landed&&!t.field)return
 w.idle(t);w.clearRoute(t);t.job='pickup'
}
const boarders=(w,t)=>w.owned.filter(a=>a.job==='board'&&a.target===t.id&&a.hp>0&&!a.inside)
function centroid(list){
 let x=0,y=0
 for(const a of list){x+=a.x;y+=a.y}
 return {x:x/list.length,y:y/list.length}
}
function closest(t,list){
 let best=null,d=Infinity
 for(const a of list){const r=(a.x-t.x)**2+(a.y-t.y)**2;if(r<d){d=r;best=a}}
 return best
}
function finish(w,t){
 w.idle(t)
 t.down=false
}

// Unit side: walk or drive to the assigned transport and climb in. A full
// transport sends the unit on to the next nearest one with space.
export function boardStep(w,u){
 let t=w.ids[u.target]
 if(!t||t.hp<=0||!accepts(t,u)){w.idle(u);return}
 if(load(w,t)+slots(u.k)>capacity(t)){
  const other=next(w,u,t,new Set([u.id]))
  if(!other){w.idle(u);return}
  u.target=other.id;u.path=null;u.boardUntil=w.tick+PATIENCE
  pickup(w,other)
  return
 }
 const close=w.gap(u,t)<(slots(u.k)>1?2.3:1.7)
 if(close&&ready(t)){w.idle(u);u.inside=t.id;t.passengers.push(u.id);return}
 if(u.boardUntil&&w.tick>u.boardUntil){w.idle(u);return}
 if(close)return
 // Head for the strip an airlifter is landing on. Otherwise wait for an
 // aircraft in the air to come down instead of chasing it.
 if(types[t.k].air&&!t.landed&&!t.field&&!t.down)return
 const goal=t.field&&!t.landed?{x:t.field.x,y:t.field.y}:t
 if(goal!==t&&Math.hypot(u.x-goal.x,u.y-goal.y)<2.5)return
 if(!w.moveTo(u,goal,1.3)&&t.job!=='pickup')w.idle(u)
}

// Transport side: get as close to the waiting units as possible until
// everyone is aboard or there are no seats left.
export function pickupStep(w,t){
 const list=boarders(w,t)
 if(!list.length||load(w,t)>=capacity(t)){finish(w,t);return}
 const near=closest(t,list)
 if(air.fixed(t.k)){
  // Down on its strip: wait for the rest to drive up.
  if(t.field)return
  const goal=centroid(list)
  // Retry a failed search once a second, circling the troops meanwhile.
  const strip=w.tick>=(t.stripAt||0)&&landing(w,t,goal,Math.atan2(goal.y-t.y,goal.x-t.x))
  if(strip){t.noStrip=false;land(w,t,strip);return}
  if(w.tick>=(t.stripAt||0)){
   if(!t.noStrip)w.note(t.i,'No open ground for the transport aircraft to land near the troops.')
   t.noStrip=true;t.stripAt=w.tick+10
  }
  air.fly(w,t,goal)
  return
 }
 if(types[t.k].air){
  // Pick open ground by the nearest unit, settle there and let the rest
  // walk over. Leave again only when nobody left is able to come.
  if(t.down){
   const coming=list.some(a=>a.move||Math.hypot(a.x-t.x,a.y-t.y)<=4)
   t.alone=coming?0:(t.alone||0)+1
   if(t.alone>=40){t.down=false;t.alone=0;t.spot=null}
   return
  }
  if(!t.spot||w.tick>=t.spot.until){
   const pt=clearing(w,t,near)
   if(!pt)return
   t.spot={...pt,until:w.tick+50}
  }
  if(Math.hypot(t.spot.x-t.x,t.spot.y-t.y)>.3)w.moveTo(t,t.spot,.2)
  else if(open(w,t.x,t.y)){t.down=true;t.alone=0;t.spot=null;t.path=null;t.move=false}
  else t.spot=null
  return
 }
 if(w.gap(t,near)>1.4)w.moveTo(t,near,1.1)
}

// The Unload command. Ground and sea transports open their doors where
// they are. A helicopter settles on open ground first. An airlifter in
// flight finds a strip ahead, lands, unloads and takes off again.
export function disembark(w,t){
 if(!t.passengers?.length)return
 if(air.fixed(t.k)){
  if(t.field){
   if(t.field.phase==='ground'){w.unload(t);t.field.leave=w.tick+10}
   else t.field.why='unload'
   return
  }
  if(t.landed||t.inside){w.unload(t);return}
  const reach=Math.max(6,2*air.radius(t.k)+2)
  const goal={x:t.x+Math.cos(t.angle)*reach,y:t.y+Math.sin(t.angle)*reach}
  const strip=landing(w,t,goal,t.angle)
  if(!strip)return w.note(t.i,'No open ground to land. Fly the transport aircraft over clear land.')
  w.idle(t);w.clearRoute(t);t.job='drop'
  land(w,t,strip,'unload')
  return
 }
 if(types[t.k].air&&open(w,t.x,t.y)){
  w.idle(t);w.clearRoute(t);t.job='drop';t.down=true;t.dropAt=0
  return
 }
 w.unload(t)
}
export function dropStep(w,t){
 // Doors open a moment after the wheels are down.
 if(!t.landed)return
 t.dropAt||=w.tick+5
 if(w.tick<t.dropAt)return
 if(t.passengers.length)w.unload(t)
 finish(w,t)
}

// Runs before the usual unit step. Returns true when it moved the unit.
export function preStep(w,u){
 if(air.fixed(u.k)){
  if(!u.field)return false
  fieldStep(w,u)
  return true
 }
 if(!copter(u))return false
 // A helicopter sinks and climbs steadily, one way at a time. Any other
 // order takes it up again, and it clears the ground before flying off.
 if(!['pickup','drop'].includes(u.job)){u.down=false;u.spot=null}
 const was=u.settled||0
 u.settled=Math.max(0,Math.min(SETTLE,was+(u.down?1:-1)))
 u.landed=u.settled===SETTLE
 return !u.down&&u.settled>SETTLE/2
}

// Open ground: land, inside the map, no building, wall or tree. A planned
// site is still walkable and so is a field, a road or a pipeline.
function open(w,x,y){
 const n=size(w)
 if(x<2||y<2||x>n-2||y>n-2)return false
 const j=tile(w,x,y),b=w.block[j]
 return !!w.land[j]&&(!b||!!w.ids[b]?.plan)
}
// Open ground close to a unit, with room for the rotor if there is any and
// away from other helicopters on their way down.
function clearing(w,t,near){
 let best=null,score=Infinity
 const taken=w.owned.filter(a=>a!==t&&a.hp>0&&copter(a)&&(a.down||a.spot)).map(a=>a.spot||a)
 for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){
  const x=Math.floor(near.x)+dx+.5,y=Math.floor(near.y)+dy+.5
  if(!open(w,x,y)||taken.some(a=>Math.hypot(a.x-x,a.y-y)<2.6))continue
  let tight=0
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])if(!open(w,x+a,y+b))tight++
  const s=Math.hypot(x-near.x,y-near.y)+tight*.8+Math.hypot(x-t.x,y-t.y)*.05
  if(s<score){best={x,y};score=s}
 }
 return best
}
function lane(w,x,y,angle,far){
 const n=size(w),c=Math.cos(angle),s=Math.sin(angle)
 // The final approach starts over the map.
 const ax=x-c*(ROLL+far+2),ay=y-s*(ROLL+far+2)
 if(ax<2||ay<2||ax>n-2||ay>n-2)return false
 // Wide enough for the wings to clear buildings and trees.
 for(let a=-ROLL-1;a<=TAKE+.5;a+=.5)for(const o of [-1.3,-.65,0,.65,1.3])
  if(!open(w,x+c*a-s*o,y+s*a+c*o))return false
 return true
}
// The strip whose stopping point is nearest the goal. Prefer a heading
// close to the one given, so the aircraft needs less of a turn.
export function landing(w,u,goal,prefer=u.angle){
 const far=Math.max(4,2*air.radius(u.k)+3),cx=Math.floor(goal.x),cy=Math.floor(goal.y)
 // Rather not set down on top of troops or vehicles.
 const crowd=w.owned.filter(a=>!a.b&&!a.inside&&a.hp>0&&!types[a.k].air&&Math.abs(a.x-goal.x)<16&&Math.abs(a.y-goal.y)<16)
 const crowded=(x,y,angle)=>{
  const c=Math.cos(angle),s=Math.sin(angle)
  return crowd.some(a=>{
   const dx=a.x-x,dy=a.y-y,along=dx*c+dy*s
   return along>-ROLL-1&&along<TAKE+.5&&Math.abs(-dx*s+dy*c)<1.2
  })
 }
 let best=null,score=Infinity
 for(let r=0;r<=10&&r-1<score;r++)
  for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++){
   if(Math.max(Math.abs(x-cx),Math.abs(y-cy))!==r)continue
   const sx=x+.5,sy=y+.5,base=Math.hypot(sx-goal.x,sy-goal.y)
   if(base>=score)continue
   for(let h=0;h<16;h++){
    const angle=h*Math.PI/8
    let s=base+.8*(1-Math.cos(angle-prefer))
    if(s>=score||!lane(w,sx,sy,angle,far))continue
    if(crowded(sx,sy,angle))s+=4
    if(s>=score)continue
    best={x:sx,y:sy,angle};score=s
   }
  }
 return best
}
function land(w,u,strip,why=null){
 u.field={...strip,phase:'approach',why,since:w.tick,lined:false}
 u.flight='field'
}
function abort(w,u){
 u.field=null;u.flight='airborne'
 if(['pickup','drop'].includes(u.job))w.idle(u)
}
const touchdown=f=>({x:f.x-Math.cos(f.angle)*ROLL,y:f.y-Math.sin(f.angle)*ROLL})
function fieldStep(w,u){
 const f=u.field,c=Math.cos(f.angle),s=Math.sin(f.angle)
 if(f.phase==='approach'){
  // Any other order cancels the landing. Fuel burns as on any flight.
  if(!['pickup','drop'].includes(u.job))return abort(w,u)
  if(--u.fuel<=0){w.note(u.i,label(w.players[u.i].civ,u.k)+' lost. No runway reached before fuel ran out.');u.hp=0;return}
  if(u.fuel<200||w.tick-f.since>900||!lane(w,f.x,f.y,f.angle,0)){
   w.note(u.i,'Transport aircraft landing aborted.')
   return abort(w,u)
  }
  const t=touchdown(f),dx=u.x-t.x,dy=u.y-t.y
  const along=dx*c+dy*s,cross=-dx*s+dy*c
  const r=air.radius(u.k),far=Math.max(4,2*r+3)
  const aligned=Math.cos(u.angle-f.angle)>.3
  const at=a=>({x:t.x+c*a,y:t.y+s*a})
  if(!aligned||along>.3)f.lined=false
  if(!f.lined&&aligned&&(along<=-far+1&&Math.abs(cross)<r+3||along<-r&&Math.abs(cross)<-along*.6))f.lined=true
  if(!f.lined&&along<=-far+1)air.fly(w,u,at(-r))
  else if(!f.lined)air.fly(w,u,at(-far))
  else if(Math.hypot(dx,dy)>.6)air.fly(w,u,at(Math.min(0,along+3)))
  else{
   u.x=t.x;u.y=t.y;u.angle=f.angle;u.landed=true;u.move=true
   f.phase='rollout'
  }
  return
 }
 if(f.phase==='rollout'){
  const left=Math.hypot(f.x-u.x,f.y-u.y),step=Math.min(left,.12+.3*left/ROLL)
  u.x+=c*step;u.y+=s*step;u.walk+=step;u.move=true
  if(left-step<.01){u.x=f.x;u.y=f.y;f.phase='ground';f.at=w.tick}
  return
 }
 if(f.phase==='ground'){
  if(f.why==='unload'){
   if(w.tick-f.at<5)return
   w.unload(u);f.why=null;f.leave=w.tick+10
   if(u.job==='drop')w.idle(u)
   return
  }
  if(u.job==='pickup'){pickupStep(w,u);return}
  if(u.job==='drop')w.idle(u)
  if(f.leave&&w.tick<f.leave)return
  f.phase='takeoff';f.from={x:u.x,y:u.y}
  return
 }
 // Takeoff roll straight ahead, then climb out and resume any orders.
 const done=Math.hypot(u.x-f.from.x,u.y-f.from.y),step=.18+.3*done/TAKE
 u.x+=c*step;u.y+=s*step;u.walk+=step;u.move=true
 if(done+step>=TAKE){u.landed=false;u.flight='airborne';u.field=null}
}
// Visual channel for the client, in the same slot as the runway pose
// (-1..1). 4..5 lowers the aircraft on final to open ground; 2..3 means it
// is on open ground, with 3 - value the takeoff rotation.
export function pose(w,u){
 const f=u.field
 if(!f)return air.runwayPose(w,u)
 if(f.phase==='approach'){
  if(!f.lined)return 0
  const t=touchdown(f)
  return 4+Math.max(0,1-Math.hypot(u.x-t.x,u.y-t.y)/8)
 }
 if(f.phase==='takeoff')return 3-Math.min(1,Math.hypot(u.x-f.from.x,u.y-f.from.y)/(TAKE*.7))
 return 3
}
