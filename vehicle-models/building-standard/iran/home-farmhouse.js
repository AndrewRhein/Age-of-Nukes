// Yazd farmhouse (ir-home-farmhouse), 2 × 2 tiles: the Iranian counterpart of the Farmhouse on the same plan.
// Kept: a tall house with its long side to the sun, two dormer-like fronts breaking the roof edge, a full-length porch along the front, the lower
// kitchen wing off the +Z end, a tall roof feature at the far end, the slim tower on the sunny corner, a turning wheel.
// Iranian: smooth ochre earth walls, domed roofs with skylights, an arcade of pointed arches with a terrace and carpets over its rail, two small tiled
// portals with coloured glass, a barrel vault on the wing, one tall wind tower, a wooden wind wheel between two earth walls on the roof, a turquoise pool.
{
// ---------- shared by every state (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, FL=.7, E=7.4;                          // main block, floor, roof
const PD=2.1, PT=4.45, NB=5;                                           // arcade: depth, terrace, number of arches
const FR=[-4.7,1.7], FW=3.2, FH=5.3;                                   // two small portals on the terrace: middles, width, height
const WX0=-4.6, WX1=1.8, WZ1=11.1, WE=4.2, WR=3.3;                     // wing, its vault
const BT=[7.5,-6.5,17.2,2.7];                                          // wind tower: middle, height, width
const DM=[-.9,1.1,3.35], DS=[[-2.9,-3.5,1.35],[.5,-3.7,1.35]];         // big dome, small domes: x, z, radius
const WM=[-2.2,-6.35,3.9];                                             // wind wheel on the roof: middle, height
const PL=[3.3,6.5,6.1,10.1];                                           // pool
const BZ=(Z0+Z1)/2, BAYW=(Z1-Z0-.6)/NB, DOOR=Z0+.3+BAYW*2.5, main={x0:X0,x1:X1,z0:Z0,z1:Z1};
const RF={ main:{kind:'flat',...main,y:E,over:.18,p:.8,bh:.28,frieze:.62,t:1.5} };

const tools=(H,C)=>{ const {bg,at,bb,shade,pick,mesh,face,GEO,m,PI,cy,block,add,R}=H,{flip}=C, FX=face('x',X1),F2=face('x',X1+PD),W=C.WALNUT;
  const vault=(o={})=>C.barrel(WX0,WX1,Z1+.05,WZ1,WE,{kind:'mud',h:WR,ax:'z',ov:.25,k:.72,rings:1,...o});
  // walls: face, ends, foot, top, windows (s, middle)
  const Wn=[[flip(face('x',X0)),Z0,Z1,FL,E,[[-6,2.7],[-2.4,2.7],[1.2,2.7],[-4.2,5.8],[.6,5.8]]],[flip(face('z',Z0)),X0,X1,FL,E,[[-3,2.7],[1.6,2.7],[-.7,5.8]]],[face('z',Z1),X0,X1,FL,E,[[2.9,5.7]]],[face('x',WX1),Z1,WZ1,.5,WE,[[6.7,2.3]]],[face('z',WZ1),WX0,WX1,.5,WE,[[-3.2,2.3],[.4,2.3]]],[flip(face('x',WX0)),Z1,WZ1,.5,WE,[[8,2.3]]]], WH=[1.15,1.75], DW=9.3;
  const holesof=i=>[...C.holes(Wn[i][5],...WH),...(i===3?[[DW-.8,DW+.8,0,3.2]]:[]),...(i===2?[[WX0,WX1,0,WE]]:[])];
  const mud=(i,o={})=>{ const [f,a,b,c,d]=Wn[i]; C.wall(f,a,b,c,d,'mud',{k:.8,holes:holesof(i),...o}); }, win=(i,o={})=>C.windows(Wn[i][0],Wn[i][5],...WH,{style:i===4||i===2?'orosi':'lattice',...o});
  const raw=(i,h,o={})=>{ const [f,a,b,c]=Wn[i]; f.bx(a+.05,b-.05,c-.1,h-.05,-.34,-.01,m.black); C.wall(f,a,b,c,h,'buff',{k:.62,cols:C.RAW,holes:holesof(i),...o}); };
  const foot=(burnt=0)=>{ const cols=burnt?C.soot(C.BASE):C.BASE; [[FX,Z0,Z1,FL],...Wn].forEach(([f,a,b,c],i)=>C.wall(f,a,b,0,i?c:FL,'base',{k:.6,h:c,cols,holes:i===3?[[WX0,WX1,0,1]]:[]})); };
  const floor=mt=>{ block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,mt); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.42,mt); };
  // terrace floor and steps in front of the arcade
  const deck=(burnt=0)=>{ const L=[],c=burnt?C.soot(C.TRAV):C.TRAV; block(X1,X1+PD+.25,Z0+.04,Z1-.04,0,FL-.12,burnt?m.dark:m.slab); C.wall(face('x',X1+PD+.2),Z0,Z1,0,FL-.12,'base',{k:.6,cols:burnt?C.soot(C.BASE):C.BASE}); [face('z',Z1-.05),flip(face('z',Z0+.05))].forEach(f=>C.wall(f,X1,X1+PD+.25,0,FL-.12,'base',{k:.6,cols:burnt?C.soot(C.BASE):C.BASE})); C.paving(L,{x0:X1,x1:X1+PD+.35,z0:Z0-.05,z1:Z1+.05},FL-.12,FL,{t:1.1,cols:c}); mesh(L); H.stairs(face('x',X1+PD+.35),DOOR-1.15,DOOR+1.15,0,3,FL/3,.36,c[0]); };
  const arcade=(o={})=>C.arcade(FX,Z0,Z1,NB,FL,PT-FL,{d:PD,pier:.6,ah:PT-FL-.62,cols:C.MUD,kind:'mud',band:0,warm:.3,...o});
  const terrace=()=>{ const L=[],o={x0:X1,x1:X1+PD,z0:Z0,z1:Z1}; C.paving(L,o,PT-.02,PT+.08,{t:1.2,cols:C.STRAW}); mesh(L); C.teamline(F2,Z0,Z1,PT-.17,{h:.24,d:.12}); };
  const rail=(a=Z0,b=Z1)=>{ const L=[],f=face('x',X1+PD-.12),n=Math.max(1,Math.round((b-a)/1.3)),e=(b-a)/n; for(let i=0;i<=n;i++) f.bb(L,Math.min(b-.24,Math.max(a,a+i*e-.12)),Math.min(b,Math.max(a+.24,a+i*e+.12)),PT,PT+1.0,-.2,.1,shade(C.CREAM[1],.06)); f.bb(L,a,b,PT+.9,PT+1.06,-.26,.16,shade(C.CREAM[0],.05)); C.gereh(L,f,a,b,PT+.1,PT+.9,{size:.65,q:C.CREAM,d0:-.1,t:.08,dd:.1}); mesh(L); };
  const front=(c,o={})=>C.iwan(FX,c,FW,FH,{y0:PT,d:.75,bk:.9,yb:E+.7,b:.42,aw:1.95,ah:4.05,band:'chain',kind:'mud',door:0,pat:'star',merlons:1,...o});
  const badgir=(o={})=>C.badgir(BT[0],BT[1],BT[2],{w:BT[3],d:BT[3],kind:'mud',slots:3,head:.4,...o});
  // wind wheel with upright wooden blades between two earth walls
  const mill=(h=WM[2],roof=1,y=E+.1)=>{ const L=[],[x,z]=WM,q=()=>shade(pick(C.MUD),.07); [-1,1].forEach(e=>{ for(let j=0;j<3;j++) bb(L,x-1.15+.06*j,x+1.15-.06*j,y+h*j/3,y+h*(j+1)/3-.01,z+e*1.55-.26,z+e*1.55+.26,q()); }); if(roof){ [-.5,.5].forEach(o=>bb(L,x+o-.11,x+o+.11,y+h,y+h+.2,z-1.95,z+1.95,shade(W[0],.1))); bb(L,x-.75,x+.75,y+h+.2,y+h+.34,z-1.85,z+1.85,shade(C.STRAW[0],.1)); L.push([at(cy(.1,.1,h+.1,8),x,y+h/2,z),shade(W[1],.1)]); } mesh(L); };
  const blades=(cols=C.WOOD,n=6)=>{ const V=[],h=WM[2]-.7; for(let i=0;i<n;i++){ const a=i/n*2*PI; [.34,.62,.9].forEach((r,k)=>{ const g=GEO(.24,h,.07); g.translate(r,WM[2]/2,0); g.rotateY(-a); V.push([g,shade(cols[(i+k)%cols.length],.16)]); }); [.2,.5,.8].forEach(t=>{ const g=GEO(1.05,.1,.12); g.translate(.52,WM[2]*t,0); g.rotateY(-a); V.push([g,shade(W[0],.1)]); }); } return V; };
  return {FX,F2,Wn,WH,DW,holesof,mud,win,raw,foot,floor,deck,arcade,terrace,rail,front,badgir,mill,blades,vault}; };

