// Chinese warehouse (cn-depot), 3 × 3 tiles: the same plan as `depot`. Kept: the long storage hall with five truck docks and a lorry at the
// open one, the tall rack-clad high-bay store with its pallet sign, the roof monitor, the office on the front corner, the sprinkler tank.
// Chinese: green tiled eaves with upturned corners run round the hall and crown the high-bay store, the monitor and the office have
// hip-and-gable tile roofs, a tiled eave shelters the docks, grey brick below cream stone, red window frames and door posts,
// red roof characters 仓库 (warehouse), solar water heaters, a red-cabbed lorry.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const WX0=-9, WX1=12, WZ0=-14, WZ1=13, E=16, RISE=1.1, ZC=-.5;   // storage hall: box, eaves, roof rise, ridge line
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=28.6;                   // high-bay store behind the hall
const OX0=1, OX1=12.6, OZ0=WZ1, OZ1=18.6, OH=8.8;                  // two-storey office pod on the front corner
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5;   // dock doors on +X: centres, half width, sill, head
const DRIVE=[8.4,11.6], CAN=7.0, CD=2.1;                           // drive-in door, dock canopy height and depth
const TX=-14, TZ=10, TR=2.8, TH=11;                                // sprinkler tank
const MX0=WX0+1.4, MX1=WX1-3.4, MZ0=ZC-2.6, MZ1=ZC+2.6, MH=E+4.1; // raised roof monitor along the ridge: clerestory glass, its own low roof

const RT=E+1.5;                                                    // flat deck of the hall roof, inside its tiled eave
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  hall:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:E,h:1.5,run:1.7,over:1.0,lift:1.1,flare:.2,kind:'skirt',...g},
  rack:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HH,h:1.7,run:1.6,over:1.0,lift:1.2,flare:.15,kind:'skirt',...g},
  mon:{x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:MH,h:2.2,over:.9,lift:.8,flare:.15,kind:'hipgable',tw:.9,th:.9,band:0,...g},
  off:{x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OH,h:2.9,over:.95,lift:.9,flare:.15,kind:'hipgable',tw:.9,th:.9,...g} }; };
// red frame round a window band, with a pale sill
const redband=(H,C,F,a,b,y0,y1,n)=>{ const L=[],s=H.shade; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.44,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y1,y1+.24,0,.5,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,s([238,228,204],.1)); H.mesh(L); };
// roof tiles on pallets and red columns, waiting on site at height y
const tilepack=(H,C,cols,P,y=0)=>{ const L=[]; P.forEach(([x,z])=>{ H.bb(L,x-1,x+1,y,y+.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) H.bb(L,x-.95+i*.48,x-.52+i*.48,y+.2+j*.42,y+.58+j*.42,z-.95,z+.95,H.shade(H.pick(cols),.25)); }); H.mesh(L); };
const redposts=(H,C,x,z,y=0,l=6)=>{ const L=[]; for(let i=0;i<4;i++) L.push([H.at(H.cy(.32,.32,l,10),x,y+.32+(i>>1)*.6,z+(i%2)*.68,0,0,Math.PI/2),H.shade(C.RED[0],.15)]); H.mesh(L); };
const BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]];

