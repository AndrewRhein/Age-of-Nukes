import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Peaceful actual World cargo and civilian paid-plan regression. The test
// stages terrain/stock once, then actual worker extraction, ordinary delete,
// planner orders, normal labor, retry and delivery run the production paths.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {World} from '../engine/sim.mjs'
import {access,nearestDrop} from '../engine/economy.mjs'
import {depotDemand} from '../engine/civilian_depots.mjs'
import {rescueDropOff,develop} from '../engine/city.mjs'
import {dropRescueRoom,strandedDropPlan} from '../engine/civilian_drop_rescue.mjs'
import {capacity} from '../engine/gathering.mjs'
import {price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const kinds=['farm','lumber','mine']
const graph=w=>deserialize(encode(w))
const rulesGraph=w=>{const v=graph(w);delete v.regions;return v}
const total=values=>values.reduce((a,b)=>a+b,0)
const until=(w,done,max=2000,observe=()=>{})=>{for(let i=0;i<max;i++){if(done())return i;w.step();observe()}assert.fail('Civilian cargo rescue did not resolve in '+max+' ticks')}
const cmd=(w,p,ids,kind,what='',o={})=>{w.recount();w.command(p.id,{ids:[ids].flat().map(v=>v.id),kind,what,x:Math.round((o.x||0)*100),y:Math.round((o.y||0)*100),target:o.id})}
const arena=(count=2,flags={})=>{
 const room={players:Array.from({length:count},(_,i)=>({civ:i%9})),seed:41,map:0,size:count===12?5:count===4?2:0,mode:0,peace:true,era:0,gatherPace:200,localPlaytestRulesVersion:1,civilianPlanner:1,...flags}
 const w=new World(room,true)
 w.objs=w.players.map(q=>q.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.army=[]
 w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.wild=[];w.cliffs=[];w.reserves.clear()
 for(const q of w.players)w.footprint(q.hq,j=>w.block[j]=q.hq.id)
 w.layoutChanged();return w
}
function district(w,p,r,{depleted=true,builders=2}={}){
 const h=p.hq,dir=h.x<w.n/2?1:-1,center={x:Math.floor(h.x+dir*23),y:Math.floor(h.y)}
 // A small isolated bank with sufficient ordinary lots; all resources,
 // workers and the original drop are on this side of the water boundary.
 const lo=center.x-10,hi=center.x+10,top=center.y-10,bottom=center.y+10
 assert(lo>2&&hi<w.n-2&&top>2&&bottom<w.n-2,'legal prepared bank')
 for(let y=top;y<=bottom;y++)for(let x=lo;x<=hi;x++)if(x===lo||x===hi||y===top||y===bottom)w.land[x+y*w.n]=0
 const source=w.node(center.x,center.y,r)
 if(depleted)source.stock=capacity(p)*3
 else source.stock=500
 const k=kinds[r],loc=w.snap(k,source.x+dir*5,source.y+4)
 assert(w.site(k,loc,p.id),'actual legal initial drop')
 const lost=w.add(p.id,k,loc.x,loc.y),crew=Array.from({length:3},(_,i)=>w.add(p.id,'worker',source.x-dir*1.5,source.y+(i-1)*.7))
 const hands=Array.from({length:builders},(_,i)=>w.add(p.id,'worker',source.x+dir*5,source.y-4-i))
 w.layoutChanged();w.recount();p.stock=[200,200,0,0,0]
 for(const u of crew){assert(access(w,u,lost)&&!access(w,u,h));w.order(u,source.x,source.y,source)}
 cmd(w,p,lost,'delete')
 const s={sites:[h],workers:[...crew,...hands],hands,hired:new Set(),count:{hq:1}},m={threats:[],rivalLand:()=>false,sources:[[],[],[]]}
 return {w,p,r,k,source,lost,crew,hands,s,m,center}
}
function blocked(r){return r.crew.every(u=>u.job==='blocked'&&u.cargo>0&&!nearestDrop(r.w,u))}
function decision(r,bot=true){const had=Object.hasOwn(r.p,"bot"),previous=r.p.bot;r.p.bot=bot;try{return rescueDropOff(r.w,r.p,r.m,r.s)}finally{if(had)r.p.bot=previous;else delete r.p.bot}}
function candidate(r,bot=true){const had=Object.hasOwn(r.p,"bot"),previous=r.p.bot;r.p.bot=bot;try{return strandedDropPlan(r.w,r.p,r.s)}finally{if(had)r.p.bot=previous;else delete r.p.bot}}
function productionDecision(r){const had=Object.hasOwn(r.p,"bot"),previous=r.p.bot;r.p.bot=true;try{develop(r.w,r.p,r.m,r.s)}finally{if(had)r.p.bot=previous;else delete r.p.bot}}
function plan(r){return r.w.owned.find(o=>o.i===r.p.id&&o.k===r.k&&o.hp>0&&o.plan&&o.build)}
function scenario(count){
 const w=arena(count),rows=w.players.map(p=>district(w,p,p.id%3,{depleted:p.id%2===0}))
 until(w,()=>rows.every(blocked),2000)
 for(const r of rows){
  const {p,crew,k}=r;r.held=total(crew.map(u=>u.cargo));r.original=p.stock.slice();r.spent=p.record.spent;r.initial=p.delivered?.[r.r]||0;r.cost=price(p,k)
  assert.equal(r.held,capacity(p)*3)
  if(p.id===0)assert(!r.source.stock,'actual source depleted; held cargo must still matter')
  assert.equal(depotDemand(w,p,r.s,r.r,()=>true).anchors.length,0,'previous elective depot has no demand for stranded loads')
  const before=crew.map(u=>[u.job,u.cargo,u.task,u.source,u.route])
  const saved=rulesGraph(w)
  // Preview can warm the existing derived region cache, but does not
  // consume RNG or mutate any authoritative World state.
  const a=candidate(r);assert(a&&a.k===k&&r.hands.includes(a.builder))
  assert(w.site(k,a.spot,p.id)&&crew.every(u=>access(w,u,a.spot)))
  assert(isDeepStrictEqual(rulesGraph(w),saved),'pure candidate decision does not change World')
  productionDecision(r);r.depot=plan(r);assert(r.depot&&r.depot.planPaid,'production development path bought the emergency drop')
  assert.deepEqual(r.depot.planPaid,r.cost);assert.deepEqual(p.stock,r.original.map((v,j)=>v-(r.cost[j]||0)));assert.equal(p.record.spent-r.spent,total(r.cost))
  assert.deepEqual(crew.map(u=>[u.job,u.cargo,u.task,u.source,u.route]),before,'loaded workers never retasked')
  assert(!decision(r),'another idle builder cannot create duplicate reachable paid depot')
  assert.equal(p.record.spent-r.spent,total(r.cost))
 }
 const restored=decode(encode(w)),copied=clone(w)
 assert(isDeepStrictEqual(graph(w),graph(restored)));assert(isDeepStrictEqual(graph(w),graph(copied)))
 for(let t=0;t<900&&!rows.every(r=>r.crew.every(u=>!u.cargo));t++){
  for(const game of [w,restored,copied])game.step()
  for(const r of rows)if(r.depot.build)assert.equal(r.p.delivered?.[r.r]||0,r.initial,'no income before actual completed drop')
 }
 assert(isDeepStrictEqual(graph(w),graph(restored))&&isDeepStrictEqual(graph(w),graph(copied)),'normal retries/labor/unload replay')
 for(const r of rows){
  assert(!r.depot.build&&!r.depot.plan);assert(r.crew.every(u=>!u.cargo),'held loads actually unloaded')
  assert.equal((r.p.delivered?.[r.r]||0)-r.initial,r.held);assert.equal(r.p.record.spent-r.spent,total(r.cost))
  assert.equal(r.p.stock[r.r],r.original[r.r]-(r.cost[r.r]||0)+r.held)
 }
 console.log('Pass:',count,'civilian seats, real cargo after lost drop, exactly one paid normal depot, actual delivery, save/clone replay')
}
for(const count of [2,4,12])scenario(count)

function one(count=2){const w=arena(count),r=district(w,w.players[0],2);until(w,()=>blocked(r),2000);return r}
// No wood, no available/reachable empty worker, human seat or disabled
// rule cannot spend resources or abandon a carried load.
for(const mode of ['unaffordable','no-builder','unreachable','queued','human','raw','legacy','watch','remote','scenario']){
 const r=one(),{w,p,hands,s}=r
 if(mode==='unaffordable')p.stock[1]=price(p,'mine')[1]-1
 if(mode==='no-builder')s.hands=[]
 if(mode==='unreachable'){for(const u of hands){u.x=p.hq.x+3;u.y=p.hq.y}w.layoutChanged()}
 if(mode==='queued')for(const u of hands)u.route.push({x:u.x+1,y:u.y})
 if(mode==='raw')delete w.room.localPlaytestRulesVersion
 if(mode==='legacy')delete w.room.civilianPlanner
 if(mode==='watch')w.room.watch=true
 if(mode==='remote')w.room.code='OLD'
 if(mode==='scenario')w.room.scenario={version:1}
 const before=p.stock.slice(),spent=p.record.spent,held=r.crew.map(u=>u.cargo)
 assert(!decision(r,mode!=='human'),mode);assert(!plan(r));assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent);assert.deepEqual(r.crew.map(u=>u.cargo),held)
}
// A reachable completed depot or already paid unfinished compatible depot
// is enough: don't buy another even if a cargo retry has not run yet.
for(const unfinished of [false,true]){
 const r=one(),{w,p,hands}=r,a=candidate(r);assert(a)
 if(unfinished)cmd(w,p,hands[0],'build','mine',a.spot)
 else w.add(0,'mine',a.spot.x,a.spot.y)
 const before=p.stock.slice(),spent=p.record.spent
 assert(!decision(r));assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent)
}
// Stop before work begins leaves an already paid normal foundation. A
// second builder may complete it by an ordinary order, not buy it again.
{
 const r=one(),{w,p,hands}=r;assert(decision(r));const a=plan(r),first=hands.find(u=>u.target===a.id)
 assert(first);cmd(w,p,first,'stop');const before=p.stock.slice(),spent=p.record.spent
 assert(!decision(r));assert.equal(p.record.spent,spent);assert.deepEqual(p.stock,before)
 assert(a.build===spec(p,'mine').time*10&&a.plan)
 const replace=hands.find(u=>u!==first);cmd(w,p,replace,'go','line',a)
 until(w,()=>!a.build,1000);until(w,()=>r.crew.every(u=>!u.cargo),1000)
 assert.equal(p.record.spent,spent)
}
for(const flags of [{mode:1},{city:true},{front:true},{conquest:true},{stress:true},{regicide:true},{watch:true},{code:'OLD'},{scenario:{version:1}},{localPlaytestRulesVersion:2}])assert(!dropRescueRoom({mode:0,localPlaytestRulesVersion:1,civilianPlanner:1,...flags}))
console.log('Pass: no affordable/reachable eligible builder, no human/legacy/Watch/remote/scenario activation, reachable existing plan/drop, Stop and paid ordinary resumption')

for(const seats of [2,4,12])for(const mask of currentSharedMasks){
 const r=one(seats),{w,p}=r;markShared(w.room,mask,true)
 const before=p.stock.slice(),spent=p.record.spent,held=r.crew.map(u=>u.cargo),routes=r.hands.map(u=>structuredClone(u.route))
 assert(!decision(r));assert(!plan(r));assert.deepEqual(p.stock,before);assert.equal(p.record.spent,spent);assert.deepEqual(r.crew.map(u=>u.cargo),held);assert.deepEqual(r.hands.map(u=>u.route),routes)
 console.log('Shared negative paid drop',seats,mask)
}
