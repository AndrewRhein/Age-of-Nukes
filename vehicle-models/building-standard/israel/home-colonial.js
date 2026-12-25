// Old stone house (il-home-colonial), 2 × 2 tiles: the Israeli counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey block with a large pitched roof to the sun, a chimney at each end, dormers, a two-storey gabled centrepiece on
// columns with steps in the middle of the front, a lower one-storey kitchen wing on +Z.
// Israeli: rough golden stone in visible courses with smooth corner stones, a low red-orange tile roof, dark green shutters, a loggia of three
// arches on each floor with a green iron rail, the wing under a flat terrace roof with two solar water heaters, bougainvillea and one cypress.
{
// ---------- shared by every state (metres) ----------
const X0=-5.4, X1=5.4, Z0=-8.0, Z1=8.0;                    // main block
const PL=.9, F2=5.5, E=10.2;                               // plinth top, upper floor, eave
const BX=6.5, AX=8.0, AZ=3.15, AE=10.9;                    // centre bay: back wall and front of the loggia, half width, top of its wall
const WX0=-4.6, WX1=2.6, WZ1=12.4, WE=5.3;                 // kitchen wing on +Z
const CH=[[-1.6,-7.4],[-1.6,7.4]], CHT=18.9;               // chimneys in the end walls
const BAYS=[-6.5,-4.35,4.35,6.5], Y1=3.2, Y2=7.75, WW=1.0, WH=2.3;
const SIDE=[-2.7,2.7], DORM=[-5.4,5.4], STN={k:.62,rough:.1};
const wing={x0:WX0,x1:WX1,z0:Z1-.2,z1:WZ1}, bayo={x0:X1-.4,x1:AX,z0:-AZ,z1:AZ};
const roofs=()=>({ main:{x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:5.1,over:.7,ins:4.6,kind:'hip',ax:'z',s:.8,mat:'tile',snow:0},
  bay:{x0:1.4,x1:AX,z0:-AZ,z1:AZ,y:AE,h:2.1,over:.45,kind:'gable',ax:'x',s:.65,mat:'tile',snow:0,gable:'render'},
  wing:{kind:'flat',...wing,y:WE,over:.3,p:.62,bh:.26,t:1.5} });
const base=(H,C)=>{ const {face,m,block}=H,{flip}=C,o={k:.7,h:.45,cols:C.JER.map(q=>C.K(q,.86))}; block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,PL,m.black); block(X1,AX-.02,-AZ+.02,AZ-.02,0,PL,m.slab); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.6,m.slab);
  [[face('x',X1),Z0,-AZ],[face('x',X1),AZ,Z1],[flip(face('x',X0)),Z0,Z1],[face('z',Z1),WX1,X1],[face('z',Z1),X0,WX0],[flip(face('z',Z0)),X0,X1],[face('x',AX),-AZ,AZ],[face('z',AZ),X1,AX],[flip(face('z',-AZ)),X1,AX]].forEach(([F,a,b])=>C.wall(F,a,b,0,PL,'base',o)); [[face('x',WX1),Z1,WZ1],[face('z',WZ1),WX0,WX1],[flip(face('x',WX0)),Z1,WZ1]].forEach(([F,a,b])=>C.wall(F,a,b,0,.6,'base',{...o,h:.3})); H.stairs(face('x',AX+.2),-1.7,1.7,0,3,PL/3,.36,C.JERP[1]); };
