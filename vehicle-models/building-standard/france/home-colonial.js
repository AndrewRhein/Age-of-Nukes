// French manor (fr-home-colonial, "maison de maître"), 2 × 2 tiles: the French counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey block with a long slate roof to the sun, a chimney at each end, dormers in the long slope, a two-storey pedimented
// centrepiece with columns and steps in the middle of the front, a lower one-storey kitchen wing on +Z.
// French: cream limestone with toothed corner stones, a steep slate mansard with zinc edges, stone dormers with rounded caps, sage-green louvred
// shutters, tall casements, an iron balcony carried on columns over the glazed door, tall chimneys with clay pots, clipped box in planters.
{
// ---------- shared by every state (metres) ----------
const X0=-5.4, X1=5.4, Z0=-8.0, Z1=8.0;                    // main block
const PL=1.1, F2=5.6, E=9.7;                               // plinth top, upper floor, eave
const AX=7.1, AZ=2.75, AE=10.7;                            // projecting centre bay: front, half width, top of its wall
const PX=8.9, PZ=2.9;                                      // porch: column line and half width of the steps' landing
const WX0=-4.6, WX1=2.4, WZ1=12.2, WE=5.0, WR=4.0;         // kitchen wing on +Z
const CH=[[-1.2,-7.55],[-1.2,7.55]], CHT=19.2;             // chimneys in the end walls
const BAYS=[-6.3,-4.0,4.0,6.3], Y1=3.35, Y2=7.6, WW=1.05, WH=2.5;
const DORM=[-5.3,5.3], SIDE=[-2.7,2.7];
const RSL={mat:'slate',fine:.68};
const roofs=()=>({ main:{x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:5.9,h1:4.2,run:1.25,over:.55,kind:'mansard',top:'slate',ax:'z',s:.8,...RSL},
  bay:{x0:X1-3.9,x1:AX,z0:-AZ,z1:AZ,y:AE+.75,h:2.75,over:.4,kind:'gable',ax:'x',band:0,s:.6,trim:[222,211,186],gable:'render',gcols:[[214,202,174],[222,211,186]],...RSL},
  wing:{x0:WX0,x1:WX1,z0:Z1-.4,z1:WZ1,y:WE,h:WR,over:.45,kind:'gable',ax:'z',s:.7,trim:[222,211,186],gable:'render',gcols:[[214,202,174],[206,193,164]],...RSL} });
const base=(H,C)=>{ const {face,m,block}=H,{flip}=C,o={len:1.5,h:.52,cols:C.GRANIT}; block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,PL,m.slab); block(X1,AX-.02,-AZ+.02,AZ-.02,0,PL,m.slab); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.7,m.slab);
  [[face('x',X1),Z0,-AZ],[face('x',X1),AZ,Z1],[flip(face('x',X0)),Z0,Z1],[face('z',Z1),WX1,X1],[face('z',Z1),X0,WX0],[flip(face('z',Z0)),X0,X1],[face('z',AZ),X1,AX],[flip(face('z',-AZ)),X1,AX]].forEach(([F,a,b])=>C.wall(F,a,b,0,PL,'ashlar',o)); [[face('x',WX1),Z1,WZ1],[face('z',WZ1),WX0,WX1],[flip(face('x',WX0)),Z1,WZ1]].forEach(([F,a,b])=>C.wall(F,a,b,0,.7,'ashlar',{...o,h:.36})); };
const landing=(H,C)=>{ const {bb,mesh,face,shade,stairs,block,m}=H,L=[]; block(AX,PX+.5,-PZ,PZ,0,PL-.1,m.slab); C.wall(face('x',PX+.5),-PZ,PZ,0,PL-.12,'ashlar',{len:1.3,h:.5}); [face('z',PZ),C.flip(face('z',-PZ))].forEach(F=>C.wall(F,AX,PX+.5,0,PL-.12,'ashlar',{len:1.3,h:.5})); for(let i=0;i<4;i++) bb(L,AX,PX+.62,PL-.12,PL,-PZ-.1+i*(PZ+.1)/2,-PZ-.1+(i+1)*(PZ+.1)/2-.03,shade(C.LIME[2],.1)); mesh(L); stairs(face('x',PX+.55),-1.75,1.75,0,3,PL/3,.42,C.LIME[1]); };

