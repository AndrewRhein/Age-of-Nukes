// ENGINE NOZZLE EXIT CENTRES (x, y, z), model metres, nose +X:  right (-5.35, 2.86, 2.16)   left (-5.35, 2.86, -2.16)   exit radius 0.56
// (coordinates as built in this file: ground y=0, before the viewer re-centres the model along x)
registerVehicle({ id:'cn-h6k', name:'Xian H-6K', nation:'China', role:'Strategic bomber', build(K){
// H-6K: 34.8 m long, 33.0 m span, 10.36 m high. s = metres aft of the nose tip.
// Solid radome nose, big turbofan intakes in the wing roots, wheel pods behind the wing, six KD-20 cruise missiles.
const XN = 17.4, X = s => XN - s;
const SKIN = 0x59626a, SKINL = 0x5e6770, SKIND = 0x545d65, SEAM = 0x373d43, FAST = 0x454c52, GLASS = 0x1f2326;
const {THREE, add, box, cyl, group, paint, M, mats, root} = K;
const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z), lerp = (a,b,t) => a + (b-a)*t, cl01 = t => Math.min(1, Math.max(0, t));
const team = mats.team, lamp = mats.lamp, RAM = SKINL;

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
function line(S, P, mat=seamM, w=0.026, lift=0.009, step=0.35){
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
function patch(S, q, mat, lift=0.004, na=8, nb=5, pw=1){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=na;i++) for(let j=0;j<=nb;j++){ const u = Math.pow(i/na,pw), v = j/nb, a = lerp(lerp(q[0][0],q[1][0],u), lerp(q[3][0],q[2][0],u), v), b = lerp(lerp(q[0][1],q[1][1],u), lerp(q[3][1],q[2][1],u), v);
    const p = S.pt(a,b).addScaledVector(S.nrm(a,b),lift); pos.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3, p.y*0.5+p.z*0.3);
    if(i<na && j<nb){ const k = i*(nb+1)+j; idx.push(k,k+nb+1,k+1, k+1,k+nb+1,k+nb+2); } }
  const g = geom(pos,uv,idx); fixUp(g, S, [q[0],q[2]]); return add(g, mat);
}
const rectQ = (a0,b0,a1,b1) => [[a0,b0],[a1,b0],[a1,b1],[a0,b1]];
// chordwise band trimmed exactly to the leading and trailing edges
const band = (S, b, w, mat=team) => patch(S, rectQ(0.004,b-w/2,0.992,b+w/2), mat, 0.007, 16, 3, 2);
const loop = (S, q, mat, w) => line(S, [...q, q[0]], mat, w);
function panel(S, a0,b0,a1,b1, mat){ const q = rectQ(a0,b0,a1,b1); if(mat) patch(S, q, mat); loop(S, q); }
// sawtooth joint
function saw(S, p0, p1, off, n, mat=seamM, w=0.026){ const P = []; for(let i=0;i<=2*n;i++){ const t = i/(2*n), k = i%2; P.push([lerp(p0[0],p1[0],t)+k*off[0], lerp(p0[1],p1[1],t)+k*off[1]]); } return line(S, P, mat, w); }
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.016){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=n;i++){ const t = i/n, a = lerp(p0[0],p1[0],t), b = lerp(p0[1],p1[1],t), N = S.nrm(a,b), P = S.pt(a,b).addScaledVector(N,0.007), T = V3(0,0,0).crossVectors(N, Math.abs(N.x)<0.9 ? V3(1,0,0) : V3(0,1,0)).normalize(), B = V3(0,0,0).crossVectors(N,T), k = pos.length/3;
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
  const g = [], uv = [], idx = []; P.forEach(([t,b],j) => { for(let k=0;k<=4;k++){ const tt = 0.004+(t-0.004)*k/4*k/4, p = S.pt(tt,b).addScaledVector(S.nrm(Math.max(tt,0.006),b),0.0035); g.push(p.x,p.y,p.z); uv.push(p.x*0.5+p.z*0.3,p.y*0.5); if(j<n && k<4){ const a = j*5+k; idx.push(a,a+5,a+1,a+1,a+5,a+6); } } });
  const G = geom(g,uv,idx); const nn = G.attributes.normal, N = S.nrm(P[2][0]*0.5,P[2][1]); if(nn.getX(12)*N.x+nn.getY(12)*N.y+nn.getZ(12)*N.z < 0){ const ix = G.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i]; ix[i]=ix[i+1]; ix[i+1]=t; } G.computeVertexNormals(); } add(G, mat); } }
function wick(W, b, L=0.16){ const p = W.pt(1,b,0); rod(p.clone().add(V3(0.02,0,0)), p.clone().add(V3(-L,0,0)), 0.006, gapM, 5); }