registerBuilding({ id:'ir-home-farmhouse', name:'Yazd House', role:'Earth house with domes, an arcade and a wind tower · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the wind wheel turns slowly round its upright axle; six equal blades, so a sixth of a turn loops seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.y=2*Math.PI/6*t; } },

build(H){
  const {m,face,block,bb,mesh}=H, C=IR(H), T=tools(H,C), {FX,F2}=T, L=[], Q=[], LT=[255,222,150];
  block(X0+.1,X1-.02,Z0+.1,Z1-.1,0,E,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.black); T.foot(); for(let i=0;i<6;i++){ T.mud(i); T.win(i); } C.wall(FX,Z0,Z1,PT,E,'mud',{k:.8,holes:FR.map(c=>[c-FW/2,c+FW/2,PT,E])}); C.archwins(FX,[[-1.5,PT+.2]],1.1,2.1,{fill:'orosi'});
  // ---------- roof: low parapet, one big and two small domes, cooler, wind wheel ----------
  { const y=C.seamroof({...RF.main,cols:C.MUD}).top; C.skydome(DM[0],DM[1],y,DM[2],{h:3.9,drum:.7}); DS.forEach(([x,z,r])=>C.skydome(x,z,y,r,{h:1.6,drum:.3})); C.evapcoolers(3.0,4.0,y,{n:1,k:.8,duct:0}); T.mill(); const g=H.group(WM[0],E+.1,WM[1]); g.name='wheel'; H.add(H.merge(T.blades()),m.any,0,0,0,g); }
  // ---------- wing: barrel vault, turquoise door, coloured glass ----------
  T.vault(); C.archwins(face('x',WX1),[[T.DW,.12]],1.5,3.0,{fill:'dark',sill:0,rw:.24}); C.doors(face('x',WX1),T.DW,1.3,2.1,{y0:.12}); bb(L,WX1,WX1+.9,0,.12,T.DW-1.1,T.DW+1.1,C.BASE[1]); C.teamline(face('z',WZ1),WX0,WX1,WE-.12,{h:.2,d:.12});
  // ---------- front: arcade with a terrace over it, carpets on the rail, two small tiled portals ----------
  T.deck(); T.arcade(); T.terrace(); T.rail(); FR.forEach(c=>{ T.front(c); C.orosi(C.off(FX,.12),c,PT+1.55,1.7,2.3,{n:1,d:.16}); }); C.doors(FX,DOOR,1.3,2.2,{y0:FL}); [[-6.2,0],[-1.5,1],[3.6,3]].forEach(([z,s])=>C.carpet(face('x',X1+PD+.04),z,PT-.05,1.35,2.1,{seed:s})); [-1.15,1.15].forEach(e=>F2.bb(Q,DOOR+e-.13,DOOR+e+.13,FL+2.0,FL+2.4,.02,.3,LT));
  // ---------- wind tower on the sunny corner ----------
  T.badgir({band:0}); C.teamline(face('x',BT[0]+BT[3]/2),BT[1]-BT[3]/2,BT[1]+BT[3]/2,7.6,{h:.28,d:.12}); C.teamline(face('z',BT[1]+BT[3]/2),BT[0]-BT[3]/2,BT[0]+BT[3]/2,7.6,{h:.28,d:.12});
  // ---------- pool and pomegranates ----------
  C.pool(...PL,{h:.42,rim:.4}); C.pomegranate(2.75,5.9,{k:.82}); C.pomegranate(6.9,4.2,{k:.7}); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot, first courses of mud brick, base of the wind tower, bricks and tiles on site
build1(H){
  const {m,bb,block,mesh,shade,pick,siteboard}=H, C=IR(H), T=tools(H,C), L=[];
  T.foot(); T.floor(m.slab); C.paving(L,{x0:X0+.1,x1:X1-.1,z0:Z0+.1,z1:Z1},FL-.12,FL+.02,{cols:C.CONCS}); C.paving(L,{x0:WX0+.1,x1:WX1-.1,z0:Z1,z1:WZ1-.1},.4,.52,{cols:C.CONCS}); T.raw(0,2.6); T.raw(1,2.6); T.raw(4,1.4); T.raw(3,1.4); T.deck(); C.badgir(BT[0],BT[1],3.0,{w:BT[3],part:'frame',kind:'buff',k:.8,head:.01});
  for(let k=0;k<4;k++) for(let i=0;i<5;i++) for(let j=0;j<2;j++) if(k<3||i<3) bb(L,3.6+j*.95,4.5+j*.95,k*.34,k*.34+.3,6.4+i*.7,7.05+i*.7,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,6+i*.42,6.38+i*.42,k*.2,k*.2+.18,8.2,9.0,shade(pick(i%2?C.TURQ:C.TEAL),.14)); for(let k=0;k<2;k++) for(let i=0;i<6;i++) bb(L,-2.4+i*.3,-2.2+i*.3,FL+.02+k*.2,FL+.2+k*.2,-5,1.4,shade(pick(C.WOOD),.2)); { const o=T.FX; [[Z0,Z0+3],[Z1-3,Z1]].forEach(([a,b])=>{ o.bx(a+.05,b-.05,FL-.1,1.9,-.34,-.01,m.black); C.wall(o,a,b,FL,2,'buff',{k:.62,cols:C.RAW}); }); }
  mesh(L); siteboard(7.6,2.4,0);
},

// 2: mud-brick walls up to the roof, wooden ribs of the domes and the vault, arcade in raw brick, the tower half way up
build2(H){
  const {m,face,bb,block,mesh,shade,pick,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), L=[], w=()=>shade(pick(C.WOOD),.2);
  T.foot(); T.floor(m.slab); [0,1,2].forEach(i=>T.raw(i,E-.4)); [3,4,5].forEach(i=>T.raw(i,WE)); T.FX.bx(Z0+.05,Z1-.05,FL,E-1.1,-.34,-.01,m.black); C.wall(T.FX,Z0,Z1,PT,E-1,'buff',{k:.62,cols:C.RAW,holes:FR.map(c=>[c-1.2,c+1.2,PT,E])}); for(let z=Z0+.5;z<Z1;z+=1.2) bb(L,X0+.1,X1-.1,E-.42,E-.18,z-.1,z+.1,w()); C.roofframe({...RF.main,part:.35,p:0,prop:1.2,y:E+.02,over:.05});
  C.dome(DM[0],DM[1],E+.1,DM[2],{h:3.9,drum:.7,cols:'mud',part:'frame',share:.4,wins:0,tile:0}); C.dome(DS[1][0],DS[1][1],E+.1,1.35,{h:1.6,drum:.3,cols:'mud',part:'frame',share:.5,wins:0,tile:0}); T.vault({part:'frame',share:.4,k:.62});
  T.deck(); T.arcade({cols:C.RAW,kind:C.RAW,ring:C.RAW,tile:0,back:'dark'}); FR.forEach(c=>T.front(c,{part:'frame',kind:'buff'})); T.badgir({part:'frame',kind:'buff',k:.7}); mesh(L); scaffold(face('x',WX1),Z1+.6,WZ1,WE,.35); siteboard(7.6,2.6,0);
},

// 3: earth render on the front, bare brick at the back and on the wing, big dome closed, one portal tiled, tower up without its poles, no wheel, no pool
build3(H){
  const {m,face,block,bb,mesh,siteboard,scaffold,shade,pick}=H, C=IR(H), T=tools(H,C), {FX}=T, L=[];
  block(X0+.1,X1-.02,Z0+.1,Z1-.1,0,E,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.black); T.foot(); [1,2].forEach(i=>{ T.mud(i); T.win(i); }); [0,3,4,5].forEach(i=>T.raw(i,i?WE:E)); C.wall(FX,Z0,Z1,PT,E,'mud',{k:.8,holes:FR.map(c=>[c-FW/2,c+FW/2,PT,E])}); const y=C.seamroof({...RF.main,cols:C.MUD,frieze:0}).top; C.skydome(DM[0],DM[1],y,DM[2],{h:3.9,drum:.7,cols:C.RAW}); DS.forEach(([x,z,r],i)=>C.dome(x,z,y,r,{h:1.6,drum:.3,cols:'mud',part:'frame',share:.5+.3*i,wins:0,tile:0})); T.vault({part:'frame',share:.72,k:.62}); T.deck(); T.arcade({back:'dark'}); T.terrace(); FR.forEach((c,i)=>T.front(c,i?{merlons:0,part:'frame'}:{})); T.mill(WM[2]*.6,0); T.badgir({poles:0,tile:0}); scaffold(face('x',WX1),Z1+.6,WZ1,WE,.35); siteboard(7.6,2.6,0);
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,4.6+i*.42,4.98+i*.42,k*.2,k*.2+.18,8.2,9.0,shade(pick(i%2?C.TURQ:C.TEAL),.14)); mesh(L);
},

// burnt out: earth walls torn, the big dome broken open, three arches standing, one portal left, the wind tower snapped with its head across the porch
destroyed1(H){
  const {m,face,block,bb,mesh,shade,pick,rubble,scorch}=H, C=IR(H), T=tools(H,C), {FX,Wn}=T, HP={cols:C.HEAP}, o={kind:'mud',rough:.7,t:.45};
  scorch(X0-.4,X1+PD+1,Z0-.4,WZ1+.4); T.foot(1); T.floor(m.dark); const hf=[s=>6.4+Math.sin(s*.8)*.8,s=>7+Math.cos(s)*.5,s=>6.6-Math.abs(s+2)*.2,s=>s>8?2.2:3.9,s=>4-Math.abs(s+3)*.35,s=>3.6]; Wn.forEach(([f,a,b,c],i)=>C.brokenwall(f,a,b,hf[i],{...o,y0:c,holes:T.holesof(i).filter(h=>h[2]<4)})); C.windows(Wn[4][0],Wn[4][5].slice(0,1),...T.WH,{glass:0,burnt:1}); C.windows(Wn[3][0],Wn[3][5],...T.WH,{glass:0,burnt:1});
  block(X0+.6,X1-.5,Z0+.6,Z1-.6,.4,E-2.6,m.dark); C.brokenwall(FX,Z0,Z1,s=>s<-2?7.2:s<1?5.4:6.2,{...o,y0:FL}); C.brokenroof({...RF.main,y:E-1.5,keep:.5,drop:4}); C.dome(DM[0],DM[1],E-1.5,DM[2],{h:3.9,drum:.7,cols:'mud',part:'broken'}); T.vault({part:'broken',k:.62});
  // front: the arcade stands on its left half, one portal over it
  T.deck(1); { const b=Z0+.3+BAYW*3+.3; block(X1,X1+PD-.7,Z0+.1,b-.1,FL,PT-.6,m.dark); C.arcade(FX,Z0,b,3,FL,PT-FL,{d:PD,pier:.6,ah:PT-FL-.62,cols:C.soot(C.MUD),band:0,back:'dark',burnt:1}); C.brokenwall(face('x',X1+PD),b,Z1,s=>FL+.9+Math.abs(Math.sin(s*3))*.8,{...o,y0:FL,t:.3}); } T.front(FR[0],{part:'broken'}); C.carpet(face('x',X1+PD+.04),-6.2,PT-.1,1.35,1.9,{seed:0});
  // the wind tower: stump, its head lies over the terrace
  C.badgir(BT[0],BT[1],BT[2],{w:BT[3],part:'broken'}); C.lay(()=>C.badgir(0,0,6.2,{w:BT[3]-.1,y0:0,head:.86,tile:1,cap:1}),[5.6,1.5,4.2],[-1.42,.25,0]); C.sherds(5,8.6,-4,5,26,{h:.8,k:.8}); T.mill(3.0,0,E-1.9); { const g=H.group(5.8,1.0,8.4); g.rotation.set(.9,.4,.5); H.add(H.merge(T.blades([[92,70,50],[74,58,44]],4)),m.any,0,0,0,g); }
  { const f=Wn[4][0]; C.teamline(f,WX0+.2,WX0+2.6,3.5,{h:.22,d:.16}); } rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,2.8,120,{ember:.09,...HP}); rubble(WX0+.5,WX1-.5,Z1,WZ1-.5,2.2,70,{ember:.07,...HP}); rubble(X1,X1+PD+.4,.2,Z1,1.7,30,HP);
},

// low heap of earth and brick, stump of the wind tower, one arch of the arcade and the shards of the tiles
destroyed2(H){
  const {m,block,mesh,shade,pick,rubble,scorch,bg,R,J}=H, C=IR(H), T=tools(H,C), {Wn,FX}=T, L=[], HP={cols:C.HEAP};
  scorch(X0-.4,X1+PD+1,Z0-.4,WZ1+.4); T.foot(1); T.floor(m.dark); T.deck(1); [s=>1.7+Math.sin(s*.9)*1.1,s=>1.9+Math.sin(s*1.3+1)*.9,null,s=>s<7?1.7:0,s=>1.6+Math.sin(s*2)*.4,s=>1.5].forEach((f,i)=>f&&C.brokenwall(Wn[i][0],Wn[i][1],Wn[i][2],f,{kind:'mud',y0:.5,rough:.6,t:.4})); block(X1,X1+PD-.7,Z0+.1,Z0+BAYW+.4,FL,2.6,m.dark); C.arcade(FX,Z0,Z0+BAYW+.6,1,FL,3.2,{d:PD-.2,pier:.6,ah:2.9,cols:C.soot(C.MUD),band:0,back:'dark',burnt:1});
  C.brokenwall(H.face('x',BT[0]+BT[3]/2),BT[1]-BT[3]/2,BT[1]+BT[3]/2,s=>3.0+Math.sin(s*3)*.5,{kind:'mud',t:.4,rough:.6}); C.brokenwall(H.face('z',BT[1]+BT[3]/2),BT[0]-BT[3]/2,BT[0]+BT[3]/2,s=>2.6,{kind:'mud',t:.4,rough:.6}); block(BT[0]-1.1,BT[0]+1,BT[1]-1.1,BT[1]+1,0,1.8,m.dark);
  for(let i=0;i<12;i++){ const x=-3+R()*5.4,z=-6.4+R()*16,a=R()*3.14,l=1.1+R()*1.1,y=1.0+R()*1.1; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.9),z+Math.sin(a)*l],.12,.12,5),shade(pick([[60,48,38],[78,60,46]]),.25)]); } mesh(L);
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.8,280,HP); rubble(WX0+.2,WX1-.2,Z1-1,WZ1-.2,2.1,150,HP); C.lay(()=>C.dome(0,0,0,2.6,{drum:0,cols:'mud',part:'broken',core:0}),[-.6,1.5,1.4],[.34,.2,-.3],.9); C.sherds(X0+.5,X1+2,Z0+.5,WZ1-.5,70,{h:2.2,k:.8}); { const g=H.group(5.9,.95,8.2); g.rotation.set(.95,.4,.5); H.add(H.merge(T.blades([[92,70,50],[74,58,44]],4)),m.any,0,0,0,g); }
}});
}
