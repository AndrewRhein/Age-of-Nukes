// Lun class ekranoplan: 73.8 m long, 44 m span, 19.2 m high. Nose +X, up +Y, right +Z, metres, keel y = 0. s = metres aft of the nose tip.
// Launch tube mouth centres are listed beside the tubes.
registerVehicle({ id:'ru-ekranoplan', name:'Lun ekranoplan', nation:'Russia', role:'Missile-armed ground-effect ship', naval:true, draft:.9, build(K){
const XN = 36.9;
const X = s => XN - s, PETALS = 12;
const {THREE, add, box, cyl, group, paint, M, mats, root} = K;
const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z), lerp = (a,b,t) => a + (b-a)*t, cl01 = t => Math.min(1, Math.max(0, t));
const team = mats.team, lamp = mats.lamp;

// ---------------- maths and surface helpers ----------------
function pchip(pts){
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), n = xs.length, d = [], m = [];
  for(let i=0;i<n-1;i++) d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  m[0] = d[0]; m[n-1] = d[n-2];
  for(let i=1;i<n-1;i++){
    if(d[i-1]*d[i] <= 0) m[i] = 0;
    else { const h0 = xs[i]-xs[i-1], h1 = xs[i+1]-xs[i], w1 = 2*h1+h0, w2 = h1+2*h0; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i]); }
  }
  return x => {
    if(x <= xs[0]) return ys[0]; if(x >= xs[n-1]) return ys[n-1];
    let i = 0; while(x > xs[i+1]) i++;
    const h = xs[i+1]-xs[i], t = (x-xs[i])/h, t2 = t*t, t3 = t2*t;
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h*m[i+1];
  };
}
function plin(pts){ return x => { if(x <= pts[0][0]) return pts[0][1]; for(let i=1;i<pts.length;i++) if(x <= pts[i][0]) return lerp(pts[i-1][1], pts[i][1], (x-pts[i-1][0])/(pts[i][0]-pts[i-1][0])); return pts[pts.length-1][1]; }; }
function geom(pos, uv, idx){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// smooth skin through rings of points. hard = ring indices with a crease; normals always face outward (or inward for ducts)
function loft(rings, o={}){
  const Mn = rings[0].length, hard = o.hard||[], closed = o.closed!==false, pos = [], uv = [], idx = [], col = []; let c = 0;
  for(let j=0;j<Mn;j++){ if(hard.includes(j)){ col.push([c,c+1]); c += 2; } else { col.push([c,c]); c++; } }
  const put = p => { pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3); };
  rings.forEach(r => r.forEach((p,j) => { put(p); if(col[j][0]!==col[j][1]) put(p); }));
  const at = i => V3(pos[i*3],pos[i*3+1],pos[i*3+2]);
  const ctr = rings.map(r => r.reduce((a,p) => a.add(p), V3(0,0,0)).multiplyScalar(1/Mn));
  let sgn = 0;
  for(let i=0;i<rings.length-1;i++) for(let j=0;j<(closed?Mn:Mn-1);j++){
    const k = (j+1)%Mn, a = i*c+col[j][1], b = i*c+col[k][0], d = (i+1)*c+col[j][1], e = (i+1)*c+col[k][0];
    idx.push(a,b,d, b,e,d);
    const A = at(a), n = at(b).sub(A).cross(at(d).sub(A)); sgn += n.dot(A.sub(ctr[i]));
  }
  const flip = (sgn < 0) !== !!o.inward; if(flip) for(let i=0;i<idx.length;i+=3){ const t = idx[i]; idx[i] = idx[i+1]; idx[i+1] = t; }
  const cap = (r, cc, dir) => { const b = pos.length/3; r.forEach(put); put(cc); const n = r[1].clone().sub(r[0]).cross(cc.clone().sub(r[0])), f = n.dot(dir) < 0;
    for(let j=0;j<Mn;j++){ const k = (j+1)%Mn; f ? idx.push(b+k,b+j,b+Mn) : idx.push(b+j,b+k,b+Mn); } };
  const L = rings.length-1, s = o.inward ? -1 : 1;
  if(o.cap0) cap(rings[0], ctr[0], ctr[0].clone().sub(ctr[1]).multiplyScalar(s));
  if(o.cap1) cap(rings[L], ctr[L], ctr[L].clone().sub(ctr[L-1]).multiplyScalar(s));
  return geom(pos, uv, idx);
}
const _m4 = new THREE.Matrix4();
function orient(m, P, N, D){ const n = N.clone().normalize(), x = D.clone().sub(n.clone().multiplyScalar(D.dot(n))).normalize(); _m4.makeBasis(x, n, V3(0,0,0).crossVectors(x,n)); m.quaternion.setFromRotationMatrix(_m4); m.position.copy(P); return m; }
// a parametric skin: point function and rough outward direction
function surface(pt, out){ const e = 2e-3;
  return { pt, nrm(a,b){ const da = pt(a+e,b).sub(pt(a-e,b)), db = pt(a,b+e).sub(pt(a,b-e)), n = da.cross(db).normalize(); if(n.dot(out(a,b)) < 0) n.negate(); return n; } }; }
