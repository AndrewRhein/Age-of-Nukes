// Airfield (game id `airport`), 11 × 3 tiles. Builds and launches aircraft.
// Shape comes from the job: a long raised runway that runs straight into a huge open hangar at its far end. Aircraft
// taxi along the centre line and roll in and out through the mouth. The hall has a curved roof on white arch ribs,
// a deep door header over the opening and two pylons holding the slid-back door leaves; a workshop annex closes the
// back. Beside the runway: the control tower with its glass cab, the crash and rescue station, a fuel farm,
// windsock, PAPI lights and the glide slope mast.
// Sockets, same as the old model (B-123), all at deck height y = 2.2 on the centre line: empty groups named
// `hangar_park` (x -110), `hangar_mouth` (x -70, the mouth) and `runway_end` (x 147). Footprint 308 × 84 m with
// the bounds centred on x = 0, opening 70 m wide and 27 m high to the underside of the door header (deck at 2.2 m).
// The mouth closes with sliding doors: twelve leaf groups `doorN0`..`doorS5` that the game slides open for planes.
{
const SEED=829;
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
// ---------- shared by every state (metres). Same footprint and sockets as the old model: 308 × 84 m (11 : 3). ----------
const XB=-154, XA=-146, XF=-70, XE=154;                    // back of the workshop annex, back wall of the hall, hangar mouth, runway end
const ZI=35, ZO=39.4, ZD=37, ZL=41.4;                       // clear half width inside, outer wall face, runway deck edge, lot edge
const G=2.2, WALL=27, HDR=34, RISE=12;                     // deck top, clear height under the door header (spring line), wall top, roof rise
const HW=ZO+.6, RR=(HW*HW+RISE*RISE)/(2*RISE), RCY=HDR+RISE-RR;   // roof arc
const roofY=z=>RCY+Math.sqrt(Math.max(0,RR*RR-z*z));
const PYL=[XF-9,XF+2.4];                                   // door pylons either side of the mouth (x range), z ZI..ZL
const TW=[-48,-37.8], TR=2.5, TCY=48, TCR=3.2;             // control tower: position, shaft radius, cab floor, cab radius
const FS={x0:-36,x1:-10,z0:-41.4,z1:-36.4,h:7.6};             // crash and rescue station
const FUEL=[-64,-46];                                      // fuel farm x range on the near side
const SOCK={hangar_park:-110, hangar_mouth:XF, runway_end:XE-7};
const SLAB=[[150,150,146],[158,158,154],[144,144,140]], ASP=[[76,78,80],[82,84,86],[72,74,76],[86,88,90]], FLOOR=[[164,164,160],[172,172,168],[156,156,152]], ROOF=[[120,132,142],[132,144,153],[108,120,130],[140,151,160],[114,126,135]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// raised runway deck with precast edge panels, concrete slabs, hangar floor. from/to limit it along X for construction
function deck(H,{x1=XE,slabs=1,burnt=0,craters=[],hall=0}={}){ const {face,skin,bx,m,CONC,BURNT}=H; const cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.1,cols,mt:m.any};
  bx(XA,Math.min(x1,XE),0,G-.03,-ZD,ZD,m.slab); bx(XA,XF,0,G-.03,-ZO,ZO,m.slab);
  skin(face('z',ZD),XF,Math.min(x1,XE),.05,G-.05,PB); skin(flip(face('z',-ZD)),XF,Math.min(x1,XE),.05,G-.05,PB); if(x1>=XE) skin(face('x',XE),-ZD,ZD,.05,G-.05,PB);
  if(!slabs) return; const xr=Math.min(x1,XE), crater=(x,z)=>craters.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r);
  const nx=Math.max(1,Math.round((xr-XF)/7.5)); for(const [a,b,c,n] of [[-ZD,-23,SLAB,3],[-23,23,ASP,10],[23,ZD,SLAB,3]]) loft(H,(u,v)=>[XF+(xr-XF)*u,G,a+(b-a)*v],()=>[0,1,0],nx,n,{cols:burnt?BURNT:c,off:.05,var:.05,stagger:c===ASP?.5:0,coreM:m.dark,skip:(u,v)=>crater(XF+(xr-XF)*u,a+(b-a)*v)});
  loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:burnt||hall?BURNT:FLOOR,off:.05,var:.05,stagger:0,coreM:m.dark}); }
