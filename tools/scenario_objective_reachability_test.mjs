import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioLint} from '../engine/scenario_lint.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {advance,report} from '../engine/scenario_triggers.mjs'
import {clone} from '../engine/clone.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
const structural=r=>r.issues.filter(i=>i.code==='objective-no-completion'||i.code==='objective-dependency-blocked')
const objective=(id,audience='all')=>({id,audience,title:id})
const effect=objective=>({kind:'complete',objective})
const dep=objective=>({kind:'objectiveComplete',objective})
const timer=ticks=>({kind:'timer',ticks})
const trigger=(id,when,effects)=>({id,name:id,when,effects})
function fixture(version,seats){
 const s=scenarioTemplate(seats===12?'twelve-boroughs':'balanced-two-townships').scenario
 s.version=version;s.seats.forEach((p,i)=>{p.bot=false;p.team=0;p.color=i});s.rules.level=0;s.rules.victory='conquest'
 s.sites=s.sites.map(row=>version>=4?[...row.slice(0,4),0]:row.slice(0,4))
 s.units=s.units.map(row=>version>=3?[...row.slice(0,4),null]:row.slice(0,4))
 if(version>=4)s.berths=[];else delete s.berths
 s.triggers={format:'age-of-nukes-scenario-triggers',version:version===5?3:2,objectives:[objective('survey'),objective('homes',seats-1),objective('trade'),objective('alternative',0)],triggers:[
  trigger('welcome',[{kind:'start'}],[{kind:'message',audience:'all',title:'Welcome',text:'Community partnership'}]),
  trigger('housing',[dep('survey'),timer(1)],[effect('homes')]),
  trigger('trade',[dep('homes'),timer(1)],[effect('trade')]),
  trigger('gift',[dep('homes')],[{kind:'grant',seat:seats-1,resource:'timber',amount:100}]),
  trigger('blocked-alternative',[dep('survey')],[effect('alternative')]),
  trigger('available-alternative',[timer(2)],[effect('alternative')])
 ]}
 if(version===5)s.triggers.regions=[{id:'yard',name:'Town yard',x:40,y:44,width:5,height:5}]
 return s
}
function world(s){const c=canonicalScenario(s);return new World(scenarioRoom(c.canonical,{server:{code:'local-objective-qa',start:1},members:s.seats.map((_,i)=>({name:'Player '+(i+1)}))}))}
function inspect(s){
 const w=world(s),before=deserialize(encode(clone(w))),p=JSON.stringify(scenarioPreview(w)),hash=w.room.scenarioHash,prior=w.regions
 const r=scenarioLint(w)
 assert.equal(w.regions,prior);assert.equal(w.room.scenarioHash,hash);assert.equal(canonicalScenario(w.room.scenario).hash,hash)
 assert.deepEqual(deserialize(encode(clone(w))),before);assert.equal(JSON.stringify(scenarioPreview(w)),p)
 assert.deepEqual(scenarioLint(w),r);assert.equal(r.summary.warning,r.issues.filter(i=>i.severity==='warning').length)
 return {w,r,issues:structural(r)}
}
for(const version of [2,3,4,5])for(const seats of [2,12]){
 const s=fixture(version,seats),{w,issues}=inspect(s)
 assert.equal(issues.length,3)
 const orphan=issues.find(i=>i.code==='objective-no-completion');assert.deepEqual(orphan.objectives,['survey']);assert.equal(orphan.details.audience,'all')
 const first=issues.find(i=>i.details.requiredObjectives?.includes('survey')),second=issues.find(i=>i.details.requiredObjectives?.includes('homes'))
 assert.deepEqual(first.details.triggerIds,['housing','blocked-alternative']);assert.deepEqual(first.details.unreachableCompletions,['homes']);assert(!first.objectives.includes('alternative'))
 assert.deepEqual(second.details.triggerIds,['trade','gift']);assert.deepEqual(second.details.unreachableCompletions,['trade'])
 // Invoke only the existing declarative civilian trigger engine on the real
 // multiplayer-shaped World, no match/AI/combat simulation or external relay.
 for(let t=1;t<=5;t++){w.tick=t;advance(w)}
 assert.deepEqual(w.scenarioTriggers.completed.map(o=>o.id),['alternative']);assert(!w.scenarioTriggers.fired.some(t=>t.id==='gift'));assert.equal(w.scenarioTriggers.granted[seats-1][1],0)
 const good=structuredClone(s);good.triggers.triggers.push(trigger('survey-ready',[timer(2)],[effect('survey')]))
 const fixed=inspect(good);assert.deepEqual(fixed.issues,[])
 for(let t=1;t<=5;t++){fixed.w.tick=t;advance(fixed.w)}
 assert.deepEqual(fixed.w.scenarioTriggers.completed.map(o=>[o.id,o.tick]),[['alternative',2],['survey',2],['homes',3],['trade',4]])
 assert.equal(fixed.w.scenarioTriggers.granted[seats-1][1],100)
 // Private objective audience only filters actual player output, not who can
 // depend on it. Entire author report is local; no report enters snapshots.
 const publicView=report(fixed.w,0),privateView=report(fixed.w,seats-1)
 assert(!publicView.objectives.some(o=>o.id==='homes'));assert(privateView.objectives.some(o=>o.id==='homes'&&o.completedAt===3));assert(!('issues' in publicView))
 console.log(`Pass V${version}, ${seats} human seats: actual structural dead end, alternative producer respected, repaired chain/gift, owner-private objective, exact decoded World/preview parity`)
}
{
 const s=fixture(5,2);s.triggers.objectives=[objective('stock',0),objective('arrival'),objective('timer')]
 s.triggers.triggers=[trigger('stock',[{kind:'stock',seat:0,resource:'timber',atLeast:1000000}],[effect('stock')]),trigger('region',[{kind:'civilianRegion',seat:1,region:'yard',unit:'worker',atLeast:2000,holdTicks:216000}],[effect('arrival')]),trigger('timer',[timer(216000),dep('stock'),dep('arrival')],[effect('timer')])]
 assert.deepEqual(inspect(s).issues,[],'Do not predict future stock, regions, timers or population')
 s.triggers=null;assert.deepEqual(inspect(s).issues,[],'No authored trigger document means no structural findings')
 const privateOrphan=fixture(2,2);privateOrphan.triggers.objectives[0].audience=1
 const check=inspect(privateOrphan).issues[0];assert.equal(check.details.audience,1);assert(check.message.includes('Player 2'))
 const bad=fixture(2,2);bad.triggers.triggers[0].enabled=false;assert.throws(()=>canonicalScenario(bad),/unknown field enabled/,'Unsupported disabled flag must not be guessed')
}
console.log('Pass: structural reachability only, no non-objective feasibility inference, null document unchanged, actual numeric/private audience and unsupported enabled flag strict')
