// Sukhoi Su-25SM3: 15.5 m long over the air-data booms, 14.4 m span over the wingtip pods, 4.8 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the boom tip.
// GUN MUZZLE (x, y, z): (5.72, 1.47, -0.25), firing along +X
// WEAPON POINTS: rocket pod noses (0.24, 1.87, +-2.95) and (-0.12, 1.85, +-4.75); missile noses (0.56, 1.92, +-3.85); bomb noses (0.48, 1.96, +-2.05); R-73 noses (0.07, 2.04, +-5.65)
// NOZZLE EXIT CENTRES: (-6.05, 1.88, +-0.79), radius 0.28
registerVehicle({ id:'ru-su25', name:'Sukhoi Su-25SM3', nation:'Russia', role:'Armoured ground attack jet', build(K){
const XN = 7.75, X = s => XN - s;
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

// ---------------- paint ----------------
const S_ = (o={}) => Object.assign({flatShading:false}, o), smooth = S_();
const seamM = M(0x33362f, S_({roughness:0.85})), seamB = M(0x59666d, S_({roughness:0.85})), gapM = M(0x24272a, S_({roughness:0.9})), fastM = M(0x474b40, smooth);
const skin = paint(0x737a5a, S_({roughness:0.68})), skinL = paint(0x6d7457, S_({roughness:0.66})), skinD = paint(0x5f6650, S_({roughness:0.7})), frameM = paint(0x5a614b, smooth);
const camoA = paint(0x5f5644, S_({roughness:0.68})), camoB = paint(0x414c37, S_({roughness:0.68})), under = paint(0x90a1ab, S_({roughness:0.64})), underD = paint(0x83949e, S_({roughness:0.66})), diel = paint(0x4b5348, S_({roughness:0.62}));
const glassM = M(0x191f25, S_({roughness:0.16, metalness:0.45})), glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4}));
const white = M(0x9aa09c, S_({roughness:0.5})), whiteD = M(0x858b84, S_({roughness:0.55})), chrome = M(0xc9cccd, S_({roughness:0.22, metalness:0.7})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x15171a, S_({roughness:0.95})), ductM = M(0x4a5054, S_({roughness:0.85})), bayM = M(0x767b74, S_({roughness:0.8})), bladeM = M(0x6e7376, S_({roughness:0.4, metalness:0.5}));
const nozM = M(0x4e4b46, S_({roughness:0.45, metalness:0.55})), nozD = M(0x221f1c, S_({roughness:0.85})), burnt = M(0x3a3733, S_({roughness:0.6, metalness:0.4}));
const redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));
const MW = M(0x666c6a, S_({roughness:0.55})), MD = M(0x5f6465, S_({roughness:0.6})), bombM = paint(0x59604f, S_({roughness:0.7})), podM = paint(0x5f665d, S_({roughness:0.62})), podD = paint(0x4f554e, S_({roughness:0.66}));
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function hsh(i,j,k){ let h = Math.imul(i,374761393) ^ Math.imul(j,668265263) ^ Math.imul(k,1274126177); h = Math.imul(h ^ (h>>>13), 1103515245); h ^= h>>>16; return (h>>>0)/4294967296; }
function noise(x,y,z,lin){ const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), S = t => lin ? t : t*t*(3-2*t), u = S(x-xi), v = S(y-yi), w = S(z-zi); let r = 0;
  for(let a=0;a<2;a++) for(let b=0;b<2;b++) for(let c=0;c<2;c++) r += hsh(xi+a,yi+b,zi+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w); return r; }
function sheet(quads, S, mat, lift, cls){ if(!quads.length) return; const pos = [], uv = [], idx = [];
  quads.forEach(q => { const b = pos.length/3, C = S.pt(...q[0]).add(S.pt(...q[2])).multiplyScalar(0.5); let nn = null; q.forEach(([a,c]) => { const N = S.nrm(a,c); nn = nn||N; const p = S.pt(a,c).addScaledVector(N,lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3); });
    for(let i=1;i<q.length-1;i++) idx.push(b,b+i,b+i+1); const A = V3(...pos.slice(b*3,b*3+3)), E = V3(...pos.slice(b*3+3,b*3+6)), F = V3(...pos.slice(b*3+6,b*3+9)); if(E.sub(A).cross(F.sub(A)).dot(nn) < 0) for(let i=0;i<q.length-2;i++){ const k = idx.length-3*(q.length-2)+i*3, t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; } });
  // smooth normals straight from the skin
  const g = geom(pos,uv,idx), n = g.attributes.normal; let i = 0; quads.forEach(q => q.forEach(([a,c]) => { const N = S.nrm(a,c); if(N.lengthSq() > 0.5) n.setXYZ(i,N.x,N.y,N.z); i++; })); const m = add(g, mat); m.name = 'camo'; m.castShadow = false; return m; }
// hard-edged colour areas: field(s,b) above level[i] is painted mats[i]
function areas(S, s0, s1, ds, b0, b1, db, map, fields, mats){ const ns = Math.ceil((s1-s0)/ds), nb = Math.ceil((b1-b0)/db);
  fields.forEach((f,k) => { const Q = [], g = Array.from({length:ns+1},(_,i) => Array.from({length:nb+1},(_,j) => { const s = lerp(s0,s1,i/ns), b = lerp(b0,b1,j/nb); return [s,b,f(s,b)]; }));
    for(let i=0;i<ns;i++) for(let j=0;j<nb;j++){ const c = [g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]], q = []; c.forEach((p,n) => { const o = c[(n+1)%4]; if(p[2] > 0) q.push(p); if((p[2] > 0) !== (o[2] > 0)){ const t = p[2]/(p[2]-o[2]); q.push([lerp(p[0],o[0],t),lerp(p[1],o[1],t)]); } });
      if(q.length > 2){ const m = q.map(p => map(p[0],p[1])); if(Math.max(...m.map(p => p[0]))-Math.min(...m.map(p => p[0])) > 1e-3) Q.push(m); } }
    sheet(Q, S, mats[k], 0.0035+0.0015*k); }); }
