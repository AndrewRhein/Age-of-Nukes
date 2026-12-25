// Chinese power plant (cn-power), 4 × 4 tiles: the same plan as `power`. Kept: two cooling towers, the chimney between them, turbine hall
// with louvred lantern and the yellow bolt, tall boiler house with an open steel top, flue duct, transformer yard with its gantry.
// Chinese: a curved grey-green sheet roof on the hall, white panels with red window frames, a tiled eave round the boiler house roof and a
// pavilion roof on the stair tower, a red gate with its own eave, a small tiled gatehouse, 电厂 board, red and white chimney bands.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const TA=[-11,-12.2], TB=[11,-12.2], T0=4.2, TT=36, TN=32, TROWS=18, RW=5.6, YW=26, TBB=17.3;   // towers: centres, shell foot and top, panels round, rows, waist
const tr=y=>RW*Math.sqrt(1+((y-YW)/TBB)**2), R0=tr(T0);                                         // shell radius at a height
const HX0=-12, HX1=9, HZ0=3, HZ1=15, HE=18, HR=3.6;                                              // turbine hall: box, eaves, roof rise
const BX0=-22, BX1=-12, BZ0=-1, BZ1=15, BH=23, BT=31;                                          // boiler house: clad up to BH, open steel to BT
const CX=0, CZ=-13.4, CH=50, CR=1.7, DUZ=1;                                                          // chimney
const YX0=11, YX1=22, YZ0=-1.5, YZ1=19, TRZ=13.2, TRX=[14.3,19.5];                              // transformer yard and the two transformers
const GS=5.0, GW=5.6, GD=3.0, GF=19.0, GHH=5.2;                                               // gatehouse: middle, width, depth, front line, wall height
const DZ=[4.4,8.4], DH=7.4;                                                                     // turbine hall door on +X

// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  boil:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:BT+.2,h:1.6,run:1.6,over:.9,flare:.2,lift:1.1,kind:'skirt',...g},
  stair:{x0:-21.4,x1:-17.8,z0:BZ1,z1:BZ1+3.2,y:BT+2.8,h:2.3,over:.85,flare:.2,lift:.7,kind:'hip',tw:.75,th:.75,...g},
  gate:{x0:GS-GW/2,x1:GS+GW/2,z0:GF-GD,z1:GF,y:GHH,h:1.7,over:.85,flare:.2,lift:.6,kind:'hipgable',ax:'x',tw:.75,th:.75,...g}}; };

// curved sheet roof running along x: a flat arc of lapped sheets, half width w, rise r. sides picks the halves that are covered; ribs draws the frame only
const AW=(HZ1-HZ0)/2+.6, SHEET=[[104,120,112],[94,110,102],[114,130,121],[86,102,95]], arcY=(c,w=AW,r=HR)=>{ const q=(w*w+r*r)/(2*r); return Math.sqrt(Math.max(0,q*q-c*c))-(q-r); };
function arcroof(H,x0,x1,zc,y,w,r,{n=10,tw=1.6,sides=[-1,1],ribs=0,cols=SHEET,fill=1}={}){
  const {m,mesh,at,GEO,bg,bx,shade,pick}=H, q=(w*w+r*r)/(2*r), a0=Math.asin(w/q), L=[], P=[...Array(n+1).keys()].map(k=>{ const c=q*Math.sin(-a0+2*a0*k/n); return [c,y+arcY(c,w,r)]; });
  if(ribs){ const nx=ribs; for(let i=0;i<=nx;i++){ const x=x0+(x1-x0)*i/nx; for(let k=0;k<n;k++) L.push([bg([x,P[k][1]-.15,zc+P[k][0]],[x,P[k+1][1]-.15,zc+P[k+1][0]],.16,.16,4),shade(pick(cols),.2)]); } for(let k=0;k<=n;k+=2) L.push([bg([x0,P[k][1],zc+P[k][0]],[x1,P[k][1],zc+P[k][0]],.1,.1,4),shade(pick(cols),.2)]); mesh(L); return; }
  for(let k=0;k<n;k++){ const [c0,y0]=P[k],[c1,y1]=P[k+1]; if(!sides.includes(Math.sign(c0+c1)||1)) continue; const l=Math.hypot(c1-c0,y1-y0), nx=Math.round((x1-x0)/tw), e=(x1-x0)/nx; if(fill) bx(x0+.25,x1-.25,y-.25,Math.min(y0,y1)-.04,zc+c0,zc+c1,m.black);
    for(let i=0;i<nx;i++){ L.push([at(GEO(e-.09,.15,l+.12),x0+(i+.5)*e,(y0+y1)/2+.06,zc+(c0+c1)/2,-Math.atan2(y1-y0,c1-c0),0,0),shade(pick(cols),.28)]); L.push([at(GEO(.12,.3,l+.1),x0+i*e,(y0+y1)/2+.08,zc+(c0+c1)/2,-Math.atan2(y1-y0,c1-c0),0,0),shade(cols[2],.15)]); } }
  mesh(L,m.sheetX2); }

