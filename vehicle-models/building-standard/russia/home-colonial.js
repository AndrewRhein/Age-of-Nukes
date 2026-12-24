// Russian merchant's house (ru-home-colonial), 2 × 2 tiles: the Russian counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey block with a long roof to the sun, a chimney at each gable end, three dormers in a row, a two-storey
// four-post porch with its own gable in the middle of the front, a lower one-storey wing on +Z.
// Russian: painted board walls with white corner boards, carved white window frames (nalichniki), a steep oxide-red sheet-metal roof with
// carved barge boards, a two-level porch on turned posts with a balcony, a wing of round logs with crossed corners, tin chimney hoods.
{
// ---------- shared by every state (metres) ----------
const X0=-5.6, X1=5.6, Z0=-8.2, Z1=8.2;                    // main block
const PL=1.1, F2=5.8, E=10.3, RS=6.7, OV=.8;               // plinth top, upper floor, eaves, roof rise, eave overhang
const PX=8.7, PZ=3.3, PE=9.3;                              // porch: post line, half width, top of the posts
const POSTS=[-2.95,-1.15,1.15,2.95];
const WX0=-4.6, WX1=2.4, WZ1=12.3, WE=5.4;                 // log wing on +Z
const CH=[[-.0,-6.7],[-.0,6.7]], CHT=19.7;                 // chimneys on the ridge near each gable
const BAYS=[-6.5,-4.25,4.25,6.5], UP=[-6.5,-4.25,0,4.25,6.5], Y1=3.35, Y2=8.0, WW=1.05, WH=2.0;
const DORM=[-4.4,0,4.4], SIDE=[-3.1,0,3.1];
const RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]];
const roofs=C=>({ main:{x0:X0,x1:X1,z0:Z0,z1:Z1,y:E-.05,h:RS,over:OV,kind:'gable',ax:'z',cols:C.OXIDE,tw:.8,th:3.4,carved:1,gable:'boards',gcols:C.BLUEB,s:.85},
  wing:{x0:WX0,x1:WX1,z0:Z1+.2,z1:WZ1,y:WE,h:3.5,over:.6,kind:'gable',ax:'z',cols:C.OXIDE,tw:.75,th:2.0,carved:1,gable:'boards',gcols:C.LOG,s:.75,snow:0},
  porch:{x0:X1+.2,x1:PX+.25,z0:-PZ,z1:PZ,y:PE+.75,h:2.9,over:.5,kind:'gable',ax:'x',cols:C.OXIDE,tw:.7,th:1.8,carved:1,gable:'boards',gcols:C.WHITEW,s:.75,snow:0} });
const platform=(H,C,h=PL)=>{ const {bx,bb,mesh,face,m,shade,pick}=H, L=[]; bx(X1,PX+.4,0,h-.12,-PZ-.3,PZ+.3,m.slab); C.brick(face('x',PX+.4),-PZ-.3,PZ+.3,0,h-.12,{len:.8,h:.36,d1:.12,holes:[[-1.5,1.5,0,h]]}); [face('z',PZ+.3),C.flip(face('z',-PZ-.3))].forEach(F=>C.brick(F,X1,PX+.4,0,h-.12,{len:.8,h:.36,d1:.12})); for(let i=0;i<9;i++) bb(L,X1,PX+.6,h-.12,h,-PZ-.4+i*.755,-PZ-.4+(i+1)*.755-.03,shade(pick(C.LOG),.14)); mesh(L); };

