// Kibbutz house (il-home-farmhouse), 2 × 2 tiles: the Israeli counterpart of the Farmhouse on the same plan.
// Kept: a tall house whose long roof faces the sun, two gabled windows breaking the eave, a full-length porch along the front, the lower
// kitchen wing off the +Z gable, the chimney at the far gable, the tower with its turning wind wheel on the sunny corner.
// Israeli: sand render on a pale concrete foot, a low roof of weathered salmon tiles, lawn-green shutters and doors, a thin white concrete
// porch roof on slim pipes, solar water heaters on the wing, and a small round kibbutz water tower on four legs under the wind wheel.
{
// ---------- shared by every state (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, FL=.8, E=8.0, RI=3.5, OV=.6, XC=(X0+X1)/2;            // main block, floor, eaves, ridge rise
const CG=[-4.6,1.9], CW=1.5, CX=X1+1.0, CT=9.0, CR=1.25, CY=7.7;                      // gabled windows: centres, half width, front, wall top, rise, middle
const WX0=-4.4, WX1=1.6, WZ1=11.2, WE=4.9, WR=2.3, WC=(WX0+WX1)/2;                    // wing
const PX=6.0, PY=4.15, PZ0=-8.2, PZ1=5.1;                                            // porch: front, underside of its roof
const CH=[XC,Z0+.6,14.3];                                                            // chimney in the far gable
const WP=[7.75,-6.4], TT=14.6, TKR=1.75, TKH=3.0, HY=17.1;                           // water tower: centre, top, radius and height of the tank, wheel hub
const DOOR=-1.35, GWIN=[-6.3,-3.9,1.2,3.6], POSTS=[PZ0+.25,-5.5,-2.8,.1,2.6,PZ1-.25];
const WW=1.05, WH=1.8, Y1=2.75, DW=[1.35,2.2], NW=[-3.1,2.1], BWN=[-6,-2.6,1.2,3.4], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const SAND=[[255,236,186],[248,228,174],[255,240,196],[242,220,166]], LAWN=[104,152,80], TL=[[204,128,94],[190,112,80],[216,142,108],[176,100,70],[208,134,98]];
const roofs=C=>{ const S={mat:'tile',cols:TL,cap:TL[2],gable:'render',gcols:SAND,trim:C.WHT}; return { main:{...S,x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:RI,over:OV,kind:'gable',ax:'z',s:.8},
  wing:{...S,x0:WX0,x1:WX1,z0:Z1-.4,z1:WZ1,y:WE,h:WR,over:.45,kind:'gable',ax:'z',s:.7},
  dor:c=>({...S,fine:.62,x0:.8,x1:CX,z0:c-CW,z1:c+CW,y:CT,h:CR,over:.3,kind:'gable',ax:'x',band:0,s:.36}) }; };

const tools=(H,C)=>{ const {bg,at,bb,shade,pick,mesh,face,GEO,m,PI,cy,block,add}=H,{flip}=C, GB=C.BLOCK.map(q=>C.K(q,1.5));
  const F={x:face('x',X1),b:flip(face('x',X0)),n:flip(face('z',Z0)),z:face('z',Z1),wx:face('x',WX1),wz:face('z',WZ1),wb:flip(face('x',WX0))};
  const P=S=>S.map(s=>[s,Y1]), pb=C.grid(BWN,[Y1]).concat([[-4.3,6.1],[1.2,6.1]]), pn=[[NW[0],Y1],[NW[1],Y1],[XC,6.3]], pz=[[2.85,6.3]], wz=[[-3.0,2.75],[.2,2.75]], wx=[[9.6,2.75]];
  // walls: face, ends, foot, top, holes, windows
  const W=[[F.x,Z0,Z1,FL,E+.1,[...C.holes(P(GWIN),WW,WH),[DOOR-.75,DOOR+.75,FL,FL+2.75],...CG.map(c=>[c-CW+.1,c+CW-.1,6.1,9])],P(GWIN)],[F.b,Z0,Z1,FL,E+.1,C.holes(pb,WW,WH),pb],[F.n,X0,X1,FL,E+.1,C.holes(pn,WW,WH),pn],[F.z,X0,X1,FL,E+.1,[...C.holes(pz,WW,WH),[WX0,WX1,0,WE]],pz],
    [F.wx,Z1,WZ1,.6,WE+.1,[...C.holes(wx,WW,1.7),[6.1,8.1,0,3.3]],wx],[F.wz,WX0,WX1,.6,WE+.1,C.holes(wz,WW,1.7),wz],[F.wb,Z1,WZ1,.6,WE+.1,C.holes([[8,2.75]],WW,1.7),[[8,2.75]]]];
  const sand=(i,o={})=>{ const [f,a,b,c,d,h]=W[i]; C.wall(f,a,b,c,d,SAND,{len:1.3,h:.9,holes:h,...o}); }, win=(i,o={})=>C.windows(W[i][0],W[i][6],WW,i>3?1.7:WH,{style:'plain',k:.9,shut:LAWN,nx:2,ny:2,warm:.2,...o});
  const grey=(i,h,{mt=m.black,...o}={})=>{ const [f,a,b,c,,hs]=W[i]; f.bx(a+.05,b-.05,c-.1,h-.04,-.34,-.01,mt); C.wall(f,a,b,c,h,GB,{len:.85,h:.42,d1:.05,gap:.05,holes:hs,...o}); };
  const foot=(burnt=0)=>{ const o={k:.6,cols:burnt?C.soot(C.BETON):C.BETON.map(q=>C.K(q,.92))}; W.forEach(([f,a,b,c],i)=>C.wall(f,a,b,0,c,'conc',{...o,h:c,holes:i===4?[[6.0,8.2,.05,1]]:i===3?[[WX0,WX1,0,1]]:[]})); };
  const floor=mt=>{ block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,mt); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.5,mt); };
  const deck=(cols=C.JERP,burnt=0)=>{ const L=[]; block(X1,PX-.04,PZ0+.04,PZ1-.04,0,FL-.13,burnt?m.dark:m.slab); const o={k:.6,h:FL-.14,cols:burnt?C.soot(C.BETON):C.BETON}; C.wall(face('x',PX-.1),PZ0,PZ1,0,FL-.13,'conc',o); C.wall(face('z',PZ1-.1),X1,PX,0,FL-.13,'conc',o); C.wall(flip(face('z',PZ0+.1)),X1,PX,0,FL-.13,'conc',o); C.paving(L,{x0:X1,x1:PX+.08,z0:PZ0-.06,z1:PZ1+.06},FL-.13,FL,{t:1.1,cols}); mesh(L); H.stairs(face('x',PX+.08),DOOR-1.1,DOOR+1.1,0,3,FL/3,.4,cols[0]); };
  const pipes=(list=POSTS,q=C.WHT,h=PY)=>{ const L=[]; list.forEach(z=>L.push([bg([PX-.3,FL-.1,z],[PX-.3,h+.04,z],.09,.09,8),shade(q,.05)],[at(cy(.17,.17,.1,8),PX-.3,FL+.04,z),shade(q,.05)])); mesh(L); };
  const canopy=(cols=C.WHITEB)=>{ const L=[]; for(let z=PZ0-.2;z<PZ1+.1;z+=1.36) for(let i=0;i<2;i++) bb(L,X1+i*1.24,X1+i*1.24+1.22,PY,PY+.26,z+.01,z+1.35,shade(pick(cols),.07)); bb(L,PX+.3,PX+.5,PY-.06,PY+.36,PZ0-.25,PZ1+.25,shade(LAWN,.05)); [PZ0-.25,PZ1+.05].forEach(z=>bb(L,X1,PX+.4,PY-.06,PY+.36,z,z+.2,shade(LAWN,.05))); mesh(L); const B=[]; for(let z=PZ0-.15;z<PZ1;z+=.95) bb(B,PX+.5,PX+.58,PY+.02,PY+.28,z+.05,z+.9,[1,1,1]); mesh(B.map(e=>e[0]),m.team); };
  const chim=(y0,y1,o={})=>C.chimney(CH[0],CH[1],y0,y1,{w:1.7,d:.95,cols:SAND,...o});
  const dfront=(c,wall=1)=>{ const f=face('x',CX),h=C.holes([[c,CY]],...DW); H.bx(.6,CX-.02,5.9,CT+.1,c-CW+.02,c+CW-.02,m.black); const go=(g,a,b,o={})=>wall?C.wall(g,a,b,5.85,CT+.05,SAND,{len:1.1,h:.8,...o}):C.wall(g,a,b,5.85,CT+.05,GB,{len:.8,h:.42,d1:.05,gap:.05,...o}); go(f,c-CW,c+CW,{holes:h}); go(face('z',c+CW),1.2,CX); go(flip(face('z',c-CW)),1.2,CX); const L=[]; bb(L,X1,CX+.18,5.68,5.88,c-CW-.12,c+CW+.12,C.WHT); mesh(L); };
  // wind wheel, its head and the small tail; at any place, so the wrecks can use it
  const wheelL=(x,y,z,flat=0,cols=[C.WHT,C.STEELB[1]])=>{ const W=[],p=(r,a)=>flat?[x+Math.sin(a)*r,y,z+Math.cos(a)*r]:[x,y+Math.cos(a)*r,z+Math.sin(a)*r]; for(let k=0;k<18;k++){ const a=k/18*PI*2; W.push([at(flat?GEO(.3,.06,1.05):GEO(.06,1.05,.3),...p(.88,a),flat?0:a,flat?a:0,0),cols[k%2]]); } for(const r of [.4,1.38]) for(let k=0;k<18;k++) W.push([bg(p(r,k/18*PI*2),p(r,(k+1)/18*PI*2),.035,.035,4),[150,156,158]]); return W; };
  const head=()=>{ const [x,z]=WP,G=[],q=C.STEELB[3]; [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].forEach(([i,j])=>G.push([bg([x+i,TT+.2,z+j],[x+i*.25,HY-.1,z+j*.25],.06,.05,5),q])); G.push([at(GEO(.62,.5,.4),x+.1,HY,z),C.STEELB[0]],[bg([x+.3,HY,z],[x+.95,HY,z],.1,.1,8),[70,74,78]],[bg([x-.2,HY,z],[x-1.6,HY+.1,z],.05,.05,5),q]); bb(G,x-2.3,x-1.4,HY-.4,HY+.55,z-.04,z+.04,C.WHT); mesh(G); const V=[],f=face('z',z+.04); f.bb(V,x-2.27,x-1.43,HY-.02,HY+.18,0,.05,[1,1,1]); add(H.merge(V.map(e=>e[0])),m.team); };
  const tower=(part='done')=>C.watertower(WP[0],WP[1],TT,{r:TKR,th:TKH,n:4,part,cols:part==='broken'?C.BETON:C.WHITEB});
  return {F,W,sand,win,grey,foot,floor,deck,pipes,canopy,chim,dfront,wheelL,head,tower}; };