// one cooling tower: rows of lapped panels in and out, V legs, basin. rows/hf limit how much stands; burnt uses scorched colours
function tower(H,cx,cz,{rows=TROWS,hf=null,burnt=0,band=1,rim=1,legs=1,form=0,core=1,water=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,BURNT}=H, n=TN, dh=(TT-T0)/TROWS, L=[], I=[], C=burnt?BURNT:[[214,209,195],[206,201,187],[222,217,204],[202,197,183],[210,205,192]], RING=[[122,146,130],[112,136,121],[131,154,139]];
  for(let j=0;j<rows;j++){ const ya=T0+j*dh, yb=ya+dh, ra=tr(ya), rb=tr(yb), rm=(ra+rb)/2, a=Math.atan2(rb-ra,dh), len=Math.hypot(dh,rb-ra);
    for(let i=0;i<n;i++){ if(hf&&j>=hf(i)) continue; const t=(i+(j%2)/2)/n*2*PI, put=(w,h,d,r,q,A)=>{ const g=GEO(w,h,d); g.rotateX(a); g.rotateY(t); g.translate(cx+Math.sin(t)*r,(ya+yb)/2,cz+Math.cos(t)*r); A.push([g,q]); };
      put(2*rm*Math.tan(PI/n)-.07,len-.08,.3,rm,shade(pick(!burnt&&(j===TROWS-5||j===TROWS-4)?RING:C),.08),L); put(2*(rm-.42)*Math.tan(PI/n)+.04,len+.02,.2,rm-.42,shade(burnt?[52,50,48]:[112,112,108],.2),I); } }
  if(L.length){ mesh(L); mesh(I); }
  // legs, ring beam, basin with water, dark inside
  if(legs){ const G=[]; for(let i=0;i<n;i++){ const t=i/n*2*PI, s=PI/n, P=k=>[cx+Math.sin(k)*(R0+.1),.9,cz+Math.cos(k)*(R0+.1)], Tp=[cx+Math.sin(t)*R0,T0,cz+Math.cos(t)*R0]; G.push([bg(P(t-s),Tp,.24,.24,5),burnt?[80,76,72]:[176,174,168]],[bg(P(t+s),Tp,.24,.24,5),burnt?[80,76,72]:[176,174,168]]); }
    for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; G.push([at(GEO(2*R0*Math.tan(PI/n)+.05,.5,.7),cx+Math.sin(t)*R0,T0-.05,cz+Math.cos(t)*R0,0,t,0),burnt?[70,66,62]:[162,160,154]]); } mesh(G);
    if(core) add(cy(R0-.9,R0-.9,T0-1,24),m.black,cx,(T0+1)/2,cz); }
  { const B=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI; B.push([at(GEO(2*(R0+.9)*Math.tan(PI/40)-.06,1.1,.5),cx+Math.sin(t)*(R0+.9),.55,cz+Math.cos(t)*(R0+.9),0,t,0),shade(pick([[170,168,162],[184,182,176],[156,155,150]]),.1)]); } if(water||burnt) B.push([at(cy(R0+.7,R0+.7,.8,40),cx,.4,cz),burnt?[40,40,38]:[54,86,94]]); else { B.push([at(cy(R0+.7,R0+.7,.5,40),cx,.25,cz),[60,60,58]]); for(let a=-R0;a<R0;a+=2.3) for(let b=-R0;b<R0;b+=1.5) if(Math.hypot(a+1.15,b+.75)<R0) B.push([at(GEO(2.2,.3,1.4),cx+a+1.15,.6,cz+b+.75),shade(pick([[170,168,162],[184,182,176],[156,155,150],[192,190,183]]),.1)]); } mesh(B); }
  // fill deck seen from above through the top
  if(rows>=TROWS-2&&!burnt){ const F=[]; F.push([at(cy(R0-1,R0-1,.2,24),cx,T0+.2,cz),[78,82,80]]); for(let k=-3;k<=3;k++){ F.push([at(GEO(.2,.25,2*(R0-1.4)*Math.cos(Math.asin(Math.abs(k)/4.2))),cx+k*2,T0+.4,cz),[60,62,60]]); } mesh(F); }
  if(rows>=TROWS&&rim){ const top=tr(TT), Rm=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; Rm.push([at(GEO(2*(top+.1)*Math.tan(PI/n)+.04,.5,.55),cx+Math.sin(t)*(top+.05),TT+.25,cz+Math.cos(t)*(top+.05),0,t,0),shade([222,222,216],.08)]); } mesh(Rm);
    const Q=[]; [0,PI/2,PI,1.5*PI].forEach(t=>Q.push([at(GEO(.5,.4,.5),cx+Math.sin(t)*(top+.05),TT+.7,cz+Math.cos(t)*(top+.05)),[255,70,40]])); const g=H.group(0,0,0); g.name='beacon'; H.add(H.merge(Q),m.sign,0,0,0,g); }
  if(band&&rows>=TROWS-1){ const y=TT-2.6, r=tr(y)+.2, T=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; T.push(at(GEO(2*r*Math.tan(PI/n)-.12,.55,.16),cx+Math.sin(t)*r,y,cz+Math.cos(t)*r,0,t,0)); } add(H.merge(T),m.team); }
  // climbing formwork: a yellow work ring and a dark shutter band round the top course
  if(form){ const y=T0+rows*dh, r=tr(y), F=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; F.push([at(GEO(2*(r+.9)*Math.tan(PI/n),.14,1.2),cx+Math.sin(t)*(r+.7),y-.4,cz+Math.cos(t)*(r+.7),0,t,0),[196,150,92]],[at(GEO(2*(r+.3)*Math.tan(PI/n),1.6,.14),cx+Math.sin(t)*(r+.25),y+.6,cz+Math.cos(t)*(r+.25),0,t,0),[60,64,66]],[at(GEO(2*(r+1.3)*Math.tan(PI/n),.12,.1),cx+Math.sin(t)*(r+1.3),y+.6,cz+Math.cos(t)*(r+1.3),0,t,0),[224,170,40]]); } mesh(F); }
}

