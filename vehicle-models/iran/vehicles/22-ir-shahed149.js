// Shahed-149: 10.5 m long, 21 m span, about 3.7 m high on its wheels. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose.
// PROPELLER: group 'propeller', userData.part 'prop', centre (-4.80, 1.93, 0), axis X, radius 1.25, four blades
// WEAPON POINTS: missile noses on three twin racks a side (1.34, 1.35, +-2.35), (1.32, 1.41, +-3.95), (1.30, 1.48, +-5.50), middle (1.32, 1.41, +-3.95). SENSOR BALL centre (3.98, 0.93, 0), radius 0.25
registerVehicle({ id:'ir-shahed149', name:'Shahed-149', nation:'Iran', role:'Large armed long-endurance drone', build(K){
const XN = 5.25, X = s => XN - s;
const {THREE, box, cyl, paint, M, mats} = K, root = K.group(), add = (g, m, x=0, y=0, z=0, p=root) => K.add(g, m, x, y, z, p);
const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z), lerp = (a,b,t) => a + (b-a)*t, cl01 = t => Math.min(1, Math.max(0, t));
const team = mats.team;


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
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.0125, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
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
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// tube with elliptical section: list of [s, y, z, half width, half height, exponent]
function pod(T, mat, sd=1, seg=28, caps=true, list){ const c = [1,2,3,4,5].map(k => pchip(T.map(r => [r[0], r[k]===undefined?2:r[k]]))), pt = (s,a) => { const e = 2/c[4](s), C = Math.cos(a), S = Math.sin(a); return V3(X(s), c[0](s)+c[3](s)*Math.sign(C)*Math.pow(Math.abs(C),e), sd*(c[1](s)+c[2](s)*Math.sign(S)*Math.pow(Math.abs(S),e))); };
  const st = list || stations(T[0][0], T[T.length-1][0], 0.2); const m = add(loft(st.map(s => Array.from({length:seg},(_,i) => pt(s,2*PI*i/seg))), {cap0:caps, cap1:caps}), mat);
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
const SEG = {0:[[0.5,0.7],[0.2,1],[0.5,1.3],[0.8,1],[0.5,0.7]], 1:[[0.6,0],[0.55,1.1],[0.3,2]], 2:[[0.3,0],[0.3,1.2],[0.08,2],[0.22,1.5],[0.5,1.38],[0.78,1.55],[0.88,2]], 3:[[0.2,0],[0.2,1.2],[0,2],[0.12,1.55],[0.3,1.42],[0.46,1.6],[0.48,2],[0.52,1.6],[0.68,1.42],[0.88,1.55],[0.95,2]], 5:[[0.5,2],[0.12,1.1],[0,0.5],[0.2,0.05],[0.5,0.4],[0.8,0.05],[1,0.5],[0.88,1.1],[0.5,2]], 6:[[0.78,1.85],[0.35,2],[0.1,1.6],[0.28,1.2],[0.75,1.28],[0.3,0.75],[0.12,0]], 7:[[0,2],[0.5,0],[1,2]], 8:[[0,0],[0.5,2],[1,0]], 9:[[0.82,1.3],[0.45,1.12],[0.18,1.5],[0.45,2],[0.8,1.7],[0.85,1.1],[0.8,0]]};   // Persian digits
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- paint ----------------
const S_ = (o={}) => Object.assign({flatShading:false}, o), smooth = S_();
const seamM = M(0x565c61, S_({roughness:0.85})), gapM = M(0x34383b, S_({roughness:0.9})), fastM = M(0x50565a, smooth);
const skin = paint(0x92968f, S_({roughness:0.66})), skinD = paint(0x7f837d, S_({roughness:0.68})), skinL = paint(0x9ea29b, S_({roughness:0.62})), diel = paint(0xa8aaa2, S_({roughness:0.6}));
const glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), white = M(0x9aa0a2, S_({roughness:0.5})), whiteD = M(0x858b8e, S_({roughness:0.55})), chrome = M(0xc4c8ca, S_({roughness:0.24, metalness:0.65})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x17191b, S_({roughness:0.95})), bootM = M(0x54595d, S_({roughness:0.8})), propM = M(0x232526, S_({roughness:0.6})), burnt = M(0x3a3733, S_({roughness:0.6, metalness:0.4}));
const ballM = M(0x3f4447, S_({roughness:0.5})), ballD = M(0x2b2f32, S_({roughness:0.6})), redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));
const MW = paint(0x7a7c68, S_({roughness:0.6})), MD = M(0x4a4f45, S_({roughness:0.65})), bombM = paint(0x5d6450, S_({roughness:0.7})), rackM = paint(0x5f656a, S_({roughness:0.66}));
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
const UP = V3(0,1,0), FWD = V3(1,0,0);
function blade(S, a, b, h=0.2, L=0.2){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.62,h],[-L*0.15,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); pack(() => { stick(g, skinD, S, a, b, -0.004, FWD); stick(box(L*1.3,0.012,0.06,0), skinD, S, a, b, 0.004, FWD); [-1,1].forEach(k => stick(cyl(0.008,0.008,0.01,6), gapM, S, a+k*L*0.57, b, 0.012)); }, 'antenna'); }
function finSet(x, y, z, n, a0, r, pts, th, mat){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); for(let i=0;i<n;i++){ const a = a0+2*PI*i/n, g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); g.translate(0,r,-th/2); g.rotateX(a); add(g, mat, x, y, z); } }
// a framed access panel: slightly darker sheet, joint line and a ring of quick-release fasteners
function hatch(S, s0, s1, a0, a1, o={}){ door(S, s0, s1, a0, a1, o.mat||null, 0.013); const n = Math.max(3, Math.round((s1-s0)/0.11)), da = (a1-a0)*0.1, ds = 0.035;
  [a0+da, a1-da].forEach(a => rivets(S, [s0+ds,a], [s1-ds,a], n, 0.0095)); [s0+ds, s1-ds].forEach(s => rivets(S, [s,a0+da*2.2], [s,a1-da*2.2], 2, 0.0095)); }

