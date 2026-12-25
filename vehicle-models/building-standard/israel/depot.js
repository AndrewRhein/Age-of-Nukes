// Israeli warehouse (il-depot), 3 × 3 tiles: the same plan as `depot`. Kept: the long storage hall with a row of truck docks to the sun, one of them open
// with lit racks and a truck backed up to it, the roof monitor, the tall high-bay store with rack windows and the pallet sign, the office pod on the
// front corner, the sprinkler tank, pallets and forklift.
// Israeli: a hall in white cast concrete with a deep concrete sun-shade grid over the docks, a rounded white barrel canopy over every dock, terracotta
// shutters, a white vaulted roof monitor among rows of solar water heaters, the high-bay in pale blue-grey steel between white piers with the
// board מחסן (warehouse), the office as a small white block with a rounded corner and window bands.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const WX0=-9, WX1=12, WZ0=-14, WZ1=13, E=16, ZC=-.5;               // storage hall: box, top of its walls, line of the roof monitor
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=29.6;                     // high-bay store behind the hall
const OX0=1, OX1=12.6, OZ0=WZ1, OZ1=18.4, OH=9.2, OR=2.6;           // two-storey office pod on the front corner, radius of its corner
const DOCKS=[-11.2,-7.4,-3.6,.2,4], OPEN=-3.6, DW=1.5, SILL=1.3, DTOP=4.5;   // dock doors on +X: centres, half width, sill, head
const DRIVE=[8.4,11.6], CAN=5.55, CD=2.5, CW=1.72, CRI=1.15;         // drive-in door; dock canopies: springing height, depth, half width, rise
const TX=-14, TZ=10, TR=2.8, TH=11;                                // sprinkler tank
const MX0=WX0+1.4, MX1=WX1-2.2, MZ0=ZC-2.6, MZ1=ZC+2.6, MH=E+2.6, MR=1.5;   // roof monitor: clerestory glass under a vault
const GRID=[WZ0+.9,WZ1-.9,9.6,13.3], RIB=[-8.2,11.2,11.0,13.2];      // sun-shade grid on +X, window band on +Z
const hall={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, bay={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, off={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,r:{pp:OR}};
const RF={ hall:{kind:'flat',...hall,y:E,over:.35,p:.95,ax:'z'}, bay:{kind:'flat',...bay,y:HH,over:.35,p:1.0,ax:'z'}, off:{kind:'flat',...off,y:OH,over:.4,p:.7,bh:.3,ax:'x'} };
const HWC=[[222,219,208],[211,208,197],[231,228,218],[202,199,188]], HWO={gap:.075,v:.15};      // the hall's cast panels, a shade darker than the trims
const TER=[[206,122,82],[194,110,72],[216,134,94]], DK=[52,60,66], LT=[255,226,160], W=[240,238,230], ORG=[230,120,40], UP=[74,112,98];
const WIN=[HX0+2,HX1-2,3.4,18.6], WINX=[-12.6,4.6,18.2,23.4], SGN=[HX0+1,HX1-1,20.4,27.2];     // rack windows on the shaded and the sunlit face, pallet sign
const DH=DOCKS.map(c=>[c-DW-.4,c+DW+.4,SILL-.3,DTOP+.4]), DV=[DRIVE[0]-.8,DRIVE[1]+.8,0,5.3], SD=[-5.1,-3.3,0,3.0];

const kit=H0=>{ const P=[[156,174,184],[146,165,176],[137,156,168]], H={...H0,PRIMER:P}, C=IL(H), {flip}=C, {face,m,mesh,bb,bg,at,GEO,block,shade,pick,glaze}=H, FX=face('x',WX1), FZ=face('z',WZ1), BX=face('x',HX1), BZ=face('z',HZ1), OX=face('x',OX1), OZ=face('z',OZ1);
  // hall walls: sand concrete foot, white cast panels above, grid and band holes. z1 = how far the shaded wall is finished
  const walls=(h=E,{grid=1,back=1,foot=1}={})=>{ const hx=[...DH,DV,...(h>GRID[3]?[GRID]:[])], hz=[SD,...(h>RIB[3]?[RIB]:[]),[OX0,WX1,0,OH]]; if(foot){ C.wall(FX,WZ0,WZ1,.02,2.0,'conc',{holes:hx}); C.wall(FZ,WX0,OX0,.02,2.0,'conc',{holes:hz}); } if(h>2.1){ C.wall(FX,WZ0,WZ1,2.0,h,HWC,{...HWO,len:1.69,holes:hx}); C.wall(FZ,WX0,WX1,2.0,h,HWC,{...HWO,len:1.75,holes:hz}); { const L=[]; if(h>14) [WZ0+.35,-9.3,-5.5,-1.7,2.1,WZ1-.35].forEach(z=>{ for(let y=GRID[3]+.1;y<h-.3;y+=1.25) FX.bb(L,z-.3,z+.3,y+.01,Math.min(h-.3,y+1.25)-.01,0,.42,shade(pick(C.WHITEB),.06)); }); if(h>14) for(let i=0;i<12;i++) FX.bb(L,WZ0+i*2.25+.01,WZ0+(i+1)*2.25-.01,8.95,9.2,0,.45,shade(C.WHITEB[i%3],.05)); if(L.length) mesh(L); } if(back){ C.wall(flip(face('z',WZ0)),HX1,WX1,.02,h,HWC,HWO); C.wall(flip(face('x',WX0)),HZ1,WZ1,.02,h,HWC,HWO); } } };
  // rounded canopy over one dock: a small white barrel shell. part 0 = bare ribs, dy/tilt for the wreck
  const canopy=(c,{part=1,cols=C.WHITEB}={})=>{ const L=[],D=[],n=9,p=t=>[c-Math.cos(t)*CW,CAN+Math.sin(t)*CRI]; for(let i=0;i<n;i++){ const [a,y0]=p(PI*i/n),[b,y1]=p(PI*(i+1)/n),l=Math.hypot(b-a,y1-y0),an=-Math.atan2(y1-y0,b-a); for(let k=0;k<2;k++){ if(!part) break; L.push([at(GEO(CD/2-.04,.2,l+.05),WX1+(k+.5)*CD/2,(y0+y1)/2,(a+b)/2,an),shade(pick(cols),.08)]); } if(part) D.push([at(GEO(CD-.1,.08,l+.04),WX1+CD/2,(y0+y1)/2-.12,(a+b)/2,an),[40,42,44]]); [0,CD].forEach(x=>C.beam(L,[WX1+x+(x?-.02:.12),y0,a],[WX1+x+(x?-.02:.12),y1,b],.24,.42,part?C.WHITEB[2]:P[0])); }
    [-1,1].forEach(s=>{ C.beam(L,[WX1+.05,CAN-.02,c+s*CW],[WX1+CD,CAN-.02,c+s*CW],.22,.3,part?C.WHITEB[0]:P[1]); L.push([bg([WX1+.1,CAN-1.5,c+s*CW],[WX1+CD*.72,CAN-.1,c+s*CW],.08,.08,5),P[2]]); }); mesh(L); if(D.length) mesh(D); };
  // high-bay skin in pale steel between white piers, up to h
  const bayskin=(h=HH,{holes=1,back=1}={})=>{ const o={len:1.2,h:2.0}, z=holes?[WIN,...(h>SGN[3]?[SGN]:[])]:[], L=[]; C.wall(BZ,HX0,HX1,.02,2.0,'conc',{}); C.wall(BZ,HX0,HX1,2.0,h,'steel',{...o,holes:z}); C.wall(BX,HZ0,HZ1,E+.3,h,'steel',{...o,holes:holes&&h>WINX[3]?[WINX]:[]}); if(back){ C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,h,'steel',o); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,h,'steel',o); } [HX0+.45,HX1-.45].forEach(s=>{ for(let y=0;y<h-.1;y+=2.3) BZ.bb(L,s-.45,s+.45,y+.015,Math.min(h,y+2.3)-.015,0,.5,shade(pick(C.WHITEB),.07)); }); [HZ0+.45,HZ1-.45].forEach(s=>{ for(let y=E+.2;y<h-.1;y+=2.3) BX.bb(L,s-.45,s+.45,y+.015,Math.min(h,y+2.3)-.015,0,.5,shade(pick(C.WHITEB),.07)); }); mesh(L); };
  // roof monitor: clerestory glass and a white vault. part = share of the vault laid
  const monitor=({part=1,glass=1}={})=>{ const L=[],n=8,nx=7,e=(MX1-MX0+.6)/nx,hw=2.95,Mz=face('z',MZ1),Mb=flip(face('z',MZ0)),Mx=face('x',MX1),Mw=flip(face('x',MX0)),p=t=>[ZC+Math.cos(t)*hw,MH+Math.sin(t)*MR]; block(MX0+.02,MX1-.02,MZ0+.02,MZ1-.02,E,MH,m.black); [Mz,Mb].forEach(F=>{ C.wall(F,MX0,MX1,E+.1,E+.95,'white',{len:1.5,h:.85}); if(glass) glaze(F,MX0+.2,MX1-.2,E+1.0,MH-.05,14,1,{warm:.12,fr:0}); });
    for(let i=0;i<n;i++){ const [a,y0]=p(PI*i/n),[b,y1]=p(PI*(i+1)/n),l=Math.hypot(b-a,y1-y0),an=-Math.atan2(y1-y0,b-a); for(let k=0;k<nx;k++){ if((k+.5)/nx>part) continue; L.push([at(GEO(e-.05,.2,l+.05),MX0-.3+(k+.5)*e,(y0+y1)/2+.06,(a+b)/2,an),shade(pick(HWC),.12)]); } const xs=part<1?[...Array(nx+1).keys()].map(k=>MX0-.3+k*e).filter(x=>(x-MX0)/(MX1-MX0)>part-.1):[]; [...xs,MX0-.3,MX1+.3].forEach(x=>C.beam(L,[x,y0,a],[x,y1,b],.26,.44,C.WHITEB[2])); }
    if(part===1){ const g=H.extrude([...Array(n+1)].map((_,i)=>{ const [z,y]=p(PI*i/n); return [z,y-.12]; }).reverse(),MX1-MX0+.2,m.black,0,H.root,0); g.rotation.y=-PI/2; g.position.x=(MX0+MX1)/2; }
    [Mx,Mw].forEach(F=>C.wall(F,MZ0,MZ1,E+.1,MH+MR,'white',{len:.75,h:1.2,top:z=>MH+MR*Math.sqrt(Math.max(0,1-((z-ZC)/hw)**2))-.12})); mesh(L); };
  // white office with a rounded corner and two window bands. h = wall height so far
  const DO=[3.2,5.8,0,3.0], office=(h=OH,{glass=1,kind='white'}={})=>{ const o={core:0,len:1.6,h:.95}; C.solid(off,0,h,m.black,-.04); C.box(off,.02,1.2,kind,{...o,hz:[DO]}); if(h>4) C.box(off,3.9,Math.min(h,5.4),kind,o); if(h>8) C.box(off,8.0,h,kind,o); if(glass){ C.glassband(off,1.2,3.9,{rows:2,w:1.3,core:0,warm:.22,post:3}); if(glass>1) C.glassband(off,5.4,8.0,{rows:2,w:1.3,core:0,warm:.22,post:3}); } if(h>4){ C.ring(off,4.05,{h:.28,d:.8,q:C.WHITEB[2]}); C.ring(off,5.3,{h:.24,d:.3,q:C.WHITEB[1]}); } if(h>8) C.ring(off,8.15,{h:.28,d:.9,q:C.WHITEB[2]}); };
  return {C,P,flip,FX,FZ,BX,BZ,OX,OZ,walls,canopy,bayskin,monitor,office,DO}; };

