// Boeing CH-47F Chinook — US Army heavy-lift tandem-rotor helicopter.
// Built from scratch for the RTS kit. +X nose, +Y up, +Z starboard, metres.
registerVehicle({ id:'ch47f', name:'Boeing CH-47F Chinook', nation:'United States', role:'Heavy-lift tandem-rotor transport helicopter', build(K){
const {THREE, add, box, cyl, group, paint, M, mats, root} = K;
const team = mats.team;
const V3 = THREE.Vector3;
const SM = {flatShading:false};
// ---------- materials (US Army aircraft green) ----------
const OD   = paint(0x464d37, SM);
const ODd  = paint(0x3b412f, SM);
const ODl  = paint(0x525a42, SM);
const seam = M(0x2c3125, SM);
const blk  = M(0x1d1f1b, SM);
const walk = M(0x262824, {roughness:1});
const steel= M(0x4b4f4e, {roughness:0.6, flatShading:false});
const dkst = M(0x2f3231, {roughness:0.65, flatShading:false});
const chrome = M(0xa7adae, {roughness:0.3, metalness:0.3, flatShading:false});
const tyreM= M(0x1a1a1a, SM);
const hubM = M(0x5a5f55, SM);
const bladeM = paint(0x2f312d, SM);
const tipM = M(0x9a9d97, SM);
const leM  = M(0x6c706b, {roughness:0.5, flatShading:false});
const glass= M(0x214f68, {roughness:0.25, flatShading:false, side:THREE.DoubleSide});
const redL = M(0xd0281e, {roughness:0.3, flatShading:false});
const grnL = M(0x1fb04a, {roughness:0.3, flatShading:false});
const whtL = M(0xf4f1e8, {roughness:0.3, flatShading:false});
const fmL  = M(0xbfe6a2, {roughness:0.4});
const exh  = M(0x3a2e26, {roughness:0.8, flatShading:false});
const sooty= M(0x141413, SM);
const teamS = team;
const red = mats.red, olive = mats.olive;

const lerp = (a,b,t) => a + (b-a)*t;
const D = Math.PI/180;

// ---------- loft helpers ----------
function fill(list){ let p = {}; const out = list.map(s => { const o = Object.assign({}, p, s); if(s.hw !== undefined){ o.hb = o.ht = s.hw; } delete o.hw; p = o; return o; }); return out.sort((a,b) => a.x - b.x); }
function interp(st, x){
  if(x <= st[0].x) return st[0];
  const L = st[st.length-1]; if(x >= L.x) return L;
  let i = 0; while(st[i+1].x < x) i++;
  const a = st[i], b = st[i+1], t = (x - a.x)/(b.x - a.x || 1);
  const o = {x}; ['yb','yt','hb','ht','r'].forEach(k => o[k] = lerp(a[k], b[k], t));
  return o;
}
function halfAt(s, y){
  const W = Math.max(s.hb, s.ht), hh = (s.yt-s.yb)/2, yc = (s.yt+s.yb)/2, r = Math.min(s.r, W*0.98, hh*0.98);
  const dy = Math.abs(y-yc) - (hh-r); let z;
  if(dy <= 0) z = W; else if(dy >= r) z = W - r; else z = W - r + Math.sqrt(r*r - dy*dy);
  const t = Math.min(1, Math.max(0, (y-s.yb)/(s.yt-s.yb)));
  return z*(s.hb + (s.ht-s.hb)*t)/W;
}
function ring(s, seg){
  const W = Math.max(s.hb, s.ht), hh = (s.yt-s.yb)/2, yc = (s.yt+s.yb)/2, r = Math.min(s.r, W*0.98, hh*0.98);
  const pts = [];
  [[W-r, hh-r, 0], [-(W-r), hh-r, 90], [-(W-r), -(hh-r), 180], [W-r, -(hh-r), 270]].forEach(([cz,cy,a0]) => {
    for(let k=0;k<=seg;k++){
      const a = (a0 + 90*k/seg)*D; let z = cz + r*Math.cos(a); const y = yc + cy + r*Math.sin(a);
      const t = (y-s.yb)/(s.yt-s.yb); z *= (s.hb + (s.ht-s.hb)*t)/W; pts.push([z,y]);
    }
  });
  return pts;
}
function loft(st, mat, opt={}){
  const seg = opt.seg || 5, zO = opt.z || 0, parent = opt.parent || root;
  const pos = [], uv = [], idx = [];
  const rings = st.map(s => ring(s, seg)); const N = rings[0].length;
  rings.forEach((R,i) => R.forEach(([z,y]) => { pos.push(st[i].x, y, z); uv.push(st[i].x*0.4 + z*0.3, y*0.4); }));
  const P = i => new V3(pos[i*3], pos[i*3+1], pos[i*3+2]);
  const tri = (a,b,c,out) => {
    const A = P(a), B = P(b), C = P(c);
    const n = new V3().subVectors(B,A).cross(new V3().subVectors(C,A));
    const o = typeof out === 'number' ? new V3(0, (A.y+B.y+C.y)/3 - out, (A.z+B.z+C.z)/3) : out;
    if(n.dot(o) < 0) idx.push(a,c,b); else idx.push(a,b,c);
  };
  for(let i=0;i<st.length-1;i++){
    const yc = (st[i].yb + st[i].yt + st[i+1].yb + st[i+1].yt)/4;
    for(let j=0;j<N;j++){ const j2 = (j+1)%N, a = i*N+j, b = i*N+j2, c = (i+1)*N+j2, d = (i+1)*N+j; tri(a,b,c,yc); tri(a,c,d,yc); }
  }
  [[0,-1],[st.length-1,1]].forEach(([i,sg]) => {
    const base = pos.length/3, s = st[i];
    rings[i].forEach(([z,y]) => { pos.push(s.x, y, z); uv.push(z*0.4, y*0.4); });
    pos.push(s.x, (s.yb+s.yt)/2, 0); uv.push(0,0);
    const c = base + N;
    for(let j=0;j<N;j++) tri(c, base+j, base+(j+1)%N, new V3(sg,0,0));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return add(g, mat, 0, 0, zO, parent);
}
// surface patch that follows any surface fn(u,v) -> Vector3, lifted by `off` along its normal
function patch(fn, u0,u1, v0,v1, nu,nv, off, mat, hint){
  const pos = [], uv = [], idx = [], e = 1e-3, H = new V3(...hint);
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){
    const u = lerp(u0,u1,i/nu), v = lerp(v0,v1,j/nv);
    const p = fn(u,v), pu = fn(u+e,v), pv = fn(u,v+e);
    const n = pu.sub(p).cross(pv.sub(p)).normalize(); if(n.dot(H) < 0) n.negate();
    p.addScaledVector(n, off); pos.push(p.x,p.y,p.z); uv.push(i/nu, j/nv);
  }
  const P = i => new V3(pos[i*3], pos[i*3+1], pos[i*3+2]);
  const tri = (a,b,c) => { const A = P(a); const n = P(b).sub(A).cross(P(c).sub(A)); if(n.dot(H) < 0) idx.push(a,c,b); else idx.push(a,b,c); };
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a = i*(nv+1)+j, b = a+1, c = a+nv+2, d = a+nv+1; tri(a,b,c); tri(a,c,d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return add(g, mat);
}
const sideFn = (st, zO, s) => (x,y) => new V3(x, y, zO + s*halfAt(interp(st,x), y));
const polarFn = (st, zO) => (x,th) => {
  const S = interp(st,x), yc = (S.yb+S.yt)/2, cz = Math.cos(th*D), cy = Math.sin(th*D);
  let lo = 0, hi = 4;
  for(let k=0;k<28;k++){ const m = (lo+hi)/2, z = m*cz, y = yc + m*cy; if(y >= S.yb && y <= S.yt && Math.abs(z) <= halfAt(S,y)) lo = m; else hi = m; }
  return new V3(x, yc + lo*cy, zO + lo*cz);
};
// stick a small part flat onto the side of a lofted body
function stick(geo, mat, st, zO, x, y, s, depth, embed=0.006){
  const S = interp(st, x), z = halfAt(S, y), z2 = halfAt(S, y+0.02);
  const tilt = Math.atan2(z - z2, 0.02), o = depth/2 - embed;
  const m = add(geo, mat, x, y + o*Math.sin(tilt), zO + s*(z + o*Math.cos(tilt)));
  m.rotation.x = -s*tilt; return m;
}
function rod(a, b, r, mat, seg=8, parent=root){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize()); return m;
}
function beam(a, b, w, h, mat, parent=root){
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
  const m = add(box(L, h, w, 0.01), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(new V3(1,0,0), d.normalize()); return m;
}
const cylX = (r, L, mat, x, y, z, seg=12, parent=root) => { const m = add(cyl(r,r,L,seg), mat, x, y, z, parent); m.rotation.z = Math.PI/2; return m; };
const cylZ = (r, L, mat, x, y, z, seg=12, parent=root) => { const m = add(cyl(r,r,L,seg), mat, x, y, z, parent); m.rotation.x = Math.PI/2; return m; };

// =====================================================================
// FUSELAGE: long rounded box, blunt glazed nose, upswept ramp at the rear
// =====================================================================
const FUS = fill([
  {x:-7.95, yb:1.95, yt:3.25, hb:1.06, ht:1.16, r:0.32},
  {x:-7.65, yb:1.76, hb:1.12, ht:1.21, r:0.38},
  {x:-7.0,  yb:1.38, hb:1.16, ht:1.25, r:0.42},
  {x:-6.2,  yb:0.98, hb:1.18, ht:1.27, r:0.45},
  {x:-5.4,  yb:0.66},
  {x:-4.8,  yb:0.56},
  {x:-4.4,  yb:0.55},
  {x:0.5},
  {x:5.4},
  {x:6.0,  yb:0.57, yt:3.2,  hb:1.17, ht:1.22},
  {x:6.5,  yb:0.62, yt:2.98, hb:1.15, ht:1.06, r:0.42},
  {x:6.95, yb:0.72, yt:2.6,  hb:1.11, ht:0.95, r:0.40},
  {x:7.35, yb:0.86, yt:2.22, hb:1.03, ht:0.86, r:0.38},
  {x:7.62, yb:1.0,  yt:1.98, hb:0.91, ht:0.76, r:0.36},
  {x:7.82, yb:1.17, yt:1.78, hb:0.70, ht:0.60, r:0.28},
  {x:7.94, yb:1.34, yt:1.60, hb:0.42, ht:0.36, r:0.12},
]);
loft(FUS, OD, {seg:6}).name = 'fuselage';
const fSide = s => sideFn(FUS, 0, s);
const fPol = polarFn(FUS, 0);

// ---------- sponsons (side fuel pods) ----------
const SPO = fill([
  {x:-3.05, yb:1.05, yt:1.50, hb:0.12, ht:0.10, r:0.08},
  {x:-2.85, yb:0.82, yt:1.64, hb:0.32, ht:0.26, r:0.28},
  {x:-2.50, yb:0.68, yt:1.72, hb:0.42, ht:0.34, r:0.34},
  {x:2.35},
  {x:2.75,  yb:0.76, yt:1.66, hb:0.34, ht:0.28, r:0.30},
  {x:3.00,  yb:0.98, yt:1.52, hb:0.14, ht:0.12, r:0.10},
]);
const SPZ = 1.48;
[-1,1].forEach(s => { loft(SPO, OD, {z:s*SPZ, seg:5}).name = 'sponson'; });

// ---------- forward pylon (transmission fairing over the cockpit) ----------
const FPY = fill([
  {x:3.15, yb:3.0, yt:3.32, hb:0.40, ht:0.26, r:0.12},
  {x:3.7,  yt:3.58, hb:0.62, ht:0.40, r:0.18},
  {x:4.3,  yt:3.98, hb:0.76, ht:0.46, r:0.2},
  {x:5.0,  yt:4.16, hb:0.80, ht:0.50},
  {x:5.75, yt:4.12},
  {x:6.1,  yt:3.80, hb:0.72, ht:0.46},
  {x:6.38, yb:2.92, yt:3.18, hb:0.38, ht:0.22, r:0.1},
]);
loft(FPY, OD, {seg:5}).name = 'fwdPylon';

// ---------- drive-shaft tunnel along the roof ----------
const TUN = fill([
  {x:-2.4, yb:3.1, yt:3.52, hw:0.42, r:0.16},
  {x:3.4},
]);
loft(TUN, ODl, {seg:4}).name = 'tunnel';

// ---------- aft pylon (tall rotor tower; the main superstructure) ----------
const APY = fill([
  {x:-1.7, yb:2.95, yt:3.34, hb:0.55, ht:0.36, r:0.12},
  {x:-2.3, yt:3.72, hb:0.95, ht:0.46, r:0.16},
  {x:-3.1, yb:2.88, yt:4.28, hb:1.15, ht:0.55, r:0.2},
  {x:-4.0, yb:2.85, yt:4.78, hb:1.22, ht:0.60},
  {x:-4.7, yt:4.95},
  {x:-7.3},
  {x:-7.75, yt:4.78, hb:1.18, ht:0.56},
  {x:-8.02, yb:3.0, yt:4.4, hb:0.95, ht:0.46, r:0.18},
]);
loft(APY, OD, {seg:5}).name = 'aftPylon';
const aSide = s => sideFn(APY, 0, s);

// =====================================================================
// COCKPIT GLAZING (patches that follow the nose surface)
// =====================================================================
function glazed(x0, x1, t0, t1, hint, fx=0.035, ft=2.0){
  patch(fPol, x0, x1, t0, t1, 6, 8, 0.03, glass, hint);
  patch(fPol, x0-fx, x0+fx, t0-ft, t1+ft, 1, 8, 0.042, blk, hint);
  patch(fPol, x1-fx, x1+fx, t0-ft, t1+ft, 1, 8, 0.042, blk, hint);
  patch(fPol, x0, x1, t0-ft, t0+ft*0.6, 6, 1, 0.042, blk, hint);
  patch(fPol, x0, x1, t1-ft*0.6, t1+ft, 6, 1, 0.042, blk, hint);
}
[-1,1].forEach(s => {
  const T = t => s > 0 ? t : 180 - t, lo = (a,b) => [Math.min(T(a),T(b)), Math.max(T(a),T(b))];
  // main windscreens
  let [a,b] = lo(48, 85.5); glazed(6.42, 7.28, a, b, [1, 1, s*0.6]);
  // overhead / eyebrow windows
  [a,b] = lo(62, 84); glazed(6.02, 6.33, a, b, [0.4, 1, s*0.3], 0.025, 1.6);
  // cockpit side windows (pilot door window + rear quarter)
  [a,b] = lo(8, 36); glazed(6.0, 6.62, a, b, [0.2, 0.2, s], 0.03, 2.2);
  [a,b] = lo(8, 34); glazed(5.45, 5.9, a, b, [0, 0.2, s], 0.03, 2.2);
  // lower chin windows
  [a,b] = lo(-34, 18); glazed(7.38, 7.74, a, b, [1, -0.2, s*0.5], 0.025, 2.2);
});
// windscreen centre post and wipers
patch(fPol, 6.38, 7.32, 85, 95, 6, 2, 0.044, blk, [1,1,0]);
[-1,1].forEach(s => {
  const p = fPol(7.27, s > 0 ? 66 : 114);
  add(cyl(0.03,0.03,0.05,8), dkst, p.x+0.02, p.y+0.02, p.z);
  const arm = add(box(0.5, 0.02, 0.025, 0), dkst, p.x-0.2, p.y+0.17, p.z); arm.rotation.z = -0.68 - 0.0; arm.rotation.y = 0;
  const bl = add(box(0.42, 0.015, 0.04, 0), blk, p.x-0.22, p.y+0.2, p.z + s*0.03); bl.rotation.z = -0.68;
});
// pitot tubes on the nose
[-1,1].forEach(s => {
  const p = fPol(7.55, s > 0 ? 40 : 140);
  add(box(0.14, 0.06, 0.08, 0.01), dkst, p.x+0.02, p.y, p.z);
  const t = add(cyl(0.018, 0.018, 0.55, 8), steel, p.x + 0.34, p.y + 0.02, p.z); t.rotation.z = Math.PI/2;
  const tp = add(cyl(0.008, 0.018, 0.1, 8), chrome, p.x + 0.66, p.y + 0.02, p.z); tp.rotation.z = -Math.PI/2;
});
// cockpit steps & grab handles under the pilot doors
[-1,1].forEach(s => {
  const p = fSide(s)(6.05, 0.95);
  add(box(0.32, 0.04, 0.2, 0.01), dkst, 6.05, 0.82, p.z + s*0.09);
  add(box(0.05, 0.16, 0.05, 0.01), dkst, 5.92, 0.9, p.z + s*0.03);
  add(box(0.05, 0.16, 0.05, 0.01), dkst, 6.18, 0.9, p.z + s*0.03);
  // door outline on cockpit side
  patch(fSide(s), 5.42, 5.45, 1.0, 2.9, 1, 6, 0.012, seam, [0,0,s]);
  patch(fSide(s), 6.62, 6.65, 1.15, 2.6, 1, 6, 0.012, seam, [0,0,s]);
  patch(fSide(s), 5.42, 6.65, 1.0, 1.03, 6, 1, 0.012, seam, [0,0,s]);
  stick(box(0.12,0.03,0.04,0.01), steel, FUS, 0, 6.4, 1.9, s, 0.04);
  // nose formation light strip + CMWS missile-warning sensor
  stick(box(0.4,0.05,0.02,0), fmL, FUS, 0, 5.2, 2.85, s, 0.02);
  const c = stick(box(0.18,0.14,0.08,0.02), ODd, FUS, 0, 7.1, 1.45, s, 0.08);
  const dz = c.position.z + s*0.05;
  add(new THREE.SphereGeometry(0.06, 10, 8), glass, 7.1, 1.45, dz);
  add(cyl(0.07,0.07,0.02,12), dkst, 7.1, 1.45, dz - s*0.02).rotation.x = Math.PI/2;
});
// nose: searchlight and landing light pods under the chin
[[7.0, 0.16], [7.0, -0.32]].forEach(([x, z]) => {
  add(box(0.3, 0.12, 0.22, 0.03), ODd, x, 0.72, z);
  const l = add(cyl(0.09, 0.09, 0.08, 14), dkst, x + 0.05, 0.62, z);
  add(cyl(0.075, 0.075, 0.02, 14), whtL, x + 0.05, 0.575, z);
});
// nose bumper antenna + static ports
add(box(0.24, 0.05, 0.06, 0.01), dkst, 7.55, 0.95, 0);
const blade0 = add(box(0.12, 0.22, 0.02, 0.005), blk, 7.55, 0.82, 0); blade0.rotation.z = 0.3;

// =====================================================================
// CABIN SIDES: frames, rivets, windows, doors, team band
// =====================================================================
const frameXs = [];
for(let x = -4.2; x <= 5.0; x += 0.75) frameXs.push(+x.toFixed(2));
const winXs = [-3.075, -1.575, -0.075, 1.425, 2.925];
[-1,1].forEach(s => {
  const F = fSide(s);
  // horizontal seams
  patch(F, -4.6, 5.45, 2.95, 2.975, 18, 1, 0.01, seam, [0,0,s]);
  patch(F, -4.6, 5.45, 1.79, 1.81, 18, 1, 0.01, seam, [0,0,s]);
  frameXs.forEach(x => {
    if(s > 0 && x > 4.0 && x < 5.0) return;            // forward door on the right
    patch(F, x-0.012, x+0.012, 1.82, 2.94, 1, 4, 0.01, seam, [0,0,s]);
    for(let y = 1.88; y < 2.92; y += 0.12) stick(box(0.028,0.028,0.014,0), seam, FUS, 0, x + 0.045, y, s, 0.014, 0.002);
  });
  for(let x = -4.5; x < 5.4; x += 0.22){ stick(box(0.028,0.028,0.014,0), seam, FUS, 0, x, 3.01, s, 0.014, 0.002); }
  for(let x = -4.5; x < 5.4; x += 0.22){ if(x > -3.0 && x < 3.0) continue; stick(box(0.028,0.028,0.014,0), seam, FUS, 0, x, 1.74, s, 0.014, 0.002); }
  // cabin windows (rounded squares with frames)
  winXs.forEach(x => {
    stick(box(0.46, 0.46, 0.02, 0.06), blk, FUS, 0, x, 2.12, s, 0.02);
    stick(box(0.36, 0.36, 0.03, 0.06), glass, FUS, 0, x, 2.12, s, 0.03);
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b]) => stick(box(0.03,0.03,0.04,0), steel, FUS, 0, x + a*0.2, 2.12 + b*0.2, s, 0.04));
  });
  // team band: segmented, following the side of the cabin
  for(let i=0;i<9;i++){
    const x0 = -4.45 + i*1.06;
    if(s > 0 && x0 > 3.5) { patch(F, 3.62, 4.02, 2.52, 2.72, 3, 2, 0.016, teamS, [0,0,s]); continue; }
    patch(F, x0, x0 + 0.9, 2.52, 2.72, 4, 2, 0.016, teamS, [0,0,s]);
  }
  // lower fuselage tie-down rings
  [-4.0, -2.0, 0.0, 2.0, 4.6].forEach(x => {
    if(x > -3.1 && x < 3.1) return;
    const p = F(x, 0.85);
    add(box(0.1, 0.06, 0.06, 0.01), dkst, x, 0.85, p.z + s*0.02);
    const tr = add(new THREE.TorusGeometry(0.05, 0.012, 6, 12), steel, x, 0.79, p.z + s*0.04);
  });
});
// right forward door (upper half with window, lower half folds down as steps)
{
  const F = fSide(1);
  patch(F, 4.08, 4.11, 0.9, 2.75, 1, 6, 0.014, seam, [0,0,1]);
  patch(F, 4.94, 4.97, 0.9, 2.75, 1, 6, 0.014, seam, [0,0,1]);
  patch(F, 4.08, 4.97, 2.72, 2.75, 4, 1, 0.014, seam, [0,0,1]);
  patch(F, 4.08, 4.97, 0.9, 0.93, 4, 1, 0.014, seam, [0,0,1]);
  patch(F, 4.08, 4.97, 1.78, 1.8, 4, 1, 0.014, seam, [0,0,1]);
  stick(box(0.48, 0.46, 0.02, 0.06), blk, FUS, 0, 4.52, 2.2, 1, 0.02);
  stick(box(0.38, 0.36, 0.03, 0.06), glass, FUS, 0, 4.52, 2.2, 1, 0.03);
  stick(box(0.14, 0.035, 0.05, 0.01), steel, FUS, 0, 4.86, 1.7, 1, 0.05);
  [1.1, 1.5, 2.0, 2.45].forEach(y => stick(box(0.06, 0.12, 0.04, 0.01), dkst, FUS, 0, 4.1, y, 1, 0.04));
  // fold-out step below the door
  add(box(0.6, 0.04, 0.25, 0.01), dkst, 4.52, 0.62, 1.3);
  rod([4.27,0.62,1.3],[4.27,0.82,1.2],0.02,steel); rod([4.77,0.62,1.3],[4.77,0.82,1.2],0.02,steel);
  // rescue hoist above the door
  const hz = 1.24;
  add(box(0.5, 0.18, 0.2, 0.03), ODd, 4.55, 3.05, hz);
  add(box(0.18, 0.12, 0.45, 0.02), ODd, 4.55, 3.12, hz + 0.25);
  add(cyl(0.11,0.11,0.32,14), dkst, 4.55, 3.1, hz + 0.52).rotation.z = Math.PI/2;
  add(cyl(0.025,0.025,0.25,6), blk, 4.55, 2.92, hz + 0.52);
  add(box(0.08,0.06,0.06,0.01), steel, 4.55, 2.78, hz + 0.52);
}
// left escape window (gunner's window)
{
  stick(box(0.6, 0.6, 0.02, 0.06), blk, FUS, 0, 4.55, 2.2, -1, 0.02);
  stick(box(0.5, 0.5, 0.03, 0.06), glass, FUS, 0, 4.55, 2.2, -1, 0.03);
  stick(box(0.12, 0.035, 0.05, 0.01), red, FUS, 0, 4.55, 1.86, -1, 0.05);
}

// ---------- M240H door guns on swing-arm mounts ----------
function doorGun(x, y, s){
  const p = fSide(s)(x, y);
  const base = add(box(0.16, 0.12, 0.22, 0.02), dkst, x, y, p.z + s*0.09);
  add(cyl(0.035,0.035,0.25,8), steel, x, y + 0.16, p.z + s*0.17);
  const g = group(x, y + 0.31, p.z + s*0.2);
  g.rotation.y = -s*0.75;
  add(box(0.2, 0.08, 0.12, 0.02), dkst, 0, -0.02, 0, g);             // cradle
  add(box(0.5, 0.12, 0.09, 0.02), blk, 0.05, 0.06, 0, g);             // receiver
  add(box(0.12, 0.05, 0.08, 0.01), blk, 0.08, 0.14, 0, g);            // feed cover
  const b = add(cyl(0.022,0.022,0.68,8), blk, 0.62, 0.07, 0, g); b.rotation.z = Math.PI/2;
  const fh = add(cyl(0.032,0.03,0.1,8), blk, 1.0, 0.07, 0, g); fh.rotation.z = Math.PI/2;
  const gs = add(cyl(0.035,0.035,0.18,8), dkst, 0.42, 0.07, 0, g); gs.rotation.z = Math.PI/2;   // gas tube block
  add(box(0.14, 0.03, 0.03, 0.01), blk, 0.55, 0.02, 0, g);             // bipod stub
  [-1,1].forEach(k => add(box(0.04, 0.12, 0.03, 0.01), blk, -0.25, 0.04, k*0.06, g));   // spade grips
  add(box(0.04, 0.03, 0.15, 0.01), blk, -0.25, 0.1, 0, g);
  add(box(0.18, 0.16, 0.12, 0.02), olive, 0.0, -0.08, -s*0.12, g);    // ammo can
  add(box(0.06, 0.12, 0.05, 0.01), blk, 0.04, 0.03, -s*0.07, g);       // feed chute
  add(box(0.04, 0.05, 0.02, 0.005), blk, 0.18, 0.15, 0, g);            // rear sight
}
doorGun(4.52, 2.0, 1);
doorGun(4.55, 2.0, -1);

// =====================================================================
// SPONSON DETAIL
// =====================================================================
[-1,1].forEach(s => {
  const zc = s*SPZ, Sp = sideFn(SPO, zc, s);
  [-2.1, -1.1, -0.1, 0.9, 1.9].forEach(x => patch(Sp, x-0.012, x+0.012, 0.78, 1.62, 1, 5, 0.01, seam, [0,0,s]));
  patch(Sp, -2.6, 2.45, 1.2, 1.218, 12, 1, 0.01, seam, [0,0,s]);
  for(let x = -2.45; x < 2.4; x += 0.2) stick(box(0.026,0.026,0.012,0), seam, SPO, zc, x, 1.52, s, 0.012, 0.002);
  for(let x = -2.45; x < 2.4; x += 0.2) stick(box(0.026,0.026,0.012,0), seam, SPO, zc, x, 0.88, s, 0.012, 0.002);
  // fuel filler cap and vent on top
  add(cyl(0.08,0.08,0.05,12), dkst, -0.6, 1.73, zc);
  add(cyl(0.05,0.05,0.05,12), steel, -0.6, 1.77, zc);
  add(cyl(0.02,0.02,0.18,6), dkst, 1.4, 1.8, zc);
  add(box(0.08,0.03,0.06,0.005), dkst, 1.4, 1.72, zc);
  // tie-down rings on the pod
  [-1.8, 0.4, 1.6].forEach(x => {
    const p = Sp(x, 1.0);
    add(box(0.12, 0.08, 0.05, 0.01), dkst, x, 1.0, p.z + s*0.02);
    add(new THREE.TorusGeometry(0.045, 0.012, 6, 10), steel, x, 0.94, p.z + s*0.045);
  });
  // position light on the forward end (red port, green starboard) + formation strip
  const pl = Sp(2.45, 1.3);
  add(box(0.14, 0.1, 0.08, 0.02), ODd, 2.45, 1.3, pl.z + s*0.02);
  add(new THREE.SphereGeometry(0.05, 10, 8), s > 0 ? grnL : redL, 2.5, 1.3, pl.z + s*0.05);
  stick(box(0.5,0.05,0.02,0), fmL, SPO, zc, 0.5, 1.4, s, 0.02);
  // fuel drain valves underneath
  [-1.5, 1.0].forEach(x => add(cyl(0.025,0.025,0.08,6), steel, x, 0.65, zc + s*0.05));
  // forward kick-step
  stick(box(0.18,0.05,0.07,0.01), dkst, SPO, zc, 2.2, 1.0, s, 0.07);
  // ALE-47 flare dispenser on the pod's aft end
  const fp = stick(box(0.55, 0.34, 0.1, 0.02), dkst, SPO, zc, -1.95, 1.15, s, 0.1);
  for(let i=0;i<6;i++) for(let j=0;j<3;j++)
    stick(cyl(0.028,0.028,0.03,8), blk, SPO, zc, -2.15 + i*0.08, 1.06 + j*0.09, s, 0.13, 0.0).rotation.x += Math.PI/2;
});

// =====================================================================
// LANDING GEAR
// =====================================================================
function wheel(x, yA, z, r, w, nTread){
  const t = add(cyl(r, r, w, 24), tyreM, x, yA, z); t.rotation.x = Math.PI/2;
  nTread += 6;
  for(let i=0;i<nTread;i++){
    const a = i/nTread*Math.PI*2 - Math.PI/2;
    const b = add(box(0.06, 0.03, w*0.92, 0), blk, x + Math.cos(a)*(r-0.012), yA + Math.sin(a)*(r-0.012), z);
    b.rotation.z = a + Math.PI/2;
  }
  const h = add(cyl(r*0.55, r*0.55, w+0.02, 16), hubM, x, yA, z); h.rotation.x = Math.PI/2;
  const sg = z > 0 ? 1 : -1;
  const c = add(cyl(r*0.25, r*0.25, w+0.05, 12), steel, x, yA, z); c.rotation.x = Math.PI/2;
  for(let i=0;i<5;i++){ const a = i/5*Math.PI*2;
    const l = add(cyl(0.018,0.018,w+0.06,6), dkst, x + Math.cos(a)*r*0.38, yA + Math.sin(a)*r*0.38, z); l.rotation.x = Math.PI/2; }
}
// forward gear: twin wheels on an oleo, mounted to a fitting on the sponson nose
[-1,1].forEach(s => {
  const zc = s*1.6, r = 0.385, yA = r;
  add(box(0.78, 0.42, 0.56, 0.06), ODd, 3.02, 1.2, s*1.55);
  add(cyl(0.09,0.09,0.44,12), steel, 3.3, 0.8, zc);
  add(cyl(0.062,0.062,0.34,12), chrome, 3.3, 0.5, zc);
  add(box(0.16, 0.12, 0.2, 0.02), dkst, 3.3, yA, zc);
  cylZ(0.045, 0.56, steel, 3.3, yA, zc);
  [-1,1].forEach(k => wheel(3.3, yA, zc + k*0.205, r, 0.19, 18));
  beam([3.38,0.66,zc],[3.44,0.55,zc],0.03,0.04,dkst); beam([3.44,0.55,zc],[3.38,0.44,zc],0.03,0.04,dkst);
  rod([3.3,0.85,zc],[2.78,1.02,zc - s*0.05],0.035,steel);
  add(box(0.08,0.06,0.08,0.01), steel, 2.78, 1.02, zc - s*0.05);
  // brake lines
  rod([3.26,0.95,zc+s*0.06],[3.26,0.45,zc+s*0.12],0.01,blk,5);
});
// aft gear: single swivelling wheels on outriggers from the lower fuselage
[-1,1].forEach(s => {
  const x = -3.56, zc = s*1.72, r = 0.405, yA = r;
  add(box(0.55, 0.38, 0.25, 0.04), ODd, x, 1.15, s*1.25);
  add(box(0.34, 0.2, 0.52, 0.04), ODd, x, 1.1, s*1.48);
  add(cyl(0.11,0.11,0.3,12), steel, x, 1.05, zc);
  add(cyl(0.08,0.08,0.34,12), steel, x, 0.82, zc);
  add(cyl(0.058,0.058,0.2,12), chrome, x, 0.62, zc);
  add(box(0.18, 0.08, 0.46, 0.02), dkst, x, 0.62, zc);
  [-1,1].forEach(k => add(box(0.1, 0.3, 0.04, 0.01), dkst, x, 0.47, zc + k*0.17));
  cylZ(0.045, 0.42, steel, x, yA, zc);
  wheel(x, yA, zc, r, 0.24, 20);
  rod([x+0.05,1.0,zc],[-3.0,1.18,s*1.4],0.035,steel);
  rod([x-0.05,1.0,zc],[x-0.4,1.2,s*1.2],0.035,steel);
});

// =====================================================================
// UNDERSIDE: cargo hooks, antennas, beacon
// =====================================================================
// centre cargo hook (26-ton) in its well
add(box(0.8, 0.05, 0.6, 0.02), blk, 0.1, 0.54, 0);
add(box(0.36, 0.14, 0.2, 0.03), dkst, 0.1, 0.46, 0);
add(new THREE.TorusGeometry(0.09, 0.025, 6, 14, Math.PI*1.4), steel, 0.1, 0.32, 0).rotation.z = Math.PI*0.8;
[-1,1].forEach(k => rod([0.1 + k*0.3, 0.53, 0.2],[0.1 + k*0.1, 0.44, 0.08], 0.018, steel));
[-1,1].forEach(k => rod([0.1 + k*0.3, 0.53, -0.2],[0.1 + k*0.1, 0.44, -0.08], 0.018, steel));
// fore and aft hooks
[2.5, -2.3].forEach(x => {
  add(box(0.4, 0.04, 0.34, 0.01), blk, x, 0.54, 0);
  add(box(0.2, 0.1, 0.14, 0.02), dkst, x, 0.48, 0);
  add(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI*1.4), steel, x, 0.38, 0).rotation.z = Math.PI*0.8;
});
// belly antennas and drain masts
[[1.3, 0.35], [-1.2, -0.35], [3.8, 0]].forEach(([x,z]) => {
  add(box(0.24, 0.03, 0.1, 0.01), dkst, x, 0.54, z);
  const a = add(box(0.18, 0.26, 0.02, 0.005), blk, x - 0.03, 0.41, z); a.rotation.z = -0.25;
});
[[-0.9, 0.4], [1.9, -0.4], [4.4, 0.4], [-3.8, -0.4]].forEach(([x,z]) => rod([x,0.56,z],[x-0.08,0.42,z],0.015,dkst,5));
add(box(0.3, 0.06, 0.18, 0.02), ODd, -1.5, 0.53, 0);
add(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI*2, Math.PI/2, Math.PI/2), redL, -1.5, 0.5, 0);
// keel strake plates
[-4.0, -3.0, 3.4, 4.2, 5.0].forEach(x => add(box(0.6, 0.03, 0.08, 0.01), seam, x, 0.545, 0.55));
[-4.0, -3.0, 3.4, 4.2, 5.0].forEach(x => add(box(0.6, 0.03, 0.08, 0.01), seam, x, 0.545, -0.55));