// the loggia: three arches on each floor. n = how many floors stand
const loggia=(H,C,{n=2,back='glass',rail=1,cols,ring}={})=>{ const {face,mesh,bb,m,block}=H,F=face('x',BX),o={d:AX-BX,pier:.5,style:'round',back,warm:.4,...(cols?{cols}:{}),...(ring?{ring}:{})}; C.arcade(F,-AZ,AZ,3,PL,F2-PL-.1,{...o,ah:3.7}); if(n>1) C.arcade(F,-AZ,AZ,3,F2+.1,AE-F2-.1,{...o,ah:3.75}); const L=[]; for(let i=0;i<4;i++) bb(L,BX,AX+.28,F2-.18,F2+.1,-AZ-.2+i*(AZ+.2)/2+.01,-AZ-.2+(i+1)*(AZ+.2)/2-.01,H.shade(ring?ring[0]:C.JERP[2],.06)); mesh(L); if(rail&&n>1) C.ironrail(C.off(face('x',AX),.14),-AZ+.1,AZ-.1,F2+.1,{h:.95,step:.26,q:C.GREENDK}); };
const flanks=(H,C)=>[H.face('z',AZ),C.flip(H.face('z',-AZ))].forEach(F=>{ C.wall(F,X1,AX,PL,F2-.15,'stone',STN); C.wall(F,X1,AX,F2+.1,AE,'stone',STN); });