function stick(geo, mat, S, a, b, lift=0, D=null){ const N = S.nrm(a,b); return orient(add(geo,mat), S.pt(a,b).addScaledVector(N,lift), N, D || S.pt(a-0.05,b).sub(S.pt(a,b))); }
// flat ribbon lying on a skin along a parameter polyline (panel joints, stripes): one mesh for the whole run
function line(S, P, mat=seamM, w=0.015, lift=0.011, step=0.22){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<P.length-1;i++){
    const A = S.pt(...P[i]), B = S.pt(...P[i+1]), n = Math.max(1, Math.ceil(A.distanceTo(B)/step)), b0 = pos.length/3;
    for(let j=0;j<=n;j++){ const t = j/n, q = [lerp(P[i][0],P[i+1][0],t), lerp(P[i][1],P[i+1][1],t)], p = S.pt(...q), N = S.nrm(...q);
      const d = 0.02, D = S.pt(lerp(P[i][0],P[i+1][0],t+d), lerp(P[i][1],P[i+1][1],t+d)).sub(S.pt(lerp(P[i][0],P[i+1][0],t-d), lerp(P[i][1],P[i+1][1],t-d))).normalize();
      const T = V3(0,0,0).crossVectors(N,D).normalize(), ex = j===0 ? -w*0.45 : j===n ? w*0.45 : 0; p.addScaledVector(N,lift).addScaledVector(D,ex);
      [1,-1].forEach(k => { pos.push(p.x+T.x*k*w/2, p.y+T.y*k*w/2, p.z+T.z*k*w/2); uv.push(p.x*0.5, p.y*0.5+p.z*0.3); });
      if(j<n){ const a = b0+j*2; idx.push(a,a+2,a+1, a+1,a+2,a+3); } }
  }
  const g = geom(pos,uv,idx); fixUp(g, S, P); return add(g, mat);
}
function fixUp(g, S, P){ const n = g.attributes.normal, N = S.nrm((P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2); let s = 0; const k = Math.min(n.count, 6); for(let i=0;i<k;i++) s += n.getX(i)*N.x+n.getY(i)*N.y+n.getZ(i)*N.z;
  if(s < 0){ const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i] = ix[i+1]; ix[i+1] = t; } g.computeVertexNormals(); } }
