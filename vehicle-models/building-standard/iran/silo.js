// Iranian missile silo (ir-silo), 7 × 7 tiles: the same launch complex as `silo`.
// Kept: the raised pad with the open shaft, two half-disc blast doors on rails, the missile in the shaft, the umbilical tower, the control bunker,
// power hall, ventilation towers, floodlights, gatehouse and fence, all on the same spots.
// Iranian: a sand concrete pad on a brick foot with a band of tile and a parapet of stepped merlons, a ring of tile round the shaft, a sand-coloured
// single-body rocket with brown bands, a long three-step cone and big fins; two wind towers as the ventilation towers; a control bunker with a tall tiled
// portal and the board موشک (missile) under a turquoise dome; a power hall under brick vaults with brick stacks; a round earth watch tower at the gate.
// Moving parts, exactly as in silo.js: groups `east` and `west` (userData.part the same) hold the door halves, closed at group x = 0 and placed at
// x = ±OPEN (12.6 m); they slide along X only. The group `missile` stands at (0, 0.4, 0), its tip 50 m above ground, and lifts along Y.
{
const SEED=713;
// ---------- small geometry writers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
// one lapped plate between four corners, lifted along its normal, with thin edges
function plate4(THREE,L,C,r,off,q,k=.035){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// a surface P(u,v) covered in staggered panels over a dark core; R(u,v) points outwards
function loft(H,P,R,nu,nv,o={}){ const {THREE,shade,pick,add,merge,m}=H, L=[], core=[], off=o.off??.1, st=o.stagger??.5, cols=o.cols||H.CONC, sk=o.skip||(()=>0);
  for(let j=0;j<nv;j++){ const sh=(j%2)*st, v0=j/nv, v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const a=Math.max(0,(i+sh)/nu), b=Math.min(1,(i+1+sh)/nu); if(b-a<.25/nu||sk((a+b)/2,(v0+v1)/2)) continue;
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
// ---------- shared by every state (metres). The shaft is on the origin and the outer bounds are symmetric, so the
// game can lay the doors and the missile over the pad by their group positions. ----------
const PF=24.6, PT=23.0, PCF=7.6, PCT=7.0, PY=5.0;            // pad: foot and top half size, foot and top chamfer, deck height
const RS=8.0, RC=9.6;                                        // shaft radius, collar outer radius
const DR=10.2, DT=2.2, DY=PY+.35, OPEN=12.6;                 // door radius, thickness, underside height, travel (closed = group x 0)
const RAILZ=[-7.0,-3.2,3.2,7.0];                             // door rails
const MB=.4, MH=49.6, MR=2.25;                               // missile: base height in the shaft, length, radius
const GZ=-13.6, GH=43;                                       // umbilical tower on the far side of the shaft
const CB={x0:-21,x1:-3,z0:-31.1,z1:-21.5,h:10.6};            // launch control bunker straddling the far pad edge
const GN={x0:-31.2,x1:-25.6,z0:-18,z1:6,h:5.4};              // diesel power hall, far left
const GT={x0:25.2,x1:31.2,z0:9,z1:19.6,h:4.4};               // security gatehouse, near right
const VT=[[-15.5,14.5],[15.5,-14.5]], VH=PY+9.5;              // ventilation towers on the deck
const FL=[[-18.4,-18.4],[18.4,-18.4],[-18.4,18.4],[18.4,18.4]]; // floodlight masts
const FN=31.6;                                               // perimeter fence
const oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
const inOct=(x,z,h,c)=>Math.abs(x)<=h&&Math.abs(z)<=h&&Math.abs(x)+Math.abs(z)<=2*h-c;
const PADC=[[214,202,174],[205,192,163],[222,211,185],[195,182,153],[210,198,169]], DECK=[[196,187,166],[188,179,157],[204,195,175],[181,171,150]], JER=[[208,158,96],[196,146,86],[218,170,108],[186,136,78],[202,152,92]], SC=[[146,133,110],[122,111,92],[164,150,124],[104,95,78]], SJ=[[122,94,62],[104,80,54],[136,106,72],[78,64,50]];
const kit=H=>H.irKit||(H.irKit=IR(H));
const TAN=[[210,178,122],[201,169,114],[217,186,132],[205,173,118]], BROWN=[[120,80,50],[110,72,45]], NOSE=[[192,152,96],[184,144,90],[199,160,104]], DOOR=[[204,184,140],[195,174,130],[213,194,151]];
const cbb={x0:CB.x0,x1:CB.x1,z0:CB.z0,z1:CB.z1}, gnb={x0:GN.x0+.3,x1:GN.x1,z0:GN.z0,z1:GN.z1}, gtb={x0:GT.x0+.3,x1:GT.x1-.6,z0:GT.z0,z1:GT.z1-3.6}, RF={cb:{kind:'flat',...cbb,y:CB.h-.1,over:.3,p:.9,merlons:{w:1.5,h:1.15}},gn:{kind:'vault',...gnb,y:GN.h-.4,h:2.7,n:5,ax:'x'},gt:{kind:'flat',...gtb,y:GT.h-.1,over:.3,p:.55,bh:.34}};
const PS=-12.7, PO={y0:PY,d:1.7,bk:1.4,b:1.1,aw:5.2,ah:7.2}, PWH=[10.6,14.2], DM=[-6.4,-27.1,3.6,2.5];   // tiled portal of the bunker: place, make, size; dome: x, z, radius, drum
const WTW=[28.3,17.2,2.05,10.4];                             // watch tower at the gate: x, z, radius, deck
const SD=(H,o)=>{ const {flip}=kit(H), f=H.face; return [[f('x',o.x1),o.z0,o.z1],[f('z',o.z1),o.x0,o.x1],[flip(f('x',o.x0)),o.z0,o.z1],[flip(f('z',o.z0)),o.x0,o.x1]]; };

// hardened pad: sloped precast glacis, deck slabs with the shaft open in the middle. upto lowers it, miss knocks panels out
function pad(H,{upto=1,burnt=0,miss=()=>0,deck=1}={}){ const {m,BURNT}=H, y1=PY*upto, B=oct(PF,PCF), T=oct(PF+(PT-PF)*upto,PCF+(PCT-PCF)*upto), cols=burnt?BURNT:PADC;
  for(let i=0;i<8;i++){ const a=B[i],b=B[(i+1)%8],c=T[(i+1)%8],d=T[i], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,1,(a[1]+b[1])/2];
    loft(H,bil([a[0],0,a[1]],[b[0],0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]),()=>mid,Math.max(1,Math.round(len/2.3)),Math.max(1,Math.round(y1/1.6)),{cols:burnt?SC:cols,off:.14,var:.16,skip:(u,v)=>miss(i,u,v)}); if(y1>3){ const f=.36, k=(p,q)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f], e=k(a,d), g=k(b,c); loft(H,bil([a[0],0,a[1]],[b[0],0,b[1]],[g[0],y1*f,g[1]],[e[0],y1*f,e[1]]),()=>mid,Math.max(1,Math.round(len/1.5)),2,{cols:burnt?SJ:JER,off:.24,var:.2,core:0,skip:(u,v)=>miss(i,u,v*f)}); } }
  if(!deck) return;
  const DH=PT+(PF-PT)*(1-upto);
  loft(H,(u,v)=>[-DH+2*DH*u,y1,-DH+2*DH*v],()=>[0,1,0],20,20,{cols:burnt?[[134,122,99],[114,103,84],[146,133,109],[102,92,74]]:DECK,off:.06,var:.1,stagger:0,skip:(u,v)=>{ const x=-DH+2*DH*u,z=-DH+2*DH*v; return !inOct(x,z,DH-.2,PCT)||Math.hypot(x,z)<RC-.15||miss(-1,u,v); }}); }
// stepped merlons on a low parapet along the deck edge, a band of tile round the glacis
function crownpad(H,{merl=1}={}){ const {mesh,at,GEO,shade,pick,THREE}=H, C=kit(H), L=[], O=oct(PT-.35,PCT), B=oct(PF,PCF), T=oct(PT,PCT), e=.05;
  for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(len/1.95),t=Math.atan2(b[1]-a[1],b[0]-a[0]); for(let k=0;k<n;k++){ const f=(k+.5)/n,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f; if(x>0&&Math.abs(z+16.7)<1.5) continue; const q=shade(pick(JER),.1),bx=(w,y0,y1,d)=>L.push([at(GEO(w,y1-y0,d),x,(y0+y1)/2,z,0,-t,0),shade(q,.05)]); bx(len/n+.02,PY,PY+.7,.62); if(merl){ bx(1.6,PY+.7,PY+1.15,.5); bx(1.05,PY+1.15,PY+1.55,.5); bx(.48,PY+1.55,PY+1.95,.5); } }
    const p=B[i],q=B[(i+1)%8],u=T[(i+1)%8],w=T[i],ln=Math.hypot(q[0]-p[0],q[1]-p[1]),m0=[(p[0]+q[0])/2,(p[1]+q[1])/2],ml=Math.hypot(...m0),nn=i%2?[Math.abs(m0[0])>Math.abs(m0[1])?Math.sign(m0[0]):0,Math.abs(m0[1])>Math.abs(m0[0])?Math.sign(m0[1]):0]:[Math.sign(m0[0])*.707,Math.sign(m0[1])*.707],N=[(q[1]-p[1])/ln,-(q[0]-p[0])/ln],sg=N[0]*m0[0]+N[1]*m0[1]>0?1:-1;
    const M=(s,v,k)=>{ const g=s/ln,x0=p[0]+(q[0]-p[0])*g,z0=p[1]+(q[1]-p[1])*g,x1=w[0]+(u[0]-w[0])*g,z1=w[1]+(u[1]-w[1])*g; return [x0+(x1-x0)*v+N[0]*sg*(k+.2),PY*v+(k+.2)*.3,z0+(z1-z0)*v+N[1]*sg*(k+.2)]; }; if(i===7||i===0||1){ C.tiles(M,[.05,ln-.05,.44,.62],{pat:'chain',size:.95,nx:Math.round(ln/.95),ny:1}); const P=C.painter(); for(const [v0,v1] of [[.405,.44],[.62,.655]]) for(let k=0,c=Math.round(ln/2);k<c;k++){ const s0=.05+(ln-.1)*k/c,s1=.05+(ln-.1)*(k+1)/c; P.poly([M(s0,v0,.1),M(s1,v0,.1),M(s1,v1,.1),M(s0,v1,.1)],shade(pick(C.CREAM),.06),M(s0,v0,-1)); } P.done(); } }
  mesh(L,C.BM()); }
// a ring of glazed tile in the deck round the shaft collar
function tilering(H,{burnt=0}={}){ const C=kit(H), {mesh}=H, r0=RC+.25, r1=RC+2.0, rm=(r0+r1)/2, l=2*Math.PI*rm, M=(u,v,k)=>[Math.cos(u/rm)*v,PY+.12+k,Math.sin(u/rm)*v]; C.tiles(M,[0,l,r0,r1],{pat:'star',size:1.75,nx:40,ny:1,burnt,on:burnt?(u,v)=>Math.sin(u*.5)>-.6:null}); if(burnt) return; const P=C.painter(); for(const [a,b] of [[r0-.2,r0+.02],[r1-.02,r1+.22]]) for(let i=0;i<40;i++) P.poly([M(l*i/40,a,.05),M(l*(i+1)/40,a,.05),M(l*(i+1)/40,b,.05),M(l*i/40,b,.05)],H.shade(H.pick(C.CREAM),.06),[0,-9,0]); P.done(); }
// open shaft: dark liner, lit rings, steel collar with hazard stripes
function shaft(H,{burnt=0,top=PY,collar=1}={}){ const {m,mesh,at,GEO,cy,PI,shade,pick}=H; const [P,R]=rev(0,0,RS,0,RS,top,0,2*PI);
  loft(H,P,(u,v)=>{ const r=R(u,v); return [-r[0],0,-r[2]]; },24,Math.max(1,Math.round(top/1.5)),{cols:burnt?[[40,38,36],[48,46,44]]:[[78,82,86],[70,74,78],[86,90,94]],off:.1,var:.1});
  H.add(cy(RS,RS,.3,32),m.dark,0,.15,0);
  if(!burnt&&top>=PY){ for(const y of [1.6,3.4]){ const L=[]; for(let i=0;i<16;i++){ const t=(i+.5)/16*2*PI; L.push(at(GEO(.2,.18,1.2),Math.cos(t)*(RS-.25),y,Math.sin(t)*(RS-.25),0,-t,0)); } H.add(H.merge(L),m.lamp); } }
  if(!collar) return; const L=[]; const [Pc,Rc]=rev(0,0,RC,top,RS,top,0,2*PI);
  for(let i=0;i<48;i++){ const t0=i/48*2*PI,t1=(i+1)/48*2*PI-.01,tm=(t0+t1)/2; L.push([at(GEO(RC-RS,.36,2*RC*Math.sin(PI/48)-.04),Math.cos(tm)*(RS+RC)/2,top+.18,Math.sin(tm)*(RS+RC)/2,0,-tm,0),burnt?shade(pick(H.BURNT),.2):i%2?[26,24,20]:[226,168,36]]); }
  for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI; L.push([at(GEO(.45,.5,2*RS*Math.sin(PI/40)+.02),Math.cos(t)*(RS+.2),top+.25,Math.sin(t)*(RS+.2),0,-t,0),burnt?[50,48,46]:[96,100,104]]); } for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([at(GEO(.22,.2,.22),Math.cos(t)*(RS+.4),top+.62,Math.sin(t)*(RS+.4)),[60,62,64]]); }
  mesh(L); }
