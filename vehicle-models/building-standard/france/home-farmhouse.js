// Breton longhouse (fr-home-farmhouse), 2 × 2 tiles: the French counterpart of the Farmhouse on the same plan.
// Kept: a tall house whose long steep roof faces the sun, two gabled windows breaking the eave, a full-length porch along the front, the lower
// kitchen wing off the +Z gable, the big chimney at the far gable, the windpump with its turning wheel and stone tub on the sunny corner.
// French: grey granite with pale dressed stones, fine blue-grey slate, a chimney at each gable end, stone dormer fronts, white casements with
// oxblood shutters, granite porch wall under white posts, a round-headed carriage door in the wing, a grey-green iron pump tower.
{
// ---------- shared by every state (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, FL=.8, E=7.6, RI=6.0, OV=.5, XC=(X0+X1)/2;            // main block, floor, eaves, ridge rise
const CG=[-4.6,1.9], CW=1.45, CX=X1+.74, CT=9.0, CR=2.1, CY=7.75;                    // stone dormers: centres, half width, front, wall top, rise, window
const WX0=-4.4, WX1=1.6, WZ1=11.2, WE=4.9, WR=3.6, WC=(WX0+WX1)/2;                    // wing
const PX=6.7, PY=4.85, PY1=3.95, PZ0=-8.3, PZ1=5.1;                                  // porch
const CH=[[XC,Z0+.55,15.1],[XC,Z1-.55,14.7]];                                        // chimneys in the gables
const WP=[7.7,-6.6], WPH=16.4, WPB=1.15, WPT=.34;                                    // windpump
const DOOR=-1.35, GWIN=[-6.3,-3.9,1.2,3.6], POSTS=[PZ0+.25,-5.1,-2.75,.05,2.5,PZ1-.25];
const WW=1.05, WH=1.85, Y1=2.75, NW=[-3.1,2.1], BWN=[-6,-2.6,1.2,3.4], DS=[232,226,212];
const RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[52,42,36],[66,52,42],[40,35,32]], RED=[132,46,42];
const GR=[[150,147,143],[137,135,133],[163,159,152],[125,124,124],[155,148,138]], GH={cols:GR,len:.95,h:.5,gap:.055,v:.24};
const S={mat:'slate',fine:.62,trim:[226,220,206],gable:'brick',gcols:GR};
const roofs={ main:{...S,x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:RI,over:OV,kind:'gable',ax:'z',s:.8},
  wing:{...S,x0:WX0,x1:WX1,z0:Z1-.4,z1:WZ1,y:WE,h:WR,over:.4,kind:'gable',ax:'z',s:.7,gholes:[[WC-.45,WC+.45,WE+.7,WE+2.0]]},
  porch:{...S,kind:'lean',A:[PX+.45,PY1+.1,PZ1+.3],B:[PX+.45,PY1+.1,PZ0-.3],C:[X1+.05,PY+.25,PZ0-.3],D:[X1+.05,PY+.25,PZ1+.3],s:.6,band:0},
  dor:c=>({...S,x0:.8,x1:CX,z0:c-CW,z1:c+CW,y:CT,h:CR,over:.28,kind:'gable',ax:'x',band:0,s:.34}) };
const DW=[1.25,2.5];                                                                 // dormer window
const frontH=C=>[...C.holes(GWIN.map(z=>[z,Y1]),WW,WH),[DOOR-.8,DOOR+.8,FL,FL+2.85],...CG.map(c=>[c-DW[0]/2,c+DW[0]/2,CY-DW[1]/2,CY+DW[1]/2])];
const ARCH=[8.4,2.2,3.3];                                                            // wing: carriage door centre (z), width, height

