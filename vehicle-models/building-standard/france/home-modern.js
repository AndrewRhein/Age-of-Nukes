// White modernist villa (fr-home-modern), 2 × 2 tiles: the French counterpart of the Modern House on the same plan.
// Kept: two stacked boxes turned across each other, the upper one reaching far out toward the sun over the terrace and the pool, the roof
// terrace on the lower box, solar panels, the slim stair tower as the tallest part.
// French: the "villa blanche" of the 1930s: smooth white walls, long ribbon windows, round white columns, a dark green recessed ground floor,
// a round stair tower, a curved wind screen on the roof, ship's rails in white tube, pale stone paving.
{
// ---------- shared by every state (metres) ----------
const GX0=-7, GX1=3, GZ0=-6, GZ1=6, GE=5.3;                              // ground-floor box
const UX0=-4.5, UX1=9.0, UZ0=-8.1, UZ1=.6, UE=10.4, PAR=.6;              // upper box, parapet
const TC=[-5.1,3.6], TR=1.95, TE=14.2, TN=20;                            // round stair tower
const DX1=9.3, DZ1=6.0, PZ0=1.7, PZ1=5.2, PX0=4.1, PX1=8.8;              // terrace edge, pool
const COLS=[[8.35,-7.5],[8.35,-3.75],[8.35,0],[5.3,-7.5],[5.3,0]], RY0=GE+1.45, RY1=GE+3.55;   // columns, ribbon windows
const SC=[.6,-3.9,2.7];                                                   // curved screen on the roof
const WHT=[[240,238,231],[232,230,222],[246,244,238],[226,224,216]], GRN=[[74,98,84],[66,90,77],[83,107,92],[60,82,71]], ROSE=[[226,178,158],[218,168,148],[232,188,168]], STONE=[[206,196,174],[196,186,163],[215,206,186]], BLK=[[176,172,162],[166,162,152],[186,182,172]], SUNQ=[222,166,52], ALU=[214,216,214], DK=[52,58,58];
const HG=[[-2.6,2.4,.4,GE-.6]], HF=[[GZ0+.6,GZ1-1.7,.4,GE-.6]], HD=[GZ1-1.45,GZ1-.35,0,3.1];
const RF=[UZ0+.5,UZ1-.5,RY0,RY1], RZ=[UX0+.5,UX1-.5,RY0,RY1];

const tools=(H,C)=>{ const {THREE,face,bb,bx,bg,mesh,shade,pick,glaze,m,at,cy,GEO,PI,add}=H,{flip}=C;
  const F={g:face('x',GX1),gz:face('z',GZ1),gb:flip(face('x',GX0)),gn:flip(face('z',GZ0)),u:face('x',UX1),uz:face('z',UZ1),ub:flip(face('x',UX0)),un:flip(face('z',UZ0))};
  const wh=(f,a,b,y0,y1,holes=[],cols=WHT)=>C.wall(f,a,b,y0,y1,cols,{holes,tw:1.35,th:1.05});
  // long window with slim frames, a white sill and lintel
  const ribbon=(f,a,b,y0,y1,{n,ny=2,warm=.12,q=DK,sill=1}={})=>{ const L=[]; n=n||Math.round((b-a)/1.15); glaze(f,a,b,y0,y1,n,ny,{warm,fr:0,d:.05}); for(let i=0;i<=n;i++) f.bb(L,a+(b-a)*i/n-.05,a+(b-a)*i/n+.05,y0,y1,0,i%2?.15:.2,q); for(let j=0;j<=ny;j++) f.bb(L,a,b,y0+(y1-y0)*j/ny-.05,y0+(y1-y0)*j/ny+.05,0,.16,q); if(sill) [[y0-.2,y0-.04,.36],[y1+.04,y1+.18,.3]].forEach(([p,r,d])=>{ for(let i=0;i<4;i++) f.bb(L,a-.1+(b-a+.2)*i/4,a-.1+(b-a+.2)*(i+.985)/4,p,r,0,d,WHT[2]); }); mesh(L); };
  const column=([x,z],y1=GE-.05,cols=WHT)=>{ const L=[],n=Math.max(1,Math.round(y1/1.1)); for(let i=0;i<n;i++) L.push([at(cy(.24,.24,y1/n-.015,14),x,y1*(i+.5)/n,z),shade(pick(cols),.06)]); mesh(L); };
  // curved wall of narrow white panels: centre, radius, from angle a to b
  const curve=(cx,cz,r,a,b,y0,y1,{cols=WHT,th=1.05,holes=[],d=.14,top}={})=>{ const L=[],n=Math.max(3,Math.round((b-a)*r/.62)),e=(b-a)/n,k=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/k,w=2*(r+d/2)*Math.tan(e/2)+.01; for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const t=a+(i+.5)*e,y=y0+j*h; if(top&&y+h*.6>top(t)) continue; if(holes.some(q=>t>q[0]&&t<q[1]&&y+h/2>q[2]&&y+h/2<q[3])) continue; L.push([at(GEO(w-.012,h-.02,d),cx+Math.cos(t)*r,y+h/2,cz+Math.sin(t)*r,0,PI/2-t,0),shade(pick(cols),.06)]); } mesh(L); };
  const ring=(cx,cz,r,y,h,w,q,mt,a=0,b=2*PI)=>{ const L=[],n=Math.max(4,Math.round((b-a)*r/.75)),e=(b-a)/n; for(let i=0;i<n;i++){ const t=a+(i+.5)*e; L.push([at(GEO(2*(r+w/2)*Math.tan(e/2)-(mt?.06:.01),h,w),cx+Math.cos(t)*r,y+h/2,cz+Math.sin(t)*r,0,PI/2-t,0),mt?[1,1,1]:shade(q,.05)]); } mt?mesh(L.map(o=>o[0]),mt):mesh(L); };
  const drum=(y1,mt=m.slab)=>add(cy(TR-.08,TR-.08,y1,TN),mt,TC[0],y1/2,TC[1]);
  // ship's rail: three white tubes on posts
  const tube=(a,b,y,q=ALU)=>{ const L=[],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/1.3)),p=(t,h)=>[a[0]+(b[0]-a[0])*t,y+h,a[1]+(b[1]-a[1])*t]; for(let i=0;i<=n;i++) L.push([bg(p(i/n,0),p(i/n,1.0),.05,.05,5),q]); [.35,.68,1.0].forEach(h=>L.push([bg(p(0,h),p(1,h),.045,.045,5),q])); mesh(L); };
  const pave=(cols=STONE)=>{ const L=[]; for(let x=GX1+.05;x<DX1-.1;x+=1.04) for(let z=UZ0+.1;z<DZ1-.05;z+=1.0) bb(L,x+.02,Math.min(DX1,x+1.04)-.02,0,.2,z+.02,Math.min(DZ1,z+1.0)-.02,shade(pick(cols),.09)); mesh(L); };
  // flat roof: pale gravel tiles in a parapet with a metal edge and the team strip
  const flat=(x0,x1,z0,z1,y,p,team=1)=>{ const L=[],G=[],B=[]; for(let x=x0+.3;x<x1-.3;x+=1.2) for(let z=z0+.3;z<z1-.3;z+=1.2) bb(G,x+.03,Math.min(x1-.3,x+1.2)-.03,y,y+.1,z+.03,Math.min(z1-.3,z+1.2)-.03,shade([172,168,158],.14)); mesh(G); [[x0+.02,x1-.02,z1-.3,z1-.02],[x1-.3,x1-.02,z0,z1],[x0,x1,z0+.02,z0+.3],[x0+.02,x0+.3,z0,z1]].forEach(([a,b,c,d])=>bx(a,b,y,y+p,c,d,m.slab)); [[x0-.08,x1+.08,z1-.38,z1+.08],[x1-.38,x1+.08,z0,z1],[x0-.08,x1+.08,z0-.08,z0+.38],[x0-.08,x0+.38,z0,z1]].forEach(([a,b,c,d])=>bb(L,a,b,y+p,y+p+.11,c,d,ALU)); mesh(L);
    if(team){ for(let z=z0;z<z1-.2;z+=.97) bb(B,x1+.12,x1+.2,y+p-.42,y+p-.18,z+.04,Math.min(z1,z+.97)-.04,[1,1,1]); for(let x=x0;x<x1-.2;x+=.97) bb(B,x+.04,Math.min(x1,x+.97)-.04,y+p-.42,y+p-.18,z1+.12,z1+.2,[1,1,1]); mesh(B.map(e=>e[0]),m.team); } };
  return {F,wh,ribbon,column,curve,ring,drum,tube,pave,flat}; };

