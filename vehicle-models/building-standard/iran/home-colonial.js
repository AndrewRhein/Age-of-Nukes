// Qajar mansion (ir-home-colonial), 2 × 2 tiles: the Iranian counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey block with a large hipped roof to the sun, a tall shaft at each end like the chimneys, a two-storey porch on four
// columns under a gable with steps in the middle of the front, a lower one-storey kitchen wing on +Z.
// Iranian: cream stucco with a tile frieze, slender carved timber columns with spreading capitals, a wall of coloured glass behind them, the round tiled
// gable of the Qajar houses, a low verdigris metal roof, two slim brick wind catchers for chimneys, a brick wing with glazed diamonds.
{
// ---------- shared by every state (metres) ----------
const X0=-5.4, X1=5.4, Z0=-8, Z1=8, PL=1.2, F2=5.7, E=10.2;            // main block, floors, eave
const AX=8.4, AZ=4.35, AH=9.3, VR=2.7;                                 // porch: front, half width, height of its flat roof over the floor, rise of the round gable
const WX0=-4.6, WX1=2.6, WZ1=12.2, WE=5.0;                             // kitchen wing
const CH=[[-1.2,-7.2],[-1.2,7.2]], CHT=18.6, CW=1.9;                   // wind catchers
const SF=[-6.2,6.2], WW=1.35, WH=2.6, S1=1.9, S2=6.0, ROOF=[[92,150,128],[82,138,118],[104,160,138],[74,128,110]];
const main={x0:X0,x1:X1,z0:Z0,z1:Z1}, wing={x0:WX0,x1:WX1,z0:Z1,z1:WZ1};
const RF={ main:{...main,y:E,h:3.9,over:.6,ins:4.2,kind:'hip',ax:'z',s:.85,cols:ROOF,snow:0}, wing:{kind:'flat',...wing,y:WE,over:.15,p:.6,bh:.26,frieze:.6,t:1.5} };
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,block,mesh,bb,shade,pick}=H,{flip}=C, FX=face('x',X1), g=(S,Y)=>S.flatMap(s=>Y.map(y=>[s,y])), ah=(P,w=WW,h=WH)=>C.archholes(P,w,h);
  const P=[g(SF,[S1,S2]),g([-2.6,2.6],[S2]),g([-5.6,-1.9,1.9,5.6],[S1,S2]),g([-2.6,2.6],[S1,S2])], WP=[[[(WX0+WX1)/2-1.95,1.35],[(WX0+WX1)/2+1.95,1.35]]];
  const W=[{f:FX,a:Z0,b:Z1,c:PL,d:E,kind:'trav',h:[...ah(P[0]),[-AZ,AZ,PL,E]]},{f:face('z',Z1),a:X0,b:X1,c:PL,d:E,kind:'trav',h:[...ah(P[1]),[WX0,WX1,0,WE]]},{f:flip(face('x',X0)),a:Z0,b:Z1,c:PL,d:E,kind:'trav',h:ah(P[2])},{f:flip(face('z',Z0)),a:X0,b:X1,c:PL,d:E,kind:'trav',h:ah(P[3])},
    {f:face('x',WX1),a:Z1,b:WZ1,c:.6,d:WE,kind:'buff',h:ah([[10.1,.6]],1.4,2.9),o:{glaze:5}},{f:face('z',WZ1),a:WX0,b:WX1,c:.6,d:WE,kind:'buff',h:[],o:{glaze:5}},{f:flip(face('x',WX0)),a:Z1,b:WZ1,c:.6,d:WE,kind:'buff',h:[],o:{glaze:5}}];
  const T=home(H,C,W), win=(i,o={})=>C.archwins(W[i].f,P[i],WW,WH,{fill:'orosi',rw:.24,nx:3,ny:3,...o});
  const floor=mt=>{ block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,PL-.05,mt); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.55,mt); };
  // podium of the porch with its wide steps
  const podium=(burnt=0)=>{ const cols=burnt?C.soot(C.BASE):C.BASE,L=[]; block(X1,AX-.02,-AZ+.02,AZ-.02,0,PL-.12,burnt?m.dark:m.slab); [[face('x',AX),-AZ,AZ],[face('z',AZ),X1,AX],[flip(face('z',-AZ)),X1,AX]].forEach(([f,a,b])=>C.wall(f,a,b,0,PL-.12,'base',{k:.6,h:.54,cols})); C.paving(L,{x0:X1,x1:AX+.15,z0:-AZ-.12,z1:AZ+.12},PL-.14,PL,{t:1.2,cols:burnt?C.soot(C.TRAV):C.TRAV}); mesh(L); H.stairs(face('x',AX+.15),-1.9,1.9,0,4,PL/4,.34,(burnt?C.soot(C.TRAV):C.TRAV)[0]); };
  const porch=(o={})=>C.talar(FX,-AZ,AZ,PL,AH,{n:4,d:AX-X1,rail:0,floor:0,r:.28,q:C.CREAM,...o});
  const gable=(o={})=>C.barrel(X1-3.4,AX+.1,-AZ+.1,AZ-.1,PL+AH+.1,{ax:'x',h:VR,kind:'trav',cols:ROOF,style:'round',ends:'tile',pattern:0,ov:.2,k:.7,...o});
  const catcher=(i,h=CHT,o={})=>C.badgir(...CH[i],h,{w:CW,d:CW,kind:'buff',y0:PL,slots:3,head:.3,band:0,poles:0,...o});
  return {...T,W,P,WP,FX,win,floor,podium,porch,gable,catcher}; };