// runway paint, edge and end lights, taxi line into the hangar
function markings(H,{x1=XE,lights=1}={}){ const {mesh,bb,at,GEO,cy,m,add,merge}=H, L=[],Q=[],y0=G+.1,y1=G+.16, W=[236,236,232], Y=[226,168,36];
  for(let x=XF+14;x<Math.min(x1,XE-20);x+=14) bb(L,x,x+8,y0,y1,-.5,.5,W);
  for(const s of [-1,1]) bb(L,XF+4,Math.min(x1,XE-2),y0,y1,s*22.4-.35,s*22.4+.35,W);
  if(x1>=XE) for(let k=0;k<14;k++){ const x=XE-70+((k*37)%50), z=((k*13)%9-4)*.9; bb(L,x,x+6+(k%4)*3,y0-.01,y1-.02,z-.6,z+.6,[52,52,52]); }
  if(x1>=XE){ for(let k=0;k<12;k++){ const z=-26+k*4.7; bb(L,XE-14,XE-4,y0,y1,z-1.3,z+1.3,W); } for(const s of [-1,1]){ bb(L,XE-48,XE-36,y0,y1,s*7.5-2.2,s*7.5+2.2,W); for(const x of [XE-74,XE-92]) for(const k of [0,1]) bb(L,x,x+10,y0,y1,s*(10+k*4)-1,s*(10+k*4)+1,W); } }
  bb(L,XA+2,XF+30,y0,y1,-.25,.25,Y); for(let k=0;k<6;k++) bb(L,XF+2+k*1.6,XF+2.8+k*1.6,y0,y1,-4,4,Y);
  for(const s of [-1,1]) bb(L,XA+4,XF-2,y0,y1,s*20-.2,s*20+.2,Y);
  mesh(L); if(!lights) return;
  for(let x=XF+8;x<Math.min(x1,XE-3);x+=15) for(const s of [-1,1]){ L.length=0; Q.push(at(new H.THREE.SphereGeometry(.42,8,6),x,G+.55,s*(ZD-.7))); bb(L,x-.25,x+.25,G,G+.35,s*(ZD-.7)-.25,s*(ZD-.7)+.25,[60,62,64]); mesh(L); }
  add(merge(Q),m.amber); if(x1>=XE){ const R=[],Gr=[]; for(let k=0;k<17;k++){ const z=-32+k*4; (k%2?R:Gr).push(at(new H.THREE.SphereGeometry(.45,8,6),XE-1.2,G+.55,z)); } add(merge(R),m.lamp); add(merge(Gr),m.signG); } }
// the hall: concrete plinth, clad walls with ribbon glazing, pilasters, team trim at the eaves
function walls(H,{upto=1,burnt=0,miss=null,glass=1,trimOn=1}={}){ const {face,skin,bx,m,mesh,bb,glaze,posts,trim,CLAD,CONC,BURNT,STEEL}=H, top=HDR*upto;
  for(const s of [-1,1]){ bx(XA,XF,0,top,s>0?ZI:-ZO,s>0?ZO:-ZI,m.slab); const F=s>0?face('z',ZO):flip(face('z',-ZO)), holes=glass&&upto>=1?[[XA+3,XF-3,15,21]]:[], gap=miss&&miss(s);
    skin(F,XA,XF,.05,Math.min(6,top),{tw:2.3,th:1.5,cols:burnt?BURNT:CONC,mt:m.any}); if(top>6) skin(F,XA,gap?gap[0]:XF,6,top-.05,{cols:burnt?BURNT:CLAD,holes}); if(gap&&top>6) skin(F,gap[1],XF,6,top-.05,{cols:burnt?BURNT:CLAD,holes});
    if(burnt) continue; if(glass&&upto>=1) glaze(F,XA+3,XF-3,15,21,44,3,{warm:.14});
    const P=[]; for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; F.bb(P,x-.35,x+.35,0,top,0,.7,STEEL[k%3]); } add2(H,P,m.beam);
    if(trimOn&&upto>=1) trim(F,XA,XF,HDR-1.6,.6); }
  // back wall of the hall (behind the annex) up to the roof
  if(upto>=1) { bx(XA-.6,XA,0,HDR,-ZO,ZO,m.slab); } }
// slab in the shape of the roof arc above the header, between x0 and x1
function arcSlab(H,x0,x1,mt){ const P=[[-HW+.2,HDR]]; for(let k=0;k<=24;k++){ const z=-HW+.2+(2*HW-.4)*k/24; P.push([z,roofY(z)-.25]); } P.push([HW-.2,HDR]); const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; }
function add2(H,L,mt){ if(L.length) H.add(H.merge(L),mt); }
// curved roof: lapped sheets on the arc, skylight strips, white arch ribs, ridge vents. from/to limit it along X
function roof(H,{x0=XA-1,x1=XF+1,ribs=1,sheets=1,burnt=0,gable=1}={}){ const {m,mesh,bb,bg,at,GEO,shade,pick,BURNT}=H;
  const sk=(u,v)=>!sheets, P=(u,v)=>{ const z=-HW+2*HW*v; return [x0+(x1-x0)*u,roofY(z),z]; }, R=(u,v)=>{ const z=-HW+2*HW*v; return [0,roofY(z)-RCY,z]; };
  if(sheets) loft(H,P,R,Math.max(1,Math.round((x1-x0)/1.9)),40,{cols:burnt?BURNT:ROOF,off:.14,var:.18,mt:m.sheetZ,col:burnt?undefined:(i,j)=>(j===12||j===27)&&i%6<4?shade([110,160,168],.2):shade(pick(ROOF),.18)});
  const L=[]; if(ribs){ for(let x=XA+2;x<=x1;x+=10.6){ if(x<x0-.1) continue; for(let k=0;k<20;k++){ const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za)+.5,za],[x,roofY(zb)+.5,zb],.42,.42,4),burnt?[60,58,56]:[222,226,228]]); } } }
  if(sheets&&!burnt) for(let x=x0+6;x<x1-4;x+=12) L.push([at(GEO(4,1.2,2.4),x,roofY(0)+.9,0),[150,156,160]],[at(GEO(4.4,.2,2.8),x,roofY(0)+1.6,0),[120,126,130]]);
  mesh(L); }
