// IAI Heron TP: 14 m long, 26 m span, about 4.4 m high on its wheels. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose.
// PROPELLER: group 'propeller', userData.part 'prop', centre (-1.62, 2.02, 0), axis X, radius 1.3
// WEAPON POINTS: missile noses (2.72, 2.05, +-3.70) and (2.68, 2.09, +-5.30)
registerVehicle({ id:'il-herontp', name:'Heron TP', nation:'Israel', role:'Armed long-endurance drone', build(K){
const XN = 7, X = s => XN - s;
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
const SEG = {6:[[1,1.8],[0.7,2],[0.2,2],[0,1.6],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.75,1.1],[0,1]], 8:[[0,0],[1,0],[1,2],[0,2],[0,0],[0,1],[1,1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- paint ----------------
const S_ = (o={}) => Object.assign({flatShading:false}, o), smooth = S_();
const seamM = M(0x565c61, S_({roughness:0.85})), gapM = M(0x34383b, S_({roughness:0.9})), fastM = M(0x50565a, smooth);
const skin = paint(0x8b9398, S_({roughness:0.66})), skinD = paint(0x7a8287, S_({roughness:0.68})), skinL = paint(0x979fa3, S_({roughness:0.62})), diel = paint(0xa2a7a8, S_({roughness:0.6}));
const glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), white = M(0x9aa0a2, S_({roughness:0.5})), whiteD = M(0x858b8e, S_({roughness:0.55})), chrome = M(0xc4c8ca, S_({roughness:0.24, metalness:0.65})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x17191b, S_({roughness:0.95})), bootM = M(0x54595d, S_({roughness:0.8})), propM = M(0x232526, S_({roughness:0.6})), burnt = M(0x3a3733, S_({roughness:0.6, metalness:0.4}));
const ballM = M(0x3f4447, S_({roughness:0.5})), ballD = M(0x2b2f32, S_({roughness:0.6})), redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));
const MW = paint(0x6e7466, S_({roughness:0.6})), MD = M(0x4a4f45, S_({roughness:0.65})), bombM = paint(0x5d6450, S_({roughness:0.7})), rackM = paint(0x5f656a, S_({roughness:0.66}));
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

// ================= FUSELAGE: big satellite bulge over the nose, deep body, engine bay at the rear =================
const FT_ = [[0,1.80,0,0.03,0.03],[0.04,1.80,0,0.13,0.13],[0.14,1.815,0,0.235,0.245],[0.3,1.84,0,0.325,0.355],[0.55,1.88,0,0.405,0.47],[0.9,1.935,0,0.465,0.585],[1.35,1.985,0,0.50,0.665],[1.9,2.0,0,0.515,0.69],[2.5,1.975,0,0.52,0.655],[3.2,1.925,0,0.52,0.585],[4.0,1.90,0,0.515,0.55],[5.4,1.91,0,0.505,0.54],[6.6,1.94,0,0.475,0.51],[7.4,1.975,0,0.415,0.445],[8.0,2.005,0,0.33,0.35],[8.36,2.02,0,0.275,0.285]].map(r => [...r, 2.6]);
const FS = pod(FT_, skin, 1, 48, true, [0,0.015,0.04,0.08,0.14,0.21,0.3,0.42,0.56,0.75,...stations(0.95,8.36,0.2)]); FS.mesh.name = 'fuselage';
const top = s => FS.pt(s,0).y, bot = s => FS.pt(s,PI).y;
[0.8,2.95,3.75,4.6,6.0,6.75,7.5,8.05].forEach(s => { hoop(FS, s, 0, 2*PI, seamM, 0.014, 0.009); pack(() => { [-0.055,0.055].forEach(d => rivets(FS, [s+d,0.05], [s+d,2*PI+0.05], 48, 0.011)); }, 'rivets'); });
hoop(FS, 0.36, 0, 2*PI, seamM, 0.014, 0.009);
patch(FS, rectQ(0.86,-1.05,2.85,1.05), diel, 0.009, 18, 16).name = 'radome'; loop(FS, [...arc(-1.05,1.05,14).map(a => [0.86,a]), ...arc(1.05,-1.05,14).map(a => [2.85,a])], seamM, 0.018);
patch(FS, rectQ(3.05,PI-0.72,4.45,PI+0.72), diel, 0.009, 10, 10).name = 'radar window'; hatch(FS, 3.05, 4.45, PI-0.72, PI+0.72);
[1,-1].forEach(k => { const A = a => k*a;
  patch(FS, rectQ(1.3,A(1.69),7.3,A(1.575)), team, 0.0115, 30, 3).name = 'team stripe';
  hatch(FS, 3.05, 3.65, A(0.82), A(1.42), {mat:skinL}); hatch(FS, 3.85, 4.5, A(1.02), A(1.45)); hatch(FS, 1.3, 2.05, A(1.2), A(1.48)); hatch(FS, 2.2, 2.85, A(1.2), A(1.48), {mat:skinD}); hatch(FS, 1.2, 1.95, A(1.85), A(2.3), {mat:skinL}); hatch(FS, 2.2, 2.85, A(1.85), A(2.3)); hatch(FS, 3.85, 4.5, A(1.82), A(2.3)); hatch(FS, 4.75, 5.8, A(1.82), A(2.35), {mat:skinD});
  hatch(FS, 6.1, 6.68, A(1.15), A(1.48)); hatch(FS, 6.85, 7.42, A(0.75), A(1.3), {mat:skinD}); hatch(FS, 6.1, 6.68, A(1.8), A(2.4)); hatch(FS, 6.85, 7.42, A(1.9), A(2.55));
  pack(() => { vent(FS, 7.14, A(2.72), 0.38, 0.22, 8); vent(FS, 6.4, A(0.92), 0.4, 0.2, 9); vent(FS, 7.75, A(2.05), 0.28, 0.2, 6); }, 'louvre');
  // turboprop exhaust stack
  pack(() => { const p = FS.pt(7.62,A(1.28)), N = FS.nrm(7.62,A(1.28)), P = [p.clone().addScaledVector(N,-0.05), p.clone().addScaledVector(N,0.1).add(V3(-0.03,0,0)), p.clone().addScaledVector(N,0.19).add(V3(-0.14,0.01,0)), p.clone().addScaledVector(N,0.215).add(V3(-0.34,0.02,0))]; add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),12,0.105,16,false), burnt); const D = P[3].clone().sub(P[2]).normalize(), h = add(cyl(0.092,0.092,0.012,16), darkM); h.position.copy(P[3]).addScaledVector(D,-0.004); h.quaternion.setFromUnitVectors(UP,D); const r = add(new THREE.TorusGeometry(0.104,0.01,6,20), steel); r.position.copy(P[3]); r.quaternion.setFromUnitVectors(V3(0,0,1),D); stick(cyl(0.16,0.18,0.02,18), skinD, FS, 7.62, A(1.28), 0.008); }, 'exhaust');
  pack(() => { const p = FS.pt(0.62,A(1.9)), N = FS.nrm(0.62,A(1.9)), q = p.clone().addScaledVector(N,0.14); rod(p, q, 0.02, skinD, 8, 0.014); rod(q.clone().add(V3(-0.04,0,0)), q.clone().add(V3(0.4,0,0)), 0.013, chrome, 8, 0.008); }, 'pitot');
  [1.1,1.2].forEach(s => { stick(cyl(0.026,0.026,0.008,10), skinD, FS, s, A(1.8), 0.01); stick(cyl(0.01,0.01,0.01,6), gapM, FS, s, A(1.8), 0.012); });
  rivets(FS, [3.0,A(1.52)], [7.9,A(1.52)], 70, 0.011); rivets(FS, [3.0,A(1.74)], [7.9,A(1.74)], 70, 0.011); len(FS, 1.0, 2.95, A(2.72), seamM, 0.013, 0.009); len(FS, 6.0, 8.0, A(2.62), seamM, 0.013, 0.009);
  number({pt:FS.pt, nrm:FS.nrm}, '216', k>0?5.72:5.05, k*1.36, k>0?-0.125:0.125, -k*0.12, gapM, 0.026);
});
pack(() => { stick(cyl(0.075,0.085,0.035,16), skinD, FS, 0.17, 0.2, 0.004); stick(cyl(0.055,0.055,0.04,14), glassD, FS, 0.17, 0.2, 0.006); }, 'nose camera');
// air intake standing on the engine bay, belly radiator
pack(() => { const P = [[6.45,0.30,0.25],[6.7,0.31,0.26],[7.3,0.24,0.23],[8.0,0.03,0.13]].map(([s,h,w]) => arc(0,PI,12).map(a => V3(X(s), top(s)-0.04+Math.pow(Math.sin(a),0.7)*(h+0.04), Math.cos(a)*w))); add(loft(P, {closed:false}), skin);
  add(loft([P[0], arc(0,PI,12).map(a => V3(X(6.45), top(6.45)-0.02+Math.pow(Math.sin(a),0.7)*0.275, Math.cos(a)*0.205))], {closed:false}), skinL); const d = add(box(0.02,0.23,0.37,0), darkM, X(6.5), top(6.45)+0.1, 0); [-0.1,0,0.1].forEach(z => add(box(0.03,0.24,0.012,0), skinD, X(6.48), top(6.45)+0.1, z)); }, 'intake');
