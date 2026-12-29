// Actual World-based scenario overlay. Ordinary generated openings stay
// unchanged; only explicitly authored safe cells and neutral additions
// are changed after normal terrain, resources, starts and wildlife exist.
import {BRUSHES,RESOURCES} from './scenario_data.mjs'
import {islandShore} from './islands.mjs'
import {biomes} from './maps.mjs'

const near=(bases,x,y,r)=>bases.some(([a,b])=>(x-a)**2+(y-b)**2<r*r)
function occupied(w){
 const mask=new Uint8Array(w.n*w.n)
 for(const a of [...w.owned.filter(o=>!o.b),...(w.wild||[])]){
  const cx=Math.floor(a.x),cy=Math.floor(a.y)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const x=cx+dx,y=cy+dy;if(x>=0&&y>=0&&x<w.n&&y<w.n)mask[x+y*w.n]=1
  }
 }
 return mask
}
const terrainSafe=(w,units,x,y)=>{const j=x+y*w.n;return x>=1&&y>=1&&x<w.n-1&&y<w.n-1&&!units[j]&&!w.block[j]&&!w.fields[j]&&!w.oilLand[j]&&!near(w.bases,x,y,18)}
const resourceSafe=(w,units,x,y)=>x>=1&&y>=1&&x<w.n-1&&y<w.n-1&&!units[x+y*w.n]&&!near(w.bases,x,y,6)&&w.free(x,y)
export function applyScenarioWorld(w,s){
 const units=occupied(w),n=w.n
 // Validate every terrain run before applying any edits. Starting units,
 // cliffs, wildlife, natural reserves and every opening apron are protected.
 for(const [x,y,length] of s.terrain)for(let j=x;j<x+length;j++)if(!terrainSafe(w,units,j,y))
  throw Error('Terrain cell ('+j+', '+y+') is protected by the template. Erase this brush edit.')
 for(const [x,y,length,brush] of s.terrain){
  const h=BRUSHES[brush],j=x+y*n
  w.terrain.fill(h,j,j+length);w.land.fill(+(h>=0),j,j+length)
 }
 if(s.terrain.length)w.layoutChanged()
 // The additions can use newly painted land, but never overlap existing
 // resources, oil fields, opening objects, units or a protected start.
 for(const [x,y] of s.resources)if(!resourceSafe(w,units,x,y))
  throw Error('Resource ('+x+', '+y+') needs a free land tile away from the starting center.')
 for(const [x,y,kind,stock] of s.resources){const o=w.node(x,y,RESOURCES[kind]);o.stock=o.initialStock=stock}
 if(s.resources.length)w.recount()
}
export function scenarioPreview(w){
 const n=w.n,units=occupied(w),edit=new Uint8Array(n*n),resources=new Uint8Array(n*n)
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const j=x+y*n
  edit[j]=+terrainSafe(w,units,x,y);resources[j]=+resourceSafe(w,units,x,y)
 }
 const preview=w.islands?islandShore(w.terrain,n):Uint8Array.from(w.terrain,v=>Math.max(0,Math.min(255,128+v*15)))
 return {n,preview:Buffer.from(preview).toString('base64'),editMask:Buffer.from(edit).toString('base64'),resourceMask:Buffer.from(resources).toString('base64'),
  bases:w.bases.map(p=>p.slice()),nodes:w.objs.filter(o=>o.i===-1&&o.r!==undefined&&o.hp>0).map(o=>[Math.floor(o.x),Math.floor(o.y),o.r,o.stock]),map:w.room.map,size:w.room.size,biome:biomes[w.room.map],seed:w.room.seed}
}