registerBuilding({ id:'ru-home-colonial', name:'Russian Merchant House', role:'Painted timber house with carved windows and a balcony porch · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const {m,bg,at,cy,bb,shade,face,mesh,block,bush}=H, C=RU(H), RF=roofs(C), {flip}=C, L=[], Q=[], LT=[255,222,150], SH=[58,96,112];
  const FX=face('x',X1), FZ=face('z',Z1), BX=flip(face('x',X0)), BZ=flip(face('z',Z0)), WF=face('x',WX1), WG=face('z',WZ1), WB=flip(face('x',WX0)), c=(WX0+WX1)/2;
  // ---------- main block: brick plinth, painted boards, carved windows, white corner boards ----------
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.slab);
  const pf=C.grid(BAYS,[Y1]).concat(C.grid(UP.filter(z=>z),[Y2])), pb=C.grid(C.spread(Z0+.6,Z1-.6,5),[Y1,Y2]), ps=C.grid(SIDE,[Y2]), pq=C.grid(SIDE,[Y1,Y2]);
  [[FX,Z0,Z1,[...C.holes(pf,WW,WH),[-.85,.85,PL,PL+3],[-.8,.8,F2,F2+2.9]]],[BX,Z0,Z1,C.holes(pb,WW,WH)],[FZ,X0,X1,[...C.holes(ps,WW,WH),[WX0,WX1,0,WE+.4]]],[BZ,X0,X1,C.holes(pq,WW,WH)]].forEach(([F,a,b,h],i)=>{ C.boards(F,a,b,PL+.1,E,{holes:h}); C.brick(F,a,b,0,PL-.1,{len:.8,h:.36,d1:.2,holes:i===2?[[WX0,WX1,0,PL]]:[]}); F.bb(L,a-.15,b+.15,PL-.1,PL+.12,0,.36,C.WHITE); C.lace(F,a,b,F2+.05,{h:.38,d:.22}); F.bb(L,a-.05,b+.05,F2+.05,F2+.2,0,.34,C.WHITE); });
  C.windows(FX,pf.filter(p=>p[1]<5),WW,WH,{style:'carved',k:.72,ny:2,warm:.2}); C.windows(FX,pf.filter(p=>p[1]>5),WW,WH,{style:'carved',k:.72,ny:2,warm:.2}); C.windows(BX,pb,WW,WH,{style:'carved',k:.72,ny:2}); C.windows(FZ,ps,WW,WH,{style:'carved',k:.72,ny:2}); C.windows(BZ,pq,WW,WH,{style:'carved',k:.72,ny:2});
  [[X1,Z1,1,1],[X1,Z0,1,-1],[X0,Z1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>{ for(let k=0;k<4;k++){ const y0=PL+.12+(E-PL-.3)*k/4,y1=PL+.12+(E-PL-.3)*(k+1)/4-.03; bb(L,Math.min(x-i*.45,x+i*.24),Math.max(x-i*.45,x+i*.24),y0,y1,Math.min(z-j*.45,z+j*.24),Math.max(z-j*.45,z+j*.24),shade(C.WHITE,.08)); } });
  [FX,BX].forEach(F=>{ C.lace(F,Z0,Z1,E-.1,{h:.5,d:.3}); });
  // ---------- roof with three dormers, chimneys ----------
  C.seamroof({...RF.main,gholes:C.holes([[0,E+2.5]],1.3,1.9)}); [FZ,BZ].forEach(F=>{ C.windows(F,[[0,E+2.5]],1.3,1.9,{style:'carved',k:.72,ny:2}); F.bb(L,X0-.1,X1+.1,E-.12,E+.12,0,.4,C.WHITE); C.lace(F,X0,X1,E-.1,{h:.55,d:.28}); });
  DORM.forEach(z=>C.dormer(RF.main,'x+',z,{t:.3,w:1.75,h:2.0,cheek:C.BLUEB}));
  CH.forEach(([x,z])=>C.chimney(x,z,E+RS-2,CHT,{w:1.6,d:1.15}));
  C.downpipe(FX,[Z0+.75,Z1-.75],.1,E-1.0,{d:.42,r:.1}); C.downpipe(BX,[Z0+.75,Z1-.75],.1,E-1.0,{d:.42,r:.1});
  // ---------- porch on two levels: turned posts, balcony, carved gable ----------
  { platform(H,C); H.stairs(face('x',PX+.45),-1.45,1.45,0,3,PL/3,.42,[164,132,94]); const P=POSTS.map(z=>[PX,z]).concat([[X1+.35,-2.95],[X1+.35,2.95]]); C.turnedposts(P,PL,F2-.45,.27); C.turnedposts(P,F2,PE,.24);
    const Fp=face('x',PX+.2), Fa=face('z',PZ-.12), Fb=flip(face('z',-PZ+.12)); bb(L,X1,PX+.35,F2-.45,F2-.02,-PZ-.05,PZ+.05,shade(C.WHITE,.06)); for(let i=0;i<8;i++) bb(L,X1,PX+.45,F2-.02,F2+.1,-PZ-.12+i*.84,-PZ-.12+(i+1)*.84-.03,shade(C.LOG[1],.14)); C.lace(face('x',PX+.35),-PZ,PZ,F2-.42,{h:.5,d:.12}); C.lace(face('z',PZ+.05),X1,PX+.3,F2-.42,{h:.5,d:.12});
    [[-2.95,-1.15],[-1.15,1.15],[1.15,2.95]].forEach(([a,b],i)=>{ C.railing(face('x',PX),a+.2,b-.2,F2+.1,{h:.95,q2:C.BLUEB[2]}); if(i!==1) C.railing(face('x',PX),a+.2,b-.2,PL,{h:.9,q2:C.BLUEB[2]}); [F2-.45,PE].forEach(y=>[[a,1],[b,-1]].forEach(([s,e])=>{ face('x',PX-.06).bar(L,[s+e*.15,y-.85],[s+e*.75,y-.1],.16,.12,C.WHITE); })); }); [PZ-.35,-PZ+.35].forEach(z=>[PL,F2+.1].forEach(y=>C.railing(face('z',z),X1+.5,PX-.25,y,{h:y>5?.95:.9,q2:C.BLUEB[2]})));
    bb(L,X1,PX+.25,PE,PE+.6,-PZ,PZ,shade(C.WHITE,.06)); H.trim(face('x',PX+.25),-PZ,PZ,PE+.36,.16); H.trim(face('z',PZ),X1+.3,PX+.25,PE+.36,.16); C.lace(face('x',PX+.25),-PZ,PZ,PE+.06,{h:.55,d:.12}); C.lace(face('z',PZ),X1+.3,PX+.2,PE+.06,{h:.55,d:.12}); C.seamroof({...RF.porch,band:0});
    // rising sun carved in the porch gable
    { const F=face('x',PX+.25),S=[],y=PE+1.0; for(let i=0;i<9;i++){ const t=Math.PI*(i+.5)/9; F.bar(S,[Math.cos(t)*.45,y+Math.sin(t)*.45],[Math.cos(t)*1.25,y+Math.sin(t)*1.12],.17,.3,i%2?C.OXIDE[2]:[214,172,84]); } F.bb(S,-.42,.42,y-.1,y+.32,.1,.34,[214,172,84]); mesh(S); }
    C.doors(FX,0,1.5,2.7,{y0:PL,q:C.DOOR}); C.doors(FX,0,1.4,2.55,{y0:F2+.1,q:[78,112,124]}); [-1.2,1.2].forEach(z=>{ FX.bb(L,z-.1,z+.1,PL+2.55,PL+2.65,0,.45,[40,40,40]); FX.bb(Q,z-.14,z+.14,PL+2.1,PL+2.5,.2,.5,LT); }); }
  // ---------- log wing: crossed corners, carved windows, own gable roof ----------
  { const pw=[[c-1.7,3.0],[c+1.7,3.0]], dr=[[9.4,11.0,.0,PL+2.6]]; block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE+.3,m.slab); C.logs(WF,Z1+.1,WZ1,.7,WE+.35,{holes:dr}); C.logs(WG,WX0,WX1,.7,WE+.1,{holes:C.holes(pw,1.15,1.8)}); C.logs(WB,Z1,WZ1,.7,WE+.35,{}); C.brick(WF,Z1,WZ1,0,.7,{len:.8,h:.35,d1:.24,holes:[[9.4,11,0,.7]]}); C.brick(WG,WX0,WX1,0,.7,{len:.8,h:.35,d1:.24}); C.logcorner(WX1,WZ1,.7,WE+.1,1,1); C.logcorner(WX0,WZ1,.7,WE+.1,-1,1);
    C.windows(WG,pw,1.15,1.8,{style:'carved',k:.72,ny:2,shut:SH,warm:.3}); C.doors(WF,10.2,1.3,2.5,{y0:.75,n:1,q:[96,62,42]}); H.stairs(WF,9.3,11.1,.1,2,.36,.42,[164,132,94]); C.seamroof({kind:'lean',A:[WX1+1.35,3.75,11.5],B:[WX1+1.35,3.75,8.9],C:[WX1+.1,4.45,8.9],D:[WX1+.1,4.45,11.5],cols:C.OXIDE,tw:.65,th:1.6,band:0,snow:0,s:.5}); [9.1,11.3].forEach(z=>L.push([bg([WX1+.15,3.0,z],[WX1+1.15,3.75,z],.07,.07,5),C.WHITE]));
    C.seamroof({...RF.wing,gholes:C.holes([[c,WE+1.35]],.8,.9)}); C.windows(WG,[[c,WE+1.35]],.8,.9,{style:'plain',ny:1}); WG.bb(L,WX0-.1,WX1+.1,WE-.1,WE+.1,0,.42,C.WHITE); C.lace(WG,WX0,WX1,WE-.08,{h:.45,d:.34}); C.satdish(FZ,[[4.4,6.9]],{r:.45}); }
  // ---------- front garden: low picket fence, lilac bushes, water butt under the downpipe ----------
  { const G=[]; [[-7.9,-3.8],[3.8,7.9]].forEach(([a,b])=>{ C.picket(X1+1.9,a,X1+1.9,b,{h:1.05}); C.picket(X1+.2,a<0?a:b,X1+1.9,a<0?a:b,{h:1.05}); for(let z=a+.5;z<b-.2;z+=.62) bush(G,X1+.95,0,z,.7,1.15,.4,3); }); mesh(G,m.leaf); const B=[]; for(let k=0;k<6;k++) B.push([at(cy(.42,.42,.19,10),X1+.75,.1+k*.2,Z1-.35),shade(k%3===1?[84,88,90]:C.LOG[3],.12)]); mesh(B); }
  mesh(L); mesh(Q,m.sign);
},

