// Rifle ranks share a translation while the entire block has open ground.
// Keep the ordinary pathfinder in charge of gates, bends and blocked slots.
import {types} from './roster.mjs'
import {gateDoor} from './barriers.mjs'
import {slots,fit} from './formations.mjs'
import {clearStep,steer,face,crewTraffic,nearTraffic} from './traffic.mjs'

export const SPACING=.76
const round=x=>Math.round(x*10000)/10000

// A destination can put one file on the opposite side of a long wall.
// Move the whole block to nearby clear ground, keeping the requested
// facing and spacing. Markers and queued turns use this same center.
// Only public cliffs and the player's own structures can affect previews.
export function fitSquad(w,plan,n){
 const seat=plan[0].unit.i
 const tile=(x,y)=>Math.floor(x)+n*Math.floor(y)
 const {x,y}=plan.center
 // Leave bridge and shoreline orders to the normal approach logic.
 if(!w.land[tile(x,y)]||plan.some(s=>!w.land[tile(s.x,s.y)]))return
 const clear=(x,y)=>{
  if(x<1||y<1||x>n-1||y>n-1)return false
  const j=tile(x,y),id=w.block[j]
  if(!w.land[j]||id===-1)return false
  // Ignore live traffic, foreign structures and resource depletion.
  const b=w.ids[id]
  return !b||b.i!==seat||b.plan||b.k==='gate'&&!b.build&&!b.locked&&gateDoor(b,j,n)
 }
 const fits=(dx,dy)=>clear(x+dx,y+dy)&&plan.every(s=>clear(s.x+dx,s.y+dy))
 if(fits(0,0))return
 // Stay on the clicked side when the center itself is open. For a
 // blocked center, prefer the near side on ties. Give up in tight spaces.
 const open=clear(x,y),co=Math.cos(plan.heading),si=Math.sin(plan.heading)
 let best=Infinity,forward=Infinity,shift
 for(let dx=-2.5;dx<=2.5;dx+=.5)for(let dy=-2.5;dy<=2.5;dy+=.5){
  const d=dx*dx+dy*dy
  const along=dx*co+dy*si
  if(d>2.5**2||d>best||d===best&&along>=forward||!fits(dx,dy))continue
  if(open&&(!clear(x+dx/3,y+dy/3)||!clear(x+2*dx/3,y+2*dy/3)))continue
  best=d;forward=along;shift={dx,dy}
 }
 if(!shift)return
 for(const s of plan){s.x+=shift.dx;s.y+=shift.dy}
 plan.center={x:x+shift.dx,y:y+shift.dy}
}

// Test the cells under the straight leg, including both sides of corners.
// Cache the hint for a short distance. Every actual step is still checked.
function openLane(w,u,n){
 const old=u.laneCheck
 if(old&&old.goal===u.dest&&old.layout===w.layout&&old.until>w.tick)return old.open
 const open=clearLane(w,u,n,u.dest.x-u.x,u.dest.y-u.y)
 u.laneCheck={goal:u.dest,layout:w.layout,until:w.tick+8+u.id%5,open}
 return open
}
function clearLane(w,u,n,dx,dy){
 if(u.x+dx<0||u.y+dy<0||u.x+dx>=n||u.y+dy>=n)return false
 const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))
 let last=Math.floor(u.x)+n*Math.floor(u.y)
 const free=j=>!w.block[j]&&w.walkable(u,j)
 for(let i=1;i<=steps;i++){
  const j=Math.floor(u.x+dx*i/steps)+n*Math.floor(u.y+dy*i/steps)
  const diff=j-last
  if(!free(j)||Math.abs(diff)>1&&Math.abs(diff)!==n&&(!free(last+Math.sign(diff)*n)||!free(j-Math.sign(diff)*n))){
   return false
  }
  last=j
 }
 return true
}

