// Russian nuclear missile silo (ru-silo), 7 × 7 tiles: the same launch complex as `silo`.
// Kept: the raised pad with the open shaft, two half-disc blast doors on rails, the missile in the shaft, the umbilical tower, the control
// bunker, power hall, ventilation towers, floodlights, gatehouse and fence, all on the same spots.
// Russian: a dark green Topol/Yars-like missile with black and white bands and a red tip, heavy green lids stepped up like a dome with red and
// white rims, a control block of prefab concrete panels under a green metal roof, a brick power hall with an oxide roof and banded stacks,
// a gatehouse with the sign КПП, a PO-2 concrete fence and red stars.
// Moving parts, exactly as in silo.js: groups `east` and `west` (userData.part the same) hold the door halves, closed at group x = 0 and placed at
// x = ±OPEN (12.6 m); they slide along X only. The group `missile` stands at (0, 0.4, 0), its tip 50 m above ground, and lifts along Y.
// NOTE for the game build: tools/kit.mjs facilities() swaps the US missile for a Minuteman III; do not do that for ru-silo, this missile is final.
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
const CB={x0:-21,x1:-3,z0:-30.6,z1:-21.5,h:10.6};            // launch control bunker straddling the far pad edge
const GN={x0:-30.9,x1:-25.6,z0:-18,z1:6,h:5.4};              // diesel power hall, far left
const GT={x0:25.2,x1:30.8,z0:9,z1:19.6,h:4.4};               // security gatehouse, near right
const VT=[[-15.5,14.5],[15.5,-14.5]], VH=PY+9.5;              // ventilation towers on the deck
const FL=[[-18.4,-18.4],[18.4,-18.4],[-18.4,18.4],[18.4,18.4]]; // floodlight masts
const FN=31.6;                                               // perimeter fence
const oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
const inOct=(x,z,h,c)=>Math.abs(x)<=h&&Math.abs(z)<=h&&Math.abs(x)+Math.abs(z)<=2*h-c;
const PADC=[[166,163,155],[176,173,165],[156,153,146],[182,179,171],[170,167,159]], DECK=[[150,150,146],[158,158,154],[142,142,138],[164,163,158]];
const HULL=[[74,92,66],[68,85,61],[80,99,72],[71,89,63]], WHITE=[[236,236,232],[228,229,226],[242,242,238],[232,232,228]], DOOR=[[96,116,94],[88,107,86],[104,125,102],[92,111,90]];
const RW=i=>i%2?[190,44,34]:[232,230,224];
// roofs, shared by build3, build and the wreck
const roofs=C=>({cb:{x0:CB.x0,x1:CB.x1,z0:CB.z0,z1:CB.z1,y:CB.h,h:1.7,run:2.0,over:.6,kind:'skirt',cols:C.GREEN,tw:.95,th:2.2,snow:'rail'},
  gn:{x0:GN.x0,x1:GN.x1,z0:GN.z0,z1:GN.z1,y:GN.h,h:1.7,over:.5,kind:'gable',ax:'z',gable:'brick',cols:C.OXIDE,tw:.95,th:2.0,snow:0},
  gt:{x0:GT.x0,x1:GT.x1,z0:GT.z0,z1:GT.z1,y:GT.h,h:1.5,run:1.2,over:.45,kind:'skirt',cols:C.GREEN,tw:.8,th:1.6,snow:0}});
// flat five-pointed star standing in the plane x = const of a group
const starG=(THREE,r,d)=>new THREE.ExtrudeGeometry(new THREE.Shape([...Array(10)].map((_,i)=>{ const a=i/10*2*Math.PI,q=i%2?r*.42:r; return new THREE.Vector2(Math.sin(a)*q,Math.cos(a)*q); })),{depth:d,bevelEnabled:false});

// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// hardened pad: sloped precast glacis, deck slabs with the shaft open in the middle. upto lowers it, miss knocks panels out
function pad(H,{upto=1,burnt=0,miss=()=>0,deck=1}={}){ const {m,BURNT}=H, y1=PY*upto, B=oct(PF,PCF), T=oct(PF+(PT-PF)*upto,PCF+(PCT-PCF)*upto), cols=burnt?BURNT:PADC;
  for(let i=0;i<8;i++){ const a=B[i],b=B[(i+1)%8],c=T[(i+1)%8],d=T[i], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,1,(a[1]+b[1])/2];
    loft(H,bil([a[0],0,a[1]],[b[0],0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]),()=>mid,Math.max(1,Math.round(len/2.3)),Math.max(1,Math.round(y1/1.6)),{cols,off:.14,var:.16,skip:(u,v)=>miss(i,u,v)}); }
  if(!deck) return;
  const DH=PT+(PF-PT)*(1-upto);
  loft(H,(u,v)=>[-DH+2*DH*u,y1,-DH+2*DH*v],()=>[0,1,0],20,20,{cols:burnt?BURNT:DECK,off:.06,var:.1,stagger:0,skip:(u,v)=>{ const x=-DH+2*DH*u,z=-DH+2*DH*v; return !inOct(x,z,DH-.2,PCT)||Math.hypot(x,z)<RC-.15||miss(-1,u,v); }}); }
