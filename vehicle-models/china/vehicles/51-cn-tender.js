registerVehicle({ id:'cn-tender', nation:'China', name:'Type 920 hospital ship', role:'Repair ship: tends damaged ships and lands helicopters', naval:true, draft:8,
build(K){
const H={draft:8,full:5,stern:y=>-88.4+Math.max(0,8-y)*.8,stem:y=>y>8?81.6+(y-8)*.66:81.6-(8-y)*.3,
 deck:[[0,10.6],[.06,11.4],[.15,11.95],[.25,12],[.72,12],[.82,11.1],[.9,8.6],[.96,4.9],[1,.7]],water:[[0,5.2],[.07,8.8],[.16,11.3],[.28,12],[.66,12],[.78,9.9],[.88,5.6],[.95,2.3],[1,.4]],
 sheer:[[0,17],[.72,17],[.88,17.6],[1,18.6]],keel:[[0,6.8],[.05,5.6],[.1,2.6],[.15,.2],[.18,0],[.5,0],[1,0]]}, rr=.045;
const {THREE:T,root,add,plate,frustum,group,mats,M,paint,raw}=K, PI=Math.PI, tm=mats.team, SS=[1,-1];
const cache={}, geo=(k,f)=>cache[k]||(cache[k]=f()), mix=(a,b,t)=>a+(b-a)*t, cl=v=>v<0?0:v>1?1:v;
const each=(a,b,n,f)=>{for(let i=0;i<n;i++)f(n>1?a+(b-a)*i/(n-1):(a+b)/2,i)};
// ---- primitives: B box standing on y, C cylinder standing on y, X cylinder along x, Z cylinder along z, L strut between points
const B=(w,h,d,m,x,y,z,p=root)=>add(geo(`b${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`,()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);
const cg=(a,b,h,n)=>geo(`c${a},${b},${h.toFixed(2)},${n}`,()=>new T.CylinderGeometry(a,b,h,n));
const C=(rt,rb,h,m,x,y,z,p=root,n=12)=>add(cg(rt,rb,h,n),m,x,y+h/2,z,p);
const X=(rf,ra,l,m,x,y,z,p=root,n=12)=>{const o=add(cg(rf,ra,l,n),m,x,y,z,p);o.rotation.z=-PI/2;return o};
const Z=(r,l,m,x,y,z,p=root,n=12)=>{const o=add(cg(r,r,l,n),m,x,y,z,p);o.rotation.x=PI/2;return o};
const UP=new T.Vector3(0,1,0);
const L=(a,b,r,m,p=root,n=5)=>{const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),o=add(cg(1,1,1,n),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,l,r);o.quaternion.setFromUnitVectors(UP,d.normalize());return o};
const S=(r,m,x,y,z,p=root)=>add(geo('s'+r,()=>new T.SphereGeometry(r,16,12)),m,x,y,z,p);
const O=(a,b,m,x,y,z,p=root)=>{const o=add(new T.RingGeometry(a,b,56),m,x,y,z,p);o.rotation.x=-PI/2;return o};
const egg=(x,a,b,e=3.2,n=20)=>Array.from({length:n},(_,i)=>{const t=i*2*PI/n+PI/n,c=Math.cos(t),s=Math.sin(t);return[x+a*Math.sign(c)*Math.pow(Math.abs(c),2/e),b*Math.sign(s)*Math.pow(Math.abs(s),2/e)]});
const nm=(o,n)=>{o.name=n;return o};
// ---- smooth grid surface: f(i,j) -> [x,y,z], flip reverses the facing
const grid=(nu,nv,f,m,flip,p=root)=>{const P=[],U=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv);P.push(...q);U.push(i/nu,j/nv)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,d=a+nu+1,c=d+1;flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return add(g,m,0,0,0,p)};
// round body: sections [x, centre y, half height, half width], e = squareness
const body=(Q,m,p=root,e=2.4,n=16)=>{const g=grid(n,Q.length-1,(u,v)=>{const q=Q[Math.round(v*(Q.length-1))],a=-u*PI*2,c=Math.cos(a),s=Math.sin(a),k=v=>Math.sign(v)*Math.pow(Math.abs(v),2/e);return[q[0],q[1]+q[2]*k(s),q[3]*k(c)]},m,Q[0][0]>Q[Q.length-1][0],p);return g};
// ---- hull from smooth curves over u = 0 stern .. 1 bow
const curve=T0=>{const n=T0.length,s=T0.map((q,i)=>{const a=T0[Math.max(0,i-1)],b=T0[Math.min(n-1,i+1)];return(b[1]-a[1])/(b[0]-a[0])});return u=>{u=cl(u);let i=0;while(i<n-2&&u>T0[i+1][0])i++;const[a,p]=T0[i],[b,q]=T0[i+1],h=b-a,t=(u-a)/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*p+(t3-2*t2+t)*h*s[i]+(3*t2-2*t3)*q+(t3-t2)*h*s[i+1]}};
const Dw=curve(H.deck),Ww=curve(H.water),Sh=curve(H.sheer),Kc=curve(H.keel),Ky=u=>Math.max(0,Kc(u));
const hw=(u,y)=>{if(y>=H.draft){const t=cl((y-H.draft)/(Sh(u)-H.draft));return mix(Ww(u),Dw(u),Math.pow(t,1+.7*cl((u-.6)/.3)))}const k=Ky(u),t=cl((y-k)/(H.draft-k));return Ww(u)*Math.pow(1-Math.pow(1-t,H.full),1/2)};
const hx=(u,y)=>mix(H.stern(y),H.stem(y),u), uAt=(x,y)=>(x-H.stern(y))/(H.stem(y)-H.stern(y)), side=(x,y)=>hw(cl(uAt(x,y)),y);
const dk=x=>{let y=Sh(.5);for(let i=0;i<5;i++)y=Sh(cl(uAt(x,y)));return y};
const shell=(lo,hi,m,nv,u0=0,u1=1,nu=80,pw=1,out=0)=>SS.forEach(s=>grid(nu,nv,(a,b)=>{const u=mix(u0,u1,a),y=mix(lo(u),hi(u),Math.pow(b,pw));return[hx(u,y),y,s*(hw(u,y)+out)]},m,s<0));
const transom=(m,lo,hi)=>grid(2,14,(a,b)=>{const y=mix(lo,hi,b);return[hx(0,y),y,(a*2-1)*hw(0,y)]},m,false);
const cap=(m,dy=0,u0=0,u1=1)=>grid(80,1,(a,b)=>{const u=mix(u0,u1,a),y=Sh(u)+dy;return[hx(u,y),y,(1-2*b)*hw(u,y)]},m,false);
const stem=(m,lo,hi)=>grid(1,10,(a,b)=>{const y=mix(lo,hi,b);return[hx(1,y)+.004,y,(.5-a)*2*hw(1,y)]},m,false);
// strip painted on the hull between heights ya(x), yb(x)
const fn=v=>typeof v=='function'?v:()=>v;
const skinP=(x0,x1,ya,yb,m,s,out,n=1,k=1)=>{const a=fn(ya),b=fn(yb),o=grid(n,k,(u,v)=>{const x=s>0?mix(x0,x1,u):mix(x1,x0,u),y=mix(a(x),b(x),v);return[x,y,s*(side(x,y)+out)]},m,false);o.castShadow=false;return o};
// number decal
const decal=(t,c,sh)=>{const v=document.createElement('canvas');v.width=512;v.height=256;const g=v.getContext('2d');g.font='bold 250px Arial, Helvetica, sans-serif';g.textAlign='center';g.textBaseline='middle';if(sh){g.fillStyle=sh;g.fillText(t,264,146,490)}g.fillStyle=c;g.fillText(t,254,136,490);const x=new T.CanvasTexture(v);x.encoding=T.sRGBEncoding;x.anisotropy=8;const q=M(0xffffff,{map:x,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});q.color.copy(raw(0xffffff));return q};
const flat=(m,x,y,z,w,d,r)=>{const o=add(new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.set(-PI/2,0,r);o.castShadow=false;return o};
// ---- deckhouse: eight-sided plan, sloped walls. Edges: 1 starboard, 5 port, 7 front, 3 aft, 0/6 front corners, 2/4 aft corners
const house=(x0,x1,w,y0,y1,m,o={})=>{const f=o.f||0,a=o.a||0,s=o.s||0,cf=o.cf||.06,ca=o.ca||.06,kx=o.kx||1,P=(A,F,W)=>[[F,W-cf],[F-cf*kx,W],[A+ca,W],[A,W-ca],[A,ca-W],[A+ca,-W],[F-cf*kx,-W],[F,cf-W]];
 const b=P(x0,x1,w),t=P(x0+a,x1-f,w-s);frustum(b,t,y0,y1,m);const h=y1-y0;
 return{x0,x1,w,y0,y1,b,t,P,a,f,s,put(e,c,y,W,Hh,m,th=.15){const k=(y+Hh/2-y0)/h,A=[0,1].map(i=>mix(b[e][i],t[e][i],k)),j=(e+1)%8,Q=[0,1].map(i=>mix(b[j][i],t[j][i],k));
   const r=e==1||e==5?(c-A[0])/(Q[0]-A[0]):e==3||e==7?(c-A[1])/(Q[1]-A[1]):c,dx=Q[0]-A[0],dz=Q[1]-A[1],l=Math.hypot(dx,dz),g=B(W,Hh,th,m,mix(A[0],Q[0],r),y,mix(A[1],Q[1],r));
   let nx=dz/l,nz=-dx/l;if(nx*(mix(A[0],Q[0],.5)-(x0+x1)/2)+nz*mix(A[1],Q[1],.5)<0){nx=-nx;nz=-nz}
   g.rotation.order='YXZ';g.rotation.y=Math.atan2(nx,nz);g.rotation.x=-Math.atan2(e==7?f:e==3?a:s,h);return g},
  len(e){const j=(e+1)%8;return Math.hypot(b[j][0]-b[e][0],b[j][1]-b[e][1])}}};
const roof=(h,m,t=.12,i=.3)=>plate(h.P(h.x0+h.a+i,h.x1-h.f-i,h.w-h.s-i),h.y1-.02,h.y1+t,m,root,0);
const lip=(h,m,o=.25,t=.18)=>plate(h.P(h.x0+h.a-o,h.x1-h.f+o,h.w-h.s+o),h.y1-t,h.y1+.03,m,root,0);
// rail along points; posts every st
// (each run is one mesh: square bars between point pairs)
const bars=(E,r,m)=>{const o=[],V=T.Vector3;E.forEach(([a,b])=>{const A=new V(...a),D=new V(...b),d=D.clone().sub(A).normalize(),p=new V(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0).cross(d).normalize().multiplyScalar(r),q=d.clone().cross(p.clone().normalize()).multiplyScalar(r),c=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>p.clone().multiplyScalar(i).addScaledVector(q,j));
 for(let i=0;i<4;i++){const u=c[i],w=c[(i+1)%4],k=[A.clone().add(u),A.clone().add(w),D.clone().add(w),D.clone().add(u)];[0,1,2,0,2,3].forEach(n=>o.push(k[n].x,k[n].y,k[n].z))}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(o.length/3*2),2));g.computeVertexNormals();return add(g,m)};
const rail=(P,m,h=1.05,st=2,r=.035)=>{const E=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/st));[.5,1].forEach(k=>E.push([[a[0],a[1]+h*k,a[2]],[b[0],b[1]+h*k,b[2]]]));for(let j=i?1:0;j<=n;j++){const q=[0,1,2].map(k=>mix(a[k],b[k],j/n));E.push([[q[0],q[1]-.05,q[2]],[q[0],q[1]+h,q[2]]])}}bars(E,r,m)};
const roofRail=(h,m,st=2,i=.15,skip=[])=>{const q=h.P(h.x0+h.a+i,h.x1-h.f-i,h.w-h.s-i);q.forEach((a,e)=>{const b=q[(e+1)%8];if(!skip.includes(e)&&Math.hypot(b[0]-a[0],b[1]-a[1])>.3)rail([[a[0],h.y1,a[1]],[b[0],h.y1,b[1]]],m,1.05,st,rr)})};
const edgeRail=(x0,x1,n,m,ins=.2,dy=0)=>SS.forEach(s=>{const P=[];each(x0,x1,n,x=>{const y=dk(x);P.push([x,y+dy,s*(side(x,y)-ins)])});rail(P,m,1.05,99,rr);});
const windows=(h,e,c0,c1,n,y,hh,fr,k=.14)=>{const w=Math.abs(c1-c0)*(e%2?1:h.len(e)),c=(c0+c1)/2;h.put(e,c,y,w,hh,glass,k);h.put(e,c,y-.12,w+.16,.12,fr,k+.12);h.put(e,c,y+hh,w+.16,.14,fr,k+.16);each(c0,c1,n+1,q=>h.put(e,q,y,.12,hh,fr,k+.1))};
const door=(h,e,c,y,k=.1)=>{h.put(e,c,y,1,2.05,trim,k);h.put(e,c,y+.12,.76,1.8,dim,k+.08);h.put(e,c,y+2.1,1.2,.08,trim,k+.4)};
const louvre=(h,e,c,y,w,hh,k=.1)=>{h.put(e,c,y,w,hh,dark,k);const n=Math.max(2,Math.round(hh/.3));for(let i=0;i<n;i++)h.put(e,c,y+(i+.4)*hh/n,w,.1,trim,k+.08)};
const ports=(h,e,c0,c1,n,y,w,hh,k=.1)=>each(c0,c1,n,c=>{h.put(e,c,y,w,hh,glass,k)});
const pipe=(h,e,c0,c1,y,k=.18)=>h.put(e,(c0+c1)/2,y,Math.abs(c1-c0),.12,trim,k);
const steps=(x0,y0,x1,y1,z,m,w=.8)=>{SS.forEach(s=>L([x0,y0,z+s*w/2],[x1,y1,z+s*w/2],.06,m));const n=Math.round(Math.abs(y1-y0)/.4);for(let i=1;i<n;i++)B(.25,.05,w,m,mix(x0,x1,i/n),mix(y0,y1,i/n),z)};
const rungs=(x,z,y0,y1,m,ax=0)=>{SS.forEach(s=>L([x+(ax?s*.24:0),y0,z+(ax?0:s*.24)],[x+(ax?s*.24:0),y1,z+(ax?0:s*.24)],.035,m,root,4));for(let y=y0+.35;y<y1;y+=.45)B(ax?.5:.05,.05,ax?.05:.5,m,x,y,z)};
const mush=(x,y,z,k=1)=>{C(.22*k,.25*k,.7*k,trim,x,y-.05,z,root,10);C(.36*k,.42*k,.24*k,trim,x,y+.6*k,z,root,12)};
const locker=(x,y,z,w,h,d,m=trim)=>{B(w,h,d,m,x,y-.03,z);B(w+.1,.07,d+.1,dim,x,y+h-.03,z)};
const fan=(x,y,z,k=1)=>{B(2.2*k,1.2*k,1.7*k,trim,x,y-.03,z);C(.6*k,.6*k,.16,dark,x,y+1.17*k,z,root,16);B(2.3*k,.7*k,.08,dark,x,y+.2*k,z+.85*k);B(2.3*k,.7*k,.08,dark,x,y+.2*k,z-.85*k)};
const raft=(x,y,z)=>{X(.33,.33,1.3,buoy,x,y+.5,z);[-.4,.4].forEach(d=>{X(.35,.35,.07,dark,x+d,y+.5,z);B(.1,.35,.75,dim,x+d,y-.03,z)})};
const bitts=(x,y,z,k=1)=>{B(1.5*k,.1,.55*k,dim,x,y-.02,z);SS.forEach(s=>C(.2*k,.2*k,.65*k,dark,x+s*.45*k,y,z,root,10))};
const capstan=(x,y,z,k=1)=>{C(.8*k,.85*k,.16,dim,x,y-.02,z,root,16);C(.36*k,.5*k,.8*k,dark,x,y+.1,z,root,14);C(.52*k,.52*k,.12,dark,x,y+.1+.8*k,z,root,14)};
// lattice mast, half widths a (foot) to b (head)
const lattice=(x,z,y0,y1,a,b,n,m,r=.09,lean=0)=>{const c=(k,i)=>{const w=mix(a,b,k);return[x+lean*k+[1,1,-1,-1][i%4]*w,mix(y0,y1,k),z+[1,-1,-1,1][i%4]*w]};for(let i=0;i<4;i++){L(c(0,i),c(1,i),r,m,root,6);for(let j=0;j<n;j++){L(c(j/n,i),c((j+1)/n,i+1),r*.5,m,root,4);L(c(j/n,i+1),c((j+1)/n,i),r*.5,m,root,4);L(c((j+1)/n,i),c((j+1)/n,i+1),r*.6,m,root,4)}}};
const platform=(x,y,z,a,b,m)=>{B(a*2,.14,b*2,m,x,y,z);rail([[x-a,y+.12,z-b],[x+a,y+.12,z-b],[x+a,y+.12,z+b],[x-a,y+.12,z+b],[x-a,y+.12,z-b]],m,1,1.2,rr)};
let rad=0;const spin=(x,y,z,r=0)=>{const g=nm(group(x,y,z),'radar_'+(++rad));g.rotation.y=r;return g};
const barRadar=(x,y,z,l,r)=>{C(.24,.34,.5,dark,x,y-.04,z,root,12);const g=spin(x,y+.44,z,r);B(.55,.3,.6,trim,0,0,0,g);B(.3,.36,l,pale,0,.28,0,g);B(.06,.24,l*.97,dark,.17,.34,0,g)};
// Seahawk-size helicopter standing on wheels at y=0
const helicopter=(x,y,z,ry,c1,c2,folded)=>{const h=nm(group(x,y,z),'aircraft_1');h.rotation.y=ry;
 body([[5.15,1.35,.12,.12],[4.9,1.38,.36,.45],[4.2,1.48,.62,.82],[3.4,1.7,.95,1.02],[2.5,1.85,1.12,1.12],[-1.6,1.85,1.12,1.14],[-2.9,2,.95,.92],[-4.2,2.2,.62,.58],[-6.4,2.42,.4,.34],[-8.7,2.6,.3,.2],[-8.9,2.6,.05,.05]],c1,h,3,18);
 body([[2.3,2.95,.1,.3],[1.6,3.1,.45,.85],[.4,3.2,.55,1.05],[-1.6,3.15,.5,1],[-2.8,3,.32,.7],[-3.4,2.8,.1,.3]],c1,h,2.8,16);
 body([[4.42,1.88,.1,.45],[3.85,2.16,.42,.9],[3.1,2.42,.58,1],[2.4,2.6,.5,.98]],glass,h,3,16);[-.45,.45].forEach(s=>L([4.36,2.02,s*.8],[3.05,3,s],.05,c1,h));
 SS.forEach(s=>{B(.85,.7,.07,glass,2.35,1.85,s*1.12,h);B(.85,.55,.07,glass,-.7,1.95,s*1.14,h);B(1.7,1.4,.06,c2,.8,1.15,s*1.13,h);X(.3,.26,1.3,dark,-1.7,3.2,s*.88,h);X(.27,.3,.3,dark,.95,3.2,s*.75,h);
  L([1.9,1.1,s*1],[1.9,.4,s*1.3],.08,dark,h);Z(.38,.24,mats.rubber,1.9,.38,s*1.35,h,14);X(.17,.17,2.2,dark,-.9,1,s*1.45,h,10);B(.5,.1,.5,c2,-.9,1.12,s*1.25,h)});
 L([-5.4,2.1,0],[-5.6,.3,0],.07,dark,h);Z(.25,.2,mats.rubber,-5.6,.25,0,h,12);
 frustum([[-9.1,-.13],[-7.9,-.13],[-7.9,.13],[-9.1,.13]],[[-10,-.07],[-9.2,-.07],[-9.2,.07],[-10,.07]],2.4,5,c1,h);B(.9,.1,4.2,c1,-8.5,2.5,0,h);X(.09,.09,3,dark,-4.4,2.85,0,h,6);
 const r=nm(group(0,3.6,0,h),'rotor_1');C(.15,.2,.55,dark,0,0,0,r,10);C(.42,.42,.18,dark,0,.45,0,r,12);r.rotation.y=.5;for(let i=0;i<5;i++){const q=group(0,.52,0,r);q.rotation.set(0,i*PI*.4,-.02,'YXZ');B(7.7,.06,.44,mats.rubber,4.2,0,0,q);B(.9,.12,.2,dim,.7,-.03,0,q)}
 const q=nm(group(-9.55,4.55,.24,h),'rotor_2');Z(.1,.4,dark,0,0,-.05,q,8);for(let i=0;i<4;i++){const b=group(0,0,.12,q);b.rotation.z=.4+i*PI/2;B(.18,1.6,.05,mats.rubber,0,0,0,b)}return h};