// door rails across the deck (fixed) and the two half-disc blast doors (moving)
function rails(H,{burnt=0}={}){ const {mesh,bb}=H, L=[]; for(const z of RAILZ){ for(const s of [-1,1]){ const a=s>0?RC-.6:-PT+.4, b=s>0?PT-.4:-RC+.6; bb(L,Math.min(a,b),Math.max(a,b),PY,PY+.22,z-.55,z+.55,burnt?[50,48,46]:[96,100,104]); bb(L,Math.min(a,b),Math.max(a,b),PY+.22,PY+.36,z-.12,z+.12,burnt?[60,58,56]:[170,176,180]); }
  } for(const s of [-1,1]) bb(L,s*(PT-1.1)-.5,s*(PT-1.1)+.5,PY,PY+1.6,-8,8,burnt?[54,50,48]:[226,168,36]); mesh(L); }
function door(H,s,{par,x=s*OPEN,burnt=0,name=1}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(x,0,0,par||H.root); if(name){ g.name=s>0?'east':'west'; g.userData.part=g.name; }
  const a0=s>0?-PI/2:PI/2, y=DY, C=burnt?H.BURNT:DOOR;
  const sh=new THREE.Shape(); sh.absarc(0,0,DR,a0,a0+PI,false); sh.lineTo(0,0); const e=new THREE.ExtrudeGeometry(sh,{depth:DT,bevelEnabled:false,curveSegments:24}); e.rotateX(-PI/2); add(e,m.black,0,y,0,g);
  // top plates between radial ribs, a raised inner tier, rim plates with a hazard band, toothed meeting edge, wheel bogies
  loft(H,(u,v)=>{ const t=a0+PI*u, r=1.0+(DR-1.5)*v; return [Math.cos(t)*r,y+DT,-Math.sin(t)*r]; },()=>[0,1,0],10,4,{cols:C,off:.1,var:.14,par:g,core:0});
  const L=[]; for(let i=0;i<20;i++){ const t=a0+(i+.5)/20*PI, w=2*DR*Math.sin(PI/40)-.08; L.push([at(GEO(.3,DT-.5,w),Math.cos(t)*(DR+.05),y+(DT-.5)/2+.1,-Math.sin(t)*(DR+.05),0,t,0),burnt?shade(pick(C),.2):shade(pick(C),.12)]); L.push([at(GEO(.32,.35,w),Math.cos(t)*(DR+.06),y+DT-.25,-Math.sin(t)*(DR+.06),0,t,0),burnt?shade(pick(C),.2):i%2?[26,24,20]:[226,168,36]]); }
  for(let i=1;i<6;i++){ const t=a0+i/6*PI; L.push([at(GEO(DR-1.6,.55,.42),Math.cos(t)*(DR/2+.3),y+DT+.35,-Math.sin(t)*(DR/2+.3),0,t,0),burnt?shade(pick(C),.2):[150,108,62]]); }
  { const sh2=new THREE.Shape(); sh2.absarc(0,0,DR*.42,a0,a0+PI,false); sh2.lineTo(0,0); const e2=new THREE.ExtrudeGeometry(sh2,{depth:.7,bevelEnabled:false,curveSegments:16}); e2.rotateX(-PI/2); add(e2,burnt?m.rub:m.dark,0,y+DT,0,g);
    loft(H,(u,v)=>{ const t=a0+PI*u, r=.4+(DR*.42-.6)*v; return [Math.cos(t)*r,y+DT+.7,-Math.sin(t)*r]; },()=>[0,1,0],5,2,{cols:burnt?C:[[14,98,102],[10,88,94],[20,108,110]],off:.08,var:.1,par:g,core:0}); }
  for(let i=0;i<10;i++){ const z=-DR+.4+(i+.5)*(2*DR-.8)/10; L.push([at(GEO(.4,DT+.1,(2*DR-.8)/10-.06),s*.2,y+DT/2,z),burnt?shade(pick(C),.2):i%2?[26,24,20]:[226,168,36]]); }
  for(const z of [-6.5,6.5]) L.push([at(GEO(.5,.4,.7),s*(DR-2.4),y+DT+.2,z),[70,74,78]]);
  for(const z of RAILZ) for(const xo of [2.6,6.2]) L.push([at(cy(.42,.42,.5,12),s*xo,PY+.78,z,PI/2),[40,42,44]],[at(GEO(1.3,.5,.8),s*xo,y+.05,z),shade(pick(C),.05)]);
  L.push([at(GEO(1.8,1.0,2.4),s*(DR-1.6),y+DT+.5,0),burnt?[50,48,46]:[150,108,62]],[at(GEO(.2,.5,1.6),s*(DR-.66),y+DT+.6,0),burnt?[50,48,46]:[60,64,66]]);
  if(!burnt) for(const [w,q,o] of [[3.0,[246,236,210],.03],[2.45,[40,178,164],.06],[1.0,[230,170,52],.09]]) for(const k of [0,1]) L.push([at(GEO(w*.707,.16,w*.707),s*2.35,y+DT+.78+o,0,0,k*PI/4,0),q]);   // an eight-pointed star of enamel on the inner tier
  add(merge(L),m.any,0,0,0,g);
  if(!burnt){ const T=[]; for(let i=0;i<9;i++){ const t=a0+(i+.5)/9*PI, r=DR-1.25; T.push(at(GEO(.35,.08,2*r*Math.sin(PI/18)-.3),Math.cos(t)*r,y+DT+.15,-Math.sin(t)*r,0,t,0)); } add(merge(T),m.team,0,0,0,g); }
  return g; }