// open shaft: dark liner, lit rings, steel collar with hazard stripes
function shaft(H,{burnt=0,top=PY,collar=1}={}){ const {m,mesh,at,GEO,cy,PI,shade,pick}=H; const [P,R]=rev(0,0,RS,0,RS,top,0,2*PI);
  loft(H,P,(u,v)=>{ const r=R(u,v); return [-r[0],0,-r[2]]; },24,Math.max(1,Math.round(top/1.5)),{cols:burnt?[[40,38,36],[48,46,44]]:[[78,82,86],[70,74,78],[86,90,94]],off:.1,var:.1});
  H.add(cy(RS,RS,.3,32),m.dark,0,.15,0);
  if(!burnt&&top>=PY){ for(const y of [1.6,3.4]){ const L=[]; for(let i=0;i<16;i++){ const t=(i+.5)/16*2*PI; L.push(at(GEO(.2,.18,1.2),Math.cos(t)*(RS-.25),y,Math.sin(t)*(RS-.25),0,-t,0)); } H.add(H.merge(L),m.lamp); } }
  if(!collar) return; const L=[]; const [Pc,Rc]=rev(0,0,RC,top,RS,top,0,2*PI);
  for(let i=0;i<48;i++){ const t0=i/48*2*PI,t1=(i+1)/48*2*PI-.01,tm=(t0+t1)/2; L.push([at(GEO(RC-RS,.36,2*RC*Math.sin(PI/48)-.04),Math.cos(tm)*(RS+RC)/2,top+.18,Math.sin(tm)*(RS+RC)/2,0,-tm,0),burnt?shade(pick(H.BURNT),.2):RW(i)]); }
  for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI; L.push([at(GEO(.45,.5,2*RS*Math.sin(PI/40)+.02),Math.cos(t)*(RS+.2),top+.25,Math.sin(t)*(RS+.2),0,-t,0),burnt?[50,48,46]:[96,100,104]]); } for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([at(GEO(.22,.2,.22),Math.cos(t)*(RS+.4),top+.62,Math.sin(t)*(RS+.4)),[60,62,64]]); }
  mesh(L); }
// door rails across the deck (fixed) and the two half-disc blast doors (moving)
function rails(H,{burnt=0}={}){ const {mesh,bb}=H, L=[]; for(const z of RAILZ){ for(const s of [-1,1]){ const a=s>0?RC-.6:-PT+.4, b=s>0?PT-.4:-RC+.6; bb(L,Math.min(a,b),Math.max(a,b),PY,PY+.22,z-.55,z+.55,burnt?[50,48,46]:[96,100,104]); bb(L,Math.min(a,b),Math.max(a,b),PY+.22,PY+.36,z-.12,z+.12,burnt?[60,58,56]:[170,176,180]); }
  } for(const s of [-1,1]) bb(L,s*(PT-1.1)-.5,s*(PT-1.1)+.5,PY,PY+1.6,-8,8,burnt?[54,50,48]:[186,44,34]); mesh(L); }
