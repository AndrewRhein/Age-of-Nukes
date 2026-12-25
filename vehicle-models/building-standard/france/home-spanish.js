// Provençal mas (fr-home-spanish), 2 × 2 tiles: the French counterpart of the Spanish Revival House on the same plan.
// Kept: the two-storey block behind an arched porch, the one-storey wing with one great arched window to the sun, the slim square bell tower on
// the sunny corner, the walled court with its gate and fountain, low clay-tile roofs, a tall chimney on the +Z gable.
// French: warm ochre render on a darker base, lavender-grey louvred shutters, pale window bands, the "génoise" rows of tile ends under every
// eave, a wrought-iron bell cage on the tower, a round stone fountain, lavender along the wall.
{
// ---------- shared by every state (metres) ----------
const MX0=-8, MX1=-1.5, MZ0=-6, MZ1=7, ME=9.5, MC=-4.75;             // main block, eaves
const WX1=7.9, WZ0=-6, WZ1=-1, WE=6.3, WC=-3.5;                      // wing toward the sun
const TX0=4.6, TX1=8.2, TZ0=-9.6, TZ1=-6.0, TL=12.2, TE=15.3, TH=1.7, TXC=(TX0+TX1)/2, TZC=(TZ0+TZ1)/2;   // tower: belfry floor, eaves, roof rise
const LX1=1.7, LZ0=-1, LZ1=6.6, LE=4.7, LH=5.9;                       // arched porch
const GX=8.4, GZ=7.5, GH=1.75, GATE=[2.7,5.1];                        // court wall, gate
const CHX=-4.75, CHZ=7.35, CHT=14.2, BB=.95;                          // chimney on the gable, top of the base band
const PIER=.66, PZ=[LZ0+.33,1.45,4.15,LZ1-.33];                       // porch piers
const UP=[.2,2.8,5.4], WW=1.05, WH=1.95, UY=7.2, FN=[4.7,3.7];
const OCH=[[230,178,106],[222,168,96],[237,188,119],[215,160,89]], BASEC=[[196,140,84],[186,130,76],[205,150,93]], LAV=[142,134,166], BAND=[246,230,200], TERRA=[[204,120,84],[192,106,74],[216,136,98],[180,96,68]];
const RUB=[[206,184,146],[190,166,128],[218,198,162],[176,152,116]], RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[54,44,38],[66,52,42],[40,35,32]], IR=[52,58,60];
const tl={mat:'tile',fine:.72,s:.6,trim:[226,190,138],gable:'render',gcols:OCH};
const roofs={ main:{...tl,x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:ME,h:2.5,over:.65,kind:'gable',ax:'z'},
  wing:{...tl,x0:-4.6,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:1.95,over:.55,kind:'gable',ax:'x'},
  porch:{...tl,kind:'lean',A:[LX1+.5,LE+.1,LZ1+.4],B:[LX1+.5,LE+.1,LZ0+.1],C:[MX1,LH+.1,LZ0+.1],D:[MX1,LH+.1,LZ1+.4]},
  tower:{...tl,x0:TX0-.12,x1:TX1+.12,z0:TZ0-.12,z1:TZ1+.12,y:TE,h:TH,over:.5,kind:'hip',band:0} };
const upH=C=>C.holes(UP.map(z=>[z,UY]),WW,WH), WF=[[-6.7,3.1],[-6.7,UY],[-2.9,3.1],[-2.9,UY]], BWF=[[-3.4,UY],[.2,UY],[3.8,UY],[2.6,3.1]], ST=[5.2,2.95], PW=[[.4,2.9],[5.2,2.9]], PD=[2.0,3.6,0,3.2], WD=[-.35,1.35,0,3.1];

