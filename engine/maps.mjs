// Map shapes and match setup options. Map names live in roster.mjs (maps).
// Every shape keeps the four start positions symmetric under a quarter
// turn about the centre, so features placed for one quadrant are copied
// to the other three and every seat gets the same distances.
import {islandMap,islandStarts,islandHeight} from './islands.mjs'
export const biomes=['temperate','temperate','temperate','desert','desert','desert','temperate','temperate']
export const sizes=['Small','Medium','Large']
export const scales=[.74,.87,1]
export const desert=map=>biomes[map]==='desert'
// Starting stock multipliers for Low, Standard, High and Very high.
export const plenty=[.5,1,2,4]

const random=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
// Island maps are laid out for ports and landings, so they have one size.
const scaleOf=room=>islandMap(room.map)?1:scales[room.size]??1

// Start points move toward the centre on smaller maps.
export function startPoints(room,points,mid){
 if(islandMap(room.map))return islandStarts.map(p=>[...p])
 const s=scaleOf(room)
 return points.map(([a,b])=>[Math.round(mid+(a-mid)*s),Math.round(mid+(b-mid)*s)])
}

// Quarter-turn copies of one point about the map centre.
export function quarters(x,y,mid){
 const out=[]
 let u=x-mid,v=y-mid
 for(let k=0;k<4;k++){out.push([mid+u,mid+v]);[u,v]=[-v,u]}
 return out
}

// Desert features for the first quadrant, in map coordinates. Base 0 sits
// at the top left. f points from the base to the centre, r across it.
export function desertPlan(room,bases,mid){
 const s=scaleOf(room),[bx,by]=bases[0]
 let fx=mid-bx,fy=mid-by
 const len=Math.hypot(fx,fy)||1
 fx/=len;fy/=len
 const rx=-fy,ry=fx
 const at=(f,r)=>[bx+fx*f+rx*r,by+fy*f+ry*r]
 const dunes=room.map===5
 const plan={ponds:[],groves:[],rocks:[],food:[],oil:[]}
 // Each seat: a forward oasis, a side woodline, a steel outcrop and oil.
 const [ox,oy]=at(23*s,7)
 plan.ponds.push([ox,oy,dunes?1.9:2.7])
 plan.groves.push([ox,oy,dunes?10:16,3.6,6.2])
 plan.food.push([ox,oy,5,4.2])
 plan.groves.push([...at(-3,16*s+2),22,0,3.4])
 plan.rocks.push([...at(9*s,-18*s),6])
 plan.oil.push(at(31*s,-9*s))
 // A palm ring around the central lake.
 if(room.map===4)plan.groves.push([mid,mid,15,15*s+1.5,15*s+5])
 // Shared ground between seats, copied to all four quarters.
 const rand=random((room.seed|0)^0x5eed1)
 const extra=dunes?3:room.map===4?4:6
 for(let n=0;n<extra;n++){
  const a=rand()*Math.PI/2,d=(30+rand()*44)*s
  const x=mid+Math.cos(a-Math.PI*.75)*d,y=mid+Math.sin(a-Math.PI*.75)*d
  const pick=n%3
  if(pick===0)plan.rocks.push([x,y,4+(rand()*3|0)])
  else if(pick===1){
   if(!dunes&&rand()<.5)plan.ponds.push([x,y,1.8+rand()*.8])
   plan.groves.push([x,y,8+(rand()*7|0),dunes?0:2.8,5])
  }else plan.food.push([x,y,4,2.4])
 }
 return plan
}

// Height field in tiles above sea level. Negative values are water.
// Oasis ponds stay shallow so no starting boat spawns in one.
// Large maps use exactly the original island formulas.
export function terrainAt(room,x,y,mid,bases,plan){
 const s=scaleOf(room),u=x-mid,v=y-mid
 let d
 if(desert(room.map)){
  const edge=room.map===5?101:97
  const p=room.map===5?5:4.4
  d=edge*s-Math.pow(Math.abs(u)**p+Math.abs(v)**p,1/p)+.8*Math.cos(u*.21)*Math.cos(v*.27)+.5*Math.sin(u*.53+v*.31)
  if(room.map===4)d=Math.min(d,Math.hypot(u,v)-15*s+1.1*Math.cos(u*.6)*Math.sin(v*.5))
  for(const [px,py,r] of plan.ponds)for(const [qx,qy] of quarters(px,py,mid))
   d=Math.min(d,Math.max(Math.hypot(x-qx,y-qy)-r,-1.5))
 }else if(islandMap(room.map))d=islandHeight(room.map,u,v)
 else{
  d=83*s-Math.pow(Math.abs(u)**3.4+Math.abs(v)**3.4,1/3.4)+1.35*Math.cos(u*.38)*Math.cos(v*.38)+.7*Math.cos(u*.68)*Math.cos(v*.68)
  if(room.map===1)d-=Math.max(0,28*s-Math.abs(u)*1.3)
  if(room.map===2)d=Math.min(d,Math.hypot(u,v)-23*s+1.7*Math.cos(u*.5))
 }
 for(const [a,b] of bases)d=Math.max(d,17-Math.hypot(x-a,y-b))
 return d
}

// Place the desert plan in all four quarters with the same cell offsets.
// Start areas stay clear; occupied or wet cells are skipped everywhere.
export function placeDesert(w,plan,N,rand,reserve,bases){
 const turn=(X,Y,k)=>{for(let i=0;i<k;i++)[X,Y]=[N-1-Y,X];return [X,Y]}
 const clear=(X,Y)=>bases.every(([a,b])=>Math.hypot(X+.5-a,Y+.5-b)>13)
 const put=(cells,r)=>{
  for(let k=0;k<4;k++)for(const [X,Y] of cells){
   const [a,b]=turn(X,Y,k)
   if(a>3&&b>3&&a<N-4&&b<N-4&&w.free(a,b)&&clear(a,b))w.node(a,b,r)
  }
 }
 const ring=(x,y,count,inner,outer)=>{
  const cells=[]
  for(let n=0;n<count;n++){
   const a=rand()*Math.PI*2,d=inner+rand()*(outer-inner)
   cells.push([Math.floor(x+Math.cos(a)*d),Math.floor(y+Math.sin(a)*d)])
  }
  return cells
 }
 for(const [x,y,count,inner,outer] of plan.groves)put(ring(x,y,count,inner,outer),1)
 for(const [x,y,count] of plan.rocks)put(ring(x,y,count,0,1.7),2)
 for(const [x,y,count,radius] of plan.food)put(ring(x,y,count,radius*.6,radius),0)
 for(const [x,y] of plan.oil)for(let k=0;k<4;k++){
  const [a,b]=turn(Math.floor(x),Math.floor(y),k)
  reserve(w,a,b,9)
 }
}
