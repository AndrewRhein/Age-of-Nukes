// G550 Nahshon-Eitam: 29.4 m long, 28.5 m span with winglets, 7.9 m high, two BR710 engines at the tail. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// RADARS are fixed (no turning dome): cheek arrays centred at (3.70, 2.48, +1.72 / -1.72), nose radome (14.0, 2.20, 0), tail radome (-11.9, 3.12, 0).
registerVehicle({ id:'il-eitam', name:'Nahshon-Eitam', nation:'Israel', role:'Airborne early warning aircraft', build(K){
const XN = 14.7, X = s => XN - s;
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

const radM = paint(0x4c5357, S_({roughness:0.6})), radL = paint(0x838b90, S_({roughness:0.6}));

// ================= FUSELAGE: slim cabin, bulged nose radome, fat tail radome =================
const F = {
  top: pchip([[0,2.17],[0.03,2.36],[0.1,2.51],[0.25,2.68],[0.55,2.87],[1.0,3.0],[1.6,3.06],[2.2,3.09],[2.45,3.13],[2.8,3.32],[3.2,3.5],[3.8,3.61],[4.8,3.65],[19,3.65],[22,3.64],[24.2,3.68],[25.6,3.78],[26.6,3.72],[27.3,3.5],[27.7,3.28],[27.85,3.1]]),
  bot: pchip([[0,2.13],[0.03,1.92],[0.1,1.77],[0.25,1.6],[0.55,1.42],[1.0,1.29],[1.6,1.23],[2.6,1.22],[5,1.24],[16.8,1.24],[18.4,1.36],[20.5,1.74],[22.6,2.2],[24.2,2.46],[25.6,2.48],[26.6,2.55],[27.3,2.76],[27.7,2.96],[27.85,3.08]]),
  hw: pchip([[0,0.02],[0.03,0.21],[0.1,0.37],[0.25,0.55],[0.55,0.76],[1.0,0.91],[1.6,0.98],[2.4,1.0],[3.2,1.06],[4.2,1.15],[5.4,1.195],[17,1.195],[19,1.14],[21,0.98],[22.8,0.78],[24.2,0.66],[25.6,0.67],[26.6,0.6],[27.3,0.42],[27.7,0.2],[27.85,0.03]]),
  cy: pchip([[0,2.15],[1.0,2.16],[2.4,2.18],[4,2.4],[5.4,2.45],[17,2.45],[20.5,2.68],[24,3.06],[27.85,3.09]]), end: 27.85 };
const SPLIT = 1.92, fst = [0,0.012,0.03,0.06,0.1,0.17,0.25,0.38].concat(stations(0.55,5.4,0.15), [5.9,6.6]).concat(stations(7.6,16.4,1.4), stations(17,27.2,0.42), [27.45,27.6,27.72,27.8,F.end]).sort((a,b) => a-b);
const FU = bodySkin(F, SPLIT, fst, 'fuselage'), FS = FU[0], cover = (st,mat,name) => add(loft(st.map(s => ringOf(FS,s).map((p,i) => p.addScaledVector(FS.nrm(Math.min(Math.max(s,0.03),27.7),i/44*TAU),0.012)))), mat).name = name;
cover([0,0.012,0.03,0.06,0.1,0.17,0.25,0.38,0.55,0.75,1.0,1.3,1.6,1.9,2.12], radM, 'noseRadome'); hoop(FS, 2.14, 0, TAU, gapM, 0.03); cover([24.62,24.9,25.3,25.7,26.1,26.5,26.85,27.15,27.4,27.6,27.72,27.8,27.84], radM, 'tailRadome'); hoop(FS, 24.6, 0, TAU, gapM, 0.03);
for(let k=0;k<8;k++){ const a = k*PI/4+0.39; line(FS, stations(0.35,2.0,0.3).map(s => [s,a]), seamM, 0.016, 0.016, 0.4); line(FS, stations(24.8,27.3,0.4).map(s => [s,a]), seamM, 0.016, 0.016, 0.4); }
[0,1].forEach(i => { const S = FU[i], sd = i ? -1 : 1, pane = q => { patch(S, q, glassM, 0.022, 6, 7); line(S, [...q, q[0]], frameM, 0.045, 0.032, 0.1); }, aY = (s,y) => [s, Math.acos((y-F.cy(s))/(F.top(s)-F.cy(s)))];
  // flight deck: windscreen and two side panes
  pane([[2.36,0.035],[3.08,0.035],[3.02,0.6],[2.44,0.72]]); pane([aY(2.6,2.86),aY(3.06,3.28),aY(3.5,3.27),aY(3.2,2.84)]); pane([aY(3.3,2.86),aY(3.58,3.24),aY(3.95,3.2),aY(3.98,2.9)]);
  { const p = S.pt(2.3,0.14), q = S.pt(2.78,0.4); rod(p.addScaledVector(S.nrm(2.3,0.14),0.035), q.addScaledVector(S.nrm(2.78,0.4),0.04), 0.01, gapM, 6); }
  // frames and joints
  [4.1,5.2,6.4,7.6,8.8,10.0,11.2,12.4,13.6,14.8,16.0,17.2,18.4,19.6,20.8,22.0,23.2].forEach((s,k) => { hoop(S, s, 0, SPLIT, seamM, k%3?0.02:0.028, 0.013); hoop(S, s, SPLIT, PI, seamB, 0.024, 0.013); if(k%2) rivets(S, [s+0.07,0.05], [s+0.07,SPLIT-0.05], 40, 0.011); });
  [0.55].forEach(a => len(S, 4.1, 24.4, a, seamM, 0.022)); [1.5].forEach(a => len(S, 17.2, 24.4, a, seamM, 0.022)); len(S, 4.1, 24.4, SPLIT, seamB, 0.024); len(S, 4.1, 9, 2.6, seamB, 0.024); rivets(S, [4.2,0.5], [24.3,0.5], 150, 0.011); rivets(S, [17.3,1.55], [24.3,1.55], 60, 0.011);
  [[4.4,4.95,0.66,0.92,skinD],[6.6,7.3,0.6,0.86,skinL],[9.0,9.7,0.6,0.86,skinD],[11.4,12.1,0.6,0.86,skinL],[14.0,14.7,0.6,0.86,skinD],[18.6,19.2,0.62,0.95,skinL],[21.0,21.6,1.75,2.1,skinD],[22.3,22.9,0.8,1.2,skinL],[23.4,24.0,1.4,1.9,skinD]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.02); rivets(S, [a+0.06,c+0.03], [b-0.06,c+0.03], 7, 0.01); rivets(S, [a+0.06,d-0.03], [b-0.06,d-0.03], 7, 0.01); });
  [[5.4,6.1,2.1,2.42],[7.0,7.7,2.15,2.45],[8.0,8.6,2.7,3.05],[19.0,19.7,2.2,2.6],[20.2,20.9,2.7,3.05]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?bellyD:null, 0.02, seamB));
  // airstair door on the left, baggage door, oval cabin windows left clear behind the arrays
  if(i){ door(S, 4.05, 4.85, 1.02, 1.95, skinL, 0.034, gapM); stick(box(0.15,0.04,0.055,0.01), darkM, S, 4.7, 1.55, 0.016); } else door(S, 4.2, 4.75, 1.3, 1.75, null, 0.026, gapM); door(S, 19.9, 20.6, 1.0, 1.35, null, 0.026, gapM);
  [17.55,18.3].forEach(s => { stick(cyl(0.2,0.21,0.025,20), skinD, S, s, 1.16, 0.006).scale.set(1.3,1,0.95); stick(cyl(0.155,0.155,0.025,20), glassD, S, s, 1.16, 0.012).scale.set(1.35,1,0.95); });
  // probes, vents, antennas, warning sensors, flare blocks
  [1.45,1.72].forEach(a => { const p = S.pt(2.26,a), n = S.nrm(2.26,a), q = p.clone().addScaledVector(n,0.11); rod(p,q,0.018,steel,8); rod(q, q.clone().add(V3(0.32,0,0)), 0.014, chrome, 8, 0.009); }); [3.78,3.9].forEach(s => stick(cyl(0.022,0.022,0.015,10), darkM, S, s, 1.75, 0.008));
  [[3.6,1.95],[23.9,1.1]].forEach(([s,a]) => blister(S, s, a, 0.42, 0.26, 0.11, diel)); pack(() => { vent(S, 21.7, 1.4, 0.5, 0.26, 6); vent(S, 22.9, 2.1, 0.4, 0.24, 5); }, 'louvres'); dispenser(S, 22.3, 1.6, 5, 3, skinD);
  [6.0,12.8,16.8].forEach(s => blade(S, s, 0.36, 0.22, 0.28)); [9.0,18.2].forEach(s => blade(S, s, 2.82, 0.22, 0.28));
  // slim stripe and number on the rear body
  line(S, stations(17.0,24.4,0.6).map(s => [s,1.4]), team, 0.1, 0.018, 0.3);
});
len(FS, 4.1, 17.6, 0, seamM, 0.022); [[5.4,0.3,0.34],[10.8,0.36,0.4],[13.6,0.3,0.36],[15.4,0.34,0.38]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[4.9,0.26,0.32],[7.4,0.34,0.38],[18.7,0.3,0.34],[21.4,0.26,0.32]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); whip(FS, 14.5, 0.12, 0.6);
beacon(FS, 12.2, 0); beacon(FS, 8.2, PI);
// satellite domes on the back, sensor blisters under the belly
{ const dome = (s,L,w,h) => { blister(FS, s, 0, L, w, h, radL); stick(cyl(0.5,0.5,0.02,28), skinD, FS, s, 0, 0.012, V3(-1,0,0)).scale.set(L*1.06,1,w*1.08); }; dome(8.1,2.3,1.02,0.46); dome(16.6,1.7,0.84,0.36); blister(FS, 6.4, PI, 1.3, 0.7, 0.24, radM); blister(FS, 19.7, PI, 1.1, 0.6, 0.22, radM); }