registerBuilding({ id:'il-home-farmhouse', name:'Kibbutz House', role:'Sand-coloured house with green trim, a porch and a water tower with wind wheel · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the wind wheel turns slowly; 18 blades in two alternating colours, so two blade pitches loop seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },

build(H){
  const {m,face,block,bb,mesh,shade,at,cy,PI,bush}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], Q=[], LT=[255,222,150];
  block(X0+.1,X1-.02,Z0+.1,Z1-.1,0,E+.2,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE+.1,m.black); T.foot(); for(let i=0;i<7;i++){ T.sand(i); T.win(i); } [F.x,F.b].forEach(f=>C.stringcourse(f,Z0,Z1,5.35,{h:.2,d:.22,q:C.WHT})); C.stringcourse(F.n,X0,X1,5.35,{h:.2,d:.22,q:C.WHT}); C.stringcourse(F.z,X0,X1,5.35,{h:.2,d:.22,q:C.WHT});
  // ---------- low tile roof, two gabled windows, chimney ----------
  C.seamroof(RF.main); [F.n,F.z].forEach(f=>C.windows(f,[[XC,E+1.2]],1.1,1.1,{style:'plain',k:.8,shut:LAWN,nx:2,ny:1})); T.chim(E+1,CH[2]); CG.forEach(c=>{ T.dfront(c); C.seamroof(RF.dor(c)); C.windows(face('x',CX),[[c,CY]],...DW,{style:'plain',k:.9,shut:LAWN,nx:2,ny:2,warm:.35}); });
  // ---------- wing: tiled, green double door, two water heaters on the sunny slope ----------
  C.seamroof(RF.wing); { const sl=WR/(3+.45),x=.35; C.solar(x,8.1,WE+(WX1+.45-x-.95)*sl+.18,{n:2,ax:'z',k:1.05,step:2.1}); } C.doors(F.wx,7.1,1.9,3.0,{y0:.12,q:LAWN,fr:C.WHT}); C.brow(F.wx,5.9,8.3,3.45,{d:.9,h:.18}); bb(L,WX1,WX1+1.0,0,.14,5.9,8.3,C.BETON[1]); C.windows(F.wz,[[WC,WE+1.05]],.9,.9,{style:'plain',k:.7,nx:2,ny:1,roll:0});
  // ---------- porch: slim pipes, thin concrete roof with a green edge ----------
  T.deck(); T.pipes(); T.canopy(); C.doors(F.x,DOOR,1.35,2.6,{y0:FL,q:LAWN,fr:C.WHT}); [-1.05,1.05].forEach(e=>F.x.bb(Q,DOOR+e-.12,DOOR+e+.12,FL+1.95,FL+2.35,.16,.4,LT)); POSTS.slice(0,-1).forEach((a,i)=>{ if(i===2) return; C.railing(face('x',PX-.3),a+.1,POSTS[i+1]-.1,FL,{h:.85,q:C.WHT}); }); C.railing(face('z',PZ1-.25),X1+.1,PX-.35,FL,{h:.85,q:C.WHT});
  // ---------- kibbutz water tower with the wind wheel ----------
  T.tower(); T.head(); { const x=WP[0]+1.0,z=WP[1],g=H.group(x,HY,z); g.name='wheel'; const M=H.merge(T.wheelL(x,HY,z)); M.translate(-x,-HY,-z); H.add(M,m.any,0,0,0,g); } L.push([at(cy(.18,.18,.24,10),WP[0]+1.02,HY,WP[1],0,0,PI/2),[60,62,64]]);
  // clipped hedge along the wing
  { const G=[]; for(let z=9.2;z<11.1;z+=.36) bush(G,WX1+.55,0,z,.5,.55,.3,4); for(let x=WX0+.3;x<WX1;x+=.4) bush(G,x,0,WZ1+.32,.3,.5,.2,3); mesh(G,m.leaf); }
  C.downpipe(F.x,[Z1-.4],PY+.5,E-.4,{r:.08,d:.3,q:LAWN}); mesh(L); mesh(Q,m.sign);
},

// 1: concrete foot and slabs, first grey blocks, tower base with its starter bars, blocks and tiles on site
build1(H){
  const {m,bb,at,cy,mesh,shade,pick,siteboard,add}=H, C=IL(H), T=tools(H,C), L=[], [x,z]=WP;
  T.foot(); T.floor(m.slab); C.paving(L,{x0:X0+.1,x1:X1-.1,z0:Z0+.1,z1:Z1},FL-.12,FL+.02,{cols:C.BETON}); C.paving(L,{x0:WX0+.1,x1:WX1-.1,z0:Z1,z1:WZ1-.1},.46,.6,{cols:C.BETON}); T.grey(1,2.5,{mt:m.slab}); T.grey(2,2.5,{mt:m.slab}); T.grey(0,1.65,{mt:m.slab}); T.grey(5,1.45,{mt:m.slab});
  add(cy(1.77,1.84,.4,8),m.slab,x,.2,z); for(let i=0;i<4;i++){ const a=(i+.5)/4*2*Math.PI,X=x+Math.cos(a)*1.55,Z=z+Math.sin(a)*1.55; bb(L,X-.26,X+.26,.3,1.6,Z-.26,Z+.26,shade(C.BETON[0],.1)); [-1,1].forEach(e=>bb(L,X+e*.14-.03,X+e*.14+.03,1.5,2.5,Z-.03,Z+.03,C.REBAR)); }
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) if(k<3||i<3) bb(L,5.0+j*.95,5.9+j*.95,k*.42,k*.42+.38,-1.6+i*1.0,-.65+i*1.0,shade(C.K(pick(C.BLOCK),1.5),.1)); for(let k=0;k<4;k++) for(let i=0;i<9;i++) bb(L,5.4+(k%2)*.1,6.1+(k%2)*.1,k*.4,k*.4+.36,7+i*.14,7.1+i*.14,shade(pick(TL),.2)); for(let k=0;k<2;k++) for(let i=0;i<7;i++) bb(L,-2+i*.2,-1.92+i*.2,FL+.02+k*.14,FL+.12+k*.14,-6,0,shade(C.REBAR,.3));
  mesh(L); siteboard(7.6,4.4,0);
},

