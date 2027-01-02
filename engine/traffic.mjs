// The simulation processes movers in ID order. Buckets hold references so
// later movers see the positions already claimed by earlier ones.
import {spec} from './doctrine.mjs'
import {types} from './roster.mjs'
import {felled} from './gathering.mjs'
// Ground vehicles collide as a disc about as wide as the drawn hull (model
// footprint), stretched along the heading by hullLength, so tanks no
// longer drive through each other's hulls. The disc stays a little under
// the full width so columns still squeeze through one-tile gates. Ships
// and soft-skinned units keep their old discs.
const HULLS={humvee:.56,lav:.5,apc:.56,bradley:.58,lightTank:.58,tank:.62,heavyTank:.62,destroyer:.6,
 arty:.6,mlrs:.52,aa:.5,sam:.5,radar:.5,recovery:.56}
export function hullRadius(k){
 const d=types[k]
 return HULLS[k]??(d.armor||d.sea?.55:.25)
}
// A hull is longer than it is wide. Along its own heading a vehicle
// reaches this much past its disc, so columns keep nose-to-tail gaps.
export function hullLength(k){return HULLS[k]?.44:0}
// Vehicles turn their hull at a limited rate instead of snapping to each
// sidestep; a short nudge or a small back-up leaves the hull as it is.
// Ships come about slowly, the big ones slowest of all.
const helm=k=>types[k].large||k==='cargo'?.07:types[k].sub?.075:.13
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function face(u,dx,dy){
 // A ship is steered by its course (see sail). A long pass around another
 // hull swings the bow gradually; a nudge or a single sidestep does not.
 if(types[u.k].sea){
  if(u.course!=null&&Math.hypot(dx,dy)>.004)u.lay=(u.lay||0)*.94+wrap(Math.atan2(dy,dx)-u.course)*.06
  return
 }
 if(!u.ext){u.angle=Math.atan2(dy,dx);return}
 const len=Math.hypot(dx,dy)
 if(len<.012)return
 const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-u.angle),Math.cos(Math.atan2(dy,dx)-u.angle))
 if(Math.abs(delta)>2.5&&len<.12)return
 u.angle+=Math.max(-.32,Math.min(.32,delta))
}
export function reach(u,dx,dy,len){
 if(!u.ext)return u.radius
 len??=Math.hypot(dx,dy)
 if(len<1e-6)return u.radius
 return u.radius+u.ext*Math.abs(dx*Math.cos(u.angle)+dy*Math.sin(u.angle))/len
}
// A ship steers for the farthest point of its course it has open water to,
// instead of tacking along the grid from cell to cell. Returns how much of
// its speed it keeps: it slows down until the bow points where it is going.
export function sail(w,u,n){
 const path=u.path
 if(path.length>1&&!(w.tick+u.id&3)){
  const beam=types[u.k].large||u.k==='cargo'?1:.6
  const open=(x,y)=>w.walkable(u,Math.floor(x)+n*Math.floor(y))
  // Alongside a quay there is no clear beam. Follow the course cell by cell.
  for(let i=Math.max(0,path.length-14);i<path.length-1;i++){
   const dx=path[i]%n+.5-u.x,dy=(path[i]/n|0)+.5-u.y,len=Math.hypot(dx,dy)
   const sx=-dy/len*beam,sy=dx/len*beam,steps=Math.ceil(len*2)
   let clear=true
   for(let s=1;s<=steps&&clear;s++){
    const x=u.x+dx*s/steps,y=u.y+dy*s/steps
    clear=open(x,y)&&open(x+sx,y+sy)&&open(x-sx,y-sy)
   }
   if(clear){path.length=i+1;break}
  }
 }
 const j=path.at(-1),x=j%n+.5-u.x,y=(j/n|0)+.5-u.y
 if(Math.hypot(x,y)<.3)return 1
 u.course=Math.atan2(y,x)
 const off=wrap(u.course+(u.lay||0)-u.angle),rate=helm(u.k)
 u.angle+=Math.max(-rate,Math.min(rate,off*.22))
 return Math.max(.05,Math.cos(off))
}
// Ships are heavy. Whatever the helm, the traffic or a new order asks for,
// a hull gathers way, turns and comes to rest over several steps, so it never
// twitches sideways, stops dead or starts with a jolt.
export function carryWay(w,u,x,y,angle,n){
 const jump=Math.hypot(u.x-x,u.y-y)
 if(u.hp<=0||u.inside||jump>.8){u.vx1=u.vy1=u.turning=0;return}
 let vx=u.vx1||0,vy=u.vy1||0
 const top=types[u.k].speed/10,ax=u.x-x-vx,ay=u.y-y-vy,a=Math.hypot(ax,ay),most=top*(u.move?.07:.14)
 const k=a>most?most/a:1
 vx+=ax*k;vy+=ay*k
 const momentum=Math.hypot(vx,vy)
 if(momentum<.004)vx=vy=0
 const wx=u.x-x,wy=u.y-y,at=v=>Math.round(v*10000)/10000
 u.x=x;u.y=y
 const span=Math.max(momentum,jump)
 const near=w.traffic&&span>=.0001?neighbors(w,u,span+u.radius+u.ext+.0001):[]
 // Where the way it carries would run aground, slide along the shore, and
 // failing that follow the helm at a crawl. Coasting cannot push past a
 // ship deliberately holding position, even after an order to stop.
 let free=false
 for(const [ex,ey] of [[vx,vy],[vx,0],[0,vy],[wx*.35,wy*.35],[wx,wy]]){
  const nextX=at(x+ex),nextY=at(y+ey)
  if(nextX===x&&nextY===y||!clearStep(w,u,nextX,nextY,n)||!coastClear(u,near,nextX-x,nextY-y))continue
  u.x=nextX;u.y=nextY;vx=ex;vy=ey;free=true
  break
 }
 if(!free)vx=vy=0
 else if(!u.move){u.move=true;u.walk+=Math.hypot(vx,vy)}
 u.vx1=vx;u.vy1=vy
 const turn=u.turning||0,want=wrap(u.angle-angle),step=.012
 u.turning=turn+Math.max(-step,Math.min(step,want-turn))
 if(Math.abs(u.turning)<.0005&&Math.abs(want)<.0005)u.turning=0
 u.angle=angle+u.turning
}
// Both grids use a STRIDE-cell row stride, wide enough for the Huge map. Reuse populated arrays without
// retaining old occupants or scanning every cell visited since match start.
export function resetBuckets(index){
 for(let i=0;i<index.used.length;i++)index.used[i].length=0
 index.used.length=0
 return index.cells
}
// Include a margin for neighbors on the 448-tile battlefield.
export const STRIDE=228
export function bucketIndex(){
 return {cells:new Array(STRIDE*STRIDE),used:[]}
}
export function indexTraffic(world,n){
 const closed=new Set()
 let queues=null
 const index=world.traffic??=bucketIndex()
 const buckets=resetBuckets(index)
 const solid=t=>{
  const o=world.ids[world.block[t]]
  return o&&!o.plan&&!felled(o)
 }
 for(const a of world.army){
  if(a.hp<=0||a.inside)continue
  const type=types[a.k]
  if(type.air||type.buoy)continue
  // Last tick's movement, for traffic that has to look ahead.
  const x=a.x,y=a.y
  a.vx=x-(a.px??x);a.vy=y-(a.py??y);a.px=x;a.py=y
  const key=Math.floor(x/2.5)+STRIDE*Math.floor(y/2.5)
  const group=buckets[key]??=[]
  if(!group.length)index.used.push(group)
  group.push(a)
  // A unit parked on a choke point controls the whole tile. Waiting
  // movers never reserve it. A new order releases the block immediately.
  if(!type.sea&&a.job==='idle'&&!a.move&&!a.escort&&!a.patrol&&!a.route.length){
   const j=Math.floor(x)+n*Math.floor(y)
   const braced=a.braced||a.stance==='stand'
   const pinched=braced&&
    ((solid(j-1)&&solid(j+1))||(solid(j-n)&&solid(j+n)))
   if(pinched||solid(j)&&world.ids[world.block[j]]?.k==='gate'||world.ids[world.fields[j]]?.k==='bridge')closed.add(j)
  }
  const l=a.lane
  if(l){
   queues??=new Map()
   const k=l.dir
   if(!queues.has(k))queues.set(k,[])
   const d=(a.x-l.x)*l.fx+(a.y-l.y)*l.fy
   const lateral=(a.y-l.y)*l.fx-(a.x-l.x)*l.fy
   l.distance=-d+Math.abs(lateral-.43)
   if(d<-.55)queues.get(k).push(a)
   else {l.rank=0;l.wait=false}
  }
 }
 const last=world.closed
 let changed=(last?.size||0)!==closed.size
 if(!changed)for(const j of closed)if(!last.has(j)){changed=true;break}
 if(changed){
  world.layoutChanged()
  world.roadVersion++
 }
 world.closed=closed
 // Alternate six-second batches when both approaches have traffic.
 // Units already in the throat finish before staging for another turn.
 if(queues)for(const [dir,q] of queues){
  const gate=world.ids[world.block[Math.abs(dir)]]
  if(gate?.k!=='gate')continue
  const other=queues.get(-dir)
  if(q.length&&(!gate.flow||!other?.length||gate.flow!==dir&&world.tick>=gate.turnAt)){
   if(gate.flow!==dir){gate.flow=dir;gate.turnAt=world.tick+60}
  }
  q.sort((a,b)=>a.lane.distance-b.lane.distance||a.id-b.id)
  for(let i=0;i<q.length;i++){
   q[i].lane.rank=i
   q[i].lane.wait=gate.flow!==dir
  }
 }
}