// conforming skin patch between four parameter corners
function patch(S, q, mat, lift=0.008, na=8, nb=9, pw=1){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=na;i++) for(let j=0;j<=nb;j++){ const u = Math.pow(i/na,pw), v = j/nb, a = lerp(lerp(q[0][0],q[1][0],u), lerp(q[3][0],q[2][0],u), v), b = lerp(lerp(q[0][1],q[1][1],u), lerp(q[3][1],q[2][1],u), v);
    const p = S.pt(a,b).addScaledVector(S.nrm(a,b),lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3);
    if(i<na && j<nb){ const k = i*(nb+1)+j; idx.push(k,k+nb+1,k+1, k+1,k+nb+1,k+nb+2); } }
  const g = geom(pos,uv,idx); fixUp(g, S, [q[0],q[2]]); return add(g, mat);
}
const rectQ = (a0,b0,a1,b1) => [[a0,b0],[a1,b0],[a1,b1],[a0,b1]];
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.009){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.011), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }
const stations = (a,b,st) => { const n = Math.max(1,Math.round((b-a)/st)); return Array.from({length:n+1}, (_,i) => a+(b-a)*i/n); };
function wick(W, b, L=0.3){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.012, gapM, 5); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// tube with elliptical section: list of [s, y, z, half width, half height, exponent]
function pod(T, mat, sd=1, seg=28, caps=true){ const c = [1,2,3,4,5].map(k => pchip(T.map(r => [r[0], r[k]===undefined?2:r[k]]))), pt = (s,a) => { const e = 2/c[4](s), C = Math.cos(a), S = Math.sin(a); return V3(X(s), c[0](s)+c[3](s)*Math.sign(C)*Math.pow(Math.abs(C),e), sd*(c[1](s)+c[2](s)*Math.sign(S)*Math.pow(Math.abs(S),e))); };
  const st = stations(T[0][0], T[T.length-1][0], 0.2); const m = add(loft(st.map(s => Array.from({length:seg},(_,i) => pt(s,2*PI*i/seg))), {cap0:caps, cap1:caps}), mat);
  const S = surface(pt, (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); S.mesh = m; return S; }
// everything built by f becomes one mesh per paint (rows of tiny parts, stores, tailplanes)
function pack(f, name, part){
  const n = root.children.length; f(); const kids = root.children.slice(n), by = new Map();
  const walk = o => { if(o.isMesh){ if(!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } o.children.forEach(walk); };
  kids.forEach(o => { o.updateMatrixWorld(true); walk(o); }); kids.forEach(o => root.remove(o)); const out = [];
  by.forEach((L, mat) => { const P = [], N = [], U = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
    L.forEach(m => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv; nm.getNormalMatrix(m.matrixWorld);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld); P.push(v.x,v.y,v.z); v.fromBufferAttribute(q,i).applyMatrix3(nm).normalize(); N.push(v.x,v.y,v.z); u ? U.push(u.getX(i),u.getY(i)) : U.push(0,0); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2));
    const m = add(g, mat); m.name = name||''; if(part) m.userData.part = part; out.push(m); });
  return out;
}
function tag(f, part){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.userData.part = part; if(!m.name) m.name = part; }); }
const tL = [0,0.004,0.012,0.025,0.045,0.07,0.1,0.14,0.18,0.23,0.28,0.4,0.52,0.6,0.68,0.76,0.84,0.92,1], foil = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t)) + 0.05*t;
function lifting(o){
  const le = plin(o.le), te = plin(o.te), T = plin(o.th), B = o.B.clone().normalize(), C = o.C.clone().normalize(), b0 = o.le[0][0], b1 = o.le[o.le.length-1][0];
  const pt = (t,b,k) => { const p = o.O.clone().addScaledVector(B,b).addScaledVector(C, k*T(b)*0.5*foil(t)); p.x -= lerp(le(b),te(b),t); return p; };
  const bs = new Set(o.le.concat(o.te,o.th).map(p => p[0]).filter(b => b>=b0 && b<=b1)); for(let i=0;i<=(o.n||8);i++) bs.add(lerp(b0,b1,i/(o.n||8)));
  const list = [...bs].sort((a,b) => a-b).filter((b,i,a) => i===0 || b-a[i-1] > 0.02), n = tL.length;
  const ring = b => { const r = tL.map(t => pt(t,b,1)); for(let i=n-1;i>=1;i--) r.push(pt(tL[i],b,-1)); return r; };
  const W = {pt, le, te, b0, b1, top: surface((t,b) => pt(t,b,1), () => C), bot: surface((t,b) => pt(t,b,-1), () => C.clone().negate()), f: (s,b) => (s-le(b))/(te(b)-le(b)), ch: b => te(b)-le(b)};
  if(o.matB){ // sheets built on a grid so the two paints meet cleanly on the edges
    [[1,o.mat],[-1,o.matB]].forEach(([k,mat]) => { const pos = [], uv = [], idx = []; list.forEach((b,i) => tL.forEach((t,j) => { const p = pt(t,b,k); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5+p.z*0.3); if(i<list.length-1 && j<n-1){ const a = i*n+j; idx.push(a,a+n,a+1, a+1,a+n,a+n+1); } }));
      const g = geom(pos,uv,idx); fixUp(g, k>0?W.top:W.bot, [[0.3,list[0]],[0.3,list[1]]]); add(g,mat).name = o.name; });
    add(loft([list[list.length-1]-0.001,list[list.length-1]].map(ring), {cap1:true}), o.mat).name = o.name;
  } else add(loft(list.map(ring), {hard:[n-1,n], cap0:true, cap1:true}), o.mat||skin).name = o.name||'surface';
  return W;
}
const arc = (a0,a1,n=16) => Array.from({length:n+1}, (_,i) => lerp(a0,a1,i/n));
const hoop = (S, s, a0, a1, mat, w, lift) => line(S, arc(a0,a1,24).map(a => [s,a]), mat, w, lift, 0.5);
const len = (S, s0, s1, a, mat, w, lift) => line(S, stations(s0,s1,1.2).map(s => [s,a]), mat, w, lift, 0.6);
function door(S, s0, s1, a0, a1, mat, w=0.035, seam=seamM){ const q = [...arc(a0,a1,6).map(a => [s0,a]), ...arc(a1,a0,6).map(a => [s1,a])]; if(mat) patch(S, rectQ(s0,a0,s1,a1), mat, 0.012, 4, 8); loop(S, q, seam, w); }
const span = (W, S, t, b0, b1, mat=seamM, w=0.035) => line(S, stations(b0,b1,2.4).map(b => [typeof t === 'function' ? t(b) : t, b]), mat, w, 0.016, 1.2);
const chord = (S, b, t0, t1, mat=seamM, w=0.03) => line(S, stations(t0,t1,0.08).map(t => [t,b]), mat, w, 0.016, 0.8);
const SEG = {8:[[0,0],[1,0],[1,2],[0,2],[0,0],[0,1],[1,1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }
const smax = (a,b,k) => { const h = Math.max(k-Math.abs(a-b),0)/k; return Math.max(a,b)+h*h*k/4; };

// ---------------- paint: naval grey, lighter above, dark planing bottom ----------------
const S_ = (o={}) => Object.assign({flatShading:false}, o), smooth = S_();
const seamM = M(0x3c4549, S_({roughness:0.85})), seamB = M(0x3a4246, S_({roughness:0.85})), gapM = M(0x24292c, S_({roughness:0.9})), fastM = M(0x7f8688, smooth);
const skin = paint(0x616c73, S_({roughness:0.62})), skinL = paint(0x6d787e, S_({roughness:0.6})), skinD = paint(0x525c62, S_({roughness:0.65})), belly = paint(0x465056, S_({roughness:0.65})), bellyD = paint(0x3d464c, S_({roughness:0.65})), diel = paint(0x8a8d87, S_({roughness:0.6})), walk = paint(0x474f53, S_({roughness:0.9})), red = paint(0x56322a, S_({roughness:0.8}));
const glassM = M(0x191f25, S_({roughness:0.16, metalness:0.45})), frameM = paint(0x525c62, smooth), white = M(0xb2b5b4, S_({roughness:0.5})), whiteD = M(0x858a8c, S_({roughness:0.55})), chrome = M(0x9da1a2, S_({roughness:0.3, metalness:0.6})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x15171a, S_({roughness:0.95})), ductM = M(0x5a5f62, S_({roughness:0.85}));
const nozM = M(0x5a5854, S_({roughness:0.45, metalness:0.55})), nozL = M(0x6b6864, S_({roughness:0.4, metalness:0.55})), nozD = M(0x24211e, S_({roughness:0.85})), burnt = M(0x47433f, S_({roughness:0.6, metalness:0.4}));
const redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function beacon(S, s, a){ stick(cyl(0.12,0.15,0.05,14), skinD, S, s, a, 0.02); stick(new THREE.SphereGeometry(0.1,12,6,0,PI*2,0,PI/2), redL, S, s, a, 0.04); }
function blister(S, s, a, L, w, h, mat){ stick(new THREE.SphereGeometry(1,16,10), mat, S, s, a, 0, V3(-1,0,0)).scale.set(L/2,h,w/2); }
function whip(S, s, a, h=0.8){ const p = S.pt(s,a), n = S.nrm(s,a); stick(cyl(0.05,0.07,0.06,10), skinD, S, s, a, 0.02); rod(p, p.clone().addScaledVector(n,h).add(V3(-h*0.5,0,0)), 0.02, steel, 6, 0.008); }
function dispenser(S, s, a, nx, nz, mat){ pack(() => { const p = 0.13; stick(box(nx*p+0.12,0.1,nz*p+0.1,0.02), mat, S, s, a, 0.03); const N = S.nrm(s,a), P = S.pt(s,a).addScaledVector(N,0.085), T = V3(1,0,0).addScaledVector(N,-N.x).normalize(), Bn = V3(0,0,0).crossVectors(T,N);
  for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) orient(add(cyl(0.045,0.045,0.02,8), darkM), P.clone().addScaledVector(T,(i-(nx-1)/2)*p).addScaledVector(Bn,(j-(nz-1)/2)*p), N, T); }, 'dispenser'); }
function nozzle(s0, s1, y, z, r0, r1){
  const n = PETALS, seg = n*4, L = s1-s0, rr = t => r0 + (r1-r0)*Math.pow(t,1.5) + 0.02*Math.sin(t*PI);
  const mk = (f, tooth) => t => Array.from({length:seg}, (_,i) => { const a = 2*PI*i/seg, k = (i%4)/4, tr = Math.abs(k-0.5)*2, r = f(t) + (tooth ? 0.009*(1-tr) : 0), sx = s0 + L*t + (t>0.97 ? -0.012*tr : 0); return V3(X(sx), y+r*Math.cos(a), z+r*Math.sin(a)); });
  const out = mk(rr, true), inn = mk(t => rr(t)-0.022-0.05*(1-t), false);
  add(loft([0,0.12,0.13,0.25,0.38,0.5,0.62,0.74,0.86,0.98].map(out)), nozM).name = 'nozzle';
  add(loft([out(0.98), inn(0.98)], {inward:false}), nozL);
  add(loft([0.98,0.7,0.4,0.1].map(inn), {inward:true}), nozD);
  for(let i=0;i<n;i++){ const a = 2*PI*(i)/n, D = V3(0,Math.cos(a),Math.sin(a)), P = t => V3(X(s0+L*t),y,z).addScaledVector(D, rr(t)+0.005);
    [[0.14,0.36],[0.36,0.6],[0.6,0.93]].forEach(([a0,a1]) => { const A = P(a0), E = P(a1), m = add(box(A.distanceTo(E)+0.01,0.012,0.014,0), nozD); orient(m, A.clone().add(E).multiplyScalar(0.5), D, E.clone().sub(A)); });
    const a2 = 2*PI*(i+0.5)/n, D2 = V3(0,Math.cos(a2),Math.sin(a2)), A = V3(X(s0+L*0.16),y,z).addScaledVector(D2, rr(0.16)+0.004), E = V3(X(s0+L*0.8),y,z).addScaledVector(D2, rr(0.8)+0.004), m = add(box(A.distanceTo(E),0.012,0.02,0), nozL); orient(m, A.clone().add(E).multiplyScalar(0.5), D2, E.clone().sub(A)); }
  const xt = s0 - 0.35, ax = (g, mat, s) => { const m = add(g, mat, X(s), y, z); m.rotation.z = PI/2; return m; };
  ax(lathe([[r0-0.04,-0.45],[r0-0.09,0.3]].map(p => p), 32), nozD, xt+0.3).material = nozD;
  ax(cyl(r0-0.06,r0-0.06,0.03,28), burnt, xt); ax(cyl(0.16,0.03,0.4,18), burnt, xt+0.2);
  [0.2,0.32].forEach(r => { const t = add(new THREE.TorusGeometry(r,0.016,6,28), nozD, X(xt+0.05), y, z); t.rotation.y = PI/2; });
  for(let i=0;i<12;i++){ const a = 2*PI*i/12, D = V3(0,Math.cos(a),Math.sin(a)), c = V3(X(xt+0.04),y,z); rod(c.clone().addScaledVector(D,0.12), c.clone().addScaledVector(D,r0-0.08), 0.011, nozD, 5); }
  const ring = add(new THREE.TorusGeometry(r0+0.002,0.016,8,40), nozL, X(s0+0.02), y, z); ring.rotation.y = PI/2;
}
function wheel(x, R, z, W, sd, bolts){ pack(() => {
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=5;i++){ const a = -PI/2+PI/2*i/5; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=5;i++){ const a = PI/2*i/5; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,30), tyreM, x, R, z); t.rotation.x = PI/2; [-0.26,-0.09,0.09,0.26].forEach(k => add(new THREE.TorusGeometry(R-0.006,0.011,5,30), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.95],[0,e]],20), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.02,0.02,0.03,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.02,8), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.46); h.rotation.x = PI/2; } }, 'wheel'); }
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.9,r*0.9,0.18,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
const pw = (v,p) => Math.sign(v)*Math.pow(Math.abs(v),p);

