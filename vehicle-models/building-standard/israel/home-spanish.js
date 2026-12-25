// Old Jaffa house (il-home-spanish), 2 × 2 tiles: the Israeli counterpart of the Spanish Revival House on the same plan.
// Kept: the two-storey block behind an arched porch, the one-storey wing with one great arched window to the sun, the slim square tower on the
// sunny corner, the walled court with its gate and fountain.
// Israeli: rough honey-coloured sandstone, flat roofs at four heights used as terraces, one shallow plain white plaster dome over the hall, pointed
// arches, turquoise doors, shutters and rails, an outside stone stair, a lookout room on the tower, water heaters, bougainvillea on the court wall.
{
// ---------- shared by every state (metres) ----------
const MX0=-8, MX1=-1.5, MZ0=-6, MZ1=6.9, ME=9.6;                      // main block, roof
const WX1=7.9, WZ0=-6, WZ1=-1, WE=6.2, WC=-3.5;                       // wing toward the sun
const TX0=4.6, TX1=8.2, TZ0=-9.5, TZ1=-6.0, TL=12.6, TE=16.3, TXC=(TX0+TX1)/2, TZC=(TZ0+TZ1)/2;   // tower: floor of the lookout, roof
const LX1=1.7, LZ0=-1, LZ1=6.6, LE=4.9;                               // arched porch under a terrace
const GX=8.4, GZ=7.0, GH=1.8, GATE=[2.6,4.6];                         // court wall, gate
const SX0=-7.8, SX1=-2.0, SZ1=8.6, SN=11, SY=5.0;                     // outside stair: landing end, foot, front, steps, height
const DOM=[-4.75,3.2,2.75], FN=[4.9,4.6], UP=[.2,2.8,5.3], UY=6.0;    // dome, fountain, upper arched windows and their sill
const KUR=[[222,172,102],[208,158,90],[232,188,120],[194,144,80],[214,166,108],[226,180,96]], KP=[[238,210,156],[230,200,146]], TURQ=[52,162,152], PLAS=[[226,214,190],[218,206,180],[232,222,200]], CHAR=[[54,44,38],[66,52,42],[40,35,32]];
const STN={cols:KUR,k:.62,rough:.14}, main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, wing={x0:MX1,x1:WX1,z0:WZ0,z1:WZ1}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, porch={x0:MX1,x1:LX1,z0:LZ0,z1:LZ1};
const roofs=()=>{ const f={kind:'flat',cols:KUR,cap:KP[0],deck:PLAS,t:1.4,over:.12}; return { main:{...f,...main,y:ME,p:.85,bh:.3}, wing:{...f,...wing,y:WE,p:.45,band:0}, porch:{...f,...porch,y:LE+.3,p:.3,band:0}, tow:{...f,...tow,y:TE,p:.7,bh:.28} }; };

const tools=(H,C)=>{ const {bb,bx,bg,at,cy,shade,pick,mesh,face,m,PI,GEO,add}=H,{flip}=C, GB=C.BLOCK.map(q=>C.K(q,1.5));
  const F={x:face('x',MX1),z:face('z',MZ1),b:flip(face('x',MX0)),n:flip(face('z',MZ0)),wx:face('x',WX1),wz:face('z',WZ1),wn:flip(face('z',WZ0)),tx:face('x',TX1),tz:face('z',TZ1),tb:flip(face('x',TX0)),tn:flip(face('z',TZ0))};
  const ax=UP.map(z=>[z,UY]), az=[[-3.4,UY]], zw=[[-5.9,2.7],[-3.3,2.7]], bw=C.grid([-3.4,.4,4.2],[2.9,7.1]), nw=C.grid([-4.75],[2.9,7.1]), gt=[[WC,1.0]], tw=[[TZC,3.0],[TZC,8.6]], tv=[[TXC,9.2]], sd=[[-6.7,SY]], ww=[[5.6,2.9]];
  const top2=c=>[[c-.72,TL+.55],[c+.72,TL+.55]];
  // walls: face, ends, foot, top, holes
  const W=[[F.x,MZ0,MZ1,0,ME,[...C.archholes(ax,1.05,2.3),[LZ0,LZ1,0,LE+.2],[WZ0,WZ1,0,WE]]],[F.z,MX0,MX1,0,ME,[...C.archholes(az,1.05,2.3),...C.archholes(sd,1.15,2.5)]],[F.b,MZ0,MZ1,0,ME,C.holes(bw,1.0,1.9)],[F.n,MX0,MX1,0,ME,C.holes(nw,1.0,1.9)],
    [F.wx,WZ0,WZ1,0,WE,C.archholes(gt,2.9,4.4)],[F.wz,LX1-.1,WX1,0,WE,[...C.holes(ww,1.0,1.9),...C.archholes([[3.3,.2]],1.2,2.7)]],[F.wn,MX1,TX0,0,WE,C.holes([[1.4,3.0]],1.0,1.9)],
    [F.tx,TZ0,TZ1,0,TE,[...C.holes(tw,.9,1.7),...C.archholes(top2(TZC),1.0,2.5)]],[F.tz,TX0,TX1,WE,TE,[...C.holes(tv,.9,1.7),...C.archholes(top2(TXC),1.0,2.5)]],[F.tb,TZ0,TZ1,0,TE,C.archholes(top2(TZC),1.0,2.5)],[F.tn,TX0,TX1,0,TE,C.archholes(top2(TXC),1.0,2.5)]];
  const stone=(i,o={},y1)=>{ const [f,a,b,c,d,h]=W[i]; C.wall(f,a,b,c,y1??d,'stone',{...STN,holes:h,...o}); };
  const grey=(i,h,{mt=m.black,y0,...o}={})=>{ const [f,a,b,c0,,hs]=W[i],c=y0??c0; f.bx(a+.05,b-.05,c,h-.04,-.34,-.01,mt); C.wall(f,a,b,c,h,GB,{len:.85,h:.42,d1:.05,gap:.05,holes:hs,...o}); };
  const back=(i,h)=>{ const [f,a,b,c]=W[i]; f.bx(a+.05,b-.05,c,h,-.4,-.01,m.black); };
  const arches=(f,P,w,h,o={})=>C.archwins(f,P,w,h,{style:'point',cols:KUR,ring:KP,q:TURQ,rw:.26,rd:.28,sill:1,key:0,...o});
  // outside stair along the +Z wall, solid stone under it, parapet of the landing
  const stair=(cols=KUR,o={})=>{ const L=[],n=o.n??SN,e=(SX1-SX0-1.7)/SN,z0=MZ1,h=SY/SN; for(let k=0;k<n;k++) bb(L,SX1-(k+1)*e,SX1-k*e-.02,k*h,(k+1)*h,z0,SZ1,shade(pick(o.top||KP),.1)); bx(SX0+.02,SX1-SN*e,0,n<SN?n*h:SY-.12,z0,SZ1-.03,m.slab); if(n===SN) for(let i=0;i<2;i++) bb(L,SX0+i*.85,SX0+i*.85+.84,SY-.12,SY,z0,SZ1+.02,shade((o.top||KP)[i],.08)); mesh(L); const f=face('z',SZ1),tp=s=>Math.min(n*h,s<SX1-SN*e?SY:(SX1-s)/e*h+.12); C.wall(f,SX0,SX1,0,SY,'stone',{...STN,cols,len:.8,h:.42,top:tp}); C.wall(flip(face('x',SX0)),z0,SZ1,0,Math.min(n*h,SY),'stone',{...STN,cols}); return {e,h}; };
  const gate=(cols=KUR)=>{ const f=face('x',GX),L=[],c=(GATE[0]+GATE[1])/2; bx(GX-.45,GX-.05,0,3.2,GATE[0]-.75,GATE[1]+.75,m.dark); C.wall(f,GATE[0]-.8,GATE[1]+.8,0,3.3,'stone',{...STN,cols,holes:[[GATE[0]+.2,GATE[1]-.2,0,2.65]]}); C.wall(flip(face('x',GX-.5)),GATE[0]-.8,GATE[1]+.8,0,3.3,'stone',{...STN,cols}); [face('z',GATE[1]+.8),flip(face('z',GATE[0]-.8))].forEach(g=>C.wall(g,GX-.5,GX,0,3.3,'stone',{...STN,cols})); bb(L,GX-.62,GX+.12,3.3,3.5,GATE[0]-.92,GATE[1]+.92,shade(KP[0],.06)); mesh(L); C.archwins(f,[[c,0]],1.55,2.6,{style:'point',cols,ring:KP,glass:0,rw:.26,rd:.26,sill:0,key:0}); };
  const court=(h=GH,cols=KUR,cap=1)=>{ const L=[],f=face('x',GX),g=face('z',GZ),seg=(fr,a,b)=>{ fr.bx(a,b,0,h-.02,-.42,-.02,m.dark); C.wall(fr,a,b,0,h,'stone',{...STN,cols}); if(cap) for(let s=a;s<b-.1;s+=(b-a)/Math.round((b-a)/1.1)) fr.bb(L,s+.01,s+(b-a)/Math.round((b-a)/1.1)-.01,h,h+.16,-.5,.12,shade(KP[1],.08)); }; seg(f,WZ1,GATE[0]-.8); seg(f,GATE[1]+.8,GZ); seg(g,LX1-.2,GX); if(L.length) mesh(L); };
  const floor=(cols=PLAS)=>{ const L=[]; bx(MX1,GX-.1,0,.12,WZ1,GZ-.1,m.slab); C.paving(L,{x0:MX1,x1:GX-.3,z0:WZ1,z1:GZ-.3},.1,.2,{t:1.0,cols}); mesh(L); };
  const fountain=(k=1,cols=KP)=>{ const [x,z]=FN,L=[]; for(let j=0;j<(k?2:1);j++) for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI; L.push([at(GEO(1.0,.36,.26),x+Math.cos(a)*1.1,.36+j*.37,z+Math.sin(a)*1.1,0,PI/2-a,0),shade(pick(cols),.12)]); } add(cy(1.02,1.02,.5,8),m.black,x,.42,z); if(k){ add(cy(1.0,1.0,.05,8),m.signG,x,.72,z); [[.26,.3,1.3],[.52,1.3,1.46],[.16,1.46,1.8]].forEach(([r,a,b])=>L.push([at(cy(r*.92,r,b-a,8),x,(a+b)/2,z),shade(cols[0],.07)])); } mesh(L); };
  const core=()=>{ bx(MX0+.03,MX1-.03,0,ME,MZ0+.03,MZ1-.03,m.black); bx(MX1-.1,WX1-.03,0,WE,WZ0+.03,WZ1-.03,m.black); bx(TX0+.03,TX1-.03,0,TE,TZ0+.03,TZ1+.03,m.black); };
  return {F,W,GB,ax,az,zw,bw,nw,gt,tw,tv,sd,ww,top2,stone,grey,back,arches,stair,gate,court,floor,fountain,core}; };

