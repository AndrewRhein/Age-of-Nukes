// Iranian warehouse (ir-depot), 3 × 3 tiles: the same plan as `depot`. Kept: the long storage hall with a row of truck docks to the sun, one of them open
// with lit racks and a truck backed up to it, the raised line of rooflights, the tall high-bay store with rack windows and the pallet sign, the office
// on the front corner, the sprinkler tank, pallets and forklift.
// Iranian: a caravanserai. Thick buff brick walls with round corner towers and stepped merlons, the docks as five deep pointed arches with a second row of
// arches over them, a tall tiled gate portal as the drive-in door, a row of brick domes with skylights on the straw roof, the high-bay as a sand concrete
// keep with giant pointed rack windows and the board انبار (warehouse), the tank as a domed brick cistern.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const WX0=-9, WX1=12, WZ0=-14, WZ1=13, E=15.4, ZC=-.5;             // storage hall: box, top of its walls, line of the domes
const HX0=-18, HX1=-9, HZ0=-14, HZ1=6, HH=29.2;                     // high-bay store behind the hall
const OX0=1, OX1=12, OZ0=WZ1, OZ1=18, OH=9;                         // two-storey office on the front corner
const AR=[-13.1,5.9], AD=1.6, AH=6.9, AT=8.3;                       // arches over the docks: from, to, depth, top of the bays, top of the brick
const DOCKS=[-10.92,-7.26,-3.6,.06,3.72], OPEN=-3.6, DW=1.3, SILL=1.3, DTOP=4.5;   // dock doors: centres, half width, sill, head
const GM=9.75, GW=7, GH=19.6, GD=1.7, GAW=4.4, GAH=12;               // gate portal: middle, width, height, depth, its arch
const UP2=[8.9,13.3];                                               // upper row of arches
const TX=-14, TZ=10, TR=2.8, TH=9.6;                                // cistern
const DM=[-5.8,-.9,4,8.9], DMR=2.15;                                // domes on the hall roof
const TWR=[[12.1,-14,1.95],[WX0+.6,WZ1-.3,2.1],[OX1-.5,OZ1-.6,2.15]], TWH=[18.2,18.2,11.6];   // round corner towers: x, z, radius; deck heights
const hall={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, bay={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, off={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1};
const RF={ hall:{kind:'flat',...hall,y:E,over:.35,p:.95,ax:'z',merlons:{w:1.6,h:1.15}}, bay:{kind:'flat',...bay,y:HH,over:.35,p:.95,ax:'z',merlons:{w:1.7,h:1.25}}, off:{kind:'flat',...off,y:OH,over:.3,p:.7,bh:.3,ax:'x'} };
const DK=[52,60,66], LT=[255,226,160], TQD=[44,140,130], ORG=[230,120,40], UP=[74,112,98];
const WIN=[(HX0+HX1)/2,2.6,5.6,15.6], WINX=[[-10.6,17.6],[-4,17.6],[2.6,17.6]], WXS=[4.4,5.6], SGN=[-17.2,-9.8,20.2,26.6];     // rack window on the shaded face (middle, sill, width, height), three on the sunlit face, pallet sign
const SDR=-4.2;

const kit=H0=>{ const H={...H0,PRIMER:[[176,150,110],[164,138,100],[188,162,122]]}, C=IR(H), {flip}=C, {face,m,mesh,bb,block,shade,pick}=H, FX=face('x',WX1), FZ=face('z',WZ1), BX=face('x',HX1), BZ=face('z',HZ1), OX=face('x',OX1), OZ=face('z',OZ1), FA=face('x',WX1+AD);
  RF.bay.cols=C.CONCS; RF.bay.merlons.cols=C.CONCS; RF.off.cols=C.TRAV;
  // hall walls. raw = bare new brick
  const WINZ=[[-5.2,8.4],[-1.4,8.4]], walls=(h=E,{glass=1,raw=0,back=1}={})=>{ const o={cols:raw?C.RAW:C.BUFF}, a=raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.2}, D=C.archholes([[SDR,.05]],1.9,3.6), W=h>13.4?C.archholes(WINZ,2.2,4.6):[]; C.wall(FX,WZ0,WZ1,.02,Math.min(h,1.7),'base',{holes:[[AR[0],AR[1],0,AH],[GM-GW/2,GM+GW/2,0,40]]}); C.wall(FZ,WX0,OX0,.02,Math.min(h,1.7),'base',{holes:D}); if(h<1.8) return;
    if(W.length) C.archwins(FZ,WINZ,2.2,4.6,{...a,ny:3}); C.archwins(FZ,[[SDR,.05]],1.9,3.6,{...a,fill:'dark',sill:0}); C.wall(FX,WZ0,WZ1,1.7,h,'buff',{...o,holes:[[AR[0],AR[1],0,h>AT?AT:AH],[GM-GW/2+.1,GM+GW/2-.1,0,40],...(h>UP2[1]?[[AR[0],AR[1],...UP2]]:[])]}); C.wall(FZ,WX0,WX1,1.7,h,'buff',{...o,holes:[...D,...W,[OX0,OX1,0,OH]]}); if(back){ C.wall(flip(face('z',WZ0)),HX1,WX1,.02,h,'buff',{k:1.2}); C.wall(flip(face('x',WX0)),HZ1,WZ1,.02,h,'buff',{k:1.2}); } };
  // the five dock arches with their brick top and a band of tile; upper = second row over them
  const docks=({raw=0,top=1,n=5,upper=1,glass=1}={})=>{ const e=(AR[1]-AR[0]-.7)/5,b=AR[0]+.7+e*n,cols=raw?C.RAW:C.BUFF; C.eggcrate(FX,AR[0],b,.02,AH,{nx:n,ny:1,d:AD,t:.7,glass:0,sill:0,cols,...(raw?{ring:C.RAW,tile:0}:{})}); if(top){ block(WX1,WX1+AD-.02,AR[0],b,AH,AT,m.black); C.wall(FA,AR[0],b,AH,AT,'buff',{cols}); [[face('z',b),1],[flip(face('z',AR[0])),0]].forEach(([G])=>C.wall(G,WX1,WX1+AD,AH,AT,'buff',{cols})); const L=[]; C.paving(L,{x0:WX1,x1:WX1+AD+.2,z0:AR[0]-.2,z1:b+.2},AT,AT+.18,{t:1.6,cols:C.STRAW}); mesh(L); if(!raw) C.frieze(FA,AR[0],b,(AH+AT)/2+.05,{h:.95,d:.22,size:.95}); }
    if(upper) C.eggcrate(FX,AR[0],b,...UP2,{nx:n,ny:1,d:.6,t:.7,glass,sill:.12,cols:C.TRAV,warm:.25}); };
  const portal=(o={})=>C.iwan(FX,GM,GW,GH,{d:GD,bk:1.2,yb:E+.9,b:.95,aw:GAW,ah:GAH,open:1,...o});
  const towers=(part='done',hs=TWH)=>TWR.forEach(([x,z,r],i)=>C.roundtower(x,z,r,hs[i],{kind:'buff',cols:part==='frame'?C.RAW:undefined,part,taper:.9,full:TWH[i],slits:part==='done'?1:0,band:part==='done',tile:part==='done',k:.9}));
  // high-bay skin in sand concrete with a giant pointed rack window, up to h
  const bayskin=(h=HH,{holes=1,back=1}={})=>{ const a=holes?C.archholes([[WIN[0],WIN[1]]],WIN[2],WIN[3]):[], b=holes&&h>WINX[0][1]+WXS[1]?C.archholes(WINX,...WXS):[]; C.wall(BZ,HX0,HX1,.02,h,'conc',{holes:a}); C.wall(BX,HZ0,HZ1,E+.3,h,'conc',{holes:b}); if(back){ C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,h,'conc',{k:1.2}); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,h,'conc',{k:1.2}); } if(a.length) C.archwins(BZ,[[WIN[0],WIN[1]]],WIN[2],WIN[3],{fill:'dark',rw:.45}); if(b.length) C.archwins(BX,WINX,...WXS,{fill:'dark'}); if(h>HH-.1) [[BZ,HX0,HX1],[BX,HZ0,HZ1]].forEach(([F,p,q])=>C.frieze(F,p,q,HH-.8,{h:1.1,d:.3,size:1.1})); };
  const OWX=[[14.4,.8],[14.4,5.2]], OWZ=[[2.8,.8],[5.6,.8],[8.4,.8],[2.8,5.2],[5.6,5.2],[8.4,5.2]], office=(h=OH,{glass=1,kind='trav'}={})=>{ const f=P=>P.filter(([,y])=>y+3<h), A=f(OWX),B=f(OWZ); C.box(off,.02,h,kind,{hZ:0,hx:C.archholes(A,1.7,2.9),hz:C.archholes(B,1.7,2.9)}); if(A.length) C.archwins(OX,A,1.7,2.9,{glass,warm:.3}); if(B.length) C.archwins(OZ,B,1.7,2.9,{glass,warm:.3}); if(h>8) C.stringcourse(OZ,OX0,OX1,4.6,{h:.35,d:.3}); };
  const slabs=(mt=m.slab)=>{ block(WX0,WX1,WZ0,WZ1,0,.5,mt); block(HX0,HX1,HZ0,HZ1,0,.5,mt); block(OX0,OX1,OZ0,OZ1,0,.4,mt); };
  const apron=()=>{ const L=[]; for(let i=0;i<2;i++) for(let j=0;j<10;j++) bb(L,WX1+.05+i*2.6,WX1+2.6+i*2.6,0,.12,WZ0+j*2.6+.05,WZ0+(j+1)*2.6-.05,shade(pick(C.CONCS),.12)); mesh(L); };
  return {C,flip,FX,FZ,BX,BZ,OX,OZ,FA,walls,docks,portal,towers,bayskin,office,slabs,apron}; };