registerBuilding({ id:'il-home-colonial', name:'Old Stone House', role:'Golden stone house with a red tile roof and arched loggia · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const {m,bb,shade,face,mesh,block,bush}=H, C=IL(H), RF=roofs(), {flip}=C, L=[], Q=[], LT=[255,222,150], c=(WX0+WX1)/2;
  const FX=face('x',X1), FZ=face('z',Z1), BXf=flip(face('x',X0)), BZ=flip(face('z',Z0)), WF=face('x',WX1), WG=face('z',WZ1), WB=flip(face('x',WX0));
  // ---------- main block: rough courses, smooth corner stones, tall windows with green shutters ----------
  base(H,C); block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); block(X1-.1,BX,-AZ+.02,AZ-.02,0,AE,m.slab);
  const pf=C.grid(BAYS,[Y1,Y2]), pb=C.grid(C.spread(Z0+.4,Z1-.4,5),[Y1,Y2]), ps=C.grid(SIDE,[Y2]), pq=C.grid(SIDE,[Y1,Y2]);
  [[FX,Z0,Z1,[...C.holes(pf,WW,WH),[-AZ,AZ,0,E]]],[BXf,Z0,Z1,C.holes(pb,WW,WH)],[FZ,X0,X1,[...C.holes(ps,WW,WH),[WX0,WX1,0,WE]]],[BZ,X0,X1,C.holes(pq,WW,WH)]].forEach(([F,a,b,h])=>C.wall(F,a,b,PL,E,'stone',{...STN,holes:h}));
  [[FX,Z0,-AZ],[FX,AZ,Z1],[BXf,Z0,Z1],[FZ,X0,X1],[BZ,X0,X1]].forEach(([F,a,b])=>{ C.stringcourse(F,a,b,F2-.05,{h:.26,d:.3}); C.stringcourse(F,a,b,E-.25,{h:.3,d:.34}); });
  const o={style:'stone',k:.62,shut:C.GREENSH,warm:.25,nx:2,ny:2}; C.windows(FX,pf,WW,WH,o); C.windows(FZ,ps,WW,WH,o); C.windows(BZ,pq,WW,WH,o); C.windows(BXf,pb,WW,WH,{...o,shut:null});
  [[X1,Z1,1,1],[X1,Z0,1,-1],[X0,Z1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,PL+.05,E-.45,i,j,{h:.6,l:.85}));
  // ---------- tile roof, dormers, stone chimneys ----------
  C.seamroof(RF.main); DORM.forEach(z=>C.dormer({...RF.main,cols:C.REDTILE,trim:C.WHT},'x+',z,{t:.16,w:1.15,h:1.25,cheek:C.JER,warm:.4}));
  CH.forEach(([x,z])=>C.chimney(x,z,E,CHT,{w:1.7,d:.95,cols:C.JER,hood:0})); { const K=[]; CH.forEach(([x,z])=>[-.4,.4].forEach(e=>K.push([H.at(H.cy(.16,.2,.6,9),x+e,CHT+.3,z),shade(C.REDTILE[1],.1)]))); mesh(K); }
  C.downpipe(FX,[Z0+.75,Z1-.75],.1,E-.4,{d:.34,r:.07,q:C.GREENDK});
  // ---------- loggia: three arches on each floor, iron rail, tiled gable with a round window ----------
  flanks(H,C); loggia(H,C); block(BX,AX-.02,-AZ,AZ,AE-.3,AE,m.slab); C.seamroof(RF.bay); C.portholes(face('x',AX),[[0,AE+.62]],.85,{q:C.TRIM,warm:.6}); C.doors(face('x',BX),0,1.3,2.7,{y0:PL});
  [-1.07,1.07].forEach(z=>{ bb(L,AX+.02,AX+.3,PL+2.75,PL+2.85,z-.05,z+.05,[52,56,54]); bb(Q,AX+.18,AX+.42,PL+2.3,PL+2.75,z-.12,z+.12,LT); });
  // ---------- kitchen wing: terrace roof with two water heaters, glazed door under a tiled hood ----------
  { const pw=[[c-1.75,2.7],[c+1.75,2.7]], pe=[[11.6,2.7]], dr=[[9.15,10.65,0,3.5]], da=[[9.9,.6]]; block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE,m.black); C.wall(WF,Z1,WZ1,.6,WE,'stone',{...STN,holes:[...C.archholes(da,1.4,2.9),...C.holes(pe,.7,1.5)]}); C.wall(WG,WX0,WX1,.6,WE,'stone',{...STN,holes:C.holes(pw,1.0,1.9)}); C.wall(WB,Z1,WZ1,.6,WE,'stone',STN);
    C.windows(WG,pw,1.0,1.9,o); C.windows(WF,pe,.7,1.5,{style:'stone',k:.5}); C.archwins(WF,da,1.4,2.9,{rw:.3,rd:.28,ny:2,q:C.GREENDK,sill:0,warm:.5}); H.stairs(WF,9.1,10.7,.1,2,.3,.36,C.JERP[1]); [[WX1,1],[WX0,-1]].forEach(([x,i])=>C.quoins(x,WZ1,.65,WE-.4,i,1,{h:.55,l:.75}));
    const y=C.flatroof({...RF.wing,cols:C.JERP}).top; C.solar(c+1.35,10.6,y,{n:2,k:.98}); C.coolers(c-2.2,11.2,y,{n:1,k:.8}); bb(L,WX0+.2,WX1-.2,WE-.05,WE+.02,Z1,Z1+.2,C.JERP[1]); C.bougain(face('z',WZ1),WX1-1.0,WX1+.15,0,WE+.8,{d:.5}); C.bougain(WF,WZ1-.6,WZ1+.3,.4,WE+.9,{d:.45}); }
  // ---------- one cypress and low shrubs along the front ----------
  C.cypress(X1+1.6,Z0+.9,6.6,{r:.7}); { const G=[]; for(let z=3.7;z<7.7;z+=.42) bush(G,X1+.7,0,z,.42,.6,.3,3); for(let z=-5.8;z<-3.5;z+=.42) bush(G,X1+.7,0,z,.42,.6,.3,3); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: stone plinth, cast floor, first courses, stone blocks and tiles on site
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard}=H, C=IL(H), L=[]; base(H,C); C.paving(L,{x0:X0+.2,x1:X1-.2,z0:Z0+.2,z1:Z1-.2},PL,PL+.12,{cols:C.BETON});
  const w=(F,a,b,h)=>C.wall(F,a,b,PL,PL+h,'stone',STN); w(face('x',X1),Z0,-AZ,1.35); w(face('x',X1),AZ,Z1,.5); w(face('z',Z1),X0,X1,.5); w(C.flip(face('x',X0)),Z0,Z1,1.3); w(C.flip(face('z',Z0)),X0,X1,1.3); [[X1-.45,X1,Z0,-AZ,1.3],[X1-.45,X1,AZ,Z1,.45],[X0,X0+.45,Z0,Z1,1.25],[X0,X1,Z0,Z0+.45,1.25],[X0,X1,Z1-.45,Z1,.45]].forEach(([a,b,c,d,h])=>block(a+.05,b-.02,c+.05,d-.02,PL,PL+h,m.slab)); C.quoins(X1,Z0,PL,PL+1.3,1,-1,{h:.6,l:.85});
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) if(k<2||i<2) bb(L,AX-.1+j*.85,AX+.7+j*.85,.05+k*.52,.52+k*.52,4.2+i*1.05,5.2+i*1.05,shade(pick(C.JER),.14)); for(let k=0;k<4;k++) for(let i=0;i<9;i++) bb(L,-2.6+(k%2)*.1,-1.9+(k%2)*.1,PL+.12+k*.42,PL+.5+k*.42,2+i*.16,2.12+i*.16,shade(pick(C.REDTILE),.2)); for(let k=0;k<2;k++) for(let i=0;i<7;i++) bb(L,1+i*.2,1.08+i*.2,PL+.2+k*.18,PL+.3+k*.18,-5,.5,shade(C.REBAR,.3));
  mesh(L); siteboard(AX+1.0,-5.4,0);
},

