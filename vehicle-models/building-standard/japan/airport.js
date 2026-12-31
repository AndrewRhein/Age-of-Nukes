// Japanese airfield (jp-airport), 11 × 3 tiles: the same plan as `airport`. Kept: the long raised runway running straight into a huge open hangar, the
// curved roof on white ribs, door header and pylons with the slid-back leaves, annex at the back, control tower, crash and rescue station, fuel
// farm, windsock, PAPI lights and the glide slope mast.
// Japanese: the hangar roof is silver tile with a thick white-lined ridge and smoke vents; a wide undulating gable with a gold line spans the mouth,
// between two white turrets that hold the doors, with the board 空港 (airport); white panels with a dark red line; the tower has a red and white shaft, a white cab and a mast.
// Sockets at deck height y = 2.2 on the centre line: empty groups `hangar_park` (x -110), `hangar_mouth` (x -70) and `runway_end` (x 147).
// The mouth closes with sliding doors: twelve leaf groups `doorN0`..`doorS5` that the game slides. Opening 70 m wide and 27 m high.
{
const SEED=829; let C;                                      // C = the Japanese kit, set in build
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
// ---------- the plan (metres) ----------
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
const SLAB=[[150,150,146],[158,158,154],[144,144,140]], ASP=[[76,78,80],[82,84,86],[72,74,76],[86,88,90]], FLOOR=[[164,164,160],[172,172,168],[156,156,152]];

// raised runway deck with precast edge panels, concrete slabs, hangar floor
function deck(H){ const {face,skin,bx,m}=H, PB={tw:2.3,th:1.1,cols:C.CONCJ,mt:m.any};
  bx(XA,XE,0,G-.03,-ZD,ZD,m.slab); bx(XA,XF,0,G-.03,-ZO,ZO,m.slab); skin(face('z',ZD),XF,XE,.05,G-.05,PB); skin(C.flip(face('z',-ZD)),XF,XE,.05,G-.05,PB); skin(face('x',XE),-ZD,ZD,.05,G-.05,PB);
  const nx=Math.round((XE-XF)/7.5); for(const [a,b,c,n] of [[-ZD,-23,SLAB,3],[-23,23,ASP,10],[23,ZD,SLAB,3]]) loft(H,(u,v)=>[XF+(XE-XF)*u,G,a+(b-a)*v],()=>[0,1,0],nx,n,{cols:c,off:.05,var:.05,stagger:c===ASP?.5:0,coreM:m.dark});
  loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:FLOOR,off:.05,var:.05,stagger:0,coreM:m.dark}); }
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
// the hall: white panels over a dark foot, a long lit window, dark timber-coloured posts, dark red line, tiled eave half way up
function walls(H){ const {face,bx,m,bb,glaze,trim,mesh,shade}=H, top=HDR;
  for(const s of [-1,1]){ bx(XA,XF,0,top,s>0?ZI:-ZO,s>0?ZO:-ZI,m.slab); const F=s>0?face('z',ZO):C.flip(face('z',-ZO)), h=[XA+3,XF-3,19,25], P=[]; C.wall(F,XA,XF,.05,5.4,'dark',{tw:2.3,th:1.75}); C.wall(F,XA,XF,5.4,top-.05,'panel',{tw:2.4,th:2,holes:[h]}); glaze(F,h[0],h[1],19,25,44,3,{warm:.2,fr:0});
    for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; F.bb(P,x-.4,x+.4,0,top,0,.7,shade(C.POST,.1)); } [18.6,25].forEach(y=>F.bb(P,XA,XF,y,y+.4,0,.6,C.WHT)); mesh(P); C.line(F,XA,XF,9.5,{h:1.3,d:.35}); C.hisashi(F,XA-.3,XF-9.4,14,1.7,{h:1.9,tw:1.7,th:1.2,brackets:0,eave:'white'}); trim(F,XA,XF,HDR-1.6,.9); }
  bx(XA-.6,XA,0,HDR,-ZO,ZO,m.slab); }
