// Dassault-Breguet Super Etendard: 14.31 m long, 9.60 m span, 3.86 m high. Nose +X, up +Y, right +Z, metres, ground y = 0. s = metres aft of the nose tip.
// NOZZLE EXIT CENTRE (x, y, z): (-6.35, 1.90, 0)   exit radius 0.35
// WEAPON POINT: nose of the big anti-ship missile under the right wing (2.36, 1.12, +2.45)
registerVehicle({ id:'fr-super-etendard', name:'Super Étendard', nation:'France', role:'Carrier strike jet with one anti-ship missile', build(K){
const XN = 7.155, X = s => XN - s, PETALS = 16;
const SKIN = 0x3f4c5b, SKINL = 0x475565, SKIND = 0x37434f, RAM = 0x3a4653, SEAM = 0x262f39, FAST = 0x33404c, GLASS = 0x191f25;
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
const nozM   = M(0x4e4e4d, {flatShading:false, roughness:0.45, metalness:0.55}), nozL = M(0x626160, {flatShading:false, roughness:0.4, metalness:0.55}), nozD = M(0x221f1c, {flatShading:false, roughness:0.85}), burnt = M(0x383736, {flatShading:false, roughness:0.7, metalness:0.3});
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
  ax(cyl(r0-0.06,r0-0.06,0.03,28), burnt, xt); ax(cyl(r0*0.285,0.03,0.4,18), burnt, xt+0.2);
  [r0*0.36,r0*0.57].forEach(r => { const t = add(new THREE.TorusGeometry(r,0.016,6,28), nozD, X(xt+0.05), y, z); t.rotation.y = PI/2; });
  for(let i=0;i<12;i++){ const a = 2*PI*i/12, D = V3(0,Math.cos(a),Math.sin(a)), c = V3(X(xt+0.04),y,z); rod(c.clone().addScaledVector(D,r0*0.21), c.clone().addScaledVector(D,r0-0.08), 0.011, nozD, 5); }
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
// the same on a thin surface, following its chord so the edges stay clean
function areasT(S, W, b0, b1, field, mat, nt=0.045, db=0.12){ areas(S, 0.004, 0.994, nt, b0, b1, db, (t,b) => [t,b], [(t,b) => field(lerp(W.le(b),W.te(b),t), b)], [mat]); }
const onWing = W => (s,b) => [Math.max(0.004, Math.min(0.994, W.f(s,b))), b];
const SEG = {1:[[0.2,1.6],[0.6,2],[0.6,0]], 6:[[1,1.8],[0.7,2],[0.2,2],[0,1.6],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.75,1.1],[0,1]], 8:[[0.2,1.1],[0,1.4],[0,1.8],[0.25,2],[0.75,2],[1,1.8],[1,1.4],[0.8,1.1],[0.2,1.1],[0,0.8],[0,0.3],[0.25,0],[0.75,0],[1,0.3],[1,0.8],[0.8,1.1]], 0:[[0,0],[1,0],[1,2],[0,2],[0,0]], 2:[[0,1.7],[0.2,2],[0.8,2],[1,1.7],[1,1.2],[0,0],[1,0]], 3:[[0,2],[1,2],[0.45,1.2],[0.8,1.15],[1,0.9],[1,0.3],[0.8,0],[0.2,0],[0,0.3]], 4:[[0.8,0],[0.8,2],[0,0.6],[1,0.6]], 5:[[1,2],[0.1,2],[0,1.1],[0.7,1.2],[1,0.9],[1,0.3],[0.7,0],[0,0]], 7:[[0,2],[1,2],[0.35,0]]};
// plain stencilled aircraft number; ds along s per unit, db per unit upwards
function number(S, txt, s, b, ds, db, mat, w){ [...txt].forEach((c,i) => line(S, SEG[c].map(([x,y]) => [s+ds*(x+i*1.55), b+db*y]), mat, w, 0.0125, 0.1)); }

// ---------------- stores ----------------
const MW = M(0x9fa3a3, {flatShading:false, roughness:0.55}), MD = M(0x666b6d, {flatShading:false, roughness:0.6}), pylM = paint(SKIND, {flatShading:false, roughness:0.66});
const alongX = (g, mat, x, y, z) => { const m = add(g, mat, x, y, z); m.rotation.z = -PI/2; return m; };
function finSet(x, y, z, n, a0, r, pts, th, mat){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); for(let i=0;i<n;i++){ const a = a0+2*PI*i/n, g = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:false}); g.translate(0,r,-th/2); g.rotateX(a); add(g, mat, x, y, z); } }
// MICA: 3.10 m long, 0.16 m body. x = nose tip; ir = infra-red seeker with a glass nose, otherwise a pointed radome
function mica(x, y, z, ir){
  alongX(lathe([[0.06,-3.1],[0.062,-3.02],[0.08,-2.95],[0.08,-0.46]].concat(ir ? [[0.076,-0.3],[0.062,-0.1],[0.045,-0.03],[0,0]] : [[0.074,-0.36],[0.055,-0.2],[0.03,-0.07],[0,0]]),16), MW, x, y, z);
  alongX(lathe(ir ? [[0.0635,-0.1],[0.046,-0.028],[0,0.003]] : [[0.0812,-0.46],[0.0752,-0.36],[0.0562,-0.2],[0.031,-0.07],[0,0.002]],16), ir ? glassD : MD, x, y, z);
  [-0.62,-1.05,-2.55].forEach(d => alongX(cyl(0.082,0.082,0.025,16), MD, x+d, y, z)); alongX(cyl(0.05,0.05,0.03,12), darkM, x-3.1, y, z);
  finSet(x-1.62, y, z, 4, PI/4, 0.075, [[0.72,0],[0.5,0.085],[-0.62,0.085],[-0.62,0]], 0.012, MW); finSet(x-2.86, y, z, 4, PI/4, 0.075, [[0.2,0],[0.0,0.17],[-0.2,0.17],[-0.17,0]], 0.012, MW); }
