// Chinese vehicle factory (cn-garage), 4 × 4 tiles: the same plan as `garage`. Kept: long hall with four tall numbered bays, one open with an
// 8x8 carrier inside, test track on the roof with a carrier on it, spiral ramp round the control tower, taller paint shop with filter houses
// and two stacks. Chinese: the canopy over the bays is one long tiled eave on a row of red columns, tiled copings on the parapets, stepped
// horse-head gables on the paint shop, a round tiled pavilion roof on the control cab, white panels over grey brick, red window frames and
// red roof-edge characters 汽车厂.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=16;            // assembly hall box and wall height
const BZ=[-11.25,-3.75,3.75,11.25], DW=3.2, DH=10, OPEN=2;     // vehicle bays on +X: centres, half width, door height, the open one
const RD=11;                                                // depth of the open bay
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21;               // paint shop
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=AE, TURNS=4, CORE=31;  // spiral test ramp: centre, ramp radii, top, turns, core height
const STK=[[-17.4,-9.6,29],[-14.2,-9.6,27]];              // paint shop stacks: x, z, height
const COLZ=[-14.6,-7.5,0,7.5,14.6], EY=DH+.75, ED=2.35, EH=1.15, CPX=AX1+1.75;   // red columns, bay eave: edge height, depth, rise; column line
const CABY=CORE-.55, CABR=4.0, CABH=2.3;                       // pavilion roof on the control cab: eave height, radius, rise
const APRON=17.6;                                           // edge of the bay aprons

// tiled coping on a parapet, along z ('z') or x ('x'); shared by all states
const coping=(C,al,p,a,b,y,o={})=>C.tileroof({...(al==='z'?{x0:p-.33,x1:p+.33,z0:a,z1:b}:{x0:a,x1:b,z0:p-.33,z1:p+.33}),y,h:.62,over:.42,lift:.4,flare:.05,kind:'gable',ax:al,cols:C.GREEN_TILE,tw:.8,th:.7,band:0,rs:.5,rafters:0,...o});
const gables=C=>{ const st=[[PX0-.2,PX0+3.2,PE+1.5],[PX0+3.2,PX1-3.2,PE+2.5],[PX1-3.2,PX1+.2,PE+1.5]]; C.horsehead({...C.face('z',PZ1+.38)},0,0,PE,st,{cols:C.GREEN_TILE}); C.horsehead({...C.face('z',PZ0+.32)},0,0,PE,st,{cols:C.GREEN_TILE}); };
const kit=H=>Object.assign(CN(H),{face:H.face});

