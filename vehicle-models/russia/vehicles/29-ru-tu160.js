// Tupolev Tu-160M: 54.1 m long, 55.7 m span with the wings swung forward, 13.1 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// BOMB BAYS (x, y, z): forward bay centre (7.6, 2.75, 0), doors x 2.9 to 12.3; aft bay centre (-9.7, 2.95, 0), doors x -14.3 to -5.1
// NOZZLE EXIT CENTRES: (-15.05, 3.15, +-4.38) and (-15.05, 3.15, +-6.02), radius 0.62
registerVehicle({ id:'ru-tu160', name:'Tupolev Tu-160M', nation:'Russia', role:'Supersonic strategic bomber', build(K){
const XN = 27.05, X = s => XN - s, PETALS = 16;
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

// ---------------- paint ----------------
const S_ = (o={}) => Object.assign({flatShading:false}, o), smooth = S_();
const seamM = M(0x676d6f, S_({roughness:0.85})), seamB = M(0x5f6568, S_({roughness:0.85})), gapM = M(0x44494b, S_({roughness:0.9})), fastM = M(0x9a9e9d, smooth);
const skin = paint(0xd2d3cd, S_({roughness:0.56})), skinL = paint(0xdedfd9, S_({roughness:0.54})), skinD = paint(0xbfc1bc, S_({roughness:0.6})), belly = paint(0xc2c4c0, S_({roughness:0.6})), bellyD = paint(0xafb2af, S_({roughness:0.62})), diel = paint(0xa3a7a7, S_({roughness:0.6})), walk = paint(0xb0b3b0, S_({roughness:0.85}));
const glassM = M(0x191f25, S_({roughness:0.16, metalness:0.45})), glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), frameM = paint(0xb4b7b4, smooth);
const white = M(0xb2b5b4, S_({roughness:0.5})), whiteD = M(0x858a8c, S_({roughness:0.55})), chrome = M(0xc9cccd, S_({roughness:0.22, metalness:0.7})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x15171a, S_({roughness:0.95})), ductM = M(0x5a5f62, S_({roughness:0.85})), bayM = M(0x767b74, S_({roughness:0.8}));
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

// ================= FUSELAGE: needle nose, long slim body =================
const RAW = [[27.05,4.42,4.34,0.02],[26.98,4.49,4.27,0.085],[26.7,4.6,4.14,0.2],[26.2,4.8,3.93,0.38],[25.4,5.04,3.66,0.6],[24.4,5.3,3.42,0.83],[23.3,5.54,3.22,1.04],[22.2,5.76,3.07,1.22],[21.2,6.0,2.97,1.36],[20.5,6.27,2.92,1.45],[19.8,6.5,2.88,1.52],[19.0,6.66,2.85,1.58],[17.5,6.73,2.82,1.66],[15,6.67,2.78,1.75],[11,6.55,2.74,1.85],[6,6.46,2.71,1.94],
  [0,6.4,2.71,1.98],[-5,6.36,2.76,1.94],[-9,6.3,2.9,1.84],[-13,6.2,3.14,1.66],[-17,6.06,3.52,1.4],[-20.5,5.9,3.95,1.1],[-23.5,5.72,4.36,0.8],[-25.5,5.54,4.72,0.52],[-26.6,5.38,4.98,0.27],[-27.0,5.27,5.09,0.09],[-27.05,5.2,5.16,0.02]].map(r => [XN-r[0],r[1],r[2],r[3]]);
const F = { top:pchip(RAW.map(r => [r[0],r[1]])), bot:pchip(RAW.map(r => [r[0],r[2]])), hw:pchip(RAW.map(r => [r[0],r[3]])), cy:s => (F.top(s)+F.bot(s))/2, eu:2.25, el:2.7, end:54.1 };
const FU = [1,-1].map(sd => surface((s,a) => { const c = Math.cos(a), p = 2/(c > 0 ? F.eu : F.el), y = F.cy(s); return V3(X(s), y + pw(c,p)*(F.top(s)-y), F.hw(s)*pw(Math.sin(a),p)*sd); }, (s,a) => V3(0.02,Math.cos(a),Math.sin(a)*sd)));
const FS = FU[0], SPLIT = 2.05;
const fst = [0,0.03,0.07,0.15,0.35,0.6].concat(stations(0.9,9.6,0.3), stations(10.2,51,0.8), [51.6,52.3,53,53.5,53.8,54,54.07,54.1]);
add(loft(fst.map(s => arc(-SPLIT,SPLIT,48).map(a => FS.pt(s,a))), {closed:false}), skin).name = 'fuselage'; add(loft(fst.map(s => arc(SPLIT,PI*2-SPLIT,30).map(a => FS.pt(s,a))), {closed:false}), belly).name = 'fuselage';
const shell = (a,b,n,mat) => add(loft(arc(a,b,n).map(s => arc(0,PI*2,44).slice(0,-1).map(t => FS.pt(s,t).addScaledVector(V3(0,Math.cos(t),Math.sin(t)),0.009)))), mat);
shell(0.07,3.55,14,skinD).name = 'radome'; shell(52.2,54.05,8,diel).name = 'tailCone';

// ================= WING GLOVE: flows into the body with a smooth fillet =================
const ease = (d,k) => 0.05*cl01((d/k-0.85)/0.4);
const bodyY = (s,z,up) => { const w = F.hw(s), y = F.cy(s), h = F.top(s)-y, e = up ? F.eu : F.el, u = z/w; return u < 0.995 ? y+(up?1:-1)*h*Math.pow(1-Math.pow(u,e),1/e) : y+(up?1:-1)*(h*Math.pow(1-Math.pow(0.995,e),1/e)-(z-w*0.995)*5); };
const GLOVE = [1,-1].map(sd => { const le = pchip([[0,8.6],[1.3,11.6],[2.0,14.4],[2.8,17.3],[4.2,20.8],[6.6,24.75],[8.6,27.4],[9.7,28.62],[10.35,29.35]]), te = pchip([[0,42.1],[2.6,41.3],[4.2,40.6],[6.6,39.65],[8.6,38.85],[10.35,38.1]]), T = pchip([[0,1.7],[1.4,1.62],[2.6,1.4],[4.2,1.22],[6.6,0.95],[8.6,0.76],[10.35,0.62]]), Y = pchip([[0,4.72],[4.2,4.78],[10.35,4.93]]);
  const pt = (t,b,k) => { const s = lerp(le(b),te(b),t); let y = Y(b)+k*T(b)*0.5*foil(t); const d = bodyY(s,Math.abs(b),k>0), kk = (k > 0 ? 1.25 : 0.7), fd = cl01(t*14); if(k > 0){ const o = ease(d-y,kk); y = lerp(Math.max(y,Math.min(d,y+0.2)), smax(y,d,kk), fd) - o; } else { const o = ease(y-d,kk); y = lerp(y, -smax(-y,-d,kk), fd) + o; } return V3(X(s), y, b*sd); };
  const W = {pt, le, te, b0:0, b1:10.35, top:surface((t,b) => pt(t,b,1), () => V3(0,1,0)), bot:surface((t,b) => pt(t,b,-1), () => V3(0,-1,0)), f:(s,b) => (s-le(b))/(te(b)-le(b)), ch:b => te(b)-le(b)};
  const ts = [0,0.0015,0.004,0.008,0.014,0.022,0.033,0.048].concat(stations(0.07,1,0.031)), bs = stations(0,3,0.15).concat(stations(3.3,10.2,0.45),[10.35]), n = ts.length;
  [[1,skin],[-1,belly]].forEach(([k,mat]) => { const pos = [], uv = [], idx = []; bs.forEach((b,i) => ts.forEach((t,j) => { const p = pt(t,b,k); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5+p.z*0.3); if(i<bs.length-1 && j<n-1){ const a = i*n+j; idx.push(a,a+n,a+1, a+1,a+n,a+n+1); } }));
    const g = geom(pos,uv,idx); fixUp(g, k>0?W.top:W.bot, [[0.3,5],[0.3,6]]); add(g,mat).name = 'glove'; });
  const ring = b => { const r = ts.map(t => pt(t,b,1)); for(let i=n-1;i>=1;i--) r.push(pt(ts[i],b,-1)); return r; }; add(loft([ring(10.349),ring(10.35)], {cap1:true}), skinD).name = 'glove';
  return W; });

// ================= OUTER WINGS, FIN AND TAILPLANE =================
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,4.86,0), B:V3(0,0.0056,sd), C:V3(0,1,-0.0056*sd), n:9, le:[[8.9,28.69],[27.4,35.42],[27.85,35.75]], te:[[8.9,37.31],[27.4,38.05],[27.85,38.02]], th:[[8.9,0.56],[27.4,0.24],[27.85,0.08]] }));
const FO = {O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1)}, fLE = y => 37.25+(y-5.6)*1.2933, fTE = y => 51.25+(y-5.6)*0.04, fTH = y => 1.0-(y-5.6)*0.096;
const fin = (y0,y1,k,mat,name,n) => lifting({ name, mat, ...FO, n, le:[[y0,fLE(y0)],[y1,fLE(y1)]], te:[[y0,fTE(y0)],[y1,fTE(y1)]], th:[[y0,fTH(y0)*k],[y1,fTH(y1)*k]] });
const FIN = fin(5.3,8.72,1,skin,'fin',5); fin(8.6,8.9,0.9,gapM,'finGap',1);
const FINU = lifting({ name:'finMoving', mat:skin, ...FO, n:7, le:[[8.79,fLE(8.79)],[12.85,fLE(12.85)],[13.1,fLE(13.1)+0.25]], te:[[8.79,fTE(8.79)],[12.85,fTE(12.85)],[13.1,51.45]], th:[[8.79,0.69],[12.85,0.3],[13.1,0.12]] });
const FIL = lifting({ name:'finFillet', mat:skin, ...FO, n:7, le:[[6.0,29.0],[6.25,31.6],[6.5,34.0],[6.9,36.6],[7.5,39.2],[8.0,40.6]], te:[[6.0,46],[8.0,46]], th:[[6.0,0.62],[6.5,0.72],[8.0,0.72]] });
const TP = [1,-1].map(sd => lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN,8.25,0), B:V3(0,0,sd), C:V3(0,1,0), n:7, le:[[0.1,42.05],[6.45,47.56],[6.62,47.9]], te:[[0.1,49.25],[6.45,50.28],[6.62,50.25]], th:[[0.1,0.62],[6.45,0.22],[6.62,0.08]] }));
{ const P = pod([[41.0,8.25,0,0.02,0.02],[41.5,8.25,0,0.22,0.2],[43,8.25,0,0.46,0.37],[45.5,8.25,0,0.55,0.4],[48.5,8.25,0,0.42,0.33],[50.2,8.25,0,0.26,0.22],[51.7,8.25,0,0.03,0.03]], skin, 1, 28); P.mesh.name = 'tailJoint'; [42.4,44.2,46,47.8,49.6].forEach(s => hoop(P, s, 0, PI*2)); }