pack(() => { const P = [[4.95,0.2],[5.7,0.2],[6.5,0.02]].map(([s,h]) => { const w = 0.28, y0 = bot(s)+0.06; return [V3(X(s),y0,-w),V3(X(s),y0,w),V3(X(s),y0-h,w*0.84),V3(X(s),y0-h,-w*0.84)]; }); add(loft(P, {hard:[0,1,2,3], cap0:true, cap1:true}), skin); add(box(0.02,0.11,0.42,0), darkM, X(4.945), bot(4.95)-0.06, 0); [-0.14,0,0.14].forEach(z => add(box(0.03,0.12,0.014,0), skinD, X(4.94), bot(4.95)-0.06, z)); }, 'radiator');
blade(FS, 3.4, 0, 0.28, 0.22); blade(FS, 6.2, 0, 0.24, 0.2); blade(FS, 2.75, PI, 0.22, 0.18); blade(FS, 6.9, PI, 0.24, 0.2);
[3.1,3.85].forEach(s => stick(cyl(0.08,0.09,0.03,16), diel, FS, s, 0, 0.012)); [[4.1,0],[6.65,PI]].forEach(([s,a]) => pack(() => { stick(cyl(0.055,0.068,0.035,12), skinD, FS, s, a, 0.012); stick(new THREE.SphereGeometry(0.045,12,6,0,2*PI,0,PI/2), redL, FS, s, a, 0.028); }, 'beacon'));
stick(new THREE.SphereGeometry(0.17,20,8,0,2*PI,0,PI/2), diel, FS, 4.7, PI, -0.01).name = 'datalink dome';