function door(H,s,{par,x=s*OPEN,burnt=0,name=1}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(x,0,0,par||H.root); if(name){ g.name=s>0?'east':'west'; g.userData.part=g.name; }
  const a0=s>0?-PI/2:PI/2, y=DY, C=burnt?H.BURNT:DOOR;
  const sh=new THREE.Shape(); sh.absarc(0,0,DR,a0,a0+PI,false); sh.lineTo(0,0); const e=new THREE.ExtrudeGeometry(sh,{depth:DT,bevelEnabled:false,curveSegments:24}); e.rotateX(-PI/2); add(e,m.black,0,y,0,g);
  // top plates between radial ribs, a raised inner tier, rim plates with a hazard band, toothed meeting edge, wheel bogies
  loft(H,(u,v)=>{ const t=a0+PI*u, r=1.0+(DR-1.5)*v; return [Math.cos(t)*r,y+DT,-Math.sin(t)*r]; },()=>[0,1,0],10,4,{cols:C,off:.1,var:.14,par:g,core:0});
  const L=[]; for(let i=0;i<20;i++){ const t=a0+(i+.5)/20*PI, w=2*DR*Math.sin(PI/40)-.08; L.push([at(GEO(.3,DT-.5,w),Math.cos(t)*(DR+.05),y+(DT-.5)/2+.1,-Math.sin(t)*(DR+.05),0,t,0),burnt?shade(pick(C),.2):shade(pick(C),.12)]); L.push([at(GEO(.32,.35,w),Math.cos(t)*(DR+.06),y+DT-.25,-Math.sin(t)*(DR+.06),0,t,0),burnt?shade(pick(C),.2):RW(i)]); }
  // the lid steps up to the middle like a shallow dome: a broad tier with its own rim plates under the inner one
  { const R1=DR*.74,sh3=new THREE.Shape(); sh3.absarc(0,0,R1,a0,a0+PI,false); sh3.lineTo(0,0); const e3=new THREE.ExtrudeGeometry(sh3,{depth:.5,bevelEnabled:false,curveSegments:20}); e3.rotateX(-PI/2); add(e3,burnt?m.rub:m.dark,0,y+DT,0,g);
    loft(H,(u,v)=>{ const t=a0+PI*u, q=DR*.40+(R1-.1-DR*.40)*v; return [Math.cos(t)*q,y+DT+.62-.14*v,-Math.sin(t)*q]; },()=>[0,1,0],9,2,{cols:C,off:.08,var:.14,par:g,core:0});
    for(let i=0;i<16;i++){ const t=a0+(i+.5)/16*PI; L.push([at(GEO(.2,.5,2*R1*Math.sin(PI/32)-.06),Math.cos(t)*R1,y+DT+.27,-Math.sin(t)*R1,0,t,0),shade(pick(C),.2)]); } }
  for(let i=1;i<6;i++){ const t=a0+i/6*PI; L.push([at(GEO(DR-1.6,.55,.42),Math.cos(t)*(DR/2+.3),y+DT+.62,-Math.sin(t)*(DR/2+.3),0,t,0),burnt?shade(pick(C),.2):[122,140,118]]); }
  { const sh2=new THREE.Shape(); sh2.absarc(0,0,DR*.42,a0,a0+PI,false); sh2.lineTo(0,0); const e2=new THREE.ExtrudeGeometry(sh2,{depth:1.2,bevelEnabled:false,curveSegments:16}); e2.rotateX(-PI/2); add(e2,burnt?m.rub:m.dark,0,y+DT,0,g);
    loft(H,(u,v)=>{ const t=a0+PI*u, r=.4+(DR*.42-.6)*v; return [Math.cos(t)*r,y+DT+1.2,-Math.sin(t)*r]; },()=>[0,1,0],5,2,{cols:burnt?C:[[78,97,77],[84,104,83]],off:.08,var:.1,par:g,core:0}); }
  for(let i=0;i<10;i++){ const z=-DR+.4+(i+.5)*(2*DR-.8)/10; L.push([at(GEO(.4,DT+.1,(2*DR-.8)/10-.06),s*.2,y+DT/2,z),burnt?shade(pick(C),.2):RW(i)]); }
  for(const z of [-6.5,6.5]) L.push([at(GEO(.5,.4,.7),s*(DR-2.4),y+DT+.2,z),[70,74,78]]);
  for(const z of RAILZ) for(const xo of [2.6,6.2]) L.push([at(cy(.42,.42,.5,12),s*xo,PY+.78,z,PI/2),[40,42,44]],[at(GEO(1.3,.5,.8),s*xo,y+.05,z),shade(pick(C),.05)]);
  L.push([at(GEO(1.8,1.0,2.4),s*(DR-1.6),y+DT+.5,0),burnt?[50,48,46]:[86,104,84]],[at(GEO(.2,.5,1.6),s*(DR-.66),y+DT+.6,0),burnt?[50,48,46]:[60,64,66]]);
  add(merge(L),m.any,0,0,0,g);
  if(!burnt){ const T=[]; for(let i=0;i<9;i++){ const t=a0+(i+.5)/9*PI, r=DR-1.25; T.push(at(GEO(.35,.08,2*r*Math.sin(PI/18)-.3),Math.cos(t)*r,y+DT+.15,-Math.sin(t)*r,0,t,0)); } add(merge(T),m.team,0,0,0,g); }
  return g; }
// the missile: three white stages with dark interstages, nose shroud, raceway, checker roll band, team band
function missile(H,{par,stages=3,burnt=0,name=1,len=MH,from=0}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(0,MB,0,par||H.root); if(name){ g.name='missile'; g.userData.part='missile'; }
  const W=burnt?[[62,68,56],[52,58,48],[70,76,62]]:HULL, WB=burnt?[[104,100,94]]:WHITE, D=burnt?[[44,42,40]]:[[34,36,36],[40,42,41]], L=[];
  const cylP=(r0,r1,y0,y1,nu,nv,cols)=>{ const [P,R]=rev(0,0,r0,y0,r1,y1,0,2*PI); loft(H,P,R,nu,nv,{cols,off:.06,var:.05,par:g,jit:.01,core:1,coreM:m.dark,stagger:0}); };
  const segs=[[0,1.4,'D'],[1.4,16.6,'W'],[16.6,18.4,'B'],[18.4,20.0,'D'],[20.0,30.8,'W'],[30.8,32.2,'B'],[32.2,33.4,'D'],[33.4,38.2,'W'],[38.2,39.3,'B'],[39.3,40.4,'D']].filter(sg=>sg[0]<len&&sg[1]>from);
  for(const [y0,y1,k] of segs){ if(stages<3&&y0>=20) break; const yt=Math.min(y1,len), yb=Math.max(y0,from); cylP(MR,MR,yb,yt,16,Math.max(1,Math.round((yt-yb)/2.2)),k==='W'?W:k==='B'?WB:D); }
  if(stages>=3&&len>=MH){ // shoulder and nose shroud
    const prof=[[MR,40.4],[MR-.05,41.2],[1.9,43.4],[1.45,45.6],[.9,47.6],[.35,49.1],[.05,49.6]];
    for(let j=0;j<prof.length-1;j++){ const [r0,y0]=prof[j],[r1,y1]=prof[j+1]; cylP(r0,r1,y0,y1,16,1,j<1?D:j<4?W:burnt?[[110,48,40]]:[[190,42,32],[178,38,30]]); }
    if(!burnt) for(const [k,q,o] of [[1,[238,230,208],.06],[.82,[186,40,32],.1]]) for(const a of [0,PI/2,PI,-PI/2]){ const s=starG(THREE,1.45*k,.07); s.translate(0,0,MR+o); s.rotateY(a); s.translate(0,36.0,0); L.push([s,q]); }
  }
  // nozzle skirt and nozzles, raceway, umbilical plates, rings
  if(!from) L.push([at(cy(MR+.12,MR+.12,.3,20),0,1.4,0),[84,88,86]]); for(const y of [18.4,20.0,32.2,33.4]) if(y<len&&y>from) L.push([at(cy(MR+.08,MR+.08,.18,20),0,y,0),[120,124,128]]);
  if(!from){ for(let i=0;i<4;i++){ const t=i/4*2*PI+PI/4; L.push([at(cy(.38,.62,.9,10),Math.cos(t)*1.0,.5,Math.sin(t)*1.0),[70,66,62]]); } }
  { const r0=Math.max(from,2), r1=Math.min(len,32); if(r1>r0) L.push([at(GEO(.34,r1-r0,.5),MR+.12,(r0+r1)/2,0),burnt?[70,68,64]:[92,112,82]]); } for(const y of [8,26]) if(y<len&&y>from) L.push([at(GEO(.12,1.4,1.0),.1,y,MR+.04),[70,74,78]]);
  if(burnt) L.forEach(e=>{ if(e[1][0]>150) e[1]=shade(pick(W),.2); });
  if(L.length) add(merge(L),m.any,0,0,0,g);
  if(!burnt&&len>30){ add(cy(MR+.07,MR+.07,.9,20),m.team,0,28.6,0,g); add(cy(MR+.07,MR+.07,.35,20),m.team,0,11.0,0,g); }
  return g; }