registerBuilding({ id:'cn-garage', name:'Chinese Vehicle Factory', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const C=kit(H), CRED=C.RED[0];
  const {skin,CONC,CLAD,STEEL,WARM,THREE,add,extrude,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,silo,pipe,YEL,BLU,RED,drum,wheel,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)}), panels={tw:1.25,th:.62,cols:C.GREYBRICK,mt:m.any}, white={tw:1.7,th:1.2,cols:C.WHITEPANEL,mt:m.any}, shop={tw:1.7,th:1.3,cols:C.RENDER,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], OL=[[104,116,74],[96,108,68],[112,124,80]];
  const FX=face('x',AX1), FZ=face('z',AZ1);

  // ---------- assembly hall: solid core, the open bay carved out as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW];
    block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC);
    { const L=[]; for(let i=0;i<4;i++) bb(L,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(L,m.sign); skin(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,{cols:CLAD.map(q=>q.map(v=>v*.8)),mt:m.any}); const Q=[]; for(let i=0;i<5;i++) bb(Q,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(Q,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,[120,128,122]); bb(Q,AX1-RD+.4,AX1-RD+1.4,.2,4.4,b-2.4,b-.4,[176,180,176]); mesh(Q,m.inS); } }
  const y=flat(AX0,AX1,AZ0,AZ1,AE,{p:1.1}); coping(C,'z',AX1,AZ0-.3,AZ1+.3,AE+1.1); coping(C,'x',AZ1,AX0-.3,AX1-.4,AE+1.1); coping(C,'x',AZ0,AX0-.3,HX-2.2,AE+1.1); coping(C,'z',AX0,PZ1+.6,AZ1-.4,AE+1.1);

  // +X face: pilasters of stacked precast units, closed shutters, the open bay, a ribbon window above
  { const L=[]; [-15,-7.5,0,7.5,15].forEach(z=>{ for(let j=0;j<10;j++) FX.bb(L,z-.75,z+.75,j*1.6+.03,(j+1)*1.6,0,.8,shade(pick(C.WHITEPANEL),.16)); }); mesh(L);
    BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); FX.bx(a-.6,b+.6,DH,DH+.7,0,.9,m.steel);
      if(i===OPEN) shutter(FX,a,b,DH-1.4,DH,[124,142,132]); else shutter(FX,a,b,.1,DH,[124,142,132]);
      // bay number: white digit on a red plate
      const S=[]; FX.bb(S,z-1.0,z+1.0,DH+2.05,DH+3.65,.1,.3,CRED); mesh(S); const T=[],k=DH+2.15,d=(s0,s1,y0,y1)=>FX.bb(T,z-s1,z-s0,k+y0,k+y1,.3,.38,[240,244,244]);
      [[()=>d(-.08,.08,0,1.4)],[()=>{d(-.4,.4,1.2,1.4);d(.25,.4,.7,1.4);d(-.4,.4,.6,.8);d(-.4,-.25,0,.7);d(-.4,.4,0,.2);}],[()=>{d(-.4,.4,1.2,1.4);d(.25,.4,0,1.4);d(-.3,.4,.6,.8);d(-.4,.4,0,.2);}],[()=>{d(-.4,-.25,.6,1.4);d(.2,.36,0,1.4);d(-.4,.4,.6,.8);}]][3-i][0](); mesh(T); });
    skin(FX,AZ0+.1,AZ1-.1,DH+.7,AE-.1,{...white,holes:BZ.map(z=>[z-1.05,z+1.05,DH+2.0,DH+3.7]).concat([[AZ0+.8,AZ1-.8,13.8,15.5]])}); glaze(FX,AZ0+.9,AZ1-.9,13.9,15.4,22,1,{warm:.15,fr:0}); ribbon(FX,AZ0+.9,AZ1-.9,13.9,15.4,11);
    // one long tiled eave over the bays on red columns, painted beam under it, the plant's name on the roof edge
    C.pent(FX,AZ0-.4,AZ1+.4,EY,ED,{h:EH,cols:C.GREEN_TILE,tw:.95,th:.9,band:1,lift:.55}); C.pillars(COLZ.map(z=>[CPX,z]),0,EY-.1,.42); const Lp=[]; C.painted(Lp,face('x',CPX-.35),AZ0+.2,AZ1-.2,EY-1.15,EY-.35,0,.7); mesh(Lp);
    C.roofsign(FX,7.6,AE+1.5,'汽车厂',{size:2.7,back:.1}); }
  // +Z end: plinth, office ribbon, staff entrance, sign with the carrier silhouette
  { const Wn=[[AX0+.8,AX1-.8,13.8,15.5],[AX0+.8,4.4,3.4,6.6],[AX0+.8,4.4,8.6,10.8],[-2.4,.2,0,3.2],[6,11.8,6.1,10.9]];
    skin(FZ,AX0+.1,AX1-.1,2.25,AE-.1,{...white,holes:Wn}); skin(FZ,AX0+.1,AX1-.1,.05,2.2,{...panels,holes:[[-2.4,.2,0,3.2]]});
    glaze(FZ,AX0+.9,AX1-.9,13.9,15.4,16,1,{warm:.15,fr:0}); ribbon(FZ,AX0+.9,AX1-.9,13.9,15.4,8); C.latwin(FZ,AX0+.9,4.3,3.5,6.5,{nx:10,ny:2,warm:.3}); C.latwin(FZ,AX0+.9,4.3,8.7,10.7,{nx:10,ny:1,warm:.2}); posts(FZ,[AX0+.3,AX1-.3],0,AE,.3,.5); trim(FZ,AX0,AX1,DH+3.3,.62);
    const L=[],Q=[]; C.reddoors(FZ,-1.1,1.9,2.8); C.pent(FZ,-2.9,.7,3.35,1.3,{h:.6,cols:C.GREEN_TILE,tw:.7}); FZ.bb(L,-2.6,.4,0,.14,0,1.3,[190,190,184]);
    [AX0+1.2,4.6].forEach(s=>{ FZ.bb(L,s-.4,s+.4,7.2,7.5,0,.9,DK); FZ.bb(Q,s-.32,s+.32,7.08,7.2,.12,.84,LT); }); FZ.bb(L,AX0+.6,4.6,3.1,3.35,0,.55,W); FZ.bb(L,AX0+.6,4.6,6.6,6.85,0,.5,W); FZ.bb(L,AX0+.6,4.6,8.3,8.55,0,.55,W); FZ.bb(L,AX0+.6,4.6,10.8,11.05,0,.5,W);
    // sign: pale 8x8 carrier on a dark board
    const c=8.9,sy=8.5; FZ.bx(c-2.9,c+2.9,sy-1.9,sy+1.9,.05,.3,m.black); const G=[]; FZ.bb(G,c-2.3,c+2.0,sy-.4,sy+.5,.32,.46,[150,144,128]); FZ.bb(G,c-1.6,c+1.3,sy+.5,sy+.85,.32,.46,[150,144,128]); FZ.bb(G,c-.6,c+.3,sy+.85,sy+1.25,.32,.46,[150,144,128]); FZ.bb(G,c+.3,c+2.2,sy+1.0,sy+1.12,.32,.46,[150,144,128]); [-1.7,-.8,.4,1.3].forEach(o=>FZ.bb(G,c+o-.32,c+o+.32,sy-1.1,sy-.45,.32,.46,[150,144,128])); mesh(G,m.sign);
    mesh(L); mesh(Q,m.sign); }
  // shaded walls
  skin(flip(face('z',AZ0)),AX0+.1,AX1-.1,.05,AE-.1,white); skin(flip(face('x',AX0)),PZ1+.1,AZ1-.1,.05,AE-.1,white); skin(flip(face('x',AX0)),AZ0+.1,PZ0-.1,.05,AE-.1,white);

  // ---------- roof test track: dark asphalt ring inside the parapet, kerbs at the bends, skylights in the middle ----------
  { const L=[],w=3.4,a0=AX0+.6,a1=AX1-.6,c0=AZ0+.6,c1=AZ1-.6; const tile=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/2.4)),nz=Math.max(1,Math.round((z1-z0)/2.4)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+(x1-x0)*i/nx+.03,x0+(x1-x0)*(i+1)/nx-.03,y,y+.14,z0+(z1-z0)*j/nz+.03,z0+(z1-z0)*(j+1)/nz-.03,shade([64,66,70],.18)); };
    tile(a0,a1,c0,c0+w); tile(a0,a1,c1-w,c1); tile(a0,a0+w,c0+w,c1-w); tile(a1-w,a1,c0+w,c1-w); mesh(L);
    const K=[]; [[a0+w,c0+w],[a1-w,c0+w],[a0+w,c1-w],[a1-w,c1-w]].forEach(([x,z])=>{ for(let i=0;i<6;i++){ bb(K,x-.2,x+.2,y,y+.32,z+(z<0?1:-1)*(i*.7)-.32,z+(z<0?1:-1)*(i*.7)+.32,i%2?[236,236,230]:[198,48,34]); bb(K,x+(x<0?1:-1)*(i*.7)-.32,x+(x<0?1:-1)*(i*.7)+.32,y,y+.32,z-.2,z+.2,i%2?[198,48,34]:[236,236,230]); } });
    for(let i=0;i<9;i++) bb(K,AX1-.6-w/2-.08,AX1-.6-w/2+.08,y+.14,y+.17,c0+w+1+i*2.3,c0+w+2.2+i*2.3,[236,236,230]); for(let i=0;i<6;i++) bb(K,a0+w+.6+i*2.3,a0+w+1.8+i*2.3,y+.14,y+.17,c1-w/2-.08,c1-w/2+.08,[236,236,230]); mesh(K);
    // centre island: skylights and plant
    const S=[]; for(let r=0;r<3;r++) for(let i=0;i<8;i++){ const x=a0+w+1.4+r*3.6,z=c0+w+1.4+i*2.6; bb(S,x-1.1,x+1.1,y,y+.5,z-.95,z+.95,[150,152,150]); bb(S,x-.95,x+.95,y+.5,y+.62,z-.8,z+.8,shade(pick([[86,122,134],[70,104,118],[96,134,144]]),.3)); } mesh(S); unit(AX0+w+4.8,y,AZ1-w-3.4,3.0,1.4,3.6,2); unit(AX0+w+1.8,y,AZ0+w+2.2,2.4,1.2,2.6,1); apc(a1-w/2,-4,-PI/2,{y:y+.14,s:.95}); }

  // ---------- paint shop: taller concrete box behind, filter houses on the roof, two stacks ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); const yp=flat(PX0,PX1,PZ0,PZ1,PE,{p:.9}); gables(C); coping(C,'z',PX1,PZ0+1.2,PZ1-.7,PE+.9); coping(C,'z',PX0,PZ0+1.2,PZ1-.7,PE+.9); const F=face('z',PZ1), B=flip(face('x',PX0)), N=flip(face('z',PZ0));
    skin(F,PX0+.1,PX1-.1,2.2,PE-.1,{...shop,holes:[[PX0+1.2,PX1-1.2,16.4,18.6]]}); skin(F,PX0+.1,PX1-.1,.05,2.2,panels); C.latwin(F,PX0+1.3,PX1-1.3,16.5,18.5,{nx:8,ny:1,warm:.1}); skin(B,PZ0+.1,PZ1-.1,.05,PE-.1,shop); skin(N,PX0+.1,PX1-.1,.05,PE-.1,shop);
    skin(face('x',PX1),PZ0+.1,PZ1-.1,AE,PE-.1,shop); trim(F,PX0,PX1,PE-1.4,.55); trim(face('x',PX1),PZ0,PZ1,PE-1.4,.4); posts(F,[PX0+.3,PX1-.3],0,PE,.3,.5);
    // louvre bank for the booth air intake
    const L=[]; for(let i=0;i<10;i++) F.bb(L,PX0+1.2,PX0+6.4,5.2+i*.62,5.5+i*.62,.15,.55,[150,156,158]); F.bb(L,PX0+1.0,PX0+6.6,5.0,11.6,0,.2,[40,44,46]); mesh(L);
    // filter houses with ducts into the stacks
    const U=[]; [[-18.8,-3.6],[-12.8,-3.6],[-18.8,3.2],[-12.8,3.2]].forEach(([x,z])=>{ bb(U,x-2.2,x+2.2,yp,yp+2.6,z-2.4,z+2.4,[196,202,204]); for(let i=0;i<5;i++) bb(U,x+2.2,x+2.32,yp+.3,yp+2.3,z-2.0+i*.85,z-1.5+i*.85,[60,66,70]); bb(U,x-2.3,x+2.3,yp+2.6,yp+2.8,z-2.5,z+2.5,STEEL[1]); }); STK.forEach(([x,z])=>{ bb(U,x-.7,x+.7,yp+2.8,yp+3.6,z,-3.6,[176,184,188]); }); mesh(U);
    STK.forEach(([x,z,h])=>stk(H,C,x,z,h,yp)); { const G=[]; STK.forEach(([x,z,h])=>[yp+3,h-5].forEach(yy=>G.push([bg([x,yy,z],[x+.2,yp,z-2.6],.05,.05,4),DK]))); bb(G,-18.6,-13,yp,yp+.3,-12.2,-11.8,STEEL[1]); mesh(G); } }

  // ---------- spiral test ramp: concrete helix round a core, climbing to the roof track ----------
  { const N=Math.round(TURNS*24), rm=(HRI+HRO)/2, L=[],P=[],Kp=[], sl=Math.atan2(HTOP/TURNS,2*PI*rm);
    for(let i=0;i<N;i++){ const t=(i+.5)/N*TURNS*2*PI, yy=HTOP*(i+.5)/N, ch=2*PI*rm/24+.06;
      const g=GEO(HRO-HRI,.5,ch); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(CONC),.12)]);
      const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(CONC),.15)]);
      const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); Kp.push([k,i%2?[30,28,26]:YEL]);
      const d=GEO(.1,.04,.9); d.rotateX(-sl); d.rotateY(-t); d.translate(HX+Math.cos(t)*rm,yy+.02,HZ+Math.sin(t)*rm); if(i%2) Kp.push([d,[236,236,230]]); }
    mesh(L); mesh(P); mesh(Kp);
    // outer columns and the core: plated cylinder carrying the glazed control cab
    const CL=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2; CL.push([at(cy(.32,.36,HTOP,10),HX+Math.cos(t)*(HRO-.5),HTOP/2,HZ+Math.sin(t)*(HRO-.5)),shade([184,182,176],.1)]); } mesh(CL);
    silo(HX,HZ,HRI-.15,CORE-3.6,{q:[214,212,202],dome:0,rows:13,n:14});
    const cy0=CORE-3.6, R0=3.0, G=[], Q=[]; add(cy(R0+.2,HRI,.6,16),m.slab,HX,cy0+.3,HZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; [[cy0+.7,cy0+1.6],[cy0+1.7,cy0+2.6]].forEach(([a,b])=>G.push([at(GEO(2*R0*Math.tan(PI/16)-.12,b-a-.1,.14),HX+Math.cos(t)*R0,(a+b)/2,HZ+Math.sin(t)*R0,0,-t+PI/2,0),shade(pick(H.R()<.15?WARM:[[72,120,132],[92,142,150],[54,96,110]]),.3)])); } mesh(G,m.pane);
    add(cy(R0-.1,R0-.1,2.1,16),m.black,HX,cy0+1.65,HZ); add(cy(R0+.45,R0+.3,.4,16),m.steel,HX,cy0+2.9,HZ); add(cy(R0+.12,R0+.12,.5,16),m.team,HX,cy0+.7,HZ); coneroof(H,C);
    for(let k=0;k<8;k++){ const t=k/8*2*PI; Q.push([at(GEO(.24,2,.24),HX+Math.cos(t)*(R0+.1),cy0+1.65,HZ+Math.sin(t)*(R0+.1)),shade(CRED,.1)]); } Q.push([bg([HX,CABY+CABH,HZ],[HX,cy0+7.4,HZ],.07,.04,5),[190,198,202]]); mesh(Q); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,cy0+7.45,HZ);
    // bridge from the ramp top onto the roof track, ramp mouth at the ground
    const Bd=[]; bb(Bd,HX-1.6,HX+1.6,HTOP-.4,HTOP+.12,HZ+HRO-.4,AZ0+.8,[170,168,162]); [HX-1.6,HX+1.6].forEach(x=>{ [.6,1.15].forEach(h=>Bd.push([bg([x,HTOP+h,HZ+HRO-.4],[x,HTOP+h,AZ0+.8],.06,.06,4),YEL])); }); mesh(Bd);
    const M=[]; bb(M,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,[160,158,152]); for(let i=0;i<6;i++) bb(M,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,i%2?[26,24,20]:YEL); mesh(M);
    // a carrier on test, halfway up the ramp
    const f=1.93, t=f*2*PI; apc(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.9,tilt:sl}); }

  // ---------- the carrier in the open bay, nose out of the door ----------
  apc(AX1-1.5,BZ[OPEN],0,{s:1.1});
  { const L=[]; BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([160,158,152],.2)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,i%2?[26,24,20]:YEL); mesh(L); }

  // ---------- finish: corner trims, downpipes, lamps, rails, ladders ----------
  { const L=[],Q=[]; const lampAt=(F,s,yy)=>{ F.bb(L,s-.4,s+.4,yy,yy+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,yy-.12,yy,.12,.88,LT); };
    { BZ.forEach(z=>FX.bb(Q,z-2.4,z+2.4,DH+.5,DH+.62,.5,1.2,LT)); } [[AX1+.1,AZ1+.1],[AX1+.1,AZ0-.2]].forEach(([x,z])=>bb(L,x-.2,x+.22,0,AE+.9,z-.2,z+.22,W));
    [AX0+1.2,AX1-1.2].forEach(x=>pipe(L,[[x,AE,AZ1+.45],[x,.2,AZ1+.45]],.13,W)); pipe(L,[[PX0+.6,PE,PZ1+.45],[PX0+.6,.2,PZ1+.45]],.13,W);
    // roof edge rail along the track
    const rail=(pts,yy)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.6,1.15].forEach(h=>L.push([bg([a[0],yy+h,a[1]],[b[0],yy+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,yy,z],[x,yy+1.15,z],.06,.06,4),YEL]); } } };
    rail([[AX1-.1,AZ0-.1],[HX+1.8,AZ0-.1]],y+1);
    // caged ladder up the paint shop corner
    const LF=face('z',PZ1); for(let yy=.5;yy<PE-1;yy+=.55) LF.bb(L,PX1-2.4,PX1-1.6,yy,yy+.09,.3,.42,DK); [PX1-2.45,PX1-1.6].forEach(s=>LF.bb(L,s,s+.1,.3,PE-.4,.28,.44,DK)); [4,8,12].forEach(yy=>LF.bb(L,PX1-2.7,PX1-1.3,yy,yy+.12,.2,1.0,YEL));
    lampAt(face('z',PZ1),PX0+3.8,4.6); [[AX1+.1,AZ1+.1],[AX1+.1,AZ0-.1]].forEach(([x,z])=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,y+2.2,z));
    // transformer and gas bottles at the paint shop
    bb(L,PX0+.8,PX0+3.2,.1,2.2,PZ1+.6,PZ1+2.4,[96,120,112]); for(let i=0;i<5;i++) bb(L,PX0+.9+i*.45,PX0+1.1+i*.45,.3,2.0,PZ1+2.4,PZ1+2.7,[116,140,132]);
    mesh(L); mesh(Q,m.sign); }

  // ---------- props tight to the walls: wheels, drums, crates of parts ----------
  { const P=[]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,BLU],[AX1+6.6,AZ1+1.9,RED],[AX1+5.4,AZ1+2.5,BLU],[-5,AZ1+1.3,RED],[-6.2,AZ1+1.6,BLU]].forEach(q=>drum(P,...q));
    for(let i=0;i<3;i++) for(let j=0;j<2;j++){ const x=1.6+i*2.3,z=AZ1+1.6; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.9,z+.9,shade([150,122,84],.2)); bb(P,x-1.05,x+1.05,j*1.1+.42,j*1.1+.58,z-.95,z+.95,[96,76,50]); }
    mesh(P); tufts([[AX0-.6,AZ1+.8],[APRON+.3,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]); }

  // 8x8 armoured carrier pointing +X: sloped hull, four axles, small turret, team band on the turret
  function apc(x,z,turn,{y=0,s=1,tilt=0,hull=C.hull(),dark=m.dark,burnt=0}={}){ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s);
    extrude([[-3.9,.95],[3.3,.95],[4.2,1.65],[3.6,2.2],[-3.2,2.45],[-3.95,2.0]],2.7,hull,0,h,.05);
    const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(sd=>{ L.push([at(cy(.66,.66,.46,14),wx,.66,sd*1.48,PI/2),[30,28,27]],[at(cy(.34,.34,.5,10),wx,.66,sd*1.5,PI/2),[110,116,80]]); })); [-1,1].forEach(sd=>{ L.push([at(GEO(7.4,.12,.4),0,1.55,sd*1.5),[84,94,60]]); for(let k=0;k<3;k++) L.push([at(GEO(.7,.6,.08),-1.8+k*1.4,1.95,sd*1.38),[88,98,64]]); });
    L.push([at(GEO(.8,.25,.4),4.05,1.7,-.9),[255,240,200]],[at(GEO(.8,.25,.4),4.05,1.7,.9),[255,240,200]],[at(GEO(1.0,.12,.9),-2.3,2.5,0),[70,74,60]],[at(GEO(.9,.12,.9),2.2,2.32,-.6),[70,74,60]]);
    const b=add(merge(L),m.any,0,0,0,h); add(cy(.82,.95,.55,12),hull,.4,2.62,0,h); add(cy(.97,.97,.16,12),burnt?dark:m.team,.4,2.42,0,h); add(at(cy(.08,.1,2.4,8),0,0,0,0,0,-PI/2),dark,1.7,2.72,0,h); add(cy(.25,.25,.3,8),dark,-.1,3.0,.3,h); return g; }
  // red mullions and frame over a ribbon window
  function ribbon(F,s0,s1,y0,y1,n){ const L=[]; for(let i=0;i<=n;i++){ const s=s0+(s1-s0)*i/n; F.bb(L,s-.12,s+.12,y0,y1,.05,.4,shade(CRED,.12)); } [y0,y1].forEach(y=>F.bb(L,s0-.12,s1+.12,y-.1,y+.1,0,.42,shade(CRED,.12))); mesh(L); }
  function merge(L){ return H.merge(L); }
},