const HP = PI/2, SD = [1,-1], ell = (a,b) => stations(a,b,.9);

// ================= HULL: flying-boat body, hard chine, one step =================
const RAW = [[0,4.0,3.7,.05],[.25,4.45,3.2,.5],[.8,4.95,2.7,.95],[1.8,5.5,2.1,1.45],[3.2,6.15,1.5,1.95],[4.6,6.95,1.1,2.35],[6.0,7.75,.8,2.6],[8,8.1,.52,2.8],[11,8.1,.3,2.95],[16,8.0,.14,3.0],[24,7.95,.04,3.0],[33,7.9,0,3.0],[36,7.85,0,3.0],[36.6,7.85,.55,3.0],[42,7.75,.75,2.9],[48,7.6,1.25,2.7],[54,7.45,2.0,2.4],[60,7.25,2.95,2.0],[66,7.0,4.0,1.45],[70.5,6.75,4.8,.95],[73,6.5,5.4,.5],[73.8,6.25,5.8,.12]];
const F = { top:pchip(RAW.map(r=>[r[0],r[1]])), bot:pchip(RAW.map(r=>[r[0],r[2]])), hw:pchip(RAW.map(r=>[r[0],r[3]])) }, cyF = s => lerp(F.bot(s),F.top(s),.42);
const FU = SD.map(sd => surface((s,a) => { const c = Math.cos(a), p = 2/(c>0?2.7:1.75), y = cyF(s); return V3(X(s), y+(c>0 ? pw(c,p)*(F.top(s)-y) : pw(c,p)*(y-F.bot(s))), F.hw(s)*pw(Math.sin(a),2/3)*sd); }, (s,a) => V3(.02,Math.cos(a),Math.sin(a)*sd))), FS = FU[0];
const fst = [0,.06,.15,.25,.45,.8,1.2].concat(stations(1.8,35.4,.8),[36,36.3,36.6],stations(37.4,72.6,.8),[73.2,73.6,73.8]), WLa = 2.0;
add(loft(fst.map(s => arc(-WLa,WLa,48).map(a => FS.pt(s,a))), {closed:false}), skin).name = 'hull'; add(loft(fst.map(s => arc(WLa,PI*2-WLa,30).map(a => FS.pt(s,a))), {closed:false}), red).name = 'hull';
add(loft(arc(0,1.5,9).map(s => arc(0,PI*2,44).slice(0,-1).map(t => FS.pt(s,t).addScaledVector(V3(0,Math.cos(t),Math.sin(t)),.015)))), diel).name = 'radome';
pack(() => { [1.55,3.4,7.2,9.4,13.6,16.2,18.8,21.4,24,26.6,29.2,31.8,34.4,37.2,40,42.8,45.6,48.4,51.2,54,56.8,59.6,62.4,65.2,68,70.4,72.4].forEach((s,k) => { hoop(FS, s, -WLa+.05, WLa-.05, k%3?seamB:gapM, k%3?.05:.07, .014); });
  [.62,1.05,1.42,1.72].forEach(a => SD.forEach(k => len(FS, 7.4, 71, k*a, seamB, .045, .014))); SD.forEach(k => { len(FS, 1.6, 72.5, k*WLa, bellyD, .14, .02); rivets(FS, [9.6,k*1.15],[66,k*1.15], 160, .03); }); }, 'hullSeams');
