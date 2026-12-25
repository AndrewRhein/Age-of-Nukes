// Iranian vehicle factory (ir-garage), 4 × 4 tiles: the same plan as `garage`. Kept: the long assembly hall with four tall vehicle bays to the
// sun, one open with an 8x8 carrier inside, the taller paint shop with filter houses and two stacks, the concrete spiral test ramp with a
// carrier on it and the glazed round cab on its core.
// Iranian: four pale pointed vaults with turquoise ribs and glazed gables, one over each bay; every bay is a tiled pointed gate between brick
// piers, over them the board خودروسازی (vehicle factory); sand concrete side wall with deep pointed bays and a tile frieze; paint shop in brick
// with glazed diamonds, merlons, swamp coolers and round brick stacks with rings of tile.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=14.6, VTH=4.9;  // assembly hall box, springing of its vaults, their rise
const BZ=[-11.25,-3.75,3.75,11.25], DW=2.9, DH=10, OPEN=2;     // vehicle bays on +X: centres, half width, door height, the open one
const RD=11;                                                // depth of the open bay
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21;               // paint shop
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=16, TURNS=4, CORE=31;  // spiral test ramp: centre, ramp radii, top, turns, core height
const STK=[[-17.4,-9.6,29],[-14.2,-9.6,27]];              // paint shop stacks: x, z, height
const APRON=17.6, PIER=[-15,-7.5,0,7.5,15];                 // edge of the bay aprons, piers between the bays
const GATE={w:6.72,h:11.3,d:.9,bk:.5,yb:AE,b:.5,aw:5.3,ah:9.8,open:1,glaze:0};   // tiled gate in each bay
const U0=7.2, U1=12.3;                                      // deep bays on the shaded side
const hall={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1}, paint={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}, cab={x0:HX-3,x1:HX+3,z0:HZ-3,z1:HZ+3,r:2.99};
const RF={ hall:{kind:'vault',...hall,y:AE,h:VTH,ax:'x',n:4,lights:3,ends:'glass',pattern:'ribs',ov:.45}, paint:{kind:'flat',...paint,y:PE,over:.35,p:.9,ax:'z',frieze:1,merlons:{w:1.6,h:1.15}}, cab:{kind:'flat',...cab,y:CORE-.7,over:.75,p:.4,band:0,t:1.4,merlons:{w:1.1,h:.8}} };
const FW=[[-6.2,1.2],[2.3,1.2],[6.2,1.2],[10.4,1.2]];                  // windows of the shaded side
const DK=[52,60,66], LT=[255,226,160], SHUT=[44,140,130];