registerBuilding({ id:'ir-home-colonial', name:'Qajar Mansion', role:'Stucco mansion with a columned porch, coloured glass and wind catchers · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const {m,bb,face,mesh,block,shade}=H, C=IR(H), T=tools(H,C), {FX,W}=T, L=[], Q=[], LT=[255,222,150], c=(WX0+WX1)/2;
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.black); T.foot(); W.forEach((w,i)=>T.skin(i)); [0,1,2,3].forEach(i=>T.win(i));
  // ---------- stucco: pilasters, floor band, tile frieze with a team line under the eave ----------
  [[FX,Z0,-AZ],[FX,AZ,Z1],[face('z',Z1),X0,X1],[C.flip(face('x',X0)),Z0,Z1],[C.flip(face('z',Z0)),X0,X1]].forEach(([f,a,b])=>{ C.frieze(f,a,b,E-1.0,{h:.66}); C.stringcourse(f,a,b,F2-.05,{h:.26,d:.28,q:C.CREAM[0]}); [a+.32,b-.32].forEach(s=>{ for(let k=0;k<5;k++) f.bb(L,s-.3,s+.3,PL+k*1.6,PL+(k+1)*1.6-.03,0,.26,shade(C.CREAM[1],.05)); }); });
  C.seamroof(RF.main); [0,1].forEach(i=>T.catcher(i));
  // ---------- porch: four slender columns, coloured glass behind, round tiled gable ----------
  T.podium(); T.porch(); T.gable({band:0}); C.teamline(face('x',AX+.24),-AZ,AZ,PL+AH-.02,{h:.24,d:.1}); FX.bx(-AZ,AZ,PL,PL+AH,-.1,.04,m.slab); C.wall(FX,-AZ,AZ,PL,PL+AH-.6,'trav',{k:.7,holes:[[-3.9,3.9,F2+.25,PL+AH-.9],[-3.7,-1.2,PL+.3,F2-.5],[1.2,3.7,PL+.3,F2-.5],[-.85,.85,PL,PL+3.4]]});
  C.orosi(FX,0,F2+2.15,7.2,3.4,{n:5}); [-2.45,2.45].forEach(s=>C.orosi(FX,s,PL+2.0,2.3,3.1,{n:2})); C.archwins(FX,[[0,PL]],1.5,3.3,{fill:'dark',sill:0,rw:.26}); C.doors(FX,0,1.35,2.35,{y0:PL}); [-1.05,1.05].forEach(z=>bb(Q,X1+.2,X1+.5,PL+2.2,PL+2.65,z-.14,z+.14,LT)); FX.bb(L,-AZ+.2,AZ-.2,F2-.32,F2-.05,0,.5,C.CREAM[0]);
  // ---------- kitchen wing: brick with diamonds, coloured glass to the shade, cooler and tank ----------
  C.orosi(face('z',WZ1),c,2.75,5.0,2.9,{n:3}); C.archwins(face('x',WX1),[[10.1,.6]],1.4,2.9,{fill:'dark',sill:0,rw:.24}); C.doors(face('x',WX1),10.1,1.2,2.0,{y0:.6}); H.stairs(face('x',WX1),9.3,10.9,.05,2,.3,.36,C.TRAV[1]); { const y=C.seamroof(RF.wing).top; C.evapcoolers(c+2.1,10.6,y,{n:1,k:.85}); C.watertanks(c-1.8,10.7,y,{n:1,k:.85}); }
  // ---------- glazed pots at the steps ----------
  [-3.4,3.4].forEach(z=>C.planter(AX+.9,z,{kind:z<0?'cypress':'pom',w:.95,h:.75,plant:3.6})); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot, cast floor, first courses of brick, bricks and tiles on site
build1(H){
  const {m,mesh,siteboard}=H, C=IR(H), T=tools(H,C), L=[]; T.foot(); T.floor(m.slab); T.podium(); C.paving(L,{x0:X0+.1,x1:X1-.1,z0:Z0+.1,z1:Z1-.1},PL-.1,PL+.03,{cols:C.CONCS}); mesh(L); [2.6,1.9,3.2,3.2,1.5,1.5,1.5].forEach((h,i)=>T.raw(i,h)); CH.forEach((_,i)=>C.badgir(...CH[i],i?3.4:4.4,{w:CW,d:CW,y0:PL-.1,part:'frame',kind:'buff',head:.01,k:.8}));
  T.pile(5.9,-3.4,PL,C.RAW,{n:4,cc:2,w:.5,h:.26}); T.pile(9.4,3.4,0,C.TURQ,{n:3}); T.pile(-2.4,-5,PL+.03,C.WOOD,{n:7,w:.3,d:5}); siteboard(AX+1.1,-5.6,0);
},

// 2: brick to the eave, bare hip rafters, the porch columns with their beam, coloured glass still open, wind catchers climbing
build2(H){
  const {m,mesh,bb,face,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), L=[]; T.foot(); T.floor(m.slab); [E-.3,E-1.3,E-.8,E-.3,WE-.4,WE-1.2,WE-.4].forEach((h,i)=>T.raw(i,h)); T.podium(); T.FX.bx(-AZ,AZ,PL,E-.4,-.4,-.02,m.black); C.wall(T.FX,-AZ,AZ,PL,E-.4,'buff',{k:.62,cols:C.RAW,holes:[[-3.6,3.6,F2+.4,F2+3.8],[-3.6,-1.3,PL+.4,F2-.5],[1.3,3.6,PL+.4,F2-.5],[-.8,.8,PL,PL+3.2]]});
  for(let z=Z0+.3;z<Z1;z+=1.5) bb(L,X0,X1,E-.35,E-.1,z-.12,z+.12,H.shade(H.pick(C.WOOD),.2)); mesh(L); C.roofframe({...RF.main,step:1.1}); T.porch({part:'frame'}); T.gable({part:'frame',share:.25}); C.badgir(...CH[0],CHT,{w:CW,d:CW,y0:PL,part:'frame',kind:'buff',k:.8}); C.badgir(...CH[1],CHT-4,{w:CW,d:CW,y0:PL,part:'frame',kind:'buff',k:.8,head:.01}); C.roofframe({...RF.wing,ax:'x',part:.4,prop:2}); scaffold(face('x',X1+.1),AZ+.5,Z1+.1,E-1.6,.4); siteboard(AX+1.1,-5.6,0);
},

// 3: stucco on the front, bare brick behind and on the wing, metal roof half laid, gable without its tiles, coloured glass on the ground floor only
build3(H){
  const {m,block,face,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), {FX}=T; T.foot(); block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.black); [0,3].forEach(i=>{ T.skin(i); }); T.win(0); [1,2,4,5,6].forEach(i=>T.raw(i,99)); C.roofframe({...RF.main,step:1.1,part:.55}); T.podium(); C.wall(FX,-AZ,AZ,PL,E-.5,'trav',{k:.7,holes:[[-3.7,3.7,F2+.35,F2+3.9],[-3.7,-1.2,PL+.3,F2-.5],[1.2,3.7,PL+.3,F2-.5],[-.8,.8,PL,PL+3.3]]}); T.porch(); T.gable({part:'frame',share:.7}); [-2.45,2.45].forEach(s=>C.orosi(FX,s,PL+2.0,2.3,3.1,{n:2}));
  T.catcher(0); C.badgir(...CH[1],CHT,{w:CW,d:CW,y0:PL,part:'frame',kind:'buff',k:.8,head:.3}); C.roofframe({...RF.wing,ax:'x',part:.7,prop:.3}); T.pile(9.4,3.4,0,C.TURQ,{n:3}); scaffold(FX,AZ+.4,Z1+.1,E-.8,.5); siteboard(AX+1.1,-5.6,0);
},