// =====================================================================
// REAR: loading ramp seams, hinges, ramp toes, upper cargo door
// =====================================================================
[-1,1].forEach(s => {
  const a = s > 0 ? -38 : -142;
  patch(fPol, -7.92, -5.3, a - 1.5, a + 1.5, 8, 1, 0.012, seam, [0,-1,s]);
  for(let x = -7.7; x < -5.4; x += 0.3){ const p = fPol(x, a); add(box(0.04,0.04,0.04,0), steel, x, p.y - 0.01, p.z); }
});
patch(fPol, -5.33, -5.27, -142, -38, 1, 8, 0.012, seam, [0,-1,0]);
for(let i=0;i<7;i++){ const z = -0.6 + i*0.2; const p = fPol(-5.3, -90); const k = cylZ(0.035, 0.12, steel, -5.3, p.y - 0.02, z); }
// ramp toes at the end
[-0.55, 0, 0.55].forEach(z => {
  const t = add(box(0.3, 0.04, 0.3, 0.01), dkst, -7.98, 1.93, z); t.rotation.z = -0.45;
  add(box(0.06, 0.06, 0.32, 0.01), steel, -7.88, 1.98, z);
});
// upper cargo door outline + rear lights on the tail face
add(box(0.03, 0.04, 1.8, 0.005), seam, -7.955, 2.2, 0);
add(box(0.03, 0.9, 0.04, 0.005), seam, -7.955, 2.7, 0.92);
add(box(0.03, 0.9, 0.04, 0.005), seam, -7.955, 2.7, -0.92);
add(box(0.05, 0.12, 0.3, 0.01), steel, -7.96, 2.55, 0);
[-1,1].forEach(s => { add(box(0.06, 0.12, 0.12, 0.02), ODd, -7.96, 2.95, s*0.75); add(new THREE.SphereGeometry(0.04, 8, 6), whtL, -8.0, 2.95, s*0.75); });
// rear CMWS sensors on the ramp sides
[-1,1].forEach(s => {
  const c = stick(box(0.18,0.14,0.08,0.02), ODd, FUS, 0, -6.6, 2.0, s, 0.08);
  add(new THREE.SphereGeometry(0.06, 10, 8), glass, -6.6, 2.0, c.position.z + s*0.05);
  add(cyl(0.07,0.07,0.02,12), dkst, -6.6, 2.0, c.position.z + s*0.03).rotation.x = Math.PI/2;
  // aft flare dispensers
  const fp = stick(box(0.5, 0.32, 0.1, 0.02), dkst, FUS, 0, -5.4, 1.75, s, 0.1);
  for(let i=0;i<5;i++) for(let j=0;j<3;j++)
    stick(cyl(0.028,0.028,0.03,8), blk, FUS, 0, -5.56 + i*0.08, 1.66 + j*0.09, s, 0.13, 0.0).rotation.x += Math.PI/2;
  // aft fuselage seams and rivets
  [-5.0, -5.8, -6.6, -7.4].forEach(x => {
    const S = interp(FUS, x);
    patch(fSide(s), x-0.012, x+0.012, S.yb + 0.5, 2.95, 1, 4, 0.01, seam, [0,0,s]);
    for(let y = S.yb + 0.6; y < 2.9; y += 0.16) stick(box(0.028,0.028,0.014,0), seam, FUS, 0, x + 0.045, y, s, 0.014, 0.002);
  });
  for(let x = -7.8; x < -4.6; x += 0.22) stick(box(0.028,0.028,0.014,0), seam, FUS, 0, x, 3.01, s, 0.014, 0.002);
  patch(fSide(s), -7.9, -4.6, 2.95, 2.975, 8, 1, 0.01, seam, [0,0,s]);
  // team band continues aft along the ramp section
  patch(fSide(s), -7.7, -6.55, 2.52, 2.72, 4, 2, 0.016, teamS, [0,0,s]);
  patch(fSide(s), -6.4, -5.25, 2.52, 2.72, 4, 2, 0.016, teamS, [0,0,s]);
});

