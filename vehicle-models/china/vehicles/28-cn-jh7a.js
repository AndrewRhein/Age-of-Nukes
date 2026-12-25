// ENGINE NOZZLE EXIT CENTRES (x, y, z), model metres, nose +X:  right (-9.44, 2.20, 0.62)   left (-9.44, 2.20, -0.62)   exit radius 0.43
// (coordinates as built in this file: ground y=0, before the viewer re-centres the model along x)
registerVehicle({ id:'cn-jh7a', name:'Xian JH-7A', nation:'China', role:'Twin-engine ground attack aircraft', build(K){
// JH-7A: 22.3 m long with the nose probe, 12.7 m span, 6.2 m high. s = metres aft of the probe tip.
// The two all-moving tailplanes are the 'stab' groups. Stores: PL-5 tips, LS-500J, 250 kg bombs, KD-88, centre tank, targeting pod.
const XN = 11.16, X = s => XN - s;
const SKIN = 0x58626b, SKINL = 0x626c75, SKIND = 0x4d565e, RAM = 0x5d676f, SEAM = 0x353b41, FAST = 0x434a50, GLASS = 0x23262a;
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
function line(S, P, mat=seamM, w=0.017, lift=0.007, step=0.22){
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
function saw(S, p0, p1, off, n, mat=seamM, w=0.017){ const P = []; for(let i=0;i<=2*n;i++){ const t = i/(2*n), k = i%2; P.push([lerp(p0[0],p1[0],t)+k*off[0], lerp(p0[1],p1[1],t)+k*off[1]]); } return line(S, P, mat, w); }
// a row of flush fastener heads as one mesh
function rivets(S, p0, p1, n, r=0.011){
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
const radM = paint(0x4a4f52, {flatShading:false, roughness:0.7}), bombM = paint(0x4d5346, {flatShading:false, roughness:0.75}), bombD = M(0x2c2f29, smooth), misM = paint(0x8b9192, {flatShading:false, roughness:0.55}), misD = M(0x33373a, smooth), yel = M(0x8f7a2c, smooth);

// ================= FUSELAGE =================
const F = tube({ cy:[[1.3,2.36],[3,2.4],[5,2.42],[9,2.4],[14,2.35],[19.5,2.2]],
  W:[[1.3,0.012],[1.5,0.075],[2.2,0.26],[3,0.42],[4.2,0.59],[5.5,0.71],[7,0.77],[8.5,0.86],[11,1.0],[14,1.14],[17,1.21],[19.5,1.17]],
  Ht:[[1.3,0.012],[1.5,0.075],[2.2,0.26],[3,0.42],[4.2,0.6],[5.4,0.73],[7,0.8],[9,0.85],[12,0.9],[15,0.9],[18,0.76],[19.5,0.61]],
  Hb:[[1.3,0.012],[1.5,0.075],[2.2,0.26],[3,0.43],[4.2,0.63],[5.5,0.8],[7,0.9],[9,0.94],[14,0.95],[17,0.79],[19.5,0.6]],
  n:[[1.3,2],[4,2.1],[6,2.4],[9,2.8],[14,3.4],[19.5,3]] });
F.skin([1.3,1.33,1.38,1.46,1.58,1.75,2,2.3,2.7,3.1,3.6,4.1], radM, {cap0:true}).name = 'radome';
F.skin(stations(4.1,19.5,0.22), skin, {cap1:true}).name = 'fuselage';
// nose probe with vanes
rod(V3(X(1.42),2.36,0), V3(X(0.75),2.36,0), 0.034, steel, 12, 0.022); rod(V3(X(0.75),2.36,0), V3(X(0),2.36,0), 0.02, chrome, 10, 0.011);
rod(V3(X(0.62),2.28,0), V3(X(0.62),2.44,0), 0.007, steel, 6); rod(V3(X(0.7),2.36,-0.09), V3(X(0.7),2.36,0.09), 0.007, steel, 6);

// ================= INTAKES: rectangular, raked lips behind splitter plates =================
const LIP = 7.55, DU = [1,-1].map(sd => tube({ sd, seg:52, z:[[7.5,1.2],[9,1.1],[13,0.86],[17.5,0.7]], W:[[7.5,0.32],[9,0.42],[11,0.56],[14,0.64],[17.5,0.55]],
  cy:[[7.5,2.34],[12,2.3],[17.5,2.2]], Ht:[[7.5,0.56],[9,0.6],[12,0.62],[17.5,0.5]], Hb:[[7.5,0.62],[9,0.7],[13,0.82],[17.5,0.58]], n:[[7.5,7],[9,5.5],[12,4],[17.5,3]],
  sh:(s,y) => 0.42*cl01((2.9-y)/1.2)*cl01(1-(s-7.5)/1.6) }));
DU.forEach((D,i) => { const sd = i ? -1 : 1;
  D.skin(stations(LIP,17.4,0.24), skin, {cap1:true}).name = 'duct';
  add(loft([D.ring(LIP),D.ring(LIP-0.03,0.014),D.ring(LIP,0.034)]), skinL).name = 'lip';
  add(loft([D.ring(LIP,0.034),D.ring(7.9,0.05),D.ring(8.3,0.065)], {inward:true}), ductM); add(loft([D.ring(8.3,0.065),D.ring(9,0.1),D.ring(9.7,0.17)], {inward:true, cap1:true}), darkM);
  // splitter plate and boundary-layer diverter
  const sh = new THREE.Shape([[X(7.14),2.9],[X(7.45),1.76],[X(8.7),1.7],[X(8.7),2.9]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.026,bevelEnabled:false}); g.translate(0,0,0.852*sd-0.013);
  add(g, skinL).name = 'splitter'; add(box(1.2,0.95,0.17,0), darkM, X(8.35), 2.33, 0.77*sd); [2.2,2.5].forEach(y => { const w = add(box(0.75,0.03,0.1,0), skinD, X(7.6), y, 0.8*sd); });
});

// ================= CANOPY, SPINE =================
const ctop = pchip([[4.75,2.98],[5.15,3.2],[5.6,3.42],[6.2,3.58],[7,3.67],[7.7,3.74],[8.4,3.74],[9.1,3.68],[10.5,3.56],[13,3.44],[16,3.36],[19,3.2]]);
const cw = pchip([[4.75,0.03],[5.05,0.25],[5.6,0.42],[6.4,0.49],[7.6,0.5],[8.6,0.47],[9.1,0.44],[11,0.38],[15,0.3],[19,0.2]]);
const CS = canopy({ s0:4.75, s1:8.75, w:cw, top:ctop, base:F.base, bows:[5.72,7.0,7.12] });
const SP = tube({ cy:s => F.base(s,cw(s))-0.04, W:cw, Ht:s => ctop(s)-F.base(s,cw(s))+0.035, Hb:s => 0.1, n:[[8.6,2.1],[12,2.4],[19,2.2]], seg:36 });
SP.skin(stations(8.62,18.9,0.25), skin, {cap0:true, cap1:true}).name = 'spine';

// ================= WINGS: shoulder mounted, dogtooth, drooping =================
const WING = [1,-1].map(sd => { const an = 6*PI/180;
  return lifting({ name:'wing', O:V3(XN,3.1,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd), n:14,
    le:[[0.7,8.7],[1.3,9.75],[4.0,12.72],[4.04,12.52],[6.2,14.92],[6.3,15.15]], te:[[0.7,15.62],[1.3,15.62],[2.9,15.75],[6.2,16.98],[6.3,16.95]], th:[[0.7,0.4],[1.3,0.37],[4,0.24],[6.2,0.12],[6.3,0.05]] }); });
// ================= FIN, FILLET, VENTRALS =================
const FN = lifting({ name:'fin', O:V3(XN,3.05,0), B:V3(0,1,0), C:V3(0,0,1), n:11, le:[[0,15.1],[3.02,19.2],[3.17,19.62]], te:[[0,20.35],[3.02,21.42],[3.17,21.35]], th:[[0,0.36],[3.02,0.13],[3.17,0.05]] });
const FL = lifting({ name:'dorsalFillet', O:V3(XN,3.05,0), B:V3(0,1,0), C:V3(0,0,1), n:6, le:[[0,11.9],[0.4,13.4],[0.72,15.2],[0.95,16.4]], te:[[0,18],[0.95,18]], th:[[0,0.4],[0.4,0.3],[0.95,0.2]] });
const VEN = [1,-1].map(sd => { const a = 32*PI/180, Bv = V3(0,-Math.cos(a),Math.sin(a)*sd), C = V3(0,Math.sin(a)*sd,Math.cos(a)).multiplyScalar(sd);
  return lifting({ name:'ventral', O:V3(XN,1.75,0.85*sd), B:Bv, C, n:4, le:[[0,16.6],[0.86,17.7],[0.92,17.9]], te:[[0,19.35],[0.86,19.5],[0.92,19.4]], th:[[0,0.14],[0.86,0.05],[0.92,0.02]] }); });
// brake parachute housing under the rudder
const CH = tube({ cy:[[17.6,2.98],[21.1,2.98]], W:[[17.6,0.16],[19.5,0.21],[20.7,0.19],[21.1,0.12]], Ht:[[17.6,0.15],[19.5,0.2],[20.7,0.18],[21.1,0.11]], seg:28 });
CH.skin(stations(17.6,21.1,0.2), skin, {cap1:true}).name = 'chuteHousing'; [19.6,20.55].forEach(s => CH.hoop(s,0,2*PI,gapM,0.018)); lampBall(V3(X(21.12),2.98,0),0.045,lamp,1);

// ================= TAILPLANES (all-moving, one group per side) =================
const STAB_R=group(-8.14,2.28,1.18);
STAB_R.userData.part='stab'; STAB_R.name = 'stab_r';
const STAB_L=group(-8.14,2.28,-1.18);
STAB_L.userData.part='stab'; STAB_L.name = 'stab_l';
[1,-1].forEach((sd,i) => into(i ? STAB_L : STAB_R, () => { const an = 4*PI/180;
  const c = lifting({ name:'tailplane', O:V3(XN,2.36,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd), n:9, le:[[1.24,17.55],[3.6,20.55],[3.7,20.85]], te:[[1.24,20.6],[3.6,22.3],[3.7,22.2]], th:[[1.24,0.2],[3.6,0.07],[3.7,0.03]] });
  rod(V3(-8.14,2.28,1.05*sd), V3(-8.14,2.27,1.45*sd), 0.075, steel, 16);
  [c.top,c.bot].forEach(S => { edgeBand(S, c, 0.15, skinL); [[0.4],[0.72]].forEach(([t]) => { line(S, [[t,1.35],[t,3.5]]); rivets(S, [t+0.02,1.4],[t+0.02,3.45], 24); }); [1.9,2.5,3.1].forEach(b => { line(S, [[0.08,b],[0.97,b]]); rivets(S, [0.1,b+0.04],[0.95,b+0.04], 18); }); patch(S, rectQ(0.41,1.92,0.71,2.48), skinD, 0.003); patch(S, rectQ(0.41,2.52,0.71,3.08), skinL, 0.003); });
  [2.3,2.9,3.4].forEach(b => wick(c,b,0.15)); }));

// ================= EXHAUSTS =================
[1,-1].forEach(sd => { const y = 2.2, z = 0.62*sd;
  add(loft(stations(17.6,19.95,0.2).map(s => { const r = 0.6-0.05*Math.pow(cl01((s-18.6)/1.35),2); return Array.from({length:44},(_,i) => V3(X(s), y+r*Math.cos(2*PI*i/44), z+r*Math.sin(2*PI*i/44))); }), {cap1:true}), skinD).name = 'engineBay';
  const hot = add(lathe([[0.562,0],[0.553,0.22],[0.5,0.23]],40), burnt, X(19.76), y, z); hot.rotation.z = PI/2; nozzle(19.9, 20.6, y, z, 0.52, 0.43);
  [18.4,19.1].forEach(s => { const t = add(new THREE.TorusGeometry(0.6-0.05*Math.pow(cl01((s-18.6)/1.35),2),0.008,5,44), seamM, X(s), y, z); t.rotation.y = PI/2; }); });

// ================= UNDERCARRIAGE =================
function hoses(P, n=2, d=0.05){ for(let i=0;i<n;i++) for(let k=0;k<P.length-1;k++) rod(P[k].clone().add(V3(0,0,(i-(n-1)/2)*d)), P[k+1].clone().add(V3(0,0,(i-(n-1)/2)*d)), 0.009, gapM, 5); }
[0,1].forEach(i => { const sd = i ? -1 : 1, x = X(13.75), R = 0.43, zw = 1.53*sd, top = V3(x+0.05,1.75,1.0*sd), foot = V3(x,R,zw);
  [1,-1].forEach(k => { wheel(x, R, zw+k*0.2, 0.25, k, 8); const b = add(cyl(R*0.45,R*0.45,0.07,22), steel, x, R, zw+k*0.09); b.rotation.x = PI/2; }); const ax = add(cyl(0.055,0.055,0.5,14), white, x, R, zw); ax.rotation.x = PI/2;
  const at = t => foot.clone().lerp(top,t); rod(at(0), at(0.5), 0.06, chrome, 16); rod(at(0), at(0.12), 0.09, white, 14); rod(at(0.38), at(1), 0.092, white, 18).name = 'mainLeg'; rod(at(0.36), at(0.43), 0.11, whiteD, 18); rod(at(0.8), at(0.88), 0.115, whiteD, 18);
  rod(at(0.1).add(V3(-0.08,0,0)), at(0.27).add(V3(-0.27,0,0)), 0.026, white, 8); rod(at(0.27).add(V3(-0.27,0,0)), at(0.42).add(V3(-0.08,0,0)), 0.026, white, 8); { const q = add(cyl(0.024,0.024,0.12,8), steel); q.position.copy(at(0.27)).add(V3(-0.27,0,0)); q.rotation.x = PI/2; }
  rod(at(0.55), V3(x+0.9,1.62,0.9*sd), 0.04, white, 10); rod(at(0.75), V3(x-0.75,1.62,0.85*sd), 0.045, whiteD, 12); rod(at(0.7), V3(x-0.35,1.7,0.88*sd), 0.026, chrome, 8);
  hoses([at(0.98).add(V3(0.1,0,0)), at(0.5).add(V3(0.12,0,0)), at(0.25).add(V3(0.16,0,0)), at(0.04).add(V3(0.08,0,0))]); [0.55,0.7,0.85].forEach(t => { const c = add(box(0.05,0.03,0.13,0), steel); c.position.copy(at(t)).add(V3(0.1,0,0)); });
  well(DU[i], 13.0, 1.75, 14.6, 2.75, 5); door(V3(X(13.8),1.52,0.72*sd), 1.55, 0.5, -sd*0.1, 0); door(V3(X(14.55),1.75,1.46*sd), 0.65, 0.42, sd*0.55, 0);
  door(V3(X(6.55),1.5,0.36*sd), 1.5, 0.46, sd*0.12, 0); });
well(F, 5.75, PI-0.36, 7.35, PI+0.36, 6); noseGear(6.75, 0.33, 0.2, true, 1.6, -0.8);

// ================= STORES =================
const GEO = {
  b250:[turned([[0,-1.0],[0.05,-0.98],[0.09,-0.7],[0.148,-0.2],[0.15,0.35],[0.13,0.65],[0.08,0.9],[0.03,1.02],[0,1.04]],22), finSet([[-0.55,0.05],[-0.98,0.03],[-1.0,0.2],[-0.8,0.2]],0.014), merge([turned([[0,1.0],[0.03,1.0],[0.026,1.08],[0,1.09]],12), bar(-0.2,-0.14,0.17,0.04,0.06), bar(0.18,0.24,0.17,0.04,0.06)])],
  lgb:[turned([[0,-1.55],[0.12,-1.54],[0.16,-1.2],[0.19,-0.7],[0.19,0.75],[0.15,1.02],[0.1,1.2],[0.1,1.5],[0.075,1.52],[0.075,1.68],[0.05,1.76],[0,1.77]],24), finSet([[-0.75,0.15],[-1.5,0.1],[-1.52,0.42],[-1.28,0.42]],0.02), finSet([[1.4,0.08],[1.12,0.08],[1.14,0.27],[1.26,0.27]],0.014), merge([turned([[0.191,0.62],[0.1915,0.7]],24), turned([[0.102,1.2],[0.103,1.23]],20), bar(-0.42,-0.34,0.21,0.05,0.07), bar(0.3,0.38,0.21,0.05,0.07)])],
  kd88:[turned([[0,-2.1],[0.13,-2.09],[0.17,-1.9],[0.18,-1.6],[0.18,1.5],[0.168,1.75],[0.13,1.98],[0.07,2.12],[0,2.15]],26), finSet([[0.35,0.17],[-0.6,0.17],[-0.55,0.42],[-0.15,0.42]],0.02), finSet([[-1.55,0.16],[-2.02,0.15],[-2.04,0.4],[-1.78,0.4]],0.018), merge([turned([[0.1815,1.38],[0.182,1.43]],26), turned([[0.1815,-1.02],[0.182,-0.98]],26), turned([[0,-2.12],[0.1,-2.12],[0.11,-2.05]],20), bar(-0.62,-0.52,0.2,0.05,0.07), bar(0.45,0.55,0.2,0.05,0.07)]), merge([bar(-1.7,-0.75,-0.18,0.16,0.12), bar(-1.4,1.2,0.182,0.06,0.03)])],
  pl5:[turned([[0,-1.42],[0.05,-1.41],[0.0635,-1.38],[0.0635,1.1],[0.05,1.25],[0.03,1.36],[0,1.4]],18), finSet([[-0.8,0.06],[-1.4,0.06],[-1.4,0.31],[-1.15,0.31]],0.012), finSet([[1.08,0.055],[0.82,0.06],[0.82,0.25],[0.86,0.25]],0.01), merge([turned([[0.0645,0.66],[0.065,0.7]],18), turned([[0.0645,-0.5],[0.065,-0.46]],18), bar(-0.8,-0.7,0.08,0.03,0.05), bar(0.45,0.55,0.08,0.03,0.05)])] };
function store(k, s, y, z, body, fin, dark){ const st = group(X(s),y,z); GEO[k].forEach((g,i) => { const last = i===(k==='kd88'?3:GEO[k].length-1); add(g, i===0 ? body : last ? dark : fin, 0,0,0, st).name = k; }); return st; }
const bandG = turned([[0.138,0.52],[0.131,0.6]],22), bandL = turned([[0.17,0.92],[0.155,1.0]],24);
function sway(s, y, z, r){ [1,-1].forEach(k => [0.33,-0.33].forEach(d => { const a = V3(X(s)+d,y+0.06,z+k*0.05), b = V3(X(s)+d,y-r*0.42,z+k*r*0.75); rod(a,b,0.013,steel,6); })); }
const under = (W,s,z) => { const b = z/Math.cos(6*PI/180); return W.pt(W.f(s,b),b,-1).y; };
WING.forEach((W,i) => { const sd = i ? -1 : 1;
  // tip rail and PL-5
  { const p = W.pt(0.5,6.28,0); add(box(2.0,0.09,0.09,0.02), skinD, p.x+0.15, p.y, p.z+0.05*sd).name = 'rail'; add(new THREE.ConeGeometry(0.05,0.3,12), skinD, p.x+1.29, p.y, p.z+0.05*sd).rotation.z = -PI/2; store('pl5', XN-p.x-0.25, p.y, p.z+0.2*sd, misM, misM, misD); [0.6,-0.6].forEach(d => add(box(0.12,0.05,0.12,0), steel, p.x+d+0.2, p.y, p.z+0.11*sd)); }
  // outer: laser-guided bomb
  { const z = 4.85, u = under(W,14.9,z), y = u-0.3; pylon(13.5,15.8,u+0.09,y,z*sd,0.25,0.11); store('lgb', 14.15, y-0.215, z*sd, bombM, bombM, bombD).add(new THREE.Mesh(bandL, yel)); sway(14.5,y,z*sd,0.19); { const g = add(new THREE.SphereGeometry(0.052,14,10), glassD, X(14.15)+1.74, y-0.215, z*sd); } }
  // middle: four 250 kg bombs on a tandem rack
  { const z = 3.55, u = under(W,13.9,z), y = u-0.3; pylon(12.2,14.8,u+0.1,y,z*sd,0.25,0.13); add(box(3.5,0.13,0.17,0.02), skinD, X(13.35), y-0.03, z*sd).name = 'rack'; [12.2,14.4].forEach(s => [1,-1].forEach(k => { add(bandG, yel, 0,0,0, store('b250', s, y-0.17, z*sd+k*0.23, bombM, bombM, bombD)); [0.24,-0.24].forEach(d => rod(V3(X(s)+d,y-0.04,z*sd+k*0.06), V3(X(s)+d,y-0.06,z*sd+k*0.16), 0.022, steel, 6)); })); }
  // inner: KD-88 stand-off missile
  { const z = 2.3, u = under(W,12.9,z), y = u-0.32; pylon(11.1,13.9,u+0.12,y,z*sd,0.3,0.14); store('kd88', 11.95, y-0.21, z*sd, misM, misM, misD); sway(12.3,y,z*sd,0.18); add(new THREE.SphereGeometry(0.1,16,10), glassD, X(11.95)+2.07, y-0.21, z*sd).scale.set(0.9,1,1); } });
// centreline tank
{ const s = 11.2, y = 1.0, g = add(turned([[0,-2.6],[0.05,-2.5],[0.2,-1.9],[0.31,-1.1],[0.33,-0.4],[0.33,0.7],[0.29,1.4],[0.19,2.1],[0.07,2.55],[0,2.65]],30), skinL, X(s), y, 0); g.name = 'tank'; pylon(10.3,12.4,1.52,1.28,0,0.2,0.13); add(finSet([[-1.7,0.18],[-2.4,0.05],[-2.45,0.42],[-2.15,0.42]],0.02,3,PI/2+PI/3), skin, X(s), y, 0);
  [-1.2,-0.2,0.9].forEach(d => { const r = d<-1?0.302:d<0?0.331:0.324, t = add(new THREE.TorusGeometry(r,0.007,5,36), seamM, X(s)+d, y, 0); t.rotation.y = PI/2; }); add(cyl(0.05,0.05,0.02,12), steel, X(s)+0.4, y+0.33, 0); }
// targeting pod under the right duct, datalink pod under the left
[1,-1].forEach(sd => { const s = 9.7, y = 1.23, z = 0.98*sd; pylon(9.25,10.5,1.72,1.38,z,0.12,0.09); add(turned(sd>0?[[0,-1.15],[0.09,-1.13],[0.15,-0.95],[0.16,-0.6],[0.16,0.75],[0.15,0.8]]:[[0,-1.2],[0.06,-1.1],[0.14,-0.8],[0.15,-0.5],[0.15,0.8],[0.12,1.05],[0.06,1.2],[0,1.24]],24), sd>0?skinD:misM, X(s), y, z).name = 'pod';
  if(sd>0){ add(new THREE.SphereGeometry(0.155,20,14), skinD, X(s)+0.88, y, z); const w = add(cyl(0.075,0.075,0.02,16), glassD, X(s)+1.01, y-0.055, z); w.rotation.z = -PI/2-0.4; add(cyl(0.165,0.165,0.03,24), gapM, X(s)+0.76, y, z).rotation.z = PI/2; }
  [0.35,-0.4].forEach(d => { const t = add(new THREE.TorusGeometry(sd>0?0.161:0.151,0.006,5,24), seamM, X(s)+d, y, z); t.rotation.y = PI/2; }); });

// ================= SKIN DETAIL =================
// radome joint, forebody
F.hoop(4.1,0,2*PI,gapM,0.02); [0,1,2,3,4,5].forEach(k => line(F, [[1.6,k*PI/3+0.3],[3.8,k*PI/3+0.3]], misD, 0.014)); F.hoop(5.3,0.75,2*PI-0.75); [9.4,11.2].forEach(s => F.hoop(s,PI-0.9,PI+0.9)); [12.4,14.9,16.2].forEach(s => F.hoop(s,PI-1.2,PI+1.2)); [17.3,18.5].forEach(s => F.hoop(s)); 
line(F, [[7.6,PI],[19.4,PI]]); rivets(F, [4.18,0.1],[4.18,2*PI-0.1], 60);
[0,1].forEach(i => { const sd = i ? -1 : 1, f = a => sd*a, D = DU[i], W = WING[i], T = W.top, Bt = W.bot;
  panel(F, 4.25,f(1.15),5.2,f(1.75), skinL); panel(F, 4.25,f(1.85),5.2,f(2.4), skinD); panel(F, 5.4,f(1.3),6.7,f(1.8), null); panel(F, 5.45,f(1.95),6.3,f(2.45), skinL); panel(F, 6.4,f(1.95),7.1,f(2.45), skinD); line(F, [[5.3,f(1.12)],[8.6,f(1.12)]]);
  rivets(F, [4.3,f(1.2)],[5.15,f(1.2)], 14); rivets(F, [4.3,f(1.7)],[5.15,f(1.7)], 14); rivets(F, [5.45,f(1.35)],[6.65,f(1.35)], 18); rivets(F, [5.45,f(1.75)],[6.65,f(1.75)], 18); rivets(F, [5.4,f(1.06)],[8.4,f(1.06)], 44); rivets(F, [5.5,f(2.4)],[7.05,f(2.4)], 22);
  // gun fairing low on the right, cooling louvres left
  if(sd>0){ const p = F.pt(5.6,2.25); rod(p.clone().add(V3(0.5,0.0,-0.03)), p.clone().add(V3(-0.6,0,0.02)), 0.055, skinD, 14); rod(p.clone().add(V3(0.68,0,-0.03)), p.clone().add(V3(0.3,0,-0.03)), 0.02, darkM, 10); } else vent(F, 5.8, f(1.55), 0.36, 0.2, 6);
  // boarding steps, static ports, vanes, formation strips
  [[6.2,1.62],[6.35,2.0],[7.1,1.62]].forEach(([s,a]) => stick(box(0.2,0.01,0.09,0), darkM, F, s, f(a), 0.005)); stick(cyl(0.035,0.035,0.01,12), steel, F, 4.75, f(1.45), 0.008); { const p = F.pt(4.5,f(1.3)), n = F.nrm(4.5,f(1.3)); rod(p, p.clone().addScaledVector(n,0.09), 0.011, steel, 8); rod(p.clone().addScaledVector(n,0.09), p.clone().addScaledVector(n,0.09).add(V3(0.2,0,0)), 0.009, chrome, 8); }
  line(F, [[4.4,f(1.55)],[5.05,f(1.55)]], slime, 0.05, 0.01);
  // duct flanks
  [8.35,9.6,11.2,12.7,14.9,16.1].forEach(s => line(D, stations(0.35,3.1,0.25).map(a => [s,a]))); line(D, [[8.4,1.25],[16.8,1.25]]); line(D, [[8.4,2.15],[16.8,2.15]]);
  quilt(D, [8.35,9.6,11.2,12.7,14.9,16.1], [1.25,1.68,2.15], (a,b) => [skinL,null,skinD,null,skinL][(a+b*2)%5]); [8.42,9.67,11.27,12.77].forEach(s => rivets(D, [s,1.28],[s,2.12], 14)); rivets(D, [8.5,1.2],[16.6,1.2], 90); rivets(D, [8.5,2.2],[12.9,2.2], 50);
  panel(D, 9.9,1.38,10.8,1.6, skin); vent(D, 15.5, 1.48, 0.42, 0.24, 7); stick(box(0.5,0.03,0.22,0.01), skinD, D, 14.1, 1.35, 0.01); vent(D, 8.95, 1.0, 0.3, 0.2, 5);
  // rear fuselage: air brake, engine access, scoops
  panel(F, 15.0,f(2.25),16.5,f(2.75), skinD); panel(F, 16.7,f(2.3),18.3,f(2.85), skinL); rivets(F, [15.05,f(2.3)],[16.45,f(2.3)], 24); rivets(F, [16.75,f(2.35)],[18.25,f(2.35)], 26); panel(F, 17.45,f(0.5),18.4,f(1.05), skinL); panel(F, 16.4,f(0.5),17.2,f(1.0), skinD); vent(F, 17.95, f(1.35), 0.4, 0.2, 6);
  { const p = F.pt(16.9,f(0.85)); const sc = add(new THREE.SphereGeometry(1,16,10), skin, p.x,p.y,p.z); sc.scale.set(0.5,0.1,0.13); const m = add(cyl(0.07,0.07,0.02,14), darkM, p.x+0.4, p.y+0.03, p.z); m.rotation.z = PI/2; }
  // spine
  [9.3,10.9,12.4].forEach(s => line(SP, [[s,0],[s,f(1.2)]])); line(SP, [[8.9,f(0.75)],[14.5,f(0.75)]]); rivets(SP, [9.0,f(0.82)],[14.4,f(0.82)], 60); patch(SP, rectQ(9.32,f(0.03),10.88,f(0.72)), skinL, 0.003); vent(SP, 11.6, f(0.9), 0.4, 0.14, 6);
  // wings
  const f2 = W.f; [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.16, skinL, 1.4, 3.95); edgeBand(S, W, 0.16, skinL, 4.08, 6.15);
    line(S, [[f2(15.05,1.35),1.35],[f2(15.1,3.6),3.6]].map(([t,b]) => [1-1.15/(W.te(b)-W.le(b)),b]), gapM, 0.024); line(S, [[1-0.75/(W.te(3.8)-W.le(3.8)),3.8],[1-0.52/(W.te(5.9)-W.le(5.9)),5.9]], gapM, 0.022);
    [1.35,3.6].forEach(b => line(S, [[1-1.15/(W.te(b)-W.le(b)),b],[0.995,b]], gapM, 0.022)); [[3.8,0.75],[5.9,0.52]].forEach(([b,c]) => line(S, [[1-c/(W.te(b)-W.le(b)),b],[0.995,b]], gapM, 0.022));
    [0.17,0.42,0.6].forEach(t => { line(S, [[t,1.5],[t,3.95]]); line(S, [[t+0.03,4.1],[t+0.03,6.1]]); rivets(S, [t+0.012,1.5],[t+0.012,3.95], 34); rivets(S, [t+0.045,4.1],[t+0.045,6.05], 26); });
    [2.0,2.75,3.4,4.5,5.15,5.75].forEach(b => { line(S, [[0.06,b],[0.74,b]]); rivets(S, [0.07,b+0.04],[0.73,b+0.04], 30); }); line(S, [[0.02,6.12],[0.98,6.12]]);
    patch(S, rectQ(0.18,2.02,0.41,2.73), skinD, 0.003); patch(S, rectQ(0.43,2.77,0.59,3.38), skinL, 0.003); patch(S, rectQ(0.46,4.52,0.62,5.13), skinD, 0.003); patch(S, rectQ(0.2,3.42,0.41,3.94), skinL, 0.003); });
  [2.0,3.1,4.4,5.4].forEach(b => { const m = stick(new THREE.SphereGeometry(1,16,10), skin, Bt, 0.83, b, 0.0, V3(-1,0,0)); m.scale.set(0.42,0.07,0.06); }); [4.0,4.7,5.3,6.0].forEach(b => wick(W,b,0.16));
  lampBall(W.pt(0.04,6.18,0), 0.045, sd>0?grnL:redL, 2.2); band(T, 5.45, 0.42); band(Bt, 5.45, 0.42);
  { const p = Bt.pt(0.05,1.75); lampBall(p, 0.06, lamp, 1); }
  // walkway edge lines on the wing root
  line(T, [[0.2,1.5],[0.7,1.5]], gapM, 0.03);
  // fin
  const S = i ? FN.bot : FN.top; edgeBand(S, FN, 0.17, skinL, 0.75, 3.0); [0.3,0.52].forEach(t => { line(S, [[t,0.5],[t,2.95]]); rivets(S, [t+0.012,0.5],[t+0.012,2.9], 34); }); line(S, [[0.76,0.25],[0.72,2.4]], gapM, 0.026); [0.25,2.4].forEach(b => line(S, [[0.74,b],[0.995,b]], gapM, 0.024)); [0.75,1.3,1.85,2.62].forEach(b => { line(S, [[0.06,b],[b>2.5?0.98:0.73,b]]); rivets(S, [0.08,b+0.04],[0.71,b+0.04], 28); });
  patch(S, rectQ(0.31,0.77,0.51,1.28), skinD, 0.003); patch(S, rectQ(0.53,1.32,0.71,1.83), skinL, 0.003); patch(S, rectQ(0.01,2.66,0.98,2.98), radM, 0.004); band(S, 2.18, 0.36); line(S, [[0.35,1.6],[0.5,1.6]], slime, 0.05); line(i?FL.bot:FL.top, [[0.06,0.5],[0.6,0.5]]);
  [0.9,1.6,2.3,2.9].forEach(b => { if(!i) wick(FN,b,0.16); });
  // ventral fins
  [VEN[i].top,VEN[i].bot].forEach(q => { edgeBand(q, VEN[i], 0.1, skinL); line(q, [[0.1,0.28],[0.97,0.28]]); line(q, [[0.55,0.3],[0.55,0.82]]); rivets(q, [0.14,0.33],[0.95,0.33], 18); });
  // warning receivers and team stripe along the flank
  { const p = FN.pt(0.985,2.75,0); if(!i) add(new THREE.SphereGeometry(0.05,12,8), radM, p.x,p.y,p.z).scale.set(2.4,1,1.2); stick(cyl(0.05,0.06,0.03,14), radM, F, 4.4, f(2.0), 0.012); }
  line(F, [[4.25,f(1.27)],[7.05,f(1.27)]], team, 0.11, 0.011, 0.15); line(D, [[7.7,1.27],[16.7,1.27]], team, 0.12, 0.012, 0.15);
});
// aerials, beacons, windscreen wiper line, centre canopy bow and mirrors
blade(SP, 9.9, 0, 0.26, 0.34); blade(SP, 12.0, 0, 0.16); blade(F, 5.1, PI, 0.16); blade(F, 8.1, PI, 0.22, 0.3); blade(F, 14.9, PI, 0.18); blade(F, 16.9, PI, 0.14);
line(CS, [[4.95,0],[5.65,0]], frameM, 0.04, 0.008); [5.8,7.2].forEach(s => { const p = CS.pt(s,0); add(box(0.05,0.05,0.14,0.01), frameM, p.x, p.y+0.02, 0); });
stick(new THREE.SphereGeometry(0.07,14,8), redL, SP, 13.0, 0, 0).scale.y = 0.7; stick(new THREE.SphereGeometry(0.06,14,8), redL, F, 15.4, PI, 0).scale.y = 0.7;
}});