// ---------------- undercarriage ----------------
function wheel(x, R, z, W, sd, bolts){ pack(() => {
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=5;i++){ const a = -PI/2+PI/2*i/5; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=5;i++){ const a = PI/2*i/5; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,30), tyreM, x, R, z); t.rotation.x = PI/2; [-0.26,-0.09,0.09,0.26].forEach(k => add(new THREE.TorusGeometry(R-0.006,0.011,5,30), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.95],[0,e]],20), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(R*0.07,R*0.07,0.03,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.02,8), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.46); h.rotation.x = PI/2; } }, 'wheel'); }
// scissor link between two points on a leg, elbow pushed out along dx
function scissor(p, q, dx, r, w=0.06){ pack(() => { const m = p.clone().lerp(q,0.5).add(V3(dx,0,0)); [[p,m],[m,q]].forEach(([a,b]) => rod(a,b,r,whiteD,8)); [p,m,q].forEach(v => { const c = add(cyl(r*1.4,r*1.4,w,8), steel); c.position.copy(v); c.rotation.x = PI/2; }); }, 'links'); }
// ---------------- stabilised sensor ball hanging under a skin ----------------
function sensorBall(BX, yb, BY, BR){ const k0 = BR/0.215;
  pack(() => { add(cyl(0.2*k0,0.215*k0,0.09,26), skinD, BX, yb-0.015, 0); add(cyl(0.185*k0,0.185*k0,Math.max(0.05,yb-BY-BR*0.85),26), ballD, BX, (yb+BY+BR*0.85)/2, 0); [1,-1].forEach(k => { add(box(0.17*k0,yb-BY,0.034,0.008), ballM, BX, (yb+BY)/2, k*(BR+0.006)); const c = add(cyl(0.085*k0,0.085*k0,0.045,18), ballM, BX, BY, k*(BR+0.008)); c.rotation.x = PI/2; const d = add(cyl(0.05*k0,0.05*k0,0.056,12), ballD, BX, BY, k*(BR+0.012)); d.rotation.x = PI/2; });
    add(new THREE.SphereGeometry(BR,28,18), ballM, BX, BY, 0); add(new THREE.TorusGeometry(BR,0.006,6,30), ballD, BX, BY, 0); const D = V3(Math.cos(0.3),-Math.sin(0.3),0), u = V3(Math.sin(0.3),Math.cos(0.3),0);
    [[-0.072,0.045,0.068],[0.076,0.06,0.046],[0.078,-0.052,0.04],[-0.06,-0.084,0.034]].forEach(([z,h,r]) => { z *= k0; h *= k0; r *= k0; const e = V3(BX,BY,0).addScaledVector(u,h).add(V3(0,0,z)), d0 = Math.sqrt(BR*BR-h*h-z*z); [[r*1.22,-0.03,0.012,ballD],[r,-0.02,0.016,glassD]].forEach(([q,a,b,m]) => rod(e.clone().addScaledVector(D,d0+a), e.clone().addScaledVector(D,d0+b), q, m, 18)); }); }, 'sensorBall'); }
