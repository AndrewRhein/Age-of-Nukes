// Huizhou skywell house (cn-home-midcentury), 2 × 2 tiles: the Chinese counterpart of the Mid-Century Modern House on the same plan.
// Kept: a long, low house whose roof falls inward to a valley, one tall wall slab through the far end, a flat bedroom wing and an open
// carport on thin posts off the +Z end, a screen wall before the front door.
// Chinese: bright white walls under black tile, a new-build Huizhou house. The two roof slopes drain into a glazed skywell between stepped
// horse-head end walls, the breeze-block screen is a white cloud wall with a round moon gate, dark timber lattice, bamboo.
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
const X0=-6, X1=3.4, Z0=-8, Z1=4, E=4.4, VY=4.75, ZA=-2.75, ZB=-1.35;                     // main house, wall top, valley height, skywell strip
const NB=7.4, NF=7.0;                                                                         // roof height at the far and near end walls
const TALL=[[-6.7,-3.4,7.8],[-3.4,1.2,9.0],[1.2,4.4,7.8],[4.4,7.0,5.4]], NEAR=[[-6.4,-3.0,6.9],[-3.0,.6,7.9],[.6,4.0,6.9]];  // horse-head steps along x
const FTOP=[[-7.7,-5.6,7.0],[-5.6,-3.6,6.2],[-3.6,-.5,5.5],[-.5,1.6,6.2],[1.6,3.6,6.8]];   // front parapet, high at the ends and low at the skywell
const WX1=-1.2, WZ1=10.9, WE=4.3, WEND=[[-6.3,-4.8,5.2],[-4.8,-2.4,6.3],[-2.4,-.9,5.2]];     // bedroom wing
const CX1=4.6, CY=3.45, CP=[4.7,7.7,10.6];                                                   // carport: front edge, eave, posts
const MX=6.9, MZ=1.5, MR=1.35, MA=-5.6, MB=3.9;                                               // moon-gate wall: plane, gate centre, radius, ends
const DOOR=1.6, PURE=[[250,248,242],[244,243,237],[253,252,247],[240,239,233]], KW={tw:1.4,th:1.15,cols:PURE}, WD=[78,48,34], WD2=[[92,58,40],[82,50,36],[102,66,46]];
const dk={lw:{q:WD,warm:.25}};
const MAIN={x0:X0,x1:X1,z0:Z0+.1,z1:Z1,y1:E,base:.5,bk:'base',k:'render',kw:KW,no:['nz'],o:[{f:'px',s:-4.7,y:.7,w:3.9,h:3.0,bare:1,lw:{q:WD,nx:4,ny:2,warm:.35}},{f:'px',s:-1.2,y:1.4,w:1.4,h:1.9,...dk},{f:'px',s:DOOR,y:.3,w:1.7,h:3.0,d:()=>{}},{f:'nx',s:-4,y:.7,w:3.6,h:2.8,bare:1,lw:{q:WD,nx:4,ny:2}},...grid('nx',[.6,2.6],[2.0],1.0,1.3,dk),...grid('pz',[1.4],[1.9],1.2,1.4,dk)]};
const WING={x0:X0,x1:WX1,z0:Z1,z1:WZ1,y1:WE,base:.5,bk:'base',k:'render',kw:KW,no:['nz'],o:[{f:'px',s:6.3,y:.6,w:1.5,h:2.7,bare:1,lw:{q:WD,nx:2,ny:2}},{f:'px',s:9,y:1.7,w:1.6,h:1.5,...dk},{f:'pz',s:-3.6,y:1.6,w:1.9,h:1.7,...dk},...grid('nx',[6,9],[1.8],1.4,1.5,dk)]};
const roofs=C=>({ wing:{kind:'gable',x0:X0,x1:WX1,z0:Z1+.1,z1:WZ1-1.0,y:WE,h:1.45,over:.6,lift:.1,flare:0,ax:'z',cols:C.GREY_TILE,tw:.72,th:.75,gable:PURE} });
const SL={ far:[[X0,NB,Z0+.15],[X1-X0,0,0],[0,VY-NB,ZA-Z0-.15]], near:[[X0,NF,Z1-.15],[X1-X0,0,0],[0,VY-NF,ZB-Z1+.15]], car:[[WX1+.05,WE+.35,Z1+.05],[0,0,WZ1-Z1-.05],[CX1-WX1,CY-WE-.2,0]] };
const wave=s=>2.55+.3*Math.sin((s+5.6)*1.32)+(Math.abs(s-MZ)<2.4?1.5*Math.pow(Math.cos((s-MZ)/2.4*Math.PI/2),2):0);
const moon=s=>Math.abs(s-MZ)<MR?[1.55-Math.sqrt(MR*MR-(s-MZ)**2),1.55+Math.sqrt(MR*MR-(s-MZ)**2)]:null;
const pts=(f,a,b,n)=>Array.from({length:n+1},(_,i)=>{ const s=a+(b-a)*i/n; return [s,f(s)]; });
// stepped wall from the ground up: solid slab, white panels both sides, tiled steps
const slabwall=(H,C,z,steps,t,y0,kind='render',cap=1,kw=KW)=>{ const F=H.face('z',z),K=C.flip(H.face('z',z-t)); steps.forEach(([a,b,top],i)=>{ H.block(a,b,z-t,z,y0,top,H.m.slab); C.wall(F,a,b,y0,top-.02,kind,kw); C.wall(K,a,b,y0,top-.02,kind,kw); const l=i?steps[i-1][2]:0,r=i<steps.length-1?steps[i+1][2]:0; if(r<top) C.wall(H.face('x',b),z-t,z,Math.max(y0,r),top-.02,kind,{...kw,tw:.8}); if(l<top) C.wall(C.flip(H.face('x',a)),z-t,z,Math.max(y0,l),top-.02,kind,{...kw,tw:.8}); if(cap) C.tileroof({x0:a,x1:b,z0:z-t,z1:z,y:top,h:.5,over:.34,lift:.2,flare:.03,kind:'gable',ax:'x',cols:C.GREY_TILE,tw:.56,th:.56,band:0,rs:.38,rafters:0}); }); };
const plate=(H,S)=>{ S.paving(WX1,CX1+.2,Z1,WZ1,{y:.3,q:[178,176,168],s:1.15}); S.paving(X1,MX,MA,MB,{y:.16,q:[146,146,142]}); };
const posts=(H,h=CY)=>{ const L=[]; CP.forEach(z=>H.bb(L,CX1-.42,CX1-.2,.3,h,z-.11,z+.11,H.shade(WD,.15))); H.mesh(L); };
const front=(H,C,cols=PURE,cut=0,cop=1)=>{ const S=shell(H,C),F=H.face('x',X1+.1); FTOP.forEach(([a,b,t],i)=>{ t-=cut; S.strip(F,a,b,E-.02,()=>t,{cols,t:.5,w:1.2,h:1.1}); if(cop) C.tileroof({x0:X1-.4,x1:X1+.1,z0:a,z1:b,y:t,h:.42,over:.3,lift:.12,flare:.02,kind:'gable',ax:'z',cols:C.GREY_TILE,tw:.54,th:.54,band:0,rs:.36,rafters:0}); }); };
const gable=(H,z,h,d)=>H.block(X0+.1,X1-.4,z,z+d,E-.1,h,H.m.dark);