const tools=(H,C)=>{ const {bg,at,bb,shade,pick,mesh,face,GEO,m,PI,cy,block}=H,{flip}=C;
  const F={x:face('x',X1),b:flip(face('x',X0)),n:flip(face('z',Z0)),z:face('z',Z1),wx:face('x',WX1),wz:face('z',WZ1),wb:flip(face('x',WX0))};
  // iron pump tower: four legs, girts and braces up to height h
  const [px,pz]=WP, wd=y=>WPB+(WPT-WPB)*y/WPH, CC=[[1,1],[1,-1],[-1,-1],[-1,1]];
  const tower=(h,cols=C.IRON,lean)=>{ const G=[],P=lean||((i,j,y)=>[px+i*wd(y),y,pz+j*wd(y)]),n=Math.round(h/WPH*7); CC.forEach(([i,j])=>{ G.push([bg(P(i,j,0),P(i,j,h),.11,.085,5),shade(pick(cols),.12)]); bb(G,px+i*WPB-.26,px+i*WPB+.26,0,.3,pz+j*WPB-.26,pz+j*WPB+.26,GR[0]); }); for(let k=1;k<=n;k++){ const y=h*k/n,y0=h*(k-1)/n; CC.forEach(([i,j],q)=>{ const [a,b]=CC[(q+1)%4]; G.push([bg(P(i,j,y),P(a,b,y),.06,.06,4),shade(pick(cols),.15)],[bg(k%2?P(i,j,y0):P(a,b,y0),k%2?P(a,b,y):P(i,j,y),.045,.045,4),shade(pick(cols),.2)]); }); } mesh(G); };
  const tub=(q=GR)=>{ const L=[],x=px,z=pz+2.6; for(let j=0;j<2;j++) for(let k=0;k<12;k++){ const a=(k+j*.5)/12*PI*2; L.push([at(GEO(.6,.4,.24),x+Math.cos(a)*1.1,.2+j*.42,z+Math.sin(a)*1.1,0,-a+PI/2,0),shade(pick(q),.2)]); } mesh(L); H.add(cy(1.02,1.02,.7,16),m.black,x,.36,z); H.add(cy(1.0,1.0,.05,16),m.signG,x,.72,z); };
  const plinth=(burnt=0)=>{ const o={...GH,cols:burnt?C.burn(GR):[[138,136,134],[126,124,123],[150,147,143]],h:.4,d1:.26}; [[F.x,Z0,Z1,FL],[F.b,Z0,Z1,FL],[F.n,X0,X1,FL],[F.wx,Z1,WZ1,.6],[F.wz,WX0,WX1,.6],[F.wb,Z1,WZ1,.6]].forEach(([f,a,b,h],i)=>C.brick(f,a,b,0,h,{...o,holes:i===3?[[ARCH[0]-1.1,ARCH[0]+1.1,0,1]]:[]})); };
  const deck=(burnt=0)=>{ const D=[],cols=burnt?C.burn(GR):[[176,170,160],[164,158,149],[186,180,170]]; block(X1,PX-.1,PZ0,PZ1,0,FL-.12,burnt?m.dark:m.slab); const o={...GH,cols:burnt?C.burn(GR):GR,h:.34}; C.brick(face('x',PX-.1),PZ0,PZ1,0,FL-.1,o); C.brick(face('z',PZ1),X1,PX-.1,0,FL-.1,o); C.brick(flip(face('z',PZ0)),X1,PX-.1,0,FL-.1,o); for(let z=PZ0-.05;z<PZ1;z+=.96) for(let x=X1;x<PX;x+=.94) bb(D,x+.02,Math.min(x+.92,PX+.1),FL-.12,FL,z+.02,Math.min(PZ1+.05,z+.94),shade(pick(cols),.12)); mesh(D); };
  // dressed corner stones and chimneys
  const corners=(top=E-.3,wt=WE-.2,q=DS)=>{ [[X1,Z0,1,-1],[X1,Z1,1,1],[X0,Z0,-1,-1],[X0,Z1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,FL+.1,top,i,j,{q,h:.55,l:.75})); [[WX1,1],[WX0,-1]].forEach(([x,i])=>C.quoins(x,WZ1,.7,wt,i,1,{q,h:.55,l:.75})); };
  const stack=(i,y0,y1,o={})=>C.cheminee(CH[i][0],CH[i][1],y0,y1??CH[i][2],{w:2.3,d:1.05,cols:GR,pots:3,...o});
  // stone dormer fronts
  const dfront=(c,burnt=0)=>{ const f=face('x',CX),h=[[c-DW[0]/2,c+DW[0]/2,CY-DW[1]/2,CY+DW[1]/2]]; H.bx(X1-2.2,CX-.02,6.0,CT+.1,c-CW+.02,c+CW-.02,m.slab); C.brick(f,c-CW,c+CW,5.95,CT+.1,{...GH,h:.46,holes:h}); [face('z',c+CW),flip(face('z',c-CW))].forEach(g=>C.brick(g,1.6,CX,5.95,CT,{...GH,h:.46})); [1,-1].forEach(e=>C.quoins(CX,c+e*CW,6.0,CT-.05,1,e,{q:DS,h:.5,l:.5})); };
  return {F,tower,tub,deck,plinth,wd,corners,stack,dfront}; };

