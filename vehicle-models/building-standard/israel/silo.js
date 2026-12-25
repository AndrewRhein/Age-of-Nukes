// Israeli nuclear missile silo (il-silo), 7 × 7 tiles: the same launch complex as `silo`.
// Kept: the raised pad with the open shaft, two half-disc blast doors on rails, the missile in the shaft, the umbilical tower, the control bunker,
// power hall, ventilation towers, floodlights, gatehouse and fence, all on the same spots.
// Israeli: a desert launch site. A sand concrete pad on a foot of rough golden stone, sand-coloured steel doors with blue-grey ribs, a plain three-stage
// missile in sand grey with a slimmer third stage, dark interstages, a white nose and four small fins, a stone and concrete control bunker with deep
// window cells, a white radome, rows of solar water heaters, a white guard house with a rounded corner, T-walls at the fence corners, the board שיגור (launch).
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
const PADC=[[214,202,174],[205,192,163],[222,211,185],[195,182,153],[210,198,169]], DECK=[[196,187,166],[188,179,157],[204,195,175],[181,171,150]], JER=[[232,200,142],[222,188,128],[240,212,160],[210,174,114],[228,194,136]], SC=[[146,133,110],[122,111,92],[164,150,124],[104,95,78]], SJ=[[150,126,84],[126,104,68],[168,144,100],[104,88,62]];
const kit=H=>H.ilKit||(H.ilKit=IL(H));
const WHITE=[[214,204,176],[206,195,166],[221,212,186],[210,200,171]], NOSE=[[244,242,234],[236,234,225],[249,247,240]], DOOR=[[196,180,138],[187,170,128],[206,190,149]];
const cbb={x0:CB.x0,x1:CB.x1,z0:CB.z0,z1:CB.z1}, gnb={x0:GN.x0,x1:GN.x1,z0:GN.z0,z1:GN.z1}, gtb={x0:GT.x0+.3,x1:GT.x1-.3,z0:GT.z0,z1:GT.z1,r:{pp:1.6}}, RF={cb:{kind:'flat',...cbb,y:CB.h-.1,over:.3,p:.9},gn:{kind:'flat',...gnb,y:GN.h-.1,over:.2,p:.6,bh:.34},gt:{kind:'flat',...gtb,y:GT.h-.1,over:.3,p:.55,bh:.34}};
const SD=(H,o)=>{ const {flip}=kit(H), f=H.face; return [[f('x',o.x1),o.z0,o.z1],[f('z',o.z1),o.x0,o.x1],[flip(f('x',o.x0)),o.z0,o.z1],[flip(f('z',o.z0)),o.x0,o.x1]]; };

