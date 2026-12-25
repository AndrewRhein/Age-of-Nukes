// Shahed-136: 3.5 m long, 2.5 m span, delta-wing one-way attack drone. Nose +X, up +Y, right +Z, metres. It rests on its belly fins at y = 0. s = metres aft of the nose.
// PROPELLER: group 'propeller', userData.part 'prop', centre (-1.60, 0.36, 0), axis X, radius 0.42, two blades
registerVehicle({ id:'ir-shahed136', name:'Shahed-136', nation:'Iran', role:'One-way attack drone', build(K){
const XN = 1.75, X = s => XN - s;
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
const seamM = M(0x5d574c, S_({roughness:0.85})), gapM = M(0x37342e, S_({roughness:0.9})), fastM = M(0x6a6457, smooth);
const skin = paint(0xa8a396, S_({roughness:0.66})), skinD = paint(0x938e81, S_({roughness:0.68})), skinL = paint(0xb0ab9e, S_({roughness:0.62})), diel = paint(0xb8b3a5, S_({roughness:0.6}));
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
// ================= BODY: pointed nose cone, round belly, blunt firewall at the rear =================
const Y0 = 0.36;
const FS = pod([[0,Y0,0,0.004,0.004],[0.05,Y0,0,0.022,0.022],[0.2,Y0,0,0.068,0.07],[0.45,Y0,0,0.13,0.135],[0.8,Y0,0,0.195,0.205],[1.2,Y0,0,0.24,0.25],[1.7,Y0,0,0.255,0.265],[2.3,Y0,0,0.25,0.255],[2.7,Y0,0,0.225,0.225],[2.92,Y0,0,0.20,0.195]].map((r,i) => [...r, 2+Math.min(0.3,i*0.05)]), skin, 1, 40, true, [0,0.02,0.05,0.1,0.16,0.24,0.34,0.46,0.6,...stations(0.75,2.92,0.13)]); FS.mesh.name = 'body';
const top = s => FS.pt(s,0).y, bot = s => FS.pt(s,PI).y;
patch(FS, rectQ(0.015,0,0.40,2*PI), diel, 0.003, 10, 30).name = 'nose cap';
[0.41,1.05,1.75,2.72].forEach(s => { hoop(FS, s, 0, 2*PI, seamM, 0.012, 0.004); pack(() => [-0.03,0.03].forEach(d => rivets(FS, [s+d,0.05], [s+d,2*PI+0.05], 24, 0.005)), 'rivets'); });
[1,-1].forEach(k => { const A = a => k*a; len(FS, 0.42, 1.0, A(1.55), seamM, 0.008, 0.004);
  door(FS, 1.12, 1.68, A(0.12), A(0.72), skinL, 0.011); rivets(FS, [1.16,A(0.18)], [1.64,A(0.18)], 7, 0.007); rivets(FS, [1.16,A(0.66)], [1.64,A(0.66)], 7, 0.007);
  door(FS, 1.85, 2.3, A(0.12), A(0.66), null, 0.011); rivets(FS, [1.89,A(0.18)], [2.26,A(0.18)], 6, 0.007); rivets(FS, [1.89,A(0.6)], [2.26,A(0.6)], 6, 0.007);
  door(FS, 1.2, 1.9, A(2.35), A(2.95), skinD, 0.011); door(FS, 2.05, 2.6, A(2.35), A(2.95), null, 0.011);
  pack(() => vent(FS, 2.52, A(0.42), 0.2, 0.085, 6), 'louvre'); });
// satellite navigation antennas on the back, filler cap, lifting eyes
pack(() => { [[2.0,0.0],[2.12,0.0],[2.0,0.35],[2.12,0.35],[2.0,-0.35],[2.12,-0.35]].forEach(([s,a]) => { stick(cyl(0.032,0.036,0.014,12), skinD, FS, s, a, 0.008); stick(cyl(0.024,0.024,0.01,12), diel, FS, s, a, 0.016); }); }, 'antennas');
pack(() => { stick(cyl(0.05,0.055,0.012,14), skinD, FS, 1.4, 0, 0.006); stick(cyl(0.032,0.032,0.014,12), gapM, FS, 1.4, 0, 0.009); [0.95,2.4].forEach(s => { const t = stick(new THREE.TorusGeometry(0.02,0.006,6,12), steel, FS, s, 0, 0.012); }); }, 'filler');
pack(() => { const p = FS.pt(0.72,0.95), N = FS.nrm(0.72,0.95), q = p.clone().addScaledVector(N,0.06); rod(p.clone().addScaledVector(N,-0.01), q, 0.01, skinD, 8); rod(q.clone().add(V3(-0.02,0,0)), q.clone().add(V3(0.2,0,0)), 0.007, steel, 8, 0.004); }, 'pitot');

// ================= CROPPED DELTA WING =================
const HS = 1.225, TE = 2.98;
const WG = [1,-1].map(sd => {
  const W = lifting({O:V3(XN,Y0,0), B:V3(0,0,sd), C:UP, le:[[0,0.46],[0.17,0.68],[0.44,1.24],[HS-0.02,2.32],[HS,2.36]], te:[[0,TE-0.08],[0.24,TE-0.08],[0.27,TE],[HS,TE+0.02]], th:[[0,0.42],[0.17,0.40],[0.3,0.29],[0.5,0.175],[HS-0.02,0.075],[HS,0.06]], n:12, mat:skin, name:'wing'});
  const T = W.top, U = W.bot, e = b => W.f(2.70,b);
  [T,U].forEach((S,u) => { span(W, S, e, 0.3, 1.17, gapM, 0.016); [0.3,0.735,1.17].forEach(b => line(S, stations(2.70,TE-0.005,0.08).map(s => [W.f(s,b),b]), gapM, 0.014, 0.008));
    [0.52,0.84].forEach(b => line(S, stations(W.le(b)+0.06,2.68,0.15).map(s => [W.f(s,b),b]), seamM, 0.009, 0.006));
    line(S, stations(0.3,1.17,0.12).map(b => [W.f(2.36+(b>1.15?0.06:0),b),b]), seamM, 0.009, 0.006); line(S, stations(0.36,1.18,0.1).map(b => [0.06+0.03*b,b]), seamM, 0.009, 0.005);
    [2.40,2.66].forEach(s => rivets(S, [W.f(s,0.36),0.36], [W.f(s,1.12),1.12], 14, 0.006)); [0.49,0.55,0.81,0.87].forEach(b => rivets(S, [W.f(W.le(b)+0.16,b),b], [W.f(2.32,b),b], 8, 0.006));
    const st = [], m = 12; patch(S, rectQ(0.004,0.93,0.994,1.005), team, 0.0075, 18, 3, 2).name = 'team wing stripe'; });
  { const q = [[W.f(1.95,0.42),0.42],[W.f(1.95,0.62),0.62],[W.f(2.25,0.62),0.62],[W.f(2.25,0.42),0.42]]; patch(U, q, skinD, 0.005, 3, 3); loop(U, q, seamM, 0.009); }
  // elevon horns and pushrods
  [0.5,0.95].forEach(b => pack(() => { const p = W.pt(W.f(2.74,b),b,-1), q = W.pt(W.f(2.5,b),b,-1); add(box(0.07,0.045,0.012,0), skinD, p.x, p.y-0.018, p.z); add(box(0.09,0.03,0.035,0), skinD, q.x, q.y-0.008, q.z); rod(V3(q.x,q.y-0.018,q.z), V3(p.x,p.y-0.034,p.z), 0.005, steel, 6); }, 'pushrod'));
  [0.42,0.62,0.86,1.06].forEach(b => { const p = W.pt(W.f(2.70,b),b,1); add(box(0.06,0.016,0.022,0), skinD, p.x, p.y-0.001, p.z).name = 'hinge'; });
  // tip fins standing above and below
  const zf = (HS+0.006)*sd; [[1,0.44,0.62],[-1,Y0,0.52]].forEach(([u,h]) => { const F = lifting({O:V3(XN,Y0,zf), B:V3(0,u,0), C:V3(0,0,sd), le:[[0,2.27],[h*0.96,u>0?2.62:2.52],[h,u>0?2.66:2.56]], te:[[0,3.08],[h*0.96,3.14],[h,3.12]], th:[[0,0.048],[h*0.9,0.036],[h,0.022]], n:5, mat:skin, name:'tip fin'});
    [F.top,F.bot].forEach(S => { line(S, stations(0.03,h*0.97,0.1).map(b => [0.68,b]), seamM, 0.01, 0.005); rivets(S, [0.62,0.05], [0.62,h*0.93], 6, 0.006); rivets(S, [0.12,0.05], [0.14,h*0.93], 6, 0.006); }); });
  pack(() => { const a = add(box(0.62,0.05,0.062,0.012), skinD, X(2.70), Y0, HS*sd); [-0.24,-0.08,0.08,0.24].forEach(d => { const c = add(cyl(0.009,0.009,0.074,6), gapM, X(2.70)+d, Y0, HS*sd); c.rotation.x = PI/2; }); }, 'fin joint');
  return W;
});

// ================= REAR ENGINE: flat four with bare finned cylinders =================
const PX = X(3.35), PY = Y0;
alongX(cyl(0.185,0.20,0.03,28), skinD, X(2.925), PY, 0).name = 'firewall';
pack(() => { alongX(lathe([[0.0,-0.02],[0.105,-0.02],[0.11,0.1],[0.095,0.28],[0.06,0.33],[0,0.33]].map(([r,x]) => [r,-x]).reverse(),16), burnt, X(2.93), PY, 0);
  add(box(0.25,0.05,0.12,0.01), steel, X(3.07), PY+0.105, 0); add(box(0.22,0.045,0.11,0.01), burnt, X(3.07), PY-0.11, 0);
  [1,-1].forEach(sd => [3.02,3.17].forEach(s => { const x = X(s) - (sd>0?0.012:-0.012), cy = (r,l,z,m,n=14) => { const c = add(cyl(r,r,l,n), m, x, PY, z); c.rotation.x = PI/2; return c; };
    cy(0.044,0.16,sd*0.17,steel); for(let i=0;i<7;i++) cy(0.062,0.007,sd*(0.115+i*0.019),burnt); const h = add(box(0.115,0.12,0.045,0.01), steel, x, PY, sd*0.265); [-0.03,0,0.03].forEach(d => add(box(0.12,0.01,0.05,0), burnt, x, PY+d, sd*0.268)); rod(V3(x,PY,sd*0.28), V3(x,PY,sd*0.315), 0.012, darkM, 8);
    rod(V3(x,PY+0.02,sd*0.312), V3(x*0.5+X(2.95)*0.5,PY+0.10,sd*0.13), 0.006, darkM, 6); const e = new THREE.CatmullRomCurve3([V3(x,PY-0.05,sd*0.25), V3(x,PY-0.12,sd*0.24), V3(x-0.05,PY-0.15,sd*0.19), V3(X(3.24),PY-0.16,sd*0.16)]); add(new THREE.TubeGeometry(e,8,0.018,8,false), burnt); }));
  [1,-1].forEach(sd => { rod(V3(X(3.05),PY-0.16,sd*0.16), V3(X(3.30),PY-0.165,sd*0.16), 0.026, burnt, 10); });
}, 'engine');
propeller(PX, PY, 0.42, 2, PI/2, () => { alongX(cyl(0.06,0.06,0.05,16), steel, PX+0.045, PY, 0); alongX(lathe([[0,-0.15],[0.02,-0.147],[0.045,-0.12],[0.062,-0.07],[0.068,-0.02],[0.068,0.02]],20), skinD, PX, PY, 0); },
  [[0.03,0.05,0.045,0.9],[0.08,0.07,0.032,0.75],[0.16,0.088,0.022,0.55],[0.26,0.084,0.015,0.4],[0.36,0.066,0.01,0.32],[0.41,0.04,0.007,0.28],[0.42,0.02,0.005,0.28]], [[0.355,0.07,0.013,0.32],[0.385,0.057,0.011,0.3]]);
}});
