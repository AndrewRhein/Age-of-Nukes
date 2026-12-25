// Stone and glass villa (il-home-modern), 2 × 2 tiles: the Israeli counterpart of the Modern House on the same plan.
// Kept: two stacked boxes turned across each other, the upper one reaching far out toward the sun over the terrace and the pool, the roof
// terrace on the lower box, the slim stair tower as the tallest part.
// Israeli: lower box, tower and a blade wall in rough golden stone, the upper box a smooth white frame round very large dark glass, cedar
// louvres sliding in front of it and in the tower, a cedar pergola on the terrace, two rows of solar water heaters.
{
// ---------- shared by every state (metres) ----------
const GX0=-7.4, GX1=3, GZ0=-6, GZ1=6, GE=5.2;                              // lower box
const UX0=-4.5, UX1=9.05, UZ0=-8.0, UZ1=.5, UE=10.3, FD=.75;             // upper box and the depth of its white frame
const TX=[-7.6,-4.0], TZ=[2.5,6.15], TE=14.0;                            // stair tower
const DX1=10.0, DZ1=6.0, PZ0=1.7, PZ1=5.2, PX0=4.3, PX1=9.5;              // stone terrace, pool
const BL=[8.7,9.3,-7.7,-3.4];                                            // blade wall under the outer end
const GF=[-5.4,2.9,.35,4.5], GD=[3.45,4.85,.2,3.5], GG=[-3.2,2.3,.35,4.5], UW=[-3.3,.3,GE+.15,GE+3.4], UL=[2.4,8.2,GE+.85,GE+4.2];   // openings
const CED=[[184,116,64],[168,102,54],[198,130,76],[176,108,60]], DG=[[30,44,50],[40,56,62],[24,35,41],[54,72,78]], ALU=[196,202,204], DK=[44,50,52], CHAR=[[52,44,38],[64,52,42],[40,35,32]];
const low={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, up={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1}, tow={x0:TX[0],x1:TX[1],z0:TZ[0],z1:TZ[1]};
const roofs=C=>({ up:{kind:'flat',...up,x1:UX1+FD-.05,y:UE,over:.1,p:.55,bh:.26,t:1.5}, low:{kind:'flat',...low,y:GE,over:.1,p:.3,bh:.2,t:1.25,cols:C.JERP,deck:C.JERP,band:0}, tow:{kind:'flat',...tow,y:TE,over:.12,p:.4,bh:.24,t:1.2,cols:C.JERP} });

const tools=(H,C)=>{ const {face,bb,bx,bg,mesh,shade,pick,m,R}=H,{flip}=C, GB=C.BLOCK.map(q=>C.K(q,1.5)), STN={k:.62,rough:.1};
  const F={g:face('x',GX1),gz:face('z',GZ1),gb:flip(face('x',GX0)),gn:flip(face('z',GZ0)),u:face('x',UX1),uz:face('z',UZ1),ub:flip(face('x',UX0)),un:flip(face('z',UZ0)),tx:face('x',TX[1]),tz:face('z',TZ[1]),tb:flip(face('x',TX[0])),tn:flip(face('z',TZ[0])),b:face('x',BL[1]),bz:face('z',BL[3]),bb:flip(face('x',BL[0])),bn:flip(face('z',BL[2]))};
  const tc=(TZ[0]+TZ[1])/2, tq=(TX[0]+TX[1])/2, TS=[tc-.6,tc+.6,GE+1.2,TE-1.1], TL=[tq-.75,tq+.75,1.2,TE-1.1];
  // walls: face, ends, foot, top, holes, kind (0 stone, 1 white)
  const W=[[F.g,GZ0,GZ1,0,GE,[GF,GD],0],[F.gz,TX[1],GX1,0,GE,[GG],0],[F.gb,GZ0,TZ[0],0,GE,[[-4,0,1.8,3.8]],0],[F.gn,GX0,GX1,0,GE,[[-5.6,-1.6,1.8,3.8]],0],
    [F.uz,UX0,UX1,GE,UE,[UW,UL],1],[F.ub,UZ0,UZ1,GE,UE,[[-6.5,-2,GE+1.4,GE+3.6]],1],[F.un,UX0,UX1,GE,UE,[[-3,2,GE+1.4,GE+3.6]],1],
    [F.tx,TZ[0],TZ[1],GE,TE,[TS],0],[F.tz,TX[0],TX[1],0,TE,[TL],0],[F.tb,TZ[0],TZ[1],0,TE,[],0],[F.tn,TX[0],TX[1],GE,TE,[],0]];
  const skin=(i,o={})=>{ const [f,a,b,c,d,h,k]=W[i]; k?C.wall(f,a,b,c,d,'white',{k:.75,holes:h,...o}):C.wall(f,a,b,c,d,'stone',{...STN,holes:h,...o}); };
  const grey=(i,h,{mt=m.black,...o}={})=>{ const [f,a,b,c,,hs]=W[i]; f.bx(a+.05,b-.05,c,h-.04,-.34,-.01,mt); C.wall(f,a,b,c,h,GB,{len:.85,h:.42,d1:.05,gap:.05,holes:hs,...o}); };
  // very large dark panes in slim frames
  const glass=(f,a,b,y0,y1,nx,ny,{warm=.08,d=.04}={})=>{ const G=[],L=[],w=(b-a)/nx,h=(y1-y0)/ny; f.bx(a,b,y0,y1,0,d,m.black); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) f.bb(G,a+i*w+.05,a+(i+1)*w-.05,y0+j*h+.05,y0+(j+1)*h-.05,d,d+.07,shade(R()<warm?H.WARM[1]:pick(DG),.3)); mesh(G,m.pane); for(let i=0;i<=nx;i++) f.bb(L,a+i*w-.045,a+i*w+.045,y0,y1,0,d+.13,DK); for(let j=0;j<=ny;j++) f.bb(L,a,b,y0+j*h-.045,y0+j*h+.045,0,d+.11,DK); mesh(L); };
  const louvre=(f,a,b,y0,y1,{d=.3,step=.3,cols=CED,back=1}={})=>{ if(back) f.bx(a,b,y0,y1,0,.05,m.black); C.fins(f,a+.06,b-.06,y0,y1,{step,d,w:.15,q:cols,cut:3.4}); const L=[]; [y0-.06,y1-.06].forEach(y=>f.bb(L,a-.04,b+.04,y,y+.12,.04,d+.05,shade(cols[1],.06))); mesh(L); };
  // white frame that stands out round the big window at the end of the upper box
  const frame=(cols=C.WHITEB,o={})=>{ const L=[],n=6,q=()=>shade(pick(cols),.06),t=.42; for(let i=0;i<n;i++){ const s=UZ0-.1+(UZ1-UZ0+.2)*i/n,e=UZ0-.1+(UZ1-UZ0+.2)*(i+.985)/n; F.u.bb(L,s,e,GE-.05,GE+t,0,FD,q()); if(!o.open) F.u.bb(L,s,e,UE-t,UE,0,FD,q()); } for(let j=0;j<3;j++){ const y=GE+t+(UE-GE-2*t)*j/3,e=y+(UE-GE-2*t)/3-.02; [[UZ0-.1,UZ0+t],[UZ1-t,UZ1+.1]].forEach(([a,b],k)=>{ if(!(o.open&&k&&j)) F.u.bb(L,a,b,y,e,0,FD,q()); }); } mesh(L,m.any); };
  const blade=(h=GE,o={})=>{ bx(BL[0]+.02,BL[1]-.02,0,h,BL[2]+.02,BL[3]-.02,m.slab); [[F.b,BL[2],BL[3]],[F.bb,BL[2],BL[3]],[F.bz,BL[0],BL[1]],[F.bn,BL[0],BL[1]]].forEach(([f,a,b])=>C.wall(f,a,b,0,h,'stone',{...STN,...o})); };
  const pave=(cols=C.JERP)=>{ const L=[]; bx(GX1,DX1-.05,0,.12,UZ0+.15,DZ1-.05,m.slab); C.paving(L,{x0:GX1,x1:DX1,z0:UZ0+.1,z1:DZ1},.1,.2,{t:1.15,cols}); mesh(L); };
  const pool=(full=1,cols=C.WHITEB)=>{ const E=[]; bx(PX0,PX1,0,.24,PZ0,PZ1,m.dark); if(full) H.add(H.GEO(PX1-PX0-.3,.06,PZ1-PZ0-.3).translate((PX0+PX1)/2,.27,(PZ0+PZ1)/2),m.signG); for(let i=0;i<5;i++){ const w=(PX1-PX0+.6)/5,x=PX0-.3+i*w; [[PZ0-.3,PZ0+.05],[PZ1-.05,PZ1+.3]].forEach(([a,b])=>bb(E,x+.01,x+w-.01,.18,.36,a,b,shade(pick(cols),.05))); } for(let i=0;i<4;i++){ const w=(PZ1-PZ0)/4,z=PZ0+i*w; [[PX0-.3,PX0+.05],[PX1-.05,PX1+.3]].forEach(([a,b])=>bb(E,a,b,.18,.36,z+.01,z+w-.01,shade(pick(cols),.05))); } mesh(E); };
  const core=()=>{ bx(GX0+.03,GX1-.03,0,GE,GZ0+.03,GZ1-.03,m.black); bx(UX0+.03,UX1-.02,GE-.02,UE,UZ0+.03,UZ1-.03,m.black); bx(TX[0]+.03,TX[1]-.03,0,TE,TZ[0]+.03,TZ[1]-.03,m.black); };
  const under=(cols=C.WHITEB)=>{ const S=[]; C.paving(S,{x0:GX1+.1,x1:UX1+FD,z0:UZ0,z1:UZ1},GE-.16,GE-.02,{t:1.4,cols}); C.paving(S,{x0:UX0,x1:GX1+.1,z0:UZ0,z1:GZ0},GE-.16,GE-.02,{t:1.4,cols}); mesh(S); };
  return {F,W,GB,STN,TS,TL,skin,grey,glass,louvre,frame,blade,pave,pool,core,under}; };

registerBuilding({ id:'il-home-modern', name:'Stone and Glass Villa', role:'Villa of golden stone and white frames with dark glass, cedar louvres and a pool · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const {m,bb,bg,shade,pick,mesh,bush}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], Q=[], LT=[255,226,170];
  // ---------- golden stone below, white frame above ----------
  T.core(); T.pave(); for(let i=0;i<T.W.length;i++) T.skin(i); T.under(); T.blade(GE-.16);
  T.glass(F.g,...GF,6,2,{warm:.16}); T.glass(F.gz,...GG,4,2,{warm:.2}); T.glass(F.gb,-4,0,1.8,3.8,3,1); T.glass(F.gn,-5.6,-1.6,1.8,3.8,3,1); T.glass(F.ub,-6.5,-2,GE+1.4,GE+3.6,3,1); T.glass(F.un,-3,2,GE+1.4,GE+3.6,4,1);
  { const [a,b,,h]=GD; F.g.bx(a,b,.1,h,0,.05,m.black); for(let i=0;i<5;i++) F.g.bb(L,a+(b-a)*i/5+.02,a+(b-a)*(i+1)/5-.02,.2,h,.03,.16,shade(pick(CED),.1)); F.g.bb(L,b-.28,b-.18,1.2,2.4,.16,.28,ALU); C.brow(F.g,a-.4,b+.4,h+.12,{d:1.3,h:.2}); bb(Q,GX1+.4,GX1+1.0,h+.06,h+.12,a+.2,b-.2,LT); }
  // upper box: the big window in its frame, glass doors to the terrace, a wide window half behind cedar louvres
  T.frame(); T.glass(F.u,UZ0+.4,UZ1-.4,GE+.42,UE-.42,5,2,{warm:0}); T.glass(F.uz,...UW,3,1); T.glass(F.uz,...UL,4,1,{warm:.2}); T.louvre(F.uz,UL[0]-.15,(UL[0]+UL[1])/2+.2,UL[2]-.2,UL[3]+.2,{d:.42,back:0}); { const f=F.uz; f.bb(L,UL[0]-.3,UL[1]+.3,UL[3]+.22,UL[3]+.36,0,.5,C.WHT); f.bb(L,UL[0]-.3,UL[1]+.3,UL[2]-.36,UL[2]-.22,0,.5,C.WHT); }
  { const y=C.seamroof(RF.up).top; C.solar(6.8,-3.75,y,{n:3,k:1.12}); C.solar(2.9,-3.75,y,{n:3,k:1.12}); C.coolers(-1.6,-5.8,y,{n:2,k:.9}); bb(L,-2.5,-.4,y,y+.35,-2.8,-.8,C.WHT); const S=[]; for(let i=0;i<2;i++) for(let j=0;j<2;j++) bb(S,-2.4+i*.98,-1.5+i*.98,y+.33,y+.42,-2.7+j*.92,-1.85+j*.92,shade(DG[3],.2)); mesh(S,m.pane); }
  // ---------- stair tower: golden stone, a tall slot of cedar louvres and one of glass ----------
  T.glass(F.tx,...T.TS,1,5,{warm:.2}); T.louvre(F.tz,...T.TL,{d:.3}); { const y=C.seamroof(RF.tow).top; C.solar(-5.8,(TZ[0]+TZ[1])/2,y,{n:1,k:1.0}); C.aerials(-7.0,TZ[0]+.7,y,{n:1,h:1.6}); }
  // ---------- roof terrace: pale stone, glass rail, cedar pergola, olive tubs ----------
  { const y=C.seamroof(RF.low).top,G=[],q=[158,196,196],rail=(f,a,b)=>{ const n=Math.max(1,Math.round((b-a)/1.2)); for(let i=0;i<n;i++) f.bb(G,a+(b-a)*i/n+.05,a+(b-a)*(i+1)/n-.05,y+.1,y+1.0,-.16,-.1,shade(q,.12)); f.bb(L,a,b,y+1.0,y+1.07,-.18,-.08,ALU); for(let i=0;i<=n;i++) f.bb(L,a+(b-a)*i/n-.03,a+(b-a)*i/n+.03,y,y+1.0,-.17,-.09,ALU); }; rail(F.gz,TX[1]+.15,GX1); rail(F.g,UZ1+.15,GZ1-.1); rail(C.flip(H.face('z',GZ0)),GX0+.1,UX0-.1); mesh(G,m.pane); C.pergola(-3.1,1.7,1.35,5.1,y,2.55,{ax:'x',q:CED[0],step:.5}); [[2.4,1.3],[2.4,5.2]].forEach(([x,z])=>C.planter(x,z,{kind:'box',y,w:.8,h:.55,cols:C.WHITEB})); }
  // ---------- stone terrace and pool under the box ----------
  T.pool(); [2.3,2.9].forEach(z=>L.push([bg([PX1-.1,.3,z],[PX1-.1,1.0,z],.04,.04,5),ALU],[bg([PX1-.1,1.0,z],[PX1-.5,.85,z],.04,.04,5),ALU])); [[DX1-.3,UZ0+.4],[DX1-.3,DZ1-.3]].forEach(([x,z])=>{ bb(L,x-.09,x+.09,.1,.85,z-.09,z+.09,DK); bb(Q,x-.13,x+.13,.85,1.05,z-.13,z+.13,LT); });
  { const S=[]; for(let x=-2.4;x<2.4;x+=.42) bush(S,x,0,GZ1+.4,.36,.5,.3,3); mesh(S,m.leaf); } mesh(L); mesh(Q,m.sign);
},

// 1: slabs, first blocks, the foot of the stone tower and the blade wall, the pool dug and lined, stone on pallets
build1(H){
  const {m,bb,bx,shade,pick,mesh,siteboard}=H, C=IL(H), T=tools(H,C), L=[], o={mt:m.slab};
  bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); C.paving(L,{...low,x0:GX0+.1,z0:GZ0+.1,z1:GZ1-.1},.3,.42,{t:1.7,cols:C.BETON}); T.grey(2,2.1,o); T.grey(3,2.1,o); T.grey(0,1.25,o); T.grey(1,1.25,o); T.pave(C.BETON); T.pool(0,C.BETON); C.box(tow,0,2.8,'conc',{k:.7,core:m.slab}); C.wall(T.F.tz,TX[0],TX[1],0,1.7,'stone',{...T.STN,d1:.24}); for(let i=0;i<4;i++) [TZ[0]+.3,TZ[1]-.3].forEach(z=>bb(L,TX[0]+.4+i*.9,TX[0]+.47+i*.9,2.6,3.6,z-.03,z+.03,C.REBAR)); T.blade(1.3);
  [[4.6,-6.4,T.GB],[6.0,-1.6,C.JER]].forEach(([x,z,c])=>{ bb(L,x-.95,x+.95,.18,.32,z-.75,z+.75,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-.9+i*.6,x-.33+i*.6,.32+k*.34,.64+k*.34,z-.7+j*.7,z-.03+j*.7,shade(pick(c),.12)); }); for(let k=0;k<2;k++) for(let i=0;i<8;i++) bb(L,-3+i*.2,-2.92+i*.2,.42+k*.14,.52+k*.14,-4,2,shade(C.REBAR,.3));
  mesh(L); siteboard(9.0,-1.2,.2);
},

// 2: concrete frames of both boxes, the upper one propped, blocks and first stone below, tower shaft in its yellow form
build2(H){
  const {m,bb,bx,bg,shade,pick,mesh,siteboard,scaffold}=H, C=IL(H), RF=roofs(C), T=tools(H,C), L=[];
  bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); T.pave(C.BETON); T.pool(0,C.BETON); [0,1,2,3].forEach(i=>T.grey(i,GE-.5)); C.wall(T.F.gz,TX[1],GX1,0,2.6,'stone',{...T.STN,d1:.2,holes:[GG]}); C.cframe({x0:GX0+.2,x1:GX1-.2,z0:GZ0+.2,z1:GZ1-.2},[GE],{y0:.3,nx:3,nz:3,w:.42,props:0}); T.blade(GE-.35,{});
  C.cframe({x0:UX0+.15,x1:UX1+.4,z0:UZ0+.15,z1:UZ1-.15},[GE+.02,UE-.3],{y0:GE-.05,nx:4,nz:2,w:.42,slabs:0,props:0}); { const S=[]; C.paving(S,{x0:UX0,x1:UX1+.6,z0:UZ0,z1:UZ1},GE-.32,GE+.05,{t:2.2,cols:C.BETON}); mesh(S); } C.roofframe({...RF.up,ax:'x',part:.3,prop:3.4}); for(const x of [4.2,5.6,7.0]) for(const z of [-7,-4.8,-2.6,-.4]) L.push([bg([x,.15,z],[x,GE-.3,z],.07,.07,6),[204,150,48]]);
  C.wall(T.F.un,UX0,1,GE,GE+2.6,T.GB,{len:.85,h:.42,d1:.05}); T.F.un.bx(UX0,1,GE,GE+2.5,-.3,-.01,m.black); C.box(tow,0,9.6,'conc',{k:.7,hx:[[...T.TS.slice(0,3),9.6]],hz:[[...T.TL.slice(0,3),9.6]]}); C.ring(tow,9.1,{h:1.1,d:.2,q:[222,168,52]}); for(let i=0;i<4;i++) [TZ[0]+.3,TZ[1]-.3].forEach(z=>bb(L,TX[0]+.4+i*.9,TX[0]+.47+i*.9,9.4,10.7,z-.03,z+.03,C.REBAR));
  mesh(L); scaffold(T.F.gz,TX[1]+.3,GX1-.2,GE-.5,.15); siteboard(8.5,3.4,.2);
},

