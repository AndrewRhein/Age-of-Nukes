// Israeli power station (il-power), 4 × 4 tiles: the same plan as `power`. Kept: two cooling towers at the back with the chimney between them,
// the long turbine hall with its louvred lantern and the yellow bolt to the sun, the taller boiler house with its open top and stair tower, the
// flue duct, the transformer yard with its gantry on the sunny side, the red aviation lights that flash.
// Israeli: coastal station in sand and white. Sand-coloured cooling towers with a white crown, a white chimney with ochre bands, a sand hall between
// white concrete frames under a flat roof full of black solar panels, sun-shade slabs over the tall glass, a boiler house in sand and blue-grey louvres
// with an open concrete frame on top and the board תחנת כוח (power station), a white stair tower with round corners and a ladder window, T-walls.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, TA=[-11,-12.2], TB=[11,-12.2], T0=4.2, TT=36, TN=32, TROWS=18, RW=5.6, YW=26, TBB=17.3;   // towers: centres, shell foot and top, panels round, rows, waist
const tr=y=>RW*Math.sqrt(1+((y-YW)/TBB)**2), R0=tr(T0);                                         // shell radius at a height
const HX0=-12, HX1=9, HZ0=3, HZ1=15, HE=18.4, ZC=(HZ0+HZ1)/2;                                   // turbine hall: box, roof slab
const BX0=-22, BX1=-12, BZ0=-1, BZ1=15, BH=24, BT=31;                                           // boiler house: closed up to BH, open concrete frame to BT
const CX=0, CZ=-13.4, CH=50, CR=1.7, DUZ=1;                                                     // chimney
const YX0=11, YX1=22, YZ0=-1.5, YZ1=18.6, TRZ=13.2, TRX=[14.3,19.5];                            // transformer yard and the two transformers
const DZ=[4.4,8.4], DH=7.4;                                                                     // turbine hall door on +X
const BAYS=[-9.5,-4.1,1.3,6.5], BW=3.7, GY=[4.4,15.2];                                          // glass bays of the hall: middles, width, heights
const LX0=-9.2, LX1=6.6;                                                                        // lantern on the hall roof
const hall={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, boil={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1}, stair={x0:-21.6,x1:-17.4,z0:BZ1-.2,z1:BZ1+3.4,r:{pp:1.5,np:1.5}}, SH=BT+2.4;
const RF={ hall:{kind:'flat',...hall,y:HE,over:.5,p:.9,ax:'x'}, boil:{kind:'flat',...boil,y:BT,over:.45,p:.9,ax:'z'}, stair:{kind:'flat',...stair,y:SH,over:.22,p:.45,bh:.28,t:1.6} };
const OCH=[204,158,92], DK=[52,60,66], LT=[255,226,160], XF=[138,154,162];

// one cooling tower: rows of lapped panels in and out, V legs, basin. rows/hf limit how much stands; burnt uses scorched colours
function tower(H,C,cx,cz,{rows=TROWS,hf=null,burnt=0,band=1,rim=1,legs=1,form=0,core=1,water=1}={}){
  const {THREE,m,GEO,mesh,bg,shade,pick,add,cy,at}=H, n=TN, dh=(TT-T0)/TROWS, L=[], I=[], SA=burnt?C.soot(C.SAND):[[222,206,170],[214,197,160],[229,214,181]], WB=burnt?C.soot(C.WHITEB):C.WHITEB, BT1=burnt?C.soot(C.BETON):C.BETON;
  for(let j=0;j<rows;j++){ const ya=T0+j*dh, yb=ya+dh, ra=tr(ya), rb=tr(yb), rm=(ra+rb)/2, a=Math.atan2(rb-ra,dh), len=Math.hypot(dh,rb-ra), pal=j>=TROWS-5?WB:SA;
    for(let i=0;i<n;i++){ if(hf&&j>=hf(i)) continue; const t=(i+(j%2)/2)/n*2*PI, put=(w,h,d,r,q,A)=>{ const g=GEO(w,h,d); g.rotateX(a); g.rotateY(t); g.translate(cx+Math.sin(t)*r,(ya+yb)/2,cz+Math.cos(t)*r); A.push([g,q]); };
      put(2*rm*Math.tan(PI/n)-.07,len-.08,.3,rm,shade(pick(pal),.08),L); put(2*(rm-.42)*Math.tan(PI/n)+.04,len+.02,.2,rm-.42,shade(burnt?[58,54,48]:[132,127,114],.2),I); } }
  if(L.length){ mesh(L); mesh(I); }
  if(legs){ const G=[], q=burnt?[88,82,72]:C.WHITEB[1]; for(let i=0;i<n;i++){ const t=i/n*2*PI, s=PI/n, P=k=>[cx+Math.sin(k)*(R0+.1),.9,cz+Math.cos(k)*(R0+.1)], Tp=[cx+Math.sin(t)*R0,T0,cz+Math.cos(t)*R0]; G.push([bg(P(t-s),Tp,.24,.24,5),q],[bg(P(t+s),Tp,.24,.24,5),q]); }
    for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; G.push([at(GEO(2*R0*Math.tan(PI/n)+.05,.5,.7),cx+Math.sin(t)*R0,T0-.05,cz+Math.cos(t)*R0,0,t,0),shade(BT1[1],.06)]); } mesh(G); if(core) add(cy(R0-.9,R0-.9,T0-1,24),m.black,cx,(T0+1)/2,cz); }
  { const B=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI; B.push([at(GEO(2*(R0+.9)*Math.tan(PI/40)-.06,1.1,.5),cx+Math.sin(t)*(R0+.9),.55,cz+Math.cos(t)*(R0+.9),0,t,0),shade(pick(BT1),.1)]); } if(water||burnt) B.push([at(cy(R0+.7,R0+.7,.8,40),cx,.4,cz),burnt?[40,40,38]:[54,86,94]]); else { B.push([at(cy(R0+.7,R0+.7,.5,40),cx,.25,cz),[60,60,58]]); for(let a=-R0;a<R0;a+=2.3) for(let b=-R0;b<R0;b+=1.5) if(Math.hypot(a+1.15,b+.75)<R0) B.push([at(GEO(2.2,.3,1.4),cx+a+1.15,.6,cz+b+.75),shade(pick(C.DECK),.12)]); } mesh(B); }
  if(rows>=TROWS-2&&!burnt){ const F=[]; F.push([at(cy(R0-1,R0-1,.2,24),cx,T0+.2,cz),[78,82,80]]); for(let k=-3;k<=3;k++) F.push([at(GEO(.2,.25,2*(R0-1.4)*Math.cos(Math.asin(Math.abs(k)/4.2))),cx+k*2,T0+.4,cz),[60,62,60]]); mesh(F); }
  if(rows>=TROWS&&rim){ const top=tr(TT), Rm=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; Rm.push([at(GEO(2*(top+.1)*Math.tan(PI/n)+.04,.5,.55),cx+Math.sin(t)*(top+.05),TT+.25,cz+Math.cos(t)*(top+.05),0,t,0),shade(C.WHITEB[2],.06)]); } mesh(Rm);
    const Q=[]; [0,PI/2,PI,1.5*PI].forEach(t=>Q.push([at(GEO(.5,.4,.5),cx+Math.sin(t)*(top+.05),TT+.7,cz+Math.cos(t)*(top+.05)),[255,70,40]])); const g=H.group(0,0,0); g.name='beacon'; add(H.merge(Q),m.sign,0,0,0,g); }
  if(band&&rows>=TROWS-1){ const y=T0+(TROWS-5)*dh, r=tr(y)+.2, T=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; T.push(at(GEO(2*r*Math.tan(PI/n)-.12,.6,.16),cx+Math.sin(t)*r,y,cz+Math.cos(t)*r,0,t,0)); } add(H.merge(T),m.team); }
  // climbing formwork: a yellow work ring and a dark shutter band round the top course
  if(form){ const y=T0+rows*dh, r=tr(y), F=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI,s=(k,h,d,e,dy,q)=>F.push([at(GEO(2*(r+k)*Math.tan(PI/n),h,d),cx+Math.sin(t)*(r+e),y+dy,cz+Math.cos(t)*(r+e),0,t,0),q]); s(.9,.14,1.2,.7,-.4,[196,150,92]); s(.3,1.6,.14,.25,.6,[60,64,66]); s(1.3,.12,.1,1.3,.6,[224,170,40]); } mesh(F); }
}

