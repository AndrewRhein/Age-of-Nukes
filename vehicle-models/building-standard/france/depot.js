// French warehouse (fr-depot), 3 × 3 tiles: the same plan as `depot`. Kept: the long storage hall with five truck docks and a drive-in door on the
// sunlit side, the raised lantern along its ridge, the tall rack store behind with its rack windows and pallet picture, the two-storey office pod
// on the front corner, the water tank, the truck at the open dock and the goods on the apron.
// French: a canal-side entrepôt. Orange brick with cream stone bands and piers, arched factory windows and a slate gable roof with a hoist beam and the
// board ENTREPÔT, burgundy plank doors with cream numbers under a zinc canopy, a pale concrete rack store with grey-green lattice corners under a
// slate skirt with stone dormers, and a cream stone office with a slate roof.
{
// the French kit with this building's own defaults: northern brick with cream bands, cream stone foot
const FK=H=>{ const C=FR(H),rs=C.rustic,bk=C.brick,bw=C.brokenwall,aw=C.archwins; return {...C, rustic:(F,a,b,c,d,o={})=>rs(F,a,b,c,d,{cols:C.LIME,...o}), brick:(F,a,b,c,d,o={})=>bk(F,a,b,c,d,{cols:C.NBRICK,band:C.CREAM,...o}), brokenwall:(F,a,b,f,o={})=>bw(F,a,b,f,{kind:'nbrick',...o}), archwins:(F,P,w,h,o={})=>aw(F,P,w,h,{cols:C.NBRICK,ring:C.CREAM,q:C.IRON[0],...o}) }; };
// Shared by every state, so nothing shifts between them. Units are metres.
const WX0=-9, WX1=12, WZ0=-14, WZ1=13, E=15.4, RISE=4.6, ZC=-.5;   // storage hall: box, eaves, roof rise, ridge line
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=26.8, HR=3.6;           // rack store behind the hall: box, eave, height of its slate skirt
const OX0=1, OX1=12.6, OZ0=WZ1, OZ1=18.4, OH=8.0;                  // two-storey office pod on the front corner
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5;   // dock doors on +X: centres, half width, sill, head
const DRIVE=[8.2,11.4], CAN=6.7, CD=2.2;                           // drive-in door, dock canopy height and depth
const TX=-14, TZ=10, TR=2.8, TH=10.6;                              // water tank
const MX0=WX0+1.6, MX1=WX1-2.4, MZ0=ZC-2.6, MZ1=ZC+2.6, MH=E+RISE+1.1;   // lantern along the ridge
const PIERS=[-13.55,-9.3,-5.5,-1.7,2.1,6.3,12.55], WINX=[...DOCKS,9.6], WS=8.6, WHT=3.5;   // sunlit face: brick piers, window centres, sill and height
const ZWIN=[-6.6,-2.6,1.4,5.4,9.4], ZP=[-8.55,-4.6,-.6,3.4,7.4,11.55], ZS=10.9, ZH=3.0;          // shaded face: upper windows and piers
const BANDS=[5.6,13.0], RACKZ=[HX0+2,HX1-2,3.4,16.6], RACKX=[-12.2,3.2,20.4,25.2];
const slope=z=>E+RISE*(1-Math.abs(z-ZC)/13.5);                    // roof height over the walls
const roofs=C=>{ const s={mat:'slate'}, z={mat:'zinc',cols:[[126,138,145],[115,127,135],[136,148,154],[107,119,127]]}; return {
  hall:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:E,h:RISE,over:.7,kind:'gable',ax:'x',gable:'brick',gcols:C.NBRICK,...s},
  lantern:{x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:MH,h:1.2,over:.45,kind:'gable',ax:'x',gable:'boards',gcols:C.CREAM,band:0,s:.7,...z},
  store:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HH,h:HR,run:1.15,over:.4,kind:'skirt',...s},
  pod:{x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OH,h:2.5,run:.8,over:.45,kind:'skirt',fine:.8,...s},
  canopy:{kind:'lean',A:[WX1+CD+.2,CAN,6.6],B:[WX1+CD+.2,CAN,WZ0+.2],C:[WX1+.02,CAN+.95,WZ0+.2],D:[WX1+.02,CAN+.95,6.6],band:0,s:.7,...z},
  tank:{kind:'tent',x:TX,z:TZ,r:TR+.1,y:TH,h:2.3,n:8,fine:.8,s:.6,band:0,...s} }; };
const DOORQ=[[128,46,50],[117,41,46],[138,54,56]], WT=[232,228,216], DK=[52,60,66], LT=[255,226,160], ORANGE=[214,112,52], RACKB=[72,106,140];

