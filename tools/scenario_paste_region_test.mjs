import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,FORMAT} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError,MAX_BRUSH_TOUCHES} from '../engine/scenario_transactions.mjs'
const world=s=>new World(scenarioRoom(s,{watch:true}))
const preview=s=>scenarioPreview(world(canonicalScenario(s).canonical))
const run=(d,ops)=>applyScenario(d,canonicalScenario(d).hash,ops)
const copy=structuredClone
function base(v,count){
 const s=scenarioTemplate(count===12?'twelve-boroughs':'balanced-two-townships').scenario
 s.version=v;s.template.fairStarts=false;s.seats.forEach((p,i)=>{p.bot=false;p.team=0;p.color=i})
 s.sites=s.sites.map(r=>v>=4?[...r.slice(0,4),0]:r.slice(0,4));s.units=s.units.map(r=>v>=3?[...r.slice(0,4),null]:r.slice(0,4))
 if(v>=4)s.berths=[];else delete s.berths
 s.triggers={format:'age-of-nukes-scenario-triggers',version:v===5?3:2,objectives:[{id:'town',title:'Town supplies',audience:1}],triggers:[{id:'supplies',name:'Supplies',when:[{kind:'stock',seat:1,resource:'timber',atLeast:300}],effects:[{kind:'complete',objective:'town'}]}],...v===5?{regions:[{id:'yard',name:'Yard',x:80,y:80,width:5,height:5}]}:{}}
 return s
}
function fixture(v,count){
 const s=base(v,count),[x,y]=count===2?[70,70]:[100,100],owner=count===2?0:11
 s.name='Reusable source';s.description='Never copied';s.tags=['source']
 s.terrain.push([x-1,y,3,'water'],[x+5,y+4,2,'land']);s.resources.push([x+11,y+3,'timber',777]);s.sites.push([owner,'home',x+4,y+4,...v>=4?[0]:[]]);s.units.push([owner,'worker',x+9,y+9,...v>=3?[null]:[]])
 return s
}
const makeOp=(s,d,transform='copy',extra={})=>{
 const p=canonicalScenario(s),small=s.seats.length===2
 return {op:'paste_region',sourceScenario:p.canonical,sourceHash:p.hash,source:[...small?[70,70]:[100,100],16,14],destination:small?[100,100]:[70,70],transform,layers:['terrain','resources','civilian-sites','civilian-units'],seatMap:small?[[0,11]]:[[11,0]],...extra}
}
const cases={
 copy:{paint:[[0,0],[1,0],[5,4],[6,4]],resource:[11,3],home:[4,4],worker:[9,9]},
 'mirror-x':{paint:[[15,0],[14,0],[10,4],[9,4]],resource:[4,3],home:[11,4],worker:[6,9]},
 'mirror-y':{paint:[[0,13],[1,13],[5,9],[6,9]],resource:[11,10],home:[4,9],worker:[9,4]},
 'rotate-180':{paint:[[15,13],[14,13],[10,9],[9,9]],resource:[4,10],home:[11,9],worker:[6,4]},
 'rotate-90':{paint:[[13,0],[13,1],[9,5],[9,6]],resource:[10,11],home:[9,4],worker:[4,9]},
 'rotate-270':{paint:[[0,15],[0,14],[4,10],[4,9]],resource:[3,4],home:[4,11],worker:[9,6]}
}
function expected(d,op,version,points){
 const out=copy(d),[dx,dy]=op.destination,owner=op.seatMap[0][1]
 for(const [i,[x,y]] of points.paint.entries())out.terrain.push([dx+x,dy+y,1,i<2?'water':'land'])
 out.resources.push([dx+points.resource[0],dy+points.resource[1],'timber',777])
 out.sites.push([owner,'home',dx+points.home[0],dy+points.home[1],...version>=4?[0]:[]])
 out.units.push([owner,'worker',dx+points.worker[0],dy+points.worker[1],...version>=3?[null]:[]])
 return out
}
function reject(d,ops,re,index=0){
 const hash=canonicalScenario(d).hash
 assert.throws(()=>run(d,ops),e=>e instanceof ScenarioTransactionError&&e.stage==='operation'&&e.operationIndex===index&&re.test(e.message))
 assert.equal(canonicalScenario(d).hash,hash)
}
for(const v of [2,3,4,5])for(const count of [2,12]){
 const source=fixture(v,count),d=base(v,count===2?12:2),src=canonicalScenario(source),dst=canonicalScenario(d),p=preview(source)
 assert.equal(p.n,count===2?184:448)
 for(const [transform,points] of Object.entries(cases)){
  const op=makeOp(source,d,transform),a=run(d,[op]),direct=canonicalScenario(expected(d,op,v,points))
  assert.equal(a.hash,direct.hash,transform);assert.deepEqual(preview(a.scenario),preview(direct.scenario))
  assert.equal(canonicalScenario(source).hash,src.hash);assert.equal(canonicalScenario(d).hash,dst.hash)
  assert.deepEqual(a.scenario.seats,dst.scenario.seats);assert.deepEqual(a.scenario.triggers,dst.scenario.triggers);assert.equal(a.scenario.name,dst.scenario.name)
 }
 console.log('Pass V'+v+' '+count+'→'+d.seats.length+' human seats: all six non-square transforms, source clipping, exact destination canonical and actual World preview, remapped owner, old data unchanged')
}
{
 const source=fixture(5,12),d=base(5,2),op=makeOp(source,d),src=canonicalScenario(source),dst=canonicalScenario(d)
 reject(d,[{...op,sourceHash:'0'.repeat(64)}],/Source scenario changed/)
 reject(d,[{...op,sourceScenario:JSON.stringify(JSON.parse(src.canonical),null,2)}],/exact canonical/)
 reject(d,[{...op,sourceScenario:'not JSON'}],/Invalid scenario JSON/)
 reject(d,[{...op,sourceScenario:src.scenario}],/literal canonical/)
 reject(d,[{...op,sourceScenario:src.canonical.replace('"version":5','"version":5,"version":5')}],/repeated/)
 const wrong=canonicalScenario(fixture(4,12));reject(d,[{...op,sourceScenario:wrong.canonical,sourceHash:wrong.hash}],/versions must match/)
 reject(d,[{...op,source:[447,100,2,14]}],/Source width/)
 reject(d,[{...op,destination:[180,180]}],/Destination x/)
 reject(d,[{...op,seatMap:[[12,0]]}],/Source seat index/)
 reject(d,[{...op,seatMap:[[11,2]]}],/Seat index/)
 reject(d,[{...op,seatMap:[[0,0]]}],/explicit mapping/)
 reject(d,[{...op,seatMap:[[11,0],[0,0]]}],/one-to-one/)
 reject(d,[{...op,terrainMode:'replace'}],/unexpected/)
 reject(d,[{...op,layers:['starts']}],/allowed region copy layers/)
 reject(d,[{...op,layers:['resources'],seatMap:[[11,0]]}],/explicit seat mapping only/)
 const existingPaint=copy(d);existingPaint.terrain.push([70,70,1,'water']);reject(existingPaint,[op],/unrelated authored terrain/)
 const emptyPaint=copy(d);emptyPaint.terrain.push([84,82,1,'land']);const preserved=run(emptyPaint,[op]).scenario;assert(preserved.terrain.some(r=>r[0]===84&&r[1]===82&&r[3]==='land'))
 const existingDeposit=copy(d);existingDeposit.resources.push([81,73,'food',100]);reject(existingDeposit,[op],/already has an authored resource/)
 const existingSite=copy(d);existingSite.sites.push([0,'home',74,74,0]);reject(existingSite,[op],/Authored sites overlap/)
 const existingUnit=copy(d);existingUnit.units.push([0,'worker',79,79,null]);reject(existingUnit,[op],/Authored units overlap/)
 reject(d,[{op:'set_metadata',changes:{name:'Must not persist'}},{...op,sourceHash:'1'.repeat(64)}],/Source scenario changed/,1)
 const illegal=run(d,[{...op,destination:[36,36]}]);assert.throws(()=>world(illegal.canonical),/protected|resource|footprint|starting/i)
 assert.equal(canonicalScenario(d).hash,dst.hash)
 const neutral=run(d,[{...op,layers:['resources'],seatMap:[]}]);assert.equal(neutral.scenario.resources.length,d.resources.length+1);assert.equal(neutral.scenario.sites.length,d.sites.length)
 const sourceNoOp={...op,source:[0,0,1,1]};assert.equal(run(d,[sourceNoOp]).hash,dst.hash)
 // Existing actual authored transport facility outside the civilian palette.
 const transport=fixture(4,2);transport.sites.push([0,'airport',60,46,1]);transport.berths=[[0,'airlift',60,46]]
 preview(transport)
 const t=base(4,12),tp=makeOp(transport,t,'copy',{source:[55,42,10,10],layers:['civilian-sites'],seatMap:[[0,11]]})
 assert.equal(run(t,[tp]).hash,canonicalScenario(t).hash)
 const full=base(5,12),fullOp=makeOp(full,full,'copy',{source:[0,0,448,448],destination:[0,0],layers:['terrain'],seatMap:[]})
 assert.equal(MAX_BRUSH_TOUCHES,401408);reject(full,[fullOp],/brush work limit/)
 console.log('Pass exact source canonical/hash/version/domain/owner/field/bounds guards, authored collision including same material, empty overlay, scoped exclusions, rollback and actual final World proof')
}
{
 const legacy=(size,seed)=>({format:FORMAT,version:1,name:'V1 reused terrain',template:{map:'heartland',size,seed},rules:base(2,2).rules,seats:base(2,2).seats.map(({start,...p})=>p),terrain:[],resources:[]})
 const s=legacy('small',42),d=legacy('medium',73)
 function tile(p){const mask=Buffer.from(p.resourceMask,'base64');for(let y=3;y<p.n-3;y++)for(let x=3;x<p.n-3;x++)if(mask[x+y*p.n])return [x,y];throw Error('no actual free tile')}
 const at=tile(preview(s)),to=tile(preview(d));s.resources.push([...at,'food',321]);const src=canonicalScenario(s);preview(s)
 const op={op:'paste_region',sourceScenario:src.canonical,sourceHash:src.hash,source:[...at,1,1],destination:to,transform:'copy',layers:['resources'],seatMap:[]}
 const a=run(d,[op]),e=canonicalScenario({...d,resources:[[...to,'food',321]]})
 assert.equal(a.hash,e.hash);assert.deepEqual(preview(a.scenario),preview(e.scenario));reject(d,[{...op,layers:['civilian-sites']}],/version 1/)
 console.log('Pass independent generated V1 resource paste across dimensions and authored-only legacy restrictions')
}
