// One breadth-first distance map per large move order and movement type.
// All searches and tie breaks depend only on map state and command order.
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
function canStep(open,n,i,dx,dy){
 const j=i+dx+n*dy
 return open[j]&&(!dx||!dy||open[i+dx]&&open[i+n*dy])
}
function field(world,u,order,n){
 // A one-cell closed perimeter stops horizontal wrap. Orders are clamped
 // inside this perimeter. Terrain, gates and completed bridges use walkable().
 const open=new Uint8Array(n*n),cost=new Uint16Array(n*n),queue=new Int32Array(n*n)
 let goal=0,nearest=Infinity
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const i=y*n+x
  if(!world.walkable(u,i))continue
  open[i]=1
  const d=(x+.5-order.x)**2+(y+.5-order.y)**2
  if(d<nearest){nearest=d;goal=i}
 }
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
 return {cost,open}
}

export function marchPath(world,u,goal,n,sea){
 const order=u.march
 if(!order||goal!==u.dest||goal.id!==undefined)return null
 const key=sea?'sea':'land'
 let map=order[key]
 if(!map)map=order[key]=field(world,u,order,n)
 const {cost,open}=map
 let i=Math.floor(u.x)+n*Math.floor(u.y)
 if(!cost[i])return null
 const path=[]
 // Pick downhill steps toward each soldier's own slot. Take short legs so
 // changes in walkability can be caught without caching a path per soldier.
 // Stop following the center before passing an outer rank's slot.
 // Cost counts eight-way grid steps. Leave a short final approach so
 // arrivals do not all try to enter an already occupied center tile.
 const handoff=Math.min(32,Math.max(Math.abs(goal.x-order.x),Math.abs(goal.y-order.y))+4)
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
