// Warehouse (game id `depot`), 2 × 2 tiles. Takes in food, timber and steel, sends out trade trucks.
// Shape comes from the job: a long low-slope storage hall with a row of truck docks on the sunlit +X side,
// a tall rack-clad high-bay store at the back as the skyline feature, a glass office pod on the front corner,
// a sprinkler tank, pallets and a forklift on the dock apron.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const WX0=-9, WX1=12, WZ0=-14, WZ1=13, E=16, RISE=1.1, ZC=-.5;   // storage hall: box, eaves, roof rise, ridge line
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=30;                     // high-bay store behind the hall
const OX0=1, OX1=12.6, OZ0=WZ1, OZ1=18.6, OH=9.4;                  // two-storey office pod on the front corner
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5;   // dock doors on +X: centres, half width, sill, head
const DRIVE=[8.4,11.6], CAN=7.0, CD=2.1;                           // drive-in door, dock canopy height and depth
const TX=-14, TZ=10, TR=2.8, TH=11;                                // sprinkler tank
const MX0=WX0+1.4, MX1=WX1-2.2, MZ0=ZC-2.6, MZ1=ZC+2.6, MH=E+RISE+2.5, MR=1.0; // raised roof monitor along the ridge: clerestory glass, its own low roof

registerBuilding({ id:'depot', name:'Warehouse', role:'Stores food, timber and steel · 2 × 2 tiles', dist:98, ty:11, seed:64,

build(H){
  const {skin,CONC,CLAD,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,ridge,pipe,silo,bigdoor,YEL,BLU,RED,forklift,truck,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], BASE=[[96,106,114],[88,98,106],[104,114,122],[92,102,110]], HB=[[128,142,152],[118,132,143],[136,150,160],[122,136,147]];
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
    skin(FX,WZ0+.1,WZ1-.1,.05,2.2,{...panels,holes:[...dockH,drv]}); skin(FX,WZ0+.1,WZ1-.1,2.25,6.4,{cols:BASE,holes:[...dockH,drv]}); skin(FX,WZ0+.1,WZ1-.1,6.4,E-.1,{holes:[[WZ0+.8,WZ1-.8,10.6,12.6]]}); glaze(FX,WZ0+.8,WZ1-.8,10.6,12.6,20,1,{warm:.15});
    skin(FZ,WX0+.1,OX0-.1,.05,2.2,panels); skin(FZ,WX0+.1,OX0-.1,2.25,6.4,{cols:BASE,holes:[[-5.2,-3.2,0,3.4]]}); skin(FZ,WX0+.1,WX1-.1,6.4,E-.1,{holes:[[-8.2,11.2,11.2,13.4],[OX0-.2,WX1,0,OH+.3]]}); skin(FZ,OX0+.1,WX1-.1,OH+.3,11.2,{cols:CLAD});
    skin(flip(face('z',WZ0)),HX1+.1,WX1-.1,.05,E-.1,{}); skin(flip(face('x',WX0)),HZ1+.1,WZ1-.1,.05,E-.1,{});
    glaze(FZ,-8.2,11.2,11.2,13.4,16,1,{warm:.15}); posts(FZ,[WX0+.3,-2.6,3.8,WX1-.3],6.4,E,.24,.42); posts(FX,[WZ0+.3,-5.5,2.1,WZ1-.3],6.4,E,.24,.42);
    trim(FX,WZ0,WZ1,E-.6,.5); trim(FZ,WX0,WX1,E-.6,.5); }

  // low-slope roof broken up: a raised clerestory monitor along the ridge, a skylight strip and smoke vents on the far slope,
  // two solar arrays, a walkway and the plant (units, ducts) on the near slope, parapet with white coping
  { const yAt=z=>E+RISE-RISE*Math.abs(z-ZC)/(z>ZC?WZ1-ZC:ZC-WZ0), ang=z=>Math.atan2(RISE,z>ZC?WZ1-ZC:ZC-WZ0)*(z>ZC?1:-1);
    bx(WX0,WX1,E-.2,E,WZ0,WZ1,m.deck); [1,-1].forEach(s=>roof([WX0+.3,E+RISE,ZC],[WX1-WX0-.6,0,0],[0,-RISE,s*(s>0?WZ1-ZC-.3:ZC-WZ0-.3)],m.sheetX,1.5,1.8));
    [[WX0,WX1,WZ1-.45,WZ1],[WX1-.45,WX1,WZ0,WZ1],[WX0,WX1,WZ0,WZ0+.45]].forEach(([a,b,c,d])=>bx(a,b,E,E+1.0,c,d,m.slab)); bb(L,WX0,WX1+.12,E+1.0,E+1.22,WZ1-.55,WZ1+.12,W); bb(L,WX1-.55,WX1+.12,E+1.0,E+1.22,WZ0,WZ1+.12,W); bb(L,WX0,WX1,E+1.0,E+1.22,WZ0,WZ0+.55,W);
    // monitor: sheet-clad upstand, a ribbon of clerestory glass each side, low twin-slope roof with its own ridge cap
    { block(MX0,MX1,MZ0,MZ1,E,MH,m.slab); const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar}), Mz=face('z',MZ1), Mzb=fl(face('z',MZ0)), Mx=face('x',MX1), Mxb=fl(face('x',MX0));
      [Mz,Mzb].forEach(F=>{ skin(F,MX0+.05,MX1-.05,E+RISE-.4,E+RISE+.5,{cols:BASE}); glaze(F,MX0+.3,MX1-.3,E+RISE+.55,MH-.45,14,1,{warm:.12}); skin(F,MX0+.05,MX1-.05,MH-.4,MH,{}); });
      [Mx,Mxb].forEach(F=>skin(F,MZ0+.05,MZ1-.05,E+RISE-.4,MH,{}));
      [1,-1].forEach(s=>roof([MX0-.3,MH+MR,ZC],[MX1-MX0+.6,0,0],[0,-MR,s*2.95],m.sheetX,1.5,1.6)); ridge([MX0-.3,MH+MR+.25,ZC],[MX1+.3,MH+MR+.25,ZC]);
      [MZ0-.35,MZ1+.35].forEach(z=>bb(L,MX0-.3,MX1+.3,MH-.12,MH+.06,z-.12,z+.12,W));
      for(let x=MX0+2;x<MX1-1;x+=4.2) [MZ0,MZ1].forEach((z,k)=>L.push([bg([x,MH-.4,z+(k?.15:-.15)],[x,yAt(z+(k?1.1:-1.1)),z+(k?1.1:-1.1)],.05,.05,4),[150,156,160]])); }
    // far slope: one skylight strip of small lapped panes, a row of smoke vents
    { const S=[]; for(let x=WX0+1.4;x<WX1-1.6;x+=1.05) for(let k=0;k<2;k++){ const z=-7.4+k*.9; S.push([at(GEO(.9,.16,.8),x+.45,yAt(z)+.46,z,ang(z),0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104],[96,130,140]]),.35)]); } mesh(S,m.pane);
      [-6.2,-1.8,2.6,7.0].forEach(x=>{ const z=-11.2, y=yAt(z); bb(L,x-.9,x+.9,y,y+.55,z-.7,z+.7,[176,184,188]); [-.45,.45].forEach(o=>bb(L,x+o-.42,x+o+.42,y+.55,y+.68,z-.75,z+.75,shade([60,68,74],.1))); }); }
    // near slope: two solar arrays of small cells on low frames, a grating walkway with a rail, rooftop units and ducts
    { const P=[]; [[WX0+1.2,WX0+8.6],[WX0+9.8,WX0+16.4]].forEach(([a,b])=>{ for(let x=a;x<b-.5;x+=1.1) for(let z=4.4;z<9.4;z+=1.25){ const y=yAt(z+.6)+.35; P.push([at(GEO(1.0,.07,1.15),x+.5,y,z+.6,ang(z)+.12,0,0),shade(pick([[40,58,84],[46,64,92],[36,52,76]]),.2)]); } for(let x=a;x<b;x+=2.2) [4.6,9.0].forEach(z=>bb(L,x,x+.12,yAt(z),yAt(z)+.38,z,z+.12,[150,156,160])); }); mesh(P,m.pane);
      const wz=11.0; for(let x=WX0+1;x<WX1-1;x+=1.2) bb(L,x,x+1.1,yAt(wz)+.06,yAt(wz)+.16,wz-.5,wz+.5,shade([96,104,110],.1)); for(let x=WX0+1;x<=WX1-1;x+=2.4) bb(L,x,x+.07,yAt(wz),yAt(wz)+1.1,wz-.56,wz-.49,YEL); bb(L,WX0+1,WX1-1,yAt(wz)+1.05,yAt(wz)+1.12,wz-.56,wz-.49,YEL);
      unit(6.6,yAt(5.0),5.0,2.8,1.4,3.0,2); unit(9.6,yAt(9.2),9.2,1.6,1.2,1.8); unit(-6.4,yAt(-9.8),-9.8,2.2,1.2,2.4,1);
      const D=[]; D.push([bg([6.6,yAt(3.2)+.7,3.4],[6.6,yAt(1.9)+.7,MZ1+.1],.32,.32,8),[176,182,186]],[bg([-6.4,yAt(-8.4)+.6,-8.5],[-6.4,yAt(-3.6)+.6,MZ0-.1],.28,.28,8),[176,182,186]]); mesh(D); } }

  // ---------- truck docks on +X: shelters, shutters, bumpers, levelers, canopy, lamps, apron ----------
  { DOCKS.forEach((c,i)=>{ const open=c===OPEN; FX.bb(L,c-DW-.42,c-DW,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c+DW,c+DW+.42,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c-DW-.42,c+DW+.42,DTOP,DTOP+.42,0,.95,[30,30,32]);
      if(open){ shutter(FX,c-DW,c+DW,DTOP-.6,DTOP,[196,202,204]); } else shutter(FX,c-DW,c+DW,SILL,DTOP,[196,202,204]);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0);
      FX.bb(L,c-.4,c+.4,DTOP+.55,DTOP+.85,0,.95,DK); FX.bb(Q,c-.32,c+.32,DTOP+.43,DTOP+.55,.12,.88,LT);
      FX.bb(L,c-.45,c+.45,DTOP+.9,DTOP+1.6,0,.18,[44,98,150]); FX.bb(L,c-.18,c+.18,DTOP+1.05,DTOP+1.45,.18,.24,[240,244,244]);
      [c-DW-.9,c+DW+.9].forEach(s=>FX.bb(L,s-.14,s+.14,0,1.2,.6,.88,YEL)); });
    bigdoor(FX,DRIVE[0],DRIVE[1],4.4,[176,182,184]); FX.bx(DRIVE[0]-.6,DRIVE[1]+.6,0,.14,0,3.4,m.slab);
    // canopy over the docks: sheets falling outward, white fascia, hanger rods
    const z0=WZ0+.4, z1=6.4; roof([WX1+.05,CAN+.3,z0],[0,0,z1-z0],[CD,-.3,0],m.sheetZ,1.35,1.8); bb(L,WX1+CD-.05,WX1+CD+.2,CAN-.25,CAN+.25,z0-.05,z1+.05,W); bb(L,WX1,WX1+CD,CAN-.35,CAN-.1,z0,z0+.2,W); bb(L,WX1,WX1+CD,CAN-.35,CAN-.1,z1-.2,z1,W);
    for(let z=z0+.6;z<z1;z+=3.8) L.push([bg([WX1+.3,CAN+2.6,z],[WX1+CD-.2,CAN+.1,z],.06,.06,4),DK]);
    // apron: concrete slabs in front of the docks, yellow guide lines
    for(let i=0;i<2;i++) for(let j=0;j<8;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
    DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+.6,WX1+5,.12,.15,c+o-.06,c+o+.06,YEL))); }

  // ---------- high-bay store: tall, darker blue-grey sheets, rack window on the shaded side, sign on the sun side ----------
  { block(HX0,HX1,HZ0,HZ1,0,HH,m.slab); const win=[HX0+2,HX1-2,3.4,19.4], winX=[-12.4,2.4,E+2.6,HH-2.2];
    skin(HZf,HX0+.1,HX1-.1,.05,2.2,panels); skin(HZf,HX0+.1,HX1-.1,2.25,HH-.1,{cols:HB,holes:[win,[HX0+1,HX1-1,21,27.6]]}); skin(HXf,HZ0+.1,HZ1-.1,E+1.2,HH-.1,{cols:HB,holes:[winX]}); skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HH-.1,{cols:HB}); skin(flip(face('z',HZ0)),HX0+.1,HX1-.1,.05,HH-.1,{cols:HB});
    // rack windows: dark bay, blue uprights, orange beams, loaded pallets, slim white mullions
    const rackwin=(F,[a,b,y0,y1],ns,nm,mt)=>{ F.bx(a,b,y0,y1,0,.06,m.black); const R=[],lv=1.9; for(let y=y0+.2;y<y1-.4;y+=lv){ F.bb(R,a,b,y,y+.16,.12,.26,[230,120,40]); for(let s=a+.15;s<b-1;s+=1.32) if(((s*7+y*3)|0)%5) F.bb(R,s,s+1.1,y+.16,y+lv-.32,.06,.3,shade(pick([[150,120,84],[168,172,170],[160,128,90],[140,112,80]]),.22)); }
      for(let s=a+.1;s<b;s+=(b-a)/ns) F.bb(R,s-.08,s+.08,y0,y1,.08,.24,BLU); mesh(R,mt); const M=[]; for(let s=a;s<=b+.01;s+=(b-a)/nm) F.bb(M,s-.1,s+.1,y0,y1,.34,.52,W); for(let y=y0;y<=y1+.01;y+=(y1-y0)/Math.round((y1-y0)/2.6)) F.bb(M,a,b,y-.1,y+.1,.34,.5,W); mesh(M); };
    rackwin(HZf,win,2,4,m.sign); rackwin(HXf,winX,5,8,m.any);
    // pallet sign on the shaded face, high up: dark board, pale pallet with boxes
    { const c=(HX0+HX1)/2,y=24.3,F=HZf; F.bx(HX0+1,HX1-1,21,27.6,.02,.25,m.black); const G=[]; F.bb(G,c-2.8,c+2.8,y-2.2,y-1.85,.25,.42,[226,214,180]); [-2.5,-.2,2.0].forEach(o=>F.bb(G,c+o,c+o+.5,y-2.6,y-2.2,.25,.42,[226,214,180])); [[-2.6,-.1,-1.7,.4],[.1,2.6,-1.7,.4],[-1.3,1.3,.55,2.3]].forEach(([s0,s1,a,b])=>F.bb(G,c+s0,c+s1,y+a,y+b,.25,.42,[226,214,180])); mesh(G,m.sign); }
    const y=flat(HX0,HX1,HZ0,HZ1,HH,{p:1.0}); trim(HXf,HZ0,HZ1,HH-.7,.5); trim(HZf,HX0,HX1,HH-.7,.5); posts(HZf,[HX0+.3,HX1-.3],2.2,HH,.26,.42); posts(HXf,[HZ0+.3,HZ1-.3],E,HH,.26,.42);
    unit(-14.6,y,-9.4,2.6,1.3,3.4,2); unit(-12,y,-2,2.2,1.2,2.4); bb(L,-17,-15.4,y,y+1.2,0,3.6,[176,184,188]); bb(L,-17.2,-15.2,y+1.2,y+1.35,-.2,3.8,DK);
    [[HX1,HZ1],[HX1,HZ0],[HX0,HZ1]].forEach(([x,z])=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,HH+1.22,z)); }

  // ---------- office pod: two storeys of glazing between white spandrels, entrance on the shaded front ----------
  { block(OX0,OX1,OZ0,OZ1,0,OH,m.slab); [[OZf,OX0,OX1],[OXf,OZ0,OZ1]].forEach(([F,a,b])=>{ F.bx(a,b,0,.6,0,.3,m.slab); glaze(F,a+.4,b-.4,.9,4.0,Math.round((b-a)/1.25),2,{warm:.22}); glaze(F,a+.4,b-.4,5.2,8.4,Math.round((b-a)/1.25),2,{warm:.22}); F.bb(L,a,b,4.15,5.05,0,.4,W); F.bb(L,a,b,8.55,OH,0,.4,W); });
    posts(OZf,[OX0+.2,OX1-.2],0,OH,.22,.5); posts(OXf,[OZ0+.2,OZ1-.2],0,OH,.22,.5); const y=flat(OX0,OX1,OZ0,OZ1,OH,{p:.7,o:.25}); trim(OXf,OZ0,OZ1+.2,OH+.35,.45); trim(OZf,OX0,OX1+.2,OH+.35,.45);
    // entrance: glass doors, canopy, steps; name board with a box mark
    OZf.bb(L,3.2,5.8,0,3.1,.4,.5,DK); OZf.bb(L,3.4,5.6,.1,2.9,.5,.6,[96,150,166]); OZf.bb(L,2.6,6.4,3.3,3.55,0,2.2,DK); OZf.bb(L,2.8,6.2,0,.18,0,1.6,[190,190,184]); OZf.bb(Q,3.4,5.6,3.18,3.3,.2,2.0,LT);
    unit(8.6,y,15.8,2.2,1.1,2.4); [[OX1,OZ1]].forEach(([x,z])=>add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,OH+1.0,z)); }

  // ---------- sprinkler tank and pump house in the shaded corner ----------
  silo(TX,TZ,TR,TH,{rows:5,n:16,q:[196,200,198],band:1.0}); bx(-11,-9.2,0,3.2,7.8,12.2,m.slab); bx(-11.1,-9.1,3.2,3.5,7.7,12.3,m.steel); pipe(L,[[TX+TR,1.2,TZ],[-11,1.2,TZ]],.22,[206,60,44]); pipe(L,[[-9.2,1.2,11],[-9.2,1.2,WZ1+.1]],.2,[206,60,44]);

  // ---------- finish: gutters, downpipes, lamps, ladder, door, markings ----------
  { [-8.4,-1.8,4.6,11.4].forEach(x=>pipe(L,[[x,E-.2,WZ1+.35],[x,.2,WZ1+.35]],.13,W)); [-13.4,-9.4,8].forEach(z=>pipe(L,[[WX1+.35,E-.2,z],[WX1+.35,CAN+.6,z]],.13,W)); pipe(L,[[WX1+.35,CAN-.4,-13.4],[WX1+.35,.2,-13.4]],.13,W);
    // staff door and lamps on the shaded long wall
    FZ.bb(L,-5.1,-3.3,.1,3.0,0,.34,W); FZ.bb(L,-4.9,-3.5,.15,2.8,.2,.44,[44,98,150]); FZ.bb(L,-5.5,-2.9,3.2,3.4,0,1.4,DK); [-7,-.6].forEach(s=>{ FZ.bb(L,s-.4,s+.4,6.9,7.2,0,.9,DK); FZ.bb(Q,s-.32,s+.32,6.78,6.9,.12,.84,LT); });
    // caged ladder up the high-bay corner from the hall roof
    for(let y=E+.6;y<HH+.8;y+=.55) HXf.bb(L,HZ1-1.6,HZ1-.8,y,y+.09,.3,.42,DK); [HZ1-1.65,HZ1-.8].forEach(s=>HXf.bb(L,s,s+.1,E+.4,HH+1.4,.28,.44,DK)); [E+3,E+6,E+9,E+12].forEach(y=>HXf.bb(L,HZ1-1.85,HZ1-.55,y,y+.12,.2,1.0,YEL));
    // corner trims
    bb(L,WX1-.1,WX1+.26,2.2,E,WZ1-.1,WZ1+.26,W); bb(L,WX1-.1,WX1+.26,2.2,E,WZ0-.1,WZ0+.2,W); bb(L,HX1-.1,HX1+.24,0,HH,HZ1-.1,HZ1+.24,W);
    mesh(L); mesh(Q,m.sign); }

  // ---------- goods on the apron: pallets of crates, sawn timber, steel bundles; one forklift ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); };
    [[16,-12.6,2,[176,140,96]],[16,-11.4,3,[176,140,96]],[17.2,-12,2,[214,216,212]],[16.2,5.6,2,[150,176,120]],[17.4,5.6,1,[176,140,96]]].forEach(q=>pal(...q));
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,15.2,17.6,.2+k*.36,.52+k*.36,6.9+j*.5,7.3+j*.5,shade([200,158,102],.25)); [15.6,17.2].forEach(x=>bb(P,x-.1,x+.1,0,.2,6.8,8.3,[90,70,50]));
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,[70,98,122],'box'); }
  tufts([[-18.4,12.6],[13.2,16.6],[17.8,10.4],[-8.8,-14.6]]);
},