const kit=H=>{
  const C=IR(H), {flip}=C; RF.hall.cols=C.TRAV; const {THREE,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,group,extrude,add,hazard,shutter,glaze}=H, FX=face('x',AX1), FZ=face('z',AZ1);
  // 8x8 armoured carrier pointing +X: sloped hull, four axles, small turret, team band on the turret
  const apc=(x,z,turn,{y=0,s=1,tilt=0,hull=C.hullm(),dark=m.dark,burnt=0}={})=>{ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s);
    extrude([[-3.9,.95],[3.3,.95],[4.2,1.65],[3.6,2.2],[-3.2,2.45],[-3.95,2.0]],2.7,hull,0,h,.05);
    const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(sd=>{ L.push([at(cy(.66,.66,.46,14),wx,.66,sd*1.48,PI/2),[30,28,27]],[at(cy(.34,.34,.5,10),wx,.66,sd*1.5,PI/2),[150,142,112]]); })); [-1,1].forEach(sd=>{ L.push([at(GEO(7.4,.12,.4),0,1.55,sd*1.5),[146,138,108]]); for(let k=0;k<3;k++) L.push([at(GEO(.7,.6,.08),-1.8+k*1.4,1.95,sd*1.38),[164,154,122]]); });
    L.push([at(GEO(.8,.25,.4),4.05,1.7,-.9),[255,240,200]],[at(GEO(.8,.25,.4),4.05,1.7,.9),[255,240,200]],[at(GEO(1.0,.12,.9),-2.3,2.5,0),[122,114,90]],[at(GEO(.9,.12,.9),2.2,2.32,-.6),[122,114,90]]);
    const b=add(H.merge(L),m.any,0,0,0,h); add(cy(.82,.95,.55,12),hull,.4,2.62,0,h); add(cy(.97,.97,.16,12),burnt?dark:m.team,.4,2.42,0,h); add(at(cy(.08,.1,2.4,8),0,0,0,0,0,-PI/2),dark,1.7,2.72,0,h); add(cy(.25,.25,.3,8),dark,-.1,3.0,.3,h); return g; };
  const piers=(h=[AE,AE,AE,AE,AE],{cols=C.BUFF,v=.14}={})=>{ const L=[]; PIER.forEach((z,k)=>{ for(let y=0;y<h[k]-.1;y+=.8) FX.bb(L,Math.max(AZ0,z-.4),Math.min(AZ1,z+.4),y+.02,Math.min(h[k],y+.8)-.02,0,1.15,shade(pick(y<1?C.BASE:cols),v)); }); mesh(L); };
  // shaded side in sand concrete: pointed windows and a staff door below, a row of deep pointed bays above, tile frieze. x1 = how far it is finished
  const bands=(x1=AX1,{glass=1}={})=>{ const W=FW.filter(([s])=>s+1.5<x1), hs=[...C.archholes(W,2.2,4.6),[-3.2,-.8,0,3]], n=Math.round((x1-AX0)/3.4); C.wall(FX,AZ0,AZ1,GATE.h,AE,'conc',{}); C.archwins(FZ,W,2.2,4.6,{glass,warm:.25,ny:3}); if(glass) C.doors(FZ,-2,1.9,2.9,{}); else FZ.bx(-3.2,-.8,.05,3,0,.05,m.black); C.wall(FZ,AX0,x1,.02,1,'base',{holes:hs}); C.wall(FZ,AX0,x1,1,U0,'conc',{holes:hs}); C.eggcrate(FZ,AX0+.1,x1-(x1===AX1?.1:0),U0,U1,{nx:n,ny:1,d:.7,t:.55,cols:C.TRAV,glass,tile:glass,sill:.12}); if(!glass) FZ.bx(AX0+.2,x1-.2,U0+.3,U1-.9,-.05,.03,m.black); C.wall(FZ,AX0,x1,U1,AE,'conc',{}); if(glass) C.frieze(FZ,AX0,x1,13.3,{h:1,d:.45}); };
  // vehicle bays: tiled gates in front of roller doors. which = doors that are hung
  const doors=(which,open=OPEN,o={})=>{ BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; C.iwan(FX,z,GATE.w,GATE.h,{...GATE,...o}); if(!o.part&&!(o.tiled<1)){ const G=face('x',AX1+GATE.d); hazard(G,a-.32,a+.2,0,3.4,-.05,.3,1); hazard(G,b-.2,b+.32,0,3.4,-.05,.3,1); } if(!which.includes(i)){ FX.bx(a,b,.1,DH,-.4,0,m.black); return; } if(i===open) shutter(FX,a,b,DH-1.7,DH,SHUT); else shutter(FX,a,b,.1,DH,SHUT); }); };
  // paint shop walls: sand render, then steel sheets
  const PA=[[PX0+3,1.2],[PX0+6,1.2]], PU=C.spread(PX0+.5,PX1-.5,4).map(s=>[s,14.2]), paintwall=(glass=1)=>{ const F=face('z',PZ1), hs=[...C.archholes(PA,2.2,8),...C.archholes(PU,1.7,3.4)]; C.archwins(F,PA,2.2,8,{glass,fill:glass?'lattice':'dark',q:C.TURQ}); C.archwins(F,PU,1.7,3.4,{glass,warm:.12}); [[F,PX0,PX1,hs,0],[flip(face('x',PX0)),PZ0,PZ1,[],5],[flip(face('z',PZ0)),PX0,PX1,[],5]].forEach(([G,a,b,holes,glaze])=>{ C.wall(G,a,b,.02,1,'base',{holes}); C.wall(G,a,b,1,PE,'buff',{holes,glaze}); }); C.wall(face('x',PX1),PZ0,PZ1,AE,PE,'buff',{}); };
  const ramp=(t,burnt)=>helix({...H,CONC:C.WHITEB,BURNT:C.soot(C.BETON),YEL:H.YEL},t,burnt), coreup=(h,rows,q)=>{ if(q) return H.silo(HX,HZ,HRI-.15,h,{q,dome:0,rows,n:14}); C.shell(C.cylmap(HX,HZ,HRI-.15),0,2*PI*(HRI-.15),.1,h,{closed:1,len:1.1,h:.55,glaze:5}); add(cy(HRI-.25,HRI-.25,h,18),m.black,HX,h/2,HZ); };
  const slabs=()=>{ block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); };
  return {C,flip,FX,FZ,apc,piers,bands,doors,paintwall,ramp,coreup,slabs};
};

