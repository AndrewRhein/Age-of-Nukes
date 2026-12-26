// ENGINE NOZZLE EXIT CENTRE (x, y, z), model metres, nose +X:  (-7.34, 1.99, 0)   exit radius 0.46
// MISSILE LAUNCH POINTS (missile noses): wingtip rails (-0.19, 1.93, +-5.44), ASM-2 on the inner pylons (0.76, 1.42, +-2.55), AAM-4 (-0.14, 1.60, +-3.95)
// (coordinates as built in this file: ground y=0, before the viewer re-centres the model by a few cm along x)
registerVehicle({ id:'jp-f2a', name:'Mitsubishi F-2A', nation:'Japan', role:'Multirole fighter', build(K){
// F-2A: 15.5 m long with the nose probe, 11.1 m span over the tip rails, 4.7 m high. s = metres aft of the probe tip.
// The two all-moving tailplanes are the moving 'stab' groups; the single fin is fixed.
const XN = 7.76, X = s => XN - s;
const SEAM = 0x1f2a36, FAST = 0x2f3b48, GLASS = 0x1f282e, RADOME = 0x4a535b, FRAME = 0x2f4052;
// sea camouflage: deep blue with large paler blue areas
const CBASE = '#25344a', CTONES = [['#44596c', [
  [[1.7,-1.2],[2.9,-0.7],[4.3,-0.1],[4.9,-1.4],[3.4,-2.0]], [[4.7,0.2],[6.3,0.5],[7.6,1.7],[6.6,2.6],[5.0,1.8]],
  [[6.6,-0.9],[8.2,-0.3],[9.4,-1.2],[11.3,-1.9],[10.4,-3.6],[8.6,-3.0],[7.2,-2.4]], [[8.0,3.0],[9.5,2.2],[11.6,2.5],[11.5,4.3],[10.2,4.9],[8.7,4.4]],
  [[10.4,0.0],[11.8,0.6],[13.6,0.3],[14.4,1.3],[13.0,1.9],[11.2,1.5]], [[9.6,-4.6],[11.4,-4.4],[11.4,-6],[9.6,-6]],
  [[12.4,-1.4],[14.2,-1.0],[15.8,-1.8],[15.6,-3.3],[13.8,-2.9]], [[14.6,2.2],[16,2.0],[16,3.4],[14.4,3.4]] ]]];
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
function camoMap(base, tones){ // plan view, 20 x 20 m, x forward to the right, +z down
  const N = 1024, n = 200, mk = q => { const c = document.createElement('canvas'); c.width = c.height = q; return c; }, sm = mk(n), cv = mk(N), g = sm.getContext('2d'), G = cv.getContext('2d'), P = v => (v+10)/20*n;
  g.fillStyle = base; g.fillRect(0,0,n,n); // drawn small, then enlarged smoothly: soft sprayed edges
  tones.forEach(([c, blobs]) => { g.fillStyle = c; blobs.forEach(b => { const q = b.map(p => [P(XN-p[0]),P(p[1])]), m = q.length, mid = (i,j) => [(q[i%m][0]+q[j%m][0])/2,(q[i%m][1]+q[j%m][1])/2];
    g.beginPath(); g.moveTo(...mid(m-1,0)); q.forEach((p,i) => g.quadraticCurveTo(...p, ...mid(i,i+1))); g.closePath(); g.fill(); }); });
  G.imageSmoothingEnabled = true; G.imageSmoothingQuality = 'high'; G.drawImage(sm,0,0,N,N); let s = 4711; const r = () => (s = (s*16807)%2147483647)/2147483647, im = G.getImageData(0,0,N,N); for(let i=0;i<im.data.length;i+=4){ const v = 0.95+r()*0.05; im.data[i]*=v; im.data[i+1]*=v; im.data[i+2]*=v; } G.putImageData(im,0,0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; }
const CAMO = camoMap(CBASE, CTONES);
const painted = (k, r) => { const m = paint(0xffffff, {flatShading:false, roughness:r, map:CAMO}); m.color.setRGB(k,k,k); return m; };
const skin = painted(1,0.62), skinL = painted(1.13,0.62), skinD = painted(0.8,0.66), ramM = painted(0.9,0.7);
const radomeM = paint(RADOME, {flatShading:false, roughness:0.6});
// after the build: lay the paint scheme over every painted part in plan, with a little height so walls and fins carry it too
function project(){ const mm = [skin,skinL,skinD,ramM], v = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => { if(!o.isMesh || !mm.includes(o.material)) return; const p = o.geometry.attributes.position, u = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); u[i*2] = (v.x+10)/20; u[i*2+1] = 1-(v.z+0.8*(v.y-2.2)+10)/20; }
    o.geometry.setAttribute('uv', new THREE.BufferAttribute(u,2)); }); }
const glassM = M(GLASS, {flatShading:false, roughness:0.16, metalness:0.45});
const glassD = M(0x18222a, {flatShading:false, roughness:0.15, metalness:0.4});
const frameM = paint(FRAME, {flatShading:false});
const white  = M(0xb9bcbc, {flatShading:false, roughness:0.5}), whiteD = M(0x8d9192, {flatShading:false, roughness:0.55});
const chrome = M(0xc9cccd, {flatShading:false, roughness:0.22, metalness:0.7});
const steel  = M(0x55595c, {flatShading:false, roughness:0.5, metalness:0.4});
const tyreM  = M(0x1d1d1d, {flatShading:false, roughness:0.92}), grooveM = M(0x0d0d0d, smooth);
const darkM  = M(0x15171a, {flatShading:false, roughness:0.95}), ductM = M(0x3b4045, {flatShading:false, roughness:0.85});
const bayM   = M(0x767b74, {flatShading:false, roughness:0.8});
const nozM   = M(0x4e4e4d, {flatShading:false, roughness:0.45, metalness:0.55}), nozL = M(0x626160, {flatShading:false, roughness:0.4, metalness:0.55}), nozD = M(0x221f1c, {flatShading:false, roughness:0.85}), burnt = M(0x383736, {flatShading:false, roughness:0.7, metalness:0.3});
const redL = M(0xa8281e, {flatShading:false, roughness:0.35}), grnL = M(0x1f7a3c, {flatShading:false, roughness:0.35}), slime = M(0xa3a884, smooth), yellowM = M(0x9a7d2c, smooth), brownM = M(0x5b4231, smooth), storeM = M(0x969b9e, {flatShading:false, roughness:0.55}), storeD = M(0x7d8285, {flatShading:false, roughness:0.6}), metalM = M(0x6f6b65, {flatShading:false, roughness:0.42, metalness:0.5}), metalD = M(0x57524c, {flatShading:false, roughness:0.5, metalness:0.5});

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

// ---------------- exhaust nozzle: overlapping petals, axis along x ----------------
function nozzle(s0, s1, y, z, r0, r1){
  const n = 15, seg = n*4, L = s1-s0, rr = t => r0 + (r1-r0)*Math.pow(t,1.5) + 0.02*Math.sin(t*PI);
  const mk = (f, tooth) => t => Array.from({length:seg}, (_,i) => { const a = 2*PI*i/seg, k = (i%4)/4, tr = Math.abs(k-0.5)*2, r = f(t) + (tooth ? 0.009*(1-tr) : 0), sx = s0 + L*t + (t>0.97 ? -0.022*tr : 0); return V3(X(sx), y+r*Math.cos(a), z+r*Math.sin(a)); });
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
// door panel hanging from a hinge line (along x), P = hinge centre
function door(P, L, H, tilt, teeth, th=0.03){
  const q = []; for(let j=0;j<=2*teeth;j++) q.push([L/2, -H*j/(2*teeth)]); for(let j=2*teeth;j>=0;j--) q.push([-L/2, -H*j/(2*teeth)]);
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
// ---------------- stores ----------------
function rev(prof, s0, y, z, mat, seg=24){ const m = add(lathe(prof,seg), mat, X(s0), y, z); m.rotation.z = PI/2; return m; } // [radius, metres aft of s0]
function finSet(s, y, z, r, root0, tip, h, back, mat, a0=PI/4, n=4, th=0.014){ const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0,r*0.9],[-root0,r*0.9],[-back-tip,r+h],[-back,r+h]].map(p => new THREE.Vector2(p[0],p[1]))), {depth:th, bevelEnabled:false}); g.translate(0,0,-th/2);
  for(let i=0;i<n;i++){ const m = add(g, mat, X(s), y, z); m.rotation.x = a0+i*2*PI/n; m.name = 'missileFin'; } }