registerBuilding({ id:'ir-depot', name:'Iranian Warehouse', role:'Stores food, timber and steel · 3 × 3 tiles', dist:98, ty:11, seed:64,

build(H){
  const K=kit(H), {C,FX,FZ,BX,BZ,OX,OZ,FA}=K, {THREE,add,m,at,bg,bb,bx,shade,pick,hazard,shutter,unit,mesh,GEO,block,pipe,YEL,forklift,truck,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- storage hall: solid core with a lit bay behind the open dock door and a dark one behind the gate ----------
  { const c0=OPEN-DW-.2, c1=OPEN+DW+.2, ix=WX1-7, S=m.black; block(WX0,WX1-.02,WZ0+.02,c0,0,E,S); block(WX0,WX1-.02,c1,GM-GAW/2,0,E,S); block(WX0,WX1-.02,GM+GAW/2,WZ1-.02,0,E,S); block(WX0,WX1-5,GM-GAW/2,GM+GAW/2,0,E,S); block(WX1-5,WX1-.02,GM-GAW/2,GM+GAW/2,GAH,E,S); bx(WX1-5,WX1+GD,.05,.16,GM-GAW/2,GM+GAW/2,m.inC); bx(WX1-5,WX1-4.9,.1,GAH,GM-GAW/2,GM+GAW/2,m.inC); block(WX0,ix,c0,c1,0,E,S); block(ix,WX1-.02,c0,c1,0,SILL,m.slab); block(ix,WX1-.02,c0,c1,DTOP+.6,E,S);
    bx(ix,WX1-.2,SILL,SILL+.06,c0,c1,m.inC); bx(ix,ix+.1,SILL,DTOP+.6,c0,c1,m.inC); bx(ix,WX1-.3,DTOP+.5,DTOP+.6,c0,c1,m.inC);
    const R=[]; [c0+.25,c1-.25].forEach(z=>{ for(let x=ix+.6;x<WX1-.4;x+=2.1) bb(R,x-.07,x+.07,SILL,DTOP+.5,z-.07,z+.07,UP); [2.4,3.6].forEach(y=>bb(R,ix+.4,WX1-.4,y,y+.14,z-.1,z+.1,ORG)); }); [[SILL,2.4],[2.55,3.6],[3.75,4.4]].forEach(([y0,y1])=>{ for(let x=ix+.7;x<WX1-1.4;x+=1.35) [c0+.6,c1-.6].forEach(z=>bb(R,x,x+1.15,y0+.12,y1-.15,z-.55,z+.55,shade(pick([[176,140,96],[214,216,212],[188,150,104]]),.25))); }); mesh(R,m.sign); }
  K.walls(); K.docks(); C.frieze(FZ,WX0,WX1,E-.75,{h:1,d:.3,size:1});
  { const y=C.seamroof(RF.hall).top; DM.forEach(x=>C.dome(x,ZC,y,DMR,{h:2.7,drum:.9,cols:'brick',eye:1,wins:0,tile:0})); C.evapcoolers(-5.6,7.4,y,{n:3,k:1.45}); C.evapcoolers(-1.2,7.4,y,{n:3,k:1.45}); unit(4.4,y,6.6,2.8,1.4,3.0,2); C.watertanks(8.2,4.4,y,{n:2,k:1.35,ax:'x'}); C.evapcoolers(-4.2,-8.8,y,{n:3,k:1.45}); C.evapcoolers(2.6,-8.8,y,{n:3,k:1.45}); unit(7.6,y,-8.4,2.2,1.2,2.6,1); }

  // ---------- truck docks: doors deep in the arches, bumpers, lamps, tiled fields over the doors ----------
  { const hd=C.headline('persian',2.96,AH-.42); DOCKS.forEach(c=>{ FX.bx(c-1.5,c+1.5,.02,SILL-.05,0,.06,m.slab); FX.bb(L,c-DW-.2,c-DW,SILL-.1,DTOP+.3,0,.8,[40,36,32]); FX.bb(L,c+DW,c+DW+.2,SILL-.1,DTOP+.3,0,.8,[40,36,32]); FX.bb(L,c-DW-.2,c+DW+.2,DTOP,DTOP+.35,0,.8,C.CREAM[0]); shutter(FX,c-DW,c+DW,c===OPEN?DTOP-.6:SILL,DTOP,TQD); { const P=[]; for(let i=0;i<8;i++){ const a=-1.46+i*.365,b=a+.365; P.push([[c+a,DTOP+.35],[c+b,DTOP+.35],[c+b,hd.yy(b)-.02],[c+a,hd.yy(a)-.02]]); } C.tiles(C.fmap(FX,.03),{polys:P,box:[c-1.46,c+1.46,DTOP+.35,AH-.4]},{pat:'star',size:1.46}); }
      [-1,1].forEach(o=>FX.bb(L,c+o*.95-.22,c+o*.95+.22,.75,1.3,0,.42,[22,22,22])); FX.bb(L,c-DW+.1,c+DW-.1,SILL-.08,SILL+.02,0,.55,[64,70,74]); hazard(FX,c-DW,c+DW,.4,.72,0,.12,0); FX.bb(Q,c-.5,c+.5,DTOP+.2,DTOP+.34,.8,1.1,LT); }); for(let i=0;i<=5;i++){ const s=AR[0]+.35+i*(AR[1]-AR[0]-.7)/5; [-.2,.2].forEach(o=>FA.bb(L,s+o-.12,s+o+.12,0,1.2,.05,.3,YEL)); }
    K.portal({merlons:1,team:1}); shutter(face2(),GM-GAW/2,GM+GAW/2,6,GAH-2.6,TQD); hazard(face3(),GM-GAW/2-.55,GM-GAW/2-.02,0,4.4,-.05,.4,1); hazard(face3(),GM+GAW/2+.02,GM+GAW/2+.55,0,4.4,-.05,.4,1); K.apron(); DOCKS.forEach(c=>[-1.75,1.75].forEach(o=>bb(L,WX1+AD+.2,WX1+5,.12,.15,c+o-.06,c+o+.06,YEL))); }
  function face2(){ return H.face('x',WX1-.5); } function face3(){ return H.face('x',WX1+GD); }

  // ---------- high-bay store: sand concrete, pointed rack windows, the board on the sun side, pallet sign on the shaded side ----------
  { block(HX0+.02,HX1-.02,HZ0+.02,HZ1-.02,0,HH,m.black); K.bayskin();
    const rackwin=(F,c,y0,w,h,mt)=>{ const hd=C.headline('persian',w,h),R=[],lv=1.9,a=c-w/2,b=c+w/2; for(let y=.2;y<h-1;y+=lv){ const hw=x=>hd.yy(x-c)>y+lv-.3; for(let s=a+.12;s<b-1;s+=1.3){ if(!hw(s)||!hw(s+1.1)) continue; F.bb(R,s-.06,s+1.2,y0+y,y0+y+.16,.12,.26,ORG); if(((s*7+y*3)|0)%5) F.bb(R,s,s+1.1,y0+y+.16,y0+y+lv-.32,.06,.3,shade(pick([[176,142,98],[198,200,194],[184,146,100],[158,126,90]]),.22)); } } [a+.1,c,b-.1].forEach(s=>F.bb(R,s-.09,s+.09,y0,y0+hd.yy(s-c)-.1,.08,.3,UP)); mesh(R,mt); };
    rackwin(BZ,...WIN,m.sign); WINX.forEach(([s,y])=>rackwin(BX,s,y,...WXS,m.any)); C.hsign(BX,(HZ0+HZ1)/2,25.85,'انبار',{size:2.15,pad:.45});
    { const c=(HX0+HX1)/2,y=23.4,F=BZ,G=[],E2=[]; for(let i=0;i<4;i++) F.bb(G,SGN[0]+i*1.85+.01,SGN[0]+(i+1)*1.85-.01,SGN[2],SGN[3],.04,.25,shade(C.SIGNTEAL,.08)); [[.25,.4,C.CREAM[0]],[.5,.3,C.TURQ[1]]].forEach(([e,k,q])=>{ [[SGN[0]-e,SGN[1]+e,SGN[3],SGN[3]+e],[SGN[0]-e,SGN[1]+e,SGN[2]-e,SGN[2]],[SGN[0]-e,SGN[0],SGN[2],SGN[3]],[SGN[1],SGN[1]+e,SGN[2],SGN[3]]].forEach(v=>F.bb(E2,...v,0,k,q)); }); mesh(E2); F.bb(G,c-2.8,c+2.8,y-2.3,y-1.95,.25,.42,[236,226,194]); [-2.5,-.2,2.0].forEach(o=>F.bb(G,c+o,c+o+.5,y-2.7,y-2.3,.25,.42,[236,226,194])); [[-2.6,-.1,-1.8,.3],[.1,2.6,-1.8,.3],[-1.3,1.3,.45,2.2]].forEach(([s0,s1,a,b])=>F.bb(G,c+s0,c+s1,y+a,y+b,.25,.42,[236,226,194])); mesh(G,m.sign); }
    const y=C.seamroof(RF.bay).top; C.evapcoolers(HX1-2.4,-1.8,y,{n:3,k:1.5}); C.evapcoolers(HX1-6.2,-1.8,y,{n:3,k:1.5}); C.watertanks(-12.4,-9.4,y,{n:2,k:1.45}); unit(-15.6,y,-10.6,2.6,1.3,3.2,2); C.aerials(HX0+1.3,4.4,y,{n:1,h:3.4});
    [[HX1,HZ1],[HX1,HZ0],[HX0,HZ1]].forEach(([x,z])=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,HH+2.3,z)); }

  // ---------- office: travertine with pointed windows, small dome ----------
  { K.office(); C.archwins(OZ,[[2.8,.05]],1.9,3.6,{fill:'dark',sill:0}); C.doors(OZ,2.8,1.5,2.6); const y=C.seamroof(RF.off).top; C.skydome(4.2,15.4,y,1.75,{cols:'brick'}); C.evapcoolers(8.6,15.4,y,{n:2,ax:'x',k:1.3}); C.planter(OX0+.2,OZ1+.75,{w:1.3}); C.planter(5.6,OZ1+.75,{w:1.3}); }
  K.towers();

  // ---------- cistern and pump house in the shaded corner ----------
  C.roundtower(TX,TZ,TR,TH-2.6,{kind:'buff',taper:.97,merlons:0,slits:0,p:.3,tile:1,band:0,k:.9}); C.teamring(TX,TZ,TR-.02,4.1,{h:.6}); C.dome(TX,TZ,TH-2.4,TR-.25,{h:3.6,drum:.3,cols:'brick',wins:0,tile:0,fin:0}); C.box({x0:-11,x1:-9.2,z0:7.8,z1:11.4},0,3.2,'buff',{k:.8}); C.flatroof({x0:-11,x1:-9.2,z0:7.8,z1:11.4,y:3.2,p:.25,over:.15,band:0,t:1.1}); pipe(L,[[TX+TR,1.2,TZ],[-11,1.2,TZ]],.22,[206,60,44]);

  // ---------- finish: downpipes, lamps, ladder, staff door ----------
  { C.downpipe(FZ,[.4],.1,E-1.6,{d:.34}); C.doors(FZ,SDR,1.5,2.6); lampAt(FZ,SDR,4.6); lampAt(OZ,7,4.1); for(let y=E+.6;y<HH+.8;y+=.55) BX.bb(L,HZ1-1.0,HZ1-.5,y,y+.09,.55,.66,DK); [HZ1-1.05,HZ1-.5].forEach(s=>BX.bb(L,s,s+.1,E+.4,HH+1.2,.5,.68,DK)); [E+3,E+6,E+9,E+12].forEach(y=>BX.bb(L,HZ1-1.25,HZ1-.25,y,y+.12,.2,1.2,YEL)); mesh(L); mesh(Q,m.sign); }

  // ---------- goods on the apron: crates, sacks, rolled carpets, sawn timber, steel bundles; one forklift, one truck ----------
  { const P=[], pal=(x,z,n,q)=>{ bb(P,x-.6,x+.6,0,.16,z-.5,z+.5,[176,134,84]); for(let k=0;k<n;k++) bb(P,x-.55,x+.55,.16+k*.62,.74+k*.62,z-.45,z+.45,shade(q,.18)); }; [[16.2,-12.6,2,[176,140,96]],[16.2,-11.4,3,[176,140,96]],[17.4,-12,2,[214,206,186]],[16.4,4.6,1,[196,168,118]]].forEach(q=>pal(...q)); [[0,0],[1,0],[2,0],[.5,1],[1.5,1]].forEach(([i,j],k)=>{ const q=[C.CARP[0],C.TEAL[0],C.OCHRE[1],C.CARP[2],C.TEAL[2]][k],z=5.9+i*.56,y=.42+j*.48; P.push([bg([15.3,y,z],[17.7,y,z],.27,.27,9),shade(q,.1)],[bg([15.2,y,z],[15.5,y,z],.28,.28,9),C.CREAM[0]],[bg([17.5,y,z],[17.8,y,z],.28,.28,9),C.CREAM[0]]); }); bb(P,15.4,17.6,0,.16,5.5,7.4,[176,134,84]);
    for(let k=0;k<3;k++) for(let j=0;j<4-k;j++) P.push([bg([15.4,.25+k*.42,-9.2+j*.46+k*.23],[18,.25+k*.42,-9.2+j*.46+k*.23],.2,.2,8),shade([150,156,160],.2)]);
    mesh(P); forklift(16,OPEN,PI); truck(WX1+.7+4.4*1.1,DOCKS[3],0,[206,186,148],'box'); }
  tufts([[-18.4,12.6],[17.8,10.4],[-8.8,-14.6]]);
},

// 1: slab poured, first concrete columns of hall and high-bay, first courses of the walls, the towers and the dock piers, bricks, tiles and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,block,siteboard,mesh,bb,shade,pick,YEL}=H, L=[], raw=(F,a,b,h)=>C.wall(F,a,b,.02,h,'buff',{cols:C.RAW}); K.slabs(); K.apron();
  C.cframe({x0:WX0+.6,x1:WX1-.6,z0:WZ0+.6,z1:WZ1-.6},[E],{y0:.4,nx:4,nz:6,upto:.17,w:.6}); C.cframe({x0:HX0+.3,x1:HX1-.3,z0:HZ0+.3,z1:HZ1-.3},[HH],{y0:.4,nx:2,nz:5,upto:.13,w:.7}); K.towers('frame',[3.4,3.2,2.6]);
  { const e=(AR[1]-AR[0]-.7)/5; for(let i=0;i<=5;i++){ const a=AR[0]+i*e,h=[2.6,2.6,1.9,1.9,1.2,1.2][i]; block(WX1,WX1+AD-.05,a+.05,a+.65,.1,h-.1,m.slab); raw(K.FA,a,a+.7,h); C.wall(H.face('z',a+.7),WX1,WX1+AD,.02,h,'buff',{cols:C.RAW}); } } raw(K.OZ,OX0,OX1-2,1.6); block(OX0,OX1-2,OZ1-.5,OZ1-.02,.3,1.5,m.slab);
  [[GM-GW/2,GM-GAW/2],[GM+GAW/2,GM+GW/2]].forEach(([a,b])=>{ block(WX1,WX1+GD-.05,a+.05,b-.05,.1,3.1,m.black); raw(H.face('x',WX1+GD),a,b,3.2); C.wall(H.face('z',b),WX1,WX1+GD,.02,3.2,'buff',{cols:C.RAW}); });
  for(let i=0;i<10;i++) bb(L,-4,6,.52+(i>>2)*.16,.62+(i>>2)*.16,4+(i%4)*.3,4.12+(i%4)*.3,shade(C.REBAR,.25)); for(let k=0;k<3;k++) for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-6+i*1.5,-4.6+i*1.5,.5+k*.6,1.06+k*.6,-9+j*1.3,-7.8+j*1.3,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,3.6+i*.9,4.4+i*.9,.5+k*.4,.86+k*.4,-9,-7,shade(pick(i%2?C.TURQ:C.TEAL),.14)); for(let i=0;i<8;i++) bb(L,-16,-11,.5+(i>>1)*.24,.7+(i>>1)*.24,-10+(i%2)*.4,-9.8+(i%2)*.4,UP);
  mesh(L); siteboard(16.6,9.6,0);
},