// ---------------- exhaust nozzle: overlapping petals with serrated lips, axis along x ----------------
function nozzle(s0, s1, y, z, r0, r1){
  const n = 15, seg = n*4, L = s1-s0, rr = t => r0 + (r1-r0)*Math.pow(t,1.5) + 0.02*Math.sin(t*PI);
  const mk = (f, tooth) => t => Array.from({length:seg}, (_,i) => { const a = 2*PI*i/seg, k = (i%4)/4, tr = Math.abs(k-0.5)*2, r = f(t) + (tooth ? 0.009*(1-tr) : 0), sx = s0 + L*t + (t>0.97 ? -0.018*tr : 0); return V3(X(sx), y+r*Math.cos(a), z+r*Math.sin(a)); });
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
  const q = []; if(!teeth) q.push([L/2,0],[L/2-0.06,-H],[-L/2+0.06,-H],[-L/2,0]); else { for(let j=0;j<=2*teeth;j++) q.push([L/2-(j%2)*0.07, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2+(j%2)*0.07, -H*j/(2*teeth)]); }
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
  const pt = (s,q,g=0) => { const w = c.w(s)+g, yb = c.base(s,w)-0.03, yt = c.top(s)+g, a = (1-q)*PI/2, cs = Math.cos(a), sn = Math.max(0,Math.sin(a)); return V3(X(s), yb+(yt-yb)*Math.pow(sn,0.92), w*Math.sign(cs)*Math.pow(Math.abs(cs),0.92)); };
  const st = stations(0,1,1/22).map(t => lerp(c.s0,c.s1,Math.pow(t,1.35)));
  add(loft(st.map(s => Array.from({length:29},(_,i) => pt(s,-1+i/14))), {closed:false}), glassM).name = 'canopy';
  const S = surface((s,q) => pt(s,q), (s,q) => V3(0.1,1,1.2*q));
  const at = (s,q) => [s,q];
  [1,-1].forEach(k => line(S, stations(c.s0+0.12,c.s1-0.05,0.25).map(s => at(s,k*0.93)), frameM, 0.075, 0.006));
  const arch = (s,w,m) => line(S, stations(-0.93,0.93,0.155).map(q => at(s,q)), m, w, 0.007, 0.1);
  arch(c.s1-0.08, 0.13, frameM); c.bows.forEach(s => arch(s, 0.075, frameM));
  return S;
}
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// ---------------- super-elliptic bodies: a = angle from the top, clockwise seen from behind, right side positive ----------------
function tube(o){
  const F = k => typeof o[k]==='function' ? o[k] : pchip(o[k]), cy = F('cy'), W = F('W'), Ht = F('Ht'), Hb = o.Hb ? F('Hb') : Ht, nn = o.n ? F('n') : (() => 2), zc = o.z ? F('z') : (() => 0), Wi = o.Wi ? F('Wi') : W, sd = o.sd||1;
  const pt = (s,a,d=0) => { const c = Math.cos(a), q = Math.sin(a), n = nn(s), r = Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(q),n), -1/n);
    let y = cy(s) + Math.max(0.001,(c>=0?Ht(s):Hb(s))-d)*c*r, z = zc(s) + Math.max(0.001,(q>=0?W(s):Wi(s))-d)*q*r; if(o.mod) [y,z] = o.mod(s,a,y,z); return V3(X(s + (o.sh ? o.sh(s,y) : 0)), y, z*sd); };
  const S = surface((s,a) => pt(s,a), (s,a) => V3(0,Math.cos(a),Math.sin(a)*sd)); S.seg = o.seg||48;
  S.ring = (s,d=0) => Array.from({length:S.seg}, (_,i) => pt(s,2*PI*i/S.seg,d)); S.W = W; S.cy = cy; S.Ht = Ht; S.Hb = Hb; S.z = zc;
  S.base = (s,z) => cy(s) + Ht(s)*Math.pow(Math.max(0,1-Math.pow(Math.abs(z)/W(s),nn(s))), 1/nn(s));
  S.skin = (list, mat, op) => add(loft(list.map(s => S.ring(s)), op||{}), mat);
  S.hoop = (s,a0=0,a1=2*PI,mat,w) => line(S, stations(a0,a1,0.4).map(a => [s,a]), mat, w);
  return S; }
function merge(list){ const p = [], n = [], u = []; list.forEach(g0 => { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u,2)); return g; }
const turned = (prof, seg=24) => { const g = lathe(prof, seg); g.rotateZ(-PI/2); return g; };           // [radius, x], x ascending
function finSet(pts, th, n=4, a0=PI/4){ const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))); return merge(Array.from({length:n}, (_,i) => { const g = new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false}); g.translate(0,0,-th/2); g.rotateX(a0+i*2*PI/n); return g; })); }
function bar(x0,x1,y,w,h){ const g = box(Math.abs(x1-x0),h,w,0); g.translate((x0+x1)/2,y,0); return g; }
// streamlined pylon hanging from y0 to y1
function pylon(s0, s1, y0, y1, z, rake=0.25, th=0.13){ const h = y0-y1; const p = lifting({ name:'pylon', O:V3(XN,y0,z), B:V3(0,-1,0), C:V3(0,0,1), n:3, le:[[0,s0],[h,s0+rake]], te:[[0,s1],[h,s1-rake*0.4]], th:[[0,th],[h,th]], mat:skin });
  [p.top,p.bot].forEach(S => { line(S, [[0.06,h*0.72],[0.94,h*0.72]]); line(S, [[0.3,0.04],[0.3,h*0.95]]); rivets(S, [0.1,h*0.8],[0.9,h*0.8], 12, 0.009); }); return p; }
