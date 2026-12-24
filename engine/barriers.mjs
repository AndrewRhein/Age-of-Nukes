// Cardinal bits in clockwise order starting at -Z. Corner meshes have
// their unrotated arms on -Z and +X. Frames live in tools/kit.mjs.
export const barrier=k=>k==='wall'||k==='reinforced'||k==='gate'
// A gate is as long as six wall sections: two solid gatehouse towers with a
// four-tile door between them. Only the door ever lets units through.
export const GATE=6
export function gateDoor(o,j,n){
 const long=Math.max(o.span||1,o.size)
 if(o.k!=='gate'||long<3)return true
 const along=o.span===long?j%n+.5-o.x:Math.floor(j/n)+.5-o.y
 return Math.abs(along)<long/2-1
}
// Road frames by neighbour mask (bit 0 -Z, 1 +X, 2 +Z, 3 -X), in the order
// bake.cjs bakes the road pieces: 0 straight Z, 1 straight X, 2-5 bends
// (-Z/+X turned clockwise), 6-9 T-junctions (missing -X, -Z, +X, +Z),
// 10 crossroads, 11-14 dead ends (open to -Z, +X, +Z, -X), 15 a lone tile.
export const ROAD_FRAMES=[15,11,12,2,13,0,3,6,14,5,1,9,4,8,7,10]
const paved=k=>k==='road'||k==='bridge'
function pavedAround(w,u,j,n){
 return [-n,1,n,-1].map(d=>{
  const v=w.ids[w.fields[j+d]]
  return v&&v.i===u.i&&v.hp>0&&paved(v.k)?v:null
 })
}
// Bridges are straight: the axis with the longer run of bridge tiles through
// this one (looking up to four tiles each way), then the one with more road
// neighbours, then Z. 0 along Z, 1 along X.
export function bridgeAxis(w,u,j,n){
 const own=t=>{const v=w.ids[w.fields[t]];return v&&v.i===u.i&&v.hp>0?v.k:null}
 const reach=axis=>{
  let c=0
  for(const d of axis?[1,-1]:[n,-n])for(let s=1;s<=4&&own(j+s*d)==='bridge';s++)c++
  return c
 }
 const z=reach(0),x=reach(1)
 if(z!==x)return Number(x>z)
 const roads=d=>d.filter(t=>own(j+t)==='road').length
 return Number(roads([1,-1])>roads([n,-n]))
}
// Bridge frames: 0/1 span along Z/X, 2-5 approach ramping down toward -Z, +X,
// +Z, -X (where the bridge meets road or bank), 6/7 a lone tile along Z/X.
function bridgeFrame(w,u,j,n){
 const axis=bridgeAxis(w,u,j,n),around=pavedAround(w,u,j,n)
 const low=[axis,axis+2].filter(i=>around[i]?.k!=='bridge')
 if(!low.length)return axis
 return low.length===2?6+axis:2+low[0]
}
// A road joins a bridge only at the bridge's ends, not along its barriers.
function roadFrame(w,u,j,n){
 const around=pavedAround(w,u,j,n),N=[-n,1,n,-1]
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

// A cardinal dogleg has no diagonal leaks. Price only new segments. Gate
// clicks infer the wall axis, while dragging fixes the first post and axis.
export function lineQuote(w,i,k,start,end,n){
 const fail={valid:false,route:[],cost:[]}
 start=start||end
 const valid=j=>Number.isInteger(j)&&j>=0&&j<n*n
 if(!valid(start)||!valid(end))return fail
 const dx=end%n-start%n,dy=Math.floor(end/n)-Math.floor(start/n)
 const gate=k==='gate',route=[]
 const wallAt=j=>{
  const a=w.ids[w.block[j]]
  return a&&a.i===i&&a.hp>0&&!a.build&&(a.k==='wall'||a.k==='reinforced')
 }
 if(gate){
  let axis=Math.abs(dx)>=Math.abs(dy)?1:n
  if(start===end){
   const score=s=>[-3,-2,-1,1,2,3].filter(d=>wallAt(start+s*d)).length
   if(score(n)>score(1))axis=n
   // Favor six existing panels, even when clicking near the end.
   let first=start-axis,best=-1
   for(const offset of [2,3,1,4,0,5]){
    const j=start-offset*axis
    const count=[0,1,2,3,4,5].filter(t=>wallAt(j+t*axis)).length
    if(count>best){first=j;best=count}
   }
   start=first
  }else axis*=Math.sign(axis===1?dx:dy)
  for(let j=0;j<GATE;j++)route.push(start+j*axis)
 }else{
  if(Math.abs(dx)+Math.abs(dy)>=60)return fail
  let j=start
  route.push(j)
  for(let x=0;x<Math.abs(dx);x++)route.push(j+=Math.sign(dx))
  for(let y=0;y<Math.abs(dy);y++)route.push(j+=n*Math.sign(dy))
 }
 const tiles=[]
 let ok=true
 for(const j of route){
  const x=j%n,y=Math.floor(j/n),v=w.ids[w.block[j]]
  if(!valid(j)||x<3||y<3||x>=n-3||y>=n-3)return fail
  if(k==='road'){
   // A drag can start and end inside a warehouse or market. Trim its footprint
   // only at those ends so unrelated sites still block construction.
   if((v?.k==='depot'||v?.k==='market')&&v.i===i&&(v.id===w.block[start]||v.id===w.block[end]))continue
   const pavement=w.ids[w.fields[j]]
   if(pavement?.i===i&&['road','bridge'].includes(pavement.k))continue
  }else if(!gate&&v?.i===i&&barrier(v.k))continue
  if(w.fields[j]||w.oilLand[j]||!w.land[j]||v&&!(gate&&wallAt(j)))ok=false
  tiles.push(j)
 }
 const set=new Set(tiles)
 if(w.army.some(a=>a.i!==i&&!types[a.k].air&&set.has(Math.floor(a.x)+Math.floor(a.y)*n)))ok=false
 const cost=types[k].cost.map(c=>c*(gate?1:tiles.length))
 return {route:tiles,cost,valid:ok&&!!tiles.length&&cost.every((v,j)=>v<=w.players[i].stock[j])}
}

import {types} from './roster.mjs'
export function buildLine(w,p,workers,k,start,end,queue,n){
 const {route,cost,valid}=lineQuote(w,p.id,k,start,end,n)
 if(!valid)return w.note(p.id,k==='road'?'Check supplies and drag a clear road, up to 60 tiles.':'Check your supplies and choose a clear wall line.')
 cost.forEach((v,r)=>p.stock[r]-=v)
 let sites
 if(k==='gate'){
  const a=route[0],b=route.at(-1),horizontal=Math.abs(a-b)===GATE-1
  const x=(a%n+b%n+1)/2,y=(Math.floor(a/n)+Math.floor(b/n)+1)/2
  const over=route.map(j=>w.ids[w.block[j]]).filter(Boolean)
  const gate=w.add(p.id,k,x,y,true,horizontal?{span:GATE,size:1}:{span:1,size:GATE})
  gate.heavy=over.some(v=>v.k==='reinforced')
  // Existing wall panels remain real, attackable obstacles until work starts.
  for(const v of over)w.footprint(v,j=>{w.block[j]=v.id;w.fields[j]=gate.id})
  sites=[gate]
 }else sites=route.map(j=>w.add(p.id,k,j%n+.5,Math.floor(j/n)+.5,true))
 w.schedule(workers,sites,queue)
}