// the missile: a tall liquid-fuel rocket of one thickness, sand-coloured with brown bands, a long nose in three steps, a raceway and four big swept fins
const segR=y=>y<36.6?MR:y<39.2?MR+(1.5-MR)*(y-36.6)/2.6:y<44.6?1.5:1.5;
function missile(H,{par,stages=3,burnt=0,name=1,len=MH,from=0}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(0,MB,0,par||H.root); if(name){ g.name='missile'; g.userData.part='missile'; }
  const W=burnt?[[112,96,70],[94,80,58],[126,108,80]]:TAN, D=burnt?[[50,40,32]]:BROWN, N=burnt?[[104,82,56],[90,70,48]]:NOSE, L=[];
  const cylP=(r0,r1,y0,y1,nu,nv,cols)=>{ const [P,R]=rev(0,0,r0,y0,r1,y1,0,2*PI); loft(H,P,R,nu,nv,{cols,off:.06,var:.05,par:g,jit:.01,core:1,coreM:m.dark,stagger:0}); };
  const segs=[[0,1.6,D],[1.6,9.4,W],[9.4,10.6,D],[10.6,18.8,W],[18.8,21.0,D],[21.0,29.4,W],[29.4,30.6,D],[30.6,34.8,W],[34.8,36.6,D],[36.6,39.2,W],[39.2,41.6,N],[41.6,42.6,D]].filter(q=>q[0]<len&&q[1]>from);
  for(const [y0,y1,c] of segs){ if(stages<3&&y0>=20) break; const yt=Math.min(y1,len), yb=Math.max(y0,from); if(yt-yb>.05) cylP(segR(yb+.001),segR(yt-.001),yb,yt,16,Math.max(1,Math.round((yt-yb)/2.2)),c); }
  if(stages>=3&&len>=MH){ const prof=[[1.5,42.6],[1.1,45.2],[.58,47.8],[.05,49.6]]; for(let k=0;k<prof.length-1;k++){ const [r0,y0]=prof[k],[r1,y1]=prof[k+1]; cylP(r0,r1,y0,y1,16,1,k===2?D:N); } }
  if(!from) L.push([at(cy(MR+.14,MR+.14,.3,20),0,1.6,0),[150,116,72]]); for(const y of [9.4,10.6,18.8,21,29.4,30.6,34.8,36.6]) if(y<len&&y>from) L.push([at(cy(MR+.08,MR+.08,.18,20),0,y,0),[168,132,84]]);
  if(!from){ for(let i=0;i<4;i++){ const t=i/4*2*PI+PI/4; L.push([at(cy(.38,.62,.9,10),Math.cos(t)*1.0,.5,Math.sin(t)*1.0),[70,58,46]]); const e=new THREE.ExtrudeGeometry(new THREE.Shape([[0,1.2],[2.1,.7],[2.1,3.4],[0,8.6]].map(p=>new THREE.Vector2(...p))),{depth:.26,bevelEnabled:false}); e.translate(MR+.02,0,-.13); e.rotateY(-t); L.push([e,burnt?[60,50,40]:shade(D[0],.06)]); } }
  { const r0=Math.max(from,2), r1=Math.min(len,34); if(r1>r0) L.push([at(GEO(.34,r1-r0,.5),MR+.12,(r0+r1)/2,0),burnt?[70,60,46]:[184,152,102]]); } for(const y of [7,26]) if(y<len&&y>from) L.push([at(GEO(.12,1.4,1.0),.1,y,MR+.04),[110,76,48]]);
  if(L.length) add(merge(L),m.any,0,0,0,g);
  if(!burnt&&len>30){ add(cy(MR+.07,MR+.07,.9,20),m.team,0,32.4,0,g); add(cy(MR+.07,MR+.07,.35,20),m.team,0,14.4,0,g); }
  return g; }
