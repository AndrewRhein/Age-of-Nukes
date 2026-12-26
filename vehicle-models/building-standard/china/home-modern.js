// New-Chinese courtyard villa (cn-home-modern), 2 × 2 tiles: the Chinese counterpart of the Modern House on the same plan.
// Kept: stacked boxes. A dark ground floor with glass walls, a long white upper box turned across it and cantilevered toward the sunny
// +X side with a full glass end, a tall timber stair tower, a roof terrace, solar panels, a pool under the overhang.
// Chinese: charcoal brick, crisp straight-lined black tile roof instead of the flat one, a small hipped cap on the tower, timber lattice in
// all the glass, a red door with lanterns, a lily pond with stepping stones and red carp, a low white garden wall, bamboo.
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
const GX0=-7, GX1=3, GZ0=-6, GZ1=6, GE=5.0;                      // ground floor (brick)
const UX0=-4.5, UX1=9.0, UZ0=-8.0, UZ1=.4, UE=9.8, RZ=-3.8, RY=12.5, OV=.75;   // upper box, its ridge line and height, eaves
const TX0=-7, TX1=-4, TZ0=1.6, TZ1=5.4, TE=12.7;                   // stair tower
const DX=9.3, DZ=6.2, PX0=3.9, PX1=8.8, PZ0=1.2, PZ1=5.5, DOOR=4.75;   // garden edge, pond, front door
const COAL=[[84,89,93],[74,79,83],[94,98,101],[66,71,75],[88,92,94]], WHT=[[246,246,241],[238,238,233],[250,250,245],[231,233,229]], WD=[122,76,46], TIMB=[[168,110,64],[154,98,56],[182,122,74],[144,90,52],[174,114,68]], DARK=[52,54,56];
const lt=(nx,ny,warm=.2)=>({bare:1,lw:{q:WD,nx,ny,warm}});
const GROUND={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y1:GE,k:'greybrick',kw:{cols:COAL,len:.95,h:.36},base:.3,bk:'base',o:[{f:'px',s:-2.6,y:.35,w:6.2,h:3.9,...lt(5,2)},{f:'px',s:2.1,y:.35,w:1.9,h:3.9,...lt(2,2)},{f:'px',s:DOOR,y:.2,w:1.5,h:3.1,d:()=>{}},{f:'pz',s:-.6,y:.5,w:5.4,h:3.7,...lt(4,2)},{f:'nx',s:-2,y:1.5,w:3.4,h:2.2,...lt(3,1)},{f:'nz',s:-5.6,y:1.6,w:1.8,h:2,...lt(2,1)}]};
const UPPER={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y0:GE,y1:UE,k:'render',kw:{cols:WHT,tw:1.45,th:1.4},o:[{f:'px',s:RZ,y:GE+.55,w:7.2,h:3.7,...lt(6,2,.25)},{f:'pz',s:6.3,y:GE+1.0,w:3.6,h:2.8,...lt(3,2)},{f:'pz',s:-1.0,y:GE+.4,w:4.4,h:3.3,...lt(4,2)},{f:'nz',s:4.6,y:GE+1.4,w:5,h:1.7,...lt(4,1)},{f:'nx',s:-4,y:GE+1.4,w:2.4,h:1.8,...lt(2,1)}]};
const TOWER={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y0:GE,y1:TE,k:'greybrick',kw:{cols:TIMB},o:[{f:'px',s:3.5,y:GE+1.6,w:1.7,h:5.4,...lt(2,4,.4)},{f:'pz',s:-5.5,y:GE+.8,w:1.1,h:6.4,...lt(1,4,.3)}]};
const cap=C=>({kind:'hip',x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TE,h:1.5,over:.75,lift:.25,flare:.05,ax:'z',cols:C.GREY_TILE,tw:.68,th:.7,rs:.6});
const KP=(RY-UE)/((UZ1-UZ0)/2), ey=UE-OV*KP, UL=UX1-UX0+1.3;
const RS={s:[[UX0-.6,RY,RZ],[UL,0,0],[0,ey-RY,UZ1+OV-RZ]], n:[[UX0-.6,RY,RZ],[UL,0,0],[0,ey-RY,UZ0-OV-RZ]]}, gtop=z=>UE+(RY-UE)*(1-Math.abs(z-RZ)/((UZ1-UZ0)/2))-.12;
// vertical timber boards with dark gaps
const slats=(H,F,a,b,y0,y1,holes=[],w=.24)=>{ const L=[],n=Math.round((b-a)/w),e=(b-a)/n; for(let i=0;i<n;i++){ const s=a+(i+.5)*e; let Y=[[y0,y1]]; holes.forEach(([p,q,u,v])=>{ if(s>p&&s<q) Y=Y.flatMap(([c,d])=>[[c,Math.min(d,u)],[Math.max(c,v),d]]).filter(([c,d])=>d-c>.05); }); Y.forEach(([c,d])=>{ let y=c; while(y<d-.05){ const t=Math.min(d,y+2+H.R()*1.4); F.bb(L,s-e/2+.035,s+e/2-.035,y,t-.03,.04,.17,H.shade(H.pick(TIMB),.24)); y=t; } }); } H.mesh(L); };
const tower=(H,C,S)=>{ H.block(TX0+.08,TX1-.08,TZ0+.08,TZ1-.08,GE,TE,H.m.dark); S.each(TOWER,(f,F,a,e,O)=>{ slats(H,F,a,e,GE,TE,O.map(o=>[o.s-o.w/2,o.s+o.w/2,o.y,o.y+o.h])); O.forEach(o=>S.win(F,o)); }); };
const ends=(H,C,S,cols=WHT)=>{ [[H.face('x',UX1),1],[C.flip(H.face('x',UX0)),0]].forEach(([F,o])=>S.strip(F,UZ0,UZ1,UE-.02,gtop,{cols,t:.3,w:.7,h:1.1})); H.extrude([[UZ0+.1,UE-.05],[UZ1-.1,UE-.05],[RZ,RY-.2]],UX1-UX0-.4,H.m.dark,0,H.root,0).rotation.y=-Math.PI/2; };
const garden=(H,C,S,water=1)=>{ const {bx,bb,mesh,shade,pick,m}=H,L=[]; bx(GX1,DX,0,.12,UZ0+1.2,DZ,m.slab); const Z=[]; for(let x=GX1;x<DX-.1;x+=1.05) for(let z=UZ0+1.2;z<DZ-.1;z+=.9){ const a=Math.min(DX,x+1.05),b=Math.min(DZ,z+.9); if(a>PX0-.1&&x<PX1+.1&&b>PZ0-.1&&z<PZ1+.1){ if(!(x<PX0-.2||a>PX1+.3||z<PZ0-.2||b>PZ1+.3)) continue; } bb(L,x+.02,a-.02,.1,.2,z+.02,b-.02,shade([146,148,146],.2)); } mesh(L); [[PX0-.3,PX0,PZ0-.3,PZ1+.3],[PX1,PX1+.3,PZ0-.3,PZ1+.3],[PX0,PX1,PZ0-.3,PZ0],[PX0,PX1,PZ1,PZ1+.3]].forEach(([a,b,c,d])=>{ const al=b-a>d-c,n=Math.round(al?b-a:d-c); for(let i=0;i<n;i++) al?bb(Z,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,.1,.46,c,d,shade([112,116,118],.2)):bb(Z,a,b,.1,.46,c+(d-c)*i/n+.02,c+(d-c)*(i+1)/n-.02,shade([112,116,118],.2)); }); mesh(Z);
  const W=[]; for(let x=PX0;x<PX1-.1;x+=.98) for(let z=PZ0;z<PZ1-.1;z+=.86) bb(W,x+.01,x+.97,.1,.3,z+.01,z+.85,shade(water?[58,112,112]:[120,120,116],.22)); mesh(W,water?m.pane:m.any); };