// 2: stone up to the first floor with its arches, block walls between concrete posts above, bare rafters, chimneys climbing, scaffold on the front
build2(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=IL(H), RF=roofs(), L=[]; base(H,C);
  const h1=C.holes(C.grid(BAYS,[Y1]),1.2,2.5), GB=C.BLOCK.map(q=>C.K(q,1.45)); [[face('x',X1),Z0,Z1,[...h1,[-AZ,AZ,0,E]]],[face('z',Z1),X0,X1,[]],[C.flip(face('x',X0)),Z0,Z1,[]],[C.flip(face('z',Z0)),X0,X1,[]]].forEach(([F,a,b,h])=>C.wall(F,a,b,PL,F2-.2,'stone',{...STN,holes:h}));
  block(X0+.05,X0+.5,Z0+.05,Z1-.05,PL,F2-.2,m.slab); block(X0+.05,X1-.05,Z0+.05,Z0+.5,PL,F2-.2,m.slab); block(X0+.05,X1-.05,Z1-.5,Z1-.02,PL,F2-.2,m.slab); block(X1-.5,X1-.02,Z0+.05,Z1-.05,PL,F2-.2,m.black); C.paving(L,{x0:X0,x1:X1,z0:Z0,z1:Z1},F2-.25,F2,{g:.12,cols:C.BETON});
  loggia(H,C,{n:1,back:'dark'}); C.paving(L,bayo,F2-.02,F2+.12,{g:.1,cols:C.BETON});
  // upper floor: posts, a ring beam, blockwork part way
  const post=(x,z,t)=>{ bb(L,x-.2,x+.2,F2,t,z-.2,z+.2,shade(pick(C.BETON),.12)); }; [Z0+.2,-4.2,4.2,Z1-.2].forEach(z=>[X0+.2,X1-.2].forEach(x=>post(x,z,E-.1))); [0].forEach(x=>[Z0+.2,Z1-.2].forEach(z=>post(x,z,E-.1))); [-AZ+.2,AZ-.2].forEach(z=>post(AX-.2,z,AE-.1)); [[X0,X1,Z0,Z0+.4],[X0,X1,Z1-.4,Z1],[X0,X0+.4,Z0,Z1],[X1-.4,X1,Z0,Z1]].forEach(([a,b,c,d])=>bb(L,a,b,E-.4,E,c,d,shade(C.BETON[0],.08))); [[X1-.4,AX,-AZ,-AZ+.4],[X1-.4,AX,AZ-.4,AZ],[AX-.4,AX,-AZ,AZ]].forEach(([a,b,c,d])=>bb(L,a,b,AE-.35,AE,c,d,shade(C.BETON[2],.08))); [face('x',X1),face('z',Z1)].forEach((F,i)=>C.wall(F,i?X0:Z0,i?X1:-AZ,F2,F2+(i?1.7:2.5),GB,{len:.8,h:.4,d1:.04})); block(X1-.3,X1,Z0,-AZ,F2,F2+2.45,m.dark); block(X0,X1,Z1-.3,Z1,F2,F2+1.65,m.dark);
  C.roofframe({...RF.main,step:1.1}); C.roofframe({...RF.bay,step:.9}); CH.forEach(([x,z],i)=>C.chimney(x,z,PL,i?13.6:16.2,{w:1.7,d:.95,cols:C.JER,hood:0}));
  C.wall(face('x',WX1),Z1,WZ1,.6,3.1,'stone',{...STN,holes:[[9.15,10.65,0,3.5]]}); C.wall(face('z',WZ1),WX0,WX1,.6,3.1,'stone',{...STN,holes:C.holes([[-2.75,2.7],[.75,2.7]],1.0,1.9)}); C.cframe({x0:WX0+.2,x1:WX1-.2,z0:Z1+.3,z1:WZ1-.2},[WE-.3],{y0:.5,nx:2,nz:1,w:.34,slabs:0,props:0}); C.roofframe({...RF.wing,ax:'x',part:.3,prop:2});
  mesh(L); scaffold(face('x',X1+.1),Z0-.1,-AZ-.3,E-1.4,.4); siteboard(AX+1.0,6.0,0);
},

