// Mountain Terrace Flats (cn-flats-terrace), 4 × 4 tiles: the Chinese counterpart of the Terrace Apartments on the same plan.
// Kept: a tall and a low block either side of the lift core, stepping back one bay a floor so every flat has a planted terrace.
// Chinese: hill-city housing of the Chongqing kind in white panels, a small tiled eave under every terrace, dark red timber screens, a curved
// tile roof on the tall block and on the lift tower, a red columned roof pavilion, solar water heaters, and a paifang gate in the slot between.
{
// fallen roof tiles lying on a rubble heap: height follows the dome of the heap
const tileheap=(H,C,x0,x1,z0,z1,n,cols,h)=>{ const {R,J,PI,at,GEO,THREE,shade,pick,mesh}=H,L=[],q=C.BURNTILE(cols).concat(cols,cols); for(let i=0;i<n;i++){ const u=R(),v=R(),g=R()<.5?new THREE.CylinderGeometry(.3,.32,1,5,1,false,-PI/2,PI):GEO(.9,1,.09); L.push([at(g,x0+.6+(x1-x0-1.2)*u,.16+h*.8*Math.sin(PI*u)*Math.sin(PI*v),z0+.6+(z1-z0-1.2)*v,PI/2+J(.7),J(1),R()*6),shade(pick(q),.3)]); } mesh(L); };
// ---------- shared by every state (metres) ----------
const X0=-20, XE=20, Z0=-20, ZE=20, G=4.2, FH=3.3, SX=3.0, SZ=3.2;
const Y=k=>k?G+(k-1)*FH:0, H_=k=>k?FH:G;                       // floor k: base and height
const x1=k=>XE-SX*k;                                             // floor k: sunlit edge, one bay back per floor
// two stepped blocks either side of the core: the tall one steps only to the sun, the low one also to the street
const BL=[{z0:-20,z1:k=>-3.2,n:10},{z0:3.2,z1:k=>ZE-SZ*Math.floor(k/2),n:7}];
const TOP=Y(10), TOPB=Y(7);                                      // roofs of the two blocks
const KX0=-20, KX1=-9.4, KZ0=-3.2, KZ1=3.2, KE=TOP+8.4;          // stair and lift core between them
const LX1=16.4;                                                  // glass lobby in the slot, set back from the sunlit edge
const SAND=[[230,231,226],[236,236,231],[221,222,217],[240,240,236],[226,226,220]];
const WOODS=[[122,46,34],[110,40,30],[134,54,40],[116,44,34]], DECK=[[150,112,78],[138,102,72],[160,122,86]];
const BURNTW=[[104,100,94],[86,82,78],[118,112,106],[70,66,62]];
const STL=[64,70,74], DK=[52,60,66], LT=[255,226,160];
const flip=F=>({neg:1,ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// the three curved roofs, one place for every state
const roofs=C=>({tall:{x0:X0,x1:x1(9),z0:Z0,z1:-3.2,y:TOP,h:4.6,over:1,lift:.9,kind:'hipgable',ax:'z',cols:C.GREY_TILE,tw:.9,th:.95,band:1},
  core:{x0:KX0,x1:KX1,z0:KZ0,z1:KZ1,y:KE,h:3.0,over:.95,lift:.8,kind:'hipgable',ax:'x',cols:C.GREY_TILE,tw:.75,th:.8,band:1},
  pav:{x0:-10,x1:.6,z0:5.4,z1:10,y:TOPB+3.4,h:2.0,over:.8,lift:.6,kind:'hipgable',ax:'x',cols:C.GREY_TILE,tw:.65,th:.7,band:0}});
function kit(H){ const C=CN(H), RF=roofs(C);
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,bush}=H;
  const pre={tw:2.3,th:1.5,cols:SAND,mt:m.any};
  const L=[],Q=[],I=[],W=[],B=[];   // pale trims, lamps, dark steel, timber, planting
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.24,0,.6,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.54,LT); };
  // timber slat panel: vertical boards with dark gaps
  const slats=(F,s0,s1,y0,y1,d=.12)=>{ F.bx(s0,s1,y0,y1,0,d,m.black); for(let s=s0+.04;s<s1-.05;s+=.2) F.bb(W,s,s+.15,y0+.04,y1-.04,d,d+.1,shade(pick(WOODS),.22)); };
  // one storey of a sunlit or street face: flats of 6.3 m with a glass slider, a slat panel and a precast pier
  const storey=(F,s0,s1,y,h,{warm=.18,glass=1}={})=>{ const n=Math.max(1,Math.round((s1-s0)/6.3)),u=(s1-s0)/n,holes=[];
    for(let i=0;i<n;i++){ const a=s0+i*u; if(glass){ glaze(F,a+.7,a+4.5,y+.25,y+h-.6,4,1,{warm,fr:0}); holes.push([a+.6,a+4.6,y+.15,y+h-.5]); F.bb(L,a+.6,a+4.6,y+h-.62,y+h-.48,0,.3,[220,222,220]); }
      else { F.bx(a+.6,a+4.6,y+.15,y+h-.5,0,.1,m.black); holes.push([a+.6,a+4.6,y+.15,y+h-.5]); }
      slats(F,a+4.75,a+u-.75,y+.15,y+h-.5); holes.push([a+4.7,a+u-.7,y+.1,y+h-.45]); }
    skin(F,s0+.05,s1-.05,y+.05,y+h-.05,{...pre,th:h/2,holes}); };
  // a plain storey for the back and the far end: punched ribbon windows
  const backstorey=(F,s0,s1,y,h)=>{ const n=Math.max(1,Math.round((s1-s0)/3.2)),u=(s1-s0)/n,holes=[]; for(let i=0;i<n;i++){ const s=s0+(i+.5)*u; glaze(F,s-.9,s+.9,y+.9,y+h-.7,2,1,{warm:.12,fr:0}); holes.push([s-1,s+1,y+.8,y+h-.6]); } skin(F,s0+.05,s1-.05,y+.05,y+h-.05,{...pre,th:h/2,holes}); };
  // slab edge: pale fascia band, drip, optional team band
  const fascia=(F,s0,s1,y,team=0)=>{ const n=Math.max(1,Math.round((s1-s0)/2.4)),e=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*e+.03,s0+(i+1)*e-.03,y-.55,y+.05,0,.42,shade(pick(SAND),.1)); F.bx(s0,s1,y-.5,y,0,.36,m.black); F.bb(L,s0,s1,y-.62,y-.55,0,.3,[126,48,36]);
    if(!F.neg) C.pent(F,s0,s1+.75,y-.78,.95,{h:.62,cols:C.GREY_TILE,tw:.75,th:.6,lift:.3,band:team?1:0}); };
  // terrace edge: precast planter with planting, glass balustrade behind it
  const planter=(F,s0,s1,y,{plant=1,glass=1}={})=>{ F.bb(L,s0,s1,y,y+.75,-.9,.05,shade(SAND[1],.06)); F.bb(L,s0+.1,s1-.1,y+.6,y+.8,-.8,-.1,[84,68,52]);
    if(plant){ const n=Math.round((s1-s0)/1.1); for(let i=0;i<n;i++){ const s=s0+(i+.5)*(s1-s0)/n,c=F.ax==='x'?[F.p-.45,y+.95,s]:[s,y+.95,F.p-.45]; bush(B,c[0],c[1],c[2],F.ax==='x'?.6:1.1,.45,F.ax==='x'?1.1:.6,2); } }
    if(glass){ const n=Math.round((s1-s0)/1.5),G2=[]; for(let i=0;i<n;i++){ const a=s0+i*(s1-s0)/n; F.bb(G2,a+.04,a+(s1-s0)/n-.04,y+.8,y+1.8,-1.0,-.94,shade([150,196,200],.1)); } mesh(G2,m.pane); F.bb(I,s0,s1,y+1.8,y+1.88,-1.02,-.92,STL); } };
  // privacy fin between two flats on a terrace
  const fin=(F,s,y,d)=>F.bb(L,s-.12,s+.12,y,y+2.5,0,d,shade(SAND[0],.06));
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(I.length) mesh(I); if(W.length) mesh(W); if(B.length) mesh(B,m.leaf); L.length=Q.length=I.length=W.length=B.length=0; };
  return {C,RF,pre,L,Q,I,W,B,lampAt,slats,storey,backstorey,fascia,planter,fin,flush};
}