// =====================================================================
// ROOF: tunnel walkway, access panels, handholds, antennas
// =====================================================================
for(let x = -1.3; x < 3.0; x += 0.5) add(box(0.4, 0.02, 0.5, 0.005), walk, x, 3.525, 0);
[-1,1].forEach(s => {
  // tunnel access panels with latches
  [-1.6, -0.6, 0.4, 1.4, 2.4].forEach(x => {
    stick(box(0.7, 0.2, 0.015, 0.005), ODd, TUN, 0, x, 3.3, s, 0.015, 0.003);
    [-0.25, 0.25].forEach(dx => stick(box(0.05, 0.03, 0.02, 0), steel, TUN, 0, x + dx, 3.42, s, 0.025, 0.003));
    stick(box(0.02, 0.18, 0.02, 0), seam, TUN, 0, x + 0.36, 3.3, s, 0.02, 0.003);
  });
  // roof-edge handholds
  [-4.0, -1.0, 1.0, 3.0, 5.0].forEach(x => {
    const z = s*0.68;
    add(box(0.05, 0.08, 0.04, 0.01), dkst, x - 0.12, 3.28, z);
    add(box(0.05, 0.08, 0.04, 0.01), dkst, x + 0.12, 3.28, z);
    add(box(0.3, 0.03, 0.04, 0.01), steel, x, 3.32, z);
  });
  // roof rivet rows
  for(let x = -1.8; x < 3.2; x += 0.25) add(box(0.03, 0.012, 0.03, 0), seam, x, 3.252, s*0.62);
  for(let x = -1.8; x < 3.2; x += 0.25) add(box(0.03, 0.012, 0.03, 0), seam, x, 3.252, s*0.78);
  // kick-in steps up the side behind the cockpit (crew access to the roof)
  [2.0, 2.4, 2.8].forEach((y,i) => stick(box(0.16, 0.05, 0.06, 0.01), dkst, FUS, 0, 5.1 - i*0.02, y, s, 0.06));
});
// antennas on the roof
const ant = (x, z, h, rake=0.3, w=0.2) => {
  add(box(w + 0.1, 0.03, 0.1, 0.01), dkst, x, 3.265, z);
  const a = add(box(w, h, 0.025, 0.005), blk, x - Math.sin(rake)*h*0.5, 3.265 + h/2, z); a.rotation.z = rake;
};
ant(0.0, 0.6, 0.3); ant(-1.2, -0.6, 0.3); ant(2.6, -0.6, 0.22); ant(-3.8, 0.6, 0.25);
// GPS domes and whip
[[1.2, 0.6], [1.6, -0.6]].forEach(([x,z]) => { add(cyl(0.1,0.12,0.04,14), dkst, x, 3.27, z); add(new THREE.SphereGeometry(0.09, 12, 6, 0, Math.PI*2, 0, Math.PI/2), ODl, x, 3.29, z); });
add(cyl(0.05,0.06,0.06,8), dkst, -0.5, 3.28, -0.62); add(cyl(0.01,0.015,1.0,6), blk, -0.5, 3.8, -0.62);
// upper anti-collision beacon on the tunnel
add(box(0.24, 0.05, 0.16, 0.02), ODd, -0.2, 3.55, 0);
add(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI*2, 0, Math.PI/2), redL, -0.2, 3.575, 0);

