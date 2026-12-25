// White Bauhaus villa (il-home-midcentury), 2 × 2 tiles: the Israeli counterpart of the Mid-Century Modern House on the same plan.
// Kept: the long, low, spread-out plan, the main block with its glass wall to the sun, the slab that stands up through the roof and out into the
// street as the tallest part, the flat-roofed bedroom wing, the open carport on slim posts.
// Israeli: smooth white render, a big rounded corner with a ribbon window running round it, a rounded balcony with a dark shadow slot, a stair
// tower with a "thermometer" window instead of the chimney slab, a roof terrace with a white pergola and a palm in a tub, solar water heaters.
{
// ---------- shared by every state (metres) ----------
const X0=-6, X1=4, Z0=-8, Z1=4, FL=.4, F2=3.8, E=7.3, R1=3.4;                 // main block, floor, upper floor, roof, radius of the corner
const WX1=-1.2, WZ1=11.2, CX1=4.7, R2=3.2, TY=3.75;                          // wing and carport under one terrace: its edge, radius, height
const SX=[.5,6.5], SZ=[-8.3,-5.35], ST=9.7;                                 // stair tower
const GL=[-4.95,-1.5], DOOR=-.35, BAL=[-5.0,.45], BW=[4.75,6.25], BX=-3.3;   // glass wall, door, balcony, ribbon window: heights and end on +Z
const COL=[[4.15,4.9],[4.15,7.7],[1.9,10.7]], WB=[-5.3,-1.9,1.5,3.0];         // posts of the carport, window of the wing
const PG=[-5.3,-.9,5.4,10.2], CHAR=[[52,44,40],[66,54,46],[42,38,35]];       // pergola on the terrace
const main={x0:X0,x1:X1,z0:Z0,z1:Z1,r:{pp:R1}}, wing={x0:X0,x1:WX1,z0:Z1-.1,z1:WZ1}, terr={x0:X0,x1:CX1,z0:Z1,z1:WZ1,r:{pp:R2}}, stair={x0:SX[0],x1:SX[1],z0:SZ[0],z1:SZ[1],r:{pn:1.1}};
const roofs={ main:{kind:'flat',...main,y:E,over:.18,p:.75,bh:.3,t:1.5}, terr:{kind:'flat',...terr,y:TY,over:.15,p:.95,bh:.3,t:1.3}, stair:{kind:'flat',...stair,y:ST,over:.15,p:.4,bh:.24,t:1.4} };

const tools=(H,C)=>{ const {face,bb,bx,mesh,shade,pick,glaze,m,R}=H,{flip}=C, GB=C.BLOCK.map(q=>C.K(q,1.5)), PI=Math.PI;
  const F={x:face('x',X1),z:face('z',Z1),b:flip(face('x',X0)),n:flip(face('z',Z0)),wz:face('z',WZ1),wb:flip(face('x',X0)),wx:face('x',WX1),sx:face('x',SX[1])};
  const hB=[BAL[0]+.4,BAL[1]-.4,F2,F2+2.6], hZ=[BX,X1-R1+.05,BW[0]-.08,BW[1]+.08], a1=PI/2;
  // straight walls: face, ends, foot, top, holes
  const W=[[F.x,SZ[1],Z1-R1,FL,E,[[GL[0],GL[1],FL,3.2],[DOOR-.65,DOOR+.65,FL,3.0],hB]],[F.z,X0,X1-R1,FL,E,[hZ,[X0,0,0,TY]]],[F.b,Z0,Z1,FL,E,[[-6.5,-1,BW[0],BW[1]],[-5.6,.4,1.4,3.2]]],[F.n,X0,X1,FL,E,[[-5,-1.6,BW[0],BW[1]]]],
    [F.wz,X0,WX1,FL,TY,[WB]],[F.wb,Z1,WZ1,FL,TY,[[5.2,9.9,1.8,3.0]]],[F.wx,Z1,WZ1,FL,TY,[[7.2,8.3,FL,2.9]]]];
  const white=(i,o={})=>{ const [f,a,b,c,d,h]=W[i]; C.wall(f,a,b,c,d,'white',{k:.75,holes:h,...o}); };
  const grey=(i,h,{mt=m.black,...o}={})=>{ const [f,a,b,c,,hs]=W[i]; f.bx(a+.05,b-.05,c-.1,h-.04,-.34,-.01,mt); C.wall(f,a,b,c,h,GB,{len:.85,h:.42,d1:.05,gap:.05,holes:hs,...o}); };
  const corner=(kind,y1=E,o={})=>C.roundwall(X1-R1,Z1-R1,R1,0,a1,FL,y1,kind,{k:.75,holes:[[-.02,a1+.02,BW[0]-.08,BW[1]+.08]],...o});
  const floor=(cols=C.JERP)=>{ const o={x0:X0-.25,x1:CX1+.15,z0:Z0-.25,z1:WZ1+.2,r:{pp:R2}},L=[]; C.solid(o,0,FL-.06,m.slab); C.paving(L,o,FL-.08,FL,{t:1.4,cols}); mesh(L); };
  const core=()=>{ C.solid(main,0,E-.1,m.black,-.03); C.solid(wing,0,TY-.1,m.black,-.03); C.solid(stair,0,ST-.05,m.black,-.03); };
  // ribbon window round the corner: panes, slim posts, white brow over it
  const band=(glass=1)=>{ const S=C.segs(main,0,1.05).filter(s=>s.side==='pp'||s.side==='z+'&&(s.a[0]+s.b[0])/2>BX),G=[],L=[]; if(glass){ C.strip(G,S,BW[0]+.03,BW[1]-.03,.0,.07,()=>shade(pick(R()<.16?H.WARM:H.GLASS),.4),{v:0,gap:.1}); mesh(G,m.pane); } C.strip(L,S,BW[1]+.02,BW[1]+.24,0,.42,()=>pick(C.WHITEB),{v:.05}); C.strip(L,S,BW[0]-.2,BW[0]-.02,0,.26,()=>pick(C.WHITEB),{v:.05}); mesh(L); };
  const frames=(f,a,b,y0,y1,n,o={})=>{ const L=[]; glaze(f,a,b,y0,y1,n,o.ny||2,{warm:.14,fr:0,d:.05,...o}); for(let i=0;i<=n;i++) f.bb(L,a+(b-a)*i/n-.045,a+(b-a)*i/n+.045,y0,y1,0,.18,C.WHT); [y0,y1].forEach(y=>f.bb(L,a-.05,b+.05,y-.06,y+.06,0,.22,C.WHT)); mesh(L); };
  const posts=(y1=TY-.3,q=C.WHITEB)=>C.pilotis(COL,FL-.02,y1,{r:.15,q});
  return {F,W,GB,hB,white,grey,corner,floor,core,band,frames,posts}; };

registerBuilding({ id:'il-home-midcentury', name:'Bauhaus Villa', role:'Low white villa with a rounded corner, ribbon windows and a roof terrace · 2 × 2 tiles', dist:52, ty:3.8, seed:98,

build(H){
  const {m,face,bb,mesh,shade,bush}=H, C=IL(H), RF=roofs, T=tools(H,C), {F}=T, L=[], Q=[], LT=[255,222,150];
  T.floor(); T.core(); [0,1,2,3,4,5,6].forEach(i=>T.white(i)); T.corner('white');
  // ---------- main block: ribbon window round the corner, rounded balcony with a shadow slot, glass wall ----------
  T.band(); C.ribbon(F.x,BAL[0],BAL[1],F2,{d:1.25,h:1.0,slot:1,r:[.05,1.0],glass:2.6}); T.frames(F.x,GL[0],GL[1],FL+.05,3.15,3); F.x.bb(L,DOOR-.6,DOOR+.6,FL,2.95,.02,.14,[70,84,80]); F.x.bb(L,DOOR-.38,DOOR-.08,FL+.4,2.6,.14,.19,[120,150,150]); bb(Q,X1+.14,X1+.34,2.2,2.6,DOOR+.85,DOOR+1.05,LT);
  T.frames(F.b,-6.5,-1,...BW,5,{ny:1}); T.frames(F.b,-5.6,.4,1.4,3.2,5); T.frames(F.n,-5,-1.6,...BW,3,{ny:1}); T.frames(F.wz,...WB,4,{ny:1,warm:.3}); C.brow(F.wz,WB[0]-.25,WB[1]+.25,WB[3]+.1,{d:.6,h:.18}); T.frames(F.wb,5.2,9.9,1.8,3.0,4,{ny:1}); F.wx.bb(L,7.25,8.25,FL,2.85,.02,.14,[70,84,80]);
  { const y=C.seamroof(RF.main).top; C.solar(1.9,-2.2,y,{n:3,k:1.1}); C.coolers(-3.6,-5.6,y,{n:2,k:.85,ax:'x'}); C.aerials(-4.6,-1.8,y,{n:2,h:2.0,step:.9}); }
  // ---------- stair tower with the thermometer window ----------
  { const h=C.thermo(F.sx,(SZ[0]+SZ[1])/2+.15,1.3,ST-.7,{w:1.15,d:.36,step:.8}); C.box(stair,FL-.05,ST,'white',{k:.75,core:0,hx:[h]}); C.seamroof(RF.stair); }
  // ---------- roof terrace on slim posts over the carport: pergola, palm, planters ----------
  { const y=C.seamroof(RF.terr).top; T.posts(); C.solid({...terr,x0:WX1},TY-.32,TY-.2,m.slab,.05); C.pergola(...PG,y-.04,2.5,{ax:'x',q:[246,243,236],step:.68}); C.planter(2.6,9.0,{kind:'palm',y:y-.02,w:1.25,h:.65,plant:3.0,round:1,cols:C.BETON}); C.planter(3.6,5.1,{kind:'box',y:y-.02,w:.95,h:.6,round:1,cols:C.BETON});
    bb(Q,1.0,1.9,TY-.4,TY-.32,7.4,8.0,LT); const S=C.segs(terr,.15,1.2).filter(s=>s.side!=='z-'&&s.side!=='x-'),B=[]; C.strip(B,S,y+.52,y+.62,-.02,.012,[34,36,38],{v:0,gap:0}); mesh(B); }
  // low green strip under the balcony
  { const G=[]; bb(L,X1+.25,X1+1.0,FL-.35,FL+.35,GL[0]+.2,GL[1]-.1,shade(C.WHITEB[2],.05)); for(let z=GL[0]+.5;z<GL[1]-.2;z+=.42) bush(G,X1+.62,FL+.3,z,.4,.4,.3,3); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: floor slab with its rounded corner, first blocks, column starters, the foot of the stair tower, blocks and bars on site
build1(H){
  const {m,bb,mesh,shade,pick,siteboard}=H, C=IL(H), T=tools(H,C), L=[], o={mt:m.slab};
  T.floor(C.BETON); T.grey(0,1.25,o); T.grey(2,2.1,o); T.grey(3,2.1,o); T.grey(4,1.25,o); T.grey(5,1.7,o); C.roundwall(X1-R1,Z1-R1,R1-.1,0,Math.PI/2,FL,1.25,T.GB,{len:.85,h:.42,d1:.05}); C.box({...stair,r:0},FL-.1,2.6,'conc',{k:.7,core:m.slab}); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,SX[0]+.4+i*1.7,SX[0]+.47+i*1.7,2.5,3.4,SZ[0]+.3+j*1.15,SZ[0]+.37+j*1.15,C.REBAR);
  COL.forEach(([x,z])=>{ bb(L,x-.25,x+.25,FL-.05,FL+.3,z-.25,z+.25,shade(C.BETON[1],.1)); [-1,1].forEach(e=>bb(L,x+e*.1-.03,x+e*.1+.03,FL+.2,FL+1.2,z-.03,z+.03,C.REBAR)); });
  for(let k=0;k<4;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,.6+i*.95,1.5+i*.95,FL+k*.4,FL+.38+k*.4,5.6+j*.95,6.5+j*.95,shade(pick(T.GB),.1)); for(let k=0;k<2;k++) for(let i=0;i<8;i++) bb(L,-4+i*.2,-3.92+i*.2,FL+k*.14,FL+.1+k*.14,-4.4,1.6,shade(C.REBAR,.3)); for(let k=0;k<5;k++) bb(L,.4,3.2,FL+k*.1,FL+.08+k*.1,8.6,10.0,shade(pick(C.WOOD),.14));
  mesh(L); siteboard(5.2,1.6,0);
},

// 2: concrete skeleton with both floors, blocks climbing, the round corner already walled below, terrace slab on props, stair tower in its yellow form
build2(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,face,bg}=H, C=IL(H), RF=roofs, T=tools(H,C), {F}=T, L=[], c=()=>shade(pick(C.BETON),.1);
  T.floor(C.BETON); [0,2,3].forEach(i=>T.grey(i,F2-.35)); [4,5,6].forEach(i=>T.grey(i,2.9)); C.solid({x0:X1-R1,x1:X1,z0:Z1-R1,z1:Z1,r:{pp:R1-.01}},0,F2-.4,m.black,-.05); C.roundwall(X1-R1,Z1-R1,R1,0,Math.PI/2,FL,F2-.35,T.GB,{len:.85,h:.42,d1:.05});
  C.paving(L,main,F2-.35,F2,{g:.1,t:2,cols:C.BETON}); for(const x of [X0+.2,-1.2]) for(const z of [Z0+.2,-2.2,Z1-.2]) bb(L,x-.18,x+.18,F2,E-.4,z-.18,z+.18,c()); for(const [x,z] of [[X1-.2,-2.2],[X1-.2,Z1-R1],[X1-R1,Z1-.2],[X1-.29*R1-.15,Z1-.29*R1-.15]]) bb(L,x-.17,x+.17,F2,E-.4,z-.17,z+.17,c()); C.wall(F.b,Z0,Z1,F2,F2+1.6,T.GB,{len:.85,h:.42,d1:.05}); F.b.bx(Z0,Z1,F2,F2+1.55,-.3,-.01,m.black);
  C.roofframe({...RF.main,ax:'z',part:.35,prop:2.4}); C.roofframe({...RF.terr,ax:'x',part:.5,prop:2.2}); T.posts(TY-.45,C.BETON); COL.concat([[X1-.6,6.3],[0,9.6]]).forEach(([x,z])=>L.push([bg([x-.5,FL,z-.4],[x-.5,TY-.5,z-.4],.06,.06,5),[204,150,48]]));
  C.box(stair,FL-.1,7.4,'conc',{k:.7,hx:[[-7.2,-6.0,1.4,7.4]]}); C.ring(stair,7.0,{h:1.0,d:.2,q:[222,168,52]}); for(let i=0;i<5;i++) for(const z of [SZ[0]+.3,SZ[1]-.3]) bb(L,SX[0]+.5+i*1.2,SX[0]+.57+i*1.2,7.2,8.5,z-.03,z+.03,C.REBAR);
  mesh(L); scaffold(F.x,SZ[1]+.2,Z1-R1-.2,F2+1.6,.3); siteboard(5.6,2.2,0);
},

// 3: white render on the round corner and the tower, blocks bare on the wing, ribbon window still an open slot, no balcony guard or pergola yet
build3(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=IL(H), RF=roofs, T=tools(H,C), {F}=T, L=[];
  T.floor(); T.core(); [0,1,2,3].forEach(i=>T.white(i)); [4,5,6].forEach(i=>T.grey(i,TY-.2)); T.corner('white'); T.band(0); F.x.bb(L,BAL[0],BAL[1],F2-.24,F2,0,1.2,shade(C.BETON[0],.06)); for(let s=BAL[0]+.2;s<BAL[1];s+=.6) F.x.bb(L,s-.03,s+.03,F2,F2+.7,1.08,1.14,C.REBAR); T.frames(F.x,GL[0],GL[1],FL+.05,3.15,3);
  C.roofframe({...RF.main,ax:'z',part:.7,prop:.3}); C.roofframe({...RF.terr,ax:'x',part:.8,prop:2.6}); T.posts(TY-.3,C.BETON); C.box(stair,FL-.05,ST,'white',{k:.75,core:0,hx:[[-7.25,-6.1,1.3,ST-.7]]}); C.roofframe({...RF.stair,part:.2,prop:.3}); for(let k=0;k<4;k++) bb(L,.2,2.6,FL+k*.3,FL+.28+k*.3,6,7.2,shade(pick(C.WHITEB),.1));
  mesh(L); scaffold(F.sx,SZ[0]+.1,SZ[1],ST-1.2,.1); siteboard(5.6,2.2,0);
},

// burnt out: white render flaked to the blocks, both flat roofs broken in, the round corner half standing, stair tower snapped, the terrace down on one post
destroyed1(H){
  const {m,bb,bg,mesh,shade,pick,face,rubble,scorch,at,GEO,PI}=H, C=IL(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], o={kind:'white',rough:.8,keep:.8}, SW=C.soot(C.WHITEB), HEAP={cols:[...SW,...C.soot(C.BETON),[60,54,50]]};
  scorch(X0-.5,CX1+.8,Z0-.4,WZ1+.4); T.floor([[122,116,104],[108,102,92],[132,126,114]]); const tp=[s=>s<-1.5?6.6:4.4,s=>6.8+s*.2,s=>6+Math.sin(s*1.2)*.8,s=>6.8-Math.abs(s+1)*.2,s=>3.7-Math.abs(s+4)*.2,s=>3.2+Math.sin(s)*.4,s=>3.2]; W.forEach(([f,a,b,c,,h],i)=>C.brokenwall(f,a,b,tp[i],{...o,y0:c,holes:h}));
  C.roundwall(X1-R1,Z1-R1,R1-.1,.0,PI/2,FL,E-.3,SW,{len:.9,h:.75,d1:.2,holes:[[-.02,PI/2+.02,BW[0],BW[1]]],top:a=>a>.75?E-.3-Math.abs(a-1.2)*1.4:F2+.6+a}); for(const a of [.35,.95,1.45]) L.push([at(H.cy(.12,.12,E-1-FL,7),X1-R1+Math.cos(a)*(R1-.2),(E-1+FL)/2,Z1-R1+Math.sin(a)*(R1-.2)),shade(C.BLOCK[2],.1)]);
  { const S=C.segs(main,0,1.05).filter(s=>s.side==='pp'),D=[]; C.strip(D,S,BW[1],BW[1]+.22,0,.4,()=>pick(SW),{v:.15}); C.strip(D,S.filter((s,i)=>i%5!==2),FL,F2-.2,-.4,-.12,[34,32,30]); mesh(D); }
  C.brokenroof({...RF.main,y:E-.6,keep:.52,drop:5.5,p:.6}); C.brokenroof({...RF.terr,x1:WX1+1.6,r:0,y:TY-.6,keep:.55,drop:3}); C.solar(1.4,-3.6,E-.6,{n:2,k:1.1,burnt:1}); C.pilotis([COL[0]],FL,TY-.3,{r:.15,q:SW}); for(let i=0;i<3;i++) for(let j=0;j<3;j++) if(i+j<4) L.push([at(GEO(1.5,.26,1.7),1.0+i*1.4,2.7-i*.55-j*.25,5.6+j*1.75,.12,H.J(.1),-.38),shade(pick(SW),.15)]);
  C.ribbon(F.x,BAL[0],-2.6,F2,{d:1.25,h:1.0,slot:1,r:.05,glass:0,cols:SW}); C.brokenwall(F.sx,SZ[0],SZ[1],s=>9.4-(s-SZ[0])*1.3,{...o,y0:FL,holes:[[-7.25,-6.1,1.3,9]]}); C.brokenwall(face('z',SZ[1]),X1-.2,SX[1],s=>6.4,{...o,y0:FL}); C.brokenwall(C.flip(face('z',SZ[0])),SX[0],SX[1],s=>6+s*.55,{...o,y0:FL}); [2,4.4,6.8].forEach(y=>bb(L,SX[0]+1,SX[1]-.3,y,y+.3,SZ[0]+.3,SZ[1]-.3,shade(C.BLOCK[0],.1)));
  { const B=[]; C.strip(B,C.segs({...terr,r:0},.1,1).filter(s=>s.side==='z+'&&s.b[0]<-3.2),TY-.35,TY-.08,.04,.14,[1,1,1],{v:0,gap:.1}); mesh(B.map(e=>e[0]),m.team); bb(L,X0-.05,-3.1,TY-.45,TY+.02,WZ1-.1,WZ1+.13,[60,56,52]); }
  { const p=[[PG[0],PG[2]],[PG[0],PG[3]-.2]]; p.forEach(([x,z])=>L.push([bg([x+.1,TY-.6,z],[x+.3,TY+1.7,z+.1],.12,.12,4),shade(SW[1],.1)])); L.push([bg([PG[0]+.3,TY+1.7,PG[2]],[PG[0]+.3,TY+1.7,PG[3]],.11,.11,4),shade(SW[0],.1)]); }
  mesh(L); rubble(X0+.4,X1-.6,Z0+.4,Z1-.5,2.6,170,{ember:.08,...HEAP}); rubble(X0+.3,CX1-.6,Z1,WZ1-.5,1.6,90,{ember:.06,...HEAP});
},

// low heap of white render and grey block, the round foot of the corner, the stump of the stair tower, bent bars
destroyed2(H){
  const {m,bg,mesh,shade,pick,rubble,scorch,face,R,J,PI}=H, C=IL(H), T=tools(H,C), {F,W}=T, L=[], SW=C.soot(C.WHITEB), HEAP={cols:[...SW,...C.WHITEB.map(q=>C.K(q,.9)),...C.soot(C.BETON),[60,54,50]]}, o={kind:'white',rough:.6,keep:.75};
  scorch(X0-.5,CX1+.8,Z0-.4,WZ1+.4); T.floor([[112,106,96],[98,92,84],[122,116,106]]); [s=>1.2,null,s=>2+Math.sin(s)*.4,s=>2.3,s=>1.6,s=>1.5,null].forEach((f,i)=>f&&C.brokenwall(W[i][0],W[i][1],W[i][2],f,{...o,y0:FL})); C.roundwall(X1-R1,Z1-R1,R1-.1,0,PI/2,FL,2.4,SW,{len:.9,h:.5,d1:.3,top:a=>1.5+Math.sin(a*5)*.6});
  C.brokenwall(F.sx,SZ[0],SZ[1],s=>3.4-(s-SZ[0])*.5,{...o,y0:FL}); C.brokenwall(C.flip(face('z',SZ[0])),SX[0],SX[1],s=>1.4+s*.3,{...o,y0:FL}); C.brokenwall(face('z',SZ[1]),X1-1,SX[1],s=>2.2,{...o,y0:FL});
  for(let i=0;i<22;i++){ const x=-5+R()*8,z=-6.6+R()*16,a=R()*3.14,l=.8+R()*1.0,y=1.0+R()*1.0; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1),z+Math.sin(a)*l],.05,.05,4),shade(C.REBAR,.3)]); } COL.forEach(([x,z],i)=>L.push([bg([x,FL,z],[x+.1,FL+.6+i*.25,z],.15,.15,8),shade(SW[1],.1)]));
  mesh(L); rubble(X0+.2,X1-.3,Z0+.2,Z1-.3,2.6,300,HEAP); rubble(X0+.2,CX1-.4,Z1,WZ1-.3,1.8,190,HEAP);
}});
}
