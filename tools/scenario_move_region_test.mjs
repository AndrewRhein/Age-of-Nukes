import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom} from '../engine/scenario_data.mjs'
import {scenarioTemplate} from '../engine/scenario_templates.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError,MAX_BRUSH_TOUCHES} from '../engine/scenario_transactions.mjs'
const copy=structuredClone
const world=s=>new World(scenarioRoom(s,{server:{code:'local-move-qa',start:1},members:s.seats.filter(p=>!p.bot).map((_,i)=>({name:'Author '+i}))}))
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const move=(source,destination,transform='copy',layers=['terrain','resources','civilian-sites','civilian-units'])=>({op:'move_region',source,destination,transform,layers})
const reject=(s,ops,stage,pattern,index=0)=>{const hash=canonicalScenario(s).hash;assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===(stage==='final'?null:index)&&pattern.test(e.message));assert.equal(canonicalScenario(s).hash,hash)}
function fixture(v,count=2){
 const s=scenarioTemplate(count===12?'twelve-boroughs':'balanced-two-townships').scenario
 s.version=v;s.template.fairStarts=false;s.seats.forEach((p,i)=>{p.bot=false;p.team=0;p.color=i});s.rules.level=0;s.rules.era=1;s.rules.victory='conquest'
 s.sites=s.sites.map(r=>v>=4?[...r.slice(0,4),0]:r.slice(0,4));s.units=s.units.map(r=>v>=3?[...r.slice(0,4),null]:r.slice(0,4))
 s.terrain.push([80,80,3,'water']);s.resources.push([80,90,'timber',567]);s.sites.push(v>=4?[0,'home',90,90,0]:[0,'home',90,90]);s.units.push(v>=3?[0,'worker',94,95,null]:[0,'worker',94,95],v>=3?[0,'worker',95,95,null]:[0,'worker',95,95])
 if(v>=4){s.berths=[];if(count===2){s.sites.push([0,'airport',60,46,1]);s.berths.push([0,'airlift',60,46],[0,'airlift',60,46])}}
 else delete s.berths
 s.triggers={format:'age-of-nukes-scenario-triggers',version:v===5?3:2,objectives:[{id:'town',audience:1,title:'Town supplies'}],triggers:[{id:'milestone',name:'Milestone',when:[{kind:'stock',seat:1,resource:'timber',atLeast:300}],effects:[{kind:'complete',objective:'town'}]}]}
 if(v===5)s.triggers.regions=[{id:'yard',name:'Town yard',x:80,y:80,width:8,height:8}]
 return s
}
// Independent explicit expected row shifts for each non-square transform.
const transformCases={
 copy:{paint:[[110,70],[111,70],[112,70]],resource:[110,80],home:[120,80],workers:[[124,85],[125,85]]},
 'mirror-x':{paint:[[125,70],[124,70],[123,70]],resource:[125,80],home:[115,80],workers:[[111,85],[110,85]]},
 'mirror-y':{paint:[[110,88],[111,88],[112,88]],resource:[110,78],home:[120,78],workers:[[124,73],[125,73]]},
 'rotate-180':{paint:[[125,88],[124,88],[123,88]],resource:[125,78],home:[115,78],workers:[[111,73],[110,73]]},
 'rotate-90':{paint:[[128,70],[128,71],[128,72]],resource:[118,70],home:[118,80],workers:[[113,84],[113,85]]},
 'rotate-270':{paint:[[110,85],[110,84],[110,83]],resource:[120,85],home:[120,75],workers:[[125,71],[125,70]]}
}
// Use source origin [80,80], width16,height19; row coordinates above use
// destination [110,70]. Build explicit remove/erase/add equivalent, not
// another invocation of the production transformation helper.
function manual(s,points){
 const out=copy(s);out.terrain=out.terrain.filter(r=>r[0]!==80||r[1]!==80);for(const [x,y] of points.paint)out.terrain.push([x,y,1,'water'])
 out.resources=out.resources.filter(r=>r[0]!==80||r[1]!==90);out.resources.push([...points.resource,'timber',567])
 const home=out.sites.find(r=>r[2]===90&&r[3]===90);out.sites=out.sites.filter(r=>r!==home);out.sites.push([home[0],home[1],...points.home,...home.slice(4)])
 const workers=out.units.filter(r=>r[3]===95&&(r[2]===94||r[2]===95));out.units=out.units.filter(r=>!workers.includes(r));for(let i=0;i<workers.length;i++)out.units.push([workers[i][0],workers[i][1],...points.workers[i],...workers[i].slice(4)])
 return out
}
for(const version of [2,3,4,5])for(const count of [2,12]){
 const s=fixture(version,count),base=canonicalScenario(s),prior=world(base.scenario)
 const op=move([79,79,18,20],[80,79]),a=run(s,[op]),expected=manual(s,{paint:[[81,80],[82,80],[83,80]],resource:[81,90],home:[91,90],workers:[[95,95],[96,95]]})
 assert.equal(a.hash,canonicalScenario(expected).hash);assert.equal(a.hash,applyScenario(base.canonical,base.hash,JSON.stringify([op])).hash)
 const after=world(a.scenario);assert.equal(after.n,prior.n);assert.equal(after.room.players.filter(p=>!p.bot).length,count)
 assert.deepEqual(a.scenario.seats,base.scenario.seats);assert.deepEqual(a.scenario.triggers,base.scenario.triggers);assert.deepEqual(a.scenario.removals,base.scenario.removals);assert.deepEqual(a.scenario.berths,base.scenario.berths)
 assert.equal(after.scenarioLayout.sites.length,prior.scenarioLayout.sites.length);assert.equal(after.scenarioLayout.units.length,prior.scenarioLayout.units.length)
 assert.equal(canonicalScenario(s).hash,base.hash)
 assert.equal(run(s,[move([79,79,18,20],[79,79])]).hash,base.hash)
 console.log(`Pass V${version} ${count} human seats: overlapping district relocation, exact explicit World result, stable owners/counts/starts/trigger document, no-op exact`)
}
{
 const s=fixture(2),base=canonicalScenario(s)
 for(const [name,points] of Object.entries(transformCases)){
  const a=run(s,[move([80,80,16,19],[110,70],name)]),expected=manual(s,points)
  assert.equal(a.hash,canonicalScenario(expected).hash,name);world(a.scenario)
 }
 const oldCopy={op:'copy_region',source:[79,79,18,20],destination:[80,79],transform:'copy',layers:['terrain','resources','civilian-sites','civilian-units'],terrainMode:'overlay',seatMap:[[0,0]]}
 reject(s,[oldCopy],'operation',/overlap/)
 const collide=copy(s);collide.terrain.push([83,80,1,'land']);reject(collide,[move([80,80,3,1],[81,80],'copy',['terrain'])],'operation',/unrelated authored terrain/)
 const unused=copy(s);unused.terrain.push([84,80,1,'land']);const result=run(unused,[move([80,80,3,1],[81,80],'copy',['terrain'])]);assert(result.scenario.terrain.some(r=>r[0]===84&&r[1]===80&&r[3]==='land'))
 const sameMaterial=copy(s);sameMaterial.terrain.push([83,80,1,'water']);reject(sameMaterial,[move([80,80,3,1],[81,80],'copy',['terrain'])],'operation',/unrelated authored terrain/)
 const res=copy(s);res.resources.push([81,90,'food',123]);reject(res,[move([80,90,1,1],[81,90],'copy',['resources'])],'operation',/unrelated authored resource/)
 const unit=copy(s);unit.units.push([1,'worker',96,95]);reject(unit,[move([94,95,2,1],[95,95],'copy',['civilian-units'])],'operation',/Unrelated authored units/)
 const site=copy(s);site.sites.push([1,'home',100,90]);reject(site,[move([90,90,1,1],[100,90],'copy',['civilian-sites'])],'operation',/Unrelated authored sites/)
 // Earlier valid edit cannot leak if a later relocation fails.
 reject(s,[{op:'set_metadata',changes:{name:'No partial edit'}},move([80,80,3,1],[183,183],'copy',['terrain'])],'operation',/Destination x/,1)
 reject(s,[{...move([80,80,3,1],[81,80],'copy',['terrain']),seatMap:[[0,1]]}],'operation',/unexpected/)
 reject(s,[move([80,80,3,1],[81,80],'copy',['terrain','terrain'])],'operation',/distinct/)
 reject(s,[move([80,80,16,19],[166,70],'rotate-90',['terrain'])],'operation',/Destination x/)
 const isolated=run(s,[move([80,90,1,1],[81,90],'copy',['resources'])]);assert.deepEqual(isolated.scenario.terrain,base.scenario.terrain);assert.deepEqual(isolated.scenario.sites,base.scenario.sites);assert.deepEqual(isolated.scenario.units,base.scenario.units)
 const cross=run(s,[move([80,90,1,1],[40,40],'copy',['resources'])]);assert.throws(()=>world(cross.scenario),/protected|resource|start/i)
 console.log('Pass all six actual non-square transforms, fail-closed unrelated paint/resources/sites/units, unchanged copy, exact layer selection, destination World collision')
}
{
 const s=fixture(5,12),before=canonicalScenario(s)
 // 448 × 224 × 4 = exact existing cumulative budget. Same-origin move
 // preserves every selected cell and owner; one additional touch is refused.
 assert.equal(MAX_BRUSH_TOUCHES,448*224*4)
 const op=move([0,0,448,224],[0,0],'copy',['terrain']);assert.equal(run(s,[op]).hash,before.hash)
 reject(s,[op,move([0,0,1,1],[0,0],'copy',['terrain'])],'operation',/brush work limit/,1)
 reject(s,[move([0,0,448,448],[0,0],'copy',['terrain'])],'operation',/brush work limit/)
 // The source includes the existing safe transport facility and berths,
 // but these are not part of civilian-sites and therefore never move.
 const a=fixture(4);const fixed=canonicalScenario(a),moved=run(a,[move([60,46,1,1],[61,46],'copy',['civilian-sites'])]);assert.equal(moved.hash,fixed.hash)
}
for(const count of [2,12]){
 const old=fixture(2,count),v1={format:'age-of-nukes-scenario',version:1,name:'V1 relocation',template:{map:'heartland',size:count===12?'colossal':'small',seed:42},rules:old.rules,seats:old.seats.map(({start,...p})=>p),terrain:[],resources:[]}
 const w=world(canonicalScenario(v1).scenario),p=scenarioPreview(w),r=Buffer.from(p.resourceMask,'base64'),t=Buffer.from(p.editMask,'base64'),n=w.n
 let xy=null;for(let y=3;y<n-3&&!xy;y++)for(let x=3;x<n-5;x++)if(r[x+y*n]&&r[x+1+y*n]&&t[x+(y+1)*n]&&t[x+1+(y+1)*n]){xy=[x,y];break}
 assert(xy);const [x,y]=xy;v1.resources=[[x,y,'food',321]];v1.terrain=[[x,y+1,1,'land']];world(canonicalScenario(v1).scenario)
 const a=run(v1,[move([x,y,1,2],[x+1,y],'copy',['terrain','resources'])]);assert.deepEqual(a.scenario.resources,[[x+1,y,'food',321]]);assert.deepEqual(a.scenario.terrain,[[x+1,y+1,1,'land']]);world(a.scenario)
 reject(v1,[move([x,y,1,2],[x+1,y],'copy',['civilian-units'])],'operation',/version 1/)
 console.log(`Pass actual V1 ${count} human seats, authored terrain/resource relocation and V1 civilian layer rejection`)
}