// slab in the shape of the roof arc above the wall top, between x0 and x1
function arcSlab(H,x0,x1,mt){ const P=[[-HW+.2,HDR]]; for(let k=0;k<=24;k++){ const z=-HW+.2+(2*HW-.4)*k/24; P.push([z,roofY(z)-.25]); } P.push([HW-.2,HDR]); const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; }
// curved roof of silver tiles on white ribs, thick white-lined ridge with three raised smoke vents
function roof(H){ const {m,mesh,bb,bg,shade,pick}=H, x0=XA-1, x1=XF+1, L=[], KW=C.KAWARA, n=Math.round((x1-x0)/1.5);
  loft(H,(u,v)=>{ const z=-HW+2*HW*v; return [x0+(x1-x0)*u,roofY(z),z]; },(u,v)=>{ const z=-HW+2*HW*v; return [0,roofY(z)-RCY,z]; },n,46,{off:.14,mt:m.any,stagger:0,k:.05,col:(i,j)=>shade(pick(KW),.16)});
  for(let i=1;i<n;i+=1){ const x=x0+(x1-x0)*i/n; for(let k=0;k<20;k++){ const za=-HW+2*HW*k/20,zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za)+.22,za],[x,roofY(zb)+.22,zb],.2,.2,4),shade(KW[k%KW.length],.1)]); } }
  for(let x=XA+2;x<=x1;x+=14.4) for(let k=0;k<20;k++){ const za=-HW+2*HW*k/20,zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za)+.5,za],[x,roofY(zb)+.5,zb],.55,.55,4),[236,238,234]]); }
  const y=roofY(0); for(let k=0;k<24;k++){ const a=x0+(x1-x0)*k/24+.05,b=x0+(x1-x0)*(k+1)/24-.05; bb(L,a,b,y,y+.7,-1.3,1.3,[236,238,234]); bb(L,a,b,y+.7,y+2,-1,1,shade(pick(KW),.1)); bb(L,a,b,y+2,y+2.6,-1.4,1.4,shade(KW[0],.1)); } for(const s of [-1,1]) for(let k=0;k<20;k++) bb(L,x0+(x1-x0)*k/20+.05,x0+(x1-x0)*(k+1)/20-.05,HDR-.5,HDR+.5,s*HW-.5,s*HW+.5,[236,238,234]); mesh(L);
  [-132,-112,-92].forEach(x=>C.koshiyane(x,0,y+1.4,10,6,{h:2.6,ax:'x'})); }
// front: white arc wall, dark timber header, and over the mouth a wide undulating gable between two turrets, with the board
function gables(H){ const {face,bx,m,glaze,trim,mesh,bb,shade}=H, F=face('x',XF), B=C.flip(face('x',XA-.6)), L=[], Q=[];
  bx(XF-6,XF,WALL,HDR,-ZO,ZO,m.slab); C.wall(F,-ZI,ZI,WALL+.05,HDR,'panel',{tw:2.4,th:1.7}); F.bb(L,-ZI,ZI,WALL-.6,WALL+.7,0,1.2,shade(C.POST,.1)); for(let z=-30;z<=30;z+=7.5) F.bb(L,z-.4,z+.4,WALL+.7,HDR,0,.8,shade(C.POST,.1)); for(let z=-30;z<=30;z+=6) F.bb(Q,z-.6,z+.6,WALL-.75,WALL-.5,.2,1.0,[255,226,160]); trim(F,-ZI,ZI,HDR-2.6,.8);
  arcSlab(H,XF-.4,XF,m.black); C.wall(F,-HW,HW,HDR,roofY(0),'panel',{tw:2.4,th:1.6,top:z=>roofY(z)-.2}); arcSlab(H,XA-.6,XA,m.slab); C.wall(B,-HW,HW,0,roofY(0),'panel',{tw:2.4,th:2,top:z=>roofY(z)-.2});
  mesh(L); mesh(Q,m.sign); C.karahafu(face('x',XF),-35.6,35.6,KY,KH,{d:KD,back:3,k:4.6,front:'wood',gold:1,band:0,cols:C.KURO}); C.hsign(face('x',XF+KD+.3),0,KY+5.2,'空港',{size:7.6,style:'white',d:.7}); }