// ---------------- propeller in its own turning group ----------------
function propeller(PX, PY, R, blades, ax0, spin, st, tipR){ const g = K.group(PX, PY, 0, root); g.name = 'propeller'; g.userData.part = 'prop';
  const L = pack(() => { spin();
    for(let n=0;n<blades;n++){ const ax = ax0+2*PI*n/blades, ring = ([r,w,t,p]) => Array.from({length:12},(_,i) => { const u = 2*PI*i/12, c = Math.cos(u)*w/2, d = Math.sin(u)*t/2; return V3(c*Math.sin(p)+d*Math.cos(p), r, c*Math.cos(p)-d*Math.sin(p)).applyAxisAngle(FWD,ax).add(V3(PX,PY,0)); });
      add(loft(st.map(ring), {cap0:true,cap1:true}), propM); add(loft(tipR.map(ring), {cap0:true,cap1:true}), whiteD); const D = UP.clone().applyAxisAngle(FWD,ax), P = V3(PX,PY,0); rod(P.clone().addScaledVector(D,st[0][0]), P.clone().addScaledVector(D,st[1][0]*1.12), st[1][1]*0.5, steel, 12); } }, 'propeller');
  L.forEach(m => { root.remove(m); m.geometry.translate(-PX,-PY,0); g.add(m); }); return g; }