// Keep the same grid and gate rules for sidesteps and cached paths as A*.
// In particular a wall erected after the route was planned can close a
// diagonal without occupying the next cell itself.
export function clearStep(w,u,x,y,n){
 const a=Math.floor(u.x),b=Math.floor(u.y),c=Math.floor(x),d=Math.floor(y)
 if(c<0||c>=n||d<0||d>=n)return false
 if(a===c&&b===d)return true
 return w.walkable(u,c+n*d)&&(a===c||b===d||
  w.walkable(u,a+n*d)&&w.walkable(u,c+n*b))
}

// A unit on a move tries small turns first so it eases around a neighbour
// instead of swerving. Work crews keep the coarser set that lets a crowd
// of builders sort itself out. Either way a unit keeps to the side it chose
// last time to avoid zig-zags.
const fine=[0, .36,-.36, .72,-.72, 1.06,-1.06, 1.34,-1.34, 1.72,-1.72],coarse=[0, .72,-.72, 1.34,-1.34, 1.72,-1.72]
const unit=t=>[Math.cos(t),Math.sin(t)],swap=list=>list.map((t,i)=>i?list[i%2?i+1:i-1]:0)
// At an occupied wall try the whole chosen side (including a short
// backstep around a corner) before reversing and getting stuck in a loop.
const flank=[.72,1.34,1.72,2.2]
const spread=[0,...flank,...flank.map(t=>-t)]
const turns={
 spread:[spread.map(unit),spread.map(t=>unit(-t))],
 fine:[fine.map(unit),swap(fine).map(unit)],coarse:[coarse.map(unit),swap(coarse).map(unit)]
}
// A turn changes heading, never step length. A body farther than the
// step plus both radii on either axis cannot intercept any candidate.
// Detours still inspect the whole two-tile neighborhood for safe landings.
function neighbors(w,u,span,cap=2.4,limits){
 const near=w.lane??=[]
 near.length=0
 const key=Math.floor(u.x/2.5)+STRIDE*Math.floor(u.y/2.5)
 for(let i=-STRIDE;i<=STRIDE;i+=STRIDE)for(let j=-1;j<=1;j++){
  const group=w.traffic.cells[key+i+j]
  if(!group)continue
  for(const b of group){
   if(b===u||b.hp<=0||b.inside)continue
   const max=span+b.radius+(b.ext||0),limit=Math.min(cap,max)
   const x=u.x-b.x
   if(Math.abs(x)>limit)continue
   const y=u.y-b.y
   if(Math.abs(y)>limit)continue
   // Only steering has a radial bound. Keep the full square for detours
   // stalls and trade, and never use the axis cap as a radius on long steps.
   if(limits){
    if(x*x+y*y>max*max)continue
    limits[near.length]=0
   }
   near.push(b)
  }
 }
 return near
}
export const nearTraffic=(w,u,span)=>w.traffic?neighbors(w,u,span,span):[]