// alternating worked panels on any skin, each a hair above it
function quilt(S, ss, bs, pick){ for(let i=0;i<ss.length-1;i++) for(let j=0;j<bs.length-1;j++){ const m = pick(i,j); if(m) patch(S, rectQ(ss[i],bs[j],ss[i+1],bs[j+1]), m, 0.003, 5, 4); } }
function lampBall(p, r, mat, sx=1.8){ const m = add(new THREE.SphereGeometry(r,12,8), mat, p.x,p.y,p.z); m.scale.set(sx,0.75,0.8); return m; }
const radM = paint(0x4b5154, {flatShading:false, roughness:0.7}), diel = paint(0x6a7175, smooth), misM = paint(0x7b8183, {flatShading:false, roughness:0.55}), misD = M(0x33373a, smooth), fanM = M(0x5b6063, {flatShading:false, roughness:0.45, metalness:0.45}), walk = M(0x42494f, smooth);
const bell = t => { t = Math.abs(t); return t >= 1 ? 0 : (1-t*t)*(1-t*t); };

// ================= FUSELAGE: one skin from radome to tail cone, cockpit blended in =================
const hump = pchip([[2.7,0],[3.1,0.05],[3.6,0.3],[4.1,0.52],[4.6,0.6],[5.4,0.57],[7,0.36],[9,0.14],[11,0]]);
const F = tube({ seg:60, cy:[[0,2.62],[1.5,2.68],[3.2,2.8],[5.5,2.95],[8,3.0],[22,3.0],[28,3.18],[33.5,3.5],[34.8,3.56]],
  W:[[0,0.02],[0.06,0.15],[0.25,0.33],[0.7,0.57],[1.4,0.8],[2.2,0.97],[3.2,1.1],[4.5,1.2],[6.5,1.25],[23,1.25],[26,1.13],[29,0.88],[32,0.58],[34,0.36],[34.6,0.2],[34.8,0.04]],
  Ht:[[0,0.02],[0.06,0.15],[0.25,0.33],[0.7,0.57],[1.4,0.8],[2.2,0.96],[3.2,1.08],[4.5,1.17],[6.5,1.25],[23,1.25],[26,1.13],[29,0.88],[32,0.58],[34,0.36],[34.6,0.2],[34.8,0.04]],
  mod:(s,a,y,z) => { const t = Math.atan2(Math.sin(a),Math.cos(a)), h = hump(s); return [y + h*bell(t/1.75), z*(1-0.05*h*bell((t-0.5*Math.sign(t))/0.9))]; } });
F.skin([0,0.03,0.08,0.16,0.28,0.45,0.7,1,1.35,1.75,2.2,2.6], radM, {cap0:true}).name = 'radome';
F.skin(stations(2.6,34.8,0.25), skin, {cap1:true}).name = 'fuselage';

// ================= COCKPIT GLAZING: framed panes set in the hump =================
const pane = q => { patch(F, q, glassM, 0.008, 8, 8); line(F, [...q, q[0]], frameM, 0.055, 0.016); };
[1,-1].forEach(sd => { const f = a => a*sd;
  pane([[3.32,f(0.03)],[4.12,f(0.03)],[4.2,f(0.5)],[3.42,f(0.56)]]);
  pane([[3.45,f(0.62)],[4.23,f(0.55)],[4.4,f(0.98)],[3.72,f(1.04)]]);
  pane([[4.32,f(0.72)],[5.05,f(0.72)],[5.05,f(1.06)],[4.5,f(1.06)]]);
  pane([[5.15,f(0.76)],[5.7,f(0.8)],[5.7,f(1.04)],[5.15,f(1.06)]]);
  pane([[4.32,f(0.14)],[4.78,f(0.14)],[4.78,f(0.46)],[4.32,f(0.46)]]);
  // wipers and hatch above each seat
  { const A = F.pt(3.3,f(0.12)).add(V3(0,0.02,0)), E = F.pt(3.85,f(0.42)).addScaledVector(F.nrm(3.85,f(0.42)),0.03); rod(A,E,0.012,gapM,6); stick(cyl(0.035,0.04,0.05,10), gapM, F, 3.3, f(0.12), 0.01); }
  panel(F, 4.95,f(0.1),6.0,f(0.55), skinL); rivets(F, [5.0,f(0.13)],[5.95,f(0.13)], 14); rivets(F, [5.0,f(0.52)],[5.95,f(0.52)], 14); });

// ================= ENGINE NACELLES buried in the wing roots, toed out =================
const NAC = [1,-1].map(sd => tube({ sd, seg:56, z:[[10,2.13],[14,2.08],[19,2.08],[22.6,2.16]], cy:[[10,2.86],[22.6,2.86]],
  W:[[10,0.83],[10.12,0.89],[10.6,0.95],[12.5,1.0],[17,0.98],[20,0.86],[22.2,0.64]], Wi:[[10,0.83],[10.12,0.89],[10.6,0.98],[12.5,1.25],[17,1.3],[20,1.1],[22.2,0.64]],
  Ht:[[10,0.83],[10.12,0.89],[10.6,0.95],[12.5,1.0],[17,0.97],[20,0.86],[22.2,0.64]], n:[[10,2],[10.6,2.1],[14,2.35],[19,2.2],[22.2,2]] }));
