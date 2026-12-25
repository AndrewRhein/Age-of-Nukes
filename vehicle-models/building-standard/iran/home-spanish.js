// Shiraz courtyard house (ir-home-spanish), 2 × 2 tiles: the Iranian counterpart of the Spanish Revival House on the same plan.
// Kept: the two-storey block behind an arched porch, the one-storey wing with one great arched window to the sun, the slim square tower on the
// sunny corner, the walled court with its gate and fountain.
// Iranian: rose plaster with tile friezes, a turquoise dome over the hall, pointed arcades on two sides of a long turquoise pool, the great window set in a
// tiled portal, small domes with skylights over the wing, a wind tower for the bell tower, coloured glass, stepped merlons.
{
// ---------- shared by every state (metres) ----------
const MX0=-8, MX1=-1.6, MZ0=-6, MZ1=7.5, ME=8.8;                      // main block, roof
const WX1=7.3, WZ0=-6, WZ1=-1.4, WE=5.6, WC=-3.7;                     // wing toward the sun
const LX1=.9, LZ0=-1.4, LZ1=7.3, LE=4.6, WD=1.9;                      // arcade of the main block under a terrace, depth of the one before the wing
const TW=[6.3,-7.75,20.2,3.3];                                       // wind tower: middle, height, width
const GX=8.5, GZ=7.9, GH=1.25, GT=[1.95,2.5,3.9];                     // court wall, gate: middle, width, height
const DM=[-4.8,3.3,2.8], SD=[[.6,-3.7],[3.6,-3.7]], PL=[2.3,7.2,3.9,6.9];  // dome, small domes, pool
const ROSE=[[232,180,146],[224,170,134],[238,190,158],[216,160,126]];
const main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, wing={x0:MX1,x1:WX1,z0:WZ0,z1:WZ1};
const RF={ main:{kind:'flat',...main,y:ME,over:.16,p:.75,bh:.28,frieze:.66,t:1.5,merlons:{w:.95,h:.7,d:.3}}, wing:{kind:'flat',...wing,y:WE,over:.12,p:.45,band:0,t:1.4}, ter:{kind:'flat',x0:MX1,x1:LX1,z0:LZ0,z1:LZ1,y:LE,over:.1,p:.3,band:0,t:1.3} };
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,block,bx,mesh,bb,shade,pick}=H,{flip}=C, FX=face('x',MX1), FZ=face('z',MZ1), WX=face('x',WX1), WZ=face('z',WZ1), M={len:1.6,h:1.0,v:.07,gap:0}, g=(S,Y)=>S.flatMap(s=>Y.map(y=>[s,y]));
  const WW=1.2, WH=2.3, P=[g([.2,2.7,5.2],[5.35]),[...g([-6.4,-4.8,-3.2],[5.0]),...g([-6.4,-3.2],[1.2])],g([-4,0,4],[1.4,5.0]),g([-4.8],[1.4,5.0])];
  const W=[{f:FX,a:MZ0,b:MZ1,c:.4,d:ME,h:[...C.archholes(P[0],WW,WH),[LZ0,LZ1,0,LE],[WZ0,WZ1,0,WE]]},{f:FZ,a:MX0,b:MX1,c:.4,d:ME,h:C.archholes(P[1],WW,WH)},{f:flip(face('x',MX0)),a:MZ0,b:MZ1,c:.4,d:ME,h:C.archholes(P[2],WW,WH)},{f:flip(face('z',MZ0)),a:MX0,b:MX1,c:.4,d:ME,h:C.archholes(P[3],WW,WH)},
    {f:WX,a:WZ0,b:WZ1,c:.4,d:WE,h:[[WC-1.95,WC+1.95,0,WE]]},{f:WZ,a:LX1,b:WX1,c:.4,d:WE,h:[[LX1,WX1,0,LE]]},{f:flip(face('z',WZ0)),a:MX1,b:WX1,c:.4,d:WE,h:C.archholes([[.8,1.4]],WW,WH)}].map(w=>({...w,kind:ROSE,o:M}));
  const T=home(H,C,W), win=(i,o={})=>C.archwins(W[i].f,P[i],WW,WH,{fill:'orosi',nx:3,ny:3,rw:.22,...o});
  const core=()=>{ block(MX0+.1,MX1-.02,MZ0+.1,MZ1-.02,0,ME,m.black); block(MX1-.1,WX1-.02,WZ0+.1,WZ1-.02,0,WE,m.black); };
  const floor=(burnt=0)=>{ const L=[],c=burnt?C.soot(C.TRAV):C.TRAV,mt=burnt?m.dark:m.slab; block(MX0+.1,MX1,MZ0+.1,MZ1-.1,0,.35,mt); block(MX1,WX1-.1,WZ0+.1,WZ1,0,.35,mt); block(MX1,GX-.1,WZ1,GZ-.1,0,.2,mt); C.paving(L,{x0:MX1,x1:GX-.2,z0:WZ1,z1:GZ-.2},.18,.3,{t:1.2,cols:c}); mesh(L); };
  const arcA=(o={})=>C.arcade(FX,LZ0,LZ1,3,.3,LE-.3,{d:LX1-MX1,pier:.6,ah:LE-1.25,cols:ROSE,kind:ROSE,warm:.35,...o}), arcB=(o={})=>C.arcade(WZ,LX1,WX1,3,.3,LE-.3,{d:WD-.5,pier:.5,ah:LE-1.25,cols:ROSE,kind:ROSE,warm:.35,...o});
  const portal=(o={})=>(bx(WX1-.6,WX1+.95,0,.25,WC-1.35,WC+1.35,m.slab),0)||C.iwan(WX,WC,4.3,8.6,{y0:0,d:1.0,bk:1.2,yb:WE+.4,b:.5,aw:2.7,ah:6.4,kind:ROSE,glaze:0,pat:'flower',band:'chain',merlons:1,...o});
  const tower=(o={})=>C.badgir(TW[0],TW[1],TW[2],{w:TW[3],d:TW[3],kind:'buff',slots:3,head:.36,...o});
  // low court wall with a lattice of openings, gate with a pointed arch
  const court=(h=GH,o={})=>{ const cols=o.cols||ROSE,L=[],X=face('x',GX),Z=face('z',GZ),a=GT[0]-GT[1]/2,b=GT[0]+GT[1]/2; [[X,WZ1,a],[X,b,GZ],[Z,LX1,GX]].forEach(([f,p,q])=>{ if(q-p<.3) return; f.bx(p,q,0,h-.02,-.4,-.02,o.cols?m.dark:m.slab); C.wall(f,p,q,0,h,cols,M); C.wall(flip(f===X?face('x',GX-.42):face('z',GZ-.42)),p,q,.2,h,cols,M); const n=Math.max(1,Math.round((q-p)/1.2)); if(!o.bare) for(let i=0;i<n;i++) f.bb(L,p+(q-p)*i/n+.01,p+(q-p)*(i+1)/n-.01,h,h+.2,-.52,.1,shade(C.CREAM[i%3],.05)); }); if(L.length) mesh(L); };
  const gate=(o={})=>{ const X=face('x',GX-.35); C.iwan(X,GT[0],GT[1],GT[2],{y0:0,d:.4,bk:.35,yb:0,b:.32,aw:1.5,ah:3.0,open:1,kind:ROSE,glaze:0,pat:'star',door:0,...o}); };
  return {...T,W,P,WW,WH,FX,FZ,WX,WZ,win,core,floor,arcA,arcB,portal,tower,court,gate}; };

