import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as next from '../engine/economy.mjs'
// Optional paired comparison: place the previous economy.mjs alongside this
// version in engine/ and pass that path. Each result must be byte-equivalent
// as ordered (worker ID, source ID) pairs, not merely a population total.
const baseline=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2]))):null
const versions=baseline?[baseline,next]:[next]
const w=new World({players:[{civ:0},{civ:1},{civ:2},{civ:3}],seed:301,map:0,size:5})
const nodes=w.objs.filter(o=>o.i<0&&o.r===1)
const groups=w.players.map((p,i)=>{
 const node=nodes.find(o=>Math.hypot(o.x-p.origin.x,o.y-p.origin.y)<30&&Math.hypot(o.x-p.origin.x,o.y-p.origin.y)>10)
 const crew=Array.from({length:500},(_,j)=>w.add(i,'worker',p.origin.x+(j%25-12)*.6,p.origin.y+((j/25|0)-10)*.6))
 return {node,crew}
})
const run=version=>groups.map(({node,crew})=>[...version.distribute(w,crew,node)].map(([id,o])=>[id,o.id]))
for(let i=0;i<5;i++)for(const version of versions)run(version)
const samples=versions.map(()=>[])
for(let i=0;i<20;i++){
 const results=[]
 for(const j of versions.length===1?[0]:i%2===0?[0,1]:[1,0]){
  const time=process.cpuUsage()
  results[j]=run(versions[j])
  const ms=process.cpuUsage(time);samples[j].push((ms.user+ms.system)/1000)
 }
 if(baseline)assert.deepEqual(...results)
}
const median=a=>{const s=[...a].sort((a,b)=>a-b);return (s[9]+s[10])/2}
console.log('4 groups of 500 civilian workers; paired median CPU milliseconds',samples.map(a=>+median(a).toFixed(2)))
if(baseline)console.log('Paired CPU ratio',median(samples[1].map((v,i)=>v/samples[0][i])).toFixed(3))