// 2: blocks up to the ring beam, bare rafters over house and wing, frames of the two gabled windows, porch pipes, the tower with half its tank
build2(H){
  const {m,face,bb,mesh,shade,pick,siteboard,scaffold}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], W=()=>shade(pick(C.WOOD),.22), cn=()=>shade(pick(C.BETON),.1);
  T.foot(); T.floor(m.slab); [0,1,2,3].forEach(i=>T.grey(i,5.2)); [4,5,6].forEach(i=>T.grey(i,3.9)); [[X0,X1,Z0,Z0+.36],[X0,X1,Z1-.36,Z1],[X0,X0+.36,Z0,Z1],[X1-.36,X1,Z0,Z1]].forEach(([a,b,c,d])=>{ bb(L,a-.03,b+.03,5.2,5.6,c-.03,d+.03,cn()); bb(L,a,b,E-.35,E,c,d,cn()); }); for(const x of [X0+.18,XC,X1-.18]) for(const z of [Z0+.18,-3.4,.8,Z1-.18]) if(x!==XC||z<Z0+1||z>Z1-1) bb(L,x-.18,x+.18,5.6,E-.3,z-.18,z+.18,cn()); [[WX0,WX1,WZ1-.3,WZ1],[WX1-.3,WX1,Z1,WZ1],[WX0,WX0+.3,Z1,WZ1]].forEach(([a,b,c,d])=>bb(L,a,b,3.9,4.2,c,d,cn())); for(const x of [WX0+.15,WC,WX1-.15]) bb(L,x-.13,x+.13,4.2,WE,WZ1-.28,WZ1-.02,W());
  C.wall(F.x,-2.8,Z1,FL,3.6,SAND,{len:1.3,h:.9,holes:T.W[0][5]}); C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.wing,step:1.1}); CG.forEach(c=>{ [c-CW+.12,c+CW-.12].forEach(z=>{ bb(L,CX-.26,CX,5.4,CT,z-.12,z+.12,W()); bb(L,1.2,CX,CT-.22,CT,z-.1,z+.1,W()); bb(L,X1-.3,CX,5.3,5.6,z-.12,z+.12,W()); }); C.roofframe({...RF.dor(c),step:.8}); }); T.chim(.4,11.8,{burnt:2,cols:C.BLOCK});
  T.deck(C.BETON); T.pipes(POSTS,[176,182,186]); for(const x of [X1+.1,PX-.3]) bb(L,x-.08,x+.08,PY-.02,PY+.18,PZ0,PZ1,W()); for(let z=PZ0+.2;z<PZ1;z+=1) bb(L,X1,PX+.2,PY+.18,PY+.28,z-.4,z+.45,shade(C.WOOD[1],.2)); T.tower('frame'); mesh(L); scaffold(F.wx,Z1+.7,WZ1,3.4,.35); siteboard(7.6,4.6,0);
},

