// Russian university (ru-university), 4 × 4 tiles: the same plan as `university`. Kept: the tall clock tower over the library in the sunlit
// corner, the two lecture halls whose roofs step up like the seating inside them with clerestory glass in each riser, the atrium with its glass
// ridge roof joining them, and the paths over the small lawn.
// Russian: a smaller cousin of Moscow's Stalin-era skyscraper university. The tower stands between two lower shoulders with corner turrets and
// steps back over the clocks to a lit belvedere, a green tent roof and a gilded spire with a star. Pale ochre render between white piers that run
// the whole height, malachite sheet-metal roofs, a square-pillared portal with УНИВЕРСИТЕТ and an open book over the atrium doors.
// It is not the headquarters: slim ribs instead of a mushroom floor, clocks, turrets, the glass roof and the stepped halls.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4;    // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=7, BDH=2.2, BN=3;       // small lecture hall: rakes up toward -Z
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.6, IRZ=-2;  // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=6.5, LZ0=-20, LZ1=-11, LH=16;                  // library block
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31;               // tower shaft
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2, SPIRE=55.6;
const SH=22.5, S1=[6.5,12.5,-20,-11.6], S2=[13.1,19.5,-12.5,-6.6]; // lower shoulders left and right of the tower: x0,x1,z0,z1
const CR=2.95, TC=37.2, LR=2.05, TL=42;                          // clock stage and belvedere: half widths and tops
const PX=16.6, PZ0=-6.2, PZ1=6.9, PC=(PZ0+PZ1)/2, PE=7.4, PT=10.2; // portal: front line, span, centre, underside and top of its beam
const PIL=[0,1,2,3,4,5].map(i=>PZ0+.75+i*(PZ1-PZ0-1.5)/5);       // portal pillars
const DOOR=[PC-2.1,PC+2.1];                                      // atrium doors on the sunlit face
const DK=[52,60,66], LT=[255,226,160];
const SAND=[[222,190,128],[214,181,119],[230,199,138],[206,173,112]];      // pale ochre render
// tread heights of the two halls
const aw=(AX1-AX0)/AN, ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw)));
const bw=(BZ1-BZ0)/BN, bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));
const AWX=[0,1,2,3].map(i=>AX1-(i+.5)*aw), BWX=[0,1,2,3,4,5,6].map(i=>BX0+2+i*4);
// every sheet-metal roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN}, sh=([x0,x1,z0,z1])=>({x0,x1,z0,z1,y:SH,h:1.1,run:1.1,over:.45,kind:'skirt',snow:0,th:1.6,s:.8,...g}); return {
  a:[0,1,2,3].map(i=>{ const xb=AX1-i*aw,h=AH0+i*ADH; return {kind:'lean',A:[xb+.4,h+.05,AZ1+.4],B:[xb+.4,h+.05,AZ0-.4],C:[xb-aw-.02,h+.75,AZ0-.4],D:[xb-aw-.02,h+.75,AZ1+.4],band:0,snow:i?0:1,s:.6,tw:1.15,th:2.3,...g}; }),
  b:[0,1,2].map(i=>{ const zb=BZ1-i*bw,h=BH0+i*BDH; return {kind:'lean',A:[BX0-.4,h+.05,zb+.4],B:[BX1+.4,h+.05,zb+.4],C:[BX1+.4,h+.75,zb-bw-.02],D:[BX0-.4,h+.75,zb-bw-.02],band:0,snow:i?0:1,s:.6,tw:1.15,th:2.3,...g}; }),
  lib:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LH,h:1.2,run:1.3,over:.5,kind:'skirt',snow:0,th:2,s:.8,...g}, s1:sh(S1), s2:sh(S2),
  shaft:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TS,h:.7,run:.7,over:.45,kind:'skirt',snow:0,th:1.4,s:.7,...g},
  clock:{x0:TCX-CR,x1:TCX+CR,z0:TCZ-CR,z1:TCZ+CR,y:TC,h:.8,run:.75,over:.4,kind:'skirt',snow:0,th:1.4,s:.6,...g},
  top:{kind:'tent',x:TCX,z:TCZ,r:2.5,y:TL,h:3.6,n:8,over:.7,tw:.7,th:1.3,s:.5,band:0,snow:0,finial:0,...g} }; };

