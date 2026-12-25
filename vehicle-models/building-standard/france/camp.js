// French barracks (fr-camp), 4 × 4 tiles: the same plan as `camp`. Kept: the long five-storey dormitory with its rows of room windows and
// stair core, the four-storey second wing, the entrance in the corner, the mess hall with its roof rising to the sun, the two-door vehicle bay
// with a truck, the steel watch tower, the courtyard flag and the obstacle course.
// French: a garrison caserne of the 1870s. Cream render with pink-brick window arches, corner strips on a grey stone foot, brown flat
// tile roofs with stone dormers and rows of chimney pots, a projecting centre bay with a pediment and the sign CASERNE, an arched door under a clock,
// a zinc roof on the mess hall and a stone sentry box with a pointed cap.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.3, P0=1.0;                                                         // storey height, ground floor level
const AX0=-17.5, AX1=-7, AZ0=-16.5, AZ1=13.5, AE=P0+5*FL;                   // dorm A: 5 floors, long face to +X
const BX0=-7, BX1=7, BZ0=-16.5, BZ1=-7, BE=P0+4*FL;                         // dorm B: 4 floors, face to +Z
const LX0=-7, LX1=-1.5, LZ0=-7, LZ1=-1.5, LE=7.6;                           // entrance lobby, two storeys of glass
const MX0=-2, MX1=10.5, MZ0=3.5, MZ1=15, MH0=6.4, MH1=9.6;                    // mess hall, roof rising to +X
const VX0=8, VX1=16.5, VZ0=-7.5, VZ1=2, VE=7.6, VR=9.2;                  // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TC=21.5, TCH=3.4, TB=2.5, TT=1.75;                 // watch tower: centre, cab floor, cab height, leg spread at foot and top
const CORE=4.5, C0=CORE-1.7, C1=CORE+1.7, CY=AE+2.3;                          // stair core on dorm A's lit face: z range, top of its wall
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                              // vehicle doors on the bay's +X face
const WW=1.35, WT=2.05, wy=f=>P0+f*FL+1.68;                                                    // window centre of floor f
const DAZ=[-5.3,-2.5,.3,8.0,11.4], DBX=[-5.2,-.2,2.6,5.4], DBZ=[-14.6,-11.75,-8.9];   // window columns: dorm A lit face, dorm B courtyard and lit faces
const MK=(MH1-MH0)/(MX1-MX0), mtop=x=>MH0+(x-MX0)*MK;                    // slope of the mess hall roof
const GZ=13.5;                                                              // gate booth on the lit edge of the lot
const PX=AX1+1.15, PZ0=-6.9, PZ1=2.35, PC=(PZ0+PZ1)/2;                      // projecting centre bay of dorm A with the pediment
const RN=[[228,214,182],[220,205,172],[234,221,191],[213,198,165]];          // cream render
const BRN=[[112,82,66],[100,73,59],[124,93,74],[91,66,54],[117,88,72]];         // weathered brown tiles
const BK=[200,132,104], BKS=[[196,122,94],[184,111,85],[206,133,105],[175,104,80]];   // pink brick dressings
// every roof, shared by all states
const roofs=C=>{ const g={mat:'brown',cols:BRN,fine:1.15}; return {
  A:{x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AE,h:4.2,over:.75,kind:'hip',ax:'z',...g},
  B:{x0:BX0-5,x1:BX1,z0:BZ0,z1:BZ1,y:BE,h:3.5,over:.7,kind:'hip',ax:'x',...g},
  core:{x0:AX1-4,x1:AX1+1.1,z0:C0,z1:C1,y:CY,h:1.3,over:.35,kind:'gable',ax:'x',gable:'render',gcols:RN,band:0,s:.6,...g},
  pav:{x0:AX1-5,x1:PX,z0:PZ0,z1:PZ1,y:AE+2.7,h:2.5,over:.4,kind:'gable',ax:'x',gable:'render',gcols:RN,band:0,s:.8,...g},
  lob:{x0:LX0-1,x1:LX1,z0:LZ0,z1:LZ1,y:LE,h:1.9,over:.5,kind:'gable',ax:'x',gable:'render',gcols:RN,s:.8,...g},
  mess:{kind:'lean',A:[MX0-.7,MH0-.7*MK+.12,MZ1+.6],B:[MX0-.7,MH0-.7*MK+.12,MZ0-.6],C:[MX1+1.2,MH1+1.2*MK+.12,MZ0-.6],D:[MX1+1.2,MH1+1.2*MK+.12,MZ1+.6],band:0,mat:'zinc'},
  bay:{x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE,h:2.0,run:1.5,over:.6,kind:'skirt',...g} }; };
const DK=[52,60,66], LT=[255,226,160], Gv=[176,182,186];

