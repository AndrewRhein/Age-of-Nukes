// Chinese barracks (cn-camp), 4 × 4 tiles: the same plan as `camp`. Kept: five-storey dormitory slab with rows of room windows, lower second
// dormitory, glazed lobby in the corner, stair core with rank chevrons, mono-pitch mess hall, two vehicle doors, lattice watch tower,
// flag and obstacle course. Chinese: a full green tile roof with upturned corners on the dormitory, a small tiled cap on the stair core,
// tiled eaves on the second dormitory and vehicle bay, a pavilion roof on the watch tower, a tiled porch on red columns with 军营 above it,
// pale render over a grey brick ground floor, red window frames, solar water heaters.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.3, P0=1.0;                                                         // storey height, ground floor level
const AX0=-17.5, AX1=-7, AZ0=-16.5, AZ1=13.5, AE=P0+5*FL;                   // dorm A: 5 floors, long face to +X
const BX0=-7, BX1=7, BZ0=-16.5, BZ1=-7, BE=P0+4*FL;                         // dorm B: 4 floors, face to +Z
const LX0=-7, LX1=-1.5, LZ0=-7, LZ1=-1.5, LE=7.6;                           // entrance lobby, two storeys of glass
const MX0=-2, MX1=10.5, MZ0=3.5, MZ1=15, MH0=6.4, MH1=9.6;                    // mess hall, roof rising to +X
const VX0=8, VX1=16.5, VZ0=-7.5, VZ1=2, VE=7.6, VR=9.2;                  // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TC=21.5, TCH=3.4, TB=2.5, TT=1.75;                 // watch tower: centre, cab floor, cab height, leg spread at foot and top
const CORE=4.5;                                                             // stair core on dorm A's lit face (z)
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                              // vehicle doors on the bay's +X face
const wy=f=>P0+f*FL+1.75;                                                    // window centre of floor f
const DAZ=[-5.5,-3,-.5,2,7,9.5,12], DAZT=[-15.5,-13,-10.5,-8.2];            // dorm A window columns (lower part, top floor over dorm B)
const DBX=[-5.6,-3.2,-.6,1.8,4.4], DBZ=[-15,-12.5,-10,-8.2];                 // dorm B window columns (+Z face, +X face)

// every tiled roof, shared by all states
const AT=AE+.7, SCT=AE+3.9, CX2=3.2, C0=-6.4, C1=-2.3;                      // wall top under dorm A's eave, stair core top, porch front line and sides
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  a:{x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AT,h:4.3,over:.8,lift:1.1,tg:.4,ins:3.0,kind:'hipgable',ax:'z',...g},
  core:{x0:AX1-3,x1:AX1+.9,z0:CORE-1.5,z1:CORE+1.5,y:SCT,h:1.5,over:.65,lift:.5,kind:'hip',ax:'x',tw:.75,th:.75,...g},
  b:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:BE+.2,h:1.4,run:1.3,over:.85,lift:.8,kind:'skirt',...g},
  bay:{x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE+.1,h:1.0,run:1.0,over:.45,lift:.5,kind:'skirt',tw:.9,th:.9,...g},
  porch:{x0:LX1+.2,x1:CX2,z0:C0,z1:C1,y:4.2,h:1.6,over:.75,lift:.55,kind:'hipgable',ax:'z',tw:.75,th:.75,...g},
  cab:{x0:TX-2.4,x1:TX+2.4,z0:TZ-2.4,z1:TZ+2.4,y:TC+TCH+.3,h:2.3,over:.95,lift:.95,kind:'hip',tw:.8,th:.8,...g}}; };
// dormitory wall: granite plinth, grey brick ground floor, pale render above, one set of window holes for all of it
const dorm=(C,F,a,b,top,holes=[])=>{ C.wall(F,a,b,.05,P0,'base',{tw:1.6,holes}); C.wall(F,a,b,P0,P0+FL,'greybrick',{len:1.1,h:.47,holes}); C.wall(F,a,b,P0+FL,top,'render',{holes}); };

