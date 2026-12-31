// Actual peaceful civilian town, normal paid office plan and tax accrual.
import assert from 'node:assert/strict'
import {mature} from './civilian_research_benchmark.mjs'
import {agenda,raise} from '../engine/city.mjs'
import {income} from '../engine/rules.mjs'
import {price} from '../engine/roster.mjs'
import {nations} from '../engine/sim.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const state=(w,p)=>{
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={own,sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),done:{},count:{},city:own.filter(u=>u.b).length,age:4,hired:new Set()}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}
 s.hands=s.workers
 return s
}
const mind=p=>({towns:[{x:p.hq.x,y:p.hq.y,open:true}],facing:0,radius:30,limit:75,sources:[[],[],[]],threats:[],rivalLand:()=>false,stage:{x:p.hq.x+30,y:p.hq.y},sighted:[],spent:true,known:new Map()})
const spot=(w,p,k)=>{
 for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){
  const a=w.snap(k,p.hq.x+x,p.hq.y+y)
  if(w.site(k,a,p.id))return a
 }
 throw Error('No legal '+k+' spot')
}
const add=(w,p,k)=>{const a=spot(w,p,k);return w.add(p.id,k,a.x,a.y)}
function fixture(seats=2,seed=151,hard=false){
 const w=mature(seats,seed,hard,false),p=w.players[1]
 for(let i=0;i<2;i++)add(w,p,'office')
 w.recount();p.stock=[300,500,300,220,100]
 Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1})
 const s=state(w,p),m=mind(p)
 assert.equal((s.done.home||0)+3*(s.done.flats||0),8)
 assert.equal(s.done.office,2)
 assert.equal(p.cap,78);assert(p.cap-p.used-p.pending>8)
 assert.equal(nations[p.civ][0],'United States')
 assert.deepEqual(Object.fromEntries(Object.entries(s.done).filter(([k])=>k!=='field')),{hq:1,home:2,camp:1,farm:1,flats:2,lumber:1,mine:1,office:2})
 assert.equal(income(p),initialTax);assert.equal(income(p,'office'),completedTax)
 return {w,p,m,s}
}
// The benchmark seats choose USA for seat 1. At the calibrated national
// rate of 5 Money per qualifying completed site, 8 housing shares and six
// funded commercial shares yield 480 base + 55 from eleven completed
// buildings. A third office adds two funded shares and one qualifying site.
const initialTax=8*30+6*40+11*5,officeUplift=2*40+5,completedTax=initialTax+officeUplift
const choices=f=>agenda(f.w,f.p,f.m,f.s)
const graph=options=>JSON.stringify(options,(_,v)=>typeof v==='function'?String(v):v)
const taxes=(w,p)=>({stock:p.stock[4],carry:p.taxCarry,paidTax:p.record.income,rate:income(p),office:w.owned.filter(o=>o.i===p.id&&o.k==='office').map(o=>[o.id,o.build,o.plan,o.planPaid])})
for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,198,false]]){
 const f=fixture(seats,seed,hard),{w,p,m,s}=f
 const old=clone(w),op=old.players[p.id];delete old.room.civilianPlanner
 const legacy=agenda(old,op,mind(op),state(old,op))
 assert(!legacy.some(v=>v.k==='office'))
 const newAgenda=choices(f),office=newAgenda.filter(v=>v.k==='office')
 assert.equal(office.length,1);assert(office[0].economyExtra&&!office[0].must)
 assert.equal(graph(newAgenda.filter(v=>v.k!=='office')),graph(legacy),'Only office entry changes the complete agenda')
 // Build the actual chosen office through the same ordinary raise path
 // used by the city planner; no privileged building insertion.
 const a=spot(w,p,'office'),before=w.owned.length
 assert(raise(w,p,m,s,'office',a))
 const plan=w.owned.slice(before).find(o=>o.i===p.id&&o.k==='office')
 assert(plan&&plan.build&&plan.plan)
 assert.deepEqual(plan.planPaid,price(p,'office'));assert.deepEqual(p.stock,[300,335,215,220,100])
 assert.equal(income(p),initialTax,'a foundation cannot earn tax')
 assert(!agenda(w,p,m,state(w,p)).some(v=>v.k==='office'),'no duplicate when paid office pending')
 // Keep ordinary construction and taxes running, but turn bots off in
 // both paired fixtures to isolate this one previously paid decision.
 for(const g of [w,old])for(const q of g.players)q.bot=false
 const saved=decode(encode(w)),copied=clone(w),copies=[saved,copied]
 let completedAt=0
 for(let i=0;i<900;i++){
  for(const g of [w,old,...copies])g.step()
  if(!plan.build){completedAt=w.tick;break}
 }
 assert(completedAt,'real office never completed')
 assert.equal(income(p),completedTax);assert.equal(income(op),initialTax)
 assert.equal(w.owned.filter(o=>o.i===p.id&&o.k==='office'&&!o.build).length,3)
 for(const g of copies)assert.deepEqual(taxes(g,g.players[p.id]),taxes(w,p))
 const start=p.stock[4]-op.stock[4],beforeCarry=p.taxCarry,oldCarry=op.taxCarry
 // 60 actual simulated seconds of tax, exact fractional carry preserved.
 for(let i=0;i<600;i++)for(const g of [w,old,...copies])g.step()
 assert.equal(p.stock[4]-op.stock[4]-start,officeUplift)
 assert.equal(p.taxCarry,beforeCarry);assert.equal(op.taxCarry,oldCarry)
 for(const g of copies)assert.deepEqual(taxes(g,g.players[p.id]),taxes(w,p))
 console.log(`Civilian seats ${seats}: paid office completed at tick ${completedAt}; +${officeUplift} actual collected Money/min`)
}
// Only the explicit local rule may insert this partial office. Other
// agenda entries and their ordering remain identical to disabled.
for(const [label,mutate] of [
 ['raw marker',f=>delete f.w.room.localPlaytestRulesVersion],
 ['default',f=>delete f.w.room.civilianPlanner],
 ['wrong version',f=>f.w.room.localPlaytestRulesVersion=2],
 ['wrong marker',f=>f.w.room.civilianPlanner=true],
 ['Watch',f=>f.w.room.watch=true],['online',f=>f.w.room.code='test'],
 ['scenario',f=>f.w.room.scenario={id:'test'}],['alternate mode',f=>f.w.room.mode=1],
 ['missing mode',f=>delete f.w.room.mode],['alternate victory',f=>f.w.room.victory='hill'],
 ['script city',f=>f.w.room.city=true],['script stress',f=>f.w.room.stress=true],
 ['human',f=>f.p.bot=false],['housing target unmet',f=>f.m.limit=80],
 ['invalid target',f=>f.m.limit=NaN],['live headroom',f=>f.p.pending=f.p.cap-f.p.used-8],
 ['pending housing',f=>{const o=f.s.sites.find(a=>a.k==='home');o.build=10;f.s.done.home--}],
 ['unfinished office',f=>{f.s.count.office++;f.s.sites.push({...f.s.sites.find(a=>a.k==='office'),build:10})}],
 ['one uncovered share',f=>f.s.done.home--],['ample cash',f=>f.p.stock[4]=300],
 ['insufficient timber reserve',f=>f.p.stock[1]=244],['insufficient steel reserve',f=>f.p.stock[2]=124],
 ['held project reserve',f=>f.m.hold=[0,336,0,0,0]]
]){
 const f=fixture();mutate(f)
 const actual=choices(f)
 assert(!actual.some(v=>v.k==='office'),label)
 delete f.w.room.civilianPlanner
 assert.equal(graph(actual),graph(choices(f)),label+' legacy agenda mismatch')
}
// Builder already has its own earlier office path; do not duplicate it.
{
 const f=fixture();f.m.economy=1
 assert.equal(choices(f).filter(v=>v.k==='office').length,1)
 const active=graph(choices(f));delete f.w.room.civilianPlanner
 assert.equal(active,graph(choices(f)))
}
console.log('Pass: opt-in civilian partial office, complete ordinary paid construction and tax collection, 2/4/12 graph parity, save/clone, cap/urgency/reserve/legacy guards')