// hardened pad: sloped precast glacis, deck slabs with the shaft open in the middle. upto lowers it, miss knocks panels out
function pad(H,{upto=1,burnt=0,miss=()=>0,deck=1}={}){ const {m,BURNT}=H, y1=PY*upto, B=oct(PF,PCF), T=oct(PF+(PT-PF)*upto,PCF+(PCT-PCF)*upto), cols=burnt?BURNT:PADC;
  for(let i=0;i<8;i++){ const a=B[i],b=B[(i+1)%8],c=T[(i+1)%8],d=T[i], len=Math.hypot(b[0]-a[0],b[1]-a[1]), mid=[(a[0]+b[0])/2,1,(a[1]+b[1])/2];
    loft(H,bil([a[0],0,a[1]],[b[0],0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]),()=>mid,Math.max(1,Math.round(len/2.3)),Math.max(1,Math.round(y1/1.6)),{cols:burnt?SC:cols,off:.14,var:.16,skip:(u,v)=>miss(i,u,v)}); if(y1>3){ const f=.36, k=(p,q)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f], e=k(a,d), g=k(b,c); loft(H,bil([a[0],0,a[1]],[b[0],0,b[1]],[g[0],y1*f,g[1]],[e[0],y1*f,e[1]]),()=>mid,Math.max(1,Math.round(len/1.5)),2,{cols:burnt?SJ:JER,off:.24,var:.2,core:0,skip:(u,v)=>miss(i,u,v*f)}); } }
  if(!deck) return;
  const DH=PT+(PF-PT)*(1-upto);
  loft(H,(u,v)=>[-DH+2*DH*u,y1,-DH+2*DH*v],()=>[0,1,0],20,20,{cols:burnt?[[134,122,99],[114,103,84],[146,133,109],[102,92,74]]:DECK,off:.06,var:.1,stagger:0,skip:(u,v)=>{ const x=-DH+2*DH*u,z=-DH+2*DH*v; return !inOct(x,z,DH-.2,PCT)||Math.hypot(x,z)<RC-.15||miss(-1,u,v); }}); }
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
  for(let i=1;i<6;i++){ const t=a0+i/6*PI; L.push([at(GEO(DR-1.6,.55,.42),Math.cos(t)*(DR/2+.3),y+DT+.35,-Math.sin(t)*(DR/2+.3),0,t,0),burnt?shade(pick(C),.2):[156,174,184]]); }
  { const sh2=new THREE.Shape(); sh2.absarc(0,0,DR*.42,a0,a0+PI,false); sh2.lineTo(0,0); const e2=new THREE.ExtrudeGeometry(sh2,{depth:.7,bevelEnabled:false,curveSegments:16}); e2.rotateX(-PI/2); add(e2,burnt?m.rub:m.dark,0,y+DT,0,g);
    loft(H,(u,v)=>{ const t=a0+PI*u, r=.4+(DR*.42-.6)*v; return [Math.cos(t)*r,y+DT+.7,-Math.sin(t)*r]; },()=>[0,1,0],5,2,{cols:burnt?C:[[222,212,186],[214,203,176]],off:.08,var:.1,par:g,core:0}); }
  for(let i=0;i<10;i++){ const z=-DR+.4+(i+.5)*(2*DR-.8)/10; L.push([at(GEO(.4,DT+.1,(2*DR-.8)/10-.06),s*.2,y+DT/2,z),burnt?shade(pick(C),.2):i%2?[26,24,20]:[226,168,36]]); }
  for(const z of [-6.5,6.5]) L.push([at(GEO(.5,.4,.7),s*(DR-2.4),y+DT+.2,z),[70,74,78]]);
  for(const z of RAILZ) for(const xo of [2.6,6.2]) L.push([at(cy(.42,.42,.5,12),s*xo,PY+.78,z,PI/2),[40,42,44]],[at(GEO(1.3,.5,.8),s*xo,y+.05,z),shade(pick(C),.05)]);
  L.push([at(GEO(1.8,1.0,2.4),s*(DR-1.6),y+DT+.5,0),burnt?[50,48,46]:[156,174,184]],[at(GEO(.2,.5,1.6),s*(DR-.66),y+DT+.6,0),burnt?[50,48,46]:[60,64,66]]);
  add(merge(L),m.any,0,0,0,g);
  if(!burnt){ const T=[]; for(let i=0;i<9;i++){ const t=a0+(i+.5)/9*PI, r=DR-1.25; T.push(at(GEO(.35,.08,2*r*Math.sin(PI/18)-.3),Math.cos(t)*r,y+DT+.15,-Math.sin(t)*r,0,t,0)); } add(merge(T),m.team,0,0,0,g); }
  return g; }