const blade1 = (() => { const l = []; for(let i=0;i<26;i++){ const g = box(0.02,0.52,0.13,0); g.rotateY(0.65); g.translate(0,0.47,0); g.rotateX(i*2*PI/26); l.push(g); } return merge(l); })();
const petals = (() => { const l = []; for(let i=0;i<20;i++){ const g = box(0.72,0.012,0.012,0); g.translate(0,0.612,0); g.rotateX(i*2*PI/20); l.push(g); } return merge(l); })();
const lobes = (() => { const l = []; for(let i=0;i<14;i++){ const g = box(0.34,0.17,0.03,0); g.translate(0,0.36,0); g.rotateX(i*2*PI/14); l.push(g); } return merge(l); })();
NAC.forEach((N,i) => { const sd = i ? -1 : 1, zi = N.z(10)*sd, y = 2.86;
  N.skin([10,10.04,10.1,10.2,10.35,10.55].concat(stations(10.8,22.2,0.25)), skin).name = 'nacelle';
  add(loft([N.ring(10),N.ring(9.965,0.02),N.ring(9.96,0.045),N.ring(9.99,0.075),N.ring(10.1,0.12)]), nozL).name = 'lip'; patch(N, rectQ(10.02,0,10.24,2*PI-0.001), nozL, 0.003, 4, 56);
  const mk = (s,r) => Array.from({length:44},(_,k) => V3(X(s), y+r*Math.cos(2*PI*k/44), zi+r*Math.sin(2*PI*k/44)));
  add(loft([mk(10.08,0.77),mk(10.5,0.74),mk(11,0.75)], {inward:true}), ductM); add(loft([mk(11,0.75),mk(11.5,0.76)], {inward:true, cap1:true}), darkM);
  add(blade1, fanM, X(11.3), y, zi).name = 'fan'; add(turned([[0,-0.1],[0.23,-0.1],[0.22,0.05],[0.15,0.28],[0.06,0.42],[0,0.44]],24), whiteD, X(11.25), y, zi).name = 'spinner';
  // tail pipe with petal seams, mixer lobes and plug
  const zo = 2.16*sd; const ax = (prof,mat,s,seg=44) => { const m = add(lathe(prof,seg), mat, X(s), y, zo); m.rotation.z = PI/2; return m; };
  ax([[0.64,-0.35],[0.635,0],[0.615,0.3],[0.585,0.6],[0.565,0.75],[0.545,0.75]], nozM, 22.0).name = 'nozzle'; add(loft([22.75,22.4,21.9,21.7].map((s,k) => Array.from({length:44},(_,q) => { const r = [0.545,0.57,0.56,0.55][k]; return V3(X(s), y+r*Math.cos(2*PI*q/44), zo+r*Math.sin(2*PI*q/44)); })), {inward:true, cap1:true}), nozD);
  { const g = add(petals, nozD, X(22.4), y, zo); g.scale.set(1,0.985,0.985); } add(lobes, burnt, X(22.0), y, zo); ax([[0.24,-0.4],[0.24,0],[0.17,0.35],[0.05,0.62],[0,0.64]], burnt, 21.95, 24);
  const t = add(new THREE.TorusGeometry(0.642,0.012,6,44), nozL, X(22.02), y, zo); t.rotation.y = PI/2; });

// ================= WINGS =================
const wa = 3*PI/180, WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,2.95,0), B:V3(0,-Math.sin(wa),Math.cos(wa)*sd), C:V3(0,Math.cos(wa),Math.sin(wa)*sd), n:18,
  le:[[0.9,11.0],[6.3,15.5],[16.3,22.8],[16.45,23.02],[16.52,23.4]], te:[[0.9,19.75],[6.3,21.1],[16.3,25.35],[16.45,25.34],[16.52,25.2]], th:[[0.9,1.15],[3,0.95],[6.3,0.66],[16.3,0.27],[16.45,0.16],[16.52,0.05]] }));
// wing root fillet along the fuselage hidden under the nacelle; fences on the outer wing
WING.forEach((W,i) => { [6.95,11.3].forEach(b => { const q = [], n = 12, lo = [], hi = []; for(let k=0;k<=n;k++){ const t = 0.015+0.8*k/n, p = W.pt(t,b,1); lo.push([p.x,p.y-0.02]); hi.push([p.x,p.y+0.2*Math.min(1,(1-k/n)*5+0.2)*Math.min(1,k*0.8+0.3)]); }
  const p = W.pt(0.3,b,1), g = new THREE.ExtrudeGeometry(new THREE.Shape(lo.concat(hi.reverse()).map(v => new THREE.Vector2(v[0],v[1]))),{depth:0.025,bevelEnabled:false}); g.translate(0,0,p.z); add(g, skinL).name = 'fence'; }); });

// ================= MAIN WHEEL PODS =================
const POD = [1,-1].map(sd => tube({ sd, seg:44, z:() => 4.9, cy:[[15.2,2.62],[19,2.5],[22,2.55],[25,2.72]], W:[[15.2,0.03],[15.9,0.36],[17,0.55],[19,0.64],[21,0.6],[23,0.4],[24.4,0.17],[25,0.02]],
  Ht:[[15.2,0.03],[15.9,0.3],[17,0.48],[19,0.62],[21,0.62],[23,0.43],[24.4,0.17],[25,0.02]], Hb:[[15.2,0.03],[15.9,0.36],[17,0.6],[19,0.72],[21,0.66],[23,0.42],[24.4,0.17],[25,0.02]], n:[[15,2],[19,2.5],[25,2]] }));
POD.forEach(P => P.skin([15.2,15.24,15.32,15.45].concat(stations(15.7,25,0.25)), skin, {cap0:true,cap1:true}).name = 'wheelPod');

