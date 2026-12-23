// Starter: copy this file to ../buildings/<game-id>.js and replace the shape.
// It shows the calls and all six states. It is a plain box on purpose, so it is NOT a style reference.
{ const x0=-9,x1=9,z0=-8,z1=8,E=9, door=[-3.9,3.9,0,6.2], glass=[-7.6,7.6,5,7.4];   // shared by every state, so nothing shifts between them
registerBuilding({ id:'starter', name:'Starter', role:'What it does · 2 × 2 tiles', dist:70, ty:5, seed:7,
build(H){
  const {m,face,block,skin,flat,trim,glaze,bigdoor,posts,unit,CONC}=H, X=face('x',x1), Z=face('z',z1);
  block(x0,x1,z0,z1,0,E,m.slab);                                                          // solid core
  skin(X,z0+.1,z1-.1,2,E-.1,{holes:[door]}); skin(Z,x0+.1,x1-.1,2,E-.1,{holes:[glass]});  // small lapped sheets
  for(const F of [X,Z]) skin(F,-7.9,7.9,.05,1.9,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:F===X?[door]:[]});
  bigdoor(X,-3,3,5.4); glaze(Z,-7.4,7.4,5.2,7.2,12,2); posts(X,[-7.7,7.7],0,E); posts(Z,[-8.7,8.7],0,E);
  const y=flat(x0,x1,z0,z1,E); trim(X,z0,z1,E+.45,.5); trim(Z,x0,x1,E+.45,.5); unit(-3,y,-2,2.8,1.4,3.4,2);
},
// 1: foundation, first columns, materials on the slab
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,PRIMER,YEL}=H; siteboard(7.6,-3); block(x0,x1,z0,z1,0,.5,m.slab); steelframe(x0+.5,x1-.5,z0+.5,z1-.5,E,{floors:2,upto:.32});
  const L=[]; for(let i=0;i<6;i++) bb(L,-3,4,.5+(i>>1)*.4,.85+(i>>1)*.4,2+(i%2)*.6,2.45+(i%2)*.6,shade(PRIMER[0],.3)); [[-8.6,-7.6],[8.6,-7.6],[-8.6,7.6],[8.6,7.6]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.7,z-.12,z+.12,YEL)); mesh(L);
},
// 2: full frame, floors, scaffold, first wall sheets
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,CONC}=H, X=face('x',x1), Z=face('z',z1); block(x0,x1,z0,z1,0,.5,m.slab); steelframe(x0+.5,x1-.5,z0+.5,z1-.5,E,{floors:2}); block(x0+.4,x1-.4,z0+.4,z1-.4,4.3,4.6,m.deck);
  for(const F of [X,Z]) { F.bx(-7.9,7.9,.4,2,-.4,0,m.slab); skin(F,-7.9,7.9,.05,2,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:F===X?[door]:[]}); } scaffold(Z,-8.6,-1,6.5); siteboard(7,3,4.5);
},
// 3: closed in, one side still open, roof and door missing
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,glaze,posts,CONC}=H, X=face('x',x1), Z=face('z',z1); block(x0,x1,z0,z1,0,.5,m.slab); block(x0,x1-.5,z0,z1-.5,.5,E-.6,m.black); steelframe(x0+.2,x1-.2,z0+.2,z1-.2,E,{floors:2,brace:0});
  X.bx(z0,z1,.4,E-.4,-.5,0,m.slab); Z.bx(x0,2,.4,E-.4,-.5,0,m.slab); skin(X,z0+.1,z1-.1,2,E-.4,{holes:[door]}); X.bx(-3,3,.3,5.4,0,.1,m.black); skin(Z,x0+.1,2,2,E-.4,{holes:[glass]}); glaze(Z,-7.4,1.8,5.2,7.2,8,2);
  for(const F of [X,Z]) skin(F,-7.9,F===X?7.9:2,.05,1.9,{tw:2.3,th:1.5,cols:CONC,mt:m.any,holes:F===X?[door]:[]}); scaffold(Z,2,8.6,E-1); siteboard(6,-4,E-.7); posts(X,[-7.7,7.7],0,E);
},
// 1: hit hard, roof gone, still recognizable
destroyed1(H){
  const {face,broken,rubble,scorch,steelframe,trim}=H, X=face('x',x1), Z=face('z',z1), B=face('x',x0+.5), N=face('z',z0+.5); scorch(x0,x1,z0,z1); steelframe(x0+.7,x1-.7,z0+.7,z1-.7,E,{floors:2,upto:.55,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(X,z0,z1,s=>s>-3.4&&s<3.4?0:s<0?7.6:4.4); broken(Z,x0,x1,s=>6.4-Math.abs(s+4)*.45); broken(B,z0,z1,s=>7.5); broken(N,x0,x1,s=>7.8-Math.max(0,s)*.5); trim(X,z0+.2,-4.4,6.4,.3); rubble(x0+.6,x1-.6,z0+.6,z1-.6,3.4,150,{ember:.1});
},
// 2: low heap that units can walk past, no team color
destroyed2(H){
  const {face,broken,rubble,scorch}=H; scorch(x0,x1,z0,z1); broken(face('x',x0+.6),z0,z1,s=>1.6); broken(face('z',z0+.6),x0,x1,s=>1.9-Math.max(0,s)*.2); rubble(x0+.4,x1-.4,z0+.4,z1-.4,1.7,190);
}}); }