const tools=(H,C)=>{ const {shade,pick,mesh,face,bb,bg,m,bx,R,at,cy,PI}=H;
  // render above, darker band below
  const wash=(F,a,b,y1,{holes=[],y0=0,base=1,cols=OCH}={})=>{ C.wall(F,a,b,base?BB:y0,y1,cols,{holes,tw:1.45,th:1.15}); if(base){ C.wall(F,a,b,0,BB,cols===OCH?BASEC:cols,{holes,tw:1.45,th:BB}); } };
  // génoise: two rows of tile ends under the eave, top at y
  const genoise=(F,a,b,y,rows=2)=>{ const L=[]; for(let j=0;j<rows;j++){ const n=Math.max(2,Math.round((b-a)/.44)),e=(b-a)/n,y1=y-j*.36,d=.52-j*.24; for(let i=0;i<4;i++) F.bb(L,a+(b-a)*i/4,a+(b-a)*(i+.99)/4,y1-.09,y1,0,d,shade(BAND,.05)); for(let i=0;i<n;i++){ F.bb(L,a+i*e+.03,a+(i+.62)*e,y1-.34,y1-.09,0,d-.03,shade(pick(TERRA),.14)); F.bb(L,a+(i+.62)*e,a+(i+1)*e+.03,y1-.34,y1-.09,0,d-.17,shade(OCH[3],.1)); } } mesh(L); };
  // stepped arch head over an opening w wide springing at ys, pale band round it
  const arch=(F,s,ys,w,{d0=0,d1=.13,cols=OCH,ring=BAND,top}={})=>{ const L=[],r=w/2,n=Math.max(8,Math.round(w/.2)),e=w/n,yt=top??ys+r+.05; for(let i=0;i<n;i++){ const u=-r+(i+.5)*e,ya=ys+Math.sqrt(Math.max(0,r*r-u*u)); if(yt-ya>.02) F.bb(L,s+u-e/2,s+u+e/2,ya,yt,d0,d1,shade(pick(cols),.05)); } if(ring) for(let i=0;i<11;i++){ const a=PI*i/11,b=PI*(i+1)/11,k=r+.1; F.bar(L,[s-Math.cos(a)*k,ys+Math.sin(a)*k],[s-Math.cos(b)*k,ys+Math.sin(b)*k],.24,d1+.08,shade(ring,.06)); } mesh(L); };
  const piers=(h,cols=OCH,list=PZ)=>{ list.forEach(z=>{ bx(LX1-.7,LX1,0,h,z-PIER/2,z+PIER/2,m.slab); [face('x',LX1),face('z',z+PIER/2),C.flip(face('z',z-PIER/2))].forEach(f=>{ const a=f.ax==='x'?z-PIER/2:LX1-.7,b=f.ax==='x'?z+PIER/2:LX1; C.wall(f,a,b,BB,h,cols,{tw:.8,th:1.2}); C.wall(f,a,b,0,BB,cols===OCH?BASEC:cols,{tw:.8,th:BB}); }); }); };
  // round stone fountain with a column and four spouts
  const fountain=(k=1,cols=C.LIME)=>{ const [x,z]=FN,L=[]; for(let j=0;j<(k?2:1);j++) for(let i=0;i<14;i++){ const a=(i+j*.5)/14*2*PI; L.push([at(H.GEO(.66,.4,.3),x+Math.cos(a)*1.35,.2+j*.42,z+Math.sin(a)*1.35,0,PI/2-a,0),shade(pick(cols),.12)]); } H.add(cy(1.25,1.25,.6,18),m.black,x,.3,z); if(k){ for(let i=0;i<14;i++){ const a=i/14*2*PI; L.push([at(H.GEO(.68,.12,.44),x+Math.cos(a)*1.37,.9,z+Math.sin(a)*1.37,0,PI/2-a,0),shade(BAND,.06)]); } H.add(cy(1.22,1.22,.05,18),m.signG,x,.72,z); [[.34,0,1.7],[.55,1.7,1.9],[.42,1.9,2.15],[.28,2.15,2.6]].forEach(([r,a,b])=>L.push([at(cy(r*.92,r,b-a,10),x,(a+b)/2,z),shade(BAND,.07)])); for(let i=0;i<4;i++){ const a=i*PI/2; L.push([bg([x+Math.cos(a)*.3,1.35,z+Math.sin(a)*.3],[x+Math.cos(a)*.75,1.3,z+Math.sin(a)*.75],.05,.05,5),IR],[bg([x+Math.cos(a)*.75,1.3,z+Math.sin(a)*.75],[x+Math.cos(a)*.85,.75,z+Math.sin(a)*.85],.035,.035,4),[176,214,216]]); } } mesh(L); };
  // wrought-iron bell cage standing on y0
  const cage=(x,y0,z,q=IR)=>{ const L=[],Z=[[.95,0],[.95,.9],[.72,1.5],[.3,2.0],[.1,2.4]]; for(let i=0;i<8;i++){ const a=i/8*2*PI,p=([r,y])=>[x+Math.cos(a)*r,y0+y,z+Math.sin(a)*r]; for(let k=0;k<4;k++) L.push([bg(p(Z[k]),p(Z[k+1]),.065,.065,5),q]); [[.95,.45],[.95,.9],[.72,1.5]].forEach(([r,y])=>{ const b=(i+1)/8*2*PI; L.push([bg([x+Math.cos(a)*r,y0+y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y0+y,z+Math.sin(b)*r],.05,.05,4),q]); }); } L.push([bg([x,y0+2.3,z],[x,y0+3.5,z],.06,.04,5),q],[at(new H.THREE.SphereGeometry(.17,8,6),x,y0+2.55,z),[206,168,74]]); bb(L,x-.7,x+.35,y0+3.1,y0+3.38,z-.03,z+.03,[206,168,74]); L.push([at(cy(.2,.46,.62,12),x,y0+.75,z),[150,118,62]],[at(cy(.5,.5,.1,12),x,y0+.42,z),[164,130,70]],[bg([x,y0+1.0,z],[x,y0+1.5,z],.05,.05,4),q]); mesh(L); };
  const T4=[[face('x',TX1),TZ0,TZ1,TZC],[face('z',TZ1),TX0,TX1,TXC],[C.flip(face('x',TX0)),TZ0,TZ1,TZC],[C.flip(face('z',TZ0)),TX0,TX1,TXC]];
  return {wash,genoise,arch,piers,fountain,cage,T4}; };

