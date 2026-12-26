// Chinese airfield (cn-airport), 11 × 3 tiles: the same plan as `airport`. Kept: the raised runway running into a huge open hangar with a
// curved roof on arch ribs, door header, two door pylons, slim control tower, rescue station, fuel farm, windsock, and every named part.
// Chinese: the curved roof is lower, grey-green, with a ridge and red ribs, and rises out of a tiled eave with upturned corners; the pylons are
// gate towers with their own tiled roofs; cream walls, red pilasters; roof characters 航空基地 (air base); a terminal hall with a tiled
// roof, red columns and porch carries a square tower with double eaves and the board 航站楼 (terminal).
// Sockets and doors are exactly those of `airport`, all at deck height y = 2.2 on the centre line: empty groups `hangar_park` (x -110),
// `hangar_mouth` (x -70) and `runway_end` (x 147); twelve sliding door leaves `doorN0`..`doorS5`, built closed at group z = 0 and shown stowed.
// Opening 70 m wide, 27 m high to the underside of the header. Footprint 308 × 84 m, bounds centred on x = 0.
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
// ---------- shared by every state (metres). Same footprint, opening and sockets as `airport`: 308 × 84 m (11 : 3). ----------
const XB=-154, XA=-146, XF=-70, XE=154;                    // back of the workshop annex, back wall of the hall, hangar mouth, runway end
const ZI=35, ZO=39.4, ZD=37, ZL=41.4;                       // clear half width inside, outer wall face, runway deck edge, lot edge
const G=2.2, WALL=27, HDR=34;                              // deck top, clear height under the door header, wall top (the tiled eave)
const RUN=7, SK=4.4, SPR=HDR+SK-.2, RISE=8.4;              // tiled eave: depth and height; spring line and rise of the curved roof above it
const VX0=XA+RUN, VX1=XF-RUN;                              // ends of the curved roof
const HW=ZO-RUN+.4, RR=(HW*HW+RISE*RISE)/(2*RISE), RCY=SPR+RISE-RR;   // roof arc
const roofY=z=>RCY+Math.sqrt(Math.max(0,RR*RR-z*z));
const PYL=[XF-9,XF+2.4], PT=36;                            // door pylons either side of the mouth (x range, z ZI..ZL) and their wall top
const TW=[-48,-37], TR=2.35, TCY=46.6, TCR=2.9;            // control tower: position, half width of the shaft, cab floor, half width of the cab
const OPS={x0:-60,x1:-38,z0:-40.4,z1:-35.6,h:9.8};           // terminal hall at the foot of the tower
const FS={x0:-36,x1:-10,z0:-40.6,z1:-36.4,h:7.4};             // crash and rescue station
const HT=[-11.4,-9.2,-40.9,-38.7];                         // its hose tower
const FUEL=[-64,-46];                                      // fuel farm x range on the near side
const SOCK={hangar_park:-110, hangar_mouth:XF, runway_end:XE-7};
const SLAB=[[150,150,146],[158,158,154],[144,144,140]], ASP=[[76,78,80],[82,84,86],[72,74,76],[86,88,90]], FLOOR=[[164,164,160],[172,172,168],[156,156,152]], ROOF=[[96,114,104],[86,104,94],[106,124,113],[78,95,86],[100,119,108]], RIBQ=[132,40,31];
const BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]];
// every tiled roof, shared by all states. Tiles are twice the usual size here because the whole lot is three times as long.
const roofs=C=>{ const g={cols:C.GREEN_TILE}, py=s=>({x0:PYL[0]+.4,x1:PYL[1]-.4,z0:s>0?ZI+.4:-40.8,z1:s>0?40.8:-ZI-.4,y:PT,h:3.8,over:.75,flare:.1,lift:.9,kind:'hip',ax:'x',tw:1.6,th:1.6,rs:1.1,...g}); return {
  hall:{x0:XA,x1:XF,z0:-ZO,z1:ZO,y:HDR,h:SK,run:RUN,over:1.4,lift:1.7,flare:.2,kind:'skirt',tw:2.2,th:2.2,rs:1.6,...g},
  pylN:py(1), pylS:py(-1),
  ops:{x0:OPS.x0,x1:OPS.x1,z0:OPS.z0,z1:OPS.z1,y:OPS.h,h:4.2,over:.95,lift:.9,flare:.1,tg:.42,ins:2.6,kind:'hipgable',ax:'x',tw:1.3,th:1.3,rs:1.0,...g},
  fire:{x0:FS.x0,x1:FS.x1,z0:FS.z0,z1:FS.z1,y:FS.h,h:1.4,run:1.0,over:.8,lift:.6,flare:.1,kind:'skirt',tw:1.2,th:1.2,rs:.9,...g},
  hose:{x0:HT[0],x1:HT[1],z0:HT[2],z1:HT[3],y:FS.h+6,h:1.6,over:.6,lift:.5,flare:.05,kind:'hip',tw:.8,th:.8,rs:.7,...g},
  tier:{x0:TW[0]-TR,x1:TW[0]+TR,z0:TW[1]-TR,z1:TW[1]+TR,y:TCY-3.4,h:2.0,run:.1,over:1.9,lift:.9,flare:.1,kind:'skirt',deck:0,tw:1.1,th:1.1,rs:.9,...g},
  low:{x0:TW[0]-TR,x1:TW[0]+TR,z0:TW[1]-TR,z1:TW[1]+TR,y:24,h:1.7,run:.1,over:1.5,lift:.8,flare:.1,kind:'skirt',deck:0,tw:1.1,th:1.1,rs:.9,...g},
  cab:{x0:TW[0]-TCR,x1:TW[0]+TCR,z0:TW[1]-TCR,z1:TW[1]+TCR,y:TCY+4.8,h:3.8,over:1.4,lift:1.1,flare:.1,kind:'hip',tw:1.1,th:1.1,rs:.9,...g} }; };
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
// the hall: granite plinth, cream stone panels with ribbon glazing, red pilasters. The team band runs between the two window rows
function walls(H,{upto=1,burnt=0,miss=null,glass=1}={}){ const C=CN(H), {face,skin,bx,m,glaze,shade,BURNT}=H, top=HDR*upto;
  for(const s of [-1,1]){ bx(XA,XF,0,top,s>0?ZI:-ZO,s>0?ZO:-ZI,m.slab); const F=s>0?face('z',ZO):flip(face('z',-ZO)), holes=glass&&upto>=1?[[XA+3,XF-10,9,13],[XA+3,XF-10,19,25]]:[], gap=miss&&miss(s), W={tw:2.3,th:1.6,cols:burnt?BURNT:C.CREAM,mt:m.any,holes};
    skin(F,XA,XF,.05,Math.min(4,top),{tw:2.3,th:1.3,cols:burnt?BURNT:C.GRANITE,mt:m.any}); if(top>4) skin(F,XA,gap?gap[0]:XF,4,top-.05,W); if(gap&&top>4) skin(F,gap[1],XF,4,top-.05,W);
    if(burnt) continue; if(glass&&upto>=1){ glaze(F,XA+3,XF-10,9,13,42,2,{warm:.16,fr:0}); glaze(F,XA+3,XF-10,19,25,42,3,{warm:.14,fr:0}); }
    const P=[]; for(let k=0;k<=8;k++){ const x=XA+.8+k*(XF-10-XA-.8)/8; for(let y=0;y<top-1;y+=3.4) F.bb(P,x-.55,x+.55,y+.04,Math.min(top,y+3.4)-.04,0,.8,shade(C.RED[k%4],.12)); }
    if(glass&&upto>=1) for(const [a,b] of [[9,13],[19,25]]){ for(let k=0;k<32;k++) if(k%4) { const x=XA+.8+k*(XF-10-XA-.8)/32; F.bb(P,x-.16,x+.16,a,b,.05,.4,shade(C.RED[0],.12)); } F.bb(P,XA+2,XF-10,b,b+.45,0,.7,shade(C.RED[1],.12)); F.bb(P,XA+2,XF-10,a-.5,a,0,.8,shade([238,228,204],.1)); }
    F.bb(P,XA,XF,4,4.5,0,.6,[196,184,156]); if(upto>=1) for(let k=0;k<38;k++) F.bb(P,XA+2*k+.04,XA+2*k+1.96,HDR-3.4,HDR-2.2,0,.45,shade([[78,100,84],[150,118,60],[70,92,80],[120,36,28]][k%4],.16)); add2(H,P,m.any); if(upto>=1&&!gap) H.trim(F,XA,XF-10,16,.95); }
  if(upto>=1) bx(XA-.6,XA,0,HDR,-ZO,ZO,m.slab); }
