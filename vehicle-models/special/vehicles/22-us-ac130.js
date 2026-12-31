// AC-130J gunship: 29.8 m long, 40.4 m span, 11.8 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. The guns point out of the LEFT side (-Z), slightly down, 1.25 times real size.
// s = metres aft of the nose tip measured on the long-body drawing; X(s) takes the two body plugs of that version out again.
// PROPELLER HUBS (x, y, z): inner (5.94, 4.53, +5.05 / -5.05), outer (5.75, 4.80, +9.99 / -9.99), 4.11 m across, six blades, meshes named 'propeller' and 'spinner'.
registerVehicle({ id:'us-ac130', name:'AC-130J gunship', nation:'United States', role:'Gunship with a 105 mm howitzer and a 30 mm cannon in its left side', build(K){
const XN = 17.44, SHORT = s => s < 7.3 ? s+2.54 : s < 11.4 ? 9.84+(s-7.3)*1.56/4.1 : s < 20.9 ? s : s < 23.9 ? 20.9+(s-20.9)*0.97/3 : s-2.03, X = s => XN - SHORT(s);
const SKIN = 0x474c50, SKINL = 0x4d5256, SKIND = 0x3e4347, BELLY = 0x42474b, BELLYD = 0x3a3f43, SEAM = 0x2a2e31, FAST = 0x3c4145, GLASS = 0x191f25, HOOD = 0x363b3f;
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
const seamM = M(SEAM, S_({roughness:0.85})), seamB = M(0x272b2e, S_({roughness:0.85})), gapM = M(0x1f2326, S_({roughness:0.9})), fastM = M(FAST, smooth);
const skin = paint(SKIN, S_({roughness:0.62})), skinL = paint(SKINL, S_({roughness:0.6})), skinD = paint(SKIND, S_({roughness:0.66}));
const belly = paint(BELLY, S_({roughness:0.66})), bellyD = paint(BELLYD, S_({roughness:0.68})), diel = paint(0x33383b, S_({roughness:0.6})), walk = paint(0x3c4043, S_({roughness:0.85}));
const glassM = M(GLASS, S_({roughness:0.16, metalness:0.45})), glassD = M(0x18222a, S_({roughness:0.15, metalness:0.4})), frameM = paint(0x3a3f43, smooth);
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


const numM = M(0x7d8387, S_({roughness:0.8}));

// ================= FUSELAGE: round hold, stubby drooped nose, upswept tail =================
const F = {
  top: pchip([[0,2.7],[0.03,2.95],[0.1,3.14],[0.35,3.5],[0.8,3.81],[1.3,4.02],[1.62,4.2],[2.2,4.8],[2.65,4.9],[3.3,4.88],[4.4,4.74],[6.3,4.68],[25.4,4.7],[27.5,4.76],[29.5,4.88],[31.5,5.04],[33,5.15],[34,5.18],[34.35,5.1]]),
  bot: pchip([[0,2.64],[0.03,2.34],[0.1,2.08],[0.35,1.67],[0.8,1.33],[1.4,1.1],[2.1,0.98],[3.4,0.87],[4.9,0.78],[6.9,0.72],[23.1,0.72],[24.1,0.82],[25.5,1.26],[27.5,2.03],[29.5,2.86],[31.5,3.7],[33,4.32],[34,4.75],[34.35,4.98]]),
  hw: pchip([[0,0.02],[0.03,0.28],[0.1,0.55],[0.35,0.98],[0.8,1.4],[1.4,1.74],[2.1,1.96],[2.9,2.08],[4.4,2.14],[23.9,2.14],[25.5,2.1],[27.5,1.94],[29.5,1.64],[31.5,1.2],[33,0.76],[34,0.36],[34.35,0.1]]),
  cy: pchip([[0,2.67],[1.4,2.62],[2.6,2.66],[6,2.7],[23,2.7],[27.5,3.42],[31.5,4.38],[34.35,5.04]]), end: 34.35 };
const SPLIT = 1.92, fst = [0,0.012,0.03,0.06,0.1,0.18,0.28].concat(stations(0.42,5.2,0.17), [5.8,6.4]).concat(stations(7.5,22.5,1.5), stations(23.2,F.end,0.45), [34.2]).sort((a,b) => a-b);
const FU = bodySkin(F, SPLIT, fst, 'fuselage'), FS = FU[0];
add(loft([34.34,34.35].map(s => ringOf(FS,s)), {cap1:true}), skinD).name = 'tailTip';
add(loft([0,0.012,0.03,0.06,0.1,0.18,0.28,0.42,0.6,0.8,1.02].map(s => ringOf(FS,s).map((p,i) => p.addScaledVector(FS.nrm(Math.max(s,0.03),i/44*TAU),0.012)))), diel).name = 'radome'; hoop(FS, 1.04, 0, TAU, gapM, 0.032);
[0,1].forEach(i => { const S = FU[i], sd = i ? -1 : 1, pane = q => { patch(S, q, glassM, 0.028, 6, 8); line(S, [...q, q[0]], frameM, 0.055, 0.04, 0.12); };
  // greenhouse: three windscreens a side, two side rows, eyebrow lights above, two low panes by the feet
  [[0.03,0.31],[0.34,0.62],[0.65,0.95]].forEach(([a,b],k) => pane([[1.66+k*0.03,a],[2.16+k*0.03,a],[2.16+k*0.03,b],[1.7+k*0.03,b]])); pane([[2.3,0.97],[2.74,0.95],[2.74,1.27],[2.08,1.27]]); pane([[2.84,0.96],[3.36,0.98],[3.36,1.27],[2.84,1.27]]);
  [[0.05,0.27],[0.33,0.56]].forEach(([a,b]) => pane([[2.32,a],[2.64,a],[2.64,b],[2.32,b]])); pane([[1.5,1.5],[1.96,1.5],[1.96,1.76],[1.5,1.8]]);
  { const p = S.pt(1.58,0.2), t = S.pt(2.02,0.42); rod(p.addScaledVector(S.nrm(1.58,0.2),0.05), t.addScaledVector(S.nrm(2.02,0.42),0.05), 0.013, gapM, 6); }
  // frames and stringer joints
  [3.9,5.6,7.1,11.6,13.1,14.6,16.1,17.6,19.1,20.6,23.85,25.1,26.6,28.1,29.6,31.0,32.3,33.4].forEach((s,k) => { hoop(S, s, 0, SPLIT, seamM, k%3?0.024:0.034, 0.015); hoop(S, s, SPLIT, PI, seamB, 0.028, 0.015); if(k%2) rivets(S, [s+0.08,0.05], [s+0.08,SPLIT-0.05], 52, 0.013); });
  [0.52,1.62].forEach(a => { len(S, 3.9, 12.2, a, seamM, 0.026); len(S, 22.6, 33.4, a, seamM, 0.026); }); len(S, 3.9, 33.4, SPLIT, seamB, 0.028); len(S, 3.9, 11.6, 2.6, seamB, 0.028);
  rivets(S, [4,0.47], [7.3,0.47], 34, 0.013); rivets(S, [4,1.67], [7.3,1.67], 34, 0.013); rivets(S, [22.7,0.47], [33.3,0.47], 94, 0.013);
  [[26.8,27.6,0.64,0.9,skinL],[28.3,29.2,1.35,1.6,skinD],[30.0,30.7,0.75,1.05,skinL],[31.3,32.0,1.3,1.6,skinD]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.024); rivets(S, [a+0.07,c+0.02], [b-0.07,c+0.02], 8, 0.012); rivets(S, [a+0.07,d-0.02], [b-0.07,d-0.02], 8, 0.012); });
  [[5.9,6.7,2.2,2.42],[6.0,6.8,2.75,3.0]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?bellyD:null, 0.024, seamB)); (i ? [6.95] : [6.95,9.9,23.0]).forEach(s => porthole(S, s, 1.32, 0.13));
  // crew stairs door on the left, paratroop doors ahead of the ramp
  if(i){ door(S, 4.3, 5.15, 1.5, 2.28, skinL, 0.042, gapM); porthole(S, 4.72, 1.66, 0.09); stick(box(0.16,0.05,0.06,0.01), darkM, S, 4.98, 1.9, 0.02); [4.42,5.02].forEach(s => stick(cyl(0.028,0.028,0.09,8), steel, S, s, 1.48, 0.03)); } else door(S, 4.4, 5.0, 1.62, 1.88, skinD, 0.026);
  if(!i){ door(S, 24.0, 24.95, 1.36, 2.12, null, 0.042, gapM); porthole(S, 24.48, 1.5, 0.12); stick(box(0.18,0.05,0.07,0.01), darkM, S, 24.75, 1.78, 0.02); }
  // loading ramp and upper cargo door
  len(S, 24.6, 32.6, 2.3, gapM, 0.046); hoop(S, 24.6, 2.3, PI, gapM, 0.05); hoop(S, 28.4, 2.3, PI, gapM, 0.046); hoop(S, 32.6, 2.3, PI, gapM, 0.046); [25.9,27.2,29.8,31.2].forEach(s => hoop(S, s, 2.32, PI, seamB, 0.028)); patch(S, rectQ(28.55,2.36,32.45,2.72), bellyD, 0.012, 12, 5);
  pack(() => { for(let k=0;k<5;k++){ stick(box(0.3,0.08,0.12,0.02), belly, S, 28.9+k*0.85, 2.3, 0.03); stick(cyl(0.05,0.05,0.22,8), steel, S, 24.62, 2.42+k*0.16, 0.03).rotateZ(PI/2); } }, 'rampHinges');
  // probes, warning sensors, flare blocks, lights
  [1.5,1.72].forEach(a => { const p = S.pt(1.3,a), n = S.nrm(1.3,a), t = p.clone().addScaledVector(n,0.14); rod(p,t,0.022,steel,8); rod(t, t.clone().add(V3(0.38,0,0)), 0.017, chrome, 8, 0.011); }); [3.62,3.74].forEach(s => stick(cyl(0.028,0.028,0.02,10), darkM, S, s, 1.62, 0.01));
  [[33.2,1.4]].forEach(([s,a]) => blister(S, s, a, 0.42, 0.28, 0.11, diel)); blister(S, 26.0, 1.5, 0.9, 0.42, 0.22, belly); dispenser(S, 5.4, 2.55, 6, 4, bellyD); dispenser(S, 30.9, 1.86, 7, 3, skinD); [7.2,23.4].forEach(s => blade(S, s, 0.34, 0.3, 0.36)); blade(S, 6.6, 2.86, 0.27, 0.36); blade(S, 11.0, 2.9, 0.26, 0.34);
  // slim team stripe and number
  line(S, stations(3.95,32.6,0.8).map(s => [s,1.12]), team, 0.14, 0.022, 0.4); number(S, '30', sd > 0 ? 6.75 : 5.85, 0.94, sd > 0 ? -0.32 : 0.32, -0.09, numM, 0.06);
});
len(FS, 3.9, 12.2, 0, seamM, 0.028); len(FS, 22.6, 27.0, 0, seamM, 0.028);
[[5.6,0.42,0.46],[23.6,0.4,0.46]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[6.0,0.34,0.42],[11.3,0.32,0.42]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); [8.0,24.6].forEach(s => whip(FS, s, 0.1, 0.8));
beacon(FS, 7.0, 0); beacon(FS, 10.6, PI); [[4.6,0.2],[25.2,0.18]].forEach(([s,a]) => door(FS, s, s+0.75, -a, a, skinL, 0.032)); { add(cyl(0.06,0.1,0.16,12), steel, X(34.4), 5.04, 0).rotation.z = PI/2; add(new THREE.SphereGeometry(0.055,10,8), lamp, X(34.48), 5.04, 0); }

