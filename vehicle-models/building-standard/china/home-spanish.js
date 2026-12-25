// Fujian red-brick house (cn-home-spanish), 2 × 2 tiles: the Chinese counterpart of the Spanish Revival House on the same plan.
// Kept: a two-storey main block behind an arcade, a lower wing running to the sunny front, a square tower on the sunny corner,
// a walled garden court with a small roofed gate, warm clay tiles.
// Chinese: Minnan red brick on a pale granite base, swallowtail ridges that sweep up and fork at both ends, jade-green lattice windows,
// a granite and brick watchtower with a gallery, a water jar and bougainvillea in the court.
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
const MX0=-8, MX1=-1.5, MZ0=-6, MZ1=7, ME=9.0, WX1=8, WZ0=-5.8, WZ1=-1, WE=6.0;       // main block; front wing
const TX0=4.7, TX1=8.3, TZ0=-9.6, TZ1=-6.0, TG=11.6, TE=15.4;                          // tower: walls, gallery floor, eaves
const LX1=1.7, LZ0=-1, LZ1=6.6, LE=4.5, LH=5.8, ARCH=[.35,2.8,5.25], AR=.92;           // arcade
const GX=8.4, GZ=7.6, GH=1.9, GC=3.2;                                                    // garden wall, gate centre
const FT=[[178,90,56],[162,80,50],[190,102,66],[152,74,46],[172,86,54]], RB=[[158,78,58],[146,70,52],[170,90,68],[138,66,50],[164,84,62]], GR=[[208,204,192],[196,192,180],[218,214,203],[188,184,173]], JADE=[62,112,90];
const g=(w)=>({len:1.5,h:.62,cols:GR,v:.12,...w}), jw={lw:{q:JADE,warm:.25},hood:[210,206,194]}, bk={bk:'greybrick',bw:g(),k:'greybrick',kw:{cols:RB,len:.8,h:.32}};
const MAIN={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y1:ME,base:2.4,fl:[4.6],...bk,o:[...grid('px',[.35,2.8,5.25],[6.1],1.5,2.1,jw),{f:'px',s:2.8,y:.3,w:1.8,h:3,d:()=>{}},...grid('px',[.35,5.25],[1.3],1.3,1.9,jw),...grid('pz',[-6.3,-3.2],[1.6,5.9],1.5,2.0,jw),...grid('nx',[-4,0,4],[1.6,5.9],1.5,1.9,jw),{f:'nz',s:-5,y:5.9,w:1.5,h:1.9,...jw}]};
const WING={x0:MX1,x1:WX1,z0:WZ0,z1:WZ1,y1:WE,base:1.9,...bk,no:['nx'],o:[{f:'px',s:-3.4,y:1.2,w:2.5,h:3.0,...jw,lw:{q:JADE,nx:3,ny:2,warm:.35}},...grid('pz',[3.4,6.2],[1.7],1.4,2.1,jw),...grid('nz',[.8,3],[1.7],1.4,1.9,jw)]};
const TOWER={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y1:TG,base:6.4,fl:[4,7.8],...bk,o:[{f:'px',s:-7.8,y:8.2,w:1.0,h:1.7,...jw},{f:'px',s:-7.8,y:3.4,w:.7,h:1.2,...jw},{f:'pz',s:6.5,y:8.2,w:1.0,h:1.7,...jw},{f:'nx',s:-7.8,y:8.2,w:1,h:1.7,...jw}]};
const GAL={x0:TX0-.35,x1:TX1+.35,z0:TZ0-.35,z1:TZ1+.35,y0:TG,y1:TE,...bk};
const roofs=C=>{ const t={cols:FT,tw:.7,th:.75,kind:'gable',flare:.05,gable:RB,rs:.45}; return {
  main:{...t,x0:MX0,x1:MX1,z0:MZ0+.2,z1:MZ1-.2,y:ME,h:2.9,over:.75,lift:.45,ax:'z'}, wing:{...t,x0:-3.2,x1:WX1-.1,z0:WZ0,z1:WZ1,y:WE,h:2.3,over:.65,lift:.35,ax:'x',ins:0},
  tower:{...t,kind:'hipgable',x0:TX0-.2,x1:TX1+.2,z0:TZ0-.2,z1:TZ1+.2,y:TE,h:2.2,over:.75,lift:.6,flare:.1,ax:'z'}, gate:{...t,x0:GX-1.0,x1:GX+.1,z0:GC-1.5,z1:GC+1.5,y:3.5,h:.95,over:.5,lift:.25,ax:'z',band:0} }; };
