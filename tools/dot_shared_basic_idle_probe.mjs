// Actual peaceful civilian worker orders only. The optional initial
// lookahead never runs combat, grants supplies, or changes manual orders.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {World} from '../engine/sim.mjs'
import {employ,initialIdleChoice,IDLE_LOOKAHEAD} from '../engine/city.mjs'
import {access} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const opt={localPlaytestRulesVersion:1,civilianPlanner:1,mode:0}
const walk=(u,o)=>Math.hypot(u.x-o.x,u.y-o.y)
function fixture(count=2,extra={},options={}){
 const {split=false,fill=0,onlyFood=false,saturate=false,protectedRoute=false,human=false}=options
 const w=new World({players:Array.from({length:count},(_,i)=>({civ:i%4,bot:i!==0})),seed:301,map:0,size:0,peace:true,mode:0})
 Object.assign(w.room,extra)
 const p=w.players[1]
 if(human)p.bot=false
 w.objs=[];w.owned=[];w.ids={};w.army=[]
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 if(split)for(let y=0;y<w.n;y++)w.land[90+y*w.n]=0
 const hq=w.add(p.id,'hq',76,84),farm=w.add(p.id,'farm',108,84),mine=w.add(p.id,'mine',78,101)
 p.hq=hq
 const food=w.node(111,94,0),steel=w.node(79,96,2)
 const old=w.add(p.id,'worker',80,93)
 const fillers=Array.from({length:fill},(_,i)=>w.add(p.id,'worker',80+(i%3),88+Math.floor(i/3)))
 const near=w.add(p.id,'worker',110,93)
 const crew=[old,...fillers,near]
 const active=[]
 if(saturate)for(let i=0;i<3;i++){
  const u=w.add(p.id,'worker',109+i%2,96+i)
  w.order(u,food.x,food.y,food);active.push(u);crew.push(u)
 }
 let queued=null
 if(protectedRoute){
  queued=w.add(p.id,'worker',111.5,93.5)
  queued.route.push({x:115,y:93});crew.push(queued)
 }
 w.recount();w.tick=100;p.stock=saturate?[0,5000,0,0,0]:[800,5000,0,0,0]
 const m={want:[380,330,220],sources:[[{a:food,haul:6}],[],onlyFood?[]:[{a:steel,haul:5}]],threats:[],moved:w.tick}
 const s={sites:[hq,farm,mine],workers:crew}
 assert(old.job==='idle'&&near.job==='idle'&&!old.task&&!near.task)
 return {w,p,m,s,old,near,food,steel,crew,fillers,active,queued}
}
function run(f){
 const stock=f.p.stock.slice(),before=f.crew.map(u=>[u.x,u.y])
 employ(f.w,f.p,f.m,f.s)
 assert.deepEqual(f.p.stock,stock,'Initial gathering is not a purchase or free resource credit')
 assert.deepEqual(f.crew.map(u=>[u.x,u.y]),before,'Planner must not teleport workers')
}
const state=f=>f.crew.map(u=>[u.id,u.job,u.source,u.resource,u.cargo,u.route])
for(const count of [2,4,12]){
 const legacy=fixture(count)
 const adaptive=fixture(count,opt)
 const shared=fixture(count,{code:"SHARED",mode:0,sharedRulesVersion:1,sharedRules:4})
 const legacyDistance=walk(legacy.old,legacy.food)+walk(legacy.near,legacy.steel)
 const adaptiveDistance=walk(adaptive.near,adaptive.food)+walk(adaptive.old,adaptive.steel)
 assert(access(adaptive.w,adaptive.old,adaptive.food)&&access(adaptive.w,adaptive.near,adaptive.food))
 run(legacy);run(adaptive);run(shared)
 for(const [version,mask] of [[2,4],[2,7],[2,15],[3,20],[3,36],[3,52],[3,63]]){const f=fixture(count,{code:'SHARED',mode:0,sharedRulesVersion:version,sharedRules:mask});run(f);assert.equal(f.near.source,f.food.id);assert.equal(f.old.source,f.steel.id)}
 assert.equal(shared.near.source,shared.food.id);assert.equal(shared.old.source,shared.steel.id)
 assert.equal(legacy.old.source,legacy.food.id,'Existing oldest-ID assignment remains the default')
 assert.equal(legacy.near.source,legacy.steel.id)
 assert.equal(adaptive.near.source,adaptive.food.id,'Scarce food goes to the closest eligible idle worker')
 assert.equal(adaptive.old.source,adaptive.steel.id,'Remaining worker follows ordinary resource deficit')
 assert(adaptiveDistance<legacyDistance)
 console.log(JSON.stringify({seats:count,legacyInitialCenterTiles:legacyDistance,adaptiveInitialCenterTiles:adaptiveDistance,avoidedInitialCenterTiles:legacyDistance-adaptiveDistance}))
 // Raw markers, other versions, other modes and nonlocal/Watch/scripted
 // fixtures must use the same legacy order, never the optional planner.
 for(const extra of [{civilianPlanner:1},{...opt,localPlaytestRulesVersion:0},{...opt,localPlaytestRulesVersion:"1"},{...opt,civilianPlanner:true},{...opt,mode:1},{...opt,code:'legacy'},{...opt,watch:true},{...opt,scenario:{}},{...opt,city:true},{...opt,front:true},{...opt,stress:true},{...opt,deathMatch:true},{...opt,regicide:true},{...opt,conquest:true},{code:"SHARED",mode:0,sharedRules:4},{code:"SHARED",mode:0,sharedRulesVersion:1,sharedRules:3}]){
  const denied=fixture(count,extra);run(denied)
  assert.equal(denied.old.source,denied.food.id,JSON.stringify(extra))
  assert.equal(denied.near.source,denied.steel.id,JSON.stringify(extra))
 }
 const human=fixture(count,opt,{human:true});run(human)
 assert.equal(human.old.source,human.food.id,'Human seat never receives optional idle allocation')
 // On disconnected banks the ordinary access checks remain authoritative.
 const split=fixture(count,opt,{split:true});assert(!access(split.w,split.old,split.food)&&access(split.w,split.near,split.food));run(split)
 assert.equal(split.near.source,split.food.id);assert.equal(split.old.source,split.steel.id)
 // First window has no reachable source; a later worker is still assigned.
 const later=fixture(count,opt,{split:true,fill:IDLE_LOOKAHEAD-1,onlyFood:true});run(later)
 assert.equal(later.near.source,later.food.id,'Bounded lookahead must not starve a later reachable worker')
 assert([later.old,...later.fillers].every(u=>u.job==='idle'),'No unreachable worker orders')
 // Saturated food remains capped; no active gatherer loses an existing job.
 const sat=fixture(count,opt,{saturate:true});run(sat)
 assert(sat.active.every(u=>u.source===sat.food.id&&u.job==='gather'))
 assert.equal(sat.old.source,sat.steel.id);assert.equal(sat.near.source,sat.steel.id)
 // A closer worker with a queued route is never substituted into idle work.
 const protected_=fixture(count,opt,{protectedRoute:true})
 const queued=structuredClone(protected_.queued.route);run(protected_)
 assert.deepEqual(protected_.queued.route,queued);assert.equal(protected_.queued.job,'idle')
 assert.equal(protected_.near.source,protected_.food.id)
 // Re-bind the same actual saved/clone rows and quote inputs. No saved
 // planner fields are introduced, and choices are deterministic.
 const original=fixture(count,opt)
 const ids={crew:original.crew.map(u=>u.id),sites:original.s.sites.map(u=>u.id),food:original.food.id,steel:original.steel.id,old:original.old.id,near:original.near.id}
 const rebound=w=>({w,p:w.players[1],m:{want:original.m.want.slice(),sources:[[{a:w.ids[ids.food],haul:6}],[],[{a:w.ids[ids.steel],haul:5}]],threats:[],moved:w.tick},s:{sites:ids.sites.map(id=>w.ids[id]),workers:ids.crew.map(id=>w.ids[id])},crew:ids.crew.map(id=>w.ids[id])})
 const copied=rebound(clone(original.w)),restored=rebound(decode(encode(original.w)))
 run(original);run(copied);run(restored)
 assert.deepEqual(state(copied),state(original));assert.deepEqual(state(restored),state(original))
 assert.deepEqual(restored.w.room,original.w.room)
}
// Independent bounded callback count: no protected entry is quoted;
// no source availability causes at most six workers x three resources.
const denied=[{job:'idle',task:{}},{job:'idle',move:true},{job:'idle',busy:1},{job:'idle',cargo:2},{job:'idle',route:[{}]},{job:'idle',fled:101},{job:'idle',defending:true},{job:'blocked'}].map((u,i)=>({id:i+1,...u}))
const idle=Array.from({length:100},(_,i)=>({id:100-i,job:'idle',route:[]}))
let probes=0
assert.equal(initialIdleChoice([...denied,...idle],[0,2,1],u=>{assert(u.id>8);probes++;return null},100),null)
assert.equal(probes,IDLE_LOOKAHEAD*3)
const choices=initialIdleChoice(idle,[2,0,1],(u,r)=>({a:{id:r},rank:2}),100)
assert.equal(choices.r,2);assert.equal(choices.u.id,Math.min(...idle.slice(0,IDLE_LOOKAHEAD).map(u=>u.id)))
assert.equal(initialIdleChoice([idle[0]],[0],()=>{throw Error('single worker should retain ordinary loop')},100),null)
// Observe planner CPU only, not World construction. Paired alternating
// observations inform overhead, without a flaky performance assertion.
for(const count of [2,4,12]){
 const times=[[],[]]
 for(let j=0;j<16;j++)for(const index of j%2?[1,0]:[0,1]){
  const f=fixture(count,index?opt:{})
  const t=performance.now();employ(f.w,f.p,f.m,f.s);const elapsed=performance.now()-t
  if(j>=4)times[index].push(elapsed)
 }
 const percentile=(xs,p)=>xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1]
 console.log(JSON.stringify({seats:count,pairedSamples:times[0].length,legacyP50ms:percentile(times[0],.5),adaptiveP50ms:percentile(times[1],.5),legacyP95ms:percentile(times[0],.95),adaptiveP95ms:percentile(times[1],.95)}))
}
console.log('Pass: actual peaceful idle civilian allocation, strict versioned Solo opt-in, reachable and saturated sites, legacy/protected workers, clone/save parity, bounded lookahead and observed planner CPU')
