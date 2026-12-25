// Packs baked meshes for the client: one entry per distinct mesh in blobs, and
// encode(mesh) answers its number. Used by bake.mjs and bake_nation.mjs.
// An entry is the vertex count (top bit: realistic model), the packed length and
// the vertex arrays squeezed with zstd. Raw arrays are about nine times larger,
// and the players' launcher refuses an update that unpacks to more than 1 GiB.
import zlib from 'node:zlib'
const head=(...n)=>Buffer.from(new Uint32Array(n).buffer)
const squeeze=b=>zlib.zstdCompressSync(b,{params:{[zlib.constants.ZSTD_c_compressionLevel]:9}})
export function mesher(){
const blobs=[],seen=new Map()
const encode=m=>{
 if(seen.has(m))return seen.get(m)
 const idx=seen.size;seen.set(m,idx)
 const {vertices:v,indices:t,paint:p}=m, a=[],n=[],col=[],uv=[],top=[]
 const real=m.real
 const V=i=>[v[i*3],v[i*3+2],v[i*3+1]],sub=(u,w)=>u.map((x,i)=>x-w[i])
 for(let j=0;j<t.length;j+=3){
  const A=V(t[j]),B=V(t[j+1]),C=V(t[j+2]),[x,y,z]=sub(B,A),[X,Y,Z]=sub(C,A)
  let norm=[y*Z-z*Y,z*X-x*Z,x*Y-y*X],l=Math.hypot(...norm)
  if(l<1e-7)continue
  norm=norm.map(h=>h/l)
  const [i,b,k]=norm.map(Math.abs),c=p[j/3],id=c<0?5:c>>>24
  if(real)for(const u of [A,B,C]){
   // Position in the model's height map, height and surface kind for real.gdshaderinc.
   a.push(...u);n.push(...norm);col.push(...c<0?[1,1,1,1]:[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255,7/8])
   uv.push(((real.tile&7)+(u[0]-real.cx)/real.W+.5)/8,((real.tile>>3)+(u[2]-real.cz)/real.W+.5)/8)
   top.push((u[1]-real.floor)/real.W,real.kind)
  }else for(let u of [A,B,C]){
    a.push(...u);n.push(...norm)
    col.push((c>>16&255)/255,(c>>8&255)/255,(c&255)/255,id/8)
    uv.push(...(b>=.94?[u[0],u[2]]:[i>k?u[2]:u[0],-u[1]*(id===2&&b>.4?1.7:1)]))
  }
 }
 const raw=Buffer.concat([a,n,col,uv,...real?[top]:[]].map(a=>Buffer.from(new Float32Array(a).buffer))),packed=squeeze(raw)
 blobs.push(head((a.length/3|(real?1<<31:0))>>>0,packed.length),packed)
 return idx
}
return {blobs,seen,encode}
}
// The entries of a written file: vertex count, realistic or not, and the raw arrays.
export function readMeshes(file){
 const out=[]
 for(let at=0;at<file.length;){
  const size=file.readUInt32LE(at),packed=file.readUInt32LE(at+4)
  const raw=zlib.zstdDecompressSync(file.subarray(at+8,at+8+packed))
  out.push({count:size&0x7fffffff,real:size>=2**31,data:new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))})
  at+=8+packed
 }
 return out
}