function coastClear(u,near,dx,dy){
 const length=dx*dx+dy*dy
 for(const b of near){
  if(b.job!=='idle'||!b.braced&&b.stance!=='stand')continue
  const x=b.x-u.x,y=b.y-u.y,dot=x*dx+y*dy
  if(dot<=0)continue
  const t=Math.min(1,dot/length)
  const r=reach(b,-x,-y)+reach(u,x,y)
  if((x-dx*t)**2+(y-dy*t)**2<r*r)return false
 }
 return true
}

// Friendly foot troops turn a shoulder while passing. A held line,
// workers, hostile troops and vehicle hulls retain their full protection.
function inTransit(u){
 return u.dest&&(u.job==='move'||u.job==='advance')&&
  ((u.dest.x-u.x)**2+(u.dest.y-u.y)**2>1.25**2||u.rankStep)
}
export function passing(a,b){
 // Leave room for mixed columns to fan out behind their vehicles.
 if(!a.sq&&!b.sq&&a.march&&a.march===b.march)return false
 // Keep a squad moving through narrow lanes even if other squads are
 // in its assault order. Do not grant passage between separate squads.
 const sameApproach=!!(a.march?.ranked||a.march?.site)&&a.march===b.march&&a.sq===b.sq
 return a.i===b.i&&types[a.k].category==='Infantry'&&types[b.k].category==='Infantry'&&
  !(a.job==='idle'&&(a.braced||a.stance==='stand'))&&!(b.job==='idle'&&(b.braced||b.stance==='stand'))&&
  (inTransit(a)||inTransit(b)||sameApproach)
}