// Meteor: 3.65 m long, 0.18 m body, two ramjet intakes under the rear half
function meteor(x, y, z){
  alongX(lathe([[0.07,-3.65],[0.089,-3.55],[0.089,-0.52],[0.08,-0.34],[0.058,-0.17],[0.028,-0.05],[0,0]],16), MW, x, y, z); alongX(lathe([[0.0902,-0.52],[0.0812,-0.34],[0.0592,-0.17],[0.029,-0.05],[0,0.002]],16), MD, x, y, z);
  [-0.8,-1.3,-2.3].forEach(d => alongX(cyl(0.091,0.091,0.025,16), MD, x+d, y, z)); alongX(cyl(0.06,0.06,0.03,12), darkM, x-3.65, y, z);
  [1,-1].forEach(k => { const m = add(box(1.75,0.085,0.1,0.015), MW, x-2.5, y-0.085, z+k*0.095); m.rotation.x = k*0.75; const f = add(box(0.02,0.06,0.075,0), darkM, x-1.62, y-0.085, z+k*0.095); f.rotation.x = k*0.75; });
  finSet(x-3.4, y, z, 4, PI/4, 0.085, [[0.2,0],[0,0.2],[-0.17,0.2],[-0.17,0]], 0.012, MW); }
// Magic 2: 2.75 m long, 0.157 m body, double rows of nose fins
function magic(x, y, z){
  alongX(lathe([[0.055,-2.75],[0.0785,-2.68],[0.0785,-0.3],[0.07,-0.14],[0.05,-0.04],[0,0]],16), MW, x, y, z); alongX(lathe([[0.0712,-0.142],[0.051,-0.04],[0,0.002]],14), glassD, x, y, z);
  [-0.72,-1.1,-2.0].forEach(d => alongX(cyl(0.0805,0.0805,0.025,16), MD, x+d, y, z)); alongX(cyl(0.045,0.045,0.03,12), darkM, x-2.75, y, z);
  finSet(x-0.42, y, z, 4, PI/4, 0.074, [[0.07,0],[-0.01,0.07],[-0.06,0.07],[-0.06,0]], 0.01, MD); finSet(x-0.62, y, z, 4, PI/4, 0.074, [[0.1,0],[0.04,0.09],[-0.06,0.17],[-0.1,0.17],[-0.08,0]], 0.012, MW); finSet(x-2.42, y, z, 4, PI/4, 0.074, [[0.3,0],[0.02,0.2],[-0.24,0.2],[-0.24,0]], 0.012, MW); }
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
function edist(p, z, y){ const dz = Math.abs(Math.abs(z)-p.z), dy = y-p.y, h = dy > 0 ? p.ht : p.hb, ay = Math.abs(dy), n = p.n, u = Math.pow(dz/p.w,n)+Math.pow(ay/h,n); if(u < 1e-6) return -Math.min(p.w,h);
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
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => [s,q]), m, w, 0.013, 0.05);
  arch(c.s1-0.05, 0.09, frameM); c.bows.forEach(([s,w]) => arch(s, w, frameM)); (c.cord||[]).forEach(s => arch(s, 0.012, gapM));
  return S;
}
// paint shapes
const shape = (s,b,o) => noise(s/2.6+o, b/1.7+3.3, o*1.7, true)*0.75+noise(s/1.05+o*3, b/0.95+9, 4.5, true)*0.25;
const id = (s,b) => [s,b];
const under = paint(0x6d7a85, {flatShading:false, roughness:0.62}), underD = paint(0x626f7a, {flatShading:false, roughness:0.64}), diel = paint(0x2a2f35, {flatShading:false, roughness:0.6});
const misW = paint(0xd2d3cd, {flatShading:false, roughness:0.5}), misG = paint(0x8a9194, {flatShading:false, roughness:0.55}), misD = paint(0x4a5054, {flatShading:false, roughness:0.6});
// ================= BODY: drooped radome, half-round intakes behind the cockpit, waisted fuselage, one tailpipe =================
const LIP = 4.62, JOIN = 6.9, END = 12.95;
const yc = pchip([[0,1.6],[0.6,1.64],[1.6,1.74],[3,1.84],[5,1.88],[9,1.88],[12,1.9],[12.95,1.9]]);
const cw = pchip([[0,0.015],[0.05,0.06],[0.25,0.15],[0.7,0.28],[1.3,0.375],[2,0.44],[3,0.5],[4.6,0.54],[7,0.56],[9.5,0.55],[11,0.52],[12.95,0.43]]);
const ct = pchip([[0,0.015],[0.05,0.06],[0.25,0.14],[0.7,0.26],[1.3,0.36],[2,0.45],[3,0.55],[4.6,0.62],[7,0.62],[9.5,0.58],[11,0.52],[12.95,0.43]]);
const cb = pchip([[0,0.015],[0.05,0.06],[0.25,0.15],[0.7,0.3],[1.3,0.43],[2,0.54],[3,0.62],[4.6,0.66],[8,0.68],[10,0.62],[11.5,0.52],[12.95,0.43]]);
const cn = pchip([[0,2],[2,2.1],[4,2.35],[8,2.4],[11,2.1],[12.95,2]]);
const Iz = pchip([[4.62,0.57],[6,0.55],[8,0.48],[10,0.3],[12.95,0]]), Iw = pchip([[4.62,0.3],[5.4,0.33],[7,0.34],[9,0.27],[10.5,0.2],[12.95,0.05]]), Ih = pchip([[4.62,0.48],[5.4,0.53],[7,0.55],[9,0.52],[10.5,0.42],[12.95,0.1]]), Iy = pchip([[4.62,1.96],[8,1.92],[12.95,1.9]]);
const Cs = s => ({z:0, y:yc(s), w:cw(s), ht:ct(s), hb:cb(s), n:cn(s)}), Is = s => ({z:Iz(s), y:Iy(s), w:Iw(s), ht:Ih(s), hb:Ih(s), n:2.3});
const RC = radii(0, JOIN+0.3, 0.05, yc, s => [[Cs(s),0]]), RU = radii(LIP, END, 0.06, yc, s => [[Cs(s),0],[Is(s),lerp(0.02,0.24,cl01((s-LIP)/3))]]);
const FP = hullPt(RC, yc), BP = hullPt(RU, yc), F = hullSkin(FP), Bd = hullSkin(BP), A = angles(64, [[1.3,0.2,3]]), SPLIT = 1.95;
const topY = (s,z) => skinY(s < LIP ? FP : BP)(s,z);
hullPart(FP, [0,0.012,0.03,0.07,0.13,0.22,0.36,0.55].concat(stations(0.7,LIP,0.17)), A, SPLIT, 'forebody', skin, under); hullPart((s,a) => FP(s,a,0.02), stations(LIP,JOIN+0.2,0.2), A, SPLIT, 'forebody', skin, underD);
hullPart(BP, stations(LIP,LIP+1.4,0.1).concat(stations(LIP+1.6,END,0.17)), A, SPLIT, 'body', skin, under);
{ const duct = (s,d) => ringOf(A, a => { const r0 = RU(s,a), rc = RC(s,a), t = cl01((r0-rc-0.01)/0.06); return BP(s, a, lerp(0.022, d, t)); });
  add(loft([ringOf(A, a => BP(LIP,a)), duct(LIP,0.02)]), skinL).name = 'lip'; add(loft([duct(LIP,0.02), duct(4.9,0.035), duct(5.3,0.05)], {inward:true}), ductM); add(loft([duct(5.3,0.05), duct(5.9,0.07), duct(6.6,0.09)], {inward:true}), darkM); bulkhead(duct(6.6,0.09), darkM, true); }