registerBuilding({ id:'fr-home-spanish', name:'Provençal Mas', role:'Ochre farmhouse with lavender shutters, arched porch, bell tower and tile roofs · 2 × 2 tiles', dist:54, ty:6.4, seed:93,

build(H){
  const {m,bg,at,bb,bx,shade,pick,face,mesh,block,bush,GEO}=H, C=FR(H), RF=roofs, T=tools(H,C), {wash,genoise,arch}=T, {flip}=C, L=[], Q=[];
  const MF=face('x',MX1), MZ=face('z',MZ1), MB=flip(face('x',MX0)), MN=flip(face('z',MZ0)), wv={style:'plain',k:1.1,q:BAND,shut:LAV};
  // ---------- main block: ochre walls, lavender shutters, low tile gable with its génoise ----------
  block(MX0,MX1,MZ0,MZ1,0,ME+.2,m.slab); const mn=[[MC,UY],[MC,3.1]], ga=[[MC,ME+.9]];
  wash(MF,MZ0,MZ1,ME+.2,{base:0,y0:0,holes:[[LZ0,LZ1,0,LH],[WZ0,WZ1,0,WE],...upH(C)]}); wash(MZ,MX0,MX1,ME+.1,{holes:C.holes(WF,WW,WH)}); wash(MB,MZ0,MZ1,ME+.2,{holes:C.holes(BWF,WW,WH)}); wash(MN,MX0,MX1,ME+.1,{holes:C.holes(mn,WW,WH)});
  C.fenetres(MF,UP.map(z=>[z,UY]),WW,WH,{...wv,warm:.25}); C.fenetres(MZ,WF,WW,WH,wv); C.fenetres(MB,BWF,WW,WH,wv); C.fenetres(MN,mn,WW,WH,wv); genoise(MF,WZ1+.4,MZ1+.1,ME-.2); genoise(MB,MZ0,MZ1,ME-.2); C.seamroof(RF.main);
  // chimney against the +Z gable, tiled cap
  { const w=.95; bx(CHX-w,CHX+w,0,CHT-.02,MZ1-.1,CHZ+.72,m.slab); [[face('z',CHZ+.75),CHX-w,CHX+w],[face('x',CHX+w),MZ1,CHZ+.75],[flip(face('x',CHX-w)),MZ1,CHZ+.75]].forEach(([f,a,b])=>wash(f,a,b,CHT)); wash(flip(face('z',MZ1-.1)),CHX-w,CHX+w,CHT,{base:0,y0:ME+1}); bb(L,CHX-w-.14,CHX+w+.14,CHT-.5,CHT-.25,MZ1-.2,CHZ+.9,shade(BAND,.05)); for(const x of [CHX-.75,CHX,CHX+.75]) for(const z of [MZ1+.1,CHZ+.55]) bb(L,x-.13,x+.13,CHT,CHT+.55,z-.13,z+.13,OCH[1]); bb(L,CHX-.8,CHX+.8,CHT-.02,CHT+.06,MZ1,CHZ+.65,[40,32,28]); C.seamroof({...tl,x0:CHX-w,x1:CHX+w,z0:MZ1-.05,z1:CHZ+.7,y:CHT+.5,h:.55,over:.2,kind:'gable',ax:'x',band:0,s:.3,fine:.55}); }
  // ---------- wing with the great arched window ----------
  block(MX1,WX1,WZ0,WZ1,0,WE+.1,m.slab); { const SF=face('x',WX1), SZ=face('z',WZ1), SN=flip(face('z',WZ0)), w=2.7,h=4.0,y0=1.3;
    wash(SF,WZ0,WZ1,WE+.05,{holes:C.archholes([[WC,y0]],w,h)}); C.archwins(SF,[[WC,y0]],w,h,{cols:OCH,ring:[BAND,[236,216,182]],q:C.WHITE,nx:4,ny:3,warm:.25,rw:.36}); wash(SZ,MX1,WX1,WE+.1,{holes:[...C.holes([ST],WW,WH),WD,[MX1,LX1,3.1,LH]]}); C.fenetres(SZ,[ST],WW,WH,wv); wash(SN,MX1,TX0,WE+.1,{holes:C.holes([[1.4,2.9]],WW,WH)}); C.fenetres(SN,[[1.4,2.9]],WW,WH,wv); genoise(SZ,LX1+.5,WX1+.1,WE-.18); genoise(SN,MX1,TX0,WE-.18); C.portefen(SZ,.5,1.4,2.75,{y0:.3,q:LAV,fr:BAND}); C.seamroof(RF.wing); C.ovale(SF,[[WC,WE+.7]],.6,.6,{key:0}); }
  // ---------- bell tower: ochre shaft, open belfry with four arches, tile roof, iron bell cage ----------
  { const o=.12; block(TX0,TX1,TZ0,TZ1,0,TL,m.slab); T.T4.forEach(([f,a,b,c],i)=>{ const w=i===0?[[c,3.2],[c,8.7]]:i===1?[[c,9.7]]:[]; if(i===1) wash(f,a,b,TL,{base:0,y0:WE,holes:C.holes(w,.85,1.6)}); else wash(f,a,b,TL,{holes:C.holes(w,.85,1.6)}); if(w.length) C.fenetres(f,w,.85,1.6,{...wv,warm:.2}); f.bb(L,a-.1,b+.1,TL-.12,TL+.16,0,.34,BAND); H.trim(f,a+.1,b-.1,TL-.78,.16);
      const r=1.0,ys=TL+1.65; C.wall(f,a,a+.8,TL+.16,TE,OCH,{tw:.8,th:1}); C.wall(f,b-.8,b,TL+.16,TE,OCH,{tw:.8,th:1}); arch(f,c,ys,2*r,{d0:-.5,top:TE-.02}); f.bb(L,a+.75,a+.8,TL,ys,-.5,.1,OCH[3]); f.bb(L,b-.8,b-.75,TL,ys,-.5,.1,OCH[3]); f.bb(L,a+.72,b-.72,TL+.16,TL+.32,-.4,.24,BAND); if(i<2) C.ironrail(f,a+.8,b-.8,TL+.3,{h:.75,d:.05,step:.3}); genoise(f,a-.05,b+.05,TE+.02,1); });
    for(const x of [TX0,TX1-.75]) for(const z of [TZ0,TZ1-.75]) bx(x+.03,x+.72,TL,TE,z+.03,z+.72,m.slab); bb(L,TX0+.1,TX1-.1,TE-.3,TE,TZ0+.1,TZ1-.1,[96,66,46]); { const K=[]; K.push([at(H.cy(.42,.85,1.15,14),TXC,TL+1.45,TZC),[156,122,64]],[at(H.cy(.9,.9,.14,14),TXC,TL+.88,TZC),[172,136,72]],[bg([TXC,TL+2,TZC],[TXC,TE-.2,TZC],.09,.09,5),IR]); mesh(K); } C.seamroof(RF.tower); T.cage(TXC,TE+TH-.35,TZC); }
  // ---------- arched porch: three round arches on stout piers, terracotta floor, lean tile roof ----------
  { const F=face('x',LX1); bx(MX1,LX1+.2,0,.25,LZ0,LZ1,m.slab); for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(L,MX1+j*.86+.01,MX1+(j+1)*.86-.01,.25,.33,LZ0+i*.95,LZ0+(i+1)*.95-.02,shade(pick(TERRA),.1)); T.piers(LE-.2); bx(LX1-.7,LX1,LE-.4,LE+.1,LZ0,LZ1,m.slab); C.wall(F,LZ0,LZ1,LE-.35,LE+.1,OCH,{tw:1.4,th:.5}); PZ.slice(0,-1).forEach((z,i)=>{ const w=PZ[i+1]-z-PIER; arch(F,(z+PZ[i+1])/2,LE-.35-w/2,w,{d0:-.66,top:LE-.33}); }); C.wall(face('z',LZ1),MX1,LX1,LE-1.1,LE+.1,OCH,{tw:1.2,th:1.2}); PZ.forEach(z=>bb(L,LX1-.78,LX1+.1,2.72,2.92,z-.42,z+.42,shade(BAND,.05))); C.seamroof(RF.porch);
    wash(MF,LZ0,LZ1,LH-.1,{holes:[PD,...C.holes(PW,WW,1.9)]}); C.portefen(MF,2.8,1.4,2.75,{y0:.3,q:LAV,fr:BAND}); C.fenetres(MF,PW,WW,1.9,{...wv,warm:.4}); bb(Q,MX1+1.5,MX1+1.8,LE-1.1,LE-.6,2.65,2.95,[255,222,150]); bb(L,MX1+1.6,MX1+1.7,LE-.6,LE+.4,2.75,2.85,C.RAIL); }
  // ---------- court: rubble wall with tile cap, lavender gate under its own roof, round fountain ----------
  { const XW=face('x',GX), ZW=face('z',GZ), cap=(x0,x1,z0,z1)=>C.seamroof({...tl,x0,x1,z0,z1,y:GH,h:.4,over:.16,kind:'gable',ax:x1-x0>z1-z0?'x':'z',s:.3,band:0,fine:.55}), wl=(F,a,b)=>C.brick(F,a,b,0,GH,{cols:RUB,len:.8,h:.42,gap:.05,v:.2,d1:.12});
    const g0=GATE[0]-.5,g1=GATE[1]+.5; bx(GX-.4,GX,0,GH,WZ1,g0,m.slab); bx(GX-.4,GX,0,GH,g1,GZ,m.slab); bx(MX1,GX,0,GH,GZ-.4,GZ,m.slab); wl(XW,WZ1,g0); wl(XW,g1,GZ); wl(ZW,MX1,GX); [[WZ1,g0],[g1,GZ]].forEach(([a,b])=>wl(flip(face('x',GX-.4)),a,b)); wl(flip(face('z',GZ-.4)),MX1,GX-.4); cap(GX-.4,GX,WZ1+.2,g0); cap(GX-.4,GX,g1,GZ-.45); cap(MX1+.2,GX,GZ-.4,GZ);
    [[g0,GATE[0]],[GATE[1],g1]].forEach(([a,b])=>{ bx(GX-.55,GX+.05,0,3.1,a,b,m.slab); [face('x',GX+.05),face('z',b),flip(face('z',a)),flip(face('x',GX-.55))].forEach(f=>{ const p=f.ax==='x'?a:GX-.55,q=f.ax==='x'?b:GX+.05; C.wall(f,p,q,.6,3.1,OCH,{tw:.8,th:1.2}); C.wall(f,p,q,0,.6,BASEC,{tw:.8,th:.6}); }); });
    const G=[],F=face('x',GX-.2),n=8,w=(GATE[1]-GATE[0])/n; for(let i=0;i<n;i++){ const s=GATE[0]+(i+.5)*w,k=Math.abs(i-3.5)/3.5; F.bb(G,s-w/2+.02,s+w/2-.02,.08,2.7-k*k*.6,-.06,.06,shade(LAV,.14)); } [.5,1.7].forEach(y=>F.bb(G,GATE[0],GATE[1],y,y+.16,-.1,.12,C.K(LAV,.8))); bb(G,GX-.5,GX,3.1,3.35,g0-.1,g1+.1,shade(C.OAK[1],.1)); mesh(G); C.seamroof({...tl,x0:GX-.6,x1:GX+.1,z0:g0,z1:g1,y:3.35,h:.65,over:.28,kind:'gable',ax:'z',s:.35,band:0,fine:.55}); T.fountain();
    // lavender against the wall, two clipped bushes in the court
    const S=[],V=[]; [[2.7,6.5],[7.4,6.5]].forEach(([x,z])=>bush(S,x,0,z,.6,1.3,.6,9)); const lav=(x,z)=>{ bush(S,x,0,z,.22,.45,.22,2); for(let i=0;i<9;i++) V.push([at(GEO(.11,.42,.11),x+H.J(.3),.55+H.R()*.25,z+H.J(.3),H.J(.4),0,H.J(.4)),shade([138,104,176],.2)]); }; for(let z=-.7;z<2.0;z+=.55) lav(GX+.42,z); for(let x=0;x<7.6;x+=.6) lav(x,GZ+.4); mesh(S,m.leaf); mesh(V); }
  C.downpipe(MF,[MZ1-.4],LH+.4,ME-.9,{d:.32,r:.08});
  mesh(L); mesh(Q,m.sign);
},

// 1: stone footings and the first courses of rubble, stacks of stone and tile on site
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard}=H, C=FR(H), L=[], o={cols:RUB,len:.85,h:.42,gap:.05,v:.2}, {flip}=C, box=(x0,x1,z0,z1,h,hs=[])=>{ block(x0+.35,x1-.35,z0+.35,z1-.35,0,.4,m.slab); [[face('x',x1),z0,z1,h[0],[x1-.45,x1-.02,z0,z1]],[face('z',z1),x0,x1,h[1],[x0,x1,z1-.45,z1-.02]],[flip(face('x',x0)),z0,z1,h[2],[x0+.02,x0+.45,z0,z1]],[flip(face('z',z0)),x0,x1,h[3],[x0,x1,z0+.02,z0+.45]]].forEach(([f,a,b,t,[p,q,r,s]],i)=>{ if(!t) return; C.brick(f,a,b,0,t,{...o,holes:i?[]:hs}); block(p+.01,q-.01,r+.01,s-.01,0,(i===0&&hs.length?1.2:t)-.04,m.slab); }); };
  box(MX0,MX1,MZ0,MZ1,[1.26,1.68,2.1,2.1]); box(MX1,WX1,WZ0,WZ1,[1.68,1.26,0,1.68],[[WC-1.35,WC+1.35,1.3,9]]); box(TX0,TX1,TZ0,TZ1,[2.5,2.1,2.5,2.5]); block(MX1,LX1,LZ0,LZ1,0,.25,m.slab); PZ.forEach(z=>{ block(LX1-.7,LX1,z-PIER/2,z+PIER/2,0,.8,m.slab); C.brick(face('x',LX1),z-PIER/2,z+PIER/2,0,.84,{...o,len:.6}); });
  [[4.6,3.4,RUB],[4.6,.4,TERRA]].forEach(([x,z,q])=>{ bb(L,x-1.3,x+1.3,0,.16,z-.9,z+.9,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,x-1.2+i*.6,x-.63+i*.6,.16+k*.32,.45+k*.32,z-.8+j*.8,z-.04+j*.8,shade(pick(q),.2)); }); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-6+i*.4,-5.65+i*.4,.4+k*.25,.62+k*.25,-4,2,shade(pick(RAW),.2));
  mesh(L); siteboard(GX-.6,5.8,0);
},