registerBuilding({ id:'fr-home-colonial', name:'French Manor', role:'Limestone maison de maître with a slate mansard · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const {m,at,cy,bg,bb,shade,pick,face,mesh,block,bush,GEO}=H, C=FR(H), RF=roofs(), {flip}=C, L=[], Q=[], LT=[255,222,150], c=(WX0+WX1)/2;
  const FX=face('x',X1), FZ=face('z',Z1), BX=flip(face('x',X0)), BZ=flip(face('z',Z0)), FA=face('x',AX), WF=face('x',WX1), WG=face('z',WZ1), WB=flip(face('x',WX0));
  // ---------- main block: granite plinth, limestone, casements with sage shutters ----------
  base(H,C); block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.slab); block(X1-.1,AX-.02,-AZ+.02,AZ-.02,0,AE,m.slab);
  const pf=C.grid(BAYS,[Y1,Y2]), pb=C.grid(C.spread(Z0+.4,Z1-.4,5),[Y1,Y2]), ps=C.grid(SIDE,[Y2]), pq=C.grid(SIDE,[Y1,Y2]), W1={len:1.45,h:.62,gap:.035,v:.13};
  [[FX,Z0,Z1,[...C.holes(pf,WW,WH),[-AZ,AZ,0,E]]],[BX,Z0,Z1,C.holes(pb,WW,WH)],[FZ,X0,X1,[...C.holes(ps,WW,WH),[WX0,WX1,0,WE+.3]]],[BZ,X0,X1,C.holes(pq,WW,WH)]].forEach(([F,a,b,h],i)=>{ C.wall(F,a,b,PL,E-.5,'ashlar',{...W1,holes:h}); });
  [[FX,Z0,-AZ],[FX,AZ,Z1],[BX,Z0,Z1],[FZ,X0,X1],[BZ,X0,X1]].forEach(([F,a,b])=>{ C.stringcourse(F,a,b,F2-.05,{h:.26,d:.3}); C.cornice(F,a,b,E-.03,{h:.72,d:.42,bs:.62}); F.bb(L,a,b,PL-.04,PL+.14,0,.3,C.ST); });
  const o1={style:'seg',k:.75,shut:C.SAGE,warm:.2}, o2={style:'stone',k:.75,shut:C.SAGE,warm:.2}; C.fenetres(FX,pf.filter(p=>p[1]<5),WW,WH,o1); C.fenetres(FX,pf.filter(p=>p[1]>5),WW,WH,{...o2,rail:1}); C.fenetres(FZ,ps,WW,WH,o2); C.fenetres(BZ,pq,WW,WH,o2); C.fenetres(BX,pb,WW,WH,{...o2,shut:null});
  [[X1,Z1,1,1],[X1,Z0,1,-1],[X0,Z1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,PL+.15,E-.8,i,j,{h:.62,l:.85}));
  // ---------- mansard with dormers, chimneys with rows of pots ----------
  C.seamroof({...RF.main,epi:.7}); DORM.forEach(z=>C.lucarne(RF.main,'x+',z,{t:.1,w:1.5,h:2.1,warm:.3})); C.lucarne(RF.main,'z+',2.3,{t:.12,w:1.2,h:1.6,top:'round'}); [-4,0,4].forEach(z=>C.lucarne(RF.main,'x-',z,{t:.12,w:1.3,h:1.9}));
  CH.forEach(([x,z])=>{ C.cheminee(x,z,E-.5,CHT,{w:2.5,d:.95,pots:4}); });
  C.downpipe(FX,[Z0+1.0,Z1-1.0],.1,E-.7,{d:.36,r:.08}); C.downpipe(BX,[Z0+1,Z1-1],.1,E-.7,{d:.36,r:.08});
  // ---------- centre bay: glazed door, balcony on two pairs of columns, tall window above, pediment with an oval window ----------
  { const hs=[[-.95,.95,PL,PL+3.6],[-.9,.9,F2+.1,F2+3.5],...C.holes([[-1.95,3.3],[1.95,3.3]],.62,2.2),...C.holes([[-1.95,7.7],[1.95,7.7]],.62,2.2)]; C.wall(FA,-AZ,AZ,PL,F2-.1,'refend',{len:1.6,h:.55,d1:.22,holes:hs}); C.wall(FA,-AZ,AZ,F2-.05,AE-.5,'ashlar',{...W1,holes:hs}); [face('z',AZ),flip(face('z',-AZ))].forEach(F=>{ C.wall(F,X1,AX,PL,AE-.5,'ashlar',W1); C.cornice(F,X1,AX,AE,{h:.72,d:.42,bs:.6}); });
    C.portefen(FA,0,1.6,2.9,{y0:PL,q:C.PINE,warm:.6}); C.portefen(FA,0,1.5,2.9,{y0:F2+.1}); C.fenetres(FA,[[-1.95,3.3],[1.95,3.3],[-1.95,7.7],[1.95,7.7]],.62,2.2,{style:'stone',k:.6,warm:.3}); [[AZ,1],[-AZ,-1]].forEach(([z,j])=>C.quoins(AX,z,F2,AE-.8,1,j,{h:.6,l:.75})); C.cornice(FA,-AZ,AZ,AE,{h:.72,d:.5,bs:.6,e0:1,e1:1}); { const B=[]; [[FA,-AZ-.3,AZ+.3],[face('z',AZ),X1+.5,AX+.3]].forEach(([F,a,b])=>{ C.wall(F,a,b,AE,AE+.75,'ashlar',{...W1,len:1.1}); const n=Math.max(2,Math.round(b-a)); F.bb(L,a,b,AE+.2,AE+.6,.18,.3,[30,32,34]); for(let i=0;i<n;i++) F.bb(B,a+(b-a)*i/n+.05,a+(b-a)*(i+1)/n-.05,AE+.25,AE+.55,.28,.4,[1,1,1]); }); H.mesh(B.map(e=>e[0]),m.team); } block(X1-.6,AX,-AZ,AZ,AE,AE+.9,m.slab);
    C.seamroof({...RF.bay,gholes:C.holes([[0,AE+1.8]],.9,1.15)}); C.ovale(FA,[[0,AE+1.8]],.9,1.15,{warm:.5}); C.epi(AX+.2,AE+3.5,0,.75);
    // columns, entablature and balcony
    landing(H,C); const K=[]; [-2.35,-1.6,1.6,2.35].forEach(z=>{ const y0=PL,y1=F2-.75; [[.36,y0,y0+.2,4],[.27,y0+.2,y0+.36,12],[.2,y0+.36,(y0+y1)/2,12],[.185,(y0+y1)/2+.02,y1-.3,12],[.26,y1-.3,y1-.16,12],[.32,y1-.16,y1,4]].forEach(([r,a,b,n])=>K.push([n===4?at(GEO(2*r*.95,b-a,2*r*.95),PX,(a+b)/2,z):at(cy(r*.97,r,b-a,n),PX,(a+b)/2,z),shade(C.ST,.06)])); }); mesh(K);
    bb(L,AX,PX+.32,F2-.75,F2-.3,-2.75,2.75,shade(C.ST,.05)); for(let i=0;i<12;i++) bb(L,PX+.32,PX+.42,F2-.5,F2-.34,-2.7+i*.46,-2.48+i*.46,C.ST); for(let i=0;i<4;i++) bb(L,AX,PX+.55,F2-.3,F2+.02,-2.95+i*1.475+.01,-2.95+(i+1)*1.475-.01,shade(C.LIME[2],.08)); C.ironrail(face('x',PX+.42),-2.85,2.85,F2+.02,{h:.98,step:.3}); [face('z',2.8),flip(face('z',-2.8))].forEach(F=>C.ironrail(F,AX,PX+.42,F2+.02,{h:.98,step:.3}));
    [-1.28,1.28].forEach(z=>{ FA.bb(L,z-.08,z+.08,PL+2.5,PL+2.6,0,.5,C.RAIL); FA.bb(Q,z-.13,z+.13,PL+2.0,PL+2.45,.26,.52,LT); FA.bb(L,z-.17,z+.17,PL+2.42,PL+2.52,.22,.56,C.RAIL); }); }
  // ---------- kitchen wing: slate gable, casements with shutters, glazed door to the garden under a small awning of zinc ----------
  { const pw=[[c-1.65,2.75],[c+1.65,2.75]], dr=[[9.2,10.8,.0,3.7]], pe=[[11.55,2.75]]; block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE+.1,m.slab); C.wall(WF,Z1,WZ1,.7,WE,'ashlar',{...W1,holes:[...dr,...C.holes(pe,.6,1.8)]}); C.wall(WG,WX0,WX1,.7,WE-.05,'ashlar',{...W1,holes:C.holes(pw,1.0,2.1)}); C.wall(WB,Z1,WZ1,.7,WE,'ashlar',W1);
    C.fenetres(WG,pw,1.0,2.1,{style:'seg',k:.75,shut:C.SAGE,warm:.3}); C.fenetres(WF,pe,.6,1.8,{style:'plain',k:.8}); C.portefen(WF,10,1.35,2.75,{y0:.75,warm:.5}); H.stairs(WF,9.1,10.9,.1,2,.36,.42,C.LIME[1]); C.marquise(WF,9.0,11.0,4.0,{d:1.2}); C.quoins(WX1,WZ1,.75,WE-.3,1,1,{h:.55,l:.75}); C.quoins(WX0,WZ1,.75,WE-.3,-1,1,{h:.55,l:.75});
    C.seamroof({...RF.wing,gholes:C.holes([[c,WE+1.6]],.8,1.05)}); C.ovale(WG,[[c,WE+1.6]],.8,1.05,{key:0}); C.stringcourse(WG,WX0,WX1,WE+.02,{h:.26,d:.34}); C.lucarne(RF.wing,'x+',10.6,{t:.14,w:1.1,h:1.5}); C.epi(c,WE+WR+.1,WZ1+.3,.65); C.cheminee(WX0+1.1,9.2,WE+.6,11.6,{w:.8,d:1.4,pots:2}); }
  // ---------- front garden: clipped box along the walls, two box balls in stone planters ----------
  { const G=[]; [[-7.6,-3.5],[3.5,7.6]].forEach(([a,b])=>{ for(let z=a;z<b;z+=.42) bush(G,X1+.75,0,z,.42,.72,.3,3); }); [-2.25,2.25].forEach(z=>{ const x=PX+1.25; L.push([at(GEO(.86,.66,.86),x,.33,z),shade(C.LIME[2],.08)],[at(GEO(1.0,.12,1.0),x,.68,z),shade(C.ST,.06)]); for(let i=0;i<70;i++){ const a=H.R()*6.28,b=Math.acos(2*H.R()-1),r=.6; G.push([at(GEO(.3,.3,.3),x+Math.sin(b)*Math.cos(a)*r,1.35+Math.cos(b)*r,z+Math.sin(b)*Math.sin(a)*r,a,b,a),shade([62,104,48],.6)]); } }); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: granite plinth, floor joists, first courses of limestone, stone blocks and slates on site
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard}=H, C=FR(H), L=[]; base(H,C); block(AX,PX+.5,-PZ,PZ,0,.5,m.slab); C.wall(face('x',PX+.5),-PZ,PZ,0,.5,'ashlar',{len:1.3,h:.5});
  for(let z=Z0+.5;z<Z1;z+=.9) bb(L,X0+.2,X1-.2,PL,PL+.26,z-.1,z+.1,shade(pick(C.WOOD),.2)); for(let i=0;i<5;i++) for(let j=0;j<3;j++) if(i+j<5) bb(L,X0+.6+j*2.4,X0+2.9+j*2.4,PL+.26,PL+.36,Z0+.8+i*1.3,Z0+2+i*1.3,shade(C.WOOD[2],.2));
  const w=(F,a,b,h)=>C.wall(F,a,b,PL,PL+h,'ashlar',{len:1.45,h:.62,gap:.035}); w(face('x',X1),Z0,-AZ,1.24); w(face('x',X1),AZ,Z1,.62); w(face('z',Z1),X0,X1,.62); w(C.flip(face('x',X0)),Z0,Z1,1.24); w(C.flip(face('z',Z0)),X0,X1,1.24); [[X1-.45,X1,Z0,-AZ,1.2],[X1-.45,X1,AZ,Z1,.58],[X0,X0+.45,Z0,Z1,1.2],[X0,X1,Z0,Z0+.45,1.2],[X0,X1,Z1-.45,Z1,.58]].forEach(([a,b,c,d,h])=>block(a+.05,b-.02,c+.05,d-.02,PL,PL+h,m.slab)); C.quoins(X1,Z0,PL,PL+1.24,1,-1,{h:.62,l:.85});
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) if(k<2||i<2) bb(L,PX+.2+j*.85,PX+1.0+j*.85,.05+k*.52,.52+k*.52,4.2+i*1.05,5.2+i*1.05,shade(pick(C.LIME),.12)); for(let k=0;k<4;k++) for(let i=0;i<9;i++) bb(L,-2.6+(k%2)*.1,-1.9+(k%2)*.1,PL+.36+k*.42,PL+.75+k*.42,2+i*.14,2.1+i*.14,shade(pick(C.SLATE),.2));
  mesh(L); siteboard(PX+1.4,-5.4,0);
},