registerBuilding({ id:'cn-camp', name:'Chinese Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=CN(H), RF=roofs(C), RD=C.RED[0];
  const {skin,CONC,CLAD,STEEL,GLASS,WARM,THREE,add,extrude,root,m,PI,R,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,pipe,stack,flag,truck,YEL,BLU,RED,c8,drum,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar}), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], OLV=C.GREYBRICK;
  // punched room windows: recessed panes, pale head, sill and jambs. Returns the holes for skin()
  const punch=(F,S,Ys,w=1.5,h=1.6,warm=.14)=>{ const B=[],P=[],Q=[],holes=[]; S.forEach(s=>Ys.forEach(y=>{ F.bb(B,s-w/2,s+w/2,y-h/2,y+h/2,-.05,.04,[14,16,18]);
      for(let i=0;i<2;i++) for(let j=0;j<2;j++) F.bb(P,s-w/2+i*w/2+.07,s-w/2+(i+1)*w/2-.07,y-h/2+j*h/2+.07,y-h/2+(j+1)*h/2-.07,.02,.09,shade(pick(R()<warm?WARM:GLASS),.4));
      F.bb(Q,s-w/2-.14,s+w/2+.14,y+h/2,y+h/2+.18,0,.3,shade(RD,.12)); F.bb(Q,s-w/2-.22,s+w/2+.22,y-h/2-.2,y-h/2,0,.42,W); [-1,1].forEach(o=>F.bb(Q,s+o*(w/2+.07)-.07,s+o*(w/2+.07)+.07,y-h/2,y+h/2,0,.26,shade(RD,.12))); holes.push([s-w/2-.12,s+w/2+.12,y-h/2-.12,y+h/2+.12]); }));
    mesh(B); mesh(P,m.pane); mesh(Q); return holes; };
  const floorlines=(F,s0,s1,n,d=.3)=>{ const L=[]; for(let f=1;f<=n;f++) F.bb(L,s0,s1,P0+f*FL-.14,P0+f*FL+.1,0,d,[200,198,192]); F.bb(L,s0,s1,P0-.1,P0+.14,0,d+.06,[188,186,180]); mesh(L); };
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- dorm A: tall slab, concrete panels, five rows of room windows facing the sun ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1); block(AX0,AX1,AZ0,AZ1,0,AT,m.slab);
    const lower=[0,1,2,3,4].map(wy), up=[2,3,4].map(wy);
    const h1=punch(FX,DAZ.filter(z=>z>-1.6),lower), h2=punch(FX,DAZ.filter(z=>z<-1.6),up), h3=punch(FX,DAZT,[wy(4)]);
    dorm(C,FX,AZ0+.1,AZ1-.1,AT-.05,[...h1,...h2,...h3,[CORE-1.6,CORE+1.6,0,AE+3]]);
    floorlines(FX,-1.4,AZ1,4); { const L=[]; FX.bb(L,AZ0,-7,P0+4*FL-.14,P0+4*FL+.1,0,.3,[200,198,192]); mesh(L); }
    const hz=punch(FZ,[-10.6,-8.6],[0,1,2,3,4].map(wy)); dorm(C,FZ,AX0+.1,AX1-.1,AT-.05,hz); floorlines(FZ,AX0,AX1,4);
    { const BX=flip(face('x',AX0)),BZ=flip(face('z',AZ0)),hb=punch(BX,[-14,-11.5,-9,-6.5,-4,-1.5,1,3.5,6,8.5,11],[0,1,2,3,4].map(wy)),hn=punch(BZ,[-15.5,-13,-10.5,-8.5],[0,1,2,3,4].map(wy)); dorm(C,BX,AZ0+.1,AZ1-.1,AT-.05,hb); dorm(C,BZ,AX0+.1,AX1-.1,AT-.05,hn); floorlines(BX,AZ0,AZ1,4); }
    const top=C.tileroof({...RF.a,beasts:1}).top;
    // stair core: olive sheets, full-height glazing strip, housing above the roof
    { const c0=CORE-1.5,c1=CORE+1.5,x1=AX1+.9; block(AX1,x1,c0,c1,0,SCT,m.slab); const F=face('x',x1),S=face('z',c1); glaze(F,CORE-.7,CORE+.7,P0+1,AE-1.4,2,8,{warm:.2,fr:0}); C.wall(F,c0+.05,c1-.05,.05,SCT-.05,'greybrick',{holes:[[CORE-.8,CORE+.8,P0+.9,AE-1.3],[CORE-.95,CORE+.95,0,3],[c0,c1,AE-.9,AE+2.8]]});
      { const E=[],K=[]; [-.85,.85].forEach(o=>F.bb(E,CORE+o-.13,CORE+o+.13,P0+1,AE-1.4,0,.3,shade(RD,.12))); F.bb(E,c0+.1,c1-.1,AE-.9,AE+2.8,0,.22,[34,38,42]); F.bb(E,c0,c1,AE+2.8,AE+3.0,0,.32,W); F.bb(E,c0,c1,AE-1.1,AE-.9,0,.32,W); mesh(E); for(let i=0;i<3;i++){ const yy=AE-.4+i*.95; F.bar(K,[CORE-1.15,yy+.8],[CORE,yy],.34,.36,YEL); F.bar(K,[CORE,yy],[CORE+1.15,yy+.8],.34,.36,YEL); } mesh(K); } C.wall(S,AX1,x1,.05,SCT-.05,'greybrick'); C.wall(flip(face('z',c0)),AX1,x1,.05,SCT-.05,'greybrick');
      block(AX1-3,AX1,c0,c1,AE,SCT,m.slab); C.wall(flip(face('z',c0)),AX1-3,AX1,AE,SCT-.05,'greybrick'); C.wall(S,AX1-3,AX1,AE,SCT-.05,'greybrick'); C.tileroof({...RF.core,band:0});
      const L=[]; F.bb(L,CORE-.9,CORE+.9,0,2.8,0,.2,W); F.bb(L,CORE-.7,CORE+.7,.05,2.6,.1,.28,C.RED[2]); F.bb(L,CORE-1.3,CORE+1.3,2.95,3.15,0,1.3,DK); mesh(L); }
    // radio mast on the ridge
    { const L=[],x=(AX0+AX1)/2,z=-9; L.push([bg([x,top-.3,z],[x,top+6.6,z],.13,.08,6),[196,204,208]]); [2,4,5.6].forEach(h=>L.push([bg([x-.9,top+h,z],[x+.9,top+h,z],.05,.05,4),[60,66,70]])); [-1,1].forEach(o=>L.push([bg([x,top+4,z],[x,top+.7,z+o*3],.03,.03,3),[60,60,60]])); mesh(L); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,top+6.7,z); }
    // fire escape down the shaded end: steel flights and landings with doors
    { const L=[],G=[176,182,186],s0=-16.6,s1=-12.6,d0=.3,d1=1.6; for(let f=1;f<5;f++){ const yy=P0+f*FL; FZ.bb(L,s0,s1,yy-.14,yy,d0,d1,G); FZ.bb(L,s0-.05,s1+.05,yy+1.05,yy+1.15,d1-.08,d1,YEL); [s0,s1].forEach(s=>FZ.bb(L,s-.05,s+.05,yy,yy+1.1,d1-.08,d1,YEL)); FZ.bb(L,s0+.4,s0+1.4,yy,yy+2.3,0,.25,C.RED[2]);
        const a=f%2?s1:s0+.8,b=f%2?s0+.8:s1; for(let k=0;k<9;k++){ const t=k/9,ss=a+(b-a)*t,ys=yy-FL+t*FL; FZ.bb(L,Math.min(ss,ss+(b-a)/9)-.02,Math.max(ss,ss+(b-a)/9)+.02,ys,ys+.1,d0+.2,d1-.2,G); } FZ.bar(L,[a,yy-FL+1.0],[b,yy+1.0],.08,.08,YEL); }
      [s0,s1].forEach(s=>FZ.bb(L,s-.08,s+.08,0,AE-FL+1.2,d1-.12,d1+.04,DK)); mesh(L); } }

  // ---------- dorm B: four floors, light metal sheets ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1); block(BX0,BX1,BZ0,BZ1,0,BE,m.slab);
    const hz=[...punch(FZ,DBX.filter(x=>x>-1.4),[0,1,2,3].map(wy)),...punch(FZ,DBX.filter(x=>x<-1.4),[2,3].map(wy))], hx=punch(FX,DBZ,[0,1,2,3].map(wy));
    dorm(C,FZ,BX0+.1,BX1-.1,BE,hz); dorm(C,FX,BZ0+.1,BZ1-.1,BE,hx); { const BZ=flip(face('z',BZ0)),hb=punch(BZ,[-5,-2.5,0,2.5,5],[0,1,2,3].map(wy)); dorm(C,BZ,BX0+.1,BX1-.1,BE,hb); }
    floorlines(FZ,-1.5,BX1,3); { const L=[]; FZ.bb(L,BX0,BX1,P0+2*FL-.14,P0+2*FL+.1,0,.3,[200,198,192]); FZ.bb(L,BX0,BX1,P0+3*FL-.14,P0+3*FL+.1,0,.3,[200,198,192]); mesh(L); } floorlines(FX,BZ0,BZ1,3);
    const y=C.tileroof(RF.b).top; posts(FZ,[BX1-.25],0,BE,.24,.4);
    unit(3.6,y,-13.0,2.6,1.3,2.6,2); unit(3.4,y,-9.8,1.6,1.0,1.8,1);
    C.solarheater(-3.4,y,-11.8,{n:2,w:2.6}); C.solarheater(-.4,y,-11.8,{n:2,w:2.6}); }

  // ---------- entrance lobby: two storeys of glass in the corner, canopy, rank chevrons ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1); block(LX0,LX1,LZ0,LZ1,0,LE,m.black);
    glaze(FX,LZ0+.3,LZ1-.3,.3,LE-.6,5,4,{warm:.3,fr:0}); glaze(FZ,LX0+.3,LX1-.3,.3,LE-.6,5,4,{warm:.25,fr:0}); { const L=[]; [[FX,LZ0,LZ1],[FZ,LX0,LX1]].forEach(([F,a,b])=>[a+.15,(a+b)/2,b-.15].forEach(s=>F.bb(L,s-.17,s+.17,0,LE,0,.4,shade(RD,.12)))); mesh(L); }
    { const L=[]; [FX,FZ].forEach((F,k)=>{ const a=k?LX0:LZ0,b=k?LX1:LZ1; F.bb(L,a,b,3.55,3.8,0,.4,STEEL[1]); }); mesh(L,m.beam); }
    flat(LX0,LX1,LZ0,LZ1,LE,{p:.7}); trim(FX,LZ0,LZ1+.35,LE+.35,.45); C.roofsign(FX,(LZ0+LZ1)/2,LE+.6,'军营',{size:2.3,back:.2});
    // tiled porch over the doors on red columns, with steps
    { const L=[]; C.tileroof(RF.porch); C.pillars([[CX2-.3,C0+.3],[CX2-.3,C1-.3]],.2,4.2,.24); C.painted(L,face('x',CX2-.55),C0+.1,C1-.1,3.45,4.1,0,.5); C.painted(L,face('z',C1-.5),LX1,CX2-.2,3.45,4.1,0,.4); for(let i=0;i<3;i++) bb(L,LX1,CX2+.4-i*.6,0,.2+i*.18,C0-.2,C1+.2,shade([186,184,178],.08)); mesh(L); C.reddoors(FX,(C0+C1)/2,2.3,2.7,{y0:.5}); } }

  // ---------- mess hall: mono-pitch roof rising to the sun, glass front, kitchen on the shaded end ----------
  { const FX=face('x',MX1), FZ=face('z',MZ1), k=(MH1-MH0)/(MX1-MX0), top=x=>MH0+(x-MX0)*k; extrude([[MX0,0],[MX1,0],[MX1,MH1],[MX0,MH0]],MZ1-MZ0,m.slab,(MZ0+MZ1)/2,root,0);
    roof([MX1+1.5,MH1+.05+1.5*k,MZ0-.7],[0,0,MZ1-MZ0+1.4],[-(MX1-MX0+2.2),-(MX1-MX0+2.2)*k,0],m.sheetZ,1.4,1.8);
    glaze(FX,MZ0+.7,MZ1-.7,1.0,MH1-1.2,13,3,{warm:.22,fr:0}); { const L=[]; for(let i=0;i<=13;i++){ const s=MZ0+.7+i*(MZ1-MZ0-1.4)/13,w=i%3?.07:.14; FX.bb(L,s-w,s+w,1.0,MH1-1.2,.05,.36,shade(RD,.12)); } [1.0,3.5,6.0,MH1-1.2].forEach(y=>FX.bb(L,MZ0+.6,MZ1-.6,y-.1,y+.1,.05,.38,shade(RD,.12))); mesh(L); C.hsign(FX,MZ1-2.7,6.7,'餐厅',{size:1.8}); } { const L=[]; FX.bb(L,MZ0,MZ1,0,1.0,0,.35,[176,174,168]); mesh(L); } C.wall(FX,MZ0+.1,MZ1-.1,MH1-1.0,MH1-.05,'render');
    posts(FX,[MZ0+.3,MZ0+4.3,(MZ0+MZ1)/2+2,MZ1-.3],0,MH1,.2,.45); trim(FX,MZ0,MZ1,MH1-.55,.5);
    // double doors with a small canopy, team trim on the canopy edge
    { const zc=(MZ0+MZ1)/2-1,L=[],Q=[]; FX.bb(L,zc-1.4,zc+1.4,.05,3.1,0,.3,W); C.reddoors(FX,zc,2.4,2.8,{y0:.1}); C.pent(FX,zc-2.2,zc+2.2,3.5,1.7,{h:.8,cols:C.GREEN_TILE,tw:.7}); FX.bb(L,zc-1.8,zc+1.8,0,.22,0,1.8,[188,186,180]); lamp(L,Q,FX,zc-2.6,4.0); lamp(L,Q,FX,zc+2.6,4.0); mesh(L); mesh(Q,m.sign); }
    // shaded end: kitchen door, louvres, high window band
    const hz=[[MX0+1.2,MX1-1.2,4.0,5.4],[6.2,8.4,0,3.0],[1.0,3.6,1.6,3.4]]; C.wall(FZ,MX0+.1,MX1-.1,.05,MH1-.05,'greybrick',{top:x=>top(x)-.05,holes:hz}); glaze(FZ,MX0+1.2,MX1-1.2,4.1,5.3,10,1,{warm:.35}); trim(FZ,MX0,MX1,3.6,.45);
    { const L=[]; FZ.bb(L,6.2,8.4,.05,2.9,0,.2,W); FZ.bb(L,6.4,8.2,.1,2.8,.1,.3,[150,156,152]); FZ.bb(L,5.8,8.8,3.05,3.3,0,1.4,DK); for(let i=0;i<6;i++) FZ.bb(L,1.0,3.6,1.7+i*.28,1.84+i*.28,.05,.32,[112,120,124]); FZ.bb(L,1.0,3.6,1.6,3.4,0,.04,[20,20,20]); mesh(L); }
    C.wall(flip(face('z',MZ0)),MX0+.1,MX1-.1,.05,MH1-.05,'greybrick',{top:x=>top(x)-.05}); C.wall(flip(face('x',MX0)),MZ0+.1,MZ1-.1,.05,MH0-.05,'greybrick');
    // fascia on the high eave, kitchen flues and roof units, skylight cells
    { const L=[]; bb(L,MX1+1.35,MX1+1.6,MH1-.3+1.5*k,MH1+.35+1.5*k,MZ0-.75,MZ1+.75,W); [MZ0+.4,MZ1-.4].forEach(z=>pipe(L,[[MX1+1.45,MH1+1.6*k-.3,z],[MX1+.4,MH1-.6,z],[MX1+.4,.2,z]],.12,W)); mesh(L);
      const S=[],q=Math.atan(k); for(let i=0;i<3;i++) for(let j=0;j<6;j++) S.push([at(GEO(1.0,.14,.8),MX0+3+i*1.15,top(MX0+3+i*1.15)+.45,MZ0+3+j*1.0+(j>2?3.4:0),0,0,q),shade([70,104,118],.35)]); mesh(S,m.pane); }
    [[0.6,12.4,7.2],[2.2,12.4,7.6]].forEach(([x,z,h])=>stack(x,z,h+2.5,.45,{y0:top(x)-.2,band:0,q:[196,200,202]})); unit(6.6,top(6.6)+.1,6.2,2.4,1.2,2.4,1); { const L=[]; bb(L,5.3,7.9,top(5.3)-.2,top(6.6)+.15,4.9,7.5,[150,150,146]); mesh(L); } }

  // ---------- vehicle bay: two doors to the sun, one open with a truck inside ----------
  { const FX=face('x',VX1), FZ=face('z',VZ1); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.4,VE,m.slab);
    block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.4,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const L=[]; for(let i=0;i<3;i++) bb(L,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.6,VE-1.4,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(L,m.sign); }
    shutter(FX,DOOR1[0],DOOR1[1],.1,4.9,[146,160,150]); shutter(FX,DOOR2[0],DOOR2[1],4.0,4.9,[146,160,150]); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(FX,a-.6,a,0,5.0,0,.6,1); hazard(FX,b,b+.6,0,5.0,0,.6,1); FX.bx(a-.8,b+.8,4.9,5.5,0,.9,m.steel); });
    C.wall(FX,VZ0+.1,VZ1-.1,.05,VE,'greybrick',{holes:[[DOOR1[0]-.7,DOOR1[1]+.7,0,5.6],[DOOR2[0]-.7,DOOR2[1]+.7,0,5.6]]});
    C.wall(FZ,VX0+.1,VX1-.1,.05,VE,'greybrick',{holes:[[9.2,14.8,3.9,6.0],[8.4,10.4,0,2.9]]}); C.latwin(FZ,9.4,14.6,4.1,5.8,{nx:5,ny:1,warm:.2});
    { const L=[],Q=[]; FZ.bb(L,8.6,10.2,.05,2.7,0,.3,W); FZ.bb(L,8.75,10.05,.1,2.55,.15,.38,C.RED[2]); FZ.bb(L,8.2,10.6,2.9,3.1,0,1.2,DK); lamp(L,Q,FZ,12.2,3.6); lamp(L,Q,FX,(DOOR1[1]+DOOR2[0])/2,5.7); mesh(L); mesh(Q,m.sign); }
    const y=C.tileroof(RF.bay).top; unit(10.6,y,-4.4,2.2,1.2,2.4,1); { const S=[]; for(let i=0;i<2;i++) for(let j=0;j<4;j++) bb(S,12.8+i*1.3,13.9+i*1.3,y,y+.35,-5.6+j*1.6,-4.4+j*1.6,shade([86,122,134],.3)); mesh(S,m.pane); }
    { const L=[]; for(let i=0;i<9;i++) bb(L,VX1,VX1+.9,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([150,146,136],.3)); mesh(L); }
    truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[88,104,70],'tarp'); }

  // ---------- watch tower: four steel legs, switchback stairs, glazed cab with a walkway ----------
  { const L=[],G=STEEL[0],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)], CN4=[[1,1],[1,-1],[-1,-1],[-1,1]];
    CN4.forEach(([i,j])=>{ L.push([bg(leg(i,j,0),leg(i,j,1),.22,.2,8),G]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[176,174,168]); });
    const lv=[0,.25,.5,.75,1]; for(let k=0;k<4;k++) for(let e=0;e<4;e++){ const [i,j]=CN4[e],[p,q]=CN4[(e+1)%4]; L.push([bg(leg(i,j,lv[k]),leg(p,q,lv[k+1]),.08,.08,4),STEEL[1]],[bg(leg(p,q,lv[k]),leg(i,j,lv[k+1]),.08,.08,4),STEEL[1]]); if(k) L.push([bg(leg(i,j,lv[k]),leg(p,q,lv[k]),.11,.11,4),G]); }
    mesh(L,m.beam);
    // switchback stair inside the legs, landings at each turn
    { const S=[],Gv=[176,182,186],n=8,h=TC/n; for(let f=0;f<n;f++){ const x=TX+(f%2?.55:-.55),a=f%2?TZ+1.1:TZ-1.1,b=-a+2*TZ; for(let k=0;k<8;k++){ const z=a+(b-a)*(k+.5)/8; S.push([at(GEO(.9,.08,.36),x,f*h+(k+.5)*h/8,z),Gv]); } S.push([at(GEO(2.0,.12,.9),TX,(f+1)*h,b+(b>a?.45:-.45)),Gv]); S.push([bg([x+(f%2?.45:-.45),f*h+1,a],[x+(f%2?.45:-.45),(f+1)*h+1,b],.04,.04,4),YEL]); S.push([bg([TX,(f+1)*h,b+(b>a?.9:-.9)],[TX,(f+1)*h-h,b+(b>a?.9:-.9)],.06,.06,4),Gv]); } mesh(S); }
    // cab: walkway deck, wainscot, glass all round, roof with overhang
    { const D=[],Y0=TC; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(D,TX-3.3+i*1.1+.03,TX-2.2+i*1.1-.03,Y0-.35,Y0,TZ-3.3+j*1.1+.03,TZ-2.2+j*1.1-.03,shade([150,154,156],.25)); bb(D,TX-3.4,TX+3.4,Y0-.6,Y0-.35,TZ-3.4,TZ+3.4,DK); mesh(D); block(TX-2.2,TX+2.2,TZ-2.2,TZ+2.2,Y0,Y0+TCH,m.black);
      const c=TX,e=TZ,F=[face('x',c+2.2),face('z',e+2.2),flip(face('x',c-2.2)),flip(face('z',e-2.2))]; F.forEach((f,k)=>{ const s0=k%2?c-2.2:e-2.2,s1=k%2?c+2.2:e+2.2; C.wall(f,s0+.05,s1-.05,Y0,Y0+1.1,'render',{tw:.9,th:1.1}); C.latwin(f,s0+.1,s1-.1,Y0+1.2,Y0+TCH-.25,{nx:4,ny:1,warm:.25}); const P=[]; f.bb(P,s0-.05,s1+.05,Y0+1.05,Y0+1.25,0,.3,W); [s0+.05,s1-.15].forEach(s=>f.bb(P,s,s+.1,Y0,Y0+TCH,0,.3,shade(RD,.1))); mesh(P); });
      const cabTop=C.tileroof({...RF.cab,beasts:1}).top;
      const Rl=[]; [[-3.3,3.3,3.3,3.3],[3.3,3.3,-3.3,3.3],[-3.3,3.3,-3.3,-3.3],[-3.3,-3.3,-3.3,3.3]].forEach(([a,b,p,q])=>{ [.55,1.1].forEach(h=>Rl.push([bg([c+a,Y0+h,e+p],[c+b,Y0+h,e+q],.05,.05,4),YEL])); for(let t=0;t<=3;t++) Rl.push([bg([c+a+(b-a)*t/3,Y0,e+p+(q-p)*t/3],[c+a+(b-a)*t/3,Y0+1.1,e+p+(q-p)*t/3],.05,.05,4),YEL]); }); mesh(Rl);
      // searchlight, siren, radio mast with a warning light
      const yr=cabTop,Q=[]; c8(Q,c+3.0,Y0,e+3.0,.3,1.2,DK); Q.push([at(cy(.4,.5,.8,12),c+3.0,Y0+1.6,e+3.0,PI/2,0,0),[60,66,70]]); Q.push([bg([c-1.6,yr-1.9,e],[c-1.6,yr+3.6,e],.1,.06,6),[196,204,208]]); [1.6,2.8].forEach(h=>Q.push([bg([c-2.2,yr+h,e],[c-1.0,yr+h,e],.04,.04,4),DK])); mesh(Q); add(cy(.36,.36,.12,12),m.lamp,c+3.0,Y0+1.6,e+3.44).rotation.x=PI/2; add(new THREE.SphereGeometry(.2,8,6),m.lamp,c-1.6,yr+3.7,e); } }

  // ---------- courtyard flag and obstacle course on the sunny side of the mess hall ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  { const L=[],Gv=[176,182,186],WD=[[186,140,88],[168,124,76],[200,156,100]];
    // climbing wall: timber boards between steel posts, a platform behind
    [3.6,7.0].forEach(z=>L.push([bg([16.0,0,z],[16.0,3.6,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,15.85,16.05,.2+i*.48,.64+i*.48,3.7,6.9,shade(pick(WD),.2)); bb(L,16.05,17.0,2.3,2.45,3.6,7.0,Gv); [3.6,7.0].forEach(z=>L.push([bg([16.95,0,z],[16.95,2.4,z],.08,.08,4),Gv]));
    // cargo net frame
    [8.6,13.8].forEach(z=>[13.4,16.6].forEach(x=>L.push([bg([x,0,z],[x,4.4,z],.13,.13,6),Gv]))); [13.4,16.6].forEach(x=>L.push([bg([x,4.4,8.6],[x,4.4,13.8],.12,.12,6),Gv])); [8.6,13.8].forEach(z=>L.push([bg([13.4,4.4,z],[16.6,4.4,z],.12,.12,6),Gv]));
    for(let i=0;i<=6;i++) L.push([bg([15.0,4.3,8.8+i*.82],[15.0,.2,8.8+i*.82],.04,.04,3),[150,130,90]]); for(let j=0;j<6;j++) L.push([bg([15.0,.5+j*.7,8.8],[15.0,.5+j*.7,13.6],.04,.04,3),[150,130,90]]);
    // monkey bars and a balance beam
    [[12.3,4.2],[12.3,7.2]].forEach(([x,z])=>[x,x+1.3].forEach(xx=>L.push([bg([xx,0,z],[xx,2.6,z],.08,.08,4),Gv]))); [12.3,13.6].forEach(x=>L.push([bg([x,2.6,4.2],[x,2.6,7.2],.07,.07,4),Gv])); for(let i=0;i<7;i++) L.push([bg([12.3,2.6,4.4+i*.44],[13.6,2.6,4.4+i*.44],.04,.04,4),YEL]);
    bb(L,11.9,12.2,.6,.82,8.4,14.2,shade(WD[0],.2)); [8.6,11.3,14.0].forEach(z=>bb(L,11.95,12.15,0,.6,z-.1,z+.1,Gv));
    mesh(L); }

  // ---------- finish: downpipes, lamps, corner trims ----------
  { const L=[],Q=[]; pipe(L,[[AX1+.3,AE-.2,-1.4],[AX1+.3,.2,-1.4]],.13,W); pipe(L,[[AX1+.3,AE-.2,AZ1-.3],[AX1+.3,.2,AZ1-.3]],.13,W); pipe(L,[[BX1+.3,BE-.2,BZ1+.3],[BX1+.3,.2,BZ1+.3]],.13,W); pipe(L,[[VX1+.3,VE,VZ1-.3],[VX1+.3,.2,VZ1-.3]],.13,W);
    [[face('x',AX1),[-1.6,AZ1-.2]],[face('z',AZ1),[AX0+.2,AX1-.2]],[face('z',BZ1),[BX1-.2]]].forEach(([F,S])=>S.forEach(s=>F.bb(L,s-.18,s+.18,P0,F.p===BZ1?BE:AE,.32,.52,W)));
    [-5.5,9.5].forEach(z=>lamp(L,Q,face('x',AX1),z,P0+FL-.5)); mesh(L); mesh(Q,m.sign);
    const P=[]; drum(P,13.4,VZ1+.8,[86,112,66]); drum(P,14.8,VZ1+.8,[86,112,66]); drum(P,14.1,VZ1+2.0,RED); mesh(P); }
  tufts([[-1.2,1.6],[5.6,-5.6],[16.6,-8.8],[11.6,15.2],[-6.6,14.4]]);
},

// 1: slabs poured, first columns and the tower footings, panels and steel on site
build1(H){
  const C=CN(H), {m,block,steelframe,siteboard,mesh,bb,bg,shade,pick,PRIMER,YEL,STEEL}=H, CONC=C.RENDER; const G=[[150,148,142],[162,160,154]];
  block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.6,m.slab);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:3,nz:7,floors:5,upto:.2,brace:0,cols:G}); steelframe(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,BE,{nx:4,nz:2,floors:4,upto:.12,brace:0,cols:G});
  const L=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>{ bb(L,TX+i*TB-.6,TX+i*TB+.6,0,.6,TZ+j*TB-.6,TZ+j*TB+.6,[176,174,168]); L.push([bg([TX+i*TB,.5,TZ+j*TB],[TX+i*(TB-.12),3.2,TZ+j*(TB-.12)],.22,.2,8),STEEL[0]]); });
  for(let k=0;k<5;k++) for(let i=0;i<3;i++) bb(L,2+i*2.45,4.3+i*2.45,.05+k*.32,.33+k*.32,6,7.5,shade(pick(CONC),.15)); for(let i=0;i<6;i++) bb(L,4,11,.4+(i>>1)*.36,.72+(i>>1)*.36,9+(i%2)*.6,9.45+(i%2)*.6,shade(PRIMER[0],.3));
  // pallets of roof tile and red columns for the porch waiting
  [[13.2,8],[15.6,8]].forEach(([x,z])=>{ bb(L,x-1,x+1,0,.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.2+j*.42,.58+j*.42,z-.95,z+.95,shade(pick(C.GREEN_TILE),.25)); }); for(let i=0;i<3;i++) L.push([H.at(H.cy(.24,.24,3.8,10),1.2,.26,-5.6+i*.6,0,0,Math.PI/2),shade(C.RED[0],.15)]);
  for(let i=0;i<8;i++) L.push([bg([8.5,.5,12.5+i*.25],[15.5,.5,12.5+i*.25],.05,.05,4),[120,84,60]]); [[MX1-.3,MZ0+.3],[MX1-.3,MZ1-.3],[VX1-.3,VZ0+.3],[VX1-.3,VZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(16.6,4.5,0);
},

// 2: both dorm frames up with their floor slabs, mess hall and bay frames, tower legs to the top, scaffold on the lit face
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,mesh,bb,PRIMER}=H, C=CN(H), RF=roofs(C), G=[[150,148,142],[162,160,154]];
  block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.6,m.slab);
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:3,nz:7,floors:5,brace:0,cols:G}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BE,{nx:4,nz:2,floors:4,brace:0,cols:G}); steelframe(LX0+.2,LX1-.2,LZ0+.2,LZ1-.2,LE,{nx:2,nz:2,floors:2,brace:0,cols:G});
  for(let f=1;f<=5;f++) block(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,P0+f*FL-.45,P0+f*FL-.15,m.slab); for(let f=1;f<=4;f++) block(BX0+.2,BX1-.2,BZ0+.2,BZ1-.2,P0+f*FL-.45,P0+f*FL-.15,m.slab);
  C.wall(face('x',AX1),-1.4,AZ1-.1,.6,P0+FL,'greybrick'); C.wall(face('z',AZ1),AX0+.1,AX1-.1,.6,P0+FL,'greybrick'); C.wall(face('z',AZ1),AX0+.1,AX1-.1,P0+FL,P0+2*FL,'render'); C.wall(face('z',BZ1),BX0+.1,BX1-.1,.6,P0+FL,'greybrick');
  plates(H); C.roofframe(RF.a); C.roofframe({...RF.b,deck:0}); C.roofframe({...RF.bay,deck:0}); C.roofframe(RF.porch); C.pillars([[CX2-.3,C0+.3],[CX2-.3,C1-.3]],0,4.2,.24);
  // mess hall: sloping primer portal frames; vehicle bay frame
  { const L=[],k=(MH1-MH0)/(MX1-MX0); for(let i=0;i<5;i++){ const z=MZ0+.3+i*(MZ1-MZ0-.6)/4; bb(L,MX0+.1,MX0+.5,.4,MH0,z-.2,z+.2,PRIMER[0]); bb(L,MX1-.5,MX1-.1,.4,MH1,z-.2,z+.2,PRIMER[1]); L.push([H.bg([MX0+.1,MH0-.2,z],[MX1-.1,MH1-.2,z],.25,.25,4),PRIMER[2]]); } [MZ0+.3,MZ1-.3].forEach(z=>bb(L,MX0+.1,MX1-.1,MH0-.4,MH0-.1,z-.15,z+.15,PRIMER[0])); mesh(L); }
  steelframe(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,VE,{nx:2,nz:2,floors:1,cols:PRIMER});
  const L=[]; towerFrame(H,L,1); mesh(L,m.beam); scaffold(face('x',AX1),-1.4,AZ1,AE-2); siteboard(16.6,4.5,0);
},