// 2: rubble walls up, arch centring in the porch, the tower half way with its timber frame, every roof as bare rafters
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,siteboard,scaffold,bg,PI}=H, C=FR(H), RF=roofs, T=tools(H,C), L=[], W=()=>shade(pick(C.WOOD),.22), {flip}=C, o={cols:RUB,len:.9,h:.46,gap:.05,v:.2};
  bx(MX0+.1,MX1-.1,0,ME-.2,MZ0+.1,MZ1-.1,m.dark); C.brick(face('x',MX1),MZ0,MZ1,0,ME,{...o,holes:[...upH(C),PD,...C.holes(PW,WW,1.9),[WZ0,WZ1,0,WE-1]]}); C.brick(face('z',MZ1),MX0,MX1,0,ME,{...o,holes:C.holes(WF,WW,WH)}); C.brick(flip(face('x',MX0)),MZ0,MZ1,0,ME,{...o,holes:C.holes(BWF,WW,WH)}); C.brick(flip(face('z',MZ0)),MX0,MX1,0,ME,o);
  bx(MX1,WX1-.1,0,WE-1.1,WZ0+.1,WZ1-.1,m.dark); C.brick(face('x',WX1),WZ0,WZ1,0,WE-1,{...o,holes:[[WC-1.35,WC+1.35,1.3,9]]}); C.brick(face('z',WZ1),MX1,WX1,0,WE-1,{...o,holes:[...C.holes([ST],WW,WH),WD]}); C.brick(flip(face('z',WZ0)),MX1,TX0,0,WE-1,o); for(let x=0;x<WX1;x+=1.5) [WZ0+.2,WZ1-.2].forEach(z=>bb(L,x-.1,x+.1,WE-1.15,WE,z-.1,z+.1,W())); [WZ0+.2,WC,WZ1-.2].forEach(z=>bb(L,WX1-.3,WX1-.1,WE-1.15,WE,z-.1,z+.1,W()));
  bx(TX0+.1,TX1-.1,0,8.6,TZ0+.1,TZ1-.1,m.dark); T.T4.forEach(([f,a,b,c],i)=>C.brick(f,a,b,0,8.6,{...o,holes:i?[]:C.holes([[c,3.2]],.85,1.6)})); for(const x of [TX0+.15,TX1-.15]) for(const z of [TZ0+.15,TZ1-.15]) bb(L,x-.13,x+.13,8.5,TE,z-.13,z+.13,W()); for(const y of [TL,TE-.1]){ for(const z of [TZ0+.15,TZ1-.15]) bb(L,TX0,TX1,y-.2,y,z-.1,z+.1,W()); for(const x of [TX0+.15,TX1-.15]) bb(L,x-.1,x+.1,y-.2,y,TZ0,TZ1,W()); }
  bx(MX1,LX1,0,.25,LZ0,LZ1,m.slab); PZ.forEach(z=>{ bx(LX1-.6,LX1-.05,.2,3.6,z-PIER/2+.05,z+PIER/2-.05,m.dark); [face('x',LX1-.05),face('z',z+PIER/2-.05)].forEach(f=>C.brick(f,f.ax==='x'?z-PIER/2:LX1-.65,f.ax==='x'?z+PIER/2:LX1-.05,.25,3.6,{...o,len:.6})); }); PZ.slice(0,-1).forEach((z,i)=>{ const c=(z+PZ[i+1])/2,r=(PZ[i+1]-z-PIER)/2,y=LE-.35-r; for(let k=0;k<8;k++){ const a=PI*k/8,b=PI*(k+1)/8; L.push([bg([LX1-.35,y+Math.sin(a)*r,c-Math.cos(a)*r],[LX1-.35,y+Math.sin(b)*r,c-Math.cos(b)*r],.12,.12,4),W()]); } L.push([bg([LX1-.35,.25,c],[LX1-.35,y+r,c],.09,.09,4),W()]); }); bb(L,LX1-.5,LX1-.2,LE-.35,LE,LZ0,LZ1,W());
  C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.wing,step:1.2}); C.roofframe({...RF.porch,step:1.1}); C.roofframe({...RF.tower,step:.9}); bx(CHX-.9,CHX+.9,0,11,MZ1-.1,CHZ+.7,m.dark); [[face('z',CHZ+.75),CHX-.95,CHX+.95],[face('x',CHX+.95),MZ1,CHZ+.75],[flip(face('x',CHX-.95)),MZ1,CHZ+.75]].forEach(([f,a,b])=>C.brick(f,a,b,0,11.1,o));
  mesh(L); scaffold(face('z',WZ1+.1),LX1+.8,WX1,WE-1,.4); siteboard(GX-.6,5.8,0);
},

