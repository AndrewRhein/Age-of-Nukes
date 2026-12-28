// Lighter versions of every baked mesh, for speed without a visible change.
//
// The camera always looks down at 30 degrees, so most triangles of a detailed
// model can never be seen: undersides, insides, faces buried in other pieces.
// At normal zoom most of the rest are smaller than a pixel. For three pixel
// sizes this renders the mesh from all around, keeps the triangles that show,
// and then compares the light version with the full one, pixel by pixel, putting
// back whatever made a difference. The game draws the version that fits the
// zoom (Godot's own LOD choice, one pixel of error) and keeps the full mesh for
// close-ups and for wrecks that tumble.
//
// The file written here: per mesh a header of five numbers (vertices, with the
// top bit for realistic models, how many of them the far, middle and near
// versions use, and the packed length) and the packed vertex arrays. Triangles
// are sorted by the farthest version that needs them, so each version is the
// start of the same list. What no direction ever shows is left out.
import zlib from 'node:zlib'
import fs from 'node:fs'
import {readMeshes} from './mesher.mjs'
import {remember} from './bake_cache.mjs'
// Pixels per tile of the far, middle and near versions. Zoom 1 draws 28.3.
export const DETAIL=[30,48,104]
const SUN=[-.2140,.8559,.4708],EL=Math.PI/6,VIEWS=20
// Repeatable tilts: hulls pitch and roll, guns rise and aircraft bank.
const noise=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function view(i,every){
 const yaw=(i+.37)*2*Math.PI/VIEWS,a=i%3===1
 const roll=a?(noise(i)-.5)*.9:(noise(i)-.5)*.1,pitch=a?noise(i+50)*.8-.3:(noise(i+50)-.5)*.1
 if(every){
  // Rounds fly nose up and nose down: look from anywhere.
  const y=1-2*(i%VIEWS+.5)/VIEWS,el=Math.asin(y)
  return turn(i*2.39996,0,0,el)
 }
 return turn(yaw,roll,pitch,EL)
}
// Rows: right, down the screen, toward the camera, and the sun, in model axes.
function turn(yaw,roll,pitch,el){
 const mul=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2])
 const c=Math.cos,s=Math.sin
 const Ry=[[c(yaw),0,s(yaw)],[0,1,0],[-s(yaw),0,c(yaw)]],Rx=[[1,0,0],[0,c(roll),-s(roll)],[0,s(roll),c(roll)]],Rz=[[c(pitch),-s(pitch),0],[s(pitch),c(pitch),0],[0,0,1]]
 const back=v=>{const T=m=>m[0].map((_,j)=>m.map(r=>r[j]));return mul(T(Rz),mul(T(Rx),mul(T(Ry),v)))}
 return [back([1,0,0]),back([0,-c(el),s(el)]),back([0,s(el),c(el)]),back(SUN)]
}
class Canvas{
 constructor(){this.z=new Float32Array(1);this.id=new Int32Array(1)}
 size(n){if(this.z.length<n){this.z=new Float32Array(n);this.id=new Int32Array(n)}this.z.fill(-1e9,0,n);this.id.fill(-1,0,n);this.n=n}
}
function draw(canvas,P,W,H,list,count){
 const {z:zb,id}=canvas;canvas.size(W*H)
 for(let q=0;q<count;q++){
  const t=list?list[q]:q,i=t*9,ax=P[i],ay=P[i+1],dx=P[i+3]-ax,dy=P[i+4]-ay,ex=P[i+6]-ax,ey=P[i+7]-ay,det=dx*ey-dy*ex
  if(det<1e-9&&det>-1e-9)continue
  const lx=Math.ceil(ax+Math.min(0,dx,ex)-.5),hx=Math.floor(ax+Math.max(0,dx,ex)-.5)
  if(lx>hx)continue
  const ly=Math.ceil(ay+Math.min(0,dy,ey)-.5),hy=Math.floor(ay+Math.max(0,dy,ey)-.5)
  const az=P[i+2],bz=(P[i+5]-az)/det,cz=(P[i+8]-az)/det
  for(let v=ly;v<=hy;v++)for(let u=lx;u<=hx;u++){
   const px=u+.5-ax,py=v+.5-ay,m=px*ey-py*ex,w=py*dx-px*dy
   if(det>0?m<0||w<0||m+w>det:m>0||w>0||m+w<det)continue
   const z=az+m*bz+w*cz,at=v*W+u
   if(z>zb[at]){zb[at]=z;id[at]=t}
  }
 }
}
// Tier per triangle: 0 far, 1 middle, 2 near, 3 only in the full mesh, 4 never seen.
export function tiers(data,count,every=false){
 const n=count/3,tier=new Uint8Array(n).fill(4)
 const colors=count*6
 let reach=0
 for(let i=0;i<count*3;i++)reach=Math.max(reach,Math.abs(data[i]))
 const full=new Canvas(),part=new Canvas()
 const P=new Float32Array(n*9)
 for(let level=3;level>=0;level--){
  // The versions follow the drawn size; a round is drawn at any scale, so
  // measure it against its own length.
  const ppt=every?[14,28,80,120][level]/reach*.5:[...DETAIL,190][level],need=[14,12,3,1][level],around=every||level===3
  const keep=new Uint8Array(n),sum=new Uint32Array(n),shots=[]
  for(let i=0;i<(level===3?VIEWS*2:VIEWS);i++){
   const [r,d,o,sun]=view(i,around)
   let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
   for(let j=0,k=0;j<n*9;j+=3,k++){
    const x=data[j],y=data[j+1],z=data[j+2]
    const X=(r[0]*x+r[1]*y+r[2]*z)*ppt,Y=(d[0]*x+d[1]*y+d[2]*z)*ppt
    P[j]=X;P[j+1]=Y;P[j+2]=(o[0]*x+o[1]*y+o[2]*z)*ppt
    if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y
   }
   const W=Math.ceil(x1-x0)+2,H=Math.ceil(y1-y0)+2
   for(let j=0;j<n*9;j+=3){P[j]+=1-x0;P[j+1]+=1-y0}
   draw(full,P,W,H,null,n)
   for(let a=0;a<W*H;a++)if(full.id[a]>=0)sum[full.id[a]]++
   if(level<2)shots.push({weight:!around&&i%3===1?.35:1,P:P.slice(),W,H,sun,id:full.id.slice(0,W*H),z:full.z.slice(0,W*H)})
  }
  for(let t=0;t<n;t++)if(sum[t]>=need)keep[t]=1
  // Put back what the eye would miss: holes, and paint of another shade.
  const shade=(t,sun)=>{const i=count*3+t*9;return .45+.55*Math.max(0,data[i]*sun[0]+data[i+1]*sun[1]+data[i+2]*sun[2])}
  for(let round=0;level<2&&round<4;round++){
   const list=[];for(let t=0;t<n;t++)if(keep[t])list.push(t)
   const harm=new Float32Array(n);let bad=0,all=0
   for(const s of shots){
    draw(part,s.P,s.W,s.H,list,list.length)
    for(let a=0;a<s.W*s.H;a++){
     const t=s.id[a];if(t<0)continue
     all++
     const v=part.id[a];if(v===t)continue
     // Steep tilts are rare and brief, so they count less. Seeing the ground through the hull is worse than a wrong shade.
     let e=v<0?1.8:1
     if(v>=0&&s.z[a]-part.z[a]<5){
      const f=shade(t,s.sun),g=shade(v,s.sun),p=colors+t*12,q=colors+v*12
      e=(data[p+3]===data[q+3]?0:.4)+Math.abs(data[p]*f-data[q]*g)*.3+Math.abs(data[p+1]*f-data[q+1]*g)*.6+Math.abs(data[p+2]*f-data[q+2]*g)*.1
      e*=2.2
     }
     if(e>.1){e=Math.min(v<0?1.8:1,e)*s.weight;harm[t]+=e;bad+=e}
    }
   }
   if(bad<all*.03)break
   const line=[4,3,2.2,1.6][round]*(level?1:1.3)
   for(let t=0;t<n;t++)if(harm[t]>=line)keep[t]=1
  }
  for(let t=0;t<n;t++)if(keep[t])tier[t]=level
 }
 return tier
}
export function pack(meshes,rounds={}){
 const flying=new Map(Object.entries(rounds).map(([key,r])=>[r.mesh,key]))
 const out=[],total=[0,0,0,0,0]
 meshes.forEach((m,number)=>{
  const {data,count,real}=m,n=count/3
  const every=flying.has(number)
  const tier=n>=150?remember('thin',['tools/slim.mjs'],[count+' '+every,data],()=>tiers(data,count,every)):new Uint8Array(n)
  const order=[],ends=[]
  for(let level=0;level<4;level++){
   for(let t=0;t<n;t++)if(tier[t]===level)order.push(t)
   ends.push(order.length*3)
  }
  // These rounds have no tracer or motor flame to carry their silhouette.
  // At the smallest tier a bomb can be just four disconnected triangles.
  // Reuse the near index prefix at range without adding any vertices.
  if(['bomb','shell','mortar'].includes(flying.get(number)))ends[0]=ends[1]=ends[2]
  for(let level=0;level<4;level++)total[level]+=ends[level]/3
  total[4]+=n
  const arrays=new Float32Array(order.length*3*(real?14:12));let at=0,from=0
  for(const step of [3,3,4,2,...real?[2]:[]]){
   const w=step*3
   for(const t of order){arrays.set(data.subarray(from+t*w,from+t*w+w),at);at+=w}
   from+=count*step
  }
  const packed=zlib.zstdCompressSync(Buffer.from(arrays.buffer),{params:{[zlib.constants.ZSTD_c_compressionLevel]:9}})
  out.push(Buffer.from(new Uint32Array([(ends[3]|(real?1<<31:0))>>>0,ends[0],ends[1],ends[2],packed.length]).buffer),packed)
 })
 console.log('Lighter meshes: '+total[4]+' triangles, ever seen '+total[3]+', near '+total[2]+', middle '+total[1]+', far '+total[0])
 return Buffer.concat(out)
}
// Entries of a finished file: vertex count, those of each version, raw arrays.
export function readSlim(file){
 const out=[]
 for(let at=0;at<file.length;){
  const h=[0,4,8,12,16].map(k=>file.readUInt32LE(at+k))
  const raw=zlib.zstdDecompressSync(file.subarray(at+20,at+20+h[4]))
  out.push({count:h[0]&0x7fffffff,real:h[0]>=2**31,ends:[h[1],h[2],h[3]],data:new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))})
  at+=20+h[4]
 }
 return out
}
if(process.argv[1]?.endsWith('slim.mjs'))for(const f of process.argv.slice(2)){
 const {rounds={}}=JSON.parse(fs.readFileSync(f.replace('meshes','atlas').replace('.bin','.json')))
 fs.writeFileSync(f+'.new',pack(readMeshes(fs.readFileSync(f)),rounds))
}
