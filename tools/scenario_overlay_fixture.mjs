import {writeFileSync} from 'node:fs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {World} from '../engine/sim.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
const output={}
for(const size of ['small','colossal']){
 const s=structuredClone(scenarioTemplate('balanced-two-townships').scenario)
 s.template.size=size;s.template.fairStarts=false;s.version=7
 s.surfaces=[];s.berths=[];s.sites=s.sites.map(r=>[...r,0]);s.units=s.units.map(r=>[...r,null,0])
 const n=size==='small'?184:448
 for(const painted of [false,true]){
  const c=structuredClone(s)
  if(painted)c.surfaces=Array.from({length:n},(_,y)=>[0,y,n,'snow'])
  const q=canonicalScenario(c),w=new World(scenarioRoom(q.scenario,{watch:true}))
  output[size+'7'+(painted?'painted':'')]={scenario:q.scenario,preview:scenarioPreview(w,true),hash:q.hash}
  console.log(size,painted,w.n,q.scenario.surfaces.length)
 }
}
writeFileSync(process.argv[2]||'.scenario-overlay.json',JSON.stringify(output))