registerBuilding({ id:'cn-depot', name:'Chinese Warehouse', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const C=CN(H), RF=roofs(C), cream={tw:2.0,th:1.3,cols:C.CREAM,mt:H.m.any}, BK={tw:1.25,th:.62,cols:C.GREYBRICK,mt:H.m.any}, WP={tw:1.6,th:1.3,cols:C.WHITEPANEL,mt:H.m.any}, RD=C.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...cream,...o});
  const {CONC,CLAD,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,ridge,pipe,silo,bigdoor,YEL,BLU,RED,forklift,truck,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), panels=BK;
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
  const FX=face('x',WX1), FZ=face('z',WZ1), HXf=face('x',HX1), HZf=face('z',HZ1), OXf=face('x',OX1), OZf=face('z',OZ1);
  const L=[], Q=[];   // L: painted parts, Q: lit lamps

  // ---------- storage hall: solid core with a lit bay behind the open dock door ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7;
    block(WX0,WX1-.3,WZ0,c0,0,E,m.slab); block(WX0,WX1-.3,c1,WZ1-.3,0,E,m.slab); block(WX0,ix,c0,c1,0,E,m.slab); block(ix,WX1-.3,c0,c1,0,SILL,m.slab); block(ix,WX1-.3,c0,c1,DTOP+.6,E,m.slab);
    // inside: lit floor, back wall, racks with pallets
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,BLU); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,[230,120,40])); });
    [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); });
    mesh(R,m.sign); }

  // walls of the hall: concrete plinth, dark band through the docks, light sheets above
  { const dockH=DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]), drv=[DRIVE[0]-.8,DRIVE[1]+.8,0,DRIVE[1]-DRIVE[0]>0?5.3:0];
    skin(FX,WZ0+.1,WZ1-.1,.05,2.2,{...panels,holes:[...dockH,drv]}); skin(FX,WZ0+.1,WZ1-.1,2.25,6.4,{...BK,holes:[...dockH,drv]}); skin(FX,WZ0+.1,WZ1-.1,6.4,E-.1,{holes:[[WZ0+.8,WZ1-.8,10.6,12.8]]}); glaze(FX,WZ0+.8,WZ1-.8,10.6,12.8,20,1,{warm:.15,fr:0}); redband(H,C,FX,WZ0+.8,WZ1-.8,10.6,12.8,10);
    skin(FZ,WX0+.1,OX0-.1,.05,2.2,panels); skin(FZ,WX0+.1,OX0-.1,2.25,6.4,{...BK,holes:[[-5.2,-3.2,0,3.4]]}); skin(FZ,WX0+.1,WX1-.1,6.4,E-.1,{holes:[[-8.2,11.2,10.6,12.8],[OX0-.2,WX1,0,OH+.3]]}); skin(FZ,OX0+.1,WX1-.1,OH+.3,10.6,{});
    skin(flip(face('z',WZ0)),HX1+.1,WX1-.1,.05,E-.1,{}); skin(flip(face('x',WX0)),HZ1+.1,WZ1-.1,.05,E-.1,{});
    glaze(FZ,-8.2,11.2,10.6,12.8,16,1,{warm:.15,fr:0}); redband(H,C,FZ,-8.2,11.2,10.6,12.8,8); { const R=[]; [WX0+.35,WX1-.35].forEach(s=>FZ.bb(R,s-.3,s+.3,6.4,E-.5,0,.46,shade(RD,.1))); [WZ0+.35,WZ1-.35].forEach(s=>FX.bb(R,s-.3,s+.3,6.4,E-.5,0,.46,shade(RD,.1))); [[FX,WZ0,WZ1],[FZ,WX0,WX1]].forEach(([F,a,b])=>F.bb(R,a,b,6.3,6.6,0,.3,shade(C.TRIM,.1))); mesh(R); } }

  // hall roof: a tiled eave all round a flat deck; on the deck the glazed monitor under its own tile roof, solar panels, water heaters, plant
  { C.tileroof(RF.hall); const y=RT; block(MX0,MX1,MZ0,MZ1,E,MH,m.slab); const Mz=face('z',MZ1), Mzb=C.flip(face('z',MZ0)), Mx=face('x',MX1), Mxb=C.flip(face('x',MX0));
    [Mz,Mzb].forEach(F=>{ glaze(F,MX0+.3,MX1-.3,y+.5,MH-.5,14,1,{warm:.12,fr:0}); redband(H,C,F,MX0+.3,MX1-.3,y+.5,MH-.5,7); }); [Mx,Mxb].forEach(F=>skin(F,MZ0+.05,MZ1-.05,y,MH-.1,{tw:1.3})); C.tileroof(RF.mon);
    // deck pavers in small bays, so the flat roof is no single face
    { const D=[],x0=WX0+1.9,x1=WX1-1.9; [[WZ0+1.9,MZ0-.1],[MZ1+.1,WZ1-1.9]].forEach(([a,b])=>{ const nz=Math.round((b-a)/1.7),nx=Math.round((x1-x0)/1.9); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(D,x0+(x1-x0)*i/nx+.04,x0+(x1-x0)*(i+1)/nx-.04,y-.05,y+.07,a+(b-a)*j/nz+.04,a+(b-a)*(j+1)/nz-.04,shade([128,130,126],.2)); }); mesh(D); }
    // solar panels in small cells on low frames, tilted to the sun; a row of water heaters; roof units with ducts into the monitor
    { const P=[]; for(let x=WX0+2.3;x<1.0;x+=1.1) for(let k=0;k<3;k++) P.push([at(GEO(1.0,.07,1.15),x+.5,y+1.05-k*.3,4.6+k*1.2,.25,0,0),shade(pick([[40,52,66],[46,58,74],[36,46,60]]),.2)]); mesh(P,m.pane); for(let x=WX0+2.6;x<1.4;x+=2.2){ bb(L,x,x+.12,y,y+1.05,4.5,4.62,[150,156,160]); bb(L,x,x+.12,y,y+.42,7.2,7.32,[150,156,160]); } }
    C.solarheater(-3.4,y,9.4,{n:3,w:2.2,turn:-PI/2}); unit(4.4,y,6.2,2.8,1.4,3.0,2); unit(8,y,9.0,1.6,1.2,1.8); unit(-5.4,y,-9.6,2.2,1.2,2.4,1); [-1,3].forEach(x=>{ bb(L,x-.9,x+.9,y,y+.6,-10.4,-9,[176,184,188]); [-.45,.45].forEach(o=>bb(L,x+o-.42,x+o+.42,y+.6,y+.73,-10.45,-8.95,shade([60,68,74],.1))); });
    { const D=[]; D.push([bg([4.4,y+.7,4.8],[4.4,y+.7,MZ1+.1],.32,.32,8),[176,182,186]],[bg([-5.4,y+.7,-8.5],[-5.4,y+.7,MZ0-.1],.28,.28,8),[176,182,186]]); mesh(D); }
    C.roofsign(face('x',WX1-1.6),-8.6,y,'仓库',{size:3.0}); }

  // ---------- truck docks on +X: shelters, shutters, bumpers, levelers, canopy, lamps, apron ----------
  { DOCKS.forEach((c,i)=>{ const open=c===OPEN; FX.bb(L,c-DW-.42,c-DW,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c+DW,c+DW+.42,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c-DW-.42,c+DW+.42,DTOP,DTOP+.42,0,.95,[30,30,32]);
      if(open){ shutter(FX,c-DW,c+DW,DTOP-.6,DTOP,[196,202,204]); } else shutter(FX,c-DW,c+DW,SILL,DTOP,[196,202,204]);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0);
      FX.bb(L,c-.4,c+.4,DTOP+.55,DTOP+.85,0,.95,DK); FX.bb(Q,c-.32,c+.32,DTOP+.43,DTOP+.55,.12,.88,LT);
      FX.bb(L,c-.45,c+.45,DTOP+.9,DTOP+1.6,0,.18,RD); FX.bb(L,c-.18,c+.18,DTOP+1.05,DTOP+1.45,.18,.24,[240,244,244]);
      [c-DW-.9,c+DW+.9].forEach(s=>FX.bb(L,s-.14,s+.14,0,1.2,.6,.88,YEL)); });
    bigdoor(FX,DRIVE[0],DRIVE[1],4.4,[150,62,50]); FX.bx(DRIVE[0]-.6,DRIVE[1]+.6,0,.14,0,3.4,m.slab);
    // tiled eave over the docks and a small one over the drive-in door, on red posts
    C.pent(FX,WZ0+.3,6.6,CAN+.1,CD+.3,{h:1.1,cols:C.GREEN_TILE,lift:.5}); C.pillars([[WX1+.75,DRIVE[0]-1.0],[WX1+.75,DRIVE[1]+.95]],0,5.6,.3); { const G=[]; C.painted(G,FX,DRIVE[0]-1.3,DRIVE[1]+1.2,5.0,5.7,.45,1.05); mesh(G); } C.pent(FX,DRIVE[0]-1.5,DRIVE[1]+1.3,5.8,1.7,{h:.8,cols:C.GREEN_TILE,lift:.4});
    // apron: concrete slabs in front of the docks, yellow guide lines
    for(let i=0;i<2;i++) for(let j=0;j<8;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
    DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+.6,WX1+5,.12,.15,c+o-.06,c+o+.06,YEL))); }

  // ---------- high-bay store: tall, darker blue-grey sheets, rack window on the shaded side, sign on the sun side ----------
  { block(HX0,HX1,HZ0,HZ1,0,HH,m.slab); const win=[HX0+2,HX1-2,3.4,19.4], winX=[-12.4,2.0,E+2.8,HH-1.9];
    skin(HZf,HX0+.1,HX1-.1,.05,2.2,panels); skin(HZf,HX0+.1,HX1-.1,2.25,HH-.1,{...WP,holes:[win,[HX0+1,HX1-1,20.2,26.6]]}); skin(HXf,HZ0+.1,HZ1-.1,E+1.2,HH-.1,{...WP,holes:[winX]}); skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HH-.1,WP); skin(flip(face('z',HZ0)),HX0+.1,HX1-.1,.05,HH-.1,WP);
    // rack windows: dark bay, blue uprights, orange beams, loaded pallets, slim white mullions
    const rackwin=(F,[a,b,y0,y1],ns,nm,mt)=>{ F.bx(a,b,y0,y1,0,.06,m.black); const R=[],lv=1.9; for(let y=y0+.2;y<y1-.4;y+=lv){ F.bb(R,a,b,y,y+.16,.12,.26,[230,120,40]); for(let s=a+.15;s<b-1;s+=1.32) if(((s*7+y*3)|0)%5) F.bb(R,s,s+1.1,y+.16,y+lv-.32,.06,.3,shade(pick([[150,120,84],[168,172,170],[160,128,90],[140,112,80]]),.22)); }
      for(let s=a+.1;s<b;s+=(b-a)/ns) F.bb(R,s-.08,s+.08,y0,y1,.08,.24,BLU); mesh(R,mt); const M=[]; for(let s=a;s<=b+.01;s+=(b-a)/nm) F.bb(M,s-.12,s+.12,y0,y1,.34,.52,shade(RD,.12)); for(let y=y0;y<=y1+.01;y+=(y1-y0)/Math.round((y1-y0)/2.6)) F.bb(M,a,b,y-.11,y+.11,.34,.5,shade(RD,.12)); mesh(M); };
    rackwin(HZf,win,2,4,m.sign); rackwin(HXf,winX,5,8,m.any);
    // pallet sign on the shaded face, high up: dark board, pale pallet with boxes
    { const c=(HX0+HX1)/2,y=23.3,F=HZf; F.bx(HX0+1,HX1-1,20.2,26.6,.02,.2,m.black); const G=[]; for(let i=0;i<7;i++) for(let j=0;j<4;j++) F.bb(G,HX0+1.1+i*.97,HX0+2.03+i*.97,20.3+j*1.55,21.8+j*1.55,.18,.25,shade(RD,.14)); [[20.1,20.35],[26.45,26.7]].forEach(([u,v])=>F.bb(G,HX0+.9,HX1-.9,u,v,0,.4,C.BRASS)); [HX0+.9,HX1-1.15].forEach(s=>F.bb(G,s,s+.25,20.1,26.7,0,.4,C.BRASS)); F.bb(G,c-2.8,c+2.8,y-2.2,y-1.85,.25,.42,[236,214,150]); [-2.5,-.2,2.0].forEach(o=>F.bb(G,c+o,c+o+.5,y-2.6,y-2.2,.25,.42,[236,214,150])); [[-2.6,-.1,-1.7,.4],[.1,2.6,-1.7,.4],[-1.3,1.3,.55,2.3]].forEach(([s0,s1,a,b])=>F.bb(G,c+s0,c+s1,y+a,y+b,.25,.42,[236,214,150])); mesh(G,m.sign); }
    const y=C.tileroof(RF.rack).top; { const R=[]; [HX0+.35,HX1-.35].forEach(s=>HZf.bb(R,s-.3,s+.3,2.2,HH-.5,0,.46,shade(RD,.1))); [HZ0+.35,HZ1-.35].forEach(s=>HXf.bb(R,s-.3,s+.3,E+1.6,HH-.5,0,.46,shade(RD,.1))); HZf.bb(R,HX0,HX1,2.1,2.4,0,.3,shade(C.TRIM,.1)); mesh(R); }
    unit(-14.2,y,-8.6,2.4,1.3,3.4,2); unit(-12.6,y,-3.4,2.0,1.2,2.2); C.solarheater(-13.4,y,1.6,{n:2,w:2.0}); }

  // ---------- office pod: two storeys of glazing between white spandrels, entrance on the shaded front ----------
  { block(OX0,OX1,OZ0,OZ1,0,OH,m.slab); [[OZf,OX0,OX1],[OXf,OZ0,OZ1]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/1.25); C.wall(F,a,b,.02,1.0,'greybrick'); glaze(F,a+.5,b-.5,1.2,3.9,n,2,{warm:.22,fr:0}); redband(H,C,F,a+.5,b-.5,1.2,3.9,Math.round(n/2)); skin(F,a+.05,b-.05,4.15,5.0,{tw:1.4,th:.85}); glaze(F,a+.5,b-.5,5.3,7.6,n,2,{warm:.22,fr:0}); redband(H,C,F,a+.5,b-.5,5.3,7.6,Math.round(n/2)); skin(F,a+.05,b-.05,7.85,OH-.05,{tw:1.4,th:.85}); });
    { const R=[]; [[OX0+.25,OZ1],[OX1,OZ1]].forEach(([x],i)=>OZf.bb(R,i?OX1-.5:OX0,i?OX1+.1:OX0+.5,0,OH-.4,0,.6,shade(RD,.1))); [OZ0+.2,OZ1-.45].forEach(s=>OXf.bb(R,s-.2,s+.45,0,OH-.4,0,.5,shade(RD,.1))); mesh(R); } C.tileroof(RF.off);
    // entrance: studded red doors under a small tiled porch with a pair of lanterns
    C.reddoors(OZf,4.5,2.4,2.9); C.pent(OZf,2.2,6.8,3.6,1.7,{h:.8,cols:C.GREEN_TILE,tw:.75,th:.75,posts:1}); C.lanterns(OZf,[2.55,6.45],2.5,{r:.34,d:.7}); }

  // ---------- sprinkler tank and pump house in the shaded corner ----------
  silo(TX,TZ,TR,TH,{rows:5,n:16,q:[222,222,212],band:1.0}); { const L=[]; [2.2,9.4].forEach(y=>L.push([at(cy(TR+.24,TR+.24,.5,32),TX,y,TZ),shade(C.SIGNRED.map(v=>v*.8),.1)])); mesh(L); } bx(-11,-9.2,0,3.2,7.8,12.2,m.slab); C.wall(face('z',12.2),-11,-9.2,.02,3.2,'greybrick'); C.wall(C.flip(face('x',-11)),7.8,12.2,.02,3.2,'greybrick'); C.tileroof({x0:-11,x1:-9.2,z0:7.8,z1:12.2,y:3.2,h:.9,over:.5,lift:.3,flare:.1,kind:'gable',ax:'z',cols:C.GREEN_TILE,tw:.7,th:.7,band:0,rafters:0}); pipe(L,[[TX+TR,1.2,TZ],[-11,1.2,TZ]],.22,[206,60,44]); pipe(L,[[-9.2,1.2,11],[-9.2,1.2,WZ1+.1]],.2,[206,60,44]);

  // ---------- finish: gutters, downpipes, lamps, ladder, door, markings ----------
  { [-8.0,-1.8].forEach(x=>pipe(L,[[x,E-.2,WZ1+.35],[x,.2,WZ1+.35]],.13,W)); pipe(L,[[WX1+.35,E-.2,7.4],[WX1+.35,.2,7.4]],.13,W);
    // staff door and lamps on the shaded long wall
    C.reddoors(FZ,-4.2,1.6,2.8); C.pent(FZ,-5.8,-2.6,3.4,1.1,{h:.6,cols:C.GREEN_TILE,tw:.75,th:.75}); [-7,-.6].forEach(s=>{ FZ.bb(L,s-.4,s+.4,6.9,7.2,0,.9,DK); FZ.bb(Q,s-.32,s+.32,6.78,6.9,.12,.84,LT); });
    // caged ladder up the high-bay corner from the hall roof
    for(let y=RT+.2;y<HH-.6;y+=.55) HXf.bb(L,HZ1-2.3,HZ1-1.5,y,y+.09,.3,.42,DK); [HZ1-2.35,HZ1-1.5].forEach(s=>HXf.bb(L,s,s+.1,RT,HH-.5,.28,.44,DK)); [RT+3,RT+6,RT+9].forEach(y=>HXf.bb(L,HZ1-2.55,HZ1-1.25,y,y+.12,.2,1.0,YEL));
    mesh(L); mesh(Q,m.sign); }

  // ---------- goods on the apron: pallets of crates, sawn timber, steel bundles; one forklift ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); };
    [[16,-12.6,2,[176,140,96]],[16,-11.4,3,[176,140,96]],[17.2,-12,2,[214,216,212]],[16.2,5.6,2,[186,172,130]],[17.4,5.6,1,[176,140,96]]].forEach(q=>pal(...q));
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,15.2,17.6,.2+k*.36,.52+k*.36,6.9+j*.5,7.3+j*.5,shade([200,158,102],.25)); [15.6,17.2].forEach(x=>bb(P,x-.1,x+.1,0,.2,6.8,8.3,[90,70,50]));
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,[150,46,36],'box'); }
  tufts([[-18.4,12.6],[13.2,16.6],[17.8,10.4],[-8.8,-14.6]]);
},