// ================= CONFORMAL CHEEK RADARS =================
const CH = [1,-1].map(sd => { const P = pod([[4.95,2.56,0.98,0.04,0.12,2],[5.2,2.53,1.02,0.24,0.38,2.3],[5.7,2.5,1.03,0.47,0.58,2.7],[6.5,2.48,1.04,0.62,0.68,3.2],[7.4,2.48,1.04,0.68,0.7,3.5],[14.6,2.48,1.04,0.68,0.7,3.5],[15.5,2.48,1.04,0.6,0.66,3.1],[16.3,2.51,1.03,0.4,0.52,2.6],[16.8,2.56,1.0,0.16,0.34,2.2],[17.05,2.56,0.97,0.03,0.1,2]], skin, sd, 40); P.mesh.name = 'cheekRadar'; return P; });
[0,1].forEach(i => { const C = CH[i];
  // long radar window with its frame and antenna-bay joints, team stripe along the top edge
  patch(C, rectQ(6.35,1.04,15.6,2.12), radM, 0.012, 34, 10); loop(C, rectQ(6.35,1.04,15.6,2.12), gapM, 0.028); [7.67,8.99,10.31,11.63,12.95,14.27].forEach(s => { line(C, arc(1.04,2.12,10).map(a => [s,a]), seamM, 0.022, 0.018); rivets(C, [s+0.06,1.1], [s+0.06,2.06], 14, 0.011); });
  [1.0,2.16].forEach(a => rivets(C, [6.4,a], [15.55,a], 90, 0.011)); [5.75,6.3,8.2,9.9,11.6,13.3,15.0,15.7].forEach(s => { hoop(C, s, 0.05, 0.98, seamM, 0.022); hoop(C, s, 2.2, 3.1, seamB, 0.022); }); [[8.4,9.1],[10.1,10.8],[11.8,12.5],[13.5,14.2]].forEach(([a,b],k) => { door(C, a, b, 0.3, 0.62, k%2?skinL:null, 0.02); door(C, a, b, 2.5, 2.85, k%2?null:bellyD, 0.02, seamB); });
  line(C, stations(5.9,16.0,0.5).map(s => [s,0.84]), team, 0.1, 0.018, 0.3); vent(C, 16.0, 1.57, 0.34, 0.3, 5); });