export function steer(w,u,dx,dy,n,sidestep=false,catching=false){
 w.blocker=null
 if(!w.traffic)return 0
 const length=dx*dx+dy*dy
 const limits=w.traffic.limits??=[]
 const near=neighbors(w,u,Math.sqrt(length)+u.radius+(u.ext||0)+.00001,2.4,limits)
 if(!near.length)return 0
 // Keep a solid core during a temporary squeeze past a blocked rank.
 const tight=u.segment&&!u.march||w.block[Math.floor(u.x)+n*Math.floor(u.y)]
 const clearance=u.lane ? .72 : u.bypass>w.tick ? .68 : tight ? .72 : .9
 // Test the swept segment, not just the endpoints. Let units already
 // touching move apart. Opposing traffic tries its own right side first.
 // Split a file of attackers deterministically until each has picked a side.
 const angles=sidestep?turns.spread:(u.job==='move'||u.job==='advance'?turns.fine:turns.coarse)
 const left=u.leanAt>=w.tick-6?u.lean===-1:sidestep&&u.id%2===1
 const order=angles[left?1:0]
 // A candidate turn changes the swept segment but neither hull. Reuse
 // squared clearances only within this call, even for two steps in one tick.
 outer:for(let i=0;i<order.length;i++){
  const [c,s]=order[i],vx=c*dx-s*dy,vy=c*dy+s*dx
  if(i&&!clearStep(w,u,Math.round((u.x+vx)*10000)/10000,Math.round((u.y+vy)*10000)/10000,n))continue
  for(let j=0;j<near.length;j++){
   const b=near[j],x=b.x-u.x,y=b.y-u.y,dot=x*vx+y*vy
   if(dot<=0)continue
   let limit=limits[j]
   if(!limit){
    const gap=b.ext||u.ext?Math.hypot(x,y):0
    // On the final approach the march has ended. A rear rifleman can
    // still need a fraction of a tile to fire. Let him step past a
    // squadmate attacking the same building, retaining normal separation
    // once they stop. Never grant this to parked units or other squads.
    const closing=u.sq&&u.sq===b.sq&&u.i===b.i&&!u.march&&u.job==='attack'&&
     b.job==='attack'&&u.target===b.target&&w.ids[u.target]?.b
    // A trailing file can squeeze a little closer to friendly marching
    // infantry. Keep the normal swept test and separation after the step.
    let space=b.job==='idle'&&(b.braced||b.stance==='stand')?1:clearance
    if(closing)space=.48
    // Ordinary workers sharing a construction approach can pass one
    // another with a smaller, still-solid core. Clearances are otherwise
    // unchanged, including stationary non-builders and different owners.
    else if(u.k==='worker'&&b.k==='worker'&&u.i===b.i&&u.job==='build'&&b.job==='build')space=.48
    else if(passing(u,b))space=catching&&inTransit(b)&&!b.foe&&!b.braced ? .40 : .48
    const r=(reach(b,-x,-y,gap)+reach(u,x,y,gap))*space
    limits[j]=limit=r*r
   }
   const t=Math.min(1,dot/length)
   if((x-vx*t)**2+(y-vy*t)**2<limit){
    if(!i){
     w.blocker=b
     // A player-directed large ground vehicle may wait one tick for a
     // parked friendly rank to yield instead of taking a large detour.
     if(u.job==='move'&&easeSquad(w,u,b,dx,dy,n))return -1
    }
    continue outer
   }
  }
  if(!i)return 0
  u.shiftX=vx;u.shiftY=vy
  u.lean=Math.sign(dx*vy-dy*vx);u.leanAt=w.tick
  return 1
 }
 return -1
}