const kit=H=>{
  const C=RU(H), {THREE,m,PI,mesh,face,shade,pick,bb,bg,at,cy,GEO,add,block,glaze,STEEL}=H, flip=C.flip, WQ=C.WHITE;
  const sides=(x0,x1,z0,z1)=>[[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]];
  const sand=(F,a,b,y0,y1,o={})=>C.wall(F,a+.02,b-.02,y0,y1,'yellow',{cols:SAND,...o});
  // ribbed wall: n tall glass slots with ochre spandrels between white piers that run the whole height
  const ribs=(F,a,b,y0,y1,n,{glass=1,piers=1,warm=.07,w=1.15,top=1.3,foot=1.6}={})=>{ const e=(b-a-1.3)/n,S=[...Array(n)].map((_,i)=>a+.65+(i+.5)*e),g0=y0+foot,g1=y1-top,L=[],k=Math.max(1,Math.round((g1-g0)/3.05)),f=(g1-g0)/k; S.forEach(s=>{ if(glass) glaze(F,s-w/2,s+w/2,g0,g1,1,k*2,{warm,fr:0}); else F.bx(s-w/2,s+w/2,g0,g1,0,.06,m.black); for(let i=0;i<k;i++) F.bb(L,s-w/2-.02,s+w/2+.02,g0+(i+1)*f-.62,g0+(i+1)*f,.04,.24,shade(pick(SAND),.1)); F.bb(L,s-w/2-.16,s+w/2+.16,g1-.02,g1+.24,.02,.36,WQ); F.bb(L,s-w/2-.16,s+w/2+.16,g0-.28,g0,.02,.42,WQ); }); mesh(L);
    sand(F,a,b,y0,y1,{tw:1.4,holes:S.map(s=>[s-w/2-.06,s+w/2+.06,g0-.1,g1+.1])}); if(piers) C.pilasters(F,[a+.38,...S.slice(1).map((s,i)=>(s+S[i])/2),b-.38],y0+.3,y1-.45,{w:.62,d:.46,cap:0,base:0}); };
  // white corner turret: a small drum of render with a green tent and a gilded ball
  const turret=(x,z,y,k=1)=>{ const r=.62*k,h=2.0*k; block(x-r,x+r,z-r,z+r,y,y+h,m.slab); const L=[]; [[-r,-r],[r,-r],[-r,r],[r,r]].forEach(([a,b])=>bb(L,x+a-.13*k,x+a+.13*k,y,y+h,z+b-.13*k,z+b+.13*k,shade(WQ,.05))); [face('x',x+r),face('z',z+r),flip(face('x',x-r)),flip(face('z',z-r))].forEach((F,i)=>{ const c=i%2?x:z; F.bb(L,c-r*.45,c+r*.45,y+.4*k,y+h-.45*k,.0,.05,[34,44,50]); [[-r*.95,-r*.5],[r*.5,r*.95]].forEach(([a,b])=>F.bb(L,c+a,c+b,y,y+h,.0,.08,shade(SAND[0],.08))); }); bb(L,x-r*1.4,x+r*1.4,y+h-.05,y+h+.26*k,z-r*1.4,z+r*1.4,WQ); mesh(L); C.seamroof({kind:'tent',x,z,r:r*1.25,y:y+h+.24*k,h:2.0*k,n:4,cols:C.GREEN,over:.2,tw:.5,th:.9,s:.35,band:0,snow:0,finial:0}); C.finial(x,y+h+2.1*k,z,'ball',.42*k); };
  // clock with a gilded rim on a white square
  const clock=(F,c,y,r)=>{ const D=[],K=[],sg=F.sg||1; F.bb(D,c-r-.35,c+r+.35,y-r-.35,y+r+.35,.0,.16,shade(WQ,.05)); mesh(D); const g=new THREE.CylinderGeometry(r+.2,r+.2,.24,28), gd=new THREE.CylinderGeometry(r,r,.3,28); if(F.ax==='x'){ g.rotateZ(PI/2); gd.rotateZ(PI/2); add(g,m.yel,F.p+.2*sg,y,c); add(gd,m.signW,F.p+.28*sg,y,c); } else { g.rotateX(PI/2); gd.rotateX(PI/2); add(g,m.yel,c,y,F.p+.2*sg); add(gd,m.signW,c,y,F.p+.28*sg); }
    for(let i=0;i<12;i++){ const t=i/12*2*PI,l=i%3?.32:.55; F.bb(K,c+Math.sin(t)*(r-.4)-.09,c+Math.sin(t)*(r-.4)+.09,y+Math.cos(t)*(r-.4)-l/2,y+Math.cos(t)*(r-.4)+l/2,.42,.5,[30,32,34]); } F.bar(K,[c,y],[c+r*.42,y+r*.5],.18,.52,[30,32,34]); F.bar(K,[c,y],[c-r*.62,y+r*.18],.14,.54,[30,32,34]); mesh(K); };
  const pillars=(n=[9,9,9,9,9,9],q=WQ)=>{ const L=[],y0=.6,e=(PE-y0-.5)/9; PIL.forEach((z,i)=>{ bb(L,PX-1.5,PX-.1,y0-.25,y0+.5,z-.7,z+.7,shade(C.STONE,.05)); const k=n[i]; for(let j=0;j<k;j++) bb(L,PX-1.3,PX-.3,y0+.5+j*e*.96+.015,y0+.5+(j+1)*e*.96-.015,z-.5,z+.5,shade(q,.09)); for(let j=0;j<k;j++) [-.27,.27].forEach(o=>bb(L,PX-.3,PX-.2,y0+.5+j*e*.96+.03,y0+.5+(j+1)*e*.96-.03,z+o-.14,z+o+.14,shade(q,.06))); if(k===9) bb(L,PX-1.45,PX-.12,PE-.32,PE,z-.68,z+.68,q); }); mesh(L); };
  // front walls of the halls; glass 0 = dark openings
  const frontA=(o={})=>{ const F=face('z',AZ1),hs=[]; AWX.forEach(x=>{ const h=ah(x)-4.7,p=[[x,2.5]]; if(o.glass!==0) C.archwins(F,p,1.9,h,{cols:SAND,ring:[WQ],q:WQ,warm:.2,nx:2,ny:Math.round(h/1.5)}); else F.bx(x-.95,x+.95,2.5,2.5+h-.5,0,.05,m.black); hs.push(o.glass!==0?C.archholes(p,1.9,h)[0]:[x-.95,x+.95,2.5,2+h]); }); C.rustic(F,AX0,AX1,.02,1.3,{h:.65}); sand(F,AX0,AX1,1.3,AH0+ADH*AN,{holes:hs,top:x=>ah(x)+.2}); for(let i=0;i<=AN;i++){ const x=AX1-i*aw+(i?i===AN?.42:0:-.42); C.pilasters(F,[x],1.35,ah(x-.1)-.3,{w:.75,d:.4}); } };
  const frontB=(o={})=>{ const F=face('z',BZ1),P=BWX.map(x=>[x,1.7]); if(o.glass!==0) C.archwins(F,P,2.0,3.9,{cols:SAND,ring:[WQ],q:WQ,warm:.22,nx:2,ny:3}); else P.forEach(([x,y])=>F.bx(x-1,x+1,y,y+3.4,0,.05,m.black)); const hs=o.glass!==0?C.archholes(P,2.0,3.9):P.map(([x,y])=>[x-1,x+1,y,y+3.4]); C.rustic(F,BX0,BX1,.02,1.1,{h:.55}); sand(F,BX0,BX1,1.1,BH0+.05,{holes:hs}); C.pilasters(F,[BX0+.42,...BWX.slice(1).map(x=>x-2),BX1-.42],1.15,BH0-.6,{w:.75,d:.4}); };
  const FDZ=[[10.1,.35],[13.5,.35],[16.9,.35]], frontF=(o={})=>{ const F=face('x',BX1),top=z=>bh(z)+.2; if(o.glass!==0) C.archwins(F,FDZ,2.2,4.6,{cols:SAND,ring:[WQ],q:WQ,warm:.35,nx:3,ny:4,sill:0}); else FDZ.forEach(([z,y])=>F.bx(z-1.1,z+1.1,y,y+4,0,.05,m.black)); const hs=o.glass!==0?C.archholes(FDZ,2.2,4.6):FDZ.map(([z,y])=>[z-1.1,z+1.1,0,y+4]); C.rustic(F,BZ0,BZ1,.02,1.1,{h:.55,holes:hs}); sand(F,BZ0,BZ1,1.1,BH0+BDH*BN,{holes:hs,top}); C.pilasters(F,[8.42,11.8,15.2,BZ1-.42],1.15,BH0-.6,{w:.75,d:.4}); };
  return {C,flip,sides,sand,ribs,turret,clock,pillars,frontA,frontB,frontF,RF:roofs(C),
    hallsBack:()=>{ sand(flip(face('z',AZ0)),AX0,AX1,.05,AH0+ADH*AN,{top:x=>ah(x)+.2}); sand(flip(face('x',AX0)),AZ0,AZ1,.05,AH0+ADH*(AN-1)+.2); sand(flip(face('x',BX0)),BZ0,BZ1,.05,BH0+BDH*BN,{top:z=>bh(z)+.2}); sand(flip(face('z',BZ0)),BX0,BX1,.05,BH0+BDH*(BN-1)+.2); const p=(F,S,h)=>S.forEach(s=>C.pilasters(F,[s],.1,h(s),{w:.7,d:.3})); p(flip(face('x',AX0)),C.spread(AZ0-2,AZ1+2,6).slice(0),()=>AH0+ADH*3-.4); p(flip(face('z',AZ0)),[0,1,2,3].map(i=>AX1-i*aw-.6),x=>ah(x)-.4); p(flip(face('x',BX0)),[BZ1-.45,BZ1-bw-.5,BZ1-2*bw-.5],z=>bh(z)-.4); } }; };

