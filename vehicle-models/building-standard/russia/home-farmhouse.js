// Northern Russian farmhouse (ru-home-farmhouse), 2 × 2 tiles: the Russian counterpart of the Farmhouse on the same plan.
// Kept: a tall house with a steep roof whose long side faces the sun, a full-length porch along the front, a gable over the door, the
// farm wing running off the +Z side, a big chimney at the far end, the windpump with its turning wheel and tub on the sunny corner.
// Russian: dark round logs with crossed corners, house and barn under one long grey board roof with a carved horse head on the ridge,
// a small mezzanine with a balcony over the porch, white carved window frames, a log ramp up to the hayloft gate, a timber pump tower.
{
// ---------- shared by every state (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, FL=.8, F2=4.8, E=8.4, RI=5.4, OV=.7, XC=(X0+X1)/2;     // house, floors, eaves, ridge rise
const WX1=3.3, WZ1=11.0, LOFT=3.3, RZ=[6.6,9.6], RX=6.9;            // barn: front wall, end, loft floor, ramp
const MZ=[-3.3,.7], MC=-1.3, ME=10.1, MX=5.05;                       // mezzanine: ends, centre, eaves, front (clear of the main eave)
const PX=6.9, PY=4.75, PY1=4.0, PZ0=-8.4, PZ1=5.0;                   // porch: outer edge, roof at wall and at edge
const CHX=-.9, CHZ=-5.9, CHT=E+RI+1.9;                               // chimney
const WP=[7.7,-6.6], WPH=16.4, WPB=1.15, WPT=.34;                    // windpump
const POSTS=[PZ0+.3,-5.6,-2.85,.25,2.6,PZ1-.3], GWIN=[-6.4,-3.9,1.4,3.6], UWIN=[-6.4,-4.3,1.7,3.7], WW=1.0, WH=1.75, Y1=2.75, Y2=6.55;
const LOGD=[[118,84,56],[106,74,49],[130,94,64],[96,66,43]], GREYB=[[122,121,117],[114,113,110],[130,128,123],[106,105,103]], RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[52,42,36],[66,52,42],[40,35,32]], OCH=[214,172,84], REDW=[150,58,44];
const RT={cols:GREYB,tw:.5,th:4.2,seam:0,s:.9,trim:[230,226,214]};
const roofs={ main:{...RT,x0:X0,x1:X1,z0:Z0,z1:WZ1,y:E,h:RI,over:OV,kind:'gable',ax:'z',carved:1,gable:'boards',gcols:LOGD,snow:0},
  mezz:{...RT,x0:.9,x1:MX,z0:MZ[0],z1:MZ[1],y:ME,h:2.5,over:.55,kind:'gable',ax:'x',carved:1,gable:'boards',gcols:[[108,152,132],[98,141,122],[118,163,142]],s:.7,band:0,snow:0,tw:.45},
  porch:{...RT,kind:'lean',A:[PX+.45,PY1+.1,PZ1+.3],B:[PX+.45,PY1+.1,PZ0-.3],C:[X1+.05,PY+.25,PZ0-.3],D:[X1+.05,PY+.25,PZ1+.3],s:.7,snow:0,th:3.4} };
const frontH=C=>[...C.holes(GWIN.map(z=>[z,Y1]),WW,WH),...C.holes(UWIN.map(z=>[z,Y2]),WW,WH),[MC-.8,MC+.8,FL,FL+2.8]];
const GATEH=[RZ[0]+.35,RZ[1]-.35,LOFT,LOFT+3.4];