// 1: brick plinth, floor joists, the first crowns of logs with crossed corners, log pile and bricks on site
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,cy,at}=H, C=RU(H), L=[];
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,PL-.1,m.slab); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.6,m.slab); block(X1,PX+.4,-PZ-.3,PZ+.3,0,.5,m.slab);
  [[face('x',X1),Z0,Z1],[face('z',Z1),X0,X1],[C.flip(face('x',X0)),Z0,Z1]].forEach(([F,a,b],i)=>C.brick(F,a,b,0,PL-.1,{len:.8,h:.36,d1:.2,holes:i===1?[[WX0,WX1,0,.6]]:[]})); C.brick(face('x',WX1),Z1,WZ1,0,.7,{len:.8,h:.35,d1:.24}); C.brick(face('z',WZ1),WX0,WX1,0,.7,{len:.8,h:.35,d1:.24}); C.brick(face('x',PX+.4),-PZ-.3,PZ+.3,0,.5,{len:.8,h:.3});
  for(let z=Z0+.5;z<Z1;z+=.9) bb(L,X0+.2,X1-.2,PL-.1,PL+.18,z-.1,z+.1,shade(pick(C.WOOD),.2)); for(let i=0;i<5;i++) for(let j=0;j<3;j++) if(i+j<5) bb(L,X0+.4+j*2.4,X0+2.7+j*2.4,PL+.18,PL+.28,Z0+.6+i*1.3,Z0+1.8+i*1.3,shade(C.WOOD[2],.2));
  const o={cols:RAW}; C.logs(face('x',X1),Z0,1.5,PL,PL+1.35,o); C.logs(face('x',X1),1.5,Z1,PL,PL+.45,o); C.logs(face('z',Z1),X0,X1,PL,PL+.45,o); C.logs(C.flip(face('x',X0)),Z0,Z1,PL,PL+.9,o); C.logs(C.flip(face('z',Z0)),X0,X1,PL,PL+1.35,o); [[X1,Z0,1,-1,1.35],[X1,Z1,1,1,.45],[X0,Z1,-1,1,.45],[X0,Z0,-1,-1,.9]].forEach(([x,z,i,j,h])=>C.logcorner(x,z,PL,PL+h,i,j,{cols:RAW}));
  { const P=[]; for(let k=0;k<3;k++) for(let i=0;i<4-k;i++) P.push([at(cy(.26,.26,4.4,8),PX+.75+(i+k/2)*.52-.9,.26+k*.45,6.1,Math.PI/2),shade(pick(RAW),.2)]); mesh(P); }
  [[-2.4,3.2],[-.2,3.2]].forEach(([x,z])=>{ for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,x-.95+i*.48,x-.52+i*.48,PL+.2+k*.26,PL+.42+k*.26,z-.8,z+.8,shade(pick(C.BRICK),.2)); });
  mesh(L); siteboard(PX+1.4,-5.4,0);
},

