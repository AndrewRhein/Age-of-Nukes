// Source-only QA fixture: actual generated World preview terrain, real
// existing original fantasy visual event radii/duration, no simulation
// commands or edits to a game, scenario file or player state.
import {World} from '../engine/sim.mjs'
import {scenarioRoom,canonicalScenario} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {SPELLS,EVENT_TIME,CHANNEL} from '../engine/invocation.mjs'
import {createHash} from 'node:crypto'
const allowed=['river-valley-classic','balanced-two-townships']
const choose=(preview,water,radius=4)=>{
 const n=preview.n,terrain=Buffer.from(preview.preview,'base64')
 const match=(x,y)=>(terrain[x+y*n]<128)===water
 const inside=(x,y,r)=>{for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(dx*dx+dy*dy<=r*r&&!match(x+dx,y+dy))return false;return true}
 let best=null
 for(let y=15;y<n-15;y+=2)for(let x=15;x<n-15;x+=2){
  if(!inside(x,y,radius+1))continue
  // Prefer a genuine shore transition in the wider crop, but preserve
  // an actual pure land/water area beneath the whole visual range.
  let other=0
  for(let dy=-12;dy<=12;dy+=2)for(let dx=-12;dx<=12;dx+=2)if(!match(x+dx,y+dy))other++
  if(!best||other>best.other)best={x:x+.5,y:y+.5,other}
 }
 return best&&[best.x,best.y]
}
let result
for(const id of allowed){
 const scenario=scenarioTemplate(id).scenario
 // Generated ordinary template, not a hand-drawn background. A wider
 // coastal map is an exact validated built-in choice if the river is narrow.
 for(const map of [scenario.template.map,'sapphire-coast','islands']){
  const doc=structuredClone(scenario)
  if(map!==doc.template.map){
   doc.template.map=map;doc.template.kind='generated';doc.template.opening='standard';doc.template.fairStarts=false
   doc.terrain=[];doc.resources=[];doc.removals=[];doc.sites=[];doc.units=[];if(doc.version===4)doc.berths=[]
   for(const seat of doc.seats)seat.start=null
  }
  try{
   const canonical=canonicalScenario(doc)
   const w=new World(scenarioRoom(canonical.canonical,{watch:true}))
   const preview=scenarioPreview(w)
   const land=choose(preview,false),water=choose(preview,true)
   if(!land||!water)continue
   result={format:'aon-vfx-terrain-fixture',version:1,source:'Actual generated opening World raster, not a rendered gameplay screenshot',scenarioHash:canonical.hash,mapId:map,map:preview.map,seed:preview.seed,biome:preview.biome,n:preview.n,terrain:preview.preview,terrainSha256:createHash('sha256').update(Buffer.from(preview.preview,'base64')).digest('hex'),land,water,invoker:Object.entries(SPELLS).map(([key,s])=>({key,name:s.name,radius:s.radius,water:!!s.water,durationTicks:EVENT_TIME})),gameTicksPerSecond:10,channelTicks:CHANNEL}
   break
  }catch{}
 }
 if(result)break
}
if(!result)throw Error('No actual map has a sufficiently wide land/water area for this preview.')
console.log(JSON.stringify(result))
