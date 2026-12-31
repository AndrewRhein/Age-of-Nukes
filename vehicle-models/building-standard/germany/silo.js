// German missile silo (de-silo), 7 × 7 tiles: the same plan as `silo`, to the centimetre where parts move. Kept: the raised hardened pad, the open shaft
// with its yellow and black collar, the umbilical tower, the launch house, the power hall with three stacks, ventilation towers, masts, gatehouse, fence.
// Moving parts as in `silo`: the groups `east` and `west` (door halves, closed at x = 0, open at ±OPEN, sliding along X) and `missile`
// (stands at (0, 0.4, 0), 50 m to the tip, lifts along Y).
// German: pale concrete pad with a yellow and black striped edge and a clinker foot; launch house of brick set in a black steel grid with glass ribbons
// and the yellow board RAKETEN; power hall of the same kind with round clinker stacks; round brick ventilation towers under low copper cones; the
// gatehouse in white with a half-timbered watch cab under a pointed red roof.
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
// ---------- every number (metres): the same as `silo`. The shaft is on the origin and the outer bounds are symmetric, so the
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
const PADC=[[196,195,190],[187,186,181],[205,204,199],[180,178,172]], DECK=[[150,150,146],[158,158,154],[142,142,138],[164,163,158]];
const WHITE=[[238,235,226],[230,227,218],[244,242,234],[234,231,222]], DOOR=[[84,92,96],[94,102,106],[76,84,88]], GRN=[[62,98,74],[56,90,68],[70,106,80]];

function pad(H){ const {m}=H, y1=PY, B=oct(PF,PCF), T=oct(PT,PCT), cols=PADC;
  for(let i=0;i<8;i++){ const a=B[i],b=B[(i+1)%8],c=T[(i+1)%8],d=T[i], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,1,(a[1]+b[1])/2];
    loft(H,bil([a[0],0,a[1]],[b[0],0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]),()=>mid,Math.max(1,Math.round(len/2.3)),Math.max(1,Math.round(y1/1.6)),{cols,off:.14,var:.16}); }
  const DH=PT;
  loft(H,(u,v)=>[-DH+2*DH*u,y1,-DH+2*DH*v],()=>[0,1,0],20,20,{cols:DECK,off:.06,var:.1,stagger:0,skip:(u,v)=>{ const x=-DH+2*DH*u,z=-DH+2*DH*v; return !inOct(x,z,DH-.2,PCT)||Math.hypot(x,z)<RC-.15; }}); }
function shaft(H){ const top=PY, {m,mesh,at,GEO,cy,PI,shade,pick}=H; const [P,R]=rev(0,0,RS,0,RS,top,0,2*PI);
  loft(H,P,(u,v)=>{ const r=R(u,v); return [-r[0],0,-r[2]]; },24,Math.max(1,Math.round(top/1.5)),{cols:[[78,82,86],[70,74,78],[86,90,94]],off:.1,var:.1});
  H.add(cy(RS,RS,.3,32),m.dark,0,.15,0);
  if(top>=PY){ for(const y of [1.6,3.4]){ const L=[]; for(let i=0;i<16;i++){ const t=(i+.5)/16*2*PI; L.push(at(GEO(.2,.18,1.2),Math.cos(t)*(RS-.25),y,Math.sin(t)*(RS-.25),0,-t,0)); } H.add(H.merge(L),m.lamp); } }
  const L=[]; const [Pc,Rc]=rev(0,0,RC,top,RS,top,0,2*PI);
  for(let i=0;i<48;i++){ const t0=i/48*2*PI,t1=(i+1)/48*2*PI-.01,tm=(t0+t1)/2; L.push([at(GEO(RC-RS,.36,2*RC*Math.sin(PI/48)-.04),Math.cos(tm)*(RS+RC)/2,top+.18,Math.sin(tm)*(RS+RC)/2,0,-tm,0),i%2?[26,24,20]:[226,168,36]]); }
  for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI; L.push([at(GEO(.45,.5,2*RS*Math.sin(PI/40)+.02),Math.cos(t)*(RS+.2),top+.25,Math.sin(t)*(RS+.2),0,-t,0),[96,100,104]]); } for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([at(GEO(.22,.2,.22),Math.cos(t)*(RS+.4),top+.62,Math.sin(t)*(RS+.4)),[60,62,64]]); }
  mesh(L); }