// slab in the shape of the roof arc above the spring line, between x0 and x1
function arcSlab(H,x0,x1,mt){ const P=[[-HW+.2,SPR-.4]]; for(let k=0;k<=24;k++){ const z=-HW+.2+(2*HW-.4)*k/24; P.push([z,roofY(z)-.25]); } P.push([HW-.2,SPR-.4]); const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; }
function add2(H,L,mt){ if(L.length) H.add(H.merge(L),mt); }
// curved roof above the tiled eave: lapped grey-green sheets on the arc, skylight strips, red arch ribs, a ridge with curled ends. from/to limit it along X
function roof(H,{x0=VX0-1.2,x1=VX1+1.2,ribs=1,sheets=1,cols=null}={}){ const C=CN(H), {mesh,bg,shade,pick,m}=H;
  const P=(u,v)=>{ const z=-HW+2*HW*v; return [x0+(x1-x0)*u,roofY(z),z]; }, R=(u,v)=>{ const z=-HW+2*HW*v; return [0,roofY(z)-RCY,z]; };
  if(sheets) loft(H,P,R,Math.max(1,Math.round((x1-x0)/1.9)),34,{off:.14,var:.18,mt:m.sheetZ,col:(i,j)=>(j===10||j===23)&&i%6<4?shade([110,160,168],.2):shade(pick(ROOF),.2)});
  const L=[]; if(ribs) for(let x=VX0+.4;x<=VX1+.8;x+=(VX1-VX0-.8)/6){ if(x<x0-.1||x>x1+.1) continue; for(let k=0;k<20;k++){ const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za)+.4,za],[x,roofY(zb)+.4,zb],.45,.45,4),cols?shade(pick(cols),.15):shade(RIBQ,.12)]); } }
  if(sheets){ const q=[66,86,74], lt=[104,126,111], y=roofY(0)+.75; for(let x=x0;x<x1-.1;x+=2.4) C.beam(L,[x+.05,y,0],[Math.min(x1,x+2.4)-.05,y,0],1.1,1.3,shade(q,.2)); for(let x=x0;x<x1-.1;x+=2.4) C.beam(L,[x+.05,y+.85,0],[Math.min(x1,x+2.4)-.05,y+.85,0],.7,.5,shade(lt,.15));
    for(const [x,s] of [[x0,1],[x1,-1]]) if(Math.abs(x-VX0)<2||Math.abs(x-VX1)<2){ C.beam(L,[x,y,0],[x-s*.3,y+2.8,0],1.2,1.3,lt); C.beam(L,[x-s*.3,y+2.5,0],[x+s*1.1,y+3.9,0],1.0,.9,lt); } }
  mesh(L); }