// If an idle unit is parked on a path point, continuous steering can
// keep aiming back at that same point. Commit to an adjacent cell long
// enough to pass it. Search at most eight candidates in the local lane.
export function detour(w,u,goal,n){
 const x=Math.floor(u.x),y=Math.floor(u.y)
 const near=neighbors(w,u,2)
 let best=Infinity,via=0
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  if(!i&&!j)continue
  const index=x+i+n*(y+j)
  if(index===u.path.at(-1))continue
  const a=x+i+.5,b=y+j+.5
  if(!clearStep(w,u,a,b,n))continue
  let score=(a-goal.x)**2+(b-goal.y)**2
  for(const v of near){
   const r=u.radius+v.radius
   if((a-v.x)**2+(b-v.y)**2<r*r){score=Infinity;break}
  }
  if(score<best){best=score;via=index}
 }
 if(!via)return
 u.path=[via]
 u.segment=true
}

// Keep the two streams through a narrow gate on their own right. Only
// replace the short, straight approach. The normal path still chooses
// which gate, and regular steering checks every step for collisions.
export function gateStep(w,u,goal,n,speed){
 let lane=u.lane
 if(lane&&(lane.goal!==goal||lane.version!==w.layout||lane.expires<w.tick)){
  u.lane=null;u.path=null
  return true
 }
 if(!lane){
  for(let i=u.path.length-1;i>=Math.max(0,u.path.length-9);i--){
   const j=u.path[i],b=w.ids[w.block[j]]
   if(b?.k!=='gate'||b.span||b.build||!w.allied(b.i,u.i)||b.locked)continue
   const step=w.block[j-n]&&w.block[j+n]?1:w.block[j-1]&&w.block[j+1]?n:0
   if(!step)return false
   const sign=Math.sign((step===1?b.x-u.x:b.y-u.y))
   const fx=step===1?sign:0,fy=step===n?sign:0
   if((goal.x-b.x)*fx+(goal.y-b.y)*fy<3)return false
   const depth=(b.x-u.x)*fx+(b.y-u.y)*fy
   if(depth>7||Math.abs((u.y-b.y)*fx-(u.x-b.x)*fy)>6)return false
   for(let k=-Math.ceil(depth);k<=3;k++)if(!w.walkable(u,j+k*step*sign))return false
   lane=u.lane={x:b.x,y:b.y,fx,fy,version:w.layout,goal,dir:j*sign,rank:0,expires:w.tick+900}
   return true
  }
 }
 if(!lane)return false
 const {x,y,fx,fy}=lane
 const along=(u.x-x)*fx+(u.y-y)*fy,side=(u.y-y)*fx-(u.x-x)*fy
 if(along>=2.6){
  u.lane=null;u.path=null
  return true
 }
 let ahead,across
 if(lane.wait){
  ahead=-1.95-(lane.rank%7)*1.18
  across=Math.min(9,1.75+Math.floor(lane.rank/7)*1.14)
 }else if(lane.rank){
  const rank=lane.rank
  ahead=-.4-Math.min(6,rank)*.98
  across=.43
  if(rank>6){
   ahead=-5.7-((rank-7)%5)*1.15
   across=Math.min(9,1.7+Math.floor((rank-7)/5)*1.15)
  }
  if(side<-.5&&along< -2)across=Math.min(1.5,across)
 }else if(along<-.5&&Math.abs(side-.43)>.035){
  ahead=Math.max(along,Math.min(-.87,along+.6));across=.43
 }else if(along<.65){
  ahead=.95;across=.43
 }else{
  ahead=3.3;across=.62
 }
 const dx=(ahead-along)*fx-(across-side)*fy,dy=(ahead-along)*fy+(across-side)*fx
 if(Math.abs(dx)+Math.abs(dy)<.035)return true
 const normal=speed
 if(types[u.k].fellsTrees)speed=w.forestPace(u,speed,dx,dy)
 const factor=Math.min(1,speed/Math.max(.0001,Math.hypot(dx,dy)))
 let vx=dx*factor,vy=dy*factor
 const round=a=>Math.round(a*10000)/10000
 if(!clearStep(w,u,round(u.x+vx),round(u.y+vy),n)){
  u.lane=null;u.path=null;return true
 }
 const shift=steer(w,u,vx,vy,n)
 if(shift<0&&along>-.85&&along<.85&&side<.44){
  const correction=Math.min(.445-side,speed)
  vx=-fy*correction;vy=fx*correction
  if(!clearStep(w,u,round(u.x+vx),round(u.y+vy),n)||steer(w,u,vx,vy,n)!==0)return true
 }else if(shift<0)return true
 if(shift>0){vx=u.shiftX;vy=u.shiftY}
 // The checked sidestep/correction may now cross a trunk rather than the
 // original gate approach. Do not shorten a step that is already slow.
 if(types[u.k].fellsTrees&&speed===normal){
  const length=Math.hypot(vx,vy)
  if(length){
   const scale=w.forestPace(u,length,vx,vy)/length
   vx*=scale;vy*=scale
  }
 }
 face(u,vx,vy);u.move=true;u.walk+=Math.hypot(vx,vy)
 u.x=round(u.x+vx);u.y=round(u.y+vy)
 return true
}