const onWing = W => (s,b) => [Math.max(0.004, Math.min(0.994, W.f(s,b))), b];
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
function finSet(x, y, z, n, a0, r, pts, th, mat){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); for(let i=0;i<n;i++){ const a = a0+2*PI*i/n, g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); g.translate(0,r,-th/2); g.rotateX(a); add(g, mat, x, y, z); } }
// R-73: 2.93 m long, 0.17 m body
function r73(x, y, z){ alongX(lathe([[0.06,-2.93],[0.085,-2.86],[0.085,-0.34],[0.075,-0.16],[0.05,-0.05],[0,0]],16), MW, x, y, z); alongX(lathe([[0.0755,-0.165],[0.0505,-0.05],[0,0.002]],14), darkM, x, y, z); [-0.42,-0.8,-1.5,-2.2].forEach(d => alongX(cyl(0.087,0.087,0.025,16), MD, x+d, y, z)); alongX(cyl(0.05,0.05,0.03,12), darkM, x-2.93, y, z);
  finSet(x-0.42, y, z, 4, PI/4, 0.08, [[0.05,0],[0.02,0.08],[-0.05,0.08],[-0.05,0]], 0.01, MD); finSet(x-0.62, y, z, 4, PI/4, 0.08, [[0.13,0],[-0.02,0.17],[-0.12,0.17],[-0.12,0]], 0.012, MW); finSet(x-2.58, y, z, 4, PI/4, 0.08, [[0.32,0],[0.05,0.17],[-0.28,0.17],[-0.28,0]], 0.012, MW); }
const shape = (s,b,o) => noise(s/2.5+o, b/1.7+3.3, o*1.7)*0.74+noise(s/0.95+o*3, b/0.8+9, 4.5, true)*0.26;
const F2 = (sd,o=0,k=1) => [(s,b) => shape(s,b*k*sd,11+o)-0.52, (s,b) => shape(s,b*k*sd,37+o)-0.545], C2 = [camoA,camoB], id = (s,b) => [s,b];
const pw = (v,p) => Math.sign(v)*Math.pow(Math.abs(v),p);

// ================= FUSELAGE: slab-sided armoured body with rounded corners =================
const F = {
  top: pchip([[0.55,2.0],[0.6,2.05],[0.75,2.1],[1.1,2.19],[1.6,2.34],[2.2,2.53],[2.9,2.73],[3.4,2.84],[4.2,2.89],[5.2,2.93],[6,2.98],[7.5,3.0],[9.5,2.97],[11.5,2.92],[13,2.85],[14.2,2.76],[15,2.68],[15.35,2.6]]),
  bot: pchip([[0.55,1.8],[0.6,1.77],[0.75,1.73],[1.1,1.65],[1.6,1.56],[2.2,1.48],[2.9,1.42],[3.6,1.39],[5.2,1.38],[6,1.4],[7.5,1.45],[9.5,1.55],[11.5,1.68],[13,1.86],[14.2,2.06],[15,2.2],[15.35,2.28]]),
  hw: pchip([[0.55,0.12],[0.6,0.17],[0.75,0.22],[1.1,0.31],[1.6,0.405],[2.2,0.5],[2.9,0.575],[3.5,0.61],[4.2,0.65],[5.2,0.66],[6,0.64],[7.5,0.6],[9.5,0.55],[11.5,0.48],[13,0.4],[14.2,0.31],[15,0.23],[15.35,0.17]]),
  cy: s => lerp(F.bot(s),F.top(s),0.52), e: pchip([[0.55,2.3],[1.5,2.4],[3,2.7],[4.2,3.1],[10,3],[13,2.6],[15.35,2.2]]), end: 15.35 };
const FU = [1,-1].map(sd => surface((s,a) => { const c = Math.cos(a), p = 2/F.e(s), y = F.cy(s), k = pw(c,p); return V3(X(s), y + k*(k > 0 ? F.top(s)-y : y-F.bot(s)), F.hw(s)*pw(Math.sin(a),p)*sd); }, (s,a) => V3(0.02,Math.cos(a),Math.sin(a)*sd)));
const FS = FU[0], SPLIT = 1.78, FST = [0.55,0.57,0.6,0.66,0.75,0.9].concat(stations(1.1,F.end,0.2));
const ringU = (S,s,a0,a1,n) => arc(a0,a1,n).map(a => S.pt(s,a));
add(loft(FST.map(s => ringU(FS,s,-SPLIT,SPLIT,44)), {closed:false}), skin).name = 'fuselage';
add(loft(FST.map(s => ringU(FS,s,SPLIT,PI*2-SPLIT,30)), {closed:false}), under).name = 'fuselage';
// slanted laser window in the chisel nose tip, parachute housing cap at the tail
{ const r = s => ringU(FS,s,0,2*PI,28).slice(0,-1); add(loft([r(0.55), r(0.551)], {cap0:true}), glassD).name = 'laserWindow'; line(FS, arc(0,2*PI,28).map(a => [0.585,a]), frameM, 0.05, 0.008, 0.05);
  const T = pod([[15.3,2.44,0,0.17,0.165,2.2],[15.42,2.44,0,0.15,0.145,2.1],[15.5,2.44,0,0.09,0.09,2],[15.53,2.44,0,0.01,0.01,2]], diel, 1, 24); T.mesh.name = 'chuteCap'; }

// ================= CANOPY, HOOD AND SPINE =================
const CW = pchip([[3.28,0.3],[3.5,0.41],[3.95,0.49],[4.6,0.5],[5.1,0.47],[5.45,0.43],[6.1,0.36],[7,0.28],[8.6,0.15]]), CT = pchip([[3.28,2.86],[3.5,3.04],[3.95,3.36],[4.2,3.43],[4.6,3.455],[5.05,3.4],[5.45,3.27],[6.1,3.17],[7,3.09],[8.6,2.97]]);
const CAN = surface((s,q) => { const a = (1-q)*PI/2, yb = 2.72, e = s < 6 ? 0.66 : 0.8; return V3(X(s), yb+(CT(s)-yb)*Math.pow(Math.max(0,Math.sin(a)),e), CW(s)*pw(Math.cos(a),e)); }, (s,q) => V3(0.1,1,1.2*q));
const cr = s => arc(-1,1,30).map(q => CAN.pt(s,q));
add(loft([3.28,3.34,3.42,3.5,3.6,3.7,3.8,3.9,3.95,4.05,4.2,4.4,4.6,4.8,5.0].map(cr), {closed:false, cap0:false}), glassM).name = 'canopy';
add(loft([5.0,5.02,5.25,5.45,5.8,6.1,6.6,7,7.4,7.8,8.2,8.6].map(cr), {closed:false}), skin).name = 'hood';
{ const bow = (s,w,m=frameM,l=0.012) => line(CAN, arc(-0.97,0.97,20).map(q => [s,q]), m, w, l, 0.08);
  bow(3.96,0.1); bow(4.98,0.09); bow(5.4,0.02,gapM,0.008); bow(3.34,0.07);
  [1,-1].forEach(k => { line(CAN, [[3.3,k*0.4],[3.95,k*0.36]], frameM, 0.07, 0.014, 0.1); line(CAN, stations(3.35,8.3,0.3).map(s => [s,k*0.93]), frameM, 0.06, 0.012); line(CAN, [[3.98,k*0.3],[4.97,k*0.3]], frameM, 0.045, 0.012, 0.1); });
  // rear-view periscope on the hood, grab handles, wiper
  const p = CAN.pt(4.86,0); add(box(0.2,0.1,0.2,0.03), frameM, p.x, p.y+0.05, 0); add(box(0.02,0.07,0.16,0), glassD, p.x+0.105, p.y+0.055, 0); [1,-1].forEach(k => { const m = CAN.pt(4.08,k*0.3); add(box(0.03,0.08,0.11,0.01), frameM, m.x, m.y+0.05, m.z); });
  rod(CAN.pt(3.36,0.12).add(V3(0.02,0.02,0)), CAN.pt(3.78,-0.12).add(V3(0.02,0.02,0)), 0.008, gapM, 5); }