// ================= WING-ROOT AND GEAR FAIRINGS =================
const DORS = pod([[11.7,4.55,0,0.05,0.06,2],[12.1,4.55,0,0.62,0.22,2],[13.0,4.55,0,1.3,0.5,2.2],[14.2,4.55,0,1.72,0.8,2.5],[15.2,4.55,0,1.85,0.88,2.7],[19.4,4.55,0,1.85,0.88,2.7],[20.8,4.56,0,1.55,0.68,2.4],[22.2,4.58,0,0.95,0.34,2.1],[23.1,4.6,0,0.06,0.06,2]], skin, 1, 44); DORS.mesh.name = 'wingRootFairing';
[13.0,14.2,15.6,17.0,18.4,19.8,21.2].forEach(s => { hoop(DORS, s, -1.3, 1.3); rivets(DORS, [s+0.09,-1.15], [s+0.09,1.15], 42, 0.013); }); [0.62,-0.62].forEach(a => len(DORS, 13.0, 21.2, a)); [1,-1].forEach(k => { door(DORS, 14.5, 15.3, k*0.2, k*0.52, skinL, 0.024); door(DORS, 17.3, 18.1, k*0.72, k*0.98, skinD, 0.024); door(DORS, 18.7, 19.5, k*0.2, k*0.5, skinD, 0.024); });
beacon(DORS, 14.0, 0); blade(DORS, 19.9, 0, 0.34, 0.42); stick(cyl(0.36,0.38,0.05,24), skinD, DORS, 16.6, 0, 0.012); stick(cyl(0.3,0.3,0.03,24), skin, DORS, 16.6, 0, 0.04);
const LEGS = [16.2,17.85], LZ = 2.42;
const SPON = [1,-1].map(sd => { const S = pod([[11.5,2.5,1.95,0.05,0.05,2],[11.75,2.45,1.95,0.3,0.42,2.1],[12.4,2.15,1.95,0.66,0.86,2.4],[13.4,1.93,1.95,0.93,1.12,2.9],[20.4,1.93,1.95,0.93,1.12,2.9],[21.6,2.1,1.95,0.66,0.9,2.5],[22.5,2.35,1.92,0.34,0.5,2.2],[23.0,2.5,1.9,0.05,0.05,2]], skin, sd, 44); S.mesh.name = 'gearFairing'; return S; });
[0,1].forEach(i => { const S = SPON[i], sd = i ? -1 : 1;
  [12.6,13.9,15.2,17.0,18.8,20.2,21.5].forEach((s,k) => { hoop(S, s, 0.1, 3.0, seamB, 0.028); if(k%2) rivets(S, [s+0.08,0.3], [s+0.08,2.7], 34, 0.013); }); len(S, 12.6, 21.5, 1.5, seamB, 0.028); len(S, 12.6, 21.5, 2.45, seamB, 0.028); rivets(S, [12.7,1.45], [21.4,1.45], 70, 0.013);
  [[14.1,15.0,0.75,1.25],[15.5,16.3,0.8,1.28],[17.4,18.3,0.8,1.25],[20.4,21.2,1.7,2.15],[14.1,15.0,1.7,2.15],[19.1,19.9,0.85,1.3]].forEach(([a,b,c,d],k) => { door(S, a, b, c, d, k%2?bellyD:null, 0.024, seamB); rivets(S, [a+0.07,c+0.03],[b-0.07,c+0.03], 8, 0.012); rivets(S, [a+0.07,d-0.03],[b-0.07,d-0.03], 8, 0.012); });
  pack(() => vent(S, 13.2, 1.6, 0.6, 0.32, 7), 'louvres'); if(i){ stick(cyl(0.18,0.2,0.1,16), steel, S, 12.4, 1.1, 0.04); stick(cyl(0.145,0.145,0.02,16), nozD, S, 12.4, 1.1, 0.1); } else blister(S, 13.0, 1.15, 0.8, 0.3, 0.13, belly); dispenser(S, 20.9, 1.36, 7, 4, bellyD);
  door(S, LEGS[0]-0.9, LEGS[1]+0.9, 2.6, 3.7, null, 0.046, gapM); LEGS.forEach(s => patch(S, rectQ(s-0.78,2.66,s+0.78,3.64), darkM, 0.014, 6, 6)); });