const screw=(n,x,y,z,r,k)=>{const g=nm(group(x,y,z),'propeller_'+n);X(.16*r,.24*r,.7*r,mats.brass,0,0,0,g);for(let i=0;i<k;i++){const q=group(0,0,0,g);q.rotation.x=i*2*PI/k;const b=B(.1*r,.86*r,.5*r,mats.brass,0,.12*r,0,q);b.rotation.y=.55}};
let sd=5;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
// small square ports in broken groups, the way refitted decks look
const lights=(h,e,a,b,n,y)=>each(a,b,n,c=>{if(rn()<.66){h.put(e,c,y+.12,.56,.62,glass,.2)}});
const sm={flatShading:false}, wht=(m,c)=>{m.color.copy(raw(c));return m};
const hullM=wht(paint(0xffffff,sm),0xd6d7d2),sup=wht(paint(0xffffff),0xdadbd6),trim=wht(paint(0xffffff),0xbfc2be),deck=paint(0x33463e),fd=paint(0x3d4244),low=paint(0x552a26,sm),boot=M(0x1e2022,sm),dim=paint(0x8b9190),dark=M(0x43494b),soot=M(0x1a1b1c),
 pale=wht(M(0xffffff,sm),0xd6d7d2),buoy=wht(M(0xffffff,sm),0xd0d1cb),line=M(0xc9cac4),seam=M(0xa3a7a4),glass=M(0x25343c,{roughness:.3}),wire=M(0xa9adaa),org=wht(paint(0xffffff,sm),0x8c5236),dull=paint(0x74673f),band=paint(0x3f6153,sm),bul=wht(paint(0xffffff,{side:T.DoubleSide,flatShading:false}),0xd6d7d2),num=decal('82','#3a4146');
