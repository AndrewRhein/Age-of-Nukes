// Hypersonic Glider. In-game projectile.
registerVehicle({ id:'missile-hypersonic', nation:'Missiles', name:'Hypersonic Glider', role:'For late-game strikes: flat wedge with a red-hot nose', zoom:1.05, build(K){
  // +X = direction of flight, origin on the centre line. Groups: "projectile" (the body) and "plume" (engine flame, hide it when coasting).
  const {THREE, box, group, M, mats, team}=K, PI=Math.PI, TAU=PI*2, cos=Math.cos, sin=Math.sin, V2=THREE.Vector2, V3=THREE.Vector3;
  const mc={}, c=(h,rough=.82,metal=.05)=>mc[h+'_'+rough]||(mc[h+'_'+rough]=M(h,{roughness:rough,metalness:metal,flatShading:false}));   // matt paint, one material per colour
  const olive=c(0x4c5238), oliveD=c(0x373c2a), white=c(0xd4d3cb), pale=c(0xaeb2b1), grey=c(0x80868a), greyD=c(0x4d5356), blk=c(0x1f2122), soot=c(0x141313,.95), seamM=M(0x15161a,{roughness:.95,flatShading:false,transparent:true,opacity:.55,depthWrite:false}), steel=c(0x8d9294,.42,.55), alu=c(0x8f9291,.5,.45), dsteel=c(0x55595b,.5,.5), brass=c(0x8f7440,.42,.55), copper=c(0x8c5a38,.42,.55), yelP=c(0xb58f2c), redP=c(0x7d2a20), brownP=c(0x5c4030), tan=c(0x9a8a66), rad=c(0xb9b5a6), glassy=c(0x161c20,.14,.35);
  const p=group(0,0,0); p.name='projectile'; let plumeG=null;
  const put=(g,m,x=0,y=0,z=0,par=p)=>K.add(g,m,x,y,z,par);
  const geo=(P,N,U,I)=>{const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); if(N) g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U||new Array(P.length/3*2).fill(0),2)); if(I) g.setIndex(I); if(!N) g.computeVertexNormals(); return g;};
  // several small geometries joined into one part
  const mg=list=>{const P=[],N=[]; list.forEach(q=>{const g=q.index?q.toNonIndexed():q; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);}); return geo(P,N);};
  // revolved skin from [x, radius] points, tail to nose: soft where the outline is smooth, crisp at corners
  const lathe=(pts,n=24,a0=0,a1=TAU,f=null)=>{const P=[],N=[],U=[],I=[], s=pts.slice(1).map((q,i)=>{const d=new V2(q[0]-pts[i][0],q[1]-pts[i][1]).normalize(); return [-d.y,d.x];}), X=pts.map(q=>q[0]), lo=Math.min(...X), sp=Math.max(...X)-lo||1;
    const nor=(i,k)=>{const a=s[i],b=s[k]; if(!b||a[0]*b[0]+a[1]*b[1]<.8) return a; const l=Math.hypot(a[0]+b[0],a[1]+b[1]); return [(a[0]+b[0])/l,(a[1]+b[1])/l];};
    s.forEach((_,i)=>{const o=P.length/3; [[pts[i],nor(i,i-1)],[pts[i+1],nor(i,i+1)]].forEach(([q,m])=>{for(let j=0;j<=n;j++){const a=a0+(a1-a0)*j/n, r=Math.max(q[1],.0004)*(f?f(q[0],a):1); P.push(q[0],r*cos(a),r*sin(a)); N.push(m[0],m[1]*cos(a),m[1]*sin(a)); U.push(j/n,(q[0]-lo)/sp);}}); for(let j=0;j<n;j++){const A=o+j,B=A+n+1; I.push(A,A+1,B,A+1,B+1,B);}}); return geo(P,N,U,I);};
  const prof=[], R=x=>{let r=0; for(const [a,b] of prof) if(x>=a[0]-1e-6&&x<=b[0]+1e-6&&b[0]>a[0]) r=Math.max(r,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])); return r;};      // hull radius at x
  const body=(m,pts,par=p,n=24)=>{if(par===p) pts.slice(1).forEach((q,i)=>prof.push([pts[i],q])); return put(lathe([[pts[0][0],0],...pts,[pts[pts.length-1][0],0]],n),m,0,0,0,par);};
  const tube=(m,x0,x1,r0,r1=r0,par=p,n=24)=>body(m,[[x0,r0],[x1,r1]],par,n);
  const og=(x0,r,L,tip=.01,k=12)=>{const q=(r*r+L*L)/(2*r); return Array.from({length:k+1},(_,i)=>{const s=L*(1-Math.pow(1-i/k,1.35)), y=(Math.sqrt(Math.max(q*q-s*s,0))+r-q)/r; return [x0+s,tip+(r-tip)*Math.max(y,0)];});};     // tangent ogive nose
  const dome=(x0,r,L,k=8)=>Array.from({length:k+1},(_,i)=>[x0+L*sin(i/k*PI/2),r*cos(i/k*PI/2)]);
  const band=(m,x,w,off=.004)=>put(lathe([[x-w/2,R(x-w/2)-.002],...[0,.25,.5,.75,1].map(k=>[x-w/2+w*k,R(x-w/2+w*k)+off]),[x+w/2,R(x+w/2)-.002]],48),m);      // painted band that follows the hull
  const seam=(...xs)=>xs.forEach(x=>band(seamM,x,.009,.0015));
  const patch=(m,x0,x1,a,w,off=.004,uv=0,k=6,tw=0)=>{const P=[],N=[],U=[],I=[]; for(let i=0;i<=k;i++) for(let j=0;j<=6;j++){const x=x0+(x1-x0)*i/k, r=R(x)+off, t=a+tw*i/k+(j/6-.5)*w/r; P.push(x,r*cos(t),r*sin(t)); N.push(0,cos(t),sin(t)); const fl=sin(a)<-.01; U.push(fl?1-i/k:i/k, uv<0?0:1-(uv+(fl?1-j/6:j/6))/8);} for(let i=0;i<k;i++) for(let j=0;j<6;j++){const A=i*7+j,B=A+7; I.push(A,A+1,B,A+1,B+1,B);} return put(geo(P,N,U,I),m);};
  const hatch=(m,x0,x1,a,w)=>{patch(seamM,x0-.006,x1+.006,a,w+.012,.0016,-1); patch(m,x0,x1,a,w,.0035,-1);};
  const at=(g,x,a,r)=>{g.translate(0,r,0); g.rotateX(a); g.translate(x,0,0); return g;};      // move a geometry onto the hull: angle 0 = top, 90 degrees = right side
  const screws=(x,n,s=.012,a0=0,m=dsteel)=>put(mg(Array.from({length:n},(_,i)=>at(new THREE.CylinderGeometry(s,s,.01,7),x,a0+i*TAU/n,R(x)+.002))),m);
  // thin wing with a true wedge section. Sections: [height from centre line, trailing edge x, leading edge x]
  const wingG=(secs,t)=>{const P=[], F=[0,.28,.68,1], H=[.12,1,1,.1], S=secs.map((s,i)=>{const th=t*.5*(1-.45*i/(secs.length-1)); return [...F.map((f,k)=>[s[1]+(s[2]-s[1])*f,s[0],H[k]*th]),...F.map((f,k)=>[s[1]+(s[2]-s[1])*f,s[0],-H[k]*th]).reverse()];});
    const tri=(a,b,q,C)=>{const u=new V3(...b).sub(new V3(...a)), v=new V3(...q).sub(new V3(...a)), n=u.cross(v), m=new V3(...a).add(new V3(...b)).add(new V3(...q)).divideScalar(3).sub(C); n.dot(m)<0?P.push(...a,...q,...b):P.push(...a,...b,...q);};
    for(let i=0;i<S.length-1;i++){const A=S[i],B=S[i+1],C=new V3(); [...A,...B].forEach(q=>C.add(new V3(...q))); C.divideScalar(16); for(let j=0;j<8;j++){const k=(j+1)%8; tri(A[j],A[k],B[k],C); tri(A[j],B[k],B[j],C);} const E=i===S.length-2?[A,B].slice(1):[]; if(!i) E.push(A); E.forEach(e=>{for(let j=1;j<7;j++) tri(e[0],e[j],e[j+1],C);});} return geo(P);};
  const fins=(m,n,secs,t=.02,rot=0,par=p)=>{for(let i=0;i<n;i++) put(wingG(secs,t),m,0,0,0,par).rotation.x=rot+i*TAU/n;};
  const strip=(m,x0,x1,a,w=.05,h=.025)=>{const e=Math.min(.08,(x1-x0)*.2), s=new THREE.Shape([[x0,-.02],[x0,.002],[x0+e,h],[x1-e,h],[x1,.002],[x1,-.02]].map(q=>new V2(...q))), g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}); g.translate(0,R((x0+x1)/2),-w/2); put(g,m).rotation.x=a;};      // cable raceway
  const lug=(x,s=.05,m=dsteel)=>{const t=new THREE.TorusGeometry(s,s*.26,8,16); t.translate(0,s*.9,0); const b=new THREE.CylinderGeometry(s*.7,s*.8,s*.3,14); put(mg([t,b]),m,x,R(x),0);};
  const nozzle=(x,r,L=.12,m=dsteel)=>put(lathe([[x+L*1.6,.0],[x+L*1.6,r*.4],[x,r*.88],[x-.004,r*.93],[x,r],[x+L,r*.9],[x+L*1.1,r*.6]],24),m);     // open bell with a dark throat
  // stencil lettering, painted on
  let inkT=null; const ink={}, sten=(x,a,L,row=0,col=0x17181a)=>{ if(!inkT){const v=document.createElement('canvas'); v.width=512; v.height=256; const g=v.getContext('2d'); g.fillStyle='#fff'; g.textBaseline='middle'; ['LOT 26-0417  WT 118','HANDLE WITH CARE','NO STEP   LIFT HERE  >','SER 004 712 881','MFD 03/26   INSP 7','PART 5310-08-226-14','||  C.G.  ||','DO NOT PAINT'].forEach((s,i)=>{g.font='bold 25px "Arial Narrow",Arial,sans-serif'; g.fillText(s,6,i*32+16,500);}); inkT=new THREE.CanvasTexture(v); inkT.anisotropy=4;}
    const m=ink[col]||(ink[col]=M(col,{map:inkT,transparent:true,depthWrite:false,flatShading:false,roughness:.9})); patch(m,x-L/2,x+L/2,a,L/14,.0055,row).castShadow=false; };
  // see-through glowing gas: bright in the middle, fading at the rim and down the length
  const gas=(stops,k,pw,add)=>{const v=document.createElement('canvas'); v.width=4; v.height=128; const g=v.getContext('2d'), q=g.createLinearGradient(0,0,0,128); stops.forEach(s=>q.addColorStop(s[0],s[1])); g.fillStyle=q; g.fillRect(0,0,4,128); const t=new THREE.CanvasTexture(v); t.encoding=THREE.sRGBEncoding;
    const m=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveIntensity:k,emissiveMap:t,map:t,transparent:true,depthWrite:false,roughness:1,metalness:0,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}); m.userData.plain=true;
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n diffuseColor.a *= pow(abs(dot(normalize(vNormal),normalize(vViewPosition))),'+pw.toFixed(2)+');');}; m.customProgramCacheKey=()=>'gas'+pw; return m;};
  const glow=(g,m,x=0,y=0,z=0,par=plumeG)=>{const o=put(g,m,x,y,z,par); o.castShadow=o.receiveShadow=false; o.userData.keep=true; return o;};
  const plume=(x,r,len,k=1)=>{plumeG=group(0,0,0); plumeG.name='plume'; const wob=(X,a)=>{const d=Math.min(1,(x-X)/len*2); return 1+d*(.1*sin(3*a+X*9)+.07*sin(5*a-X*14));};
    const fl=(L,w)=>Array.from({length:19},(_,i)=>{const s=1-i/18; return [x+.02-L*s, r*w*(1+.5*Math.min(1,s*5))*Math.pow(1-s,.75)*(1+.05*sin(s*30))+.001];}).concat([[x+.03,r*w*.6]]);
    glow(lathe(fl(len,1.05),20,0,TAU,wob),gas([[0,'rgba(255,150,60,.75)'],[.25,'rgba(255,120,35,.5)'],[.6,'rgba(230,80,20,.25)'],[1,'rgba(160,50,20,0)']],1.5*k,1.5,true));
    glow(lathe(fl(len*.66,.72),20,0,TAU,wob),gas([[0,'rgba(255,215,140,.95)'],[.35,'rgba(255,170,70,.7)'],[1,'rgba(255,110,30,0)']],1.7*k,1.2,false));
    glow(lathe(fl(len*.4,.48),16),gas([[0,'rgba(255,252,240,1)'],[.45,'rgba(255,240,200,.95)'],[1,'rgba(255,205,120,0)']],2.6*k,.7,false)); };
  const prop=(x,r,m=brass,n=5,hub=.09,name='propeller',pitch=.85,ch=.5)=>{const g=group(x,0,0,p); g.name=name; put(lathe([[-hub,0],[-hub,hub*.55],[hub,hub],[hub,0]],20),m,0,0,0,g); for(let i=0;i<n;i++){const b=group(0,0,0,g); b.rotation.x=i*TAU/n; put(wingG([[hub*.5,-r*ch*.22,r*ch*.22],[r*.45,-r*ch*.42,r*ch*.36],[r*.8,-r*ch*.46,r*ch*.28],[r,-r*ch*.3,r*ch*.05]],.022),m,0,0,0,b).rotation.y=pitch;}};
  // thin bent metal strip through [x,y] points
  const strap=(pts,w,t=.025)=>{const C=pts.length>3?new THREE.CatmullRomCurve3(pts.map(q=>new V3(q[0],q[1],0))).getPoints(pts.length*5):pts.map(q=>new V3(q[0],q[1],0)), P=[],I=[], S=[[-.5,-.6],[-.42,0],[0,.35],[.42,0],[.5,-.6],[.42,-1],[-.42,-1]], n=S.length; C.forEach((q,i)=>{const d=C[Math.min(i+1,C.length-1)].clone().sub(C[Math.max(i-1,0)]).normalize(); S.forEach(s=>P.push(q.x-d.y*s[1]*t,q.y+d.x*s[1]*t,s[0]*w));}); for(let i=0;i<C.length-1;i++) for(let j=0;j<n;j++){const A=i*n+j,B=i*n+(j+1)%n; I.push(A,B,A+n,B,B+n,A+n);} const e=(C.length-1)*n; for(let j=1;j<n-1;j++) I.push(0,j+1,j,e,e+j,e+j+1); const g=geo(P,null,null,I).toNonIndexed(); g.computeVertexNormals(); return g;};
  // skin whose radius also varies round the circumference
  const skin=(m,x0,x1,nx,na,f)=>{const P=[],I=[]; for(let i=0;i<=nx;i++) for(let j=0;j<na;j++){const x=x0+(x1-x0)*i/nx,a=j*TAU/na,r=f(x,a); P.push(x,r*cos(a),r*sin(a));} for(let i=0;i<nx;i++) for(let j=0;j<na;j++){const A=i*na+j,B=i*na+(j+1)%na; I.push(A,B,A+na,B,B+na,A+na);} return put(geo(P,null,null,I),m);};
  const Y4=PI/4;
  // ---
  const sk=c(0x3b3d3e,.7,.2), T=-2.2, L=5, wd=s=>.02+1.0*Math.pow(s,.82), hu=s=>.02+.36*Math.pow(s,.72)*(1-.15*s), hd=s=>.015+.13*Math.pow(s,.8), X=s=>T+L*(1-s), top=(s,z)=>hu(s)*Math.pow(Math.max(0,1-Math.pow(Math.abs(z)/wd(s),1.7)),.9)+.012*(1-Math.abs(z)/wd(s));
  const loft=(m,s0,s1,f,z0,z1,nz,flip,o=0,ns=30)=>{const P=[],I=[]; for(let i=0;i<=ns;i++) for(let j=0;j<=nz;j++){const s=s0+(s1-s0)*i/ns,z=(z0+(z1-z0)*j/nz)*wd(s); P.push(X(s),f(s,z)+o,z);} for(let i=0;i<ns;i++) for(let j=0;j<nz;j++){const A=i*(nz+1)+j,B=A+nz+1; flip?I.push(A,A+1,B,A+1,B+1,B):I.push(A,B,A+1,A+1,B,B+1);} return put(geo(P,null,null,I),m);};
  const bot=(s,z)=>-hd(s)*(1-Math.pow(Math.abs(z)/wd(s),2.4)); loft(sk,.0015,1,top,-1,1,36,false); loft(c(0x2a2c2d,.8,.1),.0015,1,bot,-1,1,28,true); 
  { const P=[]; for(let j=0;j<36;j++){const a=(-1+j/18)*wd(1), b=(-1+(j+1)/18)*wd(1); P.push(T,top(1,a),a, T,top(1,b),b, T,bot(1,a),a, T,top(1,b),b, T,bot(1,b),b, T,bot(1,a),a);} for(let i=0;i<P.length;i+=9){const t=P.slice(i+3,i+6); for(let k=0;k<3;k++){P[i+3+k]=P[i+6+k]; P[i+6+k]=t[k];}} const g=geo(P); put(g,greyD); }
  loft(c(0x5b4a3c,.8,.15),.0015,.08,top,-1,1,24,false,.003,8); loft(c(0x4c433a,.8,.15),.08,1,top,.93,1,3,false,.004); loft(c(0x4c433a,.8,.15),.08,1,top,-1,-.93,3,false,.004);
  loft(team,.6,.622,top,-.9,.9,30,false,.005,2); for(const s of [.3,.45,.78]) loft(seamM,s,s+.0035,top,-.93,.93,30,false,.003,1); for(const z of [-.42,.42]) loft(seamM,.3,1,top,z-.004,z+.004,1,false,.003);
  loft(c(0x46484a,.7,.2),.82,.95,top,.1,.3,4,false,.004,6); loft(c(0x46484a,.7,.2),.82,.95,top,-.3,-.1,4,false,.004,6);
  for(const s of [-1,1]){const g=group(0,.12,s*.62,p); g.rotation.x=s*.42; put(wingG([[-.06,-2.18,-1.3],[.5,-2.26,-1.85]],.035),sk,0,0,0,g); put(wingG([[.02,-2.27,-2.2],[.46,-2.28,-2.2]],.026),greyD,0,0,0,g);}
  put(lathe([[-2.1,0],[-2.1,.09],[-2.26,.135],[-2.27,.145],[-2.26,.15],[-2.1,.14]],24),dsteel,0,.05,0);  plume(-2.24,.1,2.1); plumeG.position.y=.05;
}});