registerBuilding({ id:'fr-camp', name:'French Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=FR(H), RF=roofs(C), {flip}=C;
  const {STEEL,THREE,add,extrude,root,m,PI,cy,at,bg,bb,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,stack,flag,truck,YEL,RED,c8,drum,tufts}=H;
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  // one plain front: grey stone foot, cream render, a stone band at every floor, tall windows under brick arches from a list of [s, floor]
  const front=(F,s0,s1,top,P,{w=WW,h=WT,holes=[],n,warm=.13}={})=>{ const W=P.map(([s,f])=>[s,wy(f)]), hs=[...holes,...C.holes(W,w,h)]; C.fenetres(F,W,w,h,{style:'seg',q:BK,warm,k:.8}); C.rustic(F,s0+.02,s1-.02,.02,P0,{cols:C.GRANIT,holes,h:.5,len:1.6,d1:.22}); C.wall(F,s0+.02,s1-.02,P0+.05,top-.05,RN,{holes:hs});
    for(let f=1;f<n;f++) C.stringcourse(F,s0,s1,P0+f*FL,{h:.24,d:.2,q:C.ST}); C.cornice(F,s0,s1,top-.1,{h:.7,d:.45,brackets:0}); };
  const all=(S,F)=>S.flatMap(s=>F.map(f=>[s,f])), five=[0,1,2,3,4], four=[0,1,2,3];

  // ---------- dorm A: long plain slab, five rows of room windows facing the sun ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1); block(AX0,AX1,AZ0,AZ1,0,AE,m.slab);
    front(FX,AZ0,AZ1,AE,all([8.0,11.4],five),{n:5,holes:[[C0,C1,0,AE+1],[PZ0,PZ1,0,AE+1]]}); front(FZ,AX0,AX1,AE,all([-9.4],five),{n:5});
    // projecting centre bay: stone chains, the name over the eave, a tiled gable with a round window
    { const G=face('x',PX), R=flip(face('z',PZ0)), Lz=face('z',PZ1), top=AE+2.7; block(AX1-5,PX,PZ0,PZ1,0,top,m.slab); front(G,PZ0,PZ1,AE+.35,[...all([.3],five),...all([-5.0,-2.35],[3,4])],{n:5,holes:[[LZ0,LZ1,0,LE]]}); C.wall(G,PZ0+.02,PZ1-.02,AE+.4,top-.05,'ashlar',{len:1.6,h:.7}); [[Lz,1],[R,0]].forEach(([F])=>{ C.wall(F,AX1,PX,.05,AE,RN,{}); C.wall(F,AX1-5,PX,AE,top,'ashlar',{len:1.6,h:.7}); });
      C.chaine(G,[PZ0+.5,PZ1-.5],P0+.1,AE-.5,{w:1.0,h:.62,q:C.ST}); C.seamroof(RF.pav); C.hsign(G,PC,AE+1.55,'CASERNE',{size:1.15,pad:.5}); C.ovale(face('x',PX+.1),[[PC,top+1.0]],1.0,1.0,{}); }

    front(flip(face('x',AX0)),AZ0,AZ1,AE,all(C.spread(AZ0+1,AZ1-1,9),five),{n:5}); front(flip(face('z',AZ0)),AX0,AX1,AE,all([-15,-12.2,-9.4],five),{n:5});
    [[FX,[AZ1-.45,AZ0+.45]],[FZ,[AX0+.45,AX1-.45]]].forEach(([F,S])=>C.chaine(F,S,P0+.1,AE-.8,{w:1.0,h:.55,d:.3,q:BK}));
    C.seamroof(RF.A); C.lucarne(RF.A,'x+',9.7,{t:.14,w:1.6,h:1.7}); C.lucarne(RF.A,'z+',-12.25,{t:.14,w:1.6,h:1.7}); [[-13.4,-9.0],[-13.4,7.0]].forEach(([x,z])=>C.cheminee(x,z,AE+1.6,AE+5.6,{w:1.0,d:2.6,cols:BKS}));
    // roof edge is free: the name stands on the centre bay
    // stair core: white ribs, glazed strip, under its own tiled gable
    { C.stairtower(FX,C0,C1,CY,{d:1.1,floor:FL,cols:C.CREAM,roof:0}); block(AX1-4,AX1,C0,C1,AE,CY,m.slab); [face('z',C1),flip(face('z',C0))].forEach(F=>C.wall(F,AX1-4,AX1,AE,CY,RN,{tw:1.2})); C.seamroof(RF.core); }
    { const L=[],x=-12.25,z=-12.6,y=AE+1.8; L.push([bg([x,y,z],[x,y+9,z],.13,.08,6),[196,204,208]]); [4,6,7.8].forEach(h=>L.push([bg([x-.9,y+h,z],[x+.9,y+h,z],.05,.05,4),[60,66,70]])); [[1,1],[-1,1],[1,-1]].forEach(([a,b])=>L.push([bg([x,y+6,z],[x+a*2.4,y-.6,z+b*2.4],.03,.03,3),[60,60,60]])); mesh(L); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,y+9.1,z); }
    // fire escape down the shaded end
    { const L=[],G=[176,182,186],s0=-16.6,s1=-12.6,d0=.3,d1=1.6; for(let f=1;f<5;f++){ const yy=P0+f*FL; FZ.bb(L,s0,s1,yy-.14,yy,d0,d1,G); FZ.bb(L,s0-.05,s1+.05,yy+1.05,yy+1.15,d1-.08,d1,YEL); [s0,s1].forEach(s=>FZ.bb(L,s-.05,s+.05,yy,yy+1.1,d1-.08,d1,YEL)); FZ.bb(L,s0+.4,s0+1.4,yy,yy+2.3,0,.25,[96,58,40]);
        const a=f%2?s1:s0+.8,b=f%2?s0+.8:s1; for(let k=0;k<9;k++){ const t=k/9,ss=a+(b-a)*t,ys=yy-FL+t*FL; FZ.bb(L,Math.min(ss,ss+(b-a)/9)-.02,Math.max(ss,ss+(b-a)/9)+.02,ys,ys+.1,d0+.2,d1-.2,G); } FZ.bar(L,[a,yy-FL+1.0],[b,yy+1.0],.08,.08,YEL); }
      [s0,s1].forEach(s=>FZ.bb(L,s-.08,s+.08,0,AE-FL+1.2,d1-.12,d1+.04,DK)); mesh(L); } }

  // ---------- dorm B: four floors ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1); block(BX0,BX1,BZ0,BZ1,0,BE,m.slab);
    front(FZ,BX0,BX1,BE,[...all([-.2,2.6,5.4],four),[-5.2,3],[-2.8,3]],{n:4}); front(FX,BZ0,BZ1,BE,all(DBZ,four),{n:4}); front(flip(face('z',BZ0)),BX0,BX1,BE,all([-5.2,-2.5,.2,2.9,5.4],four),{n:4});
    [[FZ,[BX1-.45]],[FX,[BZ0+.45,BZ1-.45]]].forEach(([F,S])=>C.chaine(F,S,P0+.1,BE-.8,{w:1.0,h:.55,d:.3,q:BK})); C.seamroof(RF.B); C.lucarne(RF.B,'z+',2.6,{t:.14,w:1.6,h:1.7}); C.cheminee(-1.6,-13.2,BE+1.2,BE+4.8,{w:2.4,d:1.0,cols:BKS}); }

  // ---------- entrance in the corner: arched stone door under a clock, tiled gable ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1), zc=(LZ0+LZ1)/2; block(LX0,LX1,LZ0,LZ1,0,LE,m.slab);
    { const A=[[zc,.4]]; C.archwins(FX,A,2.5,4.7,{nx:2,warm:.5}); C.wall(FX,LZ0,LZ1,.02,5.9,'refend',{h:.6,len:1.5,holes:C.archholes(A,2.5,4.7)}); C.portefen(FX,zc,2.1,3.0,{y0:.4,q:C.PINE}); C.stringcourse(FX,LZ0,LZ1,6.05,{h:.35,d:.4}); C.wall(FX,LZ0,LZ1,6.25,LE,RN,{}); H.stairs(FX,zc-1.6,zc+1.6,0,2,.2,.5,C.STONE); }
    C.rustic(FZ,LX0,LX1,.02,P0,{cols:C.GRANIT,h:.5,len:1.4,d1:.22}); { const P=[[-5.5,3.6],[-3.0,3.6]]; C.fenetres(FZ,P,1.35,3.4,{style:'seg',q:BK,k:.8,ny:4,warm:.35}); C.wall(FZ,LX0,LX1,P0,LE,RN,{holes:C.holes(P,1.35,3.4)}); }
    C.seamroof(RF.lob); C.horloge(face('x',LX1+.12),zc,LE+.05,.95); }

  // ---------- mess hall: roof rising to the sun, tall windows, kitchen on the shaded end ----------
  { const FX=face('x',MX1), FZ=face('z',MZ1), zc=(MZ0+MZ1)/2-1, x2=MX1+1.2, y2=mtop(x2); extrude([[MX0,0],[MX1,0],[MX1,MH1],[MX0,MH0]],MZ1-MZ0,m.slab,(MZ0+MZ1)/2,root,0); C.seamroof(RF.mess);
    { const P=[[5.3,1.9],[11.2,1.9],[13.6,1.9]], T=[[zc,4.5]], D=[[zc-1.6,zc+1.6,0,3.6]], hs=[...C.archholes(P,1.55,6.0),...C.archholes(T,2.4,3.4),...D], o={cols:RN,ring:BKS}; C.archwins(FX,P,1.55,6.0,{...o,nx:2,ny:5,warm:.25}); C.archwins(FX,T,2.4,3.4,{...o,nx:3,ny:3,warm:.3}); C.wall(FX,MZ0+.02,MZ1-.02,P0,MH1-.05,RN,{holes:hs}); C.rustic(FX,MZ0,MZ1,.02,P0,{cols:C.GRANIT,h:.5,len:1.6,d1:.22,holes:D}); C.portefen(FX,zc,2.4,3.0,{y0:.2,q:C.PINE}); C.chaine(FX,[MZ0+.45,6.7,9.95,12.4,MZ1-.45],P0,MH1-.4,{w:.8,h:.55,d:.28,q:BK}); }
    { const L=[],Q=[]; C.marquise(FX,zc-2.0,zc+2.0,3.65,{d:1.8}); FX.bb(L,zc-1.8,zc+1.8,0,.22,0,1.8,C.STONE); lamp(L,Q,FX,zc-2.2,4.3); lamp(L,Q,FX,zc+2.2,4.3); for(let i=0;i<9;i++) bb(L,x2-.06,x2+.16,y2-.5,y2+.22,MZ0-.6+i*1.411+.02,MZ0-.6+(i+1)*1.411-.02,shade(C.ZQ,.08)); mesh(L); mesh(Q,m.sign); trim(face('x',x2+.16),MZ0-.55,MZ1+.55,y2-.14,.34); }
    // shaded end: kitchen door, louvres, high windows
    { const P=[[.4,4.6],[3.4,4.6],[8.6,4.8]], hs=[...C.holes(P,WW,WT),[4.9,7.1,0,3.0],[.6,3.2,1.5,3.1]]; C.fenetres(FZ,P,WW,WT,{style:'seg',q:BK,k:.8,warm:.3}); C.wall(FZ,MX0+.02,MX1-.02,P0,MH1-.05,RN,{top:x=>mtop(x)-.05,holes:hs}); C.rustic(FZ,MX0,MX1,.02,P0,{cols:C.GRANIT,h:.5,len:1.6,d1:.22,holes:hs}); C.doors(FZ,6,1.8,2.7,{}); C.chaine(FZ,[MX1-.45],P0,MH1-.6,{w:.8,h:.55,d:.28,q:BK});
      const L=[]; FZ.bb(L,4.6,7.4,3.05,3.3,0,1.4,C.ZINC[3]); for(let i=0;i<6;i++) FZ.bb(L,.6,3.2,1.6+i*.25,1.73+i*.25,.05,.32,[112,120,124]); FZ.bb(L,.6,3.2,1.5,3.1,0,.04,[20,20,20]); mesh(L); }
    C.wall(flip(face('z',MZ0)),MX0+.02,MX1-.02,.05,MH1-.05,RN,{top:x=>mtop(x)-.05}); C.wall(flip(face('x',MX0)),MZ0+.02,MZ1-.02,.05,MH0-.05,RN,{});
    // kitchen flues, a brick chimney, skylights
    { const S=[],q=Math.atan(MK); for(let i=0;i<2;i++) for(let j=0;j<4;j++) S.push([at(GEO(1.0,.16,.9),4.6+i*1.15,mtop(4.6+i*1.15)+.42,6+j*1.1,0,0,q),shade([70,104,118],.35)]); mesh(S,m.pane); }
    C.cheminee(.6,12.4,mtop(.6)-.2,mtop(.6)+3.6,{w:1.1,d:2.0,cols:BKS}); [[3.0,13],[4.2,13]].forEach(([x,z])=>stack(x,z,mtop(x)+1.9,.4,{y0:mtop(x)-.2,band:0,q:[196,200,202]})); }

  // ---------- vehicle bay: two doors to the sun, one open with a truck inside ----------
  { const FX=face('x',VX1), FZ=face('z',VZ1); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.4,VE,m.slab);
    block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.4,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const L=[]; for(let i=0;i<3;i++) bb(L,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.6,VE-1.4,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(L,m.sign); }
    shutter(FX,DOOR1[0],DOOR1[1],.1,4.9,[96,122,104]); shutter(FX,DOOR2[0],DOOR2[1],4.0,4.9,[96,122,104]); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(FX,a-.6,a,0,5.0,0,.6,1); hazard(FX,b,b+.6,0,5.0,0,.6,1); FX.bx(a-.8,b+.8,4.9,5.5,0,.9,m.steel); });
    const D=[[DOOR1[0]-.7,DOOR1[1]+.7,0,5.6],[DOOR2[0]-.7,DOOR2[1]+.7,0,5.6]], P=[[14.0,4.7],[11.2,4.7]], hz=[...C.holes(P,1.5,1.9),[8.4,10.4,0,2.9]];
    C.wall(FX,VZ0+.02,VZ1-.02,P0,VE-.05,RN,{holes:D}); C.rustic(FX,VZ0,VZ1,.02,P0,{cols:C.GRANIT,h:.5,len:1.4,d1:.22,holes:D}); C.fenetres(FZ,P,1.5,1.9,{style:'seg',q:BK,k:.8,warm:.2}); C.wall(FZ,VX0+.02,VX1-.02,P0,VE-.05,RN,{holes:hz}); C.rustic(FZ,VX0,VX1,.02,P0,{cols:C.GRANIT,h:.5,len:1.4,d1:.22,holes:hz}); C.doors(FZ,9.4,1.5,2.6,{n:1});
    C.chaine(FX,[VZ0+.42,VZ1-.42],P0+.1,VE-.7,{w:.75,h:.55,d:.28,q:BK}); C.chaine(FZ,[VX1-.45],P0+.1,VE-.7,{w:.9,h:.55,d:.28,q:BK}); [flip(face('x',VX0)),flip(face('z',VZ0))].forEach((F,i)=>C.wall(F,i?VX0:VZ0,i?VX1:VZ1,.05,VE-.05,RN,{})); C.cornice(FX,VZ0,VZ1,VE-.1,{h:.6,d:.4,brackets:0}); C.cornice(FZ,VX0,VX1,VE-.1,{h:.6,d:.4,brackets:0});
    { const L=[],Q=[]; FZ.bb(L,8.2,10.6,2.9,3.1,0,1.2,DK); lamp(L,Q,FZ,12.7,3.6); lamp(L,Q,FX,(DOOR1[1]+DOOR2[0])/2,5.9); mesh(L); mesh(Q,m.sign); }
    const y=C.seamroof(RF.bay).top; unit(10.8,y,-4.4,2.2,1.1,2.4,1); { const S=[]; for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(S,12.6+i*1.2,13.7+i*1.2,y,y+.35,-4.6+j*1.5,-3.3+j*1.5,shade([86,122,134],.3)); mesh(S,m.pane); }
    { const L=[]; for(let i=0;i<9;i++) bb(L,VX1,VX1+.9,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([150,146,136],.3)); mesh(L); }
    truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[96,106,72],'tarp'); }

  // ---------- watch tower: four steel legs, switchback stairs, boarded cab with a walkway and a pointed tile roof ----------
  { const L=[],G=[72,88,80],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)], KN=[[1,1],[1,-1],[-1,-1],[-1,1]];
    KN.forEach(([i,j])=>{ L.push([bg(leg(i,j,0),leg(i,j,1),.22,.2,8),G]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[176,174,168]); });
    const lv=[0,.25,.5,.75,1]; for(let k=0;k<4;k++) for(let e=0;e<4;e++){ const [i,j]=KN[e],[p,q]=KN[(e+1)%4]; L.push([bg(leg(i,j,lv[k]),leg(p,q,lv[k+1]),.08,.08,4),STEEL[1]],[bg(leg(p,q,lv[k]),leg(i,j,lv[k+1]),.08,.08,4),STEEL[1]]); if(k) L.push([bg(leg(i,j,lv[k]),leg(p,q,lv[k]),.11,.11,4),G]); }
    mesh(L,m.beam);
    // switchback stair inside the legs, landings at each turn
    { const S=[],Gv=[176,182,186],n=8,h=TC/n; for(let f=0;f<n;f++){ const x=TX+(f%2?.55:-.55),a=f%2?TZ+1.1:TZ-1.1,b=-a+2*TZ; for(let k=0;k<8;k++){ const z=a+(b-a)*(k+.5)/8; S.push([at(GEO(.9,.08,.36),x,f*h+(k+.5)*h/8,z),Gv]); } S.push([at(GEO(2.0,.12,.9),TX,(f+1)*h,b+(b>a?.45:-.45)),Gv]); S.push([bg([x+(f%2?.45:-.45),f*h+1,a],[x+(f%2?.45:-.45),(f+1)*h+1,b],.04,.04,4),YEL]); S.push([bg([TX,(f+1)*h,b+(b>a?.9:-.9)],[TX,(f+1)*h-h,b+(b>a?.9:-.9)],.06,.06,4),Gv]); } mesh(S); }
    // cab: walkway deck, wainscot, glass all round, roof with overhang
    { const D=[],Y0=TC; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(D,TX-3.3+i*1.1+.03,TX-2.2+i*1.1-.03,Y0-.35,Y0,TZ-3.3+j*1.1+.03,TZ-2.2+j*1.1-.03,shade([150,154,156],.25)); bb(D,TX-3.4,TX+3.4,Y0-.6,Y0-.35,TZ-3.4,TZ+3.4,DK); mesh(D); block(TX-2.2,TX+2.2,TZ-2.2,TZ+2.2,Y0,Y0+TCH,m.black);
      const c=TX,e=TZ,F=[face('x',c+2.2),face('z',e+2.2),flip(face('x',c-2.2)),flip(face('z',e-2.2))]; F.forEach((f,k)=>{ const s0=k%2?c-2.2:e-2.2,s1=k%2?c+2.2:e+2.2; C.boards(f,s0,s1,Y0,Y0+1.2,{cols:C.CREAM,vert:1,w:.4}); glaze(f,s0+.1,s1-.1,Y0+1.35,Y0+TCH-.25,4,1,{warm:.25,fr:0}); const P=[]; f.bb(P,s0-.05,s1+.05,Y0+1.15,Y0+1.35,0,.3,C.WHITE); f.bb(P,s0-.05,s1+.05,Y0+TCH-.25,Y0+TCH,0,.3,C.WHITE); [s0-.02,s1-.22].forEach(s=>f.bb(P,s,s+.24,Y0,Y0+TCH,0,.28,C.WHITE)); mesh(P); });
      C.seamroof({kind:'tent',x:c,z:e,r:3.75,y:Y0+TCH+.2,h:2.9,n:4,mat:'brown',cols:BRN,fine:.8,s:.7}); C.epi(c,Y0+TCH+3.0,e,.8);
      const Rl=[]; [[-3.3,3.3,3.3,3.3],[3.3,3.3,-3.3,3.3],[-3.3,3.3,-3.3,-3.3],[-3.3,-3.3,-3.3,3.3]].forEach(([a,b,p,q])=>{ [.55,1.1].forEach(h=>Rl.push([bg([c+a,Y0+h,e+p],[c+b,Y0+h,e+q],.05,.05,4),YEL])); for(let t=0;t<=3;t++) Rl.push([bg([c+a+(b-a)*t/3,Y0,e+p+(q-p)*t/3],[c+a+(b-a)*t/3,Y0+1.1,e+p+(q-p)*t/3],.05,.05,4),YEL]); }); mesh(Rl);
      // searchlight, siren, radio mast with a warning light
      const yr=Y0+TCH+1.4,Q=[]; c8(Q,c+3.0,Y0,e+3.0,.3,1.2,DK); Q.push([at(cy(.4,.5,.8,12),c+3.0,Y0+1.6,e+3.0,PI/2,0,0),[60,66,70]]); Q.push([at(cy(.25,.4,.5,10),c+1.4,yr+.15,e),[200,204,206]]); Q.push([bg([c-1.6,yr,e],[c-1.6,yr+5.5,e],.1,.06,6),[196,204,208]]); [1.6,3.2].forEach(h=>Q.push([bg([c-2.2,yr+h,e],[c-1.0,yr+h,e],.04,.04,4),DK])); mesh(Q); add(cy(.36,.36,.12,12),m.lamp,c+3.0,Y0+1.6,e+3.44).rotation.x=PI/2; add(new THREE.SphereGeometry(.2,8,6),m.lamp,c-1.6,yr+5.6,e); } }

  // ---------- courtyard flag and obstacle course on the sunny side of the mess hall ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  { const L=[],WD=[[186,140,88],[168,124,76],[200,156,100]];
    [3.6,6.9].forEach(z=>L.push([bg([12.3,0,z],[12.3,3.5,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,12.15,12.35,.2+i*.46,.62+i*.46,3.7,6.8,shade(pick(WD),.2));
    [3.2,7.2].forEach(z=>[14.0,16.7].forEach(x=>L.push([bg([x,0,z],[x,4.2,z],.13,.13,6),Gv]))); [14.0,16.7].forEach(x=>L.push([bg([x,4.2,3.2],[x,4.2,7.2],.12,.12,6),Gv])); [3.2,7.2].forEach(z=>L.push([bg([14.0,4.2,z],[16.7,4.2,z],.12,.12,6),Gv]));
    for(let i=0;i<=5;i++) L.push([bg([15.3,4.1,3.4+i*.72],[15.3,.2,3.4+i*.72],.05,.05,3),[170,146,98]]); for(let j=0;j<6;j++) L.push([bg([15.3,.4+j*.68,3.4],[15.3,.4+j*.68,7.0],.05,.05,3),[170,146,98]]); L.push([bg([15.3,4.2,3.2],[15.3,4.2,7.2],.08,.08,4),Gv]);
    mesh(L); }

  // ---------- gate on the lit edge: path to the mess hall, stone sentry box, barrier ----------
  { const S=[]; for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(S,MX1+.4+i*1.35+.03,MX1+.4+(i+1)*1.35-.03,0,.1,8+j*1.9+.03,8+(j+1)*1.9-.03,shade([176,170,158],.16)); mesh(S); { const x=15.75,w=1.2,h=2.9; block(x-w,x+w,GZ-w,GZ+w,0,h,m.slab); [[face('x',x+w),GZ],[face('z',GZ+w),x],[flip(face('x',x-w)),GZ],[flip(face('z',GZ-w)),x]].forEach(([F,c],i)=>{ const P=i<2?[[c,1.75]]:[]; C.fenetres(F,P,1.1,1.5,{style:'plain',warm:.5,ny:2}); C.wall(F,c-w,c+w,.02,h,'ashlar',{len:.9,h:.5,holes:C.holes(P,1.1,1.5)}); C.stringcourse(F,c-w,c+w,h-.05,{h:.2,d:.22}); }); C.cloche(x,GZ,h,w+.1,2.3,{prof:'bell',mat:'slate',fine:.6,epi:.8}); } C.boom(16.7,GZ-1.9,-4.6,{ax:'z',up:.36,y:1.3}); }

  // ---------- finish: downpipes, lamps ----------
  { const L=[],Q=[]; C.downpipe(face('x',AX1),[9.7],.1,AE-1); C.downpipe(face('z',AZ1),[-11.6],.1,AE-1); C.downpipe(face('z',BZ1),[BX1-.3],.1,BE-1); C.downpipe(face('x',VX1),[VZ1-.25],.1,VE-.7);
    lamp(L,Q,face('x',AX1),9.7,P0+FL-.7); mesh(L); mesh(Q,m.sign); }
  tufts([[-1.2,1.6],[5.6,-5.6],[16.6,-8.8],[11.6,15.2],[-6.6,14.4]]);
},

// 1: slabs poured on the granite base courses, first columns and tower footings, panels and steel on site
build1(H){
  const C=FR(H);
  const {m,block,steelframe,siteboard,mesh,bb,bg,shade,pick,PRIMER,CONC,YEL,STEEL}=H; const G=[[150,148,142],[162,160,154]];
  block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.6,m.slab);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:3,nz:7,floors:5,upto:.2,brace:0,cols:G}); steelframe(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,BE,{nx:4,nz:2,floors:4,upto:.12,brace:0,cols:G});
  const L=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>{ bb(L,TX+i*TB-.6,TX+i*TB+.6,0,.6,TZ+j*TB-.6,TZ+j*TB+.6,[176,174,168]); L.push([bg([TX+i*TB,.5,TZ+j*TB],[TX+i*(TB-.12),3.2,TZ+j*(TB-.12)],.22,.2,8),STEEL[0]]); });
  for(let k=0;k<5;k++) for(let i=0;i<3;i++) bb(L,2+i*2.45,4.3+i*2.45,.05+k*.32,.33+k*.32,6,7.5,shade(pick(CONC),.15)); for(let i=0;i<6;i++) bb(L,4,11,.4+(i>>1)*.36,.72+(i>>1)*.36,9+(i%2)*.6,9.45+(i%2)*.6,shade(PRIMER[0],.3));
  for(let i=0;i<8;i++) L.push([bg([8.5,.5,12.5+i*.25],[15.5,.5,12.5+i*.25],.05,.05,4),[120,84,60]]); [[MX1-.3,MZ0+.3],[MX1-.3,MZ1-.3],[VX1-.3,VZ0+.3],[VX1-.3,VZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(16.6,4.5,0); C.rustic(H.face('x',AX1),AZ0,AZ1,.02,P0+.6,{cols:C.GRANIT,h:.5,len:1.6}); C.rustic(H.face('z',AZ1),AX0,AX1,.02,P0+.6,{cols:C.GRANIT,h:.5,len:1.6}); block(AX0+.1,AX1-.02,AZ1-.5,AZ1-.02,0,P0+.5,m.slab); block(AX1-.5,AX1-.02,AZ0+.1,AZ1-.02,0,P0+.5,m.slab); C.rustic(H.face('x',MX1),MZ0,MZ1,.02,P0,{cols:C.GRANIT,h:.5,len:1.6}); block(MX1-.5,MX1-.02,MZ0+.1,MZ1-.1,0,P0-.1,m.slab);
},

// 2: both dorm frames up with their floor slabs, first rendered storey, bare rafters of every roof, tower legs to the top, scaffold on the lit face
build2(H){
  const C=FR(H), RF=roofs(C), {m,face,block,steelframe,siteboard,scaffold,mesh,bb,PRIMER}=H, G=[[150,148,142],[162,160,154]];
  block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.6,m.slab);
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:3,nz:7,floors:5,brace:0,cols:G}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BE,{nx:4,nz:2,floors:4,brace:0,cols:G}); steelframe(LX0+.2,LX1-.2,LZ0+.2,LZ1-.2,LE,{nx:2,nz:2,floors:2,brace:0,cols:G});
  for(let f=1;f<=5;f++) block(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,P0+f*FL-.45,P0+f*FL-.15,m.slab); for(let f=1;f<=4;f++) block(BX0+.2,BX1-.2,BZ0+.2,BZ1-.2,P0+f*FL-.45,P0+f*FL-.15,m.slab);
  const wall=(F,a,b,n,S)=>{ const P=C.grid(S,[...Array(n)].map((_,f)=>wy(f))),h=C.holes(P,WW,WT),K=[]; P.forEach(([s,y])=>F.bb(K,s-.7,s+.7,y-1.05,y+1.05,0,.04,[18,18,18])); mesh(K); C.rustic(F,a,b,.6,P0+.1,{cols:C.GRANIT,h:.5,len:1.6,d1:.22}); C.wall(F,a+.02,b-.02,P0+.1,P0+n*FL,RN,{holes:h}); if(b===AZ1||F.ax==='z') C.chaine(F,[b-.45],P0+.1,P0+n*FL,{w:1.0,h:.55,q:BK}); };
  block(AX0+.1,AX1-.02,AZ1-.5,AZ1-.02,.5,P0+2*FL-.1,m.slab); block(AX1-.5,AX1-.02,-1.4,AZ1-.02,.5,P0+FL-.1,m.slab); block(BX0+.1,BX1-.1,BZ1-.5,BZ1-.02,.5,P0+FL-.1,m.slab);
  wall(face('x',AX1),-1.4,AZ1,1,[.3,8,11.4]); wall(face('z',AZ1),AX0,AX1,2,[-15,-12.2,-9.4]); wall(face('z',BZ1),BX0,BX1,1,[-.2,2.6,5.4]);
  C.roofframe({...RF.A,part:.3}); C.roofframe(RF.B); C.roofframe({...RF.pav,wood:0}); C.roofframe({...RF.lob}); C.roofframe({...RF.mess,wood:0}); C.roofframe({...RF.bay,deck:0,wood:0});
  { const L=[],k=(MH1-MH0)/(MX1-MX0); for(let i=0;i<5;i++){ const z=MZ0+.3+i*(MZ1-MZ0-.6)/4; bb(L,MX0+.1,MX0+.5,.4,MH0,z-.2,z+.2,PRIMER[0]); bb(L,MX1-.5,MX1-.1,.4,MH1,z-.2,z+.2,PRIMER[1]); L.push([H.bg([MX0+.1,MH0-.2,z],[MX1-.1,MH1-.2,z],.25,.25,4),PRIMER[2]]); } [MZ0+.3,MZ1-.3].forEach(z=>bb(L,MX0+.1,MX1-.1,MH0-.4,MH0-.1,z-.15,z+.15,PRIMER[0])); mesh(L); }
  steelframe(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,VE,{nx:2,nz:2,floors:1,cols:PRIMER});
  const L=[]; towerFrame(H,L,1); mesh(L,m.beam); scaffold(face('x',AX1),-1.4,AZ1,AE-2); siteboard(16.6,4.5,0);
},