registerBuilding({ id:'fr-home-farmhouse', name:'Breton Longhouse', role:'Granite farmhouse with a slate roof, oxblood shutters, porch and windpump · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the windpump wheel turns slowly in the breeze; 18 blades in two alternating colours, so two blade pitches loop seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },

build(H){
  const {m,face,block,bb,bg,mesh,shade,pick,cy,at,GEO,PI,bush}=H, C=FR(H), RF=roofs, T=tools(H,C), {F}=T, L=[], Q=[], wo={style:'stone',k:.8,q:DS,shut:RED};
  // ---------- granite house: pale dressed corners and window stones, white casements, oxblood shutters ----------
  block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,E+.3,m.slab); block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE+.2,m.slab); T.plinth(); const P=S=>S.map(s=>[s,Y1]), pb=C.grid(BWN,[Y1]).concat([[-4.3,6.1],[1.2,6.1]]), pn=[[NW[0],Y1],[NW[1],Y1],[XC,6.3]], pz=[[2.85,6.3]], wz=[[-3.0,2.7],[.2,2.7]], ga=[[XC,9.4]];
  C.brick(F.x,Z0,Z1,FL,E+.1,{...GH,holes:frontH(C)}); C.brick(F.b,Z0,Z1,FL,E+.1,{...GH,holes:C.holes(pb,WW,WH)}); C.brick(F.n,X0,X1,FL,E,{...GH,holes:C.holes(pn,WW,WH)}); C.brick(F.z,X0,X1,FL,E,{...GH,holes:C.holes(pz,WW*.9,WH)});
  C.fenetres(F.x,P(GWIN),WW,WH,{...wo,warm:.25}); C.fenetres(F.b,pb,WW,WH,wo); C.fenetres(F.n,pn,WW,WH,wo); C.fenetres(F.z,pz,WW*.9,WH,{...wo,shut:null}); T.corners();
  // ---------- one long slate roof, stone dormers, a chimney at each gable ----------
  C.seamroof({...RF.main,gholes:C.holes(ga,.9,1.4)}); [F.n,F.z].forEach(f=>C.fenetres(f,ga,.9,1.4,{...wo,shut:null,ny:2})); CH.forEach((c,i)=>{ T.stack(i,E+4.2); bb(L,c[0]-1.35,c[0]+1.35,c[2]-.42,c[2]-.18,c[1]-.72,c[1]+.72,shade(DS,.06)); });
  CG.forEach(c=>{ T.dfront(c); C.seamroof(RF.dor(c)); const f=face('x',CX); C.fenetres(f,[[c,CY]],DW[0],DW[1],{style:'stone',k:.85,q:DS,shut:RED,warm:.3}); f.bb(L,c-CW-.12,c+CW+.12,CT-.02,CT+.2,0,.3,DS); C.ovale(f,[[c,CT+.85]],.5,.65,{key:0}); C.epi(CX+.15,CT+CR+.1,c,.5); });
  // ---------- wing: lower slate gable, round-headed carriage door, shuttered windows ----------
  { const a=ARCH[0],w=ARCH[1],h=ARCH[2]; C.brick(F.wx,Z1,WZ1,.6,WE+.1,{...GH,holes:C.archholes([[a,.05]],w,h)}); C.archwins(F.wx,[[a,.05]],w,h,{cols:GR,ring:[DS],glass:0,rw:.42,sill:0}); for(let i=0;i<8;i++){ const s=a-w/2+.12+(i+.5)*(w-.24)/8,t=.05+h-w/2+Math.sqrt(Math.max(0,(w/2-.08)**2-(s-a)**2)); F.wx.bb(L,s-.12,s+.12,.08,t,.05,.14,shade(RED,.16)); } [.7,2.0].forEach(y=>[-1,1].forEach(e=>F.wx.bb(L,a+(e>0?.06:-w/2+.12),a+(e>0?w/2-.12:-.06),y,y+.14,.14,.2,C.RAIL)));
    C.brick(F.wz,WX0,WX1,.6,WE,{...GH,holes:C.holes(wz,WW,1.7)}); C.fenetres(F.wz,wz,WW,1.7,{...wo,warm:.3}); C.brick(F.wb,Z1,WZ1,.6,WE+.1,{...GH,holes:C.holes([[8,2.7]],WW,1.7)}); C.fenetres(F.wb,[[8,2.7]],WW,1.7,wo); C.seamroof(RF.wing); C.fenetres(F.wz,[[WC,WE+1.35]],.9,1.3,{style:'stone',k:.7,q:DS,ny:2}); C.epi(WC,WE+WR+.05,WZ1+.25,.5); }
  // ---------- full-length porch: granite wall, white posts, slate roof ----------
  { T.deck(); const x=PX-.3,f=face('x',PX-.12); POSTS.forEach(z=>{ bb(L,x-.24,x+.24,FL-.05,FL+.95,z-.24,z+.24,shade(DS,.08)); bb(L,x-.15,x+.15,FL+.95,PY1+.1,z-.15,z+.15,C.WHITE||[244,240,230]); [-1,1].forEach(e=>{ if(z+e*.7<PZ0||z+e*.7>PZ1) return; L.push([bg([x,PY1-.75,z],[x,PY1-.12,z+e*.62],.09,.09,4),[244,240,230]]); }); }); bb(L,x-.2,x+.2,PY1-.16,PY1+.16,PZ0,PZ1,[244,240,230]);
    POSTS.slice(0,-1).forEach((a,i)=>{ if(i===2) return; const b=POSTS[i+1]; C.brick(f,a+.2,b-.2,FL,FL+.72,{...GH,len:.75,h:.36}); bb(L,x-.16,PX-.14,FL,FL+.7,a+.2,b-.2,GR[1]); bb(L,x-.24,x+.24,FL+.72,FL+.86,a+.2,b-.2,shade(DS,.06)); }); [PZ1-.25,PZ0+.25].forEach((z,i)=>{ bb(L,X1,x,FL,FL+.7,z-.15,z+.15,GR[1]); bb(L,X1,x,FL+.72,FL+.86,z-.22,z+.22,shade(DS,.06)); bb(L,X1,x,PY1-.1,PY1+.16,z-.13,z+.13,[244,240,230]); if(!i) C.brick(face('z',z+.15),X1,x,FL,FL+.72,{...GH,len:.75,h:.36}); });
    C.seamroof(RF.porch); { const B=[],g=face('x',PX+.4); for(let z=PZ0-.25;z<PZ1+.1;z+=.95) g.bb(B,z+.05,z+.9,PY1-.2,PY1+.08,.06,.16,[1,1,1]); mesh(B.map(e=>e[0]),m.team); g.bb(L,PZ0-.3,PZ1+.3,PY1-.24,PY1+.12,-.06,.07,[34,36,38]); }
    H.stairs(face('x',PX+.1),DOOR-1.1,DOOR+1.1,0,3,FL/3,.4,DS); C.portefen(F.x,DOOR,1.35,2.6,{y0:FL,q:RED,fr:DS}); [-1.1,1.1].forEach(e=>F.x.bb(Q,DOOR+e-.12,DOOR+e+.12,FL+1.95,FL+2.35,.2,.46,[255,222,150])); }
  // ---------- windpump: iron tower, bladed wheel facing the sun, tail vane, granite tub ----------
  { const [x,z]=WP,G=[],hy=WPH+.75,I=C.IRON; T.tower(WPH); bb(G,x-.65,x+.65,WPH-.1,WPH+.08,z-.65,z+.65,I[1]); bb(G,x-.4,x+.6,WPH+.05,hy+.25,z-.28,z+.28,I[0]); G.push([bg([x+.6,hy,z],[x+1.05,hy,z],.14,.14,8),[70,74,78]]);
    const W=[]; for(let k=0;k<18;k++){ const a=k/18*PI*2; W.push([at(GEO(.06,1.5,.34),x+1.1,hy+Math.cos(a)*1.25,z+Math.sin(a)*1.25,a,0,0),k%2?[236,230,212]:[96,124,112]]); } for(const r of [.55,1.95]) for(let k=0;k<18;k++){ const a=k/18*PI*2,a2=(k+1)/18*PI*2; W.push([bg([x+1.1,hy+Math.cos(a)*r,z+Math.sin(a)*r],[x+1.1,hy+Math.cos(a2)*r,z+Math.sin(a2)*r],.035,.035,4),[150,156,158]]); }
    { const g=H.group(x+1.1,hy,z); g.name='wheel'; const M=H.merge(W); M.translate(-(x+1.1),-hy,-z); H.add(M,m.any,0,0,0,g); } G.push([at(cy(.22,.22,.3,10),x+1.12,hy,z,0,0,PI/2),[60,62,64]]);
    G.push([bg([x-.4,hy,z],[x-3.0,hy+.2,z],.07,.07,5),I[1]]); bb(G,x-3.9,x-2.5,hy-.55,hy+.75,z-.04,z+.04,[236,230,212]); mesh(G); { const f=face('z',z+.05),V=[]; f.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,0,.06,[1,1,1]); f.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,-.14,-.08,[1,1,1]); H.add(H.merge(V.map(e=>e[0])),m.team); }
    L.push([bg([x,1.1,z],[x,WPH,z],.05,.05,4),[70,74,78]]); bb(L,x-.25,x+.25,0,1.4,z-.25,z+.25,I[1]); L.push([bg([x,1.0,z+.2],[x,1.0,z+1.6],.07,.07,6),[70,74,78]]); T.tub(); }
  // hydrangeas along the wing
  { const G=[]; [5.7,10.6].forEach(z=>{ bush(G,WX1+.55,0,z,.5,.9,.45,7); for(let i=0;i<9;i++) G.push([at(GEO(.3,.24,.3),WX1+.55+H.J(.55),.55+H.R()*.5,z+H.J(.5),H.R()*3,H.R()*3,0),shade([198,120,150],.2)]); }); mesh(G,m.any); }
  C.downpipe(F.x,[Z1-.7],PY+.6,E-.4,{r:.09,d:.3}); mesh(L); mesh(Q,m.sign);
},

