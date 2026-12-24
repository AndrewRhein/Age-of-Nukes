// Orlan-10 scout drone: 2 m long, 3.1 m span, 0.76 m high on its ground cradle. Nose +X, up +Y, right +Z, metres, ground y = 0.
// PROPELLER: group 'propeller', userData.part 'prop', centre (0.92, 0.324, 0), axis X, radius 0.25
// CAMERA BALL centre (0.45, 0.151, 0), radius 0.055
// The cradle is tagged 'gear' and lies wholly below 23% of the height, so it is hidden in flight. The unarmed drone has no weapon point.
registerVehicle({ id:'ru-orlan10', name:'Orlan-10', nation:'Russia', role:'Scout drone', build(K){
const XN = 5, X = s => XN - s;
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
const skin = paint(0x939a9c, S_({roughness:0.66})), skinD = paint(0x828a8d, S_({roughness:0.68})), skinL = paint(0x9ea4a5, S_({roughness:0.62})), diel = paint(0xa6aaa9, S_({roughness:0.6}));
const glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), white = M(0x9aa0a2, S_({roughness:0.5})), whiteD = M(0x858b8e, S_({roughness:0.55})), chrome = M(0xc4c8ca, S_({roughness:0.24, metalness:0.65})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x17191b, S_({roughness:0.95})), bootM = M(0x54595d, S_({roughness:0.8})), propM = M(0x232526, S_({roughness:0.6})), burnt = M(0x3a3733, S_({roughness:0.6, metalness:0.4}));
const ballM = M(0x3f4447, S_({roughness:0.5})), ballD = M(0x2b2f32, S_({roughness:0.6})), redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
const UP = V3(0,1,0), FWD = V3(1,0,0);
function blade(S, a, b, h=0.2, L=0.2){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.62,h],[-L*0.15,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); pack(() => { stick(g, skinD, S, a, b, -0.004, FWD); stick(box(L*1.3,0.012,0.06,0), skinD, S, a, b, 0.004, FWD); [-1,1].forEach(k => stick(cyl(0.008,0.008,0.01,6), gapM, S, a+k*L*0.57, b, 0.012)); }, 'antenna'); }
// a framed access panel: slightly darker sheet, joint line and a ring of quick-release fasteners
function hatch(S, s0, s1, a0, a1, o={}){ door(S, s0, s1, a0, a1, o.mat||null, 0.013); const n = Math.max(3, Math.round((s1-s0)/0.11)), da = (a1-a0)*0.1, ds = 0.035;
  [a0+da, a1-da].forEach(a => rivets(S, [s0+ds,a], [s1-ds,a], n, 0.0095)); [s0+ds, s1-ds].forEach(s => rivets(S, [s,a0+da*2.2], [s,a1-da*2.2], 2, 0.0095)); }

// Built at five times size so the small fittings stay easy to read, then scaled to real metres on the last line.
// ================= FUSELAGE: slim boxy body, tapering tail boom =================
const FT_ = [[0.52,1.62,0,0.27,0.28,2.3],[0.6,1.62,0,0.33,0.35,2.4],[0.8,1.615,0,0.39,0.425,2.7],[1.2,1.605,0,0.44,0.5,3.2],[1.7,1.6,0,0.465,0.54,3.8],[2.5,1.6,0,0.475,0.55,4],[4.9,1.6,0,0.475,0.55,4],[5.6,1.615,0,0.45,0.515,3.8],[6.3,1.67,0,0.375,0.43,3.4],[7.1,1.745,0,0.27,0.32,3],[8.0,1.8,0,0.2,0.235,2.7],[9.0,1.835,0,0.155,0.175,2.5],[9.62,1.85,0,0.12,0.135,2.4]];
const FS = pod(FT_, skin, 1, 48, true, [0.52,0.56,0.6,0.68,0.8,1,...stations(1.2,9.62,0.2)]); FS.mesh.name = 'fuselage';
const top = s => FS.pt(s,0).y, bot = s => FS.pt(s,PI).y, side = s => FS.pt(s,PI/2).z;
[1.55,2.45,3.2,5.05,6.2,7.4,8.3].forEach(s => { hoop(FS, s, 0, 2*PI, seamM, 0.015, 0.009); pack(() => [-0.06,0.06].forEach(d => rivets(FS, [s+d,0.05], [s+d,2*PI+0.05], 30, 0.012)), 'rivets'); });
[1,-1].forEach(k => { const A = a => k*a;
  { const ang = (s,y) => { let a = 0, c = PI; for(let i=0;i<34;i++){ const m = (a+c)/2; if(FS.pt(s,m).y > y) a = m; else c = m; } return k*(a+c)/2; }, SY = surface((s,y) => FS.pt(s,ang(s,y)), () => V3(0,0,k)); patch(SY, [[1.7,1.63],[7.3,1.7],[7.3,1.775],[1.7,1.735]], team, 0.012, 28, 3).name = 'team stripe'; }
  hatch(FS, 2.55, 3.1, A(1.0), A(1.38), {mat:skinL}); hatch(FS, 3.3, 4.2, A(1.0), A(1.38)); hatch(FS, 5.2, 6.05, A(0.95), A(1.38), {mat:skinD}); hatch(FS, 2.55, 3.1, A(1.85), A(2.2)); hatch(FS, 3.3, 4.2, A(1.85), A(2.2), {mat:skinD}); hatch(FS, 6.35, 7.2, A(1.85), A(2.25));
  // side-looking camera port, cooling louvres and gills
  pack(() => { stick(cyl(0.12,0.13,0.05,18), skinD, FS, 2.0, A(1.98), 0.005); stick(cyl(0.085,0.085,0.056,16), glassD, FS, 2.0, A(1.98), 0.008); }, 'side camera');
  pack(() => vent(FS, 1.33, A(2.0), 0.3, 0.24, 6), 'louvre'); pack(() => vent(FS, 5.62, A(2.0), 0.4, 0.24, 7), 'louvre');
  // latches along the wing joint and spring clips
  [2.75,3.55,4.6,5.4].forEach(s => pack(() => { stick(box(0.13,0.02,0.06,0), whiteD, FS, s, A(1.44), 0.012); stick(box(0.05,0.03,0.035,0), steel, FS, s, A(1.44), 0.026); }, 'latch'));
  len(FS, 1.6, 9.4, A(2.42), seamM, 0.012, 0.009); len(FS, 7.45, 9.4, A(1.0), seamM, 0.012, 0.009); rivets(FS, [1.7,A(2.36)], [7.3,A(2.36)], 50, 0.011); rivets(FS, [7.5,A(1.1)], [9.4,A(1.1)], 20, 0.01); });
[1,-1].forEach(k => number(FS, '37', k>0?6.8:6.45, k*1.32, k>0?-0.13:0.13, -k*0.13, gapM, 0.03));
// parachute hatch on the back, with release latch, hinge and riser covers
{ const S = FS, a = 0.62; patch(S, rectQ(5.25,-a,6.15,a), skinL, 0.02, 8, 12).name = 'parachute hatch'; loop(S, [...arc(-a,a,10).map(q => [5.25,q]), ...arc(a,-a,10).map(q => [6.15,q])], gapM, 0.024); [5.36,6.04].forEach(s => rivets(S, [s,-a*0.8], [s,a*0.8], 9, 0.012));
  pack(() => { [-0.4,0,0.4].forEach(q => { const c = stick(cyl(0.028,0.028,0.13,10), whiteD, S, 5.22, q, 0.028); c.rotateX(PI/2); }); stick(box(0.12,0.04,0.12,0.008), whiteD, S, 6.2, 0, 0.02); stick(cyl(0.03,0.03,0.05,10), redL, S, 6.2, 0, 0.034); [-1,1].forEach(k => line(S, [[5.25,k*0.7],[4.98,k*0.62]], skinD, 0.06, 0.018)); }, 'hatch latch'); }
// landing airbag door under the body
hatch(FS, 3.75, 4.85, PI-0.62, PI+0.62, {mat:skinD}); hoop(FS, 0.72, 0, 2*PI, seamM, 0.015, 0.009);

// ================= ENGINE: one-cylinder four-stroke in the nose =================
pack(() => { const y = top(1.1); add(box(0.36,0.06,0.3,0.01), darkM, X(1.08), y-0.01, 0); for(let i=0;i<6;i++) add(cyl(i<4?0.135:0.115,i<4?0.135:0.115,0.017,16), steel, X(1.08), y+0.035+i*0.034, 0); add(cyl(0.1,0.1,0.21,12), ballD, X(1.08), y+0.1, 0); add(box(0.24,0.06,0.14,0.012), steel, X(1.08), y+0.235, 0); add(cyl(0.026,0.026,0.08,8), white, X(1.08), y+0.29, 0); rod(V3(X(1.08),y+0.33,0), V3(X(1.45),top(1.45)+0.03,0.05), 0.014, gapM, 6); [-0.07,0.07].forEach(z => rod(V3(X(0.94),y-0.02,z), V3(X(0.98),y+0.23,z), 0.013, chrome, 8)); }, 'engine');
pack(() => { const a = V3(X(1.0),top(1.0)-0.02,0.12), P = [a, V3(X(1.02),1.98,0.42), V3(X(1.2),1.8,0.56), V3(X(1.5),1.76,0.57)]; for(let i=0;i<3;i++){ rod(P[i],P[i+1],0.035,burnt,10); add(new THREE.SphereGeometry(0.036,8,6), burnt, P[i+1].x,P[i+1].y,P[i+1].z); } alongX(lathe([[0,-0.62],[0.045,-0.6],[0.075,-0.52],[0.075,-0.08],[0.04,0],[0,0]],14), burnt, X(1.48), 1.76, 0.57); [2.0,1.62].forEach(s => rod(V3(X(s),1.76,0.57), V3(X(s),1.76,0.42), 0.02, steel, 8)); rod(V3(X(2.08),1.76,0.57), V3(X(2.2),1.72,0.6), 0.024, burnt, 8); }, 'exhaust');
pack(() => { [1,-1].forEach(k => { const e = add(new THREE.SphereGeometry(0.1,14,8), darkM, X(0.6), 1.62, k*0.17); e.scale.set(0.45,1.1,0.8); }); }, 'cooling holes');
{ const g = K.group(X(0.4), 1.62, 0, root); g.name = 'propeller'; g.userData.part = 'prop';
  const HX = X(0.4), L = pack(() => { alongX(lathe([[0,-0.14],[0.16,-0.14],[0.175,-0.08],[0.165,0.02],[0.13,0.2],[0.075,0.33],[0,0.4]],22), skinD, HX, 1.62, 0); alongX(cyl(0.178,0.178,0.02,22), gapM, HX-0.12, 1.62, 0);
    [0,PI].forEach(a => { const ax = 0.95+a, st = [[0.08,0.09,0.07,1.0],[0.2,0.13,0.055,0.85],[0.45,0.19,0.04,0.55],[0.75,0.17,0.028,0.38],[1.05,0.125,0.018,0.29],[1.2,0.08,0.012,0.26],[1.25,0.03,0.008,0.25]], ring = ([r,w,t,p]) => Array.from({length:12},(_,i) => { const u = 2*PI*i/12, c = Math.cos(u)*w/2, d = Math.sin(u)*t/2; return V3(-(c*Math.sin(p)+d*Math.cos(p)), r, c*Math.cos(p)-d*Math.sin(p)).applyAxisAngle(FWD, ax).add(V3(HX,1.62,0)); });
      add(loft(st.map(ring), {cap0:true, cap1:true}), propM); add(loft([[1.1,0.119,0.021,0.28],[1.15,0.106,0.019,0.27]].map(ring), {cap0:true,cap1:true}), whiteD); }); }, 'propeller');
  L.forEach(m => { root.remove(m); m.geometry.translate(-g.position.x,-g.position.y,-g.position.z); g.add(m); }); }

// ================= WING on a low saddle, upturned tips =================
const WY = 2.3;
pack(() => { const st = [2.95,3.1,3.3,4.8,5.0,5.12], w = pchip([[2.95,0.05],[3.12,0.2],[3.4,0.33],[4.7,0.32],[5.12,0.12]]), h = pchip([[2.95,2.13],[3.12,2.2],[3.4,2.3],[4.4,2.29],[5.12,2.16]]); add(loft(st.flatMap((s,i,a) => i ? stations(a[i-1],s,0.12).slice(1) : [s]).map(s => arc(0,PI,14).map(a => V3(X(s), 2.08+(h(s)-2.04)*Math.pow(Math.sin(a),0.5), w(s)*Math.cos(a)))), {closed:false}), skin); }, 'wing saddle');
[1,-1].forEach(sd => {
  const W = lifting({O:V3(X(3.2),WY,0), B:V3(0,0.022,sd), C:UP, le:[[0,0.04],[5.2,0.04],[7.0,0.22]], te:[[0,1.56],[5.2,1.56],[7.0,1.44]], th:[[0,0.2],[5.2,0.19],[7.0,0.14]], n:12, mat:skin, name:'wing'});
  const an = 0.95, B = V3(0,Math.sin(an),sd*Math.cos(an)), P = W.pt(0,6.97,0);
  const G = lifting({O:V3(P.x,P.y,P.z), B, C:V3(0,Math.cos(an),-sd*Math.sin(an)), le:[[0,0],[1.0,0.42],[1.24,0.6],[1.3,0.74]], te:[[0,1.22],[1.0,1.3],[1.24,1.31],[1.3,1.26]], th:[[0,0.13],[1.0,0.07],[1.3,0.02]], n:6, mat:skin, name:'winglet'});
  [W.top,W.bot].forEach(S => { patch(S, rectQ(0.003,0.6,0.055,6.9), bootM, 0.005, 4, 14, 2); span(W, S, 0.76, 3.6, 6.7, gapM, 0.022); [3.6,6.7].forEach(b => chord(S, b, 0.76, 0.995, gapM, 0.016)); [0.6,2.6].forEach(b => chord(S, b, 0.02, 0.995, gapM, 0.018)); [1.5,3.55,4.6,5.7,6.6].forEach(b => { chord(S, b, 0.06, 0.74, seamM, 0.012); rivets(S, [0.14,b+0.06], [0.7,b+0.06], 9, 0.012); }); [0.17,0.7].forEach(t => [[0.7,2.5],[2.7,6.8]].forEach(([a,b]) => rivets(S, [t,a], [t,b], Math.round((b-a)/0.13), 0.012)));
    patch(S, rectQ(0.004,5.95,0.992,6.25), team, 0.0095, 14, 2, 2).name = 'team wing band'; });
  pack(() => [0.15,0.5,0.8].forEach(t => [2.52,2.68].forEach(b => stick(cyl(0.03,0.03,0.012,8), gapM, W.top, t, b, 0.006))), 'joint bolts');
  // aileron servo, horn and pushrod; hinges
  pack(() => { const S = W.bot; stick(box(0.24,0.04,0.12,0.01), skinD, S, 0.56, 5.1, 0.014); const a = S.pt(0.62,5.18).add(V3(0,-0.06,0)), b = S.pt(0.8,5.18).add(V3(0,-0.09,0)); rod(a, b, 0.011, steel, 6); rod(S.pt(0.62,5.18).add(V3(0,0.02,0)), a, 0.014, white, 6); rod(S.pt(0.8,5.18).add(V3(0,0.02,0)), b, 0.014, white, 6); }, 'servo');
  [3.85,5.1,6.4].forEach(b => { const p = W.bot.pt(0.77,b); add(box(0.16,0.035,0.05,0), skinD, p.x, p.y, p.z).name = 'hinge'; });
  [G.top,G.bot].forEach(S => { span(G, S, 0.72, 0.15, 1.05, seamM, 0.014); rivets(S, [0.16,0.2], [0.2,1.0], 7, 0.011); }); chord(W.top, 6.95, 0.02, 0.98, gapM, 0.016);
  { const q = G.pt(0.35,1.27,0); add(box(0.14,0.06,0.05,0), sd>0?grnL:redL, q.x, q.y, q.z).name = 'tip light'; }
  if(sd > 0) pack(() => { const p = W.pt(0,4.2,0); rod(p.clone().add(V3(-0.08,0,0)), p.clone().add(V3(0.55,0,0)), 0.024, whiteD, 8, 0.018); rod(p.clone().add(V3(0.5,0,0)), p.clone().add(V3(0.72,0,0)), 0.011, chrome, 8); }, 'pitot');
});

// ================= TAIL: swept fin, tailplane on the boom =================
{ const FIN = lifting({O:V3(X(8.05),1.88,0), B:UP, C:V3(0,0,1), le:[[0,0],[0.25,0.22],[1.6,0.92],[1.8,1.08],[1.88,1.28]], te:[[0,1.6],[1.6,1.86],[1.8,1.88],[1.88,1.84]], th:[[0,0.13],[1.6,0.08],[1.88,0.025]], n:7, mat:skin, name:'fin'});
  [FIN.top,FIN.bot].forEach(S => { span(FIN, S, 0.66, 0.2, 1.7, gapM, 0.02); [0.2,1.7].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.016)); [0.2,0.58].forEach(t => rivets(S, [t,0.3], [t,1.65], 13, 0.011)); patch(S, rectQ(0.004,1.2,0.992,1.45), team, 0.0095, 12, 2, 2).name = 'team fin band'; });
  pack(() => { const p = FIN.pt(0.62,0.45,1); add(box(0.2,0.09,0.05,0.008), skinD, p.x+0.05, p.y, p.z+0.01); rod(p.clone().add(V3(0,0,0.05)), p.clone().add(V3(-0.32,0,0.07)), 0.011, steel, 6); rod(p.clone().add(V3(-0.32,0,-0.03)), p.clone().add(V3(-0.32,0,0.08)), 0.014, white, 6); }, 'rudder servo');
  rod(FIN.pt(0.5,1.86,0), FIN.pt(0.5,1.86,0).add(V3(-0.06,0.05,0)), 0.03, redL, 8);
  [1,-1].forEach(sd => { const H = lifting({O:V3(X(8.25),1.87,0), B:V3(0,0.03,sd), C:UP, le:[[0,0],[2.0,0.34],[2.2,0.42],[2.28,0.56]], te:[[0,1.22],[2.0,1.18],[2.2,1.16],[2.28,1.08]], th:[[0,0.13],[2.0,0.08],[2.28,0.025]], n:8, mat:skin, name:'tailplane'});
    [H.top,H.bot].forEach(S => { span(H, S, 0.66, 0.3, 2.1, gapM, 0.02); [0.3,2.1].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.016)); [0.2,0.58].forEach(t => rivets(S, [t,0.35], [t,2.05], 16, 0.011)); [0.9,1.5].forEach(b => rivets(S, [0.25,b], [0.55,b], 4, 0.011)); });
    pack(() => { const p = H.bot.pt(0.6,0.7); add(box(0.2,0.05,0.09,0.008), skinD, p.x+0.05, p.y-0.01, p.z); rod(p.clone().add(V3(0,-0.05,0.03*sd)), p.clone().add(V3(-0.3,-0.07,0.03*sd)), 0.011, steel, 6); rod(p.clone().add(V3(-0.3,0.03,0.03*sd)), p.clone().add(V3(-0.3,-0.08,0.03*sd)), 0.014, white, 6); }, 'elevator servo'); });
  // tail cone
  pack(() => { const c = alongX(lathe([[0,-0.13],[0.05,-0.11],[0.1,-0.04],[0.125,0]],16), skinD, X(9.6), 1.85, 0); }, 'tail cone'); }

