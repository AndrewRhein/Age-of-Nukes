// Actual surveyed nearly depleted berries should not be credited as two
// durable farm jobs each. One ordinary paid transition plot only, after
// the established plan and with the same pending/held-reserve guard.
import assert from 'node:assert/strict'
import {deserialize} from 'node:v8'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {World} from '../engine/sim.mjs'
import {agenda,survey,employ,develop} from '../engine/city.mjs'
import {capacity} from '../engine/gathering.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
const current={World,agenda,survey,employ,develop,capacity,price,clone,encode,decode}
let old=current
if(process.argv[2]){
 const path=pathToFileURL(resolve(process.argv[2])+'/'),load=n=>import(new URL(n+'.mjs',path))
 const [sim,city,gather,roster,copy,save]=await Promise.all(['sim','city','gathering','roster','clone','save'].map(load))
 old={World:sim.World,...city,...gather,price:roster.price,...copy,...save}
}
function state(w,p){
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),s={own,sites:own.filter(u=>u.b),workers:own.filter(u=>u.k==='worker'),count:{},done:{},hired:new Set(),age:3}
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1;for(const q of u.q)s.count[q.k]=(s.count[q.k]||0)+1}
 s.city=s.sites.length
 // Two ordinary available builders. Others continue their existing
 // raw tasks; the planner receives the same existing state in both.
 s.hands=s.workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job)).slice(0,2)
 return s
}
function fixture(api,seats=2,seed=151,{berries=7,stock=1,opt=true}={}){
 const w=new api.World({players:Array.from({length:seats},(_,i)=>({civ:i%4,bot:i===0})),seed,map:0,size:0,mode:0,peace:true,era:1})
 const p=w.players[0];w.objs=[];w.owned=[];w.ids={};w.army=[]
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.wild=[];w.carcasses=[]
 w.add(0,'hq',76,84);p.hq=w.owned[0];w.add(0,'farm',90,84);w.add(0,'mine',105,97);w.add(0,'lumber',105,104);w.add(0,'home',76,95);w.add(0,'camp',76,75)
 const foods=Array.from({length:berries},(_,i)=>w.node(85+i%4*3,88+Math.floor(i/4)*2,0)),trees=Array.from({length:5},(_,i)=>w.node(99+i,109,1)),ore=w.node(100,98,2),crew=[]
 for(const a of foods)a.stock=stock
 for(let i=0;i<8;i++){const a=foods[i%berries],u=w.add(0,'worker',a.x+.5,a.y);w.order(u,a.x,a.y,a);crew.push(u)}
 for(let i=0;i<5;i++){const a=trees[i],u=w.add(0,'worker',a.x+.5,a.y);w.order(u,a.x,a.y,a);crew.push(u)}
 for(let i=0;i<3;i++){const u=w.add(0,'worker',ore.x+.5,ore.y+i*.2);w.order(u,ore.x,ore.y,ore);crew.push(u)}
 if(opt)Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1,finiteFarmRules:1})
 w.recount();p.era=1;w.tick=100;p.stock=[5,500,300,0,100]
 const size=Math.min(1,p.used/220),h=p.hq
 const m={want:[420+size*900,360+size*380,360+size*700],towns:[{x:h.x,y:h.y,open:true}],facing:0,radius:30,limit:p.cap,threats:[],rivalLand:()=>false,stage:{x:h.x+30,y:h.y},known:new Map(),guns:[],spent:true,moved:w.tick,oilAt:w.tick,hold:[0,300,0,0,0]}
 p.mind=m
 const s=state(w,p)
 api.survey(w,p,m,s);api.employ(w,p,m,s)
 // Use the actual previously computed workforce target, then isolate the
 // next civilian development decision from other material purchases.
 p.stock[2]=0
 const near=m.sources[0].filter(v=>v.haul<14);assert.equal(near.length,berries)
 assert(m.jobs[0]>10&&m.jobs[0]<13)
 return {w,p,m,s,foods}
}
const fields=(api,f)=>api.agenda(f.w,f.p,f.m,f.s).filter(v=>v.k==='field')
const compact=rows=>JSON.stringify(rows,(_,v)=>typeof v==='function'?String(v):v)
const graph=(api,w)=>deserialize(api.encode(w))
const refresh=(api,w)=>{const p=w.players[0],m=p.mind;m.rivalLand=()=>false;return {w,p,m,s:state(w,p)}}
function actual(api,f){
 const {w,p,m,s}=f,before=p.stock.slice(),prior=w.owned.length
 // Exercise ordinary city development, but retain only actual civilian
 // field receipts. A failed unrelated agenda entry cannot be credited.
 const build=w.command,orders=[]
 w.command=function(i,c){if(c.kind==='build')orders.push(c.what);return build.call(this,i,c)}
 try{api.develop(w,p,m,s)}finally{delete w.command}
 const paid=w.owned.slice(prior).filter(o=>o.k==='field'&&o.i===p.id)
 assert.equal(orders.filter(k=>k==='field').length,paid.length)
 assert(paid.every(o=>o.plan&&o.build&&o.planPaid&&o.planPaid[1]===api.price(p,'field')[1]))
 assert.equal(p.stock[1],before[1]-40*paid.length)
 assert.equal(p.stock[0],before[0],'ordinary field plan never credits food')
 return paid
}
for(const [seats,seed] of [[2,151],[4,81],[12,198]]){
 const f=fixture(current,seats,seed),prior=fixture(old,seats,seed,{opt:false})
 assert.equal(f.foods.reduce((n,a)=>n+a.stock,0),7);assert.equal(current.capacity(f.p),17.5)
 assert.equal(fields(old,prior).length,0,'old real surveyed low berry agenda')
 const defaultNow=fixture(current,seats,seed,{opt:false})
 assert.equal(fields(current,defaultNow).length,0)
 assert.equal(compact(current.agenda(defaultNow.w,defaultNow.p,defaultNow.m,defaultNow.s)),compact(old.agenda(prior.w,prior.p,prior.m,prior.s)))
 assert.deepEqual(graph(current,defaultNow.w),graph(old,prior.w))
 const plans=fields(current,f)
 assert.equal(plans.length,1);assert(!plans[0].must);assert.deepEqual(plans[0].depotReserve,[0,340,0,0,0])
 const before=current.encode(f.w),copies=[current.clone(f.w),current.decode(before)]
 const paid=actual(current,f);assert.equal(paid.length,1);assert.deepEqual(f.p.stock,[5,460,0,0,100])
 for(const w of copies){const copy=refresh(current,w);assert.equal(actual(current,copy).length,1);assert.deepEqual(graph(current,w),graph(current,f.w))}
 assert(!fields(current,refresh(current,f.w)).some(v=>v.depotReserve),'no extra pending field')
 console.log(`Civilian seats ${seats}: seven real surveyed berries only7 Food, old zero plots; one ordinary paid40 timber transition plot, held reserve retained`)
}
// The old six-berry plan pays one ordinary plot before the appended
// transition proposal; live pending guard prevents the duplicate.
{
 const f=fixture(current,2,151,{berries:6})
 const plans=fields(current,f)
 assert.equal(plans.length,2);assert(!plans[0].depotReserve);assert(plans[1].depotReserve)
 assert.equal(actual(current,f).length,1)
 assert.equal(f.w.owned.filter(o=>o.k==='field'&&o.i===f.p.id&&o.build).length,1)
}
// Healthy and invalid/stale contexts preserve the old complete agenda.
for(const [label,mutate] of [
 ['healthy berries',f=>f.foods.forEach(a=>a.stock=240)],
 ['ample food',f=>f.p.stock[0]=1000],
 ['too little held+buffer timber',f=>f.p.stock[1]=379],
 ['raw rule',f=>delete f.w.room.localPlaytestRulesVersion],
 ['wrong version',f=>f.w.room.localPlaytestRulesVersion=2],['wrong flag',f=>f.w.room.civilianPlanner=true],
 ['default',f=>delete f.w.room.civilianPlanner],['Watch',f=>f.w.room.watch=true],
 ['network',f=>f.w.room.code='room'],['authored',f=>f.w.room.scenario=true],
 ['nonstandard',f=>f.w.room.mode=1],['human',f=>f.p.bot=false],
 ['missing mode',f=>delete f.w.room.mode],['alternate victory',f=>f.w.room.victory='hill']
]){
 const a=fixture(current),b=fixture(old);mutate(a);mutate(b)
 assert.equal(compact(current.agenda(a.w,a.p,a.m,a.s)),compact(old.agenda(b.w,b.p,b.m,b.s)),label)
 assert.deepEqual(graph(current,a.w),graph(old,b.w),label+' complete prior graph')
}
// Live depletion after last survey must not be mistaken for two jobs.
{
 const f=fixture(current,2,151,{stock:240});f.foods.forEach(a=>{a.stock=0;a.hp=0})
 assert.equal(f.m.sources[0].length,7,'cached survey remains unchanged')
 const plans=fields(current,f);assert.equal(plans.length,1);assert(plans[0].depotReserve)
}
// The original four-plot maximum is not increased.
{
 const f=fixture(current,2,151,{berries:1})
 const plans=fields(current,f)
 assert.equal(plans.length,4);assert(plans.every(v=>!v.depotReserve))
}
// Earlier ordinary paid housing consumes the apparent timber surplus.
// The transition plot was genuinely proposed, but final affordability
// after that payment must protect the held research +40 timber buffer.
{
 const f=fixture(current),prior=fixture(old)
 for(const x of [f,prior]){x.m.limit=x.p.cap+8;x.p.stock[1]=390;x.s.hands=x.s.workers.slice(0,4)}
 assert(fields(current,f).some(v=>v.depotReserve))
 const before=f.w.owned.length,oldBefore=prior.w.owned.length
 current.develop(f.w,f.p,f.m,f.s);old.develop(prior.w,prior.p,prior.m,prior.s)
 const paid=f.w.owned.slice(before).filter(o=>o.i===f.p.id)
 const oldPaid=prior.w.owned.slice(oldBefore).filter(o=>o.i===prior.p.id)
 assert(paid.length>=1&&paid.every(o=>o.k==='home'))
 assert.deepEqual(paid.map(o=>o.k),oldPaid.map(o=>o.k))
 assert.equal(f.p.stock[1],390-price(f.p,'home')[1]*paid.length)
 // Original housing priority may pay a second House from its own
 // ordinary basic budget. The new plot must never add another charge.
 assert.deepEqual(graph(current,f.w),graph(old,prior.w))
}
// Final held reserve changes after planning are still checked by the
// normal paid development path. Urgent existing builders skip this
// noncritical extra plot.
{
 const f=fixture(current);assert(fields(current,f).some(v=>v.depotReserve));f.p.stock[1]=379
 assert.equal(actual(current,f).length,0)
}
{
 const f=fixture(current),existing=f.w.add(0,'office',82,94,true)
 for(const u of f.s.workers.slice(0,4)){f.w.order(u,existing.x,existing.y,existing)}
 f.s=state(f.w,f.p)
 assert(f.s.workers.filter(u=>u.job==='build').length>=4)
 assert.equal(actual(current,f).length,0)
}
console.log('Pass: actual low-Food depletion transition 2/4/12, one ordinary field, existing pending guard, real held reserve, healthy/dead-cache/urgent/legacy and saved clone')