// 3: dorms closed in except the top floor of A, mess hall half glazed and half roofed, bay doors not hung, tower cab framed but not glazed
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,glaze,posts,flat,roof,mesh,bb,trim,extrude,root}=H, C=CN(H), RF=roofs(C), flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  const top4=P0+4*FL;
  block(AX0,AX1,AZ0,AZ1,0,top4,m.slab); steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:3,nz:7,floors:5,brace:0,cols:[[150,148,142],[162,160,154]]}); block(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,AE-.3,AE,m.slab);
  dorm(C,face('x',AX1),AZ0+.1,AZ1-.1,top4); dorm(C,face('z',AZ1),AX0+.1,AX1-.1,top4); dorm(C,flip(face('x',AX0)),AZ0+.1,AZ1-.1,AE); dorm(C,flip(face('z',AZ0)),AX0+.1,AX1-.1,AE); plates(H); C.roofframe({...RF.a,part:.5});
  // stair core shell without its roof
  block(AX1,AX1+.9,CORE-1.5,CORE+1.5,0,AE,m.slab); C.wall(face('x',AX1+.9),CORE-1.45,CORE+1.45,.05,AE-.05,'greybrick',{holes:[[CORE-.8,CORE+.8,P0+.9,AE-1.3]]}); face('x',AX1+.9).bx(CORE-.8,CORE+.8,P0+.9,AE-1.3,0,.05,m.black); C.wall(face('z',CORE+1.5),AX1,AX1+.9,.05,AE-.05,'greybrick');
  { const B=[]; for(let f=0;f<4;f++) DAZ.forEach(z=>face('x',AX1).bb(B,z-.75,z+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); for(let f=0;f<4;f++) [-10.6,-8.6].forEach(x=>face('z',AZ1).bb(B,x-.75,x+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); mesh(B); }
  scaffold(face('x',AX1),-6,AZ1,AE-1.5);
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); dorm(C,face('z',BZ1),BX0+.1,BX1-.1,BE); dorm(C,face('x',BX1),BZ0+.1,BZ1-.1,BE); C.tileroof(RF.b);
  { const B=[]; for(let f=0;f<4;f++){ DBX.forEach(x=>face('z',BZ1).bb(B,x-.75,x+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); DBZ.forEach(z=>face('x',BX1).bb(B,z-.75,z+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); } mesh(B); }
  // lobby: frame up, glass in on the lit face only
  block(LX0+.2,LX1-.4,LZ0+.2,LZ1-.4,0,LE-.3,m.inC); steelframe(LX0,LX1,LZ0,LZ1,LE,{nx:2,nz:2,floors:2,brace:0,cols:[[120,126,130]]}); glaze(face('x',LX1),LZ0+.3,LZ1-.3,.3,LE-.6,5,4,{warm:.3,fr:0}); C.roofframe({...RF.porch,part:.4}); C.pillars([[CX2-.3,C0+.3],[CX2-.3,C1-.3]],0,4.2,.24);
  // mess hall: walls up, front glazed on one half, roof sheeted on the low half only, purlins showing over the rest
  { const k=(MH1-MH0)/(MX1-MX0), FX=face('x',MX1); extrude([[MX0,0],[MX1-.6,0],[MX1-.6,MH1-.3],[MX0,MH0]],MZ1-MZ0,m.inC,(MZ0+MZ1)/2,root,0); C.wall(face('z',MZ1),MX0+.1,MX1-.1,.05,MH1-.05,'greybrick',{top:x=>MH0+(x-MX0)*k-.05});
    glaze(FX,MZ0+.7,9.0,1.0,MH1-1.2,6,3,{warm:.22}); posts(FX,[MZ0+.3,MZ0+4.3,9.3,12.3,MZ1-.3],0,MH1,.2,.45); { const L=[]; FX.bb(L,MZ0,MZ1,0,1.0,0,.35,[176,174,168]); FX.bb(L,MZ0,MZ1,MH1-.6,MH1,0,.4,[168,84,52]); mesh(L); }
    roof([4.5,MH0+6.5*k+.05,MZ0-.7],[0,0,MZ1-MZ0+1.4],[-7.2,-7.2*k,0],m.sheetZ,1.4,1.8); const L=[]; for(let i=0;i<5;i++){ const x=5.2+i*1.3; bb(L,x-.12,x+.12,MH0+(x-MX0)*k,MH0+(x-MX0)*k+.3,MZ0,MZ1,[168,84,52]); } mesh(L); }
  // vehicle bay closed, doors not yet hung
  block(VX0,VX1-.8,VZ0,VZ1,0,VE,m.slab); block(VX1-.8,VX1,VZ0,VZ1,4.9,VE,m.slab); [[VZ0,DOOR1[0]],[DOOR1[1],DOOR2[0]],[DOOR2[1],VZ1]].forEach(([a,b])=>block(VX1-.8,VX1,a,b,0,4.9,m.slab));
  C.wall(face('x',VX1),VZ0+.1,VZ1-.1,.05,VE,'greybrick',{holes:[[DOOR1[0],DOOR1[1],0,4.9],[DOOR2[0],DOOR2[1],0,4.9]]}); C.wall(face('z',VZ1),VX0+.1,VX1-.1,.05,VE,'greybrick'); C.roofframe({...RF.bay,part:.55}); [DOOR1,DOOR2].forEach(([a,b])=>block(VX1-.85,VX1-.8,a,b,0,4.9,m.inC));
  // tower: legs and bracing done, cab floor, wainscot and posts, no glass or roof
  { const L=[]; towerFrame(H,L,1); [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>bb(L,TX+i*2.2-.12,TX+i*2.2+.12,TC,TC+TCH,TZ+j*2.2-.12,TZ+j*2.2+.12,[60,66,70])); bb(L,TX-3.4,TX+3.4,TC-.6,TC,TZ-3.4,TZ+3.4,[150,154,156]); bb(L,TX-2.3,TX+2.3,TC+TCH-.2,TC+TCH,TZ-2.3,TZ+2.3,[60,66,70]); mesh(L,m.beam);
    block(TX-2.2,TX+2.2,TZ-2.2,TZ+2.2,TC,TC+1.1,m.inC); [face('x',TX+2.2),face('z',TZ+2.2)].forEach((f,k)=>C.wall(f,(k?TX:TZ)-2.15,(k?TX:TZ)+2.15,TC,TC+1.1,'render',{tw:.9,th:1.1})); C.roofframe(RF.cab); }
  siteboard(16.6,4.5,0);
},

// 1: hit hard: roofs gone, dorm walls ragged and burnt with empty window holes, the watch tower snapped, its top across the vehicle bay
destroyed1(H){
  const {m,face,block,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick}=H, C=CN(H), RF=roofs(C), BR=[[96,98,96],[78,80,80],[112,112,108],[62,60,58]], RB=[[132,127,118],[116,111,102],[102,96,88],[122,117,108],[88,82,75]], flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), BC=[[84,70,62],[70,60,54]];
  scorch(AX0,VX1,AZ0,MZ1); block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab);
  steelframe(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,AE,{nx:3,nz:7,floors:5,upto:.62,brace:0,cols:BC});
  // ragged walls, then black holes where the room windows were, below each wall's broken top
  const hA=s=>s<-4?13.5:s<5?11.5-Math.abs(s)*.4:s<8.6?6.2:13-Math.abs(s-11)*1.2, hAz=s=>10-Math.abs(s+12)*.5, hB=s=>8.2-Math.abs(s-1)*.45, hBx=s=>8.4-Math.abs(s+12)*.4;
  broken(face('x',AX1),AZ0,AZ1,hA,{cols:RB}); broken(face('z',AZ1),AX0,AX1,hAz,{cols:RB}); broken(flip(face('x',AX0)),AZ0,AZ1,s=>12.5-Math.abs(s)*.15,{cols:RB}); broken(flip(face('z',AZ0)),AX0,AX1,s=>12,{cols:RB});
  broken(face('z',BZ1),BX0,BX1,hB,{cols:RB}); broken(face('x',BX1),BZ0,BZ1,hBx,{cols:RB}); broken(flip(face('z',BZ0)),BX0,BX1,s=>8,{cols:RB});
  { const B=[],hole=(F,S,hf,n)=>S.forEach(s=>{ for(let f=0;f<n;f++) if(wy(f)+1.4<hf(s)) F.bb(B,s-.75,s+.75,wy(f)-.8,wy(f)+.8,0,.06,[16,14,12]); }); hole(face('x',AX1),DAZ.filter(z=>z>-1.6),hA,5); hole(face('z',AZ1),[-10.6,-8.6],hAz,5); hole(face('z',BZ1),DBX,hB,4); hole(face('x',BX1),DBZ,hBx,4); mesh(B); }
  broken(face('x',MX1),MZ0,MZ1,s=>s<8?4.2:1.6,{cols:BR}); broken(face('z',MZ1),MX0,MX1,s=>3.8+Math.sin(s)*1.2,{cols:BR}); broken(face('x',VX1),VZ0,VZ1,s=>s<-3?5.2:2.4,{cols:BR}); broken(face('z',VZ1),VX0,VX1,s=>4.4,{cols:BR});
  trim(face('x',AX1),-16.4,-6,10.8,.3);
  // the tile roof sagging over the burnt dormitory, half of it gone; a torn eave on the second one; tiles in the court
  C.brokenroof({...RF.a,y:12.4,h:4,sag:1.5,keep:.42,drop:12}); C.brokenroof({...RF.b,y:8.4,sag:.5,keep:.36,drop:8}); C.tilefall(-6.4,-1,-1,13,70,C.GREEN_TILE); C.tilefall(-1,7,-6.6,-3,40,C.GREEN_TILE);
  { const P=[]; P.push([bg([CX2-.3,0,C0+.3],[CX2-.3,3.9,C0+.3],.24,.24,10),[104,36,28]],[bg([CX2-.3,.3,C1],[CX2+3.2,.3,C1+1.4],.24,.24,10),[96,34,27]]); mesh(P); }
  // the tower: legs snapped near half height, the top section folded across the bay, cab lying on its side in the wreck
  { const L=[],CN4=[[1,1],[1,-1],[-1,-1],[-1,1]],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)]; CN4.forEach(([i,j],e)=>{ const h=j<0?.5:.36; L.push([bg(leg(i,j,0),leg(i,j,h),.22,.2,8),[84,82,78]]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[120,116,110]); const [p,q]=CN4[(e+1)%4]; L.push([bg(leg(i,j,0),leg(p,q,.25),.08,.08,4),[78,74,70]],[bg(leg(p,q,0),leg(i,j,.25),.08,.08,4),[78,74,70]]); });
    const A=[TX,TC*.42,TZ+1],Bp=[TX+.6,2.2,TZ+10.6]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>L.push([bg([A[0]+i*1.9,A[1]+j*.9,A[2]],[Bp[0]+i*1.7,Bp[1]+j*1.2,Bp[2]],.2,.18,8),[90,86,80]])); for(let k=0;k<5;k++){ const t=k/5,P=[A[0]+(Bp[0]-A[0])*t,A[1]+(Bp[1]-A[1])*t,A[2]+(Bp[2]-A[2])*t]; L.push([bg([P[0]-1.9,P[1]-.9,P[2]],[P[0]+1.9,P[1]+.9,P[2]+1.6],.08,.08,4),[78,74,70]]); }
    mesh(L,m.beam); const cz=TZ+12.6; block(TX-1.6,TX+2.8,cz-2,cz+2,.4,4.2,m.dark); const D=[]; bb(D,TX-2.0,TX+3.2,.4,.8,cz-2.4,cz+2.4,[70,68,64]); for(let i=0;i<4;i++) bb(D,TX+2.8,TX+2.95,1.0,3.4,cz-1.8+i*.95,cz-1.0+i*.95,shade([44,56,60],.3)); mesh(D); C.brokenroof({x0:TX-1.6,x1:TX+2.8,z0:cz-2,z1:cz+2,y:4.2,h:1.9,over:.9,lift:.8,kind:'hip',tw:.8,th:.8,cols:C.GREEN_TILE,keep:.62,sag:.5,drop:4}); }
  rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,4.2,220,{ember:.1}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.2,120,{ember:.1}); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,2.4,120,{ember:.1}); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,2.2,80);
},