// ================= WING: straight centre section to the booms, long tapering outer panels =================
const HS = 12.97, WY = 2.50, BZ = 2.2;
const WG = [1,-1].map(sd => {
  const W = lifting({O:V3(X(4.5),WY,0), B:V3(0,0.018,sd), C:UP, le:[[0,0],[2.4,0],[12.4,0.62],[12.8,0.72],[HS,0.9]], te:[[0,1.80],[2.4,1.80],[12.4,1.42],[12.8,1.40],[HS,1.32]], th:[[0,0.30],[2.4,0.28],[12.4,0.105],[HS,0.03]], n:18, mat:skin, name:'wing'});
  const T = W.top, U = W.bot;
  [T,U].forEach(S => { patch(S, rectQ(0.003,2.5,0.05,12.3), bootM, 0.004, 4, 22, 2); span(W, S, 0.052, 2.5, 12.3, seamM, 0.012); span(W, S, 0.75, 0.62, 12.1, gapM, 0.024); [0.62,1.95,2.45,5.4,8.0,8.04,10.1,12.1].forEach(b => chord(S, b, 0.75, 0.995, gapM, 0.017)); [1.3,2.5,4.0,5.6,7.2,8.8,10.4,11.8].forEach(b => chord(S, b, 0.06, 0.745, seamM, 0.013));
    [0.16,0.4,0.66].forEach(t => [[0.6,2.0],[2.55,5.5],[5.7,8.7],[8.9,12.1]].forEach(([a,b]) => rivets(S, [t,a], [t,b], Math.round((b-a)/0.13), 0.011))); [1.9,3.2,4.8,6.4,8.0,9.6,11.1].forEach(b => rivets(S, [0.12,b], [0.7,b], 10, 0.011)); });
  [T,U].forEach(S => { patch(S, rectQ(0.004,11.0,0.992,11.4), team, 0.0075, 14, 3, 2).name = 'team wing band'; });
  [[3.3,0.3],[5.0,0.32],[7.5,0.34],[9.2,0.35]].forEach(([b,t]) => { patch(U, rectQ(t,b,t+0.2,b+0.4), skinD, 0.006, 3, 3); loop(U, rectQ(t,b,t+0.2,b+0.4), seamM, 0.013); });
  [[1.6,0.3],[4.6,0.32],[7.9,0.34]].forEach(([b,t]) => pack(() => { stick(cyl(0.075,0.075,0.01,16), skinD, T, t, b, 0.004); stick(cyl(0.046,0.046,0.014,12), gapM, T, t, b, 0.006); }, 'filler'));
  span(W, T, 0.2, 0.55, 1.95, gapM, 0.015); chord(T, 1.95, 0.2, 0.62, gapM, 0.015);
  [0.9,1.7,2.9,4.1,5.1,6.2,7.6,8.4,9.6,11.6].forEach(b => { const p = U.pt(0.78,b); add(box(0.52,0.07,0.05,0.012), skin, p.x, p.y-0.01, p.z).name = 'hinge'; }); [8.6,9.8,11.0,11.9,12.6].forEach(b => wick(W, b, 0.17));
  { const p = W.pt(0.25,12.78,0); add(box(0.16,0.05,0.07,0.012), sd>0?grnL:redL, p.x, p.y, p.z).name = 'tip light'; const q = W.pt(0.9,12.8,0); add(box(0.06,0.04,0.05,0), mats.lamp, q.x, q.y, q.z); }
  return W;
});
{ const st = [4.15,4.25,4.45,4.8,5.3,5.8,6.2,6.42], h = pchip([[4.15,0.005],[4.45,0.17],[4.9,0.27],[5.6,0.22],[6.42,0.09]]), w = pchip([[4.15,0.14],[4.35,0.4],[4.9,0.52],[5.9,0.5],[6.42,0.4]]), y = s => top(s)-0.004;
  add(loft(st.map(s => arc(0,PI,18).map(a => V3(X(s), y(s)-0.08+(h(s)+0.085)*Math.pow(Math.sin(a),0.6), w(s)*Math.cos(a)))), {closed:false}), skin).name = 'wing fairing'; }

