import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {World} from '../engine/sim.mjs'
import {scenarioRoom} from '../engine/scenario_data.mjs'
import {configureScenarioTemplate} from '../engine/scenario_template_config.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {prepareScenarioComparison,scenarioRevisionSnapshot,compareScenarioRevisions} from '../engine/scenario_compare.mjs'
const clone=structuredClone
function base(size){
 const s=clone(configureScenarioTemplate('blank-city-canvas',{size}).scenario)
 s.version=7;s.surfaces=[];s.berths??=[];s.sites=(s.sites??[]).map(r=>[...r.slice(0,4),r[4]??0])
 s.units=(s.units??[]).map(r=>[...r.slice(0,4),r[4]??null])
 return s
}
function prepare(a,b){
 const p=prepareScenarioComparison(a,b,undefined,undefined,8)
 const left=new World(scenarioRoom(p.before.canonical,{watch:true})),right=p.before.hash===p.after.hash?left:new World(scenarioRoom(p.after.canonical,{watch:true}))
 const l=scenarioRevisionSnapshot(left),r=p.before.hash===p.after.hash?l:scenarioRevisionSnapshot(right)
 const report=compareScenarioRevisions(p,l,r),preview=scenarioPreview(right)
 return {before:p.before.canonical,beforeHash:p.before.hash,after:p.after.canonical,afterHash:p.after.hash,preview,report}
}
function variants(size){
 const b=base(size),w=new World(scenarioRoom(b,{watch:true})),p=scenarioPreview(w),n=w.n,mask=Buffer.from(p.editMask,'base64'),raw=Buffer.from(p.preview,'base64')
 // Actual legal terrain runs in central stripe; avoid protected mask tiles
 // and existing authored deposits from the blank city template.
 const dense=clone(b);dense.terrain=[];dense.surfaces=Array.from({length:n},(_,y)=>[0,y,n,'snow'])
 for(let y=Math.floor(n*.35);y<Math.floor(n*.60);y++){
  let x=1
  while(x<n-1){
   if(!mask[x+y*n]||raw[x+y*n]<128){x++;continue}
   let start=x;while(x<n-1&&mask[x+y*n]&&raw[x+y*n]>=128)x++
   dense.terrain.push([start,y,x-start,'water'])
  }
 }
 const sparse=clone(b);let index=mask.findIndex((v,i)=>v&&raw[i]>=128)
 assert(index>=0);sparse.terrain=[[index%n,Math.floor(index/n),1,'water']];sparse.surfaces=[[index%n,Math.floor(index/n),1,'grass']]
 return {b,dense,sparse}
}
const small=variants('small'),large=variants('colossal')
const output={
 smallDense:prepare(small.b,small.dense),
 largeDense:prepare(large.b,large.dense),
 largeSparse:prepare(large.b,large.sparse),
 crossSize:prepare(large.dense,small.sparse),
 unchanged:prepare(large.b,large.b)
}
for(const [k,f] of Object.entries(output))console.log(k,f.preview.n,f.report.alignment.authoredEdge,f.report.terrain.mask.changedTiles,f.report.surfaces.mask.changedTiles,f.report.actual.terrain.mask?.changedTiles??'unaligned')
writeFileSync(process.argv[2]||'.scenario-compare-map.json',JSON.stringify(output))