registerBuilding({ id:'ru-university', name:'Russian University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const {STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,unit,mesh,GEO,block,flat,stairs,tufts}=H;
  const K=kit(H), {C,flip,sides,sand,ribs,RF}=K, WT=C.WHITE, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- big lecture hall: roof stepping up in treads with clerestory glass in each riser ----------
  { for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; block(xa,xb,AZ0,AZ1,0,h,m.slab); C.seamroof(RF.a[i]);
      if(i<AN-1){ const F=face('x',xa); glaze(F,AZ0+.5,AZ1-.5,h+.85,h+ADH-.2,Math.round((AZ1-AZ0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,AZ0-.3,AZ1+.3,h+ADH-.2,h+ADH+.06,0,.35,WT); F.bb(L,AZ0,AZ1,h+.6,h+.85,0,.35,WT); } }
    K.frontA(); K.hallsBack(); trim(face('z',AZ1),AX0,AX1,1.6,.45); C.downpipe(face('z',AZ1),[AX0+1.2],.1,ah(AX0+1)-.8,{d:.5}); }

  // ---------- small lecture hall: rakes up away from the quad, foyer on the sunlit end ----------
  { for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; block(BX0,BX1,za,zb,0,h,m.slab); C.seamroof(RF.b[i]);
      if(i<BN-1){ const F=face('z',za); glaze(F,BX0+.5,BX1-.5,h+.85,h+BDH-.2,Math.round((BX1-BX0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,BX0-.3,BX1+.3,h+BDH-.2,h+BDH+.06,0,.35,WT); F.bb(L,BX0,BX1,h+.6,h+.85,0,.35,WT); } }
    K.frontB(); K.frontF(); const FZ=face('z',BZ1), FX=face('x',BX1); C.cornice(FZ,BX0,BX1,BH0+.05,{h:.75,d:.42,bs:1}); trim(FZ,BX0,BX1,BH0-.62,.5); trim(FX,BZ0,BZ1,BH0-.62,.5); C.stringcourse(FX,BZ0,BZ1,BH0-.15,{h:.4,d:.4});
    C.doors(FX,13.5,1.9,2.8,{y0:.35}); stairs(FX,9,18,0,2,.17,.6,C.STONE); [11.8,15.2].forEach(z=>lampAt(FX,z,3.6)); C.downpipe(FZ,[-1.2],.1,BH0-.9,{d:.52}); }

  // ---------- library block behind the atrium, green eave, glass reading-room lantern ----------
  { block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); const FZ=face('z',LZ1), BZ=flip(face('z',LZ0)), P=[-1.2,1.75,4.7].map(x=>[x,14.1]); C.windows(FZ,P,1.5,2.3,{style:'plain',warm:.25}); sand(FZ,LX0,LX1,IE,LH-.05,{holes:C.holes(P,1.5,2.3)}); ribs(BZ,LX0,LX1,.05,LH-.05,4); sand(flip(face('x',LX0)),LZ0,LZ1,IE,LH-.05); C.pilasters(FZ,[LX0+.4,.27,3.22,LX1-.4],IR-.6,LH-.6,{w:.6,d:.34,cap:0,base:0}); C.cornice(FZ,LX0,LX1,LH,{h:.6,d:.36,brackets:0});
    const y=C.seamroof(RF.lib).top, G=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(G,LX0+2.1+i*1.4,LX0+3.4+i*1.4,y,y+.9,-18+j*1.4,-16.7+j*1.4,shade(pick([[92,142,150],[72,120,132],[118,160,164]]),.3)); mesh(G,m.pane); bb(L,LX0+1.9,LX0+7.6,y,y+.5,-18.2,-13.6,WT); }

  // ---------- atrium: glass curtain wall and glass ridge roof ----------
  { block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); const FX=face('x',IX1), FZ=face('z',IZ1);
    bx(IX0+.5,IX1-.6,.3,IE-.2,IZ0+.5,IZ1-.5,m.inC); bx(IX0+.5,IX1-1.4,4.6,4.9,IZ0+.5,IZ1-.5,m.slab);
    glaze(FX,PZ0-.3,DOOR[0]-.2,.6,IE-.5,3,4,{warm:.18,fr:0}); glaze(FX,DOOR[1]+.2,IZ1-.2,.6,IE-.5,3,4,{warm:.18,fr:0}); glaze(FX,DOOR[0],DOOR[1],3.6,IE-.5,3,3,{warm:.25,fr:0}); glaze(FX,DOOR[0]+.2,DOOR[1]-.2,.6,3.4,4,1,{warm:.5,fr:0}); glaze(FZ,BX1+.2,IX1-.2,.3,IE-.5,4,4,{warm:.18,fr:0});
    posts(FX,[PZ0-.3,DOOR[0]-.1,DOOR[1]+.1,IZ1-.2],0,IE,.2,.42); posts(FZ,[BX1+.15,IX1-.2],0,IE,.24,.42); FX.bb(L,PZ0-.4,IZ1,4.48,4.72,0,.45,WT); FZ.bb(L,BX1,IX1,4.48,4.72,0,.45,WT);
    FX.bb(L,PZ0-.4,IZ1+.3,IE-.5,IE+.1,0,.55,WT); FZ.bb(L,BX1,IX1+.3,IE-.5,IE+.1,0,.55,WT); trim(FZ,BX1,IX1,IE+.35,.4);
    { const G=[],D=[],span=[IZ0-.3,IRZ,IZ1+.3]; [[span[0],span[1],-1],[span[1],span[2],1]].forEach(([za,zb,sd])=>{ const len=Math.hypot(zb-za,IR-IE), a=Math.atan2(IR-IE,zb-za)*sd, rows=Math.round(len/1.3), nx=Math.round((IX1-IX0+.6)/1.3);
        for(let j=0;j<rows;j++) for(let i=0;i<nx;i++){ const t=(j+.5)/rows, z=za+t*(zb-za), y=sd>0?IR-t*(IR-IE):IE+t*(IR-IE); G.push([at(GEO((IX1-IX0+.6)/nx-.12,.1,len/rows-.12),IX0-.3+(i+.5)*(IX1-IX0+.6)/nx,y+.12,z,a,0,0),shade(pick([[92,142,150],[72,120,132],[118,160,164],[132,172,172]].slice(0,(i*7+j*3)%13?3:4)),.3)]); }
        D.push(at(GEO(IX1-IX0+.6,.12,len),(IX0+IX1)/2,(IE+IR)/2,(za+zb)/2,a,0,0)); });
      mesh(G,m.pane); add(H.merge(D),m.black); const S=[]; bb(S,IX0-.4,IX1+.4,IR-.05,IR+.35,IRZ-.25,IRZ+.25,WT); for(let x=IX0;x<=IX1;x+=3.2) S.push([bg([x,IE+.1,IZ1+.2],[x,IR+.1,IRZ],.1,.1,4),WT],[bg([x,IE+.1,IZ0-.2],[x,IR+.1,IRZ],.1,.1,4),WT]); mesh(S); }
    { const G=[],gb=(z0,z1,t)=>G.push([at(GEO(.1,t-IE-.2,z1-z0-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); for(let k=0;k<4;k++){ const z0=-6.6+k*1.15,z1=z0+1.15; gb(z0,z1,IE+(IR-IE)*((z1+z0)/2-IZ0)/(IRZ-IZ0)); } for(let k=0;k<8;k++){ const z0=IRZ+k*(IZ1-IRZ)/8,z1=IRZ+(k+1)*(IZ1-IRZ)/8; gb(z0,z1,IR-(IR-IE)*((z1+z0)/2-IRZ)/(IZ1-IRZ)); } mesh(G,m.pane); } }

  // ---------- portal: six square pillars, a beam with the name, an open book on the attic ----------
  { block(IX1,PX,PZ0,PZ1,0,.6,m.slab); stairs(face('x',PX),PZ0+.3,PZ1-.3,0,3,.2,.42,C.STONE); C.rustic(face('z',PZ1),IX1,PX,.02,.6,{h:.3}); K.pillars(); block(IX1,PX,PZ0,PZ1,PE,PT-.1,m.slab); const F=face('x',PX), Fz=face('z',PZ1);
    [[F,PZ0,PZ1],[Fz,IX1+.6,PX]].forEach(([G,a,b])=>{ C.stringcourse(G,a,b,PE+.2,{h:.4,d:.2}); C.wall(G,a+.02,b-.02,PE+.3,PT-.5,'white',{tw:1.3,th:.8}); C.cornice(G,a,b,PT,{h:.6,d:.42,bs:.8,e1:G===F?1:0}); }); C.hsign(F,PC,PE+1.38,'УНИВЕРСИТЕТ',{size:1.22,pad:.22}); trim(face('x',PX+.42),PZ0,PZ1+.4,PT-.16,.3); trim(face('z',PZ1+.42),IX1+.6,PX+.4,PT-.16,.3);
    // attic with the book
    const a0=PC-2.3,a1=PC+2.3,B=[]; block(PX-1.5,PX-.3,a0,a1,PT-.1,PT+2.2,m.slab); const G=face('x',PX-.3); C.wall(G,a0+.02,a1-.02,PT,PT+2.2,'white',{cols:SAND,tw:1.1,th:.8}); C.wall(face('z',a1),PX-1.48,PX-.32,PT,PT+2.2,'white',{cols:SAND,tw:1.1,th:.8}); C.cornice(G,a0,a1,PT+2.35,{h:.45,d:.3,brackets:0,e1:1}); [-1,1].forEach(e=>{ for(let k=0;k<4;k++){ const p=PC+e*(.06+k*.4),q=PC+e*(.44+k*.4),y=PT+.48+[.0,.14,.18,.1][k]; G.bb(B,Math.min(p,q),Math.max(p,q),y,y+1.12,.02,.34-k*.03,[250,246,232]); G.bb(B,Math.min(p,q),Math.max(p,q),y-.2,y-.02,.02,.4-k*.03,[150,40,32]); if(k<3) [.3,.56,.82].forEach(h=>G.bb(B,Math.min(p,q)+.05,Math.max(p,q)-.02,y+h,y+h+.09,.3,.4-k*.03,[92,84,74])); } }); mesh(B,m.sign);
    { const O=[]; [PZ0+.4,PZ1-.4].forEach(z=>C.obelisk(O,PX-.7,PT-.05,z,1.05)); mesh(O); } for(let i=0;i<5;i++) bb(Q,PX-2.6,PX-2.0,PE-.12,PE,PIL[i]+.9,PIL[i]+1.5,LT); C.doors(face('x',IX1+.1),PC,2.6,2.7,{y0:.6}); }

  // ---------- shoulders of the tower: ribbed, green eaves, turrets on the outer corners ----------
  { [[S1,[face('z',S1[3]),flip(face('z',S1[2]))],LH],[S2,[face('x',S2[1]),face('z',S2[3]),flip(face('x',S2[0]))],0]].forEach(([[x0,x1,z0,z1],Fs],k)=>{ block(x0,x1,z0,z1,0,SH,m.slab); Fs.forEach((F,i)=>{ const z=F.ax==='z',a=z?x0:z0,b=z?x1:z1; ribs(F,a,b,i===0&&k===0?IE:F.sg<0&&F.ax==='x'?IE:.05,SH-.05,3); C.cornice(F,a,b,SH,{h:.7,d:.4,bs:.9}); if(F.sg!==-1) C.rustic(F,a,b,k?.02:IE,k?1.5:IE+.6,{h:.5}); }); }); sand(flip(face('x',S1[0])),S1[2],S1[3],LH,SH-.05); C.seamroof(RF.s1); C.seamroof(RF.s2);
    [[7.15,-12.25],[7.15,-19.3],[18.85,-7.25],[13.75,-7.25]].forEach(([x,z])=>K.turret(x,z,SH+.55,1.0)); unit(10.2,SH+1.1,-16,1.8,1,2.2); 
    { const F=face('x',S2[1]); C.doors(F,-9.55,1.7,2.8,{}); F.bb(L,-10.9,-8.2,3.1,3.35,0,1.2,WT); } }

  // ---------- clock tower: ribbed shaft, clock stage, lit belvedere, green tent, gilded spire with a star ----------
  { block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); sides(TX0,TX1,TZ0,TZ1).forEach(([F,a,b],i)=>{ ribs(F,a,b,i===1?SH-.3:i===2?SH-.3:.05,TS-.05,3,{foot:i===0||i===3?6:1.6}); C.cornice(F,a,b,TS,{h:1.0,d:.45,bs:.9,e0:1,e1:1}); }); const FX=face('x',TX1); C.rustic(FX,TZ0,TZ1,.02,1.5,{h:.5,holes:[[TCZ-1.3,TCZ+1.3,0,1.5]]}); C.portal(FX,TCZ,1.9,3.5,{steps:0,star:.5,d:.4}); C.stringcourse(FX,TZ0,TZ1,SH,{h:.5,d:.5}); C.seamroof(RF.shaft);
    [[TX0+.55,TZ0+.55],[TX1-.55,TZ0+.55],[TX0+.55,TZ1-.55],[TX1-.55,TZ1-.55]].forEach(([x,z])=>K.turret(x,z,TS+.3,.95));
    const c=[TCX-CR,TCX+CR,TCZ-CR,TCZ+CR]; block(...c,TS,TC,m.slab); sides(...c).forEach(([F,a,b])=>{ const q=(a+b)/2; sand(F,a,b,TS+.4,TC-.05,{tw:1.3,th:1.2,holes:[[q-2.2,q+2.2,TS+1.0,TS+5.4]]}); C.pilasters(F,[a+.3,b-.3],TS+.7,TC-.6,{w:.5,d:.4,cap:0,base:0}); C.cornice(F,a,b,TC,{h:.7,d:.4,bs:.8}); K.clock(F,q,TS+3.2,1.95); });
    C.seamroof(RF.clock); { const O=[]; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.obelisk(O,TCX+a*(CR-.35),TC+.3,TCZ+b*(CR-.35),.95)); mesh(O); }
    const l=[TCX-LR,TCX+LR,TCZ-LR,TCZ+LR]; block(...l,TC,TL,m.slab); sides(...l).forEach(([F,a,b])=>{ const q=(a+b)/2,P=[[q-.78,TC+1.0],[q+.78,TC+1.0]]; C.archwins(F,P,1.05,3.0,{cols:SAND,ring:[WT],q:WT,warm:.85,nx:1,ny:3,rw:.22,rd:.2}); sand(F,a,b,TC,TL-.05,{tw:1.0,th:1.0,holes:C.archholes(P,1.05,3.0)}); C.pilasters(F,[a+.2,q,b-.2],TC+.7,TL-.4,{w:.36,d:.34,cap:0,base:0}); C.cornice(F,a,b,TL,{h:.55,d:.4,brackets:0,e0:1,e1:1}); });
    C.seamroof(RF.top); C.spire(TCX,TCZ,TL+2.7,SPIRE,{r:.95,rs:1.35}); add(new THREE.SphereGeometry(.2,6,4),m.lamp,TX1-.2,TS+.2,TZ1+.3); }

  // ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(PX+1.3,19.6,PC-2.4,PC+2.4); path(BX1+1.3,17.3,12.0,14.8); path(17.3,19.6,PC+2.4,14.8); [[BX1+1.3,17.1,11.8]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,C.STONE)); bb(S,16.95,17.25,0,.3,PZ1+.6,11.9,C.STONE); mesh(S); [[18.8,16.2],[11,16.6]].forEach(([x,z])=>C.lamp(x,z,4.6,{n:2,ax:'z'})); }

  mesh(L); mesh(Q,m.sign);
  tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[14.4,9.6]]);
},

