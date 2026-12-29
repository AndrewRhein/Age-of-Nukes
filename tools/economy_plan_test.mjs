// The two hot worker-order loops must preserve the original deterministic
// ordering, old field reservations, and exact resource-radius geometry.
import assert from 'node:assert/strict'
import {N,useSize,rng} from '../engine/sim.mjs'
import {access,sourceFor,fieldOwner,fieldPlan,assignment,patch,distribute} from '../engine/economy.mjs'

// A deliberately straightforward reference. Keep the legacy circle and
// row-major scan, including repeated IDs should a block occupy two cells.
function referencePatch(w,task,radius=12){
 if(task.field)return [w.ids[task.field]].filter(Boolean)
 const result=[]
 for(let y=Math.max(0,Math.floor(task.y-radius));y<=Math.min(N-1,Math.floor(task.y+radius));y++)
  for(let x=Math.max(0,Math.floor(task.x-radius));x<=Math.min(N-1,Math.floor(task.x+radius));x++){
   const o=w.ids[w.block[x+y*N]]
   if(o?.i===-1&&o.r===task.r&&o.hp>0&&o.stock>0&&(o.x-task.x)**2+(o.y-task.y)**2<=radius**2)result.push(o)
  }
 return result
}
function referenceFields(w,units,o){
 const plan=new Map(),crew=units.filter(u=>u.k==='worker')
 if(!crew.length||o?.k!=='field'||!sourceFor(crew[0],o,0))return plan
 const taken=new Set()
 const fields=w.owned.filter(f=>f.k==='field'&&sourceFor(crew[0],f,0)&&
  (f.x-o.x)**2+(f.y-o.y)**2<=12**2)
 const holder=fieldOwner(w,o)
 if(!holder||crew.includes(holder)){
  const near=u=>(o.x-u.x)**2+(o.y-u.y)**2
  const u=[...crew].sort((a,b)=>near(a)-near(b)||a.id-b.id).find(u=>access(w,u,o))
  if(u){taken.add(o.id);plan.set(u.id,o)}
 }
 for(const u of crew){
  if(plan.has(u.id))continue
  let best,score=Infinity
  for(const f of fields){
   const owner=fieldOwner(w,f)
   if(taken.has(f.id)||owner&&owner!==u&&!crew.includes(owner))continue
   const rank=(f.x-u.x)**2+(f.y-u.y)**2
   if(rank>=score||!access(w,u,f))continue
   best=f;score=rank
  }
  if(best){taken.add(best.id);plan.set(u.id,best)}
 }
 return plan
}
// Independent original crew assignment, with fresh access scans for each worker.
function referenceDistribute(w,units,o){
 const crew=units.filter(u=>u.k==='worker')
 const task=assignment(o),nodes=patch(w,task,5),claims=new Map(),plan=new Map()
 for(const u of w.owned)if(u.i===crew[0].i&&u.k==='worker'&&u.hp>0&&u.task&&u.source&&!crew.includes(u)){
  claims.set(u.source,(claims.get(u.source)||0)+1)
 }
 for(const u of crew){
  let best=o,score=Infinity
  for(const v of nodes){
   if(!sourceFor(u,v,task.r))continue
   const rank=(v.x-task.x)**2+(v.y-task.y)**2+9*(claims.get(v.id)||0)
   if(rank<score&&access(w,u,v)){score=rank;best=v}
  }
  claims.set(best.id,(claims.get(best.id)||0)+1);plan.set(u.id,best)
 }
 return plan
}
const ordered=plan=>[...plan].map(([id,f])=>[id,f.id])
const priorSize=N
try{
 useSize(64)
 {
  const random=rng(920),ids={},block=new Int32Array(N*N)
  let id=1
  for(let i=0;i<1200;i++){
   const x=Math.floor(random()*N),y=Math.floor(random()*N)
   const stock=i%9===0?0:100,hp=i%7===0?0:100
   ids[id]={id,i:i%13===0?1:-1,r:i%3,x:x+.5,y:y+.5,stock,hp}
   block[x+y*N]=id++
  }
  // Radius limits must use actual source coordinates, not just tile offsets.
  ids[id]={id,i:-1,r:1,x:16.25,y:8.75,stock:10,hp:10}
  block[16+8*N]=id;block[17+8*N]=id
  const w={ids,block}
  const tasks=[{x:0,y:0,r:0},{x:N-1,y:N-1,r:2},{x:16.25,y:8.75,r:1}]
  for(let i=0;i<90;i++)tasks.push({x:random()*(N+8)-4,y:random()*(N+8)-4,r:i%3})
  for(const task of tasks)for(const radius of [0,1.5,5,12]){
   assert.deepEqual(patch(w,task,radius),referencePatch(w,task,radius))
  }
  assert.deepEqual(patch(w,{field:id}),[ids[id]])
  assert.deepEqual(patch(w,{field:999999}),[])
  // Sparse ground should not perform an object lookup for every empty tile.
  let zeros=0
  const sparse={ids:new Proxy({[id]:ids[id]},{get(target,key){if(key==='0')zeros++;return target[key]}}),block:new Int32Array(N*N)}
  sparse.block[16+8*N]=id
  assert.deepEqual(patch(sparse,{x:16.25,y:8.75,r:1}),[ids[id]])
  assert.equal(zeros,0)
 }

 // Both banks issue one order, including workers on an unwalkable cell.
 // Access results must never leak across a component or a later order.
 {
  const ids={},owned=[],block=new Int32Array(N*N)
  let split=true,last=0,reads=0
  const w={ids,owned,block,allied:(a,b)=>a===b,walkable:(_u,j)=>j>=0&&j<N*N&&(!split||j%N!==32)}
  const add=o=>{o.id=++last;owned.push(o);ids[o.id]=o;return o}
  const nodes=[]
  for(let y=28;y<=36;y++)for(let x=28;x<=36;x++)if(x!==32){
   const n=add({i:-1,k:'tree',x:x+.5,y:y+.5,r:1,hp:100,stock:100,get size(){reads++;return 1}})
   block[x+y*N]=n.id;nodes.push(n)
  }
  const crew=Array.from({length:500},(_,i)=>add({i:0,k:'worker',x:[29.5,35.5,32.5][i%3],y:25.5,hp:100}))
  // One existing gatherer still claims its tree when the crew moves.
  add({i:0,k:'worker',x:29.5,y:25.5,hp:100,task:assignment(nodes[0]),source:nodes[0].id})
  const clicked=nodes.find(n=>n.x===31.5&&n.y===32.5)
  const expected=ordered(referenceDistribute(w,crew,clicked)),referenceReads=reads
  reads=0
  assert.deepEqual(ordered(distribute(w,crew,clicked)),expected)
  assert.ok(reads<referenceReads/5,'repeat no more than a fifth of the perimeter reads')
  console.log('Crew perimeter geometry reads:',referenceReads,'reference,',reads,'shared')
  // A later order after opening the boundary sees the changed connectivity.
  split=false;w.regions={}
  const newer=ordered(referenceDistribute(w,crew,clicked))
  assert.notDeepEqual(newer,expected)
  assert.deepEqual(ordered(distribute(w,crew,clicked)),newer)
 }
 const district=(count,split=false)=>{
  const w={owned:[],ids:{},allied:(a,b)=>a===b,walkable:(_u,j)=>j>=0&&j<N*N&&(!split||j%N!==32)}
  let last=0
  const add=o=>{o.id=++last;w.owned.push(o);w.ids[o.id]=o;return o}
  const fields=[]
  for(let dy=-12;dy<=12;dy+=4)for(let dx=-12;dx<=12;dx+=4)
   if(dx*dx+dy*dy<=12**2)fields.push(add({i:0,k:'field',x:32+dx,y:32+dy,size:4,r:0,stock:Infinity,hp:100,build:0}))
  const center=fields.find(f=>f.x===32&&f.y===32)
  // These cannot be assigned, even when nearby.
  add({i:1,k:'field',x:35,y:32,size:4,r:0,stock:100,hp:100,build:0})
  add({i:0,k:'field',x:35,y:32,size:4,r:0,stock:100,hp:0,build:0})
  add({i:0,k:'field',x:35,y:32,size:4,r:0,stock:100,hp:100,build:15})
  add({i:0,k:'field',x:52,y:32,size:4,r:0,stock:100,hp:100,build:0})
  const crew=Array.from({length:count},(_,i)=>add({i:0,k:'worker',x:8.5+i%47,y:8.5+(i/47|0),hp:100,inside:0}))
  const outsider=add({i:0,k:'worker',x:32.5,y:40.5,hp:100,inside:0})
  return {w,fields,center,crew,outsider}
 }
 for(const split of [false,true]){
  const {w,fields,center,crew,outsider}=district(80,split)
  for(const [i,f] of fields.entries()){
   if(i%4===0){
    const u=crew[i%crew.length];u.task=assignment(f);f.farmer=u.id
    if(i%8===0)u.inside=1
   }
  }
  outsider.task=assignment(center);center.farmer=outsider.id
  for(const clicked of [center,fields[0],fields.at(-1),w.owned[fields.length]]){
   for(const selected of [[],crew.slice(0,1),crew.slice(0,5),crew.slice(0,32),[...crew].reverse(),[...crew,outsider]]){
    assert.deepEqual(ordered(fieldPlan(w,selected,clicked)),ordered(referenceFields(w,selected,clicked)))
   }
  }
 }
 {
  const {w,fields,center,crew}=district(500)
  // Equal-distance click assignment favors the smallest id, not input order.
  const a=crew[0],b=crew[1]
  a.x=30.5;a.y=32.5;b.x=33.5;b.y=32.5
  assert.equal(fieldPlan(w,[b,a],center).keys().next().value,a.id)
  const expected=ordered(referenceFields(w,crew,center))
  let reads=0
  for(const f of fields){
   const farmer=f.farmer
   Object.defineProperty(f,'farmer',{get(){reads++;return farmer},configurable:true})
  }
  const plan=fieldPlan(w,crew,center)
  assert.deepEqual(ordered(plan),expected)
  assert.equal(plan.size,fields.length)
  assert.equal(new Set(plan.values()).size,fields.length,'one worker per field')
  assert.ok(reads<=fields.length+1,'do not revisit the same reservation for 500 workers')
 }
}finally{useSize(priorSize)}
console.log('Pass: worker patch order, circular edges, empty cells, ownership, terrain, field tie breaks and one pass over farm claims')