SD.forEach(k => { len(FS, 7.6, 21.8, k*1.24, team, .3, .024); len(FS, 42, 69, k*1.24, team, .3, .024); });
// chine spray rails and a keel strake
SD.forEach((sd,i) => { const p = stations(2.4,35.8,1.2).map(s => FU[i].pt(s,2.2)); for(let j=0;j<p.length-1;j++) rod(p[j],p[j+1],.09,bellyD,6); });
pack(() => { const p = stations(4,35.8,1.6).map(s => V3(X(s),F.bot(s)+.02,0)); for(let j=0;j<p.length-1;j++) rod(p[j],p[j+1],.07,red,6); }, 'keel');

// ================= FLIGHT DECK: framed windows round the brow, hatches, walkway =================
SD.forEach((sd,i) => { const S = FU[i]; [[.05,.34],[.4,.7]].forEach(([a,b]) => { patch(S, rectQ(4.35,a,5.45,b), frameM, .03, 6, 8); patch(S, rectQ(4.47,a+.025,5.34,b-.025), glassM, .05, 6, 8); }); [[5.1,5.95],[6.1,6.9]].forEach(([a,b]) => { patch(S, rectQ(a,.84,b,1.08), frameM, .03, 5, 5); patch(S, rectQ(a+.08,.865,b-.08,1.055), glassM, .05, 5, 5); });
  pack(() => [13.2,15.4,17.6,45,47.4,49.8,52.2].forEach(s => { stick(cyl(.3,.3,.03,16), frameM, S, s, 1.34, .01); stick(cyl(.22,.22,.04,16), glassM, S, s, 1.34, .02); }), 'ports');
  door(S, 9.9, 10.9, 1.08, 1.56, skinD, .05, gapM); door(S, 55.2, 56.2, 1.05, 1.6, skinD, .05, gapM); [[27,29],[31,33],[39,41]].forEach(([a,b]) => door(S, a, b, 1.05, 1.4, skinD, .04, seamB)); [[19,1.5],[43.6,1.5],[59,1.45]].forEach(([s,a]) => vent(S, s, a, 1.0, .5, 7)); });
