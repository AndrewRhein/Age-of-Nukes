// (coordinates as built in this file: ground y=0, before the viewer re-centres the model by a few cm along x)
// ENGINE NOZZLE EXIT CENTRES (x, y, z), model metres, nose +X:  right (-7.90, 1.84, 0.62)   left (-7.90, 1.84, -0.62)   exit radius 0.41
registerVehicle({ id:'cn-j35', name:'Shenyang J-35A', nation:'China', role:'Stealth strike fighter', build(K){
// J-35A: 17.3 m long, 11.5 m span, 4.8 m high. s = metres aft of the nose tip.
// The two all-moving tailplanes are the moving 'stab' groups; the canted fins are fixed.
const XN = 8.6, X = s => XN - s;
const SKIN = 0x5f676c, SKINL = 0x6d757a, SKIND = 0x535b60, RAM = 0x70787c, SEAM = 0x3b4246, FAST = 0x495054, GLASS = 0x252a2c;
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

// ---------------- blended body: height field on top, rounded trapezoid below ----------------
const bell = t => { t = Math.abs(t); return t >= 1 ? 0 : (1-t*t)*(1-t*t); };
function top(s, z, W){ z = Math.abs(z); const wa = B.WA(s), t = cl01(1 - (z/wa)*(z/wa));
  return B.yc(s) + B.HA(s)*Math.pow(t, B.k(s)) + (W ? B.eh(s)*bell((z-B.ez)/B.ew) - B.roll*Math.pow(z/W, 6) : 0); }
function low(s, w, c){ const W = c.W(s), y0 = top(s, W, c.roll ? W : 0), Wb = c.Wb(s), yb = c.yb(s), r = c.rho(s); let z, y; w = cl01(w);
  if(w < 0.3){ const t = w/0.3*(1-r); z = lerp(W,Wb,t); y = lerp(y0,yb,t); }
  else if(w < 0.7){ const t = (w-0.3)/0.4, az = lerp(W,Wb,1-r), ay = lerp(y0,yb,1-r), bz = Wb*(1-r); z = (1-t)*(1-t)*az+2*t*(1-t)*Wb+t*t*bz; y = (1-t)*(1-t)*ay+2*t*(1-t)*yb+t*t*yb; }
  else { z = Wb*(1-r)*(1-(w-0.7)/0.3); y = yb; }
  if(c.tun) y += c.tun(s)*bell(z/0.42);
  if(c.bump) z += c.bump(s, w);
  return [z,y]; }
// c = section set; returns ring maker and four skins (upper/lower, right/left)
function hull(c){
  const sh = (s,z,y) => c.shift ? c.shift(s,z,y) : 0;
  const pu = (s,z,sd,d=0) => { const W = c.W(s), zz = Math.min(W,Math.abs(z)), y = top(s,zz,c.roll?W:0) + (c.off ? c.off(s,zz) : 0); return V3(X(s+sh(s,zz,y)), y-d, zz*sd*(1-d/2)); };
  const pl = (s,w,sd,d=0) => { const [z,y] = low(s,w,c), a = cl01(1-w/0.55), b = cl01((w-0.45)/0.2); return V3(X(s+sh(s,z,y)), y+d*b, (z-d*a)*sd); };
  const nu = c.nu||22, nl = c.nl||20;
  const ring = (s,d=0) => { const r = [], W = c.W(s); for(let i=0;i<nu;i++) r.push(pu(s, W*Math.sin(i/nu*PI/2), 1, d)); for(let i=0;i<=nl;i++) r.push(pl(s,i/nl,1,d));
    for(let i=nl-1;i>=0;i--) r.push(pl(s,i/nl,-1,d)); for(let i=nu-1;i>0;i--) r.push(pu(s, W*Math.sin(i/nu*PI/2), -1, d)); return r; };
  const hard = [nu, nu+2*nl];
  const U = [1,-1].map(sd => surface((s,z) => pu(s,z,sd), () => V3(0,1,0)));
  const L = [1,-1].map(sd => surface((s,w) => pl(s,w,sd), (s,w) => { const p = pl(s,w,sd); return V3(0, w>0.45?-1:-0.15, w<0.8?sd:0); }));
  return {ring, hard, U, L, c};
}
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
  const mk = (f, tooth) => t => Array.from({length:seg}, (_,i) => { const a = 2*PI*i/seg, k = (i%4)/4, tr = Math.abs(k-0.5)*2, r = f(t) + (tooth ? 0.009*(1-tr) : 0), sx = s0 + L*t + (t>0.97 ? -0.10*tr : 0); return V3(X(sx), y+r*Math.cos(a), z+r*Math.sin(a)); });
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
  const q = []; for(let j=0;j<=2*teeth;j++) q.push([L/2-(j%2)*0.07, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2+(j%2)*0.07, -H*j/(2*teeth)]);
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
  arch(c.s1-0.08, 0.13, frameM); c.bows.forEach(s => arch(s, 0.075, frameM));
  return S;
}
function blade(S, a, b, h=0.2, L=0.26){ const sh = new THREE.Shape([[L/2,0],[-L/2,0],[-L*0.42,h],[-L*0.05,h]].map(p => new THREE.Vector2(p[0],p[1]))), g = new THREE.ExtrudeGeometry(sh,{depth:0.014,bevelEnabled:false}); g.translate(0,0,-0.007); stick(g, skinD, S, a, b, -0.004, V3(1,0,0)); stick(box(L*1.25,0.012,0.06,0), skinD, S, a, b, 0.004, V3(1,0,0)); }
// faceted sensor window with frame
function sensor(S, a, b, r=0.07){ stick(cyl(r*1.35,r*1.4,0.014,6), skinD, S, a, b, 0.005); stick(cyl(r,r,0.012,6), glassD, S, a, b, 0.012); }
function vent(S, a, b, L, w, n){ stick(box(L,0.008,w,0), darkM, S, a, b, 0.006, V3(-1,0,0)); for(let i=0;i<n;i++) stick(box(0.022,0.022,w,0), skinD, S, a-L/2+L*(i+0.5)/n, b, 0.012, V3(-1,0,0)); }
// ================= BODY =================
const LIP = 5.75, JOIN = 8.0;
const B = {
  WA: pchip([[0,0.004],[0.12,0.09],[0.4,0.23],[1,0.42],[1.8,0.61],[2.6,0.75],[3.4,0.85],[4.4,0.92],[5.75,0.97],[7,1.0],[8.5,1.0],[10,0.95],[12,0.86],[15.6,0.76]]),
  yc: pchip([[0,2.0],[0.4,2.01],[1,2.03],[1.8,2.07],[2.6,2.11],[3.4,2.15],[4.4,2.18],[5.75,2.2],[12,2.22],[15.6,2.2]]),
  HA: pchip([[0,0.004],[0.12,0.07],[0.4,0.14],[1,0.27],[1.8,0.41],[2.6,0.52],[3.4,0.6],[5,0.7],[6.4,0.9],[7.2,0.9],[8.5,0.72],[10,0.5],[12,0.28],[14,0.12],[15.6,0.05]]),
  k: pchip([[0,1],[4.6,1],[6.6,1.5],[8.5,2],[15.6,2]]),
  eh: pchip([[0,0],[10,0],[12.5,0.1],[14.5,0.18],[15.6,0.2]]), ez: 0.62, ew: 0.6, roll: 0.07
};
const fore = hull({ W: B.WA, Wb: s => B.WA(s)*0.72,
  yb: pchip([[0,1.996],[0.12,1.92],[0.4,1.82],[1,1.66],[1.8,1.51],[2.6,1.41],[3.4,1.33],[4.4,1.27],[5.75,1.21],[6.6,1.18],[8.5,1.18]]),
  rho: pchip([[0,1],[1.6,0.95],[3.4,0.8],[5.75,0.6],[8.5,0.5]]), nu:14, nl:18,
  bump: (s,w) => 0.24*bell((s-5.75)/1.3)*bell((w-0.22)/0.34) });
const body = hull({ W: pchip([[5.75,1.5],[7,1.56],[9,1.6],[11,1.6],[13,1.52],[14.6,1.36],[15.6,1.22]]), Wb: pchip([[5.75,1.24],[10,1.3],[13,1.22],[15.6,1.02]]),
  yb: pchip([[5.75,1.18],[7.4,1.14],[11,1.14],[13.4,1.2],[15.6,1.34]]), rho: pchip([[5.75,0.26],[10,0.32],[12.6,0.55],[15.6,0.75]]), tun: pchip([[5.75,0],[10.8,0],[12.8,0.13],[15.6,0.24]]), roll:true,
  off: (s,z) => s < JOIN-0.01 ? -0.02*cl01((B.WA(s)+0.12-z)/0.1) : 0,
  shift: (s,z,y) => { const d = cl01(1-(s-LIP)/2.9); return d*(0.42*cl01((Math.abs(z)-0.85)/0.7) + 0.72*cl01((2.12-y)/0.93)); } });
add(loft([0,0.03,0.07,0.14,0.25,0.4,0.6,0.85,1.15,1.5,1.9].map(s => fore.ring(s)), {hard:fore.hard, cap0:true}), skinL).name = 'radome';
add(loft(stations(1.9,JOIN,0.2).map(s => fore.ring(s)), {hard:fore.hard}), skin).name = 'forebody';
add(loft(stations(LIP,15.6,0.2).map(s => body.ring(s)), {hard:body.hard, cap1:true}), skin).name = 'body';
add(loft([body.ring(LIP), body.ring(LIP,0.045)], {hard:body.hard}), skinL).name = 'lip';
add(loft([body.ring(LIP,0.045), body.ring(6.05,0.07), body.ring(6.35,0.085)], {hard:body.hard, inward:true}), ductM);
add(loft([body.ring(6.35,0.085), body.ring(7,0.11), body.ring(7.85,0.14)], {hard:body.hard, inward:true, cap1:true}), darkM);
const BU = body.U, BL = body.L, FU = fore.U, FL = fore.L;

// ================= CANOPY =================
const CS = canopy({ s0:2.95, s1:6.7, w: pchip([[2.95,0.03],[3.3,0.25],[3.9,0.41],[4.6,0.47],[5.4,0.46],[6.1,0.4],[6.7,0.33]]),
  top: pchip([[2.95,2.64],[3.45,2.9],[4.05,3.14],[4.7,3.27],[5.35,3.29],[6.05,3.22],[6.7,3.12]]), bows:[4.15] });

// ================= WINGS =================
const WING = [1,-1].map(sd => { const an = 1.2*PI/180;
  return lifting({ name:'wing', O:V3(XN,2.08,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd), n:12,
    le:[[1.25,7.0],[1.6,7.55],[2.0,8.2],[5.65,10.84],[5.75,11.15]], te:[[1.25,13.05],[1.6,12.98],[5.65,12.0],[5.75,11.9]], th:[[1.25,0.28],[1.6,0.26],[2.0,0.24],[5.65,0.075],[5.75,0.03]] }); });
// tail booms carry the fins on top and the tailplanes outboard
const BOOM = [1,-1].map(sd => { const w = pchip([[11.6,0.04],[12.6,0.24],[14,0.3],[15.4,0.27],[16.4,0.14],[16.8,0.04]]), h = pchip([[11.6,0.04],[12.6,0.18],[14,0.24],[15.4,0.2],[16.4,0.1],[16.8,0.03]]);
  const pt = (s,a) => V3(X(s), 2.06+h(s)*Math.cos(a), sd*(1.4+w(s)*Math.sin(a)));
  add(loft(stations(11.6,16.8,0.22).map(s => Array.from({length:24},(_,i) => pt(s,2*PI*i/24))), {cap0:true, cap1:true}), skin).name = 'boom';
  return surface(pt, (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); });
const cant = 25*PI/180;
const FIN = [1,-1].map(sd => { const Bv = V3(0,Math.cos(cant),Math.sin(cant)*sd), C = V3(0,-Math.sin(cant)*sd,Math.cos(cant)).multiplyScalar(sd);
  return lifting({ name:'fin', O:V3(XN,2.18,1.42*sd), B:Bv, C, n:9, le:[[-0.1,11.45],[0.12,11.85],[2.76,14.0],[2.86,14.3]], te:[[-0.1,14.7],[0.12,14.72],[2.76,15.2],[2.86,15.1]], th:[[-0.1,0.24],[0.12,0.19],[2.76,0.065],[2.86,0.025]] }); });

// ================= TAILPLANES (all-moving, one group per side) =================
const STAB_R=group(-6.55,2.04,1.7);
STAB_R.userData.part='stab'; STAB_R.name = 'stab_r';
const STAB_L=group(-6.55,2.04,-1.7);
STAB_L.userData.part='stab'; STAB_L.name = 'stab_l';
[1,-1].forEach((sd,i) => into(i ? STAB_L : STAB_R, () => {
  const c = lifting({ name:'tailplane', O:V3(XN,2.04,0), B:V3(0,0,sd), C:V3(0,1,0), n:8, le:[[1.74,13.55],[3.92,15.2],[4.0,15.42]], te:[[1.74,16.55],[2.3,16.95],[3.92,16.62],[4.0,16.5]], th:[[1.74,0.15],[3.92,0.055],[4.0,0.02]] });
  rod(V3(-6.55,2.04,1.5*sd), V3(-6.55,2.04,1.86*sd), 0.055, steel, 14);
  [c.top,c.bot].forEach(S => { edgeBand(S, c, 0.16, ramM); line(S, [[0.4,1.84],[0.4,3.75]]); line(S, [[0.76,1.84],[0.76,3.75]]); [1.86,2.5,3.2].forEach(b => line(S, [[0.1,b],[0.96,b]]));
    rivets(S, [0.42,1.9],[0.42,3.7], 20); rivets(S, [0.74,1.9],[0.74,3.7], 18); rivets(S, [0.12,2.54],[0.94,2.54], 18); patch(S, rectQ(0.42,2.52,0.74,3.18), skinL); });
  band(c.top, 3.6, 0.18);
  [2.4,3.0,3.8].forEach(b => wick(c,b,0.13)); }));

// ================= EXHAUSTS =================
[1,-1].forEach(sd => { const sh = add(lathe([[0.54,-0.9],[0.54,0.1],[0.52,0.32],[0.5,0.32],[0.5,-0.2]],40), skinD, X(15.5), 1.84, 0.62*sd); sh.rotation.z = PI/2; sh.name = 'shroud';
  const hot = add(lathe([[0.544,0],[0.544,0.1],[0.525,0.3]],40), burnt, X(15.5), 1.84, 0.62*sd); hot.rotation.z = PI/2;
  nozzle(15.72, 16.5, 1.84, 0.62*sd, 0.495, 0.41); });
add(loft(stations(14.9,16.0,0.14).map(s => { const t = (s-14.9)/1.1, w = 0.15*(1-0.8*t*t), h = 0.2*(1-0.8*t*t); return Array.from({length:18},(_,i) => V3(X(s), 2.08+h*Math.cos(2*PI*i/18), w*Math.sin(2*PI*i/18))); }), {cap1:true}), skinD).name = 'tailCone';

// ================= UNDERCARRIAGE =================
[0,1].forEach(i => { const sd = i ? -1 : 1;
  mainGear(10.35, 1.56, 0.43, 0.29, sd, 1.4);
  well(BL[i], 9.5, 0.36, 11.0, 0.62, 5);
  door(V3(X(10.25),1.18,0.88*sd), 1.5, 0.5, -sd*0.12, 3); door(V3(X(9.6),1.5,1.48*sd), 0.56, 0.32, sd*0.75, 2);
  well(FL[i], 3.5, 0.87, 5.0, 1, 5); door(V3(X(4.2),1.28,0.27*sd), 1.25, 0.4, sd*0.14, 3); });
noseGear(4.45, 0.33, 0.21, false, 1.32, 0.75);

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, fu = FU[i], fl = FL[i], bu = BU[i], bl = BL[i], W = WING[i];
  // forebody
  saw(fu, [1.9,0],[1.9,0.62],[0.1,0],4,gapM,0.015); saw(fl, [1.9,0.02],[1.9,1],[0.1,0],6,gapM,0.015); line(fl, [[0.1,0.02],[5.5,0.02]], seamM, 0.014);
  saw(fu, [2.65,0.02],[2.65,0.7],[0.11,0],4); line(fu, [[2.75,0.62],[5.7,0.74]]); line(fu, [[6.75,0.34],[7.9,0.44]]); rivets(fu, [2.85,0.68],[5.6,0.79], 32);
  panel(fl, 2.1,0.2,2.9,0.42, skinL); panel(fl, 3.0,0.12,4.1,0.42, skinD); panel(fl, 4.2,0.12,4.95,0.42); saw(fl, [5.1,0.02],[5.1,0.62],[0.1,0],4); rivets(fl, [3.05,0.15],[4.05,0.15], 14); rivets(fl, [3.05,0.39],[4.05,0.39], 14);
  panel(fl, 2.2,0.54,3.3,0.74); rivets(fl, [2.25,0.57],[3.25,0.57], 14); saw(fl, [5.2,0.7],[5.2,1],[0.1,0],3); line(fl, [[4.75,0.04],[4.85,0.5],[5.2,0.6]]);
  // inlet lip band and duct side
  line(bl, [[5.95,0.01],[5.95,0.5],[5.95,0.98]], seamM, 0.016); line(bu, [[5.95,1.1],[5.95,1.48]], seamM, 0.016);
  saw(bl, [6.9,0.01],[6.9,0.3],[0.12,0],2); line(bl, [[6.9,0.31],[10.6,0.31]]); panel(bl, 7.3,0.09,8.9,0.26, skinL); rivets(bl, [7.4,0.11],[8.8,0.11], 20); rivets(bl, [7.4,0.24],[8.8,0.24], 20); panel(bl, 9.05,0.09,10.4,0.26, skinD);
  panel(bl, 11.3,0.06,12.6,0.24); [11.2,12.8,14.0,15.1].forEach(s => line(bl, [[s,0.02],[s,0.98]]));
  // belly bay
  const wb = rectQ(6.9,0.68,10.3,1); patch(bl, wb, ramM, 0.004, 16, 4); [0.68,0.999].forEach(w => line(bl, [[6.9,w],[10.3,w]], gapM, 0.022)); saw(bl, [6.9,0.68],[6.9,1],[0.13,0],3,gapM,0.022); saw(bl, [10.3,0.68],[10.3,1],[-0.13,0],3,gapM,0.022);
  rivets(bl, [7.1,0.71],[10.1,0.71], 34); rivets(bl, [7.1,0.96],[10.1,0.96], 34); [7.4,8.4,9.6].forEach(s => stick(box(0.2,0.02,0.06,0), skinD, bl, s, 0.665, 0.006));
  panel(bl, 11.4,0.45,12.7,0.66, skinD); panel(bl, 12.9,0.45,14.3,0.66, skinD); rivets(bl, [11.5,0.47],[14.2,0.47], 30); rivets(bl, [11.5,0.64],[14.2,0.64], 30); vent(bl, 14.7, 0.55, 0.32, 0.18, 5);
  // upper deck
  line(bu, [[8,0],[8,1.5]]); line(bu, [[6.7,0.62],[8,0.66],[10.8,0.7]]); line(bu, [[10.8,0.02],[10.8,1.5]]); saw(bu, [9.3,0.7],[9.3,1.55],[0.12,0],4); rivets(bu, [8.1,0.72],[10.7,0.75], 34);
  panel(bu, 9.5,0.78,10.65,1.42, skinL); panel(bu, 8.15,0.82,9.1,1.34, team); panel(bu, 6.95,1.1,7.5,1.42, skinD); line(bu, [[7.22,1.1],[7.22,1.42]]);
  [[10.95,12.5],[12.7,14.1],[14.25,15.1]].forEach(([a,b],n) => { const w1 = n>1 ? 1.06 : 1.16; panel(bu, a,0.2,b,w1, n===1 ? skinD : null); rivets(bu, [a+0.05,0.25],[b-0.05,0.25], 16); rivets(bu, [a+0.05,w1-0.05],[b-0.05,w1-0.05], 16); rivets(bu, [a+0.05,0.3],[a+0.05,w1-0.1], 10); line(bu, [[(a+b)/2,0.2],[(a+b)/2,w1]]); });
  vent(bu, 11.7, 0.72, 0.46, 0.28, 7); vent(bu, 13.4, 0.64, 0.38, 0.24, 6); saw(bu, [15.2,0.05],[15.2,1.15],[0.1,0],5,gapM,0.015); patch(bu, rectQ(15.32,0.04,15.56,1.15), burnt, 0.004, 4, 14);
  // wing
  const f = W.f, T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b);
  [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.19, ramM, 1.65, 5.6);
    line(S, stations(2.15,5.5,0.5).map(b => [0.52/ch(b)+0.03,b]), gapM, 0.022); line(S, stations(1.8,5.05,0.5).map(b => [1-lerp(1.1,0.5,(b-1.8)/3.25)/ch(b),b]), gapM, 0.026);
    line(S, [[1-1.1/ch(1.8),1.8],[0.995,1.8]], gapM, 0.022); line(S, [[1-0.5/ch(5.05),5.05],[0.995,5.05]], gapM, 0.022); line(S, [[1-0.8/ch(3.42),3.42],[0.995,3.42]], gapM, 0.024);
    line(S, stations(1.65,4.4,0.6).map(b => [f(lerp(9.6,10.9,(b-1.65)/2.75),b),b])); rivets(S, [f(9.66,1.7),1.7],[f(10.96,4.4),4.4], 30);
    [2.45,3.25,4.05,4.8].forEach(b => { line(S, [[0.18,b],[0.78,b]]); rivets(S, [0.2,b+0.045],[0.76,b+0.045], 18); }); line(S, [[0.02,5.4],[0.98,5.4]]); });
  patch(T, rectQ(0.45,2.47,0.72,3.23), skinL); patch(T, rectQ(0.45,3.27,0.7,4.03), skinD); patch(T, rectQ(0.2,1.75,0.42,2.43), skinD);
  [2.4,3.4,4.4].forEach(b => { const m = stick(new THREE.SphereGeometry(1,16,10), skin, Bt, 0.84, b, 0.01, V3(-1,0,0)); m.scale.set(0.55,0.07,0.07); });
  [2.4,3.3,4.2,4.9,5.4].forEach(b => wick(W,b)); { const p = W.pt(0.1,5.7,0), n = add(new THREE.SphereGeometry(0.045,12,8), sd>0?grnL:redL, p.x,p.y,p.z); n.scale.set(2.2,0.6,0.7); }
  line(T, [[0.45,5.56],[0.75,5.56]], slime, 0.05, 0.008);
  // fins and booms
  const Fn = FIN[i]; [Fn.top,Fn.bot].forEach(S => { edgeBand(S, Fn, 0.16, ramM); line(S, [[0.32,0.15],[0.32,2.6]]); line(S, [[0.72,0.3],[0.72,2.2]], gapM, 0.026); line(S, [[0.72,0.3],[0.99,0.3]], gapM, 0.022); line(S, [[0.72,2.2],[0.99,2.2]], gapM, 0.022); [0.8,1.5,2.55].forEach(b => line(S, [[0.1,b],[b>2.5?0.97:0.72,b]]));
    rivets(S, [0.34,0.2],[0.34,2.5], 26); rivets(S, [0.7,0.3],[0.7,2.2], 24); rivets(S, [0.12,0.84],[0.7,0.84], 20); patch(S, rectQ(0.34,0.82,0.7,1.47), skinL);
    band(S, 1.95, 0.32); line(S, [[0.3,2.4],[0.62,2.4]], slime, 0.045); });
  [0.9,1.5,2.1,2.7].forEach(b => wick(Fn,b,0.14)); { const p = Fn.pt(0.97,2.82,0); add(new THREE.SphereGeometry(0.03,10,6), lamp, p.x,p.y,p.z); }
  [12.7,13.8,15.0,16.0].forEach(s => line(BOOM[i], stations(0.2,2.9,0.45).map(a => [s,a]))); line(BOOM[i], [[12.3,1.9],[16.5,1.9]]); rivets(BOOM[i], [12.8,1.75],[16.0,1.75], 30); { const p = BOOM[i].pt(16.75,0); add(new THREE.SphereGeometry(0.035,10,6), lamp, p.x-0.02,p.y-0.03,p.z); }
  // sensors, probe, lights
  sensor(fl, 2.35, 0.1, 0.055); sensor(fu, 2.4, 0.3, 0.04); sensor(bu, 8.9, 0.5, 0.045); { const p = fl.pt(1.35,0.16), n = fl.nrm(1.35,0.16), q = p.clone().addScaledVector(n,0.07); rod(p,q,0.012,steel,8); rod(q,q.clone().add(V3(0.17,0,0)),0.009,chrome,8,0.005); }
  line(fl, [[2.55,0.09],[3.1,0.09]], slime, 0.045, 0.009); stick(box(0.2,0.01,0.07,0), darkM, fl, 4.5, 0.25, 0.006); stick(box(0.2,0.01,0.07,0), darkM, fl, 4.6, 0.45, 0.006);
  // slim team stripe from forebody to duct, wingtip flash
  line(fl, [[2.7,0.05],[4.95,0.05]], team, 0.085, 0.011, 0.15); line(bl, [[6.4,0.045],[10.4,0.045]], team, 0.095, 0.011, 0.15);
  band(T, 5.2, 0.3);
});
// gun muzzle fairing on the left shoulder
{ const m = stick(new THREE.SphereGeometry(1,18,12), skin, BU[1], 7.6, 1.22, 0.0, V3(1,0,0)); m.scale.set(0.8,0.09,0.13); const p = BU[1].pt(6.95,1.22); rod(V3(p.x-0.1,p.y+0.035,p.z), V3(p.x+0.02,p.y+0.035,p.z), 0.028, darkM, 12); }
line(BU[0], [[8.05,0],[15.1,0]]); blade(BU[0], 9.0, 0, 0.17); blade(BU[0], 10.6, 0, 0.14); blade(FL[0], 5.4, 1, 0.16); blade(BL[0], 11.1, 1, 0.18); blade(FL[0], 3.05, 1, 0.12);
line(FU[0], [[0.5,0],[2.8,0]]); line(FL[0], [[0.9,1],[3.4,1]]);
stick(new THREE.SphereGeometry(0.06,14,8), redL, BU[0], 9.8, 0, 0.0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.05,14,8), redL, BL[0], 10.8, 0.99, 0.0).scale.y = 0.6;
// faceted electro-optical window under the nose
{ const P = FL[0].pt(2.35,1); const h = add(new THREE.CylinderGeometry(0.2,0.1,0.17,8,1), glassD, P.x, P.y-0.045, 0); h.scale.set(1.5,1,1); const r = add(new THREE.CylinderGeometry(0.215,0.205,0.05,8,1), skinD, P.x, P.y+0.02, 0); r.scale.set(1.5,1,1); [-0.12,0,0.12].forEach(z => add(box(0.42,0.014,0.014,0), skinD, P.x, P.y-0.13, z*0.6)); }
}});