// swallowtail ridge: a white and jade band under red tile that rises to both ends and splits into two tips. ends = which halves to draw
const swallow=(H,C,ax,c,a,b,y,{rise=1.5,ext=.8,k=1,ends=[-1,1],sag=0,sooty=0}={})=>{ const L=[],n=18,m0=(a+b)/2,hl=(b-a)/2+ext,Y=t=>y+rise*Math.pow(Math.abs(t),2.7)-sag*(1-t*t),pt=(t,dy=0,o=0)=>ax==='z'?[c+o,Y(t)+dy,m0+t*hl]:[m0+t*hl,Y(t)+dy,c+o],tint=q=>H.shade(sooty?q.map(v=>v*.42+20):q,.18);
  for(let i=0;i<n;i++){ const p=-1+2*i/n,q=-1+2*(i+1)/n,mid=(p+q)/2; if(!ends.includes(Math.sign(mid))) continue; C.beam(L,pt(p),pt(q),.42*k,.34*k,tint(GR[2]),.12*k); C.beam(L,pt(p),pt(q),.32*k,.3*k,tint(i%2?JADE:[212,150,70]),.42*k); C.beam(L,pt(p),pt(q),.52*k,.16*k,tint(FT[i%4]),.64*k); C.beam(L,pt(p),pt(q),.26*k,.18*k,tint(FT[2]),.8*k); }
  ends.forEach(e=>[-1,1].forEach(o=>{ const s=pt(e,.5*k,0),u=e*.62*k,v=o*.42*k; const t1=ax==='z'?[s[0]+v,s[1]+.55*k,s[2]+u]:[s[0]+u,s[1]+.55*k,s[2]+v],t2=ax==='z'?[t1[0]+v*.7,t1[1]+.75*k,t1[2]+u*.55]:[t1[0]+u*.55,t1[1]+.75*k,t1[2]+v*.7]; C.beam(L,s,t1,.22*k,.34*k,tint(FT[0])); C.beam(L,t1,t2,.15*k,.22*k,tint(FT[2])); })); H.mesh(L); };
const tails=(H,C)=>{ swallow(H,C,'z',(MX0+MX1)/2,MZ0,MZ1,ME+2.95,{rise:1.7}); swallow(H,C,'x',(WZ0+WZ1)/2,-1.4,WX1,WE+2.35,{rise:1.3,ext:.65,k:.85,ends:[1]}); swallow(H,C,'x',(WZ0+WZ1)/2,-1.4,WX1,WE+2.35,{rise:0,ext:0,k:.85,ends:[-1]}); swallow(H,C,'z',(TX0+TX1)/2,TZ0+.9,TZ1-.9,TE+2.25,{rise:1.1,ext:.5,k:.75}); };
const arc=(s,P,r,ys)=>{ for(const c of P) if(Math.abs(s-c)<r) return [0,ys+Math.sqrt(r*r-(s-c)**2)]; return null; };
const LOGR=[[MX1,LH,LZ0+.1],[0,0,LZ1-LZ0+.35],[LX1+.5-MX1,LE-LH-.2,0]];
const arcade=(H,C,S,{cols=RB,top=()=>LE,hole=1}={})=>{ const F=H.face('x',LX1),G=H.face('z',LZ1); S.strip(F,LZ0,LZ1,.3,top,{cols,t:.5,w:.26,h:.5,hole:s=>arc(s,ARCH,AR,2.7)}); S.strip(G,MX1,LX1,.3,top,{cols,t:.5,w:.26,h:.5,hole:s=>arc(s,[0],AR,2.7)}); };
const court=(H,S)=>{ S.paving(MX1,GX,LZ0,GZ,{y:.18,q:[186,182,170],s:1.1}); H.block(MX1,LX1,LZ0,LZ1,0,.3,H.m.slab); };
const wallT=(H,C,S,{cop=1,cols=RB,h=()=>GH}={})=>{ [[H.face('x',GX),LZ0,GC-1.3],[H.face('x',GX),GC+1.3,GZ],[H.face('z',GZ),LX1-.1,GX]].forEach(([F,a,b])=>{ S.strip(F,a,b,0,s=>Math.min(.7,h(s)),{cols:GR,t:.5,w:1.2,h:.7}); S.strip(F,a,b,.7,h,{cols,t:.42,w:.75,h:.34}); if(cop) S.coping(F,[[a-.1,GH],[b+.1,GH]],{t:.42,q:FT[0]}); }); };
// tower gallery: brick corner piers and arches all round, jade balusters
const gallery=(H,C,S,{cols=RB,top=()=>TE-.02}={})=>{ const {x0,x1,z0,z1}=GAL,F=[[H.face('x',x1),z0,z1],[H.face('z',z1),x0,x1],[H.face('x',x0+.4),z0,z1],[H.face('z',z0+.4),x0,x1]]; F.forEach(([f,a,b])=>{ const c=(a+b)/2; S.strip(f,a,b,TG+.3,top,{cols,t:.4,w:.24,h:.45,hole:s=>{ for(const o of [-.98,.98]) if(Math.abs(s-c-o)<.72) return [TG+.31,TG+2.1+Math.sqrt(.52-(s-c-o)**2)]; return null; }}); }); H.block(x0-.12,x1+.12,z0-.12,z1+.12,TG-.05,TG+.32,H.m.slab); };