// 3: rendered in front, blocks still bare on the wing, half the tiles on, porch slab cast, tower done but without its wheel
build3(H){
  const {m,face,block,mesh,siteboard,scaffold}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T;
  T.foot(); block(X0+.1,X1-.02,Z0+.1,Z1-.1,0,E,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.black); [0,1,2,3].forEach(i=>T.sand(i)); [4,5,6].forEach(i=>T.grey(i,WE)); [F.n,F.z].forEach(f=>{ C.wall(f,X0,X1,E,E+RI,SAND,{len:.8,h:.6,top:x=>E+RI*(1-Math.abs(x-XC)/(4.5+OV))-.35}); }); C.wall(F.wz,WX0,WX1,WE,WE+WR,C.BLOCK.map(q=>C.K(q,1.5)),{len:.6,h:.4,d1:.05,top:x=>WE+WR*(1-Math.abs(x-WC)/3.45)-.3}); C.windows(F.x,W[0][6].slice(0,2),WW,WH,{style:'plain',k:.9,shut:LAWN,nx:2,ny:2,warm:.05});
  C.roofframe({...RF.main,step:1.2,part:.5}); CG.forEach((c,i)=>{ T.dfront(c,!i); C.roofframe({...RF.dor(c),step:.8,part:i?0:.99}); }); C.roofframe({...RF.wing,step:1.1,part:.45}); T.chim(E-.5,CH[2]-.8); T.deck(); T.pipes(); { const L=[]; for(let z=PZ0-.2;z<PZ1+.1;z+=1.36) for(let i=0;i<2;i++) H.bb(L,X1+i*1.24,X1+i*1.24+1.22,PY,PY+.26,z+.01,z+1.35,H.shade(C.BETON[1],.1)); mesh(L); } T.tower(); scaffold(F.wx,Z1+.7,WZ1,WE-.6,.35); siteboard(7.6,4.6,0);
},

