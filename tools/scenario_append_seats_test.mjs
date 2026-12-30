import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError} from '../engine/scenario_transactions.mjs'
const copy=structuredClone
const world=s=>new World(scenarioRoom(s,{server:{code:'local-append-qa',start:1},members:s.seats.filter(p=>!p.bot).map((_,i)=>({name:'Author seat '+i}))}))
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const reject=(s,ops,stage,pattern,index=0)=>{const hash=canonicalScenario(s).hash;assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===(stage==='final'?null:index)&&pattern.test(e.message));assert.equal(canonicalScenario(s).hash,hash)}
function convert(s,v){
 s.version=v;s.seats.forEach((p,i)=>{p.bot=false;p.team=0;p.color=i});s.rules.level=0;s.rules.era=1;s.rules.victory='conquest'
 s.sites=s.sites.map(r=>v>=4?[...r.slice(0,4),0]:r.slice(0,4));s.units=s.units.map(r=>v>=3?[...r.slice(0,4),null]:r.slice(0,4))
 if(v>=4)s.berths=[];else delete s.berths
 s.triggers={format:'age-of-nukes-scenario-triggers',version:v===5?3:2,objectives:[{id:'town',audience:1,title:'Town supplies'}],triggers:[{id:'milestone',name:'Milestone',when:[{kind:'stock',seat:1,resource:'timber',atLeast:300}],effects:[{kind:'complete',objective:'town'}]}]}
 if(v===5)s.triggers.regions=[{id:'yard',name:'Town yard',x:40,y:44,width:5,height:5}]
 return s
}
for(const v of [2,3,4,5]){
 // Small authored two-town map, retain exact prior seats and all layers,
 // append another human and explicitly author only their new civilian rows.
 const base=convert(scenarioTemplate('balanced-two-townships').scenario,v);base.template.fairStarts=false
 base.terrain.push([95,95,2,'water'])
 if(v>=4){base.sites.push([0,'airport',60,46,1]);base.berths.push([0,'airlift',60,46],[0,'airlift',60,46])}
 const seat={...copy(base.seats[1]),color:2,bot:false,start:[140,40]}
 const site=v>=4?[2,'home',134,36,0]:[2,'home',134,36],unit=v>=3?[2,'worker',142,45,null]:[2,'worker',142,45],resource=[148,48,'food',180]
 const before=canonicalScenario(base),prior=world(before.scenario),ops=[{op:'append_seats',seats:[seat]},{op:'add_sites',rows:[site]},{op:'add_units',rows:[unit]},{op:'put_resource',row:resource}]
 const a=run(base,ops),b=applyScenario(before.canonical,before.hash,JSON.stringify(ops)),expected=copy(base);expected.seats.push(seat);expected.sites.push(site);expected.units.push(unit);expected.resources.push(resource)
 assert.equal(a.hash,b.hash);assert.equal(a.hash,canonicalScenario(expected).hash);assert.equal(a.baseHash,before.hash);assert.deepEqual(a.scenario.seats.slice(0,2),before.scenario.seats);assert.deepEqual(a.scenario.triggers,before.scenario.triggers);assert.equal(canonicalScenario(base).hash,before.hash)
 const actual=world(a.scenario),preview=scenarioPreview(actual);assert.equal(actual.n,prior.n);assert.deepEqual(preview.bases,[[40,40],[140,140],[140,40]]);assert.equal(actual.room.players.filter(p=>!p.bot).length,3)
 assert.equal(preview.authoredSites.length,prior.scenarioLayout.sites.length+1);assert.equal(preview.authoredUnits.length,prior.scenarioLayout.units.length+1)
 if(v>=4)assert.equal(preview.authoredBerths.length,2)
 console.log(`Pass V${v} small actual 2→3 humans, same edge, old seats/starts/terrain/owned rows/triggers preserved, direct canonical and repeated transaction equal`)
 // Expand a Colossal opening from 2 to 12 with the original ten legal
 // townships, preserving all existing resource rows and objective metadata.
 const full=convert(scenarioTemplate('twelve-boroughs').scenario,v),initial=copy(full)
 initial.seats=initial.seats.slice(0,2);initial.sites=initial.sites.filter(r=>r[0]<2);initial.units=initial.units.filter(r=>r[0]<2)
 const current=canonicalScenario(initial),large=run(initial,[{op:'append_seats',seats:full.seats.slice(2)},{op:'add_sites',rows:full.sites.filter(r=>r[0]>=2)},{op:'add_units',rows:full.units.filter(r=>r[0]>=2)}]),largeWorld=world(large.scenario)
 assert.equal(large.hash,canonicalScenario(full).hash);assert.equal(largeWorld.n,448);assert.deepEqual(large.scenario.seats.slice(0,2),current.scenario.seats);assert.deepEqual(large.scenario.resources,current.scenario.resources);assert.deepEqual(large.scenario.triggers,current.scenario.triggers);assert.equal(largeWorld.room.players.filter(p=>!p.bot).length,12)
 assert.equal(canonicalScenario(initial).hash,current.hash)
 console.log(`Pass V${v} Colossal 2→12 humans, exact full direct canonical, prior resources and metadata preserved`)
}
{
 const s=convert(scenarioTemplate('balanced-two-townships').scenario,2);s.template.fairStarts=false
 const seat={...copy(s.seats[1]),color:2,start:[140,40]}
 reject(s,[{op:'append_seats',seats:[]}],'operation',/1 or more/)
 reject(s,[{op:'append_seats',seats:Array.from({length:11},()=>seat)}],'operation',/12 total/)
 reject(s,[{op:'append_seats',seats:[{...seat,start:null}]}],'operation',/explicit start/)
 reject(s,[{op:'append_seats',seats:[{...seat,civ:'builtin:unknown'}]}],'operation',/installed civilization/)
 reject(s,[{op:'append_seats',seats:[{...seat,color:1}]}],'final',/different color/)
 const overlap=run(s,[{op:'append_seats',seats:[{...seat,start:[41,40]}]}]);assert.throws(()=>world(overlap.scenario),/start/i)
 const growing=copy(s);growing.template.map='islands';reject(growing,[{op:'append_seats',seats:Array.from({length:10},(_,i)=>({...seat,color:i+2}))}],'operation',/dimensions/)
 reject(s,[{op:'set_seats',seats:[...s.seats,seat]}],'operation',/clearing/)
 const nullStart=copy(s);nullStart.seats[1].start=null;reject(nullStart,[{op:'append_seats',seats:[seat]}],'operation',/every existing seat/)
 const generated=copy(s);generated.template.kind='generated';reject(generated,[{op:'append_seats',seats:[seat]}],'operation',/blank template/)
 reject(generated,[{op:'set_template',template:{...generated.template,kind:'blank'}},{op:'append_seats',seats:[seat]}],'operation',/blank template/,1)
 const standard=copy(s);standard.template.opening='standard';reject(standard,[{op:'append_seats',seats:[seat]}],'operation',/minimal opening/)
 const v1={format:'age-of-nukes-scenario',version:1,name:'V1',template:{map:'heartland',size:'small',seed:0},rules:s.rules,seats:s.seats.map(({start,...p})=>p),terrain:[],resources:[]}
 reject(v1,[{op:'append_seats',seats:[seat]}],'operation',/version 1/)
 // A valid earlier metadata edit + invalid append never mutates original.
 reject(s,[{op:'set_metadata',changes:{name:'No partial mutation'}},{op:'append_seats',seats:[{...seat,start:null}]}],'operation',/explicit start/,1)
 // Strict final actual World (the same bridge constructor) can reject an
 // otherwise schema-valid new start that would overwrite authored geometry.
 const collision=copy(s);collision.terrain.push([140,40,1,'water']);const validPrior=world(collision);assert.equal(validPrior.n,184)
 const a=run(collision,[{op:'append_seats',seats:[seat]}]);assert.throws(()=>world(a.scenario),/protected|start|terrain/i)
}
console.log('Pass append only guard: V1/generated/standard/null/resize/color/overlap/too many rejected; old set_seats guard and atomic rollback unchanged')