// 1: slabs, first columns of the hall, the ramp core's first ring, steel and panels on site
build1(H){
  const C=kit(H), {m,block,face,skin,siteboard,steelframe,mesh,bb,shade,pick,cy,add,YEL,PRIMER}=H, CONC=C.WHITEPANEL, panels={tw:1.25,th:.62,cols:C.GREYBRICK,mt:m.any};
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); skin(face('z',AZ1),AX0+.1,AX1-.1,.05,.5,{...panels,th:.5});
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:4,nz:4,floors:2,upto:.15}); steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PE,{nx:2,nz:3,floors:3,upto:.12});
  add(cy(HRO+.3,HRO+.3,.4,24),m.slab,HX,.2,HZ); H.silo(HX,HZ,HRI-.15,2.4,{q:[188,186,180],dome:0,rows:2,n:14});
  const L=[]; for(let i=0;i<8;i++) bb(L,AX1+.6,AX1+6.6,.1+(i>>1)*.42,.46+(i>>1)*.42,-6+(i%2)*.7,-5.55+(i%2)*.7,shade(PRIMER[0],.3)); for(let k=0;k<5;k++) bb(L,AX1+.8,AX1+5.6,.1+k*.3,.36+k*.3,4,6.6,shade(pick(CONC),.2));
  // red columns and pallets of roof tile for the long eave
  for(let i=0;i<3;i++) L.push([H.bg([AX1+1+i*.95,.42,-14],[AX1+1+i*.95,.42,-8],.42,.42,10),shade(C.RED[0],.15)]); [[-1,-2.6],[2.6,-2.6],[-1,1.4]].forEach(([x,z])=>{ for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x+i*.6,x+.55+i*.6,.5+j*.45,.9+j*.45,z,z+2.2,shade(pick(C.GREEN_TILE),.25)); });
  [[AX1+.4,AZ0-.4],[AX1+.4,AZ1+.4],[AX0-.4,AZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(L); siteboard(AX1+3,AZ1-2.6,0);
},

// 2: full frames, roof deck going on, helix one turn up, first wall panels, scaffold on the end wall
build2(H){
  const C=kit(H), {m,block,face,skin,siteboard,steelframe,scaffold,mesh,bb,shade,pick,cy,add,GEO,PI}=H, CONC=C.WHITEPANEL, panels={tw:1.25,th:.62,cols:C.GREYBRICK,mt:m.any}, FX=face('x',AX1), FZ=face('z',AZ1);
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:4,nz:4,floors:2}); steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PE,{nx:2,nz:3,floors:3});
  block(AX0+.4,AX1-.4,AZ0+.4,0,AE-.3,AE,m.deck);
  // precast pilasters between the bays already stand, plinth panels on the end
  const L=[]; [-15,-7.5,0,7.5,15].forEach(z=>{ for(let j=0;j<5;j++) FX.bb(L,z-.75,z+.75,j*1.56+.03,(j+1)*1.56,0,.75,shade(pick(CONC),.18)); }); mesh(L);
  skin(FZ,AX0+.1,AX1-.1,.05,2.2,panels); scaffold(FZ,AX0,4,AE-1.5);
  C.pillars(COLZ.map(z=>[CPX,z]),0,EY-.1,.42); eaveframe(H,C,AZ0-.4,AZ1+.4);
  helix(H,1.2); H.silo(HX,HZ,HRI-.15,11,{q:[188,186,180],dome:0,rows:7,n:14}); siteboard(AX1+3,AZ1-2.6,0);
},

