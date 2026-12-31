// British motor works (gb-garage), 4 × 4 tiles, finished building only: the same plan as `garage`. Kept: long assembly hall with four vehicle bays in the sun, one open
// with the 8x8 carrier, the test track on its roof, the taller paint shop with two stacks, the spiral test ramp with its glazed cab.
// British: a 1930s arterial-road factory. Long white front with bands of green metal windows and a stepped centre, red-brick ends with white courses, square brick stacks.
{
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=16;            // assembly hall box and wall height
const BZ=[-11.25,-3.75,3.75,11.25], DW=3.2, DH=10, OPEN=2;     // vehicle bays on +X: centres, half width, door height, the open one
const RD=11;                                                // depth of the open bay
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21;               // paint shop
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=AE, TURNS=4, CORE=31;  // spiral test ramp: centre, ramp radii, top, turns, core height
const STK=[[-17.4,-9.6,29],[-14.2,-9.6,27]];              // paint shop stacks: x, z, height
const APRON=17.6;                                           // edge of the bay aprons


registerBuilding({ id:'gb-garage', name:'British Vehicle Factory', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const C=GB(H), {flip}=C, {skin,STEEL,WARM,GLASS,THREE,add,extrude,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,hazard,shutter,unit,mesh,GEO,block,flat,silo,YEL,BLU,RED,CONC,CLAD,drum,wheel,tufts}=H;
  const W=C.STUC[2], DK=[52,60,66], LT=[255,226,160], GR=[44,104,78], FX=face('x',AX1), FZ=face('z',AZ1), BX=flip(face('x',AX0)), BZ0=flip(face('z',AZ0));
  // a band of green metal windows: panes, close green bars, white sill and hood
  const metal=(F,a,b,c,d,{nx=Math.round((b-a)/.8),ny=Math.round((d-c)/.75),big=4,warm=.13}={})=>{ const G=[],B=[]; F.bb(B,a,b,c,d,0,.04,[10,12,12]); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(G,a+(b-a)*i/nx+.03,a+(b-a)*(i+1)/nx-.03,c+(d-c)*j/ny+.03,c+(d-c)*(j+1)/ny-.03,.04,.1,shade(pick(H.R()<warm?WARM:GLASS),.35)); const L=[]; for(let i=0;i<=nx;i++){ const s=a+(b-a)*i/nx,k=i%big===0||i===nx?.13:.06; F.bb(L,s-k,s+k,c,d,.04,k>.1?.3:.18,shade(GR,.06)); } for(let j=0;j<=ny;j++){ const y=c+(d-c)*j/ny,k=j%ny?.05:.13; F.bb(L,a,b,y-k,y+k,.04,j%ny?.18:.3,shade(GR,.06)); } F.bb(L,a-.3,b+.3,c-.3,c-.1,0,.45,W); F.bb(L,a-.3,b+.3,d+.12,d+.36,0,.6,W); mesh(B,m.black); mesh(G,m.pane); mesh(L); return [a-.1,b+.1,c-.1,d+.1]; };

  // ---------- assembly hall: core, the open bay as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW];
    block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC);
    { const L=[]; for(let i=0;i<4;i++) bb(L,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(L,m.sign); skin(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,{cols:CLAD.map(q=>q.map(v=>v*.8)),mt:m.any}); const Q=[]; for(let i=0;i<5;i++) bb(Q,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(Q,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,[44,98,150]); bb(Q,AX1-RD+.4,AX1-RD+1.4,.2,4.4,b-2.4,b-.4,[176,180,176]); mesh(Q,m.inS); } }
  const y=flat(AX0,AX1,AZ0,AZ1,AE,{p:1.1});

  // sunlit front: white render, green window bands, stepped centre with fins and the name, green shutters
  { const hs=BZ.map(z=>[z-DW-.6,z+DW+.6,0,DH+.7]), w=[[AZ0+2.2,-8.3],[8.3,AZ1-2.2]].map(([a,b])=>metal(FX,a,b,12.9,15.1)); C.wall(FX,AZ0+1.4,AZ1-1.4,0,AE+1.2,'render',{holes:[...hs,...w]}); [[AZ0,AZ0+1.5],[AZ1-1.5,AZ1]].forEach(([a,b])=>C.wall(FX,a,b,0,AE+1.6,'red',{bands:C.courses(0,AE+1.6,3.4),d0:.1,d1:.5}));
    BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); FX.bx(a-.6,b+.6,DH,DH+.7,0,.9,m.steel); if(i===OPEN) shutter(FX,a,b,DH-1.4,DH,GR); else shutter(FX,a,b,.1,DH,GR); });
    // stepped centre: three steps up, close vertical fins, the board across them
    const L=[]; [[8.0,AE+2.6,.8],[6.4,AE+4.0,1.15],[4.4,AE+5.4,1.5]].forEach(([h,t,d])=>{ bx(AX1-1.2,AX1+d-.1,DH+1.6,t,-h,h,m.slab); const F=face('x',AX1+d-.1); C.wall(F,-h,h,DH+1.6,t,'render'); [face('z',h),flip(face('z',-h))].forEach(G=>C.wall(G,AX1-1.2,AX1+d-.1,DH+1.6,t,'render')); C.wall(flip(face('x',AX1-1.2)),-h,h,AE+1.1,t,'render'); F.bb(L,-h-.12,h+.12,t,t+.3,-d-1.1,.22,W); });
    const F=face('x',AX1+1.4); [-3.6,-1.8,0,1.8,3.6].forEach(s=>F.bb(L,s-.2,s+.2,AE+2.7,AE+6.3,-.3,.35,shade(GR,.05))); mesh(L); C.hsign(face('x',AX1+1.5),0,14.45,'MOTOR WORKS',{size:1.5,pad:.5,bg:C.SIGNGRN}); C.teamline(face('x',AX1+1.4),-4.4,4.4,AE+1.6,{h:.5,d:.25}); [[-AZ1+1.4,-8],[8,AZ1-1.4]].forEach(([a,b])=>C.teamline(FX,a,b,AE+.5,{h:.45})); }
  // shaded end: red brick with white courses and two storeys of green windows
  { const hs=[metal(FZ,AX0+1.4,4.2,3.0,6.4),metal(FZ,AX0+1.4,4.2,8.4,11.2),metal(FZ,AX0+1.4,4.2,12.9,15),metal(FZ,6.4,11.4,8.4,15,{ny:8}),[6.8,10.9,0,5.4]]; C.fandoor(FZ,8.85,{w:2,h:2.8,q:C.DGREEN}); C.wall(FZ,AX0,AX1,0,1.2,'portland',{holes:hs}); C.wall(FZ,AX0,AX1,1.2,AE+1.2,'red',{bands:[2.2,7.4,12],holes:hs}); C.teamline(FZ,AX0,AX1,AE+.5,{h:.45}); [AX0+.5,5.3,AX1-.5].forEach(s=>C.wall(FZ,s-.5,s+.5,0,AE+1.6,'red',{bands:C.courses(0,AE+1.6,3.4),d0:.1,d1:.5,len:1})); }
  C.wall(BZ0,AX0,AX1,0,AE+1.2,'red',{bands:C.courses(0,AE,4)}); C.wall(BX,PZ1,AZ1,0,AE+1.2,'red',{bands:C.courses(0,AE,4)}); C.wall(BX,AZ0,PZ0,0,AE+1.2,'red',{bands:C.courses(0,AE,4)});
  { const L=[]; [[AX0-.4,AX1+.4,AZ1-.45,AZ1+.42],[AX1-.45,AX1+.42,AZ0-.4,AZ1+.4],[AX0-.4,AX1+.4,AZ0-.42,AZ0+.45],[AX0-.42,AX0+.45,AZ0-.4,AZ1+.4]].forEach(([a,b,c,d])=>{ const k=b-a>d-c,n=Math.round((k?b-a:d-c)/1.8); for(let i=0;i<n;i++) k?bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,AE+1.1,AE+1.4,c,d,shade(W,.06)):bb(L,a,b,AE+1.1,AE+1.4,c+(d-c)*i/n+.02,c+(d-c)*(i+1)/n-.02,shade(W,.06)); }); mesh(L); }

  // ---------- roof test track ----------
  { const L=[],w=3.4,a0=AX0+.6,a1=AX1-.6,c0=AZ0+.6,c1=AZ1-.6; const tile=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/2.4)),nz=Math.max(1,Math.round((z1-z0)/2.4)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+(x1-x0)*i/nx+.03,x0+(x1-x0)*(i+1)/nx-.03,y,y+.14,z0+(z1-z0)*j/nz+.03,z0+(z1-z0)*(j+1)/nz-.03,shade([64,66,70],.18)); };
    tile(a0,a1,c0,c0+w); tile(a0,a1,c1-w,c1); tile(a0,a0+w,c0+w,c1-w); tile(a1-w,a1,c0+w,c1-w); mesh(L);
    const K=[]; [[a0+w,c0+w],[a1-w,c0+w],[a0+w,c1-w],[a1-w,c1-w]].forEach(([x,z])=>{ for(let i=0;i<6;i++){ bb(K,x-.2,x+.2,y,y+.32,z+(z<0?1:-1)*(i*.7)-.32,z+(z<0?1:-1)*(i*.7)+.32,i%2?[236,236,230]:[198,48,34]); bb(K,x+(x<0?1:-1)*(i*.7)-.32,x+(x<0?1:-1)*(i*.7)+.32,y,y+.32,z-.2,z+.2,i%2?[198,48,34]:[236,236,230]); } });
    for(let i=0;i<9;i++) bb(K,AX1-.6-w/2-.08,AX1-.6-w/2+.08,y+.14,y+.17,c0+w+1+i*2.3,c0+w+2.2+i*2.3,[236,236,230]); for(let i=0;i<6;i++) bb(K,a0+w+.6+i*2.3,a0+w+1.8+i*2.3,y+.14,y+.17,c1-w/2-.08,c1-w/2+.08,[236,236,230]); mesh(K);
    // centre island: skylights and plant
    const S=[]; for(let r=0;r<3;r++) for(let i=0;i<8;i++){ const x=a0+w+1.4+r*3.6,z=c0+w+1.4+i*2.6; bb(S,x-1.1,x+1.1,y,y+.5,z-.95,z+.95,[150,152,150]); bb(S,x-.95,x+.95,y+.5,y+.62,z-.8,z+.8,shade(pick([[86,122,134],[70,104,118],[96,134,144]]),.3)); } mesh(S); unit(AX0+w+4.8,y,AZ1-w-3.4,3.0,1.4,3.6,2); unit(AX0+w+1.8,y,AZ0+w+2.2,2.4,1.2,2.6,1); apc(a1-w/2,-4,-PI/2,{y:y+.14,s:.95}); }

  // ---------- paint shop: red-brick box with arched windows, green filter houses, two square stacks ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); const F=face('z',PZ1); const yp=flat(PX0,PX1,PZ0,PZ1,PE,{p:.6,o:.1}); C.millfront(F,PX0,PX1,0,PE,{nx:3,ny:4,w:2.1,warm:.12}); C.millfront(flip(face('x',PX0)),PZ0,PZ1,0,PE,{nx:5,ny:4,w:2.1}); C.wall(flip(face('z',PZ0)),PX0,PX1,0,PE,'red',{bands:C.courses(0,PE,4)}); C.wall(face('x',PX1),PZ0,PZ1,AE,PE,'red',{bands:[PE-1.2]});
    C.faces({x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}).forEach(([G,a,b],i)=>{ C.battlement(G,a,b,PE,{kind:'red',w:2.4,g:1.4,h:.8,cap:C.PORT[2],e0:.2,e1:.2}); if(i<2) C.teamline(G,a,b,PE-1.75,{h:.45,d:.55}); });
    const U=[]; [[-17.6,1.2],[-13,1.2],[-17.6,-4.4],[-13,-4.4]].forEach(([x,z])=>{ bb(U,x-1.8,x+1.8,yp,yp+2.4,z-2.1,z+2.1,shade(GR,.1)); for(let i=0;i<5;i++) bb(U,x+1.8,x+1.92,yp+.3,yp+2.1,z-1.8+i*.8,z-1.35+i*.8,[24,30,28]); bb(U,x-1.95,x+1.95,yp+2.4,yp+2.65,z-2.25,z+2.25,shade([58,124,96],.1)); }); mesh(U); STK.forEach(([x,z,h],i)=>C.millstack(x,z,h+2,1.9,{y0:yp,taper:.82,bands:[.55]})); }

  // ---------- spiral test ramp: white-edged concrete helix climbing to the roof track, glass cab ----------
  { const N=Math.round(TURNS*24), rm=(HRI+HRO)/2, L=[],P=[],Kp=[], sl=Math.atan2(HTOP/TURNS,2*PI*rm);
    for(let i=0;i<N;i++){ const t=(i+.5)/N*TURNS*2*PI, yy=HTOP*(i+.5)/N, ch=2*PI*rm/24+.06;
      const g=GEO(HRO-HRI,.5,ch); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(CONC),.12)]);
      const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(CONC),.15)]);
      const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); Kp.push([k,i%2?[30,28,26]:W]);
      const d=GEO(.1,.04,.9); d.rotateX(-sl); d.rotateY(-t); d.translate(HX+Math.cos(t)*rm,yy+.02,HZ+Math.sin(t)*rm); if(i%2) Kp.push([d,[236,236,230]]); }
    mesh(L); mesh(P); mesh(Kp);
    // outer columns and the core: plated cylinder carrying the glazed control cab
    const C=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2; C.push([at(cy(.32,.36,HTOP,10),HX+Math.cos(t)*(HRO-.5),HTOP/2,HZ+Math.sin(t)*(HRO-.5)),shade([184,182,176],.1)]); } mesh(C);
    silo(HX,HZ,HRI-.15,CORE-3.6,{q:[188,186,180],dome:0,rows:13,n:14});
    const cy0=CORE-3.6, R0=3.0, G=[], Q=[]; add(cy(R0+.2,HRI,.6,16),m.slab,HX,cy0+.3,HZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; [[cy0+.7,cy0+1.6],[cy0+1.7,cy0+2.6]].forEach(([a,b])=>G.push([at(GEO(2*R0*Math.tan(PI/16)-.12,b-a-.1,.14),HX+Math.cos(t)*R0,(a+b)/2,HZ+Math.sin(t)*R0,0,-t+PI/2,0),shade(pick(H.R()<.15?WARM:[[72,120,132],[92,142,150],[54,96,110]]),.3)])); } mesh(G,m.pane);
    add(cy(R0-.1,R0-.1,2.1,16),m.black,HX,cy0+1.65,HZ); add(cy(R0+.45,R0+.3,.4,16),m.signW,HX,cy0+2.9,HZ); add(cy(R0+.12,R0+.12,.5,16),m.team,HX,cy0+.7,HZ); add(cy(1.2,1.4,.6,10),m.plateG,HX,cy0+3.4,HZ);
    for(let k=0;k<8;k++){ const t=k/8*2*PI; Q.push([at(GEO(.12,2,.12),HX+Math.cos(t)*(R0+.06),cy0+1.65,HZ+Math.sin(t)*(R0+.06)),DK]); } Q.push([bg([HX,cy0+3.6,HZ],[HX,cy0+7,HZ],.07,.04,5),[226,230,224]]); mesh(Q); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,cy0+7.05,HZ);
    // bridge from the ramp top onto the roof track, ramp mouth at the ground
    const Bd=[]; bb(Bd,HX-1.6,HX+1.6,HTOP-.4,HTOP+.12,HZ+HRO-.4,AZ0+.8,[170,168,162]); [HX-1.6,HX+1.6].forEach(x=>{ [.6,1.15].forEach(h=>Bd.push([bg([x,HTOP+h,HZ+HRO-.4],[x,HTOP+h,AZ0+.8],.06,.06,4),W])); }); mesh(Bd);
    const M=[]; bb(M,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,[160,158,152]); for(let i=0;i<6;i++) bb(M,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,i%2?[26,24,20]:YEL); mesh(M);
    // a carrier on test, halfway up the ramp
    const f=1.93, t=f*2*PI; apc(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.9,tilt:sl}); }

  // ---------- the carrier in the open bay, door slabs, canopy, lamps, rails ----------
  apc(AX1-1.5,BZ[OPEN],0,{s:1.1});
  { const L=[],Q=[]; BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([160,158,152],.2)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,i%2?[26,24,20]:YEL);
    for(let i=0;i<16;i++) FX.bb(L,AZ0+1.4+i*1.7+.02,AZ0+1.4+(i+1)*1.7-.02,DH+.85,DH+1.15,0,2.5,shade(W,.06)); FX.bb(L,AZ0+1.3,AZ1-1.3,DH+.75,DH+1.3,2.3,2.62,shade(GR,.05)); BZ.forEach(z=>FX.bb(Q,z-2.4,z+2.4,DH+.72,DH+.85,.9,2,LT));
    const rail=(pts,yy)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.5,1].forEach(h=>L.push([bg([a[0],yy+h,a[1]],[b[0],yy+h,b[1]],.06,.06,4),W])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,yy,z],[x,yy+1,z],.06,.06,4),W]); } } }; rail([[AX0+.4,AZ1-.1],[AX1-.1,AZ1-.1],[AX1-.1,8.4]],AE+1.4); rail([[AX1-.1,-8.4],[AX1-.1,AZ0+.1]],AE+1.4);
    [[FZ,AX0+.5],[FZ,5.3]].forEach(([F,s])=>{ F.bb(L,s-.4,s+.4,7.3,7.6,0,1.1,DK); F.bb(Q,s-.32,s+.32,7.18,7.3,.3,1.04,LT); }); mesh(L); mesh(Q,m.sign); }
  { const P=[]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,BLU],[AX1+6.6,AZ1+1.9,RED],[AX1+5.4,AZ1+2.5,BLU],[-5,AZ1+1.3,RED],[-6.2,AZ1+1.6,BLU]].forEach(q=>drum(P,...q));
    for(let i=0;i<3;i++) for(let j=0;j<2;j++){ const x=1.6+i*2.3,z=AZ1+1.6; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.9,z+.9,shade([150,122,84],.2)); bb(P,x-1.05,x+1.05,j*1.1+.42,j*1.1+.58,z-.95,z+.95,[96,76,50]); }
    mesh(P); tufts([[AX0-.6,AZ1+.8],[APRON+.3,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]); }
  function apc(x,z,turn,{y=0,s=1,tilt=0,hull=m.hull,dark=m.dark,burnt=0}={}){ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s);
    extrude([[-3.9,.95],[3.3,.95],[4.2,1.65],[3.6,2.2],[-3.2,2.45],[-3.95,2.0]],2.7,hull,0,h,.05);
    const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(sd=>{ L.push([at(cy(.66,.66,.46,14),wx,.66,sd*1.48,PI/2),[30,28,27]],[at(cy(.34,.34,.5,10),wx,.66,sd*1.5,PI/2),[110,116,80]]); })); [-1,1].forEach(sd=>{ L.push([at(GEO(7.4,.12,.4),0,1.55,sd*1.5),[84,94,60]]); for(let k=0;k<3;k++) L.push([at(GEO(.7,.6,.08),-1.8+k*1.4,1.95,sd*1.38),[88,98,64]]); });
    L.push([at(GEO(.8,.25,.4),4.05,1.7,-.9),[255,240,200]],[at(GEO(.8,.25,.4),4.05,1.7,.9),[255,240,200]],[at(GEO(1.0,.12,.9),-2.3,2.5,0),[70,74,60]],[at(GEO(.9,.12,.9),2.2,2.32,-.6),[70,74,60]]);
    const b=add(merge(L),m.any,0,0,0,h); add(cy(.82,.95,.55,12),hull,.4,2.62,0,h); add(cy(.97,.97,.16,12),burnt?dark:m.team,.4,2.42,0,h); add(at(cy(.08,.1,2.4,8),0,0,0,0,0,-PI/2),dark,1.7,2.72,0,h); add(cy(.25,.25,.3,8),dark,-.1,3.0,.3,h); return g; }
  function merge(L){ return H.merge(L); }
} });
}
