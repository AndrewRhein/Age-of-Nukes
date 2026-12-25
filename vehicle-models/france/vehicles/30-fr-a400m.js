// Airbus A400M Atlas: 45.1 m long, 42.4 m span, 14.7 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// PROPELLER HUBS (x, y, z): inner (9.63, 5.13, +-6.39), outer (8.05, 4.86, +-12.06), 5.33 m across.
registerVehicle({ id:'fr-a400m', name:'A400M Atlas', nation:'France', role:'Tactical and strategic airlifter', build(K){
const XN = 22.55, X = s => XN - s;
const SKIN = 0x8b9398, SKINL = 0x979fa3, SKIND = 0x7a8287, BELLY = 0x7f878d, BELLYD = 0x70787e, SEAM = 0x4e5559, FAST = 0x757d82, GLASS = 0x191f25;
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
function line(S, P, mat=seamM, w=0.03, lift=0.018, step=0.6){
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
function patch(S, q, mat, lift=0.012, na=8, nb=9, pw=1){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=na;i++) for(let j=0;j<=nb;j++){ const u = Math.pow(i/na,pw), v = j/nb, a = lerp(lerp(q[0][0],q[1][0],u), lerp(q[3][0],q[2][0],u), v), b = lerp(lerp(q[0][1],q[1][1],u), lerp(q[3][1],q[2][1],u), v);
    const p = S.pt(a,b).addScaledVector(S.nrm(a,b),lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3);
    if(i<na && j<nb){ const k = i*(nb+1)+j; idx.push(k,k+nb+1,k+1, k+1,k+nb+1,k+nb+2); } }
  const g = geom(pos,uv,idx); fixUp(g, S, [q[0],q[2]]); return add(g, mat);
}
const rectQ = (a0,b0,a1,b1) => [[a0,b0],[a1,b0],[a1,b1],[a0,b1]];
// chordwise band trimmed exactly to the leading and trailing edges
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.0125, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
function rivets(S, p0, p1, n, r=0.014){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.02), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
    for(let j=0;j<6;j++){ const c = Math.cos(j*PI/3)*r, s = Math.sin(j*PI/3)*r; pos.push(P.x+T.x*c+B.x*s, P.y+T.y*c+B.y*s, P.z+T.z*c+B.z*s); uv.push(0,0); }
    for(let j=1;j<5;j++) idx.push(k,k+j,k+j+1); }
  return add(geom(pos,uv,idx), fastM);
}
function rod(a, b, r, mat, seg=10, r2=r){ const d = b.clone().sub(a), m = add(cyl(r2,r,d.length(),seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize()); return m; }
function lathe(prof, seg=32){ return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), seg); }
// build in aircraft coordinates, then hand the new parts to a moving group
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }

const stations = (a,b,st) => { const n = Math.max(1,Math.round((b-a)/st)); return Array.from({length:n+1}, (_,i) => a+(b-a)*i/n); };
function wick(W, b, L=0.3){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.012, gapM, 5); }
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
function pod(T, mat, sd=1, seg=28, caps=true){ const c = [1,2,3,4,5].map(k => pchip(T.map(r => [r[0], r[k]===undefined?2:r[k]]))), pt = (s,a) => { const e = 2/c[4](s), C = Math.cos(a), S = Math.sin(a); return V3(X(s), c[0](s)+c[3](s)*Math.sign(C)*Math.pow(Math.abs(C),e), sd*(c[1](s)+c[2](s)*Math.sign(S)*Math.pow(Math.abs(S),e))); };
  const st = stations(T[0][0], T[T.length-1][0], 0.3); const m = add(loft(st.map(s => Array.from({length:seg},(_,i) => pt(s,2*PI*i/seg))), {cap0:caps, cap1:caps}), mat);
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
const SEG = {8:[[0,0],[1,0],[1,2],[0,2],[0,0],[0,1],[1,1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- paint ----------------
const smooth = {flatShading:false}, S_ = (o={}) => Object.assign({flatShading:false}, o);
const seamM = M(SEAM, S_({roughness:0.85})), seamB = M(0x474e53, S_({roughness:0.85})), gapM = M(0x33383b, S_({roughness:0.9})), fastM = M(FAST, smooth);
const skin = paint(SKIN, S_({roughness:0.62})), skinL = paint(SKINL, S_({roughness:0.6})), skinD = paint(SKIND, S_({roughness:0.66}));
const belly = paint(BELLY, S_({roughness:0.66})), bellyD = paint(BELLYD, S_({roughness:0.68})), diel = paint(0x5c6367, S_({roughness:0.6})), walk = paint(0x7b8286, S_({roughness:0.85}));
const glassM = M(GLASS, S_({roughness:0.16, metalness:0.45})), glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), frameM = paint(0x7d8488, smooth);
const white = M(0xa9adae, S_({roughness:0.5})), whiteD = M(0x858a8c, S_({roughness:0.55})), chrome = M(0xc9cccd, S_({roughness:0.22, metalness:0.7})), steel = M(0x55595c, S_({roughness:0.5, metalness:0.4}));
const tyreM = M(0x1d1c1b, S_({roughness:0.92})), grooveM = M(0x0d0d0d, smooth), darkM = M(0x15171a, S_({roughness:0.95})), ductM = M(0x4a5054, S_({roughness:0.85}));
const bayM = M(0x767b74, S_({roughness:0.8})), lipM = M(0xb4b8b9, S_({roughness:0.35, metalness:0.5})), nozM = M(0x5a5751, S_({roughness:0.45, metalness:0.5})), nozD = M(0x24211e, S_({roughness:0.85})), burnt = M(0x3f3b37, S_({roughness:0.6, metalness:0.4})), bladeM = M(0x6e7376, S_({roughness:0.4, metalness:0.5}));
const redL = M(0xa8281e, S_({roughness:0.35})), grnL = M(0x1f7a3c, S_({roughness:0.35}));

// ---------------- helpers for a big airframe ----------------
// thin rounded aerofoil with its own paint above and below. le/te/th lists over span b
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
function porthole(S, s, a, r=0.15){ stick(cyl(r+0.05,r+0.06,0.03,16), skinD, S, s, a, 0.008); stick(cyl(r,r,0.03,16), glassD, S, s, a, 0.014); }
function whip(S, s, a, h=0.8){ const p = S.pt(s,a), n = S.nrm(s,a); stick(cyl(0.05,0.07,0.06,10), skinD, S, s, a, 0.02); rod(p, p.clone().addScaledVector(n,h).add(V3(-h*0.5,0,0)), 0.02, steel, 6, 0.008); }
function beacon(S, s, a){ stick(cyl(0.12,0.15,0.05,14), skinD, S, s, a, 0.02); stick(new THREE.SphereGeometry(0.1,12,6,0,PI*2,0,PI/2), redL, S, s, a, 0.04); }
function blister(S, s, a, L, w, h, mat){ stick(new THREE.SphereGeometry(1,16,10), mat, S, s, a, 0, V3(-1,0,0)).scale.set(L/2,h,w/2); }
function dispenser(S, s, a, nx, nz, mat){ pack(() => { const p = 0.13; stick(box(nx*p+0.12,0.1,nz*p+0.1,0.02), mat, S, s, a, 0.03); const N = S.nrm(s,a), P = S.pt(s,a).addScaledVector(N,0.085), T = V3(1,0,0).addScaledVector(N,-N.x).normalize(), Bn = V3(0,0,0).crossVectors(T,N);
  for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) orient(add(cyl(0.045,0.045,0.02,8), darkM), P.clone().addScaledVector(T,(i-(nx-1)/2)*p).addScaledVector(Bn,(j-(nz-1)/2)*p), N, T); }, 'dispenser'); }

function wheel(x, R, z, W, sd, bolts){ pack(() => {
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=5;i++){ const a = -PI/2+PI/2*i/5; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=5;i++){ const a = PI/2*i/5; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,30), tyreM, x, R, z); t.rotation.x = PI/2; [-0.26,-0.09,0.09,0.26].forEach(k => add(new THREE.TorusGeometry(R-0.006,0.011,5,30), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.95],[0,e]],20), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.02,0.02,0.03,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.02,8), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.46); h.rotation.x = PI/2; } }, 'wheel'); }
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.9,r*0.9,0.18,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
const TAU = PI*2, ringOf = (S,s,n=44) => arc(0,TAU,n).slice(0,-1).map(a => S.pt(s,a));
// round body from width and height laws, split into an upper and a lower paint
function bodySkin(F, split, st, name){ const S = [1,-1].map(sd => surface((s,a) => { const c = Math.cos(a), y = F.cy(s), k = c > 0 ? F.top(s)-y : y-F.bot(s); return V3(X(s), y+c*k, F.hw(s)*Math.sin(a)*sd); }, (s,a) => V3(0.02,Math.cos(a),Math.sin(a)*sd)));
  add(loft(st.map(s => arc(-split,split,56).map(a => S[0].pt(s,a))), {closed:false}), skin).name = name; add(loft(st.map(s => arc(split,TAU-split,34).map(a => S[0].pt(s,a))), {closed:false}), belly).name = name; return S; }

// ================= FUSELAGE: deep round body, blunt nose, long upswept tail =================
const F = {
  top: pchip([[0,2.98],[0.04,3.2],[0.15,3.45],[0.4,3.76],[0.9,4.16],[1.6,4.6],[2.4,5.0],[2.75,5.18],[3.2,5.55],[3.8,5.95],[4.5,6.22],[5.5,6.42],[7,6.5],[31,6.5],[35,6.46],[39,6.3],[41.5,6.1],[42.8,5.86],[43.3,5.62]]),
  bot: pchip([[0,2.94],[0.04,2.72],[0.15,2.47],[0.4,2.15],[0.9,1.78],[1.6,1.46],[2.4,1.23],[3.4,1.08],[4.6,1.0],[5.6,0.98],[28.6,0.98],[30,1.08],[32,1.5],[35,2.44],[38,3.45],[41,4.44],[42.6,4.98],[43.3,5.32]]),
  hw: pchip([[0,0.02],[0.04,0.32],[0.15,0.6],[0.4,0.98],[0.9,1.46],[1.6,1.92],[2.4,2.28],[3.2,2.52],[4,2.67],[5,2.77],[6.4,2.82],[29.5,2.82],[32,2.74],[34.5,2.5],[37,2.08],[39.5,1.5],[41.5,0.95],[42.8,0.5],[43.3,0.16]]),
  cy: pchip([[0,2.96],[0.9,2.98],[2.4,3.2],[4,3.55],[6.4,3.72],[29,3.72],[32,4.05],[36,4.7],[40,5.32],[43.3,5.47]]), end: 43.3 };