registerBuilding({ id:'cn-home-spanish', name:'Fujian Red-Brick House', role:'Swallowtail-roof home with arcade and watchtower · 2 × 2 tiles', dist:56, ty:6.6, seed:93,

build(H){
  const {m,face,mesh,bb,bg,bx,shade,pick,at,cy,GEO,bush,R,J}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[], G=[], Q=[], MF=face('x',MX1), WF=face('x',WX1);
  court(H,S); [MAIN,WING,TOWER].forEach(M=>S.walls(M)); gallery(H,C,S); bx(TX0+.6,TX1-.6,TG+.3,TE,TZ0+.6,TZ1-.6,m.dark);
  // pale granite corner stones and belts
  [[MF,MZ1],[face('z',MZ1),MX1],[face('z',MZ1),MX0+.5],[WF,WZ1],[face('z',WZ1),WX1]].forEach(([F,s],i)=>{ for(let y=2.6;y<(i<3?ME:WE)-.6;y+=.62) F.bb(L,s-(Math.round(y/.62)%2?.7:.45),s,y+.03,y+.58,.03,.2,shade(pick(GR),.12)); });
  [[MF,LZ1+.0,MZ1],[face('z',MZ1),MX0,MX1]].forEach(([F,a,b])=>F.bb(L,a,b,4.55,4.85,0,.24,shade(GR[2],.1))); [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1]].forEach(([F,a,b])=>{ F.bb(L,a,b,6.35,6.62,0,.26,shade(GR[2],.1)); S.band(F,a,b,TG-.35,.24); });
  // ---------- roofs with swallowtail ridges ----------
  C.tileroof(RF.main); C.tileroof(RF.wing); C.tileroof(RF.tower); tails(H,C);
  // gable of the wing: round jade window in a granite ring, painted eave panel
  { const c=(WZ0+WZ1)/2; for(let i=0;i<14;i++){ const a=(i+.5)/14*Math.PI*2; L.push([at(GEO(.4,.22,.32),WX1+.1,WE+.72+Math.sin(a)*.62,c+Math.cos(a)*.62,-a+Math.PI/2),shade(GR[2],.12)]); } WF.bb(L,c-.42,c+.42,WE+.3,WE+1.14,.12,.24,[40,66,58]); WF.bb(L,c-.05,c+.05,WE+.2,WE+1.24,.2,.3,JADE); WF.bb(L,c-.52,c+.52,WE+.67,WE+.77,.2,.3,JADE); for(let z=WZ0+.1;z<WZ1-.2;z+=.8) WF.bb(L,z+.03,z+.77,WE-.62,WE-.2,.05,.24,shade(pick([JADE,[208,150,72],GR[2],[180,84,58]]),.15)); }
  // ---------- arcade, its tiled lean-to roof, door behind ----------
  arcade(H,C,S); S.slope(...LOGR,{cols:FT,tw:.7}); S.band(face('x',LX1+.25),LZ0+.3,LZ1+.2,LE-.18,.2); bb(L,LX1-.1,LX1+.3,LE-.3,LE-.02,LZ0,LZ1+.2,shade([84,48,36],.1)); ARCH.forEach(c=>{ [c-AR-.15,c+AR+.15].forEach(z=>bb(L,LX1-.02,LX1+.1,2.45,2.75,z-.24,z+.24,shade(GR[2],.1))); }); S.strip(face('z',LZ1),MX1,LX1,LE-.05,x=>LE+(LX1+.4-x)*.38,{cols:RB,t:.4,w:.4,h:.5});
  C.reddoors(MF,2.8,1.7,2.8,{y0:.3}); C.lanterns(face('x',LX1),[1.58,4.02],3.35,{r:.34,d:.55});
  // green balustrade along the upper windows
  [.35,2.8,5.25].forEach(c=>{ MF.bb(L,c-1.0,c+1.0,5.86,6.0,0,.62,shade(GR[2],.1)); MF.bb(L,c-1.0,c+1.0,6.62,6.74,.44,.6,shade(GR[0],.1)); for(let s=c-.85;s<c+.9;s+=.28) L.push([at(cy(.07,.1,.62,6),MX1+.52,6.31,s),shade(JADE,.15)]); });
  // gallery balusters
  [[face('x',GAL.x1),GAL.z0,GAL.z1],[face('z',GAL.z1),GAL.x0,GAL.x1]].forEach(([F,a,b])=>[-.98,.98].forEach(o=>{ const c=(a+b)/2+o; F.bb(L,c-.72,c+.72,TG+1.1,TG+1.24,-.3,-.08,shade(GR[2],.1)); for(let s=c-.55;s<c+.6;s+=.28) F.bb(L,s-.07,s+.07,TG+.3,TG+1.12,-.26,-.12,shade(JADE,.15)); }));
  // ---------- garden: red-brick wall, roofed gate, jar, bougainvillea ----------
  wallT(H,C,S); { const F=face('x',GX+.05); [GC-1.3,GC+.95].forEach(z=>{ bx(GX-.7,GX,0,3.5,z,z+.35,m.slab); C.brick(F,z,z+.35,0,3.5,{cols:GR,len:.6,h:.5}); C.brick(face('z',z+.35),GX-.7,GX+.05,0,3.5,{cols:GR,len:.7,h:.5}); }); bx(GX-.7,GX,2.8,3.5,GC-1,GC+1,m.slab); C.brick(F,GC-.95,GC+.95,2.85,3.5,{cols:RB,len:.6,h:.3}); C.reddoors(face('x',GX-.35),GC,1.8,2.7); C.tileroof(RF.gate); swallow(H,C,'z',GX-.45,GC-1.5,GC+1.5,4.45,{rise:.7,ext:.35,k:.55}); C.lanterns(F,[GC-1.12,GC+1.12],2.5,{r:.28,d:.5}); }
  L.push([at(cy(.8,.55,.5,14),4.9,.42,1.0),shade([116,82,58],.1)],[at(cy(.66,.8,.45,14),4.9,.88,1.0),shade([128,92,66],.1)],[at(cy(.58,.58,.05,14),4.9,1.1,1.0),[62,104,104]]);
  { const P=[]; bush(G,7.2,.4,6.5,1.4,1.9,1.4,16); for(let i=0;i<34;i++) P.push([at(GEO(.3,.3,.3),7.2+J(1.9),.7+R()*2.0,6.5+J(1.8),R()*3,R()*3,R()*3),shade([204,62,118],.4)]); bush(G,3.0,.3,6.6,1.2,.9,.8,9); [[2.5,-.3],[7.4,-.2]].forEach(([x,z])=>{ L.push([at(cy(.4,.3,.6,10),x,.46,z),shade(FT[0],.1)]); bush(G,x,.8,z,.6,.9,.6,8); }); mesh(P,m.any); mesh(G,m.leaf); }
  C.solarheater(-2.5,10.0,-3.2,{w:2.1,pitch:.62}); S.ac(face('z',MZ1),-4.75,5.2); mesh(L);
},

// 1: granite footings, tower base two courses up, arcade slab, red brick and tile on pallets
build1(H){ const C=CN(H), S=shell(H,C); court(H,S); [MAIN,WING].forEach(M=>S.foot({...M,base:.5,raw:GR},{c:.6})); S.foot({...TOWER,base:1.4,raw:GR},{c:.7}); S.pallets([[-5,-3,RB],[-5,0,RB],[-5,3,FT],[4.6,2,RB]],.5); S.timber(2.6,-4.4,3.4,.5); H.siteboard(GX-.4,5.2,0); },
// 2: frame with red brick rising, bare rafters, tower at half height in its scaffold
build2(H){ const {m,face,scaffold}=H, C=CN(H), S=shell(H,C), RF=roofs(C); court(H,S); S.frame({...MAIN,base:.5,raw:RB},{low:2.4}); S.frame({...WING,base:.5,raw:RB},{low:1.8}); S.frame({...TOWER,base:.5,raw:GR},{low:5.6,sp:4}); S.frame({...GAL,base:0},{sp:4}); H.block(GAL.x0,GAL.x1,GAL.z0,GAL.z1,TG-.05,TG+.3,m.slab);
  C.roofframe(RF.main); C.roofframe(RF.wing); C.roofframe(RF.tower); arcade(H,C,S,{top:s=>Math.abs(s-2.8)<9&&s>3.9?2.6:4.0}); S.rafters(...LOGR); wallT(H,C,S,{cop:0,h:()=>.75}); scaffold(face('x',TX1),TZ0,TZ1,TG-.4,.05); H.siteboard(GX-.4,5.2,0); },
// 3: brickwork closed, main roof half tiled with one swallowtail set, gallery still open to the rafters
build3(H){ const {m,face,scaffold}=H, C=CN(H), S=shell(H,C), RF=roofs(C); court(H,S); [MAIN,WING,TOWER].forEach(M=>S.walls(M,{st:3})); face('x',MX1).bx(1.95,3.65,.3,3.1,0,.05,m.black); C.roofframe({...RF.main,part:.5}); swallow(H,C,'z',(MX0+MX1)/2,MZ0,MZ1,ME+2.95,{rise:1.7,ends:[-1]}); C.tileroof({...RF.wing,band:0}); swallow(H,C,'x',(WZ0+WZ1)/2,-1.4,WX1,WE+2.35,{rise:1.3,ext:.65,k:.85,ends:[1]});
  S.frame({...GAL,base:0},{sp:4}); gallery(H,C,S,{top:()=>TG+1.6}); C.roofframe({...RF.tower,part:.35}); arcade(H,C,S); S.rafters(...LOGR); S.slope(...LOGR,{cols:FT,tw:.7,cover:a=>a<.5,back:0}); wallT(H,C,S,{cop:0,h:()=>1.4}); scaffold(face('x',TX1),TZ0,TZ1,TE-.6,.05); H.siteboard(GX-.4,5.2,0); },
// 1: main roof burnt through with one swallowtail left against the sky, tower top shot off, arcade broken
destroyed1(H){ const {m,face,broken,rubble,scorch,shade,mesh,bb,at,GEO,pick}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[], SR=[...SO,[116,62,48],[98,54,42],[126,74,56]], t={cols:SR}; scorch(MX0,GX,MZ0,GZ); court(H,S);
  S.ruin(MAIN,(f,s)=>f==='px'?(s<1?8.4:6.2+Math.sin(s*1.5)*1):f==='pz'?6.4+Math.sin(s)*1.3:f==='nz'?10.2-Math.abs(s+4.75)*.6:7.6+Math.sin(s)*.7,t); S.ruin(WING,(f,s)=>f==='px'?6.4-Math.abs(s+3.4)*.5:f==='pz'?4.4+Math.sin(s*1.4)*1.1:5,t); S.ruin(TOWER,(f,s)=>f==='px'?11.2-(s+9.6)*.9:f==='pz'?8.2+Math.sin(s*2)*.7:f==='nz'?12.4:11.6+Math.sin(s*2)*.6,{cols:SR,w:.7}); [4,7.8].forEach(y=>H.block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,y-.3,y,m.dark));
  C.brokenroof({...RF.main,z1:2.2,y:8.0,h:2.8,sag:1.1,keep:.55,drop:7.5}); swallow(H,C,'z',(MX0+MX1)/2,MZ0,MZ1,ME+1.5,{rise:1.9,ends:[-1],sooty:1}); C.beam(L,[-4.75,2,MZ0+.6],[-4.75,ME+1.8,MZ0+.6],.35,.35,[52,44,38]); C.beam(L,[-4.75,2,.4],[-4.75,ME+1.6,.4],.35,.35,[52,44,38]); C.brokenroof({...RF.wing,y:5.0,h:2.1,sag:.8,keep:.5,drop:4.6});
  arcade(H,C,S,{cols:SR,top:s=>s>4?2.4+Math.sin(s*5)*.4:LE-.5}); S.rafters(LOGR[0].map((v,i)=>i===1?v-.5:v),[0,0,5.2],[3.6,-1.5,0],{q:[58,48,42]}); S.slope([MX1,LH-.4,LZ0+.1],[0,0,4],[3.6,-1.5,0],{cols:C.BURNTILE(FT),back:0,cover:(a,b)=>Math.sin(a*8)+b>.1}); wallT(H,C,S,{cop:0,cols:SR,h:s=>1.2+Math.sin(s*2.3)*.6}); [GC-1.3,GC+.95].forEach((z,i)=>{ H.block(GX-.7,GX,z,z+.35,0,i?1.7:3.2,m.slab); C.brick(face('x',GX+.05),z,z+.35,0,i?1.7:3.2,{cols:SO,len:.6,h:.5}); });
  // gallery and tower roof on the ground of the court
  C.brokenroof({kind:'hip',x0:4.0,x1:7.0,z0:1.6,z1:4.8,y:1.3,h:1.5,over:.6,lift:.5,ax:'z',cols:FT,tw:.7,th:.75,rs:.45,keep:.65,sag:.3,drop:1.3}); for(let i=0;i<4;i++) L.push([at(GEO(2,.12,.34),GX-1.2,.34,GC-.5+i*.38,0,.4,.06),shade(C.RED[1],.2)]);
  { const B=[]; for(let z=-9.4;z<-7.8;z+=.9) bb(B,TX1+.05,TX1+.2,8.9,9.15,z+.04,z+.86,[1,1,1]); mesh(B.map(q=>q[0]),m.team); } mesh(L); C.tilefall(2,GX-.4,-.6,7,80,FT,.6); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,3.2,140,{ember:.08}); rubble(MX1,WX1-.5,WZ0+.4,WZ1-.4,2.2,70,{ember:.06}); rubble(3,7.6,.6,6,1.6,60,{cols:SR}); S.clean(); },