// ================= TWIN BOOMS, FINS AND THE HIGH TAILPLANE =================
const TY = 4.30;
[1,-1].forEach((sd,i) => { const B = pod([[4.05,2.40,BZ,0.02,0.02],[4.12,2.40,BZ,0.08,0.085],[4.3,2.395,BZ,0.145,0.16],[4.7,2.385,BZ,0.185,0.225],[5.6,2.37,BZ,0.20,0.255],[7.4,2.38,BZ,0.195,0.24],[8.6,2.41,BZ,0.165,0.19],[10.5,2.45,BZ,0.145,0.165],[12.4,2.49,BZ,0.13,0.15],[13.4,2.51,BZ,0.105,0.115],[13.75,2.52,BZ,0.04,0.045]].map(r => [...r,2.3]), skin, sd, 26); B.mesh.name = 'boom';
  [4.75,6.35,7.75,9.0,10.3,11.6].forEach(s => { hoop(B, s, 0, 2*PI, seamM, 0.013, 0.008); pack(() => rivets(B, [s+0.05,0.05], [s+0.05,2*PI+0.05], 20, 0.01), 'rivets'); });
  [1.3,-1.3].forEach(a => { rivets(B, [7.9,a], [11.5,a], 36, 0.01); hatch(B, 8.05, 8.7, a-0.4, a+0.3); hatch(B, 9.3, 9.9, a-0.45, a+0.35, {mat:skinL}); }); patch(B, rectQ(9.95,1.72,11.55,1.45), team, 0.0095, 12, 2).name = 'team stripe'; blade(B, 9.6, 0, 0.18, 0.16); blade(B, 8.4, PI, 0.18, 0.16);
  // fin
  const F = lifting({O:V3(XN,2.45,BZ*sd), B:V3(0,1,0), C:V3(0,0,sd), le:[[0,11.75],[0.3,12.1],[1.78,12.72],[1.92,12.86]], te:[[0,13.6],[0.3,13.72],[1.78,13.95],[1.92,13.93]], th:[[0,0.19],[0.3,0.17],[1.78,0.12],[1.92,0.08]], n:8, mat:skin, name:'fin'});
  [F.top,F.bot].forEach(S => { patch(S, rectQ(0.003,0.4,0.05,1.7), bootM, 0.004, 4, 8, 2); span(F, S, 0.66, 0.35, 1.72, gapM, 0.02); [0.35,1.72].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.015)); [0.8,1.25].forEach(b => { chord(S, b, 0.05, 0.655, seamM, 0.012); rivets(S, [0.08,b+0.04], [0.62,b+0.04], 9, 0.01); }); [0.17,0.6].forEach(t => rivets(S, [t,0.35], [t,1.7], 14, 0.01)); patch(S, rectQ(0.004,1.42,0.992,1.62), team, 0.0075, 12, 2, 2).name = 'team tail band'; });
  [0.7,1.3].forEach(b => { const p = F.pt(0.72,b,0); add(box(0.32,0.04,0.17,0.01), skin, p.x, p.y, p.z).name = 'hinge'; }); [0.7,1.2].forEach(b => wick(F, b, 0.14));
  const V = lifting({O:V3(XN,2.45,BZ*sd), B:V3(0,-1,0), C:V3(0,0,sd), le:[[0,12.3],[0.55,12.95]], te:[[0,13.6],[0.55,13.55]], th:[[0,0.12],[0.55,0.04]], n:3, mat:skin, name:'ventral fin'});
  { const p = F.pt(0.98,1.75,0); add(new THREE.SphereGeometry(0.04,12,8), mats.lamp, p.x, p.y, p.z); } });
{ const W = lifting({O:V3(XN,TY,0), B:V3(0,0,1), C:UP, le:[[-2.72,12.98],[-2.6,12.86],[-2.0,12.78],[2.0,12.78],[2.6,12.86],[2.72,12.98]], te:[[-2.72,13.9],[-2.6,13.96],[2.6,13.96],[2.72,13.9]], th:[[-2.72,0.03],[-2.55,0.1],[0,0.15],[2.55,0.1],[2.72,0.03]], n:14, mat:skin, name:'tailplane'});
  [W.top,W.bot].forEach(S => { patch(S, rectQ(0.003,-2.5,0.05,2.5), bootM, 0.004, 4, 14, 2); span(W, S, 0.66, -2.5, 2.5, gapM, 0.02); [-2.5,-0.02,0.02,2.5].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.015)); [-1.5,-0.7,0.7,1.5].forEach(b => { chord(S, b, 0.05, 0.655, seamM, 0.012); rivets(S, [0.08,b+0.05], [0.62,b+0.05], 9, 0.01); }); [0.17,0.6].forEach(t => rivets(S, [t,-2.45], [t,2.45], 40, 0.01)); });
  [-1.9,-0.9,0.9,1.9].forEach(b => { const p = W.pt(0.7,b,-1); add(box(0.32,0.06,0.04,0.01), skin, p.x, p.y-0.005, p.z).name = 'hinge'; }); [-2.4,-1.2,1.2,2.4].forEach(b => wick(W, b, 0.14)); [1,-1].forEach(k => add(box(0.8,0.13,0.17,0.03), skin, X(13.35), TY-0.05, BZ*k).name = 'tail joint'); }