// ================= FUSELAGE: swollen satellite forehead over the nose, slim body, turboprop at the rear =================
const FT_ = [[0,1.74,0,0.03,0.03],[0.04,1.742,0,0.125,0.12],[0.13,1.76,0,0.225,0.235],[0.28,1.80,0,0.32,0.36],[0.5,1.855,0,0.405,0.49],[0.8,1.94,0,0.485,0.64],[1.2,2.0,0,0.53,0.725],[1.65,2.005,0,0.53,0.715],[2.1,1.95,0,0.49,0.62],[2.6,1.865,0,0.45,0.50],[3.2,1.84,0,0.43,0.455],[4.4,1.84,0,0.425,0.45],[5.8,1.85,0,0.415,0.44],[7.0,1.87,0,0.395,0.42],[8.0,1.895,0,0.36,0.385],[8.8,1.915,0,0.31,0.33],[9.4,1.925,0,0.265,0.28],[9.68,1.93,0,0.24,0.25]].map(r => [...r, 2.45]);
const FS = pod(FT_, skin, 1, 48, true, [0,0.012,0.035,0.07,0.12,0.19,0.27,0.38,0.5,0.66,...stations(0.85,9.68,0.2)]); FS.mesh.name = 'fuselage';
const top = s => FS.pt(s,0).y, bot = s => FS.pt(s,PI).y;
[0.72,2.55,3.4,4.0,6.1,6.9,7.7,8.5,9.25].forEach(s => { hoop(FS, s, 0, 2*PI, seamM, 0.014, 0.009); pack(() => { [-0.055,0.055].forEach(d => rivets(FS, [s+d,0.05], [s+d,2*PI+0.05], 44, 0.0105)); }, 'rivets'); });
hoop(FS, 0.33, 0, 2*PI, seamM, 0.014, 0.009);
patch(FS, rectQ(0.78,-1.12,2.45,1.12), diel, 0.009, 18, 16).name = 'radome'; loop(FS, [...arc(-1.12,1.12,14).map(a => [0.78,a]), ...arc(1.12,-1.12,14).map(a => [2.45,a])], seamM, 0.017);
patch(FS, rectQ(2.75,PI-0.72,3.9,PI+0.72), diel, 0.009, 10, 10).name = 'radar window'; hatch(FS, 2.75, 3.9, PI-0.72, PI+0.72);
[1,-1].forEach(k => { const A = a => k*a;
  patch(FS, rectQ(1.0,A(1.66),3.95,A(1.52)), team, 0.0115, 20, 3).name = 'team stripe'; patch(FS, rectQ(6.2,A(1.66),8.45,A(1.52)), team, 0.0115, 16, 3).name = 'team stripe';
  hatch(FS, 2.7, 3.3, A(0.75), A(1.38), {mat:skinL}); hatch(FS, 3.5, 3.92, A(0.75), A(1.38)); hatch(FS, 1.1, 1.75, A(1.22), A(1.45)); hatch(FS, 1.9, 2.45, A(1.22), A(1.45), {mat:skinD}); hatch(FS, 1.0, 1.7, A(1.8), A(2.25), {mat:skinL}); hatch(FS, 1.85, 2.42, A(1.8), A(2.25)); hatch(FS, 3.5, 3.92, A(1.8), A(2.35));
  hatch(FS, 6.2, 6.8, A(0.6), A(1.35), {mat:skinD}); hatch(FS, 7.0, 7.6, A(0.6), A(1.35)); hatch(FS, 6.2, 6.8, A(1.8), A(2.4)); hatch(FS, 7.0, 7.6, A(1.8), A(2.4), {mat:skinD}); hatch(FS, 7.8, 8.4, A(1.8), A(2.45)); hatch(FS, 8.6, 9.15, A(1.85), A(2.5), {mat:skinD});
  pack(() => { vent(FS, 7.35, A(2.75), 0.36, 0.2, 8); vent(FS, 8.1, A(1.05), 0.36, 0.18, 8); }, 'louvre');
  pack(() => { const p = FS.pt(8.95,A(1.2)), N = FS.nrm(8.95,A(1.2)), P = [p.clone().addScaledVector(N,-0.05), p.clone().addScaledVector(N,0.09).add(V3(-0.03,0,0)), p.clone().addScaledVector(N,0.17).add(V3(-0.13,0.01,0)), p.clone().addScaledVector(N,0.19).add(V3(-0.31,0.02,0))]; add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),12,0.09,16,false), burnt); const D = P[3].clone().sub(P[2]).normalize(), h = add(cyl(0.079,0.079,0.012,16), darkM); h.position.copy(P[3]).addScaledVector(D,-0.004); h.quaternion.setFromUnitVectors(UP,D); const r = add(new THREE.TorusGeometry(0.089,0.009,6,20), steel); r.position.copy(P[3]); r.quaternion.setFromUnitVectors(V3(0,0,1),D); stick(cyl(0.14,0.155,0.02,18), skinD, FS, 8.95, A(1.2), 0.008); }, 'exhaust');
  pack(() => { const p = FS.pt(0.55,A(1.85)), N = FS.nrm(0.55,A(1.85)), q = p.clone().addScaledVector(N,0.13); rod(p, q, 0.018, skinD, 8, 0.013); rod(q.clone().add(V3(-0.04,0,0)), q.clone().add(V3(0.38,0,0)), 0.012, chrome, 8, 0.008); }, 'pitot');
  rivets(FS, [2.62,A(1.44)], [3.95,A(1.44)], 18, 0.0105); rivets(FS, [6.1,A(1.44)], [9.2,A(1.44)], 36, 0.0105); rivets(FS, [2.62,A(1.73)], [9.2,A(1.73)], 74, 0.0105); len(FS, 0.9, 2.55, A(2.72), seamM, 0.013, 0.009); len(FS, 6.1, 9.2, A(2.62), seamM, 0.013, 0.009);
  number({pt:FS.pt, nrm:FS.nrm}, '209', k>0?5.62:5.12, k*1.42, k>0?-0.11:0.11, -k*0.15, gapM, 0.024);
});
pack(() => { stick(cyl(0.07,0.08,0.035,16), skinD, FS, 0.16, 0.2, 0.004); stick(cyl(0.052,0.052,0.04,14), glassD, FS, 0.16, 0.2, 0.006); }, 'nose camera');
// air intake standing on the engine bay
pack(() => { const P = [[7.35,0.30,0.225],[7.6,0.31,0.235],[8.3,0.24,0.21],[9.1,0.03,0.12]].map(([s,h,w]) => arc(0,PI,12).map(a => V3(X(s), top(s)-0.04+Math.pow(Math.sin(a),0.7)*(h+0.04), Math.cos(a)*w))); add(loft(P, {closed:false}), skin);
  add(loft([P[0], arc(0,PI,12).map(a => V3(X(7.35), top(7.35)-0.02+Math.pow(Math.sin(a),0.7)*0.275, Math.cos(a)*0.185))], {closed:false}), skinL); add(box(0.02,0.23,0.34,0), darkM, X(7.4), top(7.35)+0.1, 0); [-0.09,0,0.09].forEach(z => add(box(0.03,0.24,0.012,0), skinD, X(7.38), top(7.35)+0.1, z)); }, 'intake');
