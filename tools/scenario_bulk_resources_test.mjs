import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS,MAX_RESOURCES} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError,MAX_OPERATIONS} from '../engine/scenario_transactions.mjs'
const world=s=>new World(scenarioRoom(s,{watch:true}))
const add=rows=>({op:'add_resources',rows}),remove=tiles=>({op:'remove_resources',tiles})
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
function base(v,count){
 const later=v>=2
 return {format:FORMAT,version:v,name:'Resource workshop',template:{map:'heartland',size:'colossal',seed:42,...later?{kind:'blank',opening:'minimal',fairStarts:false}:{}},
 rules:{level:0,resources:1,era:2,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},
 seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%9],team:0,color:i,bot:false,stock:null,era:null,...later?{start:[[40,160,280,400][i%4],[40,220,410][Math.floor(i/4)]]}:{} })),
 terrain:[],resources:[],...later?{description:'Keep this',tags:['workshop'],removals:[],sites:[],units:[],triggers:null}:{},...v>=4?{berths:[]}:{}}
}
function rowsFor(p,count,v){
 const mask=Buffer.from(p.resourceMask,'base64'),rows=[]
 for(let y=4;y<p.n-4;y+=6)for(let x=4;x<p.n-4;x+=6)if(mask[x+y*p.n]&&rows.length<count)rows.push([x,y,rows.length===0&&v>=2?'oil':['food','timber','steel'][rows.length%3],1000+rows.length])
 assert.equal(rows.length,count)
 return rows
}
function reject(s,ops,stage,re,index=0){
 const hash=canonicalScenario(s).hash
 assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===(stage==='operation'?index:null)&&re.test(e.message))
 assert.equal(canonicalScenario(s).hash,hash)
}
for(const v of [1,2,3,4,5])for(const seats of [2,12]){
 const s=base(v,seats),before=canonicalScenario(s),initial=scenarioPreview(world(before.canonical))
 const count=v===5&&seats===12?MAX_RESOURCES:300,rows=rowsFor(initial,count,v)
 const added=run(s,[add(rows)]),direct=canonicalScenario({...s,resources:rows})
 assert.equal(added.hash,direct.hash);assert.equal(added.operationCount,1)
 assert.equal(applyScenario(before.canonical,before.hash,JSON.stringify([add(rows)])).hash,direct.hash)
 assert.deepEqual(scenarioPreview(world(added.canonical)),scenarioPreview(world(direct.canonical)))
 assert.equal(added.scenario.resources.length,count)
 const tiles=rows.map(r=>r.slice(0,2)),removed=run(added.scenario,[remove(tiles)])
 assert.equal(removed.hash,before.hash);assert.deepEqual(scenarioPreview(world(removed.canonical)),initial)
 assert.equal(canonicalScenario(s).hash,before.hash)
 if(v===1&&seats===2){
  reject(s,rows.map(row=>({op:'put_resource',row})),'operations',/256/)
  reject(s,[add([[...rows[0].slice(0,2),'oil',100]])],'operation',/resource kind/)
  const generated=initial.nodes[0]
  assert(generated);reject(s,[remove([[Math.floor(generated[0]),Math.floor(generated[1])]])],'operation',/no matching authored resource|Tile/)
 }
 if(v===5&&seats===12){
  reject(added.scenario,[add([[10,10,'food',100]])],'operation',/Too many/)
  reject(s,[add(Array(MAX_RESOURCES+1).fill(rows[0]))],'operation',/1–2048/)
 }
 console.log('Pass V'+v+' '+seats+' seats: '+count+' authored deposits in one operation, exact direct World preview and full remove restores original')
}
{
 const s=base(5,2),p=scenarioPreview(world(canonicalScenario(s).canonical)),rows=rowsFor(p,3,5),first=rows[0],a=run(s,[add([first])]).scenario
 const tile=first.slice(0,2),other=rows[1].slice(0,2)
 reject(s,[add([])],'operation',/1–2048/);reject(s,[remove([])],'operation',/1–2048/)
 reject(s,[add([first,first])],'operation',/Row 1: duplicate resource tile/)
 reject(a,[add([first])],'operation',/already has an authored resource/)
 reject(a,[remove([tile,tile])],'operation',/Row 1: duplicate/)
 reject(a,[remove([tile,other])],'operation',/Row 1: no matching/)
 reject(s,[add([[0,0,'food',100]])],'operation',/Tile/)
 reject(s,[add([[...tile,'food',0]])],'operation',/Stock|stock/)
 reject(s,[add([[...tile,'gold',10]])],'operation',/resource kind/)
 reject(s,[{...add([first]),overwrite:true}],'operation',/unexpected/)
 reject(a,[remove([tile]),add([rows[1]]),remove([other,tile])],'operation',/Row 1: no matching/,2)
 const replacement=[...tile,'timber',5000]
 assert.equal(run(a,[remove([tile]),add([replacement])]).hash,run(a,[{op:'put_resource',row:replacement}]).hash)
 assert.equal(run(a,[{op:'remove_resource',x:tile[0],y:tile[1]}]).hash,canonicalScenario(s).hash)
 const generated=base(5,2);generated.template.kind='generated';generated.template.opening='standard';generated.seats.forEach(p=>p.start=null)
 const generatedWorld=scenarioPreview(world(canonicalScenario(generated).canonical)),removalMask=Buffer.from(generatedWorld.removalMask,'base64')
 const generatedNode=generatedWorld.nodes.find(([x,y,r])=>removalMask[x+y*generatedWorld.n]===r+1);assert(generatedNode)
 const [gx,gy,kind]=generatedNode
 reject(generated,[remove([[gx,gy]])],'operation',/no matching authored resource/)
 const explicit=run(generated,[{op:'remove_generated',row:[gx,gy,['food','timber','steel'][kind]]},add([[gx,gy,'food',321]])])
 world(explicit.canonical);assert.equal(explicit.scenario.removals.length,1)
 const reverted=run(explicit.scenario,[remove([[gx,gy]])]);assert.equal(reverted.scenario.removals.length,1);assert.equal(reverted.scenario.resources.length,0)
 world(reverted.canonical)
 const illegal=run(s,[add([[...s.seats[0].start,'food',100]])])
 assert.throws(()=>world(illegal.canonical),/Resource|resource|protected/i)
 assert.equal(MAX_OPERATIONS,256)
 console.log('Pass indexed malformed/duplicate/existing/missing/cap/bounds/stock/extra-field refusal, later failure rollback, protected World and legacy one-row behavior')
}
