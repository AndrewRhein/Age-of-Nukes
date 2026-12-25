// Gilan house (ir-home-craftsman), 2 × 2 tiles: the Iranian counterpart of the Craftsman Bungalow on the same plan.
// Kept: the broad house under one very wide low roof, the porch that stands out of the sunny street front with its steps, the dormer on the +Z slope, the
// lean-to behind, the chimney standing against the +Z wall.
// Iranian: the wet green north by the Caspian sea: white lime walls on a stone foot, a hipped roof of red-brown tiles over a timber gallery with
// turquoise pointed arches that runs round two sides of the upper floor, coloured glass, a small tiled portal as the porch, a turquoise barrel dormer, carpets.
{
// ---------- shared by every state (metres) ----------
const X0=-6.4, X1=5.6, Z0=-7.9, Z1=6.4, FL=.7, F2=3.8, E=8.0;         // house, floors, eave
const GD=2.5, RH=4.3, OV=.45;                                         // depth of the gallery, rise of the roof, overhang past the gallery
const PC=-4.3, PW=2.3, PX=9.7, PH=9.2;                                // tiled porch: middle, half width, front, height
const KX=-9.2, KZ=[-5.2,2.2], KE=3.3, KT=5.2;                         // lean-to behind
const CX=-3.6, CHT=13.8, DM=[.6,3.2,7.1,9.3,10.7];                                // chimney; dormer: middle, back, front, foot, springing
const LIME=[[240,236,224],[232,227,212],[246,243,233],[225,219,203]], BLUE=[[52,150,160],[44,136,148]], TL=[[178,84,58],[162,72,50],[192,98,68],[148,64,46],[184,90,62]];
const hz={x0:X0,x1:X1,z0:Z0,z1:Z1}, eave={x0:X0,x1:X1+GD,z0:Z0,z1:Z1+GD};
const RF={ main:{...eave,y:E,h:RH,over:OV-.2,ins:4.8,kind:'hip',ax:'z',mat:'tile',cols:TL,snow:0,s:.8},
  kit:{kind:'lean',A:[KX-.4,KE,KZ[0]-.4],B:[KX-.4,KE,KZ[1]+.4],C:[X0,KT,KZ[1]+.4],D:[X0,KT,KZ[0]-.4],mat:'tile',cols:TL,band:0,s:.6} };
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,block,mesh,bb,at,cy,shade,pick}=H,{flip}=C, FX=face('x',X1), FZ=face('z',Z1), WW=1.35, WH=2.15;
  const P=[[[1.0,F2+.35],[3.6,F2+.35],[-6.0,F2+.35],[1.0,FL+.4],[3.6,FL+.4]],[[-4.6,F2+.35],[-1.4,F2+.35],[1.8,F2+.35],[-.4,FL+.4],[2.8,FL+.4]],[[-6.2,F2+.4],[3.8,F2+.4],[4.4,FL+.5]],[[-4.2,F2+.4],[-.6,F2+.4],[3,F2+.4],[-3,FL+.5],[1.6,FL+.5]]];
  const W=[[FX,Z0,Z1],[FZ,X0,X1],[flip(face('x',X0)),Z0,Z1],[flip(face('z',Z0)),X0,X1]].map(([f,a,b],i)=>({f,a,b,c:FL,d:E+.1,kind:LIME,h:[...C.archholes(P[i],WW,WH),...(i===0?[[PC-.8,PC+.8,FL,FL+2.8],[PC-1.5,PC+1.5,F2,F2+2.6]]:[])],o:{len:1.5,h:1.0,v:.07}}));
  W.push({f:flip(face('x',KX)),a:KZ[0],b:KZ[1],c:.6,d:KE,kind:LIME,h:[]});
  const T=home(H,C,W), win=(i,o={})=>C.archwins(W[i].f,P[i],WW,WH,{fill:'orosi',rw:.2,nx:3,ny:2,cols:BLUE,ring:C.WALNUT,...o});
  const floor=mt=>{ block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,FL-.05,mt); block(KX+.1,X0,KZ[0]+.1,KZ[1]-.1,0,.55,mt); block(X1,X1+GD-.05,Z0,Z1+GD-.05,0,FL-.14,mt); block(X0,X1,Z1,Z1+GD-.05,0,FL-.14,mt); };
  const terrace=(burnt=0)=>{ const cols=burnt?C.soot(C.BASE):C.BASE,L=[],p=burnt?C.soot(C.TRAV):C.TRAV; [[face('x',X1+GD),Z0,Z1+GD],[face('z',Z1+GD),X0,X1+GD],[flip(face('x',X0)),Z1,Z1+GD],[flip(face('z',Z0)),X1,X1+GD]].forEach(([f,a,b])=>C.wall(f,a,b,0,FL-.12,'base',{k:.6,h:FL-.12,cols})); C.paving(L,{x0:X1,x1:X1+GD+.1,z0:Z0-.05,z1:Z1+GD+.1},FL-.13,FL,{t:1.2,cols:p}); C.paving(L,{x0:X0-.05,x1:X1,z0:Z1,z1:Z1+GD+.1},FL-.13,FL,{t:1.2,cols:p}); mesh(L); block(X1+GD,PX+.1,PC-PW,PC+PW,0,FL-.1,burnt?m.dark:m.slab); H.stairs(face('x',PX+.12),PC-1.4,PC+1.4,0,2,FL/3,.36,p[0]); };
  // stout posts under the gallery, one line each side
  const posts=(burnt=0,h=F2-FL-.4)=>{ const L=[],q=()=>shade(pick(burnt?T.CHAR:C.WALNUT),.12),X=X1+GD-.35,Z=Z1+GD-.35,S=[]; for(let i=0;i<=5;i++) S.push([X,Z0+.25+(Z-Z0-.25)*i/5]); for(let i=0;i<4;i++) S.push([X0+.3+(X-X0-.3)*i/4,Z]); S.forEach(([x,z],k)=>{ const t=burnt&&k%3===1?h*.5:h; bb(L,x-.3,x+.3,FL,FL+.35,z-.3,z+.3,shade(C.TRAV[1],.1)); bb(L,x-.17,x+.17,FL+.35,FL+t,z-.17,z+.17,q()); if(t===h){ bb(L,x-.45,x+.45,FL+t-.28,FL+t,z-.14,z+.14,q()); bb(L,x-.14,x+.14,FL+t-.28,FL+t,z-.45,z+.45,q()); } }); mesh(L); };
  // gallery: floor and carved posts, turquoise arches and lattice rail. Two sides, the portal stands in the first
  const GN=[[FX,Z0,Z1+GD,6],[FZ,X0,X1+GD-.3,5]], gallery=(o={},on=[1,1],trim=1)=>GN.forEach(([f,a,b,n],i)=>{ if(!on[i]) return; C.talar(f,a,b,F2,E-F2+.1,{n,d:GD,roof:0,rail:0,r:.15,...o}); if(!trim) return; const L=[],F3=C.off(f,GD-.42),e=(b-a-.5)/(n-1),w=e-.42,hd=C.headline('persian',w,E-F2-.75); for(let k=0;k<n-1;k++){ const s=a+.25+(k+.5)*e; if(!i&&Math.abs(s-PC)<1.6) continue; C.ringbars(L,F3,s,F2+.02,hd,w,{rw:.24,d:.22,cols:C.TURQ,jamb:0,n:10}); C.gereh(L,F3,s-w/2,s+w/2,F2+.1,F2+.92,{size:.72,q:C.TURQ,d0:.02,t:.09,dd:.12}); } F3.bb(L,a+.1,b-.1,F2+.92,F2+1.08,-.04,.24,shade(C.CREAM[0],.05)); mesh(L); });
  const portal=(o={})=>C.iwan(face('x',X1+GD),PC,PW*2,PH,{y0:FL-.1,d:PX-X1-GD,bk:1.3,yb:E+.3,b:.52,aw:2.75,ah:6.3,kind:LIME,pat:'star',band:'chain',glaze:0,merlons:1,fill:'wood',...o});
  const dorm=(o={})=>C.barrel(DM[0]-1.45,DM[0]+1.45,DM[1],DM[2],DM[4],{ax:'z',h:1.35,kind:'turq',ends:'dark',pattern:0,ov:.22,k:.6,...o});
  const chim=(h=CHT,o={})=>C.bstack(CX,Z1+.6,h,.62,{full:CHT,rings:[],cols:LIME,...o});
  return {...T,W,P,WW,WH,FX,FZ,win,floor,terrace,posts,gallery,portal,dorm,chim}; };

