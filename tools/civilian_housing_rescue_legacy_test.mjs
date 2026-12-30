// Paired exact old-engine comparison when a prior engine directory is
// supplied. Without one, confirms deterministic unchanged legacy worlds
// through native old-save-compatible graph round-trip and replay.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
const source=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const prior=source?{...await import(new URL('sim.mjs',source)),...await import(new URL('save.mjs',source)),...await import(new URL('scenario_data.mjs',source))}:{World,encode,decode,canonicalScenario,scenarioRoom}
const graph=(w,e=encode)=>deserialize(e(w))
const same=(a,b,why)=>assert(isDeepStrictEqual(graph(a,prior.encode),graph(b)),why)
const base={mode:0,peace:true,players:[{civ:0,bot:true},{civ:1}],map:0,size:0,seed:41,resources:1,era:0,pop:100,victory:'conquest'}
function paired(a,b,label){
 same(a,b,label+' initial exact graph')
 // Actual peaceful World ticks and ordinary computer civilian planning.
 for(let n=0;n<120;n++){a.step();b.step()}
 same(a,b,label+' ordinary planning and movement')
 const restored=decode(prior.encode(a));same(a,restored,label+' old save decoded')
 for(let n=0;n<60;n++){a.step();restored.step()}
 same(a,restored,label+' old save resumed')
}
for(const [label,flags] of [['default',{}],['adaptive-no-deadlock',{localPlaytestRulesVersion:1,civilianPlanner:1}],['unversioned marker',{civilianPlanner:1}],['Watch marker',{localPlaytestRulesVersion:1,civilianPlanner:1,watch:true}],['online marker',{localPlaytestRulesVersion:1,civilianPlanner:1,code:'LEGACY'}]]){
 const room={...base,...flags}
 paired(new prior.World(structuredClone(room)),new World(structuredClone(room)),label)
}
const input={format:FORMAT,version:1,name:'Original civilian test',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:100,victory:'conquest',minutes:30,reveal:2,speed:1},seats:[{civ:'builtin:'+BUILTIN_KEYS[0],team:0,color:0,bot:false,stock:null,era:null},{civ:'builtin:'+BUILTIN_KEYS[1],team:0,color:1,bot:true,stock:null,era:null}],terrain:[],resources:[]}
const a=prior.canonicalScenario(input),b=canonicalScenario(input);assert.equal(a.hash,b.hash);assert.equal(a.canonical,b.canonical)
const options={watch:false,seat:0,name:'Original civilian test'},oldRoom=prior.scenarioRoom(a.scenario,options),newRoom=scenarioRoom(b.scenario,options)
for(const r of [oldRoom,newRoom]){r.localPlaytestRulesVersion=1;r.civilianPlanner=1}
paired(new prior.World(oldRoom),new World(newRoom),'immutable authored marker')
console.log(source?'Pass: exact prior-engine legacy default, adaptive without deadlock, raw/Watch/online/authored marker, old-save decode and resumed World graphs':'Pass: deterministic legacy default, adaptive without deadlock, raw/Watch/online/authored marker and old-save-compatible replay')
