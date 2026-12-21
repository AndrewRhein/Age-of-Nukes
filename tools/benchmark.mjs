// Fixed workload, no renderer. Pass another engine's sim.mjs to compare revisions.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {World,cell}=await import(pathToFileURL(resolve(process.argv[2]||'engine/sim.mjs')))
const players=Array.from({length:4},(_,i)=>({civ:i,name:'Army '+i}))
const world=new World({players,seed:207,map:0})
const w=world
w.owned=w.players.map(p=>p.hq)
w.objs=w.owned.slice()
w.ids=Object.fromEntries(w.owned.map(a=>[a.id,a]))
w.land.fill(1);w.block.fill(0);w.fields.fill(0)
for(const o of w.owned)w.footprint(o,j=>w.block[j]=o.id)
// Two fronts with a barrier on each. Attackers must turn and find a crossing.
for(let x=102;x<106;x++)for(let y=0;y<208;y++)if(Math.abs(y-81)>8&&Math.abs(y-141)>8)w.land[cell(x,y)]=0
const armies=[]
for(let i=0;i<4;i++){
 const army=[],s=i%2?-1:1,y=43+Math.floor(i/2)*98
 for(let j=0;j<500;j++){
  const k=['rifle','rifle','rocket','rifle','tank','rifle','lightTank','arty'][j%8]
  const u=w.add(i,k,104-s*(16+j%25*1.35),y+Math.floor(j/25)*1.35)
  army.push(u)
 }
 armies.push(army)
}
w.recount()
const start=performance.now()
for(const [i,army] of armies.entries())w.command(i,{ids:army.map(a=>a.id),kind:'go',what:'box',attack:true,x:i%2?6900:13900,y:i<2?6100:15200})
const order=performance.now()-start
let shots=0,first=0,peak=0
const ticks=[],count=Number(process.argv[3]||180)
for(let n=0;n<count;n++){
 const t=performance.now()
 w.step()
 ticks.push(performance.now()-t)
 if(process.env.TRACE&&ticks.at(-1)>45)console.log(n,ticks.at(-1))
 if(n===0)first=w.army.filter(u=>u.move).length
 shots+=w.fx.filter(f=>f.t===w.tick&&!f.boom).length
 peak=Math.max(peak,process.memoryUsage().heapUsed)
}
ticks.sort((a,b)=>a-b)
const ms=n=>+n.toFixed(2)
console.log({orderMs:ms(order),firstTickMoved:first,steps:count,meanMs:ms(ticks.reduce((a,b)=>a+b,0)/count),p95Ms:ms(ticks[Math.floor(.95*count)]),worstMs:ms(ticks.at(-1)),overBudget:ticks.filter(t=>t>100).length,peakHeapMiB:Math.round(peak/1048576),shots,surviving:w.army.length})
assert.equal(w.win,-1)
if(count>=180)assert.ok(shots>0)
