// Bake the same authored poses used by the benchmark infantry's normal sheets.
// Full triangle counts, compact indexed positions/normals/colors. This keeps
// the optional geometry under the launcher's fixed download-size cap.
import fs from 'node:fs'
import zlib from 'node:zlib'
import {cached} from './bake_cache.mjs'

const head=(...n)=>Buffer.from(Uint32Array.from(n).buffer)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function packPose(count,raw){
 const f=new Float32Array(raw.buffer,raw.byteOffset,count*12)
 const seen=new Map(),vertices=[],indices=[]
 for(let i=0;i<count;i++){
  const p=Array.from(f.subarray(i*3,i*3+3),v=>Math.round(v*4096))
  if(p.some(v=>Math.abs(v)>32767))throw Error('Pose exceeds quantization range')
  const n=Array.from(f.subarray(count*3+i*3,count*3+i*3+3),v=>clamp(Math.round(v*32767),-32767,32767))
  const c=Array.from(f.subarray(count*6+i*4,count*6+i*4+4),v=>clamp(Math.round(v*255),0,255))
  const values=[...p,...n,...c],key=values.join(',')
  let index=seen.get(key)
  if(index===undefined){index=seen.size;seen.set(key,index);vertices.push(values)}
  indices.push(index)
 }
 const width=vertices.length<65536?2:4
 const payload=Buffer.alloc(vertices.length*16+indices.length*width)
 vertices.forEach((v,i)=>{
  v.slice(0,6).forEach((value,j)=>payload.writeInt16LE(value,16*i+2*j))
  v.slice(6).forEach((value,j)=>payload.writeUInt8(value,16*i+12+j))
 })
 for(let i=0;i<indices.length;i++){
  const at=vertices.length*16+i*width
  if(width===2)payload.writeUInt16LE(indices[i],at)
  else payload.writeUInt32LE(indices[i],at)
 }
 const packed=zlib.zstdCompressSync(payload,{params:{[zlib.constants.ZSTD_c_compressionLevel]:9}})
 return [head(vertices.length,count,packed.length,width),packed]
}

await cached('stress-geometry',{},async()=>{
 const [{benchmarkInfantry},{mesher}]=await Promise.all([import('./kit.mjs'),import('./mesher.mjs')])
 const {blobs,encode}=mesher()
 // Keep every functional animation state. The test art samples every other
 // stride and falling frame; neighboring poses share the same authored
 // mesh. No triangle is replaced with a sprite or reduced for distance.
 const samples=[0,1,3,5,7,9,11,13,14,15,16,17,18,19,20,22,24,26,28,30]
 const poses=Object.fromEntries(Object.entries(benchmarkInfantry()).map(([role,frames])=>{
  const ids=new Map(samples.map(i=>[i,encode(frames[i])]))
  // Salutes and cheers (clips.salute on) stand still in the benchmark.
  return [role,frames.slice(0,31).map((_,i)=>ids.get(ids.has(i)?i:i-1))]
 }))
 const chunks=[]
 for(let i=0;i<blobs.length;i+=2){
  const count=blobs[i].readUInt32LE(0)
  if(count>=2**31)throw Error('Unexpected real-surface texture on benchmark infantry')
  const raw=zlib.zstdDecompressSync(blobs[i+1])
  // Fresh Buffer may have a non-aligned byte offset on some platforms.
  const data=Buffer.from(raw)
  chunks.push(...packPose(count,data))
 }
 const file=Buffer.concat(chunks)
 if(file.length>24*1024*1024)throw Error('Benchmark asset exceeds 24 MiB release budget: '+Math.round(file.length/1024)+' KiB')
 fs.writeFileSync('data/meshes-stress.bin',file)
 fs.writeFileSync('data/stress-geometry.json',JSON.stringify({version:2,poses}))
 console.log('Benchmark geometry: '+Object.values(poses).map(a=>new Set(a).size).join(' + ')+' authored meshes, '+Math.round(file.length/1024)+' KiB')
})
