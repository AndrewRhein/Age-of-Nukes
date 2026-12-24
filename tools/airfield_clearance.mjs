// Run after baking. Compare the unmodified hangar at uniform scales without
// changing any placement, movement or AI rules in a match.
import fs from 'node:fs'
import {World,nations} from '../engine/sim.mjs'
const {catalog,types,maps}=JSON.parse(fs.readFileSync('data/atlas.json'))
const airport=catalog.airport
const data=fs.readFileSync('data/meshes.bin'),positions=[]
// tools/bake.mjs writes positions, normals, colors and UVs in separate blocks.
for(let offset=0;offset<data.length;){
 const size=data.readUInt32LE(offset),count=size&0x7fffffff
 positions.push(new Float32Array(data.buffer,data.byteOffset+offset+4,3*count))
 offset+=4+count*(3+3+4+2+(size>>>31)*2)*4
}
const planes=[]
for(const [k,d] of Object.entries(types)){
 if(!d.air||d.facility!=='airport')continue
 let half=0,front=0,back=0,height=0
 for(const [index,x,y,z] of catalog[k].frames[0]){
  const v=positions[index]
  for(let i=0;i<v.length;i+=3){
   front=Math.max(front,x+v[i]);back=Math.max(back,-x-v[i])
   height=Math.max(height,y+v[i+1]);half=Math.max(half,Math.abs(z+v[i+2]))
  }
 }
 // Use the same wing margin as visuals.gd. Test both headings at the park
 // socket, below the spring line of the arch (27 m, deck at 2.2 m).
 const park=airport.hangar_park[0],room=Math.min(airport.hangar_mouth[0]-park,park+airport.footprint[0]/2)
 const scale=Math.max(half/1.17,Math.max(front,back)/room,height/((27-2.2)*airport.hangar_mouth[1]/2.2))
 planes.push({k,span:2*half,length:front+back,height,scale})
}
console.table(planes.map(p=>({model:p.k,span:p.span.toFixed(2),length:p.length.toFixed(2),
 height:p.height.toFixed(2),requiredScale:p.scale.toFixed(3)})))

// Count legal centers in the same 41 x 41 search window per HQ. These
// overlap and do not include a bot's additional access-lane preferences.
const lots=[[11,3],[15,5],[19,5],[23,7],[25,7],[27,8]].map(([span,size])=>({span,size,legal:0,empty:0}))
let bases=0
for(let map=0;map<maps.length;map++)for(const seed of [1,329,752]){
 const w=new World({players:nations.map(([name],civ)=>({name,civ})),map,seed,conquest:true})
 for(const p of w.players){
  bases++
  for(const lot of lots){
   const {span,size}=lot
   let count=0
   for(let dx=-20;dx<=20;dx++)for(let dy=-20;dy<=20;dy++){
    const x=Math.round(p.hq.x+dx-span/2)+span/2,y=Math.round(p.hq.y+dy-size/2)+size/2
    if(w.site('airport',{x,y,span,size},p.id))count++
   }
   lot.legal+=count
   if(!count)lot.empty++
  }
 }
}
console.log('Conquest bases sampled',bases)
console.table(lots.map(({span,size,legal,empty})=>{
 const scale=Math.min(span/airport.footprint[0],size/airport.footprint[1])
 return {lot:span+'x'+size,tiles:span*size,clearWidth:(2.34*scale).toFixed(2),
  fullSize:planes.filter(p=>p.scale<=scale).map(p=>p.k).join(' '),
  meanCenters:(legal/bases).toFixed(1),basesWithoutSite:empty}
}))