registerBuilding({ id:'il-depot', name:'Israeli Warehouse', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const K=kit(H), {C,FX,FZ,BX,BZ,OX,OZ}=K, {THREE,add,m,at,bg,bb,bx,shade,pick,trim,glaze,hazard,shutter,unit,mesh,GEO,block,pipe,silo,YEL,forklift,truck,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- storage hall: solid core with a lit bay behind the open dock door ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7, S=m.black; block(WX0,WX1-.02,WZ0+.02,c0,0,E,S); block(WX0,WX1-.02,c1,WZ1-.02,0,E,S); block(WX0,ix,c0,c1,0,E,S); block(ix,WX1-.02,c0,c1,0,SILL,m.slab); block(ix,WX1-.02,c0,c1,DTOP+.6,E,S);
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,UP); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,ORG)); }); [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); }); mesh(R,m.sign); }
  K.walls(); C.eggcrate(FX,...GRID,{nx:11,ny:1,d:.75,t:.34,sill:.3}); glaze(FZ,...RIB,16,1,{warm:.18,fr:0}); C.brow(FZ,RIB[0]-.3,RIB[1]+.3,RIB[3],{d:1.0}); C.brow(FZ,RIB[0]-.2,RIB[1]+.2,RIB[2]-.24,{d:.45,h:.24});
  { const y=C.flatroof(RF.hall).top; K.monitor(); [-6.0,-1.8,2.4].forEach(x=>C.solar(x,7.3,y,{n:3,k:1.45})); unit(7.4,y,5.2,2.8,1.4,3.0,2); C.coolers(8.4,10.2,y,{n:3,ax:'x',k:1.3}); C.solar(-4.2,-8.8,y,{n:3,k:1.45}); C.solar(.4,-8.8,y,{n:3,k:1.45}); unit(5.2,y,-8.4,2.2,1.2,2.6,1); C.coolers(9.4,-10.4,y,{n:2,k:1.3}); }

  // ---------- truck docks on +X: shelters, terracotta shutters, bumpers, rounded canopies, lamps, apron ----------
  { DOCKS.forEach(c=>{ FX.bb(L,c-DW-.42,c-DW,SILL-.1,DTOP+.4,0,.8,[30,30,32]); FX.bb(L,c+DW,c+DW+.42,SILL-.1,DTOP+.4,0,.8,[30,30,32]); FX.bb(L,c-DW-.42,c+DW+.42,DTOP,DTOP+.42,0,.8,[30,30,32]); shutter(FX,c-DW,c+DW,c===OPEN?DTOP-.6:SILL,DTOP,TER[0]);
      [-1,1].forEach(o=>FX.bb(L,c+o*1.1-.22,c+o*1.1+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0); K.canopy(c); FX.bb(Q,c-.5,c+.5,DTOP+.5,DTOP+.64,.2,.9,LT); [c-DW-.9,c+DW+.9].forEach(s=>FX.bb(L,s-.14,s+.14,0,1.2,.6,.88,YEL)); });
    { const N=[]; DOCKS.forEach((c,i)=>C.letters(N,FX,c,8.1,String(5-i),1.35,C.SIGNTEAL,{d0:.1,d1:.26})); mesh(N,m.sign); }
    shutter(FX,...DRIVE,.1,4.4,TER[1]); hazard(FX,DRIVE[0]-.6,DRIVE[0],0,4.5,0,.6,1); hazard(FX,DRIVE[1],DRIVE[1]+.6,0,4.5,0,.6,1); C.brow(FX,DRIVE[0]-.8,DRIVE[1]+.8,4.5,{d:1.3,h:.34});
    for(let i=0;i<2;i++) for(let j=0;j<10;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.6+.05,WZ0+(j+1)*2.6-.05,shade(pick(C.BETON),.12)); DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+.6,WX1+5,.12,.15,c+o-.06,c+o+.06,YEL))); }

  // ---------- high-bay store: pale steel between white piers, rack windows, the board on the sun side, pallet sign on the shaded side ----------
  { block(HX0+.02,HX1-.02,HZ0+.02,HZ1-.02,0,HH,m.black); K.bayskin();
    const rackwin=(F,[a,b,y0,y1],ns,nm,mt)=>{ F.bx(a,b,y0,y1,0,.06,m.black); const R=[],lv=1.9; for(let y=y0+.2;y<y1-.4;y+=lv){ F.bb(R,a,b,y,y+.16,.12,.26,ORG); for(let s=a+.15;s<b-1;s+=1.32) if(((s*7+y*3)|0)%5) F.bb(R,s,s+1.1,y+.16,y+lv-.32,.06,.3,shade(pick([[176,142,98],[198,200,194],[184,146,100],[158,126,90]]),.22)); } for(let s=a+.1;s<b;s+=(b-a)/ns) F.bb(R,s-.08,s+.08,y0,y1,.08,.24,UP); mesh(R,mt); const M=[]; for(let s=a;s<=b+.01;s+=(b-a)/nm) F.bb(M,s-.12,s+.12,y0,y1,.34,.54,W); for(let y=y0;y<=y1+.01;y+=(y1-y0)/Math.round((y1-y0)/2.6)) F.bb(M,a,b,y-.12,y+.12,.34,.52,W); mesh(M); };
    rackwin(BZ,WIN,2,4,m.sign); rackwin(BX,WINX,6,8,m.any); C.hsign(BX,(HZ0+HZ1)/2,26.4,'מחסן',{size:2.35,pad:.75});
    { const c=(HX0+HX1)/2,y=23.7,F=BZ,G=[]; for(let i=0;i<4;i++) F.bb(G,SGN[0]+i*1.75+.01,SGN[0]+(i+1)*1.75-.01,SGN[2],SGN[3],.04,.25,shade(C.SIGNTEAL,.08)); F.bb(G,c-2.8,c+2.8,y-2.2,y-1.85,.25,.42,[236,226,194]); [-2.5,-.2,2.0].forEach(o=>F.bb(G,c+o,c+o+.5,y-2.6,y-2.2,.25,.42,[236,226,194])); [[-2.6,-.1,-1.7,.4],[.1,2.6,-1.7,.4],[-1.3,1.3,.55,2.3]].forEach(([s0,s1,a,b])=>F.bb(G,c+s0,c+s1,y+a,y+b,.25,.42,[236,226,194])); mesh(G,m.sign); }
    const y=C.flatroof(RF.bay).top; C.solar(HX1-2.2,-2.6,y,{n:4,k:1.5}); C.solar(HX1-6.4,-2.6,y,{n:4,k:1.5}); unit(-13.6,y,-11,2.6,1.3,3.2,2); C.aerials(HX0+1.3,4.4,y,{n:1,h:3.4});
    [[HX1,HZ1],[HX1,HZ0],[HX0,HZ1]].forEach(([x,z])=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,HH+1.32,z)); }

  // ---------- office pod: white, rounded corner, two window bands under sun shades ----------
  { K.office(OH,{glass:2}); C.doors(OZ,4.5,2.0,2.7); C.brow(OZ,3.0,6.0,3.05,{d:1.5}); OZ.bb(Q,3.6,5.4,2.93,3.05,.2,1.3,LT); const y=C.flatroof(RF.off).top; C.solar(9.6,15.7,y,{n:2,k:1.3}); C.solar(5.8,15.7,y,{n:2,k:1.3}); C.coolers(2.4,15.6,y,{n:2,k:1.2}); C.planter(OX0+.4,OZ1+.65,{kind:'boug',w:1.0,h:.6}); }

  // ---------- sprinkler tank and pump house in the shaded corner ----------
  silo(TX,TZ,TR,TH,{rows:5,n:16,q:C.SAND[0],band:.8}); C.box({x0:-11,x1:-9.2,z0:7.8,z1:12.2},0,3.2,'white',{len:1.1,h:.8}); { const y=C.flatroof({x0:-11,x1:-9.2,z0:7.8,z1:12.2,y:3.2,p:.25,over:.15,band:0,t:1.1}); } pipe(L,[[TX+TR,1.2,TZ],[-11,1.2,TZ]],.22,[206,60,44]); pipe(L,[[-10.2,1.2,12.2],[-10.2,1.2,12.6],[-9.2,1.2,12.6]],.2,[206,60,44]);

  // ---------- finish: downpipes, lamps, ladder, staff door ----------
  { C.downpipe(FZ,[-8.5,-1.0],.1,E-.5,{d:.34}); C.downpipe(FX,[6.75],.1,E-.5,{d:.34}); C.doors(FZ,-4.2,1.4,2.6); C.brow(FZ,-5.4,-3.0,3.05,{d:1.2}); lampAt(FZ,-7,6.4); lampAt(FX,10,7.2);
    for(let y=E+.6;y<HH+.8;y+=.55) BX.bb(L,HZ1-1.5,HZ1-1.0,y,y+.09,.55,.66,DK); [HZ1-1.55,HZ1-1.0].forEach(s=>BX.bb(L,s,s+.1,E+.4,HH+1.4,.5,.68,DK)); [E+3,E+6,E+9,E+12].forEach(y=>BX.bb(L,HZ1-1.75,HZ1-.75,y,y+.12,.2,1.2,YEL)); mesh(L); mesh(Q,m.sign); }

  // ---------- goods on the apron: pallets of crates, orange boxes, sawn timber, steel bundles; one forklift, one truck ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); }; [[16,-12.6,2,[176,140,96]],[16,-11.4,3,[176,140,96]],[17.2,-12,2,[214,216,212]],[16.2,5.6,2,[92,140,96]],[17.4,5.6,1,[92,140,96]]].forEach(q=>pal(...q)); [[16.2,1.42],[17.4,.8]].forEach(([x,y])=>{ for(let a=0;a<9;a++) P.push([at(GEO(.32,.3,.3),x-.36+(a%3)*.36,y+.06,5.6-.3+((a/3)|0)*.3,a,a*2,0),shade([234,142,40],.2)]); });
    for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(P,15.2,17.6,.2+k*.36,.52+k*.36,6.9+j*.5,7.3+j*.5,shade([200,158,102],.25)); [15.6,17.2].forEach(x=>bb(P,x-.1,x+.1,0,.2,6.8,8.3,[90,70,50])); for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.1,.25+k*.42,-9.4+j*.46+k*.23],[17.7,.25+k*.42,-9.4+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(15.6,OPEN,PI); truck(WX1+.4+4.4*1.1,.2,0,[206,196,168],'box'); }
  tufts([[-18.4,12.6],[17.8,10.4],[-8.8,-14.6]]);
},