// 3: dorms rendered and roofed except half of roof A, mess hall half roofed, bay doors not hung, tower cab framed but not boarded, no name or sentry box yet
build3(H){
  const C=FR(H), RF=roofs(C), {flip}=C, {m,face,block,steelframe,siteboard,scaffold,mesh,bb,extrude,root}=H;
  const front=(F,a,b,top,P,n,holes=[])=>{ const W=P.map(([s,f])=>[s,wy(f)]),hs=[...holes,...C.holes(W,WW,WT)]; C.fenetres(F,W,WW,WT,{style:'seg',q:BK,warm:0,k:.8}); C.rustic(F,a+.02,b-.02,.02,P0,{cols:C.GRANIT,h:.5,len:1.6,d1:.22,holes}); C.wall(F,a+.02,b-.02,P0+.05,top-.05,RN,{holes:hs}); for(let f=1;f<n;f++) C.stringcourse(F,a,b,P0+f*FL,{h:.24,d:.2,q:C.ST}); };
  const all=(S,F)=>S.flatMap(s=>F.map(f=>[s,f])), five=[0,1,2,3,4], four=[0,1,2,3];
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); { const F=face('x',AX1),P=all([8,11.4],five);
    front(F,AZ0,3,AE,[],5); { const G=face('x',PX),top=AE+2.7; block(AX1-5,PX,PZ0,PZ1,0,top,m.slab); front(G,PZ0,PZ1,AE+.35,[...all([.3],five),...all([-5.0,-2.35],[3,4])],5); C.wall(G,PZ0,PZ1,AE+.4,top,'ashlar',{len:1.6,h:.7}); [face('z',PZ1),flip(face('z',PZ0))].forEach(q=>C.wall(q,AX1-5,PX,AE-3,top,'ashlar',{len:1.6,h:.7})); C.roofframe({...RF.pav,part:.4}); } const W=P.filter(p=>p[0]>3).map(([s,f])=>[s,wy(f)]),h=C.holes(W,WW,WT),K=[]; C.brick(F,3,AZ1,P0,AE-.05,{cols:C.GRANIT,len:1.3,h:.6,holes:h}); C.rustic(F,3,AZ1,.02,P0,{cols:C.GRANIT,h:.5,len:1.6,d1:.22}); W.forEach(([s,y])=>F.bb(K,s-.7,s+.7,y-1.05,y+1.05,0,.06,[18,18,18])); mesh(K); }
  front(face('z',AZ1),AX0,AX1,AE,all([-9.4],five),5); C.wall(flip(face('x',AX0)),AZ0,AZ1,.05,AE,RN,{}); C.wall(flip(face('z',AZ0)),AX0,AX1,.05,AE,RN,{});
  C.roofframe({...RF.A,part:.5}); scaffold(face('x',AX1),2.4,AZ1,AE-1.5);
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); front(face('z',BZ1),BX0,BX1,BE,[...all([-.2,2.6,5.4],four),[-5.2,3],[-2.8,3]],4); front(face('x',BX1),BZ0,BZ1,BE,all(DBZ,four),4); C.wall(flip(face('z',BZ0)),BX0,BX1,.05,BE,RN,{}); C.seamroof(RF.B);
  // entrance: walls up, doorway open, rafters on
  block(LX0,LX1,LZ0,LZ1,0,LE,m.slab); C.wall(face('x',LX1),LZ0,LZ1,.05,LE,RN,{holes:[[-5.5,-3,0,4.6]]}); face('x',LX1).bx(-5.5,-3,.05,4.6,-.1,.04,m.black); C.wall(face('z',LZ1),LX0,LX1,.05,LE,RN,{holes:[[-5.5,-3,1.9,5.9]]}); face('z',LZ1).bx(-5.5,-3,1.9,5.9,-.1,.04,m.black); C.roofframe(RF.lob);
  // mess hall: walls up, window openings empty, roof sheeted on one half
  { const FX=face('x',MX1),zc=(MZ0+MZ1)/2-1,D=[[4.5,6.1,2.1,7.7],[10.5,12.1,2.1,7.7],[12.7,14.3,2.1,7.7],[zc-1.3,zc+1.3,.1,3.2],[zc-1.3,zc+1.3,5.1,7.7]]; extrude([[MX0,0],[MX1,0],[MX1,MH1],[MX0,MH0]],MZ1-MZ0,m.slab,(MZ0+MZ1)/2,root,0); C.wall(FX,MZ0,MZ1,P0,MH1-.05,RN,{holes:D}); C.rustic(FX,MZ0,MZ1,.02,P0,{cols:C.GRANIT,h:.5,len:1.6,d1:.22,holes:D}); D.forEach(([a,b,c,d])=>FX.bx(a,b,c,d,-.1,.04,m.black)); C.wall(face('z',MZ1),MX0,MX1,.05,MH1-.05,RN,{top:x=>mtop(x)-.05}); C.roofframe({...RF.mess,part:.55,wood:0}); }
  // vehicle bay closed, doors not yet hung
  block(VX0,VX1-.8,VZ0,VZ1,0,VE,m.slab); block(VX1-.8,VX1,VZ0,VZ1,4.9,VE,m.slab); [[VZ0,DOOR1[0]],[DOOR1[1],DOOR2[0]],[DOOR2[1],VZ1]].forEach(([a,b])=>block(VX1-.8,VX1,a,b,0,4.9,m.slab));
  C.wall(face('x',VX1),VZ0+.02,VZ1-.02,.05,VE-.05,RN,{holes:[[DOOR1[0],DOOR1[1],0,4.9],[DOOR2[0],DOOR2[1],0,4.9]]}); C.wall(face('z',VZ1),VX0+.02,VX1-.02,.05,VE-.05,RN,{}); C.seamroof(RF.bay); [DOOR1,DOOR2].forEach(([a,b])=>block(VX1-.85,VX1-.8,a,b,0,4.9,m.inC));
  // tower: legs and bracing done, cab floor, first boards, corner posts and rafters
  { const L=[]; towerFrame(H,L,1); [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>bb(L,TX+i*2.2-.12,TX+i*2.2+.12,TC,TC+TCH,TZ+j*2.2-.12,TZ+j*2.2+.12,[60,66,70])); bb(L,TX-3.4,TX+3.4,TC-.6,TC,TZ-3.4,TZ+3.4,[150,154,156]); bb(L,TX-2.3,TX+2.3,TC+TCH-.2,TC+TCH,TZ-2.3,TZ+2.3,[60,66,70]); mesh(L,m.beam);
    block(TX-2.2,TX+2.2,TZ-2.2,TZ+2.2,TC,TC+1.1,m.inC); [face('x',TX+2.2),face('z',TZ+2.2)].forEach((f,k)=>C.boards(f,(k?TX:TZ)-2.15,(k?TX:TZ)+2.15,TC,TC+1.2,{cols:C.CREAM,vert:1,w:.4})); C.roofframe({kind:'tent',x:TX,z:TZ,r:3.75,y:TC+TCH+.2,h:2.9,n:4,mat:'brown',cols:BRN}); }
  siteboard(16.6,4.5,0);
},