// 3: closed in except the end wall and one bay; paint shop roofed, stacks not yet up; ramp at full height, no cab
build3(H){
  const C=kit(H), {m,block,face,skin,siteboard,steelframe,scaffold,shutter,hazard,glaze,trim,flat,mesh,bb,shade,pick,posts}=H, CONC=C.WHITEPANEL, panels={tw:1.25,th:.62,cols:C.GREYBRICK,mt:m.any}, white={tw:1.7,th:1.2,cols:C.WHITEPANEL,mt:m.any}, FX=face('x',AX1), FZ=face('z',AZ1);
  block(AX0,AX1-.5,AZ0,AZ1-.5,.5,AE-.35,m.black); block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); steelframe(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,AE,{nx:4,nz:4,floors:2,brace:0}); block(AX0,AX1,AZ0,AZ1,AE-.3,AE,m.deck);
  const L=[]; [-15,-7.5,0,7.5,15].forEach(z=>{ for(let j=0;j<10;j++) FX.bb(L,z-.75,z+.75,j*1.6+.03,(j+1)*1.6,0,.8,shade(pick(CONC),.18)); }); mesh(L);
  BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; FX.bx(a,b,.1,DH,-.4,0,m.black); if(i<2){ hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); shutter(FX,a,b,.1,DH); } });
  skin(FX,AZ0+.1,AZ1-.1,DH+.7,AE-.1,{...white,holes:[[AZ0+.8,AZ1-.8,13.8,15.5]]}); glaze(FX,AZ0+.9,AZ1-.9,13.9,15.4,22,1,{warm:.1}); C.pillars(COLZ.map(z=>[CPX,z]),0,EY-.1,.42); C.pent(FX,AZ0-.4,.4,EY,ED,{h:EH,cols:C.GREEN_TILE,tw:.95,th:.9,band:1,lift:.55}); eaveframe(H,C,.4,AZ1+.4); coping(C,'z',AX1,AZ0-.3,0,AE); coping(C,'x',AZ0,AX0-.3,HX-2.2,AE);
  skin(FZ,AX0+.1,AX1-.1,.05,2.2,panels); skin(FZ,AX0+.1,2,2.25,AE-.1,{...white,holes:[[AX0+.8,2,13.8,15.5],[AX0+.8,2,3.4,6.6]]}); glaze(FZ,AX0+.9,2,3.5,6.5,6,2,{warm:.2}); scaffold(FZ,2,AX1,AE-1.2); posts(FZ,[AX0+.3],0,AE,.3,.5);
  block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); flat(PX0,PX1,PZ0,PZ1,PE,{p:.9}); gables(C); skin(face('z',PZ1),PX0+.1,PX1-.1,.05,2.2,panels); skin(face('z',PZ1),PX0+.1,PX1-.1,2.2,PE-.1,{tw:1.7,th:1.3,cols:C.RENDER,mt:m.any,holes:[[PX0+1.2,PX1-1.2,16.4,18.6]]}); face('z',PZ1).bx(PX0+1.2,PX1-1.2,16.4,18.6,-.05,.05,m.black); skin(face('x',PX1),PZ0+.1,PZ1-.1,AE,PE-.1,{tw:1.7,th:1.3,cols:C.RENDER,mt:m.any}); trim(face('z',PZ1),PX0,PX1,PE-1.4,.55);
  helix(H,TURNS); H.silo(HX,HZ,HRI-.15,CORE-3.6,{q:[214,212,202],dome:0,rows:13,n:14});
  // cab floor and posts, the bare frame of its pavilion roof
  { const L=[]; L.push([H.at(H.cy(3.2,HRI,.6,16),HX,CORE-3.3,HZ),[170,168,162]]); for(let k=0;k<8;k++){ const t=k/8*2*Math.PI; L.push([H.bg([HX+Math.cos(t)*3,CORE-3.1,HZ+Math.sin(t)*3],[HX+Math.cos(t)*3,CABY+.15,HZ+Math.sin(t)*3],.13,.13,6),shade(C.RED[0],.12)]); } mesh(L); coneroof(H,C,'bare'); }
  siteboard(AX1+3,AZ1-2.6,0);
},