// umbilical tower: steel lattice, landings, swing arms retracted short of the missile, beacon
function gantry(H,{upto=1,burnt=0,lean=0}={}){ const {lattice,mesh,bb,at,GEO,cy,group,add,merge,m,PI,bg}=H; H.bx(-2.3,2.3,0,PY+.1,GZ-2.3,GZ+2.3,burnt?m.rub:m.slab); const g=group(0,PY,GZ); g.rotation.x=lean; const L=[], top=(GH-PY)*upto, Y=burnt?[80,76,70]:[226,168,36], G=burnt?[70,66,62]:[222,212,186];
  lattice(L,[0,0,0],[0,top,0],[1,0,0],[0,0,1],1.5,G,.14);
  L.push([at(GEO(4.2,.5,4.2),0,.25,0),[206,197,175]]);
  for(let y=8;y<=top;y+=8){ L.push([at(GEO(4.4,.2,4.4),0,y,0),[120,126,130]]); for(const s of [-1,1]){ L.push([at(GEO(4.4,.06,.06),0,y+1.05,s*2.2),Y],[at(GEO(.06,.06,4.4),s*2.2,y+1.05,0),Y]); } }
  if(upto>=1){ for(const y of [22,34]){ L.push([at(GEO(1.4,.9,7.2),0,y,4.4),G],[at(GEO(1.6,.12,7.4),0,y+.5,4.4),Y],[at(GEO(1.5,1.4,.6),0,y,8.0),[96,100,104]]); for(let k=0;k<6;k++) L.push([bg([0,y-.45,1.0+k*1.2],[0,y+.45,1.6+k*1.2],.06,.06,4),G]); }
    L.push([at(GEO(3.4,2.6,3.4),0,top+1.3,0),burnt?[72,68,62]:[232,220,196]],[at(GEO(3.0,.8,3.0),0,top+1.7,1.75),burnt?[30,32,34]:[54,92,104]]); }
  add(merge(L),m.any,0,0,0,g);
  if(upto>=1&&!burnt){ add(GEO(3.5,.7,3.5),m.team,0,top+2.9,0,g); add(new H.THREE.SphereGeometry(.35,8,6),m.lamp,0,top+3.5,0,g); }
  return g; }