blade(FS, 3.0, 0, 0.28, 0.22); blade(FS, 6.5, 0, 0.24, 0.2); blade(FS, 2.45, PI, 0.2, 0.17); blade(FS, 6.5, PI, 0.24, 0.2); blade(FS, 7.9, PI, 0.2, 0.18);
[3.6,6.0].forEach(s => stick(cyl(0.075,0.085,0.03,16), diel, FS, s, 0, 0.012)); [[3.85,0],[7.1,PI]].forEach(([s,a]) => pack(() => { stick(cyl(0.052,0.064,0.035,12), skinD, FS, s, a, 0.012); stick(new THREE.SphereGeometry(0.043,12,6,0,2*PI,0,PI/2), redL, FS, s, a, 0.028); }, 'beacon'));
stick(new THREE.SphereGeometry(0.15,20,8,0,2*PI,0,PI/2), diel, FS, 5.9, PI, -0.01).name = 'datalink dome';

// ================= WING: long, straight, set low on the body =================
const HS = 10.47, WY = 1.78;
const WG = [1,-1].map(sd => {
  const W = lifting({O:V3(X(4.15),WY,0), B:V3(0,0.03,sd), C:UP, le:[[0,0],[3.0,0.06],[10.0,0.42],[10.32,0.52],[HS,0.68]], te:[[0,1.62],[3.0,1.56],[10.0,1.20],[10.32,1.18],[HS,1.10]], th:[[0,0.27],[3.0,0.235],[10.0,0.09],[HS,0.025]], n:18, mat:skin, name:'wing'});
  const T = W.top, U = W.bot;
  [T,U].forEach(S => { patch(S, rectQ(0.003,0.6,0.05,9.9), bootM, 0.004, 4, 22, 2); span(W, S, 0.052, 0.6, 9.9, seamM, 0.012); span(W, S, 0.75, 0.6, 9.75, gapM, 0.022); [0.6,2.9,2.94,5.6,5.64,7.7,9.75].forEach(b => chord(S, b, 0.75, 0.995, gapM, 0.015)); [1.2,2.4,3.0,4.5,6.0,7.4,8.8].forEach(b => chord(S, b, 0.06, 0.745, seamM, 0.012));
    [0.16,0.4,0.66].forEach(t => [[0.6,2.9],[3.1,5.9],[6.1,9.7]].forEach(([a,b]) => rivets(S, [t,a], [t,b], Math.round((b-a)/0.12), 0.0105))); [1.14,2.34,3.7,5.2,6.7,8.1,9.2].forEach(b => rivets(S, [0.12,b], [0.7,b], 10, 0.0105)); });
  [T,U].forEach(S => { patch(S, rectQ(0.004,8.95,0.992,9.3), team, 0.0075, 14, 3, 2).name = 'team wing band'; });
  [[1.5,0.3],[6.5,0.34],[7.9,0.35]].forEach(([b,t]) => { patch(U, rectQ(t,b,t+0.2,b+0.36), skinD, 0.006, 3, 3); loop(U, rectQ(t,b,t+0.2,b+0.36), seamM, 0.013); });
  [[1.7,0.3],[3.9,0.32],[6.8,0.34]].forEach(([b,t]) => pack(() => { stick(cyl(0.07,0.07,0.01,16), skinD, T, t, b, 0.004); stick(cyl(0.043,0.043,0.014,12), gapM, T, t, b, 0.006); }, 'filler'));
  span(W, T, 0.2, 0.62, 1.6, gapM, 0.014); chord(T, 1.6, 0.2, 0.62, gapM, 0.014);
  [0.95,1.75,2.6,3.3,4.5,5.4,6.2,7.4,8.1,9.4].forEach(b => { const p = U.pt(0.78,b); add(box(0.46,0.065,0.045,0.01), skin, p.x, p.y-0.01, p.z).name = 'hinge'; }); [7.0,8.0,8.8,9.5,10.15].forEach(b => wick(W, b, 0.16));
  // root fillet
  { const r = [[3.95,0.02],[4.1,0.12],[4.5,0.2],[5.1,0.19],[5.7,0.12],[6.0,0.02]].map(([s,h]) => arc(-PI*0.5,PI*0.5,8).map(a => V3(X(s), WY+0.02+Math.sin(a)*(h+0.05), sd*(0.36+Math.cos(a)*(h*0.9+0.02))))); add(loft(r, {closed:false}), skin).name = 'wing fillet'; }
  { const p = W.pt(0.25,10.25,0); add(box(0.15,0.046,0.065,0.012), sd>0?grnL:redL, p.x, p.y, p.z).name = 'tip light'; const q = W.pt(0.95,10.2,0); add(box(0.06,0.036,0.045,0), mats.lamp, q.x, q.y, q.z); }
  return W;
});