// 3: stone up everywhere, shutters only on the far half, main roof half tiled, loggia without rail, terrace slab bare
build3(H){
  const {m,face,block,siteboard,scaffold}=H, C=IL(H), RF=roofs(), FX=face('x',X1), FZ=face('z',Z1); base(H,C);
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); block(X1-.1,BX,-AZ+.02,AZ-.02,0,AE,m.slab); const pn=C.grid([4.35,6.5],[Y1,Y2]), pf=C.grid([-6.5,-4.35],[Y1,Y2]), ps=C.grid(SIDE,[Y2]);
  C.wall(FX,Z0,Z1,PL,E,'stone',{...STN,holes:[...C.holes(pf,WW,WH),...C.holes(pn,1.1,2.4),[-AZ,AZ,0,E]]}); C.wall(FZ,X0,X1,PL,E,'stone',{...STN,holes:[[WX0,WX1,0,WE],...C.holes(ps,1.1,2.4)]}); C.wall(C.flip(face('x',X0)),Z0,Z1,PL,E,'stone',STN); C.wall(C.flip(face('z',Z0)),X0,X1,PL,E,'stone',STN); C.windows(FX,pf,WW,WH,{style:'stone',k:.62,shut:C.GREENSH,warm:.05,nx:2,ny:2}); [[X1,Z1,1,1],[X1,Z0,1,-1],[X0,Z1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,PL+.05,E-.45,i,j,{h:.6,l:.85})); C.stringcourse(FX,Z0,-AZ,F2-.05,{h:.26,d:.3});
  flanks(H,C); loggia(H,C,{back:'dark',rail:0}); C.roofframe({...RF.main,step:1.1,part:.5}); C.roofframe({...RF.bay,step:.9}); CH.forEach(([x,z],i)=>C.chimney(x,z,E-.4,CHT-i*1.6,{w:1.7,d:.95,cols:C.JER,hood:0}));
  block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE,m.black); C.wall(face('x',WX1),Z1,WZ1,.6,WE,'stone',{...STN,holes:[[9.15,10.65,0,3.5],...C.holes([[11.6,2.7]],.7,1.5)]}); C.wall(face('z',WZ1),WX0,WX1,.6,WE,'stone',{...STN,holes:C.holes([[-2.75,2.7],[.75,2.7]],1.0,1.9)}); C.wall(C.flip(face('x',WX0)),Z1,WZ1,.6,WE,'stone',STN); C.roofframe({...RF.wing,ax:'x',part:.62,prop:.3,cols:C.JERP});
  scaffold(FX,AZ+.4,Z1+.1,E-.8,.5); siteboard(AX+1.0,-6.0,0);
},