// umbilical tower: steel lattice, landings, swing arms retracted short of the missile, beacon
function gantry(H,{upto=1,burnt=0,lean=0}={}){ const {lattice,mesh,bb,at,GEO,cy,group,add,merge,m,PI,bg}=H; H.bx(-2.3,2.3,0,PY+.1,GZ-2.3,GZ+2.3,burnt?m.rub:m.slab); const g=group(0,PY,GZ); g.rotation.x=lean; const L=[], top=(GH-PY)*upto, Y=burnt?[80,76,70]:[190,44,34], G=burnt?[70,66,62]:[92,122,100];
  lattice(L,[0,0,0],[0,top,0],[1,0,0],[0,0,1],1.5,G,.14);
  L.push([at(GEO(4.2,.5,4.2),0,.25,0),[150,148,142]]);
  for(let y=8;y<=top;y+=8){ L.push([at(GEO(4.4,.2,4.4),0,y,0),[120,126,130]]); for(const s of [-1,1]){ L.push([at(GEO(4.4,.06,.06),0,y+1.05,s*2.2),Y],[at(GEO(.06,.06,4.4),s*2.2,y+1.05,0),Y]); } }
  if(upto>=1){ for(const y of [22,34]){ L.push([at(GEO(1.4,.9,7.2),0,y,4.4),G],[at(GEO(1.6,.12,7.4),0,y+.5,4.4),Y],[at(GEO(1.5,1.4,.6),0,y,8.0),[96,100,104]]); for(let k=0;k<6;k++) L.push([bg([0,y-.45,1.0+k*1.2],[0,y+.45,1.6+k*1.2],.06,.06,4),G]); }
    L.push([at(GEO(3.4,2.6,3.4),0,top+1.3,0),burnt?[72,68,62]:[206,201,188]],[at(GEO(3.0,.8,3.0),0,top+1.7,1.75),burnt?[30,32,34]:[54,92,104]]); }
  add(merge(L),m.any,0,0,0,g);
  if(upto>=1&&!burnt){ add(GEO(3.5,.7,3.5),m.team,0,top+2.9,0,g); add(new H.THREE.SphereGeometry(.35,8,6),m.lamp,0,top+3.5,0,g); const st=[]; for(const [k,q,o] of [[1,[238,230,208],1.72],[.8,[186,40,32],1.78]]){ const s=starG(H.THREE,1.0*k,.07); s.rotateY(PI/2); s.translate(o,top+1.3,0); st.push([s,q]); } add(merge(st),m.any,0,0,0,g); }
  return g; }
