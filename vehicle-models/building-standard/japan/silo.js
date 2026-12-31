// Japanese missile silo (jp-silo), 7 × 7 tiles: the same plan as `silo`. Kept: the raised hardened pad with the open shaft and the two half-disc blast doors
// rolled back on rails, the missile standing ready, the umbilical tower behind it, launch control bunker with its radome, diesel power hall,
// ventilation towers, floodlights, gatehouse with a watch room and a closed perimeter.
// Japanese: the pad edge is a castle base of fitted granite; the umbilical tower is a red and white steel lattice; support blocks in fair-faced concrete
// under thin silver tiled eaves with the board ミサイル (missile); the gatehouse is a timber house with a hipped gable roof beside a roofed gate; the
// perimeter is a white plaster wall with a tiled coping; the missile is white with one orange band.
// Moving parts as in the shared model: groups `east` and `west` (userData.part the same) hold the door halves, built so that at group x = 0 the door is
// closed over the shaft; here they stand at x = ±OPEN (12.6 m, open). The group `missile` stands on the shaft floor at (0, 0.4, 0) and lifts along Y.
{
let C;                                                      // the Japanese kit, set in build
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
// ---------- the plan (metres). The shaft is on the origin and the outer bounds are symmetric, so the
// game can lay the doors and the missile over the pad by their group positions. ----------
const PF=24.6, PT=23.0, PCF=7.6, PCT=7.0, PY=5.0;            // pad: foot and top half size, foot and top chamfer, deck height
const RS=8.0, RC=9.6;                                        // shaft radius, collar outer radius
const DR=10.2, DT=2.2, DY=PY+.35, OPEN=12.6;                 // door radius, thickness, underside height, travel (closed = group x 0)
const RAILZ=[-7.0,-3.2,3.2,7.0];                             // door rails
const MB=.4, MH=49.6, MR=2.25;                               // missile: base height in the shaft, length, radius
const GZ=-13.6, GH=43;                                       // umbilical tower on the far side of the shaft
const CB={x0:-21,x1:-3,z0:-31.4,z1:-21.5,h:10.6};            // launch control bunker straddling the far pad edge
const GN={x0:-31.4,x1:-25.6,z0:-18,z1:6,h:5.4};              // diesel power hall, far left
const GT={x0:25.2,x1:31.2,z0:9,z1:19.6,h:4.4};               // security gatehouse, near right
const VT=[[-15.5,14.5],[15.5,-14.5]], VH=PY+9.5;              // ventilation towers on the deck
const FL=[[-18.4,-18.4],[18.4,-18.4],[-18.4,18.4],[18.4,18.4]]; // floodlight masts
const FN=31.6;                                               // perimeter fence
const oct=(h,c)=>[[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
const inOct=(x,z,h,c)=>Math.abs(x)<=h&&Math.abs(z)<=h&&Math.abs(x)+Math.abs(z)<=2*h-c;
const DECK=[[150,150,146],[158,158,154],[142,142,138],[164,163,158]];
const WHITE=[[236,236,232],[228,229,226],[242,242,238],[232,232,228]], DOOR=[[150,156,158],[160,166,168],[142,148,150]];
// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// hardened pad: sloped faces of fitted granite, plated chamfers in the same stone, deck slabs with the shaft open in the middle
function pad(H){ const {m}=H, B=oct(PF,PCF), T=oct(PT,PCT), e=PF-PCF-.4, b=(PF-PT)/PY;
  for(let i=0;i<8;i++){ const a=B[i],p=B[(i+1)%8],c=T[(i+1)%8],d=T[i], len=Math.hypot(p[0]-a[0],p[1]-a[1]), mid=[(a[0]+p[0])/2,1,(a[1]+p[1])/2]; loft(H,bil([a[0],0,a[1]],[p[0],0,p[1]],[c[0],PY,c[1]],[d[0],PY,d[1]]),()=>mid,Math.round(len/1.7),5,{cols:C.ISHI,off:.12,var:.16}); }
  const o=(x0,x1,z0,z1,sides)=>C.ishigaki({x0,x1,z0,z1},0,PY-.05,{b,sori:1,k:1.35,sides}); o(-e,e,PT-1,PT+.12,[0,1,0,0]); o(-e,e,-PT-.12,-PT+1,[0,0,0,1]); o(PT-1,PT+.12,-e,e,[1,0,0,0]); o(-PT-.12,-PT+1,-e,e,[0,0,1,0]);
  loft(H,(u,v)=>[-PT+2*PT*u,PY,-PT+2*PT*v],()=>[0,1,0],20,20,{cols:DECK,off:.06,var:.1,stagger:0,skip:(u,v)=>{ const x=-PT+2*PT*u,z=-PT+2*PT*v; return !inOct(x,z,PT-.2,PCT)||Math.hypot(x,z)<RC-.15; }}); }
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
  } for(const s of [-1,1]) bb(L,s*(PT-1.1)-.5,s*(PT-1.1)+.5,PY,PY+1.6,-8,8,burnt?[54,50,48]:[200,60,44]); mesh(L); }
function door(H,s,{par,x=s*OPEN,burnt=0,name=1}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(x,0,0,par||H.root); if(name){ g.name=s>0?'east':'west'; g.userData.part=g.name; }
  const a0=s>0?-PI/2:PI/2, y=DY, C=burnt?H.BURNT:DOOR;
  const sh=new THREE.Shape(); sh.absarc(0,0,DR,a0,a0+PI,false); sh.lineTo(0,0); const e=new THREE.ExtrudeGeometry(sh,{depth:DT,bevelEnabled:false,curveSegments:24}); e.rotateX(-PI/2); add(e,m.black,0,y,0,g);
  // top plates between radial ribs, a raised inner tier, rim plates with a hazard band, toothed meeting edge, wheel bogies
  loft(H,(u,v)=>{ const t=a0+PI*u, r=1.0+(DR-1.5)*v; return [Math.cos(t)*r,y+DT,-Math.sin(t)*r]; },()=>[0,1,0],10,4,{cols:C,off:.1,var:.14,par:g,core:0});
  const L=[]; for(let i=0;i<20;i++){ const t=a0+(i+.5)/20*PI, w=2*DR*Math.sin(PI/40)-.08; L.push([at(GEO(.3,DT-.5,w),Math.cos(t)*(DR+.05),y+(DT-.5)/2+.1,-Math.sin(t)*(DR+.05),0,t,0),burnt?shade(pick(C),.2):shade(pick(C),.12)]); L.push([at(GEO(.32,.35,w),Math.cos(t)*(DR+.06),y+DT-.25,-Math.sin(t)*(DR+.06),0,t,0),burnt?shade(pick(C),.2):i%2?[26,24,20]:[226,168,36]]); }
  for(let i=1;i<6;i++){ const t=a0+i/6*PI; L.push([at(GEO(DR-1.6,.55,.42),Math.cos(t)*(DR/2+.3),y+DT+.35,-Math.sin(t)*(DR/2+.3),0,t,0),burnt?shade(pick(C),.2):[150,158,162]]); }
  { const sh2=new THREE.Shape(); sh2.absarc(0,0,DR*.42,a0,a0+PI,false); sh2.lineTo(0,0); const e2=new THREE.ExtrudeGeometry(sh2,{depth:.7,bevelEnabled:false,curveSegments:16}); e2.rotateX(-PI/2); add(e2,burnt?m.rub:m.dark,0,y+DT,0,g);
    loft(H,(u,v)=>{ const t=a0+PI*u, r=.4+(DR*.42-.6)*v; return [Math.cos(t)*r,y+DT+.7,-Math.sin(t)*r]; },()=>[0,1,0],5,2,{cols:burnt?C:[[96,104,108],[104,112,116]],off:.08,var:.1,par:g,core:0}); }
  for(let i=0;i<10;i++){ const z=-DR+.4+(i+.5)*(2*DR-.8)/10; L.push([at(GEO(.4,DT+.1,(2*DR-.8)/10-.06),s*.2,y+DT/2,z),burnt?shade(pick(C),.2):i%2?[26,24,20]:[226,168,36]]); }
  for(const z of [-6.5,6.5]) L.push([at(GEO(.5,.4,.7),s*(DR-2.4),y+DT+.2,z),[70,74,78]]);
  for(const z of RAILZ) for(const xo of [2.6,6.2]) L.push([at(cy(.42,.42,.5,12),s*xo,PY+.78,z,PI/2),[40,42,44]],[at(GEO(1.3,.5,.8),s*xo,y+.05,z),shade(pick(C),.05)]);
  L.push([at(GEO(1.8,1.0,2.4),s*(DR-1.6),y+DT+.5,0),burnt?[50,48,46]:[96,100,70]],[at(GEO(.2,.5,1.6),s*(DR-.66),y+DT+.6,0),burnt?[50,48,46]:[60,64,66]]);
  add(merge(L),m.any,0,0,0,g);
  if(!burnt){ const T=[]; for(let i=0;i<9;i++){ const t=a0+(i+.5)/9*PI, r=DR-1.25; T.push(at(GEO(.35,.08,2*r*Math.sin(PI/18)-.3),Math.cos(t)*r,y+DT+.15,-Math.sin(t)*r,0,t,0)); } add(merge(T),m.team,0,0,0,g); }
  return g; }
// the missile: three white stages with dark interstages, nose shroud, raceway, checker roll band, one orange band, team band
function missile(H,{par,stages=3,burnt=0,name=1,len=MH,from=0}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(0,MB,0,par||H.root); if(name){ g.name='missile'; g.userData.part='missile'; }
  const W=burnt?[[96,94,90],[82,80,78],[110,106,100]]:WHITE, D=burnt?[[44,42,40]]:[[58,62,66],[52,56,60]], L=[];
  const cylP=(r0,r1,y0,y1,nu,nv,cols)=>{ const [P,R]=rev(0,0,r0,y0,r1,y1,0,2*PI); loft(H,P,R,nu,nv,{cols,off:.06,var:.05,par:g,jit:.01,core:1,coreM:m.dark,stagger:0}); };
  const segs=[[0,1.4,'D'],[1.4,18.4,'W'],[18.4,20.0,'D'],[20.0,32.2,'W'],[32.2,33.4,'D'],[33.4,40.4,'W']].filter(sg=>sg[0]<len&&sg[1]>from);
  for(const [y0,y1,k] of segs){ if(stages<3&&y0>=20) break; const yt=Math.min(y1,len), yb=Math.max(y0,from); cylP(MR,MR,yb,yt,16,Math.max(1,Math.round((yt-yb)/2.2)),k==='W'?W:D); }
  if(stages>=3&&len>=MH){ // shoulder and nose shroud
    const prof=[[MR,40.4],[MR-.05,41.2],[1.9,43.4],[1.45,45.6],[.9,47.6],[.35,49.1],[.05,49.6]];
    for(let j=0;j<prof.length-1;j++){ const [r0,y0]=prof[j],[r1,y1]=prof[j+1]; cylP(r0,r1,y0,y1,16,1,j<2?D:W); }
    for(let i=0;i<8;i++){ const t=i/8*2*PI; L.push([at(GEO(.05,1.2,2*MR*Math.sin(PI/8)-.02),Math.cos(t+PI/8)*(MR+.08),39.6,Math.sin(t+PI/8)*(MR+.08),0,-t-PI/8,0),i%2?[24,24,24]:[236,236,232]]); } }
  // nozzle skirt and nozzles, raceway, umbilical plates, rings
  if(!from) L.push([at(cy(MR+.12,MR+.12,.3,20),0,1.4,0),[96,100,104]]); for(const y of [18.4,20.0,32.2,33.4]) if(y<len&&y>from) L.push([at(cy(MR+.08,MR+.08,.18,20),0,y,0),[120,124,128]]);
  if(!from){ for(let i=0;i<4;i++){ const t=i/4*2*PI+PI/4; L.push([at(cy(.38,.62,.9,10),Math.cos(t)*1.0,.5,Math.sin(t)*1.0),[70,66,62]]); } }
  { const r0=Math.max(from,2), r1=Math.min(len,32); if(r1>r0) L.push([at(GEO(.34,r1-r0,.5),MR+.12,(r0+r1)/2,0),burnt?[70,68,64]:[204,206,204]]); } for(const y of [8,26]) if(y<len&&y>from) L.push([at(GEO(.12,1.4,1.0),.1,y,MR+.04),[70,74,78]]);
  if(burnt) L.forEach(e=>{ if(e[1][0]>150) e[1]=shade(pick(W),.2); });
  add(merge(L),m.any,0,0,0,g);
  if(!burnt&&len>30){ add(cy(MR+.07,MR+.07,.9,20),m.team,0,28.6,0,g); mesh2(H,g,at(cy(MR+.09,MR+.09,2.2,20),0,37,0),C.ORANGE); }
  return g; }
// umbilical tower: red and white steel lattice, landings, swing arms retracted short of the missile, beacon
const mesh2=(H,g,e,q)=>H.add(H.merge([[e,q]]),H.m.any,0,0,0,g);
function gantry(H){ const {lattice,at,GEO,add,merge,m,bg,mesh}=H, L=[], top=GH-PY, n=6, W=[238,236,228], Y=[226,168,36]; H.bx(-2.3,2.3,0,PY+.1,GZ-2.3,GZ+2.3,m.slab); const g=H.group(0,PY,GZ);
  for(let k=0;k<n;k++) lattice(L,[0,top*k/n,0],[0,top*(k+1)/n,0],[1,0,0],[0,0,1],1.6,k%2?W:C.ORANGE,.19); L.push([at(GEO(4.2,.5,4.2),0,.25,0),C.ISHI[2]]);
  for(let y=8;y<=top;y+=8){ L.push([at(GEO(4.4,.2,4.4),0,y,0),[190,194,194]]); for(const s of [-1,1]) L.push([at(GEO(4.4,.08,.08),0,y+1.05,s*2.2),W],[at(GEO(.08,.08,4.4),s*2.2,y+1.05,0),W]); }
  for(const y of [22,34]){ L.push([at(GEO(1.4,.9,7.2),0,y,4.4),C.ORANGE],[at(GEO(1.6,.12,7.4),0,y+.5,4.4),W],[at(GEO(1.5,1.4,.6),0,y,8.0),[96,100,104]]); for(let k=0;k<6;k++) L.push([bg([0,y-.45,1.0+k*1.2],[0,y+.45,1.6+k*1.2],.06,.06,4),W]); }
  L.push([at(GEO(3.4,2.4,3.4),0,top+1.2,0),W],[at(GEO(3.0,.8,.2),0,top+1.5,1.7),[54,92,104]],[at(GEO(.2,.8,3.0),1.7,top+1.5,0),[54,92,104]]); add(merge(L),m.any,0,0,0,g); add(GEO(3.6,.7,3.6),m.team,0,top+2.75,0,g); for(let k=0;k<3;k++) mesh2(H,g,at(H.cy(.16-.03*k,.18-.03*k,1.1,6),0,top+3.6+k*1.1,0),k%2?W:C.ORANGE); add(new H.THREE.SphereGeometry(.35,8,6),m.lamp,0,top+6.6,0,g); }
// launch control bunker: hardened block, satcom radome, antennas, blast door
function control(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,shade,pick,unit,hazard,glaze,CONC,BURNT,THREE}=H, {x0,x1,z0,z1,h}=CB, X=face('x',x1), Z=face('z',z1), cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.5,cols,mt:m.any};
  bx(x0,x1,0,h,z0,z1,m.slab); X.bx(-29.6,-23.2,6.6,8.6,0,.1,m.black); skin(X,z0+.05,z1-.05,.05,h-.05,{...PB,holes:[[-28,-24,0,3.8],[-29.6,-23.2,6.6,8.6]]}); skin(Z,x0+.05,x1-.05,PY,h-.05,{...PB,holes:[[-18,-6,6.6,8.6]]});
  if(stage<3) return; backs(H,x0,x1,z0,z1,0,h,PB); C.tileroof({x0:x0+.4,x1:x1-.2,z0:z0+.7,z1:z1-.2,y:h,h:1.1,run:1.1,over:.95,kind:'skirt',tw:.95,th:.8}); if(burnt) return;
  C.hsign(X,-26.4,7.6,'ミサイル',{size:1.95,style:'white'}); glaze(Z,-18,-6,6.6,8.6,8,1,{warm:.3});
  X.bx(-28.3,-23.7,0,4.2,0,.2,m.steel); X.bx(-28,-24,.05,3.8,.1,.34,m.dark); hazard(X,-28.8,-28.3,0,4.2,0,.4,1); hazard(X,-23.7,-23.2,0,4.2,0,.4,1);
  const L=[],Q=[]; X.bb(L,-28.6,-23.4,4.5,4.8,0,1.4,[58,64,70]); X.bb(Q,-27,-25,4.4,4.5,.2,1.2,[255,226,160]); X.bb(L,-26.1,-25.9,1.2,2.4,.34,.44,[60,62,64]);
  X.bb(L,-31,-30.78,.2,h,.2,.42,[214,220,222]); Z.bb(L,-4.0,-3.78,PY,h,.2,.42,[214,220,222]); mesh(L); mesh(Q,m.sign);
  // satcom radome on a drum, HF whips, roof plant
  const R=[]; R.push([H.at(H.cy(2.3,2.5,1.4,20),-15.5,h+.82,-27),[150,152,150]]); mesh(R); H.add(new THREE.SphereGeometry(2.6,20,10,0,2*Math.PI,0,Math.PI*.58),m.white,-15.5,h+1.5,-27);
  C.acroof(-8,h+.2,-26.4,4,{k:1.6}); C.watertank(-11.6,h+.2,-27.6,{w:2.8,d:2.4});
  const A=[]; for(const [x,z,hh] of [[-19.4,-23.0,9],[-5,-23.4,7],[-19.4,-30.2,6]]) A.push([H.bg([x,h,z],[x,h+hh/2,z],.12,.1,6),C.ORANGE],[H.bg([x,h+hh/2,z],[x,h+hh,z],.1,.05,6),[238,236,228]],[H.at(H.cy(.25,.3,.4,8),x,h+.2,z),[96,100,104]]); mesh(A); }