// ================= WING, WINGLETS, BELLY FAIRING =================
const BELLYF = pod([[8.3,1.55,0,0.06,0.06,2],[8.9,1.52,0,0.72,0.34,2.3],[10.0,1.48,0,1.18,0.5,2.7],[11.5,1.46,0,1.3,0.55,2.9],[15.8,1.46,0,1.3,0.55,2.9],[17.4,1.55,0,1.1,0.46,2.6],[18.8,1.72,0,0.66,0.26,2.3],[19.6,1.84,0,0.05,0.05,2]], belly, 1, 44); BELLYF.mesh.name = 'bellyFairing';
[9.8,11.2,12.6,14.0,17.0].forEach(s => hoop(BELLYF, s, 1.5, TAU-1.5, seamB, 0.024)); len(BELLYF, 9.8, 17.4, PI, gapM, 0.028); [1,-1].forEach(k => { door(BELLYF, 10.1, 10.9, PI-k*0.6, PI-k*0.2, bellyD, 0.022, seamB); door(BELLYF, 12.8, 13.6, PI-k*0.6, PI-k*0.2, null, 0.022, seamB); });
const AN = 0.055, WY = 1.56;
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,WY,0), B:V3(0,Math.sin(AN),Math.cos(AN)*sd), C:V3(0,Math.cos(AN),-Math.sin(AN)*sd), n:10,
  le:[[0.4,9.75],[1.3,10.45],[13.55,17.85],[13.72,18.02]], te:[[0.4,16.3],[4.5,16.95],[13.55,19.5],[13.72,19.6]], th:[[0.4,0.78],[1.3,0.66],[4.5,0.44],[13.55,0.17],[13.72,0.15]] }));
