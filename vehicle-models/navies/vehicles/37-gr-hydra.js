registerVehicle({ id:'gr-hydra', nation:'Greece', name:'Hydra class', role:'General-purpose frigate', naval:true, draft:4.3,
build(K){
const H={draft:4.3,full:2.7,stern:y=>-57.6+Math.max(0,4.3-y)*.8,stem:y=>y>4.3?50.6+(y-4.3)*1.02:50.6-(4.3-y)*.8,
 deck:[[0,6.5],[.2,7.15],[.45,7.4],[.64,7.15],[.78,5.95],[.89,3.75],[.96,1.75],[1,.14]],water:[[0,5.3],[.2,6.4],[.42,6.9],[.6,6.45],[.75,4.75],[.88,2.35],[1,.07]],
 sheer:[[0,9.6],[.4,9.6],[.6,9.75],[.8,10.6],[1,12.2]],keel:[[0,3.3],[.1,2.4],[.24,.6],[.34,0],[.6,0],[1,0]]}, rr=.028;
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
 const r=nm(group(0,3.6,0,h),'rotor_1');C(.15,.2,.55,dark,0,0,0,r,10);C(.42,.42,.18,dark,0,.45,0,r,12);r.rotation.y=.5;for(let i=0;i<4;i++){const q=group(0,.52,0,r);q.rotation.set(0,folded?PI+[-.5,-.2,.1,.4][i]:i*PI/2,-.02,'YXZ');B(7.7,.06,.44,mats.rubber,4.2,0,0,q);B(.9,.12,.2,dim,.7,-.03,0,q)}
 const q=nm(group(-9.55,4.55,.24,h),'rotor_2');Z(.1,.4,dark,0,0,-.05,q,8);for(let i=0;i<4;i++){const b=group(0,0,.12,q);b.rotation.z=.4+i*PI/2;B(.18,1.6,.05,mats.rubber,0,0,0,b)}return h};
const screw=(n,x,y,z,r,k)=>{const g=nm(group(x,y,z),'propeller_'+n);X(.16*r,.24*r,.7*r,mats.brass,0,0,0,g);for(let i=0;i<k;i++){const q=group(0,0,0,g);q.rotation.x=i*2*PI/k;const b=B(.1*r,.86*r,.5*r,mats.brass,0,.12*r,0,q);b.rotation.y=.55}};
const sm={flatShading:false};
const hullM=paint(0x838b91,sm),sup=paint(0x878f95),deck=paint(0x3b4144),fd=paint(0x363a3d),low=paint(0x552a26,sm),boot=M(0x1e2022,sm),trim=paint(0x7e888d),dim=paint(0x687277),dark=M(0x393e41),soot=M(0x1a1b1c),lidM=paint(0x747e83),
 pale=M(0xc2c5c4),buoy=M(0xb4b6b0),line=M(0xc9cac4),seam=M(0x747e84),glass=M(0x15232b,{roughness:.3}),wire=M(0x757d82),face=M(0xa5a59a),bul=paint(0x8b949a,{side:T.DoubleSide,flatShading:false}),num=decal('452','#e6e8e6','#14181b');
// hull
shell(Ky,()=>3.9,low,10,0,1,80,1.7);shell(()=>3.9,()=>4.75,boot,1);shell(()=>4.75,Sh,hullM,6);stem(low,.1,3.9);stem(boot,3.9,4.75);stem(hullM,4.75,12.2);transom(low,3.3,3.9);transom(boot,3.9,4.75);transom(hullM,4.75,9.6);cap(deck);
shell(Sh,u=>Sh(u)+1*cl((u-.87)/.03),bul,1,.87,1,20);
body([[52,1.3,.2,.2],[50.6,1.35,1,.8],[47,1.4,1.38,1.2],[42,1.45,1.42,1.15],[36,1.6,1.2,.6]],low,root,2,16);
SS.forEach(s=>{
 skinP(-57.3,56,x=>dk(x)-1.12,x=>dk(x)-.66,tm,s,.07,60);
 for(let x=-52;x<50;x+=6)skinP(x,x+.05,5,q=>dk(q)-.05,seam,s,.05,1,5);[6.3,7.8].forEach(y=>skinP(-57,47,y,y+.05,seam,s,.05,50));
 skinP(33.6,41.2,5.9,9.3,num,s,.09,8,4);
 each(-44,34,20,x=>{const y=dk(x)-2;const o=Z(.17,.16,glass,x,y,s*side(x,y),root,10)});each(-54,44,12,x=>skinP(x,x+.5,q=>dk(q)-.3,q=>dk(q)-.08,dark,s,.06));
 [[-30,.5],[-12,.7],[8,.4]].forEach(q=>skinP(q[0],q[0]+1.6,5.6,6.3,dark,s,.06));
 // anchor in its pocket
 skinP(46.6,48.6,q=>dk(q)-3,q=>dk(q)-1.5,dim,s,.06);{const y=dk(47.6)-3.1;L([47.6,y+1.4,s*(side(47.6,y+1.4)+.14)],[47.5,y,s*(side(47.5,y)+.2)],.13,dark);L([46.8,y+.35,s*(side(46.8,y+.35)+.18)],[47.5,y-.1,s*(side(47.5,y)+.2)],.14,dark);L([48.2,y+.35,s*(side(48.2,y+.35)+.18)],[47.5,y-.1,s*(side(47.5,y)+.2)],.14,dark)}
 // draught marks, bilge keel, shaft, propeller, rudder, fin stabiliser
 for(let i=0;i<5;i++)[-56,46].forEach(x=>skinP(x,x+.3,5+i*.45,5.17+i*.45,line,s,.07));
 grid(12,1,(u,v)=>{const x=mix(-18,16,u);return[x,1.1-v*.5,s*(side(x,1.1)+v*.55-.05)]},low,s<0);
 L([-30,1.7,s*2.6],[-50.4,1.75,s*3.2],.2,dark);L([-49,1.8,s*3.2],[-49,3.5,s*2.6],.13,low);L([-49,1.8,s*3.2],[-49,3.4,s*4],.13,low);screw(s>0?1:2,-51,1.75,s*3.2,1.62,5);
 B(2,3,.28,low,-54,.55,s*3.1);B(2.4,.16,2.4,low,4,1.4,s*(side(4,1.5)+.6)).rotation.x=s*.35;
 bitts(49.6,dk(49.6),s*1.9,.8);bitts(31,dk(31),s*(side(31,10)-.8),.8);bitts(-19,9.6,s*6.55,.75);
 capstan(45.6,dk(45.6),s*.95,.75);L([46,dk(46)+.12,s*.95],[50.6,dk(50.6)+.12,s*.7],.08,dark);
 // breakwater
 {const y=dk(43.2);const o=B(.1,.85,3.7,sup,42.6,y-.1,s*1.75);o.rotation.y=s*.38;each(.6,3,4,z=>L([42.2-z*.36,y,s*z],[42.95-z*.4,y+.65,s*z],.05,sup))}
 mush(40.6,dk(40.6),s*3.2);mush(33,dk(33),s*4.7);mush(28.2,dk(28.2),s*5.9,.9);locker(30.4,dk(30.4),s*3.6,1.1,.6,.7);
});
edgeRail(-35,45.5,46,wire,.18);
L([57.6,12.1,0],[57.9,15,0],.05,wire);[[48.6,0],[38.2,2.6],[30.5,0]].forEach(q=>{B(1.1,.3,1.1,trim,q[0],dk(q[0])-.08,q[1]);B(.85,.08,.85,dim,q[0],dk(q[0])+.22,q[1])});
B(.12,.06,5.2,tm,47,dk(47)+.02,0);
each(29,45,6,x=>B(.06,.05,side(x,dk(x))*1.85,seam,x,dk(x)-.01,0));
// 127 mm gun
{const x=35.6,y=dk(x);C(1.85,1.95,.4,dim,x,y-.12,0,root,24);const t=nm(group(x,y+.26,0),'turret_1');[[0,0,2.1,1.5],[1.2,-.08,1.98,1.44],[1.9,-.32,1.66,1.3],[2.35,-.62,1.2,1.05],[2.5,-.72,.95,.85]].forEach((q,i,a)=>{if(i){const o=a[i-1];frustum(egg(o[1],o[2],o[3]),egg(q[1],q[2],q[3]),o[0],q[0],sup,t)}});B(1.1,.07,1.1,tm,-.75,2.49,0,t);B(.08,1.3,.9,trim,-2.1,.35,0,t);SS.forEach(s=>B(1,1.1,.07,trim,-.8,.2,s*1.48,t));C(.18,.2,.3,trim,.1,2.4,.6,t,8);
 const b=nm(group(1.3,1.25,0,t),'barrel_1');b.rotation.z=.1;B(1.2,.75,.62,dim,.2,-.37,0,b);X(.2,.24,1.4,trim,1.2,0,0,b);X(.1,.15,5,dark,3.6,0,0,b);X(.14,.14,.45,dark,5.9,0,0,b)}
// ---- layered forward superstructure
const A1=house(1,27.6,6.45,9.55,12.4,sup,{f:.9,s:.2,cf:2.6}),A2=house(2.6,21.6,5.9,12.4,15.1,sup,{f:.5,a:.2,s:.25,cf:2}),A3=house(7,20.6,5.6,15.1,17.9,sup,{f:-.35,s:-.05,cf:1.9,ca:.8});
[A1,A2].forEach(h=>{lip(h,trim,.12);roof(h,deck,.08)});lip(A3,sup,.35);roof(A3,deck,.08,.2);
roofRail(A1,wire,1.9,.15);roofRail(A2,wire,1.9,.15,[7]);roofRail(A3,wire,1.9,.1);
windows(A3,7,-3.5,3.5,7,16.35,.95,sup);windows(A3,0,.08,.92,3,16.35,.95,sup);windows(A3,6,.08,.92,3,16.35,.95,sup);
B(.5,.07,6,tm,18.9,17.96,0);each(-2.4,2.4,5,z=>B(.5,.08,.08,dark,21.1,16.95,z));
SS.forEach(s=>{const e=s>0?1:5;
 windows(A3,e,11.6,18.2,6,16.35,.95,sup);door(A3,e,10,15.2);louvre(A3,e,8.4,15.7,1.1,1.2);
 // bridge wing
 B(3.6,.16,1.75,trim,15.8,15.05,s*6.45);[14,17.6].forEach(x=>{B(.09,1.05,1.7,sup,x,15.2,s*6.5);L([x,15.1,s*7.2],[x,13.5,s*5.8],.07,sup)});B(3.65,1.05,.09,sup,15.8,15.2,s*7.3);C(.12,.16,1.1,dark,16.8,15.2,s*6.8,root,8);S(.24,dark,16.8,16.4,s*6.8);C(.16,.16,.35,pale,14.6,16.2,s*7.1,root,10);
 door(A2,e,18,12.5);door(A2,e,6,12.5);louvre(A2,e,11.4,13,2.6,1.4);ports(A2,e,14.2,16.6,3,13.7,.4,.4);louvre(A2,e,8.6,13.2,1.4,1);pipe(A2,e,4,18.8,14.75);
 [4,13,23].forEach(x=>door(A1,e,x,9.75));[7,10,16.4].forEach(x=>louvre(A1,e,x,10.4,1.7,1.2));ports(A1,e,18.4,21.4,3,11,.38,.38);pipe(A1,e,2,24,12.05);A1.put(e,20,10,.5,.7,mats.red,.2);A1.put(e,14.6,10.3,.6,.9,trim,.22);
 // cable runs and vertical stiffeners
 each(3.5,24,11,x=>A1.put(e,x,9.7,.05,2.6,seam,.06));each(4,19,9,x=>A2.put(e,x,12.5,.05,2.5,seam,.06));
 steps(4.6,9.65,2.4,12.45,s*6.85,wire,.7);steps(5.6,12.45,7.6,15.1,s*5.95,wire,.65);
 raft(9.4,12.5,s*5.9);raft(20.2,12.5,s*5.0-s*.1);
 // decoy launcher
 {const g=group(22.2,12.45,s*4.3);g.rotation.y=-s*.75;B(1.2,.35,1.1,trim,0,0,0,g);for(let i=0;i<6;i++){const c=C(.09,.09,1.1,dark,-.35+(i%3)*.35,.28,i<3?-.25:.25,g,8);c.rotation.z=-.5}}
 windows(A2,s>0?0:6,.2,.8,2,13.5,.7,sup);
 // satcom domes
 C(.35,.5,.9,trim,9.2,17.9,s*4.3,root,12);S(.72,pale,9.2,19.3,s*4.3);C(.18,.22,.7,trim,18,17.9,s*4.2,root,10);S(.36,pale,18,18.8,s*4.2);
 L([8,17.9,s*5.2],[7.2,26,s*5.9],.04,dark);
});
ports(A1,7,-2.6,2.6,4,11,.4,.4);door(A1,7,0,9.75);ports(A2,7,-2.8,2.8,3,13.6,.6,.55);door(A3,3,2.4,15.2);door(A2,3,-2.4,12.5);door(A1,3,0,9.75);louvre(A2,3,2,13,2.4,1.4);
rungs(6.9,-2.6,15.2,18,wire);locker(11.2,18,-1.9,1.3,.8,1);locker(12.6,18,2.4,.9,1.1,.8);
// fire-control directors
const stir=(x,y,z,r)=>{C(.7,.95,1.1,trim,x,y-.04,z,root,16);const g=spin(x,y+1.04,z,r);C(.62,.62,.25,dim,0,0,0,g,16);SS.forEach(s=>B(.5,1.4,.2,trim,-.1,.2,s*.72,g));const q=group(0,1.25,0,g);q.rotation.z=.18;B(.9,.85,1.1,sup,-.3,-.42,0,q);X(.95,.35,.42,sup,.3,0,0,q,20);X(.93,.93,.04,face,.53,0,0,q,20);[0,1,2].forEach(i=>L([.5,.85*Math.cos(i*2.1),.85*Math.sin(i*2.1)],[1.3,0,0],.025,dark,q,4));X(.1,.12,.22,dark,1.3,0,0,q,10)};
stir(16.2,17.98,0,.25);
// close-in guns
const phal=(n,x,y,z,r)=>{C(1.15,1.25,.55,trim,x,y-.04,z,root,20);const t=nm(group(x,y+.5,z),'turret_'+n);t.rotation.y=r;B(1.5,.35,1.7,sup,0,0,0,t);SS.forEach(s=>B(.8,1.5,.28,sup,-.1,.3,s*.7,t));C(.58,.58,1.5,pale,-.15,1.45,0,t,20);S(.58,pale,-.15,2.95,0,t);const b=nm(group(.15,1.05,0,t),'barrel_'+n);b.rotation.z=.12;B(.9,.65,.8,dim,0,-.32,0,b);X(.22,.22,.7,dark,.7,0,0,b);X(.11,.11,1.2,soot,1.5,0,0,b,10)};
phal(2,24.3,12.45,0,0);
// foremast: lattice with radar platforms and yards
lattice(9.6,0,17.9,27.2,1.35,.75,5,sup,.12,-.5);platform(9.4,22.6,0,1.5,1.7,trim);platform(9.1,27.1,0,1.45,1.45,trim);
C(.45,.6,1,trim,9.1,27.2,0,root,14);{const g=spin(9.1,28.15,0,.7);C(.5,.5,.25,dim,0,0,0,g,14);B(.35,1.15,2.9,pale,.15,.35,0,g).rotation.z=-.15;B(.6,.7,1.2,trim,-.3,.3,0,g)}
C(.12,.22,5.2,trim,8,27.1,0,root,10);C(.42,.42,.5,dark,8,32.3,0,root,14);C(.03,.05,1.8,dark,8,32.8,0,root,6);L([8,29.9,0],[9.1,27.2,.8],.05,sup);L([8,29.9,0],[9.1,27.2,-.8],.05,sup);
barRadar(10.5,22.72,0,2.6,.5);
SS.forEach(s=>{L([9.2,25.2,s*.8],[8.9,25.9,s*4.8],.09,sup);L([9.3,24,s*.9],[9,25.6,s*3],.05,sup);L([8,30.6,0],[7.9,30.9,s*2.3],.06,trim);[1.8,3.2,4.6].forEach(z=>{C(.035,.035,1.3,dark,9,25.3+z*.12,s*z,root,5);B(.2,.4,.2,trim,9,24.9+z*.14,s*z)});C(.03,.03,1,dark,7.9,30.85,s*2.1,root,5);
 B(.8,1.2,.4,dim,9.4,22.72,s*1.75);B(.6,.9,.12,face,9.4,22.85,s*2);[2.2,4.2].forEach(z=>L([8.95,25.6,s*z],[3.4,15.1,s*(z*.4+3)],.015,dark,root,3))});rungs(8,0,18,27,wire);
// ---- midships: Harpoon canisters athwartships on a low house
const M1=house(-6,1,5.4,9.55,12.4,sup,{s:.1});roof(M1,deck,.08);
[[-.9,1],[-3.9,-1]].forEach(([x,s])=>{const g=group(x,12.45,0);g.rotation.y=-s*PI/2;const q=group(0,1.15,0,g);q.rotation.z=.33;SS.forEach(d=>[0,.8].forEach(h=>{X(.34,.34,4.7,lidM,0,h,d*.42,q,16);[-1.9,-.7,.7,1.9].forEach(u=>X(.39,.39,.1,trim,u,h,d*.42,q,16));[2.36,-2.36].forEach(u=>X(.37,.37,.08,dim,u,h,d*.42,q,16))}));
 [-1.4,1.4].forEach(u=>{const y=u*.33+.85;SS.forEach(d=>{B(.14,y+.1,.14,dark,u,-.04,d*.7,g);L([u,0,d*.7],[u+.7,y>1?.9:.35,d*.7],.05,dark,g)});B(.2,.16,1.6,dark,u,y-.05,0,g)});B(3.9,.08,1.7,trim,0,0,0,g)});
SS.forEach(s=>{const e=s>0?1:5;door(M1,e,-1,9.75);louvre(M1,e,-3.7,10.3,2,1.3);rail([[-5.8,12.4,s*5.2],[.8,12.4,s*5.2]],wire,1.05,1.7);});
// ---- funnel deckhouse, twin canted funnels side by side
const F1=house(-20.5,-6,6.3,9.55,12.4,sup,{s:.2});lip(F1,trim,.1);roof(F1,deck,.08);
SS.forEach(s=>{const e=s>0?1:5,z0=s*3.55,zt=s*4.35,oct=(x0,x1,z,w,c)=>[[x0+c,z-w],[x1-c,z-w],[x1,z-w+c],[x1,z+w-c],[x1-c,z+w],[x0+c,z+w],[x0,z+w-c],[x0,z-w+c]],y=t=>mix(12.4,19.4,t),sec=t=>oct(mix(-17.6,-16.8,t),mix(-9,-10.2,t),mix(z0,zt,t),mix(1.95,1.5,t),.55);
 const slab=(a,b,m,k=0)=>{const g=t=>{const q=sec(t),cx=(q[0][0]+q[1][0])/2,cz=(q[0][1]+q[4][1])/2;return q.map(v=>[v[0]+Math.sign(v[0]-cx)*k,v[1]+Math.sign(v[1]-cz)*k])};frustum(g(a),g(b),y(a),y(b),m)};
 slab(0,.86,sup);slab(.86,1,soot,.04);slab(.7,.79,tm,.06);slab(.0,.03,trim,.12);slab(.45,.47,trim,.1);slab(.985,1.015,dark,.12);
 [-15.2,-13.4,-11.8].forEach(x=>{C(.5,.55,.8,dark,x,19.3,zt,root,16);C(.42,.42,.05,soot,x,20.08,zt,root,16)});
 // intake louvres on both faces and forward
 [[1,1],[-1,-1]].forEach(([d])=>{const wz=t=>mix(z0,zt,t)+d*(mix(1.95,1.5,t)+.05);[[.08,.36,5],[.5,.66,3.4]].forEach(([a,b,w])=>{const m=(a+b)/2,o=B(w,(b-a)*7,.1,dark,-13.45,y(a),wz(m));o.rotation.x=Math.atan2((zt-z0)-d*.45,7);for(let i=0;i<5;i++){const t=mix(a,b,(i+.5)/5);B(w,.09,.2,trim,-13.45,y(t),wz(t))}})});
 rungs(-17.55,z0,12.5,18.6,wire);
 door(F1,e,-8.2,9.75);door(F1,e,-18.8,9.75);[-11.4,-15].forEach(x=>louvre(F1,e,x,10.2,2.4,1.5));pipe(F1,e,-20,-6.6,12);rail([[-20.3,12.4,s*6],[-6.2,12.4,s*6]],wire,1.05,1.8);each(-19.5,-7,8,x=>F1.put(e,x,9.7,.05,2.6,seam,.06));
 // boats under davits
 const bt=group(-1.4,10.75,s*6.65);body([[3.3,.35,.1,.1],[2.9,.2,.3,.45],[1.6,0,.4,.72],[-2.8,0,.4,.75],[-2.9,0,.05,.1]],dim,bt,2.6,14);SS.forEach(d=>{X(.24,.24,4.9,dark,-.45,.35,d*.72,bt,10);L([1.95,.35,d*.72],[3.2,.55,d*.1],.23,dark,bt,10)});B(1,.7,.7,trim,-.6,.2,0,bt);B(.06,.4,.6,glass,-.05,.8,0,bt);B(.45,.8,.45,soot,-3,.1,0,bt);[-1.8,1.4].forEach(u=>B(.18,1.2,1.3,dark,u,-1.2,0,bt));
 [-4.2,1.6].forEach(x=>{L([x,9.6,s*5.7],[x,13.6,s*5.9],.11,sup);L([x,13.6,s*5.9],[x,13.9,s*7],.1,sup);L([x,12.4,s*5.85],[x,13.7,s*6.7],.06,sup)});L([-4.2,13.85,s*6.9],[1.6,13.85,s*6.9],.05,dark);[-3,.4].forEach(x=>L([x,13.85,s*6.9],[x,11.1,s*6.7],.025,dark));
 // torpedo tubes, closed
 const tt=nm(group(-23.4,10.4,s*7-s*.2),'turret_'+(s>0?4:5));C(.35,.45,.8,dim,0,-.82,0,tt);[[0,.55],[.24,.1],[-.24,.1]].forEach(q=>{X(.2,.2,3,lidM,0,q[1],q[0],tt);[-1.5,-.5,.5,1.5].forEach(u=>X(.23,.23,.07,dim,u,q[1],q[0],tt))});
 raft(-9,12.45,s*5.5);raft(-19,12.45,s*5.4);
});
mush(-19.6,12.45,1.2,1.2);mush(-19.6,12.45,-1.2,1.2);fan(-13.4,12.5,0,.75);door(F1,3,0,9.75);
// main mast with long-range search radar, ahead of the funnels
lattice(-7.9,0,12.4,22.4,1.15,.7,5,sup,.11);platform(-7.9,22.3,0,1.35,1.35,trim);platform(-7.9,18.4,0,1.3,1.4,trim);C(.42,.55,.9,trim,-7.9,22.4,0,root,14);
{const g=spin(-7.9,23.25,0,-.5);C(.5,.5,.3,dim,0,0,0,g,14);B(.9,.5,1,trim,-.2,.3,0,g);grid(12,6,(u,v)=>{const a=(u-.5)*2,b=(v-.5)*2;return[.45+.55*a*a+.25*b*b,1.45+b*1.05*(1-.25*a*a),a*3]},paint(0x8f9898,{side:T.DoubleSide,flatShading:false}),false,g);[-1.6,0,1.6].forEach(z=>L([-.1,.6,z*.3],[.45+.55*(z/3)*(z/3),1.4,z],.05,dim,g));L([0,.5,0],[2.1,1.1,0],.05,dim,g);B(.25,.3,.7,dark,2.1,1,0,g);[-1,1].forEach(q=>L([.7,1.45+q*.85,q*1.2],[2.1,1.15,q*.2],.025,dim,g,4))}
SS.forEach(s=>{L([-7.9,20.6,s*.8],[-7.9,21.1,s*3.6],.07,sup);[2,3.4].forEach(z=>C(.03,.03,1.3,dark,-7.9,20.8+z*.06,s*z,root,5));C(.2,.2,.5,trim,-7.9,18.5,s*1,root,10);S(.32,pale,-7.9,19.2,s*1)});rungs(-9.1,0,12.5,22.2,wire);
// ---- hangar
const G=house(-35.6,-20.5,6.7,9.55,15.5,sup,{s:.3,a:.1});lip(G,trim,.1);roof(G,deck,.08);roofRail(G,wire,1.9,.15);
SS.forEach(s=>{const e=s>0?1:5;door(G,e,-22,9.75);door(G,e,-33.4,9.75);louvre(G,e,-26.6,10.6,2.4,1.6);louvre(G,e,-30.2,10.6,2,1.6);ports(G,e,-32.4,-23,5,13.6,.4,.4);pipe(G,e,-35,-21.4,15);pipe(G,e,-35,-21.4,12.7,.12);each(-34.6,-21.2,8,x=>G.put(e,x,9.7,.05,5.6,seam,.06));raft(-28.6,15.55,s*5.9);raft(-30.2,15.55,s*5.9);G.put(e,-24.6,10,.5,.7,mats.red,.2);
 L([-21.4,15.5,s*5.8],[-22,23.5,s*6.8],.04,dark);G.put(3,s*4.6,13.6,.5,.4,line,.3);});
G.put(3,0,9.75,5.6,4.7,lidM,.14);for(let i=0;i<10;i++)G.put(3,0,9.95+i*.45,5.5,.07,dim,.2);SS.forEach(s=>G.put(3,s*2.95,9.7,.25,4.95,trim,.36));G.put(3,0,14.55,6.2,.25,trim,.4);door(G,3,-5,9.75);rungs(-35.75,5.6,9.7,15.6,wire);G.put(3,3.9,12.4,1,.8,glass,.2);
// 16 vertical Sea Sparrow canisters in two rows, all shut
{B(3.3,.35,7.8,trim,-23.4,15.5,0);for(let i=0;i<8;i++)for(const d of SS){const z=(i-3.5)*.92;B(.8,1.5,.8,lidM,-23.4+d*.72,15.8,z);B(.72,.1,.72,dim,-23.4+d*.72,17.28,z);B(.1,.06,.5,dark,-23.4+d*1,17.37,z)}SS.forEach(s=>B(3.1,.1,.12,trim,-23.4,16.5,s*3.65))}
stir(-28,15.6,0,PI-.35);phal(3,-32.8,15.6,0,PI);B(.3,.07,9.6,tm,-35,15.56,0);fan(-28.2,15.6,3.6,.7);locker(-25.8,15.6,-4.4,1.2,.8,.9);
// ---- flight deck
{const y=9.72,c=-46.9;plate([[-57.3,-6.35],[-50,-6.6],[-35.7,-6.9],[-35.7,6.9],[-50,6.6],[-57.3,6.35]],9.55,y,fd,root,0);O(3.6,3.9,tm,c,y+.06,0);O(2.75,2.95,line,c,y+.06,0);
 [-1,1].forEach(s=>{B(21,.05,.14,line,-46.5,y,s*5.9);B(2,.05,.22,line,c,y,s*.75);B(9,.05,.1,line,-40.6,y,s*3)});B(.22,.05,1.5,line,c,y,0);B(21,.05,.12,line,-46.5,y,0);B(.16,.05,11.8,line,-56.9,y,0);B(.16,.05,11.8,line,-40.4,y,0);B(.3,.05,12.4,tm,-36.3,y,0);SS.forEach(s=>B(13,.05,.1,dark,-42,y,s*.35));each(-55,-38,5,x=>B(.05,.03,12.6,seam,x,y,0));
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)C(.09,.09,.05,dark,-54.5+i*4,y-.01,-4.8+j*2.4,root,8);
 // folding nets
 SS.forEach(s=>{for(let i=0;i<11;i++){const x=-56.2+i*1.9,z=side(x,9.6);const g=group(x,9.5,s*(z-.05));g.rotation.x=-s*.16;B(1.8,.04,1.05,dim,0,0,s*.55,g);[-.85,0,.85].forEach(u=>B(.06,.08,1.15,wire,u,-.02,s*.55,g));B(1.85,.08,.06,wire,0,0,s*1.1,g)}});
 for(let i=0;i<6;i++){const g=group(-57.5,9.5,-5+i*2);g.rotation.z=-.16;B(1,.04,1.9,dim,-.5,0,0,g);[-.9,0,.9].forEach(u=>B(1.05,.08,.06,wire,-.5,-.02,u,g));B(.06,.08,1.9,wire,-1,0,0,g)}
 helicopter(-45.4,y+.01,0,.03,paint(0x8d979b,sm),paint(0x7c868a),false)}
// transom: mooring openings and number
[-3.9,3.9].forEach(z=>{B(.16,1.3,2.8,dark,-57.6,7.2,z);B(.24,.1,3,trim,-57.62,8.5,z);B(.24,.1,3,trim,-57.62,7.1,z)});B(.14,.42,12.3,tm,-57.62,8.75,0);{const o=add(new T.PlaneGeometry(3.4,1.6),num,-57.63,7.8,0);o.rotation.y=-PI/2;o.castShadow=false}
} });