// the deep door header box girder at the mouth, and the glazed front and clad back of the curved roof
function gables(H,{burnt=0,header=1,glass=1,sign=1}={}){ const C=CN(H), {face,skin,bx,m,glaze,mesh,shade,BURNT}=H, F=face('x',VX1), M=face('x',XF), B=flip(face('x',VX0));
  if(header){ bx(XF-6,XF,WALL,HDR,-ZO,ZO,m.slab); skin(M,-ZO,ZO,WALL+.05,HDR-.05,{tw:2.3,th:1.6,cols:burnt?BURNT:C.CREAM,mt:m.any}); if(!burnt){ const L=[]; M.bb(L,-ZO,ZO,WALL-.6,WALL,0,.9,[96,100,104]); for(let z=-30;z<=30;z+=6) M.bb(L,z-.5,z+.5,WALL-.4,WALL-.2,.2,1.0,[255,226,160]);
      // painted beam across the whole mouth, like the lintel of a great gate, with red bosses
      for(let k=0;k<35;k++) M.bb(L,-35+2*k+.05,-35+2*k+1.95,WALL+.5,WALL+2.1,.1,.5,shade([[78,100,84],[150,118,60],[70,92,80],[120,36,28]][k%4],.16)); M.bb(L,-35,35,WALL+2.1,WALL+2.6,.1,.65,shade(C.RED[1],.1)); M.bb(L,-35,35,WALL,WALL+.5,.1,.65,shade(C.RED[1],.1)); for(let k=0;k<=7;k++) M.bb(L,-35+10*k-.6,-35+10*k+.6,WALL,HDR-1.4,.1,.9,shade(C.RED[0],.12)); mesh(L); H.trim(M,-35,35,30.1,.8); } }
  // front of the curved roof: glazed strips under the arc with red mullions, big roof characters before them
  const n=22,R=[]; if(glass&&!burnt){ for(let k=0;k<n;k++){ const z0=-HW+.8+k*(2*HW-1.6)/n, z1=z0+(2*HW-1.6)/n, t=Math.min(roofY(z0),roofY(z1))-.4; if(t-SPR<1.2) continue; glaze(F,z0+.08,z1-.08,SPR+.1,t,2,Math.max(1,Math.round((t-SPR)/2.2)),{warm:.1,fr:0}); F.bb(R,z0-.2,z0+.2,SPR,t,0,.5,shade(C.RED[0],.12)); } for(let k=0;k<20;k++){ const a=-HW+.3+(2*HW-.6)*k/20,b=-HW+.3+(2*HW-.6)*(k+1)/20; R.push([H.bg([VX1+.4,roofY(a)-.5,a],[VX1+.4,roofY(b)-.5,b],.45,.45,4),shade(C.BRASS,.15)]); } mesh(R); }
  arcSlab(H,VX1-.4,VX1,m.black); arcSlab(H,VX0,VX0+.6,m.slab); skin(B,-HW+.4,HW-.4,SPR-.4,roofY(0),{tw:2.3,th:1.6,mt:m.any,top:z=>roofY(z)-.2,cols:burnt?BURNT:C.CREAM});
  if(sign&&glass) C.roofsign(face('x',VX1+3.2),0,SPR-1.6,'航空基地',{size:6.6,q:[226,52,36],back:.7}); }
// gate towers flanking the mouth: they hold the slid-back door leaves. Tiled roof, painted beam, obstruction light
function pylons(H,{upto=1,burnt=0,tiles=1}={}){ const C=CN(H), RF=roofs(C), {face,skin,bx,m,mesh,shade,pick,BURNT}=H, top=PT*upto;
  for(const s of [-1,1]){ const z0=s>0?ZI:-ZL, z1=s>0?ZL:-ZI; bx(PYL[0],PYL[1],0,top,z0,z1,m.slab); const FX=face('x',PYL[1]), FZ=s>0?face('z',ZL):flip(face('z',-ZL)), W={tw:2.3,th:1.6,cols:burnt?BCREAM:C.CREAM,mt:m.any};
    skin(FZ,PYL[0],PYL[1],.05,4,{...W,cols:burnt?BURNT:C.GRANITE}); skin(FZ,PYL[0],PYL[1],4,top-.05,W);
    // stacked door leaves showing on the front face
    const L=[]; for(let k=0;k<5;k++){ const za=s>0?ZI+.3+k*1.32:-ZI-.3-k*1.32-1.2; FX.bb(L,za,za+1.2,0,Math.min(top,WALL+.4),.05+k*.06,.25+k*.06,burnt?shade(pick(BURNT),.2):k%2?C.CREAM[2]:C.CREAM[1]); for(let y=2;y<Math.min(top,WALL);y+=3.4) FX.bb(L,za+.1,za+1.1,y,y+.12,.25+k*.06,.32+k*.06,[150,134,104]); }
    if(upto>=1&&!burnt){ [z0+.35,z1-.35].forEach(z=>{ for(let y=0;y<PT-3.6;y+=3.4) FX.bb(L,z-.35,z+.35,y+.04,Math.min(PT-3.4,y+3.4)-.04,0,.62,shade(C.RED[0],.12)); }); FX.bb(L,z0,z1,PT-6.6,PT-6.0,0,.7,shade(C.RED[1],.1)); C.painted(L,FX,z0,z1,PT-3.4,PT-2.2,.05,.6); C.painted(L,FZ,PYL[0],PYL[1],PT-3.4,PT-2.2,0,.4);
      for(const x of [PYL[0]+1.4,PYL[1]-1.4]) FZ.bb(L,x-.3,x+.3,4,PT-3.4,0,.45,shade(C.RED[0],.12)); FX.bb(L,z0+1.1,z1-1.1,WALL+.6,PT-6.8,.2,.5,[40,34,30]); for(let i=0;i<4;i++) FX.bb(L,z0+1.2+i*1.05,z0+1.9+i*1.05,WALL+.8,PT-6.9,.5,.6,shade(C.RED[2],.1));
      for(let k=0;k<6;k++) FX.bb(L,s>0?ZL-1.8:-ZL+.6,s>0?ZL-.6:-ZL+1.8,1+k*1.6,1.8+k*1.6,.35,.5,k%2?[26,24,20]:[226,168,36]); }
    mesh(L); if(upto>=1&&!burnt){ if(tiles){ const t=C.tileroof(RF[s>0?'pylN':'pylS']).top; H.add(new H.THREE.SphereGeometry(.5,8,6),m.lamp,(PYL[0]+PYL[1])/2,t+1.1,s*(ZI+ZL)/2); } else C.roofframe(RF[s>0?'pylN':'pylS']); } } }
// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// workshop annex across the back of the hall
function annex(H,{stage=3,burnt=0}={}){ const C=CN(H), {face,skin,flat,trim,bx,m,unit,glaze,mesh,shade,BURNT}=H, h=13, W={tw:2.3,th:1.5,cols:burnt?BURNT:C.CREAM,mt:m.any}; bx(XB,XA,0,h,-30,30,m.slab);
  for(const s of [-1,1]) skin(s>0?face('z',30):flip(face('z',-30)),XB+.05,XA-.05,.05,h-.05,W);
  if(stage<3) return; skin(flip(face('x',XB)),-29.95,29.95,.05,h-.05,W); flat(XB,XA,-30,30,h,{p:.7,o:.15}); if(burnt) return;
  const Z=face('z',30),L=[]; glaze(Z,XB+1,XA-1,7,10,5,2,{warm:.3,fr:0}); [XB+1,XB+3,XB+5,XA-1].forEach(x=>Z.bb(L,x-.16,x+.16,6.8,10.2,0,.4,shade(C.RED[0],.1))); [6.6,10].forEach(y=>Z.bb(L,XB+.8,XA-.8,y,y+.35,0,.5,shade(C.RED[1],.1))); mesh(L); trim(Z,XB,XA,h-.5,.4); unit(-150,h+.12,-18,3,1.2,3.6,2); C.solarheater(-150,h+.12,6,{n:4,w:3}); C.solarheater(-150,h+.12,20,{n:4,w:3}); }
// control tower: square stone shaft with red slot windows rising out of the terminal roof, two tiled eaves, glass cab under a tiled roof, radar on the finial
function tower(H,{upto=1,cab=1,glass=1,tiles=1}={}){ const C=CN(H), RF=roofs(C), {m,mesh,bb,bg,at,GEO,cy,shade,skin,glaze,face,bx,add,merge,THREE}=H, [x,z]=TW, top=TCY*upto, r=TR;
  bx(x-r,x+r,0,top,z-r,z+r,m.slab); const FX=face('x',x+r), FZ=face('z',z+r), all=[[FX,z],[FZ,x],[flip(face('x',x-r)),z],[flip(face('z',z-r)),x]], win=upto>=1&&glass;
  all.forEach(([F,c],k)=>{ const hs=win?(k===0?[[c-.8,c+.8,14,23],[c-.8,c+.8,26.4,28.4]]:[[c-.8,c+.8,14,23],[c-.8,c+.8,27,TCY-4]]):[]; skin(F,c-r+.05,c+r-.05,OPS.h-1,top-.05,{tw:1.5,th:1.5,cols:C.CREAM,mt:m.any,holes:hs}); if(win) hs.forEach(([a,b,p,q])=>C.latwin(F,a+.1,b-.1,p+.1,q-.1,{nx:1,ny:Math.max(1,Math.round((q-p)/2))})); });
  if(upto<1) return; const L=[]; [[1,1],[1,-1],[-1,1]].forEach(([a,b])=>bb(L,x+a*r-.3,x+a*r+.3,OPS.h,TCY,z+b*r-.3,z+b*r+.3,shade(C.RED[0],.1))); mesh(L);
  if(tiles){ C.tileroof(RF.low); C.tileroof(RF.tier); } else { C.roofframe(RF.low); C.roofframe(RF.tier); }
  if(tiles&&glass) C.vsign(FX,z,41.4,'航站楼',{size:3.4});
  if(!cab) return; const R=TCR; bx(x-R-.7,x+R+.7,TCY-.3,TCY+.3,z-R-.7,z+R+.7,m.slab); if(glass){ bx(x-R+.1,x+R-.1,TCY+.3,TCY+4.8,z-R+.1,z+R-.1,m.black); [[face('x',x+R),z],[face('z',z+R),x],[flip(face('x',x-R)),z],[flip(face('z',z-R)),x]].forEach(([F,c])=>glaze(F,c-R+.1,c+R-.1,TCY+.5,TCY+4.2,5,2,{warm:.35,fr:0})); }
  const K=[]; [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>{ bb(K,x+a*R-.3,x+a*R+.3,TCY+.3,TCY+4.8,z+b*R-.3,z+b*R+.3,shade(C.RED[0],.1)); }); [[-R-.15,R+.15,R-.15,R+.3],[-R-.15,R+.15,-R-.3,-R+.15]].forEach(([a,b,c,d])=>{ bb(K,x+a,x+b,TCY+4.2,TCY+4.8,z+c,z+d,shade(C.RED[1],.1)); bb(K,x+c,x+d,TCY+4.2,TCY+4.8,z+a,z+b,shade(C.RED[1],.1)); });
  const g=R+.6; [[[-g,g],[g,g]],[[g,g],[g,-g]]].forEach(([p,q])=>{ [.6,1.1].forEach(h=>K.push([bg([x+p[0],TCY+.3+h,z+p[1]],[x+q[0],TCY+.3+h,z+q[1]],.06,.06,4),[214,204,176]])); for(let i=0;i<=5;i++) K.push([bg([x+p[0]+(q[0]-p[0])*i/5,TCY+.3,z+p[1]+(q[1]-p[1])*i/5],[x+p[0]+(q[0]-p[0])*i/5,TCY+1.4,z+p[1]+(q[1]-p[1])*i/5],.06,.06,4),[214,204,176]]); }); mesh(K);
  if(!tiles){ C.roofframe(RF.cab); return; } const y=C.tileroof(RF.cab).top, A=[]; A.push([bg([x,y+1,z],[x,y+3.4,z],.2,.16,6),[110,114,118]],[at(GEO(.4,.7,4.6),x,y+3.6,z,0,.5,0),[224,226,222]],[bg([x-2.6,TCY+3,z-2.6],[x-2.6,60.2,z-2.6],.14,.08,5),[214,218,220]]); add(merge(A),m.any); add(new THREE.SphereGeometry(.32,8,6),m.lamp,x-2.6,60.3,z-2.6); }
