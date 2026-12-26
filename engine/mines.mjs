// Sea mines. A ship of a nation that lays them drops one where it stands.
// The mine drifts in place until a hostile hull touches it.
import {types,price} from './roster.mjs'
import {spec,offered,minelayers} from './doctrine.mjs'

// A mine sits low in the water. Lookouts see it late, sonar sooner.
const EYES=4,SONAR=7.5
export const LIMIT=60,SPACING=1.6
const ARMED=30,LAYING=12
export const layer=(p,k)=>minelayers.has(k)&&offered(p.civ,'seaMine')
// Only surface ships shoot at mines, and only once they are close.
export function spotted(u,m){
 const d=types[u.k]
 return !!d.sea&&!d.sub&&!d.buoy&&Math.hypot(u.x-m.x,u.y-m.y)<=(d.sonar?SONAR:EYES)
}
// Whether a seat may see this mine at all.
export const known=(w,m,seat)=>w.allied(m.i,seat)||w.active.some(u=>w.allied(u.i,seat)&&u.hp>0&&spotted(u,m))

export function order(w,p,units,x,y,queue){
 const crew=units.filter(u=>layer(p,u.k))
 if(!crew.length)return w.note(p.id,'Choose a patrol boat, corvette, frigate or repair ship to lay mines')
 crew.forEach((u,n)=>{
  // A group lays a short line instead of a heap.
  const at={x:x+(n%2?1:-1)*Math.ceil(n/2)*2,y}
  if(queue&&u.job==='mine'){
   if((u.mines??=[]).length<20)u.mines.push(at)
   return
  }
  w.clearRoute(u);w.idle(u);u.braced=false;u.follow=[]
  u.job='mine';u.dest=at;u.busy=0
 })
}
export function lay(w,u){
 const p=w.players[u.i]
 if(Math.hypot(u.x-u.dest.x,u.y-u.dest.y)>.8&&w.moveTo(u,u.dest,.6))return
 if(++u.busy<LAYING)return
 u.busy=0
 const near=w.owned.some(m=>m.k==='seaMine'&&m.hp>0&&m.i===u.i&&Math.hypot(m.x-u.x,m.y-u.y)<SPACING)
 const count=w.owned.reduce((n,m)=>n+Number(m.k==='seaMine'&&m.i===u.i&&m.hp>0),0)
 let left=true
 if(count>=LIMIT){w.note(u.i,'Limit of '+LIMIT+' sea mines reached');left=false}
 else if(near)w.note(u.i,'Another mine is too close')
 else if(!p.god&&price(p,'seaMine').some((v,r)=>v>p.stock[r])){w.note(u.i,'Insufficient supplies');left=false}
 else if(w.pay(p,'seaMine')){
  const m=w.add(u.i,'seaMine',u.x,u.y)
  m.armed=w.tick+ARMED;m.job='mine-afloat'
 }
 const next=left&&u.mines?.shift()
 if(next){u.dest=next;u.path=null}
 else w.idle(u)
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
  if(v===m||v.hp<=0||v.inside||w.allied(v.i,m.i)||!types[v.k].sea&&!v.b)continue
  const r=Math.max(0,w.gap(m,v)-(v.b?0:v.radius||0))
  if(r>=d.splash)continue
  v.hp-=d.damage*(1-.6*r/d.splash);v.hit=w.tick;v.attacker=m.id
 }
 w.fx.push({k:'bomber',t:w.tick,x:m.x,y:m.y,impact:true})
}