// burnt out: stucco torn, the metal roof down to charred rafters, two columns and half the round gable standing, one wind catcher snapped
destroyed1(H){
  const {m,face,block,rubble,scorch}=H, C=IR(H), T=tools(H,C), {FX}=T, HP={cols:C.HEAP}; scorch(X0,AX,Z0,WZ1); T.foot(1); T.floor(m.dark); T.podium(1);
  [s=>s<0?9.6-Math.abs(s+6)*.2:7.2-(s-4)*.35,s=>s<0?8.8:6.6-s*.2,s=>9+Math.sin(s)*.8,s=>9.6-Math.abs(s)*.2,s=>4.2+Math.sin(s*2)*.4,s=>4.5-Math.abs(s)*.25,s=>4.2].forEach((f,i)=>T.broke(i,f)); T.win(0,{burnt:1,fill:'dark'}); C.archwins(T.W[1].f,[T.P[1][0]],WW,WH,{burnt:1,fill:'dark'});
  FX.bx(-AZ,AZ,PL,F2-1,-.6,-.3,m.dark); C.brokenwall(FX,-AZ,AZ,s=>s<1?8.6-Math.abs(s+2)*.4:5.6,{kind:'trav',y0:PL,t:.4,holes:[[-3.6,-1.2,PL+.4,F2-.6],[1.2,3.6,PL+.4,F2-.6],[-.8,.8,PL,PL+3.2],[-3.4,3.4,F2+.4,F2+2.4]]}); T.porch({part:'broken'}); C.lay(()=>C.barrel(0,3.6,-AZ+.1,.8,0,{ax:'x',h:VR,kind:'trav',cols:ROOF,style:'round',ends:'tile',pattern:0,part:'broken'}),[X1-.5,PL+AH-2.6,-.2],[0,0,-.34]);
  C.brokenroof({...RF.main,y:E-1.1,h:3.6,keep:.5,drop:6}); C.badgir(...CH[0],CHT,{w:CW,d:CW,y0:PL-.1,kind:'buff',poles:0}); C.badgir(...CH[1],CHT-3,{w:CW,d:CW,y0:PL-.1,kind:'buff',part:'broken'}); C.brokenroof({...RF.wing,y:WE-1,keep:.5,drop:3}); { const f=T.W[1].f; C.teamline(f,X0+.2,X0+2.8,7.9,{h:.24,d:.16}); }
  C.sherds(X1+.3,AX+1.2,-4,5,46,{h:.9,k:.9}); T.beams(main,3,6,7); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.2,160,{ember:.08,...HP}); rubble(X1+.2,AX+.4,.6,AZ,1.8,40,HP); rubble(WX0+.4,WX1-.4,Z1,WZ1-.4,2,60,{ember:.06,...HP});
},

