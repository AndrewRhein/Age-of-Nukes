// F-15I Ra'am: 19.4 m long, 13.05 m span over the wings, 5.65 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// BELLY DROP POINT (x, y, z): (-1.70, 1.15, 0), the middle of the centreline penetrator bomb
// NOZZLE EXIT CENTRES (x, y, z): (-8.65, 2.02, +0.72 / -0.72)   exit radius 0.46
// WEAPON POINTS: cannon port (1.59, 2.62, 1.50); inner AMRAAM noses (-0.05, 2.03, +3.13 / -3.13); outer Python noses (-0.25, 2.03, +3.77 / -3.77); wing glide bomb noses (-0.15, 1.50, +3.45 / -3.45); tank bomb noses (0.95 and -3.25, 1.26, +2.06 / -2.06)
registerVehicle({ id:'il-raam', name:'F-15I Ra\'am', nation:'Israel', role:'Heavy strike fighter-bomber', build(K){
const XN = 9.7, X = s => XN - s, PETALS = 16, TOOTH = 0.012;
const SKIN = '#a08f72', SKINL = '#aa9a7e', SKIND = '#6f6b5e', RAM = '#9c8c71', SEAM = 0x4c463a, FAST = 0x6a6250, GLASS = 0x191f25, PYL = '#8f9497';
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
const SEG = {1:[[0.2,1.6],[0.6,2],[0.6,0]], 6:[[1,1.8],[0.7,2],[0.2,2],[0,1.6],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.75,1.1],[0,1]], 8:[[0.2,1.1],[0,1.4],[0,1.8],[0.25,2],[0.75,2],[1,1.8],[1,1.4],[0.8,1.1],[0.2,1.1],[0,0.8],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.8,1.1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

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
      let r = 1.9; const e = Math.max(0.0005, 0.02); while(r > 0.002 && f(r) > 0) r -= Math.min(e, r*0.12+0.0005); let lo = r, hi = r+e; for(let k=0;k<14;k++){ const m = (lo+hi)/2; f(m) > 0 ? hi = m : lo = m; } row[j] = lo; } G.push(row); }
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
// ---------------- canopy: tinted bubble standing on the hull ----------------
function canopy(c, topY){
  const pt = (s,q) => { const w = c.w(s), yb = topY(s,w)-0.03, yt = c.top(s), a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)); return V3(X(s), yb+(yt-yb)*Math.pow(sn,0.92), w*Math.sign(cs)*Math.pow(Math.abs(cs),0.92)); };
  const st = stations(0,1,1/26).map(t => lerp(c.s0,c.s1,Math.pow(t,1.3)));
  add(loft(st.map(s => Array.from({length:29},(_,i) => pt(s,-1+i/14))), {closed:false}), glassM).name = 'canopy';
  const S = surface(pt, (s,q) => V3(0.1,1,1.2*q));
  [1,-1].forEach(k => line(S, stations(c.s0+0.1,c.s1-0.04,0.2).map(s => [s,k*0.94]), frameM, c.sill||0.06, 0.006));
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => [s,q]), m, w, 0.007, 0.1);
  arch(c.s1-0.05, 0.09, frameM); c.bows.forEach(([s,w]) => arch(s, w, frameM)); (c.cord||[]).forEach(s => arch(s, 0.012, gapM));
  return S;
}// AIM-120C: 3.66 m long, 0.18 m body, clipped fins. x = nose tip
function amraam(x, y, z){
  alongX(lathe([[0.07,-3.66],[0.076,-3.62],[0.089,-3.58],[0.089,-0.5],[0.08,-0.33],[0.058,-0.17],[0.028,-0.05],[0,0]],16), MW, x, y, z); alongX(lathe([[0.0902,-0.5],[0.0812,-0.33],[0.0592,-0.17],[0.029,-0.05],[0,0.002]],16), MD, x, y, z);
  [-0.85,-1.4,-2.45].forEach(d => alongX(cyl(0.091,0.091,0.025,16), MD, x+d, y, z)); alongX(cyl(0.055,0.055,0.03,12), darkM, x-3.66, y, z);
  finSet(x-1.75, y, z, 4, PI/4, 0.084, [[0.22,0],[-0.08,0.13],[-0.14,0.13],[-0.14,0]], 0.012, MW); finSet(x-3.4, y, z, 4, PI/4, 0.084, [[0.2,0],[0.02,0.14],[-0.16,0.14],[-0.16,0]], 0.012, MW); }