registerBuilding({ id:'il-home-spanish', name:'Old Jaffa House', role:'Rough sandstone house with terraces, pointed arches, turquoise doors and a small dome · 2 × 2 tiles', dist:54, ty:6.4, seed:93,

build(H){
  const {m,bb,shade,pick,face,mesh,bush}=H, C=IL(H), RF=roofs(), T=tools(H,C), {F}=T, L=[], Q=[], LT=[255,222,150], wo={style:'stone',k:.55,q:KP[0],shut:TURQ,nx:2,ny:2,warm:.2};
  T.core(); T.floor(); for(let i=0;i<T.W.length;i++) T.stone(i); [[MX1,MZ1,1,1,LE+.8,ME-.1],[MX0,MZ1,-1,1,.1,ME-.1],[TX1,TZ1,1,1,WE+.6,TE-.1],[TX1,TZ0,1,-1,.1,TE-.1],[TX0,TZ1,-1,1,WE+.6,TE-.1],[WX1,WZ1,1,1,.1,WE-.1]].forEach(([x,z,i,j,a,b])=>C.quoins(x,z,a,b,i,j,{q:KP[1],h:.6,l:.8}));
  // ---------- main house: pointed windows over the terrace, outside stair to its own door, roof with dome and heaters ----------
  T.arches(F.x,T.ax,1.05,2.3,{warm:.3}); T.arches(F.z,T.az,1.05,2.3); C.windows(F.b,T.bw,1.0,1.9,wo); C.windows(F.n,T.nw,1.0,1.9,wo); { const {e,h}=T.stair(); T.arches(F.z,T.sd,1.15,2.5,{glass:0,sill:0}); for(let i=0;i<4;i++) F.z.bb(L,-7.24+i*.27,-6.99+i*.27,SY,SY+2.0,.05,.16,shade(TURQ,.12)); const g=[]; for(let k=0;k<SN;k++) if(k%2) H.bb(g,SX1-(k+1)*e+.1,SX1-(k+1)*e+.17,(k+1)*h,(k+1)*h+.95,SZ1-.14,SZ1-.07,TURQ); H.mesh([...g,[H.bg([SX1-.2,1.1,SZ1-.1],[SX0+1.7,SY+.98,SZ1-.1],.05,.05,5),TURQ]]); C.ironrail(face('z',SZ1-.1),SX0+.05,SX0+1.7,SY,{h:.95,q:TURQ,step:.3}); }
  { const y=C.seamroof(RF.main).top; C.dome(DOM[0],DOM[1],y-.1,DOM[2],{h:1.65,drum:.5}); C.solar(-3.2,-3.0,y,{n:3,k:1.0,step:1.85}); C.coolers(-6.6,-4.4,y,{n:1,k:.85}); }
  // ---------- porch: three pointed arches carrying a terrace with a turquoise rail ----------
  C.arcade(F.x,LZ0,LZ1,3,.2,LE-.1,{d:LX1-MX1-.12,pier:.62,ah:LE-1.0,style:'point',cols:KUR,ring:KP,back:'glass',warm:.45}); C.wall(face('z',LZ1),MX1,LX1-.1,.1,LE+.1,'stone',STN); C.seamroof(RF.porch); C.ironrail(face('x',LX1-.05),LZ0+.2,LZ1-.05,LE+.7,{h:.8,q:TURQ,step:.3}); C.ironrail(face('z',LZ1-.05),MX1+.1,LX1-.05,LE+.7,{h:.8,q:TURQ,step:.3});
  // ---------- wing: the great pointed window, terrace with a pergola and one heater ----------
  T.arches(F.wx,T.gt,2.9,4.4,{nx:4,ny:3,warm:.3,rw:.4,rd:.36}); C.windows(F.wz,T.ww,1.0,1.9,wo); T.arches(F.wz,[[3.3,.2]],1.2,2.7,{glass:0,sill:0}); for(let i=0;i<4;i++) F.wz.bb(L,2.76+i*.27,3.01+i*.27,.2,2.2,.05,.16,shade(TURQ,.12)); C.windows(F.wn,[[1.4,3.0]],1.0,1.9,wo); { const y=C.seamroof(RF.wing).top; C.pergola(3.5,7.0,-5.4,-1.7,y,2.35,{ax:'x',q:[214,196,160],vine:1,step:.7}); C.ironrail(face('x',WX1),WZ0+.1,WZ1-.05,y+.45,{h:.65,q:TURQ,step:.3}); C.ironrail(face('z',WZ1),LX1,WX1,y+.45,{h:.65,q:TURQ,step:.3}); C.planter(.4,-2.2,{kind:'box',y,w:.9,h:.6,cols:KP,round:1}); }
  // ---------- square tower with a lookout room under a flat roof ----------
  C.windows(F.tx,T.tw,.9,1.7,wo); C.windows(F.tz,T.tv,.9,1.7,wo); [[F.tx,TZ0,TZ1,TZC],[F.tz,TX0,TX1,TXC],[F.tb,TZ0,TZ1,TZC],[F.tn,TX0,TX1,TXC]].forEach(([f,a,b,c],i)=>{ T.arches(f,T.top2(c),1.0,2.5,{warm:.5}); C.stringcourse(f,a,b,TL+.1,{h:.26,d:.3,q:KP[0]}); if(i<2) C.ironrail(f,c-1.35,c+1.35,TL+.24,{h:.8,d:.42,q:TURQ,step:.3}); }); { const y=C.seamroof(RF.tow).top; C.solar(TXC+.1,TZC,y,{n:1,k:1.05}); }
  // ---------- court: stone wall, gate, fountain, bougainvillea ----------
  T.court(); T.gate(); { const f=face('x',GX),c=(GATE[0]+GATE[1])/2; for(let i=0;i<6;i++) f.bb(L,c-.72+i*.24+.01,c-.72+(i+1)*.24-.01,.05,1.95+(i>0&&i<5?.25:0),.05,.17,shade(TURQ,.12)); [.6,1.6].forEach(y=>f.bb(L,c-.7,c+.7,y,y+.1,.17,.23,[60,64,60])); } T.fountain(); bb(Q,GX+.1,GX+.32,2.7,3.05,GATE[0]-.45,GATE[0]-.23,LT);
  C.bougain(face('z',GZ),GX-2.0,GX+.1,0,GH+.8,{d:.45}); C.bougain(face('x',GX),GZ-1.1,GZ+.2,0,GH+.8,{d:.4}); { const G=[]; [[3.0,6.2],[7.4,.0],[2.6,-.2]].forEach(([x,z])=>bush(G,x,.2,z,.6,.9,.5,6)); mesh(G,m.leaf); } mesh(L); mesh(Q,m.sign);
},

// 1: stone footings, cast floors, the first rough courses, the start of the stair and court wall, blocks of sandstone on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,siteboard}=H, C=IL(H), T=tools(H,C), L=[], s=(i,h)=>{ const [f,a,b,c]=T.W[i]; if(c) return; f.bx(a+.05,b-.05,0,h-.05,-.42,-.01,m.slab); T.stone(i,{holes:[]},h); };
  T.floor(C.BETON); C.paving(L,main,.1,.35,{t:1.6,cols:C.BETON}); C.paving(L,wing,.1,.35,{t:1.6,cols:C.BETON}); C.paving(L,tow,.1,.35,{t:1.6,cols:C.BETON}); s(2,1.8); s(3,1.8); s(1,.9); s(4,.9); s(6,.9); s(7,1.8); s(9,2.7); s(10,2.7); T.F.x.bx(LZ0,MZ1,0,.75,-.42,-.01,m.slab); C.wall(T.F.x,LZ0,MZ1,0,.8,'stone',STN); T.F.wz.bx(MX1,WX1,0,.75,-.42,-.01,m.slab); C.wall(T.F.wz,MX1,WX1,0,.8,'stone',STN); T.stair(KUR,{n:3}); T.court(.55,KUR,0); T.fountain(0);
  for(const z of [LZ0+.4,1.5,4.0,LZ1-.4]) bb(L,LX1-.65,LX1,.1,.95,z-.31,z+.31,shade(pick(KUR),.1)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) if(k<2||i<2) bb(L,3.6+j*1.0,4.55+j*1.0,.2+k*.45,.62+k*.45,.4+i*1.05,1.4+i*1.05,shade(pick(KUR),.14)); for(let k=0;k<2;k++) for(let i=0;i<7;i++) bb(L,-5+i*.2,-4.92+i*.2,.36+k*.14,.45+k*.14,-3.6,2.4,shade(C.REBAR,.3)); mesh(L); siteboard(6.9,5.4,.2);
},

// 2: stone to the first floor with the arches in, grey blocks and posts above, slabs being cast, ribs of the dome, tower half up in its scaffold
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,siteboard,scaffold}=H, C=IL(H), RF=roofs(), T=tools(H,C), L=[], c=()=>shade(pick(C.BETON),.1);
  T.floor(C.BETON); [0,1,2,3].forEach(i=>{ T.back(i,LE); T.stone(i,{},LE); }); C.paving(L,main,LE-.05,LE+.3,{t:2,cols:C.BETON}); [1,2,3].forEach(i=>T.grey(i,LE+2.0,{y0:LE+.3})); for(const x of [MX0+.2,MX1-.2]) for(const z of [MZ0+.2,-1.8,2.6,MZ1-.2]) bb(L,x-.19,x+.19,LE+.3,ME-.4,z-.19,z+.19,c()); [4,5,6].forEach(i=>T.grey(i,WE-.4)); C.roofframe({...RF.wing,ax:'x',part:.4,prop:2.6}); C.roofframe({...RF.main,ax:'z',part:.45,prop:2.8});
  C.dome(DOM[0],DOM[1],ME+.05,DOM[2],{h:1.65,drum:.4,part:'frame'}); C.arcade(T.F.x,LZ0,LZ1,3,.2,LE-.1,{d:LX1-MX1-.12,pier:.62,ah:LE-1.0,style:'point',cols:KUR,ring:KP,back:'dark'}); C.paving(L,porch,LE+.02,LE+.3,{t:1.5,cols:C.BETON}); T.stair(KUR,{n:SN}); T.arches(T.F.wx,T.gt,2.9,4.4,{glass:0,rw:.4,rd:.36});
  bx(TX0+.3,TX1-.3,0,8.6,TZ0+.3,TZ1-.3,m.black); [7,9,10].forEach(i=>{ T.back(i,6.9); T.stone(i,{},7.0); T.grey(i,9.2,{y0:7.0}); }); T.grey(8,8.6); C.cframe({...tow,x0:TX0+.1,x1:TX1-.1,z0:TZ0+.1,z1:TZ1-.1},[TL],{y0:8.4,nx:1,nz:1,w:.4,slabs:1,props:0}); T.court(1.1,KUR,0); T.fountain(0); mesh(L); scaffold(face('x',TX1),TZ0+.1,TZ1-.1,TL-1.6,-.72); siteboard(6.9,5.4,.2);
},