areas(CAN, 5.05, 8.6, 0.15, -0.95, 0.95, 0.1, id, F2(1,5,0.6), C2); [5.9,6.8,7.7].forEach(s => line(CAN, arc(-0.8,0.8,12).map(q => [s,q]))); [0.4,-0.4].forEach(q => rivets(CAN, [5.5,q],[8.2,q], 40, 0.007)); panel(CAN, 6.05,-0.25,6.65,0.25, skinL); panel(CAN, 6.95,-0.3,7.5,0.3, diel);

// ================= ENGINE NACELLES =================
const NC = {t:[[4.72,0.33,2.36,1.36,1.045],[4.95,0.38,2.42,1.31,1.05],[5.4,0.43,2.49,1.26,1.02],[6.5,0.48,2.55,1.2,0.98],[9.5,0.48,2.52,1.22,0.95],[11.6,0.43,2.41,1.33,0.88],[12.8,0.37,2.28,1.48,0.82],[13.25,0.34,2.22,1.54,0.79]]};
[1,2,3,4].forEach(k => NC[k] = pchip(NC.t.map(r => [r[0],r[k]]))); const NE = pchip([[4.72,2.7],[6.5,2.7],[11,2.5],[13.25,2]]);
const nacPt = (s,a,sd,d=0) => { const p = 2/NE(s), c = pw(Math.cos(a),p), n = pw(Math.sin(a),p), yt = NC[2](s), yb = NC[3](s); return V3(X(s + cl01(1-(s-4.72)/1.1)*(0.12*(1-c)+0.07*(1+n))), (yt+yb)/2+c*((yt-yb)/2-d), sd*(NC[4](s)+n*(NC[1](s)-d))); };
const NAC = [1,-1].map(sd => surface((s,a) => nacPt(s,a,sd), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))));
const NZ = [0.79,1.88];
[0,1].forEach(i => { const sd = i ? -1 : 1, S = NAC[i], st = stations(4.8,13.25,0.21), nr = (s,d,n=36) => arc(0,2*PI,n).slice(0,-1).map(a => nacPt(s,a,sd,d));
  add(loft(st.map(s => arc(-0.9,1.74,26).map(a => S.pt(s,a))), {closed:false}), skin).name = 'nacelle'; add(loft(st.map(s => arc(1.74,2*PI-0.9,30).map(a => S.pt(s,a))), {closed:false}), under).name = 'nacelle';
  add(loft([nr(4.8,0), nr(4.74,0.008), nr(4.72,0.03)]), skinD).name = 'inletLip'; add(loft([nr(4.72,0.03), nr(4.76,0.05), nr(5.1,0.07)], {inward:true}), under); add(loft([nr(5.1,0.07), nr(5.8,0.09)], {inward:true}), ductM);
  const yc = (NC[2](5.75)+NC[3](5.75))/2, zc = sd*NC[4](5.75); { const m = add(cyl(1,1,0.03,32), darkM, X(5.8), yc, zc); m.rotation.z = PI/2; m.scale.set(0.6,1,0.42); }
  pack(() => { for(let k=0;k<17;k++){ const a = 2*PI*k/17, m = add(box(0.02,0.34,0.075,0), bladeM, X(5.74), yc+Math.cos(a)*0.27, zc+Math.sin(a)*0.22); m.rotation.x = a; m.rotateY(0.6); } const c = add(lathe([[0.13,0],[0.11,0.1],[0.05,0.2],[0,0.23]],16), whiteD, X(5.74), yc, zc); c.rotation.z = -PI/2; }, 'fan');
  // splitter wall holding the inlet clear of the cockpit side
  add(box(0.62,0.86,0.022,0.005), under, X(5.06), 1.86, sd*0.668).name = 'splitter'; [1.55,1.86,2.16].forEach(y => add(box(0.36,0.03,0.05,0.005), steel, X(5.12), y, sd*0.68));
  // plain round exhaust of the R-195 with its cooled centre body
  const at = (g, m, s) => { const o = add(g, m, X(s), NZ[1], sd*NZ[0]); o.rotation.z = PI/2; return o; };
  at(lathe([[0.355,-0.04],[0.35,0.06],[0.33,0.22],[0.3,0.42],[0.285,0.55],[0.265,0.555],[0.262,0.5]],36), nozM, 13.25).name = 'nozzle'; at(lathe([[0.262,0.5],[0.28,0.2],[0.29,-0.1]],32), nozD, 13.25); at(cyl(0.29,0.29,0.02,28), nozD, 13.28); at(lathe([[0.14,0],[0.13,0.2],[0.08,0.36],[0,0.4]],18), burnt, 13.3);
  [0.02,0.24].forEach(d => { const t = add(new THREE.TorusGeometry(d>0.1?0.33:0.352,0.012,6,32), burnt, X(13.25+d), NZ[1], sd*NZ[0]); t.rotation.y = PI/2; }); pack(() => { for(let k=0;k<16;k++){ const a = 2*PI*k/16, D = V3(0,Math.cos(a),Math.sin(a)), c = V3(0,NZ[1],sd*NZ[0]); rod(V3(X(13.3),0,0).add(c).addScaledVector(D,0.352), V3(X(13.76),0,0).add(c).addScaledVector(D,0.292), 0.008, burnt, 5); } }, 'nozzleRibs');
});

// ================= WING =================
const AN = 0.0436;
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:under, O:V3(XN,2.66,0), B:V3(0,-Math.sin(AN),Math.cos(AN)*sd), C:V3(0,Math.cos(AN),Math.sin(AN)*sd), n:12,
  le:[[0.3,6.68],[4.42,8.2],[4.46,8.0],[7.0,9.02]], te:[[0.3,10.02],[4.42,10.3],[4.46,10.3],[7.0,10.47]], th:[[0.3,0.38],[4.44,0.23],[7.0,0.13]] }));
