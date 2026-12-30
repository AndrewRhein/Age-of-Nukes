// Legacy ordinary and immutable authored scenario Worlds must keep exactly
// their previous field behavior until a coordinated protocol rule change.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {FINITE_FARM_RULES} from '../engine/finite_farms.mjs'
const path=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):null
const old=path?{
 ...await import(new URL('sim.mjs',path)),
 ...await import(new URL('save.mjs',path)),
 ...await import(new URL('scenario_data.mjs',path))
}:{World,encode,decode,canonicalScenario,scenarioRoom}
const graph=(w,e=encode)=>deserialize(e(w))
const same=(a,b,label,e=old.encode)=>assert(isDeepStrictEqual(graph(a,e),graph(b)),label+' exact saved World graph')
const options={server:{code:'LEGACY-FIELD',start:1000},members:[{name:'One'},{name:'Two'}],seat:0}
const v1=()=>({format:FORMAT,version:1,name:'Original fields',template:{map:'sapphire-coast',size:'small',seed:42},rules:{level:0,resources:1,era:0,pop:200,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:2},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i],team:0,color:i,bot:false,stock:null,era:null})),terrain:[],resources:[]})
function fixture(v){
 if(v===1)return v1()
 const s=scenarioTemplate('balanced-two-townships').scenario
 s.version=v
 for(const [i,seat] of s.seats.entries()){
  const [x,y]=seat.start
  s.sites.push([i,'farm',x-1,y+10],[i,'field',x+4,y+12])
 }
 if(v>=3)s.units=s.units.map(r=>[...r,null])
 if(v>=4){s.sites=s.sites.map(r=>[...r,0]);s.berths=[]}
 return s
}
function oldFields(w){
 const fields=w.owned.filter(o=>o.k==='field')
 assert(fields.length>=2);assert(fields.every(f=>f.stock===Infinity&&!Object.hasOwn(f,'fieldCapacity')))
 return fields
}
function isolate(w){
 // Only existing civilians, resource sites and headquarters remain during
 // the test's actual labor/cargo steps; no combat orders or encounters.
 const keep=new Set(['worker','hq','home','farm','field'])
 const removed=w.owned.filter(o=>!keep.has(o.k))
 for(const o of removed){delete w.ids[o.id];if(o.b)w.footprint(o,j=>{if(w.block[j]===o.id)w.block[j]=0;if(w.fields[j]===o.id)w.fields[j]=0})}
 w.owned=w.owned.filter(o=>keep.has(o.k))
 const set=new Set(w.owned);w.objs=w.objs.filter(o=>o.i<0||set.has(o))
 w.wild=[];w.cliffs=[];w.layoutChanged();w.recount()
}
function order(w){
 for(const p of w.players){
  const f=w.owned.find(o=>o.i===p.id&&o.k==='field'),u=w.owned.find(o=>o.i===p.id&&o.k==='worker')
  assert(f&&u)
  w.command(p.id,{ids:[u.id],kind:'go',what:'line',x:Math.round(f.x*100),y:Math.round(f.y*100),target:f.id})
 }
}
function advance(a,b,n){for(let i=0;i<n;i++){a.step();b.step()}}
function compare(a,b,label){
 oldFields(a);oldFields(b);same(a,b,label+' opening')
 isolate(a);isolate(b);order(a);order(b)
 advance(a,b,60);same(a,b,label+' actual civilian labor')
 const bytes=old.encode(a),restored=decode(bytes)
 same(a,restored,label+' old saved bytes decoded by new rules')
 advance(a,restored,60);same(a,restored,label+' old save resumed')
 const replay=clone(b)
 advance(b,replay,60);same(b,replay,label+' existing replay clone',encode)
 oldFields(restored);oldFields(replay)
}
{
 const room={players:[{civ:0},{civ:1}],seed:301,map:0,size:0}
 compare(new old.World(structuredClone(room)),new World(structuredClone(room)),'ordinary no opt-in')
 const remote={...room,mode:0,code:'PROTOCOL-UNCHANGED',finiteFarmRules:FINITE_FARM_RULES,localPlaytestRulesVersion:1}
 compare(new old.World(structuredClone(remote)),new World(structuredClone(remote)),'online ordinary marker fail-closed')
 const raw={...room,mode:0,finiteFarmRules:FINITE_FARM_RULES}
 compare(new old.World(structuredClone(raw)),new World(structuredClone(raw)),'unversioned local marker fail-closed')
}
for(let v=1;v<=5;v++){
 const input=fixture(v),a=old.canonicalScenario(input),b=canonicalScenario(input)
 assert.equal(a.hash,b.hash);assert.equal(a.canonical,b.canonical)
 const r1=old.scenarioRoom(a.scenario,options),r2=scenarioRoom(b.scenario,options)
 // A deliberately attempted opt-in marker cannot change immutable authored
 // scenario gameplay, even when injected by an internal fixture.
 r1.finiteFarmRules=FINITE_FARM_RULES;r2.finiteFarmRules=FINITE_FARM_RULES
 r1.localPlaytestRulesVersion=1;r2.localPlaytestRulesVersion=1
 compare(new old.World(r1),new World(r2),'authored V'+v)
 console.log('Pass: immutable V'+v+' scenario canonical/hash, legacy fields, actual labor, old save and clone/replay graph')
}
console.log(path?'Pass: exact prior-engine ordinary and authored V1–V5 graph parity':'Pass: legacy ordinary and authored V1–V5 infinite field compatibility (use prior engine path for paired parity)')