// 3: stone up below, tower clad half way, white render on the upper box without its glass, louvres and rail missing
build3(H){
  const {m,bb,bx,shade,pick,mesh,siteboard,scaffold}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[];
  T.core(); T.pave(); T.pool(0); [0,1,2,3,4,6].forEach(i=>T.skin(i)); T.grey(5,UE); T.under(); T.blade(GE-.16); [7,8,9,10].forEach(i=>{ const [f,a,b,c,,h]=W[i]; C.wall(f,a,b,c,9,'stone',{...T.STN,holes:h}); C.wall(f,a,b,9,TE,T.GB,{len:.85,h:.42,d1:.05,holes:h}); }); T.frame(C.WHITEB,{open:0}); T.glass(F.g,...GF,6,2,{warm:.05});
  C.roofframe({...RF.up,ax:'x',part:.62,prop:.3}); C.roofframe({...RF.low,ax:'z',part:.99}); C.roofframe({...RF.tow,part:.3,prop:.3}); for(let k=0;k<4;k++) bb(L,-1.5,1.6,GE+.15+k*.16,GE+.28+k*.16,2.2,3.0,shade(pick(CED),.12)); for(let k=0;k<5;k++) bb(L,4.0,7.4,.2+k*.12,.3+k*.12,-6.8,-4.6,shade(DG[1],.2));
  mesh(L); scaffold(F.tz,TX[0]+.1,TX[1]-.1,TE-1.6,-.75+.3); siteboard(8.5,3.4,.2);
},

