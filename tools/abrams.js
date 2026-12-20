// Real-time M1A2 mesh. Local axes: +X bow, Y across the deck, Z up.
// No perspective divide: the battlefield is a 2:1 diamond grid.
const pi=Math.PI, tau=2*pi, up=Math.sqrt(.75), scale=7.6
const bore=2.065, tip=6.07
const kick=ms=>.32*Math.max(0,Math.min(ms/55,(300-ms)/245))
export function muzzle3D(yaw,ms=Infinity,s=scale){
 const r=(tip-kick(ms))*s,a=yaw+pi/4
 return [Math.cos(a)*r,Math.sin(a)*r*.5-up*bore*s]
}
const sand=0xc59f73, light=0xe5c596, pale=0xf7deb1, tan=0xad865e, shade=0x795e43,
 steel=0x4e5150, iron=0x333737, dark=0x20201d, rubber=0x211f1d, glass=0x20516a,
 team=-1, white=0xeee9cd, olive=0x736f4a
const sides=[-1,1]
export function mesh(assemble){
 const vertices=[],indices=[],paint=[]
 function ring(points){
   const id=vertices.length/3
   for(const p of points)vertices.push(...p)
   return id
 }
 function cap(id,n,col){
   for(let k=2;k<n;k++){indices.push(id,id+k-1,id+k);paint.push(col)}
 }
 function loft(rings,col,top=col){
   const n=rings[0].length
   let a=ring(rings[0]);cap(a,n,col)
   for(let j=1;j<rings.length;j++){
     const b=ring(rings[j])
     for(let i=0;i<n;i++){
       const k=(i+1)%n
       indices.push(a+i,a+k,b+i,b+i,a+k,b+k)
       paint.push(col,col)
     }
     a=b
   }
   cap(a,n,top)
 }
 function box(x,y,z,l,w,h,c,cut=0){
   const a=l/2,b=w/2,m=Math.min(cut,a*.9,b*.9)
   const pts=m?[[a-m,b],[-a+m,b],[-a,b-m],[-a,-b+m],[-a+m,-b],[a-m,-b],[a,-b+m],[a,b-m]]:[[a,b],[-a,b],[-a,-b],[a,-b]]
   loft(sides.map(d=>pts.map(([u,v])=>[x+u,y+v,z+d*h/2])),c)
 }
 // Sections at each longitudinal station, with variable top and bottom widths.
 function body(stations,c,t=c){
   loft(stations.map(([x,b,h,w,v=w])=>[[x,-w,b],[x,w,b],[x,v,h],[x,-v,h]]),c,t)
 }
 function tube(p,q,r,c,n=8,end=c,r2=r){
   let x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=Math.hypot(x,y,z)
   x/=d;y/=d;z/=d
   const l=Math.hypot(x,y),a=l?y/l:1,b=l?-x/l:0
   loft([p,q].map(([X,Y,Z],j)=>Array.from({length:n},(_,k)=>{
     let u=Math.cos(tau*k/n)*(j?r2:r),v=Math.sin(tau*k/n)*(j?r2:r)
     return [X+a*u-b*z*v,Y+b*u+a*z*v,Z+(b*x-a*y)*v]
   })),c,end)
 }
 function drum(x,y,z,r,h,c,n=12,top=c){tube([x,y,z],[x,y,z+h],r,c,n,top)}
 assemble({box,loft,body,tube,drum})
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),paint:new Int32Array(paint)}
}

