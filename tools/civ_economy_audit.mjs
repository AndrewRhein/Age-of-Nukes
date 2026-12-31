/* Reproducible fictional economy/progression calibration. Run with CIVS=none
 * plus independently verified installed JSON via AGE_OF_NUKES_CIVS.
 * A standardized finished city and fixed build basket isolate traits, not
 * win rates. The actual World advances and collects cash at each stage. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World,nations,types,price} from '../engine/sim.mjs'
import {spec,doctrine,factoryRate} from '../engine/doctrine.mjs'
import {income,setEpoch} from '../engine/rules.mjs'
import {proceeds} from '../engine/market.mjs'
import {civList} from '../engine/civ_list.mjs'
import {civs,mark,groups as roleGroups,stats} from '../engine/civs.mjs'
import {encode,decode} from '../engine/save.mjs'
const uk=nations.findIndex(n=>n[0]==='United Kingdom')
const groups=[
 ['opening',[]],
 ['middle',[['home',5],['flats',2],['office',2],['market',1],['university',1],['mine',1],['lumber',1],['garage',1],['mill',1],['works',1]]],
 ['late',[['home',4],['flats',6],['office',6],['market',1],['university',1],['townCenter',1],['refinery',1],['garage',1],['mill',1],['works',1],['port',1],['shipyard',1]]],
]
const basket=[['worker',20],['home',8],['flats',4],['farm',3],['field',10],['market',2],['university',1],['office',4],['lumber',2],['mine',2],['refinery',1],['townCenter',1],['port',1],['fishing',4],['cargo',2],['trade',4]]
const vector=p=>basket.reduce((sum,[k,n])=>sum.map((v,i)=>v+(price(p,k)[i]||0)*n),[0,0,0,0,0])
function quote(p){
 const wanted=['worker','home','flats','farm','field','market','university','office','lumber','mine','refinery','townCenter','port','fishing','cargo','trade']
 return {basket:vector(p),workerTime:spec(p,'worker').time,buildingTime:Object.fromEntries(wanted.filter(k=>types[k].b).map(k=>[k,spec(p,k).time])),workerCost:price(p,'worker'),workerSpeed:spec(p,'worker').speed,house:spec(p,'home').capacity,apartment:spec(p,'flats').capacity,research:price({...p,known:new Set(['tools'])},'tools'),sell:proceeds(p,85),factoryRate:factoryRate(p,'mill')}
}
// The layout is controlled and noncombat: preserve generated seats/maps and
// clear only the common city footprint, then install completed sites as a
// calibration fixture. This measures national receipt/cap differences at
// equal investment stage, not placement, gather navigation or AI performance.
function isolate(w){
 for(const u of w.owned)if(!u.b)u.stance='passive'
}
function stage(w,p,adds){
 // A complete controlled city uses real objects & recount; all sites share
 // the same footprint locations when comparing traits on the same seat.
 let n=0
 for(const [k,count] of adds)for(let j=0;j<count;j++){
  const x=12+(p.id%4)*40+(n%6)*5,y=12+Math.floor(p.id/4)*46+Math.floor(n/6)*5+(p.era-1)*18
  w.add(p.id,k,x+.5,y+.5);n++
 }
}
const tick=(w,n)=>{for(let j=0;j<n;j++)w.step()}
const snap=w=>w.players.map(p=>[p.stock.slice(),p.cap,p.taxCarry,p.record.income,p.era])
const result=[]
for(const config of [{map:0,seats:2,size:0,seed:301},{map:6,seats:4,size:1,seed:617},{map:11,seats:12,size:2,seed:827}]){
 for(let start=0;start<nations.length;start+=config.seats-1){
  const chosen=Array.from({length:config.seats},(_,i)=> i===0?uk:(start+i-1<nations.length?start+i-1:uk))
  const w=new World({...config,players:chosen.map(civ=>({civ,bot:false})),pop:2000,matchOptions:{version:1,disableWildlife:true}})
  isolate(w)
  // Exercise the actual World payment operation with the identical basket.
  for(const p of w.players){
   const stock=p.stock,spent=p.record.spent,opening=Array(5).fill(20000);p.stock=opening.slice()
   for(const [k,n] of basket)for(let j=0;j<n;j++)assert(w.pay(p,k),k)
   assert.deepEqual(p.stock.map((v,i)=>opening[i]-v),vector(p))
   p.stock=stock;p.record.spent=spent
  }
  const seats=chosen.map((civ,i)=>({name:nations[civ][0],seat:i,map:config.map,seed:config.seed,seats:config.seats,quote:quote(w.players[i]),stages:[]}))
  for(const [era,[label,adds]] of groups.entries()){
   if(era)for(const p of w.players){setEpoch(p,era);stage(w,p,adds)}
   w.recount()
   const before=snap(w),rates=w.players.map(p=>income(p))
   // 6 seconds is an exact 1/10 minute; use the carry to prove cash receipts.
   tick(w,60)
   for(const p of w.players){
    const old=before[p.id],earned=p.record.income-old[3],expected=Math.floor((old[2]+rates[p.id]*60)/600)
    assert.equal(earned,expected,JSON.stringify({name:nations[p.civ][0],config,label,earned,expected}))
    seats[p.id].stages.push({label,rate:rates[p.id],earned,cap:p.cap})
   }
  }
  if(start===0){
   const clone=decode(encode(w));tick(w,10);tick(clone,10);assert.deepEqual(snap(clone),snap(w),'saved economy continuation')
  }
  result.push(...seats.slice(1,Math.min(config.seats,nations.length-start+1)))
 }
}
const installedProjection=JSON.parse(readFileSync(new URL('../data/atlas.json',import.meta.url),'utf8'))
for(const [i,[name]] of nations.slice(0,nations.length-civs.length).entries()){
 const d=doctrine(i);assert.deepEqual(installedProjection.doctrines[i],{title:d.title||'No national bonuses',text:d.text},name)
 for(const k of Object.keys(types)){
  const p={civ:i};assert.deepEqual(installedProjection.types[k].prices[i],price(p,k),name+' '+k)
  const actual=spec(p,k),projected=installedProjection.types[k].national?.[i]||{}
  const expected=Object.fromEntries(Object.entries(actual).filter(([key,v])=>v!==types[k][key]&&v!==undefined))
  assert.deepEqual(projected,JSON.parse(JSON.stringify(expected)),name+' '+k)
 }
}
const ui=civList()
for(const [i,c] of civs.entries()){
 const id=nations.length-civs.length+i,entry=ui[i],p={civ:id};assert.equal(entry.name,nations[id][0]);assert.deepEqual(entry.text,doctrine(id).text)
 for(const [k,d] of Object.entries(types)){
  assert.deepEqual(entry.prices[k],price(p,k))
  for(const [stat,value] of Object.entries(entry.national[k]||{}))assert.deepEqual(value,spec(p,k)[stat])
 }
}
// All installed declarations name a real game group/role and at least
// one applicable field. Known existing intersections compose (not add);
// specialist squad cost rounds each paid member before aggregating.
for(const c of civs)for(const {who,...mods} of c.bonuses||[])for(const group of [who].flat()){
 const targets=Object.values(types).filter(d=>!d.tech&&(roleGroups[group]?.(d)||d.k===group))
 assert(targets.length,c.name+' '+group+' is not a live role')
 for(const k of Object.keys(mods))assert(targets.some(d=>d[stats[k]?.[0]]!==undefined),c.name+' '+group+' '+k+' has no applicable field')
}
for(const [name,k,f] of [['Cordero Cartel','operator',.9*.85],['US Special Forces','operator',1.25*.88]]){
 const civ=nations.findIndex(n=>n[0]===name);if(civ<0)continue
 const d=types[k],own=spec({civ},k),single=d.singleCost.map(v=>Math.round(v*f))
 assert.deepEqual(own.singleCost,single,name+' overlapping paid member cost')
 // The approved #523 full-squad order may have a different base from
 // a historic standalone member quote; apply the same per-share rounding.
 assert.deepEqual(own.cost,d.cost.map(v=>Math.round(v/d.squad*f)*d.squad),name+' aggregate cost')
}
{
 const civ=nations.findIndex(n=>n[0]==='Cuba')
 if(civ>=0)assert.equal(spec({civ},'special').hp,Math.round(types.special.hp*1.1*1.2),'Cuba overlapping health')
}
assert.equal(result.length,nations.length*3)
const byName=new Map()
for(const row of result){
 const stable={quote:row.quote,stages:row.stages}
 if(byName.has(row.name))assert.deepEqual(stable,byName.get(row.name),row.name+' depends on calibration map/seat')
 else byName.set(row.name,stable)
}
const receipts=name=>byName.get(name).stages.map(s=>s.rate)
assert.deepEqual(receipts('United States'),[50,700,2205])
assert.deepEqual(receipts('Israel'),[36,720,2376])
assert.deepEqual(byName.get('China').stages.map(s=>s.cap),[30,158,408])
assert.deepEqual(byName.get('China').quote.research,[91,88,53])
assert.equal(byName.get('United Kingdom').quote.sell,93)
assert.equal(byName.get('Japan').quote.factoryRate,1.25)
console.log(JSON.stringify({mark,nations:nations.length,results:result}))
console.error('Pass: actual equal-budget receipts, 3-stage city income, installed UI projection and save continuation',nations.length,'civs across 2/4/12 seats')