// 3: stone everywhere but on the lookout, dome plastered half white, terraces bare, no doors, shutters or rails yet
build3(H){
  const {m,bb,shade,pick,mesh,face,siteboard,scaffold}=H, C=IL(H), RF=roofs(), T=tools(H,C), {F}=T, L=[];
  T.core(); T.floor(); [0,1,2,3,4,5,6].forEach(i=>T.stone(i)); [7,8,9,10].forEach(i=>{ T.stone(i,{},TL); T.grey(i,TE-.1,{y0:TL}); }); T.arches(F.x,T.ax,1.05,2.3,{glass:0}); T.arches(F.z,[...T.az],1.05,2.3,{glass:0}); T.arches(F.z,T.sd,1.15,2.5,{glass:0,sill:0}); T.arches(F.wx,T.gt,2.9,4.4,{glass:0,rw:.4,rd:.36}); T.stair();
  C.roofframe({...RF.main,ax:'z',part:.99}); C.dome(DOM[0],DOM[1],ME+.05,DOM[2],{h:1.65,drum:.5,cols:C.BETON}); C.roofframe({...RF.wing,ax:'x',part:.6,prop:.3}); C.roofframe({...RF.tow,part:.4,prop:.3}); C.arcade(F.x,LZ0,LZ1,3,.2,LE-.1,{d:LX1-MX1-.12,pier:.62,ah:LE-1.0,style:'point',cols:KUR,ring:KP,back:'dark'}); C.wall(face('z',LZ1),MX1,LX1-.1,.1,LE+.1,'stone',STN); C.roofframe({...RF.porch,part:.5,prop:.3}); T.court(1.4,KUR,0); T.fountain(0);
  for(let i=0;i<5;i++) bb(L,3.4,4.4,.2+i*.13,.31+i*.13,2.4,4.4,shade(TURQ,.12)); mesh(L); scaffold(face('x',TX1),TZ0+.1,TZ1-.1,TE-1.4,-.72); siteboard(6.9,5.4,.2);
},