// 1: granite footing, floor joists, the first courses of stone, stacks of granite and slate, the pump's four pads
build1(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard}=H, C=FR(H), T=tools(H,C), {F}=T, L=[];
  T.plinth(); block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,m.slab); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.slab); for(let z=Z0+.6;z<WZ1;z+=1) bb(L,(z<Z1?X0:WX0)+.3,(z<Z1?X1:WX1)-.3,(z<Z1?FL-.15:.45),(z<Z1?FL+.12:.72),z-.1,z+.1,shade(pick(C.WOOD),.2)); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,X0+.5+j*2.6,X0+3+j*2.6,FL+.12,FL+.22,Z0+.6+i*1.2,Z0+1.7+i*1.2,shade(C.WOOD[2],.2));
  [[F.x,Z0,-2.2,1.0,X1-.45,X1,1],[F.x,-.5,Z1,.5,X1-.45,X1,1],[F.b,Z0,Z1,1.5,X0,X0+.45,1],[F.n,X0,X1,1.5,Z0,Z0+.45,0]].forEach(([f,a,b,h,p,q,x])=>{ C.brick(f,a,b,FL,FL+h,GH); x?block(p+.02,q-.02,a+.02,b-.02,FL-.1,FL+h-.03,m.slab):block(a+.02,b-.02,p+.02,q-.02,FL-.1,FL+h-.03,m.slab); }); C.brick(F.wz,WX0,WX1,.6,1.1,GH); block(WX0+.02,WX1-.02,WZ1-.45,WZ1-.02,.4,1.07,m.slab); C.quoins(X1,Z0,FL,FL+1,1,-1,{q:DS,h:.5,l:.75});
  for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) if(k<2||i<3) bb(L,5.3+j*.85,6.1+j*.85,k*.46,k*.46+.42,-1.6+i*.95,-.75+i*.95,shade(pick(GR),.15)); for(let k=0;k<4;k++) for(let i=0;i<9;i++) bb(L,5.4+(k%2)*.1,6.1+(k%2)*.1,k*.4,k*.4+.36,7+i*.14,7.1+i*.14,shade(pick(C.SLATE),.2)); for(const i of [-1,1]) for(const j of [-1,1]) bb(L,WP[0]+i*WPB-.26,WP[0]+i*WPB+.26,0,.3,WP[1]+j*WPB-.26,WP[1]+j*WPB+.26,GR[0]); [PZ0+.3,-2.75,2.5].forEach(z=>bb(L,PX-.55,PX-.05,0,FL-.1,z-.25,z+.25,shade(GR[0],.2)));
  mesh(L); siteboard(7.6,4.8,0);
},

