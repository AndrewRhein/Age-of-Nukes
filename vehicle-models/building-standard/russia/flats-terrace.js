// Russian Terrace Apartments (`ru-flats-terrace`), 4 × 4 tiles. Housing. Counterpart of buildings/flats-terrace.js.
// Same two blocks stepping back one bay a floor to the sun, same tall core between them. Russian version: a late Soviet
// panel house (panelka). Big prefab panels with sealed joints, white and sky-blue tile, blue balcony fronts, and glazed-in
// balconies on the terraces, every one closed in by its owner in a different way. The blank core carries a tile mosaic.
{
// ---------- shared by every state (metres), as in the US file ----------
const X0=-20, XE=20, Z0=-20, ZE=20, G=4.2, FH=3.3, SX=3.0, SZ=3.2;
const Y=k=>k?G+(k-1)*FH:0, H_=k=>k?FH:G;                       // floor k: base and height
const x1=k=>XE-SX*k;                                             // floor k: sunlit edge, one bay back per floor
// two stepped blocks either side of the core: the tall one steps only to the sun, the low one also to the street
const BL=[{z0:-20,z1:k=>-3.2,n:10},{z0:3.2,z1:k=>ZE-SZ*Math.floor(k/2),n:7}];
const TOP=Y(10), TOPB=Y(7);                                      // roofs of the two blocks
const KX0=-20, KX1=-9.4, KZ0=-3.2, KZ1=3.2, KE=TOP+8.4;          // stair and lift core between them
const LX1=16.4;                                                  // glass lobby in the slot, set back from the sunlit edge
const WHT=[[222,221,212],[211,211,204],[230,229,221],[201,202,197]], SKY=[[104,164,200],[92,152,190],[118,176,208],[84,142,180]], DEEP=[[56,102,150],[48,92,138],[66,112,160]];
const SAND=WHT, FLAG=[[190,190,184],[180,180,175],[200,199,192]], BURNTW=[[104,100,94],[86,82,78],[118,112,106],[70,66,62]];
const FRONTS=[[206,184,128],[176,96,62],[112,152,112],[222,220,210],[150,104,66],[196,142,60]];   // owners' own balcony fronts
const FRAMES=[[238,236,228],[238,236,228],[124,84,54],[96,120,104],[196,200,198]];
const STL=[64,70,74], DK=[52,60,66], LT=[255,226,160], JOINT=[62,66,72], NIGHT=[14,17,20];
const hsh=(a,b,c=0)=>{ const s=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453; return s-Math.floor(s); };
// mosaic on the core: a white rocket climbing over a rising sun. i across (0..W-1), j up (0..T-1)
const mosaicPx=(i,j,W,T)=>{ const x=i-(W-1)/2,dx=Math.abs(x),sy=1,r=Math.hypot(x,j-sy),ry=j/T;
  const b=T*.3,L=T*.62,h=j-b,t=h/L; if(t>=0&&t<1){ const w=t>.93?.6:t>.86?1.1:t>.76?2.1:3.1; if(dx<w) return t>.76?[226,66,44]:Math.abs(t-.56)<.07&&dx<1.1?[60,140,190]:t<.08||Math.abs(t-.3)<.03?[226,66,44]:dx>2.1&&x>0?[206,210,208]:[252,250,240]; if(t<.3&&dx<3.2+(.3-t)*14) return [226,66,44]; }
  if(h<0&&h>-5&&dx<2.6+h*.45) return h>-3?[255,236,150]:[255,196,80];
  if(j<1) return DEEP[(i+j)%3]; if(r<6.4) return [[255,190,60],[246,166,46],[255,206,84]][(i*7+j*3)%3];
  const a=Math.atan2(j-sy,x)/Math.PI*13; if(Math.floor(a)%2===0&&r<T*.66) return ry<.42?[255,220,130]:[214,234,232];
  return ry<.36?[[126,190,222],[112,178,214]][(i+j)%2]:ry<.7?[[78,146,196],[68,134,186]][(i*3+j)%2]:[[48,104,164],[42,94,152]][(i+j*2)%2]; };

function kit(H){
  const C=RU(H), {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,bush,GLASS,WARM,R}=H, flip=C.flip;
  const L=[],Q=[],I=[],B=[],K=[],GP=[];   // pale and coloured pieces, lamps, dark steel, planting, black openings, panes
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.24,0,.6,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.54,LT); };
  // one window: black hole, panes, frame, tin sill
  const win=(F,a,b,y0,y1,{nx=2,q=[238,236,228],warm=.14,d=0}={})=>{ F.bb(K,a,b,y0,y1,d,d+.08,NIGHT); for(let i=0;i<nx;i++) F.bb(GP,a+(b-a)*i/nx+.07,a+(b-a)*(i+1)/nx-.07,y0+.07,y1-.07,d+.08,d+.13,shade(pick(R()<warm?WARM:GLASS),.36)); for(let i=0;i<=nx;i++){ const s=a+(b-a)*i/nx; F.bb(L,s-.07,s+.07,y0,y1,d,d+.22,q); } F.bb(L,a-.07,b+.07,y1-.07,y1+.08,d,d+.22,q); F.bb(L,a-.12,b+.12,y0-.12,y0+.05,d,d+.34,shade([186,190,190],.08)); };
  // one prefab panel: sealed joint all round, three by two tiled fields, holes left for openings
  const panel=(F,a,b,y0,y1,cols,holes=[])=>{ F.bb(L,a,b,y0,y1,0,.05,JOINT); const base=pick(cols),nx=Math.max(1,Math.round((b-a)/.95)),ny=Math.max(1,Math.round((y1-y0)/.95)); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ let P=[[a+.1+(b-a-.2)*i/nx,a+.1+(b-a-.2)*(i+1)/nx,y0+.1+(y1-y0-.2)*j/ny,y0+.1+(y1-y0-.2)*(j+1)/ny]];
      for(const [p,q,u,w] of holes) P=P.flatMap(([A,B2,C2,D])=>p>=B2||q<=A||u>=D||w<=C2?[[A,B2,C2,D]]:[[A,Math.max(A,p),C2,D],[Math.min(B2,q),B2,C2,D],[Math.max(A,p),Math.min(B2,q),C2,Math.max(C2,u)],[Math.max(A,p),Math.min(B2,q),Math.min(D,w),D]]).filter(([A,B2,C2,D])=>B2-A>.05&&D-C2>.05);
      const q=shade(base,.1); P.forEach(([A,B2,C2,D])=>F.bb(L,A+.02,B2-.02,C2+.02,D-.02,.05,.17,q)); } };
  const wallP=(F,s0,s1,y0,y1,cols=WHT,w=3.15,h=3.3)=>{ const n=Math.max(1,Math.round((s1-s0)/w)),k=Math.max(1,Math.round((y1-y0)/h)); for(let i=0;i<n;i++) for(let j=0;j<k;j++) panel(F,s0+(s1-s0)*i/n,s0+(s1-s0)*(i+1)/n,y0+(y1-y0)*j/k,y0+(y1-y0)*(j+1)/k,typeof cols==='function'?cols(i,j):cols); };
  // a balcony somebody glazed in: own front, own frames, own little roof. s0..s1 along the wall, d deep, standing at y
  const loggia=(F,s0,s1,y,d,h,seed)=>{ const v=n=>hsh(seed,n,3),q=FRAMES[Math.floor(v(1)*5)],fr=v(2)<.45?pick(SKY):FRONTS[Math.floor(v(3)*6)],lo=v(4)<.25?.5:.95,n=3+Math.floor(v(5)*3),y1=y+h-(v(6)<.3?.25:0);
    F.bb(K,s0+.06,s1-.06,y,y1,0,d-.1,NIGHT); const k=Math.max(2,Math.round((s1-s0)/.5)); for(let i=0;i<k;i++) F.bb(L,s0+(s1-s0)*i/k+.02,s0+(s1-s0)*(i+1)/k-.02,y,y+lo,d-.1,d,shade(fr,.16)); [s0,s1-.1].forEach(p=>F.bb(L,p,p+.1,y,y+lo,0,d,shade(fr,.12)));
    for(let i=0;i<n;i++) F.bb(GP,s0+(s1-s0)*i/n+.06,s0+(s1-s0)*(i+1)/n-.06,y+lo+.08,y1-.1,d-.08,d-.01,shade(pick(R()<.2?WARM:GLASS),.4)); for(let i=0;i<=n;i++){ const s=s0+(s1-s0)*i/n; F.bb(L,Math.max(s0,s-.06),Math.min(s1,s+.06),y+lo,y1,d-.1,d+.04,q); } [y+lo,y1-.12].forEach(u=>F.bb(L,s0,s1,u,u+.12,d-.1,d+.05,q));
    const S0=face(F.ax==='x'?'z':'x',s1),lp=F.p,ls=F.sg||1,a=Math.min(lp,lp+ls*d)+.12,b=Math.max(lp,lp+ls*d)-.12; S0.bb(GP,a,b,y+lo+.1,y1-.12,-.02,.04,shade(pick(GLASS),.3)); S0.bb(L,(a+b)/2-.05,(a+b)/2+.05,y+lo,y1,0,.08,q);
    F.bb(L,s0-.12,s1+.12,y1,y1+.12,0,d+.18,shade([[122,130,136],[146,152,154],[108,118,126],[132,112,100]][Math.floor(v(7)*4)],.14)); };
  // one storey of a sunlit or street face: two panels to a flat, blue piers in line up the house, balcony door and window
  const storey=(F,s0,s1,y,h,{warm=.16,glass=1,ter=0,seed=0}={})=>{ const n=Math.max(2,Math.round((s1-s0)/3.15)),u=(s1-s0)/n,g=y<.1; for(let i=0;i<n;i++){ const a=s0+i*u,c=a+u/2,yb=y+(g?.9:.1),cols=i%3===1?SKY:WHT,H2=[]; if(g) panel(F,a,a+u,y,y+.9,[[150,152,150],[142,144,143]]);
      const w=u*.3,y0=yb+(g?.75:.85),y1=y+h-.62; if(glass){ H2.push([c-w-.05,c+w+.05,y0-.1,y1+.06]); win(F,c-w,c+w,y0,y1,{warm,nx:i%2?2:3}); } else { F.bb(K,c-w,c+w,y0,y1,0,.08,NIGHT); H2.push([c-w,c+w,y0,y1]); } panel(F,a,a+u,yb,y+h-.45,cols,H2); } };
  const backstorey=(F,s0,s1,y,h)=>{ const n=Math.max(1,Math.round((s1-s0)/3.15)),u=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*u,c=a+u/2,y0=y+1.0,y1=y+h-.75; win(F,c-.85,c+.85,y0,y1,{warm:.12}); panel(F,a,a+u,y+.05,y+h-.45,i%5===2?SKY:WHT,[[c-.9,c+.9,y0-.1,y1+.06]]); } };
  const fascia=(F,s0,s1,y,team=0)=>{ const n=Math.max(1,Math.round((s1-s0)/3.15)),e=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*e+.04,s0+(i+1)*e-.04,y-.45,y+.05,0,.34,shade(WHT[i%2],.08)); F.bb(L,s0,s1,y-.4,y,0,.28,JOINT); if(team) trim(F,s0+.3,s1-.3,y-.2,.42); };
  // terrace edge: the balcony front, blue panel by blue panel, a few reclad by their owners; some boxes of flowers
  const planter=(F,s0,s1,y,{plant=1,glass=1}={})=>{ const n=Math.max(1,Math.round((s1-s0)/3.15)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,b=a+e,r=hsh(i,y,F.p),own=glass&&r>.8,q=own?FRONTS[Math.floor(r*97)%6]:pick(SKY),k=own?7:3; F.bb(L,a+.04,b-.04,y,y+1.0,-.2,-.02,shade(JOINT,.05)); for(let j=0;j<k;j++) F.bb(L,a+.06+(e-.12)*j/k+.02,a+.06+(e-.12)*(j+1)/k-.02,y+.04,y+.98,-.04,.1,shade(q,.12)); F.bb(L,a,b,y+1.0,y+1.13,-.26,.16,WHT[2]); F.bb(L,a-.05,a+.05,y,y+1.05,-.2,.13,WHT[1]);
      if(plant&&r<.3) for(let j=0;j<3;j++){ const s=a+e*(j+.5)/3,c=F.ax==='x'?[F.p-.5,y+1.05,s]:[s,y+1.05,F.p-.5]; bush(B,c[0],c[1],c[2],F.ax==='x'?.5:.9,.45,F.ax==='x'?.9:.5,3); } } };
  // glazed boxes along a terrace, standing against the wall of the floor above; every third flat keeps an open terrace
  const boxes=(F,s0,s1,y,d,seed)=>{ const n=Math.max(1,Math.round((s1-s0)/3.15)),u=(s1-s0)/n; for(let i=0;i<n;i++){ const r=hsh(i,seed,F.p); if(r<.42) continue; const g=.12+hsh(i,seed,5)*.25; loggia(F,s0+i*u+g,s0+(i+1)*u-.12,y,d*(.62+hsh(i,seed,7)*.3),2.55,i*7+seed*13); } };
  const fin=(F,s,y,d)=>F.bb(L,s-.09,s+.09,y,y+2.3,0,d,shade(WHT[1],.06));
  const mosaic=(F,s0,s1,y0,y1,{burnt=0}={})=>{ const W=21,T=Math.round((y1-y0)/((s1-s0)/W)),u=(s1-s0)/W,v=(y1-y0)/T; if(!burnt){ F.bb(L,s0-.3,s1+.3,y0-.3,y1+.3,0,.12,[228,226,216]); F.bb(K,s0,s1,y0,y1,.12,.16,JOINT); } for(let i=0;i<W;i++) for(let j=0;j<T;j++){ if(burnt&&(y0+(j+1)*v>TOP-5.2-Math.abs(s0+i*u+14)*.5||hsh(i>>1,j>>1,2)>.78)) continue; const q=mosaicPx(i,j,W,T); F.bb(L,s0+i*u+.02,s0+(i+1)*u-.02,y0+j*v+.02,y0+(j+1)*v-.02,burnt?.03:.14,burnt?.12:.25,shade(burnt?q.map(a=>a*.62+18):q,.1)); } };
  const vent=(x,y,z,k=1)=>{ bb(L,x-.6*k,x+.6*k,y,y+1.3*k,z-.6*k,z+.6*k,shade(WHT[1],.06)); bb(L,x-.45*k,x+.45*k,y+1.3*k,y+1.5*k,z-.45*k,z+.45*k,[40,44,46]); bb(L,x-.8*k,x+.8*k,y+1.5*k,y+1.66*k,z-.8*k,z+.8*k,shade([150,156,158],.1)); };
  const aerial=(x,y,z,h=3.4)=>{ I.push([bg([x,y,z],[x,y+h,z],.06,.05,5),STL]); [.62,.8,.95].forEach((t,k)=>{ I.push([bg([x-.9+k*.15,y+h*t,z],[x+.9-k*.15,y+h*t,z],.035,.035,4),[150,156,158]]); for(let i=-2;i<=2;i++) I.push([at(GEO(.05,.05,.9-k*.15),x+i*.36,y+h*t,z),[150,156,158]]); }); };
  const roofskin=(x0,x1,y,z0,z1)=>{ for(let x=x0;x<x1-.2;x+=1.9) for(let z=z0;z<z1-.2;z+=1.9) bb(L,x+.03,Math.min(x1,x+1.9)-.03,y,y+.09,z+.03,Math.min(z1,z+1.9)-.03,shade([96,100,104],.18)); };
  const flush=()=>{ if(L.length) mesh(L); if(K.length) mesh(K); if(GP.length) mesh(GP,m.pane); if(Q.length) mesh(Q,m.sign); if(I.length) mesh(I); if(B.length) mesh(B,m.leaf); L.length=Q.length=I.length=B.length=K.length=GP.length=0; };
  return {C,flip,L,Q,I,B,K,GP,lampAt,win,panel,wallP,loggia,storey,backstorey,fascia,planter,boxes,fin,mosaic,vent,aerial,roofskin,flush};
}
const CON=[[178,176,170],[168,166,160],[186,184,178]], pre={tw:2.3,th:1.5,cols:CON};

