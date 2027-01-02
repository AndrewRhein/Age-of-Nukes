// Game-stat-only regressions. Ordinary paid civilian construction; no encounters.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {World,types,builtIn} from '../engine/sim.mjs'
import {BUILDING_HP,price} from '../engine/roster.mjs'
import {spec} from '../engine/doctrine.mjs'
import {encode,decode} from '../engine/save.mjs'
import {Results} from '../engine/results.mjs'
const near=(a,b,t=1e-7)=>assert(Math.abs(a-b)<=t,String(a)+' != '+String(b))
const atlas=JSON.parse(readFileSync(new URL('../data/atlas.json',import.meta.url)))
assert.equal(BUILDING_HP,3.5)
const buildings=Object.values(types).filter(d=>d.b)
assert.equal(buildings.length,41)
for(const d of Object.values(types)){
 assert.equal(atlas.types[d.k].hp,d.hp,d.k+' atlas base')
 for(let civ=0;civ<builtIn;civ++)for(let era=0;era<3;era++){
  assert.equal(atlas.types[d.k].national?.[civ]?.hp??d.hp,spec({civ,era},d.k).hp,d.k+' national/era atlas')
  if(d.b)assert(!d.tiers,d.k+' unexpected building tier needs explicit health handling')
 }
}
function fixture(M,civ,seed){
 const w=new M.World({players:[{civ,bot:false},{civ:1,bot:false}],seed,map:0,size:0,mode:0,peace:true,era:1})
 const p=w.players[0];w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
 w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged();w.wild=[];w.carcasses=[]
 p.stock=[1000,3000,1500,0,1000]
 const u=w.add(0,'worker',89,84),a=w.snap('market',90,84)
 w.recount();w.results=new M.Results(w)
 assert(w.site('market',a,0))
 w.command(0,{kind:'build',ids:[u.id],what:'market',x:a.x*100,y:a.y*100})
 const o=w.owned.find(o=>o.k==='market');assert(o?.build&&o.planPaid)
 assert.deepEqual(o.planPaid,M.price(p,'market'));near(o.hp/o.max,.12)
 const at=(steps)=>{for(let t=0;t<steps;t++)w.step();return [o.build,o.hp/o.max]}
 return {w,p,u,o,at}
}
const current={World,price,Results}
for(const [civ,seed] of [[0,329],[2,41],[8,752]]){
 const a=fixture(current,civ,seed)
 assert.equal(a.o.max,spec({civ,era:1},'market').hp)
 const begin=a.o.build;a.at(150);assert(a.o.build<begin&&a.o.build>0);assert(a.o.hp/a.o.max>.12)
 const s=decode(encode(a.w));assert.deepEqual([s.ids[a.o.id].hp,s.ids[a.o.id].max,s.ids[a.o.id].build],[a.o.hp,a.o.max,a.o.build])
 let t=0;while(a.o.build&&t++<1600)a.w.step();assert(!a.o.build);near(a.o.hp,a.o.max)
}
const old=process.env.AON_BUILDING_PRIOR_ENGINE
if(old){
 const url=f=>pathToFileURL(old.replace(/\/$/,'')+'/'+f)
 const prior=await import(url('sim.mjs')),prevR=await import(url('roster.mjs')),prevD=await import(url('doctrine.mjs')),prevSave=await import(url('save.mjs')),prevResults=await import(url('results.mjs'))
 for(const d of Object.values(types)){
  const b=prior.types[d.k]
  assert.deepEqual(d.b?{...d,hp:b.hp}:d,b,d.k+' unrelated metadata')
  if(d.b){
   assert.equal(d.hp*10,b.hp*7,d.k+' exact 70% base health')
   for(let civ=0;civ<builtIn;civ++)for(let era=0;era<3;era++)
    near(spec({civ,era},d.k).hp,prevD.spec({civ,era},d.k).hp*.7,.5)
  }
 }
 const before={World:prior.World,price:prevR.price,Results:prevResults.Results}
 for(const [civ,seed] of [[0,329],[2,41],[8,752]]){
  const a=fixture(before,civ,seed),b=fixture(current,civ,seed)
  assert.equal(a.o.build,b.o.build);assert.deepEqual(a.o.planPaid,b.o.planPaid);assert.deepEqual(a.p.stock,b.p.stock)
  near(b.o.max,a.o.max*.7,.5)
  for(let n=0;n<1600;n++){
   assert.equal(a.o.build,b.o.build);near(a.o.hp/a.o.max,b.o.hp/b.o.max)
   if(n===150){
    assert(a.o.build>0)
    const oldHome=a.p.hq,was=oldHome.hp;oldHome.hp=oldHome.max*.42
    const restored=decode(prevSave.encode(a.w)),r=restored.ids[a.o.id]
    const historical=restored.ids[oldHome.id];assert.deepEqual([historical.hp,historical.max],[oldHome.hp,oldHome.max]);oldHome.hp=was
    const newHome=restored.add(0,'home',70,70);assert.equal(newHome.max,spec({civ,era:1},'home').hp);near(newHome.hp,newHome.max)
    assert.deepEqual([r.hp,r.max,r.build,r.planPaid],[a.o.hp,a.o.max,a.o.build,a.o.planPaid])
    assert.deepEqual([decode(encode(restored)).ids[r.id].hp,decode(encode(restored)).ids[r.id].max],[r.hp,r.max])
   }
   if(!a.o.build){assert(!b.o.build);near(a.o.hp,a.o.max);near(b.o.hp,b.o.max);console.log('civilian market civ '+civ+' paid construction completed at identical tick '+n+'; max '+a.o.max+' -> '+b.o.max);break}
   a.w.step();b.w.step()
   assert(n<1599)
  }
 }
}
console.log('Pass: 41 new building game stats, all national/era atlas values, ordinary paid civilian construction and save roundtrip; optional exact prior comparison and historical save retention')
