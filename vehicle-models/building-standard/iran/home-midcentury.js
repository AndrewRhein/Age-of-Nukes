// 1960s Tehran villa (ir-home-midcentury), 2 × 2 tiles: the Iranian counterpart of the Mid-Century Modern House on the same plan.
// Kept: the long, low, spread-out plan, the main block with its glass wall to the sun, the tall slab that stands up through the roof at the end as the
// tallest part, the flat-roofed bedroom wing, the open carport on slim posts.
// Iranian: fine buff brick with turquoise panels under the windows, a butterfly of thin pointed concrete shells over the terrace, a slab covered in one big
// star tile mural, a round porthole, a balcony with a turquoise lattice, evaporative cooler and water tank on the roof, a small star pool.
{
// ---------- shared by every state (metres) ----------
const X0=-6, X1=4, Z0=-8, Z1=3.6, FL=.4, F2=3.7, E=7.0;                       // main block, floors, roof
const WX1=-.8, WZ1=11.0, TX1=5.4, TY=3.5;                                    // bedroom wing, shells over the carport beside it: edge, springing
const SX=[-2.2,6.4], SZ=[-9.4,-8.1], ST=11.6;                                // mural slab: from, to, top
const BAL=[-7.6,-.2], BD=1.5, PX=1.4, PORT=[1.75,5.3,1.9];                    // balcony, porthole: s, y, diameter
const COL=[[5.0,4.4],[5.0,7.35],[5.0,10.5],[-.2,10.5]], PL=[5.0,8.0,.2,3.2];  // posts, pool
const main={x0:X0,x1:X1,z0:Z0,z1:Z1}, wing={x0:X0,x1:WX1,z0:Z1,z1:WZ1}, slab={x0:SX[0],x1:SX[1],z0:SZ[0],z1:SZ[1]};
const RF={ main:{kind:'flat',...main,y:E,over:.55,p:.5,bh:.24,t:1.5,colsT:1}, wing:{kind:'flat',...wing,y:TY,over:.3,p:.5,bh:.22,t:1.4} };
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,block,mesh,bb,at,cy,shade,pick,glaze}=H,{flip}=C, FX=face('x',X1), FZ=face('z',Z1), WX=face('x',WX1), WZ=face('z',WZ1), SF=face('x',SX[1]), SB=face('z',SZ[1]), SN=flip(face('z',SZ[0]));
  // long windows [s0,s1,y0,y1] with a turquoise panel under them
  const G=[[[-7.4,-3.4,F2+.05,F2+2.6],[-2.7,-.3,F2+.05,F2+2.6],[-7.4,-1.8,FL+.05,FL+2.7]],[[-5.4,.2,F2+1.0,F2+2.6]],[[-6.8,-1,F2+1.1,F2+2.6],[-6.8,.4,1.7,3.0]],[],[[-5.2,-1.6,1.3,2.8]],[[5.2,9.6,1.5,2.8]],[]];
  const hs=i=>G[i].map(([a,b,c,d])=>[a,b,i===1||i===4?c-.85:c,d]);
  const W=[{f:FX,a:Z0,b:Z1,c:FL,d:E,kind:'buff',h:[...hs(0),[.0,1.3,FL,FL+2.7],[PORT[0]-.85,PORT[0]+.85,PORT[1]-.85,PORT[1]+.85]]},{f:FZ,a:X0,b:X1,c:FL,d:E,kind:'buff',h:[...hs(1),[X0,WX1,0,TY]]},{f:flip(face('x',X0)),a:Z0,b:Z1,c:FL,d:E,kind:'buff',h:hs(2)},{f:flip(face('z',Z0)),a:X0,b:X1,c:FL,d:E,kind:'buff',h:[]},
    {f:WZ,a:X0,b:WX1,c:FL,d:TY,kind:'buff',h:hs(4)},{f:flip(face('x',X0)),a:Z1,b:WZ1,c:FL,d:TY,kind:'buff',h:hs(5)},{f:WX,a:Z1,b:WZ1,c:FL,d:TY,kind:'buff',h:[[8.2,9.6,FL,2.9]]}];
  const T=home(H,C,W), CR=C.CREAM[0];
  const frames=(i,o={})=>{ const L=[],Tq=[]; G[i].forEach(([a,b,c,d])=>{ const f=W[i].f,n=Math.max(2,Math.round((b-a)/1.15)),e=(b-a)/n; f.bx(a,b,c-(i===1||i===4?.85:0),d,-.1,.02,m.black); if(!o.dark) glaze(f,a,b,c,d,n,d-c>2?2:1,{warm:.16,fr:0,d:.05}); if(i===1||i===4) for(let k=0;k<n;k++) f.bb(Tq,a+k*e+.05,a+(k+1)*e-.05,c-.8,c-.06,.03,.14,shade(pick(C.TURQ),.12)); for(let k=0;k<=n;k++) f.bb(L,a+k*e-.05,a+k*e+.05,c-(i===1||i===4?.85:0),d,0,.2,CR); [c,d].forEach(y=>f.bb(L,a-.08,b+.08,y-.07,y+.07,0,.26,CR)); }); if(Tq.length) mesh(Tq,C.TM()); if(L.length) mesh(L); };
  const floor=(burnt=0)=>{ const L=[],o={x0:X0-.25,x1:TX1+.25,z0:Z0-.2,z1:WZ1+.25}; block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,0,FL-.08,burnt?m.dark:m.slab); C.paving(L,o,FL-.1,FL,{t:1.4,cols:burnt?C.soot(C.TRAV):C.TRAV}); mesh(L); };
  const core=()=>{ block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); block(X0+.1,WX1-.02,Z1-.1,WZ1-.02,0,TY,m.black); };
  // the slab: brick back and edges, the sunny edge and the inner face covered with star tiles
  const mural=(h=ST,o={})=>{ const k=o.tiled??1; block(SX[0]+.05,SX[1]-.05,SZ[0]+.05,SZ[1]-.05,0,h-.05,m.black); C.wall(SF,SZ[0],SZ[1],0,h,k?'trav':'buff',{k:k?.8:.62,cols:k?undefined:C.RAW}); C.wall(SN,SX[0],SX[1],0,h,'buff',{k:.62,glaze:k?5:0,cols:k?C.BUFF:C.RAW}); C.wall(flip(face('x',SX[0])),SZ[0],SZ[1],0,h,'buff',{k:.62}); if(k<1){ C.wall(SB,SX[0],SX[1],0,h,'buff',{k:.62,cols:C.RAW,holes:[[SX[0],X1,0,E]]}); } if(k){ SB.bx(X1,SX[1],0,h*k,0,.06,m.black); SB.bx(SX[0],X1,E,h*k,0,.06,m.black); C.tile(SB,X1+.1,SX[1]-.15,FL,Math.min(h*k,E+.4),{d0:.06,pat:'star',size:2.2}); if(h*k>E+.6) C.tile(SB,SX[0]+.15,SX[1]-.15,E+.4,h*k-.2,{d0:.06,pat:'star',size:2.05}); }
    const L=[]; if(k>=1){ for(let i=0;i<6;i++) bb(L,SX[0]-.15+i*(SX[1]-SX[0]+.3)/6+.01,SX[0]-.15+(i+1)*(SX[1]-SX[0]+.3)/6-.01,h,h+.28,SZ[0]-.18,SZ[1]+.24,shade(C.CREAM[1],.05)); mesh(L); C.teamline(SF,SZ[0],SZ[1],h-.5,{h:.24}); } };
  // thin pointed shells over the carport on slim posts
  const shells=(o={})=>C.barrel(WX1+.1,TX1,Z1+.15,WZ1,TY,{ax:'x',n:3,h:1.35,kind:'trav',pattern:0,ends:'tile',ov:.3,k:.75,...o});
  const posts=(h=TY,q=C.CREAM)=>{ const L=[]; COL.forEach(([x,z])=>{ L.push([at(cy(.15,.15,h-FL,8),x,(h+FL)/2,z),shade(q[0],.05)]); bb(L,x-.26,x+.26,FL,FL+.2,z-.26,z+.26,C.TRAV[1]); }); mesh(L); };
  const beam=()=>{ const L=[]; bb(L,TX1-.35,TX1+.05,TY-.28,TY+.02,Z1+.05,WZ1+.05,C.CREAM[1]); bb(L,WX1,TX1,TY-.28,TY+.02,WZ1-.35,WZ1+.05,C.CREAM[1]); mesh(L); };
  const balcony=(rail=1,burnt=0)=>{ const L=[],[a,b]=BAL,n=6,q=burnt?C.soot(C.TRAV):C.TRAV,F=face('x',X1+BD); for(let i=0;i<n;i++) bb(L,X1,X1+BD+.1,F2-.28,F2,a+(b-a)*i/n+.01,a+(b-a)*(i+1)/n-.01,shade(pick(q),.05)); if(rail){ [[F,a,b],[face('z',b),X1,X1+BD]].forEach(([f,p,r])=>{ C.gereh(L,f,p+.05,r-.05,F2+.08,F2+.95,{size:.75,q:C.TURQ,d0:-.1,t:.1,dd:.12}); f.bb(L,p,r,F2+.95,F2+1.12,-.16,.1,shade(C.CREAM[0],.05)); }); } mesh(L); if(rail) C.teamline(face('x',X1+BD+.1),a,b,F2-.14,{h:.2,d:.05}); };
  return {...T,W,G,FX,FZ,WX,WZ,SB,frames,floor,core,mural,shells,posts,beam,balcony}; };