const chassis=mesh(({box,body,tube,drum})=>{
 body([[-3.79,.61,1.45,1.25,1.63],[-3.43,.35,1.49,1.24,1.69],[2.44,.35,1.49,1.24,1.68],[3.22,.4,1.26,1.2,1.62],[3.85,.97,1.08,1.36,1.59]],tan)
 body([[-3.76,1.39,1.56,1.65],[-1.4,1.4,1.56,1.64],[-1.16,1.4,1.49,1.6]],sand)
 body([[1.4,1.3,1.51,1.59],[2.38,1.22,1.51,1.58],[3.87,1.035,1.115,1.56]],sand)
 // Engine cooling grilles fore and aft
 for(const d of sides){
   box(-3.13,d*.77,1.565,1.09,1.39,.04,dark)
   box(-3.805,d*.68,1.04,.085,1.27,.7,iron)
   for(let i=0;i<10;i++){
     box(-3.61+i*.106,d*.77,1.601,.054,1.34,.047,shade)
     box(-3.863,d*.68,.75+i*.064,.045,1.22,.03,shade)
   }
   box(-2.09,d*.82,1.585,.75,1.36,.058,tan)
   for(let j=0;j<7;j++)box(-2.08,d*(.28+.18*j),1.629,.66,.06,.045,shade)
   // Track carcass, return run and road wheel assemblies
   box(-.12,d*1.49,.77,6.55,.45,.58,rubber)
   for(let j=-4;j<=4;j++){
     const x=j*.838-.07, z=Math.abs(j)===4?.735:.475, r=Math.abs(j)===4?.35:.414
     const wheel=(y,u,a,c,b=c,n=12)=>tube([x,d*y,z],[x,d*u,z],a,c,n,b)
     wheel(1.21,1.814,r,rubber,dark,16)
     wheel(1.815,1.848,r*.79,tan,sand)
     wheel(1.85,1.865,r*.62,shade,shade)
     wheel(1.868,1.89,r*.46,tan,sand,10)
     wheel(1.892,1.924,r*.23,shade,light,8)
   }
   // Segmented applique skirts and fenders
   box(-.02,d*1.86,1.092,7.33,.1,.8,dark)
   for(let j=0;j<7;j++){
     const x=-3.12+j*1.04
     box(x,d*1.93,1.12,1.012,.153,.724,j<2?tan:sand,.033)
     box(x,d*1.92,1.445,1.015,.23,.094,light)
     box(x,d*2.01,.82,.991,.03,.038,shade)
     for(let u of sides){
       box(x+u*.34,d*2.016,1.416,.135,.048,.113,tan)
       box(x+u*.34,d*2.045,1.432,.098,.024,.033,pale)
       box(x+u*.36,d*2.016,.935,.05,.025,.05,shade)
     }
     if(j>0&&j<6)box(x,d*2.016,1.145,1.008,.024,.244,team)
   }
   for(let u of sides)tube([.26,d*2.035,1.11],[-.185,d*2.035,1.12+u*.223],.051,white,5)
   box(3.6,d*1.68,1.207,.49,.649,.117,tan)
   // Door seams and armored light guards follow the slope of the bow.
   tube([2.428,d*1.18,1.508],[3.826,d*1.18,1.139],.016,shade,5)
   tube([2.45,d*.62,1.502],[3.836,d*.62,1.133],.012,tan,5)
   for(let j=0;j<3;j++)tube([2.52+j*.49,d*.685,1.489-j*.13],[2.52+j*.49,d*1.128,1.489-j*.13],.028,light,6)
   for(let j=0;j<2;j++)tube([3.46,d*(.85+j*.18),1.22],[3.69,d*(.85+j*.18),1.295],.041,shade,6)
   tube([3.69,d*.85,1.295],[3.69,d*1.03,1.295],.045,tan,6)
   box(3.24,d*1.61,1.33,.24,.479,.212,shade)
   for(let j=0;j<2;j++){
     const y=d*(1.5+j*.217)
     tube([3.36,y,1.34],[3.42,y,1.34],.094,iron,8,j?0xffad45:pale)
   }
   box(3.24,d*1.61,1.477,.36,.55,.05,light)
   box(-3.76,d*1.65,.89,.126,.67,.728,rubber)
   box(-3.84,d*1.65,1.27,.114,.285,.13,0xc0411d)
   tube([3.44,d*1.17,.85],[3.79,d*1.17,.715],.072,steel)
 }
 drum(0,0,1.48,1.42,.125,dark,24)
 drum(0,0,1.568,1.38,.085,shade,24)
 drum(2.17,0,1.5,.416,.095,tan)
 for(let j=-1;j<=1;j++){
   box(2.465,j*.212,1.626,.155,.187,.106,shade)
   box(2.55,j*.212,1.633,.025,.165,.068,glass)
 }
})
// Closed track links follow the sloped nose, two rounded ends and bottom run.
const path=[[-2.7,.046],[2.57,.046],[3.49,.352]]
for(let j=0;j<=8;j++){const a=-1.19+j*2.76/8;path.push([3.285+.424*Math.cos(a),.76+.424*Math.sin(a)])}
path.push([-3.42,1.184])
for(let j=1;j<=8;j++){const a=pi/2+j*2.74/8;path.push([-3.42+.424*Math.cos(a),.76+.424*Math.sin(a)])}
path.push(path[0])
let loop=0
for(let i=1;i<path.length;i++)loop+=path[i][2]=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
const tracks=Array.from({length:6},(_,frame)=>mesh(({loft})=>{
 let k=1,s=0
 for(let j=0;j<68;j++){
   const at=(j+frame/6)*loop/68
   while(at>s+path[k][2])s+=path[k++][2]
   let [x,z,len]=path[k],dx=(x-path[k-1][0])/len,dz=(z-path[k-1][1])/len
   x-=dx*(s+len-at);z-=dz*(s+len-at)
   for(const d of sides){
     function pad(b,w,offset,h,c){
       loft(sides.map(q=>[[b,h],[-b,h],[-b,-h],[b,-h]].map(([a,v])=>[x+a*dx+(v+offset)*dz,d*1.52+q*w,z+a*dz-(v+offset)*dx])),c)
     }
     pad(.116,.348,0,.038,steel)
     pad(.087,.235,.042,.026,rubber)
   }
 }
}))