// 2: low heap; the stair core stub, two bent tower legs and the cab's sheet roof show where it stood
destroyed2(H){
  const {m,face,block,broken,rubble,scorch,mesh,bb,bg}=H, C=CN(H), RF=roofs(C), flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(AX0,VX1,AZ0,MZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[MX0,MX1,MZ0,MZ1],[VX0,VX1,VZ0,VZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.25,m.rub));
  broken(flip(face('x',AX0)),AZ0,AZ1,s=>2.4); broken(flip(face('z',AZ0)),AX0,BX1,s=>2.2); broken(face('x',AX1),AZ0,AZ1,s=>1.3); broken(face('z',AZ1),AX0,AX1,s=>1.6); broken(face('z',BZ1),BX0,BX1,s=>1.1);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.4,320); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.4,170); rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,1.8,170); rubble(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,1.6,120);
  const L=[]; bb(L,AX1,AX1+.9,0,4.6,CORE-1.5,CORE+1.5,[96,92,88]); bb(L,AX1-2,AX1,0,3.4,CORE-1.5,CORE-1.1,[84,80,76]);
  [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j],k)=>{ bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[110,106,100]); if(k<2) L.push([bg([TX+i*TB,.4,TZ+j*TB],[TX+i*TB-.4,4.2,TZ+j*TB+1.4],.22,.2,8),[84,80,74]],[bg([TX+i*TB-.4,4.2,TZ+j*TB+1.4],[TX+i*TB+.6,4.6,TZ+j*TB+3.6],.2,.18,8),[84,80,74]]); });
  L.push([bg([TX-1.6,.6,TZ+4],[TX+.4,1.0,TZ+13],.2,.2,8),[90,86,80]],[bg([TX+1.6,.6,TZ+4],[TX+2.6,.9,TZ+13],.2,.2,8),[90,86,80]]); mesh(L,m.beam);
  C.brokenroof({x0:TX-1.6,x1:TX+2.8,z0:TZ+11,z1:TZ+15,y:1.3,h:1.6,over:.9,lift:.7,kind:'hip',tw:.8,th:.8,cols:C.GREEN_TILE,keep:.6,sag:.6,drop:1.3});
  C.brokenroof({x0:AX0+2,x1:AX1-.6,z0:-3,z1:9,y:1.5,h:2.6,over:.8,lift:.9,kind:'hipgable',ax:'z',cols:C.GREEN_TILE,keep:.48,sag:1.3,drop:1.5}); C.tilefall(AX0+1,AX1,-15,-4,70,C.GREEN_TILE,1.6); C.tilefall(-6,6,-6.5,2.5,60,C.GREEN_TILE); C.tilefall(-6.5,-2.5,3,13,30,C.GREEN_TILE);
}});