registerBuilding({ id:'fr-home-modern', name:'French White Villa', role:'White modernist villa on round columns with ribbon windows and a roof terrace · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const {THREE,m,at,bb,bx,bg,shade,pick,face,mesh,block,bush,add,GEO,PI}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], Q=[], LT=[255,226,170];
  // ---------- ground floor: dark green panels and tall glass ----------
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); T.wh(F.g,GZ0,GZ1,.35,GE-.35,[...HF,HD],GRN); T.wh(F.gz,GX0,GX1,.35,GE-.35,HG,GRN); T.wh(F.gb,GZ0,GZ1,.35,GE-.35,[[-4,0,1.8,3.8]],GRN); T.wh(F.gn,GX0,GX1,.35,GE-.35,[[-5.6,-1.6,1.8,3.8]],GRN); [[F.g,GZ0,GZ1],[F.gz,GX0,GX1],[F.gb,GZ0,GZ1],[F.gn,GX0,GX1]].forEach(([f,a,b])=>{ T.wh(f,a,b,0,.35,f===F.g?[HD]:[],STONE); for(let i=0;i<8;i++) f.bb(L,a-.1+(b-a+.2)*i/8,a-.1+(b-a+.2)*(i+.985)/8,GE-.36,GE+.1,0,.26,shade(WHT[2],.05)); });
  T.ribbon(F.g,...HF[0],{n:7,ny:3,sill:0,warm:.16}); T.ribbon(F.gz,...HG[0],{n:5,ny:3,sill:0,warm:.16}); T.ribbon(F.gb,-4,0,1.8,3.8); T.ribbon(F.gn,-5.6,-1.6,1.8,3.8);
  { const [a,b,,h]=HD; F.g.bb(L,a,b,.05,h,.02,.12,SUNQ); for(let i=0;i<3;i++) F.g.bb(L,a+.12,b-.12,.3+i*.95,1.1+i*.95,.12,.18,shade(SUNQ,.1)); bb(L,GX1,GX1+1.7,h+.25,h+.42,a-.5,b+.45,WHT[2]); L.push([bg([GX1+1.5,.1,b+.25],[GX1+1.5,h+.3,b+.25],.07,.07,8),ALU]); bb(Q,GX1+.5,GX1+1.2,h+.18,h+.25,a+.2,b-.2,LT); bb(L,GX1,GX1+1.6,.18,.34,a-.3,b+.3,shade(STONE[2],.05)); }
  // ---------- upper box: white, ribbon windows round the corner, on round columns ----------
  bx(UX0,UX1,GE,UE,UZ0,UZ1,m.slab); [[F.u,UZ0,UZ1,[RF]],[F.uz,UX0,UX1,[RZ]],[F.un,UX0,UX1,[[UX0+1,UX1-1,RY0,RY1]]],[F.ub,UZ0,UZ1,[[-6.5,-2,RY0,RY1]]]].forEach(([f,a,b,h])=>T.wh(f,a,b,GE,UE+PAR,h)); T.ribbon(F.u,...RF,{n:7}); T.ribbon(F.uz,...RZ,{n:11}); T.ribbon(F.un,UX0+1,UX1-1,RY0,RY1); T.ribbon(F.ub,-6.5,-2,RY0,RY1); COLS.forEach(p=>T.column(p));
  { const S=[],D=[]; for(let x=GX1+.1;x<UX1-.2;x+=1.18) for(let z=UZ0+.1;z<UZ1-.2;z+=1.22) bb(S,x+.02,Math.min(UX1-.05,x+1.16),GE-.1,GE,z+.02,Math.min(UZ1-.05,z+1.2),shade(WHT[1],.07)); [[4.6,-5.6],[4.6,-1.8],[7,-5.6],[7,-1.8]].forEach(([x,z])=>bb(D,x-.25,x+.25,GE-.15,GE-.1,z-.25,z+.25,LT)); mesh(S); mesh(D,m.sign); }
  T.flat(UX0,UX1,UZ0,UZ1,UE,PAR);
  // roof: curved wind screen in pale rose, solar cells
  T.curve(...SC,PI*.35,PI*1.75,UE+.1,UE+2.7,{cols:ROSE,d:.24}); T.ring(SC[0],SC[1],SC[2],UE+2.7,.14,.4,WHT[2],null,PI*.35,PI*1.75); { const S=[],K=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++){ const x=4.1+i*1.5,z=UZ0+1.0+j*2.3; bb(K,x,x+1.4,UE+.1,UE+.35,z+.1,z+.25,ALU); bb(K,x,x+1.4,UE+.1,UE+.75,z+1.6,z+1.75,ALU); for(let a=0;a<3;a++) for(let b=0;b<2;b++) S.push([at(GEO(.44,.07,.8),x+.24+a*.46,UE+.42+(b?.28:0),z+.5+b*.85,-.3,0,0),shade([40,54,76],.4)]); } mesh(K); mesh(S,m.pane); }
  // ---------- round stair tower with a winding band of windows ----------
  { T.drum(TE); const hs=[[PI*.02,PI*.62,GE+1.6,GE+2.7],[-PI*.18,PI*.42,GE+4.9,GE+6.0],[PI*.32,PI*.78,1.6,2.8]]; T.curve(TC[0],TC[1],TR,PI/2-.02,PI,0,GE,{holes:hs}); T.curve(TC[0],TC[1],TR,-PI,PI,GE,TE,{holes:hs}); const G=[],K=[]; hs.forEach(([a,b,y0,y1])=>{ const n=Math.max(2,Math.round((b-a)*TR/.62)); for(let i=0;i<n;i++){ const t=a+(b-a)*(i+.5)/n; G.push([at(GEO(.54,y1-y0-.1,.08),TC[0]+Math.cos(t)*(TR-.02),(y0+y1)/2,TC[1]+Math.sin(t)*(TR-.02),0,PI/2-t,0),shade(pick(H.R()<.25?H.WARM:H.GLASS),.35)]); K.push([at(GEO(.06,y1-y0,.2),TC[0]+Math.cos(a+(b-a)*i/n)*TR,(y0+y1)/2,TC[1]+Math.sin(a+(b-a)*i/n)*TR,0,PI/2-a-(b-a)*i/n,0),DK]); } [y0-.12,y1].forEach(y=>T.ring(TC[0],TC[1],TR+.08,y,.12,.24,WHT[2],null,a,b)); }); mesh(G,m.pane); mesh(K);
    T.ring(TC[0],TC[1],TR-.02,TE,.14,.44,ALU); T.ring(TC[0],TC[1],TR+.1,TE-.75,.24,.1,0,m.team); H.add(H.cy(TR-.2,TR-.2,.1,TN),m.deck,TC[0],TE,TC[1]); L.push([bg([TC[0]-.5,TE,TC[1]],[TC[0]-.5,TE+1.5,TC[1]],.05,.04,5),ALU]); bb(L,TC[0]-.2,TC[0]+.7,TE,TE+.5,TC[1]-.5,TC[1]+.4,[186,188,184]); }
  // ---------- roof terrace: stone tiles, ship's rail, planters, a striped awning ----------
  { const D=[]; for(let x=GX0+.1;x<GX1-.1;x+=.98) for(let z=UZ1;z<GZ1-.1;z+=.98){ if(Math.hypot(x+.5-TC[0],z+.5-TC[1])<TR-.3) continue; bb(D,x+.02,Math.min(GX1,x+.96),GE,GE+.08,z+.02,Math.min(GZ1,z+.96),shade(pick(STONE),.08)); } for(let z=GZ0+.1;z<UZ1-.1;z+=.98) for(let x=GX0+.1;x<UX0-.2;x+=.98) bb(D,x+.02,Math.min(UX0,x+.96),GE,GE+.08,z+.02,Math.min(UZ1,z+.96),shade(pick(STONE),.08)); mesh(D); T.tube([TC[0]+1.9,GZ1-.12],[GX1-.12,GZ1-.12],GE+.08); T.tube([GX1-.12,GZ1-.12],[GX1-.12,UZ1+.25],GE+.08); T.tube([GX0+.12,GZ0+.12],[UX0,GZ0+.12],GE+.08); T.tube([GX0+.12,GZ0+.12],[GX0+.12,TC[1]-1.6],GE+.08);
    [[-1.4,GZ1-.85],[1.2,GZ1-.85]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,GE+.05,GE+.6,z-.33,z+.33,shade(WHT[2],.05)); const S=[]; bush(S,x,GE+.5,z,1.2,.7,.3,7); mesh(S,m.leaf); }); }
  // ---------- terrace of pale stone and the pool under the box ----------
  { T.pave(); bx(PX0,PX1,0,.24,PZ0,PZ1,m.dark); add(new THREE.BoxGeometry(PX1-PX0-.4,.06,PZ1-PZ0-.4).translate((PX0+PX1)/2,.27,(PZ0+PZ1)/2),m.signG); const E=[]; for(let i=0;i<6;i++){ const w=(PX1-PX0+.6)/6,x=PX0-.3+i*w; [[PZ0-.3,PZ0+.05],[PZ1-.05,PZ1+.3]].forEach(([a,b])=>bb(E,x+.01,x+w-.01,.2,.36,a,b,shade(WHT[2],.05))); } for(let i=0;i<4;i++){ const w=(PZ1-PZ0)/4,z=PZ0+i*w; [[PX0-.3,PX0+.05],[PX1-.05,PX1+.3]].forEach(([a,b])=>bb(E,a,b,.2,.36,z+.01,z+w-.01,shade(WHT[2],.05))); } mesh(E); [2.3,2.9].forEach(z=>{ L.push([bg([PX1-.1,.3,z],[PX1-.1,1.0,z],.04,.04,5),ALU],[bg([PX1-.1,1.0,z],[PX1-.5,.85,z],.04,.04,5),ALU]); });
    [[DX1-.3,UZ0+.4],[DX1-.3,DZ1-.3]].forEach(([x,z])=>{ bb(L,x-.09,x+.09,0,.85,z-.09,z+.09,DK); bb(Q,x-.13,x+.13,.85,1.05,z-.13,z+.13,LT); }); const S=[]; for(let z=GZ0+.4;z<GZ1-2;z+=.8) bush(S,GX0-.45,0,z,.35,.8,.3,2); mesh(S,m.leaf); H.tufts([[GX1+1,GZ1+.3],[GX1+1.8,GZ1+.3],[GX1+2.6,GZ1+.3]]); }
  mesh(L); mesh(Q,m.sign);
},