// 2: bare log walls to the upper floor, timber frame above, every roof as rafters, chimneys climbing, scaffold on the front
build2(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=RU(H), RF=roofs(C), L=[], W=()=>shade(pick(C.WOOD),.22), o={cols:RAW};
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,PL-.1,m.slab); block(WX0+.1,WX1-.1,Z1,WZ1-.1,0,.6,m.slab); platform(H,C);
  const gaps=C.holes(C.grid(BAYS,[Y1]),1.2,2.1); C.brick(face('x',X1),Z0,Z1,0,PL-.1,{len:.8,h:.36,d1:.2}); C.brick(face('z',Z1),X0,X1,0,PL-.1,{len:.8,h:.36,d1:.2}); C.brick(face('z',WZ1),WX0,WX1,0,.7,{len:.8,h:.35,d1:.24}); C.brick(face('x',WX1),Z1,WZ1,0,.7,{len:.8,h:.35,d1:.24});
  C.logs(face('x',X1),Z0,Z1,PL,F2-.1,{...o,holes:[...gaps,[-.85,.85,PL,PL+2.8]]}); C.logs(face('z',Z1),X0,X1,PL,F2-.1,o); C.logs(C.flip(face('x',X0)),Z0,Z1,PL,F2-.1,o); C.logs(C.flip(face('z',Z0)),X0,X1,PL,F2-.1,o); [[X1,Z0,1,-1],[X1,Z1,1,1],[X0,Z1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>C.logcorner(x,z,PL,F2-.1,i,j,o));
  C.logs(face('x',WX1),Z1,WZ1,.7,3.4,{...o,holes:[[9.4,11,.7,3.4]]}); C.logs(face('z',WZ1),WX0,WX1,.7,3.4,{...o,holes:C.holes([[-2.8,3],[.6,3]],1.15,1.8)}); C.logcorner(WX1,WZ1,.7,3.4,1,1,o); C.logcorner(WX0,WZ1,.7,3.4,-1,1,o); for(const [x,z] of [[WX0+.2,WZ1-.2],[WX1-.2,WZ1-.2],[WX1-.2,Z1+.5],[WX0+.2,Z1+.5],[(WX0+WX1)/2,WZ1-.2]]) bb(L,x-.13,x+.13,3.3,WE,z-.13,z+.13,W());
  // upper floor: posts, braces, plates
  bb(L,X0+.1,X1-.1,F2-.2,F2+.08,Z0+.1,Z1-.1,shade(C.WOOD[2],.12)); const st=(ax,p,a,b)=>{ const F=face(ax,p-.12); for(let s=a;s<=b+.01;s+=(b-a)/Math.round((b-a)/1.35)) F.bb(L,s-.1,s+.1,F2,E,0,.22,W()); F.bb(L,a,b,E-.2,E,0,.26,W()); F.bb(L,a,b,Y2-1.1,Y2-.95,0,.2,W()); F.bar(L,[a+.1,F2+.1],[a+2.4,E-.2],.16,.2,W()); F.bar(L,[b-.1,F2+.1],[b-2.4,E-.2],.16,.2,W()); }; st('x',X1-.15,Z0+.2,Z1-.2); st('x',X0+.25,Z0+.2,Z1-.2); st('z',Z1-.15,X0+.2,X1-.2); st('z',Z0+.25,X0+.2,X1-.2);
  C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.wing,step:1}); CH.forEach(([x,z],i)=>C.chimney(x,z,PL,i?E+RS-1:CHT-1.2,{w:1.6,d:1.15,hood:0}));
  { const P=POSTS.map(z=>[PX,z]); P.forEach(([x,z],i)=>bb(L,x-.18,x+.18,PL,i%3?F2:PE,z-.18,z+.18,W())); bb(L,X1,PX+.2,F2-.3,F2,-PZ,PZ,shade(C.WOOD[1],.12)); bb(L,PX-.15,PX+.15,PE,PE+.3,-PZ,PZ,W()); }
  mesh(L); scaffold(face('x',X1+.1),Z0-.1,-3.5,E-1.6,.4); siteboard(PX+1.4,6.0,0);
},