const kit=H=>{
  const C=IL(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,glaze,bx,add,hazard,shutter,lattice,YEL}=H;
  const FX=face('x',HX1), FZ=face('z',HZ1), GX=face('x',BX1), GZ=face('z',BZ1);
  // long side of the hall: concrete foot, sand render, white frames, tall glass under lying sun-shade slabs. x0 = where the finished part starts
  const hallwall=(x0=HX0,{glass=1}={})=>{ const S=BAYS.filter(s=>s-BW/2>x0-.2), w=BW/2, hs=S.map(s=>[s-w,s+w,...GY]), L=[]; S.forEach(s=>{ if(glass) glaze(FZ,s-w,s+w,...GY,3,8,{warm:.18,fr:0}); else FZ.bx(s-w,s+w,...GY,0,.05,m.black); [7.1,9.8,12.5,GY[1]].forEach(y=>FZ.bb(L,s-w-.1,s+w+.1,y-.14,y+.14,.1,.95,shade(pick(C.WHITEB),.06))); FZ.bb(L,s-w-.15,s+w+.15,GY[0]-.35,GY[0],0,.6,C.WHITEB[1]); });
    C.wall(FZ,x0,HX1,.02,2.2,'conc'); C.wall(FZ,x0,HX1,2.2,HE-.25,'sand',{holes:hs}); [HX0+.4,-6.8,-1.4,4,HX1-.4].filter(s=>s>=x0).forEach(s=>{ for(let y=0;y<HE-.4;y+=2.27) FZ.bb(L,s-.42,s+.42,y+.015,Math.min(HE-.3,y+2.27)-.015,0,.7,shade(pick(C.WHITEB),.08)); }); mesh(L); };
  const DOOR=[DZ[0]-.8,DZ[1]+.8,0,DH+.7];
  const hallfront=()=>{ const L=[]; C.wall(FX,HZ0,HZ1,.02,2.2,'conc',{holes:[DOOR]}); C.wall(FX,HZ0,HZ1,2.2,HE-.25,'sand',{holes:[DOOR]}); [HZ0+.42,HZ1-.42].forEach(s=>{ for(let y=0;y<HE-.4;y+=2.27) FX.bb(L,s-.42,s+.42,y+.015,Math.min(HE-.3,y+2.27)-.015,0,.6,shade(pick(C.WHITEB),.08)); }); mesh(L); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HE-.25,'sand',{k:1.2}); };
  const doorframe=(open=0)=>{ if(!open) shutter(FX,DZ[0],DZ[1],.1,DH,[152,172,182]); else FX.bx(DZ[0],DZ[1],.05,DH,0,.06,m.black); hazard(FX,DZ[0]-.6,DZ[0],0,DH+.1,0,.6,1); hazard(FX,DZ[1],DZ[1]+.6,0,DH+.1,0,.6,1); C.brow(FX,DZ[0]-1,DZ[1]+1,DH+.05,{d:1.3,h:.5}); };
  // dark board with the yellow bolt
  const bolt=(y0=10.2,y1=16.4)=>{ const c=ZC,a=c-2.9,b=c+2.9,ym=(y0+y1)/2,L=[],K=[],S=[],n=5; for(let i=0;i<n;i++) for(let j=0;j<4;j++) FX.bb(K,a+i*(b-a)/n+.01,a+(i+1)*(b-a)/n-.01,y0+j*(y1-y0)/4+.01,y0+(j+1)*(y1-y0)/4-.01,.05,.3,shade([44,50,52],.1)); mesh(K); [[a-.3,b+.3,y1,y1+.3],[a-.3,b+.3,y0-.3,y0],[a-.3,a,y0,y1],[b,b+.3,y0,y1]].forEach(q=>FX.bb(L,...q,0,.48,C.WHT)); mesh(L); FX.bar(S,[c+1.4,y1-.55],[c-.4,ym+.3],.95,.2,[244,196,44]); FX.bar(S,[c-.95,ym+.4],[c+.95,ym-.4],.85,.2,[244,196,44]); FX.bar(S,[c+.4,ym-.3],[c-1.4,y0+.55],.95,.2,[244,196,44]); S.forEach(e=>e[0].translate(.32,0,0)); mesh(S,m.sign); };
  // field of black solar panels on racks, tilted to the sun; burnt = scorched, keep = share left
  const field=(x0,x1,z0,z1,y,{keep=1,burnt=0}={})=>{ const G=[],L=[],n=Math.max(1,Math.round((x1-x0)/2.5)),k=Math.max(1,Math.round((z1-z0)/1.25)),e=(x1-x0)/n,f=(z1-z0)/k,a=-.46; for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(H.R()>keep) continue; const x=x0+(i+.5)*e,z=z0+(j+.5)*f,put=(g,dx,q,M)=>{ g.translate(0,dx,0); g.rotateZ(a); g.translate(x,y+.75,z); M.push([g,q]); }; put(GEO(1.95,.1,f-.08),0,shade(C.ALU,.08),L); [-1,1].forEach(s=>[-1,1].forEach(t=>{ const g=GEO(.86,.06,(f-.08)/2-.12); g.translate(s*.45,0,t*(f-.08)/4); put(g,.07,shade(burnt?[36,34,32]:C.SOLAR,.3),G); })); } if(!burnt) for(let i=0;i<n;i++){ const x=x0+(i+.5)*e; bb(L,x+.55,x+.65,y,y+.5,z0,z1,[150,156,158]); bb(L,x-.72,x-.62,y,y+1.05,z0,z1,[196,196,188]); } if(L.length) mesh(L); if(G.length) mesh(G); };
  // louvred lantern along the middle of the roof
  const lantern=y=>{ block(LX0,LX1,ZC-1.3,ZC+1.3,y,y+2,m.slab); C.louvres(face('z',ZC+1.3),LX0,LX1,y+.35,y+1.9,{post:2.6}); C.louvres(face('x',LX1),ZC-1.3,ZC+1.3,y+.35,y+1.9,{post:2.6}); C.louvres(flip(face('z',ZC-1.3)),LX0,LX1,y+.35,y+1.9,{post:2.6}); const L=[]; for(let i=0;i<8;i++) for(let j=0;j<2;j++) bb(L,LX0-.4+i*(LX1-LX0+.8)/8+.02,LX0-.4+(i+1)*(LX1-LX0+.8)/8-.02,y+2,y+2.25,ZC-1.75+j*1.75+.02,ZC+j*1.75-.02,shade(pick(C.STEELB),.12)); mesh(L); };
  // boiler house, closed part up to h: concrete foot, sand, a big field of steel louvres on the shaded front, white frames
  const LV=[BX1-3.9-.0,BX1-1.0,4.2,20.4], boiler=(h=BH,{win=1}={})=>{ const lv=h>21, L=[], up=[BZ0+1.4,HZ0-.6,6,17]; C.wall(GZ,BX0,BX1,.02,2.2,'conc'); C.wall(GZ,BX0,BX1,2.2,h-.05,'sand',{holes:lv?[LV]:[]}); if(lv){ if(win) C.louvres(GZ,...LV,{step:.5,post:1.5}); else GZ.bx(...LV,0,.05,m.black); } C.wall(GX,BZ0,HZ0,.02,Math.min(h,HE),'sand',{holes:lv?[up]:[]}); if(lv){ if(win) C.louvres(GX,...up,{step:.5,post:1.3}); else GX.bx(...up,0,.05,m.black); } if(h>HE) C.wall(GX,BZ0,BZ1,HE-.3,h-.05,'sand'); C.wall(flip(face('x',BX0)),BZ0,BZ1,.02,h-.05,'sand',{k:1.2}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,h-.05,'sand',{k:1.2});
    const pier=(F,s,y0)=>{ for(let y=y0;y<h-.1;y+=2.4) F.bb(L,s-.42,s+.42,y+.015,Math.min(h,y+2.4)-.015,0,.6,shade(pick(C.WHITEB),.08)); }; pier(GZ,BX1-.42,0); pier(GZ,BX0+.2,0); pier(GX,BZ1-.42,HE-.2); pier(GX,BZ0+.42,0); for(let s=BX0;s<BX1-.1;s+=2.5) GZ.bb(L,s+.01,s+2.49,h-.5,h+.1,0,.7,shade(pick(C.WHITEB),.06)); if(h>HE) for(let s=BZ0;s<BZ1-.1;s+=2.67) GX.bb(L,s+.01,s+2.65,h-.5,h+.1,0,.7,shade(pick(C.WHITEB),.06)); mesh(L); };
  // open concrete frame above it with the boiler drum, pipes, a mid floor with yellow rails
  const frame=(o={})=>{ const s={x0:BX0+.1,x1:BX1-.1,z0:BZ0+.1,z1:BZ1-.1}; C.cframe(s,[BT-.4],{y0:BH,nx:2,nz:4,w:.75,slabs:0,props:0,...o}); };
  const topgear=()=>{ const S=[],y=BH+.2,xm=(BX0+BX1)/2,zm=(BZ0+BZ1)/2,D=[]; [y,y+3.3].forEach((h,k)=>{ [.6,1.15].forEach(q=>{ S.push([bg([BX1-.1,h+q,BZ0],[BX1-.1,h+q,BZ1],.06,.06,4),YEL],[bg([BX0,h+q,BZ1-.1],[BX1,h+q,BZ1-.1],.06,.06,4),YEL]); }); if(k) for(let i=0;i<8;i++) bb(S,BX0+.5+i*1.15,BX0+1.55+i*1.15,h-.16,h,BZ0+.5,BZ1-.5,shade(C.STEELB[1],.15)); }); mesh(S);
    D.push([at(cy(1.35,1.35,10,18),xm,BT-2.2,zm,PI/2),[222,224,218]]); [-5,5].forEach(o=>D.push([at(new THREE.SphereGeometry(1.35,14,10),xm,BT-2.2,zm+o),[222,224,218]])); [-3.4,0,3.4].forEach(o=>[-1.6,1.6].forEach(p=>D.push([at(cy(.4,.4,BT-2.2-BH,10),xm+p,(BT-2.2+BH)/2,zm+o),shade(C.STEELB[0],.1)]))); mesh(D); };
  const stairs=(h=SH,{glass=1}={})=>{ const F=face('z',stair.z1),X=face('x',stair.x1),c=(stair.x0+stair.x1)/2,hs=[]; if(glass) hs.push(C.thermo(F,c,3.8,h-1.8,{w:1.7,d:.5,step:1.05,warm:.2})); else { hs.push([c-.9,c+.9,3.8,h-1.8]); F.bx(c-.9,c+.9,3.8,h-1.8,0,.05,m.black); } C.box(stair,.02,h,'white',{hz:[...hs,[c-.8,c+.8,0,2.9]],hZ:0,len:1.4,h:1.3}); C.doors(F,c,1.3,2.6); C.brow(F,c-1.2,c+1.2,3.0,{d:1.1}); };
  // chimney of pale concrete rings with ochre bands, platforms, ladder. h = height reached
  const chimney=(h=CH,{done=1,cols=C.WHITEB}={})=>{ const L=[],n=Math.round(h/1.5),e=h/n; for(let j=0;j<n;j++){ const y=(j+.5)*e,o=done&&((y>CH-16.5&&y<CH-13)||(y>CH-9.5&&y<CH-6)||(y>CH-23.5&&y<CH-20)); L.push([at(cy(CR,CR,e-.08,16),CX,y,CZ),o?shade(OCH,.1):shade(pick(cols),.1)]); } mesh(L); add(cy(CR-.1,CR-.1,h-.2,12),m.black,CX,h/2,CZ); C.solid({x0:CX-2.6,x1:CX+2.6,z0:CZ-2.6,z1:CZ+2.6},0,1.4,m.slab); if(!done) return; add(cy(CR+.16,CR+.16,.4,14),m.dark,CX,h,CZ); add(cy(CR+.08,CR+.08,1.5,14),m.team,CX,h-2.4,CZ);
    const K=[]; [36,CH-4.6].forEach(y=>{ K.push([at(cy(CR+1,CR+.9,.22,12),CX,y-.1,CZ),shade(C.STEELB[1],.1)]); for(let i=0;i<12;i++){ const t=i/12*2*PI,u=(i+1)/12*2*PI,r=CR+.95; [.6,1.1].forEach(q=>K.push([bg([CX+Math.sin(t)*r,y+q,CZ+Math.cos(t)*r],[CX+Math.sin(u)*r,y+q,CZ+Math.cos(u)*r],.05,.05,4),YEL])); K.push([bg([CX+Math.sin(t)*r,y,CZ+Math.cos(t)*r],[CX+Math.sin(t)*r,y+1.1,CZ+Math.cos(t)*r],.05,.05,4),YEL]); } }); for(let y=1.6;y<CH-.5;y+=.55) bb(K,CX+CR+.25,CX+CR+.4,y,y+.09,CZ-.4,CZ+.4,DK); [-.42,.42].forEach(o=>bb(K,CX+CR+.22,CX+CR+.42,1.4,CH,CZ+o-.06,CZ+o+.06,DK)); mesh(K); };
  // steel duct from the boiler house to the chimney on concrete legs
  const duct=()=>{ const L=[],y0=24.6,y1=27,z=DUZ,q=()=>shade(pick(C.STEELB),.1); for(let x=BX1;x<CX+1.2-.1;x+=1.32) bb(L,x+.02,Math.min(CX+1.2,x+1.3),y0,y1,z-1.2,z+1.2,q()); for(let s=CZ+CR;s<z-1.3;s+=1.36) bb(L,CX-1.2,CX+1.2,y0,y1,s+.02,Math.min(z-1.2,s+1.34),q()); for(let x=BX1+1.32;x<CX+1.2;x+=1.32) bb(L,x-.09,x+.09,y0-.12,y1+.12,z-1.32,z+1.32,C.K(C.STEELB[3],.8)); for(let s=CZ+CR+1.36;s<z-1.3;s+=1.36) bb(L,CX-1.32,CX+1.32,y0-.12,y1+.12,s-.09,s+.09,C.K(C.STEELB[3],.8)); [[-6,z],[CX,z]].forEach(([x,s])=>{ [-1,1].forEach(a=>{ for(let y=0;y<y0-.5;y+=2.5) bb(L,x+a*1.2-.32,x+a*1.2+.32,y+.01,Math.min(y0-.4,y+2.5)-.01,s-.4,s+.4,shade(pick(C.WHITEB),.1)); }); [8,16,y0-.4].forEach(y=>bb(L,x-1.5,x+1.5,y-.5,y,s-.35,s+.35,shade(C.WHITEB[1],.06))); bb(L,x-1.6,x+1.6,y0-.4,y0,s-1.4,s+1.4,C.WHITEB[2]); }); mesh(L); };
  const pads=()=>TRX.forEach(x=>bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab));
  const xfm=(x,full=1)=>{ const z=TRZ,T=[]; bb(T,x-1.5,x+1.5,.6,4.0,z-1.8,z+1.8,XF); bb(T,x-1.6,x+1.6,4.0,4.25,z-1.9,z+1.9,C.K(XF,.86)); [-1,1].forEach(s=>{ for(let k=0;k<9;k++) bb(T,x-1.35+k*.32,x-1.27+k*.32,.9,3.7,z+s*1.8,z+s*2.55,C.K(XF,1.12)); bb(T,x-1.45,x+1.45,3.7,3.82,z+s*1.8,z+s*2.6,C.K(XF,.86)); }); if(full){ T.push([at(cy(.55,.55,3.2,12),x-.9,4.95,z,PI/2),[224,224,216]]); [-1.2,1.2].forEach(o=>T.push([bg([x-.9,4.2,z+o],[x-.9,4.5,z+o],.1,.1,4),C.K(XF,.8)])); [-1,0,1].forEach(o=>{ T.push([at(cy(.18,.22,3.2,10),x+.7,5.85,z+o*1.05),[206,170,130]]); for(let k=0;k<7;k++) T.push([at(cy(.36,.36,.12,10),x+.7,4.5+k*.42,z+o*1.05),[176,112,78]]); T.push([at(cy(.14,.14,.4,8),x+.7,7.6,z+o*1.05),[150,152,150]]); }); } mesh(T); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const slabs=(mt=m.slab)=>{ block(HX0,HX1,HZ0,HZ1,0,.5,mt); block(BX0,BX1,BZ0,BZ1,0,.5,mt); };
  return {C,flip,FX,FZ,GX,GZ,hallwall,hallfront,doorframe,bolt,field,lantern,boiler,frame,topgear,stairs,chimney,duct,pads,xfm,inn,slabs};
};