const kit=H=>{
  const C=FK(H), {m,mesh,face,shade,pick,bb,bg,block}=H, flip=C.flip, FX=face('x',WX1), FZ=face('z',WZ1), PQ=[[206,203,193],[197,194,185],[215,212,203],[189,187,178]];
  const dockH=[...DOCKS.map(c=>[c-DW-.3,c+DW+.3,SILL-.1,DTOP+.3]),[DRIVE[0]-.3,DRIVE[1]+.3,0,4.9]];
  // burgundy plank sliding door on a rail, framed, braced, with a white number; off = how far it is pushed along
  const slider=(F,a,b,y0,y1,num,o=0)=>{ const L=[],n=Math.round((b-a)/.42),e=(b-a)/n; for(let i=0;i<n;i++) F.bb(L,a+o+i*e+.02,a+o+(i+1)*e-.02,y0,y1,.12,.26,shade(pick(DOORQ),.14));
    const q=[92,32,36]; [[y0,y0+.2],[y1-.2,y1],[(y0+y1)/2-.09,(y0+y1)/2+.09]].forEach(([c,d],k)=>{ if(k<2||!num) F.bb(L,a+o,b+o,c,d,.26,.36,q); }); [a+o,b+o-.18].forEach(s=>F.bb(L,s,s+.18,y0,y1,.26,.36,q)); F.bb(L,a-.3,b+.3,y1+.02,y1+.18,.1,.42,DK); mesh(L); if(num){ const T=[]; C.letters(T,F,(a+b)/2+o,(y0+y1)/2,num,1.75,[240,238,228],{d0:.28,d1:.38,weight:.19}); mesh(T,m.sign); } };
  // rack bay behind glass bars: uprights, beams, loaded pallets, pale mullions
  const rackwin=(F,[a,b,y0,y1],nm)=>{ F.bx(a,b,y0,y1,0,.06,m.black); const Q=[],M=[],lv=1.9; for(let y=y0+.2;y<y1-.4;y+=lv){ F.bb(Q,a,b,y,y+.16,.12,.26,ORANGE); for(let s=a+.15;s<b-1;s+=1.32) if(((s*7+y*3)|0)%5) F.bb(Q,s,s+1.1,y+.16,y+lv-.32,.06,.3,shade(pick([[150,120,84],[168,172,170],[160,128,90],[118,134,96]]),.22)); }
    for(let s=a+.1;s<b;s+=(b-a)/(nm+1)) F.bb(Q,s-.08,s+.08,y0,y1,.08,.24,RACKB); mesh(Q,F.ax==='z'?m.sign:m.any); for(let k=0;k<=nm;k++){ const s=a+(b-a)*k/nm; F.bb(M,s-.1,s+.1,y0,y1,.34,.52,WT); } const r=Math.round((y1-y0)/2.6); for(let k=0;k<=r;k++){ const y=y0+(y1-y0)*k/r; F.bb(M,a-.1,b+.1,y-.1,y+.1,.34,.5,WT); } F.bb(M,a-.3,b+.3,y0-.35,y0-.1,0,.6,WT); F.bb(M,a-.3,b+.3,y1+.1,y1+.35,0,.6,WT); mesh(M); };
  const pan=(F,a,b,y0,y1,holes=[])=>C.panels(F,a,b,y0,y1,{w:3,h:2.8,cols:PQ,holes});
  const XW=WINX.map(s=>[s,WS]), ZW=ZWIN.map(s=>[s,ZS]);
  // the two brick fronts up to height y (or to the gable); glass 0 = empty openings
  const brickX=(y=99,{glass=1,sign=1}={})=>{ const h=[...dockH,...C.archholes(XW,2.3,WHT)], up=s=>Math.min(y,slope(s)-.12), top=Math.min(y,E+RISE); if(y>WS+WHT) C.archwins(FX,XW,2.3,WHT,{rise:.5,nx:3,ny:3,glass}); C.rustic(FX,WZ0+.02,WZ1-.02,.02,1.1,{h:.55,holes:dockH}); C.brick(FX,WZ0+.02,WZ1-.02,1.1,top,{holes:h,bands:BANDS.filter(b=>b<y),top:up}); };
  const pierX=(y1=12.9,k=9)=>PIERS.slice(0,k).forEach(z=>C.brick(FX,z-.45,z+.45,1.1,y1,{len:.9,d1:.46,bands:BANDS.filter(b=>b<y1)}));
  const low=[[-7.0,2.4],[-1.3,2.4]], doorZ=[-5.3,-3.1,0,3.3];
  const brickZ=(y=E-.05,{glass=1}={})=>{ const hs=[doorZ,...C.archholes(low,2.0,3.4),...C.archholes(ZW,2.2,ZH)]; if(y>6) C.archwins(FZ,low,2.0,3.4,{rise:.45,nx:2,ny:2,glass}); if(y>ZS+ZH) C.archwins(FZ,ZW,2.2,ZH,{rise:.45,nx:3,ny:2,glass}); C.rustic(FZ,WX0+.02,OX0,.02,1.1,{h:.55,holes:[doorZ]}); C.brick(FZ,WX0+.02,WX1-.02,1.1,y,{holes:hs,bands:BANDS.filter(b=>b<y)}); };
  const pierZ=(y1=E-1.1,k=9)=>ZP.slice(0,k).forEach(x=>C.brick(FZ,x-.42,x+.42,x>.5?10.7:1.1,y1,{len:.84,d1:.44,bands:BANDS.filter(b=>b<y1)}));
  // lantern: rendered upstand and a glass ribbon on both long sides
  const lantern=()=>{ block(MX0,MX1,MZ0,MZ1,E,MH,m.slab); [face('z',MZ1),flip(face('z',MZ0))].forEach(F=>{ H.glaze(F,MX0+.4,MX1-.4,MH-1.55,MH-.25,13,1,{warm:.14}); C.wall(F,MX0+.02,MX1-.02,E+RISE-1.2,MH-.05,'lime',{holes:[[MX0+.3,MX1-.3,MH-1.65,MH-.15]]}); }); [face('x',MX1),flip(face('x',MX0))].forEach(F=>C.wall(F,MZ0+.02,MZ1-.02,E+RISE-1.2,MH-.05,'lime',{})); };
  // crate with a stencilled word on the sides the camera sees
  const crate=(L,T,x0,x1,z0,z1,y,h,q,w)=>{ bb(L,x0+.04,x1-.04,y,y+h,z0+.04,z1-.04,shade(q.map(v=>v*.6),.05)); const n=3; for(let i=0;i<n;i++){ const a=y+h*i/n+.03,b=y+h*(i+1)/n-.03; bb(L,x0,x1,a,b,z0,z1,shade(q,.14)); } for(let i=0;i<4;i++) bb(L,x0+(x1-x0)*i/4+.03,x0+(x1-x0)*(i+1)/4-.03,y+h,y+h+.07,z0,z1,shade(q,.16)); [z0,z1-.16].forEach(z=>bb(L,x1,x1+.07,y,y+h,z,z+.16,shade(q.map(v=>v*.86),.08))); [x0,x1-.16].forEach(x=>bb(L,x,x+.16,y,y+h,z1,z1+.07,shade(q.map(v=>v*.86),.08))); if(w) C.letters(T,face('x',x1),(z0+z1)/2,y+h/2,w,h*.52,q[1]>q[0]?[232,230,218]:[52,40,28],{d0:.03,d1:.1,weight:.17}); };
  return {C,flip,FX,FZ,slider,rackwin,pan,brickX,brickZ,pierX,pierZ,lantern,crate,RF:roofs(C),PQ,dockH}; };

