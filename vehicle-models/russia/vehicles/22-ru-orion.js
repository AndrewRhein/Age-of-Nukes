// Kronshtadt Orion (Inokhodets): 8 m long, 16.3 m span, 3.15 m high on its wheels. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose.
// PROPELLER: group 'propeller', userData.part 'prop', centre (-3.68, 1.50, 0), axis X, radius 0.95
// WEAPON POINTS: missile noses (1.15, 1.45, +-3.04) and (1.15, 1.45, +-3.27); bomb noses (1.09, 1.38, +-1.85)
// SENSOR BALL centre (3.02, 0.81, 0), radius 0.215
registerVehicle({ id:'ru-orion', name:'Orion', nation:'Russia', role:'Armed long-endurance drone', build(K){
const XN = 4, X = s => XN - s;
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
const SEG = {8:[[0,0],[1,0],[1,2],[0,2],[0,0],[0,1],[1,1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- paint ----------------
const S_ = (o={}) => Object.assign({flatShading:false}, o), smooth = S_();
const seamM = M(0x565c61, S_({roughness:0.85})), gapM = M(0x34383b, S_({roughness:0.9})), fastM = M(0x50565a, smooth);
const skin = paint(0x7d8388, S_({roughness:0.66})), skinD = paint(0x6c7277, S_({roughness:0.68})), skinL = paint(0x8a9094, S_({roughness:0.62})), diel = paint(0x92979a, S_({roughness:0.6}));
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

// ================= FUSELAGE: bulged nose, slim rear body =================
const YC = 1.5, FT_ = [[0,1.455,0,0.03,0.03],[0.03,1.456,0,0.11,0.115],[0.09,1.46,0,0.185,0.195],[0.2,1.468,0,0.262,0.275],[0.38,1.482,0,0.328,0.342],[0.65,1.503,0,0.375,0.392],[1.0,1.522,0,0.398,0.418],[1.5,1.532,0,0.402,0.425],[2.0,1.525,0,0.388,0.405],[2.6,1.505,0,0.362,0.368],[3.2,1.488,0,0.342,0.34],[4.2,1.478,0,0.33,0.322],[5.4,1.478,0,0.31,0.305],[6.3,1.485,0,0.288,0.285],[6.9,1.492,0,0.255,0.258],[7.3,1.497,0,0.215,0.22],[7.52,1.5,0,0.185,0.19]].map(r => [...r, 2.35]);
const FS = pod(FT_, skin, 1, 40, true, [0,0.012,0.03,0.055,0.09,0.14,0.2,0.28,0.38,0.5,...stations(0.65,7.52,0.17)]); FS.mesh.name = 'fuselage';
const top = s => FS.pt(s,0).y, bot = s => FS.pt(s,PI).y;
[0.62,1.95,2.75,4.75,5.55,6.35,7.05].forEach(s => { hoop(FS, s, 0, 2*PI, seamM, 0.012, 0.008); pack(() => { [-0.045,0.045].forEach(d => { if(s+d > 0.6) rivets(FS, [s+d,0.06], [s+d,2*PI+0.06], 40, 0.0095); }); }, 'rivets'); });
hoop(FS, 0.3, 0, 2*PI, seamM, 0.012, 0.008);
// satellite radome over the nose bulge
patch(FS, rectQ(0.68,-0.98,1.9,0.98), diel, 0.009, 12, 14).name = 'radome'; loop(FS, [...arc(-0.98,0.98,14).map(a => [0.68,a]), ...arc(0.98,-0.98,14).map(a => [1.9,a])], seamM, 0.014);
// central bay: search radar window underneath
patch(FS, rectQ(2.82,PI-0.75,3.62,PI+0.75), diel, 0.009, 8, 10).name = 'radar window'; hatch(FS, 2.82, 3.62, PI-0.75, PI+0.75);
[1,-1].forEach(k => {
  const A = (a) => k*a;
  patch(FS, rectQ(1.05,A(1.69),6.15,A(1.545)), team, 0.0115, 26, 3).name = 'team stripe';
  hatch(FS, 2.05, 2.65, A(0.85), A(1.42), {mat:skinL}); hatch(FS, 1.0, 1.78, A(1.12), A(1.45)); hatch(FS, 2.05, 2.65, A(1.86), A(2.3)); hatch(FS, 1.15, 1.75, A(1.84), A(2.28), {mat:skinD});
  hatch(FS, 4.85, 5.45, A(0.8), A(1.42), {mat:skinD}); hatch(FS, 5.65, 6.25, A(0.62), A(1.42)); hatch(FS, 4.85, 5.45, A(1.84), A(2.35)); hatch(FS, 6.42, 6.98, A(1.7), A(2.5), {mat:skinD});
  // engine bay louvres, side cooling inlet and exhaust stub
  pack(() => vent(FS, 5.98, A(2.05), 0.34, 0.2, 8), 'louvre'); pack(() => vent(FS, 6.7, A(2.1), 0.3, 0.16, 7), 'louvre');
  pack(() => { const p = FS.pt(6.62,A(1.28)), N = FS.nrm(6.62,A(1.28)), q = p.clone().addScaledVector(N,0.12).add(V3(-0.17,-0.03,0)); rod(p.clone().addScaledVector(N,-0.03), q, 0.042, burnt, 12); rod(q.clone().add(V3(0.02,0.004,-0.013*k)), q.clone().add(V3(-0.03,-0.004,0.02*k)), 0.05, burnt, 12); const D = V3(-0.17,-0.03,0).addScaledVector(N,0.15).normalize(), h = add(cyl(0.036,0.036,0.012,12), darkM); h.position.copy(q).addScaledVector(D,0.036); h.quaternion.setFromUnitVectors(UP,D); }, 'exhaust');
  // nose: pitot, static ports, cooling slit
  pack(() => { const p = FS.pt(0.46,A(1.9)), N = FS.nrm(0.46,A(1.9)), q = p.clone().addScaledVector(N,0.11); rod(p, q, 0.017, skinD, 8, 0.012); rod(q.clone().add(V3(-0.03,0,0)), q.clone().add(V3(0.3,0,0)), 0.011, chrome, 8, 0.007); }, 'pitot');
  [0.95,1.05].forEach(s => { stick(cyl(0.022,0.022,0.008,10), skinD, FS, s, A(1.8), 0.01); stick(cyl(0.008,0.008,0.01,6), gapM, FS, s, A(1.8), 0.012); });
  len(FS, 0.75, 1.95, A(2.72), seamM, 0.011, 0.008); len(FS, 5.6, 7.0, A(2.62), seamM, 0.011, 0.008); rivets(FS, [2.1,A(1.5)], [6.9,A(1.5)], 60, 0.009); rivets(FS, [2.1,A(1.74)], [6.9,A(1.74)], 60, 0.009);
});
len(FS, 1.95, 2.95, 0, seamM, 0.011, 0.008); rivets(FS, [1.98,0.16], [2.9,0.16], 14, 0.0095); rivets(FS, [1.98,-0.16], [2.9,-0.16], 14, 0.0095);
rivets(FS, [4.8,0.2], [6.2,0.2], 20, 0.0095); rivets(FS, [4.8,-0.2], [6.2,-0.2], 20, 0.0095);
// forward view camera set in the nose
pack(() => { stick(cyl(0.062,0.07,0.03,16), skinD, FS, 0.115, 0.35, 0.004); stick(cyl(0.045,0.045,0.034,14), glassD, FS, 0.115, 0.35, 0.006); }, 'nose camera');
// belly radiator scoop and spine air scoop for the engine
pack(() => { const y = bot(5.55), P = [[4.98,0.03],[5.0,0.17],[5.5,0.17],[6.15,0.02]]; const ring = P.map(([s,h]) => { const w = 0.2, y0 = bot(s)+0.05; return [V3(X(s),y0,-w),V3(X(s),y0,w),V3(X(s),y0-h,w*0.84),V3(X(s),y0-h,-w*0.84)]; }); add(loft(ring.slice(1), {hard:[0,1,2,3], cap0:true, cap1:true}), skin); add(box(0.02,0.095,0.3,0), darkM, X(4.995), bot(5)-0.055, 0); [-0.1,0,0.1].forEach(z => add(box(0.03,0.1,0.012,0), skinD, X(4.99), bot(5)-0.055, z)); add(box(0.02,0.012,0.36,0), skinL, X(4.99), bot(5)-0.115, 0); }, 'radiator');
pack(() => { const P = [[6.2,0.13,0.1],[6.45,0.135,0.105],[6.95,0.03,0.07]].map(([s,h,w]) => { const y = top(s)-0.03; return arc(0,PI,8).map(a => V3(X(s), y+Math.sin(a)*(h+0.03), Math.cos(a)*w)); }); add(loft(P, {closed:false}), skin); const d = add(cyl(0.085,0.085,0.012,14), darkM, X(6.22), top(6.2)+0.035, 0); d.rotation.z = PI/2; d.scale.x = 0.95; const r = add(new THREE.TorusGeometry(0.1,0.009,6,16,PI), skinL, X(6.2), top(6.2)-0.01, 0); r.rotation.y = PI/2; r.scale.y = 1.35; }, 'intake');
// aerials, satellite navigation pucks, beacons
blade(FS, 2.3, 0, 0.2, 0.15); blade(FS, 5.15, 0, 0.24, 0.17); blade(FS, 5.75, 0, 0.16, 0.13); blade(FS, 2.35, PI, 0.17, 0.14); blade(FS, 4.55, PI, 0.2, 0.15);
[2.0,2.62].forEach(s => { stick(cyl(0.062,0.07,0.028,16), diel, FS, s, 0, 0.012); }); [[4.95,0],[6.4,PI]].forEach(([s,a]) => pack(() => { stick(cyl(0.045,0.055,0.03,12), skinD, FS, s, a, 0.012); stick(new THREE.SphereGeometry(0.036,12,6,0,2*PI,0,PI/2), redL, FS, s, a, 0.026); }, 'beacon'));
stick(new THREE.SphereGeometry(0.12,18,7,0,2*PI,0,PI/2), diel, FS, 2.1, PI, -0.01).name = 'datalink dome';
[1,-1].forEach(k => number({pt:FS.pt, nrm:FS.nrm}, k>0?'41':'41', k>0?5.98:5.72, k*1.3, k>0?-0.085:0.085, -k*0.13, gapM, 0.02));

// ================= WING: long and straight on the shoulder =================
const HS = 8.15, WY = 1.775;
const WG = [1,-1].map(sd => {
  const W = lifting({O:V3(X(3.2),WY,0), B:V3(0,0.018,sd), C:UP, le:[[0,0],[7.75,0.22],[7.95,0.25],[8.07,0.31],[HS,0.42]], te:[[0,1.02],[7.75,0.7],[7.95,0.69],[8.07,0.67],[HS,0.62]], th:[[0,0.165],[4,0.12],[7.75,0.066],[HS,0.02]], n:14, mat:skin, name:'wing'});
  const T = W.top, U = W.bot;
  // de-icing boot, flap, two-piece aileron
  [T,U].forEach(S => { patch(S, rectQ(0.003,0.55,0.05,7.7), bootM, 0.004, 4, 18, 2); span(W, S, 0.052, 0.55, 7.7, seamM, 0.009); span(W, S, 0.75, 0.5, 7.6, gapM, 0.018); [0.5,2.45,4.4,4.43,6.0,7.6].forEach(b => chord(S, b, 0.75, 0.995, gapM, 0.013)); [1.25,2.9,4.75,6.6].forEach(b => chord(S, b, 0.06, 0.745, seamM, 0.01));
    [0.16,0.66].forEach(t => [[0.5,2.8],[2.95,4.65],[4.85,7.5]].forEach(([a,b]) => rivets(S, [t,a], [t,b], Math.round((b-a)/0.1), 0.0095))); [0.95,1.75,2.4,3.5,4.1,5.4,6.0,7.1].forEach(b => rivets(S, [0.2,b], [0.62,b], 6, 0.0095)); });
  patch(T, rectQ(0.004,7.02,0.992,7.28), team, 0.0075, 14, 2, 2).name = 'team wing band'; patch(U, rectQ(0.004,7.02,0.992,7.28), team, 0.0075, 14, 2, 2).name = 'team wing band';
  [[1.5,0.32],[3.2,0.35],[5.1,0.36]].forEach(([b,t]) => { patch(U, rectQ(t,b,t+0.24,b+0.3), skinD, 0.006, 3, 3); loop(U, rectQ(t,b,t+0.24,b+0.3), seamM, 0.01); });
  [[1.4,0.3],[3.7,0.34]].forEach(([b,t]) => pack(() => { stick(cyl(0.055,0.055,0.01,16), skinD, T, t, b, 0.004); stick(cyl(0.034,0.034,0.014,12), gapM, T, t, b, 0.006); stick(box(0.05,0.006,0.012,0), skinL, T, t, b, 0.014); }, 'filler'));
  // walkway limits, hinge fairings, static wicks
  span(W, T, 0.24, 0.5, 1.22, gapM, 0.012); chord(T, 1.22, 0.24, 0.6, gapM, 0.012);
  [0.8,2.15,2.8,4.1,4.8,5.8,6.4,7.4].forEach(b => { const p = U.pt(0.79,b); add(box(0.36,0.05,0.038,0.01), skin, p.x, p.y-0.006, p.z).name = 'hinge'; }); [6.3,6.9,7.4,7.85].forEach(b => wick(W, b, 0.13));
  // tip light and landing light
  { const p = W.pt(0.3,8.04,0); add(box(0.13,0.036,0.05,0.01), sd>0?grnL:redL, p.x, p.y, p.z).name = 'tip light'; const q = W.pt(0.85,8.05,0); add(box(0.05,0.03,0.04,0), mats.lamp, q.x, q.y, q.z); }
  return W;
});
// wing-to-body fairing over the spine
{ const st = [2.98,3.06,3.2,3.4,3.7,4.0,4.25,4.45,4.62], h = pchip([[2.98,0.005],[3.2,0.03],[3.5,0.048],[4.1,0.034],[4.62,0.004]]), w = pchip([[2.98,0.1],[3.12,0.27],[3.5,0.35],[4.2,0.33],[4.45,0.24],[4.62,0.1]]), y = s => Math.max(top(s)-0.004, 0);
  add(loft(st.map(s => arc(0,PI,16).map(a => V3(X(s), y(s)-0.06+(h(s)+0.065)*Math.pow(Math.sin(a),0.6), w(s)*Math.cos(a)))), {closed:false}), skin).name = 'wing fairing';
  pack(() => { [-1,1].forEach(k => [3.3,3.6,3.9,4.2].forEach(s => add(cyl(0.009,0.009,0.006,6), gapM, X(s), y(s)+h(s)-0.004, k*0.1))); }, 'bolts'); }

// ================= V-TAIL =================
[1,-1].forEach(sd => { const an = 0.80, B = V3(0,Math.sin(an),sd*Math.cos(an)), C = V3(0,Math.cos(an),-sd*Math.sin(an));
  const H = lifting({O:V3(X(6.22),YC+0.02,0), B, C, le:[[0.1,0],[2.1,0.52],[2.2,0.57],[2.25,0.66]], te:[[0.1,0.92],[2.1,1.03],[2.2,1.03],[2.25,1.0]], th:[[0.1,0.1],[2.1,0.05],[2.25,0.016]], n:8, mat:skin, name:'tail'});
  [H.top,H.bot].forEach(S => { patch(S, rectQ(0.003,0.42,0.06,2.08), bootM, 0.004, 4, 8, 2); span(H, S, 0.66, 0.4, 2.05, gapM, 0.016); [0.4,1.2,2.05].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.012)); [0.17,0.55].forEach(t => rivets(S, [t,0.42], [t,2.05], 16, 0.007)); [0.8,1.35].forEach(b => rivets(S, [0.2,b], [0.52,b], 4, 0.007)); patch(S, rectQ(0.004,1.56,0.992,1.78), team, 0.0075, 12, 2, 2).name = 'team tail band'; });
  [0.62,1.5].forEach(b => { const p = H.pt(0.7,b,0), q = add(box(0.26,0.07,0.035,0.008), skin, p.x, p.y, p.z); q.rotation.x = sd>0 ? PI/2-an : an-PI/2; q.name = 'hinge'; }); [1.1,1.7,2.12].forEach(b => wick(H, b, 0.12));
  // root fillet
  const p = H.pt(0.45,0.3,0); stick(box(0.86,0.03,0.17,0.01), skin, FS, 6.72, sd*(PI/2-an), 0.006, V3(-1,0,0)); { const q = H.pt(0.4,2.25,0); add(box(0.09,0.03,0.03,0), mats.lamp, q.x, q.y, q.z); } });
// ventral tail bumper
pack(() => { rod(V3(X(7.0),bot(7.0)+0.03,0), V3(X(7.2),bot(7.2)-0.13,0), 0.016, steel, 8); rod(V3(X(7.4),bot(7.4)+0.03,0), V3(X(7.2),bot(7.2)-0.13,0), 0.012, steel, 8); add(box(0.15,0.025,0.05,0), darkM, X(7.2), bot(7.2)-0.14, 0); }, 'bumper');

// ================= PROPELLER: two-blade pusher =================
{ const g = K.group(X(7.68), YC, 0, root); g.name = 'propeller'; g.userData.part = 'prop';
  const L = pack(() => { const Q = [[0.186,7.53],[0.19,7.58],[0.186,7.7],[0.165,7.82],[0.12,7.93],[0.06,7.985],[0,8.0]].map(([r,s]) => [r, s-7.68]); const c = add(lathe([[0,-0.15],...Q],28), skinD, X(7.68), YC, 0); c.rotation.z = PI/2; const b = add(cyl(0.193,0.193,0.018,28), gapM, X(7.56), YC, 0); b.rotation.z = PI/2;
    [0,PI].forEach(a => { const st = [[0.12,0.07,0.05,0.9],[0.2,0.09,0.045,0.8],[0.32,0.135,0.036,0.66],[0.5,0.15,0.027,0.48],[0.7,0.128,0.02,0.36],[0.86,0.098,0.014,0.29],[0.93,0.066,0.01,0.26],[0.952,0.03,0.006,0.25]], ax = 0.62+a;
      const ring = ([r,w,t,p]) => Array.from({length:12},(_,i) => { const u = 2*PI*i/12, c = Math.cos(u)*w/2, d = Math.sin(u)*t/2, x = c*Math.sin(p)+d*Math.cos(p), z = c*Math.cos(p)-d*Math.sin(p); return V3(x, r, z).applyAxisAngle(FWD, ax).add(V3(X(7.68),YC,0)); });
      add(loft(st.map(ring), {cap0:true, cap1:true}), propM); add(loft([[0.858,0.101,0.017,0.29],[0.885,0.09,0.016,0.28]].map(ring), {cap0:true,cap1:true}), whiteD); const D = UP.clone().applyAxisAngle(FWD,ax), P = V3(X(7.68),YC,0); rod(P.clone().addScaledVector(D,0.15), P.clone().addScaledVector(D,0.225), 0.05, steel, 12); }); }, 'propeller');
  L.forEach(m => { root.remove(m); m.geometry.translate(-g.position.x,-g.position.y,-g.position.z); g.add(m); }); }

// ================= SENSOR BALL under the nose =================
const BX = X(0.98), BR = 0.215, BY = bot(0.98)-0.29;
pack(() => { add(cyl(0.2,0.215,0.09,26), skinD, BX, bot(0.98)-0.015, 0); add(cyl(0.185,0.185,0.06,26), ballD, BX, bot(0.98)-0.075, 0); [1,-1].forEach(k => { const a = add(box(0.17,0.25,0.034,0.008), ballM, BX, BY+0.1, k*(BR+0.006)); const c = add(cyl(0.085,0.085,0.045,18), ballM, BX, BY, k*(BR+0.008)); c.rotation.x = PI/2; const d = add(cyl(0.05,0.05,0.056,12), ballD, BX, BY, k*(BR+0.012)); d.rotation.x = PI/2; });
  add(new THREE.SphereGeometry(BR,28,18), ballM, BX, BY, 0); add(new THREE.TorusGeometry(BR,0.006,6,30), ballD, BX, BY, 0).rotation.y = 0; const D = V3(Math.cos(0.3),-Math.sin(0.3),0), u = V3(Math.sin(0.3),Math.cos(0.3),0); add(cyl(0.188,0.188,0.012,20), glassD, BX, bot(0.98)-0.108, 0);
  [[-0.072,0.045,0.068],[0.076,0.06,0.046],[0.078,-0.052,0.04],[-0.06,-0.084,0.034]].forEach(([z,h,r]) => { const e = V3(BX,BY,0).addScaledVector(u,h).add(V3(0,0,z)), d0 = Math.sqrt(BR*BR-h*h-z*z); [[r*1.22,-0.03,0.012,ballD],[r,-0.02,0.016,glassD]].forEach(([q,a,b,m]) => rod(e.clone().addScaledVector(D,d0+a), e.clone().addScaledVector(D,d0+b), q, m, 18)); }); }, 'sensor ball').forEach(m => m.name = 'sensorBall');

// ================= STORES: two pylons a side =================
// Kh-BPLA laser-guided missile, 1.6 m; x is the nose tip
function khbpla(x, y, z){ alongX(lathe([[0.05,-1.6],[0.063,-1.58],[0.066,-1.5],[0.066,-0.34],[0.06,-0.2],[0.05,-0.09]],18), MW, x, y, z); alongX(lathe([[0.05,-0.09],[0.042,-0.035],[0.022,-0.006],[0,0]],16), glassD, x, y, z); [-0.12,-0.34,-0.78,-1.2].forEach((d,i) => alongX(cyl(i?0.0675:0.056,i?0.0675:0.059,0.018,18), MD, x+d, y, z)); alongX(cyl(0.045,0.045,0.03,12), darkM, x-1.6, y, z);
  finSet(x-0.27, y, z, 4, PI/4, 0.058, [[0.06,0],[0.0,0.075],[-0.05,0.075],[-0.05,0]], 0.007, MD); finSet(x-1.36, y, z, 4, PI/4, 0.06, [[0.18,0],[-0.06,0.12],[-0.16,0.12],[-0.16,0]], 0.008, MW); [-0.55,-1.0].forEach(d => add(box(0.06,0.03,0.03,0), steel, x+d, y+0.074, z)); }
// KAB-50 class guided bomb, 1.5 m
function kab(x, y, z){ alongX(lathe([[0.05,-1.5],[0.075,-1.46],[0.1,-1.2],[0.108,-1.0],[0.108,-0.42],[0.098,-0.27],[0.075,-0.13]],22), bombM, x, y, z); alongX(lathe([[0.075,-0.13],[0.066,-0.05],[0.035,-0.01],[0,0]],18), glassD, x, y, z); alongX(cyl(0.079,0.084,0.03,20), MD, x-0.14, y, z); [-0.42,-0.7,-1.02].forEach(d => alongX(cyl(0.1105,0.1105,0.022,22), MD, x+d, y, z)); alongX(cyl(0.045,0.045,0.03,12), darkM, x-1.5, y, z);
  finSet(x-0.24, y, z, 4, PI/4, 0.088, [[0.07,0],[0.0,0.07],[-0.06,0.07],[-0.06,0]], 0.008, MD); finSet(x-1.32, y, z, 4, PI/4, 0.07, [[0.2,0.02],[0.02,0.17],[-0.15,0.17],[-0.15,0]], 0.01, bombM); [-0.55,-0.85].forEach(d => add(box(0.06,0.05,0.035,0), steel, x+d, y+0.12, z)); }
const REL = [];
WG.forEach((W,i) => { const sd = i ? -1 : 1;
  const pylon = (b, h, t0, t1) => { const z = sd*b, low = t => W.pt(t,b,-1), pts = arc(t0,t1,8).map(t => [low(t).x, low(t).y+0.02]), x0 = pts[0][0], x1 = pts[8][0], y = low(0.4).y-h; const sh = new THREE.Shape([...pts, [x1+0.07,y], [x0-0.14,y], [x0-0.02,y+h*0.5]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(sh, {depth:0.05,bevelEnabled:true,bevelThickness:0.008,bevelSize:0.008,bevelSegments:1}); g.translate(0,0,-0.025); add(g, skin, 0, 0, z);
    [-1,1].forEach(k => { [0.25,0.55,0.8].forEach(u => { const c = add(cyl(0.009,0.009,0.006,6), gapM, lerp(x0,x1,u), y+h*0.62, z+k*0.034); c.rotation.x = PI/2; }); add(box(0.2,0.004,0.004,0), seamM, lerp(x0,x1,0.5), y+h*0.4, z+k*0.034); }); return [(x0+x1)/2, y, z]; };
  pack(() => { const [x,y,z] = pylon(1.85, 0.17, 0.12, 0.72); add(box(0.62,0.06,0.085,0.012), rackM, x, y-0.03, z); [-0.2,0.2].forEach(d => [-1,1].forEach(k => { const s = add(box(0.03,0.07,0.012,0), steel, x+d, y-0.075, z+k*0.055); s.rotation.x = k*0.55; })); kab(x+0.72, y-0.185, z); REL.push([x+0.72, y-0.185, z]); }, 'bomb');
  pack(() => { const [x,y,z] = pylon(3.15, 0.15, 0.14, 0.7); add(box(0.86,0.06,0.3,0.012), rackM, x, y-0.03, z); add(box(0.16,0.08,0.1,0.01), ballD, x-0.34, y-0.02, z); [-1,1].forEach(k => { add(box(1.0,0.028,0.04,0), steel, x+0.02, y-0.074, z+k*0.115); khbpla(x+0.78, y-0.166, z+k*0.115); }); REL.push([x+0.78, y-0.166, z]); }, 'missile'); });

// ================= LANDING GEAR: tall and thin =================
function wheel(x, R, z, W, sd, bolts){ pack(() => {
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=5;i++){ const a = -PI/2+PI/2*i/5; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=5;i++){ const a = PI/2*i/5; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,30), tyreM, x, R, z); t.rotation.x = PI/2; [-0.26,-0.09,0.09,0.26].forEach(k => add(new THREE.TorusGeometry(R-0.006,0.011,5,30), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.95],[0,e]],20), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.02,0.02,0.03,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.02,8), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.46); h.rotation.x = PI/2; } }, 'wheel'); }
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.9,r*0.9,0.18,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
tag(() => { [1,-1].forEach(sd => { const xw = X(4.42), xt = X(4.12), R = 0.235, zw = 1.02*sd, zt = 0.235*sd, yt = bot(4.12)+0.1, A = V3(xt,yt,zt), E = V3(xw,R,zw-0.13*sd), Mx = A.clone().lerp(E, (yt-0.675)/(yt-R));
  wheel(xw, R, zw, 0.15, sd, 6); pack(() => { [0,1].forEach(k => { const b = add(cyl(R*0.42,R*0.42,0.014,18), k?whiteD:steel, xw, R, zw-sd*(0.09+0.02*k)); b.rotation.x = PI/2; }); add(box(0.09,0.09,0.05,0.008), darkM, xw+0.08, R+0.06, zw-0.105*sd); }, 'brake');
  rod(A, Mx, 0.04, white, 14).name = 'mainLeg'; rod(Mx, E, 0.028, chrome, 12, 0.026).name = 'mainLeg'; { const D = E.clone().sub(A).normalize(); rod(Mx.clone().addScaledVector(D,0.0), Mx.clone().addScaledVector(D,0.045), 0.046, whiteD, 14); rod(E.clone().addScaledVector(D,-0.07), E.clone().addScaledVector(D,0.03), 0.04, white, 12); }
  rod(E, V3(xw,R,zw+0.02*sd), 0.022, steel, 10); rod(A.clone().lerp(Mx,0.7), V3(X(3.62),bot(3.62)+0.04,0.17*sd), 0.017, whiteD, 8); rod(A.clone().lerp(Mx,0.55), V3(X(4.2),bot(4.2)+0.05,0.03*sd), 0.02, steel, 8);
  pack(() => { const p = Mx.clone().lerp(E,0.1), q = Mx.clone().lerp(E,0.92), m = p.clone().lerp(q,0.5).add(V3(0.13,0,0)); [[p,m],[m,q]].forEach(([a,b]) => rod(a,b,0.012,whiteD,8)); [p,m,q].forEach(v => { const c = add(cyl(0.017,0.017,0.06,8), steel); c.position.copy(v); c.rotation.x = PI/2; }); }, 'links');
  rod(Mx.clone().add(V3(-0.03,-0.02,0)), E.clone().add(V3(-0.035,0.02,0)), 0.007, gapM, 6);
  // leg door and well
  pack(() => { const D = E.clone().sub(A).normalize(), c = A.clone().lerp(Mx,0.62), N = V3(0,0,0).crossVectors(D,FWD).normalize(); if(N.z*sd < 0) N.negate(); const d = add(box(0.24,0.36,0.012,0), skin); _m4.makeBasis(FWD, D.clone().negate(), V3(0,0,0).crossVectors(FWD,D.clone().negate())); d.quaternion.setFromRotationMatrix(_m4); d.position.copy(c).addScaledVector(N,0.05); [-0.1,0.1].forEach(k => rod(c.clone().addScaledVector(D,k), c.clone().addScaledVector(D,k).addScaledVector(N,0.05), 0.01, steel, 6)); }, 'legDoor');
  patch(FS, rectQ(3.95,sd*2.2,4.55,sd*2.75), darkM, 0.006, 4, 4); loop(FS, rectQ(3.95,sd*2.2,4.55,sd*2.75), seamM, 0.012); });
  // nose leg with mudguard-free single wheel, behind the sensor ball
  const x = X(1.72), xw = X(1.8), R = 0.195, yb = bot(1.72); wheel(xw, R, 0, 0.12, 1, 5);
  rod(V3(x,yb+0.08,0), V3(x-0.02,0.7,0), 0.038, white, 14).name = 'noseLeg'; rod(V3(x-0.02,0.71,0), V3(x-0.035,0.46,0), 0.026, chrome, 12); rod(V3(x-0.018,0.745,0), V3(x-0.022,0.69,0), 0.044, whiteD, 14); pack(() => { add(box(0.09,0.05,0.2,0.01), white, x-0.04, 0.445, 0); [-1,1].forEach(k => { rod(V3(x-0.04,0.45,k*0.085), V3(xw,R,k*0.085), 0.017, white, 8, 0.02); }); const a = add(cyl(0.02,0.02,0.2,10), steel, xw, R, 0); a.rotation.x = PI/2; }, 'fork');
  rod(V3(x-0.015,0.82,0), V3(X(2.25),bot(2.25)+0.04,0), 0.017, whiteD, 8);
  pack(() => { const p = V3(x+0.02,0.69,0), q = V3(x+0.0,0.47,0), m = V3(x+0.11,0.58,0); [[p,m],[m,q]].forEach(([a,b]) => rod(a,b,0.011,whiteD,8)); [p,m,q].forEach(v => { const c = add(cyl(0.015,0.015,0.05,8), steel); c.position.copy(v); c.rotation.x = PI/2; }); }, 'links');
  pack(() => { const l = add(cyl(0.05,0.035,0.05,14), skinD, x+0.075, 0.84, 0); l.rotation.z = -PI/2; const g = add(cyl(0.043,0.043,0.012,14), mats.lamp, x+0.103, 0.84, 0); g.rotation.z = -PI/2; rod(V3(x,0.84,0), V3(x+0.06,0.84,0), 0.014, steel, 8); }, 'taxiLight');
  [1,-1].forEach(k => { const d = add(box(0.5,0.2,0.012,0), skin, X(1.95), bot(1.95)-0.075, k*0.15); d.rotation.x = -k*0.15; pack(() => [-0.17,0.17].forEach(u => rod(V3(X(1.95)+u,bot(1.95)-0.03,k*0.14), V3(X(1.95)+u,bot(1.95)+0.03,k*0.06), 0.009, steel, 6)), 'hinge'); }); patch(FS, rectQ(1.68,PI-0.32,2.0,PI+0.32), darkM, 0.006, 3, 4);
}, 'gear');
}});
