// ENGINE NOZZLE EXIT CENTRES (x, y, z), model metres, nose +X:  right (-10.12, 1.86, 0.70)   left (-10.12, 1.86, -0.70)   exit radius 0.45
// (coordinates as built in this file: ground y=0, before the viewer re-centres the model by a few cm along x)
registerVehicle({ id:'cn-j20', name:'Chengdu J-20', nation:'China', role:'Stealth air-superiority fighter', build(K){
// J-20: 21.2 m long, 13.0 m span, 4.7 m high. s = metres aft of the nose tip.
// The two canards are the moving 'stab' groups; the canted fins are fixed here.
const XN = 10.6, X = s => XN - s;
const SKIN = 0x4f565d, SKINL = 0x5a6168, SKIND = 0x454b52, RAM = 0x565d64, SEAM = 0x31363b, FAST = 0x3e4449, GLASS = 0x292720;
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
const LIP = 7.0, JOIN = 9.5;
const B = {
  WA: pchip([[0,0.004],[0.15,0.08],[0.5,0.21],[1.2,0.4],[2.2,0.6],[3.2,0.74],[4.2,0.84],[5.4,0.92],[7,0.98],[8.6,1.02],[10,1.02],[12,1],[14,0.95],[17,0.85],[20,0.8]]),
  yc: pchip([[0,1.99],[0.5,2.0],[1.2,2.03],[2.2,2.08],[3.2,2.13],[4.2,2.17],[5.4,2.2],[7,2.22],[14,2.22],[20,2.2]]),
  HA: pchip([[0,0.004],[0.15,0.06],[0.5,0.13],[1.2,0.26],[2.2,0.41],[3.2,0.52],[4.2,0.58],[6.4,0.66],[7.8,0.84],[8.6,0.83],[10,0.66],[12,0.44],[14,0.26],[16,0.15],[18,0.08],[20,0.04]]),
  k: pchip([[0,1],[5.5,1],[8,1.55],[10,2],[20,2]]),
  eh: pchip([[0,0],[13,0],[16,0.09],[18.5,0.19],[20,0.22]]), ez: 0.7, ew: 0.66, roll: 0.07
};
const fore = hull({ W: B.WA, Wb: s => B.WA(s)*0.74,
  yb: pchip([[0,1.986],[0.15,1.92],[0.5,1.83],[1.2,1.69],[2.2,1.54],[3.2,1.43],[4.2,1.35],[5.4,1.28],[7,1.21],[8,1.17],[10,1.17]]),
  rho: pchip([[0,1],[2,0.95],[4,0.8],[7,0.6],[10,0.5]]), nu:14, nl:18,
  bump: (s,w) => 0.24*bell((s-7.0)/1.5)*bell((w-0.22)/0.34) });
const body = hull({ W: pchip([[7,1.62],[8.5,1.67],[11,1.72],[14,1.72],[16.5,1.66],[18.5,1.5],[19.6,1.38]]), Wb: pchip([[7,1.36],[14,1.4],[17,1.32],[19.6,1.16]]),
  yb: pchip([[7,1.17],[9,1.13],[14.5,1.13],[17,1.19],[19.6,1.3]]), rho: pchip([[7,0.24],[13,0.28],[16,0.5],[19.6,0.72]]), tun: pchip([[7,0],[13.6,0],[16,0.14],[19.6,0.26]]), roll:true,
  off: (s,z) => s < JOIN-0.01 ? -0.02*cl01((B.WA(s)+0.12-z)/0.1) : 0,
  shift: (s,z,y) => { const d = cl01(1-(s-LIP)/3.4); return d*(0.5*cl01((Math.abs(z)-0.85)/0.8) + 0.95*cl01((2.14-y)/0.95)); } });
add(loft([0,0.03,0.08,0.16,0.28,0.45,0.7,1,1.35,1.7,2.1,2.5].map(s => fore.ring(s)), {hard:fore.hard, cap0:true}), skinL).name = 'radome';
add(loft(stations(2.5,JOIN,0.2).map(s => fore.ring(s)), {hard:fore.hard}), skin).name = 'forebody';
add(loft(stations(LIP,19.6,0.2).map(s => body.ring(s)), {hard:body.hard, cap1:true}), skin).name = 'body';
// inlet lip, pale throat and dark duct
add(loft([body.ring(LIP), body.ring(LIP,0.045)], {hard:body.hard}), skinL).name = 'lip';
add(loft([body.ring(LIP,0.045), body.ring(7.35,0.07), body.ring(7.7,0.085)], {hard:body.hard, inward:true}), ductM);
add(loft([body.ring(7.7,0.085), body.ring(8.4,0.11), body.ring(9.35,0.14)], {hard:body.hard, inward:true, cap1:true}), darkM);
const [FUr,FUl] = fore.U, [FLr,FLl] = fore.L, BU = body.U, BL = body.L, FU = fore.U, FL = fore.L;

// ================= CANOPY =================
const CS = canopy({ s0:3.75, s1:8.0, w: pchip([[3.75,0.03],[4.15,0.24],[4.8,0.39],[5.6,0.45],[6.6,0.44],[7.4,0.38],[8,0.31]]),
  top: pchip([[3.75,2.7],[4.3,2.93],[5,3.16],[5.8,3.29],[6.5,3.3],[7.3,3.2],[8,3.08]]), bows:[5.05] });

// ================= WINGS =================
const WING = [1,-1].map(sd => { const an = 2.2*PI/180;
  return lifting({ name:'wing', O:V3(XN,2.11,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd), n:14,
    le:[[1.35,10.85],[1.72,11.4],[2.2,12.3],[6.42,16.66],[6.5,16.95]], te:[[1.35,18.95],[1.72,18.88],[6.42,17.98],[6.5,17.9]], th:[[1.35,0.3],[1.72,0.27],[2.2,0.25],[6.42,0.075],[6.5,0.03]] }); });
// canted tail fins on their fixed roots, ventral strakes, tail booms
const BOOM = [1,-1].map(sd => { const w = pchip([[15.6,0.03],[16.6,0.2],[18,0.3],[19.6,0.29],[20.6,0.18],[21.12,0.04]]), h = pchip([[15.6,0.03],[16.6,0.15],[18,0.25],[19.6,0.23],[20.6,0.12],[21.12,0.03]]), zc = s => 1.56+0.03*cl01((s-17)/3);
  const pt = (s,a) => V3(X(s), 2.08+h(s)*Math.cos(a), sd*(zc(s)+w(s)*Math.sin(a)));
  add(loft(stations(15.6,21.12,0.22).map(s => Array.from({length:24},(_,i) => pt(s,2*PI*i/24))), {cap0:true, cap1:true}), skin).name = 'boom';
  return surface(pt, (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); });
const cant = 26*PI/180;
const FIN = [1,-1].map(sd => { const Bv = V3(0,Math.cos(cant),Math.sin(cant)*sd), C = V3(0,-Math.sin(cant)*sd,Math.cos(cant)).multiplyScalar(sd), O = V3(XN,2.2,1.6*sd);
  const f = lifting({ name:'fin', O, B:Bv, C, n:9, le:[[0.2,17.35],[2.66,19.55],[2.76,19.85]], te:[[0.2,20.45],[0.5,20.6],[2.66,20.98],[2.76,20.9]], th:[[0.2,0.17],[2.66,0.06],[2.76,0.025]] });
  f.stub = lifting({ name:'finRoot', O, B:Bv, C, n:2, le:[[-0.12,17.0],[0.185,17.25]], te:[[-0.12,20.5],[0.185,20.45]], th:[[-0.12,0.3],[0.185,0.2]], mat:skinD }); return f; });
const VEN = [1,-1].map(sd => { const a = 24*PI/180, Bv = V3(0,-Math.cos(a),Math.sin(a)*sd), C = V3(0,Math.sin(a)*sd,Math.cos(a)).multiplyScalar(sd);
  return lifting({ name:'ventral', O:V3(XN,1.95,1.6*sd), B:Bv, C, n:4, le:[[0,17.7],[0.78,18.75],[0.84,18.95]], te:[[0,20.1],[0.78,20.2],[0.84,20.1]], th:[[0,0.12],[0.78,0.05],[0.84,0.02]] }); });

// ================= CANARDS (all-moving, one group per side) =================
const STAB_R=group(0.75,2.25,1.62);
STAB_R.userData.part='stab'; STAB_R.name = 'stab_r';
const STAB_L=group(0.75,2.25,-1.62);
STAB_L.userData.part='stab'; STAB_L.name = 'stab_l';
[1,-1].forEach((sd,i) => into(i ? STAB_L : STAB_R, () => { const di = 4*PI/180;
  const c = lifting({ name:'canard', O:V3(XN,2.13,0), B:V3(0,Math.sin(di),Math.cos(di)*sd), C:V3(0,Math.cos(di),-Math.sin(di)*sd), n:8, le:[[1.70,8.65],[3.86,10.82],[3.94,11.05]], te:[[1.70,11.1],[3.86,11.68],[3.94,11.62]], th:[[1.70,0.16],[3.86,0.055],[3.94,0.02]] });
  rod(V3(0.75,2.25,1.5*sd), V3(0.75,2.26,1.85*sd), 0.055, steel, 14);
  [c.top,c.bot].forEach(S => { edgeBand(S, c, 0.17, ramM); line(S, [[0.42,1.85],[0.42,3.7]]); line(S, [[0.74,1.85],[0.74,3.7]]); line(S, [[0.1,2.45],[0.96,2.45]]); line(S, [[0.12,3.2],[0.96,3.2]]); line(S, [[0.1,1.86],[0.96,1.86]]);
    rivets(S, [0.44,1.9], [0.44,3.65], 22); rivets(S, [0.72,1.9], [0.72,3.65], 18); rivets(S, [0.12,2.48], [0.94,2.48], 16); patch(S, rectQ(0.44,2.47,0.72,3.18), skinL); });
  band(c.top, 3.55, 0.13);
  [2.6,3.2,3.75].forEach(b => wick(c,b,0.13)); }));

// ================= EXHAUSTS =================
[1,-1].forEach(sd => { const sh = add(lathe([[0.6,-0.9],[0.6,0.1],[0.575,0.36],[0.555,0.36],[0.555,-0.2]],40), skinD, X(19.55), 1.86, 0.7*sd); sh.rotation.z = PI/2; sh.name = 'shroud';
  const hot = add(lathe([[0.604,0],[0.604,0.1],[0.58,0.34]],40), burnt, X(19.55), 1.86, 0.7*sd); hot.rotation.z = PI/2;
  nozzle(19.82, 20.72, 1.86, 0.7*sd, 0.55, 0.45); });
add(loft(stations(18.9,20.35,0.15).map(s => { const t = (s-18.9)/1.45, w = 0.17*(1-0.8*t*t), h = 0.22*(1-0.8*t*t); return Array.from({length:18},(_,i) => V3(X(s), 2.1+h*Math.cos(2*PI*i/18), w*Math.sin(2*PI*i/18))); }), {cap1:true}), skinD).name = 'tailCone';

// ================= UNDERCARRIAGE =================
[0,1].forEach(i => { const sd = i ? -1 : 1;
  mainGear(13.55, 1.62, 0.46, 0.3, sd, 1.42);
  well(BL[i], 12.55, 0.34, 14.25, 0.62, 5);
  door(V3(X(13.4),1.18,0.93*sd), 1.7, 0.52, -sd*0.12, 4); door(V3(X(12.72),1.55,1.6*sd), 0.62, 0.34, sd*0.75, 2);
  well(FL[i], 4.55, 0.86, 6.35, 1, 6); door(V3(X(5.3),1.3,0.3*sd), 1.45, 0.42, sd*0.14, 3); });
noseGear(5.75, 0.31, 0.19, true, 1.36, 0.8);

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, fu = FU[i], fl = FL[i], bu = BU[i], bl = BL[i], W = WING[i];
  // forebody
  line(fu, [[2.5,0],[2.5,0.6]], gapM, 0.015); line(fl, [[2.5,0.02],[2.5,1]], gapM, 0.015); line(fl, [[0.12,0.02],[6.8,0.02]], seamM, 0.014);
  saw(fu, [3.45,0.02],[3.45,0.74],[0.12,0],4); line(fu, [[3.55,0.62],[6.9,0.72]]); line(fu, [[8.05,0.3],[9.3,0.42]]); rivets(fu, [3.65,0.67],[6.8,0.77], 36);
  panel(fl, 2.75,0.2,3.7,0.4, skinL); panel(fl, 3.85,0.12,5.1,0.42, skinD); panel(fl, 5.2,0.12,6.15,0.42); saw(fl, [6.3,0.02],[6.3,0.62],[0.11,0],4); rivets(fl, [3.9,0.15],[5.05,0.15], 14); rivets(fl, [3.9,0.39],[5.05,0.39], 14);
  panel(fl, 2.8,0.52,4.2,0.72); rivets(fl, [2.85,0.55],[4.15,0.55], 16); line(fl, [[2.5,0.8],[4.5,0.8]]); saw(fl, [6.55,0.7],[6.55,1],[0.1,0],3);
  // inlet: bump outline and lip band
  line(fl, [[5.9,0.04],[6.0,0.5],[6.4,0.6]], seamM); line(bl, [[7.22,0.01],[7.22,0.5],[7.22,0.98]], seamM, 0.016); line(bu, [[7.22,1.12],[7.22,1.6]], seamM, 0.016);
  // duct side: joints, side bay, service panels
  saw(bl, [8.3,0.01],[8.3,0.31],[0.12,0],2); line(bl, [[8.3,0.31],[12.4,0.31]]);
  const sb = rectQ(8.8,0.09,12.0,0.27); patch(bl, sb, ramM, 0.004, 16, 5); line(bl, [[8.8,0.09],[12,0.09]]); line(bl, [[8.8,0.27],[12,0.27]]); saw(bl, [8.8,0.09],[8.8,0.27],[0.1,0],2); saw(bl, [12,0.09],[12,0.27],[-0.1,0],2);
  rivets(bl, [8.95,0.11],[11.85,0.11], 34); rivets(bl, [8.95,0.25],[11.85,0.25], 34); [9.3,10.4,11.5].forEach(s => stick(box(0.16,0.018,0.05,0), skinD, bl, s, 0.075, 0.006));
  panel(bl, 14.5,0.06,15.6,0.24, skinL); panel(bl, 15.75,0.06,16.9,0.24); [14.4,15.68,17.0,18.3,19.2].forEach(s => line(bl, [[s,0.02],[s,0.98]]));
  // belly: main weapons bay with toothed doors
  const wb = rectQ(9.0,0.68,13.0,1); patch(bl, wb, ramM, 0.004, 18, 4); line(bl, [[9,0.68],[13,0.68]], gapM, 0.022); line(bl, [[9,0.999],[13,0.999]], gapM, 0.022); saw(bl, [9,0.68],[9,1],[0.13,0],3,gapM,0.022); saw(bl, [13,0.68],[13,1],[-0.13,0],3,gapM,0.022);
  rivets(bl, [9.2,0.71],[12.8,0.71], 40); rivets(bl, [9.2,0.96],[12.8,0.96], 40); [9.6,10.6,11.6,12.5].forEach(s => stick(box(0.2,0.02,0.06,0), skinD, bl, s, 0.665, 0.006));
  panel(bl, 14.6,0.45,16.0,0.66, skinD); panel(bl, 16.2,0.45,18.0,0.66, skinD); rivets(bl, [14.7,0.47],[17.9,0.47], 34); rivets(bl, [14.7,0.64],[17.9,0.64], 34); vent(bl, 18.6, 0.55, 0.36, 0.2, 5);
  // upper deck: canard fairing, spine joint, engine bay panels
  line(bu, [[9.5,0],[9.5,1.62]]); line(bu, [[8.1,0.62],[9.5,0.66],[13,0.7]]); line(bu, [[13,0.02],[13,1.6]]); saw(bu, [11.3,0.7],[11.3,1.66],[0.12,0],4); rivets(bu, [9.6,0.72],[12.9,0.75], 40);
  patch(bu, rectQ(11.6,0.78,12.85,1.55), skinL, 0.004, 8, 6); loop(bu, rectQ(11.6,0.78,12.85,1.55)); panel(bu, 10.05,0.85,10.95,1.4, team);
  [[13.2,15.0],[15.2,17.0],[17.2,18.7]].forEach(([a,b],n) => { const w1 = n>1 ? 1.22 : 1.35; panel(bu, a,0.2,b,w1, n===1 ? skinD : null); rivets(bu, [a+0.05,0.25],[b-0.05,0.25], 18); rivets(bu, [a+0.05,w1-0.05],[b-0.05,w1-0.05], 18); rivets(bu, [a+0.05,0.3],[a+0.05,w1-0.1], 11); line(bu, [[(a+b)/2,0.2],[(a+b)/2,w1]]); });
  vent(bu, 14.1, 0.78, 0.5, 0.3, 7); vent(bu, 16.6, 0.72, 0.42, 0.26, 6); saw(bu, [19.05,0.05],[19.05,1.3],[0.12,0],5,gapM,0.015); patch(bu, rectQ(19.18,0.04,19.55,1.3), burnt, 0.004, 5, 14);
  // auxiliary inlet doors on the duct roof
  panel(bu, 8.35,1.16,8.85,1.5, skinD); line(bu, [[8.6,1.16],[8.6,1.5]]);
  // wing: edges, leading flap, flaperons, spars, ribs, panels
  const f = W.f, T = W.top, Bt = W.bot;
  [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.2, ramM, 1.75, 6.4);
    line(S, stations(2.3,6.3,0.5).map(b => [0.55/(W.te(b)-W.le(b))+0.03,b]), gapM, 0.022); line(S, stations(1.95,5.7,0.5).map(b => [1-lerp(1.25,0.62,(b-1.95)/3.75)/(W.te(b)-W.le(b)),b]), gapM, 0.026);
    line(S, [[1-1.25/(W.te(1.95)-W.le(1.95)),1.95],[0.995,1.95]], gapM, 0.022); line(S, [[1-0.62/(W.te(5.7)-W.le(5.7)),5.7],[0.995,5.7]], gapM, 0.022); line(S, [[1-0.96/(W.te(3.7)-W.le(3.7)),3.7],[0.995,3.7]], gapM, 0.024);
    [14.2,15.5].forEach(s => { const e = s < 15 ? 3.55 : 4.8; line(S, stations(1.75,e,0.6).map(b => [f(s,b),b])); rivets(S, [f(s+0.06,1.85),1.85],[f(s+0.06,e),e], 28); });
    [2.55,3.5,4.4,5.25].forEach(b => { line(S, [[0.16,b],[0.8,b]]); rivets(S, [0.18,b+0.045],[0.78,b+0.045], 22); });
    line(S, [[0.02,6.15],[0.98,6.15]]); });
  patch(T, [[f(14.3,2.6),2.6],[f(15.4,2.6),2.6],[f(15.4,3.45),3.45],[f(14.3,3.45),3.45]], skinL); patch(T, [[f(15.6,3.55),3.55],[f(16.3,3.55),3.55],[f(16.3,4.35),4.35],[f(15.6,4.35),4.35]], skinD); patch(T, [[f(12.9,1.8),1.8],[f(14.1,1.8),1.8],[f(14.1,2.5),2.5],[f(13.4,2.5),2.5]], skinD);
  [2.5,3.7,4.9].forEach(b => { const m = stick(new THREE.SphereGeometry(1,16,10), skin, Bt, 0.84, b, 0.01, V3(-1,0,0)); m.scale.set(0.62,0.075,0.075); });
  [2.6,3.6,4.6,5.5,6.1].forEach(b => wick(W,b)); { const p = W.pt(0.1,6.46,0), n = add(new THREE.SphereGeometry(0.045,12,8), sd>0?grnL:redL, p.x,p.y,p.z); n.scale.set(2.2,0.6,0.7); }
  line(T, [[0.45,6.32],[0.75,6.32]], slime, 0.05, 0.008);
  // fins, ventrals and booms
  const Fn = FIN[i]; [Fn.top,Fn.bot].forEach(S => { edgeBand(S, Fn, 0.17, ramM); line(S, [[0.36,0.3],[0.36,2.5]]); line(S, [[0.74,0.3],[0.74,2.5]]); [0.75,1.4,2.45].forEach(b => line(S, [[0.1,b],[0.97,b]])); rivets(S, [0.38,0.35],[0.38,2.4], 26); rivets(S, [0.72,0.35],[0.72,2.4], 24); rivets(S, [0.12,0.79],[0.95,0.79], 22); patch(S, rectQ(0.38,0.78,0.72,1.37), skinL);
    band(S, 1.95, 0.34); line(S, [[0.3,2.3],[0.62,2.3]], slime, 0.045); });
  [0.9,1.5,2.1,2.6].forEach(b => wick(Fn,b,0.14)); { const p = Fn.pt(0.97,2.72,0); add(new THREE.SphereGeometry(0.03,10,6), lamp, p.x,p.y,p.z); }
  [VEN[i].top,VEN[i].bot].forEach(S => { edgeBand(S, VEN[i], 0.12, ramM); line(S, [[0.15,0.3],[0.97,0.3]]); rivets(S, [0.2,0.35],[0.95,0.35], 14); });
  [16.8,18.0,19.3,20.4].forEach(s => line(BOOM[i], stations(0.2,2.9,0.45).map(a => [s,a]))); line(BOOM[i], [[16.4,1.5],[20.9,1.5]]); rivets(BOOM[i], [16.9,1.35],[20.3,1.35], 34); { const p = BOOM[i].pt(21.08,0); add(new THREE.SphereGeometry(0.035,10,6), lamp, p.x-0.02,p.y-0.03,p.z); }
  // sensors, probes, lights, aerials
  sensor(fl, 2.95, 0.12, 0.055); sensor(fu, 3.2, 0.3, 0.04); sensor(bu, 10.6, 0.5, 0.045); stick(cyl(0.02,0.03,0.05,10), steel, fl, 2.1, 0.1, 0.02); { const p = fl.pt(1.75,0.16), n = fl.nrm(1.75,0.16), q = p.clone().addScaledVector(n,0.07); rod(p,q,0.012,steel,8); rod(q,q.clone().add(V3(0.17,0,0)),0.009,chrome,8,0.005); }
  line(fl, [[3.0,0.09],[3.7,0.09]], slime, 0.045, 0.009);
  stick(box(0.2,0.01,0.07,0), darkM, fl, 5.6, 0.25, 0.006); stick(box(0.2,0.01,0.07,0), darkM, fl, 5.7, 0.45, 0.006);
  // slim team stripe along the side, carried from forebody to duct
  line(fl, [[3.3,0.05],[6.05,0.05]], team, 0.085, 0.011, 0.15); line(bl, [[7.75,0.045],[13.0,0.045]], team, 0.095, 0.011, 0.15);
  // team flash across the wingtip
  band(T, 5.98, 0.32);
});
line(BU[0], [[9.55,0],[19,0]]); blade(BU[0], 10.8, 0, 0.17); blade(BU[0], 12.7, 0, 0.14); blade(FL[0], 6.75, 1, 0.16); blade(BL[0], 14.1, 1, 0.18); blade(FL[0], 3.6, 1, 0.12);
line(FU[0], [[0.6,0],[3.6,0]]); line(FL[0], [[1.2,1],[4.4,1]]);
stick(new THREE.SphereGeometry(0.06,14,8), redL, BU[0], 11.8, 0, 0.0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.05,14,8), redL, BL[0], 13.6, 0.99, 0.0).scale.y = 0.6;
// faceted electro-optical window under the nose
{ const P = FL[0].pt(2.95,1); const h = add(new THREE.CylinderGeometry(0.2,0.1,0.17,8,1), glassD, P.x, P.y-0.045, 0); h.scale.set(1.5,1,1); const r = add(new THREE.CylinderGeometry(0.215,0.205,0.05,8,1), skinD, P.x, P.y+0.02, 0); r.scale.set(1.5,1,1); [-0.12,0,0.12].forEach(z => add(box(0.42,0.014,0.014,0), skinD, P.x, P.y-0.13, z*0.6)); }
}});
