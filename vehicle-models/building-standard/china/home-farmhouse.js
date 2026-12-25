// Rural three-storey villa (cn-home-farmhouse), 2 × 2 tiles: the Chinese counterpart of the Farmhouse on the same plan.
// Kept: a tall white country house with a long pitched roof, twin front gables over a full-length porch, a lower kitchen wing on +Z,
// a steel water tower on the sunny corner where the windpump stood.
// Chinese: white glazed-tile walls, dark red-brown roof tiles with upturned eaves, red porch columns, spring couplets and lanterns at the
// door, a stainless water tank on the tower, solar heaters, and trays of corn and chillies drying on the kitchen roof.
{
// ---------- house shell: one wall box M drives all six states, so nothing jumps between them ----------
// M = {x0,x1,z0,z1,y0,y1, base (plinth), k (C.wall kind), kw (its options), bk, bw (plinth kind, options), fl (floor levels), o (openings), cut {side:[holes]}, no [sides left out]}
// opening = {f side px|nx|pz|nz, s centre along the wall, y foot, w, h, d (own drawing: (F,o)=>), on (already in at build3)}
const SIDES=['px','pz','nx','nz'], grid=(f,S,Y,w,h,e={})=>S.flatMap(s=>Y.map(y=>({f,s,y,w,h,...e})));
const shell=(H,C)=>{ const {V,THREE,m,face,bb,block,shade,mesh,GEO,at,R,J,pick,broken}=H,{flip}=C, CO=()=>shade([176,174,168],.14);
  const side=(M,f)=>f==='px'?[face('x',M.x1),M.z0,M.z1]:f==='nx'?[flip(face('x',M.x0)),M.z0,M.z1]:f==='pz'?[face('z',M.z1),M.x0,M.x1]:[flip(face('z',M.z0)),M.x0,M.x1];
  const each=(M,fn)=>SIDES.forEach(f=>{ if(!(M.no||[]).includes(f)) fn(f,...side(M,f),(M.o||[]).filter(o=>o.f===f)); });
  const hole=o=>[o.s-o.w/2-.1,o.s+o.w/2+.1,o.y-.1,o.y+o.h+.1];
  // lattice window with a stone sill and a small brick hood
  const win=(F,o)=>{ const {s,y,w,h}=o; C.latwin(F,s-w/2,s+w/2,y,y+h,{warm:.2,...o.lw}); const S=[]; F.bb(S,s-w/2-.28,s+w/2+.28,y-.24,y-.04,0,.46,shade(C.TRIM,.1)); if(!o.bare) F.bb(S,s-w/2-.24,s+w/2+.24,y+h+.08,y+h+.28,0,.4,shade(o.hood||[96,100,102],.12)); mesh(S); };
  const walls=(M,{st=0,kind,kw}={})=>{ const y0=M.y0||0,b=M.base||0; block(M.x0+.08,M.x1-.08,M.z0+.08,M.z1-.08,y0,M.y1-.02,m.slab); each(M,(f,F,a,e,O)=>{ const hs=[...O.map(hole),...(M.cut?.[f]||[])];
    if(b) C.wall(F,a,e,y0,y0+b,M.bk||'greybrick',{...(M.bk==='base'?{}:{d1:.2}),...M.bw,holes:hs}); C.wall(F,a,e,y0+b,M.y1,kind||M.k||'render',{...(kw||M.kw),holes:hs});
    O.forEach(o=>{ if(st===3&&!o.on) F.bx(o.s-o.w/2,o.s+o.w/2,o.y,o.y+o.h,0,.06,m.black); else (o.d||M.win||win)(F,o); }); }); };
  // concrete frame: slab, perimeter columns, floor plates, beams; h stops it part way up
  const frame=(M,{h=M.y1,sp=3,low=0}={})=>{ const L=[],y0=M.y0||0,b=M.base||.4,nx=Math.max(1,Math.round((M.x1-M.x0)/sp)),nz=Math.max(1,Math.round((M.z1-M.z0)/sp)); if(!y0) block(M.x0,M.x1,M.z0,M.z1,0,b,m.slab);
    const Y=y0?y0:b; for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=M.x0+.3+(M.x1-M.x0-.6)*i/nx,z=M.z0+.3+(M.z1-M.z0-.6)*j/nz; bb(L,x-.2,x+.2,Y,h,z-.2,z+.2,CO()); }
    [...(M.fl||[]),M.y1].forEach(y=>{ if(y>h+.01) return; [M.x0+.3,M.x1-.3].forEach(x=>bb(L,x-.18,x+.18,y-.4,y-.02,M.z0+.1,M.z1-.1,CO())); [M.z0+.3,M.z1-.3].forEach(z=>bb(L,M.x0+.1,M.x1-.1,y-.4,y-.02,z-.18,z+.18,CO())); if(y<M.y1) block(M.x0+.1,M.x1-.1,M.z0+.1,M.z1-.1,y-.3,y,m.slab); }); mesh(L);
    if(low) each(M,(f,F,a,e,O)=>C.wall(F,a,e,Y===b&&!y0?0:Y,Y+low,M.k==='greybrick'?'greybrick':'greybrick',{cols:M.raw,holes:O.filter(o=>o.y<Y+low).map(hole)})); };
  // footing: slab, first courses, column stubs with bars
  const foot=(M,{c=.9,sp=3}={})=>{ const L=[],b=M.base||.4,nx=Math.max(1,Math.round((M.x1-M.x0)/sp)),nz=Math.max(1,Math.round((M.z1-M.z0)/sp)); block(M.x0,M.x1,M.z0,M.z1,0,b,m.slab); each(M,(f,F,a,e,O)=>C.wall(F,a,e,0,b+(f==='nx'||f==='nz'?c:0),'greybrick',{cols:M.raw,d1:.2}));
    for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=M.x0+.4+(M.x1-M.x0-.8)*i/nx,z=M.z0+.4+(M.z1-M.z0-.8)*j/nz,h=b+1.2; bb(L,x-.2,x+.2,b,h,z-.2,z+.2,CO()); [[-1,-1],[1,1],[-1,1],[1,-1]].forEach(([p,q])=>bb(L,x+p*.12-.03,x+p*.12+.03,h,h+.65,z+q*.12-.03,z+q*.12+.03,[120,74,52])); } mesh(L); };
  // pallets of brick, tile or stone on a slab
  const pallets=(P,y=0)=>{ const L=[]; P.forEach(([x,z,cols,n=3])=>{ bb(L,x-.95,x+.95,y,y+.18,z-.85,z+.85,[180,134,80]); for(let k=0;k<n;k++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,y+.18+k*.3,y+.44+k*.3,z-.8,z+.8,shade(pick(cols),.22)); }); mesh(L); };
  const timber=(x,z,l,y=0,ax='z',n=6)=>{ const L=[]; for(let i=0;i<n;i++){ const o=(i%3)*.4,k=i/3|0; ax==='z'?bb(L,x+o,x+o+.34,y+k*.36,y+k*.36+.34,z,z+l,shade([196,150,92],.25)):bb(L,x,x+l,y+k*.36,y+k*.36+.34,z+o,z+o+.34,shade([196,150,92],.25)); } mesh(L); };
  // burnt walls cut to a ragged height; openings that still stand are black with charred red bars
  const ruin=(M,hf,{cols,w=.9,kind=0}={})=>{ const L=[]; if(!M.y0) block(M.x0+.1,M.x1-.1,M.z0+.1,M.z1-.1,0,Math.min(.6,Math.max(.35,M.base||0)),m.dark); each(M,(f,F,a,e,O)=>{ broken(F,a,e,s=>hf(f,s),{cols,w,t:.5}); O.forEach(o=>{ const T=hf(f,o.s)-.9; if(o.y+.8>T) return; const y1=Math.min(o.y+o.h,T); F.bb(L,o.s-o.w/2,o.s+o.w/2,o.y,y1,.03,.13,[20,18,16]); [-.5,0,.5].forEach(k=>F.bb(L,o.s+k*o.w-.07,o.s+k*o.w+.07,o.y,y1,.1,.26,shade(o.char||[84,34,28],.2))); }); }); if(L.length) mesh(L); };
  // single-pitch tile slope like the kit's: o top corner, u along the eave, v down the slope; cover(a,b) 0..1 leaves gaps
  const slope=(o,u,v,{cols=C.GREY_TILE,tw=.75,th=.8,cover=()=>1,back=1,lift=.06,cap=0}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); let E=e; if(n.y<0){ n.negate(); E=e.clone().negate(); } const M=new THREE.Matrix4().makeBasis(E,d,n).premultiply(new THREE.Matrix4()),fix=M.determinant()<0; if(fix) M.makeBasis(E.clone().negate(),d,n);
    const nc=Math.max(1,Math.round(lu/tw)),w=lu/nc,nr=Math.max(1,Math.round(lv/th)),h=lv/nr,L=[],put=(g,a,b,k)=>{ g.applyMatrix4(M); const P=O.clone().addScaledVector(e,a).addScaledVector(d,b).addScaledVector(n,k); g.translate(P.x,P.y,P.z); return g; };
    for(let i=0;i<nc;i++) for(let j=0;j<nr;j++){ const a=(i+.5)*w,b=(j+.5)*h; if(!cover((i+.5)/nc,(j+.5)/nr)) continue; const q=shade(pick(cols),.34); L.push([put(GEO(w*.97,h+.05,.08),a,b,lift+j*.004),q.map(x=>x*.62)]); L.push([put(new THREE.CylinderGeometry(w*.3,w*.27,h+.03,5,1,true,-Math.PI/2,Math.PI),a,b,lift+.03),q]); if(j===nr-1) L.push([put(GEO(w*.56,.14,w*.5),a,lv+.02,lift+.08),q.map(x=>Math.min(255,x*1.25+8))]); }
    if(L.length) mesh(L); if(back) H.add(put(GEO(lu,lv,.14),lu/2,lv/2,-.05),m.black); };
  // bare rafters and purlins for a single-pitch roof, same o,u,v as slope
  const rafters=(o,u,v,{q=[196,150,92]}={})=>{ const L=[],P=(a,b)=>o.map((c,i)=>c+u[i]*a+v[i]*b),lu=Math.hypot(...u),lv=Math.hypot(...v),n=Math.max(2,Math.round(lu/1.3)),k=Math.max(2,Math.round(lv/1.7)); for(let i=0;i<=n;i++) C.beam(L,P(i/n,0),P(i/n,1),.2,.28,shade(q,.24),-.12); for(let j=0;j<=k;j++) C.beam(L,P(0,j/k),P(1,j/k),.18,.2,shade(q,.24),.06); mesh(L); };
  // free wall with a shaped top: full-thickness pieces, each its own shade; hole(s) gives [y0,y1] left open
  const strip=(F,a,b,y0,top,{cols=C.RENDER,w=.5,t=.5,h=1.2,hole=null,v=.16,mt}={})=>{ const L=[],n=Math.max(1,Math.round((b-a)/w)),e=(b-a)/n; for(let i=0;i<n;i++){ const s=a+(i+.5)*e,T=Math.min(top(s-e*.4),top(s+e*.4)),O=hole&&hole(s); (O?[[y0,O[0]],[O[1],T]]:[[y0,T]]).forEach(([c,d])=>{ if(d-c<.05) return; const k=Math.max(1,Math.round((d-c)/h)),g=(d-c)/k; for(let j=0;j<k;j++) F.bb(L,a+i*e+.012,a+(i+1)*e-.012,c+j*g+(j?.015:0),c+(j+1)*g,-t,R()*.03,shade(pick(cols),v)); }); } mesh(L,mt); };
  // tile coping along a shaped wall top: P = [[s,y],...] on plane F, wall t thick
  const coping=(F,P,{t=.5,q=[76,80,82],k=1}={})=>{ const L=[],at3=([s,y],d=0)=>F.ax==='x'?[F.p-t/2+d,y,s]:[s,y,F.p-t/2+d]; for(let i=0;i<P.length-1;i++){ const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.42)); C.beam(L,at3(a),at3(b),t+.5*k,.16*k,shade(q.map(x=>x*.6),.15),.05); C.beam(L,at3(a),at3(b),.28*k,.3*k,shade(q.map(x=>x*1.12),.12),.3*k); for(let j=0;j<n;j++){ const f=(j+.5)/n,s=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f; F.bb(L,s-.13,s+.13,y+.08,y+.24*k,-t-.27*k,.27*k,shade(q,.3)); } } mesh(L); };
  // thin team strip on a wall plane
  const band=(F,a,b,y,d=.3)=>{ F.bx(a,b,y-.17,y+.17,0,d,m.black); const L=[],n=Math.max(1,Math.round((b-a)/.95)),w=(b-a)/n; for(let i=0;i<n;i++) F.bb(L,a+i*w+.05,a+(i+1)*w-.05,y-.13,y+.13,.05,d+.05,[1,1,1]); mesh(L.map(q=>q[0]),m.team); };
  const ac=(F,s,y)=>{ const L=[]; F.bb(L,s-.6,s+.6,y-.45,y+.45,.1,.75,shade([222,224,220],.08)); F.bb(L,s-.42,s+.16,y-.3,y+.3,.75,.8,[70,76,78]); F.bb(L,s-.65,s+.65,y-.56,y-.45,0,.8,[90,96,98]); mesh(L); };
  const paving=(x0,x1,z0,z1,{y=.14,q=[150,150,146],s=1}={})=>{ const S=[],nx=Math.round((x1-x0)/s),nz=Math.round((z1-z0)/s),a=(x1-x0)/nx,b=(z1-z0)/nz; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*a+.02,x0+(i+1)*a-.02,0,y,z0+j*b+.02,z0+(j+1)*b-.02,shade(q,.2)); mesh(S); };
  const bamboo=(x,z,h=4.2,n=9,sp=1.4)=>{ const L=[],G=[]; for(let i=0;i<n;i++){ const a=[x+J(sp*.7),0,z+J(sp)]; L.push([H.bg(a,[a[0]+J(.5),h+R(),a[2]+J(.5)],.05,.04,5),[104,128,62]]); } H.bush(G,x,h*.55,z,sp*.95,h*.55,sp*1.15,Math.round(n*2.2)); mesh(L); mesh(G,m.leaf); };
  // drop meshes that a torn roof left without any pieces
  const clean=()=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
  return {clean,rafters,strip,coping,side,each,walls,frame,foot,pallets,timber,ruin,slope,band,ac,paving,bamboo,win,CO}; };