patch(F, rectQ(0.004,-PI+0.001,1.12,0), diel, 0.006, 14, 16); patch(F, rectQ(0.004,0,1.12,PI-0.001), diel, 0.006, 14, 16);
nozzle(12.92, 13.5, 1.9, 0, 0.415, 0.36);
canopy({ s0:2.35, s1:4.62, w: pchip([[2.35,0.04],[2.6,0.2],[3.0,0.33],[3.5,0.375],[4.1,0.35],[4.62,0.27]]), top: pchip([[2.35,2.2],[2.7,2.5],[3.1,2.72],[3.5,2.82],[4.0,2.81],[4.62,2.66]]), bows:[[3.02,0.075]], sill:0.065 }, topY);
const DOR = pod([[4.4,2.36,0,0.26,0.28],[4.9,2.38,0,0.29,0.24],[6,2.36,0,0.24,0.24],[8,2.34,0,0.17,0.2],[10,2.3,0,0.13,0.15],[11.4,2.26,0,0.06,0.08]], skin, 1, 26); DOR.mesh.name = 'spine';

// ================= WING, TAILPLANES, FIN =================
const AN = 0.061, flat = (y,an) => sd => ({O:V3(XN,y,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd)});
const WY = 1.78, LE = [[0.4,5.35],[0.7,5.8],[0.95,6.12],[3.18,8.32],[3.22,8.18],[4.55,9.5],[4.74,9.75],[4.81,10.05]], TE = [[0.4,9.75],[1.2,9.8],[4.55,10.72],[4.74,10.76],[4.81,10.74]], TH = [[0.4,0.27],[1.4,0.23],[3.2,0.13],[4.81,0.04]];
const WING = [1,-1].map(sd => lifting({ name:'wing', ...flat(WY,AN)(sd), n:14, le:LE, te:TE, th:TH }));
const FB = 2.12, FIN = lifting({ name:'fin', O:V3(XN,FB,0), B:V3(0,1,0), C:V3(0,0,1), n:12, le:[[-0.05,8.7],[0.1,9.2],[0.24,9.62],[1.55,12.2],[1.68,12.5],[1.74,12.85]], te:[[-0.05,12.95],[0.24,13.1],[1.55,14.22],[1.68,14.31],[1.74,14.3]], th:[[-0.05,0.3],[0.24,0.25],[1.55,0.1],[1.74,0.04]] });
const TP = [1,-1].map(sd => { let c; pack(() => { c = lifting({ name:'tailplane', ...flat(FB+0.62,-0.0)(sd), n:8, le:[[0.03,11.35],[0.2,11.55],[1.62,12.95],[1.76,13.15],[1.8,13.35]], te:[[0.03,12.95],[0.2,13.02],[1.62,13.82],[1.8,13.86]], th:[[0.03,0.13],[1.8,0.03]] });
  [c.top,c.bot].forEach((S,n) => { if(n) patch(S, rectQ(0.02,0.08,0.98,1.76), under, 0.0035, 10, 8); edgeBand(S, c, 0.07, ramM, 0.2, 1.7); [0.5,0.9,1.3].forEach(b => { line(S, [[0.08,b],[0.985,b]]); rivets(S, [0.1,b+0.04],[0.95,b+0.04], 12, 0.008); }); line(S, stations(0.2,1.66,0.3).map(b => [0.7,b]), gapM, 0.018); rivets(S, [0.4,0.2],[0.4,1.6], 18, 0.008); }); }, 'tailplane'); return c; });
{ const B = pod([[10.9,FB+0.62,0,0.02,0.02],[11.3,FB+0.62,0,0.11,0.1],[12.6,FB+0.62,0,0.12,0.11],[13.3,FB+0.62,0,0.02,0.02]], skinD, 1, 20); B.mesh.name = 'tailJoint'; }
// brake parachute fairing and arrester hook under the tail
pod([[12.1,2.36,0,0.02,0.02],[12.6,2.36,0,0.12,0.12],[13.3,2.37,0,0.13,0.13],[13.75,2.38,0,0.1,0.1],[13.85,2.38,0,0.02,0.02]], skinL, 1, 20).mesh.name = 'parachute';
pack(() => { const p = V3(X(10.6),1.27,0), q = V3(X(12.75),1.36,0); rod(p,q,0.032,whiteD,10); rod(q,q.clone().add(V3(-0.2,-0.05,0)),0.045,steel,10,0.03); for(let i=0;i<4;i++) rod(V3(X(10.85+i*0.5),1.265+i*0.022,0), V3(X(11.0+i*0.5),1.27+i*0.022,0), 0.036, darkM, 10); add(box(0.24,0.12,0.12,0.02), skinD, X(10.6), 1.3, 0); }, 'hook');