const SPLIT = 1.95, fst = [0,0.015,0.04,0.08,0.15,0.26,0.4].concat(stations(0.6,5.2,0.18), [5.8,6.4,7]).concat(stations(8,28,1.6), stations(28.8,F.end,0.5), [43.15]).sort((a,b) => a-b);
const FU = bodySkin(F, SPLIT, fst, 'fuselage'), FS = FU[0];
add(loft([43.29,43.3].map(s => ringOf(FS,s)), {cap1:true}), skinD).name = 'tailTip';
add(loft([0,0.015,0.04,0.08,0.15,0.26,0.4,0.6,0.85,1.15,1.45].map(s => ringOf(FS,s).map((p,i) => p.addScaledVector(FS.nrm(Math.max(s,0.03),i/44*TAU),0.012)))), diel).name = 'radome'; hoop(FS, 1.47, 0, TAU, gapM, 0.035);
[0,1].forEach(i => { const S = FU[i], sd = i ? -1 : 1, pane = q => { patch(S, q, glassM, 0.03, 6, 8); line(S, [...q, q[0]], frameM, 0.065, 0.042, 0.12); };
  // six large flight-deck panes and the low side light
  const aY = (s,y) => [s, Math.acos((y-F.cy(s))/(F.top(s)-F.cy(s)))];
  pane([[2.6,0.035],[3.46,0.035],[3.4,0.47],[2.64,0.56]]); pane([aY(2.72,4.6),aY(3.48,5.4),aY(3.92,5.38),aY(3.3,4.48)]); pane([aY(3.44,4.48),aY(4.04,5.36),aY(4.72,5.34),aY(4.5,4.48)]); pane([aY(4.64,4.52),aY(4.85,5.28),aY(5.24,5.22),aY(5.2,4.6)]);
  [[0.05,0.3],[0.62,0.8]].forEach(([a,b]) => { const p = S.pt(2.55,a+0.06), q = S.pt(3.15,b); rod(p.addScaledVector(S.nrm(2.55,a),0.05), q.addScaledVector(S.nrm(3.15,b),0.05), 0.014, gapM, 6); });
  // frames and stringer joints
  [2.4,5.6,7.4,9.2,11.0,12.8,14.6,16.4,18.2,20.0,21.8,23.6,25.4,27.2,29.0,30.8,32.6,34.4,36.2,38.0,39.8,41.4,42.6].forEach((s,k) => { hoop(S, s, 0, SPLIT, seamM, k%3?0.026:0.036, 0.015); hoop(S, s, SPLIT, PI, seamB, 0.03, 0.015); if(k%2) rivets(S, [s+0.09,0.05], [s+0.09,SPLIT-0.05], 60, 0.014); });
  [0.55,1.62].forEach(a => { len(S, 5.6, 14.6, a); len(S, 27.2, 42.4, a); }); len(S, 5.6, 42.4, SPLIT, seamB, 0.03); len(S, 5.6, 29, 2.6, seamB, 0.03);
  rivets(S, [5.7,0.5], [14.5,0.5], 80, 0.014); rivets(S, [5.7,1.67], [14.5,1.67], 80, 0.014); rivets(S, [27.3,0.5], [42.3,0.5], 130, 0.014);
  [[6.0,6.8,0.72,0.92,skinL],[7.8,8.7,1.72,1.9,skinD],[9.6,10.4,0.7,0.9,skinD],[11.4,12.2,1.72,1.92,skinL],[12.9,14.0,0.62,0.86,skinL],[28.0,28.8,0.7,0.95,skinD],[31.2,32.2,0.66,0.9,skinL],[33.2,34.2,1.4,1.62,skinD],[35.0,35.9,0.8,1.05,skinL],[37.0,37.8,1.3,1.6,skinD],[39.0,39.6,0.8,1.1,skinL]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.026); rivets(S, [a+0.07,c+0.02], [b-0.07,c+0.02], 9, 0.013); rivets(S, [a+0.07,d-0.02], [b-0.07,d-0.02], 9, 0.013); });
  [[6.9,7.7,2.2,2.4],[9.0,9.9,2.2,2.45],[11.0,11.8,2.2,2.42],[13.0,14.0,2.2,2.45],[10.0,10.9,2.8,3.05]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?bellyD:null, 0.026, seamB));
  [8.3,11.9].forEach(s => porthole(S, s, 1.38, 0.15));
  // crew door on the left, paratroop doors ahead of the ramp
  door(S, 6.0, 6.95, 1.5, 2.12, i ? skinL : null, 0.045, gapM); if(i){ porthole(S, 6.48, 1.62, 0.1); stick(box(0.18,0.05,0.07,0.01), darkM, S, 6.75, 1.84, 0.02); [6.15,6.8].forEach(s => stick(cyl(0.03,0.03,0.1,8), steel, S, s, 1.48, 0.03)); }
  door(S, 27.6, 28.75, 1.42, 2.1, null, 0.045, gapM); porthole(S, 28.15, 1.56, 0.13); stick(box(0.2,0.05,0.07,0.01), darkM, S, 28.45, 1.8, 0.02);
  // loading ramp and upper cargo door
  len(S, 29.4, 40.6, 2.28, gapM, 0.05); hoop(S, 29.4, 2.28, PI, gapM, 0.055); hoop(S, 34.2, 2.28, PI, gapM, 0.05); hoop(S, 40.6, 2.28, PI, gapM, 0.05); [30.8,32.5,36.0,37.6,39.1].forEach(s => hoop(S, s, 2.3, PI, seamB, 0.03)); patch(S, rectQ(34.4,2.34,40.4,2.7), bellyD, 0.012, 12, 5);
  pack(() => { for(let k=0;k<5;k++){ stick(box(0.36,0.09,0.13,0.02), belly, S, 34.9+k*1.2, 2.28, 0.03); stick(cyl(0.055,0.055,0.26,8), steel, S, 29.42, 2.4+k*0.16, 0.03).rotateZ(PI/2); } }, 'rampHinges');
  // air data probes, warning sensors, lights, flare blocks
  [1.18,1.42].forEach(a => { const p = S.pt(2.3,a), n = S.nrm(2.3,a), q = p.clone().addScaledVector(n,0.16); rod(p,q,0.025,steel,8); rod(q, q.clone().add(V3(0.45,0,0)), 0.02, chrome, 8, 0.012); }); [5.42,5.56].forEach(s => stick(cyl(0.03,0.03,0.02,10), darkM, S, s, 1.7, 0.01));
  [[2.0,1.7],[42.0,1.3]].forEach(([s,a]) => blister(S, s, a, 0.5, 0.34, 0.12, diel)); dispenser(S, 9.7, 2.32, 6, 4, bellyD); dispenser(S, 39.9, 1.7, 7, 3, skinD); { stick(box(0.5,0.05,0.36,0.02), bellyD, S, 7.9, 2.62, 0.02); stick(cyl(0.14,0.14,0.03,16), lamp, S, 7.9, 2.62, 0.05); }
  [9.0,29.8].forEach(s => blade(S, s, 0.32, 0.34, 0.42)); blade(S, 8.4, 2.86, 0.3, 0.4); blade(S, 12.4, 2.92, 0.28, 0.38);
  // slim team stripe and number
  line(S, stations(5.7,41.4,0.8).map(s => [s,1.27]), team, 0.17, 0.022, 0.4); number(S, '12', sd > 0 ? 8.5 : 7.5, 1.06, sd > 0 ? -0.36 : 0.36, -0.08, seamB, 0.07);
});
len(FS, 5.6, 13.0, 0, seamM, 0.03); len(FS, 26.4, 33.4, 0, seamM, 0.03);
[[7.6,0.45,0.5],[10.6,0.55,0.6],[12.4,0.36,0.46],[27.6,0.4,0.5]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[8.8,0.36,0.46],[11.4,0.5,0.58],[14.0,0.34,0.46]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); whip(FS, 11.6, 0.12, 0.9);
beacon(FS, 9.2, 0); beacon(FS, 13.2, PI); [[5.9,0.15],[29.0,0.14]].forEach(([s,a]) => door(FS, s, s+0.8, -a, a, skinL, 0.035)); blister(FS, 31.0, 0, 1.9, 0.9, 0.34, diel);
// refuelling probe over the cockpit
pack(() => { const p = FS.pt(4.55,0), q = p.clone().add(V3(0.7,0.5,0)); rod(p.clone().add(V3(-0.6,-0.12,0)), q, 0.11, skin, 14, 0.085); rod(q, q.clone().add(V3(2.7,0.02,0)), 0.08, skin, 14, 0.065); rod(q.clone().add(V3(2.7,0.02,0)), q.clone().add(V3(2.98,0.022,0)), 0.09, steel, 14, 0.05); blister(FS, 4.85, 0, 1.6, 0.5, 0.2, skin); }, 'probe');

