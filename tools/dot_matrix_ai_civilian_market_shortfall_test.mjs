import {currentSharedMasks,markShared} from './dot_shared_matrix_helper.mjs'
// A real one-lot civilian study shortfall. No fabricated resources or
// prices: both market and study use their ordinary paid World commands.
import assert from 'node:assert/strict'
import {mature} from './civilian_research_benchmark.mjs'
import {civilianResearchGoal} from '../engine/civilian_research.mjs'
import {exchange} from '../engine/city.mjs'
import {types,price} from '../engine/roster.mjs'
import {quote} from '../engine/market.mjs'
import {SCHOLAR} from '../engine/economic_personality.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'

const state=(w,p)=>{
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={own,sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),done:{},count:{}}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}
 return s
}
function fixture(seats=2,seed=151,hard=false){
 const w=mature(seats,seed,hard,false),p=w.players[1],at=p.hq
 let market
 outer:for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){
  const pos=w.snap('market',at.x+x,at.y+y)
  if(w.site('market',pos,p.id)){market=w.add(p.id,'market',pos.x,pos.y);break outer}
 }
 assert(market);w.recount()
 Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1})
 const m={threats:[],want:[380,330,220],keen:hard,limit:100}
 p.stock=[120,0,70,0,235]
 const s=state(w,p)
 m.hold=civilianResearchGoal(w,p,m,s)
 assert.equal(m.studyGoal,'forestryII')
 assert.deepEqual(m.hold,[100,65,0,0,40])
 const site=s.sites.find(a=>a.k===types[m.studyGoal].facility)
 assert(w.orders(site).includes(m.studyGoal))
 p.mind=m
 return {w,p,m,s,market,site}
}
const digest=w=>({tick:w.tick,stock:w.players.map(p=>p.stock),market:w.market,queue:w.owned.filter(u=>u.k==='lumber').map(u=>[u.id,u.q]),mind:w.players[1].mind})
const buy=(w,p,m,s)=>exchange(w,p,m,s)
const finish=(w,p,m,site)=>w.command(p.id,{kind:'train',what:m.studyGoal,ids:[site.id],x:0,y:0})

