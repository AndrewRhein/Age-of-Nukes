// Shanghai shikumen lane houses (cn-home-townhouses), 2 × 2 tiles: the Chinese counterpart of the Townhouses on the same plan.
// Kept: a row of three attached three-storey city houses, each one bay with its own door on the sunny street front, party walls breaking
// the skyline, a lower rear extension, a tall windowed end wall.
// Chinese: grey brick banded with red, stone-framed gates with black double doors and carved pediments in a high front wall, a narrow court
// behind it, timber lattice windows across each floor, dormers ("tiger windows") in grey tile roofs, balcony laundry. The party walls rise
// as stepped horse-head gables where the chimney stacks stood.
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
const XF=4.4, XM=-3.8, XB=-7.5, E=12.4, RX=.3, RY=16.6, F1=.6, F2=4.7, F3=8.6, EL=8.2;            // front, rear wall, rear extension, eaves, ridge, floors
const CX=8.9, CH=5.0, HS=[-6.6,0,6.6], HW=3.3, ZE=9.9, GTW=1.75, GTH=3.5;                          // court wall, house centres, half width, end of row, gate opening
const GB=[[118,124,124],[106,112,113],[130,134,132],[97,103,105],[124,127,123]], RD=[[150,74,56],[138,66,50],[162,86,64],[144,70,54]], STN=[[206,200,184],[194,188,172],[216,210,196]], TIMB=[104,46,34], BLACK=[42,40,40];
const bw={len:.8,h:.36}, tim=(nx,ny,o={})=>({bare:1,lw:{q:TIMB,nx,ny,warm:.24},...o});
const ROW={x0:XM,x1:XF,z0:-ZE,z1:ZE,y1:E,base:.6,fl:[F2,F3],k:'greybrick',kw:{cols:GB,...bw},bk:'base',o:[...HS.flatMap(c=>[{f:'px',s:c,y:F1+.1,w:4.4,h:3.1,...tim(4,2)},{f:'px',s:c,y:F2+.5,w:4.8,h:2.7,...tim(5,2,{on:1})},{f:'px',s:c,y:F3+.5,w:4.8,h:2.3,...tim(5,2)}]),
  ...HS.flatMap(c=>[-1.5,1.5].map(o=>({f:'nx',s:c+o,y:F3+.9,w:1.3,h:1.9,on:1}))),...[1.6,5.6,9.4].flatMap(y=>[-2.1,2.4].map(s=>({f:'pz',s,y,w:1.25,h:2.0,hood:RD[2]}))),...[5.6,9.4].map(y=>({f:'nz',s:.3,y,w:1.25,h:2.0,hood:RD[2]}))]};
