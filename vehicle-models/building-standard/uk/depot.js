// British warehouse (gb-depot), 3 × 3 tiles, finished building only: the same plan as `depot`. Kept: long storage hall with five truck docks (one open on its racks) and a
// drive-in door on +X, tall high-bay store at the back, two-storey office on the front corner, round tank, crates, forklift and box truck.
// British: a Victorian market hall. A great iron-and-glass vault with a radial fan over the dock front, dark green iron columns under a toothed station canopy,
// the name board, the high bay as a yellow London-brick dock warehouse with rows of arched windows, a column of hoist doors and a coped slate gable.
{
const WX0=-9, WX1=12, WZ0=-14, WZ1=13, E=16, RISE=1.1, ZC=-.5;   // storage hall: box, eaves, roof rise, ridge line
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=30;                     // high-bay store behind the hall
const OX0=1, OX1=12.6, OZ0=WZ1, OZ1=18.6, OH=9.4;                  // two-storey office pod on the front corner
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5;   // dock doors on +X: centres, half width, sill, head
const DRIVE=[8.4,11.6], CAN=7.0, CD=2.1;                           // drive-in door, dock canopy height and depth
const TX=-14, TZ=10, TR=2.8, TH=10.4;                              // round iron tank
const VZ0=ZC-8.2, VZ1=ZC+8.2, VH=6.9;                              // glass vault: springs from the wall head
const HE=27.4, HR=4.3;                                             // warehouse: eaves, rise of its gable
const GN=[[40,88,67],[34,76,58],[48,100,77]], W=[232,230,222], DK=[40,42,44], LT=[255,226,160];

registerBuilding({ id:'gb-depot', name:'British Warehouse', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,hazard,shutter,unit,mesh,GEO,block,pipe,YEL,forklift,truck,tufts}=H, L=[], Q=[];
  const FX=face('x',WX1), FZ=face('z',WZ1), HXf=face('x',HX1), HZf=face('z',HZ1), OXf=face('x',OX1), OZf=face('z',OZ1);
  const lead=(x0,x1,z0,z1,y)=>{ const S=[],nx=Math.max(1,Math.round((x1-x0)/1.7)),nz=Math.max(1,Math.round((z1-z0)/2.6)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,y-.1,y+.1+(j%2)*.04,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade(pick(C.LEAD),.14)); mesh(S); };

// ---------- storage hall: solid core with a lit bay behind the open dock door ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7;
    block(WX0,WX1-.3,WZ0,c0,0,E,m.slab); block(WX0,WX1-.3,c1,WZ1-.3,0,E,m.slab); block(WX0,ix,c0,c1,0,E,m.slab); block(ix,WX1-.3,c0,c1,0,SILL,m.slab); block(ix,WX1-.3,c0,c1,DTOP+.6,E,m.slab);
    // inside: lit floor, back wall, racks with pallets
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,GN[1]); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,[230,120,40])); });
    [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); });
    mesh(R,m.sign); }
  // walls of the hall: docks in brick piers, a row of arched windows above, wide board for the name
  { const dockH=DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]), drv=[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3], ST='stock';
    C.wall(FX,WZ0,WZ1,.02,7.4,ST,{holes:[...dockH,drv]}); C.stringcourse(FX,WZ0,WZ1,7.5,{h:.4,d:.4}); C.millfront(FX,WZ0,WZ1,7.5,13.2,{nx:8,ny:1,w:2.2,kind:ST,warm:.2,corbel:0,foot:.2}); C.wall(FX,WZ0,WZ1,13.2,E,ST); C.cornice(FX,WZ0,WZ1,E+.35,{h:.9,d:.6,e1:1});
    C.wall(FZ,WX0,OX0,.02,7.4,ST,{holes:[[-5.2,-3.2,0,3.4]]}); C.stringcourse(FZ,WX0,OX0,7.5,{h:.4,d:.4}); C.wall(FZ,OX0,WX1,OH,OH+.6,ST); C.millfront(FZ,WX0,WX1,7.5,14.4,{nx:6,ny:1,w:2.2,kind:ST,warm:.2,corbel:0,foot:1.6,holes:[[OX0,WX1,0,OH]]}); C.wall(FZ,WX0,WX1,14.4,E,ST); C.cornice(FZ,WX0,WX1,E+.35,{h:.9,d:.6});
    C.wall(flip(face('z',WZ0)),HX1,WX1,.02,E,ST,{bands:[7.5]}); C.wall(flip(face('x',WX0)),HZ1,WZ1,.02,E,ST,{bands:[7.5]}); C.teamline(FX,WZ0,WZ1,E-.75,{h:.44,d:.4}); C.teamline(FZ,WX0,WX1,E-.75,{h:.44,d:.4}); }

  // ---------- roof: great glass vault with its fan over the docks, flat lead aisles either side with the plant ----------
  { lead(WX0,WX1-.3,VZ1,WZ1-.3,E+.15); lead(WX0,WX1-.3,WZ0+.3,VZ0,E+.15); C.trainshed({x0:WX0+.2,x1:WX1+.15,z0:VZ0,z1:VZ1,y:E+.3,h:VH,ax:'x',ends:'+',glass:.72,ribs:2.6,over:.25,spokes:12,band:0});
    C.hsign(face('x',WX1+.75),ZC,14.75,'MARKET',{size:1.75,pad:.55}); unit(6.6,E+.25,10.3,2.8,1.3,2.6,2); unit(-4.6,E+.25,10.3,2.2,1.1,2.2); unit(3,E+.25,-11.4,2.4,1.2,2.4,1); [[WZ1-.35],[WZ0+.35]].forEach(([z])=>{ for(let x=WX0+1.6;x<WX1;x+=4.7) bb(L,x-.3,x+.3,E+.2,E+1.2,z-.3,z+.3,C.PORT[2]); }); [WZ1-.35,WZ0+.35].forEach(z=>[.75,1.05].forEach(h=>L.push([bg([WX0,E+h,z],[WX1,E+h,z],.06,.06,4),GN[1]]))); }

  // ---------- truck docks on +X: green shutters, bumpers, iron columns, toothed glass canopy, lamps, apron ----------
{ DOCKS.forEach((c,i)=>{ const open=c===OPEN; FX.bb(L,c-DW-.42,c-DW,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c+DW,c+DW+.42,SILL-.1,DTOP+.4,0,.95,[30,30,32]); FX.bb(L,c-DW-.42,c+DW+.42,DTOP,DTOP+.42,0,.95,[30,30,32]);
      if(open){ shutter(FX,c-DW,c+DW,DTOP-.6,DTOP,GN[2]); } else shutter(FX,c-DW,c+DW,SILL,DTOP,GN[2]);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0);
      FX.bb(L,c-.4,c+.4,DTOP+.55,DTOP+.85,0,.95,DK); FX.bb(Q,c-.32,c+.32,DTOP+.43,DTOP+.55,.12,.88,LT);
      FX.bb(L,c-.45,c+.45,DTOP+.9,DTOP+1.6,0,.18,C.SIGNGRN); FX.bb(L,c-.18,c+.18,DTOP+1.05,DTOP+1.45,.18,.24,[240,244,244]);
      [c-DW-.9,c+DW+.9].forEach(s=>FX.bb(L,s-.14,s+.14,0,1.2,.6,.88,YEL)); });
    shutter(FX,DRIVE[0],DRIVE[1],.1,4.4,GN[1]); hazard(FX,DRIVE[0]-.55,DRIVE[0],0,4.5,0,.5,1); hazard(FX,DRIVE[1],DRIVE[1]+.55,0,4.5,0,.5,1); FX.bx(DRIVE[0]-.7,DRIVE[1]+.7,4.5,5.2,0,.7,m.slab); FX.bx(DRIVE[0]-.6,DRIVE[1]+.6,0,.14,0,3.4,m.slab);
    const z0=WZ0+.2, z1=6.6, xc=WX1+CD; C.valance(FX,z0,z1,CAN-.1,{d:CD+.2,h:.95}); [z0+.35,-9.3,-5.5,-1.7,2.1,z1-.35].forEach(z=>{ L.push([bg([xc,1.1,z],[xc,CAN-.2,z],.17,.13,10),GN[0]],[at(cy(.26,.3,1.1,10),xc,.6,z),GN[1]],[at(cy(.3,.2,.4,10),xc,CAN-.5,z),GN[2]]); bb(L,xc-.4,xc+.4,0,.2,z-.4,z+.4,C.PORT[1]); [-1,1].forEach(s=>{ if(z+s>z0&&z+s<z1) L.push([bg([xc,CAN-1.5,z],[xc,CAN-.1,z+s*1.2],.07,.07,4),GN[1]]); }); L.push([bg([xc,CAN-1.6,z],[WX1+.2,CAN-.1,z],.07,.07,4),GN[1]]); });
    for(let i=0;i<2;i++) for(let j=0;j<8;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.75+.05,WZ0+(j+1)*2.75-.05,shade(pick(C.PORT),.15)); }

  // ---------- high bay: dock warehouse, arched windows in brick piers, hoist doors in a column, coped slate gable ----------
  { const c=(HX0+HX1)/2, w=HX1-HX0, ov=.45, D=[c-1.25,c+1.25], FL=[1.2,5.6,10,14.4,18.8,23.2], K=[]; block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); C.millfront(HZf,HX0,HX1,0,HE,{nx:3,ny:6,w:1.9,kind:'stock',warm:.2,skip:[[D[0]-.4,D[1]+.4,0,HE]],holes:FL.map(y=>[D[0]-.1,D[1]+.1,y-.1,y+3.2])}); C.millfront(HXf,HZ0,HZ1,E+.4,HE,{nx:5,ny:2,w:2.2,kind:'stock',warm:.2}); C.millfront(flip(face('x',HX0)),HZ0,HZ1,0,HE,{nx:5,ny:5,w:2,kind:'stock'}); C.wall(flip(face('z',HZ0)),HX0,HX1,0,HE,'stock',{bands:C.courses(0,HE,4.4)});
    FL.forEach((y,k)=>{ HZf.bb(K,D[0],D[1],y,y+3,0,.1,[20,22,22]); for(let i=0;i<4;i++) HZf.bb(K,D[0]+.05+i*.61,D[0]+.6+i*.61,y+.05,y+2.9,.1,.24,shade(GN[k%3],.1)); [.6,2.1].forEach(h=>HZf.bb(K,D[0]+.05,D[1]-.05,y+h,y+h+.16,.24,.3,W)); HZf.bb(K,D[0]-.3,D[1]+.3,y+3,y+3.3,0,.36,C.PORT[2]); if(k){ HZf.bb(K,D[0]-.2,D[1]+.2,y-.2,y,0,1.1,DK); [D[0],D[1]].forEach(s=>HZf.bar(K,[s,y+.2],[s,y+1.2],.07,1.05,DK)); HZf.bb(K,D[0]-.1,D[1]+.1,y+1.0,y+1.1,1,1.1,DK); } });
    C.seamroof({x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,over:ov,kind:'gable',ax:'z',mat:'welsh',gable:'brick',gcols:C.STOCK,band:0}); C.gablend(HZf,c,w,HE,HR,{over:ov,n:1,round:0}); C.teamline(HZf,HX0,HX1,HE-.5,{h:.46,d:.75}); C.teamline(HXf,HZ0,HZ1,HE-.5,{h:.46,d:.75});
    // hoist beam in the gable with its rope and hook
    HZf.bb(K,c-.9,c+.9,HE+.3,HE+2.2,0,.4,GN[1]); HZf.bb(K,c-.2,c+.2,HE+1.6,HE+2,.3,2.3,DK); K.push([bg([c,HE+1.6,HZ1+2.1],[c,20,HZ1+2.1],.05,.05,4),DK]); bb(K,c-.7,c+.7,18.9,20,HZ1+1.5,HZ1+2.7,[176,140,96]); mesh(K); }

  // ---------- office: white stone, sashes, green door, balustrade ----------
  { const o={x0:OX0,x1:OX1-.3,z0:OZ0,z1:OZ1-.3},Z=face('z',o.z1),X=face('x',o.x1),S=C.spread(OX0,o.x1,5),A=S.filter((_,i)=>i!==1).map(s=>[s,2.5]).concat(S.map(s=>[s,6.7])),B=[OZ0+1.4,OZ0+3.9].flatMap(s=>[[s,2.5],[s,6.7]]),k={head:'stone',nx:3,ny:4,warm:.3}; C.sash(Z,A,1.35,2.4,k); C.sash(X,B,1.35,2.4,k); C.fandoor(Z,S[1],{w:1.4,h:2.5,q:C.DGREEN});
    C.box(o,0,OH-.4,'portland',{hz:[...C.holes(A,1.35,2.4),[S[1]-1.2,S[1]+1.2,0,3.6]],hx:C.holes(B,1.35,2.4)}); [[Z,o.x0,o.x1],[X,o.z0,o.z1]].forEach(([F,a,b])=>{ C.stringcourse(F,a,b,4.7,{h:.36,d:.3}); C.cornice(F,a,b,OH,{h:.8,d:.45,bs:.9,e1:1}); C.balustrade(F,a,b,OH,{h:.95}); C.teamline(F,a,b,OH-1.05,{h:.36,d:.28}); }); lead(OX0,o.x1,OZ0,o.z1,OH-.2); C.chim(OX0+1.1,OZ0+1.2,OH-.2,OH+3.2,{w:1,d:1.8,kind:'stock'}); unit(8.6,OH-.1,15.8,2.2,1.1,2.2); }

  // ---------- riveted iron tank in dark green, brick pump house in the shaded corner ----------
  C.ringwall(TX,TZ,TR,TR,0,TH,{kind:GN,len:1.35,h:1.45,v:.12,t:.12}); [.3,5.2,TH].forEach(y=>L.push([at(cy(TR+.16,TR+.16,.26,28),TX,y,TZ),W])); C.teamring(TX,TZ,TR+.02,TH-1.3,{h:.45}); add(new THREE.ConeGeometry(TR+.1,1.1,28),m.steel,TX,TH+.6,TZ); C.box({x0:-10.9,x1:-9.2,z0:7.8,z1:12.2},0,3.2,'stock',{len:.8,h:.34}); bb(L,-11.1,-9.1,3.2,3.45,7.6,12.4,C.PORT[2]); pipe(L,[[TX+TR,1.2,TZ],[-10.8,1.2,TZ]],.22,[176,44,36]);

  // ---------- finish: downpipes, staff door, lamps ----------
  [-8.4,-1.8].forEach(x=>pipe(L,[[x,E-1.2,WZ1+.5],[x,.2,WZ1+.5]],.13,DK)); [8,12.6].forEach(z=>pipe(L,[[WX1+.55,E-1.2,z],[WX1+.55,.3,z]],.12,DK)); FZ.bb(L,-5.1,-3.3,.1,3.0,0,.34,W); FZ.bb(L,-4.9,-3.5,.15,2.8,.2,.44,GN[1]); [-7,-.6].forEach(s=>{ FZ.bb(L,s-.4,s+.4,5.6,5.9,0,.9,DK); FZ.bb(Q,s-.32,s+.32,5.48,5.6,.12,.84,LT); });
  mesh(L); mesh(Q,m.sign);

// ---------- goods on the apron: pallets of crates, sawn timber, steel bundles; one forklift ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); };
    [[16,-12.6,2,[176,140,96]],[16,-11.4,3,[176,140,96]],[17.2,-12,2,[214,216,212]],[16.2,5.6,2,[150,176,120]],[17.4,5.6,1,[176,140,96]]].forEach(q=>pal(...q));
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,15.2,17.6,.2+k*.36,.52+k*.36,6.9+j*.5,7.3+j*.5,shade([200,158,102],.25)); [15.6,17.2].forEach(x=>bb(P,x-.1,x+.1,0,.2,6.8,8.3,[90,70,50]));
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,GN[1],'box'); }
  tufts([[-18.4,12.6],[13.2,16.6],[17.8,10.4],[-8.8,-14.6]]);
} });
}