// ================= WING-ROOT AND GEAR FAIRINGS =================
const DORS = pod([[12.6,6.4,0,0.06,0.08,2],[13.0,6.38,0,0.7,0.34,2],[14.0,6.32,0,1.5,0.72,2.2],[15.4,6.28,0,2.05,1.0,2.4],[17,6.24,0,2.4,1.06,2.6],[21,6.24,0,2.4,1.02,2.6],[23.4,6.28,0,2.1,0.88,2.4],[25.4,6.32,0,1.5,0.55,2.2],[26.8,6.38,0,0.8,0.24,2],[27.5,6.44,0,0.08,0.06,2]], skin, 1, 48); DORS.mesh.name = 'wingRootFairing';
[14.4,16.0,17.8,19.6,21.4,23.2,25.0].forEach(s => { hoop(DORS, s, -1.3, 1.3); rivets(DORS, [s+0.1,-1.15], [s+0.1,1.15], 50, 0.014); }); [0.62,-0.62].forEach(a => len(DORS, 14.4, 25.0, a)); [1,-1].forEach(k => { door(DORS, 16.6, 17.5, k*0.18, k*0.5, skinL, 0.026); door(DORS, 18.4, 19.3, k*0.72, k*0.98, skinD, 0.026); door(DORS, 22.0, 23.0, k*0.2, k*0.52, skinD, 0.026); door(DORS, 20.0, 21.0, k*0.2, k*0.46, skinL, 0.026); });
beacon(DORS, 17.9, 0); blade(DORS, 21.7, 0, 0.36, 0.46);
const LEGS = [19.7,21.35,23.0], LZ = 2.62;
const SPON = [1,-1].map(sd => { const S = pod([[13.4,2.9,2.5,0.05,0.04,2],[13.5,2.9,2.5,0.24,0.32,2],[13.9,2.86,2.5,0.42,0.64,2.1],[15,2.7,2.5,0.72,1.04,2.4],[16.8,2.5,2.5,1,1.344,2.7],[18.6,2.42,2.5,1.12,1.456,2.9],[24.2,2.42,2.5,1.12,1.456,2.9],[26,2.56,2.5,0.98,1.28,2.6],[27.9,2.85,2.42,0.72,0.896,2.3],[29.4,3.15,2.3,0.46,0.48,2],[30.4,3.3,2.2,0.05,0.04,2]], belly, sd, 48); S.mesh.name = 'gearFairing'; return S; });
[0,1].forEach(i => { const S = SPON[i], sd = i ? -1 : 1;
  [15.2,17.2,18.7,20.5,22.2,24.2,26.0,27.8].forEach((s,k) => { hoop(S, s, 0.1, 3.0, seamB, 0.03); if(k%2) rivets(S, [s+0.09,0.3], [s+0.09,2.7], 40, 0.014); }); len(S, 15.2, 27.8, 1.5, seamB, 0.03); len(S, 15.2, 27.8, 2.45, seamB, 0.03); rivets(S, [15.4,1.45], [27.6,1.45], 90, 0.014);
  [[15.5,16.6,0.7,1.2],[17.6,18.4,0.8,1.3],[20.9,21.8,0.8,1.25],[24.5,25.6,1.7,2.2],[17.6,18.4,1.7,2.2],[24.5,25.6,0.85,1.3]].forEach(([a,b,c,d],k) => { door(S, a, b, c, d, k%2?bellyD:null, 0.026, seamB); rivets(S, [a+0.07,c+0.03],[b-0.07,c+0.03], 9, 0.013); rivets(S, [a+0.07,d-0.03],[b-0.07,d-0.03], 9, 0.013); });
  pack(() => vent(S, 16.0, 1.62, 0.8, 0.34, 8), 'louvres'); if(i){ stick(cyl(0.2,0.22,0.1,16), steel, S, 26.7, 1.3, 0.04); stick(cyl(0.16,0.16,0.02,16), nozD, S, 26.7, 1.3, 0.1); } else blister(S, 16.9, 1.3, 0.9, 0.34, 0.14, belly); dispenser(S, 27.0, 1.72, 8, 4, bellyD);
  door(S, LEGS[0]-0.75, LEGS[2]+0.75, 2.66, 3.6, null, 0.05, gapM); LEGS.forEach(s => patch(S, rectQ(s-0.68,2.72,s+0.68,3.54), darkM, 0.014, 6, 6)); });