// Python 5: 3.10 m long, 0.16 m body, two rows of nose fins and long tail fins, glass seeker
function python(x, y, z){
  alongX(lathe([[0.06,-3.1],[0.066,-3.06],[0.08,-3.0],[0.08,-0.3],[0.074,-0.16],[0.055,-0.04],[0,0]],16), MW, x, y, z); alongX(lathe([[0.0752,-0.16],[0.0562,-0.038],[0,0.003]],14), glassD, x, y, z);
  [-0.42,-0.95,-1.6,-2.3].forEach(d => alongX(cyl(0.082,0.082,0.025,16), MD, x+d, y, z)); alongX(cyl(0.05,0.05,0.03,12), darkM, x-3.1, y, z);
  finSet(x-0.5, y, z, 4, PI/4, 0.076, [[0.07,0],[0.0,0.09],[-0.06,0.09],[-0.06,0]], 0.01, MD); finSet(x-0.76, y, z, 4, PI/4, 0.076, [[0.12,0],[-0.03,0.15],[-0.11,0.15],[-0.1,0]], 0.012, MW); finSet(x-2.6, y, z, 4, PI/4, 0.076, [[0.5,0],[0.05,0.16],[-0.42,0.16],[-0.42,0]], 0.012, MW); }
// ---------------- paint: sand, brown and pale green over pale grey ----------------
const sat = {flatShading:false, roughness:0.68};
const camoA = paint('#6f6047', sat), camoB = paint('#6c7657', sat), under = paint('#9ea3a5', sat), underD = paint('#8b9092', sat), radomeM = paint('#83888b', {flatShading:false, roughness:0.6}), bombM = paint('#5d6048', sat), numM = M('#3a3730', {flatShading:false, roughness:0.8});
const F1 = (s,z) => noise(s/2.1+31.4, z/1.6+7.7, 4.3, true)*0.72+noise(s/1.15+3, z/1.0+19, 8.5, true)*0.28-0.505;
const F2 = (s,z) => noise(s/2.0+77.2, z/1.5+40.1, 11.7, true)*0.72+noise(s/1.05+53, z/1.0+9, 2.5, true)*0.28-0.52;
const TWO = [camoA, camoB];
const camoPod = (S,s0,s1,a0,a1,da=0.2) => areas(S, s0, s1, 0.14, a0, a1, da, (s,a) => [s,a], [F1,F2].map(f => (s,a) => { const p = S.pt(s,a); return f(s, p.z+(p.y-2.2)*0.6*Math.sign(p.z||1)); }), TWO);
const camoWing = (S,W,s0,s1,b0,b1,sd,o=0,fl=1) => areas(S, s0, s1, 0.12, b0, b1, 0.12, onWing(W), [F1,F2].map(f => (s,b) => f(s+o, fl*b*sd)), TWO);


// ================= BODY: long nose, broad flat deck, keel between the engines =================
const END = 17.4;
const yc = pchip([[0,1.96],[2,1.985],[5,2.02],[9,2.06],[12,2.12],[17.4,2.24]]);
const cw = pchip([[0,0.004],[0.05,0.05],[0.17,0.1],[0.5,0.205],[1.1,0.345],[1.9,0.49],[2.7,0.59],[3.4,0.64],[5,0.67],[7,0.78],[9,0.8],[12,0.62],[14,0.45],[17.4,0.36]]);
const ct = pchip([[0,0.004],[0.05,0.05],[0.17,0.1],[0.5,0.2],[1.1,0.33],[1.9,0.45],[2.7,0.53],[3.4,0.575],[5,0.61],[6.6,0.64],[8.2,0.8],[9.6,0.8],[12,0.68],[17.4,0.4]]);
const cb = pchip([[0,0.004],[0.05,0.05],[0.17,0.1],[0.5,0.205],[1.1,0.335],[1.9,0.45],[2.7,0.53],[3.4,0.58],[5,0.63],[8,0.66],[11,0.68],[14,0.6],[17.4,0.36]]);
const cn = pchip([[0,2],[2,2.05],[4,2.5],[7,2.8],[12,2.8],[17.4,3]]);
const Dw = pchip([[6.9,0.5],[7.6,0.66],[8.4,0.95],[9.2,1.35],[10.0,1.64],[10.8,1.74],[14.2,1.74],[17.4,1.6]]), Dt = pchip([[6.9,0.06],[8.4,0.2],[10,0.28],[14,0.27],[17.4,0.2]]), Dy = pchip([[6.9,2.5],[10,2.52],[14,2.5],[17.4,2.44]]);
const RC = radii(0, END, 0.08, yc, s => { const c = [{z:0, y:yc(s), w:cw(s), ht:ct(s), hb:cb(s), n:cn(s)},0]; return s < 6.95 ? [c] : [c, [{z:0, y:Dy(s), w:Dw(s), ht:Dt(s), hb:Dt(s), n:3.4}, lerp(0.03,0.3,cl01((s-7)/2))]]; });
const FP = hullPt(RC, yc), F = hullSkin(FP), topY = skinY(FP), A = angles(60, [[1.4,0.25,4]]), SPLIT = 1.78;
hullPart(FP, [0,0.02,0.05,0.1,0.18,0.3,0.45,0.65,0.85,1.1,1.4,1.7,2.0,2.3,2.6,2.98], A, SPLIT, 'radome', radomeM, radomeM);
hullPart(FP, stations(2.98,END,0.18), A, SPLIT, 'body', skin, under); bulkhead(ringOf(A, a => FP(END,a)), burnt, false);
const KEEL = pod([[16.2,2.2,0,0.2,0.3,3],[17.4,2.22,0,0.2,0.26,3],[18.2,2.28,0,0.17,0.15,3],[18.55,2.3,0,0.12,0.08,2.4]], burnt, 1, 24); KEEL.mesh.name = 'tailKeel';