registerBuilding({ id:'ir-home-spanish', name:'Shiraz Courtyard House', role:'Rose house round a pool with arcades, a turquoise dome and a wind tower · 2 × 2 tiles', dist:54, ty:6.4, seed:93,

build(H){
  const {m,face,mesh,bb,shade}=H, C=IR(H), T=tools(H,C), {FX,FZ,WX,WZ,W}=T, L=[], Q=[];
  T.floor(); T.core(); T.foot(); W.forEach((w,i)=>T.skin(i)); [0,1,2,3].forEach(i=>T.win(i)); C.archwins(W[6].f,[[.8,1.4]],T.WW,T.WH,{fill:'lattice'});
  // ---------- main house: turquoise dome behind merlons, cooler ----------
  { const y=C.seamroof({...RF.main,cols:ROSE}).top; C.dome(DM[0],DM[1],y,DM[2],{h:3.7,drum:1.3,cols:'turq'}); C.evapcoolers(-4.4,-3.4,y,{n:2,k:.85}); }
  // ---------- arcades on two sides of the court, terrace with a lattice rail and carpets ----------
  T.arcA(); T.arcB(); { const y=C.seamroof({...RF.ter,cols:ROSE}).top,f=face('x',LX1); C.gereh(L,f,LZ0+1.5,LZ1,y+.25,y+1.05,{size:.7,q:C.TURQ,d0:-.1,t:.09,dd:.1}); f.bb(L,LZ0+1.5,LZ1,y+1.05,y+1.22,-.16,.08,shade(C.CREAM[0],.05)); C.teamline(f,LZ0+1.5,LZ1,LE-.1,{h:.22,d:.14}); [2.7].forEach(z=>C.carpet(C.off(f,.1),z,y+.1,1.5,2.1,{seed:0})); C.wall(face('z',LZ1),MX1,LX1,.3,LE,ROSE,{len:1.6,h:1.0,v:.07,gap:0}); C.archwins(face('z',LZ1),[[(MX1+LX1)/2,.5]],1.3,2.9,{fill:'dark',sill:0,rw:.22}); C.doors(face('z',LZ1),(MX1+LX1)/2,1.1,2.0,{y0:.4}); }
  // ---------- wing: the great window in a tiled portal, small domes with skylights ----------
  { const y=C.seamroof({...RF.wing,cols:ROSE}).top; SD.forEach(([x,z])=>C.skydome(x,z,y,1.45,{h:1.7,drum:.35,cols:ROSE})); C.wall(WX,WZ1,WZ1+WD-.5,LE-1.2,LE,ROSE,{len:1.6,h:.6,v:.07,gap:0}); bb(L,LX1,WX1,LE,LE+.16,WZ1,WZ1+WD-.4,shade(C.CREAM[1],.05)); }
  T.portal(); C.orosi(C.off(WX,.12),WC,2.6,2.5,4.0,{n:2,d:.18});
  // ---------- wind tower, court wall, gate, long pool ----------
  T.tower({band:0}); C.teamline(face('x',TW[0]+TW[3]/2),TW[1]-TW[3]/2,TW[1]+TW[3]/2,8.6,{h:.28,d:.16}); C.teamline(face('z',TW[1]+TW[3]/2),TW[0]-TW[3]/2,TW[0]+TW[3]/2,8.6,{h:.28,d:.16});
  T.court(); T.gate(); C.pool(...PL,{y:.25,h:.32,rim:.34}); C.planter(7.4,.55,{kind:'cypress',y:.28,w:.85,h:.65,plant:3.2}); C.pomegranate(1.75,5.4,{y:.28,k:.6}); mesh(L);
},

// 1: stone foot, cast floors, first bricks, foot of the wind tower, pool dug, tiles on site
build1(H){
  const {m,siteboard,mesh}=H, C=IR(H), T=tools(H,C); T.floor(); T.foot(); [1.6,2.0,2.8,2.8,1.4,1.4,2.2].forEach((h,i)=>T.raw(i,h)); C.badgir(TW[0],TW[1],3.4,{w:TW[3],kind:'buff',part:'frame',head:.01,k:.8}); T.court(.6,{bare:1});
  T.pile(-6.6,-3.4,.35,C.WOOD,{n:7,w:.32,d:5}); T.pile(3.2,1.2,.3,C.RAW,{n:4,cc:2,w:.5,h:.28}); T.pile(3.4,4.4,.3,C.TURQ,{n:5,cc:2,w:.45}); siteboard(8.0,5.6,.3);
},

// 2: brick walls to the roof, arches of both arcades in raw brick, ribs of the dome, the portal without its tiles, wind tower climbing
build2(H){
  const {m,face,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), O={cols:C.RAW,kind:C.RAW,ring:C.RAW,tile:0,back:'dark',band:0}; T.floor(); T.foot(); [ME-.4,ME-1.4,ME-.3,ME-.3,WE-.3,WE-.3,WE-.3].forEach((h,i)=>T.raw(i,h)); T.arcA(O); T.arcB(O); C.roofframe({...RF.main,merlons:0,part:.45,prop:1.6}); C.roofframe({...RF.wing,ax:'x',part:.5,prop:1.4}); C.dome(DM[0],DM[1],ME+.1,DM[2],{h:3.7,drum:1.3,part:'frame',share:.3}); T.portal({part:'frame'}); C.badgir(TW[0],TW[1],13.5,{w:TW[3],kind:'buff',part:'frame',head:.01,k:.8}); T.court(.6,{bare:1}); T.pile(3.4,4.4,.3,C.TURQ,{n:5,cc:2,w:.45}); scaffold(face('z',MZ1),MX0+.2,MX0+3.2,ME-1.6,.3); siteboard(8.0,5.6,.3);
},

// 3: rose plaster on the court side, bare brick behind, half the dome tiled, portal tiled to the springing of its arch, wind tower without poles
build3(H){
  const {m,siteboard}=H, C=IR(H), T=tools(H,C); T.floor(); T.core(); T.foot(); [0,4,5].forEach(i=>T.skin(i)); [1,2,3,6].forEach(i=>T.raw(i,99)); T.win(0,{fill:'dark'}); T.arcA({back:'dark'}); T.arcB({back:'dark'}); C.roofframe({...RF.main,merlons:0,part:.99,cols:ROSE}); C.roofframe({...RF.wing,ax:'x',part:.99,cols:ROSE}); C.dome(DM[0],DM[1],ME+.1,DM[2],{h:3.7,drum:1.3,part:'frame',share:.72}); SD.forEach(([x,z],i)=>C.dome(x,z,WE+.1,1.45,{h:1.7,drum:.35,cols:'mud',part:'frame',share:.4+.3*i,wins:0,tile:0})); T.portal({part:'frame',tiled:.5}); T.tower({poles:0,tile:0}); T.court(.9,{bare:1}); T.gate({part:'frame'}); T.pile(3.4,4.4,.3,C.TURQ,{n:5,cc:2,w:.45}); siteboard(7.9,4.6,.3);
},

// burnt out: plaster torn, the dome broken open, two arches of the arcade standing, half the portal, the wind tower snapped with its head in the court
destroyed1(H){
  const {m,block,rubble,scorch}=H, C=IR(H), T=tools(H,C), S=C.soot(ROSE), HP={cols:[...S,...C.HEAP]}; scorch(MX0,GX,MZ0,GZ); T.floor(1); T.foot(1);
  [s=>s<2?7.8:5.6-(s-2)*.1,s=>7.6-Math.abs(s+6)*.5,s=>8+Math.sin(s)*.7,s=>8.4-Math.abs(s+5)*.2,s=>4.6,s=>5.0-Math.abs(s-3)*.2,s=>5].forEach((f,i)=>T.broke(i,f,{cols:S})); T.win(1,{burnt:1,fill:'dark'}); block(MX0+.5,MX1-.5,MZ0+.5,MZ1-.6,.3,ME-3,m.dark); C.brokenroof({...RF.main,merlons:0,y:ME-1.6,keep:.5,drop:4}); C.dome(DM[0],DM[1],ME-1.9,DM[2],{h:3.7,drum:1.3,part:'broken'});
  { const e=(LZ1-LZ0)/3; C.arcade(T.FX,LZ0,LZ0+e*2+.3,2,.3,LE-.3,{d:LX1-MX1,pier:.6,ah:LE-1.25,cols:S,kind:S,band:0,back:'dark',burnt:1}); } T.portal({part:'broken'}); C.brokenroof({...RF.wing,y:WE-1,keep:.5,drop:3}); C.dome(SD[0][0],SD[0][1],WE-1,1.45,{h:1.7,drum:.35,cols:'mud',part:'broken',wins:0,tile:0});
  T.tower({part:'broken'}); C.lay(()=>C.badgir(0,0,6.6,{w:TW[3]-.2,y0:0,kind:'buff',head:.9}),[5.0,1.6,.1],[1.4,-.3,0]); T.court(.8,{cols:S,bare:1}); C.pool(...PL,{y:.25,h:.32,rim:.34,jet:0}); block(PL[0]+.34,PL[1]-.34,PL[2]+.34,PL[3]-.34,.4,.52,m.dark); C.teamline(T.FZ,MX0+.2,MX0+2.8,4.4,{h:.22,d:.16}); C.sherds(1,GX-.3,-1,GZ-.5,60,{h:.8,k:.85}); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,2.8,120,{ember:.08,...HP}); rubble(MX1+.2,LX1+1,3.6,LZ1-.2,1.8,40,HP); rubble(MX1,WX1-.5,WZ0+.5,WZ1,2,60,{ember:.06,...HP});
},

// low heap of rose plaster, brick and turquoise shards, stump of the wind tower, one arch, a shell of the dome
destroyed2(H){
  const {m,block,rubble,scorch}=H, C=IR(H), T=tools(H,C), S=C.soot(ROSE), HP={cols:[...S,...ROSE.map(q=>C.K(q,.8)),...C.HEAP]}; scorch(MX0,GX,MZ0,GZ); T.floor(1); T.foot(1);
  C.brokenwall(T.FX,MZ0,-1.2,s=>2.3+Math.sin(s)*.4,{kind:ROSE,cols:S,y0:.4,rough:.6}); [null,s=>1.8+Math.sin(s*2)*.6,s=>2.6+Math.sin(s)*.9,s=>3-Math.abs(s+5)*.2,s=>1.6,null,s=>2.2].forEach((f,i)=>f&&T.broke(i,f,{cols:S,h:[],rough:.6})); C.arcade(T.FX,LZ0,LZ0+3.2,1,.3,3.6,{d:1.8,pier:.6,ah:3.1,cols:S,kind:S,band:0,back:'dark',burnt:1}); C.badgir(TW[0],TW[1],7.5,{w:TW[3],kind:'buff',part:'broken'}); T.court(.5,{cols:S,bare:1}); C.pool(...PL,{y:.25,h:.32,rim:.34,jet:0}); block(PL[0]+.34,PL[1]-.34,PL[2]+.34,PL[3]-.34,.4,.52,m.dark);
  T.beams(main,1.2,2.8,9); rubble(MX0+.3,MX1-.2,MZ0+.3,MZ1-.3,3.0,280,HP); rubble(MX1,WX1-.3,WZ0+.3,WZ1,2.2,130,HP); rubble(MX1+.2,LX1+1.5,1.5,LZ1,1.5,60,HP); C.lay(()=>C.dome(0,0,0,2.5,{drum:0,part:'broken',core:0}),[-4.6,1.5,2.0],[.34,.2,-.3],.95); C.sherds(MX0+1,GX-.4,MZ0+1,GZ-.4,110,{h:1.8,k:.85});
}});
}