// burnt out: stone standing and sooty, the upper box with its white frame cracked and tipped down at the outer end, tower split, pool black
destroyed1(H){
  const {m,bb,bx,bg,mesh,shade,pick,face,rubble,scorch,at,GEO,group,root}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[], BS=C.soot(C.JER), SW=C.soot(C.WHITEB), o={kind:'stone',rough:.7}, HEAP={cols:[...BS,...SW,[60,50,42]]};
  scorch(GX0,DX1,UZ0,GZ1+.2); bx(GX0,GX1,0,.5,GZ0,GZ1,m.dark); T.pave(C.JERP.map(q=>C.K(q,.55))); T.pool(0,SW); const tp=[s=>s<0?4.9:4.2-s*.15,s=>4.7-Math.abs(s)*.2,s=>5,s=>5]; [0,1,2,3].forEach(i=>C.brokenwall(W[i][0],W[i][1],W[i][2],tp[i],{...o,holes:W[i][5]}));
  [[F.tx,s=>11-(s-TZ[0])*1.1],[F.tz,s=>8.2-(s-TX[0])*.0+Math.sin(s*2)],[F.tb,s=>12.4-(s-TZ[0])*.7],[F.tn,s=>12.6]].forEach(([f,h],i)=>{ const w=W[7+i]; C.brokenwall(f,w[1],w[2],h,{...o,y0:w[3],holes:w[5]}); }); [GE,8].forEach(y=>bb(L,TX[0]+.3,TX[1]-.3,y,y+.3,TZ[0]+.3,TZ[1]-.3,shade(C.BLOCK[0],.1))); C.fins(F.tz,T.TL[0]+.1,T.TL[1]-.1,1.2,6.4,{step:.3,d:.25,w:.13,q:CHAR,cut:2.6});
  // upper box, turned down about its inner end, with the frame still round the empty window
  { const n0=root.children.length,D=[]; C.brokenwall(F.uz,UX0+.4,UX1,s=>UE-.4-Math.max(0,1-s)*.35,{kind:'white',rough:.7,keep:.8,y0:GE,holes:[UW,UL]}); C.brokenwall(F.un,UX0+.4,UX1,s=>UE-.6,{kind:'white',rough:.7,keep:.8,y0:GE,holes:[W[6][5][0]]}); C.paving(D,{x0:UX0+.4,x1:UX1+.6,z0:UZ0,z1:UZ1},GE-.3,GE,{t:1.6,cols:SW}); mesh(D); T.frame(SW,{open:1}); C.brokenroof({...RF.up,x0:UX0+.6,y:UE-.3,keep:.5,drop:4.4,cols:C.WHITEB}); C.solar(5.6,-4.6,UE-.15,{n:2,k:1.12,burnt:1}); { const B=[]; for(let z=-6.8;z<-2.8;z+=.95) bb(B,UX1+FD,UX1+FD+.09,GE+.02,GE+.26,z,z+.88,[1,1,1]); mesh(B.map(e=>e[0]),m.team); }
    const K=root.children.slice(n0),g=group(GX1-1,GE,0); K.forEach(k=>{ g.add(k); k.position.x-=GX1-1; k.position.y-=GE; }); g.rotation.z=-.16; g.position.y=GE-.1; g.position.x-=.75; }
  bx(BL[0],BL[1],0,2.2,BL[2],BL[3],m.dark); [[F.b,BL[2],BL[3]],[F.bz,BL[0],BL[1]]].forEach(([f,a,b])=>C.brokenwall(f,a,b,s=>2.8+Math.sin(s*2)*.3,o)); for(const x of [-2.4,1.5]) L.push([bg([x,GE,1.5],[x+.5,GE+1.8,1.7],.1,.1,4),shade(pick(CHAR),.2)]); for(let i=0;i<6;i++) L.push([bg([-2.4+i*.75,GE+.1,1.4],[-2.2+i*.72,GE+.5,4.8],.08,.08,4),shade(pick(CHAR),.2)]); bb(L,TX[1],GX1-.2,GE-.4,GE-.05,.6,3.6,shade(C.BLOCK[1],.1));
  mesh(L); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3.0,150,{ember:.09,...HEAP}); rubble(GX1,DX1-.3,UZ0+.3,.8,1.4,60,{ember:.05,...HEAP});
},