// 1: roof and track gone, walls ragged, carrier burnt in its bay, ramp broken, one stack down across the shop
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,cy,add,silo,at,GEO,hazard}=H, C=kit(H), WB=[[128,126,120],[104,102,98],[88,84,80],[140,136,128]], FX=face('x',AX1), FZ=face('z',AZ1);
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1);
  steelframe(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,AE,{nx:4,nz:4,floors:2,upto:.62,cols:[[84,70,62],[70,60,54]],brace:0});
  const L=[]; [-15,-7.5,0,7.5,15].forEach((z,k)=>{ const n=[8,5,9,4,7][k]; for(let j=0;j<n;j++) FX.bb(L,z-.75,z+.75,j*1.6+.03,(j+1)*1.6,0,.8,shade(pick(BURNT),.25)); });
  // lintel and canopy still spanning the first bays, one shutter blown in and hanging
  FX.bb(L,-15.2,0.4,DH,DH+.7,0,.9,[70,66,62]); FX.bb(L,-15.2,-6.8,DH+.75,DH+1.05,0,2.3,[62,60,58]); L.push([bg([AX1+.5,DH+.9,-6.8],[AX1+1.8,4.2,-1.4],.18,.18,4),[62,60,58]]); COLZ.forEach((z,k)=>{ const h=[9.9,9.7,0,3.4,5.6][k]; if(h) L.push([bg([CPX,0,z],[CPX,h,z],.42,.42,12),shade([102,34,27],.15)]); }); L.push([bg([CPX,.42,.2],[CPX+1.6,.42,7],.42,.42,12),[96,33,27]]);
  C.brokenroof({x0:AX1,x1:AX1+1.7,z0:AZ0,z1:-6.4,y:DH+.4,h:1.0,over:.75,lift:.5,kind:'gable',ax:'z',cols:C.GREEN_TILE,tw:.95,th:.9,rs:.6,keep:.62,sag:.3,drop:.8}); C.tilefall(AX1+.3,AX1+4.4,-6,14,110,C.GREEN_TILE);
  for(let i=0;i<9;i++) L.push([at(GEO(.3,.45,6.2),AX1-.2-i*.25,DH-.4-i*.48,-11.25,0,0,.25+i*.06),shade([96,104,108],.3)]); hazard(FX,-15.2+.6,-14.45,0,5.4,0,.6,1); hazard(FX,-8.05,-7.5,0,6.6,0,.6,1);
  mesh(L);
  broken(FZ,AX0,AX1,s=>8-Math.abs(s-2)*.35,{cols:WB}); broken(flip(face('x',AX0+.4)),AZ0,AZ1,s=>9,{cols:WB}); broken(flip(face('z',AZ0+.4)),AX0,AX1,s=>8.6-Math.max(0,s)*.3,{cols:WB});
  trim(FZ,AX0+.2,-2,4.2,.3); rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,3.4,150,{ember:.1});
  broken(face('z',PZ1),PX0,PX1,s=>11-Math.abs(s+14)*.6,{cols:WB}); broken(flip(face('x',PX0+.4)),PZ0,PZ1,s=>12.5,{cols:WB}); broken(flip(face('z',PZ0+.4)),PX0,PX1,s=>12,{cols:WB}); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,3.6,110,{ember:.1});
  // one stack standing, one toppled across the shop roof line
  H.stack(STK[0][0],STK[0][1],14,.95,{band:0,q:[110,106,100]}); { const T=[]; T.push([bg([STK[1][0],1,STK[1][1]],[STK[1][0]+3,2.4,STK[1][1]+14.5],.95,.95,12),[120,116,110]]); mesh(T); }
  // ramp: the first turn and a broken stub of the second, core snapped above it
  helix(H,1.55,1); silo(HX,HZ,HRI-.15,9.5,{q:[110,106,100],dome:0,rows:6,n:14}); { const Q=[]; for(let i=0;i<10;i++) Q.push([bg([HX+Math.cos(i)*1.8,9.2,HZ+Math.sin(i)*1.8],[HX+Math.cos(i)*1.9,9.6+H.R()*1.4,HZ+Math.sin(i)*1.9],.1,.1,4),[84,70,62]]); mesh(Q); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,2.4,60,{ember:.06}); }
  // the pavilion roof of the cab, thrown on the hall's corner
  { const g=coneroof(H,C,'burnt'); g.position.set(8.4,5.2,-11.4); g.rotation.set(.32,0,-.3); }
  burntApc(H,AX1+.4,BZ[OPEN]);
},

