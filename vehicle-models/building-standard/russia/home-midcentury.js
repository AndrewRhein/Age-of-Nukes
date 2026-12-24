// Russian settlement house of the 1950s (ru-home-midcentury), 2 × 2 tiles: the Russian counterpart of the Mid-Century Modern House on the same plan.
// Kept: the long, low, spread-out plan, the main block with its door at the +Z end of the street front, the low bedroom wing, the open
// carport on slim posts beside it, the one tall part at the -Z end of the front, the planter under the front windows.
// Russian: the two-storey brick house of a factory settlement: warm peach-rose render, white corner blocks and window frames, a shallow
// hip roof of wavy grey asbestos slate with a round attic window, a gabled stair bay, a columned porch that carries a small balcony.
{
// ---------- shared by every state (metres) ----------
const X0=-6, X1=4, Z0=-8, Z1=4, FL=.45;                               // main block, floor
const WX0=-6, WX1=-1.2, WZ1=11, WE=3.3, WR=4.65;                       // low wing: outer eave, top against the canopy
const CX1=4.6, CE=3.2, CP=[5.0,7.9,10.6];                              // canopy: front edge, eave, posts
const E=6.7, F2=3.6, Y1=2.2, Y2=5.2, OV=.8, RH=2.8;                    // eave, upper floor, window centres, overhang, roof rise
const SX=5.4, SZ=[-7.7,-4.6], ST=8.0, SC=-6.15;                         // stair bay: front, sides, wall top, middle
const PX=6.5, PZ=[1.0,3.8], DOOR=2.4, CH=[.6,-5.4,9.7];               // porch front and sides, door, chimney x z top
const WW=1.45, WH=1.75, FW=[-3.25,-.55];
const PEACH=[[230,162,128],[222,152,118],[237,172,139],[214,144,111]], SLATE=[[104,110,112],[95,101,104],[113,119,120],[88,94,97],[108,111,109]], CREAM=[238,234,224], RAW=[[166,92,66],[154,82,60],[176,102,74],[146,76,56]], SILIC=[[214,206,190],[204,196,180],[222,215,200]];
const sl={cols:SLATE,tw:.52,th:1.15,s:.62,snow:0,trim:CREAM,cap:[122,128,130]};
const roofs={ main:{...sl,x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:RH,over:OV,kind:'hip',ax:'z'},
  bay:{...sl,x0:X1-2.4,x1:SX,z0:SZ[0],z1:SZ[1],y:ST,h:1.25,over:.4,kind:'gable',ax:'x',gable:'render',gcols:PEACH,s:.7,band:0},
  wing:{...sl,kind:'lean',A:[WX0-.6,WE,WZ1+.55],B:[WX0-.6,WE,Z1+.1],C:[WX1+.15,WR,Z1+.1],D:[WX1+.15,WR,WZ1+.55]},
  can:{...sl,kind:'lean',A:[CX1+.45,CE,Z1+.12],B:[CX1+.45,CE,WZ1+.55],C:[WX1,WR-.4,WZ1+.55],D:[WX1,WR-.4,Z1+.12]} };
const wtop=x=>WE+(WR-WE)*(x-WX0+.6)/(WX1-WX0+.75)-.16;                  // underside of the wing roof over x
const BK=[-5.6,-2,1.6], NK=[-3.6,1.2], WZW=[-4.7,-2.6], WBW=[5.9,9.1];     // windows: back, -Z end, wing end, wing back

const tools=(H,C)=>{ const {face,bb,bx,mesh,shade,pick,m,at,cy}=H,{flip}=C;
  const F={x:face('x',X1),b:flip(face('x',X0)),z:face('z',Z1),n:flip(face('z',Z0)),wz:face('z',WZ1),wb:flip(face('x',WX0)),ws:face('x',WX1),s:face('x',SX),s1:face('z',SZ[1]),s0:flip(face('z',SZ[0]))};
  const door=[DOOR-.75,DOOR+.75,FL,3.15], bdoor=[DOOR-.6,DOOR+.6,F2+.1,6.15], sg=SC, stairH=[[sg-.62,sg+.62,1.4,7.1]];
  // every wall: face, span, foot, top, holes, windows [w,h,list]
  const W=[[F.x,Z0,Z1,E,[...C.holes(C.grid(FW,[Y1,Y2]),WW,WH),door,bdoor]],[F.b,Z0,Z1,E,C.holes(C.grid(BK,[Y1,Y2]),WW,WH)],[F.n,X0,X1,E,C.holes(C.grid(NK,[Y1,Y2]),WW,WH)],[F.z,X0,X1,E,[...C.holes([[1.7,Y2+.15]],WW,WH-.2),[DOOR-.6-1.4,DOOR+.6-1.4,FL,2.7]]],
    [F.wz,WX0,WX1,9,C.holes(WZW.map(s=>[s,Y1]),1.3,1.5),wtop],[F.wb,Z1,WZ1,WE-.1,C.holes(WBW.map(s=>[s,Y1]),1.3,1.5)],[F.ws,Z1,WZ1,WR-.5,[[7.2,8.3,FL,2.75]]],[F.s,SZ[0],SZ[1],ST,stairH],[F.s1,X1,SX,ST,[]],[F.s0,X1,SX,ST,[]]];
  const solid=(mt,k=1)=>{ bx(X0,X1,0,E,Z0,Z1,mt); bx(X1,SX,0,ST,SZ[0],SZ[1],mt); for(let i=0;i<8;i++){ const a=WX0+(WX1-WX0)*i/8; bx(a,a+(WX1-WX0)/8,0,wtop(a)-.12,Z1,WZ1,mt); } };
  const floor=(q=[[186,182,174],[174,170,162],[196,192,184]])=>{ bx(X0-.3,CX1+.3,0,FL-.05,Z0-.3,WZ1+.3,m.slab); const L=[]; for(let z=Z1;z<WZ1+.2;z+=1.45) for(let x=WX1;x<CX1+.2;x+=1.45) bb(L,x+.03,Math.min(CX1+.3,x+1.45)-.03,FL-.06,FL,z+.03,Math.min(WZ1+.3,z+1.45)-.03,shade(pick(q),.08)); [[X0-.3,X1+.3,Z0-.3,Z0],[X1,X1+.3,Z0,Z1]].forEach(([a,b,c,d])=>{ const n=Math.max(1,Math.round((d-c)/1.4)),k=Math.max(1,Math.round((b-a)/1.4)); for(let i=0;i<n;i++) for(let j=0;j<k;j++) bb(L,a+(b-a)*j/k+.02,a+(b-a)*(j+1)/k-.02,FL-.06,FL,c+(d-c)*i/n+.02,c+(d-c)*(i+1)/n-.02,shade(pick(q),.08)); }); mesh(L); };
  const socle=(cols=C.GRANITE)=>W.forEach(([f,a,b],i)=>{ if(i!==3) C.rustic(f,a,b,0,.95,{cols,h:.48,len:1.2,d1:.24,holes:i===0?[door]:i===6?[[7.2,8.3,0,2]]:[]}); });
  const col=(x,z,y0,y1,q=CREAM)=>{ const L=[],r=.2; bb(L,x-.3,x+.3,y0,y0+.25,z-.3,z+.3,q); const n=Math.max(1,Math.round((y1-y0-.5)/.9)); for(let i=0;i<n;i++) L.push([at(cy(r-.01*i,r+.02-.01*i,(y1-y0-.5)/n-.02,12),x,y0+.25+(y1-y0-.5)*(i+.5)/n,z),shade(q,.07)]); bb(L,x-.32,x+.32,y1-.25,y1,z-.32,z+.32,q); mesh(L); };
  const posts=(q=CREAM)=>{ const L=[]; CP.forEach(z=>{ bb(L,CX1-.2,CX1+.2,FL-.05,1.0,z-.2,z+.2,shade(SILIC[0],.1)); bb(L,CX1-.13,CX1+.13,1.0,CE-.15,z-.13,z+.13,shade(q,.06)); [-1,1].forEach(e=>L.push([H.bg([CX1,CE-.95,z],[CX1,CE-.2,z+e*.7],.08,.08,4),shade(q,.06)])); }); bb(L,CX1-.16,CX1+.16,CE-.3,CE-.02,Z1+.15,WZ1+.4,shade(q,.08)); for(let z=Z1+.6;z<WZ1+.4;z+=1.2) L.push([H.bg([WX1+.1,WR-.68,z],[CX1+.2,CE-.2,z],.09,.09,4),shade(pick(C.WOOD),.12)]); mesh(L); };
  return {F,W,solid,floor,socle,col,posts,door,bdoor}; };

registerBuilding({ id:'ru-home-midcentury', name:'Russian Settlement House', role:'Low rose-rendered house with a grey slate roof, balcony porch and carport · 2 × 2 tiles', dist:52, ty:3.8, seed:98,

build(H){
  const {m,face,bb,bx,bg,mesh,shade,pick,glaze}=H, C=RU(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], Q=[], q=CREAM, LT=[255,222,150];
  T.floor(); T.solid(m.slab); T.socle();
  // ---------- rose render, white bands, corner blocks, white-framed windows ----------
  W.forEach(([f,a,b,y1,h,top],i)=>{ C.wall(f,a,b,i===3?FL:.95,y1,'rose',{cols:PEACH,tw:1.3,th:1.05,holes:h,...(top?{top}:{})}); if(i<3||(i>6)) C.stringcourse(f,a,b,F2,{h:.26,d:.24,q}); if(i<4) C.stringcourse(f,a,b,E-.42,{h:.42,d:.3,q}); });
  const wo={style:'class',k:.62,q,warm:.12}; C.windows(F.x,C.grid(FW,[Y1,Y2]),WW,WH,{...wo,nx:3}); C.windows(F.b,C.grid(BK,[Y1,Y2]),WW,WH,wo); C.windows(F.n,C.grid(NK,[Y1,Y2]),WW,WH,wo); C.windows(F.z,[[1.7,Y2+.15]],WW,WH-.2,wo); C.windows(F.wz,WZW.map(s=>[s,Y1]),1.3,1.5,wo); C.windows(F.wb,WBW.map(s=>[s,Y1]),1.3,1.5,wo);
  [[X1,Z1,1,1,E-.7],[X1,Z0,1,-1,E-.7],[X0,Z0,-1,-1,E-.7],[X0,Z1,-1,1,E-.7],[WX0,WZ1,-1,1,WE-.2],[WX1,WZ1,1,1,WR-.9],[SX,SZ[1],1,1,ST-.1],[SX,SZ[0],1,-1,ST-.1]].forEach(([x,z,i,j,y])=>C.quoins(x,z,x===X0&&z===Z1?WR:1.0,y,i,j,{q,h:.58,l:x===SX?.38:.62}));
  C.doors(F.ws,7.75,1.0,2.25,{y0:FL,n:1,q:[96,62,42],glassy:0}); C.doors(F.z,1.0,1.1,2.2,{y0:FL,n:1,q:[96,62,42],glassy:0});
  // ---------- wavy slate roofs, round attic window, chimney ----------
  C.seamroof(RF.main); C.dormer(RF.main,'x+',-1.0,{t:.2,w:1.7,h:.75,top:'arch',cols:SLATE,q,cheek:PEACH}); C.seamroof(RF.wing); C.seamroof(RF.can); C.chimney(CH[0],CH[1],E+.6,CH[2],{w:1.35,d:1.0,cols:SILIC,hq:SLATE}); C.chimney(-3.3,1.4,E+.6,CH[2]-.5,{w:.95,d:.95,cols:SILIC,hq:SLATE});
  // ---------- stair bay with a tall window, white rays in its gable ----------
  { C.seamroof(RF.bay); const [a,b]=[SC-.62,SC+.62]; glaze(F.s,a,b,1.4,7.1,2,7,{warm:.25,fr:0,d:.06}); F.s.bb(L,SC-.05,SC+.05,1.4,7.1,.05,.2,q); [a-.14,b].forEach(s=>F.s.bb(L,s,s+.14,1.3,7.15,0,.34,q)); for(let k=1;k<4;k++) F.s.bb(L,a,b,1.4+k*1.43-.06,1.4+k*1.43+.06,.05,.24,q); F.s.bb(L,a-.4,b+.4,1.12,1.34,0,.46,q); F.s.bb(L,a-.35,b+.35,7.15,7.42,0,.42,q); F.s.bb(L,SC-.17,SC+.17,7.05,7.6,0,.5,q); C.stringcourse(F.s,SZ[0]-.1,SZ[1]+.1,ST+.02,{h:.3,d:.34,q}); [[F.s1,ST],[F.s0,ST]].forEach(([f,y])=>C.stringcourse(f,X1,SX+.1,y+.02-.3,{h:.3,d:.2,q}));
    const y=ST+.55; F.s.bb(L,SC-.26,SC+.26,y-.26,y+.26,.1,.24,q); }
  // ---------- porch: two pairs of white columns, steps, the balcony on top ----------
  { const [a,b]=PZ, c=(a+b)/2, f=face('x',PX); bx(X1,PX,0,FL,a,b,m.slab); C.rustic(f,a,b,0,FL,{h:.45,len:1,d1:.12}); C.rustic(face('z',b),X1,PX,0,FL,{h:.45,len:1,d1:.12}); C.rustic(C.flip(face('z',a)),X1,PX,0,FL,{h:.45,len:1,d1:.12}); for(let z=a;z<b-.1;z+=.7) for(let x=X1;x<PX;x+=.84) bb(L,x+.02,x+.82,FL,FL+.06,z+.02,z+.68,shade(C.STONE,.1)); [0,1].forEach(i=>bb(L,PX+.12+i*.32,PX+.44+i*.32,0,FL-.15-i*.15,c-1.0,c+1.0,shade(C.STONE,.12)));
    [[PX-.35,a+.35],[PX-.35,b-.35]].forEach(([x,z])=>T.col(x,z,FL+.05,F2-.4)); [a+.3,b-.3].forEach(z=>bb(L,X1,X1+.22,FL,F2-.4,z-.22,z+.22,q)); bb(L,X1,PX+.1,F2-.42,F2-.1,a-.1,b+.1,q); bb(L,X1,PX+.25,F2-.1,F2+.1,a-.25,b+.25,shade(q,.05)); for(let z=a;z<b;z+=.45) f.bb(L,z+.06,z+.28,F2-.24,F2-.1,.08,.22,q);
    C.railing(f,a,b,F2+.1,{h:.95,q}); [face('z',b),C.flip(face('z',a))].forEach(g=>C.railing(g,X1+.1,PX,F2+.1,{h:.95,q})); [[PX,a],[PX,b]].forEach(([x,z])=>bb(L,x-.15,x+.15,F2+.1,F2+1.2,z-.15,z+.15,q));
    C.doors(F.x,DOOR,1.3,2.55,{y0:FL+.05,n:2,q:[112,58,38],fr:q}); C.doors(F.x,DOOR,1.0,2.35,{y0:F2+.12,n:2,q:[236,230,214],fr:q}); F.x.bb(L,DOOR-.95,DOOR+.95,F2+2.75,F2+2.95,0,.45,q); F.x.bb(L,DOOR-.12,DOOR+.12,F2+2.55,F2+3.05,0,.5,q); bb(Q,X1+1.1,X1+1.5,F2-.6,F2-.44,c-.2,c+.2,LT); }
  // ---------- canopy posts, planter under the front windows, dish ----------
  T.posts(); bb(L,X1+.32,X1+1.1,0,.85,FW[0]-1,FW[1]+.7,shade(SILIC[1],.06)); bb(L,X1+.27,X1+1.15,.85,.97,FW[0]-1.05,FW[1]+.75,q); bb(L,X1+.42,X1+1.0,.9,.99,FW[0]-.9,FW[1]+.6,[96,78,60]); { const S=[]; for(let z=FW[0]-.6;z<FW[1]+.5;z+=.85) H.bush(S,X1+.7,.95,z,.42,.5,.35,3); mesh(S,m.leaf); }
  C.downpipe(F.x,[Z1-.95],1.0,E-.75,{q:[176,180,180],r:.09,d:.3}); C.downpipe(F.z,[X1-.95],WE+.6,E-.75,{q:[176,180,180],r:.09,d:.3}); C.satdish(F.z,[[3.35,4.75]],{r:.42});
  mesh(L); mesh(Q,m.sign);
},

// 1: concrete floor, stone plinth, first brick courses, slate and brick stacked on the canopy floor
build1(H){
  const {m,bb,bx,mesh,shade,pick,siteboard}=H, C=RU(H), T=tools(H,C), L=[], o={cols:RAW,len:.8,h:.32};
  T.floor(); T.socle(); T.W.forEach(([f,a,b,y,h],i)=>{ if(i!==3) C.brick(f,a,b,.95,i===1||i===2?2.1:i===7?2.4:1.5,{...o,holes:i===0?[T.door]:i===6?[[7.2,8.3,0,9]]:i===7?[[SC-.62,SC+.62,1.4,9]]:[]}); });
  [[X1-.35,X1,Z0,Z1,.9],[X0,X0+.35,Z0,Z1,1.9],[X0,X1,Z0,Z0+.35,1.9],[WX0,WX0+.35,Z1,WZ1,1.3],[WX0,WX1,WZ1-.35,WZ1,1.3],[WX1-.35,WX1,Z1,7.1,1.3],[SX-.35,SX,SZ[0],SZ[0]+.7,2.2],[SX-.35,SX,SZ[1]-.7,SZ[1],2.2],[X0,X1,-1.6,-1.25,1.7],[X0,WX1,Z1-.35,Z1,1.5]].forEach(([a,b,c,d,y])=>bx(a,b,0,y,c,d,m.dark)); C.brick(H.face('z',-1.25),X0+.3,X1-.3,FL,1.7,o);
  CP.forEach(z=>bb(L,CX1-.2,CX1+.2,FL-.05,1.0,z-.2,z+.2,shade(SILIC[0],.1)));
  [[1.0,5.4,RAW],[1.0,7.8,SILIC]].forEach(([x,z,c])=>{ bb(L,x-.9,x+.9,FL,FL+.14,z-.7,z+.7,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,x-.86+i*.43,x-.46+i*.43,FL+.14+k*.26,FL+.38+k*.26,z-.66+j*.67,z-.02+j*.67,shade(pick(c),.14)); }); for(let k=0;k<7;k++) bb(L,2.6,4.0,FL+k*.1,FL+k*.1+.08,8.6,10.6,shade(pick(SLATE),.12));
  mesh(L); siteboard(5.9,-1.6,0);
},

// 2: bare red brick to the eaves, roofs as rafters, canopy posts up, the stair bay in scaffold
build2(H){
  const {m,bb,bx,mesh,shade,pick,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), L=[], W=()=>shade(pick(C.WOOD),.2), o={cols:RAW,len:.9,h:.36};
  T.floor(); T.socle(); bx(X0+.1,X1-.1,0,E-1.2,Z0+.1,Z1-.1,m.dark); bx(WX0+.1,WX1-.1,0,WE-.3,Z1,WZ1-.1,m.dark); bx(X1-.1,SX-.1,0,ST-2,SZ[0]+.1,SZ[1]-.1,m.dark);
  T.W.forEach(([f,a,b,y,h,top],i)=>{ const t=i===4||i===5?WE-.2:i>6?ST-1.8:i===6?WE:E-.1; C.brick(f,a,b,i===3?FL:.95,t,{...o,holes:h}); if(i<4) f.bb(L,a+.02,b-.02,E-1.25,E-.1,-.35,0,shade(RAW[1],.1)); h.forEach(([p,q,u,v])=>{ if(v<t-.2) f.bb(L,p-.25,q+.25,v,v+.24,0,.22,shade(SILIC[1],.08)); }); });
  bb(L,X0+.35,X1-.35,F2-.25,F2,Z0+.35,Z1-.35,[170,166,158]); C.roofframe({...RF.main,step:1.1}); C.roofframe({...RF.wing,step:1.1}); C.roofframe({...RF.can,step:1.1}); T.posts(C.WOOD[0]); [SZ[0]+.2,SZ[1]-.2].forEach(z=>bb(L,SX-.32,SX-.08,ST-2,ST,z-.12,z+.12,W())); bb(L,SX-.32,SX-.08,ST-.2,ST,SZ[0],SZ[1],W()); C.roofframe({...RF.bay,step:.8}); C.chimney(CH[0],CH[1],E-1,CH[2]-1.4,{w:1.35,d:1.0,cols:SILIC,hood:0});
  bb(L,X1,PX,0,FL,PZ[0],PZ[1],[172,168,160]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,.2+i*.43,.6+i*.43,FL+k*.26,FL+.24+k*.26,6,7.2,shade(pick(RAW),.14));
  mesh(L); scaffold(T.F.s,SZ[0]-.1,SZ[1]+.1,ST-1.4,.3); siteboard(5.9,-1.6,0);
},

// 3: lower storey rendered, upper one still brick, slate half laid, porch columns up without the balcony rail
build3(H){
  const {m,bb,bx,face,mesh,shade,pick,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], o={cols:RAW,len:.9,h:.36}, q=CREAM;
  T.floor(); T.solid(m.slab); T.socle(); W.forEach(([f,a,b,y,h,top],i)=>{ const t=top?{top}:{}; if(i<3){ C.wall(f,a,b,.95,F2,'rose',{cols:PEACH,tw:1.3,th:1.05,holes:h}); C.brick(f,a,b,F2,y,{...o,holes:h}); C.stringcourse(f,a,b,F2,{h:.26,d:.24,q}); } else if(i===3||i===6) C.brick(f,a,b,FL,y,{...o,holes:h}); else if(i<6) C.wall(f,a,b,.95,y,'rose',{cols:PEACH,tw:1.3,th:1.05,holes:h,...t}); else { C.wall(f,a,b,.95,F2+1.2,'rose',{cols:PEACH,tw:1.3,th:1.05,holes:h}); C.brick(f,a,b,F2+1.2,y,{...o,holes:h}); } h.forEach(([p,r,u,v])=>f.bx(p,r,u,v,0,.05,m.black)); });
  C.windows(F.x,FW.map(s=>[s,Y1]),WW,WH,{style:'class',k:.62,q,nx:3}); C.windows(F.wz,WZW.map(s=>[s,Y1]),1.3,1.5,{style:'class',k:.62,q}); C.windows(F.n,NK.map(s=>[s,Y1]),WW,WH,{style:'class',k:.62,q}); C.windows(F.b,BK.map(s=>[s,Y1]),WW,WH,{style:'class',k:.62,q});
  C.quoins(X1,Z0,1,F2,1,-1,{q,h:.58,l:.72}); C.quoins(WX1,WZ1,1,WR-.9,1,1,{q,h:.58,l:.72}); C.quoins(WX0,WZ1,1,WE-.2,-1,1,{q,h:.58,l:.72}); C.roofframe({...RF.main,step:1.1,part:.52}); C.seamroof({...RF.wing}); C.roofframe({...RF.can,step:1.1,part:.5}); T.posts(); C.roofframe({...RF.bay,step:.8,part:.5}); C.chimney(CH[0],CH[1],E+.4,CH[2],{w:1.35,d:1.0,cols:SILIC,hq:SLATE});
  { const [a,b]=PZ; bb(L,X1,PX,0,FL,a,b,[186,182,172]); [[PX-.35,a+.35],[PX-.35,b-.35]].forEach(([x,z])=>T.col(x,z,FL,F2-.4)); bb(L,X1,PX+.1,F2-.42,F2-.1,a-.1,b+.1,q); bb(L,X1,PX+.25,F2-.1,F2+.1,a-.25,b+.25,shade([190,186,178],.05)); }
  mesh(L); scaffold(F.x,SZ[1]+.2,PZ[0]-.4,E-1.4,.4); siteboard(6.6,-1.6,0);
},

// burnt out: brick showing through the rose render, white frames round black holes, slate roof fallen in, the stair bay and chimney stand
destroyed1(H){
  const {m,bb,bx,bg,mesh,shade,pick,face,rubble,scorch}=H, C=RU(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], CHAR=[[44,38,34],[58,48,42],[36,32,30]], SR=C.burn(C.GRANITE);
  scorch(X0-.5,CX1+1.2,Z0-.5,WZ1+.5); T.floor([[112,108,102],[92,88,83],[128,124,117]]); T.socle(SR); const k={kind:PEACH,rough:.9,y0:.9,keep:.78};
  const tops=[s=>s<-4?E-.2:s<.6?5.7-(s+4)*.35:F2+.9,s=>5.6+Math.sin(s*1.2)*.7,s=>E-.4,s=>5.4-Math.abs(s)*.2,s=>3.4-Math.abs(s+4)*.3,s=>2.6,s=>3.4-Math.abs(s-5)*.25,s=>ST-.6+(s-SC)*.35,s=>ST-.8,s=>ST-1.4]; W.forEach(([f,a,b,y,h],i)=>C.brokenwall(f,a,b,tops[i],{...k,holes:h}));
  bx(X0+.3,X1-.6,0,1.4,Z0+.3,Z1-.3,m.dark); bb(L,X0+.4,X1-.5,F2-.3,F2,Z0+.4,-3.4,[96,90,84]); const fr=(f,s,y,w,h)=>{ const q=()=>shade([176,168,154],.18); [-1,1].forEach(e=>f.bb(L,s+e*(w/2+.1)-.1,s+e*(w/2+.1)+.1,y-h/2,y+h/2,0,.34,q())); f.bb(L,s-w/2-.25,s+w/2+.25,y+h/2,y+h/2+.24,0,.42,q()); f.bb(L,s-w/2-.25,s+w/2+.25,y-h/2-.2,y-h/2,0,.42,q()); }; FW.forEach(s=>fr(F.x,s,Y1,WW,WH)); fr(F.x,FW[0],Y2-.2,WW,WH); fr(F.s,SC,4.2,1.24,5.4); fr(F.wz,WZW[0],Y1,1.3,1.5); NK.forEach(s=>fr(F.n,s,Y2-.2,WW,WH));
  C.quoins(SX,SZ[1],1,ST-1.2,1,1,{q:[170,162,148],h:.58,l:.72}); C.quoins(X1,Z1,1,F2,1,1,{q:[170,162,148],h:.58,l:.72}); C.quoins(X1,Z0,1,E-1,1,-1,{q:[170,162,148],h:.58,l:.72}); { const B=[]; for(let z=SZ[1]+.2;z<-2.6;z+=.9) F.x.bb(B,z+.04,z+.86,E-.75,E-.5,.18,.34,[1,1,1]); F.x.bb(L,SZ[1]+.1,-2.4,E-.8,E-.45,-.1,.2,[60,56,52]); mesh(B.map(e=>e[0]),m.team); }
  C.brokenroof({...RF.main,y:E-1.3,h:RH-.4,keep:.42,drop:4.8}); C.brokenroof({...RF.wing,A:[WX0-.4,WE-.8,WZ1+.3],B:[WX0-.4,WE-.8,Z1+.1],C:[WX1,WR-1.1,Z1+.1],D:[WX1,WR-1.1,WZ1+.3],keep:.4}); C.chimney(CH[0],CH[1],F2-.3,CH[2],{w:1.35,d:1.0,cols:SILIC,burnt:1,hood:0});
  // canopy hangs from the wing onto one post, the balcony lies on the steps
  C.brokenroof({...RF.can,A:[CX1+.2,1.1,Z1+.4],B:[CX1+.2,.9,WZ1+.3],C:[WX1,WR-1.4,WZ1+.3],D:[WX1,WR-1.4,Z1+.4],keep:.62}); CP.forEach((z,i)=>{ bb(L,CX1-.2,CX1+.2,FL-.05,1.0,z-.2,z+.2,shade([130,124,114],.1)); if(i===2) bb(L,CX1-.13,CX1+.13,1.0,CE-.3,z-.13,z+.13,[150,144,132]); });
  { const [a,b]=PZ; bb(L,X1,PX,0,FL,a,b,[118,113,106]); T.col(PX-.35,a+.35,FL,F2-.4,[176,168,154]); T.col(PX-.35,b-.35,FL,1.7,[160,152,138]); C.beam(L,[X1+.2,F2-.4,a+1.5],[PX+.7,.45,a+1.7],2.2,.3,shade([168,160,146],.08)); }
  mesh(L); C.sheetfall(X1+.2,PX+.6,-4.6,.8,9,SLATE); C.sheetfall(WX1+.4,CX1,Z1+1,WZ1,8,SLATE); rubble(X0+.4,X1-.4,Z0+.4,Z1-.4,3.2,170,{ember:.08}); rubble(WX0+.3,WX1-.3,Z1,WZ1-.3,1.8,60);
},

// low heap of brick, rose render and slate, the stump of the stair bay, porch slab and post feet
destroyed2(H){
  const {m,bb,bx,bg,mesh,shade,pick,rubble,scorch}=H, C=RU(H), T=tools(H,C), {W}=T, L=[], HEAP={cols:[...C.burn(RAW),...PEACH.map(q=>C.K(q,.66)),...SLATE.map(q=>C.K(q,.7)),[56,50,46],[168,160,148]]};
  scorch(X0-.5,CX1+1.2,Z0-.5,WZ1+.5); T.floor([[104,100,94],[86,82,77],[120,116,109]]); T.socle(C.burn(C.GRANITE)); const k={kind:PEACH,rough:.7,y0:.9,keep:.75}; const t=[1.4,1.9,2.3,0,1.6,1.5,0,3.1,3.0,2.8]; W.forEach(([f,a,b,y,h],i)=>{ if(t[i]) C.brokenwall(f,a,b,s=>t[i]+Math.sin(s*1.7)*.3,{...k,holes:h.filter(q=>q[2]<t[i])}); }); C.chimney(CH[0],CH[1],0,3.6,{w:1.35,d:1.0,cols:SILIC,burnt:2});
  CP.forEach((z,i)=>{ bb(L,CX1-.2,CX1+.2,FL-.05,1.0,z-.2,z+.2,shade([120,115,106],.1)); }); L.push([bg([CX1-.4,.6,5.6],[1.4,.62,7.4],.13,.13,4),[96,80,64]]); bb(L,X1,PX,0,FL,PZ[0],PZ[1],[108,104,98]); T.col(PX-.35,PZ[0]+.35,FL,1.5,[160,152,138]); L.push([bg([PX-.4,.65,1.8],[PX+.5,.62,3.8],.2,.2,10),shade([168,160,146],.08)]);
  mesh(L); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.6,320,HEAP); rubble(WX0+.2,CX1-.4,Z1,WZ1-.2,1.5,150,HEAP); C.sheetfall(X0+.6,X1+1,Z0+.6,WZ1-1,30,SLATE,1.6);
}});
}
