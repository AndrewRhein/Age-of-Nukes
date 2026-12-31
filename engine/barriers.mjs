import {planReceipt,assignLineReceipts} from './plan_receipts.mjs'
// Cardinal bits in clockwise order starting at -Z. Corner meshes have
// their unrotated arms on -Z and +X. Frames live in tools/kit.mjs.
export const barrier=k=>k==='wall'||k==='reinforced'||k==='gate'
// A gate is as long as six wall sections: two solid gatehouse towers with a
// four-tile door between them. Only the door ever lets units through.
export const GATE=6
// A diagonal gate stores the sign of its X step as Z increases.
// Its bounding box is for broad-phase queries only. Project onto the
// nearest of the six cell centers before testing distance to a panel.
export function gatePanel(o,x,y){
 const end=(GATE-1)/2
 return Math.max(0,Math.min(GATE-1,Math.round(((x-o.x)*o.diagonal+y-o.y)/2+end)))-end
}
export function gateGap(o,x,y){
 const t=gatePanel(o,x,y)
 return Math.hypot(Math.max(0,Math.abs(x-o.x-t*o.diagonal)-.5),Math.max(0,Math.abs(y-o.y-t)-.5))
}
export function gateDoor(o,j,n){
 const long=Math.max(o.span||1,o.size)
 if(o.k!=='gate'||long<3)return true
 if(o.diagonal)return Math.abs(Math.floor(j/n)+.5-o.y)<GATE/2-1
 const along=o.span===long?j%n+.5-o.x:Math.floor(j/n)+.5-o.y
 return Math.abs(along)<long/2-1
}
// Road frames by neighbour mask (bit 0 -Z, 1 +X, 2 +Z, 3 -X), in the order
// bake.cjs bakes the road pieces: 0 straight Z, 1 straight X, 2-5 bends
// (-Z/+X turned clockwise), 6-9 T-junctions (missing -X, -Z, +X, +Z),
// 10 crossroads, 11-14 dead ends (open to -Z, +X, +Z, -X), 15 a lone tile.
export const ROAD_FRAMES=[15,11,12,2,13,0,3,6,14,5,1,9,4,8,7,10]
// Roads and bridges are two tiles wide and lie on an even grid of plates.
const paved=k=>k==='road'||k==='bridge'
function pavedAround(w,u,j,n){
 return [-2*n,2,2*n,-2].map(d=>{
  const v=w.ids[w.fields[j+d]]
  return v&&v.i===u.i&&v.hp>0&&paved(v.k)?v:null
 })
}
// Straight bridge tiles: the axis with the longer run of bridge tiles through
// this one (looking up to four tiles each way), then the one with more road
// neighbours, then Z. 0 along Z, 1 along X.
export function bridgeAxis(w,u,j,n){
 const own=t=>{const v=w.ids[w.fields[t]];return v&&v.i===u.i&&v.hp>0?v.k:null}
 const reach=axis=>{
  let c=0
  for(const d of axis?[1,-1]:[n,-n])for(let s=1;s<=4&&own(j+2*s*d)==='bridge';s++)c++
  return c
 }
 const z=reach(0),x=reach(1)
 if(z!==x)return Number(x>z)
 const roads=d=>d.filter(t=>own(j+2*t)==='road').length
 return Number(roads([1,-1])>roads([n,-n]))
}
// Bridge frames: 0/1 span along Z/X, 2-5 approach ramping down toward -Z, +X,
// +Z, -X (where the bridge meets road or bank), 6/7 a lone tile along Z/X,
// 8-11 a level bend (-Z/+X turned clockwise). A bend joins exactly two bridge
// tiles around a corner that is itself open, so a bridge two tiles wide keeps
// its straight lanes.
function bridgeFrame(w,u,j,n){
 const axis=bridgeAxis(w,u,j,n),around=pavedAround(w,u,j,n),N=[-2*n,2,2*n,-2]
 for(let i=0;i<4;i++){
  const o=(i+1)%4
  if(around[i]?.k!=='bridge'||around[o]?.k!=='bridge'||around[(i+2)%4]||around[(i+3)%4])continue
  const inner=w.ids[w.fields[j+N[i]+N[o]]]
  if(inner?.k!=='bridge'||inner.i!==u.i||inner.hp<=0)return 8+i
 }
 const low=[axis,axis+2].filter(i=>around[i]?.k!=='bridge')
 if(!low.length)return axis
 return low.length===2?6+axis:2+low[0]
}
// A road joins a bridge only at the bridge's ends, not along its barriers.
function roadFrame(w,u,j,n){
 const around=pavedAround(w,u,j,n),N=[-2*n,2,2*n,-2]
 let mask=0
 around.forEach((v,i)=>{
  if(v&&(v.k==='road'||bridgeAxis(w,v,j+N[i],n)===i%2))mask|=1<<i
 })
 return ROAD_FRAMES[mask]
}
export function tileFrame(w,u,j,n){
 const wall=barrier(u.k)
 if(u.k==='road')return roadFrame(w,u,j,n)
 if(u.k==='bridge')return bridgeFrame(w,u,j,n)
 if(!wall)return u.crop||0
 const grid=w.block
 let mask=0,heavy=false
 for(let i=0;i<4;i++){
  const neighbor=w.ids[grid[j+[-n,1,n,-1][i]]]
  if(!neighbor||neighbor.i!==u.i||neighbor.hp<=0)continue
  if(!barrier(neighbor.k))continue
  mask|=1<<i
  if(neighbor.k==='reinforced')heavy=true
 }
 // Frames 8..15 retain the gate's open/heavy flags. Bit 0 now
 // distinguishes the two diagonals. The center may not be a gate cell.
 if(u.diagonal){
  const step=n+u.diagonal,half=(GATE-1)/2
  const first=Math.floor(u.x-half*u.diagonal)+Math.floor(u.y-half)*n
  const strong=u.heavy||[first-step,first+GATE*step].some(t=>w.ids[grid[t]]?.k==='reinforced')
  return 8+Number(u.diagonal<0)+(strong?4:0)+(u.openUntil>w.tick?2:0)
 }
 // Keep ordinary corner art at right-angle bends. Only connect across a
 // corner when neither cardinal arm already joins those two panels.
 if(u.k!=='gate'){
  let diagonal=0
  for(let i=0;i<4;i++){
   if(mask&((1<<i)|(1<<((i+1)%4))))continue
   const v=w.ids[grid[j+[1-n,1+n,n-1,-1-n][i]]]
   if(v?.i===u.i&&v.hp>0&&barrier(v.k))diagonal|=1<<i
  }
  if(diagonal)return (diagonal<<4)+mask
 }
 const axis=Number((mask&10)!==0&&(mask&5)!==5)
 if(u.k==='gate'&&u.span){
  const long=Math.max(u.span,u.size),step=u.span===long?1:n
  const ends=[j-step*(long/2+1),j+step*long/2]
  const strong=u.heavy||ends.some(t=>w.ids[grid[t]]?.k==='reinforced')
  return Number(step===1)+(strong?4:0)+(u.openUntil>w.tick?2:0)
 }
 if(u.k==='gate')return axis+(heavy?4:0)+(u.openUntil>w.tick?2:0)
 if(wall){
  const turn=[3,6,12,9].indexOf(mask)
  if(turn>=0)return turn+2
 }
 return axis
}