// diesel power hall with radiators and exhaust stacks
function power(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,shutter,hazard,stack,CONC:CLAD,BURNT}=H, {x0,x1,z0,z1,h}=GN, X=face('x',x1), Z=face('z',z1);
  bx(x0,x1,0,h,z0,z1,m.slab); skin(X,z0+.05,z1-.05,.05,h-.05,{tw:1.8,th:.95,mt:m.any,cols:burnt?BURNT:CLAD,holes:[[-9,-4.6,0,3.6]]}); skin(Z,x0+.05,x1-.05,.05,h-.05,{tw:1.8,th:.95,mt:m.any,cols:burnt?BURNT:CLAD});
  if(stage<3) return; backs(H,x0,x1,z0,z1,0,h,{tw:1.8,th:.95,mt:m.any,cols:burnt?BURNT:CLAD}); C.tileroof({x0:x0+.6,x1:x1-.1,z0:z0+.2,z1:z1-.2,y:h,h:.85,run:.85,over:.8,kind:'skirt',tw:.85,th:.7}); if(burnt) return;
  shutter(X,-9,-4.6,.1,3.6,[142,48,40]); hazard(X,-9.5,-9,0,3.7,0,.45,1); hazard(X,-4.6,-4.1,0,3.7,0,.45,1);
  const L=[]; for(const z of [-15,-12,0,3]) { X.bb(L,z-1.1,z+1.1,1.0,3.4,.05,.2,[90,96,100]); for(let k=0;k<6;k++) X.bb(L,z-1.0,z+1.0,1.1+k*.38,1.25+k*.38,.15,.35,[150,156,160]); } mesh(L);
  for(const z of [-14,-8,-2]) C.rwstack(-28.5,z,h+8,.7,{y0:h,bands:3,bh:2,team:0}); C.watertank(-28.5,h+.1,3,{w:2.6,d:2.4}); }