const KY=33, KH=16, KD=8;                              // undulating gable: eave, rise, how far it stands out
// door pylons flanking the mouth as two white turrets under tiled hats: granite foot, slit windows, stacked door leaves
function pylons(H){ const {face,bx,m,mesh,bb,trim,shade}=H, top=37.5;
  for(const s of [-1,1]){ const z0=s>0?ZI:-ZL, z1=s>0?ZL:-ZI, FX=face('x',PYL[1]), FZ=s>0?face('z',ZL):C.flip(face('z',-ZL)), L=[]; bx(PYL[0],PYL[1],0,top,z0,z1,m.slab); C.wall(FZ,PYL[0],PYL[1],.05,11,'stone',{tw:2.4,th:1.5}); C.wall(FZ,PYL[0],PYL[1],11,16,'yaki',{tw:1.1,th:2.5}); C.wall(FZ,PYL[0],PYL[1],16,top,'plaster',{tw:2,th:2}); for(const y of [21,28]) for(const x of [-76.4,-73.3,-70.2]) FZ.bb(L,x-.8,x+.8,y,y+3,.05,.4,shade(C.POST,.1)); C.tileroof({x0:PYL[0]+.4,x1:PYL[1]-.4,z0:z0+.7,z1:z1-.7,y:top,h:4.6,over:1.1,kind:'irimoya',ax:'x',gable:'white',tw:1.3,th:1.1,band:0}); C.wall(C.flip(face('x',PYL[0])),s>0?ZO:-ZL,s>0?ZL:-ZO,.05,top,'panel',{});
    for(let k=0;k<5;k++){ const za=s>0?ZI+.3+k*1.32:-ZI-.3-k*1.32-1.2; FX.bb(L,za,za+1.2,0,top-3,.05+k*.06,.25+k*.06,k%2?[206,210,210]:[222,226,224]); FX.bb(L,za+.05,za+1.15,8,9.3,.2+k*.06,.33+k*.06,[176,40,36]); for(let y=2;y<top-4;y+=3.4) FX.bb(L,za+.1,za+1.1,y,y+.12,.25+k*.06,.32+k*.06,[120,126,130]); }
    FX.bb(L,z0,z1,top-3,top,0,.7,C.WHT); for(let k=0;k<6;k++) FX.bb(L,s>0?ZL-1.8:-ZL+.6,s>0?ZL-.6:-ZL+1.8,1+k*1.6,1.8+k*1.6,.05,.4,k%2?[26,24,20]:[226,168,36]); mesh(L); trim(FX,z0,z1,top-1.4,.9); trim(FZ,PYL[0],PYL[1],top-1.4,.9); H.add(new H.THREE.SphereGeometry(.5,8,6),m.lamp,PYL[1]-1,top+5.6,s*(ZI+ZL)/2); H.add(H.cy(.14,.14,4,6),m.steel,PYL[1]-1,top+3.6,s*(ZI+ZL)/2); } }
// terminal annex across the back: white panels, long windows, air conditioners and tanks
function annex(H){ const {face,flat,trim,bx,m}=H, h=13, y=h+.12; bx(XB,XA,0,h,-30,30,m.slab); const B=C.flip(face('x',XB)), hs=C.mado(B,C.spread(-29,29,9),[3.4,9.4],5,2.2,{warm:.3}); C.wall(B,-30,30,.05,h,'panel',{holes:hs});
  for(const s of [-1,1]){ const F=s>0?face('z',30):C.flip(face('z',-30)), w=C.mado(F,[-150],[3.4,9.4],5.4,2.4,{warm:.3}); C.wall(F,XB,XA,.05,h,'panel',{holes:w}); } flat(XB,XA,-30,30,h,{p:.7,o:.25}); trim(face('z',30),XB,XA,h-.7,.5); C.line(B,-30,30,6.5,{h:.6}); C.watertank(-150,y,22,{w:4.4,d:3.6,h:2.8,leg:1.8}); C.watertank(-150,y,16,{w:4.4,d:3.6,h:2.8,leg:1.8}); C.acroof(-150,y,-10,7,{k:2}); }