// 2: stone up to the first floor, bare timber above, mansard and gables as rafters, chimneys climbing, scaffold on the front
build2(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=FR(H), RF=roofs(), L=[], W=()=>shade(pick(C.WOOD),.22), W1={len:1.45,h:.62,gap:.035}; base(H,C); landing(H,C);
  const h1=C.holes(C.grid(BAYS,[Y1]),1.25,2.7); C.wall(face('x',X1),Z0,Z1,PL,F2-.1,'ashlar',{...W1,holes:[...h1,[-AZ,AZ,0,E]]}); C.wall(face('z',Z1),X0,X1,PL,F2-.1,'ashlar',W1); C.wall(C.flip(face('x',X0)),Z0,Z1,PL,F2-.1,'ashlar',W1); C.wall(C.flip(face('z',Z0)),X0,X1,PL,F2-.1,'ashlar',W1); C.wall(face('x',AX),-AZ,AZ,PL,F2-.1,'refend',{len:1.6,h:.55,d1:.22,holes:[[-.95,.95,PL,PL+3.6]]}); C.wall(face('z',AZ),X1,AX,PL,F2-.1,'ashlar',W1);
  // backs of the stone walls, floor and first-floor frame
  const bk=[]; h1.forEach(([a,b,c,d])=>0); block(X0+.05,X0+.5,Z0,Z1,PL,F2-.1,m.slab); block(X0,X1,Z0+.05,Z0+.5,PL,F2-.1,m.slab); block(X0,X1,Z1-.5,Z1-.02,PL,F2-.1,m.slab); [[Z0,-6.95],[-5.65,-4.65],[-3.35,-AZ],[AZ,3.35],[4.65,5.65],[6.95,Z1]].forEach(([a,b])=>block(X1-.45,X1-.02,a+.02,b-.02,PL,F2-.1,m.slab)); block(X1-.45,X1-.02,Z0+.02,Z1-.02,4.75,F2-.1,m.slab); block(X1-.45,X1-.02,Z0+.02,Z1-.02,PL,1.95,m.slab); [[-AZ,-.97],[.97,AZ]].forEach(([a,b])=>block(AX-.45,AX-.02,a+.02,b-.02,PL,F2-.1,m.slab)); block(AX-.45,AX-.02,-AZ+.02,AZ-.02,4.75,F2-.1,m.slab);
  bb(L,X0+.1,X1-.1,F2-.2,F2+.08,Z0+.1,Z1-.1,shade(C.WOOD[2],.12)); bb(L,X1-.2,AX-.1,F2-.2,F2+.08,-AZ+.1,AZ-.1,shade(C.WOOD[1],.12));
  const st=(ax,p,a,b,top)=>{ const F=face(ax,p-.12); for(let s=a;s<=b+.01;s+=(b-a)/Math.round((b-a)/1.35)) F.bb(L,s-.1,s+.1,F2,top,0,.22,W()); F.bb(L,a,b,top-.2,top,0,.26,W()); F.bb(L,a,b,Y2-1.2,Y2-1.05,0,.2,W()); }; st('x',X1-.15,Z0+.2,Z1-.2,E); st('x',X0+.25,Z0+.2,Z1-.2,E); st('z',Z1-.15,X0+.2,X1-.2,E); st('z',Z0+.25,X0+.2,X1-.2,E); st('x',AX-.15,-AZ+.2,AZ-.2,AE+.8); st('z',AZ-.15,X1,AX-.2,AE+.8); st('z',-AZ+.25,X1,AX-.2,AE+.8);
  C.roofframe({...RF.main,step:1.15}); C.roofframe({...RF.bay,step:.9}); C.roofframe({...RF.wing,step:1}); CH.forEach(([x,z],i)=>C.cheminee(x,z,PL,i?15.2:17.8,{w:2.5,d:.95,pots:1}));
  C.wall(face('x',WX1),Z1,WZ1,.7,3.2,'ashlar',{...W1,holes:[[9.2,10.8,0,3.7]]}); C.wall(face('z',WZ1),WX0,WX1,.7,3.2,'ashlar',{...W1,holes:C.holes([[-2.75,2.75],[.55,2.75]],1.0,2.1)}); [[WX0+.2,WZ1-.2],[WX1-.2,WZ1-.2],[WX1-.2,Z1+.6],[WX0+.2,Z1+.6],[-1.1,WZ1-.2]].forEach(([x,z])=>bb(L,x-.13,x+.13,.6,WE,z-.13,z+.13,W()));
  [-2.35,2.35].forEach(z=>bb(L,PX-.13,PX+.13,PL,F2-.5,z-.13,z+.13,W())); bb(L,AX,PX+.2,F2-.6,F2-.3,-2.6,2.6,shade(C.WOOD[1],.12));
  mesh(L); scaffold(face('x',X1+.1),Z0-.1,-AZ-.3,E-1.4,.4); siteboard(PX+1.4,6.0,0);
},

