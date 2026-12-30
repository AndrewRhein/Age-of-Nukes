import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError} from '../engine/scenario_transactions.mjs'
import {advance,report} from '../engine/scenario_triggers.mjs'
const copy=structuredClone
const world=s=>new World(scenarioRoom(s,{server:{code:'local-reference-qa',start:1},members:s.seats.filter(p=>!p.bot).map((_,i)=>({name:'Author '+i}))}))
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const reject=(s,ops,stage,pattern,index=0)=>{const hash=canonicalScenario(s).hash;assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===(stage==='final'?null:index)&&pattern.test(e.message));assert.equal(canonicalScenario(s).hash,hash)}
const renameObjective=(from,to)=>({op:'rename_objective',from,to})
const renameRegion=(from,to)=>({op:'rename_region',from,to})
const rect=(region,x,y,width,height)=>({op:'set_region_rect',region,x,y,width,height})
function fixture(version,count){
 const s=scenarioTemplate(count===12?'twelve-boroughs':'balanced-two-townships').scenario
 s.version=version;s.template.fairStarts=false;s.seats.forEach((p,i)=>{p.bot=false;p.team=0;p.color=i});s.rules.level=0;s.rules.era=1;s.rules.victory='conquest'
 s.sites=s.sites.map(r=>version>=4?[...r.slice(0,4),0]:r.slice(0,4));s.units=s.units.map(r=>version>=3?[...r.slice(0,4),null]:r.slice(0,4));if(version>=4)s.berths=[];else delete s.berths
 const last=count-1,a=s.units.find(r=>r[0]===0&&r[1]==='worker'),b=s.units.find(r=>r[0]===last&&r[1]==='worker')
 const whenA=version===5?{kind:'civilianRegion',seat:0,region:'yard',unit:'worker',atLeast:1,holdTicks:1}:{kind:'timer',ticks:1}
 const whenB=version===5?{kind:'civilianRegion',seat:last,region:'other',unit:'worker',atLeast:1,holdTicks:1}:{kind:'timer',ticks:1}
 s.triggers={format:'age-of-nukes-scenario-triggers',version:version===5?3:2,objectives:[{id:'yard',audience:last,title:'yard',description:'Keep yard literal.'},{id:'trade',audience:'all',title:'Trade ready'}],triggers:[
  {id:'yard',name:'yard',when:[whenA],effects:[{kind:'complete',objective:'yard'},{kind:'message',audience:0,title:'yard',text:'Keep the word yard.'}]},
  {id:'trade',name:'Trade',when:[{kind:'objectiveComplete',objective:'yard'},whenB],effects:[{kind:'complete',objective:'trade'},{kind:'grant',seat:last,resource:'timber',amount:100}]},
  {id:'later',name:'Later',when:[{kind:'objectiveComplete',objective:'yard'},{kind:'timer',ticks:3}],effects:[{kind:'message',audience:last,title:'yard',text:'Another literal yard.'}]}
 ]}
 if(version===5)s.triggers.regions=[{id:'yard',name:'yard',x:a[2]-2,y:a[3]-2,width:6,height:6},{id:'other',name:'Other town',x:b[2]-2,y:b[3]-2,width:6,height:6}]
 return s
}
const manual=(base,regional,regionRect=null)=>{
 const s=copy(base);s.triggers.objectives.find(o=>o.id==='yard').id='arrival';s.triggers.triggers[0].effects[0].objective='arrival';s.triggers.triggers[1].when[0].objective='arrival';s.triggers.triggers[2].when[0].objective='arrival'
 if(regional){const r=s.triggers.regions.find(r=>r.id==='yard');r.id='town_yard';s.triggers.triggers[0].when[0].region='town_yard';if(regionRect)Object.assign(r,regionRect)}
 return s
}
for(const version of [2,3,4,5])for(const count of [2,12]){
 const s=fixture(version,count),base=canonicalScenario(s),prior=world(base.scenario),ops=[renameObjective('yard','arrival')],regional=version===5
 let regionRect=null
 if(regional){const r=base.scenario.triggers.regions.find(r=>r.id==='yard');regionRect={x:r.x+1,y:r.y,width:r.width+1,height:r.height};ops.push(renameRegion('yard','town_yard'),rect('town_yard',regionRect.x,regionRect.y,regionRect.width,regionRect.height))}
 const a=run(s,ops),expected=canonicalScenario(manual(base.scenario,regional,regionRect)),w=world(a.scenario)
 assert.equal(a.hash,expected.hash);assert.equal(a.hash,applyScenario(base.canonical,base.hash,JSON.stringify(ops)).hash);assert.equal(a.baseHash,base.hash);assert.equal(w.n,prior.n);assert.equal(canonicalScenario(s).hash,base.hash)
 for(const k of Object.keys(base.scenario))if(k!=='triggers')assert.deepEqual(a.scenario[k],base.scenario[k])
 assert.equal(a.scenario.triggers.triggers[0].id,'yard');assert.equal(a.scenario.triggers.triggers[0].name,'yard');assert.deepEqual(a.scenario.triggers.triggers[0].effects[1],base.scenario.triggers.triggers[0].effects[1]);assert.equal(a.scenario.triggers.objectives[0].title,'yard');assert.equal(a.scenario.triggers.objectives[0].description,'Keep yard literal.');assert.equal(a.scenario.triggers.objectives[0].audience,count-1)
 assert(!report(w,0).objectives.some(o=>o.id==='arrival'));assert(report(w,count-1).objectives.some(o=>o.id==='arrival'));assert(!report(w,count-1).objectives.some(o=>o.id==='yard'))
 // Advance just the existing declarative civilian trigger engine in real
 // opening Worlds. Reference maintenance must preserve actual completion
 // timing, downstream gift and private literal message behavior.
 for(let t=1;t<=4;t++){prior.tick=t;w.tick=t;advance(prior);advance(w)}
 assert.deepEqual(prior.scenarioTriggers.completed.map(o=>[o.id==='yard'?'arrival':o.id,o.tick]),w.scenarioTriggers.completed.map(o=>[o.id,o.tick]));assert.deepEqual(w.scenarioTriggers.completed.map(o=>[o.id,o.tick]),[['arrival',1],['trade',2]])
 assert.equal(w.scenarioTriggers.granted[count-1][1],100);assert.deepEqual(w.scenarioTriggers.fired,prior.scenarioTriggers.fired);assert.deepEqual(w.scenarioTriggers.messages,prior.scenarioTriggers.messages)
 if(regional){assert.deepEqual(scenarioPreview(w).authoredRegions,expected.scenario.triggers.regions);assert.equal(run(a.scenario,[renameRegion('town_yard','town_yard'),rect('town_yard',regionRect.x,regionRect.y,regionRect.width,regionRect.height)]).hash,a.hash)}
 assert.equal(run(a.scenario,[renameObjective('arrival','arrival')]).hash,a.hash)
 console.log(`Pass V${version} ${count} humans: exact typed reference edits/direct canonical, actual completion/gift timing, private audience and literal text unchanged, no-op exact`)
}
{
 const s=fixture(5,2),base=canonicalScenario(s)
 // Each namespace is independent even when IDs coincide with a different
 // kind (objective, region, trigger) or literal text.
 const a=run(s,[renameObjective('yard','other'),renameRegion('yard','trade')]);assert(a.scenario.triggers.objectives.some(o=>o.id==='other'));assert(a.scenario.triggers.regions.some(r=>r.id==='trade'));assert.equal(a.scenario.triggers.triggers[0].id,'yard');assert.equal(a.scenario.triggers.triggers[0].when[0].region,'trade');assert.equal(a.scenario.triggers.triggers[0].effects[0].objective,'other');world(a.scenario)
 reject(s,[renameObjective('yard','trade')],'operation',/already exists/)
 reject(s,[renameRegion('yard','other')],'operation',/already exists/)
 reject(s,[renameObjective('missing','arrival')],'operation',/No authored objective/)
 reject(s,[renameRegion('missing','town_yard')],'operation',/No authored region/)
 reject(s,[renameObjective('yard','Invalid ID')],'operation',/lowercase ID/)
 reject(s,[renameRegion('yard','a'.repeat(33))],'operation',/lowercase ID/)
 reject(s,[rect('yard',183,183,2,1)],'operation',/Region width/)
 reject(s,[rect('yard',0,0,1,0)],'operation',/Region height/)
 reject(s,[rect('missing',0,0,1,1)],'operation',/No authored region/)
 reject(s,[{...renameObjective('yard','arrival'),audience:'all'}],'operation',/unexpected/)
 reject(s,[renameObjective('yard','arrival'),renameRegion('yard','other')],'operation',/already exists/,1)
 assert.equal(canonicalScenario(s).hash,base.hash)
 const edge=run(s,[rect('yard',183,183,1,1)]);assert.deepEqual(edge.scenario.triggers.regions.find(r=>r.id==='yard'),{id:'yard',name:'yard',x:183,y:183,width:1,height:1});world(edge.scenario)
 const noDoc=copy(s);noDoc.triggers=null;reject(noDoc,[renameObjective('yard','arrival')],'operation',/no authored trigger/)
 const old=fixture(4,2);reject(old,[renameRegion('yard','town_yard')],'operation',/version 4/);reject(old,[rect('yard',0,0,1,1)],'operation',/version 4/)
 const v5old=copy(old);v5old.version=5;reject(v5old,[renameRegion('yard','town_yard')],'operation',/version 3 trigger/)
 const v1={format:'age-of-nukes-scenario',version:1,name:'Old',template:{map:'heartland',size:'small',seed:42},rules:old.rules,seats:old.seats.map(({start,...p})=>p),terrain:[],resources:[]};reject(v1,[renameObjective('yard','arrival')],'operation',/version 1/)
 // Manual partial ID edit is still invalid and whole document replacement
 // retains the existing strict reference validation.
 const wrong=copy(s.triggers);wrong.objectives[0].id='arrival';reject(s,[{op:'set_triggers',document:wrong}],'operation',/unknown objective yard/)
 const wrongRegion=copy(s.triggers);wrongRegion.regions.find(r=>r.id==='yard').id='town_yard';reject(s,[{op:'set_triggers',document:wrongRegion}],'operation',/unknown region yard/)
 console.log('Pass exact namespaces, duplicate/missing/invalid/bounds/version/null/unknown-field rejection and atomic rollback; strict set_triggers unchanged')
}
{
 // Relocate an authored civilian district plus the explicitly selected
 // named objective area in one operation list. Relocation itself never
 // moves a region; the explicit rectangle operation controls the change.
 const s=fixture(5,2);s.terrain.push([80,80,3,'water']);s.resources.push([80,90,'timber',567]);s.sites.push([0,'home',90,90,0]);s.units.push([0,'worker',94,95,null],[0,'worker',95,95,null]);Object.assign(s.triggers.regions.find(r=>r.id==='yard'),{x:79,y:79,width:18,height:20})
 const before=canonicalScenario(s),move={op:'move_region',source:[79,79,18,20],destination:[80,79],transform:'copy',layers:['terrain','resources','civilian-sites','civilian-units']}
 const a=run(s,[move,renameObjective('yard','arrival'),renameRegion('yard','town_yard'),rect('town_yard',80,79,18,20)])
 const explicit=manual(before.scenario,true,{x:80,y:79,width:18,height:20});explicit.terrain=[[81,80,3,'water']];explicit.resources=explicit.resources.map(r=>r[0]===80&&r[1]===90?[81,90,r[2],r[3]]:r);explicit.sites=explicit.sites.map(r=>r[2]===90&&r[3]===90?[r[0],r[1],91,90,r[4]]:r);explicit.units=explicit.units.map(r=>r[3]===95&&[94,95].includes(r[2])?[r[0],r[1],r[2]+1,r[3],r[4]]:r)
 assert.equal(a.hash,canonicalScenario(explicit).hash);const w=world(a.scenario);assert(scenarioPreview(w).authoredRegions.some(r=>r.id==='town_yard'&&r.x===80));assert.equal(canonicalScenario(s).hash,before.hash)
 assert.deepEqual(run(s,[move]).scenario.triggers,before.scenario.triggers)
 console.log('Pass actual combined district relocation and explicit named area edit, exact independent canonical, move alone does not change trigger regions')
}
{
 // A shrinking map retains existing resize safety. Explicitly repair the
 // named region while the old dimensions are current, then clear/re-author
 // geometry/starts through the already-supported operations.
 const s=fixture(5,2);s.template.size='colossal';Object.assign(s.triggers.regions.find(r=>r.id==='yard'),{x:400,y:400,width:12,height:12});const before=canonicalScenario(s);assert.equal(world(before.scenario).n,448)
 reject(s,[{op:'set_template',template:{...s.template,size:'small'}}],'operation',/clearing/)
 const a=run(s,[rect('yard',80,80,8,6),{op:'clear_authored',starts:true},{op:'set_template',template:{...s.template,size:'small'}},{op:'set_seat',seat:0,changes:{start:[40,40]}},{op:'set_seat',seat:1,changes:{start:[140,140]}}])
 const w=world(a.scenario);assert.equal(w.n,184);assert.deepEqual(a.scenario.triggers.regions.find(r=>r.id==='yard'),{id:'yard',name:'yard',x:80,y:80,width:8,height:6});assert.deepEqual(a.scenario.triggers.objectives,before.scenario.triggers.objectives);assert.deepEqual(a.scenario.triggers.triggers,before.scenario.triggers.triggers)
 assert.equal(canonicalScenario(s).hash,before.hash)
 console.log('Pass actual explicit region repair before 448→184 map shrink, existing clear/re-author guard and all trigger references preserved')
}