// front gable glazing above the header, back gable clad, and the deep door header box girder at the mouth
function gables(H,{burnt=0,header=1,glass=1}={}){ const {face,skin,bx,m,glaze,trim,mesh,bb,CLAD,BURNT}=H, F=face('x',XF), B=flip(face('x',XA-.6));
  if(header){ bx(XF-6,XF,WALL,HDR,-ZO,ZO,m.slab); skin(F,-ZO,ZO,WALL+.05,HDR-.05,{cols:burnt?BURNT:[[214,218,220],[206,210,212],[222,224,224]]}); if(!burnt){ trim(F,-ZO,ZO,HDR-1.2,.6); const L=[]; F.bb(L,-ZO,ZO,WALL-.6,WALL,0,.9,[96,100,104]); for(let z=-30;z<=30;z+=6) F.bb(L,z-.5,z+.5,WALL-.4,WALL-.2,.2,1.0,[255,226,160]); mesh(L);
    const S=[]; F.bb(S,-10,10,WALL+1.6,WALL+4.6,.1,.3,[44,98,150]); F.bb(S,-8.6,8.6,WALL+2.6,WALL+3.6,.3,.38,[240,244,244]); F.bb(S,-2.6,2.6,WALL+1.9,WALL+4.3,.3,.38,[240,244,244]); mesh(S,m.sign); } }
  // front gable: glazed strips under the arc
  const n=24; if(glass&&!burnt){ for(let k=0;k<n;k++){ const z0=-HW+.8+k*(2*HW-1.6)/n, z1=z0+(2*HW-1.6)/n, t=Math.min(roofY(z0),roofY(z1))-.4; if(t-HDR<1.2) continue; glaze(F,z0+.08,z1-.08,HDR+.1,t,1,Math.max(1,Math.round((t-HDR)/2.4)),{warm:.08,fr:0}); } arcSlab(H,XF-.4,XF,m.black); }
  else if(!glass) { arcSlab(H,XF-.4,XF,m.black); }
  arcSlab(H,XA-.6,XA,m.slab); skin(B,-HW,HW,HDR,roofY(0),{top:z=>roofY(z)-.2,cols:burnt?BURNT:CLAD}); }
// door pylons flanking the mouth: stacked door leaves, team band, obstruction light
function pylons(H,{upto=1,burnt=0}={}){ const {face,skin,bx,m,mesh,bb,trim,CONC,BURNT,shade,pick}=H, top=(HDR+2)*upto;
  for(const s of [-1,1]){ const z0=s>0?ZI:-41.4, z1=s>0?41.4:-ZI; bx(PYL[0],PYL[1],0,top,z0,z1,m.slab); const FX=face('x',PYL[1]), FZ=s>0?face('z',41.4):flip(face('z',-41.4)), cols=burnt?BURNT:[[206,210,212],[214,218,220],[198,202,204]];
    skin(FZ,PYL[0],PYL[1],.05,top-.05,{cols}); 
    // stacked door leaves showing on the front face
    const L=[]; for(let k=0;k<5;k++){ const za=s>0?ZI+.3+k*1.32:-ZI-.3-k*1.32-1.2; FX.bb(L,za,za+1.2,0,Math.min(top,WALL+.4),.05+k*.06,.25+k*.06,burnt?shade(pick(BURNT),.2):k%2?[176,182,186]:[190,196,198]); for(let y=2;y<Math.min(top,WALL);y+=3.4) FX.bb(L,za+.1,za+1.1,y,y+.12,.25+k*.06,.32+k*.06,[120,126,130]); }
    if(upto>=1&&!burnt){ FX.bb(L,s>0?ZI:-ZL,s>0?ZL:-ZI,top-.4,top,0,.5,[226,226,222]); for(let k=0;k<6;k++) FX.bb(L,s>0?ZL-1.8:-ZL+.6,s>0?ZL-.6:-ZL+1.8,1+k*1.6,1.8+k*1.6,.05,.4,k%2?[26,24,20]:[226,168,36]); }
    mesh(L); if(upto>=1&&!burnt){ trim(FX,s>0?ZI:-ZL,s>0?ZL:-ZI,top-2.2,.5); trim(FZ,PYL[0],PYL[1],top-2.2,.5); H.add(new H.THREE.SphereGeometry(.5,8,6),m.lamp,(PYL[0]+PYL[1])/2,top+.5,s*(ZI+ZL)/2); } } }
// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// workshop annex across the back of the hall
function annex(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,unit,glaze,CONC,BURNT}=H, h=13; bx(XB,XA,0,h,-30,30,m.slab);
  for(const s of [-1,1]) skin(s>0?face('z',30):flip(face('z',-30)),XB+.05,XA-.05,.05,h-.05,{tw:2.3,th:1.5,cols:burnt?BURNT:CONC,mt:m.any});
  if(stage<3) return; { const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); skin(fl(face('x',XB)),-29.95,29.95,.05,h-.05,{tw:2.3,th:1.5,cols:burnt?BURNT:CONC,mt:m.any}); } flat(XB,XA,-30,30,h,{p:.7,o:.25}); if(burnt) return; glaze(face('z',30),XB+1,XA-1,7,10,5,2,{warm:.3}); trim(face('z',30),XB,XA,h-.5,.4); unit(-150,h+.12,-18,3,1.2,3.6,2); unit(-150,h+.12,6,3,1.2,3.6,2); }
// control tower: round precast shaft, flared glass cab, catwalk, antennas, rotating radar
function tower(H,{upto=1,burnt=0,cab=1,glass=1}={}){ const {m,mesh,bb,bg,at,GEO,cy,PI,shade,pick,BURNT,THREE,add,merge}=H, [x,z]=TW, top=TCY*upto;
  const [P,R]=rev(x,z,TR,0,TR*.9,top,0,2*PI); H.add(cy(TR*.9-.1,TR-.1,top,16),m.black,x,top/2,z); loft(H,P,R,12,Math.max(1,Math.round(top/1.6)),{cols:burnt?BURNT:[[182,180,172],[192,190,182],[172,170,163],[198,196,188]],off:.12,var:.14,core:0});
  if(!burnt&&upto>=1){ const L=[]; for(let y=6;y<TCY-3;y+=5.2) L.push([at(GEO(.25,1.2,.8),x+TR*.93,y,z+.6),[40,44,48]]); L.push([at(cy(TR*.9+.1,TR*.9+.1,1.2,16),x,TCY-5,z),null]); mesh(L.filter(e=>e[1])); H.add(cy(TR*.9+.12,TR*.9+.12,1.0,16),m.team,x,TCY-5.2,z); }
  if(!cab) return;
  const C=[]; C.push([at(cy(TCR+.4,TR*.9+.2,2.2,16),x,TCY-1.1,z),burnt?[60,58,56]:[176,180,182]],[at(cy(TCR+.8,TCR+.8,.4,16),x,TCY+.2,z),burnt?[56,54,52]:[96,100,104]]);
  for(let i=0;i<10;i++){ const t=(i+.5)/10*2*PI; C.push([at(GEO(.2,5.2,.2),x+Math.cos(t)*(TCR+.25),TCY+3,z+Math.sin(t)*(TCR+.25),0,0,0),burnt?[50,48,46]:[60,64,68]]); }
  C.push([at(cy(TCR+1.0,TCR+.7,.6,16),x,TCY+5.8,z),burnt?[56,54,52]:[206,210,212]],[at(cy(TCR*.6,TCR*.6,.9,12),x,TCY+6.5,z),burnt?[56,54,52]:[150,156,160]]);
  for(let i=0;i<16;i++){ const t=i/16*2*PI; C.push([bg([x+Math.cos(t)*(TCR+.75),TCY+.4,z+Math.sin(t)*(TCR+.75)],[x+Math.cos(t)*(TCR+.75),TCY+1.5,z+Math.sin(t)*(TCR+.75)],.04,.04,3),[226,168,36]]); }
  add(merge(C),m.any);
  if(glass&&!burnt){ const G2=[]; for(let i=0;i<10;i++){ const t0=i/10*2*PI+.04,t1=(i+1)/10*2*PI-.04, a=[x+Math.cos(t0)*TCR,TCY+.45,z+Math.sin(t0)*TCR], b=[x+Math.cos(t1)*TCR,TCY+.45,z+Math.sin(t1)*TCR], c=[x+Math.cos(t1)*(TCR+.7),TCY+5.5,z+Math.sin(t1)*(TCR+.7)], d=[x+Math.cos(t0)*(TCR+.7),TCY+5.5,z+Math.sin(t0)*(TCR+.7)]; const p=[]; quad(p,a,b,c,d,[Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)]); G2.push([geo(THREE,p),i%4===1?[196,160,92]:shade([80,130,142],.3)]); } add(merge(G2),m.pane); add(cy(TCR-.1,TCR-.1,5,10),m.black,x,TCY+3,z); }
  if(!burnt){ const A=[]; A.push([bg([x+1.2,TCY+6.9,z],[x+1.2,TCY+12,z],.08,.03,4),[200,204,206]],[bg([x-1.4,TCY+6.9,z+.6],[x-1.4,TCY+10.5,z+.6],.06,.03,4),[200,204,206]],[at(cy(.35,.4,.8,10),x-.4,TCY+7.4,z-1.2),[110,114,118]],[at(GEO(.4,.6,4.4),x-.4,TCY+8.0,z-1.2,0,.5,0),[214,216,214]]); add(merge(A),m.any); add(new THREE.SphereGeometry(.3,8,6),m.lamp,x+1.2,TCY+12.2,z); } }