function missile(s, y, z, L, r, o){ // slim air-to-air missile, nose at station s
  const nl = o.nose||r*5; rev([[0,0],[r*0.3,nl*0.06],[r*0.62,nl*0.3],[r*0.88,nl*0.65],[r,nl]], s, y, z, o.seeker||storeM, 18).name = 'missile'; rev([[r,nl],[r,L-0.03],[r*0.8,L],[0,L-0.01]], s, y, z, storeM, 18);
  (o.bands||[[0.34,yellowM],[0.62,brownM]]).forEach(([k,m]) => rev([[r+0.002,0],[r+0.002,0.045]], s+L*k, y, z, m, 18)); [0.22,0.5,0.8].forEach(k => rev([[r+0.0015,0],[r+0.0015,0.014]], s+L*k, y, z, gapM, 18));
  rev([[r*0.7,0],[r*0.55,0.02],[0,0.02]], s+L-0.01, y, z, nozD, 14); o.fins.forEach(f => finSet(s+f[0], y, z, r, f[1], f[2], f[3], f[4], f[5]||storeD)); }
function pylon(s0, s1, y0, y1, z, w=0.13){ // streamlined slab, y0 bottom, y1 top buried in the wing
  const h = y1-y0, st = [0,0.03,0.1,0.25,0.5,0.75,0.92,1], f = [0.05,0.5,0.85,1,1,0.75,0.35,0.05];
  const mk = (y, a, b) => { const r = []; st.forEach((t,i) => r.push(V3(X(lerp(a,b,t)), y, z+w/2*f[i]))); for(let i=st.length-1;i>=0;i--) r.push(V3(X(lerp(a,b,st[i])), y, z-w/2*f[i])); return r; };
  add(loft([mk(y1,s0,s1), mk(y0+0.05,s0+h*0.55,s1-0.02), mk(y0,s0+h*0.75,s1-0.1)], {cap0:true, cap1:true, hard:[0,7,8,15]}), skin).name = 'pylon';
  [1,-1].forEach(k => { [0.35,0.7].forEach(t => { const m = add(box(0.012,h*0.62,0.006,0), seamM, X(lerp(s0,s1,t)-h*0.12), y0+h*0.45, z+k*(w/2+0.001)); m.name = 'pylonJoint'; }); [0.42,0.5,0.58].forEach(t => { const c = add(cyl(0.014,0.014,0.01,8), fastM, X(lerp(s0,s1,t)), y0+0.09, z+k*(w/2)); c.rotation.x = PI/2; }); }); }