// burnt out: sooty sandstone with its arches standing, roofs fallen in, the dome cracked open, the top of the tower lying across the wing
destroyed1(H){
  const {m,bb,bx,bg,mesh,shade,pick,face,rubble,scorch,at,GEO,root,group}=H, C=IL(H), RF=roofs(), T=tools(H,C), {F,W}=T, L=[], BS=C.soot(KUR), RG=[[166,142,102],[142,120,86]], o={kind:'stone',cols:BS,rough:.8}, HEAP={cols:[...BS,...C.soot(PLAS),[60,48,40]]};
  scorch(MX0,GX+.2,TZ0,SZ1); T.floor([[122,112,94],[108,98,82]]); bx(MX0,MX1,0,.4,MZ0,MZ1,m.dark); bx(MX1,WX1,0,.4,WZ0,WZ1,m.dark); const tp=[s=>s<-1?8.6:9.2-Math.abs(s-2)*.3,s=>8.4-Math.abs(s+5.5)*.4,s=>8+Math.sin(s)*.7,s=>8.8,s=>6-Math.abs(s-WC)*.35,s=>s<4?5.4:4.2,s=>4.6,s=>11.2+(s-TZ0)*-.8,s=>9.4+(s-TX0)*.2,s=>10.6,s=>11.6]; W.forEach(([f,a,b,c,,h],i)=>C.brokenwall(f,a,b,tp[i],{...o,y0:c,holes:h}));
  const ar=(f,P,w,h,k={})=>T.arches(f,P,w,h,{glass:0,cols:BS,ring:RG,sill:0,...k}); ar(F.x,T.ax.slice(0,2),1.05,2.3); ar(F.z,T.sd,1.15,2.5); ar(F.wx,T.gt,2.9,4.4,{rw:.4,rd:.36}); C.shutters(F.tx,[[TZC,3.0]],.9,1.7,[44,104,98],{t:.18});
  C.brokenroof({...RF.main,y:ME-1.2,keep:.45,drop:7,p:.6}); C.dome(DOM[0]-.2,DOM[1],ME-1.0,DOM[2],{h:1.65,drum:.4,part:'broken'}); C.brokenroof({...RF.wing,y:WE-1.1,keep:.4,drop:4}); C.solar(-3.2,-3.4,ME-1.1,{n:2,k:1.0,burnt:1}); C.arcade(F.x,LZ0,LZ1-2.4,2,.2,LE-.3,{d:LX1-MX1-.12,pier:.62,ah:LE-1.0,style:'point',cols:BS,ring:RG,back:'dark'}); C.brokenwall(face('z',LZ1),MX1,LX1,s=>3.6-(s-MX1)*.5,o); T.stair(BS,{top:RG}); T.court(1.3,BS,0); T.gate(BS); T.fountain(0,RG); C.paving(L,{x0:MX1,x1:LX1,z0:LZ0,z1:LZ1-2.3},LE-.12,LE+.06,{t:1.1,cols:BS}); C.paving(L,{x0:SX0,x1:SX0+1.7,z0:MZ1,z1:SZ1},SY-.02,SY+.05,{t:.9,cols:BS});
  // the lookout room, broken off and lying on its side over the wing
  { const n0=root.children.length; [[2,TZC-TZ0],[-2,TZC-TZ0]].forEach(()=>0); const ow={x0:-1.8,x1:1.8,z0:-1.75,z1:1.75}; const fx=face('x',1.8),fz=face('z',1.75); C.brokenwall(fx,-1.75,1.75,s=>3.4,{...o,holes:C.archholes([[-.72,.4],[.72,.4]],1.0,2.4)}); C.brokenwall(fz,-1.8,1.8,s=>3.2,{...o,holes:C.archholes([[-.72,.4],[.72,.4]],1.0,2.4)}); C.brokenwall(C.flip(face('z',-1.75)),-1.8,1.8,s=>2.4,o); ar(fx,[[-.72,.4],[.72,.4]],1.0,2.4); C.solid(ow,3.2,3.4,m.dark,.0); { const D=[]; C.paving(D,ow,3.4,3.56,{g:.12,t:1.0,cols:C.soot(PLAS)}); mesh(D); } C.teamband({...ow,x1:0,x0:-1.8},3.3,{h:.26,g:.12,on:s=>s.side==='z+'}); const K=root.children.slice(n0),g=group(4.4,WE+.6,-3.4); K.forEach(k=>g.add(k)); g.rotation.set(.25,.3,-1.15); }
  bb(L,TX0+.3,TX1-.3,WE,WE+.3,TZ0+.3,TZ1-.3,shade(C.BLOCK[1],.1)); mesh(L); rubble(MX0+.5,MX1-.4,MZ0+.5,MZ1-.4,3.2,150,{ember:.08,...HEAP}); rubble(MX1+.2,WX1-.4,WZ0+.4,WZ1-.3,2.4,90,{ember:.06,...HEAP}); rubble(2.0,GX-.6,LZ0+.2,3.4,1.0,34,HEAP);
},