// 3: stone up everywhere, windows and shutters only on the far half, mansard half slated, balcony without rail, wing roof half covered
build3(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold,at,cy}=H, C=FR(H), RF=roofs(), L=[], FX=face('x',X1), FZ=face('z',Z1), FA=face('x',AX), W1={len:1.45,h:.62,gap:.035,v:.13}; base(H,C); landing(H,C);
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.slab); block(X1-.1,AX-.02,-AZ+.02,AZ-.02,0,AE+.8,m.slab); const pn=C.grid([4,6.3],[Y1,Y2]), pf=C.grid([-6.3,-4],[Y1,Y2]), ps=C.grid(SIDE,[Y2]);
  C.wall(FX,Z0,Z1,PL,E-.1,'ashlar',{...W1,holes:[...C.holes(pf,WW,WH),...C.holes(pn,1.2,2.6),[-AZ,AZ,0,E]]}); C.wall(FZ,X0,X1,PL,E-.1,'ashlar',{...W1,holes:[[WX0,WX1,0,WE],...C.holes(ps,1.2,2.6)]}); C.wall(C.flip(face('x',X0)),Z0,Z1,PL,E,'ashlar',W1); C.wall(C.flip(face('z',Z0)),X0,X1,PL,E,'ashlar',W1); C.fenetres(FX,pf,WW,WH,{style:'stone',k:.75,shut:C.SAGE,warm:.05}); [[X1,Z1,1,1],[X1,Z0,1,-1],[X0,Z1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,PL+.15,E-.8,i,j,{h:.62,l:.85})); C.cornice(FX,Z0,-AZ,E-.03,{h:.72,d:.42,bs:.62});
  const dd=[[-.95,.95,PL,PL+3.4],[-.9,.9,F2+.1,F2+3.2]]; C.wall(FA,-AZ,AZ,PL,F2-.1,'refend',{len:1.6,h:.55,d1:.22,holes:dd}); C.wall(FA,-AZ,AZ,F2-.05,AE+.8,'ashlar',{...W1,holes:dd}); C.wall(face('z',AZ),X1,AX,PL,AE+.8,'ashlar',W1);
  { const B=[]; [...pn.map(p=>[FX,...p]),...ps.map(p=>[FZ,...p])].forEach(([F,s,y])=>F.bb(B,s-.6,s+.6,y-1.3,y+1.3,0,.06,[20,18,16])); dd.forEach(a=>FA.bb(B,...a,0,.06,[20,18,16])); mesh(B); }
  C.roofframe({...RF.main,step:1.15,part:.52}); C.roofframe({...RF.bay,step:.9}); CH.forEach(([x,z],i)=>C.cheminee(x,z,E-.5,CHT-i*1.4,{w:2.5,d:.95,pots:i?1:4})); C.lucarne(RF.main,'x+',DORM[0],{t:.1,w:1.5,h:2.1,warm:0});
  { const K=[]; [-2.35,-1.6,1.6,2.35].forEach(z=>K.push([at(cy(.19,.2,F2-.75-PL,12),PX,(PL+F2-.75)/2,z),shade(C.ST,.06)])); mesh(K); bb(L,AX,PX+.45,F2-.75,F2,-2.8,2.8,shade(C.LIME[1],.06)); }
  block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE,m.slab); C.wall(face('x',WX1),Z1,WZ1,.7,WE,'ashlar',{...W1,holes:[[9.2,10.8,0,3.7]]}); C.wall(face('z',WZ1),WX0,WX1,.7,WE,'ashlar',{...W1,holes:C.holes([[-2.75,2.75],[.55,2.75]],1.0,2.1)}); C.wall(C.flip(face('x',WX0)),Z1,WZ1,.7,WE,'ashlar',W1); { const B=[]; [-2.75,.55].forEach(s=>face('z',WZ1).bb(B,s-.55,s+.55,1.65,3.85,0,.06,[20,18,16])); face('x',WX1).bb(B,9.2,10.8,.7,3.7,0,.06,[20,18,16]); mesh(B); } C.roofframe({...RF.wing,step:1,part:.6});
  mesh(L); scaffold(FX,AZ+.4,Z1+.1,E-.8,.5); siteboard(PX+1.4,-6.0,0);
},