// 1: slab poured, dock pits formed, first columns of hall and high-bay, steel and panels on site
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,CONC,PRIMER,YEL,BLU}=H; const L=[];
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,E,{nx:4,nz:5,floors:1,upto:.14}); steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HH,{nx:2,nz:4,floors:3,upto:.1});
  for(let j=0;j<8;j++) bb(L,WX1,WX1+5.2,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
  for(let i=0;i<8;i++) bb(L,-4,6,.5+(i>>1)*.38,.84+(i>>1)*.38,4+(i%2)*.6,4.42+(i%2)*.6,shade(PRIMER[0],.3));
  for(let i=0;i<5;i++) bb(L,-14,-12,.5+i*.26,.72+i*.26,8,13,shade(pick(CONC),.1)); for(let i=0;i<6;i++) bb(L,-6,4,.5+i*.16,.62+i*.16,-9,-6.6,shade([190,198,200],.2));
  for(let i=0;i<6;i++) bb(L,-15,-11,.5+i*.22,.68+i*.22,-12+(i%2)*.4,-11.8+(i%2)*.4,BLU);
  [[WX1+.4,WZ0+.4],[WX1+.4,WZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(14.8,9.6,0);
},

// 2: full frames: hall portal frames, high-bay rack structure rising, office frame; first plinth panels and scaffold
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,mesh,bb,shade,pick,CONC,PRIMER,BLU}=H; const panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, L=[];
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,E,{nx:4,nz:5,floors:1}); for(let i=1;i<5;i++){ const z=WZ0+.3+(WZ1-WZ0-.6)*i/5; bb(L,WX0+.3,WX1-.3,E-.4,E,z-.14,z+.14,shade(PRIMER[1],.2)); }
  // the high-bay is a rack building: rack frames go up first, then the skin
  for(let x=HX0+.6;x<HX1-.4;x+=2.7) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4){ bb(L,x-.1,x+.1,.5,HH*.72,z-.1,z+.1,BLU); bb(L,x-.1,x+.1,.5,HH*.72,z+1.1-.1,z+1.1+.1,BLU); }
  for(let y=2.4;y<HH*.72;y+=1.9) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4) [z,z+1.1].forEach(q=>bb(L,HX0+.5,HX1-.5,y,y+.14,q-.08,q+.08,[230,120,40]));
  steelframe(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OH,{nx:3,nz:1,floors:2});
  skin(face('x',WX1),WZ0+.1,WZ1-.1,.05,2.2,{...panels,holes:DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]).concat([[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]])});
  skin(face('z',WZ1),WX0+.1,OX0-.1,.05,2.2,panels); scaffold(face('z',WZ1),WX0+.2,OX0-.4,E-1.4);
  for(let i=0;i<6;i++) bb(L,14,17,.1+i*.22,.3+i*.22,-6,-3.6,shade(pick(CONC),.1)); mesh(L); siteboard(14.8,9.6,0);
},

