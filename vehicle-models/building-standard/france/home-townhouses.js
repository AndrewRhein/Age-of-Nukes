// French town houses (fr-home-townhouses), 2 × 2 tiles: the counterpart of the Townhouses on the same plan.
// Kept: three attached houses of different height and colour, the high stoops with iron rails, the two-storey bay on the first house, the
// mansard with dormers on the middle one, the three-storey oriel on the tall one, lower rear extensions, chimney stacks on the skyline.
// French: a dark brick house with cream stone bands, a Paris limestone house with iron balconies and a carriage gate, a tall orange northern brick house
// whose oriel ends in a slate dome at the corner; slate and zinc mansards, louvred shutters, long flat chimneys with rows of clay pots.
{
// ---------- shared by every state (metres) ----------
const XF=6.4, XB=-7.4, XM=-3.4, BASE=2.0;                              // front, rear and main rear wall, parlour floor
const HS=[{z0:-9.9,z1:-3.3,E:12.7,el:5.7,door:-8.6},{z0:-3.3,z1:3.3,E:13.0,el:9.3,door:2.0},{z0:3.3,z1:9.9,E:16.2,el:9.3,door:4.5}];
const FLY=[2.0,5.7,9.3,12.9,16.2], YC=[4.0,7.45,10.75,14.35,6.75,3.05], WH=[2.1,2.4,2.0,1.9,1.7,1.7];   // floors, window middles and heights
const AB=[-7.55,-3.75], AX=7.45, OB=[5.65,9.45], OX=7.35, OX0=3.55, TY=16.9, DH=3.4;    // bay, oriel, corner dome
const GATE=-1.35, GW=2.8, GH=4.6, STP=[1.1,8,.25,.4], SW=.95, STOOPX=XF+STP[0]+(STP[1]-1)*STP[3];   // carriage gate, stoops
const CHS=[[-.2,-3.55,17.9],[-1.2,3.3,20.8],[-1.2,8.9,20.6]];          // chimneys: x, z, top
const BR=[[164,84,66],[152,75,59],[176,95,75],[141,67,53]], PB=[[216,128,86],[204,115,76],[226,141,98],[192,104,68]], ST=[226,216,192], GREY=[126,140,144], GRN=[58,94,72], IRON=[40,46,50], DOORS=[[58,94,72],[96,34,40],[52,60,70]];
const RAW=[[188,128,92],[176,117,82],[198,140,103]], CHAR=[[44,38,34],[58,48,42],[36,32,30]], GRES=[[186,178,160],[174,166,148],[196,188,170]];
const sl={mat:'slate',fine:.68,s:.75}, zn={mat:'zinc',cols:[[130,139,145],[121,130,137],[139,148,153]],tw:.8,s:.75};
const roofs={ a:{...sl,x0:XM,x1:XF,z0:HS[0].z0,z1:HS[0].z1,y:HS[0].E,h:3.4,h1:2.6,run:.9,over:.45,kind:'mansard',top:'slate',ax:'z'},
  b:{...sl,x0:XM,x1:XF,z0:HS[1].z0,z1:HS[1].z1,y:HS[1].E,h:5.2,h1:4.0,run:1.15,over:.4,kind:'mansard',top:'zinc',ax:'z'},
  c:{...sl,x0:XM,x1:XF,z0:HS[2].z0,z1:HS[2].z1,y:HS[2].E,h:3.2,h1:2.5,run:.9,over:.45,kind:'mansard',top:'slate',ax:'z'},
  bay:{...zn,x0:XF-1.2,x1:AX,z0:AB[0],z1:AB[1],y:FLY[2]+.1,h:.9,over:.26,kind:'hip',tw:.6,th:1.2,s:.5,band:0} };
const rear=(i,dy=0)=>{ const h=HS[i],o=i===1?0:.3,a=h.z0-(i===0?o:0),b=h.z1+(i===2?o:0); return {...zn,kind:'lean',A:[XB-.45,h.el-1.1+dy,a],B:[XB-.45,h.el-1.1+dy,b],C:[XM,h.el+.5+dy,b],D:[XM,h.el+.5+dy,a]}; };
const rtop=(i,x)=>x>=XM?99:HS[i].el-1.1+(x-XB+.45)*1.6/(XM-XB+.45)-.14;

const tools=(H,C)=>{ const {face,block,bx,mesh,shade,m,bg,at,stairs}=H,{flip}=C;
  const X=face('x',XF), RB=flip(face('x',XB)), RM=flip(face('x',XM)), EZ=face('z',HS[2].z1), EN=flip(face('z',HS[0].z0)), A={f:face('x',AX),s1:face('z',AB[1]),s0:flip(face('z',AB[0]))}, O={f:face('x',OX),s1:face('z',OB[1]),s0:flip(face('z',OB[0])),b:flip(face('x',OX0))};
  const row=(S,F)=>F.flatMap(f=>S.map(s=>[s,f]));                     // [position, floor]
  const wins=[ [X,1.2,'stone',[[-8.6,1],[-8.6,2]],GRN],[X,1.9,'stone',[[-5.65,2]]],[A.f,2.0,'stone',[[-5.65,0]]],[A.f,2.0,'seg',[[-5.65,1]]],
    [X,1.2,'corniche',row([-1.75,0,1.75],[1])],[X,1.2,'stone',row([-1.75,0,1.75],[2])],[X,1.0,'stone',row([4.5],[1,2,3])],[O.f,1.9,'stone',row([7.55],[1,2,3])],
    [EZ,1.15,'stone',row([4.3,1.2,-1.9],[1,2,3]),GREY],[EZ,1.2,'plain',row([3.4,0],[0])],[EZ,1.15,'plain',[[-5.6,4],[-5.6,5]]],[EN,1.2,'stone',row([4.2,.4],[1,2]),GRN],
    [RM,1.2,'plain',[[-8.2,2],[-5.0,2],[4.9,3],[8.2,3]]],[RB,1.2,'plain',[[-8.2,5],[-5,5],[-1.6,5],[1.6,5],[-1.6,4],[1.6,4],[4.9,5],[8.2,5],[4.9,4],[8.2,4]]] ];
  const holesOn=(f,a,b)=>wins.filter(w=>w[0]===f).flatMap(([,w,,P])=>P.filter(([s])=>s>a&&s<b).map(([s,k])=>[s-w/2-.08,s+w/2+.08,YC[k]-WH[k]/2-.08,YC[k]+WH[k]/2+.08])), dh=h=>[h.door-.8,h.door+.8,BASE,4.8];
  const gate=[GATE-GW/2,GATE+GW/2,0,GH];
  // walls: face, span, foot, top, holes, house, slope
  const W=[...HS.map((h,i)=>[X,h.z0,h.z1,BASE,h.E,[...holesOn(X,h.z0,h.z1),dh(h),...(i===1?[gate]:[])],i]),...HS.map((h,i)=>[RB,h.z0,h.z1,.9,h.el-1.0,holesOn(RB,h.z0,h.z1),i]),...HS.map((h,i)=>[RM,h.z0,h.z1,h.el+.3,h.E,holesOn(RM,h.z0,h.z1),i]),
    [EZ,XB,XF,BASE,HS[2].E,holesOn(EZ,XB,XF),2,x=>rtop(2,x)],[EN,XB,XF,BASE,HS[0].E,holesOn(EN,XB,XF),0,x=>rtop(0,x)],[flip(face('z',HS[2].z0)),XM,XF,HS[1].E,HS[2].E,[],2],[flip(face('z',HS[1].z0)),XB,XM,HS[0].el-1,HS[1].el-.4,[],1,x=>rtop(1,x)],
    [A.f,AB[0],AB[1],BASE,FLY[2],holesOn(A.f,-9,0),0],[A.s1,XF,AX,BASE,FLY[2],[],0],[A.s0,XF,AX,BASE,FLY[2],[],0],[O.f,OB[0],OB[1],FLY[1]-.2,TY,holesOn(O.f,0,9.9),2],[O.s1,XF,OX,FLY[1]-.2,TY,[],2],[O.s0,XF,OX,FLY[1]-.2,TY,[],2],[O.s1,OX0,XF,HS[2].E,TY,[],2],[O.s0,OX0,XF,HS[2].E,TY,[],2],[O.b,OB[0],OB[1],HS[2].E,TY,[],2]];
  // the skin of each house
  const skin=([f,a,b,y0,y1,h,i,top],o={})=>{ if(y1-y0<.3) return; const c={holes:h,...(top?{top}:{}),...o}; if(i===1) C.wall(f,a,b,y0,y1,'ashlar',{len:1.4,h:.6,gap:.035,v:.13,...c}); else C.wall(f,a,b,y0,y1,'nbrick',{cols:i?PB:BR,len:.95,h:.38,gap:.045,v:.2,bands:[3.2,4.7,6.7,8.2,10.1,11.5,13.6,15.1],band:[ST],...c}); };
  const solid=(mt,cut=0)=>{ HS.forEach((h,i)=>{ block(XM,XF,h.z0,h.z1,0,h.E-cut,mt); for(let k=0;k<4;k++){ const x=XB+(XM-XB)*k/4; block(x,x+(XM-XB)/4,h.z0,h.z1,0,Math.min(rtop(i,x+.01)-.1,h.E-cut),mt); } }); bx(XF,AX,0,FLY[2]+.1,AB[0],AB[1],mt); bx(OX0,OX,FLY[1]-.2,TY-cut,OB[0],OB[1],mt); };
  const foot=(burnt=0)=>{ const cols=burnt?C.burn(C.LIME):GRES, o={h:.5,len:1.35,d1:.24,gap:.06,cols}; HS.forEach((h,i)=>{ C.wall(X,h.z0,h.z1,0,BASE,'ashlar',{...o,holes:i===1?[gate]:[]}); C.wall(RB,h.z0,h.z1,0,.9,'ashlar',o); }); C.wall(EZ,XB,XF,0,BASE,'ashlar',o); C.wall(EN,XB,XF,0,BASE,'ashlar',o); [[A.f,AB[0],AB[1]],[A.s1,XF,AX],[A.s0,XF,AX]].forEach(([g,a,b])=>C.wall(g,a,b,0,BASE,'ashlar',o)); };
  const stoops=(k=1,rail=1)=>{ const L=[]; HS.forEach(h=>{ const d=h.door,s0=d-SW,s1=d+SW,c=C.K([200,190,168],k); X.bb(L,s0,s1,0,BASE,0,STP[0],shade(c,.1)); X.bb(L,s0-.05,s1+.05,BASE-.12,BASE+.02,0,STP[0]+.08,shade(c,.06)); stairs(X,s0,s1,STP[0],STP[1]-1,STP[2],STP[3],c); if(rail) [s0+.1,s1-.1].forEach(s=>{ L.push([bg([XF+.05,BASE+.95,s],[XF+STP[0],BASE+.95,s],.05,.05,4),IRON],[bg([XF+STP[0],BASE+.95,s],[STOOPX-.15,.9,s],.05,.05,4),IRON]); for(let j=0;j<=STP[1]-1;j++){ const x=XF+STP[0]+j*STP[3],y=STP[2]*(STP[1]-1-j); L.push([bg([x,y,s],[x,j?y+.95:BASE+.95,s],.035,.035,4),IRON]); } L.push([bg([STOOPX-.15,0,s],[STOOPX-.15,1.15,s],.09,.09,6),IRON]); }); }); mesh(L); };
  const stack=(i,y0,y1,o={})=>C.cheminee(CHS[i][0],CHS[i][1],y0,y1??CHS[i][2],{w:i===1?3.6:3.0,d:.95,cols:i===1?C.LIME:i?PB:BR,pots:i===1?6:5,...o});
  return {X,RB,RM,EZ,EN,A,O,wins,W,skin,solid,foot,stoops,gate,dh,stack}; };

registerBuilding({ id:'fr-home-townhouses', name:'French Town Houses', role:'Brick and limestone row with balconies, mansards and a corner dome · 2 × 2 tiles', dist:56, ty:8.2, seed:95,

build(H){
  const {m,face,bb,bx,bg,mesh,shade}=H, C=FR(H), RF=roofs, T=tools(H,C), {X,EZ,EN,A,O,wins,W}=T, L=[], Q=[];
  T.solid(m.slab); T.foot(); T.stoops();
  // ---------- walls: banded brick, limestone, orange brick; casements with shutters ----------
  W.forEach(w=>T.skin(w)); wins.forEach(([f,w,style,P,shut])=>P.forEach(([s,k])=>C.fenetres(f,[[s,YC[k]]],w,WH[k],{style,k:.72,shut:shut||null,warm:.13,rail:style==='stone'&&k>0&&!shut?1:0,q:ST})));
  C.chaine(X,[HS[0].z0+.4,HS[0].z1-.32],BASE+.1,HS[0].E-.7,{w:.8,h:.55,d:.24,q:ST}); C.quoins(XF,HS[2].z1,BASE+.1,HS[2].E-.8,1,1,{q:ST,h:.58,l:.75}); C.quoins(XB,HS[2].z1,BASE+.1,HS[2].el-1.3,-1,1,{q:ST,h:.58,l:.7}); C.quoins(XF,HS[0].z0,BASE+.1,HS[0].E-.8,1,-1,{q:ST,h:.58,l:.75}); C.chaine(X,[HS[2].z0+.4],BASE+.1,HS[2].E-.8,{w:.8,h:.55,d:.24,q:ST});
  HS.forEach((h,i)=>{ C.cornice(X,h.z0,h.z1,h.E-.04,{h:.7,d:.42,bs:.62,q:ST}); C.stringcourse(X,h.z0,h.z1,FLY[1]-.05,{h:.28,d:.3,q:ST}); C.stringcourse(X,h.z0,h.z1,BASE,{h:.22,d:.34,q:ST}); if(i) C.stringcourse(X,h.z0,h.z1,i>1?FLY[3]:FLY[2],{h:.24,d:.24,q:ST}); }); [[EZ,2],[EN,0]].forEach(([f,i])=>{ C.cornice(f,XM,XF,HS[i].E-.04,{h:.7,d:.4,bs:.7,q:ST}); C.stringcourse(f,i?XB:XM,XF,FLY[1],{h:.26,d:.24,q:ST}); C.stringcourse(f,XB,XF,BASE,{h:.22,d:.3,q:ST}); }); C.stringcourse(EZ,XM,XF,FLY[2],{h:.22,d:.22,q:ST}); C.stringcourse(EZ,XM,XF,FLY[3],{h:.22,d:.22,q:ST});
  // ---------- mansards, dormers, long chimneys with their rows of pots ----------
  C.seamroof(RF.a); C.seamroof(RF.b); C.seamroof(RF.c); [-8.2,-5.0].forEach(s=>C.lucarne(RF.a,'x+',s,{t:.1,w:1.2,h:1.7,top:'gable',q:ST})); [-2.1,0,2.1].forEach(s=>C.lucarne(RF.b,'x+',s,{t:.1,w:1.25,h:2.1,top:s?'seg':'round'})); C.lucarne(RF.c,'x+',4.6,{t:.1,w:1.1,h:1.7}); [-1.4,1.6].forEach(s=>C.lucarne(RF.c,'z+',s,{t:.1,w:1.15,h:1.7})); [0,1,2].forEach(i=>C.seamroof(rear(i))); CHS.forEach((c,i)=>T.stack(i,i===2?HS[2].E:HS[i].E-.2)); C.downpipe(X,[HS[0].z1,HS[1].z1],1.0,HS[0].E-.9,{r:.09,d:.42}); C.downpipe(T.RB,[HS[0].z0+.3,HS[2].z1-.3],.4,HS[0].el-1.6,{r:.09});
  // ---------- bay of the brick house: stone frame, zinc roof ----------
  { const [a,b]=AB; C.seamroof(RF.bay); [[A.f,a,b],[A.s1,XF,AX],[A.s0,XF,AX]].forEach(([f,p,r])=>{ C.stringcourse(f,p-.05,r+.05,FLY[1],{h:.3,d:.24,q:ST}); C.stringcourse(f,p-.05,r+.05,FLY[2]+.02,{h:.45,d:.28,q:ST}); C.stringcourse(f,p-.05,r+.05,BASE,{h:.22,d:.28,q:ST}); }); [[b,1],[a,-1]].forEach(([z,j])=>C.quoins(AX,z,BASE+.1,FLY[2]-.4,1,j,{q:ST,h:.55,l:.5})); }
  // ---------- oriel of the tall house, slate dome with a zinc finial at the corner ----------
  { const [a,b]=OB,y0=FLY[1]-.2; for(let k=0;k<3;k++){ const z=a+.4+k*(b-a-.8)/2; L.push([bg([XF+.05,y0-1.3,z],[OX-.15,y0-.2,z],.15,.18,4),shade(ST,.05)]); } bb(L,XF,OX+.12,y0-.32,y0,a-.12,b+.12,ST); [[O.f,a,b],[O.s1,XF,OX],[O.s0,XF,OX]].forEach(([f,p,r])=>[FLY[2],FLY[3]].forEach(y=>C.stringcourse(f,p-.05,r+.05,y-.1,{h:.22,d:.24,q:ST}))); [[b,1],[a,-1]].forEach(([z,j])=>C.quoins(OX,z,y0+.1,HS[2].E-.5,1,j,{q:ST,h:.58,l:.45}));
    [[O.f,a,b],[O.s1,OX0,OX],[O.s0,OX0,OX],[O.b,a,b]].forEach(([f,p,r])=>C.cornice(f,p-.05,r+.05,TY+.02,{h:.6,d:.36,bs:.6,q:ST})); C.cloche((OX0+OX)/2,(a+b)/2,TY,1.95,DH,{n:4,prof:'dome',mat:'slate',epi:.7}); }
  // ---------- carriage gate with panelled leaves, full-width balcony over it ----------
  { C.archwins(X,[[GATE,0]],GW,GH,{cols:C.LIME,ring:[ST],glass:0,rw:.42,rd:.34,sill:0,fill:.26}); [-1,1].forEach(e=>{ const p=GATE+(e<0?-GW/2+.08:.04),r=p+GW/2-.12,q=[96,34,40]; X.bb(L,p,r,.08,3.0,.08,.2,q); for(let k=0;k<3;k++) X.bb(L,p+.14,r-.14,.25+k*.9,.97+k*.9,.2,.27,shade(C.K(q,1.2),.08)); for(let k=0;k<5;k++) X.bb(L,p+.1+k*(GW/2-.4)/4,p+.18+k*(GW/2-.4)/4,3.0,3.55,.1,.18,IRON); }); C.balcon(X,-3.1,3.1,FLY[1]+.16,{d:.9,h:.95,step:1.55}); }
  // ---------- doors at the head of the stoops under small glass canopies, lamps ----------
  HS.forEach((h,i)=>{ const d=h.door; C.portefen(X,d,1.3,2.5,{y0:BASE,q:DOORS[i],fr:ST}); if(i!==1) C.marquise(X,d-1.0,d+1.0,4.95,{d:1.2}); X.bb(L,d+1.02,d+1.26,3.45,3.95,.05,.4,IRON); X.bb(Q,d+1.05,d+1.23,3.5,3.85,.1,.44,[255,222,150]); });
  mesh(L); mesh(Q,m.sign);
},

// 1: stone basements, stoop landings, party walls started, first joists, pallets of brick and stone
build1(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard}=H, C=FR(H), T=tools(H,C), L=[], o={len:.95,h:.38,gap:.045,v:.2};
  block(XB,XF,HS[0].z0,HS[2].z1,0,.6,m.slab); T.foot(); T.stoops(1,0); [HS[0].z0,HS[1].z0,HS[2].z0,HS[2].z1].forEach((z,k)=>{ const a=k===0?z:k===3?z-.4:z-.25; block(XB,XF,a,a+.5-(k%3?0:.1),.5,k%3?2.6:1.9,m.dark); if(k%3){ C.wall(face('z',a+.5),XB,XF,.6,2.6,'nbrick',{cols:RAW,...o}); C.wall(C.flip(face('z',a)),XB,XF,.6,2.6,'nbrick',{cols:RAW,...o}); } });
  block(XB,XB+.4,HS[0].z0,HS[2].z1,.5,.9,m.dark); [[HS[0].z0,GATE-GW/2],[GATE+GW/2,HS[2].z1]].forEach(([a,b])=>block(XF-.4,XF,a,b,.5,BASE,m.dark)); block(XF,AX-.05,AB[0]+.05,AB[1]-.05,0,BASE-.05,m.dark); for(let x=XB+.8;x<XF-.5;x+=1.2) bb(L,x-.1,x+.1,2.6,2.88,HS[2].z0-.2,HS[2].z1-.1,shade(pick(C.WOOD),.2));
  [[8.9,-6.2,BR],[8.9,-1.4,C.LIME],[8.9,7.4,PB]].forEach(([x,z,c])=>{ bb(L,x-.8,x+.8,0,.15,z-.7,z+.7,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,x-.78+i*.39,x-.42+i*.39,.15+k*.28,.41+k*.28,z-.66+j*.67,z-.02+j*.67,shade(pick(c),.14)); });
  mesh(L); siteboard(9.2,.8,0);
},

// 2: raw brick walls up, all three mansards and the corner dome standing as rafters, scaffold on the outer houses
build2(H){
  const {m,face,bb,bx,mesh,shade,pick,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), L=[], W=()=>shade(pick(C.WOOD),.2);
  T.foot(); T.stoops(1,0); T.solid(m.dark,2.2); T.W.forEach(w=>{ const y0=w[3],y1=w[4]; if(y0>12.5&&y1>16.5) return; const t=y1>16.5?HS[2].E-1:y1; T.skin([w[0],w[1],w[2],y0,t,w[5],w[6]===1?1:0,w[7]],w[6]===1?{}:{cols:RAW,bands:[]}); if(t>11&&!w[7]) w[0].bb(L,w[1]+.02,w[2]-.02,t-2.3,t-.05,-.35,0,shade(RAW[1],.1)); }); [T.EZ,T.EN].forEach((f,i)=>f.bb(L,XM,XF,HS[i?0:2].E-2.3,HS[i?0:2].E-.05,-.35,0,shade(RAW[1],.1)));
  [RF.a,RF.b,RF.c].forEach(r=>C.roofframe({...r,step:1.2})); [0,1,2].forEach(i=>C.roofframe({...rear(i),step:1.3})); { const [a,b]=OB; [[OX0+.15,a+.15],[OX0+.15,b-.15],[OX-.15,a+.15],[OX-.15,b-.15]].forEach(([x,z])=>bb(L,x-.15,x+.15,HS[2].E-2.4,TY,z-.15,z+.15,W())); [a+.15,b-.15].forEach(z=>bb(L,OX0,OX,TY-.25,TY,z-.13,z+.13,W())); [OX0+.15,OX-.15].forEach(x=>bb(L,x-.13,x+.13,TY-.25,TY,a,b,W())); C.cloche((OX0+OX)/2,(a+b)/2,TY,1.95,DH,{n:4,prof:'dome',mat:'slate',part:'frame',epi:0}); }
  bx(XF-.05,XF+.02,0,GH-1,GATE-GW/2,GATE+GW/2,m.black); CHS.forEach((c,i)=>T.stack(i,10.5,c[2]-1.8,{pots:1}));
  mesh(L); scaffold(face('x',AX),AB[0]-.1,AB[1]+.1,8.6,.3); scaffold(face('x',OX),OB[0]-.2,HS[2].z1,HS[2].E-2,.5); siteboard(9.4,.2,0);
},

// 3: brick house finished but for its shutters, limestone one cut to the second floor, tall one still raw; slates half laid
build3(H){
  const {m,face,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), {X,W,wins}=T;
  T.foot(); T.stoops(1,0); T.solid(m.slab); W.forEach(w=>{ const [f,a,b,y0,y1,h,i,top]=w; if(y1-y0<.3) return; if(i===0) T.skin(w); else if(i===1&&y0<9){ const k=Math.min(y1,FLY[2]); T.skin([f,a,b,y0,k,h,1,top]); if(y1-k>.3) C.wall(f,a,b,k,y1,'nbrick',{cols:RAW,len:.95,h:.38,holes:h,...(top?{top}:{})}); } else T.skin([f,a,b,y0,y1,h,0,top],{cols:RAW,bands:[]}); h.forEach(([p,r,u,v])=>f.bx(p,r,u,v,0,.05,m.black)); });
  wins.forEach(([f,w,style,P])=>P.forEach(([s,k])=>{ if(s<-3.3&&(f===X||f===T.A.f)||f===T.EN||(f===X&&s<3.3&&k<2)) C.fenetres(f,[[s,YC[k]]],w,WH[k],{style,k:.72,q:ST}); })); C.archwins(X,[[GATE,0]],GW,GH,{cols:C.LIME,ring:[ST],glass:0,rw:.42,rd:.34,sill:0,fill:.26});
  C.chaine(X,[HS[0].z0+.4,HS[0].z1-.32],BASE+.1,HS[0].E-.7,{w:.8,h:.55,d:.24,q:ST}); C.cornice(X,HS[0].z0,HS[0].z1,HS[0].E-.04,{h:.7,d:.42,bs:.62,q:ST}); C.stringcourse(X,HS[0].z0,HS[1].z1,FLY[1],{h:.28,d:.3,q:ST});
  C.seamroof(RF.a); C.seamroof(RF.bay); C.roofframe({...RF.b,step:1.2,part:.55}); C.roofframe({...RF.c,step:1.2,part:.4}); [0,1,2].forEach(i=>C.roofframe({...rear(i),step:1.3,part:.6})); C.cloche((OX0+OX)/2,(OB[0]+OB[1])/2,TY,1.95,DH,{n:4,prof:'dome',mat:'slate',part:'frame',epi:0}); [-8.2,-5.0].forEach(s=>C.lucarne(RF.a,'x+',s,{t:.1,w:1.2,h:1.7,top:'gable',q:ST})); CHS.forEach((c,i)=>T.stack(i,12.4,null,i<2?{}:{pots:1}));
  scaffold(face('x',OX),OB[0]-.2,HS[2].z1,HS[2].E-1,.5); siteboard(9.6,-.4,0);
},

// 1: fronts ragged and black with pale stone frames round the holes, mansards burnt to rafters, stacks, gate and stoops standing
destroyed1(H){
  const {m,face,block,bb,mesh,shade,pick,rubble,scorch}=H, C=FR(H), RF=roofs, T=tools(H,C), {X,W}=T, L=[], q=()=>shade([176,168,150],.18), KD=['nbrick','ashlar',PB];
  scorch(XB-.5,XF+1.5,HS[0].z0-.5,HS[2].z1+.5); T.foot(1); T.stoops(.62); block(XB+.3,XF-.8,HS[0].z0+.3,HS[2].z1-.3,0,2.2,m.dark);
  const tp=[z=>10.8-Math.abs(z+7)*.8,z=>11.2-Math.abs(z-.4)*.8,z=>14.4-Math.abs(z-7.8)*.9]; W.forEach(([f,a,b,y0,y1,h,i],k)=>{ let hf; if(k<3) hf=tp[k]; else if(k<6) hf=s=>y1-1.2; else if(k<9) hf=s=>y1-2.6+Math.sin(s)*.8; else if(k===9) hf=x=>x<XM?5.6:12.6-Math.abs(x-3)*.6; else if(k===10) hf=x=>x<XM?3.4:10.6-Math.abs(x-3)*.5; else if(k===12) hf=x=>6.4; else if(k<16&&k>12) hf=s=>7.4; else if(k===16) hf=s=>12.4-(9.4-s)*.5; else if(k===17) hf=s=>12.0; else if(k===18) hf=s=>9.5; else return; C.brokenwall(f,a,b,hf,{kind:i===2?'nbrick':KD[i],...(i===2?{cols:C.burn(PB).concat(PB.map(c=>C.K(c,.6)))}:{}),holes:h,y0,rough:1.1,t:.45}); });
  [[-3.3,10.4],[3.3,12.6]].forEach(([z,t])=>{ C.brokenwall(face('z',z+.25),XB+.3,XF-.5,x=>x<XM?t*.5:t-Math.abs(x-.5)*.45,{kind:'nbrick',rough:.9}); C.brokenwall(C.flip(face('z',z-.25)),XB+.3,XF-.5,x=>x<XM?t*.5-.3:t-.4-Math.abs(x-.5)*.45,{kind:'nbrick',rough:.9}); }); CHS.forEach((c,i)=>T.stack(i,1.8,c[2]-(i===2?1.6:.8),{burnt:1}));
  C.brokenroof({...RF.a,y:RF.a.y-2.0,keep:.5,drop:5}); C.brokenroof({...RF.b,y:RF.b.y-1.7,h:4.6,h1:3.5,keep:.5,drop:6}); C.brokenroof({...RF.c,y:RF.c.y-2.4,keep:.45,drop:6,x1:OX0}); [0,1,2].forEach(i=>C.brokenroof({...rear(i,-1.2),keep:.45})); C.cloche((OX0+OX)/2,(OB[0]+OB[1])/2,TY-3.6,1.95,DH-.3,{n:4,prof:'dome',mat:'slate',part:'broken',epi:0}); [[OX0+.2,OB[0]+.2],[OX-.2,OB[0]+.2],[OX-.2,OB[1]-.2],[OX0+.2,OB[1]-.2]].forEach(([x,z])=>bb(L,x-.18,x+.18,9,TY-3.4,z-.18,z+.18,shade(pick(CHAR),.2)));
  const fr=(f,s,k,w)=>{ const y=YC[k],h=WH[k]; [-1,1].forEach(e=>f.bb(L,s+e*(w/2+.1)-.11,s+e*(w/2+.1)+.11,y-h/2,y+h/2,0,.36,q())); f.bb(L,s-w/2-.3,s+w/2+.3,y+h/2,y+h/2+.26,0,.46,q()); f.bb(L,s-w/2-.3,s+w/2+.3,y-h/2-.22,y-h/2,0,.44,q()); }; fr(X,-8.6,1,1.2); fr(T.A.f,-5.65,0,2.0); [-1.75,0,1.75].forEach(s=>fr(X,s,1,1.2)); fr(T.O.f,7.55,1,1.9); fr(T.O.f,7.55,2,1.9); fr(X,4.5,1,1.0); [4.3,1.2].forEach(s=>[1,2].forEach(k=>fr(T.EZ,s,k,1.15))); C.shutters(T.EZ,[[4.3,YC[1]]],1.15,WH[1],[72,82,84],{t:.24});
  C.quoins(XF,HS[2].z1,BASE+.1,9.8,1,1,{q:[166,158,140],h:.58,l:.75}); C.archwins(X,[[GATE,0]],GW,GH,{cols:C.burn(C.LIME),ring:[[166,158,140]],glass:0,rw:.42,rd:.34,sill:0,fill:.26}); bb(L,XF,XF+.95,FLY[1]-.1,FLY[1]+.16,-3.1,.9,shade([160,152,134],.08)); C.ironrail(face('x',XF+.85),-3.05,.3,FLY[1]+.16,{h:.95}); { const B=[]; for(let z=4;z<5.6;z+=.8) X.bb(B,z+.04,z+.76,9.2,9.46,.2,.36,[1,1,1]); X.bb(L,3.9,5.65,9.14,9.52,0,.22,[60,54,48]); mesh(B.map(e=>e[0]),m.team); }
  mesh(L); C.tilefall(XF+.2,XF+3.4,-3,1,16,'slate'); C.tilefall(XF+.6,XF+3.4,6,HS[2].z1,16,'slate'); rubble(XB+.4,XF-.6,HS[0].z0+.4,HS[2].z1-.4,4.6,250,{ember:.08}); rubble(XF+.2,XF+2.6,-7.6,-3.4,.9,20);
},

// 2: a low heap behind the three stoops, stumps of the stacks, slates and bent zinc
destroyed2(H){
  const {m,block,mesh,rubble,scorch}=H, C=FR(H), T=tools(H,C), {W}=T, HEAP={cols:[...C.burn(BR),...BR.map(q=>C.K(q,.66)),...C.LIME.map(q=>C.K(q,.72)),...PB.map(q=>C.K(q,.66)),[66,74,86],[56,50,46]]};
  scorch(XB-.5,XF+1.5,HS[0].z0-.5,HS[2].z1+.5); T.foot(1); T.stoops(.58,0); block(XB+.2,XF-.4,HS[0].z0+.2,HS[2].z1-.2,0,.8,m.dark); block(XF-.6,AX,AB[0],AB[1],0,BASE-.1,m.dark);
  W.forEach(([f,a,b,y0,y1,h,i],k)=>{ const t=k<3?[3.0,2.6,3.6][k]:k<6?2.2:k===9?3.4:k===10?2.9:0; if(t) C.brokenwall(f,a,b,s=>t+Math.sin(s*1.9)*.5,{kind:i===1?'ashlar':'nbrick',...(i===2?{cols:C.burn(PB)}:{}),holes:h.filter(q=>q[2]<t),y0,rough:.8}); }); HS.forEach(h=>block(XF-.65,XF-.05,h.z0+.1,h.z1-.1,0,h===HS[1]?.8:1.9,m.dark)); CHS.forEach((c,i)=>T.stack(i,0,[4.4,5.2,4.0][i],{burnt:2}));
  rubble(XB+.2,XF-.2,HS[0].z0+.2,HS[2].z1-.2,3.4,330,HEAP); HS.forEach(h=>rubble(XB+.2,XF-.4,h.z0,h.z1,2.4,110,HEAP)); C.tilefall(XB+.6,XF-.4,HS[0].z0+.6,HS[2].z1-.6,90,'slate',2.6);
}});
}
