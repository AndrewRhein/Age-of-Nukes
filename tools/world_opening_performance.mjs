// Paired actual game World construction. Frozen base, same room input and
// exact encoded full World graph before accepting any timing. No game changes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {deserialize} from 'node:v8'
import {isDeepStrictEqual} from 'node:util'
const base=process.argv[2],verify=process.argv.includes('--verify-only');assert(base,'Supply frozen PC279 engine path')
assert.equal(process.env.CIVS,'none')
const load=async p=>{const url=pathToFileURL(resolve(p)+'/');return {sim:await import(new URL('sim.mjs',url)),save:await import(new URL('save.mjs',url))}}
const e=await Promise.all([load(base),load(fileURLToPath(new URL('../engine/',import.meta.url)))])
const make=(map,size,seats,seed,victory='conquest',mode=0)=>({map,size,mode,seed,players:Array.from({length:seats},(_,i)=>({name:'Seat '+i,civ:i%9,color:i,team:i%2+1,bot:i>1})),pop:2000,resources:1,level:2,hard:true,era:mode===6?3:0,conquest:mode!==0,deathMatch:mode===6,victory,minutes:30,reveal:0,speed:1})
const scenarios=verify?Array.from({length:18},(_,m)=>[2,4,12].map(n=>[m,n===12?5:0,n])).flat().concat([15,16,17].flatMap(m=>[2,8,12].flatMap(n=>[[m,5,n,'conquest',1],[m,5,n,'conquest',6],[m,5,n,'hill',0]]))):[[15,5,12],[16,5,12],[17,5,12],[15,5,2],[16,5,2],[17,5,2],[0,0,2],[0,5,12],[6,5,12],[4,0,2],[17,5,4,'hill']]
const stat=xs=>{const s=xs.slice().sort((a,b)=>a-b);return {p50:+s[Math.floor(s.length/2)].toFixed(3),p95:+s[Math.ceil(s.length*.95)-1].toFixed(3)}}
for(const [map,size,seats,victory,mode] of scenarios){
 const times=[[],[]],wall=[[],[]];let digest
 for(let i=0;i<(verify?1:8);i++){
  const results=[]
  for(const k of i%2?[1,0]:[0,1]){
   const cpu=process.cpuUsage(),start=performance.now();const w=new e[k].sim.World(make(map,size,seats,731+i%2,victory,mode));const elapsed=performance.now()-start,used=process.cpuUsage(cpu)
   const bytes=Buffer.from(e[k].save.encode(w));results[k]=bytes
   if(i>=2){times[k].push((used.user+used.system)/1000);wall[k].push(elapsed)}
  }
  assert(isDeepStrictEqual(deserialize(Buffer.from(results[0])),deserialize(Buffer.from(results[1]))),`world graph map ${map} seats ${seats} sample ${i}`)
  assert(results[0].equals(results[1]),`encoded world bytes ${map} seats ${seats} sample ${i}`)
  digest=createHash('sha256').update(results[1]).digest('hex').slice(0,12)
 }
 console.log(JSON.stringify({map,seats,size,mode:mode||0,victory:victory||'conquest',...(verify?{}:{cpuMs:times.map(stat),wallMs:wall.map(stat),samples:6}),digest,exact:true}))
}

// Count work, not time, on an actual large geographic opening. The wrapper
// keeps Math.hypot's exact return value and every result must still match.
if(verify)for(const map of [15,16,17]){
 const counts=[],bytes=[]
 for(const k of [0,1]){
  let calls=0;const original=Math.hypot
  Math.hypot=(...args)=>{calls++;return original(...args)}
  try{bytes.push(Buffer.from(e[k].save.encode(new e[k].sim.World(make(map,5,12,731)))))}finally{Math.hypot=original}
  counts.push(calls)
 }
 assert(bytes[0].equals(bytes[1]),'counted openings must match')
 assert(counts[1]<counts[0]/2,'geographic opening still checks redundant distances')
 console.log('Actual 12-seat opening Math.hypot calls',map,counts)
}
// The raster must remain immutable when a World mutates its own terrain.
const geo=await import('../engine/geographic_maps.mjs')
for(const map of [15,16,17]){
 const h=new Float32Array(448*448),land=new Uint8Array(h.length)
 geo.geographicTerrain(map,h,land)
 for(let j=0;j<h.length;j++){assert.equal(h[j],geo.geographicHeight(map,j%448+.5,Math.floor(j/448)+.5));assert.equal(land[j],+(h[j]>=0))}
 const first=h[0];h[0]=999;land[0]=9;const fresh=new Float32Array(h.length),dry=new Uint8Array(h.length);geo.geographicTerrain(map,fresh,dry);assert.equal(fresh[0],first);assert.equal(dry[0],+(first>=0))
}
console.log('Pass: exact frozen World opening bytes, independent terrain arrays and all geographic tile witnesses')
