// The simulation processes movers in ID order. Buckets hold references so
// later movers see the positions already claimed by earlier ones.
import {types} from './roster.mjs'
export function indexTraffic(world){
 const buckets=world.traffic??=new Map()
 for(const group of buckets.values())group.length=0
 for(const a of world.army){
  if(a.hp<=0||a.inside||types[a.k].air)continue
  const key=Math.floor(a.x/2.5)+128*Math.floor(a.y/2.5)
  let group=buckets.get(key)
  if(!group)buckets.set(key,group=[])
  group.push(a)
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

const turns=[0, .72,-.72, 1.34,-1.34, 1.72,-1.72].map(t=>[Math.cos(t),Math.sin(t)])
export function steer(w,u,dx,dy,n){
 if(!w.traffic)return 0
 const near=w.lane??=[]
 near.length=0
 const key=Math.floor(u.x/2.5)+128*Math.floor(u.y/2.5)
 for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++){
  const group=w.traffic.get(key+i+j)
  if(!group)continue
  for(const b of group){
   if(b===u||b.hp<=0||b.inside||Math.abs(u.x-b.x)>2||Math.abs(u.y-b.y)>2)continue
   near.push(b)
  }
 }
 if(!near.length)return 0
 const length=dx*dx+dy*dy
 // Keep a solid core during a temporary squeeze past a blocked rank.
 const tight=u.segment||w.block[Math.floor(u.x)+n*Math.floor(u.y)]
 const clearance=u.bypass>w.tick ? .68 : tight ? .72 : .9
 // Test the swept segment, not just the endpoints. Let units already
 // touching move apart. Opposing traffic tries its own right side first.
 outer:for(let i=0;i<turns.length;i++){
  const [c,s]=turns[i],vx=c*dx-s*dy,vy=c*dy+s*dx
  if(i&&!clearStep(w,u,Math.round((u.x+vx)*10000)/10000,Math.round((u.y+vy)*10000)/10000,n))continue
  for(const b of near){
   const x=b.x-u.x,y=b.y-u.y,dot=x*vx+y*vy
   if(dot<=0)continue
   const t=Math.min(1,dot/length),r=(b.radius+u.radius)*clearance
   if((x-vx*t)**2+(y-vy*t)**2<r*r)continue outer
  }
  if(!i)return 0
  u.shiftX=vx;u.shiftY=vy
  return 1
 }
 return -1
}

// If an idle unit is parked on a path point, continuous steering can
// keep aiming back at that same point. Commit to an adjacent cell long
// enough to pass it. Search at most eight candidates in the local lane.
export function detour(w,u,goal,n){
 const x=Math.floor(u.x),y=Math.floor(u.y)
 let best=Infinity,via=0
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  if(!i&&!j)continue
  const index=x+i+n*(y+j)
  if(index===u.path.at(-1))continue
  const a=x+i+.5,b=y+j+.5
  if(!clearStep(w,u,a,b,n))continue
  let score=(a-goal.x)**2+(b-goal.y)**2
  for(const v of w.lane){
   const r=u.radius+v.radius
   if((a-v.x)**2+(b-v.y)**2<r*r){score=Infinity;break}
  }
  if(score<best){best=score;via=index}
 }
 if(!via)return
 u.path=[via]
 u.segment=true
}