// ================= ENGINE BOXES: two paired intakes and four round exhausts =================
const NZC = 5.2, NYE = 3.15, NT = [[21.9,1.82,1.27,3.17],[22.6,1.86,1.3,3.18],[24.5,1.9,1.33,3.2],[30,1.9,1.33,3.22],[34,1.88,1.32,3.25],[37,1.8,1.2,3.24],[38.8,1.72,1.02,3.18],[40.0,1.64,0.84,3.15]];
const nw = pchip(NT.map(r => [r[0],r[1]])), nh = pchip(NT.map(r => [r[0],r[2]])), ny = pchip(NT.map(r => [r[0],r[3]])), ne = pchip([[21.9,7],[34,7],[38,4.2],[40,3]]);
const nacPt = (s,a,sd,d=0) => { const p = 2/ne(s), n = pw(Math.sin(a),p), c = pw(Math.cos(a),p), k = cl01(1-(s-21.9)/3.4); return V3(X(s+k*(1.05*Math.abs(n)+0.12*(1-c))), ny(s)+c*(nh(s)-d), sd*(NZC+n*(nw(s)-d))); };
const NAC = [1,-1].map(sd => surface((s,a) => nacPt(s,a,sd), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))));
[0,1].forEach(i => { const sd = i ? -1 : 1, S = NAC[i], aa = arc(0,2*PI,64).slice(0,-1).map(a => a+0.22*Math.sin(4*a)*-0.55), nr = (s,d) => aa.map(a => nacPt(s,a,sd,d));
  add(loft([22.0].concat(stations(22.4,39.8,0.6),[40.0]).map(s => nr(s,0))), belly).name = 'nacelle';
  add(loft([nr(22.0,0),nr(21.92,0.015),nr(21.9,0.045)]), skinL).name = 'inletLip'; add(loft([nr(21.9,0.045),nr(22.0,0.075),nr(22.6,0.1)], {inward:true}), skinD); add(loft([nr(22.6,0.1),nr(24,0.14),nr(26,0.2)], {inward:true}), ductM); add(box(0.04,2.6,3.8,0), darkM, X(25.95), 3.2, sd*NZC);
  // knife-edge splitter between the paired inlets, with hinged ramps on both faces
  const wedge = (s,w,y0,y1) => [[-w,y0],[w,y0],[w,y1],[-w,y1]].map(([z,y]) => V3(X(s),y,sd*NZC+z)), yb = 1.98, yt = 4.36;
  add(loft([wedge(21.55,0.03,yb,yt),wedge(22.6,0.17,yb,yt),wedge(23.6,0.3,yb,yt)], {hard:[0,1,2,3], cap0:true}), skin).name = 'splitter'; add(loft([wedge(23.6,0.3,yb,yt),wedge(24.6,0.42,yb,yt),wedge(26,0.42,yb,yt)], {hard:[0,1,2,3]}), ductM);
  [1,-1].forEach(k => { [22.35,23.1,23.8].forEach(s => add(box(0.03,2.2,0.02,0), gapM, X(s), 3.17, sd*NZC+k*(lerp(0.03,0.3,(s-21.55)/2.05)+0.004))); [0.25,0.75].forEach(t => add(box(0.05,0.08,0.05,0.01), steel, X(23.0), lerp(yb,yt,t), sd*NZC+k*0.235)); });
  // rear fairing between the pipes, shrouds and petal nozzles
  bulk(nr(40.0,0)); [-0.82,0.82].forEach(dz => { const z = sd*NZC+dz; const g = add(lathe([[0.8,-0.5],[0.8,0.12],[0.78,0.3],[0.74,0.3]],40), burnt, X(40.0), NYE, z); g.rotation.z = PI/2; pack(() => nozzle(40.2, 42.1, NYE, z, 0.735, 0.62), 'nozzle'); pack(() => { for(let k=0;k<16;k++){ const a = 2*PI*k/16, D = V3(0,Math.cos(a),Math.sin(a)), c = V3(0,NYE,z); rod(V3(X(39.95),0,0).add(c).addScaledVector(D,0.81), V3(X(40.55),0,0).add(c).addScaledVector(D,0.76), 0.025, steel, 6); } }, 'actuators'); });
  // skin joints, engine-bay doors, vents, drains
  pack(() => { [23.4,24.8,26.4,28.0,29.6,31.2,32.8,34.4,36.0,37.6,39.0].forEach((s,k) => { hoop(S, s, 0.9, PI*2-0.9, k%2?seamB:gapM, k%2?0.026:0.034); if(k%2) rivets(S, [s+0.08,1.0],[s+0.08,PI*2-1.0], 90, 0.013); });
  [PI/2,-PI/2].forEach(a => { [a-0.12,a+0.12].forEach(b => len(S, 23.4, 39.0, b, seamB, 0.026)); rivets(S, [23.5,a+0.16],[38.9,a+0.16], 110, 0.013); }); len(S, 23.4, 39.4, PI, gapM, 0.045); [2.72,PI*2-2.72].forEach(a => len(S, 29.6, 39.0, a, seamB, 0.03));
  [[24.95,26.2,1.62,2.0],[26.6,27.8,1.62,2.0],[29.8,31.0,1.2,1.5],[31.4,32.6,1.62,2.0],[33.0,34.2,1.2,1.5],[34.6,35.8,1.62,2.0],[36.2,37.4,1.2,1.5]].forEach(([a,b,c,d],k) => [0,1].forEach(m => { const [e,f] = m ? [2*PI-d,2*PI-c] : [c,d]; door(S, a, b, e, f, k%3===1?bellyD:null, 0.026, seamB); rivets(S, [a+0.08,e+0.03],[b-0.08,e+0.03], 10, 0.014); rivets(S, [a+0.08,f-0.03],[b-0.08,f-0.03], 10, 0.014); }));
  [[25.0,2.4,2.68],[27,2.75,3.05],[30,2.3,2.65],[31.6,2.8,3.08],[34.8,2.3,2.65],[36.4,2.8,3.08]].forEach(([a,c,d]) => { door(S, a, a+1.1, c, d, bellyD, 0.026, seamB); door(S, a, a+1.1, 2*PI-d, 2*PI-c, null, 0.026, seamB); });
  [[28.6,1.72],[28.6,-1.72],[37.9,1.7],[37.9,-1.7]].forEach(([s,a]) => vent(S, s, a, 0.6, 0.24, 8)); [[33.4,1.7],[33.4,-1.7],[38.4,1.4],[38.4,-1.4]].forEach(([s,a]) => blister(S, s, a, 0.8, 0.26, 0.1, belly)); [30.6,35.2].forEach(s => { const p = S.pt(s,PI-0.1); rod(p, p.clone().add(V3(-0.12,-0.2,0)), 0.03, steel, 8); }); }, 'nacelleSkin');
});
function bulk(r){ const c = r.reduce((a,p) => a.add(p), V3(0,0,0)).multiplyScalar(1/r.length); add(loft([r, r.map(p => p.clone().lerp(c,0.6).add(V3(-0.02,0,0)))], {cap1:true}), burnt).name = 'nacelleEnd'; }