// low heap of golden stone and white slabs, stumps of the tower and the blade wall, the pool full of ash
destroyed2(H){
  const {m,bb,bx,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J}=H, C=IL(H), T=tools(H,C), {F,W}=T, L=[], BS=C.soot(C.JER), SW=C.soot(C.WHITEB), HEAP={cols:[...BS,...C.JER.map(q=>C.K(q,.8)),...SW,...C.WHITEB.map(q=>C.K(q,.88)),[60,50,42]]}, o={kind:'stone',rough:.6};
  scorch(GX0,DX1,UZ0,GZ1+.2); bx(GX0,GX1,0,.5,GZ0,GZ1,m.dark); T.pave(C.JERP.map(q=>C.K(q,.5))); T.pool(0,SW); [s=>1.4,s=>1.2,s=>2.2,s=>2.4].forEach((f,i)=>C.brokenwall(W[i][0],W[i][1],W[i][2],f,o)); [[7,0],[8,.4],[9,.8],[10,.6]].forEach(([i,k])=>{ const w=W[i]; C.brokenwall(w[0],w[1],w[2],s=>2.6+k+Math.sin(s*2)*.3,o); }); [[F.b,BL[2],BL[3]],[F.bz,BL[0],BL[1]]].forEach(([f,a,b])=>C.brokenwall(f,a,b,s=>1.4,o));
  for(let i=0;i<15;i++) L.push([at(GEO(1.7+R()*.6,.24,1.2+R()*.5),-4+R()*11,.9+R()*1.0,-6.4+R()*7,J(.7),J(3),J(.7)),shade(pick(SW.concat(C.WHITEB)),.15)]); for(let i=0;i<10;i++){ const x=-4+R()*9,z=-5+R()*9; L.push([bg([x,1.0,z],[x+J(3),1.4+R(),z+J(3)],.08,.08,4),shade(pick(CHAR),.2)]); }
  mesh(L); rubble(GX0+.3,GX1-.2,GZ0+.2,GZ1-.3,2.7,300,HEAP); rubble(GX1-.5,DX1-.2,UZ0+.3,1.0,1.8,140,HEAP);
}});
}
