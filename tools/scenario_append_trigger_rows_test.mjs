import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalScenario,scenarioRoom,FORMAT} from '../engine/scenario_data.mjs'
import {advance,report,LIMITS} from '../engine/scenario_triggers.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError} from '../engine/scenario_transactions.mjs'
const copy=structuredClone
const world=s=>new World(scenarioRoom(s,{watch:true}))
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const append=data=>({op:'append_trigger_rows',...data})
function fixture(v,count,regional=v===5){
 const s=scenarioTemplate(count===12?'twelve-boroughs':'balanced-two-townships').scenario
 s.version=v;s.template.fairStarts=false;s.seats.forEach((p,i)=>{p.bot=false;p.team=0;p.color=i})
 s.sites=s.sites.map(r=>v>=4?[...r.slice(0,4),0]:r.slice(0,4));s.units=s.units.map(r=>v>=3?[...r.slice(0,4),null]:r.slice(0,4))
 if(v>=4)s.berths=[];else delete s.berths
 const last=count-1
 s.triggers={format:'age-of-nukes-scenario-triggers',version:regional?3:2,objectives:[{id:'private_supply',title:'Private supply',audience:last,description:'Keep existing text.'},{id:'old_public',title:'Old public',audience:'all'}],triggers:[
  {id:'supply_ready',name:'Supply ready',when:[{kind:'timer',ticks:1}],effects:[{kind:'complete',objective:'private_supply'},{kind:'message',audience:last,title:'Supply ready',text:'Keep private.'}]},
  {id:'old_public',name:'Old public',when:[{kind:'timer',ticks:2}],effects:[{kind:'complete',objective:'old_public'}]}
 ],...regional?{regions:[{id:'legacy_yard',name:'Legacy town yard',x:80,y:80,width:5,height:5}]}:{}}
 return s
}
function addition(s){
 const regional=s.triggers.version===3,worker=s.units.find(r=>r[0]===0&&r[1]==='worker')
 return {version:s.triggers.version,objectives:[{id:'civic_ready',title:'Civic readiness',audience:'all'},{id:'shared_supplies',title:'Shared supplies',audience:0}],triggers:[
  {id:'arrived',name:'Arrived',when:[{kind:'objectiveComplete',objective:'private_supply'},regional?{kind:'civilianRegion',seat:0,region:'arrival',unit:'worker',atLeast:1,holdTicks:2}:{kind:'timer',ticks:3}],effects:[{kind:'complete',objective:'civic_ready'}]},
  {id:'supplies',name:'Supplies',when:[{kind:'objectiveComplete',objective:'civic_ready'},{kind:'timer',ticks:4}],effects:[{kind:'complete',objective:'shared_supplies'},{kind:'grant',seat:0,resource:'timber',amount:100}]}
 ],...regional?{regions:[{id:'arrival',name:'Civic arrival',x:worker[2]-1,y:worker[3]-1,width:4,height:4}]}:{}}
}
function direct(s,a){
 const d=copy(s)
 for(const field of ['objectives','triggers',...a.version===3?['regions']:[]])d.triggers[field].push(...a[field])
 return d
}
function reject(s,ops,re,index=0){
 const hash=canonicalScenario(s).hash
 assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage==='operation'&&e.operationIndex===index&&re.test(e.message))
 assert.equal(canonicalScenario(s).hash,hash)
}
for(const v of [2,3,4,5])for(const count of [2,12]){
 const s=fixture(v,count),before=canonicalScenario(s),a=addition(s),edit=run(s,[append(a)]),expected=canonicalScenario(direct(s,a))
 assert.equal(edit.hash,expected.hash);assert.equal(applyScenario(before.canonical,before.hash,JSON.stringify([append(a)])).hash,expected.hash)
 assert.equal(run(s,[{op:'set_triggers',document:direct(s,a).triggers}]).hash,expected.hash)
 for(const k of Object.keys(before.scenario))if(k!=='triggers')assert.deepEqual(edit.scenario[k],before.scenario[k])
 assert.deepEqual(edit.scenario.triggers.objectives.slice(0,2),before.scenario.triggers.objectives);assert.deepEqual(edit.scenario.triggers.triggers.slice(0,2),before.scenario.triggers.triggers)
 const original=world(before.canonical),w=world(edit.canonical),explicit=world(expected.canonical)
 assert.deepEqual(scenarioPreview(w),scenarioPreview(explicit));assert.equal(canonicalScenario(s).hash,before.hash)
 for(let tick=1;tick<=5;tick++)for(const q of [original,w,explicit]){q.tick=tick;advance(q)}
 assert.deepEqual(w.scenarioTriggers,explicit.scenarioTriggers)
 assert.deepEqual(w.scenarioTriggers.completed.map(o=>[o.id,o.tick]),[['private_supply',1],['old_public',2],['civic_ready',3],['shared_supplies',4]])
 assert.deepEqual(w.scenarioTriggers.completed.slice(0,2),original.scenarioTriggers.completed)
 assert.deepEqual(w.scenarioTriggers.messages,original.scenarioTriggers.messages)
 assert.equal(w.scenarioTriggers.granted[0][1],100);assert.equal(w.scenarioTriggers.granted[count-1][1],0)
 assert(report(w,count-1).objectives.some(o=>o.id==='private_supply'));assert(!report(w,0).objectives.some(o=>o.id==='private_supply'))
 assert(report(w,0).objectives.some(o=>o.id==='shared_supplies'));assert(!report(w,count-1).objectives.some(o=>o.id==='shared_supplies'))
 assert(report(w,count-1).objectives.some(o=>o.id==='civic_ready'))
 assert(canonicalScenario(s).hash===before.hash)
 console.log('Pass V'+v+' '+count+' humans: exact additive canonical/World and unchanged old ordered objectives, tick1/2/3/4, grant100, private audience and public co-op')
}
{
 const s=fixture(5,2),a=addition(s),hash=canonicalScenario(s).hash
 reject(s,[append({...a,version:2})],/existing trigger document version/)
 reject(s,[append({...a,regions:[]})],/unknown region/)
 reject(s,[append({...a,objectives:[{...a.objectives[0],id:'private_supply'},a.objectives[1]]})],/duplicate ID/)
 reject(s,[append({...a,triggers:[{...a.triggers[0],id:'supply_ready'},a.triggers[1]]})],/duplicate ID/)
 reject(s,[append({...a,regions:[{...a.regions[0],id:'legacy_yard'}]})],/duplicate ID/)
 const cycle=copy(a);cycle.triggers[0].when[0].objective='shared_supplies';reject(s,[append(cycle)],/dependency cycle/)
 const ref=copy(a);ref.triggers[0].when[0].objective='missing';reject(s,[append(ref)],/unknown objective/)
 const invalid=copy(a);invalid.objectives[1].audience=12;reject(s,[append(invalid)],/integer 0–1/)
 const bounds=copy(a);bounds.regions[0].x=184;reject(s,[append(bounds)],/integer 0–183/)
 reject(s,[append({...a,objectives:Array(LIMITS.objectives).fill(a.objectives[0])})],/objectives limit/)
 reject(s,[append({...a,triggers:Array(LIMITS.triggers).fill(a.triggers[0])})],/triggers limit/)
 reject(s,[append({...a,regions:Array(LIMITS.regions).fill(a.regions[0])})],/regions limit/)
 reject(s,[append({...a,regions:null})],/not an array/)
 reject(s,[append({version:3,objectives:[],triggers:[],regions:[]})],/at least one/)
 reject(s,[append({...a,replace:true})],/unexpected/)
 reject(s,[{op:'set_metadata',changes:{name:'Must not persist'}},append(cycle)],/dependency cycle/,1)
 const missing=copy(s);missing.triggers=null;reject(missing,[append(a)],/no authored trigger/)
 const old=fixture(5,2,false),oldAdd=addition(old);assert.equal(run(old,[append(oldAdd)]).hash,canonicalScenario(direct(old,oldAdd)).hash)
 reject(old,[append(a)],/unexpected/);reject(old,[append({...oldAdd,version:3})],/existing trigger document version/)
 const v1={format:FORMAT,version:1,name:'Legacy',template:{map:'heartland',size:'small',seed:42},rules:s.rules,seats:s.seats.map(({start,...p})=>p),terrain:[],resources:[]};reject(v1,[append(a)],/version 1/)
 // Combined existing grants/effects budgets, not just limits on new row counts.
 const grants=copy(s);for(let i=0;i<5;i++)grants.triggers.triggers.push({id:'grant_'+i,name:'Grant',when:[{kind:'timer',ticks:i+5}],effects:[{kind:'grant',seat:0,resource:'timber',amount:1000}]})
 // fixture is a scenario, the trigger array is under grants.triggers.
 reject(grants,[append(a)],/grant budget/)
 const effects=copy(s);for(let i=0;i<15;i++)effects.triggers.triggers.push({id:'effect_'+i,name:'Message',when:[{kind:'timer',ticks:10}],effects:Array.from({length:4},()=>({kind:'message',audience:'all',title:'Message',text:'Keep'}))})
 reject(effects,[append(a)],/too many effects/)
 assert.equal(canonicalScenario(s).hash,hash)
 console.log('Pass strict additive version/null/schema/unique namespaces/cycle/ref/owner/region/count/effect/grant budgets and later rollback, old set_triggers exact')
}
