// Actual peaceful paid market construction, full timber collection and queued repair.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World,useSize} from '../engine/sim.mjs'
import {Results} from '../engine/results.mjs'
import {LOT,quote} from '../engine/market.mjs'
import {upkeep} from '../engine/city.mjs'
import {workTicks} from '../engine/gathering.mjs'
import {encode,decode} from '../engine/save.mjs'
import {clone} from '../engine/clone.mjs'
import {price} from '../engine/roster.mjs'
import {access,dropFor,deliver} from '../engine/economy.mjs'
const state=(w,p)=>{const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={own,sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),hired:new Set()};s.hands=s.workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job));return s}
const old=process.argv[2]?(await import(new URL('city.mjs',pathToFileURL(resolve(process.argv[2])+'/')))).upkeep:null
const graph=w=>deserialize(encode(w))
const restore=bytes=>{const w=decode(Buffer.from(bytes));useSize(w.n);return w}
const priorSim=process.argv[2]?await import(new URL('sim.mjs',pathToFileURL(resolve(process.argv[2])+'/'))):null
function priorDecision(w,p,s){
 if(old){priorSim.useSize(Math.sqrt(w.land.length));return old(w,p,p.mind,s)}
 const marker=w.room.civilianPlanner;delete w.room.civilianPlanner
 upkeep(w,p,p.mind,s)
 if(marker!==undefined)w.room.civilianPlanner=marker
}
function fixture(seats,seed){
 const w=new World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:false})),seed,map:0,size:0,mode:0,peace:true,era:1})
 const p=w.players[0];w.objs=[];w.owned=[];w.ids={};w.army=[];w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.wild=[];w.carcasses=[]
 const hq=w.add(0,'hq',76,84);p.hq=hq;p.stock=[1000,3000,1500,0,1000]
 const u=w.add(0,'worker',89,84),a=w.snap('market',90,84)
 // Match-start recorder must exist before ordinary paid labor: a recorder
 // first created midgame intentionally cannot know prior receipts.
 assert.equal(w.tick,0);w.recount();w.results=new Results(w)
 assert(w.site('market',a,0));const paid=p.stock.slice()
 w.command(0,{kind:'build',ids:[u.id],what:'market',x:a.x*100,y:a.y*100})
 const market=w.owned.find(o=>o.k==='market');assert(market?.build&&market.planPaid)
 assert.deepEqual(market.planPaid,price(p,'market'));assert.deepEqual(p.stock,paid.map((v,i)=>v-(price(p,'market')[i]||0)))
 let t=0;while(market.build&&t++<1200)w.step();assert(!market.build)
 w.command(0,{kind:'stop',ids:[u.id]})
 const tree=w.node(97,84,1),ore=w.node(96,88,2),v=w.add(0,'worker',96.5,88)
 w.order(u,tree.x,tree.y,tree);t=0;while(u.busy<100&&t++<1000)w.step();assert(u.busy>=100);w.order(v,ore.x,ore.y,ore)
 t=0;while(u.job!=='return'&&t++<1000)w.step()
 assert.equal(u.target,market.id);assert.equal(u.cargo,17.5)
 while((w.gap(u,market)>6||u.path?.length>6)&&t++<1200)w.step()
 assert(u.job==='return'&&u.cargo===17.5&&w.gap(u,market)<=6)
 assert(v.job==='gather');assert(u.workLayout===w.layout&&u.routeId===market.id&&u.path.length<=6&&access(w,u,market)&&dropFor(u,market))
 assert(v.busy>=workTicks(p,2)*.75&&v.busy<workTicks(p,2))
 market.hp=market.max*.5
 w.command(0,{kind:'go',ids:[u.id],what:'line',target:market.id,x:market.x*100,y:market.y*100,queue:true})
 assert(u.route[0]?.repair&&u.route[0]?.id===market.id)
 w.recount();p.bot=true;p.mind={threats:[]};Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1})
 const money=p.stock[4],food=p.stock[0],cost=quote(w.market,0).buy
 w.command(0,{kind:'up',ids:[market.id],what:'buy0'})
 assert.equal(p.stock[4],money-cost);assert.equal(p.stock[0],food+LOT,'damaged market remains functional')
 assert.deepEqual(w.results.rows[0].marketExchange,{bought:[1,0,0,0],sold:[0,0,0,0],moneySpent:cost,moneyReceived:0})
 return {w,market:market.id,u:u.id,v:v.id}
}
let saved,ids
for(const [seats,seed] of [[2,151],[4,81],[12,198]]){
 const f=fixture(seats,seed),{w}=f,p=w.players[0],market=w.ids[f.market],u=w.ids[f.u],v=w.ids[f.v]
 const snapshot=encode(w),before=p.stock.slice(),other=restore(snapshot),s=state(w,p)
 if(seats===2){saved=snapshot;ids={market:f.market,u:f.u,v:f.v}}
 const repairRoute=structuredClone(u.route),busy=v.busy,receipt=structuredClone(w.results.rows[0].marketExchange)
 upkeep(w,p,p.mind,s);assert(!s.hired.size);assert.equal(v.job,'gather');assert.equal(v.busy,busy);assert.deepEqual(u.route,repairRoute);assert.deepEqual(p.stock,before)
 const prior=state(other,other.players[0]);priorDecision(other,other.players[0],prior)
 assert(prior.hired.has(v.id));assert.equal(other.ids[v.id].target,market.id);assert.deepEqual(other.players[0].stock,before)
 for(const g of [w,other])assert.deepEqual(g.results.rows[0].marketExchange,receipt,'planning must not duplicate or erase a paid market receipt')
 for(const g of [clone(restore(snapshot)),restore(snapshot)]){
  const state1=state(g,g.players[0]);upkeep(g,g.players[0],g.players[0].mind,state1)
  assert(isDeepStrictEqual(graph(g),graph(w)),'exact save/clone planning')
 }
 {const a=restore(snapshot),b=restore(snapshot);delete a.room.civilianPlanner;delete b.room.civilianPlanner
  const pa=a.players[0],pb=b.players[0];upkeep(a,pa,pa.mind,state(a,pa));priorDecision(b,pb,state(b,pb));assert(isDeepStrictEqual(graph(a),graph(b)),'complete exact disabled prior graph')}
 for(const g of [w,other])for(const q of g.players)q.bot=false
 const results=[]
 for(const g of [w,other]){let steel=0,repair=0,wood=0;const start=g.tick,prior=(g.players[0].delivered||[0,0,0]).slice();for(let j=0;j<1800;j++){g.step();if(!steel&&g.players[0].delivered?.[2]>prior[2])steel=g.tick-start;if(!wood&&g.players[0].delivered?.[1]>prior[1])wood=g.tick-start;if(!repair&&g.ids[market.id].hp===g.ids[market.id].max)repair=g.tick-start;if(steel&&repair&&wood)break}results.push({steel,repair,wood});assert.deepEqual(g.results.rows[0].marketExchange,receipt,'actual repair and gathering leave prior commodity receipt unchanged')}
 console.log(seats,results);assert(results[0].steel>0&&results[0].steel<results[1].steel&&results[0].repair>0&&results[0].repair>=results[1].repair&&results[0].wood===results[1].wood&&results[0].wood>0)
}
// Invalid or nonlocal coverage evidence must preserve prior decisions and graph.
for(const [label,change] of [
 ['raw',w=>delete w.room.localPlaytestRulesVersion],['wrong version',w=>w.room.localPlaytestRulesVersion=2],
 ['default',w=>delete w.room.civilianPlanner],['wrong marker',w=>w.room.civilianPlanner=true],
 ['Watch',w=>w.room.watch=true],['online',w=>w.room.code='old'],['scenario',w=>w.room.scenario=true],
 ['mode',w=>w.room.mode=1],['no mode',w=>delete w.room.mode],['city',w=>w.room.city=true],
 ['human',w=>w.players[0].bot=false],['God',w=>w.players[0].god=true],
 ['partial',w=>w.ids[ids.u].cargo=8],['no cargo',w=>w.ids[ids.u].cargo=0],
 ['buried repair',w=>w.ids[ids.u].route.unshift({x:99,y:90})],
 ['wrong route stamp',w=>w.ids[ids.u].routeId=-1],['stale layout',w=>w.ids[ids.u].workLayout=w.layout-1],
 ['long path',w=>w.ids[ids.u].path=Array(7).fill(0)],['far',w=>w.ids[ids.u].x+=10],
 ['stop',w=>w.command(0,{kind:'stop',ids:[ids.u]})],['braced',w=>w.ids[ids.u].braced=true],['fled',w=>w.ids[ids.u].fled=w.tick+1],
 ['critical health',w=>w.ids[ids.market].hp=w.ids[ids.market].max*.49],
 ['no matching source',w=>w.ids[ids.u].source=-1],['blocked',w=>{w.land.fill(0);w.layoutChanged()}]
]){
 console.log('Guard:',label);const a=restore(saved),b=restore(saved);change(a);change(b);const p=a.players[0],q=b.players[0]
 const s=state(a,p),t=state(b,q);upkeep(a,p,p.mind,s);priorDecision(b,q,t)
 assert.deepEqual([...s.hired],[...t.hired],label);assert(isDeepStrictEqual(graph(a),graph(b)),label+' exact prior graph')
}
// Existing active repair coverage and three-job limit stay authoritative.
{
 const w=restore(saved),p=w.players[0],a=w.ids[ids.market]
 w.order(w.ids[ids.v],a.x,a.y,a)
 const s=state(w,p);upkeep(w,p,p.mind,s);assert.equal(s.hired.size,0)
}
{
 const w=restore(saved),p=w.players[0],hq=p.hq
 hq.hp=hq.max*.5
 const sites=[w.add(0,'farm',78,97),w.add(0,'lumber',88,97),w.add(0,'home',104,97),w.add(0,'mine',113,97)]
 for(const a of sites){a.hp=a.max*.5;w.add(0,'worker',a.x+a.size/2+.5,a.y)}
 w.recount();deliver(w,w.ids[ids.u]);assert(w.ids[ids.u].route[0]?.repair)
 const s=state(w,p);upkeep(w,p,p.mind,s)
 const targets=[...s.hired].map(id=>w.ids[id].target)
 assert.equal(targets.length,3);assert(targets.includes(hq.id));assert(!targets.includes(ids.market))
}
console.log('Pass: civilian queued market repair actual paid construction, ordinary functioning market purchase, timely full timber and Steel delivery, actual repair completion, guards and exact prior save/clone (2/4/12)')