const rustM=M(0x6b4630,{transparent:true,opacity:.24,depthWrite:false}),grimeM=M(0x4a4e4c,{transparent:true,opacity:.2,depthWrite:false});
const reel=(x,y,z)=>{SS.forEach(s=>B(1,1,.07,trim,x,y-.03,z+s*.55));Z(.4,1.1,dark,x,y+.55,z,root,16)};
// ---- hull: long flush white side with a raised, flared forecastle
const FB=2.5,ub=.862,fk=x=>dk(x)+FB,TD=17;
shell(Ky,()=>7.6,low,12,0,1,90,1.6);shell(()=>7.6,()=>8.6,boot,1);shell(()=>8.6,Sh,hullM,6);transom(low,6.8,7.6);transom(boot,7.6,8.6);transom(hullM,8.6,TD);stem(low,.2,7.6);stem(boot,7.6,8.6);stem(hullM,8.6,18.6);cap(deck);
shell(Sh,u=>Sh(u)+FB+1.1*cl((u-.93)/.03),bul,2,ub,1,24);cap(deck,FB,ub,1);{const u=ub,x=hx(u,17.8);B(.3,FB+.1,hw(u,17.8)*2-.1,sup,x+.1,17.45,0);stem(bul,18.6,22.2)}
body([[89.6,3.6,.3,.3],[88.8,3.6,1.6,1.2],[86,3.6,2.7,2],[81.5,3.7,3.3,2.5],[75,3.9,3.3,2.6],[68,4,2.4,1.6]],low,root,2.2,18);
SS.forEach(s=>{screw(s>0?1:2,-80.4,2.7,s*4.7,2.25,4);X(.32,.3,14,mats.steel,-73,2.9,s*4.65);[1,-1].forEach(d=>L([-78.2,2.8,s*4.7],[-77.6,5.8,s*4.7+d*1.4],.2,low));B(2.8,5.2,.45,low,-83.8,.9,s*4.7);C(.3,.3,2.4,low,-83.4,5.6,s*4.7)});
SS.forEach(s=>{
 skinP(-88,87,x=>dk(x)-1.75,x=>dk(x)-.75,tm,s,.12,60);
 skinP(-86,78,12.3,13.2,band,s,.1,56);
 for(let x=-84;x<78;x+=9)skinP(x,x+.08,8.8,q=>dk(q)-.1,seam,s,.09,1,5);[10.6,14.7].forEach(y=>skinP(-86,78,y,y+.06,seam,s,.08,50));
 skinP(69.4,74.6,13.9,17.3,num,s,.2,8,4);
 each(-78,56,34,x=>Z(.25,.24,glass,x,14.4,s*side(x,14.4),root,12));each(-70,44,24,x=>Z(.25,.24,glass,x,11.6,s*side(x,11.6),root,12));
 each(-84,58,18,x=>skinP(x,x+1,q=>dk(q)-.55,q=>dk(q)-.15,dim,s,.1));
 // shut side doors for boats and patients
 [[-26,4.6],[20,4.6],[44,3.4]].forEach(([x,w])=>{skinP(x,x+w,9.6,12.7,trim,s,.16);skinP(x+.25,x+w-.25,9.85,12.45,hullM,s,.22);skinP(x-.3,x+w+.3,12.8,12.98,dim,s,.2)});
 for(let i=0;i<6;i++)[-86,77].forEach(x=>skinP(x,x+.5,8.9+i*.7,9.2+i*.7,dark,s,.15));
 skinP(76.4,79.8,15.2,17.9,trim,s,.14);{const y=15,z=v=>s*(side(78,v)+.35);L([78,y+2.6,z(y+2.6)],[78,y,z(y)],.2,dark);[-1.2,1.2].forEach(d=>L([78+d,y+.8,z(y+.8)],[78,y-.1,z(y)],.22,dark))}
 grid(20,1,(u,v)=>{const x=mix(-34,34,u);return[x,1.4-v*.6,s*(side(x,1.4)+v*.8-.1)]},low,s<0);
 // rust and dirt under the scuppers
 for(let x=-84;x<76;x+=5.3){const a=rn(),y=dk(x)-1.9;skinP(x,x+.12+a*.2,y-1.4-a*3.2,y,a>.5?rustM:grimeM,s,.11)}
 // forecastle gear
 {const y=fk(74);B(2.8,.8,2.2,dim,72.4,fk(72.4)-.1,s*2.8);Z(.7,1.7,dark,72.4,fk(72.4)+1,s*2.8,root,16);B(1.1,1.1,.8,trim,72.4,fk(72.4),s*4.1);L([73.6,fk(73.6)+.7,s*2.8],[78,fk(78)+.15,s*2.6],.14,dark);C(.42,.5,.5,dark,78,fk(78)-.05,s*2.6,root,14);bitts(81.4,fk(81.4),s*2.4,1.1);bitts(69,fk(69),s*7,1.1);mush(66.4,fk(66.4),s*4.6,1.3);mush(79.6,fk(79.6),s*1,1.1);locker(66,fk(66),s*2.2,1.5,.9,1.2)}
 bitts(59.6,dk(59.6),s*9.9,1.1);bitts(52,dk(52),s*10.7,1.1);bitts(-86.4,TD,s*9.3,1.1);
 steps(59.6,dk(59.6),62.6,fk(62.6),s*6.2,wire,.9);
});
edgeRail(47.6,62,8,wire,.25);SS.forEach(s=>{const P=[];each(65,77.4,6,x=>P.push([x,fk(x),s*(side(x,fk(x))-.25)]));rail(P,wire,1.05,99,rr)});rail([[63.7,fk(63.7),-8.2],[63.7,fk(63.7),8.2]],wire,1.05,2,rr);
C(.2,.3,8,trim,75.4,fk(75.4)-.1,0,root,12);B(.5,.12,2.4,trim,75.4,fk(75.4)+5.4,0);SS.forEach(s=>L([75.4,fk(75.4)+6,0],[71.6,fk(71.6),s*1.6],.05,wire));S(.22,pale,75.4,fk(75.4)+7.9,0);C(.04,.07,2.4,dark,86.2,fk(86)-.1,0,root,6);
B(.45,.1,7,tm,79,fk(79)+.03,0);
// foredeck: hatch, stores crane
B(6,1,7,trim,53.6,TD-.05,0);B(5.6,.18,6.6,dim,53.6,TD+.93,0);[-1.9,0,1.9].forEach(x=>B(.14,.25,6.7,trim,53.6+x,TD+.93,0));SS.forEach(s=>{mush(49.2,TD,s*4.6,1.3);mush(58,TD,s*3.6,1.3);locker(49,TD,s*7.6,1.8,1,1.3);reel(57.6,dk(57.6),s*8)});
const crane=(x,y,z,h,l,r,m=trim)=>{C(.75,.95,h,m,x,y-.05,z,root,16);const g=group(x,y+h,z);g.rotation.y=r;C(1.05,1.05,.5,dim,0,-.1,0,g,16);B(2.4,1.7,1.8,m,-.3,.35,0,g);B(1.1,1.2,.9,glass,.9,.6,.95,g);SS.forEach(s=>{L([.4,1.2,s*.55],[l,2.4,s*.18],.13,m,g,6);L([.4,2.1,s*.55],[l,2.7,s*.18],.09,m,g,6)});for(let i=0;i<9;i++){const t=(i+.5)/9,q=(i+1.3)/9;SS.forEach(s=>L([mix(.4,l,t),mix(1.2,2.4,t),s*mix(.55,.18,t)],[mix(.4,l,Math.min(1,q)),mix(2.1,2.7,Math.min(1,q)),s*mix(.55,.18,q)],.05,m,g,4))}L([-1,2,0],[-.6,4,0],.14,m,g);L([-.6,4,0],[l,2.7,0],.04,dark,g);B(1.1,1,1.3,dark,-1.7,.5,0,g)};
const dome=(x,y,z,r)=>{C(r*.62,r*.8,1.3,trim,x,y-.05,z,root,16);S(r,pale,x,y+1.2+r*.8,z)};
crane(59.6,dk(59.6),0,3.6,9.4,PI+.16);
// ---- decks
const tier=(x0,x1,w,y0,y1,o)=>{const h=house(x0,x1,w,y0-.05,y1,sup,o);lip(h,trim,.2,.18);roof(h,deck,.12,.2);return h};
const flank=(h,a,b,n,ys,doors)=>[1,5].forEach(e=>{ys.forEach(y=>{lights(h,e,a,b,n,y)});doors.forEach(x=>door(h,e,x,h.y0+.13,.18))});
const S1=tier(-50,46.6,11.3,17,20.2,{f:.3,cf:2.6,ca:.4}),S2=tier(-47,45.6,9.3,20.2,25.8,{f:.4,cf:2.6,ca:.5}),S3=tier(-19,44.8,9.9,25.8,28.8,{f:.4,a:.2,cf:2.6,ca:.8}),S4=tier(6,44,9.3,28.8,31.8,{f:.4,a:.2,cf:2.4,ca:.8}),S5=tier(27,43.4,9.2,31.8,35,{f:-.4,cf:2.3,ca:.6,s:-.03});
flank(S1,-46,41,38,[18.3],[-48,-33.4,-17,3.2,19,34,42.8]);flank(S2,-28,41.5,30,[21.4,24],[-45,-31,-18.4,-6,6,18,30,42]);flank(S3,-15.4,40.6,24,[27],[-17.6,2,21,38.8]);flank(S4,9,40,13,[29.9],[7.6,24.4]);
[[S1,18.3],[S2,21.4],[S2,24],[S3,27],[S4,29.9]].forEach(q=>{lights(q[0],7,-6,6,7,q[1]);[0,6].forEach(e=>[.28,.72].forEach(c=>q[0].put(e,c,q[1]+.12,.56,.62,glass,.2)))});
[-4,4].forEach(z=>door(S1,7,z,17.1,.18));[-5,0,5].forEach(z=>door(S3,3,z,25.95,.18));louvre(S3,3,2.6,26.4,2.4,1.6,.18);louvre(S3,3,-2.6,26.4,2.4,1.6,.18);[-6,6].forEach(z=>door(S4,3,z,28.95,.18));lights(S4,3,-4,4,4,29.9);
windows(S5,7,-6.7,6.7,11,33,1.15,sup,.14);[0,6].forEach(e=>windows(S5,e,.06,.94,3,33,1.15,sup,.14));[1,5].forEach(e=>{windows(S5,e,31.6,40.4,7,33,1.15,sup,.14);door(S5,e,29.4,31.95,.18)});[-5,5].forEach(z=>door(S5,3,z,31.95,.18));louvre(S5,3,0,32.4,4,1.5,.18);
[S1].forEach(h=>roofRail(h,wire,2.1,.15,[3]));[S2,S3,S4,S5].forEach(h=>roofRail(h,wire,2.1,.18));
SS.forEach(s=>{const e=s>0?1:5;
 // bridge wings out to the side, green band round the house front, side louvres
 B(3.6,.24,3.2,trim,39.6,31.7,s*10.7);[37.9,41.3].forEach(x=>{B(.12,1.15,3.1,sup,x,31.9,s*10.75);L([x,31.8,s*12],[x,29.4,s*9.2],.11,sup)});B(3.6,1.15,.12,sup,39.6,31.9,s*12.25);C(.17,.2,1.2,dark,40.6,31.9,s*11.4,root,10);C(.28,.28,.32,pale,38.8,33,s*12,root,12);
 [-38,-12,10,28].forEach(x=>louvre(S1,e,x,18.2,2,1,.22));[-24,-10].forEach(x=>louvre(S3,e,x+14,26.9,1.8,1,.22));
 for(const x of[-40.6,-36.2])louvre(S2,e,x,22.4,2.6,1.8,.2);
 steps(-34,20.3,-37.4,25.8,s*9.95,wire,.8);steps(-19.6,25.9,-16.4,28.8,s*7,wire,.8);steps(5.4,28.9,8.4,31.8,s*7,wire,.8);
 for(let i=0;i<4;i++){raft(-31+i*1.5,20.3,s*10.7);raft(-14+i*1.5,28.92,s*8.9);raft(12+i*1.5,31.92,s*8.4)}
 // pipes and lamps along the promenade
 for(let x=-44;x<42;x+=4.3){S2.put(e,x+1.2,22.9,.24,.18,pale,.36);S1.put(e,x,19.5,.24,.18,pale,.3)}S2.put(e,0,23,82,.1,trim,.16);S1.put(e,-2,17.65,88,.09,trim,.14)});
