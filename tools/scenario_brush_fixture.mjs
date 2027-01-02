import {writeFileSync} from 'node:fs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {World} from '../engine/sim.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
const output={}
for(const size of ['small','colossal']){
 const s=structuredClone(scenarioTemplate('balanced-two-townships').scenario)
 s.template.size=size;s.template.fairStarts=false
 for(const v of [2,7]){
  const c=structuredClone(s);c.version=v
  if(v>=7){c.surfaces=[];c.berths=[];c.sites=c.sites.map(r=>[...r,0]);c.units=c.units.map(r=>[...r,null,0])}
  const q=canonicalScenario(c),w=new World(scenarioRoom(q.scenario,{watch:true}))
  output[size+v]={scenario:q.scenario,preview:scenarioPreview(w,true),hash:q.hash}
  console.log(size,v,w.n,q.scenario.sites.length,q.scenario.units.length)
 }
}
writeFileSync(process.argv[2]||'.scenario-brush.json',JSON.stringify(output))