registerBuilding({ id:'cn-power', name:'Chinese Power Plant', role:'Makes power, factories work faster · 4 × 4 tiles', dist:122, ty:19, seed:83,
// in the game the red aviation lights round the chimney top and the two tower rims flash: on for a second, off for a second.
anim:{ frames:8, fps:4, run(root,t){ root.traverse(o=>{ if(o.name==='beacon') o.visible=t<.5; }); } },

build(H){
  const CK=CN(H), RF=roofs(CK), RD=CK.RED[0], CONC=CK.GREYBRICK, skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{cols:CK.GREYSHEET,...o});
  const {STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,pipe,stack,lattice,YEL,tufts,merge}=H, white={tw:1.6,th:1.4,cols:CK.WHITEPANEL,mt:m.any};
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), panels={tw:1.25,th:.62,cols:CONC,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], L=[], Q=[];
  tower(H,...TA); tower(H,...TB);

  // ---------- turbine hall: tall glazed bays, curved sheet roof with a louvred lantern, bolt sign on the sun end ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), zc=(HZ0+HZ1)/2, hw=(HZ1-HZ0)/2;
    block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); const bays=[-10.6,-5.4,-.2,5].map(s=>[s,s+3.6,4.2,14.6]);
    skin(FZ,HX0+.1,HX1-.1,.05,2.2,panels); skin(FZ,HX0+.1,HX1-.1,2.25,HE-.1,{...white,holes:bays}); bays.forEach(([a,b,c,d])=>{ glaze(FZ,a,b,c,d,3,8,{warm:.16,fr:0}); for(let i=0;i<=3;i++) FZ.bb(L,a+i*1.2-.13,a+i*1.2+.13,c-.1,d+.1,.05,.4,shade(RD,.12)); for(let y=c;y<=d+.01;y+=2.6) FZ.bb(L,a-.1,b+.1,y-.14,y+.14,.05,.42,shade(RD,.12)); FZ.bb(L,a-.1,b+.1,c-.45,c-.15,0,.6,W); });
    posts(FZ,[HX0+.3,-6.8,-1.6,3.6,HX1-.3],0,HE,.28,.5); trim(FZ,HX0,HX1,HE-.7,.55);
    const bolt=[zc-2.9,zc+2.9,13.1,18.0]; skin(FX,HZ0+.1,HZ1-.1,.05,2.2,{...panels,holes:[[DZ[0]-.8,DZ[1]+.8,0,DH+.7]]}); skin(FX,HZ0+.1,HZ1-.1,2.25,HE-.1,{...white,holes:[[DZ[0]-.8,DZ[1]+.8,0,DH+.7],bolt]});
    skin(FX,HZ0+.1,HZ1-.1,HE,HE+HR,{tw:.8,th:1.2,cols:CK.WHITEPANEL,mt:m.any,top:z=>HE-.3+arcY(Math.abs(z-zc)+.4)-.1}); for(let k=0;k<12;k++){ const c=k=>-AW+2*AW*k/12; FX.bar(L,[zc+c(k),HE-.35+arcY(c(k))],[zc+c(k+1),HE-.35+arcY(c(k+1))],.45,.55,RD); }
    shutter(FX,DZ[0],DZ[1],.1,DH,[176,182,184]); hazard(FX,DZ[0]-.6,DZ[0],0,DH+.1,0,.6,1); hazard(FX,DZ[1],DZ[1]+.6,0,DH+.1,0,.6,1); FX.bx(DZ[0]-.8,DZ[1]+.8,DH,DH+.6,0,.95,m.steel); trim(FX,HZ0,zc-3.3,HE-.7,.55); trim(FX,zc+3.3,HZ1,HE-.7,.55); posts(FX,[HZ0+.3,HZ1-.3],0,HE,.28,.5);
    // red gate: posts, painted beam, its own tiled eave; board 电厂 (power plant) over it
    CK.pillars([[HX1+1.1,DZ[0]-1.0],[HX1+1.1,DZ[1]+.95]],0,DH+1.0,.4); CK.painted(L,FX,DZ[0]-1.4,DZ[1]+1.3,DH+.1,DH+1.0,.7,1.4); CK.pent(FX,DZ[0]-1.7,DZ[1]+1.3,DH+1.0,2.0,{h:.85,cols:CK.GREEN_TILE,band:0,lift:.45}); CK.hsign(FX,zc,11.05,'电厂',{size:2.15});
    // bolt sign: dark board, yellow zigzag
    { const [a,b,y0,y1]=bolt, c=(a+b)/2, ym=(y0+y1)/2; FX.bx(a,b,y0,y1,.02,.28,m.black); FX.bb(L,a-.3,b+.3,y1,y1+.3,0,.45,W); FX.bb(L,a-.3,b+.3,y0-.3,y0,0,.45,W); FX.bb(L,a-.3,a,y0,y1,0,.45,W); FX.bb(L,b,b+.3,y0,y1,0,.45,W); const S=[]; FX.bar(S,[c+1.3,y1-.5],[c-.35,ym+.25],.85,.2,[244,196,44]); FX.bar(S,[c-.8,ym+.35],[c+.8,ym-.35],.75,.2,[244,196,44]); FX.bar(S,[c+.35,ym-.25],[c-1.3,y0+.5],.85,.2,[244,196,44]); S.forEach(e=>e[0].translate(.3,0,0)); mesh(S,m.sign); }
    skin(flip(face('z',HZ0)),HX0+.1,HX1-.1,.05,HE-.1,{});
    // roof: lapped sheets both sides of a low ridge, louvred lantern along it, gutters
    arcroof(H,HX0-.1,HX1+.3,zc,HE-.3,AW,HR); bx(HX0,HX1,HE-.2,HE,HZ0,HZ1,m.deck);
    { const y=HE+HR-.7, x0=HX0+1.5, x1=HX1-1.6; bx(x0,x1,y,y+1.9,zc-1.3,zc+1.3,m.clad); const F2=face('z',zc+1.3), F3=face('x',x1); const V=[]; for(let x=x0+.2;x<x1-.2;x+=.55) F2.bb(V,x,x+.4,y+.25,y+1.7,0,.25,shade([150,158,162],.15)); for(let z=zc-1.1;z<zc+1.1;z+=.55) F3.bb(V,z,z+.4,y+.25,y+1.7,0,.25,shade([150,158,162],.15)); mesh(V);
      arcroof(H,x0-.4,x1+.4,zc,y+1.85,2.0,.8,{n:5}); bb(L,x0-.4,x1+.4,y+1.75,y+1.9,zc-1.6,zc+1.6,DK); }
    bb(L,HX0-.4,HX1+.4,HE-.15,HE+.2,HZ1+.25,HZ1+.75,W); [HX0+.4,-3.6,HX1-.6].forEach(x=>pipe(L,[[x,HE,HZ1+.5],[x,.2,HZ1+.5]],.13,W));
    // rail track out of the door
    bx(HX1,YX0+1,0,.12,DZ[0]-.4,DZ[1]+.4,m.slab); [DZ[0]+.9,DZ[1]-.9].forEach(z=>bb(L,HX1,YX0+1,.12,.3,z-.08,z+.08,[90,94,96])); }

  // ---------- boiler house: grey-green sheet below, open steel top with the boiler drum, a tiled eave round its roof, glazed stair tower ----------
  { const FX=face('x',BX1), FZ=face('z',BZ1); block(BX0,BX1,BZ0,BZ1,0,BH,m.slab);
    skin(FZ,BX0+.1,BX1-.1,.05,2.2,panels); skin(FZ,BX0+.1,BX1-.1,2.25,BH-.1,{holes:[[BX0+1.4,BX1-1.4,13.2,16.6]]}); glaze(FZ,BX0+1.4,BX1-1.4,13.2,16.6,8,2,{warm:.2,fr:0});
    skin(FX,BZ0+.1,HZ0,HE-.5,BH-.1,{}); skin(FX,BZ0+.1,BZ1-.1,HE-.5,BH-.1,{holes:[[BZ0+1.2,HZ0-.2,19,21.6]]}); skin(FX,BZ0+.1,HZ0-.1,.05,HE,{}); skin(flip(face('x',BX0)),BZ0+.1,BZ1-.1,.05,BH-.1,{}); skin(flip(face('z',BZ0)),BX0+.1,BX1-.1,.05,BH-.1,{});
    posts(FZ,[BX0+.3,BX1-.3],0,BT,.3,.5); posts(FX,[BZ0+.3,BZ1-.3],HE,BT,.3,.5); FZ.bb(L,BX0,BX1,BH-.9,BH-.4,0,.3,RD); FX.bb(L,BZ0,BZ1,BH-.9,BH-.4,0,.3,RD); for(let i=0;i<=4;i++) FZ.bb(L,BX0+1.4+i*1.8-.13,BX0+1.4+i*1.8+.13,13.1,16.7,.05,.38,shade(RD,.12)); FZ.bb(L,BX0+1.3,BX1-1.3,16.5,16.8,0,.45,RD); FZ.bb(L,BX0+1.3,BX1-1.3,12.95,13.2,0,.5,W);
    bx(BX0,BX1,BH-.2,BH+.2,BZ0,BZ1,m.deck);
    // open steel: columns, floor beams, braces; drum, headers and pipes inside
    { const S=[], cols=[[BX0+.3,BZ0+.3],[BX1-.3,BZ0+.3],[BX0+.3,BZ1-.3],[BX1-.3,BZ1-.3],[(BX0+BX1)/2,BZ1-.3],[BX1-.3,(BZ0+BZ1)/2],[BX0+.3,(BZ0+BZ1)/2],[(BX0+BX1)/2,BZ0+.3]];
      cols.forEach(([x,z])=>bb(S,x-.25,x+.25,BH,BT,z-.25,z+.25,STEEL[1])); [BH+3.9,BT-.3].forEach(y=>{ bb(S,BX0,BX1,y-.3,y,BZ0+.1,BZ0+.5,STEEL[0]); bb(S,BX0,BX1,y-.3,y,BZ1-.5,BZ1-.1,STEEL[0]); bb(S,BX0+.1,BX0+.5,y-.3,y,BZ0,BZ1,STEEL[0]); bb(S,BX1-.5,BX1-.1,y-.3,y,BZ0,BZ1,STEEL[0]); });
      [[BZ1-.3,1],[BZ0+.3,1]].forEach(([z])=>{ S.push([bg([BX0+.4,BH+.2,z],[(BX0+BX1)/2,BH+3.6,z],.1,.1,4),STEEL[2]],[bg([BX1-.4,BH+.2,z],[(BX0+BX1)/2,BH+3.6,z],.1,.1,4),STEEL[2]]); });
      for(const z of [BZ0+.3+(BZ1-BZ0)/4,BZ0+.3+(BZ1-BZ0)*.75]) S.push([bg([BX1-.3,BH+.2,z-3.4],[BX1-.3,BH+3.6,z+3.4],.1,.1,4),STEEL[2]]);
      // grating floor at mid level with yellow rails
      for(let i=0;i<8;i++) bb(S,BX0+.5+i*1.2,BX0+1.6+i*1.2,BH+3.55,BH+3.7,BZ0+.5,BZ1-.5,shade([120,128,132],.2)); [[BZ1-.3],[BZ0+.3]].forEach(([z])=>[.6,1.1].forEach(h=>S.push([bg([BX0,BH+3.7+h,z+.2*(z>0?1:-1)],[BX1,BH+3.7+h,z+.2*(z>0?1:-1)],.05,.05,4),YEL]))); [BX1-.1].forEach(x=>[.6,1.1].forEach(h=>[BH+.2,BH+3.7].forEach(y=>S.push([bg([x+.2,y+h,BZ0],[x+.2,y+h,BZ1],.05,.05,4),YEL]))));
      mesh(S);
      const D=[]; D.push([at(cy(1.5,1.5,10,18),(BX0+BX1)/2,BT-2.4,(BZ0+BZ1)/2,PI/2),[200,204,206]]); [-4.6,4.6].forEach(o=>D.push([at(new THREE.SphereGeometry(1.5,14,10),(BX0+BX1)/2,BT-2.4,(BZ0+BZ1)/2+o),[200,204,206]])); [-3,0,3].forEach(o=>D.push([at(cy(.4,.4,BT-2.4-BH,10),(BX0+BX1)/2+1.6,(BT-2.4+BH)/2,(BZ0+BZ1)/2+o),[176,180,182]],[at(cy(.4,.4,BT-2.4-BH,10),(BX0+BX1)/2-1.6,(BT-2.4+BH)/2,(BZ0+BZ1)/2+o),[176,180,182]])); [[-1.7,0],[1.7,0]].forEach(([o])=>D.push([at(cy(.9,.9,4,12),BX0+2.5+o*0,BH+2.2,(BZ0+BZ1)/2+o*2.2),[150,160,164]])); mesh(D);
      // roof deck on the steel, tiled eave round it
      bx(BX0,BX1,BT-.1,BT+.25,BZ0,BZ1,m.deck); const rt=CK.tileroof(RF.boil).top; unit(-17.2,rt,3.4,2.6,1.3,3.4,2); CK.solarheater(-16.6,rt,8.6,{n:2,w:2.2}); }
    // glazed stair tower on the shaded front
    { const x0=-21.4,x1=-17.8,z0=BZ1,z1=BZ1+3.2,h=RF.stair.y, F=face('z',z1), G=face('x',x1); block(x0,x1,z0,z1,0,h,m.slab); glaze(F,x0+.3,x1-.3,1,h-1.4,3,Math.round((h-2.4)/1.6),{warm:.1}); glaze(G,z0+.2,z1-.3,1,h-1.4,2,Math.round((h-2.4)/1.6),{warm:.1}); CK.tileroof(RF.stair); [[F,x0,x1],[G,z0,z1]].forEach(([K,a,b])=>{ [a+.2,b-.2].forEach(s=>K.bb(L,s-.2,s+.2,0,h-.3,0,.3,shade(RD,.12))); for(let y=5;y<h-2;y+=4.8) K.bb(L,a,b,y-.25,y+.25,0,.26,shade(RD,.12)); }); CK.reddoors(F,(x0+x1)/2,1.7,2.6); F.bb(L,x0+.4,x1-.4,3.0,3.2,0,1.3,DK); } }

  // ---------- flue duct and chimney between the towers ----------
  { const y0=24, y1=26.4, z=DUZ; bx(BX1,CX+1.2,y0,y1,z-1.2,z+1.2,m.steel); bx(CX-1.2,CX+1.2,y0,y1,CZ+CR,z-1.2,m.steel);
    for(let x=BX1+.2;x<CX+1.2;x+=1.4) bb(L,x,x+.2,y0-.1,y1+.1,z-1.3,z+1.3,STEEL[0]); for(let q=z-1.4;q>CZ+CR;q-=1.4) bb(L,CX-1.3,CX+1.3,y0-.1,y1+.1,q-.2,q,STEEL[0]);
    [[-6,z],[CX,z]].forEach(([x,q])=>{ [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([x+a*1.2,0,q+b*1.2],[x+a*1.2,y0,q+b*1.2],.25,.25,4),STEEL[1]])); L.push([bg([x-1.2,1,q+1.2],[x+1.2,y0-1,q+1.2],.12,.12,4),STEEL[0]],[bg([x+1.2,1,q+1.2],[x-1.2,y0-1,q+1.2],.12,.12,4),STEEL[0]],[bg([x+1.2,1,q-1.2],[x+1.2,y0-1,q+1.2],.12,.12,4),STEEL[0]]); bb(L,x-1.6,x+1.6,y0-.4,y0,q-1.5,q+1.5,STEEL[1]); });
    bx(CX-2.6,CX+2.6,0,1.4,CZ-2.6,CZ+2.6,m.slab); stack(CX,CZ,CH,CR,{q:[206,202,188]});
    // aviation stripes, platforms with rails, ladder, lights
    { const B=[]; for(let k=0;k<7;k++) B.push([at(cy(CR+.08,CR+.08,1.95,14),CX,CH-5.4-k*2,CZ),shade(k%2?[224,221,210]:CK.SIGNRED.map(v=>v*.8),.08)]); mesh(B); }
    [36,CH-6].forEach(y=>{ bb(L,CX-CR-1,CX+CR+1,y-.2,y,CZ-CR-1,CZ+CR+1,STEEL[1]); for(let i=0;i<12;i++){ const t=i/12*2*PI,u=(i+1)/12*2*PI,r=CR+1; [.6,1.1].forEach(h=>L.push([bg([CX+Math.sin(t)*r,y+h,CZ+Math.cos(t)*r],[CX+Math.sin(u)*r,y+h,CZ+Math.cos(u)*r],.05,.05,4),YEL])); L.push([bg([CX+Math.sin(t)*r,y,CZ+Math.cos(t)*r],[CX+Math.sin(t)*r,y+1.1,CZ+Math.cos(t)*r],.05,.05,4),YEL]); } });
    for(let y=1.6;y<CH-.5;y+=.55) bb(L,CX+CR+.25,CX+CR+.4,y,y+.09,CZ-.4,CZ+.4,DK); [-.42,.42].forEach(o=>bb(L,CX+CR+.22,CX+CR+.42,1.4,CH,CZ+o-.06,CZ+o+.06,DK));
    { const A=[]; [[CX+CR+.2,CZ],[CX-CR-.2,CZ],[CX,CZ+CR+.2]].forEach(([x,z])=>A.push([at(GEO(.4,.4,.4),x,CH-.6,z),[255,70,40]])); const g=H.group(0,0,0); g.name='beacon'; add(merge(A),m.sign,0,0,0,g); } }

  // ---------- transformer yard: two transformers with a fire wall, breakers, switchgear gantry, fence ----------
  { const xfm=(x)=>{ const z=TRZ; bx(x-2.2,x+2.2,0,.6,z-2.4,z+2.4,m.slab); const T=[]; bb(T,x-1.5,x+1.5,.6,4.0,z-1.8,z+1.8,[96,112,104]); bb(T,x-1.6,x+1.6,4.0,4.25,z-1.9,z+1.9,[84,98,92]);
      [-1,1].forEach(s=>{ for(let k=0;k<9;k++) bb(T,x-1.35+k*.32,x-1.27+k*.32,.9,3.7,z+s*1.8,z+s*2.55,[108,124,116]); bb(T,x-1.45,x+1.45,3.7,3.82,z+s*1.8,z+s*2.6,[84,98,92]); });
      T.push([at(cy(.55,.55,3.2,12),x-.9,4.95,z,PI/2),[110,126,118]],[bg([x-.9,4.25,z-1.2],[x-.9,4.4,z-1.2],.1,.1,4),[84,98,92]],[bg([x-.9,4.25,z+1.2],[x-.9,4.4,z+1.2],.1,.1,4),[84,98,92]]);
      [-1,0,1].forEach(o=>{ T.push([at(cy(.18,.22,3.2,10),x+.7,5.85,z+o*1.05),[200,200,194]]); for(let k=0;k<7;k++) T.push([at(cy(.36,.36,.12,10),x+.7,4.5+k*.42,z+o*1.05),[184,186,182]]); T.push([at(cy(.14,.14,.4,8),x+.7,7.6,z+o*1.05),[150,152,150]]); });
      [-1,0,1].forEach(o=>T.push([at(cy(.12,.14,1.2,8),x-.6,4.85,z+o*.7),[186,186,180]])); for(let k=0;k<4;k++) bb(T,x+1.5,x+1.58,1.4+k*.6,1.6+k*.6,z-.6,z+.6,[200,200,190]); mesh(T); };
    TRX.forEach(xfm);
    // fire wall between them: concrete panels
    { const x0=(TRX[0]+TRX[1])/2-.35, x1=x0+.7; block(x0,x1,TRZ-3,TRZ+3,0,6,m.slab); skin(face('z',TRZ+3),x0+.02,x1-.02,.05,6,panels); skin(face('x',x1),TRZ-2.9,TRZ+2.9,.05,6,panels); bb(L,x0-.1,x1+.1,6,6.25,TRZ-3.1,TRZ+3.1,[180,178,172]); }
    // low-voltage bus ducts from the hall to the transformers, on steel trestles
    { const y=7.4; bb(L,HX1,TRX[1]-1.6,y,y+.9,TRZ-3.4,TRZ-2.6,[150,156,160]); for(let x=HX1+.6;x<TRX[1]-1.6;x+=.9) bb(L,x,x+.1,y-.05,y+.95,TRZ-3.45,TRZ-2.55,[110,116,120]); TRX.forEach(x=>bb(L,x-1.8,x-1.0,4.2,y,TRZ-3.4,TRZ-2.6,[150,156,160])); [10.6,12.6,16.9].forEach(x=>{ bb(L,x-.12,x+.12,0,y,TRZ-3.12,TRZ-2.88,STEEL[1]); }); }
    // switchgear gantry across the back of the yard, breakers and isolators below it
    { const z=1.2, xa=YX0+1.4, xb=YX1-.6, hG=15, G=[]; [xa,xb].forEach(x=>lattice(G,[x,0,z],[x,hG,z],[1,0,0],[0,0,1],.55,[184,190,192],.11)); lattice(G,[xa-.6,hG-.55,z],[xb+.6,hG-.55,z],[0,1,0],[0,0,1],.55,[184,190,192],.11); [xa,xb].forEach(x=>bb(G,x-.9,x+.9,0,.4,z-.9,z+.9,[176,174,168])); mesh(G);
      const P=[], ph=[xa+2.2,(xa+xb)/2,xb-2.2];
      ph.forEach((x,k)=>{ for(let i=0;i<6;i++) P.push([at(cy(.3,.3,.12,10),x,hG-1.4-i*.34,z),[200,200,194]]); P.push([bg([x,hG-1.1,z],[x,hG-3.4,z],.06,.06,4),[150,150,146]]);
        // conductors fall from the gantry to breaker posts and on to the transformer bushings
        const bx0=x, bz=6.4; P.push([bg([x,hG-3.4,z],[bx0,6.4,bz],.06,.06,4),[60,60,58]]); P.push([at(GEO(.9,1.3,.9),bx0,2.6,bz),[160,166,170]],[at(cy(.14,.14,2,8),bx0,.95,bz),[150,152,150]]); for(let i=0;i<5;i++) P.push([at(cy(.3,.3,.12,10),bx0,3.4+i*.38,bz),[200,200,194]]); P.push([bg([bx0,5.3,bz],[bx0,6.4,bz],.06,.06,4),[150,150,146]]);
        const T=TRX[k<2?0:1]+.7, Tz=TRZ+(k-1)*1.05; P.push([bg([bx0,6.4,bz],[T,7.8,Tz],.06,.06,4),[60,60,58]]); if(k===1) P.push([bg([bx0,6.4,bz],[TRX[1]+.7,7.8,TRZ],.06,.06,4),[60,60,58]]); });
      // a second row of conductors over the top of the gantry, toward the grid
      ph.forEach(x=>P.push([bg([x,hG,z-.4],[x,hG+.9,z-.4],.08,.08,4),[200,200,194]])); mesh(P); }
    // fence on the two open sides: posts, rails, mesh strips
    { const F=[]; const run=(a,b)=>{ const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/2.4); for(let i=0;i<=n;i++){ const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n; F.push([bg([x,0,z],[x,2.3,z],.06,.06,4),[150,156,158]]); } [.1,1.2,2.25].forEach(h=>F.push([bg([a[0],h,a[1]],[b[0],h,b[1]],.04,.04,4),[150,156,158]])); }; run([YX1,YZ0],[YX1,YZ1]); run([YX1,YZ1],[YX0,YZ1]); mesh(F); } }

  // ---------- gatehouse in front: grey brick, red doors, tiled roof ----------
  CK.gatehouse(face('z',GF),GS,GW,GD,GHH,{text:'电力',cols:CK.GREEN_TILE,lamps:0,rh:RF.gate.h}); CK.latwin(face('x',GS+GW/2),GF-GD+.7,GF-.7,1.3,3.3);

  // ---------- finish: gutters, lamps, door lights, little roof plant ----------
  { const FZ=face('z',HZ1), FX=face('x',HX1); [-9,-3.6,2.2,7.2].forEach(s=>{ FZ.bb(L,s-.4,s+.4,3.6,3.9,0,.9,DK); FZ.bb(Q,s-.32,s+.32,3.48,3.6,.12,.84,LT); }); 
    CK.reddoors(FZ,-6.8,1.5,2.6); FZ.bb(L,-8,-5.6,3.0,3.2,0,1.3,DK);
    [[HX1,HZ1],[BX1,BZ1]].forEach(([x,z],k)=>bb(L,x-.12,x+.24,0,k?BH:HE,z-.12,z+.24,W)); mesh(L); mesh(Q,m.sign); }
  tufts([[-21.6,18.6],[21.4,20.2],[3.2,-3.6],[-0.4,16.6]]);
},