registerBuilding({ id:'cn-home-midcentury', name:'Huizhou White-Wall House', role:'Low skywell house with moon gate and carport · 2 × 2 tiles', dist:52, ty:3.8, seed:987,

build(H){
  const {m,face,mesh,bb,bg,bx,shade,pick,at,cy,GEO,bush,R,J}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[], Q=[], FX=face('x',X1);
  plate(H,S); S.walls(MAIN); S.walls(WING);
  // ---------- end walls, inward roofs, glazed skywell ----------
  slabwall(H,C,Z0+.55,TALL,.6,0); slabwall(H,C,Z1+.2,NEAR,.5,E-.1); front(H,C);
  { const B=[]; [[Z0+.5,NB,ZA],[Z1-.3,NF,ZB]].forEach(([a,h,b])=>{ const n=6; for(let i=0;i<n;i++){ const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n; bx(X0+.05,X1-.42,E-.1,h+(VY-h)*(i+1)/n-.12,Math.min(p,q),Math.max(p,q),m.dark); } }); }
  S.slope(...SL.far); S.slope(...SL.near); { const f=C.flip(face('x',X0)); [[Z0+.5,ZA,NB],[ZB,Z1-.3,NF]].forEach(([a,b,h],i)=>S.strip(f,a,b,E,s=>VY+(h-VY)*Math.abs((i?s-ZB:s-ZA)/(i?Z1-ZB:Z0-ZA))+.1,{cols:PURE,t:.2,w:.7})); }
  // skywell: gutter, glass over the court below, dark frame, a warm light inside
  bx(X0,X1-.4,E,VY-.12,ZA-.05,ZB+.05,m.dark); for(let i=0;i<7;i++) bb(Q,-5.4+i*1.18,-5.4+(i+1)*1.18-.1,VY-.08,VY+.04,ZA+.16,ZB-.16,shade(i===2||i===4?[196,160,92]:pick([[72,120,132],[92,142,150],[54,96,110]]),.3)); mesh(Q,m.pane); [ZA+.04,ZB-.04].forEach(z=>bb(L,X0+.1,X1-.4,VY-.1,VY+.14,z-.08,z+.08,[60,64,66]));
  // ---------- door under a carved stone hood, black lacquer leaves, lanterns ----------
  C.reddoors(FX,DOOR,1.55,2.8,{y0:.16,q:[64,40,34]}); [-1,1].forEach(o=>FX.bb(L,DOOR+o*1.2-.2,DOOR+o*1.2+.2,.16,3.5,0,.4,shade([150,150,144],.12))); FX.bb(L,DOOR-1.45,DOOR+1.45,3.1,3.55,0,.45,shade([158,158,152],.1)); C.pent(FX,DOOR-1.6,DOOR+1.6,3.75,1.0,{tw:.56,th:.6,lift:.35}); C.lanterns(FX,[DOOR-1.65,DOOR+1.65],2.7,{r:.32,d:.7});
  S.band(FX,-7.2,-.1,E-.1,.26); 
  // ---------- bedroom wing: black tile roof against a stepped end wall ----------
  C.tileroof(RF.wing); slabwall(H,C,WZ1,WEND,.5,WE-.1); S.ac(face('z',WZ1),-1.95,1.4);
  // ---------- carport: tiled lean-to on dark timber posts ----------
  S.slope(...SL.car); posts(H); { const F=face('x',CX1+.02); bb(L,CX1-.45,CX1-.15,CY-.35,CY-.02,Z1+.1,WZ1,shade(WD,.12)); for(let z=Z1+.5;z<WZ1;z+=.95){ C.beam(L,[WX1,WE+.1,z],[CX1,CY-.05,z],.13,.18,shade(pick(WD2),.2)); } S.band(F,Z1+.1,WZ1-.05,CY-.12,.12); }
  bb(L,WX1+.05,WX1+.4,1.0,2.2,10.0,10.5,shade([226,228,226],.08)); 
  // ---------- cloud wall with the moon gate, grey brick ring, bamboo and a rock behind it ----------
  { const F=face('x',MX); S.strip(F,MA,MB,.0,wave,{cols:PURE,t:.45,w:.32,h:1.1,hole:moon}); S.coping(F,pts(wave,MA-.1,MB+.1,30),{t:.45}); C.brick(F,MA,MZ-MR-.35,0,.5,{len:.7,h:.25,d1:.12}); C.brick(F,MZ+MR+.35,MB,0,.5,{len:.7,h:.25,d1:.12});
    for(let i=0;i<22;i++){ const a=(i+.5)/22*Math.PI*2; L.push([at(GEO(.62,.24,.42),MX-.2,1.55+Math.sin(a)*(MR+.06),MZ+Math.cos(a)*(MR+.06),-a+Math.PI/2),shade([112,118,120],.2)]); }
    [[MA,-1],[MB,1]].forEach(([z,o])=>{ if(o<0) return; bx(X1+.1,MX-.4,0,2.3,z-.4,z,m.slab); C.wall(face('z',z),X1+.1,MX-.4,0,2.3,'render',KW); S.coping(face('z',z),[[X1+.1,2.3],[MX-.3,2.45]],{t:.4}); });
    bb(L,MX-.1,MX+.35,0,.14,MZ-1.1,MZ+1.1,shade([150,150,144],.1)); }
  S.bamboo(5.5,-3.6,4.4,12,1.7); { const K=[]; for(let i=0;i<7;i++) K.push([at(new H.THREE.IcosahedronGeometry(.35+R()*.35,0),5.6+J(.8),.4+R()*.9,-1.0+J(1),R()*3,R()*3,0),shade([150,150,144],.25)]); mesh(K); const P=[]; bush(P,5.4,.3,3.0,.9,.6,.8,9); mesh(P,m.leaf); }
  C.solarheater(-3.6,WE+.95,7.0,{w:2.0,turn:0,pitch:.55}); mesh(L);
},

// 1: slabs, footings, first course of the end walls, base of the moon gate
build1(H){ const C=CN(H), S=shell(H,C); plate(H,S); S.foot(MAIN,{c:.5}); S.foot(WING,{c:.5}); C.brick(H.face('z',Z0+.55),-6.7,7,0,1.5,{d1:.05}); H.block(-6.7,7,Z0-.05,Z0+.54,0,1.5,H.m.slab); H.block(MX-.45,MX,MA,MB,0,.6,H.m.slab); C.brick(H.face('x',MX),MA,MB,0,.6,{len:.7,h:.3,holes:[[MZ-1.2,MZ+1.2,.2,2]]}); S.pallets([[-3,-4,C.GREYBRICK],[-3,-1.4,C.GREYBRICK],[.6,-1.4,C.GREY_TILE],[1.6,7.6,C.GREY_TILE]],.5); S.timber(-2.4,1.4,4,.5,'x'); H.siteboard(MX+.1,-3.4,0); },
// 2: frame, the two inward slopes in bare rafters, end walls stepping up in grey brick, moon gate ring on its timber centring
build2(H){ const {m,face,mesh,at,GEO,shade,scaffold}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[]; plate(H,S); S.frame(MAIN,{low:2}); S.frame(WING,{low:1.6}); slabwall(H,C,Z0+.55,TALL.map(([a,b,t],i)=>[a,b,[6.8,7.9,4.6,2.2][i]]),.6,0,'greybrick',0,{}); slabwall(H,C,Z1+.2,NEAR.map(([a,b,t],i)=>[a,b,[6.2,5.4,4.9][i]]),.5,.4,'greybrick',0,{});
  S.rafters(...SL.far); S.rafters(...SL.near); C.roofframe(RF.wing); S.rafters(...SL.car); posts(H); [[Z0+.7,NB],[ZA,VY],[ZB,VY],[Z1-.4,NF]].forEach(([z,h])=>[-5.7,-1.4,2.9].forEach(x=>H.bb(L,x-.12,x+.12,E-.3,h,z-.12,z+.12,shade([196,150,92],.2))));
  S.strip(face('x',MX),MA,MB,0,s=>Math.abs(s-MZ)<2?2.2+Math.sin(s*3)*.1:1.5,{cols:C.GREYBRICK,t:.45,w:.6,h:.4,hole:moon}); for(let i=0;i<18;i++){ const a=(i+.5)/18*Math.PI; L.push([at(GEO(.6,.2,.4),MX-.2,1.55+Math.sin(a)*(MR+.04),MZ+Math.cos(a)*(MR+.04),-a+Math.PI/2),shade([196,150,92],.2)]); } mesh(L); scaffold(face('x',X1+.1),-7,-1,5.6,.3); H.siteboard(MX+.1,-3.4,0); },
// 3: white render over the far half, tiles on the far slope and part of the near one, front parapet still brick
build3(H){ const {m,face,mesh,scaffold,bx}=H, C=CN(H), S=shell(H,C), RF=roofs(C); plate(H,S); S.walls(MAIN,{st:3}); S.walls({...WING,k:'greybrick',kw:{}},{st:3}); face('x',X1).bx(DOOR-.8,DOOR+.8,.3,3.2,0,.05,m.black); slabwall(H,C,Z0+.55,TALL,.6,0); slabwall(H,C,Z1+.2,NEAR,.5,E-.1,'greybrick',0,{}); front(H,C,C.GREYBRICK,.3,0);
  S.rafters(...SL.far); S.slope(...SL.far); S.rafters(...SL.near); S.slope(...SL.near,{cover:a=>a<.5,back:0}); bx(X0,X1-.4,E-.2,VY-.12,ZA-.05,ZB+.05,m.dark); C.roofframe({...RF.wing,part:.45}); slabwall(H,C,WZ1,WEND,.5,WE-.1,'greybrick',0,{}); S.rafters(...SL.car); S.slope(...SL.car,{cover:a=>a<.35,back:0}); posts(H);
  S.strip(face('x',MX),MA,MB,0,wave,{cols:C.GREYBRICK,t:.45,w:.6,h:.4,hole:moon}); scaffold(face('x',X1+.1),-7,-1,5.6,.3); H.siteboard(MX+.1,-3.4,0); },
// 1: slopes fallen into the skywell, near end wall torn, tall wall and half the moon gate still standing
destroyed1(H){ const {m,face,broken,rubble,scorch,shade,mesh,bb,at,GEO}=H, C=CN(H), S=shell(H,C), RF=roofs(C), L=[], t={cols:SO}, BT=C.BURNTILE(C.GREY_TILE); scorch(X0,MX,Z0,WZ1); plate(H,S);
  S.ruin(MAIN,(f,s)=>f==='px'?(s<-3?5.6:s<1?3.8+Math.sin(s*2)*.6:4.6):4.2+Math.sin(s)*.6,t); S.ruin(WING,(f,s)=>3.4+Math.sin(s*1.5)*.9,t); const T=TALL.map(([a,b,h],i)=>[a,b,h-(i===2?2.2:0)]); T.forEach(([a,b,h],i)=>slabwall(H,C,Z0+.55,[[a,b,h]],.6,0,'render',i===0||i===1,{...KW,cols:SO})); broken(face('z',Z1+.2),-6.2,3.6,s=>s<-3.6?6.4:s<-1?4.8:3.6,{cols:SO,t:.5,w:.9});
  S.rafters([X0,NB-.3,Z0+.15],[X1-X0,0,0],[0,2.2-NB,ZA-Z0+.4],{q:[58,48,42]}); S.slope([X0,NB-.3,Z0+.15],[X1-X0,0,0],[0,2.2-NB,ZA-Z0+.4],{cols:BT,back:0,cover:(a,b)=>b<.35+.4*Math.sin(a*7+1)||a>.86}); S.slope([X0,4.6,Z1-.2],[4.4,0,0],[0,-2.6,-4.2],{cols:BT,back:0,cover:(a,b)=>Math.sin(a*11)+Math.cos(b*6)>-.3}); S.rafters([X0,4.6,Z1-.2],[X1-X0,0,0],[0,-2.6,-4.2],{q:[58,48,42]});
  C.brokenroof({...RF.wing,y:3.3,h:1.4,sag:.6,keep:.62,drop:3}); broken(face('z',WZ1),X0,WX1,s=>Math.abs(s+3.6)<1.2?5.4:3.4,{cols:SO,w:.8}); posts(H,3.0); S.slope([WX1,3.9,Z1+.1],[0,0,3.6],[CX1-WX1,-1.1,0],{cols:BT,back:0,cover:(a,b)=>Math.sin(a*8+b*4)>-.5}); S.rafters([WX1,3.9,Z1+.1],[0,0,6.6],[CX1-WX1,-1.1,0],{q:[58,48,42]});
  S.strip(face('x',MX),MA,MB,0,s=>s>MZ+.7?1.3+Math.sin(s*5)*.3:s<-2.4?1.6+Math.sin(s*3)*.6:wave(s)-.1,{cols:SO,t:.45,w:.32,hole:moon}); S.coping(face('x',MX),pts(wave,-1.6,1.3,8),{t:.45,q:[62,62,62]});
  { const B=[]; for(let z=-7.0;z<-5.2;z+=.9) bb(B,X1+.08,X1+.26,E-.25,E,z+.04,z+.86,[1,1,1]); mesh(B.map(q=>q[0]),m.team); } mesh(L); C.tilefall(X1+.3,MX-.5,-5,3.4,60,C.GREY_TILE,.5); C.tilefall(WX1,CX1,6,10.6,50,C.GREY_TILE,.6); rubble(X0+.4,X1-.4,Z0+.8,Z1-.4,2.4,130,{ember:.08}); rubble(X0+.4,WX1-.3,Z1+.4,WZ1-.4,1.6,40,{ember:.05}); S.clean(); },
// 2: white and black rubble, a stump of the tall wall, the lower curve of the moon gate
destroyed2(H){ const {m,face,broken,rubble,scorch,shade,mesh,at,GEO,bx}=H, C=CN(H), S=shell(H,C), L=[], HEAP={cols:[...SO,[214,212,204],[196,194,188],[74,78,80],[62,66,68],[78,48,34]]}; scorch(X0,MX,Z0,WZ1); bx(WX1,CX1,0,.25,Z1,WZ1,m.dark); S.ruin(MAIN,(f,s)=>1.2+Math.sin(s*1.4)*.5,{cols:SO}); S.ruin(WING,(f,s)=>.9+Math.sin(s*2)*.4,{cols:SO}); broken(face('z',Z0+.55),-6.4,6.8,s=>s<-3?1.6:s<1?2.6:s<4?1.5:.8,{cols:SO,t:.6,w:.8});
  S.strip(face('x',MX),MA,MB,0,s=>Math.abs(s-MZ)<2?1.15+Math.abs(s-MZ)*.25:.7+Math.sin(s*4)*.35,{cols:SO,t:.45,w:.32,hole:moon}); for(let i=0;i<9;i++){ const a=Math.PI+(i+.5)/9*Math.PI; L.push([at(GEO(.62,.24,.42),MX-.2,1.55+Math.sin(a)*(MR+.06),MZ+Math.cos(a)*(MR+.06),-a+Math.PI/2),shade([92,96,98],.2)]); }
  C.brokenroof({x0:-4.6,x1:1.4,z0:-5.4,z1:-1,y:1.0,h:1.2,over:.7,lift:.1,kind:'gable',ax:'x',cols:C.GREY_TILE,tw:.72,th:.75,keep:.55,sag:.6,drop:1}); mesh(L); C.tilefall(X0+1,X1,0,3.6,50,C.GREY_TILE,1); C.tilefall(X1+.3,MX-.5,-5,3.4,60,C.GREY_TILE,.6); C.tilefall(WX1,CX1,4.4,10.6,80,C.GREY_TILE,.7); rubble(X0+.3,X1-.3,Z0+.6,Z1-.3,2.3,300,HEAP); rubble(X0+.3,WX1-.3,Z1,WZ1-.3,1.6,110,HEAP); rubble(WX1,CX1-.4,Z1+.2,WZ1-.4,.9,50,HEAP); }
});
}