// ================= WING =================
const AN = 0.066, WY = 6.62;
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,WY,0), B:V3(0,-Math.sin(AN),Math.cos(AN)*sd), C:V3(0,Math.cos(AN),Math.sin(AN)*sd), n:10,
  le:[[0.4,15.0],[20.9,20.7],[21.12,20.9],[21.24,21.25]], te:[[0.4,22.55],[7,22.75],[20.9,23.95],[21.12,23.95],[21.24,23.85]], th:[[0.4,1.2],[7,0.92],[20.9,0.4],[21.12,0.26],[21.24,0.08]] }));
const E1 = 6.4, E2 = 12.09;
[0,1].forEach(i => { const W = WING[i], T = W.top, Bt = W.bot, sd = i ? -1 : 1, aft = b => 0.7+0.02*b/21;
  [T,Bt].forEach((S,n) => { const sm = n ? seamB : seamM;
    // fixed leading edge, flaps in two sections, aileron
    span(W, S, 0.11, 2.6, 20.8, sm, 0.034); span(W, S, aft, 2.6, 20.6, gapM, 0.055); [2.6,8.9,9.05,15.3,15.45,20.6].forEach(b => chord(S, b, aft(b), 0.995, gapM, 0.045)); [[2.6,8.9],[9.05,15.3]].forEach(([a,b]) => { span(W, S, 0.8, a, b, sm); span(W, S, 0.9, a, b, sm); }); span(W, S, 0.88, 16.4, 18.8, gapM, 0.035); [16.4,18.8].forEach(b => chord(S, b, 0.88, 0.995, gapM, 0.03));
    [0.18,0.36,0.54].forEach((t,k) => { span(W, S, t, 2.6, 20.7, sm, k===1?0.026:0.034); for(let j=0;j<3;j++){ const a = 2.8+j*6; rivets(S, [t+0.01,a], [t+0.01,a+5.8], 50, 0.014); } });
    [3.9,5.3,7.6,8.9,10.2,13.6,15.0,16.4,17.8,19.2,20.6].forEach((b,k) => { chord(S, b, 0.12, 0.7, sm, k%3 ? 0.026 : 0.036); if(k%2) rivets(S, [0.14,b+0.08], [0.68,b+0.08], 40, 0.014); });
    [[3.2,0.4],[4.4,0.24],[8.0,0.42],[9.2,0.24],[10.4,0.4],[13.8,0.42],[15.2,0.24],[16.7,0.4],[18.1,0.24],[19.4,0.4]].forEach(([b,t],k) => { const d = 0.36/W.ch(b); patch(S, rectQ(t,b,t+d*1.7,b+0.62), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+d*1.7,b+0.62), sm, 0.024); }); });
  for(let k=0;k<7;k++){ const a = 3.0+k*1.72+(k>2?0.15:0), b = a+1.6, q = [[0.585,a],[0.69,a],[0.69,b],[0.585,b]]; patch(T, q, k%2 ? skinD : skin, 0.013, 3, 4); loop(T, q, gapM, 0.032); rivets(T, [0.592,a+0.1], [0.592,b-0.1], 10, 0.014); }
  patch(T, rectQ(0.16,2.7,0.56,3.15), walk, 0.012, 6, 3); [5.0,8.4,14.4,17.2].forEach(b => { stick(cyl(0.1,0.1,0.02,12), steel, T, 0.3, b, 0.012); }); [14.6,16,17.4,18.8,20.2,20.9].forEach(b => wick(W, b, 0.34));
  [[4.3,0.24],[7.9,0.24],[10.3,0.22],[14.0,0.2]].forEach(([b,r]) => { const te = W.te(b), c = W.pt(0.75,b,-1), e = W.pt(1,b,0), z = Math.abs(c.z), L = W.ch(b)*0.3;
    const P = pod([[te-L-0.7,c.y+0.04,z,0.02,0.02],[te-L-0.2,c.y-0.05,z,r*0.7,r*0.7],[te-L*0.5,c.y-0.16,z,r*1.1,r*1.15],[te,e.y-0.2,z,r*1.05,r*1.1],[te+0.7,e.y-0.22,z,r*0.55,r*0.6],[te+1.2,e.y-0.22,z,0.02,0.02]], belly, sd, 20); P.mesh.name = 'flapTrack'; [te-0.35,te-L*0.7].forEach(s => hoop(P, s, 1.2, 5.0, seamB, 0.026)); });
  [16.8,19.4].forEach(b => stick(box(0.7,0.1,0.12,0.03), belly, Bt, 0.72, b, 0.04));
  patch(T, rectQ(0.006,18.95,0.994,19.4), team, 0.024, 18, 3, 2);
  { const p = W.pt(0.05,21.0,0), l = add(new THREE.SphereGeometry(0.1,12,8), sd>0?grnL:redL, p.x+0.02, p.y, p.z); l.scale.set(2,0.8,0.8); const q = W.pt(0.98,20.9,0); add(new THREE.SphereGeometry(0.05,10,6), lamp, q.x, q.y, q.z); }
  [3.3,3.65].forEach(b => { const p = W.pt(0.012,b,0.2); const l = add(cyl(0.13,0.13,0.05,14), lamp, p.x+0.02, p.y, p.z); l.rotation.z = -PI/2; });
});