// ================= TAIL =================
const FN = lifting({ name:'fin', O:V3(XN,3.9,0), B:V3(0,1,0), C:V3(0,0,1), n:14, le:[[0,24.9],[6.2,30.95],[6.38,31.25],[6.46,31.7]], te:[[0,32.2],[6.2,33.75],[6.38,33.72],[6.46,33.55]], th:[[0,0.72],[6.2,0.24],[6.38,0.13],[6.46,0.04]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,3.95,0), B:V3(0,1,0), C:V3(0,0,1), n:7, le:[[0,18.8],[0.33,21.6],[0.7,24.0],[1.15,25.7],[1.5,26.5]], te:[[0,29],[1.5,29]], th:[[0,0.62],[0.33,0.42],[0.7,0.34],[1.5,0.3]] });
const TP = [1,-1].map(sd => { const an = 1*PI/180; return lifting({ name:'tailplane', O:V3(XN,3.72,0), B:V3(0,Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),-Math.sin(an)*sd), n:10, le:[[0.3,28.0],[5.72,32.65],[5.86,32.9],[5.9,33.15]], te:[[0.3,32.0],[5.72,34.25],[5.86,34.22],[5.9,34.1]], th:[[0.3,0.42],[5.72,0.15],[5.86,0.08],[5.9,0.03]] }); });

// ================= UNDERCARRIAGE =================
function hoses(P, n=2, d=0.06){ for(let i=0;i<n;i++) for(let k=0;k<P.length-1;k++) rod(P[k].clone().add(V3(0,0,(i-(n-1)/2)*d)), P[k+1].clone().add(V3(0,0,(i-(n-1)/2)*d)), 0.012, gapM, 5); }
POD.forEach((P,i) => { const sd = i ? -1 : 1, x = X(19.4), z = 4.9*sd, R = 0.57;
  well(P, 17.6, PI-0.62, 21.4, PI+0.62, 8);
  [0.68,-0.68].forEach(dx => { [1,-1].forEach(k => { wheel(x+dx, R, z+k*0.4, 0.33, k, 10); const b = add(cyl(R*0.45,R*0.45,0.1,22), steel, x+dx, R, z+k*0.21); b.rotation.x = PI/2; }); const a = add(cyl(0.07,0.07,0.9,14), white, x+dx, R, z); a.rotation.x = PI/2; });
  add(box(1.62,0.19,0.18,0.03), white, x, R+0.05, z).name = 'bogie'; rod(V3(x,R,z), V3(x,1.45,z), 0.1, chrome, 18); rod(V3(x,R-0.02,z), V3(x,R+0.3,z), 0.15, white, 16); rod(V3(x,1.25,z), V3(x,2.1,z), 0.155, white, 20).name = 'mainLeg'; [1.25,1.7].forEach(y => rod(V3(x,y,z), V3(x,y+0.09,z), 0.18, whiteD, 20));
  links(x-0.14, 1.3, 0.75, z, -0.24, 0.035); rod(V3(x,1.45,z), V3(x+1.25,1.95,z), 0.06, white, 12); rod(V3(x,1.6,z+0.1), V3(x-1.1,1.98,z+0.1), 0.07, whiteD, 12); rod(V3(x-0.1,1.5,z-0.1), V3(x-0.85,1.98,z-0.1), 0.035, chrome, 10); rod(V3(x-0.62,R+0.12,z), V3(x-0.12,1.2,z), 0.035, white, 8);
  hoses([V3(x+0.17,2,z), V3(x+0.18,1.25,z), V3(x+0.25,0.95,z), V3(x+0.1,0.72,z)]); [0.68,-0.68].forEach(dx => hoses([V3(x,0.72,z), V3(x+dx,0.68,z)], 2, 0.24));
  [1,-1].forEach(k => door(V3(X(19.5),2.0,z+k*0.53), 3.7, 0.72, k*0.16, 0, 0.035)); });
well(F, 7.6, PI-0.33, 10.0, PI+0.33, 7); { const x = X(8.85), R = 0.47;
  [1,-1].forEach(k => wheel(x, R, k*0.27, 0.26, k, 9)); const a = add(cyl(0.06,0.06,0.62,14), white, x, R, 0); a.rotation.x = PI/2; rod(V3(x,R-0.06,0), V3(x,1.2,0), 0.075, chrome, 16); rod(V3(x,R-0.08,0), V3(x,R+0.16,0), 0.11, white, 14); rod(V3(x,1.0,0), V3(x,1.9,0), 0.11, white, 18).name = 'noseLeg'; rod(V3(x,1.0,0), V3(x,1.08,0), 0.135, whiteD, 18);
  links(x-0.1, 1.05, 0.58, 0, -0.2, 0.025); rod(V3(x,1.25,0), V3(x-1.0,1.85,0), 0.05, white, 12); rod(V3(x,1.4,0.08), V3(x+0.75,1.85,0.08), 0.035, chrome, 10); [1,-1].forEach(k => { const t = add(cyl(0.045,0.045,0.2,12), steel, x+0.03, 1.2, k*0.13); t.rotation.z = PI/2; door(V3(X(8.7),1.83,k*0.42), 2.3, 0.62, k*0.1, 0, 0.035); });
  hoses([V3(x+0.12,1.9,0), V3(x+0.13,1.05,0), V3(x+0.14,0.7,0), V3(x+0.05,0.52,0)]); add(box(0.08,0.07,0.36,0.01), whiteD, x+0.13, 1.42, 0); [-0.13,0.13].forEach(z => { const h = add(cyl(0.075,0.05,0.09,18), steel, x+0.2, 1.42, z); h.rotation.z = -PI/2; const l = add(cyl(0.065,0.065,0.014,18), lamp, x+0.247, 1.42, z); l.rotation.z = PI/2; }); }