// control tower: round concrete shaft with red and white upper half, white cab, red and white mast
function tower(H){ const {m,mesh,bb,bg,at,GEO,cy,PI,shade,THREE,add,merge}=H, [x,z]=TW, S=[], A=[];
  const [P,R]=rev(x,z,TR,0,TR*.9,TCY,0,2*PI); add(cy(TR*.9-.1,TR-.1,TCY,16),m.black,x,TCY/2,z); loft(H,P,R,12,30,{off:.12,core:0,col:(i,j)=>j>14&&j<28&&j!==25?((j-15)>>1)%2?[236,234,226]:C.ORANGE:shade(C.CONCJ[(i*3+j*5)%C.CONCJ.length],.12)}); for(let y=6;y<TCY-3;y+=5.2) bb(S,x+TR*.8,x+TR+.2,y,y+1.6,z+.1,z+1.1,[40,44,48]); add(cy(TR*.9+.25,TR*.9+.25,1.3,16),m.team,x,TCY-7.4,z);
  S.push([at(cy(TCR+.7,TR*.9+.2,2.6,16),x,TCY-1.3,z),[226,228,226]],[at(cy(TCR+1.1,TCR+1.1,.6,16),x,TCY+.2,z),[236,238,234]]); for(let i=0;i<10;i++){ const t=(i+.5)/10*2*PI; S.push([at(GEO(.2,5.2,.2),x+Math.cos(t)*(TCR+.25),TCY+3,z+Math.sin(t)*(TCR+.25)),[60,64,68]]); } S.push([at(cy(TCR+1.4,TCR+.9,1,16),x,TCY+6,z),[236,238,234]],[at(cy(TCR*.75,TCR*.9,.9,12),x,TCY+6.9,z),[206,210,210]]); for(let i=0;i<16;i++){ const t=i/16*2*PI; S.push([bg([x+Math.cos(t)*(TCR+1),TCY+.4,z+Math.sin(t)*(TCR+1)],[x+Math.cos(t)*(TCR+1),TCY+1.5,z+Math.sin(t)*(TCR+1)],.05,.05,3),[236,238,234]]); }
  const G2=[]; for(let i=0;i<10;i++){ const t0=i/10*2*PI+.04,t1=(i+1)/10*2*PI-.04,q=(t,r,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r],p=[]; quad(p,q(t0,TCR,TCY+.45),q(t1,TCR,TCY+.45),q(t1,TCR+.7,TCY+5.5),q(t0,TCR+.7,TCY+5.5),[Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)]); G2.push([geo(THREE,p),i%4===1?[196,160,92]:shade([80,130,142],.3)]); } add(merge(G2),m.pane); add(cy(TCR-.1,TCR-.1,5,10),m.black,x,TCY+3,z);
  for(let k=0;k<5;k++) S.push([at(cy(.62-.1*k,.7-.1*k,1.5,8),x,TCY+7.9+k*1.5,z),k%2?[238,236,228]:C.ORANGE]); S.push([at(GEO(.4,.8,4.8),x-1.6,TCY+8.2,z-1.6,0,.5,0),[214,216,214]],[at(cy(.35,.4,.9,10),x-1.6,TCY+7.6,z-1.6),[110,114,118]]); mesh(S); add(new THREE.SphereGeometry(.4,8,6),m.lamp,x,TCY+15,z); }