// 1: tower basins and leg rings poured, hall and boiler slabs with first steel, chimney foundation, transformer pads
build1(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,bx,steelframe,siteboard,mesh,bb,bg,shade,pick,CONC,PRIMER,YEL,cy,at,GEO,PI}=H; const L=[];
  [TA,TB].forEach(([cx,cz],k)=>{ tower(H,cx,cz,{rows:0,legs:k===0,band:0,rim:0,core:0,water:0}); });
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:4,nz:2,floors:1,upto:.15}); steelframe(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,BT,{nx:2,nz:3,floors:3,upto:.1});
  bx(CX-2.6,CX+2.6,0,1.4,CZ-2.6,CZ+2.6,m.slab); TRX.forEach(x=>bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab));
  for(let i=0;i<8;i++) bb(L,14,20,.1+(i>>1)*.4,.45+(i>>1)*.4,4+(i%2)*.7,4.5+(i%2)*.7,shade(PRIMER[0],.3)); for(let i=0;i<5;i++) bb(L,-4,2,.1+i*.3,.38+i*.3,6,8,shade(pick(CONC),.1));
  for(let k=0;k<3;k++) L.push([bg([12,.4+k*.5,-2+k*.2],[19,.4+k*.5,-2+k*.2],.22,.22,8),[176,174,168]]); block(GS-GW/2,GS+GW/2,GF-GD,GF,0,.3,m.slab); // red gate posts and pallets of roof tile waiting
  for(let i=0;i<4;i++) L.push([at(cy(.4,.4,6,10),-6,.8+(i>>1)*.75,8+(i%2)*.85,0,0,PI/2),shade(CK.RED[0],.15)]); [[-9,11.4],[-6.6,11.4]].forEach(([x,z])=>{ bb(L,x-1,x+1,.5,.7,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.7+j*.42,1.08+j*.42,z-.95,z+.95,shade(pick(CK.GREEN_TILE),.25)); }); mesh(L); siteboard(10.4,17.6,0);
},