// 2: concrete frame of the hall with its roof being cast, high-bay rack structure rising green and orange, dock arches and gate portal in raw brick, towers half way
build2(H){
  const K=kit(H), {C}=K, {m,block,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[]; K.slabs(); K.apron();
  C.cframe({x0:WX0+.6,x1:WX1-.6,z0:WZ0+.6,z1:WZ1-.6},[E-.5],{y0:.4,nx:4,nz:6,w:.7,slabs:0,props:0}); C.roofframe({...RF.hall,part:.34,prop:3.4});
  for(let x=HX0+.6;x<HX1-.4;x+=2.7) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4){ bb(L,x-.1,x+.1,.5,HH*.72,z-.1,z+.1,UP); bb(L,x-.1,x+.1,.5,HH*.72,z+1,z+1.2,UP); } for(let y=2.4;y<HH*.72;y+=1.9) for(let z=HZ0+.6;z<HZ1-.4;z+=4.4) [z,z+1.1].forEach(q=>bb(L,HX0+.5,HX1-.5,y,y+.14,q-.08,q+.08,ORG));
  C.cframe({x0:OX0+.4,x1:OX1-.6,z0:OZ0+.5,z1:OZ1-.6},[4.4,OH-.4],{y0:.3,nx:3,nz:1,slabs:0,props:0}); C.roofframe({...RF.off,part:.35,prop:3}); K.docks({raw:1,top:0,n:4,upper:0}); block(WX1-.6,WX1-.03,WZ0+.05,GM-GAW/2,.4,8.2,m.black); K.walls(8.4,{raw:1,back:0}); block(WX0+.05,OX0,WZ1-.5,WZ1-.03,.4,8.2,m.black); block(OX0,WX1-.1,WZ1-.5,WZ1-.03,OH-1,8.3,m.black);
  K.portal({part:'frame'}); K.towers('frame',[11.4,10.6,6.8]); scaffold(K.FZ,WX0+3,OX0-.4,E-1.4); scaffold(H.face('x',WX1+GD),GM+.9,GM+GW/2,GH*.8,.4);
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,15+i*.95,15.86+i*.95,.1+k*.5,.56+k*.5,-6,-4,shade(pick(C.RAW),.12)); mesh(L); siteboard(16.6,11.6,0);
},

