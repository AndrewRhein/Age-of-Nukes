import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {canonicalScenario,scenarioRoom,MAX_RESOURCES,MAX_SITES,MAX_UNITS} from '../engine/scenario_data.mjs'
import {applyScenario,ScenarioTransactionError,MAX_BRUSH_TOUCHES} from '../engine/scenario_transactions.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {scenarioLint} from '../engine/scenario_lint.mjs'
const copy=structuredClone,make=s=>new World(scenarioRoom(s,{watch:true}))
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const op=(extra={})=>({op:'copy_region',source:[70,70,3,2],destination:[80,80],transform:'copy',layers:['terrain'],terrainMode:'overlay',seatMap:[],...extra})
const empty=()=>scenarioTemplate('river-valley-classic').scenario
const cell=(s,x,y)=>s.terrain.find(r=>r[1]===y&&x>=r[0]&&x<r[0]+r[2])?.[3]??null
const matrix=(s,x,y,w,h)=>Array.from({length:h},(_,b)=>Array.from({length:w},(_,a)=>cell(s,x+a,y+b)))
const L='land',W='water',D='deep-water',O=null
function reject(s,ops,index,error,stage='operation'){
 const before=canonicalScenario(s).hash
 assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===index&&error.test(e.message))
 assert.equal(canonicalScenario(s).hash,before)
}
{
 const s=empty();s.terrain=[[70,70,1,L],[71,70,1,W],[72,70,1,D],[70,71,1,D],[72,71,1,L]]
 const expected={
  copy:[[L,W,D],[D,O,L]],'mirror-x':[[D,W,L],[L,O,D]],'mirror-y':[[D,O,L],[L,W,D]],
  'rotate-180':[[L,O,D],[D,W,L]],'rotate-90':[[D,L],[O,W],[L,D]],'rotate-270':[[D,L],[W,O],[L,D]]
 }
 for(const [transform,target] of Object.entries(expected)){
  const a=run(s,[op({transform})]),b=run(s,[op({transform})])
  assert.equal(a.hash,b.hash);assert.deepEqual(matrix(a.scenario,80,80,target[0].length,target.length),target)
  assert.deepEqual(matrix(a.scenario,70,70,3,2),expected.copy)
 }
 const decorated=copy(s);decorated.terrain.push([80,81,3,D])
 const overlay=run(decorated,[op()]),replace=run(decorated,[op({terrainMode:'replace'})])
 assert.deepEqual(matrix(overlay.scenario,80,81,3,1),[[D,D,L]])
 assert.deepEqual(matrix(replace.scenario,80,81,3,1),[[D,O,L]])
 const overlap=run(s,[op({source:[70,70,3,1],destination:[71,70],terrainMode:'replace'})])
 assert.deepEqual(matrix(overlap.scenario,70,70,4,1),[[L,L,W,D]],'copy must use source snapshot, not cascading writes')
 const earlier=run(empty(),[{op:'paint',x:70,y:70,width:1,height:1,brush:W},op({destination:[81,80]})])
 assert.equal(cell(earlier.scenario,81,80),W)
 const pristine=empty();assert.equal(run(pristine,[op()]).hash,canonicalScenario(pristine).hash)
 console.log('Pass six independent non-square transform matrices, source snapshot for overlapping destination, overlay preserves holes, explicit replace clears holes, same-batch paint and deterministic no-op')
}
{
 const s=empty();s.resources=[[70,70,'food',500]]
 const a=run(s,[op({source:[70,70,4,1],destination:[71,70],layers:['resources'],terrainMode:null})])
 assert.deepEqual(a.scenario.resources,[[70,70,'food',500],[71,70,'food',500]])
 const b=run(s,[op({layers:['resources'],terrainMode:null,transform:'rotate-90'})]);assert.deepEqual(b.scenario.resources,[[70,70,'food',500],[81,80,'food',500]])
 const collision=copy(s);collision.resources.push([80,80,'timber',100])
 reject(collision,[{op:'set_metadata',changes:{name:'Ignored'}},op({layers:['resources'],terrainMode:null})],1,/already has an authored resource/)
 reject(s,[op({destination:[70,70],layers:['resources'],terrainMode:null})],0,/already has/)
 reject(s,[op({source:[-1,70,3,2]})],0,/Source x/)
 reject(s,[op({source:[70,70,0,2]})],0,/Source width/)
 reject(s,[op({source:[223,70,2,2]})],0,/Source width/)
 reject(s,[op({destination:[223,80],transform:'rotate-90'})],0,/Destination x/)
 reject(s,[op({destination:[80,222],transform:'rotate-90'})],0,/Destination y/)
 reject(s,[op({transform:'diagonal'})],0,/transform/)
 reject(s,[op({layers:['terrain','terrain']})],0,/distinct/)
 reject(s,[op({layers:['generated-resources'],terrainMode:null})],0,/allowed/)
 reject(s,[op({layers:[]})],0,/allowed/)
 reject(s,[op({terrainMode:null})],0,/terrain copy mode/)
 reject(s,[op({layers:['resources'],terrainMode:'replace'})],0,/null/)
 reject(s,[op({seatMap:[[0,1]]})],0,/only for civilian/)
 reject(s,[op({layers:['civilian-units'],terrainMode:null,seatMap:[[0,1]]})],0,/version 1/)
 const max=empty();max.resources=Array.from({length:MAX_RESOURCES},(_,i)=>[1+i%100,1+Math.floor(i/100),'food',100])
 reject(max,[op({source:[1,1,1,1],destination:[150,150],layers:['resources'],terrainMode:null})],0,/Too many authored resources/)
 const siteMax=scenarioTemplate('balanced-two-townships').scenario
 siteMax.sites=Array.from({length:MAX_SITES},(_,i)=>[0,'home',1+i%32,1+Math.floor(i/32)])
 reject(siteMax,[op({source:[1,1,1,1],destination:[90,90],layers:['civilian-sites'],terrainMode:null,seatMap:[[0,1]]})],0,/Too many authored sites/)
 const unitMax=scenarioTemplate('balanced-two-townships').scenario
 unitMax.units=Array.from({length:MAX_UNITS},(_,i)=>[0,'worker',1+i%64,1+Math.floor(i/64)])
 reject(unitMax,[op({source:[1,1,1,1],destination:[90,90],layers:['civilian-units'],terrainMode:null,seatMap:[[0,1]]})],0,/Too many authored units/)
 const huge=empty();huge.template.size='colossal'
 assert.equal(MAX_BRUSH_TOUCHES,2*448*448)
 const whole=op({source:[0,0,448,448],destination:[0,0],terrainMode:'replace'})
 assert.equal(run(huge,[whole]).hash,canonicalScenario(huge).hash)
 reject(huge,[whole,op()],1,/brush work limit/)
 console.log('Pass explicit no resource overwrite, overlap object copy does not cascade, V1 exclusions, bounds/rotation/layer/mapping/limit errors and atomic rollback')
}
{
 const s=scenarioTemplate('balanced-two-townships').scenario;s.template.fairStarts=false
 s.resources=s.resources.filter(r=>r[0]<100);s.sites=s.sites.filter(r=>r[0]===0);s.units=s.units.filter(r=>r[0]===0)
 const mirror=op({source:[31,35,19,16],destination:[131,135],transform:'mirror-x',layers:['resources','civilian-sites','civilian-units'],terrainMode:null,seatMap:[[0,1]]})
 const a=run(s,[mirror,{op:'set_template',template:{...s.template,fairStarts:true}}]),w=make(a.canonical),p=scenarioPreview(w)
 assert.deepEqual(a.scenario.sites,[[0,'home',34,36],[1,'home',146,136]])
 assert.deepEqual(a.scenario.units,[[0,'worker',42,45],[0,'worker',43,45],[1,'worker',137,145],[1,'worker',138,145]])
 assert.equal(p.authoredUnits.length,4);assert.equal(p.authoredSites.length,2)
 assert.deepEqual(p.fairness.rows.map(r=>r.stock),[[180,300,500],[180,300,500]])
 assert.equal(scenarioLint(w).summary.warning,0)
 reject(s,[{...mirror,seatMap:[]}],0,/explicit mapping/)
 reject(s,[{...mirror,seatMap:[[0,1],[0,0]]}],0,/one-to-one/)
 reject(s,[{...mirror,seatMap:[[0,1],[1,1]]}],0,/one-to-one/)
 reject(s,[{...mirror,seatMap:[[0,12]]}],0,/Seat index/)
 reject(s,[{...mirror,source:[34,36,1,1],destination:[34,36],layers:['civilian-sites'],seatMap:[[0,0]]}],0,/overlap/)
 const gen=scenarioTemplate('balanced-two-townships').scenario;gen.template.kind='generated';gen.removals=[[70,70,'food']]
 const ignored=run(gen,[op({source:[70,70,1,1],destination:[80,80],layers:['resources'],terrainMode:null})]);assert.deepEqual(ignored.scenario.removals,gen.removals);assert.equal(ignored.hash,canonicalScenario(gen).hash)
 console.log('Pass actual symmetric two-start resource/house/worker layout, strict fairness gate restored, same-batch ownership remap and generated removals never copied')
}
{
 const s=scenarioTemplate('four-river-crossings').scenario
 // Generic noncivilian roster labels are outside the explicitly civilian
 // copy scope. Validate data only; no related mechanics are exercised.
 s.sites.push([0,'camp',69,75]);s.units.push([0,'rifle',70,75,1],[0,'worker',71,75,null])
 const a=run(s,[op({source:[68,74,4,3],destination:[82,82],layers:['civilian-sites','civilian-units'],terrainMode:null,seatMap:[[0,1]]})])
 assert.equal(a.scenario.sites.filter(r=>r[1]==='camp').length,1)
 assert.equal(a.scenario.units.filter(r=>r[1]==='rifle').length,1)
 assert(a.scenario.units.some(r=>r[0]===1&&r[1]==='worker'&&r[2]===85&&r[3]===83&&r[4]===null))
 const v4=scenarioTemplate('coastal-logistics').scenario
 const b=run(v4,[op({source:[30,35,36,28],destination:[112,40],layers:['civilian-sites','civilian-units'],terrainMode:null,seatMap:[[0,1]]})])
 assert.deepEqual(b.scenario.berths,v4.berths);assert.equal(b.scenario.sites.filter(r=>r[1]==='airport').length,1);assert.equal(b.scenario.sites.filter(r=>r[1]==='heliport').length,1)
 assert(b.scenario.sites.some(r=>r[0]===1&&r[1]==='home'&&r[2]===116&&r[3]===41&&r[4]===0))
 const w=make(b.canonical);assert.equal(scenarioPreview(w).authoredBerths.length,2)
 console.log('Pass V3/V4 explicit civilian-only scope, version-specific row suffix, no noncivilian generic groups or facility/berth copying, actual V4 World')
}
{
 const s=scenarioTemplate('twelve-boroughs').scenario;s.template.fairStarts=false;s.rules.pop=500;s.resources=[];s.sites=[];s.units=[]
 for(let i=0;i<6;i++){
  const [x,y]=s.seats[i].start
  s.resources.push([x+8,y+8,'food',180],[x-8,y+8,'timber',300],[x+8,y,'steel',500])
  for(let j=0;j<20;j++)s.sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
  for(let j=0;j<(i<4?167:166);j++)s.units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14),null])
 }
 const src=copy(s),ops=[]
 for(let i=0;i<6;i++){const[x,y]=s.seats[i].start,[X,Y]=s.seats[i+6].start;ops.push(op({source:[x-24,y-16,54,38],destination:[X-24,Y-16],layers:['resources','civilian-sites','civilian-units'],terrainMode:null,seatMap:[[i,i+6]]}))}
 ops.push({op:'set_template',template:{...s.template,fairStarts:true}})
 const started=performance.now(),a=run(s,ops),applied=performance.now(),w=make(a.canonical),p=scenarioPreview(w),done=performance.now()
 const expected=copy(src)
 for(let i=0;i<6;i++){
  const[x,y]=s.seats[i].start,[X,Y]=s.seats[i+6].start
  for(const r of src.resources.filter(r=>r[0]>=x-24&&r[0]<x+30&&r[1]>=y-16&&r[1]<y+22))expected.resources.push([r[0]+X-x,r[1]+Y-y,r[2],r[3]])
  for(const r of src.sites.filter(r=>r[0]===i))expected.sites.push([i+6,r[1],r[2]+X-x,r[3]+Y-y])
  for(const r of src.units.filter(r=>r[0]===i))expected.units.push([i+6,r[1],r[2]+X-x,r[3]+Y-y,null])
 }
 expected.template.fairStarts=true
 assert.equal(a.hash,canonicalScenario(expected).hash);assert.equal(w.n,448);assert.equal(p.authoredUnits.length,2000);assert.equal(p.authoredSites.length,240);assert.equal(p.fairness.warnings.length,0);assert(w.players.every(p=>p.used<=p.cap))
 console.log('Pass actual six region copies complete 12-seat Colossal with 2,000 workers/240 homes/36 deposits, canonical exact manual equivalent and legal fairness/caps; '+Math.round(applied-started)+' ms edits, '+Math.round(done-applied)+' ms actual World/preview (not FPS)')
}
