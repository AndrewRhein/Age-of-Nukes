// Genuine civilian resource balancing only. No attacks, game tick or
// combat planner work is needed to exercise the ordinary worker order.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {employ} from '../engine/city.mjs'
import {access} from '../engine/economy.mjs'
import {encode,decode} from '../engine/save.mjs'

const baseline=process.argv.includes('--before')
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function fixture(count,extra={},protect=false){
 const {scenario:scenarioMarker,...roomExtra}=extra
 const room={players:Array.from({length:count},(_,i)=>({civ:i%4,bot:i!==0})),seed:301,map:0,size:0,peace:true,mode:0,...roomExtra}
 const w=new World(room)
 // Isolate the guard on an already-created ordinary fixture; authored
 // document construction is covered by the common setup/compatibility gate.
 if(scenarioMarker)w.room.scenario={}
 const p=w.players[1]
 w.objs=[];w.owned=[];w.ids={};w.army=[]
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const hq=w.add(p.id,'hq',76,84),farm=w.add(p.id,'farm',104,84),mine=w.add(p.id,'mine',105,97),lumber=w.add(p.id,'lumber',105,104)
 p.hq=hq
 const a=w.node(80,90,0),b=w.node(101,90,0),ore=w.node(101,95,2)
 const crew=[[79.5,89.5,a],[100.5,94.5,b],[100.5,91.5,b],[102.5,91.5,b]].map(([x,y,source])=>{
  const u=w.add(p.id,'worker',x,y)
  w.order(u,source.x,source.y,source)
  return u
 })
 w.recount();w.tick=100;p.stock=[5000,5000,0,0,0]
 if(protect){crew[1].busy=1;crew[2].route.push({x:113,y:100})}
 const m={want:[380,330,220],sources:[[{a,haul:8},{a:b,haul:8}],[],[{a:ore,haul:3}]],threats:[]}
 const s={sites:[hq,farm,mine,lumber],workers:crew}
 assert(crew.every(u=>u.job==='gather'&&u.resource===0&&!u.cargo))
 assert(crew.every(u=>access(w,u,ore)))
 return {w,p,m,s,crew,ore}
}
for(const count of [2,4,12]){
 for(const extra of [{},{civilianPlanner:1},{civilianPlanner:1,localPlaytestRulesVersion:1},{civilianPlanner:1,localPlaytestRulesVersion:1,code:'legacy'},{civilianPlanner:1,localPlaytestRulesVersion:1,watch:true},{civilianPlanner:1,localPlaytestRulesVersion:1,scenario:true},{code:"SHARED",mode:0,sharedRulesVersion:1,sharedRules:4},{code:"SHARED",mode:0,sharedRules:4},{code:"SHARED",mode:0,sharedRulesVersion:1,sharedRules:3},...[[2,4],[2,7],[2,15],[3,20],[3,36],[3,52],[3,63]].map(([sharedRulesVersion,sharedRules])=>({code:"SHARED",mode:0,sharedRulesVersion,sharedRules}))]){
  const {w,p,m,s,crew,ore}=fixture(count,extra)
  const before=p.stock.slice()
  const distances=crew.map(u=>gap(u,ore))
  employ(w,p,m,s)
  const moved=crew.filter(u=>u.resource===2&&u.job==='gather')
  assert.equal(moved.length,1,JSON.stringify(extra))
  const enabled=!baseline&&(extra.civilianPlanner===1&&extra.localPlaytestRulesVersion===1&&!extra.code&&!extra.watch&&!extra.scenario||extra.code==="SHARED"&&!!(extra.sharedRules&4)&&[1,2,3].includes(extra.sharedRulesVersion))
  assert.equal(moved[0].id,crew[enabled?1:0].id,JSON.stringify(extra))
  assert.deepEqual(p.stock,before,'No free resource credit or charge on ordinary reassignment')
  assert.equal(m.moved,w.tick)
  console.log(JSON.stringify({count,extra,worker:moved[0].id,initialTiles:distances[crew.indexOf(moved[0])],savedWalk:distances[0]-distances[crew.indexOf(moved[0])] }))
 }
 const {w,p,m,s,crew}=fixture(count,{civilianPlanner:1,localPlaytestRulesVersion:1},true)
 employ(w,p,m,s)
 assert.equal(crew.find(u=>u.resource===2)?.id,crew[baseline?0:3].id,'Do not disrupt invested labor or queued work')
 assert.equal(crew[1].busy,1);assert.equal(crew[2].route.length,1)
 const b=decode(encode(w))
 assert.deepEqual(b.room,w.room,'Local rule marker survives an ordinary save roundtrip')
 assert.deepEqual(b.owned.map(u=>[u.id,u.job,u.source,u.resource,u.cargo,u.route]),w.owned.map(u=>[u.id,u.job,u.source,u.resource,u.cargo,u.route]))
}
console.log('Pass: real civilian reassignment nearest eligible worker, exact opt-in and legacy guards, protected jobs, unchanged stock, saved identity at 2/4/12 seats')