// wing-tip pods with split airbrakes
const TIP = [1,-1].map(sd => { const y = WING[0].pt(0.5,7,0).y, P = pod([[8.5,y,7.0,0.02,0.02,2],[8.62,y,7.0,0.085,0.09,2],[8.9,y,7.0,0.14,0.16,2.2],[9.3,y,7.0,0.17,0.205,2.4],[10.2,y,7.0,0.175,0.21,2.5],[10.9,y,7.0,0.16,0.17,2.4],[11.35,y,7.0,0.12,0.09,2.4],[11.6,y,7.0,0.08,0.03,2.2]], skin, sd, 24); P.mesh.name = 'tipPod'; return P; });

// ================= FIN AND TAILPLANE =================
const FIN = lifting({ name:'fin', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[2.6,11.55],[4.62,13.36],[4.78,13.56]], te:[[2.6,15.02],[4.62,14.9],[4.78,14.86]], th:[[2.6,0.27],[4.62,0.12],[4.78,0.05]] });
const FIL = lifting({ name:'finFillet', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:5, le:[[2.82,9.9],[2.95,10.35],[3.12,11.0],[3.4,12.1]], te:[[2.82,12.6],[3.4,12.7]], th:[[2.82,0.2],[3.4,0.18]] });
const STAB = [1,-1].map(sd => lifting({ name:'tailplane', mat:skin, matB:under, O:V3(XN,2.44,0), B:V3(0,0.087,sd), C:V3(0,1,-0.087*sd), n:7, le:[[0.12,13.32],[2.25,14.4],[2.34,14.55]], te:[[0.12,15.28],[2.25,15.36],[2.34,15.34]], th:[[0.12,0.18],[2.25,0.08],[2.34,0.03]] }));

// ================= STORES =================
// pylon hung from wing station b: returns centre x and underside y
function hang(i, b, L, h, mat=under){ const W = WING[i], sd = i ? -1 : 1, s0 = W.le(b)+0.1, p = W.pt(0.4,b,-1), z = p.z, yt = p.y+0.05, yb = p.y-h, x = X(s0+L/2), g = new THREE.ExtrudeGeometry(new THREE.Shape([[L*0.44,yt-yb],[L*0.52,(yt-yb)*0.45],[L*0.5,0.03],[L*0.44,0],[-L*0.47,0],[-L*0.5,0.05],[-L*0.42,yt-yb]].map(q => new THREE.Vector2(q[0],q[1]))), {depth:0.07, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:2}); g.translate(0,0,-0.035);
  add(g, mat, x, yb, z).name = 'pylon'; [0.28,-0.05,-0.3].forEach(k => [1,-1].forEach(e => { const r = add(cyl(0.02,0.02,0.012,8), fastM, x+k*L, yb+(yt-yb)*0.4, z+e*0.056); r.rotation.x = PI/2; })); [1,-1].forEach(e => add(box(L*0.7,0.012,0.006,0), seamB, x, yb+(yt-yb)*0.62, z+e*0.057)); return [x, yb, z]; }
const sway = (x, yb, z, r) => [0.3,-0.3].forEach(k => { add(box(0.07,0.035,r*1.1,0.01), steel, x+k, yb-0.008, z); [1,-1].forEach(e => rod(V3(x+k,yb-0.005,z+e*r*0.5), V3(x+k,yb-0.03-r*0.16,z+e*r*0.55), 0.012, steel, 6)); });
// B-8M1: 2.76 m pod for twenty 80 mm rockets, 0.52 m across
function b8(x, y, z){ const c = x-1.38; alongX(lathe([[0.1,0],[0.19,0.12],[0.245,0.4],[0.26,0.75],[0.26,2.58],[0.25,2.62]],26), podM, c, y, z).name = 'rocketPod'; alongX(lathe([[0.25,2.62],[0.245,2.7],[0.2,2.75],[0,2.76]],26), podD, c, y, z); [0.42,1.05,1.75,2.55].forEach(d => alongX(cyl(0.263,0.263,0.03,26), podD, c+d, y, z)); alongX(cyl(0.12,0.09,0.05,14), nozD, c, y, z);
  const ho = (r,n,o) => { for(let k=0;k<n;k++){ const a = 2*PI*k/n+o, py = y+r*Math.cos(a), pz = z+r*Math.sin(a), d = r > 0.15 ? 2.72 : 2.755; alongX(cyl(0.036,0.036,0.03,10), darkM, c+d, py, pz); alongX(lathe([[0.03,0],[0.024,0.02],[0,0.05]],8), steel, c+d+0.012, py, pz); } }; ho(0.19,12,0); ho(0.1,7,0.2); ho(0,1,0); }
// FAB-250 M62: 0.3 m across, 1.95 m long
function bomb(x, y, z){ const c = x-0.98; alongX(lathe([[0.05,0.1],[0.1,0.35],[0.147,0.62],[0.15,0.75],[0.15,1.4],[0.135,1.6],[0.095,1.8],[0.05,1.9],[0.03,1.95],[0,1.95]],20), bombM, c, y, z).name = 'bomb'; [0.76,1.38].forEach(d => alongX(cyl(0.153,0.153,0.02,20), podD, c+d, y, z)); alongX(cyl(0.02,0.045,0.06,10), steel, c+1.96, y, z);
  finSet(c+0.22, y, z, 4, PI/4, 0.05, [[0.3,0.02],[0.12,0.15],[-0.2,0.15],[-0.2,0]], 0.01, bombM); alongX(lathe([[0.2,0],[0.2,0.18]],20), bombM, c+0.03, y, z); alongX(lathe([[0.19,0.18],[0.19,0]],20), darkM, c+0.03, y, z); }
// Kh-25ML: 3.7 m long, 0.275 m across
function kh25(x, y, z){ const c = x-3.7; alongX(lathe([[0.09,0],[0.137,0.05],[0.137,2.75],[0.12,3.05],[0.1,3.3],[0.095,3.5],[0.07,3.6]],20), MW, c, y, z).name = 'missile'; alongX(lathe([[0.07,3.6],[0.045,3.67],[0,3.7]],18), glassD, c, y, z); [0.32,0.95,1.9,2.6,3.2].forEach(d => alongX(cyl(d>3?0.118:0.1385,d>3?0.122:0.1385,0.025,20), MD, c+d, y, z)); alongX(cyl(0.08,0.08,0.04,12), darkM, c, y, z);
  finSet(c+0.62, y, z, 4, PI/4, 0.12, [[0.62,0],[-0.1,0.25],[-0.42,0.25],[-0.42,0]], 0.014, MW); finSet(c+3.12, y, z, 4, PI/4, 0.1, [[0.12,0],[0.0,0.13],[-0.1,0.13],[-0.1,0]], 0.01, MD); [1.2,2.3].forEach(d => add(box(0.12,0.06,0.05,0.01), steel, c+d, y+0.16, z)); }