// ---- after deck: hangar in the after end of the house, two shut doors facing the pad
[-4.2,4.2].forEach(z=>{S2.put(3,z,20.45,6.6,4.6,trim,.16);S2.put(3,z,20.45,6.1,4.35,dim,.24);for(let k=0;k<9;k++)S2.put(3,z,20.6+k*.48,6.1,.06,dark,.3)});S2.put(3,0,25.15,15.4,.26,band,.3);S2.put(3,0,20.4,.9,2,trim,.2);
{const c=house(-46.2,-41.6,3,25.8,28,sup,{a:.3,cf:.5,ca:.5});roof(c,deck,.1,.15);lip(c,trim);[2,3,4].forEach(e=>e==3?windows(c,3,-2,2,4,26.7,.85,sup,.12):c.put(e,.5,26.7,.5,.85,glass,.14))}
const PY=20.42,D1=house(-84.6,-49.6,9.9,16.95,20,sup,{ca:.8});plate([[-88,-11.2],[-50.2,-12],[-50.2,12],[-88,11.2]],19.75,20.25,trim,root,0);plate([[-87.7,-10.9],[-50,-11.7],[-50,11.7],[-87.7,10.9]],20.2,PY,fd,root,0);
flank(D1,-80,-53,10,[18.2],[-82.6,-66,-51.6]);[1,5].forEach(e=>[-74,-60].forEach(x=>louvre(D1,e,x,18.1,2.2,1,.22)));[-5,5].forEach(z=>door(D1,3,z,17.1,.18));louvre(D1,3,0,17.8,3.6,1.6,.18);
SS.forEach(s=>{const zp=x=>mix(11.2,12,(x+88)/37.8);each(-85.6,-52,11,x=>{L([x,19.8,s*(zp(x)-.5)],[x,17.6,s*9.8],.1,trim);B(.16,.3,2,trim,x,19.5,s*(zp(x)-1.2))});
 for(let i=0;i<13;i++){const x=-86.4+i*2.9,g=group(x,20.15,s*(zp(x)-.05));g.rotation.x=-s*.16;B(2.8,.06,1.25,dim,0,0,s*.62,g);[-1.3,0,1.3].forEach(u=>B(.07,.09,1.3,wire,u,-.03,s*.65,g));B(2.85,.09,.07,wire,0,0,s*1.26,g)}
 B(36,.07,.2,line,-69,PY,s*10.3).rotation.y=-s*.02;each(-84,-53,8,x=>C(.13,.17,.2,trim,x,PY-.02,s*(zp(x)-.55),root,10));steps(-49.8,20.2,-46.4,17.1,s*11.5,wire,.5)});
{const c=-70;O(7.1,7.7,tm,c,PY+.12,0);O(5.5,5.8,line,c,PY+.11,0);SS.forEach(s=>B(3,.08,.36,line,c,PY,s*1.15));B(.36,.08,2,line,c,PY,0);B(9.4,.08,.2,line,-82.6,PY,0);B(11,.08,.2,line,-56.6,PY,0);[-87,-51.6].forEach(x=>B(.2,.08,20.6,line,x,PY,0));B(.6,.08,20,tm,-86.2,PY,0);each(-84,-53,10,x=>B(.06,.05,21.6,dark,x,PY-.02,0));[-7.4,-3.7,3.7,7.4].forEach(z=>B(36,.05,.06,dark,-69,PY-.02,z));
 [[-63,3,6,2.4],[-76,-2,5,3.4],[-58,-4,4,2]].forEach(q=>B(q[2],.02,q[3],grimeM,q[0],PY+.06,q[1]));each(-82,-56,8,x=>[-8.6,-5.4,-2.2,2.2,5.4,8.6].forEach(z=>C(.13,.13,.05,dark,x,PY-.01,z,root,8)));
 helicopter(c+1,PY+.02,0,.05,pale,wht(paint(0xffffff),0xb4bab6),false);B(2.4,1.2,1.4,trim,-52.4,PY-.02,-9);B(2.4,.5,1.3,dull,-53,PY+.25,9);B(.8,.6,1.1,dull,-53.6,PY+.7,9);[-.8,.8].forEach(u=>Z(.28,1.4,mats.rubber,-53+u,PY+.27,9))}