// ================= WING: straight, long, slight dihedral =================
const AN = 0.042, WY = 4.93;
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,WY,0), B:V3(0,Math.sin(AN),Math.cos(AN)*sd), C:V3(0,Math.cos(AN),-Math.sin(AN)*sd), n:10,
  le:[[0.4,14.84],[5.2,14.84],[19.75,15.42],[20.05,15.56],[20.21,15.95]], te:[[0.4,19.74],[5.2,19.74],[19.75,18.02],[20.05,17.95],[20.21,17.75]], th:[[0.4,0.82],[5.2,0.76],[19.75,0.32],[20.05,0.22],[20.21,0.07]] }));
const E1 = 5.05, E2 = 10.0;
[0,1].forEach(i => { const W = WING[i], T = W.top, Bt = W.bot, sd = i ? -1 : 1, aft = b => 0.72;
  [T,Bt].forEach((S,n) => { const sm = n ? seamB : seamM;
    span(W, S, 0.1, 2.0, 19.7, sm, 0.032); span(W, S, 0.72, 2.0, 19.6, gapM, 0.05); [2.0,6.9,7.05,12.9,13.05,19.6].forEach(b => chord(S, b, 0.72, 0.995, gapM, 0.042)); [[2.0,6.9],[7.05,12.9]].forEach(([a,b]) => span(W, S, 0.85, a, b, sm, 0.028)); span(W, S, 0.89, 14.2, 16.4, gapM, 0.03); [14.2,16.4].forEach(b => chord(S, b, 0.89, 0.995, gapM, 0.028));
    [0.18,0.36,0.55].forEach((t,k) => { span(W, S, t, 2.0, 19.7, sm, k===1?0.024:0.032); for(let j=0;j<3;j++){ const a = 2.2+j*5.8; rivets(S, [t+0.01,a], [t+0.01,a+5.6], 48, 0.013); } });
    [3.2,4.3,6.0,7.3,8.7,11.3,12.6,13.9,15.2,16.5,17.8,19.1].forEach((b,k) => { chord(S, b, 0.11, 0.72, sm, k%3 ? 0.024 : 0.034); if(k%2) rivets(S, [0.13,b+0.08], [0.7,b+0.08], 34, 0.013); });
    [[2.4,0.4],[3.5,0.24],[6.4,0.42],[7.7,0.24],[8.9,0.4],[11.5,0.42],[12.8,0.24],[14.1,0.4],[15.4,0.24],[16.7,0.4],[18.0,0.24]].forEach(([b,t],k) => { const d = 0.32/W.ch(b); patch(S, rectQ(t,b,t+d*1.7,b+0.56), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+d*1.7,b+0.56), sm, 0.022); }); });
  patch(T, rectQ(0.14,2.05,0.6,2.45), walk, 0.012, 6, 3); [6.6,11.9].forEach(b => { stick(cyl(0.09,0.09,0.02,12), steel, T, 0.3, b, 0.012); }); [13.6,14.8,16,17.2,18.4,19.5].forEach(b => wick(W, b, 0.3));
  [2.6,3.9,6.6,8.2,11.6,12.7,14.4,16.0,17.6,19.0].forEach(b => stick(box(0.62,0.1,0.09,0.025), belly, Bt, 0.76, b, 0.04));
  patch(T, rectQ(0.006,17.6,0.994,18.0), team, 0.024, 18, 3, 2);
  { const p = W.pt(0.06,20.0,0), l = add(new THREE.SphereGeometry(0.09,12,8), sd>0?grnL:redL, p.x, p.y, p.z); l.scale.set(2,0.8,0.8); const t = W.pt(0.97,19.95,0); add(new THREE.SphereGeometry(0.05,10,6), lamp, t.x, t.y, t.z); }
  [2.9,3.2].forEach(b => { const p = W.pt(0.012,b,0.2); const l = add(cyl(0.11,0.11,0.05,14), lamp, p.x+0.02, p.y, p.z); l.rotation.z = -PI/2; });
  // long-range tank on its pylon between the engines
  pack(() => { const b = 7.5, yb = W.pt(0.3,b,-1).y, z = b*Math.cos(AN)*sd, y = yb-0.95; const g = add(lathe([[0,-3.75],[0.18,-3.6],[0.38,-3.2],[0.54,-2.4],[0.6,-1.4],[0.6,1.2],[0.55,2.2],[0.4,3.0],[0.2,3.55],[0,3.78]],24), skin, X(16.6), y, z); g.rotation.z = -PI/2; [-2.0,-0.9,0.6,1.7].forEach(d => { const t = add(new THREE.TorusGeometry(d<-1.5||d>1.5?0.585:0.6,0.012,5,28), seamM, X(16.6)+d, y, z); t.rotation.y = PI/2; });
    const PY = lifting({ name:'pylon', mat:skin, O:V3(XN,y,z), B:V3(0,1,0), C:V3(0,0,1), n:4, le:[[0.5,14.9],[1.1,15.0]], te:[[0.5,18.3],[1.1,18.5]], th:[[0.5,0.2],[1.1,0.24]] }); [PY.top,PY.bot].forEach(S => { [0.25,0.7].forEach(t => span(PY, S, t, 0.6, 1.0, seamM, 0.024)); rivets(S, [0.1,0.72], [0.9,0.72], 20, 0.013); }); [0.6,-0.6].forEach(k => [1,-1].forEach(e => rod(V3(X(16.6)+k*1.6, y+0.5, z+e*0.36), V3(X(16.6)+k*1.6, y+0.85, z+e*0.08), 0.028, steel, 6))); [0,1,2,3].forEach(k => { const a = PI/4+k*PI/2, f = add(box(0.55,0.24,0.022,0), skinD, X(20.0), y+Math.cos(a)*0.36, z+Math.sin(a)*0.36); f.rotation.x = a; }); }, 'wingTank');
});