for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,198,false]]){
 const f=fixture(seats,seed,hard),{w,p,m,s,site,market}=f
 const baseline=clone(w),bp=baseline.players[1],bm=bp.mind
 delete baseline.room.civilianPlanner
 buy(baseline,bp,bm,state(baseline,bp))
 assert.deepEqual(bp.stock,[120,0,70,0,235])
 assert.deepEqual(baseline.market.bought,[0,0,0,0])
 assert.deepEqual(baseline.market.sold,[0,0,0,0])
 assert.equal(quote(w.market,1).buy,115)
 const copies=[clone(w),decode(encode(w))]
 for(const g of [w,...copies]){
  const q=g.players[1],mind=q.mind,s=state(g,q),site=g.ids[f.site.id]
  buy(g,q,mind,s)
  assert.deepEqual(q.stock,[120,100,70,0,120])
  assert.deepEqual(g.market.bought,[0,1,0,0])
  assert.deepEqual(g.market.sold,[0,0,0,0])
  // Repeated decision cannot buy another lot to finish the same reserve.
  buy(g,q,mind,s)
  assert.deepEqual(q.stock,[120,100,70,0,120])
  finish(g,q,mind,site)
  assert.deepEqual(q.stock,[20,35,70,0,80])
  assert.equal(site.q.length,1)
  assert.equal(site.q[0].k,'forestryII')
  assert.deepEqual(site.q[0].paid,price(q,'forestryII'))
  finish(g,q,mind,site)
  assert.equal(site.q.length,1)
  assert.deepEqual(q.stock,[20,35,70,0,80])
 }
 for(const g of copies)assert.deepEqual(digest(g),digest(w))
 console.log(`Civilian seats ${seats}: legacy stalled; 115 cash one lot + exact paid study, 80 cash retained`)
}
// All explicit deny cases at the same isolated legacy-stall stock. No
// market purchase, sale or queue effect. No broad reserve relaxation.
for(const [label,mutate] of [
 ['raw marker',f=>delete f.w.room.localPlaytestRulesVersion],
 ['wrong version',f=>f.w.room.localPlaytestRulesVersion=2],
 ['wrong marker',f=>f.w.room.civilianPlanner=true],
 ['default',f=>delete f.w.room.civilianPlanner],
 ['Watch',f=>f.w.room.watch=true],
 ['online',f=>f.w.room.code='online'],
 ['scenario',f=>f.w.room.scenario={id:'fixture'}],
 ['fixed mode',f=>f.w.room.mode=1],
 ['human',f=>f.p.bot=false],
 ['script city',f=>f.w.room.city=true],
 ['script front',f=>f.w.room.front=true],
 ['script stress',f=>f.w.room.stress=true],
 ['missing mode',f=>delete f.w.room.mode],
 ['alternate victory',f=>f.w.room.victory='hill'],
 ['cash short by one',f=>f.p.stock[4]=234],
 ['multiple missing goods',f=>f.p.stock[0]=90],
 ['over-price',f=>f.w.market.price[1]=220],
 ['stale plan',f=>f.m.studyPlan.last=f.w.tick-1],
 ['not current planned key',f=>f.m.studyPlan.key='miningII'],
 ['wrong hold',f=>f.m.hold[4]=39],
 ['not valid site',f=>f.site.build=10],
 ['unowned site',f=>f.site.i=0],
 ['unready market',f=>f.market.build=10],
 ['known study',f=>f.p.tech.forestryII=1],
 ['queued study',f=>f.s.count.forestryII=1],
 ['busy facility',f=>f.site.q.push({k:'forestryII'})]
]){
 const f=fixture();mutate(f)
 const before=JSON.stringify(digest(f.w))
 buy(f.w,f.p,f.m,f.s)
 assert.equal(JSON.stringify(digest(f.w)),before,label)
}
// Scholar's actual extra Food reserve is still retained by the purchase.
{
 const f=fixture(),{w,p,m,s,site}=f
 m.economy=SCHOLAR;p.stock[0]=180
 m.hold=civilianResearchGoal(w,p,m,s)
 assert.deepEqual(m.hold,[160,65,0,0,40])
 buy(w,p,m,s);finish(w,p,m,site)
 assert.deepEqual(p.stock,[80,35,70,0,80])
}
// Older three-component Costs omit Money entirely. Still protect 80
// actual Money and reject a shortage larger than one 100-unit lot.
for(const [timber,cash,allowed] of [[25,195,true],[24,195,false],[25,194,false]]){
 const f=fixture(),{w,p,m}=f,at=p.hq
 let site
 outer:for(let y=-20;y<=20;y++)for(let x=-20;x<=20;x++){
  const pos=w.snap('university',at.x+x,at.y+y)
  if(w.site('university',pos,p.id)){site=w.add(p.id,'university',pos.x,pos.y);break outer}
 }
 assert(site);w.recount()
 for(const key of ['forestryII','forestryIII','miningII','miningIII','agricultureII','agricultureIII'])p.tech[key]=1
 delete m.studyPlan;m.studyGoal=null;p.stock=[150,timber,75,0,cash]
 const s=state(w,p)
 m.hold=civilianResearchGoal(w,p,m,s)
 assert.equal(m.studyGoal,'tools');assert.deepEqual(m.hold,[130,125,75])
 buy(w,p,m,s)
 if(allowed){
  assert.deepEqual(p.stock,[150,125,75,0,80])
  finish(w,p,m,site)
  assert.deepEqual(p.stock,[20,0,0,0,80]);assert.equal(site.q.length,1)
 }else{
  assert.deepEqual(p.stock,[150,timber,75,0,cash])
  assert.equal(w.market.bought[1],0);assert.equal(site.q.length,0)
 }
}
// A high-cash normal purchase (and a deep-surplus normal sale) retain
// exactly the old market behavior with or without the explicit rule.
for(const stock of [[120,0,70,0,1000],[5000,330,220,0,100]]){
 const f=fixture(),{w,p,m,s}=f
 p.stock=stock.slice();m.studyGoal=null;m.hold=null;delete m.studyPlan
 const old=clone(w),q=old.players[1];delete old.room.civilianPlanner
 buy(w,p,m,s);buy(old,q,q.mind,state(old,q))
 assert.deepEqual(digest(w),digest(old))
 assert(w.market.bought.some(Boolean)||w.market.sold.some(Boolean))
}
console.log('Pass: exact one-lot civilian study rescue, ordinary price/queue, retained cash, 2/4/12 legacy pair, guards, Scholar, no duplicate, save/clone parity')

for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,198,false]])for(const mask of currentSharedMasks){
 const {w,p,m,s,site}=fixture(seats,seed,hard);markShared(w.room,mask,true)
 const before=p.stock.slice();buy(w,p,m,s);assert.deepEqual(p.stock,before);assert.deepEqual(w.market.bought,[0,0,0,0]);assert.equal(site.q.length,0)
 console.log('Shared negative market study purchase',seats,mask)
}