const turret=mesh(({box,body,tube,drum,loft})=>{
 // Tapered turret cheeks flank the recessed mantlet.
 body([[-2.29,1.75,2.44,1.14,1.18],[-2.08,1.68,2.52,1.36,1.31],[-.94,1.62,2.56,1.48,1.42],[.67,1.62,2.56,1.705,1.58],[1.84,1.76,2.47,.675,.51],[2.025,1.88,2.34,.395,.36]],sand)
 box(-.37,0,2.547,2.43,2.58,.051,light,.18)
 box(1.97,0,bore,.43,.849,.632,shade,.096)
 box(2.122,0,bore,.42,.717,.55,tan,.09)
 for(const d of sides){
   loft([[.36,1.647,1.72,1.636,2.553,1.578],[.865,1.69,1.716,1.697,2.55,1.445],[2.177,.543,1.83,.476,2.434,.414]].map(([x,y,b,w,h,v])=>[[x,d*.336,b],[x,d*w,b],[x-.288,d*v,h],[x-.288,d*.329,h]]),sand)
   tube([.587,d*1.439,2.56],[1.89,d*.419,2.44],.029,light,5)
   // Recognition panels, latches and stowage bins
   for(let j=0;j<3;j++){
     const x=-1.943+j*.628
     box(x,d*1.54,2.131,.603,.315,.59,sand,.034)
     box(x,d*1.55,2.449,.615,.347,.069,light)
     box(x,d*1.707,2.087,.598,.025,.181,team)
     box(x,d*1.672,1.846,.577,.097,.037,shade)
     box(x,d*1.712,2.341,.093,.045,.13,steel)
     box(x,d*1.718,2.32,.11,.053,.022,light)
   }
   for(let j=0;j<4;j++){
     const x=-.278+j*.147
     tube([x,d*1.59,1.994],[x+.115,d*1.85,2.287],.079,shade,7,dark)
   }
   // Radio whip and guard
   const x=d>0?-1.24:-1.93
   drum(x,d*1.05,2.51,.119,.216,shade)
   tube([x,d*1.05,2.715],[x-.134,d*1.066,3.998],.018,iron,5,dark,.012)
   tube([x-.134,d*1.066,3.998],[x-.136,d*1.066,4.068],.02,light,5)
   drum(-1.727,d*.58,2.514,.213,.09,tan)
   box(-1.727,d*.58,2.619,.246,.057,.04,shade)
 }
 // Open bustle rack and canvas rolls
 box(-2.63,0,1.883,.78,2.777,.103,shade)
 for(let j=-2;j<=2;j++){
   const y=j*.524
   box(-2.632,y,2.164,.568,.476,.495+(j%2)*.127,j%2?olive:tan,.107)
   box(-2.639,y,2.176,.59,.064,.506+(j%2)*.128,shade)
 }
 for(let d of sides){
   tube([-.053,d*1.32,2.57],[.395,d*1.32,2.57],.031,tan,6)
   box(.09,d*1.711,1.826,.68,.071,.098,shade)
 }
 for(let j=-3;j<=3;j++)box(-3.02,j*.461,2.181,.041,.042,.64,tan)
 for(let z of [2.029,2.458]){
   box(-3.023,0,z,.052,2.82,.043,light)
   for(let d of sides)box(-2.659,d*1.393,z,.727,.049,.043,light)
 }
 // Turret roof, cupola, view blocks, sight head
 drum(-.597,.665,2.57,.493,.099,shade,16)
 drum(-.597,.665,2.659,.432,.166,iron,16)
 for(let j=0;j<10;j++){
   let a=j*tau/10
   drum(-.597+.415*Math.cos(a),.665+.415*Math.sin(a),2.659,.056,.173,sand,5)
 }
 drum(-.597,.665,2.81,.463,.087,tan,16,light)
 drum(-.597,.665,2.888,.365,.035,sand,16)
 drum(-.594,-.554,2.57,.414,.094,shade,16)
 drum(-.594,-.554,2.662,.401,.062,sand,16)
 for(let d of sides)box(-.685,d*.596,d===1?2.947:2.75,.075,.254,.061,shade)
 box(.565,.678,2.765,.716,.489,.421,tan,.053)
 box(.936,.678,2.797,.032,.399,.256,dark)
 box(.96,.678,2.825,.018,.313,.135,glass)
 box(.976,.678,2.87,.021,.288,.032,0x91e1de)
 box(.594,.678,2.99,.814,.54,.067,light)
 drum(.395,-.92,2.551,.293,.187,shade)
 drum(.395,-.92,2.736,.245,.325,tan)
 box(.612,-.92,2.932,.114,.342,.185,dark)
 box(.675,-.92,2.956,.04,.263,.101,glass)
 drum(.395,-.92,3.046,.264,.064,light)
 // Commander's weapon station
 drum(-.152,.31,2.57,.157,.511,steel)
 box(-.047,.314,3.116,.729,.181,.186,iron)
 box(.121,.314,3.226,.416,.21,.055,steel)
 box(-.345,.314,3.23,.087,.178,.07,dark)
 box(.1,.165,3.106,.294,.234,.265,olive)
 box(.118,.47,3.102,.565,.073,.316,tan,.025)
 tube([.221,.312,3.128],[1.471,.312,3.128],.049,iron)
 tube([.286,.312,3.128],[.617,.312,3.128],.069,steel)
 tube([1.45,.312,3.128],[1.54,.312,3.128],.064,dark)
})
const cannon=mesh(({tube,box})=>{
 const sleeve=(a,b,r,c,r2=r,end=c)=>tube([a,0,bore],[b,0,bore],r,c,12,end,r2)
 sleeve(1.92,2.56,.245,shade,.212)
 sleeve(2.44,tip-.05,.148,light,.104)
 sleeve(2.49,2.63,.198,sand)
 sleeve(2.635,2.68,.159,iron)
 sleeve(3.427,3.552,.142,tan,.196)
 sleeve(3.55,4.123,.196,sand,.177)
 sleeve(4.12,4.198,.177,tan,.137)
 for(const x of [3.43,4.18,5.06])sleeve(x,x+.049,.153,shade)
 sleeve(5.33,5.588,.13,team)
 sleeve(5.713,5.951,.126,tan)
 sleeve(5.947,tip,.144,steel,.144,dark)
 sleeve(tip,tip+.002,.093,0x0c0c09)
 box(5.825,0,bore+.132,.159,.111,.071,shade)
})