// 2: granite up to the upper floor, bare rafters over house and wing, both gable chimneys climbing, porch posts, half the pump tower
build2(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), {F}=T, L=[], W=()=>shade(pick(C.WOOD),.22), t=5.2;
  T.plinth(); block(X0+.4,X1-.4,Z0+.4,Z1-.4,0,FL-.1,m.slab); const fh=frontH(C).filter(h=>h[2]<3); C.brick(F.x,Z0,Z1,FL,t,{...GH,holes:fh}); [[Z0,-6.9],[-5.7,-4.5],[-3.3,-2.2],[-.5,.6],[1.8,3.0],[4.2,Z1]].forEach(([a,b])=>block(X1-.45,X1-.02,a+.02,b-.02,FL-.1,t,m.slab)); block(X1-.45,X1-.02,Z0+.02,Z1-.02,3.75,t-.02,m.slab); [[X0,X0+.45,Z0,Z1],[X0,X1,Z0,Z0+.45],[X0,X1,Z1-.45,Z1]].forEach(([a,b,c,d])=>block(a+.02,b-.02,c+.02,d-.02,0,t-.03,m.slab)); C.brick(F.b,Z0,Z1,FL,t,GH); C.brick(F.n,X0,X1,FL,t,GH); C.brick(F.z,X0,X1,FL,t,GH); T.corners(t,3.0);
  bb(L,X0+.3,X1-.3,4.3,4.55,Z0+.3,Z1-.3,shade(C.WOOD[2],.12)); C.brick(F.wx,Z1,WZ1,.6,3.2,{...GH,holes:[[ARCH[0]-1.1,ARCH[0]+1.1,0,9]]}); C.brick(F.wz,WX0,WX1,.6,3.2,{...GH,holes:C.holes([[-3,2.7],[.2,2.7]],WW,1.7)}); C.brick(F.wb,Z1,WZ1,.6,3.2,GH); block(WX0+.1,WX1-.5,Z1,WZ1-.5,0,.5,m.slab); block(WX0+.02,WX0+.4,Z1,WZ1-.02,.4,3.17,m.slab); [[WX0+.2,WZ1-.2],[WX1-.2,WZ1-.2],[WX0+.2,Z1+.4],[WX1-.2,Z1+.4],[WC,WZ1-.2]].forEach(([x,z])=>bb(L,x-.13,x+.13,.4,WE,z-.13,z+.13,W()));
  const st=(ax,p,a,b)=>{ const f=face(ax,p-.12); for(let s=a;s<=b+.01;s+=(b-a)/Math.round((b-a)/1.5)) f.bb(L,s-.12,s+.12,t-.6,E,0,.24,W()); f.bb(L,a,b,E-.22,E+.05,0,.28,W()); }; st('x',X1-.15,Z0+.2,Z1-.2); st('x',X0+.25,Z0+.2,Z1-.2); st('z',Z1-.15,X0+.2,X1-.2); st('z',Z0+.25,X0+.2,X1-.2);
  C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.wing,step:1.1}); CG.forEach(c=>{ [c-CW+.12,c+CW-.12].forEach(z=>{ bb(L,CX-.26,CX,t,CT,z-.12,z+.12,W()); bb(L,2.2,CX,CT-.22,CT,z-.1,z+.1,W()); bb(L,X1-.3,CX,t,t+.25,z-.12,z+.12,W()); }); C.roofframe({...RF.dor(c),step:.9}); }); T.stack(0,FL,13.4,{pots:1}); T.stack(1,FL,11.6,{pots:1});
  T.deck(); POSTS.forEach(z=>bb(L,PX-.45,PX-.15,FL-.1,PY1,z-.15,z+.15,W())); bb(L,PX-.5,PX-.1,PY1-.05,PY1+.2,PZ0,PZ1,W()); C.roofframe({...RF.porch,step:1.2}); T.tower(8.2);
  mesh(L); scaffold(F.wx,Z1+.7,WZ1,WE-.4,.35); siteboard(7.9,6.2,0);
},

