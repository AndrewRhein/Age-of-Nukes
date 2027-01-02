import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {configureScenarioTemplate} from '../engine/scenario_template_config.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'

// Reuse the existing legal dense civilian setup, then build separate actual
// validated Worlds for metadata-only, worker-only and true raster edits.
const tmp=mkdtempSync(join(tmpdir(),'aon-thumbnail-'))
let src
try{
 const file=join(tmp,'rows.json')
 execFileSync(process.execPath,[fileURLToPath(new URL('./scenario_relocation_context_fixture.mjs',import.meta.url)),file],{stdio:'inherit'})
 src=JSON.parse(readFileSync(file))
}finally{rmSync(tmp,{recursive:true,force:true})}

function actual(doc){
 const q=canonicalScenario(doc),w=new World(scenarioRoom(q.scenario,{watch:true}))
 return {scenario:q.scenario,canonical:q.canonical,hash:q.hash,preview:scenarioPreview(w,true)}
}
const output={}
for(const k of ['small','large']){
 const b=src[k],doc=structuredClone(b.scenario)
 doc.name+=' revised metadata'
 output[k+'Meta']={before:b,after:actual(doc)}
 doc.units.shift()
 output[k+'Worker']={before:b,after:actual(doc)}
}
for(const [key,size] of [['large','colossal'],['small','small']]){
 const doc=structuredClone(configureScenarioTemplate('blank-city-canvas',{size}).scenario)
 doc.version=7;doc.surfaces=[];doc.berths??=[]
 doc.sites=(doc.sites??[]).map(r=>[...r.slice(0,4),r[4]??0])
 doc.units=(doc.units??[]).map(r=>[...r.slice(0,4),r[4]??null])
 const base=actual(doc),n=base.preview.n
 const mask=Buffer.from(base.preview.editMask,'base64'),raw=Buffer.from(base.preview.preview,'base64')
 const dense=structuredClone(doc);dense.terrain=[];dense.surfaces=Array.from({length:n},(_,y)=>[0,y,n,'snow'])
 for(let y=Math.floor(n*.35);y<Math.floor(n*.60);y++){
  let x=1
  while(x<n-1){
   if(!mask[x+y*n]||raw[x+y*n]<128){x++;continue}
   let start=x;while(x<n-1&&mask[x+y*n]&&raw[x+y*n]>=128)x++
   dense.terrain.push([start,y,x-start,'water'])
  }
 }
 output[key+'Dense']={before:base,after:actual(dense)}
 if(key==='large'){
  const sparse=structuredClone(doc),index=mask.findIndex((v,i)=>v&&raw[i]>=128)
  assert(index>=0)
  sparse.terrain=[[index%n,Math.floor(index/n),1,'water']]
  sparse.surfaces=[[index%n,Math.floor(index/n),1,'grass']]
  output.largeSparse={before:base,after:actual(sparse)}
 }
}
writeFileSync(process.argv[2]||'.scenario-thumbnail.json',JSON.stringify(output))