// blocks up to floor `done`, shared by the finished house and stage 3
function blocks(H,Z,{upto=[99,99],last=0}={}){
  const {m,block,bx,bb,face,shade,pick,mesh}=H, {flip,storey,backstorey,fascia,planter,boxes,fin,lampAt,L}=Z;
  BL.forEach(({z0:Z0,z1,n:N},bi)=>{ const lim=Math.min(N,upto[bi]); for(let k=0;k<lim;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k),top=k===N-1; block(X0,xa,Z0,za,y,y+h,m.slab);
    const FX=face('x',xa),FZ=face('z',za),BX=flip(face('x',X0)),BZ=flip(face('z',Z0));
    storey(FX,Z0,za,y,h,{warm:last?.05:.16}); storey(FZ,X0,xa,y,h,{warm:last?.05:.16}); backstorey(BX,Z0,za,y,h); backstorey(BZ,X0,xa,y,h);
    const ys=y+h; bx(X0,xa,ys-.3,ys+.1,Z0,za,m.slab); fascia(FX,Z0,za,ys,k===0||top); fascia(FZ,X0,xa,ys,k===0||top); fascia(BX,Z0,za,ys); fascia(BZ,X0,xa,ys);
    // hung balconies on the street end where the floor below does not step out
    if(bi&&k%2===1&&!last) { const F=FZ,n=Math.max(2,Math.round((xa-X0)/3.15)),u=(xa-X0)/n; for(let i=0;i<n;i++) if(i%4===1||i%4===2){ F.bb(L,X0+i*u+.1,X0+(i+1)*u-.1,y-.1,y+.1,0,1.0,WHT[1]); if(hsh(i,k,1)<.7) Z.loggia(F,X0+i*u+.15,X0+(i+1)*u-.15,y+.1,1.0,2.45,i*5+k*11); else { F.bb(L,X0+i*u+.15,X0+(i+1)*u-.15,y+.1,y+1.1,.86,1.0,shade(pick(SKY),.1)); F.bb(L,X0+i*u+.1,X0+(i+1)*u-.1,y+1.1,y+1.2,.82,1.04,WHT[2]); } } }
    if(!top){ const xb=x1(k+1),zb=z1(k+1),D=[];
      for(let x=xb+.1;x<xa-1.05;x+=1.2) for(let z=Z0+.2;z<za-1.05;z+=1.2) bb(D,x,x+1.14,ys+.1,ys+.18,z,z+1.14,shade(pick(FLAG),.15));
      if(zb<za) for(let x=X0+.2;x<xb;x+=1.2) for(let z=zb+.1;z<za-1.05;z+=1.2) bb(D,x,Math.min(xb,x+1.14),ys+.1,ys+.18,z,z+1.14,shade(pick(FLAG),.15)); mesh(D);
      const rail=!last||k<lim-1; if(rail){ planter(FX,Z0+.1,za,ys+.1,{plant:!last}); if(zb<za) planter(FZ,X0+.1,xa,ys+.1,{plant:!last}); else planter(FZ,xb+.2,xa,ys+.1,{plant:0}); }
      if(k<lim-1&&(!last||k<lim-3)){ boxes(face('x',xb),Z0+.1,zb-.1,ys+.18,SX-.9,k+bi*20); if(zb<za) boxes(face('z',zb),X0+.1,xb-.1,ys+.18,SZ-1.1,k+40);
        const nz=Math.max(1,Math.round((za-Z0)/6.3)),u=(za-Z0)/nz; for(let i=1;i<nz;i++) if(Z0+i*u<zb-.3) fin(face('x',xb),Z0+i*u,ys+.1,SX-.4); lampAt(face('x',xb),Z0+3.2,ys+2.75); } }
  } });
}