// =====================================================================
// FORWARD PYLON DETAIL
// =====================================================================
function louvres(st, x0, x1, y0, y1, s, n){
  const xc = (x0+x1)/2, yc = (y0+y1)/2, w = x1-x0, h = y1-y0;
  stick(box(w + 0.08, h + 0.08, 0.02, 0.01), blk, st, 0, xc, yc, s, 0.02, 0.004);
  for(let i=0;i<n;i++){
    const y = y0 + (i+0.5)*h/n;
    const m = stick(box(w, 0.035, 0.04, 0), ODd, st, 0, xc, y, s, 0.04, 0.004);
    m.rotation.x += -s*0.5;
  }
  stick(box(0.025, h + 0.08, 0.04, 0), ODd, st, 0, x0 - 0.04, yc, s, 0.04, 0.004);
  stick(box(0.025, h + 0.08, 0.04, 0), ODd, st, 0, x1 + 0.04, yc, s, 0.04, 0.004);
}
[-1,1].forEach(s => {
  louvres(FPY, 4.3, 4.8, 3.3, 3.72, s, 7);
  louvres(FPY, 5.0, 5.5, 3.3, 3.76, s, 7);
  // access panel outline + latches
  patch(sideFn(FPY,0,s), 3.85, 6.0, 3.2, 3.22, 8, 1, 0.01, seam, [0,0,s]);
  [3.95, 4.15, 5.7, 5.9].forEach(x => stick(box(0.05,0.03,0.02,0), steel, FPY, 0, x, 3.4, s, 0.025, 0.003));
  for(let x = 3.9; x < 6.0; x += 0.18) stick(box(0.026,0.026,0.012,0), seam, FPY, 0, x, 3.12, s, 0.012, 0.002);
  // formation light
  stick(box(0.4,0.05,0.02,0), fmL, FPY, 0, 4.9, 3.88, s, 0.02);
});
// oil-cooler air scoop on the front of the pylon
{
  add(box(0.36, 0.22, 0.6, 0.04), ODd, 6.0, 3.75, 0);
  add(box(0.04, 0.16, 0.5, 0.005), blk, 6.18, 3.75, 0);
  for(let i=0;i<4;i++) add(box(0.03, 0.16, 0.02, 0), ODd, 6.2, 3.75, -0.18 + i*0.12);
}