const SO=[[150,146,136],[120,115,106],[86,82,76],[62,59,55],[134,128,118],[98,92,86]];
// ---------- shared by every state (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, FL=.6, F2=4.2, F3=7.6, E=10.8, BX=5.5, CG=[-4.6,2.2], DOOR=-1.2;   // main box, floors, eaves, front bays
const PX=6.7, PY=3.75, PZ0=-8.2, PZ1=5.2, COLZ=[-7.7,-5.0,-2.6,.2,2.6,4.7];                       // porch: outer edge, eave, ends, columns
const TW=[7.55,-6.5], TH=15.0, TB=1.0, TR=1.4;                                                      // water tower: centre, platform height, half width, tank radius
const TILEW=[[232,232,226],[224,225,219],[240,239,232],[216,218,212]], BAND=[[150,82,64],[138,74,58],[160,90,70]], RB=[[128,70,56],[116,62,50],[140,80,64],[122,66,54],[132,74,60]], STEELQ=[196,202,204];
const w0={hood:[168,96,76],lw:{q:[88,94,98],warm:.16}};
const MAIN={x0:X0,x1:X1,z0:Z0,z1:Z1,y1:E,base:FL,bk:'base',k:'white',kw:{tw:1.0,th:.62,cols:TILEW},fl:[F2,F3],o:[...grid('px',[-6.3,-3.9,1.5,3.7],[1.5],1.5,1.9,w0),{f:'px',s:DOOR,y:FL,w:1.9,h:3,d:()=>{}},{f:'px',s:DOOR,y:F2+.1,w:1.7,h:2.6,bare:1,...w0},{f:'px',s:DOOR,y:F3+.1,w:1.7,h:2.3,bare:1,...w0},
  ...grid('nx',[-6.2,-2.8,.4,3.4],[1.5,5.1,8.4],1.5,1.7,w0),...grid('nz',[-2.6,1.8],[1.5,5.1,8.4],1.5,1.7,w0),...grid('pz',[-2.9,1.9],[8.3],1.5,1.7,w0),{f:'pz',s:2.8,y:5.0,w:1.3,h:1.8,...w0}]};
