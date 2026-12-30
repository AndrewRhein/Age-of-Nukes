import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {canonicalScenario,scenarioRoom,FORMAT,BUILTIN_KEYS,MAX_SITES,MAX_UNITS} from '../engine/scenario_data.mjs'
import {scenarioPreview} from '../engine/scenario_world.mjs'
import {applyScenario,ScenarioTransactionError} from '../engine/scenario_transactions.mjs'
const world=s=>new World(scenarioRoom(s,{watch:true}))
const run=(s,ops)=>applyScenario(s,canonicalScenario(s).hash,ops)
const sites=rows=>({op:'remove_civilian_sites',rows}),units=rows=>({op:'remove_civilian_units',rows})
function fixture(v,count){
 const later=v>=3,turned=v>=4
 const s={format:FORMAT,version:v,name:'Civilian workshop',description:'Keep this',tags:['workshop'],template:{map:'heartland',size:'colossal',seed:42,kind:'blank',opening:'minimal',fairStarts:false},rules:{level:0,resources:1,era:2,pop:500,victory:'conquest',minutes:30,reveal:2,speed:1},seats:Array.from({length:count},(_,i)=>({civ:'builtin:'+BUILTIN_KEYS[i%9],team:0,color:i,bot:false,stock:null,era:null,start:count===2?[[40,50],[400,390]][i]:[[40,160,280,400][i%4],[50,220,390][Math.floor(i/4)]]})),terrain:[[210,150,2,'water']],resources:[[210,160,'timber',500]],removals:[],sites:[],units:[],triggers:{format:'age-of-nukes-scenario-triggers',version:v===5?3:2,objectives:[{id:'town',title:'Town supplies',audience:1}],triggers:[{id:'supplies',name:'Supplies',when:[{kind:'stock',seat:1,resource:'timber',atLeast:300}],effects:[{kind:'complete',objective:'town'}]}],...v===5?{regions:[]}:{}},...turned?{berths:[]}:{}}
 const chosen=[],keep=[]
 for(let i=0;i<count;i++){
  const [x,y]=s.seats[i].start
  const workers=300/count,retained=count===2?18:3
  for(let j=0;j<workers+retained;j++){
   const at=count===2?[20+i*250+3*(j%17),100+i*180+3*Math.floor(j/17)]:[x-20+j%5*3,y+6+Math.floor(j/5)*3]
   const r=[i,'home',...at,...turned?[0]:[]];s.sites.push(r);(j<retained?keep:chosen).push(r)
  }
  for(let j=0;j<workers;j++){
   const at=count===2?[90+i*250+2*(j%15),100+i*180+2*Math.floor(j/15)]:[x+12+j%5*2,y-12+Math.floor(j/5)*2]
   s.units.push([i,'worker',...at,...later?[null]:[]])
  }
 }
 return {s,chosen,keep}
}
function reject(s,ops,stage,re,index=0){
 const h=canonicalScenario(s).hash
 assert.throws(()=>run(s,ops),e=>e instanceof ScenarioTransactionError&&e.stage===stage&&e.operationIndex===(stage==='operation'?index:null)&&re.test(e.message))
 assert.equal(canonicalScenario(s).hash,h)
}
for(const v of [2,3,4,5])for(const count of [2,12]){
 const {s,chosen,keep}=fixture(v,count),base=canonicalScenario(s),before=scenarioPreview(world(base.canonical))
 assert.equal(before.authoredUnits.length,300);assert.equal(chosen.length,300)
 const noHouses=run(s,[sites(chosen)]),directHomes=canonicalScenario({...s,sites:keep})
 assert.equal(noHouses.hash,directHomes.hash);assert.deepEqual(scenarioPreview(world(noHouses.canonical)),scenarioPreview(world(directHomes.canonical)))
 const noWorkers=run(s,[units(s.units)]),directWorkers=canonicalScenario({...s,units:[]})
 assert.equal(noWorkers.hash,directWorkers.hash);assert.deepEqual(scenarioPreview(world(noWorkers.canonical)),scenarioPreview(world(directWorkers.canonical)))
 const ops=[units(s.units),sites(chosen)],both=run(s,ops),expected=canonicalScenario({...s,units:[],sites:keep})
 assert.equal(both.hash,expected.hash);assert.equal(applyScenario(base.canonical,base.hash,JSON.stringify(ops)).hash,expected.hash)
 assert.deepEqual(scenarioPreview(world(both.canonical)),scenarioPreview(world(expected.canonical)))
 assert.equal(canonicalScenario(s).hash,base.hash)
 assert.deepEqual(both.scenario.triggers,base.scenario.triggers);assert.deepEqual(both.scenario.seats,base.scenario.seats)
 if(v===5&&count===12){
  reject(s,chosen.map(r=>({op:'remove_site',seat:r[0],x:r[2],y:r[3]})),'operations',/256/)
  reject(s,s.units.map(r=>({op:'remove_unit',seat:r[0],x:r[2],y:r[3]})),'operations',/256/)
 }
 console.log('Pass V'+v+' '+count+' human seats: remove 300 exact homes and 300 workers separately/combined, actual direct World parity, retained population/other rows')
}
{
 const {s,chosen}=fixture(5,12),a=chosen[0],u=s.units[0],changed=[...a];changed[0]=1
 reject(s,[sites([])],'operation',/1–1024/);reject(s,[units([])],'operation',/1–4096/)
 reject(s,[sites(Array(MAX_SITES+1).fill(a))],'operation',/1–1024/)
 reject(s,[units(Array(MAX_UNITS+1).fill(u))],'operation',/1–4096/)
 reject(s,[sites([a,a])],'operation',/Row 1: duplicate/)
 reject(s,[units([u,u])],'operation',/Row 1: duplicate/)
 reject(s,[sites([changed])],'operation',/no exact matching/)
 reject(s,[sites([[a[0],'farm',a[2],a[3],0]])],'operation',/no exact matching/)
 reject(s,[units([[u[0],'trade',u[2],u[3],null]])],'operation',/no exact matching/)
 reject(s,[sites([a.slice(0,4)])],'operation',/fields/)
 reject(s,[units([[...u.slice(0,4),1]])],'operation',/null group/)
 reject(s,[sites([[...a.slice(0,4),1]])],'operation',/quarter-turn/)
 reject(s,[sites([[a[0],a[1],0,0,0]])],'operation',/Tile/)
 reject(s,[{...sites([a]),force:true}],'operation',/unexpected/)
 reject(s,[units([u]),sites([a]),units([u])],'operation',/no exact matching/,2)
 const missingStart=[0,'home',...s.seats[0].start,0]
 reject(s,[sites([missingStart])],'operation',/no exact matching/)
 // Existing ready transport facilities are outside the civilian palette.
 const transport=fixture(4,2).s
 const facility=[0,'airport',60,46,1];transport.sites.push(facility);transport.berths=[[0,'airlift',60,46],[0,'airlift',60,46]]
 const existingTransport=canonicalScenario(transport);world(existingTransport.canonical)
 reject(transport,[sites([facility])],'operation',/only authored civilian/)
 const kept=run(transport,[sites([transport.sites[20]])])
 assert.deepEqual(kept.scenario.berths,existingTransport.scenario.berths)
 assert(kept.scenario.sites.some(r=>r.every((v,i)=>v===facility[i])))
 world(kept.canonical)
 const roadFixture=fixture(5,2).s
 const roadRows=[[0,'road',202,180,0],[0,'road',204,180,0],[1,'road',206,180,0]]
 roadFixture.sites.push(...roadRows);world(canonicalScenario(roadFixture).canonical)
 const roadSubset=run(roadFixture,[sites(roadRows.slice(0,2))])
 assert.equal(roadSubset.hash,canonicalScenario({...roadFixture,sites:roadFixture.sites.filter(r=>!roadRows.slice(0,2).includes(r))}).hash)
 world(roadSubset.canonical)
 const noHousing=run(s,[sites(s.sites)])
 assert.throws(()=>world(noHousing.canonical),/population capacity/)
 assert.equal(run(s,[sites([a])]).hash,run(s,[{op:'remove_site',seat:a[0],x:a[2],y:a[3]}]).hash)
 assert.equal(run(s,[units([u])]).hash,run(s,[{op:'remove_unit',seat:u[0],x:u[2],y:u[3]}]).hash)
 const v1={format:FORMAT,version:1,name:'Legacy',template:{map:'heartland',size:'small',seed:42},rules:s.rules,seats:s.seats.slice(0,2).map(({start,...rest})=>rest),terrain:[],resources:[]}
 reject(v1,[sites([a])],'operation',/version 1/);reject(v1,[units([u])],'operation',/version 1/)
 console.log('Pass legacy caps and scoped exact rows, wrong owner/kind/version suffix/duplicate/missing/generated/extra data, later rollback, actual housing validation, untouched original single remove')
}