registerBuilding({ id:'il-power', name:'Israeli Power Station', role:'Makes power, factories work faster · 4 × 4 tiles', dist:122, ty:19, seed:83,
// in the game the red aviation lights round the chimney top and the two tower rims flash: on for a second, off for a second.
anim:{ frames:8, fps:4, run(root,t){ root.traverse(o=>{ if(o.name==='beacon') o.visible=t<.5; }); } },

build(H){
  const K=kit(H), {C,FX,FZ,GX}=K, {add,m,cy,at,bg,bb,bx,shade,pick,face,unit,mesh,GEO,block,lattice,merge,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  tower(H,C,...TA); tower(H,C,...TB);

  // ---------- turbine hall: sand between white frames, solar field on the flat roof, bolt over the door ----------
  { block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); K.hallwall(); K.hallfront(); K.doorframe(); K.bolt(); const y=C.seamroof(RF.hall).top; K.lantern(y); K.field(HX0+2.0,HX1-.8,HZ1-4.3,HZ1-.6,y); K.field(HX0+2.0,HX1-.8,HZ0+.7,HZ0+4.2,y); C.downpipe(FZ,[HX0+1.15,HX1-1.15],.1,HE-1,{d:.3}); [-6.8,-1.4,4].forEach(s=>lampAt(FZ,s,3.6)); [DZ[0]+.6,DZ[1]-.6].forEach(s=>lampAt(FX,s,DH+1.3)); lampAt(FX,HZ1-2.4,4.4);
    C.doors(FX,HZ1-2.4,1.5,2.7); bx(HX1,YX0+1,0,.12,DZ[0]-.4,DZ[1]+.4,m.slab); [DZ[0]+.9,DZ[1]-.9].forEach(z=>bb(L,HX1,YX0+1,.12,.3,z-.08,z+.08,[90,94,96])); }

  // ---------- boiler house: sand and louvres, open concrete frame with the drum, name board, white stair tower ----------
  { block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); K.boiler(); bx(BX0,BX1,BH-.1,BH+.15,BZ0,BZ1,m.deck); K.frame(); K.topgear(); const y=C.seamroof(RF.boil).top; C.solar(-13.9,4,y,{n:4,k:1.4}); unit(-18.6,y,3.4,3,1.4,4,2); C.coolers(-14.2,12.2,y,{n:2,k:1.35}); C.aerials(-20.6,-.0,y,{n:2,h:4,ax:'z'});
    C.hsign(GX,7,BH-2.55,'תחנת כוח',{size:1.95,pad:.7}); K.stairs(); const t=C.seamroof(RF.stair).top; C.solar(-19.5,16.4,t,{n:1,k:1.1}); }

  // ---------- flue duct and chimney between the towers ----------
  K.duct(); K.chimney(); { const A=[]; [[CX+CR+.2,CZ],[CX-CR-.2,CZ],[CX,CZ+CR+.2]].forEach(([x,z])=>A.push([at(GEO(.4,.4,.4),x,CH-.6,z),[255,70,40]])); const g=H.group(0,0,0); g.name='beacon'; add(merge(A),m.sign,0,0,0,g); }

  // ---------- transformer yard: two transformers with a fire wall, breakers, switchgear gantry, T-walls and fence ----------
  { K.pads(); TRX.forEach(x=>K.xfm(x)); { const x0=(TRX[0]+TRX[1])/2-.35,x1=x0+.7; block(x0,x1,TRZ-3,TRZ+3,0,6,m.slab); C.wall(face('z',TRZ+3),x0,x1,.05,6,'conc',{len:1}); C.wall(face('x',x1),TRZ-3,TRZ+3,.05,6,'conc'); bb(L,x0-.1,x1+.1,6,6.25,TRZ-3.1,TRZ+3.1,C.WHITEB[1]); }
    { const y=7.4,q=[176,190,196]; bb(L,HX1,TRX[1]-1.6,y,y+.9,TRZ-3.4,TRZ-2.6,q); for(let x=HX1+.6;x<TRX[1]-1.6;x+=.9) bb(L,x,x+.1,y-.05,y+.95,TRZ-3.45,TRZ-2.55,C.K(q,.75)); TRX.forEach(x=>bb(L,x-1.8,x-1.0,4.2,y,TRZ-3.4,TRZ-2.6,q)); [10.6,12.6,16.9].forEach(x=>bb(L,x-.12,x+.12,0,y,TRZ-3.12,TRZ-2.88,C.STEELB[3])); }
    { const z=1.2,xa=YX0+1.4,xb=YX1-.6,hG=15,G=[],W=[214,222,224]; [xa,xb].forEach(x=>lattice(G,[x,0,z],[x,hG,z],[1,0,0],[0,0,1],.55,W,.12)); lattice(G,[xa-.6,hG-.55,z],[xb+.6,hG-.55,z],[0,1,0],[0,0,1],.55,W,.12); [xa,xb].forEach(x=>bb(G,x-.9,x+.9,0,.4,z-.9,z+.9,C.BETON[1])); mesh(G);
      const P=[],ph=[xa+2.2,(xa+xb)/2,xb-2.2],IN=[176,112,78]; ph.forEach((x,k)=>{ for(let i=0;i<6;i++) P.push([at(cy(.3,.3,.12,10),x,hG-1.4-i*.34,z),IN]); P.push([bg([x,hG-1.1,z],[x,hG-3.4,z],.06,.06,4),[150,150,146]]); const bz=6.4; P.push([bg([x,hG-3.4,z],[x,6.4,bz],.06,.06,4),[60,60,58]],[at(GEO(.9,1.3,.9),x,2.6,bz),[186,196,200]],[at(cy(.14,.14,2,8),x,.95,bz),[150,152,150]]); for(let i=0;i<5;i++) P.push([at(cy(.3,.3,.12,10),x,3.4+i*.38,bz),IN]); P.push([bg([x,5.3,bz],[x,6.4,bz],.06,.06,4),[150,150,146]]); const T=TRX[k<2?0:1]+.7,Tz=TRZ+(k-1)*1.05; P.push([bg([x,6.4,bz],[T,7.8,Tz],.06,.06,4),[60,60,58]]); if(k===1) P.push([bg([x,6.4,bz],[TRX[1]+.7,7.8,TRZ],.06,.06,4),[60,60,58]]); }); ph.forEach(x=>P.push([bg([x,hG,z-.4],[x,hG+.9,z-.4],.08,.08,4),[200,200,194]])); mesh(P); }
    { const F=[],a=[YX1,YZ0],b=[YX1,YZ1-1],n=8; for(let i=0;i<=n;i++){ const z=a[1]+(b[1]-a[1])*i/n; F.push([bg([YX1,0,z],[YX1,2.3,z],.06,.06,4),[170,176,178]]); } [.1,1.2,2.25].forEach(h=>F.push([bg([a[0],h,a[1]],[b[0],h,b[1]],.04,.04,4),[170,176,178]])); mesh(F); C.twall(YX0-.4,YZ1,YX1,YZ1,{h:2.5}); } }
  mesh(L); mesh(Q,m.sign); tufts([[-22,19.2],[21.4,20.2],[3.2,-3.6],[-.4,16.4]]);
},

// 1: tower basins and leg rings poured, slabs with the first concrete columns, chimney foundation, transformer pads, bars and cast panels on site
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,shade,pick}=H, L=[];
  [TA,TB].forEach(([cx,cz],k)=>tower(H,C,cx,cz,{rows:0,legs:k===0,band:0,rim:0,core:0,water:0})); K.slabs(); K.pads(); C.cframe(K.inn(hall),[HE],{y0:.5,nx:4,nz:2,upto:.17,w:.7,slabs:0,props:0}); C.cframe(K.inn(boil),[BT],{y0:.5,nx:2,nz:4,upto:.13,w:.8,slabs:0,props:0}); C.solid(stair,0,.5,m.slab); C.box({...stair,z0:BZ1+.05},.5,3.0,'white',{core:m.slab,hZ:0,len:1.4});
  C.solid({x0:CX-2.6,x1:CX+2.6,z0:CZ-2.6,z1:CZ+2.6},0,1.4,m.slab); K.chimney(3,{done:0}); C.wall(K.FZ,HX0,HX1,.02,1.5,'conc'); H.block(HX0,HX1,HZ1-.5,HZ1-.02,.3,1.45,m.slab);
  for(let k=0;k<4;k++) for(let i=0;i<8;i++) bb(L,14+i*.26,14.1+i*.26,.3+k*.2,.42+k*.2,1,7.4,shade(C.REBAR,.3)); [2.4,6].forEach(z=>bb(L,13.8,16.2,0,.3,z-.15,z+.15,[150,116,74])); for(let i=0;i<5;i++) bb(L,-4,-.6,.5+i*.28,.74+i*.28,6,9.6,shade(pick(C.WHITEB),.1)); for(let i=0;i<4;i++) bb(L,1.4,4.6,.5+i*.28,.74+i*.28,6,9.6,shade(pick(C.SAND),.1)); mesh(L); siteboard(10.4,17.6,0);
},