[0,1].forEach(i => { const W = WING[i], T = W.top, Bt = W.bot, sd = i ? -1 : 1, aft = b => b < 4.5 ? 1-1.25/W.ch(b) : 0.73;
  [T,Bt].forEach((S,n) => { const sm = n ? seamB : seamM;
    span(W, S, 0.1, 1.6, 13.5, sm, 0.026); span(W, S, aft, 1.7, 13.3, gapM, 0.038); [1.7,4.6,8.9,9.0,13.3].forEach(b => chord(S, b, aft(b), 0.995, gapM, 0.032)); [0.19,0.37,0.55].forEach((t,k) => { span(W, S, t, 1.6, 13.5, sm, k===1?0.02:0.026); for(let j=0;j<2;j++){ const a = 1.8+j*5.9; rivets(S, [t+0.01,a], [t+0.01,a+5.6], 54, 0.011); } });
    [2.4,3.4,4.6,5.7,6.8,7.9,9.0,10.1,11.2,12.3].forEach((b,k) => { chord(S, b, 0.11, 0.7, sm, k%3 ? 0.02 : 0.026); if(k%2) rivets(S, [0.13,b+0.07], [0.68,b+0.07], 30, 0.011); });
    [[2.0,0.42],[3.0,0.24],[4.0,0.42],[5.0,0.24],[6.1,0.42],[7.2,0.24],[8.3,0.42],[9.4,0.24],[10.5,0.42]].forEach(([b,t],k) => { const d = 0.28/W.ch(b); patch(S, rectQ(t,b,t+d*1.7,b+0.46), n ? bellyD : (k%2?skinD:skinL), 0.01, 3, 3); loop(S, rectQ(t,b,t+d*1.7,b+0.46), sm, 0.018); }); });
  [[1.9,1.3],[3.3,1.2],[5.2,1.5],[6.9,1.5]].forEach(([a,L],k) => { const b = a+L, d = x => aft(x)-0.42/W.ch(x), q = [[d(a),a],[aft(a)-0.012,a],[aft(b)-0.012,b],[d(b),b]]; patch(T, q, k%2 ? skinD : skin, 0.011, 3, 4); loop(T, q, gapM, 0.022); });
  [3.6,7.0,10.8].forEach(b => stick(cyl(0.07,0.07,0.015,12), steel, T, 0.3, b, 0.01)); [9.6,10.7,11.8,12.9].forEach(b => wick(W, b, 0.22)); { pack(() => { for(let k=0;k<14;k++) stick(box(0.1,0.05,0.01,0), skinD, T, 0.3, 5.2+k*0.52, 0.022, V3(1,0,0.2*sd)); }, 'vortexGenerators'); }
  [[3.1,0.12],[5.9,0.12],[8.0,0.11]].forEach(([b,r]) => { const te = W.te(b), c = W.pt(0.8,b,-1), e = W.pt(1,b,0), z = Math.abs(c.z), L = 1.0; const P = pod([[te-L-0.45,c.y+0.02,z,0.02,0.02],[te-L-0.1,c.y-0.03,z,r*0.7,r*0.7],[te-L*0.4,c.y-0.06,z,r,r],[te+0.15,e.y-0.07,z,r*0.7,r*0.7],[te+0.5,e.y-0.07,z,0.02,0.02]], belly, sd, 18); P.mesh.name = 'flapTrack'; });
  patch(T, rectQ(0.006,12.75,0.994,13.05), team, 0.02, 16, 3, 2); [1.75,2.0].forEach(b => { const p = W.pt(0.012,b,0.2); const l = add(cyl(0.085,0.085,0.04,14), lamp, p.x+0.02, p.y, p.z); l.rotation.z = -PI/2; });
  // winglet on a curved root, tip lights, sensor fairing at the joint
  const tip = W.pt(0,13.7,0), WL = lifting({ name:'winglet', mat:skin, O:V3(XN,tip.y,tip.z), B:V3(0,1,0.32*sd), C:V3(0,-0.32*sd,1), n:7, le:[[-0.06,17.98],[0.12,18.16],[1.42,19.62],[1.54,19.9]], te:[[-0.06,19.58],[0.12,19.68],[1.42,20.42],[1.54,20.45]], th:[[-0.06,0.15],[0.2,0.13],[1.42,0.06],[1.54,0.025]] });
  [WL.top,WL.bot].forEach(S => { span(WL, S, 0.12, 0.15, 1.42, seamM, 0.022); span(WL, S, 0.62, 0.15, 1.38, seamM, 0.02); [0.4,0.95].forEach(b => { chord(S, b, 0.05, 0.96, seamM, 0.02); rivets(S, [0.1,b+0.05], [0.92,b+0.05], 12, 0.01); }); });
  { const e = pod([[17.55,tip.y,Math.abs(tip.z),0.02,0.02],[17.8,tip.y,Math.abs(tip.z),0.075,0.075],[19.4,tip.y,Math.abs(tip.z),0.08,0.08],[19.9,tip.y,Math.abs(tip.z),0.02,0.02]], radM, sd, 16); e.mesh.name = 'tipSensor'; const p = V3(X(17.74), tip.y, tip.z+0.05*sd), l = add(new THREE.SphereGeometry(0.06,12,8), sd>0?grnL:redL, p.x, p.y, p.z); l.scale.set(1.8,0.8,0.8); const q = WL.pt(0.98,1.4,0); add(new THREE.SphereGeometry(0.035,10,6), lamp, q.x, q.y, q.z); wick(WL, 0.8, 0.16); wick(WL, 1.25, 0.16); }
});