const REAR={x0:XB,x1:XM,z0:-ZE,z1:ZE,y1:EL,base:.6,fl:[F2-.6],k:'greybrick',kw:{cols:GB,...bw},bk:'base',no:['px'],o:[...HS.flatMap(c=>[1.5,5.1].flatMap(y=>[-1.6,1.4].map(o=>({f:'nx',s:c+o,y,w:1.25,h:1.8})))),...[1.7,5.2].map(y=>({f:'pz',s:-5.7,y,w:1.2,h:1.8,hood:RD[2]}))]};
const ov=.65, kf=(RY-E)/(XF-RX), kb=(RY-E)/(RX-XM);
const FR=[[RX,RY,-ZE+.25],[0,0,2*ZE-.5],[XF+ov-RX,-(XF+ov-RX)*kf,0]], BR=[[RX,RY,-ZE+.25],[0,0,2*ZE-.5],[XM-.5-RX,-(RX-XM+.5)*kb,0]];
const rl=x=>x>RX?RY-(x-RX)*kf:RY-(RX-x)*kb;                                                          // roof line over x
// horse-head steps along x: the two end walls stand higher than the two party walls. [face z, extra height]
const STEPS=[[-4.3,-2.0,15.6],[-2.0,2.4,18.3],[2.4,4.95,15.1]], ENDW=[[-ZE+.5,1.6],[-3.05,.0],[3.55,0],[ZE,1.6]];
const horse=(H,C,[z,up],{k=1,cut=0}={})=>{ const F=H.face('z',z),st=STEPS.map(([a,b,t],i)=>[a,b,t+up*(i===1?1:.7)-cut]); C.horsehead(F,-4.3,4.95,E-1.2,st,{t:.5,kind:'greybrick'}); if(up&&k) st.forEach(([a,b,t])=>C.brick(F,a,b,t-1.0,t-.62,{cols:RD,...bw,d1:.24})); };
const raw3=(H,C,S,[z,up],top)=>S.strip(H.face('z',z),XM,XF,E-.1,top,{cols:GB,t:.5,w:.6,h:.36});
// dormer on the front slope, one per house
const dormer=(H,C,S,c,done=1)=>{ const x0=1.4,x1=3.7,w=1.25,y0=rl(x1)-.3,y1=15.3,L=[],F=H.face('x',x1); H.block(x0-1,x1,c-w,c+w,y0,y1,H.m.dark); [[H.face('z',c+w),x0-1,x1],[C.flip(H.face('z',c-w)),x0-1,x1]].forEach(([G,a,b])=>C.brick(G,a,b,y0,y1,{cols:GB,...bw})); C.brick(F,c-w,c+w,y0,y1,{cols:RD,...bw,holes:[[c-.95,c+.95,y0+.45,y1-.25]]}); if(done) C.latwin(F,c-.9,c+.9,y0+.5,y1-.3,{q:TIMB,nx:2,ny:1,warm:.3}); else F.bx(c-.9,c+.9,y0+.5,y1-.3,0,.06,H.m.black);
  [1,-1].forEach(s=>S.slope([x1+.35,y1+.85,c],[-(x1-x0+1.6),0,0],[0,-1.05,s*(w+.4)],{tw:.6,th:.7})); S.strip(F,c-w,c+w,y1-.02,z=>y1+.75*(1-Math.abs(z-c)/w),{cols:RD,t:.3,w:.35}); for(let x=x0-.9;x<x1+.3;x+=.62) H.bb(L,x,x+.58,y1+.82,y1+1.06,c-.14,c+.14,H.shade([80,84,86],.2)); H.mesh(L); };
// front wall of the courts with the three stone gates; ph = how each pediment is shaped
const PH=[z=>.85*(1-Math.abs(z)/1.85),z=>1.25*Math.sqrt(Math.max(0,1-(z/1.85)**2)),z=>.5+.6*Math.cos(z/1.85*Math.PI)];
const gates=(H,C,S,{doors=1,sooty=0,sel=[0,1,2]}={})=>sel.forEach(i=>{ const c=HS[i],F=H.face('x',CX),L=[],Q=[],q=()=>H.shade(sooty?[128,122,112]:H.pick(STN),.1); [-1,1].forEach(o=>{ for(let y=0;y<4.1;y+=.68) F.bb(L,c+o*(GTW/2+.42)-.36,c+o*(GTW/2+.42)+.36,y+.02,Math.min(4.1,y+.66),-.1,.42,q()); F.bb(L,c+o*(GTW/2+.42)-.46,c+o*(GTW/2+.42)+.46,3.95,4.2,-.1,.52,q()); }); for(let k=0;k<4;k++) F.bb(L,c-1.75+k*.875+.01,c-1.75+(k+1)*.875-.01,GTH+.05,4.0,-.1,.36,q()); F.bb(L,c-2.0,c+2.0,CH-.05,CH+.22,-.3,.55,q()); F.bb(L,c-1.7,c+1.7,4.2,CH-.05,0,.24,q());
  S.strip(H.face('x',CX+.4),c-1.85,c+1.85,CH+.2,z=>CH+.35+Math.max(.05,PH[i](z-c)),{cols:sooty?SO:STN,t:.6,w:.24,h:.6}); L.push([H.at(H.cy(.34,.34,.12,14),CX+.44,CH+.72,c,0,0,Math.PI/2),H.shade(sooty?[84,80,74]:RD[1],.1)]);
  if(doors){ F.bx(c-GTW/2,c+GTW/2,.1,GTH,-.35,-.05,H.m.black); [-1,1].forEach(o=>{ const a=o<0?c-GTW/2:c+.03,b=o<0?c-.03:c+GTW/2; for(let k=0;k<3;k++) F.bb(L,a+(b-a)*k/3+.012,a+(b-a)*(k+1)/3-.012,.14,GTH,-.05,.08,H.shade(BLACK,.25)); L.push([H.at(new H.THREE.TorusGeometry(.15,.04,5,12),CX+.13,1.75,c+o*.3,0,Math.PI/2,0),C.BRASS],[H.at(H.cy(.09,.09,.06,8),CX+.11,1.92,c+o*.3,0,0,Math.PI/2),C.BRASS]); }); } H.stairs(F,c-1.35,c+1.35,.05,2,.16,.4,[178,174,164]); H.mesh(L); });