// 1: slab, first courses of block, column starters, the round foot of the tower, pallets
build1(H){
  const {m,bb,bx,bg,shade,pick,mesh,block,siteboard,PI}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], o={cols:BLK,len:1.1,h:.46};
  block(GX0,GX1,GZ0,GZ1,0,.4,m.slab); [[F.g,GZ0,GZ1,.9,HF.concat([HD])],[F.gz,GX0,GX1,1.36,HG],[F.gb,GZ0,GZ1,1.8,[]],[F.gn,GX0,GX1,1.8,[]]].forEach(([f,a,b,h,hs])=>C.brick(f,a,b,0,h,{...o,holes:hs})); [[GX0,GX0+.4,GZ0,GZ1,1.75],[GX0,GX1,GZ0,GZ0+.4,1.75],[GX0,-2.6,GZ1-.4,GZ1,1.3],[2.4,GX1,GZ1-.4,GZ1,1.3],[GX1-.4,GX1,4.3,4.55,.85],[GX1-.4,GX1,GZ0,GZ0+.6,.85]].forEach(([a,b,c,d,h])=>block(a+.02,b-.02,c+.02,d-.02,.1,h,m.dark)); T.curve(TC[0],TC[1],TR-.1,-PI,PI,.2,2.6,{cols:BLK,th:.46,d:.22});
  block(GX1,DX1,UZ0,UZ1,0,.12,m.slab); COLS.forEach(p=>{ block(p[0]-.55,p[0]+.55,p[1]-.5,p[1]+.5,0,.35,m.slab); for(let i=0;i<6;i++){ const a=i/6*2*PI; L.push([bg([p[0]+Math.cos(a)*.17,.3,p[1]+Math.sin(a)*.17],[p[0]+Math.cos(a)*.17,1.9,p[1]+Math.sin(a)*.17],.03,.03,4),[128,84,62]]); } }); [[6.8,2.6,BLK],[6.8,4.6,BLK]].forEach(([x,z,q])=>{ bb(L,x-1,x+1,0,.16,z-.7,z+.7,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-.95+i*.64,x-.35+i*.64,.16+k*.32,.46+k*.32,z-.66+j*.67,z-.02+j*.67,shade(pick(q),.12)); });
  mesh(L); siteboard(DX1-.6,-1.9,0);
},

