import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,canonicalScenarioTriggers,scenarioRoom,scenarioAnnouncement,announcedHash,hashPrefix,surfaceBytes,VERSION7} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioLint} from '../engine/scenario_lint.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {canonicalTriggers,validScenarioTriggerProgress,report,advance,FLOW_VERSION,FLOW_LIMITS} from '../engine/scenario_triggers.mjs'
const copy=structuredClone,start={kind:'start'},timer=ticks=>({kind:'timer',ticks}),enable=(trigger,enabled)=>({kind:'setTriggerEnabled',trigger,enabled})
const msg=(title,audience='all')=>({kind:'message',audience,title,text:'Civilian scenario update'})
const objective=(id,audience='all')=>({id,audience,title:id}),complete=objective=>({kind:'complete',objective})
const trigger=(id,when,effects,initiallyEnabled=true,maxFires=1,cooldownTicks=0)=>({id,name:id,initiallyEnabled,maxFires,cooldownTicks,when,effects})
const doc=(triggers,objectives=[],regions=[])=>({format:'age-of-nukes-scenario-triggers',version:FLOW_VERSION,regions,objectives,triggers})
const scenario=d=>{const s=scenarioTemplate('balanced-two-townships').scenario;s.version=VERSION7;s.sites=s.sites.map(r=>[...r,0]);s.units=s.units.map(r=>[...r,null]);s.berths=[];s.surfaces=[];s.triggers=d;return s}
const validate=d=>canonicalTriggers(JSON.stringify(d),2,{allowRegions:true,allowFlow:true,mapEdge:184})
const base=doc([trigger('a',[start],[enable('later',true)]),trigger('later',[timer(1)],[msg('Pulse')],false,2,100)])
assert.equal(validate(base).document.triggers[1].initiallyEnabled,false)
assert.throws(()=>canonicalTriggers(JSON.stringify(base),2,{allowRegions:true,mapEdge:184}),/unsupported/)
for(const v of [2,3,4,5,6])assert.throws(()=>canonicalScenarioTriggers(JSON.stringify(base),2,v,184),/unsupported/)
assert.equal(canonicalScenarioTriggers(JSON.stringify(base),2,7,184).hash,validate(base).hash)
const invalid=(f,re)=>{const d=copy(base);f(d);assert.throws(()=>validate(d),re)}
invalid(d=>d.triggers[0].effects[0].trigger='missing',/unknown trigger/)
invalid(d=>d.triggers[0].effects[0].enabled=1,/boolean/)
invalid(d=>d.triggers[1].id='a',/duplicate ID/)
invalid(d=>d.triggers[0].initiallyEnabled=false,/start must/)
invalid(d=>{d.triggers[0].maxFires=2;d.triggers[0].cooldownTicks=100},/start must/)
invalid(d=>d.triggers[1].maxFires=9,/integer/)
invalid(d=>d.triggers[1].cooldownTicks=99,/integer/)
invalid(d=>d.triggers[0].cooldownTicks=100,/integer/)
invalid(d=>d.triggers[0].initiallyEnabled='true',/boolean/)
invalid(d=>d.triggers[1].effects=[{kind:'grant',seat:0,resource:'food',amount:1}],/repeat effects/)
invalid(d=>d.triggers[1].effects=[{kind:'victory',seat:0}],/repeat effects/)
invalid(d=>d.triggers[1].effects=[{kind:'script',code:'text'}],/repeat effects/)
assert.throws(()=>validate(doc(Array.from({length:9},(_,i)=>trigger('t'+i,[timer(1)],[msg('a'),msg('b'),msg('c'),msg('d')],true,8,100)))),/executed effect budget/)
const legacy={format:base.format,version:3,regions:[],objectives:[],triggers:[{id:'a',name:'a',when:[start],effects:[enable('a',true)]}]}
assert.throws(()=>canonicalTriggers(JSON.stringify(legacy),2,{allowRegions:true,mapEdge:184}),/unknown effect/)
const s=scenario(base),canonical=canonicalScenario(s)
assert.equal(canonical.scenario.version,7);assert.equal(canonicalScenario(canonical.canonical).hash,canonical.hash)
const withAppearance=copy(s);withAppearance.surfaces=[[10,10,2,'snow']];const surface=canonicalScenario(withAppearance)
assert.equal(surfaceBytes(surface.scenario,surface.n)[10+10*surface.n],4)
assert.equal(announcedHash(['Host: '+scenarioAnnouncement(canonical.hash,7)],hashPrefix(canonical.hash),7),canonical.hash)
const renamed=applyScenario(canonical.canonical,canonical.hash,[{op:'rename_trigger',from:'later',to:'renamed'}])
assert.equal(renamed.scenario.triggers.triggers[0].effects[0].trigger,'renamed');assert.equal(renamed.scenario.triggers.triggers[1].id,'renamed')
assert.equal(applyScenario(renamed.canonical,renamed.hash,[{op:'rename_trigger',from:'renamed',to:'later'}]).canonical,canonical.canonical)
assert.throws(()=>applyScenario(canonical.canonical,canonical.hash,[{op:'rename_trigger',from:'a',to:'later'}]),/already exists/)
const port=applyScenario(canonical.canonical,canonical.hash,[{op:'append_trigger_rows',version:4,objectives:[],regions:[],triggers:[trigger('new',[timer(1)],[enable('later',false)])]}])
assert.equal(port.scenario.triggers.triggers.length,3)
const unreachable=scenario(doc([trigger('off_a',[timer(1)],[enable('off_b',true)],false),trigger('off_b',[timer(1)],[enable('off_a',true)],false)]))
const lintRoom=scenarioRoom(unreachable,{server:{code:'FLOW-LINT',start:1000},members:[{name:'One'},{name:'Two'}],seat:0})
assert.deepEqual(scenarioLint(new World(lintRoom)).issues.filter(i=>i.code==='trigger-never-enabled').map(i=>i.details?.triggerId).length,2)
console.log('Pass: V7 exact canonical, V4-only gate, named forward references, strict bounded policy, rename/append/inverse, V6 appearance inheritance')
const opening=scenario(doc([trigger('noop',[timer(99999)],[msg('noop')])]))
const worker=opening.units.find(r=>r[0]===0&&r[1]==='worker')
assert(worker)
const region={id:'yard',name:'Yard',x:worker[2],y:worker[3],width:1,height:1}
const dwell={kind:'civilianRegion',seat:0,region:'yard',unit:'worker',atLeast:1,holdTicks:3}
const story=doc([
 trigger('boot',[start],[enable('pulse',true),enable('dwell',true)]),
 trigger('pulse',[timer(1)],[msg('Pulse',0)],false,3,100),
 trigger('dwell',[dwell],[complete('arrival'),msg('Dwell')],false,2,100),
 trigger('stop_dwell',[timer(3)],[enable('dwell',false)]),
 trigger('resume_dwell',[timer(4)],[enable('dwell',true)]),
 trigger('follow',[{kind:'objectiveComplete',objective:'arrival'}],[msg('Next tick')]),
 trigger('off50',[timer(50)],[enable('pulse',false)]),
 trigger('on50',[timer(50)],[enable('pulse',true)]),
 trigger('off102',[timer(102)],[enable('pulse',false)]),
 trigger('on103',[timer(103)],[enable('pulse',true)]),
 trigger('revive_exhausted',[timer(203)],[enable('pulse',true)]),
], [objective('arrival',0)], [region])
const room=scenarioRoom(scenario(story),{server:{code:'FLOW-TEST',start:1000},members:[{name:'One'},{name:'Two'}],seat:0})
const a=new World(copy(room)),b=new World(copy(room))
const valid=w=>assert(validScenarioTriggerProgress(w.scenarioTriggers,w.tick,w.players.length),'actual checkpoint progress invalid at '+w.tick)
const graph=w=>deserialize(encode(clone(w)))
assert.equal(scenarioPreview(a).authoredRegions.length,1);valid(a)
const step=w=>{w.step();valid(w);const before=copy(w.scenarioTriggers);advance(w);assert.deepEqual(w.scenarioTriggers,before,'duplicate tick advance changed state')}
const until=(w,t)=>{while(w.tick<t)step(w)}
until(a,3);assert.deepEqual(a.scenarioTriggers.fired.map(x=>[x.id,x.tick]),[['boot',1],['pulse',2],['stop_dwell',3]])
const dwellIndex=story.triggers.findIndex(x=>x.id==='dwell')
assert.equal(a.scenarioTriggers.regionHolds[dwellIndex][0],0,'disable did not reset dwell')
const checkpoint=Buffer.from(encode(a)),immutable=Buffer.from(checkpoint),resumed=decode(Buffer.from(checkpoint));valid(resumed)
until(a,204);until(resumed,204);until(b,204)
assert.deepEqual(graph(a),graph(resumed));assert.deepEqual(graph(a),graph(b))
const fired=a.scenarioTriggers.fired
assert.deepEqual(fired.filter(f=>f.id==='pulse').map(f=>f.tick),[2,102,202])
assert.deepEqual(fired.filter(f=>f.id==='dwell').map(f=>f.tick),[7,109])
assert.equal(fired.find(f=>f.id==='follow').tick,8)
assert.equal(report(a,0).messages.filter(m=>m.title==='Pulse').length,3);assert.equal(report(a,1).messages.filter(m=>m.title==='Pulse').length,0)
assert.equal(report(a,0).objectives[0].completedAt,7);assert.equal(report(a,1).objectives.length,0)
assert(!Object.hasOwn(report(a,0),'flow')&&!Object.hasOwn(report(a,0),'fired'))
for(const mutate of [
 s=>s.flow[1].count++,s=>s.flow[1].enabled=false,s=>s.flow[1].nextTick=0,
 s=>s.fired.push({id:'pulse',tick:204}),s=>s.fired[1].tick=1,
 s=>s.regionHolds[dwellIndex][0]=1,s=>s.messages.push({audience:'all',title:'Forged',text:'x',tick:204}),
 s=>s.completed[0].tick=1,s=>s.granted[0][0]=1,s=>s.lastTick=205
]){const x=copy(a.scenarioTriggers);mutate(x);assert(!validScenarioTriggerProgress(x,a.tick,2))}
assert.deepEqual(checkpoint,immutable)
console.log('Pass: actual World next-tick activation, ordered conflicts, disabled dwell reset, cooldown+dwell before repeat, finite exhaustion, audience privacy, exact cloned independent/save-resumed World and strict checkpoint rejection')
// The occurrence log must not claim a dependency fired in the same tick
// as its prerequisite. Recompute all redundant log/state fields so the
// forged checkpoint fails specifically on the prior-tick condition.
const forged=copy(a.scenarioTriggers),followIndex=story.triggers.findIndex(t=>t.id==='follow')
forged.fired.find(f=>f.id==='follow').tick=7
forged.messages.find(m=>m.title==='Next tick').tick=7
forged.flow[followIndex].nextTick=7
assert(!validScenarioTriggerProgress(forged,a.tick,2),'Prior-tick objective readiness is mandatory for checkpoint occurrences')
// Existing one-shot scenario outcome remains supported; its trigger IDs
// follow the same authored occurrence ordering, not an arbitrary saved list.
const outcomeStory=doc([trigger('one',[start],[{kind:'victory',seat:0}]),trigger('two',[start],[{kind:'victory',seat:0}])])
const outcomeRoom=scenarioRoom(scenario(outcomeStory),{server:{code:'FLOW-OUTCOME',start:1000},members:[{name:'One'},{name:'Two'}],seat:0})
const winner=new World(outcomeRoom);winner.step()
assert.deepEqual(winner.scenarioTriggers.outcome.triggers,['one','two']);assert(validScenarioTriggerProgress(winner.scenarioTriggers,winner.tick,2))
const wrongOrder=copy(winner.scenarioTriggers);wrongOrder.outcome.triggers.reverse()
assert(!validScenarioTriggerProgress(wrongOrder,winner.tick,2),'Checkpoint reordered outcome trigger list')
console.log('Pass: V4 checkpoint enforces prior-tick objective prerequisites and exact authored one-shot outcome order')