// burnt out: sooty sand render flaked to the blocks, the low roof down to its rafters, one gabled window standing, the tank fallen on the porch
destroyed1(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,PI}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[], o={kind:'sand',rough:.9,keep:.78}, HEAP={cols:[...C.soot(C.SAND),...C.soot(TL),[60,48,40]]};
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.4); T.foot(1); T.floor(m.dark); const hf=[s=>s<-3?7.6+s*.08:5.6+Math.sin(s*1.2)*1.0,s=>6.6+Math.cos(s*.7)*1.0,s=>9-Math.abs(s+.5)*.5,s=>8-Math.abs(s+.5)*.6,s=>4.0+Math.sin(s*1.4)*.6,s=>5-Math.abs(s-WC)*.5,s=>3.8]; W.forEach(([f,a,b,c,,h],i)=>C.brokenwall(f,a,b,hf[i],{...o,y0:c,holes:h.filter(q=>q[2]<4&&q[1]-q[0]<5)}));
  { const S=[],q=()=>shade([166,158,144],.2),fr=(f,s,y,w=WW,h=WH)=>{ [-1,1].forEach(e=>f.bb(S,s+e*(w/2+.06)-.08,s+e*(w/2+.06)+.08,y-h/2,y+h/2,0,.26,q())); f.bb(S,s-w/2-.2,s+w/2+.2,y+h/2,y+h/2+.16,0,.3,q()); f.bb(S,s-w/2-.24,s+w/2+.24,y-h/2-.16,y-h/2,0,.36,q()); }; [-6.3,-3.9,3.6].forEach(z=>fr(F.x,z,Y1)); [-3,.2].forEach(x=>fr(F.wz,x,2.75,WW,1.7)); mesh(S); C.shutters(F.x,[[-6.3,Y1]],WW,WH,[70,98,56],{t:.18}); C.shutters(F.wz,[[.2,2.75]],WW,1.7,[70,98,56],{t:.18}); }
  { const c=CG[0],f=face('x',CX); C.brokenwall(f,c-CW,c+CW,s=>CT+.8-Math.abs(s-c+.3)*.8,{...o,y0:5.9,holes:[[c-DW[0]/2,c+DW[0]/2,6.5,9]]}); bb(L,X1-.2,CX+.1,5.7,6.0,c-CW,c+CW,[150,142,128]); }
  C.brokenroof({...RF.main,y:E-1.1,keep:.48,drop:6}); C.brokenroof({...RF.wing,y:WE-1.0,keep:.45,drop:3.4}); C.solar(-.2,8.4,WE-.3,{n:2,k:1.05,burnt:1}); T.chim(.4,CH[2],{burnt:1}); T.deck([[124,116,98],[112,104,88]],1); T.pipes([POSTS[0],POSTS[1],POSTS[5]],[150,146,138]); T.pipes([POSTS[4]],[150,146,138],2.6);
  for(let z=PZ0-.2;z<-4.6;z+=1.36) for(let i=0;i<2;i++) bb(L,X1+i*1.24,X1+i*1.24+1.22,PY,PY+.26,z+.01,z+1.35,shade(pick(C.soot(C.WHITEB)),.15)); for(let i=0;i<3;i++) L.push([at(GEO(2.5,.24,1.3),5.0,2.2-i*.2,1.6+i*1.38,0,0,.62+i*.05),shade(pick(C.soot(C.WHITEB)),.15)]);
  // the tower: legs snapped, the tank on its side across the porch, the wheel in the grass
  T.tower('broken'); { const B=[],n=14,SW=C.soot(C.WHITEB),cx=7.5,cz=-2.0; for(let i=0;i<n;i++) for(let j=0;j<3;j++){ if((i*5+j*3)%9===0) continue; const g=GEO(2*TKR*Math.tan(PI/n)-.03,.94,.24); g.translate(0,0,TKR); g.rotateY(i/n*2*PI); g.translate(0,(j-1)*.97,0); g.rotateX(PI/2-.22); g.rotateY(.35); g.translate(cx,1.9,cz); B.push([g,shade(pick(SW),.16)]); } mesh(B); H.add(H.cy(TKR-.14,TKR-.14,2.6,14).rotateX(PI/2-.22).rotateY(.35),m.dark,cx,1.9,cz); mesh(T.wheelL(8.0,.4,3.1,1,[[172,166,152],[96,108,112]])); L.push([at(H.cy(.2,.2,.8,8),8.0,.4,3.1),[70,72,74]]); }
  { const B=[]; for(let s=WX0+.4;s<WX0+2.8;s+=.95) F.wz.bb(B,s+.05,s+.9,3.86,4.12,.2,.34,[255,255,255]); mesh(B,m.team); F.wz.bb(L,WX0+.3,WX0+3.2,3.8,4.18,-.1,.21,[60,54,48]); }
  mesh(L); C.tilefall(X1+.3,PX+1,0,4.6,30,'tile',.9); rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,3.0,150,{ember:.09,...HEAP}); rubble(WX0+.5,WX1-.5,Z1,WZ1-.5,2.4,80,{ember:.07,...HEAP});
},

