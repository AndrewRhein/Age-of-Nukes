(() => {
const kit = K => {
  const {THREE:T, root, add, group, box, cyl, frustum, M, paint, mats} = K, PI = Math.PI, C = {}, G = (k,f) => C[k] || (C[k] = f()), S = {flatShading:false};
  const V = (x,y,z) => new T.Vector3(x,y,z), lerp = (a,b,t) => a+(b-a)*t, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }, mix = (a,b,t) => a.map((q,i) => lerp(q,b[i],t));
  // low-contrast straight-edged splinter camouflage, 'span' metres per repeat
  const splinter = (cols,seed,span,big=1) => { let s = seed; const r = () => (s = s*16807%2147483647)/2147483647, N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = cols[0]; g.fillRect(0,0,N,N);
    for(let k=0;k<30;k++){ const x = r()*N, y = r()*N, a = [.5,-.62,.22,-1.05][k%4]+r()*.25, L = (100+r()*130)*big, W = (34+r()*56)*big, j = r()*.8-.4; g.fillStyle = cols[1+k%(cols.length-1)];
      const p = [[-L,-W*.35],[L*j,-W],[L,-W*.1],[L*.55,W*.75],[-L*.5,W*.5]].map(([u,v]) => [u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)]);
      for(const ox of [-N,0,N]) for(const oy of [-N,0,N]){ g.beginPath(); p.forEach(([u,v],i) => g[i?'lineTo':'moveTo'](x+ox+u,y+oy+v)); g.closePath(); g.fill(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.repeat.set(1/span,1/span); return t; };
  const bx = (w,h,d,m,x,y,z,p=root,b=.02) => add(G('b'+[w,h,d,b],() => box(w,h,d,b)),m,x,y,z,p), cy = (a,b,h,m,x,y,z,p=root,n=14) => add(G('c'+[a,b,h,n],() => cyl(a,b,h,n)),m,x,y,z,p);
  const lie = (r,l,m,x,y,z,p=root,n=14,r2=r) => { const o = cy(r2,r,l,m,x,y,z,p,n); o.rotation.z = PI/2; return o; }, ball = (r,m,x,y,z,p=root) => add(G('s'+r,() => new T.SphereGeometry(r,18,12)),m,x,y,z,p);
  const beam = (a,b,r,m,p=root,n=5) => { a = V(...a); b = V(...b); const d = b.clone().sub(a), l = d.length(), o = add(G('u'+n,() => cyl(1,1,1,n)),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,p); o.scale.set(r,l,r); o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o; };
  const surf = (rows,mat,flip=false,p=root) => { const n = rows[0].length, pos = [], ix = []; rows.forEach(r => r.forEach(q => pos.push(...q)));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a = i*n+j, b = a+n, c = b+1, d = a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
    const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)); g.setIndex(ix); g.computeVertexNormals(); return add(g,mat,0,0,0,p); };
  // raised patch lying on any surface F(u,v) (F.o = outward hint)
  const patch = (F,u0,u1,v0,v1,off,mat,n=1,p=root) => { const e = 1e-3, vv = q => V(...F(...q)), nr = (u,v) => { const a = vv([u,v]), du = vv([u+(u1-u0)*e,v]).sub(a), dv = vv([u,v+(v1-v0)*e]).sub(a); return du.cross(dv).normalize(); };
    const fl = nr((u0+u1)/2,(v0+v1)/2).dot(F.o) < 0, g = new T.BoxGeometry(1,1,1,n,1,1), P = g.attributes.position; g.userData = {}; if(p !== root) root.updateMatrixWorld(true);
    for(let i=0;i<P.count;i++){ const k = P.getX(i)+.5, u = fl ? lerp(u1,u0,k) : lerp(u0,u1,k), v = lerp(v0,v1,P.getY(i)+.5), q = vv([u,v]).addScaledVector(nr(u,v).multiplyScalar(fl?-1:1),P.getZ(i)<0?-.06:off); if(p !== root) p.worldToLocal(q); P.setXYZ(i,q.x,q.y,q.z); }
    g.computeVertexNormals(); return add(g,mat,0,0,0,p); };
  const quad = (a,b,c,d,o) => { const F = (u,v) => mix(mix(a,b,u),mix(d,c,u),v); F.o = V(...o); F.w = V(...a).distanceTo(V(...b)); F.h = V(...a).distanceTo(V(...d)); return F; };
  // faceted block from half outlines [[x,z]...] listed bow to stern; faces addressed so that u always runs bow to stern
  const block = (b,t,y0,y1,mat,p=root) => { const m = h => [...h,...h.map(([x,z]) => [x,-z]).reverse()], P = m(b), Q = m(t), n = b.length, N = 2*n; if(mat) frustum(P,Q,y0,y1,mat,p); const cx = P.reduce((s,q) => s+q[0],0)/N;
    const f = (i,j) => { const a = [P[i][0],y0,P[i][1]], c = [P[j][0],y0,P[j][1]]; return quad(a,c,[Q[j][0],y1,Q[j][1]],[Q[i][0],y1,Q[i][1]],[(a[0]+c[0])/2-cx,0,(a[2]+c[2])/2]); };
    return {side:(k,s) => s>0 ? f(k,k+1) : f(N-1-k,N-2-k), front:f(N-1,0), aft:f(n-1,n)}; };
  const c = { cab:paint(0x66716f,S), lid:paint(0x545f5e,S), pale:paint(0x828c8a,S), rail:M(0x7d8886,S), steel:M(0x3b4143,S), dark:M(0x1f2325,S), seam:M(0x3f4846,S), glass:M(0x14212a,{roughness:.22}), mark:M(0xbcc0bb,S), dome:paint(0x9aa29f,S), bronze:M(0x6e5736,{roughness:.5,flatShading:false}), lens:M(0x20343c,{roughness:.2,flatShading:false}), buoy:M(0x9c5a34,S) };
  const mu = (F,m) => m/F.w, mv = (F,m) => m/F.h;
  const win = (F,a,b,d,e,p) => { patch(F,a,b,d,e,.05,c.cab,1,p); patch(F,a+mu(F,.07),b-mu(F,.07),d+mv(F,.07),e-mv(F,.07),.075,c.glass,1,p); };
  const louvre = (F,a,b,d,e,k) => { patch(F,a,b,d,e,.05,c.cab); const h = (e-d)/(k+.5); for(let i=0;i<k;i++) patch(F,a+mu(F,.06),b-mu(F,.06),d+h*(i+.4),d+h*(i+.9),.085,c.dark); };
  const door = (F,a,d,skin,w=.8,h=1.85) => { const b = a+mu(F,w), e = d+mv(F,h), q = mu(F,.05), r = mv(F,.05); patch(F,a,b,d,e,.05,c.seam); patch(F,a+q,b-q,d+r,e-r,.085,skin); patch(F,b-q*3.6,b-q*2,lerp(d,e,.48),lerp(d,e,.56),.14,c.steel); for(const k of [.15,.5,.82]) patch(F,a-q*.6,a+q*1.4,lerp(d,e,k),lerp(d,e,k+.05),.11,c.steel); };
  const ladder = (F,a,d,e,w=.42) => { const n = Math.round(F.h*(e-d)/.32); for(let i=0;i<=n;i++) patch(F,a,a+mu(F,w),lerp(d,e,i/n),lerp(d,e,i/n)+mv(F,.03),.075,c.rail); };
  // shut flush door on its hinge group
  const lid = (F,name,u0,u1,v0,v1,hinge,skin,ribs=3) => { const h = F(...hinge), g = group(...h); g.name = name; patch(F,u0,u1,v0,v1,.045,c.seam,1,g); const a = Math.sign(u1-u0)*mu(F,.06), b = mv(F,.06); patch(F,u0+a,u1-a,v0+b,v1-b,.085,skin,1,g);
    for(let i=1;i<ribs;i++){ const u = lerp(u0,u1,i/ribs); patch(F,u,u+a*.6,v0+b,v1-b,.1,c.seam,1,g); } for(const k of [.12,.5,.85]) patch(F,lerp(u0,u1,k),lerp(u0,u1,k)+a*3.6,v1-b*1.2,v1+b*1.2,.13,c.steel,1,g); return g; };
  const rl = (P,h=.95) => { P.forEach(p => beam(p,[p[0],p[1]+h,p[2]],.022,c.rail)); for(let i=0;i<P.length-1;i++) for(const k of [.35,.68,.99]){ const a = P[i], b = P[i+1]; beam([a[0],a[1]+h*k,a[2]],[b[0],b[1]+h*k,b[2]],.015,c.rail,root,4); } };
  const run = (f,n) => Array.from({length:n+1},(_,i) => f(i/n));
  const bitt = (x,y,z,r=0) => { const g = group(x,y,z); g.rotation.y = r; bx(.7,.06,.26,c.steel,0,.03,0,g); for(const d of [-.19,.19]){ cy(.075,.085,.3,c.cab,d,.18,0,g,12); cy(.105,.105,.04,c.steel,d,.34,0,g,12); } };
  const hatch = (x,y,z,w,d) => { bx(w,.12,d,c.cab,x,y+.05,z); bx(w-.12,.07,d-.12,c.lid,x,y+.13,z); for(const e of [-.3,.3]) bx(.09,.06,.12,c.steel,x-w/2,y+.14,z+e*d); cy(.09,.09,.05,c.steel,x+w*.25,y+.18,z,root,12); };
  const vent = (x,y,z,r=.16) => { cy(r*.7,r*.8,.34,c.cab,x,y+.15,z); cy(r*1.15,r*1.15,.09,c.cab,x,y+.34,z,root,16); }, whip = (x,y,z,h,l=0,q=0) => { cy(.05,.07,.28,c.steel,x,y+.12,z,root,8); beam([x,y+.2,z],[x+l,y+h,z+q],.018,c.steel); };
  const raft = (x,y,z) => { lie(.24,1.05,c.dome,x,y+.42,z,root,18); for(const d of [-.3,.3]){ lie(.25,.045,c.steel,x+d,y+.42,z,root,18); bx(.07,.3,.46,c.steel,x+d,y+.13,z); } }, buoy = (x,y,z) => { add(G('ring',() => new T.TorusGeometry(.27,.05,8,18)),c.buoy,x,y+.5,z); bx(.07,.6,.05,c.rail,x,y+.3,z); };
  const SEG = {a:[0,1,.84,1],b:[.74,1,.5,1],c:[.74,1,0,.5],d:[0,1,0,.16],e:[0,.26,0,.5],f:[0,.26,.5,1],g:[0,1,.42,.58]}, DG = {1:'bc',2:'abged',3:'abgcd',6:'afgedc',9:'abcdfg'};
  // painted number: G(a,b) maps metres along and up to the surface
  const digits = (str,F,h) => [[.05,c.dark,.05,-.05],[0,c.mark,.085,0]].forEach(([dx,m,o,dy]) => [...str].forEach((ch,i) => [...DG[ch]].forEach((q,j) => { const s = SEG[q], x = i*h*.72+dx*h*1.2, w = h*.52; patch(F,x+s[0]*w,x+s[1]*w,s[2]*h+dy*h,s[3]*h+dy*h,o+j*.002,m); })));
  // camouflage runs unbroken over sides and decks
  const unfold = (set,edge) => { root.updateMatrixWorld(true); const a = [0,0,0].map(() => V(0,0,0)), N = V(0,0,0), e = V(0,0,0);
    root.traverse(o => { if(!o.isMesh || !set.includes(o.material)) return; const g = o.geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), P = g.attributes.position, uv = [];
      for(let i=0;i<P.count;i+=3){ a.forEach((v,k) => v.fromBufferAttribute(P,i+k).applyMatrix4(o.matrixWorld)); N.copy(a[1]).sub(a[0]).cross(e.copy(a[2]).sub(a[0])).normalize();
        a.forEach(v => Math.abs(N.x) > .8 ? uv.push(v.x+v.y,v.z) : Math.abs(N.y) > .75 ? uv.push(v.x,v.z) : uv.push(v.x,Math.sign(N.z||1)*(Math.abs(v.z)+edge-v.y))); }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.userData = {}; }); };
  // chined hull: line(j,t) gives longitudinal line j; side(k,s) is the plate between lines k and k+1 as F(x,v)
  const hull = (line,XA,xe) => { const at = (j,x) => line(j,Math.max(0,Math.min(1,(x-XA)/(xe[j]-XA)))); return { at, side:(k,s) => { const F = (x,v) => { const t = Math.max(0,(x-XA)/(xe[k+1]-XA)), p = mix(line(k,t),line(k+1,t),v); return [p[0],p[1],p[2]*s]; }; F.o = V(0,0,s); return F; } }; };
  // water jet with reversing bucket, tail at x
  const jet = (x,y,z,r,i) => { lie(r*1.12,.7,c.steel,x+.1,y,z,root,24); lie(r*1.2,.12,c.cab,x-.2,y,z,root,24); lie(r*.95,.05,c.dark,x-.3,y,z,root,24); const p = group(x-.28,y,z); p.name = 'propeller_'+i; lie(r*.24,.24,c.bronze,-.05,0,0,p); for(let k=0;k<6;k++){ const h = group(-.05,0,0,p); h.rotation.x = k*PI/3; bx(.05,r*.68,r*.42,c.bronze,0,r*.52,0,h).rotation.y = .6; }
    const b = group(x-.1,y+r*1.15,z); b.name = 'rudder_'+i; bx(.62,.07,r*2.2,c.cab,-.35,0,0,b); for(const e of [-1,1]) bx(.62,r*1.1,.06,c.cab,-.35,-r*.5,e*r*1.07,b); lie(.05,.6,c.steel,.15,.12,0,b,8); };
  const nav = (x,y,z,name,ry,w=1.5) => { const g = group(x,y,z); g.name = name; g.rotation.y = ry; cy(.1,.14,.24,c.pale,0,.1,0,g); bx(.12,.14,w,c.dome,0,.28,0,g,.03); bx(.03,.08,w*.94,c.steel,.07,.28,0,g); return g; };
  // stabilised camera and radar gun director
  const director = (x,y,z,name) => { const g = group(x,y,z); g.name = name; cy(.42,.5,.45,c.cab,0,.2,0,g,20); for(const e of [-1,1]) bx(.55,.8,.13,c.cab,0,.75,e*.48,g); ball(.42,c.pale,0,.9,0,g); const d = lie(.46,.14,c.dome,.38,.92,0,g,24); lie(.07,.35,c.steel,.55,.92,0,g,10); bx(.35,.3,.22,c.cab,.12,.95,.66,g); bx(.04,.18,.14,c.lens,.31,.97,.66,g); };
  const decoy = (x,y,z,s,name) => { const g = group(x,y,z); g.name = name; cy(.34,.4,.22,c.steel,0,.1,0,g,18); bx(.5,.3,.35,c.cab,0,.32,0,g); const b = group(0,.6,0,g); b.rotation.x = s*.7; bx(1,.5,.6,c.cab,0,0,0,b,.03); for(let i=0;i<6;i++) for(const e of [-.15,.15]){ cy(.062,.062,.1,c.dark,-.4+i*.16,.27,e,b,10); } return g; };
  return {T,PI,V,G,lerp,sm,mix,splinter,bx,cy,lie,ball,beam,surf,patch,quad,block,c,win,louvre,door,ladder,lid,rl,run,bitt,hatch,vent,whip,raft,buoy,digits,unfold,hull,jet,nav,director,decoy,mu,mv,S};
};
registerVehicle({ id:'se-visby', nation:'Sweden', name:'Visby-type Corvette', role:'Stealth missile corvette', naval:true, draft:2.4,
build(K){
  const {root,add,group,frustum,extrude,paint,M,mats} = K, {T,PI,V,G,lerp,sm,mix,splinter,bx,cy,lie,ball,beam,surf,patch,quad,block,c,win,louvre,door,ladder,lid,rl,run,bitt,hatch,vent,whip,raft,buoy,digits,unfold,hull,jet,nav,director,decoy,mu,mv,S} = kit(K), team = mats.team;
  const tex = splinter(['#7f8c8c','#94a09f','#66736f','#8b9794','#566260'],4177,30), camo = paint(0xffffff,{map:tex}), camoS = paint(0xffffff,{map:tex,flatShading:false}), red = paint(0x57302a,S), boot = M(0x1a1d1f,S), deckM = paint(0x4a5455,S), deckD = paint(0x363f41,S);
  // ===== hull, 72.7 x 10.4 m: flared below the knuckle, leaning in above it =====
  const XA = -35.6, xe = [30.6,33.3,35.8,36.35], f = (t,p) => t<.42 ? lerp(.9,1,sm(t/.42)) : 1-Math.pow(Math.min(1,(t-.42)/.58),p), bw = t => Math.max(0,(t-.42)/.58);
  const line = (j,t) => { const x = lerp(XA,xe[j],t), a = Math.max(0,1-t/.35);
    if(j==0) return [x,.85*a*a+1.5*Math.pow(Math.max(0,(t-.72)/.28),2),.1*(1-t)+.03]; if(j==1) return [x,1.35+1.35*sm((t-.5)/.5),4.35*f(t,1.55)+.04];
    const zk = 5.2*f(t,2.15)+.06; return j==2 ? [x,4.75+1.25*sm((t-.3)/.7),zk] : [x,6.75+.7*sm((t-.35)/.65),Math.max(.06,zk-.78*(1-.75*bw(t)))]; };
  const H = hull(line,XA,xe), DY = x => H.at(3,x)[1], ZD = x => H.at(3,x)[2], N = 56, TT = run(u => 1-Math.pow(1-u,1.25),N);
  const cutY = (P,y) => { for(let i=1;i<P.length;i++) if(y<=P[i][1]) return mix(P[i-1],P[i],Math.max(0,(y-P[i-1][1])/(P[i][1]-P[i-1][1]))); return P[P.length-1]; };
  for(const s of [1,-1]){ const go = (fn,m) => surf(TT.map(t => { const L = [0,1,2,3].map(j => line(j,t)); return fn(L).map(p => [p[0],p[1],p[2]*s]); }),m,s<0), lo = (L,y) => L[1][1]<y ? L[1] : cutY(L,y), hi = (L,y) => L[1][1]>y ? L[1] : cutY(L,y);
    go(L => [L[0],lo(L,2.1)],red); go(L => [lo(L,2.1),cutY(L,2.1)],red); go(L => [cutY(L,2.1),cutY(L,2.62)],boot); go(L => [cutY(L,2.62),hi(L,2.62)],camoS); go(L => [hi(L,2.62),L[2]],camoS); go(L => [L[2],L[3]],camoS);
    surf(TT.map(t => { const p = line(3,t); return [[p[0],p[1],p[2]*s],[p[0],p[1]+.05,0]]; }),deckM,s<0); }
  // transom with shut stern gate and exhaust grilles
  { const L = [0,1,2,3].map(j => line(j,0)), tr = (ya,yb,m) => { const a = cutY(L,ya), b = cutY(L,yb), Q = [[XA,a[1],-a[2]],[XA,a[1],a[2]],[XA,b[1],b[2]],[XA,b[1],-b[2]]]; surf([[Q[0],Q[1]],[Q[3],Q[2]]],m,true); return quad(...Q,[-1,0,0]); };
    tr(.85,1.35,red); tr(1.35,2.1,red); tr(2.1,2.62,boot); const A = tr(2.62,4.75,camo), B = tr(4.75,6.75,camo); const g = lid(A,'ramp',.33,.67,.12,.98,[.5,.12],camo,4); 
    for(const u of [.12,.72]){ louvre(B,u,u+.16,.2,.75,7); } door(B,.47,.04,camo); for(const u of [.02,.93]) patch(B,u,u+.05,.35,.7,.06,c.dark); patch(B,0,1,.93,1,.06,c.cab); for(const u of [.2,.8]) patch(A,u-.02,u+.02,.1,.18,.1,c.steel);
    [-1,1].forEach((s,i) => { jet(XA-.15,1.75,s*2.35,.62,s>0?1:2); }); }
  bx(12,.8,.12,red,-26,.62,0); for(const s of [1,-1]){ const g = group(-3,1.45,s*4.1); g.name = 'fin_'+(s>0?1:2); g.rotation.x = s*.75; bx(1.5,.14,1.5,red,0,0,s*.6,g); const b = bx(14,.35,.08,red,-1,1.25,s*4.45); b.rotation.x = -s*.7; }
  for(const s of [1,-1]){ const U = H.side(2,s), D = H.side(1,s);
    patch(U,XA+.05,35.9,.7,.86,.06,team,60); patch(U,XA,36,.97,1.02,.05,c.cab,60); patch(U,XA,35.7,-.012,.025,.035,c.cab,60);
    for(let x=-33;x<33;x+=3.1){ patch(U,x,x+.05,.03,.68,.05,c.seam); if(x<26) patch(D,x+1.4,x+1.45,.5,.97,.05,c.seam); }
    // flush doors, side ports, scuppers, grilles, draught marks
    for(const x of [-25,-20.6,-3.2,3.4]) patch(U,x,x+1.5,.12,.62,.06,c.seam), patch(U,x+.06,x+1.44,.15,.59,.085,camoS);
    for(const x of [-31.6,-29.9]){ patch(D,x,x+1.3,.62,.9,.05,c.cab); for(let i=0;i<5;i++) patch(D,x+.08,x+1.22,.645+i*.05,.67+i*.05,.09,c.dark); }
    for(const x of [-15.6,10.8]){ patch(U,x,x+1.2,.15,.6,.05,c.cab); for(let i=0;i<5;i++) patch(U,x+.07,x+1.13,.19+i*.08,.235+i*.08,.09,c.dark); }
    for(let i=0;i<19;i++){ const x = -34+i*3.35; patch(U,x,x+.3,.885,.93,.07,c.dark); if(i%2) patch(D,x+1,x+1.16,.82,.86,.07,c.dark); }
    for(const x of [-33.5,-9,22]) patch(U,x,x+.55,.3,.5,.07,c.dark);
    for(const x of [-34.6,0,28]) for(let i=0;i<5;i++) patch(D,x,x+.16,.42+i*.085,.45+i*.085,.06,c.mark);
    { patch(D,26.4,28.1,.72,.96,.05,c.seam); patch(D,26.5,28,.74,.94,.08,c.dark); const p = D(27.2,.9), q = D(27.2,.76), z = .12*s; beam([p[0],p[1],p[2]+z],[q[0],q[1],q[2]+z],.06,c.steel); const a = D(26.85,.77), b = D(27.55,.77); beam([a[0],a[1],a[2]+z],[b[0],b[1],b[2]+z],.08,c.steel); }
    { const R2 = (a,b) => D((s>0?21.5+a:22.7-a),.62+b/3.3); R2.o = V(0,0,s); digits('31',R2,.95); }
  }
  // ===== deck: working areas, bow gear =====
  const dk = (a,b,w0,w1,h,m,n=2) => { const F = (x,w) => [x,DY(x)+.05*(1-Math.abs(w)),w*ZD(x)]; F.o = V(0,1,0); return patch(F,a,b,w0,w1,h,m,n); };
  for(const s of [1,-1]) dk(16,28.5,s>0?.62:-.92,s>0?.92:-.62,.06,deckD,8); dk(23.8,28.2,-.55,.55,.06,deckD,3); dk(29.2,29.65,-.93,.93,.08,team); dk(-34.9,-34.5,-.95,.95,.08,team);
  for(const s of [1,-1]){ const F = (u,v) => [27.6-u*1.5,DY(27)+.02+v*.42,s*u*1.75]; F.o = V(1,0,0); patch(F,.02,1,0,1,.05,c.cab); }
  hatch(16.3,DY(16),-1.9,.8,.8); hatch(16.3,DY(16),1.9,.8,.8); hatch(25.7,DY(25.7)+.04,0,.8,.8); hatch(30.6,DY(30.6),0,.7,.6); hatch(-33,6.78,2.6,1.6,1.2); hatch(-33,6.78,-2.6,1.6,1.2); hatch(-33.2,6.78,0,.8,.8);
  { const y = DY(31.8); bx(1,.1,.8,c.cab,31.9,y+.06,0); const w = cy(.14,.14,.66,c.steel,31.9,y+.28,0); w.rotation.x = PI/2; for(const z of [-.33,.33]) cy(.2,.2,.07,c.cab,31.9,y+.28,z).rotation.x = PI/2; for(let i=0;i<12;i++) bx(.15,.05,i%2?.05:.1,c.dark,32.5+i*.17,DY(32.5+i*.17)+.06,0); }
  for(const s of [1,-1]){ for(const x of [32.9,28,18.4,-11.5,-31,-34]) bitt(x,DY(x)+.02,s*(ZD(x)-.35)); for(const x of [30.6,22]) bx(.45,.16,.16,c.steel,x,DY(x)+.09,s*(ZD(x)-.12)); cy(.2,.25,.42,c.cab,-31.6,6.95,s*2.9,root,16); cy(.3,.3,.06,c.steel,-31.6,7.18,s*2.9,root,16); vent(23,DY(23),s*1.5); vent(17.6,DY(17.6),s*2.7); vent(14.4,DY(14.4),s*2.4); }
  beam([35.6,DY(35.6),0],[35.7,DY(35.6)+1.9,0],.03,c.rail); ball(.07,mats.lamp,35.7,DY(35.6)+1.93,0);
  // ===== flight deck: thin markings, folding nets =====
  const FY = 6.8; dk(-30.6,-11.8,-.98,.98,.07,deckD,8);
  const ring = (a,b,m,y) => { const o = add(new T.RingGeometry(a,b,64),m,-20.5,y,0); o.rotation.x = -PI/2; }; ring(3.25,3.6,team,FY+.14); ring(3.05,3.13,c.mark,FY+.14);
  for(const s of [1,-1]){ bx(18.3,.05,.1,c.mark,-21.2,FY+.09,s*3.95); for(const x of [-30.2,-12.2]) bx(.1,.05,3.9,c.mark,x,FY+.1,s*2); } bx(17.8,.05,.09,c.mark,-21.2,FY+.105,0);
  for(let i=0;i<9;i++) for(let j=0;j<4;j++) cy(.07,.07,.05,c.steel,-29+i*2,FY+.09,-3.2+j*2.13,root,8);
  for(const s of [1,-1]) for(let i=0;i<8;i++){ const x = -30.2+i*2.3, z0 = ZD(x)-.02, P = (u,w) => [x+u,6.73+w*.1,s*(z0+w*1.02)]; beam(P(.06,0),P(.06,1),.035,c.cab); beam(P(2.18,0),P(2.18,1),.035,c.cab); beam(P(.06,1),P(2.18,1),.035,c.cab); for(let k=1;k<6;k++) beam(P(.06+k*.353,0),P(.06+k*.353,1),.012,c.steel,root,4); for(const w of [.33,.66]) beam(P(.06,w),P(2.18,w),.012,c.steel,root,4); }
  // ===== superstructure flush with the hull sides =====
  const Z = x => ZD(x)-.02, A = block([[14.6,.95],[7.6,Z(7.6)],[0,Z(0)],[-10.6,Z(-10.6)]],[[11.5,.85],[5.9,Z(7.6)-1.25],[0,Z(0)-1.28],[-9.3,Z(-10.6)-1.28]],6.85,10.2,camo);
  const zf = Z(7.6)-1.27, B = block([[11.35,.83],[5.8,zf],[-1.6,Z(0)-1.33]],[[9.75,.72],[4.9,zf-.72],[-1,Z(0)-2.02]],10.15,12.1,camo);
  // bridge windows: raked band right round
  for(const u of [.04,.52]) win(B.front,u,u+.44,.4,.84); for(const s of [1,-1]){ const p = B.side(0,s), q = B.side(1,s); for(let i=0;i<5;i++) win(p,.02+i*.196,.2+i*.196,.4,.84); for(let i=0;i<3;i++) win(q,.02+i*.14,.15+i*.14,.4,.84); for(let i=0;i<5;i++) patch(p,.1+i*.196,.104+i*.196,.4,.66,.11,c.dark);
    patch(p,0,1,.89,.95,.11,c.cab); patch(q,0,1,.89,.95,.08,c.cab); door(q,.52,.03,camo); louvre(q,.7,.9,.35,.75,6); patch(q,.46,.49,.3,.4,.12,s>0?M(0x2d6a48,S):M(0x7a2d27,S)); patch(p,.0,1,.3,.32,.07,c.rail); }
  patch(B.front,0,1,.89,.95,.11,c.cab); for(const u of [.26,.74]) patch(B.front,u,u+.015,.4,.66,.11,c.dark); louvre(B.aft,.08,.2,.2,.7,5); louvre(B.aft,.8,.92,.2,.7,5);
  let hn = 0;
  for(const s of [1,-1]){ const a = A.side(0,s), b = A.side(1,s), d = A.side(2,s);
    // two missile doors, torpedo door, boat door, all shut flush
    lid(b,'hatch_'+(++hn),.08,.93,.3,.72,[.5,.72],camo,4); lid(d,'hatch_'+(++hn),.04,.42,.3,.72,[.23,.72],camo,3); lid(d,'hatch_'+(++hn),.5,.8,.14,.72,[.65,.72],camo,3);
    door(d,.87,.04,camo); louvre(d,.05,.25,.8,.93,4); louvre(b,.55,.85,.8,.93,4); louvre(d,.6,.76,.8,.93,4); patch(b,0,1,.03,.05,.06,c.seam); patch(d,0,1,.03,.05,.06,c.seam); patch(a,0,1,.03,.05,.06,c.seam);
    for(const u of [.33,.66]) patch(a,u,u+.006,0,1,.05,c.seam); patch(a,0,1,.5,.512,.05,c.seam); louvre(a,.72,.9,.5,.75,6); ladder(a,.5,.06,1); patch(a,.05,.95,.8,.812,.11,c.rail); patch(b,.03,.97,.77,.78,.11,c.rail); patch(d,.03,.97,.77,.78,.11,c.rail); for(const u of [.15,.6]) patch(a,u,u+.12,.12,.35,.06,c.cab); }
  patch(A.front,0,1,.5,.512,.05,c.seam); patch(A.front,.2,.8,.6,.9,.06,c.cab);
  // hangar shutter and access doors on the after face
  { const F = A.aft; patch(F,.3,.7,.02,.86,.06,c.cab); for(let i=0;i<11;i++) patch(F,.315,.685,.04+i*.073,.098+i*.073,.1,c.pale); door(F,.14,.03,camo); door(F,.77,.03,camo); for(const u of [.08,.25,.73,.9]) patch(F,u,u+.02,.86,.92,.16,mats.lamp); patch(F,.27,.73,.9,.95,.18,c.cab); ladder(F,.92,.05,1); }
  // ===== roofs: non-skid, pipes, vents, launchers, rafts =====
  const R1 = 10.2, R2 = 12.1; { const o = (x0,x1,z0,z1,y,m,h=.06) => bx(x1-x0,h,z1-z0,m,(x0+x1)/2,y+h/2-.01,(z0+z1)/2); o(-9,-3.8,-2.7,2.7,R1,deckD); o(-1,5.2,-1.75,1.75,R2,deckD); o(5.7,6.35,-1.55,1.55,R2,team,.09); o(-9.1,-8.7,-2.9,2.9,R1,team,.09); o(8.9,9.6,-.6,.6,R2,deckD); }
  for(const s of [1,-1]){ decoy(-7.9,R1,s*2.15,s,'turret_'+(s>0?2:3)); for(let i=0;i<2;i++) raft(-3.2-i*1.25,R1,s*2.95); cy(.36,.42,.35,c.cab,3.6,R2+.16,s*1.7,root,20); ball(.46,c.dome,3.6,R2+.6,s*1.7); whip(-1.2,R2,s*2.1,3.6,-.4,s*.2); whip(-6.3,R1,s*2.7,4.2,-.5,s*.3); whip(4.6,R2,s*1.9,2.2,-.2,s*.1);
    cy(.06,.07,.25,c.steel,7.4,R2+.1,s*1.05,root,10); lie(.15,.22,c.cab,7.45,R2+.33,s*1.05); lie(.13,.03,mats.lamp,7.58,R2+.33,s*1.05); vent(-4.4,R1+.05,s*1.75,.2); vent(1.2,R2+.05,s*2,.14); bx(.6,.45,.45,c.cab,-6.6,R1+.25,s*1.2); lie(.035,5,c.steel,-6.4,R1+.1,s*2.62,root,6); bx(.3,.3,.3,c.cab,-.6,R2+.15,s*1.7);
    rl(run(t => [lerp(-1,4.6,t),R2,s*(lerp(2.28,1.78,Math.max(0,(t-.1)/.9)))],4),.85); rl(run(t => [lerp(-9.1,-2.3,t),R1,s*3.08],4),.9);
    const E = (a,b,n) => rl(run(t => { const x = lerp(a,b,t); return [x,DY(x)-.02,s*Math.max(.06,ZD(x)-.1)]; },n),.95); E(9.3,35.4,17); E(-35.4,-30.9,3); for(const x of [12.6,-32.4]) buoy(x,DY(x),s*(ZD(x)-.13)); bx(.8,.5,.45,c.cab,-11.3,7.05,s*3.6); }
  rl(run(t => [-35.45,6.73,lerp(-3.8,3.8,t)],6),.95);
  { const q = block([[-4.4,.85],[-6.9,.85]],[[-4.6,.7],[-6.7,.7]],R1,R1+1.05,camo); for(const s of [1,-1]) louvre(q.side(0,s),.12,.88,.2,.8,6); for(let i=0;i<7;i++) bx(.07,.12,1.3,c.dark,-6.5+i*.29,R1+1.09,0); }
  director(1.0+6.3,R2,0,'radar_1');
  // ===== enclosed mast with drum radome =====
  { const m = block([[4.1,.85],[3,1.6],[-2.9,1.6],[-3.9,.85]],[[1.75,.5],[1.25,.85],[-.75,.85],[-1.3,.5]],R1,17.1,camo), q = m.front;
    for(const s of [1,-1]){ const w = m.side(1,s), e = m.side(0,s), g = m.side(2,s); patch(w,0,1,.86,.91,.06,team); patch(e,0,1,.86,.91,.06,team); patch(g,0,1,.86,.91,.06,team); patch(w,.2,.8,.42,.62,.06,c.cab); patch(w,.24,.76,.44,.6,.09,c.pale); patch(w,.25,.75,.68,.8,.06,c.dark); louvre(w,.55,.85,.31,.39,4); patch(w,0,1,.655,.66,.05,c.seam); patch(e,.2,.8,.7,.8,.06,c.dark); patch(g,.2,.8,.7,.8,.06,c.dark); }
    patch(q,0,1,.86,.91,.06,team); patch(m.aft,0,1,.86,.91,.06,team); patch(q,.15,.85,.7,.82,.06,c.dark); patch(q,.12,.88,.45,.6,.06,c.cab); ladder(m.aft,.35,.05,.98); door(m.aft,.3,.02,camo,.65,1.7);
    bx(3.2,.1,2.2,c.cab,.2,17.12,0); const g = group(.2,17.15,0); g.name = 'radar_2'; cy(.95,1.0,.3,c.cab,0,.13,0,g,28); add(new T.LatheGeometry([[1.04,0],[1.08,.1],[1.02,1.55],[.92,1.75],[.55,1.9],[0,1.93]].map(p => new T.Vector2(...p)),32),c.dome,0,.27,0,g); cy(1.09,1.09,.05,c.cab,0,.4,0,g,32);
    cy(.04,.07,2.1,c.cab,.2,20.35,0,root,10); bx(.06,.06,1.5,c.cab,.2,20.4,0); for(const s of [1,-1]){ cy(.05,.05,.35,c.dome,.2,20.6,s*.7,root,10); cy(.015,.015,1.2,c.steel,.2,20.95,s*.35,root,5); beam([.2,20.95,s*.02],[.2,20.4,s*.7],.012,c.steel,root,4); } cy(.07,.07,.13,mats.red,.2,21.45,0,root,10);
    bx(1.2,.08,.7,c.cab,2.7,14.8,0); nav(2.9,14.85,0,'radar_3',-.6,1.7); for(const s of [1,-1]){ beam([2,14.2,s*.25],[3.1,14.77,s*.25],.03,c.cab); bx(.3,.08,1.5,c.cab,.2,16,s*1.4); cy(.16,.18,.2,c.cab,.2,16.12,s*1.95,root,16); ball(.2,c.dome,.2,16.28,s*1.95); bx(.25,.3,.25,c.cab,.2,15.85,s*1.6); } }
  // ===== 57 mm gun, faceted cupola =====
  { const X = 20.6, y = DY(X); cy(1.55,1.62,.16,c.cab,X,y+.1,0,root,36); for(let i=0;i<18;i++) bx(.08,.06,.08,c.steel,X+1.58*Math.cos(i*PI/9),y+.18,1.58*Math.sin(i*PI/9)); const g = group(X,y+.17,0); g.name = 'turret_1'; cy(1.35,1.42,.2,c.steel,0,.08,0,g,32);
    const a = [[1.75,.55],[1,1.2],[-1.35,1.25],[-1.75,.8]], b = [[1.9,.5],[1.05,1.32],[-1.45,1.35],[-1.9,.85]], d = [[.5,.35],[-.05,.72],[-1.05,.75],[-1.3,.5]]; block(a,b,.18,.65,camo,g); const q = block(b,d,.65,2.05,camo,g); bx(.8,.05,.9,team,-.5,2.07,0,g); for(const s of [1,-1]){ bx(.7,.45,.05,c.cab,-.55,.42,s*1.33,g); }
    bx(.05,.5,.5,c.cab,-1.88,.62,0,g); const h = group(1.15,1.12,0,g); h.name = 'barrel_1'; h.rotation.z = .06; bx(.9,.5,.42,c.cab,.05,0,0,h,.05); lie(.13,.9,c.pale,.85,0,0,h,18,.1); lie(.062,2.3,c.steel,2.3,0,0,h,16); lie(.085,.22,c.dark,3.5,0,0,h,16); }
  // ===== light helicopter lashed on deck, true size =====
  { const g = group(-20.5,FY+.09,0); g.name = 'aircraft_1'; const hm = paint(0x4d5852,S), S9 = [[3.85,1.25,.04,.04],[3.7,1.22,.24,.3],[3.2,1.25,.45,.52],[2.5,1.4,.68,.7],[1.7,1.55,.85,.78],[.6,1.6,.9,.8],[-.8,1.62,.86,.78],[-1.7,1.75,.66,.6],[-2.5,1.92,.42,.38],[-4.2,2.08,.24,.21],[-6.3,2.22,.14,.12],[-6.6,2.22,.03,.03]];
    const ringP = (p,n=18) => Array.from({length:n+1},(_,i) => { const a = i/n*2*PI, C2 = Math.cos(a), S2 = Math.sin(a), e = .8; return [p[0],p[1]+Math.sign(C2)*Math.pow(Math.abs(C2),e)*p[2],Math.sign(S2)*Math.pow(Math.abs(S2),e)*p[3]]; });
    surf(S9.map(p => ringP(p)),hm,false,g); surf([[1.5,2.45,.05,.1],[1.1,2.55,.28,.42],[0,2.65,.32,.5],[-1.4,2.6,.28,.42],[-2.2,2.4,.1,.15]].map(p => ringP(p)),hm,false,g);
    for(const s of [1,-1]){ extrude([[3.05,1.55],[2.45,2.05],[1.75,2.2],[1.75,1.55]],.05,c.glass,s*.7,g,.01); extrude([[1.5,1.5],[1.5,2.15],[.4,2.2],[.4,1.5]],.05,c.glass,s*.785,g,.01); extrude([[.2,1.55],[.2,2.15],[-.8,2.1],[-.8,1.55]],.05,c.glass,s*.775,g,.01); bx(.04,1.2,.04,c.steel,.3,1.5,s*.79,g); lie(.09,.5,c.dark,-1.9,2.62,s*.3,g,12); bx(.9,.05,.06,c.rail,.6,.75,s*.78,g); const w = cy(.24,.24,.16,mats.rubber,-1,.24,s*1.05,g,18); w.rotation.x = PI/2; beam([-1,.24,s*1.05],[-.9,1,s*.75],.05,c.pale,g); bx(.75,.05,1.1,hm,-5.6,2.2,s*.62,g); bx(.7,.42,.04,hm,-5.65,2.25,s*1.17,g); }
    { const p = [[3.5,1.52],[2.55,2.15],[2.45,2.15],[3.4,1.5]]; extrude(p,.85,c.glass,0,g,.01); } { const w = cy(.18,.18,.14,mats.rubber,2.6,.18,0,g,16); w.rotation.x = PI/2; beam([2.6,.2,0],[2.6,1,0],.05,c.pale,g); }
    extrude([[-5.9,2.2],[-6.9,3.5],[-7.25,3.5],[-6.75,2.1],[-6.95,1.35],[-6.7,1.35],[-6.1,2.05]],.12,hm,0,g,.02);
    const r = group(-.1,2.95,0,g); r.name = 'rotor_1'; cy(.09,.12,.5,c.steel,0,.05,0,r); cy(.26,.26,.12,c.steel,0,.3,0,r); for(let i=0;i<4;i++){ const q = group(0,.32,0,r); q.rotation.y = i*PI/2+.42; const b = bx(5,.035,.3,c.dark,2.95,-.1,0,q); b.rotation.z = -.05; bx(.6,.08,.14,c.steel,.4,0,0,q); }
    const t = group(-6.85,2.75,.16,g); t.name = 'rotor_2'; cy(.08,.08,.2,c.steel,0,0,0,t).rotation.x = PI/2; bx(1.9,.14,.03,c.dark,0,0,.1,t).rotation.z = .7;
    for(const s of [1,-1]) for(const x of [1.8,-1.5]) beam([x,1,s*.7],[x*1.35,.02,s*2.1],.012,c.steel,g,4); }
  unfold([camo,camoS],6.8);
}});
})();
