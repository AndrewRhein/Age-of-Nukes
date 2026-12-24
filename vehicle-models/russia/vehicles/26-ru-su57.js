// Sukhoi Su-57: 20.1 m long, 14.1 m span, 4.6 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// NOZZLE EXIT CENTRES (x, y, z): right (-9.52, 1.82, 1.55)   left (-9.52, 1.82, -1.55)   exit radius 0.47
// TAILPLANE HINGE: spanwise axis (parallel to z) through x -8.00, y 2.08, starting at z = +2.62 / -2.62
// WEAPON POINTS: forward belly bay (1.80, 1.20, 0) between the nacelles; side bays (1.30, 1.93, +2.48 / -2.48)
registerVehicle({ id:'ru-su57', name:'Sukhoi Su-57', nation:'Russia', role:'Stealth multirole fighter', build(K){
// The two all-moving tailplanes are the meshes named 'stab'; the canted fins are fixed here.
const XN = 10.05, X = s => XN - s, PETALS = 16;
const SKIN = 0x505d6a, SKINL = 0x5a6875, SKIND = 0x414d58, RAM = 0x4a5763, SEAM = 0x343b41, FAST = 0x47505a, GLASS = 0x191f25;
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
// chordwise band trimmed exactly to the leading and trailing edges
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.0125, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
// sawtooth joint
function saw(S, p0, p1, off, n, mat=seamM, w=0.015){ const P = []; for(let i=0;i<=2*n;i++){ const t = i/(2*n), k = i%2; P.push([lerp(p0[0],p1[0],t)+k*off[0], lerp(p0[1],p1[1],t)+k*off[1]]); } return line(S, P, mat, w); }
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
// build in aircraft coordinates, then hand the new parts to a moving group
function into(G, f){ const n = root.children.length; f(); root.children.slice(n).forEach(m => { m.position.sub(G.position); G.add(m); }); }

// ---------------- paint ----------------
const smooth = {flatShading:false};
const seamM  = M(SEAM, {flatShading:false, roughness:0.85});
const gapM   = M(0x24272a, {flatShading:false, roughness:0.9});
const fastM  = M(FAST, smooth);
const skin   = paint(SKIN, {flatShading:false, roughness:0.62});
const skinL  = paint(SKINL, {flatShading:false, roughness:0.62});
const skinD  = paint(SKIND, {flatShading:false, roughness:0.66});
const ramM   = paint(RAM, {flatShading:false, roughness:0.7});
const glassM = M(GLASS, {flatShading:false, roughness:0.16, metalness:0.45});
const glassD = M(0x18222a, {flatShading:false, roughness:0.15, metalness:0.4});
const frameM = paint(SKIND, {flatShading:false});
const white  = M(0xb9bcbc, {flatShading:false, roughness:0.5}), whiteD = M(0x8d9192, {flatShading:false, roughness:0.55});
const chrome = M(0xc9cccd, {flatShading:false, roughness:0.22, metalness:0.7});
const steel  = M(0x55595c, {flatShading:false, roughness:0.5, metalness:0.4});
const tyreM  = M(0x1d1d1d, {flatShading:false, roughness:0.92}), grooveM = M(0x0d0d0d, smooth);
const darkM  = M(0x15171a, {flatShading:false, roughness:0.95}), ductM = M(0x3b4045, {flatShading:false, roughness:0.85});
const bayM   = M(0x767b74, {flatShading:false, roughness:0.8});
const nozM   = M(0x4e4e4d, {flatShading:false, roughness:0.45, metalness:0.55}), nozL = M(0x626160, {flatShading:false, roughness:0.4, metalness:0.55}), nozD = M(0x221f1c, {flatShading:false, roughness:0.85}), burnt = M(0x383736, {flatShading:false, roughness:0.7, metalness:0.3});
const redL = M(0xa8281e, {flatShading:false, roughness:0.35}), grnL = M(0x1f7a3c, {flatShading:false, roughness:0.35}), slime = M(0xa9ad8a, smooth);

const stations = (a,b,st) => { const n = Math.max(1,Math.round((b-a)/st)); return Array.from({length:n+1}, (_,i) => a+(b-a)*i/n); };

// ---------------- lifting surfaces: piecewise plan view, thin rounded aerofoil ----------------
const tL = [0,0.006,0.02,0.05,0.1,0.18,0.28,0.4,0.52,0.64,0.76,0.88,1], foil = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t)) + 0.05*t;
function lifting(o){ // o.O origin, B span direction, C thickness direction; le/te/th lists over span b
  const le = plin(o.le), te = plin(o.te), T = plin(o.th), B = o.B.clone().normalize(), C = o.C.clone().normalize(), b0 = o.le[0][0], b1 = o.le[o.le.length-1][0];
  const pt = (t,b,k) => { const p = o.O.clone().addScaledVector(B,b).addScaledVector(C, k*T(b)*0.5*foil(t)); p.x -= lerp(le(b),te(b),t); return p; };
  const bs = new Set(o.le.concat(o.te,o.th).map(p => p[0]).filter(b => b>=b0 && b<=b1)); for(let i=0;i<=(o.n||10);i++) bs.add(lerp(b0,b1,i/(o.n||10)));
  const list = [...bs].sort((a,b) => a-b).filter((b,i,a) => i===0 || b-a[i-1] > 0.02);
  // softly rounded tip edge
  const rings = list.map(b => { const r = tL.map(t => pt(t,b,1)); for(let i=tL.length-1;i>=1;i--) r.push(pt(tL[i],b,-1)); return r; });
  const mesh = add(loft(rings, {hard:[tL.length-1,tL.length], cap0:true, cap1:true}), o.mat||skin); mesh.name = o.name||'surface';
  return {mesh, pt, le, te, b0, b1, top: surface((t,b) => pt(t,b,1), () => C), bot: surface((t,b) => pt(t,b,-1), () => C.clone().negate()), f: (s,b) => (s-le(b))/(te(b)-le(b))};
}
// edge treatment band, control surface gaps, spar joints and dischargers shared by all thin surfaces
function edgeBand(S, W, w, mat, b0=W.b0, b1=W.b1){ const n = 10; for(let i=0;i<1;i++){ const P = []; for(let j=0;j<=n;j++){ const b = lerp(b0,b1,j/n); P.push([w/(W.te(b)-W.le(b)), b]); } line(S, P); 
  const g = [], uv = [], idx = []; P.forEach(([t,b],j) => { for(let k=0;k<=4;k++){ const tt = 0.004+(t-0.004)*k/4*k/4, p = S.pt(tt,b).addScaledVector(S.nrm(Math.max(tt,0.006),b),0.0075); g.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5); if(j<n && k<4){ const a = j*5+k; idx.push(a,a+5,a+1,a+1,a+5,a+6); } } });
  const G = geom(g,uv,idx); const nn = G.attributes.normal, N = S.nrm(P[2][0]*0.5,P[2][1]); if(nn.getX(12)*N.x+nn.getY(12)*N.y+nn.getZ(12)*N.z < 0){ const ix = G.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i]=ix[i+1]; ix[i+1]=t; } G.computeVertexNormals(); } add(G, mat); } }
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }

// ---------------- exhaust nozzle: overlapping petals with serrated lips, axis along x ----------------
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