// crash and rescue station: three bays facing the runway, hose tower, roof plant
function station(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,mesh,bb,unit,bigdoor,shutter,hazard,glaze,CONC,BURNT}=H, {x0,x1,z0,z1,h}=FS, Z=face('z',z1), X=face('x',x1), cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.5,cols,mt:m.any}, D=[[-33,-27],[-25.5,-19.5],[-18,-12]];
  bx(x0,x1,0,h,z0,z1,m.slab); skin(Z,x0+.05,x1-.05,.05,h-.05,{...PB,holes:D.map(([a,b])=>[a-.7,b+.7,0,5.6])}); skin(X,z0+.05,z1-.05,.05,h-.05,PB);
  if(stage<3) return; backs(H,x0,x1,z0,z1,0,h,PB); flat(x0,x1,z0,z1,h,{p:.6,o:.2}); if(burnt) return;
  D.forEach(([a,b],i)=>{ shutter(Z,a,b,.1,5.0,i===1?[200,64,48]:[200,64,48]); hazard(Z,a-.6,a,0,5.1,0,.4,1); hazard(Z,b,b+.6,0,5.1,0,.4,1); }); Z.bx(x0,x1,5.2,5.6,0,1.2,m.steel); trim(Z,x0,x1,h-.5,.42); trim(X,z0,z1,h-.5,.42);
  const L=[]; L.push(...[]); bx(-11.2,-9.0,h,h+5.5,-41.6,-39.2,m.slab); skin(face('z',-39.2),-11.2,-9.0,h,h+5.4,{tw:1.1,th:1.6,cols}); skin(face('x',-9.0),-41.6,-39.2,h,h+5.4,{tw:1.2,th:1.6,cols}); bx(-11.4,-8.8,h+5.4,h+5.8,-41.8,-39.0,m.dark);
  unit(-30,h+.12,-39.4,2.6,1.1,3.0,1); unit(-22,h+.12,-39.4,2.6,1.1,3.0,1); }
// fuel farm on the near side, in a low bund
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,PI}=H, [x0,x1]=FUEL, z0=37.4, z1=41.6, L=[]; bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,1.0,c,d,burnt?m.rub:m.slab);
  for(const [c,len] of [[-59.5,7.4],[-50.5,7.4]]){ if(burnt){ L.push([at(cy(1.6,1.6,len,16),c,1.3,39.5,.25,0,PI/2-.2),[52,50,48]]); continue; } for(const dx of [-2.6,2.6]) L.push([at(GEO(.4,1.2,3.2),c+dx,.85,39.5),[150,148,142]]); for(let k=0;k<5;k++) L.push([at(cy(1.6,1.6,len/5-.06,18),c-len/2+(k+.5)*len/5,2.55,39.5,0,0,PI/2),shade([228,228,222],.05)]); L.push([at(cy(.3,.3,.6,10),c,4.3,39.5),[120,124,128]],[at(GEO(len,.1,.08),c,2.55,41.12),null]); }
  const T=L.filter(e=>!e[1]).map(e=>e[0]); mesh(L.filter(e=>e[1])); if(T.length) H.add(H.merge(T),m.team); }
// small airside kit on the grass strips: windsock, PAPI, glide slope mast, approach light bar
function airside(H){ const {mesh,bb,bg,at,GEO,cy,m,add,merge,THREE}=H, L=[],Q=[];
  L.push([bg([60,0,40],[60,8,40],.12,.1,6),[214,214,210]]); for(let k=0;k<5;k++) L.push([at(cy(.75-k*.09,.8-k*.09,1.3,10),60+.65+k*1.28,7.6-k*.12,40,0,0,PI2),k%2?[236,236,232]:[226,90,40]]);
  for(let k=0;k<4;k++){ const x=104+k*2.4; L.push([at(GEO(1.4,.8,1.0),x,.6,39.6),[60,62,64]],[at(GEO(.3,.3,.3),x,.2,39.6),[96,100,104]]); Q.push(at(GEO(.9,.3,.1),x,.7,39.05)); }
  L.push([bg([94,0,40.4],[94,11,40.4],.14,.1,6),[214,214,210]],[at(GEO(.6,4,1.6),94,8.6,40.4),[200,204,206]]);
  for(const s of [-1,1]) for(let k=0;k<3;k++){ L.push([at(GEO(.4,1.8,.4),XE-.8,.9,s*(38.8+k*1.0)),[60,62,64]]); Q.push(at(GEO(.3,.3,.5),XE-.6,1.9,s*(38.8+k*1.0))); }
  mesh(L); add(merge(Q),m.lamp); }