function rail(s0, L, y, z){ const m = add(box(L,0.075,0.07,0.012), skinD, X(s0+L/2), y, z); const n = add(new THREE.ConeGeometry(0.045,0.16,10), skinD, X(s0)+0.075, y, z); n.rotation.z = -PI/2; [0.2,0.55,0.85].forEach(k => add(box(0.05,0.02,0.085,0), steel, X(s0+L*k), y-0.036, z)); return m; }

// ================= BODY =================
const LIP = 4.85;
const B = {
  WA: pchip([[0.75,0.004],[0.8,0.05],[1,0.14],[1.4,0.27],[2,0.41],[3,0.54],[4,0.61],[5.5,0.64],[8,0.7],[10,0.72],[12,0.68],[13.4,0.62],[14.2,0.585]]),
  yc: pchip([[0.75,1.93],[2,1.98],[4,2.04],[6,2.06],[10,2.05],[14.2,1.99]]),
  HA: pchip([[0.75,0.004],[0.8,0.045],[1,0.12],[1.4,0.22],[2,0.33],[3,0.44],[4,0.52],[5.4,0.66],[6.4,0.72],[8,0.67],[10,0.6],[12,0.57],[14.2,0.575]]),
  k: () => 0.5, eh: () => 0, ez: 0.6, ew: 0.6, roll: 0
};
const fore = hull({ W: B.WA, Wb: s => B.WA(s)*0.97,
  yb: pchip([[0.75,1.926],[0.8,1.88],[1,1.79],[1.4,1.69],[2,1.6],[3,1.52],[4,1.49],[6,1.48],[8,1.36],[10,1.3],[12,1.34],[14.2,1.41]]),
  rho: () => 0.88, nu:18, nl:20 });
add(loft([0.75,0.77,0.81,0.88,0.98,1.12,1.3,1.55,1.8,2.1].map(s => fore.ring(s)), {hard:fore.hard, cap0:true}), radomeM).name = 'radome';
add(loft(stations(2.1,14.2,0.2).map(s => fore.ring(s)), {hard:fore.hard, cap1:true}), skin).name = 'body';
// chin inlet and the duct bulge that runs back under the wing
const NC = { w: pchip([[4.85,0.52],[5.6,0.56],[7,0.64],[8.6,0.72],[9.8,0.72],[11,0.62],[12.4,0.4]]), t: pchip([[4.85,1.47],[5.6,1.52],[7,1.66],[9,1.75],[12.4,1.7]]), b: pchip([[4.85,0.95],[5.6,0.91],[7.5,0.9],[9.4,0.95],[11,1.13],[12.4,1.37]]), e: pchip([[4.85,0.84],[6,0.78],[9,0.62],[12.4,0.85]]) };
const sp = (v,e) => Math.sign(v)*Math.pow(Math.abs(v),e);
const nacP = (s,a,d=0) => { const e = NC.e(s), t = NC.t(s), b = NC.b(s), y = (t+b)/2+((t-b)/2-d)*sp(Math.cos(a),e), dd = cl01(1-(s-LIP)/2); return V3(X(s+dd*0.3*cl01((NC.t(s)-y)/0.55)), y, (NC.w(s)-d)*sp(Math.sin(a),e)); };
const nacR = (s,d=0) => Array.from({length:48},(_,i) => nacP(s,2*PI*i/48,d));
add(loft(stations(LIP,12.4,0.2).map(s => nacR(s)), {cap1:true}), skin).name = 'inletDuct';
add(loft([nacR(LIP), nacR(LIP,0.03)]), skinL).name = 'lip';
add(loft([nacR(LIP,0.03), nacR(5.15,0.04), nacR(5.5,0.05)], {inward:true}), ductM); add(loft([nacR(5.5,0.05), nacR(6.2,0.07), nacR(7.2,0.1)], {inward:true, cap1:true}), darkM);
// boundary layer splitter between belly and duct
add(loft(stations(5.0,6.4,0.2).map(s => { const w = lerp(0.1,0.42,(s-5.0)/1.4); return [V3(X(s),1.44,w),V3(X(s),1.6,w),V3(X(s),1.6,-w),V3(X(s),1.44,-w)]; }), {cap0:true, cap1:true, hard:[0,1,2,3]}), skinD).name = 'splitter';
const NS = [1,-1].map(sd => surface((s,a) => nacP(s, sd>0 ? a : -a), (s,a) => V3(0,Math.cos(a),sd*Math.sin(a)))); // a: PI/2 side, PI belly
const [FUr,FUl] = fore.U, FU = fore.U, FL = fore.L;