// launch control bunker: brick with glazed diamonds on a sand block foot, pointed windows, a steel door, the tall tiled portal towards the shaft, a turquoise dome
function portal(H,o={}){ const C=kit(H); C.iwan(H.face('z',CB.z1),PS,PWH[0],PWH[1],{...PO,yb:CB.h,...o}); }
function control(H,{stage=3}={}){ const {m,mesh,hazard}=H, C=kit(H), {x0,x1,z0,z1,h}=CB, F=SD(H,cbb), [X]=F[0], [Z]=F[1]; C.solid(cbb,0,h-.1,m.slab);
  if(stage<3) return; const W=[[-21,-18,1]].length?[-5.2].map(s=>[s,6.3]):[], WX=[-29.8,-22.8].map(s=>[s,5.4]), dh=[-28,-24,0,4.1]; C.archwins(Z,W,1.7,2.9,{warm:.4}); C.archwins(X,WX,1.5,2.7,{warm:.4}); F.forEach(([Fc,a,b],k)=>{ const hs=k===0?[dh,...C.archholes(WX,1.5,2.7)]:k===1?[[PS-5.0,PS+5.0,PY-1,h],...C.archholes(W,1.7,2.9)]:[]; C.wall(Fc,a,b,k===1?PY-.5:.03,k===1?PY+.9:1.6,'base',{holes:hs}); C.wall(Fc,a,b,k===1?PY+.9:1.6,h-.1,'buff',{glaze:k<2?1:0,k:1.05,holes:hs}); if(k<2) C.frieze(Fc,a,k===1?PS-5.3:b,h-.95,{h:.9,d:.2}); if(k===1) C.frieze(Fc,PS+5.3,b,h-.95,{h:.9,d:.2}); });
  X.bx(-28,-24,.05,4.0,-.05,.1,m.black); { const L=[],Q=[]; for(const [a,b] of [[-28,-26.05],[-25.95,-24]]){ X.bb(L,a,b,.1,3.9,.1,.3,C.TEAL[1]); for(let i=0;i<4;i++) X.bb(L,a+.15,b-.15,.3+i*.92,1.05+i*.92,.3,.42,H.shade(C.TURQ[3],.12)); } X.bb(L,-28.8,-23.2,4.3,4.6,0,1.2,C.CREAM[1]); X.bb(Q,-27,-25,4.2,4.3,.3,1.1,[255,226,160]); mesh(L); mesh(Q,m.sign); } hazard(X,-28.6,-28.1,0,4.2,0,.45,1); hazard(X,-23.9,-23.4,0,4.2,0,.45,1);
  portal(H,stage<4?{tiled:.5}:{merlons:1,team:1}); if(stage>3) C.hsign(H.face('z',z1+PO.d+.1),PS,PY+10.0,'موشک',{size:1.5,pad:.36});
  const d=C.seamroof(RF.cb).top; C.dome(DM[0],DM[1],d,DM[2],{drum:DM[3],...(stage<4?{part:'frame',share:.72}:{})}); if(stage<4) return; C.evapcoolers(-12.6,-29.2,d,{n:2,ax:'x',k:1.35}); C.watertanks(-18.6,-28.6,d,{n:2,ax:'x',k:1.3});
  const A=[]; for(const [x,z,hh] of [[-20.2,-22.6,9],[-13.6,-26.0,7],[-16.0,-30.2,6]]) A.push([H.bg([x,d-.2,z],[x,d+hh,z],.08,.03,5),[70,62,50]],[H.at(H.cy(.25,.3,.4,8),x,d+.2,z),[120,108,84]]); mesh(A); }
// diesel power hall: brick with pointed lattice windows and a roll door, five brick vaults with tiled gables, three brick stacks with tile rings
function power(H,{stage=3}={}){ const {m,shutter,hazard}=H, C=kit(H), {x1,z0,z1,h}=GN, F=SD(H,gnb), [X]=F[0]; C.solid(gnb,0,h-.3,m.slab); if(stage<3) return;
  const dh=[-8.6,-4.4,0,3.6], W=[-15.6,-11.4,.4,3.6].map(s=>[s,1.4]), WZ=[[-28.3,1.4]]; C.archwins(X,W,1.6,2.8,{fill:'lattice',q:C.TURQ}); C.archwins(F[1][0],WZ,1.8,2.8,{fill:'lattice',q:C.TURQ}); F.forEach(([Fc,a,b],k)=>{ const holes=k===0?[dh,...C.archholes(W,1.6,2.8)]:k===1?C.archholes(WZ,1.8,2.8):[]; C.wall(Fc,a,b,.03,.9,'base',{k:.9,holes}); C.wall(Fc,a,b,.9,h-.3,'buff',{holes}); }); shutter(X,-8.6,-4.4,.1,3.6,C.TURQ[3]); hazard(X,-9.1,-8.6,0,3.7,0,.45,1); hazard(X,-4.4,-3.9,0,3.7,0,.45,1); C.teamline(X,z0,z1,h-.75,{h:.36,d:.14});
  C.seamroof({...RF.gn,ends:'tile'}); for(const z of [-13.2,-8.4,-3.6]) C.bstack(-30.1,z,h+7.4,.72,{y0:0,rings:[.86],band:0}); }
// gate: a small brick guard room with pointed windows and a round earth watch tower with merlons
function gate(H,{stage=3}={}){ const {m}=H, C=kit(H), {z0,h}=GT, F=SD(H,gtb); C.solid(gtb,0,h-.1,m.black,-.1); if(stage<3) return;
  const WX=[gtb.z0+1.5,gtb.z1-1.3].map(s=>[s,1.2]), WZ=[]; C.archwins(F[0][0],WX,1.3,2.3,{warm:.5}); C.box(gtb,.03,h-.15,'buff',{core:0,k:.85,hx:C.archholes(WX,1.3,2.3)}); C.frieze(F[0][0],gtb.z0,gtb.z1,h-.55,{h:.55,d:.16,edge:.12}); const y=C.seamroof(RF.gt).top; C.skydome((gtb.x0+gtb.x1)/2,gtb.z0+2.6,y,1.8,{cols:'mud'});
  { const [x,z,r,H1]=WTW, L=[], B=[]; C.shell(C.conemap(x,z,r+.16,r+.1,0,.9),0,2*Math.PI*(r+.16),0,.9,{len:1.3,h:.45,cols:C.BASE,closed:1,k0:-.3}); C.roundtower(x,z,r,H1,{taper:.88,band:0,p:.5,k:.82,slits:[[0,3.4],[.8,3.4],[1.57,3.4]]}); C.teamring(x,z,r*.89+.1,H1-.75,{h:.36}); const rr=r*.92+.12; C.tiles(C.cylmap(x,z,rr),[0,2*Math.PI*rr,5.3,6.1],{pat:'chain',size:.8,ny:1}); [5.2,6.2].forEach(yy=>C.hoop(L,x,z,yy,.16,rr+.08,C.CREAM[0],.25)); for(let i=0;i<8;i++){ const a=(i+.3)/8*Math.PI*2,q=r*.9+.06; for(const [w,hh,d,c] of [[.95,1.75,.1,C.CREAM[0]],[.62,1.45,.14,[14,12,10]]]) B.push([H.at(H.GEO(d*2,hh,w),x+Math.cos(a)*q,H1-2.4,z+Math.sin(a)*q,0,-a,0),c],[H.at(H.GEO(d*2,w*.707,w*.707).applyMatrix4(new H.THREE.Matrix4().makeRotationX(Math.PI/4)),x+Math.cos(a)*q,H1-2.4+hh/2,z+Math.sin(a)*q,0,-a,0),c]); } H.mesh(L); H.mesh(B); H.add(new H.THREE.SphereGeometry(.26,8,6),m.lamp,x,H1+1.0,z); H.mesh([[H.bg([x,H1,z],[x,H1+.9,z],.06,.06,5),[70,62,50]]]); } }
