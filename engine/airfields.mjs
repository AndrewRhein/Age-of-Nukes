import {types} from './roster.mjs'

// All times in simulation ticks. A berth belongs to an aircraft throughout
// its sortie. Production reserves the same resource as returning aircraft.
const MAX_FUEL=480, SERVICE=50
export const fixed=k=>types[k]?.air&&types[k].facility==='airport'
export const capacity=k=>({airport:6,carrier:3,runway:1})[k]||0
const ready=b=>b&&b.hp>0&&!b.build&&capacity(b.k)
const pending=b=>b.q.reduce((n,q)=>n+Number(!!fixed(q.k)),0)
export function available(b){
 return capacity(b.k)-(b.berths?.size||0)-pending(b)
}
function assign(w,u,b){
 w.ids[u.home]?.berths?.delete(u.id)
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
function taxi(w,b,u){
 b.strip=u.id
 u.inside=0;u.landed=true;u.flight='takeoff';u.angle=0
 u.fuel=MAX_FUEL
 if(u.k==='bomber')u.bombs=3
 Object.assign(u,dock(b,false))
}
export function commission(w,b,k){
 if(!free(w,b)||available(b)<0)return null
 const u=w.add(b.i,k,b.x,b.y)
 assign(w,u,b)
 taxi(w,b,u)
 if(b.rally)w.order(u,b.rally.x,b.rally.y,w.ids[b.rally.id],true)
 return u
}
export function release(w,u){
 const b=w.ids[u.home]
 if(b?.strip===u.id)b.strip=0
 b?.berths?.delete(u.id)
}
export function service(w,b){
 if(!b.berths)return
 for(const id of b.berths){
  const u=w.ids[id]
  if(!u||u.hp<=0){b.berths.delete(id);continue}
  if(u.inside!==b.id)continue
  if(u.wait>0)u.wait--
  if(u.wait||!free(w,b))continue
  taxi(w,b,u)
  const resume=u.resumeFlight;u.resumeFlight=null
  w.idle(u)
  if(resume)w.order(u,resume.x,resume.y,w.ids[resume.target],resume.attack)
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
 if(range>.18)w.moveTo(u,approach)
 else if(free(w,b)){
  Object.assign(u,approach);u.angle=Math.PI;u.landed=true
  b.strip=u.id;u.flight='landing'
 }else u.flight='holding'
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
 if(!free(w,b))return 0
 return Math.max(0,1-distance/8)
}
export function report(w,u){
 if(fixed(u.k))return {phase:u.flight||'airborne',bombs:u.bombs??0}
 const planes=Array.from(u.berths||[]).map(id=>w.ids[id]).filter(Boolean)
 return {limit:capacity(u.k),reserved:pending(u),strip:w.ids[u.strip]?.flight||'clear',
  planes:planes.map(v=>[v.k,v.flight||'airborne',v.wait||0,v.fuel])}
}