// 2: first tower climbing with its formwork ring, second on its legs; concrete skeletons of hall and boiler house; chimney rising; tower crane between
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,lattice,mesh,bb,bg,shade,pick,YEL,block}=H, L=[];
  tower(H,C,...TA,{rows:8,band:0,rim:0,form:1,water:0}); tower(H,C,...TB,{rows:3,band:0,rim:0,form:1,water:0}); K.slabs(); K.pads();
  C.cframe(K.inn(hall),[8,HE-.4],{y0:.5,nx:4,nz:2,w:.75,slabs:0,props:0}); { const A=[]; [HZ0+.7,HZ1-.7].forEach(z=>bb(A,HX0+.3,HX1-.3,7.5,8,z-.3,z+.3,C.BETON[0])); [HX0+.7,HX1-.7].forEach(x=>bb(A,x-.3,x+.3,7.5,8,HZ0+.3,HZ1-.3,C.BETON[1])); mesh(A); } C.roofframe({...RF.hall,part:.3}); C.wall(K.FZ,HX0,HX1,.02,2.2,'conc'); block(HX0,HX1,HZ1-.5,HZ1-.02,.3,2.1,m.slab); scaffold(K.FZ,HX0+.4,-1,HE-2);
  C.cframe(K.inn(boil),[8,16,BH],{y0:.5,nx:2,nz:4,w:.8,slabs:1}); C.cframe(K.inn(boil),[BT-.4],{y0:BH,nx:2,nz:4,w:.8,slabs:0,props:0}); C.roofframe({...RF.boil,part:0,prop:3}); C.box({...stair,z0:BZ1+.05},.02,15,'white',{core:m.slab,hZ:0,len:1.4,hz:[[-20.4,-18.6,3.8,15]]}); K.GZ; H.face('z',stair.z1).bx(-20.4,-18.6,3.8,14.9,0,.05,m.black);
  K.chimney(22,{done:0}); bb(L,CX-2.4,CX+2.4,22,22.3,CZ-2.4,CZ+2.4,[196,150,92]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([CX+a*2.2,22.3,CZ+b*2.2],[CX+a*2.2,24,CZ+b*2.2],.08,.08,4),YEL]));
  { const X=4.6,Z=-.6,h=40; lattice(L,[X,0,Z],[X,h,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(L,[X-6,h+1,Z],[X+12,h+1,Z],[0,1,0],[0,0,1],.7,[222,160,38],.11); bb(L,X-7,X-5,h-.6,h+1.6,Z-.9,Z+.9,[170,168,162]); bb(L,X-1.5,X+1.5,0,.6,Z-1.5,Z+1.5,[150,148,142]); L.push([bg([X+10,h+.4,Z],[X+10,26,Z],.05,.05,4),[40,40,40]]); bb(L,X+8.6,X+11.4,24.6,25,Z-1.2,Z+1.2,C.WHITEB[0]); bb(L,X+9.5,X+10.5,25,26,Z-.5,Z+.5,YEL); }
  mesh(L); siteboard(10.4,17.6,0);
},

// 3: first tower nearly topped out, second half way; hall faced but for one bay and part of the roof; boiler house closed with its frame bare; transformers in, no gantry
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,block,mesh,bb,shade,pick}=H;
  tower(H,C,...TA,{rows:TROWS-2,band:0,rim:0,form:1}); tower(H,C,...TB,{rows:10,band:0,rim:0,form:1}); K.slabs();
  block(HX0+.3,HX1-.02,HZ0,HZ1-.4,0,HE-.3,m.black); K.hallwall(-1.4,{glass:0}); { const F=K.FZ; H.glaze(F,BAYS[3]-BW/2,BAYS[3]+BW/2,...GY,3,8,{warm:.1,fr:0}); } K.hallfront(); K.doorframe(1); C.cframe(K.inn(hall),[HE-.4],{y0:.5,nx:4,nz:2,w:.75,slabs:0,props:0}); C.wall(K.FZ,HX0,-1.4,.02,2.2,'conc'); C.wall(K.FZ,HX0,-6.8,2.2,9.4,C.BLOCK.map(q=>C.K(q,1.35)),{len:1.1,h:.55}); C.roofframe({...RF.hall,part:.55,prop:.4}); scaffold(K.FZ,HX0+.4,-1.2,HE-2);
  block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); K.boiler(BH,{win:0}); H.bx(BX0,BX1,BH-.1,BH+.15,BZ0,BZ1,m.deck); K.frame(); C.roofframe({...RF.boil,part:.4,prop:2.4}); K.stairs(SH,{glass:0}); C.seamroof({...RF.stair,band:0}); K.chimney(CH-8,{done:0}); K.pads(); TRX.forEach(x=>K.xfm(x,0)); siteboard(10.4,17.6,0);
},