// The longest wall, road or pipeline one drag can lay.
export const REACH=240
// Tiles for a drag that has to go around something: cardinal steps with as few
// bends as possible, within a margin around the two ends. Empty if there is no
// way through.
const HEAP=(heap,node)=>{let i=heap.length;heap.push(node);while(i){const p=i-1>>1;if(heap[p][0]<=node[0])break;heap[i]=heap[p];i=p}heap[i]=node}
const POP=heap=>{
 const top=heap[0],last=heap.pop();if(!heap.length)return top
 let i=0
 for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c}
 heap[i]=last;return top
}
export function detour(open,start,end,n,margin=26){
 const ex=end%n,ey=Math.floor(end/n),sx=start%n,sy=Math.floor(start/n)
 const x0=Math.max(3,Math.min(sx,ex)-margin),x1=Math.min(n-4,Math.max(sx,ex)+margin)
 const y0=Math.max(3,Math.min(sy,ey)-margin),y1=Math.min(n-4,Math.max(sy,ey)+margin)
 const steps=[1,n,-1,-n],far=j=>10*(Math.abs(j%n-ex)+Math.abs(Math.floor(j/n)-ey))
 const cost=new Map(),from=new Map(),heap=[]
 for(let d=0;d<4;d++){cost.set(start*4+d,0);HEAP(heap,[far(start),start*4+d,0])}
 while(heap.length){
  const [,key,paid]=POP(heap)
  if(cost.get(key)<paid)continue
  const j=key>>2,way=key&3
  if(j===end){
   const route=[]
   for(let k=key;k!==undefined;k=from.get(k))if(route.at(-1)!==k>>2)route.push(k>>2)
   return route.reverse()
  }
  for(let d=0;d<4;d++){
   if((d+2&3)===way&&j!==start)continue
   const k=j+steps[d],x=k%n,y=Math.floor(k/n)
   if(x<x0||x>x1||y<y0||y>y1||k!==end&&!open(k))continue
   const total=paid+10+(d===way||j===start?0:6),next=k*4+d
   if(total>=(cost.get(next)??Infinity)||total>REACH*12)continue
   cost.set(next,total);from.set(next,key);HEAP(heap,[total+far(k),next,total])
  }
 }
 return []
}