// ================= CANOPY =================
const CS = canopy({ s0:2.95, s1:6.35, w: pchip([[2.95,0.05],[3.25,0.24],[3.8,0.39],[4.5,0.46],[5.2,0.45],[5.8,0.39],[6.35,0.3]]),
  top: pchip([[2.95,2.45],[3.4,2.68],[3.9,2.92],[4.5,3.07],[5.1,3.09],[5.7,3.01],[6.35,2.84]]), bows:[3.95,5.55] });

// ================= WINGS, STRAKES AND TAIL SHELVES =================
const STRAKE = [1,-1].map(sd => lifting({ name:'strake', O:V3(XN,2.04,0), B:V3(0,0,sd), C:V3(0,1,0), n:8, le:[[0.42,3.75],[0.62,4.5],[0.82,5.5],[1.02,6.55],[1.14,7.0]], te:[[0.42,11.6],[1.14,11.6]], th:[[0.42,0.3],[0.62,0.24],[1.14,0.2]], mat:skin }));
const WING = [1,-1].map(sd => lifting({ name:'wing', O:V3(XN,2.04,0), B:V3(0,0,sd), C:V3(0,1,0), n:14,
  le:[[0.6,6.65],[1.08,6.98],[5.3,9.72],[5.36,9.8]], te:[[0.6,11.42],[1.08,11.38],[5.3,10.98],[5.36,10.94]], th:[[0.6,0.32],[1.08,0.26],[5.3,0.085],[5.36,0.06]] }));
const SHELF = [1,-1].map(sd => { const w = pchip([[9.8,0.3],[11.2,0.5],[12.6,0.55],[14.0,0.5],[14.5,0.44]]), h = pchip([[9.8,0.06],[11.2,0.13],[12.6,0.15],[14,0.1],[14.5,0.04]]);
  const pt = (s,a) => V3(X(s), 1.97+h(s)*sp(Math.cos(a),0.6), sd*(0.63+w(s)*sp(Math.sin(a),0.6)));
  add(loft(stations(9.8,14.5,0.2).map(s => Array.from({length:32},(_,i) => pt(s,2*PI*i/32))), {cap0:true, cap1:true}), skin).name = 'tailShelf';
  return surface(pt, (s,a) => V3(0,Math.cos(a),sd*Math.sin(a))); });
const FIN = lifting({ name:'fin', O:V3(XN,2.5,0), B:V3(0,1,0), C:V3(0,0,1), n:10, le:[[-0.06,9.7],[0.12,10.25],[0.32,10.75],[2.14,12.72],[2.2,12.85]], te:[[-0.06,13.75],[0.32,13.72],[2.14,14.12],[2.2,14.06]], th:[[-0.06,0.34],[0.12,0.26],[0.32,0.2],[2.14,0.075],[2.2,0.03]] });
const VEN = [1,-1].map(sd => { const a = 18*PI/180, Bv = V3(0,-Math.cos(a),Math.sin(a)*sd), C = V3(0,Math.sin(a)*sd,Math.cos(a)).multiplyScalar(sd);
  return lifting({ name:'ventral', O:V3(XN,1.6,0.5*sd), B:Bv, C, n:4, le:[[-0.1,11.7],[0.62,12.4],[0.66,12.5]], te:[[-0.1,13.3],[0.62,13.35],[0.66,13.3]], th:[[-0.1,0.09],[0.62,0.04],[0.66,0.02]] }); });

// ================= TAILPLANES (all-moving, one group per side) =================
const STAB_R=group(-6.14,1.95,1.18);
STAB_R.userData.part='stab'; STAB_R.name = 'stab_r';
const STAB_L=group(-6.14,1.95,-1.18);
STAB_L.userData.part='stab'; STAB_L.name = 'stab_l';
[1,-1].forEach((sd,i) => into(i ? STAB_L : STAB_R, () => { const an = 6*PI/180, y0 = 1.95+1.18*Math.sin(an);
  const c = lifting({ name:'tailplane', O:V3(XN,y0,0), B:V3(0,-Math.sin(an),Math.cos(an)*sd), C:V3(0,Math.cos(an),Math.sin(an)*sd), n:8, le:[[1.2,12.75],[3.0,14.12],[3.08,14.28]], te:[[1.2,15.0],[3.0,15.36],[3.08,15.28]], th:[[1.2,0.13],[3.0,0.05],[3.08,0.02]] });
  rod(V3(-6.14,1.95,1.0*sd), V3(-6.14,1.945,1.28*sd), 0.055, steel, 14);
  [c.top,c.bot].forEach(S => { edgeBand(S, c, 0.12, ramM); line(S, [[0.1,1.28],[0.97,1.28]]); line(S, [[0.4,1.28],[0.4,2.95]]); line(S, [[0.76,1.28],[0.76,2.95]]); [1.85,2.45].forEach(b => line(S, [[0.1,b],[0.96,b]]));
    rivets(S, [0.42,1.34],[0.42,2.85], 18); rivets(S, [0.74,1.34],[0.74,2.85], 16); rivets(S, [0.12,1.89],[0.94,1.89], 16); patch(S, rectQ(0.42,1.87,0.74,2.43), skinL); });
  band(c.top, 2.72, 0.17);
  [1.9,2.5,2.95].forEach(b => wick(c,b,0.12)); }));

