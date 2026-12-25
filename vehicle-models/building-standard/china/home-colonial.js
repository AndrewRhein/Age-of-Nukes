// Chinese courtyard house (cn-home-colonial), 2 × 2 tiles: the Chinese counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey main house with its long roof to the sun, a tall feature on each gable end, three small things in a row
// on the front slope, a projecting entrance in the middle of the front, a lower one-storey wing on +Z.
// Chinese: charcoal tile roofs with upturned eaves, white stepped "horse-head" gable walls where the chimneys stood, solar water heaters
// instead of dormers, a small walled front court with a tiled gatehouse, red doors and lanterns instead of the portico, red lattice windows.
{
// ---------- shared by every state (metres) ----------
const X0=-5.6, X1=5.6, Z0=-8.2, Z1=8.2, PL=1.1, F2=5.7, E=10.4;         // main house: box, plinth, second floor, eaves
const GT=.7, GX=6.2;                                                       // gable walls: thickness, half length
const STEP=[[-GX,-2.6,14.0],[-2.6,2.6,18.2],[2.6,GX,14.0]];  // stepped tops along x
const WX0=-4.6, WX1=2.4, WZ1=11.7, WE=5.6;                                  // side wing on +Z
const CX=8.8, CH=2.0, CZ=7.9;                                              // court wall: line, height, half width
const GP=9.6, GW=4.6, GD=2.6, GH=4.1;                                      // gatehouse: front line, width, depth, wall height
const BAYS=[-6.1,-3.05,0,3.05,6.1], Y1=3.35, Y2=8.1, WW=1.75, WH=2.5;
const roofs=C=>({ main:{x0:X0,x1:X1,z0:Z0+.95,z1:Z1-.95,y:E,h:5.2,over:1.05,lift:.25,flare:0,kind:'gable',ax:'z',cols:C.GREY_TILE,tw:.8,th:.85},
  wing:{x0:WX0,x1:WX1,z0:Z1-4,z1:WZ1,y:WE,h:3.0,over:.75,lift:.55,flare:.1,tg:.4,ins:1.6,kind:'hipgable',ax:'z',cols:C.GREY_TILE,tw:.75,th:.75},
  gate:{x0:GP-GD,x1:GP,z0:-GW/2,z1:GW/2,y:GH,h:1.9,over:.9,lift:.6,flare:.2,kind:'hipgable',ax:'z',cols:C.GREY_TILE,tw:.7,th:.7} });
const holeAt=(z,y,w=WW,h=WH)=>[z-w/2-.12,z+w/2+.12,y-h/2-.12,y+h/2+.12];
const gableWall=(H,C,z,steps,kind)=>{ const F=H.face('z',z>0?Z1+.35:Z0+.35); C.horsehead(F,-GX,GX,E-1.2,steps,{t:GT,kind}); };

registerBuilding({ id:'cn-home-colonial', name:'Chinese Courtyard House', role:'White gabled house with a walled front court · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,bush,unit}=H, C=CN(H), RF=roofs(C), {flip}=C, RD=C.RED[0], L=[], Q=[], LT=[255,222,150];
  const FX=face('x',X1), FZ=face('z',Z1+.35), BX=flip(face('x',X0)), BZ=flip(face('z',Z0-.35)), WF=face('x',WX1), WG=face('z',WZ1);
  // ---------- main house: brick plinth, white walls, red lattice windows ----------
  block(X0+.1,X1-.1,Z0-.3,Z1+.3,0,E,m.slab);
  const hf=[...BAYS.map(z=>holeAt(z,Y2)),...BAYS.map(z=>z?holeAt(z,Y1):[-1.6,1.6,0,PL+3.6])], hb=BAYS.flatMap(z=>[holeAt(z,Y2),holeAt(z,Y1)]);
  [[FX,hf],[BX,hb]].forEach(([F,h])=>{ C.wall(F,Z0-.35,Z1+.35,PL,E,'render',{holes:h}); C.wall(F,Z0-.35,Z1+.35,0,PL,'greybrick',{d1:.2,holes:h.filter(q=>q[2]===0)}); });
  const hs=[-2.9,2.9].map(x=>holeAt(x,Y2,1.3,2.2)), hz=[-2.9,2.9].map(x=>holeAt(x,Y1,1.3,2.2));
  C.wall(FZ,X0,X1,PL,E-1.2,'render',{tw:1.4,holes:[[WX0,WX1,0,WE+2.4],...hs]}); C.wall(FZ,X0,X1,0,PL,'greybrick',{d1:.2,holes:[[WX0,WX1,0,2]]}); C.wall(BZ,X0,X1,PL,E-1.2,'render',{tw:1.4,holes:[...hs,...hz]}); C.wall(BZ,X0,X1,0,PL,'greybrick',{d1:.2});
  const lw=(F,s,y,w=WW,h=WH)=>{ C.latwin(F,s-w/2,s+w/2,y-h/2,y+h/2,{nx:2,ny:2,warm:.22}); const S=[]; F.bb(S,s-w/2-.3,s+w/2+.3,y-h/2-.3,y-h/2-.08,0,.5,shade(C.TRIM,.1)); F.bb(S,s-w/2-.25,s+w/2+.25,y+h/2+.08,y+h/2+.3,0,.42,shade([96,100,102],.12)); mesh(S); };
  BAYS.forEach(z=>{ lw(FX,z,Y2); if(z) lw(FX,z,Y1); lw(BX,z,Y2); lw(BX,z,Y1); }); [-2.9,2.9].forEach(x=>{ lw(FZ,x,Y2,1.3,2.2); lw(BZ,x,Y2,1.3,2.2); lw(BZ,x,Y1,1.3,2.2); });
  C.reddoors(FX,0,2.4,3.1,{y0:PL}); FX.bb(Q,-1.1,1.1,PL+3.2,PL+3.45,.3,.5,LT);
  // grey belt course between the floors, grey corner piers
  FX.bb(L,Z0,Z1,F2-.2,F2+.1,0,.34,shade([104,108,110],.1)); [Z0-.1,Z1+.1].forEach(z=>C.brick(FX,z-.5,z+.5,PL,E,{len:.7,h:.4,d1:.24}));
  // ---------- long tile roof between two stepped gable walls ----------
  C.tileroof(RF.main); [-1,1].forEach(s=>gableWall(H,C,s,STEP,'render'));
  // three solar water heaters in a row on the sunny slope
  [-4.4,0,4.4].forEach(z=>C.solarheater(3.45,12.35,z,{w:2.3,pitch:.7}));
  // ---------- side wing: grey brick, glazed doors to the garden ----------
  block(WX0,WX1,Z1,WZ1,0,WE,m.slab); C.wall(WF,Z1+.4,WZ1,0,WE,'greybrick',{holes:[[8.9,11.3,.3,PL+2.9]]}); C.latwin(WF,9.0,11.2,.35,PL+2.8,{nx:2,ny:2,warm:.35}); WF.bb(L,8.8,11.4,0,.3,0,.7,shade(C.TRIM,.1));
  { const c=(WX0+WX1)/2; C.wall(WG,WX0,WX1,0,WE,'greybrick',{holes:[holeAt(c,3.1,3.2,2.2)]}); lw(WG,c,3.1,3.2,2.2); C.wall(flip(face('x',WX0)),Z1+.4,WZ1,0,WE,'greybrick',{}); C.tileroof({...RF.wing,gable:C.RENDER}); C.lanterns(WF,[8.75],3.5,{r:.32,d:.55}); }
  // air conditioners on the shaded gable, gutter pipes
  [[4.7,7.2],[4.7,4.6]].forEach(([x,y])=>{ FZ.bb(L,x-.6,x+.6,y-.45,y+.45,.1,.75,shade([222,224,220],.08)); FZ.bb(L,x-.42,x+.16,y-.3,y+.3,.75,.8,[70,76,78]); FZ.bb(L,x-.65,x+.65,y-.56,y-.45,0,.8,[90,96,98]); });
  [Z0+.55,Z1-.55].forEach(z=>L.push([bg([X1+.32,E-.4,z],[X1+.32,F2+.6,z],.1,.1,6),[92,97,99]]));
  // ---------- front court: tiled walls, paving, gatehouse with red doors ----------
  { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<16;j++) bb(S,X1+i*.95+.02,X1+(i+1)*.95-.02,0,.14,-CZ+j*.99+.02,-CZ+(j+1)*.99-.02,shade([150,150,146],.2)); mesh(S); H.stairs(FX,-1.7,1.7,.2,3,PL/3,.42,[186,182,172]);
    C.courtwall(CX,-CZ,CX,-GW/2,CH); C.courtwall(CX,GW/2,CX,CZ,CH); C.courtwall(X1+.2,CZ,CX-.3,CZ,CH); C.courtwall(X1+.2,-CZ,CX-.3,-CZ,CH);
    // fan-shaped look-through windows in the court wall are square here: dark lattice squares
    [-6.4,-4.2,4.2,6.4].forEach(z=>C.latwin(face('x',CX+.36),z-.55,z+.55,.95,1.85,{nx:1,ny:1,q:[70,76,78],warm:0}));
    C.gatehouse(face('x',GP),0,GW,GD,GH,{rh:1.9}); H.stairs(face('x',GP),-1.7,1.7,.05,2,.16,.42,[186,182,172]);
    // potted shrubs by the gate, bamboo clump inside the court
    const G=[]; [-2.0,2.0].forEach(z=>{ L.push([at(cy(.42,.34,.6,10),GP+.55,.3,z),shade([112,74,58],.1)]); bush(G,GP+.55,.6,z,.5,.8,.5,8); }); [-6.6,6.6].forEach(z=>{ for(let i=0;i<9;i++){ const a=[7.1+H.J(.9),0,z+H.J(1.4)]; L.push([bg(a,[a[0]+H.J(.5),4.2+H.R(),a[2]+H.J(.5)],.05,.04,5),[104,128,62]]); } bush(G,7.1,2.6,z,1.3,2.2,1.7,20); }); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: plinth and slabs, first columns, court wall footings, pallets of brick and roof tile
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,steelframe}=H, C=CN(H), L=[];
  block(X0,X1,Z0-.35,Z1+.35,0,PL,m.slab); block(WX0,WX1,Z1,WZ1,0,.6,m.slab); block(X1,CX,-CZ,CZ,0,.14,m.slab); block(GP-GD,GP,-GW/2,GW/2,0,.4,m.slab);
  C.wall(face('x',X1),Z0-.35,Z1+.35,0,PL,'greybrick',{d1:.2}); C.wall(face('z',Z1+.35),X0,X1,0,PL,'greybrick',{d1:.2,holes:[[WX0,WX1,0,.6]]}); C.wall(face('x',WX1),Z1+.35,WZ1,0,1.3,'greybrick',{}); C.wall(face('z',WZ1),WX0,WX1,0,1.3,'greybrick',{});
  for(const x of [X0+.4,0,X1-.4]) for(let i=0;i<=5;i++){ const z=Z0+.4+i*3.08; bb(L,x-.22,x+.22,PL,PL+1.6,z-.22,z+.22,shade([172,170,164],.12)); for(const [a,b] of [[-.12,-.12],[.12,.12],[-.12,.12],[.12,-.12]]) bb(L,x+a-.03,x+a+.03,PL+1.6,PL+2.3,z+b-.03,z+b+.03,[120,74,52]); }
  C.brick(face('x',CX+.25),-CZ,-GW/2,0,.7,{}); C.brick(face('x',CX+.25),GW/2,CZ,0,.7,{}); block(CX-.25,CX+.25,-CZ,-GW/2,0,.7,m.slab); block(CX-.25,CX+.25,GW/2,CZ,0,.7,m.slab);
  [[-2.4,-4.6,C.GREY_TILE],[-2.4,-2.2,C.GREY_TILE],[2.6,-1.2,C.GREYBRICK],[2.6,1.2,C.GREYBRICK]].forEach(([x,z,q])=>{ bb(L,x-1,x+1,PL,PL+.18,z-.9,z+.9,[180,134,80]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,x-.95+i*.48,x-.52+i*.48,PL+.18+k*.3,PL+.44+k*.3,z-.85,z+.85,shade(pick(q),.22)); });
  for(let i=0;i<6;i++) bb(L,-1.4+(i%3)*.4,-1.06+(i%3)*.4,PL+(i>2?.36:0),PL+.34+(i>2?.36:0),2.4,7.4,shade([196,150,92],.25));
  mesh(L); siteboard(CX+1.2,5.4,0);
},
// 2: concrete frame of both floors, timber roof carpentry, brick gable walls climbing, scaffold on the front
build2(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=CN(H), RF=roofs(C), L=[], CO=()=>shade([176,174,168],.14);
  block(X0,X1,Z0-.35,Z1+.35,0,PL,m.slab); block(WX0,WX1,Z1,WZ1,0,.6,m.slab); block(X1,CX,-CZ,CZ,0,.14,m.slab); C.wall(face('x',X1),Z0-.35,Z1+.35,0,PL,'greybrick',{d1:.2});
  for(const x of [X0+.4,0,X1-.4]) for(let i=0;i<=5;i++){ const z=Z0+.4+i*3.08; bb(L,x-.22,x+.22,PL,E,z-.22,z+.22,CO()); } block(X0+.1,X1-.1,Z0+.1,Z1-.1,F2-.35,F2,m.slab); [F2-.55,E-.4].forEach(y=>[X0+.4,X1-.4].forEach(x=>bb(L,x-.2,x+.2,y,y+.4,Z0+.2,Z1-.2,CO())));
  for(const x of [WX0+.3,WX1-.3]) for(const z of [WZ1-.3,Z1+1]) bb(L,x-.2,x+.2,.6,WE,z-.2,z+.2,CO()); C.wall(face('z',WZ1),WX0,WX1,.6,2.6,'greybrick',{}); C.wall(face('x',WX1),Z1+.35,WZ1,.6,2.2,'greybrick',{});
  // grey brick gable ends, the far one already stepped
  [[Z1+.35,E-.8,1],[Z0+.35,E,0]].forEach(([z,h,k])=>{ block(X0,X1,z-GT,z,PL,h,m.slab); C.wall(face('z',z),X0,X1,PL,h,'greybrick',{holes:k?[[WX0+.2,WX1-.2,0,WE]]:[]}); }); C.wall(face('x',X1),Z0-.35,-4.6,PL,PL+2.8,'greybrick',{}); C.wall(face('x',X1),-4.6,-1.5,PL,PL+1.4,'greybrick',{});
  STEP.slice(0,2).forEach(([a,b,t])=>{ block(a,b,Z0-.35,Z0+.35,E,t-1.6,m.slab); C.wall(face('z',Z0+.35),a,b,E,t-1.6,'greybrick',{}); C.wall(face('x',b),Z0-.35,Z0+.35,E,t-1.6,'greybrick',{}); });
  C.roofframe(RF.main); C.roofframe({...RF.wing,z0:Z1+1.2}); C.courtwall(CX,-CZ,CX,-GW/2,CH-.4); C.brick(face('x',CX+.25),GW/2,CZ,0,1.1,{}); block(CX-.25,CX+.25,GW/2,CZ,0,1.1,m.slab);
  block(GP-GD,GP,-GW/2,GW/2,0,.4,m.slab); C.pillars([[GP-.3,-GW/2+.3],[GP-.3,GW/2-.3],[GP-GD+.3,-GW/2+.3],[GP-GD+.3,GW/2-.3]],.3,GH,.22); C.roofframe(RF.gate);
  mesh(L); scaffold(face('x',X1+.1),-7.8,-1.8,E-1,.4); siteboard(CX+1.2,5.4,0);
},
// 3: walls closed and half rendered, roof tiled over the far half, near gable wall still bare brick under scaffold
build3(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=CN(H), RF=roofs(C), {flip}=C, FX=face('x',X1), FZ=face('z',Z1+.35);
  block(X0+.1,X1-.1,Z0-.3,Z1+.3,0,E,m.slab); const hf=[...BAYS.map(z=>holeAt(z,Y2)),...BAYS.map(z=>z?holeAt(z,Y1):[-1.6,1.6,0,PL+3.6])];
  C.wall(FX,Z0-.35,1.4,PL,E,'render',{holes:hf}); C.wall(FX,1.4,Z1+.35,PL,E,'greybrick',{holes:hf}); C.wall(FX,Z0-.35,Z1+.35,0,PL,'greybrick',{d1:.2}); C.wall(FZ,X0,X1,0,E-1.2,'greybrick',{holes:[[WX0,WX1,0,WE]]}); C.wall(flip(face('x',X0)),Z0-.35,Z1+.35,0,E,'greybrick',{}); C.wall(flip(face('z',Z0-.35)),X0,X1,0,E,'render',{});
  BAYS.forEach(z=>[Y2,Y1].forEach(y=>{ if(!z&&y===Y1) return; if(z<1) C.latwin(FX,z-WW/2,z+WW/2,y-WH/2,y+WH/2,{nx:2,ny:2,warm:.05}); else FX.bx(z-WW/2,z+WW/2,y-WH/2,y+WH/2,0,.06,m.black); })); FX.bx(-1.5,1.5,PL,PL+3.4,0,.06,m.black);
  C.roofframe({...RF.main,part:.55}); gableWall(H,C,-1,STEP,'render'); STEP.forEach(([a,b,t])=>{ block(a,b,Z1-.35,Z1+.35,E-1.2,t-.9,m.slab); C.wall(FZ,a,b,E-1.2,t-.9,'greybrick',{}); C.wall(face('x',b),Z1-.35,Z1+.35,E-1.2,t-.9,'greybrick',{}); });
  block(WX0,WX1,Z1,WZ1,0,WE,m.slab); C.wall(face('x',WX1),Z1+.4,WZ1,0,WE,'greybrick',{holes:[[8.9,11.3,.3,PL+2.9]]}); face('x',WX1).bx(9.0,11.2,.3,PL+2.8,0,.06,m.black); C.wall(face('z',WZ1),WX0,WX1,0,WE,'greybrick',{}); C.roofframe({...RF.wing,z0:Z1+1.2,part:(sd)=>sd===1||sd===3});
  block(X1,CX,-CZ,CZ,0,.14,m.slab); C.courtwall(CX,-CZ,CX,-GW/2,CH); C.courtwall(CX,GW/2,CX,CZ,CH); C.courtwall(X1+.2,-CZ,CX-.3,-CZ,CH); { const F=face('x',GP); block(GP-GD,GP,-GW/2,GW/2,0,GH,m.slab); C.wall(F,-GW/2,GW/2,.02,GH,'greybrick',{holes:[[-1.4,1.4,0,3.4]]}); F.bx(-1.3,1.3,.1,3.3,0,.06,m.black); C.wall(face('z',GW/2),GP-GD,GP,.02,GH,'greybrick',{}); C.roofframe({...RF.gate,part:.45}); }
  scaffold(face('x',X1+.1),2.0,Z1,E-.8,.4); siteboard(CX+1.4,6.2,0);
},
// 1: burnt out: roof fallen in, far stepped gable still standing, near one torn, gatehouse smashed
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,broken,rubble,scorch,bg,cy,at,block}=H, C=CN(H), RF=roofs(C), {flip}=C, L=[], SO=[[150,146,136],[120,115,106],[86,82,76],[62,59,55],[134,128,118],[98,92,86]];
  scorch(X0,GP,Z0,WZ1-.5); bx(X0,X1,0,PL,Z0-.3,Z1+.3,m.slab); C.brick(face('x',X1),Z0,Z1,0,PL,{cols:C.SOOT,d1:.2});
  broken(face('x',X1+.15),Z0,Z1,s=>Math.abs(s)<1.3?PL+3.4:s<0?9.4-Math.abs(s+4.5)*.4:6.6+Math.sin(s)*.8,{cols:SO,w:.9}); broken(face('z',Z1+.35),-GX,GX,s=>s<-1?12.4+s*.2:s<2?9.6:6.4,{cols:SO,w:.9,t:.6}); broken(face('x',X0+.45),Z0,Z1,s=>8.4+Math.sin(s)*1.2,{cols:SO,w:.9});
  // the far gable wall keeps its steps, sooty
  C.wall(face('z',Z0+.35),X0,X1,0,E-1.2,'render',{cols:SO}); block(X0,X1,Z0-.35,Z0+.3,0,E-1.2,m.slab); C.wall(face('x',X1),Z0-.35,Z0+.35,0,E,'render',{cols:SO,tw:.7}); STEP.forEach(([a,b,t],i)=>{ if(i===2) t-=1.6; block(a,b,Z0-.35,Z0+.3,E-1.2,t,m.slab); C.wall(face('z',Z0+.35),a,b,E-1.2,t,'render',{cols:SO,tw:1.2}); C.wall(face('x',b),Z0-.35,Z0+.35,E-1.2,t,'render',{cols:SO,tw:.7}); if(i<2) C.tileroof({x0:a,x1:b,z0:Z0-.35,z1:Z0+.35,y:t,h:.6,over:.4,lift:.2,flare:0,kind:'gable',ax:'x',cols:C.BURNTILE(C.GREY_TILE),tw:.6,th:.6,band:0,rs:.5}); });
  // burnt lattice windows still in the standing wall
  BAYS.forEach(z=>{ [[Y1,z<4.5&&z],[Y2,z<-2]].forEach(([y,on])=>{ if(!on) return; face('x',X1+.15).bb(L,z-WW/2,z+WW/2,y-WH/2,y+WH/2-.4,.02,.12,[20,18,16]); [-WW/2,0,WW/2].forEach(o=>face('x',X1+.15).bb(L,z+o-.08,z+o+.08,y-WH/2,y+WH/2-.4,.1,.26,[84,34,28])); }); });
  C.brokenroof({...RF.main,z0:Z0+1.2,z1:3.2,y:8.4,h:4.4,sag:1.5,keep:.46,drop:8}); C.tilefall(X1,CX,-7.5,7.5,60,C.GREY_TILE);
  broken(face('x',WX1+.1),Z1,WZ1,s=>3.6+Math.sin(s*2)*.8,{cols:SO,w:.9}); broken(face('z',WZ1),WX0,WX1,s=>4.4-Math.abs(s)*.3,{cols:SO,w:.9}); broken(face('x',WX0+.45),Z1,WZ1,s=>3.4,{cols:SO,w:.9}); C.brokenroof({...RF.wing,z0:Z1+1.2,y:4.2,h:2.4,sag:.8,keep:.4,drop:4});
  // court wall in stumps, gatehouse tilted open, one red door leaf on the ground
  broken(face('x',CX+.25),-CZ,-GW/2,s=>1.9+Math.sin(s*2)*.5,{cols:SO,w:.8}); broken(face('x',CX+.25),GW/2,CZ,s=>s>5.4?.6:1.7,{cols:SO,w:.8}); broken(face('x',GP),-GW/2,-1.2,s=>3.6,{cols:SO,w:.8}); broken(face('x',GP),1.2,GW/2,s=>2.2,{cols:SO,w:.8}); broken(face('z',GW/2),GP-GD,GP,s=>2.4,{cols:SO,w:.8}); C.brokenroof({...RF.gate,y:3.3,h:1.6,sag:.6,keep:.5,drop:3.2});
  for(let i=0;i<4;i++) L.push([at(H.GEO(2.6,.12,.36),GP+.6,.32,1.2+i*.4,0,.25,.12),shade(C.RED[1],.2)]);
  { const B=[]; for(let z=-7.6;z<-5;z+=1) bb(B,X1+.17,X1+.34,9,9.35,z+.06,z+.94,[255,255,255]); mesh(B,m.team); bb(L,X1,X1+.2,8.9,9,-7.6,-4.7,[60,56,52]); }
  mesh(L); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.4,180,{ember:.08}); rubble(WX0+.4,WX1-.4,Z1+.3,WZ1-.4,2,60,{ember:.06});
},
// 2: a low heap of tile and white render, the stump of a stepped gable, red gate posts
destroyed2(H){
  const {m,bb,bx,shade,mesh,face,broken,rubble,scorch,cy,at,block}=H, C=CN(H), L=[], SO=[[150,146,136],[120,115,106],[86,82,76],[62,59,55],[134,128,118]], HEAP={cols:[...SO,[150,146,138],[74,78,80],[62,66,68],[200,198,190],[112,34,28]]};
  scorch(X0,GP,Z0,WZ1-.5); bx(X0,X1,0,.6,Z0,Z1,m.dark);
  broken(face('x',X0+.45),Z0,Z1,s=>1.6+Math.sin(s)*.6,{cols:SO}); broken(face('x',X1+.15),Z0,Z1,s=>1+Math.cos(s*1.3)*.5,{cols:SO}); broken(face('z',Z0+.35),X0,X1,s=>s<-3?1.6:s<0?2.7:s<2.6?3.7:1.9,{cols:SO,t:.6,w:.8});
  C.brokenroof({x0:-3.4,x1:2.6,z0:-3.5,z1:4,y:1.5,h:1.9,over:.9,lift:.3,kind:'gable',ax:'z',cols:C.GREY_TILE,tw:.75,th:.75,keep:.55,sag:.9,drop:1.5});
  broken(face('x',CX+.25),-CZ,-GW/2,s=>.8+Math.sin(s*2)*.4,{cols:SO,w:.8}); [[GP-.3,-1.6,2.1],[GP-.3,1.6,1.2]].forEach(([x,z,h])=>L.push([at(cy(.22,.24,h,10),x,h/2,z),[100,34,28]])); for(let i=0;i<4;i++) L.push([at(H.GEO(2.4,.12,.36),GP-.6,.3,-.6+i*.4,0,.3,.1),shade(C.RED[1],.25)]);
  C.tilefall(X1,CX+.6,-7,7,80,C.GREY_TILE); C.tilefall(X0+1,X1-1,3,8,50,C.GREY_TILE,1.4);
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.2,380,HEAP); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.8,130,HEAP);
}});
}
