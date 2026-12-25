// Su-24MK: 24.5 m long over the nose probe, 15.7 m span with the wings at 35 degrees, 6.2 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the radome tip.
// NOZZLE EXIT CENTRES (x, y, z): (-11.75, 2.28, +0.76 / -0.76)   exit radius 0.47
// TAILPLANE HINGE ('stab'): spanwise axis (parallel to z) through x -9.50, y 2.30, starting at z = +1.50 / -1.50
// WEAPON POINTS: glove missile noses (0.25, 2.02, +2.62 / -2.62); belly bomb noses (1.95, 0.98, +0.72 / -0.72) and (-0.60, 0.98, +0.72 / -0.72); wing bomb racks (-1.90, 1.90, +4.75 / -4.75) and (-4.10, 1.90, +4.75 / -4.75), three bombs in each cluster
registerVehicle({ id:'ir-su24', name:'Su-24MK', nation:'Iran', role:'Swing-wing strategic bomber', build(K){
const XN = 10.25, X = s => XN - s, PETALS = 16, TOOTH = 0.008;
const SKIN = '#b8996b', SKINL = '#c2a67c', SKIND = '#6d5c44', SEAM = 0x43392b, FAST = 0x645740, GLASS = 0x191f25, PYL = '#a5a9a8';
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

// ---------------- paint ----------------
const smooth = {flatShading:false};
const seamM  = M(SEAM, {flatShading:false, roughness:0.85});
const gapM   = M(0x24272a, {flatShading:false, roughness:0.9});
const fastM  = M(FAST, smooth);
const skin   = paint(SKIN, {flatShading:false, roughness:0.62});
const skinL  = paint(SKINL, {flatShading:false, roughness:0.62});
const skinD  = paint(SKIND, {flatShading:false, roughness:0.66});
const glassM = M(GLASS, {flatShading:false, roughness:0.16, metalness:0.45});
const glassD = M(0x18222a, {flatShading:false, roughness:0.15, metalness:0.4});
const frameM = paint(SKIND, {flatShading:false});
const white  = M(0xb9bcbc, {flatShading:false, roughness:0.5}), whiteD = M(0x8d9192, {flatShading:false, roughness:0.55});
const chrome = M(0xc9cccd, {flatShading:false, roughness:0.22, metalness:0.7});
const steel  = M(0x55595c, {flatShading:false, roughness:0.5, metalness:0.4});
const tyreM  = M(0x1d1d1d, {flatShading:false, roughness:0.92}), grooveM = M(0x0d0d0d, smooth);
const darkM  = M(0x15171a, {flatShading:false, roughness:0.95}), ductM = M(0x3b4045, {flatShading:false, roughness:0.85});
const bayM   = M(0x767b74, {flatShading:false, roughness:0.8});
const nozM   = M(0x5b5a58, {flatShading:false, roughness:0.45, metalness:0.55}), nozL = M(0x706e6b, {flatShading:false, roughness:0.4, metalness:0.55}), nozD = M(0x221f1c, {flatShading:false, roughness:0.85}), burnt = M(0x383736, {flatShading:false, roughness:0.7, metalness:0.3});
const redL = M(0xa8281e, {flatShading:false, roughness:0.35}), grnL = M(0x1f7a3c, {flatShading:false, roughness:0.35}), slime = M(0xa9ad8a, smooth);

const stations = (a,b,st) => { const n = Math.max(1,Math.round((b-a)/st)); return Array.from({length:n+1}, (_,i) => a+(b-a)*i/n); };

// ---------------- lifting surfaces: piecewise plan view, thin rounded aerofoil ----------------
const tL = [0,0.006,0.02,0.05,0.1,0.18,0.28,0.4,0.52,0.64,0.76,0.88,1], foil = t => Math.min(1, 2.6*Math.sqrt(Math.max(t,0))*(1-t)) + 0.05*t;
// o.O origin, B span direction, C thickness direction; le/te/th lists over span b; t0/t1 = chord fractions where the solid starts and stops (cut-outs, elevons)
function lifting(o){
  const le = plin(o.le), te = plin(o.te), T = plin(o.th), B = o.B.clone().normalize(), C = o.C.clone().normalize(), b0 = o.b0===undefined ? o.le[0][0] : o.b0, b1 = o.b1===undefined ? o.le[o.le.length-1][0] : o.b1, t0 = o.t0||(() => 0), t1 = o.t1||(() => 1);
  const pt = (t,b,k) => { const p = o.O.clone().addScaledVector(B,b).addScaledVector(C, k*T(b)*0.5*foil(t)); p.x -= lerp(le(b),te(b),t); return p; };
  const bs = new Set(o.le.concat(o.te,o.th,(o.cuts||[]).map(b => [b])).map(p => p[0]).filter(b => b>=b0 && b<=b1)); for(let i=0;i<=(o.n||10);i++) bs.add(lerp(b0,b1,i/(o.n||10)));
  const list = [...bs].sort((a,b) => a-b).filter((b,i,a) => i===0 || b-a[i-1] > 0.004), blunt = !!o.t0;
  const rings = list.map(b => { const tt = tL.map(t => lerp(t0(b),t1(b),t)), r = tt.map(t => pt(t,b,1)); for(let i=tL.length-1;i>=(blunt?0:1);i--) r.push(pt(tt[i],b,-1)); return r; });
  const n = tL.length, mesh = add(loft(rings, {hard:blunt?[0,n-1,n,2*n-1]:[n-1,n], cap0:true, cap1:true}), o.mat||skin); mesh.name = o.name||'surface';
  return {mesh, pt, le, te, b0, b1, top: surface((t,b) => pt(t,b,1), () => C), bot: surface((t,b) => pt(t,b,-1), () => C.clone().negate()), f: (s,b) => (s-le(b))/(te(b)-le(b))};
}
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }

// ---------------- exhaust nozzle: overlapping petals with serrated lips, axis along x ----------------
function nozzle(s0, s1, y, z, r0, r1){
  const n = PETALS, seg = n*4, L = s1-s0, rr = t => r0 + (r1-r0)*Math.pow(t,1.5) + 0.02*Math.sin(t*PI);
  const mk = (f, tooth) => t => Array.from({length:seg}, (_,i) => { const a = 2*PI*i/seg, k = (i%4)/4, tr = Math.abs(k-0.5)*2, r = f(t) + (tooth ? 0.009*(1-tr) : 0), sx = s0 + L*t + (t>0.97 ? -TOOTH*tr : 0); return V3(X(sx), y+r*Math.cos(a), z+r*Math.sin(a)); });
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
  const m = add(g, under, P.x, P.y, P.z); m.rotation.x = tilt; m.name = 'gearDoor';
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

function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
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
// hard-edged colour areas: field(s,b) above level[i] is painted mats[i]
function areas(S, s0, s1, ds, b0, b1, db, map, fields, mats){ const ns = Math.ceil((s1-s0)/ds), nb = Math.ceil((b1-b0)/db);
  fields.forEach((f,k) => { const Q = [], g = Array.from({length:ns+1},(_,i) => Array.from({length:nb+1},(_,j) => { const s = lerp(s0,s1,i/ns), b = lerp(b0,b1,j/nb); return [s,b,f(s,b)]; }));
    for(let i=0;i<ns;i++) for(let j=0;j<nb;j++){ const c = [g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]], q = []; c.forEach((p,n) => { const o = c[(n+1)%4]; if(p[2] > 0) q.push(p); if((p[2] > 0) !== (o[2] > 0)){ const t = p[2]/(p[2]-o[2]); q.push([lerp(p[0],o[0],t),lerp(p[1],o[1],t)]); } });
      if(q.length > 2){ const m = q.map(p => map(p[0],p[1])); if(Math.max(...m.map(p => p[0]))-Math.min(...m.map(p => p[0])) > 1e-3) Q.push(m); } }
    sheet(Q, S, mats[k], 0.0035+0.0015*k); }); }
const onWing = W => (s,b) => [Math.max(0.004, Math.min(0.994, W.f(s,b))), b];
// Persian digits as pen strokes on a 1 x 2 cell, each a list of runs
const FA = {0:[[[0.35,0.95],[0.55,1.15],[0.65,0.85],[0.45,0.75],[0.35,0.95]]], 1:[[[0.2,2],[0.4,1.55],[0.5,0.9],[0.52,0]]], 2:[[[0.05,2],[0.25,1.5],[0.35,0.8],[0.38,0]],[[0.17,1.7],[0.4,1.45],[0.75,1.5],[0.95,2]]], 3:[[[0,2],[0.18,1.5],[0.27,0.8],[0.3,0]],[[0.12,1.7],[0.3,1.5],[0.48,1.6],[0.55,1.95]],[[0.55,1.95],[0.62,1.6],[0.8,1.5],[1,2]]], 7:[[[0,2],[0.3,1.1],[0.5,0],[0.7,1.1],[1,2]]], 8:[[[0,0],[0.3,0.9],[0.5,2],[0.7,0.9],[1,0]]], 9:[[[0.72,1.35],[0.3,1.15],[0.12,1.5],[0.3,1.92],[0.6,1.92],[0.72,1.35],[0.78,0]]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => FA[c].forEach(run => line(S, run.map(([x,y]) => [s+ds*(x+i*1.5), b+db*y]), mat, w, 0.0125, 0.1))); }

// ---------------- stores ----------------
const MW = M(0x9fa3a3, {flatShading:false, roughness:0.55}), MD = M(0x666b6d, {flatShading:false, roughness:0.6}), pylM = paint(PYL, {flatShading:false, roughness:0.66});
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
function finSet(x, y, z, n, a0, r, pts, th, mat){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); for(let i=0;i<n;i++){ const a = a0+2*PI*i/n, g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); g.translate(0,r,-th/2); g.rotateX(a); add(g, mat, x, y, z); } }
// drop tank with fins; x = nose, L long, R radius
function tank(x, y, z, L, R, mat, a0=PI/4, nf=3){ const p = []; for(let i=0;i<=26;i++){ const t = i/26, f = t < 0.32 ? Math.pow(Math.max(0,1-Math.pow(1-t/0.32,2)),0.62) : t > 0.6 ? Math.pow(Math.max(0,1-Math.pow((t-0.6)/0.4,2)),0.7) : 1; p.push([Math.max(0.002,R*f), -L*t]); } p.reverse(); alongX(lathe(p,24), mat, x, y, z).name = 'tank';
  [0.2,0.33,0.6,0.78].forEach(t => { const f = t > 0.6 ? Math.pow(1-Math.pow((t-0.6)/0.4,2),0.7) : t < 0.32 ? Math.pow(1-Math.pow(1-t/0.32,2),0.62) : 1; const m = add(new THREE.TorusGeometry(R*f,0.008,5,28), seamM, x-L*t, y, z); m.rotation.y = PI/2; });
  add(cyl(0.05,0.05,0.02,10), steel, x-L*0.42, y+R, z); if(nf) finSet(x-L*0.9, y, z, nf, a0, R*0.4, [[0.3,0],[0.0,R*0.95],[-0.24,R*0.95],[-0.2,0]], 0.018, mat); }