// the missile: plain three-stage rocket in sand grey, dark interstages, a slimmer third stage under a white ogive nose, raceway, four small tail fins
const R3=1.78, seg3=y=>y<33.4?MR:y>35?R3:MR+(R3-MR)*(y-33.4)/1.6;
function missile(H,{par,stages=3,burnt=0,name=1,len=MH,from=0}={}){ const {group,add,merge,m,at,GEO,cy,PI,shade,pick,THREE}=H, g=group(0,MB,0,par||H.root); if(name){ g.name='missile'; g.userData.part='missile'; }
  const W=burnt?[[112,104,86],[94,87,72],[128,119,99]]:WHITE, D=burnt?[[44,42,40]]:[[74,78,70],[68,72,64]], N=burnt?[[126,122,112],[104,100,92]]:NOSE, L=[];
  const cylP=(r0,r1,y0,y1,nu,nv,cols)=>{ const [P,R]=rev(0,0,r0,y0,r1,y1,0,2*PI); loft(H,P,R,nu,nv,{cols,off:.06,var:.05,par:g,jit:.01,core:1,coreM:m.dark,stagger:0}); };
  const segs=[[0,1.4,D],[1.4,18.4,W],[18.4,20.0,D],[20.0,31.6,W],[31.6,33.4,D],[33.4,35.0,D],[35.0,41.0,W],[41.0,41.8,D]].filter(q=>q[0]<len&&q[1]>from);
  for(const [y0,y1,c] of segs){ if(stages<3&&y0>=20) break; const yt=Math.min(y1,len), yb=Math.max(y0,from); cylP(seg3(yb+.001),seg3(yt),yb,yt,16,Math.max(1,Math.round((yt-yb)/2.2)),c); }
  if(stages>=3&&len>=MH){ const prof=[[R3,41.8],[1.72,43.0],[1.52,44.8],[1.2,46.5],[.76,48.0],[.34,49.1],[.05,49.6]]; for(let j=0;j<prof.length-1;j++){ const [r0,y0]=prof[j],[r1,y1]=prof[j+1]; cylP(r0,r1,y0,y1,16,1,N); } }
  if(!from) L.push([at(cy(MR+.12,MR+.12,.3,20),0,1.4,0),[96,98,90]]); for(const [y,q] of [[18.4,MR],[20.0,MR],[31.6,MR],[33.4,MR],[35.0,R3],[41.8,R3]]) if(y<len&&y>from) L.push([at(cy(q+.08,q+.08,.18,20),0,y,0),[128,130,120]]);
  if(!from){ for(let i=0;i<4;i++){ const t=i/4*2*PI+PI/4; L.push([at(cy(.38,.62,.9,10),Math.cos(t)*1.0,.5,Math.sin(t)*1.0),[70,66,62]]); const e=new THREE.ExtrudeGeometry(new THREE.Shape([[0,1.6],[1.35,1.6],[1.35,3.0],[0,5.4]].map(p=>new THREE.Vector2(...p))),{depth:.18,bevelEnabled:false}); e.translate(MR+.02,0,-.09); e.rotateY(-t); L.push([e,burnt?[60,56,48]:shade([86,90,80],.06)]); } }
  { const r0=Math.max(from,2), r1=Math.min(len,31); if(r1>r0) L.push([at(GEO(.34,r1-r0,.5),MR+.12,(r0+r1)/2,0),burnt?[70,66,56]:[186,176,148]]); } for(const y of [8,26]) if(y<len&&y>from) L.push([at(GEO(.12,1.4,1.0),.1,y,MR+.04),[82,84,76]]);
  if(L.length) add(merge(L),m.any,0,0,0,g);
  if(!burnt&&len>30){ add(cy(MR+.07,MR+.07,.9,20),m.team,0,28.6,0,g); add(cy(MR+.07,MR+.07,.35,20),m.team,0,11.0,0,g); }
  return g; }
// umbilical tower: steel lattice, landings, swing arms retracted short of the missile, beacon
function gantry(H,{upto=1,burnt=0,lean=0}={}){ const {lattice,mesh,bb,at,GEO,cy,group,add,merge,m,PI,bg}=H; H.bx(-2.3,2.3,0,PY+.1,GZ-2.3,GZ+2.3,burnt?m.rub:m.slab); const g=group(0,PY,GZ); g.rotation.x=lean; const L=[], top=(GH-PY)*upto, Y=burnt?[80,76,70]:[226,168,36], G=burnt?[70,66,62]:[222,212,186];
  lattice(L,[0,0,0],[0,top,0],[1,0,0],[0,0,1],1.5,G,.14);
  L.push([at(GEO(4.2,.5,4.2),0,.25,0),[206,197,175]]);
  for(let y=8;y<=top;y+=8){ L.push([at(GEO(4.4,.2,4.4),0,y,0),[120,126,130]]); for(const s of [-1,1]){ L.push([at(GEO(4.4,.06,.06),0,y+1.05,s*2.2),Y],[at(GEO(.06,.06,4.4),s*2.2,y+1.05,0),Y]); } }
  if(upto>=1){ for(const y of [22,34]){ L.push([at(GEO(1.4,.9,7.2),0,y,4.4),G],[at(GEO(1.6,.12,7.4),0,y+.5,4.4),Y],[at(GEO(1.5,1.4,.6),0,y,8.0),[96,100,104]]); for(let k=0;k<6;k++) L.push([bg([0,y-.45,1.0+k*1.2],[0,y+.45,1.6+k*1.2],.06,.06,4),G]); }
    L.push([at(GEO(3.4,2.6,3.4),0,top+1.3,0),burnt?[72,68,62]:[240,238,230]],[at(GEO(3.0,.8,3.0),0,top+1.7,1.75),burnt?[30,32,34]:[54,92,104]]); }
  add(merge(L),m.any,0,0,0,g);
  if(upto>=1&&!burnt){ add(GEO(3.5,.7,3.5),m.team,0,top+2.9,0,g); add(new H.THREE.SphereGeometry(.35,8,6),m.lamp,0,top+3.5,0,g); }
  return g; }
