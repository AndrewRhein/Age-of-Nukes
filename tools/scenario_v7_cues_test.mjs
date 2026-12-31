import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {World} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {canonicalScenario,canonicalScenarioTriggers,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalTriggers,validScenarioTriggerProgress,report,advance} from '../engine/scenario_triggers.mjs'
import {applyScenario} from '../engine/scenario_transactions.mjs'
const copy=structuredClone, timer=ticks=>({kind:'timer',ticks}),start={kind:'start'}
const cue=(title,audience='all',region=null,durationTicks=30)=>({kind:'showCue',audience,title,text:'Civilian tutorial',durationTicks,region})
const tr=(id,when,effects,maxFires=1,cooldownTicks=0)=>({id,name:id,initiallyEnabled:true,maxFires,cooldownTicks,when,effects})
const doc=(triggers,regions=[])=>({format:'age-of-nukes-scenario-triggers',version:4,regions,objectives:[],triggers})
const scenario=d=>{const s=scenarioTemplate('balanced-two-townships').scenario;s.version=7;s.sites=s.sites.map(r=>[...r,0]);s.units=s.units.map(r=>[...r,null]);s.berths=[];s.surfaces=[];s.triggers=d;return s}
const check=d=>canonicalTriggers(JSON.stringify(d),2,{allowRegions:true,allowFlow:true,mapEdge:184})
const yard={id:'yard',name:'Town yard',x:30,y:30,width:4,height:4}
const story=doc([tr('boot',[start],[cue('Opening','all'),cue('Private cue',0,'yard',70)]),tr('repeat',[timer(2)],[cue('Reminder',1,'yard',10)],2,100)], [yard])
assert.equal(check(story).document.triggers[0].effects[1].region,'yard')
const invalid=(mut,re)=>{const d=copy(story);mut(d);assert.throws(()=>check(d),re)}
invalid(d=>d.triggers[0].effects[0].durationTicks=9,/integer/)
invalid(d=>d.triggers[0].effects[0].durationTicks=301,/integer/)
invalid(d=>d.triggers[0].effects[0].durationTicks=10.5,/integer/)
invalid(d=>d.triggers[0].effects[0].audience=2,/integer/)
invalid(d=>d.triggers[0].effects[0].region='absent',/unknown region/)
invalid(d=>d.triggers[0].effects[0].title='x'.repeat(49),/characters/)
invalid(d=>d.triggers[0].effects[0].text='x'.repeat(161),/characters/)
invalid(d=>d.triggers[0].effects[0].coordinates=[1,2],/unknown field/)
invalid(d=>d.triggers[0].effects[0].region=0,/lowercase ID/)
const old={format:story.format,version:3,regions:[yard],objectives:[],triggers:[{id:'old',name:'Old',when:[start],effects:[cue('bad')]}]}
assert.throws(()=>canonicalTriggers(JSON.stringify(old),2,{allowRegions:true,mapEdge:184}),/require V4/)
for(const v of [2,3,4,5,6])assert.throws(()=>canonicalScenarioTriggers(JSON.stringify(story),2,v,184),/unsupported/)
const s=canonicalScenario(scenario(story)),renamed=applyScenario(s.canonical,s.hash,[{op:'rename_region',from:'yard',to:'town'}])
assert.equal(renamed.scenario.triggers.triggers[0].effects[1].region,'town');assert.equal(renamed.scenario.triggers.triggers[1].effects[0].region,'town')
assert.equal(applyScenario(renamed.canonical,renamed.hash,[{op:'rename_region',from:'town',to:'yard'}]).canonical,s.canonical)
const room=d=>scenarioRoom(scenario(d),{server:{code:'CUE-QA',start:1000},members:[{name:'One'},{name:'Two'}],seat:0})
const a=new World(room(story)),b=new World(room(story))
const noCue=copy(story);for(const t of noCue.triggers)t.effects=t.effects.map(e=>({kind:'setTriggerEnabled',trigger:t.id,enabled:true}))
const control=new World(room(noCue))
const until=(w,t)=>{while(w.tick<t){w.step();assert(validScenarioTriggerProgress(w.scenarioTriggers,w.tick,2))}}
const graph=w=>deserialize(encode(clone(w))),worldOnly=w=>{const v=graph(w);delete v.scenarioTriggers;delete v.room;return v}
assert.deepEqual(report(a,0).cues,[]);assert(!Object.hasOwn(report(control,0),'cues'))
until(a,2);until(control,2);assert.deepEqual(worldOnly(a),worldOnly(control),'presentation changed actual World')
assert(!a.scenarioTriggers.messages.length&&!Object.hasOwn(a.scenarioTriggers,'cues'),'cue created persistent log or message')
const visible=new Uint8Array(a.n*a.n);visible[31*a.n+31]=255
const p=report(a,0,visible),q=report(a,1,visible)
assert.deepEqual(p.cues.map(e=>e.title),['Opening','Private cue']);assert.deepEqual(q.cues.map(e=>e.title),['Opening','Reminder'])
assert.deepEqual(p.cues[1].target,[31.5,31.5]);assert.equal(p.cues[0].target,null)
assert.equal(p.cues[0].id,q.cues[0].id);assert(p.cues.every(e=>/^[a-f0-9]{64}$/.test(e.id)))
assert.deepEqual(Object.keys(p.cues[1]),['id','title','text','tick','durationTicks','target'])
const hidden=report(a,0,new Uint8Array(a.n*a.n));assert.equal(hidden.cues[1].target,null);assert.equal(hidden.cues[1].id,p.cues[1].id)
visible[31*a.n+31]=112;assert.equal(report(a,0,visible).cues[1].target,null);assert.equal(report(a,0).cues[1].target,null)
const saved=Buffer.from(encode(a)),resumed=decode(Buffer.from(saved));assert(validScenarioTriggerProgress(resumed.scenarioTriggers,resumed.tick,2));until(a,120);until(resumed,120);until(b,120);until(control,120)
assert.deepEqual(graph(a),graph(b));assert.deepEqual(graph(a),graph(resumed));assert.deepEqual(worldOnly(a),worldOnly(control))
const r=report(a,1);assert.deepEqual(r.cues.filter(e=>e.title==='Reminder').map(e=>e.tick),[2,102]);assert.notEqual(r.cues[1].id,r.cues[2].id)
assert.deepEqual(report(a,1),report(resumed,1))
console.log('Pass: future V7 typed neutral tutorial cues, balanced visibility/audience, stable occurrence IDs, exact unchanged World, checkpoint/rejoin and old absence')
