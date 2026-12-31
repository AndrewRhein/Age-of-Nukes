// German vehicle factory (de-garage), 4 × 4 tiles: the same plan as `garage`. Kept: the assembly hall with four tall vehicle bays to the sun, one open
// with an armoured carrier inside, the taller paint shop with filter houses and two exhaust stacks, the concrete spiral test ramp with the glazed
// control cab on its core, the test track on the roof with a carrier on it.
// German: a Bauhaus factory. White cubes on a dark clinker foot, long ribbon windows in thin black steel, a corner stair all in glass, a saw-tooth
// roof with its glass to the sun, solar rows on the paint shop, round clinker stacks, the name FAHRZEUGBAU in vertical black capitals on a yellow board.
{
// ---------- every number (metres) ----------
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=16, SHZ=-9.2;                 // assembly hall, start of the saw-tooth roof (the test track runs beside it)
const BZ=[-11.25,-3.75,3.75,11.25], DW=3.2, DH=10, OPEN=2, RD=11;       // vehicle bays: centres, half width, door height, the open one, its depth
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21;                          // paint shop
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=AE, TURNS=4, CORE=31;    // spiral test ramp: centre, radii, top, turns, core height
const STK=[[-17.4,-10.6,30],[-14.2,-10.6,28]];                          // paint shop stacks

registerBuilding({ id:'de-garage', name:'German Vehicle Factory', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const C=DE(H), {flip}=C, {skin,CONC,CLAD,STEEL,WARM,THREE,add,extrude,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,shutter,mesh,GEO,block,flat,silo,YEL,drum,wheel,tufts}=H;
  const W=[238,235,226], DK=[48,52,56], LT=[255,226,160], L=[], Q=[], FX=face('x',AX1), FZ=face('z',AZ1), KL={bands:[]};
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- assembly hall: solid core with the open bay as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW];
    block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC);
    const S=[]; for(let i=0;i<4;i++) bb(S,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(S,m.sign); skin(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,{cols:CLAD.map(q=>q.map(v=>v*.8)),mt:m.any}); const I=[]; for(let i=0;i<5;i++) bb(I,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(I,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,C.TANNE); mesh(I,m.inS); }
  // sunny front: white piers, green shutters with striped edges, a yellow number over each bay, one long ribbon of glass turning the corner
  { const hs=[[AZ0+.5,AZ1,0,DH+.7]]; BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); FX.bx(a-.6,b+.6,DH,DH+.7,0,.7,m.steel); if(i===OPEN) shutter(FX,a,b,DH-1.4,DH,C.MOOS); else shutter(FX,a,b,.1,DH,C.MOOS); C.hsign(FX,z,12.15,String(4-i),{size:.92,pad:.75}); });
    [-14.95,-7.5,0,7.5,14.95].forEach(z=>{ for(let j=0;j<6;j++) FX.bb(L,z-.55,z+.55,j*1.72+.03,(j+1)*1.72,0,.72,shade(j?pick(C.WEISSF):pick(C.KLINKER),.1)); });
    hs.push(C.bandfenster(FX,AZ0+.9,AZ1-.02,13.35,15.35,{ny:2,w:1.1,warm:.16})); C.wall(FX,AZ0,AZ1,DH+.7,AE-.05,'weiss',{holes:hs}); FX.bb(L,AZ0-.2,AZ1+.2,DH+.7,DH+1.0,0,2.2,W); FX.bb(L,AZ0-.2,AZ1+.2,DH+.62,DH+.72,0,2.1,DK); BZ.forEach(z=>FX.bb(Q,z-2.4,z+2.4,DH+.5,DH+.62,.8,1.8,LT)); trim(FX,AZ0,AZ1,AE-.35,.42); }
  // shaded front: glass stair at the corner, ribbon windows, clinker foot, entrance under a thin slab
  { const g=C.glashaut(FZ,6.2,AX1-.02,.4,15.35,{w:1.13,floor:3.3,warm:.2}), r=[13.35,8.9,4.45].map(y=>C.bandfenster(FZ,AX0+.9,5.2,y-(y>13?0:.1),y+2.0,{ny:2,w:1.1,warm:.24})); L.push([at(GEO(.24,15,.24),AX1+.08,7.9,AZ1+.08),DK]); const hs=[g,...r,[-1.9,.9,0,3.2]];
    C.wall(FZ,AX0,AX1,.02,2.3,'klinker',{holes:hs}); C.wall(FZ,AX0,AX1,2.3,AE-.05,'weiss',{holes:hs}); C.doors(FZ,-.5,2.0,2.8,{q:C.TANNE}); FZ.bb(L,-2.6,1.6,3.25,3.5,0,1.9,W); FZ.bb(L,-1.8,.8,0,.18,0,1.4,[190,190,184]); trim(FZ,AX0,AX1,AE-.35,.42);
    [flip(face('z',AZ0))].forEach(F=>C.wall(F,AX0,AX1,.02,AE,'weiss',{})); C.wall(flip(face('x',AX0)),PZ1,AZ1,.02,AE,'weiss',{}); C.wall(flip(face('x',AX0)),AZ0,PZ0,.02,AE,'weiss',{}); }

  // ---------- roof: four teeth of glass to the sun, the test track beside them ----------
  { C.shedreihe(AX0,AX1-.3,SHZ,AZ1,AE,4,5.2,{mat:'pfanne',cols:C.WEISSF,warm:.12}); const y=flat(AX0,AX1,AZ0,SHZ,AE,{p:.9}), S=[], n=8; for(let i=0;i<n;i++) for(let j=0;j<2;j++) bb(S,AX0+.6+i*2.47+.03,AX0+.6+(i+1)*2.47-.03,y,y+.14,AZ0+.7+j*2.1+.03,AZ0+.7+(j+1)*2.1-.03,shade([64,66,70],.18));
    for(let i=0;i<8;i++) bb(S,AX0+1.2+i*2.4,AX0+2.4+i*2.4,y+.14,y+.18,AZ0+2.72,AZ0+2.88,[236,236,230]); for(let i=0;i<16;i++) bb(S,AX0+.6+i*1.23,AX0+.6+(i+1)*1.23,y,y+.34,SHZ-1.0,SHZ-.7,i%2?C.SCHWARZ:C.GELB); mesh(S); apc(2.2,AZ0+2.8,PI,{y:y+.14,s:.95}); }

  // ---------- paint shop: white cube, solar rows in front of the filter houses, two clinker stacks, the name on a tall board ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); const yp=flat(PX0,PX1,PZ0,PZ1,PE,{p:.9}), F=face('z',PZ1), B=flip(face('x',PX0)), N=flip(face('z',PZ0)), g=C.bandfenster(F,PX0+3.2,PX1-1,16.6,19.0,{ny:2,warm:.12}), hs=[g,...[3.4,7.8,12.2].map(y=>C.bandfenster(F,PX0+3.2,PX1-1,y,y+1.9,{ny:2,warm:.2}))];
    C.wall(F,PX0,PX1,.02,2.3,'klinker',{}); C.wall(F,PX0,PX1,2.3,PE,'weiss',{holes:hs}); [[B,PZ0,PZ1],[N,PX0,PX1]].forEach(([G,a,b])=>{ const h=[C.bandfenster(G,a+1.2,b-1.2,16.6,18.8,{ny:2}),C.bandfenster(G,a+1.2,b-1.2,8,10,{ny:2})]; C.wall(G,a,b,.02,2.3,'klinker',{}); C.wall(G,a,b,2.3,PE,'weiss',{holes:h}); }); C.wall(face('x',PX1),PZ0,PZ1,AE,PE,'weiss',{}); trim(F,PX0,PX1,PE-.7,.5); trim(face('x',PX1),PZ0,PZ1,PE-.7,.5);
    const U=[]; [-17.2,-11.4].forEach(x=>{ const z=-6; bb(U,x-2.2,x+2.2,yp,yp+2.6,z-2.2,z+2.2,[206,210,210]); for(let i=0;i<5;i++){ bb(U,x+2.2,x+2.32,yp+.3,yp+2.3,z-1.9+i*.8,z-1.4+i*.8,[60,66,70]); bb(U,x-1.9+i*.8,x-1.4+i*.8,yp+.3,yp+2.3,z+2.2,z+2.32,[60,66,70]); } bb(U,x-2.3,x+2.3,yp+2.6,yp+2.8,z-2.3,z+2.3,STEEL[1]); }); STK.forEach(([x,z])=>bb(U,x-.6,x+.6,yp+1.2,yp+2.2,z,-8,[176,184,188])); mesh(U);
    STK.forEach(([x,z,h])=>C.schlot(x,z,h,1.05,{})); C.pvreihen(PX0+1,PX1-.9,-2.6,PZ1-.8,yp,{step:2.3,d:1.6,w:1.2}); C.bladesign(F,-18.4,20.4,'FAHRZEUGBAU',{size:1.12,out:.4}); }

  // ---------- spiral test ramp: concrete helix round a white core, climbing to the roof track ----------
  { const N=Math.round(TURNS*24), rm=(HRI+HRO)/2, L=[],P=[],Kp=[], sl=Math.atan2(HTOP/TURNS,2*PI*rm);
    for(let i=0;i<N;i++){ const t=(i+.5)/N*TURNS*2*PI, yy=HTOP*(i+.5)/N, ch=2*PI*rm/24+.06;
      const g=GEO(HRO-HRI,.5,ch); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(CONC),.12)]);
      const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(CONC),.15)]);
      const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); Kp.push([k,i%2?[30,28,26]:YEL]);
      const d=GEO(.1,.04,.9); d.rotateX(-sl); d.rotateY(-t); d.translate(HX+Math.cos(t)*rm,yy+.02,HZ+Math.sin(t)*rm); if(i%2) Kp.push([d,[236,236,230]]); }
    mesh(L); mesh(P); mesh(Kp);
    // outer columns and the core: plated cylinder carrying the glazed control cab
    const C=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2; C.push([at(cy(.32,.36,HTOP,10),HX+Math.cos(t)*(HRO-.5),HTOP/2,HZ+Math.sin(t)*(HRO-.5)),shade([184,182,176],.1)]); } mesh(C);
    silo(HX,HZ,HRI-.15,CORE-3.6,{q:[238,235,226],dome:0,rows:13,n:14});
    const cy0=CORE-3.6, R0=3.0, G=[], Q=[]; add(cy(R0+.2,HRI,.6,16),m.slab,HX,cy0+.3,HZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; [[cy0+.7,cy0+1.6],[cy0+1.7,cy0+2.6]].forEach(([a,b])=>G.push([at(GEO(2*R0*Math.tan(PI/16)-.12,b-a-.1,.14),HX+Math.cos(t)*R0,(a+b)/2,HZ+Math.sin(t)*R0,0,-t+PI/2,0),shade(pick(H.R()<.15?WARM:[[72,120,132],[92,142,150],[54,96,110]]),.3)])); } mesh(G,m.pane);
    add(cy(R0-.1,R0-.1,2.1,16),m.black,HX,cy0+1.65,HZ); add(cy(R0+.45,R0+.3,.4,16),m.steel,HX,cy0+2.9,HZ); add(cy(R0+.12,R0+.12,.5,16),m.team,HX,cy0+.7,HZ); add(cy(1.2,1.4,.6,10),m.plateG,HX,cy0+3.4,HZ);
    for(let k=0;k<8;k++){ const t=k/8*2*PI; Q.push([at(GEO(.12,2,.12),HX+Math.cos(t)*(R0+.06),cy0+1.65,HZ+Math.sin(t)*(R0+.06)),DK]); } Q.push([bg([HX,cy0+3.6,HZ],[HX,cy0+7,HZ],.07,.04,5),[190,198,202]]); mesh(Q); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,cy0+7.05,HZ);
    // bridge from the ramp top onto the roof track, ramp mouth at the ground
    const Bd=[]; bb(Bd,HX-1.6,HX+1.6,HTOP-.4,HTOP+.12,HZ+HRO-.4,AZ0+.8,[170,168,162]); [HX-1.6,HX+1.6].forEach(x=>{ [.6,1.15].forEach(h=>Bd.push([bg([x,HTOP+h,HZ+HRO-.4],[x,HTOP+h,AZ0+.8],.06,.06,4),YEL])); }); mesh(Bd);
    const M=[]; bb(M,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,[160,158,152]); for(let i=0;i<6;i++) bb(M,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,i%2?[26,24,20]:YEL); mesh(M);
    // a carrier on test, halfway up the ramp
    const f=1.93, t=f*2*PI; apc(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.9,tilt:sl}); }

  apc(AX1-1.5,BZ[OPEN],0,{s:1.1});
  { const L=[]; BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([160,158,152],.2)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,i%2?[26,24,20]:YEL); mesh(L); }

  // ---------- finish: rails, downpipes, lamps, props ----------
  { const rail=(pts,yy)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.6,1.15].forEach(h=>L.push([bg([a[0],yy+h,a[1]],[b[0],yy+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,yy-.2,z],[x,yy+1.15,z],.06,.06,4),YEL]); } } };
    rail([[AX1+.1,SHZ-.6],[AX1+.1,AZ0-.1],[HX+1.8,AZ0-.1]],AE+.9); C.downpipe(face('z',PZ1),[PX1-.5],.1,PE-.6,{q:[92,98,102]}); C.downpipe(FZ,[AX0+.3],.1,AE-.6,{q:[92,98,102]}); lampAt(face('z',PZ1),PX0+8,5.9); lampAt(FZ,3.4,3.9); lampAt(FZ,-6.6,3.6);
    bb(L,PX0+3.8,PX0+6.2,.1,2.2,PZ1+.6,PZ1+2.4,[96,120,112]); for(let i=0;i<5;i++) bb(L,PX0+3.9+i*.45,PX0+4.1+i*.45,.3,2.0,PZ1+2.4,PZ1+2.7,[116,140,132]); mesh(L); mesh(Q,m.sign);
    const P=[], RD=[168,60,40]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,C.MOOS],[AX1+6.6,AZ1+1.9,RD],[AX1+5.4,AZ1+2.5,YEL],[-5,AZ1+1.3,RD],[-6.2,AZ1+1.6,C.MOOS]].forEach(q=>drum(P,...q)); for(let i=0;i<2;i++) for(let j=0;j<2;j++){ const x=2.4+i*2.3,z=AZ1+1.6; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.9,z+.9,shade(C.LAERCHE[0],.2)); bb(P,x-1.05,x+1.05,j*1.1+.42,j*1.1+.58,z-.95,z+.95,[96,76,50]); }
    mesh(P); tufts([[AX0-.6,AZ1+.8],[17.9,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]); }

  // 8x8 armoured carrier pointing +X: sloped hull, four axles, small turret, team band on the turret
  function apc(x,z,turn,{y=0,s=1,tilt=0,hull=m.hull,dark=m.dark,burnt=0}={}){ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s);
    extrude([[-3.9,.95],[3.3,.95],[4.2,1.65],[3.6,2.2],[-3.2,2.45],[-3.95,2.0]],2.7,hull,0,h,.05);
    const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(sd=>{ L.push([at(cy(.66,.66,.46,14),wx,.66,sd*1.48,PI/2),[30,28,27]],[at(cy(.34,.34,.5,10),wx,.66,sd*1.5,PI/2),[110,116,80]]); })); [-1,1].forEach(sd=>{ L.push([at(GEO(7.4,.12,.4),0,1.55,sd*1.5),[84,94,60]]); for(let k=0;k<3;k++) L.push([at(GEO(.7,.6,.08),-1.8+k*1.4,1.95,sd*1.38),[88,98,64]]); });
    L.push([at(GEO(.8,.25,.4),4.05,1.7,-.9),[255,240,200]],[at(GEO(.8,.25,.4),4.05,1.7,.9),[255,240,200]],[at(GEO(1.0,.12,.9),-2.3,2.5,0),[70,74,60]],[at(GEO(.9,.12,.9),2.2,2.32,-.6),[70,74,60]]);
    const b=add(H.merge(L),m.any,0,0,0,h); add(cy(.82,.95,.55,12),hull,.4,2.62,0,h); add(cy(.97,.97,.16,12),burnt?dark:m.team,.4,2.42,0,h); add(at(cy(.08,.1,2.4,8),0,0,0,0,0,-PI/2),dark,1.7,2.72,0,h); add(cy(.25,.25,.3,8),dark,-.1,3.0,.3,h); return g; }
} });
}