// burnt out: stone walls ragged and sooty with their window frames, mansard down to charred rafters, both chimneys standing, balcony broken
destroyed1(H){
  const {m,bb,shade,pick,mesh,face,rubble,scorch,bg,block}=H, C=FR(H), RF=roofs(), L=[], CHAR=[[52,42,36],[66,52,42],[40,35,32]], BL=C.burn(C.LIME);
  scorch(X0,PX,Z0,WZ1-.5); block(X0,X1,Z0,Z1,0,PL-.1,m.slab); [[face('x',X1),Z0,Z1],[face('z',Z1),X0,X1]].forEach(([F,a,b])=>C.wall(F,a,b,0,PL,'ashlar',{len:1.5,h:.52,cols:C.burn(C.GRANIT)})); block(X1-.2,AX-.02,-AZ,AZ,0,PL,m.slab);
  const wo={kind:'ashlar',y0:PL}, win=C.holes(C.grid(BAYS,[Y1]).concat(C.grid([-6.3,-4],[Y2])),WW,WH,.05); C.brokenwall(face('x',X1),Z0,Z1,s=>Math.abs(s)<AZ?0:s<0?9.4-Math.abs(s+5)*.25:7.2-(s-3)*.3,{...wo,holes:win}); C.brokenwall(face('z',Z1),X0,X1,s=>s<0?8.8-Math.abs(s+3)*.3:6.8-s*.25,{...wo,holes:C.holes([[-2.7,Y2]],WW,WH,.05)}); C.brokenwall(C.flip(face('x',X0)),Z0,Z1,s=>8.6+Math.sin(s)*.9,wo); C.brokenwall(C.flip(face('z',Z0)),X0,X1,s=>9.4-Math.abs(s)*.25,wo);
  C.brokenwall(face('x',AX),-AZ,AZ,s=>s<-.8?9.6:s<1?0:6.4,{...wo}); C.brokenwall(face('z',AZ),X1,AX,s=>6,wo); C.brokenwall(C.flip(face('z',-AZ)),X1,AX,s=>8.8,wo);
  { const W=[],q=()=>shade([160,152,134],.2),fr=(F,s,y)=>{ [-1,1].forEach(e=>F.bb(W,s+e*.66-.13,s+e*.66+.13,y-1.3,y+1.3,0,.36,q())); F.bb(W,s-.9,s+.9,y+1.28,y+1.56,0,.44,q()); F.bb(W,s-.9,s+.9,y-1.52,y-1.28,0,.46,q()); }; [[-6.3,Y1],[-4,Y1],[-6.3,Y2],[-4,Y2],[4,Y1],[6.3,Y1]].forEach(([s,y])=>fr(face('x',X1),s,y)); fr(face('z',Z1),-2.7,Y2); mesh(W); C.shutters(face('x',X1),[[-6.3,Y1],[-6.3,Y2]],WW,WH,[74,86,72],{t:.24}); }
  [[X1,Z0,1,-1,8.6],[X1,Z1,1,1,5.6],[X0,Z1,-1,1,7.6]].forEach(([x,z,i,j,h])=>C.quoins(x,z,PL+.1,h,i,j,{h:.62,l:.85,q:[158,150,132]})); CH.forEach(([x,z],i)=>C.cheminee(x,z,PL-.1,i?E+4.2:CHT,{w:2.5,d:.95,burnt:i?2:1,pots:4}));
  C.brokenroof({...RF.main,y:E-1.2,h:5.4,h1:3.9,keep:.5,drop:7}); C.brokenroof({...RF.wing,y:WE-1.1,keep:.45,drop:4});
  for(let i=0;i<4;i++) L.push([bg([X0+1,PL+.5+i*.4,-6+i*3],[X1-1,PL+1.6,-5+i*3.2],.18,.18,5),shade(pick(CHAR),.2)]);
  // porch: two columns with a corner of the balcony left, its rail hanging, the rest on the steps
  landing(H,C); [-2.35,-1.6].forEach(z=>L.push([bg([PX,PL,z],[PX,F2-.75,z],.21,.19,10),[172,164,146]])); bb(L,AX,PX+.45,F2-.75,F2,-2.8,-.7,shade([166,158,140],.1)); C.ironrail(face('x',PX+.38),-2.75,-.9,F2,{h:.98,step:.3}); L.push([bg([PX+.9,.32,1.0],[PX+1.6,.32,4.2],.21,.19,9),[172,164,146]],[bg([PX-1.0,PL+.22,2.3],[PX+.6,PL+.22,.9],.21,.19,9),[160,152,134]]); H.bb(L,PX-.9,PX+.5,PL,PL+.4,.6,2.4,shade([150,142,124],.1));
  C.brokenwall(face('x',WX1),Z1,WZ1,s=>4.2+Math.sin(s*2)*.6,{kind:'ashlar',y0:.5}); C.brokenwall(face('z',WZ1),WX0,WX1,s=>4.6-Math.abs(s)*.25,{kind:'ashlar',y0:.5,holes:C.holes([[-2.75,2.75]],1.0,2.1)}); C.brokenwall(C.flip(face('x',WX0)),Z1,WZ1,s=>4.0,{kind:'ashlar',y0:.5}); block(WX0,WX1,Z1,WZ1,0,.6,m.dark);
  { const B=[]; for(let z=-7.4;z<-3.6;z+=1) bb(B,X1+.24,X1+.42,9.0,9.28,z+.06,z+.94,[255,255,255]); mesh(B,m.team); bb(L,X1,X1+.27,8.94,9.34,-7.5,-3.4,[60,56,50]); }
  mesh(L); C.tilefall(X1+.6,PX+1.4,-8,-3.4,16,'slate'); C.tilefall(X1+.3,PX+.8,3.6,8,16,'slate');
  rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.4,170,{ember:.08}); rubble(WX0+.4,WX1-.4,Z1+.3,WZ1-.4,2,60,{ember:.06});
},