// The free tile closest to one that is taken, so a drag that ends on a tree or
// a rock still finds its way. Of equals, the one on the side of the other end
// wins. The tile itself when nothing near it is free.
export function nearest(open,j,n,other=j){
 if(open(j))return j
 const x=j%n,y=Math.floor(j/n)
 let best=j,far=13
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
  const k=j+dx+dy*n,side=dx*(other%n-x)+dy*(Math.floor(other/n)-y)
  const d=dx*dx+dy*dy-side/(n*n)
  if(d<far&&x+dx>=3&&x+dx<n-3&&y+dy>=3&&y+dy<n-3&&open(k)){best=k;far=d}
 }
 return best
}

// Blocked corners cannot be crossed by movement. Price only new segments. Gate
// clicks infer the wall axis, while dragging fixes the first post and axis.
export function lineQuote(w,i,k,start,end,n){
 const fail={valid:false,route:[],cost:[]}
 start=start||end
 if(k==='road')return roadQuote(w,i,start,end,n)
 const valid=j=>Number.isInteger(j)&&j>=0&&j<n*n
 if(!valid(start)||!valid(end))return fail
 let dx=end%n-start%n,dy=Math.floor(end/n)-Math.floor(start/n)
 const gate=k==='gate',route=[]
 const wallAt=j=>{
  const a=w.ids[w.block[j]]
  return a&&a.i===i&&a.hp>0&&!a.build&&(a.k==='wall'||a.k==='reinforced')
 }
 if(gate){
  const x=Math.abs(dx),y=Math.abs(dy)
  let axis=Math.min(x,y)*2>=Math.max(x,y)?Math.sign(dx)+Math.sign(dy)*n:x>y?Math.sign(dx):Math.sign(dy)*n
  if(start===end){
   const score=s=>[-3,-2,-1,1,2,3].filter(d=>wallAt(start+s*d)).length
   axis=1
   for(const s of [n,n+1,n-1])if(score(s)>score(axis))axis=s
   // Favor six existing panels, even when clicking near the end.
   let first=start-axis,best=-1
   for(const offset of [2,3,1,4,0,5]){
    const j=start-offset*axis
    const count=[0,1,2,3,4,5].filter(t=>wallAt(j+t*axis)).length
    if(count>best){first=j;best=count}
   }
   start=first
  }
  for(let j=0;j<GATE;j++)route.push(start+j*axis)
 }else{
  const bend=(first,diagonal=true)=>{
   let j=start
   const count=diagonal?Math.min(Math.abs(dx),Math.abs(dy)):0
   const sx=Math.sign(dx),sy=n*Math.sign(dy)
   const out=[j],legs=[[count,sx+sy],[Math.abs(dx)-count,sx],[Math.abs(dy)-count,sy]]
   for(const [count,step] of first?legs:legs.reverse())for(let t=0;t<count;t++)out.push(j+=step)
   return out
  }
  const open=j=>{
   const v=w.ids[w.block[j]]
   if(v?.i===i&&barrier(v.k))return true
   return !!w.land[j]&&!v&&!w.fields[j]&&!w.oilLand[j]
  }
  const last=end
  // A single click means exactly that tile.
  if(start!==end){start=nearest(open,start,n,end);end=nearest(open,end,n,start)}
  if(start===end&&last!==end)end=last
  dx=end%n-start%n;dy=Math.floor(end/n)-Math.floor(start/n)
  if(Math.max(Math.abs(dx),Math.abs(dy))>=REACH)return fail
  // One bend either way if that is free, then a way around, and otherwise the
  // plain line so the preview shows what is in the way.
  const straight=bend(true)
  let way=straight
  if(!straight.every(open)){
   way=[bend(false),bend(true,false),bend(false,false)].find(path=>path.length<=REACH&&path.every(open))
   if(!way)way=open(start)&&open(end)?detour(open,start,end,n):[]
   if(!way.length||way.length>REACH)way=straight
  }
  route.push(...way)
 }
 const tiles=[]
 let ok=true
 for(const j of route){
  const x=j%n,y=Math.floor(j/n),v=w.ids[w.block[j]]
  if(!valid(j)||x<3||y<3||x>=n-3||y>=n-3)return fail
  if(!gate&&v?.i===i&&barrier(v.k))continue
  if(w.fields[j]||w.oilLand[j]||!w.land[j]||v&&!(gate&&wallAt(j)))ok=false
  tiles.push(j)
 }
 const set=new Set(tiles)
 if(w.army.some(a=>a.i!==i&&!types[a.k].air&&set.has(Math.floor(a.x)+Math.floor(a.y)*n)))ok=false
 const cost=types[k].cost.map(c=>c*(gate?1:tiles.length))
 return {route:tiles,cost,valid:ok&&!!tiles.length&&cost.every((v,j)=>v<=w.players[i].stock[j])}
}