// A stalled work crew can afford another route search. Penalize nearby
// occupied centers and the corners between them. Keep topology unchanged
// so a sealed passage stays sealed and a moving queue can clear naturally.
export function crewTraffic(w,u,n){
 const busy=new Set(),key=Math.floor(u.x/2.5)+STRIDE*Math.floor(u.y/2.5)
 for(let row=-5;row<=5;row++)for(let col=-5;col<=5;col++){
  const group=w.traffic.cells[key+row*STRIDE+col]
  if(!group)continue
  for(const a of group){
   if(a===u||a.move||a.hp<=0||a.inside)continue
   const r=Math.max(.74,u.radius+a.radius+.15)
   // If a large hull shares our grid square, first back out on the
   // near side. The opposite neighbor would require crossing its center.
   const dx=a.x-u.x,dy=a.y-u.y
   if(dx*dx+dy*dy<r*r){
    const cx=Math.floor(u.x),cy=Math.floor(u.y)
    for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){
     if((x+.5-u.x)*dx+(y+.5-u.y)*dy>0)busy.add(x+y*n)
    }
   }
   for(let y=Math.ceil(a.y-r-.5);y<=a.y+r-.5;y++)
    for(let x=Math.ceil(a.x-r-.5);x<=a.x+r-.5;x++)
     if((x+.5-a.x)**2+(y+.5-a.y)**2<=r*r)busy.add(x+y*n)
  }
 }
 return busy
}