registerBuilding({ id:'fr-depot', name:'French Warehouse', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const {CONC,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,unit,mesh,GEO,block,pipe,silo,YEL,RED,forklift,truck,tufts}=H;
  const K=kit(H), {C,flip,FX,FZ,RF}=K, HXf=face('x',HX1), HZf=face('z',HZ1), OXf=face('x',OX1), OZf=face('z',OZ1);
  const L=[], Q=[];   // L: painted parts, Q: lit lamps
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- storage hall: solid core with a lit bay behind the open dock door ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7;
    block(WX0,WX1,WZ0,c0,0,E,m.slab); block(WX0,WX1,c1,WZ1,0,E,m.slab); block(WX0,ix,c0,c1,0,E,m.slab); block(ix,WX1,c0,c1,0,SILL,m.slab); block(ix,WX1,c0,c1,DTOP+.6,E,m.slab);
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,RACKB); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,ORANGE)); });
    [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); });
    mesh(R,m.sign); }
  // brick gable to the sun, long brick side, corbelled bands, the name in the gable
  H.extrude([[WZ0,E-.1],[WZ1,E-.1],[ZC,E+RISE-.15]].map(([z,y])=>[-z,y]),WX1-WX0-.04,m.slab,0,gableGroup(),0);
  function gableGroup(){ const g=H.group((WX0+WX1)/2-.02,0,0); g.rotation.y=PI/2; return g; }
  K.brickX(); K.pierX(); K.brickZ(); K.pierZ();
  C.stringcourse(FX,WZ0,WZ1,13.35,{h:.5,d:.5}); trim(FX,WZ0,WZ1,13.9,.42); C.cornice(FZ,WX0,WX1,E-.02,{h:1.0,d:.55,bs:1.0});
  C.hsign(FX,ZC,15.95,'ENTREPÔT',{size:1.55,pad:.4});
  // hoist beam with its pulley block in the peak of the gable
  FX.bb(L,ZC-.2,ZC+.2,E+RISE-1.1,E+RISE-.7,0,1.7,C.IRON[0]); bb(L,WX1+1.15,WX1+1.6,E+RISE-1.55,E+RISE-1.1,ZC-.28,ZC+.28,YEL);
  C.brick(flip(face('z',WZ0)),HX1+.1,WX1,.05,E,{bands:BANDS}); C.brick(flip(face('x',WX0)),HZ1,WZ1,.05,E,{bands:BANDS});
  C.seamroof(RF.hall); K.lantern(); C.seamroof(RF.lantern);
  // skylights near the eave and two brick vents through the front slope
  { const S=[], a=Math.atan2(RISE,13.5); for(let x=WX0+2.2;x<WX1-2.2;x+=4.2) for(let i=0;i<2;i++) for(let k=0;k<2;k++){ const z=6.4+k*1.0; S.push([at(GEO(.92,.2,.92),x+i,slope(z)+.32,z,a,0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104],[96,130,140]]),.3)]); if(!i&&!k) bb(L,x-.7,x+1.7,slope(8.2)+.1,slope(8.2)+.4,8.0,8.2,WT); } mesh(S,m.pane); [[-5.2,3.6],[7.6,3.6]].forEach(([x,z])=>C.cheminee(x,z,slope(z)-.4,slope(z)+2.2,{w:1.9,d:.9,cols:C.NBRICK})); }

  // ---------- truck docks on +X: concrete frames, green sliding doors with numbers, bumpers, canopy, apron ----------
  { DOCKS.forEach((c,i)=>{ const open=c===OPEN; [[c-DW-.3,c-DW],[c+DW,c+DW+.3]].forEach(([a,b])=>FX.bb(L,a,b,SILL-.1,DTOP+.3,0,.5,shade(C.CREAM[0],.08))); FX.bb(L,c-DW-.3,c+DW+.3,DTOP,DTOP+.34,0,.55,C.CREAM[0]);
      if(!open){ FX.bx(c-DW,c+DW,SILL,DTOP,0,.1,m.black); K.slider(FX,c-DW+.03,c+DW-.03,SILL+.03,DTOP-.12,String(i+1)); } FX.bb(L,c-DW-.3,c+DW+.3,SILL-.28,SILL,0,.6,[150,150,146]);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.55,1.02,0,.5,[22,22,22])); FX.bb(Q,c-.4,c+.4,DTOP+.75,DTOP+.87,.12,.88,LT); FX.bb(L,c-.48,c+.48,DTOP+.87,DTOP+1.12,0,.95,DK); });
    FX.bx(DRIVE[0],DRIVE[1],0,4.6,0,.1,m.black); [[DRIVE[0]-.3,DRIVE[0]],[DRIVE[1],DRIVE[1]+.3]].forEach(([a,b])=>FX.bb(L,a,b,0,4.9,0,.55,C.CREAM[0])); FX.bb(L,DRIVE[0]-.3,DRIVE[1]+.3,4.6,4.95,0,.6,C.CREAM[0]); K.slider(FX,DRIVE[0]+.02,(DRIVE[0]+DRIVE[1])/2-.02,.06,4.45,''); K.slider(FX,(DRIVE[0]+DRIVE[1])/2+.02,DRIVE[1]-.02,.06,4.45,''); FX.bx(DRIVE[0]-.6,DRIVE[1]+.6,0,.14,0,3.4,m.slab); hazard(FX,DRIVE[0]-.75,DRIVE[0]-.3,0,2.2,0,.6,1);
    { const T=[]; C.letters(T,FX,(DRIVE[0]+DRIVE[1])/2,2.4,'6',1.9,[240,238,228],{d0:.38,d1:.46,weight:.19}); mesh(T,m.sign); }
    C.seamroof(RF.canopy); PIERS.slice(0,6).forEach(z=>{ L.push([bg([WX1+.5,CAN-1.9,z],[WX1+CD-.2,CAN-.05,z],.13,.13,4),[96,72,50]]); bb(L,WX1+.4,WX1+CD,CAN-.15,CAN+.05,z-.12,z+.12,[96,72,50]); });
    for(let i=0;i<2;i++) for(let j=0;j<8;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
    DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+.6,WX1+5,.12,.15,c+o-.06,c+o+.06,[226,222,208]))); }

  // ---------- rack store: tall pale concrete panels, rack windows, pallet picture on a green board ----------
  { block(HX0,HX1,HZ0,HZ1,0,HH,m.slab); const PIC=[HX0+1.3,HX1-1.3,18.6,25.2];
    K.pan(HZf,HX0+.05,HX1-.05,.05,HH-.05,[RACKZ,PIC]); K.pan(HXf,HZ0+.05,HZ1-.05,E,HH-.05,[RACKX]); K.pan(flip(face('x',HX0)),HZ0+.05,HZ1-.05,.05,HH-.05); K.pan(flip(face('z',HZ0)),HX0+.05,HX1-.05,.05,HH-.05); [[HZf,HX0+.55,2,HH-1.2],[HZf,HX1-.55,E+1,HH-1.2],[HXf,HZ1-.55,E+1,HH-1.2],[HXf,HZ0+.55,E+1,HH-1.2]].forEach(([F,s,a,b])=>C.treillis(F,s-.5,s+.5,a,b,{step:1.05,w:.15,d:.36}));
    K.rackwin(HZf,RACKZ,4); K.rackwin(HXf,RACKX,9);
    { const c=(HX0+HX1)/2,y=21.9,F=HZf,G=[],n=6,W=PIC[1]-PIC[0],PQ=[240,232,210]; for(let i=0;i<n;i++) F.bb(G,PIC[0]+W*i/n+.01,PIC[0]+W*(i+1)/n-.01,PIC[2],PIC[3],.05,.24,shade(C.SIGNGREEN,.1)); [[PIC[0]-.12,PIC[1]+.12,PIC[2]-.15,PIC[2]+.08],[PIC[0]-.12,PIC[1]+.12,PIC[3]-.08,PIC[3]+.15],[PIC[0]-.12,PIC[0]+.1,PIC[2],PIC[3]],[PIC[1]-.1,PIC[1]+.12,PIC[2],PIC[3]]].forEach(q=>F.bb(G,...q,.05,.34,WT));
      F.bb(G,c-2.6,c+2.6,y-2.1,y-1.75,.24,.4,PQ); [-2.35,-.22,1.9].forEach(o=>F.bb(G,c+o,c+o+.45,y-2.5,y-2.1,.24,.4,PQ)); [[-2.4,-.1,-1.6,.4],[.1,2.4,-1.6,.4],[-1.2,1.2,.55,2.3]].forEach(([s0,s1,a,b])=>F.bb(G,c+s0,c+s1,y+a,y+b,.24,.4,PQ)); mesh(G,m.sign); }
    const y=C.seamroof(RF.store).top; [-10.6,-4,2.6].forEach(s=>C.lucarne(RF.store,'x+',s,{t:.08,w:1.8,h:2.2})); [-15.4,-11.6].forEach(s=>C.lucarne(RF.store,'z+',s,{t:.08,w:1.7,h:2.2})); unit(-14.4,y,-9.0,2.4,1.3,3.2,2); unit(-12.6,y,-2.6,2.0,1.2,2.2); bb(L,-16,-14.6,y,y+1.6,1.0,3.4,[176,184,188]); bb(L,-16.2,-14.4,y+1.6,y+1.78,.8,3.6,C.ZINC[3]);
    [[HX1+.2,HZ1+.2],[HX1+.2,HZ0]].forEach(([x,z])=>{ add(bg([x-1.6,y,z-1.6*(z>0?1:-1)],[x-1.6,y+1.6,z-1.6*(z>0?1:-1)],.07,.07,5),m.steel); add(new THREE.SphereGeometry(.26,8,6),m.lamp,x-1.6,y+1.7,z-1.6*(z>0?1:-1)); }); }

  // ---------- office pod: two stone storeys under slate, iron and glass porch on the shaded front ----------
  { block(OX0,OX1,OZ0,OZ1,0,OH,m.slab); const door=[3.4,5.6,0,3.4]; [[OZf,OX0,OX1,[2.4+4.9,10.2],[2.4,4.5+.3,7.3,10.2]],[OXf,OZ0,OZ1,[14.7,17.0],[14.7,17.0]]].forEach(([F,a,b,S0,S1])=>{ const P0=S0.map(s=>[s,2.75]),P1=S1.map(s=>[s,6.05]),h=[...C.holes(P0,1.35,2.1),...C.holes(P1,1.35,1.8)]; if(F===OZf) h.push(door);
      C.fenetres(F,P0,1.35,2.1,{style:'stone',k:.8,warm:.2}); C.fenetres(F,P1,1.35,1.8,{style:'stone',k:.8,warm:.2}); C.rustic(F,a,b,.02,.9,{h:.45,holes:F===OZf?[door]:[]}); C.wall(F,a+.02,b-.02,.9,OH-.05,'ashlar',{holes:h,len:1.5,h:.6,gap:.04}); C.stringcourse(F,a,b,4.45,{h:.3,d:.26}); C.cornice(F,a,b,OH,{h:.7,d:.42,bs:.8}); C.chaine(F,[a+.45,b-.45],.95,OH-.7,{h:.6,w:.9}); });
    C.doors(OZf,4.5,1.7,2.8,{}); const y=C.seamroof(RF.pod).top; unit(8.4,y,15.4,2.2,1.1,2.2); [2.8,6.8,10.8].forEach(s=>C.lucarne(RF.pod,'z+',s,{t:.1,w:1.25,h:1.5})); C.lucarne(RF.pod,'x+',15.7,{t:.1,w:1.25,h:1.5}); C.cheminee(2.6,14.4,y-.4,y+1.9,{w:.7,d:1.6}); OZf.bb(L,3.0,6.0,3.35,3.6,0,1.8,C.ZINC[3]); OZf.bb(L,3.2,5.8,0,.2,0,1.4,C.CREAM[0]); [3.25,5.75].forEach(x=>bb(L,x-.09,x+.09,.2,3.35,OZ1+1.5,OZ1+1.68,WT)); lampAt(OZf,8.8,3.9); }

  // ---------- water tank with a slate cone, brick pump house in the shaded corner ----------
  silo(TX,TZ,TR,TH,{rows:5,n:16,q:[186,190,186],band:1.0,dome:0}); C.seamroof(RF.tank); C.epi(TX,TH+2.2,TZ,.8); bx(-11,-9.2,0,3.2,7.8,12.2,m.slab); C.brick(face('z',12.2),-11,-9.2,.05,3.2,{len:.8}); C.brick(flip(face('x',-11)),7.8,12.2,.05,3.2,{len:.9}); C.seamroof({kind:'lean',A:[-11.4,3.2,7.5],B:[-11.4,3.2,12.5],C:[-9.05,4.1,12.5],D:[-9.05,4.1,7.5],mat:'zinc',band:0,s:.5}); pipe(L,[[TX+TR,1.2,TZ],[-11,1.2,TZ]],.24,[196,200,200]);

  // ---------- finish: downpipes, lamps, ladder, staff door ----------
  { C.downpipe(FZ,[-8.1,.4],.1,E-1,{d:.5}); C.downpipe(FX,[-13.0],.1,12.6,{d:.62}); C.doors(FZ,-4.2,1.6,2.8,{q:DOORQ[0]}); FZ.bb(L,-5.5,-2.9,3.4,3.62,0,1.4,C.ZINC[3]); lampAt(FZ,-8.0,7.4); lampAt(FZ,-.4,7.4);
    for(let y=E+.6;y<HH+.4;y+=.55) HXf.bb(L,HZ1-1.6,HZ1-.8,y,y+.09,.3,.42,DK); [HZ1-1.65,HZ1-.8].forEach(s=>HXf.bb(L,s,s+.1,E+.4,HH+.6,.28,.44,DK)); [E+4,E+7,E+10].forEach(y=>HXf.bb(L,HZ1-1.85,HZ1-.55,y,y+.12,.2,1.0,YEL));
    mesh(L); mesh(Q,m.sign); }

  // ---------- goods on the apron: stencilled crates, sawn timber, steel bundles; forklift and truck ----------
  { const P=[],T=[],G=[104,118,76],W=[190,150,98]; K.crate(P,T,15.0,17.2,-13.6,-10.6,.12,1.6,G,'BLÉ'); K.crate(P,T,15.2,17.0,-13.2,-11.0,1.8,1.3,W,'THÉ'); K.crate(P,T,14.6,16.8,5.0,7.6,.12,1.5,G,'FRET');
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,13.2,15.8,.32+k*.36,.64+k*.36,12.4+j*.5,12.8+j*.5,shade([200,158,102],.25)); [13.8,15.2].forEach(x=>bb(P,x-.1,x+.1,0,.32,12.3,13.8,[90,70,50]));
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); mesh(T); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,[84,124,150],'box'); }
  tufts([[-18.4,12.6],[13.2,16.6],[17.8,10.4],[-8.8,-14.6]]);
},