registerBuilding({ id:'cn-flats-terrace', name:'Mountain Terrace Flats', role:'Houses citizens · 4 × 4 tiles', dist:116, ty:16, seed:1223,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,pipe,unit,bush,tufts,stairs}=H, KT=kit(H);
  const {pre,L,Q,I,W,B,lampAt,slats,storey,backstorey,fascia,planter,fin,flush}=KT, C=KT.C, RF=KT.RF;

  BL.forEach(({z0:Z0,z1,n:N},bi)=>{ for(let k=0;k<N;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k),top=k===N-1; block(X0,xa,Z0,za,y,y+h,m.slab);
    const FX=face('x',xa),FZ=face('z',za),BX=flip(face('x',X0)),BZ=flip(face('z',Z0));
    storey(FX,Z0,za,y,h,{warm:k?.18:.25}); storey(FZ,X0,xa,y,h,{glass:bi||k>1?1:0}); backstorey(BX,Z0,za,y,h); backstorey(BZ,X0,xa,y,h);
    // the slab over this floor: fascia round the exposed edges, terrace with planters on the roof of it
    const ys=y+h; bx(X0,xa,ys-.3,ys+.1,Z0,za,m.slab); if(bi||!top){ fascia(FX,Z0,za,ys,k===0||top); fascia(FZ,X0,xa,ys,k===0||top); } fascia(BX,Z0,za,ys); fascia(BZ,X0,xa,ys);
    if(!top){ const xb=x1(k+1),zb=z1(k+1),D=[];
      for(let x=xb+.1;x<xa-1.05;x+=1.2) for(let z=Z0+.2;z<za-1.05;z+=1.2) bb(D,x,x+1.14,ys+.1,ys+.18,z,z+1.14,shade(pick([[206,198,182],[196,188,172],[214,206,192]]),.15));
      if(zb<za) for(let x=X0+.2;x<xb;x+=1.2) for(let z=zb+.1;z<za-1.05;z+=1.2) bb(D,x,Math.min(xb,x+1.14),ys+.1,ys+.18,z,z+1.14,shade(pick([[206,198,182],[196,188,172],[214,206,192]]),.15)); mesh(D);
      planter(FX,Z0+.3,za-.3,ys+.1); if(zb<za) planter(FZ,X0+.3,xa-.3,ys+.1); else planter(FZ,xb+.2,xa-.3,ys+.1,{plant:0});
      const nz=Math.max(1,Math.round((za-Z0)/6.3)),u=(za-Z0)/nz; for(let i=1;i<nz;i++) if(Z0+i*u<zb-.3) fin(face('x',xb),Z0+i*u,ys+.1,SX-1.0);
      if(zb<za){ const nn=Math.max(1,Math.round((xa-X0)/6.3)),uu=(xa-X0)/nn; for(let i=1;i<nn;i++) if(X0+i*uu<xb-.3) fin(face('z',zb),X0+i*uu,ys+.1,SZ-1.0); }
      lampAt(face('x',xb),Z0+3.2,ys+2.6); }
  } });
  // ---------- glass lobby in the slot between the blocks, roof garden on top ----------
  { block(KX1,LX1,KZ0,KZ1,0,G,m.slab); const FX=face('x',LX1); glaze(FX,KZ0+.3,KZ1-.3,.2,G-.5,5,2,{warm:.45}); FX.bb(I,KZ0-.2,KZ1+.2,3.0,3.3,0,2.2,STL); lampAt(FX,KZ0+.6,2.6); lampAt(FX,KZ1-.6,2.6); stairs(FX,KZ0+.4,KZ1-.4,0,1,.16,.6,SAND[2]);
    bx(KX1,LX1+.3,G-.3,G+.1,KZ0,KZ1,m.slab); fascia(FX,KZ0,KZ1,G,1); planter(FX,KZ0+.1,KZ1-.1,G+.1); const D=[]; for(let x=KX1+.2;x<LX1-1.1;x+=1.2) for(let z=KZ0+.1;z<KZ1-1;z+=1.2) bb(D,x,x+1.14,G+.1,G+.18,z,z+1.14,shade(pick(DECK),.2)); mesh(D); }
  C.paifang(face('x',18.4),-2.75,2.75,4.7,{d:1,text:'山水花园',cols:C.GREY_TILE,over:.55}); C.lanterns(face('x',LX1),[-1.6,1.6],2.5,{r:.3,d:.8});
  // ---------- curved roof on the tall block; on the low block a roof garden with a red columned pavilion and solar heaters ----------
  C.tileroof(RF.tall);
  { const y=TOPB+.1,xa=x1(6),za=BL[1].z1(6); [[X0,xa,za-.35,za],[xa-.35,xa,3.2,za]].forEach(q=>bx(q[0],q[1],y,y+1.1,q[2],q[3],m.slab));
    const D=[]; for(let x=-12;x<xa-1.4;x+=1.2) for(let z=4.4;z<za-1.4;z+=1.2) bb(D,x,x+1.14,y,y+.1,z,z+1.14,shade(pick(DECK),.2)); mesh(D); C.pillars([-9.6,-4.7,.2].flatMap(x=>[5.8,9.6].map(z=>[x,z])),y,y+3.3,.2); { const P=[]; [5.8,9.6].forEach(z=>C.painted(P,face('z',z-.12),-9.6,.2,y+2.85,y+3.3,0,.24)); [-9.6,.2].forEach(x=>C.painted(P,face('x',x-.12),5.8,9.6,y+2.85,y+3.3,0,.24)); mesh(P); } C.tileroof(RF.pav); [4.6,7.4,10.2].forEach(z=>C.solarheater(-13.6,y,z,{w:2.3}));
    bush(B,-17.6,y+.4,8,1.6,.5,6,16); }
  // ---------- stair and lift core: precast, slat crown, team band, aerial ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const FX=face('x',KX1),FZ=face('z',KZ1),BX=flip(face('x',KX0));
    skin(FX,KZ0+.05,KZ1-.05,G,KE-2.4,pre); for(let y=G;y<TOP-1;y+=FH) glaze(FX,KZ0+1.2,KZ1-1.2,y+.5,y+2.6,3,1,{warm:.35}); skin(FZ,KX0+.05,KX1-.05,TOPB,KE-2.4,pre); for(let y=TOPB;y<TOP;y+=FH) glaze(FZ,KX0+2,KX1-2,y+.6,y+2.4,5,1,{warm:.2}); skin(BX,KZ0+.05,KZ1-.05,.05,KE-2.4,pre);
    for(let y=G;y<TOP-1;y+=FH) glaze(BX,KZ0+2.6,KZ1-2.6,y+.6,y+2.4,1,1,{warm:.3});
    slats(FX,KZ0+.05,KZ1-.05,KE-2.4,KE,.1); slats(FZ,KX0+.05,KX1-.05,KE-2.4,KE,.1); slats(BX,KZ0+.05,KZ1-.05,KE-2.4,KE,.1);
    C.tileroof(RF.core); C.vsign(FX,0,KE-2.8,'山水',{size:2.1,d:.4});
  }
  // downpipes down the back corners, tufts at the foot
  pipe(L,[[X0-.3,Y(2),ZE-.4],[X0-.3,.3,ZE-.4]],.13,[214,210,200]); pipe(L,[[X0-.3,TOP,-3.6],[X0-.3,.3,-3.6]],.13,[214,210,200]);
  tufts([[XE+.6,-19],[XE+.6,10],[0,ZE+.6],[-16,ZE+.6],[XE+.4,ZE+.4]]);
  flush();
},