// Flood outward from the sides of a producer or transport, never through
// its corners. Only consider local exits, even if a distant gate exists.
// The caller keeps its usual spacing and deep-water checks for final slots.
export function exits(w,source,k,n,depth,near){
 const sea=!!types[k].sea,unit={k,i:source.i}
 const cells=[],seen=new Set(),sealed=new Set()
 for(const a of near){
  if(a===source||!!types[a.k].sea!==sea||types[a.k].buoy)continue
  if(a.i!==source.i||a.braced||a.stance==='stand')
   sealed.add(Math.floor(a.x)+Math.floor(a.y)*n)
 }
 function visit(x,y){
  if(x<1||x>=n-1||y<1||y>=n-1)return
  const j=x+y*n
  if(seen.has(j)||sealed.has(j)||!w.walkable(unit,j))return
  seen.add(j);cells.push(j)
 }
 const width=source.b?source.span||source.size:1,height=source.b?source.size:1
 const x0=Math.floor(source.x-width/2+.5),y0=Math.floor(source.y-height/2+.5)
 // Exclude the footprint even for a vehicle standing on passable ground.
 for(let y=y0;y<y0+height;y++)for(let x=x0;x<x0+width;x++)sealed.add(x+y*n)
 for(let x=x0;x<x0+width;x++){visit(x,y0+height);visit(x,y0-1)}
 for(let y=y0;y<y0+height;y++){visit(x0+width,y);visit(x0-1,y)}
 let head=0
 for(let r=1;r<depth&&head<cells.length;r++){
  const end=cells.length
  while(head<end){
   const j=cells[head++],x=j%n,y=Math.floor(j/n)
   visit(x+1,y);visit(x-1,y);visit(x,y+1);visit(x,y-1)
  }
 }
 return {cells,seen}
}

// A group order moves as one body: everyone walks at the pace of its
// slowest member, members that fell behind catch up at full speed, and
// members well ahead ease off until the rest close up. A unit stuck far
// behind (blocked, fighting, queued at a chokepoint) holds no one back.
export function convoy(units,w){
 if(units.length<2)return null
 return {members:units,speed:units.reduce((m,u)=>Math.min(m,spec(w?.players[u.i],u.k).speed),Infinity),tick:-1,lag:0,count:0}
}
export function pace(w,u,speed){
 const c=u.convoy
 if(!c||u.job!=='move'&&u.job!=='advance'||!u.dest)return speed
 if(c.tick!==w.tick){
  c.tick=w.tick;c.lag=0;c.count=0
  for(const m of c.members){
   if(m.convoy!==c||m.hp<=0||m.inside||m.job!=='move'&&m.job!=='advance')continue
   c.count++
   c.lag=Math.max(c.lag,Math.hypot(m.dest.x-m.x,m.dest.y-m.y))
  }
 }
 if(c.count<2)return speed
 const ahead=c.lag-Math.hypot(u.dest.x-u.x,u.dest.y-u.y)
 if(ahead<=1)return speed
 // Wait only for a group that is still together; a long queue at a
 // chokepoint should keep flowing out of the far side.
 return Math.min(speed,c.speed*(ahead<3||ahead>8||c.count>60?1:.55))
}

// A friendly unit standing idle in the way steps aside, like a crowd
// letting someone through. Units told to Stop, Stand ground or work keep
// their place. Each unit is asked at most once a second.
// A large game vehicle can ease a stationary friendly squad file aside
// without replacing its explicit order or settled formation slot. The
// existing rank recovery brings it back once the lane is clear.
function easeSquad(w,u,b,dx,dy,n){
 if(!['lightTank','tank','heavyTank','superTank'].includes(u.k)||!b.sq||!b.halt||b.foe||
  b.job!=='idle'||b.move||b.route.length||b.escort||b.patrol||b.inside||b.hp<=0||
  b.i!==u.i||types[b.k].category!=='Infantry'||b.shovedAt===w.tick)return false
 const len=Math.hypot(dx,dy)
 if(len<1e-6)return false
 const sx=-dy/len,sy=dx/len
 const lateral=(b.x-u.x)*sx+(b.y-u.y)*sy,side=lateral>=0?1:-1
 const h=b.halt,limit=b.braced?1.05:2.4,round=v=>Math.round(v*10000)/10000
 // Do not touch the steering call's reused neighbor buffer.
 const key=Math.floor(b.x/2.5)+STRIDE*Math.floor(b.y/2.5),near=[]
 for(let i=-STRIDE;i<=STRIDE;i+=STRIDE)for(let j=-1;j<=1;j++){
  for(const v of w.traffic.cells[key+i+j]||[]){
   if(v!==b&&v.hp>0&&!v.inside&&Math.abs(v.x-b.x)<2.4&&Math.abs(v.y-b.y)<2.4)near.push(v)
  }
 }
 for(const sign of [side,-side]){
  const x=round(b.x+sign*sx*.21),y=round(b.y+sign*sy*.21)
  if(Math.hypot(x-h.x,y-h.y)>limit||!clearStep(w,b,x,y,n))continue
  // Keep other actors and fixed terrain solid; never displace a chain.
  if(near.some(v=>v!==u&&((v.x-x)**2+(v.y-y)**2)<(v.radius+b.radius+(v.ext||0))**2*.72**2))continue
  b.x=x;b.y=y;b.shovedAt=w.tick;b.walk+=.21
  // Resume the existing slot rather than creating a move order. Keep the
  // rank facing and its identity, including across saved games.
  h.done=false;h.reached=false;h.until=w.tick+38;h.yieldUntil=w.tick+10
  delete h.wait
  return true
 }
 return false
}