// crash and rescue station: white panels, three dark red doors under a tiled eave, hose tower with a tiled hat
function station(H){ const {face,flat,trim,bx,m,mesh,bb,shutter,hazard,shade}=H, {x0,x1,z0,z1,h}=FS, Z=face('z',z1), X=face('x',x1), D=[[-33,-27],[-25.5,-19.5],[-18,-12]];
  bx(x0,x1,0,h,z0,z1,m.slab); C.wall(Z,x0,x1,.05,h,'panel',{holes:D.map(([a,b])=>[a-.7,b+.7,0,5.6])}); C.wall(X,z0,z1,.05,h,'panel',{}); C.wall(C.flip(face('z',z0)),x0,x1,.05,h,'panel',{}); C.wall(C.flip(face('x',x0)),z0,z1,.05,h,'panel',{}); flat(x0,x1,z0,z1,h,{p:.6,o:.2});
  D.forEach(([a,b])=>{ shutter(Z,a,b,.1,5,[176,44,38]); hazard(Z,a-.6,a,0,5.1,0,.4,1); hazard(Z,b,b+.6,0,5.1,0,.4,1); }); C.hisashi(Z,x0-.2,x1+.2,5.3,2,{h:1.3,tw:1.3,th:.9,brackets:0,eave:'white'}); trim(Z,x0,x1,h-.4,.5); trim(X,z0,z1,h-.4,.5);
  const o={x0:-14,x1:-10.6,z0:-41,z1:-37.6}; bx(o.x0,o.x1,h,h+5.6,o.z0,o.z1,m.slab); [face('z',o.z1),face('x',o.x1),C.flip(face('z',o.z0)),C.flip(face('x',o.x0))].forEach((F,i)=>C.wall(F,i%2?o.z0:o.x0,i%2?o.z1:o.x1,h,h+5.6,'panel',{})); C.tileroof({...o,y:h+5.6,h:1.9,over:.7,kind:'hip',tw:.9,th:.8,band:0}); C.watertank(-31,h+.12,-39,{w:3.2,d:2.6}); C.acroof(-22.5,h+.12,-39,4,{ax:'x',k:1.7}); }
// fuel farm on the near side, in a low bund
function fuel(H){ const {bx,m,mesh,at,cy,GEO,shade,PI}=H, [x0,x1]=FUEL, z0=37.4, z1=41.6, L=[]; bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,1.0,c,d,m.slab);
  for(const [c,len] of [[-59.5,7.4],[-50.5,7.4]]){ for(const dx of [-2.6,2.6]) L.push([at(GEO(.4,1.2,3.2),c+dx,.85,39.5),[150,148,142]]); for(let k=0;k<5;k++) L.push([at(cy(1.6,1.6,len/5-.06,18),c-len/2+(k+.5)*len/5,2.55,39.5,0,0,PI/2),k===1?[176,40,36]:shade([232,232,226],.05)]); L.push([at(cy(.3,.3,.6,10),c,4.3,39.5),[120,124,128]],[at(GEO(len,.1,.08),c,2.55,41.12),null]); }
  const T=L.filter(e=>!e[1]).map(e=>e[0]); mesh(L.filter(e=>e[1])); if(T.length) H.add(H.merge(T),m.team); }
// small airside kit on the grass strips: windsock, PAPI, glide slope mast, approach light bar
function airside(H){ const {mesh,bb,bg,at,GEO,cy,m,add,merge,THREE}=H, L=[],Q=[];
  L.push([bg([60,0,40],[60,8,40],.12,.1,6),[214,214,210]]); for(let k=0;k<5;k++) L.push([at(cy(.75-k*.09,.8-k*.09,1.3,10),60+.65+k*1.28,7.6-k*.12,40,0,0,PI2),k%2?[236,236,232]:[226,90,40]]);
  for(let k=0;k<4;k++){ const x=104+k*2.4; L.push([at(GEO(1.4,.8,1.0),x,.6,39.6),[60,62,64]],[at(GEO(.3,.3,.3),x,.2,39.6),[96,100,104]]); Q.push(at(GEO(.9,.3,.1),x,.7,39.05)); }
  L.push([bg([94,0,40.4],[94,6,40.4],.2,.18,6),[236,236,230]],[bg([94,6,40.4],[94,8.5,40.4],.2,.18,6),C.ORANGE],[bg([94,8.5,40.4],[94,11,40.4],.2,.18,6),[236,236,230]],[at(GEO(.6,4,1.6),94,8.6,40.4),[200,204,206]]);
  for(const s of [-1,1]) for(let k=0;k<3;k++){ L.push([at(GEO(.4,1.8,.4),XE-.8,.9,s*(38.8+k*1.0)),[60,62,64]]); Q.push(at(GEO(.3,.3,.5),XE-.6,1.9,s*(38.8+k*1.0))); }
  mesh(L); add(merge(Q),m.lamp); }