// ---------------- undercarriage ----------------
function wheel(x, R, z, W, sd, bolts){
  const p = [], r0 = R*0.56, e = W/2, rr = W*0.34; p.push([r0,-e*0.86]); for(let i=0;i<=6;i++){ const a = -PI/2+PI/2*i/6; p.push([R-rr+rr*Math.cos(a), -e+rr+rr*Math.sin(a)]); } for(let i=0;i<=6;i++){ const a = PI/2*i/6; p.push([R-rr+rr*Math.cos(a), e-rr+rr*Math.sin(a)]); } p.push([r0,e*0.86]);
  const t = add(lathe(p,32), tyreM, x, R, z); t.rotation.x = PI/2; t.name = 'tyre';
  [-0.22,0,0.22].forEach(k => add(new THREE.TorusGeometry(R-0.003,0.006,5,36), grooveM, x, R, z+k*W));
  const hub = add(lathe([[0,-e*0.5],[R*0.57,-e*0.8],[R*0.57,e*0.8],[R*0.5,e*0.78],[R*0.44,e*0.45],[R*0.2,e*0.5],[R*0.17,e*0.85],[0,e*0.88]],24), whiteD, x, R, z); hub.rotation.x = sd > 0 ? PI/2 : -PI/2;
  for(let i=0;i<bolts;i++){ const a = 2*PI*i/bolts, b = add(cyl(0.012,0.012,0.02,6), steel, x+Math.cos(a)*R*0.32, R+Math.sin(a)*R*0.32, z+sd*e*0.5); b.rotation.x = PI/2; const h = add(cyl(R*0.055,R*0.055,0.015,10), darkM, x+Math.cos(a+0.3)*R*0.42, R+Math.sin(a+0.3)*R*0.42, z+sd*e*0.47); h.rotation.x = PI/2; }
}
function links(x0, ya, yb, z, dx, r){ const a = V3(x0,ya,z), m = V3(x0+dx,(ya+yb)/2,z), b = V3(x0,yb,z); rod(a,m,r,white,8,r*0.7); rod(m,b,r*0.7,white,8,r); [a,m,b].forEach(p => { const q = add(cyl(r*0.8,r*0.8,0.11,8), steel, p.x,p.y,p.z); q.rotation.x = PI/2; }); }
// door panel with toothed ends hanging from a hinge line (along x), P = hinge centre
function door(P, L, H, tilt, teeth, th=0.03){
  const q = teeth ? [] : [[L/2,0],[L/2-0.05,-H],[-L/2+0.05,-H],[-L/2,0]]; if(teeth) { for(let j=0;j<=2*teeth;j++) q.push([L/2-(j%2)*0.07, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2+(j%2)*0.07, -H*j/(2*teeth)]); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(p[0],p[1]))), {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2);
  const m = add(g, skin, P.x, P.y, P.z); m.rotation.x = tilt; m.name = 'gearDoor';
  const side = P.z >= 0 ? -1 : 1, off = V3(0,0,side*(th/2+0.004)).applyAxisAngle(V3(1,0,0),tilt), dn = V3(0,-1,0).applyAxisAngle(V3(1,0,0),tilt);
  const inn = add(box(L-0.22,H-0.12,0.012,0), bayM); inn.position.copy(P).addScaledVector(dn,H/2).add(off); inn.rotation.x = tilt;
  [-0.32,0,0.32].forEach(k => { const r = add(box(0.03,H-0.14,0.03,0), whiteD); r.position.copy(P).addScaledVector(dn,H/2).addScaledVector(off,1.3); r.position.x += k*L; r.rotation.x = tilt; const h = add(box(0.08,0.09,0.06,0.01), steel); h.position.copy(P); h.position.x += k*L; });
}
function mainGear(s, z, R, W, sd, yTop){
  const x = X(s), lz = (z-W/2-0.13)*sd; wheel(x, R, z*sd, W, sd, 9);
  [0,1,2].forEach(i => { const b = add(cyl(R*0.42,R*0.42,0.022,22), i%2?whiteD:steel, x, R, sd*(z-W/2+0.01-0.03*i)); b.rotation.x = PI/2; });
  const ax = add(cyl(0.055,0.06,0.3,14), white, x, R, sd*(z-W/2-0.04)); ax.rotation.x = PI/2;
  rod(V3(x,R-0.06,lz), V3(x,R+0.42,lz), 0.058, chrome, 16); rod(V3(x,R-0.1,lz), V3(x,R+0.1,lz), 0.085, white, 14);
  rod(V3(x,R+0.36,lz), V3(x,yTop,lz), 0.085, white, 18).name = 'mainLeg'; rod(V3(x,R+0.34,lz), V3(x,R+0.42,lz), 0.1, whiteD, 18); rod(V3(x,yTop-0.22,lz), V3(x,yTop-0.12,lz), 0.105, whiteD, 18);
  links(x-0.09, R+0.42, R+0.06, lz, -0.17, 0.024);
  rod(V3(x+0.02,R+0.62,lz), V3(x+0.85,yTop+0.02,lz-sd*0.05), 0.036, white, 10); rod(V3(x+0.4,(R+0.62+yTop)/2,lz-sd*0.02), V3(x+0.1,yTop,lz-sd*0.02), 0.024, whiteD, 8);
  rod(V3(x,R+0.55,lz), V3(x-0.05,yTop+0.03,lz-sd*0.42), 0.034, white, 10); rod(V3(x-0.1,yTop-0.18,lz), V3(x-0.55,yTop+0.03,lz), 0.045, whiteD, 12); rod(V3(x-0.05,yTop-0.2,lz), V3(x-0.32,yTop-0.08,lz), 0.024, chrome, 8);
  [0.05,-0.05].forEach(k => { rod(V3(x+0.09,yTop,lz+k), V3(x+0.09,R+0.5,lz+k), 0.008, gapM, 5); rod(V3(x+0.09,R+0.5,lz+k), V3(x+0.13,R+0.28,lz+k*1.4), 0.008, gapM, 5); rod(V3(x+0.13,R+0.28,lz+k*1.4), V3(x+0.04,R+0.06,lz+sd*0.06), 0.008, gapM, 5); });
  [0.75,0.55].forEach(k => { const c = add(box(0.05,0.03,0.14,0), steel, x+0.085, lerp(R+0.42,yTop,k), lz); });
}
function noseGear(s, R, W, twin, yTop, fwd){
  const x = X(s), d = twin ? W/2+0.07 : 0;
  if(twin) [1,-1].forEach(k => wheel(x, R, k*d, W, k, 7)); else wheel(x, R, 0, W, 1, 7);
  const ax = add(cyl(0.04,0.04,twin?0.3:W+0.16,12), white, x, R, 0); ax.rotation.x = PI/2;
  if(twin) rod(V3(x,R-0.05,0), V3(x,R+0.45,0), 0.05, chrome, 14); else { [1,-1].forEach(k => { rod(V3(x,R,k*(W/2+0.05)), V3(x,R*2+0.05,k*(W/2+0.04)), 0.032, white, 10); }); add(box(0.13,0.09,W+0.17,0.02), white, x, R*2+0.07, 0); rod(V3(x,R*2+0.08,0), V3(x,R*2+0.35,0), 0.05, chrome, 14); }
  const y1 = twin ? R+0.36 : R*2+0.2; rod(V3(x,y1,0), V3(x,yTop,0), 0.07, white, 16).name = 'noseLeg'; rod(V3(x,y1,0), V3(x,y1+0.08,0), 0.088, whiteD, 16);
  links(x-0.07, y1+0.06, twin?R+0.05:R*2+0.08, 0, -0.14, 0.018);
  [1,-1].forEach(k => { const t = add(cyl(0.03,0.03,0.12,10), steel, x+0.02, y1+0.14, k*0.085); t.rotation.z = PI/2; rod(V3(x+0.05,yTop,k*0.03), V3(x+0.075,y1,k*0.03), 0.007, gapM, 5); });
  rod(V3(x,y1+0.2,0), V3(x+fwd,yTop+0.03,0), 0.032, white, 10); rod(V3(x,y1+0.3,0.05), V3(x-0.4,yTop+0.02,0.05), 0.024, whiteD, 8);
  add(box(0.05,0.05,0.24,0.01), whiteD, x+0.09, y1+0.24, 0); [-0.085,0.085].forEach(z => { const h = add(cyl(0.05,0.035,0.06,16), steel, x+0.13, y1+0.24, z); h.rotation.z = -PI/2; const l = add(cyl(0.043,0.043,0.012,16), lamp, x+0.162, y1+0.24, z); l.rotation.z = PI/2; });
}
// dark wheel well on a skin with ribs, pipework and a pale rim
function well(S, a0, b0, a1, b1, ribs){ patch(S, rectQ(a0,b0,a1,b1), darkM, 0.008, 10, 6); loop(S, rectQ(a0,b0,a1,b1), whiteD, 0.03);
  for(let i=1;i<ribs;i++) line(S, [[lerp(a0,a1,i/ribs),b0],[lerp(a0,a1,i/ribs),b1]], ductM, 0.035, 0.012); [0.3,0.62].forEach(k => line(S, [[a0,lerp(b0,b1,k)],[a1,lerp(b0,b1,k)]], bayM, 0.018, 0.016)); }

