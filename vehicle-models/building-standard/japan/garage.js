// Japanese motor works (jp-garage), 4 × 4 tiles: the same plan as `garage`. Kept: the assembly hall with four tall bays to the sun, one open with an
// 8x8 carrier inside, the test track on its roof, the taller paint shop with two stacks behind, the spiral test ramp round a core with the control cab.
// Japanese: a clean modern car plant in ribbed white siding with thin dark red lines, black door frames, a long silver tiled eave over the bays with
// the numbers 一二三四, the big rack sign 自動車工場 (motor works) on the roof edge; red and white stacks, cream water tanks and air conditioners on the
// paint shop; the ramp white with a frosted rail, its cab under a small silver tiled roof; the carrier in two-tone paint.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=16;            // assembly hall box and wall height
const BZ=[-11.25,-3.75,3.75,11.25], DW=3.2, DH=10, OPEN=2;     // vehicle bays on +X: centres, half width, door height, the open one
const RD=11;                                                // depth of the open bay
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21;               // paint shop
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=AE, TURNS=4, CORE=31;  // spiral test ramp: centre, ramp radii, top, turns, core height
const STK=[[-17.4,-9.6,29],[-14.2,-9.6,27]];              // paint shop stacks: x, z, height
const APRON=17.6;                                           // edge of the bay aprons