// ================= RAKED BOX INTAKES RUNNING BACK INTO THE ENGINES =================
const IZ = pchip([[5.2,1.32],[8.6,1.315],[11,1.18],[13,0.88],[14.6,0.745],[17.4,0.72]]), IW = pchip([[5.2,0.46],[8.6,0.475],[11,0.55],[13,0.62],[15.5,0.635],[17.0,0.6],[17.4,0.585]]), IY = pchip([[5.2,1.93],[8.6,1.93],[11,1.96],[13,2.0],[15,2.02],[17.4,2.02]]), IH = pchip([[5.2,0.645],[8.6,0.645],[11,0.63],[13,0.625],[15.5,0.63],[17,0.6],[17.4,0.585]]), IN_ = pchip([[5.2,9],[8.6,8],[11,4.2],[13,2.5],[14.6,2.05],[17.4,2]]);
const INL = [1,-1].map(sd => { const pt = (s,a,d=0) => { const e = 2/IN_(s), c = Math.cos(a), n = Math.sin(a), y = IY(s)+(IH(s)-d)*Math.sign(c)*Math.pow(Math.abs(c),e); return V3(X(s+0.62*(2.575-y)*Math.pow(cl01(1-(s-5.2)/3),1.5)), y, sd*(IZ(s)+(IW(s)-d)*Math.sign(n)*Math.pow(Math.abs(n),e))); };
  const AI = angles(28, [[0.78,0.16,3],[2.36,0.16,3]]), st = stations(5.2,17.4,0.2), sp = 1.95; hullPart(pt, st, AI, sp, 'intake', skin, under);
  const S = surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))), ring = (s,d) => ringOf(AI, a => pt(s,a,d));
  add(loft([ring(5.2,0), ring(5.185,0.012), ring(5.2,0.03)]), underD).name = 'lip'; add(loft([ring(5.2,0.03), ring(5.8,0.045), ring(6.5,0.05)], {inward:true}), ductM); add(loft([ring(6.5,0.05), ring(7.4,0.06)], {inward:true}), darkM); bulkhead(ring(7.4,0.06), darkM, true);
  // variable ramp inside the upper lip
  { const m = add(box(0.95,0.025,0.82,0), whiteD, X(5.72), 2.31, sd*1.32); m.rotation.z = 0.42; const q = add(box(0.7,0.025,0.82,0), ductM, X(6.45), 2.09, sd*1.32); q.rotation.z = 0.12; }
  // diverter struts between the duct and the cockpit side
  [6.3,7.1].forEach(s => add(box(0.3,0.34,0.32,0.02), skinD, X(s), 2.0, sd*0.74)); S.pt0 = pt; return S; });

// ================= CANOPY, CONFORMAL TANKS, TAIL BOOMS =================
const CAN = canopy({ s0:3.62, s1:7.95, w: pchip([[3.62,0.03],[3.9,0.22],[4.3,0.36],[4.9,0.46],[5.8,0.49],[6.8,0.47],[7.5,0.4],[7.95,0.33]]), top: pchip([[3.62,2.6],[4.0,2.83],[4.5,3.04],[5.1,3.18],[5.9,3.23],[6.7,3.2],[7.4,3.08],[7.95,2.92]]), bows:[[4.66,0.085],[7.5,0.05]], cord:[6.1], sill:0.055 }, topY);
const CFT = [1,-1].map(sd => { const p = pod([[8.55,1.98,1.86,0.02,0.05],[8.8,1.98,1.93,0.1,0.22,2.2],[9.4,1.98,1.99,0.21,0.37,2.7],[10.4,1.98,2.03,0.27,0.44,3.1],[13.0,1.98,2.03,0.275,0.45,3.1],[14.2,1.99,1.97,0.22,0.4,2.7],[15.0,2.01,1.86,0.12,0.28,2.2],[15.5,2.03,1.76,0.02,0.08]], skin, sd, 34); p.mesh.name = 'conformalTank'; return p; });
const BOOM = [1,-1].map(sd => { const p = pod([[12.6,2.44,1.46,0.04,0.05],[13.4,2.42,1.5,0.17,0.2,2.6],[15,2.38,1.52,0.19,0.25,3],[17.4,2.37,1.52,0.17,0.21,3],[18.6,2.37,1.51,0.13,0.15,2.6],[19.0,2.37,1.51,0.09,0.1,2.2]], skin, sd, 26); p.mesh.name = 'tailBoom'; return p; });
[1,-1].forEach(sd => { alongX(cyl(0.085,0.085,0.02,16), darkM, X(19.0), 2.37, 1.51*sd); alongX(cyl(0.03,0.03,0.05,10), lamp, X(19.02), 2.37, 1.51*sd); });