// launch control bunker: golden stone foot, concrete above with a row of deep window cells, green steel door, flat roof with water heaters, radome and aerials
function control(H,{stage=3,burnt=0}={}){ const {m,mesh,hazard,THREE}=H, C=kit(H), {x0,x1,z0,z1,h}=CB, F=SD(H,cbb), [X]=F[0], [Z]=F[1]; C.solid(cbb,0,h-.1,m.slab);
  if(stage<3) return; const e1=C.eggcrate(Z,x0+1,x1-1,6.3,9.4,{nx:6,ny:1,d:.7}), dh=[-28,-24,0,4.1]; F.forEach(([Fc,a,b],k)=>{ const hs=k===0?[dh]:k===1?[e1]:[]; C.wall(Fc,a,b,k===1?PY-.5:.03,6,'stone',{k:1.05,holes:hs}); C.wall(Fc,a,b,6.2,h-.15,'conc',{cols:PADC,holes:hs}); C.stringcourse(Fc,a,b,6.1,{h:.3,d:.3,q:C.JERP[0]}); });
  X.bx(-28,-24,.05,4.0,-.05,.1,m.black); { const L=[],Q=[]; for(const [a,b] of [[-28,-26.05],[-25.95,-24]]){ X.bb(L,a,b,.1,3.9,.1,.3,C.GREENDK); for(let i=0;i<4;i++) X.bb(L,a+.15,b-.15,.3+i*.92,1.05+i*.92,.3,.42,H.shade(C.GREENSH,.12)); } X.bb(L,-28.8,-23.2,4.3,4.6,0,1.6,[238,235,226]); X.bb(Q,-27,-25,4.2,4.3,.3,1.4,[255,226,160]); mesh(L); mesh(Q,m.sign); } hazard(X,-28.6,-28.1,0,4.2,0,.45,1); hazard(X,-23.9,-23.4,0,4.2,0,.45,1);
  C.hsign(X,(z0+z1)/2,8.0,'שיגור',{size:1.45,pad:.5});
  const d=C.seamroof(RF.cb).top, R=[]; R.push([H.at(H.cy(2.2,2.4,1.0,20),-17.4,d+.5,-27.4),[206,197,175]]); mesh(R); H.dome(-17.4,d+2.3,-27.4,2.5,{q:[[244,243,237],[235,234,227],[250,249,244]],n:14,rows:6,t1:2.1}); C.solar(-5.2,-26.3,d,{n:3,k:1.4}); C.solar(-9.2,-26.3,d,{n:3,k:1.4}); C.coolers(-12.8,-28.6,d,{n:2,k:1.2});
  const A=[]; for(const [x,z,hh] of [[-20.2,-22.6,9],[-12.8,-23.0,7],[-13.4,-30.2,6]]) A.push([H.bg([x,d-.2,z],[x,d+hh,z],.08,.03,5),[60,62,64]],[H.at(H.cy(.25,.3,.4,8),x,d+.2,z),[96,100,104]]); mesh(A); }
// diesel power hall in sand render with blue-grey louvres and door, water heaters and three pale exhaust stacks
function power(H,{stage=3}={}){ const {m,shutter,hazard,stack}=H, C=kit(H), {x1,z0,z1,h}=GN, F=SD(H,gnb), [X]=F[0]; C.solid(gnb,0,h-.1,m.slab); if(stage<3) return;
  const dh=[-9,-4.6,0,3.6], LV=[[-16.8,-10.6],[-3,4.6]].map(([a,b])=>[a,b,1.5,4.0]); F.forEach(([Fc,a,b],k)=>{ const holes=k?[]:[dh,...LV]; C.wall(Fc,a,b,.03,.9,'stone',{k:.9,holes}); C.wall(Fc,a,b,.95,h-.15,'sand',{holes}); }); LV.forEach(q=>C.louvres(X,...q,{post:2.1})); shutter(X,-9,-4.6,.1,3.6,C.STEELB[0]); hazard(X,-9.5,-9,0,3.7,0,.45,1); hazard(X,-4.6,-4.1,0,3.7,0,.45,1);
  const y=C.seamroof(RF.gn).top; for(const z of [-14,-8,-2]) stack(-29.6,z,h+6.5,.5,{y0:h,band:0,q:[222,216,200]}); C.solar(-26.9,-3.4,y,{n:4,k:1.15}); C.coolers(-28.2,3.6,y,{n:2,k:1.1}); }