// 1: slab poured, first concrete columns of hall, high-bay and office, foot panels on the dock side, cast panels and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,block,siteboard,mesh,bb,shade,pick,YEL}=H, L=[]; block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); C.solid(off,0,.4,m.slab);
  C.cframe({x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[E],{y0:.4,nx:4,nz:6,upto:.15,w:.6}); C.cframe({x0:HX0+.3,x1:HX1-.3,z0:HZ0+.3,z1:HZ1-.3},[HH],{y0:.4,nx:2,nz:5,upto:.13,w:.7}); C.cframe({x0:OX0+.4,x1:OX1-.6,z0:OZ0+.5,z1:OZ1-.6},[OH],{y0:.3,nx:3,nz:1,upto:.2});
  C.wall(K.FX,WZ0,1.9,.02,2.0,'conc',{holes:DH}); block(WX1-.4,WX1-.02,WZ0+.05,1.9,.4,1.0,m.slab); for(let j=0;j<10;j++) bb(L,WX1+.05,WX1+5.2,0,.12,WZ0+j*2.6+.05,WZ0+(j+1)*2.6-.05,shade(pick(C.BETON),.12));
  for(let i=0;i<10;i++) bb(L,-4,6,.52+(i>>2)*.16,.62+(i>>2)*.16,4+(i%4)*.3,4.12+(i%4)*.3,shade(C.REBAR,.25)); for(let i=0;i<5;i++) bb(L,-14,-12,.02+i*.3,.28+i*.3,8,12.6,shade(pick(C.WHITEB),.1)); for(let i=0;i<5;i++) bb(L,-6,4,.5+i*.3,.76+i*.3,-9,-6.6,shade(pick(C.WHITEB),.1)); for(let i=0;i<8;i++) bb(L,-16,-11,.5+(i>>1)*.24,.7+(i>>1)*.24,-10+(i%2)*.4,-9.8+(i%2)*.4,UP);
  [[WX1+.4,WZ0+.4],[WX1+.4,WZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(16.6,9.6,0);
},

// 2: concrete frame of the hall with its roof slab being cast, high-bay rack structure rising green and orange, office floors, first panels and one canopy rib
build2(H){
  const K=kit(H), {C}=K, {m,block,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[]; block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); C.solid(off,0,.4,m.slab);
  C.cframe({x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[E-.5],{y0:.4,nx:4,nz:6,w:.7,slabs:0,props:0}); [WZ0+.35,WZ1-.35].forEach(z=>bb(L,WX0,WX1,8.6,9.2,z-.3,z+.3,shade(C.BETON[0],.08))); [WX1-.35].forEach(x=>bb(L,x-.3,x+.3,8.6,9.2,WZ0,WZ1,shade(C.BETON[1],.08))); C.roofframe({...RF.hall,part:.34,prop:3.4});
  for(let x=HX0+.6;x<HX1-.4;x+=2.7) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4){ bb(L,x-.1,x+.1,.5,HH*.72,z-.1,z+.1,UP); bb(L,x-.1,x+.1,.5,HH*.72,z+1,z+1.2,UP); } for(let y=2.4;y<HH*.72;y+=1.9) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4) [z,z+1.1].forEach(q=>bb(L,HX0+.5,HX1-.5,y,y+.14,q-.08,q+.08,ORG));
  C.cframe({x0:OX0+.4,x1:OX1-.6,z0:OZ0+.5,z1:OZ1-.6},[OH-.4],{y0:.3,nx:3,nz:1,slabs:0,props:0}); C.paving(L,off,4.1,4.5,{cols:C.BETON,t:2}); C.roofframe({...RF.off,part:.35,prop:3});
  K.walls(6.6,{back:0}); block(WX1-.4,WX1-.03,WZ0+.05,WZ1-.05,.4,.98,m.slab); [[-9.8,-8.9],[-6,-5.1],[-2.1,-1.3],[1.7,2.5],[5.9,7.6]].forEach(([a,b])=>block(WX1-.4,WX1-.03,a,b,.9,6.5,m.slab)); block(WX1-.4,WX1-.03,WZ0+.05,WZ1-.05,5.4,6.5,m.slab); block(WX0+.05,SD[0],WZ1-.4,WZ1-.03,.4,6.5,m.slab); block(SD[1],WX1-.1,WZ1-.4,WZ1-.03,.4,6.5,m.slab); [-11.2,-7.4].forEach(c=>K.canopy(c,{part:0})); scaffold(K.FZ,WX0+.2,OX0-.4,E-1.4);
  for(let i=0;i<6;i++) bb(L,15,17.6,.1+i*.28,.34+i*.28,-6,-3.6,shade(pick(C.WHITEB),.1)); mesh(L); siteboard(16.6,9.6,0);
},

// 3: hall closed in white with its slab half paved and the vault half laid, canopies on three docks, docks without doors, high-bay skinned two thirds up, office glazed below
build3(H){
  const K=kit(H), {C,FX,FZ,BX,BZ}=K, {m,block,siteboard,scaffold,mesh,bb,bx,shade,pick}=H, L=[]; block(WX0,WX1-.02,WZ0,WZ1-.02,0,E-.3,m.black); DOCKS.forEach(c=>FX.bx(c-DW-.2,c+DW+.2,SILL,DTOP+.2,-.4,.02,m.inC)); K.walls(); FX.bx(...GRID,0,.05,m.black); FZ.bx(...RIB,0,.05,m.black); C.eggcrate(FX,GRID[0],-1,GRID[2],GRID[3],{nx:5,ny:1,d:.75,t:.34,sill:.3,glass:0});
  C.roofframe({...RF.hall,part:.62,prop:.3}); K.monitor({part:.45,glass:0}); DOCKS.forEach((c,i)=>K.canopy(c,{part:i<3?1:0}));
  block(HX0+.02,HX1-.02,HZ0+.02,HZ1-.02,0,HH*.66,m.black); K.bayskin(HH*.66,{holes:0}); C.cframe({x0:HX0+.3,x1:HX1-.3,z0:HZ0+.3,z1:HZ1-.3},[HH],{y0:HH*.64,nx:2,nz:5,w:.55}); for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,x-.1,x+.1,HH*.66,HH-.4,z-.1,z+.1,UP); for(let y=HH*.66+1;y<HH-1;y+=1.9) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,HX0+.6,HX1-.6,y,y+.14,z-.08,z+.08,ORG);
  K.office(OH,{glass:1}); C.roofframe({...RF.off,part:.6,prop:.3}); scaffold(FZ,WX0+.3,OX0-.4,E-1.2); for(let i=0;i<6;i++) bb(L,15,17.6,.1+i*.28,.34+i*.28,-6,-3.6,shade(pick(TER),.1)); mesh(L); siteboard(16.6,9.6,0);
},