// ================= SIX CRUISE MISSILES ON PYLONS =================
const G0 = turned([[0,-3.15],[0.17,-3.14],[0.2,-3.0],[0.25,-2.75],[0.27,-2.4],[0.27,2.2],[0.255,2.5],[0.21,2.8],[0.14,3.0],[0.06,3.13],[0,3.15]],30);
const G1 = merge([finSet([[-2.35,0.24],[-2.85,0.2],[-2.9,0.58],[-2.6,0.58]],0.028), (() => { const g = bar(-1.0,0.75,-0.275,0.34,0.05); return g; })(), bar(-2.2,-1.3,-0.3,0.24,0.14), bar(-2.0,1.9,0.272,0.09,0.035)]);
const G2 = merge([turned([[0.271,2.02],[0.2715,2.08]],30), turned([[0.271,1.2],[0.2715,1.225]],30), turned([[0.271,-1.45],[0.2715,-1.425]],30), turned([[0.271,-2.3],[0.2715,-2.24]],30), turned([[0,-3.165],[0.13,-3.165],[0.14,-3.1]],22), bar(-1.31,-1.28,-0.3,0.2,0.1), bar(-0.45,-0.33,0.29,0.08,0.09), bar(0.45,0.57,0.29,0.08,0.09)]);
WING.forEach((W,i) => { const sd = i ? -1 : 1; [7.6,10.0,12.4].forEach(z => { const b = z/Math.cos(wa), le = W.le(b), u = W.pt(0.4,b,-1).y, y = u-0.42, c = le+0.75;
  const P = pylon(le+0.05, le+3.0, u+0.16, y, z*sd, 0.35, 0.2); add(box(2.2,0.09,0.2,0.02), skinD, X(le+1.55), y-0.01, z*sd).name = 'ejector';
  const st = group(X(c),y-0.315,z*sd); add(G0, misM, 0,0,0, st).name = 'missile'; add(G1, misM, 0,0,0, st); add(G2, misD, 0,0,0, st); const w = add(cyl(0.07,0.07,0.02,14), glassD, 2.55, -0.235, 0, st); w.rotation.z = 0.25;
  [1,-1].forEach(k => [0.5,-0.75].forEach(d => rod(V3(X(le+1.55)+d,y,z*sd+k*0.08), V3(X(le+1.55)+d,y-0.13,z*sd+k*0.19), 0.02, steel, 6))); }); });