// guard house: white with a rounded corner and slits, green door, flat roof with a water heater, a white watch cab on a concrete shaft
function gate(H,{stage=3}={}){ const {m,face,mesh,bb,hazard}=H, C=kit(H), {x0,x1,z0,z1,h}=GT; C.solid(gtb,0,h-.1,m.black,-.1); if(stage<3) return;
  C.box(gtb,.03,1.45,'white',{core:0,len:1.4,h:.72}); C.glassband(gtb,1.55,3.0,{core:0,w:1.2,warm:.3,post:3}); C.ring(gtb,1.5,{h:.14,d:.24,q:C.WHITEB[2]}); C.ring(gtb,3.1,{h:.18,d:.6,q:C.WHITEB[2]}); C.box(gtb,3.2,h-.15,'white',{core:0,len:1.4,h:.6}); C.doors(face('z',z1),x0+1.4,1.2,2.5,{n:1}); const y=C.seamroof(RF.gt).top;
  { const L=[]; bb(L,27.2,29.2,y-.2,h+6.2,13.3,15.3,C.BETON[1]); mesh(L); const cb={x0:26.4,x1:30.0,z0:12.5,z1:16.1,r:.9}, Y=h+6.2; C.wall(face('x',29.2),13.3,15.3,y,Y,'conc',{len:1,h:1}); C.wall(face('z',15.3),27.2,29.2,y,Y,'conc',{len:1,h:1}); C.solid(cb,Y-.1,Y+.25,m.slab,.15); C.solid(cb,Y+.2,Y+3.0,m.black,-.12); C.box(cb,Y+.2,Y+1.1,'white',{core:0,len:1,h:1}); C.glassband(cb,Y+1.15,Y+2.35,{core:0,w:.9,warm:.3}); C.box(cb,Y+2.4,Y+3.0,'white',{core:0,len:1,h:1}); C.seamroof({kind:'flat',...cb,y:Y+3.0,over:.35,p:.4,bh:.26,t:1.3}); H.add(new H.THREE.SphereGeometry(.24,8,6),m.lamp,30.0,Y+3.8,16.0); }
  C.solar(28.4,10.9,y,{n:1,k:1.2}); C.solar(28.2,18.0,y,{n:1,k:1.1}); }
// perimeter fence with a gate gap on the near right side; barrier arm at the gate
function fence(H,{burnt=0,gaps=[]}={}){ const {mesh,bb,bg}=H, L=[], G=burnt?[60,58,56]:[176,170,150], hgt=2.5;
  const run=(a,b,fixed,ax)=>{ const n=Math.max(1,Math.round(Math.abs(b-a)/3)); for(let k=0;k<=n;k++){ const t=a+(b-a)*k/n; if(gaps.some(([g0,g1,gax])=>gax===ax&&t>g0&&t<g1)) continue; ax==='x'?bb(L,t-.06,t+.06,0,hgt+.3,fixed-.06,fixed+.06,G):bb(L,fixed-.06,fixed+.06,0,hgt+.3,t-.06,t+.06,G); }
    for(const y of [.1,1.25,hgt]) ax==='x'?bb(L,Math.min(a,b),Math.max(a,b),y,y+.06,fixed-.03,fixed+.03,G):bb(L,fixed-.03,fixed+.03,y,y+.06,Math.min(a,b),Math.max(a,b),G);
    for(let k=0;k<n;k++){ const t0=a+(b-a)*k/n,t1=a+(b-a)*(k+1)/n; ax==='x'?L.push([bg([t0,.15,fixed],[t1,hgt,fixed],.02,.02,3),G],[bg([t0,hgt,fixed],[t1,.15,fixed],.02,.02,3),G]):L.push([bg([fixed,.15,t0],[fixed,hgt,t1],.02,.02,3),G],[bg([fixed,hgt,t0],[fixed,.15,t1],.02,.02,3),G]); } };
  for(const s of [-1,1]){ run(-FN,FN,s*FN,'x'); }
  run(-FN,FN,-FN,'z'); run(-FN,4.2,FN,'z'); run(8.6,FN,FN,'z');
  mesh(L); { const C=kit(H), o=burnt?{h:3.0,w:1.5,burnt:1,gone:.45}:{h:3.0,w:1.5}, E=FN-.5; for(const [a,b] of [[-E,-E+7.5],[E-7.5,E]]){ C.twall(a,E,b,E,o); C.twall(a,-E,b,-E,o); if(!burnt||a<0){ C.twall(E,a,E,b,o); C.twall(-E,a,-E,b,o); } } }
  if(!burnt){ const B=[]; bb(B,FN-.4,FN+.1,0,1.1,4.6,5.2,[60,62,64]); for(let k=0;k<6;k++) bb(B,FN-.2,FN-.05,.95,1.08,5.2+k*.55,5.75+k*.55,k%2?[214,40,30]:[236,236,232]); mesh(B); } }