function rails(H){ const {mesh,bb}=H, L=[]; for(const z of RAILZ){ for(const s of [-1,1]){ const a=s>0?RC-.6:-PT+.4, b=s>0?PT-.4:-RC+.6; bb(L,Math.min(a,b),Math.max(a,b),PY,PY+.22,z-.55,z+.55,[96,100,104]); bb(L,Math.min(a,b),Math.max(a,b),PY+.22,PY+.36,z-.12,z+.12,[170,176,180]); }
  } for(const s of [-1,1]) bb(L,s*(PT-1.1)-.5,s*(PT-1.1)+.5,PY,PY+1.6,-8,8,[200,60,44]); mesh(L); }
function door(H,s,{par,x=s*OPEN}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(x,0,0,par||H.root); { g.name=s>0?'east':'west'; g.userData.part=g.name; }
  const a0=s>0?-PI/2:PI/2, y=DY, C=DOOR;
  const sh=new THREE.Shape(); sh.absarc(0,0,DR,a0,a0+PI,false); sh.lineTo(0,0); const e=new THREE.ExtrudeGeometry(sh,{depth:DT,bevelEnabled:false,curveSegments:24}); e.rotateX(-PI/2); add(e,m.black,0,y,0,g);
  // top plates between radial ribs, a raised inner tier, rim plates with a hazard band, toothed meeting edge, wheel bogies
  loft(H,(u,v)=>{ const t=a0+PI*u, r=1.0+(DR-1.5)*v; return [Math.cos(t)*r,y+DT,-Math.sin(t)*r]; },()=>[0,1,0],10,4,{cols:C,off:.1,var:.14,par:g,core:0});
  const L=[]; for(let i=0;i<20;i++){ const t=a0+(i+.5)/20*PI, w=2*DR*Math.sin(PI/40)-.08; L.push([at(GEO(.3,DT-.5,w),Math.cos(t)*(DR+.05),y+(DT-.5)/2+.1,-Math.sin(t)*(DR+.05),0,t,0),shade(pick(C),.12)]); L.push([at(GEO(.32,.35,w),Math.cos(t)*(DR+.06),y+DT-.25,-Math.sin(t)*(DR+.06),0,t,0),i%2?[26,24,20]:[226,168,36]]); }
  for(let i=1;i<6;i++){ const t=a0+i/6*PI; L.push([at(GEO(DR-1.6,.55,.42),Math.cos(t)*(DR/2+.3),y+DT+.35,-Math.sin(t)*(DR/2+.3),0,t,0),[150,158,162]]); }
  { const sh2=new THREE.Shape(); sh2.absarc(0,0,DR*.42,a0,a0+PI,false); sh2.lineTo(0,0); const e2=new THREE.ExtrudeGeometry(sh2,{depth:.7,bevelEnabled:false,curveSegments:16}); e2.rotateX(-PI/2); add(e2,m.dark,0,y+DT,0,g);
    loft(H,(u,v)=>{ const t=a0+PI*u, r=.4+(DR*.42-.6)*v; return [Math.cos(t)*r,y+DT+.7,-Math.sin(t)*r]; },()=>[0,1,0],5,2,{cols:[[96,104,108],[104,112,116]],off:.08,var:.1,par:g,core:0}); }
  for(let i=0;i<10;i++){ const z=-DR+.4+(i+.5)*(2*DR-.8)/10; L.push([at(GEO(.4,DT+.1,(2*DR-.8)/10-.06),s*.2,y+DT/2,z),i%2?[26,24,20]:[226,168,36]]); }
  for(const z of [-6.5,6.5]) L.push([at(GEO(.5,.4,.7),s*(DR-2.4),y+DT+.2,z),[70,74,78]]);
  for(const z of RAILZ) for(const xo of [2.6,6.2]) L.push([at(cy(.42,.42,.5,12),s*xo,PY+.78,z,PI/2),[40,42,44]],[at(GEO(1.3,.5,.8),s*xo,y+.05,z),shade(pick(C),.05)]);
  L.push([at(GEO(1.8,1.0,2.4),s*(DR-1.6),y+DT+.5,0),[96,100,70]],[at(GEO(.2,.5,1.6),s*(DR-.66),y+DT+.6,0),[60,64,66]]);
  add(merge(L),m.any,0,0,0,g);
  { const T=[]; for(let i=0;i<9;i++){ const t=a0+(i+.5)/9*PI, r=DR-1.25; T.push(at(GEO(.35,.08,2*r*Math.sin(PI/18)-.3),Math.cos(t)*r,y+DT+.15,-Math.sin(t)*r,0,t,0)); } add(merge(T),m.team,0,0,0,g); }
  return g; }