// crash and rescue station: three red doors facing the runway under a tiled eave, hose tower, roof plant
function station(H,{stage=3}={}){ const C=CN(H), RF=roofs(C), {face,skin,bx,m,unit,shutter,hazard,mesh,shade}=H, {x0,x1,z0,z1,h}=FS, Z=face('z',z1), X=face('x',x1), PB={tw:2.1,th:1.3,cols:C.CREAM,mt:m.any}, D=[[-33.6,-27.6],[-26,-20],[-18.4,-12.4]];
  bx(x0,x1,0,h,z0,z1,m.slab); skin(Z,x0+.05,x1-.05,.05,h-.05,{...PB,holes:D.map(([a,b])=>[a-.7,b+.7,0,5.6])}); skin(X,z0+.05,z1-.05,.05,h-.05,PB); backs(H,x0,x1,z0,z1,0,h,PB);
  const y=C.tileroof(RF.fire).top; if(stage<3) return;
  D.forEach(([a,b])=>{ shutter(Z,a,b,.1,5.0,[186,52,38]); hazard(Z,a-.6,a,0,5.1,0,.4,1); hazard(Z,b,b+.6,0,5.1,0,.4,1); }); Z.bx(x0,x1,5.2,5.6,0,.9,m.steel);
  bx(HT[0],HT[1],h,h+6,HT[2],HT[3],m.slab); skin(face('z',HT[3]),HT[0],HT[1],h+.8,h+5.9,{...PB,tw:1.1}); skin(face('x',HT[1]),HT[2],HT[3],h+.8,h+5.9,{...PB,tw:1.1}); C.tileroof({...RF.hose,band:0}); C.vsign(face('x',HT[1]),(HT[2]+HT[3])/2,h+5,'消防',{size:1.5});
  unit(-31,y,-38.6,2.6,1.1,1.8,1); C.solarheater(-24,y,-38.5,{turn:-Math.PI/2,n:2,w:2.6}); C.solarheater(-17,y,-38.5,{turn:-Math.PI/2,n:1,w:2.6}); }
// fuel farm on the near side, in a low bund
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,PI}=H, [x0,x1]=FUEL, z0=37.4, z1=41.6, L=[]; bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,1.0,c,d,burnt?m.rub:m.slab);
  for(const [c,len] of [[-59.5,7.4],[-50.5,7.4]]){ if(burnt){ L.push([at(cy(1.6,1.6,len,16),c,1.3,39.5,.25,0,PI/2-.2),[52,50,48]]); continue; } for(const dx of [-2.6,2.6]) L.push([at(GEO(.4,1.2,3.2),c+dx,.85,39.5),[150,148,142]]); for(let k=0;k<5;k++) L.push([at(cy(1.6,1.6,len/5-.06,18),c-len/2+(k+.5)*len/5,2.55,39.5,0,0,PI/2),k===0||k===4?[176,48,36]:shade([228,228,222],.05)]); L.push([at(cy(.3,.3,.6,10),c,4.3,39.5),[120,124,128]],[at(GEO(len,.1,.08),c,2.55,41.12),null]); }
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
  bx(XA,XA+.4,G,24,-ZI,ZI,m.inW); const F=face('x',XA+.4); glaze(F,-30,30,10,14,24,1,{warm:.4}); glaze(F,-30,30,4,7.5,24,1,{warm:.35}); for(let z=-30;z<=30;z+=5) F.bb(L,z-.3,z+.3,G,22,0,.5,[124,36,28]); F.bx(-31,31,8.8,9.4,0,2.6,m.steel); for(let z=-30;z<=30;z+=6) bb(L,XA+.4,XA+2.6,9.4,10.4,z-.05,z+.05,[226,168,36]);
  for(const s of [-1,1]) bb(L,XA,XF-6,WALL-2,WALL-1.2,s*(ZI-.4)-.4,s*(ZI-.4)+.4,[226,168,36]);
  for(let x=XA+8;x<XF-8;x+=12) for(const z of [-18,0,18]) bb(L,x-2,x+2,WALL+1.2,WALL+1.5,z-.4,z+.4,[255,236,190]);
  mesh(L); }