// ---------------- canopy ----------------
function canopy(c){
  const pt = (s,q,g=0) => { const w = c.w(s)+g, yb = top(s,w,0)-0.03, yt = c.top(s)+g, a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)); return V3(X(s), yb+(yt-yb)*Math.pow(sn,0.92), w*Math.sign(cs)*Math.pow(Math.abs(cs),0.92)); };
  const st = stations(0,1,1/22).map(t => lerp(c.s0,c.s1,Math.pow(t,1.35)));
  add(loft(st.map(s => Array.from({length:29},(_,i) => pt(s,-1+i/14))), {closed:false}), glassM).name = 'canopy';
  const S = surface((s,q) => pt(s,q), (s,q) => V3(0.1,1,1.2*q));
  const at = (s,q) => [s,q];
  [1,-1].forEach(k => line(S, stations(c.s0+0.12,c.s1-0.05,0.25).map(s => at(s,k*0.93)), frameM, 0.075, 0.006));
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => at(s,q)), m, w, 0.007, 0.1);
  arch(c.s1-0.06, 0.1, frameM); c.bows.forEach(s => arch(s, 0.07, frameM));
  return S;
}
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// ---------------- blended body: smooth union on top, rounded-corner path below ----------------
const bell = t => { t = Math.abs(t); return t >= 1 ? 0 : (1-t*t)*(1-t*t); };
const smax = (a,b,k) => { const h = Math.max(k-Math.abs(a-b),0)/k; return Math.max(a,b)+h*h*k/4; };
// dome of half-width w: height h above y at the middle, exponent k, falling away steeply outside
const dome = (z,y,h,w,k) => { const u = Math.abs(z)/w; return u < 0.985 ? y+h*Math.pow(1-u*u,k) : y+h*Math.pow(1-0.985*0.985,k)-(u-0.985)*w*3; };
function top(s,z){ if(s < LIP-0.05) return B.yc(s)+B.HA(s)*Math.pow(cl01(1-(z/B.WA(s))**2), B.k(s));
  let y = dome(z, B.yc(s), B.HA(s), B.WA(s), B.k(s));
  const f = 0.015*cl01((JOIN-s)/0.6)*cl01((B.WA(s)+0.15-Math.abs(z))/0.1), W = B.W(s);
  y = smax(y, B.yp(s)-B.roll*Math.pow(z/W,4), B.fk||0.3);
  return smax(y, dome(Math.abs(z)-B.zn(s), B.yn(s), B.hn(s), B.wn(s), 0.5), 0.16) - f; }
// polygon with rounded corners; V = 6 points, r = radii of the four inner corners, w in 0..1 round the path
const WB = [0,0.06,0.13,0.24,0.42,0.5,0.68,0.77,0.86,1];
function round(V, r, w){
  w = cl01(w); const len = i => Math.hypot(V[i+1][0]-V[i][0], V[i+1][1]-V[i][1]), l = [0,1,2,3,4].map(len), d = [];
  d[1] = Math.min(r[0], l[0]*0.95, l[1]*0.4); d[4] = Math.min(r[3], l[3]*0.4, l[4]*0.8); d[2] = Math.min(r[1], l[1]-d[1], l[2]*0.5); d[3] = Math.min(r[2], l[3]-d[4], l[2]*0.5); d[0] = d[5] = 0;
  const at = (i,t) => [lerp(V[i][0],V[i+1][0],t), lerp(V[i][1],V[i+1][1],t)], inn = i => at(i-1, l[i-1] > 1e-6 ? 1-d[i]/l[i-1] : 1), out = i => at(i, l[i] > 1e-6 ? d[i]/l[i] : 0);
  let k = 0; while(k < 8 && w > WB[k+1]) k++; const t = (w-WB[k])/(WB[k+1]-WB[k]), i = k>>1;
  if(k%2 === 0){ const a = i === 0 ? V[0] : out(i), b = i === 4 ? V[5] : inn(i+1); return [lerp(a[0],b[0],t), lerp(a[1],b[1],t)]; }
  const c = i+1, a = inn(c), b = out(c), q = 1.4142*t*(1-t), D = (1-t)*(1-t)+q+t*t; return [0,1].map(n => ((1-t)*(1-t)*a[n]+q*V[c][n]+t*t*b[n])/D); }
function bodyLow(s, w, d=0){ const W = B.W(s), y = top(s,W), zo = B.zo(s), zi = B.zi(s), yb = B.yb(s), yt = B.yt(s), r = B.r(s);
  return round([[W-d,y-d*0.5],[zo-d, y-B.ed+d*0.3],[zo-d,yb+d],[zi+d,yb+d],[zi+d,yt+d],[0,yt+d]], [0.12,r,r,B.rt], w); }
