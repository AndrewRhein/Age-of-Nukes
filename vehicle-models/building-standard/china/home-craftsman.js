// Beijing siheyuan (cn-home-craftsman), 2 × 2 tiles: the Chinese counterpart of the Craftsman Bungalow on the same plan.
// Kept: one low, broad house, wide shallow roofs with deep eaves, the entrance set off-centre on the sunny front, its own small roof over it.
// Chinese: grey brick wings round an open court, charcoal tile roofs, a tall main hall with a red-columned veranda at the back,
// a red gate with lanterns at the front, a persimmon tree and a fish jar in the court.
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
const lat=(nx,ny)=>({lw:{nx,ny,warm:.3}}), screen=(F,o)=>C0.latwin(F,o.s-o.w/2,o.s+o.w/2,o.y,o.y+o.h,{warm:.4,...o.lw}); let C0;
const GZ=-3.8, GW=4.4, GD=3.0, GX=9.7, GH=5.2;                                             // gatehouse: centre, width, depth, front line, eaves
const HALL={x0:-8.8,x1:-3.6,z0:-5.6,z1:5.6,y1:6.8,base:1.0,k:'greybrick',o:[...grid('px',[-4.2,-2.1,2.1,4.2],[1.7],1.75,3.3,{d:screen,...lat(2,3)}),{f:'px',s:0,y:1.0,w:2,h:4,d:screen,...lat(2,3),on:1},...grid('nx',[-3.6,0,3.6],[2.6],1.6,2),...grid('pz',[-6.3],[3.3],1.4,1.9),...grid('nz',[-6.3],[3.3],1.4,1.9)]};
const EARS=[[5.6,8.8],[-8.8,-5.6]].map(([z0,z1],i)=>({x0:-8.6,x1:-4.6,z0,z1,y1:4.6,base:.6,k:'greybrick',no:[i?'pz':'nz'],o:[{f:'px',s:(z0+z1)/2,y:1.3,w:1.6,h:2.1},{f:i?'nz':'pz',s:-6.6,y:1.8,w:1.5,h:1.8}]}));
const WINGN={x0:-4.0,x1:5.8,z0:-8.8,z1:-5.0,y1:4.6,base:.6,k:'greybrick',o:[...grid('pz',[-2.4,3.6],[1.3],1.9,2.4,{d:screen,...lat(2,2)}),{f:'pz',s:.6,y:.6,w:1.9,h:3.1,d:screen,...lat(2,2)},...grid('nz',[-1.6,2.6],[2.1],1.5,1.6)]};
const WINGS={x0:-4.0,x1:5.8,z0:5.2,z1:8.8,y1:3.9,base:.6,k:'greybrick',o:[...grid('pz',[-2.2,.9,4.0],[1.5],1.7,1.6,{on:1})]};
const FRONTR={x0:6.6,x1:9.6,z0:-1.6,z1:8.8,y1:3.7,base:.6,k:'greybrick',no:[],o:[...grid('px',[.4,3.4,6.4],[1.4],1.7,1.6,{on:1}),{f:'pz',s:8.1,y:1.5,w:1.3,h:1.5}]};
const FRONTL={x0:6.6,x1:9.6,z0:-8.8,z1:-6.0,y1:3.7,base:.6,k:'greybrick',o:[{f:'px',s:-7.4,y:1.4,w:1.3,h:1.6}]};
const MS=[HALL,...EARS,WINGN,WINGS,FRONTR,FRONTL];
const roofs=C=>{ const t={cols:C.GREY_TILE,tw:.75,th:.8,kind:'gable',flare:.05,gable:C.GREYBRICK}; return {
  hall:{...t,x0:HALL.x0,x1:HALL.x1+1.5,z0:HALL.z0+.5,z1:HALL.z1-.5,y:6.8,h:3.9,over:.85,lift:.3,ax:'z'},
  ear0:{...t,x0:-8.6,x1:-4.6,z0:5.4,z1:8.4,y:4.6,h:2.2,over:.7,lift:.15,ax:'z',band:0}, ear1:{...t,x0:-8.6,x1:-4.6,z0:-8.4,z1:-5.4,y:4.6,h:2.2,over:.7,lift:.15,ax:'z',band:0},
  n:{...t,x0:-3.6,x1:5.4,z0:-8.8,z1:-5.0,y:4.6,h:2.2,over:.8,lift:.2,ax:'x'}, s:{...t,x0:-3.6,x1:5.4,z0:5.2,z1:8.8,y:3.9,h:2.0,over:.8,lift:.2,ax:'x'},
  fr:{...t,x0:6.6,x1:9.6,z0:-1.2,z1:8.4,y:3.7,h:1.8,over:.8,lift:.2,ax:'z'}, fl:{...t,x0:6.6,x1:9.6,z0:-8.4,z1:-6.4,y:3.7,h:1.8,over:.8,lift:.2,ax:'z',band:0},
  gate:{cols:C.GREY_TILE,tw:.7,th:.7,kind:'hipgable',x0:GX-GD,x1:GX,z0:GZ-GW/2,z1:GZ+GW/2,y:GH,h:2.1,over:.75,lift:.5,flare:.1,ax:'z'} }; };