// 3: boarded and painted on the far half, raw logs on the near half, roof sheets half laid, porch posts up without rails or roof
build3(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=RU(H), RF=roofs(C), L=[], o={cols:RAW}, FX=face('x',X1), FZ=face('z',Z1);
  block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.slab); const near=[4.25,6.5], far=[-6.5,-4.25], pn=C.grid(near,[Y1,Y2]), pf=C.grid(far,[Y1,Y2]), dr=[[-.85,.85,PL,PL+3],[-.8,.8,F2,F2+2.9]];
  C.boards(FX,Z0,-1.2,PL+.1,E,{holes:C.holes(pf,WW,WH)}); C.logs(FX,-1.2,Z1,PL+.1,E,{...o,holes:[...C.holes(pn,1.2,2.1),...dr]}); C.logs(FZ,X0,X1,PL,E,{...o,holes:[[WX0,WX1,0,WE],...C.holes(C.grid(SIDE,[Y2]),1.2,2.1)]}); C.boards(C.flip(face('x',X0)),Z0,Z1,PL,E,{}); C.boards(C.flip(face('z',Z0)),X0,X1,PL,E,{}); C.logcorner(X1,Z1,PL,E-.1,1,1,o); C.logcorner(X0,Z1,PL,E-.1,-1,1,o);
  [[FX,Z0,Z1],[FZ,X0,X1],[C.flip(face('x',X0)),Z0,Z1],[C.flip(face('z',Z0)),X0,X1]].forEach(([F,a,b],i)=>C.brick(F,a,b,0,PL,{len:.8,h:.36,d1:.2,holes:i===1?[[WX0,WX1,0,PL]]:[]})); C.windows(FX,pf,WW,WH,{style:'carved',k:.72,ny:2,warm:.05}); { const B=[]; [...pn.map(p=>[FX,...p]),...C.grid(SIDE,[Y2]).map(p=>[FZ,...p])].forEach(([F,s,y])=>F.bb(B,s-.6,s+.6,y-1.05,y+1.05,0,.06,[20,18,16])); FX.bb(B,-.85,.85,PL,PL+3,0,.06,[20,18,16]); FX.bb(B,-.8,.8,F2,F2+2.9,0,.06,[20,18,16]); mesh(B); }
  bb(L,X1-.4,X1+.24,PL+.1,E-.1,Z0-.24,Z0+.45,C.WHITE); C.lace(FX,Z0,-1.2,F2+.05,{h:.5,d:.24}); C.lace(FX,Z0,-1.2,E-.1,{h:.7,d:.3});
  C.roofframe({...RF.main,step:1.2,part:.52}); CH.forEach(([x,z],i)=>C.chimney(x,z,E,CHT,{w:1.6,d:1.15,hood:i?0:1})); [face('z',Z1)].forEach(F=>{ for(let x=X0+.5;x<X1;x+=1.0) F.bb(L,x-.08,x+.08,E,E+(RS)*(1-Math.abs(x)/6.4)-.2,-.3,-.1,shade(pick(C.WOOD),.2)); });
  platform(H,C); C.turnedposts(POSTS.map(z=>[PX,z]),PL,F2-.45,.27); C.turnedposts(POSTS.map(z=>[PX,z]),F2,PE,.24); bb(L,X1,PX+.35,F2-.45,F2-.02,-PZ-.05,PZ+.05,shade(C.WHITE,.06)); bb(L,PX-.2,PX+.2,PE,PE+.5,-PZ,PZ,shade(C.WOOD[0],.1)); [-PZ+.2,PZ-.2].forEach(z=>bb(L,X1,PX,PE,PE+.4,z-.15,z+.15,shade(C.WOOD[1],.1))); C.roofframe({...RF.porch,step:.9,y:PE+.5});
  // wing: log walls up, roof sheets half laid
  block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,WE+.2,m.slab); C.logs(face('x',WX1),Z1+.1,WZ1,.7,WE+.35,{holes:[[9.4,11,0,PL+2.6]]}); C.logs(face('z',WZ1),WX0,WX1,.7,WE+.1,{holes:C.holes([[-2.8,3],[.6,3]],1.15,1.8)}); C.logs(C.flip(face('x',WX0)),Z1,WZ1,.7,WE+.3,{}); C.brick(face('x',WX1),Z1,WZ1,0,.7,{len:.8,h:.35,d1:.24}); C.brick(face('z',WZ1),WX0,WX1,0,.7,{len:.8,h:.35,d1:.24}); C.logcorner(WX1,WZ1,.7,WE+.1,1,1); C.logcorner(WX0,WZ1,.7,WE+.1,-1,1); { const B=[]; [-2.8,.6].forEach(s=>face('z',WZ1).bb(B,s-.58,s+.58,2.1,3.9,0,.06,[20,18,16])); face('x',WX1).bb(B,9.4,11,.7,PL+2.6,0,.06,[20,18,16]); mesh(B); } C.roofframe({...RF.wing,step:1,part:.5});
  mesh(L); scaffold(FX,PZ+.4,Z1+.1,E-.8,.5); siteboard(PX+1.4,-6.0,0);
},