// ================= V-TAIL =================
[1,-1].forEach(sd => { const an = 0.66, B = V3(0,Math.sin(an),sd*Math.cos(an)), C = V3(0,Math.cos(an),-sd*Math.sin(an));
  const H = lifting({O:V3(X(7.85),1.97,0), B, C, le:[[0.1,0],[2.55,0.72],[2.68,0.8],[2.73,0.92]], te:[[0.1,1.30],[2.55,1.44],[2.68,1.43],[2.73,1.38]], th:[[0.1,0.16],[2.55,0.075],[2.73,0.02]], n:9, mat:skin, name:'tail'});
  [H.top,H.bot].forEach(S => { patch(S, rectQ(0.003,0.5,0.055,2.5), bootM, 0.004, 4, 9, 2); span(H, S, 0.66, 0.48, 2.5, gapM, 0.02); [0.48,1.5,2.5].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.015)); [0.17,0.42,0.6].forEach(t => rivets(S, [t,0.52], [t,2.48], 18, 0.0095)); [0.98,1.75].forEach(b => { chord(S, b, 0.06, 0.655, seamM, 0.012); rivets(S, [0.12,b+0.05], [0.6,b+0.05], 7, 0.0095); }); patch(S, rectQ(0.004,2.0,0.992,2.26), team, 0.0075, 12, 2, 2).name = 'team tail band'; });
  [0.8,1.3,1.9].forEach(b => { const p = H.pt(0.7,b,0), q = add(box(0.32,0.09,0.045,0.01), skin, p.x, p.y, p.z); q.rotation.x = sd>0 ? PI/2-an : an-PI/2; q.name = 'hinge'; }); [1.2,1.8,2.4].forEach(b => wick(H, b, 0.15));
  stick(box(1.2,0.035,0.2,0.01), skin, FS, 8.5, sd*(PI/2-an), 0.006, V3(-1,0,0)); { const q = H.pt(0.4,2.72,0); add(box(0.11,0.036,0.036,0), mats.lamp, q.x, q.y, q.z); } });
pack(() => { rod(V3(X(8.7),bot(8.7)+0.03,0), V3(X(9.0),bot(9.0)-0.22,0), 0.022, steel, 8); rod(V3(X(9.3),bot(9.3)+0.03,0), V3(X(9.0),bot(9.0)-0.22,0), 0.016, steel, 8); add(box(0.2,0.03,0.065,0), darkM, X(9.0), bot(9.0)-0.235, 0); }, 'bumper');

// ================= PROPELLER: four-blade pusher =================
const PX = X(10.05), PY = 1.93;
propeller(PX, PY, 1.25, 4, 0.5, () => { alongX(lathe([[0,-0.52],[0.04,-0.51],[0.1,-0.46],[0.165,-0.35],[0.21,-0.2],[0.232,-0.05],[0.238,0.1],[0.238,0.33]],28), skinD, PX, PY, 0); alongX(cyl(0.243,0.243,0.02,28), gapM, PX+0.28, PY, 0); },
  [[0.16,0.10,0.075,0.95],[0.28,0.14,0.065,0.82],[0.5,0.20,0.05,0.64],[0.73,0.215,0.036,0.48],[0.96,0.185,0.026,0.37],[1.13,0.14,0.019,0.31],[1.22,0.09,0.013,0.28],[1.25,0.04,0.008,0.27]], [[1.12,0.146,0.024,0.31],[1.16,0.128,0.021,0.295]]);

