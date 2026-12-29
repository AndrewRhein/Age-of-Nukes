import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,MAX_OPERATIONS,MAX_OPERATION_BYTES,MAX_BRUSH_TOUCHES,ScenarioTransactionError} from '../engine/scenario_transactions.mjs'
const copy=structuredClone
function fixture(version=2,size='small',count=2){
 const v2=version>=2,v4=version===4
 return {format:FORMAT,version,name:'Authoring workshop',template:{map:'heartland',size,seed:42,...v2?{kind:'blank',opening:'minimal',fairStarts:false}:{}},
 rules:{level:0,resources:1,era:2,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%9],team:i%2+1,color:i,bot:i>1,stock:null,era:null,...v2?{start:null}:{}})),
 terrain:[],resources:[],...v2?{description:'',tags:[],removals:[],sites:[],units:[],triggers:null}:{},...v4?{berths:[]}:{}}
}
const fixed=(v=2)=>{const s=fixture(v);s.seats[0].start=[40,40];s.seats[1].start=[140,140];return s}
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const world=s=>new World(scenarioRoom(s,{watch:true}))
function reject(s,ops,stage,index,message,hash=canonicalScenario(s).hash){
 assert.throws(()=>applyScenario(s,hash,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===index&&message.test(e.message))
}
const land=(x,y,w=1,h=1)=>({op:'paint',x,y,width:w,height:h,brush:'land'})
const metadata={op:'set_metadata',changes:{name:'New name'}}
{
 const base=fixture(1),original=canonicalScenario(base),ops=[metadata,{op:'set_seat',seat:0,changes:{stock:[1,2,3,4,5]}},{op:'set_rules',changes:{pop:750}},land(70,70,10,3),{op:'erase_paint',x:72,y:71,width:3,height:1},{op:'paint',x:73,y:71,width:1,height:1,brush:'water'},{op:'put_resource',row:[80,80,'food',100]},{op:'put_resource',row:[80,80,'timber',200]}]
 const a=run(base,ops),b=applyScenario(original.canonical,original.hash,JSON.stringify(ops))
 assert.equal(a.hash,b.hash);assert.equal(a.baseHash,original.hash);assert.equal(a.operationCount,ops.length)
 assert.deepEqual(a.scenario.terrain,[[70,70,10,'land'],[70,71,2,'land'],[73,71,1,'water'],[75,71,5,'land'],[70,72,10,'land']])
 assert.deepEqual(a.scenario.resources,[[80,80,'timber',200]])
 assert.equal(a.scenario.name,'New name');assert.equal(a.scenario.rules.pop,750);assert.deepEqual(a.scenario.seats[0].stock,[1,2,3,4,5])
 assert.equal(canonicalScenario(base).hash,original.hash)
 assert.equal(run(a.scenario,[{op:'remove_resource',x:80,y:80}]).scenario.resources.length,0)
 reject(base,[metadata], 'base',null,/changed/,'0'.repeat(64))
 reject(base,'[{"op":"paint","op":"set_metadata","changes":{"name":"X"}}]','operations',null,/repeated/)
 reject(base,Array(MAX_OPERATIONS+1).fill(metadata),'operations',null,/256/)
 reject(base,' '.repeat(MAX_OPERATION_BYTES+1),'operations',null,/512 KiB/)
 reject(base,[metadata,{op:'eval',script:'anything'}],'operation',1,/Unknown/)
 reject(base,[metadata,{op:'set_metadata',changes:{description:'invalid version'}}],'operation',1,/unexpected/)
 reject(base,[{op:'clear_authored',starts:true}],'operation',0,/version 1/)
 reject(base,[{op:'set_rules',changes:{pop:999}}],'operation',0,/population/)
 reject(base,[{op:'put_resource',row:[80,80,'oil',500]}],'operation',0,/resource kind/)
 reject(base,[{op:'add_units',rows:[[0,'worker',80,80]]}],'operation',0,/version/)
 reject(base,[land(-1,0)],'operation',0,/Brush x/)
 reject(base,[metadata,{op:'set_seat',seat:0,changes:{color:1}}],'final',null,/different color/)
 const swapped=run(base,[{op:'set_seat',seat:0,changes:{color:1}},{op:'set_seat',seat:1,changes:{color:0}}])
 assert.deepEqual(swapped.scenario.seats.map(s=>s.color),[1,0])
 assert.equal(canonicalScenario(base).hash,original.hash)
 console.log('Pass V1 ordered brushes, last edit wins, canonical deterministic raw/object equivalent, stale/malformed/oversized/indexed rejection, rollback and cross-operation seat validation')
}
{
 const s=fixed(2),b=canonicalScenario(s),rows=[[0,'home',34,36],[0,'farm',48,37],[1,'home',134,136]],units=[[0,'worker',42,45],[1,'worker',142,145]]
 const trigger={format:'age-of-nukes-scenario-triggers',version:2,objectives:[],triggers:[{id:'finish',name:'Finish',when:[{kind:'timer',ticks:2}],effects:[{kind:'victory',seat:0}]}]}
 const ops=[{op:'set_metadata',changes:{description:'City',tags:['workshop','city']}},{op:'paint',x:70,y:70,width:12,height:8,brush:'water'},{op:'put_resource',row:[48,48,'food',180]},{op:'put_resource',row:[65,65,'oil',2000]},{op:'add_sites',rows},{op:'add_units',rows:units},{op:'set_triggers',document:trigger}]
 const a=run(s,ops),expected=copy(s);expected.description='City';expected.tags=['city','workshop'];expected.terrain=Array.from({length:8},(_,i)=>[70,70+i,12,'water']);expected.resources=[[48,48,'food',180],[65,65,'oil',2000]];expected.sites=rows;expected.units=units;expected.triggers=trigger
 assert.equal(a.hash,canonicalScenario(expected).hash)
 const w=world(a.canonical),p=scenarioPreview(w);assert.equal(p.authoredSites.length,3);assert.equal(p.authoredUnits.length,2);assert(w.scenarioTriggers)
 const removed=run(a.scenario,[{op:'remove_unit',seat:0,x:42,y:45},{op:'remove_site',seat:0,x:34,y:36},{op:'set_triggers',document:null}])
 assert.equal(removed.scenario.units.length,1);assert.equal(removed.scenario.sites.length,2);assert.equal(removed.scenario.triggers,null)
 reject(s,[{op:'add_sites',rows:[rows[0],rows[0]]}],'operation',0,/overlap/)
 reject(s,[{op:'add_units',rows:[[0,'worker',42,45],[1,'worker',42,45]]}],'operation',0,/overlap/)
 reject(s,[{op:'remove_unit',seat:0,x:42,y:45}],'operation',0,/matching/)
 reject(s,[{op:'remove_generated',row:[70,70,'food']}],'operation',0,/blank/)
 reject(s,[{op:'set_template',template:{...s.template,size:'colossal'}}],'operation',0,/clearing/)
 reject(s,[{op:'set_seats',seats:[...s.seats,{...s.seats[1],color:2,bot:true,start:null}]}],'operation',0,/clearing/)
 const cleared=run(a.scenario,[{op:'clear_authored',starts:true},{op:'set_template',template:{...s.template,size:'colossal'}},{op:'set_triggers',document:null}])
 assert.deepEqual(cleared.scenario.seats.map(p=>p.start),[null,null]);assert.equal(cleared.scenario.terrain.length,0);assert.equal(cleared.scenario.units.length,0);assert.equal(world(cleared.canonical).n,448)
 const generated=fixture(2);generated.template.kind='generated';generated.template.opening='standard'
 const gw=world(generated),resource=gw.objs.find(o=>o.i<0&&o.r!==undefined&&o.r<3&&o.x>5&&o.y>5),r=[Math.floor(resource.x),Math.floor(resource.y),['food','timber','steel'][resource.r]]
 const removedGenerated=run(generated,[{op:'remove_generated',row:r}]);assert.equal(removedGenerated.scenario.removals.length,1)
 assert.equal(run(removedGenerated.scenario,[{op:'restore_generated',row:r}]).hash,canonicalScenario(generated).hash)
 assert.equal(canonicalScenario(s).hash,b.hash)
 console.log('Pass V2 authored rows, canonical nested triggers, geometry reset before resize, generated resource removal/restore and real World result')
}
{
 const s=fixed(3),list=[[0,'worker',42,45,null],[1,'worker',142,145,null]]
 const a=run(s,[{op:'add_units',rows:list}]);assert.deepEqual(a.scenario.units,list)
 reject(s,[{op:'add_units',rows:[[0,'worker',42,45,1]]}],'operation',0,/null group/)
 reject(s,[{op:'add_sites',rows:[[0,'home',60,60,1]]}],'operation',0,/fields/)
 reject(s,[{op:'add_berths',rows:[[0,'airlift',60,60]]}],'operation',0,/version 3/)
 const g=run(s,[{op:'add_units',rows:[[0,'rifle',70,70,1],[0,'rifle',71,70,1],[0,'rifle',72,70,1]]},{op:'remove_group',seat:0,group:1}])
 assert.equal(g.hash,canonicalScenario(s).hash)
 console.log('Pass V3 explicit generic group operations, exact placement rows, unsupported V4 berth rejected')
}
{
 const s=fixed(4),ops=[{op:'add_sites',rows:[[0,'airport',60,46,1],[0,'home',32,35,0]]},{op:'add_berths',rows:[[0,'airlift',60,46],[0,'airlift',60,46]]},{op:'remove_berth',row:[0,'airlift',60,46]}]
 const a=run(s,ops),p=scenarioPreview(world(a.canonical));assert.equal(p.authoredBerths.length,1)
 const b=run(a.scenario,[{op:'clear_berths',seat:0,x:60,y:46},{op:'remove_site',seat:0,x:60,y:46}]);assert.equal(b.scenario.berths.length,0)
 reject(s,[{op:'add_sites',rows:[[0,'home',60,60,1]]}],'operation',0,/quarter-turn/)
 reject(s,[{op:'add_berths',rows:[[0,'airlift',60,46]]}],'final',null,/owned authored airport/)
 reject(s,[{op:'add_units',rows:[[0,'airlift',60,46,null]]}],'operation',0,/placement kind/)
 console.log('Pass V4 owned generic ready berth add/remove/clear, actual rotated facility preview and fail-closed unsupported placements')
}
{
 const s=fixture(2,'colossal',12),seats=copy(s.seats),sites=[],units=[]
 for(let i=0;i<12;i++){
  const x=[40,160,280,400][i%4],y=[50,220,390][Math.floor(i/4)];seats[i].start=[x,y]
  for(let j=0;j<20;j++)sites.push([i,'home',x-20+j%5*3,y+6+Math.floor(j/5)*3])
  for(let j=0;j<(i<8?167:166);j++)units.push([i,'worker',x+12+j%14,y-12+Math.floor(j/14)])
 }
 const ops=[{op:'set_seats',seats},{op:'paint',x:0,y:0,width:448,height:448,brush:'land'},{op:'erase_paint',x:0,y:0,width:448,height:448},{op:'add_sites',rows:sites},{op:'add_units',rows:units}]
 const began=performance.now(),a=run(s,ops),applied=performance.now(),w=world(a.canonical),p=scenarioPreview(w)
 assert.equal(a.hash,canonicalScenario({...s,seats,sites,units}).hash)
 assert.equal(p.authoredSites.length,240);assert.equal(p.authoredUnits.length,2000);assert(w.players.every(p=>p.used<=p.cap))
 assert.equal(MAX_BRUSH_TOUCHES,2*448*448)
 reject(s,[land(0,0,448,448),land(0,0,448,448),land(0,0)],'operation',2,/brush work limit/)
 console.log('Pass 12-seat Colossal atomic 401,408 brush touches, 240 houses, 2,000 workers, actual World preview + legal caps; '+(applied-began).toFixed(0)+' ms operations, '+(performance.now()-applied).toFixed(0)+' ms final preview/test (not FPS)')
}