// perimeter fence with a gate gap on the near right side; barrier arm at the gate
function fence(H,{burnt=0,gaps=[]}={}){ const {mesh,bb,bg}=H, L=[], G=burnt?[60,58,56]:[176,170,150], hgt=2.5;
  const run=(a,b,fixed,ax)=>{ const n=Math.max(1,Math.round(Math.abs(b-a)/3)); for(let k=0;k<=n;k++){ const t=a+(b-a)*k/n; if(gaps.some(([g0,g1,gax])=>gax===ax&&t>g0&&t<g1)) continue; ax==='x'?bb(L,t-.06,t+.06,0,hgt+.3,fixed-.06,fixed+.06,G):bb(L,fixed-.06,fixed+.06,0,hgt+.3,t-.06,t+.06,G); }
    for(const y of [.1,1.25,hgt]) ax==='x'?bb(L,Math.min(a,b),Math.max(a,b),y,y+.06,fixed-.03,fixed+.03,G):bb(L,fixed-.03,fixed+.03,y,y+.06,Math.min(a,b),Math.max(a,b),G);
    for(let k=0;k<n;k++){ const t0=a+(b-a)*k/n,t1=a+(b-a)*(k+1)/n; ax==='x'?L.push([bg([t0,.15,fixed],[t1,hgt,fixed],.02,.02,3),G],[bg([t0,hgt,fixed],[t1,.15,fixed],.02,.02,3),G]):L.push([bg([fixed,.15,t0],[fixed,hgt,t1],.02,.02,3),G],[bg([fixed,hgt,t0],[fixed,.15,t1],.02,.02,3),G]); } };
  for(const s of [-1,1]){ run(-FN,FN,s*FN,'x'); }
  run(-FN,FN,-FN,'z'); run(-FN,4.2,FN,'z'); run(8.6,FN,FN,'z');
  mesh(L); { const C=kit(H), E=FN-.65; for(const [a,b] of [[-E,-E+7.5],[E-7.5,E]]){ const W2=(ax,p,q0,q1)=>{ const lo=H.face(ax,p+.45),hi=C.flip(H.face(ax,p-.45)); if(burnt){ C.brokenwall(lo,q0,q1,s=>1.5+Math.sin(s*1.3+p)*.9,{kind:'mud',t:.8,rough:.5}); return; } ax==='x'?H.block(p-.44,p+.44,q0+.05,q1-.05,0,2.3,H.m.slab):H.block(q0+.05,q1-.05,p-.44,p+.44,0,2.3,H.m.slab); C.wall(lo,q0,q1,0,2.35,'mud',{k:.85}); C.wall(hi,q0,q1,0,2.35,'mud',{k:.85}); const eF=ax==='x'?'z':'x'; C.wall(H.face(eF,q1-.05),p-.45,p+.45,0,2.35,'mud',{}); C.wall(C.flip(H.face(eF,q0+.05)),p-.45,p+.45,0,2.35,'mud',{}); C.merlons(lo,q0,q1,2.35,{w:1.35,h:1.1,d:.8,cols:C.MUD}); }; W2('z',E,a,b); W2('z',-E,a,b); if(!burnt||a<0){ W2('x',E,a,b); W2('x',-E,a,b); } } }
  if(!burnt){ const B=[]; bb(B,FN-.4,FN+.1,0,1.1,4.6,5.2,[60,62,64]); for(let k=0;k<6;k++) bb(B,FN-.2,FN-.05,.95,1.08,5.2+k*.55,5.75+k*.55,k%2?[214,40,30]:[236,236,232]); mesh(B); } }
// pad dressing: ventilation towers, floodlight masts, access stair on the sunny face, team band round the glacis top
function dress(H){ const {face,skin,flat,trim,bx,m,mesh,bb,bg,at,GEO,cy,shade,pick,PI,CONC}=H, L=[],Q=[];
  for(const [x,z] of VT){ const C=kit(H); C.badgir(x,z,VH+2.6,{w:4.4,y0:PY,band:0}); for(const F of [face('x',x+2.2),face('z',z+2.2)]) C.teamline(F,(F.ax==='x'?z:x)-2.2,(F.ax==='x'?z:x)+2.2,PY+1.5,{h:.42,d:.16}); }
  crownpad(H); tilering(H);
  for(const [x,z] of FL){ L.push([bg([x,PY,z],[x,PY+16,z],.22,.16,8),[222,212,186]],[at(GEO(3.0,.3,.3),x,PY+16,z,0,Math.atan2(z,-x)+PI/2,0),[96,100,104]]); for(const o of [-1,1]){ const t=Math.atan2(z,-x)+PI/2, ox=Math.cos(t)*o*1.0, oz=-Math.sin(t)*o*1.0; L.push([at(GEO(.7,.6,.4),x+ox,PY+15.6,z+oz),[60,64,70]]); Q.push([at(GEO(.5,.42,.12),x+ox-Math.sign(x)*.22,PY+15.5,z+oz-Math.sign(z)*.22),[255,226,160]]); } }
  // access stair down the sunny glacis, with rails
  { const z0=-17.8, z1=-15.6, n=12; for(let k=0;k<n;k++){ const f=(k+.5)/n, x=PT+(PF-PT)*(1-f), y=PY*f; bb(L,x-.05,x+(PF-PT)/n+.55,0,y,z0,z1,shade([214,204,180],.08)); }
    for(const z of [z0,z1]) L.push([bg([PF+.5,1.0,z],[PT,PY+1.0,z],  .05,.05,4),[236,230,212]],[bg([PF+.5,0,z],[PF+.5,1.0,z],  .05,.05,4),[236,230,212]]); }
  for(let i=0;i<36;i++){ const t=(i+.5)/36*2*PI, r=RC+2.75; if(i%2) continue; L.push([at(GEO(.3,.04,2*r*Math.sin(PI/36)),Math.cos(t)*r,PY+.13,Math.sin(t)*r,0,-t,0),[226,168,36]]); }
  mesh(L); mesh(Q,m.sign);
  // team band: segmented strip near the glacis top
  const T=[], B=oct(PF,PCF), Tp=oct(PT,PCT); for(let i=0;i<8;i++){ const f=.82, a=[B[i][0]+(Tp[i][0]-B[i][0])*f,B[i][1]+(Tp[i][1]-B[i][1])*f], b=[B[(i+1)%8][0]+(Tp[(i+1)%8][0]-B[(i+1)%8][0])*f,B[(i+1)%8][1]+(Tp[(i+1)%8][1]-B[(i+1)%8][1])*f], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.round(len/2.3), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, tilt=Math.atan((PF-PT)/PY);
    for(let k=0;k<n;k++){ if(i===0&&k>2&&k<6) continue; const f2=(k+.5)/n; const g=at(GEO(len/n-.25,.5,.1),a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2,0,0,0); g.rotateX(0); const M=new H.THREE.Matrix4().makeRotationY(-t); T.push(new H.THREE.BoxGeometry(len/n-.25,.5,.1).rotateX(-sg*tilt).applyMatrix4(M).translate(a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2)); } }
  H.add(H.merge(T),m.team); }