// ================= AERIALS =================
const whip = (s, a, h, lean) => pack(() => { const p = FS.pt(s,a), N = FS.nrm(s,a); stick(cyl(0.04,0.055,0.05,10), darkM, FS, s, a, 0.02); rod(p.clone().addScaledVector(N,0.03), p.clone().addScaledVector(N,h).add(V3(-lean,0,0)), 0.013, darkM, 6, 0.007); }, 'aerial');
whip(6.75, 0, 0.75, 0.22); whip(7.6, 0, 0.5, 0.15); [0.6,-0.6].forEach(a => whip(6.6, PI+a, 0.42, 0.3)); blade(FS, 2.1, 0, 0.24, 0.2); blade(FS, 7.15, PI, 0.24, 0.2);
pack(() => { stick(cyl(0.13,0.145,0.05,18), diel, FS, 2.7, 0, 0.02); stick(cyl(0.1,0.13,0.02,18), diel, FS, 2.7, 0, 0.055); }, 'satnav'); stick(cyl(0.05,0.06,0.05,12), redL, FS, 1.72, 0, 0.02).name = 'beacon';

// ================= CAMERA BALL below, ahead of the wing =================
const BX = X(2.75), BR = 0.275, BY = 0.755;
pack(() => { const b = bot(2.75); add(cyl(0.3,0.33,0.07,24), skinD, BX, b-0.01, 0); add(cyl(0.25,0.25,0.07,24), ballM, BX, b-0.055, 0); add(cyl(0.262,0.262,0.014,24), glassD, BX, b-0.05, 0); add(cyl(0.255,0.255,0.014,24), ballD, BX, b-0.07, 0); [1,-1].forEach(k => { add(box(0.18,0.3,0.05,0.01), ballM, BX, BY+0.12, k*(BR+0.005)); const c = add(cyl(0.1,0.1,0.06,16), ballM, BX, BY, k*(BR+0.008)); c.rotation.x = PI/2; const d = add(cyl(0.05,0.05,0.076,12), ballD, BX, BY, k*(BR+0.01)); d.rotation.x = PI/2; });
  add(new THREE.SphereGeometry(BR,26,18), ballM, BX, BY, 0); const D = V3(Math.cos(0.42),-Math.sin(0.42),0), u = V3(Math.sin(0.42),Math.cos(0.42),0);
  [[-0.085,0.03,0.09],[0.1,0.06,0.066],[0.09,-0.085,0.042]].forEach(([z,h,r]) => { const e = V3(BX,BY,0).addScaledVector(u,h).add(V3(0,0,z)), d0 = Math.sqrt(BR*BR-h*h-z*z); [[r*1.22,-0.05,0.018,ballD],[r,-0.03,0.023,glassD]].forEach(([q,a,b,m]) => rod(e.clone().addScaledVector(D,d0+a), e.clone().addScaledVector(D,d0+b), q, m, 18)); }); }, 'sensor ball').forEach(m => m.name = 'sensorBall');