// ================= UNDERCARRIAGE =================
const GS = 29.55, GZ = 2.72;
tag(() => { [1,-1].forEach(sd => { const x = X(GS), z = GZ*sd, R = 0.63, B = 0.44;
  [-1.45,0,1.45].forEach(dx => { [1,-1].forEach(k => { wheel(x+dx, R, z+k*B, 0.42, k, 8); const b = add(cyl(R*0.42,R*0.42,0.12,18), steel, x+dx, R, z+k*(B-0.2)); b.rotation.x = PI/2; }); const a = add(cyl(0.07,0.07,1.0,12), white, x+dx, R, z); a.rotation.x = PI/2; });
  add(box(3.2,0.24,0.22,0.05), white, x, R, z).name = 'bogie'; add(box(0.44,0.36,0.34,0.06), white, x, R+0.16, z); rod(V3(x,R+0.2,z), V3(x,R+1.15,z), 0.125, chrome, 16); rod(V3(x,R+1.0,z), V3(x,4.4,z), 0.2, white, 20).name = 'mainLeg'; rod(V3(x,R+0.98,z), V3(x,R+1.12,z), 0.23, whiteD, 20); rod(V3(x,3.3,z), V3(x,3.42,z), 0.225, whiteD, 20);
  links(x-0.17, R+1.2, R+0.24, z, -0.42, 0.055); rod(V3(x+0.1,2.2,z), V3(x+2.1,4.3,z), 0.085, white, 14); rod(V3(x-0.1,2.9,z), V3(x-1.7,4.3,z), 0.07, whiteD, 12); rod(V3(x,2.7,z), V3(x,3.7,z-sd*0.85), 0.075, white, 12); rod(V3(x+0.18,1.9,z), V3(x+1.25,R+0.14,z), 0.045, whiteD, 10); rod(V3(x+0.18,1.9,z), V3(x+0.75,1.27,z), 0.065, chrome, 10);
  [0.09,-0.09].forEach(k => { rod(V3(x+0.21,4.3,z+k), V3(x+0.21,R+1.1,z+k), 0.018, gapM, 6); rod(V3(x+0.21,R+1.1,z+k), V3(x+0.14,R+0.3,z+k), 0.018, gapM, 6); rod(V3(x+0.1,R+0.15,z+k*1.4), V3(x-1.45,R+0.13,z+k*1.4), 0.014, gapM, 6); });
  // long inner doors under the body side, leg fairing outboard
  [[2.02,3.55,1.15,0.06],[3.36,3.35,1.25,-0.05]].forEach(([zz,y,h,t],n) => { const d = add(box(4.6,h,0.05,0.01), belly, X(GS+0.1), y, sd*zz); d.rotation.x = sd*t; const o = n ? -0.035 : 0.035, e = add(box(4.4,h-0.14,0.02,0), bayM, X(GS+0.1), y, sd*(zz+o)); e.rotation.x = sd*t; for(let k=-4;k<=4;k++){ const r = add(box(0.045,h-0.1,0.05,0), whiteD, X(GS+0.1)+k*0.52, y, sd*(zz+o*1.4)); r.rotation.x = sd*t; } [-1.9,-0.6,0.6,1.9].forEach(k => add(box(0.18,0.16,0.1,0.02), steel, X(GS+0.1)+k, y+h/2, sd*(zz+o))); }); });
  { const x = X(11.65), R = 0.54; [1,-1].forEach(k => wheel(x, R, k*0.33, 0.38, k, 8)); const a = add(cyl(0.06,0.06,0.9,12), white, x, R, 0); a.rotation.x = PI/2; add(box(0.3,0.28,0.22,0.04), white, x, R+0.1, 0); rod(V3(x,R+0.1,0), V3(x,1.45,0), 0.09, chrome, 16); rod(V3(x,1.25,0), V3(x,3.05,0), 0.14, white, 18).name = 'noseLeg'; rod(V3(x,1.24,0), V3(x,1.36,0), 0.165, whiteD, 18); links(x+0.12, 1.42, R+0.14, 0, 0.3, 0.036);
    rod(V3(x-0.04,1.75,0), V3(x-1.6,3.0,0), 0.065, white, 12); rod(V3(x-0.03,2.3,0), V3(x-0.75,3.0,0), 0.045, chrome, 10); [1,-1].forEach(k => { rod(V3(x+0.05,2.0,k*0.2), V3(x+0.05,2.8,k*0.2), 0.05, steel, 10); rod(V3(x-0.15,3,k*0.06), V3(x-0.15,1.3,k*0.06), 0.015, gapM, 6); const l = add(cyl(0.11,0.08,0.1,16), steel, x+0.28, 1.86, k*0.16); l.rotation.z = -PI/2; const e = add(cyl(0.095,0.095,0.02,16), lamp, x+0.34, 1.86, k*0.16); e.rotation.z = -PI/2;
      const d = add(box(3.6,0.74,0.045,0.01), belly, X(11.6), 2.56, k*0.62); d.rotation.x = k*0.06; const n = add(box(3.44,0.62,0.02,0), bayM, X(11.6), 2.56, k*0.588); n.rotation.x = k*0.06; [-1.4,-0.7,0,0.7,1.4].forEach(j => { const r = add(box(0.045,0.64,0.05,0), whiteD, X(11.6)+j, 2.56, k*0.575); r.rotation.x = k*0.06; }); }); add(box(0.14,0.1,0.5,0.02), white, x+0.18, 1.86, 0); }
}, 'gear');
patch(FU[0], rectQ(9.8,2.72,13.4,PI), darkM, 0.018, 6, 4); patch(FU[1], rectQ(9.8,2.72,13.4,PI), darkM, 0.018, 6, 4); [0,1].forEach(i => patch(GLOVE[i].bot, [[GLOVE[i].f(27.3,2.15),2.15],[GLOVE[i].f(31.9,2.15),2.15],[GLOVE[i].f(31.9,3.28),3.28],[GLOVE[i].f(27.3,3.28),3.28]], darkM, 0.018, 8, 5));

