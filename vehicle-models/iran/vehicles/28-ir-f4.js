// F-4E Phantom II: 19.2 m long, 11.7 m span over the bent wing tips, 5.02 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// NOZZLE EXIT CENTRES (x, y, z): (-5.45, 1.80, +0.58 / -0.58)   exit radius 0.40
// TAILPLANE HINGE ('stab'): spanwise axis (parallel to z) through x -7.25, y 2.53, starting at z = +0.40 / -0.40 (the planes droop 23 degrees)
// WEAPON POINTS: cannon muzzle under the nose (8.84, 1.44, 0); guided missile noses (2.35, 1.30, +1.92 / -1.92, three a side); bomb noses (1.05, 1.18, +3.38 / -3.38) and (-1.35, 1.18, +3.38 / -3.38), three in each cluster
registerVehicle({ id:'ir-f4', name:'F-4E Phantom II', nation:'Iran', role:'Heavy strike fighter-bomber', build(K){
const XN = 9.5, X = s => XN - s, PETALS = 16, TOOTH = 0.008;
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
// angle on the hull for a given height (side) or distance out (top / bottom)
const angAtY = (pt,s,y,a0=0,a1=PI) => { let lo = a0, hi = a1; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).y > y ? lo = m : hi = m; } return (lo+hi)/2; };
const topA = (pt,s,z) => { let lo = 0, hi = PI/2; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z < z ? lo = m : hi = m; } return (lo+hi)/2; };
const botA = (pt,s,z) => { let lo = PI/2, hi = PI; for(let i=0;i<24;i++){ const m = (lo+hi)/2; pt(s,m).z > z ? lo = m : hi = m; } return (lo+hi)/2; };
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
}
// ---------------- paint: "Asia Minor" tan, brown and dark green in wavy patches over pale grey ----------------
const sat = {flatShading:false, roughness:0.68};
const camoA = paint('#644a30', sat), camoB = paint('#4b563c', sat), under = paint('#b7bab8', sat), underD = paint('#8f9392', sat), radomeM = paint('#26272a', {flatShading:false, roughness:0.55}), numM = M('#2b2620', {flatShading:false, roughness:0.8}), blackM = M(0x2a2a2b, {flatShading:false, roughness:0.8}), bareM = M(0x69635c, {flatShading:false, roughness:0.42, metalness:0.55}), bareD = M(0x55504b, {flatShading:false, roughness:0.5, metalness:0.5}), bombM = paint('#565b41', sat);
// bands of brown and green take turns along a slanting line, bent hard by slow noise, so every part shows all three paints
const phase = (s,z) => (s*0.95-z*0.45)/5.2+1.2*(noise(s/2.7+41.4, z/2.6+17.7, 9.3)-0.5)+0.16*(noise(s/1.1+3, z/1.1+19, 8.5)-0.5);
const F1 = (s,z) => Math.cos(2*PI*(phase(s,z)+0.72))-0.40+0.5*(noise(s/2.2+31, z/2.2+5, 2.2)-0.5), F2 = (s,z) => Math.cos(2*PI*(phase(s,z)+0.22))-0.32+0.5*(noise(s/2.2+71, z/2.2+25, 6.2)-0.5);
const TWO = [camoA, camoB], hgt = p => p.z+(2.7-p.y)*0.55*Math.sign(p.z||1);
const camoPod = (S,s0,s1,a0,a1,da=0.2) => areas(S, s0, s1, 0.14, a0, a1, da, (s,a) => [s,a], [F1,F2].map(f => (s,a) => f(s, hgt(S.pt(s,a)))), TWO);
// wing skins are painted on a grid that is dense at the nose and follows the outline exactly
const camoWing = (S,W,b0,b1,sd,o=0,dz=0,cut=null) => { const n = Math.ceil(Math.max(W.te(b0)-W.le(b0), W.te(b1)-W.le(b1))/0.13)+8, T = u => 0.994*Math.pow(Math.max(0,u),1.7); areas(S, 0, 1, 1/n, b0, b1, b1-b0 < 2 ? 0.065 : 0.13, (u,b) => [T(u),b], [F1,F2].map(f => (u,b) => { const s = lerp(W.le(b),W.te(b),T(u)); return f(s+o, (b+dz)*sd)-(cut ? cut(s,b) : 0); }), TWO); };