registerBuilding({ id:'ru-flats-terrace', name:'Russian Terrace Apartments', role:'Houses citizens · 4 × 4 tiles', dist:116, ty:16, seed:223,

build(H){
  const {THREE,add,m,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,block,tufts,stairs,glaze}=H, Z=kit(H), {C,flip,L,Q,I,B,K,win,wallP,fascia,planter,lampAt,mosaic,vent,aerial,roofskin,flush}=Z;
  blocks(H,Z);
  // ---------- glass entrance hall in the slot, concrete canopy, house number ----------
  { block(KX1,LX1,KZ0,KZ1,0,G,m.slab); const FX=face('x',LX1); glaze(FX,KZ0+.3,KZ1-.3,.2,G-1.5,5,1,{warm:.4}); FX.bb(L,KZ0-.1,KZ1+.1,2.75,3.05,0,2.3,WHT[0]); FX.bb(L,KZ0-.1,KZ1+.1,2.7,3.1,2.2,2.4,SKY[1]); [KZ0+.4,KZ1-.4].forEach(s=>FX.bb(I,s-.1,s+.1,0,2.8,1.95,2.15,STL)); C.hsign(FX,0,3.65,'ДОМ 12',{size:.72,bg:[44,88,136],pad:.5}); lampAt(FX,KZ0+.7,2.5); lampAt(FX,KZ1-.7,2.5); stairs(FX,KZ0+.4,KZ1-.4,0,1,.16,.6,WHT[1]);
    bx(KX1,LX1+.3,G-.1,G+.1,KZ0,KZ1,m.slab); fascia(FX,KZ0,KZ1,G+.3); planter(FX,KZ0+.1,KZ1-.1,G+.3); roofskin(KX1+.1,LX1-.3,G+.1,KZ0+.05,KZ1-.05); }
  // ---------- flat bitumen roofs: parapets, vent shafts, aerials, a sign over the tall block ----------
  [[TOP,x1(9),-20,BL[0].z1(9)],[TOPB,x1(6),3.2,BL[1].z1(6)]].forEach(([yt,xa,za0,za],i)=>{ const y=yt+.1; roofskin(X0+.2,xa-.2,y,za0+.2,za-.2); [[face('x',xa),za0,za],[face('z',za),X0,xa],[flip(face('x',X0)),za0,za],[flip(face('z',za0)),X0,xa]].forEach(([F,a,b])=>{ F.bx(a,b,y,y+1.0,-.34,-.02,m.slab); const n=Math.round((b-a)/2.1); for(let k=0;k<n;k++){ F.bb(L,a+(b-a)*k/n+.03,a+(b-a)*(k+1)/n-.03,y,y+.98,-.02,.12,shade(pick(SKY),.1)); F.bb(L,a+(b-a)*k/n+.02,a+(b-a)*(k+1)/n-.02,y+.98,y+1.14,-.42,.2,shade([176,182,184],.08)); } });
    (i?[[-16.6,6.2],[-10.6,6.2],[-4.6,6.2],[-16.6,9.0]]:[[-17,-17.4],[-17,-11.4],[-17,-6],[-11.4,-17.4],[-11.4,-6]]).forEach(([x,z])=>vent(x,y,z,1)); (i?[[-13.4,7.4,3.4],[-1.2,7.6,3]]:[[-14,-14.4,3.8],[-14,-8.4,3.2]]).forEach(([x,z,h])=>aerial(x,y,z,h)); });
  { const x0=-8,x1_=-5,z0=6.6,z1=9.2,y=TOPB+.1; block(x0,x1_,z0,z1,y,y+2.4,m.slab); wallP(face('x',x1_),z0,z1,y,y+2.4,SKY,1.4,1.3); wallP(face('z',z1),x0,x1_,y,y+2.4,SKY,1.5,1.3); roofskin(x0-.2,x1_+.2,y+2.4,z0-.2,z1+.2); face('x',x1_).bb(L,7.4,8.4,y,y+2,.17,.26,[70,96,84]); }
  C.roofsign(face('x',x1(9)),-11.6,TOP+1.1,'МИР',{size:2.7,back:.6});
  // ---------- stair and lift core: blank white panels, the mosaic, stair glazing to the sun, blue crown, team band ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const FX=face('x',KX1),FZ=face('z',KZ1),BX=flip(face('x',KX0)),BZ=flip(face('z',KZ0));
    wallP(FX,KZ0,KZ1,G,KE-2.4,WHT); for(let y=G+FH;y<TOP+3;y+=FH) win(FX,KZ0+1.3,KZ1-1.3,y+.5,y+2.4,{nx:3,warm:.12,d:.16});
    wallP(FZ,KX0,KX1,TOPB,KE-2.4,WHT); mosaic(FZ,KX0+.7,KX1-.7,TOPB+1.5,KE-3.6); wallP(BX,KZ0,KZ1,.05,KE-2.4,WHT); for(let y=G;y<TOP-1;y+=FH) win(BX,KZ0+2.4,KZ1-2.4,y+.6,y+2.4,{nx:2,warm:.3,d:.16}); wallP(BZ,KX0,KX1,TOP,KE-2.4,WHT);
    [[FX,KZ0,KZ1],[FZ,KX0,KX1],[BX,KZ0,KZ1],[BZ,KX0,KX1]].forEach(([F,a,b])=>{ F.bb(K,a,b,KE-2.4,KE,0,.06,JOINT); const n=Math.round((b-a)/.8); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.04,a+(b-a)*(i+1)/n-.04,KE-2.35,KE,.06,.26,shade(SKY[i%2],.12)); });
    trim(FX,KZ0,KZ1,KE-2.75,.4); trim(FZ,KX0,KX1+.1,KE-2.75,.4); bx(KX0-.2,KX1+.2,KE,KE+.35,KZ0-.2,KZ1+.2,m.slab); roofskin(KX0,KX1,KE+.35,KZ0,KZ1);
    I.push([bg([KX0+1.6,KE+.3,KZ0+1.6],[KX0+1.6,KE+5.4,KZ0+1.6],.1,.05,6),STL]); add(new THREE.SphereGeometry(.2,6,4),m.lamp,KX0+1.6,KE+5.5,KZ0+1.6); aerial(KX1-2,KE+.35,KZ0+1.8,3.6); aerial(KX0+4.6,KE+.35,KZ1-1.6,3); vent(KX0+5.4,KE+.35,KZ0+1.8,.9); }
  C.downpipe(flip(face('x',X0)),[ZE-.5],.1,Y(2)-.6); C.downpipe(flip(face('x',X0)),[-3.8],.1,TOP-.6);
  tufts([[XE+.6,-19],[XE+.6,10],[0,ZE+.6],[-16,ZE+.6],[XE+.4,ZE+.4]]);
  flush();
},