// ================= FUSELAGE DETAIL =================
[0,1].forEach(i => { const S = FU[i], sd = i ? -1 : 1, pane = (s0,s1,a0,a1,t=0) => { const q = [[s0,a0],[s1,a0],[s1+t,a1],[s0+t,a1]]; patch(S, q, glassM, 0.03, 6, 6); line(S, [...q,q[0]], frameM, 0.055, 0.042, 0.2); };
  // four-pane windscreen and side windows
  pane(6.1,7.62,0.03,0.42,0.1); pane(6.22,7.72,0.47,0.88,0.3); pane(7.95,8.55,0.97,1.2,0.05); pane(8.72,9.3,1.0,1.2,0.04); rod(S.pt(6.12,0.12).addScaledVector(V3(0,1,0),0.05), S.pt(6.95,0.3).addScaledVector(V3(0,1,0),0.05), 0.014, gapM, 6);
  // joints
  [3.55,5.2,6.0,9.6,11.2,12.8,14.4,16,17.6,19.2,20.8,22.4,24,25.6,27.2,28.8,30.4,32,33.6,35.2,36.8,38.4,40,41.6,43.2,44.8,46.4,48,49.6,51.1,52.2].forEach((s,k) => { hoop(S, s, 0.01, SPLIT, seamM, k%3?0.024:0.034, 0.015); hoop(S, s, SPLIT, PI, seamB, 0.028, 0.015); if(k%2) rivets(S, [s+0.09,0.05],[s+0.09,SPLIT], 46, 0.013); });
  [[3.6,6.0,0.7],[9.7,21,0.62],[3.6,14,1.55],[41.7,52.1,0.7],[41.7,52.1,1.55]].forEach(([a,b,t]) => { len(S, a, b, t, seamM, 0.026); rivets(S, [a+0.1,t+0.05],[b-0.1,t+0.05], Math.round((b-a)*7), 0.013); }); len(S, 3.6, 15, SPLIT, seamB, 0.026); len(S, 41.7, 52.1, SPLIT, seamB, 0.026); [2.55,2.88].forEach(a => len(S, 3.6, 9.6, a, seamB, 0.026));
  [[3.9,4.9,0.85,1.3,skinD],[5.35,5.9,1.0,1.4,null],[4.0,5.0,1.7,1.98,null],[5.4,6.6,1.7,1.98,skinL],[7.0,8.0,1.7,1.98,null],[9.9,10.9,0.72,1.0,skinL],[11.4,12.4,1.62,1.95,skinD],[13.1,14.0,0.72,1.0,null],[43.6,44.5,0.85,1.2,skinD],[45.0,46.0,1.65,1.95,null],[46.8,47.8,0.85,1.25,skinL],[48.3,49.3,1.65,1.95,skinD],[50.0,50.9,0.85,1.3,null]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.028); rivets(S, [a+0.07,c+0.04],[b-0.07,c+0.04], 9, 0.014); rivets(S, [a+0.07,d-0.04],[b-0.07,d-0.04], 9, 0.014); });
  [[4.2,5.2,2.2,2.5],[6.4,7.6,2.2,2.5],[43.4,44.6,2.4,2.75],[46.2,47.4,2.4,2.75]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?bellyD:null, 0.026, seamB));
  // escape hatches over the four crew seats
  [8.75,10.15].forEach(s => { const q = rectQ(s-0.55,0.13,s+0.55,0.66); patch(S, q, skinL, 0.012, 4, 5); loop(S, q, gapM, 0.036); rivets(S, [s-0.47,0.18],[s+0.47,0.18], 10, 0.014); rivets(S, [s-0.47,0.61],[s+0.47,0.61], 10, 0.014); stick(box(0.2,0.04,0.07,0.01), steel, S, s+0.25, 0.4, 0.02); });
  // bomb-bay doors: two tandem bays down the keel
  [[14.8,24.2],[32.2,41.3]].forEach(([a,b]) => { const q = [...stations(a,b,1.2).map(s => [s,2.42]),[b,PI],...stations(a,b,1.2).reverse().map(s => [s,PI])]; line(S, q.slice(0,-1), gapM, 0.055, 0.017, 0.4); line(S, [[a,2.42],[a,PI]], gapM, 0.055, 0.017, 0.2); for(let k=0;k<7;k++) stick(box(0.3,0.08,0.12,0.02), belly, S, a+0.7+k*(b-a-1.4)/6, 2.42, 0.03); for(let k=1;k<6;k++) line(S, [[lerp(a,b,k/6),2.46],[lerp(a,b,k/6),PI]], seamB, 0.024, 0.015, 0.2); rivets(S, [a+0.15,2.5],[b-0.15,2.5], 80, 0.014); });
  // probes, vanes, static ports, tail warning fairings
  [0.95,1.2].forEach(a => { const p = S.pt(4.35,a), n = S.nrm(4.35,a), q = p.clone().addScaledVector(n,0.2); rod(p,q,0.028,steel,8); rod(q,q.clone().add(V3(0.6,0,0)),0.022,chrome,8,0.012); }); stick(cyl(0.07,0.07,0.02,12), steel, S, 5.6, 1.62, 0.01); stick(box(0.2,0.15,0.02,0), steel, S, 5.58, 1.64, 0.08, V3(-1,0,0)); [6.9,7.05].forEach(s => stick(cyl(0.04,0.04,0.015,10), steel, S, s, 1.45, 0.01));
  blister(S, 50.6, 1.35, 2.2, 0.34, 0.18, diel); dispenser(S, 47.4, 2.0, 8, 3, bellyD); dispenser(S, 49.0, 2.0, 8, 3, bellyD); vent(S, 42.6, 0.95, 0.8, 0.3, 8); vent(S, 12.9, 1.3, 0.6, 0.22, 7);
  // one slim team stripe each side of the nose and tail, plain number
  line(S, stations(4.7,14.2,0.8).map(s => [s,1.5]), team, 0.17, 0.022, 0.4); line(S, stations(42.4,51.0,0.8).map(s => [s,1.5]), team, 0.17, 0.022, 0.4); number(S, '10', sd > 0 ? 11.5 : 10.4, 1.27, sd > 0 ? -0.36 : 0.36, -0.12, seamB, 0.07);
});
len(FS, 3.6, 6.0, 0, seamM, 0.026); len(FS, 11.0, 29, 0, seamM, 0.026); len(FS, 3.6, 9.6, PI, seamB, 0.03); [[14.8,24.2],[32.2,41.3]].forEach(([a,b]) => len(FS, a, b, PI, gapM, 0.05)); [2.6,1.2].forEach(s => hoop(FS, s, 0, 2*PI, seamM, 0.02, 0.02));
[[12.6,0.5,0.6],[17.4,0.36,0.45],[25.6,0.45,0.55]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[8.2,0.4,0.5],[14.1,0.36,0.44],[26.2,0.42,0.5],[43.8,0.4,0.5]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); beacon(FS, 19.6, 0); beacon(FS, 28.2, PI); [[11.4,0.26],[14.6,0.24],[20.6,0.22],[23.2,0.22]].forEach(([s,a]) => door(FS, s, s+1.0, -a, a, skinD, 0.03));
// closed doors of the refuelling probe ahead of the windscreen, optical bombsight window under the nose
{ door(FS, 3.85, 5.75, -0.22, 0.22, null, 0.034, gapM); len(FS, 3.85, 5.75, 0, gapM, 0.03); const P = pod([[4.6,3.12,0,0.05,0.05],[4.8,3.08,0,0.26,0.18],[5.4,3.0,0,0.36,0.27],[6.2,2.96,0,0.28,0.22],[6.8,2.96,0,0.05,0.05]], bellyD, 1, 24); P.mesh.name = 'sight'; patch(P, rectQ(4.86,PI-0.7,5.3,PI+0.7), glassD, 0.012, 4, 8); }
{ add(new THREE.SphereGeometry(0.055,10,8), lamp, X(54.0), 5.2, 0); }