// 1: slabs and stone plinths, the tower's brick core starting, first columns, bricks on pallets
build1(H){
  const {m,block,face,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, K=kit(H), {C}=K, b=(q,h)=>block(...q,0,h,m.slab);
  b([AX0,AX1,AZ0,AZ1],.5); b([BX0,BX1,BZ0,BZ1],.4); b([IX0,IX1,IZ0,IZ1],.3); b([LX0,LX1,LZ0,LZ1],.5); b([TX0,TX1,TZ0,TZ1],.6); b(S1,.5); b(S2,.5); b([IX1,PX,PZ0,PZ1],.4);
  block(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,.6,6.4,m.slab); C.brick(face('x',TX1-.4),TZ0+.4,TZ1-.4,.6,6.4,{}); C.brick(face('z',TZ1-.4),TX0+.4,TX1-.4,.6,6.4,{}); C.rustic(face('x',S2[1]),S2[2],S2[3],.02,1.5,{h:.5}); C.rustic(face('z',S2[3]),S2[0],S2[1],.02,1.5,{h:.5}); block(...S2,0,1.45,m.slab); C.rustic(face('z',BZ1),BX0,BX1,.02,1.1,{h:.55}); block(BX0,BX1,BZ1-.5,BZ1,.3,1.05,m.slab);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH0,{nx:4,nz:6,floors:2,upto:.45});
  const L=[]; for(let i=0;i<8;i++) bb(L,0,8,.3+(i>>1)*.4,.65+(i>>1)*.4,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[2,-2],[5,-2],[2,2],[5,2]].forEach(([x,z])=>{ bb(L,x-1.2,x+1.2,.3,.45,z-1.2,z+1.2,[176,140,90]); for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(L,x-1.1+j*.75,x-.4+j*.75,.47+k*.4,.83+k*.4,z-1.1,z+1.1,shade(pick(C.BRICK),.14)); });
  [[BX1-.3,BZ1-1],[BX0+.3,BZ1-1]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,2,z-.12,z+.12,YEL)); mesh(L); siteboard(17.6,9.6,0);
},