// 2: first tower climbing with its formwork ring, second on its legs; hall and boiler frames up; chimney rising; tower crane between
build2(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,bx,face,skin,steelframe,siteboard,scaffold,lattice,mesh,bb,bg,CONC,YEL,stack}=H; const panels={tw:1.25,th:.62,cols:CK.GREYBRICK,mt:m.any}, L=[];
  tower(H,...TA,{rows:8,band:0,rim:0,form:1,water:0}); tower(H,...TB,{rows:3,band:0,rim:0,form:1,water:0});
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:4,nz:2,floors:2}); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,2.2,panels); scaffold(face('z',HZ1),HX0+.4,-1,HE-2);
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); steelframe(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,BT,{nx:2,nz:3,floors:4});
  // curved ribs over the hall, eave frame on the boiler house, gatehouse walls started
  arcroof(H,HX0+.2,HX1-.2,(HZ0+HZ1)/2,HE-.1,AW,HR,{ribs:5,cols:H.PRIMER}); CK.roofframe({...RF.boil,y:BT,deck:0,wood:0}); block(GS-GW/2,GS+GW/2,GF-GD,GF,0,2.2,m.slab); skin(face('z',GF),GS-GW/2,GS+GW/2,.05,2.3,panels); skin(face('x',GS+GW/2),GF-GD,GF,.05,2.3,panels);
  bx(CX-2.6,CX+2.6,0,1.4,CZ-2.6,CZ+2.6,m.slab); stack(CX,CZ,22,CR,{band:0,q:[180,182,178]}); bb(L,CX-2.4,CX+2.4,22,22.3,CZ-2.4,CZ+2.4,[196,150,92]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([CX+a*2.2,22.3,CZ+b*2.2],[CX+a*2.2,24,CZ+b*2.2],.08,.08,4),YEL]));
  // tower crane on the yard side
  { const X=4.6,Z=-.6,h=40; lattice(L,[X,0,Z],[X,h,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(L,[X-6,h+1,Z],[X+12,h+1,Z],[0,1,0],[0,0,1],.7,[222,160,38],.11); bb(L,X-7,X-5,h-.6,h+1.6,Z-.9,Z+.9,[170,168,162]); bb(L,X-1.5,X+1.5,0,.6,Z-1.5,Z+1.5,[150,148,142]); L.push([bg([X+10,h+.4,Z],[X+10,26,Z],.05,.05,4),[40,40,40]]); bb(L,X+9.5,X+10.5,25,26,Z-.5,Z+.5,YEL); }
  TRX.forEach(x=>bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab)); mesh(L); siteboard(10.4,17.6,0);
},