// 2: low heap; the core stump with a curl of ramp and the carrier hulk are what is left
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,silo}=H, C=kit(H), flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1);
  broken(flip(face('x',AX0+.4)),AZ0,AZ1,s=>2); broken(flip(face('z',AZ0+.4)),AX0,AX1,s=>1.8); broken(flip(face('x',PX0+.4)),PZ0,PZ1,s=>2.4);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.0,190); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,2.2,120);
  helix(H,.62,1); silo(HX,HZ,HRI-.15,4.2,{q:[104,100,96],dome:0,rows:3,n:14}); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,1.6,50); burntApc(H,AX1-2.2,BZ[OPEN]);
  { const g=coneroof(H,C,'burnt'); g.position.set(7.6,1.7,-9.6); g.rotation.set(.22,0,-.2); } C.tilefall(AX1-1,AX1+4.4,-14,14,110,C.GREEN_TILE); { const L=[]; H.mesh([[H.bg([CPX,.42,5.4],[CPX+1.4,.42,11.6],.42,.42,12),[96,33,27]],[H.bg([CPX,0,-7.5],[CPX,2.6,-7.5],.42,.42,12),[98,34,27]]]); }
}});

// stack with a plain red ring under the team band
function stk(H,C,x,z,h,y0){ H.stack(x,z,h,.95,{y0,q:[196,192,180]}); H.add(H.cy(1.03,1.03,.9,14),H.m.W(0x8c2a20,{}),x,h-4.6,z); }