// 2: concrete frame of both boxes on their round columns, block infill below, red props, the tower climbing in rings
build2(H){
  const {m,bb,bx,shade,pick,mesh,block,siteboard,scaffold,PI,bg}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], o={cols:BLK,len:1.1,h:.46}, q=()=>shade(pick(BLK),.08);
  bx(GX0+.3,GX1-.3,0,GE-.4,GZ0+.3,GZ1-.3,m.dark); [[F.g,GZ0,GZ1,HF.concat([HD])],[F.gz,GX0,GX1,HG],[F.gb,GZ0,GZ1,[]],[F.gn,GX0,GX1,[]]].forEach(([f,a,b,h])=>C.brick(f,a,b,0,GE-.4,{...o,holes:h}));
  const slabs=(x0,x1,z0,z1,y)=>{ for(let x=x0;x<x1-.1;x+=1.35) for(let z=z0;z<z1-.1;z+=2.9) bb(L,x+.01,Math.min(x1,x+1.34),y-.35,y,z+.01,Math.min(z1,z+2.89),q()); }; slabs(GX0,GX1,GZ0,GZ1,GE); slabs(GX1,UX1,UZ0,UZ1,GE); slabs(UX0,GX1,UZ0,GZ0,GE); COLS.forEach(p=>T.column(p,GE-.35,BLK)); [[6.8,-5.6],[6.8,-1.9],[4.2,-3.7]].forEach(([x,z])=>{ bb(L,x-.08,x+.08,.1,GE-.35,z-.08,z+.08,[186,74,48]); bb(L,x-.28,x+.28,0,.12,z-.28,z+.28,[186,74,48]); }); block(GX1,DX1,UZ0,UZ1,0,.12,m.slab);
  const xs=[UX0+.25,UX0+3.5,3.2,5.9,UX1-.25]; xs.forEach(x=>[UZ0+.25,(UZ0+UZ1)/2,UZ1-.25].forEach(z=>bb(L,x-.2,x+.2,GE,UE,z-.2,z+.2,q()))); [UZ0+.25,(UZ0+UZ1)/2,UZ1-.25].forEach(z=>bb(L,UX0,UX1,UE-.4,UE,z-.18,z+.18,q())); xs.forEach(x=>bb(L,x-.18,x+.18,UE-.4,UE,UZ0,UZ1,q())); slabs(UX0,1,UZ0,UZ1,UE+.3); [[F.uz,UX0,UX0+6],[F.ub,UZ0,UZ1],[F.un,UX0,UX1]].forEach(([f,a,b])=>C.brick(f,a,b,GE,RY0,{...o,d0:-.3})); C.brick(F.u,UZ0,UZ1,GE,GE+.9,{...o,d0:-.3});
  T.drum(9.2,m.dark); T.curve(TC[0],TC[1],TR-.05,-PI,PI,GE,9.6,{cols:BLK,th:.46,d:.2,top:t=>9.7-Math.abs(t)*.35}); T.curve(TC[0],TC[1],TR-.05,PI/2-.02,PI,0,GE,{cols:BLK,th:.46,d:.2}); for(let i=0;i<8;i++){ const a=i/8*2*PI,x=TC[0]+Math.cos(a)*1.7,z=TC[1]+Math.sin(a)*1.7; L.push([bg([x,8.6,z],[x,11.4,z],.06,.06,4),[128,84,62]]); }
  mesh(L); scaffold(H.face('z',GZ1),GX0,-3.0,8.6,-.05); siteboard(DX1-.6,3.4,0);
},

