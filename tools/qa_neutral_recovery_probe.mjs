// QA-only neutral economy probe. Real seeded workers, no automated noncivilian orders.
import assert from 'node:assert/strict'
import {mature} from './civilian_research_benchmark.mjs'
import {survey,employ} from '../engine/city.mjs'
import {dropFor,access,sourceFor} from '../engine/economy.mjs'
import {clone} from '../engine/clone.mjs'
const crew=(w,p)=>w.owned.filter(u=>u.i===p.id&&u.k==='worker'&&u.hp>0)
function state(w,p){
 const own=w.owned.filter(u=>u.i===p.id&&u.hp>0),sites=own.filter(u=>u.b),workers=crew(w,p),s={own,sites,workers,hands:workers,count:{},done:{}}
 s.drops=sites.filter(o=>!o.build&&[0,1,2].some(r=>dropFor({i:p.id,carry:r},o))).length
 for(const u of own){s.count[u.k]=(s.count[u.k]||0)+1;if(u.b&&!u.build)s.done[u.k]=(s.done[u.k]||0)+1}
 return s
}
function init(seats,seed,hard){
 const w=mature(seats,seed,hard,false)
 Object.assign(w.room,{localPlaytestRulesVersion:1,civilianPlanner:1,mode:0})
 for(const p of w.players)p.bot=false
 // Human workers retain their existing manually assigned tasks.
 return w
}
function pulse(w,p,m){
 p.bot=true
 const s=state(w,p);survey(w,p,m,s);employ(w,p,m,s)
 p.bot=false
}
function row(w,p,m,streak){
 const workers=crew(w,p),s=state(w,p),groups={},resources=[0,0,0],loads=[0,0,0]
 for(const u of workers){
  groups[u.job]=(groups[u.job]||0)+1
  if(['gather','return'].includes(u.job)&&Number.isInteger(u.resource)&&u.resource>=0&&u.resource<=2)resources[u.resource]++
  if(Number.isInteger(u.carry)&&u.carry>=0&&u.carry<=2)loads[u.carry]+=u.cargo||0
 }
 // Independent conservative witness: an unoccupied, live surveyed neutral raw source,
 // same worker's reachable completed unloading site, and no cargo/route.
 const claimed=new Map()
 for(const u of workers)if(u.source&&['gather','return'].includes(u.job))claimed.set(u.source,(claimed.get(u.source)||0)+1)
 let eligible=0,longEligible=0
 for(const u of workers){
  if(!['idle','blocked'].includes(u.job)||u.cargo||u.route.length){streak.delete(u.id);continue}
  const possible=[0,1,2].some(r=>s.sites.some(o=>dropFor({i:p.id,carry:r},o)&&access(w,u,o))&&m.sources[r].some(({a})=>a.k==='supply'&&sourceFor(u,a,r)&&(claimed.get(a.id)||0)<(r===2?6:r===0?3:1)&&access(w,u,a)))
  if(!possible){streak.delete(u.id);continue}
  eligible++;const since=streak.get(u.id)??w.tick;streak.set(u.id,since)
  if(w.tick-since>=100)longEligible++
 }
 const wood=workers.filter(u=>u.resource===1&&['gather','return'].includes(u.job)).map(u=>{const a=w.ids[u.source];return {id:u.id,job:u.job,source:u.source,live:!!sourceFor(u,a,1),stock:a?.stock||0,range:a?Math.round(Math.hypot(u.x-a.x,u.y-a.y)*10)/10:null,haul:a?Math.round(Math.hypot(a.x-p.hq.x,a.y-p.hq.y)*10)/10:null,cargo:u.cargo||0,path:u.path?.length||0,move:!!u.move}})
 return {tick:w.tick,jobs:groups,resourceAssignments:resources,loads,stock:p.stock.map(Math.round),eligible,longEligible,wood}
}
for(const [seats,seed,hard] of [[2,151,false],[4,81,true],[12,198,false]]){
 const original=init(seats,seed,hard)
 const worlds=[clone(original),clone(original)]
 const minds=worlds.map(w=>({want:[380,330,220],sources:[[],[],[]],threats:[],rivalLand:()=>false,moved:0}))
 const streaks=worlds.map(()=>new Map()),samples=worlds.map(()=>[]),baselineHuman=worlds.map(w=>crew(w,w.players[0]).map(u=>u.id))
 let damaged=0,loss=0
 for(let t=1;t<=2400;t++){
  for(let j=0;j<2;j++){
   const w=worlds[j],p=w.players[1],m=minds[j]
   // Keep ordinary workers and their real gather/unload/retry simulation, but
   // no full automatic bot planner or noncivilian automated commands.
   if(j===1&&t===161){
    for(const a of w.objs)if(a.i===-1&&a.r===1&&a.hp>0&&a.stock>1&&Math.hypot(a.x-p.hq.x,a.y-p.hq.y)<18){
      const old=a.stock;a.stock=1;damaged++;loss+=old-1
    }
    assert(damaged>0)
   }
   if(t%20===1)pulse(w,p,m)
   w.step()
   if([160,660,1100,1500,2000,2400].includes(t))samples[j].push(row(w,p,m,streaks[j]))
   else if(t%20===2&&t>160)row(w,p,m,streaks[j])
   assert(p.stock.every(Number.isFinite)&&p.stock.every(x=>x>=0))
  }
 }
 assert.deepEqual(samples[0][0],samples[1][0],'pre-event paired World')
 for(let j=0;j<2;j++)assert.deepEqual(crew(worlds[j],worlds[j].players[0]).map(u=>u.id),baselineHuman[j])
 console.log(JSON.stringify({seats,seed,hard,damagedNodes:damaged,simulatedLoss:Math.round(loss),control:samples[0],depleted:samples[1]}))
}
console.log('Pass: actual deterministic paired seeded neutral World, ordinary gathering/unload and AI employ cadence, finite resources, no stock debt, no player workforce changes')