// 1: slab poured, stone plinth and first brick courses of the sunlit wall, first columns, bricks and panels on site
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,CONC,PRIMER,YEL}=H, K=kit(H), {C,FX,FZ}=K, L=[];
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab);
  C.rustic(FX,WZ0,DRIVE[0]-.5,.02,1.1,{h:.55}); block(WX1-.5,WX1,WZ0,DRIVE[0]-.5,.4,1.05,m.slab); block(WX1-.5,WX1,WZ0,-5.6,1,2.7,m.slab); C.brick(FX,WZ0,-5.6,1.1,2.8,{holes:K.dockH}); C.rustic(FZ,WX0,OX0,.02,1.1,{h:.55}); block(WX0,OX0,WZ1-.5,WZ1,.4,1.05,m.slab);
  steelframe(WX0+.8,WX1-.8,WZ0+.8,WZ1-.8,E,{nx:4,nz:5,floors:1,upto:.14}); steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HH,{nx:2,nz:4,floors:3,upto:.1});
  for(let j=0;j<8;j++) bb(L,WX1+.4,WX1+5.2,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
  // bricks on pallets, steel, stacked wall panels, rack uprights
  [[14.6,-3],[14.6,.2],[14.6,3.4],[-1,8],[2,8]].forEach(([x,z],k)=>{ const y=k<3?.12:.5; bb(L,x-1.1,x+1.1,y,y+.18,z-1.1,z+1.1,[176,134,84]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-1+j*.68,x-.36+j*.68,y+.2+i*.4,y+.56+i*.4,z-1,z+1,shade(pick(C.NBRICK),.16)); });
  for(let i=0;i<8;i++) bb(L,-4,6,.5+(i>>1)*.38,.84+(i>>1)*.38,2+(i%2)*.6,2.42+(i%2)*.6,shade(PRIMER[0],.3)); for(let i=0;i<5;i++) bb(L,-15.6,-12,.5+i*.26,.72+i*.26,-9,-4,shade(pick(K.PQ),.1));
  for(let i=0;i<6;i++) bb(L,-15,-11,.5+i*.22,.68+i*.22,-1+(i%2)*.4,-.8+(i%2)*.4,RACKB); [[WX1+.7,WZ0+.4],[WX1+.7,WZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(14.8,9.6,0);
},

// 2: brick walls up past the dock doors, steel frame, bare rafters of the big roof, racks rising behind, office frame
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,mesh,bb,shade,pick,CONC}=H, K=kit(H), {C,FX,FZ,RF}=K, L=[];
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.4,m.slab);
  steelframe(WX0+.7,WX1-.7,WZ0+.7,WZ1-.7,E+.1,{nx:4,nz:5,floors:1}); C.roofframe({...RF.hall,step:1.5}); 
  { let p=WZ0; [...K.dockH].forEach(([a,b,,t])=>{ block(WX1-.45,WX1-.02,p,a,.4,6.4,m.slab); block(WX1-.45,WX1-.02,a,b,t,6.4,m.slab); p=b; }); block(WX1-.45,WX1-.02,p,WZ1,.4,6.4,m.slab); } K.brickX(6.5); K.pierX(8.2,5);
  block(WX0,-5.3,WZ1-.45,WZ1-.02,.4,5.6,m.slab); block(-3.1,OX0,WZ1-.45,WZ1-.02,.4,5.6,m.slab); block(WX0,OX0,WZ1-.45,WZ1-.02,3.4,5.6,m.slab); { const k=[]; [-7,-1.3].forEach(s=>FZ.bb(k,s-1,s+1,2.4,5.6,-.1,.05,[18,18,18])); mesh(k); C.rustic(FZ,WX0,OX0,.02,1.1,{h:.55,holes:[[-5.3,-3.1,0,3.3]]}); C.brick(FZ,WX0,OX0,1.1,5.7,{holes:[[-5.3,-3.1,0,3.3],[-8,-6,2.4,5.6],[-2.3,-.3,2.4,5.6]]}); }
  for(let x=HX0+.6;x<HX1-.4;x+=2.7) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4){ bb(L,x-.1,x+.1,.5,HH*.72,z-.1,z+.1,RACKB); bb(L,x-.1,x+.1,.5,HH*.72,z+1.0,z+1.2,RACKB); }
  for(let y=2.4;y<HH*.72;y+=1.9) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4) [z,z+1.1].forEach(q=>bb(L,HX0+.5,HX1-.5,y,y+.14,q-.08,q+.08,ORANGE));
  K.pan(face('z',HZ1),HX0+.05,HX1-.05,.05,8.4); block(HX0,HX1,HZ1-.4,HZ1-.02,.4,8.3,m.slab);
  steelframe(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OH,{nx:3,nz:1,floors:2}); scaffold(FX,WZ0+.2,5.6,8.8,.6);
  for(let i=0;i<6;i++) bb(L,14.8,17.4,i*.3,.27+i*.3,6.4,8,shade(pick(C.NBRICK),.12)); mesh(L); siteboard(14.8,12.4,0);
},