// 3: hall clad and roofed except the far end, docks without doors, high-bay skinned two thirds up, office glazed below
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,glaze,trim,roof,mesh,bb,bx,shade,pick,CONC,PRIMER,BLU,posts}=H; const panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, L=[];
  const BASE=[[96,106,114],[88,98,106],[104,114,122],[92,102,110]], HB=[[128,142,152],[118,132,143],[136,150,160],[122,136,147]];
  const FX=face('x',WX1), FZ=face('z',WZ1), HZf=face('z',HZ1), HXf=face('x',HX1), dockH=DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]);
  block(WX0,WX1-.3,WZ0,WZ1-.3,0,E-.3,m.black); bx(WX0,WX1,0,.5,WZ0,WZ1,m.slab); DOCKS.forEach(c=>FX.bx(c-DW-.2,c+DW+.2,SILL,DTOP+.2,-.4,.02,m.inC));
  skin(FX,WZ0+.1,WZ1-.1,.05,2.2,{...panels,holes:[...dockH,[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]]}); skin(FX,WZ0+.1,WZ1-.1,2.25,6.4,{cols:BASE,holes:[...dockH,[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]]}); skin(FX,WZ0+.1,WZ1-.1,6.4,E-.4,{}); trim(FX,WZ0,WZ1,E-.6,.5);
  skin(FZ,WX0+.1,OX0-.1,.05,2.2,panels); skin(FZ,WX0+.1,-2,2.25,E-.4,{cols:BASE}); steelframe(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,E,{nx:4,nz:5,floors:1,brace:0});
  // roof: sheets on the front half, black underlay on the far slope
  roof([WX0+.3,E+RISE,ZC],[WX1-WX0-.6,0,0],[0,-RISE,WZ1-ZC-.3],m.sheetX,1.5,1.8); bx(WX0+.3,WX1-.3,E,E+.25,WZ0+.3,ZC,m.black);
  { const F=[]; for(let x=MX0;x<=MX1+.01;x+=(MX1-MX0)/4) [MZ0,MZ1].forEach(z=>bb(F,x-.12,x+.12,E,MH,z-.12,z+.12,PRIMER[0])); [MZ0,MZ1].forEach(z=>bb(F,MX0,MX1,MH-.25,MH,z-.12,z+.12,PRIMER[0])); for(let x=MX0;x<=MX1+.01;x+=(MX1-MX0)/4) bb(F,x-.1,x+.1,MH-.25,MH,MZ0,MZ1,PRIMER[0]); mesh(F); }
  // high-bay: racks inside, skin up two thirds, top still open frame
  block(HX0+.2,HX1-.2,HZ0+.2,HZ1-.2,.5,HH*.66,m.black); skin(HZf,HX0+.1,HX1-.1,.05,2.2,panels); skin(HZf,HX0+.1,HX1-.1,2.25,HH*.66,{cols:HB}); skin(HXf,HZ0+.1,HZ1-.1,E+1.2,HH*.66,{cols:HB});
  steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HH,{nx:2,nz:4,floors:3,brace:0}); for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,x-.1,x+.1,HH*.66,HH-.6,z-.1,z+.1,BLU);
  for(let y=HH*.66+1;y<HH-1;y+=1.9) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,HX0+.6,HX1-.6,y,y+.14,z-.08,z+.08,[230,120,40]);
  // office: frame, lower floor glazed
  block(OX0,OX1,OZ0,OZ1,0,.6,m.slab); steelframe(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OH,{nx:3,nz:1,floors:2,brace:0}); glaze(face('z',OZ1),OX0+.4,OX1-.4,.9,4.0,9,2,{warm:.1}); glaze(face('x',OX1),OZ0+.4,OZ1-.4,.9,4.0,4,2,{warm:.1}); bx(OX0,OX1,4.15,4.6,OZ0,OZ1,m.deck);
  scaffold(FZ,-2,OX0-.4,E-1.2); for(let i=0;i<6;i++) bb(L,14,17,.1+i*.22,.3+i*.22,-6,-3.6,shade([190,198,200],.1)); mesh(L); siteboard(14.8,9.6,0);
},