// Use the same downhill trail as marchPath until the click is in sight.
// If the next leg cannot fit all the files, release them to single-file
// routing through the obstruction and form back up on the far side.
function bend(w,m,n){
 const u=m[0],field=u.march?.land
 if(!field?.cost||field.version!==w.layout)return
 const cell=Math.floor(u.x)+n*Math.floor(u.y)
 const region=w.regions?.[u.i]?.labels[cell]
 const guide=field.centers[region]?.trails?.[u.sq]
 const j=guide?.steps[field.cost[cell]-6]
 if(j==null)return
 const x=j%n+.5-u.x,y=Math.floor(j/n)+.5-u.y
 if(!m.every(a=>clearLane(w,a,n,x,y)))return
 return {x,y}
}

// A line of parked vehicles can be wider than local sidesteps. Use one
// traffic-aware route for the block after two seconds of little progress.
function aroundTraffic(w,m,n){
 const order=m[0].march
 let x=0,y=0
 for(const a of m){x+=a.x;y+=a.y}
 x/=m.length;y/=m.length
 const last=order.progress
 if(!last||w.tick>=last.until||last.layout!==w.layout){
  const check=order.progress={x,y,until:w.tick+20,layout:w.layout}
  if(!last||last.layout!==w.layout||!w.traffic||Math.hypot(x-last.x,y-last.y)>1)return
  const distance=a=>(a.x-x)**2+(a.y-y)**2
  const u=m.reduce((a,b)=>distance(a)<=distance(b)?a:b)
  if(!nearTraffic(w,u,2.4).some(v=>v.ext&&!v.move))return
  // Sample only the next stretch of the open lane. Route a copy so
  // a failed probe cannot change the soldier's real path fallback.
  const dx=u.dest.x-u.x,dy=u.dest.y-u.y
  const scale=Math.min(1,12/Math.hypot(dx,dy))
  const goal={x:u.x+dx*scale,y:u.y+dy*scale}
  const probe={x:u.x,y:u.y,k:u.k,i:u.i}
  const path=w.route(probe,goal,.72,false,crewTraffic(w,u,n))
  // Find the bend farthest off our line, then leave room for the
  // outer files before turning back toward the contact.
  const angle=Math.atan2(order.y-y,order.x-x),sx=-Math.sin(angle),sy=Math.cos(angle)
  let side=0
  for(let i=path.length-1;i>=Math.max(0,path.length-12);i--){
   const j=path[i],offset=(j%n+.5-x)*sx+(Math.floor(j/n)+.5-y)*sy
   if(Math.abs(offset)>Math.abs(side))side=offset
  }
  if(Math.abs(side)<1)return
  side+=Math.sign(side)*2
  if(!m.every(a=>clearLane(w,a,n,sx*side,sy*side)))return
  check.via={x:x+sx*side,y:y+sy*side}
  check.until=w.tick+60
 }
 const via=order.progress.via
 if(!via)return
 const dx=via.x-x,dy=via.y-y
 if(Math.hypot(dx,dy)<.6){order.progress=null;return}
 return {x:dx,y:dy}
}