registerBuilding({ id:'ir-garage', name:'Iranian Vehicle Factory', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const K=kit(H), {C,flip,FX,FZ,apc}=K, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,unit,mesh,GEO,block,YEL,BLU,RED,drum,wheel,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,yy)=>{ F.bb(L,s-.4,s+.4,yy,yy+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,yy-.12,yy,.12,.88,LT); };

  // ---------- assembly hall: solid core, the open bay carved out as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW]; block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC); const S=[]; for(let i=0;i<4;i++) bb(S,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(S,m.sign); C.wall(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,C.TRAV.map(q=>C.K(q,.8)),{}); const E=[]; for(let i=0;i<5;i++) bb(E,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(E,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,[118,124,100]); bb(E,AX1-RD+.4,AX1-RD+1.4,.2,4.4,b-2.4,b-.4,[176,180,176]); mesh(E,m.inS); }
  K.piers(); K.bands(); K.doors([0,1,2,3]); C.hsign(face('x',AX1+1.2),0,12.95,'خودروسازی',{size:1.6,pad:.42}); [-10.6,10.6].forEach(z=>C.teamline(FX,z-3.9,z+3.9,11.9,{d:.3})); BZ.forEach(z=>FX.bb(Q,z-.9,z+.9,DH-.1,DH,.3,.8,LT));
  C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'conc',{}); C.wall(flip(face('x',AX0)),PZ1,AZ1,.02,AE,'conc',{}); C.wall(flip(face('x',AX0)),AZ0,PZ0,.02,AE,'conc',{}); C.teamline(FZ,AX0+.2,AX1-.2,U0-.35,{d:.3}); lampAt(FZ,-2,3.7); lampAt(FZ,8.3,5.4);

  // ---------- roof: four pale vaults with turquoise ribs, a glazed gable over every bay ----------
  C.seamroof(RF.hall);

  // ---------- paint shop: brick, rows of big swamp coolers as its filter houses, two brick stacks ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); K.paintwall(); const yp=C.seamroof(RF.paint).top; C.evapcoolers(-10.9,1.2,yp,{n:3,k:1.9}); C.evapcoolers(-16.4,2.8,yp,{n:2,k:1.9}); C.watertanks(-11,-9.6,yp,{n:2,k:1.35}); STK.forEach(([x,z,h])=>C.bstack(x,z,h+2,1.05,{y0:yp-.1,rings:[.4]}));
    lampAt(face('z',PZ1),PX0+8.4,4.0); const LF=face('z',PZ1); for(let yy=.5;yy<PE+1;yy+=.55) LF.bb(L,PX1-2.4,PX1-1.6,yy,yy+.09,.5,.62,DK); [PX1-2.45,PX1-1.6].forEach(s=>LF.bb(L,s,s+.1,.3,PE+1.6,.48,.64,DK)); [4,8,12,16,20].forEach(yy=>LF.bb(L,PX1-2.7,PX1-1.3,yy,yy+.12,.2,1.2,YEL)); }

  // ---------- spiral test ramp: white helix round a core, with a carrier on it, round cab ----------
  { const rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), y0=CORE-3.6; K.ramp(TURNS); K.coreup(y0,13); C.solid(cab,y0,CORE-.7,m.black,-.1); add(cy(3.2,HRI,.6,20),m.slab,HX,y0-.1,HZ); C.ring(cab,y0+.35,{h:.7,d:.3,q:C.CREAM[1]}); C.teamband(cab,y0+.4,{h:.42,g:.3}); C.glassband(cab,y0+.75,CORE-1.0,{rows:1,w:1.05,core:0,warm:.2,post:2}); C.ring(cab,CORE-1.0,{h:.28,d:.85,q:C.WHITEB[2]}); const yt=C.seamroof(RF.cab).top; C.evapcoolers(HX+.5,HZ,yt,{n:1,k:1.2}); L.push([bg([HX-1.2,yt-.1,HZ-.4],[HX-1.2,yt+4,HZ-.4],.08,.04,5),[190,198,202]]); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX-1.2,yt+4.1,HZ-.4);
    bb(L,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,C.BETON[1]); for(let i=0;i<6;i++) bb(L,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,i%2?[26,24,20]:YEL); const f=1.93,t=f*2*PI; apc(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.9,tilt:sl}); }

  // ---------- the carrier in the open bay, aprons, rails, wheels and crates ----------
  apc(AX1-1.5,BZ[OPEN],0,{s:1.1}); BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([176,168,150],.18)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,i%2?[26,24,20]:YEL);
  { const P=[]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,[196,176,136]],[AX1+6.6,AZ1+1.9,RED],[AX1+5.4,AZ1+2.5,BLU],[-5,AZ1+1.3,RED],[-6.2,AZ1+1.6,[196,176,136]]].forEach(q=>drum(P,...q)); for(let i=0;i<2;i++) for(let j=0;j<2;j++){ const x=8.6+i*2.3,z=AZ1+1.6; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.9,z+.9,shade([176,146,100],.2)); bb(P,x-1.05,x+1.05,j*1.1+.42,j*1.1+.58,z-.95,z+.95,[116,92,60]); } mesh(P); }
  mesh(L); mesh(Q,m.sign); tufts([[AX0-.6,AZ1+.8],[APRON+.3,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]);
},