[0,1].forEach(i => {
  pack(() => { const [x,y,z] = hang(i, 2.05, 1.75, 0.27); sway(x,y,z,0.15); bomb(x+0.05, y-0.18, z); }, 'bomb');
  pack(() => { const [x,y,z] = hang(i, 2.95, 1.75, 0.25); sway(x,y,z,0.24); b8(x+1.12, y-0.27, z); }, 'rocketPod');
  pack(() => { const [x,y,z] = hang(i, 3.85, 1.6, 0.2); add(box(1.7,0.09,0.11,0.02), podD, x, y-0.04, z); kh25(x+1.7, y-0.25, z); }, 'missile');
  pack(() => { const [x,y,z] = hang(i, 4.75, 1.5, 0.22); sway(x,y,z,0.24); b8(x+1.1, y-0.27, z); }, 'rocketPod');
  pack(() => { const [x,y,z] = hang(i, 5.65, 1.05, 0.13); add(box(1.6,0.07,0.08,0.02), MD, x, y-0.03, z); r73(x+1.42, y-0.155, z); }, 'missile'); });

// ================= UNDERCARRIAGE =================
function wheel(x, R, z, W, sd, bolts){ pack(() => {
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=5;i++){ const a = -PI/2+PI/2*i/5; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=5;i++){ const a = PI/2*i/5; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,30), tyreM, x, R, z); t.rotation.x = PI/2; [-0.26,-0.09,0.09,0.26].forEach(k => add(new THREE.TorusGeometry(R-0.006,0.011,5,30), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.95],[0,e]],20), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.02,0.02,0.03,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.02,8), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.46); h.rotation.x = PI/2; } }, 'wheel'); }
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.9,r*0.9,0.18,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
tag(() => { [1,-1].forEach(sd => { const x = X(8.3), xw = X(8.85), R = 0.42, z = 0.97*sd, zw = 1.26*sd;
  wheel(xw, R, zw, 0.36, sd, 8); pack(() => { [0,1,2].forEach(k => { const b = add(cyl(R*0.44,R*0.44,0.02,20), k%2?whiteD:steel, xw, R, zw-sd*(0.17+0.03*k)); b.rotation.x = PI/2; }); }, 'brake');
  rod(V3(xw,R,z-sd*0.06), V3(xw,R,zw), 0.055, white, 12); rod(V3(x,1.3,z), V3(x,0.72,z), 0.075, white, 16).name = 'mainLeg'; rod(V3(x,1.0,z), V3(x,1.06,z), 0.092, whiteD, 16); rod(V3(x+0.02,0.74,z), V3(xw,R,z), 0.062, white, 12); add(box(0.2,0.17,0.17,0.03), white, x+0.01, 0.73, z);
  rod(V3(x-0.22,1.26,z), V3(xw+0.12,0.62,z), 0.045, whiteD, 12); rod(V3(xw+0.2,0.74,z), V3(xw+0.05,0.48,z), 0.028, chrome, 10); rod(V3(x+0.02,0.9,z), V3(x+0.75,1.28,z), 0.035, white, 10); rod(V3(x,1.1,z), V3(x,1.26,z-sd*0.3), 0.026, whiteD, 8);
  [0.05,-0.05].forEach(k => { rod(V3(x+0.08,1.28,z+k), V3(x+0.08,0.76,z+k), 0.008, gapM, 5); rod(V3(x+0.08,0.76,z+k), V3(xw+0.05,R+0.08,z+k), 0.008, gapM, 5); });
  [[0.62,0.36,0.1],[1.33,0.34,-0.1]].forEach(([zz,h,t]) => { const d = add(box(1.7,h,0.025,0.005), under, X(8.45), 1.14, sd*zz); d.rotation.x = sd*t; const e = add(box(1.55,h-0.09,0.012,0), bayM, X(8.45), 1.14, sd*(zz+(zz<1?0.02:-0.02))); e.rotation.x = sd*t; [-0.6,-0.2,0.2,0.6].forEach(k => { const r = add(box(0.025,h-0.08,0.03,0), whiteD, X(8.45)+k, 1.14, sd*(zz+(zz<1?0.03:-0.03))); r.rotation.x = sd*t; }); });
  { const d = add(box(0.42,0.46,0.02,0.005), under, x+0.16, 0.98, z+sd*0.11); d.rotation.x = 0; } });
  // nose leg offset to the left, single wheel with mudguard
  const x = X(4.95), xw = X(5.32), R = 0.33, z = -0.19; wheel(xw, R, z, 0.2, -1, 6); rod(V3(x,1.5,z), V3(x,0.78,z), 0.062, white, 16).name = 'noseLeg'; rod(V3(x,0.92,z), V3(x,0.98,z), 0.078, whiteD, 16); add(box(0.15,0.13,0.34,0.03), white, x, 0.76, z);
  [1,-1].forEach(k => { rod(V3(x,0.74,z+k*0.145), V3(xw,R,z+k*0.145), 0.034, white, 10); rod(V3(x-0.02,0.76,z+k*0.13), V3(xw+0.02,0.82,z+k*0.13), 0.014, steel, 6); rod(V3(xw,R,z+k*0.15), V3(xw-0.33,0.56,z+k*0.15), 0.012, steel, 6); rod(V3(x+0.07,1.45,z+k*0.03), V3(x+0.07,0.82,z+k*0.03), 0.007, gapM, 5); });
  { const ax = add(cyl(0.03,0.03,0.34,12), white, xw, R, z); ax.rotation.x = PI/2; const g = stations(0.55,3.6,0.15).map(a => { const c = Math.cos(a), n = Math.sin(a), q = (r,w) => V3(xw+c*r, R+n*r, z+w); return [q(0.375,-0.15),q(0.395,-0.15),q(0.395,0.15),q(0.375,0.15)]; }); add(loft(g, {hard:[0,1,2,3], cap0:true, cap1:true}), skinD).name = 'mudguard'; }
  rod(V3(x,1.05,z), V3(x+0.62,1.5,z), 0.032, white, 10); rod(V3(x,1.2,z+0.04), V3(x-0.35,1.44,z+0.04), 0.024, whiteD, 8); { const l = add(cyl(0.07,0.05,0.07,16), steel, x+0.11, 1.14, z); l.rotation.z = -PI/2; const e = add(cyl(0.062,0.062,0.012,16), lamp, x+0.15, 1.14, z); e.rotation.z = -PI/2; add(box(0.08,0.05,0.06,0.01), steel, x+0.06, 1.14, z); }
  [0.06,-0.44].forEach(k => { const d = add(box(1.45,0.34,0.022,0.005), under, X(4.75), 1.24, k); d.rotation.x = k > 0 ? -0.1 : 0.1; [-0.5,0,0.5].forEach(j => add(box(0.025,0.28,0.025,0), whiteD, X(4.75)+j, 1.24, k+(k>0?-0.02:0.02))); });
}, 'gear');
patch(FU[1], rectQ(4.05,2.7,5.7,3.1), darkM, 0.008, 6, 4); [0,1].forEach(i => patch(NAC[i], rectQ(7.65,2.6,9.25,3.68), darkM, 0.008, 8, 8));

