// Norman cottage (fr-home-craftsman), 2 × 2 tiles: the French counterpart of the Craftsman Bungalow on the same plan.
// Kept: the low, broad house with one big gable to the sunny street front, the offset open porch with its own lower gable and three steps, the
// dormer on the +Z slope, the attic window, the lean-to kitchen behind, the tall chimney standing against the +Z wall.
// French: dark oak half-timbering with cream plaster on a stone foot, flat brown country tiles, pine-green louvred shutters, a porch on oak
// posts with curved braces, a brick chimney with clay pots.
{
// ---------- shared by every state (metres) ----------
const X0=-7, X1=6, Z0=-8.5, Z1=8.5, FL=.95, E=4.95;                    // main block, floor, storey line
const EY=4.3, RY=11.8, OV=.8, SL=(RY-EY)/(Z1+OV);                      // roof: eave, ridge, overhang, slope
const PX=9.5, PZ0=-8.3, PZ1=.7, PC=-3.8, PE=4.35, PR=2.9;              // porch: front, ends, middle, beam, gable rise
const DM=[-.1,3.7], DZ=6.5, DT=8.5, DR=1.95;                          // dormer: x span, front, wall top, gable rise
const RX0=-9.6, RZ=[-6.2,1.8], RE=3.4, RH=5.0;                         // kitchen lean-to
const CX=-4.5, CZ=9.05, CHT=12.3;                                      // chimney
const WW=1.2, WH=1.9, YW=2.95, AY=7.1;                                 // windows, attic window middle
const FW=[2.6,5.9], SW=[-1.6,1.4,4.4], BW=[-7.2,4.4], NW=[-4.8,-1,2.8];
const RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const B={mat:'brown',fine:.85,trim:[96,69,50],gable:'render',gcols:[[232,222,198],[224,213,188],[238,230,210]]};
const roofs={ main:{...B,x0:X0,x1:X1,z0:Z0,z1:Z1,y:EY,h:RY-EY,over:OV,kind:'gable',ax:'x',s:.8,gholes:[[-.95,.95,AY-.95,AY+.95]]},
  porch:{...B,x0:X1-.2,x1:PX,z0:PZ0,z1:PZ1,y:PE,h:PR,over:.55,kind:'gable',ax:'x',s:.7},
  dorm:{...B,x0:DM[0],x1:DM[1],z0:1.4,z1:DZ,y:DT,h:DR,over:.4,kind:'gable',ax:'z',band:0,s:.4,gy:DT},
  kit:{...B,kind:'lean',A:[RX0-.4,RE,RZ[0]-.4],B:[RX0-.4,RE,RZ[1]+.4],C:[X0,RH,RZ[1]+.4],D:[X0,RH,RZ[0]-.4],band:0,s:.6} };
const gtop=s=>EY+(Z1+OV-Math.abs(s))*SL-.3, ptop=s=>PE+PR*(1-Math.abs(s-PC)/(4.5+.55))-.24, dtop=s=>DT+DR*(1-Math.abs(s-1.8)/2.3)-.24, ktop=x=>RE+(x-RX0+.4)*(RH-RE)/(X0-RX0+.4)-.1;
const HD=[PC-.75,PC+.75,FL,3.75];                                      // front door hole

const tools=(H,C)=>{ const {face,block,bb,mesh,shade,pick,m,extrude,root,PI,bg}=H,{flip}=C;
  const F={x:face('x',X1),b:flip(face('x',X0)),z:face('z',Z1),n:flip(face('z',Z0)),p:face('x',PX),p1:face('z',PZ1),p0:flip(face('z',PZ0)),k:flip(face('x',RX0)),k1:face('z',RZ[1]),k0:flip(face('z',RZ[0]))}, P=S=>S.map(s=>[s,YW]);
  const W=[[F.x,Z0,Z1,[...C.holes(P(FW),WW,WH),HD],FW],[F.z,X0,X1,C.holes(P(SW),WW,WH),SW],[F.b,Z0,Z1,[...C.holes(P(BW),WW,WH),[RZ[0],RZ[1],0,RH-.2]],BW],[F.n,X0,X1,C.holes(P(NW),WW,WH),NW]];
  const foot=(burnt=0)=>{ const o={cols:burnt?C.burn(C.GRANIT):[[186,174,150],[172,160,138],[198,186,162],[160,148,128]],len:1.0,h:FL/2,d1:.22,v:.24}; W.forEach(([f,a,b],i)=>C.wall(f,a,b,0,FL,'ashlar',{...o,holes:i===2?[[RZ[0],RZ[1],0,FL]]:i===0?[[PZ0,PZ1,0,FL-.2]]:[]})); [[F.k,RZ[0],RZ[1]],[F.k1,RX0,X0],[F.k0,RX0,X0],[F.p,PZ0,PZ1],[F.p1,X1,PX],[F.p0,X1,PX]].forEach(([f,a,b])=>C.wall(f,a,b,0,FL,'ashlar',o)); };
  const body=mt=>{ const y=gtop(Z1)-.05,g=extrude([[-Z1,FL],[Z1,FL],[Z1,y],[0,RY-.3],[-Z1,y]],X1-X0-.04,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; block(X0,X1,Z0,Z1,0,FL,mt); };
  const floor=(mt=m.slab)=>{ block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,FL-.05,mt); block(X1,PX-.05,PZ0+.05,PZ1-.05,0,FL-.05,mt); block(RX0+.1,X0,RZ[0]+.1,RZ[1]-.1,0,FL-.1,mt); };
  const steps=(q=[196,186,164])=>{ const L=[]; for(let k=0;k<3;k++) bb(L,PX+.1+k*.36,PX+.46+k*.36,0,FL-.08-k*.29,PC-1.15,PC+1.15,shade(q,.12)); mesh(L); };
  // open oak frame: posts, sill, rail, plate and braces, no plaster
  const frame=(f,a,b,y0,y1,{top,cols=RAW,hs=[]}={})=>{ const L=[],n=Math.max(1,Math.round((b-a)/1.3)),q=()=>shade(pick(cols),.18),t=s=>top?top(s):y1,ok=(s,u,v)=>!hs.some(h=>s>h[0]-.05&&s<h[1]+.05&&u<h[3]&&v>h[2]); for(let i=0;i<=n;i++){ const s=Math.min(b-.12,Math.max(a+.12,a+(b-a)*i/n)); if(t(s)-y0>.3&&ok(s,y0,t(s))) f.bb(L,s-.12,s+.12,y0,t(s),-.24,0,q()); } f.bb(L,a,b,y0,y0+.24,-.26,.02,q()); if(!top) f.bb(L,a,b,y1-.24,y1,-.26,.02,q()); [[a+.2,a+1.9],[b-.2,b-1.9]].forEach(([p,r])=>f.bar(L,[p,y0+.1],[r,Math.min(t(r),y1)-.2],.16,-.02,q())); mesh(L); };
  // oak porch: posts on stone stubs, beam, curved braces
  const posts=(cols=C.OAK,list=[PZ0+.25,PC-1.35,PC+1.35,PZ1-.25])=>{ const L=[],q=()=>shade(pick(cols),.14),x=PX-.25; list.forEach(z=>{ bb(L,x-.19,x+.19,FL-.05,PE,z-.19,z+.19,q()); [-1,1].forEach(e=>{ const z1=z+e*.85; if(z1<PZ0||z1>PZ1) return; L.push([bg([x,PE-1.1,z+e*.1],[x,PE-.55,z+e*.36],.12,.12,4),q()],[bg([x,PE-.6,z+e*.34],[x,PE-.12,z1],.12,.12,4),q()]); }); }); if(list.length>3){ bb(L,x-.2,x+.2,PE-.22,PE+.12,PZ0,PZ1,q()); [PZ0+.25,PZ1-.25].forEach(z=>bb(L,X1,x,PE-.22,PE+.1,z-.17,z+.17,q())); } mesh(L); };
  return {F,W,P,foot,body,floor,steps,frame,posts}; };

registerBuilding({ id:'fr-home-craftsman', name:'Norman Cottage', role:'Half-timbered cottage with a brown tile roof, green shutters and an oak porch · 2 × 2 tiles', dist:52, ty:4.4, seed:97,

build(H){
  const {m,face,block,bb,bx,mesh,shade,pick,bg}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, {flip}=C, L=[], Q=[], oak=()=>shade(pick(C.OAK),.14), sh=C.PINE;
  T.floor(); T.body(m.slab); T.foot(); block(RX0+.1,X0,RZ[0]+.1,RZ[1]-.1,0,RE,m.slab);
  // ---------- half-timbered walls on a stone foot, windows with green shutters ----------
  W.forEach(([f,a,b,h],i)=>C.colombage(f,a,b,FL,E,{holes:h,top:i%2?()=>gtop(Z1):null,step:1.3,mid:1.95,cross:.55}));
  W.forEach(([f,,,,S],i)=>C.fenetres(f,T.P(S),WW,WH,{style:'bois',k:.8,shut:sh,warm:i?.14:.25}));
  [F.x,F.b].forEach((f,i)=>{ const h=C.holes([[0,AY]],1.9,1.9); C.colombage(f,Z0,Z1,E,RY,{top:gtop,holes:h,step:1.3,mid:6.0,cross:.5}); f.bb(L,Z0,Z1,E-.16,E+.16,0,.4,oak()); for(let z=Z0+.6;z<Z1;z+=1.3) f.bb(L,z-.11,z+.11,E-.36,E-.14,0,.36,oak()); f.bb(L,-3.3,3.3,8.35,8.58,.1,.3,oak()); [-1,1].forEach(e=>f.bar(L,[e*3.0,6.2],[e*1.3,8.3],.17,.26,oak())); C.fenetres(f,[[0,AY]],1.9,1.9,{style:'bois',k:.8,shut:sh,ny:2,warm:.35}); });
  // ---------- brown tile roof, dormer, chimney ----------
  C.seamroof(RF.main);
  { const D=face('z',DZ),c=1.8,w=[[c-.62,7.55],[c+.62,7.55]],S1=face('x',DM[1]),S0=flip(face('x',DM[0])); bb(L,DM[0]+.05,DM[1]-.05,5.8,DT+.1,1.8,DZ-.02,[40,36,32]); C.colombage(D,DM[0],DM[1],6.3,DT+DR,{top:dtop,holes:C.holes(w,.95,1.35),step:.95,mid:6.85,cross:0,w:.17}); [S1,S0].forEach(f=>C.colombage(f,3.2,DZ,5.9,DT,{step:1.1,cross:0,w:.17})); C.fenetres(D,w,.95,1.35,{style:'bois',k:.7,warm:.3,ny:2}); C.seamroof(RF.dorm); }
  C.wall(face('z',CZ+.75),CX-1.25,CX+1.25,0,3.1,'ashlar',{len:1,h:.42,cols:[[186,174,150],[172,160,138],[198,186,162]]}); [face('x',CX+1.25),flip(face('x',CX-1.25))].forEach(f=>C.wall(f,Z1,CZ+.75,0,3.1,'ashlar',{len:1,h:.42,cols:[[186,174,150],[172,160,138]]})); block(CX-1.2,CX+1.2,Z1-.1,CZ+.7,0,3.1,m.slab); bb(L,CX-1.35,CX+1.35,3.1,3.35,Z1,CZ+.85,C.ST); C.cheminee(CX,CZ,3.2,CHT,{w:1.75,d:1.1,cols:C.NBRICK,pots:3});
  // ---------- open porch: oak posts and braces, stone parapet, timbered gable, glazed door ----------
  { T.posts(); for(const [a,b] of [[PZ0,PC-1.2],[PC+1.2,PZ1]]){ bb(L,PX-.4,PX-.05,FL-.05,FL+.85,a,b,[150,140,120]); C.wall(face('x',PX-.05),a,b,FL,FL+.8,'ashlar',{len:.9,h:.4,cols:[[186,174,150],[172,160,138],[198,186,162]]}); bb(L,PX-.48,PX+.05,FL+.8,FL+.95,a,b,shade(C.ST,.05)); } [PZ1-.35,PZ0+.02].forEach((z,i)=>{ bb(L,X1,PX-.1,FL-.05,FL+.8,z,z+.33,[150,140,120]); bb(L,X1,PX-.05,FL+.8,FL+.95,z-.05,z+.4,shade(C.ST,.05)); }); C.wall(face('z',PZ1-.02),X1,PX-.1,FL,FL+.8,'ashlar',{len:.9,h:.4,cols:[[186,174,150],[172,160,138],[198,186,162]]});
    for(let x=X1;x<PX-.1;x+=.87) for(let z=PZ0;z<PZ1-.1;z+=.9) bb(L,x+.02,x+.85,FL-.06,FL+.02,z+.02,z+.88,shade(pick([[176,112,84],[164,102,76],[186,122,92]]),.1));
    const G=face('x',PX-.1); bx(PX-.35,PX-.15,PE,PE+.1,PZ0,PZ1,m.slab); C.colombage(G,PZ0,PZ1,PE+.1,PE+PR,{top:ptop,step:1.0,mid:PE+1.1,cross:.2}); C.seamroof(RF.porch); T.steps(); C.portefen(F.x,PC,1.35,2.65,{y0:FL,q:sh,fr:C.OAK[0]}); FL&&bb(Q,X1+1.7,X1+2.0,PE-1.0,PE-.55,PC-.15,PC+.15,[255,222,150]); bb(L,X1+1.8,X1+1.9,PE-.55,PE+.1,PC-.05,PC+.05,C.RAIL); bb(L,X1,PX-.2,PE-.1,PE+.1,PC-.14,PC+.14,oak()); }
  // ---------- kitchen lean-to ----------
  { const w=[[-3.8,2.35],[-.6,2.35]]; C.colombage(F.k,RZ[0],RZ[1],FL,RE,{holes:C.holes(w,1.0,1.35),step:1.2,cross:.2}); C.fenetres(F.k,w,1.0,1.35,{style:'bois',k:.7,shut:sh}); [F.k1,F.k0].forEach(f=>C.colombage(f,RX0,X0,FL,RH,{top:ktop,step:1.25,cross:0})); C.seamroof(RF.kit); }
  C.downpipe(F.z,[X1-.45],.3,EY-.3,{r:.09,d:.3}); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot, floor joists and planks, the oak sills laid, the chimney base, stacks of oak and tiles
build1(H){
  const {m,block,bb,mesh,shade,pick,siteboard,at,cy,GEO}=H, C=FR(H), T=tools(H,C), L=[];
  T.foot(); T.floor(); for(let z=Z0+.6;z<Z1;z+=1.05) bb(L,X0+.2,X1-.2,FL-.08,FL+.12,z-.1,z+.1,shade(pick(RAW),.2)); for(let i=0;i<9;i++) for(let j=0;j<3;j++) if(i+j<7) bb(L,X0+.4+j*3,X0+3.3+j*3,FL+.12,FL+.22,Z0+.5+i*.95,Z0+1.4+i*.95,shade(C.WOOD[2],.2));
  [[X0,X1,Z1-.3,Z1],[X0,X1,Z0,Z0+.3],[X0,X0+.3,Z0,Z1],[X1-.3,X1,Z0,Z1]].forEach(([a,b,c,d])=>bb(L,a,b,FL,FL+.3,c,d,shade(RAW[1],.12))); [[X0+.15,Z0+.15],[X0+.15,-2],[X0+.15,Z1-.15]].forEach(([x,z],i)=>bb(L,x-.13,x+.13,FL+.2,FL+1.7,z-.13,z+.13,shade(RAW[0],.1))); C.cheminee(CX,CZ,0,2.4,{w:2.4,d:1.5,cols:C.GRANIT,burnt:0,pots:1});
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,6.7+i*.55,7.15+i*.55,FL+k*.34,FL+.28+k*.34,-3.6,-.2,shade(pick(RAW),.2)); for(let k=0;k<4;k++) for(let i=0;i<8;i++) bb(L,6.9+(k%2)*.1,7.7+(k%2)*.1,k*.4,k*.4+.36,4+i*.17,4.13+i*.17,shade(pick(C.BROWNTILE),.2));
  mesh(L); siteboard(8.6,-6.4,FL-.1);
},

// 2: the whole oak frame standing with bare rafters, chimney climbing, first plaster panels
build2(H){
  const {m,block,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], w=()=>shade(pick(RAW),.2);
  T.foot(); T.floor(); W.forEach(([f,a,b,h],i)=>T.frame(f,a,b,FL,i%2?gtop(Z1):E,{hs:h.filter(q=>q[2]<1.2)})); [F.x,F.b].forEach(f=>T.frame(f,Z0,Z1,E,RY,{top:gtop})); C.colombage(face('z',Z1-.02),X0+.1,-2.6,FL+.2,gtop(Z1)-.3,{q:RAW[1],step:1.3,mid:1.95});
  C.roofframe({...RF.main,step:1.25}); for(const x of [X0+.2,-2.6,1.7,X1-.2]) [-4.2,4.2].forEach(z=>{ bb(L,x-.13,x+.13,FL,gtop(z),z-.13,z+.13,w()); bb(L,x-.12,x+.12,7.9,8.15,-4.3,4.3,w()); }); [-4.2,0,4.2].forEach(z=>bb(L,X0,X1,E-.1,E+.12,z-.12,z+.12,w()));
  [DM[0]+.12,DM[1]-.12].forEach(x=>{ bb(L,x-.12,x+.12,5.6,DT,DZ-.24,DZ,w()); bb(L,x-.1,x+.1,DT-.2,DT,3.9,DZ,w()); }); bb(L,DM[0],DM[1],DT-.2,DT+.02,DZ-.24,DZ,w()); C.roofframe({...RF.dorm,step:.95}); C.cheminee(CX,CZ,0,8.6,{w:1.75,d:1.1,cols:C.NBRICK,pots:1});
  T.posts(RAW); C.roofframe({...RF.porch,step:1}); T.steps(); [RZ[0]+.15,-2.2,RZ[1]-.15].forEach(z=>bb(L,RX0+.05,RX0+.3,FL-.1,RE,z-.12,z+.12,w())); C.roofframe({...RF.kit,step:1.1});
  for(let k=0;k<4;k++) bb(L,7.2,9.3,k*.2,k*.2+.18,2.6+(k%2)*.1,4.2,w()); mesh(L); scaffold(F.z,-1.6,X1-.2,E-.6,.95); siteboard(8.8,6.4,0);
},

// 3: plaster in on the street side, bare frame and boards on the +Z side, tiles half laid, porch without its floor and parapet
build3(H){
  const {m,block,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], {flip}=C, w=()=>shade(pick(RAW),.2);
  T.foot(); T.floor(); T.body(m.slab); block(RX0+.1,X0,RZ[0]+.1,RZ[1]-.1,0,RE,m.slab); W.forEach(([f,a,b,h],i)=>{ C.colombage(f,a,b,FL,E,{holes:h,top:i%2?()=>gtop(Z1):null,step:1.3,mid:1.95,cross:.55,...(i===1?{q:RAW[1],cols:[[176,152,120],[166,142,112],[186,162,130]]}:{})}); h.forEach(q=>{ if(q[0]!==RZ[0]) f.bx(...q,0,.05,m.black); }); });
  C.fenetres(F.x,T.P(FW),WW,WH,{style:'bois',k:.8,shut:C.PINE}); C.fenetres(F.b,T.P(BW),WW,WH,{style:'bois',k:.8}); C.fenetres(F.n,T.P(NW),WW,WH,{style:'bois',k:.8}); [F.x,F.b].forEach(f=>{ C.colombage(f,Z0,Z1,E,RY,{top:gtop,holes:C.holes([[0,AY]],1.9,1.9),step:1.3,mid:6.0,cross:.5}); f.bb(L,Z0,Z1,E-.16,E+.16,0,.4,shade(C.OAK[0],.1)); f.bx(-.95,.95,AY-.95,AY+.95,0,.05,m.black); });
  C.roofframe({...RF.main,step:1.25,part:.52}); bb(L,DM[0]+.05,DM[1]-.05,5.8,DT,2.4,DZ-.05,[40,36,32]); C.colombage(face('z',DZ),DM[0],DM[1],6.3,DT,{q:RAW[1],step:.95,mid:6.85,cross:0,holes:[[.7,2.9,6.9,8.2]]}); C.colombage(face('x',DM[1]),3.2,DZ,5.9,DT,{q:RAW[1],step:1.1,cross:0}); C.roofframe({...RF.dorm,step:.95}); C.cheminee(CX,CZ,0,CHT,{w:1.75,d:1.1,cols:C.NBRICK,pots:1});
  T.posts(); C.colombage(face('x',PX-.1),PZ0,PZ1,PE+.1,PE+PR,{top:ptop,step:1.0,mid:PE+1.1,cross:.2}); C.roofframe({...RF.porch,step:1,part:.4}); T.steps(); C.colombage(F.k,RZ[0],RZ[1],FL,RE,{step:1.2}); [F.k1,F.k0].forEach(f=>C.colombage(f,RX0,X0,FL,RH,{top:ktop,step:1.25,cross:0})); C.roofframe({...RF.kit,step:1.1,part:.6});
  mesh(L); scaffold(F.z,-1.6,X1-.2,E-.6,.95); siteboard(8.8,6.4,0);
},

// burnt out: charred posts with sooty plaster between, the roof down to its rafters, chimney and stone foot stand, half the porch gone
destroyed1(H){
  const {m,block,bb,bg,mesh,shade,pick,rubble,scorch}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], q=()=>shade(pick(CHAR),.2);
  scorch(X0-.5,PX+.6,Z0-.4,Z1+.4); T.foot(1); T.floor(m.dark); const hf=[s=>s>1?8.0-Math.abs(s-2)*.75:5.2+Math.sin(s)*.5,s=>4.4-Math.abs(s-1)*.15,s=>7-Math.abs(s)*.4,s=>4.1]; W.forEach(([f,a,b,h],i)=>C.brokentimber(f,a,b,hf[i],{y0:FL,holes:h.filter(v=>v[0]!==RZ[0])}));
  [[F.x,FW],[F.z,[-1.6,4.4]]].forEach(([f,S])=>{ S.forEach(s=>{ [-1,1].forEach(e=>f.bb(L,s+e*.7-.1,s+e*.7+.1,YW-1,YW+1,0,.32,shade([120,104,86],.2))); f.bb(L,s-.85,s+.85,YW+.95,YW+1.15,0,.36,shade([120,104,86],.2)); f.bb(L,s-.85,s+.85,YW-1.15,YW-.95,0,.4,shade([150,140,122],.2)); }); C.shutters(f,[[S[0],YW]],WW,WH,[42,60,48],{t:.2}); });
  C.brokenroof({...RF.main,y:EY-.9,h:RY-EY-.3,keep:.48,drop:6}); for(const x of [X0+.4,-.6,X1-.4]) [-4.2,4.2].forEach(z=>bb(L,x-.15,x+.15,FL-.1,gtop(z)-.9,z-.15,z+.15,q())); C.cheminee(CX,CZ,0,CHT,{w:1.75,d:1.1,cols:C.NBRICK,burnt:1,pots:3});
  T.posts(CHAR,[PC+1.35,PZ1-.25]); bb(L,PX-.45,PX-.05,PE-.22,PE+.1,PC+1.0,PZ1,q()); C.brokenroof({...RF.porch,z0:PC+.6,y:PE-.1,h:1.7,kind:'gable',keep:.5,drop:1}); C.brokenroof({...B,kind:'lean',A:[PX+.7,.7,PC-.2],B:[PX+.7,.7,PZ0-.1],C:[X1+.1,3.9,PZ0-.1],D:[X1+.1,4.1,PC-.2],keep:.7,band:0}); T.steps([118,112,100]);
  C.brokentimber(F.k,RZ[0],RZ[1],s=>2.8,{y0:FL}); C.brokentimber(F.k1,RX0,X0,s=>3,{y0:FL}); { const S=[]; for(let x=-3;x<.4;x+=.95) F.z.bb(S,x+.04,x+.91,3.98,4.24,.3,.46,[1,1,1]); F.z.bb(L,-3.1,.5,3.92,4.3,0,.32,[60,54,48]); mesh(S.map(e=>e[0]),m.team); }
  mesh(L); C.tilefall(X1+.2,PX+.6,1.2,Z1,18,'brown'); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3,190,{ember:.08}); rubble(RX0+.3,X0,RZ[0]+.3,RZ[1]-.3,1.5,40);
},

// low heap of charred oak, plaster and brown tiles inside the stone foot, the chimney stump, the porch steps
destroyed2(H){
  const {m,block,bb,bg,mesh,shade,pick,rubble,scorch,R,J}=H, C=FR(H), T=tools(H,C), {W}=T, L=[], HEAP={cols:[...CHAR,[92,68,48],[104,70,54],[86,58,46],[170,160,140],[150,140,122]]};
  scorch(X0-.5,PX+.6,Z0-.4,Z1+.4); T.foot(1); T.floor(m.dark); [1.7,1.5,2.0,2.3].forEach((t,i)=>{ const [f,a,b]=W[i]; C.brokentimber(f,i?a:PZ1,b,s=>t+Math.sin(s*1.3)*.4,{y0:FL}); }); C.cheminee(CX,CZ,0,3.6,{w:1.75,d:1.1,cols:C.NBRICK,burnt:2}); T.steps([112,107,96]);
  for(let i=0;i<18;i++){ const x=-5+R()*9,z=-6.6+R()*13,a=R()*3.14,l=1.3+R()*1.2,y=1.1+R()*1.2; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1),z+Math.sin(a)*l],.17,.17,4),shade(pick(CHAR),.25)]); } L.push([bg([PX-.8,FL+.1,-2.4],[PX-2.4,FL+.2,.1],.18,.18,4),CHAR[1]]);
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,2.7,320,HEAP); rubble(X1,PX-.3,PZ0+.3,PZ1-.3,1.5,60,HEAP); C.tilefall(X0+.6,X1+1,Z0+.8,Z1-.4,90,'brown',2.0);
}});
}