const tools=(H,C)=>{ const {THREE,bg,at,bb,shade,pick,mesh,face,GEO,m,PI,cy}=H;
  // carved horse head on the ridge log: outline in (outward, up), 0.36 thick
  const HORSE=[[-.9,-.32],[.1,-.32],[.62,.05],[.86,.62],[.9,1.05],[1.42,.8],[1.6,1.02],[1.12,1.52],[1.0,1.9],[.82,1.62],[.46,1.36],[.26,.82],[.0,.45],[-.9,.28]];
  const horse=(z,dir,y=E+RI+.18,qs=[196,186,164])=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(HORSE.map(([a,b])=>new THREE.Vector2(a,b))),{depth:.38,bevelEnabled:false}); g.translate(0,0,-.19); g.rotateY(-PI/2*dir); g.translate(XC,y,z); return [g,qs]; };
  const ridge=(q=GREYB)=>{ const L=[],a=Z0-OV+.1,b=WZ1+OV-.1,n=6; for(let i=0;i<n;i++) L.push([bg([XC,E+RI+.2,a+(b-a)*i/n],[XC,E+RI+.2,a+(b-a)*(i+1)/n-.03],.27,.27,8),shade(pick(q),.12)]); L.push(horse(b-.7,1),horse(a+.85,-1)); for(let i=1;i<9;i++) L.push([at(cy(.07,.07,.5,5),XC,E+RI+.6,a+(b-a)*i/9),shade(LOGD[0],.1)]); mesh(L); };
  // timber pump tower: four log legs, girts and braces up to height h
  const [px,pz]=WP, wd=y=>WPB+(WPT-WPB)*y/WPH, CC=[[1,1],[1,-1],[-1,-1],[-1,1]];
  const tower=(h,cols=LOGD,lean)=>{ const G=[],P=lean||((i,j,y)=>[px+i*wd(y),y,pz+j*wd(y)]),n=Math.round(h/WPH*6); CC.forEach(([i,j])=>{ G.push([bg(P(i,j,0),P(i,j,h),.15,.11,7),shade(pick(cols),.12)]); bb(G,px+i*WPB-.26,px+i*WPB+.26,0,.3,pz+j*WPB-.26,pz+j*WPB+.26,[150,144,136]); }); for(let k=1;k<=n;k++){ const y=h*k/n,y0=h*(k-1)/n; CC.forEach(([i,j],q)=>{ const [a,b]=CC[(q+1)%4]; G.push([bg(P(i,j,y),P(a,b,y),.085,.085,5),shade(pick(cols),.15)],[bg(k%2?P(i,j,y0):P(a,b,y0),k%2?P(a,b,y):P(i,j,y),.06,.06,5),shade(pick(cols),.2)]); }); } mesh(G); };
  const tub=(q=C.LOG)=>{ const S=[],x=px,z=pz+2.6; for(let k=0;k<16;k++){ const a=k/16*PI*2; S.push([at(GEO(.42,.9,.12),x+Math.cos(a)*1.1,.45,z+Math.sin(a)*1.1,0,-a+PI/2,0),shade(pick(q),.14)]); } [.2,.66].forEach(y=>{ for(let k=0;k<16;k++){ const a=k/16*PI*2; S.push([at(GEO(.46,.1,.05),x+Math.cos(a)*1.18,y,z+Math.sin(a)*1.18,0,-a+PI/2,0),[74,76,78]]); } }); mesh(S); H.add(cy(1.06,1.06,.75,16),m.black,x,.4,z); H.add(cy(1.02,1.02,.05,16),m.signG,x,.76,z); };
  const deck=(cols=C.LOG)=>{ const D=[]; H.block(X1,PX-.1,PZ0,PZ1,0,FL-.12,m.dark); C.logs(face('x',PX-.1),PZ0,PZ1,0,FL-.1,{cols:cols===C.LOG?LOGD:cols,r:.2}); C.logs(face('z',PZ1),X1,PX-.1,0,FL-.1,{cols:cols===C.LOG?LOGD:cols,r:.2}); C.logs(C.flip(face('z',PZ0)),X1,PX-.1,0,FL-.1,{cols:cols===C.LOG?LOGD:cols,r:.2}); for(let z=PZ0-.05;z<PZ1;z+=.4) bb(D,X1,PX+.12,FL-.12,FL,z,Math.min(PZ1+.05,z+.37),shade(pick(cols),.16)); mesh(D); };
  // log ramp up to the hayloft
  const ramp=(cols=LOGD)=>{ const L=[],a=[RX+.1,.12],b=[WX1,LOFT],n=14; for(let i=0;i<n;i++){ const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,y,RZ[0]+.1],[x,y,RZ[1]-.1],.16,.16,7),shade(pick(cols),.2)]); } for(const z of [RZ[0]+.15,RZ[1]-.15]){ L.push([bg([a[0],.2,z],[b[0],b[1]+.18,z],.17,.17,7),shade(cols[1],.1)]); for(const t of [.35,.68,.97]){ const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,0,z],[x,y,z],.17,.17,7),shade(cols[0],.1)]); } } mesh(L); };
  const plinth=(cols=C.GRANITE)=>{ const o={cols,len:1,h:.38,d1:.24},{flip}=C; C.brick(face('x',X1),Z0,Z1,0,FL,o); C.brick(face('x',WX1),Z1,WZ1,0,.6,o); C.brick(face('z',WZ1),X0,WX1,0,.6,o); C.brick(flip(face('x',X0)),Z0,WZ1,0,.6,o); C.brick(flip(face('z',Z0)),X0,X1,0,FL,o); };
  return {horse,ridge,tower,tub,deck,ramp,plinth,wd}; };