// 3: hall closed with its roof half paved and the domes in ribs and bare brick, docks without doors, portal tiled half way, high-bay skinned two thirds up, office faced
build3(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[]; block(WX0,WX1-.02,WZ0,WZ1-.02,0,E-.3,m.black); DOCKS.forEach(c=>FX.bx(c-DW,c+DW,SILL,DTOP+.2,-.4,.02,m.inC)); K.walls(E,{glass:0}); K.docks({glass:0}); K.apron();
  C.roofframe({...RF.hall,part:.62,prop:.3}); DM.forEach((x,i)=>C.dome(x,ZC,E+.2,DMR,{h:2.7,drum:.9,part:'frame',share:[.75,.6,.3,0][i],wins:0,tile:0})); K.portal({tiled:.55});
  block(HX0+.02,HX1-.02,HZ0+.02,HZ1-.02,0,HH*.66,m.black); K.bayskin(HH*.66); C.cframe({x0:HX0+.3,x1:HX1-.3,z0:HZ0+.3,z1:HZ1-.3},[HH],{y0:HH*.64,nx:2,nz:5,w:.55}); for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,x-.1,x+.1,HH*.66,HH-.4,z-.1,z+.1,UP); for(let y=HH*.66+1;y<HH-1;y+=1.9) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4) bb(L,HX0+.6,HX1-.6,y,y+.14,z-.08,z+.08,ORG);
  K.office(OH,{glass:0}); C.roofframe({...RF.off,part:.6,prop:.3}); TWR.forEach(([x,z,r],i)=>C.roundtower(x,z,r,TWH[i],{kind:'buff',taper:.9,merlons:0,slits:0,k:.9})); scaffold(FZ,WX0+3,OX0-.4,E-1.2); for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,15+i*.95,15.86+i*.95,.1+k*.4,.46+k*.4,-6,-4,shade(pick(i%2?C.TURQ:C.TEAL),.12)); mesh(L); siteboard(16.6,11.6,0);
},

