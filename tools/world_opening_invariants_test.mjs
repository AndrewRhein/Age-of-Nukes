// Standalone regression: exact geography ownership and legacy row-major
// ordinary opening choices on real geographic Worlds, without a frozen checkout.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {geographicHeight,geographicTerrain} from '../engine/geographic_maps.mjs'
const edge=448,area=edge*edge
for(const map of [15,16,17]){
 const h=new Float32Array(area),land=new Uint8Array(area)
 geographicTerrain(map,h,land)
 for(let j=0;j<area;j++){
  assert.equal(h[j],geographicHeight(map,j%edge+.5,Math.floor(j/edge)+.5))
  assert.equal(land[j],+(h[j]>=0))
 }
 const first=h[0];h[0]=999;land[0]=9
 for(const count of [2,12]){
  const w=new World({map,size:5,mode:0,seed:731,players:Array.from({length:count},(_,i)=>({name:'Seat '+i,civ:i%9,color:i,team:i%2+1,bot:false})),pop:2000,resources:1,level:2,era:0,conquest:false,deathMatch:false,victory:'conquest',minutes:30,reveal:0,speed:1})
  assert.equal(w.terrain[0],first,'future World must not alias mutable copies')
  const opening=[]
  for(const p of w.players){
   const [x,y]=w.bases[p.id];let best=1e6,chosen=null
   // Independent original algorithm, including strict tie and spacing.
   for(let j=0;j<area;j++){
    const X=j%edge+.5,Y=Math.floor(j/edge)+.5
    if(w.terrain[j]>-1.75)continue
    if(opening.some(o=>Math.hypot(o.x-X,o.y-Y)<2))continue
    const score=(X-x)**2+(Y-y)**2+Math.abs(X-Y-x+y)*10
    if(score<best){best=score;chosen={x:X,y:Y}}
   }
   const actual=w.owned.filter(o=>o.i===p.id&&o.k==='boat')
   assert.equal(actual.length,chosen?1:0,'exact ordinary opening water candidate presence')
   if(chosen){assert.deepEqual({x:actual[0].x,y:actual[0].y},chosen,'exact row-major ordinary opening water position');opening.push(actual[0])}
  }
  assert.equal(w.n,edge)
 }
}
console.log('Pass: independent geographic World rasters and exact original 2/12-seat ordinary deep-water opening choices')
