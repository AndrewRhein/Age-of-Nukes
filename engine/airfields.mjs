import {types} from './roster.mjs'

// All times in simulation ticks. A berth belongs to an aircraft throughout
// its sortie. Production reserves the same resource as returning aircraft.
export const MAX_FUEL=960
const SERVICE=50
// Aircraft this close to the threshold join the landing queue. The outer
// holding rings sit east of the threshold, so keep this generous.
const HOLD=18
export const fixed=k=>types[k]?.air&&types[k].facility==='airport'
export const capacity=k=>({airport:6,carrier:3,runway:1})[k]||0
const ready=b=>b&&b.hp>0&&!b.build&&capacity(b.k)
const pending=b=>b.q.reduce((n,q)=>n+Number(!!fixed(q.k)),0)
export function available(b){
 return capacity(b.k)-(b.berths?.size||0)-pending(b)
}
function assign(w,u,b){
 if(u.home!==b.id)w.ids[u.home]?.berths?.delete(u.id)
 u.home=b.id
 ;(b.berths??=new Set()).add(u.id)
}
function free(w,b){
 return !(w.ids[b.strip]?.hp>0)
}
// b.stretch lengthens the strip for tools/airfield_paths.mjs only. Matches
// never set it, so every placed airfield keeps the 11 by 3 runway.
function dock(b,far){
 const offset=b.k==='airport'?(far?5:-2.7):b.k==='runway'?(far?1.25:-1.25):0
 return {x:b.x+offset*(b.stretch||1),y:b.y}
}
// Very small lists (at most six). Keep an arrival committed once it
// starts final so that a newly recalled aircraft cannot steal its strip.
function arrival(w,b){
 if(!b.berths)return null
 const end=dock(b,true)
 let first=null,least=Infinity
 for(const id of b.berths){
  const a=w.ids[id]
  if(!a||a.hp<=0||a.landed||a.inside||a.job!=='fuel'||a.home!==b.id)continue
  if(Math.hypot(a.x-end.x,a.y-end.y)>HOLD)continue
  if(b.final===id)return a
  // Compare at the same tick boundary regardless of unit processing order.
  const fuel=a.fuel+Number(a.fuelTick===w.tick)
  if(fuel<least||fuel===least&&a.id<first.id){first=a;least=fuel}
 }
 return first
}

// Fixed wings never stop or pivot. Each type has a sustained turn rate
// and only throttles back to 72% of cruise in its tightest turn, so a
// heavy aircraft swings wide and a fighter turns inside it.
const AGILITY={fighter:.24,jet:.22,cas:.2,bomber:.12,airlift:.11,awacs:.1}
const MIN_THROTTLE=.72
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const cruise=k=>types[k].speed/10
export const turnRate=k=>AGILITY[k]||.2
// Tightest turning radius in tiles.
export const radius=k=>cruise(k)*MIN_THROTTLE/turnRate(k)