// 1: slabs, first concrete columns, first courses of the shaded end, the ramp core's first ring, bars and panels on site
build1(H){
  const K=kit(H), {C,FZ}=K, {m,block,siteboard,mesh,bb,shade,pick,cy,add,YEL}=H; K.slabs();
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.4},[AE],{y0:.5,nx:3,nz:4,upto:.16,w:.8}); C.cframe({x0:PX0+.4,x1:PX1-.4,z0:PZ0+.4,z1:PZ1-.4},[PE],{y0:.5,nx:2,nz:3,upto:.12,w:.8}); C.wall(FZ,AX0,AX1,.02,1.3,'base',{}); block(AX0+.05,AX1-.05,AZ1-.5,AZ1-.02,.4,1.25,m.slab); K.piers([1.6,1.6,3.2,1.6,1.6]);
  add(cy(HRO+.3,HRO+.3,.4,24),m.slab,HX,.2,HZ); K.coreup(2.4,2,C.RAW[0]); const L=[]; for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,AX1+1,AX1+6.8,.32+k*.2,.42+k*.2,-6+i*.28,-5.9+i*.28,shade(C.REBAR,.3)); [AX1+2,AX1+5.6].forEach(x=>bb(L,x-.15,x+.15,0,.32,-6.1,-3.8,[150,116,74])); for(let k=0;k<5;k++) for(let i=0;i<2;i++) bb(L,AX1+1+i*2.4,AX1+3.3+i*2.4,.1+k*.3,.36+k*.3,3,5.6,shade(pick(i?C.TURQ:C.RAW),.1)); [[AX1+.4,AZ0-.4],[AX1+.4,AZ1+.4],[AX0-.4,AZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(L); siteboard(AX1+3,AZ1-2.6,0);
},

// 2: concrete skeletons with the roof slab going on, piers between the bays, first bands of white wall, ramp one turn up
build2(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H; K.slabs(); const beams=(o,ys)=>{ const L=[]; ys.forEach(y=>{ [o.z0+.4,o.z1-.4].forEach(z=>bb(L,o.x0+.1,o.x1-.1,y-.6,y,z-.32,z+.32,shade(C.BETON[0],.08))); [o.x0+.4,o.x1-.4].forEach(x=>bb(L,x-.32,x+.32,y-.6,y,o.z0+.1,o.z1-.1,shade(C.BETON[1],.08))); }); mesh(L); };
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.4},[DH,AE-.4],{y0:.5,nx:3,nz:4,w:.85,slabs:0,props:0}); beams(hall,[DH,AE-.4]); C.roofframe({...RF.hall,part:.4}); BZ.forEach((z,i)=>{ if(i!==1) C.iwan(FX,z,GATE.w,GATE.h,{...GATE,part:'frame'}); }); C.cframe({x0:PX0+.4,x1:PX1-.4,z0:PZ0+.4,z1:PZ1-.4},[7,14,PE-.4],{y0:.5,nx:2,nz:3,w:.85,slabs:0,props:0}); beams(paint,[7,14]); C.roofframe({...RF.paint,part:.5}); K.piers([8,8,9.6,6.4,8],{cols:C.RAW});
  { const hs=[...C.archholes(FW,2.2,4.6),[-3.2,-.8,0,3]]; C.wall(FZ,AX0,AX1,.02,1,'base',{holes:hs}); C.wall(FZ,AX0,AX1,1,2.4,'conc',{holes:hs}); C.wall(FZ,AX0,4,2.4,5.4,'conc',{holes:hs}); C.wall(face('z',PZ1),PX0,PX1,.02,6,'buff',{cols:C.RAW,holes:C.archholes([[PX0+3,1.2],[PX0+6,1.2]],2.2,8)}); block(PX0+.05,PX1-.05,PZ1-.6,PZ1-.03,.4,5.9,m.black); } block(AX0+.05,-2.4,AZ1-.6,AZ1-.02,.4,5.3,m.slab); block(.2,4,AZ1-.6,AZ1-.02,.4,5.3,m.slab); block(4,AX1-.05,AZ1-.6,AZ1-.02,.4,1.95,m.slab); scaffold(FZ,AX0,4,AE-1.5); K.ramp(1.2); K.coreup(11,7,C.RAW[0]); siteboard(AX1+3,AZ1-2.6,0);
},