// ================= EXHAUST =================
{ const sh = add(lathe([[0.57,-0.6],[0.588,0.0],[0.575,0.24],[0.55,0.24],[0.55,-0.2]],44), metalM, X(14.12), 1.99, 0); sh.rotation.z = PI/2; sh.name = 'shroud'; rev([[0.592,0],[0.589,0.05]], 14.14, 1.99, 0, metalD, 40);
  nozzle(14.28, 15.1, 1.99, 0, 0.545, 0.46); }
// brake parachute housing at the fin root, hook under the tail
add(loft(stations(12.9,14.95,0.13).map(s => { const t = (s-12.9)/2.05, w = 0.17*Math.min(1,0.5+t*1.6)*(t>0.85?1-(t-0.85)*2.4:1), h = 0.17*(t>0.85?1-(t-0.85)*2.2:1); return Array.from({length:22},(_,i) => V3(X(s), 2.69-0.03*t+h*sp(Math.cos(2*PI*i/22),0.75), w*sp(Math.sin(2*PI*i/22),0.75))); }), {cap0:true, cap1:true}), skin).name = 'chuteHousing';
{ const m = add(new THREE.TorusGeometry(0.15,0.008,6,24), gapM, X(14.55), 2.665, 0); m.rotation.y = PI/2; add(new THREE.SphereGeometry(0.035,10,6), lamp, X(14.94), 2.76, 0); }
{ const a = V3(X(11.9),1.32,0), b = V3(X(14.35),1.36,0); rod(a,b,0.03,steel,10,0.026).name = 'hook'; const h = add(box(0.15,0.11,0.08,0.02), steel, b.x, b.y-0.02, 0); h.rotation.z = 0.3; add(box(0.26,0.14,0.12,0.02), skinD, a.x, 1.35, 0); add(box(0.06,0.14,0.05,0), steel, X(13.6), 1.4, 0); }

// ================= UNDERCARRIAGE =================
[1,-1].forEach((sd,i) => { const x = X(9.35), R = 0.36, W = 0.23, z = 1.18, S = NS[i];
  wheel(x, R, z*sd, W, sd, 8); [0,1,2].forEach(n => { const b = add(cyl(R*0.42,R*0.42,0.022,22), n%2?whiteD:steel, x, R, sd*(z-W/2+0.01-0.03*n)); b.rotation.x = PI/2; });
  const hub = V3(x,R,sd*(z-0.2)), ax = add(cyl(0.05,0.055,0.28,14), white, x, R, sd*(z-0.14)); ax.rotation.x = PI/2;
  rod(hub, V3(x-0.02,1.42,0.5*sd), 0.072, white, 16).name = 'mainLeg'; rod(V3(x,R+0.02,sd*(z-0.24)), V3(x,R+0.12,sd*(z-0.28)), 0.1, whiteD, 16);
  rod(V3(x,R+0.1,sd*(z-0.27)), V3(x+0.75,1.32,0.5*sd), 0.045, white, 12); rod(V3(x+0.03,R+0.08,sd*(z-0.24)), V3(x+0.1,1.66,0.66*sd), 0.042, whiteD, 14); rod(V3(x+0.05,R+0.42,sd*0.88), V3(x+0.1,1.66,0.66*sd), 0.03, chrome, 12);
  [0.06,-0.06].forEach(k => { rod(V3(x+k,R+0.1,sd*(z-0.3)), V3(x+k,1.38,0.46*sd), 0.008, gapM, 5); }); links(x-0.1, 1.05, 0.62, 0.8*sd, -0.12, 0.018);
  // wheel wells in the duct flanks with their doors
  const q = rectQ(8.45,PI*0.56,10.15,PI*0.84); patch(S, q, darkM, 0.008, 10, 8); loop(S, q, whiteD, 0.03); [8.8,9.15,9.5,9.85].forEach(s => line(S, [[s,PI*0.56],[s,PI*0.84]], ductM, 0.035, 0.012)); [0.64,0.75].forEach(k => line(S, [[8.45,PI*k],[10.15,PI*k]], bayM, 0.018, 0.016));
  door(V3(X(9.55),1.0,0.36*sd), 1.35, 0.36, sd*0.1, 3); door(V3(X(9.2),1.66,0.76*sd), 0.9, 0.42, sd*1.0, 3); });
{ const S = NS[0], S2 = NS[1]; [S,S2].forEach(N => { patch(N, rectQ(5.55,PI*0.86,6.9,PI), darkM, 0.008, 8, 4); line(N, [[5.55,PI],[5.55,PI*0.86],[6.9,PI*0.86],[6.9,PI]], whiteD, 0.03); [5.9,6.25,6.6].forEach(s => line(N, [[s,PI*0.86],[s,PI]], ductM, 0.03, 0.012)); }); }
noseGear(5.75, 0.235, 0.15, false, 1.0, -0.6); door(V3(X(6.35),0.92,0.24), 1.0, 0.36, 0.12, 3);