// 2: brick tower core climbs in its yellow form, the shoulders framed beside it, stepped frames and rafters of the halls, first pillars
build2(H){
  const {m,block,face,siteboard,steelframe,scaffold,mesh,bb,shade,pick,PRIMER}=H, K=kit(H), {C,RF}=K, b=(q,h)=>block(...q,0,h,m.slab);
  b([AX0,AX1,AZ0,AZ1],.5); b([BX0,BX1,BZ0,BZ1],.4); b([IX0,IX1,IZ0,IZ1],.3); b([LX0,LX1,LZ0,LZ1],.5); b(S1,.5); b(S2,.5); b([IX1,PX,PZ0,PZ1],.6);
  block(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,0,TS-3,m.slab); K.sides(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4).slice(0,2).forEach(([F,p,q])=>{ const P=C.grid([(p+q)/2-2,(p+q)/2,(p+q)/2+2],[6,9.5,13,16.5,20,23.5]),k=[]; P.forEach(([s,y])=>F.bb(k,s-.5,s+.5,y-1.1,y+1.1,0,.04,[18,18,18])); mesh(k); C.brick(F,p,q,.05,TS-3,{holes:C.holes(P,1,2.2)}); });
  { const L=[]; for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,TX0+.1+i*1.46+.03,TX0+.1+(i+1)*1.46-.03,TS-3,TS-.4,TZ0+.1+j*1.46+.03,TZ0+.1+(j+1)*1.46-.03,shade([214,160,52],.12)); bb(L,TX0-.1,TX1+.1,TS-3.4,TS-3,TZ0-.1,TZ1+.1,[60,64,66]); mesh(L); }
  [S1,S2].forEach(([x0,x1,z0,z1])=>{ steelframe(x0+.3,x1-.3,z0+.3,z1-.3,SH,{nx:2,nz:2,floors:6,brace:0}); for(let f=1;f<=6;f++) block(x0+.2,x1-.2,z0+.2,z1-.2,SH*f/6-.4,SH*f/6-.15,m.slab); });
  const L=[],c=()=>shade(pick(PRIMER),.2);
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; [xa+.2,xb-.2].forEach(x=>{ for(let z=AZ0+.3;z<=AZ1-.2;z+=(AZ1-AZ0-.6)/4) bb(L,x-.2,x+.2,.5,h,z-.2,z+.2,c()); }); [AZ0+.3,AZ1-.3].forEach(z=>bb(L,xa,xb,h-.45,h,z-.16,z+.16,c())); bb(L,xa+.2,xb-.2,4.6,4.9,AZ0+.3,AZ1-.3,shade([168,166,160],.1)); C.roofframe({...RF.a[i],step:1.7}); }
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; [za+.2,zb-.2].forEach(z=>{ for(let x=BX0+.3;x<=BX1-.2;x+=(BX1-BX0-.6)/6) bb(L,x-.2,x+.2,.4,h,z-.2,z+.2,c()); }); [BX0+.3,BX1-.3].forEach(x=>bb(L,x-.16,x+.16,h-.45,h,za,zb,c())); C.roofframe({...RF.b[i],step:1.7}); }
  mesh(L);
  steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2}); steelframe(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,LH,{nx:3,nz:3,floors:3}); K.pillars([9,9,7,5,4,2]);
  C.rustic(face('z',BZ1),BX0,BX1,.02,1.1,{h:.55}); C.brick(face('z',BZ1),BX0,BX1,1.1,3.4,{holes:BWX.map(x=>[x-1,x+1,1.7,3.4])}); { const p=[BX0,...BWX.flatMap(x=>[x-1,x+1]),BX1]; for(let i=0;i<p.length;i+=2) block(p[i],p[i+1],BZ1-.45,BZ1-.02,.3,3.3,m.slab); block(BX0,BX1,BZ1-.45,BZ1-.02,.3,1.7,m.slab); }
  scaffold(face('x',S2[1]),S2[2]+.2,S2[3]-.2,SH-3); siteboard(18,9.6,0);
},