// ================= UNDERCARRIAGE =================
tag(() => { [1,-1].forEach(sd => { mainGear(8.05, 1.62, 0.34, 0.2, sd, 1.62); door(V3(X(8.05),1.58,1.78*sd), 0.8, 0.8, -sd*0.08, 0); door(V3(X(8.0),1.3,0.34*sd), 1.25, 0.42, sd*0.12, 0); door(V3(X(3.1),1.3,0.18*sd), 1.1, 0.36, sd*0.15, 0); }); noseGear(3.45, 0.27, 0.16, false, 1.28, -0.5); }, 'gear');

// ================= STORES: the great white missile to the right, a drop tank to the left =================
const und = (W,s,b) => W.bot.pt(W.f(s,b),b).y;
pack(() => { const z = 2.45, y = 1.12, x0 = X(4.8), L = 5.3, R = 0.2; pylon(X(8.35), z, 1.75, und(WING[0],8.35,2.45), 1.33, 1.15); [0.55,-0.55].forEach(d => [1,-1].forEach(k => { const m = add(box(0.05,0.13,0.02,0), steel, X(8.35)+d, 1.31, z+k*0.13); m.rotation.x = k*0.6; }));
  // body, radome, seams, booster end
  alongX(lathe([[0.15,-L],[0.17,-L+0.06],[R,-L+0.3],[R,-0.95],[0.192,-0.7],[0.165,-0.42],[0.12,-0.2],[0.06,-0.05],[0,0]],28), misW, x0, y, z).name = 'missile'; alongX(lathe([[R+0.003,-0.95],[0.195,-0.7],[0.168,-0.42],[0.123,-0.2],[0.063,-0.05],[0,0.004]],28), misG, x0, y, z);
  [[-1.02,0.06,misD],[-1.75,0.03,misD],[-2.7,0.12,misG],[-3.55,0.03,misD],[-4.55,0.05,misD]].forEach(([d,w,m]) => alongX(cyl(R+0.003,R+0.003,w,28), m, x0+d, y, z)); alongX(cyl(0.12,0.12,0.03,20), nozD, x0-L-0.005, y, z); alongX(lathe([[0.15,-0.05],[0.15,0.04],[0.13,0.04]],20), steel, x0-L, y, z);
  add(box(3.1,0.05,0.07,0.015), misG, x0-3.0, y-R-0.01, z); 
  // four long cropped wings, four steering fins
  finSet(x0-2.75, y, z, 4, PI/4, R-0.01, [[0.55,0],[0.12,0.34],[-0.34,0.34],[-0.4,0]], 0.024, misG); finSet(x0-4.88, y, z, 4, PI/4, R-0.03, [[0.24,0],[0.04,0.26],[-0.2,0.26],[-0.22,0]], 0.022, misG); [0,1,2,3].forEach(i => { const a = PI/4+i*PI/2; add(cyl(0.03,0.03,0.05,8), steel, x0-4.9, y+Math.cos(a)*0.2, z+Math.sin(a)*0.2).rotation.x = a; }); }, 'missile');