// ================= TWO BR710 ENGINES ON THE REAR BODY =================
[0,1].forEach(i => pack(() => { const sd = i ? -1 : 1, s0 = 17.45, y = 2.98, z = 2.18, ringAt = (s,r) => arc(0,TAU,40).slice(0,-1).map(a => V3(X(s0+s), y+r*Math.cos(a), sd*(z+r*Math.sin(a))));
  const N = pod([[0.08,0.71],[0.22,0.755],[0.6,0.815],[1.2,0.85],[2.2,0.85],[3.1,0.8],[3.9,0.7],[4.55,0.585]].map(([s,r]) => [s0+s,y,z,r,r]), skin, sd, 40, false); N.mesh.name = 'nacelle';
  add(loft([[0.08,0.71],[0.03,0.68],[0.004,0.645],[0,0.625]].map(([s,r]) => ringAt(s,r))), lipM).name = 'inletLip'; add(loft([[0,0.625],[0.02,0.6],[0.09,0.575],[0.25,0.57]].map(([s,r]) => ringAt(s,r)), {inward:true}), lipM); add(loft([[0.25,0.57],[0.55,0.585],[0.9,0.6]].map(([s,r]) => ringAt(s,r)), {inward:true}), ductM);
  const disc = (s,r,mat) => { const d = add(cyl(r,r,0.03,32), mat, X(s0+s), y, sd*z); d.rotation.z = PI/2; }, spun = (P,m,n=26) => { const c = add(lathe(P,n), m, X(s0), y, sd*z); c.rotation.z = PI/2; return c; }; disc(0.9, 0.61, darkM);
  { const c = add(lathe([[0,0],[0.2,0],[0.18,0.08],[0.11,0.2],[0.04,0.29],[0,0.3]],22), whiteD, X(s0+0.86), y, sd*z); c.rotation.z = -PI/2; }
  for(let k=0;k<24;k++){ const a = k/24*TAU, m = add(box(0.018,0.42,0.13,0), bladeM, X(s0+0.8), y+Math.cos(a)*0.38, sd*z+Math.sin(a)*0.38); m.rotation.set(a,0,0); m.rotateY(0.65); }
  // plain nozzle with a lobed mixer inside
  spun([[0.59,4.53],[0.575,4.75],[0.545,4.98],[0.52,4.99],[0.52,4.8],[0.54,4.5]], nozM).name = 'nozzle'; add(loft([[4.95,0.522],[4.5,0.53],[4.1,0.54]].map(([s,r]) => ringAt(s,r)), {inward:true}), nozD); disc(4.15, 0.53, nozD); spun([[0.17,4.1],[0.15,4.45],[0.08,4.75],[0,4.9]], burnt); for(let k=0;k<12;k++){ const a = k/12*TAU, m = add(box(0.5,0.17,0.03,0), burnt, X(s0+4.35), y+Math.cos(a)*0.33, sd*z+Math.sin(a)*0.33); m.rotation.x = a; }
  [0.42,1.0,2.4,3.3].forEach((s,k) => { hoop(N, s0+s, 0, TAU, k===2?gapM:seamM, 0.026); rivets(N, [s0+s+0.06,0], [s0+s+0.06,TAU], 40, 0.011); }); [0.35,PI-0.35].forEach(a => len(N, s0+0.5, s0+4.4, a, seamM, 0.024)); [1.1,1.5,1.9,2.2].forEach(s => stick(box(0.08,0.018,0.05,0), steel, N, s0+s, PI-0.42, 0.012)); door(N, s0+1.2, s0+1.85, 1.0, 1.5, skinL, 0.02); door(N, s0+2.6, s0+3.1, 1.2, 1.8, null, 0.02); vent(N, s0+2.05, 2.2, 0.32, 0.18, 5); blister(N, s0+1.3, 0.5, 0.6, 0.18, 0.06, skin);
  // stub pylon to the body
  const PY = lifting({ name:'pylon', mat:skin, O:V3(XN,y,0), B:V3(0,0,sd), C:V3(0,1,0), n:5, le:[[0.7,18.1],[1.6,18.45]], te:[[0.7,22.6],[1.6,22.0]], th:[[0.7,0.42],[1.6,0.36]] }); [PY.top,PY.bot].forEach(S => { [0.3,0.6].forEach(t => span(PY, S, t, 1.05, 1.4, seamM, 0.022)); chord(S, 1.28, 0.08, 0.94, seamM, 0.022); rivets(S, [0.1,1.22], [0.92,1.22], 24, 0.011); }); }, 'engine'));

