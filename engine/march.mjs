import {regions,nearest} from './regions.mjs'
import {types} from './roster.mjs'

// Forest scouts, infantry, ships and submarines have different blockages.
export function medium(u){
 const unit=types[u.k]
 if(unit.sub)return 'deep'
 if(unit.sea)return 'sea'
 return unit.woods?'woods':'land'
}

// One breadth-first distance map per large move order and movement type.
// All searches and tie breaks depend only on map state and command order.
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
function canStep(open,n,i,dx,dy){
 const j=i+dx+n*dy
 return open[j]===open[i]&&Math.abs(j%n-i%n)<=1&&(!dx||!dy||open[i+dx]&&open[i+n*dy])
}
// Give each disconnected group its own rally point. Defer distance
// calculations until a unit actually asks for a long leg.
function rally(map,order,id,n){
 const goal=nearest(map,id,n,order)
 const dx=goal%n+.5-order.x,dy=(goal/n|0)+.5-order.y
 const len=Math.hypot(dx,dy)
 // Set the front rank just inside the shore or wall and keep the rear
 // ranks behind it. Don't shift for ordinary clicks on a structure.
 // A building's center is blocked by the building itself. Keep the
 // pursuit slots centered on it when this region reaches its perimeter.
 // Shifting them to the nearest edge sends the outer files past the fight.
 const site=order.site
 const adjacent=site&&Math.abs(dx)<=site.halfX+1&&Math.abs(dy)<=site.halfY+1
 if(len<2||adjacent||order.target&&len<=(order.width||0)+1)return {goal,x:order.x,y:order.y}
 const depth=(Math.abs(dx)*order.rx+Math.abs(dy)*order.ry)/len
 return {goal,x:order.x+dx*(1+depth/len),y:order.y+dy*(1+depth/len),blocked:true}
}

// Extend the reverse breadth-first search until the requested tile has
// a distance. All its downhill neighbors have already been discovered.
// Retain the frontier for the next unit. Disconnected components share the
// same distance array since no cell can belong to more than one of them.
function extendField(open,n,id,center,cost,start){
 if(cost[start])return
 const queue=center.queue??=[center.goal]
 let head=center.head??0
 cost[center.goal]=1
 while(head<queue.length&&!cost[start]){
  const i=queue[head++],x=i%n,next=cost[i]+1
  const east=x+1<n&&open[i+1]===id
  const west=x>0&&open[i-1]===id
  const south=open[i+n]===id
  const north=open[i-n]===id
  if(east&&!cost[i+1]){cost[i+1]=next;queue.push(i+1)}
  if(west&&!cost[i-1]){cost[i-1]=next;queue.push(i-1)}
  if(south&&!cost[i+n]){cost[i+n]=next;queue.push(i+n)}
  if(north&&!cost[i-n]){cost[i-n]=next;queue.push(i-n)}
  if(east&&south&&open[i+n+1]===id&&!cost[i+n+1]){cost[i+n+1]=next;queue.push(i+n+1)}
  if(west&&south&&open[i+n-1]===id&&!cost[i+n-1]){cost[i+n-1]=next;queue.push(i+n-1)}
  if(east&&north&&open[i-n+1]===id&&!cost[i-n+1]){cost[i-n+1]=next;queue.push(i-n+1)}
  if(west&&north&&open[i-n-1]===id&&!cost[i-n-1]){cost[i-n-1]=next;queue.push(i-n-1)}
 }
 // Drop processed cells in batches. The unprocessed wave is all we
 // need once distances have been written into the typed array.
 if(head>=4096||head===queue.length){queue.splice(0,head);head=0}
 center.head=head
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
  group=order[key]={centers:[],version:world.layout}
 }
 const center=group.centers[id]??=rally(map,order,id,n)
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
 const open=regions(world,u,n,sea).labels
 const startX=Math.floor(u.x),startY=Math.floor(u.y)
 let i=startX+n*startY
 const id=open[i],center=group.centers[id]
 const distanceSq=(goal.x-startX-.5)**2+(goal.y-startY-.5)**2
 // A slot can be close as the crow flies but a long walk around a
 // ridge. Keep rifle ranks on their common trail until the remaining
 // walk (handoff below) is short too. Mixed pursuits still fan out.
 const shared=u.sq&&!order.target&&(!order.pursuit||order.ranked)
 if(!center||!shared&&distanceSq<12**2)return null
 const cost=group.cost??=new Uint16Array(n*n)
 extendField(open,n,id,center,cost,i)
 const path=[]
 const jointAssault=!!order.site&&!order.ranked
 // Riflemen share a route past obstacles. The first soldier traces a
 // downhill path to its slot. Index it by remaining steps so the other
 // ranks can look around the next bend without a search of their own.
 // The field is scoped to this order, connected region and layout.
 const trails=u.sq&&!order.target?(center.trails??={}):null
 const guide=trails?.[u.sq]
 const trace=trails&&!guide?(trails[u.sq]={x:goal.x,y:goal.y,steps:[]}):null
 // Pick downhill steps toward each soldier's own slot. Take short legs so
 // changes in walkability can be caught without caching a path per soldier.
 // Stop following the center before passing an outer rank's slot.
 // Cost counts eight-way grid steps. Leave a short final approach so
 // arrivals do not all try to enter an already occupied center tile.
 const handoff=goal.id?range+order.width+3:Math.min(32,Math.max(Math.abs(u.dest.x-order.x),Math.abs(u.dest.y-order.y))+4)
 while(cost[i]>handoff&&(trace||path.length<8)){
  const x=i%n,y=Math.floor(i/n),tx=goal.x-x-.5,ty=goal.y-y-.5
  if(!shared&&tx*tx+ty*ty<12*12)break
  // Detect when a straight approach would leave the downhill path.
  if(trace&&!trace.bend){
   const dx=Math.abs(tx)>.5?Math.sign(tx):0,dy=Math.abs(ty)>.5?Math.sign(ty):0
   trace.bend=cost[i+dx+dy*n]!==cost[i]-1||!canStep(open,n,i,dx,dy)
  }
  // A clear path to one flank of a building can still put the other
  // files on opposite sides of a forest. Each squad in a joint assault
  // follows its own guide, even if the first soldier had a straight run.
  const ahead=guide&&(guide.bend||jointAssault)?guide.steps[cost[i]-8]:null
  let ax=tx,ay=ty
  if(ahead!=null){
   // Tuck in behind a straight guide. Leave extra room to turn at bends.
   const spacing=guide.bend ? .6 : .4
   ax=ahead%n-x+(goal.x-guide.x)*spacing
   ay=Math.floor(ahead/n)-y+(goal.y-guide.y)*spacing
  }
  let next=i,best=Infinity
  for(let k=0;k<8;k++){
   const dx=dirs[k][0],dy=dirs[k][1],j=i+dx+dy*n
   if(cost[j]!==cost[i]-1||!canStep(open,n,i,dx,dy))continue
   const d=(ax-dx)**2+(ay-dy)**2
   if(d<best){best=d;next=j}
  }
  if(next===i)break
  if(trace)trace.steps[cost[next]]=next
  if(path.length<8)path.push(next)
  i=next
 }
 // The soldier who discovered the bend took the unguided path. Give
 // that soldier the same lookahead as the others. The trail is already
 // stored, so this second pass reads it and stops after eight steps.
 if(trace?.bend&&jointAssault&&path.length)return marchPath(world,u,goal,n,sea,range)
 if(!path.length)return null
 return path.reverse()
}