// 1: hit hard: hall roof gone and walls torn, canopy hanging, high-bay burnt open with bent racks, tank still standing
destroyed1(H){
  const {m,face,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,silo,block,truck}=H; const L=[], FX=face('x',WX1), FZ=face('z',WZ1);
  scorch(HX0,WX1+4,WZ0,OZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.slab);
  steelframe(WX0+.6,WX1-.6,WZ0+.6,WZ1-.6,E,{nx:4,nz:5,floors:1,upto:.6,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(FX,WZ0,WZ1,s=>s<-8?9.5:s<1?5.5-Math.abs(s+3)*.4:7.5); broken(FZ,WX0,OX0,s=>8-Math.abs(s+4)*.6); broken(face('x',WX0+.4),HZ1,WZ1,s=>9); broken(face('z',WZ0+.4),WX0,WX1,s=>9-Math.max(0,s)*.35);
  DOCKS.forEach(c=>FX.bb(L,c-DW-.42,c+DW+.42,.75,1.3,0,.42,[22,22,22])); trim(FX,WZ0+.2,-9,6,.3);
  // canopy torn off one end, sheets hanging
  L.push([bg([WX1+.1,CAN,WZ0+.4],[WX1+2.4,1.0,-6],.2,.2,4),[60,56,52]]); for(let i=0;i<5;i++) bb(L,WX1+.4+i*.4,WX1+.8+i*.4,.2,1.0+i*.6,-12+i*1.2,-10.8+i*1.2,shade(pick(BURNT),.3));
  // high-bay: walls burnt, rack frames standing and bent
  broken(face('z',HZ1),HX0,HX1,s=>9-Math.abs(s+13.5)*.9); broken(face('x',HX1),HZ0,HZ1,s=>s<-6?13:8); broken(face('x',HX0+.4),HZ0,HZ1,s=>12-Math.max(0,s+4)*.6); broken(face('z',HZ0+.4),HX0,HX1,s=>12.5+Math.sin(s)*1.5);
  // the rack frames outlast the skin: blue uprights leaning, orange beams sagging
  for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4){ const h=15+Math.abs((x*3+z*7)|0)%4*2.4, lean=((x+z)|0)%2?.9:-.6; [0,1.1].forEach(o=>L.push([bg([x,0,z+o],[x+lean,h,z+o+.3],.13,.13,4),[56,86,130]])); for(let y=2.4;y<h-1;y+=1.9) if(((y*5+x)|0)%3) L.push([bg([x,y,z],[x+2.6,y-.3-((x|0)%2)*.8,z],.09,.09,4),[150,84,44]]); }
  silo(TX,TZ,TR,TH*.85,{rows:4,n:16,q:[120,116,110],dome:0});
  rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4,190,{ember:.1}); { const x0=WX1+.5; bb(L,x0,x0+6.4,.7,1.05,-.9,1.3,[40,38,36]); for(let i=0;i<8;i++) bb(L,x0+i*.8,x0+i*.8+.74,1.05,3.4-(i>4?(i-4)*.5:0),-1.1,1.5,shade(pick(BURNT),.3)); [[x0+1,-1],[x0+1,1.4],[x0+2.2,-1],[x0+2.2,1.4]].forEach(([x,z])=>L.push([bg([x,.55,z-.2],[x,.55,z+.2],.55,.55,10),[26,24,22]])); bb(L,x0+6.4,x0+8.2,.7,2.4,-.8,1.2,[64,60,56]); } rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,5,90,{ember:.1}); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); broken(face('z',OZ1),OX0,OX1,s=>4-Math.abs(s-6)*.4); broken(face('x',OX1),OZ0,OZ1,s=>5);
  mesh(L);
},