registerBuilding({ id:'ir-home-craftsman', name:'Gilan House', role:'White house with a timber gallery under a broad red tile roof · 2 × 2 tiles', dist:52, ty:4.8, seed:97,

build(H){
  const {m,face,block,bb,mesh,shade}=H, C=IR(H), T=tools(H,C), {FX,FZ,W}=T, L=[], Q=[], LT=[255,222,150], GX=face('x',X1+GD), GZ=face('z',Z1+GD);
  T.floor(m.slab); block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E+.6,m.black); block(KX+.1,X0,KZ[0]+.1,KZ[1]-.1,0,KE,m.black); T.foot(); W.forEach((w,i)=>T.skin(i)); [0,1,2,3].forEach(i=>T.win(i));
  // ---------- timber gallery round two sides, stone terrace under it ----------
  T.terrace(); T.posts(); T.gallery(); C.teamline(GX,PC+PW+.1,Z1+GD,F2-.35,{h:.24,d:.16}); C.teamline(GZ,X0,X1+GD,F2-.35,{h:.24,d:.16});
  C.orosi(FZ,-4.3,FL+1.35,2.4,2.1,{n:2});
  T.portal();
  // ---------- broad red roof, dormer with coloured glass, chimney, lean-to ----------
  C.seamroof(RF.main); { const D=face('z',DM[2]-.05),x=DM[0]; block(x-1.25,x+1.25,DM[1],DM[2]-.1,DM[3]-.4,DM[4]+.7,m.black); C.wall(D,x-1.4,x+1.4,DM[3]-.3,DM[4]+.1,LIME,{len:.9,h:.6}); [face('x',x+1.35),C.flip(face('x',x-1.35))].forEach(f=>C.wall(f,DM[1],DM[2]-.05,DM[3]-.3,DM[4],LIME,{len:.9,h:.6})); C.archwins(D,[[x,DM[3]+.15]],1.9,2.1,{fill:'orosi',nx:4,ny:2,rw:.24,tile:1}); T.dorm(); } T.chim();
  { C.seamroof(RF.kit); [face('z',KZ[1]),C.flip(face('z',KZ[0]))].forEach(f=>C.wall(f,KX,X0,.1,KT,LIME,{len:1.2,h:.9,top:x=>KE+(x-KX)*(KT-KE)/(X0-KX)-.1})); C.windows(W[4].f,[[-3.4,2.0],[.4,2.0]],1.0,1.4,{style:'lattice'}); }
  // ---------- carpets over the rail, lamps, a glazed pot ----------
  [[1.3,1],[5.6,0]].forEach(([z,s])=>C.carpet(C.off(GX,.06),z,F2-.1,1.5,2.2,{seed:s})); C.carpet(C.off(GZ,.06),-.6,F2-.1,1.5,2.2,{seed:2}); [-PW+.3,PW-.3].forEach(e=>bb(Q,PX+.2,PX+.45,FL+2.2,FL+2.65,PC+e-.14,PC+e+.14,LT)); C.pomegranate(X1+GD+1.1,3.4,{k:.85}); mesh(Q,m.sign);
},

// 1: stone foot and terrace, first bricks, posts lying ready, tiles in stacks
build1(H){
  const {m,mesh,siteboard}=H, C=IR(H), T=tools(H,C), L=[]; T.floor(m.slab); T.foot(); T.terrace(); C.paving(L,{x0:X0+.1,x1:X1-.1,z0:Z0+.1,z1:Z1-.1},FL-.08,FL+.03,{cols:C.CONCS}); mesh(L); [1.7,1.7,2.4,2.4,1.3].forEach((h,i)=>T.raw(i,h)); T.posts(0,1.1); T.chim(1.6,{part:'frame'});
  T.pile(-3,-4.5,FL,C.WOOD,{n:7,w:.34,d:6.4,h:.28}); T.pile(8.6,2.6,0,TL,{n:5,w:.3,h:.36,cc:2}); T.pile(6.1,5.0,FL,C.RAW,{n:3,cc:2,w:.5,h:.26}); siteboard(9.2,-.2,0);
},

// 2: brick ground floor, timber posts and gallery floor, upper walls started, the whole roof standing as bare rafters
build2(H){
  const {m,mesh,bb,shade,pick,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), L=[],w=()=>shade(pick(C.WOOD),.2); T.floor(m.slab); T.foot(); T.terrace(); [F2+1.6,F2+.6,E-.4,E-.4,KE-.3].forEach((h,i)=>T.raw(i,h)); T.posts(); T.gallery({part:'frame'},[1,1],0); T.portal({part:'frame'});
  for(const x of [X0+.2,-2.4,1.6,X1-.2]) for(const z of [Z0+.2,-2.7,1.8,Z1-.2]) bb(L,x-.14,x+.14,FL,E,z-.14,z+.14,w()); [Z0+.2,Z1-.2].forEach(z=>bb(L,X0,X1,E-.25,E,z-.14,z+.14,w())); [X0+.2,X1-.2].forEach(x=>bb(L,x-.14,x+.14,E-.25,E,Z0,Z1,w())); mesh(L); C.roofframe({...RF.main,step:1.15}); T.dorm({part:'frame',share:.1}); C.roofframe({...RF.kit,step:1.1}); T.chim(8.6,{part:'frame'}); scaffold(H.face('z',Z1+GD),X0+.2,-1.6,E-1.4,.2); siteboard(9.2,7.4,0);
},

// 3: white lime on the street side, brick on the shaded side, tiles half laid, the gallery without its rail on the +Z side
build3(H){
  const {m,block,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), {FX}=T; T.floor(m.slab); block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); T.foot(); T.terrace(); T.skin(0); T.win(0); [1,2,3,4].forEach(i=>T.raw(i,99)); T.posts(); T.gallery({},[1,0]); T.gallery({part:'frame'},[0,1],0); T.portal({part:'frame',tiled:.55}); C.roofframe({...RF.main,step:1.15,part:.55}); T.dorm({part:'frame',share:.7}); C.roofframe({...RF.kit,step:1.1,part:.6}); T.chim(CHT-1.5,{part:'frame'}); T.pile(8.6,2.6,0,TL,{n:5,w:.3,h:.36,cc:2}); scaffold(H.face('z',Z1+GD),X0+.2,-1.6,E-1.4,.2); siteboard(9.2,7.4,0);
},

