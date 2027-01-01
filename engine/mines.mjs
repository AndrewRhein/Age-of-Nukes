import {damage} from './dispatch.mjs'
import {blast,fade} from './knockback.mjs'
// Sea mines. A ship of a nation that lays them drops one where it stands.
// The mine drifts in place until a hostile hull touches it.
import {types,price} from './roster.mjs'
import {spec,offered,minelayers} from './doctrine.mjs'
import {regions} from './regions.mjs'

// A mine sits low in the water. Lookouts see it late, sonar sooner.
const EYES=4,SONAR=7.5
export const LIMIT=60,SPACING=1.6
const ARMED=30,LAYING=12
export const layer=(p,k)=>minelayers.has(k)&&offered(p.civ,'seaMine')
const lookout=u=>{
 const d=types[u.k]
 return d.sea&&!d.sub&&!d.buoy?d.sonar?SONAR:EYES:0
}
// Only surface ships shoot at mines, and only once they are close.
export function spotted(u,m){
 const range=lookout(u)
 return range>0&&Math.hypot(u.x-m.x,u.y-m.y)<=range
}

// Build a fresh, read-only survey for each outgoing view that contains
// enemy mines. Most units are not lookouts. A mine checks only the nine
// nearby buckets, even when the rest of the map holds thousands of units.
export function visibility(w,seat){
 let buckets
 const width=8,stride=Math.ceil(w.n/width)+2
 return mine=>{
  if(w.allied(mine.i,seat))return true
  if(!buckets){
   buckets=new Map()
   for(const u of w.active){
    const range=lookout(u)
    if(!range||u.hp<=0||!w.allied(u.i,seat))continue
    const key=Math.floor(u.x/width)+stride*Math.floor(u.y/width)
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push({x:u.x,y:u.y,range})
   }
  }
  const key=Math.floor(mine.x/width)+stride*Math.floor(mine.y/width)
  for(let dy=-stride;dy<=stride;dy+=stride)for(let dx=-1;dx<=1;dx++){
   const near=buckets.get(key+dx+dy)
   if(!near)continue
   for(const u of near)if(Math.hypot(u.x-mine.x,u.y-mine.y)<=u.range)return true
  }
  return false
 }
}

// Check the ship's connected water component, including occupied tiles.
export function reachable(w,u,at){
 const n=w.n
 const x=Math.floor(at.x),y=Math.floor(at.y)
 if(x<1||x>=n-1||y<1||y>=n-1)return false
 const j=x+y*n
 if(!w.walkable(u,j))return false
 const {labels}=regions(w,u,n,true)
 return labels[j]!==0&&labels[j]===labels[Math.floor(u.x)+Math.floor(u.y)*n]
}

export function order(w,p,units,x,y,queue){
 const crew=units.filter(u=>layer(p,u.k))
 if(!crew.length)return w.note(p.id,'Choose a patrol boat, corvette, frigate or repair ship to lay mines')
 crew.forEach((u,n)=>{
  // A group lays a short line instead of a heap.
  const at={mode:'mine',x:x+(n%2?1:-1)*Math.ceil(n/2)*2,y}
  if(queue&&(u.job!=='idle'||u.route.length)){
   if(u.route.length<20)u.route.push(at)
   return
  }
  if(!reachable(w,u,at)){
   w.note(p.id,'Choose reachable open water to lay a mine')
   return
  }
  w.clearRoute(u)
  begin(w,u,at)
 })
}

export function start(w,u,at){
 if(!reachable(w,u,at)){
  // A queued spot can be blocked after the player chose it.
  w.idle(u)
  w.note(u.i,'Mine position is no longer reachable')
  return
 }
 begin(w,u,at)
}

function begin(w,u,at){
 w.idle(u);u.braced=false;u.follow=[]
 u.job='mine';u.dest=at
 u.mineLayout=w.layout
}

export function lay(w,u){
 const p=w.players[u.i]
 if(u.mineLayout!==w.layout){
  if(!reachable(w,u,u.dest)){
   w.note(u.i,'Mine position is no longer reachable')
   w.idle(u)
   return
  }
  u.mineLayout=w.layout
 }
 if(Math.hypot(u.x-u.dest.x,u.y-u.dest.y)>.8){
  u.busy=0
  if(w.moveTo(u,u.dest,.6))return
  w.note(u.i,'Ship could not reach the mine position')
  w.idle(u)
  return
 }
 if(++u.busy<LAYING)return
 const near=w.owned.some(m=>m.k==='seaMine'&&m.hp>0&&m.i===u.i&&Math.hypot(m.x-u.x,m.y-u.y)<SPACING)
 const count=w.owned.reduce((n,m)=>n+Number(m.k==='seaMine'&&m.i===u.i&&m.hp>0),0)
 if(count>=LIMIT)w.note(u.i,'Limit of '+LIMIT+' sea mines reached')
 else if(near)w.note(u.i,'Another mine is too close')
 else if(w.pay(p,'seaMine')){
  const m=w.add(u.i,'seaMine',u.x,u.y)
  m.armed=w.tick+ARMED;m.job='mine-afloat'
 }
 w.idle(u)
}
export function tick(w,m){
 if(w.tick<m.armed)return
 for(const v of w.nearby(m,4)){
  const d=types[v.k]
  if(v.hp<=0||!d.sea||d.buoy||v.b||v.inside||!w.hostile(m.i,v.i))continue
  // The hull is long: measure to the nearest point of the keel line.
  const reach=v.ext||0,dx=m.x-v.x,dy=m.y-v.y,c=Math.cos(v.angle||0),s=Math.sin(v.angle||0)
  const along=Math.max(-reach,Math.min(reach,dx*c+dy*s))
  if(Math.hypot(dx-along*c,dy-along*s)<v.radius+.55)return burst(w,m)
 }
}
function burst(w,m){
 const d=spec(w.players[m.i],'seaMine')
 m.hp=0
 for(const v of w.nearby(m,d.splash+1)){
  // Men on the shore are knocked down by the burst without being hurt.
  if(!v.b&&v.hp>0&&!v.inside&&!w.allied(v.i,m.i)&&!types[v.k].sea){
   const r=Math.hypot(v.x-m.x,v.y-m.y)
   if(r<d.splash)blast(w,v,m.x,m.y,fade(.7,r,d.splash))
   continue
  }
  if(v===m||v.hp<=0||v.inside||w.allied(v.i,m.i)||!types[v.k].sea&&!v.b)continue
  const r=Math.max(0,w.gap(m,v)-(v.b?0:v.radius||0))
  if(r>=d.splash)continue
  damage(w,v,d.damage*(1-.6*r/d.splash),m.i,m.id)
 }
 w.fx.push({k:'bomber',t:w.tick,x:m.x,y:m.y,impact:true})
}