// thin pylon with launch rail: x = middle, yt = skin it hangs from, yb = rail underside
function pylon(x, z, L, yt, yb, rail=1.25){ const h = yt-yb, g = new THREE.ExtrudeGeometry(new THREE.Shape([[L*0.42,h+0.06],[L*0.52,h*0.35],[L*0.5,0.07],[-L*0.5,0.07],[-L*0.46,h*0.5],[-L*0.36,h+0.06]].map(p => new THREE.Vector2(p[0],p[1]))), {depth:0.05, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.015, bevelSegments:1}); g.translate(0,0,-0.025); add(g, pylM, x, yb, z);
  add(box(L*rail,0.075,0.09,0.02), MD, x, yb+0.0375, z); [0.35,-0.05,-0.42].forEach(k => add(box(0.05,0.06,0.05,0), steel, x+k*L, yb-0.01, z)); [0.25,-0.25].forEach(k => add(box(0.012,h*0.6,0.106,0), seamM, x+k*L, yb+h*0.5, z)); }

// ================= BLENDED HULL =================
// Each cross-section is the smooth union of superellipses (fuselage, one intake duct per side, wing-root deck), read out as radius over angle:
// a = 0 is the top, +PI/2 the right side, PI the keel, negative angles the left side. C(s), I(s), D(s) return {z,y,w,ht,hb,n} or null.
function edist(p, z, y){ const dz = Math.abs(Math.abs(z)-p.z-(p.sh||0)*(y-p.y)), dy = y-p.y, h = dy > 0 ? p.ht : p.hb, ay = Math.abs(dy), n = p.n, u = Math.pow(dz/p.w,n)+Math.pow(ay/h,n); if(u < 1e-6) return -Math.min(p.w,h);
  const F = Math.pow(u,1/n), gz = Math.pow(dz/p.w,n-1)/p.w, gy = Math.pow(ay/h,n-1)/h; return (F-1)/(Math.pow(F,1-n)*Math.hypot(gz,gy)); }