// terminal hall at the foot of the tower, facing the runway: tiled hip-and-gable roof, red window frames, porch on red columns, lanterns
function ops(H,{stage=3,tiles=1}={}){ const C=CN(H), RF=roofs(C), {face,skin,bx,m,mesh}=H, {x0,x1,z0,z1,h}=OPS, Z=face('z',z1), X=face('x',x1), PB={tw:2.1,th:1.3,cols:C.CREAM,mt:m.any}, dc=-43.4;
  bx(x0,x1,0,h,z0,z1,m.slab); const hz=[[-59,-49,3.4,5.6],[-59,-49,6.4,8.4],[dc-1.9,dc+1.9,G,5.8]]; skin(Z,x0+.05,x1-.05,.05,h-.05,{...PB,holes:hz}); skin(X,z0+.05,z1-.05,.05,h-.05,PB); backs(H,x0,x1,z0,z1,0,h,PB);
  if(tiles) C.tileroof(RF.ops); else C.roofframe(RF.ops); if(stage<3) return;
  C.latwin(Z,-58.8,-49.2,3.6,5.4,{nx:7,ny:1}); C.latwin(Z,-58.8,-49.2,6.6,8.2,{nx:7,ny:1}); C.latwin(X,z0+1,z1-1,6.2,8.2,{nx:3,ny:1}); C.reddoors(Z,dc,2.8,3.2,{y0:G});
  C.pent(Z,dc-3.9,dc+3.9,6.0,1.6,{cols:C.GREEN_TILE,h:1.0,tw:1.0,th:1.0,band:1,lift:.6}); C.pillars([-3.2,-1.5,1.5,3.2].map(o=>[dc+o,z1+1.05]),G,6.2,.3); const L=[]; C.painted(L,face('z',z1+.85),dc-3.6,dc+3.6,5.3,5.9,0,.45); mesh(L); C.lanterns(face('z',z1+1.0),[dc-2.35,dc+2.35],4.7,{r:.45,d:.1}); }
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
  bb(L,x0,x1,G+.05,top,a,b,k%2?[176,186,176]:[190,200,188]);
  for(let z=a+LEAF/3;z<b-.5;z+=LEAF/3) bb(L,x1,x1+.05,G+1.2,top-.4,z-.05,z+.05,[150,156,160]);
  for(let y=G+3.2;y<WALL-1;y+=3.4) bb(L,x1,x1+.1,y,y+.2,a+.2,b-.2,[128,134,138]);
  for(const z of [a,b-.26]) bb(L,x1,x1+.12,G+.05,top,z,z+.26,[124,38,30]);
  bb(L,x1,x1+.07,G+.05,G+1.3,a+.12,b-.12,[58,62,66]); bb(L,x1,x1+.07,15.2,16.8,a+.6,b-.6,[72,120,132]);
  if(k===0){ const e=s>0?a:b-.5; for(let i=0;i<10;i++) bb(L,x1+.05,x1+.14,G+1.3+i*2.4,G+2.5+i*2.4,e,e+.5,i%2?[24,21,18]:[226,168,36]); }
  for(const z of [a+.9,b-.9]) L.push([at(GEO(.3,.5,.5),x0+.25,G+.3,z),[60,62,64]]);
  add(merge(L),m.any,0,0,0,g); add(GEO(.08,1.1,b-a-.6),m.team,x1+.08,WALL-2.4,(a+b)/2,g); }
function doors(H){ for(const s of [-1,1]) for(let k=0;k<6;k++) leaf(H,s,k); }

registerBuilding({ id:'cn-airport', name:'Chinese Airfield', role:'Builds and launches aircraft · 11 × 3 tiles', dist:430, ty:10, span:420, seed:SEED,
build(H){ const C=CN(H); deck(H); markings(H); walls(H); C.tileroof(roofs(C).hall); roof(H); gables(H); pylons(H); doors(H); annex(H); interior(H); ops(H); tower(H); station(H); fuel(H); airside(H); signs(H); sockets(H); },
// 1: piles and ground beams, hall floor and half the runway slab, first stubs of the hall columns, materials, fence posts
build1(H){ const C=CN(H), {mesh,bb,at,GEO,shade,pick,m,siteboard,PRIMER,CONC,YEL}=H; H.bx(XA,XF,0,G,-ZO,ZO,m.slab); loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:FLOOR,off:.05,var:.05,stagger:0,core:0}); H.bx(XF,40,0,1.0,-ZD,ZD,m.rub); loft(H,(u,v)=>[XF+(40-XF)*u,1.0,-ZD+2*ZD*v],()=>[0,1,0],14,8,{cols:[[124,120,112],[132,128,120],[116,112,106]],off:.05,var:.1,core:0}); H.bx(40,XE,0,.4,-ZD,ZD,m.rub);
  const L=[]; for(let x=46;x<XE;x+=12) for(const z of [-30,-15,0,15,30]) bb(L,x-.4,x+.4,.4,1.0,z-.4,z+.4,[150,148,142]);
  for(const s of [-1,1]) for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; bb(L,x-.35,x+.35,G,8,s*(ZO-1)-.35,s*(ZO-1)+.35,shade(pick(PRIMER),.15)); }
  for(let k=0;k<12;k++) bb(L,-60+(k%4)*3,-57.6+(k%4)*3,G+.1+(k>>2)*.5,G+.55+(k>>2)*.5,18,20,shade(pick(CONC),.1)); for(let k=0;k<8;k++) bb(L,-60,-40,G+.1+(k>>1)*.3,G+.35+(k>>1)*.3,-20+(k%2)*.4,-19.7+(k%2)*.4,shade(pick(PRIMER),.2));
  H.bx(OPS.x0,OPS.x1,0,G+.1,OPS.z0,OPS.z1,m.slab); H.bx(TW[0]-TR,TW[0]+TR,0,5.6,TW[1]-TR,TW[1]+TR,m.slab);
  // red porch columns and pallets of roof tile waiting on the slab
  for(let i=0;i<4;i++) L.push([at(H.cy(.7,.7,16,10),-34,G+1.5+(i>>1)*1.3,-24+(i%2)*1.6,0,0,Math.PI/2),shade(C.RED[0],.15)]); for(const [x,z] of [[-20,-22],[-15,-22],[-20,-17],[-15,-17],[-104,20],[-99,20],[-94,20]]){ const y=x<XF?G:1; bb(L,x-2,x+2,y,y+.4,z-2,z+2,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-1.9+i*.96,x-1.04+i*.96,y+.4+j*.84,y+1.16+j*.84,z-1.9,z+1.9,shade(pick(C.GREEN_TILE),.25)); } mesh(L); siteboard(-40,30,G); },