// bare timber of the long eave over the bays: rafters, purlins, wall plate
function eaveframe(H,C,s0,s1){ const L=[],q=()=>H.shade(H.pick([[196,150,92],[180,134,80],[208,164,106]]),.22), at=t=>[AX1+ED*(1-t),EY+EH*(.55*t+.45*t*t)], n=Math.round((s1-s0)/1.4);
  for(let i=0;i<=n;i++){ const z=s0+(s1-s0)*i/n; for(let k=0;k<3;k++){ const a=at(k/3),b=at((k+1)/3); C.beam(L,[a[0],a[1],z],[b[0],b[1],z],.2,.24,q()); } } [0,.35,.7,1].forEach(t=>{ const [x,y]=at(t); H.bb(L,x-.12,x+.12,y-.14,y+.1,s0,s1,q()); }); H.bb(L,CPX-.2,CPX+.2,EY-.45,EY+.1,s0+.3,s1-.3,q()); H.mesh(L); }

// round pavilion roof of the control cab: curved tile courses, eight ridges with upturned tips. mode '' finished, 'bare' rafters, 'burnt' torn (free group)
function coneroof(H,C,mode=''){ const {THREE,PI,mesh,shade,pick,bg,at,cy,GEO,group}=H, burnt=mode==='burnt', n=32, k=5, L=[], N=burnt?C.BURNTILE(C.GREEN_TILE).concat(C.GREEN_TILE):C.GREEN_TILE, base=burnt?0:CABY, X=burnt?0:HX, Z=burnt?0:HZ, g=burnt?group(0,0,0):null;
  const P=(t,s,l=0)=>[X+Math.cos(t)*CABR*(1-s*.95),base+CABH*(.42*s+.58*s*s)+l,Z+Math.sin(t)*CABR*(1-s*.95)], tip=s=>.55*Math.pow(1-s,3), gone=(i,j)=>burnt&&((i>4&&i<11&&j>0)||(i*7+j*5)%11===0);
  if(mode!=='bare') for(let j=0;j<k;j++) for(let i=0;i<n;i++){ if(gone(i,j)) continue; const s0=j/k,s1=(j+1)/k,a=P(0,s0),b=P(0,s1),t=(i+.5)/n*2*PI,q=shade(pick(N),.32),r0=CABR*(1-s0*.95)+.06,r1=CABR*(1-s1*.95)+.02; const c=new THREE.CylinderGeometry(r1,r0,b[1]-a[1],1,1,true,PI/2-t-PI/n*.96,2*PI/n*.96); c.translate(X,(a[1]+b[1])/2+.02,Z); L.push([c,q.map(v=>v*.62)]); if(j<3||i%2===0) L.push([bg(P(t,s0,.07),P(t,s1,.09),.15*(1-s0*.5),.13*(1-s1*.5),5),q]); }
  const wood=()=>shade(pick(burnt?[[52,44,38],[40,34,30]]:[[196,150,92],[180,134,80]]),.2);
  if(mode) for(let i=0;i<16;i++){ const t=i/16*2*PI; for(let j=0;j<4;j++) L.push([bg(P(t,j/4,-.05),P(t,(j+1)/4,-.05),.1,.1,4),wood()]); } if(mode) [0,.4,.75].forEach(s=>{ for(let i=0;i<16;i++) L.push([bg(P(i/16*2*PI,s,-.02),P((i+1)/16*2*PI,s,-.02),.09,.09,4),wood()]); });
  const rq=C.GREEN_TILE[1]; if(mode!=='bare') for(let e=0;e<8;e++){ if(burnt&&(e===2||e===1)) continue; const t=e/8*2*PI; for(let j=0;j<6;j++) L.push([bg(P(t,j/6,.2+tip(j/6)),P(t,(j+1)/6,.2+tip((j+1)/6)),.2,.2,6),shade(rq,.2)]); const p=P(t,0,.85); L.push([at(GEO(.32,.62,.32),p[0]+Math.cos(t)*.15,p[1]+.1,p[2]+Math.sin(t)*.15),shade(C.GREEN_TILE[2],.15)]); }
  if(!mode){ const T=[]; H.add(cy(.15,CABR-.1,CABH*.62,24),H.m.black,HX,base+CABH*.3,HZ); for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI,w=2*CABR*Math.tan(PI/24); L.push([at(GEO(w*.96,.34,.16),HX+Math.cos(t)*(CABR-.05),base-.2,HZ+Math.sin(t)*(CABR-.05),0,PI/2-t,0),shade([84,40,31],.2)]); T.push([at(GEO(w*.94,.3,.14),HX+Math.cos(t)*(CABR+.06),base-.14,HZ+Math.sin(t)*(CABR+.06),0,PI/2-t,0),[1,1,1]]); L.push([bg([HX+Math.cos(t)*2.9,base-.15,HZ+Math.sin(t)*2.9],[HX+Math.cos(t)*(CABR-.1),base-.4,HZ+Math.sin(t)*(CABR-.1)],.09,.09,4),shade([96,44,32],.2)]); } mesh(T.map(e=>e[0]),H.m.team);
    L.push([at(cy(.3,.55,.6,8),HX,base+CABH+.1,HZ),rq],[at(new THREE.SphereGeometry(.42,8,6),HX,base+CABH+.7,HZ),C.GREEN_TILE[2]]); }
  const M=mesh(L); if(g) g.add(M); return g; }