registerBuilding({ id:'ir-home-midcentury', name:'Tehran Villa', role:'Low brick villa of the 1960s with thin vaults and a star tile mural · 2 × 2 tiles', dist:52, ty:3.9, seed:98,

build(H){
  const {m,bb,mesh,shade,at}=H, C=IR(H), T=tools(H,C), {FX,W}=T, L=[], Q=[];
  T.floor(); T.core(); W.forEach((w,i)=>{ T.skin(i); T.frames(i); });
  // ---------- front: glass wall, balcony with a lattice rail, turquoise door, porthole of coloured tile ----------
  T.balcony(); C.doors(FX,.65,1.15,2.5,{y0:FL}); C.portholes(FX,[[PORT[0],PORT[1]]],1.7,{q:C.CREAM[0],warm:1}); C.wall(FX,1.55,Z1-.15,FL+.3,F2-.5,'tile',{pat:'flower',size:1.4,d0:.18}); C.frieze(FX,Z0,Z1,E-.42,{h:.42,pat:'zig',edge:.12}); C.frieze(T.FZ,X0,X1,E-.42,{h:.42,pat:'zig',edge:.12});
  C.carpet(H.face('x',X1+BD+.12),-2.2,F2+.05,1.5,2.1,{seed:0});
  { const y=C.seamroof({...RF.main,cols:C.TRAV}).top; C.evapcoolers(1.9,-5.2,y,{n:2,k:.95}); C.watertanks(-3.6,-5.0,y,{n:1,k:1}); C.skydome(-1.6,.6,y,1.7,{h:1.2,drum:.25,cols:'white'}); }
  // ---------- mural slab, bedroom wing, vaults over the carport ----------
  T.mural(); { const y=C.seamroof({...RF.wing,cols:C.TRAV}).top; C.evapcoolers(-3.4,9.2,y,{n:1,k:.85}); C.planter(-4.6,5.4,{kind:'pom',y,w:.9,h:.6}); } T.shells(); T.beam(); T.posts(); C.teamline(H.face('x',TX1+.05),Z1+.05,WZ1+.05,TY-.12,{h:.2,d:.08}); C.doors(T.WX,8.9,1.2,2.4,{y0:FL});
  // ---------- pool and a pomegranate ----------
  C.pool(...PL,{h:.5,rim:.36}); C.pomegranate(6.4,-3.4,{k:.85}); bb(Q,X1+.05,X1+.3,2.6,3.0,1.4,1.65,[255,222,150]); mesh(Q,m.sign);
},

// 1: floor slab, first brick courses, starter bars, foot of the slab, pallets
build1(H){
  const {m,mesh,bb,siteboard}=H, C=IR(H), T=tools(H,C), L=[]; T.floor(); [1.9,1.5,2.3,2.3,1.5,1.9,1.9].forEach((h,i)=>T.raw(i,h)); T.mural(3.0,{tiled:0}); COL.forEach(([x,z])=>{ bb(L,x-.26,x+.26,FL-.05,FL+.3,z-.26,z+.26,C.CONCS[1]); [-1,1].forEach(e=>bb(L,x+e*.1-.03,x+e*.1+.03,FL+.2,FL+1.3,z-.03,z+.03,C.REBAR)); }); mesh(L);
  T.pile(1.0,5.2,FL,C.RAW,{n:4,cc:2,w:.5,h:.28}); T.pile(1.2,8.4,FL,C.TURQ,{n:4,cc:2,w:.45}); T.pile(-3.5,-5.5,FL,C.WOOD,{n:7,w:.32,d:5}); siteboard(6.4,1.2,0);
},

// 2: brick up to the roof on a cast upper floor, slab two thirds up in raw brick, timber ribs of the vaults on their posts
build2(H){
  const {m,mesh,siteboard,scaffold,block}=H, C=IR(H), T=tools(H,C), L=[]; T.floor(); [E-1.0,E-.5,E-.2,E-.2,TY-.2,TY-.2,TY-.2].forEach((h,i)=>T.raw(i,h)); C.paving(L,main,F2-.35,F2-.05,{g:.1,t:2,cols:C.CONCS}); mesh(L); C.roofframe({...RF.main,ax:'z',part:.35,prop:2.4}); C.roofframe({...RF.wing,ax:'z',part:.5,prop:2}); T.balcony(0); T.mural(8.6,{tiled:0}); T.beam(); T.posts(TY-.1); T.shells({part:'frame',share:.3}); scaffold(T.FX,.4,Z1-.1,E-1.6,.3); siteboard(6.6,1.6,0);
},

// 3: brick done, tiles half way up the slab, windows on the ground floor, two vaults closed, balcony without its rail
build3(H){
  const {m,siteboard,scaffold}=H, C=IR(H), T=tools(H,C); T.floor(); T.core(); T.W.forEach((w,i)=>i===2||i===5?T.raw(i,99):T.skin(i)); [1,4].forEach(i=>T.frames(i,{dark:i===1})); T.frames(0,{dark:1}); C.roofframe({...RF.main,ax:'z',part:.75,prop:.3,cols:C.TRAV}); C.roofframe({...RF.wing,ax:'z',part:.99,cols:C.TRAV}); T.balcony(0); T.mural(ST,{tiled:.55}); T.beam(); T.posts(); T.shells({part:'frame',share:.75}); T.pile(1.2,8.4,FL,C.TURQ,{n:4,cc:2,w:.45}); scaffold(T.FX,.4,Z1-.1,E-1.6,.3); siteboard(6.6,1.6,0);
},

// burnt out: brick torn, roof broken in, the mural snapped with its head over the balcony, one vault standing and two down
destroyed1(H){
  const {m,rubble,scorch,face}=H, C=IR(H), T=tools(H,C), {FX,SB}=T, HP={cols:C.HEAP}; scorch(X0,TX1+1,SZ[0],WZ1); T.floor(1);
  [s=>s<-2?6.4:4.6+Math.sin(s)*.4,s=>5.6+s*.12,s=>6+Math.sin(s)*.6,s=>6.4,s=>3.0-Math.abs(s+3)*.2,s=>3,s=>2.7].forEach((f,i)=>T.broke(i,f)); H.block(X0+.6,X1-.6,Z0+.5,Z1-.6,.3,F2-.4,m.dark); C.brokenroof({...RF.main,cols:C.TRAV,y:E-.7,keep:.5,drop:3.2}); C.brokenroof({...RF.wing,cols:C.TRAV,y:TY-.6,keep:.5,drop:2}); T.balcony(0,1);
  C.brokenwall(SB,SX[0],SX[1],s=>s<1.5?9.6:8.4-(s-1.5)*.35,{kind:'tile',y0:FL,t:.3,rough:.7,holes:[[SX[0],X1-.1,0,E-.6]]}); C.brokenwall(T.W[3].f,SX[0],SX[1],s=>8.8,{y0:0,t:.3}); C.brokenwall(face('x',SX[1]),SZ[0],SZ[1],s=>6.8,{y0:0,t:.4,kind:'trav'}); H.block(X1,SX[1]-.4,SZ[0]+.4,SZ[1]-.4,0,5.6,m.dark);
  C.lay(()=>{ H.bx(-2.4,2.4,.05,4.2,-.25,.22,m.slab); C.tile(face('z',.22),-2.4,2.4,0,4.2,{d0:.02,pat:'star',size:2.05,dim:.8}); C.wall(C.flip(face('z',-.25)),-2.4,2.4,0,4.2,'buff',{k:.62,cols:C.soot(C.BUFF)}); },[4.6,2.6,-4.8],[-1.95,-1.571,0]); C.barrel(WX1+.1,TX1,Z1+.15,Z1+2.6,TY-.1,{ax:'x',n:1,h:1.35,kind:'trav',pattern:0,ends:'tile',part:'broken'}); T.posts(TY-.2,C.soot(C.TRAV)); T.beams({x0:WX1,x1:TX1,z0:6,z1:WZ1},.8,2.4,6);
  C.sherds(X1,8.4,-7,-1,60,{h:.9,k:.9}); { const f=T.W[4].f; C.teamline(f,X0+.2,X0+2.6,2.9,{h:.2,d:.16}); } rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,2.6,150,{ember:.08,...HP}); rubble(X0+.4,TX1-.6,Z1+2.4,WZ1-.4,1.6,90,{ember:.05,...HP});
},

// low heap of buff brick and star tiles, the stump of the slab, posts snapped off
destroyed2(H){
  const {m,rubble,scorch,face}=H, C=IR(H), T=tools(H,C), HP={cols:[...C.HEAP,...C.TURQ.map(q=>C.K(q,.75)),...C.soot(C.TRAV)]}; scorch(X0,TX1+1,SZ[0],WZ1); T.floor(1); [s=>s<-5?2.4:0,s=>1.6+Math.sin(s)*.5,s=>2+Math.sin(s)*.7,s=>2.2,s=>1.5,s=>1.4].forEach((f,i)=>T.broke(i,f,{rough:.6,h:[]})); C.brokenwall(T.SB,X1-1,SX[1],s=>4.4-(s-3)*.5,{y0:0,t:.3}); C.brokenwall(T.W[3].f,0,SX[1],s=>3.4,{y0:0,t:.3}); C.brokenwall(face('x',SX[1]),SZ[0],SZ[1],s=>2.8,{y0:0,kind:'trav',t:.4});
  T.beams(main,1,2.4,8); T.posts(1.3,C.soot(C.TRAV)); rubble(X0+.2,X1-.3,Z0+.2,Z1-.3,2.9,330,HP); rubble(X0+.2,TX1-.5,Z1,WZ1-.3,1.8,190,HP); C.sherds(X0+1,7.4,Z0,Z1+3,110,{h:1.7,k:.9});
}});
}