// hit hard: one tower torn open down one side, the other broken low; hall roof down on its panels; chimney snapped across the yard; gantry down
destroyed1(H){
  const K=kit(H), {C,flip,FX,FZ,GX,GZ}=K, {m,block,face,rubble,scorch,trim,mesh,bb,bg,at,cy,lattice,shade,pick}=H, L=[], BB=C.soot(C.BETON), BS=C.soot(C.SAND), BWh=C.soot(C.WHITEB), HP={cols:[...BB,...BS]};
  scorch(-22,22,-21,19); scorch(HX0,HX1,HZ0,HZ1);
  tower(H,C,...TA,{burnt:1,band:0,rim:0,core:0,hf:i=>{ const d=Math.min(Math.abs(i-6),TN-Math.abs(i-6)); return d<4?3+d*1.5:TROWS-(i%3)-(d<7?3:0); }}); tower(H,C,...TB,{burnt:1,band:0,rim:0,core:0,hf:i=>{ const d=Math.min(Math.abs(i-26),TN-Math.abs(i-26)); return 4+Math.round(d*.45)+(i%3); }});
  rubble(TB[0]-8,TB[0]+8,TB[1]-8,TB[1]+8,3,120,{ember:.06,...HP}); rubble(TA[0]-2,TA[0]+9,TA[1]-1,TA[1]+9,2.6,80,{ember:.05,...HP}); K.slabs(m.deck);
  // hall: sand walls torn between frames of different height, slab hanging in, burnt panels
  { const hf=s=>s<-7?13.5:s<-1.6?9.4:s<4?6.2:10.6, w=BW/2; C.brokenwall(FZ,HX0,HX1,hf,{kind:'sand',t:.6,holes:BAYS.map(s=>[s-w,s+w,GY[0],GY[1]])}); BAYS.forEach((s,i)=>{ const h=hf(s)-.6; [7.1,9.8,12.5].filter(y=>y<h+1).forEach(y=>FZ.bb(L,s-w-.1,s+w+.1,y-.14,y+.14,.05,.85,shade(pick(BWh),.12))); }); [HX0+.4,-6.8,-1.4,4,HX1-.4].forEach((s,i)=>{ const h=[16,14.4,7.6,9.4,13.8][i]; for(let y=0;y<h-.1;y+=2.27) FZ.bb(L,s-.42,s+.42,y+.015,Math.min(h,y+2.27)-.015,0,.7,shade(pick(BWh),.14)); });
    C.brokenwall(FX,HZ0,HZ1,s=>s>DZ[0]-1&&s<DZ[1]+1?0:13-Math.abs(s-12)*.9,{kind:'sand',t:.6}); C.brokenwall(face('x',HX0+.5),HZ0,HZ1,s=>13,{kind:'sand'}); C.brokenwall(face('z',HZ0+.5),HX0,HX1,s=>15-Math.max(0,s)*.5,{kind:'sand'}); C.cframe({x0:HX0+.8,x1:HX1-.8,z0:HZ0+.8,z1:HZ1-.8},[13.4],{y0:.4,nx:4,nz:2,w:.7,slabs:0,props:0}); C.brokenroof({...RF.hall,y:HE-4.4,keep:.46,drop:10}); K.field(HX0+2,-1,HZ1-4.3,HZ1-1,HE-4.2,{keep:.6,burnt:1}); trim(FZ,HX0+1,HX0+4.6,3.3,.3); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4,150,{ember:.1,...HP}); }
  // boiler house: louvre field buckled, bare concrete frame over it, stair tower split
  { C.brokenwall(GZ,BX0,BX1,s=>s<-17?12:18.5-Math.abs(s+13.4)*.8,{kind:'sand',t:.6,holes:[LVB()]}); for(let y=4.6;y<16;y+=.62) L.push([at(H.GEO(2.9,.07,.4),-14.4+H.J(.3),y,BZ1+.1,.6,H.J(.12),H.J(.14)),shade(C.K(C.STEELB[1],.55),.2)]); C.brokenwall(GX,BZ0,BZ1,s=>20-Math.abs(s-3)*.35,{kind:'sand',t:.6}); C.brokenwall(face('x',BX0+.5),BZ0,BZ1,s=>21,{kind:'sand'}); C.brokenwall(face('z',BZ0+.5),BX0,BX1,s=>21,{kind:'sand'}); C.cframe({x0:BX0+.8,x1:BX1-.8,z0:BZ0+.8,z1:BZ1-.8},[12,BH],{y0:.4,nx:2,nz:4,w:.75,slabs:0,props:0}); C.brokenroof({...RF.boil,y:BH+.6,keep:.36,drop:9}); L.push([at(cy(1.35,1.35,9,16),-15.6,BH-1.6,8,PI/2+.3,0,.1),[108,104,96]]); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,4.5,110,{ember:.1,...HP});
    C.box({...stair,z0:BZ1+.05},.02,13.4,'white',{core:m.dark,hZ:0,len:1.4,cols:BWh,rough:.2,hz:[[-20.4,-18.6,3.8,20]],top:s=>13.4-2.6*Math.abs(Math.sin(s*1.3))}); face('z',stair.z1).bx(-20.4,-18.6,3.8,11,-.05,.05,m.black); for(let y=4.4;y<11;y+=1.05) face('z',stair.z1).bb(L,-20.4,-18.6,y,y+.14,.05,.36,shade(pick(BWh),.1)); }
  // chimney snapped, top lying across the yard with its ochre bands
  K.chimney(27,{done:0,cols:BWh}); for(let i=0;i<8;i++) bb(L,CX-CR+i*.42,CX-CR+i*.42+.4,27,27+((i*5)%3)*.7,CZ-.3,CZ+.3,shade(pick(BWh),.3)); for(let k=0;k<8;k++){ const p=t=>[CX+2.4+12*t,1.7-.1*t,CZ+3+12.4*t]; L.push([bg(p(k/8),p((k+.94)/8),CR,CR,14),k===2||k===5?shade([128,102,64],.12):shade(pick(BWh),.16)]); }
  K.pads(); TRX.forEach(x=>{ bb(L,x-1.5,x+1.5,.6,3.4,TRZ-1.8,TRZ+1.8,[62,62,60]); bb(L,x-1.5,x+1.2,3.4,3.8,TRZ-1.5,TRZ+1.2,[44,42,40]); [-1,1].forEach(s=>{ for(let k=0;k<7;k++) bb(L,x-1.35+k*.38,x-1.27+k*.38,.9,2.6+(k%3)*.4,TRZ+s*1.8,TRZ+s*2.5,[80,80,76]); }); });
  lattice(L,[YX0+1.4,0,1.2],[YX0+1.4,11,1.2],[1,0,0],[0,0,1],.55,[130,130,124],.11); lattice(L,[YX1-.6,.3,1.2],[YX1-3,1.6,12],[1,0,0],[0,0,1],.55,[130,130,124],.11); C.twall(YX0-.4,YZ1,YX1,YZ1,{h:2.5,burnt:1}); mesh(L);
  function LVB(){ return [-15.9,-13,4.2,17]; }
},