// 3: halls rendered and half roofed, atrium frame, shoulders ribbed with bare rafters, tower rendered to the clock stage with empty dials and no spire
build3(H){
  const {m,block,face,siteboard,steelframe,scaffold,glaze,mesh,bb,shade,pick,PRIMER}=H, K=kit(H), {C,flip,RF}=K;
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw; block(xb-aw,xb,AZ0,AZ1,0,AH0+i*ADH,m.slab); i<2?C.seamroof(RF.a[i]):C.roofframe({...RF.a[i],part:i===2?.4:0}); if(i<AN-1) face('x',xb-aw).bx(AZ0+.5,AZ1-.5,AH0+i*ADH+.85,AH0+(i+1)*ADH-.2,0,.06,m.black); }
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw; block(BX0,BX1,zb-bw,zb,0,BH0+i*BDH,m.slab); i<2?C.seamroof(RF.b[i]):C.roofframe({...RF.b[i],part:.4}); if(i<BN-1) face('z',zb-bw).bx(BX0+.5,BX1-.5,BH0+i*BDH+.85,BH0+(i+1)*BDH-.2,0,.06,m.black); }
  K.frontA({glass:0}); K.frontB({glass:0}); K.frontF({glass:0}); K.hallsBack();
  block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); K.sand(face('z',LZ1),LX0,LX1,IE,LH-.05); C.seamroof(RF.lib);
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,brace:0}); glaze(face('x',IX1-.3),PZ0,DOOR[0],.4,IE-.6,3,4,{warm:.1});
  { const L=[]; for(let x=IX0+.3;x<=IX1;x+=3.2) [[IZ0,IRZ],[IZ1,IRZ]].forEach(([p,q])=>L.push([H.bg([x,IE,p],[x,IR,q],.14,.14,4),shade(pick(PRIMER),.2)])); bb(L,IX0,IX1,IR-.2,IR+.15,IRZ-.2,IRZ+.2,PRIMER[0]); mesh(L); }
  block(IX1,PX,PZ0,PZ1,0,.6,m.slab); K.pillars(); block(PX-1.5,PX,PZ0,PZ1,PE,PE+.5,m.slab); C.brick(face('x',PX),PZ0,PZ1,PE+.5,PT-.4,{}); C.brick(face('z',PZ1),PX-1.2,PX,PE+.5,PT-.4,{}); block(PX-1.2,PX-.02,PZ0,PZ1-.02,PE+.4,PT-.45,m.slab);
  [S1,S2].forEach(([x0,x1,z0,z1],k)=>{ block(x0,x1,z0,z1,0,SH,m.slab); (k?[face('x',x1),face('z',z1)]:[face('z',z1),flip(face('z',z0))]).forEach(F=>{ const z=F.ax==='z'; K.ribs(F,z?x0:z0,z?x1:z1,k||F.sg<0?.05:IE,SH-.05,3,{glass:0}); }); }); C.roofframe({...RF.s1,deck:0}); C.roofframe({...RF.s2,deck:0});
  block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); K.sides(TX0,TX1,TZ0,TZ1).forEach(([F,a,b],i)=>K.ribs(F,a,b,i===1||i===2?SH-.3:.05,TS-.05,3,{glass:0,foot:i===0||i===3?6:1.6}));
  const c=[TCX-CR,TCX+CR,TCZ-CR,TCZ+CR]; block(...c,TS,TC,m.slab); K.sides(...c).forEach(([F,a,b])=>{ const q=(a+b)/2,d=[q-1.95,q+1.95,TS+1.25,TS+5.15]; F.bx(...d,0,.06,m.black); C.brick(F,a,b,TS,TC,{holes:[d]}); });
  steelframe(TCX-LR+.1,TCX+LR-.1,TCZ-LR+.1,TCZ+LR-.1,TL,{nx:1,nz:1,floors:2,brace:0}); { const L=[]; bb(L,TCX-LR,TCX+LR,TC-.1,TC+.25,TCZ-LR,TCZ+LR,[150,148,142]); mesh(L); } C.roofframe(RF.top);
  scaffold(face('x',S2[1]),S2[2]+.2,S2[3]-.2,SH-1.5); siteboard(18,9.6,0);
},

