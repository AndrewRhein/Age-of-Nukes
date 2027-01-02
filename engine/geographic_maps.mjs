// Fixed, playable ordinary map templates from the bundled authored geometry.
// No scenario room/file is created; ordinary game setup controls remain authoritative.
import caribbean from './geo_caribbean.mjs'
import westAsia from './geo_west_asia.mjs'
import gaul from './geo_gaul.mjs'
export const GEOGRAPHIC_FIRST=15, GEOGRAPHIC_EDGE=448, GEOGRAPHIC_SIZE=5
export const GEOGRAPHIC_NAMES=Object.freeze(['Florida & Caribbean','West Asia & Middle East','Ancient Gaul & Armorica'])
const maps=[caribbean,westAsia,gaul]
export const geographicMap=id=>Number.isInteger(id)&&id>=GEOGRAPHIC_FIRST&&id<GEOGRAPHIC_FIRST+maps.length
export const geographicIslands=id=>id===GEOGRAPHIC_FIRST
const raster=maps.map(doc=>{
 const h=new Float32Array(GEOGRAPHIC_EDGE**2).fill(3),n=GEOGRAPHIC_EDGE
 const brush={land:3,water:-1,'deep-water':-3}
 for(const [x,y,length,k] of doc.terrain)h.fill(brush[k],x+y*n,x+y*n+length)
 // Authored painting excludes the outside border; keep the exact interior
 // and extend its adjacent coastal tile to the perimeter, not a dry rim.
 for(let i=1;i<n-1;i++){h[i]=h[i+n];h[i+(n-1)*n]=h[i+(n-2)*n];h[i*n]=h[i*n+1];h[i*n+n-1]=h[i*n+n-2]}
 h[0]=h[n+1];h[n-1]=h[2*n-2];h[(n-1)*n]=h[(n-2)*n+1];h[n*n-1]=h[(n-1)*n-2]
 return h
})
// Copy the immutable geographic raster into this World's own arrays. No World
// holds the shared raster, so bridges, authored edits and other Worlds cannot
// affect later map generation.
export function geographicTerrain(id,terrain,land){
 const h=raster[id-GEOGRAPHIC_FIRST]
 terrain.set(h)
 for(let j=0;j<h.length;j++)land[j]=+(h[j]>=0)
}
export function geographicHeight(id,x,y){
 const a=Math.floor(x),b=Math.floor(y)
 return a>=0&&b>=0&&a<GEOGRAPHIC_EDGE&&b<GEOGRAPHIC_EDGE?raster[id-GEOGRAPHIC_FIRST][a+b*GEOGRAPHIC_EDGE]:-3
}
export function geographicStarts(id,count,order){
 const chosen=maps[id-GEOGRAPHIC_FIRST].starts.slice(0,count).map(p=>p.slice())
 if(!order)return chosen
 const center=GEOGRAPHIC_EDGE/2
 const angular=chosen.slice().sort((a,b)=>Math.atan2(a[1]-center,a[0]-center)-Math.atan2(b[1]-center,b[0]-center))
 const result=[]
 order.forEach((seat,k)=>{result[seat]=angular[k]})
 return result
}
export function geographicResources(id){return maps[id-GEOGRAPHIC_FIRST].resources}
export function geographicHill(id,radius=9){
 const h=raster[id-GEOGRAPHIC_FIRST],n=GEOGRAPHIC_EDGE,mid=n/2
 // Fixed geographic center may be sea. Choose the closest actual dry
 // circle to the center, stable row-major tie break, only for Hill mode.
 let best=null,dist=Infinity
 for(let y=radius+1;y<n-radius-1;y++)for(let x=radius+1;x<n-radius-1;x++){
  const d=(x-mid)**2+(y-mid)**2
  if(d>=dist||h[x+y*n]<0)continue
  let dry=true
  for(let dy=-radius;dy<=radius&&dry;dy++)for(let dx=-radius;dx<=radius;dx++)if(dx*dx+dy*dy<=radius*radius&&h[x+dx+(y+dy)*n]<0){dry=false;break}
  if(dry){dist=d;best={x:x+.5,y:y+.5}}
 }
 if(!best)throw Error('No dry Hill objective zone on geographic map')
 return best
}