// launch control bunker: hardened block, satcom radome, antennas, blast door
function control(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,shade,pick,unit,hazard,glaze,CONC,BURNT,THREE}=H, {x0,x1,z0,z1,h}=CB, X=face('x',x1), Z=face('z',z1), cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.5,cols,mt:m.any};
  const C=RU(H), RF=roofs(C), WX=[[-28.7,7.6],[-26.05,7.6],[-23.4,7.6]], WZ=C.spread(x0+1,x1-1,6).map(x=>[x,7.6]), pc=burnt?C.burn(C.PANEL):C.PANEL;
  bx(x0,x1,0,h,z0,z1,m.slab); C.panels(X,z0,z1,0,h,{w:3.03,h:3.5,cols:pc,holes:[[-28,-24,0,4.2],...C.holes(WX,1.7,1.9)]}); C.panels(Z,x0,x1,PY,h,{w:3,h:2.8,cols:pc,holes:C.holes(WZ,1.7,1.9)});
  if(stage<3) return; backs(H,x0,x1,z0,z1,0,h,{tw:2.3,th:1.5,cols:pc,mt:m.any}); const d=C.seamroof(RF.cb).top; if(burnt) return; C.windows(X,WX,1.7,1.9,{style:'plain',warm:.3}); C.windows(Z,WZ,1.7,1.9,{style:'plain',warm:.3});
  X.bx(-28.3,-23.7,0,4.2,0,.25,m.steel); X.bx(-28,-24,.05,3.8,.15,.38,m.dark); for(const [a,b] of [[-28,-26.05],[-25.95,-24]]){ const D=[]; X.bb(D,a,b,.1,3.75,.36,.5,[74,104,82]); X.bb(D,a+.2,b-.2,.4,3.4,.5,.56,[86,118,94]); mesh(D); C.star(X,(a+b)/2,2.0,.62,{q:[196,48,38],d:.56}); }
  const L=[],Q=[]; X.bb(L,-28.8,-23.2,4.5,4.75,0,1.4,[74,104,82]); X.bb(Q,-27,-25,4.4,4.5,.2,1.2,[255,226,160]); C.downpipe(X,[z0+.4,z1-.3],.3,h); C.downpipe(Z,[x1-.3],PY,h); mesh(L); mesh(Q,m.sign);
  // satcom radome on a drum, whip aerials and roof plant on the flat middle of the roof
  const R=[]; R.push([H.at(H.cy(2.2,2.4,1.2,20),-15.5,d+.6,-26.05),[190,186,176]]); mesh(R); H.add(new THREE.SphereGeometry(2.5,20,10,0,2*Math.PI,0,Math.PI*.58),m.white,-15.5,d+1.7,-26.05);
  unit(-8.0,d,-26.4,2.4,1.1,2.6,2); unit(-11.4,d,-25.6,1.8,.9,1.8,1);
  const A=[]; for(const [x,z,hh] of [[-18.6,-24.2,8],[-5.8,-24.2,6],[-18.6,-28.0,6]]) A.push([H.bg([x,d-.2,z],[x,d+hh,z],.08,.03,5),[60,62,64]],[H.at(H.cy(.25,.3,.4,8),x,d+.2,z),[96,100,104]]); mesh(A); }
// diesel power hall with radiators and exhaust stacks
function power(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,shutter,hazard,stack,CLAD,BURNT}=H, {x0,x1,z0,z1,h}=GN, X=face('x',x1), Z=face('z',z1);
  const C=RU(H), RF=roofs(C), cols=burnt?C.burn(C.BRICK):C.BRICK, bk=burnt?{cols,band:C.burn(C.PALEBRICK),bands:[1.2,4.8]}:{cols,bands:[1.2,4.8]};
  bx(x0,x1,0,h,z0,z1,m.slab); C.brick(X,z0,z1,0,h,{...bk,holes:[[-9,-4.6,0,3.6]]}); C.brick(Z,x0,x1,0,h,bk);
  if(stage<3) return; backs(H,x0,x1,z0,z1,0,h,{cols}); C.seamroof(RF.gn); if(burnt) return;
  shutter(X,-9,-4.6,.1,3.6,[96,124,104]); H.add(H.merge([].concat(...[-9.25,-4.35].map(z=>[...Array(6)].map((_,i)=>{ const g=GEO2(H,.4,.58,.45); g.translate(x1+.2,.3+i*.6,z); return [g,RW(i)]; })))),m.any);
  const L=[]; for(const z of [-15,-12,0,3]) { X.bb(L,z-1.1,z+1.1,1.5,3.9,.05,.2,[70,76,78]); for(let k=0;k<6;k++) X.bb(L,z-1.0,z+1.0,1.6+k*.38,1.75+k*.38,.15,.35,[186,186,180]); } mesh(L);
  for(const z of [-14,-8,-2]) C.stack(-28.25,z,h+7,.55,{y0:h+.6,band:0,bands:5}); }
