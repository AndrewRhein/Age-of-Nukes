// Optional development check against the exact pre-V6 backend checkout.
// Both engines are imported separately and produce actual immutable saved
// World graphs. Not a substitute for the separate actual relay peer tests.
import assert from 'node:assert/strict'
import {scenarioV5RegionFixture} from './scenario_v5_peer_cases.mjs'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const oldPath=process.argv[2]||process.env.AON_SCENARIO_LEGACY_BACKEND
assert(oldPath,'Supply exact pre-V6 backend checkout')
const newPath=fileURLToPath(new URL('..',import.meta.url))
async function api(base){
 const load=name=>import(pathToFileURL(join(resolve(base),'engine',name+'.mjs')).href)
 const [data,templates,sim,world,save,triggers]=await Promise.all(['scenario_data','scenario_templates','sim','scenario_world','save','scenario_triggers'].map(load))
 return {data,templates,sim,world,save,triggers}
}
const a=await api(oldPath),b=await api(newPath),old=a.templates.scenarioTemplates(),next=b.templates.scenarioTemplates()
assert.deepEqual(next,old)
const check=(left,right,label)=>{
 assert(isDeepStrictEqual(deserialize(a.save.encode(left)),deserialize(b.save.encode(right))),label+' decoded World graphs differ')
}
const scenarios=old.map(info=>a.templates.scenarioTemplate(info.id).scenario)
const nested=structuredClone(scenarios.find(s=>s.name==='Community prosperity'))
nested.version=4;nested.sites=nested.sites.map(r=>[...r,0]);nested.units=nested.units.map(r=>[...r,null]);nested.berths=[]
scenarios.push(nested)
const v3=structuredClone(nested);v3.version=3;delete v3.berths;v3.sites=v3.sites.map(r=>r.slice(0,4));scenarios.push(v3)
scenarios.push(scenarioV5RegionFixture())
for(const s of scenarios){
 const oldCanonical=a.data.canonicalScenario(s),newCanonical=b.data.canonicalScenario(s)
 assert.equal(newCanonical.canonical,oldCanonical.canonical);assert.equal(newCanonical.hash,oldCanonical.hash)
 const x=new a.sim.World(a.data.scenarioRoom(oldCanonical.canonical,{watch:true})),y=new b.sim.World(b.data.scenarioRoom(newCanonical.canonical,{watch:true}))
 assert.deepEqual(a.world.scenarioPreview(x),b.world.scenarioPreview(y));check(x,y,s.name+' opening')
 for(let i=0;i<25;i++){x.step();y.step()}
 check(x,y,s.name+' tick25');assert.deepEqual(a.triggers.report(x,0),b.triggers.report(y,0))
 if(s.version<5)assert(!Object.hasOwn(y.scenarioTriggers??{},'regionHolds'))
 console.log('Pass exact pre-V6 V'+s.version+' '+s.name+' canonical SHA/preview/decoded opening and tick25 World')
}
const room={map:12,size:0,mode:0,seed:1197,peace:true,hard:false,watch:true,players:[{name:'First',civ:0,team:0,color:0,bot:true},{name:'Second',civ:1,team:0,color:1,bot:true}],resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1}
const x=new a.sim.World(structuredClone(room)),y=new b.sim.World(structuredClone(room));check(x,y,'ordinary opening')
for(let i=0;i<25;i++){x.step();y.step()}check(x,y,'ordinary tick25')
console.log('Pass exact pre-V6 ordinary same-seed decoded World opening/tick25; no dormant state')
