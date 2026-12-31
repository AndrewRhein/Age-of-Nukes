import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// Actual peaceful small-town research affordability and paid civilian
// queues. No combat or military planner path is needed.
import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {types,price} from '../engine/roster.mjs'
import {SCHOLAR,scholarCrew} from '../engine/economic_personality.mjs'
import {civilianResearchCrew,civilianResearchGoal,CIVILIAN_STUDIES,STALL_TICKS,MAX_HOLD_TICKS,BACKOFF_TICKS,BUDGET_BREAK_TICKS} from '../engine/civilian_research.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const opt={localPlaytestRulesVersion:1,civilianPlanner:1,mode:0}
const crewTarget=(limit,keen=false)=>Math.min(keen?84:58,Math.floor(limit*(keen?.4:.36)))
const expected=(cap,keen=false)=>Math.min(30,Math.max(16,crewTarget(cap,keen)))
function state(w,p){
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),done:{},count:{},own}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}
 return s
}
function fixture(seats,cap,extra={},options={}){
 const {keen=false,workers=crewTarget(cap,keen),economy=0}=options
 const w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:i!==0})),seed:401,map:0,size:0,mode:0,era:1,pop:cap,peace:true})
 Object.assign(w.room,extra)
 const p=w.players[1]
 w.objs=[];w.owned=[];w.ids={};w.army=[]
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
 const hq=w.add(p.id,'hq',76,84),farm=w.add(p.id,'farm',82,84),lumber=w.add(p.id,'lumber',89,84),mine=w.add(p.id,'mine',96,84)
 p.hq=hq
 const nodes=[w.node(80,94,0),w.node(88,94,1),w.node(96,94,2)]
 for(let i=0;i<workers;i++){
  const r=i<Math.ceil(workers*.25)?0:i<Math.ceil(workers*.7)?1:2
  const a=nodes[r],u=w.add(p.id,'worker',a.x-1+(i%2)*.3,a.y-1+Math.floor(i/3)*.08)
  w.order(u,a.x,a.y,a)
 }
 w.recount();w.tick=100;p.stock.fill(1000)
 p.mind={limit:cap,threats:[],keen,economy}
 const s=state(w,p)
 assert.equal(s.workers.length,workers)
 assert(w.orders(lumber).includes('forestryII'))
 assert(s.workers.filter(u=>u.resource===1&&['gather','return'].includes(u.job)).length>=7||workers<16)
 return {w,p,m:p.mind}
}
function plan(f,s=state(f.w,f.p)){
 f.m.studyGoal=null
 return civilianResearchGoal(f.w,f.p,f.m,s)
}
function pay(f){
 const {w,p,m}=f,key=m.studyGoal
 assert(CIVILIAN_STUDIES.includes(key),'Only existing civilian research')
 const site=state(w,p).sites.find(a=>a.k===types[key].facility&&!a.q.length&&!a.build&&w.orders(a).includes(key))
 assert(site,'Real legal current research site must exist')
 const cost=price(p,key),before=p.stock.slice()
 assert.deepEqual(m.studyPlan.key,key)
 assert(cost.some(v=>v>0)&&cost.every((v,r)=>before[r]>=v))
 w.command(p.id,{kind:'train',what:key,ids:[site.id],x:0,y:0})
 assert.equal(site.q.length,1);assert.equal(site.q[0].k,key)
 assert.deepEqual(p.stock,before.map((v,r)=>v-cost[r]),'Exactly ordinary paid research receipt')
 w.command(p.id,{kind:'train',what:key,ids:[site.id],x:0,y:0})
 assert.equal(site.q.length,1);assert.deepEqual(p.stock,before.map((v,r)=>v-cost[r]),'Duplicate paid order rejected')
 return {key,cost,site}
}
for(const seats of [2,4,12])for(const [cap,keen] of [[50,false],[50,true],[75,false],[100,false]]){
 const legacy=fixture(seats,cap,{}, {keen}),f=fixture(seats,cap,opt,{keen})
 const target=crewTarget(cap,keen),threshold=expected(cap,keen),before=f.p.stock.slice()
 assert.equal(civilianResearchCrew(legacy.w,legacy.p,legacy.m),30)
 assert.equal(civilianResearchCrew(f.w,f.p,f.m),threshold)
 const old=plan(legacy),reserve=plan(f)
 assert(reserve&&f.m.studyGoal,'Mature small town can plan legal civilian research')
 assert.deepEqual(reserve,price(f.p,f.m.studyGoal));assert.deepEqual(f.p.stock,before,'Planning never spends or grants supplies')
 if(target<30)assert.equal(old,null,'Legacy threshold remains unchanged')
 else assert(old,'Full-size legacy reserve remains usable')
 console.log(JSON.stringify({seats,cap,keen,workerTarget:target,threshold,oldReserve:!!old,study:f.m.studyGoal,paidCost:reserve}))
 // The workforce must reach this cap-adjusted threshold before saving.
 const early=fixture(seats,cap,opt,{keen,workers:threshold-1})
 assert.equal(plan(early),null);assert(!early.m.studyPlan)
 // A drop below required crew invalidates the study plan, allowing the
 // ordinary replacement worker priority rather than hoarding its food.
 const mature=state(f.w,f.p)
 assert.equal(plan(f,{...mature,workers:mature.workers.slice(0,threshold-1)}),null)
 assert(!f.m.studyPlan);assert.deepEqual(f.p.stock,before)
 assert(plan(f));const receipt=pay(f);assert.deepEqual(receipt.cost,reserve)
 // The queued research cannot become a second savings plan for itself.
 f.m.studyAt=f.w.tick+90
 assert.equal(plan(f),null);assert(!f.m.studyPlan)
}
// Exact version, mode, local Solo and bot guard; Scholar's existing
// separate threshold never changes, including low/invalid limits.
for(const extra of [{},{civilianPlanner:1},{...opt,localPlaytestRulesVersion:0},{...opt,localPlaytestRulesVersion:"1"},{...opt,civilianPlanner:true},{...opt,mode:1},{...opt,mode:null},{...opt,code:'legacy'},{...opt,watch:true},{...opt,scenario:{}},{...opt,city:true},{...opt,front:true},{...opt,stress:true},{...opt,deathMatch:true},{...opt,regicide:true}]){
 const f=fixture(2,50,extra);assert.equal(civilianResearchCrew(f.w,f.p,f.m),30,JSON.stringify(extra));assert.equal(plan(f),null)
 f.m.economy=SCHOLAR;assert.equal(civilianResearchCrew(f.w,f.p,f.m),scholarCrew(f.m),'Scholar threshold remains separate')
}
const human=fixture(2,50,opt);human.p.bot=false;assert.equal(civilianResearchCrew(human.w,human.p,human.m),30);assert.equal(plan(human),null)
const edge=fixture(2,50,opt)
for(const limit of [undefined,NaN,Infinity,-1,0,"50"]){edge.m.limit=limit;assert.equal(civilianResearchCrew(edge.w,edge.p,edge.m),30)}
edge.m.limit=20;assert.equal(civilianResearchCrew(edge.w,edge.p,edge.m),16);edge.m.limit=1000;assert.equal(civilianResearchCrew(edge.w,edge.p,edge.m),30)
edge.m.limit=50;edge.m.economy=SCHOLAR;assert.equal(civilianResearchCrew(edge.w,edge.p,edge.m),scholarCrew(edge.m))
// Legal prerequisites, occupied/incomplete/destroyed civilian facilities
// remain authoritative, even for the newly eligible small crew.
 const legal=fixture(2,50,opt);legal.p.era=0;assert.equal(plan(legal),null);legal.p.era=1
 for(const a of state(legal.w,legal.p).sites)if(['farm','lumber','mine'].includes(a.k))a.build=100
 assert.equal(plan(legal),null);assert(!legal.m.studyPlan)