registerBuilding({ id:'ru-home-farmhouse', name:'Russian Northern Farmhouse', role:'Dark log house and barn under one roof, with porch and windpump · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the windpump wheel turns slowly in the breeze; 18 blades in two alternating colours, so two blade pitches loop seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },

build(H){
  const {m,face,block,bb,bx,bg,mesh,shade,pick,cy,at,GEO,PI}=H, C=RU(H), RF=roofs, T=tools(H,C), {flip}=C, L=[], Q=[], lg={cols:LOGD,r:.25}, wv={style:'carved',k:.72,ny:2};
  const FX=face('x',X1), BX=flip(face('x',X0)), FZ=face('z',WZ1), NZ=flip(face('z',Z0)), WF=face('x',WX1);
  // ---------- house: dark round logs, crossed corners, white carved windows ----------
  block(X0+.1,X1-.1,Z0+.1,Z1-.05,0,E+.4,m.dark); block(X0+.1,WX1-.1,Z1-.1,WZ1-.1,0,E+.4,m.dark); T.plinth(); const pf=GWIN.map(z=>[z,Y1]).concat(UWIN.map(z=>[z,Y2])), pb=C.grid([-6.2,-2.6,1.2],[Y1,Y2]), pn=C.grid([-3.1,2.1],[Y1,Y2]);
  C.logs(FX,Z0,Z1,FL,E+.3,{...lg,holes:frontH(C)}); C.logs(BX,Z0,Z1,.6,E+.3,{...lg,holes:C.holes(pb,WW,WH)}); C.logs(NZ,X0,X1,FL,E+.1,{...lg,holes:C.holes(pn,WW,WH)}); C.windows(FX,pf,WW,WH,{...wv,warm:.25}); C.windows(BX,pb,WW,WH,wv); C.windows(NZ,pn,WW,WH,wv);
  [[X1,Z0,1,-1,FL,E],[X1,Z1,1,1,FL,E],[X0,Z0,-1,-1,.6,E]].forEach(([x,z,i,j,a,b])=>C.logcorner(x,z,a,b,i,j,{cols:LOGD}));
  // ---------- barn under the same roof: logs below, weathered boards above, hayloft gate and its ramp ----------
  { C.logs(WF,Z1+.1,WZ1,.6,LOFT+.2,{...lg,holes:[[Z1+.1,Z1+.2,0,0]]}); C.boards(WF,Z1+.1,WZ1,LOFT+.2,E+.9,{cols:GREYB,vert:1,w:.4,holes:[GATEH]}); WF.bb(L,Z1,WZ1,LOFT+.1,LOFT+.36,0,.36,shade(LOGD[1],.1)); C.logs(BX,Z1,WZ1,.6,LOFT+.2,lg); C.boards(BX,Z1,WZ1,LOFT+.2,E+.3,{cols:GREYB,vert:1,w:.4}); C.logcorner(WX1,WZ1,.6,E-.1,1,1,{cols:LOGD}); C.logcorner(X0,WZ1,.6,E-.1,-1,1,{cols:LOGD});
    WF.bx(GATEH[0],GATEH[1],GATEH[2],GATEH[3],0,.05,m.black); const G=[],n=8,w=(GATEH[1]-GATEH[0])/n; for(let i=0;i<n;i++) WF.bb(G,GATEH[0]+i*w+.02,GATEH[0]+(i+1)*w-.02,LOFT+.1,GATEH[3]-.05,.06,.18,shade(pick(C.LOG),.14)); [LOFT+.6,LOFT+2.5].forEach(y=>WF.bb(G,GATEH[0]+.05,GATEH[1]-.05,y,y+.2,.18,.28,[58,56,54])); WF.bar(G,[GATEH[0]+.1,LOFT+.75],[(GATEH[0]+GATEH[1])/2-.05,LOFT+2.5],.18,.28,LOGD[0]); WF.bar(G,[GATEH[1]-.1,LOFT+.75],[(GATEH[0]+GATEH[1])/2+.05,LOFT+2.5],.18,.28,LOGD[0]); [GATEH[0]-.15,GATEH[1]+.15].forEach(s=>WF.bb(G,s-.15,s+.15,LOFT,GATEH[3]+.15,0,.34,LOGD[2])); WF.bb(G,GATEH[0]-.4,GATEH[1]+.4,GATEH[3]+.02,GATEH[3]+.32,0,.42,LOGD[2]); mesh(G); T.ramp();
    // gable end: small windows, a byre door, hay door under the peak
    const pw=[[-3.2,2.55],[1.5,2.55],[-3.2,6.4],[-.85,6.4],[1.5,6.4]]; C.logs(FZ,X0,WX1,.6,E+.1,{...lg,holes:[...C.holes(pw.slice(0,2),.95,1.4),...C.holes(pw.slice(2),WW,WH),[-1.65,-.05,0,3.0]]}); C.windows(FZ,pw.slice(0,2),.95,1.4,{...wv,k:.6}); C.windows(FZ,pw.slice(2),WW,WH,wv); C.doors(FZ,-.85,1.35,2.45,{y0:.35,n:1,q:[92,62,42],glassy:0,fr:LOGD[2]}); bb(L,-1.8,.1,0,.32,WZ1,WZ1+.7,shade(C.GRANITE[0],.1)); }
  // ---------- one long board roof, ridge log with horse heads, carved gables ----------
  C.seamroof({...RF.main,gholes:C.holes([[XC,E+2.1]],1.1,1.5)}); T.ridge(); [FZ,NZ].forEach(F=>{ const e=F===FZ?WX1:X1; C.windows(F,[[XC,E+2.1]],1.1,1.5,wv); F.bb(L,X0-.1,X1+.1,E-.05,E+.22,0,.42,RT.trim); C.lace(F,X0,X1,E-.02,{h:.5,d:.3,q:RT.trim}); }); bb(L,WX1-.1,X1+.15,E-.3,E+.05,Z1,WZ1+.1,shade(LOGD[1],.08)); for(let z=Z1+.8;z<WZ1;z+=1.4) L.push([bg([WX1+.1,E-1.1,z],[X1+.4,E-.25,z],.1,.1,6),LOGD[2]]);
  C.chimney(CHX,CHZ,E+3,CHT,{w:1.7,d:1.5,cols:C.WHITEW,hq:[[92,92,92],[80,81,82]]});
  // ---------- mezzanine: board front, one carved window, balcony on brackets over the porch ----------
  { const F=face('x',MX),q=RF.mezz.gcols; block(.8,MX-.05,MZ[0]+.05,MZ[1]-.05,E-1.6,ME+.1,m.dark); C.boards(F,MZ[0],MZ[1],E-1.6,ME+.1,{cols:q,holes:[[MC-.75,MC+.75,E-1.2,ME-.1]]}); [[MZ[1],1],[MZ[0],-1]].forEach(([z,s])=>{ const f=s>0?face('z',z):flip(face('z',z)); C.boards(f,X1,MX,E-1.6,ME+.1,{cols:q}); C.boards(f,.9,X1,E+.3,ME+.1,{cols:q}); F.bb(L,Math.min(z,z-s*.35),Math.max(z,z-s*.35),E-1.6,ME,0,.26,RT.trim); }); C.doors(F,MC,1.3,2.55,{y0:E-1.15,n:2,q:[70,112,98]}); C.seamroof(RF.mezz); C.lace(F,MZ[0],MZ[1],ME+.05,{h:.5,d:.22,q:RT.trim}); { const S=[]; for(let i=0;i<7;i++){ const t=PI*(i+.5)/7; F.bar(S,[MC+Math.cos(t)*.4,ME+.5+Math.sin(t)*.4],[MC+Math.cos(t)*1.05,ME+.5+Math.sin(t)*1.05],.15,.24,i%2?RT.trim:OCH); } mesh(S); }
    const y=E-1.35,b=MX+1.15; bb(L,X1,b,y-.18,y,MZ[0]-.05,MZ[1]+.05,shade(C.LOG[1],.1)); C.railing(face('x',b-.12),MZ[0]+.1,MZ[1]-.1,y,{h:.95,q:RT.trim,q2:q[0]}); [MZ[0]+.1,MZ[1]-.1].forEach(z=>C.railing(face('z',z),MX+.1,b-.15,y,{h:.95,q:RT.trim,q2:q[0]})); C.lace(face('x',b),MZ[0],MZ[1],y-.12,{h:.42,d:.1,q:RT.trim}); C.turnedposts([[b-.15,MZ[0]+.12],[b-.15,MZ[1]-.12]],y,ME+.05,.14,{q:RT.trim}); [MZ[0]+.2,MZ[1]-.2].forEach(z=>L.push([bg([X1+.15,y-1.35,z],[b-.2,y-.15,z],.13,.13,6),LOGD[2]])); }
  // ---------- full-length porch: turned posts, rail, board roof, steps ----------
  { T.deck(); C.turnedposts(POSTS.map(z=>[PX-.25,z]),FL,PY1,.2,{q:RT.trim}); bb(L,PX-.45,PX-.05,PY1-.25,PY1+.1,PZ0,PZ1,shade(LOGD[2],.08)); C.lace(face('x',PX-.05),PZ0,PZ1,PY1-.12,{h:.42,d:.1,q:RT.trim}); const F=face('x',PX-.25); POSTS.slice(0,-1).forEach((a,i)=>{ if(i!==2) C.railing(F,a+.18,POSTS[i+1]-.18,FL,{h:.95,q:RT.trim,q2:RF.mezz.gcols[0]}); }); [[PZ1-.3],[PZ0+.3]].forEach(([z])=>C.railing(face('z',z),X1+.3,PX-.4,FL,{h:.95,q:RT.trim,q2:RF.mezz.gcols[0]})); C.seamroof(RF.porch); H.stairs(face('x',PX+.1),MC-1.2,MC+1.2,0,3,FL/3,.4,[150,116,80]); C.doors(FX,MC,1.4,2.55,{y0:FL,q:[92,58,40]}); [-1.05,1.05].forEach(e=>FX.bb(Q,MC+e-.13,MC+e+.13,FL+1.9,FL+2.3,.2,.5,[255,222,150])); }
  // ---------- windpump: timber tower, bladed wheel facing the sun, tail vane, plank tub ----------
  { const [x,z]=WP,G=[],hy=WPH+.75; T.tower(WPH); bb(G,x-.65,x+.65,WPH-.1,WPH+.08,z-.65,z+.65,shade(C.LOG[1],.1)); bb(G,x-.4,x+.6,WPH+.05,hy+.25,z-.28,z+.28,[90,96,100]); G.push([bg([x+.6,hy,z],[x+1.05,hy,z],.14,.14,8),[70,74,78]]);
    const W=[]; for(let k=0;k<18;k++){ const a=k/18*PI*2; W.push([at(GEO(.06,1.5,.34),x+1.1,hy+Math.cos(a)*1.25,z+Math.sin(a)*1.25,a,0,0),k%2?[232,230,222]:REDW]); } for(const r of [.55,1.95]) for(let k=0;k<18;k++){ const a=k/18*PI*2,a2=(k+1)/18*PI*2; W.push([bg([x+1.1,hy+Math.cos(a)*r,z+Math.sin(a)*r],[x+1.1,hy+Math.cos(a2)*r,z+Math.sin(a2)*r],.035,.035,4),[150,156,158]]); }
    { const g=H.group(x+1.1,hy,z); g.name='wheel'; const M=H.merge(W); M.translate(-(x+1.1),-hy,-z); H.add(M,m.any,0,0,0,g); } G.push([at(cy(.22,.22,.3,10),x+1.12,hy,z,0,0,PI/2),[60,62,64]]);
    G.push([bg([x-.4,hy,z],[x-3.0,hy+.2,z],.07,.07,5),LOGD[1]]); bb(G,x-3.9,x-2.5,hy-.55,hy+.75,z-.04,z+.04,[222,216,200]); mesh(G); { const F=face('z',z+.05),V=[]; F.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,0,.06,[1,1,1]); F.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,-.14,-.08,[1,1,1]); H.add(H.merge(V.map(e=>e[0])),m.team); }
    L.push([bg([x,1.1,z],[x,WPH,z],.05,.05,4),[70,74,78]]); bb(L,x-.25,x+.25,0,1.4,z-.25,z+.25,[70,96,84]); L.push([bg([x,1.0,z+.2],[x,1.0,z+1.6],.07,.07,6),[70,74,78]]); T.tub(); }
  mesh(L); mesh(Q,m.sign);
},

