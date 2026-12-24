registerVehicle({ id:'hospital', nation:'United States', name:'Hospital ship', role:'Floating hospital with helicopter deck', naval:true, draft:10,
build(K){
const H={draft:10,full:6,stern:y=>-135.4+Math.max(0,10-y)*.75,stem:y=>y>10?127.5+(y-10)*.62:127.5-(10-y)*.35,
 deck:[[0,12],[.05,14.3],[.13,15.9],[.24,16.1],[.75,16.1],[.85,15],[.92,11.4],[.97,6],[1,.7]],water:[[0,6.4],[.06,11.6],[.15,15.4],[.26,16.1],[.75,16.1],[.85,13.7],[.93,8],[1,.5]],
 sheer:[[0,19],[.7,19],[.88,19.4],[1,20.4]],keel:[[0,8.6],[.05,7.4],[.09,3.6],[.14,.2],[.17,0],[.5,0],[1,0]]}, rr=.05;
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
let sd=5;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
// small square ports in broken groups, the way refitted decks look
const lights=(h,e,a,b,n,y)=>each(a,b,n,c=>{if(rn()<.66){h.put(e,c,y+.12,.56,.62,glass,.2)}});
const sm={flatShading:false}, wht=(m,c)=>{m.color.copy(raw(c));return m};
const hullM=wht(paint(0xffffff,sm),0xd6d7d2),sup=wht(paint(0xffffff),0xdadbd6),trim=wht(paint(0xffffff),0xbfc2be),deck=paint(0x46504b),fd=paint(0x3d4244),low=paint(0x552a26,sm),boot=M(0x1e2022,sm),dim=paint(0x8b9190),dark=M(0x43494b),soot=M(0x1a1b1c),
 pale=wht(M(0xffffff,sm),0xd6d7d2),buoy=wht(M(0xffffff,sm),0xd0d1cb),line=M(0xc9cac4),seam=M(0xa3a7a4),glass=M(0x25343c,{roughness:.3}),wire=M(0xa9adaa),org=wht(paint(0xffffff,sm),0x9a5a38),dull=paint(0x8f7a45),bul=wht(paint(0xffffff,{side:T.DoubleSide,flatShading:false}),0xd6d7d2),num=decal('19','#3a4146');
// ---- hull with raised forecastle
const FB=2.7,ub=.885,fk=x=>dk(x)+FB;
shell(Ky,()=>9.6,low,12,0,1,90,1.6);shell(()=>9.6,()=>10.7,boot,1);shell(()=>10.7,Sh,hullM,6);transom(low,8.6,9.6);transom(boot,9.6,10.7);transom(hullM,10.7,19);stem(low,.2,9.6);stem(boot,9.6,10.7);stem(hullM,10.7,20.4);cap(deck);
shell(Sh,u=>Sh(u)+FB+1.2*cl((u-.93)/.02),bul,2,ub,1,24);cap(deck,FB,ub,1);{const u=ub,x=hx(u,19.6);B(.3,FB+.1,hw(u,19.6)*2-.1,sup,x+.1,19.3,0);stem(bul,20.4,24.3)}
body([[136.5,4.6,.3,.3],[135.6,4.6,1.9,1.4],[132.5,4.5,3.3,2.5],[127,4.6,4.1,3.2],[119,4.8,4,3.4],[110,5,3,2]],low,root,2.2,18);
body([[-126.6,3.9,.8,.8],[-122,3.9,1.7,1.5],[-114,4,2.6,2.8],[-104,3.6,2.8,5]],low,root,2.2,16);screw(1,-127.6,3.9,0,3.3,5);
B(5,7.6,.7,low,-132.4,.6,0);B(2.4,2.4,1.1,low,-131.6,7.8,0);
SS.forEach(s=>{
 skinP(-135.2,133,x=>dk(x)-3.6,x=>dk(x)-1.6,tm,s,.12,70);
 for(let x=-128;x<122;x+=12)skinP(x,x+.09,11,q=>dk(q)-.1,seam,s,.08,1,5);[12.8,14.7].forEach(y=>skinP(-134,121,y,y+.08,seam,s,.08,50));
 skinP(108.5,115,12.3,16.6,num,s,.16,8,4);skinP(-129,-123.4,12.2,15.6,num,s,.16,6,4);
 each(-118,96,30,x=>{const y=16.6;const o=Z(.28,.24,glass,x,y-1.2,s*side(x,y-1.2),root,12)});
 each(-126,100,18,x=>skinP(x,x+1.2,q=>dk(q)-.75,q=>dk(q)-.2,dim,s,.1));
 // side ports for boats and casualties, shut
 [[-46,6],[38,6]].forEach(([x,w])=>{skinP(x,x+w,11.7,15,trim,s,.14);skinP(x+.3,x+w-.3,12,14.7,hullM,s,.2);skinP(x-.3,x+w+.3,15.1,15.3,dim,s,.18)});
 for(let i=0;i<7;i++)[-132,120].forEach(x=>skinP(x,x+.55,11+i*.8,11.35+i*.8,dark,s,.13));
 // anchor
 skinP(118.2,122.2,17,20.2,trim,s,.12);{const y=16.8,z=v=>s*(side(120,v)+.4);L([120,y+3,z(y+3)],[120,y,z(y)],.24,dark);[-1.4,1.4].forEach(d=>L([120+d,y+.9,z(y+.9)],[120,y-.1,z(y)],.26,dark))}
 grid(20,1,(u,v)=>{const x=mix(-50,50,u);return[x,1.5-v*.7,s*(side(x,1.5)+v*.9-.1)]},low,s<0);
 // forecastle gear
 {const y=fk(118);B(3.4,.9,2.6,dim,114,fk(114)-.1,s*3.4);Z(.85,2,dark,114,fk(114)+1.2,s*3.4,root,16);B(1.3,1.3,1,trim,114,fk(114),s*5);L([115.4,fk(114)+.8,s*3.4],[120,fk(120)+.2,s*3.4],.17,dark);C(.5,.6,.6,dark,120,fk(120)-.05,s*3.4,root,14);bitts(125,fk(125),s*3.8,1.4);bitts(111,fk(111),s*8.8,1.4);mush(108.6,fk(108.6),s*5.6,1.6);mush(121.5,fk(121.5),s*1.4,1.4);locker(107.8,fk(108),s*2.6,1.8,1.1,1.4)}
 bitts(99,dk(99),s*13,1.4);bitts(92,dk(92),s*14.2,1.4);bitts(-132,19,s*10.6,1.4);bitts(-126,19,s*12.6,1.4);
 // main deck edge and midship gear
 steps(103.4,19.4,107.6,22.1,s*8.6,wire,1);
});
edgeRail(-134.6,103,90,wire,.3);SS.forEach(s=>{const P=[];each(108,118.6,6,x=>P.push([x,fk(x),s*(side(x,fk(x))-.25)]));rail(P,wire,1.05,99,rr)});
rail([[105.6,fk(105.6),-9.8],[105.6,fk(105.6),9.8]],wire,1.05,2,rr);
C(.28,.4,11,trim,117,fk(117)-.1,0,root,12);B(.6,.14,3.4,trim,117,fk(117)+7,0);SS.forEach(s=>L([117,fk(117)+7.6,0],[112,fk(112),s*2],.06,wire));C(.05,.08,3,dark,134,fk(134),0,root,6);S(.3,pale,117,fk(117)+11,0);
B(.5,.1,11,tm,124,fk(124)+.04,0);
// foredeck: hatch, vents, stores crane
B(7,1.1,8,trim,97,dk(97)-.1,0);B(6.6,.2,7.6,dim,97,dk(97)+1,0);[-2.2,0,2.2].forEach(x=>B(.16,.28,7.7,trim,97+x,dk(97)+1,0));
const crane=(x,y,z,h,l,r,m=trim)=>{C(.75,.95,h,m,x,y-.05,z,root,16);const g=group(x,y+h,z);g.rotation.y=r;C(1.05,1.05,.5,dim,0,-.1,0,g,16);B(2.4,1.7,1.8,m,-.3,.35,0,g);B(1.1,1.2,.9,glass,.9,.6,.95,g);SS.forEach(s=>{L([.4,1.2,s*.55],[l,2.4,s*.18],.13,m,g,6);L([.4,2.1,s*.55],[l,2.7,s*.18],.09,m,g,6)});for(let i=0;i<9;i++){const t=(i+.5)/9,q=(i+1.3)/9;SS.forEach(s=>L([mix(.4,l,t),mix(1.2,2.4,t),s*mix(.55,.18,t)],[mix(.4,l,Math.min(1,q)),mix(2.1,2.7,Math.min(1,q)),s*mix(.55,.18,q)],.05,m,g,4))}L([-1,2,0],[-.6,4,0],.14,m,g);L([-.6,4,0],[l,2.7,0],.04,dark,g);B(1.1,1,1.3,dark,-1.7,.5,0,g)};
crane(97.6,dk(97),-9.5,3.4,11,PI+.25);
// ---- deckhouse helpers for this ship
const tier=(x0,x1,w,y0,y1,o,top=true)=>{const h=house(x0,x1,w,y0-.05,y1,sup,o);lip(h,trim,.22,.22);if(top)roof(h,deck,.14,.25);return h};
const flank=(h,xs0,xs1,n,ys,doors)=>[1,5].forEach(e=>{ys.forEach(y=>{lights(h,e,xs0,xs1,n,y);y>h.y0+3&&pipe(h,e,xs0-1,xs1+1,y-1.1,.2)});doors.forEach(x=>door(h,e,x,h.y0+.15,.2))});
// ---- forward hospital block
const A1=tier(24,88,14.6,19,25,{f:.4,cf:2.2,ca:.6}),A2=tier(28,84,13.2,25,30.8,{f:.4,a:.2,cf:2}),A3=tier(58,81.5,12.2,30.8,33.8,{f:.3,cf:2}),A4=tier(66,81,12,33.8,37,{f:-.3,cf:1.8,s:-.04});
flank(A1,27.5,82,19,[20.6,23.3],[25.6,41,56.7,72,84.4]);flank(A2,31,79,17,[26.6,29.2],[29.4,46,64.6,80.8]);[1,5].forEach(e=>{lights(A3,e,60,78,8,32);door(A4,e,68,33.9,.2);windows(A4,e,70.5,79,7,35.1,1.15,sup,.16)});
windows(A4,7,-9.6,9.6,15,35.1,1.15,sup,.16);windows(A4,0,.1,.9,2,35.1,1.15,sup,.16);windows(A4,6,.1,.9,2,35.1,1.15,sup,.16);
[[A1,20.6,9],[A1,23.3,9],[A2,26.6,8],[A2,29.2,8],[A3,32,7]].forEach(q=>lights(q[0],7,-9.5,9.5,q[2],q[1]));[-6,6].forEach(z=>door(A1,7,z,19.2,.2));[-8,0,8].forEach(z=>door(A2,3,z,25.1,.2));[-5,5].forEach(z=>louvre(A2,3,z,27.4,3.4,2,.2));[-7,7].forEach(z=>door(A4,3,z,34,.2));louvre(A4,3,0,34.4,5,1.6,.2);
[A1,A2,A3,A4].forEach(h=>roofRail(h,wire,2.2,.2));
SS.forEach(s=>{const e=s>0?1:5;
 // bridge wings out to the ship's side
 B(4.6,.3,4.2,trim,77,33.65,s*13.9);[74.8,79.2].forEach(x=>{B(.16,1.2,4.1,sup,x,33.9,s*14);L([x,33.7,s*15.4],[x,31,s*12.1],.14,sup)});B(4.6,1.2,.16,sup,77,33.9,s*15.95);C(.2,.25,1.3,dark,78,33.9,s*14.8,root,10);C(.35,.35,.4,pale,75.6,35.1,s*15.6,root,12);
 [38,48].forEach(x=>louvre(A2,e,x+2,27.7,2.6,1.1,.24));[33.5,50,66].forEach(x=>louvre(A1,e,x,21.9,2.4,1,.24));
 steps(23,19.1,19.6,24.6,s*11.6,wire,1);steps(29.4,25.1,34,30.8,s*13.8,wire,.9);steps(63.6,30.9,66,33.8,s*11,wire,.9);
 for(let i=0;i<5;i++){raft(60.6+i*1.6,25.12,s*13.9);raft(74+i*1.6,30.92,s*12.75)}
});
const dome=(x,y,z,r)=>{C(r*.62,r*.8,1.3,trim,x,y-.05,z,root,16);S(r,pale,x,y+1.2+r*.8,z)};
// roof plant on the forward block
[[33,-7],[33,0],[33,7],[39,-7],[39,7],[45,-7],[51,7]].forEach(q=>fan(q[0],30.92,q[1],1.35));locker(44,30.92,1,5,2.4,4.4,sup);door(house(47.8,53.6,3.4,30.9,33.6,sup,{}),3,0,31);roof({...house(47.8,53.6,3.4,30.9,33.65,sup,{})},deck,.1,.2);
[[37,-3],[42,-4],[48.6,-8.6],[55,6],[56,-6],[41.6,10]].forEach(q=>mush(q[0],30.92,q[1],1.5));[[30.6,3.6],[30.6,-3.6]].forEach(q=>L([q[0],31.6,q[1]],[56,31.6,q[1]+Math.sign(q[1])*1.2],.13,trim));for(let x=33;x<56;x+=4)SS.forEach(s=>B(.12,.75,.12,trim,x,30.9,s*(3.6+(x-30.6)*.047)));
dome(61,33.92,-7.4,1.7);dome(61,33.92,7.4,1.7);dome(69,37.12,8.6,1.1);dome(69,37.12,-8.6,1.1);[[62.4,0],[63.4,3.6]].forEach(q=>locker(q[0],33.92,q[1],1.6,1.1,1.4));fan(63.2,33.92,-3,1.2);
B(1,.1,17,tm,79,37.16,0);
// foremast
lattice(73.4,0,37.1,49,1.6,.9,5,sup,.17);platform(73.4,43.6,0,2.1,2.3,trim);platform(73.4,48.9,0,1.8,1.8,trim);barRadar(74.3,43.75,0,3.7,.4);barRadar(73.4,49.05,0,4.6,-.6);C(.14,.24,6,trim,72.2,49,0,root,12);C(.04,.06,2.6,dark,72.2,55,0,root,6);C(.4,.4,.5,dark,72.2,54.6,0,root,14);
SS.forEach(s=>{L([73.4,46.4,s*1],[73.2,46.9,s*6.6],.12,sup);L([72.2,52.4,0],[72.2,52.8,s*3],.08,trim);[2.6,4.4,6.2].forEach(z=>{C(.05,.05,1.7,dark,73.2,46.5+z*.09,s*z,root,5);B(.3,.5,.3,trim,73.2,46.1+z*.09,s*z)});[3.6,6].forEach(z=>L([73.2,46.6,s*z],[67,37,s*(z+2)],.025,dark,root,3));L([79.6,37,s*10],[79,45.5,s*10.6],.05,dark)});rungs(71.7,0,37.2,48.8,wire);
// ---- helicopter deck amidships on its own deckhouse
const PY=25.02,D1=house(-34,23.5,13.6,18.95,24.6,sup,{ca:.6});plate([[-37,-16],[22.6,-16],[22.6,16],[-37,16]],24.3,24.85,trim,root,0);plate([[-36.6,-15.6],[22.2,-15.6],[22.2,15.6],[-36.6,15.6]],24.8,PY,fd,root,0);
flank(D1,-28,18,12,[21.2],[-31.6,-8,6.4,21.4]);[1,5].forEach(e=>[-19,-1,13].forEach(x=>louvre(D1,e,x+1,19.9,2.8,1,.26)));[-6,6].forEach(z=>door(D1,3,z,19.1,.2));louvre(D1,3,0,20.4,5,2.4,.2);
SS.forEach(s=>{each(-34.6,20.6,12,x=>{L([x,24.4,s*15.4],[x,21.4,s*13.5],.13,trim);B(.2,.4,2.6,trim,x,24,s*14.7)});
 for(let i=0;i<13;i++){const g=group(-34.7+i*4.55,24.7,s*15.95);g.rotation.x=-s*.18;B(4.4,.07,1.4,dim,0,0,s*.72,g);[-2.1,0,2.1].forEach(u=>B(.08,.1,1.5,wire,u,-.03,s*.75,g));B(4.45,.1,.08,wire,0,0,s*1.44,g)}
 B(57.4,.1,.22,line,-7.2,PY,s*14.4);each(-33,18,9,x=>C(.16,.2,.22,trim,x,PY-.02,s*15,root,10));steps(-37.4,24.8,-41.4,19.1,s*9,wire,1.1)});
{const c=-7;O(8.4,9.1,tm,c,PY+.14,0);O(6.6,6.95,line,c,PY+.13,0);SS.forEach(s=>B(3.6,.1,.42,line,c,PY,s*1.35));B(.42,.1,2.4,line,c,PY,0);SS.forEach(s=>{B(18.4,.1,.22,line,-26.4,PY,0);B(18.6,.1,.22,line,12.6,PY,0);B(.22,.1,28.8,line,c+s*28.6,PY,0)});B(.8,.1,28,tm,-34.2,PY,0);each(-33,19,14,x=>B(.08,.06,31,dark,x,PY-.02,0));[-10,-5,5,10].forEach(z=>B(58,.06,.08,dark,-7.2,PY-.02,z));
 
 helicopter(c+.4,PY+.02,0,.04,pale,wht(paint(0xffffff),0xbcbfbb),false);B(3,1.5,1.7,sup,20.6,PY-.02,-11);C(.5,.5,.9,dark,20.6,PY+1.4,-11,root,12);B(2.8,.6,1.4,dull,20.4,PY+.3,11.6);B(.9,.75,1.2,dull,19.7,PY+.85,11.6);B(.7,.08,1.1,dark,21.2,PY+.88,11.6);[-.9,.9].forEach(u=>Z(.34,1.6,mats.rubber,20.4+u,PY+.32,11.6))}
// ---- open deck between pad and after house: hatches, pipes, cranes, boats
[[-46,0],[-54.4,0]].forEach(q=>{B(6.6,1.2,9,trim,q[0],18.95,q[1]);B(6.2,.2,8.6,dim,q[0],20.1,q[1]);[-2,0,2].forEach(x=>B(.16,.26,8.7,trim,q[0]+x,20.1,q[1]))});
crane(-50.2,19,11,7,10,PI*.5+.12);crane(-50.2,19,-11,7,10,-PI*.5+.12);SS.forEach(s=>{mush(-43,19,s*7,1.7);mush(-57.6,19,s*7,1.7);locker(-42.6,19,s*12.4,2.4,1.3,1.6);bitts(-57,19,s*14.4,1.3);L([-60,19.5,s*6],[-34,19.5,s*6],.14,trim);[-56,-50,-44,-38].forEach(x=>B(.16,.55,.4,dim,x,18.95,s*6))});
// ---- after house and funnel
const B1=tier(-122,-62,14.8,19,25,{a:.3,cf:.8,ca:2}),B2=tier(-118,-65,12.6,25,30.8,{a:.3,f:.2,cf:1,ca:1.6}),B3=tier(-112,-67,11.4,30.8,36.4,{a:.3,f:.2,cf:1.4,ca:1.4}),B4=tier(-84,-68,10.8,36.4,39.6,{f:-.2,cf:1.4,ca:.8,s:-.03});
flank(B1,-116,-66,17,[20.6,23.3],[-118.6,-105,-91,-76.6,-64]);flank(B2,-113,-69,15,[26.6,29.2],[-115,-97.4,-83,-67.2]);flank(B3,-107,-71,12,[32.2,34.8],[-109.4,-90.2,-69]);
windows(B4,7,-8.8,8.8,13,37.7,1.1,sup,.16);[1,5].forEach(e=>{windows(B4,e,-79.6,-70.2,7,37.7,1.1,sup,.16);door(B4,e,-81.6,36.5,.2)});
[[B1,20.6,9],[B1,23.3,9],[B2,26.6,8],[B2,29.2,8],[B3,32.2,7],[B3,34.8,7]].forEach(q=>{lights(q[0],7,-9.5,9.5,q[2],q[1]);lights(q[0],3,-9,9,q[2]-2,q[1])});[-7,7].forEach(z=>{door(B1,7,z,19.1,.2);door(B1,3,z,19.1,.2)});
[B1,B2,B3,B4].forEach(h=>roofRail(h,wire,2.2,.2));
SS.forEach(s=>{B(3.8,.28,4,trim,-70.6,36.2,s*12.6);[-72.4,-68.8].forEach(x=>{B(.14,1.15,3.9,sup,x,36.4,s*12.6);L([x,36.3,s*14],[x,33.6,s*11.3],.13,sup)});B(3.8,1.15,.14,sup,-70.6,36.4,s*14.5);steps(-117.4,25.1,-113,30.8,s*13.4,wire,.9);steps(-111,30.9,-107,36.4,s*12,wire,.9);
 for(let i=0;i<6;i++)raft(-106+i*1.6,30.92,s*12.05)});
// funnel: rounded casing, soot cap, team band
{const x=-101,E=(k,t)=>egg(x-1+t*.8,mix(6.4,5.2,t)+k,mix(4.6,3.9,t)+k,3,24),y=t=>mix(36.4,50,t),sl=(a,b,m,k)=>frustum(E(k,a),E(k,b),y(a),y(b),m);sl(0,.86,sup,0);sl(.86,1,soot,.06);sl(.66,.82,tm,.1);sl(0,.04,trim,.3);sl(.58,.6,trim,.16);sl(.99,1.02,dark,.2);
 [[-3,-1.6],[-3,1.6],[0,-1.6],[0,1.6],[2.8,0]].forEach(q=>{C(.72,.78,1.5,dark,x+q[0],50,q[1],root,16);C(.6,.6,.06,soot,x+q[0],51.48,q[1],root,16)});SS.forEach(s=>{for(let i=0;i<7;i++)B(5.6,.14,.34,dim,x-.8,38.4+i*.42,s*(4.62-(i*.42+2)*.05));B(5.4,3.8,.2,dark,x-.8,38.3,s*4.46);B(4,.14,1.1,trim,x-.6,44.2,s*4.5);rail([[x-2.6,44.3,s*5],[x+1.4,44.3,s*5]],wire,1,1.3,rr)});rungs(x-7.35,0,36.5,49,wire);
 const g=house(-94.4,-86,6,36.4,40,sup,{cf:.6,ca:.6});roof(g,deck,.12,.2);[1,5].forEach(e=>{louvre(g,e,-90.2,37.4,5,1.6,.2)});[-3,3].forEach(z=>fan(-90.2,40.1,z,1.2))}
[[-108.8,8.6],[-108.8,-8.6],[-96,9],[-96,-9]].forEach(q=>mush(q[0],36.5,q[1],1.6));
// after mast
lattice(-77,0,39.7,49,1.3,.75,4,sup,.15);platform(-77,48.9,0,1.6,1.6,trim);barRadar(-76.6,49.05,0,3.6,.9);C(.12,.2,4,trim,-78,49,0,root,10);SS.forEach(s=>{L([-77,46.6,s*.9],[-77,47,s*4.6],.1,sup);[2.4,4.4].forEach(z=>C(.05,.05,1.6,dark,-77,46.7+z*.06,s*z,root,5));dome(-72.6,39.72,s*6.4,1);L([-82.6,39.6,s*8],[-83,48,s*8.6],.05,dark)});fan(-81,39.72,4,1.1);fan(-81,39.72,-4,1.1);
// ---- lifeboats under gravity davits
const boat=(x,y,s,zi)=>{const z=zi+1.75,g=group(x,y+2,s*z);body([[4.7,.35,.15,.12],[4.3,.15,.62,.6],[3,-.1,.95,1.15],[-3,-.1,.95,1.2],[-4.3,.05,.78,.85],[-4.6,.15,.3,.3]],pale,g,2.5,16);body([[4.2,.62,.1,.2],[3.6,.7,.42,.75],[2.4,.75,.68,1.02],[-2.8,.75,.72,1.06],[-4,.7,.45,.75],[-4.25,.62,.1,.2]],org,g,3,14);B(1.2,.55,1.1,org,-2.4,1.3,0,g);SS.forEach(q=>B(5,.28,.06,glass,-.1,.85,q*1.06,g));B(7.4,.12,2.42,dim,-.1,.38,0,g);
 [-3.1,3.1].forEach(u=>{B(.35,.3,3.6,trim,x+u,y-.05,s*(zi+1.2));L([x+u,y,s*(zi+.1)],[x+u,y+4,s*(zi+.35)],.17,sup);L([x+u,y+4,s*(zi+.35)],[x+u,y+4.3,s*(zi+2)],.16,sup);L([x+u,y+2.8,s*(zi+.25)],[x+u,y+4.2,s*(zi+1.3)],.09,sup);L([x+u,y+4.25,s*(zi+1.75)],[x+u,y+2.4,s*z],.04,dark);B(.5,.7,.5,dim,x+u,y+.2,s*(zi+1.5))});B(1,.8,.9,dim,x,y,s*(zi+.6))};
SS.forEach(s=>{[-109,-98,-87,-76].forEach(x=>boat(x,25.1,s,12.7));[37,49.5].forEach(x=>boat(x,25.1,s,13.25))});
// ---- poop
SS.forEach(s=>{capstan(-129.6,19,s*5,1.3);B(2.8,.9,2.4,dim,-125.6,18.95,s*6);Z(.8,1.9,dark,-125.6,20.3,s*6,root,16);mush(-124,19,s*10,1.6)});B(3,.9,3,trim,-131,18.95,0);B(.6,.12,15,tm,-133.6,19,0);rail([[-134.9,19,-11.4],[-134.9,19,11.4]],wire,1.05,2,rr);B(.2,1.7,23,tm,-135.42,15.6,0);C(.05,.08,3.4,dark,-134.4,19,0,root,6);
{const o=add(new T.PlaneGeometry(6,3),num,-135.44,13.5,0);o.rotation.y=-PI/2;o.castShadow=false}
} });