// 3: brick shell finished with empty windows and no doors, front slope sheeted, rafters on the rest, rack store panelled two thirds up, office walled
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,mesh,bb,shade,pick,PRIMER}=H, K=kit(H), {C,flip,FX,FZ,RF}=K, L=[];
  block(WX0,WX1-.02,WZ0,WZ1-.02,0,E-.3,m.slab); { const k=[]; DOCKS.forEach(c=>FX.bb(k,c-DW,c+DW,SILL,DTOP,0,.1,[18,18,18])); FX.bb(k,DRIVE[0],DRIVE[1],0,4.6,0,.1,[18,18,18]); FZ.bb(k,-5.2,-3.2,0,3.2,0,.06,[18,18,18]); mesh(k); }
  K.brickX(99,{glass:1}); K.pierX(); K.brickZ(E-.05,{glass:1}); K.pierZ(); C.stringcourse(FX,WZ0,WZ1,13.35,{h:.5,d:.5}); C.brick(flip(face('x',WX0)),HZ1,WZ1,.05,E,{bands:BANDS}); C.brick(flip(face('z',WZ0)),HX1+.1,WX1,.05,E,{bands:BANDS}); block(WX1-.4,WX1-.02,-6,5,E-.4,E+2.3,m.slab);
  DOCKS.forEach(c=>{ [[c-DW-.3,c-DW],[c+DW,c+DW+.3]].forEach(([a,b])=>FX.bb(L,a,b,SILL-.1,DTOP+.3,0,.5,shade(C.CREAM[0],.08))); FX.bb(L,c-DW-.3,c+DW+.3,DTOP,DTOP+.34,0,.55,C.CREAM[0]); }); C.roofframe({...RF.hall,part:.55}); C.roofframe({...RF.canopy,wood:1});
  { const F=[]; for(let i=0;i<=4;i++){ const x=MX0+(MX1-MX0)*i/4; [MZ0,MZ1].forEach(z=>bb(F,x-.14,x+.14,E+1,MH,z-.14,z+.14,PRIMER[0])); } [MZ0,MZ1].forEach(z=>bb(F,MX0,MX1,MH-.25,MH,z-.14,z+.14,PRIMER[0])); mesh(F); C.roofframe(RF.lantern); }
  const T=.66*HH; block(HX0+.02,HX1-.02,HZ0,HZ1-.02,.2,T,m.slab); K.pan(face('z',HZ1),HX0+.05,HX1-.05,.05,T,[RACKZ]); K.rackwin(face('z',HZ1),RACKZ,4); K.pan(face('x',HX1),HZ0+.05,HZ1-.05,E,T); K.pan(flip(face('x',HX0)),HZ0+.05,HZ1-.05,.05,T); steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HH,{nx:2,nz:4,floors:3,brace:0}); C.roofframe({...RF.store,deck:0,wood:0});
  for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,x-.1,x+.1,T,HH-.6,z-.1,z+.1,RACKB); for(let y=T+1;y<HH-1;y+=1.9) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,HX0+.6,HX1-.6,y,y+.14,z-.08,z+.08,ORANGE);
  block(OX0,OX1,OZ0,OZ1,0,OH,m.slab); [[face('z',OZ1),OX0,OX1,[2.4,4.8,7.3,10.2]],[face('x',OX1),OZ0,OZ1,[14.7,17]]].forEach(([F,a,b,S])=>{ const P=C.grid(S,[2.75,6.05]); C.fenetres(F,P,1.35,1.8,{style:'stone',k:.8,warm:0}); C.wall(F,a,b,.05,OH,'ashlar',{len:1.5,h:.6,gap:.04,holes:C.holes(P,1.35,1.8)}); }); C.roofframe({...RF.pod,deck:0});
  scaffold(FZ,WX0+.4,OX0-.6,E-1.2); for(let i=0;i<5;i++) bb(L,14,17,.1+i*.14,.2+i*.14,-6,-3,shade(pick(C.SLATE),.12)); mesh(L); siteboard(14.8,9.6,0);
},