// ================= FOUR AE2100 TURBOPROPS WITH SIX-BLADE SCIMITAR PROPELLERS =================
const propM = M(0x2b2e30, S_({roughness:0.6})), propE = M(0x6b6f70, S_({roughness:0.4, metalness:0.45})), propT = M(0xa5a49a, S_({roughness:0.7}));
// blade along +Y, turning towards +Z, thrust towards +X
function scimitar(h, r0, r1, grow=0, front=1){ const ch = pchip([[0.36,0.22],[0.65,0.36],[1.0,0.45],[1.4,0.43],[1.75,0.33],[1.95,0.2],[2.055,0.09]]), sw = pchip([[0.36,0],[0.8,0.05],[1.25,0.03],[1.65,-0.09],[1.9,-0.24],[2.055,-0.4]]), pitch = pchip([[0.36,1.15],[0.95,0.86],[1.5,0.64],[2.055,0.52]]), th = pchip([[0.36,0.11],[0.7,0.07],[1.4,0.038],[2.055,0.018]]);
  const tt = [0,0.05,0.2,0.45,0.7,1], sect = r => { const c = ch(r)*front+grow*2, a = pitch(r), T = th(r)+grow*2, pt = (t,k) => { const u = sw(r)+ch(r)*0.42-t*c+grow, w = k*T*0.5*Math.min(1,foil(t)); return V3(u*Math.sin(a)+w*Math.cos(a), r, (u*Math.cos(a)-w*Math.sin(a))*h); }; const p = tt.map(t => pt(t,1)); for(let i=tt.length-1;i>=1;i--) p.push(pt(tt[i],-1)); return p; };
  return loft(stations(r0,r1,0.14).map(sect), {hard:[5,6], cap0:true, cap1:true}); }