// ================= TP400 TURBOPROPS WITH EIGHT-BLADE SCIMITAR PROPELLERS =================
const propM = M(0x2b2e30, S_({roughness:0.6})), propE = M(0x6b6f70, S_({roughness:0.4, metalness:0.45})), propT = M(0xa5a49a, S_({roughness:0.7}));
// blade along +Y, turning towards +Z*h, thrust towards +X
function scimitar(h, r0, r1, grow=0, front=1){ const ch = pchip([[0.4,0.26],[0.8,0.42],[1.4,0.56],[1.9,0.54],[2.35,0.4],[2.6,0.22],[2.665,0.1]]), sw = pchip([[0.4,0],[1.0,0.06],[1.6,0.04],[2.1,-0.1],[2.45,-0.32],[2.665,-0.54]]), pitch = pchip([[0.4,1.15],[1.2,0.86],[2,0.62],[2.665,0.5]]), th = pchip([[0.4,0.13],[0.9,0.08],[1.8,0.045],[2.665,0.02]]);
  const tt = [0,0.05,0.2,0.45,0.7,1], sect = r => { const c = ch(r)*front+grow*2, a = pitch(r), T = th(r)+grow*2, pt = (t,k) => { const u = sw(r)+ch(r)*0.42-t*c+grow, w = k*T*0.5*Math.min(1,foil(t)); return V3(u*Math.sin(a)-w*Math.cos(a)*-1, r, (u*Math.cos(a)-w*Math.sin(a))*h); }; const p = tt.map(t => pt(t,1)); for(let i=tt.length-1;i>=1;i--) p.push(pt(tt[i],-1)); return p; };
  return loft(stations(r0,r1,0.17).map(sect), {hard:[5,6], cap0:true, cap1:true}); }
