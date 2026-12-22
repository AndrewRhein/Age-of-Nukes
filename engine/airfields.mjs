import {types} from './roster.mjs'

// All times in simulation ticks. A berth belongs to an aircraft throughout
// its sortie. Production reserves the same resource as returning aircraft.
export const MAX_FUEL=960
const SERVICE=50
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
function dock(b,far){
 const offset=b.k==='airport'?(far?5:-2.7):b.k==='runway'?(far?1.25:-1.25):0
 return {x:b.x+offset,y:b.y}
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
  if(Math.hypot(a.x-end.x,a.y-end.y)>9)continue
  if(b.final===id)return a
  // Compare at the same tick boundary regardless of unit processing order.
  const fuel=a.fuel+Number(a.fuelTick===w.tick)
  if(fuel<least||fuel===least&&a.id<first.id){first=a;least=fuel}
 }
 return first
}

// Follow a moving point, using the ordinary speed limit even when the
// home base moves, changes or loses another plane. Each berth has a
// different phase. The inner circuit stays close to the runway threshold.
function circuit(w,u,b,waiting){
 let slot=0
 for(const id of b.berths){if(id===u.id)break;slot++}
 const theta=w.tick*(waiting ? .099 : .067)+slot*Math.PI*2/capacity(b.k)
 const r=waiting?4.4:6.6,center=waiting?dock(b,true):b
 const edge=Math.sqrt(w.land.length)-1-r
 const bound=x=>Math.max(1+r,Math.min(edge,x))
 w.moveTo(u,{x:bound(center.x)+r*Math.cos(theta),y:bound(center.y)+r*Math.sin(theta)})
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
 if(!free(w,b)||available(b)<0||arrival(w,b))return null
 const u=w.add(b.i,k,b.x,b.y)
 assign(w,u,b)
 taxi(w,b,u)
 if(b.rally)w.order(u,b.rally.x,b.rally.y,w.ids[b.rally.id],true)
 return u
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
  if(u.inside!==b.id)continue
  if(u.wait>0)u.wait--
  if(u.wait||!free(w,b)||arrival(w,b))continue
  const resume=u.resumeFlight;u.resumeFlight=null
  w.idle(u)
  taxi(w,b,u)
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
  const speed=.22+.27*Math.min(1,Math.abs(u.x-dock(b,false).x)/7)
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
  if(w.tick<(u.searchAt||0))return u.job==='fuel'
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
 const reserve=Math.ceil(10*range/types[u.k].speed)+30+capacity(b.k)*27
 if(u.job!=='fuel'&&(u.bombs===0||u.fuel<=reserve))recall(w,u)
 if(u.job!=='fuel')return false
 // Recall may choose a nearer field. Never use the old strip or bearing.
 if(u.home!==b.id)return true
 if(range<=9){
  if(!free(w,b)||arrival(w,b)!==u){
   u.flight='holding'
   circuit(w,u,b,true)
   return true
  }
  b.final=u.id
 }
 u.flight='approach'
 if(range>.18)w.moveTo(u,approach)
 else{
  b.final=0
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
 if(u.flight==='takeoff')return -Math.max(0,1-distance/(b.k==='airport'?2.4:1))
 if(!free(w,b)||u.flight==='holding'||b.final&&b.final!==u.id)return 0
 return Math.max(0,1-distance/8)
}
export function report(w,u){
 if(fixed(u.k))return {phase:u.flight||'airborne',bombs:u.bombs??0}
 const planes=Array.from(u.berths||[]).map(id=>w.ids[id]).filter(Boolean)
 return {limit:capacity(u.k),reserved:pending(u),strip:w.ids[u.strip]?.flight||(u.final?'final':'clear'),
  planes:planes.map(v=>[v.k,v.flight||'airborne',v.wait||0,v.fuel])}
}