// 3: stone up everywhere, windows in below, dormer fronts open, half the slates on, the pump tower without its wheel
build3(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), {F}=T, L=[], P=S=>S.map(s=>[s,Y1]), wo={style:'stone',k:.8,q:DS};
  T.plinth(); block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,E,m.slab); block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE,m.slab); C.brick(F.x,Z0,Z1,FL,E+.1,{...GH,holes:frontH(C)}); [F.b].forEach(f=>C.brick(f,Z0,Z1,FL,E,GH)); [F.n,F.z].forEach(f=>C.brick(f,X0,X1,FL,E,GH)); T.corners(); C.fenetres(F.x,P(GWIN),WW,WH,{...wo,shut:RED}); F.x.bx(DOOR-.8,DOOR+.8,FL,FL+2.85,0,.05,m.black);
  C.roofframe({...RF.main,step:1.2,part:.5}); [F.n,F.z].forEach((f,i)=>C.brick(f,X0,X1,E,E+RI,{...GH,top:x=>E+RI*(1-Math.abs(x-XC)/(4.5+OV))-.3})); T.stack(0,FL,null); T.stack(1,FL,CH[1][2]-1.2,{pots:1}); CG.forEach(c=>{ T.dfront(c); face('x',CX).bx(c-DW[0]/2,c+DW[0]/2,CY-DW[1]/2,CY+DW[1]/2,0,.05,m.black); C.roofframe({...RF.dor(c),step:.9}); });
  C.brick(F.wx,Z1,WZ1,.6,WE,{...GH,holes:C.archholes([[ARCH[0],.05]],ARCH[1],ARCH[2])}); C.archwins(F.wx,[[ARCH[0],.05]],ARCH[1],ARCH[2],{cols:GR,ring:[DS],glass:0,rw:.42,sill:0}); const wz=C.holes([[-3,2.7],[.2,2.7]],WW,1.7); C.brick(F.wz,WX0,WX1,.6,WE,{...GH,holes:wz}); wz.forEach(h=>F.wz.bx(...h,0,.05,m.black)); C.brick(F.wb,Z1,WZ1,.6,WE,GH); C.roofframe({...RF.wing,step:1.1,part:.55});
  T.deck(); POSTS.forEach(z=>{ bb(L,PX-.54,PX-.06,FL-.05,FL+.95,z-.24,z+.24,shade(DS,.08)); bb(L,PX-.45,PX-.15,FL+.95,PY1+.1,z-.15,z+.15,[244,240,230]); }); bb(L,PX-.5,PX-.1,PY1-.16,PY1+.16,PZ0,PZ1,[244,240,230]); C.roofframe({...RF.porch,step:1.1}); T.tower(WPH); bb(L,WP[0]-.65,WP[0]+.65,WPH-.1,WPH+.08,WP[1]-.65,WP[1]+.65,C.IRON[1]);
  mesh(L); scaffold(F.wx,Z1+.7,WZ1,WE-.4,.35); siteboard(7.9,6.0,0);
},

