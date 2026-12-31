// Offline renderer for HUD portraits and people, matching real.gdshaderinc.
// Three times oversampled, one sun with cast shadows, sky occlusion and grime.
const SS=3,EXPOSURE=.92,TEAM=[.16,.41,1]
const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4
const LUT=Float32Array.from({length:256},(_,i)=>srgb(i/255))
const out=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055
const len=Math.hypot(-.36,1,.52),SUN=[-.36/len,1/len,.52/len] // x, up, z; high and from the left
// Value noise from a fixed random table.
const GRID=new Float32Array(65536);for(let i=0,k=48271;i<65536;i++){k=k*48271%2147483647;GRID[i]=k/2147483647}
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
 const p=(j&255)<<8,q=(j+1&255)<<8,l=i&255,r=i+1&255,a=GRID[p|l],b=GRID[p|r],c=GRID[q|l],d=GRID[q|r];return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g}
const fbm=(x,y)=>noise(x,y)*.5+noise(x*2.1+7,y*2.1+7)*.27+noise(x*4.3+3,y*4.3+3)*.15+noise(x*8.7,y*8.7)*.08
const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// The same filmic curve as the model viewer.
const SRGB=Float32Array.from({length:4097},(_,i)=>out(i/4096)),rgb=new Float32Array(3)
const fit=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081),tone=v=>SRGB[Math.max(0,Math.min(4096,v*4096|0))]
function film(r,g,b){
 const k=EXPOSURE/.6;r*=k;g*=k;b*=k
 const x=fit(.59719*r+.35458*g+.04823*b),y=fit(.076*r+.90834*g+.01566*b),z=fit(.0284*r+.13383*g+.83777*b)
 rgb[0]=tone(1.60475*x-.53108*y-.07367*z);rgb[1]=tone(-.10208*x+1.10813*y-.00605*z);rgb[2]=tone(-.00327*x-.07276*y+1.07602*z)
}