// 3: ochre render on the main block, rubble still bare on the wing, tiles half laid, the belfry open framing
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), {wash,arch,genoise}=T, L=[], W=()=>shade(pick(C.WOOD),.22), {flip}=C, o={cols:RUB,len:.9,h:.46,gap:.05,v:.2}, wv={style:'plain',k:1.1,q:BAND};
  block(MX0,MX1,MZ0,MZ1,0,ME+.1,m.slab); wash(face('x',MX1),MZ0,MZ1,ME+.1,{base:0,y0:0,holes:[[WZ0,WZ1,0,WE],PD,...upH(C),...C.holes(PW,WW,1.9)]}); wash(face('z',MZ1),MX0,MX1,ME+.1,{holes:C.holes(WF,WW,WH)}); wash(flip(face('x',MX0)),MZ0,MZ1,ME+.1); wash(flip(face('z',MZ0)),MX0,MX1,ME+.1); C.fenetres(face('x',MX1),UP.map(z=>[z,UY]),WW,WH,{...wv,shut:LAV}); C.fenetres(face('z',MZ1),WF,WW,WH,wv); [PD,...C.holes(PW,WW,1.9)].forEach(h=>face('x',MX1).bx(...h,0,.05,m.black)); genoise(face('x',MX1),WZ1+.4,MZ1+.1,ME-.2); C.roofframe({...RF.main,step:1.2,part:.6});
  bx(CHX-.9,CHX+.9,0,CHT-1,MZ1-.1,CHZ+.7,m.slab); [[face('z',CHZ+.75),CHX-.95,CHX+.95],[face('x',CHX+.95),MZ1,CHZ+.75],[flip(face('x',CHX-.95)),MZ1,CHZ+.75]].forEach(([f,a,b])=>wash(f,a,b,CHT-.9));
  block(MX1,WX1,WZ0,WZ1,0,WE,m.slab); C.brick(face('x',WX1),WZ0,WZ1,0,WE,{...o,holes:C.archholes([[WC,1.3]],2.7,4.0)}); C.archwins(face('x',WX1),[[WC,1.3]],2.7,4.0,{cols:RUB,ring:[BAND],glass:0}); C.brick(face('z',WZ1),MX1,WX1,0,WE,{...o,holes:[...C.holes([ST],WW,WH),WD]}); face('z',WZ1).bx(ST[0]-.6,ST[0]+.6,ST[1]-1,ST[1]+1,0,.05,m.black); face('z',WZ1).bx(...WD,0,.05,m.black); C.brick(flip(face('z',WZ0)),MX1,TX0,0,WE,o); C.roofframe({...RF.wing,step:1.1,part:.45});
  block(TX0,TX1,TZ0,TZ1,0,TL,m.slab); T.T4.forEach(([f,a,b,c],i)=>{ const w=i===0?[[c,3.2],[c,8.7]]:[]; wash(f,a,b,TL,{base:i===1?0:1,y0:WE,holes:C.holes(w,.85,1.6)}); if(!i) C.fenetres(f,w,.85,1.6,wv); C.brick(f,a,a+.8,TL,TL+1.7,{...o,len:.6}); C.brick(f,b-.8,b,TL,TL+1.7,{...o,len:.6}); }); for(const x of [TX0,TX1-.75]) for(const z of [TZ0,TZ1-.75]){ bx(x+.03,x+.72,TL,TL+1.65,z+.03,z+.72,m.slab); bb(L,x+.25,x+.5,TL+1.5,TE,z+.25,z+.5,W()); } for(const z of [TZ0+.37,TZ1-.37]) bb(L,TX0,TX1,TE-.25,TE,z-.12,z+.12,W()); for(const x of [TX0+.37,TX1-.37]) bb(L,x-.12,x+.12,TE-.25,TE,TZ0,TZ1,W()); C.roofframe({...RF.tower,step:.9});
  bx(MX1,LX1,0,.25,LZ0,LZ1,m.slab); T.piers(LE-.2); bx(LX1-.7,LX1,LE-.4,LE+.1,LZ0,LZ1,m.slab); C.wall(face('x',LX1),LZ0,LZ1,LE-.35,LE+.1,OCH,{tw:1.4,th:.5}); PZ.slice(0,-1).forEach((z,i)=>{ const w=PZ[i+1]-z-PIER; arch(face('x',LX1),(z+PZ[i+1])/2,LE-.35-w/2,w,{d0:-.66,top:LE-.33}); }); C.roofframe({...RF.porch,step:1});
  mesh(L); scaffold(face('z',WZ1+.1),LX1+.8,WX1,WE-1,.4); siteboard(GX-.6,5.8,0);
},