// 1: slab poured, dock pits formed, first columns of hall and high-bay, steel and panels on site
build1(H){
  const C=CN(H);
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,CONC,PRIMER,YEL,BLU}=H; const L=[];
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,E,{nx:4,nz:5,floors:1,upto:.14}); steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HH,{nx:2,nz:4,floors:3,upto:.1});
  for(let j=0;j<8;j++) bb(L,WX1,WX1+5.2,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
  for(let i=0;i<8;i++) bb(L,-4,6,.5+(i>>1)*.38,.84+(i>>1)*.38,4+(i%2)*.6,4.42+(i%2)*.6,shade(PRIMER[0],.3));
  for(let i=0;i<5;i++) bb(L,-14,-12,.5+i*.26,.72+i*.26,8,13,shade(pick(CONC),.1)); for(let i=0;i<6;i++) bb(L,-6,4,.5+i*.16,.62+i*.16,-9,-6.6,shade([190,198,200],.2));
  for(let i=0;i<6;i++) bb(L,-15,-11,.5+i*.22,.68+i*.22,-12+(i%2)*.4,-11.8+(i%2)*.4,BLU);
  [[WX1+.4,WZ0+.4],[WX1+.4,WZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); tilepack(H,C,C.GREEN_TILE,[[-6.8,7.6],[-6.8,10.2],[8.6,-9.4]],.5); redposts(H,C,2.6,14.6,.4); siteboard(14.8,9.6,0);
},

// 2: full frames: hall portal frames, high-bay rack structure rising, office frame; first plinth panels and scaffold
build2(H){
  const C=CN(H), RF=roofs(C), cream={tw:2.0,th:1.3,cols:C.CREAM,mt:H.m.any}, BK={tw:1.25,th:.62,cols:C.GREYBRICK,mt:H.m.any}, WP={tw:1.6,th:1.3,cols:C.WHITEPANEL,mt:H.m.any}, RD=C.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...cream,...o});
  const {m,face,block,steelframe,siteboard,scaffold,mesh,bb,shade,pick,CONC,PRIMER,BLU}=H; const panels=BK, L=[];
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,E,{nx:4,nz:5,floors:1}); for(let i=1;i<5;i++){ const z=WZ0+.3+(WZ1-WZ0-.6)*i/5; bb(L,WX0+.3,WX1-.3,E-.4,E,z-.14,z+.14,shade(PRIMER[1],.2)); }
  // the high-bay is a rack building: rack frames go up first, then the skin
  for(let x=HX0+.6;x<HX1-.4;x+=2.7) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4){ bb(L,x-.1,x+.1,.5,HH*.72,z-.1,z+.1,BLU); bb(L,x-.1,x+.1,.5,HH*.72,z+1.1-.1,z+1.1+.1,BLU); }
  for(let y=2.4;y<HH*.72;y+=1.9) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4) [z,z+1.1].forEach(q=>bb(L,HX0+.5,HX1-.5,y,y+.14,q-.08,q+.08,[230,120,40]));
  steelframe(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OH,{nx:3,nz:1,floors:2});
  skin(face('x',WX1),WZ0+.1,WZ1-.1,.05,2.2,{...panels,holes:DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]).concat([[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]])});
  skin(face('z',WZ1),WX0+.1,OX0-.1,.05,2.2,panels); scaffold(face('z',WZ1),WX0+.2,OX0-.4,E-1.4);
  for(let i=0;i<6;i++) bb(L,14,17,.12+i*.22,.32+i*.22,-6,-3.6,shade(pick(CONC),.1)); mesh(L); C.roofframe({...RF.hall,deck:0}); C.roofframe(RF.off); tilepack(H,C,C.GREEN_TILE,[[15.4,-10],[15.4,2.6]],.12); siteboard(14.8,9.6,0);
},