// burnt out: stone walls ragged and sooty with their window frames, tile roof down to charred rafters, chimneys standing, half the loggia left
destroyed1(H){
  const {m,bb,shade,pick,mesh,face,rubble,scorch,bg,block}=H, C=IL(H), RF=roofs(), L=[], CHAR=[[52,42,36],[66,52,42],[40,35,32]], BS=C.soot(C.JER), RG=[[156,136,102],[132,114,86]], HEAP={cols:[...BS,...C.soot(C.REDTILE),[60,48,40]]};
  scorch(X0,AX,Z0,WZ1-.5); base(H,C); const wo={kind:'stone',y0:PL,rough:1}, win=C.holes(C.grid(BAYS,[Y1]).concat(C.grid([-6.5,-4.35],[Y2])),WW,WH,.05);
  C.brokenwall(face('x',X1),Z0,Z1,s=>Math.abs(s)<AZ?0:s<0?9.8-Math.abs(s+5)*.25:7-(s-3)*.3,{...wo,holes:win}); C.brokenwall(face('z',Z1),X0,X1,s=>s<0?9-Math.abs(s+3)*.3:7-s*.25,{...wo,holes:C.holes([[-2.7,Y2]],WW,WH,.05)}); C.brokenwall(C.flip(face('x',X0)),Z0,Z1,s=>9+Math.sin(s)*.9,wo); C.brokenwall(C.flip(face('z',Z0)),X0,X1,s=>9.8-Math.abs(s)*.25,wo);
  { const W=[],q=()=>shade(RG[0],.2),fr=(F,s,y)=>{ [-1,1].forEach(e=>F.bb(W,s+e*.62-.11,s+e*.62+.11,y-1.2,y+1.2,0,.34,q())); F.bb(W,s-.85,s+.85,y+1.18,y+1.45,0,.4,q()); F.bb(W,s-.85,s+.85,y-1.42,y-1.18,0,.44,q()); }; [[-6.5,Y1],[-4.35,Y1],[-6.5,Y2],[-4.35,Y2],[4.35,Y1],[6.5,Y1]].forEach(([s,y])=>fr(face('x',X1),s,y)); fr(face('z',Z1),-2.7,Y2); mesh(W); C.shutters(face('x',X1),[[-6.5,Y1],[-6.5,Y2]],WW,WH,[36,62,48],{t:.2}); }
  [[X1,Z0,1,-1,9],[X1,Z1,1,1,5.4],[X0,Z1,-1,1,8]].forEach(([x,z,i,j,h])=>C.quoins(x,z,PL+.1,h,i,j,{h:.6,l:.85,q:RG[0]})); CH.forEach(([x,z],i)=>C.chimney(x,z,PL-.1,i?E+2.4:CHT,{w:1.7,d:.95,cols:C.JER,hood:0,burnt:i?2:1}));
  C.brokenroof({...RF.main,y:E-1.2,h:4.8,keep:.52,drop:7});
  // loggia: ground floor arches stand, one pier and the broken gable above them
  block(X1-.3,BX,-AZ,AZ,PL,F2,m.dark); loggia(H,C,{n:1,back:'dark',cols:BS,ring:RG}); C.brokenwall(face('x',AX),-AZ,AZ,s=>s<-1.6?9.6:s<.2?6.6:0,{kind:'stone',y0:F2,rough:.6}); C.brokenwall(C.flip(face('z',-AZ)),X1,AX,s=>9.4,{kind:'stone',y0:PL,rough:.6}); C.brokenwall(face('z',AZ),X1,AX,s=>5.4,{kind:'stone',y0:PL,rough:.5}); C.ironrail(C.off(face('x',AX),.14),-AZ+.1,.2,F2+.1,{h:.95,step:.26,q:[34,52,42]});
  for(let i=0;i<4;i++) L.push([bg([X0+1,PL+.5+i*.4,-6+i*3],[X1-1,PL+1.6,-5+i*3.2],.18,.18,5),shade(pick(CHAR),.2)]);
  C.brokenwall(face('x',WX1),Z1,WZ1,s=>4.4+Math.sin(s*2)*.5,{kind:'stone',y0:.5,rough:.6,holes:[[9.15,10.65,0,3.5]]}); C.brokenwall(face('z',WZ1),WX0,WX1,s=>4.6-Math.abs(s)*.2,{kind:'stone',y0:.5,rough:.6,holes:C.holes([[-2.75,2.7]],1.0,1.9)}); C.brokenwall(C.flip(face('x',WX0)),Z1,WZ1,s=>4.4,{kind:'stone',y0:.5,rough:.6}); block(WX0,WX1,Z1,WZ1,0,.6,m.dark); C.brokenroof({...RF.wing,y:WE-.9,over:.1,keep:.5,drop:4}); C.solar(.3,10.8,WE-.8,{n:2,k:.98,burnt:1});
  { const B=[]; for(let z=-7.4;z<-3.8;z+=1) bb(B,X1+.24,X1+.42,9.05,9.3,z+.06,z+.94,[255,255,255]); mesh(B,m.team); bb(L,X1,X1+.27,8.98,9.36,-7.5,-3.7,[60,56,50]); }
  mesh(L); C.tilefall(X1+.4,AX+1.2,-8,-3.4,60,'tile'); C.tilefall(X1+.3,AX+.8,3.4,8,60,'tile'); C.tilefall(WX1+.2,X1+.8,8.2,11,30,'tile');
  rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.4,170,{ember:.08,...HEAP}); rubble(WX0+.4,WX1-.4,Z1+.3,WZ1-.4,2,60,{ember:.06,...HEAP});
},