const PI2=-Math.PI/2+.08;
// hall interior seen through the mouth: workshop gallery, lights, crane rails
function interior(H){ const {bx,m,mesh,bb,glaze,face,at,GEO}=H, L=[];
  bx(XA,XA+.4,G,24,-ZI,ZI,m.inW); const F=face('x',XA+.4); glaze(F,-30,30,10,14,24,1,{warm:.4}); glaze(F,-30,30,4,7.5,24,1,{warm:.35}); F.bx(-31,31,8.8,9.4,0,2.6,m.steel); for(let z=-30;z<=30;z+=6) bb(L,XA+.4,XA+2.6,9.4,10.4,z-.05,z+.05,[226,168,36]);
  for(const s of [-1,1]) bb(L,XA,XF-6,WALL-2,WALL-1.2,s*(ZI-.4)-.4,s*(ZI-.4)+.4,[226,168,36]);
  for(let x=XA+8;x<XF-8;x+=12) for(const z of [-18,0,18]) bb(L,x-2,x+2,WALL+1.2,WALL+1.5,z-.4,z+.4,[255,236,190]);
  mesh(L); }
// operations block at the foot of the tower, facing the runway
function ops(H,{stage=3,burnt=0}={}){ const {face,skin,flat,trim,bx,m,glaze,pdoor,unit,mesh,bb,CONC,BURNT}=H, x0=-60, x1=-38, z0=-41.4, z1=-34.8, h=9.6, Z=face('z',z1), X=face('x',x1), cols=burnt?BURNT:CONC;
  bx(x0,x1,0,h,z0,z1,m.slab); skin(Z,x0+.05,x1-.05,.05,h-.05,{tw:2.3,th:1.5,cols,mt:m.any,holes:[[-58,-40,5.2,8.2],[-58,-47,1.4,3.6]]}); skin(X,z0+.05,z1-.05,.05,h-.05,{tw:2.3,th:1.5,cols,mt:m.any});
  if(stage<3) return; flat(x0,x1,z0,z1,h,{p:.6,o:.25}); if(burnt) return;
  glaze(Z,-58,-40,5.2,8.2,12,2,{warm:.3}); glaze(Z,-58,-47,1.4,3.6,6,1,{warm:.35}); pdoor(Z,-43.5,[96,104,110],{w:1.8,h:2.8}); trim(Z,x0,x1+.25,h-.45,.42); trim(X,z0,z1,h-.45,.42); unit(-56,h+.12,-38.6,2.6,1.1,2.8,1); }
// runway distance signs and taxi hold signs along the edges
function signs(H){ const {mesh,bb}=H, L=[]; for(let x=XF+40;x<XE-10;x+=36) for(const s of [-1,1]){ const z=s*(ZD-1.6); bb(L,x-.1,x+.1,G,G+.5,z-.6,z+.6,[60,62,64]); bb(L,x-.15,x+.15,G+.5,G+1.5,z-1.2,z+1.2,[24,24,24]); bb(L,x+.15,x+.2,G+.75,G+1.25,z-.5,z+.5,[236,236,232]); }
  for(const s of [-1,1]){ bb(L,XF+6,XF+6.3,G,G+1.6,s*24-1.4,s*24+1.4,[60,62,64]); bb(L,XF+6.3,XF+6.4,G+.5,G+1.5,s*24-1.3,s*24+1.3,[200,40,30]); } mesh(L); }
function sockets(H){ for(const [name,x] of Object.entries(SOCK)){ const g=H.group(x,G,0); g.name=name; } }
// sliding hangar doors: six telescoping leaves each side of the mouth, under the door header. Each leaf is its own
// group (`doorN0`..`doorN5`, `doorS0`..`doorS5`, 0 at the centre line) built closed at group z = 0; the group is
// moved to its stowed place inside the pylon pocket, so the finished model shows the mouth open. The game bakes
// every leaf as a live part and slides it between the two.
const LEAF=ZI/6, LEAFX=k=>XF-1.3-k*.8;
const leafSpan=k=>[k?k*LEAF-.12:0,(k+1)*LEAF+.12];
const leafStow=k=>ZI+.2-leafSpan(k)[0];
function leaf(H,s,k,{stowed=1}={}){ const {group,add,merge,bb,m,GEO,at}=H, g=group(0,0,stowed?s*leafStow(k):0), [a0,b0]=leafSpan(k), a=Math.min(s*a0,s*b0), b=Math.max(s*a0,s*b0), x1=LEAFX(k), x0=x1-.5, top=WALL+.5, L=[];
  g.name=(s>0?'doorN':'doorS')+k; g.userData.part=g.name;
  bb(L,x0,x1,G+.05,top,a,b,k%2?[176,182,186]:[188,194,198]);
  for(let z=a+LEAF/3;z<b-.5;z+=LEAF/3) bb(L,x1,x1+.05,G+1.2,top-.4,z-.05,z+.05,[150,156,160]);
  for(let y=G+3.2;y<WALL-1;y+=3.4) bb(L,x1,x1+.1,y,y+.2,a+.2,b-.2,[128,134,138]);
  for(const z of [a,b-.26]) bb(L,x1,x1+.12,G+.05,top,z,z+.26,[104,110,114]);
  bb(L,x1,x1+.07,G+.05,G+1.3,a+.12,b-.12,[58,62,66]); bb(L,x1,x1+.07,15.2,16.8,a+.6,b-.6,[72,120,132]);
  if(k===0){ const e=s>0?a:b-.5; for(let i=0;i<10;i++) bb(L,x1+.05,x1+.14,G+1.3+i*2.4,G+2.5+i*2.4,e,e+.5,i%2?[24,21,18]:[226,168,36]); }
  for(const z of [a+.9,b-.9]) L.push([at(GEO(.3,.5,.5),x0+.25,G+.3,z),[60,62,64]]);
  add(merge(L),m.any,0,0,0,g); add(GEO(.08,1.1,b-a-.6),m.team,x1+.08,WALL-2.4,(a+b)/2,g); }