// ================= SENSOR BALL, TWIN MISSILE RACKS =================
sensorBall(X(1.27), bot(1.27), 0.93, 0.25);
// laser-guided missile, 1.6 m long, 0.16 m across; x is the nose tip
function missile(x, y, z){ alongX(lathe([[0.058,-1.6],[0.073,-1.58],[0.08,-1.5],[0.08,-0.34],[0.072,-0.19],[0.06,-0.095]],16), MW, x, y, z); alongX(lathe([[0.06,-0.095],[0.05,-0.038],[0.026,-0.007],[0,0]],14), glassD, x, y, z); [-0.125,-0.36,-0.8,-1.2].forEach((d,i) => alongX(cyl(i?0.0818:0.068,i?0.0818:0.071,0.02,16), MD, x+d, y, z)); alongX(cyl(0.052,0.052,0.03,12), darkM, x-1.6, y, z);
  finSet(x-0.58, y, z, 4, PI/4, 0.073, [[0.13,0],[-0.02,0.095],[-0.1,0.095],[-0.1,0]], 0.009, MD); finSet(x-1.37, y, z, 4, PI/4, 0.073, [[0.18,0],[-0.05,0.13],[-0.16,0.13],[-0.16,0]], 0.01, MW); [-0.65,-1.07].forEach(d => add(box(0.07,0.04,0.035,0), steel, x+d, y+0.09, z)); }
WG.forEach((W,i) => { const sd = i ? -1 : 1; [2.35,3.95,5.5].forEach(b => pack(() => { const z = sd*b, h = 0.17, low = t => W.pt(t,b,-1), pts = arc(0.12,0.62,8).map(t => [low(t).x, low(t).y+0.03]), x0 = pts[0][0], x1 = pts[8][0], y = low(0.35).y-h;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...pts, [x1+0.1,y], [x0-0.18,y], [x0-0.02,y+h*0.5]].map(p => new THREE.Vector2(...p))), {depth:0.06,bevelEnabled:true,bevelThickness:0.01,bevelSize:0.01,bevelSegments:1}); g.translate(0,0,-0.03); add(g, skin, 0, 0, z);
    const x = (x0+x1)/2; [-1,1].forEach(k => { [0.25,0.55,0.8].forEach(u => { const c = add(cyl(0.012,0.012,0.006,6), gapM, lerp(x0,x1,u), y+h*0.62, z+k*0.041); c.rotation.x = PI/2; }); });
    add(box(0.95,0.07,0.075,0.012), rackM, x+0.02, y-0.03, z); [-0.28,0.3].forEach(d => add(box(0.14,0.06,0.44,0.012), rackM, x+d, y-0.05, z)); [1,-1].forEach(k => { add(box(1.15,0.05,0.06,0.008), rackM, x+0.02, y-0.075, z+k*0.18); add(box(1.05,0.02,0.09,0), steel, x+0.02, y-0.105, z+k*0.18); add(box(0.16,0.07,0.1,0.01), ballD, x-0.4, y-0.075, z+k*0.18); missile(x+0.85, y-0.205, z+k*0.18); }); }, 'missile')); });

