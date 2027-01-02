import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {World,types,builtIn} from '../engine/sim.mjs'
import {spec} from '../engine/doctrine.mjs'
import {advantage} from '../engine/ballistics.mjs'
const oldSpeed={rifle:2.7,mg:2.6,rocket:2.6,manpad:2.6,sniper:2.7,mortar:2.55,medic:2.8,engineer:2.7,operator:2.7,special:3.05,flamer:2.6}
const foot=Object.keys(oldSpeed)
const tanks={lightTank:1.35,tank:1.75,heavyTank:2.05,superTank:2.45}
const flame=['flamer','flameTank']
const atlas=JSON.parse(readFileSync(new URL('../data/atlas.json',import.meta.url)))
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b)
for(const k of Object.keys(types)){
 const d=types[k],a=atlas.types[k]
 assert(a,k+' missing atlas')
 for(const field of ['speed','blast','buildingTargetMultiplier','desc'])assert.deepEqual(a[field],d[field],k+' '+field+' atlas')
 for(let civ=0;civ<builtIn;civ++)near(a.national?.[civ]?.speed??a.speed??0,spec({civ},k).speed??0)
}
for(const [k,r] of Object.entries(tanks)){
 assert.equal(types[k].buildingTargetMultiplier,1.35);assert.equal(types[k].blast,r);assert.match(types[k].desc,/\+35% game damage against structures; reduced crowd splash/)
}
for(const k of flame){assert.equal(types[k].buildingTargetMultiplier,3);assert.match(types[k].desc,/Triple game damage against structures/)}
for(const k of foot)near(types[k].speed,oldSpeed[k]*1.3)
near(types.worker.speed,2.05);near(types.scout.speed,3.45);near(types.dog.speed,4.4)
for(const k of Object.keys(tanks)){near(advantage(k,'home'),1.35);near(advantage(k,'rifle'),1)}
for(const k of flame){near(advantage(k,'home'),3);near(advantage(k,'rifle'),1.8)}
const old=process.env.AON_BALANCE_PRIOR_ENGINE
if(old){
 const url=f=>pathToFileURL(old.replace(/\/$/,'')+'/'+f)
 const before=await import(url('sim.mjs')),oldAdv=(await import(url('ballistics.mjs'))).advantage
 const whitelist=(k,f)=>f==='speed'&&foot.includes(k)||f==='buildingTargetMultiplier'&&(flame.includes(k)||k in tanks)||f==='blast'&&k in tanks||f==='desc'&&(flame.includes(k)||k in tanks)
 for(const k of Object.keys(types)){
  const clean=d=>Object.fromEntries(Object.entries(d).filter(([f])=>!whitelist(k,f)))
  assert.deepEqual(clean(types[k]),clean(before.types[k]),k+' unrelated metadata')
 }
 for(const k of foot)near(types[k].speed,before.types[k].speed*1.3)
 for(const k of [...Object.keys(tanks),...flame]){
  const factor=flame.includes(k)?1.5:1.35
  for(const v of ['home','camp','hq'])near(advantage(k,v),oldAdv(k,v)*factor)
  for(const v of ['rifle','tank','worker'])near(advantage(k,v),oldAdv(k,v))
  console.log(k+' structure class coefficient '+oldAdv(k,'home')+' -> '+advantage(k,'home')+'; direct foot coefficient unchanged '+advantage(k,'rifle'))
 }
 const movement=(M,k,civ,seed)=>{
  const w=new M.World({players:[{civ},{civ}],mode:1,conquest:false,seed,map:0,size:0,resources:1,pop:500})
  const u=w.add(0,k,60,60)
  w.command(0,{kind:'go',what:'line',ids:[u.id],x:8000,y:6000,target:0})
  const n=250
  for(let t=1;t<=n;t++){
   w.step()
   assert(u.hp>0&&w.win===-1)
   if(Math.hypot(u.x-79.5,u.y-60.5)<.3)return t
  }
  throw Error(k+' did not arrive: '+u.x+','+u.y)
 }
 for(const k of ['rifle','mortar','medic','engineer','special','flamer','worker','dog','scout']){
  const a=movement(before,k,0,329),b=movement({World},k,0,329)
  if(foot.includes(k))assert(b<a*.88,k+' ordinary movement did not improve materially')
  else assert.equal(b,a,k+' unchanged movement')
  console.log(k+' ordinary movement arrival '+a+' -> '+b+' game ticks')
 }
}
console.log('Pass: game-only category metadata, atlas/national movement parity, unchanged unrelated values and optional exact prior neutral movement comparison')
