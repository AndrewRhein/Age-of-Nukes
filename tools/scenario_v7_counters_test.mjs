import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {encode,decode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {clone} from '../engine/clone.mjs'
import {canonicalScenario,canonicalScenarioTriggers,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {prepareScenarioComparison,scenarioRevisionSnapshot,compareScenarioRevisions} from '../engine/scenario_compare.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
import {canonicalTriggers,validScenarioTriggerProgress,report,advance} from '../engine/scenario_triggers.mjs'
const copy=structuredClone, timer=ticks=>({kind:'timer',ticks}),start={kind:'start'}
const compare=(counter,operator,value)=>({kind:'counterCompare',counter,operator,value})
const set=(counter,value)=>({kind:'setCounter',counter,value}),add=(counter,delta)=>({kind:'addCounter',counter,delta})
const msg=(title,audience='all')=>({kind:'message',audience,title,text:'Civilian event'})
const trigger=(id,when,effects,maxFires=1,cooldownTicks=0)=>({id,name:id,initiallyEnabled:true,maxFires,cooldownTicks,when,effects})
const doc=(counters,triggers,objectives=[],regions=[])=>({format:'age-of-nukes-scenario-triggers',version:4,regions,...counters?{counters}:{},objectives,triggers})
const scenario=d=>{const s=scenarioTemplate('balanced-two-townships').scenario;s.version=7;s.sites=s.sites.map(r=>[...r,0]);s.units=s.units.map(r=>[...r,null]);s.berths=[];s.surfaces=[];s.triggers=d;return s}
const check=d=>canonicalTriggers(JSON.stringify(d),2,{allowFlow:true,allowRegions:true,mapEdge:184})
const c=(id,initial)=>({id,name:id,initial})
const declarations=[c('score',0),c('flag',0),c('lower',-999999),c('upper',999999)]
const story=doc(declarations,[
 trigger('opening',[start],[set('flag',1),add('score',10),add('upper',5),add('lower',-5)]),
 trigger('simultaneous_old',[compare('flag','eq',0)],[msg('Old state')]),
 trigger('newstate',[compare('flag','eq',1)],[msg('New state',0),set('score',20)]),
 trigger('ordered',[timer(2)],[add('score',3),add('upper',-1),add('lower',1)]),
 trigger('pulse',[compare('score','gte',20)],[add('score',1)],3,100),
 trigger('phase',[compare('score','gte',24),compare('lower','lte',-999999)],[{kind:'complete',objective:'done'}]),
], [{id:'done',title:'Done',audience:0}])
const canonical=check(story)
assert.deepEqual(canonical.document.counters.map(x=>x.id),['flag','lower','score','upper'])
assert.equal(check(canonical.document).canonical,canonical.canonical)
const invalid=(mut,re)=>{const x=copy(story);mut(x);assert.throws(()=>check(x),re)}
invalid(x=>x.counters=[],/1–16/)
invalid(x=>x.counters.push(c('flag',0)),/duplicate ID/)
invalid(x=>x.counters[0].initial=1.2,/integer/)
invalid(x=>x.counters[0].initial=1000001,/integer/)
invalid(x=>x.counters[0].unexpected=1,/unknown field/)
invalid(x=>x.counters=Array.from({length:17},(_,i)=>c('c'+i,0)),/1–16/)
invalid(x=>delete x.counters,/require declared/)
invalid(x=>x.triggers[1].when[0].counter='missing',/unknown counter/)
invalid(x=>x.triggers[1].when[0].operator='expr',/eq, gte or lte/)
invalid(x=>x.triggers[0].effects[0].value=NaN,/integer/)
invalid(x=>x.triggers[0].effects[0].value=1.1,/integer/)
invalid(x=>x.triggers[0].effects[0].value=1000001,/integer/)
invalid(x=>x.triggers[0].effects[0].counter='missing',/unknown counter/)
invalid(x=>x.triggers[1].effects=[{kind:'grant',seat:0,resource:'food',amount:1}],/counter-related/)
invalid(x=>x.triggers[0].effects=[set('flag',1),{kind:'victory',seat:0}],/counter-related/)
for(const v of [2,3,4,5,6])assert.throws(()=>canonicalScenarioTriggers(JSON.stringify(story),2,v,184),/unsupported/)
const s=canonicalScenario(scenario(story))
const renamed=applyScenario(s.canonical,s.hash,[{op:'rename_counter',from:'flag',to:'phase_flag'}])
assert.equal(renamed.scenario.triggers.triggers[0].effects[0].counter,'phase_flag')
assert.equal(renamed.scenario.triggers.triggers[1].when[0].counter,'phase_flag')
assert.equal(applyScenario(renamed.canonical,renamed.hash,[{op:'rename_counter',from:'phase_flag',to:'flag'}]).canonical,s.canonical)
assert.throws(()=>applyScenario(s.canonical,s.hash,[{op:'rename_counter',from:'flag',to:'score'}]),/already exists/)
const appended=applyScenario(s.canonical,s.hash,[{op:'append_trigger_rows',version:4,objectives:[],regions:[],counters:[c('extra',3)],triggers:[trigger('extra_event',[compare('extra','eq',3)],[add('score',2)])]}])
assert.equal(appended.scenario.triggers.counters.length,5)
assert.throws(()=>applyScenario(s.canonical,s.hash,[{op:'append_trigger_rows',version:4,objectives:[],regions:[],counters:[c('score',3)],triggers:[trigger('extra_event',[compare('extra','eq',3)],[add('score',2)])]}]),/duplicate ID/)
const plain=doc(null,[trigger('old',[start],[msg('Old')])]);assert(!Object.hasOwn(check(plain).document,'counters'))
const room=d=>scenarioRoom(scenario(d),{server:{code:'COUNTER-QA',start:1000},members:[{name:'One'},{name:'Two'}],seat:0})
const legacy=new World(room(plain));legacy.step();assert(!Object.hasOwn(legacy.scenarioTriggers,'counters'))
assert(!Object.hasOwn(report(legacy,0),'counters'))
const a=new World(room(story)),b=new World(room(story))
const valid=w=>assert(validScenarioTriggerProgress(w.scenarioTriggers,w.tick,2),'invalid actual progress '+w.tick)
const step=w=>{w.step();valid(w);const prior=copy(w.scenarioTriggers);advance(w);assert.deepEqual(w.scenarioTriggers,prior)}
const until=(w,t)=>{while(w.tick<t)step(w)}
const state=w=>Object.fromEntries(w.scenarioTriggers.document.counters.map((d,i)=>[d.id,w.scenarioTriggers.counters[i]]))
valid(a);until(a,1)
assert.deepEqual(state(a),{flag:1,lower:-1000000,score:10,upper:1000000})
assert.deepEqual(a.scenarioTriggers.fired.map(x=>[x.id,x.tick]),[['opening',1],['simultaneous_old',1]])
until(a,2)
assert.deepEqual(state(a),{flag:1,lower:-999999,score:23,upper:999999})
assert.equal(a.scenarioTriggers.fired.find(f=>f.id==='newstate').tick,2)
assert(!a.scenarioTriggers.fired.some(f=>f.id==='pulse'))
until(a,3);assert.equal(state(a).score,24)
until(a,4);assert.equal(a.scenarioTriggers.completed[0].tick,4)
const forged=copy(a.scenarioTriggers);forged.fired.find(f=>f.id==='phase').tick=3;forged.completed[0].tick=3;forged.flow[5].nextTick=3
assert(!validScenarioTriggerProgress(forged,a.tick,2),'checkpoint accepted same-tick compare after write')
const saved=Buffer.from(encode(a)),resumed=decode(Buffer.from(saved));valid(resumed)
until(a,205);until(resumed,205);until(b,205)
assert.deepEqual(deserialize(encode(clone(a))),deserialize(encode(clone(resumed))));assert.deepEqual(deserialize(encode(clone(a))),deserialize(encode(clone(b))))
assert.deepEqual(a.scenarioTriggers.fired.filter(f=>f.id==='pulse').map(f=>f.tick),[3,103,203])
assert.equal(state(a).score,26)
for(const mutate of [s=>s.counters[2]++,s=>delete s.counters,s=>s.counters.push(0),s=>s.counters[0]='1',s=>s.counters[2]=1000001]){
 const x=copy(a.scenarioTriggers);mutate(x);assert(!validScenarioTriggerProgress(x,a.tick,2))
}
// V8 checkpoints can retain sparse arrays whose length is unchanged.
const rejectHole=(saved,tick,field,index,nested=null)=>{
 const x=copy(saved),row=nested===null?x[field]:x[field][nested],n=row.length
 assert(n>index&&Object.hasOwn(row,index),'fixture must contain the saved own index')
 delete row[index];assert.equal(row.length,n);assert(!Object.hasOwn(row,index))
 assert(!validScenarioTriggerProgress(x,tick,2),'checkpoint accepted sparse '+field)
 // An unrelated own property must not hide the missing authoritative index.
 row.unrelated=0;assert(!validScenarioTriggerProgress(x,tick,2),'checkpoint accepted disguised sparse '+field)
}
for(const [field,index,nested] of [['counters',2,null],['flow',1,null],['messages',0,null],['completed',0,null],['granted',0,null],['granted',3,1]])rejectHole(a.scenarioTriggers,a.tick,field,index,nested)
const inherited=copy(a.scenarioTriggers),inheritedValues=inherited.counters;delete inherited.counters
Object.setPrototypeOf(inherited,{counters:inheritedValues})
assert(!validScenarioTriggerProgress(inherited,a.tick,2),'checkpoint accepted inherited counter array')
assert(validScenarioTriggerProgress(legacy.scenarioTriggers,legacy.tick,2),'legacy no-counter V7 progress rejected')
assert(!Object.hasOwn(legacy.scenarioTriggers,'counters'))
rejectHole(legacy.scenarioTriggers,legacy.tick,'flow',0)
rejectHole(legacy.scenarioTriggers,legacy.tick,'messages',0)
rejectHole(legacy.scenarioTriggers,legacy.tick,'granted',0)
const phantom=copy(legacy.scenarioTriggers);phantom.counters=[]
assert(!validScenarioTriggerProgress(phantom,legacy.tick,2),'absent counter state accepted phantom field')
console.log('Pass: actual saved V7 counter and no-counter flow reject sparse own-index/length-preserving checkpoint forgeries')
for(const seat of [0,1]){const r=report(a,seat);assert(!Object.hasOwn(r,'counters')&&!Object.hasOwn(r,'flow')&&!Object.hasOwn(r,'fired'));assert.equal(r.messages.some(x=>x.title==='New state'),seat===0);assert.equal(r.objectives.length,seat===0?1:0)}
console.log('Pass: bounded V7 counters, canonical namespace, atomic rename/append, ordered saturation, prior-tick readiness, repeat, exact save/clone, strict checkpoint and report privacy')

const worker=scenario(plain).units.find(r=>r[0]===0&&r[1]==='worker')
assert(worker)
const region={id:'yard',name:'Yard',x:worker[2],y:worker[3],width:1,height:1}
const regionStory=doc([c('gate',0)],[trigger('boot',[start],[set('gate',1)]),
 trigger('dwell',[compare('gate','eq',1),{kind:'civilianRegion',seat:0,region:'yard',unit:'worker',atLeast:1,holdTicks:3}],[msg('Dwell')]),
 trigger('interrupt',[timer(3)],[set('gate',0)]),trigger('resume',[timer(5)],[set('gate',1)])],[],[region])
const z=new World(room(regionStory));until(z,4);assert.equal(z.scenarioTriggers.regionHolds[1][1],0)
until(z,8);assert.equal(z.scenarioTriggers.fired.find(f=>f.id==='dwell').tick,8)
const before=canonicalScenario(scenario(plain)),after=canonicalScenario(scenario(story))
const prepared=prepareScenarioComparison(before.canonical,after.canonical,before.hash,after.hash)
const left=scenarioRevisionSnapshot(new World(room(plain))),right=scenarioRevisionSnapshot(new World(room(story)))
const cmp=compareScenarioRevisions(prepared,left,right)
assert.equal(cmp.summary.counterChanges,4);assert.equal(cmp.counters.added,4)
const oldCompare=compareScenarioRevisions(prepareScenarioComparison(before.canonical,before.canonical,before.hash,before.hash),left,left)
assert(!Object.hasOwn(oldCompare,'counters'));assert(!Object.hasOwn(oldCompare.summary,'counterChanges'))
console.log('Pass: actual counter guard resets civilian dwell; conditional compare exact declaration changes, no absent report shape changes')