const smin = (a,b,k) => { const h = Math.max(k-Math.abs(a-b),0)/k; return Math.min(a,b)-h*h*k/4; };
// radius table with smooth (cubic) read-out; section(s) -> list of [shape, blend width]
function radii(s0, s1, ds, yc, section){
  const ns = Math.ceil((s1-s0)/ds), na = 120, G = [];
  for(let i=0;i<=ns;i++){ const s = lerp(s0,s1,i/ns), P = section(s), y0 = yc(s), row = new Float64Array(na+1);
    for(let j=0;j<=na;j++){ const a = PI*j/na, sa = Math.sin(a), ca = Math.cos(a), f = r => { let d = 9; P.forEach(([p,k],m) => { const e = edist(p, r*sa, y0+r*ca); d = m ? smin(d,e,k) : e; }); return d; };
      let r = 2.7; const e = Math.max(0.0005, 0.02); while(r > 0.002 && f(r) > 0) r -= Math.min(e, r*0.12+0.0005); let lo = r, hi = r+e; for(let k=0;k<14;k++){ const m = (lo+hi)/2; f(m) > 0 ? hi = m : lo = m; } row[j] = lo; } G.push(row); }
  const cr = (a,b,c,d,t) => b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  return (s,a) => { a = Math.abs(a); if(a > PI) a = 2*PI-a; const u = Math.min(ns, Math.max(0,(s-s0)/(s1-s0)*ns)), i = Math.min(ns-1,Math.floor(u)), t = u-i, v = a/PI*na, j = Math.min(na-1,Math.floor(v)), w = v-j;
    const J = k => k < 0 ? -k : k > na ? 2*na-k : k, R = k => { const g = G[Math.max(0,Math.min(ns,k))]; return cr(g[J(j-1)],g[j],g[j+1],g[J(j+2)],w); }; return Math.max(0.001, cr(R(i-1),R(i),R(i+1),R(i+2),t)); };
}
const hullPt = (R, yc, shift) => (s,a,d=0) => { const r = R(s,a)-d, z = r*Math.sin(a), y = yc(s)+r*Math.cos(a); return V3(X(s+(shift?shift(s,a,y):0)), y, z); };
const hullSkin = pt => surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),Math.sin(a)));
// angle list from top to keel, denser near the given angles
function angles(n, peaks){ const W = [0], N = 720; for(let i=0;i<N;i++){ const a = PI*(i+0.5)/N; let w = 1; peaks.forEach(([c,s,k]) => w += k*Math.exp(-(((a-c)/s)**2))); W.push(W[i]+w); } const r = []; let k = 0; for(let i=0;i<=n;i++){ const t = W[N]*i/n; while(k < N-1 && W[k+1] < t) k++; r.push(PI*(k+(t-W[k])/(W[k+1]-W[k]))/N); } return r; }
// skins from a0 to a1 (upper and lower halves painted apart), both sides
function hullPart(pt, st, A, split, name, m0, m1){ const up = A.filter(a => a <= split+1e-6), dn = A.filter(a => a >= split-1e-6); up[up.length-1] = split; dn[0] = split;
  const U = up.slice(1).map(a => -a).reverse().concat(up), D = dn.concat(dn.slice(0,-1).map(a => 2*PI-a).reverse());
  add(loft(st.map(s => U.map(a => pt(s,a))), {closed:false}), m0).name = name; add(loft(st.map(s => D.map(a => pt(s,a > PI ? a-2*PI : a))), {closed:false}), m1).name = name; }
const ringOf = (A,f) => A.concat(A.slice(1,-1).map(a => -a).reverse()).map(f);
// height of the upper skin at distance z from the centre
const skinY = pt => (s,z) => { let lo = 0, hi = PI/2; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z < z ? lo = m : hi = m; } return pt(s,(lo+hi)/2).y; };
// angle on the hull for a given height (side) or distance out (top / bottom)
const angAtY = (pt,s,y,a0=0,a1=PI) => { let lo = a0, hi = a1; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).y > y ? lo = m : hi = m; } return (lo+hi)/2; };
const topA = (pt,s,z) => { let lo = 0, hi = PI/2; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z < z ? lo = m : hi = m; } return (lo+hi)/2; };
const botA = (pt,s,z) => { let lo = PI/2, hi = PI; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z > z ? lo = m : hi = m; } return (lo+hi)/2; };
// ---------------- canopy: tinted bubble standing on the hull ----------------
function canopy(c, topY){
  const pt = (s,q) => { const w = c.w(s), yb = topY(s,w)-0.03, yt = c.top(s), a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)); return V3(X(s), yb+(yt-yb)*Math.pow(sn,c.ex||0.92), w*Math.sign(cs)*Math.pow(Math.abs(cs),c.ex||0.92)); };
  const st = stations(0,1,1/26).map(t => lerp(c.s0,c.s1,Math.pow(t,1.3)));
  add(loft(st.map(s => Array.from({length:29},(_,i) => pt(s,-1+i/14))), {closed:false}), glassM).name = 'canopy';
  const S = surface(pt, (s,q) => V3(0.1,1,1.2*q));
  [1,-1].forEach(k => line(S, stations(c.s0+0.1,c.s1-0.04,0.2).map(s => [s,k*0.94]), frameM, c.sill||0.06, 0.006));
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => [s,q]), m, w, 0.007, 0.1);
  arch(c.s1-0.05, 0.09, frameM); c.bows.forEach(([s,w]) => arch(s, w, frameM)); (c.cord||[]).forEach(s => arch(s, 0.012, gapM));
  return S;
}
// ---------------- paint: "Asia Minor" tan, brown and dark green in wavy patches over pale grey ----------------
const sat = {flatShading:false, roughness:0.68};
const camoA = paint('#644a30', sat), camoB = paint('#4b563c', sat), under = paint('#b7bab8', sat), underD = paint('#8f9392', sat), radomeM = paint('#a99271', {flatShading:false, roughness:0.55}), numM = M('#2b2620', {flatShading:false, roughness:0.8}), blackM = M(0x2a2a2b, {flatShading:false, roughness:0.8}), bareM = M(0x69635c, {flatShading:false, roughness:0.42, metalness:0.55}), bareD = M(0x55504b, {flatShading:false, roughness:0.5, metalness:0.5}), bombM = paint('#565b41', sat);
// bands of brown and green take turns along a slanting line, bent hard by slow noise, so every part shows all three paints
const phase = (s,z) => (s*0.9-z*0.5)/6.6+1.25*(noise(s/3.3+23.4, z/3.1+57.7, 3.3)-0.5)+0.16*(noise(s/1.1+3, z/1.1+19, 8.5)-0.5);
const F1 = (s,z) => Math.cos(2*PI*(phase(s,z)+0.72))-0.40+0.5*(noise(s/2.2+31, z/2.2+5, 2.2)-0.5), F2 = (s,z) => Math.cos(2*PI*(phase(s,z)+0.22))-0.32+0.5*(noise(s/2.2+71, z/2.2+25, 6.2)-0.5);
const TWO = [camoA, camoB], hgt = p => p.z+(2.7-p.y)*0.55*Math.sign(p.z||1);
const camoPod = (S,s0,s1,a0,a1,da=0.2) => areas(S, s0, s1, 0.14, a0, a1, da, (s,a) => [s,a], [F1,F2].map(f => (s,a) => f(s, hgt(S.pt(s,a)))), TWO);
// wing skins are painted on a grid that is dense at the nose and follows the outline exactly
const camoWing = (S,W,b0,b1,sd,o=0,dz=0,cut=null) => { const n = Math.ceil(Math.max(W.te(b0)-W.le(b0), W.te(b1)-W.le(b1))/0.13)+8, T = u => 0.994*Math.pow(Math.max(0,u),1.7); areas(S, 0, 1, 1/n, b0, b1, b1-b0 < 2 ? 0.065 : 0.13, (u,b) => [T(u),b], [F1,F2].map(f => (u,b) => { const s = lerp(W.le(b),W.te(b),T(u)); return f(s+o, (b+dz)*sd)-(cut ? cut(s,b) : 0); }), TWO); };