// wall plates that carry dorm A's roof frame
function plates(H){ const L=[],q=()=>H.shade([168,84,52],.2); [AX0+.3,AX1-.3].forEach(x=>H.bb(L,x-.25,x+.25,AE-.2,AT+.05,AZ0+.1,AZ1-.1,q())); [AZ0+.3,AZ1-.3].forEach(z=>H.bb(L,AX0+.1,AX1-.1,AE-.2,AT+.05,z-.25,z+.25,q())); H.mesh(L); }
// watch tower legs and bracing, shared by the construction stages; upto 0..1 of the cab height
function towerFrame(H,L,upto){ const {bg,bb,STEEL}=H, C=[[1,1],[1,-1],[-1,-1],[-1,1]], leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)];
  C.forEach(([i,j],e)=>{ L.push([bg(leg(i,j,0),leg(i,j,upto),.22,.2,8),STEEL[0]]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[176,174,168]); const [p,q]=C[(e+1)%4];
    for(let k=0;k<4;k++){ if((k+1)/4>upto+.01) break; L.push([bg(leg(i,j,k/4),leg(p,q,(k+1)/4),.08,.08,4),STEEL[1]],[bg(leg(p,q,k/4),leg(i,j,(k+1)/4),.08,.08,4),STEEL[1]]); if(k) L.push([bg(leg(i,j,k/4),leg(p,q,k/4),.11,.11,4),STEEL[0]]); } }); }
}