// ================= WINGS, TAILPLANES, FINS =================
const flat = (y,an) => sd => ({O:V3(XN,y,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd)});
const WY = 2.56, WAN = 0.018, WING = [1,-1].map(sd => lifting({ name:'wing', ...flat(WY,WAN)(sd), n:18, le:[[1.0,8.42],[6.2,13.56],[6.46,13.9],[6.525,14.1]], te:[[1.0,14.9],[6.2,15.47],[6.525,15.36]], th:[[1.0,0.36],[2.2,0.3],[6.2,0.1],[6.525,0.05]] }));
const STAB = [1,-1].map(sd => { let c; rod(V3(X(17.6),2.33,1.55*sd), V3(X(17.6),2.33,1.74*sd), 0.1, steel, 16);
  pack(() => { c = lifting({ name:'tailplane', ...flat(2.33,0)(sd), n:8, le:[[1.71,15.55],[3.1,17.2],[3.14,17.02],[4.22,18.45],[4.3,18.62]], te:[[1.71,18.92],[3.1,19.19],[4.22,19.42],[4.3,19.43]], th:[[1.71,0.16],[3.1,0.1],[4.22,0.045],[4.3,0.025]] });
    patch(c.bot, rectQ(0.004,1.72,0.994,4.29), under, 0.003, 14, 10, 2); camoWing(c.top, c, 15.5, 19.5, 1.73, 4.27, sd, 1.2);
    [c.top,c.bot].forEach(S => { [2.35,2.95,3.55].forEach(b => { line(S, [[0.04,b],[0.97,b]]); rivets(S, [0.08,b+0.04],[0.95,b+0.04], 24, 0.009); }); [0.3,0.62].forEach(t => { line(S, stations(1.8,4.05,0.4).map(b => [t,b])); rivets(S, [t+0.02,1.85],[t+0.02,4.0], 26, 0.009); }); line(S, [[0.05,1.8],[0.97,1.8]]); });
    [3.2,3.8,4.2].forEach(b => wick(c,b,0.12)); }, 'tailplane'); return c; });
const FB = 2.5, FIN = [1,-1].map(sd => lifting({ name:'fin', O:V3(XN,FB,1.5*sd), B:V3(0,1,0), C:V3(0,0,sd), n:14, le:[[-0.05,14.5],[0.1,14.95],[2.98,17.02],[3.08,17.2]], te:[[-0.05,18.45],[0.1,18.5],[2.98,18.42],[3.08,18.36]], th:[[-0.05,0.24],[0.4,0.18],[3.08,0.06]] }));
const TIP = [1,-1].map(sd => { const y = FB+3.09, r = sd < 0 ? 0.085 : 0.075, p = pod([[16.85,y,1.5,0.012,0.012],[17.05,y,1.5,r*0.75,r*0.75],[17.5,y,1.5,r,r],[18.4,y,1.5,r,r],[18.75,y,1.5,r*0.8,r*0.8],[18.85,y,1.5,0.03,0.03]], radomeM, sd, 18); p.mesh.name = 'finTipPod'; return p; });

// ================= EXHAUSTS =================
[1,-1].forEach(sd => { const g = add(lathe([[0.587,-0.02],[0.592,0.1],[0.578,0.24],[0.555,0.24],[0.54,-0.15]],40), burnt, X(17.52), 2.02, 0.72*sd); g.rotation.z = PI/2; nozzle(17.5, 18.35, 2.02, 0.72*sd, 0.565, 0.46); });

// ================= UNDERCARRIAGE =================
tag(() => { [1,-1].forEach(sd => { mainGear(10.5, 1.42, 0.44, 0.26, sd, 1.55); door(V3(X(10.35),1.36,0.86*sd), 1.7, 0.5, sd*0.08, 0); door(V3(X(10.5),1.4,1.68*sd), 0.8, 0.42, sd*0.16, 0); door(V3(X(4.75),1.44,0.24*sd), 1.3, 0.42, sd*0.1, 0); });
  noseGear(5.0, 0.28, 0.19, false, 1.5, -0.6); }, 'gear');

// ================= STORES =================
const rings = (x,y,z,r,D) => D.forEach(d => alongX(cyl(r,r,0.03,20), steel, x+d, y, z));
// 2000 lb glide bomb: 3.9 m long, 0.46 m body, seeker nose, tail kit
function spice(x, y, z){ alongX(lathe([[0.1,-3.88],[0.13,-3.8],[0.2,-3.1],[0.228,-2.7],[0.228,-1.25],[0.215,-0.95],[0.175,-0.6],[0.13,-0.36]],20), bombM, x, y, z); alongX(lathe([[0.13,-0.37],[0.128,-0.1],[0.1,-0.02],[0,0]],16), underD, x, y, z); alongX(cyl(0.075,0.075,0.012,14), glassD, x+0.002, y, z);
  rings(x,y,z,0.232,[-0.95,-1.25,-2.7]); alongX(cyl(0.085,0.085,0.03,12), darkM, x-3.88, y, z);
  finSet(x-3.45, y, z, 4, PI/4, 0.12, [[0.28,0],[0.05,0.24],[-0.3,0.24],[-0.3,0]], 0.014, underD); finSet(x-0.62, y, z, 4, PI/4, 0.15, [[0.12,0],[0.0,0.14],[-0.12,0.14],[-0.12,0]], 0.012, underD); [1,-1].forEach(k => add(box(1.1,0.03,0.05,0), underD, x-1.9, y+0.02, z+k*0.235)); }