// ================= BODY: drooped nose, two seats high up, wide shoulders over two engines =================
const LIP = 5.35, JOIN = 7.0, END = 14.0;
const yc = pchip([[0,1.8],[0.9,1.88],[2.5,2.05],[4.5,2.19],[7,2.25],[10,2.25],[14,2.2]]);
const cw = pchip([[0,0.004],[0.03,0.05],[0.12,0.1],[0.4,0.2],[0.9,0.315],[1.6,0.425],[2.5,0.525],[3.5,0.59],[5,0.63],[7,0.63],[10,0.6],[14,0.5]]);
const ct = pchip([[0,0.004],[0.03,0.05],[0.12,0.1],[0.4,0.19],[0.9,0.3],[1.6,0.41],[2.5,0.51],[3.5,0.6],[5,0.7],[7,0.76],[10,0.68],[14,0.55]]);
const cb = pchip([[0,0.004],[0.03,0.05],[0.12,0.1],[0.4,0.2],[0.9,0.33],[1.6,0.46],[2.5,0.58],[3.5,0.68],[5,0.78],[7,0.83],[10,0.82],[12.5,0.72],[14,0.55]]);
const cn = pchip([[0,2],[2,2.1],[4,2.4],[7,2.5],[14,2.3]]);
const Iz = pchip([[4.9,0.99],[5.8,0.95],[7.5,0.86],[10,0.72],[12.5,0.63],[14,0.58]]), Iw = pchip([[4.9,0.33],[5.8,0.37],[7.5,0.46],[10,0.52],[12.5,0.52],[14,0.475]]), Ih = pchip([[4.9,0.55],[5.8,0.59],[7.5,0.64],[10,0.64],[12.5,0.55],[14,0.48]]), Iy = pchip([[4.9,2.15],[7.5,2.12],[10,2.0],[12.5,1.86],[14,1.8]]), In = pchip([[4.9,3.2],[7.5,3],[11,2.4],[14,2.05]]);
const Cs = s => ({z:0, y:yc(s), w:cw(s), ht:ct(s), hb:cb(s), n:cn(s)}), Is = s => ({z:Iz(s), y:Iy(s), w:Iw(s), ht:Ih(s), hb:Ih(s), n:In(s)});
const RC = radii(0, JOIN+0.3, 0.06, yc, s => [[Cs(s),0]]), RU = radii(LIP, END, 0.07, yc, s => [[Cs(s),0],[Is(s),lerp(0.03,0.45,cl01((s-LIP)/2.6))]]);
const FP = hullPt(RC, yc), BP = hullPt(RU, yc), F = hullSkin(FP), Bd = hullSkin(BP), A = angles(64, [[1.1,0.35,3],[2.3,0.4,2]]), SPLIT = 2.0, IS_ = (P,s0) => (s,a) => P(s,a,0.012*cl01((s-s0)/0.1));
const topY = (s,z) => skinY(s < LIP ? FP : BP)(s,z);
hullPart(FP, [0,0.01,0.03,0.06,0.12,0.2,0.3,0.45,0.65,0.85,1.05,1.25], A, SPLIT, 'radome', radomeM, radomeM); hullPart(IS_(FP,1.25), stations(1.25,LIP+0.6,0.16), A, SPLIT, 'forebody', skin, under);
hullPart(IS_(BP,LIP), stations(LIP,END,0.16), A, SPLIT, 'body', skin, under); bulkhead(ringOf(A, a => BP(END,a)), burnt, false);
// gun fairing under the drooped nose, six-barrel muzzle in its mouth
const GUN = pod([[0.78,1.44,0,0.085,0.085],[0.95,1.445,0,0.125,0.125],[1.4,1.47,0,0.165,0.175],[2.2,1.53,0,0.19,0.2],[3.0,1.6,0,0.17,0.18],[3.8,1.68,0,0.06,0.08]], under, 1, 24, false); GUN.mesh.name = 'gunFairing';
pack(() => { alongX(cyl(0.075,0.075,0.02,16), darkM, X(0.88), 1.443, 0); for(let k=0;k<6;k++){ const a = k*PI/3; alongX(cyl(0.017,0.017,0.24,8), steel, X(0.78), 1.443+Math.cos(a)*0.045, Math.sin(a)*0.045); } alongX(cyl(0.065,0.065,0.02,16), steel, X(0.74), 1.443, 0); [1.55,1.75,1.95].forEach(s => [1,-1].forEach(k => stick(box(0.12,0.012,0.05,0), darkM, GUN, s, k*1.75, 0.006))); }, 'gun');
// tall side intakes with their ramps standing off the cockpit
const SCOOP = [1,-1].map(sd => { const pt = (s,a,d=0) => { const g = 1-0.06*cl01((s-6.1)/0.9), e = 2/In(s), c = Math.cos(a), n = Math.sin(a), y = Iy(s)+((Ih(s)+0.014)*g-d)*Math.sign(c)*Math.pow(Math.abs(c),e); return V3(X(s+0.16*(2.7-y)), y, sd*(Iz(s)+((Iw(s)+0.014)*g-d)*Math.sign(n)*Math.pow(Math.abs(n),e))); }, ring = (s,d) => Array.from({length:48},(_,j) => pt(s,2*PI*j/48,d));
  add(loft(stations(4.9,7.0,0.14).map(s => ring(s,0))), skin).name = 'scoop'; add(loft([ring(4.9,0), ring(4.875,0.012), ring(4.9,0.028)]), underD).name = 'lip'; add(loft([ring(4.9,0.028), ring(5.15,0.045)], {inward:true}), ductM); add(loft([ring(5.15,0.045), ring(5.33,0.05)], {inward:true}), darkM); bulkhead(ring(5.33,0.05), darkM, true);
  return surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); });