const GEO2=(H,a,b,c)=>new H.THREE.BoxGeometry(a,b,c);
// security gatehouse with a glazed booth, small watch cab, and the fence gate
function gate(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,glaze,pdoor,CONC,BURNT,lattice,at,GEO}=H, {x0,x1,z0,z1,h}=GT, X=face('x',x1), Z=face('z',z1), cols=burnt?BURNT:CONC;
  const C=RU(H), RF=roofs(C), pc=burnt?C.burn(C.WHITEW):C.WHITEW, WX=C.spread(z0+.4,z1-.4,4).map(z=>[z,2.3]), WZ=[[28.9,2.3]];
  bx(x0,x1,0,h,z0,z1,m.slab); for(const [F,a,b,W] of [[X,z0,z1,WX],[Z,x0,x1,WZ]]){ C.rustic(F,a,b,0,.9,{len:1.4,h:.45,d1:.2}); C.wall(F,a,b,.9,h,'white',{tw:1.5,th:1.1,holes:C.holes(W,1.5,1.7),cols:pc}); }
  if(stage<3) return; backs(H,x0,x1,z0,z1,0,h,{tw:2.3,th:1.5,cols:pc,mt:m.any}); C.seamroof(RF.gt); if(burnt) return;
  C.windows(X,WX,1.5,1.7,{style:'plain',warm:.35}); C.windows(Z,WZ,1.5,1.7,{style:'plain',warm:.35}); pdoor(Z,26.3,[74,104,82],{w:1.1,h:2.4,can:0}); 
  // watch cab on legs over the gatehouse roof
  const L=[]; lattice(L,[28.2,h,14.3],[28.2,h+6.2,14.3],[1,0,0],[0,0,1],1.1,[92,122,100],.09); L.push([at(GEO(3.6,.3,3.6),28.2,h+6.3,14.3),[150,148,142]],[at(GEO(3.6,.25,3.6),28.2,h+9.1,14.3),[226,223,212]]); mesh(L);
  const F=face('x',30.0), FZ=face('z',16.1); glaze(F,12.5,16.1,h+6.6,h+8.9,3,2,{warm:.3,fr:0}); glaze(FZ,26.4,30.0,h+6.6,h+8.9,3,2,{warm:.3,fr:0}); bx(26.4,30.0,h+6.45,h+6.6,12.5,16.1,m.dark);
  C.seamroof({x0:26.4,x1:30.0,z0:12.5,z1:16.1,y:h+9.2,h:1.3,over:.4,kind:'hip',cols:C.GREEN,tw:.6,th:1.4,s:.6,snow:0,band:0}); C.hsign(face('x',30.25),14.3,h+.9,'КПП',{size:1.15,pad:.5}); }
// perimeter fence with a gate gap on the near right side; barrier arm at the gate
function fence(H,{burnt=0,gaps=[]}={}){ const {mesh,bb}=H;
  const C=RU(H), step=3.16, wall=(a,b,fixed,ax)=>{ // solid lengths of precast fence, leaving out the pieces inside the gaps
    const n=Math.round(Math.abs(b-a)/step),e=(b-a)/n; let st=null; for(let k=0;k<=n;k++){ const t=a+(k+.5)*e,on=k<n&&!gaps.some(([g0,g1,gax])=>gax===ax&&t>g0&&t<g1); if(on&&st===null) st=a+k*e; if(!on&&st!==null){ const en=a+k*e; ax==='x'?C.fence(st,fixed,en,fixed,FO):C.fence(fixed,st,fixed,en,FO); st=null; } } }, FO={h:2.3,cols:burnt?C.burn(C.PANEL):C.PANEL,step};
  const F1=FN-.12; wall(-FN+.3,FN-.3,F1,'x'); wall(-FN+.3,FN-.3,-F1,'x'); wall(-FN+.3,FN-.3,-F1,'z'); wall(-FN+.3,4.2,F1,'z'); wall(8.6,FN-.3,F1,'z');
  if(!burnt){ const B=[]; bb(B,FN-.4,FN+.1,0,1.1,4.6,5.2,[60,62,64]); for(let k=0;k<6;k++) bb(B,FN-.2,FN-.05,.95,1.08,5.2+k*.55,5.75+k*.55,k%2?[214,40,30]:[236,236,232]); mesh(B); } }