function engine(i, b, h){
  const W = WING[i], sd = i ? -1 : 1, z = b*Math.cos(AN), le = W.le(b), s0 = le-3.75, wy = W.pt(0.2,b,-1).y, y = wy-0.62, R0 = 0.56;
  // nacelle: round behind the spinner, chin intake below, running back under the wing
  const N = pod([[s0+0.36,y,z,0.5,0.5,2],[s0+0.5,y-0.02,z,0.58,0.58,2],[s0+1.0,y-0.08,z,0.68,0.7,2.2],[s0+2.0,y-0.1,z,0.74,0.8,2.4],[s0+3.4,y-0.04,z,0.74,0.8,2.5],[s0+5.0,y+0.12,z,0.68,0.66,2.4],[s0+6.6,y+0.36,z,0.54,0.44,2.2],[s0+8.0,y+0.55,z,0.34,0.24,2],[s0+8.9,y+0.64,z,0.06,0.05,2]], skin, sd, 36); N.mesh.name = 'nacelle';
  const Cn = pod([[s0+0.52,y-0.68,z,0.4,0.24,2.6],[s0+0.62,y-0.68,z,0.43,0.27,2.6],[s0+1.2,y-0.66,z,0.46,0.3,2.6],[s0+2.4,y-0.6,z,0.46,0.3,2.5],[s0+3.8,y-0.5,z,0.36,0.22,2.3],[s0+4.8,y-0.36,z,0.12,0.05,2]], belly, sd, 28); Cn.mesh.name = 'intakeScoop';
  { const m = add(new THREE.SphereGeometry(1,20,12), nozD, X(s0+0.52), y-0.68, sd*z); m.scale.set(0.02,0.19,0.345); const rg = [0.0,0.04].map((d,k) => arc(0,TAU,28).slice(0,-1).map(a => Cn.pt(s0+0.52,a).add(V3(0.012+d*0.4,0,0)).lerp(V3(X(s0+0.52),y-0.68,sd*z), k?0.16:-0.03))); add(loft(rg), lipM); }
  // oil cooler outlet, exhaust under the wing on the outboard side
  { const e = V3(X(s0+4.75), y-0.28, sd*z), D = V3(-1,-0.22,0.12*sd).normalize(), q = e.clone().addScaledVector(D,0.95); rod(e.clone().addScaledVector(D,-0.5), q, 0.33, burnt, 20, 0.29).scale.z = 1; rod(q.clone().addScaledVector(D,-0.03), q.clone().addScaledVector(D,0.012), 0.25, nozD, 18); }
  [1.0,2.0,3.2,4.4].forEach((s,k) => { hoop(N, s0+s, 0, TAU, k===2?gapM:seamM, 0.03); rivets(N, [s0+s+0.07,0], [s0+s+0.07,TAU], 44, 0.013); }); [PI/2,-PI/2].forEach(a => len(N, s0+0.7, s0+6.6, a, seamM, 0.028)); [1.2,-1.2].forEach(a => { door(N, s0+1.15, s0+1.9, a-0.3, a+0.12, skinL, 0.024); door(N, s0+2.2, s0+3.0, a-0.3, a+0.12, null, 0.024); vent(N, s0+3.7, a, 0.5, 0.26, 6); [1.3,1.75,2.4,2.8].forEach(s => stick(box(0.1,0.02,0.05,0), steel, N, s0+s, a*1.18, 0.012)); }); blister(N, s0+2.4, 0, 0.9, 0.3, 0.1, skin);
  // spinner and blades
  const hx = X(s0), sp = add(lathe([[0,0.92],[0.1,0.89],[0.24,0.76],[0.38,0.52],[0.47,0.26],[0.52,0],[0.53,-0.34],[0.49,-0.36],[0,-0.36]].reverse(),28), skinD, hx, y, sd*z); sp.rotation.z = -PI/2; sp.name = 'spinner';
  const g = scimitar(h, 0.4, 2.665), le1 = scimitar(h, 0.95, 2.5, 0.004, 0.1), tp = scimitar(h, 2.5, 2.62, 0.004); for(let k=0;k<8;k++) [[g,propM],[le1,propE],[tp,propT]].forEach(([q,m]) => { const o = add(q, m, hx, y, sd*z); o.rotation.x = k*PI/4+0.2; o.name = 'propeller'; });
  for(let k=0;k<8;k++){ const a = k*PI/4+0.2, c = add(cyl(0.15,0.17,0.05,12), steel, hx, y+Math.cos(a)*0.51, sd*z+Math.sin(a)*0.51); c.rotation.x = a; }
}
[0,1].forEach(i => { pack(() => engine(i, E1, i?-1:1), 'engine'); pack(() => engine(i, E2, i?1:-1), 'engine'); });

// ================= FIN AND T-TAIL =================
const TY = 14.2;
const FIN = lifting({ name:'fin', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[5.5,33.9],[6.4,34.6],[TY,39.7]], te:[[5.5,42.7],[6.4,42.75],[TY,43.9]], th:[[5.5,1.05],[TY,0.62]] });
lifting({ name:'finFillet', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:6, le:[[6.2,31.0],[6.5,32.0],[7.0,33.5],[7.6,34.9],[8.4,36.1]], te:[[6.2,38.0],[6.5,38.1],[7.0,38.3],[7.6,38.5],[8.4,38.7]], th:[[6.2,0.6],[7.0,0.68],[8.4,0.72]] });
[FIN.top,FIN.bot].forEach(S => { span(FIN, S, 0.66, 6.7, 13.6, gapM, 0.055); [6.7,10.2,13.6].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.045)); span(FIN, S, 0.84, 6.7, 13.6, seamM, 0.03);
  [0.1,0.34,0.5].forEach((t,k) => { span(FIN, S, t, k?7.0:8.3, 13.7, seamM, 0.03); rivets(S, [t+0.012,8.4], [t+0.012,13.6], 50, 0.014); }); [7.7,8.9,10.1,11.3,12.5,13.5].forEach((b,k) => { chord(S, b, k<1?0.34:0.03, 0.66, seamM, 0.03); rivets(S, [k<1?0.36:0.05,b+0.09], [0.64,b+0.09], 36, 0.014); });
  [[7.95,0.38,0.5,skinD],[9.1,0.14,0.3,skinL],[10.3,0.38,0.5,skinL],[11.5,0.16,0.31,skinD]].forEach(([b,a,c,m]) => { patch(S, rectQ(a,b,c,b+0.6), m, 0.012, 3, 3); loop(S, rectQ(a,b,c,b+0.6), seamM, 0.024); }); [7.4,9.2,11.4,13.0].forEach(b => stick(box(0.6,0.1,0.12,0.03), skin, S, 0.66, b, 0.03));
  patch(S, rectQ(0.006,12.1,0.64,12.46), team, 0.024, 14, 3, 2); });