{
 const generated=scenarioTemplate('river-valley-classic').scenario;generated.version=2;Object.assign(generated.template,{kind:'generated',opening:'standard',fairStarts:false});Object.assign(generated,{description:'',tags:[],removals:[],sites:[],units:[],triggers:null});generated.seats.forEach(p=>{p.bot=false;p.start=null})
 const initial=world(canonicalScenario(generated).scenario),preview=scenarioPreview(initial),mask=Buffer.from(preview.removalMask,'base64')
 let at=-1;for(let i=0;i<mask.length;i++)if(mask[i]>=1&&mask[i]<=3&&i%initial.n<initial.n-2){at=i;break}
 assert(at>=0);const x=at%initial.n,y=Math.floor(at/initial.n),kind=['food','timber','steel'][mask[at]-1]
 generated.removals.push([x,y,kind]);const before=canonicalScenario(generated),actual=world(before.scenario)
 assert.equal(Buffer.from(scenarioPreview(actual).removalMask,'base64')[at],0)
 const moved=run(generated,[move([x,y,1,1],[x+1,y],'copy',['terrain','resources'])]);assert.equal(moved.hash,before.hash);assert.deepEqual(moved.scenario.removals,before.scenario.removals)
 console.log('Pass actual generated resource removal preserved; move never copies or relocates generated rows')
}

{
 const edges=[]
 for(const size of ['small','medium','large','huge','vast','colossal']){
  const s=fixture(2);s.template.size=size;const before=world(canonicalScenario(s).scenario),a=run(s,[move([79,79,18,20],[80,79])]),after=world(a.scenario)
  assert.equal(after.n,before.n);edges.push(after.n)
 }
 assert.equal(new Set(edges).size,6);console.log('Pass actual six map sizes, same-dimension move:',edges.join(','))
}