const COLS=[-5.1,-1.7,1.7,5.1].map(z=>[-2.4,z]);
const court=(H,C,S)=>{ S.paving(-3.6,6.6,-5,5.2); H.block(-3.6,-1.8,-5.6,5.6,0,.9,H.m.slab); };

registerBuilding({ id:'cn-home-craftsman', name:'Beijing Courtyard House', role:'Grey brick siheyuan with a red gate · 2 × 2 tiles', dist:52, ty:4.4, seed:977,

build(H){
  const {m,face,mesh,bb,bg,bx,shade,at,cy,GEO,bush,R}=H, C=C0=CN(H), S=shell(H,C), RF=roofs(C), L=[], Q=[], FX=face('x',GX), HF=face('x',HALL.x1);
  court(H,C,S); MS.forEach(M=>S.walls(M));
  // stone edge and steps of the hall terrace, red veranda columns with a painted beam
  H.stairs(face('x',-1.8),-1.3,1.3,0,3,.3,.4,[186,182,172]); for(let z=-5.6;z<5.5;z+=1.12) bb(L,-1.95,-1.72,.62,.95,z+.02,z+1.1,shade(C.TRIM,.12));
  C.pillars(COLS,.9,6.7,.26); C.painted(L,face('x',-2.4),-5.3,5.3,6.0,6.6,-.14,.14); COLS.forEach(([x,z])=>bb(L,HALL.x1,x,6.0,6.3,z-.1,z+.1,shade(C.RED[1],.1)));
  C.lanterns(face('x',-2.4),[-3.4,3.4],4.9,{r:.42,d:.3});
  Object.values(RF).forEach(r=>C.tileroof(r));
  // gate: red doors under a deep eave, stone drums, lanterns, two steps to the street
  C.gatehouse(FX,GZ,GW,GD,GH,{rh:.01,lamps:0,band:0}); 
  C.lanterns(FX,[GZ-1.62,GZ+1.62],3.2,{r:.44,d:.75}); H.stairs(FX,GZ-1.7,GZ+1.7,.05,2,.16,.4,[186,182,172]); C.painted(L,FX,GZ-1.9,GZ+1.9,GH-.72,GH-.22,.06,.3);
  [-1.45,1.45].forEach(o=>L.push([at(cy(.36,.36,.26,14),GX+.42,.62,GZ+o,Math.PI/2),shade([176,172,162],.1)],[at(GEO(.5,.3,.42),GX+.42,.16,GZ+o),shade([160,156,148],.1)]));
  // solar water heater and air conditioners, the way the old courts are lived in today
  C.solarheater(-3.7,8.55,3.2,{w:2.2,pitch:.75}); S.ac(face('z',WINGS.z1),5.2,2.0); S.ac(face('z',HALL.z1),-4.6,5.7);
  // court: persimmon tree with orange fruit, fish jar, potted shrubs
  { const G=[],T=[],x=2.6,z=-1.2; T.push([bg([x,0,z],[x-.1,2.7,z+.1],.2,.13,7),[92,72,54]]); [[.9,.5],[-.8,.6],[.1,-.9]].forEach(([a,b])=>T.push([bg([x-.1,2.4,z+.1],[x+a,3.9,z+b],.1,.06,5),[92,72,54]])); bush(G,x,3.2,z,2.7,1.7,2.7,46); mesh(G,m.leaf); for(let i=0;i<26;i++) Q.push([at(new H.THREE.SphereGeometry(.15,6,5),x+H.J(3),3.1+R()*2,z+H.J(3)),[232,122,38]]); mesh(T); mesh(Q,m.any);
    const P=[]; L.push([at(cy(.75,.6,.8,14),.4,.5,2.2),shade([104,92,80],.1)],[at(cy(.64,.64,.05,14),.4,.9,2.2),[64,104,108]]); [[-1.2,-3.6],[-1.2,3.6],[5.6,-4.2],[5.6,3.8]].forEach(([a,b])=>{ L.push([at(cy(.42,.32,.6,10),a,.44,b),shade([128,80,58],.1)]); bush(P,a,.75,b,.6,.8,.6,8); }); mesh(P,m.leaf); }
  mesh(L);
},

// 1: ring of footings round the court, column stubs, pallets of grey brick and tile
build1(H){ const C=C0=CN(H), S=shell(H,C), {block,m}=H; court(H,C,S); MS.forEach(M=>S.foot(M,{c:.7})); block(GX-GD,GX,GZ-GW/2,GZ+GW/2,0,.4,m.slab); S.pallets([[1,-2,C.GREYBRICK],[1,.4,C.GREYBRICK],[3.6,-1,C.GREY_TILE]],.14); S.timber(-1,2.6,4.6,.14,'x'); H.siteboard(10.3,3,0); },
// 2: brick wings half up, all the roof carpentry standing, red columns of the gate and veranda in place
build2(H){ const {m,block,face,scaffold}=H, C=C0=CN(H), S=shell(H,C), RF=roofs(C); court(H,C,S); [HALL,...EARS,WINGN,WINGS,FRONTR,FRONTL].forEach((M,i)=>S.frame(M,{low:[2.4,2,3,1.6,1.5,1.2,2.2][i],sp:2.8}));
  C.pillars(COLS,.9,6.7,.26); block(GX-GD,GX,GZ-GW/2,GZ+GW/2,0,.4,m.slab); C.pillars([[GX-.3,GZ-GW/2+.3],[GX-.3,GZ+GW/2-.3],[GX-GD+.3,GZ-GW/2+.3],[GX-GD+.3,GZ+GW/2-.3]],.3,GH,.24);
  Object.values(RF).forEach(r=>C.roofframe(r)); scaffold(face('z',HALL.z1+.1),-8.4,-4.2,6.4,3.3); S.pallets([[2.4,-1.6,C.GREY_TILE],[2.4,1,C.GREYBRICK]],.14); H.siteboard(10.3,3,0); },
// 3: walls closed, tiles creeping over the hall and wings, gate roof still bare boards
build3(H){ const {m,block,face,scaffold}=H, C=C0=CN(H), S=shell(H,C), RF=roofs(C); court(H,C,S); MS.forEach(M=>S.walls(M,{st:3})); C.pillars(COLS,.9,6.7,.26);
  C.roofframe({...RF.hall,part:.55}); C.roofframe({...RF.n,part:.7}); C.roofframe({...RF.s,part:.3}); C.roofframe({...RF.fr,part:.45}); C.tileroof({...RF.ear1,band:0}); C.tileroof({...RF.fl,band:0}); C.roofframe({...RF.ear0,part:.4});
  { const F=face('x',GX); block(GX-GD,GX,GZ-GW/2,GZ+GW/2,0,GH,m.slab); C.wall(F,GZ-GW/2,GZ+GW/2,.02,GH,'greybrick',{holes:[[GZ-1.4,GZ+1.4,0,4.3]]}); F.bx(GZ-1.3,GZ+1.3,.05,4.2,0,.06,m.black); C.wall(face('z',GZ+GW/2),GX-GD,GX,.02,GH,'greybrick',{}); C.roofframe({...RF.gate,part:.4}); }
  scaffold(face('z',HALL.z1+.1),-8.4,-4.2,6.4,3.3); S.pallets([[2.4,-1.6,C.GREY_TILE],[2.4,1,C.GREY_TILE,2]],.14); H.siteboard(10.3,3,0); },
// 1: hall roof fallen in, wings burnt open, gate still standing crooked with one leaf gone
destroyed1(H){ const {m,face,broken,rubble,scorch,shade,mesh,at,GEO,cy,bb}=H, C=C0=CN(H), S=shell(H,C), RF=roofs(C), L=[], B=[], t={cols:SO}; scorch(-9,GX,-8.8,8.8); court(H,C,S);
  S.ruin(HALL,(f,s)=>f==='px'?5.4+Math.sin(s*1.1)*1.1:f==='pz'?8.0-Math.abs(s+6.3)*1.1:f==='nz'?9.8-Math.abs(s+6.3)*1.2:5.8+Math.sin(s)*.8,t); EARS.forEach((M,i)=>S.ruin(M,(f,s)=>3.6+Math.sin(s*2+i)*.9,t)); S.ruin(WINGN,(f,s)=>f==='pz'?3.9+Math.sin(s*1.3)*.8:4.2,t); S.ruin(WINGS,(f,s)=>2.7+Math.sin(s*1.7)*1.0,t); S.ruin(FRONTR,(f,s)=>f==='px'?(s>5?1.5:3.3+Math.sin(s)*.5):2.6+Math.sin(s*2)*.6,t); S.ruin(FRONTL,()=>3.0,t);
  C.brokenroof({...RF.hall,y:5.2,h:3.4,sag:1.5,keep:.45,drop:5}); C.brokenroof({...RF.n,y:3.9,h:1.9,sag:.7,keep:.5}); C.brokenroof({...RF.s,y:2.9,h:1.6,sag:.8,keep:.35}); C.brokenroof({...RF.fr,y:3.0,h:1.4,sag:.6,keep:.4});
  // gate: brick jambs, scorched red posts, roof hanging on
  const F=face('x',GX); broken(F,GZ-GW/2,GZ-1.3,()=>4.6,{cols:SO,w:.8}); broken(F,GZ+1.3,GZ+GW/2,()=>3.6,{cols:SO,w:.8}); broken(face('z',GZ+GW/2),GX-GD,GX,()=>3.4,{cols:SO,w:.8}); C.reddoors(F,GZ-.66,1.1,3.4,{y0:.05,q:[84,34,28]}); C.brokenroof({...RF.gate,y:4.3,h:1.8,sag:.5,keep:.6,drop:4.2});
  for(let i=0;i<4;i++) L.push([at(GEO(2.4,.12,.34),GX+.2,.3,GZ+1+i*.38,0,.3,.1),shade(C.RED[1],.2)]); L.push([H.bg([2.6,0,-1.2],[2.4,2.8,-1],.2,.12,6),[44,38,34]],[H.bg([2.4,2.2,-1],[3.3,3.8,-.6],.1,.05,5),[44,38,34]]);
  for(let z=5;z<8;z+=1) bb(B,FRONTR.x1+.02,FRONTR.x1+.02+.01,1,1.01,z,z+.01,[1,1,1]); bb(L,GX+.05,GX+.2,4.0,4.1,GZ-GW/2,GZ-1.3,[60,56,52]); { const T=[]; bb(T,GX+.05,GX+.22,4.1,4.4,GZ-GW/2+.05,GZ-1.35,[1,1,1]); mesh(T.map(q=>q[0]),m.team); }
  mesh(L); C.tilefall(-3,6,-4.6,4.8,70,C.GREY_TILE,.4); rubble(-8.6,-4,-5,5,2.8,120,{ember:.08}); rubble(-3.4,5.4,5.6,8.6,1.6,50,{ember:.05}); rubble(-3.4,5.4,-8.6,-5.4,1.6,40,{ember:.05}); rubble(6.8,9.4,-1,8.4,1.3,40); },
// 2: low ring of brick stumps, tile everywhere, two red gate posts and a leaf
destroyed2(H){ const {m,bx,rubble,scorch,shade,mesh,at,GEO,cy}=H, C=C0=CN(H), S=shell(H,C), L=[], HEAP={cols:[...SO,[150,146,138],[74,78,80],[62,66,68],[112,116,116],[112,34,28]]}; scorch(-9,GX,-8.8,8.8);
  S.ruin(HALL,(f,s)=>f==='nz'?2.4-Math.abs(s+6.3)*.4:1.3+Math.sin(s*1.4)*.6,{cols:SO}); [...EARS,WINGN,WINGS,FRONTR,FRONTL].forEach((M,i)=>S.ruin(M,(f,s)=>.8+Math.sin(s*1.7+i)*.5,{cols:SO}));
  C.brokenroof({x0:-7.6,x1:-3.2,z0:-3,z1:3.4,y:1.1,h:1.5,over:.8,lift:.2,kind:'gable',ax:'z',cols:C.GREY_TILE,tw:.75,th:.8,keep:.55,sag:.8,drop:1.1});
  [[GX-.3,GZ-1.6,2.0],[GX-.3,GZ+1.6,1.2]].forEach(([x,z,h])=>L.push([at(cy(.22,.24,h,10),x,h/2,z),[100,34,28]])); for(let i=0;i<4;i++) L.push([at(GEO(2.4,.12,.36),GX-1.4,.32,GZ-.7+i*.4,0,.3,.1),shade(C.RED[1],.25)]); L.push([H.bg([2.6,0,-1.2],[2.5,1.5,-1.1],.2,.13,6),[44,38,34]]);
  mesh(L); C.tilefall(-3.4,6.4,-4.8,5,120,C.GREY_TILE,.4); C.tilefall(6.6,GX,-8,8.4,50,C.GREY_TILE,.8); rubble(-8.8,-3.8,-8.6,8.6,2.4,230,HEAP); rubble(-3.6,5.6,5.3,8.7,1.3,90,HEAP); rubble(-3.6,5.6,-8.7,-5,1.3,90,HEAP); rubble(6.6,9.6,-8.6,8.6,1.2,110,HEAP); }
});
}