// 3: first tower nearly topped out, second half way; hall clad but for one bay and part of the roof; transformers in, gantry not yet
build3(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,bx,face,skin,glaze,trim,roof,steelframe,siteboard,scaffold,mesh,bb,posts,CONC,stack,flat}=H; const panels={tw:1.25,th:.62,cols:CK.GREYBRICK,mt:m.any}, white={tw:1.6,th:1.4,cols:CK.WHITEPANEL,mt:m.any}, L=[];
  tower(H,...TA,{rows:TROWS-2,band:0,rim:0,form:1}); tower(H,...TB,{rows:10,band:0,rim:0,form:1});
  const FZ=face('z',HZ1), FX=face('x',HX1), zc=(HZ0+HZ1)/2, hw=(HZ1-HZ0)/2;
  block(HX0,HX1-.3,HZ0,HZ1-.3,0,HE-.3,m.black); bx(HX0,HX1,0,.5,HZ0,HZ1,m.slab); steelframe(HX0+.2,HX1-.2,HZ0+.2,HZ1-.2,HE,{nx:4,nz:2,floors:1,brace:0});
  skin(FZ,HX0+.1,HX1-.1,.05,2.2,panels); skin(FZ,-1,HX1-.1,2.25,HE-.4,{...white,holes:[[-.2,3.4,4.2,14.6],[5,8.6,4.2,14.6]]}); glaze(FZ,5,8.6,4.2,14.6,3,8,{warm:.1,fr:0}); for(let i=0;i<=3;i++) FZ.bb(L,5+i*1.2-.13,5+i*1.2+.13,4.1,14.7,.05,.4,CK.RED[0]); for(let y=4.2;y<=14.7;y+=2.6) FZ.bb(L,4.9,8.7,y-.14,y+.14,.05,.42,CK.RED[0]); skin(FX,HZ0+.1,HZ1-.1,.05,HE-.4,{...white,holes:[[DZ[0]-.8,DZ[1]+.8,0,DH+.7]]}); FX.bx(DZ[0],DZ[1],.1,DH,0,.1,m.black); 
  arcroof(H,HX0-.1,HX1+.3,zc,HE-.3,AW,HR,{ribs:6,cols:H.PRIMER}); arcroof(H,HX0-.1,HX0+13,zc,HE-.3,AW,HR,{sides:[1]}); arcroof(H,HX0-.1,HX0+6,zc,HE-.3,AW,HR,{sides:[-1]}); CK.pillars([[HX1+1.1,DZ[0]-1.0],[HX1+1.1,DZ[1]+.95]],0,DH+1.0,.4); CK.painted(L,FX,DZ[0]-1.4,DZ[1]+1.3,DH+.1,DH+1.0,.7,1.4); CK.pent(FX,DZ[0]-1.7,DZ[1]+1.3,DH+1.0,2.0,{h:.85,cols:CK.GREEN_TILE,lift:.45}); scaffold(FZ,HX0+.4,-1.2,HE-2);
  block(BX0,BX1,BZ0,BZ1,0,BH,m.black); skin(face('z',BZ1),BX0+.1,BX1-.1,.05,BH-.1,{cols:CK.GREYSHEET}); skin(face('x',BX1),BZ0+.1,BZ1-.1,HE-.5,BH-.1,{cols:CK.GREYSHEET}); skin(face('x',BX1),BZ0+.1,HZ0-.1,.05,HE,{cols:CK.GREYSHEET}); CK.roofframe({...RF.boil,part:.5}); // gatehouse walls up, roof half tiled
  block(GS-GW/2,GS+GW/2,GF-GD,GF,0,GHH,m.slab); CK.wall(face('z',GF),GS-GW/2,GS+GW/2,.05,GHH,'greybrick',{holes:[[GS-1.6,GS+1.6,0,3.2]]}); face('z',GF).bx(GS-1.6,GS+1.6,0,3.2,0,.05,m.black); CK.wall(face('x',GS+GW/2),GF-GD,GF,.05,GHH,'greybrick'); CK.roofframe({...RF.gate,part:.45}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BT,{nx:2,nz:3,floors:4,brace:0}); bx(BX0,BX1,BH-.2,BH+.2,BZ0,BZ1,m.deck);
  bx(CX-2.6,CX+2.6,0,1.4,CZ-2.6,CZ+2.6,m.slab); stack(CX,CZ,CH-8,CR,{band:0,q:[206,202,188]}); for(let k=1;k<6;k++) L.push([H.at(H.cy(CR+.08,CR+.08,1.95,14),CX,CH-5.4-k*2-2,CZ),k%2?[158,34,26]:[224,221,210]]);
  TRX.forEach(x=>{ bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab); bb(L,x-1.5,x+1.5,.6,4.0,TRZ-1.8,TRZ+1.8,[96,112,104]); bb(L,x-1.6,x+1.6,4.0,4.25,TRZ-1.9,TRZ+1.9,[84,98,92]); });
  mesh(L); siteboard(10.4,17.6,0);
},