// ================= NOSE: air-data booms, gun, sensors =================
[1,-1].forEach(sd => { const S = FU[sd>0?0:1], p = S.pt(1.35,0.62), y = p.y+0.05, main = sd < 0, q = V3(X(0.85),y+0.01,p.z); rod(p.clone().add(V3(-0.15,-0.05,0)), q, 0.034, skinD, 12, 0.024); rod(q, V3(X(main?0.1:0.4),y+0.02,p.z), 0.017, steel, 10, 0.011).name = 'airDataBoom'; rod(V3(X(main?0.1:0.4),y+0.02,p.z), V3(X(main?0:0.3),y+0.02,p.z), 0.007, chrome, 6); if(main) [[0.42,1,0],[0.5,0,1]].forEach(([s,a,b]) => [1,-1].forEach(k => add(box(0.06,a?0.004:0.05,a?0.05:0.004,0), steel, X(s), y+0.018+b*k*0.032, p.z+a*k*0.032))); });
{ const gy = 1.47, gz = -0.25; pack(() => { alongX(lathe([[0,-1.1],[0.06,-0.95],[0.1,-0.6],[0.115,0.1],[0.1,0.5],[0.075,0.62]],18), skinD, X(3.05), gy, gz); [-0.043,0.043].forEach(k => { rod(V3(X(2.7),gy,gz+k), V3(X(2.05),gy,gz+k), 0.027, gapM, 12); rod(V3(X(2.12),gy,gz+k), V3(X(2.03),gy,gz+k), 0.036, steel, 12); rod(V3(X(2.035),gy,gz+k), V3(X(2.025),gy,gz+k), 0.017, darkM, 8); }); add(box(0.05,0.05,0.16,0.01), steel, X(2.32), gy, gz); [2.62,3.1].forEach(s => alongX(cyl(0.118,0.118,0.02,18), steel, X(s), gy, gz)); }, 'gun');
  patch(FU[1], rectQ(1.75,1.95,2.7,2.55), burnt, 0.006, 6, 6); }