registerBuilding({ id:'cn-home-modern', name:'Courtyard Villa', role:'New-Chinese home with a cantilevered upper floor and lily pond · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const {m,face,mesh,bb,bg,bx,shade,pick,at,cy,GEO,bush,R,J,THREE}=H, C=CN(H), S=shell(H,C), L=[], Q=[], G=[], FX=face('x',GX1), PI=Math.PI;
  garden(H,C,S); S.walls(GROUND); S.walls(UPPER); tower(H,C,S); ends(H,C,S);
  // ---------- crisp black tile roof with solar panels, timber soffit, exposed rafters ----------
  S.slope(...RS.s,{tw:.72,th:.78}); S.slope(...RS.n,{tw:.72,th:.78}); for(let x=UX0-.6;x<UX0-.65+UL-.2;x+=.92) bb(L,x+.01,x+.9,RY+.05,RY+.42,RZ-.24,RZ+.24,shade([84,88,90],.2));
  { const u=(k,y)=>{ const f=(k-RZ)/(UZ1+OV-RZ); return RY+(ey-RY)*f+y; }; for(let i=0;i<5;i++) for(let j=0;j<2;j++) for(let a=0;a<3;a++) for(let b=0;b<3;b++){ const x=-2.4+i*2.05+a*.6,z=RZ+.95+j*1.95+b*.56; L.push([at(GEO(.56,.07,.6),x,u(z,.42),z,Math.atan((RY-ey)/(UZ1+OV-RZ))),shade([38,44,54],.4)]); } for(let j=0;j<2;j++) [.2,1.4].forEach(d=>{ const z=RZ+.75+j*1.95+d; bb(L,-2.8,7.3,u(z,.1),u(z,.38),z-.05,z+.05,[176,182,184]); }); }
  [UX1+.62,UX0-.52].forEach(x=>[1,-1].forEach(s=>C.beam(L,[x,RY+.02,RZ],[x,ey-.02,RZ+s*((UZ1-UZ0)/2+OV)],.12,.34,shade(WD,.1),-.08))); for(let x=UX0;x<UX1+.4;x+=.85) [1,-1].forEach(s=>C.beam(L,[x,UE-.16,RZ+s*(UZ1-UZ0)/2],[x,ey-.12,RZ+s*((UZ1-UZ0)/2+OV-.05)],.12,.16,shade(TIMB[0],.2)));
  bb(L,UX0-.5,UX1+.6,ey-.22,ey-.02,UZ1+OV-.02,UZ1+OV+.12,DARK);
  { const F=face('x',UX1); S.band(F,UZ0+.1,UZ1-.1,UE-.18,.26); S.band(face('z',UZ1),UX0,UX1,GE+.25,.2); F.bb(L,UZ0,UZ1,GE,GE+.14,0,.3,DARK);
    // slim white frame round the glass, gable timber truss
    [UZ0+.35,UZ1-.35].forEach(z=>F.bb(L,z-.14,z+.14,GE+.4,UE-.45,0,.55,[244,244,240])); F.bb(L,UZ0+.21,UZ1-.21,UE-.6,UE-.42,0,.55,[244,244,240]); F.bb(L,RZ-.1,RZ+.1,UE,RY-.3,.03,.2,shade(TIMB[0],.1)); F.bb(L,RZ-2.4,RZ+2.4,UE+.85,UE+1.0,.03,.2,shade(TIMB[1],.1)); }
  for(let x=GX1+.05;x<UX1-.1;x+=.3) bb(L,x,x+.26,GE-.12,GE+.02,UZ0+.1,UZ1-.1,shade(pick(TIMB),.2)); [[5.0,-6],[8,-6],[5,-2],[8,-2]].forEach(([x,z])=>bb(Q,x,x+.3,GE-.16,GE-.1,z,z+.3,[255,226,170]));
  // two slender steel posts carry the overhang, as the pond needs them out of the way
  [UZ0+.7,UZ1-.5].forEach(z=>bb(L,8.1,8.35,.15,GE-.1,z-.12,z+.12,DARK));
  // ---------- tower cap ----------
  C.tileroof(cap(C));
  // ---------- roof terrace: timber deck, parapet with lattice rail, bamboo in planters ----------
  for(let i=0;i<30;i++) bb(L,TX1+.05,GX1-.35,GE,GE+.1,UZ1+.1+i*.176,UZ1+.1+i*.176+.15,shade(pick(TIMB),.2)); [[face('x',GX1),UZ1+.1,GZ1],[face('z',GZ1),TX1,GX1],[face('z',GZ1),GX0,TX1]].forEach(([F,a,b],i)=>{ F.bb(L,a,b,GE-.02,GE+.24,-.35,.18,shade(C.TRIM,.06)); if(i<2){ F.bb(L,a,b,GE+1.15,GE+1.28,-.2,-.06,WD); F.bb(L,a,b,GE+.42,GE+.5,-.17,-.09,WD); F.bb(L,a,b,GE+.86,GE+.94,-.17,-.09,WD); const n=Math.round((b-a)/.42); for(let k=0;k<=n;k++) F.bb(L,a+(b-a)*k/n-.035,a+(b-a)*k/n+.035,GE+.2,GE+(k%2?1.2:.94),-.17,-.09,WD); } });
  S.band(face('x',GX1),UZ1+.1,GZ1,GE-.3,.18); S.band(face('z',GZ1),GX0,GX1,GE-.3,.18);
  [[-2.6,5.2],[-.6,5.2],[1.4,5.2]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,GE+.05,GE+.65,z-.3,z+.3,shade([96,100,102],.1)); bush(G,x,GE+.7,z,1.4,1.0,.4,12); });
  // ---------- front door: deep red leaf, tiled hood, lanterns ----------
  C.reddoors(FX,DOOR,1.35,3.0,{y0:.16}); C.pent(FX,DOOR-1.15,DOOR+1.15,3.55,1.15,{tw:.56,th:.6,lift:.12}); C.lanterns(FX,[DOOR-1.02,DOOR+1.02],2.6,{r:.3,d:.6});
  // ---------- lily pond: stepping stones, pads, lotus and red carp ----------
  [4.45,5.4,6.35,7.3,8.25].forEach((x,i)=>L.push([at(cy(.42,.46,.36,9),x,.3,DOOR-.2+(i%2?.25:-.1)),shade([164,162,154],.14)])); for(let i=0;i<13;i++){ const x=4.4+R()*3.9,z=1.6+R()*2.0; L.push([at(cy(.3,.3,.04,9),x,.32,z),shade([82,132,64],.3)]); if(i%4===0) L.push([at(new THREE.ConeGeometry(.16,.24,7),x,.45,z,PI),[232,150,170]]); } for(let i=0;i<7;i++) L.push([at(GEO(.44,.04,.14),4.6+R()*3.6,.32,1.7+R()*2.2,0,R()*3,0),shade(i%3?[214,74,38]:[240,236,226],.1)]);
  // ---------- low white garden wall with black tile coping, bamboo at its end ----------
  { const F=face('z',DZ+.05); S.strip(F,5.6,DX,0,()=>1.05,{cols:WHT,t:.35,w:.62,h:.9}); S.coping(F,[[5.55,1.05],[DX+.05,1.05]],{t:.35,k:.8}); }
  S.bamboo(3.7,-6.2,3.6,8,1.0); { const K=[]; for(let i=0;i<5;i++) K.push([at(new THREE.IcosahedronGeometry(.3+R()*.35,0),3.6+J(.3),.4+R()*.5,.9+J(.7),R()*3,R()*3,0),shade([140,142,138],.25)]); mesh(K); }
  S.ac(face('z',GZ1),-5.6,1.3); mesh(L); mesh(Q,m.sign); mesh(G,m.leaf);
},