// =====================================================================
// AFT PYLON DETAIL: steps, grilles, panels, team bands
// =====================================================================
// maintenance steps up the leading edge
for(let i=0;i<7;i++){
  const x = -1.85 - i*0.4, S = interp(APY, x);
  add(box(0.12, 0.04, 0.28, 0.01), dkst, x, S.yt + 0.01, 0);
}
[-1,1].forEach(s => {
  const A = aSide(s);
  louvres(APY, -3.0, -3.45, 3.3, 3.85, s, 7);
  louvres(APY, -3.55, -4.05, 3.3, 3.95, s, 8);
  // big access doors (outline + latches + hinges)
  [[-4.6, -5.7], [-5.85, -7.0]].forEach(([x0,x1]) => {
    const xa = Math.max(x0,x1), xb = Math.min(x0,x1);
    patch(A, xb, xa, 4.22, 4.24, 6, 1, 0.01, seam, [0,0,s]);
    patch(A, xb, xa, 4.68, 4.7, 6, 1, 0.01, seam, [0,0,s]);
    patch(A, xb-0.01, xb+0.01, 4.22, 4.7, 1, 3, 0.01, seam, [0,0,s]);
    patch(A, xa-0.01, xa+0.01, 4.22, 4.7, 1, 3, 0.01, seam, [0,0,s]);
    [0.25, 0.5, 0.75].forEach(f => stick(box(0.06,0.03,0.025,0), steel, APY, 0, lerp(xb,xa,f), 4.26, s, 0.025, 0.003));
    [0.2, 0.8].forEach(f => stick(box(0.12,0.03,0.025,0), dkst, APY, 0, lerp(xb,xa,f), 4.66, s, 0.025, 0.003));
  });
  // team band on each side of the aft pylon
  patch(A, -7.55, -4.25, 4.34, 4.56, 12, 2, 0.016, teamS, [0,0,s]);
  // rivets along base and top
  for(let x = -7.6; x < -3.2; x += 0.2) stick(box(0.026,0.026,0.012,0), seam, APY, 0, x, 3.22, s, 0.012, 0.002);
  for(let x = -7.6; x < -4.6; x += 0.2) stick(box(0.026,0.026,0.012,0), seam, APY, 0, x, 4.78, s, 0.012, 0.002);
  // formation light strips (vertical on the pylon's rear)
  stick(box(0.05, 0.45, 0.02, 0), fmL, APY, 0, -7.6, 4.3, s, 0.02);
  // APU exhaust (right side) / heater exhaust (left)
  const ex = stick(box(0.24, 0.18, 0.08, 0.02), ODd, APY, 0, -7.2, 3.35, s, 0.08);
  add(cyl(0.06,0.07,0.12,10), sooty, -7.2, 3.35, ex.position.z + s*0.08).rotation.x = Math.PI/2;
});
// oil-cooler exhaust grille on top of the aft pylon
add(box(1.2, 0.04, 0.7, 0.02), blk, -7.6 + 0.5, 4.96, 0);
for(let i=0;i<9;i++) add(box(0.03, 0.05, 0.66, 0), ODd, -7.6 + 0.5 - 0.52 + i*0.13, 4.975, 0);
add(box(1.24, 0.06, 0.04, 0.005), ODd, -7.1, 4.975, 0.36); add(box(1.24, 0.06, 0.04, 0.005), ODd, -7.1, 4.975, -0.36);
// rear tail light + top antennas
add(box(0.1, 0.12, 0.12, 0.02), ODd, -8.02, 4.2, 0); add(new THREE.SphereGeometry(0.045, 8, 6), whtL, -8.07, 4.2, 0);
add(box(0.3, 0.03, 0.1, 0.01), dkst, -5.0, 4.965, 0.32);
{ const a = add(box(0.2, 0.28, 0.025, 0.005), blk, -5.04, 5.12, 0.32); a.rotation.z = 0.3; }
add(box(0.3, 0.03, 0.1, 0.01), dkst, -5.0, 4.965, -0.32);
{ const a = add(box(0.2, 0.28, 0.025, 0.005), blk, -5.04, 5.12, -0.32); a.rotation.z = 0.3; }