function fill(q,indices,w,h,visit){
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,x=q[a],y=q[a+1],dx=q[b]-x,dy=q[b+1]-y,ex=q[c]-x,ey=q[c+1]-y,det=dx*ey-dy*ex
  if(Math.abs(det)<1e-6)continue
  const l=Math.max(0,Math.ceil(Math.min(x,q[b],q[c])-.5)),r=Math.min(w-1,Math.floor(Math.max(x,q[b],q[c])-.5))
  const t=Math.max(0,Math.ceil(Math.min(y,q[b+1],q[c+1])-.5)),u=Math.min(h-1,Math.floor(Math.max(y,q[b+1],q[c+1])-.5))
  const z=q[a+2],dz=q[b+2]-z,ez=q[c+2]-z
  for(let j=t;j<=u;j++)for(let k=l;k<=r;k++){
   const m=((k+.5-x)*ey-(j+.5-y)*ex)/det,f=((j+.5-y)*dx-(k+.5-x)*dy)/det
   if(m<-1e-6||f<-1e-6||m+f>1.000001)continue
   visit(j*w+k,z+m*dz+f*ez,i/3,m,f)
  }
 }
}
function depthMap(q,indices,w){
 const d=new Float32Array(w*w).fill(-Infinity)
 fill(q,indices,w,w,(i,z)=>{if(z>d[i])d[i]=z})
 return d
}
// meters: model units per tile, so brick stains and streaks keep a real size.
export function photo(sheet,slot,n,batches,parts={},angle=0,framing=null,{meters=8,grime=1,gain=1,ink=false}={}){
 const P0=[],I=[],paint=[],uv=[],tex=[],ids=[],cos=Math.cos(angle),sin=Math.sin(angle)
 let r=0,top=0,bottom=0,R=0,H=.01
 for(const [part,m] of Object.entries(batches)){
  const [ox,oy,oz]=parts[part]||[0,0,0],v=m.vertices,base=P0.length/3
  for(let i=0;i<v.length;i+=3){
   const a=v[i]+ox,b=v[i+1]+oz,h=v[i+2]+oy,x=a*cos-b*sin,z=b*cos+a*sin,sy=.353553*(x+z)-.866025*h
   P0.push(x,h,z);r=Math.max(r,Math.abs(.707107*(x-z)));top=Math.min(top,sy);bottom=Math.max(bottom,sy);R=Math.max(R,Math.abs(x),Math.abs(z));H=Math.max(H,h)
  }
  for(const i of m.indices)I.push(base+i)
  for(let i=0;i<m.paint.length;i++){paint.push(m.paint[i]);tex.push(m.tex?.[i]||null);ids.push(m.ids?.[i]??0)}
  if(m.uv)for(const x of m.uv)uv.push(x);else for(let i=0;i<v.length/3*2;i++)uv.push(0)
 }
 const P=Float64Array.from(P0)
 const span=framing?.span??Math.max(2*r,bottom-top)*1.065,anchor=framing?.anchor??.5-(top+bottom)/(2*span)
 const w=n*SS,s=w/span,count=P.length/3,q=new Float32Array(P.length)
 for(let i=0;i<count;i++){const x=P[3*i],h=P[3*i+1],z=P[3*i+2]
  q[3*i]=.707107*(x-z)*s+w/2;q[3*i+1]=(.353553*(x+z)-.866025*h)*s+anchor*w;q[3*i+2]=.612372*(x+z)+.5*h}
 // sun view
 const S=n<128?256:1024,ux=[SUN[2],0,-SUN[0]],ul=Math.hypot(...ux);for(let i=0;i<3;i++)ux[i]/=ul
 const uy=[ux[1]*SUN[2]-ux[2]*SUN[1],ux[2]*SUN[0]-ux[0]*SUN[2],ux[0]*SUN[1]-ux[1]*SUN[0]],reach=Math.hypot(R*1.4143,H)*1.02,k=S/(2*reach)
 const project=(x,y,z)=>[(x*ux[0]+y*ux[1]+z*ux[2])*k+S/2,(x*uy[0]+y*uy[1]+z*uy[2])*k+S/2,x*SUN[0]+y*SUN[1]+z*SUN[2]]
 const qs=new Float32Array(count*3),T=n<128?128:512,qt=new Float32Array(P.length),kt=T/(2.06*R)
 for(let i=0;i<count;i++){const x=P[3*i],y=P[3*i+1],z=P[3*i+2],a=project(x,y,z);qs[3*i]=a[0];qs[3*i+1]=a[1];qs[3*i+2]=a[2];qt[3*i]=x*kt+T/2;qt[3*i+1]=z*kt+T/2;qt[3*i+2]=y}
 const sun=depthMap(qs,I,S),high=depthMap(qt,I,T)
 const depth=new Float32Array(w*w).fill(-Infinity),tri=new Int32Array(w*w).fill(-1),bm=new Float32Array(w*w),bf=new Float32Array(w*w)
 fill(q,I,w,w,(i,z,t,m,f)=>{if(z>depth[i]){depth[i]=z;tri[i]=t;bm[i]=m;bf[i]=f}})
 const col=new Float32Array(w*w*3),kind=new Uint8Array(w*w),size=2*R*meters,sc=34/Math.max(8,Math.min(60,size)),bias=reach*.006
 const SX=[],SY=[],SR=[];for(let o=0;o<14;o++){SX.push(Math.cos(o*2.4));SY.push(Math.sin(o*2.4));SR.push(Math.sqrt((o+.6)/14))}
 // Drawn figures: two tones of paint with violet shade, and ink where one piece ends.
 const flat=(i,t,nx,ny,nz,x,y,z,cr,cg,cb,team)=>{
  const ndl=nx*SUN[0]+ny*SUN[1]+nz*SUN[2];let lit=0
  if(ndl>.12){const e=bias*1.6,a=project(x+nx*e,y+ny*e,z+nz*e),kx=Math.floor(a[0]),ky=Math.floor(a[1]);if(kx<0||ky<0||kx>=S||ky>=S||sun[ky*S+kx]<=a[2]+bias)lit=1}
  const top=lit&&ndl>.86?1.07:1
  if(team){kind[i]=2;col[3*i]=lit?.92*Math.min(1.08,top):.60;return}
  kind[i]=1;const c=[cr,cg,cb].map(out),v=lit?[1.03*top,1.02*top,top]:[.64,.59,.72]
  for(let j=0;j<3;j++)col[3*i+j]=Math.min(1,c[j]*v[j])
 }
 for(let i=0;i<w*w;i++){
  const t=tri[i];if(t<0)continue
  const a=I[3*t],b=I[3*t+1],c=I[3*t+2],m=bm[i],f=bf[i],e=1-m-f
  const x0=P[3*a],y0=P[3*a+1],z0=P[3*a+2],x1=P[3*b]-x0,y1=P[3*b+1]-y0,z1=P[3*b+2]-z0,x2=P[3*c]-x0,y2=P[3*c+1]-y0,z2=P[3*c+2]-z0
  const x=x0+x1*m+x2*f,y=y0+y1*m+y2*f,z=z0+z1*m+z2*f
  let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const nl=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=nl;ny/=nl;nz/=nl
  if(nx*.612372+ny*.5+nz*.612372<0){nx=-nx;ny=-ny;nz=-nz}
  const team=paint[t]<0;let cr,cg,cb
  const map=tex[t]
  if(team){cr=cg=cb=.42}
  else{
   const p=map?map.tint:paint[t];cr=LUT[p>>16&255];cg=LUT[p>>8&255];cb=LUT[p&255]
   if(map){
    let u=(uv[2*a]*e+uv[2*b]*m+uv[2*c]*f)*map.rx+map.ox,v=(uv[2*a+1]*e+uv[2*b+1]*m+uv[2*c+1]*f)*map.ry+map.oy
    u-=Math.floor(u);v-=Math.floor(v)
    const g=4*(Math.min(map.h-1,Math.floor((1-v)*map.h))*map.w+Math.min(map.w-1,Math.floor(u*map.w)))
    if(map.cut&&map.data[g+3]<110){const k0=LUT[128];cr*=k0;cg*=k0;cb*=k0}
    else{cr*=LUT[map.data[g]];cg*=LUT[map.data[g+1]];cb*=LUT[map.data[g+2]]}
   }
  }
  if(ink){flat(i,t,nx,ny,nz,x,y,z,cr,cg,cb,team);continue}
  // grime, streaks and dust in real units
  const X=x*meters*sc,Y=y*meters*sc,Z=z*meters*sc,wall=1-step(.35,.75,Math.abs(ny)),up=Math.max(0,ny)
  const big=fbm(X*.35+Y*.2,Z*.35+Y*.2),fine=fbm(X*2.3+Y*2,Z*2.3),al=Math.abs(nx)>Math.abs(nz)*1.07+.02?Z:X
  let dirt=1+grime*(-.30+.42*big+.3*(fine-.4))
  if(wall>0)dirt*=1-grime*wall*.2*step(.24,.7,noise(al*5.5,Y*.45)*noise(al*1.3+9,Y*.25+4))
  cr*=dirt;cg*=dirt;cb*=dirt
  const du=grime*wall*.4*step(.1*size,0,y*meters)*(.25+.75*fine)
  if(!team){cr+=(.17-cr)*du;cg+=(.135-cg)*du;cb+=(.085-cb)*du}
  // sky occlusion
  const jt=GRID[i*40503&65535]*6.283,ca=Math.cos(jt),sa=Math.sin(jt),px=x+nx*.012*2*R*wall*.6,pz=z+nz*.012*2*R*wall*.6
  let ao=0
  for(let o=0;o<14;o++){const gx=SX[o],gy=SY[o],g=SR[o],rr=2*R*.03*g,tx=Math.floor((px+rr*(gx*ca-gy*sa))*kt+T/2),tz=Math.floor((pz+rr*(gx*sa+gy*ca))*kt+T/2)
   const hh=tx<0||tz<0||tx>=T||tz>=T?-1:high[tz*T+tx];ao+=Math.max(0,Math.min(1,(hh-y-2*R*.004)/rr*.7))}
  ao=1-.72*(ao/14)**.75
  // sunlight with a soft edge
  const ndl=Math.max(0,nx*SUN[0]+ny*SUN[1]+nz*SUN[2]);let lit=0
  if(ndl>0){const x9=x+nx*bias*.7,y9=y+ny*bias*.7,z9=z+nz*bias*.7
   const sx=(x9*ux[0]+y9*ux[1]+z9*ux[2])*k+S/2,sy=(x9*uy[0]+y9*uy[1]+z9*uy[2])*k+S/2,sd=x9*SUN[0]+y9*SUN[1]+z9*SUN[2]
   for(let o=0;o<4;o++){const kx=Math.floor(sx+(o&1?.7:-.7)*(o&2?-.43:1)),ky=Math.floor(sy+(o&1?.3:-.3)*(o&2?-2.3:1));if(kx<0||ky<0||kx>=S||ky>=S||sun[ky*S+kx]<=sd+bias*.5)lit+=.25}}
  const sky=.5+.5*ny,key=2.75*ndl*lit,back=.42*Math.max(0,.55*nx+.45*ny+.3*nz),soft=ao*(1-.3*(1-ao))
  film(cr*(key+(.30+.40*sky)*1.25*soft+back)*gain,cg*(key*.88+(.29+.45*sky)*1.25*soft+back)*gain,cb*(key*.72+(.25+.58*sky)*1.25*soft+back)*gain)
  if(team){kind[i]=2;col[3*i]=Math.max(.2,Math.min(.92,(rgb[0]+rgb[1]+rgb[2])/3*1.12))}
  else{kind[i]=1;col[3*i]=rgb[0];col[3*i+1]=rgb[1];col[3*i+2]=rgb[2]}
 }
 if(ink){
  // Lines: heavy around the figure, thinner between its pieces.
  const line=new Uint8Array(w*w),mark=new Uint8Array(w*w),fat=Math.max(1,w/240),gap=2*R*.07
  for(let y=1;y<w-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,t=tri[i]
   for(const j of [i+1,i+w]){
    const u=tri[j];if(t===u)continue
    let k=0
    if(t<0||u<0)k=2;else if(ids[t]!==ids[u])k=Math.abs(depth[i]-depth[j])>gap?2:1
    else if(Math.abs(depth[i]-depth[j])>gap)k=1
    if(k){line[i]=Math.max(line[i],k);line[j]=Math.max(line[j],k)}
   }
  }
  const a=typeof ink==='object'?ink:{},heavy=(a.outside??1.35)*fat,thin=(a.inside??.5)*fat,m=Math.ceil(heavy)
  // Lines inside the figure only darken the paint, or small people turn black.
  for(const pass of [1,2])for(let y=m;y<w-m;y++)for(let x=m;x<w-m;x++){
   if(line[y*w+x]!==pass)continue
   const r=pass===2?heavy:thin
   for(let v=-m;v<=m;v++)for(let u=-m;u<=m;u++)if(u*u+v*v<=r*r){
    const p=(y+v)*w+x+u
    if(pass===2){kind[p]=1;col[3*p]=.11;col[3*p+1]=.075;col[3*p+2]=.085;mark[p]=2}
    else if(kind[p]&&!mark[p]){mark[p]=1;for(let j=0;j<3;j++)col[3*p+j]*=.42}
   }
  }
 }
 const cols=sheet.width/n,start=(Math.floor(slot/cols)*sheet.width+slot%cols)*n,rgba=sheet.data
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let a=0,b=0,cr=0,cg=0,cb=0,lum=0
  for(let y=0;y<SS;y++)for(let x=0;x<SS;x++){const p=(j*SS+y)*w+i*SS+x
   if(kind[p]===2){b++;lum+=col[3*p]}else if(kind[p]){a++;cr+=col[3*p];cg+=col[3*p+1];cb+=col[3*p+2]}}
  if(!(a+b))continue
  const p=4*(start+j*sheet.width+i)
  // The sprite shader recolours saturated blue, so a pixel is either team paint or not.
  if(b>=(a+b)*.42){lum/=b;rgba[p]=255*lum*TEAM[0];rgba[p+1]=255*lum*TEAM[1];rgba[p+2]=255*lum}
  else{cr/=a;cg/=a;cb/=a;rgba[p]=255*cr;rgba[p+1]=255*cg;rgba[p+2]=255*Math.min(cb,Math.max(1.28*cr,1.12*cg))}
  rgba[p+3]=Math.round(255*(a+b)/(SS*SS))
 }
 return {span,anchor}
}