[7.4,9.0,11.4,12.8].forEach(b => wick(FIN, b, 0.34));
const BUL = pod([[37.9,TY,0,0.02,0.02],[38.1,TY,0,0.17,0.17],[38.6,TY,0,0.32,0.32],[39.6,TY,0,0.42,0.43],[41.4,TY,0,0.46,0.47],[43.2,TY,0,0.38,0.4],[44.4,TY,0,0.2,0.22],[45.1,TY,0,0.02,0.02]], skin, 1, 32); BUL.mesh.name = 'tailBullet';
[39.4,41.0,42.8,44.0].forEach(s => hoop(BUL, s, 0, TAU)); beacon(BUL, 40.6, 0); add(new THREE.SphereGeometry(0.06,10,8), lamp, X(45.06), TY, 0);
[1,-1].forEach(sd => { const T = lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN,TY,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.1,38.9],[9.35,43.0],[9.5,43.2]], te:[[0.1,43.4],[9.35,44.95],[9.5,44.95]], th:[[0.1,0.5],[9.35,0.2],[9.5,0.07]] });
  [T.top,T.bot].forEach((S,n) => { const sm = n ? seamB : seamM; span(T, S, 0.7, 0.55, 9.1, gapM, 0.05); [0.55,4.8,9.1].forEach(b => chord(S, b, 0.7, 0.995, gapM, 0.04)); span(T, S, 0.87, 0.55, 4.0, gapM, 0.03); chord(S, 4.0, 0.87, 0.995, gapM, 0.03); [0.1,0.3,0.5].forEach((t,k) => { span(T, S, t, 0.55, 9.2, sm, 0.028); if(k) rivets(S, [t+0.02,0.7], [t+0.02,9.0], 60, 0.014); }); [1.8,3.2,4.6,6.0,7.4,8.7].forEach(b => { chord(S, b, 0.03, 0.7, sm, 0.028); rivets(S, [0.1,b+0.08], [0.68,b+0.08], 24, 0.013); });
    [[2.1,0.12],[4.9,0.33],[6.3,0.12],[3.5,0.33]].forEach(([b,t],k) => { patch(S, rectQ(t,b,t+0.13,b+0.7), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+0.13,b+0.7), sm, 0.024); }); }); [5.4,6.8,8.0,9.1].forEach(b => wick(T, b, 0.28)); [2.6,6.4].forEach(b => stick(box(0.6,0.1,0.12,0.03), belly, T.bot, 0.7, b, 0.03)); });

// ================= UNDERCARRIAGE: three twin-wheel legs a side, twin nosewheel =================
function twin(s, z, R, W, o, yTop, dir){ const x = X(s); [-1,1].forEach(k => wheel(x, R, z+k*o, W, k, 10)); pack(() => {
  const ax = add(cyl(0.08,0.08,o*2+W*0.6,14), white, x, R, z); ax.rotation.x = PI/2; add(box(0.36,0.32,0.22,0.05), white, x, R+0.06, z); [-1,1].forEach(k => { const b = add(cyl(R*0.42,R*0.42,W*0.3,20), steel, x, R, z+k*(o-W*0.42)); b.rotation.x = PI/2; });
  rod(V3(x,R+0.1,z), V3(x,R+0.5,z), 0.09, chrome, 16); rod(V3(x,R+0.38,z), V3(x,yTop,z), 0.14, white, 18); rod(V3(x,R+0.36,z), V3(x,R+0.45,z), 0.16, whiteD, 18); links(x-0.13, R+0.56, R+0.1, z, -0.26, 0.04); rod(V3(x+dir*0.05,R+0.5,z), V3(x+dir*0.85,yTop,z), 0.06, white, 12); [1,-1].forEach(k => rod(V3(x+0.15,yTop,z+k*0.08), V3(x+0.12,R+0.12,z+k*0.1), 0.013, gapM, 6)); }, 'leg'); }
tag(() => { [1,-1].forEach(sd => { LEGS.forEach(s => twin(s, LZ*sd, 0.62, 0.42, 0.36, 1.3, 1)); pack(() => { [1,-1].forEach(k => { const d = add(box(4.6,0.5,0.05,0.02), belly, X(LEGS[1]), 0.86, sd*LZ+k*0.92); d.rotation.x = -k*0.16; [-1.7,-0.6,0.6,1.7].forEach(e => { const r = add(box(0.05,0.44,0.05,0), whiteD, X(LEGS[1])+e, 0.86, sd*LZ+k*0.88); r.rotation.x = -k*0.16; }); }); }, 'gearDoor'); });
  twin(5.4, 0, 0.5, 0.32, 0.3, 1.35, 1); pack(() => { [1,-1].forEach(sd => { const d = add(box(1.9,0.6,0.045,0.02), belly, X(5.5), 0.84, sd*0.66); d.rotation.x = -sd*0.12; [-0.6,0,0.6].forEach(k => { const r = add(box(0.05,0.5,0.05,0), whiteD, X(5.5)+k, 0.84, sd*0.62); r.rotation.x = -sd*0.12; }); const l = add(cyl(0.1,0.08,0.1,14), steel, X(5.12), 1.12, sd*0.14); l.rotation.z = -PI/2; const g = add(cyl(0.085,0.085,0.02,14), lamp, X(5.06), 1.12, sd*0.14); g.rotation.z = PI/2; }); add(box(0.1,0.08,0.4,0.01), whiteD, X(5.22), 1.12, 0); }, 'noseDoor'); }, 'gear');
[0,1].forEach(i => patch(FU[i], rectQ(4.5,2.9,6.5,PI), darkM, 0.02, 6, 4));
}});