// =====================================================================
// ENGINES: two Honeywell T55 turboshafts on the aft pylon
// =====================================================================
const EY = 3.75, EZ = 1.45, EX0 = -4.3, EL = 3.4;
const nacPts = [[0.001,0],[0.3,0],[0.355,0.04],[0.395,0.22],[0.42,0.6],[0.42,2.3],[0.395,2.95],[0.34,3.3],[0.31,3.4],[0.001,3.4]].map(p => new THREE.Vector2(p[0], p[1]));
[-1,1].forEach(s => {
  const z = s*EZ;
  const ng = new THREE.LatheGeometry(nacPts, 24); ng.rotateZ(Math.PI/2);
  add(ng, OD, EX0, EY, z).name = 'engine';
  // intake lip, screen dome with ribs, bullet
  const lip = add(new THREE.TorusGeometry(0.315, 0.045, 8, 24), steel, EX0 + 0.01, EY, z); lip.rotation.y = Math.PI/2;
  const dome = new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI*2, 0, Math.PI/2); dome.rotateZ(-Math.PI/2); dome.scale(0.45, 1, 1);
  add(dome, M(0x3a3d38, {roughness:0.8, flatShading:false}), EX0 + 0.01, EY, z);
  [0.25, 0.18, 0.1].forEach((rr, i) => { const t = add(new THREE.TorusGeometry(rr, 0.01, 4, 20), dkst, EX0 + 0.02 + (0.3 - rr)*0.0 + Math.sqrt(Math.max(0, 0.09 - rr*rr))*0.45, EY, z); t.rotation.y = Math.PI/2; });
  for(let i=0;i<4;i++){ const b = add(box(0.02, 0.6, 0.015, 0), dkst, EX0 + 0.1, EY, z); b.rotation.x = i*Math.PI/4; }
  const bul = add(cyl(0.001, 0.07, 0.12, 10), dkst, EX0 + 0.12, EY, z); bul.rotation.z = -Math.PI/2;
  // cowling bands and latches
  [-4.95, -5.6, -6.25, -6.9].forEach(x => cylX(0.427, 0.04, seam, x, EY, z, 24));
  // team ring around the nacelle
  cylX(0.428, 0.18, teamS, -5.3, EY, z, 24);
  [-1, 0, 1].forEach(k => {
    const a = k*0.7 + (s > 0 ? 0 : Math.PI);
    for(let x = -4.75; x > -7.4; x -= 0.65){
      const ly = EY + Math.sin(a + Math.PI/2*0)*0, lz = 0;
      const ca = Math.cos(a), sa = Math.sin(a);
      const l = add(box(0.1, 0.025, 0.04, 0), steel, x - 0.3, EY + sa*0.425, z + ca*0.425*s*s);
      l.rotation.x = -a;
    }
  });
  // exhaust: short jetpipe angled outboard
  const eg = group(EX0 - EL + 0.02, EY, z); eg.rotation.y = s*0.12;
  const pipe = add(cyl(0.29, 0.27, 0.6, 18), exh, -0.28, 0, 0, eg); pipe.rotation.z = Math.PI/2;
  const lipE = add(new THREE.TorusGeometry(0.29, 0.025, 6, 18), dkst, -0.58, 0, 0, eg); lipE.rotation.y = Math.PI/2;
  const inner = add(cyl(0.24, 0.24, 0.05, 16), sooty, -0.56, 0, 0, eg); inner.rotation.z = Math.PI/2;
  const cone = add(cyl(0.02, 0.12, 0.25, 12), dkst, -0.5, 0, 0, eg); cone.rotation.z = Math.PI/2;
  // mounts and fairing to the pylon
  add(box(2.6, 0.22, 0.34, 0.05), ODd, -5.9, EY, s*1.0);
  rod([-4.75, EY + 0.32, s*0.88], [-4.75, EY + 0.3, s*1.2], 0.04, dkst);
  rod([-7.0, EY + 0.32, s*0.88], [-7.0, EY + 0.3, s*1.2], 0.04, dkst);
  // engine drive-shaft fairing into the combining gearbox
  const df = add(cyl(0.12, 0.16, 0.55, 12), ODd, -4.45, EY - 0.05, s*1.12); df.rotation.z = Math.PI/2; df.rotation.y = s*0.6;
  // drains
  rod([-6.0, EY - 0.41, z], [-6.05, EY - 0.55, z], 0.014, dkst, 5);
  rod([-6.6, EY - 0.41, z], [-6.65, EY - 0.55, z], 0.014, dkst, 5);
});