// 3: hall clad and roofed except the far end, docks without doors, high-bay skinned two thirds up, office glazed below
build3(H){
  const C=CN(H), RF=roofs(C), cream={tw:2.0,th:1.3,cols:C.CREAM,mt:H.m.any}, BK={tw:1.25,th:.62,cols:C.GREYBRICK,mt:H.m.any}, WP={tw:1.6,th:1.3,cols:C.WHITEPANEL,mt:H.m.any}, RD=C.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...cream,...o});
  const {m,face,block,steelframe,siteboard,scaffold,glaze,trim,roof,mesh,bb,bx,shade,pick,CONC,PRIMER,BLU,posts}=H; const panels=BK, L=[];
  const FX=face('x',WX1), FZ=face('z',WZ1), HZf=face('z',HZ1), HXf=face('x',HX1), dockH=DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]);
  block(WX0,WX1-.3,WZ0,WZ1-.3,0,E-.3,m.black); bx(WX0,WX1,0,.5,WZ0,WZ1,m.slab); DOCKS.forEach(c=>FX.bx(c-DW-.2,c+DW+.2,SILL,DTOP+.2,-.4,.02,m.inC));
  skin(FX,WZ0+.1,WZ1-.1,.05,2.2,{...panels,holes:[...dockH,[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]]}); skin(FX,WZ0+.1,WZ1-.1,2.25,6.4,{...BK,holes:[...dockH,[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]]}); skin(FX,WZ0+.1,WZ1-.1,6.4,E-.1,{holes:[[WZ0+.8,WZ1-.8,10.6,12.8]]}); FX.bx(WZ0+.8,WZ1-.8,10.6,12.8,-.3,.05,m.black); redband(H,C,FX,WZ0+.8,WZ1-.8,10.6,12.8,10);
  skin(FZ,WX0+.1,OX0-.1,.05,2.2,panels); skin(FZ,WX0+.1,-2,2.25,6.4,BK); skin(FZ,WX0+.1,-2,6.4,E-.4,{}); steelframe(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,E,{nx:4,nz:5,floors:1,brace:0});
  // roof: the eave tiled along the lit side and the back, still bare rafters on the front; monitor framed
  C.roofframe({...RF.hall,part:(sd,u,t)=>sd===0||sd===3||(sd===2&&u>.45)}); C.roofframe(RF.mon);
  { const F=[]; for(let x=MX0;x<=MX1+.01;x+=(MX1-MX0)/4) [MZ0,MZ1].forEach(z=>bb(F,x-.12,x+.12,E,MH,z-.12,z+.12,PRIMER[0])); [MZ0,MZ1].forEach(z=>bb(F,MX0,MX1,MH-.25,MH,z-.12,z+.12,PRIMER[0])); for(let x=MX0;x<=MX1+.01;x+=(MX1-MX0)/4) bb(F,x-.1,x+.1,MH-.25,MH,MZ0,MZ1,PRIMER[0]); mesh(F); }
  // high-bay: racks inside, skin up two thirds, top still open frame
  block(HX0+.2,HX1-.2,HZ0+.2,HZ1-.2,.5,HH*.66,m.black); skin(HZf,HX0+.1,HX1-.1,.05,2.2,panels); skin(HZf,HX0+.1,HX1-.1,2.25,HH*.66,WP); skin(HXf,HZ0+.1,HZ1-.1,E+1.2,HH*.66,WP);
  steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HH,{nx:2,nz:4,floors:3,brace:0}); for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,x-.1,x+.1,HH*.66,HH-.6,z-.1,z+.1,BLU);
  for(let y=HH*.66+1;y<HH-1;y+=1.9) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,HX0+.6,HX1-.6,y,y+.14,z-.08,z+.08,[230,120,40]);
  // office: frame, lower floor glazed
  block(OX0,OX1,OZ0,OZ1,0,.6,m.slab); steelframe(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OH,{nx:3,nz:1,floors:2,brace:0}); glaze(face('z',OZ1),OX0+.4,OX1-.4,.9,4.0,9,2,{warm:.1}); glaze(face('x',OX1),OZ0+.4,OZ1-.4,.9,4.0,4,2,{warm:.1}); bx(OX0,OX1,4.15,4.6,OZ0,OZ1,m.deck);
  scaffold(FZ,-2,OX0-.4,E-1.2); for(let i=0;i<6;i++) bb(L,14,17,.1+i*.22,.3+i*.22,-6,-3.6,shade([190,198,200],.1)); mesh(L); C.roofframe({...RF.off,part:.5}); tilepack(H,C,C.GREEN_TILE,[[15.4,-10],[15.4,2.6]]); siteboard(14.8,9.6,0);
},