function engine(i, b){
  const W = WING[i], sd = i ? -1 : 1, z = b*Math.cos(AN), s0 = W.le(b)-3.1, y = W.pt(0.3,b,0).y-(b < 6 ? 0.61 : 0.55), hx = X(s0);
  pack(() => { const N = pod([[0,0,0.48,0.5],[0.12,-0.05,0.54,0.6],[0.4,-0.13,0.62,0.76],[1.0,-0.14,0.67,0.83],[2.5,-0.04,0.69,0.88],[4.0,0.06,0.65,0.88],[5.6,0.2,0.51,0.76],[6.8,0.3,0.28,0.52],[7.5,0.38,0.06,0.3]].map(([d,dy,w,h]) => [s0+d,y+dy,z,w,h,d<0.3?2:2.25]), skin, sd, 36); N.mesh.name = 'nacelle';
    const Cn = pod([[s0+0.16,y-0.66,z,0.33,0.2,2.6],[s0+0.26,y-0.67,z,0.36,0.23,2.6],[s0+0.9,y-0.68,z,0.39,0.27,2.6],[s0+2.0,y-0.66,z,0.38,0.27,2.5],[s0+3.4,y-0.56,z,0.28,0.2,2.3],[s0+4.4,y-0.45,z,0.08,0.05,2]], belly, sd, 28); Cn.mesh.name = 'intakeScoop';
    { const m = add(new THREE.SphereGeometry(1,20,12), nozD, X(s0+0.16), y-0.66, sd*z); m.scale.set(0.02,0.155,0.28); const rg = [0,0.04].map((d,k) => arc(0,TAU,28).slice(0,-1).map(a => Cn.pt(s0+0.16,a).add(V3(0.012+d*0.4,0,0)).lerp(V3(X(s0+0.16),y-0.66,sd*z), k?0.16:-0.03))); add(loft(rg), lipM); }
    // jet pipe under the wing, air-cooler outlet
    { const e = V3(X(s0+5.7), y-0.42, sd*z), D = V3(-1,-0.2,0.1*sd).normalize(), t = e.clone().addScaledVector(D,0.75); rod(e.clone().addScaledVector(D,-0.7), t, 0.27, burnt, 20, 0.235); rod(t.clone().addScaledVector(D,-0.03), t.clone().addScaledVector(D,0.012), 0.2, nozD, 18); }
    [0.75,1.7,2.8,4.1].forEach((d,k) => { hoop(N, s0+d, 0, TAU, k===2?gapM:seamM, 0.028); rivets(N, [s0+d+0.06,0], [s0+d+0.06,TAU], 40, 0.012); }); [PI/2,-PI/2].forEach(a => len(N, s0+0.5, s0+5.6, a, seamM, 0.026)); [1.2,-1.2].forEach(a => { door(N, s0+0.9, s0+1.6, a-0.3, a+0.12, skinL, 0.022); door(N, s0+1.85, s0+2.65, a-0.3, a+0.12, null, 0.022); vent(N, s0+3.4, a, 0.5, 0.24, 6); [1.1,1.45,2.0,2.45].forEach(d => stick(box(0.09,0.02,0.05,0), steel, N, s0+d, a*1.18, 0.012)); }); blister(N, s0+2.1, 0, 0.8, 0.28, 0.09, skin); }, 'engine');
  pack(() => { const sp = add(lathe([[0,0.86],[0.09,0.83],[0.21,0.71],[0.33,0.5],[0.41,0.26],[0.46,0],[0.47,-0.1],[0,-0.1]].reverse(),28), skinD, hx+0.12, y, sd*z); sp.rotation.z = -PI/2; for(let k=0;k<6;k++){ const a = k*PI/3+0.25, c = add(cyl(0.12,0.14,0.05,12), steel, hx+0.24, y+Math.cos(a)*0.43, sd*z+Math.sin(a)*0.43); c.rotation.x = a; } }, 'spinner');
  pack(() => { const g = scimitar(1, 0.34, 2.055), le1 = scimitar(1, 0.75, 1.9, 0.004, 0.1), tp = scimitar(1, 1.92, 2.03, 0.004); for(let k=0;k<6;k++) [[g,propM],[le1,propE],[tp,propT]].forEach(([q,m]) => { const o = add(q, m, hx+0.24, y, sd*z); o.rotation.x = k*PI/3+0.25; }); }, 'propeller');
}
[0,1].forEach(i => [E1,E2].forEach(b => engine(i, b)));

// ================= FIN AND TAILPLANE =================
const FIN = lifting({ name:'fin', mat:skin, O:V3(XN+2.03,0,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[4.6,26.4],[5.0,27.6],[5.45,28.5],[6.2,29.3],[8,30.17],[11.55,32.0],[11.72,32.2],[11.8,32.6]], te:[[4.6,34.0],[6.2,34.24],[11.55,34.2],[11.72,34.15],[11.8,33.95]], th:[[4.6,0.6],[6.2,0.62],[8,0.52],[11.55,0.34],[11.72,0.24],[11.8,0.08]] });
[FIN.top,FIN.bot].forEach(S => { span(FIN, S, 0.66, 5.7, 11.4, gapM, 0.05); [5.7,8.6,11.4].forEach(b => chord(S, b, 0.66, 0.995, gapM, 0.042)); span(FIN, S, 0.88, 6.0, 8.0, gapM, 0.03); [6.0,8.0].forEach(b => chord(S, b, 0.88, 0.995, gapM, 0.026));
  [0.1,0.34,0.5].forEach((t,k) => { span(FIN, S, t, k?5.9:7.0, 11.5, seamM, 0.028); rivets(S, [t+0.012,7.1], [t+0.012,11.4], 40, 0.013); }); [6.6,7.6,8.6,9.6,10.6].forEach((b,k) => { chord(S, b, k<1?0.2:0.03, 0.66, seamM, 0.028); rivets(S, [k<1?0.22:0.05,b+0.08], [0.64,b+0.08], 30, 0.013); });
  [[6.8,0.38,0.5,skinD],[7.8,0.14,0.3,skinL],[8.8,0.38,0.5,skinL]].forEach(([b,a,c,m]) => { patch(S, rectQ(a,b,c,b+0.55), m, 0.012, 3, 3); loop(S, rectQ(a,b,c,b+0.55), seamM, 0.022); }); [6.3,7.8,9.4,10.8].forEach(b => stick(box(0.5,0.09,0.1,0.03), skin, S, 0.66, b, 0.03)); patch(S, rectQ(0.006,9.9,0.64,10.24), team, 0.024, 14, 3, 2); });