import {types} from './roster.mjs'
// A road is laid plate by plate on the even grid. The route lists the middle
// of every new plate. A drag can start and end inside a market: its footprint
// is trimmed there, while unrelated sites still block construction.
function roadQuote(w,i,start,end,n){
 const fail={valid:false,route:[],cost:[]},g=n>>1
 if(![start,end].every(j=>Number.isInteger(j)&&j>=0&&j<n*n))return fail
 const down=j=>(j%n>>1)+(Math.floor(j/n)>>1)*g,corner=b=>b%g*2+Math.floor(b/g)*2*n
 const from=w.block[start],to=w.block[end]
 const four=b=>{const j=corner(b);return [j,j+1,j+n,j+n+1]}
 // 0 blocked, 1 free, 2 already there
 const state=b=>{
  const x=b%g,y=Math.floor(b/g)
  if(x<2||y<2||x>=g-2||y>=g-2)return 0
  const cells=four(b)
  if(cells.every(j=>{const v=w.ids[w.block[j]];return v?.k==='market'&&v.i===i&&(v.id===from||v.id===to)}))return 2
  const v=w.ids[w.fields[cells[0]]]
  if(v?.i===i&&paved(v.k))return 2
  return Number(cells.every(j=>!w.block[j]&&!w.fields[j]&&!w.oilLand[j]&&w.land[j]))
 }
 const open=b=>state(b)>0
 const aim=(b,other)=>b===other?b:nearest(open,b,g,other)
 const a=aim(down(start),down(end)),z=aim(down(end),down(start))
 const dx=z%g-a%g,dy=Math.floor(z/g)-Math.floor(a/g)
 if(2*(Math.abs(dx)+Math.abs(dy))>=REACH)return fail
 const bend=first=>{
  let b=a
  const out=[b],legs=[[Math.abs(dx),Math.sign(dx)],[Math.abs(dy),g*Math.sign(dy)]]
  for(const [count,step] of first?legs:legs.reverse())for(let t=0;t<count;t++)out.push(b+=step)
  return out
 }
 const straight=bend(true)
 let way=straight
 if(!straight.every(open)){
  const other=bend(false)
  way=other.every(open)?other:open(a)&&open(z)?detour(open,a,z,g,14):[]
  if(!way.length||2*way.length>REACH)way=straight
 }
 const plates=way.filter(b=>state(b)!==2),covered=new Set(plates.flatMap(four))
 let ok=plates.length>0&&plates.every(open)
 if(w.army.some(u=>u.i!==i&&!types[u.k].air&&covered.has(Math.floor(u.x)+Math.floor(u.y)*n)))ok=false
 const cost=types.road.cost.map(c=>c*plates.length)
 return {route:plates.map(b=>corner(b)+n+1),cost,valid:ok&&cost.every((v,r)=>v<=w.players[i].stock[r])}
}
export function buildLine(w,p,workers,k,start,end,queue,n){
 const {route,cost,valid}=lineQuote(w,p.id,k,start,end,n)
 if(!valid)return w.note(p.id,k==='road'?'Check supplies and drag a clear road, up to '+REACH+' tiles.':'Check your supplies and choose a clear wall line.')
 const paid=k==='road'?planReceipt(p,cost):cost
 paid.forEach((v,r)=>{p.stock[r]-=v;if(p.record)p.record.spent+=v})
 let sites
 if(k==='gate'){
  const a=route[0],b=route.at(-1),horizontal=Math.abs(a-b)===GATE-1
  const x=(a%n+b%n+1)/2,y=(Math.floor(a/n)+Math.floor(b/n)+1)/2
  const over=route.map(j=>w.ids[w.block[j]]).filter(Boolean)
  const diagonal=horizontal?0:Math.sign((b%n-a%n)*(b-a))
  const gate=w.add(p.id,k,x,y,true,{span:a%n===b%n?1:GATE,size:horizontal?1:GATE,diagonal})
  gate.heavy=over.some(v=>v.k==='reinforced')
  // Existing wall panels remain real, attackable obstacles until work starts.
  for(const v of over)w.footprint(v,j=>{w.block[j]=v.id;w.fields[j]=gate.id})
  sites=[gate]
 }else {
  // A road plate is centered on the corner its route cell starts at.
  const h=k==='road'?0:.5
  sites=route.map(j=>w.add(p.id,k,j%n+h,Math.floor(j/n)+h,true))
 }
 if(k==='road')assignLineReceipts(sites,paid)
 w.schedule(workers,sites,queue)
}