// =====================================================================
// ROTORS: three-blade heads on the forward and aft pylons
// =====================================================================
function rotor(cx, yBase, yHub, a0, LE, droop){
  const R = 9.15;
  add(cyl(0.3, 0.42, 0.12, 16), ODd, cx, yBase + 0.02, 0);                 // mast fairing base
  add(cyl(0.16, 0.16, yHub - yBase + 0.1, 14), steel, cx, (yHub + yBase)/2, 0);   // mast
  const ySw = yBase + 0.18;
  add(cyl(0.36, 0.36, 0.07, 18), dkst, cx, ySw, 0);                        // stationary swashplate
  const rs = add(new THREE.TorusGeometry(0.5, 0.045, 6, 24), steel, cx, ySw + 0.07, 0); rs.rotation.x = Math.PI/2;   // rotating ring
  add(cyl(0.48, 0.48, 0.03, 20), dkst, cx, ySw + 0.07, 0);
  for(let i=0;i<3;i++){ const a = i*Math.PI*2/3 + 0.5; rod([cx + Math.cos(a)*0.3, yBase - 0.02, Math.sin(a)*0.3], [cx + Math.cos(a)*0.3, ySw - 0.02, Math.sin(a)*0.3], 0.04, chrome); }
  // scissor links
  beam([cx + 0.2, ySw + 0.1, 0.05], [cx + 0.17, yHub - 0.2, 0.05], 0.04, 0.04, dkst);
  beam([cx - 0.2, ySw - 0.02, -0.05], [cx - 0.17, ySw + 0.25, -0.05], 0.04, 0.04, dkst);
  add(cyl(0.34, 0.34, 0.28, 16), steel, cx, yHub, 0);                      // hub
  for(let k=0;k<12;k++){ const q = k*Math.PI/6; add(cyl(0.025,0.025,0.05,6), dkst, cx + Math.cos(q)*0.29, yHub + 0.15, Math.sin(q)*0.29); }
  for(let k=0;k<8;k++){ const q = k*Math.PI/4; add(cyl(0.02,0.02,0.04,6), dkst, cx + Math.cos(q)*0.3, yBase + 0.09, Math.sin(q)*0.3); }
  const dm = add(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI*2, 0, Math.PI/2), dkst, cx, yHub + 0.13, 0); dm.scale.y = 0.4;
  add(cyl(0.05, 0.05, 0.06, 8), steel, cx, yHub + 0.26, 0);
  for(let b=0;b<3;b++){
    const a = a0 + b*Math.PI*2/3;
    const g = group(cx, yHub, 0); g.rotation.y = -a;
    add(box(0.55, 0.16, 0.26, 0.03), steel, 0.45, 0, 0, g);                 // hub arm
    cylZ(0.07, 0.36, dkst, 0.66, 0, 0, 10, g);                               // flap hinge
    add(cyl(0.085, 0.085, 0.3, 10), dkst, 0.82, 0, 0, g);                   // lag hinge
    cylX(0.13, 0.85, steel, 1.32, 0, 0, 14, g);                              // pitch housing
    cylX(0.145, 0.06, dkst, 0.95, 0, 0, 14, g);
    cylX(0.145, 0.06, dkst, 1.7, 0, 0, 14, g);
    for(let k=0;k<6;k++){ const q = k*Math.PI/3; add(box(0.05,0.035,0.035,0), steel, 1.7, Math.sin(q)*0.15, Math.cos(q)*0.15, g); add(box(0.05,0.035,0.035,0), steel, 0.95, Math.sin(q)*0.15, Math.cos(q)*0.15, g); }
    add(box(0.12, 0.06, 0.3, 0.01), dkst, 0.98, -0.06, LE*0.16, g);         // pitch horn
    add(box(0.42, 0.05, 0.06, 0.01), dkst, 0.8, -0.09, LE*0.28, g);
    add(cyl(0.025, 0.025, yHub - 0.09 - (ySw + 0.1) + 0.02, 6), chrome, 0.6, (ySw + 0.1 - yHub - 0.09)/2 - 0.0 + 0.0, LE*0.28, g).position.y = ((ySw + 0.07) + (yHub - 0.09))/2 - yHub;   // pitch link
    cylX(0.055, 0.6, dkst, 0.68, 0, -LE*0.2, 10, g);                         // lag damper body
    cylX(0.025, 0.4, chrome, 1.12, 0, -LE*0.2, 8, g);                         // damper rod
    add(box(0.08, 0.08, 0.12, 0.01), dkst, 1.32, 0, -LE*0.17, g);
    // blade grip and root cuff
    add(box(0.5, 0.2, 0.36, 0.04), steel, 1.95, 0, 0, g);
    add(box(0.5, 0.14, 0.62, 0.04), bladeM, 2.35, -0.005, -LE*0.05, g);
    // blade, segmented so it follows the static droop
    const yOf = x => -droop*Math.pow(Math.max(0, x - 2.2)/(R - 2.2), 2);
    const n = 14, xs0 = 2.3;
    for(let i=0;i<n;i++){
      const xa = xs0 + (R - 0.2 - xs0)*i/n, xb = xs0 + (R - 0.2 - xs0)*(i+1)/n, xm = (xa+xb)/2;
      const sl = Math.atan2(yOf(xb) - yOf(xa), xb - xa), th = 0.1 - 0.035*i/n;
      const sgm = add(box(xb - xa + 0.03, th, 0.81, 0.012), bladeM, xm, yOf(xm), 0, g); sgm.rotation.z = sl;
      const le = add(box(xb - xa + 0.02, th*0.8, 0.07, 0.008), leM, xm, yOf(xm), LE*0.385, g); le.rotation.z = sl;
      const te = add(box(xb - xa - 0.04, th*0.5, 0.06, 0.004), sooty, xm, yOf(xm), -LE*0.39, g); te.rotation.z = sl;
    }
    const xt = R - 0.1, tp = add(box(0.24, 0.07, 0.81, 0.015), tipM, xt, yOf(xt), 0, g); tp.rotation.z = Math.atan2(yOf(R) - yOf(R - 0.3), 0.3);
    const xtab = 6.6, tb = add(box(0.6, 0.015, 0.14, 0), bladeM, xtab, yOf(xtab), -LE*0.44, g); tb.rotation.z = Math.atan2(yOf(xtab + 0.1) - yOf(xtab), 0.1);
  }
}
rotor(5.55, 4.13, 4.6, 0, 1, 0.32);
rotor(-6.4, 4.95, 5.42, Math.PI, -1, 0.28);