// 1: hit: hall roofs burnt through, atrium bare frame, one shoulder torn down, tower broken above the clocks with the spire down across the lawn
destroyed1(H){
  const {m,block,face,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,THREE,add,PI,GEO}=H, K=kit(H), {C,flip,RF}=K, o={kind:SAND,t:.6}, L=[], SB=[[150,144,132],[126,120,110],[186,164,122],[90,86,80]];
  scorch(AX0,20,AZ0,BZ1); block(AX0,AX1,AZ0,AZ1,0,.4,m.rub); block(BX0,BX1,BZ0,BZ1,0,.4,m.rub); block(LX0,LX1,LZ0,LZ1,0,.4,m.rub);
  const holesA=AWX.map(x=>[x-.95,x+.95,2.5,ah(x)-4]), holesB=BWX.map(x=>[x-1,x+1,1.7,4.6]), frames=(F,hs,hf)=>{ const W=[]; hs.forEach(([a,b,c,d])=>{ const h=Math.min(d,hf((a+b)/2)-.8); if(h<c+1) return; [a-.15,b+.15].forEach(s=>F.bb(W,s-.15,s+.15,c-.1,h,.05,.46,shade([184,178,164],.15))); F.bb(W,a-.3,b+.3,c-.3,c,.05,.5,shade([184,178,164],.15)); }); mesh(W); };
  const ha=x=>ah(x)-1.6-Math.abs(x+12)*.2, hb=x=>6.4-Math.abs(x+6)*.1;
  C.brokenwall(face('z',AZ1),AX0,AX1,ha,{...o,holes:holesA}); frames(face('z',AZ1),holesA,ha); C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>15,o); C.brokenwall(face('z',AZ0+.6),AX0,AX1,x=>ah(x)-1,o); C.pilasters(face('z',AZ1),[AX1-2*aw,AX1-3*aw],1.3,9.6,{w:.75,d:.46,cap:0,q:[176,170,156]});
  C.brokenwall(face('z',BZ1),BX0,BX1,hb,{...o,holes:holesB}); frames(face('z',BZ1),holesB,hb); C.brokenwall(face('x',BX1),BZ0,BZ1,z=>z>13?3.6:8-Math.abs(z-10)*.6,{...o,holes:[[9,11.2,.3,4.6]]}); C.brokenwall(face('x',BX0+.6),BZ0,BZ1,z=>9,o);
  const low=(q,k,d)=>({...q,...Object.fromEntries(['A','B','C','D'].map(n=>[n,[q[n][0],q[n][1]*k,q[n][2]]])),keep:d,drop:3}); RF.a.forEach((q,i)=>{ if(i!==1) C.brokenroof(low(q,.8,.45)); }); RF.b.forEach((q,i)=>C.brokenroof(low(q,i?.78:.72,i===1?.5:.3)));
  C.brokenwall(face('z',LZ1),LX0,LX1,x=>13-Math.abs(x-2)*.5,o); C.brokenwall(face('z',LZ0+.6),LX0,LX1,x=>14,o); C.brokenroof({...RF.lib,y:12,keep:.4,drop:5});
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  // portal: three pillars stand under a stub of the beam, the rest lie on the steps
  block(IX1,PX,PZ0,PZ1,0,.6,m.slab); K.pillars([9,9,9,3,1,5],[180,174,160]); block(PX-1.4,PX-.1,PZ0,PIL[2]+.8,PE,PE+1.0,m.slab); C.brick(face('x',PX-.1),PZ0,PIL[2]+.8,PE,PE+2.0,{cols:C.burn(C.WHITEW),len:1.3,h:.6}); block(PX-1.0,PX-.15,PZ0,PIL[1],PE+.9,PE+1.9,m.dark); for(let i=0;i<5;i++) bb(L,PX+.3,PX+1.3,.02,1.0,.6+i*1.2,1.7+i*1.2,shade([182,176,162],.16));
  // shoulders: the left one still tall, the right one torn down to a third
  { const ribsW=(F,a,b,hf)=>{ const e=(b-a-1.3)/3,S=[0,1,2].map(i=>a+.65+(i+.5)*e),hs=S.map(s=>[s-.58,s+.58,2,Math.max(2.2,hf(s)-2.5)]); C.brokenwall(F,a,b,hf,{...o,holes:hs}); const B=[]; hs.forEach(q=>F.bb(B,...q,-.62,-.52,[14,13,12])); mesh(B); [a+.38,S[0]+e/2,S[1]+e/2,b-.38].forEach(s=>{ const h=hf(s)-1.2; if(h>3) C.pilasters(F,[s],.3,h,{w:.62,d:.5,cap:0,base:0,q:[176,170,156]}); }); };
    ribsW(face('z',S1[3]),S1[0],S1[1],s=>20-Math.abs(s-11)*1.0); C.brokenwall(flip(face('x',S1[0]+.02)),S1[2],S1[3],s=>16,o); C.brokenwall(flip(face('z',S1[2]+.02)),S1[0],S1[1],s=>17,o); block(S1[0]+.7,S1[1]-.1,S1[2]+.7,S1[3]-.7,0,13,m.dark);
    ribsW(face('x',S2[1]),S2[2],S2[3],s=>12.5-Math.abs(s+11.8)*1.2); ribsW(face('z',S2[3]),S2[0],S2[1],s=>7+Math.sin(s*2)*1.2); block(S2[0]+.1,S2[1]-.7,S2[2]+.1,S2[3]-.7,0,4.4,m.dark);
    ribsW(face('x',TX1),TZ0,TZ1,s=>TS+1.6-Math.abs(s-TCZ-1)*.7); ribsW(face('z',TZ1),TX0,TX1,s=>TS+.8-Math.abs(s-TCX-1)*.8); C.brokenwall(flip(face('x',TX0+.02)),TZ0,TZ1,s=>TS+1.5,o); C.brokenwall(flip(face('z',TZ0+.02)),TX0,TX1,s=>TS+3,o); block(TX0+.7,TX1-.7,TZ0+.7,TZ1-.7,0,TS-4,m.dark); }
  // one dial hangs on the shaft; the belvedere's green tent and the spire lie on the lawn
  { const g=new THREE.CylinderGeometry(1.95,1.95,.3,28); g.rotateZ(PI/2); add(g,m.dark,TX1+.6,TS-3.6,TCZ); const k=[]; for(let i=0;i<12;i+=1){ const t=i/12*2*PI; k.push([at(GEO(.2,i%3?.3:.6,.18),TX1+.78,TS-3.6+Math.cos(t)*1.5,TCZ+Math.sin(t)*1.5),[206,202,190]]); } mesh(k); bb(L,TX1-.1,TX1+.5,TS-5.8,TS-1.4,TCZ-2.2,TCZ+2.2,shade([176,170,156],.1)); }
  { const p=t=>[18.6-t*1.6,1.0-t*.55,8.2+t*10.6], GQ=C.GILT.map(q=>q.map(v=>v*.68)); for(let i=0;i<8;i++) for(let s=0;s<1;s++) L.push([bg(p(i/8),p((i+.94)/8),1.0*(1-i/8.4)+.05,1.0*(1-(i+1)/8.4)+.05,8),shade(GQ[i%4],.12)]); mesh(L); C.brokenroof({kind:'tent',x:16.6,z:9.4,r:2.4,y:.6,h:2.6,n:8,cols:C.GREEN,over:.6,keep:.75,drop:.5,band:0}); C.star3(17.0,.95,19.0,1.2,{q:[158,122,56],turn:.7}); }
  trim(face('x',TX1),TZ0+.3,TZ0+3.2,SH,.4); C.sheetfall(BX1+1,16,11,18,12,C.GREEN,.4);
  rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,5.0,230,{ember:.1,cols:SB}); rubble(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,3.2,150,{ember:.08,cols:SB}); rubble(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,4,90); rubble(IX0+.4,IX1-.4,IZ0+.4,IZ1-.4,1.8,80,{ember:.06}); rubble(S2[0]-.6,S2[1],S2[2],S2[3]+1.5,3.4,80,{cols:SB});
},