// Fly one tick along the nose. A waypoint inside the turning circle cannot
// be reached by turning harder, so hold the heading until it falls outside
// the circle and then come around. Without a waypoint, fly a wide loiter
// orbit, or continue straight after a bomb release or an attack pass.
export function fly(w,u,target,straight=false){
 const full=cruise(u.k),rate=turnRate(u.k)
 let turn=rate*.75,step=full*.8
 if(straight||u.k==='bomber'&&u.fired&&w.tick-u.fired<7&&u.job!=='fuel'){
  turn=0;step=full
 }else if(target){
  const dx=target.x-u.x,dy=target.y-u.y
  const error=wrap(Math.atan2(dy,dx)-u.angle)
  const side=error<0?-1:1,r=radius(u.k)
  const cx=u.x-side*r*Math.sin(u.angle),cy=u.y+side*r*Math.cos(u.angle)
  const clear=Math.hypot(target.x-cx,target.y-cy)
  // Once committed to extending, open the gap well past the circle so
  // the turn back ends pointing at the waypoint instead of orbiting it.
  if(Math.abs(error)>.05&&clear<r*(u.wide?1.5:.98)){u.wide=true;turn=0;step=full}
  else{
   u.wide=false
   turn=Math.max(-rate,Math.min(rate,error))
   step=Math.abs(turn)>=rate*.999?full*MIN_THROTTLE:full
  }
 }
 // Start turning away from the map boundary just in time to run parallel
 // to it. A shallow approach still reaches waypoints near the edge.
 const edge=Math.sqrt(w.land.length),r=radius(u.k)
 const cos=Math.cos(u.angle),sin=Math.sin(u.angle)
 for(const [margin,out] of [[u.x,-cos],[u.y,-sin],[edge-u.x,cos],[edge-u.y,sin]]){
  if(out<=0||margin>r*(1-Math.sqrt(1-Math.min(1,out*out)))+full+.2)continue
  const inward=wrap(Math.atan2(edge/2-u.y,edge/2-u.x)-u.angle)
  turn=Math.max(-rate,Math.min(rate,inward))
  step=full*MIN_THROTTLE
  break
 }
 u.angle=wrap(u.angle+turn)
 const bound=x=>Math.round(Math.max(0,Math.min(edge-.001,x))*10000)/10000
 u.x=bound(u.x+step*Math.cos(u.angle))
 u.y=bound(u.y+step*Math.sin(u.angle))
 u.walk+=step;u.move=true
 return true
}

// Fighters and attack jets make firing passes along the nose. Against a
// ground target they cease fire as they pass over it, extend and turn back
// for another run. Against aircraft they keep pursuing. Bombers line up
// and release only once the target is just ahead of the nose. Returns
// whether the weapon may fire this tick.
export function attackRun(w,u,t,range){
 const dx=t.x-u.x,dy=t.y-u.y,length=Math.hypot(dx,dy)
 const error=wrap(Math.atan2(dy,dx)-u.angle)
 if(u.extend>0){
  u.extend--
  if(!u.move)fly(w,u,null,true)
  return false
 }
 if(!u.move)fly(w,u,t)
 const air=!!(t.k&&types[t.k].air&&!t.landed)
 if(u.k==='bomber'){
  const along=dx*Math.cos(u.angle)+dy*Math.sin(u.angle)
  const cross=Math.abs(-dx*Math.sin(u.angle)+dy*Math.cos(u.angle))
  const half=t.b?(t.span||t.size)/2:0
  return along>=-.3-half&&along<=cruise(u.k)*2.4+half&&cross<=.9+half
 }
 if(!air&&(length<1.5||Math.abs(error)>1.3)){
  u.extend=Math.ceil((2.4+radius(u.k))/cruise(u.k))
  return false
 }
 return length<=range+(t.b?(t.span||t.size)/2:0)&&Math.abs(error)<(air?.5:.32)
}

// Bombs fall for most of a second and hit where the target stood at
// release. Splash, friendly fire and the bonus against buildings are
// resolved with artillery rounds.
export const FALL=8
export function drop(w,u,t,power){
 w.shells.push({x:t.x,y:t.y,from:u.id,i:u.i,k:u.k,power,due:w.tick+FALL})
 w.fx.push({from:u.id,k:u.k,x:u.x,y:u.y,tx:t.x,ty:t.y,t:w.tick,angle:u.angle,seat:u.i,flight:FALL,bomb:true,sky:true})
 u.fired=w.tick
}

// Circle a point by chasing a spot a little ahead on the same circle,
// counterclockwise. Each berth keeps its own ring, standing in for the
// altitude bands real aircraft use, so faster planes lap without merging.
// The inner circuit stays close to the runway threshold.
function circuit(w,u,b,waiting){
 let slot=0
 for(const id of b.berths){if(id===u.id)break;slot++}
 const r=Math.max(waiting?3.6:6.6,radius(u.k)*1.15)+slot*(waiting?.8:1.4)
 const end=dock(b,true),center=waiting?{x:end.x+2*radius(u.k)+2,y:end.y}:b
 const edge=Math.sqrt(w.land.length)-1-r
 const bound=x=>Math.max(1+r,Math.min(edge,x))
 const x=bound(center.x),y=bound(center.y)
 const theta=Math.atan2(u.y-y,u.x-x)+.6
 fly(w,u,{x:x+r*Math.cos(theta),y:y+r*Math.sin(theta)})
}
export function coverBase(w,u){
 const b=w.ids[u.home]
 if(u.stance!=='stand'&&ready(b)&&b.berths?.has(u.id))circuit(w,u,b,false)
}

