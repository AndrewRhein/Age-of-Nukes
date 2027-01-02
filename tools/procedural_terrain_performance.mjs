// Actual procedural terrain fill parity, no reference to game rules or assets.
import assert from 'node:assert/strict'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
import {mapEdge,startPoints,desert,desertPlan,terrainAt,prepareTerrainInputs,prepareIslandTerrain} from '../engine/maps.mjs'
import {islandMap} from '../engine/islands.mjs'
import {World} from '../engine/sim.mjs'
import {encode} from '../engine/save.mjs'
const args=process.argv.slice(2),base=args.find(a=>a.startsWith('--baseline-engine=')),benchmark=args.includes('--benchmark')
assert(args.every(a=>a===base||a==='--benchmark')&&(!benchmark||base),'Use --baseline-engine=/path/to/engine [--benchmark]')
const room=(map,size,count,seed=731)=>({map,size,mode:0,seed,players:Array.from({length:count},(_,i)=>({name:'Seat '+i,civ:i%9,color:i,team:i%2+1,bot:i>1})),pop:2000,resources:1,level:2,hard:true,era:0,conquest:false,deathMatch:false,victory:'conquest',minutes:30,reveal:0,speed:1})
let cells=0
for(let map=0;map<15;map++)for(const [size,count] of [[0,2],[5,12]]){
 const r=room(map,size,count),n=mapEdge(r),mid=n/2,bases=startPoints(r,undefined,mid),plan=desert(map)?desertPlan(r,bases,mid):null
 const island=islandMap(map)?prepareIslandTerrain(r,mid,bases):null,prepared=prepareTerrainInputs(r,mid,plan)
 for(let j=0;j<n*n;j++){
  const x=j%n+.5,y=Math.floor(j/n)+.5
  const original=terrainAt(r,x,y,mid,bases,plan,island)
  const revised=terrainAt(r,x,y,mid,bases,plan,island,prepared)
  if(!Object.is(original,revised))assert.fail(`Raw terrain differs map ${map} cell ${j}: ${original} vs ${revised}`)
 }
 cells+=n*n
}
console.log(`Pass: exact unrounded terrain height in ${cells} ordinary procedural cells, 15 maps and 2/12 seats`)
if(base){
 const url=pathToFileURL(resolve(base.slice('--baseline-engine='.length))+'/')
 const prior={World:(await import(new URL('sim.mjs',url))).World,encode:(await import(new URL('save.mjs',url))).encode}
 const stat=a=>{const s=[...a].sort((x,y)=>x-y);return {p50:+s[Math.floor(s.length/2)].toFixed(3),p95:+s[Math.ceil(s.length*.95)-1].toFixed(3)}}
 const cases=benchmark?[[0,5,12],[3,5,12],[4,5,12],[5,5,12],[6,5,12],[11,5,12],[12,5,12],[13,5,12],[14,5,12],[0,0,2],[4,0,2]]:Array.from({length:15},(_,map)=>[[map,0,2],[map,0,4],[map,5,12]]).flat()
 for(const [map,size,count] of cases){
  const cpu=[[],[]],wall=[[],[]],arms=[prior,{World,encode}]
  for(let i=0;i<(benchmark?8:1);i++){
   const results=[]
   for(const k of i%2?[1,0]:[0,1]){
    const a=arms[k],t=performance.now(),c=process.cpuUsage(),w=new a.World(room(map,size,count,731+i%2)),elapsed=performance.now()-t,used=process.cpuUsage(c)
    results[k]=Buffer.from(a.encode(w))
    if(benchmark&&i>=2){cpu[k].push((used.user+used.system)/1000);wall[k].push(elapsed)}
   }
   assert(results[0].equals(results[1]),`exact World bytes ${map}/${count}`)
   assert(isDeepStrictEqual(deserialize(Buffer.from(results[0])),deserialize(Buffer.from(results[1]))))
  }
  if(benchmark)console.log(JSON.stringify({map,size,count,cpuMs:cpu.map(stat),wallMs:wall.map(stat),samples:6,exact:true}))
 }
 console.log(`Pass: ${cases.length} pairs of exact serialized procedural openings against supplied baseline`)
}