// 1: hit hard: hall roof gone and walls torn, canopy hanging, high-bay burnt open with bent racks, tank still standing
destroyed1(H){
  const C=CN(H), RF=roofs(C), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  const {m,face,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,silo,block,truck}=H; const L=[], FX=face('x',WX1), FZ=face('z',WZ1);
  scorch(HX0,WX1+4,WZ0,OZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.slab);
  steelframe(WX0+.6,WX1-.6,WZ0+.6,WZ1-.6,E,{nx:4,nz:5,floors:1,upto:.6,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(FX,WZ0,WZ1,s=>s<-8?9.5:s<1?5.5-Math.abs(s+3)*.4:7.5); broken(FZ,WX0,OX0,s=>8-Math.abs(s+4)*.6); broken(face('x',WX0+.4),HZ1,WZ1,s=>9); broken(face('z',WZ0+.4),WX0,WX1,s=>9-Math.max(0,s)*.35);
  DOCKS.forEach(c=>FX.bb(L,c-DW-.42,c+DW+.42,.75,1.3,0,.42,[22,22,22])); trim(FX,WZ0+.2,-9,6.2,.3);
  // canopy torn off one end, sheets hanging
  L.push([bg([WX1+.1,CAN,WZ0+.4],[WX1+2.4,1.0,-6],.2,.2,4),[60,56,52]]); for(let i=0;i<5;i++) bb(L,WX1+.4+i*.4,WX1+.8+i*.4,.2,1.0+i*.6,-12+i*1.2,-10.8+i*1.2,shade(pick(BURNT),.3));
  // high-bay: walls burnt, rack frames standing and bent
  broken(face('z',HZ1),HX0,HX1,s=>9-Math.abs(s+13.5)*.9); broken(face('x',HX1),HZ0,HZ1,s=>s<-6?13:8); broken(face('x',HX0+.4),HZ0,HZ1,s=>12-Math.max(0,s+4)*.6); broken(face('z',HZ0+.4),HX0,HX1,s=>12.5+Math.sin(s)*1.5);
  // the rack frames outlast the skin: blue uprights leaning, orange beams sagging
  for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4){ const h=15+Math.abs((x*3+z*7)|0)%4*2.4, lean=((x+z)|0)%2?.9:-.6; [0,1.1].forEach(o=>L.push([bg([x,0,z+o],[x+lean,h,z+o+.3],.13,.13,4),[56,86,130]])); for(let y=2.4;y<h-1;y+=1.9) if(((y*5+x)|0)%3) L.push([bg([x,y,z],[x+2.6,y-.3-((x|0)%2)*.8,z],.09,.09,4),[150,84,44]]); }
  silo(TX,TZ,TR,TH*.85,{rows:4,n:16,q:[120,116,110],dome:0});
  rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4,190,{ember:.1}); { const x0=WX1+.5; bb(L,x0,x0+6.4,.7,1.05,-.9,1.3,[40,38,36]); for(let i=0;i<8;i++) bb(L,x0+i*.8,x0+i*.8+.74,1.05,3.4-(i>4?(i-4)*.5:0),-1.1,1.5,shade(pick(BURNT),.3)); [[x0+1,-1],[x0+1,1.4],[x0+2.2,-1],[x0+2.2,1.4]].forEach(([x,z])=>L.push([bg([x,.55,z-.2],[x,.55,z+.2],.55,.55,10),[26,24,22]])); bb(L,x0+6.4,x0+8.2,.7,2.4,-.8,1.2,[64,60,56]); } rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,5,90,{ember:.1}); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); broken(face('z',OZ1),OX0,OX1,s=>4-Math.abs(s-6)*.4); broken(face('x',OX1),OZ0,OZ1,s=>5);
  mesh(L);
  // the tiled eave has dropped onto the broken walls, tiles all over the apron; the office roof has come down on its stumps
  C.brokenroof({...RF.hall,y:9.2,sag:1.4,keep:.5,drop:9.2}); C.brokenroof({...RF.off,y:4.6,h:2.4,sag:1.0,keep:.6,drop:4.6}); C.brokenroof({...RF.mon,x0:-5,x1:6,y:5.4,sag:1.2,keep:.45,drop:5.4}); C.tilefall(WX0+1,WX1+4.4,WZ0+.6,WZ1+3,110,C.GREEN_TILE,1.2);
},