// hit hard: roofs burnt to the rafters, cream walls ragged with empty window holes in brick frames, the watch tower snapped, its cab across the vehicle bay
destroyed1(H){
  const C=FR(H), RF=roofs(C), {flip}=C, {m,face,block,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade}=H, BC=[[84,70,62],[70,60,54]], RB=C.burn(RN);
  scorch(AX0,VX1,AZ0,MZ1); block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab);
  steelframe(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,AE,{nx:3,nz:7,floors:5,upto:.62,brace:0,cols:BC});
  const hA=s=>s<-1?15.2-Math.abs(s+9)*.15:s<6?12.4-Math.abs(s-3)*.4:s<9?8.4:14.6-Math.abs(s-12)*.8, hAz=s=>14.4-Math.abs(s+14)*.6, hB=s=>11.8-Math.abs(s-1)*.45, hBx=s=>11.6-Math.abs(s+12)*.4, o={kind:RN,t:.55};
  C.brokenwall(face('x',AX1),AZ0,AZ1,hA,o); C.brokenwall(face('z',AZ1),AX0,AX1,hAz,o); broken(face('x',AX0+.5),AZ0,AZ1,s=>15.4-Math.abs(s)*.12,{cols:RB}); broken(face('z',AZ0+.5),AX0,AX1,s=>15,{cols:RB});
  C.brokenwall(face('z',BZ1),BX0,BX1,hB,o); C.brokenwall(face('x',BX1),BZ0,BZ1,hBx,o); broken(face('z',BZ0+.5),BX0,BX1,s=>11.6,{cols:RB});
  // empty windows, scorched white frames still round them
  { const B=[],W=[],hole=(F,S,hf,n,f0=0)=>S.forEach(s=>{ for(let f=f0;f<n;f++) if(wy(f)+1.3<hf(s)){ const y=wy(f),q=()=>shade([136,84,64],.25); F.bb(B,s-.68,s+.68,y-1,y+1,.05,.34,[18,16,14]); [-1,1].forEach(e=>F.bb(W,s+e*.82-.12,s+e*.82+.12,y-1.1,y+1.1,.05,.42,q())); F.bb(W,s-1,s+1,y+1,y+1.25,.05,.46,q()); F.bb(W,s-1,s+1,y-1.25,y-1,.05,.46,q()); } }); hole(face('x',AX1),[.3,8,11.4],hA,5); hole(face('x',AX1),[-5.3,-2.5],hA,5,2); hole(face('z',AZ1),[-9.4,-15,-12.2],hAz,5); hole(face('z',BZ1),[-.2,2.6,5.4],hB,4); hole(face('x',BX1),DBZ,hBx,4); mesh(B); mesh(W); }
  { const L=[]; [1,2,3].forEach(f=>{ for(let i=0;i<3;i++) for(let j=0;j<7;j++){ if((i*3+j*5+f)%4===0) continue; bb(L,AX0+.6+i*3.2,AX0+3.6+i*3.2,P0+f*FL-.4,P0+f*FL-.1,AZ0+.8+j*4.1,AZ0+4.6+j*4.1,shade([98,92,86],.25)); } }); mesh(L); }
  C.brokenroof({...RF.A,y:AE-2.4,keep:.45,drop:4}); C.brokenroof({...RF.B,y:BE-2.3,keep:.4,drop:4});
  // entrance: portal gone, gable down
  C.brokenwall(face('x',LX1),LZ0,LZ1,s=>s<-4?6.4:3.8,o); C.brokenwall(face('z',LZ1),LX0,LX1,s=>5.4,o); rubble(LX0,LX1+1,LZ0,LZ1,2.4,40);
  C.brokenwall(face('x',MX1),MZ0,MZ1,s=>s<7?7.2:s<10?3:5.8,o); C.brokenwall(face('z',MZ1),MX0,MX1,s=>5+Math.sin(s)*1.0,o); C.brokenroof({kind:'lean',A:[MX0,3.6,MZ1],B:[MX0,3.6,MZ0],C:[MX1-.4,6.4,MZ0],D:[MX1-.4,6.4,MZ1],mat:'zinc',keep:.45});
  C.brokenwall(face('x',VX1),VZ0,VZ1,s=>s<-3?5.4:2.2,o); C.brokenwall(face('z',VZ1),VX0,VX1,s=>s<10?4.6:2.4,o); C.tilefall(VX0+1,VX1-1,VZ0+1,-3,14,'brown',2); C.cheminee(-13.4,7.0,9,19.6,{w:1.0,d:2.6,cols:BKS,burnt:1}); C.cheminee(.6,12.4,.4,8,{w:1.1,d:2,cols:BKS,burnt:2}); C.cheminee(-1.6,-13.2,6,15,{w:2.4,d:1,cols:BKS,burnt:1});
  trim(face('x',AX1+.12),-14.4,-8,13.4,.3);
  // the tower: legs snapped near half height, the top section folded across the bay, cab lying on its side in the wreck
  { const L=[],KN=[[1,1],[1,-1],[-1,-1],[-1,1]],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)]; KN.forEach(([i,j],e)=>{ const h=j<0?.5:.36; L.push([bg(leg(i,j,0),leg(i,j,h),.22,.2,8),[84,82,78]]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[120,116,110]); const [p,q]=KN[(e+1)%4]; L.push([bg(leg(i,j,0),leg(p,q,.25),.08,.08,4),[78,74,70]],[bg(leg(p,q,0),leg(i,j,.25),.08,.08,4),[78,74,70]]); });
    const A=[TX,TC*.42,TZ+1],Bp=[TX+.6,2.2,TZ+10.6]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>L.push([bg([A[0]+i*1.9,A[1]+j*.9,A[2]],[Bp[0]+i*1.7,Bp[1]+j*1.2,Bp[2]],.2,.18,8),[90,86,80]])); for(let k=0;k<5;k++){ const t=k/5,P=[A[0]+(Bp[0]-A[0])*t,A[1]+(Bp[1]-A[1])*t,A[2]+(Bp[2]-A[2])*t]; L.push([bg([P[0]-1.9,P[1]-.9,P[2]],[P[0]+1.9,P[1]+.9,P[2]+1.6],.08,.08,4),[78,74,70]]); }
    mesh(L,m.beam); const cz=TZ+12.6; block(TX-1.6,TX+2.8,cz-2,cz+2,.4,4.2,m.dark); const D=[]; bb(D,TX-2.0,TX+3.2,.4,.8,cz-2.4,cz+2.4,[70,68,64]); for(let i=0;i<5;i++) bb(D,TX+2.8,TX+2.98,.9,3.9,cz-1.95+i*.8,cz-1.2+i*.8,shade([78,104,82],.3)); mesh(D); C.brokenroof({kind:'tent',x:TX+.6,z:cz,r:3.4,y:4.2,h:2.2,n:4,mat:'brown',cols:BRN,keep:.75,drop:2}); }
  C.tilefall(AX1+.5,-1.8,1,12,14,'brown'); C.tilefall(MX0,MX1,-1,3,8,'brown');
  rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,4.2,220,{ember:.1}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.2,120,{ember:.1}); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,2.4,120,{ember:.1}); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,2.2,80);
},