// ---- funnel: one broad raked casing with twin uptakes and wing grilles
{const x=-29.6,y=t=>mix(29,40.4,t),E=(k,t)=>egg(x-t*1.5,mix(5.6,4.4,t)+k,mix(3.8,3.2,t)+k,4.6,24),sl=(a,b,m,k)=>frustum(E(k,a),E(k,b),y(a),y(b),m);
 const c=house(-39,-21.6,6.2,25.75,29,sup,{a:.3,f:.3,cf:.8,ca:.8});lip(c,trim);roof(c,deck,.1,.2);roofRail(c,wire,2,.15);[1,5].forEach(e=>{[-35.6,-30.4,-25.2].forEach(q=>louvre(c,e,q,26.7,3.4,1.5,.2));door(c,e,-22.9,25.95,.18)});[-3,3].forEach(z=>{door(c,3,z,25.95,.18);door(c,7,z,25.95,.18)});
 sl(-.02,.88,sup,0);sl(.88,1,soot,.05);sl(.62,.8,tm,.09);sl(.5,.6,band,.08);sl(0,.04,trim,.25);sl(.985,1.02,dark,.18);[-1.6,1.6].forEach(z=>[-3,.2].forEach(q=>{C(.72,.8,1.3,dark,x-1.4+q,40.4,z,root,18);C(.6,.6,.06,soot,x-1.4+q,41.68,z,root,18)}));C(.35,.4,1.7,dark,x+1.4,40.4,0,root,14);
 SS.forEach(s=>{B(5,2.7,.2,dark,x-.4,30.3,s*3.72);for(let i=0;i<6;i++)B(5.1,.12,.3,dim,x-.4,30.5+i*.42,s*(3.78-i*.012))});rungs(x+5.2,0,29.1,35.8,wire);
 [[-37.4,-3.6],[-37.4,3.6],[-37.4,0]].forEach(q=>fan(q[0],29.1,q[1],.95));SS.forEach(s=>{mush(-22.6,29.1,s*4.4,1.2);mush(-41.4,25.9,s*7.6,1.3);mush(-24,25.9,s*8,1.3)})}