function foreLow(s, w){ const W = B.WA(s), y = B.yc(s), yb = B.fb(s), e = B.fe(s), a = cl01(w)*PI/2, c = Math.cos(a), n = Math.sin(a); return [W*Math.pow(Math.max(c,0), 2/e), y-(y-yb)*Math.pow(Math.max(n,0), 2/B.fn(s))]; }
function skinSet(W, lowf, shift, nu, nl){
  const sh = (s,z,y) => shift ? shift(s,z,y) : 0;
  const pu = (s,z,sd,d=0) => { const w = W(s), zz = Math.max(-w, Math.min(w,z)), y = top(s,zz); return V3(X(s+sh(s,Math.abs(zz),y)), y-d, zz*sd*(1-d*0.5)); };
  const pl = (s,w,sd,d=0) => { const [z,y] = lowf(s,w,d); return V3(X(s+sh(s,z,y)), y, z*sd); };
  // samples crowd towards the fuselage side, then run evenly out to the deck edge
  const n1 = W === B.WA ? nu : Math.round(nu*0.5), zs = (s,i) => i <= n1 ? B.WA(s)*Math.sin(i/n1*PI/2) : lerp(B.WA(s), W(s), (i-n1)/(nu-n1));
  const up = (s,d=0) => { const r = []; for(let i=-nu;i<=nu;i++) r.push(pu(s, Math.sign(i)*zs(s,Math.abs(i)), 1, d)); return r; };
  const dn = (s,d=0) => { const r = []; for(let i=0;i<=nl;i++) r.push(pl(s,i/nl,1,d)); for(let i=nl-1;i>=0;i--) r.push(pl(s,i/nl,-1,d)); return r; };
  const ring = (s,d=0) => { const u = up(s,d), l = dn(s,d); return u.concat(l.slice(1,-1)); };
  const U = [1,-1].map(sd => surface((s,z) => pu(s,z,sd), () => V3(0,1,0)));
  const L = [1,-1].map(sd => surface((s,w) => pl(s,w,sd), (s,w) => { const e = 0.004, a = lowf(s,Math.max(0,w-e)), b = lowf(s,Math.min(1,w+e)); return V3(0, -(a[0]-b[0]), (a[1]-b[1])*sd); }));
  return {up, dn, ring, U, L};
}
// flat bulkhead across a ring of any outline
function bulkhead(r, mat, fwd){ const f = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(p.z,p.y)), []), pos = [], uv = [], idx = []; r.forEach(p => { pos.push(p.x,p.y,p.z); uv.push(p.z,p.y); });
  f.forEach(t => { const a = r[t[0]], n = r[t[1]].clone().sub(a).cross(r[t[2]].clone().sub(a)); (n.x > 0) === !!fwd ? idx.push(...t) : idx.push(t[0],t[2],t[1]); }); return add(geom(pos,uv,idx), mat); }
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
// ---------------- camouflage laid on the skins ----------------
function hsh(i,j,k){ let h = Math.imul(i,374761393) ^ Math.imul(j,668265263) ^ Math.imul(k,1274126177); h = Math.imul(h ^ (h>>>13), 1103515245); h ^= h>>>16; return (h>>>0)/4294967296; }
function noise(x,y,z,lin){ const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), S = t => lin ? t : t*t*(3-2*t), u = S(x-xi), v = S(y-yi), w = S(z-zi); let r = 0;
  for(let a=0;a<2;a++) for(let b=0;b<2;b++) for(let c=0;c<2;c++) r += hsh(xi+a,yi+b,zi+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w); return r; }
function sheet(quads, S, mat, lift, cls){ if(!quads.length) return; const pos = [], uv = [], idx = [];
  quads.forEach(q => { const b = pos.length/3, C = S.pt(...q[0]).add(S.pt(...q[2])).multiplyScalar(0.5); let nn = null; q.forEach(([a,c]) => { const N = S.nrm(a,c); nn = nn||N; const p = S.pt(a,c).addScaledVector(N,lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3); });
    for(let i=1;i<q.length-1;i++) idx.push(b,b+i,b+i+1); const A = V3(...pos.slice(b*3,b*3+3)), E = V3(...pos.slice(b*3+3,b*3+6)), F = V3(...pos.slice(b*3+6,b*3+9)); if(E.sub(A).cross(F.sub(A)).dot(nn) < 0) for(let i=0;i<q.length-2;i++){ const k = idx.length-3*(q.length-2)+i*3, t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; } });
  // smooth normals straight from the skin
  const g = geom(pos,uv,idx), n = g.attributes.normal; let i = 0; quads.forEach(q => q.forEach(([a,c]) => { const N = S.nrm(a,c); if(N.lengthSq() > 0.5) n.setXYZ(i,N.x,N.y,N.z); i++; })); const m = add(g, mat); m.name = 'camo'; m.castShadow = false; return m; }
// square-celled digital pattern; cls(s,b) gives -1 or an index into mats
function pixels(S, s0, s1, b0, b1, cs, cb, map, cls, mats, nb=2){ const Q = mats.map(() => []);
  for(let j=Math.floor(b0/cb);j*cb<b1;j++){ const ba = Math.max(b0,j*cb), bb = Math.min(b1,(j+1)*cb); if(bb-ba < 0.004) continue; let run = null;
    const flush = () => { if(!run) return; const n = Math.max(1,Math.ceil((run.b-run.a)/0.5)); for(let i=0;i<n;i++) for(let k=0;k<nb;k++){ const a = lerp(run.a,run.b,i/n), b = lerp(run.a,run.b,(i+1)/n), u = lerp(ba,bb,k/nb), v = lerp(ba,bb,(k+1)/nb), q = [map(a,u),map(b,u),map(b,v),map(a,v)]; if(q[1][0]-q[0][0] > 1e-3 || q[2][0]-q[3][0] > 1e-3) Q[run.c].push(q); } run = null; };
    for(let i=Math.floor(s0/cs);i*cs<s1;i++){ const a = Math.max(s0,i*cs), b = Math.min(s1,(i+1)*cs), c = cls(i,j); if(run && run.c === c) run.b = b; else { flush(); if(c >= 0) run = {a,b,c}; } } flush(); }
  Q.forEach((q,i) => sheet(q, S, mats[i], 0.0045)); }
// hard-edged colour areas: field(s,b) above level[i] is painted mats[i]
function areas(S, s0, s1, ds, b0, b1, db, map, fields, mats){ const ns = Math.ceil((s1-s0)/ds), nb = Math.ceil((b1-b0)/db);
  fields.forEach((f,k) => { const Q = [], g = Array.from({length:ns+1},(_,i) => Array.from({length:nb+1},(_,j) => { const s = lerp(s0,s1,i/ns), b = lerp(b0,b1,j/nb); return [s,b,f(s,b)]; }));
    for(let i=0;i<ns;i++) for(let j=0;j<nb;j++){ const c = [g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]], q = []; c.forEach((p,n) => { const o = c[(n+1)%4]; if(p[2] > 0) q.push(p); if((p[2] > 0) !== (o[2] > 0)){ const t = p[2]/(p[2]-o[2]); q.push([lerp(p[0],o[0],t),lerp(p[1],o[1],t)]); } });
      if(q.length > 2){ const m = q.map(p => map(p[0],p[1])); if(Math.max(...m.map(p => p[0]))-Math.min(...m.map(p => p[0])) > 1e-3) Q.push(m); } }
    sheet(Q, S, mats[k], 0.0035+0.0015*k); }); }