// 3: white render on two sides, ribbon windows going in, bare block toward the viewer, the tower half rendered
build3(H){
  const {m,bb,bx,shade,pick,mesh,block,siteboard,scaffold,PI,face}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], o={cols:BLK,len:1.1,h:.46};
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); T.wh(F.g,GZ0,GZ1,0,GE,[...HF,HD],GRN); C.brick(F.gz,GX0,GX1,0,GE,{...o,holes:HG}); T.wh(F.gb,GZ0,GZ1,0,GE,[],GRN); T.wh(F.gn,GX0,GX1,0,GE,[],GRN); T.ribbon(F.g,...HF[0],{n:7,ny:3,sill:0}); F.gz.bx(...HG[0],0,.05,m.black); F.g.bx(...HD,0,.05,m.black);
  bx(UX0,UX1,GE,UE,UZ0,UZ1,m.slab); T.wh(F.u,UZ0,UZ1,GE,UE+PAR,[RF]); C.brick(F.uz,UX0,UX1,GE,UE+PAR,{...o,holes:[RZ]}); T.wh(F.un,UX0,UX1,GE,UE+PAR); T.wh(F.ub,UZ0,UZ1,GE,UE+PAR); T.ribbon(F.u,...RF,{n:7}); F.uz.bx(...RZ,0,.05,m.black); COLS.forEach(p=>T.column(p)); T.flat(UX0,UX1,UZ0,UZ1,UE,PAR,0); T.curve(...SC,PI*.35,PI*1.75,UE+.1,UE+2.7,{cols:BLK,th:.46,d:.24,top:t=>UE+1.3+Math.sin(t*2)*.9});
  T.drum(TE-1.2); T.curve(TC[0],TC[1],TR,-PI,PI,GE,11.6); T.curve(TC[0],TC[1],TR,PI/2-.02,PI,0,GE); T.curve(TC[0],TC[1],TR-.04,-PI,PI,11.6,TE-1,{cols:BLK,th:.46}); { const G=[]; [[.02,.62,GE+1.6,GE+2.7],[-.18,.42,GE+4.9,GE+6]].forEach(([a,b,y0,y1])=>{ for(let i=0;i<7;i++){ const t=PI*(a+(b-a)*(i+.5)/7); G.push([H.at(H.GEO(.56,y1-y0,.16),TC[0]+Math.cos(t)*(TR+.02),(y0+y1)/2,TC[1]+Math.sin(t)*(TR+.02),0,PI/2-t,0),[14,14,14]]); } }); mesh(G); }
  for(let x=GX0+2.8;x<GX1-.1;x+=1.05) bb(L,x+.02,x+1.03,GE,GE+.08,UZ1,GZ1,shade(pick(BLK),.1)); block(GX1,DX1,UZ0,UZ1,0,.12,m.slab); for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,4.4+i*.5,4.86+i*.5,.12+k*.22,.32+k*.22,3,4.2,shade(pick(STONE),.12));
  mesh(L); scaffold(F.uz,GX1+.4,UX1,UE-.6,.3); siteboard(DX1-.6,3.6,0);
},