// 2: low heap; the dock bumper line and a stand of bent blue rack uprights are what is left
destroyed2(H){
  const {m,face,broken,rubble,scorch,mesh,bb,bg,block}=H; const L=[];
  scorch(HX0,WX1+4,WZ0,OZ1); scorch(HX0,WX1,WZ0,WZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.deck); block(HX0,HX1,HZ0,HZ1,0,.4,m.deck);
  broken(face('x',WX1),WZ0,WZ1,s=>1.4); broken(face('z',WZ0+.4),HX0,WX1,s=>2.2); broken(face('x',HX0+.4),HZ0,HZ1,s=>3.4);
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.6,240); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,140); rubble(OX0,OX1,OZ0,OZ1,1.2,40);
  DOCKS.forEach(c=>bb(L,WX1,WX1+.42,.75,1.3,c-1.3,c-.9,[22,22,22]));
  [[-16.2,-11],[-13.5,-11],[-16.2,-6.6],[-10.8,-6.6]].forEach(([x,z],i)=>{ L.push([bg([x,0,z],[x+1.6,5.0-i*.5,z+.8],.14,.14,4),[60,92,140]]); L.push([bg([x,0,z+1.1],[x+1.2,4.6-i*.5,z+1.6],.14,.14,4),[60,92,140]]); bb(L,x,x+2.2,2.2-i*.3,2.34-i*.3,z-.08,z+.08,[110,66,40]); });
  L.push([bg([TX-TR,.6,TZ],[TX+TR,1.6,TZ+1],1.4,1.4,10),[110,106,100]]); mesh(L);
}});
}
