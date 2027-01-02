// Exact ordinary worker A* parity, including the original fallback,
// corners, busy-cell costs, and custom callback/goal handling.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {regions} from '../engine/regions.mjs'
import {access} from '../engine/economy.mjs'
import {encode,decode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
const mk=(size,map)=>new World({players:[{civ:0,bot:false},{civ:1,bot:false},{civ:2,bot:false},{civ:3,bot:false}],map,size,seed:301,mode:0,peace:true})
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
function run(w,u,o,range,projected,busy,goal){
 const fast=w.regionWalkable,oldFallback=u.fallback
 w.regionWalkable=undefined
 const a=w.route(u,o,range,projected,busy,goal),fallback=u.fallback
 if(oldFallback===undefined)delete u.fallback;else u.fallback=oldFallback
 delete w.regionWalkable
 const b=w.route(u,o,range,projected,busy,goal)
 assert.deepEqual(b,a,'same ordered path')
 assert.equal(u.fallback,fallback,'same reachable fallback')
 assert.equal(w.regionWalkable,fast)
 return b
}
function generated(size,map,count,bench){
 const w=mk(size,map),nodes=w.objs.filter(o=>o.i===-1&&o.r!==undefined),queries=[]
 const workers=w.owned.filter(u=>u.k==='worker'&&w.walkable(u,cell(u.x,u.y)))
 for(let j=0;j<count;j++){
  const u=workers[j%workers.length]
  const candidates=nodes.filter(o=>Math.hypot(o.x-u.x,o.y-u.y)<(j%3===0?18:j%3===1?30:45)&&Math.hypot(o.x-u.x,o.y-u.y)>8&&access(w,u,o))
  const o=candidates[(j*23)%candidates.length]
  if(o)queries.push([u,o])
 }
 assert.equal(queries.length,count,'actual reachable worker/site queries')
 for(const p of w.players)regions(w,{k:'worker',i:p.id},w.n,false)
 if(!bench){for(const [i,[u,o]] of queries.entries())assert(run(w,u,o,.8,i%2===0).length>0);return}
 const samples=[[],[]]
 for(let round=0;round<20;round++){
  const paths=[]
  for(const k of round%2?[1,0]:[0,1]){
   if(k===0)w.regionWalkable=undefined;else delete w.regionWalkable
   const c=process.cpuUsage()
   paths[k]=queries.map(([u,o],i)=>w.route(u,o,.8,i%2===0))
   const d=process.cpuUsage(c);if(round>=5)samples[k].push((d.user+d.system)/1000)
  }
  assert.deepEqual(paths[0],paths[1]);delete w.regionWalkable
 }
 console.log(JSON.stringify({size,map,n:w.n,queries:count,medianCpuMs:samples.map(med),pairedRatio:med(samples[1].map((x,i)=>x/samples[0][i])),exactBatches:20}))
}
for(const [size,map,count] of [[0,0,40],[2,1,40],[5,0,80],[5,1,80],[5,7,80]])generated(size,map,count,process.argv.includes('--bench'))
console.log('Pass: real generated ordinary worker routes across five world/map combinations, exact ordered paths')
{
 const w=mk(0,0)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.land.fill(1);w.block.fill(0);w.fields.fill(0);w.closed=new Set([cell(45,45)])
 for(let y=0;y<w.n;y++)w.land[cell(80,y)]=0
 w.layoutChanged()
 const u=w.add(0,'worker',55.5,60.5),goal={x:100.5,y:60.5}
 const closed=run(w,u,goal,.1,false)
 assert(closed.length>0&&closed.every(j=>j%w.n<80),'disconnected worker stays on its bank')
 const bridge=w.add(0,'bridge',80.5,60.5,false)
 w.layoutChanged()
 const connected=run(w,u,goal,.1,false)
 assert(connected.length>0&&connected.some(j=>j%w.n>=80),'finished bridge permits crossing')
 const busy=new Set([cell(62,60),cell(63,60),cell(65,61)])
 run(w,u,{x:70.5,y:60.5},.1,false,busy)
 // Two adjacent obstacles forbid a diagonal corner shortcut.
 w.land[cell(56,60)]=0;w.land[cell(55,61)]=0;w.layoutChanged()
 const corner=run(w,u,{x:56.5,y:61.5},.1,false)
 assert.notEqual(corner.at(-1),cell(56,61))
 const target=w.add(0,'home',67.5,67.5,false)
 run(w,u,target,.8,true)
 bridge.build=1;w.layoutChanged()
 run(w,u,goal,.1,false)
 // A real overridden walkability function still receives the exact
 // original route calls; custom goal callback remains on the old path.
 const original=w.walkable,calls=[]
 w.walkable=function(unit,j){calls.push(j);return j%31!==0&&original.call(this,unit,j)}
 w.regionWalkable=undefined;w.regions=null
 const a=w.route(u,{x:65.5,y:60.5},.1,true),trace=calls.slice();calls.length=0
 delete w.regionWalkable;w.regions=null
 const b=w.route(u,{x:65.5,y:60.5},.1,true)
 assert.deepEqual(a,b);assert.deepEqual(trace,calls)
 delete w.walkable
 const traces=[[],[]],goals=k=>(x,y)=>{traces[k].push([x,y]);return Math.abs(x-64.5)+Math.abs(y-60.5)}
 w.regionWalkable=undefined
 const c=w.route(u,{x:64.5,y:60.5},.1,true,null,goals(0))
 delete w.regionWalkable
 const d=w.route(u,{x:64.5,y:60.5},.1,true,null,goals(1))
 assert.deepEqual(c,d);assert.deepEqual(traces[0],traces[1])
 console.log('Pass: actual disconnected fallback, opened/unfinished bridge, blocked corner, busy costs, custom walkability and goal call order')
}

{
 // Actual ordinary paid civilian work and movement through complete
 // simulation ticks, with the old walkability query and fast candidate.
 const worlds=[mk(0,0),mk(0,0)]
 for(const w of worlds){
  const p=w.players[0],workers=w.owned.filter(u=>u.k==='worker'&&u.i===p.id)
  const nodes=w.objs.filter(o=>o.i<0&&o.r===1&&o.stock>0)
  for(const [i,u] of workers.entries()){
   const close=nodes.filter(o=>Math.hypot(o.x-u.x,o.y-u.y)>8&&Math.hypot(o.x-u.x,o.y-u.y)<35&&access(w,u,o))
   const target=close[(i*5)%close.length]
   assert(target,'real timber work site')
   w.order(u,target.x,target.y,target)
  }
  w.recount()
 }
 const [a,b]=worlds
 for(let step=1;step<=180;step++){
  a.regionWalkable=undefined
  a.step();delete a.regionWalkable
  b.step()
  if(step%20===0)assert.deepEqual(deserialize(encode(a)),deserialize(encode(b)),'complete ordered saved graph at '+step)
 }
 assert(b.owned.some(o=>o.k==='worker'&&o.job==='gather'))
 const saved=decode(encode(b))
 for(let i=0;i<20;i++){b.step();saved.step()}
 assert.deepEqual(deserialize(encode(b)),deserialize(encode(saved)))
 console.log('Pass: ordinary actual timber workers across 180 ticks, complete saved graph every 20 ticks and 20-tick save continuation')
}