// burnt out: charred log walls with scraps of blue board, roof down to its rafters, both chimneys still standing, half the porch gone
destroyed1(H){
  const {m,bb,shade,pick,mesh,face,rubble,scorch,bg,block}=H, C=RU(H), RF=roofs(C), L=[], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
  scorch(X0,PX,Z0,WZ1-.5); block(X0,X1,Z0,Z1,0,PL-.1,m.slab); [[face('x',X1),Z0,Z1],[face('z',Z1),X0,X1]].forEach(([F,a,b])=>C.brick(F,a,b,0,PL,{len:.8,h:.36,d1:.24,cols:C.burn(C.BRICK)}));
  const hf=s=>s<-1.4?9.6-Math.abs(s+5)*.3:s<1.3?6.2:7.6-(s-2)*.35, win=C.holes(C.grid(BAYS,[Y1]).concat(C.grid([-6.5,-4.25],[Y2])),WW,WH,.05);
  C.brokenlogs(face('x',X1),Z0,Z1,hf,{y0:PL,boards:C.BLUEB,holes:[...win,[-.85,.85,PL,PL+2.8]]}); C.brokenlogs(face('z',Z1),X0,X1,s=>s<0?8.8-Math.abs(s+3)*.4:6.6-s*.3,{y0:PL,boards:C.BLUEB,holes:C.holes([[-3.1,Y2],[0,Y2]],WW,WH,.05)}); C.brokenlogs(C.flip(face('x',X0)),Z0,Z1,s=>8.4+Math.sin(s)*1.2,{y0:PL}); C.brokenlogs(C.flip(face('z',Z0)),X0,X1,s=>9.6-Math.abs(s)*.3,{y0:PL});
  { const W=[]; const fr=(F,s,y,k)=>{ const q=()=>shade([164,156,142],.2); [-1,1].forEach(e=>F.bb(W,s+e*.7-.13,s+e*.7+.13,y-1.1,y+1.1,0,.36,q())); F.bb(W,s-.95,s+.95,y+1.05,y+1.35,0,.46,q()); if(k) F.bb(W,s-.9,s+.9,y-1.3,y-1.05,0,.46,q()); }; [[-6.5,Y1,1],[-4.25,Y1,1],[-6.5,Y2,1],[4.25,Y1,0]].forEach(([s,y,k])=>fr(face('x',X1),s,y,k)); fr(face('z',Z1),0,Y2,1); mesh(W); }
  CH.forEach(([x,z],i)=>C.chimney(x,z,PL-.1,i?E+3.6:CHT,{w:1.6,d:1.15,burnt:i?2:1,hood:0}));
  C.brokenroof({...RF.main,y:E-1.3,h:RS-.6,keep:.42,sag:1,drop:7}); C.brokenroof({...RF.wing,y:WE-1.2,keep:.4,drop:4});
  for(let i=0;i<4;i++) L.push([bg([X0+1,PL+.5+i*.4,-6+i*3],[X1-1,PL+1.6,-5+i*3.2],.18,.18,5),shade(pick(CHAR),.2)]);
  // porch: two posts and a corner of the balcony left
  platform(H,C); C.turnedposts([[PX,POSTS[0]],[PX,POSTS[1]]],PL,F2-.45,.27,{q:[176,168,154]}); C.turnedposts([[PX,POSTS[0]]],F2,PE,.24,{q:[160,152,138]}); bb(L,X1,PX+.3,F2-.45,F2,-PZ,-.6,shade([150,140,124],.1)); C.railing(face('x',PX),-2.75,-1.3,F2,{h:.95,q:[156,148,134]}); L.push([bg([PX+.7,.3,1.2],[PX+1.5,.3,4.6],.24,.2,8),[170,162,148]],[bg([PX-1.4,PL+.3,2.9],[PX+1.2,PL+.4,.8],.24,.2,8),[156,148,134]],[bg([X1+.3,6.2,2.9],[PX+.2,PL+.2,2.4],.16,.16,5),CHAR[1]]);
  C.brokenlogs(face('x',WX1),Z1,WZ1,s=>3.8+Math.sin(s*2)*.9,{y0:.5}); C.brokenlogs(face('z',WZ1),WX0,WX1,s=>4.4-Math.abs(s)*.3,{y0:.5,holes:C.holes([[-2.8,3]],1.15,1.8)}); C.brokenlogs(C.flip(face('x',WX0)),Z1,WZ1,s=>3.6,{y0:.5}); block(WX0,WX1,Z1,WZ1,0,.6,m.dark);
  { const B=[]; for(let z=-7.6;z<-4;z+=1) bb(B,X1+.24,X1+.4,9.0,9.28,z+.06,z+.94,[255,255,255]); mesh(B,m.team); bb(L,X1,X1+.26,8.94,9.34,-7.7,-3.6,[60,54,48]); }
  mesh(L); C.sheetfall(X1+.6,PX+1.4,-8,-3.4,9,C.OXIDE); C.sheetfall(X1+.3,PX+.8,3.6,8,9,C.OXIDE);
  rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.4,170,{ember:.08}); rubble(WX0+.4,WX1-.4,Z1+.3,WZ1-.4,2,60,{ember:.06});
},