const BAYS=CG.map(c=>({x0:X1-.4,x1:BX,z0:c-1.55,z1:c+1.55,y0:F2,y1:10.7,k:'white',kw:{tw:.9,th:.62,cols:TILEW},no:['nx'],o:[{f:'px',s:c,y:4.9,w:2.1,h:2.0,on:1,...w0,lw:{q:[88,94,98],nx:3,ny:2}},{f:'px',s:c,y:7.9,w:2.1,h:1.9,on:1,...w0,lw:{q:[88,94,98],nx:3,ny:1}}]}));
const WING={x0:-4.4,x1:1.6,z0:Z1,z1:11.0,y1:4.4,base:FL,bk:'base',k:'white',kw:{tw:1.0,th:.62,cols:TILEW},no:['nz'],o:[{f:'px',s:7.0,y:FL,w:1.3,h:2.6,d:(F,o)=>{}},{f:'px',s:9.3,y:1.6,w:1.5,h:1.5,...w0},{f:'pz',s:-1.4,y:1.6,w:2.6,h:1.6,...w0},{f:'nx',s:8,y:1.6,w:1.6,h:1.5,...w0}]};
const roofs=C=>{ const t={cols:RB,tw:.75,th:.8,gable:[[226,224,216],[218,216,208]]}; return { main:{...t,kind:'hipgable',x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:3.1,over:.9,lift:.45,flare:.1,ax:'z'},
  g0:{...t,kind:'gable',x0:0,x1:BX,z0:CG[0]-1.55,z1:CG[0]+1.55,y:10.7,h:2.75,over:.55,lift:.12,flare:0,ax:'x',tw:.65,th:.7}, g1:{...t,kind:'gable',x0:0,x1:BX,z0:CG[1]-1.55,z1:CG[1]+1.55,y:10.7,h:2.75,over:.55,lift:.12,flare:0,ax:'x',tw:.65,th:.7},
  wing:{...t,kind:'skirt',x0:WING.x0,x1:WING.x1,z0:Z1+.7,z1:WING.z1,y:4.3,h:.75,run:.6,over:.6,lift:.3,flare:.05,tw:.65,th:.65} }; };