crane(-43.6,25.9,6.4,1.6,6.6,.1);
// ---- roof plant, domes, masts
[[-15,0],[-9,-4.6],[-9,4.6],[-3,0],[1.6,-5],[1.6,5]].forEach(q=>fan(q[0],28.92,q[1],1.05));[[-12,-2.4],[-6,2.6],[-2,-6.6],[-2,6.6],[3.8,1.8]].forEach(q=>mush(q[0],28.92,q[1],1.2));SS.forEach(s=>{L([-16.6,29.5,s*3],[4.6,29.5,s*3],.1,trim);for(let x=-16;x<5;x+=3.4)B(.1,.6,.1,trim,x,28.9,s*3)});
[[10,-3],[10,3],[18,-5.4]].forEach(q=>fan(q[0],31.92,q[1],1));locker(17,31.92,1,4,1.8,3.4,sup);[[14,5.6],[21,3.6],[23.6,-3]].forEach(q=>mush(q[0],31.92,q[1],1.1));B(.7,.08,12,tm,25.4,31.92,0);
dome(20.6,31.92,6.4,1.35);dome(24.4,31.92,-6.6,1.35);dome(29.6,35.1,5.8,1.75);dome(29.6,35.1,-5.8,1.75);dome(40.4,35.1,6.2,.6);
B(.7,.08,13,tm,42.4,35.1,0);[[37.6,-6.4],[38.4,5]].forEach(q=>locker(q[0],35.12,q[1],1.3,.8,1.1));SS.forEach(s=>{C(.16,.2,.9,dark,41.4,35.1,s*3.6,root,8);Z(.32,.5,dark,41.4,36.2,s*3.6,root,14)});
// worn walkways and stains on the open decks
[[-6,28.92,0,20,1.5],[16,31.92,8,17,1.1],[16,31.92,-8,17,1.1],[-43.2,25.92,-4.6,1.3,7]].forEach(q=>B(q[3],.03,q[4],fd,q[0],q[1],q[2]));[[54,TD,5.6,9,3],[55,TD,-6,7,2.4],[70,fk(70),0,6,3],[-10,28.92,5.6,8,3],[20,31.92,0,6,4],[36,35.12,-3,6,4],[-41,25.92,5,4,6]].forEach(q=>B(q[3],.05,q[4],grimeM,q[0],q[1]+.01,q[2]));
// enclosed plated foremast with two radar platforms
{const x=35;frustum([[x-1.7,-1.3],[x+1.5,-1.3],[x+1.5,1.3],[x-1.7,1.3]],[[x-1.1,-.6],[x+.4,-.6],[x+.4,.6],[x-1.1,.6]],35,46,sup);[1,-1].forEach(s=>L([x-.3,35.1,s*3.6],[x-.3,42,s*.8],.15,sup));[38.6,42.6].forEach((y,i)=>{platform(x+1,y,0,1.9-i*.2,1.5-i*.2,trim);SS.forEach(s=>L([x+2.4,y,s*.9],[x+.7,y-1.6,s*.7],.08,sup))});barRadar(x+1.7,38.74,0,3.4,.5);barRadar(x+1.6,42.74,0,2.6,-.7);platform(x-.3,46,0,1.2,1.2,trim);C(.1,.2,4.6,trim,x-.5,46.1,0,root,12);C(.3,.3,.4,dark,x-.5,50.4,0,root,14);C(.03,.05,2,dark,x-.5,50.7,0,root,6);S(.55,pale,x+.4,46.7,0);C(.2,.25,.3,trim,x+.4,46,0);
 SS.forEach(s=>{L([x-.3,44.2,s*.5],[x-.5,44.8,s*5.4],.09,sup);L([x-.5,48.4,0],[x-.5,48.7,s*2.2],.06,trim);[2,3.6,5.1].forEach(z=>{C(.04,.04,1.4,dark,x-.45,44.3+z*.11,s*z,root,5);B(.22,.36,.22,trim,x-.45,44+z*.11,s*z)});[3,4.8].forEach(z=>L([x-.45,44.5,s*z],[28.4,35.1,s*(z+1.6)],.022,dark,root,3));C(.06,.09,.6,dark,42,35.1,s*7.4,root,8);C(.02,.04,7,dark,42,35.6,s*7.4,root,6)});rungs(x-1.75,0,35.1,45.6,wire)}