// ================= STORES =================
const AAM3 = {nose:0.36, seeker:glassD, fins:[[0.42,0.28,0.1,0.17,0.14],[2.62,0.42,0.24,0.17,0.2]]}, AAM4 = {nose:0.55, fins:[[1.42,0.42,0.1,0.2,0.3],[3.2,0.36,0.2,0.2,0.16]]}, asmBands = [[0.31,yellowM],[0.66,brownM]];
[1,-1].forEach((sd,i) => {
  rail(8.95, 2.35, 2.03, 5.4*sd); missile(7.95, 1.925, 5.44*sd, 3.05, 0.064, AAM3); [9.5,10.6].forEach(s => add(box(0.09,0.1,0.05,0), steel, X(s), 1.98, 5.42*sd));
  // ASM-2 anti-ship missiles on the inner pylons
  pylon(7.9, 10.55, 1.63, 2.0, 2.55*sd, 0.17); missile(7.0, 1.42, 2.55*sd, 4.0, 0.175, {nose:0.62, seeker:storeD, bands:asmBands, fins:[[1.75,0.62,0.2,0.36,0.42],[3.5,0.36,0.18,0.26,0.16]]});
  { const S = add(box(1.0,0.16,0.2,0.03), storeD, X(9.4), 1.27, 2.55*sd); S.name = 'asmIntake'; add(box(0.02,0.11,0.15,0), darkM, X(8.895), 1.265, 2.55*sd); } [8.5,9.6].forEach(s => add(box(0.12,0.09,0.12,0), steel, X(s), 1.61, 2.55*sd));
  pylon(8.95, 10.95, 1.74, 2.0, 3.95*sd, 0.13); missile(7.9, 1.6, 3.95*sd, 3.6, 0.1, AAM4); [9.4,10.3].forEach(s => add(box(0.12,0.09,0.08,0), steel, X(s), 1.72, 3.95*sd)); });