const PENT={h:1.05,cols:RB,tw:.75,th:.8,lift:.3};
const slabP=H=>{ H.block(X1,PX-.15,PZ0,PZ1,0,FL,H.m.slab); };
// steel tower legs with cross bracing up to height h
const tower=(H,h)=>{ const L=[]; H.lattice(L,[TW[0],0,TW[1]],[TW[0],h,TW[1]],[1,0,0],[0,0,1],TB,[150,158,162],.13); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>H.bb(L,TW[0]+a*TB-.35,TW[0]+a*TB+.35,0,.3,TW[1]+b*TB-.35,TW[1]+b*TB+.35,[170,168,162])); H.mesh(L); };
const deckT=(H,y)=>{ const L=[]; for(let i=0;i<6;i++) H.bb(L,TW[0]-1.45,TW[0]+1.45,y-.2,y,TW[1]-1.45+i*.483+.02,TW[1]-1.45+(i+1)*.483-.02,H.shade([128,136,140],.2)); H.mesh(L); };
// stainless tank lying on its side after the fall
const lying=(H,x,y,z,ry,q)=>{ const L=[],a=[Math.cos(ry),-Math.sin(ry)]; for(let k=0;k<5;k++) L.push([H.at(H.cy(TR-(k===0||k===4?.18:0),TR-(k===0||k===4?.18:0),.62,16),x+a[0]*(k-2)*.64,y,z+a[1]*(k-2)*.64,0,ry,Math.PI/2),H.shade(q,.35)]); H.mesh(L); };