// low heap of limestone and slate; one chimney stump, two fallen columns and the bent balcony rail
destroyed2(H){
  const {m,bg,mesh,face,rubble,scorch,shade,pick,block,J,R}=H, C=FR(H), L=[], CHAR=[[52,42,36],[70,54,42],[40,35,32]], BL=C.burn(C.LIME), HEAP={cols:[...BL,[176,168,148],[190,182,162],[66,74,86],[58,64,74],[60,48,40]]};
  scorch(X0,PX,Z0,WZ1-.5); block(X0,X1,Z0,Z1,0,.6,m.dark); C.wall(face('x',X1),Z0,Z1,0,.8,'ashlar',{len:1.5,h:.4,cols:BL}); C.wall(face('z',Z1),X0,X1,0,.8,'ashlar',{len:1.5,h:.4,cols:BL});
  C.brokenwall(C.flip(face('x',X0)),Z0,Z1,s=>2.0+Math.sin(s)*.6,{kind:'ashlar'}); C.brokenwall(C.flip(face('z',Z0)),X0,X1,s=>2.4-Math.abs(s)*.15,{kind:'ashlar'}); C.brokenwall(face('x',X1),Z0,-3.5,s=>1.7,{kind:'ashlar'}); C.cheminee(...CH[0],0,3.9,{w:2.5,d:.95,burnt:2});
  for(let i=0;i<12;i++){ const x=-3.4+R()*6.6,z=-6.4+R()*13,a=R()*3.14,l=1.2+R()*1.1,y=1.0+R()*1.5; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.2),z+Math.sin(a)*l],.13,.13,5),shade(pick(CHAR),.25)]); }
  block(X1,PX+.5,-PZ,PZ,0,.5,m.slab); L.push([bg([PX-.4,.7,-2.4],[PX+.6,.7,1.6],.21,.19,9),[178,170,152]],[bg([X1+.8,.7,.6],[PX-.4,.7,2.6],.21,.19,9),[162,154,136]]); mesh(L);
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.2,360,HEAP); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.8,130,HEAP); C.tilefall(X0+.5,X1+1,Z0+.5,Z1,110,'slate',2.2);
}});
}