export const heavy={chassis,tracks,turret,cannon,kick}
// A small depth-buffer renderer keeps the one interactive model compatible
// with the existing Canvas2D scene, including browsers without WebGL.
const sunX=-.84,sunY=.42, sunD=Math.hypot(sunX,sunY,1)
export function createRenderer(width,span=16.2,center=.611){
 const height=width*3/4|0, count=width*height, s=width/span, cx=width/2,cy=height*center
 const rgba=new Uint8ClampedArray(count*4), depth=new Float32Array(count),
 shadow=new Float32Array(count),pixel=new Uint32Array(rgba.buffer)
 const meshes=[chassis,tracks[0],turret,cannon]
 let buf=new Float32Array(0),materials=new Uint8Array(count)
 // Project the same mesh toward the sun and the camera. Larger depth wins.
 function raster(mesh,az,offset,teamColor,lightPass,dx=0,dy=0,dz=0){
   if(buf.length<mesh.vertices.length)buf=new Float32Array(mesh.vertices.length)
   const c=Math.cos(az),r=Math.sin(az),{vertices:v,indices,paint}=mesh
   const dest=lightPass?shadow:depth
   for(let i=0;i<v.length;i+=3){
     const x=(v[i]-offset)*c-v[i+1]*r+dx,y=(v[i]-offset)*r+v[i+1]*c+dy,z=v[i+2]+dz
     buf[i]=cx+s*(lightPass?x-sunX*z:x)
     buf[i+1]=lightPass?height/2+s*(y-sunY*z):cy+s*(y*.5-up*z)
     buf[i+2]=lightPass?z:y*up+z*.5
   }
   for(let i=0;i<indices.length;i+=3){
     const a=indices[i]*3,b=indices[i+1]*3,f=indices[i+2]*3
     const x=buf[a],y=buf[a+1],z=buf[a+2],bx=buf[b]-x,by=buf[b+1]-y,bz=buf[b+2]-z,fx=buf[f]-x,fy=buf[f+1]-y,fz=buf[f+2]-z
     const area=bx*fy-by*fx
     if(Math.abs(area)<.001)continue
     const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,fx))),x1=Math.min(width-1,x+Math.max(0,bx,fx))
     const y0=Math.max(0,Math.ceil(y+Math.min(0,by,fy))),y1=Math.min(height-1,y+Math.max(0,by,fy))
     if(x0>x1||y0>y1)continue
     const du=fy/area,dv=-by/area,eu=-fx/area,ev=bx/area
     let color=0
     if(!lightPass){
       const nx=-(bz*du+fz*dv)*s,ny=-(bz*eu+fz*ev)*s, inv=1/Math.sqrt(nx*nx+ny*ny+1)
       const nz=(.5-up*ny)*inv,diffuse=Math.max(0,(nx*sunX+(up+ny*.5)*sunY+.5-up*ny)*inv/sunD)
       const l=.607+.141*nz+.425*diffuse+.125*Math.pow(diffuse,9)
       let rgb=paint[i/3]&0xffffff;if(paint[i/3]===team)rgb=team;if(rgb===team)rgb=teamColor
       color=Math.min(255,(rgb>>16)*l)|Math.min(255,(rgb>>8&255)*l)<<8|Math.min(255,(rgb&255)*l)<<16|0xff000000
     }
     for(let j=y0;j<=y1;j++){
       let u=(x0-x)*du+(j-y)*eu,vv=(x0-x)*dv+(j-y)*ev
       for(let k=x0,idx=j*width+k;k<=x1;k++,idx++,u+=du,vv+=dv){
         if(u<-.000001||vv<-.000001||u+vv>1.000001)continue
         const h=z+u*bz+vv*fz
         if(h>=dest[idx]){
           dest[idx]=h
           if(!lightPass){pixel[idx]=color;materials[idx]=paint[i/3]>0?paint[i/3]>>>24:0}
         }
       }
     }
   }
 }
 function render(hull,gun,ms,tint,walk=0,parts,tex,groundShadow=true){
   const base=parseInt(tint.slice(1),16)
   const pigment=c=>Math.round(255*(c/255)**1.56)
   const teamColor=(pigment(base>>16)<<16)|(pigment(base>>8&255)<<8)|pigment(base&255)
   meshes[1]=tracks[(6-Math.floor(walk*89)%6)%6]
   depth.fill(-100);shadow.fill(-100);pixel.fill(0)
   for(const pass of [true,false]){
     if(parts)for(const [m,angle,offset,x,y,z] of parts)raster(m,angle,offset,teamColor,pass,x,y,z)
     else for(let j=0;j<4;j++)raster(meshes[j],(j<2?hull:gun)+pi/4,j===3?kick(ms):0,teamColor,pass)
   }
   const stride=Math.max(1,Math.round(s*.065)),bias=.024+.81/s
   for(let i=0;i<count;i++){
     const x=i%width,y=(i/width|0)-cy,h=depth[i],ground=h===-100
     if(ground&&(!groundShadow||Math.abs(y)>height*.48))continue
     const z=ground?0:h*.5-up*y/s
     const X=Math.round(x-s*sunX*z),Y=Math.round(height/2+2*(y+up*s*z)-s*sunY*z)
     let cast=0
     if(X>0&&X<width-1&&Y>0&&Y<height-1){
       const a=Y*width+X
       cast=+(shadow[a]>z+bias)+ +(shadow[a+1]>z+bias)+ +(shadow[a+width]>z+bias)+ +(shadow[a+width+1]>z+bias)
     }
     if(ground){
       if(cast)pixel[i]=(cast*24*Math.min(1,x/(width*.1),(width-x)/(width*.1),(height-y-cy)/(width*.065))<<24)|0x0a1317
       continue
     }
     // Contact shading and worn edges at discontinuities in view depth.
     const l=depth[i-stride]-h,t=depth[i-width*stride]-h,r=depth[i+stride]-h,b=depth[i+width*stride]-h
     const occ=+(l>.12)+ +(t>.12)+ +(r>.12)+ +(b>.12)
     const rim=+(l<-.16)+ +(t<-.16)
     if(tex&&materials[i]){
       const mat=materials[i]-1,angle=parts[0][1],a=Math.cos(angle),b=Math.sin(angle),xx=(x-cx)/s,yy=2*(y/s+up*z)
       const U=xx*a+yy*b,V=-xx*b+yy*a

       const flat=Math.abs(l)+Math.abs(r)+Math.abs(t)+Math.abs(depth[i+width*stride]-h)<.29
       const u=flat?U:U+V,v=flat?V:-z
       const ix=Math.floor((u/6-Math.floor(u/6))*496)+8+(mat%2)*512
       const iy=Math.floor((v/6-Math.floor(v/6))*496)+8+(mat>>1)*512
       const factor=.35+.65*tex[4*(iy*1024+ix)+1]/[75,75,141,146][mat]
       for(let j=0;j<3;j++)rgba[i*4+j]*=factor
     }
     let seed=Math.imul((x*17+(i/width|0)*1709),0x9747b28d)
     seed=Math.imul(seed^(seed>>>15),0x85ebca6b)
     const grain=((seed>>>24)-128)*.157
     const f=(1-.092*cast)*(1-.138*occ)*Math.min(1,.53+z*.43)*(1+.084*rim)
     const dust=grain+(rim*9)-(r<-.22||b<-.22?15:0)
     rgba[i*4]=rgba[i*4]*f+dust
     rgba[i*4+1]=rgba[i*4+1]*f+dust
     rgba[i*4+2]=rgba[i*4+2]*f+dust*.86
   }
   return rgba
 }
 return {width,height,s,cx,cy,render,triangles:meshes.reduce((n,m)=>n+m.paint.length,0)}
}