// ================= SKIN DETAIL =================
[0,1].forEach(i => { const sd = i ? -1 : 1, fu = FU[i], fl = FL[i], N = NS[i], W = WING[i], Sk = STRAKE[i];
  line(fu, [[2.1,0],[2.1,0.4]], gapM, 0.018); line(fl, [[2.1,0.02],[2.1,1]], gapM, 0.018); line(fu, [[2.85,0],[2.85,0.5]]); line(fl, [[2.85,0.02],[2.85,1]]); line(fl, [[4.1,0.02],[4.1,1]]);
  panel(fl, 2.2,0.36,2.78,0.64, skinL); rivets(fl, [2.24,0.39],[2.74,0.39], 10); rivets(fl, [2.24,0.62],[2.74,0.62], 10); panel(fl, 2.95,0.36,4.0,0.62, skinD); rivets(fl, [3.0,0.39],[3.95,0.39], 16); rivets(fl, [3.0,0.6],[3.95,0.6], 16); panel(fl, 4.2,0.42,5.2,0.66, skinL); rivets(fl, [4.25,0.45],[5.15,0.45], 15);
  panel(fl, 2.95,0.7,4.0,0.9); rivets(fl, [3.0,0.73],[3.95,0.73], 14); line(fu, [[2.95,0.46],[4.2,0.53],[6.3,0.56]]); rivets(fu, [3.1,0.5],[6.2,0.59], 40); [3.1,3.45,3.8].forEach(s => stick(box(0.06,0.014,0.03,0), fastM, fl, s, 0.35, 0.006));
  // spine, tank and engine access panels
  [7.2,8.9,10.6,12.3,13.5].forEach(s => { line(fu, [[s,0],[s,0.57]]); }); line(fu, [[6.5,0.16],[9.7,0.18]]); line(fu, [[6.4,0.45],[13.9,0.46]]); rivets(fu, [6.6,0.42],[13.8,0.43], 70); rivets(fu, [6.6,0.2],[9.6,0.21], 34);
  [[7.35,8.7],[9.05,10.45],[10.75,12.15],[12.45,13.4]].forEach(([a,b],n) => { panel(fu, a,0.23,b,0.4, n%2?skinD:skinL); rivets(fu, [a+0.04,0.25],[b-0.04,0.25], 14); rivets(fu, [a+0.04,0.38],[b-0.04,0.38], 14); }); vent(fu, 11.0, 0.5, 0.36, 0.13, 6); vent(fu, 12.75, 0.49, 0.3, 0.12, 5); panel(fu, 6.62,0.24,7.08,0.42, team);
  [12.6,13.3].forEach(s => line(fl, [[s,0.3],[s,1]])); patch(fl, rectQ(13.45,0.34,14.18,0.98), metalM, 0.005, 6, 12); patch(fu, rectQ(13.72,0.24,14.18,0.56), metalM, 0.005, 5, 8); line(fl, [[13.45,0.34],[13.45,0.98]], gapM, 0.018); line(fl, [[13.8,0.34],[13.8,0.98]], seamM, 0.015, 0.011); rivets(fl, [13.5,0.38],[13.5,0.95], 14); panel(fl, 12.65,0.45,13.25,0.8, skinD);
  // inlet duct flanks and belly
  line(N, [[5.02,0.4],[5.02,PI*0.5],[5.02,PI]], seamM, 0.016); [5.45,7.1,8.35,10.3,11.3].forEach(s => line(N, [[s,PI*0.3],[s,PI*0.7],[s,PI]])); line(N, [[5.1,PI*0.52],[8.35,PI*0.54]]); line(N, [[5.1,PI*0.8],[8.35,PI*0.8]]); rivets(N, [5.15,PI*0.55],[8.3,PI*0.57], 36); rivets(N, [5.15,PI*0.78],[8.3,PI*0.78], 36);
  panel(N, 5.6,PI*0.6,6.95,PI*0.74, skinL); panel(N, 7.2,PI*0.6,8.25,PI*0.74, skinD); rivets(N, [5.65,PI*0.62],[6.9,PI*0.62], 14); rivets(N, [7.25,PI*0.62],[8.2,PI*0.62], 12); vent(N, 7.75, PI*0.68, 0.34, 0.16, 5); panel(N, 10.4,PI*0.66,11.2,PI*0.86, skinD); panel(N, 7.2,PI*0.87,8.3,PI*0.985, skinL); rivets(N, [7.25,PI*0.89],[8.25,PI*0.89], 12);
  // strake
  [Sk.top,Sk.bot].forEach(S => { line(S, [[Sk.f(6.1,0.86),0.86],[Sk.f(11.4,0.86),0.86]]); [6.6,7.4,8.4].forEach(s => line(S, [[Sk.f(s,0.72),0.72],[Sk.f(s,Math.min(1.1,0.98)),0.98]])); rivets(S, [Sk.f(6.3,0.82),0.82],[Sk.f(9.8,0.82),0.82], 34); });
  // wing: composite skin joints, leading edge flap, flaperon
  const f = W.f, T = W.top, Bt = W.bot, ch = b => W.te(b)-W.le(b), at = (d,b) => [1-d/ch(b), b];
  [T,Bt].forEach((S,u) => { edgeBand(S, W, 0.13, ramM, 1.15, 5.28); line(S, stations(1.25,5.2,0.5).map(b => [lerp(0.62,0.26,(b-1.25)/3.95)/ch(b)+0.02,b]), gapM, 0.022); line(S, [at(0.98,1.28),at(0.5,4.1)], gapM, 0.028); line(S, [at(0.98,1.28),[0.995,1.28]], gapM, 0.024); line(S, [at(0.5,4.1),[0.995,4.1]], gapM, 0.024);
    line(S, stations(1.2,5.2,0.6).map(b => [0.42,b])); line(S, [[0.62,1.2],[0.6,5.2]]); rivets(S, [0.44,1.25],[0.44,5.1], 46); rivets(S, [0.6,1.25],[0.58,5.1], 42); rivets(S, at(1.04,1.35), at(0.56,4.05), 30);
    [1.95,2.75,3.55,4.4].forEach(b => { line(S, [[0.22,b],[0.68,b]]); rivets(S, [0.24,b+0.045],[0.66,b+0.045], 18); }); line(S, [[0.03,5.1],[0.98,5.1]]); });
  patch(T, rectQ(0.44,1.98,0.6,2.72), skinL); patch(T, rectQ(0.24,2.78,0.41,3.52), skinD); panel(T, 0.3,1.35,0.39,1.75, skinD); panel(T, 0.47,3.7,0.57,4.25, skinL);
  [1.7,2.55,3.5].forEach(b => { const m = stick(new THREE.SphereGeometry(1,14,8), skin, Bt, 0.82, b, 0.01, V3(-1,0,0)); m.scale.set(0.34,0.05,0.05); }); [3.0,3.7,4.5,5.0].forEach(b => wick(W,b,0.14));
  { const p = V3(X(9.25), 2.07, 5.4*sd), n = add(new THREE.SphereGeometry(0.04,12,8), sd>0?grnL:redL, p.x,p.y,p.z); n.scale.set(2,0.8,0.8); }
  line(T, [[0.4,5.0],[0.75,5.0]], slime, 0.045, 0.008); band(T, 4.72, 0.3);
  // fin, rudder, speed brakes, ventrals
  const S = i ? FIN.bot : FIN.top, fc = b => FIN.te(b)-FIN.le(b); edgeBand(S, FIN, 0.12, ramM, 0.34, 2.12); line(S, [[0.3,0.12],[0.3,2.1]]); line(S, [[1-0.74/fc(0.4),0.4],[1-0.42/fc(1.95),1.95]], gapM, 0.026); line(S, [[1-0.74/fc(0.4),0.4],[0.99,0.4]], gapM, 0.022); line(S, [[1-0.42/fc(1.95),1.95],[0.99,1.95]], gapM, 0.022); [0.36,0.9,1.3,1.97].forEach(b => line(S, [[0.08,b],[b>1.9||b<0.38?0.72:1-lerp(0.74,0.42,(b-0.4)/1.55)/fc(b),b]]));
  rivets(S, [0.32,0.42],[0.32,1.9], 22); rivets(S, [0.12,0.4],[0.68,0.4], 24); rivets(S, [0.12,0.94],[0.64,0.94], 18); rivets(S, [0.12,1.93],[0.6,1.93], 12); patch(S, rectQ(0.32,0.92,0.62,1.27), skinL); panel(S, 0.2,0.12,0.42,0.3, skinD); panel(S, 0.46,0.12,0.7,0.3); band(S, 1.62, 0.28); line(S, [[0.25,1.82],[0.6,1.82]], slime, 0.045);
  [VEN[i].top,VEN[i].bot].forEach(q => { line(q, [[0.1,0.12],[0.97,0.12]]); rivets(q, [0.15,0.17],[0.93,0.17], 14); line(q, [[0.5,0.12],[0.5,0.6]]); });
  const H = SHELF[i]; [10.8,11.9,13.0].forEach(s => line(H, stations(0.3,2.8,0.36).map(a => [s,a]))); line(H, [[13.15,0.35],[13.15,2.8]], gapM, 0.022); line(H, [[13.15,PI/2],[14.45,PI/2]], gapM, 0.03, 0.009); line(H, [[13.15,0.5],[14.4,0.5]]); rivets(H, [11.0,0.95],[14.3,0.95], 36);
  // probes, formation lights, team stripe
  { const p = fl.pt(2.45,0.2), n = fl.nrm(2.45,0.2), q = p.clone().addScaledVector(n,0.07); rod(p,q,0.012,steel,8); rod(q,q.clone().add(V3(0.17,0,0)),0.009,chrome,8,0.005); } stick(cyl(0.018,0.028,0.05,10), steel, fl, 2.3, 0.3, 0.02);
  line(fl, [[2.25,0.1],[2.78,0.1]], slime, 0.05, 0.009); sensor(fu, 2.6, 0.32, 0.035); sensor(N, 5.3, PI*0.62, 0.04);
  line(fl, [[2.9,0.07],[4.3,0.07]], team, 0.085, 0.011, 0.15); line(N, [[5.12,PI*0.47],[8.3,PI*0.47]], team, 0.095, 0.011, 0.15); });
