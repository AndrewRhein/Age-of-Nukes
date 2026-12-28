// Project the kit's x,z,height vertices onto the ground at bake time.
// Two channels share the same plate: hull, and independently aimed gun.
// World +X points down-right on screen. Same sun as sun.gdshaderinc.
import {deflateSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const dx=-1/1.55,dz=.42/1.55
const save=(name,side,turns,span,pivot,buf)=>{
 const path='data/sun-'+name+'.bin'
 writeFileSync(path,deflateSync(buf,{level:6}))
 return {path,side,turns,span,pivot}
}
// Scanline fill. Supersample thin barrels and roof furniture.
function fill(mask,n,q,indices,channel){
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*2,b=indices[i+1]*2,c=indices[i+2]*2
  const x=q[a],y=q[a+1],u=q[b],v=q[b+1],s=q[c],t=q[c+1]
  let start=Math.max(0,Math.ceil(Math.min(y,v,t)-.5))
  const end=Math.min(n,Math.ceil(Math.max(y,v,t)-.5))
  for(;start<end;start++){
   const h=start+.5
   let l,r
   if((y>h)!==(v>h)){
    l=x+(u-x)*(h-y)/(v-y)
    r=(y>h)!==(t>h)?x+(s-x)*(h-y)/(t-y):u+(s-u)*(h-v)/(t-v)
   }else{
    if((y>h)===(t>h))continue
    l=x+(s-x)*(h-y)/(t-y)
    r=u+(s-u)*(h-v)/(t-v)
   }
   const stop=Math.min(n,Math.ceil(Math.max(l,r)-.5))
   for(let k=Math.max(0,Math.ceil(Math.min(l,r)-.5));k<stop;k++)mask[2*(start*n+k)+channel]=255
  }
 }
}
function put(dst,mask,side,cols,slot){
 const n=side*2
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const i=4*(y*n+x),at=2*((Math.floor(slot/cols)*side+y)*cols*side+slot%cols*side+x)
  for(let c=0;c<2;c++)dst[at+c]=Math.round((mask[i+c]+mask[i+2+c]+mask[i+2*n+c]+mask[i+2*n+2+c])*.25)
 }
}
export function machine(name,batches,parts={},turns=32){
 const side=turns===32?64:128,n=side*2,cols=turns===32?8:turns
 const layers=[],pivot=parts.turret||[0,0,0]
 let radius=0
 for(const [k,b] of Object.entries(batches)){
  if(k==='missile')continue
  const joint=k==='turret'||k==='barrel',p=parts[k]||[0,0,0]
  const v=b.vertices,q=new Float32Array(v.length/3*2)
  for(let i=0;i<v.length;i+=3){
   const x=v[i]+p[0],z=v[i+1]+p[2],h=Math.max(0,v[i+2]+p[1])
   const r=joint?Math.hypot(x-pivot[0],z-pivot[2])+Math.hypot(pivot[0],pivot[2]):Math.hypot(x,z)
   radius=Math.max(radius,r+Math.hypot(dx,dz)*h)
  }
  layers.push({v,q,p,joint,indices:b.indices})
 }
 if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid shadow '+name)
 const span=radius*2.12,data=Buffer.alloc(side*side*turns*2)
 for(let j=0;j<turns;j++){
  const theta=j*2*Math.PI/turns,cs=Math.cos(theta),sn=Math.sin(theta)
  const mask=new Uint8Array(n*n*2)
  for(const {v,q,p,joint,indices} of layers){
   for(let i=0,a=0;i<v.length;i+=3){
    const x=v[i]+p[0]-(joint?pivot[0]:0),z=v[i+1]+p[2]-(joint?pivot[2]:0),h=Math.max(0,v[i+2]+p[1])
    q[a++]=n*(.5+(x*cs-z*sn+h*dx)/span)
    q[a++]=n*(.5+(z*cs+x*sn+h*dz)/span)
   }
   fill(mask,n,q,indices,joint?1:0)
  }
  put(data,mask,side,cols,j)
 }
 return save(name,side,turns,span,[pivot[0],pivot[2]],data)
}

// Sprites have no depth mesh. Sweep the opaque pixels from the rear to the
// front of the occupied lot along the camera ray. The top edge follows
// the real chimneys and roofline. Transparent openings contribute nothing.
export function roof(name,image,tile,footprint){
 const side=128,n=side*2,size=image.width/tile.cols
 const ox=tile.slot%tile.cols*size,oy=Math.floor(tile.slot/tile.cols)*size
 const [w,d]=footprint,span=Math.max(tile.span*1.8,Math.max(w,d)*1.5)
 const mask=new Uint8Array(n*n*2),data=Buffer.alloc(side*side*2)
 const step=span/n
 for(let i=0;i<size;i++){
  const r=((i+.5)/size-.5)*tile.span
  const back=Math.max(-w*Math.SQRT1_2-r,-d*Math.SQRT1_2+r)
  const front=Math.min(w*Math.SQRT1_2-r,d*Math.SQRT1_2+r)
  if(back>front)continue
  let roofRow=null
  for(let j=0;j<size;j++){
   if(image.data[((j+oy)*image.width+i+ox)*4+3]<120)continue
   const up=(tile.anchor-(j+.5)/size)*tile.span
   // A pixel could be a low point near the back or a tall one at
   // the front. Using the whole ray turns even a flat lot into a tower.
   // Bound height by the silhouette above the back edge of this slice.
   // At 30 degrees each pixel down allows two more pixels of depth.
   roofRow??=j
   const lo=Math.max(back,-2*up)
   const hi=Math.min(front,Math.max(lo,back+2*(j-roofRow+1)*tile.span/size))
   for(let f=lo;f<=hi;f+=step*.72){
    const h=(up+f*.5)*1.154701
    const x=Math.floor(n*.5+((f+r)*Math.SQRT1_2+dx*h)/step)
    const y=Math.floor(n*.5+((f-r)*Math.SQRT1_2+dz*h)/step)
    if(x>=0&&x<n&&y>=0&&y<n)mask[(y*n+x)*2]=255
   }
  }
 }
 put(data,mask,side,1,0)
 return save(name,side,1,span,[0,0],data)
}