// 1: slab, dug pond basin, column stubs, charcoal brick on pallets
build1(H){ const C=CN(H), S=shell(H,C), L=[]; garden(H,C,S,0); S.foot({...GROUND,raw:COAL},{c:.8}); S.pallets([[-4,-3,COAL],[-4,0,COAL],[-1,-3,COAL],[-1,.2,C.GREY_TILE]],.3); S.timber(-1,3,2.6,.3); [UZ0+1.6,UZ1-.5].forEach(z=>H.bb(L,8.1,8.35,.1,1.9,z-.12,z+.12,[168,84,52])); H.mesh(L); H.siteboard(DX-.3,0,.1); },
// 2: concrete ground floor, steel upper box already cantilevered with its rafters, tower frame
build2(H){ const {m,face,scaffold,mesh,bb,block,shade,pick}=H, C=CN(H), S=shell(H,C), L=[], P=()=>shade(pick(H.PRIMER),.2); garden(H,C,S,0); S.frame({...GROUND,raw:COAL},{low:1.8}); block(GX0,GX1,GZ0,GZ1,GE-.3,GE,m.slab);
  block(UX0,UX1,UZ0,UZ1,GE,GE+.2,m.slab); for(let i=0;i<=5;i++){ const x=UX0+.2+(UX1-UX0-.4)*i/5; [UZ0+.2,UZ1-.2].forEach(z=>bb(L,x-.17,x+.17,GE,UE,z-.17,z+.17,P())); bb(L,x-.13,x+.13,UE-.35,UE,UZ0+.2,UZ1-.2,P()); C.beam(L,[x,UE-.1,RZ],[x,RY-.15,RZ],.2,.2,P()); } [UZ0+.2,UZ1-.2].forEach(z=>{ bb(L,UX0,UX1,UE-.35,UE,z-.15,z+.15,P()); bb(L,GX1-1,UX1,GE-.4,GE,z-.18,z+.18,P()); bb(L,8.1,8.35,.1,GE-.1,z-.12,z+.12,P()); }); C.beam(L,[GX1,GE+.2,UZ1-.2],[UX1-.2,UE-.3,UZ1-.2],.16,.2,P()); mesh(L);
  S.rafters(...RS.s); S.rafters(...RS.n); S.frame({...TOWER,fl:[GE+3.8]},{sp:3}); C.roofframe(cap(C)); scaffold(face('z',GZ1),-6.8,-3.6,TE-.8,.05); H.siteboard(DX-.3,.4,.1); },