// burnt out: lime flaked and black, the big roof fallen into charred rafters with tiles left at the corners, half the gallery down, chimney standing
destroyed1(H){
  const {m,rubble,scorch}=H, C=IR(H), T=tools(H,C), {FX,FZ}=T, HP={cols:[...C.HEAP,...C.soot(TL),...C.soot(LIME)]}; scorch(X0,X1+GD,Z0,Z1+GD); T.floor(m.dark); T.foot(1); T.terrace(1);
  [s=>s<0?6.6:4.8+Math.sin(s)*.5,s=>5.8+Math.sin(s*1.2)*.8,s=>6.6-Math.abs(s)*.15,s=>6.6,s=>2.8].forEach((f,i)=>T.broke(i,f,{cols:C.soot(LIME)})); T.win(0,{burnt:1,fill:'dark'}); T.win(1,{burnt:1,fill:'dark'}); T.posts(1); T.portal({part:'broken'}); C.talar(FX,PC+PW,2.8,F2,E-F2+.1,{n:4,d:GD,roof:0,r:.15,part:'broken'}); C.talar(FZ,X0,1.5,F2,E-F2+.1,{n:4,d:GD,roof:0,r:.15,part:'broken'});
  C.brokenroof({...RF.main,y:E-1.0,h:RH-.4,keep:.5,drop:5}); C.bstack(CX,Z1+.6,CHT,.62,{rings:[],part:'broken'}); C.carpet(C.off(H.face('x',X1+GD),.1),-1.2,F2-.3,1.5,2.0,{seed:0}); C.teamline(H.face('z',Z1+GD),X0+.2,X0+3,F2-.35,{h:.24,d:.16});
  T.beams({x0:X1,x1:PX,z0:-6,z1:0},1,2.2,8,.14); C.tilefall(X1+.6,PX,-7,7.5,70,'tile'); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.2,170,{ember:.08,...HP}); rubble(X1+.3,X1+GD,1,Z1+GD-.4,1.8,50,HP);
},