registerBuilding({ id:'ir-silo', name:'Iranian Missile Silo', role:'Launches the nuclear missile · 7 × 7 tiles', dist:150, ty:17, seed:SEED,
build(H){ pad(H); shaft(H); rails(H); door(H,1); door(H,-1); missile(H); gantry(H); control(H,{stage:4}); power(H); gate(H); fence(H,{gaps:[[4.2,8.6,'z']]}); dress(H); },
// 1: pad footing, the shaft dug and its first liner ring, rebar cage, liner segments waiting, fence posts
build1(H){ const {mesh,bb,bg,at,GEO,cy,shade,pick,PI,m,siteboard,PRIMER,CONC,YEL}=H; pad(H,{upto:.12,deck:0}); H.add(cy(PF-1.4,PF-1.4,.4,8),m.slab,0,.2,0).rotation.y=PI/8;
  shaft(H,{top:1.2,collar:0}); const L=[]; for(let i=0;i<20;i++){ const t=i/20*2*PI; L.push([bg([Math.cos(t)*(RS+.5),.4,Math.sin(t)*(RS+.5)],[Math.cos(t)*(RS+.5),6.4,Math.sin(t)*(RS+.5)],.05,.05,4),[150,82,52]]); } for(const y of [3.0,6.0]){ for(let i=0;i<40;i++){ const t0=i/40*2*PI,t1=(i+1)/40*2*PI; L.push([bg([Math.cos(t0)*(RS+.55),y,Math.sin(t0)*(RS+.55)],[Math.cos(t1)*(RS+.55),y,Math.sin(t1)*(RS+.55)],.04,.04,3),[150,82,52]]); } }
  for(let k=0;k<3;k++) L.push([at(cy(3.4,3.4,1.2,20),16+k*1.5,.6+k*1.25,-6,0,0,0),shade([90,96,100],.1)]);
  for(let k=0;k<9;k++) L.push([at(GEO(2.4,.45,1.6),-12+(k%3)*2.6,.6+(k/3|0)*.5,14),shade(pick(k%3===2?[[40,178,164],[246,236,210]]:[[178,120,76],[166,110,68]]),.12)]); for(let k=0;k<8;k++) L.push([at(GEO(9,.25,.25),10,.55+(k>>1)*.26,14+(k%4)*.32),shade([196,150,92],.2)]);
  bb(L,CB.x0,CB.x1,0,.4,CB.z0,CB.z1,[206,197,175]); bb(L,GN.x0,GN.x1,0,.35,GN.z0,GN.z1,[206,197,175]); bb(L,GT.x0,GT.x1,0,.35,GT.z0,GT.z1,[206,197,175]); { const C=kit(H), RW={cols:C.RAW}; C.box({x0:CB.x0+.2,x1:CB.x1-.2,z0:CB.z0+.2,z1:CB.z1-.4},.4,2.1,'buff',RW); C.box({x0:gnb.x0+.2,x1:gnb.x1-.2,z0:gnb.z0+.2,z1:gnb.z1-.2},.35,1.5,'buff',RW); for(const e of [-1,1]) C.box({x0:PS+e*4-1.1,x1:PS+e*4+1.1,z0:CB.z1-.6,z1:CB.z1+1.4},.4,4.2,'buff',RW); for(const [x,z] of VT) C.box({x0:x-2.2,x1:x+2.2,z0:z-2.2,z1:z+2.2},.3,2.4+(x>0?.8:0),'buff',RW); C.roundtower(WTW[0],WTW[1],WTW[2],2.6,{part:'frame',kind:'buff',cols:C.RAW,full:WTW[3],taper:.88,slits:0}); }
  for(const x of [-FN,FN]) for(const z of [-FN,FN]) bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL);
  mesh(L); siteboard(26,4,0); },
// 2: glacis going up in lifts, shaft liner to the deck, gantry rising, frames for the buildings, scaffold
build2(H){ const {mesh,bb,at,GEO,cy,PI,m,siteboard,scaffold,face}=H;
  pad(H,{upto:.7,deck:0,miss:(i,u,v)=>(i===1||i===2||i===5)&&v>.4&&u>.3}); shaft(H,{top:PY*.7,collar:0});
  gantry(H,{upto:.45}); { const C=kit(H); C.cframe(cbb,[5.6],{nx:4,nz:2,w:.6}); C.cframe(cbb,[CB.h-.1],{y0:5.6,nx:4,nz:2,w:.6,slabs:0,props:0}); C.roofframe({...RF.cb,part:.45,prop:4,merlons:0}); portal(H,{part:'frame'}); SD(H,gnb).forEach(([F,a,b],k)=>C.wall(F,a,b,.02,k%2?3.4:GN.h-.4,'buff',{cols:C.RAW})); C.solid(gnb,0,3.2,m.slab); C.roofframe({...RF.gn,part:.45}); C.box(gtb,0,2.6,'buff',{cols:C.RAW}); C.roundtower(WTW[0],WTW[1],WTW[2],6.4,{part:'frame',kind:'buff',cols:C.RAW,full:WTW[3],taper:.88,slits:0}); for(const [x,z] of VT) C.badgir(x,z,VH+2.6,{w:4.4,y0:0,part:'frame'}); }
  scaffold(face('x',CB.x1),CB.z0+.4,CB.z1-.4,8.6,.3);
  const L=[]; for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([at(GEO(.4,2.4,1.6),Math.cos(t)*(RS+.6),PY*.7+1.2,Math.sin(t)*(RS+.6),0,-t,0),[196,150,92]]); }
  for(let k=0;k<4;k++) L.push([at(cy(3.4,3.4,1.2,20),18+(k%2)*.2,.6+k*1.25,4,0,0,0),[96,100,104]]); mesh(L); siteboard(26,4,0); },
// 3: pad closed, one door on its rails, first stage of the missile in the shaft, gantry up, buildings closed
build3(H){ const {mesh,m,siteboard,scaffold,face,bb,at,GEO}=H; pad(H,{miss:(i,u,v)=>i===-1&&v>.62&&u>.55}); shaft(H); rails(H); door(H,-1,{name:0}); missile(H,{name:0,stages:1,len:20}); gantry(H); control(H); power(H); gate(H); dress(H);
  scaffold(face('z',CB.z1),CB.x0+.5,-12,CB.h-1,.3); siteboard(26,4,0);
  const L=[]; for(let k=0;k<4;k++) bb(L,13+k*.6,13.4+k*.6,PY,PY+.5+k*.3,12,18,[120,126,130]); mesh(L); },