// 3: brick closed, white panels on most of the upper box, tiles halfway along, tower boards still climbing
build3(H){ const {m,face,scaffold,mesh,bb,block,shade,pick}=H, C=CN(H), S=shell(H,C), L=[]; garden(H,C,S,0); S.walls(GROUND,{st:3}); S.walls({...UPPER,o:UPPER.o.map((o,i)=>i===1?{...o,on:1}:o)},{st:3}); ends(H,C,S); face('x',GX1).bx(DOOR-.7,DOOR+.7,.2,3.3,0,.05,m.black); [UZ0+.7,UZ1-.5].forEach(z=>bb(L,8.1,8.35,.15,GE-.1,z-.12,z+.12,DARK));
  S.rafters(...RS.s); S.slope(...RS.s,{cover:a=>a<.5,back:0}); S.slope(...RS.n); S.frame({...TOWER,fl:[GE+3.8]}); slats(H,face('x',TX1),TZ0,TZ1,GE,GE+4.6,[[2.6,4.4,GE+1.6,20]]); slats(H,face('z',TZ1),TX0,TX1,GE,GE+3.4,[[-6.1,-4.9,GE+.8,20]]); C.roofframe({...cap(C),part:.5}); mesh(L); scaffold(face('z',GZ1),-6.8,-3.6,TE-.8,.05); H.siteboard(DX-.3,.4,.1); },