// 3: hall closed in white except the end of the shaded wall in bare block, two doors hung, paint shop walled without filter houses, ramp at full height, no cab, no heaters
build3(H){
  const K=kit(H), {C,FX,FZ,flip}=K, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H;
  block(AX0,AX1-.5,AZ0,AZ1-.5,.5,AE,m.black); block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); C.cframe({x0:AX0+.3,x1:AX1-.3,z0:AZ0+.3,z1:AZ1-.3},[AE-.4],{y0:.5,nx:3,nz:4,w:.7,slabs:0,props:0}); block(AX0+.1,AX1-.05,AZ0+.1,AZ1-.05,DH+.4,AE-.1,m.slab); block(AX0+.1,3.2,AZ1-.6,AZ1-.02,.4,DH+.5,m.slab);
  K.piers(); K.bands(3.2,{glass:0}); K.doors([0,1],-1,{tiled:.55}); C.wall(FZ,3.2,AX1,.02,8.4,'buff',{cols:C.RAW,holes:C.archholes(FW.slice(2),2.2,4.6)}); block(3.2,AX1-.05,AZ1-.6,AZ1-.02,.4,8.3,m.slab); scaffold(FZ,3.4,AX1,AE-1.2); C.seamroof({...RF.hall,z1:0,n:2,lights:0}); C.roofframe({...RF.hall,z0:0,n:2,part:.45}); C.wall(flip(face('x',AX0)),PZ1,AZ1,.02,AE,'conc',{}); C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'conc',{});
  block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); K.paintwall(0); C.seamroof({...RF.paint,merlons:0}); STK.forEach(([x,z,h],i)=>C.bstack(x,z,i?PE+2.6:h,1.05,{y0:PE,rings:[.4],full:h+2})); K.ramp(TURNS); K.coreup(CORE-3.6,13); { const L=[]; C.segs({...cab,r:2.99},-.8,1.8).forEach(s=>bb(L,s.a[0]-.12,s.a[0]+.12,CORE-3.6,CORE-1.6,s.a[1]-.12,s.a[1]+.12,shade(pick(C.BETON),.1))); mesh(L); } siteboard(AX1+3,AZ1-2.6,0);
},