// low heap of golden stone and red tiles; one chimney stump and a single arch
destroyed2(H){
  const {m,bg,mesh,face,rubble,scorch,shade,pick,block,J,R}=H, C=IL(H), L=[], CHAR=[[52,42,36],[70,54,42],[40,35,32]], BS=C.soot(C.JER), HEAP={cols:[...BS,[206,178,124],[222,196,142],[150,70,44],[120,58,40],[60,48,40]]};
  scorch(X0,AX,Z0,WZ1-.5); block(X0,X1,Z0,Z1,0,.6,m.dark); C.wall(face('x',X1),Z0,Z1,0,.8,'base',{k:.7,h:.4,cols:BS}); C.wall(face('z',Z1),X0,X1,0,.8,'base',{k:.7,h:.4,cols:BS});
  C.brokenwall(C.flip(face('x',X0)),Z0,Z1,s=>2.0+Math.sin(s)*.6,{kind:'stone',rough:.8}); C.brokenwall(C.flip(face('z',Z0)),X0,X1,s=>2.4-Math.abs(s)*.15,{kind:'stone',rough:.8}); C.brokenwall(face('x',X1),Z0,-3.5,s=>1.7,{kind:'stone',rough:.6}); C.chimney(...CH[0],0,3.8,{w:1.7,d:.95,cols:C.JER,hood:0,burnt:2});
  block(X1,AX,-AZ,AZ,0,.5,m.dark); C.arcade(face('x',BX),-AZ,-.95,1,.4,3.9,{d:1.2,pier:.5,ah:3.6,back:'dark',cols:BS,ring:[[156,136,102],[132,114,86]]});
  for(let i=0;i<12;i++){ const x=-3.4+R()*6.6,z=-6.4+R()*13,a=R()*3.14,l=1.2+R()*1.1,y=1.0+R()*1.5; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.2),z+Math.sin(a)*l],.13,.13,5),shade(pick(CHAR),.25)]); } mesh(L);
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.2,360,HEAP); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.8,130,HEAP); C.tilefall(X0+.5,X1+1.4,Z0+.5,Z1,200,'tile',2.4);
}});
}