function missile(H,{par}={}){ const len=MH, from=0, {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(0,MB,0,par||H.root); { g.name='missile'; g.userData.part='missile'; }
  const W=WHITE, D=GRN, L=[];
  const cylP=(r0,r1,y0,y1,nu,nv,cols)=>{ const [P,R]=rev(0,0,r0,y0,r1,y1,0,2*PI); loft(H,P,R,nu,nv,{cols,off:.06,var:.05,par:g,jit:.01,core:1,coreM:m.dark,stagger:0}); };
  const segs=[[0,1.4,'D'],[1.4,18.4,'W'],[18.4,20.0,'D'],[20.0,32.2,'W'],[32.2,33.4,'D'],[33.4,40.4,'W']].filter(sg=>sg[0]<len&&sg[1]>from);
  for(const [y0,y1,k] of segs){ const yt=Math.min(y1,len), yb=Math.max(y0,from); cylP(MR,MR,yb,yt,16,Math.max(1,Math.round((yt-yb)/2.2)),k==='W'?W:D); }
  { // shoulder and nose shroud
    const prof=[[MR,40.4],[MR-.05,41.2],[1.9,43.4],[1.45,45.6],[.9,47.6],[.35,49.1],[.05,49.6]];
    for(let j=0;j<prof.length-1;j++){ const [r0,y0]=prof[j],[r1,y1]=prof[j+1]; cylP(r0,r1,y0,y1,16,1,j<2?D:W); }
    for(let i=0;i<8;i++){ const t=i/8*2*PI; L.push([at(GEO(.05,1.2,2*MR*Math.sin(PI/8)-.02),Math.cos(t+PI/8)*(MR+.08),39.6,Math.sin(t+PI/8)*(MR+.08),0,-t-PI/8,0),GRN[i%3]]); } }
  // nozzle skirt and nozzles, raceway, umbilical plates, rings
  L.push([at(cy(MR+.12,MR+.12,.3,20),0,1.4,0),[96,100,104]]); for(const y of [18.4,20.0,32.2,33.4]) if(y<len&&y>from) L.push([at(cy(MR+.08,MR+.08,.18,20),0,y,0),[120,124,128]]);
  { for(let i=0;i<4;i++){ const t=i/4*2*PI+PI/4; L.push([at(cy(.38,.62,.9,10),Math.cos(t)*1.0,.5,Math.sin(t)*1.0),[70,66,62]]); } }
  { const r0=Math.max(from,2), r1=Math.min(len,32); if(r1>r0) L.push([at(GEO(.34,r1-r0,.5),MR+.12,(r0+r1)/2,0),[204,206,204]]); } for(const y of [8,26]) if(y<len&&y>from) L.push([at(GEO(.12,1.4,1.0),.1,y,MR+.04),[70,74,78]]);
  
  add(merge(L),m.any,0,0,0,g);
  if(len>30){ add(cy(MR+.07,MR+.07,.9,20),m.team,0,28.6,0,g); add(cy(MR+.07,MR+.07,.35,20),m.team,0,11.0,0,g); }
  return g; }
function gantry(H){ const {lattice,mesh,bb,at,GEO,cy,group,add,merge,m,PI,bg}=H; H.bx(-2.3,2.3,0,PY+.1,GZ-2.3,GZ+2.3,m.slab); const g=group(0,PY,GZ); const L=[], top=(GH-PY), Y=[226,168,36], G=[206,210,212];
  lattice(L,[0,0,0],[0,top,0],[1,0,0],[0,0,1],1.5,G,.14);
  L.push([at(GEO(4.2,.5,4.2),0,.25,0),[150,148,142]]);
  for(let y=8;y<=top;y+=8){ L.push([at(GEO(4.4,.2,4.4),0,y,0),[120,126,130]]); for(const s of [-1,1]){ L.push([at(GEO(4.4,.06,.06),0,y+1.05,s*2.2),Y],[at(GEO(.06,.06,4.4),s*2.2,y+1.05,0),Y]); } }
  { for(const y of [22,34]){ L.push([at(GEO(1.4,.9,7.2),0,y,4.4),G],[at(GEO(1.6,.12,7.4),0,y+.5,4.4),Y],[at(GEO(1.5,1.4,.6),0,y,8.0),[96,100,104]]); for(let k=0;k<6;k++) L.push([bg([0,y-.45,1.0+k*1.2],[0,y+.45,1.6+k*1.2],.06,.06,4),G]); }
    L.push([at(GEO(3.4,2.6,3.4),0,top+1.3,0),[176,182,186]],[at(GEO(3.0,.8,3.0),0,top+1.7,1.75),[54,92,104]]); }
  add(merge(L),m.any,0,0,0,g);
  { add(GEO(3.5,.7,3.5),m.team,0,top+2.9,0,g); add(new H.THREE.SphereGeometry(.35,8,6),m.lamp,0,top+3.5,0,g); }
  return g; }
function fence(H,{gaps=[]}={}){ const {mesh,bb,bg}=H, L=[], G=[150,156,160], hgt=2.5;
  const run=(a,b,fixed,ax)=>{ const n=Math.max(1,Math.round(Math.abs(b-a)/3)); for(let k=0;k<=n;k++){ const t=a+(b-a)*k/n; if(gaps.some(([g0,g1,gax])=>gax===ax&&t>g0&&t<g1)) continue; ax==='x'?bb(L,t-.06,t+.06,0,hgt+.3,fixed-.06,fixed+.06,G):bb(L,fixed-.06,fixed+.06,0,hgt+.3,t-.06,t+.06,G); }
    for(const y of [.1,1.25,hgt]) ax==='x'?bb(L,Math.min(a,b),Math.max(a,b),y,y+.06,fixed-.03,fixed+.03,G):bb(L,fixed-.03,fixed+.03,y,y+.06,Math.min(a,b),Math.max(a,b),G);
    for(let k=0;k<n;k++){ const t0=a+(b-a)*k/n,t1=a+(b-a)*(k+1)/n; ax==='x'?L.push([bg([t0,.15,fixed],[t1,hgt,fixed],.02,.02,3),G],[bg([t0,hgt,fixed],[t1,.15,fixed],.02,.02,3),G]):L.push([bg([fixed,.15,t0],[fixed,hgt,t1],.02,.02,3),G],[bg([fixed,hgt,t0],[fixed,.15,t1],.02,.02,3),G]); } };
  for(const s of [-1,1]){ run(-FN,FN,s*FN,'x'); }
  run(-FN,FN,-FN,'z'); run(-FN,4.2,FN,'z'); run(8.6,FN,FN,'z');
  mesh(L); { const B=[]; bb(B,FN-.4,FN+.1,0,1.1,4.6,5.2,[60,62,64]); for(let k=0;k<6;k++) bb(B,FN-.2,FN-.05,.95,1.08,5.2+k*.55,5.75+k*.55,k%2?[214,40,30]:[236,236,232]); mesh(B); } }
function dress(H){ const {face,skin,flat,trim,bx,m,mesh,bb,bg,at,GEO,cy,shade,pick,PI,CONC}=H, L=[],Q=[];
  for(const [x,z] of FL){ L.push([bg([x,PY,z],[x,PY+16,z],.22,.16,8),[206,210,212]],[at(GEO(3.0,.3,.3),x,PY+16,z,0,Math.atan2(z,-x)+PI/2,0),[96,100,104]]); for(const o of [-1,1]){ const t=Math.atan2(z,-x)+PI/2, ox=Math.cos(t)*o*1.0, oz=-Math.sin(t)*o*1.0; L.push([at(GEO(.7,.6,.4),x+ox,PY+15.6,z+oz),[60,64,70]]); Q.push([at(GEO(.5,.42,.12),x+ox-Math.sign(x)*.22,PY+15.5,z+oz-Math.sign(z)*.22),[255,226,160]]); } }
  // access stair down the sunny glacis, with rails
  { const z0=-17.8, z1=-15.6, n=12; for(let k=0;k<n;k++){ const f=(k+.5)/n, x=PT+(PF-PT)*(1-f), y=PY*f; bb(L,x-.05,x+(PF-PT)/n+.55,0,y,z0,z1,shade([176,172,164],.08)); }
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
// launch house: brick in a steel grid, glass ribbons, the board, radome and solar rows on the roof
function control(H){ const C=DE(H), {flip}=C, {face,flat,trim,bx,m,mesh,hazard,THREE}=H, {x0,x1,z0,z1,h}=CB, X=face('x',x1), Z=face('z',z1), L=[], Q=[], c=(z0+z1)/2; bx(x0,x1,0,h,z0,z1,m.slab);
  C.stahlfach(X,z0,z1,.3,7.0,{nx:4,ny:3,cell:(i,j)=>j===2?'g':'b',warm:.3,holes:[[-28.6,-23.6,0,4.5]]}); C.wall(X,z0,z1,7.0,h,'ziegel',{cols:C.ZECHE}); C.hsign(X,c,8.75,'RAKETEN',{size:1.42,pad:.35}); C.stahlfach(Z,x0,x1,PY,h,{nx:7,ny:3,cell:(i,j)=>j===1?'g':'b',warm:.3}); C.stahlfach(flip(face('x',x0)),z0,z1,.3,h,{nx:4,ny:4,cell:(i,j)=>j===2?'g':'b'}); C.stahlfach(flip(face('z',z0)),x0,x1,.3,h,{nx:7,ny:4,cell:(i,j)=>j===2?'g':'b'});
  const y=flat(x0,x1,z0,z1,h,{p:.8,o:.3}); trim(Z,x0,x1+.3,h+.3,.42); trim(X,z0,z1+.3,h+.3,.42); X.bx(-28,-24.2,.05,4,.1,.4,m.dark); hazard(X,-28.6,-28.0,0,4.3,0,.5,1); hazard(X,-24.2,-23.6,0,4.3,0,.5,1); X.bb(L,-28.8,-23.4,4.3,4.6,0,1.4,C.STAHL); X.bb(Q,-27.2,-25,4.2,4.3,.2,1.2,[255,226,160]);
  L.push([H.at(H.cy(2.3,2.5,1.2,20),-16.5,y+.6,-27.4),C.QUADER[2]]); H.dome(-16.5,y+1.7,-27.4,2.4,{q:[[238,235,226],[230,227,218],[244,242,234]],n:16,rows:5}); C.pvreihen(-12.6,-4,z0+1,z1-1,y,{step:2.4,d:1.7,w:1.3}); for(const [x,z,k] of [[-19.8,-22.8,8],[-19.8,-30.2,6]]) L.push([H.bg([x,h,z],[x,h+k,z],.09,.04,5),C.STAHL]); mesh(L); mesh(Q,m.sign); }
// power hall: same brick and steel, louvres, three round clinker stacks
function power(H){ const C=DE(H), {flip}=C, {face,flat,trim,bx,m,mesh,shutter,hazard}=H, {x0,x1,z0,z1,h}=GN, X=face('x',x1), L=[]; bx(x0,x1,0,h,z0,z1,m.slab); [[X,z0,z1,8],[face('z',z1),x0,x1,2],[flip(face('x',x0)),z0,z1,8],[flip(face('z',z0)),x0,x1,2]].forEach(([F,a,b,n],i)=>C.stahlfach(F,a,b,.2,h,{nx:n,ny:2,cell:(k,j)=>j&&k%2?'g':'b',holes:i?[]:[[-9.6,-4.0,0,3.8]]}));
  const y=flat(x0,x1,z0,z1,h,{p:.6,o:.25}); trim(X,z0,z1+.25,h+.25,.4); trim(face('z',z1),x0,x1+.25,h+.25,.4); shutter(X,-9,-4.6,.1,3.6,C.MOOS); hazard(X,-9.6,-9,0,3.7,0,.45,1); hazard(X,-4.6,-4.0,0,3.7,0,.45,1); for(const z of [-14.5,-9,-3.5]) C.schlot(-28.5,z,h+8.2,.95,{y0:y-.2}); C.pvreihen(x0+.8,x1-.8,0,z1-.8,y,{step:2.4,d:1.6,w:1.2}); mesh(L.length?L:[[H.GEO(.1,.1,.1).translate(-28.5,y,-1),C.STAHL]]); }
// gatehouse: white render, half-timbered watch cab on oak posts under a pointed red roof
function gate(H){ const C=DE(H), {flip}=C, {face,flat,trim,bx,m,mesh,bb,glaze}=H, {x0,x1,z0,z1,h}=GT, X=face('x',x1), Z=face('z',z1), L=[], cx=28.2, cz=14.3, w=2.0, Y=h+4.4, T=h+7.4; bx(x0,x1,0,h,z0,z1,m.slab); const g=C.bandfenster(X,10.2,18.4,1.6,3.4,{warm:.4}), gz=C.bandfenster(Z,27.4,30.2,1.6,3.4,{warm:.4});
  C.wall(X,z0,z1,.02,h,'weiss',{holes:[g]}); C.wall(Z,x0,x1,.02,h,'weiss',{holes:[gz,[25.7,26.9,0,2.6]]}); C.doors(Z,26.3,1.0,2.4,{n:1,q:C.TANNE}); C.wall(flip(face('x',x0)),z0,z1,.02,h,'weiss',{}); C.wall(flip(face('z',z0)),x0,x1,.02,h,'weiss',{}); flat(x0,x1,z0,z1,h,{p:.55,o:.2}); trim(X,z0,z1+.2,h+.2,.36); trim(Z,x0,x1+.2,h+.2,.36);
  bx(cx-w+.3,cx+w-.3,h,Y,cz-w+.3,cz+w-.3,m.slab); bx(cx-w,cx+w,Y,T,cz-w,cz+w,m.black); [[face('x',cx+w),cz,cx+w-.3],[face('z',cz+w),cx,cz+w-.3],[flip(face('x',cx-w)),cz,cx-w+.3],[flip(face('z',cz-w)),cx,cz-w+.3]].forEach(([F,c,p],i)=>{ const F0=i%2?(i>1?flip(face('z',p)):face('z',p)):(i>1?flip(face('x',p)):face('x',p)); C.wall(F0,c-w+.3,c+w-.3,h,Y,'weiss',{}); C.fachwerk(F,c-w,c+w,Y+.1,Y+1.2,{step:1.3,w:.2,pat:['x']}); glaze(F,c-w+.1,c+w-.1,Y+1.3,T-.1,4,1,{warm:.4,fr:0}); [-w+.1,0,w-.1].forEach(o=>F.bb(L,c+o-.11,c+o+.11,Y+1.2,T,0,.24,C.EICHE)); C.vorkragung(F0,c-w,c+w,Y,.3,{step:.7}); });
  C.seamroof({kind:'tent',mat:'biber',x:cx,z:cz,r:3.6,y:T,h:4.2,n:4,fine:.8,s:.8,finial:0}); C.knauf(cx,T+4.1,cz,.7); mesh(L); }
// round ventilation towers on the deck, striped edge and clinker foot of the pad
function towers(H){ const C=DE(H), {mesh,at,GEO,PI,m}=H; for(const [x,z] of VT){ C.rundturm(x,z,2.2,PY,VH-1.4,{cols:C.KLINKER,h:.5,len:1.0}); const R=[]; C.ringbox(R,x,z,VH-.95,1.9,{h:.9,d:.05,n:16,q:[30,32,34]}); for(let k=0;k<4;k++) C.ringbox(R,x,z,VH-1.3+k*.26,1.95,{h:.1,d:.5,n:16,q:[150,156,160]}); C.ringbox(R,x,z,PY+4.6,2.16,{h:.3,d:.2,n:16,q:C.QUADER[2]}); mesh(R); C.kegel(x,z,VH-.2,2.85,3.6,{mat:'kupfer',n:16,ball:.7}); H.add(H.cy(1.9,1.9,1.3,16),m.black,x,VH-.8,z); }
  const L=[], T=oct(PT+.05,PCT), B=oct(PF,PCF), P=(f,i)=>[B[i%8][0]+(T[i%8][0]-B[i%8][0])*f,PY*f,B[i%8][1]+(T[i%8][1]-B[i%8][1])*f], mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t); for(let i=0;i<8;i++){ const len=Math.hypot(T[(i+1)%8][0]-T[i][0],T[(i+1)%8][1]-T[i][1]), out=[(T[i][0]+T[(i+1)%8][0])/2,1,(T[i][1]+T[(i+1)%8][1])/2], strip=(f0,f1,n,q,off)=>{ for(let k=0;k<n;k++) plate4(H.THREE,L,[mix(P(f0,i),P(f0,i+1),k/n),mix(P(f0,i),P(f0,i+1),(k+1)/n),mix(P(f1,i),P(f1,i+1),(k+1)/n),mix(P(f1,i),P(f1,i+1),k/n)],out,off,q(k),.015); }; strip(.9,1.0,Math.round(len/1.0),k=>k%2?C.SCHWARZ:C.GELB,.24); const n=Math.round(len/1.0); for(let r=0;r<4;r++) strip(.01+r*.09,.01+(r+1)*.09,n,()=>H.shade(H.pick(C.KLINKER),.2),.22); } mesh(L); }

registerBuilding({ id:'de-silo', name:'German Missile Silo', role:'Launches the nuclear missile · 7 × 7 tiles', dist:150, ty:17, seed:SEED,
build(H){ pad(H); shaft(H); rails(H); door(H,1); door(H,-1); missile(H); gantry(H); control(H); power(H); gate(H); fence(H,{gaps:[[4.2,8.6,'z']]}); towers(H); dress(H); } });
}