// 1: hit hard: brick gable torn to a jagged edge, metal roof fallen in on burnt rafters, canopy hanging, rack store open with bent racks, tank still standing
destroyed1(H){
  const {m,face,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,silo,block}=H, K=kit(H), {C,FX,FZ,RF}=K, L=[], SP=C.burn(K.PQ);
  scorch(HX0,WX1+4,WZ0,OZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.slab);
  steelframe(WX0+.9,WX1-.9,WZ0+.9,WZ1-.9,E,{nx:4,nz:5,floors:1,upto:.6,cols:[[84,70,62],[70,60,54]],brace:0});
  const dh=K.dockH, xh=C.archholes(WINX.map(s=>[s,WS]),2.3,WHT-.4), hx=s=>s<-6?16.4-Math.abs(s+9)*.7:s<4?9.6-Math.abs(s-1)*.35:14-Math.abs(s-9.5)*.8, hz=s=>s<1?14.2-Math.abs(s+5)*.5:12.6-Math.abs(s-9)*.35;
  C.brokenwall(FX,WZ0,WZ1,hx,{bands:BANDS,holes:[...dh,...xh],t:.6}); C.brokenwall(FZ,WX0,WX1,hz,{bands:BANDS,holes:[...C.archholes([[-7,2.4],[-1.3,2.4]],2,3.2),...C.archholes(ZWIN.map(s=>[s,ZS]),2.2,2.4),[-5.3,-3.1,0,3.3]],t:.6}); C.brokenwall(face('x',WX0+.6),HZ1,WZ1,s=>12); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>12-Math.max(0,s)*.3);
  { const k=[]; [...dh,...xh].forEach(([a,b,c,d])=>{ if(hx((a+b)/2)>d) FX.bb(k,a,b,c,d,-.62,-.5,[14,13,12]); }); mesh(k); }
  C.brokenroof({...RF.hall,y:E-3.4,keep:.42,drop:9}); C.tilefall(WX0+2,WX1-2,WZ0+2,WZ1-2,80,'slate',4); trim(FX,WZ0+.4,-7,13.4,.3);
  // burgundy doors: two still hanging, one flat on the apron; the canopy down at one end; a scrap of the sign
  [[DOCKS[0],'1'],[DOCKS[4],'5']].forEach(([c,n])=>K.slider(FX,c-DW,c+DW,SILL,DTOP-.1,n)); for(let i=0;i<7;i++) bb(L,14+i*.42,14.4+i*.42,.12,.26,-9.4,-6.4,shade(DOORQ[1].map(v=>v*.7),.2));
  { const c=[WX1+CD,1.4,-1], e=RF.canopy; C.brokenroof({...e,A:c,B:[WX1+CD+.2,CAN,WZ0+.2],C:[WX1+.02,CAN+.95,WZ0+.2],D:[WX1+.02,4.6,-1],keep:.7,drop:0}); }
  // rack store: panels burnt off, racks standing and bent
  const z1=s=>13-Math.abs(s+13.5)*.9; C.brokenwall(face('z',HZ1),HX0,HX1,z1,{kind:'grey',cols:SP}); C.brokenwall(face('x',HX1),HZ0,HZ1,s=>s<-6?19:15,{kind:'grey',cols:SP}); C.brokenwall(face('x',HX0+.6),HZ0,HZ1,s=>15-Math.max(0,s+4)*.6,{kind:'grey',cols:SP}); C.brokenwall(face('z',HZ0+.6),HX0,HX1,s=>15+Math.sin(s)*1.5,{kind:'grey',cols:SP});
  for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4){ const h=17+Math.abs((x*3+z*7)|0)%4*2.2, lean=((x+z)|0)%2?.9:-.6; [0,1.1].forEach(o=>L.push([bg([x,0,z+o],[x+lean,h,z+o+.3],.13,.13,4),[64,84,108]])); for(let y=2.4;y<h-1;y+=1.9) if(((y*5+x)|0)%3) L.push([bg([x,y,z],[x+2.6,y-.3-((x|0)%2)*.8,z],.09,.09,4),[146,80,42]]); }
  silo(TX,TZ,TR,TH*.85,{rows:4,n:16,q:[120,116,110],dome:0}); C.brokenroof({...RF.tank,y:TH*.85,keep:.6,drop:1});
  rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4,190,{ember:.1,cols:[...C.burn(C.NBRICK),...BURNT]}); rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,5,90,{ember:.1});
  { const x0=WX1+.9; bb(L,x0,x0+6.4,.7,1.05,-.9,1.3,[40,38,36]); for(let i=0;i<8;i++) bb(L,x0+i*.8,x0+i*.8+.74,1.05,3.4-(i>4?(i-4)*.5:0),-1.1,1.5,shade(pick(BURNT),.3)); [[x0+1,-1],[x0+1,1.4],[x0+2.2,-1],[x0+2.2,1.4],[x0+6.8,-.9],[x0+6.8,1.3]].forEach(([x,z])=>L.push([bg([x,.55,z-.2],[x,.55,z+.2],.55,.55,10),[26,24,22]])); bb(L,x0+6.4,x0+8.0,.7,2.4,-.8,1.2,[64,60,56]); }
  block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); C.brokenwall(face('z',OZ1),OX0,OX1,s=>5.4-Math.abs(s-6)*.4,{kind:'ashlar',holes:[[3.4,5.6,0,3.2],[6.6,8,1.7,3.8],[9.5,10.9,1.7,3.8]]}); C.brokenwall(face('x',OX1),OZ0,OZ1,s=>6,{kind:'ashlar',holes:[[14,15.4,1.7,3.8]]}); C.brokenroof({...RF.pod,y:4.6,keep:.35,drop:4}); mesh(L);
},