const PI2=-Math.PI/2+.08;
// hall interior seen through the mouth: workshop gallery, lights, crane rails
function interior(H){ const {bx,m,mesh,bb,glaze,face,at,GEO}=H, L=[];
  bx(XA,XA+.4,G,24,-ZI,ZI,m.inW); const F=face('x',XA+.4); glaze(F,-30,30,10,14,24,1,{warm:.4}); glaze(F,-30,30,4,7.5,24,1,{warm:.35}); F.bx(-31,31,8.8,9.4,0,2.6,m.steel); for(let z=-30;z<=30;z+=6) bb(L,XA+.4,XA+2.6,9.4,10.4,z-.05,z+.05,[226,168,36]);
  for(const s of [-1,1]) bb(L,XA,XF-6,WALL-2,WALL-1.2,s*(ZI-.4)-.4,s*(ZI-.4)+.4,[226,168,36]);
  for(let x=XA+8;x<XF-8;x+=12) for(const z of [-18,0,18]) bb(L,x-2,x+2,WALL+1.2,WALL+1.5,z-.4,z+.4,[255,236,190]);
  mesh(L); }
// operations block at the foot of the tower: white panels, long windows behind timber lattice, thin tiled eave
function ops(H){ const {face,bx,m}=H, x0=-60, x1=-38, z0=-41.4, z1=-34.8, h=9.2, Z=face('z',z1), X=face('x',x1);
  bx(x0,x1,0,h,z0,z1,m.slab); const a=C.koshi(Z,-58,-40,5.4,7.9,{warm:.4,step:1}), b=C.koshi(Z,-58,-47,1.4,3.8,{warm:.5,step:1}), d=C.shoji(Z,-45,-42,.1,3.2,{n:2}); C.wall(Z,x0,x1,.05,h,'panel',{holes:[a,b,d]}); C.wall(X,z0,z1,.05,h,'panel',{}); C.wall(C.flip(face('z',z0)),x0,x1,.05,h,'panel',{}); C.wall(C.flip(face('x',x0)),z0,z1,.05,h,'panel',{}); const y=C.tileroof({x0:x0+.6,x1,z0:z0+.7,z1,y:h,h:1.1,run:1,over:.7,kind:'skirt',tw:1.1,th:.8}).top; C.acroof(-56,y,-38.2,3,{ax:'x',k:1.6}); }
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
  bb(L,x0,x1,G+.05,top,a,b,k%2?[214,218,216]:[226,229,227]);
  for(let z=a+LEAF/3;z<b-.5;z+=LEAF/3) bb(L,x1,x1+.05,G+1.2,top-.4,z-.05,z+.05,[150,156,160]);
  for(let y=G+3.2;y<WALL-1;y+=3.4) bb(L,x1,x1+.1,y,y+.2,a+.2,b-.2,[128,134,138]);
  for(const z of [a,b-.26]) bb(L,x1,x1+.12,G+.05,top,z,z+.26,[104,110,114]);
  bb(L,x1,x1+.07,G+.05,G+1.3,a+.12,b-.12,[58,62,66]); bb(L,x1,x1+.07,15.2,16.8,a+.6,b-.6,[72,120,132]); bb(L,x1,x1+.08,8,9.3,a+.3,b-.3,[176,40,36]);
  if(k===0){ const e=s>0?a:b-.5; for(let i=0;i<10;i++) bb(L,x1+.05,x1+.14,G+1.3+i*2.4,G+2.5+i*2.4,e,e+.5,i%2?[24,21,18]:[226,168,36]); }
  for(const z of [a+.9,b-.9]) L.push([at(GEO(.3,.5,.5),x0+.25,G+.3,z),[60,62,64]]);
  add(merge(L),m.any,0,0,0,g); add(GEO(.08,1.1,b-a-.6),m.team,x1+.08,WALL-2.4,(a+b)/2,g); }
function doors(H){ for(const s of [-1,1]) for(let k=0;k<6;k++) leaf(H,s,k); }

registerBuilding({ id:'jp-airport', name:'Japanese Airfield', role:'Builds and launches aircraft · 11 × 3 tiles', dist:430, ty:10, span:420, seed:SEED,
build(H){ C=JP(H); deck(H); markings(H); walls(H); roof(H); gables(H); pylons(H); doors(H); annex(H); interior(H); ops(H); tower(H); station(H); fuel(H); airside(H); signs(H); sockets(H); }});
}