// Take a formed squad around a single parked vehicle before the outside
// file splits. Only consider our own hulls on ordinary ground moves.
// The two short legs are steering hints. Keep clearStep and steer on
// every real step, including when traffic changes during the turn.
function skirtHull(w,m,n,dx,dy,error){
 const first=m[0],c=first.convoy
 if(!c||m.length<3||m.length!==c.members.length)return
 if(!c.skirt&&(w.tick+first.sq)%4)return
 if(error>.18||!m.every(u=>u.convoy===c&&!u.foe))return
 let x=0,y=0
 for(const u of m){x+=u.x;y+=u.y}
 x/=m.length;y/=m.length
 const parked=b=>b&&b.i===first.i&&b.ext&&!types[b.k].sea&&b.hp>0&&!b.inside&&!b.move&&b.job==='idle'
 if(!c.skirt){
  const d=Math.hypot(dx,dy)
  if(d<10)return
  const fx=dx/d,fy=dy/d
  // Scan ahead once per block every four ticks. Leave
  // congested lanes and vehicles on the destination to normal steering.
  const ahead={x:x+5*fx,y:y+5*fy}
  let hull
  for(const b of nearTraffic(w,ahead,2.45))if(parked(b)){
   if(hull)return
   hull=b
  }
  if(!hull)return
  const along=(hull.x-x)*fx+(hull.y-y)*fy
  if(along<4||d-along<5)return
  const side=(hull.y-y)*fx-(hull.x-x)*fy
  let width=0,depth=0
  for(const u of m){
   width=Math.max(width,Math.abs((u.y-y)*fx-(u.x-x)*fy))
   depth=Math.max(depth,Math.abs((u.x-x)*fx+(u.y-y)*fy))
  }
  // Offset the center by the entire outer file plus the turning hull.
  // Stay on that side until the last rank has passed.
  const clearance=width+first.radius+hull.radius+hull.ext+.1
  if(Math.abs(side)>=clearance)return
  // A second parked vehicle can block the approach or the exit.
  // Use local steering for clusters, even when the first hull is clear.
  for(const t of [along-3.5,along+3.5]){
   if(nearTraffic(w,{x:x+t*fx,y:y+t*fy},2.45).some(parked))return
  }
  const lateral=side>=0?-clearance:clearance
  const point=t=>({x:hull.x+fx*t-fy*lateral,y:hull.y+fy*t+fx*lateral})
  const enter=point(-depth-.85),exit=point(depth+.85)
  for(const u of m){
   if(!clearLane(w,u,n,enter.x-x,enter.y-y))return
   const probe={k:u.k,i:u.i,x:u.x+enter.x-x,y:u.y+enter.y-y}
   if(!clearLane(w,probe,n,exit.x-enter.x,exit.y-enter.y))return
   probe.x=u.x+exit.x-x;probe.y=u.y+exit.y-y
   if(!clearLane(w,probe,n,u.dest.x-probe.x,u.dest.y-probe.y))return
  }
  c.skirt={id:hull.id,x:hull.x,y:hull.y,layout:w.layout,until:w.tick+55,next:w.tick,enter,exit}
 }
 const s=c.skirt,b=w.ids[s.id]
 if(s.next!==w.tick||w.tick>=s.until||w.layout!==s.layout||!parked(b)||b.x!==s.x||b.y!==s.y){
  c.skirt=null
  return
 }
 s.next++
 if(s.enter&&Math.hypot(s.enter.x-x,s.enter.y-y)<.22)s.enter=null
 const goal=s.enter||s.exit
 if(Math.hypot(goal.x-x,goal.y-y)<.22){c.skirt=null;return}
 return {x:goal.x-x,y:goal.y-y}
}

// On a clear march, use the displacement shared by the formed majority.
// An outlier can pull the mean far enough back to reverse the front rank.
// Keep mixed convoys, turns without a majority and assaults on normal pace.
function formedBody(m){
 const c=m[0].convoy
 if(m.length<3||!c||!m.every(u=>u.convoy===c&&!u.foe))return
 let live=0
 for(const u of c.members){
  if(u.sq!==m[0].sq||u.k!==m[0].k)return
  if(u.hp>0&&!u.inside&&u.convoy===c)live++
 }
 const median=values=>values.sort((a,b)=>a-b)[m.length>>1]
 const x=median(m.map(u=>u.dest.x-u.x)),y=median(m.map(u=>u.dest.y-u.y))
 let formed=0
 for(const u of m)if((u.dest.x-u.x-x)**2+(u.dest.y-u.y-y)**2<=.12**2)formed++
 if(formed>live/2)return {x,y}
}