// =====================================================================
// FINE DETAIL: fastener rows, panel lines, cockpit interior
// =====================================================================
const rv = (st, zO, x, y, s, c=seam) => stick(box(0.026,0.026,0.012,0), c, st, zO, x, y, s, 0.012, 0.002);
[-1,1].forEach(s => {
  // cabin: rivet rows along the seams and round the windows
  for(let x = -4.5; x < 5.4; x += 0.2){ if(s > 0 && x > 4.0 && x < 5.0) continue; rv(FUS, 0, x, 1.86, s); rv(FUS, 0, x, 2.9, s); }
  winXs.forEach(x => { for(let k=0;k<10;k++){ const q = k/10*Math.PI*2; rv(FUS, 0, x + Math.cos(q)*0.3, 2.12 + Math.sin(q)*0.3, s); } });
  // lower fuselage rows below the sponsons (fore and aft of the pods)
  for(let x = -4.6; x < 5.6; x += 0.2){ if(x > -3.15 && x < 3.1) continue; rv(FUS, 0, x, 1.2, s); }
  // nose panel lines and fasteners
  patch(fSide(s), 5.3, 7.0, 1.3, 1.32, 6, 1, 0.01, seam, [0,0,s]);
  for(let x = 5.5; x < 6.9; x += 0.16) rv(FUS, 0, x, 1.38, s);
  for(let y = 1.1; y < 2.9; y += 0.14) rv(FUS, 0, 5.36, y, s);
  // sponson centre seam rivets
  for(let x = -2.45; x < 2.4; x += 0.2) rv(SPO, s*SPZ, x, 1.26, s);
  // drive-shaft tunnel fastener rows
  for(let x = -2.1; x < 3.3; x += 0.2){ rv(TUN, 0, x, 3.2, s); rv(TUN, 0, x, 3.44, s); }
  // aft pylon: vertical panel seams with fasteners
  [-4.45, -5.78, -7.12].forEach(x => {
    patch(aSide(s), x-0.012, x+0.012, 3.3, 4.85, 1, 5, 0.01, seam, [0,0,s]);
    for(let y = 3.35; y < 4.85; y += 0.13){ if(y > 4.3 && y < 4.6) continue; rv(APY, 0, x + 0.04, y, s); }
  });
  for(let x = -7.5; x < -4.5; x += 0.2) rv(APY, 0, x, 4.12, s);
  // forward pylon fasteners
  for(let x = 3.9; x < 6.0; x += 0.18) rv(FPY, 0, x, 3.85, s);
  for(let x = 4.2; x < 5.9; x += 0.18) rv(FPY, 0, x, 4.0, s);
  // belly fastener rows
  for(let x = -4.4; x < 5.6; x += 0.25) add(box(0.03, 0.012, 0.03, 0), seam, x, 0.545, s*0.7);
});
// aft pylon leading-edge fastener rows
for(let x = -1.9; x > -4.6; x -= 0.18){ const S = interp(APY, x); [-0.25, 0.25].forEach(z => add(box(0.03, 0.012, 0.03, 0), seam, x, S.yt + 0.002, z)); }
// engine nacelles: extra latch rows and cowl hinge strip
[-1,1].forEach(s => {
  const z = s*EZ;
  [-1.8, 1.8, 2.4].forEach(a0 => {
    const a = s > 0 ? a0 : Math.PI - a0;
    for(let x = -4.8; x > -7.4; x -= 0.32){
      const l = add(box(0.08, 0.022, 0.035, 0), steel, x, EY + Math.sin(a)*0.424, z + Math.cos(a)*0.424);
      l.rotation.x = -(a - Math.PI/2);
    }
  });
  add(box(2.5, 0.03, 0.03, 0), dkst, -5.95, EY + 0.42, z);
});

}});