registerBuilding({ id:'cn-home-farmhouse', name:'Village Villa', role:'Three-storey country home with porch and water tower · 2 × 2 tiles', dist:54, ty:6.8, seed:963,

build(H){
  const {m,face,mesh,bb,bg,bx,shade,pick,at,cy,GEO,bush,R,J}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[], Q=[], T=[], FX=face('x',X1), PF=face('x',PX-.15);
  S.walls(MAIN); BAYS.forEach(M=>S.walls(M)); S.walls(WING); slabP(H);
  // red-brown tile courses at each floor line and on the corners
  [[FX,PZ0+.4,CG[0]-1.6],[FX,CG[0]+1.6,CG[1]-1.6],[FX,CG[1]+1.6,Z1],[face('z',Z1),X0,X1]].forEach(([F,a,b])=>[F3].forEach(y=>C.brick(F,a,b,y-.42,y,{cols:BAND,len:.8,h:.42,d1:.2}))); CG.forEach(c=>C.brick(face('x',BX),c-1.55,c+1.55,F3-.5,F3-.08,{cols:BAND,len:.7,h:.42,d1:.2})); C.brick(face('z',Z1),X0,X1,F2+.6,F2+1.0,{cols:BAND,len:.8,h:.4,d1:.2});
  [Z0+.25,Z1-.25].forEach(z=>C.brick(FX,z-.25,z+.25,F2+1,E-.3,{cols:BAND,len:.5,h:.6,d1:.2}));
  Object.values(RF).forEach(r=>{ C.tileroof(r); });
  // balcony between the bays on both upper floors, white balusters
  [F2,F3].forEach(y=>{ bx(X1,BX+.35,y-.25,y,CG[0]+1.55,CG[1]-1.55,m.slab); const F=face('x',BX+.2); for(let z=CG[0]+1.7;z<CG[1]-1.6;z+=.36) L.push([at(cy(.07,.11,.75,6),BX+.2,y+.42,z),shade([236,234,226],.08)]); F.bb(L,CG[0]+1.55,CG[1]-1.55,y+.8,y+.96,-.12,.14,shade(C.TRIM,.08)); F.bb(L,CG[0]+1.55,CG[1]-1.55,y-.02,y+.1,-.12,.14,shade(C.TRIM,.08)); });
  // ---------- porch: tiled pent roof on red columns, stone deck, balusters, steps ----------
  C.pent(FX,PZ0,PZ1,PY,PX-X1+.45,{...PENT,band:1}); C.pillars(COLZ.map(z=>[PX-.55,z]),FL,PY+.1,.24); C.painted(L,face('x',PX-.55),COLZ[0],COLZ[5],PY-.42,PY+.02,-.12,.12);
  for(let z=PZ0;z<PZ1-.1;z+=1.12) bb(L,PX-.5,PX-.05,FL-.16,FL+.03,z+.02,Math.min(PZ1,z+1.12)-.02,shade(C.TRIM,.12));
  COLZ.slice(0,5).forEach((a,i)=>{ if(i===2) return; const b=COLZ[i+1]; bb(L,PX-.68,PX-.42,FL+.78,FL+.92,a,b,shade(C.TRIM,.1)); for(let z=a+.5;z<b-.3;z+=.38) L.push([at(cy(.07,.11,.76,6),PX-.55,FL+.4,z),shade([236,234,226],.08)]); });
  H.stairs(face('x',PX-.2),DOOR-1.3,DOOR+1.3,0,2,FL/2.2,.42,[186,182,172]);
  // front door: steel double door in red, couplets on both sides and a banner over it, lanterns
  C.reddoors(FX,DOOR,1.8,2.7,{y0:FL}); [-1.4,1.4].forEach(o=>{ FX.bb(Q,DOOR+o-.2,DOOR+o+.2,1.2,3.3,.14,.24,C.SIGNRED); for(let k=0;k<5;k++) FX.bb(Q,DOOR+o-.1,DOOR+o+.1,1.4+k*.37,1.62+k*.37,.24,.28,C.GOLD); }); C.lanterns(face('x',PX-.55),[DOOR-1.0,DOOR+1.0],PY-.85,{r:.34,d:.1});
  // ---------- kitchen wing: door, flue, drying trays on the flat roof ----------
  { const F=face('x',WING.x1); F.bb(L,6.35,7.65,FL,3.2,.02,.14,shade([112,76,52],.1)); for(let k=0;k<4;k++) F.bb(L,6.45+k*.3,6.7+k*.3,FL+.1,3.1,.14,.2,shade([132,92,62],.15)); C.pent(F,6.0,8.0,3.35,1.1,{cols:RB,tw:.6,th:.6,lift:.15}); F.bb(L,6.2,7.8,0,FL-.1,0,.9,shade(C.TRIM,.1));
    const y=5.05; [[-3.0,7.2,[222,168,44]],[-3.0,9.2,[222,168,44]],[-.7,7.2,[186,42,28]],[-.7,9.2,[206,120,40]]].forEach(([x,z,q])=>{ L.push([at(cy(.92,.92,.12,16),x,y+.12,z),[176,140,88]]); for(let i=0;i<46;i++){ const a=R()*6.28,r=Math.sqrt(R())*.8; T.push([at(GEO(.2,.12,.12),x+Math.cos(a)*r,y+.23+R()*.06,z+Math.sin(a)*r,0,R()*3,0),shade(q,.4)]); } });
    C.brick(face('x',-3.0),10.0,10.8,4.4,7.0,{cols:BAND,len:.4,h:.3}); bx(-3.8,-3.0,4.4,7.0,10.0,10.8,m.slab); bb(L,-3.95,-2.85,7.0,7.2,9.85,10.95,shade(C.TRIM,.1));
    // strings of corn under the eave
    for(let i=0;i<4;i++) for(let k=0;k<4;k++) T.push([at(GEO(.2,.34,.2),1.95,3.55-k*.3,8.2+i*.0+i*.75-.1+J(.04)),shade([226,170,44],.2)]); }
  // ---------- water tower: braced steel, platform with rail, stainless tank ----------
  tower(H,TH); deckT(H,TH); H.silo(TW[0],TW[1],TR,2.9,{y0:TH,q:STEELQ,rows:4,n:16}); { const P=[]; for(let i=0;i<16;i++) P.push(at(GEO(.52,.34,.14),TW[0]+Math.sin(i/16*6.283)*(TR+.12),TH+1.4,TW[1]+Math.cos(i/16*6.283)*(TR+.12),0,i/16*6.283,0)); mesh(P,m.team);
    L.push([bg([TW[0]-.5,.1,TW[1]-.3],[TW[0]-.5,TH,TW[1]-.3],.1,.1,6),[86,120,136]]); for(let y=.5;y<TH+2.6;y+=.42) bb(L,TW[0]+1.02,TW[0]+1.5>9?9.05:TW[0]+1.5,y,y+.07,TW[1]-.25,TW[1]+.25,[150,158,162]); [-.25,.25].forEach(o=>bb(L,TW[0]+1.42,TW[0]+1.5,.1,TH+2.7,TW[1]+o-.04,TW[1]+o+.04,[150,158,162])); }
  // roof: two solar heaters, gutters' downpipes, air conditioners
  C.solarheater(2.25,12.05,-1.2,{w:2.3,pitch:.62}); [[2.9,9.4],[-4.3,5.9]].forEach(([s,y],i)=>S.ac(i?face('z',Z1):face('z',Z1),s-(i?0:3),y));
  [Z0+.7,Z1-.7].forEach(z=>L.push([bg([X1+.3,PY+1.3,z],[X1+.3,E-.5,z],.09,.09,6),[214,216,210]]));
  { const P=[]; [[PX-.6,DOOR-1.75],[PX-.6,DOOR+1.75]].forEach(([a,b])=>{ L.push([at(cy(.3,.24,.5,10),a+.15,FL+.28,b*1),shade([128,80,58],.1)]); bush(P,a+.15,FL+.5,b,.4,.6,.4,6); }); mesh(P,m.leaf); }
  mesh(L); mesh(Q,m.sign); mesh(T);
},

// 1: slab, footings, column stubs, porch base, tower feet, tile and brick on pallets
build1(H){ const C=CN(H), S=shell(H,C), {m,bb,mesh}=H, L=[]; S.foot(MAIN,{c:.6}); S.foot(WING,{c:.6}); slabP(H); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>{ bb(L,TW[0]+a*TB-.35,TW[0]+a*TB+.35,0,.3,TW[1]+b*TB-.35,TW[1]+b*TB+.35,[170,168,162]); bb(L,TW[0]+a*TB-.1,TW[0]+a*TB+.1,.3,1.7,TW[1]+b*TB-.1,TW[1]+b*TB+.1,[150,158,162]); }); mesh(L); S.pallets([[-2,-5,C.WHITEBRICK],[-2,-2.6,C.WHITEBRICK],[1,-2.6,RB],[-1.4,8,C.WHITEBRICK]],FL); S.timber(-2.4,.4,4,FL); H.siteboard(PX+.6,3.4,0); },
// 2: three-storey concrete frame, brick infill rising, roof carpentry, the tower legs up
build2(H){ const {block,m,face,scaffold}=H, C=CN(H), S=shell(H,C), RF=roofs(C), raw=[[168,98,70],[156,88,62],[178,108,78]]; S.frame({...MAIN,raw},{low:2.2}); S.frame({...WING,raw},{low:1.8}); slabP(H); C.wall(face('z',Z1),X0,X1,F2,F2+2.4,'greybrick',{cols:raw}); C.wall(face('x',X1),Z0,-3,F2,F2+1.6,'greybrick',{cols:raw});
  BAYS.forEach(M=>{ [F2,F3].forEach(y=>block(X1,BX,M.z0,M.z1,y-.3,y,m.slab)); S.frame({...M,x0:X1+.1,fl:[F3]},{sp:3}); }); Object.values(RF).filter(r=>r.kind!=='skirt').forEach(r=>C.roofframe(r)); C.roofframe(RF.wing); C.pillars(COLZ.map(z=>[PX-.55,z]),FL,PY+.1,.24); S.rafters([X1,PY+PENT.h,PZ0],[0,0,PZ1-PZ0],[PX-X1+.4,-PENT.h,0]); tower(H,9); scaffold(face('z',Z1+.05),X0+.2,X1-.2,E-.6,.1); H.siteboard(PX+.6,3.4,0); },
// 3: white tile on most of the front, raw red brick on the shaded side, tiles over half the roof, tank not hoisted yet
build3(H){ const {block,m,face,scaffold}=H, C=CN(H), S=shell(H,C), RF=roofs(C), raw=[[168,98,70],[156,88,62],[178,108,78]]; S.walls({...MAIN,no:['pz']},{st:3}); C.wall(face('z',Z1),X0,X1,0,E,'greybrick',{cols:raw,holes:MAIN.o.filter(o=>o.f==='pz').map(o=>[o.s-o.w/2,o.s+o.w/2,o.y,o.y+o.h])}); BAYS.forEach(M=>S.walls(M,{st:3})); S.walls(WING,{st:3,kind:'greybrick',kw:{cols:raw}}); slabP(H); face('x',X1).bx(DOOR-.9,DOOR+.9,FL,3.4,0,.05,m.black);
  C.roofframe({...RF.main,part:.5}); C.tileroof({...RF.g0,band:0}); C.roofframe({...RF.g1,part:.3}); C.roofframe({...RF.wing,part:.5}); C.pillars(COLZ.map(z=>[PX-.55,z]),FL,PY+.1,.24); S.rafters([X1,PY+PENT.h,PZ0],[0,0,PZ1-PZ0],[PX-X1+.4,-PENT.h,0]); S.slope([X1,PY+PENT.h+.18,PZ0],[0,0,6.4],[PX-X1+.4,-PENT.h,0],{cols:RB});
  tower(H,TH); deckT(H,TH); scaffold(face('z',Z1+.05),X0+.2,X1-.2,E-.6,.1); H.siteboard(PX+.6,3.4,0); },
// 1: roof burnt through, one front gable gone, tower snapped with the tank lying on the porch
destroyed1(H){ const {m,face,broken,rubble,scorch,shade,mesh,bb,bg,at,GEO}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[], t={cols:SO}; scorch(X0,PX,Z0,WING.z1); slabP(H);
  S.ruin(MAIN,(f,s)=>f==='px'?(s<-1?10.0+Math.sin(s*1.4)*.6:7.6-Math.abs(s-1)*.3):f==='pz'?6.6+Math.sin(s*1.3)*1.4:f==='nx'?8.6-(s+6)*.22:9.8+Math.sin(s)*.5,t); S.ruin(BAYS[0],()=>9.4,t); broken(face('x',BX),CG[1]-1.5,CG[1]+1.5,s=>s>2.2?4.6:6.2,{cols:SO,w:.8}); S.ruin(WING,(f,s)=>3.6+Math.sin(s*1.5)*.8,t);
  H.block(X0+.3,X1-.3,Z0+.3,-1.5,F2-.3,F2,m.dark); H.block(X0+.3,X1-.3,Z0+.3,-3,F3-.3,F3,m.dark);
  C.brokenroof({...RF.main,z1:1.5,y:9.6,h:2.8,sag:1.2,keep:.5,drop:9.4}); C.brokenroof({...RF.g0,y:9.3,h:2.5,sag:.3,keep:.6,drop:5}); C.brokenroof({...RF.wing,y:3.6,h:.7,keep:.6,sag:.2,drop:3.4});
  // porch: two columns still up, the rest of the pent roof hanging
  C.pillars([COLZ[0],COLZ[1],COLZ[5]].map(z=>[PX-.55,z]),FL,PY-.1,.24,{q:[84,36,30]}); S.slope([X1,PY+PENT.h,PZ0],[0,0,4.4],[PX-X1+.3,-PENT.h-.1,0],{cols:C.BURNTILE(RB),cover:(a,b)=>Math.sin(a*9)+b*1.2>.1,back:0}); S.rafters([X1,PY+PENT.h-.1,PZ0],[0,0,5.4],[PX-X1+.3,-PENT.h-.1,0],{q:[58,48,42]});
  tower(H,6.4); H.lattice(L,[TW[0]-.2,6.2,TW[1]+.2],[TW[0]-3.2,8.6,TW[1]+3.4],[.7,0,.7],[0,1,0],.8,[120,122,122],.12); lying(H,PX-.6,1.55,2.4,1.45,[150,152,150]);
  { const B=[]; for(let z=-7.8;z<-6.3;z+=1) bb(B,X1+.05,X1+.22,E-1.5,E-1.2,z+.05,z+.95,[1,1,1]); mesh(B.map(q=>q[0]),m.team); }
  mesh(L); C.tilefall(X1,PX,-3.5,5,50,RB,.9); C.tilefall(-4,1.4,5.4,10.6,24,RB,1.2); rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,3.4,150,{ember:.08}); rubble(-4,1.2,5.4,10.6,1.8,50,{ember:.05}); rubble(X1,PX,-2.5,5,1.4,40); },