function taxi(w,b,u){
 u.coverBase=true
 b.strip=u.id
 u.inside=0;u.landed=true;u.flight='takeoff';u.angle=0
 u.fuel=MAX_FUEL
 if(u.k==='bomber')u.bombs=3
 Object.assign(u,dock(b,false))
}
export function commission(w,b,k){
 // The completing queue entry still holds its berth until spawn returns.
 if(!ready(b)||b.k!=='airport'||available(b)<0||b.berths?.size>=capacity(b.k))return null
 const u=w.add(b.i,k,b.x,b.y)
 assign(w,u,b)
 u.inside=b.id;u.landed=true;u.flight='ready'
 if(w.players[b.i].bot)dispatch(w,b,u.id)
 return u
}
export function dispatch(w,b,id){
 if(!ready(b)||b.k!=='airport'||!b.berths?.has(id))return
 const u=w.ids[id]
 if(u?.hp>0&&u.i===b.i&&u.home===b.id&&u.inside===b.id&&fixed(u.k)&&u.flight==='ready')
  u.flight='queued'
}
export function release(w,u){
 const b=w.ids[u.home]
 if(b?.strip===u.id)b.strip=0
 if(b?.final===u.id)b.final=0
 b?.berths?.delete(u.id)
}
export function service(w,b){
 if(!b.berths)return
 for(const id of b.berths){
  const u=w.ids[id]
  if(!u||u.hp<=0){b.berths.delete(id);continue}
  if(u.inside!==b.id||u.flight==='ready')continue
  const firstLaunch=u.flight==='queued'
  if(u.wait>0)u.wait--
  if(u.wait||!free(w,b)||arrival(w,b))continue
  const resume=u.resumeFlight;u.resumeFlight=null
  w.idle(u)
  taxi(w,b,u)
  if(firstLaunch&&b.rally)w.order(u,b.rally.x,b.rally.y,w.ids[b.rally.id],true)
  if(resume){
   const target=w.ids[resume.target]
   if(resume.target&&!target)continue
   w.order(u,resume.x,resume.y,target,resume.attack)
   if(target&&resume.target){u.job='attack';u.target=target.id}
  }
 }
}
function nearest(w,u){
 let best=null,distance=Infinity
 for(const b of w.airfields){
  if(!ready(b)||b.i!==u.i||(!b.berths?.has(u.id)&&available(b)<=0))continue
  const end=dock(b,true),r=Math.hypot(end.x-u.x,end.y-u.y)
  if(r<distance){best=b;distance=r}
 }
 return best
}
export function recall(w,u){
 if(u.job==='fuel')return
 const b=nearest(w,u)
 if(!b)return
 if(['move','advance','attack'].includes(u.job)&&u.dest)
  u.resumeFlight={...u.dest,target:u.target,attack:u.job==='advance'}
 w.idle(u);assign(w,u,b);u.job='fuel';u.flight='approach'
}
export function sortie(w,u){
 let b=w.ids[u.home]
 if(u.landed){
  if(!ready(b)){u.hp=0;return true}
  const out=u.flight==='takeoff'
  const end=dock(b,out)
  u.angle=out?0:Math.PI
  const speed=.22+.27*Math.min(1,Math.abs(u.x-dock(b,false).x)/(7*(b.stretch||1)))
  u.x+=Math.sign(end.x-u.x)*Math.min(speed,Math.abs(end.x-u.x))
  u.y=end.y;u.move=true
  if(Math.abs(end.x-u.x)<.01){
   b.strip=0
   if(out){u.landed=false;u.flight='airborne'}
   else{u.inside=b.id;u.wait=SERVICE;u.flight='servicing';u.move=false}
  }
  return true
 }
 u.fuelTick=w.tick
 if(--u.fuel<=0){
  w.note(u.i,types[u.k].name+' lost. No runway reached before fuel ran out.')
  u.hp=0;return true
 }
 if(!ready(b)){
  if(w.tick<(u.searchAt||0))return u.job==='fuel'||u.bombs===0
  b=nearest(w,u)
  if(!b){
   u.searchAt=w.tick+10
   if(!u.warned){u.warned=true;w.note(u.i,'No open runway. Build an airfield or emergency strip.')}
   return u.job==='fuel'||u.bombs===0
  }
  assign(w,u,b);u.warned=false
 }
 const approach=dock(b,true)
 const range=Math.hypot(approach.x-u.x,approach.y-u.y)
 const reserve=Math.ceil(10*range/types[u.k].speed)+60+capacity(b.k)*45
 if(u.job!=='fuel'&&(u.bombs===0||u.fuel<=reserve))recall(w,u)
 if(u.job!=='fuel')return false
 // Recall may choose a nearer field. Never use the old strip or bearing.
 if(u.home!==b.id)return true
 // The next aircraft may start its approach while the last one rolls out.
 // It goes around if the strip is still busy at touchdown.
 const departing=w.ids[b.strip]?.flight==='takeoff'
 if(range<=HOLD){
  if(departing||arrival(w,b)!==u){
   u.flight='holding'
   circuit(w,u,b,true)
   return true
  }
  b.final=u.id
 }
 u.flight='approach'
 // Fly to a point on the extended centerline far enough out to turn,
 // then chase a spot just ahead on the centerline down to the threshold.
 const r=radius(u.k),far=approach.x+Math.max(4,2*r+3)
 const west=Math.cos(u.angle)<-.3
 if(u.x<approach.x-.3||!west)u.lined=false
 // Join the centerline when east of the threshold and heading west.
 if(!u.lined&&west&&(u.x>=far-1&&Math.abs(u.y-approach.y)<r+3||
  u.x>approach.x+r&&Math.abs(u.y-approach.y)<(u.x-approach.x)*.6))u.lined=true
 // Past the outer point but still heading east: turn back toward the field.
 if(!u.lined&&u.x>=far-1)fly(w,u,{x:approach.x+r,y:approach.y})
 else if(!u.lined)fly(w,u,{x:far,y:approach.y})
 else if(range>.6)fly(w,u,{x:Math.max(approach.x,u.x-3),y:approach.y})
 else if(!free(w,b)){u.lined=false;fly(w,u,null,true)}
 else{
  b.final=0;u.lined=false
  Object.assign(u,approach);u.angle=Math.PI;u.landed=true
  b.strip=u.id;u.flight='landing'
 }
 return true
}
// Visual channel only. Negative values rotate the nose on departure,
// positive values lower the approach altitude. Do not send a base ID or
// modify the simulation's runway occupancy and vulnerability rules.
export function runwayPose(w,u){
 if(u.flight!=='takeoff'&&u.flight!=='approach'&&u.flight!=='holding')return 0
 const b=w.ids[u.home]
 if(!ready(b)||b.k==='carrier')return 0
 const far=dock(b,true),distance=Math.hypot(far.x-u.x,far.y-u.y)
 if(u.flight==='takeoff')return -Math.max(0,1-distance/(b.k==='airport'?2.4*(b.stretch||1):1))
 if(!free(w,b)||u.flight==='holding'||b.final&&b.final!==u.id)return 0
 return Math.max(0,1-distance/8)
}
export function report(w,u){
 if(fixed(u.k))return {phase:u.flight||'airborne',bombs:u.bombs??0}
 const planes=Array.from(u.berths||[]).map(id=>w.ids[id]).filter(Boolean)
 return {limit:capacity(u.k),reserved:pending(u),strip:w.ids[u.strip]?.flight||(u.final?'final':'clear'),
  planes:planes.map(v=>[v.k,v.flight||'airborne',v.wait||0,v.fuel,v.flight==='ready'?v.id:0])}
}