// hit hard: roof slab fallen in, white walls ragged with their sun-shade grid hanging, canopies torn off, high-bay burnt open with bent racks, tank still standing
destroyed1(H){
  const K=kit(H), {C,FX,FZ,BX,BZ,OX,OZ,flip}=K, {m,face,rubble,scorch,trim,mesh,bb,bg,at,GEO,J,shade,pick,silo,block}=H, L=[], SW=C.soot(C.WHITEB), SS=C.soot(C.STEELB), HEAP={cols:[...SW,...C.soot(C.BETON),[60,54,48]]}, w={kind:'white'};
  scorch(HX0,WX1+4,WZ0,OZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.deck); C.cframe({x0:WX0+.6,x1:WX1-.6,z0:WZ0+.6,z1:WZ1-.6},[E],{y0:.3,nx:4,nz:6,upto:.62,w:.6,props:0});
  C.brokenwall(FX,WZ0,WZ1,s=>s<-7?14.6-Math.abs(s+11)*.4:s<1?7.2-Math.abs(s+3)*.3:9.4,{...w,holes:[...DH,DV]}); C.brokenwall(FZ,WX0,WX1,s=>s<OX0?11-Math.abs(s+6)*.6:8.4,{...w,holes:[SD]}); C.brokenwall(flip(face('x',WX0)),HZ1,WZ1,s=>11.5,w); C.brokenwall(flip(face('z',WZ0)),HX1,WX1,s=>12.6-Math.max(0,s)*.35,w); C.eggcrate(FX,GRID[0],-7.0,GRID[2],GRID[3],{nx:3,ny:1,d:.75,t:.34,sill:.3,gone:.3,glass:0});
  C.brokenroof({...RF.hall,y:9.6,over:-.8,keep:.42,drop:9}); C.solar(-4.6,7.6,9.9,{n:3,k:1.45,burnt:1}); DOCKS.forEach(c=>FX.bb(L,c-DW-.42,c+DW+.42,.75,1.3,0,.42,[22,22,22])); trim(FX,WZ0+.2,-9,8.4,.3);
  K.canopy(DOCKS[0],{cols:SW}); [[-6.6,.5],[-2.8,-.35],[4.6,.3]].forEach(([z,t],i)=>{ for(let k=0;k<6;k++) L.push([at(GEO(CD,.2,.62),WX1+1.6+(i%2)*.4,.5+Math.sin((k+.5)/6*PI)*.9,z-1.5+k*.55,(k-2.5)*-.32,t,.12+J(.1)),shade(pick(SW),.16)]); });
  C.brokenwall(BZ,HX0,HX1,s=>15-Math.abs(s+15)*.9,{kind:'steel',cols:SS,holes:[[HX0+2,HX1-2,3.4,8.6]]}); C.brokenwall(BX,HZ0,HZ1,s=>s<-4?20:15,{kind:'steel',cols:SS}); C.brokenwall(flip(face('x',HX0)),HZ0,HZ1,s=>17-Math.max(0,s+4)*.6,{kind:'steel',cols:SS}); C.brokenwall(flip(face('z',HZ0)),HX0,HX1,s=>19+Math.sin(s)*1.5,{kind:'steel',cols:SS});
  for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4){ const h=15+Math.abs((x*3+z*7)|0)%4*2.4, lean=((x+z)|0)%2?.9:-.6; [0,1.1].forEach(o=>L.push([bg([x,0,z+o],[x+lean,h,z+o+.3],.13,.13,4),[70,96,84]])); for(let y=2.4;y<h-1;y+=1.9) if(((y*5+x)|0)%3) L.push([bg([x,y,z],[x+2.6,y-.3-((x|0)%2)*.8,z],.09,.09,4),[160,92,48]]); }
  silo(TX,TZ,TR,TH*.85,{rows:4,n:16,q:[140,126,102],dome:0}); rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4,190,{ember:.1,...HEAP}); rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,5,90,{ember:.1,...HEAP});
  { const x0=WX1+.5; bb(L,x0,x0+6.0,.7,1.05,-.9,1.3,[40,38,36]); for(let i=0;i<7;i++) bb(L,x0+i*.8,x0+i*.8+.74,1.05,3.4-(i>4?(i-4)*.5:0),-1.1,1.5,shade(pick(SW),.2)); [[x0+1,-1],[x0+1,1.4],[x0+2.2,-1],[x0+2.2,1.4]].forEach(([x,z])=>L.push([bg([x,.55,z-.2],[x,.55,z+.2],.55,.55,10),[26,24,22]])); }
  C.solid(off,0,.4,m.deck); C.brokenwall(OZ,OX0,OX1-OR,s=>s<5?7.6:4.6,{...w,holes:[K.DO,[6.4,9.2,1.2,3.6]]}); C.brokenwall(OX,OZ0,OZ1-OR,s=>6,w); C.roundwall(OX1-OR,OZ1-OR,OR,0,PI/2,0,3.4,'white',{cols:SW}); C.brokenroof({...RF.off,y:5.4,over:-.4,keep:.45,drop:5}); rubble(OX0+.3,OX1-.5,OZ0+.2,OZ1-.3,2,50,HEAP); mesh(L);
},