// 2: low heap of brick and grey sheet; the dock line, the gable corner and a stand of bent blue racks are what is left
destroyed2(H){
  const {m,face,rubble,scorch,mesh,bb,bg,block,BURNT}=H, K=kit(H), {C,FX}=K, L=[], BR=[...C.burn(C.NBRICK),...C.NBRICK.map(q=>q.map(v=>v*.8)),[120,112,100]];
  scorch(HX0,WX1+4,WZ0,OZ1); scorch(HX0,WX1,WZ0,WZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.rub); block(HX0,HX1,HZ0,HZ1,0,.4,m.rub);
  C.brokenwall(FX,WZ0,WZ1,s=>s<-11?4.6:1.6,{rough:.8}); C.brokenwall(face('z',WZ0+.6),HX0,WX1,s=>2.4); C.brokenwall(face('x',HX0+.6),HZ0,HZ1,s=>3.4,{kind:'grey',cols:C.burn(K.PQ)}); C.brokenwall(face('z',WZ1),WX0,OX0,s=>1.8,{rough:.8});
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.2,420,{cols:BR}); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.8,220); rubble(OX0,OX1,OZ0,OZ1,1.2,50,{cols:[...C.burn(C.LIME),...BURNT]}); C.tilefall(WX0+2,WX1-1,WZ0+2,WZ1-2,130,'slate',2.2);
  DOCKS.forEach(c=>bb(L,WX1,WX1+.5,.55,1.02,c-1.3,c-.9,[22,22,22])); for(let i=0;i<7;i++) bb(L,14+i*.42,14.4+i*.42,.06,.2,2,5,H.shade(DOORQ[1].map(v=>v*.7),.2));
  [[-16.2,-11],[-13.5,-11],[-16.2,-6.6],[-10.8,-6.6]].forEach(([x,z],i)=>{ L.push([bg([x,0,z],[x+1.6,5.0-i*.5,z+.8],.14,.14,4),[60,88,120]]); L.push([bg([x,0,z+1.1],[x+1.2,4.6-i*.5,z+1.6],.14,.14,4),[60,88,120]]); bb(L,x,x+2.2,2.2-i*.3,2.34-i*.3,z-.08,z+.08,[110,66,40]); });
  L.push([bg([TX-TR,.6,TZ],[TX+TR,1.6,TZ+1],1.4,1.4,10),[110,106,100]]); mesh(L);
}});
}
