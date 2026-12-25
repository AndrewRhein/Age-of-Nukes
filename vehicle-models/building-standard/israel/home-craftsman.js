// Moshav cottage (il-home-craftsman), 2 × 2 tiles: the Israeli counterpart of the Craftsman Bungalow on the same plan.
// Kept: the low, broad house with one wide, shallow gable to the sunny street front, the offset open porch with its steps, the dormer on the
// +Z slope, the attic window, the kitchen lean-to behind, the chimney standing against the +Z wall as the one tall feature.
// Israeli: smooth white render on a low golden stone foot, red-orange tiles, green louvred shutters, a white pergola grown over with a vine
// instead of the porch gable, a slim white chimney, solar water heaters on the slope, one bougainvillea at the corner.
{
// ---------- shared by every state (metres) ----------
const X0=-7, X1=6, Z0=-8.5, Z1=8.5, FL=.9;                            // main block, floor
const EY=4.75, RH=4.7, OV=.95, SL=RH/(Z1+OV);                         // eave, roof rise, overhang, slope
const PX=9.5, PZ0=-8.2, PZ1=.7, PC=-3.8, PH=3.0;                      // pergola terrace: front, ends, middle, height of the posts
const RX0=-9.6, RZ=[-6.2,1.8], RE=3.5, RT=5.2;                        // kitchen lean-to
const CX=-4.2, CZ=9.0, CHT=11.7;                                      // chimney
const WW=1.15, WH=1.9, YW=2.95, AY=6.9;                               // windows, attic window
const FW=[2.75,6.0], PW=[-7.0,-1.0], SW=[-.9,1.9,4.6], BW=[-7.2,4.4], NW=[-4.6,-.6,3.2], DM=-.9, DZ=6.7, DT=7.75, DR=.95, SH=[3.75,4.7];   // window places, dormer, heaters
const HD=[PC-.75,PC+.75,FL,FL+2.75], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const gtop=s=>EY+(Z1+OV-Math.abs(s))*SL-.3, ktop=x=>RE+(x-RX0+.4)*(RT-RE)/(X0-RX0+.4)-.1;
const roofs=C=>{ const B={mat:'tile',gable:'render',gcols:C.WHITEB,trim:C.WHT}; return { main:{...B,x0:X0,x1:X1,z0:Z0,z1:Z1,y:EY,h:RH,over:OV,kind:'gable',ax:'x',s:.8,gholes:[[-.95,.95,AY-.85,AY+.85]]},
  kit:{...B,kind:'lean',A:[RX0-.4,RE,RZ[0]-.4],B:[RX0-.4,RE,RZ[1]+.4],C:[X0,RT,RZ[1]+.4],D:[X0,RT,RZ[0]-.4],band:0,s:.6},
  dorm:{...B,fine:.62,x0:DM-1.15,x1:DM+1.15,z0:1.6,z1:DZ,y:DT,h:DR,over:.35,kind:'gable',ax:'z',band:0,s:.38} }; };

const tools=(H,C)=>{ const {face,block,bb,mesh,shade,pick,m,extrude,root,PI}=H,{flip}=C;
  const F={x:face('x',X1),b:flip(face('x',X0)),z:face('z',Z1),n:flip(face('z',Z0)),p:face('x',PX),p1:face('z',PZ1),p0:flip(face('z',PZ0)),k:flip(face('x',RX0)),k1:face('z',RZ[1]),k0:flip(face('z',RZ[0]))}, P=S=>S.map(s=>[s,YW]);
  const W=[[F.x,Z0,Z1,[...C.holes(P([...FW,...PW]),WW,WH),HD],[...FW,...PW]],[F.z,X0,X1,C.holes(P(SW),WW,WH),SW],[F.b,Z0,Z1,[...C.holes(P(BW),WW,WH),[RZ[0],RZ[1],0,RT-.2]],BW],[F.n,X0,X1,C.holes(P(NW),WW,WH),NW]];
  const foot=(burnt=0)=>{ const o={k:.55,h:FL/2,cols:burnt?C.soot(C.JER):C.JER}; W.forEach(([f,a,b],i)=>C.wall(f,a,b,0,FL,'base',{...o,holes:i===2?[[RZ[0],RZ[1],0,FL]]:i===0?[[PZ0,PZ1,0,FL-.2]]:[]})); [[F.k,RZ[0],RZ[1]],[F.k1,RX0,X0],[F.k0,RX0,X0],[F.p,PZ0,PZ1],[F.p1,X1,PX],[F.p0,X1,PX]].forEach(([f,a,b])=>C.wall(f,a,b,0,FL-.08,'base',o)); };
  const body=mt=>{ const y=gtop(Z1)-.05,g=extrude([[-Z1,FL],[Z1,FL],[Z1,y],[0,EY+RH-.35],[-Z1,y]],X1-X0-.04,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; block(X0,X1,Z0,Z1,0,FL,mt); };
  const floor=(mt=m.slab)=>{ block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,FL-.05,mt); block(X1,PX-.02,PZ0+.02,PZ1-.02,0,FL-.14,mt); block(RX0+.1,X0,RZ[0]+.1,RZ[1]-.1,0,FL-.1,mt); };
  const terrace=(cols=C.JERP)=>{ const L=[]; C.paving(L,{x0:X1,x1:PX+.12,z0:PZ0-.1,z1:PZ1+.1},FL-.14,FL-.02,{t:1.15,cols}); for(let k=0;k<3;k++) bb(L,PX+.1+k*.4,PX+.5+k*.4,0,FL-.1-k*.29,PC-1.2,PC+1.2,shade(cols[0],.1)); mesh(L); };
  // white render, grey blockwork with a dark back, burnt remains
  const white=(i,o={})=>{ const [f,a,b,h]=W[i]; C.wall(f,a,b,FL,i%2?gtop(Z1):EY+.2,'white',{k:.72,holes:h,...o}); };
  const grey=(i,h,{mt=m.black,...o}={})=>{ const [f,a,b,hs]=W[i]; f.bx(a+.05,b-.05,FL-.1,h-.05,-.34,-.01,mt); C.wall(f,a,b,FL,h,C.BLOCK.map(q=>C.K(q,1.5)),{len:.85,h:.42,d1:.05,gap:.05,holes:hs,...o}); };
  const pergola=(vine,q=C.WHT)=>C.pergola(X1+.45,PX-.3,PZ0+.3,PZ1-.3,FL-.02,PH,{ax:'x',vine,q,step:.7});
  const win=(i,o={})=>C.windows(W[i][0],P(W[i][4]),WW,WH,{style:'plain',k:.9,shut:C.GREENSH,nx:2,ny:2,warm:.2,...o});
  const chim=(y0,y1,o={})=>C.chimney(CX,CZ,y0,y1,{w:1.5,d:1.0,cols:C.WHITEB,...o});
  return {F,W,P,foot,body,floor,terrace,white,grey,pergola,win,chim}; };

registerBuilding({ id:'il-home-craftsman', name:'Moshav Cottage', role:'White cottage with a red tile roof, green shutters and a vine pergola · 2 × 2 tiles', dist:52, ty:4.4, seed:97,

build(H){
  const {m,face,block,bb,mesh,shade,pick,at,cy,bush}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], Q=[];
  T.floor(); T.body(m.black); T.foot(); block(RX0+.1,X0,RZ[0]+.1,RZ[1]-.1,0,RE,m.black);
  // ---------- white walls, green shutters, attic window with its own pair ----------
  [0,1,2,3].forEach(i=>{ T.white(i); T.win(i); }); [F.x,F.b].forEach(f=>{ C.windows(f,[[0,AY]],1.5,1.5,{style:'plain',k:.9,shut:C.GREENSH,nx:2,ny:2,warm:.35}); C.stringcourse(f,Z0,Z1,EY+.12,{h:.24,d:.22,q:C.WHT}); });
  // ---------- red tiles, dormer, water heaters, chimney ----------
  C.seamroof(RF.main); { const D=face('z',DZ),c=[[DM,6.95]]; block(DM-1.12,DM+1.12,1.8,DZ-.02,5.4,DT+.05,m.black); C.wall(D,DM-1.15,DM+1.15,5.7,DT+.05,'white',{k:.45,holes:C.holes(c,1.3,1.15)}); [face('x',DM+1.15),C.flip(face('x',DM-1.15))].forEach(f=>C.wall(f,3,DZ,5.7,DT+.05,'white',{k:.5})); C.windows(D,c,1.3,1.15,{style:'plain',k:.8,nx:2,ny:1,roll:0,warm:.4}); C.seamroof(RF.dorm); } { const z=SH[1],y=EY+(Z1+OV-z-.95)*SL+.2; C.solar(SH[0],z,y,{n:2,ax:'x',k:1.05,step:2.0}); }
  C.wall(face('z',CZ+.62),CX-1.05,CX+1.05,0,2.4,'stone',{k:.55,rough:.1}); [face('x',CX+1.05),C.flip(face('x',CX-1.05))].forEach(f=>C.wall(f,Z1,CZ+.62,0,2.4,'stone',{k:.55,rough:.1})); block(CX-1.03,CX+1.03,Z1-.1,CZ+.6,0,2.4,m.slab); bb(L,CX-1.2,CX+1.2,2.4,2.62,Z1,CZ+.78,C.TRIM); T.chim(2.5,CHT); { const K=[]; [-.4,.4].forEach(e=>K.push([at(cy(.16,.2,.55,9),CX+e,CHT+.25,CZ),shade(C.REDTILE[1],.1)])); mesh(K); }
  // ---------- terrace under the vine, front door, lamp ----------
  T.terrace(); T.pergola(1); C.doors(F.x,PC,1.3,2.6,{y0:FL,q:C.GREENSH,fr:C.WHT}); bb(Q,X1+.16,X1+.42,FL+2.1,FL+2.5,PC+1.15,PC+1.42,[255,222,150]);
  // the vine: two stems up the posts, more leaves along the front edge
  { const G=[]; [[PX-.3,PZ1-.3],[PX-.3,PZ0+.3]].forEach(([x,z])=>{ for(let y=FL;y<FL+PH;y+=.16) bush(G,x,y,z,.3,.2,.3,1); }); for(let z=PZ0+.2;z<PZ1;z+=.42) bush(G,PX-.1,FL+PH-.05,z,.5,.4,.4,2); mesh(G.map(([g,q])=>[g,shade(pick(C.LEAFG),.4)]),m.leaf); }
  // ---------- kitchen lean-to ----------
  { const w=[[-3.8,2.35],[-.6,2.35]]; C.wall(F.k,RZ[0],RZ[1],FL-.08,RE,'white',{k:.72,holes:C.holes(w,1.0,1.35)}); C.windows(F.k,w,1.0,1.35,{style:'plain',k:.8,shut:C.GREENSH}); [F.k1,F.k0].forEach(f=>C.wall(f,RX0,X0,FL-.08,RT,'white',{k:.6,top:ktop})); C.seamroof(RF.kit); }
  C.downpipe(F.z,[X1-.4],.3,EY-.3,{r:.08,d:.3,q:C.GREENSH}); C.bougain(F.x,Z1-1.35,Z1+.15,0,EY+.3,{d:.4}); C.bougain(F.z,X1-.5,X1+.25,.2,EY,{d:.35}); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot, cast floor, first grey blocks, chimney base, blocks and tiles on site
build1(H){
  const {m,bb,mesh,shade,pick,siteboard}=H, C=IL(H), T=tools(H,C), L=[];
  T.foot(); T.floor(); C.paving(L,{x0:X0+.1,x1:X1-.1,z0:Z0+.1,z1:Z1-.1},FL-.06,FL+.06,{cols:C.BETON}); T.grey(2,2.2,{mt:m.slab}); T.grey(3,2.6,{mt:m.slab}); T.grey(1,1.35,{mt:m.slab}); T.grey(0,1.35,{mt:m.slab}); T.chim(0,2.0,{burnt:2,cols:C.JER});
  for(let k=0;k<4;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,6.6+j*.95,7.5+j*.95,FL-.14+k*.42,FL+.25+k*.42,-3.4+i*1.0,-2.45+i*1.0,shade(C.K(pick(C.BLOCK),1.5),.1)); for(let k=0;k<4;k++) for(let i=0;i<8;i++) bb(L,6.9+(k%2)*.1,7.7+(k%2)*.1,k*.4,k*.4+.36,4+i*.17,4.13+i*.17,shade(pick(C.REDTILE),.2)); for(let k=0;k<2;k++) for(let i=0;i<7;i++) bb(L,-3+i*.2,-2.92+i*.2,FL+.06+k*.14,FL+.15+k*.14,-4,2.4,shade(C.REBAR,.3));
  mesh(L); siteboard(8.6,-6.6,FL-.14);
},

// 2: block walls up to the ring beam with white first render on the street side, bare rafters over the wide gable, pergola posts, chimney climbing
build2(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], w=()=>shade(pick(C.WOOD),.2);
  T.foot(); T.floor(); T.terrace(); [0,1,2,3].forEach(i=>T.grey(i,EY-.35)); T.W.forEach(([f,a,b])=>f.bb(L,a,b,EY-.38,EY,-.34,.06,shade(C.BETON[0],.06))); [[F.x,1],[F.b,0]].forEach(([f,k])=>{ f.bx(-6.2,6.2,EY,EY+1.05,-.3,-.01,m.black); C.wall(f,-6.4,6.4,EY,EY+1.1,C.BLOCK.map(q=>C.K(q,1.5)),{len:.85,h:.42,d1:.05,gap:.05,holes:[[-.95,.95,AY-.85,AY+.85]]}); });
  C.wall(F.x,1.2,Z1,FL,EY-1.1,'white',{k:.72,holes:T.W[0][3]});
  C.roofframe({...RF.main,step:1.25}); for(const x of [X0+.2,-2.6,1.7,X1-.2]) [-4.2,0,4.2].forEach(z=>bb(L,x-.13,x+.13,FL,gtop(z)+.05,z-.13,z+.13,w())); [-4.2,4.2].forEach(z=>bb(L,X0,X1,gtop(4.2)-.2,gtop(4.2),z-.12,z+.12,w()));
  [-1,1].forEach(e=>[4.2,DZ-.1].forEach(z=>bb(L,DM+e-.1,DM+e+.1,5.4,DT,z-.1,z+.1,w()))); C.roofframe({...RF.dorm,step:.7});
  T.chim(0,8.6,{burnt:2,cols:C.JER}); T.pergola(0,C.WOOD[2]); C.roofframe({...RF.kit,step:1.1}); [RZ[0]+.15,-2.2,RZ[1]-.15].forEach(z=>bb(L,RX0+.05,RX0+.35,FL-.1,RE,z-.15,z+.15,shade(C.BETON[1],.1)));
  mesh(L); scaffold(F.z,-1.6,X1-.2,EY-.6,.6); siteboard(8.8,6.4,0);
},

// 3: rendered white on the street, grey blocks still on the +Z side, tiles half laid, shutters only on two windows, pergola bare
build3(H){
  const {m,block,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[], GB=C.BLOCK.map(q=>C.K(q,1.5));
  T.foot(); T.floor(); T.body(m.black); block(RX0+.1,X0,RZ[0]+.1,RZ[1]-.1,0,RE,m.black); [0,2,3].forEach(i=>T.white(i)); T.white(1,{}); C.wall(F.z,X0,.4,FL,gtop(Z1)-.05,GB,{len:.85,h:.42,d1:.17,gap:.05,holes:W[1][3]}); C.windows(F.x,T.P(FW),WW,WH,{style:'plain',k:.9,shut:C.GREENSH,ny:2,warm:.1});
  [F.x,F.b].forEach(f=>{ C.wall(f,Z0,Z1,EY,EY+RH,'white',{k:.5,top:s=>gtop(s)-.1,holes:[[-.95,.95,AY-.85,AY+.85]]}); f.bx(-.9,.9,AY-.8,AY+.8,0,.05,m.black); }); C.roofframe({...RF.main,step:1.25,part:.5}); C.wall(face('z',DZ),DM-1.15,DM+1.15,5.7,DT,GB,{len:.7,h:.4,d1:.05,holes:[[DM-.7,DM+.7,6.3,7.6]]}); block(DM-1.16,DM+1.16,2.6,DZ-.01,5.4,DT,m.black); C.wall(face('x',DM+1.15),3.4,DZ,5.7,DT,GB,{len:.7,h:.4,d1:.05}); C.roofframe({...RF.dorm,step:.7});
  T.chim(0,CHT-.6); T.terrace(); T.pergola(0); C.wall(F.k,RZ[0],RZ[1],FL-.08,RE,GB,{len:.85,h:.42,d1:.05}); [F.k1,F.k0].forEach(f=>C.wall(f,RX0,X0,FL-.08,RT,GB,{len:.85,h:.42,d1:.05,top:ktop})); C.roofframe({...RF.kit,step:1.1,part:.6});
  for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,6.9+(k%2)*.1,7.7+(k%2)*.1,k*.4,k*.4+.36,2.6+i*.17,2.73+i*.17,shade(pick(C.REDTILE),.2)); mesh(L); scaffold(F.z,-1.6,X1-.2,EY-.6,.6); siteboard(8.8,6.4,0);
},

// burnt out: white render flaked to the blocks and black with soot, the tile roof down to charred rafters, chimney standing, half the pergola fallen
destroyed1(H){
  const {m,bb,bg,mesh,shade,pick,rubble,scorch}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[], q=()=>shade(pick(CHAR),.2), HEAP={cols:[...C.soot(C.WHITEB),...C.soot(C.REDTILE),[60,48,40]]};
  scorch(X0-.5,PX+.6,Z0-.4,Z1+.4); T.foot(1); T.floor(m.dark); const hf=[s=>s>1?7.6-Math.abs(s-2)*.62:4.6+Math.sin(s)*.5,s=>4.3-Math.abs(s-1)*.12,s=>7-Math.abs(s)*.4,s=>4.1]; W.forEach(([f,a,b,h],i)=>C.brokenwall(f,a,b,hf[i],{kind:'white',y0:FL,rough:.8,keep:.8,holes:h.filter(v=>v[0]!==RZ[0])}));
  [[F.x,FW],[F.z,[-.9,4.6]]].forEach(([f,S])=>{ S.forEach(s=>{ [-1,1].forEach(e=>f.bb(L,s+e*.66-.08,s+e*.66+.08,YW-1,YW+1,0,.26,shade([158,152,142],.2))); f.bb(L,s-.8,s+.8,YW+.95,YW+1.13,0,.3,shade([158,152,142],.2)); f.bb(L,s-.85,s+.85,YW-1.13,YW-.95,0,.36,shade([168,162,150],.2)); }); C.shutters(f,[[S[0],YW]],WW,WH,[34,60,46],{t:.18}); });
  C.brokenroof({...RF.main,y:EY-.8,h:RH-.2,keep:.5,drop:5}); for(const x of [X0+.4,-.6,X1-.4]) [-4.2,4.2].forEach(z=>bb(L,x-.15,x+.15,FL-.1,gtop(z)-.8,z-.15,z+.15,q())); T.chim(0,CHT,{burnt:1}); C.solar(3.1,5.4,EY+.7,{n:1,ax:'x',k:1.05,burnt:1});
  T.terrace([[128,118,96],[116,106,86]]); { const x=PX-.41,p=(z,h)=>bb(L,x-.12,x+.12,FL-.1,FL+h,z-.12,z+.12,shade([150,144,134],.15)); p(PZ1-.4,PH); p(-2.3,PH); p(-5.2,1.3); bb(L,X1+.2,PX,FL+PH-.12,FL+PH+.12,PZ1-.5,PZ1-.3,q()); bb(L,X1+.2,PX,FL+PH-.12,FL+PH+.12,-2.4,-2.2,q()); for(let z=-2.2;z<PZ1-.1;z+=.75) L.push([bg([X1+.2,FL+PH+.2,z],[PX-.1,FL+PH+.1,z+.1],.08,.08,4),q()]); for(let i=0;i<6;i++) L.push([bg([X1+.2,FL+2.3-i*.12,-3.2-i*.8],[PX-.2,FL+.1,-3.6-i*.72],.08,.08,4),q()]); }
  C.brokenwall(F.k,RZ[0],RZ[1],s=>2.8,{kind:'white',y0:FL-.1}); C.brokenwall(F.k1,RX0,X0,s=>3,{kind:'white',y0:FL-.1}); { const S=[]; for(let x=-3;x<.4;x+=.95) F.z.bb(S,x+.04,x+.91,3.98,4.24,.3,.46,[1,1,1]); F.z.bb(L,-3.1,.5,3.92,4.3,-.1,.32,[60,54,48]); mesh(S.map(e=>e[0]),m.team); }
  mesh(L); C.tilefall(X1+.2,PX+.8,1.4,Z1,45,'tile'); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3,190,{ember:.08,...HEAP}); rubble(RX0+.3,X0,RZ[0]+.3,RZ[1]-.3,1.5,40,HEAP);
},

// low heap of white render, grey block and red tiles inside the stone foot, the chimney stump, the porch steps
destroyed2(H){
  const {m,bg,mesh,shade,pick,rubble,scorch,R,J}=H, C=IL(H), T=tools(H,C), {W}=T, L=[], HEAP={cols:[...C.soot(C.WHITEB),[206,202,192],[222,218,208],[150,70,44],[190,90,56],[60,48,40]]};
  scorch(X0-.5,PX+.6,Z0-.4,Z1+.4); T.foot(1); T.floor(m.dark); [1.7,1.5,2.0,2.3].forEach((t,i)=>{ const [f,a,b]=W[i]; C.brokenwall(f,i?a:PZ1,b,s=>t+Math.sin(s*1.3)*.4,{kind:'white',y0:FL,rough:.6}); }); C.paving(L,{x0:X0+.3,x1:X1-.3,z0:Z0+.3,z1:Z1-.3},FL-.08,FL+.04,{t:1.3,cols:C.soot(C.BETON),v:.3}); T.chim(0,3.4,{burnt:2}); T.terrace([[118,110,92],[106,98,82]]);
  for(let i=0;i<14;i++){ const x=-5+R()*9,z=-6.6+R()*13,a=R()*3.14,l=1.3+R()*1.2,y=1.1+R()*1.2; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1),z+Math.sin(a)*l],.14,.14,4),shade(pick(CHAR),.25)]); }
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.2,400,HEAP); rubble(X1,PX-.3,PZ0+.3,PZ1-.3,1.4,50,HEAP); C.tilefall(X0+.6,X1+1,Z0+.8,Z1-.4,150,'tile',2.2);
}});
}