// pad dressing: ventilation towers, floodlight masts, access stair on the sunny face, team band round the glacis top
function dress(H){ const {face,skin,flat,trim,bx,m,mesh,bb,bg,at,GEO,cy,shade,pick,PI,CONC}=H, L=[],Q=[];
  for(const [x,z] of VT){ bx(x-2.2,x+2.2,PY,VH-1.2,z-2.2,z+2.2,m.slab); for(const F of [face('x',x+2.2),face('z',z+2.2)]) kit(H).wall(F,(F.ax==='x'?z:x)-2.2,(F.ax==='x'?z:x)+2.2,PY+.05,VH-1.25,'stone',{k:.95});
    bx(x-2.7,x+2.7,VH-1.25,VH-1.0,z-2.7,z+2.7,m.dark); for(let k=0;k<4;k++){ L.push([at(GEO(5.0,.12,5.0),x,VH-.85+k*.24,z),[150,156,160]]); } for(const a of [-1,1]) for(const b of [-1,1]) L.push([at(GEO(2.88,.4,2.88),x+a*1.46,VH+.1,z+b*1.46),shade([238,235,226],.05)]);
    trim(face('x',x+2.2),z-2.2,z+2.2,VH-2.0,.4); trim(face('z',z+2.2),x-2.2,x+2.2,VH-2.0,.4);
    for(const F of [face('x',x+2.2),face('z',z+2.2)]){ const c=F.ax==='x'?z:x; F.bb(L,c-1.5,c+1.5,PY+3.2,PY+6.6,.05,.25,[40,46,50]); for(let k=0;k<9;k++) F.bb(L,c-1.4,c+1.4,PY+3.35+k*.36,PY+3.5+k*.36,.2,.5,[156,174,184]); } }
  for(const [x,z] of FL){ L.push([bg([x,PY,z],[x,PY+16,z],.22,.16,8),[222,212,186]],[at(GEO(3.0,.3,.3),x,PY+16,z,0,Math.atan2(z,-x)+PI/2,0),[96,100,104]]); for(const o of [-1,1]){ const t=Math.atan2(z,-x)+PI/2, ox=Math.cos(t)*o*1.0, oz=-Math.sin(t)*o*1.0; L.push([at(GEO(.7,.6,.4),x+ox,PY+15.6,z+oz),[60,64,70]]); Q.push([at(GEO(.5,.42,.12),x+ox-Math.sign(x)*.22,PY+15.5,z+oz-Math.sign(z)*.22),[255,226,160]]); } }
  // access stair down the sunny glacis, with rails
  { const z0=-17.8, z1=-15.6, n=12; for(let k=0;k<n;k++){ const f=(k+.5)/n, x=PT+(PF-PT)*(1-f), y=PY*f; bb(L,x-.05,x+(PF-PT)/n+.55,0,y,z0,z1,shade([214,204,180],.08)); }
    for(const z of [z0,z1]) L.push([bg([PF+.5,1.0,z],[PT,PY+1.0,z],  .05,.05,4),[236,230,212]],[bg([PF+.5,0,z],[PF+.5,1.0,z],  .05,.05,4),[236,230,212]]); }
  // safety rail round the deck edge, hazard edge at the collar, deck markings
  const O=oct(PT-.5,PCT); for(let i=0;i<8;i++){ const a=O[i],b=O[(i+1)%8], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1,Math.round(len/2.2)); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; if(Math.abs(z+16.7)<1.3&&x>0) continue; L.push([bg([x,PY,z],[x,PY+1.1,z],  .05,.05,4),[236,230,212]]); }
    for(const hh of [.55,1.1]) L.push([bg([a[0],PY+hh,a[1]],[b[0],PY+hh,b[1]],.04,.04,4),[236,230,212]]); }
  for(let i=0;i<36;i++){ const t=(i+.5)/36*2*PI, r=RC+1.6; if(i%2) continue; L.push([at(GEO(.3,.04,2*r*Math.sin(PI/36)),Math.cos(t)*r,PY+.13,Math.sin(t)*r,0,-t,0),[226,168,36]]); }
  mesh(L); mesh(Q,m.sign);
  // team band: segmented strip near the glacis top
  const T=[], B=oct(PF,PCF), Tp=oct(PT,PCT); for(let i=0;i<8;i++){ const f=.82, a=[B[i][0]+(Tp[i][0]-B[i][0])*f,B[i][1]+(Tp[i][1]-B[i][1])*f], b=[B[(i+1)%8][0]+(Tp[(i+1)%8][0]-B[(i+1)%8][0])*f,B[(i+1)%8][1]+(Tp[(i+1)%8][1]-B[(i+1)%8][1])*f], len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.round(len/2.3), t=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len, sg=(a[0]+b[0])*nx+(a[1]+b[1])*nz>0?1:-1, tilt=Math.atan((PF-PT)/PY);
    for(let k=0;k<n;k++){ if(i===0&&k>2&&k<6) continue; const f2=(k+.5)/n; const g=at(GEO(len/n-.25,.5,.1),a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2,0,0,0); g.rotateX(0); const M=new H.THREE.Matrix4().makeRotationY(-t); T.push(new H.THREE.BoxGeometry(len/n-.25,.5,.1).rotateX(-sg*tilt).applyMatrix4(M).translate(a[0]+(b[0]-a[0])*f2+sg*nx*.2,PY*f,a[1]+(b[1]-a[1])*f2+sg*nz*.2)); } }
  H.add(H.merge(T),m.team); }