[6.4,7.8,9.4,10.9].forEach(b => wick(FIN, b, 0.3)); { const t = FIN.pt(0.45,11.79,0); beacon(surface((a,b) => V3(t.x-a,t.y,b), () => V3(0,1,0)), 0, 0); }
const TAILS = []; [1,-1].forEach(sd => { const T = TAILS[sd > 0 ? 0 : 1] = lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN+2.03,5.02,0), B:V3(0,0,sd), C:V3(0,1,0), n:6, le:[[0.1,30.04],[7.7,31.56],[7.95,31.72],[8.03,31.95]], te:[[0.1,34.3],[7.7,33.82],[7.95,33.75],[8.03,33.6]], th:[[0.1,0.48],[7.7,0.25],[7.95,0.17],[8.03,0.06]] });
  [T.top,T.bot].forEach((S,n) => { const sm = n ? seamB : seamM; span(T, S, 0.67, 0.9, 7.6, gapM, 0.048); [0.9,4.2,7.6].forEach(b => chord(S, b, 0.67, 0.995, gapM, 0.04)); span(T, S, 0.88, 1.2, 3.4, gapM, 0.028); [1.2,3.4].forEach(b => chord(S, b, 0.88, 0.995, gapM, 0.026)); [0.1,0.3,0.49].forEach((t,k) => { span(T, S, t, 0.9, 7.7, sm, 0.026); if(k) rivets(S, [t+0.02,1.0], [t+0.02,7.5], 48, 0.013); }); [1.9,3.1,4.3,5.5,6.7].forEach(b => { chord(S, b, 0.03, 0.67, sm, 0.026); rivets(S, [0.1,b+0.08], [0.65,b+0.08], 22, 0.012); });
    [[2.1,0.12],[4.5,0.32],[5.7,0.12],[3.3,0.32]].forEach(([b,t],k) => { patch(S, rectQ(t,b,t+0.14,b+0.62), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+0.14,b+0.62), sm, 0.022); }); }); [4.4,5.6,6.6,7.5].forEach(b => wick(T, b, 0.26)); [2.4,5.4].forEach(b => stick(box(0.5,0.1,0.11,0.03), belly, T.bot, 0.67, b, 0.03)); });
// long-wire aerials from the cabin roof to the fin
[0.25,-0.25].forEach(k => { const a = FS.pt(6.4,k*0.6), m = a.clone().add(V3(0,0.36,0)); rod(a, m, 0.035, steel, 8, 0.022); const e = FIN.pt(0.012,8.8+k,0); rod(m, e, 0.009, gapM, 4); });

// ================= UNDERCARRIAGE: tandem main wheels in the side fairings, twin nosewheel =================
tag(() => { [1,-1].forEach(sd => { LEGS.forEach(s => { const x = X(s), R = 0.71, z = LZ*sd; wheel(x, R, z, 0.5, sd, 10); pack(() => { const a = add(cyl(0.09,0.09,0.5,14), white, x, R, z-0.32*sd); a.rotation.x = PI/2; const b = add(cyl(0.3,0.3,0.16,20), steel, x, R, z-0.3*sd); b.rotation.x = PI/2; [0.24,-0.24].forEach(k => rod(V3(x+k,0.5,z-0.5*sd), V3(x+k,1.6,z-0.5*sd), 0.075, white, 12)); add(box(0.7,0.2,0.16,0.03), white, x, R+0.02, z-0.5*sd); rod(V3(x+0.3,0.62,z-0.42*sd), V3(x+0.3,1.4,z-0.42*sd), 0.014, gapM, 6); }, 'leg'); });
    pack(() => { [[0.36,1],[-0.62,-1]].forEach(([o,k]) => { const d = add(box(3.3,0.42,0.045,0.02), belly, X(17.02), 0.74, sd*(LZ+o)); d.rotation.x = -k*sd*0.16; [-1.3,-0.45,0.45,1.3].forEach(e => { const r = add(box(0.045,0.36,0.045,0), whiteD, X(17.02)+e, 0.74, sd*(LZ+o-k*0.04)); r.rotation.x = -k*sd*0.16; }); }); }, 'gearDoor'); });
  { const x = X(3.3), R = 0.5; [1,-1].forEach(k => wheel(x, R, k*0.32, 0.34, k, 10)); pack(() => { const a = add(cyl(0.07,0.07,0.66,14), white, x, R, 0); a.rotation.x = PI/2; add(box(0.28,0.26,0.2,0.04), white, x, R+0.05, 0); rod(V3(x,R+0.1,0), V3(x,R+0.4,0), 0.08, chrome, 14); rod(V3(x,R+0.28,0), V3(x,1.3,0), 0.12, white, 16); links(x-0.12, R+0.44, R+0.1, 0, -0.22, 0.035); rod(V3(x+0.05,R+0.42,0), V3(x+0.75,1.2,0), 0.05, white, 12);
      [1,-1].forEach(sd => { const d = add(box(1.7,0.5,0.04,0.02), belly, X(3.2), 0.78, sd*0.62); d.rotation.x = -sd*0.12; [-0.55,0,0.55].forEach(k => { const r = add(box(0.045,0.42,0.045,0), whiteD, X(3.2)+k, 0.78, sd*0.585); r.rotation.x = -sd*0.12; }); const l = add(cyl(0.085,0.07,0.1,14), steel, x+0.24, 1.0, sd*0.12); l.rotation.z = -PI/2; const g = add(cyl(0.074,0.074,0.02,14), lamp, x+0.3, 1.0, sd*0.12); g.rotation.z = PI/2; }); add(box(0.24,0.07,0.34,0.01), whiteD, x+0.12, 1.0, 0); }, 'noseLeg'); } }, 'gear');