// ================= GLOVE AND WING DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, G = GLOVE[i], W = WING[i], f = G.f;
  [G.top,G.bot].forEach((S,n) => { const sm = n ? seamB : seamM, at = (s,a,b,m=sm,w=0.028) => line(S, stations(a,b,0.4).map(z => [f(s,z),z]), m, w, 0.016, 0.8), edge = [[16,2.2],[17.6,2.7],[19.2,3.3],[20.8,4.0],[22.4,4.9],[24,5.9],[25.6,7.0],[27.2,8.2],[28.8,9.6]];
    edge.forEach(([s,b],k) => at(s, n?1.3:0.55, b-0.12, sm, k%2?0.024:0.034)); [30.4,32,33.6,35.2,36.8].forEach((s,k) => at(s, n?1.3:0.55, 10.2, sm, k%2?0.024:0.034)); at(38.2, n?1.3:0.55, 9.6); at(39.6, n?1.3:0.55, 6.2);
    // nose band of the glove, long stringer joints, trailing-edge flaps
    span(G, S, b => 0.7/G.ch(b), 2.2, 10.2, gapM, 0.032); span(G, S, b => 1.9/G.ch(b), 3.0, 10.2, sm, 0.026); rivets(S, [0.034,2.6],[0.062,8.4], 90, 0.014);
    [[2.4,17.5,40.8],[3.7,20.6,40.4],[5.2,23.6,39.9],[6.9,26.0,39.2],[8.6,28.4,38.6]].forEach(([b,s0,s1],k) => { line(S, stations(s0,s1,1.2).map(s => [f(s,b),b]), sm, k%2?0.026:0.034, 0.016, 1.0); rivets(S, [f(s0+0.4,b+0.09),b+0.09],[f(s1-0.4,b+0.09),b+0.09], 80, 0.014); });
    span(G, S, b => 1-1.5/G.ch(b), 7.05, 10.2, gapM, 0.045); span(G, S, b => 1-1.2/G.ch(b), 2.3, 3.4, gapM, 0.04);
    [[21.6,3.0,1.1,0.6],[23.0,4.1,1.1,0.6],[25.4,5.6,1.2,0.7],[27.6,4.1,1.3,0.7],[29.4,5.7,1.2,0.75],[31.0,7.3,1.3,0.7],[32.6,2.75,1.2,0.6],[34.0,4.1,1.3,0.7],[35.8,5.7,1.2,0.75],[33.2,8.9,1.2,0.6],[36.2,2.75,1.2,0.6],[37.6,4.1,1.3,0.7]].forEach(([s,b,L,w],k) => { if(n && s > 26.5 && s < 32.5 && b < 3.6) return; const q = [[f(s,b),b],[f(s+L,b),b],[f(s+L,b+w),b+w],[f(s,b+w),b+w]]; patch(S, q, n ? bellyD : (k%3===0?skinD:k%3===1?skinL:walk), 0.012, 4, 4); loop(S, q, sm, 0.026); [0.07,w-0.07].forEach(o => rivets(S, [f(s+0.08,b+o),b+o],[f(s+L-0.08,b+o),b+o], 9, 0.014)); });
    // rounded pivot cover over the wing hinge
    { const c = [32.6,9.05], P = arc(0,2*PI,28).map(a => { const s = c[0]+1.05*Math.cos(a), b = c[1]+1.05*Math.sin(a); return [f(s,b),b]; }); line(S, P, gapM, 0.036, 0.018, 0.4); rivets2(S, c, 0.93, f); }
  });
  { const T = G.top; [[24.6,2.3],[37.2,2.2]].forEach(([s,b]) => { for(let k=0;k<9;k++) line(T, [[f(s+k*0.13,b),b],[f(s+k*0.13,b+0.7),b+0.7]], darkM, 0.05, 0.02, 0.3); }); // cooling louvres
    line(T, stations(18.6,40.0,1.2).map(s => [f(s,2.05),2.05]), walk, 0.12, 0.017, 1.0); [[30.2,6.6],[34.4,7.4]].forEach(([s,b]) => stick(cyl(0.11,0.11,0.02,12), steel, T, f(s,b), b, 0.014)); }
  // outer wing: slats, double-slotted flaps, spoilers, flaperon, spars, ribs, tank covers
  const aft = b => 0.7+0.02*(b-10)/18;
  [W.top,W.bot].forEach((S,n) => { const sm = n ? seamB : seamM;
    [[10.45,14.6],[14.68,19.0],[19.08,23.3],[23.38,27.2]].forEach(([a,b]) => { const w = x => 0.6/W.ch(x)+0.035; patch(S, [[0.004,a],[w(a),a],[w(b),b],[0.004,b]], n ? bellyD : skinL, 0.012, 8, 10, 2); span(W, S, w, a, b, gapM, 0.04); [a,b].forEach(x => chord(S, x, 0.006, w(x), gapM, 0.035)); });
    span(W, S, aft, 10.5, 26.9, gapM, 0.055); [10.5,14.4,18.5,22.6,26.9].forEach(b => chord(S, b, aft(b), 0.995, gapM, 0.045)); [[10.6,14.3],[14.5,18.4],[18.6,22.5]].forEach(([a,b]) => { span(W, S, 0.84, a, b, sm); rivets(S, [0.76,a+0.1],[0.76,b-0.1], 32, 0.014); }); span(W, S, 0.88, 23.2, 26.2, gapM, 0.03);
    [0.2,0.38,0.55].forEach((t,k) => { span(W, S, t, 10.5, 27.1, sm, k===1?0.026:0.034); for(let j=0;j<2;j++) rivets(S, [t+0.012,10.6+j*8.3],[t+0.012,18.6+j*8.3], 66, 0.014); }); [11.6,13.0,14.5,16.0,17.5,19.0,20.5,22.0,23.5,25.0,26.4,27.2].forEach((b,k) => { chord(S, b, 0.15, 0.7, sm, k%3?0.024:0.034); if(k%2) rivets(S, [0.18,b+0.08],[0.68,b+0.08], 34, 0.014); });
    [[12.1,0.42],[13.6,0.24],[15.1,0.42],[16.6,0.24],[18.1,0.42],[19.6,0.25],[21.1,0.42],[22.6,0.26],[24.1,0.42]].forEach(([b,t],k) => { const d = 0.6/W.ch(b), q = rectQ(t,b,t+d,b+0.6); patch(S, q, n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, q, sm, 0.024); [0.06,0.54].forEach(o => rivets(S, [t+d*0.1,b+o],[t+d*0.9,b+o], 6, 0.014)); });
  });
  for(let k=0;k<5;k++){ const a = 13.0+k*2.0, b = a+1.9, q = rectQ(0.585,a,0.69,b); patch(W.top, q, k%2?skinD:skin, 0.013, 3, 4); loop(W.top, q, gapM, 0.032); rivets(W.top, [0.595,a+0.12],[0.595,b-0.12], 12, 0.014); }
  [12.6,16.4,20.5,24.6].forEach(b => { const te = W.te(b), c = W.pt(0.75,b,-1), e = W.pt(1,b,0), z = Math.abs(c.z), L = W.ch(b)*0.3, r = 0.17; const P = pod([[te-L-0.6,c.y+0.04,z,0.02,0.02],[te-L-0.1,c.y-0.04,z,r*0.6,r*0.7],[te-L*0.4,c.y-0.1,z,r*0.9,r*1.1],[te,e.y-0.14,z,r*0.8,r],[te+0.7,e.y-0.15,z,0.02,0.02]], belly, sd, 18); P.mesh.name = 'flapTrack'; });
  [12,15,18,21,24,26,27.4].forEach(b => wick(W, b, 0.32)); patch(W.top, rectQ(0.006,25.55,0.994,26.0), team, 0.024, 18, 3, 2); [11.4,14.8,18.4,22].forEach(b => stick(cyl(0.09,0.09,0.02,12), steel, W.top, 0.32, b, 0.012));
  { const p = W.pt(0.06,27.72,0), l = add(new THREE.SphereGeometry(0.1,12,8), sd>0?grnL:redL, p.x+0.02,p.y,p.z); l.scale.set(2,0.7,0.8); const q = W.pt(0.97,27.7,0); add(new THREE.SphereGeometry(0.05,10,6), lamp, q.x,q.y,q.z); }
  // fin: fixed root, all-moving upper part
  const A = sd>0?FIN.top:FIN.bot, U = sd>0?FINU.top:FINU.bot;
  pack(() => { [0.1,0.3,0.5,0.7,0.86].forEach((t,k) => { span(FIN, A, t, k<3?7.6:6.2, 8.55, seamM, 0.028); span(FINU, U, t, 9.0, 12.8, seamM, k%2?0.024:0.034); rivets(U, [t+0.014,9.1],[t+0.014,12.7], 40, 0.014); }); [6.9,7.6].forEach(b => chord(A, b, 0.32, 0.98, seamM, 0.028)); [9.6,10.6,11.6,12.4].forEach(b => { chord(U, b, 0.03, 0.97, seamM, 0.028); rivets(U, [0.05,b+0.09],[0.95,b+0.09], 44, 0.014); }); span(FINU, U, 0.05, 8.95, 12.8, gapM, 0.03);
  [[7.75,0.34,0.44,A,skinD],[9.8,0.34,0.44,U,skinL],[10.8,0.54,0.66,U,skinD],[11.8,0.34,0.46,U,skinL]].forEach(([b,a,c,S,m]) => { const q = rectQ(a,b,c,b+0.6); patch(S, q, m, 0.012, 3, 3); loop(S, q, seamM, 0.024); }); patch(U, rectQ(0.006,12.86,0.99,13.06), diel, 0.012, 12, 2); patch(U, rectQ(0.006,11.95,0.994,12.35), team, 0.024, 16, 3, 2);
  { const S = sd>0?FIL.top:FIL.bot; [[6.6,33.8],[6.95,36.6]].forEach(([b,s]) => line(S, [[FIL.f(s+0.4,b),b],[FIL.f(44,b),b]], seamM, 0.026)); } }, 'finSkin');
  const H = TP[i]; pack(() => { [H.top,H.bot].forEach((S,n) => { const sm = n ? seamB : seamM; [0.06,0.26,0.46,0.66,0.84].forEach((t,k) => { span(H, S, t, 0.7, 6.4, k?sm:gapM, k%2?0.024:0.032); rivets(S, [t+0.016,0.8],[t+0.016,6.3], 44, 0.014); }); [0.7,1.9,3.1,4.3,5.5,6.4].forEach(b => chord(S, b, 0.04, 0.97, b<1?gapM:sm, 0.028)); { const q = rectQ(0.3,2.1,0.42,2.8); patch(S, q, n?bellyD:skinD, 0.012, 3, 3); loop(S, q, sm, 0.024); } }); [2,3.4,4.8,6.2].forEach(b => wick(H, b, 0.3)); }, 'tailplaneSkin');
});
[9.4,10.6,11.8,12.7].forEach(b => wick(FINU, b, 0.3)); { const p = FINU.pt(0.98,12.6,0); add(new THREE.SphereGeometry(0.06,10,8), lamp, p.x-0.02,p.y,p.z); }
function rivets2(S, c, r, f){ pack(() => { for(let k=0;k<28;k++){ const a = 2*PI*k/28, s = c[0]+r*Math.cos(a), b = c[1]+r*Math.sin(a); stick(cyl(0.022,0.022,0.012,6), fastM, S, f(s,b), b, 0.014); } }, 'bolts'); }
}});
