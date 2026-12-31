// Japanese market hall (jp-depot), 3 × 3 tiles: the same plan as `depot`. Kept: the big storage hall with its five truck docks and drive-in door on the
// sunny side, one dock open with goods inside, the canopy, the tall high-bay store behind, the office on the front corner, the tank, truck, forklift, goods.
// Japanese: the hall is a row of three white storehouses with gables to the sun on a black-and-white net wall under silver tiles, the board 市場 (market)
// on the middle one; a tiled canopy with dark red and ochre curtains and cream lanterns over the docks; the high-bay store in charred black boards with a
// white top storey; the office a merchant house with timber lattice.
{
const WX0=-9, WX1=11.8, WZ0=-14, WZ1=13;                           // storage hall
const KURA=[[-14,-5.5,13.8,4.0],[-5.5,6.2,15.6,4.9],[6.2,13,13.8,3.5]];   // its three storehouses: z range, eaves, roof rise
const HX0=-17.6, HX1=-9, HZ0=-13.8, HZ1=5.6, HH=28.4;               // high-bay store behind the hall
const OX0=1, OX1=12.2, OZ0=WZ1, OZ1=18, OH=8.6;                    // two-storey office on the front corner
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5;   // dock doors on +X: centres, half width, sill, head
const DRIVE=[8.4,11.6], NET=6.3, TX=-14, TZ=10, TR=2.8, TH=11;       // drive-in door, top of the net wall, sprinkler tank

registerBuilding({ id:'jp-depot', name:'Japanese Market Hall', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const C=JP(H), {flip}=C, {CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,hazard,shutter,mesh,block,pipe,silo,bigdoor,YEL,forklift,truck,tufts}=H, P=()=>shade(C.POST,.1);
  const DK=[52,60,66], LT=[255,226,160], FX=face('x',WX1), FZ=face('z',WZ1), HXf=face('x',HX1), HZf=face('z',HZ1), L=[], Q=[];

  // ---------- storage hall: solid core with a lit bay behind the open dock door ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7, T=13.8;
    block(WX0,WX1-.3,WZ0,c0,0,T,m.slab); block(WX0,WX1-.3,c1,WZ1-.3,0,T,m.slab); block(WX0,ix,c0,c1,0,T,m.slab); block(ix,WX1-.3,c0,c1,0,SILL,m.slab); block(ix,WX1-.3,c0,c1,DTOP+.6,T,m.slab); block(WX0+.05,WX1-.3,KURA[1][0]+.05,KURA[1][1]-.05,T,KURA[1][2],m.slab);
    // inside: lit floor, back wall, racks with pallets
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,[120,126,130]); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,[230,120,40])); });
    [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); });
    mesh(R,m.sign); }


  // three storehouses side by side: net wall, white plaster, heavy shutters, gables to the sun
  { const dockH=DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]), drv=[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3]; C.namako(FX,WZ0,WZ1,.05,NET,{p:2.1,w:.3,holes:[...dockH,drv]});
    KURA.forEach(([a,b,e,r],i)=>{ const c=(a+b)/2,hs=i===1?[]:[-1.9,1.9].map(d=>C.kurawin(FX,c+d*(i?.85:1),10.4,{w:1.05,h:1.5})); C.wall(FX,a,b,NET,e,'plaster',{holes:hs}); FX.bb(L,a,b,NET-.1,NET+.2,0,.36,C.WHT); FX.bb(L,a,b,e-1.5,e-1.15,0,.36,C.WHT);
      C.tileroof({x0:WX0,x1:WX1,z0:a,z1:b,y:e,h:r,over:.8,verge:.7,kind:'gable',ax:'x',gable:'white',tw:.95,th:.85}); C.kurawin(face('x',WX1+.1),c,e+r*.3,{w:.8,h:.9}); }); C.hsign(FX,(KURA[1][0]+KURA[1][1])/2,10.8,'市場',{size:3.7,style:'white',d:.45});
    const kz=[-6.5,-2.2].map(x=>C.kurawin(FZ,x,10.2,{w:1.1,h:1.5})), kd=C.kuradoor(FZ,-4.2,0,{w:1.7,h:3}), up=[4,8.8].map(x=>C.kurawin(FZ,x,12.1,{w:1,h:1.1})); C.namako(FZ,WX0,OX0,.05,NET,{p:2.1,w:.3,holes:[kd]}); C.wall(FZ,WX0,WX1,NET,KURA[2][2],'plaster',{holes:[...kz,...up,[OX0,WX1,0,OH-.4]]}); FZ.bb(L,WX0,OX0,NET-.1,NET+.2,0,.36,C.WHT);
    C.wall(flip(face('z',WZ0)),HX1,WX1,.05,NET,'yaki',{}); C.wall(flip(face('z',WZ0)),HX1,WX1,NET,KURA[0][2],'plaster',{}); C.wall(flip(face('x',WX0)),HZ1,WZ1,.05,NET,'yaki',{}); C.wall(flip(face('x',WX0)),HZ1,WZ1,NET,KURA[2][2],'plaster',{}); C.wall(face('z',KURA[1][1]),WX0,WX1,13.6,KURA[1][2],'plaster',{}); C.wall(flip(face('z',KURA[1][0])),WX0,WX1,13.6,KURA[1][2],'plaster',{}); }

  // ---------- truck docks on +X: shelters, shutters, bumpers, tiled canopy with curtains and lanterns, apron ----------
  { DOCKS.forEach((c,i)=>{ const open=c===OPEN; FX.bb(L,c-DW-.42,c-DW,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c+DW,c+DW+.42,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c-DW-.42,c+DW+.42,DTOP,DTOP+.42,0,.95,[30,30,32]);
      if(open){ shutter(FX,c-DW,c+DW,DTOP-.6,DTOP,[196,202,204]); } else shutter(FX,c-DW,c+DW,SILL,DTOP,[196,202,204]);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0); C.noren(face('x',WX1+1.95),c,3.1,6.85,{h:1.5,n:4,q:i%2?C.OCHRE:C.AKA,d:.1}); });
    bigdoor(FX,DRIVE[0],DRIVE[1],4.4,[176,182,184]); FX.bx(DRIVE[0]-.6,DRIVE[1]+.6,0,.14,0,3.4,m.slab); FX.bb(L,DRIVE[0]-.9,DRIVE[1]+.9,4.9,5.35,0,.8,P());
    const z0=WZ0+.2,z1=6.4; C.hisashi(FX,z0,z1,7.0,2.7,{h:1.15,tw:.85,th:.75,eave:'wood'}); C.hisashi(FX,DRIVE[0]-1.1,DRIVE[1]+1.1,5.7,1.9,{h:.85,tw:.8,th:.7}); [z0+.3,-9.3,-5.5,-1.7,2.1,z1-.4].forEach(z=>{ bb(L,WX1+1.85,WX1+2.15,.12,7,z-.15,z+.15,P()); bb(L,WX1+1.75,WX1+2.25,.1,.6,z-.25,z+.25,C.ISHI[2]); }); bb(L,WX1+1.85,WX1+2.1,6.75,7,z0,z1,P()); C.chochin(face('x',WX1+1.9),[-9.3,-5.5,-1.7,2.1],5.2,{r:.4,h:1.15,d:.55});
    // apron: concrete slabs in front of the docks, yellow guide lines
    for(let i=0;i<2;i++) for(let j=0;j<8;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
    DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+.6,WX1+5,.12,.15,c+o-.06,c+o+.06,YEL))); }

  // ---------- high-bay store: charred boards, white top storey, tall lattice windows, silver roof ----------
  { const o={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, YB=21.6, c=(HX0+HX1)/2, HB=[HZf,flip(face('x',HX0)),flip(face('z',HZ0))]; block(HX0+.05,HX1-.05,HZ0+.05,HZ1-.05,0,HH,m.black);
    const wz=[[4,7.4],[10,13.4],[16,19.4]].map(([a,b])=>C.koshi(HZf,HX0+1.3,HX1-1.3,a,b,{step:.62,warm:.4})), kz=[c-2.1,c+2.1].map(s=>C.kurawin(HZf,s,24.6,{w:1.1,h:1.7})), kx=C.spread(HZ0,HZ1,5).map(s=>C.kurawin(HXf,s,24.6,{w:1.1,h:1.7}));
    C.wall(HXf,HZ0,HZ1,14,YB,'yaki',{}); C.wall(HXf,HZ0,HZ1,YB,HH,'plaster',{holes:kx}); HB.forEach((F,i)=>{ const a=i===1?HZ0:HX0,b=i===1?HZ1:HX1; C.wall(F,a,b,.05,YB,'yaki',{holes:i?[]:wz}); C.wall(F,a,b,YB,HH,'plaster',{holes:i?[]:kz}); [a+.2,b-.2].forEach(s=>F.bb(L,s-.2,s+.2,.05,YB,0,.36,P())); F.bb(L,a,b,YB-.2,YB+.2,0,.44,C.WHT); if(!i) [8.7,14.7].forEach(y=>F.bb(L,a,b,y-.18,y+.18,0,.36,P())); }); HXf.bb(L,HZ0,HZ1,YB-.2,YB+.2,0,.44,C.WHT); C.spread(HZ0,HZ1,5).forEach(s=>HXf.bb(L,s-.18,s+.18,16,YB,0,.34,P()));
    C.tileroof({...o,y:HH,h:3.3,over:.85,verge:.7,kind:'gable',ax:'z',gable:'white',tw:.95,th:.85}); add(new THREE.SphereGeometry(.26,8,6),m.lamp,c,HH+4.7,HZ1); bb(L,c-.08,c+.08,HH+3,HH+4.6,HZ1-.08,HZ1+.08,DK); }

  // ---------- office on the corner: merchant house, timber lattice below, low lattice windows above ----------
  { const o={x0:OX0,x1:OX1,z0:OZ0+.6,z1:OZ1}, A=face('z',OZ1), B=face('x',OX1), W=flip(face('x',OX0)); block(OX0+.05,OX1-.05,OZ0-.1,OZ1-.05,0,OH,m.black);
    const ha=[C.koshi(A,1.7,4.6,.7,3.4,{warm:.8}),C.koshi(A,8.4,11.5,.7,3.4,{warm:.8}),C.shoji(A,5.1,7.9,.15,3.2,{n:4}),...[3.3,6.6,9.9].map(x=>C.koshi(A,x-1.2,x+1.2,5.5,7.3,{warm:.6}))], hb=[C.koshi(B,OZ0+.7,OZ1-.6,.7,3.4,{warm:.8}),C.koshi(B,OZ0+.9,OZ1-.8,5.5,7.3,{warm:.6})];
    C.wall(A,OX0,OX1,.02,OH,'timber',{nx:4,foot:.6,rails:[.52],holes:ha}); C.wall(B,OZ0,OZ1,.02,OH,'timber',{nx:2,foot:.6,rails:[.52],holes:hb}); C.wall(W,OZ0,OZ1,.02,OH,'timber',{nx:2,foot:.6}); C.hisashi(A,OX0-.2,OX1+.2,4.0,1.15,{h:.65,tw:.66,th:.55}); C.hisashi(B,OZ0+.3,OZ1+.2,4.0,.95,{h:.6,tw:.66,th:.55}); C.tileroof({...o,y:OH,h:2.3,over:.75,verge:.6,kind:'gable',ax:'x',gable:'lattice',eave:'wood',tw:.76,th:.66}); C.noren(A,6.5,3.4,3.75,{h:1,n:4,q:C.OCHRE,d:.5}); bb(L,4.9,8.1,0,.18,OZ1,OZ1+1.1,C.ISHI[2]); C.chochin(A,[4.85,8.15],3.0,{r:.3,h:.85,d:.8}); }

  // ---------- sprinkler tank and pump house in the shaded corner ----------
  silo(TX,TZ,TR,TH,{rows:5,n:16,q:C.TILEW[0],band:1.0}); L.push([at(cy(TR+.2,TR+.2,.35,28),TX,4.6,TZ),C.AKA]); { const o={x0:-11.2,x1:-9.2,z0:7.8,z1:12.2}; C.wallbox(o,.02,3.2,'yaki'); C.tileroof({...o,y:3.2,h:.8,over:.4,verge:.35,kind:'gable',ax:'z',tw:.6,th:.5,band:0}); } pipe(L,[[TX+TR,1.2,TZ],[-11.1,1.2,TZ]],.22,[206,60,44]);
  [-7,-1.2].forEach(s=>{ FZ.bb(L,s-.4,s+.4,6.9,7.2,0,.9,DK); FZ.bb(Q,s-.32,s+.32,6.78,6.9,.12,.84,LT); }); mesh(L); mesh(Q,m.sign);

  // ---------- goods on the apron: pallets of crates, sawn timber, steel bundles; one forklift ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); };
    [[16,-12.6,2,[176,140,96]],[16,-11.4,3,[176,140,96]],[17.2,-12,2,[214,216,212]],[16.2,5.6,2,[150,176,120]],[17.4,5.6,1,[176,140,96]]].forEach(q=>pal(...q));
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,15.2,17.6,.2+k*.36,.52+k*.36,6.9+j*.5,7.3+j*.5,shade([200,158,102],.25)); [15.6,17.2].forEach(x=>bb(P,x-.1,x+.1,0,.2,6.8,8.3,[90,70,50]));
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,[150,44,38],'box'); }
  tufts([[-18.2,12.6],[13.2,16.6],[17.8,10.4],[-8.8,-14.6]]);
}});
}