// ================= FIN AND T-TAIL =================
const TY = 7.36;
const FIN = lifting({ name:'fin', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[3.3,19.4],[3.75,20.6],[4.3,21.55],[TY,24.95]], te:[[3.3,26.2],[4.3,26.6],[TY,28.0]], th:[[3.3,0.5],[4.3,0.44],[TY,0.32]] });
lifting({ name:'finFillet', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:5, le:[[3.45,17.7],[3.66,18.5],[3.95,19.9],[4.35,21.3]], te:[[3.45,22.4],[3.66,22.5],[3.95,22.7],[4.35,22.9]], th:[[3.45,0.28],[3.95,0.32],[4.35,0.34]] });
[FIN.top,FIN.bot].forEach(S => { span(FIN, S, 0.7, 4.35, 7.1, gapM, 0.036); [4.35,7.1].forEach(b => chord(S, b, 0.7, 0.995, gapM, 0.032)); [0.1,0.33,0.52].forEach(t => { span(FIN, S, t, 4.4, 7.2, seamM, 0.022); rivets(S, [t+0.014,4.45], [t+0.014,7.15], 34, 0.011); }); [4.6,5.2,5.8,6.4,7.0].forEach(b => { chord(S, b, 0.03, 0.7, seamM, 0.022); rivets(S, [0.05,b+0.06], [0.68,b+0.06], 26, 0.011); });
  [[4.7,0.36,0.5,skinD],[6.0,0.12,0.28,skinL]].forEach(([b,a,c,m]) => { patch(S, rectQ(a,b,c,b+0.4), m, 0.01, 3, 3); loop(S, rectQ(a,b,c,b+0.4), seamM, 0.018); }); [4.7,5.7,6.7].forEach(b => stick(box(0.4,0.07,0.08,0.02), skin, S, 0.7, b, 0.022)); patch(S, rectQ(0.006,6.52,0.69,6.76), team, 0.018, 14, 3, 2); }); [5,6,6.9].forEach(b => wick(FIN, b, 0.22)); number(FIN.top, '537', FIN.f(25.7,5.6), 5.5, -0.062, 0.18, seamB, 0.05); number(FIN.bot, '537', FIN.f(24.55,5.6), 5.5, 0.062, 0.18, seamB, 0.05);