patch(FS, rectQ(7.0,-.22,8.6,.22), team, .03); patch(FS, rectQ(56.2,-.2,58.2,.2), team, .03);
pack(() => { len(FS, 13, 17, .34, walk, .5, .02); len(FS, 13, 17, -.34, walk, .5, .02); len(FS, 53, 56, 0, walk, .9, .02); }, 'walk');
pack(() => { [14.6,54.4].forEach(s => { stick(cyl(.45,.5,.12,20), skinD, FS, s, 0, .05); stick(cyl(.38,.38,.08,20), skinL, FS, s, 0, .13); }); }, 'hatches');
// navigation radar on a short mast, aerials, beacon
pack(() => { const p = V3(X(7.6),F.top(7.6),1.2); rod(p.clone().add(V3(0,-.3,0)), p.clone().add(V3(0,1.1,0)), .12, skinD, 12); add(box(.28,.22,1.7,.04), white, p.x, p.y+1.2, p.z); const q = V3(X(7.3),F.top(7.3),-1.2); add(cyl(.5,.55,.4,20), skinD, q.x,q.y+.1,q.z); const d = add(new THREE.SphereGeometry(.52,20,12), diel, q.x,q.y+.45,q.z); }, 'radar');
whip(FS, 12.6, .5, 2.4); whip(FS, 12.6, -.5, 2.4); whip(FS, 52.6, .4, 2.0); beacon(FS, 16.9, 0); beacon(FS, 51.2, 0); [11.6,17.8,59.5].forEach(s => blade(FS, s, 0, .7, .9));

// ================= CANARD PYLON WITH EIGHT TURBOFANS =================
const ES = 9.6, EY = 7.35, EZ = [4.05,5.95,7.85,9.75];
SD.forEach(sd => { const W = lifting({ name:'pylon', mat:skin, matB:skinD, O:V3(XN,EY-.15,0), B:V3(0,0,sd), C:V3(0,1,0), n:5, le:[[1.6,10.4],[10.4,11.0]], te:[[1.6,15.2],[10.4,14.6]], th:[[1.6,1.15],[10.4,.8]] });
  [.3,.72].forEach(t => span(W, W.top, t, 2.9, 10.2, gapM, .05));
  EZ.forEach((z0,i) => { const z = sd*z0, g = [[0,.7],[-.06,.76],[.04,.84],[.5,.9],[1.6,.93],[3.0,.9],[4.4,.76],[5.0,.66]].map(([s,r]) => [r,s]), ax = (geo,mat,s,rr=1) => { const m = add(geo,mat,X(s),EY,z); m.rotation.z = HP; return m; };
    ax(lathe(g,30), i%2?skinL:skin, ES).name = 'engine'; ax(lathe([[.68,1.0],[.66,.3],[.7,0]],30), ductM, ES); 
    pack(() => { ax(cyl(.67,.67,.03,28), darkM, ES+.95); ax(cyl(.04,.2,.5,16), whiteD, ES+.75); for(let k=0;k<18;k++){ const a = k*PI/9, m = add(box(.05,.46,.1,0), steel, X(ES+.85), EY+Math.cos(a)*.42, z+Math.sin(a)*.42); m.rotation.x = a; m.rotation.order = 'XYZ'; } }, 'fan');
    // exhaust: burnt pipe, inner cone, turned down over the wing
    pack(() => { const e = group(X(ES+5.0),EY,z); e.rotation.z = .16; const ex = (geo,mat,x) => { const m = add(geo,mat,x,0,0,e); m.rotation.z = HP; }; ex(lathe([[.66,-.1],[.62,.5],[.56,1.15],[.53,1.15],[.55,.4],[.5,0]],28), burnt, 0); ex(cyl(.52,.52,.03,24), nozD, -.35); ex(cyl(.3,.02,.9,16), nozM, -.75); [.25,.7].forEach(k => ex(new THREE.TorusGeometry(.62-k*.05,.02,6,28), nozL, -k)); }, 'exhaust');
    pack(() => { [.55,1.5,2.7,3.9].forEach(s => { const r = pchip([[0,.76],[.5,.9],[1.6,.93],[3.0,.9],[4.4,.76],[5,.66]])(s), t = add(new THREE.TorusGeometry(r+.002,.014,6,32), gapM, X(ES+s), EY, z); t.rotation.y = HP; }); [-1,1].forEach(k => add(box(1.05,.03,.4,.01), skinD, X(ES+2.1), EY+.905, z+k*.0)); [.5,-.5].forEach(k => { const b = add(box(1.1,.04,.04,0), gapM, X(ES+2.1), EY+.8, z+k); }); }, 'cowl');
  });
  const P = pod([[10.6,EY-.15,10.75,.02,.02],[11.3,EY-.15,10.75,.22,.3],[13,EY-.15,10.75,.26,.36],[14.8,EY-.15,10.75,.03,.05]], skinD, sd, 18); });