// 2: low heap; the dock bumper line and a stand of bent blue rack uprights are what is left
destroyed2(H){
  const C=CN(H), RF=roofs(C), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  const {m,face,rubble,scorch,mesh,bb,bg,block}=H; const L=[];
  scorch(HX0,WX1+4,WZ0,OZ1); scorch(HX0,WX1,WZ0,WZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.deck); block(HX0,HX1,HZ0,HZ1,0,.4,m.deck);
  broken(face('x',WX1),WZ0,WZ1,s=>1.4); broken(face('z',WZ0+.4),HX0,WX1,s=>2.2); broken(face('x',HX0+.4),HZ0,HZ1,s=>3.4);
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.6,240); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,140); rubble(OX0,OX1,OZ0,OZ1,1.2,40);
  DOCKS.forEach(c=>bb(L,WX1,WX1+.42,.75,1.3,c-1.3,c-.9,[22,22,22]));
  [[-16.2,-11],[-13.5,-11],[-16.2,-6.6],[-10.8,-6.6]].forEach(([x,z],i)=>{ L.push([bg([x,0,z],[x+1.6,5.0-i*.5,z+.8],.14,.14,4),[60,92,140]]); L.push([bg([x,0,z+1.1],[x+1.2,4.6-i*.5,z+1.6],.14,.14,4),[60,92,140]]); bb(L,x,x+2.2,2.2-i*.3,2.34-i*.3,z-.08,z+.08,[110,66,40]); });
  L.push([bg([TX-TR,.6,TZ],[TX+TR,1.6,TZ+1],1.4,1.4,10),[110,106,100]]); mesh(L); C.tilefall(WX0+1,WX1+3,WZ0+.6,OZ1-1,170,C.GREEN_TILE,1.4); C.brokenroof({...RF.off,x0:-3,x1:5.6,z0:-2,z1:3.4,y:1.8,h:2.2,sag:1.0,keep:.6,drop:1.8});
}});
}