const BUL = pod([[24.4,TY+0.05,0,0.02,0.02],[24.6,TY+0.06,0,0.16,0.16],[25.1,TY+0.08,0,0.27,0.27],[25.9,TY+0.09,0,0.3,0.3],[27.2,TY+0.06,0,0.24,0.24],[28.2,TY+0.04,0,0.13,0.13],[28.7,TY+0.03,0,0.02,0.02]], skin, 1, 30); BUL.mesh.name = 'tailBullet'; [25.2,26.2,27.3].forEach(s => hoop(BUL, s, 0, TAU, seamM, 0.022)); blister(BUL, 25.75, 0, 1.5, 0.62, 0.24, radL); beacon(BUL, 27.0, 0); add(new THREE.SphereGeometry(0.045,10,8), lamp, X(28.66), TY+0.03, 0);
[1,-1].forEach(sd => { const T = lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN,TY+0.02,0), B:V3(0,-0.03,sd), C:V3(0,1,0.03*sd), n:6, le:[[0.08,24.95],[5.2,28.05],[5.33,28.22]], te:[[0.08,27.75],[5.2,29.36],[5.33,29.4]], th:[[0.08,0.3],[5.2,0.11],[5.33,0.04]] });
  [T.top,T.bot].forEach((S,n) => { const sm = n ? seamB : seamM; span(T, S, 0.7, 0.4, 5.1, gapM, 0.034); [0.4,5.1].forEach(b => chord(S, b, 0.7, 0.995, gapM, 0.03)); [0.12,0.33,0.52].forEach((t,k) => { span(T, S, t, 0.4, 5.15, sm, 0.02); if(k) rivets(S, [t+0.02,0.5], [t+0.02,5.0], 40, 0.011); }); [1.2,2.1,3.0,3.9,4.7].forEach(b => { chord(S, b, 0.03, 0.7, sm, 0.02); rivets(S, [0.1,b+0.06], [0.68,b+0.06], 16, 0.01); }); [[1.4,0.14],[2.3,0.35],[3.2,0.14]].forEach(([b,t],k) => { patch(S, rectQ(t,b,t+0.15,b+0.45), n ? bellyD : (k%2?skinD:skinL), 0.01, 3, 3); loop(S, rectQ(t,b,t+0.15,b+0.45), sm, 0.018); }); }); [3.2,4.2,5.0].forEach(b => wick(T, b, 0.2)); [1.6,3.6].forEach(b => stick(box(0.4,0.08,0.09,0.02), belly, T.bot, 0.7, b, 0.024)); });

