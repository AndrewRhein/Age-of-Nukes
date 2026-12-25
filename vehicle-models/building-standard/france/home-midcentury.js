// Villa of the 1960s (fr-home-midcentury), 2 × 2 tiles: the French counterpart of the Mid-Century Modern House on the same plan.
// Kept: the long, low, spread-out plan under a butterfly roof, the glass wall with its clerestory, the great stone chimney slab cutting through
// the roof, the pierced screen before the entry, the flat-roofed bedroom wing, the open carport on slim posts.
// French: cream render, a wide standing-seam zinc roof with a white edge, golden rubble-stone chimney, mustard louvred shutters and door,
// a white "claustra" screen, V-shaped white posts, a striped canvas awning over the bedroom windows.
{
// ---------- shared by every state (metres) ----------
const X0=-6, X1=4, Z0=-8, Z1=4, FL=.45, ZC=-2, YV=4.7, KR=.34, OV=1.1;      // main block, floor, valley line and height, roof slope, overhang
const WX0=-6, WX1=-1.2, WZ1=11, WE=4.3, WR=4.75;                             // bedroom wing: outer eave, top
const CX1=4.6, CY=3.65, CP=[5.0,7.9,10.6];                                    // carport: front edge, roof underside, posts
const SX=[-2.2,6.9], SZ=[-6.75,-5.65], ST=9.7;                               // chimney slab
const BS=[X1+.9,X1+1.15,1.2,4.1], BSH=2.85, DOOR=2.6, GL=[-5.3,.7];          // screen, door, glass wall
const roofY=z=>YV+Math.abs(z-ZC)*KR, xa=X0-OV, xb=X1+OV, zA=Z0-OV, zB=Z1+OV;
const CREMA=[[240,222,184],[232,213,174],[246,229,194]], RUB=[[196,170,124],[178,152,108],[210,186,142],[164,138,98],[188,166,128]], ZN=[[122,131,137],[114,123,130],[131,140,146],[108,117,123]], WH=[240,238,230], OCRE=[208,152,44], RAWB=[[176,170,160],[166,160,150],[186,180,170]], CHAR=[[44,38,34],[58,48,42],[36,32,30]], FLOOR=[[196,188,172],[184,176,160],[206,199,184]];
const R0={mat:'zinc',cols:ZN,kind:'lean',tw:.72,th:3,s:.55,trim:WH,band:0,snow:0};
const roofs={ a:{...R0,A:[xa,YV+.12,ZC],B:[xb,YV+.12,ZC],C:[xb,roofY(zB)+.12,zB],D:[xa,roofY(zB)+.12,zB]}, b:{...R0,A:[xb,YV+.12,ZC],B:[xa,YV+.12,ZC],C:[xa,roofY(zA)+.12,zA],D:[xb,roofY(zA)+.12,zA]},
  wing:{...R0,A:[WX0-.6,WE,Z1+.1],B:[WX0-.6,WE,WZ1+.55],C:[WX1+.1,WR,WZ1+.55],D:[WX1+.1,WR,Z1+.1]}, can:{...R0,A:[CX1+.35,CY+.35,WZ1+.55],B:[CX1+.35,CY+.35,Z1+.15],C:[WX1,CY+.62,Z1+.15],D:[WX1,CY+.62,WZ1+.55]} };
const BK=[-5.6,.4,FL+.05,3.7], RB=[WX0+.6,WX1-.6,2.0,3.5], RS=[5.2,9.9,2.4,3.5];   // back glass, wing windows
const wtop=x=>WE+(x-WX0+.6)*(WR-WE)/(WX1-WX0+.7)-.12;

const tools=(H,C)=>{ const {face,bb,bx,bg,mesh,shade,pick,glaze,m,extrude,root,PI}=H,{flip}=C, F={x:face('x',X1),b:flip(face('x',X0)),z:face('z',Z1),n:flip(face('z',Z0)),wz:face('z',WZ1),wb:flip(face('x',WX0)),ws:face('x',WX1)};
  const slot=[SZ[0]-.05,SZ[1]+.05,0,20];
  const W=[[F.x,Z0,Z1,9,[[GL[0],GL[1],FL,3.75],[DOOR-.62,DOOR+.98,FL,3.2],[GL[0],Z1-.3,3.92,9],slot],z=>roofY(z)-.05],[F.b,Z0,Z1,9,[BK,[1.8,3.2,1.6,3.5]],z=>roofY(z)-.05],[F.n,X0,X1,9,[[-5,-2.5,2.4,4.3]],()=>roofY(Z0)-.05],[F.z,X0,X1,9,[[1.0,3.0,FL,3.0]],()=>roofY(Z1)-.05],[F.wz,WX0,WX1,9,[RB],wtop],[F.wb,Z1,WZ1,WE-.05,[RS],null],[F.ws,Z1,WZ1,WR-.1,[[7.2,8.3,FL,2.9]],null]];
  const render=(i,cols=CREMA,o={})=>{ const [f,a,b,y,h,top]=W[i]; C.wall(f,a,b,FL,y,cols,{holes:h,top,tw:1.45,th:1.1,...o}); };
  const body=(mt,k=0)=>{ const g=extrude([[Z0,0],[Z1,0],[Z1,roofY(Z1)-k],[ZC,YV-k],[Z0,roofY(Z0)-k]],X1-X0-.06,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; bx(WX0+.03,WX1-.03,0,WE-.1-k,Z1,WZ1-.03,mt); };
  const floor=(cols=FLOOR)=>{ bx(X0-.3,CX1+.3,0,FL-.05,Z0-.3,WZ1+.3,m.slab); const L=[]; for(let z=Z0-.3;z<WZ1+.2;z+=1.45) for(let x=X0-.3;x<CX1+.2;x+=1.52) bb(L,x+.02,Math.min(CX1+.3,x+1.52)-.02,FL-.06,FL,z+.02,Math.min(WZ1+.3,z+1.45)-.02,shade(pick(cols),.09)); mesh(L); };
  // white-framed glass; one wide mustard louvred shutter
  const baie=(f,a,b,y0,y1,n,o={})=>{ const L=[]; glaze(f,a,b,y0,y1,n,o.ny||2,{warm:.14,fr:0,d:.05,...o}); for(let i=0;i<=n;i++) f.bb(L,a+(b-a)*i/n-.06,a+(b-a)*i/n+.06,y0,y1,0,.2,WH); [y0,y1].forEach(y=>f.bb(L,a-.08,b+.08,y-.08,y+.08,0,.26,WH)); mesh(L); };
  const volet=(f,a,b,y0,y1,q=OCRE,d=.2)=>{ const L=[],n=Math.round((y1-y0)/.26); f.bb(L,a,b,y0,y1,d,d+.12,C.K(q,.66)); [[a,a+.1],[b-.1,b]].forEach(([p,r])=>f.bb(L,p,r,y0,y1,d,d+.24,q)); [y0,(y0+y1)/2-.06,y1-.12].forEach(y=>f.bb(L,a,b,y,y+.12,d,d+.24,q)); for(let i=0;i<n;i++) f.bb(L,a+.1,b-.1,y0+(y1-y0)*(i+.2)/n,y0+(y1-y0)*(i+.78)/n,d+.1,d+.2,shade(q,.12)); mesh(L); };
  // rubble-stone slab with a stepped top
  const slab=(h=99,o={})=>{ const [a,b]=SX,[z0,z1]=SZ,t0=Math.min(h,ST),t1=Math.min(h,ST-1.9),c={cols:RUB,len:.95,h:.44,gap:.07,v:.26,d1:.2,...o}; bx(a+.02,X1+.5,0,t0,z0+.02,z1-.02,m.dark); bx(X1+.4,b-.02,0,t1,z0+.02,z1-.02,m.dark); [face('z',z1),flip(face('z',z0))].forEach(f=>{ C.brick(f,a,X1+.5,0,t0,c); C.brick(f,X1+.5,b,0,t1,c); }); C.brick(face('x',b),z0,z1,0,t1,c); if(t0-t1>.3) C.brick(face('x',X1+.5),z0,z1,t1,t0,c); C.brick(flip(face('x',a)),z0,z1,0,t0,c); if(h>90){ const L=[]; for(let i=0;i<5;i++){ const s=(X1+.7-a)/5; bb(L,a-.12+i*s+.01,a-.12+(i+1)*s,ST,ST+.22,z0-.14,z1+.14,shade(WH,.05)); } [0,1].forEach(i=>bb(L,X1+.58+i*1.2,X1+1.77+i*1.2,ST-1.9,ST-1.68,z0-.14,z1+.14,shade(WH,.05))); mesh(L); } };
  const posts=(q=WH)=>{ const L=[]; CP.forEach(z=>{ bb(L,CX1-.28,CX1+.2,FL-.02,FL+.12,z-.25,z+.25,shade(RAWB[0],.1)); [-1,1].forEach(e=>L.push([bg([CX1-.05,FL+.05,z+e*.06],[CX1-.05,CY+.05,z+e*.62],.085,.085,6),shade(q,.05)])); }); bb(L,CX1-.2,CX1+.12,CY,CY+.24,Z1+.2,WZ1+.4,shade(q,.05)); for(let z=Z1+.7;z<WZ1+.4;z+=1.35) bb(L,WX1,CX1-.1,CY+.05,CY+.22,z-.07,z+.07,shade(q,.05)); mesh(L); };
  // white edge of the butterfly and of the flat roofs, with the team strip
  const edge=(team=1)=>{ const L=[],B=[]; [xa,xb].forEach(x=>[[zA,ZC],[ZC,zB]].forEach(([p,r])=>{ for(let k=0;k<5;k++){ const s=p+(r-p)*k/5,t=p+(r-p)*(k+.985)/5; C.beam(L,[x,roofY(s)-.02,s],[x,roofY(t)-.02,t],.18,.5,shade(WH,.04)); if(team&&x>0) C.beam(B,[x+.12,roofY(s)-.06,s],[x+.12,roofY(t)-.06,t],.09,.17,[1,1,1]); } })); [zA,zB].forEach(z=>{ for(let k=0;k<7;k++) bb(L,xa+(xb-xa)*k/7,xa+(xb-xa)*(k+.985)/7,roofY(z)-.27,roofY(z)+.26,z-.1,z+.1,shade(WH,.04)); });
    for(let k=0;k<5;k++) bb(L,CX1+.32,CX1+.52,CY+.05,CY+.5,Z1+.1+k*1.5,Z1+.1+(k+.985)*1.5,shade(WH,.04)); for(let k=0;k<4;k++){ bb(L,WX1+k*1.55,WX1+(k+.985)*1.55,CY+.08,CY+.62-k*.05,WZ1+.5,WZ1+.7,shade(WH,.04)); bb(L,WX0-.6+k*1.33,WX0-.6+(k+.985)*1.33,WE-.2+k*.11,WE+.25+k*.11,WZ1+.5,WZ1+.7,shade(WH,.04)); } if(team){ for(let z=Z1+.2;z<WZ1+.3;z+=.95) bb(B,CX1+.52,CX1+.6,CY+.18,CY+.38,z,z+.9,[1,1,1]); for(let x=WX0-.4;x<WX1-.6;x+=.95) bb(B,x,x+.9,WE,WE+.2,WZ1+.7,WZ1+.78,[1,1,1]); mesh(B.map(e=>e[0]),m.team); } mesh(L); };
  const claustra=(q=WH,h=BSH)=>{ const [x0,x1,z0,z1]=BS,L=[],n=Math.round((z1-z0)/.48),k=Math.max(1,Math.round((h-FL-.2)/.48)),e=(z1-z0)/n,g=(h-FL-.2)/k,f=face('x',x1); bb(L,x0-.08,x1+.08,FL-.05,FL+.2,z0-.08,z1+.08,shade(q,.06)); bb(L,x0-.1,x1+.1,h,h+.15,z0-.1,z1+.1,shade(q,.05)); for(let i=0;i<=n;i++) bb(L,x0,x1,FL+.2,h,z0+i*e-.05,z0+i*e+.05,shade(q,.08)); for(let j=0;j<=k;j++) bb(L,x0,x1,FL+.2+j*g-.045,FL+.2+j*g+.045,z0,z1,shade(q,.08)); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const s=z0+i*e,y=FL+.2+j*g; f.bar(L,[s,y+((i+j)%2?0:g)],[s+e,y+((i+j)%2?g:0)],.09,-.02,shade(q,.08)); } mesh(L); };
  return {F,W,render,body,floor,baie,volet,slab,posts,edge,claustra}; };

registerBuilding({ id:'fr-home-midcentury', name:'French Sixties Villa', role:'Low cream villa with a zinc butterfly roof, golden stone chimney and carport · 2 × 2 tiles', dist:52, ty:3.8, seed:98,

build(H){
  const {m,face,bb,bx,bg,mesh,shade,pick,glaze,bush,at,GEO}=H, C=FR(H), RF=roofs, T=tools(H,C), {F}=T, L=[], Q=[];
  T.floor(); T.body(m.dark,.15);
  // ---------- street front: glass wall with mustard shutters, clerestory following the roof ----------
  for(let i=0;i<7;i++) T.render(i); T.baie(F.x,GL[0],GL[1],FL+.08,3.72,5,{warm:.18}); T.volet(F.x,GL[0]+.05,GL[0]+1.2,FL+.1,3.65); T.volet(F.x,GL[1]-1.2,GL[1]-.05,FL+.1,3.65); F.x.bb(L,GL[0]-.1,Z1,3.74,3.92,0,.32,WH);
  for(let z=GL[0];z<Z1-.35;z+=1.0){ const z1=Math.min(Z1-.3,z+1.0),t=Math.min(roofY(z),roofY(z1))-.3; if(t-3.95>.3) glaze(F.x,z+.05,z1-.05,3.95,t,1,1,{warm:.12,fr:0,d:.03}); F.x.bb(L,z-.06,z+.06,3.92,roofY(z)-.2,0,.18,WH); }
  F.x.bb(L,DOOR-.6,DOOR+.6,FL,3.2,.02,.14,OCRE); for(let i=0;i<4;i++) F.x.bb(L,DOOR-.45,DOOR+.45,FL+.25+i*.65,FL+.75+i*.65,.14,.2,shade(OCRE,.1)); glaze(F.x,DOOR+.66,DOOR+.95,FL+.05,3.2,1,3,{fr:0,d:.03,warm:.4}); F.x.bb(L,DOOR-.72,DOOR+1.05,3.2,3.34,0,.24,WH); F.x.bb(Q,DOOR-1.2,DOOR-.9,2.4,2.8,.05,.25,[255,222,150]);
  T.baie(F.b,BK[0],BK[1],BK[2],BK[3],5); T.volet(F.b,-5.5,-4.4,BK[2],3.65); T.volet(F.b,-.75,.35,BK[2],3.65); T.baie(F.b,1.8,3.2,1.6,3.5,1); T.baie(F.n,-5,-2.5,2.4,4.3,2); T.baie(F.z,1.0,3.0,FL+.05,3.0,2); T.baie(F.wz,RB[0],RB[1],RB[2],RB[3],3,{warm:.3}); T.baie(F.wb,RS[0],RS[1],RS[2],RS[3],4); F.ws.bb(L,7.2,8.3,FL,2.9,.02,.14,OCRE); F.ws.bb(L,7.1,8.4,2.9,3.04,0,.2,WH);
  // ---------- zinc butterfly roof, white edge, team strip ----------
  C.seamroof(RF.a); C.seamroof(RF.b); C.seamroof(RF.wing); C.seamroof(RF.can); T.edge(); for(let z=Z0+.7;z<Z1;z+=1.5){ if(z>SZ[0]-.5&&z<SZ[1]+.5) continue; [[X1-.1,xb-.15],[xa+.15,X0+.1]].forEach(([a,b])=>bb(L,a,b,roofY(z)-.62,roofY(z)-.2,z-.1,z+.1,shade(WH,.06))); }
  { const S=[]; [2.0].forEach(z=>{ bb(L,-1.7,.3,roofY(z)+.05,roofY(z)+.5,z-.75,z+.75,WH); [0,1].forEach(i=>S.push([at(GEO(.88,.08,1.25),-1.18+i*.95,roofY(z)+.53,z,-KR*.95,0,0),shade([86,132,144],.2)])); }); mesh(S,m.pane); L.push([bg([-3.8,roofY(-.6),-.6],[-3.8,roofY(-.6)+1.2,-.6],.13,.13,8),C.ZQ]); bb(L,xb-.05,xb+.35,YV-.25,YV+.05,ZC-.3,ZC+.3,C.ZQ); L.push([bg([xb+.15,YV-.2,ZC],[xb+.15,.05,ZC],.07,.07,6),C.ZQ]); }
  // ---------- golden rubble chimney with clay pots ----------
  T.slab(); { const P=[]; for(let i=0;i<4;i++) P.push([at(H.cy(.16,.2,.8,8),-1.5+i*.62,ST+.6,-6.2),shade(C.POT[i%3],.12)]); mesh(P); const B=[]; for(let x=SX[0]+.2;x<X1+.2;x+=.95) face('z',SZ[1]).bb(B,x,x+.9,ST-.62,ST-.38,.18,.28,[1,1,1]); mesh(B.map(e=>e[0]),m.team); }
  // ---------- claustra screen, planter with geraniums, V posts, striped awning ----------
  T.claustra(); T.posts(); bb(L,X1+.3,X1+1.25,FL-.05,FL+.6,GL[0]+.3,GL[0]+3.4,shade(CREMA[2],.05)); bb(L,X1+.26,X1+1.29,FL+.6,FL+.72,GL[0]+.26,GL[0]+3.44,WH); { const S=[],G=[]; for(let z=GL[0]+.7;z<GL[0]+3.2;z+=.6){ bush(S,X1+.78,FL+.6,z,.35,.45,.3,3); for(let i=0;i<4;i++) G.push([at(GEO(.24,.2,.24),X1+.78+H.J(.4),FL+1.05+H.R()*.25,z+H.J(.35),H.R()*3,H.R()*3,0),shade([206,70,58],.2)]); } mesh(S,m.leaf); mesh(G); }
  C.awning(F.wz,RB[0]-.25,RB[1]+.25,3.95,{d:1.0,q:OCRE,drop:.55}); bb(Q,CX1-1.4,CX1-.5,CY-.04,CY+.03,7.6,8.2,[255,222,150]);
  C.cheminee(-4.2,8.4,WE,WE+1.7,{w:.8,d:.8,cols:RUB,pots:1}); mesh(L); mesh(Q,m.sign);
},

// 1: floor slab, first courses of concrete block, the foot of the stone slab, block, stone and zinc on site
build1(H){
  const {m,bb,bx,mesh,shade,pick,siteboard}=H, C=FR(H), T=tools(H,C), L=[], o={cols:RAWB,len:1.0,h:.42};
  T.floor(RAWB); T.slab(2.3); T.W.forEach(([f,a,b,,h],i)=>{ if(i===3) return; const t=FL+[.84,1.68,1.68,0,1.26,1.68,1.26][i]; C.brick(f,a,b,FL,t,{...o,holes:h}); }); [[X0,X0+.35,BK[1],Z1,1.6],[X0,X0+.35,Z0,BK[0],1.6],[X0,SX[0],Z0,Z0+.35,1.6],[X1-.35,X1,Z0,SZ[0],.8],[X1-.35,X1,GL[1],DOOR-.62,.8],[WX0,WX0+.35,Z1,WZ1,1.6],[WX0,WX1,WZ1-.35,WZ1,1.2],[WX1-.35,WX1,Z1,7.2,1.2],[WX1-.35,WX1,8.3,WZ1,1.2]].forEach(([a,b,c,d,y])=>bx(a+.02,b-.02,0,FL+y,c+.02,d-.02,m.dark));
  CP.forEach(z=>bb(L,CX1-.3,CX1+.2,FL-.05,FL+.35,z-.28,z+.28,shade(RAWB[0],.1))); [[1.0,5.4,RAWB],[1.0,7.8,RUB]].forEach(([x,z,c])=>{ bb(L,x-.9,x+.9,FL,FL+.14,z-.7,z+.7,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-.86+i*.58,x-.31+i*.58,FL+.14+k*.3,FL+.42+k*.3,z-.66+j*.67,z-.02+j*.67,shade(pick(c),.14)); }); for(let k=0;k<6;k++) bb(L,2.5,3.9,FL+k*.09,FL+k*.09+.07,8.4,10.6,shade(pick(ZN),.12)); for(let x=X0+1;x<X1-1;x+=1.7) for(let z=Z0+1.4;z<Z1;z+=2.2) if(z>SZ[1]+.6) bb(L,x-.05,x+.05,FL,FL+.9,z-.05,z+.05,[150,84,58]);
  mesh(L); siteboard(5.9,-1.8,0);
},

// 2: block walls, white steel beams and bare rafters of the butterfly, the stone slab climbing, carport frame
build2(H){
  const {m,bb,bx,mesh,shade,pick,siteboard,scaffold,face}=H, C=FR(H), RF=roofs, T=tools(H,C), L=[], o={cols:RAWB,len:1.0,h:.42};
  T.floor(RAWB); T.slab(7.4); T.W.forEach(([f,a,b,,h,top],i)=>{ const hs=i===0?[[GL[0],GL[1],FL,9],[DOOR-.62,DOOR+.98,FL,3.2],[SZ[0]-.05,SZ[1]+.05,0,20]]:h; C.brick(f,a,b,FL,i<4?3.8:3.4,{...o,holes:hs}); });
  [[X0+.02,X0+.35,BK[1],Z1],[X0+.02,X0+.35,Z0,BK[0]],[X0,SX[0],Z0+.02,Z0+.35],[X1-.35,X1-.02,Z0,SZ[0]],[X1-.35,X1-.02,GL[1],DOOR-.62],[X1-.35,X1-.02,DOOR+1,Z1],[X0,1,Z1-.35,Z1-.02],[WX1-.35,WX1-.02,Z1,7.2],[WX1-.35,WX1-.02,8.3,WZ1]].forEach(([a,b,c,d])=>bx(a,b,0,3.38,c+.02,d-.02,m.dark)); bx(WX0+.02,WX0+.35,0,2.0,Z1,WZ1,m.dark); bx(WX0,WX1,0,1.95,WZ1-.35,WZ1-.02,m.dark);
  const st=[150,84,58]; [X0+.2,(X0+X1)/2,X1-.2].forEach(x=>{ [Z0+.2,ZC,Z1-.2].forEach(z=>bb(L,x-.12,x+.12,FL,roofY(z)-.1,z-.12,z+.12,st)); [[Z0,ZC],[ZC,Z1]].forEach(([p,r])=>C.beam(L,[x,roofY(p)-.2,p],[x,roofY(r)-.2,r],.22,.36,st)); }); [WX0+.2,WX1-.2].forEach(x=>[Z1+.4,WZ1-.2].forEach(z=>bb(L,x-.1,x+.1,3.0,WE,z-.1,z+.1,shade(C.WOOD[0],.1))));
  Object.values(RF).forEach(r=>C.roofframe({...r,step:1.1})); T.posts(st); for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,.2+i*.43,.6+i*.43,FL+k*.3,FL+.28+k*.3,6,7.2,shade(pick(RAWB),.14));
  mesh(L); scaffold(face('z',SZ[1]),X1+.3,SX[1],6.4,.2); siteboard(5.9,-1.8,0);
},

// 3: render on the main block, bare block on the wing, zinc half laid, glass in without shutters, no screen yet
build3(H){
  const {m,bb,bx,face,mesh,shade,pick,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), {F}=T, L=[], o={cols:RAWB,len:1.0,h:.42};
  T.floor(); T.body(m.dark,.15); [0,1,2,3].forEach(i=>T.render(i)); [4,5,6].forEach(i=>{ const [f,a,b,y,h,top]=T.W[i]; C.brick(f,a,b,FL,Math.min(y,WR),{...o,holes:h,top}); h.forEach(q=>f.bx(...q,0,.05,m.black)); }); T.baie(F.x,GL[0],GL[1],FL+.08,3.72,5); T.baie(F.b,...BK,5); F.x.bx(DOOR-.6,DOOR+.95,FL,3.2,0,.05,m.black); F.z.bx(1,3,FL,3,0,.05,m.black); F.x.bb(L,GL[0]-.1,Z1,3.74,3.92,0,.32,WH); for(let z=GL[0];z<Z1-.35;z+=1.0){ const z1=Math.min(Z1-.3,z+1),t=Math.min(roofY(z),roofY(z1))-.3; if(t>4.2) F.x.bx(z+.05,z1-.05,3.95,t,0,.04,m.black); F.x.bb(L,z-.06,z+.06,3.92,roofY(z)-.2,0,.18,WH); }
  C.seamroof(RF.b); C.roofframe({...RF.a,step:1.1,part:.45}); C.roofframe({...RF.wing,step:1.1}); C.roofframe({...RF.can,step:1.1}); T.posts(); T.slab(8.9);
  { const B=BS; bb(L,B[0]-.08,B[1]+.08,FL-.05,FL+.2,B[2]-.08,B[3]+.08,shade(WH,.06)); } for(let k=0;k<5;k++) bb(L,5.0,5.7,FL+k*.3,FL+.28+k*.3,2,3.6,shade(WH,.08));
  mesh(L); scaffold(F.wz,WX0,WX1,WE-.6,0); siteboard(6.4,-1.8,0);
},

// burnt out: sooty render with block showing, the butterfly broken at its valley, the stone slab standing, the carport down on one post
destroyed1(H){
  const {m,bb,bx,bg,mesh,shade,pick,face,rubble,scorch}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[];
  scorch(X0-.5,CX1+1,Z0-.5,WZ1+.5); T.floor([[112,108,102],[92,88,83],[128,124,117]]); T.slab(99,{cols:RUB.map(q=>C.K(q,.66))}); bx(X0+.3,X1-.6,0,1.0,Z0+.3,Z1-.3,m.dark); bx(WX0+.3,WX1-.3,0,.9,Z1,WZ1-.3,m.dark);
  const tops=[s=>s<-6?6.0:s<.8?0:4.2-(s-.8)*.3,s=>5.0+Math.sin(s*1.2)*.7,s=>6.2-Math.abs(s+3)*.3,s=>4.6-Math.abs(s+2)*.25,s=>3.9-Math.abs(s+4)*.3,s=>2.9+Math.sin(s)*.4,s=>3.4-Math.abs(s-5)*.25]; W.forEach(([f,a,b,,h],i)=>C.brokenwall(f,a,b,tops[i],{kind:CREMA,rough:.9,y0:FL,keep:.8,holes:h.filter(q=>q[3]<5)}));
  { const q=()=>shade([172,168,158],.15); for(let i=0;i<=5;i++){ const s=GL[0]+i*1.2; F.x.bb(L,s-.08,s+.08,FL,i%2?2.4:3.74,-.05,.15,q()); } F.x.bb(L,GL[0],-1.6,3.7,3.9,-.05,.26,q()); [RB[0],RB[1],-3.6].forEach(s=>F.wz.bb(L,s-.08,s+.08,RB[2]-.05,RB[3],-.05,.22,q())); F.wz.bb(L,RB[0]-.1,RB[1]+.1,RB[2]-.15,RB[2],-.05,.28,q()); T.volet(F.x,GL[0]+.05,GL[0]+1.2,FL+.1,3.5,[132,98,44]); }
  const lean=(A,B,X,D,k=.6)=>C.brokenroof({...R0,A,B,C:X,D,keep:k,drop:2}); lean([xa+.4,2.1,ZC],[xb-.3,2.4,ZC],[xb-.3,5.2,zB-.5],[xa+.4,5.0,zB-.5],.72); lean([xb-.3,2.2,ZC-.3],[xa+.4,2.4,ZC-.3],[xa+.4,6.2,zA+.6],[xb-.3,6.2,zA+.6],.62); lean([WX0-.3,WE-.8,Z1+.2],[WX0-.3,WE-.8,WZ1+.3],[WX1,WR-1.0,WZ1+.3],[WX1,WR-1.0,Z1+.2],.5); lean([CX1+.2,.9,WZ1+.2],[CX1+.2,1.1,Z1+.5],[WX1,CY-.4,Z1+.5],[WX1,CY-.4,WZ1+.2],.72);
  [X0+.3,X1-.3].forEach(x=>[Z0+.4,Z1-.4].forEach(z=>bb(L,x-.13,x+.13,FL-.1,roofY(z)-1.6,z-.13,z+.13,shade(pick(CHAR),.2)))); [-1,1].forEach(e=>L.push([bg([CX1-.05,FL,CP[2]+e*.06],[CX1-.05,CY-.1,CP[2]+e*.62],.085,.085,6),[160,156,146]])); T.claustra([166,161,150],1.7);
  { const B=[]; for(let x=SX[0]+.2;x<.6;x+=.95) face('z',SZ[1]).bb(B,x,x+.9,ST-.62,ST-.38,.18,.28,[1,1,1]); mesh(B.map(e=>e[0]),m.team); }
  mesh(L); rubble(X0+.4,X1-.4,Z0+.4,Z1-.4,2.2,150,{ember:.08}); rubble(WX0+.3,WX1-.3,Z1,WZ1-.3,1.6,60,{ember:.06}); C.sheetfall(X1+.2,CX1+.8,-5,.8,7,ZN);
},

// low heap of block, cream render and bent zinc, the stump of the stone slab, post feet
destroyed2(H){
  const {m,bb,bx,bg,mesh,shade,pick,rubble,scorch}=H, C=FR(H), T=tools(H,C), {W}=T, L=[], HEAP={cols:[...C.burn(RAWB),...CREMA.map(q=>C.K(q,.72)),...ZN.map(q=>C.K(q,.75)),[56,50,46],...RUB.map(q=>C.K(q,.7))]};
  scorch(X0-.5,CX1+1,Z0-.5,WZ1+.5); T.floor([[104,100,94],[86,82,77],[120,116,109]]); T.slab(2.6,{cols:RUB.map(q=>C.K(q,.62))}); const t=[1.2,1.7,2.0,0,1.5,1.4,0]; W.forEach(([f,a,b,,h],i)=>{ if(t[i]) C.brokenwall(f,a,b,s=>FL+t[i]+Math.sin(s*1.7)*.3,{kind:CREMA,rough:.7,y0:FL,keep:.75,holes:h.filter(q=>q[2]<t[i])}); });
  CP.forEach(z=>bb(L,CX1-.3,CX1+.2,FL-.05,FL+.3,z-.28,z+.28,[120,115,106])); L.push([bg([CX1-.4,.6,5.6],[1.4,.62,7.4],.09,.09,6),[150,146,136]],[bg([CX1-.2,.6,8.2],[2.4,.62,9.6],.09,.09,6),[150,146,136]]);
  mesh(L); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.4,300,HEAP); rubble(WX0+.2,CX1-.4,Z1,WZ1-.2,1.4,150,HEAP); C.sheetfall(X0+.6,X1+1,Z0+.6,WZ1-1,30,ZN,1.5);
}});
}