export function prepareRanks(w,n){
 const groups=new Map()
 for(const u of w.army){
  if(!u.sq)continue
  u.rankStep=null
  if(u.hp<=0||u.inside||!u.dest||u.lane||u.approach||u.stalls)continue
  // A single squad has a compact block centered on the target. Mixed
  // orders fan out into separate blocks and need their wider approaches.
  const closing=u.job==='attack'&&u.march?.ranked
  if(!closing&&((u.job!=='move'&&u.job!=='advance')||u.facing==null))continue
  let m=groups.get(u.sq)
  if(!m)groups.set(u.sq,m=[])
  m.push(u)
 }
 for(const m of groups.values()){
  if(!m.every(u=>u.march===m[0].march&&u.facing===m[0].facing))continue
  const direct=m.every(u=>openLane(w,u,n))
  let leg
  if(!direct)leg=bend(w,m,n)
  else if(m[0].march?.ranked)leg=aroundTraffic(w,m,n)
  if(!direct&&!leg)continue
  // Average remaining displacement is the distance from the current
  // center to its goal. Subtract it to get each man's own slot error.
  let x=0,y=0
  for(const u of m){x+=u.dest.x-u.x;y+=u.dest.y-u.y}
  x/=m.length;y/=m.length
  let error=0
  for(const u of m)error=Math.max(error,Math.hypot(u.dest.x-u.x-x,u.dest.y-u.y-y))
  if(!leg&&direct)leg=skirtHull(w,m,n,x,y,error)
  const body=!leg&&(error>.005||m[0].convoy?.members.length>m.length)&&formedBody(m)
  if(body){x=body.x;y=body.y;error=0}
  const tx=leg?.x??x,ty=leg?.y??y
  const step={x,y,tx,ty,formed:!!body,d:Math.hypot(tx,ty),pace:Math.max(.48,1-error*.65)}
  for(const u of m)u.rankStep=step
 }
}

function walk(w,u,n,dx,dy,speed,catching=false){
 const length=Math.hypot(dx,dy)
 if(length<.0001)return true
 const share=Math.min(1,speed/length)
 let vx=dx*share,vy=dy*share
 if(!clearStep(w,u,round(u.x+vx),round(u.y+vy),n))return false
 const side=steer(w,u,vx,vy,n,false,catching)
 if(side<0)return false
 if(side){vx=u.shiftX;vy=u.shiftY}
 u.x=round(u.x+vx);u.y=round(u.y+vy)
 face(u,vx,vy)
 u.walk+=Math.hypot(vx,vy);u.move=true
 return true
}

export function marchRank(w,u,n,speed){
 const step=u.rankStep
 const dx=u.dest.x-u.x,dy=u.dest.y-u.y
 // Only distance behind the moving slot earns extra pace. Taper the
 // boost as the file rejoins and never translate the formation faster.
 const advance=Math.min(step.d,speed*step.pace)
 const k=step.d>speed?advance/step.d:1
 const correction=step.d>speed?.48:1
 const vx=step.tx*k+(dx-step.x)*correction,vy=step.ty*k+(dy-step.y)*correction
 let lag=0
 if(step.formed&&step.d>speed){
  lag=((dx-step.x)*step.tx+(dy-step.y)*step.ty)/step.d
  if(lag>0)speed*=1+Math.min(.18,lag*.75)
 }
 if(!walk(w,u,n,vx,vy,speed,lag>.5)){
  u.laneCheck=null
  return false
 }
 u.path=null
 return true
}