registerBuilding({ id:'jp-garage', name:'Japanese Motor Works', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const C=JP(H), {flip}=C, {CLAD,STEEL,WARM,CONC,skin,THREE,add,extrude,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,mesh,GEO,block,flat,pipe,YEL,BLU,RED,drum,wheel,tufts}=H, L0=[], LQ=[];
  const W=[226,228,226], DK=[52,60,66], LT=[255,226,160], FROST=[[214,228,226],[204,220,219],[224,236,233]], FX=face('x',AX1), FZ=face('z',AZ1);

  // ---------- assembly hall: solid core, the open bay carved out as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW];
    block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC);
    { const L=[]; for(let i=0;i<4;i++) bb(L,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(L,m.sign); skin(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,{cols:CLAD.map(q=>q.map(v=>v*.8)),mt:m.any}); const Q=[]; for(let i=0;i<5;i++) bb(Q,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(Q,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,[44,98,150]); bb(Q,AX1-RD+.4,AX1-RD+1.4,.2,4.4,b-2.4,b-.4,[176,180,176]); mesh(Q,m.inS); } }
  const y=flat(AX0,AX1,AZ0,AZ1,AE,{p:1.1});
  // +X face: black door frames, the open bay, numbers on white plates, ribbon window, long tiled eave over the doors
  { const BK=[44,46,50], nums=['四','三','二','一']; [-15,-7.5,0,7.5,15].forEach(z=>{ for(let j=0;j<6;j++) FX.bb(L0,z-.7,z+.7,j*1.8+.03,(j+1)*1.8,0,.75,shade(BK,.12)); });
    const hn=BZ.map((z,i)=>{ const a=z-DW,b=z+DW; hazard(FX,a-.4,a,0,DH,0,.6,1); hazard(FX,b,b+.4,0,DH,0,.6,1); FX.bb(L0,a-.6,b+.6,DH,DH+.7,0,.9,BK); shutter(FX,a,b,i===OPEN?DH-1.4:.1,DH,[206,212,212]); if(i!==OPEN) [2.6,6.2].forEach(yy=>C.line(FX,a+.05,b-.05,yy,{h:.3,d:.32})); C.hsign(FX,z,12.95,nums[i],{size:1.35,style:'white',frame:0}); return [z-1.05,z+1.05,12,13.8]; });
    const rb=[AZ0+.8,AZ1-.8,14.15,15.7]; C.wall(FX,AZ0,AZ1,DH+.7,AE,'siding',{th:1.7,holes:[...hn,rb]}); glaze(FX,AZ0+.9,AZ1-.9,14.2,15.6,22,1,{warm:.15,fr:0}); FX.bb(L0,AZ0+.7,AZ1-.7,13.98,14.16,0,.45,BK); C.line(FX,AZ0-.3,AZ1+.3,AE+.62,{h:.42,d:.75});
    C.hisashi(FX,AZ0-.1,AZ1+.1,DH+.62,2.3,{h:1.15,tw:.85,th:.7,band:1,eave:'white',brackets:0}); BZ.forEach(z=>FX.bb(LQ,z-2.4,z+2.4,DH+.5,DH+.62,.6,1.7,LT)); C.roofsign(FX,0,AE+1.1,'自動車工場',{size:4.0,q:[38,38,40],board:1}); }
  // +Z end: white siding on a dark foot, two office floors, staff door with a tiled eave, drink machines
  { const hs=[[AX0+.8,AX1-.8,14.05,15.65],[AX0+.8,4.4,4.6,7.4],[AX0+.8,4.4,9.4,11.6]], dr=[-2.5,.3,0,3.2]; glaze(FZ,AX0+.9,AX1-.9,14.15,15.55,16,1,{warm:.15,fr:0}); glaze(FZ,AX0+.9,4.3,4.7,7.3,10,2,{warm:.35,fr:0}); glaze(FZ,AX0+.9,4.3,9.5,11.5,10,2,{warm:.25,fr:0});
    C.wall(FZ,AX0,AX1,.02,2.4,'dark',{holes:[dr]}); C.wall(FZ,AX0,AX1,2.4,AE,'siding',{th:1.7,holes:[...hs,dr]}); [2.5,12.7,AE+.62].forEach((yy,i)=>C.line(FZ,AX0,AX1,yy,{h:.42,d:i>1?.75:.24})); trim(FZ,AX0,AX1,13.3,.45);
    [[4.4,7.4],[9.2,11.6]].forEach(([a,b])=>[a,b].forEach(yy=>FZ.bb(L0,AX0+.6,4.6,yy,yy+.22,0,.5,[44,46,50]))); C.shoji(FZ,-2.3,.1,.1,2.9,{n:2,kick:.2}); C.hisashi(FZ,-3.2,1.0,3.1,1.4,{}); C.vending(FZ,3.2,2);
    const c=8.9,sy=8; FZ.bb(L0,c-3,c+3,sy-2,sy+2,.05,.24,[44,46,50]); FZ.bb(LQ,c-2.8,c+2.8,sy-1.8,sy+1.8,.24,.3,[236,236,230]); [[-2.3,2,-.4,.5],[-1.6,1.3,.5,.85],[-.6,.3,.85,1.25],[.3,2.2,1,1.12],...[-1.7,-.8,.4,1.3].map(q=>[q-.32,q+.32,-1.1,-.45])].forEach(([a,b,p,q])=>FZ.bb(LQ,c+a,c+b,sy+p,sy+q,.3,.42,[46,48,52])); }
  [[flip(face('z',AZ0)),AX0,AX1],[flip(face('x',AX0)),PZ1,AZ1],[flip(face('x',AX0)),AZ0,PZ0]].forEach(([F,a,b])=>{ C.wall(F,a,b,.02,AE,'siding',{}); C.line(F,a,b,12.7,{h:.42}); });

  // ---------- roof test track: dark asphalt ring inside the parapet, kerbs at the bends, skylights in the middle ----------
  { const L=[],w=3.4,a0=AX0+.6,a1=AX1-.6,c0=AZ0+.6,c1=AZ1-.6; const tile=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/2.4)),nz=Math.max(1,Math.round((z1-z0)/2.4)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+(x1-x0)*i/nx+.03,x0+(x1-x0)*(i+1)/nx-.03,y,y+.14,z0+(z1-z0)*j/nz+.03,z0+(z1-z0)*(j+1)/nz-.03,shade([64,66,70],.18)); };
    tile(a0,a1,c0,c0+w); tile(a0,a1,c1-w,c1); tile(a0,a0+w,c0+w,c1-w); tile(a1-w,a1,c0+w,c1-w); mesh(L);
    const K=[]; [[a0+w,c0+w],[a1-w,c0+w],[a0+w,c1-w],[a1-w,c1-w]].forEach(([x,z])=>{ for(let i=0;i<6;i++){ bb(K,x-.2,x+.2,y,y+.32,z+(z<0?1:-1)*(i*.7)-.32,z+(z<0?1:-1)*(i*.7)+.32,i%2?[236,236,230]:[198,48,34]); bb(K,x+(x<0?1:-1)*(i*.7)-.32,x+(x<0?1:-1)*(i*.7)+.32,y,y+.32,z-.2,z+.2,i%2?[198,48,34]:[236,236,230]); } });
    for(let i=0;i<9;i++) bb(K,AX1-.6-w/2-.08,AX1-.6-w/2+.08,y+.14,y+.17,c0+w+1+i*2.3,c0+w+2.2+i*2.3,[236,236,230]); for(let i=0;i<6;i++) bb(K,a0+w+.6+i*2.3,a0+w+1.8+i*2.3,y+.14,y+.17,c1-w/2-.08,c1-w/2+.08,[236,236,230]); mesh(K);
    const S=[]; for(let r=0;r<3;r++) for(let i=0;i<8;i++){ const x=a0+w+1.4+r*3.6,z=c0+w+1.4+i*2.6; bb(S,x-1.1,x+1.1,y,y+.5,z-.95,z+.95,[150,152,150]); bb(S,x-.95,x+.95,y+.5,y+.62,z-.8,z+.8,shade(pick([[86,122,134],[70,104,118],[96,134,144]]),.3)); } mesh(S); C.acroof(AX0+w+4.8,y,AZ1-w-2.6,4,{ax:'x',k:1.4}); apc(a1-w/2,-4,-PI/2,{y:y+.14,s:.95}); }

  // ---------- paint shop: tall white box with red lines, filter houses, tanks and air conditioners, red and white stacks ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); const yp=flat(PX0,PX1,PZ0,PZ1,PE,{p:.9}), F=face('z',PZ1), B=flip(face('x',PX0)), N=flip(face('z',PZ0)), E=face('x',PX1), U=[];
    C.wall(F,PX0,PX1,.02,PE,'panel',{holes:[[PX0+1.2,PX1-1.2,16.4,18.6],[PX0+1,PX0+6.6,5,11.6]]}); glaze(F,PX0+1.3,PX1-1.3,16.5,18.5,8,1,{warm:.1,fr:0}); C.wall(B,PZ0,PZ1,.02,PE,'panel',{}); C.wall(N,PX0,PX1,.02,PE,'panel',{}); C.wall(E,PZ0,PZ1,AE,PE,'panel',{}); [[F,PX0,PX1],[B,PZ0,PZ1],[N,PX0,PX1]].forEach(([G,a,b])=>[13.4,14.2].forEach(yy=>C.line(G,a,b,yy,{h:.42}))); [[F,PX0,PX1],[E,PZ0,PZ1]].forEach(([G,a,b])=>{ C.line(G,a,b,PE+.5,{h:.42,d:.7}); trim(G,a,b,PE-1.2,.5); });
    F.bb(U,PX0+1,PX0+6.6,5,11.6,0,.2,[40,44,46]); for(let i=0;i<10;i++) F.bb(U,PX0+1.2,PX0+6.4,5.2+i*.62,5.5+i*.62,.15,.55,[190,196,196]);
    [[-18.6,-4.6],[-13.4,-4.6]].forEach(([x,z])=>{ bb(U,x-2.2,x+2.2,yp,yp+2.6,z-2.2,z+2.2,[222,224,222]); for(let i=0;i<5;i++) bb(U,x+2.2,x+2.32,yp+.3,yp+2.3,z-1.9+i*.8,z-1.4+i*.8,[60,66,70]); bb(U,x-2.3,x+2.3,yp+2.6,yp+2.8,z-2.3,z+2.3,[150,156,158]); }); STK.forEach(([x,z])=>bb(U,x-.7,x+.7,yp+2.8,yp+3.6,z,-3.8,[196,200,200]));
    C.watertank(-17.8,yp,3.9,{w:3.4,d:2.8,h:2.2,leg:1.7}); C.watertank(-13.4,yp,3.9,{w:3.4,d:2.8,h:2.2,leg:1.7}); C.acroof(-15.4,yp,.2,5,{ax:'x',k:1.4}); STK.forEach(([x,z,h])=>C.rwstack(x,z,h+2.6,1.25,{y0:yp,bands:4,bh:2.3})); mesh(U); }

  // ---------- spiral test ramp: concrete helix round a core, climbing to the roof track ----------
  { const N=Math.round(TURNS*24), rm=(HRI+HRO)/2, L=[],P=[],Kp=[], sl=Math.atan2(HTOP/TURNS,2*PI*rm);
    for(let i=0;i<N;i++){ const t=(i+.5)/N*TURNS*2*PI, yy=HTOP*(i+.5)/N, ch=2*PI*rm/24+.06;
      const g=GEO(HRO-HRI,.5,ch); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(C.PANEL),.1)]);
      const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(FROST),.12)]);
      const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); Kp.push([k,[226,228,226]]);
      const d=GEO(.1,.04,.9); d.rotateX(-sl); d.rotateY(-t); d.translate(HX+Math.cos(t)*rm,yy+.02,HZ+Math.sin(t)*rm); if(i%2) Kp.push([d,[150,40,36]]); }
    mesh(L); mesh(P); mesh(Kp);
    // outer columns and the core: plated cylinder carrying the glazed control cab
    const V8=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2; V8.push([at(cy(.32,.36,HTOP,10),HX+Math.cos(t)*(HRO-.5),HTOP/2,HZ+Math.sin(t)*(HRO-.5)),shade([184,182,176],.1)]); } mesh(V8);
    { const S=[]; for(let j=0;j<20;j++) for(let i=0;i<14;i++){ const t=(i+(j%2)/2)/14*2*PI,h=(CORE-3.6)/20; S.push([at(GEO(2*(HRI-.05)*Math.tan(PI/14)-.05,h-.05,.2),HX+Math.cos(t)*(HRI-.1),(j+.5)*h,HZ+Math.sin(t)*(HRI-.1),0,-t+PI/2,0),j===13||j===15?shade([176,40,36],.08):shade(pick(C.TILEW),.1)]); } mesh(S); add(cy(HRI-.2,HRI-.2,CORE-3.6,14),m.black,HX,(CORE-3.6)/2,HZ); }
    const cy0=CORE-3.6, R0=3.0, G=[], Q=[]; add(cy(R0+.2,HRI,.6,16),m.slab,HX,cy0+.3,HZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; [[cy0+.7,cy0+1.6],[cy0+1.7,cy0+2.6]].forEach(([a,b])=>G.push([at(GEO(2*R0*Math.tan(PI/16)-.12,b-a-.1,.14),HX+Math.cos(t)*R0,(a+b)/2,HZ+Math.sin(t)*R0,0,-t+PI/2,0),shade(pick(H.R()<.15?WARM:[[72,120,132],[92,142,150],[54,96,110]]),.3)])); } mesh(G,m.pane);
    add(cy(R0-.1,R0-.1,2.1,16),m.black,HX,cy0+1.65,HZ); add(cy(R0+.45,R0+.3,.4,16),m.steel,HX,cy0+2.9,HZ); add(cy(R0+.12,R0+.12,.5,16),m.team,HX,cy0+.7,HZ); C.tileroof({x0:HX-2.9,x1:HX+2.9,z0:HZ-2.9,z1:HZ+2.9,y:cy0+3.05,h:2.3,over:.8,kind:'hip',tw:.68,th:.6,band:0});
    for(let k=0;k<8;k++){ const t=k/8*2*PI; Q.push([at(GEO(.12,2,.12),HX+Math.cos(t)*(R0+.06),cy0+1.65,HZ+Math.sin(t)*(R0+.06)),DK]); } Q.push([bg([HX,cy0+5,HZ],[HX,cy0+7,HZ],.07,.04,5),[190,198,202]]); mesh(Q); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,cy0+7.05,HZ);
    // bridge from the ramp top onto the roof track, ramp mouth at the ground
    const Bd=[]; bb(Bd,HX-1.6,HX+1.6,HTOP-.4,HTOP+.12,HZ+HRO-.4,AZ0+.8,[170,168,162]); [HX-1.6,HX+1.6].forEach(x=>{ [.6,1.15].forEach(h=>Bd.push([bg([x,HTOP+h,HZ+HRO-.4],[x,HTOP+h,AZ0+.8],.06,.06,4),YEL])); }); mesh(Bd);
    const M=[]; bb(M,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,[160,158,152]); for(let i=0;i<6;i++) bb(M,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,i%2?[26,24,20]:YEL); mesh(M);
    // a carrier on test, halfway up the ramp
    const f=1.93, t=f*2*PI; apc(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.9,tilt:sl}); }

  // ---------- the carrier in the open bay, nose out of the door ----------
  apc(AX1-1.5,BZ[OPEN],0,{s:1.1});
  { const L=[]; BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([160,158,152],.2)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,i%2?[26,24,20]:YEL); mesh(L); }

  // ---------- finish: corner trims, downpipes, lamps, rails, ladder ----------
  { const L=[],Q=[]; const lampAt=(F,s,yy)=>{ F.bb(L,s-.4,s+.4,yy,yy+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,yy-.12,yy,.12,.88,LT); };
    [AX0+1.2,AX1-1.2].forEach(x=>pipe(L,[[x,AE,AZ1+.45],[x,.2,AZ1+.45]],.13,W)); pipe(L,[[PX0+.6,PE,PZ1+.45],[PX0+.6,.2,PZ1+.45]],.13,W);
    // roof edge rail along the track
    const rail=(pts,yy)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.6,1.15].forEach(h=>L.push([bg([a[0],yy+h,a[1]],[b[0],yy+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,yy,z],[x,yy+1.15,z],.06,.06,4),[222,224,222]]); } } };
    rail([[AX0+.4,AZ1+.1],[AX1+.1,AZ1+.1],[AX1+.1,AZ0-.1],[HX+1.8,AZ0-.1]],y+1); rail([[PX0+.2,PZ1+.1],[PX1,PZ1+.1]],PE+1);
    // caged ladder up the paint shop corner
    const LF=face('z',PZ1); for(let yy=.5;yy<PE+1;yy+=.55) LF.bb(L,PX1-2.4,PX1-1.6,yy,yy+.09,.3,.42,DK); [PX1-2.45,PX1-1.6].forEach(s=>LF.bb(L,s,s+.1,.3,PE+1.6,.28,.44,DK)); [4,8,12].forEach(yy=>LF.bb(L,PX1-2.7,PX1-1.3,yy,yy+.12,.2,1.0,YEL));
    lampAt(face('z',PZ1),PX0+3.8,4.3); [[AX1+.1,AZ1+.1],[AX1+.1,AZ0-.1]].forEach(([x,z])=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,y+2.3,z));
    // transformer and gas bottles at the paint shop
    bb(L,PX0+.8,PX0+3.2,.1,2.2,PZ1+.6,PZ1+2.4,[96,120,112]); for(let i=0;i<5;i++) bb(L,PX0+.9+i*.45,PX0+1.1+i*.45,.3,2.0,PZ1+2.4,PZ1+2.7,[116,140,132]);
    mesh(L); mesh(Q,m.sign); }
  // ---------- props tight to the walls: wheels, drums, crates of parts ----------
  { const P=[]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,BLU],[AX1+6.6,AZ1+1.9,RED],[AX1+5.4,AZ1+2.5,BLU],[-5,AZ1+1.3,RED],[-6.2,AZ1+1.6,BLU]].forEach(q=>drum(P,...q));
    for(let i=0;i<3;i++) for(let j=0;j<2;j++){ const x=1.6+i*2.3,z=AZ1+1.6; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.9,z+.9,shade([150,122,84],.2)); bb(P,x-1.05,x+1.05,j*1.1+.42,j*1.1+.58,z-.95,z+.95,[96,76,50]); }
    mesh(P); tufts([[AX0-.6,AZ1+.8],[APRON+.3,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]); }
  mesh(L0); mesh(LQ,m.sign);

  // 8x8 armoured carrier pointing +X: sloped hull, four axles, small turret, team band on the turret
  function apc(x,z,turn,{y=0,s=1,tilt=0,hull=m.hull,dark=m.dark,burnt=0}={}){ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s);
    extrude([[-3.9,.95],[3.3,.95],[4.2,1.65],[3.6,2.2],[-3.2,2.45],[-3.95,2.0]],2.7,hull,0,h,.05);
    const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(sd=>{ L.push([at(cy(.66,.66,.46,14),wx,.66,sd*1.48,PI/2),[30,28,27]],[at(cy(.34,.34,.5,10),wx,.66,sd*1.5,PI/2),[110,116,80]]); })); [-1,1].forEach(sd=>{ L.push([at(GEO(7.4,.12,.4),0,1.55,sd*1.5),[84,94,60]]); for(let k=0;k<3;k++) L.push([at(GEO(.7,.6,.08),-1.8+k*1.4,1.95,sd*1.38),[88,98,64]]); });
    L.push([at(GEO(.8,.25,.4),4.05,1.7,-.9),[255,240,200]],[at(GEO(.8,.25,.4),4.05,1.7,.9),[255,240,200]],[at(GEO(1.0,.12,.9),-2.3,2.5,0),[70,74,60]],[at(GEO(.9,.12,.9),2.2,2.32,-.6),[70,74,60]]);
    [[-3,-1.6],[-.6,.5],[1.6,2.7]].forEach(([a,c],i)=>{ [-1,1].forEach(sd=>L.push([at(GEO(c-a,.72,.06),(a+c)/2,1.88,sd*1.4),[108,82,58]])); L.push([at(GEO(c-a,.06,1.3),(a+c)/2,2.47-(a>1?.1:0),i%2?.5:-.6),[108,82,58]]); }); const b=add(merge(L),m.any,0,0,0,h); add(cy(.82,.95,.55,12),hull,.4,2.62,0,h); add(cy(.97,.97,.16,12),burnt?dark:m.team,.4,2.42,0,h); add(at(cy(.08,.1,2.4,8),0,0,0,0,0,-PI/2),dark,1.7,2.72,0,h); add(cy(.25,.25,.3,8),dark,-.1,3.0,.3,h); return g; }
  function merge(L){ return H.merge(L); }
}});
}