// ================= WINGS: broad, stubby, low, with flaps and end plates =================
const WY = 3.5, WB = SD.map(sd => { const W = lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,WY,0), B:V3(0,.012,sd).normalize(), C:V3(0,1,-.012*sd), n:9, le:[[1.8,23.4],[21.6,28.2]], te:[[1.8,43.4],[21.6,39.6]], th:[[1.8,2.5],[21.6,1.25]] });
  pack(() => { span(W, W.top, .76, 3.3, 21.3, gapM, .1); span(W, W.top, .12, 3.3, 21.3, gapM, .06); [.3,.45,.6].forEach(t => span(W, W.top, t, 3.3, 21.3, seamB, .05)); [6.2,9.2,12.2,15.2,18.2].forEach(b => { chord(W.top, b, .76, .99, gapM, .1); chord(W.top, b, .05, .74, seamB, .045); chord(W.top, b+1.5, .14, .74, seamB, .04); });
    [4.7,7.7,10.7,13.7,16.7,19.7].forEach(b => { const p = W.pt(.74,b,1), q = W.pt(.98,b,1); const m = rod(p.clone().add(V3(0,.05,0)),q.clone().add(V3(0,.12,0)),.12,skinD,8,.05); }); rivets(W.top, [.72,3.6],[.72,21], 70, .035); rivets(W.top, [.16,3.6],[.16,21], 70, .035); }, 'wingSeams');
  line(W.top, [[.03,19.4],[.75,19.4]], team, .55, .03); door(W.top, .33, .43, 5.0, 6.6, skinD, .05, gapM); door(W.top, .48, .58, 11, 12.8, skinD, .05, gapM);
  // end plate: deep float with a rounded nose and its own planing edge
  { const z = sd*21.75, pt = [[26.6,3.4],[27.6,4.55],[29.4,5.0],[40.6,5.0],[41.8,4.2],[41.6,1.6],[39.5,.55],[30,.3],[27.6,1.1]], g = new THREE.ExtrudeGeometry(new THREE.Shape(pt.map(([s,y]) => new THREE.Vector2(X(s),y))), {depth:.42,bevelEnabled:true,bevelThickness:.09,bevelSize:.09,bevelSegments:2}); g.translate(0,0,-.21); add(g, skin, 0,0,z).name = 'endPlate';
    const o = z+sd*.3; add(box(12.6,.7,.62,.12), red, X(34.4), .78, z); add(box(13.4,.12,.03,0), team, X(34.6), 4.55, o+sd*.005); pack(() => { [29.6,32.2,34.8,37.4,40].forEach(s => add(box(.05,4.0,.03,0), seamB, X(s), 2.9, o)); [1.9,3.4].forEach(y => add(box(13.2,.05,.03,0), seamB, X(34.6), y, o)); }, 'plateSeams'); add(box(.5,.2,.14,.04), sd>0?grnL:redL, X(27.9), 4.5, o); }
  return W; });
// wing root fillets
SD.forEach(sd => pod([[22.2,WY,2.6,.05,.05],[24,WY+.1,2.7,.7,1.2],[30,WY+.15,2.8,.95,1.65],[37,WY+.1,2.8,.85,1.45],[42,WY,2.6,.5,.8],[45,WY,2.5,.05,.05]], skin, sd, 24));

// ================= MISSILE TUBES: three pairs, front ends raised =================
// mouth centres, metres from the model origin (keel y = 0): x 21.6 / 9.0 / -3.6, y about 11.6 / 11.5 / 11.2, z +-1.16
const TA = .27, TL = 10.6, TS = [[25.6,'a'],[38.2,'b'],[50.8,'c']];
TS.forEach(([s0]) => { const y0 = F.top(s0)-.1, L = TL;
  // saddle: stepped fairing under the raised front ends
  extr([[s0-.6,y0-.4],[s0+.2,y0+.55],[s0-7.6,y0+2.55],[s0-8.6,y0+2.55],[s0-9.4,y0-.4]], 2.7, skinD); pack(() => { SD.forEach(k => { [2,4,6,8].forEach(d => add(box(.08,.3+d*.24,.06,0), skin, X(s0-d), y0+.1+d*.11, k*1.37)); door2(X(s0-7.4), y0+1.0, k*1.38); }); }, 'saddle');
  SD.forEach(sd => { const g = group(X(s0), y0+1.0, sd*1.16); g.rotation.z = TA; const u = (geo,mat,x,y=0,z=0) => add(geo,mat,x,y,z,g), t = (r,x,mat,w=.09) => { const m = u(new THREE.CylinderGeometry(r,r,w,28),mat,x); m.rotation.z = HP; };
    const c = u(new THREE.CylinderGeometry(.95,.95,L,28),skinL,L/2-.4); c.rotation.z = HP; c.name = 'tube';
    [-.35,1.6,3.4,5.2,7.0,8.8,9.95].forEach((x,i) => t(i===0||i===6?1.06:1.0,x,i===0||i===6?skinD:skin,i===0||i===6?.3:.12)); u(box(L-1,.14,.3,.03),skin,L/2-.4,.97); u(box(L-1.4,.16,.16,.03),skinD,L/2-.4,.2,sd*.97);
    // domed lid with hinge, clamps, rear blast cover
    const d = u(new THREE.SphereGeometry(1.0,26,10,0,PI*2,0,HP),diel,L-.42); d.rotation.z = -HP; d.scale.set(1,.42,1); const e = u(new THREE.SphereGeometry(.98,26,8,0,PI*2,0,HP),skinD,-.48); e.rotation.z = HP; e.scale.set(1,.3,1);
    for(let i=0;i<10;i++){ const a = i*PI/5; const b = u(box(.34,.1,.16,.02),steel,L-.6,Math.cos(a)*1.07,Math.sin(a)*1.07); b.rotation.x = a; } u(box(.6,.26,.5,.05),skinD,L-.5,1.1,0); 
    [1.2,4.6,8.0].forEach(x => { const m = u(box(.4,.5,1.5,.05),skinD,x,-.9,0); }); });
  pack(() => { SD.forEach(k => { const a = V3(X(s0+.6),y0+.05,k*2.3); for(let i=0;i<8;i++) rod(V3(X(s0-i*1.2),F.top(s0-i*1.2)-.5,k*2.45),V3(X(s0-i*1.2),F.top(s0-i*1.2)+.65,k*2.45),.03,steel,5); rod(V3(X(s0),F.top(s0)+.62,k*2.45),V3(X(s0-8.4),F.top(s0-8.4)+.62,k*2.45),.03,steel,5); }); }, 'rails'); });