// 2: hall frame, bare rafters of the tiled eave and arch ribs above it, header truss, runway slab laid, tower shaft halfway with its jump form
build2(H){ const C=CN(H), RF=roofs(C), {mesh,bb,bg,at,GEO,shade,pick,m,siteboard,steelframe,scaffold,face,PRIMER,lattice}=H; deck(H); markings(H,{lights:0}); annex(H,{stage:1});
  const L=[]; for(const s of [-1,1]) for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; bb(L,x-.4,x+.4,G,HDR,s*(ZO-1)-.4,s*(ZO-1)+.4,shade(pick(PRIMER),.15)); }
  for(const s of [-1,1]) for(const y of [HDR,17]) L.push([bg([XA,y,s*(ZO-1)],[XF,y,s*(ZO-1)],.35,.35,4),shade(pick(PRIMER),.15)]); for(const x of [XA+.6]) for(const y of [HDR]) L.push([bg([x,y,-ZO+1],[x,y,ZO-1],.35,.35,4),shade(pick(PRIMER),.15)]);
  C.roofframe({...RF.hall,deck:0,wood:0}); roof(H,{sheets:0,cols:PRIMER}); for(let k=0;k<=6;k++){ const x=VX0+.4+k*(VX1-VX0-.8)/6; L.push([bg([x,SPR,-HW],[x,SPR,HW],.3,.3,4),shade(pick(PRIMER),.15)]); } for(const z of [-16,0,16]) L.push([bg([VX0,roofY(z)+.2,z],[VX1,roofY(z)+.2,z],.3,.3,4),shade(pick(PRIMER),.15)]);
  lattice(L,[XF-3,WALL+3.5,-ZO],[XF-3,WALL+3.5,ZO],[1,0,0],[0,1,0],3.2,PRIMER[0],.22);
  for(const s of [-1,1]) bb(L,PYL[0],PYL[1],G,18,s>0?ZI:-ZL,s>0?ZL:-ZI,[176,174,168]);
  tower(H,{upto:.55,cab:0}); const [x,z]=TW, y=TCY*.55; for(const [a,b,w,d] of [[1,0,.5,5.4],[-1,0,.5,5.4],[0,1,5.4,.5],[0,-1,5.4,.5]]) L.push([at(GEO(w,2.4,d),x+a*(TR+.3),y+.4,z+b*(TR+.3)),[196,150,92]]); mesh(L);
  steelframe(OPS.x0+.3,OPS.x1-.3,OPS.z0+.3,OPS.z1-.3,OPS.h,{nx:5,nz:1,floors:2}); C.roofframe(RF.ops); C.pillars([-3.2,-1.5,1.5,3.2].map(o=>[-43.4+o,OPS.z1+1.05]),G,6.2,.3);
  steelframe(FS.x0+.3,FS.x1-.3,FS.z0+.3,FS.z1-.3,FS.h,{nx:4,nz:1,floors:1}); scaffold(face('z',30),XB+.5,XA-.5,10,.3); siteboard(-40,30,G); },
// 3: hall clad but one bay, eave tiled at the back and still bare in front, curved roof sheeted over its back half, tower cab framed, station closed
build3(H){ const C=CN(H), RF=roofs(C), {siteboard,scaffold,face}=H, XM=(VX0+VX1)/2-3; deck(H); markings(H); walls(H,{miss:s=>s>0?[-106,-88]:null}); C.roofframe({...RF.hall,deck:0,part:(sd,u,t)=>sd===1||sd===3||(sd===2&&u<.05)}); roof(H,{x1:XM}); roof(H,{x0:XM,sheets:0}); gables(H,{glass:0}); pylons(H,{tiles:0}); annex(H); interior(H);
  ops(H,{tiles:1}); tower(H,{glass:0,tiles:0}); station(H); fuel(H); scaffold(face('z',ZO),-107,-87,30,.4); siteboard(-40,30,G); sockets(H); },