[0.8,1.3,1.8,2.1].forEach(b => wick(FIN,b,0.12)); { const p = FIN.pt(0.5,2.2,0), s0 = XN-p.x; rev([[0,-0.62],[0.025,-0.58],[0.045,-0.3],[0.05,0.2],[0.035,0.55],[0,0.62]], s0, p.y+0.01, 0, skinD, 14).name = 'finCap'; add(new THREE.SphereGeometry(0.028,10,6), lamp, p.x-0.62, p.y+0.01, 0); }
// antenna fairing half way up the fin, both faces and front
{ const p = FIN.pt(0.02,1.42,0); rev([[0,-0.3],[0.03,-0.26],[0.055,-0.1],[0.06,0.3],[0.03,0.7],[0,0.8]], XN-p.x, p.y, 0, skinD, 14).name = 'finPod'; const q = FIN.pt(1,0.62,0); rev([[0,-0.1],[0.045,0],[0.045,0.12],[0,0.18]], XN-q.x, q.y, 0, skinD, 12); }
// gun port in the left strake with its blast plate, refuelling receptacle, cooling scoop at the fin root
{ const S = STRAKE[1].top, m = stick(new THREE.SphereGeometry(1,18,12), skin, S, STRAKE[1].f(6.6,0.68), 0.68, -0.02, V3(1,0,0)); m.scale.set(0.95,0.09,0.13); m.name = 'gunFairing'; const p = S.pt(STRAKE[1].f(5.72,0.68),0.68); rod(V3(p.x-0.3,p.y+0.03,p.z), V3(p.x,p.y+0.03,p.z), 0.045, steel, 14); rod(V3(p.x-0.04,p.y+0.03,p.z), V3(p.x+0.012,p.y+0.03,p.z), 0.034, darkM, 14); patch(FL[1], rectQ(4.9,0.03,5.6,0.1), metalM, 0.007); }
patch(FU[0], rectQ(7.55,0,8.05,0.11), skinD); patch(FU[1], rectQ(7.55,0,8.05,0.11), skinD); [FU[0],FU[1]].forEach(S => line(S, [[7.55,0],[7.55,0.11],[8.05,0.11],[8.05,0]], gapM, 0.018));
line(FU[0], [[6.45,0],[9.6,0]]); blade(FU[0], 6.95, 0, 0.17); blade(FU[0], 8.7, 0, 0.13); blade(FL[0], 3.4, 1, 0.13); blade(NS[0], 7.6, PI, 0.15); blade(NS[0], 10.7, PI, 0.15); line(NS[0], [[7.0,PI],[11.8,PI]]); line(FU[0], [[2.1,0],[2.9,0]]); line(FL[0], [[2.1,1],[4.8,1]]);
stick(new THREE.SphereGeometry(0.055,14,8), redL, FU[0], 9.2, 0, 0.0).scale.y = 0.6; stick(new THREE.SphereGeometry(0.05,14,8), redL, NS[0], 8.1, PI, 0.0).scale.y = 0.6;
// nose probe
rev([[0,0],[0.007,0.01],[0.011,0.12],[0.014,0.13],[0.017,0.55],[0.026,0.58],[0.034,0.82]], 0, 1.93, 0, steel, 12).name = 'probe';
project();
}});