const wallH=()=>CH, court=(H,S)=>S.paving(XF,CX-.4,-ZE,ZE,{y:.16,q:[142,142,138]});
const front=(H,C,S,{cols=GB,h=wallH,cop=1,band=1}={})=>{ const F=H.face('x',CX),hole=s=>HS.some(c=>Math.abs(s-c)<GTW/2+.05)?[0,GTH]:null; S.strip(F,-ZE,ZE,0,h,{cols,t:.45,w:.72,h:.36,hole}); if(cop) for(const [a,b] of [[-ZE,HS[0]-2],[HS[0]+2,HS[1]-2],[HS[1]+2,HS[2]-2],[HS[2]+2,ZE]]){ S.coping(F,[[a,CH],[b,CH]],{t:.45,k:.8}); if(band){ C.brick(F,a,b,CH-1.15,CH-.8,{cols:RD,...bw,d1:.1}); C.brick(F,a,b,2.2,2.55,{cols:RD,...bw,d1:.1}); } }
  [-ZE+.45,-3.1,3.5,ZE].forEach((z,i)=>{ const G=H.face('z',z),K=()=>i===1||i===2?h(z)-.8:h(z); S.strip(G,XF+.1,CX-.45,0,K,{cols,t:.45,w:.72,h:.36}); if(cop) S.coping(G,[[XF+.1,K()],[CX-.3,K()]],{t:.45,k:.8}); if(i===3&&band) C.brick(G,XF+.1,CX,CH-1.15,CH-.8,{cols:RD,...bw,d1:.1}); }); };
const bandsF=(H,C,cols=RD)=>{ const F=H.face('x',XF); [[F2-.35,F2+.05],[F3-.35,F3+.05]].forEach(([a,b])=>C.brick(F,-ZE,ZE,a,b,{cols,...bw,d1:.24})); HS.forEach(c=>[-1,1].forEach(o=>C.brick(F,c+o*(HW-.32)-.3,c+o*(HW-.32)+.3,CH-1,E,{cols,len:.5,h:.36,d1:.26}))); };
const laundry=(H,x,y,z,n=4)=>{ const L=[]; H.bb(L,XF,x+.9,y-.04,y+.04,z-.04,z+.04,[196,176,120]); for(let i=0;i<n;i++) H.bb(L,XF+.45+i*.42,XF+.8+i*.42,y-.75-(i%2)*.3,y-.02,z-.03,z+.03,H.shade([[224,222,214],[176,70,58],[92,128,104],[214,176,98]][i%4],.1)); H.mesh(L); };