// 1: boulder footing, floor joists, the first crowns of fresh logs, a log pile, boards and the pump's four pads
build1(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,at,cy}=H, C=RU(H), T=tools(H,C), {flip}=C, L=[], o={cols:RAW,r:.25};
  T.plinth(); block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,m.slab); block(X0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.slab); for(let z=Z0+.5;z<WZ1;z+=1) bb(L,X0+.2,(z<Z1?X1:WX1)-.2,FL-.15,FL+.12,z-.1,z+.1,shade(pick(C.WOOD),.2)); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,X0+.4+j*2.6,X0+2.9+j*2.6,FL+.12,FL+.22,Z0+.6+i*1.2,Z0+1.7+i*1.2,shade(C.WOOD[2],.2));
  C.logs(face('x',X1),Z0,-1,FL,FL+1.4,o); C.logs(face('x',X1),-1,Z1,FL,FL+.46,o); C.logs(face('x',WX1),Z1,WZ1,.6,1.5,o); C.logs(face('z',WZ1),X0,WX1,.6,1.5,o); C.logs(flip(face('x',X0)),Z0,WZ1,.6,2,o); C.logs(flip(face('z',Z0)),X0,X1,FL,FL+1.4,o); C.logcorner(X1,Z0,FL,FL+1.4,1,-1,o); C.logcorner(WX1,WZ1,.6,1.5,1,1,o); C.logcorner(X0,WZ1,.6,1.5,-1,1,o); C.logcorner(X0,Z0,.6,2,-1,-1,o);
  { const P=[]; for(let k=0;k<3;k++) for(let i=0;i<5-k;i++) P.push([at(cy(.26,.26,5,8),5.0+(i+k/2)*.54,.26+k*.45,.9,Math.PI/2),shade(pick(RAW),.2)]); mesh(P); } for(let k=0;k<5;k++) bb(L,4.8,7.4,k*.16,k*.16+.14,6.8,8.2,shade(pick(GREYB),.15)); for(const i of [-1,1]) for(const j of [-1,1]) bb(L,WP[0]+i*WPB-.26,WP[0]+i*WPB+.26,0,.3,WP[1]+j*WPB-.26,WP[1]+j*WPB+.26,[150,144,136]); [PZ0+.3,-2.85,2.6].forEach(z=>bb(L,PX-.55,PX-.05,0,FL-.1,z-.25,z+.25,shade(C.GRANITE[0],.2)));
  mesh(L); siteboard(7.6,4.8,0);
},

