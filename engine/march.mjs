import {regions,nearest} from './regions.mjs'
import {types} from './roster.mjs'

// Boats, submarines and land units each keep their own map of an order.
export const medium=u=>types[u.k].sub?'deep':types[u.k].sea?'sea':'land'

// One breadth-first distance map per large move order and movement type.
// All searches and tie breaks depend only on map state and command order.
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
function canStep(open,n,i,dx,dy){
 const j=i+dx+n*dy
 return open[j]===open[i]&&Math.abs(j%n-i%n)<=1&&(!dx||!dy||open[i+dx]&&open[i+n*dy])
}
// Each disconnected group gets its own reachable rally point. Costs
// for different components cannot overlap, so share one array per order.
function field(map,order,id,n,cost){
 const open=map.labels,queue=new Int32Array(n*n)
 const goal=nearest(map,id,n,order)
 let end=1
 cost[goal]=1;queue[0]=goal
 for(let head=0;head<end;head++){
  const i=queue[head]
  for(let k=0;k<8;k++){
   const dx=dirs[k][0],dy=dirs[k][1],j=i+dx+n*dy
   if(!cost[j]&&canStep(open,n,i,dx,dy)){
    cost[j]=cost[i]+1
    queue[end++]=j
   }
  }
 }
 const dx=goal%n+.5-order.x,dy=(goal/n|0)+.5-order.y
 const len=Math.hypot(dx,dy)
 // Set the front rank just inside the shore or wall and keep the rear
 // ranks behind it. Don't shift for ordinary clicks on a structure.
 if(len<2||order.target&&len<=(order.width||0)+1)return {x:order.x,y:order.y}
 const depth=(Math.abs(dx)*order.rx+Math.abs(dy)*order.ry)/len
 return {x:order.x+dx*(1+depth/len),y:order.y+dy*(1+depth/len),blocked:true}
}

export function approach(world,u,goal,n,sea,range){
 const order=u.march
 if(!order||goal!==u.dest&&(!order.target||goal.id!==order.target))return goal
 if(u.approach?.version===world.layout)return u.approach
 const key=medium(u)
 const map=regions(world,u,n,sea)
 const i=Math.floor(u.x)+n*Math.floor(u.y),id=map.labels[i]
 if(!id)return goal
 let group=order[key]
 if(!group||group.version!==world.layout){
  group=order[key]={cost:new Uint16Array(n*n),centers:[],version:world.layout}
 }
 const center=group.centers[id]??=field(map,order,id,n,group.cost)
 if(!center.blocked)return goal
 if(goal.id===order.target&&order.target){
  // A gun that can already reach the target from this side should
  // advance into firing range instead of joining the waiting ranks.
  if(center.distance===undefined){
   const j=nearest(map,id,n,goal,(goal.span||goal.size)/2,goal.size/2)
   center.distance=world.gap({x:j%n+.5,y:(j/n|0)+.5},goal)
  }
  if(center.distance<=range)return goal
 }
 let x=Math.max(1,Math.min(n-1,center.x+u.dest.x-order.x))
 let y=Math.max(1,Math.min(n-1,center.y+u.dest.y-order.y))
 const j=nearest(map,id,n,{x,y})
 if(j!==Math.floor(x)+n*Math.floor(y)){x=j%n+.5;y=(j/n|0)+.5}
 return u.approach={x,y,version:world.layout}
}

export function marchPath(world,u,goal,n,sea,range){
 const order=u.march
 if(!order||goal!==u.dest&&goal!==u.approach&&(!order.target||goal.id!==order.target))return null
 const key=medium(u),group=order[key]
 if(!group)return null
 const cost=group.cost,open=regions(world,u,n,sea).labels
 let i=Math.floor(u.x)+n*Math.floor(u.y)
 if(!cost[i])return null
 const path=[]
 // Pick downhill steps toward each soldier's own slot. Take short legs so
 // changes in walkability can be caught without caching a path per soldier.
 // Stop following the center before passing an outer rank's slot.
 // Cost counts eight-way grid steps. Leave a short final approach so
 // arrivals do not all try to enter an already occupied center tile.
 const handoff=goal.id?range+order.width+3:Math.min(32,Math.max(Math.abs(u.dest.x-order.x),Math.abs(u.dest.y-order.y))+4)
 while(cost[i]>handoff&&path.length<8){
  const x=i%n,y=Math.floor(i/n),tx=goal.x-x-.5,ty=goal.y-y-.5
  if(tx*tx+ty*ty<12*12)break
  let next=i,best=Infinity
  for(let k=0;k<8;k++){
   const dx=dirs[k][0],dy=dirs[k][1],j=i+dx+dy*n
   if(cost[j]!==cost[i]-1||!canStep(open,n,i,dx,dy))continue
   const d=(tx-dx)**2+(ty-dy)**2
   if(d<best){best=d;next=j}
  }
  if(next===i)break
  path.push(next)
  i=next
 }
 if(!path.length)return null
 return path.reverse()
}