registerBuilding({ id:'cn-home-townhouses', name:'Shikumen Lane Houses', role:'Row of three Shanghai stone-gate homes · 2 × 2 tiles', dist:56, ty:8.2, seed:951,

build(H){
  const {m,face,mesh,bb,bg,bx,shade,pick,at,cy,GEO,bush,R}=H, C=CN(H), S=shell(H,C), L=[], G=[], EF=face('z',ZE), NF=C.flip(face('z',-ZE));
  court(H,S); S.walls(ROW); S.walls(REAR); bandsF(H,C);
  // red brick bands run round the end wall
  [[F2-.35,F2+.05],[F3-.35,F3+.05],[E-.3,E+.1]].forEach(([a,b])=>[EF,NF].forEach(F=>C.brick(F,XM,XF,a,b,{cols:RD,...bw,d1:.24}))); C.brick(EF,XF-.6,XF,.6,E,{cols:RD,len:.5,h:.36,d1:.26});
  // ---------- roof: grey tile slopes between party walls, curved end gables, dormers, stacks ----------
  H.extrude([[XM,E-.05],[XF,E-.05],[RX,RY-.2]],2*ZE-.5,m.dark,0,H.root,0); S.slope(...FR); S.slope(...BR); for(let z=-ZE+.3;z<ZE-.5;z+=.92) bb(L,RX-.24,RX+.24,RY+.02,RY+.4,z,z+.88,shade([80,84,86],.2));
  ENDW.forEach(w=>horse(H,C,w)); { const Z=[]; for(let i=0;i<12;i++){ const a=(i+.5)/12*Math.PI*2; Z.push([at(GEO(.34,.2,.2),RX+Math.cos(a)*.6,RY-.4+Math.sin(a)*.6,ZE+.1,0,0,a+Math.PI/2),shade(RD[2],.15)]); } EF.bb(Z,RX-.42,RX+.42,RY-.82,RY+.02,.02,.1,[40,40,40]); for(let k=0;k<4;k++) EF.bb(Z,RX-.42,RX+.42,RY-.78+k*.2,RY-.68+k*.2,.1,.18,shade(STN[0],.1)); mesh(Z); }
  HS.forEach(c=>dormer(H,C,S,c));
  S.band(face('x',XF),-ZE,ZE,E-.35,.36); L.push([bg([XF+ov+.05,E-ov*kf-.12,-ZE],[XF+ov+.05,E-ov*kf-.12,ZE],.12,.12,6),[92,97,99]]); [-3.05,3.55,ZE-.2].forEach(z=>L.push([bg([XF+.32,E-.8,z-.2],[XF+.32,CH-.8,z-.2],.09,.09,6),[92,97,99]]));
  // ---------- third-floor balconies with iron rails, laundry on a bamboo pole ----------
  HS.forEach((c,i)=>{ if(i===1) return; const F=face('x',XF); F.bb(L,c-2.4,c+2.4,F3+.02,F3+.2,0,1.0,shade(STN[1],.1)); F.bb(L,c-2.4,c+2.4,F3+1.05,F3+1.14,.88,.97,BLACK); for(let z=c-2.36;z<c+2.4;z+=.3) F.bb(L,z-.03,z+.03,F3+.2,F3+1.08,.9,.95,BLACK); [-2.36,2.36].forEach(o=>F.bb(L,c+o-.04,c+o+.04,F3+1.05,F3+1.14,0,.95,BLACK)); bush(G,XF+.6,F3+.25,c+1.6,.4,.6,.7,5); }); laundry(H,XF+1.2,F2+3.15,-1.6); laundry(H,XF+1.2,F2+3.15,1.9);
  // ---------- street wall, stone gates, gate lamps ----------
  front(H,C,S); gates(H,C,S); HS.forEach((c,i)=>{ C.lanterns(face('x',CX),[c-1.98,c+1.98],3.0,{r:.34,d:.62}); C.hsign(face('x',CX+.28),c,4.52,['福宅','安宅','吉宅'][i],{size:.62}); });
  // rear terrace: parapet, solar heaters, air conditioners on the end wall
  [[XB,XB+.35,-ZE,ZE],[XB,XM,ZE-.35,ZE],[XB,XM,-ZE,-ZE+.35]].forEach(([a,b,c,d])=>{ bx(a,b,EL,EL+.8,c,d,m.slab); bb(L,a-.1,b+.1,EL+.8,EL+.95,c-.1,d+.1,shade(STN[0],.1)); }); C.brick(EF,XB,XM,EL,EL+.8,{cols:RD,...bw}); C.brick(C.flip(face('x',XB)),-ZE,ZE,EL,EL+.8,{cols:RD,...bw}); [-6.6,0,6.4].forEach(z=>C.solarheater(-5.6,EL,z,{w:2.2})); [[.2,4.0],[.2,7.9]].forEach(([s,y])=>S.ac(EF,s,y));
  [[6.4,-8.4],[6.4,8.2],[6.4,1.6]].forEach(([x,z])=>{ L.push([at(cy(.45,.34,.6,10),x,.44,z),shade([128,80,58],.1)]); bush(G,x,.8,z,.9,3.2,.9,16); }); mesh(L); mesh(G,m.leaf);
},

// 1: footings of three houses and the street wall, brick on pallets
build1(H){ const C=CN(H), S=shell(H,C); court(H,S); S.foot({...ROW,raw:GB},{c:.6}); S.foot({...REAR,raw:GB},{c:.6}); H.block(CX-.45,CX,-ZE,ZE,0,.5,H.m.slab); C.brick(H.face('x',CX),-ZE,ZE,0,.9,{cols:GB,...bw,holes:HS.map(c=>[c-1,c+1,0,2])}); C.brick(H.face('z',ZE),XF,CX,0,.9,{cols:GB,...bw}); [-3.3,3.3].forEach(z=>H.block(XM,XF,z-.25,z+.25,.5,1.4,H.m.slab)); S.pallets([[-1,-6.6,GB],[2,-6.6,GB],[2,0,RD],[-1,6.6,GB],[2,6.6,C.GREY_TILE]],.6); S.timber(-1.6,-1.4,3,.6); H.siteboard(CX+.35,3.3,0); },
// 2: frames of all three houses, party walls climbing, rafters on, the stone gates already standing
build2(H){ const {m,face,scaffold,block}=H, C=CN(H), S=shell(H,C); court(H,S); S.frame({...ROW,raw:GB},{low:2.6}); S.frame({...REAR,raw:GB},{low:2.0}); [-3.05,3.55].forEach((z,i)=>S.strip(face('z',z),XM,XF,.6,x=>i?9.4-x*.3:11+x*.2,{cols:GB,t:.5,w:.7,h:.4})); S.strip(face('z',-ZE+.5),XM,XF,.6,()=>E,{cols:GB,t:.5,w:.8,h:.4}); S.strip(face('z',ZE),XM,XF,.6,x=>6.2-x*.5,{cols:GB,t:.5,w:.8,h:.4});
  S.rafters(...FR); S.rafters(...BR); { const L=[]; for(let i=0;i<=6;i++) C.beam(L,[RX,E-.3,-ZE+.6+i*(2*ZE-1.2)/6],[RX,RY-.1,-ZE+.6+i*(2*ZE-1.2)/6],.24,.24,H.shade([196,150,92],.2)); H.mesh(L); } front(H,C,S,{h:s=>s<-3?3.2:2.0,cop:0,band:0}); gates(H,C,S,{doors:0,sel:[0,1]}); scaffold(face('z',ZE),XM+.2,XF-.2,E-.8,-.3); H.siteboard(CX+.35,3.3,0); },
// 3: brick closed, two roofs tiled, the near one bare; last dormer and stacks missing
build3(H){ const {m,face,scaffold}=H, C=CN(H), S=shell(H,C); court(H,S); S.walls(ROW,{st:3}); S.walls(REAR,{st:3}); bandsF(H,C); S.rafters(...FR); S.rafters(...BR); S.slope(...FR,{cover:a=>a<.62,back:0}); S.slope(...BR,{cover:a=>a<.75,back:0}); H.extrude([[XM,E-.05],[XF,E-.05],[RX,RY-.4]],13,m.dark,-3.2,H.root,0);
  horse(H,C,ENDW[0]); horse(H,C,ENDW[1]); raw3(H,C,S,ENDW[2],x=>x<-2?14.6:x<2.4?16.8:13.6); raw3(H,C,S,ENDW[3],x=>Math.min(rl(x)+.3,E+2.6)); dormer(H,C,S,HS[0]); dormer(H,C,S,HS[1],0); front(H,C,S,{h:s=>s>4?3.6:CH,cop:0,band:0}); gates(H,C,S); scaffold(face('z',ZE),XM+.2,XF-.2,E-.8,-.3); H.siteboard(CX+.35,3.3,0); },
// 1: middle house blown out, roofs burnt, far stepped gable and two gates still standing
destroyed1(H){ const {m,face,broken,rubble,scorch,shade,mesh,bb,at,GEO,block}=H, C=CN(H), S=shell(H,C), L=[], SR=[...SO,[104,70,58],[88,62,52]], BT=C.BURNTILE(C.GREY_TILE), Q={q:[58,48,42]}; scorch(XB,CX,-ZE,ZE); court(H,S);
  S.ruin(ROW,(f,s)=>f==='px'?(s<-3.3?11.8+Math.sin(s*2)*.4:s<3.3?6.2+Math.abs(s)*.9+Math.sin(s*3)*.5:9.6-(s-3.3)*.4+Math.sin(s*2)*.5):f==='pz'?9.6-s*.5+Math.sin(s*2)*.8:f==='nz'?12.2:s<-3?11.6:8.6+Math.sin(s)*1.2,{cols:SR,w:.8}); S.ruin(REAR,(f,s)=>6.6+Math.sin(s*1.1)*1.1,{cols:SR}); [[-ZE+.4,-3.4],[3.6,ZE-.4]].forEach(([a,b],i)=>[F2,F3].forEach((y,j)=>{ if(i&&j) return; block(XM+.4,XF-.4,a,b,y-.3,y,m.dark); }));
  const F0=face('z',-ZE+.5); S.strip(F0,-4.3,4.6,E-.4,x=>x>2.4?E+1.2+Math.sin(x*5)*.3:x>-2?19.7:16.6,{cols:SR,t:.5,w:.5,h:.5}); S.coping(F0,[[-2.3,19.75],[2.6,19.75]],{t:.5,q:[56,58,58]}); S.coping(F0,[[-4.6,16.65],[-2.1,16.65]],{t:.5,q:[56,58,58]}); S.strip(face('z',-3.05),XM,XF,3,x=>x>1.4?11.6:x<-2?14.8:17.2+Math.sin(x*3)*.4,{cols:SR,t:.5,w:.5,h:.5}); S.strip(face('z',3.55),XM,XF,1,x=>10.2-Math.abs(x+1.5)*.7,{cols:SR,t:.5,w:.5,h:.5});
  S.rafters(FR[0],[0,0,6.4],FR[2],Q); S.slope(FR[0],[0,0,6.4],FR[2],{cols:BT,back:0,cover:(a,b)=>Math.sin(a*7+1)+Math.cos(b*6)>-.2}); S.rafters(BR[0],[0,0,7],BR[2],Q); S.rafters([RX,RY-2.6,3.7],[0,0,5.6],[XF-RX,-5.0,0],Q); S.slope([RX,RY-2.6,3.7],[0,0,5.6],[XF-RX,-5.0,0],{cols:BT,back:0,cover:(a,b)=>Math.sin(a*9)+b*1.4>.7}); C.beam(L,[RX,8.5,ZE-.6],[RX,RY-2.6,ZE-.6],.3,.3,[52,44,38]); 
  front(H,C,S,{cols:SR,cop:0,band:0,h:s=>Math.abs(s-1)<2.6?1.0+Math.sin(s*4)*.4:s>5?3.4+Math.sin(s*3)*.6:4.7}); gates(H,C,S,{sooty:1,sel:[0]}); gates(H,C,S,{sooty:1,doors:0,sel:[2]}); [0,1].forEach(o=>{ for(let k=0;k<3;k++) L.push([at(GEO(3.2,.12,.28),CX-1.6,.34+o*.2,-.8+o*1.2+k*.3,0,.3+o*.5,.05),shade(BLACK,.3)]); });
  { const B=[]; for(let z=-9;z<-6.5;z+=.9) bb(B,XF+.06,XF+.22,E-1.5,E-1.22,z+.04,z+.86,[1,1,1]); mesh(B.map(q=>q[0]),m.team); } mesh(L); C.tilefall(XF,CX-.6,-8,8.6,90,C.GREY_TILE,.8); rubble(XM+.4,XF-.4,-3,3.4,4.0,130,{ember:.1,cols:SR}); rubble(XM+.4,XF-.4,3.8,ZE-.4,2.4,60,{ember:.05}); rubble(XF,CX,-3,3.4,2.2,70,{cols:SR}); S.clean(); },
// 2: long heap of grey and red brick with one stone gate frame left upright
destroyed2(H){ const {rubble,scorch,shade,mesh,at,GEO,face}=H, C=CN(H), S=shell(H,C), L=[], SR=[...SO,[104,70,58],[88,62,52]], HEAP={cols:[...SO,[118,124,124],[104,110,112],[146,72,54],[132,64,48],[74,78,80],[196,190,176]]}; scorch(XB,CX,-ZE,ZE); court(H,S);
  S.ruin(ROW,(f,s)=>f==='nz'?4.0-Math.abs(s)*.3:f==='pz'?2.3+Math.sin(s*2)*.6:1.6+Math.sin(s*1.2)*.8,{cols:SR}); S.ruin(REAR,(f,s)=>1.5+Math.sin(s*1.4)*.7,{cols:SR}); front(H,C,S,{cols:SR,cop:0,band:0,h:s=>.8+Math.sin(s*2.1)*.5});
  { const F=face('x',CX),c=HS[0]; [[-1,3.4],[1,2.4]].forEach(([o,h])=>{ for(let y=0;y<h;y+=.68) F.bb(L,c+o*(GTW/2+.42)-.36,c+o*(GTW/2+.42)+.36,y+.02,Math.min(h,y+.66),-.1,.42,shade([140,134,122],.15)); }); L.push([at(GEO(.4,.45,3.2),CX-.5,.5,c+.4,.12,.3,0),shade([150,144,132],.1)]); for(let k=0;k<3;k++) L.push([at(GEO(3.2,.12,.28),CX-1.6,.4,.4+k*.3,0,.4,.05),shade(BLACK,.3)]); }
  C.brokenroof({x0:-2.6,x1:2.4,z0:-7,z1:-1.4,y:1.6,h:1.8,over:.7,lift:.1,flare:0,kind:'gable',ax:'z',cols:C.GREY_TILE,tw:.75,th:.8,rs:.5,keep:.55,sag:.8,drop:1.5}); mesh(L); C.tilefall(XF,CX-.6,-9,9,120,C.GREY_TILE,.8); rubble(XM+.3,XF-.3,-ZE+.3,ZE-.3,3.8,420,HEAP); rubble(XB+.3,XM,-ZE+.3,ZE-.3,2.2,170,HEAP); rubble(XF,CX-.4,-ZE+.4,ZE-.4,1.3,130,HEAP); S.clean(); }
});
}
