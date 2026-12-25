// Boeing E-3F Sentry: 46.6 m long, 44.4 m span, 12.6 m high, four CFM56-2 engines. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// ROTODOME: group named 'rotodome', part 'G', origin on its vertical turning axis at x -5.0, y 10.1, radius 4.57.
registerVehicle({ id:'fr-e3f', name:'E-3F SDCA', nation:'France', role:'Airborne early warning and control aircraft', build(K){
const XN = 23.3, X = s => XN - s;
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

// ================= FUSELAGE: slim airliner body =================
const F = {
  top: pchip([[0,3.2],[0.04,3.34],[0.15,3.5],[0.45,3.76],[1.0,4.1],[1.7,4.46],[2.25,4.72],[2.65,5.05],[3.15,5.44],[3.7,5.7],[4.6,5.9],[6,6.0],[33,6.0],[37,5.97],[40.5,5.82],[43,5.6],[44.2,5.4]]),
  bot: pchip([[0,3.16],[0.04,3.02],[0.15,2.86],[0.45,2.6],[1.0,2.3],[1.7,2.05],[2.6,1.86],[4,1.72],[5.6,1.67],[28,1.67],[30,1.78],[33,2.28],[36.5,3.14],[40,4.05],[42.5,4.68],[44.2,5.08]]),
  hw: pchip([[0,0.02],[0.04,0.18],[0.15,0.36],[0.45,0.66],[1.0,1.02],[1.7,1.34],[2.6,1.6],[3.6,1.77],[4.8,1.86],[6,1.88],[30,1.88],[33,1.78],[36,1.54],[39,1.18],[41.5,0.78],[43.2,0.42],[44.2,0.14]]),
  cy: pchip([[0,3.18],[1,3.24],[2.6,3.55],[4.6,3.95],[6,4.05],[29,4.05],[33,4.3],[37,4.7],[41,5.06],[44.2,5.24]]), end: 44.2 };
const SPLIT = 1.9, fst = [0,0.015,0.04,0.08,0.15,0.28,0.45].concat(stations(0.62,5,0.16), [5.5,6]).concat(stations(7.5,28,1.6), stations(28.8,F.end,0.6)).sort((a,b) => a-b);
const FU = bodySkin(F, SPLIT, fst, 'fuselage'), FS = FU[0];
add(loft([44.19,44.2].map(s => ringOf(FS,s)), {cap1:true}), skinD).name = 'tailTip';
add(loft([0,0.015,0.04,0.08,0.15,0.28,0.45,0.65,0.9,1.2,1.5,1.72].map(s => ringOf(FS,s).map((p,i) => p.addScaledVector(FS.nrm(Math.max(s,0.03),i/44*TAU),0.012)))), diel).name = 'radome'; hoop(FS, 1.74, 0, TAU, gapM, 0.032);
[0,1].forEach(i => { const S = FU[i], sd = i ? -1 : 1, pane = q => { patch(S, q, glassM, 0.026, 6, 7); line(S, [...q, q[0]], frameM, 0.055, 0.038, 0.1); }, aY = (s,y) => [s, Math.acos((y-F.cy(s))/(F.top(s)-F.cy(s)))];
  // flight deck: main row of panes and the eyebrow lights above it
  pane([[2.24,0.035],[2.86,0.035],[2.84,0.44],[2.3,0.52]]); pane([aY(2.38,4.42),aY(2.94,4.96),aY(3.28,4.94),aY(2.88,4.3)]); pane([aY(3.0,4.3),aY(3.38,4.94),aY(3.9,4.92),aY(3.78,4.3)]); pane([aY(3.92,4.34),aY(4.02,4.9),aY(4.4,4.86),aY(4.38,4.4)]);
  pane([[3.02,0.12],[3.3,0.12],[3.34,0.42],[3.02,0.42]]); pane([aY(3.2,5.1),aY(3.42,5.36),aY(3.78,5.38),aY(3.74,5.08)]);
  { const p = S.pt(2.16,0.12), q = S.pt(2.66,0.34); rod(p.addScaledVector(S.nrm(2.16,0.12),0.04), q.addScaledVector(S.nrm(2.66,0.34),0.045), 0.012, gapM, 6); }
  // frames and stringer joints
  [5.0,6.6,8.2,9.8,11.4,13.0,14.6,16.2,17.8,19.4,21.0,22.6,24.2,25.8,27.4,29.0,30.6,32.2,33.8,35.4,37.0,38.6,40.2,41.8,43.2].forEach((s,k) => { hoop(S, s, 0, SPLIT, seamM, k%3?0.026:0.034, 0.015); hoop(S, s, SPLIT, PI, seamB, 0.028, 0.015); if(k%2) rivets(S, [s+0.09,0.05], [s+0.09,SPLIT-0.05], 48, 0.014); });
  [0.5,1.62].forEach(a => len(S, 5, 43.2, a, seamM, 0.026)); len(S, 5, 43.2, SPLIT, seamB, 0.028); len(S, 5, 12, 2.6, seamB, 0.028); rivets(S, [5.1,0.45], [43,0.45], 190, 0.014); rivets(S, [5.1,1.67], [43,1.67], 190, 0.014);
  [[7.0,7.7,0.72,0.96,skinL],[10.2,11.0,0.7,0.95,skinD],[12.0,12.7,1.68,1.88,skinD],[15.0,15.9,0.66,0.92,skinL],[18.2,19.0,0.7,0.95,skinD],[23.0,23.8,0.7,0.95,skinL],[31.0,31.8,0.7,0.95,skinD],[33.0,33.7,1.62,1.86,skinL],[35.8,36.6,1.2,1.48,skinD],[38.9,39.6,0.75,1.05,skinL],[40.6,41.2,1.3,1.7,skinD]].forEach(([a,b,c,d,m]) => { door(S, a, b, c, d, m, 0.024); rivets(S, [a+0.07,c+0.03], [b-0.07,c+0.03], 8, 0.013); rivets(S, [a+0.07,d-0.03], [b-0.07,d-0.03], 8, 0.013); });
  [[7.2,8.1,2.1,2.45],[9.0,9.8,2.15,2.45],[10.6,11.3,2.7,3.05],[29.4,30.3,2.1,2.5],[31.6,32.5,2.7,3.05],[34.4,35.3,2.2,2.6]].forEach(([a,b,c,d],k) => door(S, a, b, c, d, k%2?bellyD:null, 0.024, seamB));
  // crew doors fore and aft, overwing hatches, the few remaining cabin windows
  [[5.15,5.95],[36.9,37.7]].forEach(([a,b]) => { door(S, a, b, 0.98, 1.72, i ? skinL : null, 0.042, gapM); porthole(S, (a+b)/2, 1.12, 0.1); stick(box(0.18,0.05,0.07,0.01), darkM, S, b-0.18, 1.4, 0.02); }); [19.8,21.4].forEach(s => { door(S, s, s+0.55, 1.0, 1.4, null, 0.032, gapM); porthole(S, s+0.28, 1.14, 0.09); }); [8.8,17.0,34.6].forEach(s => porthole(S, s, 1.13, 0.1));
  // side sensor fairing ahead of the wing, chin warning sensors
  { const E = pod([[6.75,4.0,1.78,0.04,0.05,2],[7.0,4.0,1.8,0.14,0.3,2.4],[7.6,4.0,1.82,0.24,0.4,2.8],[10.6,4.0,1.82,0.24,0.4,2.8],[11.3,4.0,1.8,0.14,0.3,2.4],[11.6,4.0,1.78,0.04,0.05,2]], skin, sd, 28); E.mesh.name = 'sensorFairing'; [7.6,9.1,10.6].forEach(s => hoop(E, s, 0.2, 2.9, seamM, 0.026)); patch(E, rectQ(7.7,1.1,10.5,2.05), diel, 0.012, 10, 5); }
  blister(S, 1.95, 1.5, 0.5, 0.3, 0.12, diel); blister(S, 42.2, 1.3, 0.8, 0.34, 0.18, diel);
  // probes, vents, lights
  [1.22,1.5].forEach(a => { const p = S.pt(2.05,a), n = S.nrm(2.05,a), q = p.clone().addScaledVector(n,0.15); rod(p,q,0.024,steel,8); rod(q, q.clone().add(V3(0.45,0,0)), 0.018, chrome, 8, 0.012); }); [4.7,4.84].forEach(s => stick(cyl(0.03,0.03,0.02,10), darkM, S, s, 1.7, 0.01)); pack(() => { vent(S, 28.4, 2.25, 0.7, 0.34, 7); vent(S, 6.6, 2.2, 0.5, 0.3, 6); }, 'louvres');
  { stick(cyl(0.12,0.12,0.03,16), lamp, S, 12.2, 2.5, 0.02); }
  [13.4,16.8,24.8,32.6].forEach((s,k) => blade(S, s, 0.34, 0.3, 0.36)); [8.6,10.2,30.8,33.6].forEach(s => blade(S, s, 2.86, 0.28, 0.36));
  // slim team stripe and number
  line(S, stations(6.1,41.6,0.8).map(s => [s,1.42]).filter(([s]) => s > 11.7), team, 0.15, 0.022, 0.4); number(S, '32', sd > 0 ? 14.6 : 13.4, 1.12, sd > 0 ? -0.34 : 0.34, -0.12, seamB, 0.065);
});
len(FS, 5, 24.4, 0, seamM, 0.028); len(FS, 31.6, 35.6, 0, seamM, 0.028);
[[9.2,0.44,0.5],[14.0,0.5,0.55],[22.2,0.36,0.44],[34.2,0.4,0.5]].forEach(([s,h,L]) => blade(FS, s, 0, h, L)); [[8.4,0.36,0.44],[11.0,0.46,0.52],[30.2,0.42,0.5],[34.6,0.34,0.44]].forEach(([s,h,L]) => blade(FS, s, PI, h, L)); whip(FS, 12.6, 0.12, 0.8);
beacon(FS, 11.6, 0); beacon(FS, 12.0, PI); blister(FS, 7.6, 0, 1.6, 0.8, 0.26, diel); blister(FS, 18.4, 0, 1.9, 0.9, 0.3, diel); [[5.3,0.2],[20.4,0.18]].forEach(([s,a]) => door(FS, s, s+0.7, -a, a, skinL, 0.03));
// refuelling probe, set to the right of the centre line over the flight deck
pack(() => { const p = FS.pt(4.35,0.3), q = p.clone().add(V3(0.75,0.46,0)); rod(p.clone().add(V3(-0.7,-0.1,0)), q, 0.1, skin, 14, 0.08); rod(q, q.clone().add(V3(2.7,0.06,0)), 0.075, skin, 14, 0.06); rod(q.clone().add(V3(2.7,0.06,0)), q.clone().add(V3(2.98,0.066,0)), 0.085, steel, 14, 0.05); blister(FS, 4.7, 0.3, 1.5, 0.46, 0.2, skin); }, 'probe');
{ const T = F.end; add(cyl(0.07,0.12,0.4,12), steel, X(T+0.12), 5.24, 0).rotation.z = PI/2; add(new THREE.SphereGeometry(0.06,10,8), lamp, X(T+0.33), 5.24, 0); }

// ================= WING =================
const AN = 0.122, WY = 2.36;
const BELLYF = pod([[11.6,2.45,0,0.1,0.1,2],[12.4,2.4,0,1.5,0.7,2.4],[14,2.34,0,2,0.88,2.7],[17,2.32,0,2.16,0.92,2.9],[23,2.32,0,2.16,0.92,2.9],[25.6,2.36,0,1.98,0.84,2.6],[27.4,2.44,0,1.4,0.6,2.3],[28.4,2.5,0,0.1,0.1,2]], belly, 1, 44); BELLYF.mesh.name = 'wingRootFairing';
[14.2,16,17.8,19.6,21.4,24.6,26.2].forEach(s => hoop(BELLYF, s, 1.4, TAU-1.4, seamB, 0.028)); len(BELLYF, 14.2, 26.2, PI, gapM, 0.034); [2.5,TAU-2.5].forEach(a => len(BELLYF, 14.2, 21.4, a, seamB, 0.028)); [1,-1].forEach(k => { door(BELLYF, 14.6, 15.7, PI-k*0.55, PI-k*0.2, bellyD, 0.026, seamB); door(BELLYF, 25.0, 26.0, PI-k*0.55, PI-k*0.2, null, 0.026, seamB); });
const WING = [1,-1].map(sd => lifting({ name:'wing', mat:skin, matB:belly, O:V3(XN,WY,0), B:V3(0,Math.sin(AN),Math.cos(AN)*sd), C:V3(0,Math.cos(AN),-Math.sin(AN)*sd), n:10,
  le:[[0.3,12.6],[1.9,14.0],[4,15.6],[22,29.2],[22.2,29.42],[22.36,29.8]], te:[[0.3,24.3],[7.2,24.75],[22,32.1],[22.2,32.2],[22.36,32.2]], th:[[0.3,1.35],[1.9,1.2],[7.2,0.76],[22,0.3],[22.2,0.2],[22.36,0.07]] }));
const E1 = 8.35, E2 = 14.25;
[0,1].forEach(i => { const W = WING[i], T = W.top, Bt = W.bot, sd = i ? -1 : 1, aft = b => b < 7.2 ? 1-1.95/W.ch(b) : 0.72;
  [T,Bt].forEach((S,n) => { const sm = n ? seamB : seamM;
    // leading-edge flaps, two flap sections with the inner aileron between, outer aileron
    [[2.6,7.6],[9.1,13.4],[15.0,21.6]].forEach(([a,b]) => { const w = x => 0.5/W.ch(x)+0.03; span(W, S, w, a, b, gapM, 0.036); [a,b].forEach(x => chord(S, x, 0.006, w(x), gapM, 0.03)); });
    span(W, S, aft, 2.3, 7.2, gapM, 0.05); span(W, S, 0.72, 7.2, 21.2, gapM, 0.05); [2.3,7.2,9.0,14.8,15.0,21.2].forEach(b => chord(S, b, aft(b), 0.995, gapM, 0.042)); [[2.3,7.2],[9.0,14.8]].forEach(([a,b]) => span(W, S, b2 => lerp(aft(b2),1,0.55), a, b, sm, 0.03)); span(W, S, 0.9, 16.4, 19.4, gapM, 0.03); [16.4,19.4].forEach(b => chord(S, b, 0.9, 0.995, gapM, 0.028));
    [0.17,0.36,0.55].forEach((t,k) => { span(W, S, t, 2.3, 21.6, sm, k===1?0.026:0.034); for(let j=0;j<3;j++){ const a = 2.5+j*6.4; rivets(S, [t+0.01,a], [t+0.01,a+6.2], 54, 0.014); } });
    [3.5,4.9,6.3,7.7,9.2,10.6,12.0,13.4,15.0,16.4,17.8,19.2,20.5,21.6].forEach((b,k) => { chord(S, b, 0.11, 0.68, sm, k%3 ? 0.026 : 0.034); if(k%2) rivets(S, [0.13,b+0.08], [0.66,b+0.08], 40, 0.014); });
    [[2.8,0.4],[4.1,0.24],[5.4,0.42],[7.0,0.24],[9.6,0.4],[11.0,0.24],[12.4,0.42],[15.4,0.24],[16.8,0.4],[18.2,0.24],[19.6,0.4]].forEach(([b,t],k) => { const d = 0.36/W.ch(b); patch(S, rectQ(t,b,t+d*1.7,b+0.62), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+d*1.7,b+0.62), sm, 0.024); }); });
  // spoilers
  [[3.0,1.8],[4.95,1.8],[9.3,1.7],[11.1,1.7]].forEach(([a,L],k) => { const b = a+L, d = x => aft(x)-0.7/W.ch(x), q = [[d(a),a],[aft(a)-0.012,a],[aft(b)-0.012,b],[d(b),b]]; patch(T, q, k%2 ? skinD : skin, 0.013, 3, 4); loop(T, q, gapM, 0.03); });
  patch(T, rectQ(0.16,2.35,0.6,2.8), walk, 0.012, 6, 3); [4.6,8.0,12.8,17.4].forEach(b => { stick(cyl(0.09,0.09,0.02,12), steel, T, 0.3, b, 0.012); }); [15.6,17,18.4,19.8,21,21.9].forEach(b => wick(W, b, 0.32));
  [[3.6,0.18],[6.4,0.18],[10.2,0.17],[13.4,0.16]].forEach(([b,r]) => { const te = W.te(b), c = W.pt(0.8,b,-1), e = W.pt(1,b,0), z = Math.abs(c.z), L = 1.5;
    const P = pod([[te-L-0.6,c.y+0.02,z,0.02,0.02],[te-L-0.1,c.y-0.03,z,r*0.7,r*0.7],[te-L*0.4,c.y-0.08,z,r,r],[te+0.2,e.y-0.1,z,r*0.7,r*0.7],[te+0.7,e.y-0.1,z,0.02,0.02]], belly, sd, 18); P.mesh.name = 'flapTrack'; });
  [17.2,18.6].forEach(b => stick(box(0.6,0.09,0.1,0.03), belly, Bt, 0.74, b, 0.035));
  patch(T, rectQ(0.006,19.9,0.994,20.3), team, 0.024, 18, 3, 2);
  { const p = W.pt(0.05,22.1,0), l = add(new THREE.SphereGeometry(0.09,12,8), sd>0?grnL:redL, p.x+0.02, p.y, p.z); l.scale.set(2,0.8,0.8); const q = W.pt(0.98,22,0); add(new THREE.SphereGeometry(0.05,10,6), lamp, q.x, q.y, q.z);
    const h = W.pt(0.3,22.2,0); rod(h.clone().add(V3(-0.3,0,0)), h.clone().add(V3(0.9,0,0)), 0.05, skin, 10, 0.035); rod(h.clone().add(V3(0.9,0,0)), h.clone().add(V3(1.7,0,0)), 0.03, steel, 8, 0.008); }     // HF probe at the tip
  [2.5,2.8].forEach(b => { const p = W.pt(0.012,b,0.2); const l = add(cyl(0.11,0.11,0.05,14), lamp, p.x+0.02, p.y, p.z); l.rotation.z = -PI/2; });
});

// ================= CFM56-2 ENGINES: wide short fan cowls, bare core and plug =================
function engine(i, b){
  const W = WING[i], sd = i ? -1 : 1, z = b*Math.cos(AN), le = W.le(b), s0 = le-3.7, wy = W.pt(0.15,b,-1).y, y = wy-1.18, ringAt = (s,r) => arc(0,TAU,40).slice(0,-1).map(a => V3(X(s0+s), y+r*Math.cos(a)*(Math.cos(a)<0?0.97:1), sd*(z+r*Math.sin(a)*1.02)));
  const N = pod([[0.1,1.0],[0.25,1.045],[0.6,1.09],[1.2,1.11],[2.1,1.09],[2.8,1.02],[3.25,0.93]].map(([s,r]) => [s0+s,y,z,r,r*1.02]), skin, sd, 40, false); N.mesh.name = 'nacelle';
  add(loft([[0.1,1.0],[0.04,0.97],[0.005,0.925],[0,0.895]].map(([s,r]) => ringAt(s,r))), lipM).name = 'inletLip'; add(loft([[0,0.895],[0.02,0.865],[0.1,0.83],[0.3,0.82]].map(([s,r]) => ringAt(s,r)), {inward:true}), lipM); add(loft([[0.3,0.82],[0.65,0.84],[1.0,0.865]].map(([s,r]) => ringAt(s,r)), {inward:true}), ductM);
  const disc = (s,r,mat) => { const d = add(cyl(r,r,0.03,32), mat, X(s0+s), y, sd*z); d.rotation.z = PI/2; }, spun = (P,m,n=26) => { const c = add(lathe(P,n), m, X(s0), y, sd*z); c.rotation.z = PI/2; return c; }; disc(1.0, 0.88, darkM);
  { const c = add(lathe([[0,0],[0.3,0],[0.27,0.1],[0.17,0.28],[0.06,0.4],[0,0.42]],22), whiteD, X(s0+0.96), y, sd*z); c.rotation.z = -PI/2; }
  for(let k=0;k<30;k++){ const a = k/30*TAU, m = add(box(0.02,0.6,0.15,0), bladeM, X(s0+0.88), y+Math.cos(a)*0.56, sd*z+Math.sin(a)*0.56); m.rotation.set(a,0,0); m.rotateY(0.65); }
  // fan nozzle ring, core cowl, core nozzle and plug
  add(loft([[3.25,0.93],[3.26,0.89]].map(([s,r]) => ringAt(s,r))), steel); add(loft([[3.26,0.89],[2.9,0.9],[2.6,0.9]].map(([s,r]) => ringAt(s,r)), {inward:true}), nozD); disc(2.7, 0.9, nozD);
  spun([[0.66,2.6],[0.66,3.3],[0.6,3.75],[0.5,4.2],[0.46,4.35]].map(([r,s]) => [r,s]), skinD).name = 'coreCowl'; spun([[0.465,4.33],[0.44,4.7],[0.41,4.95],[0.385,4.95],[0.385,4.5]], nozM).name = 'nozzle'; disc(4.6, 0.385, nozD); spun([[0.24,4.55],[0.22,4.9],[0.13,5.3],[0,5.55]], burnt);
  [0.6,1.25,2.15,2.75].forEach((s,k) => { hoop(N, s0+s, 0, TAU, k===2?gapM:seamM, 0.03); rivets(N, [s0+s+0.07,0], [s0+s+0.07,TAU], 48, 0.013); }); [PI/2,-PI/2,PI].forEach(a => len(N, s0+0.6, s0+3.1, a, seamM, 0.028)); [0.8,1.6,2.0].forEach(s => stick(box(0.1,0.02,0.16,0), steel, N, s0+s, PI, 0.015)); [1.1,-1.1].forEach(a => { door(N, s0+1.35, s0+2.0, a, a+0.36, skinL, 0.024); blister(N, s0+0.95, a*0.7, 0.7, 0.2, 0.07, skin); }); vent(N, s0+1.75, 2.2, 0.4, 0.22, 5); vent(N, s0+1.75, -2.2, 0.4, 0.22, 5);
  const h = wy-y+0.1, PY = lifting({ name:'pylon', mat:skin, O:V3(XN,y,sd*z), B:V3(0,1,0), C:V3(0,0,1), n:5, le:[[0.5,s0+1.7],[1.06,s0+1.5],[h,le-0.35]], te:[[0.5,s0+4.35],[0.9,s0+5.0],[h,le+3.3]], th:[[0.5,0.42],[h,0.4]] });
  [PY.top,PY.bot].forEach(S => { [0.5,0.75].forEach(t => span(PY, S, t, 0.72, h-0.12, seamM, 0.026)); chord(S, 0.98, 0.4, 0.94, seamM, 0.026); rivets(S, [0.42,1.04], [0.92,1.04], 18, 0.013); });
}
[0,1].forEach(i => [E1,E2].forEach(b => pack(() => engine(i, b), 'engine')));

// ================= ROTODOME on two leaning struts =================
{ const RX = X(28.3), RY = 10.1, PR = [[0,0.9],[1.5,0.88],[2.6,0.8],[3.4,0.67],[4.0,0.49],[4.35,0.31],[4.52,0.15],[4.57,0.02]], hp = pchip(PR), hd = r => -0.96*hp(r);
  const radM = paint(0x26292b, S_({roughness:0.6})), pale = paint(0xa4a9ab, S_({roughness:0.58})), paleD = paint(0x8d9396, S_({roughness:0.6})), seamR = M(0x17191b, S_({roughness:0.85}));
  [1,-1].forEach(sd => { const st = lifting({ name:'strut', mat:skin, O:V3(XN,5.45,1.35*sd), B:V3(0,Math.cos(0.17),-Math.sin(0.17)*sd), C:V3(0,Math.sin(0.17),Math.cos(0.17)*sd), n:6, le:[[-0.5,26.0],[0.2,26.5],[4.1,27.15]], te:[[-0.5,30.9],[0.2,30.5],[4.1,29.75]], th:[[-0.5,0.66],[0.2,0.44],[4.1,0.38]] });
    [st.top,st.bot].forEach(S => { [0.12,0.5,0.82].forEach(t => span(st, S, t, 0.3, 3.8)); [1.0,2.0,3.0].forEach(b => { chord(S, b, 0.03, 0.97); rivets(S, [0.05,b+0.08], [0.94,b+0.08], 30, 0.014); }); patch(S, rectQ(0.2,1.15,0.42,1.85), skinL, 0.012, 3, 3); loop(S, rectQ(0.2,1.15,0.42,1.85), seamM, 0.026); }); });
  add(cyl(1.2,1.0,0.34,28), skinD, RX, RY-1.0, 0).name = 'domeBearing'; add(cyl(1.25,1.25,0.05,28), gapM, RX, RY-0.85, 0);
  const G = group(RX, RY, 0); G.name = 'rotodome'; G.userData.part = 'G';
  into(G, () => { const S = [1,-1].map(k => surface((r,a) => V3(RX+r*Math.cos(a), RY+(k>0?hp(r):hd(r)), r*Math.sin(a)), () => V3(0,k,0))), circ = (n,r,m,w) => line(S[n], arc(0,TAU,60).map(a => [r,a]), m, w, 0.018, 1);
    const rs = [0,0.4,0.8,1.2,1.7,2.2,2.7,3.1,3.5,3.8,4.05,4.25,4.4,4.5,4.55,4.57];
    [rs.map(r => [r,hp(r)]), rs.map(r => [r,hd(r)])].forEach(p => { const g = lathe(p,60); if(p[1][1] > 0){ const x = g.index.array; for(let i=0;i<x.length;i+=3){ const t = x[i]; x[i] = x[i+1]; x[i+1] = t; } } g.computeVertexNormals(); add(g, radM, RX, RY, 0).name = 'radome'; });
    [0,1].forEach(n => { circ(n, 0.9, seamR, 0.035); circ(n, 2.7, seamR, 0.03);
      // pale centre section between the two dark radar covers
      const w = 0.86, Q = surface((x,z) => V3(RX+x, RY+(n?hd:hp)(Math.min(4.57,Math.hypot(x,z))), z), () => V3(0,n?-1:1,0)), xe = z => Math.sqrt(4.555*4.555-z*z); { const P = [], U = [], I = [], nx = 28, nz = 6; for(let a=0;a<=nx;a++) for(let b=0;b<=nz;b++){ const z = lerp(-w,w,b/nz), p = Q.pt(lerp(-1,1,a/nx)*xe(z),z); P.push(p.x,p.y+(n?-0.013:0.013),p.z); U.push(p.x*0.5,p.z*0.5); if(a<nx && b<nz){ const k = a*(nz+1)+b; n ? I.push(k,k+nz+1,k+1, k+1,k+nz+1,k+nz+2) : I.push(k,k+1,k+nz+1, k+1,k+nz+2,k+nz+1); } } add(geom(P,U,I), pale).name = 'domeBeam'; }
      [w,-w].forEach(z => { line(Q, stations(-xe(w)+0.01,xe(w)-0.01,0.5).map(x => [x,z]), seamR, 0.04, 0.024, 0.6); }); [w-0.09,0.09-w].forEach(z => rivets(Q, [-4.4,z], [4.4,z], 80, 0.014)); [-3.3,-1.9,1.9,3.3].forEach(x => line(Q, [[x,-w],[x,w]], seamR, 0.028, 0.024)); [-2.6,2.6].forEach(x => { patch(Q, rectQ(x-0.35,-0.42,x+0.35,0.42), paleD, 0.02, 4, 4); loop(Q, rectQ(x-0.35,-0.42,x+0.35,0.42), seamR, 0.022); });
      for(let k=0;k<12;k++){ const a = PI/12+k*PI/6; if(Math.abs(Math.sin(a)) < 0.4) continue; line(S[n], [[1.5,a],[4.4,a]], seamR, 0.024, 0.016, 0.6); }
      rivets(S[n], [4.3,0], [4.3,TAU], 100, 0.015); stick(cyl(0.45,0.47,0.05,24), paleD, S[n], 0.001, 0, 0.02); });
    for(let k=0;k<4;k++){ const a = PI/4+k*PI/2; stick(box(0.26,0.05,0.1,0.01), steel, S[0], 0.7, a, 0.02); } }); }

// ================= FIN AND TAILPLANE =================
const FIN = lifting({ name:'fin', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:9, le:[[5.2,34.9],[5.9,35.55],[12.35,41.15],[12.48,41.4]], te:[[5.2,43.1],[5.9,43.25],[12.35,44.75],[12.48,44.7]], th:[[5.2,0.9],[12.35,0.4],[12.48,0.12]] });
lifting({ name:'finFillet', mat:skin, O:V3(XN,0,0), B:V3(0,1,0), C:V3(0,0,1), n:5, le:[[5.7,31.6],[6.0,32.8],[6.4,34.3],[7.0,35.8]], te:[[5.7,38],[6.0,38.1],[6.4,38.3],[7.0,38.5]], th:[[5.7,0.44],[6.4,0.5],[7.0,0.55]] });
[FIN.top,FIN.bot].forEach(S => { span(FIN, S, 0.68, 6.2, 12.1, gapM, 0.05); [6.2,12.1].forEach(b => chord(S, b, 0.68, 0.995, gapM, 0.042)); span(FIN, S, 0.88, 6.6, 9.4, gapM, 0.032); [6.6,9.4].forEach(b => chord(S, b, 0.88, 0.995, gapM, 0.028));
  [0.12,0.34,0.52].forEach((t,k) => { span(FIN, S, t, 6.9, 12.2, seamM, 0.03); rivets(S, [t+0.014,7.0], [t+0.014,12.1], 46, 0.014); }); [7.0,8.1,9.2,10.3,11.4,12.1].forEach((b,k) => { chord(S, b, k?0.03:0.12, 0.68, seamM, 0.03); rivets(S, [0.14,b+0.08], [0.66,b+0.08], 30, 0.014); });
  [[7.3,0.37,0.49,skinD],[8.4,0.15,0.3,skinL],[9.5,0.37,0.49,skinL]].forEach(([b,a,c,m]) => { patch(S, rectQ(a,b,c,b+0.55), m, 0.012, 3, 3); loop(S, rectQ(a,b,c,b+0.55), seamM, 0.024); }); [6.9,8.8,10.9].forEach(b => stick(box(0.5,0.09,0.1,0.03), skin, S, 0.68, b, 0.028)); patch(S, rectQ(0.006,10.6,0.66,10.94), team, 0.024, 14, 3, 2); });
[7,8.6,10.2,11.8].forEach(b => wick(FIN, b, 0.3)); { const p = FIN.pt(0.04,12.22,0); rod(p.clone().add(V3(-0.3,0,0)), p.clone().add(V3(0.7,0,0)), 0.06, skin, 10, 0.045); rod(p.clone().add(V3(0.7,0,0)), p.clone().add(V3(1.7,0,0)), 0.035, steel, 8, 0.01); const q = FIN.pt(0.5,12.46,0); beacon(surface((a,b) => V3(q.x-a,q.y,b), () => V3(0,1,0)), 0, 0); }
[1,-1].forEach(sd => { const T = lifting({ name:'tailplane', mat:skin, matB:belly, O:V3(XN,4.95,0), B:V3(0,Math.sin(0.122),Math.cos(0.122)*sd), C:V3(0,Math.cos(0.122),-Math.sin(0.122)*sd), n:6, le:[[0.3,38.3],[6.9,43.85],[7.05,44.05]], te:[[0.3,43.5],[6.9,46.35],[7.05,46.38]], th:[[0.3,0.55],[6.9,0.2],[7.05,0.07]] });
  [T.top,T.bot].forEach((S,n) => { const sm = n ? seamB : seamM; span(T, S, 0.7, 1.2, 6.7, gapM, 0.046); [1.2,6.7].forEach(b => chord(S, b, 0.7, 0.995, gapM, 0.04)); span(T, S, 0.88, 1.2, 4.0, gapM, 0.03); chord(S, 4.0, 0.88, 0.995, gapM, 0.028); [0.12,0.32,0.52].forEach((t,k) => { span(T, S, t, 1.0, 6.8, sm, 0.028); rivets(S, [t+0.02,1.1], [t+0.02,6.7], 46, 0.014); }); [2.1,3.3,4.5,5.7,6.7].forEach(b => { chord(S, b, 0.03, 0.7, sm, 0.028); rivets(S, [0.1,b+0.08], [0.68,b+0.08], 22, 0.013); });
    [[2.4,0.14],[3.7,0.34],[4.9,0.14]].forEach(([b,t],k) => { patch(S, rectQ(t,b,t+0.14,b+0.55), n ? bellyD : (k%2?skinD:skinL), 0.012, 3, 3); loop(S, rectQ(t,b,t+0.14,b+0.55), sm, 0.024); }); }); [4.2,5.4,6.6].forEach(b => wick(T, b, 0.28)); });

// ================= UNDERCARRIAGE: four-wheel bogies under the wing roots, twin nosewheel =================
tag(() => { [1,-1].forEach(sd => { const x = X(23.4), z = 3.36*sd, R = 0.58; [0.71,-0.71].forEach(k => [-1,1].forEach(o => wheel(x+k, R, z+o*0.44, 0.4, o, 10)));
    pack(() => { [0.71,-0.71].forEach(k => { const a = add(cyl(0.075,0.075,1.1,14), white, x+k, R, z); a.rotation.x = PI/2; [-1,1].forEach(o => { const b = add(cyl(0.25,0.25,0.14,20), steel, x+k, R, z+o*0.24); b.rotation.x = PI/2; }); }); rod(V3(x+0.76,R,z), V3(x-0.76,R,z), 0.1, white, 14); add(box(0.34,0.32,0.28,0.05), white, x, R+0.08, z);
      rod(V3(x,R+0.12,z), V3(x,R+0.62,z), 0.1, chrome, 16); rod(V3(x,R+0.48,z), V3(x,2.75,z), 0.15, white, 18); rod(V3(x,R+0.45,z), V3(x,R+0.55,z), 0.175, whiteD, 18); links(x-0.14, R+0.7, R+0.14, z, -0.28, 0.042); rod(V3(x,R+0.75,z-0.05*sd), V3(x+0.05,2.1,1.75*sd), 0.07, white, 12); rod(V3(x+0.05,R+0.8,z), V3(x+1.3,2.55,z-0.1*sd), 0.06, white, 12); [1,-1].forEach(k => rod(V3(x+0.17,2.7,z+k*0.08), V3(x+0.12,R+0.2,z+k*0.1), 0.013, gapM, 6)); }, 'leg');
    pack(() => { const d = add(box(1.9,1.0,0.05,0.02), belly, x, 1.95, z+0.5*sd); d.rotation.x = -sd*0.12; [-0.7,0,0.7].forEach(k => { const r = add(box(0.05,0.9,0.05,0), whiteD, x+k, 1.95, z+0.45*sd); r.rotation.x = -sd*0.12; }); }, 'gearDoor'); });
  const x = X(5.75), R = 0.48; [-1,1].forEach(k => wheel(x, R, k*0.28, 0.3, k, 10));
  pack(() => { const a = add(cyl(0.065,0.065,0.7,14), white, x, R, 0); a.rotation.x = PI/2; add(box(0.24,0.24,0.18,0.04), white, x, R+0.05, 0); rod(V3(x,R+0.08,0), V3(x,R+0.5,0), 0.075, chrome, 14); rod(V3(x,R+0.38,0), V3(x+0.05,1.95,0), 0.115, white, 16); rod(V3(x,R+0.36,0), V3(x,R+0.45,0), 0.135, whiteD, 16); links(x-0.11, R+0.56, R+0.1, 0, -0.22, 0.034); rod(V3(x+0.05,1.25,0), V3(x+0.95,1.9,0), 0.05, white, 12); [1,-1].forEach(sd => { const d = add(box(1.7,0.62,0.045,0.02), belly, X(5.65), 1.5, sd*0.46); d.rotation.x = -sd*0.1; [-0.6,0,0.6].forEach(k => { const r = add(box(0.05,0.54,0.05,0), whiteD, X(5.65)+k, 1.5, sd*0.42); r.rotation.x = -sd*0.1; }); const l = add(cyl(0.09,0.075,0.1,14), steel, x+0.2, 1.3, sd*0.13); l.rotation.z = -PI/2; const g = add(cyl(0.078,0.078,0.02,14), lamp, x+0.26, 1.3, sd*0.13); g.rotation.z = PI/2; }); add(box(0.1,0.07,0.36,0.01), whiteD, x+0.1, 1.3, 0); }, 'noseLeg'); }, 'gear');
[0,1].forEach(i => patch(FU[i], rectQ(4.8,2.88,6.6,PI), darkM, 0.02, 6, 4)); [1,-1].forEach(k => patch(BELLYF, rectQ(22.5,PI-k*0.95,24.3,PI-k*0.15), darkM, 0.02, 6, 8));
}});