// the helix up to a fraction of its turns; burnt gives it dark scorched concrete and no kerb stripes
function helix(H,turns,burnt){ const {GEO,PI,mesh,shade,pick,CONC,BURNT,YEL,at,cy}=H, cols=burnt?BURNT:CONC, N=Math.round(turns*24), rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), L=[],P=[],K=[];
  for(let i=0;i<N;i++){ const t=(i+.5)/24*2*PI, yy=HTOP/TURNS*(i+.5)/24; const g=GEO(HRO-HRI,.5,2*PI*rm/24+.06); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(cols),.12)]);
    if(burnt&&i>N-4) continue; const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(cols),.15)]);
    if(!burnt){ const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); K.push([k,i%2?[30,28,26]:YEL]); } }
  mesh(L); mesh(P); if(K.length) mesh(K); const top=HTOP*turns/TURNS, C=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2, h=Math.min(HTOP,top+.5); C.push([at(cy(.32,.36,h,10),HX+Math.cos(t)*(HRO-.5),h/2,HZ+Math.sin(t)*(HRO-.5)),shade(pick(cols),.1)]); } mesh(C); H.add(cy(HRO+.3,HRO+.3,.4,24),H.m.slab,HX,.2,HZ); }

// burnt-out carrier hulk
function burntApc(H,x,z){ const {group,extrude,add,at,cy,GEO,PI,m,mesh,bb}=H, g=group(x,0,z); g.rotation.y=.12; extrude([[-3.9,.5],[3.3,.5],[4.2,1.2],[3.6,1.75],[-3.2,2.0],[-3.95,1.55]],2.7,m.rub,0,g,.05); const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(s=>L.push([at(cy(.5,.5,.3,10),wx,.5,s*1.45,PI/2),[22,20,18]]))); add(H.merge(L),m.any,0,0,0,g); add(cy(.82,.95,.5,12),m.rub,.6,2.0,.2,g).rotation.z=.4; }
}