// 1 destroyed: curved roof gone, tiled eave torn and hanging, walls burnt and ragged, header down on one side, tower snapped, runway cratered
destroyed1(H){ const C=CN(H), RF=roofs(C), {mesh,bb,bg,at,GEO,shade,pick,m,scorch,rubble,broken,face,group,BURNT}=H; const cr=[[-20,8,5],[30,-12,6],[88,16,5],[120,-4,4.5],[-50,-14,4]];
  deck(H,{burnt:0,craters:cr,hall:1}); markings(H,{lights:0}); for(const [x,z,r] of cr){ scorch(x-r-2,x+r+2,z-r-2,z+r+2); rubble(x-r,x+r,z-r,z+r,1.4,30,{ember:.1}); H.add(H.cy(r,r*.8,.3,12),m.rub,x,G-.12,z); }
  for(const s of [-1,1]){ const F=s>0?face('z',ZO):flip(face('z',-ZO)); H.bx(XA,XF,0,6,s>0?ZI:-ZO,s>0?ZO:-ZI,m.rub); broken(F,XA,XF,x=>17+7*Math.sin(x*.13+s)+(x>-90?-6:0),{t:.8,w:2,cols:BCREAM}); }
  broken(flip(face('x',XA-.6)),-ZO,ZO,z=>24-Math.abs(z)*.15,{w:2,t:.8,cols:BCREAM}); H.bx(XB,XA,0,6,-30,30,m.rub); broken(face('z',30),XB,XA,x=>9,{cols:BCREAM});
  C.brokenroof({...RF.hall,y:22,h:4,sag:2.4,keep:.42,drop:20});
  const L=[]; // stumps of the arch ribs still standing on the far wall, bent inwards
  for(const x of [XA+14,XA+30,XA+46]) for(let k=0;k<5;k++){ const a=k/5,b=(k+1)/5,p=t=>[x+t*2,20+Math.sin(t*2.4)*9,-ZO+2+t*17]; L.push([bg(p(a),p(b),.5,.5,4),shade([92,46,38],.2)]); } for(const x of [XA+14,XA+30,XA+46]) bb(L,x-.5,x+.5,6,20.6,-ZO+1.2,-ZO+2.4,[74,62,56]);
  H.bx(XF-6,XF,G,8,-ZO,-4,m.rub); { const W={tw:2.1,th:1.4,cols:BCREAM,mt:m.any}; H.skin(face('x',XF),-ZO,-4,G,8,W); H.skin(face('z',-4),XF-6,XF,G,8,W); loft(H,(u,v)=>[XF-6+6*u,8,-ZO+(ZO-4)*v],()=>[0,1,0],3,15,{cols:BCREAM,core:0}); rubble(XF-7,XF+4,-10,-1,3,40); }
  { const g=group(XF-3,10.8,16); g.rotation.set(.3,0,.06); H.add(GEO(6,7,44),m.rub,0,0,0,g); const P=[]; for(let k=0;k<18;k++) bb(P,3,3.4,-1.2,.4,-20+k*2.2,-18.1+k*2.2,shade([[60,72,62],[104,84,48],[96,36,29]][k%3],.25)); H.add(H.merge(P),m.any,0,0,0,g); }
  pylons(H,{upto:.6,burnt:1}); C.brokenroof({...RF.pylN,y:21.4,sag:1.2,keep:.6,drop:4}); C.brokenroof({...RF.pylS,y:21.4,sag:.8,keep:.66,drop:4});
  scorch(XA+1,XF-1,-ZI+1,ZI-1); rubble(XA+2,XF-2,-ZI+1,ZI-1,5,520,{ember:.08}); C.tilefall(XA+4,XF-4,-ZI+2,ZI-2,160,C.GREEN_TILE,3.2);
  // terminal hall: burnt shell with its roof sagging, tower snapped above the first eave
  { const {x0,x1,z0,z1,h}=OPS; H.bx(x0,x1,0,3,z0,z1,m.rub); broken(face('z',z1),x0,x1,x=>7.6-Math.abs(x+52)*.12,{cols:BCREAM}); broken(face('x',x1),z0,z1,z=>7.4,{cols:BCREAM}); C.brokenroof({...RF.ops,y:8.2,h:3.6,sag:.9,keep:.5,drop:8}); C.tilefall(x0+2,x1+3,z1+.6,z1+5,50,C.GREEN_TILE,2.4); [-3.2,-1.5,3.2].forEach((o,i)=>L.push([at(H.cy(.34,.36,[3.6,2.2,3.0][i],10),-43.4+o,G+[1.8,1.1,1.5][i],z1+2.3),[96,36,29]])); }
  { const [x,z]=TW,r=TR; H.bx(x-r+.5,x+r-.5,0,25,z-r+.5,z+r-.5,m.dark); broken(face('x',x+r),z-r,z+r,s=>30-(s-z+r)*.8,{w:1.2,t:.5,cols:BCREAM}); broken(face('z',z+r),x-r,x+r,s=>27+(s-x)*.9,{w:1.2,t:.5,cols:BCREAM}); broken(face('x',x-r+.5),z-r,z+r,s=>26,{w:1.2,cols:BCREAM}); broken(face('z',z-r+.5),x-r,x+r,s=>31,{w:1.2,cols:BCREAM}); C.brokenroof({...RF.low,y:21.4,keep:.6,sag:.6,drop:4});
    C.brokenroof({...RF.cab,x0:-34,x1:-28,z0:-31,z1:-25,y:G+1.6,h:3.2,sag:1.2,keep:.55,drop:3.4}); }
  mesh(L); rubble(TW[0]-4,TW[0]+20,-ZD+1,-24,3,80,{ember:.1});
  const {x0,x1,z0,z1}=FS; H.bx(x0,x1,0,.5,z0,z1,m.rub); broken(face('z',z1),x0,x1,x=>6-Math.abs(x+23)*.25,{cols:BCREAM}); broken(face('x',x1),z0,z1,z=>5.4,{cols:BCREAM}); C.brokenroof({...RF.fire,y:5,h:1.2,sag:.6,keep:.4,drop:5}); fuel(H,{burnt:1});
  H.add(H.merge([at(GEO(8,.6,.1),-128,8,ZO+.06)]),m.team); },
// 2 destroyed: low walls and heaps where the hall stood, tower stump, craters on the runway
destroyed2(H){ const C=CN(H), RF=roofs(C), {m,scorch,rubble,broken,face,at,GEO,bg,mesh}=H; const cr=[[-20,8,5],[30,-12,6],[88,16,5],[120,-4,4.5],[-50,-14,4],[60,4,5]];
  deck(H,{burnt:0,craters:cr,hall:1}); markings(H,{lights:0}); for(const [x,z,r] of cr){ scorch(x-r-2,x+r+2,z-r-2,z+r+2); H.add(H.cy(r,r*.8,.3,12),m.rub,x,G-.12,z); }
  for(const s of [-1,1]){ const F=s>0?face('z',ZO):flip(face('z',-ZO)); H.bx(XA,XF,0,3,s>0?ZI:-ZO,s>0?ZO:-ZI,m.rub); broken(F,XA,XF,x=>5+3*Math.sin(x*.21+s),{t:.8,w:2,cols:BCREAM}); }
  rubble(XB+2.5,XF-1,-ZO+1,ZO-1,9,700,{ember:.05}); rubble(FS.x0,FS.x1,FS.z0+.5,FS.z1,2.4,60);
  const L=[]; for(const x of [XA+22,XA+54]) for(let k=0;k<6;k++){ const p=t=>[x+t*3,G+5.6*Math.sin((t+.12)*2.6),-20+t*26]; L.push([bg(p(k/6),p((k+1)/6),.5,.5,4),[86,48,40]]); } mesh(L);
  { const [x,z]=TW,r=TR; H.bx(x-r+.5,x+r-.5,0,6,z-r+.5,z+r-.5,m.dark); broken(face('x',x+r),z-r,z+r,s=>8.4-(s-z+r)*.4,{w:1.2,cols:BCREAM}); broken(face('z',z+r),x-r,x+r,s=>7+(s-x)*.5,{w:1.2,cols:BCREAM}); }
  C.tilefall(XA+3,XF-3,-ZO+3,ZO-3,200,C.GREEN_TILE,3.4); C.tilefall(OPS.x0,OPS.x1,OPS.z0+.3,OPS.z1,60,C.GREEN_TILE,2.2); C.brokenroof({...RF.pylN,x0:-88,x1:-78,z0:22,z1:30,y:G+2,h:3.2,sag:1.4,keep:.6,drop:3}); C.brokenroof({...RF.pylS,x0:-126,x1:-112,z0:-22,z1:-12,y:G+3,h:3.4,sag:1.6,keep:.55,drop:4}); fuel(H,{burnt:1}); rubble(-60,-38,-41.2,-35,2.4,50); }
}); }