// low heap: the dock line with one canopy shell, a stand of bent green rack uprights
destroyed2(H){
  const K=kit(H), {C,FX,flip}=K, {m,face,rubble,scorch,mesh,bb,bg,at,GEO,J,R,shade,pick,block}=H, L=[], SW=C.soot(C.WHITEB), HEAP={cols:[...SW,...C.soot(C.BETON),[226,222,210],[60,54,48]]}, w={kind:'white'};
  scorch(HX0,WX1+4,WZ0,OZ1); scorch(HX0,WX1,WZ0,WZ1); block(WX0,WX1,WZ0,WZ1,0,.4,m.deck); block(HX0,HX1,HZ0,HZ1,0,.4,m.deck); C.solid(off,0,.35,m.deck);
  C.brokenwall(FX,WZ0,WZ1,s=>1.8,{...w,holes:DH}); C.brokenwall(flip(face('z',WZ0)),HX1,WX1,s=>2.4,w); C.brokenwall(flip(face('x',HX0)),HZ0,HZ1,s=>3.4,{kind:'steel',cols:C.soot(C.STEELB)}); C.brokenwall(flip(face('z',HZ0)),HX0,HX1,s=>2.8,{kind:'steel',cols:C.soot(C.STEELB)});
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.6,240,HEAP); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,140,{cols:[...C.soot(C.STEELB),...SW]}); rubble(OX0,OX1-.5,OZ0,OZ1-.3,1.4,60,HEAP);
  for(let i=0;i<26;i++) L.push([at(GEO(2+R()*.8,.24,1.2+R()*.6),WX0+2+R()*17,1.0+R()*1.3,WZ0+2.4+R()*22,J(.7),J(3),J(.6)),shade(pick(SW),.2)]); DOCKS.forEach(c=>bb(L,WX1,WX1+.42,.75,1.3,c-1.3,c-.9,[22,22,22])); for(let k=0;k<6;k++) L.push([at(GEO(CD,.2,.62),WX1+1.7,.35+Math.sin((k+.5)/6*PI)*.95,-8.4+k*.55,(k-2.5)*-.32,.2,0),shade(pick(SW),.14)]);
  [[-16.2,-11],[-13.5,-11],[-16.2,-6.6],[-10.8,-6.6]].forEach(([x,z],i)=>{ L.push([bg([x,0,z],[x+1.6,5.0-i*.5,z+.8],.14,.14,4),[74,100,88]]); L.push([bg([x,0,z+1.1],[x+1.2,4.6-i*.5,z+1.6],.14,.14,4),[74,100,88]]); bb(L,x,x+2.2,2.2-i*.3,2.34-i*.3,z-.08,z+.08,[130,76,42]); }); L.push([bg([TX-TR,1.3,TZ],[TX+TR,1.9,TZ+1],1.3,1.3,10),[128,116,96]]); mesh(L);
}});
}