// burnt out: ochre render black at the ragged tops, tile roofs fallen through, the belfry down to two piers with its bell cage in the court
destroyed1(H){
  const {m,bb,bx,mesh,face,rubble,scorch,bg,block,shade,pick}=H, C=FR(H), RF=roofs, T=tools(H,C), L=[], {flip}=C, o={kind:OCH,keep:.8}, PQ=OCH.map(q=>C.K(q,.62));
  scorch(MX0,GX,TZ0,GZ-.5); block(MX0,MX1,MZ0,MZ1,0,.5,m.dark); block(MX1,WX1,WZ0,WZ1,0,.5,m.dark);
  C.brokenwall(face('x',MX1),MZ0,MZ1,s=>s<2?8.6-Math.abs(s)*.15:6.8+Math.sin(s)*1.1,{...o,holes:[...upH(C),PD]}); C.brokenwall(face('z',MZ1),MX0,MX1,s=>9.2-Math.abs(s-MC)*.7,{...o,holes:C.holes(WF,WW,WH)}); C.brokenwall(flip(face('x',MX0)),MZ0,MZ1,s=>7.8+Math.cos(s)*1.1,{...o,holes:C.holes(BWF,WW,WH)}); C.brokenwall(flip(face('z',MZ0)),MX0,MX1,s=>9.6-Math.abs(s-MC)*.4,o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>5.9-Math.abs(s-WC)*.4,{...o,holes:[[WC-1.35,WC+1.35,1.3,4.6]]}); C.brokenwall(face('z',WZ1),MX1,WX1,s=>4.4+Math.sin(s)*.9,{...o,holes:[...C.holes([ST],WW,WH),WD]}); C.brokenwall(flip(face('z',WZ0)),MX1,TX0,s=>4.2,o);
  { const S=[],q=()=>shade([176,162,138],.2),fr=(F,s,y)=>{ [-1,1].forEach(e=>F.bb(S,s+e*.62-.11,s+e*.62+.11,y-1,y+1,0,.36,q())); F.bb(S,s-.8,s+.8,y+.95,y+1.18,0,.42,q()); F.bb(S,s-.8,s+.8,y-1.18,y-.95,0,.44,q()); }; UP.slice(0,2).forEach(s=>fr(face('x',MX1),s,UY)); WF.forEach(([s,y],i)=>i!==3&&fr(face('z',MZ1),s,y)); fr(face('z',WZ1),...ST); mesh(S); C.shutters(face('x',MX1),[[UP[0],UY]],WW,WH,C.K(LAV,.6),{t:.24}); C.shutters(face('z',MZ1),[WF[0]],WW,WH,C.K(LAV,.6),{t:.24}); const w=1.35; for(let i=0;i<9;i++){ const a=Math.PI*i/9,b=Math.PI*(i+1)/9; face('x',WX1).bar(L,[WC-Math.cos(a)*1.5,3.95+Math.sin(a)*1.5],[WC-Math.cos(b)*1.5,3.95+Math.sin(b)*1.5],.3,.4,q()); } }
  C.brokenroof({...RF.main,y:ME-1.3,keep:.45,drop:7}); C.brokenroof({...RF.wing,y:WE-1.2,keep:.4,drop:4}); bx(CHX-.85,CHX+.85,0,CHT-.4,MZ1,CHZ+.65,m.dark); [[face('z',CHZ+.7),CHX-.95,CHX+.95],[face('x',CHX+.9),MZ1,CHZ+.75],[flip(face('x',CHX-.9)),MZ1,CHZ+.75],[flip(face('z',MZ1)),CHX-.95,CHX+.95]].forEach(([f,a,b])=>C.brokenwall(f,a,b,s=>CHT-.2,{...o,rough:.6}));
  // tower: shaft stands, two belfry piers left
  { bx(TX0+.2,TX1-.2,0,10.6,TZ0+.2,TZ1-.2,m.dark); const h=(z,x)=>10.8+(TX1-x)*.3+(TZ1-z)*.35; T.T4.forEach(([f,a,b,c],i)=>C.brokenwall(f,a,b,s=>i%2?h(i===1?TZ1:TZ0,s):h(s,i?TX0:TX1),{...o,holes:i===0?C.holes([[c,3.2],[c,8.7]],.85,1.6):i===1?C.holes([[c,9.3]],.85,1.6):[]})); [[TX0,TZ0,TE],[TX1-.8,TZ0,TE-1.2],[TX0,TZ1-.8,TE-1.8]].forEach(([x,z,y])=>{ bx(x+.08,x+.72,10.4,y-.1,z+.08,z+.72,m.dark); [face('x',x+.75),face('z',z+.75)].forEach(f=>C.wall(f,f.ax==='x'?z:x,(f.ax==='x'?z:x)+.8,11.4,y,PQ,{tw:.8,th:.9})); [flip(face('x',x)),flip(face('z',z))].forEach(f=>C.wall(f,f.ax==='x'?z:x,(f.ax==='x'?z:x)+.8,11.4,y,PQ,{tw:.8,th:.9})); });
    const B=[]; for(let s=TZ0+.2;s<TZ0+2;s+=.9) face('x',TX1).bb(B,s+.04,s+.86,10.0,10.26,.16,.34,[255,255,255]); mesh(B,m.team); C.brokenroof({...RF.tower,x0:3.2,x1:6.2,z0:-.4,z1:2.6,y:.5,h:1.7,keep:.6,drop:.4});
    const n0=H.root.children.length; T.cage(0,0,0,[40,38,36]); const kids=H.root.children.slice(n0),g=H.group(6.9,1.0,3.2); kids.forEach(k=>g.add(k)); g.rotation.set(0,.5,1.35); }
  { bx(MX1,LX1,0,.25,LZ0,LZ1,m.dark); T.piers(LE-.4,PQ,PZ.slice(0,2)); T.piers(2.4,PQ,[PZ[2]]); T.piers(1.3,PQ,[PZ[3]]); bx(LX1-.65,LX1-.05,LE-.42,LE,PZ[0]-.3,PZ[1]+.5,m.slab); C.wall(face('x',LX1),PZ[0]-.3,PZ[1]+.5,LE-.42,LE,PQ,{tw:.8,th:.5}); const w=PZ[1]-PZ[0]-PIER; T.arch(face('x',LX1),(PZ[0]+PZ[1])/2,LE-.35-w/2,w,{d0:-.6,top:LE-.33,cols:PQ,ring:C.K(BAND,.66)}); }
  { const RQ=RUB.map(q=>C.K(q,.66)),wl=(F,a,b,h)=>C.brick(F,a,b,0,h,{cols:RQ,len:.8,h:.42,gap:.05,v:.2,d1:.12}); bx(GX-.4,GX,0,GH,WZ1,2.2,m.slab); wl(face('x',GX),WZ1,2.2,GH); bx(1,GX,0,1.3,GZ-.4,GZ,m.slab); wl(face('z',GZ),1,GX,1.3); bx(GX-.55,GX,0,2.6,GATE[1],GATE[1]+.5,m.slab); C.wall(face('x',GX),GATE[1],GATE[1]+.5,0,2.6,PQ,{tw:.8,th:.9}); }
  mesh(L); C.tilefall(LX1+.2,GX-1,3.6,7,24,'tile'); rubble(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,3.0,120,{ember:.08}); rubble(MX1,WX1-.5,WZ0+.5,WZ1-.5,2.2,60,{ember:.06});
},