// ================= SKIN DETAIL =================
F.hoop(2.6,0,2*PI,gapM,0.03); [0,1,2,3,4,5,6,7].forEach(k => line(F, [[0.5,k*PI/4+0.2],[2.35,k*PI/4+0.2]], misD, 0.02)); rivets(F, [2.7,0.05],[2.7,2*PI-0.05], 70);
const FR = [6.4,8.0,9.7,11.4,13.4,15.4,17.4,19.4,21.4,23.2,25.0,26.8,28.6,30.4,32.2,33.6]; FR.forEach(s => F.hoop(s)); FR.slice(0,14).forEach(s => rivets(F, [s+0.07,0.05],[s+0.07,2*PI-0.05], 84));
[0.42,1.0,2.35,2.75].forEach(a => [a,-a].forEach(q => line(F, [[a<2?6.4:2.8,q],[33.6,q]]))); [0.48,2.3].forEach(a => [a,-a].forEach(q => rivets(F, [6.5,q],[28.5,q], 190)));
quilt(F, FR, [0.42,1.0,1.65,2.35,2.75], (a,b) => [skinL,null,null,skinD,null,skinL,null,skinD,null][(a*2+b*5)%9]); quilt(F, FR, [-2.75,-2.35,-1.65,-1.0,-0.42,0,0.42], (a,b) => [null,skinD,null,skinL,null,null,skinL,null,skinD][(a*4+b*2)%9]);
// sealed bomb bay with doors, belly centre seam
line(F, [[13.4,PI],[19.8,PI]], gapM, 0.03); [PI-0.42,PI+0.42].forEach(a => { line(F, [[13.4,a],[19.8,a]], gapM, 0.035); rivets(F, [13.5,a+0.03],[19.7,a+0.03], 60); }); F.hoop(13.4,PI-0.42,PI+0.42,gapM,0.035); F.hoop(19.8,PI-0.42,PI+0.42,gapM,0.035);
[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, N = NAC[i], P = POD[i], W = WING[i], T = W.top, Bt = W.bot, H = TP[i];
  // team stripe, unbroken from cockpit to tail
  line(F, [[6.1,f(0.8)],[30.2,f(0.8)]], team, 0.2, 0.014);
  // crew door, portholes, service panels, vents
  panel(F, 6.55,f(1.45),7.35,f(2.1), skinL); [[6.0,1.12],[7.0,1.12],[9.0,1.12]].forEach(([s,a]) => { stick(cyl(0.16,0.17,0.02,20), frameM, F, s, f(a), 0.008); stick(cyl(0.12,0.12,0.02,20), glassD, F, s, f(a), 0.015); });
  [[3.2,1.5],[3.2,2.0],[5.0,1.7],[5.0,2.2],[10.2,2.0],[24.0,1.7],[24.0,2.45],[27.2,1.75],[30.8,1.6]].forEach(([s,a],k) => { panel(F, s,f(a),s+0.95,f(a+0.32), k%2?skinD:skinL); rivets(F, [s+0.07,f(a+0.03)],[s+0.88,f(a+0.03)], 14, 0.012); rivets(F, [s+0.07,f(a+0.29)],[s+0.88,f(a+0.29)], 14, 0.012); });
  vent(F, 25.7, f(1.9), 0.6, 0.3, 7); vent(F, 29.4, f(1.9), 0.5, 0.22, 6); line(F, [[4.2,f(1.5)],[5.1,f(1.5)]], slime, 0.07, 0.012); line(F, [[27.3,f(1.55)],[28.4,f(1.55)]], slime, 0.07, 0.012);
  // probes and vanes on the nose
  { const p = F.pt(2.95,f(1.25)), n = F.nrm(2.95,f(1.25)), q = p.clone().addScaledVector(n,0.17); rod(p,q,0.026,steel,10); rod(q.clone().add(V3(-0.1,0,0)),q.clone().add(V3(0.5,0,0)),0.02,chrome,10,0.011); stick(cyl(0.06,0.06,0.012,14), steel, F, 3.6, f(1.75), 0.01); stick(box(0.18,0.012,0.12,0), steel, F, 3.9, f(1.35), 0.012); }
  // warning receivers
  { const p = F.pt(3.0,f(1.75)); lampBall(p,0.11,diel,1.5); const q = F.pt(33.0,f(1.45)); lampBall(q,0.17,diel,2.2); }
  // nacelle
  [11.0,12.2,13.6,16.6,18.4,20.2,21.6].forEach(s => N.hoop(s,-0.75,3.9)); [0.25,1.55,2.3].forEach(a => line(N, [[10.6,a],[21.6,a]])); quilt(N, [11.0,12.2,13.6,16.6,18.4,20.2,21.6], [0.25,0.85,1.55,2.3,3.1], (a,b) => [skinL,null,skinD,null,null][(a*2+b)%5]); [11.07,12.27,18.47,20.27].forEach(s => rivets(N, [s,-0.6],[s,3.7], 52)); [0.31,2.24].forEach(a => rivets(N, [10.8,a],[21.5,a], 100));
  vent(N, 20.9, 0.7, 0.5, 0.26, 7); vent(N, 12.9, 2.75, 0.5, 0.26, 6); { const p = N.pt(19.3,0.35); const sc = add(new THREE.SphereGeometry(1,16,10), skin, p.x,p.y,p.z); sc.scale.set(0.6,0.13,0.17); const m = add(cyl(0.09,0.09,0.02,14), darkM, p.x+0.5, p.y+0.04, p.z); m.rotation.z = PI/2; }
  // wing: de-iced leading edge, flap, aileron with tab, spars, ribs, skin panels
  const ch = b => W.te(b)-W.le(b); [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.32, skinL, 3.2, 16.2);
    line(S, [3.1,6.3,9.6].map(b => [1-(b<6.3?1.75:b<9?1.6:1.25)/ch(b),b]), gapM, 0.04); line(S, [[1-1.15/ch(9.6),9.6],[1-0.62/ch(16),16]], gapM, 0.036); [[4.15,1.72],[5.65,1.7],[9.6,1.25],[16,0.62]].forEach(([b,c]) => line(S, [[1-c/ch(b),b],[0.996,b]], gapM, 0.036));
    line(S, [[1-0.3/ch(10.6),10.6],[1-0.26/ch(13),13]], gapM, 0.026); [10.6,13].forEach(b => line(S, [[1-0.3/ch(b),b],[0.996,b]], gapM, 0.026));
    [0.17,0.36,0.55].forEach(t => { line(S, [[t,3.1],[t,16.2]]); rivets(S, [t+0.012,3.2],[t+0.012,16.1], 130); }); const rb = [3.3,4.5,5.6,6.6,7.6,8.7,9.8,10.9,12,13.1,14.2,15.3]; rb.forEach(b => { line(S, [[0.08,b],[0.68,b]]); rivets(S, [0.1,b+0.07],[0.66,b+0.07], 32); });
    quilt({pt:(b,t) => S.pt(t,b), nrm:(b,t) => S.nrm(t,b)}, rb, [0.17,0.36,0.55,0.68], (a,b) => [skinL,null,null,skinD,null,null,skinL][(a*3+b*2+u)%7]);
    band(S, 14.75, 0.95); });
  line(T, [[0.2,3.35],[0.62,3.35]], walk, 0.07); line(T, [[0.2,4.0],[0.62,4.0]], walk, 0.07);
  [3.9,6.6,8.3,10.4,12.6,14.6].forEach(b => { const m = stick(new THREE.SphereGeometry(1,16,10), skin, Bt, 0.74, b, 0, V3(-1,0,0)); m.scale.set(0.75,0.12,0.09); }); [11,12.2,13.4,14.6,15.8].forEach(b => wick(W,b,0.3)); lampBall(W.pt(0.05,16.38,0), 0.075, sd>0?grnL:redL, 2.2); lampBall(Bt.pt(0.03,6.55), 0.1, lamp, 1);
  // wheel pods
  [16.4,18.0,20.0,21.8,23.4].forEach(s => P.hoop(s,0,2*PI)); [1.2,-1.2].forEach(a => { line(P, [[15.8,a],[24.2,a]]); rivets(P, [15.9,a+0.08],[24,a+0.08], 76); }); quilt(P, [20.0,21.8,23.4], [-1.2,0,1.2], (a,b) => (a+b)%2?skinD:skinL); P.skin([24.35,24.6,24.8,25].map(s => s), diel).scale.set(1,1,1);
  // fin
  const S = i ? FN.bot : FN.top, c2 = b => FN.te(b)-FN.le(b); edgeBand(S, FN, 0.28, skinL, 1.3, 6.2); [0.2,0.42].forEach(t => { line(S, [[t,0.7],[t,6.1]]); rivets(S, [t+0.012,0.7],[t+0.012,6.0], 60); }); line(S, [[0.67,0.6],[0.67,5.7]], gapM, 0.04); [0.6,5.7].forEach(b => line(S, [[0.67,b],[0.996,b]], gapM, 0.036)); line(S, [[0.9,1.0],[0.88,2.6]], gapM, 0.026); const fr = [0.7,1.5,2.4,3.3,4.2,5.1,5.8]; fr.forEach(b => { line(S, [[0.06,b],[0.65,b]]); rivets(S, [0.08,b+0.07],[0.64,b+0.07], 36); });
  quilt({pt:(b,t) => S.pt(t,b), nrm:(b,t) => S.nrm(t,b)}, fr, [0.2,0.42,0.65], (a,b) => [skinL,null,skinD,null][(a+b*3)%4]); patch(S, rectQ(0.01,5.95,0.985,6.36), diel, 0.005); band(S, 4.65, 0.85); if(!i) [2,3.2,4.4,5.6].forEach(b => wick(FN,b,0.3)); { const L = i?FL.bot:FL.top; line(L, [[0.1,0.35],[0.95,0.35]]); }
  // tailplane
  [H.top,H.bot].forEach((S,u) => { edgeBand(S, H, 0.22, skinL, 0.85, 5.7); [0.22,0.44].forEach(t => { line(S, [[t,0.9],[t,5.65]]); rivets(S, [t+0.014,0.95],[t+0.014,5.6], 50); }); line(S, [[0.68,0.95],[0.68,5.5]], gapM, 0.036); [0.95,5.5].forEach(b => line(S, [[0.68,b],[0.996,b]], gapM, 0.034)); line(S, [[0.9,1.3],[0.9,2.6]], gapM, 0.024); const r = [1.0,1.9,2.8,3.7,4.6,5.5]; r.forEach(b => { line(S, [[0.08,b],[0.66,b]]); rivets(S, [0.1,b+0.06],[0.64,b+0.06], 26); }); quilt({pt:(b,t) => S.pt(t,b), nrm:(b,t) => S.nrm(t,b)}, r, [0.22,0.44,0.66], (a,b) => [null,skinD,null,skinL][(a+b+u)%4]); });
  [3,4.2,5.4].forEach(b => wick(H,b,0.28));
});
// chin sensor turret, satcom fairing, aerials, beacons, tail bumper, tail light
{ const p = F.pt(4.35,PI); add(cyl(0.34,0.3,0.2,24), skinD, p.x, p.y-0.03, 0).name = 'chinRing'; add(new THREE.SphereGeometry(0.27,24,16), radM, p.x, p.y-0.2, 0); const w = add(cyl(0.12,0.12,0.02,20), glassD, p.x+0.245, p.y-0.25, 0.05); w.rotation.z = -PI/2-0.25; const v = add(cyl(0.05,0.05,0.02,14), glassD, p.x+0.235, p.y-0.24, -0.13); v.rotation.z = -PI/2-0.25; v.rotation.y = 0.4; }
{ const m = stick(new THREE.SphereGeometry(1,28,14), diel, F, 11.6, 0, -0.03); m.scale.set(0.95,0.27,0.45); }
[[7.6,0.42],[9.6,0.3],[14.2,0.34],[16.6,0.42]].forEach(([s,h]) => blade(F, s, 0, h, h*1.2)); [[6.2,0.34],[11.6,0.4],[12.6,0.26],[21.0,0.42],[23.8,0.3],[26.2,0.36]].forEach(([s,h]) => blade(F, s, PI, h, h*1.2));
stick(new THREE.SphereGeometry(0.11,16,10), redL, F, 15.4, 0, 0).scale.y = 0.8; stick(new THREE.SphereGeometry(0.11,16,10), redL, F, 20.6, PI, 0).scale.y = 0.8; lampBall(V3(X(34.8),3.56,0), 0.06, lamp, 1);
{ const p = F.pt(29.6,PI); add(box(0.9,0.2,0.16,0.04), steel, p.x, p.y-0.05, 0).rotation.z = -0.1; const q = F.pt(31.2,PI); lampBall(q, 0.22, diel, 2.4); }
// long wire aerial from the spine to the fin
{ const a = F.pt(13.2,0), b = FN.pt(0.02,4.0,0); rod(a, a.clone().add(V3(0,0.3,0)), 0.02, steel, 8); rod(a.clone().add(V3(0,0.29,0)), b, 0.008, gapM, 5); }
}});