// satellite-guided 2000 lb bomb: 3.88 m, bare pointed nose, strakes round the middle, square tail kit
function jdam(x, y, z){ alongX(lathe([[0.09,-3.86],[0.13,-3.6],[0.19,-3.0],[0.2,-2.75],[0.226,-2.6],[0.228,-1.35],[0.21,-0.95],[0.16,-0.5],[0.1,-0.2],[0.045,-0.06],[0,-0.05]],20), bombM, x, y, z); alongX(cyl(0.02,0.04,0.08,10), steel, x-0.04, y, z); rings(x,y,z,0.231,[-1.0,-1.75,-2.6]); alongX(cyl(0.07,0.07,0.03,12), darkM, x-3.86, y, z);
  finSet(x-3.45, y, z, 4, PI/4, 0.1, [[0.34,0],[0.12,0.26],[-0.32,0.26],[-0.32,0]], 0.014, bombM); finSet(x-1.75, y, z, 4, PI/4, 0.22, [[0.55,0],[0.42,0.06],[-0.55,0.06],[-0.6,0]], 0.014, underD); add(box(1.9,0.03,0.05,0), underD, x-1.95, y+0.225, z+0.05); }
// long penetrator bomb: 5.6 m, 0.37 m body, laser seeker, nose vanes and folding tail
function buster(x, y, z){ alongX(lathe([[0.09,-5.6],[0.16,-5.5],[0.19,-5.2],[0.19,-4.35],[0.185,-4.3],[0.185,-1.1],[0.17,-0.85],[0.13,-0.72]],22), bombM, x, y, z); alongX(lathe([[0.13,-0.74],[0.125,-0.45],[0.085,-0.36],[0.06,-0.3],[0.06,-0.16]],16), underD, x, y, z); alongX(lathe([[0.03,-0.17],[0.1,-0.17],[0.105,-0.05],[0.095,-0.05],[0.05,-0.12],[0,-0.05]],16), MD, x, y, z); add(new THREE.SphereGeometry(0.045,12,8), glassD, x-0.045, y, z); rings(x,y,z,0.19,[-1.3,-2.2,-3.4,-4.35]);
  finSet(x-0.56, y, z, 4, PI/4, 0.11, [[0.12,0],[-0.02,0.2],[-0.14,0.2],[-0.12,0]], 0.014, underD); finSet(x-5.0, y, z, 4, PI/4, 0.17, [[0.55,0],[0.1,0.3],[-0.42,0.3],[-0.5,0]], 0.018, underD); [-2.35,-3.1].forEach(d => add(box(0.09,0.08,0.05,0), steel, x+d, y+0.2, z)); }
const sway = (x,y,z,w) => [0.32,-0.32].forEach(d => [1,-1].forEach(k => { const m = add(box(0.035,0.12,0.016,0), steel, x+d, y-0.03, z+k*w); m.rotation.x = k*0.6; }));
pack(() => { add(box(2.2,0.1,0.2,0.03), under, X(11.4), 1.38, 0); sway(X(11.4),1.33,0,0.13); buster(X(8.6), 1.15, 0); }, 'bellyBomb');
[1,-1].forEach((sd,i) => { const W = WING[i], und = (s,b) => W.bot.pt(W.f(s,b),b).y;
  pack(() => [8.75,12.95].forEach(s => { add(box(1.0,0.14,0.13,0.02), under, X(s+1.9), 1.53, 2.06*sd); sway(X(s+1.9),1.49,2.06*sd,0.13); jdam(X(s), 1.26, 2.06*sd); }), 'bomb');
  pack(() => { const z = 3.45*sd; pylon(X(12.3), z, 2.9, und(12.6,3.45), 1.79, 0.62); spice(X(9.85), 1.5, z);
    [[-1,0.32],[1,0.32]].forEach(([k,d]) => { const zz = z+sd*k*d; add(box(1.3,0.09,0.34,0.02), pylM, X(12.0), 2.24, z+sd*k*0.16); add(box(2.3,0.08,0.09,0.02), MD, X(11.7), 2.17, zz); k < 0 ? amraam(X(9.75), 2.03, zz) : python(X(9.95), 2.03, zz); }); }, 'wingLoad');
  // targeting pod with its turret under the left duct, navigation pod under the right
  pack(() => { const z = 1.3*sd, y = 1.03; add(box(1.0,0.16,0.12,0.02), under, X(7.7), 1.23, z);
    if(sd < 0){ alongX(lathe([[0,-2.2],[0.1,-2.2],[0.15,-2.05],[0.17,-1.8],[0.17,-0.4],[0.155,-0.38]],20), under, X(6.6), y, z); alongX(cyl(0.158,0.158,0.03,20), darkM, X(6.98), y, z); const b = add(new THREE.SphereGeometry(0.165,20,14), underD, X(6.8), y, z); b.scale.x = 1.15; add(box(0.1,0.15,0.15,0.01), glassD, X(6.65), y, z); [-0.75,-1.2,-1.7].forEach(d => alongX(cyl(0.173,0.173,0.012,20), seamM, X(6.6)+d, y, z)); }
    else { alongX(lathe([[0,-1.9],[0.1,-1.9],[0.15,-1.75],[0.16,-1.5],[0.16,-0.25],[0.14,-0.08],[0.09,0],[0,0]],18), under, X(6.75), y, z); add(box(0.05,0.13,0.15,0.01), glassD, X(6.75), y+0.02, z); [-0.4,-0.9,-1.4].forEach(d => alongX(cyl(0.163,0.163,0.012,18), seamM, X(6.75)+d, y, z)); } }, 'sensorPod'); });