// pad dressing: ventilation towers, floodlight masts, access stair on the sunny face, team band round the glacis top
function dress(H){ const {face,skin,flat,trim,bx,m,mesh,bb,bg,at,GEO,cy,shade,pick,PI,CONC}=H, L=[],Q=[];
  for(const [x,z] of VT){ bx(x-2.2,x+2.2,PY,VH-1.2,z-2.2,z+2.2,m.slab); for(const F of [face('x',x+2.2),face('z',z+2.2)]) skin(F,(F.ax==='x'?z:x)-2.15,(F.ax==='x'?z:x)+2.15,PY+.05,VH-1.25,{tw:2.2,th:1.5,cols:CONC,mt:m.any});
    bx(x-2.7,x+2.7,VH-1.25,VH-1.0,z-2.7,z+2.7,m.dark); for(let k=0;k<4;k++){ L.push([at(GEO(5.0,.12,5.0),x,VH-.85+k*.24,z),[150,156,160]]); } RU(H).seamroof({x0:x-2.4,x1:x+2.4,z0:z-2.4,z1:z+2.4,y:VH+.1,h:1.5,over:.45,kind:'hip',cols:RU(H).GREEN,tw:.8,th:1.5,s:.6,snow:0,band:0});
    trim(face('x',x+2.2),z-2.2,z+2.2,VH-2.0,.4); trim(face('z',z+2.2),x-2.2,x+2.2,VH-2.0,.4);
    for(const F of [face('x',x+2.2),face('z',z+2.2)]){ const c=F.ax==='x'?z:x; F.bb(L,c-1.5,c+1.5,PY+3.2,PY+6.6,.05,.25,[80,86,90]); for(let k=0;k<9;k++) F.bb(L,c-1.4,c+1.4,PY+3.35+k*.36,PY+3.5+k*.36,.2,.5,[150,156,160]); } }
  for(const [x,z] of FL){ L.push([bg([x,PY,z],[x,PY+16,z],.22,.16,8),[92,122,100]],[at(GEO(3.0,.3,.3),x,PY+16,z,0,Math.atan2(z,-x)+PI/2,0),[96,100,104]]); for(const o of [-1,1]){ const t=Math.atan2(z,-x)+PI/2, ox=Math.cos(t)*o*1.0, oz=-Math.sin(t)*o*1.0; L.push([at(GEO(.7,.6,.4),x+ox,PY+15.6,z+oz),[60,64,70]]); Q.push([at(GEO(.5,.42,.12),x+ox-Math.sign(x)*.22,PY+15.5,z+oz-Math.sign(z)*.22),[255,226,160]]); } }
  // access stair down the sunny glacis, with rails
  { const z0=-17.8, z1=-15.6, n=12; for(let k=0;k<n;k++){ const f=(k+.5)/n, x=PT+(PF-PT)*(1-f), y=PY*f; bb(L,x-.05,x+(PF-PT)/n+.55,0,y,z0,z1,shade([176,172,164],.08)); }
    for(const z of [z0,z1]) L.push([bg([PF+.5,1.0,z],[PT,PY+1.0,z],.05,.05,4),[222,218,206]],[bg([PF+.5,0,z],[PF+.5,1.0,z],.05,.05,4),[222,218,206]]); }
  // safety rail round the deck edge, hazard edge at the collar, deck markings
  const O=oct(PT-.5,PCT); for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.round(len/2.2)); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; if(Math.abs(z+16.7)<1.3&&x>0) continue; L.push([bg([x,PY,z],[x,PY+1.1,z],.05,.05,4),[222,218,206]]); }
    for(const hh of [.55,1.1]) L.push([bg([a[0],PY+hh,a[1]],[b[0],PY+hh,b[1]],.04,.04,4),[222,218,206]]); }
  for(let i=0;i<36;i++){ const t=(i+.5)/36*2*PI, r=RC+1.6; if(i%2) continue; L.push([at(GEO(.3,.04,2*r*Math.sin(PI/36)),Math.cos(t)*r,PY+.13,Math.sin(t)*r,0,-t,0),[222,218,206]]); }
  mesh(L); mesh(Q,m.sign);
  // team band: segmented strip near the glacis top
  const T=[], B=oct(PF,PCF), Tp=oct(PT,PCT); for(let i=0;i<8;i++){ const f=.82, a=[B[i][0]+(Tp[i][0]-B[i][0])*f,B[i][1]+(Tp[i][1]-B[i][1])*f], b=[B[(i+1)%8][0]+(Tp[(i+1)%8][0]-B[(i+1)%8][0])*f,B[(i+1)%8][1]+(Tp[(i+1)%8][1]-B[(i+1)%8][1])*f], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.round(len/2.3), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, tilt=Math.atan((PF-PT)/PY);
    for(let k=0;k<n;k++){ if(i===0&&k>2&&k<6) continue; const f2=(k+.5)/n; const g=at(GEO(len/n-.25,.5,.1),a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2,0,0,0); g.rotateX(0); const M=new H.THREE.Matrix4().makeRotationY(-t); T.push(new H.THREE.BoxGeometry(len/n-.25,.5,.1).rotateX(-sg*tilt).applyMatrix4(M).translate(a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2)); } }
  H.add(H.merge(T),m.team); }