// 1 destroyed: doors blown off, missile snapped and toppled across the pad, gantry bent over, buildings burnt out
destroyed1(H){ const {mesh,m,scorch,rubble,broken,face,group,at,GEO,PI,BURNT}=H; scorch(-28,28,-28,28);
  const miss=(i,u,v)=>(i===3&&u>.3&&u<.7&&v>.3)||(i===7&&u>.5&&v>.5)||(i===-1&&((u>.55&&v>.2&&v<.5)||(u<.3&&v>.65)));
  pad(H,{burnt:1,miss}); shaft(H,{burnt:1}); rails(H,{burnt:1});
  const d=group(-15.0,PY-DY+.9,2.5); d.rotation.set(.16,.7,.22); door(H,-1,{par:d,x:0,burnt:1,name:0});
  const lo=group(0,0,0); missile(H,{par:lo,name:0,burnt:1,stages:1,len:14});
  const up=group(2.6,PY+MR+.2,3.6); up.rotation.set(0,-.62,-PI/2+.05); const mm=missile(H,{par:up,name:0,burnt:1,from:15}); mm.position.y=-15-MB;
  gantry(H,{burnt:1,lean:.42});
  const {x0,x1,z0,z1}=CB, C=kit(H), RC={cols:C.HEAP}; H.bx(x0+.4,x1-.4,0,4.2,z0+.4,z1-.4,m.dark); SD(H,cbb).forEach(([F,a,b],k)=>{ const hf=[s=>9.4-Math.abs(s+26)*.5,s=>8.8-Math.abs(s+12)*.3,s=>9.6,s=>9][k]; C.brokenwall(F,a,b,hf,{kind:'buff',holes:k===0?[[-28,-24,0,4.1]]:k===1?[[PS-4,PS+4,PY,14]]:[]}); }); portal(H,{part:'broken'}); C.dome(DM[0],DM[1],CB.h-3.4,DM[2],{drum:DM[3]+1.4,part:'broken'});
  H.bx(GN.x0+.6,GN.x1-.4,0,1.2,GN.z0+.4,GN.z1-.4,m.dark); SD(H,gnb).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>4.6-Math.abs(s+6)*(k%2?.02:.13),{kind:'buff'})); C.barrel(gnb.x0,gnb.x1,GN.z0,GN.z1,GN.h-1.2,{ax:'x',n:5,h:2.7,part:'broken'}); C.bstack(-30.1,-13.2,7,.72,{part:'broken',full:GN.h+7.4}); C.bstack(-30.1,-3.6,9.5,.72,{part:'broken',full:GN.h+7.4}); C.roundtower(WTW[0],WTW[1],WTW[2],6.8,{part:'broken',k:.8}); SD(H,gtb).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>3.0+Math.sin(s+k)*.7,{kind:'buff'})); H.bx(gtb.x0+.4,gtb.x1-.4,0,1,gtb.z0+.4,gtb.z1-.4,m.dark); tilering(H,{burnt:1});
  fence(H,{burnt:1,gaps:[[4.2,8.6,'z'],[-20,-6,'x'],[10,22,'z']]});
  rubble(-21,21,-21,21,1.4,220,{ember:.06,...RC}); rubble(x0,x1,z0+.9,z1,3.2,90,{ember:.1,...RC});
  for(const [x,z] of VT) C.badgir(x,z,VH+2.6,{w:4.4,y0:PY,part:'broken'}); C.sherds(x0,x1+3,z1,z1+5,50,{h:1.4});
  H.add(H.merge([at(GEO(.12,.5,3.0),PF-.9,2.2,-6.5,0,0,.32)]),m.team); },
// 2 destroyed: pad cut down to a low ring of rubble, the nose shroud and a bent door lying on it
destroyed2(H){ const {m,scorch,rubble,group,broken,face,at,GEO,PI}=H; scorch(-30,30,-30,30); pad(H,{upto:.5,burnt:1,deck:1,miss:(i,u,v)=>(i>=0&&v>.4&&(u*7+i)%3<1)||(i===-1&&Math.abs(u-.5)+Math.abs(v-.5)<.5&&Math.sin(u*11+1)*Math.cos(v*9+2)+.5*Math.sin(u*23+v*17)>.25)}); shaft(H,{burnt:1,top:PY*.5,collar:0});
  const C=kit(H), RC={cols:[...C.HEAP,...SC]}; H.add(H.cy(PF-1.4,PF-1.4,.3,8),m.rub,0,.15,0).rotation.y=PI/8; rubble(-22,22,-22,22,7.4,560,{ember:.04,...RC}); rubble(CB.x0,CB.x1,CB.z0+.9,CB.z1,3.0,110,RC); rubble(GN.x0,GN.x1,GN.z0,GN.z1,1.8,40,RC); rubble(GT.x0,GT.x1,GT.z0,GT.z1,1.6,30,RC); SD(H,cbb).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>2.2+Math.sin(s*.8+k),{kind:'buff'})); C.lay(()=>C.dome(0,0,0,DM[2]*.95,{drum:.6,part:'broken'}),[-7.6,2.6,-22.6],[.6,.5,-.35]); C.brokenwall(H.face('z',CB.z1+1.6),PS-5.4,PS-2.8,s=>8.4+Math.sin(s*2),{kind:'tile',t:1}); C.brokenwall(H.face('z',CB.z1+1.6),PS+2.8,PS+5.4,s=>5.4+Math.sin(s*2),{kind:'tile',t:1}); C.sherds(CB.x0,CB.x1,CB.z1,CB.z1+6,70,{h:2.4}); for(const [x,z] of VT) C.brokenwall(H.face('x',x+2.2),z-2.2,z+2.2,s=>4.6+Math.sin(s*2)*.8,{kind:'mud',t:1});
  fence(H,{burnt:1,gaps:[[4.2,8.6,'z'],[-24,12,'x'],[-20,20,'z']]});
  const d=group(12,1.4-DY+1.2,-6); d.rotation.set(.2,-.4,.1); door(H,1,{par:d,x:0,burnt:1,name:0});
  const up=group(-8,3.6,9); up.rotation.set(.1,.6,-PI/2+.1); const mm=missile(H,{par:up,name:0,burnt:1,from:30.6}); mm.position.y=-30.6-MB; }
}); }