// burnt out: the front half of the white box snapped off its columns and lies on the terrace, the round tower stands with a ragged top
destroyed1(H){
  const {m,bb,bx,mesh,rubble,scorch,add,at,GEO,shade,pick,block,PI}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], SW=WHT.map(q=>C.K(q,.62)).concat(BLK.map(q=>C.K(q,.5))), o={kind:WHT,rough:1.1,keep:.75};
  scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,GZ0,GZ1,0,.5,m.dark); T.pave(STONE.map(q=>C.K(q,.6)));
  C.brokenwall(F.g,GZ0,GZ1,s=>s<.7?GE-.3:3.6-(s-1)*.3,{...o,kind:GRN,holes:[...HF,HD]}); C.brokenwall(F.gz,GX0,GX1,s=>s<-3?GE:3.9-(s+3)*.3,{...o,kind:GRN,holes:HG}); C.brokenwall(F.gb,GZ0,GZ1,s=>GE,{...o,kind:GRN}); C.brokenwall(F.gn,GX0,GX1,s=>GE,{...o,kind:GRN}); bb(L,GX0,GX1-.2,GE-.35,GE,GZ0,UZ1+.4,[92,88,84]); { const q=()=>shade([70,74,72],.2); for(let i=0;i<=5;i++) F.gz.bb(L,-2.6+i-.06,-2.6+i+.06,.4,i%2?2.4:3.4,-.05,.16,q()); for(let i=0;i<=6;i++) F.g.bb(L,GZ0+.6+i*1.35-.06,GZ0+.6+i*1.35+.06,.4,i<4?4.6:2.6,-.05,.16,q()); }
  const h=s=>UE+.2-Math.max(0,s+1)*.5; bx(UX0+.1,GX1-.4,GE-.3,GE+.1,UZ0,UZ1,m.dark); C.brokenwall(F.uz,UX0,GX1,h,{...o,y0:GE,holes:[[UX0+.5,GX1-.8,RY0,RY1]]}); C.brokenwall(F.un,UX0,GX1,h,{...o,y0:GE}); C.brokenwall(F.ub,UZ0,UZ1,s=>UE-.4,{...o,y0:GE}); for(let i=0;i<5;i++) F.uz.bb(L,UX0+.5+i*1.15-.05,UX0+.5+i*1.15+.05,RY0,RY1,-.05,.16,[66,70,68]); for(let x=UX0+.2;x<-1;x+=1.3) bb(L,x,x+1.26,UE-.35,UE,UZ0+.2,-3.4+(x+4)*.4,shade([120,116,108],.12)); T.curve(...SC.map((v,i)=>i===0?v-2.2:v),PI*.7,PI*1.3,UE,UE+2.2,{cols:ROSE.map(q=>C.K(q,.6)),d:.24,top:t=>UE+1.9+Math.sin(t*3)*.6});
  { const g=H.group(GX1,GE-.1,0),len=UX1-GX1; g.rotation.z=-.72; const P=[],mk=(x0,x1,y0,y1,z0,z1,q)=>P.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]); for(let x=0;x<len-.1;x+=1.32) for(let z=UZ0;z<UZ1-.1;z+=2.9) mk(x+.02,Math.min(len,x+1.3),-.35,0,z+.01,Math.min(UZ1,z+2.88),shade([124,120,112],.12)); for(const z of [UZ0,UZ1-.3]) for(let j=0;j<4;j++) for(let x=(j%2)*.6;x<len-.8;x+=1.25){ if(j>1.2+Math.abs(Math.sin(x*1.4+z))*2.2) continue; mk(x,x+1.23,j*.9,j*.9+.87,z,z+.3,shade(pick(SW.slice(0,4)),.14)); } for(let z=UZ0;z<UZ1-.3;z+=1.25) mk(len-.3,len,0,.9+(Math.sin(z*3)>.2?.6:0),z+.01,Math.min(UZ1,z+1.23),shade(pick(SW),.15)); add(H.merge(P),m.any,0,0,0,g); }
  T.column(COLS[0],2.0,SW.slice(0,4)); T.column(COLS[2],1.4,SW.slice(0,4)); T.column(COLS[3],2.6,SW.slice(0,4));
  { const y=t=>12.6-Math.cos(t-.6)*1.4+Math.sin(t*3)*.5; T.drum(10.6,m.dark); const hs=[[PI*.02,PI*.62,GE+1.6,GE+2.7],[-PI*.18,PI*.42,GE+4.9,GE+6.0]]; T.curve(TC[0],TC[1],TR,-PI,PI,GE,TE,{cols:SW,top:y,holes:hs,d:.2}); T.curve(TC[0],TC[1],TR,PI/2-.02,PI,0,GE,{cols:SW,d:.2}); T.ring(TC[0],TC[1],TR+.14,9.0,.24,.1,0,m.team,-.2,1.2); }
  mesh(L); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,130,{ember:.08}); rubble(PX0,PX1,PZ0,PZ1,.9,30,{cols:SW});
},