registerBuilding({ id:'il-silo', name:'Israeli Nuclear Missile Silo', role:'Launches the nuclear missile · 7 × 7 tiles', dist:150, ty:17, seed:SEED,
build(H){ pad(H); shaft(H); rails(H); door(H,1); door(H,-1); missile(H); gantry(H); control(H); power(H); gate(H); fence(H,{gaps:[[4.2,8.6,'z']]}); dress(H); },
// 1: pad footing, the shaft dug and its first liner ring, rebar cage, liner segments waiting, fence posts
build1(H){ const {mesh,bb,bg,at,GEO,cy,shade,pick,PI,m,siteboard,PRIMER,CONC,YEL}=H; pad(H,{upto:.12,deck:0}); H.add(cy(PF-1.4,PF-1.4,.4,8),m.slab,0,.2,0).rotation.y=PI/8;
  shaft(H,{top:1.2,collar:0}); const L=[]; for(let i=0;i<20;i++){ const t=i/20*2*PI; L.push([bg([Math.cos(t)*(RS+.5),.4,Math.sin(t)*(RS+.5)],[Math.cos(t)*(RS+.5),6.4,Math.sin(t)*(RS+.5)],.05,.05,4),[150,82,52]]); } for(const y of [3.0,6.0]){ for(let i=0;i<40;i++){ const t0=i/40*2*PI,t1=(i+1)/40*2*PI; L.push([bg([Math.cos(t0)*(RS+.55),y,Math.sin(t0)*(RS+.55)],[Math.cos(t1)*(RS+.55),y,Math.sin(t1)*(RS+.55)],.04,.04,3),[150,82,52]]); } }
  for(let k=0;k<3;k++) L.push([at(cy(3.4,3.4,1.2,20),16+k*1.5,.6+k*1.25,-6,0,0,0),shade([90,96,100],.1)]);
  for(let k=0;k<9;k++) L.push([at(GEO(2.4,.45,1.6),-12+(k%3)*2.6,.6+(k/3|0)*.5,14),shade(pick(JER),.12)]); for(let k=0;k<8;k++) L.push([at(GEO(9,.25,.25),10,.55+(k>>1)*.26,14+(k%4)*.32),shade([196,150,92],.2)]);
  bb(L,CB.x0,CB.x1,0,.4,CB.z0,CB.z1,[206,197,175]); bb(L,GN.x0,GN.x1,0,.35,GN.z0,GN.z1,[206,197,175]); bb(L,GT.x0,GT.x1,0,.35,GT.z0,GT.z1,[206,197,175]);
  for(const x of [-FN,FN]) for(const z of [-FN,FN]) bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL);
  mesh(L); siteboard(26,4,0); },
// 2: glacis going up in lifts, shaft liner to the deck, gantry rising, frames for the buildings, scaffold
build2(H){ const {mesh,bb,at,GEO,cy,PI,m,siteboard,steelframe,scaffold,face}=H;
  pad(H,{upto:.7,deck:0,miss:(i,u,v)=>(i===1||i===2||i===5)&&v>.4&&u>.3}); shaft(H,{top:PY*.7,collar:0});
  gantry(H,{upto:.45}); { const C=kit(H); C.cframe(cbb,[5.6],{nx:4,nz:2,w:.6}); C.cframe(cbb,[CB.h-.1],{y0:5.6,nx:4,nz:2,w:.6,slabs:0,props:0}); C.roofframe({...RF.cb,part:.45,prop:4}); C.cframe(gnb,[GN.h-.1],{nx:1,nz:5,w:.5,slabs:0,props:0}); C.roofframe({...RF.gn,part:.5,prop:3.2}); C.cframe({...gtb,r:0},[GT.h-.1],{nx:1,nz:2,w:.5,slabs:0,props:0}); C.roofframe({...RF.gt,part:.3,prop:3}); }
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
  const {x0,x1,z0,z1}=CB, C=kit(H), RC={cols:[...SC,...SJ,...PADC.map(q=>q.map(v=>v*.66))]}; H.bx(x0+.2,x1-.2,0,4.6,z0+.2,z1-.2,m.rub); SD(H,cbb).forEach(([F,a,b],k)=>{ const hf=[s=>9.4-Math.abs(s+26)*.5,s=>8.8-Math.abs(s+12)*.3,s=>9.6,s=>9][k]; C.brokenwall(F,a,b,s=>Math.min(6,hf(s)),{kind:'stone',holes:k?[]:[[-28,-24,0,4.1]]}); C.brokenwall(F,a,b,hf,{kind:'conc',cols:SC,y0:6,holes:k===1?C.spread(x0+1,x1-1,6).map(s=>[s-1,s+1,6.6,9.2]):[]}); }); C.brokenroof({...RF.cb,y:CB.h-3,keep:.4,p:0,drop:3});
  H.bx(GN.x0+.2,GN.x1-.2,0,1.2,GN.z0+.2,GN.z1-.2,m.rub); SD(H,gnb).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>4.2-Math.abs(s+6)*(k%2?.02:.15),{kind:'sand',cols:SC})); C.brokenroof({...RF.gn,y:GN.h-1.8,keep:.4,p:0,drop:3}); H.bx(GT.x0+.6,GT.x1-.6,0,1,GT.z0+.3,GT.z1-.3,m.rub); SD(H,{...gtb,r:0}).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>3.2+Math.sin(s+k)*.7,{kind:'white',cols:SC}));
  fence(H,{burnt:1,gaps:[[4.2,8.6,'z'],[-20,-6,'x'],[10,22,'z']]});
  rubble(-21,21,-21,21,1.4,220,{ember:.06,...RC}); rubble(x0,x1,z0+.9,z1,3.2,90,{ember:.1,...RC});
  for(const [x,z] of VT){ const o={x0:x-2.2,x1:x+2.2,z0:z-2.2,z1:z+2.2}; H.bx(x-2,x+2,PY,PY+2,z-2,z+2,m.rub); SD(H,o).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>PY+3.6+Math.sin(s*1.4+k),{kind:'stone',y0:PY})); }
  H.add(H.merge([at(GEO(.12,.5,3.0),PF-.9,2.2,-6.5,0,0,.32)]),m.team); },