// gatehouse: timber guard house under a hipped gable tile roof with a small white watch room on it, and a roofed gate in the wall
function gate(H){ const {face,bx,m}=H, {x0,x1,z0,z1,h}=GT, o={x0,x1:x1-.5,z0,z1}, all=q=>[[face('x',q.x1),q.z0,q.z1],[face('z',q.z1),q.x0,q.x1],[C.flip(face('x',q.x0)),q.z0,q.z1],[C.flip(face('z',q.z0)),q.x0,q.x1]]; bx(o.x0,o.x1,0,h,z0,z1,m.black);
  all(o).forEach(([F,a,b],i)=>{ const hs=i===0?[C.koshi(F,a+.8,a+4.6,1.4,3.3,{warm:.7}),C.koshi(F,b-4.6,b-.8,1.4,3.3,{warm:.7})]:i===1?[C.shoji(F,a+.7,a+2.3,.1,3,{n:2}),C.koshi(F,b-2.4,b-.5,1.4,3.3,{warm:.7})]:[]; C.wall(F,a,b,.02,h,'timber',{nx:Math.round((b-a)/2.6),foot:.9,rails:[],holes:hs}); });
  C.tileroof({...o,y:h,h:2.9,over:.95,kind:'irimoya',ax:'z',gable:'lattice',eave:'wood',tw:.82,th:.7}); const c={x0:26.6,x1:29.8,z0:12.7,z1:15.9}, y1=h+6.4; bx(c.x0,c.x1,h,y1,c.z0,c.z1,m.black); all(c).forEach(([F,a,b])=>{ const w=C.koshi(F,a+.35,b-.35,y1-2.3,y1-.8,{warm:.7,step:.4}); C.wall(F,a,b,h+.6,y1,'plaster',{holes:[w]}); }); C.tileroof({...c,y:y1,h:1.7,over:.8,kind:'hip',tw:.66,th:.58,band:0}); }
