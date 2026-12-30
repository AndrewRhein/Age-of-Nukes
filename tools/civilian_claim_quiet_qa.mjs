// QA-only paired single/short civilian reassign wave on the same server.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {deserialize} from 'node:v8'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=process.argv[2],candidate=process.argv[3]
assert(base&&candidate&&process.env.CIVS==='none')
async function engine(dir){
 const r=pathToFileURL(resolve(dir)+'/')
 const [sim,economy,save]=await Promise.all(['sim','economy','save'].map(n=>import(new URL(n+'.mjs',r))))
 return {sim,economy,save}
}
const es=await Promise.all([base,candidate].map(engine))
function fixture(e,count){
 const w=new e.sim.World({players:[{civ:0},{civ:1},{civ:2},{civ:3}],seed:301,map:0,size:5})
 const E=e.economy,nodes=w.objs.filter(o=>o.i<0&&o.r===1&&o.stock>0)
 const groups=w.players.map((p,i)=>{
  const node=nodes.find(o=>Math.hypot(o.x-p.origin.x,o.y-p.origin.y)<30&&Math.hypot(o.x-p.origin.x,o.y-p.origin.y)>10&&E.patch(w,E.assignment(o),12).length>=4)
  assert(node)
  // Many ordinary owned workers but just one or eight queries this tick.
  const crew=Array.from({length:250},(_,j)=>w.add(i,'worker',p.origin.x+(j%25-12)*.6,p.origin.y+((j/25|0)-5)*.6))
  E.distribute(w,crew,node)
  for(const u of crew){u.task=E.assignment(node);u.resource=u.task.r;u.source=node.id;u.job='gather';u.target=node.id;u.cargo=0;u.dest={x:node.x,y:node.y}}
  return {node,crew}
 })
 const {node,crew}=groups[0]
 node.stock=0;w.recount()
 // Choose real working locations where another source is reachable.
 const queries=crew.filter(u=>E.patch(w,u.task).some(o=>E.sourceFor(u,o)&&E.access(w,u,o))).slice(0,count)
 assert.equal(queries.length,count,'actual reachable short wave')
 return {w,node,queries}
}
const stats=xs=>{const a=[...xs].sort((x,y)=>x-y),n=a.length;return {p50:+((a[n/2|0]+a[(n-1)/2|0])/2).toFixed(3),p95:+a[Math.ceil(.95*n)-1].toFixed(3),max:+a.at(-1).toFixed(3)}}
for(const n of [1,8]){
 const times=[[],[]],hashes=[new Set(),new Set()]
 for(let k=0;k<30;k++){
  const worlds=[],results=[],cs=[]
  for(const j of k%2?[1,0]:[0,1]){
   const e=es[j],f=fixture(e,n)
   const start=process.cpuUsage()
   for(const u of f.queries)e.economy.resumeGather(f.w,u,f.node)
   const d=process.cpuUsage(start);cs[j]=(d.user+d.system)/1000
   results[j]=f.queries.map(u=>[u.id,u.job,u.source,u.target,u.task,u.dest,u.path,u.route,u.cargo])
   assert(results[j].every(x=>x[1]==='gather'))
   worlds[j]=deserialize(e.save.encode(f.w))
  }
  assert.deepEqual(results[0],results[1]);assert(isDeepStrictEqual(worlds[0],worlds[1]))
  for(let j=0;j<2;j++){hashes[j].add(createHash('sha256').update(JSON.stringify(results[j])).digest('hex'));if(k>=6)times[j].push(cs[j])}
 }
 assert.equal(hashes[0].size,1);assert.deepEqual(hashes[0],hashes[1])
 console.log(JSON.stringify({workload:'quiet queries',queries:n,ownedCivilians:1000,warmup:6,samples:24,node:process.version,cpuMs:times.map(stats),pairedRatio:stats(times[1].map((x,i)=>x/Math.max(.001,times[0][i]))),orderedDigest:[...hashes[0]][0],graphParity:true}))
}