// 2 destroyed: pad cut down to a low ring of rubble, the nose shroud and a bent door lying on it
destroyed2(H){ const {m,scorch,rubble,group,broken,face,at,GEO,PI}=H; scorch(-30,30,-30,30); pad(H,{upto:.5,burnt:1,deck:1,miss:(i,u,v)=>(i>=0&&v>.4&&(u*7+i)%3<1)||(i===-1&&Math.abs(u-.5)+Math.abs(v-.5)<.5&&Math.sin(u*11+1)*Math.cos(v*9+2)+.5*Math.sin(u*23+v*17)>.25)}); shaft(H,{burnt:1,top:PY*.5,collar:0});
  const C=kit(H), RC={cols:[...SC,...SJ,...PADC.map(q=>q.map(v=>v*.66))]}; H.add(H.cy(PF-1.4,PF-1.4,.3,8),m.rub,0,.15,0).rotation.y=PI/8; rubble(-22,22,-22,22,7.4,560,{ember:.04,...RC}); rubble(CB.x0,CB.x1,CB.z0+.9,CB.z1,3.0,110,RC); rubble(GN.x0,GN.x1,GN.z0,GN.z1,1.8,40,RC); rubble(GT.x0,GT.x1,GT.z0,GT.z1,1.6,30,RC); SD(H,cbb).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>2.2+Math.sin(s*.8+k),{kind:'stone'}));
  fence(H,{burnt:1,gaps:[[4.2,8.6,'z'],[-24,12,'x'],[-20,20,'z']]});
  const d=group(12,1.4-DY+1.2,-6); d.rotation.set(.2,-.4,.1); door(H,1,{par:d,x:0,burnt:1,name:0});
  const up=group(-8,3.6,9); up.rotation.set(.1,.6,-PI/2+.1); const mm=missile(H,{par:up,name:0,burnt:1,from:33.4}); mm.position.y=-33.4-MB; }
}); }