function doors(H){ for(const s of [-1,1]) for(let k=0;k<6;k++) leaf(H,s,k); }

registerBuilding({ id:'airport', name:'Airfield', role:'Builds and launches aircraft · 11 × 3 tiles', dist:430, ty:10, span:420, seed:SEED,
build(H){ deck(H); markings(H); walls(H); roof(H); gables(H); pylons(H); doors(H); annex(H); interior(H); ops(H); tower(H); station(H); fuel(H); airside(H); signs(H); sockets(H); },
// 1: piles and ground beams, hall floor and half the runway slab, first stubs of the hall columns, materials, fence posts
build1(H){ const {mesh,bb,at,GEO,shade,pick,m,siteboard,PRIMER,CONC,YEL}=H; H.bx(XA,XF,0,G,-ZO,ZO,m.slab); loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:FLOOR,off:.05,var:.05,stagger:0,core:0}); H.bx(XF,40,0,1.0,-ZD,ZD,m.rub); loft(H,(u,v)=>[XF+(40-XF)*u,1.0,-ZD+2*ZD*v],()=>[0,1,0],14,8,{cols:[[124,120,112],[132,128,120],[116,112,106]],off:.05,var:.1,core:0}); H.bx(40,XE,0,.4,-ZD,ZD,m.rub);
  const L=[]; for(let x=46;x<XE;x+=12) for(const z of [-30,-15,0,15,30]) bb(L,x-.4,x+.4,.4,1.0,z-.4,z+.4,[150,148,142]);
  for(const s of [-1,1]) for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; bb(L,x-.35,x+.35,G,8,s*(ZO-1)-.35,s*(ZO-1)+.35,shade(pick(PRIMER),.15)); }
  for(let k=0;k<12;k++) bb(L,-60+(k%4)*3,-57.6+(k%4)*3,G+.1+(k>>2)*.5,G+.55+(k>>2)*.5,18,20,shade(pick(CONC),.1)); for(let k=0;k<8;k++) bb(L,-60,-40,G+.1+(k>>1)*.3,G+.35+(k>>1)*.3,-20+(k%2)*.4,-19.7+(k%2)*.4,shade(pick(PRIMER),.2));
  H.bx(TW[0]-3.4,TW[0]+3.4,0,1.2,TW[1]-3.4,TW[1]+3.2,m.slab); mesh(L); siteboard(-40,30,G); },
// 2: hall frame and arch ribs in primer, header truss, runway slab laid, tower shaft halfway with its jump form, station frame
build2(H){ const {mesh,bb,bg,at,GEO,shade,pick,m,siteboard,steelframe,scaffold,face,PRIMER,lattice}=H; deck(H); markings(H,{lights:0}); annex(H,{stage:1});
  const L=[]; for(const s of [-1,1]) for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; bb(L,x-.35,x+.35,G,HDR,s*(ZO-1)-.35,s*(ZO-1)+.35,shade(pick(PRIMER),.15)); }
  for(let x=XA+2;x<=XF;x+=10.6) for(let k=0;k<20;k++){ const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za),za],[x,roofY(zb),zb],.4,.4,4),shade(pick(PRIMER),.15)]); }
  for(const s of [-1,1]) L.push([bg([XA,HDR,s*(ZO-1)],[XF,HDR,s*(ZO-1)],.35,.35,4),shade(pick(PRIMER),.15)]);
  lattice(L,[XF-3,WALL+3.5,-ZO],[XF-3,WALL+3.5,ZO],[1,0,0],[0,1,0],3.2,PRIMER[0],.22);
  for(const s of [-1,1]) bb(L,PYL[0],PYL[1],G,18,s>0?ZI:-ZL,s>0?ZL:-ZI,[176,174,168]);
  mesh(L); tower(H,{upto:.55,cab:0}); const J=[]; const [x,z]=TW, y=TCY*.55; for(let i=0;i<8;i++){ const t=i/8*2*Math.PI; J.push([at(GEO(1.2,2.2,2.2),x+Math.cos(t)*(TR+.6),y+.6,z+Math.sin(t)*(TR+.6),0,-t,0),[196,150,92]]); } mesh(J);
  steelframe(FS.x0+.3,FS.x1-.3,FS.z0+.3,FS.z1-.3,FS.h,{nx:4,nz:1,floors:1}); scaffold(face('z',30),XB+.5,XA-.5,10,.3); siteboard(-40,30,G); },