// ================= BODY: broad flat nose, two seats side by side, box fuselage over two engines =================
const LIP = 8.0, END = 20.9;
const yc = pchip([[0,2.12],[1.5,2.2],[3,2.3],[5,2.4],[8,2.44],[14,2.42],[18,2.4],[20.9,2.36]]);
const cw = pchip([[0,0.004],[0.04,0.07],[0.16,0.17],[0.5,0.42],[1.1,0.67],[1.9,0.87],[2.7,0.98],[3.8,1.06],[5.2,1.11],[8,1.16],[12,1.2],[16,1.22],[19,1.12],[20.9,0.98]]);
const ct = pchip([[0,0.004],[0.04,0.06],[0.16,0.13],[0.5,0.21],[1.1,0.33],[1.9,0.44],[2.7,0.53],[3.8,0.66],[5.2,0.82],[7,0.92],[9,0.94],[14,0.88],[18,0.76],[20.9,0.55]]);
const cb = pchip([[0,0.004],[0.04,0.06],[0.16,0.14],[0.5,0.25],[1.1,0.4],[1.9,0.55],[2.7,0.69],[3.8,0.86],[5.2,1.02],[8,1.07],[14,1.04],[17,0.9],[20.9,0.58]]);
const cn = pchip([[0,2],[1.0,2.3],[3,2.9],[5,3.2],[8,3.8],[14,3.8],[18,3.2],[20.9,2.6]]);
const Iz = pchip([[7.4,1.42],[9,1.38],[12,1.3],[15,1.08],[18,0.84],[20.9,0.76]]), Iw = pchip([[7.4,0.36],[9,0.4],[12,0.46],[15,0.62],[18,0.66],[20.9,0.58]]), Ih = pchip([[7.4,0.76],[9,0.78],[12,0.78],[15,0.74],[18,0.66],[20.9,0.57]]), Iy = pchip([[7.4,2.4],[10,2.4],[14,2.36],[18,2.3],[20.9,2.28]]), In = pchip([[7.4,7],[10,6],[14,4],[18,2.5],[20.9,2.05]]);
const Cs = s => ({z:0, y:yc(s), w:cw(s), ht:ct(s), hb:cb(s), n:cn(s)}), Is = s => ({z:Iz(s), y:Iy(s), w:Iw(s), ht:Ih(s), hb:Ih(s), n:In(s)});
const RC = radii(0, LIP+1.3, 0.06, yc, s => [[Cs(s),0]]), RU = radii(LIP, END, 0.08, yc, s => [[Cs(s),0],[Is(s),lerp(0.03,0.32,cl01((s-LIP)/3))]]);
const FP = hullPt(RC, yc), BP = hullPt(RU, yc), F = hullSkin(FP), Bd = hullSkin(BP), A = angles(72, [[1.0,0.3,3],[2.25,0.35,3]]), SPLIT = 2.02, IS_ = (P,s0) => (s,a) => P(s,a,0.012*cl01((s-s0)/0.1));
const topY = (s,z) => skinY(s < LIP ? FP : BP)(s,z), RAD = 2.45;
hullPart(FP, [0,0.01,0.03,0.07,0.13,0.22,0.36,0.55,0.8,1.1,1.45,1.8,2.15,RAD], A, SPLIT, 'radome', radomeM, radomeM); hullPart(IS_(FP,RAD), stations(RAD,LIP+0.8,0.17), A, SPLIT, 'forebody', skin, under);
hullPart(IS_(BP,LIP), stations(LIP,END,0.18), A, SPLIT, 'body', skin, under); bulkhead(ringOf(A, a => BP(END,a)), burnt, false);
// square side intakes with a splitter plate standing off the fuselage
const SCOOP = [1,-1].map(sd => { const pt = (s,a,d=0) => { const g = 1-0.06*cl01((s-8.6)/0.9), e = 2/In(s), c = Math.cos(a), n = Math.sin(a), y = Iy(s)+((Ih(s)+0.016)*g-d)*Math.sign(c)*Math.pow(Math.abs(c),e); return V3(X(s+0.34*(3.16-y)*cl01((9.5-s)/2)), y, sd*(Iz(s)+((Iw(s)+0.016)*g-d)*Math.sign(n)*Math.pow(Math.abs(n),e))); }, AI = angles(26, [[0.45,0.14,3],[2.69,0.14,3]]), ring = (s,d) => ringOf(AI, a => pt(s,a,d));
  hullPart(pt, stations(7.4,9.6,0.14), AI, 2.05, 'scoop', skin, under); add(loft([ring(7.4,0), ring(7.37,0.014), ring(7.4,0.03)]), underD).name = 'lip'; add(loft([ring(7.4,0.03), ring(7.9,0.045)], {inward:true}), ductM); add(loft([ring(7.9,0.045), ring(8.5,0.05)], {inward:true}), darkM); bulkhead(ring(8.5,0.05), darkM, true);
  pack(() => { add(box(0.7,0.02,0.6,0), ductM, X(7.95), 2.95, sd*1.42).rotation.z = 0.12; [2.05,2.42,2.8].forEach(y => add(box(0.5,0.025,0.66,0), whiteD, X(8.1), y, sd*1.42)); }, 'intakeVanes');
  return surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); });