// low heap; two ring stubs of the towers and the chimney base are what is left
destroyed2(H){
  const K=kit(H), {C,flip}=K, {m,block,face,rubble,scorch,mesh,bb,shade,pick}=H, L=[], BB=C.soot(C.BETON), BS=C.soot(C.SAND), BWh=C.soot(C.WHITEB), HG={cols:[...BB,...BS,[214,198,162],[226,222,210]]};
  scorch(-22,22,-21,19); scorch(HX0,HX1,HZ0,HZ1); tower(H,C,...TA,{burnt:1,band:0,rim:0,core:0,hf:i=>1+(i%4===0||i%3===0?1:0)}); tower(H,C,...TB,{burnt:1,band:0,rim:0,core:0,hf:i=>(i%5===0?2:i%2)}); rubble(TA[0]-8,TA[0]+8,TA[1]-8,TA[1]+8,4.2,170,HG); rubble(TB[0]-8,TB[0]+8,TB[1]-8,TB[1]+8,4.2,170,HG);
  K.slabs(m.deck); C.brokenwall(face('z',HZ0+.5),HX0,HX1,s=>2.6,{kind:'sand',t:.6}); C.brokenwall(face('x',BX0+.6),BZ0,BZ1,s=>3.6,{kind:'sand',t:.6}); C.brokenwall(face('z',HZ1),HX0,HX1,s=>1.8+Math.abs(Math.sin(s)),{kind:'sand',t:.6}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>2.2,{kind:'sand',t:.6}); [HX0+.4,-6.8,-1.4,4,HX1-.4].forEach((s,i)=>{ const h=[4.4,3,4.8,2.4,3.8][i]; for(let y=0;y<h-.1;y+=1.6) bb(L,s-.42,s+.42,y+.015,Math.min(h,y+1.6)-.015,HZ1,HZ1+.6,shade(pick(BWh),.14)); });
  rubble(BX0+.3,HX1-.3,BZ0+.3,HZ1-.3,3.6,340,HG); K.chimney(7,{done:0,cols:BWh}); K.field(HX0+3,HX1-4,HZ0+3,HZ1-4,2.2,{keep:.35,burnt:1}); K.pads(); TRX.forEach(x=>bb(L,x-1.4,x+1.3,.6,2.2,TRZ-1.6,TRZ+1.5,[52,50,48])); mesh(L);
}});
}