// Existing stalled-budget, backoff and absolute hold windows are unchanged.
for(const progress of [false,true]){
 const f=fixture(2,50,opt);f.p.stock=[0,0,1000,1000,1000]
 const begin=f.w.tick;assert(plan(f));const key=f.m.studyGoal
 const end=begin+(progress?MAX_HOLD_TICKS:STALL_TICKS)
 while(f.w.tick<end){
  f.w.tick+=20
  if(progress)f.p.stock[0]+=.6
  const before=f.p.stock.slice(),reserve=plan(f)
  assert.deepEqual(f.p.stock,before)
  if(f.w.tick<end){assert(reserve);assert.equal(f.m.studyGoal,key)}
  else assert.equal(reserve,null)
 }
 assert(!f.m.studyPlan);assert.equal(f.m.studyBackoff[key],end+BACKOFF_TICKS);assert.equal(f.m.studyBudgetAt,end+BUDGET_BREAK_TICKS)
 f.w.tick=end+BUDGET_BREAK_TICKS-1;assert.equal(plan(f),null)
 assert(state(f.w,f.p).sites.every(a=>!a.q.length),'Savings never issue an order by themselves')
}
// Replay the same deterministic paid civilian decision from exact saved
// and clone checkpoints, preserving the version/plan and ordinary queues.
const original=fixture(4,50,opt);assert(plan(original))
const copy=clone(original.w),saved=decode(encode(original.w))
function rebind(w){return {w,p:w.players[1],m:w.players[1].mind}}
const digest=f=>({room:f.w.room,mind:f.m,stock:f.p.stock,queues:state(f.w,f.p).sites.map(a=>[a.id,a.q]),crew:state(f.w,f.p).workers.map(u=>[u.id,u.job,u.source,u.resource])})
const c=rebind(copy),r=rebind(saved)
assert.deepEqual(digest(c),digest(original));assert.deepEqual(digest(r),digest(original))
for(const f of [original,c,r]){f.w.tick+=20;assert(plan(f));pay(f)}
assert.deepEqual(digest(c),digest(original));assert.deepEqual(digest(r),digest(original))
console.log('Pass: actual cap-relative civilian research savings at 2/4/12 seats, versioned Solo opt-in and early workforce/Scholar/legacy guards, legal exact paid research, stalled/backoff budgeting and deterministic save/clone replay')

for(const seats of [2,4,12])for(const mask of currentSharedMasks){
 const f=fixture(seats,50,opt);markShared(f.w.room,mask,true);const before=f.p.stock.slice()
 assert.equal(civilianResearchCrew(f.w,f.p,f.m),30);assert.equal(plan(f),null);assert.deepEqual(f.p.stock,before)
 console.log('Shared negative study reserve',seats,mask)
}