// burnt out: sooty granite with pale window stones, the long roof down to its rafters, both gable chimneys standing, the pump tower snapped over the porch
destroyed1(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,J,PI}=H, C=FR(H), RF=roofs, T=tools(H,C), {F}=T, L=[], o={kind:'brick',cols:C.burn(GR).concat(GR.map(q=>C.K(q,.6))),y0:FL};
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.5); T.plinth(1); block(X0+.1,X1-.1,Z0+.1,Z1,0,FL-.1,m.dark); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.dark);
  C.brokenwall(F.x,Z0,Z1,s=>s<-3?7.4+s*.1:5.4+Math.sin(s*1.2)*1.0,{...o,holes:frontH(C).filter(h=>h[2]<5)}); C.brokenwall(F.b,Z0,Z1,s=>6.4+Math.cos(s*.7)*1.0,o); C.brokenwall(F.n,X0,X1,s=>9.6-Math.abs(s+.5)*.8,o); C.brokenwall(F.z,X0,X1,s=>8.6-Math.abs(s+.5)*.8,o); C.brokenwall(F.wx,Z1,WZ1,s=>4.2+Math.sin(s*1.4)*.6,{...o,y0:.6,holes:[[ARCH[0]-1.1,ARCH[0]+1.1,0,2.8]]}); C.brokenwall(F.wz,WX0,WX1,s=>5.4-Math.abs(s-WC)*.6,{...o,y0:.6,holes:C.holes([[-3,2.7],[.2,2.7]],WW,1.7)}); C.brokenwall(F.wb,Z1,WZ1,s=>3.8,{...o,y0:.6});
  { const S=[],q=()=>shade([170,164,150],.2),fr=(f,s,y,w=WW,h=WH)=>{ [-1,1].forEach(e=>f.bb(S,s+e*(w/2+.12)-.12,s+e*(w/2+.12)+.12,y-h/2,y+h/2,0,.38,q())); f.bb(S,s-w/2-.32,s+w/2+.32,y+h/2,y+h/2+.26,0,.42,q()); f.bb(S,s-w/2-.32,s+w/2+.32,y-h/2-.22,y-h/2,0,.44,q()); }; [-6.3,-3.9,3.6].forEach(z=>fr(F.x,z,Y1)); [-3,.2].forEach(x=>fr(F.wz,x,2.7,WW,1.7)); mesh(S); C.shutters(F.x,[[-6.3,Y1]],WW,WH,[84,36,34],{t:.24}); }
  // one stone dormer front still stands
  { const c=CG[0],f=face('x',CX); C.brokenwall(f,c-CW,c+CW,s=>CT+.9-Math.abs(s-c+.3)*.9,{...o,y0:5.9,holes:[[c-DW[0]/2,c+DW[0]/2,6.5,9]]}); bb(L,X1-.2,CX,5.7,6.1,c-CW,c+CW,GR[3]); }
  C.brokenroof({...RF.main,y:E-1.3,keep:.45,drop:6}); C.brokenroof({...RF.wing,y:WE-1.1,keep:.42,drop:3.4}); T.stack(0,.4,null,{burnt:1}); T.stack(1,.4,CH[1][2]-1,{burnt:1}); [[X1,Z0,1,-1,6.6],[X1,Z1,1,1,4.4],[WX1,WZ1,1,1,3.4]].forEach(([x,z,i,j,h])=>C.quoins(x,z,FL,h,i,j,{q:[158,152,140],h:.55,l:.75}));
  T.deck(1); [0,1,4].forEach(i=>{ const z=POSTS[i]; bb(L,PX-.54,PX-.06,FL-.05,FL+.95,z-.24,z+.24,[164,158,146]); bb(L,PX-.45,PX-.15,FL+.95,i===4?2.8:PY1,z-.15,z+.15,[150,142,128]); }); bb(L,PX-.5,PX-.1,PY1-.16,PY1+.12,PZ0,-4.6,shade([110,92,76],.1)); C.brokenroof({...RF.porch,A:[PX+.3,1.9,PZ1],B:[PX+.3,1.9,-2],C:[X1+.05,3.6,-2],D:[X1+.05,3.6,PZ1],keep:.5,drop:.9});
  // pump tower snapped at mid height, its head and bent wheel over the porch
  { const [x,z]=WP,kh=7.6,TP=[x-1.2,kh+3.4,z+5.2],w=T.wd,G=[],CC=[[1,1],[1,-1],[-1,-1],[-1,1]],BI=C.burn(C.IRON); T.tower(kh,BI,(i,j,y)=>[x+i*w(y),y,z+j*w(y)]); const P=(a,b,t)=>[x+a*w(kh)+(TP[0]+a*.35-x-a*w(kh))*t,kh+(TP[1]-kh)*t,z+b*w(kh)+(TP[2]+b*.35-z-b*w(kh))*t]; CC.forEach(([i,j])=>G.push([bg(P(i,j,0),P(i,j,1),.1,.08,5),shade(pick(BI),.2)])); for(const t of [.25,.5,.75,1]) CC.forEach(([i,j],k)=>{ const [p,q]=CC[(k+1)%4]; G.push([bg(P(i,j,t),P(p,q,t),.06,.06,4),shade(BI[1],.2)]); }); for(let k=0;k<13;k++){ const a=k/13*PI*2; G.push([at(GEO(.06,1.3,.32),TP[0]+.5,TP[1]+Math.cos(a)*1.0,TP[2]+Math.sin(a)*1.0,a+J(.3),J(.4),J(.25)),k%2?[172,166,152]:[74,92,84]]); } G.push([bg([TP[0]-.4,TP[1],TP[2]],[TP[0]+.75,TP[1],TP[2]],.24,.24,8),[70,72,74]]); mesh(G); T.tub(C.burn(GR)); }
  { const B=[]; for(let s=WX0+.4;s<WX0+2.8;s+=.95) F.wz.bb(B,s+.05,s+.9,3.86,4.12,.2,.34,[255,255,255]); mesh(B,m.team); F.wz.bb(L,WX0+.3,WX0+3.2,3.8,4.18,-.1,.21,[60,54,48]); }
  mesh(L); C.tilefall(X1+.3,PX+1,-4,4,20,'slate',.9); rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,3.0,140,{ember:.09}); rubble(WX0+.5,WX1-.5,Z1,WZ1-.5,2.4,80,{ember:.07});
},