// ================= PROPELLER: four-blade pusher =================
const PX = X(8.62), PY = 2.02;
propeller(PX, PY, 1.3, 4, 0.5, () => { alongX(lathe([[0,-0.62],[0.04,-0.61],[0.1,-0.55],[0.175,-0.42],[0.225,-0.26],[0.25,-0.1],[0.265,0.08],[0.27,0.22]],28), skinD, PX, PY, 0); alongX(cyl(0.276,0.276,0.02,28), gapM, PX+0.22, PY, 0); },
  [[0.18,0.10,0.075,0.95],[0.3,0.14,0.065,0.82],[0.52,0.20,0.05,0.64],[0.76,0.215,0.036,0.48],[1.0,0.185,0.026,0.37],[1.18,0.14,0.019,0.31],[1.27,0.09,0.013,0.28],[1.3,0.04,0.008,0.27]], [[1.17,0.146,0.024,0.31],[1.21,0.128,0.021,0.295]]);

// ================= SENSOR BALL, MISSILES =================
sensorBall(X(1.05), bot(1.05), 1.02, 0.25);

// laser-guided missile, 1.75 m long, 0.17 m across; x is the nose tip
function missile(x, y, z){ alongX(lathe([[0.062,-1.75],[0.078,-1.73],[0.085,-1.64],[0.085,-0.36],[0.077,-0.2],[0.064,-0.1]],18), MW, x, y, z); alongX(lathe([[0.064,-0.1],[0.054,-0.04],[0.028,-0.007],[0,0]],16), glassD, x, y, z); [-0.13,-0.38,-0.86,-1.3].forEach((d,i) => alongX(cyl(i?0.0868:0.072,i?0.0868:0.075,0.02,18), MD, x+d, y, z)); alongX(cyl(0.056,0.056,0.03,12), darkM, x-1.75, y, z);
  finSet(x-0.62, y, z, 4, PI/4, 0.078, [[0.14,0],[-0.02,0.11],[-0.1,0.11],[-0.1,0]], 0.009, MD); finSet(x-1.5, y, z, 4, PI/4, 0.078, [[0.2,0],[-0.06,0.155],[-0.18,0.155],[-0.18,0]], 0.01, MW); [-0.7,-1.15].forEach(d => add(box(0.07,0.04,0.035,0), steel, x+d, y+0.095, z)); }