// slim after mast
lattice(-14.6,0,28.8,40,.9,.45,5,sup,.11);platform(-14.6,40,0,1,1,trim);barRadar(-14.4,40.12,.1,2.2,.8);C(.07,.12,2.6,trim,-15.3,40,0,root,8);SS.forEach(s=>{L([-14.6,37.6,s*.4],[-14.6,37.9,s*3],.07,sup);[1.7,2.9].forEach(z=>C(.04,.04,1.2,dark,-14.6,37.7+z*.07,s*z,root,5))});
// ---- totally enclosed lifeboats, five a side in gravity davits
const boat=(x,s)=>{const zi=9.3,z=zi+1.75,y=20.2,g=group(x,y+1.75,s*z);body([[4.7,.45,.12,.1],[4.35,.3,.5,.55],[3.1,.02,.82,1.1],[-3,0,.85,1.18],[-4.3,.1,.7,.9],[-4.6,.2,.3,.4]],pale,g,2.5,16);body([[4.45,.62,.1,.2],[3.8,.72,.5,.8],[2.6,.8,.82,1.08],[-2.9,.8,.88,1.14],[-4.1,.72,.6,.85],[-4.4,.62,.15,.3]],org,g,3,16);B(1.5,.62,1.1,org,-2.9,1.45,0,g);SS.forEach(q=>B(1.1,.3,.06,glass,-2.9,1.68,q*.55,g));B(.06,.3,.8,glass,-2.12,1.68,0,g);SS.forEach(q=>{each(-1.6,2.6,5,u=>B(.42,.24,.06,glass,u,.9,q*1.1,g));B(7.2,.07,.07,dark,-.1,.36,q*1.17,g);B(.9,.95,.06,trim,.4,.45,q*1.12,g)});X(.05,.05,5.4,dark,.2,1.72,0,g,6);
 [-3.1,3.1].forEach(u=>{B(.3,.26,2.4,trim,x+u,y-.02,s*(zi+1.3));L([x+u,y,s*(zi+.2)],[x+u,y+3.5,s*(zi+.35)],.15,sup);L([x+u,y+3.5,s*(zi+.35)],[x+u,y+3.8,s*(zi+1.9)],.14,sup);L([x+u,y+2.4,s*(zi+.28)],[x+u,y+3.7,s*(zi+1.2)],.08,sup);L([x+u,y+3.75,s*(zi+1.75)],[x+u,y+2.9,s*z],.035,dark);B(.4,.34,.5,dim,x+u,y+.2,s*(zi+1.4))});B(.9,.7,.7,dim,x,y,s*(zi+.5))};
SS.forEach(s=>[37.4,25.6,13.8,2,-9.8].forEach(x=>boat(x,s)));
// ---- quarterdeck and transom
SS.forEach(s=>{capstan(-86.4,TD,s*4.4,1);mush(-86.6,TD,s*7.4,1)});rail([[-88.1,TD,-10.2],[-88.1,TD,10.2]],wire,1.05,2,rr);B(.2,1,20.6,tm,-88.42,15.25,0);B(.2,1.1,17.6,band,-88.42,12.2,0);C(.04,.07,3.4,dark,-87.6,PY-.1,0,root,6);
{const o=add(new T.PlaneGeometry(5,2.5),num,-88.44,10.6,0);o.rotation.y=-PI/2;o.castShadow=false}
} });