// low heap of cream render and brown tiles; the stair core stub, two bent tower legs and the cab's roof show where it stood
destroyed2(H){
  const C=FR(H), {m,face,block,broken,rubble,scorch,mesh,bb,bg}=H, RB=C.burn(RN), HP={cols:[...RB,[186,168,130],[150,134,106],[92,52,42],[196,190,176]]};
  scorch(AX0,VX1,AZ0,MZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[MX0,MX1,MZ0,MZ1],[VX0,VX1,VZ0,VZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.25,m.rub));
  broken(face('x',AX0+.5),AZ0,AZ1,s=>2.4,{cols:RB}); broken(face('z',AZ0+.5),AX0,BX1,s=>2.2,{cols:RB}); C.brokenwall(face('x',AX1),AZ0,AZ1,s=>1.6,{kind:RN}); C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.9,{kind:RN}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>1.4,{kind:RN});
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.4,300,HP); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.4,160,HP); rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,1.8,150,HP); rubble(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,1.6,110,HP);
  C.tilefall(AX0+1,AX1-1,-14,11,60,'brown',2.6); C.tilefall(BX0+1,BX1-1,BZ0+1,BZ1-1,24,'brown',2); C.tilefall(MX0+1,MX1-1,MZ0+1,MZ1-1,24,'brown',1.6);
  const L=[]; bb(L,AX1,AX1+.9,0,4.6,CORE-1.5,CORE+1.5,[168,160,146]); bb(L,AX1-2,AX1,0,3.4,CORE-1.5,CORE-1.1,[84,80,76]);
  [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j],k)=>{ bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[110,106,100]); if(k<2) L.push([bg([TX+i*TB,.4,TZ+j*TB],[TX+i*TB-.4,4.2,TZ+j*TB+1.4],.22,.2,8),[84,80,74]],[bg([TX+i*TB-.4,4.2,TZ+j*TB+1.4],[TX+i*TB+.6,4.6,TZ+j*TB+3.6],.2,.18,8),[84,80,74]]); });
  L.push([bg([TX-1.6,.6,TZ+4],[TX+.4,1.0,TZ+13],.2,.2,8),[90,86,80]],[bg([TX+1.6,.6,TZ+4],[TX+2.6,.9,TZ+13],.2,.2,8),[90,86,80]]); mesh(L,m.beam);
  C.brokenroof({kind:'tent',x:TX+.6,z:TZ+13.6,r:3.4,y:.9,h:2.0,n:4,mat:'brown',cols:BRN,keep:.7,drop:.8});
}});

// watch tower legs and bracing, shared by the construction stages; upto 0..1 of the cab height
function towerFrame(H,L,upto){ const {bg,bb,STEEL}=H, C=[[1,1],[1,-1],[-1,-1],[-1,1]], leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)];
  C.forEach(([i,j],e)=>{ L.push([bg(leg(i,j,0),leg(i,j,upto),.22,.2,8),STEEL[0]]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[176,174,168]); const [p,q]=C[(e+1)%4];
    for(let k=0;k<4;k++){ if((k+1)/4>upto+.01) break; L.push([bg(leg(i,j,k/4),leg(p,q,(k+1)/4),.08,.08,4),STEEL[1]],[bg(leg(p,q,k/4),leg(i,j,(k+1)/4),.08,.08,4),STEEL[1]]); if(k) L.push([bg(leg(i,j,k/4),leg(p,q,k/4),.11,.11,4),STEEL[0]]); } }); }
}