// 2: fresh log walls to the upper floor, posts above, the whole long roof as rafters, porch posts, half the pump tower
build2(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), {flip}=C, L=[], o={cols:RAW,r:.25}, W=()=>shade(pick(C.WOOD),.22);
  T.plinth(); block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,m.slab); block(X0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.slab); C.logs(face('x',X1),Z0,Z1,FL,F2+.6,{...o,holes:frontH(C)}); C.logs(face('x',WX1),Z1,WZ1,.6,LOFT+.2,o); C.logs(face('z',WZ1),X0,WX1,.6,F2,{...o,holes:[[-1.65,-.05,0,3],...C.holes([[-3.2,2.55],[1.5,2.55]],.95,1.4)]}); C.logs(flip(face('x',X0)),Z0,WZ1,.6,F2+.6,o); C.logs(flip(face('z',Z0)),X0,X1,FL,F2+.6,o); [[X1,Z0,1,-1,F2+.6],[X1,Z1,1,1,F2+.6],[WX1,WZ1,1,1,LOFT],[X0,WZ1,-1,1,F2],[X0,Z0,-1,-1,F2+.6]].forEach(([x,z,i,j,h])=>C.logcorner(x,z,FL,h,i,j,o)); bb(L,X0+.1,X1-.1,F2-.15,F2+.05,Z0+.1,Z1-.1,shade(C.WOOD[2],.12)); bb(L,X0+.1,WX1-.1,LOFT-.1,LOFT+.1,Z1,WZ1-.1,shade(C.WOOD[2],.12));
  const st=(ax,p,a,b,y0)=>{ const F=face(ax,p-.12); for(let s=a;s<=b+.01;s+=(b-a)/Math.round((b-a)/1.5)) F.bb(L,s-.12,s+.12,y0,E,0,.24,W()); F.bb(L,a,b,E-.22,E+.05,0,.28,W()); F.bar(L,[a+.1,y0+.1],[a+2,E-.2],.16,.2,W()); F.bar(L,[b-.1,y0+.1],[b-2,E-.2],.16,.2,W()); }; st('x',X1-.15,Z0+.2,Z1-.2,F2+.4); st('x',X1-.15,Z1+.4,WZ1-.15,E-.3); st('x',WX1-.15,Z1+.2,WZ1-.2,LOFT); st('x',X0+.25,Z0+.2,WZ1-.2,F2+.4); st('z',WZ1-.15,X0+.2,WX1-.2,F2-.1); st('z',Z0+.25,X0+.2,X1-.2,F2+.4); for(let z=Z1+.5;z<=WZ1;z+=1.9) bb(L,WX1-.2,X1+.1,E-.3,E-.08,z-.1,z+.1,W());
  C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.mezz,step:1}); [MZ[0]+.15,MZ[1]-.15].forEach(z=>{ bb(L,X1-.2,MX,E-1.6,E-1.35,z-.12,z+.12,W()); bb(L,MX-.24,MX,E-1.6,ME,z-.12,z+.12,W()); bb(L,1.4,MX,ME-.2,ME,z-.1,z+.1,W()); }); C.chimney(CHX,CHZ,FL,E+RI+.4,{w:1.7,d:1.5,hood:0});
  T.deck(); POSTS.forEach(z=>bb(L,PX-.4,PX-.1,FL-.1,PY1,z-.15,z+.15,W())); bb(L,PX-.45,PX-.05,PY1,PY1+.25,PZ0,PZ1,W()); T.tower(8.2,RAW);
  mesh(L); scaffold(flip(face('x',X0)),Z0+.4,Z1-.4,E-1,.35); siteboard(7.9,6.2,0);
},