// 1: slabs, the core walls rising in their formwork, ground-floor columns with starter bars, panels on site
build1(H){
  const KT=kit(H), {m,block,face,skin,siteboard,mesh,bb,shade,pick,at,bg,GEO,YEL}=H, {pre,flush}=KT;
  BL.forEach(({z0,z1})=>block(X0,x1(0),z0,z1(0),0,.5,m.slab)); block(KX0,LX1,KZ0,KZ1,0,.5,m.slab);
  // core walls in grey concrete, plywood forms on the top lift
  { block(KX0,KX1,KZ0,KZ1,.5,5.6,m.slab); skin(face('x',KX1),KZ0+.05,KZ1-.05,.5,5.6,{tw:2.3,th:1.5,cols:[[178,176,170],[168,166,160],[186,184,178]],mt:m.any}); skin(face('z',KZ1),KX0+.05,KX1-.05,.5,5.6,{tw:2.3,th:1.5,cols:[[178,176,170],[168,166,160],[186,184,178]],mt:m.any});
    const P=[]; [[KX1,0],[KX1,1]].forEach(()=>{}); face('x',KX1).bb(P,KZ0-.1,KZ1+.1,4.4,6.4,.2,.36,[196,150,92]); face('z',KZ1).bb(P,KX0-.1,KX1+.1,4.4,6.4,.2,.36,[188,144,88]); mesh(P); }
  const C=[]; BL.forEach(({z0,z1})=>{ for(let x=X0+.6;x<=x1(0)-.4;x+=6.2) for(let z=z0+.6;z<=z1(0)-.4;z+=5.6){ const h=x>4?1.4:G-.2; bb(C,x-.3,x+.3,.5,.5+h,z-.3,z+.3,shade([176,174,168],.1)); [[-.15,-.15],[.15,-.15],[-.15,.15],[.15,.15]].forEach(([a,b])=>C.push([at(GEO(.04,1.2,.04),x+a,1.1+h,z+b),[70,60,52]])); } });
  // stacks of precast panels, formwork sheets and rebar on the slab
  for(let k=0;k<5;k++) bb(C,8,12.6,.5+k*.3,.76+k*.3,-12,-9.6,shade(pick(SAND),.06)); for(let k=0;k<6;k++) bb(C,8,11,.5+k*.08,.56+k*.08,8,10.4,[196,150,92]); for(let k=0;k<8;k++) C.push([at(GEO(7,.07,.07),4,.55+(k>>2)*.08,14+(k%4)*.12),[96,72,58]]);
  [[XE-.4,-19.6],[XE-.4,19.6],[XE-.4,0]].forEach(([x,z])=>bb(C,x-.12,x+.12,.4,1.7,z-.12,z+.12,YEL)); mesh(C);
  siteboard(14.2,-1,.5); flush();
},
// 2: the concrete frame floor by floor in its stepped outline, core to full height, crane on the tall block
build2(H){
  const KT=kit(H), {m,block,face,skin,siteboard,scaffold,mesh,bb,bg,shade,pick,lattice,add,cy,YEL,at,GEO}=H, {pre,backstorey,flush}=KT, C=KT.C, RF=KT.RF;
  const CON=[[178,176,170],[168,166,160],[186,184,178]];
  BL.forEach(({z0,z1})=>block(X0,x1(0),z0,z1(0),0,.1,m.slab)); block(KX0,LX1,KZ0,KZ1,0,.5,m.slab);
  BL.forEach(({z0,z1,n},bi)=>{ const C=[]; for(let k=0;k<n;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k);
      for(let x=X0+.6;x<=xa-.3;x+=Math.max(2.4,(xa-X0-.9)/Math.max(1,Math.round((xa-X0)/6)))) for(let z=z0+.6;z<=za-.3;z+=(za-z0-.9)/Math.max(1,Math.round((za-z0)/5.6))){ if(x>X0+1&&x<xa-1&&z>z0+1&&z<za-1) continue; bb(C,x-.28,x+.28,y+.1,y+h-.3,z-.28,z+.28,shade(pick(CON),.1)); }
      H.bx(X0,xa,y+h-.34,y+h-.06,z0,za,m.black); for(let x=X0;x<xa-.1;x+=2.3) for(let z=z0;z<za-.1;z+=2.3) bb(C,x+.04,Math.min(xa,x+2.3)-.04,y+h-.32,y+h+.05,z+.04,Math.min(za,z+2.3)-.04,shade(pick(CON),.14)); } mesh(C); });
  // the low block's first two floors already have their back walls
  backstorey(flip(face('x',X0)),3.2,20,0,G); block(X0,X0+.5,3.2,20,0,G,m.slab);
  // core: bare concrete to full height, climbing form on top
  { block(KX0,KX1,KZ0,KZ1,0,KE-2.4,m.slab); skin(face('x',KX1),KZ0+.05,KZ1-.05,.05,KE-2.4,{tw:2.3,th:1.5,cols:CON,mt:m.any}); skin(face('z',KZ1),KX0+.05,KX1-.05,.05,KE-2.4,{tw:2.3,th:1.5,cols:CON,mt:m.any});
    const P=[]; bb(P,KX0-.6,KX1+.6,KE-2.6,KE-2.4,KZ0-.6,KZ1+.6,[196,150,92]); [[KX0-.6,KX1+.6,KZ1+.5,KZ1+.6],[KX1+.5,KX1+.6,KZ0-.6,KZ1+.6]].forEach(([a,b,c,d])=>{ bb(P,a,b,KE-1.5,KE-1.4,c,d,YEL); bb(P,a,b,KE-2,KE-1.9,c,d,YEL); }); for(let z=KZ0-.6;z<=KZ1+.6;z+=1.6) bb(P,KX1+.5,KX1+.6,KE-2.4,KE-1.4,z,z+.1,YEL); mesh(P); }
  C.roofframe(RF.tall); scaffold(face('x',x1(0)),3.6,20,G+FH*1.4,.3);
  // tower crane standing on the tall block's back bay, jib over the terraces
  { const C=[],X=-14.4,Z=-12.4,top=KE+3,Yq=[222,160,38]; lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); lattice(C,[X-4.8,top+1,Z],[X+33,top+1,Z],[0,1,0],[0,0,1],.62,Yq,.11);
    bb(C,X-1.6,X+1.6,0,.6,Z-1.6,Z+1.6,[150,148,142]); bb(C,X-5,X-2.8,top-.6,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
    [[X+31,top+1.6],[X-4.4,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
    const hx=X+24,hy=Y(5)+2; C.push([bg([hx,top+.4,Z],[hx,hy+1.6,Z],.05,.05,4),[40,40,40]]); for(let k=0;k<3;k++) bb(C,hx-1.2,hx+1.2,hy+k*.3,hy+.26+k*.3,Z-1.1,Z+1.1,shade(pick(SAND),.06)); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
  siteboard(14.2,-1,.5); flush();
},
// 3: closed in below; the top floors of both blocks still frame, upper planters empty, core waiting for its crown
build3(H){
  const KT=kit(H), {m,block,face,skin,siteboard,scaffold,mesh,bb,shade,pick,glaze,trim}=H, {pre,storey,backstorey,fascia,planter,fin,flush,L}=KT, C=KT.C, RF=KT.RF;
  const CON=[[178,176,170],[168,166,160],[186,184,178]];
  BL.forEach(({z0:Z0,z1,n:N},bi)=>{ const done=N-2; for(let k=0;k<N;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k);
    if(k<done){ block(X0,xa,Z0,za,y,y+h,m.slab); const FX=face('x',xa),FZ=face('z',za),BX=flip(face('x',X0)),BZ=flip(face('z',Z0)); storey(FX,Z0,za,y,h,{warm:.05}); storey(FZ,X0,xa,y,h,{glass:bi||k>1?1:0,warm:.05}); backstorey(BX,Z0,za,y,h); backstorey(BZ,X0,xa,y,h);
      const ys=y+h; bx3(X0,xa,Z0,za,ys); fascia(FX,Z0,za,ys,k===0); fascia(FZ,X0,xa,ys,k===0); if(k+1<N){ planter(FX,Z0+.3,za-.3,ys+.1,{plant:k<done-2,glass:k<done-1}); if(z1(k+1)<za) planter(FZ,X0+.3,xa-.3,ys+.1,{plant:k<done-2,glass:k<done-1}); } }
    else { const C=[]; for(let x=X0+.6;x<=xa-.3;x+=(xa-X0-.9)/Math.max(1,Math.round((xa-X0)/6))) for(let z=Z0+.6;z<=za-.3;z+=(za-Z0-.9)/Math.max(1,Math.round((za-Z0)/5.6))){ if(x>X0+1&&x<xa-1&&z>Z0+1&&z<za-1) continue; bb(C,x-.28,x+.28,y+.1,y+h-.3,z-.28,z+.28,shade(pick(CON),.1)); } H.bx(X0,xa,y+h-.34,y+h-.06,Z0,za,m.black); for(let x=X0;x<xa-.1;x+=2.3) for(let z=Z0;z<za-.1;z+=2.3) bb(C,x+.04,Math.min(xa,x+2.3)-.04,y+h-.32,y+h+.05,z+.04,Math.min(za,z+2.3)-.04,shade(pick(CON),.14)); mesh(C); } } });
  function bx3(x0,x1_,z0,z1_,ys){ H.bx(x0,x1_,ys-.3,ys+.1,z0,z1_,m.slab); }
  // lobby box without its glass, core clad without its crown
  { block(KX1,LX1,KZ0,KZ1,0,G,m.slab); face('x',LX1).bx(KZ0+.3,KZ1-.3,.2,G-.5,0,.12,m.black); bx3(KX1,LX1,KZ0,KZ1,G); }
  { block(KX0,KX1,KZ0,KZ1,0,KE-2.4,m.slab); skin(face('x',KX1),KZ0+.05,KZ1-.05,G,KE-2.4,pre); skin(face('z',KZ1),KX0+.05,KX1-.05,Y(7),KE-2.4,pre); }
  C.roofframe({...RF.tall,part:.45}); { block(KX0,KX1,KZ0,KZ1,KE-2.4,KE,m.slab); C.roofframe(RF.core); }
  scaffold(face('z',z1Bot()),X0+.3,x1(0)-.3,Y(4),.3);
  function z1Bot(){ return BL[1].z1(0); }
  siteboard(14.2,-1,.5); flush();
},
// 1: burnt out: the stepped concrete frame still stands four and six floors high, every flat gutted black behind
// charred piers; slab edges and planters still trace the terraces, the top floors fallen in, the core cracked but standing
destroyed1(H){
  const {m,face,rubble,scorch,mesh,bb,bg,at,shade,pick,GEO,trim,J,R,PI}=H, C=CN(H), RF=roofs(C), BT=C.BURNTILE(C.GREY_TILE);
  scorch(X0,XE,Z0,ZE);
  const SMK=[[146,140,130],[136,130,121],[154,148,137]], CHAR=[[78,74,70],[70,66,62],[86,82,77]], VOID=[22,20,18], STICK=[44,36,30];
  // smoke stains the precast darker toward the top of what stands: f runs 0 at the foot to 1 at the head
  const tone=f=>{ const a=pick(SMK),b=pick(CHAR),q=Math.min(1,Math.max(0,f)); return shade(a.map((v,i)=>v+(b[i]-v)*q),.06); };
  const S=[],V=[],P=[],K=[];
  // a ragged charred wall: panels of 1.15 m whose height falls away along the wall, smoke tone by height
  const ragwall=(F,s0,s1,y0,hf,t=.4)=>{ const n=Math.max(1,Math.round((s1-s0)/1.15)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,h1=Math.max(.3,hf(a+e/2)+J(.6)); for(let y=y0;y<y0+h1-.05;y+=1.5) F.bb(S,a+.03,a+e-.03,y+.03,Math.min(y0+h1,y+1.5),-t,.02,tone((y-y0)/Math.max(4,h1))); } };
  BL.forEach(({z0:Z0,z1},bi)=>{ const keep=bi?4:6;
    for(let k=0;k<keep;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k),ys=y+h,top=k===keep-1,f=k/keep;
      // gutted flats: a black void behind the line of piers
      bb(V,X0+.4,xa-.8,y+.02,(top?y+.3:ys-.3),Z0+.4,za-.8,VOID);
      // charred piers between the flats on the sunlit and street faces, lower and broken on the top floor
      [[face('x',xa),Z0,za],[face('z',za),X0,xa]].forEach(([F,a,b])=>{ const n=Math.max(1,Math.round((b-a)/6.3)),u=(b-a)/n;
        for(let i=0;i<=n;i++){ const s=Math.min(b-.4,Math.max(a+.4,a+i*u)), hh=top?h*(.35+R()*.6):h-.3; F.bb(S,s-.4,s+.4,y,y+hh,-.55,.04,tone(f+.1)); }
        for(let i=0;i<n;i++){ const s=a+i*u; if(R()<.55) F.bb(K,s+4.8,Math.min(b-.5,s+5.9),y+.2,y+h*(.35+R()*.45),-.45,-.3,shade(STICK,.2));   // burnt slat panel stumps
          if(R()<.5) F.bb(K,s+.8,s+.9+R()*2.6,y+h*.55,y+h*.62,-.4,-.3,shade([58,62,64],.15)); } });   // a bent sill rail
      // back walls: plain precast, charred, ragged where the floor above came down
      ragwall(flip(face('x',X0)),Z0,za,y,s=>top?h*.6+Math.sin(s*.7)*1.2:h,.4); ragwall(flip(face('z',Z0)),X0,xa,y,s=>top?h*.5+Math.cos(s*.5)*1.2:h,.4);
      if(!top){ // slab over the floor, its sunlit edge chipped; fascia band and the charred planter still trace each terrace
        for(let x=X0;x<xa-.05;x+=2.3) for(let z=Z0;z<za-.05;z+=2.3){ const edge=x>xa-2.4||z>za-2.4; if(edge&&R()<.2) continue; bb(P,x+.04,Math.min(xa,x+2.3)-.04,ys-.3,ys+.04,z+.04,Math.min(za,z+2.3)-.04,tone(f+.25)); }
        [[face('x',xa),Z0,za],[face('z',za),X0,xa]].forEach(([F,a,b],j)=>{ const n=Math.max(1,Math.round((b-a)/2.4)),e=(b-a)/n; for(let i=0;i<n;i++){ if(R()<.12) continue; F.bb(P,a+i*e+.03,a+(i+1)*e-.03,ys-.55,ys+.05,0,.4,tone(f+.15)); }
          for(let i=0;i<n;i++) if(R()<.55) F.bb(K,a+i*e+.2,a+(i+1)*e-.2,ys-.55,ys-.55+.25+R()*.25,.41,.43,shade([34,30,28],.2));   // soot licked up over the openings
          if(j===0||z1(k+1)<za){ const xb=F.ax==='x'?x1(k+1):0; for(let i=0;i<Math.round((b-a)/2.2);i++) if(R()<.7){ const s=a+.6+R()*(b-a-1.2),c=F.ax==='x'?[F.p-1.2-R()*(SX-1.6),ys+.25,s]:[s,ys+.25,F.p-1.2-R()*(SZ-1.6)]; K.push([at(GEO(.4+R()*.9,.2+R()*.3,.4+R()*.8),c[0],c[1],c[2],J(.5),R()*3,J(.5)),shade(pick([...CHAR,[120,116,108]]),.2)]); } for(let i=0;i<n;i++){ if(R()<.2) continue; F.bb(P,a+i*e+.05,a+(i+1)*e-.05,ys+.05,ys+.7,-.9,.02,tone(f+.3)); }
            for(let s=a+.8;s<b-.6;s+=1.5) if(R()<.6){ const c=F.ax==='x'?[F.p-.45,ys+.7,s]:[s,ys+.7,F.p-.45]; K.push([bg(c,[c[0]+J(.5),c[1]+.5+R()*.7,c[2]+J(.5)],.05,.03,4),STICK]); } } }); }
      else { // the floors above fell into this one: broken slabs pancaked in, leaning every way, a burning heap between
        for(let x=X0+.4;x<xa-1.4;x+=2.4) for(let z=Z0+.4;z<za-1.4;z+=2.4){ if(R()<.22) continue; const u=(x-X0)/(xa-X0),v=(z-Z0)/(za-Z0),dome=Math.sin(PI*Math.min(1,u*1.1))*Math.sin(PI*v);
          P.push([at(GEO(2.2+R()*.5,.3,2.1+R()*.5),x+1.2,y+.5+dome*h*.75+R()*.6,z+1.2,J(.55),J(.3),J(.55)),tone(.75+R()*.3)]); }
        rubble(X0+.6,xa-1.2,Z0+.6,za-1.2,h*.6,70,{ember:.16,cols:[...CHAR,[132,128,120],[60,56,52]]}); }
    } });
  { const k=2,xa=x1(k),ys=Y(k)+H_(k); P.push([at(GEO(2.3,.32,4.4),xa+.2,ys-1.3,-11.5,.0,0,-1.05),tone(.6)]); P.push([at(GEO(2.3,.32,3.6),x1(1)+.3,Y(1)+H_(1)-1.2,12.2,0,0,-.95),tone(.6)]); }
  mesh(V); mesh(S); mesh(P); mesh(K); S.length=P.length=0;
  // scorched tile eaves left on the lower terraces, the tall block's roof come down whole onto the sixth floor
  BL.forEach(({z0:Z0,z1},bi)=>[0,1,2].forEach(k=>{ const ys=Y(k)+H_(k),o={h:.62,cols:BT,tw:.75,th:.6,lift:.2}; [[face('x',x1(k)),Z0,z1(k)],[face('z',z1(k)),X0,x1(k)]].forEach(([F,a,b],j)=>{ const n=4,u=(b-a)/n; for(let i=0;i<n;i++) if((i*3+k*2+j+bi)%5<3) C.pent(F,a+i*u+.2,a+(i+1)*u-.3-R()*1.4,ys-.8,.9,o); }); }));
  C.brokenroof({...RF.tall,y:Y(6)+.7,h:3.6,keep:.5,sag:1.4,drop:2.4});
  // core still standing, top storeys cracked away
  { const FX=face('x',KX1),FZ=face('z',KZ1),BX=flip(face('x',KX0)),BZ=flip(face('z',KZ0)), V2=[];
    bb(V2,KX0+.4,KX1-.4,0,TOP-7,KZ0+.4,KZ1-.4,VOID); mesh(V2);
    ragwall(FX,KZ0,KZ1,0,s=>TOP-4+Math.sin(s*1.3)*1.8,.45); ragwall(FZ,KX0,KX1,0,s=>TOP-3.5-Math.abs(s+14)*.45,.45); ragwall(BX,KZ0,KZ1,0,s=>TOP-2.5,.45); ragwall(BZ,KX0,KX1,0,s=>TOP-5,.45);
    const W2=[]; for(let y=G;y<TOP-8;y+=FH) FX.bb(W2,KZ0+1.2,KZ1-1.2,y+.5,y+2.6,.05,.14,shade([20,18,16],.2)); mesh(W2); mesh(S); trim(FX,KZ0+.4,KZ1-.4,TOP-9.6,.3); }
  // lobby gone, heaps at the foot of the sunlit steps
  bb(P,KX1,LX1,0,.4,KZ0,KZ1,CHAR[1]); mesh(P); rubble(KX1,LX1,KZ0,KZ1,2.6,60,{ember:.1,cols:[...CHAR,[150,146,138]]});
  rubble(x1(5),XE-.5,Z0+.5,-3.6,2.2,70,{cols:[...CHAR,[150,146,138],[132,124,112]]}); rubble(x1(3),XE-.5,3.8,ZE-.5,2,60,{cols:[...CHAR,[150,146,138],[132,124,112]]});
},
// 2: a low heap, highest at the back where the blocks were tallest; the core's stump and the stepped wall stubs show what stood
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,J,R,at,GEO}=H, K=CN(H);
  scorch(X0,XE,Z0,ZE);
  const pile=[[78,74,70],[70,66,62],[86,82,77],[132,128,120],[112,108,100],[60,56,52]];
  // wall stubs in one charred tone, slightly lighter at the foot, so the outline reads without a checkerboard
  const broken=(F,s0,s1,hf)=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/1.15)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,h1=Math.max(.3,hf(a+e/2)+J(.5)); for(let y=0;y<h1;y+=1.5) F.bb(L,a+.03,a+e-.03,y+.03,Math.min(h1,y+1.5),-.5,.02,shade(y<1.4?[112,108,100]:[86,82,77],.08)); } mesh(L); };
  // wall stubs follow the stepped outline: ground floor, then the first step back
  BL.forEach(({z0:Z0,z1})=>{ broken(face('x',x1(0)),Z0,z1(0),s=>1.0+R()*1.0,{cols:BURNTW,t:.5}); broken(face('z',z1(0)),X0,x1(0),s=>.8+R()*1.2,{cols:BURNTW,t:.5});
    broken(face('x',x1(1)),Z0,z1(1)-.5,s=>2.6+R()*1.4,{cols:BURNTW,t:.5}); broken(face('x',x1(2)),Z0,z1(2)-.5,s=>4+R()*1.2,{cols:BURNTW,t:.5});
    // tilted slab pieces along the front edges, burnt planter run
    const P=[]; for(let z=Z0+1;z<z1(0)-2;z+=2.6) if(R()<.6) P.push([at(GEO(2.4,.3,2.3),x1(1)+1.3,1.2+R()*.5,z+1.1,J(.4),J(.2),-.35+J(.2)),shade(pick([[112,108,102],[92,88,84],[128,124,116]]),.2)]);
    for(let z=Z0+.6;z<z1(1)-1;z+=1.3){ P.push([at(GEO(.9,.7,1.25),x1(1)+.45,.35,z+.6,0,J(.2),J(.2)),shade(BURNTW[1],.15)]); P.push([bg([x1(1)+.45,.7,z+.6],[x1(1)+.45+J(.6),1.5+R()*.6,z+.6+J(.6)],.06,.03,4),[40,34,30]]); } mesh(P); });
  rubble(X0+.4,13,Z0+.4,-3.4,6.4,260,{cols:pile,ember:.05}); rubble(X0+.4,11,3.4,ZE-1.5,5.6,230,{cols:pile,ember:.05}); rubble(X0+.4,-6,Z0+.4,ZE-6,4.2,120,{cols:pile});
  block(KX0,KX1,KZ0,KZ1,0,4.6,m.dark); broken(face('x',KX1),KZ0,KZ1,s=>6.4+Math.sin(s*2)*.6,{cols:BURNTW,t:.5}); broken(face('z',KZ1),KX0,KX1,s=>6+Math.sin(s)*.6,{cols:BURNTW,t:.5}); broken(face('x',KX0+.5),KZ0,KZ1,s=>6.4,{cols:BURNTW}); broken(face('z',KZ0+.5),KX0,KX1,s=>5.6,{cols:BURNTW});
  tileheap(H,K,X0,14,Z0,-3.4,110,K.GREY_TILE,3.6); tileheap(H,K,X0,12,3.4,ZE,100,K.GREY_TILE,3.2); K.tilefall(12,XE,Z0,ZE,70,K.GREY_TILE,.5);
  // a bent run of balustrade frame on the heap
  const C=[]; for(let i=0;i<5;i++) C.push([bg([12+i*.6,.4+i*.1,8+i*.7],[12.4+i*.6,1.4+i*.1,8.6+i*.7],.05,.05,4),[54,58,60]]); C.push([bg([12,1.4,8],[15.2,1.9,11.4],.05,.05,4),[54,58,60]]); mesh(C);
}
}); }