// low heap of granite and slate, two chimney stumps, the wheel in the grass
destroyed2(H){
  const {m,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J,PI}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], o={kind:'brick',cols:C.burn(GR),y0:.6}, HEAP={cols:[...C.burn(GR),...GR.map(q=>C.K(q,.8)),[66,74,86],[58,64,74],[60,48,40]]};
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.5); T.plinth(1); block(X0+.1,X1-.1,Z0+.1,Z1,0,.6,m.dark); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.5,m.dark); T.deck(1);
  C.brokenwall(F.b,Z0,Z1,s=>2+Math.sin(s)*.5,o); C.brokenwall(F.n,X0,X1,s=>2.6-Math.abs(s)*.15,o); C.brokenwall(F.x,Z0,-3.5,s=>1.7,o); C.brokenwall(F.wz,WX0,WX1,s=>1.6,o); T.stack(0,0,4.2,{burnt:2}); T.stack(1,0,3.0,{burnt:2});
  for(let i=0;i<14;i++){ const x=-3+R()*5.4,z=-6.4+R()*16,a=R()*3.14,l=1.2+R()*1.2,y=1.0+R()*1.2; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.0),z+Math.sin(a)*l],.14,.14,5),shade(pick(CHAR),.25)]); }
  { const [x,z]=WP,BI=C.burn(C.IRON); for(const i of [-1,1]) for(const j of [-1,1]){ bb(L,x+i*WPB-.26,x+i*WPB+.26,0,.3,z+j*WPB-.26,z+j*WPB+.26,[120,114,106]); L.push([bg([x+i*WPB,.1,z+j*WPB],[x+i*1.05,1.1+R()*.9,z+j*1.05],.11,.1,5),shade(pick(BI),.2)]); } for(let k=0;k<16;k++){ const a=k/16*PI*2; L.push([at(GEO(.34,.07,1.3),x+Math.sin(a)*1.05-.1,.3+J(.04),z+4.4+Math.cos(a)*1.05,0,a,0),k%2?[172,166,152]:[74,92,84]]); } L.push([at(H.cy(.25,.25,.5,8),x-.1,.27,z+4.4),[70,72,74]]); }
  mesh(L); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,3.0,300,HEAP); rubble(WX0+.2,WX1-.2,Z1-1,WZ1-.2,2.4,170,HEAP); C.tilefall(X0+.5,X1+1,Z0+.5,WZ1-.5,90,'slate',2);
}});
}