// ================= CATAPULT LUGS (stay on the body) and the ground cradle (hidden in flight) =================
const LUG = [1.75,5.35];
LUG.forEach(s => [1,-1].forEach(k => pack(() => { const b = bot(s); add(box(0.2,b-0.82,0.05,0.01), skinD, X(s), (b+0.82)/2+0.03, k*0.24); const c = add(cyl(0.035,0.035,0.09,10), steel, X(s), 0.86, k*0.24); c.rotation.x = PI/2; }, 'lug')));
tag(() => { LUG.forEach((s,i) => { const x = X(s); pack(() => { [1,-1].forEach(k => { rod(V3(x,0.76,k*0.38), V3(x+(i?-0.22:0.22),0.045,k*0.95), 0.036, ballM, 10); const f = add(cyl(0.085,0.1,0.045,12), darkM, x+(i?-0.22:0.22), 0.0225, k*0.95); add(box(0.24,0.05,0.12,0.01), tyreM, x, 0.79, k*0.24); rod(V3(x,0.76,k*0.36), V3(x,0.76,k*0.4), 0.045, steel, 10); }); rod(V3(x,0.76,-0.38), V3(x,0.76,0.38), 0.036, ballM, 10); rod(V3(x+(i?-0.12:0.12),0.37,-0.692), V3(x+(i?-0.12:0.12),0.37,0.692), 0.024, ballM, 8); }, 'cradle'); });
  [1,-1].forEach(k => rod(V3(X(LUG[0])+0.12,0.37,k*0.692), V3(X(LUG[1])-0.12,0.37,k*0.692), 0.026, ballM, 8)); pack(() => [1,-1].forEach(k => rod(V3(X(LUG[0]),0.74,k*0.392), V3(X(2.7),0.37,k*0.692), 0.016, steel, 6)), 'brace'); }, 'gear');
root.scale.setScalar(0.2);
}});
