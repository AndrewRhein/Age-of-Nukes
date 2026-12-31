// German warehouse (de-depot), 3 × 3 tiles: the same plan as `depot`. Kept: the long hall with a row of truck docks to the sun, one of them open with lit
// racks and a truck backed up to it, the drive-in door, rooflights over the hall, the tall store behind it, the office on the front corner, the round
// sprinkler tank, pallets and forklift.
// German: a market hall of a Hanse town. The tall store is an old granary with one great stepped gable in dark clinker with cream blind arches and a hoist
// beam, a row of green loading hatches and a red roof; the hall is glass on black steel with a second, lower stepped gable beside it; the office is a small
// timber-framed house, the tank a round clinker turret under a tiled cone; yellow board MARKTHALLE.
{
// ---------- every number (metres) ----------
const PI=Math.PI, WX0=-9, WX1=12, WZ0=-14, WZ1=13, ZB=2.1, EA=12.2;                // hall: walls, line between glass hall and gabled house, eave
const GR=6.2, BR=7.0;                                                              // rise of the glass roof and of the tiled roof
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=21.6, HR=8.6, HC=(HZ0+HZ1)/2;             // granary: walls, eave, rise, middle
const OX0=1, OX1=12.6, OZ0=WZ1, OZ1=18.6, OF=3.7, OE=7.2;                           // office: walls, upper floor, eave
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5, DRIVE=[8.4,11.6], CAN=7.0, CD=2.1;
const TX=-14, TZ=10, TR=2.8, TH=11, W=[238,235,226], LT=[255,226,160];

registerBuilding({ id:'de-depot', name:'German Warehouse', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const C=DE(H), {flip}=C, KL=C.KLINKER, CR=C.CREMEF, DK=C.STAHL;
  const {CONC,THREE,add,extrude,root,m,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,shutter,mesh,GEO,block,pipe,bigdoor,YEL,BLU,RED,forklift,truck,tufts,R}=H, L=[], Q=[];
  const FX=face('x',WX1), FZ=face('z',WZ1), HXf=face('x',HX1), HZf=face('z',HZ1), f={rahmen:C.ZIEGEL[2],style:'seg',k:.8,warm:.2};
  // glass on a sloping plane: origin, edge u, edge v; panes between black bars
  const glass=(o,u,v,nu,nv)=>{ const O=new THREE.Vector3(...o),U=new THREE.Vector3(...u),D=new THREE.Vector3(...v),eu=U.clone().normalize(),ev=D.clone().normalize(),n=new THREE.Vector3().crossVectors(ev,eu),P=[],S=[]; if(n.y<0){ eu.negate(); n.negate(); } const p=(a,b,k)=>O.clone().addScaledVector(U,a).addScaledVector(D,b).addScaledVector(n,k), M=new THREE.Matrix4();
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) P.push([GEO(U.length()/nu-.1,.1,D.length()/nv-.08).applyMatrix4(M.makeBasis(eu,n,ev).setPosition(p((i+.5)/nu,(j+.5)/nv,.1))),shade(pick([[86,132,144],[102,148,158],[74,118,132],[120,162,168]]),.3)]); for(let i=0;i<=nu;i++) S.push([bg(p(i/nu,0,.16).toArray(),p(i/nu,1,.16).toArray(),i%3?.07:.15,i%3?.07:.15,4),DK]); for(let j=0;j<=nv;j++) S.push([bg(p(0,j/nv,.14).toArray(),p(1,j/nv,.14).toArray(),j%nv?.06:.17,j%nv?.06:.17,4),DK]); mesh(P,m.pane); mesh(S); };

  // ---------- hall: solid core with a lit bay behind the open dock door ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7;
    block(WX0,WX1-.3,WZ0,c0,0,EA,m.slab); block(WX0,WX1-.3,c1,WZ1-.3,0,EA,m.slab); block(WX0,ix,c0,c1,0,EA,m.slab); block(ix,WX1-.3,c0,c1,0,SILL,m.slab); block(ix,WX1-.3,c0,c1,DTOP+.6,EA,m.slab);
    // inside: lit floor, back wall, racks with pallets
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,DK); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,[230,120,40])); });
    [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); });
    mesh(R,m.sign); }
  const dockH=DOCKS.map(c=>[c-DW-.42,c+DW+.42,SILL-.3,DTOP+.42]), drv=[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3];
  // sunny front: rubble foot, clinker with green courses; tall windows over the docks
  { const wa=[-12.4,-8.2,-3.9,.3].map(s=>[s,9.6]), wb=[[4.3,9.6],[7.55,9.6],[10.8,9.6]], hs=[...dockH,drv,...C.holes([...wa,...wb],1.6,2.6)]; C.wall(FX,WZ0,WZ1,.02,1.2,'tuff',{h:.6,holes:hs}); C.wall(FX,WZ0,WZ1,1.2,EA,'klinker',{holes:hs,bands:[5.4]}); C.fenster(FX,[...wa,...wb],1.6,2.6,f); C.blenden(FX,[-10.3,-6.05,-1.8].map(s=>[s,8.3]),1.1,2.7,{cols:CR,ring:KL}); }
  { const w=[[-7.4,9.4],[-4.2,9.4],[-1,9.4]], lo=[[-7.2,3.0],[-1.2,3.0]], d=[-5.1,-3.3,0,3.3], hs=[...C.holes(w,1.45,2.3),...C.holes(lo,1.45,2.1),d,[OX0-.1,WX1,0,OE]]; C.wall(FZ,WX0,WX1,.02,1.2,'tuff',{h:.6,holes:hs}); C.wall(FZ,WX0,WX1,1.2,EA-.05,'klinker',{holes:hs,bands:[5.4]}); C.fenster(FZ,w,1.45,2.3,f); C.fenster(FZ,lo,1.45,2.1,f); C.portefen(FZ,-4.2,1.3,2.6,{y0:.3,q:C.TANNE,fr:C.QUADER[2]}); C.bogenfries(FZ,WX0,WX1-.1,EA-.35,{h:.9,w:.95,d:.34,q:KL[2],q2:CR[1]}); }
  C.wall(flip(face('z',WZ0)),HX1,WX1,.02,EA,'klinker',{holes:C.holes([-5,0,5,9].map(s=>[s,8]),1.6,2.6)}); C.fenster(flip(face('z',WZ0)),[-5,0,5,9].map(s=>[s,8]),1.6,2.6,f); C.wall(flip(face('x',WX0)),HZ1,WZ1,.02,EA,'klinker',{});

  // ---------- roofs: glass hall on black steel, tiled house with the lower stepped gable ----------
  { const z0=WZ0,z1=ZB,c=(z0+z1)/2,hw=(z1-z0)/2,top=s=>EA+GR*(1-Math.abs(s-c)/hw)+.02, g=extrude([[z0+.1,EA],[z1-.1,EA],[c,EA+GR-.1]],WX1-WX0-.2,m.black,0,root,0); g.rotation.y=-PI/2; g.position.x=(WX0+WX1)/2;
    [1,-1].forEach(e=>glass([WX0+.1,EA+GR,c],[WX1-WX0+.15,0,0],[0,-GR-.25,e*(hw+.3)],18,8)); C.giebelfeld(FX,z0,z1,EA,EA+GR,top,{cols:H.GLASS,len:1.34,h:1.2,v:.35,gap:.05,d0:0,d1:.1}); for(let i=0;i<=12;i++){ const s=z0+(z1-z0)*i/12; FX.bb(L,s-.07,s+.07,EA,Math.max(EA+.1,top(s)),.05,.2,DK); } [EA+.1,EA+2.4,EA+4.8].forEach(y=>{ const k=hw*(1-(y-EA)/GR); FX.bb(L,c-k,c+k,y-.09,y+.09,.05,.22,DK); }); [1,-1].forEach(e=>FX.bar(L,[c+e*(hw+.2),EA-.1],[c,EA+GR+.12],.3,.4,DK)); L.push([bg([WX0,EA+GR+.25,c],[WX1+.25,EA+GR+.25,c],.17,.17,5),DK]); L.push([bg([WX0,EA-.05,z0-.25],[WX1+.2,EA-.05,z0-.25],.2,.2,6),DK]);
    bb(L,WX0+3,WX1-3,EA+GR+.3,EA+GR+1.3,c-1,c+1,DK); glass([WX0+2.8,EA+GR+1.95,c],[WX1-WX0-5.6,0,0],[0,-.7,1.5],12,1); glass([WX0+2.8,EA+GR+1.95,c],[WX1-WX0-5.6,0,0],[0,-.7,-1.5],12,1); trim(FX,z0,z1,EA-.35,.36);
    const RF={kind:'gable',mat:'biber',x0:WX0,x1:WX1-.8,z0:ZB,z1:WZ1,y:EA,h:BR,over:.6,ax:'x',overl:0,verge:0,gable:0}; C.seamroof(RF); C.giebel(FX,ZB,WZ1,EA,EA+BR+2.3,{n:4,win:1.5,bands:[EA+1.5]}); trim(FX,ZB,WZ1,EA-.35,.36); C.gauben(RF,'z+',[-6.6,-3.2,.2,3.6,7],{t:.14,w:1.75,h:1.2}); C.gauben(RF,'z+',[-4.9,-1.4,5.3],{t:.56,w:1.5,h:.85,kind:'fleder'}); C.schornstein(2.4,ZB+3.8,EA+4,EA+BR+1.7,{w:1.3,d:1.0}); }

  // ---------- truck docks: green shutters, bumpers, levelers, glass canopy, lamps, apron ----------
  { DOCKS.forEach((c,i)=>{ const open=c===OPEN; FX.bb(L,c-DW-.42,c-DW,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c+DW,c+DW+.42,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c-DW-.42,c+DW+.42,DTOP,DTOP+.42,0,.95,[30,30,32]);
      if(open){ shutter(FX,c-DW,c+DW,DTOP-.6,DTOP,C.MOOS); } else shutter(FX,c-DW,c+DW,SILL,DTOP,C.MOOS);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0);
      FX.bb(L,c-.4,c+.4,DTOP+.55,DTOP+.85,0,.95,DK); FX.bb(Q,c-.32,c+.32,DTOP+.43,DTOP+.55,.12,.88,LT);
      FX.bb(L,c-.45,c+.45,DTOP+.9,DTOP+1.6,0,.18,C.GELB); FX.bb(L,c-.18,c+.18,DTOP+1.05,DTOP+1.45,.18,.24,C.SCHWARZ);
      [c-DW-.9,c+DW+.9].forEach(s=>FX.bb(L,s-.14,s+.14,0,1.2,.6,.88,YEL)); });
    bigdoor(FX,DRIVE[0],DRIVE[1],4.4,C.TANNE); FX.bx(DRIVE[0]-.6,DRIVE[1]+.6,0,.14,0,3.4,m.slab);
    const z0=WZ0+.4,z1=6.4; glass([WX1+.1,CAN+.45,z0],[0,0,z1-z0],[CD,-.4,0],16,2); [z0,(z0+z1)/2,z1].forEach(z=>bb(L,WX1,WX1+CD,CAN-.35,CAN-.1,z-.12,z+.12,DK)); bb(L,WX1+CD-.05,WX1+CD+.15,CAN-.3,CAN+.12,z0-.05,z1+.05,DK); for(let z=z0+.6;z<z1;z+=3.8) L.push([bg([WX1+.2,CAN+2.2,z],[WX1+CD-.2,CAN+.1,z],.06,.06,4),DK]);
    // apron: concrete slabs in front of the docks, yellow guide lines
    for(let i=0;i<2;i++) for(let j=0;j<8;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(CONC),.15));
    DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+.6,WX1+5,.12,.15,c+o-.06,c+o+.06,YEL))); }

  // ---------- granary: one great stepped gable to the sun, hatches and a hoist gable on the front ----------
  { const c=(HX0+HX1)/2, wz=[], RF={kind:'gable',mat:'biber',x0:HX0,x1:HX1-.8,z0:HZ0,z1:HZ1,y:HH,h:HR,over:.6,ax:'x',overl:0,verge:0,gable:'klinker',ends:[-1]}; block(HX0+.05,HX1-.02,HZ0+.05,HZ1-.05,0,HH,m.slab); [2.9,6.9,10.9,14.9,18.9].forEach(y=>[-3,3].forEach(o=>wz.push([c+o,y])));
    const lk=[2.0,6.0,10,14,18].map(y=>[c-1.15,c+1.15,y-.9,y+2.0]), hs=[...C.holes(wz,1.35,2.0),...lk]; C.wall(HZf,HX0,HX1,.02,1.2,'tuff',{h:.6,holes:hs}); C.wall(HZf,HX0,HX1,1.2,HH-.05,'klinker',{holes:hs,bands:[5.0,9.0,13.0,17.0]}); C.fenster(HZf,wz,1.35,2.0,f);
    lk.forEach(([a,b,y0,y1],i)=>{ HZf.bx(a,b,y0,y1,0,.06,i===2?m.inC:m.black); if(i!==2) for(let k=0;k<4;k++) HZf.bb(L,a+k*(b-a)/4+.03,a+(k+1)*(b-a)/4-.03,y0+.05,y1-.05,.06,.2,shade(C.K(C.TANNE,1.3),.12)); else { [-1,1].forEach(e=>HZf.bb(L,(e<0?a-1.0:b),(e<0?a:b+1.0),y0,y1,.12,.26,C.K(C.TANNE,1.3))); for(let k=0;k<3;k++) HZf.bb(L,a+.15+k*.68,a+.75+k*.68,y0+.1,y0+1.1+k%2*.5,.06,.4,shade([196,150,96],.2)); } [y0+.5,y1-.5].forEach(y=>i!==2&&HZf.bb(L,a+.05,b-.05,y-.08,y+.08,.2,.27,DK)); HZf.bb(L,a-.2,b+.2,y0-.25,y0,0,.55,shade(C.QUADER[2],.1)); HZf.bb(L,a-.25,b+.25,y1,y1+.35,0,.3,shade(C.ZIEGEL[2],.1)); });
    C.wall(HXf,HZ0,HZ1,EA-.2,HH,'klinker',{holes:[],bands:[17.6]}); C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,HH,'klinker',{holes:C.holes([-11,-7,-1,3].flatMap(z=>[4,10,16].map(y=>[z,y])),1.35,2)}); C.fenster(flip(face('x',HX0)),[-11,-7,-1,3].flatMap(z=>[4,10,16].map(y=>[z,y])),1.35,2,f); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HH,'klinker',{bands:[9,17]});
    C.seamroof(RF); C.giebel(HXf,HZ0,HZ1,HH,HH+HR+2.4,{n:5,win:1.7,bands:[HH+1.6,HH+6.4]}); trim(HXf,HZ0,HZ1,HH+.02,.42); C.hsign(C.off(HXf,.1),HC,HH-1.75,'MARKTHALLE',{size:1.66,pad:.5});
    // hoist gable over the hatches, its beam and rope; dormers beside it; hoist on the great gable
    { const a=c-3,b=c+3,G=HZf; block(a+.05,b-.05,HZ1-4,HZ1-.05,HH-.2,HH+.6,m.slab); C.seamroof({kind:'gable',mat:'biber',x0:a,x1:b,z0:HZ1-7.6,z1:HZ1-.8,y:HH+.6,h:4.6,over:.3,ax:'z',overl:0,verge:0,gable:0,band:0}); C.wall(G,a,b,HH-.05,HH+.6,'klinker',{}); C.giebel(G,a,b,HH+.6,HH+7.0,{n:3,win:1.3,bands:[]}); trim(G,HX0,HX1,HH-.35,.4); const y=HH+3.4; G.bb(L,c-.17,c+.17,y,y+.4,0,2.3,C.EICHE); L.push([bg([c,y-.1,HZ1+2.0],[c,12.2,HZ1+2.0],.05,.05,4),DK],[at(cy(.3,.3,.2,10),c,y-.15,HZ1+2,0,0,PI/2),DK]); bb(L,c-.6,c+.6,11.0,12.0,HZ1+1.4,HZ1+2.6,shade([196,150,96],.1)); [11.25,11.7].forEach(u=>bb(L,c-.64,c+.64,u,u+.08,HZ1+1.36,HZ1+2.64,[120,84,50])); }
    HXf.bb(L,HC-.18,HC+.18,HH+HR-1.1,HH+HR-.65,0,2.6,C.EICHE); L.push([bg([HX1+2.2,HH+HR-1.1,HC],[HX1+2.2,HH+2.6,HC],.05,.05,4),DK],[at(cy(.34,.34,.24,10),HX1+2.2,HH+HR-1.2,HC,PI/2),DK]); bb(L,HX1+1.9,HX1+2.5,HH+2.0,HH+2.6,HC-.12,HC+.12,C.GELB);
    C.schornstein(-14.5,-10.6,HH+4,HH+HR+1.4,{w:1.4,d:1.1}); C.downpipe(HZf,[HX0+.3],.1,HH-.8,{q:[150,128,108]}); }

  // ---------- office: timber-framed upper floor on a brick ground floor ----------
  { const OX=face('x',OX1), OZ=face('z',OZ1), J=.3; block(OX0+.05,OX1-.05,OZ0,OZ1-.05,0,OF,m.slab); block(OX0-J+.05,OX1+J-.05,OZ0,OZ1+J-.05,OF,OE,m.slab); const px=[[14.7,2.2],[17,2.2]], pz=[[2.4,2.2],[8.2,2.2],[10.9,2.2]], ux=[[14.6,5.7],[16.9,5.7]], uz=[[2.4,5.7],[5.2,5.7],[8.4,5.7],[11.2,5.7]], d=[4.3,6.3,0,3.0];
    C.wall(OX,OZ0,OZ1,.02,OF,'klinker',{holes:C.holes(px,1.2,1.8)}); C.wall(OZ,OX0,OX1,.02,OF,'klinker',{holes:[...C.holes(pz,1.2,1.8),d]}); C.wall(flip(face('x',OX0)),OZ0,OZ1,.02,OF,'klinker',{}); C.fenster(OX,px,1.2,1.8,{...f,warm:.5}); C.fenster(OZ,pz,1.2,1.8,{...f,warm:.5}); C.portefen(OZ,5.3,1.5,2.5,{y0:.2,q:C.TANNE,fr:C.QUADER[2],warm:.7});
    const T={step:1.8,w:.21}, w={rahmen:'holz',k:.7,warm:.35,blumen:1}; [[OX,OZ0,OZ1+J,ux],[OZ,OX0-J,OX1+J,uz],[flip(face('x',OX0)),OZ0,OZ1+J,[]]].forEach(([F,a,b,P])=>{ const G=C.off(F,J); C.fachwerk(G,a,b,OF+.25,OE-.05,{...T,holes:C.holes(P,1.15,1.55)}); C.fenster(G,P,1.15,1.55,w); C.vorkragung(F,a,b,OF,J,{step:.8}); }); C.seamroof({kind:'hip',mat:'biber',x0:OX0-J,x1:OX1+J,z0:OZ0+.6,z1:OZ1+J,y:OE,h:3.5,over:.45,ax:'x',s:.8,fine:.85}); }

  // ---------- sprinkler tank as a round clinker turret, pump house ----------
  { [[0,1.2,C.TUFF],[1.2,4.6,KL],[4.6,5.0,CR],[5,8.6,KL],[8.6,9,CR],[9,TH,KL]].forEach(([a,b,q])=>C.lathe(TX,TZ,a,[[TR,0],[TR,b-a]],{n:22,cols:q,th:q===CR?.4:.46,v:.2,lap:.05})); C.kragsteine(TX,TZ,TH-.7,TH+.2,TR,TR+.4); C.kegel(TX,TZ,TH+.25,TR+.65,6.4,{mat:'biber',n:22,fine:.9,ball:.7}); for(let i=0;i<5;i++) [6.8,2.9].forEach(y=>{ const t=-.3+i*.75; L.push([at(GEO(.8,1.7,.2),TX+Math.sin(t)*(TR+.03),y,TZ+Math.cos(t)*(TR+.03),0,t,0),shade(CR[1],.06)],[at(GEO(.45,1.25,.2),TX+Math.sin(t)*(TR+.1),y,TZ+Math.cos(t)*(TR+.1),0,t,0),shade(H.GLASS[1],.2)]); });
    block(-11,-9.2,7.8,12.2,0,3.2,m.slab); C.wall(face('z',12.2),-11,-9,.02,3.2,'klinker',{}); C.wall(flip(face('x',-11)),7.8,12.2,.02,3.2,'klinker',{}); bx(-11.2,-9,3.2,3.45,7.6,12.4,m.steel); pipe(L,[[TX+TR,1.2,TZ],[-11,1.2,TZ]],.22,[206,60,44]); }
  C.downpipe(FX,[WZ0+.3,ZB],CAN+.8,EA-.2,{q:[92,98,102]}); C.downpipe(FZ,[WX0+.4],.1,EA-.8,{q:[150,128,108]}); [-6,-2.4].forEach(s=>{ FZ.bb(L,s-.4,s+.4,4.6,4.9,0,.9,DK); FZ.bb(Q,s-.32,s+.32,4.48,4.6,.12,.84,LT); }); mesh(L); mesh(Q,m.sign);

  // ---------- goods on the apron: pallets of crates, sawn timber, steel bundles; one forklift ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); };
    [[16,-12.6,2,[176,140,96]],[16,-11.4,3,[176,140,96]],[17.2,-12,2,[214,216,212]],[16.2,5.6,2,[150,176,120]],[17.4,5.6,1,[176,140,96]]].forEach(q=>pal(...q));
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,15.2,17.6,.2+k*.36,.52+k*.36,6.9+j*.5,7.3+j*.5,shade([200,158,102],.25)); [15.6,17.2].forEach(x=>bb(P,x-.1,x+.1,0,.2,6.8,8.3,[90,70,50]));
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,C.TANNE,'box'); }
  tufts([[-18.4,12.6],[13.2,16.6],[17.8,10.4],[-8.8,-14.6]]);
} });
}