// An idle file may have to wait for a temporary obstruction. Remember
// only external occupants along the short correction, not squadmates:
// retry when the obstacle actually clears instead of shuffling forever.
function haltObstruction(u,h,b){
 if(!b||b.hp<=0||b.inside||b===u||b.sq===u.sq&&b.i===u.i)return false
 const dx=h.x-u.x,dy=h.y-u.y,ax=b.x-u.x,ay=b.y-u.y
 const t=Math.max(0,Math.min(1,(ax*dx+ay*dy)/Math.max(.0001,dx*dx+dy*dy)))
 const r=u.radius+b.radius+(b.ext||0)+.12
 return (ax-t*dx)**2+(ay-t*dy)**2<r*r
}
function haltGround(w,u,h,n){
 const dx=h.x-u.x,dy=h.y-u.y,scale=Math.min(1,.21/Math.max(.0001,Math.hypot(dx,dy)))
 return w.walkable(u,Math.floor(h.x)+n*Math.floor(h.y))&&clearStep(w,u,u.x+dx*scale,u.y+dy*scale,n)
}
function waitHalt(w,u,h,n,len){
 const max=u.braced?1.1:2.5
 if(len<.08||len>max){h.done=true;h.reached=len<.08;return}
 const ids=nearTraffic(w,u,Math.min(4,len+2)).filter(b=>haltObstruction(u,h,b)).map(b=>b.id)
 const wall=!haltGround(w,u,h,n)
 if(!ids.length&&!wall){h.done=true;h.reached=false;return}
 h.wait={ids,layout:wall?w.layout:null,check:w.tick+10}
}
function resumeHalt(w,u,h,n,len){
 if(h.done)return false
 if(!h.wait){waitHalt(w,u,h,n,len);return false}
 if(w.tick<h.wait.check)return false
 h.wait.check=w.tick+10
 if(h.wait.ids.some(id=>haltObstruction(u,h,w.ids[id])))return false
 if(h.wait.layout!==null&&h.wait.layout===w.layout)return false
 if(!haltGround(w,u,h,n))return false
 delete h.wait
 h.cleared=true
 h.until=w.tick+28
 return true
}

// Dress around one fixed halt point. Never translate the center every
// tick, restart an order, or chase a still-blocked slot indefinitely.
export function dressRanks(w,m,x,y,n){
 if(m.some(u=>u.job!=='idle'||u.foe||u.escort||u.patrol||u.route.length))return
 if(m.some(u=>u.halt?.count!==m.length)){
  const facing=m[0].rankFacing??Math.atan2(m.reduce((s,u)=>s+Math.sin(u.angle),0),m.reduce((s,u)=>s+Math.cos(u.angle),0))
  const plan=slots(m,{x,y},'squad',SPACING,u=>u,facing)
  fit(plan,x,y,n)
  for(const s of plan){
   s.unit.halt={x:s.x,y:s.y,facing,count:m.length,until:w.tick+28}
  }
 }
 // After external traffic clears, let the last file settle once the
 // other ranks have stopped moving. A single final pass cannot jitter.
 if(m.some(u=>u.halt.cleared)&&m.every(u=>u.halt.done)&&!m.some(u=>u.halt.finalPass)){
  for(const u of m){
   const h=u.halt;h.finalPass=true
   const len=Math.hypot(u.x-h.x,u.y-h.y)
   if(len>.015&&len<=(u.braced?1.1:2.5)){h.done=false;h.reached=false;h.until=w.tick+28}
  }
 }
 for(const u of m){
  const h=u.halt
  if(h.yieldUntil>w.tick)continue
  if(h.done&&!h.reached)continue
  const dx=h.x-u.x,dy=h.y-u.y
  if(h.done&&dx*dx+dy*dy<=.20**2)continue // common settled case
  const len=Math.hypot(dx,dy)
  if(h.done){
   // Normal passing traffic can deflect a previously settled file.
   // Ignore tiny flex; a substantial new displacement earns one
   // bounded return to that same slot, never a different center.
   if(len>(u.braced?1.1:2.5))continue
   h.done=false;h.reached=false;h.until=w.tick+28
  }
  if(h.until<w.tick&&!resumeHalt(w,u,h,n,len))continue
  if(len<.015){u.turnTo=h.facing;h.until=0;h.done=true;h.reached=true;continue}
  if(len>(u.braced?1.1:2.5)||!walk(w,u,n,dx,dy,.21))h.until=0
 }
}