// 3: walls of weathered logs with the windows in, half the roof boarded, the mezzanine framed, the ramp laid, the pump tower without its wheel
build3(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), {flip}=C, L=[], lg={cols:LOGD,r:.25}, W=()=>shade(pick(C.WOOD),.22), FX=face('x',X1), WF=face('x',WX1), FZ=face('z',WZ1);
  T.plinth(); block(X0+.1,X1-.1,Z0+.1,Z1-.05,0,E,m.dark); block(X0+.1,WX1-.1,Z1-.1,WZ1-.1,0,E,m.dark); C.logs(FX,Z0,Z1,FL,E,{...lg,holes:frontH(C)}); C.windows(FX,GWIN.map(z=>[z,Y1]),WW,WH,{style:'carved',k:.72,ny:2}); UWIN.forEach(z=>FX.bx(z-.55,z+.55,Y2-.9,Y2+.9,0,.05,m.black)); FX.bx(MC-.8,MC+.8,FL,FL+2.8,0,.05,m.black); C.logs(WF,Z1,WZ1,.6,LOFT+.2,lg); C.boards(WF,Z1+.1,GATEH[1]+.2,LOFT+.2,E,{cols:GREYB,vert:1,w:.4,holes:[GATEH]}); WF.bx(GATEH[0],GATEH[1],GATEH[2],GATEH[3],0,.05,m.black); for(let z=GATEH[1]+.3;z<WZ1;z+=.8) WF.bb(L,z,z+.2,LOFT+.2,E,0,.2,W()); T.ramp(RAW);
  C.logs(FZ,X0,WX1,.6,E,{...lg,holes:[[-1.65,-.05,0,3],...C.holes([[-3.2,2.55],[1.5,2.55]],.95,1.4),...C.holes([[-3.2,6.4],[-.85,6.4],[1.5,6.4]],WW,WH)]}); C.logs(flip(face('x',X0)),Z0,WZ1,.6,E,lg); C.logs(flip(face('z',Z0)),X0,X1,FL,E,lg); [[X1,Z0,1,-1],[X1,Z1,1,1],[WX1,WZ1,1,1],[X0,WZ1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>C.logcorner(x,z,.7,E,i,j,{cols:LOGD}));
  C.roofframe({...RF.main,step:1.2,part:.5}); for(let x=X0+.5;x<X1;x+=1) FZ.bb(L,x-.09,x+.09,E,E+RI*(1-Math.abs(x-XC)/5.2)-.25,-.3,-.1,W()); bb(L,WX1-.1,X1+.1,E-.3,E,Z1,WZ1,W()); C.chimney(CHX,CHZ,E,CHT,{w:1.7,d:1.5,cols:C.WHITEW,hood:0}); [MZ[0]+.15,MZ[1]-.15].forEach(z=>{ bb(L,X1-.2,MX,E-1.6,E-1.35,z-.12,z+.12,W()); bb(L,MX-.24,MX,E-1.6,ME,z-.12,z+.12,W()); bb(L,1.4,MX,ME-.2,ME,z-.1,z+.1,W()); }); C.boards(face('x',MX),MZ[0],MZ[1],E-1.6,E,{cols:RF.mezz.gcols}); C.roofframe({...RF.mezz,step:.9});
  T.deck(); C.turnedposts(POSTS.map(z=>[PX-.25,z]),FL,PY1,.2,{q:RT.trim}); bb(L,PX-.45,PX-.05,PY1-.05,PY1+.15,PZ0,PZ1,shade(LOGD[2],.08)); C.roofframe({...RF.porch,step:1.1}); T.tower(WPH); bb(L,WP[0]-.65,WP[0]+.65,WPH-.1,WPH+.08,WP[1]-.65,WP[1]+.65,shade(C.LOG[1],.1));
  mesh(L); scaffold(FZ,X0,WX1,E-.6,.2); siteboard(7.9,6.0,0);
},

