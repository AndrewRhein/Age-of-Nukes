// Ordinary civilian construction completion parity. A same-tick static
// candidate index must never cache ownership, eligibility, geometry or
// reservations. A custom World subclass retains the original scan path.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {afterBuild} from '../engine/construction.mjs'
import {regions} from '../engine/regions.mjs'
import {encode} from '../engine/save.mjs'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const baseArg=process.argv.find(v=>v.startsWith('--baseline-engine='))
const base=baseArg?pathToFileURL(resolve(baseArg.slice(18))+'/'):null
const OldWorld=base?(await import(new URL('sim.mjs',base))).World:World
const oldAfter=base?(await import(new URL('construction.mjs',base))).afterBuild:afterBuild
const oldRegions=base?(await import(new URL('regions.mjs',base))).regions:regions
const oldEncode=base?(await import(new URL('save.mjs',base))).encode:encode
function make(W,n,sites,region){
 const w=new W({players:[{civ:0,bot:false},{civ:1,bot:false},{civ:2,bot:false},{civ:3,bot:false}],size:5,map:0,seed:301,peace:true})
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]));w.land.fill(1);w.terrain.fill(1);w.block.fill(0);w.fields.fill(0);w.oilLand.fill(0);w.reserves.clear();w.wild=[];w.cliffs=[]
 const rows=[]
 for(const p of w.players){
  const x=30+(p.id%2)*200,y=30+(p.id/2|0)*200,done=w.add(p.id,'home',x,y)
  p.stock.fill(5000)
  for(let j=0;j<sites;j++)w.add(p.id,'home',x+6+j%3*4,y+4+(j/3|0)*4,true)
  for(let j=0;j<n/4;j++){const u=w.add(p.id,'worker',x+3+j%5,y+3+(j/5|0)%5);rows.push([u,done])}
 }
 w.recount()
 for(const p of w.players)region(w,{k:'worker',i:p.id},w.n,false)
 return {w,rows}
}
const makePair=(n,sites=0)=>[make(OldWorld,n,sites,oldRegions),make(World,n,sites,regions)]
const graph=(fs,label)=>assert.deepEqual(deserialize(oldEncode(fs[0].w)),deserialize(encode(fs[1].w)),label+' complete saved graph')
const pair=(fs,index,done=null,expected=undefined)=>{
 const results=fs.map(({w,rows},i)=>[oldAfter,afterBuild][i](w,rows[index][0],done?w.ids[done[i]]:rows[index][1]))
 assert.equal(results[0],results[1])
 if(expected!==undefined)assert.equal(results[1],expected)
 return results[1]
}
{
 const fs=makePair(2000)
 for(let i=0;i<20;i++)pair(fs,i,null,false)
 graph(fs,'warm no-site cache')
 // Same owned array append, then live owner/health/build changes.
 const ids=fs.map(({w})=>w.add(0,'home',38,34,true).id)
 pair(fs,20,null,true)
 for(const [i,{w}] of fs.entries())w.ids[ids[i]].i=1
 pair(fs,21,null,false)
 for(const [i,{w}] of fs.entries()){const o=w.ids[ids[i]];o.i=0;o.hp=0}
 pair(fs,22,null,false)
 for(const [i,{w}] of fs.entries()){const o=w.ids[ids[i]];o.hp=o.max;o.build=0;o.plan=false}
 pair(fs,23,null,false)
 for(const [i,{w}] of fs.entries()){const o=w.ids[ids[i]];o.build=100;o.x+=40}
 pair(fs,24,null,false)
 for(const [i,{w}] of fs.entries()){const o=w.ids[ids[i]];o.x-=40}
 pair(fs,25,null,true)
 graph(fs,'live appended and mutated eligibility')
 // Removal replaces the owned array; no stale candidate may survive.
 for(const [i,{w}] of fs.entries()){
  const o=w.ids[ids[i]]
  w.footprint(o,j=>{if(w.block[j]===o.id)w.block[j]=0})
  w.owned=w.owned.filter(x=>x!==o);w.objs=w.objs.filter(x=>x!==o);delete w.ids[o.id];w.recount()
 }
 pair(fs,26,null,false);graph(fs,'replaced array')
 // Completed barn and genuinely available fields, appended after cache
 // warmup. Reserve each selected field through the real order.
 for(let i=30;i<44;i++)pair(fs,i,null,false)
 const farms=[],fields=[]
 for(const {w} of fs){const farm=w.add(0,'farm',39,35);farms.push(farm.id);fields.push([w.add(0,'field',44,35).id,w.add(0,'field',44,40).id])}
 pair(fs,44,farms,true)
 pair(fs,45,farms,true)
 for(const [i,{rows}] of fs.entries())assert.deepEqual([rows[44][0].target,rows[45][0].target].sort((a,b)=>a-b),fields[i].slice().sort((a,b)=>a-b))
 graph(fs,'live field claims and stable options')
 for(const {w} of fs){w.tick++;w.layoutChanged()}
 pair(fs,46,farms,false)
 graph(fs,'new tick/layout and held field reservations')
 console.log('Pass: actual ordinary completion index, same-list append, live owner/health/build/position, replacement list, fields and reservations, tick/layout invalidation')
}
{
 class Custom extends World{}
 const {w,rows}=make(Custom,600,0,regions)
 for(let i=0;i<20;i++)assert.equal(afterBuild(w,rows[i][0],rows[i][1]),false)
 // Custom/manual list mutation is not a product append or replacement;
 // the subclass must continue the ordinary scan.
 const site=w.add(0,'home',38,34,true)
 assert(afterBuild(w,rows[21][0],rows[21][1]))
 site.hp=0
 assert.equal(afterBuild(w,rows[22][0],rows[22][1]),false)
 console.log('Pass: custom World subclass retains ordinary live candidate path')
}
if(process.argv.includes('--bench')){
 const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
 for(const [sites,completions] of [[0,20],[0,100],[2,20],[2,100]]){
  const timings=[[],[]]
  for(let run=0;run<12;run++){
   const fs=makePair(2000,sites),results=[]
   for(const k of run%2?[1,0]:[0,1]){
    const {w,rows}=fs[k],fn=[oldAfter,afterBuild][k],start=process.cpuUsage()
    results[k]=Array.from({length:completions},(_,i)=>rows[i*rows.length/completions|0]).map(([u,o])=>fn(w,u,o))
    const t=process.cpuUsage(start);if(run>=4)timings[k].push((t.user+t.system)/1000)
   }
   assert.deepEqual(results[0],results[1]);graph(fs,'completion benchmark '+sites+'/'+completions)
  }
  console.log(JSON.stringify({workers:2000,unfinishedPerSeat:sites,completions,baselineProvided:!!base,medianCpuMs:timings.map(med),ratio:med(timings[1].map((v,i)=>v/timings[0][i])),exactBatches:12}))
 }
}