// 1: slabs, the core walls rising in their formwork, first cross walls set up, prefab panels waiting in racks
build1(H){
  const {m,block,face,skin,siteboard,mesh,bb,shade,pick,at,bg,GEO,YEL}=H, {flush}=kit(H);
  BL.forEach(({z0,z1})=>block(X0,x1(0),z0,z1(0),0,.5,m.slab)); block(KX0,LX1,KZ0,KZ1,0,.5,m.slab);
  // core walls in grey concrete, plywood forms on the top lift
  { block(KX0,KX1,KZ0,KZ1,.5,5.6,m.slab); skin(face('x',KX1),KZ0+.05,KZ1-.05,.5,5.6,{...pre,mt:m.any}); skin(face('z',KZ1),KX0+.05,KX1-.05,.5,5.6,{...pre,mt:m.any});
    const P=[]; [[KX1,0],[KX1,1]].forEach(()=>{}); face('x',KX1).bb(P,KZ0-.1,KZ1+.1,4.4,6.4,.2,.36,[196,150,92]); face('z',KZ1).bb(P,KX0-.1,KX1+.1,4.4,6.4,.2,.36,[188,144,88]); mesh(P); }
  const C=[]; BL.forEach(({z0,z1})=>{ for(let x=X0+.6;x<=x1(0)-.4;x+=6.2) for(let z=z0+.6;z<=z1(0)-.4;z+=5.6){ const h=x>4?1.4:G-.2; bb(C,x-.3,x+.3,.5,.5+h,z-.3,z+.3,shade([176,174,168],.1)); [[-.15,-.15],[.15,-.15],[-.15,.15],[.15,.15]].forEach(([a,b])=>C.push([at(GEO(.04,1.2,.04),x+a,1.1+h,z+b),[70,60,52]])); } });
  // stacks of precast panels, formwork sheets and rebar on the slab
  for(let r=0;r<3;r++) for(let k=0;k<6;k++) bb(C,-6+r*6.2+k*.42,-5.72+r*6.2+k*.42,.6,3.5,-17,-12.8,shade((k+r)%3?WHT[k%2]:SKY[0],.05)); for(let r=0;r<3;r++) [-16.4,-13.6].forEach(z=>bb(C,-6.8+r*6.2,-3+r*6.2,.5,.64,z-.1,z+.1,[70,76,80]));
  for(let k=0;k<5;k++) bb(C,8,12.6,.5+k*.3,.76+k*.3,-12,-9.6,shade(pick(k%2?SKY:WHT),.06)); for(let k=0;k<6;k++) bb(C,8,11,.5+k*.08,.56+k*.08,8,10.4,[196,150,92]); for(let k=0;k<8;k++) C.push([at(GEO(7,.07,.07),4,.55+(k>>2)*.08,14+(k%4)*.12),[96,72,58]]);
  [[XE-.4,-19.6],[XE-.4,19.6],[XE-.4,0]].forEach(([x,z])=>bb(C,x-.12,x+.12,.4,1.7,z-.12,z+.12,YEL)); mesh(C);
  siteboard(14.2,-1,.5); flush();
},
// 2: panel house going together: cross walls and slabs in the stepped outline, first white and blue panels hung, crane
build2(H){
  const {m,block,face,skin,siteboard,mesh,bb,bg,shade,pick,lattice,add,cy,YEL,at,GEO}=H, {flip,backstorey,panel,win,flush,L,K}=kit(H);
  BL.forEach(({z0,z1})=>block(X0,x1(0),z0,z1(0),0,.1,m.slab)); block(KX0,LX1,KZ0,KZ1,0,.5,m.slab);
  BL.forEach(({z0,z1,n},bi)=>{ const C=[]; for(let k=0;k<n;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k);
      for(let x=X0+.6;x<=xa-.3;x+=Math.max(2.4,(xa-X0-.9)/Math.max(1,Math.round((xa-X0)/6)))) for(let z=z0+.6;z<=za-.3;z+=(za-z0-.9)/Math.max(1,Math.round((za-z0)/5.6))){ if(x>X0+1&&x<xa-1&&z>z0+1&&z<za-1) continue; bb(C,x-.28,x+.28,y+.1,y+h-.3,z-.28,z+.28,shade(pick(CON),.1)); }
      H.bx(X0,xa,y+h-.34,y+h-.06,z0,za,m.black); for(let x=X0;x<xa-.1;x+=2.3) for(let z=z0;z<za-.1;z+=2.3) bb(C,x+.04,Math.min(xa,x+2.3)-.04,y+h-.32,y+h+.05,z+.04,Math.min(za,z+2.3)-.04,shade(pick(CON),.14)); } mesh(C); });
  // the low block's first two floors already have their back walls
  // outer panels hung so far: whole floors low down, then one here and there
  BL.forEach(({z0,z1,n},bi)=>{ for(let k=0;k<n-1;k++){ const y=Y(k),h=H_(k); [[face('x',x1(k)),z0,z1(k)],[face('z',z1(k)),X0,x1(k)]].forEach(([F,a,b],j)=>{ const c=Math.max(2,Math.round((b-a)/3.15)),u=(b-a)/c; for(let i=0;i<c;i++){ if(hsh(i>>1,k,j+bi)>(k<2?.95:k<4?.6:.18)) continue; const s=a+(i+.5)*u; F.bb(L,a+i*u,a+(i+1)*u,y+.05,y+h-.4,-.28,0,CON[1]); F.bb(K,s-u*.3,s+u*.3,y+1.0,y+h-.75,0,.06,NIGHT); panel(F,a+i*u,a+(i+1)*u,y+.05,y+h-.4,i%3===1?SKY:WHT,[[s-u*.3,s+u*.3,y+.95,y+h-.7]]); } }); } });
  backstorey(flip(face('x',X0)),3.2,20,0,G); block(X0,X0+.5,3.2,20,0,G,m.slab);
  // core: bare concrete to full height, climbing form on top
  { block(KX0,KX1,KZ0,KZ1,0,KE-2.4,m.slab); skin(face('x',KX1),KZ0+.05,KZ1-.05,.05,KE-2.4,{tw:2.3,th:1.5,cols:CON,mt:m.any}); skin(face('z',KZ1),KX0+.05,KX1-.05,.05,KE-2.4,{tw:2.3,th:1.5,cols:CON,mt:m.any});
    const P=[]; bb(P,KX0-.6,KX1+.6,KE-2.6,KE-2.4,KZ0-.6,KZ1+.6,[196,150,92]); [[KX0-.6,KX1+.6,KZ1+.5,KZ1+.6],[KX1+.5,KX1+.6,KZ0-.6,KZ1+.6]].forEach(([a,b,c,d])=>{ bb(P,a,b,KE-1.5,KE-1.4,c,d,YEL); bb(P,a,b,KE-2,KE-1.9,c,d,YEL); }); for(let z=KZ0-.6;z<=KZ1+.6;z+=1.6) bb(P,KX1+.5,KX1+.6,KE-2.4,KE-1.4,z,z+.1,YEL); mesh(P); }
  // tower crane standing on the tall block's back bay, jib over the terraces
  { const C=[],X=-14.4,Z=-12.4,top=KE+3,Yq=[222,160,38]; lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); lattice(C,[X-4.8,top+1,Z],[X+33,top+1,Z],[0,1,0],[0,0,1],.62,Yq,.11);
    bb(C,X-1.6,X+1.6,0,.6,Z-1.6,Z+1.6,[150,148,142]); bb(C,X-5,X-2.8,top-.6,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
    [[X+31,top+1.6],[X-4.4,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
    const hx=X+24,hy=Y(5)+2; C.push([bg([hx,top+.4,Z],[hx,hy+1.6,Z],.05,.05,4),[40,40,40]]); for(let k=0;k<3;k++) bb(C,hx-1.2,hx+1.2,hy+k*.3,hy+.26+k*.3,Z-1.1,Z+1.1,shade(pick(SAND),.06)); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
  siteboard(14.2,-1,.5); flush();
},
// 3: closed in below; the top floors of both blocks still frame, balconies open, core waiting for its mosaic and crown
build3(H){
  const {m,block,bx,face,skin,siteboard,scaffold,mesh,bb,shade,pick}=H, Z=kit(H), {flip,wallP,flush,L}=Z;
  blocks(H,Z,{upto:BL.map(b=>b.n-2),last:1});
  BL.forEach(({z0:Z0,z1,n:N})=>{ for(let k=N-2;k<N;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k);
    { const C=[]; for(let x=X0+.6;x<=xa-.3;x+=(xa-X0-.9)/Math.max(1,Math.round((xa-X0)/6))) for(let z=Z0+.6;z<=za-.3;z+=(za-Z0-.9)/Math.max(1,Math.round((za-Z0)/5.6))){ if(x>X0+1&&x<xa-1&&z>Z0+1&&z<za-1) continue; bb(C,x-.28,x+.28,y+.1,y+h-.3,z-.28,z+.28,shade(pick(CON),.1)); } bx(X0,xa,y+h-.34,y+h-.06,Z0,za,m.black); for(let x=X0;x<xa-.1;x+=2.3) for(let z=Z0;z<za-.1;z+=2.3) bb(C,x+.04,Math.min(xa,x+2.3)-.04,y+h-.32,y+h+.05,z+.04,Math.min(za,z+2.3)-.04,shade(pick(CON),.14)); mesh(C); }
  } });
  { block(KX1,LX1,KZ0,KZ1,0,G,m.slab); face('x',LX1).bx(KZ0+.3,KZ1-.3,.2,G-.5,0,.12,m.black); bx(KX1,LX1,G-.3,G+.1,KZ0,KZ1,m.slab); }
  { block(KX0,KX1,KZ0,KZ1,0,KE-2.4,m.slab); wallP(face('x',KX1),KZ0,KZ1,G,KE-2.4,WHT); wallP(face('z',KZ1),KX0,KX1,Y(7),KE-2.4,WHT); const F=face('z',KZ1); for(let i=0;i<21;i++) for(let j=0;j<9;j++) if(j<6||hsh(i,j)<.5){ const u=(KX1-KX0-1.4)/21; F.bb(L,KX0+.7+i*u+.02,KX0+.7+(i+1)*u-.02,TOPB+1.5+j*u+.02,TOPB+1.5+(j+1)*u-.02,.14,.25,shade(mosaicPx(i,j,21,Math.round((KE-5.1-TOPB)/u)),.1)); } }
  scaffold(face('z',BL[1].z1(0)),X0+.3,x1(0)-.3,Y(4),.3);
  siteboard(14.2,-1,.5); flush();
},
// 1: burnt out. The stepped panel house still stands four and six floors high, every flat gutted black behind charred
// panel edges; sooty blue balcony fronts still trace the terraces, half the mosaic hangs on the cracked core
destroyed1(H){
  const {m,face,rubble,scorch,mesh,bb,bg,at,shade,pick,GEO,trim,J,R,PI}=H, Z=kit(H), {flip}=Z;
  scorch(X0,XE,Z0,ZE);
  const SMK=[[146,140,130],[136,130,121],[154,148,137]], CHAR=[[78,74,70],[70,66,62],[86,82,77]], VOID=[22,20,18], STICK=[44,36,30];
  // smoke stains the precast darker toward the top of what stands: f runs 0 at the foot to 1 at the head
  const tone=f=>{ const a=pick(SMK),b=pick(CHAR),q=Math.min(1,Math.max(0,f)); return shade(a.map((v,i)=>v+(b[i]-v)*q),.06); };
  const S=[],V=[],P=[],K=[];
  // a ragged charred wall: panels of 1.15 m whose height falls away along the wall, smoke tone by height
  const ragwall=(F,s0,s1,y0,hf,t=.4)=>{ const n=Math.max(1,Math.round((s1-s0)/1.15)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,h1=Math.max(.3,hf(a+e/2)+J(.6)); for(let y=y0;y<y0+h1-.05;y+=1.5) F.bb(S,a+.03,a+e-.03,y+.03,Math.min(y0+h1,y+1.5),-t,.02,tone((y-y0)/Math.max(4,h1))); } };
  BL.forEach(({z0:Z0,z1},bi)=>{ const keep=bi?4:6;
    for(let k=0;k<keep;k++){ const y=Y(k),h=H_(k),xa=x1(k),za=z1(k),ys=y+h,top=k===keep-1,f=k/keep;
      // gutted flats: a black void behind the line of piers
      bb(V,X0+.4,xa-.8,y+.02,(top?y+.3:ys-.3),Z0+.4,za-.8,VOID);
      // charred piers between the flats on the sunlit and street faces, lower and broken on the top floor
      [[face('x',xa),Z0,za],[face('z',za),X0,xa]].forEach(([F,a,b])=>{ const n=Math.max(1,Math.round((b-a)/6.3)),u=(b-a)/n;
        for(let i=0;i<=n;i++){ const s=Math.min(b-.4,Math.max(a+.4,a+i*u)), hh=top?h*(.35+R()*.6):h-.3; F.bb(S,s-.4,s+.4,y,y+hh,-.55,.04,tone(f+.1)); }
        for(let i=0;i<n;i++){ const s=a+i*u; if(R()<.55) F.bb(K,s+4.8,Math.min(b-.5,s+5.9),y+.2,y+h*(.35+R()*.45),-.45,-.3,shade(STICK,.2));   // burnt slat panel stumps
          if(R()<.5) F.bb(K,s+.8,s+.9+R()*2.6,y+h*.55,y+h*.62,-.4,-.3,shade([58,62,64],.15)); } });   // a bent sill rail
      // back walls: plain precast, charred, ragged where the floor above came down
      ragwall(flip(face('x',X0)),Z0,za,y,s=>top?h*.6+Math.sin(s*.7)*1.2:h,.4); ragwall(flip(face('z',Z0)),X0,xa,y,s=>top?h*.5+Math.cos(s*.5)*1.2:h,.4);
      if(!top){ // slab over the floor, its sunlit edge chipped; fascia band and the charred planter still trace each terrace
        for(let x=X0;x<xa-.05;x+=2.3) for(let z=Z0;z<za-.05;z+=2.3){ const edge=x>xa-2.4||z>za-2.4; if(edge&&R()<.2) continue; bb(P,x+.04,Math.min(xa,x+2.3)-.04,ys-.3,ys+.04,z+.04,Math.min(za,z+2.3)-.04,tone(f+.25)); }
        [[face('x',xa),Z0,za],[face('z',za),X0,xa]].forEach(([F,a,b],j)=>{ const n=Math.max(1,Math.round((b-a)/2.4)),e=(b-a)/n; for(let i=0;i<n;i++){ if(R()<.12) continue; F.bb(P,a+i*e+.03,a+(i+1)*e-.03,ys-.55,ys+.05,0,.4,tone(f+.15)); }
          for(let i=0;i<n;i++) if(R()<.55) F.bb(K,a+i*e+.2,a+(i+1)*e-.2,ys-.55,ys-.55+.25+R()*.25,.41,.43,shade([34,30,28],.2));   // soot licked up over the openings
          if(j===0||z1(k+1)<za){ const xb=F.ax==='x'?x1(k+1):0; for(let i=0;i<Math.round((b-a)/2.2);i++) if(R()<.7){ const s=a+.6+R()*(b-a-1.2),c=F.ax==='x'?[F.p-1.2-R()*(SX-1.6),ys+.25,s]:[s,ys+.25,F.p-1.2-R()*(SZ-1.6)]; K.push([at(GEO(.4+R()*.9,.2+R()*.3,.4+R()*.8),c[0],c[1],c[2],J(.5),R()*3,J(.5)),shade(pick([...CHAR,[120,116,108]]),.2)]); } for(let i=0;i<n;i++){ if(R()<.2) continue; F.bb(P,a+i*e+.05,a+(i+1)*e-.05,ys+.05,ys+.7+R()*.4,-.2,.1,shade(pick(SKY).map((v,q)=>(v*.66+6)*(1-f*.35)),.12)); }
            for(let s=a+.8;s<b-.6;s+=1.5) if(R()<.6){ const c=F.ax==='x'?[F.p-.45,ys+.7,s]:[s,ys+.7,F.p-.45]; K.push([bg(c,[c[0]+J(.5),c[1]+.5+R()*.7,c[2]+J(.5)],.05,.03,4),STICK]); } } }); }
      else { // the floors above fell into this one: broken slabs pancaked in, leaning every way, a burning heap between
        for(let x=X0+.4;x<xa-1.4;x+=2.4) for(let z=Z0+.4;z<za-1.4;z+=2.4){ if(R()<.22) continue; const u=(x-X0)/(xa-X0),v=(z-Z0)/(za-Z0),dome=Math.sin(PI*Math.min(1,u*1.1))*Math.sin(PI*v);
          P.push([at(GEO(2.2+R()*.5,.3,2.1+R()*.5),x+1.2,y+.5+dome*h*.75+R()*.6,z+1.2,J(.55),J(.3),J(.55)),tone(.75+R()*.3)]); }
        rubble(X0+.6,xa-1.2,Z0+.6,za-1.2,h*.6,70,{ember:.16,cols:[...CHAR,[132,128,120],[60,56,52]]}); }
    } });
  { const k=2,xa=x1(k),ys=Y(k)+H_(k); P.push([at(GEO(2.3,.32,4.4),xa+.2,ys-1.3,-11.5,.0,0,-1.05),tone(.6)]); P.push([at(GEO(2.3,.32,3.6),x1(1)+.3,Y(1)+H_(1)-1.2,12.2,0,0,-.95),tone(.6)]); }
  mesh(V); mesh(S); mesh(P); mesh(K); S.length=P.length=0;
  // core still standing, top storeys cracked away
  { const FX=face('x',KX1),FZ=face('z',KZ1),BX=flip(face('x',KX0)),BZ=flip(face('z',KZ0)), V2=[];
    bb(V2,KX0+.4,KX1-.4,0,TOP-7,KZ0+.4,KZ1-.4,VOID); mesh(V2);
    ragwall(FX,KZ0,KZ1,0,s=>TOP-4+Math.sin(s*1.3)*1.8,.45); ragwall(FZ,KX0,KX1,0,s=>TOP-3.5-Math.abs(s+14)*.45,.45); ragwall(BX,KZ0,KZ1,0,s=>TOP-2.5,.45); ragwall(BZ,KX0,KX1,0,s=>TOP-5,.45);
    const W2=[]; for(let y=G;y<TOP-8;y+=FH) FX.bb(W2,KZ0+1.2,KZ1-1.2,y+.5,y+2.6,.05,.14,shade([20,18,16],.2)); mesh(W2); mesh(S); trim(FX,KZ0+.4,KZ1-.4,TOP-9.6,.3); }
  // lobby gone, heaps at the foot of the sunlit steps
  bb(P,KX1,LX1,0,.4,KZ0,KZ1,CHAR[1]); mesh(P); rubble(KX1,LX1,KZ0,KZ1,2.6,60,{ember:.1,cols:[...CHAR,[150,146,138]]});
  rubble(x1(5),XE-.5,Z0+.5,-3.6,2.2,70,{cols:[...CHAR,[150,146,138],[132,124,112]]}); rubble(x1(3),XE-.5,3.8,ZE-.5,2,60,{cols:[...CHAR,[150,146,138],[132,124,112]]});
  // panels still in place between the gutted flats, white or blue under the soot, with their empty window holes
  BL.forEach(({z0,z1},bi)=>{ for(let k=0;k<(bi?3:5);k++){ const y=Y(k),h=H_(k); [[face('x',x1(k)),z0,z1(k)],[face('z',z1(k)),X0,x1(k)]].forEach(([F,a,b],j)=>{ const c=Math.max(2,Math.round((b-a)/3.15)),u=(b-a)/c; for(let i=0;i<c;i++){ if(hsh(i,k,j+bi*3)>.5-k*.05) continue; const s=a+(i+.5)*u,q=(i%3===1?SKY:WHT).map(v=>v.map(e=>e*(.62-k*.03)+8)); Z.panel(F,a+i*u,a+(i+1)*u,y+.05,y+h-.5,q,[[s-u*.3,s+u*.3,y+.95,y+h-.75]]); } }); } });
  Z.mosaic(face('z',KZ1),KX0+.7,KX1-.7,TOPB+1.5,KE-3.6,{burnt:1}); Z.flush();
},
// 2: a low heap, highest at the back where the blocks were tallest; the core's stump and the stepped wall stubs show what stood
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,J,R,at,GEO}=H, Z=kit(H);
  scorch(X0,XE,Z0,ZE);
  const pile=[[78,74,70],[70,66,62],[86,82,77],[132,128,120],[112,108,100],[60,56,52]];
  // wall stubs in one charred tone, slightly lighter at the foot, so the outline reads without a checkerboard
  const broken=(F,s0,s1,hf)=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/1.15)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,h1=Math.max(.3,hf(a+e/2)+J(.5)); for(let y=0;y<h1;y+=1.5) F.bb(L,a+.03,a+e-.03,y+.03,Math.min(h1,y+1.5),-.5,.02,shade(y<1.4?[112,108,100]:[86,82,77],.08)); } mesh(L); };
  // wall stubs follow the stepped outline: ground floor, then the first step back
  BL.forEach(({z0:Z0,z1})=>{ broken(face('x',x1(0)),Z0,z1(0),s=>1.0+R()*1.0,{cols:BURNTW,t:.5}); broken(face('z',z1(0)),X0,x1(0),s=>.8+R()*1.2,{cols:BURNTW,t:.5});
    broken(face('x',x1(1)),Z0,z1(1)-.5,s=>2.6+R()*1.4,{cols:BURNTW,t:.5}); broken(face('x',x1(2)),Z0,z1(2)-.5,s=>4+R()*1.2,{cols:BURNTW,t:.5});
    // tilted slab pieces along the front edges, burnt planter run
    const P=[]; for(let z=Z0+1;z<z1(0)-2;z+=2.6) if(R()<.6) P.push([at(GEO(2.4,.3,2.3),x1(1)+1.3,1.2+R()*.5,z+1.1,J(.4),J(.2),-.35+J(.2)),shade(pick([[112,108,102],[92,88,84],[128,124,116]]),.2)]);
    for(let z=Z0+.6;z<z1(1)-1;z+=1.3){ P.push([at(GEO(.9,.7,1.25),x1(1)+.45,.35,z+.6,0,J(.2),J(.2)),shade(BURNTW[1],.15)]); P.push([bg([x1(1)+.45,.7,z+.6],[x1(1)+.45+J(.6),1.5+R()*.6,z+.6+J(.6)],.06,.03,4),[40,34,30]]); } mesh(P); });
  rubble(X0+.4,13,Z0+.4,-3.4,6.4,260,{cols:pile,ember:.05}); rubble(X0+.4,11,3.4,ZE-1.5,5.6,230,{cols:pile,ember:.05}); rubble(X0+.4,-6,Z0+.4,ZE-6,4.2,120,{cols:pile});
  block(KX0,KX1,KZ0,KZ1,0,4.6,m.dark); broken(face('x',KX1),KZ0,KZ1,s=>6.4+Math.sin(s*2)*.6,{cols:BURNTW,t:.5}); broken(face('z',KZ1),KX0,KX1,s=>6+Math.sin(s)*.6,{cols:BURNTW,t:.5}); broken(face('x',KX0+.5),KZ0,KZ1,s=>6.4,{cols:BURNTW}); broken(face('z',KZ0+.5),KX0,KX1,s=>5.6,{cols:BURNTW});
  // a bent run of balustrade frame on the heap
  const C=[]; for(let i=0;i<5;i++) C.push([bg([12+i*.6,.4+i*.1,8+i*.7],[12.4+i*.6,1.4+i*.1,8.6+i*.7],.05,.05,4),[54,58,60]]); C.push([bg([12,1.4,8],[15.2,1.9,11.4],.05,.05,4),[54,58,60]]); mesh(C);
  // scraps of blue and white panel lying on the heap
  { const P=[]; for(let i=0;i<46;i++){ const q=pick(i%5<3?SKY:WHT).map(v=>v*.62+14); P.push([at(GEO(1.1+R()*1.3,.16,1+R()*1.1),-12+R()*28,.5+R()*1.6,-17+R()*33,J(.7),R()*3,J(.7)),shade(q,.2)]); } mesh(P); } Z.flush();
}
}); }
