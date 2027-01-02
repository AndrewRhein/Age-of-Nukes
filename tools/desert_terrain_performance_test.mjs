// Exact procedural desert height parity. No gameplay changes or GPU/FPS
// assumptions. Optional baseline-engine also compares actual saved Worlds.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as maps from '../engine/maps.mjs'
import {World} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
const args=process.argv.slice(2),opt=args.find(a=>a.startsWith('--baseline-engine='))
assert(args.every(a=>a===opt||a==='--benchmark'),'Use --baseline-engine=/path/to/engine [--benchmark]')
const priorPath=opt?resolve(opt.slice(18)):null
const prior=priorPath?{
 maps:await import(pathToFileURL(resolve(priorPath,'maps.mjs'))),
 World:(await import(pathToFileURL(resolve(priorPath,'sim.mjs')))).World,
 encode:(await import(pathToFileURL(resolve(priorPath,'save.mjs')))).encode
}:null
assert(!args.includes('--benchmark')||prior,'Benchmark requires an explicit baseline engine')
const room=(map,size,seats,seed)=>({map,size,seed,level:0,start:0,players:Array.from({length:seats},(_,i)=>({civ:i%7,color:i,team:i%2+1,name:'Seat '+i}))})
// Detached original coordinate traversal; this is also the reference in a
// default test without the prior engine. Use the same operation order and
// public quarter/rotation helpers, including shared ring ponds.
function original(r,x,y,mid,bases,plan,n){
 const u=x-mid,v=y-mid,edge=r.map===5?101:97,p=r.map===5?5:4.4
 const nominal=maps.scales[r.size],count=r.players.length
 const s=maps.ringLayout(r)?Math.max(nominal,Math.min(1,(34/Math.hypot(43-104,56-104))/2/Math.sin(Math.PI/count))):nominal
 let d=edge*s-Math.pow(Math.abs(u)**p+Math.abs(v)**p,1/p)+.8*Math.cos(u*.21)*Math.cos(v*.27)+.5*Math.sin(u*.53+v*.31)
 if(r.map===4)d=Math.min(d,Math.hypot(u,v)-15*s+1.1*Math.cos(u*.6)*Math.sin(v*.5))
 for(const [px,py,radius] of plan.ponds)for(const [qx,qy] of plan.sym===1?[[px,py]]:maps.quarters(px,py,mid))
  d=Math.min(d,Math.max(Math.hypot(x-qx,y-qy)-radius,-1.5))
 for(const [px,py,radius] of plan.shared?.ponds||[])for(let k=0;k<plan.spin;k++){
  const [qx,qy]=maps.spin(px,py,mid,k*Math.PI*2/plan.spin)
  d=Math.min(d,Math.max(Math.hypot(x-qx,y-qy)-radius,-1.5))
 }
 for(const [a,b] of bases)d=Math.max(d,17-Math.hypot(x-a,y-b))
 return d
}
function bytes(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength)}
function field(r,fn,context=null){
 const n=maps.mapEdge(r),mid=n/2,bases=context?.bases??maps.startPoints(r,maps.classic,mid),plan=context?.plan??maps.desertPlan(r,bases,mid)
 const out=new Float64Array(n*n)
 for(let j=0;j<n*n;j++)out[j]=fn(r,j%n+.5,(j/n|0)+.5,mid,bases,plan,n)
 return out
}
let shared=0,checked=0
const hashes=createHash('sha256')
for(let map=3;map<=5;map++)for(let size=0;size<6;size++)for(const seats of [2,4,12]){
 const seed=[0,301,2147483646][(map+size+seats)%3],r=room(map,size,seats,seed),n=maps.mapEdge(r),mid=n/2,bases=maps.startPoints(r,maps.classic,mid),plan=maps.desertPlan(r,bases,mid)
 shared+=plan.shared.ponds.length
 const expected=field(r,prior?prior.maps.terrainAt:original,{bases,plan})
 const actual=field(r,maps.terrainAt,{bases,plan})
 assert(bytes(expected).equals(bytes(actual)),`raw Float64 parity ${map}/${size}/${seats}/${seed}`)
 hashes.update(bytes(actual));checked++
 // Compare actual ordinary world save bytes on all map/size combinations
 // and all three seat layouts in rotation; extra stress below.
 if(prior&&seats===[2,4,12][(size+map)%3]){
  const a=new prior.World(structuredClone(r)),b=new World(structuredClone(r))
  assert(prior.encode(a).equals(encode(b)),`actual saved World purity ${map}/${size}/${seats}/${seed}`)
 }
}
// Exercise each remaining ring count and rotation divisor across a varied
// size and seed without duplicating every expensive Colossal combination.
let extraRings=0
for(const map of [3,4,5])for(const seats of [3,5,6,7,8,9,10,11]){
 const r=room(map,(map+seats)%3,seats,[1,23,42,77,731][(map+seats)%5])
 assert(bytes(field(r,prior?prior.maps.terrainAt:original)).equals(bytes(field(r,maps.terrainAt))))
 extraRings++
}
assert(shared>0,'Shared ring ponds exercised')
for(const map of [3,4,5])for(const seed of [0,2147483646]){
 const r=room(map,5,12,seed),n=maps.mapEdge(r),mid=n/2,bases=maps.startPoints(r,maps.classic,mid),plan=maps.desertPlan(r,bases,mid)
 assert(bytes(field(r,prior?prior.maps.terrainAt:original,{bases,plan})).equals(bytes(field(r,maps.terrainAt,{bases,plan}))))
 if(prior){const a=new prior.World(structuredClone(r)),b=new World(structuredClone(r));assert(prior.encode(a).equals(encode(b)))}
 // Explicit custom base and live edited pond list: no hidden immutable
 // cache can be substituted for the current plan's exact coordinates.
 const changed=bases.map(([x,y],i)=>[x+(i%2?2:-2),y])
 const edited=maps.desertPlan(r,changed,mid)
 edited.ponds[0][0]+=.125
 edited.shared.ponds.push([mid+3.25,mid-9.75,2.25])
 for(const [x,y] of [[mid,mid],[mid+3.125,mid-9.125],[0.5,n-.5],[changed[0][0]+.5,changed[0][1]+.5]]){
  const expected=(prior?prior.maps.terrainAt:original)(r,x,y,mid,changed,edited,n)
  assert(Object.is(maps.terrainAt(r,x,y,mid,changed,edited),expected))
 }
}
console.log(`Pass: ${checked} full fields across all 3 desert maps / 6 sizes / 2,4,12 seats, 6 extra boundary-seed Colossal fields, ${extraRings} additional ring-count fields, ${shared} shared ponds, custom starts/live edited plans, exact raw Float64; ${prior?'24 exact actual saved Worlds':'original rotation oracle'}, field digest ${hashes.digest('hex')}`)
if(args.includes('--benchmark')){
 const stat=a=>{const b=a.slice().sort((a,b)=>a-b);return [b[Math.floor(b.length/2)],b[Math.ceil(b.length*.95)-1]].map(x=>+x.toFixed(3))}
 for(const [map,size,seats,seed] of [[3,0,2,301],[4,3,4,301],[5,5,12,301],[3,5,12,0],[4,5,12,0]]){
  const r=room(map,size,seats,seed),n=maps.mapEdge(r),mid=n/2,bases=maps.startPoints(r,maps.classic,mid),plan=maps.desertPlan(r,bases,mid),context={bases,plan}
  const expected=field(r,prior.maps.terrainAt,context),timings=[[],[]],ratios=[]
  for(let k=0;k<14;k++){
   const values=[]
   for(const j of k%2?[1,0]:[0,1]){
    const before=process.cpuUsage(),result=field(r,j?maps.terrainAt:prior.maps.terrainAt,context),delta=process.cpuUsage(before)
    values[j]=(delta.user+delta.system)/1000
    assert(bytes(result).equals(bytes(expected)))
    if(k>=4)timings[j].push(values[j])
   }
   if(k>=4)ratios.push(values[1]/values[0])
  }
  console.log(JSON.stringify({map,size,n,seats,seed,sharedPonds:plan.shared.ponds.length,node:process.version,cpuMsP50P95:{prior:stat(timings[0]),current:stat(timings[1]),ratio:stat(ratios)}}))
 }
}