// 3: hall clad but one bay, roof sheeted over the back half, ribs bare at the front, tower cab framed, station closed
build3(H){ const {mesh,siteboard,scaffold,face}=H; deck(H); markings(H); walls(H,{miss:s=>s>0?[-100,-80]:null}); roof(H,{x0:XA-1,x1:-104}); roof(H,{x0:-104,x1:XF+1,sheets:0}); gables(H,{glass:0}); pylons(H,{upto:.75}); annex(H); interior(H);
  ops(H); tower(H,{glass:0}); station(H); fuel(H); scaffold(face('z',ZO),-101,-79,30,.4); siteboard(-40,30,G); sockets(H); },
// 1 destroyed: roof gone with a few bent ribs, walls burnt and ragged, header down on one side, tower snapped, runway cratered
destroyed1(H){ const {mesh,bb,bg,at,GEO,shade,pick,m,scorch,rubble,broken,face,group,BURNT}=H; const cr=[[-20,8,5],[30,-12,6],[88,16,5],[120,-4,4.5],[-50,-14,4]];
  deck(H,{burnt:0,craters:cr,hall:1}); markings(H,{lights:0}); for(const [x,z,r] of cr){ scorch(x-r-2,x+r+2,z-r-2,z+r+2); rubble(x-r,x+r,z-r,z+r,1.4,30,{ember:.1}); H.add(H.cy(r,r*.8,.3,12),m.rub,x,G-.12,z); }
  for(const s of [-1,1]){ const F=s>0?face('z',ZO):flip(face('z',-ZO)); H.bx(XA,XF,0,6,s>0?ZI:-ZO,s>0?ZO:-ZI,m.rub); broken(F,XA,XF,x=>16+9*Math.sin(x*.13+s)+(x>-90?-6:0),{t:.6}); }
  broken(flip(face('x',XA-.6)),-ZO,ZO,z=>22-Math.abs(z)*.2); H.bx(XB,XA,0,6,-30,30,m.rub); broken(face('z',30),XB,XA,x=>9); 
  const L=[]; for(const x of [XA+12.6,XA+33.8,XA+55]){ for(let k=0;k<7;k++){ const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za)-k*1.6,za],[x+k*.4,roofY(zb)-(k+1)*1.6,zb],.42,.42,4),[64,60,56]]); } }
  const hd=group(XF-3,0,0); hd.rotation.x=.0; H.bx(XF-6,XF,G,8,-ZO,-4,m.rub); L.push([at(GEO(6,7,40),XF-3,10,16,0,0,0),[70,66,62]]); hd.rotation.set(0,0,0);
  mesh(L); { const g=group(XF-3,10.8,16); g.rotation.set(.3,0,.06); H.add(GEO(6,7,44),m.rub,0,0,0,g); }
  pylons(H,{upto:.6,burnt:1}); scorch(XA+1,XF-1,-ZI+1,ZI-1); rubble(XA+2,XF-2,-ZI+1,ZI-1,5,520,{ember:.08});
  ops(H,{burnt:1}); tower(H,{upto:.62,burnt:1,cab:0}); { const g=group(TW[0]+6,0,TW[1]+8); g.rotation.set(0,.4,0); const c=H.group(0,-TCY+2.6,0,g); } rubble(TW[0]-4,TW[0]+12,-ZD+1,-26,3,60,{ember:.1});
  const {x0,x1,z0,z1}=FS; H.bx(x0,x1,0,.5,z0,z1,m.rub); broken(face('z',z1),x0,x1,x=>6-Math.abs(x+23)*.25); broken(face('x',x1),z0,z1,z=>5.4); fuel(H,{burnt:1});
  H.add(H.merge([at(GEO(8,.6,.1),-128,8,ZO+.06)]),m.team); },
// 2 destroyed: low walls and heaps where the hall stood, tower stump, craters on the runway
destroyed2(H){ const {m,scorch,rubble,broken,face,at,GEO,bg,mesh}=H; const cr=[[-20,8,5],[30,-12,6],[88,16,5],[120,-4,4.5],[-50,-14,4],[60,4,5]];
  deck(H,{burnt:0,craters:cr,hall:1}); markings(H,{lights:0}); for(const [x,z,r] of cr){ scorch(x-r-2,x+r+2,z-r-2,z+r+2); H.add(H.cy(r,r*.8,.3,12),m.rub,x,G-.12,z); }
  for(const s of [-1,1]){ const F=s>0?face('z',ZO):flip(face('z',-ZO)); H.bx(XA,XF,0,3,s>0?ZI:-ZO,s>0?ZO:-ZI,m.rub); broken(F,XA,XF,x=>5+3*Math.sin(x*.21+s),{t:.6}); }
  rubble(XB+2.5,XF-1,-ZO+1,ZO-1,9,700,{ember:.05}); rubble(FS.x0,FS.x1,FS.z0+.5,FS.z1,2.4,60);
  const L=[]; for(const x of [XA+22,XA+54]) for(let k=0;k<6;k++){ const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,G+8-k*1.1,za*.6],[x+.6,G+8-(k+1)*1.1,zb*.6],.42,.42,4),[64,60,56]]); } mesh(L);
  tower(H,{upto:.18,burnt:1,cab:0}); fuel(H,{burnt:1}); rubble(-60,-38,-41.2,-35,2.4,50); }
}); }