// low heap of lime, brick and red tiles, charred posts, the chimney stump, a strip of the gallery floor
destroyed2(H){
  const {m,rubble,scorch}=H, C=IR(H), T=tools(H,C), HP={cols:[...C.HEAP,...C.soot(TL),TL[0],TL[2],...LIME.map(q=>C.K(q,.8)),...C.soot(LIME)]}; scorch(X0,X1+GD,Z0,Z1+GD); T.floor(m.dark); T.foot(1); T.terrace(1); [s=>s>1?2.4:0,s=>1.8+Math.sin(s)*.6,s=>2.4+Math.sin(s)*.8,s=>2.6,s=>1.4].forEach((f,i)=>T.broke(i,f,{rough:.6,h:[],cols:C.soot(LIME)})); T.posts(1,1.4); C.bstack(CX,Z1+.6,4.6,.62,{full:CHT,rings:[],part:'broken'});
  T.beams(hz,1.3,3.2,16,.16); T.beams({x0:X1,x1:PX,z0:-6,z1:7},1,1.9,7,.13); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.4,380,HP); rubble(X1,X1+GD-.2,Z0+.3,Z1+GD-.3,1.5,90,HP); C.tilefall(X0+1,PX-.4,Z0+1,Z1+GD,190,'tile',2.2); C.sherds(X1+1,PX+.3,-7,0,50,{h:1.2,k:.9}); C.carpet(H.face('z',Z1+GD+.05),1.0,.9,1.5,1.5,{seed:2});
}});
}