// low heap of charred logs, red sheets and brick; one chimney stump and a fallen white post
destroyed2(H){
  const {m,bg,bb,mesh,face,rubble,scorch,shade,pick,block,J,R}=H, C=RU(H), L=[], CHAR=[[52,42,36],[70,54,42],[40,35,32],[92,68,48]], HEAP={cols:[...CHAR,[106,58,46],[84,50,42],[74,100,112],[150,142,128]]};
  scorch(X0,PX,Z0,WZ1-.5); block(X0,X1,Z0,Z1,0,.6,m.dark); C.brick(face('x',X1),Z0,Z1,0,.7,{len:.8,h:.35,d1:.2,cols:C.burn(C.BRICK)}); C.brick(face('z',Z1),X0,X1,0,.7,{len:.8,h:.35,d1:.2,cols:C.burn(C.BRICK)});
  C.brokenlogs(C.flip(face('x',X0)),Z0,Z1,s=>1.7+Math.sin(s)*.6,{y0:.5}); C.brokenlogs(C.flip(face('z',Z0)),X0,X1,s=>2.2-Math.abs(s)*.15,{y0:.5}); C.brokenlogs(face('x',X1),Z0,-3.5,s=>1.5,{y0:.6}); C.chimney(...CH[0],0,3.9,{w:1.6,d:1.15,burnt:2});
  for(let i=0;i<16;i++){ const x=-3.6+R()*7,z=-6.6+R()*13.4,a=R()*3.14,l=1.3+R()*1.2,y=1.0+R()*1.6; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.2),z+Math.sin(a)*l],.22,.22,7),shade(pick(CHAR),.25)]); }
  block(X1,PX+.4,-PZ-.3,PZ+.3,0,.5,m.slab); L.push([bg([PX-.4,.75,-2.6],[PX+.9,.72,2.4],.27,.22,8),[176,168,154]],[bg([X1+.6,.75,1.0],[PX-.2,.75,3.0],.24,.24,8),[150,142,128]]);
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.2,360,HEAP); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.8,130,HEAP); C.sheetfall(X0+.5,X1+1,Z0+.5,Z1,34,C.OXIDE,2.2);
}});
}