// 1: the overhang has snapped and hangs into the pond, tower burnt to its frame with the cap askew
destroyed1(H){ const {m,face,broken,rubble,scorch,shade,mesh,bb,at,GEO,block,pick}=H, C=CN(H), S=shell(H,C), L=[], t={cols:SO}, BT=C.BURNTILE(C.GREY_TILE), CH=()=>shade([52,44,38],.3); scorch(GX0,DX,GZ0,DZ); garden(H,C,S);
  S.ruin(GROUND,(f,s)=>f==='px'?4.6+Math.sin(s*1.7)*.5:f==='pz'?(s<-3?4.8:3.2+Math.sin(s*2)*.8):4.4,t); block(GX0+.5,1.8,GZ0+.4,UZ1,GE-.4,GE,m.dark);
  const U={...UPPER,x1:4.6}; S.ruin(U,(f,s)=>f==='px'?GE+1.4+Math.sin(s*1.6)*1:f==='pz'?GE+(s>2?1.6:3.7)+Math.sin(s*2)*.5:f==='nx'?gtop(s)-.6:UE-.5-Math.max(0,s)*.4,{cols:[...SO,[186,184,176]],w:1}); block(UX0+.3,4.4,UZ0+.3,UZ1-.3,GE-.1,GE+.25,m.dark);
  // the broken-off end of the upper floor, tilted down onto the garden
  { const g=H.group(4.7,GE-.1,RZ); g.rotation.z=-1.0; const K=[]; for(let i=0;i<5;i++) for(let j=0;j<7;j++) if((i*3+j*5)%11<9) K.push([at(GEO(.98,.3,1.1),.5+i*1.0,0,-3.6+j*1.18),shade(pick([...SO,[186,184,176]]),.25)]); for(let j=0;j<5;j++) K.push([at(GEO(1.0+j%3*.3,.16,.16),4.9,.05,-3.4+j*1.6),[112,70,50]]); for(let j=0;j<3;j++) K.push([at(GEO(.3,1.4+j*.4,1),4.6,.7+j*.2,-3+j*1.1),shade([186,184,176],.2)]); H.add(H.merge(K),m.any,0,0,0,g); }
  S.rafters([UX0-.3,RY-.6,RZ],[6.6,0,0],[0,-3.2,4.2],{q:[58,48,42]}); S.rafters([UX0-.3,RY-.6,RZ],[7.6,0,0],[0,-3.0,-4.6],{q:[58,48,42]}); S.slope([UX0-.3,RY-.6,RZ],[6.6,0,0],[0,-3.2,4.2],{cols:BT,back:0,cover:(a,b)=>a<.42+.2*Math.sin(b*9)||b>.8&&a<.7}); S.slope([UX0-.3,RY-.6,RZ],[7.6,0,0],[0,-3.0,-4.6],{cols:BT,back:0,cover:(a,b)=>Math.sin(a*8+b*3)>-.3});
  [TX0+.2,TX1-.2].forEach(x=>[TZ0+.2,TZ1-.2].forEach(z=>bb(L,x-.17,x+.17,GE-.4,TE-.9,z-.17,z+.17,CH()))); [GE+2.4,GE+4.8,TE-1.2].forEach(y=>{ [TX0+.2,TX1-.2].forEach(x=>bb(L,x-.1,x+.1,y,y+.25,TZ0,TZ1,CH())); [TZ0+.2,TZ1-.2].forEach(z=>bb(L,TX0,TX1,y,y+.25,z-.1,z+.1,CH())); }); [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[C.flip(face('x',TX0)),TZ0,TZ1]].forEach(([F,a,b],k)=>{ for(let s=a+.12;s<b;s+=.26) F.bb(L,s-.09,s+.09,GE-.2,GE+2+Math.abs(Math.sin(s*3+k))*4.2,0,.12,shade([78,56,42],.5)); }); C.brokenroof({...cap(C),y:TE-1.2,h:1.4,sag:.4,keep:.6,drop:6.5});
  { const B=[]; for(let z=2;z<4;z+=.95) bb(B,GX1+.05,GX1+.2,3.6,3.85,z+.04,z+.9,[1,1,1]); mesh(B.map(q=>q[0]),m.team); } mesh(L); C.tilefall(GX1+.3,DX-.6,-6,1.2,60,C.GREY_TILE,.7); C.tilefall(-3.6,2.6,.8,5.6,40,C.GREY_TILE,.6); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,130,{ember:.08}); rubble(GX1,8,-6,1.4,1.5,50); },