// low heap of sand render, blocks and salmon tiles, the chimney stump, stub legs of the tower and its wheel in the grass
destroyed2(H){
  const {m,bg,mesh,shade,pick,rubble,scorch,at,cy,R,J}=H, C=IL(H), T=tools(H,C), {F,W}=T, L=[], HEAP={cols:[...C.soot(C.SAND),...C.SAND.map(q=>C.K(q,.85)),...TL.map(q=>C.K(q,.8)),[60,48,40]]};
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.4); T.foot(1); T.floor(m.dark); C.paving(L,{x0:X0+.3,x1:X1-.3,z0:Z0+.3,z1:Z1},FL-.12,FL,{t:1.3,cols:C.soot(C.BETON),v:.3}); T.deck([[118,110,94],[106,98,84]],1); [s=>s<-3?1.9:0,s=>2+Math.sin(s)*.5,s=>2.6-Math.abs(s)*.15,null,null,s=>1.7,s=>1.5].forEach((f,i)=>f&&C.brokenwall(W[i][0],W[i][1],W[i][2],f,{kind:'sand',y0:.6,rough:.6})); T.chim(0,3.8,{burnt:2});
  for(let i=0;i<14;i++){ const x=-3+R()*5.4,z=-6.4+R()*16,a=R()*3.14,l=1.2+R()*1.2,y=1.0+R()*1.2; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.0),z+Math.sin(a)*l],.12,.12,5),shade(pick(CHAR),.25)]); }
  { const [x,z]=WP,q=C.soot(C.BETON); H.add(cy(1.77,1.84,.4,8),m.dark,x,.2,z); for(let i=0;i<4;i++){ const a=(i+.5)/4*2*Math.PI,X=x+Math.cos(a)*1.5,Z=z+Math.sin(a)*1.5; L.push([bg([X,.2,Z],[X-Math.cos(a)*.1,1.2+(i*5%3)*.6,Z],.27,.25,4),shade(pick(q),.15)]); } mesh(T.wheelL(8.0,.3,3.1,1,[[172,166,152],[96,108,112]])); L.push([at(cy(.2,.2,.6,8),8.0,.3,3.1),[70,72,74]]); }
  mesh(L); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,3.0,300,HEAP); rubble(WX0+.2,WX1-.2,Z1-1,WZ1-.2,2.4,170,HEAP); C.tilefall(X0+.5,X1+1,Z0+.5,WZ1-.5,130,'tile',2);
}});
}