// hit hard: roof fallen in, two domes burst and two gone, brick walls ragged with part of the dock arches standing, half the portal, one tower split, high-bay burnt open with bent racks, cistern still standing
destroyed1(H){
  const K=kit(H), {C,FX,FZ,BX,BZ,OX,OZ,flip,FA}=K, {m,face,rubble,scorch,mesh,bb,bg,shade,pick,block}=H, L=[], BB=C.soot(C.BUFF), BC=C.soot(C.CONCS), HP={cols:C.HEAP}, w={glass:0,burnt:1}, e=(AR[1]-AR[0]-.7)/5;
  scorch(HX0,WX1+4,WZ0,OZ1); K.slabs(m.deck); C.cframe({x0:WX0+.6,x1:WX1-.6,z0:WZ0+.6,z1:WZ1-.6},[E],{y0:.3,nx:4,nz:6,upto:.62,w:.6,props:0});
  C.brokenwall(FX,WZ0,WZ1,s=>s<-7?14-Math.abs(s+11)*.3:s<1?8.6-Math.abs(s+3)*.3:10,{t:.6,holes:[...DOCKS.map(c=>[c-1.48,c+1.48,0,5.6]),[GM-GW/2,GM+GW/2,0,20]]}); FX.bx(AR[0],AR[0]+3*e,.1,6,-.5,-.1,m.dark); C.eggcrate(FX,AR[0],AR[0]+.7+e*3,.02,AH,{nx:3,ny:1,d:AD,t:.7,glass:0,sill:0,cols:BB,gone:.001}); C.eggcrate(FX,AR[0],AR[0]+.7+e,...UP2,{nx:1,ny:1,d:.6,t:.7,glass:0,sill:.12,cols:C.soot(C.TRAV),gone:.001}); C.brokenwall(FA,AR[0],AR[0]+3*e,s=>8-Math.abs(s+9)*.3,{y0:AH,t:.5}); C.teamline(FA,AR[0]+.3,AR[0]+3.4,AH+.4,{d:.2});
  for(let i=4;i<=5;i++) C.brokenwall(FA,AR[0]+i*e,AR[0]+i*e+.7,s=>i===4?3.6:2.2,{t:AD});
  { const W=[[-5.2,8.4]]; C.archwins(FZ,[[SDR,.05]],1.9,3.6,{...w,sill:0}); C.brokenwall(FZ,WX0,WX1,s=>s<OX0?11.4-Math.abs(s+6)*.5:8.4,{t:.6,holes:C.archholes([[SDR,.05]],1.9,3.6)}); } C.brokenwall(flip(face('x',WX0)),HZ1,WZ1,s=>11.5); C.brokenwall(flip(face('z',WZ0)),HX1,WX1,s=>12.6-Math.max(0,s)*.35);
  C.brokenroof({...RF.hall,y:9.6,over:-.8,keep:.42,drop:9}); C.dome(DM[1],ZC,9.8,DMR,{h:2.7,drum:.9,part:'broken',cols:'brick'}); C.dome(DM[3],ZC+.4,8.6,DMR,{h:2.7,drum:.9,part:'broken',cols:'brick'}); C.evapcoolers(-4.6,7.6,9.9,{n:2,k:1.45,burnt:1}); K.portal({part:'broken',open:0});
  TWR.forEach(([x,z,r],i)=>C.roundtower(x,z,r,[15,16.6,9][i],{kind:'buff',taper:.9,part:'broken',full:TWH[i],k:.9}));
  C.brokenwall(BZ,HX0,HX1,s=>18.4-Math.abs(s+15)*.9,{kind:'conc',t:.6,holes:C.archholes([[WIN[0],WIN[1]]],5.6,9)}); C.archwins(BZ,[[WIN[0],WIN[1]]],5.6,9,w); C.brokenwall(BX,HZ0,HZ1,s=>s<-4?21:15.6,{kind:'conc'}); C.brokenwall(flip(face('x',HX0)),HZ0,HZ1,s=>19-Math.max(0,s+4)*.5,{kind:'conc'}); C.brokenwall(flip(face('z',HZ0)),HX0,HX1,s=>21+Math.sin(s)*1.5,{kind:'conc'});
  for(let x=HX0+.9;x<HX1-.4;x+=2.7) for(let z=HZ0+.9;z<HZ1-.4;z+=4.4){ const h=16+Math.abs((x*3+z*7)|0)%4*2.4, lean=((x+z)|0)%2?.9:-.6; [0,1.1].forEach(o=>L.push([bg([x,0,z+o],[x+lean,h,z+o+.3],.13,.13,4),[70,96,84]])); for(let y=2.4;y<h-1;y+=1.9) if(((y*5+x)|0)%3) L.push([bg([x,y,z],[x+2.6,y-.3-((x|0)%2)*.8,z],.09,.09,4),[160,92,48]]); }
  C.roundtower(TX,TZ,TR,TH-1.4,{kind:'buff',taper:.97,part:'broken',k:.9}); rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4,190,{ember:.1,...HP}); rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,5,90,{ember:.1,...HP}); rubble(WX1,WX1+4.4,0,8,1.8,60,HP); C.sherds(WX1,WX1+5.4,2,14,44,{h:.7,k:1.3});
  { const x0=WX1+2.2,z=-3.6; bb(L,x0,x0+5.2,.7,1.05,z-1.1,z+1.1,[40,38,36]); for(let i=0;i<6;i++) bb(L,x0+i*.8,x0+i*.8+.74,1.05,3.4-(i>3?(i-3)*.5:0),z-1.3,z+1.3,shade(pick(BC),.2)); [[x0+1,-1.2],[x0+1,1.2],[x0+4,-1.2],[x0+4,1.2]].forEach(([x,o])=>L.push([bg([x,.55,z+o-.2],[x,.55,z+o+.2],.55,.55,10),[26,24,22]])); }
  C.archwins(OZ,[[2.8,.8],[5.6,.8]],1.7,2.9,w); C.brokenwall(OZ,OX0,OX1-1,s=>s<6?7.4:5,{kind:'trav',t:.6,holes:C.archholes([[2.8,.8],[5.6,.8]],1.7,2.9)}); C.brokenwall(OX,OZ0,OZ1-1,s=>6,{kind:'trav',t:.6}); C.brokenroof({...RF.off,y:5.4,over:-.4,keep:.45,drop:5}); rubble(OX0+.3,OX1-.5,OZ0+.2,OZ1-.3,2,50,HP); mesh(L);
},