pack(() => { const z = -2.45; pylon(X(8.35), z, 1.75, und(WING[1],8.35,2.45), 1.4, 0.95); tank(X(5.75), 1.12, z, 4.7, 0.28, skinL, PI*0.72, 3); }, 'tank');
// small wing-tip side: empty outer pylons
[1,-1].forEach((sd,i) => pack(() => pylon(X(9.35), 3.55*sd, 1.1, und(WING[i],9.35,3.55), 1.3, 0.9), 'pylon'));

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, W = WING[i], q = (S,P,...o) => line(S, P.map(([s,a]) => [s,a*sd]), ...o), rv = (S,p,r,n,k=0.0085) => rivets(S, [p[0],p[1]*sd],[r[0],r[1]*sd], n, k), pn = (S,a0,b0,a1,b1,m) => panel(S,a0,b0*sd,a1,b1*sd,m), arc = (S,s,a0,a1,m,w) => q(S, stations(a0,a1,0.12).map(a => [s,a]), m, w);
  patch(W.bot, rectQ(0.02,0.45,0.985,4.74), under, 0.0035, 12, 16);
  arc(F,1.13,0,PI,gapM,0.02); [1.6,2.2].forEach(s => arc(F,s,0,PI)); [2.9,3.6,4.3].forEach(s => arc(F,s,0.85,PI)); rv(F,[1.2,0.05],[1.2,3.05],30); q(F,[[1.2,1.25],[4.5,1.15]]); q(F,[[1.2,2.2],[4.5,2.3]]); rv(F,[1.3,1.29],[4.5,1.19],46); rv(F,[1.3,2.15],[4.5,2.25],46);
  pn(F,1.25,1.4,1.55,1.9,skinL); pn(F,1.7,1.35,2.12,1.9); pn(F,2.3,1.4,2.8,1.85); pn(F,1.7,0.35,2.1,0.95); pn(F,3.0,1.55,3.5,1.9); pn(F,1.7,2.35,2.12,2.85,underD);
  [5.3,6.2,7.1,8.0,8.9,9.8,10.7,11.6,12.4].forEach(s => { arc(Bd,s,0.42,1.4); arc(Bd,s,1.95,PI); }); [5.0,10.2,11.1,12.0].forEach(s => arc(Bd,s,1.4,1.95)); q(Bd,[[5.0,0.8],[12.8,0.8]]); q(Bd,[[5.0,2.25],[12.8,2.25]]); rv(Bd,[5.1,0.84],[12.7,0.84],84); rv(Bd,[5.1,2.21],[12.7,2.21],84); [5.38,7.18,8.98,10.78,12.48].forEach(s => rv(Bd,[s,0.45],[s,1.35],14));
  pn(Bd,5.45,0.9,6.05,1.25); pn(Bd,7.25,0.9,7.9,1.2,skinL); pn(Bd,9.0,0.9,9.7,1.25); pn(Bd,10.8,0.9,11.5,1.5,skinD); vent(Bd,10.35,1.1*sd,0.36,0.18,6); vent(Bd,8.4,0.62*sd,0.32,0.16,5); vent(Bd,11.9,1.3*sd,0.36,0.18,6); vent(Bd,5.65,2.05*sd,0.3,0.16,5);
  [6.6,11.75].forEach(s => stick(new THREE.SphereGeometry(1,12,8), skinD, Bd, s, 0.7*sd, 0.02, V3(1,0,0)).scale.set(0.24,0.06,0.08)); for(let a=0;a<4;a++) for(let b=0;b<3;b++) stick(cyl(0.02,0.02,0.01,8), darkM, Bd, 7.0+a*0.12, (2.6+b*0.13)*sd, 0.012); pn(Bd,6.9,2.52,7.5,2.98,underD);
  patch(Bd, rectQ(12.45,1.0*sd,12.93,PI*sd), burnt, 0.007, 4, 12); patch(Bd, rectQ(12.45,0,12.93,1.0*sd), burnt, 0.007, 4, 8);
  // cannon under the intake, boundary layer slot, gear wells
  pack(() => { stick(box(1.0,0.05,0.13,0.02), underD, Bd, 5.5, 2.32*sd, 0.02, V3(1,0,0)); const p = Bd.pt(5.1,2.32*sd), n = Bd.nrm(5.1,2.32*sd); rod(p.clone().addScaledVector(n,0.045), p.clone().addScaledVector(n,0.05).add(V3(0.3,0,0)), 0.026, steel, 12); rod(p.clone().addScaledVector(n,0.05).add(V3(0.18,0,0)), p.clone().addScaledVector(n,0.05).add(V3(0.32,0,0)), 0.034, darkM, 12); }, 'gun');
  well(Bd,7.35,2.2*sd,8.65,2.75*sd,5); well(F,2.6,2.78*sd,3.8,PI*sd,5);
  { const p = F.pt(1.45,1.62*sd), n = F.nrm(1.45,1.62*sd), e = p.clone().addScaledVector(n,0.07); rod(p,e,0.012,steel,8); rod(e,e.clone().add(V3(0.26,0,0)),0.01,chrome,8,0.005); }
  q(F,[[2.3,1.35],[2.9,1.35]],slime,0.035,0.012);
  // wing: slats, dog-tooth, flaps, ailerons, spoilers, fence
  const T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b), fl = b => 1-0.72/ch(b);
  [T,Bt].forEach(S => { edgeBand(S,W,0.07,ramM,1.0,4.6); line(S, stations(1.05,4.6,0.35).map(b => [0.36/ch(b),b]), gapM, 0.018); [1.05,3.2,4.6].forEach(b => line(S,[[0.004,b],[0.36/ch(b),b]],gapM,0.018)); line(S, stations(0.9,4.6,0.4).map(b => [fl(b),b]), gapM, 0.022); [0.9,2.9,4.6].forEach(b => line(S,[[fl(b),b],[0.995,b]],gapM,0.018));
    [1.4,2.0,2.7,3.4,4.1].forEach(b => { const a = 0.4/ch(b), z = fl(b)-0.02; line(S,[[a,b],[z,b]]); rivets(S,[a+0.01,b+0.04],[z-0.01,b+0.04],Math.round(ch(b)*5),0.0085); }); line(S, stations(0.9,4.6,0.4).map(b => [0.42,b])); rivets(S,[0.44,0.9],[0.44,4.5],36,0.0085); rivets(S,[fl(1.1)-0.02,1.1],[fl(4.4)-0.03,4.4],36,0.0085); });
  quilt2(T); function quilt2(S){ [[1.45,0.44],[2.05,0.14],[2.75,0.44],[3.45,0.2]].forEach(([b,t],k) => patch(S, rectQ(t,b,t+0.24,b+0.55), k%2?skinL:skinD, 0.004, 4, 4)); }
  loop(T,[[fl(1.4)-0.12,1.4],[fl(1.4)-0.02,1.4],[fl(2.7)-0.025,2.7],[fl(2.7)-0.15,2.7]],gapM,0.016); [1.5,2.5,3.8].forEach(b => stick(box(0.42,0.05,0.06,0.012), under, Bt, fl(b)+0.02, b, 0.015, V3(1,0,0)));
  { const b = 3.16, P = stations(0.02,0.4,0.05).map(t => T.pt(t,b)), sh = new THREE.Shape([...P.map(p => new THREE.Vector2(p.x,p.y-0.01)), ...P.slice().reverse().map((p,n) => new THREE.Vector2(p.x+(n===P.length-1?0.05:0),p.y+0.11*Math.min(1,(n+0.2)/3)))]), g = new THREE.ExtrudeGeometry(sh,{depth:0.018,bevelEnabled:false}); add(g, skinL, 0, 0, P[0].z-0.009).name = 'fence'; }
  // wing fold line with hinge caps (the tips are spread)
  line(T,[[0.02,3.9],[0.985,3.9]],gapM,0.026); line(Bt,[[0.02,3.9],[0.985,3.9]],gapM,0.026); [0.25,0.5,0.7].forEach(t => stick(box(0.12,0.03,0.1,0.01), skinD, T, t, 3.9, 0.01));
  [3.3,3.8,4.4].forEach(b => wick(W,b,0.12)); { const p = W.pt(0.1,4.77,0), n = add(new THREE.SphereGeometry(0.035,12,8), sd>0?grnL:redL, p.x-0.05,p.y,p.z+0.02*sd); n.scale.set(2.2,0.8,0.7); }
  { const S = i ? FIN.bot : FIN.top, c = b => FIN.te(b)-FIN.le(b), r = b => 1-(0.62-b*0.12)/c(b); edgeBand(S,FIN,0.08,ramM,0.26,1.5); line(S, stations(0.74,1.5,0.2).map(b => [r(b),b]), gapM, 0.02); [0.74,1.5].forEach(b => line(S,[[r(b),b],[0.995,b]],gapM,0.018)); [0.4,0.9,1.25].forEach(b => { line(S,[[0.06,b],[r(b)-0.01,b]]); rivets(S,[0.09,b+0.04],[r(b)-0.03,b+0.04],18,0.0085); }); line(S, stations(0.2,1.5,0.35).map(b => [0.36,b])); rivets(S,[0.38,0.25],[0.38,1.5],20,0.0085);
    patch(S, rectQ(0.01,1.54,0.99,1.72), diel, 0.009); band(S,1.4,0.13); number(S,'14',FIN.f(i?12.35:12.62,1.02),1.0,i?0.05:-0.05,0.11,misG,0.03); }
  q(F,[[1.3,1.78],[4.5,1.7]],team,0.06,0.0145,0.15); band(T,4.25,0.2,team); number(Bd,'14', sd > 0 ? 5.98 : 5.56, 1.62*sd, sd > 0 ? -0.17 : 0.17, -0.15*sd, misG, 0.036); [4.1,4.4].forEach(b => line(T,[[0.01,b],[0.99,b]],misG,0.022,0.015)); [1.32,1.48].forEach(b => line(i ? FIN.bot : FIN.top,[[0.01,b],[0.99,b]],misG,0.018,0.015));
});
line(F,[[1.2,0],[2.3,0]]); line(F,[[1.2,PI],[2.6,PI]]); line(Bd,[[5.2,PI],[7.2,PI]]); blade(DOR,5.6,0,0.18,0.24); blade(DOR,7.6,0,0.13,0.2); blade(F,2.0,PI,0.13,0.2); blade(Bd,9.6,PI,0.13,0.2); [5.2,6.4,7.6,8.8].forEach(s => [1,-1].forEach(k => line(DOR, stations(0,1.2,0.2).map(a => [s,a*k]))));
stick(new THREE.SphereGeometry(0.045,14,8), redL, DOR, 6.9, 0, 0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.04,14,8), redL, Bd, 9.1, PI, 0).scale.y = 0.6; add(new THREE.SphereGeometry(0.03,10,6), lamp, X(14.27), FB+1.6, 0); [0.9,1.3].forEach(b => wick(FIN,b,0.1));
// detachable refuelling probe ahead of the screen, warning receiver on the fin
pack(() => { const p = F.pt(1.75,0.0); rod(p.clone().add(V3(0,-0.03,0)), p.clone().add(V3(0.3,0.16,0)), 0.045, skinD, 12); rod(p.clone().add(V3(0.3,0.16,0)), p.clone().add(V3(1.15,0.2,0)), 0.035, skinL, 12); rod(p.clone().add(V3(1.15,0.2,0)), p.clone().add(V3(1.3,0.205,0)), 0.05, steel, 12, 0.03); }, 'probe');
pack(() => { const y = FB+1.3; pod([[12.0,y,0,0.02,0.02],[12.2,y,0,0.06,0.06],[13.0,y,0,0.07,0.07],[14.0,y,0,0.07,0.07],[14.2,y,0,0.02,0.02]], skinL, 1, 18); }, 'warning');
}});