// 2: red brick and clay tile heap, granite stump of the tower, a fallen swallowtail
destroyed2(H){ const {rubble,scorch,shade,mesh,at,GEO}=H, C=CN(H), S=shell(H,C), L=[], HEAP={cols:[...SO,[158,72,50],[140,60,44],[172,88,56],[196,192,180],[180,176,165]]}, SR=[...SO,[116,62,48],[98,54,42]]; scorch(MX0,GX,MZ0,GZ); court(H,S);
  S.ruin(MAIN,(f,s)=>f==='nx'?2.2-Math.abs(s)*.15:1.3+Math.sin(s*1.4)*.6,{cols:SR}); S.ruin(WING,(f,s)=>1.1+Math.sin(s*1.8)*.5,{cols:SR}); S.ruin(TOWER,(f,s)=>f==='nz'||f==='nx'?3.4:1.9+Math.sin(s*3)*.6,{cols:[...SO,[186,182,170]],w:.7}); wallT(H,C,S,{cop:0,cols:SR,h:s=>.7+Math.sin(s*3)*.35});
  C.brokenroof({x0:-6.8,x1:-2.6,z0:-3.6,z1:2.8,y:1.4,h:1.5,over:.7,lift:.35,kind:'gable',ax:'z',cols:FT,tw:.7,th:.75,rs:.45,keep:.58,sag:.6,drop:1.3}); swallow(H,C,'z',4.6,2.0,5.6,.3,{rise:1.1,ext:.4,k:.9,ends:[1],sooty:1}); for(let i=0;i<4;i++) L.push([at(GEO(2,.12,.34),GX-1.2,.34,GC-1+i*.38,0,.4,.06),shade(C.RED[1],.2)]);
  mesh(L); C.tilefall(-1,GX-.4,-.6,7.2,130,FT,.6); rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,3.0,300,HEAP); rubble(MX1,WX1-.2,WZ0+.2,WZ1-.2,2.0,150,HEAP); rubble(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,2.2,60,HEAP); S.clean(); }
});
}