// 2: low heap of ochre render and green sheet; the ribbed tower stump, a clock dial, pillars and the gilded star remain
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,at,GEO,THREE,PI,add,shade}=H, K=kit(H), {C,flip}=K, o={kind:SAND}, HP=[...C.burn(SAND),[196,168,118],[198,192,178],[74,100,86],[84,80,76],[120,60,46]], low={...o,rough:.8};
  scorch(AX0,20,AZ0,BZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[IX0,IX1,IZ0,IZ1],[LX0,LX1,LZ0,LZ1],S1,S2].forEach(q=>block(...q,0,.25,m.rub));
  C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>3.6,o); C.brokenwall(face('z',AZ0+.6),AX0,TX0,s=>3,o); C.brokenwall(face('z',BZ1),BX0,BX1,s=>1.6,low); C.brokenwall(face('x',S2[1]),S2[2],S2[3],s=>2.2,low);
  const hx=s=>10-Math.abs(s-TCZ)*.8, hz=s=>9-Math.abs(s-TCX)*.6; C.brokenwall(face('x',TX1),TZ0,TZ1,hx,o); C.brokenwall(face('z',TZ1),TX0,TX1,hz,o); C.brokenwall(flip(face('x',TX0+.02)),TZ0,TZ1,s=>7,o); C.brokenwall(flip(face('z',TZ0+.02)),TX0,TX1,s=>10-Math.abs(s-TCX)*.6,o); block(TX0+.7,TX1-.7,TZ0+.7,TZ1-.7,0,5.6,m.dark); C.pilasters(face('x',TX1),[TZ0+.4,TCZ-1.05,TCZ+1.05,TZ1-.4],.2,5.6,{w:.62,d:.5,cap:0,base:0,q:[176,170,156]}); C.pilasters(face('z',TZ1),[TCX-1.05,TCX+1.05],.2,5.8,{w:.62,d:.5,cap:0,base:0,q:[176,170,156]});
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.6,380,{cols:HP}); rubble(BX0,BX1,BZ0,BZ1,2.6,280,{cols:HP}); rubble(LX0,S1[1],LZ0,LZ1,3,200,{cols:HP}); rubble(IX0,PX,IZ0,IZ1,1.8,200,{cols:HP}); rubble(S2[0],S2[1],S2[2],S2[3],2.4,70,{cols:HP});
  C.sheetfall(AX0+2,AX1-1,AZ0+2,AZ1-2,44,C.GREEN,2.6); C.sheetfall(BX0+2,BX1-1,BZ0+1,BZ1-1,40,C.GREEN,2); 
  { const L=[]; [[PIL[0],3],[PIL[1],1],[PIL[4],2]].forEach(([z,h])=>{ for(let j=0;j<h;j++) bb(L,PX-1.3,PX-.3,.2+j*.9,1.06+j*.9,z-.5,z+.5,shade([180,174,160],.12)); }); for(let i=0;i<5;i++) bb(L,PX+.2,PX+1.2,.02,1.0,1+i*1.2,2.1+i*1.2,shade([182,176,162],.16)); mesh(L); C.star3(18.2,1.1,11.4,1.3,{q:[172,134,60],turn:.8}); }
  { const g=H.group(TCX-1.2,2.8,S2[3]+1.6); g.rotation.set(-.3,.4,.15); add(new THREE.CylinderGeometry(1.95,1.95,.3,28),m.signW,0,0,0,g); add(new THREE.CylinderGeometry(2.15,2.15,.24,28),m.dark,0,-.05,0,g); const k=[]; for(let i=0;i<12;i++){ const t=i/12*2*PI; k.push([at(GEO(.18,.08,i%3?.35:.6),Math.sin(t)*1.55,.17,Math.cos(t)*1.55,0,t,0),[30,32,34]]); } k.push([at(GEO(.16,.08,1.4),.3,.19,.5,0,.6,0),[30,32,34]]); add(H.merge(k),m.any,0,0,0,g); }
}});
}