// ================= PAINT SCHEME AND SKIN DETAIL =================
// flush countermeasure block
function flares(S, s, a, nx, nz){ pack(() => { const p = 0.075, N = S.nrm(s,a), P = S.pt(s,a).addScaledVector(N,0.026), T = V3(1,0,0).addScaledVector(N,-N.x).normalize(), Bn = V3(0,0,0).crossVectors(T,N); stick(box(nx*p+0.08,0.05,nz*p+0.06,0.012), skinD, S, s, a, 0.004); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) orient(add(cyl(0.027,0.027,0.012,8), darkM), P.clone().addScaledVector(T,(i-(nx-1)/2)*p).addScaledVector(Bn,(j-(nz-1)/2)*p), N, T); }, 'flares'); }
const scoop = (S, s, a, L, w, h, mat) => pack(() => { const m = stick(new THREE.SphereGeometry(1,14,8), mat, S, s, a, 0, V3(1,0,0)); m.scale.set(L/2,h,w/2); stick(box(0.02,h*0.8,w*0.62,0), darkM, S, s-L*0.36, a, h*0.45, V3(1,0,0)); }, 'scoop');
[0,1].forEach(i => { const sd = i ? -1 : 1, S = FU[i], N = NAC[i], W = WING[i], T = W.top, Bt = W.bot, H = STAB[i], f = W.f;
  areas(S, 0.62, 15.3, 0.16, 0.001, SPLIT, 0.12, id, F2(sd,0,0.8), C2); areas(N, 4.82, 13.2, 0.16, -0.88, 1.74, 0.12, id, F2(sd,3,0.7), C2); areas(T, 6.7, 10.5, 0.15, 0.5, 6.98, 0.2, onWing(W), F2(sd,0,0.9), C2); areas(H.top, 13.3, 15.4, 0.15, 0.14, 2.33, 0.15, onWing(H), F2(sd,7), C2); areas(TIP[i], 8.55, 11.55, 0.15, -1.6, 1.6, 0.2, id, F2(sd,9), C2);
  const Fn = sd>0?FIN.top:FIN.bot; areas(Fn, 11.5, 15.1, 0.15, 2.7, 4.6, 0.15, onWing(FIN), F2(1,5+2*i), C2); areas(sd>0?FIL.top:FIL.bot, 9.9, 12.7, 0.15, 2.84, 3.4, 0.1, onWing(FIL), F2(1,5+2*i), C2);
  // fuselage frames, stringers, access panels
  [1.05,1.55,2.15,2.75,3.25,5.55,6.6,10.6,11.4,12.3,13.1,13.9,14.6,15.1].forEach((s,k) => { hoop(S, s, 0.02, SPLIT, seamM, k%3?0.013:0.018, 0.011); hoop(S, s, SPLIT, PI, seamB, 0.014, 0.011); if(k%2) { rivets(S, [s+0.05,0.1],[s+0.05,1.72], 24, 0.007); } });
  [0.72,1.4].forEach(a => { len(S, 0.95, 4.7, a, seamM, 0.013, 0.011); len(S, 10.7, 15.2, a, seamM, 0.013, 0.011); }); len(S, 0.95, 15.1, SPLIT+0.01, seamB, 0.013, 0.011); len(S, 0.95, 6.5, 2.6, seamB, 0.013, 0.011); rivets(S, [1.1,1.45],[4.6,1.45], 50, 0.007); rivets(S, [10.8,1.45],[15.0,1.45], 60, 0.007); rivets(S, [1.1,0.67],[3.2,0.67], 32, 0.007);
  // armoured cockpit tub: bolted edge plates
  { const q = [...arc(0.78,1.92,5).map(a => [3.32,a]), ...arc(1.92,0.78,5).map(a => [4.66,a])]; loop(S, q, gapM, 0.016); [0.82,1.88].forEach(a => rivets(S, [3.38,a],[4.6,a], 18, 0.011)); [3.38,4.6].forEach(s => rivets(S, [s,0.86],[s,1.84], 12, 0.011)); }
  [[1.15,1.5,0.85,1.3,null],[1.65,2.05,0.8,1.3,skinD],[2.25,2.68,0.8,1.32,null],[2.82,3.2,0.8,1.32,null],[1.62,2.06,1.35,1.62,null],[11.5,12.2,0.8,1.3,skinD],[12.4,13.0,0.8,1.3,null],[13.2,13.8,0.85,1.3,skinL],[14.0,14.5,1.3,1.65,skinD]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.013); [c+0.05,d-0.05].forEach(k => rivets(S, [a+0.04,k],[b-0.04,k], 7, 0.008)); });
  [[1.2,1.8,2.15,2.5],[2.9,3.7,2.15,2.5],[6.7,7.5,2.7,3.05],[9.0,9.8,2.7,3.05],[10.7,11.3,2.2,2.6],[11.6,12.2,2.2,2.6],[12.5,13,2.2,2.6]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?underD:null, 0.013, seamB));
  // nacelle joints, doors, scoops, vents
  [5.05,5.75,6.6,9.7,10.6,11.5,12.4,13.0].forEach((s,k) => { hoop(N, s, -0.6, 1.74, seamM, k%2?0.013:0.018, 0.011); hoop(N, s, 1.74, 3.6, seamB, 0.014, 0.011); rivets(N, [s+0.05,0.0],[s+0.05,3.2], 36, 0.007); });
  len(N, 5.05, 13.0, 1.75, seamB, 0.014, 0.011); len(N, 9.8, 13.0, 0.62, seamM, 0.013, 0.011); len(N, 5.05, 13.0, 1.18, seamM, 0.013, 0.011); rivets(N, [5.1,1.23],[12.9,1.23], 110, 0.007); rivets(N, [5.1,2.0],[12.9,2.0], 110, 0.007);
  [[5.15,5.68,0.3,0.95,null],[5.85,6.5,1.3,1.6,null],[6.75,7.55,1.3,1.6,null],[9.85,10.5,1.3,1.6,null],[10.75,11.4,1.3,1.6,null],[11.65,12.3,1.3,1.6,skinD],[10.75,11.4,0.1,0.55,skinD],[11.65,12.3,0.1,0.55,null]].forEach(([a,b,c,d,m]) => { door(N, a, b, c, d, m, 0.013); [c+0.05,d-0.05].forEach(k => rivets(N, [a+0.05,k],[b-0.05,k], 8, 0.008)); });
  [[5.9,6.8,2.1,2.6],[9.85,10.7,2.1,2.7],[10.9,11.7,2.1,2.7],[9.9,10.9,2.85,3.4],[11.1,12.0,2.85,3.4]].forEach(([a,b,c,d],k) => door(N, a, b, c, d, k%2?underD:null, 0.013, seamB));
  vent(N, 6.2, 0.55, 0.34, 0.14, 7); vent(N, 12.6, 1.55, 0.24, 0.12, 6); vent(N, 12.7, 0.3, 0.24, 0.12, 6); vent(N, 9.35, 1.7, 0.26, 0.12, 6); scoop(N, 11.9, 0.85, 0.5, 0.16, 0.09, skin); scoop(N, 10.35, 0.35, 0.46, 0.18, 0.1, skinD); scoop(N, 12.2, 2.4, 0.4, 0.14, 0.08, under); scoop(S, 12.05, 0.35, 0.36, 0.12, 0.08, skinD);
  flares(N, 11.15, -0.12, 8, 2); flares(S, 13.4, 0.62, 8, 2);
  // wing: slat sections, flaps, aileron, ribs, spars, fences
  [T,Bt].forEach((U,n) => { const sm = n ? seamB : seamM, sp = (t,a,b,m,w) => span(W,U,t,a,b,m,w); const sl = x => 0.4/W.ch(x)+0.03;
    [[1.6,2.95],[3.0,4.4],[4.5,5.7],[5.74,6.78]].forEach(([a,b],k) => { sp(sl, a, b, gapM, 0.018); [a,b].forEach(x => chord(U, x, 0.006, sl(x), gapM, 0.016)); rivets(U, [sl(a)*0.75,a+0.06],[sl(b)*0.75,b-0.06], 16, 0.007); });
    sp(0.74, 1.4, 6.74, gapM, 0.024); [1.4,2.95,4.4,6.74].forEach(x => chord(U, x, 0.74, 0.995, gapM, 0.02)); sp(0.9, 4.6, 5.5, gapM, 0.014); [[1.45,2.9],[3,4.35],[4.45,6.7]].forEach(([a,b]) => { sp(0.8, a, b, sm, 0.012); rivets(U, [0.765,a+0.05],[0.765,b-0.05], 20, 0.007); });
    [0.3,0.52].forEach(t => { sp(t, 1.3, 6.78, sm, 0.013); rivets(U, [t+0.014,1.4],[t+0.014,6.7], 80, 0.007); }); [1.55,2.4,3.4,4.44,5.2,6.05,6.78].forEach(x => { chord(U, x, x>1.6?0.17:0.03, 0.73, sm, 0.013); rivets(U, [0.2,x+0.05],[0.72,x+0.05], 22, 0.007); });
    [[1.7,0.34],[2.6,0.56],[3.6,0.33],[4.6,0.56],[5.35,0.33],[6.2,0.55]].forEach(([b,t],k) => { const q = rectQ(t,b,t+0.36/W.ch(b),b+0.42); patch(U, q, n ? underD : (k%2?skinD:camoB), 0.0085, 3, 3); loop(U, q, sm, 0.012); [0.05,0.37].forEach(o => rivets(U, [t+0.03/W.ch(b),b+o],[t+0.33/W.ch(b),b+o], 6, 0.008)); });
  });
  patch(T, rectQ(0.12,0.75,0.68,1.15), skinD, 0.0085, 6, 3); band(T, 6.3, 0.2); [1.9,3.7,5.0,6.3].forEach(b => stick(cyl(0.045,0.045,0.01,12), steel, T, 0.42, b, 0.008)); [4.9,5.6,6.3].forEach(b => wick(W, b, 0.13)); [1.6,2.8,3.3,4.3,4.8,6.4].forEach(b => stick(box(0.3,0.05,0.05,0.012), under, Bt, 0.77, b, 0.02, V3(-1,0,0)));
  // tip pods: airbrake petals, lamp, lights
  { const P = TIP[i]; line(P, stations(10.15,11.55,0.2).map(s => [s,PI/2]), gapM, 0.028); [8.95,10.15].forEach(s => hoop(P, s, -PI/2, PI/2, seamM, 0.014, 0.011)); [8.95,10.15].forEach(s => hoop(P, s, PI/2, PI*1.5, seamM, 0.014, 0.011)); [0,PI].forEach(a => { stick(box(0.26,0.03,0.05,0.01), skinD, P, 10.2, a, 0.01, V3(-1,0,0)); rivets(P, [9.05,a+0.3],[10.05,a+0.3], 14, 0.007); rivets(P, [9.05,a-0.3],[10.05,a-0.3], 14, 0.007); });
    { const p = P.pt(9.2,PI/2), l = add(new THREE.SphereGeometry(0.04,12,8), sd>0?grnL:redL, p.x,p.y,p.z-0.01*sd); l.scale.set(2,0.8,0.5); } stick(cyl(0.075,0.08,0.012,18), steel, P, 9.05, PI, 0.004); stick(cyl(0.062,0.062,0.012,18), lamp, P, 9.05, PI, 0.012); add(loft([8.5,8.55,8.62,8.72].map(s => arc(0,2*PI,20).slice(0,-1).map(a => P.pt(s,a).addScaledVector(V3(0,Math.cos(a),sd*Math.sin(a)),0.005)))), diel); }
  // tailplane and fin
  [H.top,H.bot].forEach((U,n) => { const sm = n ? seamB : seamM; span(H, U, 0.66, 0.45, 2.2, gapM, 0.022); [0.45,2.2].forEach(b => chord(U, b, 0.66, 0.995, gapM, 0.018)); [0.16,0.4].forEach(t => { span(H, U, t, 0.45, 2.2, sm, 0.012); rivets(U, [t+0.02,0.5],[t+0.02,2.15], 24, 0.007); }); [0.45,0.95,1.5].forEach(b => chord(U, b, 0.05, 0.65, sm, 0.012)); span(H, U, 0.88, 0.7, 1.4, gapM, 0.012); }); [1.0,1.6,2.1].forEach(b => wick(H, b, 0.12));
  span(FIN, Fn, 0.7, 3.0, 4.6, gapM, 0.024); [3.0,3.95,4.6].forEach(b => chord(Fn, b, 0.7, 0.995, gapM, 0.018)); span(FIN, Fn, 0.89, 3.05, 3.5, gapM, 0.012); [0.14,0.42].forEach(t => { span(FIN, Fn, t, 3.0, 4.6, seamM, 0.013); rivets(Fn, [t+0.02,3.05],[t+0.02,4.55], 24, 0.007); }); [3.2,3.65,4.1,4.6].forEach(b => { chord(Fn, b, 0.04, 0.69, seamM, 0.013); rivets(Fn, [0.07,b+0.05],[0.67,b+0.05], 20, 0.007); });
  { const q = rectQ(0.2,3.3,0.38,3.55); patch(Fn, q, skinD, 0.0085, 3, 3); loop(Fn, q, seamM, 0.012); } [3.15,3.75,4.2,4.5].forEach(b => stick(box(0.18,0.03,0.05,0.01), skinD, Fn, 0.7, b, 0.01, V3(-1,0,0))); patch(Fn, rectQ(0.004,4.63,0.99,4.76), diel, 0.0085, 8, 2); patch(Fn, rectQ(0.006,4.32,0.69,4.46), team, 0.0125, 12, 2, 2);
  { const p = Fn.pt(0.45,4.38), m = stick(new THREE.SphereGeometry(1,12,8), diel, Fn, 0.8, 4.68, 0, V3(1,0,0)); m.scale.set(0.16,0.045,0.05); }
  // sensors, handles, steps, lights
  sensor(S, 1.32, 1.0, 0.035); sensor(S, 14.75, 0.85, 0.04); { const p = S.pt(2.45,1.05), n = S.nrm(2.45,1.05); stick(cyl(0.035,0.035,0.012,12), steel, S, 2.45, 1.05, 0.006); stick(box(0.12,0.09,0.008,0), steel, S, 2.48, 1.05, 0.045, V3(-1,0,0)); } [2.1,2.2].forEach(s => stick(cyl(0.018,0.018,0.01,8), steel, S, s, 1.4, 0.006));
  [3.45,3.85,4.25].forEach((s,k) => stick(box(0.16,0.03,0.045,0.01), i?steel:skinD, S, s, 1.0+k*0.02, 0.012)); stick(cyl(0.06,0.065,0.012,16), steel, N, 5.35, 2.55, 0.004); stick(cyl(0.05,0.05,0.012,16), lamp, N, 5.35, 2.55, 0.011);
  // one slim team stripe along each side, plain number on the nose
  line(S, stations(1.75,4.66,0.4).map(s => [s,1.72]), team, 0.075, 0.015, 0.15); line(N, stations(5.0,12.9,0.4).map(s => [s,1.68]), team, 0.075, 0.015, 0.15); number(S, '25', sd > 0 ? 3.05 : 2.55, 1.56, sd > 0 ? -0.17 : 0.17, -0.19, whiteD, 0.032);
});
// spine, belly and tail antennas
len(FS, 0.95, 3.1, 0, seamM, 0.013, 0.011); len(FS, 5.6, 7, PI, seamB, 0.013, 0.011); [[9.2,0.18,0.22],[10.9,0.14,0.18]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[6.6,0.15,0.2],[10.0,0.17,0.22],[12.6,0.13,0.18]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); door(FS, 8.75, 9.7, -0.6, 0.6, diel, 0.013); door(FS, 2.4, 3.0, -0.5, 0.5, null, 0.013);
[0.5,-0.5].forEach(a => rivets(FS, [2.45,a*0.85],[2.95,a*0.85], 8, 0.008)); [[8.55,0],[11.2,PI]].forEach(([s,a]) => { stick(cyl(0.06,0.075,0.03,14), skinD, FS, s, a, 0.012); stick(new THREE.SphereGeometry(0.05,12,8), redL, FS, s, a, 0.03); });
// three-rod identification antenna on the nose, tail lamp, chute housing joints
[-0.09,0,0.09].forEach(a => { const p = FS.pt(1.95,a*2), n = V3(0.25,1,0).normalize(); rod(p, p.clone().addScaledVector(n,0.16), 0.007, steel, 6); }); [15.0,15.28].forEach(s => hoop(FS, s, 0, 2*PI, gapM, 0.016, 0.011)); { const p = V3(X(15.5),2.5,0); add(new THREE.SphereGeometry(0.03,10,6), lamp, p.x, p.y, p.z); } [1,-1].forEach(k => rod(V3(X(15.05),2.44,k*0.235), V3(X(15.4),2.44,k*0.17), 0.02, diel, 8));
}});