WG.forEach((W,i) => { const sd = i ? -1 : 1; [3.7,5.3].forEach(b => pack(() => { const z = sd*b, h = 0.2, low = t => W.pt(t,b,-1), pts = arc(0.12,0.62,8).map(t => [low(t).x, low(t).y+0.03]), x0 = pts[0][0], x1 = pts[8][0], y = low(0.35).y-h;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...pts, [x1+0.1,y], [x0-0.18,y], [x0-0.02,y+h*0.5]].map(p => new THREE.Vector2(...p))), {depth:0.06,bevelEnabled:true,bevelThickness:0.01,bevelSize:0.01,bevelSegments:1}); g.translate(0,0,-0.03); add(g, skin, 0, 0, z);
    const x = (x0+x1)/2; [-1,1].forEach(k => { [0.25,0.55,0.8].forEach(u => { const c = add(cyl(0.012,0.012,0.006,6), gapM, lerp(x0,x1,u), y+h*0.62, z+k*0.041); c.rotation.x = PI/2; }); add(box(0.3,0.005,0.005,0), seamM, x, y+h*0.38, z+k*0.041); });
    add(box(1.3,0.07,0.075,0.012), rackM, x+0.02, y-0.03, z); add(box(1.2,0.022,0.11,0), steel, x+0.02, y-0.07, z); add(box(0.2,0.09,0.12,0.01), ballD, x-0.42, y-0.02, z); missile(x+0.92, y-0.185, z); }, 'missile')); });