// perimeter: white plaster wall on a stone foot with a tiled coping, a roofed timber gate and barrier in the near right side
function fence(H){ const {mesh,bb}=H, W=FN-.55, h=2.5; C.dobei(-W,W,W,W,h,{lines:3}); C.dobei(-W,-W,W,-W,h,{lines:3}); C.dobei(-W,-W,-W,W,h,{lines:3}); C.dobei(W,-W,W,3.6,h,{lines:3}); C.dobei(W,8.6,W,W,h,{lines:3}); C.mon(H.face('x',W-1.7),6.1,4.2,3.7,{d:1.5,doors:0,band:0});
  const B=[]; bb(B,W-.5,W,0,1.1,3.9,4.4,[60,62,64]); for(let k=0;k<6;k++) bb(B,W-.3,W-.15,.95,1.08,4.4+k*.6,5+k*.6,k%2?C.ORANGE:[236,236,232]); mesh(B); }
// pad dressing: ventilation towers, floodlight masts, access stair on the sunny face, team band round the glacis top
function dress(H){ const {face,skin,flat,trim,bx,m,mesh,bb,bg,at,GEO,cy,shade,pick,PI,CONC}=H, L=[],Q=[];
  for(const [x,z] of VT){ bx(x-2.2,x+2.2,PY,VH-1.2,z-2.2,z+2.2,m.slab); for(const F of [face('x',x+2.2),face('z',z+2.2)]) skin(F,(F.ax==='x'?z:x)-2.15,(F.ax==='x'?z:x)+2.15,PY+.05,VH-1.25,{tw:2.2,th:1.5,cols:CONC,mt:m.any});
     C.tileroof({x0:x-2.4,x1:x+2.4,z0:z-2.4,z1:z+2.4,y:VH-1,h:2.3,over:.9,kind:'hip',tw:.78,th:.68,band:0});
    trim(face('x',x+2.2),z-2.2,z+2.2,VH-2.0,.4); trim(face('z',z+2.2),x-2.2,x+2.2,VH-2.0,.4);
    for(const F of [face('x',x+2.2),face('z',z+2.2)]){ const c=F.ax==='x'?z:x; F.bb(L,c-1.5,c+1.5,PY+3.2,PY+6.6,.05,.25,[80,86,90]); for(let k=0;k<9;k++) F.bb(L,c-1.4,c+1.4,PY+3.35+k*.36,PY+3.5+k*.36,.2,.5,[150,156,160]); } }
  for(const [x,z] of FL){ for(let k=0;k<5;k++) L.push([bg([x,PY+k*3.2,z],[x,PY+(k+1)*3.2,z],.24-.02*k,.22-.02*k,8),k%2?C.ORANGE:[238,236,228]]); L.push([at(GEO(.3,.3,.3),x,PY+16,z),DOOR[0]],[at(GEO(3.0,.3,.3),x,PY+16,z,0,Math.atan2(z,-x)+PI/2,0),[96,100,104]]); for(const o of [-1,1]){ const t=Math.atan2(z,-x)+PI/2, ox=Math.cos(t)*o*1.0, oz=-Math.sin(t)*o*1.0; L.push([at(GEO(.7,.6,.4),x+ox,PY+15.6,z+oz),[60,64,70]]); Q.push([at(GEO(.5,.42,.12),x+ox-Math.sign(x)*.22,PY+15.5,z+oz-Math.sign(z)*.22),[255,226,160]]); } }
  // access stair down the sunny glacis, with rails
  { const z0=-17.8, z1=-15.6, n=12; for(let k=0;k<n;k++){ const f=(k+.5)/n, x=PT+(PF-PT)*(1-f), y=PY*f; bb(L,x-.05,x+(PF-PT)/n+.55,0,y,z0,z1,shade(C.ISHI[2],.08)); }
    for(const z of [z0,z1]) L.push([bg([PF+.5,1.0,z],[PT,PY+1.0,z],.05,.05,4),[226,168,36]],[bg([PF+.5,0,z],[PF+.5,1.0,z],.05,.05,4),[226,168,36]]); }
  // safety rail round the deck edge, hazard edge at the collar, deck markings
  const O=oct(PT-.5,PCT); for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.round(len/2.2)); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; if(Math.abs(z+16.7)<1.3&&x>0) continue; L.push([bg([x,PY,z],[x,PY+1.1,z],.05,.05,4),[226,168,36]]); }
    for(const hh of [.55,1.1]) L.push([bg([a[0],PY+hh,a[1]],[b[0],PY+hh,b[1]],.04,.04,4),[226,168,36]]); }
  for(let i=0;i<36;i++){ const t=(i+.5)/36*2*PI, r=RC+1.6; if(i%2) continue; L.push([at(GEO(.3,.04,2*r*Math.sin(PI/36)),Math.cos(t)*r,PY+.13,Math.sin(t)*r,0,-t,0),[226,168,36]]); }
  mesh(L); mesh(Q,m.sign);
  // team band: segmented strip near the glacis top
  const T=[], B=oct(PF,PCF), Tp=oct(PT,PCT); for(let i=0;i<8;i++){ const f=.82, a=[B[i][0]+(Tp[i][0]-B[i][0])*f,B[i][1]+(Tp[i][1]-B[i][1])*f], b=[B[(i+1)%8][0]+(Tp[(i+1)%8][0]-B[(i+1)%8][0])*f,B[(i+1)%8][1]+(Tp[(i+1)%8][1]-B[(i+1)%8][1])*f], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.round(len/2.3), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, tilt=Math.atan((PF-PT)/PY);
    for(let k=0;k<n;k++){ if(i===0&&k>2&&k<6) continue; const f2=(k+.5)/n; const g=at(GEO(len/n-.25,.5,.1),a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2,0,0,0); g.rotateX(0); const M=new H.THREE.Matrix4().makeRotationY(-t); T.push(new H.THREE.BoxGeometry(len/n-.25,.5,.1).rotateX(-sg*tilt).applyMatrix4(M).translate(a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2)); } }
  H.add(H.merge(T),m.team); }

registerBuilding({ id:'jp-silo', name:'Japanese Missile Silo', role:'Launches the nuclear missile · 7 × 7 tiles', dist:150, ty:17, seed:SEED,
build(H0){ C=JP(H0); const H={...H0,CONC:C.CONCJ}; pad(H); shaft(H); rails(H); door(H,1); door(H,-1); missile(H); gantry(H); control(H); power(H); gate(H); fence(H); dress(H); }});
}