[1,-1].forEach(sd => { const sh = new THREE.Shape([[X(4.95),1.66],[X(4.2),1.74],[X(4.05),2.0],[X(4.05),2.4],[X(4.2),2.62],[X(4.95),2.66],[X(5.6),2.66],[X(5.6),1.66]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(sh, {depth:0.025, bevelEnabled:false}); const m = add(g, camoA, 0, 0, sd*0.715-0.0125); m.name = 'ramp'; [1.86,2.16,2.46].forEach(y => add(box(0.85,0.03,0.12,0), skinD, X(4.75), y, sd*0.655)); add(box(0.02,0.92,0.03,0), gapM, X(4.72), 2.17, sd*0.717);
  pack(() => { for(let r=0;r<9;r++) for(let c=0;c<4;c++){ const h = add(cyl(0.012,0.012,0.004,6), gapM, X(4.82+c*0.05), 1.85+r*0.08, sd*0.7295); h.rotation.x = PI/2; } }, 'rampHoles'); });

// ================= TANDEM CANOPIES, SPINE, TAIL BOOM =================
const CAN = canopy({ s0:2.55, s1:6.45, w: pchip([[2.55,0.03],[2.8,0.2],[3.2,0.35],[3.8,0.45],[4.6,0.48],[5.5,0.47],[6.1,0.43],[6.45,0.38]]), top: pchip([[2.55,2.57],[2.9,2.83],[3.3,3.08],[3.8,3.27],[4.5,3.36],[5.3,3.38],[5.9,3.33],[6.45,3.2]]), bows:[[3.35,0.1],[4.62,0.1],[4.92,0.2]], cord:[], sill:0.09 }, topY);
const SPI = pod([[6.35,2.74,0,0.42,0.5,2.3],[6.6,2.74,0,0.41,0.485,2.4],[7.6,2.7,0,0.41,0.44,2.6],[9.5,2.65,0,0.4,0.4,2.6],[12,2.62,0,0.34,0.36,2.4],[14.2,2.66,0,0.22,0.28,2.2],[15,2.68,0,0.12,0.2]], skin, 1, 32); SPI.mesh.name = 'spine';
const BOOM = pod([[11.6,2.4,0,0.3,0.3],[12.6,2.42,0,0.5,0.42,2.4],[14,2.43,0,0.52,0.42,2.6],[15.4,2.48,0,0.4,0.37,2.5],[16.8,2.55,0,0.28,0.31,2.3],[18.0,2.61,0,0.16,0.23,2.2],[18.45,2.63,0,0.1,0.16,2]], skin, 1, 32); BOOM.mesh.name = 'tailBoom'; { const c = alongX(cyl(0.085,0.085,0.03,16), darkM, X(18.45), 2.63, 0); c.scale.z = 1; alongX(cyl(0.03,0.03,0.04,10), lamp, X(18.48), 2.7, 0); }

// ================= WINGS WITH TURNED-UP TIPS, DROOPED TAILPLANES, SWEPT FIN =================
const flat = (y,an) => sd => ({O:V3(XN,y,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd)});
const WY = 1.72, WLE = b => 5.5+b*1.252, WTE = b => 12.66+b*0.234, FOLD = 4.12, DIH = 12*PI/180;
const WING = [1,-1].map(sd => lifting({ name:'wing', ...flat(WY,0)(sd), n:16, le:[[0.7,WLE(0.7)],[FOLD,WLE(FOLD)]], te:[[0.7,WTE(0.7)],[FOLD,WTE(FOLD)]], th:[[0.7,0.42],[1.4,0.36],[FOLD,0.19]] }));
const TIPW = [1,-1].map(sd => lifting({ name:'outerWing', O:V3(XN,WY,FOLD*sd), B:V3(0,Math.sin(DIH),Math.cos(DIH)*sd), C:V3(0,Math.cos(DIH),-Math.sin(DIH)*sd), n:9, le:[[0.012,WLE(FOLD)-0.36],[1.62,WLE(5.74)-0.3],[1.74,WLE(5.86)-0.22],[1.775,WLE(5.86)+0.1]], te:[[0.012,WTE(FOLD)],[1.62,WTE(5.74)],[1.74,WTE(5.86)-0.03],[1.775,WTE(5.86)-0.18]], th:[[0.012,0.19],[1.62,0.085],[1.775,0.03]] }));
const AN = 23.25*PI/180, STAB = [1,-1].map(sd => { let c;
  pack(() => { c = lifting({ name:'stab', ...flat(2.7,AN)(sd), n:9, le:[[0.4,15.35],[2.78,17.4],[2.92,17.62]], te:[[0.4,17.62],[2.78,18.5],[2.92,18.46]], th:[[0.4,0.16],[1.5,0.1],[2.92,0.03]] });
    patch(c.bot, rectQ(0.004,0.41,0.994,2.91), under, 0.003, 14, 10, 2); camoWing(c.top, c, 0.41, 2.905, 1, 1.4);
    [c.top,c.bot].forEach(S => { patch(S, [[0.02,0.45],[0.985,0.45],[0.985,0.95],[0.02,1.02]], bareM, 0.0095, 10, 4); [1.35,1.85,2.35].forEach(b => { line(S, [[0.04,b],[0.97,b]]); rivets(S, [0.08,b+0.04],[0.95,b+0.04], 22, 0.009); }); [0.3,0.68].forEach(t => { line(S, stations(1.0,2.75,0.35).map(b => [t,b])); rivets(S, [t+0.02,1.05],[t+0.02,2.7], 24, 0.009); }); line(S, stations(1.0,2.7,0.35).map(b => [0.12,b]), gapM, 0.03); });
    [1.6,2.1,2.6].forEach(b => wick(c,b,0.12)); }, 'stab', 'stab'); return c; });
[1,-1].forEach(sd => rod(V3(X(16.75),2.56,0.2*sd), V3(X(16.75),2.53,0.44*sd), 0.09, steel, 16));
const FB = 2.75, FIN = lifting({ name:'fin', O:V3(XN,FB,0), B:V3(0,1,0), C:V3(0,0,1), n:14, le:[[-0.12,12.2],[0.16,13.55],[0.32,14.05],[2.1,17.1],[2.2,17.3]], te:[[-0.12,18.3],[0.16,18.32],[2.1,19.1],[2.2,19.12]], th:[[-0.12,0.3],[0.32,0.2],[2.2,0.075]] });
const CAP = pod([[16.95,4.97,0,0.012,0.015],[17.2,4.97,0,0.045,0.05],[17.8,4.97,0,0.05,0.05],[18.95,4.97,0,0.045,0.05],[19.22,4.97,0,0.03,0.035]], under, 1, 16); CAP.mesh.name = 'finCap'; add(new THREE.SphereGeometry(0.035,12,8), lamp, X(19.21), 4.97, 0);

// ================= EXHAUSTS under a bare metal tail =================
[1,-1].forEach(sd => { const g = add(lathe([[0.475,-0.02],[0.5,0.1],[0.49,0.3],[0.465,0.3],[0.44,-0.15]],40), bareD, X(14.12), 1.8, 0.58*sd); g.rotation.z = PI/2; nozzle(14.15, 14.95, 1.8, 0.58*sd, 0.46, 0.4); });

// ================= UNDERCARRIAGE =================
tag(() => { [1,-1].forEach(sd => { mainGear(10.6, 2.72, 0.39, 0.25, sd, 1.62); door(V3(X(10.6),1.58,2.95*sd), 0.75, 0.5, sd*0.16, 0); door(V3(X(10.2),1.58,1.5*sd), 0.9, 0.42, -sd*0.12, 0); door(V3(X(3.35),1.52,0.26*sd), 1.0, 0.4, sd*0.12, 0); });
  noseGear(3.7, 0.24, 0.14, true, 1.55, -0.65); }, 'gear');

// ================= STORES =================
const mslW = M(0xb9bab4, {flatShading:false, roughness:0.5});
// 500 lb bomb, 2.2 m; x = nose tip
function bomb(x, y, z){ alongX(lathe([[0,-2.2],[0.05,-2.19],[0.07,-2.0],[0.11,-1.65],[0.136,-1.35],[0.137,-0.7],[0.118,-0.4],[0.07,-0.14],[0.035,-0.05]],18), bombM, x, y, z).name = 'bomb'; alongX(cyl(0.02,0.035,0.07,10), steel, x-0.03, y, z); [-0.7,-1.3].forEach(d => alongX(cyl(0.139,0.139,0.02,18), MD, x+d, y, z)); alongX(cyl(0.1235,0.1185,0.05,18), mats.brass, x-0.43, y, z); finSet(x-1.95, y, z, 4, PI/4, 0.05, [[0.28,0.02],[0.1,0.15],[-0.22,0.15],[-0.22,0]], 0.012, bombM); [-0.8,-1.15].forEach(d => add(box(0.06,0.05,0.035,0), steel, x+d, y+0.145, z)); }
// television-guided missile, 2.5 m, 0.30 m body, four long delta wings, glass nose
function mav(x, y, z){ alongX(lathe([[0.1,-2.49],[0.145,-2.45],[0.152,-2.3],[0.152,-0.36],[0.147,-0.2],[0.128,-0.09]],20), mslW, x, y, z).name = 'missile'; add(new THREE.SphereGeometry(0.128,18,10), glassD, x-0.1, y, z); alongX(cyl(0.15,0.15,0.03,20), MD, x-0.22, y, z); [-0.6,-1.3,-2.0].forEach(d => alongX(cyl(0.154,0.154,0.014,20), MD, x+d, y, z)); alongX(cyl(0.08,0.08,0.03,12), darkM, x-2.49, y, z);
  finSet(x-1.75, y, z, 4, PI/4, 0.146, [[0.85,0],[-0.42,0.21],[-0.45,0.21],[-0.45,0]], 0.014, mslW); finSet(x-2.32, y, z, 4, PI/4, 0.146, [[0.08,0],[0.06,0.19],[-0.1,0.19],[-0.1,0]], 0.014, MD); }
// long radar missile half sunk in the belly
function sparrow(x, y, z){ alongX(lathe([[0.06,-3.66],[0.1,-3.6],[0.1015,-0.7],[0.085,-0.35],[0.045,-0.08],[0,0]],16), mslW, x, y, z).name = 'missile'; [-0.72,-1.3,-2.2].forEach(d => alongX(cyl(0.104,0.104,0.02,16), MD, x+d, y, z)); finSet(x-1.7, y, z, 4, PI/4, 0.09, [[0.3,0],[-0.02,0.36],[-0.1,0.36],[-0.1,0]], 0.013, mslW); finSet(x-3.4, y, z, 4, PI/4, 0.09, [[0.22,0],[-0.02,0.24],[-0.16,0.24],[-0.16,0]], 0.013, mslW); }
[1,-1].forEach((sd,i) => { const W = WING[i], und = (s,b) => W.bot.pt(W.f(s,b),b).y;
  pack(() => { const z = 3.38*sd; pylon(X(11.2), z, 1.9, und(11.2,3.38), 1.4, 0.95); add(box(4.6,0.1,0.13,0.03), pylM, X(10.75), 1.36, z); [8.45,10.85].forEach(s => { [0.17,-0.17].forEach(k => { bomb(X(s), 1.24, z+k); add(box(0.6,0.05,0.1,0.01), pylM, X(s+1.0), 1.33, z+k*0.6); }); bomb(X(s+0.12), 1.07, z); }); }, 'bomb');
  pack(() => { const z = 1.92*sd; pylon(X(9.4), z, 2.5, und(9.8,1.92), 1.46, 1.0); add(box(2.3,0.1,0.13,0.03), MD, X(8.7), 1.42, z); [0.2,-0.2].forEach(k => { add(box(1.7,0.06,0.07,0.01), MD, X(8.6), 1.42, z+k*0.85); mav(X(7.15), 1.33, z+k); }); mav(X(7.3), 1.12, z); }, 'missileRack');
  pack(() => { sparrow(X(9.3), 1.36, 0.5*sd); }, 'bellyMissile'); });

// ================= PAINT SCHEME AND SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, W = WING[i], Q = TIPW[i], SC = SCOOP[i], q = (S,P,...o) => line(S, P.map(([s,a]) => [s,a*sd]), ...o), rv = (S,p,r,n,k=0.009) => rivets(S, [p[0],p[1]*sd],[r[0],r[1]*sd], n, k), pn = (S,a0,b0,a1,b1,m) => panel(S,a0,b0*sd,a1,b1*sd,m), arc = (S,s,a0,a1,m,w) => q(S, stations(a0,a1,0.12).map(a => [s,a]), m, w), fld = P => [F1,F2].map(f => (s,a) => f(s, hgt(P(s,a*sd)))), mir = (s,a) => [s,a*sd];
  areas(F, 1.26, LIP, 0.14, 0.001, SPLIT, 0.07, mir, fld(FP), TWO); areas(Bd, LIP+0.01, END, 0.14, 0.001, SPLIT, 0.06, mir, fld(BP), TWO); camoPod(SC, 4.91, 6.98, -PI*0.36, PI*0.64, 0.1);
  { const V = SC; patch(V, rectQ(4.91,PI*0.64,6.98,PI*1.3), under, 0.003, 12, 12); }
  patch(W.bot, rectQ(0.004,0.75,0.994,FOLD-0.01), under, 0.003, 14, 14, 2); camoWing(W.top, W, 0.75, FOLD-0.005, sd); patch(Q.bot, rectQ(0.004,0.02,0.994,1.77), under, 0.003, 14, 8, 2); camoWing(Q.top, Q, 0.016, 1.77, sd, 0, FOLD);
  camoWing(i ? FIN.bot : FIN.top, FIN, 0.0, 2.17, 1, i?15.5:11, 2, (s,b) => 1.5*Math.exp(-(((b-0.98-0.13*Math.sin(s*2.1))/0.34)**2)));
  // forebody
  arc(F, 1.25, 0, PI, gapM, 0.018); rv(F,[1.33,0.05],[1.33,3.05],34); [1.8,2.4,3.1,3.8,4.5].forEach(s => arc(F, s, s < 2.5 ? 0.05 : 0.8, PI)); q(F, [[1.3,1.2],[5.2,1.15]]); q(F, [[1.3,2.1],[5.2,2.2]]); rv(F,[1.4,1.25],[5.1,1.2],44); rv(F,[1.4,2.03],[5.1,2.13],44);
  pn(F,1.4,1.3,1.75,1.85); pn(F,1.88,1.3,2.33,1.85); pn(F,2.5,1.35,3.0,1.9); pn(F,1.4,0.4,1.75,1.0); pn(F,1.88,0.35,2.33,1.0); pn(F,3.2,1.5,3.7,1.95); [1.5,1.65,2.0,2.2].forEach(s => stick(cyl(0.013,0.013,0.012,8), steel, F, s, 1.42*sd, 0.008));
  // shoulders and flanks
  [6.7,7.6,8.6,9.6,10.6,11.6,12.6,13.4].forEach(s => arc(Bd, s, 0.4, PI)); [0.95,1.35,2.35].forEach(a => { q(Bd, stations(7.1,13.7,0.5).map(s => [s,a])); rv(Bd,[7.2,a+0.05],[13.6,a+0.05],66); }); [[7.7,8.5],[8.7,9.5],[9.7,10.5],[10.7,11.5],[11.7,12.5]].forEach(([a,b],n) => { pn(Bd,a+0.05,1.0,b-0.05,1.3,null); rv(Bd,[a+0.1,1.04],[b-0.1,1.04],9); }); vent(Bd, 8.9, 0.8*sd, 0.4, 0.2, 7); vent(Bd, 11.6, 0.78*sd, 0.4, 0.2, 7); vent(Bd, 12.95, 1.15*sd, 0.35, 0.22, 6);
  patch(Bd, rectQ(12.7,1.45*sd,END-0.01,PI*sd), bareM, 0.0085, 8, 14); arc(Bd, 13.4, 1.45, PI, gapM, 0.02);
  // intake: lip joint, auxiliary door, stencils, louvres
  [5.15,5.9,6.6].forEach(s => line(SC, stations(-0.4,PI*1.1,0.15).map(a => [s,a]), s < 5.3 ? gapM : seamM)); rivets(SC, [5.22,0.2],[5.22,2.8], 32, 0.009); [0.95,1.95].forEach(a => line(SC, stations(5.15,6.95,0.3).map(s => [s,a]))); panel(SC, 5.3,1.1,5.8,1.8); panel(SC, 6.0,1.1,6.5,1.8,null); vent(SC, 5.6, 0.1, 0.45, 0.24, 7);
  // tail boom: scorched metal below, joints
  patch(BOOM, rectQ(12.7,1.9*sd,17.3,PI*sd), bareM, 0.008, 26, 10); camoPod2(BOOM, 12.0, 18.4, sd); [14.6,15.5,16.4,17.3].forEach(s => arc(BOOM, s, 0.3, s > 17 ? PI : 2.9, s > 17 ? gapM : seamM)); q(BOOM, stations(14.2,17.2,0.5).map(s => [s,1.86]), gapM, 0.02); rv(BOOM,[14.2,1.8],[17.2,1.8],40); rv(BOOM,[14.2,1.96],[17.2,1.96],40); [15.0,15.9,16.8].forEach(s => arc(BOOM, s, 1.95, PI, bareD, 0.03));
  // spine
  [7.2,8.2,9.2,10.2,11.2].forEach(s => arc(SPI, s, 0, 1.5)); q(SPI, [[6.6,0.6],[12.4,0.6]]); rv(SPI,[6.7,0.68],[12.3,0.68],58);
  // wing: flaps, ailerons, spoilers, fold line, dogtooth
  const f = W.f, T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b), fl = b => 1-0.85/ch(b);
  [T,Bt].forEach(S => { line(S, stations(1.35,4.05,0.3).map(b => [0.3/ch(b),b]), gapM, 0.018); line(S, stations(1.4,4.05,0.3).map(b => [fl(b),b]), gapM, 0.024); [1.4,2.85,4.05].forEach(b => line(S, [[fl(b),b],[0.995,b]], gapM, 0.02)); [0.3,0.45,0.6].forEach(t => { line(S, stations(1.4,4.05,0.4).map(b => [Math.min(t,fl(b)-0.02),b])); rivets(S, [t+0.012,1.45],[t+0.012,3.6], 34, 0.009); }); [1.9,2.4,2.9,3.4,3.85].forEach(b => { const a = 0.32/ch(b), z = fl(b)-0.01; line(S, [[a,b],[z,b]]); rivets(S, [a+0.01,b+0.04],[z-0.01,b+0.04], Math.round(ch(b)*5), 0.009); }); line(S, [[0.004,4.085],[0.996,4.085]], gapM, 0.035); });
  [[1.6,2.6],[2.65,3.6]].forEach(([a,b]) => loop(T, [[fl(a)-0.12,a],[fl(a)-0.012,a],[fl(b)-0.012,b],[fl(b)-0.13,b]], gapM, 0.02)); loop(Bt, [[0.42,1.6],[0.6,1.6],[0.6,2.3],[0.42,2.3]], gapM, 0.02);
  { const g = Q.top, c2 = b => Q.te(b)-Q.le(b); [Q.top,Q.bot].forEach(S => { line(S, stations(0.1,1.6,0.3).map(b => [0.26/c2(b),b]), gapM, 0.018); line(S, stations(0.1,1.6,0.3).map(b => [0.72,b])); [0.55,1.05,1.55].forEach(b => { line(S, [[0.04,b],[0.97,b]]); rivets(S, [0.1,b+0.04],[0.95,b+0.04], 16, 0.009); }); rivets(S, [0.05,0.06],[0.97,0.06], 26, 0.01); }); band(g, 1.38, 0.17); [0.6,1.1,1.5].forEach(b => wick(Q,b,0.12));
    const p = Q.pt(0.12,1.76,0), n = add(new THREE.SphereGeometry(0.035,12,8), sd>0?grnL:redL, p.x,p.y,p.z+0.012*sd); n.scale.set(2.4,0.8,0.7); }
  // fin: rudder, joints, stripe, number, air scoop
  { const S = i ? FIN.bot : FIN.top, c = b => FIN.te(b)-FIN.le(b), r = b => 1-(0.95-b*0.16)/c(b); line(S, stations(0.2,2.05,0.35).map(b => [r(b),b]), gapM, 0.022); line(S, [[r(0.2),0.2],[0.995,0.2]], gapM, 0.02); [0.45,0.9,1.35,1.75].forEach(b => { line(S, [[0.06,b],[r(b)-0.01,b]]); rivets(S, [0.09,b+0.04],[r(b)-0.03,b+0.04], 22, 0.009); }); [0.12,0.36].forEach(t => { line(S, stations(0.36,2.05,0.35).map(b => [t,b])); rivets(S, [t+0.02,0.4],[t+0.02,2.0], 28, 0.009); });
    band(S, 1.9, 0.15); number(S, '۷۲۹'.replace(/./g, d => d.charCodeAt(0)-1776), FIN.f(i?16.2:17.2,0.9), 0.8, i?0.062:-0.062, 0.19, numM, 0.05); }
  // slim team stripe on the nose and the duct
  q(F, stations(1.4,4.7,0.3).map(s => [s,1.5]), team, 0.07, 0.015, 0.15); line(SC, stations(5.25,6.9,0.25).map(s => [s,1.45]), team, 0.075, 0.013, 0.2);
  { const p = F.pt(1.5,1.7*sd), n = F.nrm(1.5,1.7*sd), e = p.clone().addScaledVector(n,0.07); rod(p,e,0.012,steel,8); rod(e,e.clone().add(V3(0.22,0,0)),0.01,chrome,8,0.006); } line(F, [[2.5,sd*1.22],[3.2,sd*1.2]], slime, 0.04, 0.013);
});
function camoPod2(S,s0,s1,sd){ areas(S, s0, s1, 0.14, 0.001, 1.88, 0.1, (s,a) => [s,a*sd], [F1,F2].map(f => (s,a) => f(s, hgt(S.pt(s,a*sd)))), TWO); }
camoPod(SPI, 6.36, 14.95, -1.9, 1.9, 0.12);
// anti-glare panel, aerials, beacon, refuelling door, nose probe, fin ram-air scoop, pitot boom on the fin
patch(F, rectQ(1.27,-0.45,2.65,0.45), blackM, 0.0095, 10, 9); line(F, [[1.3,PI],[5.2,PI]]); pack(() => { alongX(cyl(0.012,0.03,0.12,10), steel, X(-0.03), 1.8, 0); }, 'probe');
blade(SPI, 7.9, 0, 0.2, 0.28); blade(SPI, 10.7, 0, 0.16, 0.24); stick(new THREE.SphereGeometry(0.05,14,8), redL, SPI, 9.8, 0, 0).scale.y = 0.6; panel(SPI, 8.5,-0.35,9.1,0.35); loop(SPI, rectQ(8.62,-0.2,8.98,0.2), gapM, 0.018); [1.0,1.6,2.0].forEach(b => wick(FIN,b,0.1)); blade(F, 2.9, PI, 0.12, 0.2);
pack(() => { const p = FIN.pt(0.01,1.5,0); alongX(cyl(0.008,0.018,0.5,10), steel, p.x+0.2, p.y, 0); const g = FIN.pt(0.02,0.36,0); alongX(lathe([[0.02,-0.9],[0.1,-0.5],[0.12,-0.1],[0.11,0],[0.09,0],[0.08,-0.1]],16), skin, g.x+0.28, g.y-0.1, 0); alongX(cyl(0.085,0.085,0.02,14), darkM, g.x+0.24, g.y-0.1, 0); }, 'finProbe');
// arrester hook under the tail boom
{ const h = V3(X(14.4),1.98,0), e = V3(X(16.9),2.14,0); rod(h, e, 0.035, blackM, 10); rod(V3(X(16.6),2.13,0), V3(X(16.6),2.3,0), 0.03, steel, 8); add(box(0.18,0.09,0.1,0.02), darkM, e.x, e.y, 0); }
[1,-1].forEach(e => [3.9,5.6].forEach(s => { const p = CAN.pt(s, e*0.99); add(box(0.12,0.03,0.04,0.006), steel, p.x, p.y+0.02, p.z+e*0.02); }));
}});