[1,-1].forEach(sd => { const sh = new THREE.Shape([[X(8.2),1.66],[X(7.5),1.7],[X(6.95),1.85],[X(6.72),2.3],[X(6.72),2.8],[X(6.85),3.08],[X(8.2),3.14]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(sh, {depth:0.026, bevelEnabled:false}); add(g, skinL, 0, 0, sd*1.185-0.013).name = 'splitter'; [1.95,2.35,2.75].forEach(y => add(box(0.9,0.03,0.09,0), skinD, X(7.6), y, sd*1.145)); add(box(0.02,1.3,0.032,0), gapM, X(7.35), 2.4, sd*1.186);
  pack(() => { for(let r=0;r<13;r++) for(let c=0;c<4;c++){ const h = add(cyl(0.013,0.013,0.004,6), gapM, X(6.95+c*0.07), 2.05+r*0.07, sd*1.2); h.rotation.x = PI/2; } }, 'rampHoles'); });

// ================= SIDE-BY-SIDE CANOPY, BROAD SPINE =================
const CAN = canopy({ s0:3.75, s1:6.9, ex:0.62, w: pchip([[3.75,0.3],[3.9,0.5],[4.2,0.68],[4.7,0.83],[5.4,0.9],[6.2,0.89],[6.9,0.84]]), top: pchip([[3.75,3.04],[4.1,3.28],[4.5,3.53],[4.9,3.7],[5.4,3.83],[6.1,3.86],[6.9,3.8]]), bows:[[4.72,0.11],[6.55,0.09]], cord:[], sill:0.1 }, topY);
[[3.8,4.72,0.045],[4.72,6.88,0.13]].forEach(([a,b,w]) => line(CAN, stations(a,b,0.2).map(s => [s,0]), frameM, w, 0.0085)); [1,-1].forEach(k => line(CAN, [[3.82,k*0.62],[4.2,k*0.5],[4.72,k*0.44]], frameM, 0.05, 0.0085));
const SPI = pod([[6.84,3.0,0,0.86,0.84,2.7],[7.1,3.0,0,0.86,0.82,2.7],[8.2,2.98,0,0.84,0.74,2.7],[10,2.94,0,0.76,0.62,2.6],[12.5,2.88,0,0.62,0.54,2.5],[15,2.85,0,0.44,0.48,2.4],[18,2.8,0,0.3,0.4,2.2]], skin, 1, 44); SPI.mesh.name = 'spine';
// tail cone between the engines with the brake parachute box at the foot of the fin
const TC = pod([[18.6,2.5,0,0.42,0.5,2.6],[20.5,2.5,0,0.34,0.46,2.6],[21.6,2.52,0,0.24,0.36,2.4],[22.2,2.54,0,0.14,0.24,2.2]], skin, 1, 28); TC.mesh.name = 'tailCone';
const CH = pod([[19.6,3.2,0,0.1,0.1,2.2],[20.4,3.2,0,0.2,0.2,2.3],[21.9,3.2,0,0.2,0.2,2.3],[22.35,3.2,0,0.17,0.17,2.1]], skin, 1, 26); CH.mesh.name = 'chuteBox'; add(box(1.7,0.5,0.24,0), skin, X(20.8), 2.98, 0); { const m = alongX(lathe([[0.17,0],[0.15,-0.09],[0.09,-0.16],[0,-0.19]].reverse(),20), skinD, X(22.34), 3.2, 0); }

// ================= STEEP GLOVE, WINGS SWUNG HALF FORWARD, SLAB TAILPLANES, TALL FIN =================
const flat = (y,an) => sd => ({O:V3(XN,y,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd)});
const GLOVE = [1,-1].map(sd => lifting({ name:'glove', ...flat(3.02,0.02)(sd), n:12, le:[[1.0,7.7],[1.55,8.3],[2.75,11.1],[3.0,11.75]], te:[[1.0,16.6],[1.9,16.2],[2.75,15.1],[3.0,14.6]], th:[[1.0,0.42],[1.7,0.46],[2.6,0.44],[3.0,0.32]] }));
const WLE = b => 11.2+(b-2.7)*0.70, WTE = b => 14.72+(b-2.7)*0.375;
const WING = [1,-1].map(sd => lifting({ name:'wing', ...flat(3.03,0.045)(sd), n:22, le:[[2.3,WLE(2.3)],[7.45,WLE(7.45)],[7.72,WLE(7.72)+0.12],[7.86,WLE(7.86)+0.55]], te:[[2.3,WTE(2.3)],[7.45,WTE(7.45)],[7.72,WTE(7.72)-0.02],[7.86,WTE(7.86)-0.14]], th:[[2.3,0.2],[2.8,0.33],[3.1,0.34],[7.45,0.13],[7.86,0.05]] }));
const STAB = [1,-1].map(sd => { let c; rod(V3(X(19.75),2.3,1.2*sd), V3(X(19.75),2.3,1.56*sd), 0.13, steel, 16);
  pack(() => { c = lifting({ name:'stab', ...flat(2.36,0.03)(sd), n:10, le:[[1.5,17.7],[3.95,20.95],[4.16,21.25]], te:[[1.5,21.3],[1.85,21.5],[3.95,22.42],[4.16,22.42]], th:[[1.5,0.26],[3,0.15],[4.16,0.045]] });
    patch(c.bot, rectQ(0.004,1.51,0.994,4.15), under, 0.003, 16, 10, 2); camoWing(c.top, c, 1.515, 4.145, 1, 1.9);
    [c.top,c.bot].forEach(S => { [2.05,2.65,3.25,3.75].forEach(b => { line(S, [[0.04,b],[0.97,b]]); rivets(S, [0.08,b+0.04],[0.95,b+0.04], 26, 0.009); }); [0.24,0.5,0.76].forEach(t => { line(S, stations(1.7,3.95,0.4).map(b => [t,b])); rivets(S, [t+0.02,1.75],[t+0.02,3.85], 26, 0.009); }); line(S, [[0.05,1.62],[0.97,1.62]], gapM, 0.022); });
    [2.4,3.1,3.8].forEach(b => wick(c,b,0.12)); }, 'stab', 'stab'); return c; });
const FB = 3.02, FIN = lifting({ name:'fin', O:V3(XN,FB,0), B:V3(0,1,0), C:V3(0,0,1), n:16, le:[[-0.1,12.6],[0.2,14.1],[0.42,15.75],[3.0,19.35],[3.17,19.75]], te:[[-0.1,21.6],[0.42,21.62],[3.0,21.95],[3.17,21.85]], th:[[-0.1,0.44],[0.42,0.32],[3.0,0.13],[3.17,0.06]] });
const VEN = [1,-1].map(sd => lifting({ name:'ventral', O:V3(XN,1.72,1.12*sd), B:V3(0,-Math.cos(0.42),Math.sin(0.42)*sd), C:V3(0,Math.sin(0.42),Math.cos(0.42)*sd), n:5, le:[[-0.1,17.0],[0.72,18.5]], te:[[-0.1,20.3],[0.72,20.15]], th:[[-0.1,0.12],[0.72,0.04]], mat:under }));

// ================= EXHAUSTS =================
[1,-1].forEach(sd => { const g = add(lathe([[0.57,-0.05],[0.6,0.08],[0.59,0.3],[0.56,0.3],[0.53,-0.15]],40), bareD, X(20.95), 2.28, 0.76*sd); g.rotation.z = PI/2; nozzle(21.0, 22.0, 2.28, 0.76*sd, 0.56, 0.47); });

// ================= UNDERCARRIAGE: twin wheels on every leg =================
function twinMain(s, z, sd, yTop){ const x = X(s), R = 0.45, W = 0.27; [1,-1].forEach(k => wheel(x, R, z*sd+k*0.27, W, k, 9)); const ax = add(cyl(0.07,0.07,0.6,14), white, x, R, z*sd); ax.rotation.x = PI/2;
  rod(V3(x,R-0.07,z*sd), V3(x,R+0.5,z*sd), 0.07, chrome, 16); rod(V3(x,R-0.11,z*sd), V3(x,R+0.11,z*sd), 0.1, white, 14); rod(V3(x,R+0.42,z*sd), V3(x-0.05,yTop,z*sd-sd*0.05), 0.11, white, 18).name = 'mainLeg'; rod(V3(x,R+0.4,z*sd), V3(x,R+0.5,z*sd), 0.13, whiteD, 18);
  links(x-0.11, R+0.5, R+0.07, z*sd, -0.2, 0.028); rod(V3(x+0.02,R+0.7,z*sd), V3(x+1.05,yTop+0.02,z*sd-sd*0.1), 0.045, white, 10); rod(V3(x,R+0.66,z*sd), V3(x-0.7,yTop+0.03,z*sd-sd*0.1), 0.038, whiteD, 10); rod(V3(x,R+0.62,z*sd), V3(x-0.05,yTop+0.03,z*sd-sd*0.55), 0.04, white, 10);
  [0.06,-0.06].forEach(k => { rod(V3(x+0.11,yTop,z*sd+k), V3(x+0.11,R+0.5,z*sd+k), 0.009, gapM, 5); rod(V3(x+0.11,R+0.5,z*sd+k), V3(x+0.07,R+0.07,z*sd+k*1.5), 0.009, gapM, 5); }); }
tag(() => { [1,-1].forEach(sd => { twinMain(14.0, 1.6, sd, 1.62); door(V3(X(13.9),1.6,1.95*sd), 1.1, 0.62, sd*0.3, 0); door(V3(X(12.7),1.4,0.42*sd), 1.7, 0.6, -sd*0.06, 0); door(V3(X(5.75),1.42,0.33*sd), 1.5, 0.48, sd*0.14, 0); });
  noseGear(5.5, 0.33, 0.2, true, 1.46, -0.85); const g = add(new THREE.CylinderGeometry(0.4,0.4,0.62,20,1,true,-0.2,1.5), skinD, X(5.5), 0.36, 0); g.rotation.x = PI/2; g.name = 'mudguard'; [1,-1].forEach(k => rod(V3(X(5.5),0.36,k*0.3), V3(X(5.85),0.6,k*0.3), 0.014, steel, 6)); }, 'gear');

// ================= STORES: six-bomb racks, long missiles, heavy belly bombs =================
const mslW = M(0xb9bab4, {flatShading:false, roughness:0.5}), rackM = paint('#8f9392', sat);
// free-fall bomb of any size: L long, R radius, box tail
function fab(x, y, z, L, R, a0=PI/4){ const k = L; alongX(lathe([[0,-1],[0.28,-0.995],[0.36,-0.93],[0.72,-0.74],[1,-0.56],[1,-0.2],[0.92,-0.115],[0.7,-0.05],[0.4,-0.015],[0,0]].map(p => [p[0]*R,p[1]*k]),18), bombM, x, y, z).name = 'bomb'; alongX(cyl(R*0.2,R*0.3,0.07,10), steel, x+0.02, y, z); alongX(cyl(R*0.985,R*0.955,0.035,18), mats.brass, x-0.155*k, y, z); [-0.22,-0.54].forEach(d => alongX(cyl(R*1.012,R*1.012,0.018,18), MD, x+d*k, y, z));
  finSet(x-0.86*k, y, z, 4, a0, R*0.3, [[0.17*k,0.1*R],[0.02*k,R*0.82],[-0.13*k,R*0.82],[-0.13*k,0]], 0.014, bombM); const r = add(new THREE.CylinderGeometry(R*1.02,R*1.02,0.1*k,16,1,true), bombM, x-0.935*k, y, z); r.rotation.z = PI/2; r.material = bombM; [-0.3,-0.45].forEach(d => add(box(0.07,0.05,0.035,0), steel, x+d*k, y+R+0.01, z)); }
// sea-skimming cruise missile: 5.4 m, folding wings half way, four tail fins, booster ring
function cruise(x, y, z){ alongX(lathe([[0.12,-5.4],[0.15,-5.35],[0.18,-5.0],[0.18,-0.75],[0.172,-0.5]],24), mslW, x, y, z).name = 'missile'; alongX(lathe([[0.173,-0.5],[0.155,-0.3],[0.11,-0.12],[0.05,-0.025],[0,0]],24), whiteD, x, y, z); [-0.52,-1.2,-2.0,-3.4,-4.2,-4.95].forEach((d,k) => alongX(cyl(0.184,0.184,k===1?0.09:0.016,24), k===1?camoA:MD, x+d, y, z)); alongX(cyl(0.1,0.1,0.03,14), darkM, x-5.4, y, z);
  finSet(x-2.75, y, z, 4, PI/4, 0.17, [[0.42,0],[-0.05,0.36],[-0.36,0.36],[-0.42,0]], 0.02, mslW); finSet(x-4.75, y, z, 4, PI/4, 0.17, [[0.22,0],[-0.02,0.27],[-0.25,0.27],[-0.27,0]], 0.018, whiteD); const d = add(box(1.3,0.14,0.2,0.04), mslW, x-3.7, y-0.2, z); [-1.7,-2.9].forEach(k => add(box(0.09,0.06,0.05,0), steel, x+k, y+0.19, z)); }
[1,-1].forEach((sd,i) => { const W = WING[i], G = GLOVE[i], und = (L,s,b) => L.bot.pt(L.f(s,b),b).y;
  pack(() => { const z = 2.72*sd; pylon(X(12.6), z, 3.0, und(G,12.6,2.72), 2.2, 1.05); cruise(X(9.25), 1.98, z); }, 'wingMissile');
  pack(() => { const z = 4.75*sd; pylon(X(14.0), z, 2.0, und(W,14.2,4.75), 2.3, 0.9); add(box(4.3,0.15,0.17,0.04), rackM, X(13.55), 2.24, z); [11.35,13.6].forEach(s => { [[1.95,0.23],[1.95,-0.23],[1.67,0]].forEach(([y,k],n) => { const bx = X(s+(n===2?0.1:0)); fab(bx, y, z+k, 2.1, 0.17, n===2?0:PI/4); add(box(0.62,0.05,0.06,0), rackM, bx-0.75, y+0.19, z+k*0.8); if(n < 2) rod(V3(bx-0.75,2.22,z+k*0.35), V3(bx-0.75,y+0.19,z+k*0.8), 0.022, steel, 6); else add(box(0.3,0.36,0.04,0), rackM, bx-0.75, y+0.36, z); }); }); }, 'bombRack');
  pack(() => { const z = 0.72*sd; add(box(4.6,0.2,0.13,0.03), rackM, X(10.4), 1.3, z); [8.3,10.85].forEach(s => { fab(X(s), 0.98, z, 2.45, 0.2); add(box(0.9,0.08,0.09,0), rackM, X(s+0.95), 1.18, z); [0.55,1.3].forEach(d => [1,-1].forEach(k => rod(V3(X(s+d),1.2,z+k*0.04), V3(X(s+d),1.12,z+k*0.13), 0.012, steel, 5))); }); }, 'bellyBomb'); });

// ================= PAINT SCHEME AND SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, W = WING[i], G = GLOVE[i], SC = SCOOP[i], q = (S,P,...o) => line(S, P.map(([s,a]) => [s,a*sd]), ...o), rv = (S,p,r,n,k=0.009) => rivets(S, [p[0],p[1]*sd],[r[0],r[1]*sd], n, k), pn = (S,a0,b0,a1,b1,m) => panel(S,a0,b0*sd,a1,b1*sd,m), arc = (S,s,a0,a1,m,w) => q(S, stations(a0,a1,0.1).map(a => [s,a]), m, w), fld = P => [F1,F2].map(f => (s,a) => f(s, hgt(P(s,a*sd)))), mir = (s,a) => [s,a*sd];
  areas(F, RAD+0.01, LIP, 0.15, 0.001, SPLIT, 0.06, mir, fld(FP), TWO); areas(Bd, LIP+0.01, END, 0.15, 0.001, SPLIT, 0.05, mir, fld(BP), TWO); camoPod(SC, 7.42, 9.5, -PI*0.36, 2.04, 0.08);
  areas(SPI, 6.86, 17.95, 0.15, 0.001, 1.9, 0.1, mir, fld((s,a) => SPI.pt(s,a)), TWO); areas(TC, 18.7, 22.15, 0.14, 0.001, 1.8, 0.12, mir, fld((s,a) => TC.pt(s,a)), TWO); areas(CH, 19.7, 22.3, 0.14, 0.001, 2.2, 0.15, mir, fld((s,a) => CH.pt(s,a)), TWO); patch(TC, rectQ(18.7,1.85*sd,22.18,PI*sd), under, 0.003, 16, 8);
  patch(W.bot, rectQ(0.004,2.32,0.994,7.85), under, 0.003, 14, 20, 2); camoWing(W.top, W, 2.32, 7.845, sd); patch(G.bot, rectQ(0.004,1.02,0.994,2.99), under, 0.003, 14, 12, 2); camoWing(G.top, G, 1.02, 2.99, sd);
  camoWing(i ? FIN.bot : FIN.top, FIN, 0.02, 3.15, 1, i?14.5:10.5, 2, (s,b) => 1.6*Math.exp(-(((b-1.55-0.12*Math.sin(s*2.1))/0.42)**2)));
  // forebody: radome joint, equipment doors, kick-in steps
  arc(F, RAD, 0, PI, gapM, 0.02); rv(F,[RAD+0.09,0.05],[RAD+0.09,3.05],48); [3.1,3.9,4.7,5.5,6.3,7.1].forEach(s => arc(F, s, s < 3.3 ? 0.05 : 1.0, PI)); q(F, [[RAD,1.3],[7.9,1.35]]); q(F, [[RAD,2.15],[7.9,2.2]]); rv(F,[RAD+0.1,1.36],[7.8,1.41],64); rv(F,[RAD+0.1,2.08],[7.8,2.13],64);
  pn(F,2.6,1.4,3.0,1.95); pn(F,3.2,1.42,3.8,1.95); pn(F,4.0,1.5,4.6,1.95); pn(F,4.8,1.5,5.4,2.0); pn(F,5.6,1.5,6.2,1.95); pn(F,2.6,0.35,3.0,0.95); [2.7,2.85,3.35,3.6,4.15,4.45].forEach(s => stick(cyl(0.014,0.014,0.012,8), steel, F, s, 1.46*sd, 0.008)); [4.72,4.72].forEach((s,k) => stick(box(0.3,0.012,0.12,0), darkM, F, s, (1.75+k*0.22)*sd, 0.006));
  // shoulders and flanks: many louvres, engine doors, bolted joints
  [10.2,11.3,12.4,13.5,14.6,15.7,16.8,17.9,19.0,20.0].forEach(s => arc(Bd, s, 0.42, PI)); arc(Bd, 20.55, 0.1, PI, gapM, 0.02); [0.75,1.75,2.3,2.75].forEach(a => { q(Bd, stations(9.7,20.5,0.5).map(s => [s,a])); rv(Bd,[9.8,a+0.045],[20.4,a+0.045],100); });
  [[14.9,15.6],[15.85,16.7],[16.95,17.8],[18.05,18.9]].forEach(([a,b]) => { pn(Bd,a,0.84,b,1.12); rv(Bd,[a+0.06,0.87],[b-0.06,0.87],9); pn(Bd,a,1.84,b,2.2); }); [[15.2,0.98],[16.2,0.98],[17.3,0.98],[18.4,0.95]].forEach(([s,a]) => vent(Bd, s, a*sd, 0.42, 0.2, 7)); [[12.0,1.4],[17.2,1.5],[18.6,1.5]].forEach(([s,a]) => vent(Bd, s, a*sd, 0.36, 0.22, 6));
  patch(Bd, rectQ(19.6,1.5*sd,END-0.01,2.55*sd), bareM, 0.0085, 8, 10); arc(Bd, 19.62, 1.45, 2.6, gapM, 0.02); [[16.2,1.0],[17.6,1.05]].forEach(([s,a]) => pack(() => { const p = Bd.pt(s,a*sd); alongX(lathe([[0.02,-0.55],[0.075,-0.3],[0.085,0],[0.068,0],[0.06,-0.1]],14), skin, p.x+0.2, p.y+0.03, p.z); alongX(cyl(0.064,0.064,0.02,12), darkM, p.x+0.16, p.y+0.03, p.z); }, 'ramScoop'));
  q(Bd, stations(9.6,20.4,0.6).map(s => [s,PI-0.01]), gapM, 0.018); loop(Bd, rectQ(12.0,2.62*sd,14.9,PI*0.997*sd), gapM, 0.024); well(Bd, 13.4, 2.18*sd, 14.7, 2.55*sd, 5);
  // intake: lip joint, bypass doors, louvres
  [7.6,8.3,9.0].forEach(s => line(SC, stations(-0.3,PI*1.05,0.1).map(a => [s,a]), s < 8 ? gapM : seamM)); rivets(SC, [7.68,0.3],[7.68,2.8], 36, 0.009); [0.95,2.0].forEach(a => line(SC, stations(7.6,9.5,0.3).map(s => [s,a]))); loop(SC, rectQ(8.45,1.1,9.0,1.9), gapM, 0.02); panel(SC, 7.75,1.15,8.2,1.85); for(let k=0;k<4;k++) line(SC, [[8.53+k*0.12,1.15],[8.53+k*0.12,1.85]], gapM, 0.02);
  // spine
  [7.6,8.7,9.8,10.9,12.0,13.1,14.2].forEach(s => arc(SPI, s, 0, 1.4)); [0.35,0.95].forEach(a => { q(SPI, [[7.0,a],[14.8,a]]); rv(SPI,[7.1,a+0.06],[14.7,a+0.06],72); }); pn(SPI,7.75,0.42,8.55,0.88); pn(SPI,8.85,0.42,9.65,0.88); pn(SPI,11.05,0.42,11.85,0.88); vent(SPI, 10.35, 0.62*sd, 0.4, 0.22, 7); vent(SPI, 12.5, 0.6*sd, 0.36, 0.2, 6);
  // glove: pivot plate, fence, panel rows
  { const T = G.top, f = G.f; [1.5,2.0,2.5].forEach(b => { line(T, [[0.08,b],[0.94,b]]); rivets(T, [0.1,b+0.05],[0.92,b+0.05], 50, 0.009); }); [10.8,11.9,13.0,14.1,15.0].forEach(s => { const e = s < 11.5 ? 2.5 : 2.95; line(T, stations(1.25,e,0.3).map(b => [f(s,b),b])); rivets(T, [f(s+0.07,1.3),1.3],[f(s+0.07,e-0.05),e-0.05], 22, 0.009); }); stick(cyl(0.33,0.34,0.02,28), skinD, T, f(13.0,2.5), 2.5, 0.006); for(let k=0;k<12;k++){ const a = k*PI/6; stick(cyl(0.018,0.018,0.012,6), steel, T, f(13.0+0.27*Math.cos(a),2.5+0.27*Math.sin(a)), 2.5+0.27*Math.sin(a), 0.02); }
    pack(() => { const z = 2.92*sd, sh = new THREE.Shape([[X(11.35),3.08],[X(12.1),3.32],[X(13.6),3.32],[X(14.35),3.1]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(sh, {depth:0.03, bevelEnabled:false}); add(g, camoA, 0, 0, z-0.015); }, 'fence'); line(T, stations(11.95,14.5,0.25).map(s => [f(s,2.96),2.96]), gapM, 0.04, 0.012); }
  // wing: slats, double-slotted flaps, spoilers, access rows
  const f = W.f, T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b), fl = b => 1-(0.95-0.09*(b-3))/ch(b); patch(T, [[0.05,3.02],[0.97,3.02],[0.97,3.17],[0.05,3.22]], skinD, 0.0095, 12, 3);
  [T,Bt].forEach(S => { line(S, stations(3.3,7.5,0.4).map(b => [0.36/ch(b),b]), gapM, 0.022); [3.3,4.35,5.4,6.45,7.5].forEach(b => line(S, [[0.004,b],[0.36/ch(b),b]], gapM, 0.02)); line(S, stations(3.35,7.3,0.4).map(b => [fl(b),b]), gapM, 0.026); [3.35,4.7,6.0,7.3].forEach(b => line(S, [[fl(b),b],[0.995,b]], gapM, 0.022)); [0.36,0.5].forEach(t => { line(S, stations(3.3,7.4,0.4).map(b => [Math.min(t,fl(b)-0.02),b])); rivets(S, [t+0.012,3.35],[t+0.012,t>0.45?6.6:7.3], 44, 0.009); }); [3.8,4.4,5.0,5.6,6.2,6.8].forEach(b => { const a = 0.38/ch(b), z = fl(b)-0.01; line(S, [[a,b],[z,b]]); rivets(S, [a+0.01,b+0.04],[z-0.01,b+0.04], Math.round(ch(b)*5), 0.009); }); });
  [3.55,4.5,5.45].forEach(b => { const a = fl(b)-0.13, z = fl(b)-0.012; loop(T, [[a,b],[z,b],[fl(b+0.85)-0.012,b+0.85],[fl(b+0.85)-0.14,b+0.85]], gapM, 0.022); }); [4.2,5.3,6.4].forEach(b => { const p = Bt.pt(0.82,b), m = add(new THREE.SphereGeometry(1,12,8), underD, p.x, p.y-0.02, p.z); m.scale.set(0.4,0.07,0.06); }); [4.6,5.8,7.0].forEach(b => wick(W,b,0.14)); band(T, 6.95, 0.24);
  { const p = W.pt(0.1,7.83,0), n = add(new THREE.SphereGeometry(0.04,12,8), sd>0?grnL:redL, p.x,p.y,p.z+0.015*sd); n.scale.set(2.4,0.8,0.7); }
  // fin: rudder, joints, stripe, number, aerial panels
  { const S = i ? FIN.bot : FIN.top, c = b => FIN.te(b)-FIN.le(b), r = b => 1-(1.15-b*0.17)/c(b); line(S, stations(0.65,2.75,0.35).map(b => [r(b),b]), gapM, 0.026); [0.65,2.75].forEach(b => line(S, [[r(b),b],[0.995,b]], gapM, 0.022)); [0.65,1.15,1.65,2.15,2.6].forEach(b => { line(S, [[0.06,b],[r(b)-0.01,b]]); rivets(S, [0.09,b+0.045],[r(b)-0.03,b+0.045], 26, 0.009); }); [0.12,0.4].forEach(t => { line(S, stations(0.5,2.9,0.35).map(b => [t,b])); rivets(S, [t+0.02,0.55],[t+0.02,2.8], 34, 0.009); }); patch(S, rectQ(0.03,2.86,0.96,3.12), radomeM, 0.0105, 14, 4); line(S, [[0.02,2.85],[0.98,2.85]], gapM, 0.02);
    band(S, 2.66, 0.17); number(S, '۳۸۹'.replace(/./g, d => d.charCodeAt(0)-1776), FIN.f(i?18.5:20.0,1.4), 1.28, i?0.078:-0.078, 0.27, numM, 0.065); }
  [VEN[i].top,VEN[i].bot].forEach(S => { line(S, [[0.1,0.35],[0.95,0.35]]); rivets(S, [0.1,0.42],[0.9,0.42], 18); });
  // slim team stripe on the nose and the duct
  q(F, stations(RAD+0.15,6.6,0.3).map(s => [s,1.42]), team, 0.08, 0.015, 0.15); line(SC, stations(7.7,9.45,0.25).map(s => [s,1.4]), team, 0.085, 0.013, 0.2);
  blade(F, 3.35, 2.75*sd, 0.13, 0.2); line(F, [[4.6,sd*1.16],[5.5,sd*1.15]], slime, 0.045, 0.013); { const p = F.pt(2.62,1.9*sd), n = F.nrm(2.62,1.9*sd), e = p.clone().addScaledVector(n,0.09); rod(p,e,0.014,steel,8); rod(e,e.clone().add(V3(0.32,0,0)),0.012,chrome,8,0.007); }
});
// nose probe with its three swept aerial blades, anti-glare panel, aerials, beacon, cannon and pod under the belly
patch(F, rectQ(RAD+0.02,-0.55,3.8,0.55), blackM, 0.0095, 10, 12); line(F, [[RAD,PI],[7.9,PI]]); [0,PI/2,-PI/2].forEach(a => line(F, stations(0.5,2.4,0.3).map(s => [s,a]), seamM, 0.013));
pack(() => { const y = 2.16; alongX(cyl(0.03,0.07,0.7,14), steel, X(-0.25), y, 0); alongX(cyl(0.014,0.03,0.9,12), steel, X(-1.05), y, 0); alongX(cyl(0.006,0.014,0.5,8), chrome, X(-1.74), y, 0); [PI/2,-PI/2,PI/2+PI/2].forEach((a,k) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.32,0],[-0.22,0.3],[-0.36,0.3],[-0.3,0]].map(p => new THREE.Vector2(...p))), {depth:0.018, bevelEnabled:false}); g.translate(0,0.03,-0.009); g.rotateX(a); add(g, underD, X(-0.35), y, 0); }); [-0.95,-1.3].forEach(s => { const g = add(box(0.03,0.09,0.012,0), steel, X(s), y+0.04, 0); }); }, 'probe');
blade(SPI, 8.3, 0, 0.28, 0.34); blade(SPI, 11.4, 0, 0.18, 0.26); blade(F, 6.6, PI, 0.18, 0.28); stick(new THREE.SphereGeometry(0.055,14,8), redL, SPI, 10.0, 0, 0).scale.y = 0.6; panel(SPI, 9.1,-0.2,9.8,0.2); [1.0,1.7,2.4].forEach(b => wick(FIN,b,0.13));
{ const g = FIN.pt(0.12,0.2,0); pack(() => { alongX(lathe([[0.03,-1.3],[0.13,-0.7],[0.15,-0.12],[0.14,0],[0.115,0],[0.1,-0.12]],18), skin, X(13.9), 3.44, 0); alongX(cyl(0.105,0.105,0.02,16), darkM, X(13.97), 3.44, 0); }, 'finScoop'); }
pack(() => { const p = BP(11.9,PI-0.42), z = -0.2; alongX(cyl(0.05,0.05,0.9,14), steel, X(7.55), 1.28, z); for(let k=0;k<6;k++){ const a = k*PI/3; alongX(cyl(0.015,0.015,0.05,8), darkM, X(7.09), 1.28+Math.cos(a)*0.03, z+Math.sin(a)*0.03); } add(box(1.6,0.2,0.3,0.06), under, X(8.2), 1.36, z); }, 'gun');
[1,-1].forEach(e => [5.1,6.2].forEach(s => { const p = CAN.pt(s, e*0.99); add(box(0.14,0.03,0.045,0.006), steel, p.x, p.y+0.02, p.z+e*0.02); })); [1,-1].forEach(e => { const p = CAN.pt(4.85, e*0.42); rod(p.clone().add(V3(0.12,0.0,0)), p.clone().add(V3(0.2,0.12,0)), 0.012, steel, 6); add(box(0.03,0.1,0.18,0.01), darkM, p.x+0.2, p.y+0.16, p.z); });
{ const p = V3(X(3.05),3.0,0.35); rod(V3(X(3.3),topY(3.3,0.3),0.3), V3(X(3.3)-0.02,topY(3.3,0.3)+0.18,0.3), 0.03, skinD, 8); }
}});