// 1: hit hard: one tower torn open down one side, the other broken low; hall roof gone; chimney snapped; gantry down
destroyed1(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,bx,face,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,lattice,shade,pick,BURNT,stack}=H; const L=[];
  scorch(-22,22,-21,19); scorch(HX0,HX1,HZ0,HZ1);
  tower(H,...TA,{burnt:1,band:0,rim:0,core:0,hf:i=>{ const d=Math.min(Math.abs(i-6),TN-Math.abs(i-6)); return d<4?3+d*1.5:TROWS-(i%3)-(d<7?3:0); }});
  tower(H,...TB,{burnt:1,band:0,rim:0,core:0,hf:i=>{ const d=Math.min(Math.abs(i-26),TN-Math.abs(i-26)); return 4+Math.round(d*.45)+(i%3); }});
  rubble(TB[0]-8,TB[0]+8,TB[1]-8,TB[1]+8,3,120,{ember:.06}); rubble(TA[0]-2,TA[0]+9,TA[1]-1,TA[1]+9,2.6,80,{ember:.05});
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); steelframe(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,HE,{nx:4,nz:2,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(face('z',HZ1),HX0,HX1,s=>9-Math.abs(s+2)*.5); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ[0]-1&&s<DZ[1]+1?0:12-Math.abs(s-11)*.9); broken(face('x',HX0+.5),HZ0,HZ1,s=>13); broken(face('z',HZ0+.5),HX0,HX1,s=>14-Math.max(0,s)*.5);
  trim(face('z',HZ1),-10,-5,6.2,.3); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4,150,{ember:.1});
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); broken(face('z',BZ1),BX0,BX1,s=>16-Math.abs(s+17)*1.4); broken(face('x',BX1),BZ0,BZ1,s=>18); broken(face('x',BX0+.5),BZ0,BZ1,s=>20); broken(face('z',BZ0+.5),BX0,BX1,s=>21); steelframe(BX0+.6,BX1-.6,BZ0+.6,BZ1-.6,BT,{nx:2,nz:3,floors:4,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,4.5,110,{ember:.1});
  // tiled eave hanging off the burnt boiler frame, bent hall ribs, gatehouse smashed open
  CK.brokenroof({...RF.boil,y:22.4,sag:.6,keep:.42,drop:9}); arcroof(H,HX0+.6,-2,(HZ0+HZ1)/2,13.3,AW-.6,HR-.4,{ribs:2,cols:[[84,70,62],[70,60,54]]}); CK.tilefall(BX1,HX1,HZ1,19,40,CK.GREEN_TILE);
  broken(face('z',GF),GS-GW/2,GS+GW/2,s=>Math.abs(s-GS)<1.6?0:3.6,{cols:[[104,108,106],[88,92,91],[74,76,75]]}); broken(face('x',GS+GW/2),GF-GD,GF,s=>3.2,{cols:[[104,108,106],[88,92,91],[74,76,75]]}); broken(face('x',GS-GW/2+.4),GF-GD,GF,s=>3.6); CK.brokenroof({...RF.gate,y:3.1,sag:.8,keep:.55,drop:3.1});
  L.push([bg([HX1+1.1,0,DZ[1]+.95],[HX1+1.1,5,DZ[1]+.95],.4,.4,10),[96,34,28]],[bg([HX1+1,.4,DZ[0]-1],[HX1+2.4,.5,DZ[0]-6],.4,.4,10),[104,36,30]]);
  // chimney snapped, top lying across the yard
  bx(CX-2.6,CX+2.6,0,1.4,CZ-2.6,CZ+2.6,m.slab); stack(CX,CZ,27,CR,{band:0,q:[110,106,100]}); for(let i=0;i<8;i++) bb(L,CX-CR+i*.42,CX-CR+i*.42+.4,27,27+((i*5)%3)*.7,CZ-.3,CZ+.3,shade(pick(BURNT),.3));
  L.push([bg([CX+2,1.6,CZ+3],[CX+14,1.4,CZ+15],CR,CR,12),[104,100,96]]);
  // transformers burnt, gantry toppled across the yard
  TRX.forEach(x=>{ bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab); bb(L,x-1.5,x+1.5,.6,3.4,TRZ-1.8,TRZ+1.8,[54,52,50]); bb(L,x-1.5,x+1.2,3.4,3.8,TRZ-1.5,TRZ+1.2,[40,38,36]); });
  lattice(L,[YX0+1.4,0,1.2],[YX0+1.4,11,1.2],[1,0,0],[0,0,1],.55,[110,106,100],.11); lattice(L,[YX1-.6,.3,1.2],[YX1-3,1.6,12],[1,0,0],[0,0,1],.55,[110,106,100],.11);
  mesh(L);
},