// ================= PAINT SCHEME AND SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, W = WING[i], I = INL[i], C = CFT[i], B = BOOM[i], q = (S,P,...o) => line(S, P.map(([s,a]) => [s,a*sd]), ...o), rv = (S,p,r,n,k=0.009) => rivets(S, [p[0],p[1]*sd],[r[0],r[1]*sd], n, k), pn = (S,a0,b0,a1,b1,m) => panel(S,a0,b0*sd,a1,b1*sd,m), arc = (S,s,a0,a1,m,w) => q(S, stations(a0,a1,0.12).map(a => [s,a]), m, w), hoop = (S,s,a0,a1,m,w) => line(S, stations(a0,a1,0.14).map(a => [s,a]), m, w);
  areas(F, 3.0, END, 0.15, 0.001, SPLIT, 0.07, (s,a) => [s,a*sd], [F1,F2].map(f => (s,a) => { const p = FP(Math.min(s,END),a); return f(s, (p.z+(2.3-p.y)*0.4)*sd); }), TWO);
  camoPod(I, 5.2, 17.4, -1.7, 1.94, 0.13); camoPod(C, 8.7, 15.4, -0.6, 1.9, 0.16); camoPod(B, 12.8, 18.95, -1.8, 1.8, 0.2);
  patch(C, rectQ(8.7,1.92,15.4,4.3), under, 0.003, 26, 14); patch(B, rectQ(12.8,1.85,18.95,4.4), under, 0.003, 20, 12);
  patch(W.bot, rectQ(0.004,1.02,0.994,6.5), under, 0.003, 14, 18, 2); camoWing(W.top, W, 8.4, 15.5, 1.02, 6.5, sd);
  [FIN[i].top,FIN[i].bot].forEach((S,n) => camoWing(S, FIN[i], 14.4, 18.55, 0.0, 3.05, 1, i?20:12));
  // forebody
  arc(F, 2.98, 0, PI, gapM, 0.018); rv(F,[3.06,0.05],[3.06,3.05],38); [3.5,4.2,4.9,5.7,6.5].forEach(s => arc(F, s, s < 3.7 ? 0.3 : 0.75, PI)); q(F, [[3.0,1.25],[7.0,1.2]]); q(F, [[3.0,2.15],[8.4,2.2]]); rv(F,[3.1,1.3],[6.9,1.25],46); rv(F,[3.1,2.08],[8.3,2.13],58);
  pn(F,3.6,1.35,4.1,1.75); pn(F,4.3,1.35,4.8,1.72,skinL); pn(F,3.12,1.35,3.42,1.8,skinL); pn(F,3.12,0.5,3.42,1.05); pn(F,3.6,1.85,4.1,2.1); pn(F,5.0,1.45,5.6,1.7); pn(F,3.15,2.3,3.45,2.85);
  [3.2,3.32,4.45,4.62].forEach(s => stick(cyl(0.013,0.013,0.012,8), steel, F, s, 1.4*sd, 0.008));
  // upper deck: joints, louvres, panels over the engines
  [8.3,9.3,10.4,11.5,12.6,13.7,14.8,15.9,16.9].forEach(s => arc(F, s, 0.02, 1.5)); q(F, [[8.2,0.5],[17.3,0.62]]); q(F, [[10.0,1.05],[17.3,1.05]]); rv(F,[8.3,0.55],[17.2,0.67],96); rv(F,[10.1,1.1],[17.2,1.1],78);
  [[10.5,11.4],[11.6,12.5],[12.7,13.6],[13.8,14.7],[14.9,15.8]].forEach(([a,b],n) => { pn(F,a+0.06,0.7,b-0.06,0.98, null); rv(F,[a+0.12,0.74],[b-0.12,0.74],10); }); vent(F, 13.2, 1.18*sd, 0.4, 0.2, 7); vent(F, 15.4, 0.85*sd, 0.5, 0.26, 8); vent(F, 16.4, 0.85*sd, 0.4, 0.24, 7); patch(F, rectQ(16.95,0.02*sd,END-0.01,1.35*sd), burnt, 0.009, 4, 12);
  // intakes: lip joint, louvres and bypass door on top, panels on the flank
  hoop(I, 5.42, -PI, PI, gapM, 0.018); [6.2,7.0,7.8,8.5].forEach(s => hoop(I, s, 0.1, PI)); [11.8,12.8,13.9,15.0,16.1,16.9].forEach(s => hoop(I, s, 1.7, PI*1.35)); line(I, stations(5.5,8.6,0.3).map(s => [s,1.2])); line(I, stations(5.5,8.6,0.3).map(s => [s,1.92])); rivets(I, [5.6,1.26],[8.5,1.26], 30, 0.009); rivets(I, [5.6,1.86],[8.5,1.86], 30, 0.009);
  pack(() => { vent(I, 7.15, 0, 1.3, 0.5, 14); }, 'louvre'); panel(I, 5.6,-0.6,6.3,0.6); panel(I, 6.3,1.3,6.95,1.8,skinL); panel(I, 7.1,1.3,7.7,1.8); panel(I, 15.2,2.2,15.9,2.9,underD); panel(I, 14.1,2.2,14.8,2.9); line(I, stations(11.8,17.2,0.4).map(s => [s,PI]), gapM, 0.02); rivets(I, [11.9,PI-0.12],[17.1,PI-0.12], 46, 0.009);
  // conformal tank: joints, fuel caps, lower rail
  [9.5,10.7,11.9,13.1,14.3].forEach(s => { hoop(C, s, -0.4, 3.0); rivets(C, [s+0.06,-0.3],[s+0.06,2.8], 26, 0.009); }); line(C, stations(8.9,15.2,0.5).map(s => [s,1.2]), seamM, 0.014); line(C, stations(8.9,15.2,0.5).map(s => [s,2.2]), seamM, 0.014); [10.1,12.5].forEach(s => { stick(cyl(0.065,0.065,0.012,14), steel, C, s, 0.55, 0.008); stick(cyl(0.038,0.038,0.012,10), gapM, C, s, 0.55, 0.013); }); line(C, stations(8.8,15.3,0.4).map(s => [s,-0.25]), gapM, 0.022); vent(C, 13.7, 1.6, 0.34, 0.2, 6);
  [14.2,15.6,17.0,18.3].forEach(s => hoop(B, s, 0.4, 3.0)); rivets(B, [14.3,1.3],[18.8,1.3], 40, 0.009);
  // wing
  const f = W.f, T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b);
  [T,Bt].forEach(S => { line(S, stations(1.9,6.3,0.4).map(b => [0.3/ch(b),b]), gapM, 0.018); const fl = b => 1-(1.32-0.14*b)/ch(b); line(S, stations(1.95,6.0,0.4).map(b => [fl(b),b]), gapM, 0.024); [1.95,3.95,6.0].forEach(b => line(S, [[fl(b),b],[0.995,b]], gapM, 0.02));
    [0.28,0.46,0.62].forEach(t => { line(S, stations(1.95,6.2,0.4).map(b => [Math.min(t,fl(b)-0.02),b])); rivets(S, [t+0.012,2.0],[t+0.012,b_(t)], 44, 0.009); }); [2.5,3.1,3.7,4.3,4.9,5.5,6.1].forEach(b => { const a = 0.32/ch(b), z = fl(b)-0.01; line(S, [[a,b],[z,b]]); rivets(S, [a+0.01,b+0.04],[z-0.01,b+0.04], Math.round(ch(b)*5), 0.009); }); });
  [[2.6,0.3],[3.8,0.48],[4.4,0.3],[5.0,0.48]].forEach(([b,t],n) => { loop(T, rectQ(t,b,t+0.13,b+0.42)); });
  [4.4,5.2,5.9,6.4].forEach(b => wick(W,b,0.13)); [2.4,3.3,4.5,5.5].forEach(b => { const p = Bt.pt(0.8,b), m = add(new THREE.SphereGeometry(1,12,8), underD, p.x, p.y-0.015, p.z); m.scale.set(0.36,0.05,0.05); });
  { const p = W.pt(0.1,6.5,0), n = add(new THREE.SphereGeometry(0.035,12,8), sd>0?grnL:redL, p.x,p.y,p.z+0.02*sd); n.scale.set(2.4,0.8,0.7); const r = W.pt(0.02,6.36,0); alongX(cyl(0.02,0.045,0.34,10), radomeM, r.x+0.08, r.y, r.z); }
  // fins: rudder, joints, stripe, number on the outer faces
  [FIN[i].top,FIN[i].bot].forEach((S,n) => { const V = FIN[i], c = b => V.te(b)-V.le(b), r = b => 1-(1.02-b*0.18)/c(b); line(S, stations(0.2,1.6,0.35).map(b => [r(b),b]), gapM, 0.022); [0.2,1.6].forEach(b => line(S, [[r(b),b],[0.995,b]], gapM, 0.02)); [0.45,0.95,1.45,1.95,2.45].forEach(b => { line(S, [[0.06,b],[b<1.6?r(b)-0.01:0.97,b]]); rivets(S, [0.09,b+0.04],[(b<1.6?r(b):0.95)-0.03,b+0.04], 20, 0.009); }); [0.12,0.36].forEach(t => { line(S, stations(0.25,2.9,0.35).map(b => [t,b])); rivets(S, [t+0.02,0.3],[t+0.02,2.85], 34, 0.009); });
    band(S, 2.62, 0.17); line(S, [[0.4,2.2],[0.75,2.2]], slime, 0.04, 0.013); if(!n) number(S, '217', V.f(i?16.45:16.95,1.3), 1.15, i?0.055:-0.055, 0.13, numM, 0.034); }); [1.0,1.9,2.6].forEach(b => wick(FIN[i],b,0.13));
  line(TIP[i], stations(0,2*PI,0.5).map(a => [17.2,a])); line(TIP[i], stations(0,2*PI,0.5).map(a => [18.5,a]));
  // slim team stripe on the cockpit side and the duct, small wingtip panels
  q(F, [[3.1,1.58],[5.15,1.56]], team, 0.07, 0.015, 0.15); line(I, stations(5.75,8.5,0.25).map(s => [s,1.5]), team, 0.075, 0.013, 0.2); line(C, stations(9.3,14.7,0.3).map(s => [s,1.38]), team, 0.075, 0.013, 0.2); band(T, 5.95, 0.2);
  // probes, formation lights, refuelling and step details
  { const p = F.pt(2.75,1.6*sd), n = F.nrm(2.75,1.6*sd), e = p.clone().addScaledVector(n,0.08); rod(p,e,0.013,steel,8); rod(e,e.clone().add(V3(0.3,0,0)),0.011,chrome,8,0.006); stick(cyl(0.035,0.035,0.05,10), underD, F, 3.5, 1.95*sd, 0); } line(F, [[4.4,sd*1.3],[5.0,sd*1.29]], slime, 0.04, 0.013); line(I, [[8.0,1.35],[8.5,1.35]], slime, 0.04, 0.013);
  [0.35,0.8].forEach(k => blade(F, 3.35, k*sd, 0.12, 0.13)); well(I, 9.7, 2.5, 11.3, 3.6, 6);
});
function b_(t){ return t > 0.6 ? 3.4 : t > 0.4 ? 5.6 : 6.1; }
// anti-glare panel, radome lightning strips, spine: speed brake, aerials, satellite dome, beacon
patch(F, rectQ(3.02,-0.42,3.72,0.42), M(0x34363a,{flatShading:false,roughness:0.95}), 0.0095); [0,PI/2,-PI/2].forEach(a => line(F, stations(0.4,2.8,0.3).map(s => [s,a]), seamM, 0.012)); line(F, [[3.0,PI],[8.4,PI]]);
loop(F, rectQ(8.75,-0.36,10.9,0.36), gapM, 0.026); [9.3,9.85,10.4].forEach(s => { line(F, stations(-0.34,0.34,0.17).map(a => [s,a])); rivets(F, [s+0.05,-0.32],[s+0.05,0.32], 14, 0.009); }); stick(box(0.5,0.05,0.09,0.02), skinD, F, 8.72, 0, 0.012, V3(-1,0,0));
blade(F, 11.5, 0, 0.22, 0.3); blade(F, 14.2, 0, 0.17, 0.26); stick(lathe([[0,0.11],[0.12,0.09],[0.2,0.045],[0.23,0]],24), radomeM, F, 12.6, 0, 0); stick(new THREE.SphereGeometry(0.05,14,8), redL, F, 13.3, 0, 0).scale.y = 0.6; blade(F, 3.9, PI, 0.15, 0.24); blade(F, 6.6, PI, 0.17, 0.26); stick(cyl(0.08,0.085,0.02,16), radomeM, F, 8.35, 0, 0.008);
// refuelling receptacle in the left glove, cannon port in the right
pack(() => { const G = WING[1].top; panel(G, 0.1,1.35,0.2,1.68, skinD); stick(box(0.3,0.02,0.12,0), darkM, G, 0.15, 1.52, 0.014); }, 'receptacle');
pack(() => { const p = V3(X(8.75),2.62,1.5); alongX(lathe([[0.02,-1.0],[0.09,-0.75],[0.12,-0.3],[0.115,0.15],[0.085,0.32],[0.05,0.33]],16), skin, p.x+0.3, p.y, p.z); alongX(cyl(0.055,0.055,0.03,12), darkM, p.x+0.625, p.y, p.z); for(let k=0;k<5;k++) add(box(0.05,0.012,0.1,0), darkM, p.x+0.3-k*0.09, p.y+0.115, p.z); }, 'gun');
{ const h = V3(X(16.3),1.86,0), e = V3(X(17.9),1.93,0); rod(h, e, 0.035, steel, 10); add(box(0.18,0.09,0.1,0.02), darkM, e.x, e.y, 0); }
[4.0,4.3].forEach((d,k) => [1,-1].forEach(e => { const p = CAN.pt(5.5+k*1.6, e*0.99); add(box(0.12,0.03,0.04,0.006), steel, p.x, p.y+0.02, p.z+e*0.02); }));
}});
