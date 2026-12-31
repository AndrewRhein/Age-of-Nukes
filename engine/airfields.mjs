import {types} from './roster.mjs'
import {spec,label} from './doctrine.mjs'

// All times in simulation ticks. A berth belongs to an aircraft throughout
// its sortie. Production reserves the same resource as returning aircraft.
export const MAX_FUEL=960
const SERVICE=50
// Aircraft this close to the threshold join the landing queue. The outer
// holding rings sit out in front of the threshold, so keep this generous.
const HOLD=18
// A one-way plane leaves the field for good: no berth, no fuel, no landing.
export const fixed=k=>types[k]?.air&&types[k].facility==='airport'&&!types[k].oneWay
// One-way planes (the kamikaze jet and the Shahed) have wings too: they
// fly forward and turn, and circle when they have nowhere to go.
export const flies=k=>!!(types[k]?.air&&(types[k].oneWay||types[k].loiter))
// Bombing runs in one sortie.
export const LOAD={bomber:3,heavyBomber:2}
// Bombing runs or single missiles in one sortie.
export const charges=k=>LOAD[k]||types[k]?.ammo||0
export const capacity=k=>({airport:12,carrier:3,runway:1})[k]||0
// Hangar doors take this many ticks to slide fully open or shut. A plane
// only rolls out once they are open.
export const DOOR=6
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
 const offset=(b.k==='airport'?(far?5:-2.7):b.k==='runway'?(far?1.25:-1.25):0)*(b.stretch||1)
 const {c,s}=heading(b)
 return {x:b.x+offset*c,y:b.y+offset*s}
}
// The way a departure rolls, in quarter turns clockwise from east.
function heading(b){
 const t=b.turn||0
 return {c:[1,0,-1,0][t],s:[0,1,0,-1][t],angle:wrap(t*Math.PI/2)}
}
// Where an aircraft is relative to the threshold: along the extended
// centerline (positive is out in front of the runway) and across it.
function onLine(b,u,o){
 const {c,s}=heading(b),dx=u.x-o.x,dy=u.y-o.y
 return {along:dx*c+dy*s,across:dy*c-dx*s,at:a=>({x:o.x+a*c,y:o.y+a*s})}
}
// Very small lists (at most twelve). Keep an arrival committed once it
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
const AGILITY={fighter:.24,jet:.22,cas:.2,bomber:.12,heavyBomber:.13,airlift:.11,awacs:.1,growler:.22,etendard:.21,gunship:.13}
const MIN_THROTTLE=.72
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Speed in tiles per tick. Give the owner for that nation's own figure.
export const cruise=(k,p)=>(p?spec(p,k):types[k]).speed/10
export const turnRate=k=>AGILITY[k]||.2
// Tightest turning radius in tiles.
export const radius=(k,p)=>cruise(k,p)*MIN_THROTTLE/turnRate(k)