// 2: low heap; two ring stubs of the towers and the chimney base are what is left
destroyed2(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,bx,face,broken,rubble,scorch,mesh,bb,bg,stack}=H; const L=[];
  scorch(-22,22,-21,19); scorch(HX0,HX1,HZ0,HZ1);
  tower(H,...TA,{burnt:1,band:0,rim:0,legs:1,core:0,hf:i=>1+(i%4===0||i%3===0?1:0)}); tower(H,...TB,{burnt:1,band:0,rim:0,legs:1,core:0,hf:i=>(i%5===0?2:i%2)});
  rubble(TA[0]-8,TA[0]+8,TA[1]-8,TA[1]+8,4.2,170); rubble(TB[0]-8,TB[0]+8,TB[1]-8,TB[1]+8,4.2,170);
  block(HX0,HX1,HZ0,HZ1,0,.4,m.deck); block(BX0,BX1,BZ0,BZ1,0,.4,m.deck); broken(face('z',HZ0+.5),BX0,HX1,s=>2.4); broken(face('x',BX0+.5),BZ0,BZ1,s=>3.4);
  rubble(BX0+.3,HX1-.3,BZ0+.3,HZ1-.3,3.6,320); bx(CX-2.6,CX+2.6,0,1.4,CZ-2.6,CZ+2.6,m.slab); stack(CX,CZ,7,CR,{band:0,q:[100,96,92]});
  TRX.forEach(x=>{ bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab); bb(L,x-1.4,x+1.3,.6,2.2,TRZ-1.6,TRZ+1.5,[46,44,42]); }); CK.tilefall(BX0,HX1,BZ0+2,HZ1+3.5,110,CK.GREEN_TILE,2.4); L.push([bg([HX1+1,.5,DZ[1]],[HX1+1.6,.6,DZ[1]-5],.4,.4,10),[100,34,28]]); mesh(L);
}});
}
