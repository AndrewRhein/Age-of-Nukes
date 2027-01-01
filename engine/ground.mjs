// Ground types: patches of the open map that change how a fight plays.
// Everything here is a pure function of the room seed, the height field and
// the start points, never of the world's random stream, so every seat's
// engine lays the same ground and the setup preview can show it too.
// Each patch is copied to every seat's share of the map, so starts stay fair.
// One file per type in engine/ground/, one cliff planner in cliffs.mjs.
import {ringLayout,spin,desert} from './maps.mjs'
import {geographicMap} from './geographic_maps.mjs'
import {islandMap} from './islands.mjs'
import {mudEnabled} from './match_options.mjs'
import {planCliffs} from './cliffs.mjs'
import mud from './ground/mud.mjs'
import tallgrass from './ground/tallgrass.mjs'
import rough from './ground/rough.mjs'
import ice from './ground/ice.mjs'
import deepsnow from './ground/deepsnow.mjs'
import softsand from './ground/softsand.mjs'
import marsh from './ground/marsh.mjs'
import trail from './ground/trail.mjs'
import craters from './ground/craters.mjs'
import salt from './ground/salt.mjs'
import bramble from './ground/bramble.mjs'
import ash from './ground/ash.mjs'
// Index = code stored per tile. 0 is ordinary firm ground.
export const GROUND=[null,mud,tallgrass,rough,ice,deepsnow,softsand,marsh,trail,craters,salt,bramble,ash]
GROUND.forEach((g,code)=>{if(g&&g.code!==code)throw Error('Ground code '+g.key)})
// What each map carries, in the order it is laid; later types skip tiles
// that are already taken. Snow maps are 1 (and 13), dry 2, desert 3 to 5.
export const RECIPES={
 0:['trail','mud','tallgrass','rough','craters'],1:['ice','deepsnow','trail','rough'],2:['trail','ash','bramble','rough'],
 3:['salt','softsand','rough'],4:['softsand','salt','rough'],5:['softsand','rough','craters'],
 8:['mud','marsh','tallgrass','rough'],9:['trail','tallgrass','mud','bramble'],10:['tallgrass','rough','mud','craters'],
 11:['trail','tallgrass','mud','bramble'],12:['marsh','mud','tallgrass','rough'],13:['deepsnow','ice','rough'],14:['marsh','mud','tallgrass','trail']
}
const byKey=Object.fromEntries(GROUND.slice(1).map(g=>[g.key,g]))
// Ordinary matches set room.ground (bridge.mjs). A world built without it
// keeps plain ground. room.mud / the Mud patches switch lays mud alone.
export const groundEnabled=room=>room?.ground===1||mudEnabled(room)
export const plainGround=room=>!!(room.scenario||room.stress||room.front||room.city||geographicMap(room.map)||islandMap(room.map))
// Height field in, ground codes and cliff runs out.
export function layGround(terrain,room,bases,N){
 if(!groundEnabled(room)||plainGround(room))return {ground:null,cliffs:[]}
 const mid=N/2,copies=ringLayout(room)?bases.length:4
 const ground=new Uint8Array(N*N)
 const stream=salt=>{
  let h=Math.imul((room.seed|0)^salt,2654435761)>>>0
  return ()=>{h=Math.imul(h^(h>>>15),2246822519)>>>0;h^=h>>>13;return (h>>>0)/4294967296}
 }
 const height=(x,y)=>x<0||y<0||x>=N||y>=N?-9:terrain[Math.floor(x)+Math.floor(y)*N]
 const turn=(x,y,k)=>{
  if(copies!==4)return spin(x,y,mid,k*Math.PI*2/copies)
  let u=x-mid,v=y-mid;for(let i=0;i<k;i++)[u,v]=[-v,u]
  return [mid+u,mid+v]
 }
 const far=(x,y,r=26)=>bases.every(([a,b])=>Math.hypot(x-a-.5,y-b-.5)>=r)
 // ctx handed to every planner.
 const ctx={room,N,mid,bases,copies,terrain,ground,height,turn,far,desert:desert(room.map),
  cliff:new Uint8Array(N*N),rand:null,
  // A point in one seat's share, r0..r1 as a fraction of the half map.
  at(r0,r1){const a=ctx.rand()*Math.PI*2/copies,r=(r0+ctx.rand()*(r1-r0))*mid;return [mid+Math.cos(a)*r,mid+Math.sin(a)*r]},
  // Paint one tile in every copy. Skips water, cliffs and taken tiles.
  dot(code,x,y,min=1.5){
   for(let k=0;k<copies;k++){const [X,Y]=turn(x,y,k),j=Math.floor(X)+Math.floor(Y)*N;if(height(X,Y)>=min&&!ground[j]&&!ctx.cliff[j])ground[j]=code}
  },
  // An oval patch with a broken edge, copied to every seat's share. Only
  // laid when every copy is on dry ground and clear of every base.
  blob(code,x,y,rx,ry=rx,angle=0,{min=2,clear=26,edge=.6}={}){
   const r=Math.max(rx,ry)
   for(let k=0;k<copies;k++){const [X,Y]=turn(x,y,k);if(!far(X,Y,clear)||height(X,Y)<min||X<r+2||Y<r+2||X>N-r-2||Y>N-r-2)return false}
   const c=Math.cos(angle),s=Math.sin(angle)
   for(let k=0;k<copies;k++){
    const [X,Y]=turn(x,y,k),t=k*Math.PI*2/copies,ct=Math.cos(t),st=Math.sin(t)
    for(let j=Math.floor(Y-r-1);j<=Y+r+1;j++)for(let i=Math.floor(X-r-1);i<=X+r+1;i++){
     if(i<1||j<1||i>=N-1||j>=N-1)continue
     // Back into the first copy's frame, so every copy has one outline.
     const dx=i+.5-X,dy=j+.5-Y,u=dx*ct+dy*st,v=-dx*st+dy*ct,p=(u*c+v*s)/rx,q=(-u*s+v*c)/ry
     const wobble=edge*Math.sin(u*1.7+v*.9)/r,n=i+j*N
     if(Math.hypot(p,q)<=1+wobble&&terrain[n]>=Math.min(min,1.5)&&!ground[n]&&!ctx.cliff[n])ground[n]=code
    }
   }
   return true
  }}
 const only=room.ground!==1
 let cliffs=[]
 if(!only){
  ctx.rand=stream(0x1c11ff5)
  cliffs=planCliffs(ctx)
  for(const run of cliffs)for(const [x,y] of run)ctx.cliff[Math.floor(x)+Math.floor(y)*N]=1
 }
 for(const key of only?['mud']:RECIPES[room.map]||RECIPES[0]){
  const g=byKey[key]
  ctx.rand=stream(0x5bd1e995+g.code*0x9e3779b1|0)
  g.lay(ctx)
 }
 return {ground:ground.some(Boolean)?ground:null,cliffs}
}
// Rules at one tile. d is the unit's spec; anything in the air or afloat
// ignores the ground.
export const groundAt=(w,u)=>w.ground?GROUND[w.ground[Math.floor(u.x)+Math.floor(u.y)*w.n]]:null
export const buildable=code=>GROUND[code]?.build!==false
export const groundPace=(g,foot)=>g?foot?g.foot:g.vehicle:1
// Share of damage a unit standing here takes.
export const groundHurt=(g,foot)=>g?foot?g.hurtFoot??1:g.hurtVehicle??1:1
