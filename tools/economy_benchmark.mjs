import assert from 'node:assert/strict'
import {World} from '../engine/sim.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as next from '../engine/economy.mjs'
// Optional comparison: put a prior version of economy.mjs beside the
// current engine's modules and pass its path as the sole argument.
const baseline=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2]))):null
const versions=baseline?[baseline,next]:[next]
const w=new World({players:[{civ:0},{civ:1},{civ:2},{civ:3}],seed:301,map:0,size:5})
const trees=w.objs.filter(o=>o.i<0&&o.r!==undefined)
const tasks=Array.from({length:2000},(_,i)=>[next.assignment(trees[i*13%trees.length]),i%2?12:5])
const cpu=t=>{const d=process.cpuUsage(t);return (d.user+d.system)/1000}
const median=a=>{const s=[...a].sort((a,b)=>a-b);return (s[s.length/2-1]+s[s.length/2])/2}
function measure(name,test,check){
 for(let i=0;i<3;i++)for(const version of versions)test(version)
 const times=versions.map(()=>[]),wall=versions.map(()=>[])
 for(let i=0;i<10;i++){
  const samples=[]
  const order=versions.length===1?[0]:i%2===0?[0,1]:[1,0]
  for(const j of order){
   const start=performance.now(),c=process.cpuUsage(),value=test(versions[j])
   times[j].push(cpu(c));wall[j].push(performance.now()-start);samples[j]=value
  }
  if(baseline)check(...samples)
 }
 const result={cpuMs:times.map(a=>+median(a).toFixed(2)),wallMs:wall.map(a=>+median(a).toFixed(2))}
 if(baseline)result.pairedCpuRatio=+median(times[1].map((x,i)=>x/times[0][i])).toFixed(3)
 console.log(name,result)
}
console.log(baseline?'Baseline, current (CPU and wall milliseconds; lower is better)':'Current (CPU and wall milliseconds)')
console.log('natural map',w.n,w.objs.length,'tasks',tasks.length)
measure('resource patches',m=>tasks.map(([task,r])=>m.patch(w,task,r).map(o=>o.id)),(a,b)=>assert.deepEqual(a,b))
// Four large farmland districts; plot footprints are grid aligned and each
// holds one farmer. Some claims belong to unselected workers in a smaller crew.
w.objs=w.players.map(p=>p.hq);w.owned=w.objs.slice();w.ids=Object.fromEntries(w.objs.map(o=>[o.id,o]))
w.land.fill(1);w.fields.fill(0);w.block.fill(0);w.oilLand.fill(0);w.reserves.clear();w.layoutChanged()
const districts=[]
for(const p of w.players){
 const x=Math.max(40,Math.min(w.n-40,Math.floor(p.origin.x))),y=Math.max(40,Math.min(w.n-40,Math.floor(p.origin.y)))
 const plots=[]
 for(let dy=-12;dy<=12;dy+=4)for(let dx=-12;dx<=12;dx+=4)
  if(dx*dx+dy*dy<=12*12)plots.push(w.add(p.id,'field',x+dx,y+dy))
 const crew=Array.from({length:500},(_,i)=>w.add(p.id,'worker',x-25+i%25*2+.5,y-24+(i/25|0)*2+.5))
 for(const [i,f] of plots.entries())if(i%3===0){
  const owner=crew[(i*17+51)%crew.length];owner.task=next.assignment(f);f.farmer=owner.id
 }
 districts.push({plots,crew,click:plots.find(f=>f.x===x&&f.y===y)})
}
w.recount()
console.log('farms',districts.map(d=>d.plots.length),'workers',districts.reduce((a,d)=>a+d.crew.length,0))
for(const size of [50,100,500]){
 measure('field assignment '+size+' x 4',m=>districts.map(d=>[...m.fieldPlan(w,d.crew.slice(0,size),d.click)].map(([id,f])=>[id,f.id])),(a,b)=>assert.deepEqual(a,b))
}