// hit: roof slab and track down, white walls torn, carrier burnt in its bay, ramp broken with the cab beside it, one stack down across the shop
destroyed1(H){
  const K=kit(H), {C,FX,FZ,flip}=K, {m,block,face,broken,rubble,scorch,trim,mesh,bb,bg,shade,pick,at,GEO,hazard,R}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), BS=C.soot(C.SAND), HP={cols:C.HEAP};
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1); K.slabs(); C.cframe({x0:AX0+.7,x1:AX1-.7,z0:AZ0+.7,z1:AZ1-.7},[DH,AE],{y0:.5,nx:3,nz:4,w:.75,upto:.99,slabs:0,props:0}); { const A=[]; for(let i=0;i<=4;i++) bb(A,AX0+.5,i===3?4:AX1-.4,AE-.7,AE+.05,Math.max(AZ0+.3,AZ0+i*7.5-.35),Math.min(AZ1-.3,AZ0+i*7.5+.35),shade([96,88,76],.2)); mesh(A); } C.brokenroof({...RF.hall,ends:'brick',z1:7.5,n:3}); C.brokenroof({...RF.hall,ends:'brick',z0:7.5,n:1,x1:2}); K.piers([12.8,9.6,AE,6.4,11.2],{cols:C.soot(C.BUFF),v:.24});
  // two gates still stand, one half down, one shutter blown in
  C.iwan(FX,BZ[0],GATE.w,GATE.h,{...GATE,yb:7,part:'broken'}); C.iwan(FX,BZ[1],GATE.w,GATE.h,{...GATE,yb:7,part:'broken'}); C.iwan(FX,BZ[3],GATE.w,GATE.h,{...GATE,yb:7,part:'broken'}); C.brokenwall(FX,-15,-1,s=>13.4-Math.abs(s+9)*.3,{kind:'conc',y0:10.4}); C.sherds(AX1+.6,AX1+4.4,AZ0,AZ1,60,{h:.5,k:1.3}); const L=[]; for(let i=0;i<9;i++) L.push([at(GEO(.3,.45,5),AX1-.4-i*.25,DH-1.4-i*.48,BZ[0],0,0,.25+i*.06),shade([50,96,90],.3)]); mesh(L);
  { const W=FW.slice(0,3),hs=[...C.archholes(W,2.2,4.6),[-3.2,-.8,0,3]]; C.archwins(FZ,W,2.2,4.6,{glass:0,burnt:1}); C.brokenwall(FZ,AX0,AX1,s=>s<3.4?7.4:7.6-Math.abs(s-6)*.5,{kind:'conc',holes:hs}); C.eggcrate(FZ,AX0+.1,5,U0,U1,{nx:4,ny:1,d:.7,t:.55,cols:C.soot(C.TRAV),glass:0,gone:.3}); } broken(flip(face('x',AX0+.4)),AZ0,AZ1,s=>10,{cols:BW}); broken(flip(face('z',AZ0+.4)),AX0,AX1,s=>9.6-Math.max(0,s)*.3,{cols:BW}); C.teamline(FZ,AX0+.4,-4.4,U0-.4,{d:.3}); rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,3.4,170,{ember:.1,...HP});
  C.cframe({x0:PX0+.6,x1:PX1-.6,z0:PZ0+.6,z1:PZ1-.6},[7,14],{y0:.5,nx:2,nz:3,w:.75,slabs:0,props:0}); C.archwins(face('z',PZ1),[[PX0+3,1.2],[PX0+6,1.2]],2.2,8,{glass:0,burnt:1}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>12.6-Math.abs(s+16)*.6,{holes:C.archholes([[PX0+3,1.2],[PX0+6,1.2]],2.2,8)}); broken(flip(face('x',PX0+.4)),PZ0,PZ1,s=>14.5,{cols:BS}); broken(flip(face('z',PZ0+.4)),PX0,PX1,s=>14,{cols:BS}); C.brokenroof({...RF.paint,merlons:0,frieze:0,y:14.6,keep:.4,drop:7}); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,3.6,110,{ember:.1,cols:C.HEAP});
  C.bstack(STK[0][0],STK[0][1],20,1.05,{part:'broken',full:31}); C.lay(()=>C.bstack(0,0,10,1,{rings:[.4],band:0}),[STK[1][0],14.3,STK[1][1]+1],[1.5,.25,0]);
  K.ramp(1.55,1); K.coreup(9.5,6,[122,96,68]); { const Q=[]; for(let i=0;i<10;i++) Q.push([bg([HX+Math.cos(i)*1.8,9.2,HZ+Math.sin(i)*1.8],[HX+Math.cos(i)*1.9,9.6+R()*1.4,HZ+Math.sin(i)*1.9],.1,.1,4),C.REBAR]); mesh(Q); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,2.4,60,{ember:.06,...HP}); const n0=H.root.children.length,o={x0:-3,x1:3,z0:-3,z1:3,r:2.99}; C.solid(o,0,2.4,m.dark,-.2); C.ring(o,.35,{h:.7,d:.3,q:[150,146,136]}); C.ring(o,2.5,{h:.3,d:.8,q:[158,154,144]}); C.flatbroken({...o,y:2.8,over:.7,keep:.95,p:.4,drop:0}); const g=H.group(HX+1.8,7.2,HZ+.8); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.2,.4,-.75,'YXZ'); }
  burntApc(H,AX1+.4,BZ[OPEN]);
},

