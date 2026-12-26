// Fixed steering workload, separate from the full simulation in benchmark.mjs.
// Optionally pass another checkout's engine/traffic.mjs to compare decisions.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {World,N} from '../engine/sim.mjs'
import * as current from '../engine/traffic.mjs'

const versions={current}
if(process.argv[2])versions.baseline=await import(pathToFileURL(resolve(process.argv[2])))
const w=new World({players:[{civ:0},{civ:1}],map:0,seed:21})
const kinds=['tank','rifle','lightTank','worker','arty','humvee']
const crowd=Array.from({length:2000},(_,i)=>{
 const u=w.add(i%2,kinds[i%kinds.length],0,0)
 u.job=u.k==='worker'?'build':'advance'
 u.angle=i*.325
 return {u,x:.32*Math.cos(i*.45),y:.32*Math.sin(i*.45)}
})
w.army=crowd.map(a=>a.u)
w.land.fill(1);w.fields.fill(0);w.block.fill(0)

for(const spacing of [1.6,.9,.55]){
 crowd.forEach(({u},i)=>{u.x=66.5+i%50*spacing;u.y=70.5+(i/50|0)*spacing})
 // Reset between batches. Within each batch the previous turn can
 // influence the next choice, but no unit advances or leaves its bucket.
 function run(engine,measure){
  w.traffic=null
  engine.indexTraffic(w,N)
  for(const {u} of crowd){u.lean=0;u.leanAt=0;u.shiftX=u.shiftY=0}
  const decisions=[],start=performance.now()
  for(let i=0;i<(measure?40:2);i++)for(const {u,x,y} of crowd){
   const side=engine.steer(w,u,x,y,N)
   if(!measure)decisions.push([side,w.blocker?.id,u.shiftX,u.shiftY,u.lean,u.leanAt])
  }
  return measure?performance.now()-start:decisions
 }
 if(versions.baseline)assert.deepEqual(run(current,false),run(versions.baseline,false))
 const samples=Object.fromEntries(Object.keys(versions).map(k=>[k,[]]))
 const order=Object.keys(versions)
 for(let i=0;i<8;i++){
  for(const k of order){
   const ms=run(versions[k],true)
   if(i>=2)samples[k].push(ms)
  }
  order.reverse()
 }
 for(const [version,times] of Object.entries(samples)){
  times.sort((a,b)=>a-b)
  console.log({spacing,version,steeringCalls:40*crowd.length,medianMs:+((times[2]+times[3])/2).toFixed(2)})
 }
}