// ================= LANDING GEAR: main legs from the body, nose leg =================
tag(() => { [1,-1].forEach(sd => { const xw = X(5.55), xt = X(5.3), R = 0.31, zw = 1.45*sd, yt = bot(5.3)+0.12, A = V3(xt,yt,0.3*sd), E = V3(xw,R,zw-0.17*sd), Mx = A.clone().lerp(E, 0.56);
  wheel(xw, R, zw, 0.19, sd, 7); pack(() => { [0,1].forEach(k => { const b = add(cyl(R*0.44,R*0.44,0.018,18), k?whiteD:steel, xw, R, zw-sd*(0.115+0.025*k)); b.rotation.x = PI/2; }); add(box(0.12,0.12,0.065,0.01), darkM, xw+0.11, R+0.08, zw-0.135*sd); }, 'brake');
  const D = E.clone().sub(A).normalize(); rod(A, Mx, 0.06, white, 14).name = 'mainLeg'; rod(Mx, E, 0.04, chrome, 12, 0.037); rod(Mx, Mx.clone().addScaledVector(D,0.06), 0.068, whiteD, 14); rod(E.clone().addScaledVector(D,-0.1), E.clone().addScaledVector(D,0.04), 0.055, white, 12); rod(E, V3(xw,R,zw+0.03*sd), 0.03, steel, 10);
  rod(A.clone().lerp(Mx,0.7), V3(X(4.8),bot(4.8)+0.06,0.25*sd), 0.024, whiteD, 8); rod(A.clone().lerp(Mx,0.55), V3(X(5.4),bot(5.4)+0.06,0.05*sd), 0.028, steel, 8); scissor(Mx.clone().lerp(E,0.1), Mx.clone().lerp(E,0.92), 0.18, 0.016); rod(Mx.clone().add(V3(-0.04,-0.03,0)), E.clone().add(V3(-0.05,0.03,0)), 0.009, gapM, 6);
  pack(() => { const c = A.clone().lerp(Mx,0.62), N = V3(0,0,0).crossVectors(D,FWD).normalize(); if(N.z*sd < 0) N.negate(); const d = add(box(0.34,0.52,0.014,0), skin); _m4.makeBasis(FWD, D.clone().negate(), V3(0,0,0).crossVectors(FWD,D.clone().negate())); d.quaternion.setFromRotationMatrix(_m4); d.position.copy(c).addScaledVector(N,0.075); [-0.14,0.14].forEach(k => rod(c.clone().addScaledVector(D,k), c.clone().addScaledVector(D,k).addScaledVector(N,0.075), 0.013, steel, 6)); }, 'legDoor');
  patch(FS, rectQ(5.1,sd*2.2,5.6,sd*2.75), darkM, 0.006, 4, 4); });
  const x = X(2.15), xw = X(2.24), R = 0.25, yb = bot(2.15); wheel(xw, R, 0, 0.16, 1, 6);
  rod(V3(x,yb+0.1,0), V3(x-0.02,0.82,0), 0.054, white, 14).name = 'noseLeg'; rod(V3(x-0.02,0.83,0), V3(x-0.045,0.57,0), 0.036, chrome, 12); rod(V3(x-0.018,0.88,0), V3(x-0.024,0.8,0), 0.062, whiteD, 14); pack(() => { add(box(0.12,0.07,0.26,0.012), white, x-0.05, 0.56, 0); [-1,1].forEach(k => rod(V3(x-0.05,0.565,k*0.11), V3(xw,R,k*0.11), 0.023, white, 8, 0.027)); const a = add(cyl(0.028,0.028,0.26,10), steel, xw, R, 0); a.rotation.x = PI/2; }, 'fork');
  rod(V3(x-0.015,0.98,0), V3(X(2.7),bot(2.7)+0.05,0), 0.024, whiteD, 8); scissor(V3(x+0.03,0.82,0), V3(x-0.01,0.6,0), 0.13, 0.014, 0.065);
  pack(() => { const l = add(cyl(0.068,0.046,0.065,14), skinD, x+0.105, 1.03, 0); l.rotation.z = -PI/2; const g = add(cyl(0.058,0.058,0.012,14), mats.lamp, x+0.142, 1.03, 0); g.rotation.z = -PI/2; rod(V3(x,1.03,0), V3(x+0.09,1.03,0), 0.018, steel, 8); }, 'taxiLight');
  [1,-1].forEach(k => { const d = add(box(0.62,0.28,0.014,0), skin, X(2.42), bot(2.42)-0.1, k*0.2); d.rotation.x = -k*0.15; pack(() => [-0.21,0.21].forEach(u => rod(V3(X(2.42)+u,bot(2.42)-0.04,k*0.19), V3(X(2.42)+u,bot(2.42)+0.05,k*0.09), 0.011, steel, 6)), 'hinge'); }); patch(FS, rectQ(2.12,PI-0.34,2.68,PI+0.34), darkM, 0.006, 3, 4);
}, 'gear');
}});