[0,1].forEach(i => patch(FU[i], rectQ(2.4,2.9,4.15,PI), darkM, 0.02, 6, 4));
// ================= GUNSHIP FIT: 30 mm cannon ahead of the wing and 105 mm howitzer behind it, both out of the left side =================
const gunM = M(0x2b2f32, S_({roughness:0.5, metalness:0.35})), barM = M(0x5d6367, S_({roughness:0.42, metalness:0.4})), gunL = M(0x4d5256, S_({roughness:0.45, metalness:0.4})), hoodM = paint(HOOD, S_({roughness:0.66})), ballM = M(0x35393c, S_({roughness:0.4})), eyeM = M(0x1c3540, S_({roughness:0.12, metalness:0.5}));
const LEFT = FU[1], GD = V3(0,-0.09,-1).normalize(), GU = V3(0,0,0).crossVectors(V3(1,0,0), GD).normalize().multiplyScalar(-1); if(GU.y < 0) GU.negate();
// point in a gun's own frame: out along the barrel, up, forward
const gp = O => (d,u,f) => O.clone().addScaledVector(GD,d).addScaledVector(GU,u).add(V3(f,0,0));
function gunBox(p, d0, d1, h, w, u, f, mat){ const m = add(box(w,h,d1-d0,0.03), mat); m.position.copy(p((d0+d1)/2,u,f)); m.quaternion.setFromUnitVectors(V3(0,0,-1), GD); return m; }
function gunRing(p, d, r, t, mat, u=0, f=0){ const m = add(new THREE.TorusGeometry(r,t,8,22), mat); m.position.copy(p(d,u,f)); m.quaternion.setFromUnitVectors(V3(0,0,1), GD); return m; }
// opening in the skin with a raised frame, sill plate and an armoured hood on three sides
function port(s0, s1, a0, a1){ const L = X(s0)-X(s1), S = LEFT, m = (s0+s1)/2; patch(S, rectQ(s0,a0,s1,a1), darkM, 0.022, 6, 10); door(S, s0, s1, a0, a1, null, 0.10, hoodM); door(S, s0-0.10, s1+0.10, a0-0.045, a1+0.045, null, 0.035, gapM);
  pack(() => { [[s0,a0,s0,a1],[s1,a0,s1,a1]].forEach(([p,q,r,t]) => { for(let k=0;k<6;k++){ const a = lerp(q,t,(k+0.5)/6); stick(box(0.09,0.26,0.34,0.02), hoodM, S, p, a, 0.10); } }); for(let k=0;k<7;k++) stick(box(L/7+0.02,0.34,0.08,0.02), hoodM, S, lerp(s0,s1,(k+0.5)/7), a0, 0.12); stick(box(L+0.1,0.10,0.34,0.02), hoodM, S, m, a1+0.02, 0.05); }, 'gunPort');
  [a0-0.02,a1+0.05].forEach(a => rivets(S, [s0,a], [s1,a], 14, 0.018)); }
// 30 mm: long thin barrel in a perforated sleeve, box cradle, feed chute, muzzle brake
const G30 = { s:9.05, y:2.42 }, G105 = { s:24.35, y:2.30 };
{ const O = V3(X(G30.s), G30.y, -2.02), p = gp(O); port(8.05, 10.30, 1.42, 1.98);
  pack(() => { gunBox(p, -0.10, 0.62, 0.42, 0.44, 0, 0, gunM); gunBox(p, 0.05, 0.50, 0.12, 0.30, 0.26, 0, gunL); gunBox(p, 0.0, 0.42, 0.30, 0.16, -0.02, -0.36, hoodM); [0.24,-0.24].forEach(f => gunBox(p, -0.05, 0.46, 0.16, 0.05, -0.05, f, gunL));
    rod(p(0.5,0,0), p(1.18,0,0), 0.115, gunL, 16, 0.10); [0.66,0.80,0.94,1.08].forEach(d => { gunRing(p, d, 0.108, 0.016, gunM); for(let k=0;k<6;k++){ const a = k*PI/3; const m = add(cyl(0.022,0.022,0.02,8), darkM); m.position.copy(p(d+0.06, Math.sin(a)*0.106, Math.cos(a)*0.106)); m.quaternion.setFromUnitVectors(V3(0,1,0), GU.clone().multiplyScalar(Math.sin(a)).add(V3(Math.cos(a),0,0))); } });
    rod(p(1.1,0,0), p(2.92,0,0), 0.064, barM, 14, 0.054); rod(p(2.86,0,0), p(3.24,0,0), 0.092, gunM, 14); [2.94,3.05,3.16].forEach(d => gunBox(p, d-0.022, d+0.022, 0.05, 0.21, 0, 0, darkM)); rod(p(3.23,0,0), p(3.246,0,0), 0.045, darkM, 12);
    rod(p(0.0,-0.24,0.10), p(0.55,-0.16,0.10), 0.04, chrome, 10); [-0.06,0.06].forEach(f => rod(p(0.46,0.18,f), p(1.12,0.09,f*0.6), 0.018, gunL, 6)); }, 'gun30');
}
// 105 mm: thick plain barrel over a recoil sledge, twin recoil cylinders, blast shield on the skin
{ const O = V3(X(G105.s), G105.y, -1.98), p = gp(O); port(23.42, 25.25, 1.36, 2.04);
  pack(() => { gunBox(p, -0.10, 0.74, 0.30, 0.52, -0.24, 0, gunL); gunBox(p, -0.10, 0.40, 0.46, 0.46, 0.04, 0, gunM); [-0.20,0.20].forEach(f => { rod(p(0.0,-0.26,f), p(1.14,-0.26,f), 0.072, gunM, 14); rod(p(1.12,-0.26,f), p(1.30,-0.26,f), 0.045, chrome, 12); }); rod(p(0.1,0.27,0), p(1.02,0.27,0), 0.088, gunL, 16); rod(p(1.0,0.27,0), p(1.06,0.27,0), 0.10, gunM, 16);
    gunBox(p, 1.16, 1.30, 0.44, 0.52, -0.10, 0, gunL); gunRing(p, 1.23, 0.19, 0.035, gunM);
    rod(p(0.2,0,0), p(1.35,0,0), 0.165, gunM, 20, 0.150); rod(p(1.33,0,0), p(3.32,0,0), 0.130, barM, 20, 0.110); [1.70,2.45].forEach(d => gunRing(p, d, 0.122, 0.016, gunL)); rod(p(3.22,0,0), p(3.44,0,0), 0.142, gunM, 20); gunRing(p, 3.43, 0.114, 0.028, gunL); rod(p(3.435,0,0), p(3.448,0,0), 0.072, darkM, 16);
    [-0.13,0.13].forEach(f => rod(p(0.72,0.24,f), p(1.22,0.10,f), 0.02, gunL, 8)); }, 'gun105');
  // scorched, plated skin round the muzzle line
  [[22.95,23.30,1.40,2.0],[25.42,25.75,1.40,2.0]].forEach(([a,b,c,d]) => { patch(LEFT, rectQ(a,c,b,d), hoodM, 0.02, 3, 6); rivets(LEFT, [(a+b)/2,c+0.03], [(a+b)/2,d-0.03], 9, 0.018); }); }