// low heap of white and sand concrete; pier stumps, the core with a curl of ramp and the carrier hulk are what is left
destroyed2(H){
  const K=kit(H), {C,FX,FZ,flip}=K, {m,broken,rubble,scorch,face,mesh,at,GEO,R,J,shade,pick,bg}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), BS=C.soot(C.SAND), HP={cols:C.HEAP};
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1); broken(flip(face('x',AX0+.4)),AZ0,AZ1,s=>2.2,{cols:BW}); broken(flip(face('z',AZ0+.4)),AX0,AX1,s=>2,{cols:BW}); broken(flip(face('x',PX0+.4)),PZ0,PZ1,s=>2.6,{cols:BS}); C.brokenwall(FZ,AX0,AX1,s=>1.6+1.1*Math.sin(s*.7),{kind:'conc'}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>2,{}); K.piers([4.8,3.2,2.4,1.6,2.2],{cols:C.soot(C.BUFF),v:.24}); C.brokenwall(face('x',AX1+GATE.d),-14.6,-7.9,s=>5.6-Math.abs(s+14)*.4,{kind:'tile',pat:'chain',t:.6,holes:[[-13.9,-8.6,0,9]]}); C.barrel(AX0+4,AX0+13,2,8.6,.4,{ax:'x',h:4,part:'broken',ends:0}); C.sherds(AX0+2,AX1+4,AZ0,AZ1,100,{h:1.6,k:1.4});
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.8,260,HP); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,2.6,150,{cols:C.HEAP}); const L=[]; for(let i=0;i<20;i++) L.push([at(GEO(2+R(),.3,2.1+R()),AX0+3+R()*14,1.1+R()*1.4,AZ0+3+R()*23,J(.6),R()*3,J(.6)),shade(pick(BW),.18)]); mesh(L); C.lay(()=>C.bstack(0,0,10,1,{rings:[.4],band:0}),[-16,1.7,-7],[1.52,.3,0]);
  K.ramp(.62,1); K.coreup(4.2,3,[118,94,68]); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,1.6,50,HP); burntApc(H,AX1-2.2,BZ[OPEN]);
}});

// the helix up to a fraction of its turns; burnt gives it dark scorched concrete and no kerb stripes
function helix(H,turns,burnt){ const {GEO,PI,mesh,shade,pick,CONC,BURNT,YEL,at,cy}=H, cols=burnt?BURNT:CONC, N=Math.round(turns*24), rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), L=[],P=[],K=[];
  for(let i=0;i<N;i++){ const t=(i+.5)/24*2*PI, yy=HTOP/TURNS*(i+.5)/24; const g=GEO(HRO-HRI,.5,2*PI*rm/24+.06); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(cols),.12)]);
    if(burnt&&i>N-4) continue; const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(cols),.15)]);
    if(!burnt){ const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); K.push([k,i%2?[30,28,26]:YEL]); } }
  mesh(L); mesh(P); if(K.length) mesh(K); const top=HTOP*turns/TURNS, C=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2, h=Math.min(HTOP,top+.5); C.push([at(cy(.32,.36,h,10),HX+Math.cos(t)*(HRO-.5),h/2,HZ+Math.sin(t)*(HRO-.5)),shade(pick(cols),.1)]); } mesh(C); H.add(cy(HRO+.3,HRO+.3,.4,24),H.m.slab,HX,.2,HZ); }

// burnt-out carrier hulk
function burntApc(H,x,z){ const {group,extrude,add,at,cy,GEO,PI,m,mesh,bb}=H, g=group(x,0,z); g.rotation.y=.12; extrude([[-3.9,.5],[3.3,.5],[4.2,1.2],[3.6,1.75],[-3.2,2.0],[-3.95,1.55]],2.7,m.rub,0,g,.05); const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(s=>L.push([at(cy(.5,.5,.3,10),wx,.5,s*1.45,PI/2),[22,20,18]]))); add(H.merge(L),m.any,0,0,0,g); add(cy(.82,.95,.5,12),m.rub,.6,2.0,.2,g).rotation.z=.4; }
}