// low heap of sandstone and white plaster, one pointed arch still up, the foot of the stair and tower, court wall stubs
destroyed2(H){
  const {m,bx,bg,mesh,shade,pick,face,rubble,scorch,R,J}=H, C=IL(H), T=tools(H,C), {F,W}=T, L=[], BS=C.soot(KUR), HEAP={cols:[...BS,...KUR.map(q=>C.K(q,.85)),...PLAS.map(q=>C.K(q,.85)),[60,48,40]]}, o={kind:'stone',cols:BS,rough:.7};
  scorch(MX0,GX+.2,TZ0,SZ1); T.floor([[112,102,86],[100,92,78]]); bx(MX0,MX1,0,.5,MZ0,MZ1,m.dark); bx(MX1,WX1,0,.5,WZ0,WZ1,m.dark); [s=>1.4,s=>1.9,s=>2.2+Math.sin(s)*.4,s=>2.6,s=>s<-4?2.2:1.2,s=>1.1,s=>1.6,s=>3.6-(s-TZ0)*.4,null,s=>3.4,s=>3.8].forEach((f,i)=>f&&C.brokenwall(W[i][0],W[i][1],W[i][2],f,{...o,holes:[]})); C.arcade(F.x,LZ0,1.6,1,.2,4.0,{d:1.2,pier:.6,ah:3.5,style:'point',cols:BS,ring:[[166,142,102],[142,120,86]],back:'dark'}); T.stair(BS,{n:4,top:[[150,130,96],[132,112,82]]}); T.court(.7,BS,0); T.fountain(0,[[150,130,96],[132,112,82]]); C.paving(L,{x0:MX1,x1:LX1-1.9,z0:LZ0,z1:1.6},4.15,4.3,{t:1.0,cols:BS}); C.paving(L,{x0:SX0,x1:SX0+2,z0:MZ1,z1:SZ1},4*SY/SN,4*SY/SN+.1,{t:.9,cols:BS});
  for(let i=0;i<12;i++){ const x=-7+R()*12,z=-5+R()*(x<-2?11:3.5),a=R()*3.14; L.push([bg([x-Math.cos(a),1.0,z-Math.sin(a)*.6],[x+Math.cos(a),1.4+R(),z+Math.sin(a)*.6],.1,.1,4),shade(pick(CHAR),.25)]); }
  mesh(L); rubble(MX0+.2,MX1-.2,MZ0+.2,MZ1-.2,3.2,260,HEAP); rubble(MX1,WX1-.2,WZ0+.2,WZ1-.2,2.4,140,HEAP); rubble(TX0,TX1-.2,TZ0+.2,TZ1,2.6,50,HEAP);
}});
}
