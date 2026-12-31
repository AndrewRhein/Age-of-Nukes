// German headquarters (de-hq), 5 × 5 tiles: the same plan as `hq`. Kept: tall command tower with the glazed operations floor and an antenna mast,
// long staff wing with a raised pavilion, entrance hall in front of it, dishes and radome on the signals wing, vehicle wing with two bays,
// forecourt with the flag, path, booth and boom.
// German: a Schloss kept in service. Cream render with red sandstone corners and window frames, steep red beaver-tail roofs with two rows of small
// dormers, a curved Renaissance gable with a clock and the board KOMMANDO, a big round castle tower whose timbered gallery is the operations floor,
// under a tall tiled cone that carries the steel mast, a slim round stair turret at the corner, a timbered half-hipped gable over the vehicle bays.
{
// ---------- every number (metres) ----------
const MX0=-23.2, MX1=-6, MZ0=-22.4, MZ1=22.4, ME=12.7, MR=8.2;   // main staff wing: walls, eave, rise of the roof
const MF=[0,4.2,8.4];                                            // its floor levels
const RX0=-6, RX1=8.5, RZ0=-22.4, RZ1=-10, RE=8.7;               // signals wing joining the tower
const GX0=-6, GX1=12.9, GZ0=11.2, GZ1=22.4, GE=6.1, GR=6.8;      // vehicle wing
const BX0=6.5, BX1=20, BZ0=-23, BZ1=-9, BH=6.2;                  // tower plinth
const TX=13, TZ=-16, TR=4.75, TS=30.4;                           // round tower: middle, radius, top of the shaft
const OR=6.6, OY0=32.8, OY1=39.4, KR=7.5, KH=13.4;               // gallery: radius, floor, eave; cone: radius, height
const MAST=62.2;
const VX1=-5.1, VZ=7, VE=15.4, VG=26.2;                            // pavilion: front, half width, foot and top of its curved gable
const EX=1.9, EZ=5.6, EH=7.3;                                    // entrance hall: front, half width, terrace
const SX=-21.5, SZ=20.7, SR=2.35, SE=16.6;                       // stair turret at the corner
const FLX=12, FLZ=1.5;                                           // flag mast in the forecourt
const roofs=()=>{ const g={mat:'biber'}; return {
  main:{...g,kind:'hip',x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:ME,h:MR,over:.7,ax:'z',ins:7.2},
  pav:{...g,kind:'gable',x0:-15,x1:VX1-.85,z0:-VZ+.4,z1:VZ-.4,y:VE,h:7.0,over:.6,overl:0,verge:0,ax:'x',gable:0},
  sig:{...g,kind:'skirt',x0:RX0,x1:RX1,z0:RZ0,z1:RZ1,y:RE,h:3.9,run:1.7,over:.6},
  veh:{...g,kind:'walm',x0:GX0-1,x1:GX1,z0:GZ0,z1:GZ1,y:GE,h:GR,over:.65,ax:'x',hip:.24,ends:[1],gstep:1.7,gst:2.6} }; };
const DK=[48,52,56], LT=[255,226,160], WT=[206,212,214];

registerBuilding({ id:'de-hq', name:'German Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=DE(H), RF=roofs(), {flip}=C, S2=C.SAND;
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,glaze,hazard,mesh,GEO,block,lattice,dome,dishAt,bigdoor,stairs,flag,BLU,c8,drum,tufts}=H;
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // one rendered front: rusticated foot, red sandstone frames and floor bands, a window per bay
  const front=(F,s0,s1,top,{lv=MF,skip=[],n,far=0}={})=>{ const S=C.spread(s0+.4,s1-.4,n||Math.round((s1-s0)/3.7)), free=(s,y)=>!skip.some(([a,b,c,d])=>s+1>a&&s-1<b&&y+1.3>c&&y-1.3<d), hs=[...skip];
    lv.forEach((y,k)=>{ const h=k===1?2.4:2.05, P=S.map(s=>[s,y+(k?2.15:2.5)]).filter(([s,Y])=>free(s,Y)); C.fenster(F,P,1.45,h,{rahmen:'sand',style:far?'plain':k===1?'stone':'seg',k:1,warm:.16}); hs.push(...C.holes(P,1.45,h)); if(k) C.stringcourse(F,s0,s1,y,{h:.3,d:.3,q:S2[1]}); });
    C.wall(F,s0,s1,.02,1.25,'bosse',{h:.62,holes:skip}); C.wall(F,s0,s1,1.25,top-.05,'putz',{holes:hs}); if(!far) C.stringcourse(F,s0,s1,top-.75,{h:.34,d:.36,q:S2[2]}); };

  // ---------- main staff wing: three rendered floors under a steep tiled hip with two rows of dormers ----------
  { block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1);
    front(FX,MZ0,-VZ,ME,{n:4}); front(FX,VZ,MZ1,ME,{n:4}); front(FZ,MX0+3,MX1,ME,{n:4,skip:[[-15.6,-12.4,0,4]]}); front(flip(face('x',MX0)),MZ0,MZ1,ME,{n:12,far:1}); front(flip(face('z',MZ0)),MX0,MX1,ME,{n:5,far:1});
    [[MX1,MZ1,1,1],[MX1,MZ0,1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,1.3,ME-.9,i,j,{h:.8,l:1.35,q:S2[2]}));
    C.seamroof(RF.main); C.gauben(RF.main,'x+',[-19.6,-16.1,-12.6,-9.2],{t:.12,w:1.9,h:1.35}); C.gauben(RF.main,'x+',[9.2,12.6,16.1,19.6],{t:.12,w:1.9,h:1.35}); C.gauben(RF.main,'x+',[-14.4,-11,11,14.4],{t:.55,w:1.7,h:.95,kind:'fleder'}); C.gauben(RF.main,'z+',[-17.4,-14.2,-11],{t:.12,w:1.9,h:1.35}); C.gauben(RF.main,'z+',[-14.6],{t:.55,w:1.7,h:.95,kind:'fleder'}); C.gauben(RF.main,'x-',C.spread(-19,19,8),{t:.12,w:1.9,h:1.35});
    [[-15.8,-12.8],[-15.8,12.8]].forEach(([x,z])=>C.schornstein(x,z,ME+4,ME+MR+2.6,{w:1.5,d:2.4}));
    C.downpipe(FX,[MZ0+1.7,9.0],.1,ME-.9,{q:[150,128,108]}); [-17.6,-10.4].forEach(z=>lampAt(FX,z,3.75)); C.torbogen(FZ,-14,2.2,3.7,{}); }
  // stair turret at the corner: slim, round, its windows climbing, pointed cap
  { C.rundturm(SX,SZ,SR,0,SE,{cols:C.PUTZ,len:1.3,h:.95,slits:[[1.15,4],[1.5,8],[.85,11.8],[1.9,12.6],[2.5,6]]}); const R=[]; [[.5,.9,.34],[4.2,.3,.16],[8.4,.3,.16],[13.9,.3,.16]].forEach(([y,h,d])=>C.ringbox(R,SX,SZ,y,SR-.04,{h,d,n:16,q:y<1?C.BOSSE[0]:S2[1]})); mesh(R); C.kragsteine(SX,SZ,SE-1,SE,SR,SR+.42,{n:14,q:S2[2]}); C.kegel(SX,SZ,SE+.3,SR+.85,8.2,{n:16,fine:.9,ball:.85}); }

  // ---------- pavilion: curved gable with a clock over the board, its own cross roof ----------
  { block(MX0+2,VX1-.02,-VZ+.05,VZ-.05,0,VE,m.slab); const FX=face('x',VX1), P=[-4.6,0,4.6].map(s=>[s,10.6]);
    C.fenster(FX,P,1.7,2.7,{rahmen:'sand',style:'stone',k:1.1,warm:.3}); C.fenster(FX,[[-6.0,3],[6.0,3]],.8,2,{rahmen:'sand'}); C.wall(FX,-VZ,VZ,.02,1.25,'bosse',{h:.62}); C.wall(FX,-VZ,VZ,1.25,VE,'putz',{holes:C.holes(P,1.7,2.7)}); [face('z',VZ),flip(face('z',-VZ))].forEach(F=>{ C.wall(F,MX1-8,VX1,ME-1,VE-.05,'putz',{}); C.wall(F,MX1,VX1,0,ME,'putz',{}); });
    C.quoins(VX1,VZ,1.3,VE-.4,1,1,{h:.8,l:1.35,q:S2[2]}); C.quoins(VX1,-VZ,1.3,VE-.4,1,-1,{h:.8,l:1.35,q:S2[2]}); C.stringcourse(FX,-VZ-.2,VZ+.2,VE,{h:.5,d:.55,q:S2[1]}); C.seamroof(RF.pav); C.giebel(FX,-VZ,VZ,VE,VG,{kind:'schweif',cols:C.KALK,cap:C.QUADER[2],t:.9,len:1.3}); C.uhr(FX,0,19.7,2.0); C.fenster(FX,[[-4.1,17.1],[4.1,17.1]],1.1,1.6,{rahmen:'sand',style:'stone'});
    C.hsign(FX,0,13.6,'KOMMANDO',{size:1.32,art:'dunkel',pad:.5}); H.trim(FX,-VZ,VZ,8.45,.46); }

  // ---------- entrance hall: red sandstone, three arches, terrace with a balustrade ----------
  { block(VX1,EX-.02,-EZ+.02,EZ-.02,0,EH,m.slab); const FX=face('x',EX), hs=[C.torbogen(FX,0,3.1,5.3,{y0:.4}),C.torbogen(FX,-3.75,2.1,4.7,{y0:.4,q:C.STAHL}),C.torbogen(FX,3.75,2.1,4.7,{y0:.4,q:C.STAHL})]; C.wall(FX,-EZ,EZ,.02,EH,'quader',{holes:hs}); [face('z',EZ),flip(face('z',-EZ))].forEach(F=>{ const P=[[-1.6,1.1]]; C.archwins(F,P,2.2,4.2,{cols:C.QUADER,ring:S2,warm:.4}); C.wall(F,VX1,EX,.02,EH,'quader',{holes:C.archholes(P,2.2,4.2)}); C.stringcourse(F,VX1,EX+.3,EH,{h:.45,d:.4,q:S2[1]}); C.balustrade(F,VX1+.6,EX,EH+.2,{h:1.05,q:S2[2],step:3}); });
    C.stringcourse(FX,-EZ-.3,EZ+.3,EH,{h:.45,d:.4,q:S2[1]}); C.balustrade(FX,-EZ,EZ,EH+.2,{h:1.05,q:S2[2],step:3}); H.trim(FX,-EZ,EZ,EH-.62,.4); block(VX1,EX,-EZ,EZ,EH-.1,EH+.2,m.deck); C.portefen(face('x',VX1),0,1.8,2.2,{y0:EH+.2,q:C.TANNE,fr:S2[1]}); stairs(face('x',EX+.1),-4.6,4.6,0,3,.14,.5,C.QUADER[2]); [-1.95,1.95].forEach(s=>{ FX.bb(Q,s-.16,s+.16,3.4,4.1,.5,.8,LT); FX.bb(L,s-.2,s+.2,4.1,4.25,.3,.85,DK); }); }

  // ---------- signals wing: two floors, tiled skirt round the deck with the big dish and radome ----------
  { block(RX0,RX1,RZ0,RZ1,0,RE,m.slab); front(face('z',RZ1),RX0,RX1,RE,{lv:[0,4.2],n:4}); front(flip(face('z',RZ0)),RX0,RX1,RE,{lv:[0,4.2],n:4,far:1});
    const y=C.seamroof(RF.sig).top; C.gauben(RF.sig,'z+',[-3,.4,3.8],{t:.16,w:1.8,h:1.2}); dishAt(1.0,y+.1,-16.6,3.4,-1.9,-.75); { const S=[]; bb(S,-.6,2.6,y,y+1.3,-18.2,-15.0,[150,152,150]); mesh(S); }
    dome(-2.4,y+1.2,-18.0,1.7,{q:[[226,228,226],[214,218,218],[234,236,234]],n:14,rows:4}); add(cy(1.7,1.8,1.2,14),m.steel,-2.4,y+.6,-18.0); [-1,5].forEach(x=>lampAt(face('z',RZ1),x,3.8)); }

  // ---------- the tower: battlemented stone plinth, round shaft, timbered and glazed gallery, tiled cone, steel mast ----------
  { block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); const BXf=face('x',BX1), BZf=face('z',BZ1), P=[-20.2,-16,-11.8].map(s=>[s,.7]), PZ=[9.2,13.25,17.3].map(s=>[s,.7]);
    [[BXf,BZ0,BZ1,P],[BZf,BX0,BX1,PZ]].forEach(([F,a,b,W])=>{ C.archwins(F,W,2.3,3.7,{warm:.35,nx:2,cols:C.QUADER,ring:S2}); C.wall(F,a,b,.02,BH,'quader',{holes:C.archholes(W,2.3,3.7)}); C.bogenfries(F,a,b,BH+.1,{h:.95,w:1.25,d:.42,q:S2[2]}); C.zinnen(F,a,b,BH+.1,{w:1.15,h:1.15,cols:C.QUADER,cap:S2[1]}); }); [flip(face('z',BZ0)),flip(face('x',BX0))].forEach((F,i)=>{ C.wall(F,i?BZ0:BX0,i?BZ1:BX1,.02,BH,'quader',{}); C.zinnen(F,i?BZ0:BX0,i?BZ1:BX1,BH+.1,{w:1.15,h:1.15,cap:S2[1]}); }); C.quoins(BX1,BZ1,.1,BH-1,1,1,{h:.8,l:1.3,q:S2[2]});
    block(BX0,BX1,BZ0,BZ1,BH-.1,BH+.05,m.deck); lampAt(BXf,-13.9,4.9); lampAt(BXf,-18.1,4.9);
    C.rundturm(TX,TZ,TR,BH,TS,{cols:C.QUADER,h:.85,len:1.65,foot:3.2,slits:[[.05,11,.95,2.4],[.45,15.6,.95,2.4],[.9,20.2,.95,2.4],[1.3,24.8,.95,2.4],[.1,24.8,.95,2.4],[1.45,11,.95,2.4],[-.35,20.2,.95,2.4],[1.75,17.4,.95,2.4],[2.6,14,.95,2.4],[3.6,20,.95,2.4],[4.6,14,.95,2.4]]});
    { const R=[]; [[13.2,.42],[22.6,.42],[28.4,.5]].forEach(([y,h])=>C.ringbox(R,TX,TZ,y,TR-.04,{h,d:.32,n:22,q:S2[1]})); mesh(R); const B=[]; C.ringbox(B,TX,TZ,29.05,TR,{h:.55,d:.3,n:22,q:[1,1,1],gap:.12}); mesh(B.map(e=>e[0]),m.team); }
    C.kragsteine(TX,TZ,TS-.6,OY0,TR,OR,{n:22,q:S2[2]}); { const n=14,F=i=>C.facet(TX,TZ,OR,i*2*PI/n),w=OR*Math.tan(PI/n); add(cy(OR-.02,OR-.02,OY1-OY0,n).rotateY(PI/2-PI/n),m.black,TX,(OY0+OY1)/2,TZ); for(let i=0;i<n;i++){ const f=F(i); C.fachwerk(f,-w,w,OY0+.1,OY0+2.9,{step:1.5,w:.3,pat:['x'],d:.34}); glaze(f,-w+.12,w-.12,OY0+3.1,OY1-.55,3,2,{warm:.22,fr:0}); [[-w-.03,-w+.17],[w-.17,w+.03],[-.09,.09]].forEach(([a,b],k)=>f.bb(L,a,b,OY0+2.9,OY1,0,k===2?.24:.34,shade(C.EICHE,.15))); f.bb(L,-w-.06,w+.06,OY0+2.85,OY0+3.12,0,.42,shade(C.HOLZ[1],.12)); f.bb(L,-w-.06,w+.06,OY1-.55,OY1-.25,0,.4,shade(C.HOLZ[1],.12)); f.bb(L,-w-.08,w+.08,OY0-.25,OY0+.12,0,.5,shade(S2[1],.08)); } }
    C.kegel(TX,TZ,OY1+.25,KR,KH,{n:26,ball:0,fine:1.05,flare:.12});
    // four dormers in the cone
    [0,1,2,3].forEach(i=>{ const f=C.facet(TX,TZ,5.65,i*PI/2),y=OY1+2.6,w=.95; f.bx(-w,w,y-1.2,y+1.6,-2.4,0,m.black); f.bb(L,-w-.1,w+.1,y-.25,y,0,.3,shade(C.HOLZ[1],.1)); [-1,1].forEach(e=>{ f.bb(L,Math.min(e*w,e*(w-.24)),Math.max(e*w,e*(w-.24)),y,y+1.6,0,.22,shade(C.EICHE,.1)); for(let k=0;k<4;k++) for(let j=0;j<3;j++) f.bar(L,[e*(1.4-j*.47),y+1.4+j*.62],[e*(.93-j*.47),y+2.02+j*.62],.16,.36-k*.0,shade(pick(C.BIBER),.2)); }); f.bb(Q,-w+.24,-.06,y+.1,y+1.5,.02,.1,shade(H.WARM[0],.1)); f.bb(L,.06,w-.24,y+.1,y+1.5,.02,.1,shade(H.GLASS[0],.1)); f.bb(L,-w,w,y+1.5,y+1.75,0,.24,C.EICHE); f.bb(L,-.6,.6,y+1.75,y+2.35,0,.12,C.CREMEF[0]); const g=GEO(1.75,.16,2.9); [-1,1].forEach(e=>{ const t=[]; const b=GEO(1.85,.16,2.9); b.rotateZ(-e*.92); b.translate(e*.62,y+2.33,5.65-1.15); b.applyMatrix4(new THREE.Matrix4().makeRotationY(PI/2-i*PI/2)); b.translate(TX,0,TZ); L.push([b,shade(pick(C.BIBER),.15)]); }); });
    // steel mast through the tip: slim lattice, cross-arms, team band, warning light
    { const A=[]; C.lathe(TX,TZ,OY1+KH-1.9,[[1.15,0],[.95,.5],[.8,1.3]],{n:12,cols:C.PATINA,th:.6}); lattice(A,[TX,OY1+KH-1.6,TZ],[TX,MAST-3,TZ],[1,0,0],[0,0,1],.42,[206,212,216],.09); A.push([bg([TX,MAST-3.1,TZ],[TX,MAST,TZ],.12,.06,6),[214,220,222]]); [55.4,58].forEach((h,k)=>{ A.push([bg([TX-2.2+k*.7,h,TZ],[TX+2.2-k*.7,h,TZ],.08,.08,4),[190,196,200]],[bg([TX,h,TZ-2.2+k*.7],[TX,h,TZ+2.2-k*.7],.08,.08,4),[190,196,200]]); const r=2.2-k*.7; [[-r,0],[r,0],[0,-r],[0,r]].forEach(([a,b])=>A.push([bg([TX+a,h-1.3,TZ+b],[TX+a,h+.5,TZ+b],.06,.06,5),[190,196,200]])); }); mesh(A); bx(TX-.56,TX+.56,56.4,57.1,TZ-.56,TZ+.56,m.team); add(new THREE.SphereGeometry(.3,8,6),m.flame,TX,MAST+.15,TZ); } }

  // ---------- vehicle wing: two bays under a timbered half-hipped gable ----------
  { block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1);
    bigdoor(FX,12.5,16.1,4.2,C.MOOS); { const a=17.4,b=21.0,h=4.2; FX.bx(a,b,.05,h,-.6,.05,m.black); FX.bx(a,b,h-.9,h,0,.3,m.dark); hazard(FX,a-.6,a,0,h+.1,0,.6,1); hazard(FX,b,b+.6,0,h+.1,0,.6,1); FX.bx(a-.9,b+.9,h,h+.55,0,.8,m.steel); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); }
    H.truck(GX1+1.6,19.2,0,[92,100,72],'tarp'); C.wall(FX,GZ0,GZ1,.02,GE,'quader',{holes:[[11.8,21.7,0,4.9]]}); C.vorkragung(FX,GZ0,GZ1,GE-.1,.12,{step:.8});
    [FZ,flip(face('z',GZ0))].forEach((F,i)=>{ const P=C.spread(GX0+.6,GX1-.6,5).map(s=>[s,2.85]); C.fenster(F,P,1.5,1.9,{rahmen:'sand',style:i?'plain':'seg',k:1,warm:.2}); C.wall(F,GX0,GX1,.02,1.25,'bosse',{h:.62}); C.wall(F,GX0,GX1,1.25,GE-.05,'putz',{holes:C.holes(P,1.5,1.9)}); }); C.quoins(GX1,GZ1,.1,GE-.5,1,1,{h:.75,l:1.2,q:S2[2]}); C.quoins(GX1,GZ0,.1,GE-.5,1,-1,{h:.75,l:1.2,q:S2[2]});
    const c=(GZ0+GZ1)/2,g=[[c-1.7,GE+1.65],[c+1.7,GE+1.65]]; C.seamroof({...RF.veh,gholes:C.holes(g,1.3,1.5)}); C.fenster(FX,g,1.3,1.5,{rahmen:'holz',shut:C.TANNE,warm:.3}); C.gauben(RF.veh,'z+',[-2.8,.8,4.4,8.0],{t:.14,w:1.9,h:1.2}); C.gauben(RF.veh,'z+',[2.6,6.2],{t:.56,w:1.5,h:.8,kind:'fleder'}); C.gauben(RF.veh,'z-',[2.2,6.6],{t:.14,w:1.9,h:1.2}); lampAt(FZ,1.3,4.7); lampAt(FZ,8.6,4.7);
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,11.9+j*2.5+.03,11.9+(j+1)*2.5-.03,shade([150,150,146],.2)); mesh(S); } }

  // ---------- forecourt: path, flag mast, gate booth and boom, low stone wall ----------
  { const S=[]; for(let i=0;i<12;i++) for(let j=0;j<2;j++) bb(S,EX+1.7+i*1.6+.03,EX+1.7+(i+1)*1.6-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade(C.QUADER[j],.2));
    [[-8.2,-3.2],[3.4,9.2]].forEach(([a,b])=>{ bb(S,EX+3,22.2,0,.3,a,a+.25,C.QUADER[1]); bb(S,EX+3,22.2,0,.3,b-.25,b,C.QUADER[1]); });
    for(let x=EX+4;x<19;x+=3) [-2.6,2.6].forEach(z=>{ c8(S,x,0,z,.16,.9,DK); c8(S,x,.85,z,.2,.1,WT); });
    bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,S2[2]); bb(S,FLX-1.4,FLX+1.4,0,.2,FLZ+2.1,FLZ+4.9,S2[0]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    { const x=21.0,z=-5.4,w=1.3,h=3; block(x-w,x+w,z-w,z+w,0,h,m.slab); [[face('x',x+w),z],[face('z',z+w),x],[flip(face('x',x-w)),z],[flip(face('z',z-w)),x]].forEach(([F,c],i)=>{ const P=i<2?[[c,1.85]]:[]; C.fachwerk(F,c-w,c+w,.3,h,{step:1.2,w:.2,holes:C.holes(P,1.2,1.4)}); C.fenster(F,P,1.2,1.4,{rahmen:'holz',warm:.5,ny:2}); C.wall(F,c-w,c+w,0,.3,'bosse',{h:.3}); }); C.seamroof({kind:'tent',mat:'biber',x,z,r:w*1.41+.35,y:h,h:2.6,n:4,fine:.75,s:.6,finial:0}); C.knauf(x,h+2.5,z,.55); C.boom(x-.2,z+w+.5,5.4,{ax:'z'}); }
    [[face('x',22.4),3.3,9.0]].forEach(([F,a,b])=>{ bx(21.75,22.4,0,1.2,a,b,m.slab); C.wall(F,a,b,0,1.2,'quader',{h:.6,len:1.3}); C.wall(flip(face('x',21.75)),a,b,0,1.2,'quader',{h:.6,len:1.3}); F.bb(L,a-.1,b+.1,1.2,1.42,-.8,.22,S2[1]); [a+.1,b-.1].forEach(s=>{ F.bb(L,s-.45,s+.45,0,2.1,-.78,.2,S2[2]); F.bb(L,s-.58,s+.58,2.1,2.35,-.9,.32,S2[1]); }); }); }

  { const P=[]; drum(P,22.2,-8.4,C.MOOS); drum(P,21.0,-8.0,[60,64,68]); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[23,23],[22.6,-22.8],[-6.6,-23.0],[6.5,10.4]]);
} });
}