// low heap of white render, block and bent frames, the round tower stump, the fallen floor slab tilted on the terrace
destroyed2(H){
  const {m,bb,bx,mesh,rubble,scorch,add,GEO,block,at,shade,PI}=H, C=FR(H), T=tools(H,C), {F}=T, SW=WHT.map(q=>C.K(q,.62)).concat(BLK.map(q=>C.K(q,.5))), o={kind:WHT,rough:.8}, HEAP={cols:[...SW,...WHT.map(q=>C.K(q,.78)),...GRN.map(q=>C.K(q,.8)),[56,50,46]]};
  scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,GZ0,GZ1,0,.5,m.dark); T.pave(STONE.map(q=>C.K(q,.58))); C.brokenwall(F.gb,GZ0,GZ1,s=>2.3,{...o,kind:GRN}); C.brokenwall(F.gn,GX0,GX1,s=>2.5-Math.abs(s)*.1,{...o,kind:GRN}); C.brokenwall(F.gz,-3,GX1,s=>1.6,{...o,kind:GRN}); C.brokenwall(F.g,GZ0,GZ1,s=>1.3,{...o,kind:GRN}); T.drum(2.4,m.dark); T.curve(TC[0],TC[1],TR,-PI,PI,0,4.4,{cols:SW,d:.2,th:.9,top:t=>3.6+Math.sin(t*2)*.8});
  { const g=H.group(GX1+.3,0,0),P=[]; g.rotation.z=-.13; for(let x=0;x<UX1-GX1-1;x+=1.32) for(let z=UZ0+.5;z<UZ1-.6;z+=2.6) P.push([at(GEO(1.28,.35,2.56),x+.66,1.05,z+1.28),shade([122,118,110],.12)]); add(H.merge(P),m.any,0,0,0,g); } T.column(COLS[0],1.7,SW.slice(0,4)); T.column(COLS[2],1.1,SW.slice(0,4));
  rubble(GX0+.2,GX1+1.4,GZ0+.2,GZ1-.2,2.8,300,HEAP); rubble(GX1,UX1,UZ0+.4,UZ1,1.7,130,HEAP);
}});
}