// ================= UNDERCARRIAGE: twin wheels on short legs =================
function twin(s, z, R, W, o, yTop, dir){ const x = X(s); [-1,1].forEach(k => wheel(x, R, z+k*o, W, k, 9)); pack(() => { const a = add(cyl(0.06,0.06,o*2+W*0.6,14), white, x, R, z); a.rotation.x = PI/2; add(box(0.24,0.22,0.16,0.04), white, x, R+0.04, z); [-1,1].forEach(k => { const b = add(cyl(R*0.42,R*0.42,W*0.3,20), steel, x, R, z+k*(o-W*0.42)); b.rotation.x = PI/2; });
  rod(V3(x,R+0.08,z), V3(x,R+0.36,z), 0.062, chrome, 16); rod(V3(x,R+0.28,z), V3(x,yTop,z), 0.095, white, 18); rod(V3(x,R+0.26,z), V3(x,R+0.33,z), 0.112, whiteD, 18); links(x-0.09, R+0.4, R+0.08, z, -0.18, 0.028); rod(V3(x+dir*0.04,R+0.4,z), V3(x+dir*0.7,yTop+0.06,z), 0.042, white, 12); [1,-1].forEach(k => rod(V3(x+0.1,yTop,z+k*0.05), V3(x+0.08,R+0.1,z+k*0.07), 0.01, gapM, 6)); }, 'leg'); }
tag(() => { [1,-1].forEach(sd => { twin(15.75, 2.15*sd, 0.445, 0.27, 0.235, 1.6, 1); pack(() => { rod(V3(X(15.75),1.1,2.12*sd), V3(X(15.7),1.35,1.1*sd), 0.05, white, 12); const d = add(box(0.75,0.72,0.035,0.01), belly, X(15.75), 1.06, 2.58*sd); d.rotation.x = -sd*0.1; [-0.26,0.26].forEach(k => { const r = add(box(0.04,0.6,0.04,0), whiteD, X(15.75)+k, 1.06, sd*2.545); r.rotation.x = -sd*0.1; }); }, 'gearDoor'); });
  twin(3.1, 0, 0.29, 0.18, 0.17, 1.3, 1); pack(() => { [1,-1].forEach(sd => { const d = add(box(1.2,0.42,0.03,0.01), belly, X(3.0), 1.03, sd*0.33); d.rotation.x = -sd*0.12; [-0.4,0,0.4].forEach(k => { const r = add(box(0.035,0.35,0.035,0), whiteD, X(3.0)+k, 1.03, sd*0.302); r.rotation.x = -sd*0.12; }); const l = add(cyl(0.06,0.05,0.08,14), steel, X(2.93), 0.86, sd*0.085); l.rotation.z = -PI/2; const g = add(cyl(0.052,0.052,0.015,14), lamp, X(2.885), 0.86, sd*0.085); g.rotation.z = PI/2; }); add(box(0.16,0.05,0.24,0.01), whiteD, X(3.0), 0.86, 0); }, 'noseDoor'); }, 'gear');
[0,1].forEach(i => patch(FU[i], rectQ(2.4,2.86,3.7,PI), darkM, 0.016, 6, 4)); [1,-1].forEach(k => patch(BELLYF, rectQ(15.2,PI-k*0.95,16.3,PI-k*0.2), darkM, 0.016, 6, 8));
}});