// 2: heap of white panels, charcoal brick and tile beside the pond, a leaning steel post and the red door
destroyed2(H){ const {m,rubble,scorch,shade,mesh,at,GEO,bg,broken,face}=H, C=CN(H), S=shell(H,C), L=[], HEAP={cols:[...SO,[210,208,200],[190,188,182],[74,79,83],[66,71,75],[92,64,44]]}; scorch(GX0,DX,GZ0,DZ); garden(H,C,S); S.ruin(GROUND,(f,s)=>f==='nx'?2.2-Math.abs(s)*.2:1.2+Math.sin(s*1.5)*.6,{cols:SO});
  C.brokenroof({x0:-3.4,x1:2.4,z0:-5,z1:-.6,y:1.3,h:1.4,over:.7,lift:.1,flare:0,kind:'gable',ax:'x',cols:C.GREY_TILE,tw:.72,th:.78,keep:.6,sag:.7,drop:1.2}); [[TX0+.2,TZ0+.2,2.6],[TX1-.2,TZ1-.2,1.8],[TX0+.2,TZ1-.2,3.0]].forEach(([x,z,h])=>L.push([bg([x,.2,z],[x+.4,h,z-.2],.16,.14,5),[52,44,38]])); L.push([bg([8.2,.1,-6.4],[7.0,2.8,-5.6],.13,.13,5),[78,74,70]]); for(let i=0;i<4;i++) L.push([at(GEO(2.6,.12,.34),GX1+.9,.36,3.4+i*.38,0,.3,.08),shade(C.RED[1],.25)]);
  mesh(L); C.tilefall(GX1,DX-.5,-6.4,1,90,C.GREY_TILE,.8); C.tilefall(-6,2.4,1,5.6,50,C.GREY_TILE,1); rubble(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,3.0,300,HEAP); rubble(GX1-.4,DX-.8,-6.6,1.0,2.0,120,HEAP); }
});
}