// Fly one tick along the nose. A waypoint inside the turning circle cannot
// be reached by turning harder, so hold the heading until it falls outside
// the circle and then come around. Without a waypoint, fly a wide loiter
// orbit, or continue straight after a bomb release or an attack pass.
export function fly(w,u,target,straight=false){
 const p=w.players?.[u.i],full=cruise(u.k,p),rate=turnRate(u.k)
 let turn=rate*.75,step=full*.8
 if(straight||LOAD[u.k]&&u.fired&&w.tick-u.fired<7&&u.job!=='fuel'){
  turn=0;step=full
 }else if(target){
  const dx=target.x-u.x,dy=target.y-u.y
  const error=wrap(Math.atan2(dy,dx)-u.angle)
  const side=error<0?-1:1,r=radius(u.k,p)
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
 const edge=Math.sqrt(w.land.length),r=radius(u.k,p)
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
// The next point ahead on a circle round the target, left side inward.
function ring(u,t,r){
 const a=Math.atan2(u.y-t.y,u.x-t.x)-.7
 return {x:t.x+Math.cos(a)*r,y:t.y+Math.sin(a)*r}
}
export function attackRun(w,u,t,range){
 const dx=t.x-u.x,dy=t.y-u.y,length=Math.hypot(dx,dy)
 const error=wrap(Math.atan2(dy,dx)-u.angle)
 if(u.extend>0){
  u.extend--
  if(!u.move)fly(w,u,null,true)
  return false
 }
 if(!u.move)fly(w,u,types[u.k].orbit?ring(u,t,range*.62):t)
 const air=!!(t.k&&types[t.k].air&&!t.landed)
 // A gunship banks round its target and fires out of its side.
 if(types[u.k].orbit)return length<=range+(t.b?(t.span||t.size)/2:0)
 if(LOAD[u.k]){
  const along=dx*Math.cos(u.angle)+dy*Math.sin(u.angle)
  const cross=Math.abs(-dx*Math.sin(u.angle)+dy*Math.cos(u.angle))
  const half=t.b?(t.span||t.size)/2:0
  return along>=-.3-half&&along<=cruise(u.k,w.players[u.i])*2.4+half&&cross<=.9+half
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
// Each release is a stick: several bombs, one per tick, walking along the
// run line and centred on the aim point. A building takes most of them, a
// single vehicle one or two direct hits plus splash. share is the part of
// the weapon's damage each bomb carries.
export const STICK={bomber:{n:6,share:.27,gap:.55,splash:2},heavyBomber:{n:4,share:.42,gap:.16,splash:1.6},jet:{n:3,share:.5,gap:.5,splash:1.3}}
export const bombs=k=>!!STICK[k]
export function drop(w,u,t,power){
 const s=STICK[u.k]||STICK.bomber,own=spec(w.players[u.i],u.k).splash,wide=own?own/types[u.k].splash:1
 const cos=Math.cos(u.angle),sin=Math.sin(u.angle),lead=s.gap*(s.n-1)/2
 u.stick={x:t.x-cos*lead,y:t.y-sin*lead,dx:cos*s.gap,dy:sin*s.gap,left:s.n,next:w.tick,power:power*s.share,splash:s.splash*wide}
 u.fired=w.tick
 bombStep(w,u)
}
// Release the next bomb of a stick in flight. Call once per tick.
export function bombStep(w,u){
 const s=u.stick
 if(!s||w.tick<s.next)return
 const edge=Math.sqrt(w.land.length)-1,x=Math.max(1,Math.min(edge,s.x)),y=Math.max(1,Math.min(edge,s.y))
 w.shells.push({x,y,from:u.id,i:u.i,k:u.k,power:s.power,splash:s.splash,bomb:true,due:w.tick+FALL,...u.support?.god?{god:true}:{}})
 w.fx.push({from:u.id,k:u.k,x:u.x,y:u.y,tx:x,ty:y,t:w.tick,angle:u.angle,seat:u.i,flight:FALL,bomb:true,sky:true})
 s.x+=s.dx;s.y+=s.dy;s.next=w.tick+1
 if(--s.left<=0)u.stick=null
}

// Circle a point by chasing a spot a little ahead on the same circle,
// counterclockwise. Each berth keeps its own ring, standing in for the
// altitude bands real aircraft use, so faster planes lap without merging.
// The inner circuit stays close to the runway threshold.
function circuit(w,u,b,waiting){
 let slot=0
 for(const id of b.berths){if(id===u.id)break;slot++}
 // Twelve berths share six rings. Air separation spaces the pairs.
 slot%=6
 const r=Math.max(waiting?3.6:6.6,radius(u.k)*1.15)+slot*(waiting?.8:1.4)
 const end=dock(b,true),center=waiting?onLine(b,u,end).at(2*radius(u.k)+2):b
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
 u.inside=0;u.landed=true;u.flight='takeoff';u.angle=heading(b).angle
 u.fuel=MAX_FUEL
 if(charges(u.k))u.bombs=charges(u.k)
 Object.assign(u,dock(b,false))
}
export function commission(w,b,k,readyOnly=false){
 // The completing queue entry still holds its berth until spawn returns.
 if(!ready(b)||(b.k!=='airport'&&!(b.k==='carrier'&&k==='fighter'))||available(b)<0||b.berths?.size>=capacity(b.k))return null
 const u=w.add(b.i,k,b.x,b.y)
 assign(w,u,b)
 u.inside=b.id;u.landed=true;u.flight='ready'
 // Authored openings can keep the ordinary completed berth ready; the
 // default production path still queues its computer player's departure.
 if(w.players[b.i].bot&&!readyOnly)dispatch(w,b,u.id)
 return u
}
export function dispatch(w,b,id){
 if(!ready(b)||!['airport','carrier'].includes(b.k)||!b.berths?.has(id))return
 b.standing=false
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
// The hangar doors open for a plane about to roll out, for an arrival on
// final or rolling in, and stay open while a departure clears the mouth.
function wantDoors(w,b){
 if(b.final)return true
 const a=w.ids[b.strip]
 if(a?.flight==='landing')return true
 if(a?.flight==='takeoff'&&Math.abs(onLine(b,a,dock(b,false)).along)<1.6*(b.stretch||1))return true
 for(const id of b.berths){
  const u=w.ids[id]
  if(u&&u.hp>0&&u.inside===b.id&&(u.flight==='queued'||u.flight==='servicing'&&u.wait<=DOOR+1))return true
 }
 return false
}
// 0 shut to 1 open, for the client's hangar doors.
export const doors=b=>b.k==='airport'?Math.min(1,(b.door||0)/DOOR):0
export function service(w,b){
 if(!b.berths)return
 if(b.k==='airport')b.door=Math.max(0,Math.min(DOOR,(b.door||0)+(wantDoors(w,b)?1:-1)))
 for(const id of b.berths){
  const u=w.ids[id]
  if(!u||u.hp<=0){b.berths.delete(id);continue}
  // Every plane in the hangar is repaired, waiting to fly or not.
  if(b.k==='airport'&&u.inside===b.id&&u.hp<u.max&&!(u.flight==='servicing'&&u.wait>0))u.hp=Math.min(u.max,u.hp+u.max/SERVICE)
  if(u.inside!==b.id||u.flight==='ready')continue
  const firstLaunch=u.flight==='queued'
  if(u.wait>0){
   if(b.k==='airport'&&u.flight==='servicing'&&u.hp<u.max){
    // Service bays replace damaged parts during the normal turnaround.
    // Even a nearly destroyed aircraft is restored before its next taxi.
    u.hp=Math.min(u.max,u.hp+u.max/SERVICE)
   }
   u.wait--
  }
  if(u.wait)continue
  // A field told to stand down parks its serviced planes until the next
  // sortie order.
  if(b.standing&&!firstLaunch){w.clearRoute(u);w.idle(u);u.flight='ready';u.resumeFlight=null;u.fuel=MAX_FUEL;if(charges(u.k))u.bombs=charges(u.k);continue}
  if(!free(w,b)||arrival(w,b))continue
  if(b.k==='airport'&&b.door<DOOR)continue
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
 // A computer wing reassesses targets after servicing, using fresh
 // scouting and supporting forces. Player aircraft keep their orders.
 if(!w.players[u.i].bot&&['move','advance','attack'].includes(u.job)&&u.dest)
  u.resumeFlight={...u.dest,target:u.target,attack:u.job==='advance'}
 w.idle(u);assign(w,u,b);u.job='fuel';u.flight='approach'
}
// Stand down: nothing more leaves this field. Planes waiting in the hangar
// stay put; a plane already rolling or in the air finishes its flight, and
// once it is home and serviced it stays in. A new send lifts this.
export function standDown(w,b){
 b.rally=null;b.standing=true
 for(const id of b.berths||[]){
  const u=w.ids[id]
  if(!u||u.hp<=0||u.i!==b.i)continue
  u.resumeFlight=null
  if(u.inside===b.id&&u.flight==='queued')u.flight='ready'
 }
}
export function sortie(w,u){
 let b=w.ids[u.home]
 if(u.landed){
  if(!ready(b)){u.hp=0;return true}
  const out=u.flight==='takeoff'
  const end=dock(b,out)
  u.angle=wrap(heading(b).angle+(out?0:Math.PI))
  const speed=.22+.27*Math.min(1,Math.abs(onLine(b,u,dock(b,false)).along)/(7*(b.stretch||1)))
  // Roll along the centerline toward this end of the strip.
  const line=onLine(b,u,end),left=line.along-Math.sign(line.along)*Math.min(speed,Math.abs(line.along))
  Object.assign(u,line.at(left));u.move=true
  if(Math.abs(left)<.01){
   b.strip=0
   if(out){u.landed=false;u.flight='airborne'}
   else{u.inside=b.id;u.wait=SERVICE;u.flight='servicing';u.move=false}
  }
  return true
 }
 u.fuelTick=w.tick
 if(--u.fuel<=0){
  w.note(u.i,label(w.players[u.i].civ,u.k)+' lost. No runway reached before fuel ran out.')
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
 const reserve=Math.ceil(10*range/types[u.k].speed)+60+Math.min(6,capacity(b.k))*45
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
 const r=radius(u.k),far=Math.max(4,2*r+3),out=heading(b).angle
 const {along,across,at}=onLine(b,u,approach),inbound=Math.cos(u.angle-out)<-.3
 if(along<-.3||!inbound)u.lined=false
 // Join the centerline when out in front of the threshold and heading in.
 if(!u.lined&&inbound&&(along>=far-1&&Math.abs(across)<r+3||
  along>r&&Math.abs(across)<along*.6))u.lined=true
 // Past the outer point but still heading out: turn back toward the field.
 if(!u.lined&&along>=far-1)fly(w,u,at(r))
 else if(!u.lined)fly(w,u,at(far))
 else if(range>.6)fly(w,u,at(Math.max(0,along-3)))
 else if(!free(w,b)){u.lined=false;fly(w,u,null,true)}
 else{
  b.final=0;u.lined=false
  Object.assign(u,approach);u.angle=wrap(out+Math.PI);u.landed=true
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
  planes:planes.map(v=>[v.k,v.flight||'airborne',v.wait||0,v.fuel,v.flight==='ready'?v.id:0,Math.ceil(v.hp),v.max])}
}

// The airfield's launch buttons, and a plain right-click with the field
// selected, send its own aircraft: those in the hangar take off in turn,
// those returning to refuel go once serviced, and those in the air turn
// for the point straight away. Every plane attack-moves.
const GROUPS={sortie:()=>true,sortieFighters:k=>k==='fighter'||k==='jet',sortieBombers:k=>!!charges(k)||k==='cas'||k==='gunship'}
export const sortieMode=mode=>Object.hasOwn(GROUPS,mode)
function stageDeparture(u,plan){
 u.resumeFlight={...plan}
 if(u.flight==='ready')u.flight='queued'
}
// Assign only this plane. An AI strike should never retask the rest of
// its hangar, including airlift crews or aircraft returning to service.
export function directSortie(w,u,x,y,target){
 if(u.inside){
  stageDeparture(u,{x,y,target:target?.id||0,attack:true})
  return
 }
 w.command(u.i,{kind:'go',ids:[u.id],what:'line',x:x*100,y:y*100,attack:true,target:target?.id})
}
export function scramble(w,b,mode,x,y,target){
 const pick=GROUPS[mode]
 if(!pick||!ready(b)||!b.berths)return 0
 b.standing=false
 const hostile=target&&target.hp>0&&w.hostile(target.i,b.i)?target:null
 const plan={x:hostile?hostile.x:x,y:hostile?hostile.y:y,target:hostile?.id||0,attack:true}
 const flying=[]
 let sent=0
 for(const id of b.berths){
  const u=w.ids[id]
  if(!u||u.hp<=0||u.i!==b.i||u.home!==b.id||!pick(u.k))continue
  sent++
  if(u.inside===b.id||u.job==='fuel'){
   stageDeparture(u,plan)
   continue
  }
  flying.push(u)
 }
 if(flying.length)for(const slot of w.positions(flying,{what:'box'},x,y)){
  const u=slot.unit
  w.clearRoute(u)
  w.order(u,hostile?hostile.x:slot.x,hostile?hostile.y:slot.y,hostile,true)
 }
 return sent
}

// Airborne aircraft own their space the way ground units do: any two whose
// spaces overlap are eased apart every tick, so a wing sent to one point,
// orbiting one field or holding for one runway never stacks up. Values are
// the radius of each type's space in tiles. An aircraft lined up on final
// keeps its line and the other one gives way.
const SPACE={fighter:.65,jet:.65,cas:.7,bomber:1,heavyBomber:1.1,kamikaze:.6,shahed:.5,airlift:1,awacs:1,apache:.6,lift:.7,drone:.4,strikeDrone:.45,growler:.65,etendard:.65,gunship:1.05,seaplane:.95,harrier:.6,harop:.45}
export const space=k=>SPACE[k]??.6
const pinned=(w,u)=>u.flight==='approach'&&(!!u.lined||w.ids[u.home]?.final===u.id)
export function separate(w){
 const list=w.airspace??=[]
 list.length=0
 for(const u of w.army)if(types[u.k].air&&!u.landed&&!u.inside&&u.hp>0)list.push(u)
 if(list.length<2)return
 const size=2.2,grid=w.airGrid??=new Map()
 for(const bucket of grid.values())bucket.length=0
 for(let n=0;n<list.length;n++){
  const u=list[n],key=Math.floor(u.x/size)+Math.floor(u.y/size)*128
  let bucket=grid.get(key)
  if(!bucket)grid.set(key,bucket=[])
  bucket.push(n)
 }
 const edge=Math.sqrt(w.land.length)-.001
 const bound=x=>Math.round(Math.max(0,Math.min(edge,x))*10000)/10000
 for(let n=0;n<list.length;n++){
  const u=list[n],cx=Math.floor(u.x/size),cy=Math.floor(u.y/size)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const bucket=grid.get(cx+dx+(cy+dy)*128)
   if(!bucket)continue
   for(const j of bucket){
    if(j<=n)continue
    const v=list[j],limit=space(u.k)+space(v.k)
    let ox=u.x-v.x,oy=u.y-v.y
    if(Math.abs(ox)>=limit||Math.abs(oy)>=limit)continue
    let gap=Math.hypot(ox,oy)
    if(gap>=limit)continue
    // Exactly stacked: split along a direction fixed by the pair's IDs.
    if(gap<1e-6){const a=(u.id*7+v.id*13)%16*Math.PI/8;ox=Math.cos(a);oy=Math.sin(a);gap=1}
    const pu=pinned(w,u),pv=pinned(w,v)
    if(pu&&pv)continue
    const push=Math.min(.2,(limit-Math.min(gap,limit))*.4)
    const su=pu?0:pv?push:push/2,sv=pv?0:pu?push:push/2
    u.x=bound(u.x+ox/gap*su);u.y=bound(u.y+oy/gap*su)
    v.x=bound(v.x-ox/gap*sv);v.y=bound(v.y-oy/gap*sv)
   }
  }
 }
}