// ---------- sensor balls: one under the chin, one on the left cheek ahead of the gear fairing ----------
function ball(c, out, r){ pack(() => { const up = out.clone().negate(), n = up; const base = add(cyl(r*0.95,r*1.10,r*0.55,24), hoodM); orient(base, c.clone().addScaledVector(up, r*0.95), n, V3(1,0,0)); add(new THREE.SphereGeometry(r,24,16), ballM, c.x,c.y,c.z); const F = V3(0.62,-0.25,-0.75).normalize();
    [1,-1].forEach(k => { const q = V3(0,0,0).crossVectors(F, n).normalize().multiplyScalar(k*r*0.93), a = add(cyl(r*0.62,r*0.72,r*0.20,20), hoodM); orient(a, c.clone().add(q), q.clone().normalize(), n); });
    const sd = V3(0,0,0).crossVectors(F,n).normalize(), tp = V3(0,0,0).crossVectors(sd,F).normalize(); [[0,0.25,0.36],[0.36,-0.32,0.22],[-0.36,-0.32,0.22],[-0.42,0.26,0.13]].forEach(([a,b,q]) => { const dir = F.clone().addScaledVector(sd,a).addScaledVector(tp,b).normalize(); rod(c.clone().addScaledVector(dir,r*0.86), c.clone().addScaledVector(dir,r*1.03), r*q*1.12, gunM, 18); rod(c.clone().addScaledVector(dir,r*1.02), c.clone().addScaledVector(dir,r*1.045), r*q, eyeM, 18); }); }, 'sensor'); }
ball(FS.pt(1.62,PI-0.001).add(V3(0,-0.32,0)), V3(0,-1,0), 0.36);
{ const c = LEFT.pt(11.05,1.86), n = LEFT.nrm(11.05,1.86); ball(c.clone().addScaledVector(n,0.40), n, 0.34); }
// ---------- four missiles on each outer wing ----------
const misM = M(0x33372f, S_({roughness:0.6})), misB = M(0x8a7a3c, S_({roughness:0.7}));
[0,1].forEach(i => { const sd = i ? -1 : 1, b = 13.3, W = WING[i], yb = W.pt(0.34,b,-1).y, z = b*Math.cos(AN)*sd, x = X(W.le(b)+1.25);
  pack(() => { add(box(1.9,0.46,0.14,0.04), skin, x-0.05, yb-0.16, z); add(box(1.5,0.14,0.62,0.03), hoodM, x-0.05, yb-0.42, z); [-0.30,0.30].forEach(k => add(box(1.7,0.56,0.05,0.015), hoodM, x, yb-0.62, z+k)); [-0.5,0.5].forEach(k => add(box(0.10,0.07,1.05,0.01), gunL, x+k, yb-0.62, z));
    [-0.48,0.48].forEach(k => [-0.42,-0.86].forEach(h => { const yy = yb+h, zz = z+k, g = add(lathe([[0,-1.06],[0.08,-1.06],[0.112,-1.03],[0.112,0.72],[0.105,0.86],[0.085,0.98],[0.05,1.055],[0,1.08]],16), misM, x+0.12, yy, zz); g.rotation.z = -PI/2; const e = add(new THREE.SphereGeometry(0.062,12,8), eyeM, x+1.15, yy, zz); e.scale.x = 0.9; const r = add(cyl(0.114,0.114,0.05,16), misB, x+0.62, yy, zz); r.rotation.z = PI/2; add(box(1.8,0.05,0.07,0.01), gunL, x+0.02, yy+0.13, zz); add(box(1.0,0.04,0.12,0), gunL, x, yy+0.10, zz-Math.sign(k)*0.08);
      for(let q=0;q<4;q++){ const a = PI/4+q*PI/2; [[-0.86,0.24,0.13],[0.30,0.16,0.07]].forEach(([d,L,h2]) => { const f = add(box(L,h2,0.014,0), gunL, x+0.12+d, yy+Math.cos(a)*(0.10+h2/2), zz+Math.sin(a)*(0.10+h2/2)); f.rotation.x = a; }); } })); }, 'missiles'); });
// ---------- satellite dome, jammer blisters and extra flare blocks ----------
blister(FS, 9.4, 0, 1.9, 1.1, 0.40, diel); blister(FS, 25.0, 0, 1.3, 0.8, 0.28, diel); [1,-1].forEach(k => { blister(FS, 30.2, k*0.95, 1.2, 0.42, 0.20, hoodM); blister(FS, 6.2, k*2.05, 0.9, 0.34, 0.16, hoodM); }); [0,1].forEach(i => { dispenser(FU[i], 27.6, 1.95, 7, 4, hoodM); dispenser(FU[i], 5.6, 1.94, 5, 4, hoodM); });
}});