// burnt out: charred log walls, the long roof down to its rafters, the white chimney standing, the pump tower snapped over the porch
destroyed1(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,J,PI}=H, C=RU(H), RF=roofs, T=tools(H,C), {flip}=C, L=[], o={y0:.6,r:.25}, OG={...o,boards:GREYB};
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.5); T.plinth(C.burn(C.GRANITE)); block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,m.dark); block(X0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.dark);
  C.brokenlogs(face('x',X1),Z0,Z1,s=>s<-3?7.4+s*.1:5.6+Math.sin(s*1.2)*1.1,{...o,holes:frontH(C)}); C.brokenlogs(face('x',WX1),Z1,WZ1,s=>5.0+Math.sin(s*1.4)*1.0,{...OG,holes:[GATEH]}); C.brokenlogs(face('z',WZ1),X0,WX1,s=>7.4-Math.abs(s+1.5)*.7,{...o,holes:[[-1.65,-.05,0,3],...C.holes([[-3.2,2.55],[1.5,2.55]],.95,1.4),...C.holes([[-3.2,6.2],[-.85,6.2]],WW,WH)]}); C.brokenlogs(flip(face('x',X0)),Z0,WZ1,s=>6.8+Math.cos(s*.7)*1.1,o); C.brokenlogs(flip(face('z',Z0)),X0,X1,s=>7.6-Math.abs(s)*.3,o);
  { const S=[],q=()=>shade([160,152,138],.2),fr=(F,s,y)=>{ [-1,1].forEach(e=>F.bb(S,s+e*.62-.11,s+e*.62+.11,y-.95,y+.95,0,.4,q())); F.bb(S,s-.85,s+.85,y+.9,y+1.15,0,.46,q()); F.bb(S,s-.8,s+.8,y-1.15,y-.9,0,.46,q()); }; [-6.4,-3.9,3.6].forEach(z=>fr(face('x',X1),z,Y1)); fr(face('x',X1),-6.4,Y2-.4); fr(face('z',WZ1),-3.2,2.55); fr(face('z',WZ1),-.85,6.0); mesh(S); }
  C.brokenroof({...RF.main,y:E-1.4,keep:.4,sag:1,drop:6.5}); C.chimney(CHX,CHZ,.4,CHT-1,{w:1.7,d:1.5,cols:C.WHITEW,burnt:1,hood:0}); L.push(T.horse(WZ1+.6,1,E+RI-1.35,[92,82,72]));
  T.deck(CHAR); C.turnedposts([POSTS[0],POSTS[1],POSTS[4]].map(z=>[PX-.25,z]),FL,PY1,.2,{q:[160,152,138]}); C.turnedposts([[PX-.25,POSTS[5]]],FL,2.6,.2,{q:[146,138,124]}); bb(L,PX-.45,PX-.05,PY1-.05,PY1+.15,PZ0,-5.3,shade([110,92,76],.1)); C.railing(face('x',PX-.25),POSTS[0]+.2,POSTS[1]-.2,FL,{h:.95,q:[156,148,134]}); C.brokenroof({...RF.porch,A:[PX+.3,1.9,PZ1],B:[PX+.3,1.9,-2],C:[X1+.05,3.6,-2],D:[X1+.05,3.6,PZ1],keep:.45,drop:.9}); T.ramp(C.burn(LOGD));
  // pump tower snapped at mid height, its head and bent wheel over the porch
  { const [x,z]=WP,kh=7.6,TP=[x-1.2,kh+3.4,z+5.2],w=T.wd,G=[],CC=[[1,1],[1,-1],[-1,-1],[-1,1]]; T.tower(kh,C.burn(LOGD),(i,j,y)=>[x+i*w(y),y,z+j*w(y)]); const P=(a,b,t)=>[x+a*w(kh)+(TP[0]+a*.35-x-a*w(kh))*t,kh+(TP[1]+b*.0-kh)*t,z+b*w(kh)+(TP[2]+b*.35-z-b*w(kh))*t]; CC.forEach(([i,j])=>G.push([bg(P(i,j,0),P(i,j,1),.14,.1,6),shade(pick(CHAR),.2)])); for(const t of [.25,.5,.75,1]) CC.forEach(([i,j],k)=>{ const [p,q]=CC[(k+1)%4]; G.push([bg(P(i,j,t),P(p,q,t),.07,.07,5),shade(CHAR[1],.2)]); }); for(let k=0;k<13;k++){ const a=k/13*PI*2; G.push([at(GEO(.06,1.3,.32),TP[0]+.5,TP[1]+Math.cos(a)*1.0,TP[2]+Math.sin(a)*1.0,a+J(.3),J(.4),J(.25)),k%2?[168,162,152]:[112,50,42]]); } G.push([bg([TP[0]-.4,TP[1],TP[2]],[TP[0]+.75,TP[1],TP[2]],.24,.24,8),[70,72,74]]); mesh(G); T.tub(C.burn(C.LOG)); }
  { const B=[]; for(let s=X0+.4;s<X0+2.8;s+=.95) face('z',WZ1).bb(B,s+.05,s+.9,4.3,4.56,.2,.34,[255,255,255]); mesh(B,m.team); }
  mesh(L); C.sheetfall(WX1+.4,PX,5.4,6.6,4,GREYB); C.sheetfall(X1+.3,PX+1,-5,3,9,GREYB,.9); rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,3.0,140,{ember:.09}); rubble(X0+.5,WX1-.5,Z1,WZ1-.5,2.4,80,{ember:.07});
},