registerBuilding({ id:'ru-silo', name:'Nuclear missile silo (Russia)', role:'Launches the nuclear missile · 7 × 7 tiles', dist:150, ty:17, seed:SEED,
build(H){ pad(H); shaft(H); rails(H); door(H,1); door(H,-1); missile(H); gantry(H); control(H); power(H); gate(H); fence(H,{gaps:[[4.2,8.6,'z']]}); dress(H); },
// 1: pad footing, the shaft dug and its first liner ring, rebar cage, liner segments waiting, fence posts
build1(H){ const {mesh,bb,bg,at,GEO,cy,shade,pick,PI,m,siteboard,PRIMER,CONC,YEL}=H; pad(H,{upto:.12,deck:0}); H.add(cy(PF-1.4,PF-1.4,.4,8),m.slab,0,.2,0).rotation.y=PI/8;
  shaft(H,{top:1.2,collar:0}); const L=[]; for(let i=0;i<20;i++){ const t=i/20*2*PI; L.push([bg([Math.cos(t)*(RS+.5),.4,Math.sin(t)*(RS+.5)],[Math.cos(t)*(RS+.5),6.4,Math.sin(t)*(RS+.5)],.05,.05,4),[150,82,52]]); } for(const y of [3.0,6.0]){ for(let i=0;i<40;i++){ const t0=i/40*2*PI,t1=(i+1)/40*2*PI; L.push([bg([Math.cos(t0)*(RS+.55),y,Math.sin(t0)*(RS+.55)],[Math.cos(t1)*(RS+.55),y,Math.sin(t1)*(RS+.55)],.04,.04,3),[150,82,52]]); } }
  for(let k=0;k<3;k++) L.push([at(cy(3.4,3.4,1.2,20),16+k*1.5,.6+k*1.25,-6,0,0,0),shade([90,96,100],.1)]);
  for(let k=0;k<9;k++) L.push([at(GEO(2.4,.45,1.6),-12+(k%3)*2.6,.6+(k/3|0)*.5,14),shade(pick(CONC),.12)]); for(let k=0;k<8;k++) L.push([at(GEO(9,.25,.25),10,.55+(k>>1)*.26,14+(k%4)*.32),shade(pick(PRIMER),.2)]);
  bb(L,CB.x0,CB.x1,0,.4,CB.z0,CB.z1,[150,148,142]); bb(L,GN.x0,GN.x1,0,.35,GN.z0,GN.z1,[150,148,142]); bb(L,GT.x0,GT.x1,0,.35,GT.z0,GT.z1,[150,148,142]);
  for(const x of [-FN,FN]) for(const z of [-FN,FN]) bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL);
  mesh(L); siteboard(26,4,0); },
// 2: glacis going up in lifts, shaft liner to the deck, gantry rising, frames for the buildings, scaffold
build2(H){ const {mesh,bb,at,GEO,cy,PI,m,siteboard,steelframe,scaffold,face}=H;
  pad(H,{upto:.7,deck:0,miss:(i,u,v)=>(i===1||i===2||i===5)&&v>.4&&u>.3}); shaft(H,{top:PY*.7,collar:0});
  gantry(H,{upto:.45}); steelframe(CB.x0+.3,CB.x1-.3,CB.z0+.3,CB.z1-.3,CB.h,{nx:4,nz:2,floors:2}); steelframe(GN.x0+.3,GN.x1-.3,GN.z0+.3,GN.z1-.3,GN.h,{nx:2,nz:5,floors:1}); steelframe(GT.x0+.3,GT.x1-.3,GT.z0+.3,GT.z1-.3,GT.h,{nx:2,nz:2,floors:1});
  { const C=RU(H),RF=roofs(C); C.roofframe({...RF.cb,deck:0}); C.roofframe({...RF.gn,part:.35}); C.roofframe(RF.gt); }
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
  const {x0,x1,z0,z1}=CB; H.bx(x0,x1,0,.6,z0,z1,m.slab); broken(face('x',x1),z0,z1,s=>9-Math.abs(s+26)*.5); broken(face('z',z1),x0,x1,s=>8.4-Math.abs(s+12)*.3); broken(face('x',x0+.45),z0,z1,s=>9.4); broken(face('z',z0+.45),x0,x1,s=>8.8);
  broken(face('x',GN.x1),GN.z0,GN.z1,s=>4-Math.abs(s+6)*.2); broken(face('z',GN.z1),GN.x0,GN.x1,s=>3.8); broken(face('x',GT.x1),GT.z0,GT.z1,s=>3.2); broken(face('z',GT.z1),GT.x0,GT.x1,s=>3.0);
  { const C=RU(H),RF=roofs(C); C.brokenroof({...RF.cb,y:CB.h-1.6,keep:.45,deck:0}); C.brokenroof({...RF.gn,y:GN.h-1.3,keep:.45}); C.brokenroof({...RF.gt,y:GT.h-1.2,keep:.35,deck:0}); C.sheetfall(-20,-4,-20.5,-12,12,C.GREEN,PY+.2); }
  fence(H,{burnt:1,gaps:[[4.2,8.6,'z'],[-20,-6,'x'],[10,22,'z']]});
  rubble(-21,21,-21,21,1.4,220,{ember:.06}); rubble(x0,x1,z0+.9,z1,3.2,90,{ember:.1});
  for(const [x,z] of VT){ H.bx(x-2.2,x+2.2,PY,PY+4.4-Math.abs(x)*.1,z-2.2,z+2.2,m.rub); }
  H.add(H.merge([at(GEO(.12,.5,3.0),PF-.9,2.2,-6.5,0,0,.32)]),m.team); },
// 2 destroyed: pad cut down to a low ring of rubble, the nose shroud and a bent door lying on it
destroyed2(H){ const {m,scorch,rubble,group,broken,face,at,GEO,PI}=H; scorch(-30,30,-30,30); pad(H,{upto:.5,burnt:1,deck:1,miss:(i,u,v)=>i>=0&&v>.4&&(u*7+i)%3<1}); shaft(H,{burnt:1,top:PY*.5,collar:0});
  rubble(-23,23,-23,23,4.6,420,{ember:.04}); rubble(CB.x0,CB.x1,CB.z0+.9,CB.z1,3.0,110); rubble(GN.x0,GN.x1,GN.z0,GN.z1,1.8,40); rubble(GT.x0,GT.x1,GT.z0,GT.z1,1.6,30);
  fence(H,{burnt:1,gaps:[[4.2,8.6,'z'],[-24,12,'x'],[-20,20,'z']]});
  const d=group(12,1.4-DY+1.2,-6); d.rotation.set(.2,-.4,.1); door(H,1,{par:d,x:0,burnt:1,name:0});
  const up=group(-8,3.6,9); up.rotation.set(.1,.6,-PI/2+.1); const mm=missile(H,{par:up,name:0,burnt:1,from:33.4}); mm.position.y=-33.4-MB; }
}); }
