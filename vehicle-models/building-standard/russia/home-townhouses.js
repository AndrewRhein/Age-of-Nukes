// Russian merchant row (ru-home-townhouses), 2 × 2 tiles: the Russian counterpart of the Townhouses on the same plan.
// Kept: three attached houses of different height and colour, the high stoops with iron rails, the two-storey bay on the first house, the
// steep roof with dormers on the middle one, the three-storey oriel on the tall one, lower rear extensions, chimney stacks on the skyline.
// Russian: old Moscow town houses in rose, ochre and mint render with white pilasters, cornices and round-headed windows, painted sheet
// roofs in oxide and green, a carriage gate through the middle house, the oriel grown into a corner turret with a tent roof.
{
// ---------- shared by every state (metres) ----------
const XF=6.4, XB=-7.4, XM=-3.4, BASE=2.0;                              // front, rear and main rear wall, parlour floor
const HS=[{z0:-9.9,z1:-3.3,E:12.9,el:5.7,door:-8.6},{z0:-3.3,z1:3.3,E:12.9,el:9.3,door:2.0},{z0:3.3,z1:9.9,E:16.2,el:9.3,door:4.5}];
const FLY=[2.0,5.7,9.3,12.9,16.2], YC=[4.0,7.5,10.95,14.45,6.75,3.05], WH=[2.0,2.3,1.9,1.75,1.7,1.7];   // floors, window middles and heights
const AB=[-7.55,-3.75], AX=7.45, OB=[5.65,9.45], OX=7.35, OX0=3.55, TY=17.7, TH=3.7;    // bay, oriel, turret back, turret wall top, tent
const GATE=-1.35, GW=2.9, GH=4.7, STP=[1.1,8,.25,.4], SW=.95, STOOPX=XF+STP[0]+(STP[1]-1)*STP[3];   // carriage gate, stoops
const CHS=[[-.6,-3.6,17.6],[-1.4,3.4,20.4],[-1.2,8.7,21.2]];           // chimneys: x, z, top
const PINK=[[220,130,128],[210,121,120],[228,141,139],[201,113,112]], OCH=[[229,171,78],[219,161,69],[236,182,92],[209,151,62]], MINT=[[140,195,166],[130,185,156],[151,205,178],[121,175,147]], COL=[PINK,OCH,MINT];
const RED=[[124,60,46],[113,53,41],[134,68,53],[103,47,38],[128,64,50]], GRN=[[62,98,80],[54,88,72],[71,108,89],[48,80,66],[66,102,85]], RAW=[[166,92,66],[154,82,60],[176,102,74],[146,76,56]], IRON=[40,42,44], DOORS=[[62,84,70],[112,58,38],[92,50,42]];
const re={over:.5,snow:1,tw:.78,th:2.6,s:.8};
const roofs={ a:{...re,x0:XM,x1:XF,z0:HS[0].z0,z1:HS[0].z1,y:HS[0].E,h:3.3,kind:'gable',ax:'z',gable:'render',gcols:PINK,cols:RED},
  b:{...re,x0:XM,x1:XF,z0:HS[1].z0,z1:HS[1].z1,y:HS[1].E,h:5.4,h1:4.0,run:1.25,over:.4,kind:'mansard',ax:'z',cols:GRN,snow:0},
  c:{...re,x0:XM,x1:XF,z0:HS[2].z0,z1:HS[2].z1,y:HS[2].E,h:3.0,kind:'hip',ax:'x',cols:RED,snow:0},
  t:{...re,kind:'tent',x:(OX0+OX)/2,z:(OB[0]+OB[1])/2,r:2.69,n:4,y:TY,h:TH,cols:GRN,finial:'ball',tw:.62,th:1.3,over:.6,snow:0},
  bay:{...re,x0:XF-1.2,x1:AX,z0:AB[0],z1:AB[1],y:FLY[2]+.25,h:1.1,over:.28,kind:'hip',cols:RED,tw:.6,th:1.2,s:.55,snow:0,band:0} };
const rear=(i,dy=0)=>{ const h=HS[i],o=i===1?0:.3,a=h.z0-(i===0?o:0),b=h.z1+(i===2?o:0); return {...re,kind:'lean',A:[XB-.45,h.el-1.1+dy,a],B:[XB-.45,h.el-1.1+dy,b],C:[XM,h.el+.5+dy,b],D:[XM,h.el+.5+dy,a],cols:i===1?GRN:RED,snow:0}; };
const rtop=(i,x)=>x>=XM?99:HS[i].el-1.1+(x-XB+.45)*1.6/(XM-XB+.45)-.14;

const tools=(H,C)=>{ const {face,block,bb,bx,mesh,shade,pick,m,bg,at,stairs}=H,{flip}=C, q=C.WHITE;
  const X=face('x',XF), RB=flip(face('x',XB)), RM=flip(face('x',XM)), EZ=face('z',HS[2].z1), EN=flip(face('z',HS[0].z0)), A={f:face('x',AX),s1:face('z',AB[1]),s0:flip(face('z',AB[0]))}, O={f:face('x',OX),s1:face('z',OB[1]),s0:flip(face('z',OB[0])),b:flip(face('x',OX0))};
  const row=(S,F)=>F.flatMap(f=>S.map(s=>[s,f]));                     // [position, floor]
  const wins=[ [X,1.25,'arch',[[-8.6,1]]],[X,1.25,'class',[[-8.45,2]]],[X,2.3,'class',[[-5.65,2]]],[A.f,1.95,'plain',[[-5.65,0]]],[A.f,1.95,'arch',[[-5.65,1]]],
    [X,1.3,'arch',row([-1.65,1.65],[1])],[X,1.3,'class',row([-1.65,1.65],[2])],[X,1.1,'class',row([4.5],[1,2,3])],[O.f,1.85,'arch',[[7.55,1]]],[O.f,1.85,'class',row([7.55],[2,3])],
    [EZ,1.3,'class',row([4.3,.9,-2.0],[1,2,3])],[EZ,1.3,'plain',row([3.4,0],[0])],[EZ,1.2,'plain',[[-5.6,4],[-5.6,5]]],[EN,1.25,'class',row([4.2,.4],[1,2])],
    [RM,1.3,'plain',[[-8.2,2],[-5.0,2],[4.9,3],[8.2,3]]],[RB,1.3,'plain',[[-8.2,5],[-5,5],[-1.6,5],[1.6,5],[-1.6,4],[1.6,4],[4.9,5],[8.2,5],[4.9,4],[8.2,4]]] ];
  const holesOn=(f,a,b)=>wins.filter(w=>w[0]===f).flatMap(([,w,,P])=>P.filter(([s])=>s>a&&s<b).map(([s,k])=>[s-w/2-.08,s+w/2+.08,YC[k]-WH[k]/2-.08,YC[k]+WH[k]/2+.08])), dh=h=>[h.door-.8,h.door+.8,BASE,4.75];
  const gate=[GATE-GW/2,GATE+GW/2,0,GH];
  // walls: face, span, foot, top, holes, colour, slope
  const W=[...HS.map((h,i)=>[X,h.z0,h.z1,BASE,h.E,[...holesOn(X,h.z0,h.z1),dh(h),...(i===1?[gate]:[])],i]),...HS.map((h,i)=>[RB,h.z0,h.z1,.9,h.el-1.0,holesOn(RB,h.z0,h.z1),i]),...HS.map((h,i)=>[RM,h.z0,h.z1,h.el+.3,h.E,holesOn(RM,h.z0,h.z1),i]),
    [EZ,XB,XF,BASE,HS[2].E,holesOn(EZ,XB,XF),2,x=>rtop(2,x)],[EN,XB,XF,BASE,HS[0].E,holesOn(EN,XB,XF),0,x=>rtop(0,x)],[flip(face('z',HS[2].z0)),XM,XF,HS[1].E,HS[2].E,[],2],[flip(face('z',HS[1].z0)),XB,XM,HS[0].el-1,HS[1].el-.4,[],1,x=>rtop(1,x)],
    [A.f,AB[0],AB[1],BASE,FLY[2],holesOn(A.f,-9,0),0],[A.s1,XF,AX,BASE,FLY[2],[],0],[A.s0,XF,AX,BASE,FLY[2],[],0],[O.f,OB[0],OB[1],FLY[1]-.2,TY,[...holesOn(O.f,0,9.9)],2],[O.s1,XF,OX,FLY[1]-.2,TY,[],2],[O.s0,XF,OX,FLY[1]-.2,TY,[],2],[O.s1,OX0,XF,HS[2].E,TY,[],2],[O.s0,OX0,XF,HS[2].E,TY,[],2],[O.b,OB[0],OB[1],HS[2].E,TY,[],2]];
  const solid=(mt,cut=0)=>{ HS.forEach((h,i)=>{ block(XM,XF,h.z0,h.z1,0,h.E-cut,mt); for(let k=0;k<4;k++){ const x=XB+(XM-XB)*k/4; block(x,x+(XM-XB)/4,h.z0,h.z1,0,Math.min(rtop(i,x+.01)-.1,h.E-cut),mt); } }); bx(XF,AX,0,FLY[2]+.2,AB[0],AB[1],mt); bx(OX0,OX,FLY[1]-.2,TY-cut,OB[0],OB[1],mt); };
  const foot=(burnt=0)=>{ const f=c=>burnt?C.burn(c):c, o={h:.5,len:1.35,d1:.24}; HS.forEach((h,i)=>{ const cols=f(i===1?C.PALE:C.GRANITE); C.rustic(X,h.z0,h.z1,0,BASE,{...o,cols,holes:i===1?[gate]:[]}); C.rustic(RB,h.z0,h.z1,0,.9,{...o,cols}); }); C.rustic(EZ,XB,XF,0,BASE,{...o,cols:f(C.GRANITE)}); C.rustic(EN,XB,XF,0,BASE,{...o,cols:f(C.GRANITE)}); [[A.f,AB[0],AB[1]],[A.s1,XF,AX],[A.s0,XF,AX]].forEach(([g,a,b])=>C.rustic(g,a,b,0,BASE,{...o,cols:f(C.GRANITE)})); };
  const stoops=(k=1,rail=1)=>{ const L=[]; HS.forEach(h=>{ const d=h.door,s0=d-SW,s1=d+SW,c=C.K([176,170,160],k); X.bb(L,s0,s1,0,BASE,0,STP[0],shade(c,.1)); X.bb(L,s0-.05,s1+.05,BASE-.12,BASE+.02,0,STP[0]+.08,shade(c,.06)); stairs(X,s0,s1,STP[0],STP[1]-1,STP[2],STP[3],c); if(rail) [s0+.1,s1-.1].forEach(s=>{ L.push([bg([XF+.05,BASE+.95,s],[XF+STP[0],BASE+.95,s],.05,.05,4),IRON],[bg([XF+STP[0],BASE+.95,s],[STOOPX-.15,.9,s],.05,.05,4),IRON]); for(let j=0;j<=STP[1]-1;j++){ const x=XF+STP[0]+j*STP[3],y=STP[2]*(STP[1]-1-j); L.push([bg([x,y,s],[x,j?y+.95:BASE+.95,s],.035,.035,4),IRON]); } L.push([bg([STOOPX-.15,0,s],[STOOPX-.15,1.15,s],.11,.11,6),IRON],[at(new H.THREE.SphereGeometry(.15,8,6),STOOPX-.15,1.2,s),[196,156,76]]); }); }); mesh(L); };
  return {X,RB,RM,EZ,EN,A,O,wins,W,solid,foot,stoops,gate,dh}; };

registerBuilding({ id:'ru-home-townhouses', name:'Russian Merchant Row', role:'Row of three pastel town houses with a carriage gate and a corner turret · 2 × 2 tiles', dist:56, ty:8.2, seed:95,

build(H){
  const {m,face,bb,bx,bg,mesh,shade,pick}=H, C=RU(H), RF=roofs, T=tools(H,C), {X,EZ,EN,A,O,wins,W}=T, L=[], Q=[], q=C.WHITE;
  T.solid(m.slab); T.foot(); T.stoops();
  // ---------- pastel render, white-framed windows ----------
  W.forEach(([f,a,b,y0,y1,h,i,top])=>C.wall(f,a,b,y0,y1,'rose',{cols:COL[i],tw:1.35,th:1.1,holes:h,...(top?{top}:{})}));
  wins.forEach(([f,w,style,P])=>P.forEach(([s,k])=>C.windows(f,[[s,YC[k]]],w,WH[k],{style,k:.56,nx:w>1.7?3:2,ny:2,warm:.12})));
  // ---------- pilasters, belts, cornices, corner blocks ----------
  C.pilasters(X,[HS[0].z0+.42,HS[0].z1-.42],BASE+.1,HS[0].E-.9,{w:.38,d:.26}); C.pilasters(X,[HS[1].z0+.3,HS[1].z1-.3],FLY[1]+.1,HS[1].E-.9,{w:.38,d:.26}); C.quoins(XF,HS[2].z1,BASE+.1,HS[2].E-.9,1,1,{h:.62,l:.7}); C.quoins(XB,HS[2].z1,BASE+.1,HS[2].el-1.2,-1,1,{h:.62,l:.7}); C.quoins(XF,HS[0].z0,BASE+.1,HS[0].E-.9,1,-1,{h:.62,l:.7});
  HS.forEach((h,i)=>{ C.cornice(X,h.z0,h.z1,h.E-.05,{h:.95,d:.5,bs:.82}); C.stringcourse(X,h.z0,h.z1,FLY[1],{h:.32,d:.3}); C.stringcourse(X,h.z0,h.z1,BASE,{h:.22,d:.34}); if(i===2) C.stringcourse(X,h.z0,h.z1,FLY[3],{h:.24,d:.24}); }); [[EZ,2],[EN,0]].forEach(([f,i])=>{ C.cornice(f,XM,XF,HS[i].E-.05,{h:.8,d:.42,bs:.9}); C.stringcourse(f,i?XB:XM,XF,FLY[1],{h:.3,d:.24}); C.stringcourse(f,XB,XF,BASE,{h:.22,d:.3}); }); C.stringcourse(EZ,XM,XF,FLY[3],{h:.24,d:.22});
  // ---------- roofs, chimneys, rain pipes ----------
  C.seamroof({...RF.a}); C.seamroof(RF.b); [-1.55,1.55].forEach(s=>C.dormer(RF.b,'x+',s,{t:.2,w:1.35,h:1.75,top:'arch',cheek:OCH})); C.seamroof(RF.c); [0,1,2].forEach(i=>C.seamroof(rear(i))); CHS.forEach(([x,z,t],i)=>C.chimney(x,z,i?14:12.9,t,{w:1.15,d:i===1?1.9:1.3,cols:i===1?C.BRICK:C.PALEBRICK,hq:RED})); C.downpipe(X,[HS[0].z1,HS[1].z1],1.0,HS[0].E-1.1,{r:.1,d:.42,q:[178,182,182]}); C.downpipe(T.RB,[HS[0].z0+.3,HS[2].z1-.3],.4,HS[0].el-1.6,{r:.1});
  // ---------- bay of the rose house ----------
  { const [a,b]=AB; C.seamroof(RF.bay); [[A.f,a,b],[A.s1,XF,AX],[A.s0,XF,AX]].forEach(([f,p,r])=>{ C.stringcourse(f,p-.05,r+.05,FLY[1],{h:.3,d:.24}); C.stringcourse(f,p-.05,r+.05,FLY[2]+.05,{h:.45,d:.28}); C.stringcourse(f,p-.05,r+.05,BASE,{h:.22,d:.28}); }); [b,a].forEach((z,i)=>bb(L,AX-.2,AX+.16,BASE+.1,FLY[2]-.1,z-(i?.16:.2),z+(i?.2:.16),q)); }
  // ---------- oriel and corner turret of the mint house ----------
  { const [a,b]=OB,y0=FLY[1]-.2; for(let k=0;k<3;k++){ const z=a+.4+k*(b-a-.8)/2; L.push([bg([XF+.05,y0-1.3,z],[OX-.15,y0-.2,z],.15,.18,4),q]); } bb(L,XF,OX+.12,y0-.32,y0,a-.12,b+.12,q); [[O.f,a,b],[O.s1,XF,OX],[O.s0,XF,OX]].forEach(([f,p,r])=>{ [FLY[2],FLY[3]].forEach(y=>C.stringcourse(f,p-.05,r+.05,y-.12,{h:.2,d:.22})); }); [b,a].forEach((z,i)=>[0,1,2,3].forEach(k=>bb(L,OX-.2,OX+.16,y0+.1+k*2.6,y0+k*2.6+2.67,z-(i?.16:.2),z+(i?.2:.16),q)));
    [[O.f,a,b],[O.s1,OX0,OX],[O.s0,OX0,OX],[O.b,a,b]].forEach(([f,p,r])=>{ const c=(p+r)/2; C.stringcourse(f,p-.1,r+.1,HS[2].E+.05,{h:.45,d:.34}); C.stringcourse(f,p-.1,r+.1,TY-.12,{h:.35,d:.34}); f.bb(L,c-.78,c+.78,HS[2].E+.32,TY-.3,.02,.2,q); }); [[O.f,a,b],[O.s1,OX0,OX],[O.s0,OX0,OX]].forEach(([f,p,r])=>C.archwins(H.face?(f===O.f?face('x',OX+.18):f===O.s1?face('z',b+.18):C.flip(face('z',a-.18))):f,[[(p+r)/2,HS[2].E+.38]],1.1,1.2,{cols:[q],ring:[q],rw:.2,rd:.14,nx:2,ny:1,q,sill:0,warm:.5})); C.seamroof(RF.t); }
  // ---------- carriage gate with iron leaves, balcony over it ----------
  { const [a,b]=T.gate; C.archwins(X,[[GATE,0]],GW,GH,{cols:C.PALE,ring:[q],glass:0,rw:.42,rd:.34,sill:0,fill:.26}); [-1,1].forEach(e=>{ const p=GATE+(e<0?-GW/2+.08:.04),r=p+GW/2-.12; X.bb(L,p,r,.08,2.9,.08,.2,[58,84,66]); for(let k=0;k<3;k++) X.bb(L,p+.14,r-.14,.25+k*.88,.95+k*.88,.2,.27,shade([70,98,78],.08)); for(let k=0;k<5;k++) X.bb(L,p+.1+k*(GW/2-.4)/4,p+.18+k*(GW/2-.4)/4,2.9,3.45,.1,.18,IRON); });
    const x=XF+.95,z0=-2.75,z1=2.75,f=face('x',x); bb(L,XF,x,FLY[1]-.02,FLY[1]+.22,z0,z1,shade(C.STONE,.06)); [-2.4,-.8,.8,2.4].forEach(z=>L.push([bg([XF+.05,FLY[1]-.75,z],[x-.15,FLY[1]-.05,z],.13,.15,4),q])); C.railing(f,z0,z1,FLY[1]+.22,{h:.9,q:IRON}); [z0+.05,z1-.05].forEach(z=>C.railing(face('z',z),XF+.1,x,FLY[1]+.22,{h:.9,q:IRON})); }
  // ---------- doors at the head of the stoops, sheet canopies on iron brackets, lamps ----------
  HS.forEach((h,i)=>{ const d=h.door; C.doors(X,d,1.35,2.5,{y0:BASE,n:2,q:DOORS[i]}); C.seamroof({...re,kind:'lean',A:[XF+1.35,4.8,d+1.05],B:[XF+1.35,4.8,d-1.05],C:[XF+.1,5.35,d-1.05],D:[XF+.1,5.35,d+1.05],cols:i===1?RED:GRN,tw:.5,th:1.4,s:.45,snow:0,band:0}); [-.95,.95].forEach(o=>L.push([bg([XF+.1,4.0,d+o],[XF+1.2,4.75,d+o],.05,.05,4),IRON])); X.bb(L,d+1.02,d+1.26,3.45,3.95,.05,.4,IRON); X.bb(Q,d+1.05,d+1.23,3.5,3.85,.1,.44,[255,222,150]); });
  mesh(L); mesh(Q,m.sign);
},

// 1: rubble-stone basements, stoop landings, first joists, brick pallets
build1(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard}=H, C=RU(H), T=tools(H,C), L=[], o={cols:RAW,len:.9,h:.36};
  block(XB,XF,HS[0].z0,HS[2].z1,0,.6,m.slab); T.foot(); T.stoops(1,0); [HS[0].z0,HS[1].z0,HS[2].z0,HS[2].z1].forEach((z,k)=>{ const a=k===0?z:k===3?z-.4:z-.25; block(XB,XF,a,a+.5-(k%3?0:.1),.5,k%3?2.6:1.9,m.dark); if(k%3){ C.brick(face('z',a+.5),XB,XF,.6,2.6,o); C.brick(C.flip(face('z',a)),XB,XF,.6,2.6,o); } });
  block(XB,XB+.4,HS[0].z0,HS[2].z1,.5,.9,m.dark); [[HS[0].z0,GATE-GW/2],[GATE+GW/2,HS[2].z1]].forEach(([a,b])=>block(XF-.4,XF,a,b,.5,BASE,m.dark)); block(XF,AX-.05,AB[0]+.05,AB[1]-.05,0,BASE-.05,m.dark); for(let x=XB+.8;x<XF-.5;x+=1.2) bb(L,x-.1,x+.1,2.6,2.88,HS[2].z0-.2,HS[2].z1-.1,shade(pick(C.WOOD),.2));
  [[8.9,-6.2,RAW],[8.9,-1.4,RAW],[8.9,7.4,C.PALEBRICK]].forEach(([x,z,c])=>{ bb(L,x-.8,x+.8,0,.15,z-.7,z+.7,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,x-.78+i*.39,x-.42+i*.39,.15+k*.28,.41+k*.28,z-.66+j*.67,z-.02+j*.67,shade(pick(c),.14)); });
  mesh(L); siteboard(9.2,.8,0);
},

// 2: brick walls up, all three roofs and the turret standing as rafters, scaffold on the outer houses
build2(H){
  const {m,face,bb,bx,mesh,shade,pick,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), L=[], W=()=>shade(pick(C.WOOD),.2), o={cols:RAW,len:1.0,h:.42};
  T.foot(); T.stoops(1,0); T.solid(m.dark,2.2); T.W.forEach(([f,a,b,y0,y1,h,i,top])=>{ if(y0>12.5&&y1>17) return; const t=y1>17?HS[2].E-1:y1; C.brick(f,a,b,y0,t,{...o,holes:h,...(top?{top}:{})}); if(t>11&&!top) f.bb(L,a+.02,b-.02,t-2.3,t-.05,-.35,0,shade(RAW[1],.1)); }); [T.EZ,T.EN].forEach((f,i)=>f.bb(L,XM,XF,HS[i?0:2].E-2.3,HS[i?0:2].E-.05,-.35,0,shade(RAW[1],.1)));
  C.roofframe({...RF.a,step:1.2}); C.roofframe({...RF.b,step:1.2}); C.roofframe({...RF.c,step:1.2}); [0,1,2].forEach(i=>C.roofframe({...rear(i),step:1.3})); { const [a,b]=OB; [[OX0+.15,a+.15],[OX0+.15,b-.15],[OX-.15,a+.15],[OX-.15,b-.15]].forEach(([x,z])=>bb(L,x-.15,x+.15,HS[2].E-2.4,TY,z-.15,z+.15,W())); [HS[2].E,TY-.15].forEach(y=>{ [a+.15,b-.15].forEach(z=>bb(L,OX0,OX,y,y+.25,z-.13,z+.13,W())); [OX0+.15,OX-.15].forEach(x=>bb(L,x-.13,x+.13,y,y+.25,a,b,W())); }); C.roofframe({...RF.t,step:1.1}); }
  bx(GATE-GW/2>-9?XF-.05:XF,XF+.02,0,GH-1,GATE-GW/2,GATE+GW/2,m.black); CHS.forEach(([x,z,t],i)=>C.chimney(x,z,10.5,t-1.6,{w:1.15,d:i===1?1.9:1.3,cols:i===1?C.BRICK:C.PALEBRICK,hood:0}));
  mesh(L); scaffold(face('x',AX),AB[0]-.1,AB[1]+.1,8.6,.3); scaffold(face('x',OX),OB[0]-.2,HS[2].z1,HS[2].E-2,.5); siteboard(9.4,.2,0);
},

// 3: rose house finished, ochre one rendered below, mint one still brick; sheets half laid
build3(H){
  const {m,face,bb,mesh,shade,pick,siteboard,scaffold}=H, C=RU(H), RF=roofs, T=tools(H,C), {X,W,wins}=T, L=[], o={cols:RAW,len:1.0,h:.42};
  T.foot(); T.stoops(1,0); T.solid(m.slab); W.forEach(([f,a,b,y0,y1,h,i,top])=>{ const t=top?{top}:{}, w=(p,r)=>C.wall(f,a,b,p,r,'rose',{cols:COL[i],tw:1.35,th:1.1,holes:h,...t}); if(i===0) w(y0,y1); else if(i===1&&y0<9){ const k=Math.min(y1,FLY[2]); w(y0,k); if(y1>k) C.brick(f,a,b,k,y1,{...o,holes:h,...t}); } else C.brick(f,a,b,y0,y1,{...o,holes:h,...t}); h.forEach(([p,r,u,v])=>f.bx(p,r,u,v,0,.05,m.black)); });
  wins.forEach(([f,w,style,P])=>P.forEach(([s,k])=>{ if(s<-3.3&&(f===X||f===T.A.f)||f===T.EN||(f===X&&s<3.3&&k<2)) C.windows(f,[[s,YC[k]]],w,WH[k],{style,k:.56,nx:w>1.7?3:2,ny:2}); })); C.archwins(X,[[GATE,0]],GW,GH,{cols:C.PALE,ring:[C.WHITE],glass:0,rw:.42,rd:.34,sill:0,fill:.26});
  C.pilasters(X,[HS[0].z0+.42,HS[0].z1-.42],BASE+.1,HS[0].E-.9,{w:.38,d:.26}); C.cornice(X,HS[0].z0,HS[0].z1,HS[0].E-.05,{h:.95,d:.5,bs:.82}); C.stringcourse(X,HS[0].z0,HS[1].z1,FLY[1],{h:.32,d:.3}); C.cornice(X,HS[1].z0,HS[1].z1,HS[1].E-.05,{h:.95,d:.5,bs:.82});
  C.seamroof(RF.a); C.seamroof(RF.bay); C.roofframe({...RF.b,step:1.2,part:.55}); C.roofframe({...RF.c,step:1.2,part:.4}); C.roofframe({...RF.t,step:1.1,part:.4}); [0,1,2].forEach(i=>C.roofframe({...rear(i),step:1.3,part:.6})); CHS.forEach(([x,z,t],i)=>C.chimney(x,z,13,t,{w:1.15,d:i===1?1.9:1.3,cols:i===1?C.BRICK:C.PALEBRICK,hood:i<2?1:0,hq:RED}));
  scaffold(face('x',OX),OB[0]-.2,HS[2].z1,HS[2].E-1,.5); siteboard(9.6,-.4,0);
},

// 1: fronts ragged and black with white frames round the holes, roofs burnt to rafters, stacks, gate and stoops standing
destroyed1(H){
  const {m,face,block,bb,bx,bg,mesh,shade,pick,rubble,scorch}=H, C=RU(H), RF=roofs, T=tools(H,C), {X,W}=T, L=[], q=()=>shade([176,168,154],.18), CHAR=[[44,38,34],[58,48,42],[36,32,30]];
  scorch(XB-.5,XF+1.5,HS[0].z0-.5,HS[2].z1+.5); T.foot(1); T.stoops(.62); block(XB+.3,XF-.8,HS[0].z0+.3,HS[2].z1-.3,0,2.2,m.dark);
  const tp=[z=>10.6-Math.abs(z+7)*.8,z=>11.0-Math.abs(z-.4)*.8,z=>14.4-Math.abs(z-7.8)*.9]; W.forEach(([f,a,b,y0,y1,h,i,top],k)=>{ let hf; if(k<3) hf=tp[k]; else if(k<6) hf=s=>y1-1.2; else if(k<9) hf=s=>y1-2.6+Math.sin(s)*.8; else if(k===9) hf=x=>x<XM?5.6:12.6-Math.abs(x-3)*.6; else if(k===10) hf=x=>x<XM?3.4:10.6-Math.abs(x-3)*.5; else if(k===12) hf=x=>6.4; else if(k<16&&k>12) hf=s=>7.4; else if(k===16) hf=s=>12.4-(9.4-s)*.5; else if(k===17) hf=s=>12.0; else if(k===18) hf=s=>9.5; else return; C.brokenwall(f,a,b,hf,{kind:COL[i],holes:h,y0:Math.min(y0,k>5&&k<9||k===12?y0:y0),rough:1.1,keep:.78,t:.45}); });
  // party walls with their stacks
  [[-3.3,10.4],[3.3,12.6]].forEach(([z,t])=>{ C.brokenwall(face('z',z+.25),XB+.3,XF-.5,x=>x<XM?t*.5:t-Math.abs(x-.5)*.45,{rough:.9}); C.brokenwall(C.flip(face('z',z+.25-.5)),XB+.3,XF-.5,x=>x<XM?t*.5-.3:t-.4-Math.abs(x-.5)*.45,{rough:.9}); }); CHS.forEach(([x,z,t],i)=>C.chimney(x,z,1.8,t-(i===2?1.6:.8),{w:1.15,d:i===1?1.9:1.3,cols:i===1?C.BRICK:C.PALEBRICK,burnt:1,hood:0}));
  C.brokenroof({...RF.a,y:RF.a.y-2.4,h:2.8,keep:.42,drop:5,gable:'boards'}); C.brokenroof({...RF.b,y:RF.b.y-1.8,h:4.6,h1:3.5,keep:.45,drop:6}); C.brokenroof({...RF.c,y:RF.c.y-2.6,h:2.4,keep:.4,drop:6,x1:OX0}); [0,1,2].forEach(i=>C.brokenroof({...rear(i,-1.2),keep:.42})); C.brokenroof({...RF.t,y:TY-3.4,h:TH-.5,keep:.45,drop:5}); [[OX0+.2,OB[0]+.2],[OX-.2,OB[0]+.2],[OX-.2,OB[1]-.2],[OX0+.2,OB[1]-.2]].forEach(([x,z])=>bb(L,x-.18,x+.18,9,TY-3.2,z-.18,z+.18,shade(pick(CHAR),.2)));
  const fr=(f,s,k,w)=>{ const y=YC[k],h=WH[k]; [-1,1].forEach(e=>f.bb(L,s+e*(w/2+.1)-.11,s+e*(w/2+.1)+.11,y-h/2,y+h/2,0,.36,q())); f.bb(L,s-w/2-.3,s+w/2+.3,y+h/2,y+h/2+.26,0,.46,q()); f.bb(L,s-w/2-.3,s+w/2+.3,y-h/2-.22,y-h/2,0,.44,q()); }; fr(X,-8.6,1,1.25); fr(T.A.f,-5.65,0,1.95); fr(X,-1.65,1,1.3); fr(X,1.65,1,1.3); fr(T.O.f,7.55,1,1.85); fr(T.O.f,7.55,2,1.85); fr(X,4.5,1,1.1); [4.3,.9].forEach(s=>[1,2].forEach(k=>fr(T.EZ,s,k,1.3)));
  C.pilasters(X,[HS[0].z0+.42],BASE+.1,8.6,{w:.52,d:.3,q:[166,158,144],cap:0}); C.quoins(XF,HS[2].z1,BASE+.1,9.8,1,1,{q:[166,158,144],h:.62,l:.7}); C.archwins(X,[[GATE,0]],GW,GH,{cols:C.burn(C.PALE),ring:[[166,158,144]],glass:0,rw:.42,rd:.34,sill:0,fill:.26}); { const B=[]; for(let z=4;z<5.6;z+=.8) X.bb(B,z+.04,z+.76,9.2,9.46,.2,.36,[1,1,1]); X.bb(L,3.9,5.65,9.14,9.52,0,.22,[60,54,48]); mesh(B.map(e=>e[0]),m.team); }
  mesh(L); C.sheetfall(XF+.2,XF+3.4,-3,1,8,GRN); C.sheetfall(XF+.6,XF+3.4,6,HS[2].z1,8,RED); rubble(XB+.4,XF-.6,HS[0].z0+.4,HS[2].z1-.4,4.6,250,{ember:.08}); rubble(XF+.2,XF+2.6,-7.6,-3.4,.9,20);
},

// 2: a low heap behind the three stoops, stumps of the stacks, red and green sheets
destroyed2(H){
  const {m,block,bb,mesh,shade,rubble,scorch}=H, C=RU(H), T=tools(H,C), {W}=T, HEAP={cols:[...C.burn(RAW),...COL.flat().map(q=>C.K(q,.62)),[112,56,44],[52,80,66],[56,50,46],[168,160,148]]};
  scorch(XB-.5,XF+1.5,HS[0].z0-.5,HS[2].z1+.5); T.foot(1); T.stoops(.58,0); block(XB+.2,XF-.4,HS[0].z0+.2,HS[2].z1-.2,0,.8,m.dark); block(XF-.6,AX,AB[0],AB[1],0,BASE-.1,m.dark);
  W.forEach(([f,a,b,y0,y1,h,i],k)=>{ const t=k<3?[3.0,2.6,3.6][k]:k<6?2.2:k===9?3.4:k===10?2.9:0; if(t) C.brokenwall(f,a,b,s=>t+Math.sin(s*1.9)*.5,{kind:COL[i],holes:h.filter(q=>q[2]<t),y0,rough:.8,keep:.75}); }); [XF-.35].forEach(x=>HS.forEach(h=>block(x-.3,x+.3,h.z0+.1,h.z1-.1,0,h===HS[1]?.8:1.9,m.dark))); CHS.forEach(([x,z,t],i)=>C.chimney(x,z,0,[4.6,5.6,4.2][i],{w:1.15,d:i===1?1.9:1.3,cols:i===1?C.BRICK:C.PALEBRICK,burnt:2}));
  rubble(XB+.2,XF-.2,HS[0].z0+.2,HS[2].z1-.2,3.4,330,HEAP); HS.forEach(h=>rubble(XB+.2,XF-.4,h.z0,h.z1,2.4,110,HEAP)); C.sheetfall(XB+.6,XF-.4,HS[0].z0+.6,1,18,RED,2.6); C.sheetfall(XB+.6,XF-.4,-2,HS[2].z1-.6,18,GRN,2.6);
}});
}