// 2: heap of white tile, brick and red-brown roof tiles, stump of the tower and the crumpled tank
destroyed2(H){ const {m,rubble,scorch,shade,mesh,at,GEO,cy,bg,face}=H, C=CN(H), S=shell(H,C), L=[], HEAP={cols:[...SO,[204,204,198],[186,186,180],[168,98,70],[128,70,56],[116,62,50]]}; scorch(X0,PX,Z0,WING.z1); S.ruin(MAIN,(f,s)=>f==='nz'?3.0-Math.abs(s+2)*.4:1.4+Math.sin(s*1.3)*.7,{cols:SO}); S.ruin(WING,(f,s)=>1+Math.sin(s*2)*.5,{cols:SO}); H.block(X1,PX-.15,PZ0,PZ1,0,.4,m.dark);
  C.brokenroof({x0:-3.6,x1:1.6,z0:-5.6,z1:.6,y:1.6,h:1.6,over:.8,lift:.25,kind:'gable',ax:'z',cols:RB,tw:.75,th:.8,keep:.55,sag:.8,drop:1.5});
  [[1,1,1.8],[1,-1,2.6],[-1,1,1.2],[-1,-1,2.9]].forEach(([a,b,h])=>L.push([bg([TW[0]+a*TB,0,TW[1]+b*TB],[TW[0]+a*TB-.4,h,TW[1]+b*TB+.3],.13,.13,5),[104,104,102]])); lying(H,PX-1.0,1.35,1.8,1.2,[138,138,134]); [[-7.7,1.6],[4.7,1.1]].forEach(([z,h])=>L.push([at(cy(.22,.24,h,10),PX-.55,.35+h/2,z),[100,34,28]]));
  mesh(L); C.tilefall(X1,PX,-8,5,60,RB,.8); C.tilefall(-4,3,1,4.8,40,RB,1.4); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.4,360,HEAP); rubble(-4.2,1.4,Z1,10.8,1.7,110,HEAP); rubble(X1,PX,PZ0,PZ1,1.1,80,HEAP); }
});
}