// low heap of stucco, brick and green sheets, a stump of the wind catcher, one column and a lump of the tiled gable
destroyed2(H){
  const {m,rubble,scorch}=H, C=IR(H), T=tools(H,C), HP={cols:[...C.HEAP,...C.soot(ROOF),...C.TRAV.map(q=>C.K(q,.85))]}; scorch(X0,AX,Z0,WZ1); T.foot(1); T.floor(m.dark); T.podium(1);
  [s=>s<-4?2.6:0,s=>1.9+Math.sin(s)*.5,s=>2.6+Math.sin(s*.9)*1.2,s=>3-Math.abs(s)*.2,s=>1.6,s=>1.5+Math.sin(s*2)*.4,s=>1.6].forEach((f,i)=>T.broke(i,f,{rough:.6,h:[]})); C.badgir(...CH[0],8.5,{w:CW,d:CW,y0:PL-.1,kind:'buff',part:'broken'}); C.bullcolumn&&T.beams({x0:X1,x1:AX+.6,z0:-4,z1:4},1.6,2.4,4,.22); T.beams(main,1.2,2.8,12);
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.6,420,HP); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.8,130,HP); C.lay(()=>C.barrel(0,1.1,-2.4,2.4,0,{ax:'x',h:2.5,kind:'trav',cols:ROOF,style:'round',ends:'tile',pattern:0}),[X1+.4,PL-.3,1.6],[.3,.1,-.55]); C.sherds(X0+1,AX+.8,Z0+1,Z1,90,{h:2.0,k:.9});
}});
}