// ================= LANDING GEAR: main legs from the booms, long nose leg =================
tag(() => { [1,-1].forEach(sd => { const xw = X(6.45), xt = X(6.3), R = 0.33, z0 = BZ*sd, zw = z0+0.02*sd, yb = 2.13, A = V3(xt,yb+0.1,z0), M1 = V3(xt-0.06,1.08,z0), E = V3(xw+0.02,R+0.02,z0);
  [1,-1].forEach(k => wheel(xw, R, zw+k*0.15, 0.17, k, 7)); { const a = add(cyl(0.04,0.04,0.3,12), steel, xw, R, zw); a.rotation.x = PI/2; } pack(() => [1,-1].forEach(k => { const b = add(cyl(R*0.45,R*0.45,0.02,18), steel, xw, R, zw+k*0.055); b.rotation.x = PI/2; }), 'brake');
  rod(A, M1, 0.068, white, 16).name = 'mainLeg'; const D = E.clone().sub(M1).normalize(); rod(M1, E, 0.045, chrome, 14); rod(M1.clone().addScaledVector(D,-0.02), M1.clone().addScaledVector(D,0.06), 0.078, whiteD, 16); rod(E.clone().addScaledVector(D,-0.12), E.clone().addScaledVector(D,0.03), 0.06, white, 14); scissor(M1.clone().add(V3(-0.05,0.02,0)), E.clone().add(V3(-0.04,0.08,0)), -0.2, 0.018, 0.1);
  rod(A.clone().lerp(M1,0.62), V3(X(5.55),2.16,z0), 0.03, whiteD, 10); rod(A.clone().lerp(M1,0.4), V3(X(6.75),2.15,z0), 0.024, steel, 8); rod(M1.clone().add(V3(0.075,0.9,0.02)), E.clone().add(V3(0.07,0.12,0.02)), 0.01, gapM, 6);
  [1,-1].forEach(k => { const d = add(box(1.0,0.34,0.016,0.004), skin, X(6.15), 2.0, z0+k*0.19); d.rotation.x = -k*0.14; pack(() => [-0.36,0.36].forEach(u => rod(V3(X(6.15)+u,2.05,z0+k*0.18), V3(X(6.15)+u,2.16,z0+k*0.1), 0.012, steel, 6)), 'hinge'); }); add(box(1.0,0.02,0.2,0), darkM, X(6.15), 2.118, z0); });
  const x = X(2.3), xw = X(2.38), R = 0.27, yb = bot(2.3); [1,-1].forEach(k => wheel(xw, R, k*0.12, 0.13, k, 6)); { const a = add(cyl(0.032,0.032,0.24,12), steel, xw, R, 0); a.rotation.x = PI/2; }
  rod(V3(x,yb+0.08,0), V3(x-0.02,0.82,0), 0.058, white, 14).name = 'noseLeg'; rod(V3(x-0.02,0.83,0), V3(xw+0.02,R,0), 0.038, chrome, 12); rod(V3(x-0.018,0.88,0), V3(x-0.024,0.8,0), 0.068, whiteD, 14); rod(V3(xw+0.024,R+0.1,0), V3(xw+0.018,R-0.03,0), 0.05, white, 12); scissor(V3(x+0.03,0.82,0), V3(xw+0.06,R+0.08,0), 0.15, 0.015, 0.07); rod(V3(x-0.01,0.98,0), V3(X(2.95),bot(2.95)+0.05,0), 0.026, whiteD, 8);
  pack(() => { const l = add(cyl(0.075,0.05,0.07,14), skinD, x+0.12, 1.02, 0); l.rotation.z = -PI/2; const g = add(cyl(0.064,0.064,0.012,14), mats.lamp, x+0.16, 1.02, 0); g.rotation.z = -PI/2; rod(V3(x,1.02,0), V3(x+0.1,1.02,0), 0.018, steel, 8); }, 'taxiLight');
  [1,-1].forEach(k => { const d = add(box(0.85,0.3,0.016,0.004), skin, X(2.45), bot(2.45)-0.11, k*0.22); d.rotation.x = -k*0.15; pack(() => [-0.3,0.3].forEach(u => rod(V3(X(2.45)+u,bot(2.45)-0.04,k*0.21), V3(X(2.45)+u,bot(2.45)+0.05,k*0.1), 0.012, steel, 6)), 'hinge'); }); patch(FS, rectQ(2.05,PI-0.34,2.85,PI+0.34), darkM, 0.006, 4, 5);
}, 'gear');
}});