// low heap of rubble stone, ochre render and tile, the tower stump at its corner, the fountain basin
destroyed2(H){
  const {m,bg,bb,bx,mesh,face,rubble,scorch,shade,pick,block,J,R}=H, C=FR(H), T=tools(H,C), L=[], {flip}=C, o={kind:OCH,rough:.8,keep:.8}, HEAP={cols:[...RUB.map(q=>C.K(q,.7)),...OCH.map(q=>C.K(q,.72)),[164,92,64],[146,78,56],[60,52,46]]};
  scorch(MX0,GX,TZ0,GZ-.5); block(MX0,MX1,MZ0,MZ1,0,.5,m.dark); block(MX1,WX1,WZ0,WZ1,0,.5,m.dark);
  C.brokenwall(flip(face('x',MX0)),MZ0,MZ1,s=>2.2,o); C.brokenwall(flip(face('z',MZ0)),MX0,MX1,s=>2.4,o); C.brokenwall(face('z',MZ1),MX0,MX1,s=>1.5+Math.max(0,1.6-Math.abs(s-CHX))*1.2,o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>1.4,o); bx(TX0+.2,TX1-.2,0,2.2,TZ0+.2,TZ1-.2,m.dark); T.T4.forEach(([f,a,b])=>C.brokenwall(f,a,b,s=>3.0,o));
  for(let i=0;i<14;i++){ const x=-6+R()*12,z=-4+R()*8,a=R()*3.14,l=1.1+R(),y=.9+R()*1.2; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.9),z+Math.sin(a)*l],.14,.14,5),shade(pick(CHAR),.3)]); }
  bx(GX-.4,GX,0,.8,WZ1,1.6,m.slab); C.brick(face('x',GX),WZ1,1.6,0,.84,{cols:RUB.map(q=>C.K(q,.66)),len:.8,h:.42}); bx(LX1-.7,LX1,0,1.4,PZ[0]-.3,PZ[0]+.3,m.slab); T.fountain(0,C.burn(C.LIME));
  mesh(L); rubble(MX0+.2,MX1+.6,MZ0+.2,MZ1-.2,3.0,300,HEAP); rubble(MX1,WX1-.2,WZ0+.2,LZ1-4,2.0,170,HEAP); C.tilefall(MX0+.5,GX-1,MZ0+.5,MZ1,110,'tile',1.8);
}});
}