// low heap of brick: two dock arches, the stumps of the round towers, one pier of the gate and a stand of bent green rack uprights
destroyed2(H){
  const K=kit(H), {C,FX,flip}=K, {m,face,rubble,scorch,mesh,bb,bg}=H, L=[], BB=C.soot(C.BUFF), HP={cols:C.HEAP}, e=(AR[1]-AR[0]-.7)/5;
  scorch(HX0,WX1+4,WZ0,OZ1); scorch(HX0,WX1,WZ0,WZ1); K.slabs(m.deck);
  C.brokenwall(FX,WZ0,WZ1,s=>1.5+1.3*Math.sin(s*.6),{t:.6,holes:DOCKS.map(c=>[c-1.48,c+1.48,0,5.6])}); FX.bx(AR[0]+e+.1,AR[0]+3*e,.1,5.4,-.5,-.1,m.dark); C.eggcrate(FX,AR[0]+e,AR[0]+.7+e*3,.02,AH-.4,{nx:2,ny:1,d:AD,t:.7,glass:0,sill:0,cols:BB,gone:.001}); C.brokenwall(flip(face('z',WZ0)),HX1,WX1,s=>1.8+1.3*Math.sin(s*.5)); C.brokenwall(flip(face('x',HX0)),HZ0,HZ1,s=>2.8+1.6*Math.sin(s*.4),{kind:'conc'}); C.brokenwall(flip(face('z',HZ0)),HX0,HX1,s=>2.8,{kind:'conc'}); C.brokenwall(face('z',WZ1),WX0,OX0,s=>1.6+1.4*Math.sin(s*.7),{t:.6});
  TWR.forEach(([x,z,r],i)=>C.roundtower(x,z,r,[5.6,6.4,4.4][i],{kind:'buff',taper:.9,part:'broken',full:TWH[i],k:.9}));
  { const F=face('x',WX1+GD),a=GM-GW/2; H.block(WX1,WX1+GD-.1,a+.1,GM-GAW/2-.1,0,5.6,m.dark); C.brokenwall(F,a,GM-GAW/2,s=>6.8-(s-a)*.6,{kind:'tile',pat:'chain',t:.6}); C.brokenwall(face('z',GM-GAW/2),WX1,WX1+GD,s=>5.6,{t:.6}); }
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.6,260,HP); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,140,{cols:C.soot(C.CONCS)}); rubble(OX0,OX1-.5,OZ0,OZ1-.3,1.4,60,HP); C.sherds(4,WX1+5,2,16,50,{h:1.4,k:1.3});
  C.lay(()=>C.dome(0,0,0,DMR,{h:2.7,drum:.4,part:'broken',cols:'brick'}),[-.6,1.7,1.4],[.4,.2,-.3]); C.lay(()=>C.dome(0,0,0,DMR,{h:2.7,drum:.4,part:'broken',cols:'brick'}),[6,1.5,-3.6],[-.3,.6,.35]);
  [[-16.2,-11],[-13.5,-11],[-16.2,-6.6],[-10.8,-6.6]].forEach(([x,z],i)=>{ L.push([bg([x,0,z],[x+1.6,5.0-i*.5,z+.8],.14,.14,4),[74,100,88]]); L.push([bg([x,0,z+1.1],[x+1.2,4.6-i*.5,z+1.6],.14,.14,4),[74,100,88]]); bb(L,x,x+2.2,2.2-i*.3,2.34-i*.3,z-.08,z+.08,[130,76,42]); }); C.roundtower(TX,TZ,TR,3.8,{kind:'buff',taper:.97,part:'broken',k:.9}); mesh(L);
}});
}