const onWing = W => (s,b) => [Math.max(0.004, Math.min(0.994, W.f(s,b))), b];
const SEG = {0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 1:[[0.2,1.6],[0.6,2],[0.6,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- stores ----------------
const mslM = () => M(0xa9acab, {flatShading:false, roughness:0.55}), mslD = () => M(0x6f7475, {flatShading:false, roughness:0.6});
const MW = mslM(), MD = mslD(), pylM = paint(SKIND, {flatShading:false, roughness:0.66});
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
function finSet(x, y, z, n, a0, r, pts, th, mat){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); for(let i=0;i<n;i++){ const a = a0+2*PI*i/n, g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); g.translate(0,r,-th/2); g.rotateX(a); add(g, mat, x, y, z); } }
// R-77: 3.71 m long, 0.20 m body, lattice tail fins. x = nose tip
function r77(x, y, z){ alongX(lathe([[0.075,-3.7],[0.075,-3.66],[0.1,-3.6],[0.1,-0.62],[0.098,-0.6],[0.088,-0.36],[0.064,-0.17],[0.03,-0.05],[0,0]],16), MW, x, y, z);
  alongX(lathe([[0.101,-0.66],[0.101,-0.61],[0.0893,-0.37],[0.0655,-0.175],[0.031,-0.05],[0,0.002]],16), MD, x, y, z); [-1.25,-2.35,-3.3].forEach(d => alongX(cyl(0.102,0.102,0.03,16), MD, x+d, y, z)); alongX(cyl(0.055,0.055,0.03,12), darkM, x-3.7, y, z);
  finSet(x-2.35, y, z, 4, PI/4, 0.09, [[0.42,0],[0.28,0.12],[-0.28,0.12],[-0.36,0]], 0.012, MW);
  for(let i=0;i<4;i++){ const a = PI/4+i*PI/2, bar = (y0,z0,l,ang) => { const g = new THREE.BoxGeometry(0.05,l,0.008); g.rotateX(ang); g.translate(0,y0,z0); g.rotateX(a); add(g, MD, x-3.45, y, z); };
    bar(0.25,-0.1,0.26,0); bar(0.25,0.1,0.26,0); bar(0.12,0,0.2,PI/2); bar(0.38,0,0.2,PI/2); [-0.065,0,0.065].forEach(o => { bar(0.25+o,0,0.28,0.82); bar(0.25-o,0,0.28,-0.82); }); } }
// R-73: 2.93 m long, 0.17 m body
function r73(x, y, z){ alongX(lathe([[0.06,-2.93],[0.085,-2.86],[0.085,-0.34],[0.075,-0.16],[0.05,-0.05],[0,0]],16), MW, x, y, z); alongX(lathe([[0.0755,-0.165],[0.0505,-0.05],[0,0.002]],14), darkM, x, y, z); [-0.42,-0.8,-1.5,-2.2].forEach(d => alongX(cyl(0.087,0.087,0.025,16), MD, x+d, y, z)); alongX(cyl(0.05,0.05,0.03,12), darkM, x-2.93, y, z);
  finSet(x-0.42, y, z, 4, PI/4, 0.08, [[0.05,0],[0.02,0.08],[-0.05,0.08],[-0.05,0]], 0.01, MD); finSet(x-0.62, y, z, 4, PI/4, 0.08, [[0.13,0],[-0.02,0.17],[-0.12,0.17],[-0.12,0]], 0.012, MW); finSet(x-2.58, y, z, 4, PI/4, 0.08, [[0.32,0],[0.05,0.17],[-0.28,0.17],[-0.28,0]], 0.012, MW); }
// thin pylon with launch rail: x = middle, yt = skin it hangs from, yb = rail underside
function pylon(x, z, L, yt, yb){ const h = yt-yb, g = new THREE.ExtrudeGeometry(new THREE.Shape([[L*0.42,h+0.06],[L*0.52,h*0.35],[L*0.5,0.07],[-L*0.5,0.07],[-L*0.46,h*0.5],[-L*0.36,h+0.06]].map(p => new THREE.Vector2(p[0],p[1]))), {depth:0.05, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.015, bevelSegments:1}); g.translate(0,0,-0.025); add(g, pylM, x, yb, z);
  add(box(L*1.25,0.075,0.09,0.02), MD, x, yb+0.0375, z); [0.35,-0.05,-0.42].forEach(k => add(box(0.05,0.06,0.05,0), steel, x+k*L, yb-0.01, z)); }

// paint: grey-blue pixel scheme over a paler underside
const camoA = paint(0x425060, {flatShading:false, roughness:0.64}), camoB = paint(0x323f4e, {flatShading:false, roughness:0.64}), under = paint(0x69757f, {flatShading:false, roughness:0.62});
const CEL = 0.21, blot = (i,j) => { const s = i*CEL, b = j*CEL, n = 0.62*noise(s/2.3+11, b/1.9+3, 7.5)+0.38*noise(s/0.8+5, b/0.8+19, 2.5), e = hsh(i,j,5)*0.05; return n+e > 0.62 ? 1 : n+e > 0.51 ? 0 : -1; };
// ================= BODY =================
const LIP = 7.1, JOIN = 9.7, END = 17.9;
const B = {
  WA: pchip([[0,0.004],[0.12,0.075],[0.45,0.18],[1.2,0.35],[2.2,0.54],[3.2,0.68],[4.2,0.78],[5.4,0.86],[7,0.92],[8.6,0.95],[10,0.94],[12,0.88],[14,0.76],[16,0.6],[18,0.5]]),
  yc: pchip([[0,1.93],[0.5,1.95],[1.2,1.99],[2.2,2.06],[3.2,2.12],[4.2,2.17],[5.4,2.21],[7,2.25],[14,2.25],[18,2.1]]),
  HA: pchip([[0,0.004],[0.12,0.06],[0.45,0.13],[1.2,0.25],[2.2,0.38],[3.2,0.48],[4.2,0.54],[6,0.58],[7.4,0.66],[8.6,0.64],[10.5,0.5],[13,0.36],[15,0.27],[18,0.12]]),
  k: pchip([[0,0.75],[3,0.85],[6,0.9],[8,1.1],[10,1.3],[18,1.2]]),
  fb: pchip([[0,1.926],[0.12,1.86],[0.45,1.77],[1.2,1.64],[2.2,1.51],[3.2,1.42],[4.2,1.36],[5.4,1.32],[7,1.31],[8.4,1.34],[9.7,1.42]]), fe: () => 1.75, fn: () => 1.9,
  yp: pchip([[7,2.2],[8.2,2.25],[9.4,2.29],[14,2.28],[16.5,2.2],[17.9,2.0]]), roll: 0.07,
  W: pchip([[7,2.17],[8.5,2.24],[10.5,2.34],[13,2.46],[15.5,2.5],[16.8,2.4],[17.9,2.2]]),
  zn: pchip([[7,1.6],[12,1.6],[17,1.55],[19,1.55]]), yn: s => 1.82, hn: pchip([[7,0.36],[9,0.43],[11,0.56],[13,0.61],[17,0.59],[18,0.585]]), wn: pchip([[7,0.6],[12,0.66],[17,0.59],[18,0.585]]),
  zo: pchip([[7,2.13],[9,2.17],[13,2.2],[16,2.15],[17.9,2.135]]), zi: pchip([[7,1.1],[10,1.04],[14,1.0],[17,0.965],[17.9,0.965]]),
  yb: pchip([[7,1.12],[8.5,1.08],[13,1.08],[16,1.17],[17.9,1.235]]), yt: pchip([[7,1.32],[9.2,1.27],[14.2,1.27],[15.4,1.5],[17.9,1.86]]), ed: 0.12, r: pchip([[7,0.12],[9,0.2],[12,0.3],[15,0.46],[17,0.585],[17.9,0.585]]), rt: 0.14 };
const fore = skinSet(B.WA, foreLow, null, 13, 16);
const body = skinSet(B.W, bodyLow, (s,z,y) => { const d = cl01(1-(s-LIP)/3.2); return d*(0.35*cl01((Math.abs(z)-1.1)/1.0) + 0.85*cl01((2.2-y)/1.1)); }, 26, 38);
const part = (H, st, o={}) => { add(loft(st.map(s => H.up(s)), {closed:false}), o.top||skin).name = o.name; add(loft(st.map(s => H.dn(s)), {closed:false}), o.low||under).name = o.name; };
part(fore, [0,0.03,0.08,0.16,0.28,0.45,0.7,1,1.35,1.7,2.05], {top:skinL, low:skinL, name:'radome'});
part(fore, stations(2.05,JOIN,0.2), {name:'forebody'}); part(body, stations(LIP,JOIN-0.012,0.2).concat(stations(JOIN,END,0.2)), {name:'body'});
bulkhead(body.ring(END), burnt, false);
add(loft([body.ring(LIP), body.ring(LIP,0.04)]), skinL).name = 'lip';
add(loft([body.ring(LIP,0.04), body.ring(7.45,0.06), body.ring(7.8,0.08)], {inward:true}), ductM);
add(loft([body.ring(7.8,0.08), body.ring(8.5,0.1), body.ring(9.4,0.12)], {inward:true}), darkM); bulkhead(body.ring(9.4,0.12), darkM, true);
// inner duct walls, standing clear of the forebody, with the movable ramp in front of the dark duct
[1,-1].forEach(sd => { const wall = (s,t,o) => { const y0 = B.yt(s)-0.02, y1 = 2.2, y = lerp(y0,y1,t); return V3(X(s+0.55*(1-t)*cl01(1-(s-LIP)/2.2)), y, sd*(B.zi(s)+0.02+o)); };
  add(loft(stations(LIP-0.1,9.3,0.3).map((s,i) => [wall(s,0,-0.03+(i?0:0.025)),wall(s,1,-0.03+(i?0:0.025)),wall(s,1,0.03-(i?0:0.025)),wall(s,0,0.03-(i?0:0.025))]), {hard:[0,1,2,3], cap0:true}), under).name = 'splitter';
  const rp = [0,1,2,3].map(k => add(box(0.55,0.03,0.96,0), k%2?ductM:steel)); rp.forEach((m,k) => { m.position.set(X(7.75+k*0.5), 2.1-k*0.09, sd*1.62); m.rotation.z = 0.18; }); });
const FU = fore.U, FL = fore.L, BU = body.U, BL = body.L;
// canopy: framed windscreen and a sliding rear part, dark smoked
canopy({ s0:3.55, s1:7.55, w: pchip([[3.55,0.03],[3.95,0.25],[4.6,0.4],[5.4,0.46],[6.3,0.43],[7.1,0.33],[7.55,0.22]]), top: pchip([[3.55,2.6],[4.1,2.86],[4.8,3.12],[5.5,3.25],[6.2,3.24],[6.9,3.1],[7.55,2.9]]), bows:[4.75,6.95] });

// ================= WINGS, MOVING LEADING-EDGE ROOTS, FINS, BOOMS =================
const flat = (y,an) => sd => ({O:V3(XN,y,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd)});
const WP = flat(2.235, 0.012), RP = flat(2.225, 0);
const WING = [1,-1].map(sd => lifting({ name:'wing', ...WP(sd), n:14, le:[[1.9,8.35],[2.3,8.85],[6.72,13.78],[7.05,14.5]], te:[[1.9,16.45],[2.4,16.4],[6.9,15.42],[7.05,15.3]], th:[[1.9,0.3],[2.4,0.25],[6.72,0.075],[7.05,0.03]] }));
const LEV = [1,-1].map(sd => lifting({ name:'levcon', ...RP(sd), n:8, le:[[0.74,5.2],[1.02,5.55],[2.22,7.95],[2.34,8.45]], te:[[0.74,8.6],[2.2,8.9],[2.32,8.9]], th:[[0.74,0.13],[1.6,0.12],[2.2,0.1],[2.32,0.05]] }));
const BOOM = [1,-1].map(sd => pod([[13.4,2.2,2.36,0.05,0.05],[14.2,2.22,2.4,0.2,0.17],[15.2,2.2,2.42,0.26,0.24],[17.6,2.14,2.42,0.25,0.25],[19,2.1,2.42,0.2,0.19],[19.75,2.08,2.42,0.05,0.05]], skin, sd, 24));
const cant = 26*PI/180;
const FIN = [1,-1].map(sd => { const Bv = V3(0,Math.cos(cant),Math.sin(cant)*sd), C = V3(0,-Math.sin(cant)*sd,Math.cos(cant)).multiplyScalar(sd), O = V3(XN,2.34,2.42*sd);
  const f = lifting({ name:'fin', O, B:Bv, C, n:9, le:[[0.17,15.0],[2.36,17.2],[2.49,17.5]], te:[[0.17,18.0],[2.36,18.62],[2.49,18.58]], th:[[0.17,0.17],[2.36,0.06],[2.49,0.025]] });
  f.stub = lifting({ name:'finRoot', O, B:Bv, C, n:2, le:[[-0.15,14.5],[0.15,14.85]], te:[[-0.15,18.35],[0.15,18.05]], th:[[-0.15,0.34],[0.15,0.22]], mat:skinD }); return f; });
// flat beaver tail between the engines
const STING = pod([[15.2,2.0,0,0.5,0.3,2.6],[17,1.99,0,0.72,0.3,2.6],[17.9,1.98,0,0.72,0.26,2.5],[18.7,1.98,0,0.55,0.2,2.3],[19.5,1.98,0,0.33,0.13,2.1],[19.95,1.98,0,0.15,0.07],[20.1,1.98,0,0.04,0.03]], skin, 1, 36);
STING.mesh.name = 'tail';

// ================= ALL-MOVING TAILPLANES =================
const STAB = [1,-1].map(sd => { let c; rod(V3(X(18.05),2.08,2.45*sd), V3(X(18.05),2.08,2.7*sd), 0.075, steel, 14);
  pack(() => { c = lifting({ name:'stab', ...flat(2.08,0)(sd), n:9, le:[[2.68,16.35],[4.95,18.62],[5.12,18.95]], te:[[2.68,19.75],[4.95,19.42],[5.12,19.35]], th:[[2.68,0.15],[4.95,0.05],[5.12,0.02]] });
    [[c.top,0],[c.bot,60]].forEach(([S,off]) => { if(!off) pixels(S, 16.3, 19.8, 2.7, 5.1, CEL, CEL, onWing(c), (i,j) => blot(i,j+off), [camoA,camoB], 1); edgeBand(S, c, 0.16, ramM); line(S, [[0.12,3.4],[0.97,3.4]]); line(S, [[0.12,4.2],[0.97,4.2]]); line(S, [[0.4,2.8],[0.4,4.9]]); line(S, [[0.74,2.8],[0.74,4.9]]); rivets(S, [0.42,2.85],[0.42,4.8], 22); rivets(S, [0.72,2.85],[0.72,4.8], 18); line(S, [[0.1,2.76],[0.98,2.76]]); });
    [3.2,3.9,4.6].forEach(b => wick(c,b,0.13)); }, 'stab', 'stab'); return c; });

// ================= EXHAUSTS =================
[1,-1].forEach(sd => { const y = 1.82, z = 1.55; pod([[16.6,y,z,0.6,0.6],[17.6,y,z,0.59,0.59],[18.3,y,z,0.575,0.575]], skinD, sd, 40).mesh.name = 'nacelleEnd';
  const g = add(lathe([[0.594,-0.02],[0.594,0.1],[0.565,0.3],[0.545,0.3],[0.54,-0.2]],40), burnt, X(18.05), y, z*sd); g.rotation.z = PI/2; nozzle(18.3, 19.6, y, z*sd, 0.55, 0.47); });

// ================= UNDERCARRIAGE =================
tag(() => { [0,1].forEach(i => { const sd = i ? -1 : 1;
  mainGear(11.65, 2.05, 0.5, 0.33, sd, 1.3); door(V3(X(11.4),1.12,1.33*sd), 1.75, 0.46, -sd*0.1, 0); door(V3(X(10.75),1.14,1.98*sd), 0.7, 0.32, sd*0.5, 0); door(V3(X(4.75),1.4,0.3*sd), 1.5, 0.42, sd*0.14, 0); });
  noseGear(5.1, 0.31, 0.17, true, 1.42, 0.8); const g = add(box(0.3,0.025,0.5,0), whiteD, X(5.45), 0.42, 0); g.rotation.z = -1.0; rod(V3(X(5.12),0.5,0), V3(X(5.4),0.46,0), 0.022, steel, 8); }, 'gear');
[0,1].forEach(i => { well(BL[i], 10.6, 0.4, 12.5, 0.52, 5); well(FL[i], 4.0, 0.76, 5.6, 1, 6); });

// ================= PAINT SCHEME AND SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, fu = FU[i], fl = FL[i], bu = BU[i], bl = BL[i], W = WING[i], id = (s,b) => [s,b], C2 = [camoA,camoB];
  pixels(fu, 2.3, 9.6, 0.005, 0.94, CEL, CEL, (s,b) => [s, Math.min(b, B.WA(s)*0.985)], (i,j) => blot(i,j*sd+(sd<0?-1:0)), C2);
  pixels(bu, 7.6, 17.75, 0.005, 2.5, CEL, CEL, (s,b) => [s, Math.min(b, B.W(s)*0.985)], (i,j) => blot(i,j*sd+(sd<0?-1:0)), C2);
  pixels(W.top, 8.6, 16.4, 2.3, 7.04, CEL, CEL, onWing(W), (i,j) => blot(i,j*sd+(sd<0?-1:0)), C2);
  pixels(fl, 2.3, 7.4, 0.01, 0.34, CEL, 0.085, id, (i,j) => blot(i,j+90*sd), C2); pixels(bl, 8.0, 17.6, 0.02, 0.3, CEL, 0.047, id, (i,j) => blot(i,j+140*sd), C2);
  const Fn = FIN[i]; [Fn.top,Fn.bot].forEach((S,n) => pixels(S, 15, 18.65, 0.18, 2.47, CEL, CEL, onWing(Fn), (i,j) => blot(i+n*40,j+200*sd), C2, 1));
  // forebody joints and panels
  line(fu, [[2.05,0],[2.05,0.5]], gapM, 0.014); line(fl, [[2.05,0.01],[2.05,1]], gapM, 0.014); line(fl, [[0.12,0.02],[6.9,0.02]], seamM, 0.013);
  saw(fu, [3.2,0.02],[3.2,0.64],[0.12,0],4); line(fu, [[3.3,0.52],[7,0.66]]); rivets(fu, [3.4,0.57],[6.9,0.71], 36); panel(fu, 2.35,0.12,3.0,0.34, skinD); line(fu, [[7.7,0.25],[9.6,0.32]]); saw(fu, [8.3,0.02],[8.3,0.8],[0.12,0],4);
  panel(fl, 2.4,0.3,3.5,0.55, skinL); panel(fl, 3.6,0.36,5.0,0.62, skinD); panel(fl, 5.2,0.36,6.4,0.62); rivets(fl, [2.45,0.33],[3.45,0.33], 12); rivets(fl, [3.65,0.39],[4.95,0.39], 16); rivets(fl, [5.25,0.39],[6.35,0.39], 14); saw(fl, [6.6,0.04],[6.6,0.6],[0.11,0],4);
  // moving leading-edge root: hinge gap, edge band
  const L = LEV[i]; [L.top,L.bot].forEach(S => { edgeBand(S, L, 0.13, ramM, 0.9, 2.2); line(S, stations(1.0,2.2,0.15).map(b => [L.f(lerp(7.8,8.25,(b-1)/1.2),b),b]), gapM, 0.018); line(S, [[L.f(6.1,1.03),1.03],[L.f(7.8,1.03),1.03]], gapM, 0.016); }); 
  // inlet band, duct side and access panels
  line(bl, [[7.3,0.02],[7.3,0.5],[7.3,0.84]], seamM, 0.015); saw(bl, [8.4,0.02],[8.4,0.4],[0.12,0],3); line(bl, [[8.6,0.3],[16.8,0.3]]);
  panel(bl, 9.0,0.22,10.6,0.34, ramM); panel(bl, 10.8,0.22,12.6,0.34); panel(bl, 13.0,0.22,14.4,0.34, skinL); panel(bl, 14.6,0.13,16.0,0.28); rivets(bl, [9.05,0.235],[14.35,0.235], 56); rivets(bl, [14.65,0.145],[15.95,0.145], 16); [10.7,12.8,14.5,16.2,17.2].forEach(s => line(bl, [[s,0.02],[s,0.84]]));
  panel(bl, 13.0,0.36,14.3,0.56, skinD); panel(bl, 14.7,0.36,16.0,0.56, skinD); rivets(bl, [13.05,0.38],[15.95,0.38], 34); rivets(bl, [13.05,0.54],[15.95,0.54], 34); vent(bl, 16.7, 0.46, 0.34, 0.2, 5);
  // belly between the nacelles: two weapon bays in tandem with toothed ends
  [[7.9,11.0],[11.35,14.2]].forEach(([a,b]) => { patch(bl, rectQ(a,0.875,b,1), ramM, 0.008, 14, 4); line(bl, [[a,0.875],[b,0.875]], gapM, 0.02); line(bl, [[a,0.999],[b,0.999]], gapM, 0.02); saw(bl, [a,0.875],[a,1],[0.13,0],3,gapM,0.02); saw(bl, [b,0.875],[b,1],[-0.13,0],3,gapM,0.02); rivets(bl, [a+0.2,0.9],[b-0.2,0.9], 30); [0.2,0.5,0.8].forEach(k => stick(box(0.2,0.02,0.06,0), skinD, bl, lerp(a,b,k), 0.87, 0.008)); });
  // side weapon bay fairing under the wing root
  { const p = pod([[8.75,1.98,2.5,0.03,0.03],[9.3,1.93,2.46,0.17,0.17,2.4],[10.6,1.92,2.44,0.22,0.2,2.6],[12.3,1.95,2.46,0.2,0.17,2.4],[13.2,2.04,2.5,0.05,0.05]], under, sd, 20); p.mesh.name = 'sideBay'; [9.6,11.9].forEach(s => line(p, stations(0.9,3.6,0.45).map(a => [s,a]), gapM)); line(p, [[9.6,2.4],[11.9,2.4]], gapM); }
  // upper deck
  [9.7,11.6,13.6,15.4,16.8].forEach(s => line(bu, [[s,0.02],[s,Math.min(2.3,B.W(s)-0.1)]])); line(bu, [[8.6,0.98],[13.5,0.92],[17.4,0.8]]); saw(bu, [10.6,1.02],[10.6,2.2],[0.12,0],5); rivets(bu, [9.9,1.02],[13.4,0.97], 44); rivets(bu, [13.7,0.95],[17.2,0.85], 40); line(bu, [[9.7,0.42],[17.0,0.4]]); rivets(bu, [9.8,0.47],[16.9,0.45], 60);
  [[11.8,13.4],[13.8,15.2],[15.6,16.6]].forEach(([a,b],n) => { panel(bu, a,1.12,b,2.0, n===1 ? skinL : null); rivets(bu, [a+0.05,1.17],[b-0.05,1.17], 18); rivets(bu, [a+0.05,1.95],[b-0.05,1.95], 18); rivets(bu, [a+0.05,1.2],[a+0.05,1.9], 11); });
  vent(bu, 15.0, 0.62, 0.5, 0.28, 7); vent(bu, 13.2, 1.55, 0.42, 0.26, 6); vent(bu, 10.2, 1.5, 0.4, 0.3, 6); panel(bu, 9.0,1.25,9.45,1.85, skinD); line(bu, [[9.22,1.25],[9.22,1.85]]); [16.95,17.1].forEach((s,n) => stick(new THREE.SphereGeometry(1,12,8), n?darkM:skinD, bu, s, 1.55, n?0.03:0.02, V3(1,0,0)).scale.set(n?0.05:0.24,0.06,0.09));
  // wing: edge band, leading flap, ailerons and flaperons, ribs, spars
  const f = W.f, T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b);
  [T,Bt].forEach(S => { edgeBand(S, W, 0.17, ramM, 2.35, 6.9); line(S, stations(2.5,6.75,0.5).map(b => [0.52/ch(b)+0.02,b]), gapM, 0.02); line(S, stations(2.6,6.3,0.5).map(b => [1-lerp(1.15,0.6,(b-2.6)/3.7)/ch(b),b]), gapM, 0.024);
    [[2.6,1.15],[4.45,0.875],[6.3,0.6]].forEach(([b,w]) => line(S, [[1-w/ch(b),b],[0.995,b]], gapM, 0.022));
    [11.4,12.8,14.0].forEach((s,n) => { const e = [3.9,5.1,6.0][n]; line(S, stations(2.4,e,0.6).map(b => [f(s,b),b])); rivets(S, [f(s+0.06,2.45),2.45],[f(s+0.06,e),e], 26); });
    [3.1,3.9,4.7,5.5].forEach(b => { line(S, [[0.14,b],[0.8,b]]); rivets(S, [0.16,b+0.045],[0.78,b+0.045], 22); }); line(S, [[0.02,6.45],[0.98,6.45]]); });
  patch(T, [[f(11.5,3.15),3.15],[f(12.7,3.15),3.15],[f(12.7,3.85),3.85],[f(11.5,3.85),3.85]], skinL); patch(T, [[f(12.9,4.75),4.75],[f(13.9,4.75),4.75],[f(13.9,5.45),5.45],[f(12.9,5.45),5.45]], skinD);
  [3.4,5.3].forEach(b => { const m = stick(new THREE.SphereGeometry(1,16,10), under, Bt, 0.85, b, 0.01, V3(-1,0,0)); m.scale.set(0.6,0.075,0.075); }); [3.4,4.4,5.4,6.2,6.8].forEach(b => wick(W,b)); { const p = W.pt(0.1,7.0,0), n = add(new THREE.SphereGeometry(0.045,12,8), sd>0?grnL:redL, p.x,p.y,p.z); n.scale.set(2.2,0.6,0.7); }
  // fins and booms
  [Fn.top,Fn.bot].forEach(S => { edgeBand(S, Fn, 0.15, ramM); line(S, [[0.36,0.25],[0.36,2.3]]); line(S, [[0.72,0.25],[0.72,2.3]]); [0.62,1.2,2.2].forEach(b => line(S, [[0.1,b],[0.97,b]])); rivets(S, [0.38,0.3],[0.38,2.2], 26); rivets(S, [0.7,0.3],[0.7,2.2], 24); rivets(S, [0.12,0.66],[0.95,0.66], 22); band(S, 1.72, 0.28); line(S, [[0.3,2.05],[0.62,2.05]], slime, 0.04, 0.012); }); [0.8,1.4,2.0,2.35].forEach(b => wick(Fn,b,0.14)); { const p = Fn.pt(0.97,2.44,0); add(new THREE.SphereGeometry(0.03,10,6), lamp, p.x,p.y,p.z); }
  { const p = Fn.stub.pt(0.02,0.02,0); const h = add(new THREE.SphereGeometry(1,14,10), skinD, p.x-0.2,p.y+0.03,p.z); h.scale.set(0.34,0.1,0.13); const o = add(cyl(0.07,0.07,0.02,14), darkM, p.x+0.09,p.y+0.04,p.z); o.rotation.z = PI/2; }
  [15.4,16.6,17.8,18.8].forEach(s => line(BOOM[i], stations(0.2,2.9,0.45).map(a => [s,a]))); line(BOOM[i], [[15,1.9],[19.2,1.9]]); rivets(BOOM[i], [15.5,1.75],[18.7,1.75], 34);
  // sensors, probes, lights
  sensor(fl, 2.75, 0.2, 0.05); sensor(fu, 2.9, 0.42, 0.04); sensor(bu, 9.35, 1.05, 0.045); patch(fl, rectQ(5.3,0.1,6.3,0.3), skinL); loop(fl, rectQ(5.3,0.1,6.3,0.3));
  { const p = fl.pt(1.65,0.12), n = fl.nrm(1.65,0.12), q = p.clone().addScaledVector(n,0.07); rod(p,q,0.014,steel,8); rod(q,q.clone().add(V3(0.42,0,0)),0.011,chrome,8,0.006); stick(cyl(0.02,0.03,0.05,10), steel, fl, 2.3, 0.32, 0.02); }
  line(fl, [[2.55,0.16],[3.15,0.16]], slime, 0.04, 0.012); stick(box(0.2,0.01,0.07,0), darkM, fl, 6.45, 0.45, 0.01);
  // one slim team stripe per side, nose to duct, and small wingtip panels
  line(fl, [[2.9,0.075],[7.15,0.075]], team, 0.085, 0.0145, 0.15); line(bl, [[7.95,0.2],[14.4,0.2]], team, 0.085, 0.0145, 0.15); band(T, 6.62, 0.26);
  number(fl, '52', sd > 0 ? 4.55 : 3.95, 0.33, sd > 0 ? -0.17 : 0.17, -0.055, whiteD, 0.032);
});
line(BU[0], [[9.75,0],[17,0]]); line(FU[0], [[0.6,0],[3.4,0]]); line(FL[0], [[1.2,1],[3.9,1]]); blade(BU[0], 10.9, 0, 0.17); blade(BU[0], 12.6, 0, 0.14); blade(FL[0], 6.4, 1, 0.14); blade(FL[0], 3.2, 1, 0.12);
stick(new THREE.SphereGeometry(0.06,14,8), redL, BU[0], 11.7, 0, 0.0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.05,14,8), redL, BL[0], 14.5, 0.99, 0.0).scale.y = 0.6;
line(STING, stations(-1.3,1.3,0.26).map(a => [18.6,a])); line(STING, [[17.9,0.6],[19.5,0.6]]); line(STING, [[17.9,-0.6],[19.5,-0.6]]);
// optical sights: ball ahead of the windscreen (right of centre), turret behind the cockpit
[[FU[0],3.25,0.2,0.11],[BU[0],9.9,0.0,0.07]].forEach(([S,s,b,r]) => { stick(cyl(r*1.15,r*1.45,r*0.5,20), skinD, S, s, b, r*0.15); stick(new THREE.SphereGeometry(r,18,12), glassD, S, s, b, r*0.6); });
}});