function extr(p, d, mat){ const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([s,y]) => new THREE.Vector2(X(s),y))), {depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); return add(g, mat); }
function door2(x,y,z){ add(box(.8,1.3,.05,0), gapM, x,y,z); add(box(.72,1.22,.08,.01), skin, x,y,z); add(box(.06,.3,.12,0), steel, x+.24,y,z); }

// ================= TAIL: tall swept fin, wide T-tailplane, radomes, gun turrets =================
const FO = {O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1)}, FIN = lifting({ name:'fin', mat:skin, ...FO, n:9, le:[[6.2,53.6],[7.4,56.0],[17.6,64.2],[18.6,65.2],[19.2,66.6]], te:[[6.2,71.6],[17.6,73.2],[18.6,73.2],[19.2,72.6]], th:[[6.2,2.0],[17.6,1.15],[19.2,.4]] });
pack(() => { [FIN.top,FIN.bot].forEach(S => { line(S, stations(7.6,17,1).map(b => [.7,b]), gapM, .1, .02, 1); [.2,.45].forEach(t => line(S, stations(7.6,17,1).map(b => [t,b]), seamB, .05, .02, 1)); [9,10.8,12.6,14.4,16.2].forEach(b => chord(S, b, .05, .97, seamB, .05)); chord(S, 12.6, .7, .99, gapM, .1); }); }, 'finSeams');
[FIN.top,FIN.bot].forEach(S => line(S, [[.08,15.3],[.68,15.3]], team, .6, .03));
SD.forEach(sd => { const W = lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN,17.3,0), B:V3(0,.13,sd).normalize(), C:V3(0,1,-.13*sd).normalize(), n:7, le:[[.1,62.6],[14,68.6]], te:[[.1,73.4],[14,73.6]], th:[[.1,1.1],[14,.45]] });
  pack(() => { span(W, W.top, .68, .9, 13.6, gapM, .09); [.15,.42].forEach(t => span(W, W.top, t, .9, 13.6, seamB, .05)); [3.4,6,8.6,11.2].forEach(b => { chord(W.top, b, .68, .98, gapM, .09); chord(W.top, b, .05, .66, seamB, .045); }); }, 'tailSeams'); wick(W, 13.6, .7); });
{ const P = pod([[60.4,17.4,0,.02,.02],[61.2,17.4,0,.5,.55],[63,17.4,0,.85,.9],[67,17.4,0,.95,.9],[71,17.4,0,.7,.65],[74.0-.4,17.4,0,.1,.1]], skin, 1, 26); add(loft([60.42,60.8,61.2,61.9].map(s => arc(0,PI*2,26).slice(0,-1).map(a => P.pt(s,a).addScaledVector(V3(0,Math.cos(a),Math.sin(a)),.02)))), diel); [63.4,66,68.6].forEach(s => hoop(P, s, 0, PI*2, seamB, .05)); }
// twin 23 mm turrets: one under the first tubes looking ahead, one in the tail
const turret = (s,y,dir) => pack(() => { const x = X(s), b = add(new THREE.SphereGeometry(.85,22,12,0,PI*2,0,HP), skinD, x, y, 0); add(cyl(.95,1.05,.3,24), skin, x, y-.1, 0); SD.forEach(k => { rod(V3(x+dir*.6,y+.35,k*.2), V3(x+dir*2.1,y+.5,k*.2), .06, steel, 10); add(box(.5,.3,.18,.03), steel, x+dir*.7, y+.36, k*.2); }); add(box(.4,.24,.36,.04), glassM, x+dir*.45, y+.62, 0); }, 'turret');
turret(18.6, F.top(18.6)+.02, 1); { const g = V3(X(72.9),6.2,0); pack(() => { add(new THREE.SphereGeometry(.62,20,12), skinD, X(73.0), 6.2, 0); SD.forEach(k => rod(V3(X(73.2),6.2,k*.18),V3(X(73.75),6.2,k*.18),.055,steel,8)); }, 'tailgun'); }
// deck fittings along the back, mooring cleats
pack(() => { SD.forEach(k => [3.2,12.4,54,62].forEach(s => { const p = FS.pt(s,k*.95); add(box(.6,.12,.18,.03), steel, p.x,p.y+.12,p.z); [-.2,.2].forEach(d => add(cyl(.06,.08,.3,8), steel, p.x+d,p.y+.02,p.z)); })); }, 'cleats');
}});
