// Exact generic civilian walkability and region BFS parity. No gameplay
// rule, path order, layout invalidation, or clock change.
import assert from 'node:assert/strict'
import {World,cell} from '../engine/sim.mjs'
import {regions} from '../engine/regions.mjs'
const players=[{civ:0,bot:false},{civ:1,bot:false}]
const mk=(size,map)=>new World({players,map,size,seed:301,mode:0,peace:true})
const worker={k:'worker',i:0}
const med=a=>[...a].sort((x,y)=>x-y)[a.length/2|0]
function legacy(w,u){
 // Force the unchanged authoritative predicate for every tile.
 const had=Object.hasOwn(w,'regionWalkable'),before=w.regionWalkable
 w.regionWalkable=undefined
 try {w.regions=null;return regions(w,u,w.n,false)}
 finally {if(had)w.regionWalkable=before;else delete w.regionWalkable}
}
function check(w,u=worker){
 const predicate=w.regionWalkable(u)
 for(let j=0;j<w.n*w.n;j++)assert.equal(predicate(j),w.walkable(u,j),'live cell '+j)
 const before=legacy(w,u)
 w.regions=null
 const after=regions(w,u,w.n,false)
 assert.deepEqual(after,before,'every label and ordered BFS border index')
 assert.equal(regions(w,u,w.n,false),after,'same-layout cache identity')
 return after
}
for(const [size,map] of [[0,0],[1,1],[2,2],[3,3],[4,5],[5,7],[5,0],[5,1],[5,2]]){
 const w=mk(size,map)
 check(w);check(w,{k:'worker',i:1})
}
console.log('Pass: exact ordinary civilian per-cell predicate, labels and ordered edges across six map sizes')
{
 const w=mk(0,0)
 w.owned=w.players.map(p=>p.hq);w.objs=w.owned.slice();w.ids=Object.fromEntries(w.owned.map(o=>[o.id,o]))
 w.block.fill(0);w.fields.fill(0);w.land.fill(1)
 const n=w.n
 for(let y=0;y<n;y++)w.land[cell(80,y)]=0
 w.layoutChanged()
 const disconnected=check(w)
 assert.notEqual(disconnected.labels[cell(79,60)],disconnected.labels[cell(81,60)])
 // A finished ordinary civilian bridge, an occupied building, a felled
 // tree, blocked plots, a closed tile and an owner-specific unlocked gate.
 const bridge=w.add(0,'bridge',80.5,60.5,false)
 const house=w.add(0,'home',45.5,45.5,false)
 const tree=w.node(48,48,1)
 const gate=w.add(0,'gate',51,51,false)
 w.closed=new Set([cell(33,33),cell(34,33)])
 w.layoutChanged()
 const connected=check(w)
 assert.notEqual(connected,disconnected)
 assert.equal(connected.labels[cell(33,33)],0)
 tree.felled=true;gate.locked=true;w.layoutChanged()
 check(w);check(w,{k:'worker',i:1})
 bridge.build=1;w.layoutChanged();check(w)
 // An override must see every cell, including empty cells.
 const original=w.walkable
 let calls=0
 w.walkable=function(u,j){calls++;return j%5!==0&&original.call(this,u,j)}
 const old=legacy(w,worker),prior=calls
 w.regions=null;const actual=regions(w,worker,w.n,false)
 assert.deepEqual(actual,old);assert.equal(calls-prior,w.n*w.n)
 delete w.walkable
 // A prototype override is also a custom predicate, not an invitation
 // to bypass its behavior.
 const saved=World.prototype.walkable
 try{
  World.prototype.walkable=function(u,j){return j%7!==0&&saved.call(this,u,j)}
  check(w)
 }finally{World.prototype.walkable=saved}
 // Unusual zero-index sentinel cannot accidentally take the shortcut.
 w.ids[0]={k:'home'};check(w);delete w.ids[0]
 console.log('Pass: actual layout invalidation, mixed blocked land, bridge/gate/tree and custom predicate fallback')
}
if(process.argv.includes('--bench')){
 for(const [size,map] of [[0,0],[2,1],[5,0],[5,1],[5,2],[5,7]]){
  const w=mk(size,map),samples=[[],[]]
  const fns=[()=>legacy(w,worker),()=>{w.regions=null;return regions(w,worker,w.n,false)}]
  for(let run=0;run<30;run++){
   const maps=[]
   for(const x of run%2?[1,0]:[0,1]){
    const start=process.cpuUsage();maps[x]=fns[x]();const t=process.cpuUsage(start)
    if(run>=8)samples[x].push((t.user+t.system)/1000)
   }
   assert.deepEqual(maps[1],maps[0])
  }
  console.log(JSON.stringify({size,map,n:w.n,cpuMs:samples.map(med),pairedRatio:med(samples[1].map((x,i)=>x/samples[0][i])),exactRebuilds:30}))
 }
}
