// The French network. A unit that fights tells the others where; idle units
// nearby join in, past their own sight. Crews also see shells coming.
import {types} from './roster.mjs'
import {trait} from './doctrine.mjs'
import {clearStep} from './traffic.mjs'

export const REACH=22
const NEAR=15,FRESH=20
export function report(w,p,u,t){
 const e=p.net.get(t.id)
 if(e){e.x=u.x;e.y=u.y;e.t=w.tick}else p.net.set(t.id,{x:u.x,y:u.y,t:w.tick})
}
export function called(w,p,u){
 let best=null,score=NEAR*NEAR
 for(const [id,e] of p.net){
  const t=w.ids[id]
  if(!t||t.hp<=0||w.tick-e.t>FRESH){p.net.delete(id);continue}
  const d=(e.x-u.x)**2+(e.y-u.y)**2
  if(d<score&&w.can(u,t)&&w.gap(u,t)<=REACH){score=d;best=t}
 }
 return best
}
// Look at each round once, when it is fired.
export function warn(w){
 w.evaders??=w.players.some(p=>trait(p,'dodge'))
 if(!w.evaders)return
 for(const s of w.shells){
  if(s.seen)continue
  s.seen=true
  const radius=(s.splash||types[s.k].splash||1)+.35
  for(const u of w.nearby(s,radius)){
   if(u.b||u.hp<=0||u.inside||!trait(w.players[u.i],'dodge'))continue
   const d=types[u.k]
   if(d.air||d.sea||u.stance==='stand'||w.allied(s.i,u.i)&&s.i!==u.i)continue
   const dx=u.x-s.x,dy=u.y-s.y,r=Math.hypot(dx,dy)
   if(r>=radius)continue
   const a=r>.2?Math.atan2(dy,dx):u.id*2.4
   u.dodge={x:Math.cos(a),y:Math.sin(a),until:s.due}
  }
 }
}
// One quick step out of the blast. The crew carries on with its orders after.
export function dodge(w,u,d){
 if(w.tick>=u.dodge.until){u.dodge=null;return false}
 const n=Math.sqrt(w.land.length),step=d.speed/10*1.25
 // A tank or truck can't sidestep: it lurches forward or backs up along its hull.
 const hull=u.ext&&!d.sea
 const ahead=Math.cos(u.angle)*u.dodge.x+Math.sin(u.angle)*u.dodge.y>=0?1:-1
 const ways=hull?[[Math.cos(u.angle)*ahead,Math.sin(u.angle)*ahead],[-Math.cos(u.angle)*ahead,-Math.sin(u.angle)*ahead]]
  :[0,.7,-.7,1.4,-1.4].map(t=>[u.dodge.x*Math.cos(t)-u.dodge.y*Math.sin(t),u.dodge.x*Math.sin(t)+u.dodge.y*Math.cos(t)])
 for(const [ex,ey] of ways){
  const x=Math.round((u.x+ex*step)*10000)/10000,y=Math.round((u.y+ey*step)*10000)/10000
  if(x<1||y<1||x>=n-1||y>=n-1||!w.walkable(u,Math.floor(x)+Math.floor(y)*n)||!clearStep(w,u,x,y,n))continue
  u.x=x;u.y=y;u.walk+=step;u.move=true;u.path=null
  return true
 }
 return false
}