export function makeWay(w,u,dx,dy,n){
 const b=w.blocker
 if(b&&easeSquad(w,u,b,dx,dy,n))return true
 if(!b||b.sq&&b.halt&&['lightTank','tank','heavyTank','superTank'].includes(u.k)||b.i!==u.i||b.job!=='idle'||b.b||b.braced||b.stance==='stand'||b.move||b.route.length||b.escort||b.patrol)return false
 if(types[b.k].air||types[b.k].buoy||!!types[b.k].sea!==!!types[u.k].sea||b.shovedAt>w.tick-10)return false
 const len=Math.hypot(dx,dy)
 if(len<1e-6)return false
 const fx=dx/len,fy=dy/len,rx=b.x-u.x,ry=b.y-u.y
 const lateral=rx*-fy+ry*fx,need=u.radius+b.radius+(u.ext?.25:.15)
 const first=lateral>=0?1:lateral<0?-1:(b.id%2?1:-1)
 b.shovedAt=w.tick
 for(const side of [first,-first])for(const forward of [0,.6,-.4]){
  const shift=side*need-lateral
  const x=Math.round((b.x-fy*shift+fx*forward)*10000)/10000,y=Math.round((b.y+fx*shift+fy*forward)*10000)/10000
  if(x<1||y<1||x>n-1||y>n-1||!clearStep(w,b,x,y,n))continue
  w.order(b,x,y,null,false)
  b.shoved=true
  return true
 }
 return false
}

// Every 2.5 seconds a unit on a move checks its progress. When it has not
// got anywhere, the nearest idle friend between it and its goal is asked
// to step aside; every 10 seconds it plans a route around occupied ground
// instead. After 40 seconds without progress, with no moving queue around
// it, the unit gives up and stops where it is instead of pushing into a
// parked crowd forever.
export function stalled(w,u,n){
 if(u.stallAt&&w.tick<u.stallAt)return false
 const still=u.stallAt&&Math.hypot(u.x-u.stallX,u.y-u.stallY)<.5
 u.stallAt=w.tick+25;u.stallX=u.x;u.stallY=u.y
 if(!still||!w.traffic){u.stalls=0;return false}
 // Waiting in a moving queue is not a stall.
 const near=neighbors(w,u,1.6)
 if(near.some(b=>b.move&&b.i===u.i))return false
 if(++u.stalls>=16)return 'stop'
 if(u.stalls%4===0)return 'reroute'
 const dx=u.dest.x-u.x,dy=u.dest.y-u.y,len=Math.hypot(dx,dy)
 if(len<.5)return false
 let best=Infinity
 w.blocker=null
 for(const b of near){
  const ahead=((b.x-u.x)*dx+(b.y-u.y)*dy)/len
  if(ahead<=0)continue
  const d=(b.x-u.x)**2+(b.y-u.y)**2
  if(d<best){best=d;w.blocker=b}
 }
 makeWay(w,u,dx/len*.2,dy/len*.2,n)
 return false
}
