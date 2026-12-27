// Flat-shaded sprites with a depth buffer: the older drawing style, still used for
// some portraits and soldiers. photo.mjs draws the realistic ones.
export function raster(sheet,slot,n,batches,parts={},angle=0,framing=null,brightness=1,cut=Infinity,site=false){
 const fixed=site?new Uint8Array(n*n):null
 const depth=new Float32Array(n*n).fill(-Infinity),rgba=sheet.data
 const cols=sheet.width/n,start=(Math.floor(slot/cols)*sheet.width+slot%cols)*n
 let top=0,bottom=0,r=0
 const cos=Math.cos(angle),sin=Math.sin(angle)
 const projected=[]
 for(const [part,m] of Object.entries(batches)){
  const [ox,oy,oz]=parts[part]||[0,0,0],v=m.vertices,q=new Float32Array(v.length)
  for(let i=0;i<v.length;i+=3){
   const a=v[i]+ox,b=v[i+1]+oz,h=v[i+2]+oy,x=a*cos-b*sin,z=b*cos+a*sin
   q[i]=.707107*(x-z);q[i+1]=.353553*(x+z)-.866025*h;q[i+2]=.612372*(x+z)+.5*h
   r=Math.max(r,Math.abs(q[i]));top=Math.min(top,q[i+1]);bottom=Math.max(bottom,q[i+1])
  }
  projected.push([m,q,oy,part==="scaffold"?Infinity:cut,part==="body"||part==="pad"])
 }
 const span=framing?.span??Math.max(2*r,bottom-top)*1.065
 const anchor=framing?.anchor??.5-(top+bottom)/(2*span)
 const s=n/span
 for(const [{indices,paint,vertices},q,oy,ceiling,stable] of projected){
  for(let i=0;i<q.length;i+=3){q[i]=q[i]*s+n/2;q[i+1]=q[i+1]*s+anchor*n;q[i+2]*=s}
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
   const x=q[a],y=q[a+1],z=q[a+2],dx=q[b]-x,dy=q[b+1]-y,dz=q[b+2]-z
   const ex=q[c]-x,ey=q[c+1]-y,ez=q[c+2]-z,det=dx*ey-dy*ex
   if(Math.abs(det)<.0001)continue
   const l=Math.max(0,Math.floor(Math.min(x,q[b],q[c]))),u=Math.min(n-1,Math.ceil(Math.max(x,q[b],q[c])))
   const t=Math.max(0,Math.floor(Math.min(y,q[b+1],q[c+1]))),v=Math.min(n-1,Math.ceil(Math.max(y,q[b+1],q[c+1])))
   const nx=(dy*ez-dz*ey)/det,ny=(dz*ex-dx*ez)/det
   const light=Math.max(0,(.27*nx-.87*ny+.4)/Math.sqrt(1+nx*nx+ny*ny))
   const col=paint[i/3],rgb=col<0?0x2869ff:col
   // Team marks keep one brightness, or strong light would wash them to cyan.
   const shade=(.62+.57*light)*(col<0?Math.min(brightness,1.33):brightness)
   const red=Math.min(255,(rgb>>16&255)*shade),green=Math.min(255,(rgb>>8&255)*shade)
   const blue=Math.min(255,(rgb&255)*shade,col<0?255:Math.max(1.28*red,1.12*green))
   for(let j=t;j<=v;j++)for(let k=l;k<=u;k++){
    const m=((k+.5-x)*ey-(j+.5-y)*ex)/det,f=((j+.5-y)*dx-(k+.5-x)*dy)/det
    if(m<0||f<0||m+f>1)continue
    // Slice at world height, even on a wall made of just two tall triangles.
    if(ceiling!==Infinity&&oy+(1-m-f)*vertices[a+2]+m*vertices[b+2]+f*vertices[c+2]>ceiling)continue
    const d=z+m*dz+f*ez,at=j*n+k
    if(depth[at]>d)continue
    depth[at]=d
    if(fixed)fixed[at]=stable
    const p=4*(start+j*sheet.width+k)
    rgba[p]=red;rgba[p+1]=green;rgba[p+2]=blue;rgba[p+3]=255
   }
  }
 }
 // A short ambient shadow at intersections and recessed edges.
 for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){
  const i=y*n+x,d=depth[i]
  if(!Number.isFinite(d))continue
  let ao=1
  for(const offset of [-2,2,-2*n,2*n,-n-1,n-1,-n+1,n+1])if(depth[i+offset]>d+2.5)ao-=.055
  const p=4*(start+y*sheet.width+x)
  for(let j=0;j<3;j++)rgba[p+j]*=ao
 }
 const frame={span,anchor}
 if(site)frame.fire=fireSeats(depth,fixed,n,s,anchor)
 return frame
}

// Invert the camera projection at visible pixels on permanent geometry.
// Favor broad elevated patches over antenna tips, paving or thin silhouettes.
// Keep two separated seats so critical damage can spread without moving the first.
function fireSeats(depth,fixed,n,s,anchor){
 const candidates=[]
 for(let y=4;y<n-4;y+=2)for(let x=4;x<n-4;x+=2){
  const at=y*n+x
  if(!fixed[at])continue
  const d=depth[at]
  const h=(.5*d-.866025*(y+.5-anchor*n))/s
  if(h<=.01)continue
  let support=0
  for(const dy of [-4,0,4])for(const dx of [-4,0,4]){
   const j=at+dy*n+dx
   if(fixed[j]&&Math.abs(depth[j]-d)<12)support++
  }
  if(support<5)continue
  candidates.push({x,y,h,score:Math.sqrt(h*s)*support})
 }
 if(!candidates.length)throw Error('No visible damage surface')
 const first=candidates.reduce((a,b)=>a.score>=b.score?a:b)
 let second=null,best=0
 for(const p of candidates){
  const distance=Math.hypot(p.x-first.x,p.y-first.y)
  const score=p.score*Math.min(1,distance/(n*.36))
  if(score>best){second=p;best=score}
 }
 if(!second)throw Error('No second damage surface')
 return [first,second].map(({x,y,h})=>{
  const right=(x+.5-n/2)/s,forward=2*((y+.5-anchor*n)/s+.866025*h)
  return [right+forward,h*Math.SQRT2,forward-right].map(v=>+(v*Math.SQRT1_2).toFixed(5))
 })
}
