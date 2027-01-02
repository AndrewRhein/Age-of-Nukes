// An actual legal fictional civilian settlement across a narrow channel;
// verify ordinary paid construction and reachable workers, not free growth.
import assert from 'node:assert/strict'
import {World,useSize} from '../engine/sim.mjs'
import {expand,lot,builders} from '../engine/city.mjs'
import {landTest} from '../engine/commander.mjs'
import {price} from '../engine/roster.mjs'
import {clone} from '../engine/clone.mjs'
import {encode,decode} from '../engine/save.mjs'
import {createHash} from 'node:crypto'
const digest=w=>createHash('sha256').update(encode(w)).digest('hex')
function fixture(seats,seed,hard=true,bankWide=false){
 const players=Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:i%9,color:i,bot:true,team:1}))
 const w=new World({players,map:0,size:seats>4?2:0,seed,mode:1,conquest:true,watch:true,hard,resources:1,era:0,pop:500,victory:'conquest',minutes:30,reveal:0}),p=w.players[0]
 const crew=w.owned.filter(o=>o.i===p.id&&o.k==='worker')
 while(crew.length<26){const u=w.spawn(p.hq,'worker',false,true);assert(u,'real legal exit');crew.push(u)}
 w.objs=w.owned.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]));w.reserves.clear();w.block.fill(0);w.fields.fill(0);w.land.fill(1)
 for(const o of w.owned)if(o.b)w.footprint(o,j=>w.block[j]=o.id)
 const width=w.n,at=p.hq,x=Math.floor(at.x)+32,y=Math.floor(at.y)
 assert(x+16<width,'fixture geometry')
 const wall=bankWide?14:1
 for(let j=0;j<width;j++)for(let a=x-wall;a<x;a++){w.land[a+j*width]=0;w.block[a+j*width]=0}
 const anchor=w.node(x+2,y,2)
 w.layoutChanged();w.recount();p.stock=[1000,1800,1800,1000,1800]
 const m={towns:[{x:at.x,y:at.y,open:true}],keen:hard,deposits:[anchor],taken:new Set(),threats:[],sources:[[],[],[]],guns:[],known:new Map(),hold:null}
 p.mind=m;m.rivalLand=landTest(w,p,m)
 return {w,p,m,anchor,x}
}
function state(w,p){
 const own=w.owned.filter(o=>o.i===p.id&&o.hp>0),workers=own.filter(o=>o.k==='worker')
 return {own,sites:own.filter(o=>o.b),workers,hands:workers.filter(u=>!u.cargo&&['idle','gather'].includes(u.job)),count:{},done:{},hired:new Set(),age:6}
}
function originalLot(f){const {w,p,m}=f,s=state(w,p),seed=w.random.state;const original=lot(w,p,m,s,'townCenter',f.anchor,4,10,{tries:70}),after=w.random.state;w.random.state=seed;return {original,after}}
const paid=(w,p,m,before)=>{
 const a=w.ids[m.towns[1]?.id];if(!a)return false
 assert.equal(a.k,'townCenter');assert(a.build>0);assert.deepEqual(p.stock,before.map((v,r)=>v-(price(p,'townCenter')[r]||0)))
 assert.equal(w.owned.filter(u=>u.i===p.id&&u.k==='townCenter').length,1)
 return true
}
for(const seats of [2,4,12]){
 let f
 for(let seed=151;seed<163;seed++){
  const t=fixture(seats,seed),first=originalLot(t).original,s=state(t.w,t.p)
  if(!first||builders(t.w,s,first).length)continue
  const g=clone(t.w),p=g.players[0];p.mind.rivalLand=landTest(g,p,p.mind)
  const stock=p.stock.slice();expand(g,p,p.mind,state(g,p))
  if(paid(g,p,p.mind,stock)){f=t;break}
 }
 assert(f,'actual same-cluster alternative to original unreachable lot ('+seats+' seats)')
 const raw=digest(f.w),rng=f.w.random.state,s=state(f.w,f.p);s.hands=[]
 expand(f.w,f.p,f.m,s)
 assert.equal(digest(f.w),raw,'unavailable hands preserve prior stock, RNG and blacklist')
 assert.equal(f.w.random.state,rng)
 const copies=[clone(f.w),decode(encode(f.w))]
 for(const w of [f.w,...copies]){
  const p=w.players[0],m=p.mind;m.rivalLand=landTest(w,p,m)
  const stock=p.stock.slice(),s=state(w,p);expand(w,p,m,s)
  assert(paid(w,p,m,stock),'ordinary quote and actual paid settlement')
  const hall=w.ids[m.towns[1].id];assert(hall.x<f.x-1)
  assert(s.workers.some(u=>u.job==='build'&&u.target===hall.id),'existing real builders assigned')
 }
 for(const w of copies)assert.equal(digest(w),digest(f.w),'save and clone exact')
 console.log('Pass: '+seats+' seats, paid same-anchor reachable alternative and exact save/clone')
}
// A broad water barrier makes all same-anchor lots unreachable. The failed
// fallback leaves the original attempt's RNG and blacklist, no free site.
{
 const f=fixture(2,151,true,true),stock=f.p.stock.slice(),{original,after}=originalLot(f)
 assert(original&&!builders(f.w,state(f.w,f.p),original).length,'actual inaccessible original')
 expand(f.w,f.p,f.m,state(f.w,f.p))
 assert.equal(f.m.towns.length,1);assert(f.m.taken.has(f.anchor.id));assert.deepEqual(f.p.stock,stock)
 assert.equal(f.w.random.state,after,'failed fallback preserves ordinary RNG')
}
// Normal difficulty should use exactly the old decision.
{
 const f=fixture(2,151,false),stock=f.p.stock.slice(),{original,after}=originalLot(f)
 assert(original&&!builders(f.w,state(f.w,f.p),original).length)
 expand(f.w,f.p,f.m,state(f.w,f.p))
 assert.equal(f.m.towns.length,1);assert(f.m.taken.has(f.anchor.id));assert.deepEqual(f.p.stock,stock);assert.equal(f.w.random.state,after)
}
console.log('Pass: actual paid civilian fallback; failed search and normal difficulty retain original RNG/blacklist')
// A broad channel blocks the best anchor, but the next valid economic
// cluster is on the reachable bank. Pay exactly once, using real workers.
function alternateFixture(hard=true,thin=false){
 const f=fixture(2,151,hard,true),{w,p,m}=f
 const second=w.node(Math.floor(p.hq.x)+3,Math.floor(p.hq.y)+35,2)
 second.stock=second.initialStock=1200
 m.deposits.push(second)
 if(thin)p.stock=[79,410,260,0,310]
 return {...f,second}
}
for(const thin of [false,true]){
 const f=alternateFixture(true,thin),{w,p,m,anchor,second}=f
 const before=p.stock.slice(),{original,after}=originalLot(f)
 assert(original&&!builders(w,state(w,p),original).length,'reference first anchor inaccessible')
 expand(w,p,m,state(w,p))
 if(thin){
  assert.equal(m.towns.length,1,'must not buy an alternate without current working cushion');assert.deepEqual(p.stock,before);assert.equal(w.random.state,after)
 }else{
  assert(paid(w,p,m,before),'paid alternate cluster');const hall=w.ids[m.towns[1].id]
  assert(Math.hypot(hall.x-second.x,hall.y-second.y)<12,'bounded alternate cluster')
  assert(m.taken.has(anchor.id),'retain old failed anchor')
  assert(!m.taken.has(second.id),'successful new anchor not blacklisted')
 }
}
console.log('Pass: bounded second resource cluster resolves a failed original paid opportunity with reserve guard')
// Optional frozen engine verifies complete prior state when the scoped
// exception is inactive or a funded alternative cannot be found.
if(process.argv[2]){
 const {pathToFileURL}=await import('node:url'),{resolve}=await import('node:path')
 const base=pathToFileURL(resolve(process.argv[2])+'/')
 const [priorCity,priorSave,priorCommander,priorSim]=await Promise.all(['city.mjs','save.mjs','commander.mjs','sim.mjs'].map(k=>import(new URL(k,base))))
 for(const [label,make,change] of [
  ['Normal',()=>alternateFixture(false),()=>{}],
  ['Standard',()=>alternateFixture(true),f=>{f.w.room.mode=0;f.w.room.conquest=false}],
  ['scenario',()=>alternateFixture(true),f=>{f.w.room.scenario={}}],
  ['thin reserves',()=>alternateFixture(true,true),()=>{}],
  ['no reachable alternative',()=>fixture(2,151,true,true),()=>{}],
  ['existing reserve must survive',()=>alternateFixture(true),f=>{f.m.hold=[1000,1750,1750,0,1750]}]
 ]){
  const f=make();change(f)
  const raw=encode(f.w),old=priorSave.decode(Buffer.from(raw)),p=old.players[0],m=p.mind;m.rivalLand=priorCommander.landTest(old,p,m)
  const now=decode(Buffer.from(raw)),np=now.players[0];np.mind.rivalLand=landTest(now,np,np.mind)
  assert.equal(digest(now),createHash('sha256').update(priorSave.encode(old)).digest('hex'),label+' initial decoded state')
  priorSim.useSize(old.n);useSize(now.n)
  priorCity.expand(old,p,m,state(old,p))
  expand(now,np,np.mind,state(now,np))
  assert.equal(digest(now),createHash('sha256').update(priorSave.encode(old)).digest('hex'),label+' complete previous state')
 }
 console.log('Pass: exact frozen-engine state for Normal/Standard/scenario, thin reserve, blocked and fully unsuccessful fallback')
}