// low heap of charred logs and grey boards, the white chimney stump, the ridge horse and the wheel in the grass
destroyed2(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J,PI}=H, C=RU(H), T=tools(H,C), {flip}=C, L=[], HEAP={cols:[...CHAR,[92,68,48],[120,116,110],[98,95,90],[140,134,124],[74,60,48]]};
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.5); T.plinth(C.burn(C.GRANITE)); block(X0+.1,X1-.1,Z0+.1,Z1,0,.6,m.dark); block(X0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.dark); T.deck(CHAR);
  C.brokenlogs(flip(face('x',X0)),Z0,WZ1,s=>2+Math.sin(s)*.5,{y0:.5}); C.brokenlogs(flip(face('z',Z0)),X0,X1,s=>2.2-Math.abs(s)*.15,{y0:.6}); C.brokenlogs(face('x',X1),Z0,-3.5,s=>1.7,{y0:.7}); C.brokenlogs(face('z',WZ1),X0,WX1,s=>1.6,{y0:.5}); C.chimney(CHX,CHZ,0,4.0,{w:1.7,d:1.5,cols:C.WHITEW,burnt:2});
  for(let i=0;i<20;i++){ const x=-3+R()*5.4,z=-6.4+R()*16,a=R()*3.14,l=1.2+R()*1.2,y=1.0+R()*1.3; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.0),z+Math.sin(a)*l],.22,.22,7),shade(pick(CHAR),.25)]); }
  { const [x,z]=WP; for(const i of [-1,1]) for(const j of [-1,1]){ bb(L,x+i*WPB-.26,x+i*WPB+.26,0,.3,z+j*WPB-.26,z+j*WPB+.26,[120,114,106]); L.push([bg([x+i*WPB,.1,z+j*WPB],[x+i*1.05,1.1+R()*.9,z+j*1.05],.15,.13,7),shade(pick(CHAR),.2)]); } for(let k=0;k<16;k++){ const a=k/16*PI*2; L.push([at(GEO(.34,.07,1.3),x+Math.sin(a)*1.05-.1,.3+J(.04),z+4.4+Math.cos(a)*1.05,0,a,0),k%2?[168,162,152]:[112,50,42]]); } L.push([at(H.cy(.25,.25,.5,8),x-.1,.27,z+4.4),[70,72,74]]); }
  C.turnedposts([[PX-.25,POSTS[5]]],FL-.1,2.0,.2,{q:[160,152,138]});
  mesh(L); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,3.0,300,HEAP); rubble(X0+.2,WX1-.2,Z1-1,WZ1-.2,2.6,200,HEAP); C.sheetfall(X0+.5,X1+1,Z0+.5,WZ1-.5,44,GREYB,2);
}});
}
