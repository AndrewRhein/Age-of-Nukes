// Panavia Tornado IDS — swing-wing interdictor/strike aircraft (Germany · UK · Italy)
// Units metres. +X nose, +Y up, +Z starboard. Stations "s" are measured aft from the pitot tip.
registerVehicle({ id:'tornado-ids', name:'Panavia Tornado IDS', nation:'Germany · UK · Italy', role:'Swing-wing interdictor strike aircraft', build(K){
const {THREE, add, box, cyl, group, paint, M, mats} = K;
const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const X = s => 8.36 - s;                  // station -> x
const SM = {flatShading:false};
// ---------- materials (RAF/Luftwaffe-style dark grey) ----------
const grey   = paint(0x5d6365, SM);
const greyD  = paint(0x53595b, SM);
const greyL  = paint(0x6a7072, SM);
const greyF  = paint(0x5d6365);            // flat-shaded grey for small blocks
const radome = paint(0x5c6163, SM);
const lineM  = M(0x41474a, {roughness:0.85});
const dark   = mats.dark, steel = mats.steel, rubber = mats.rubber, team = mats.team;
const hot    = M(0x4b4640, {roughness:0.55, metalness:0.35});
const hotD   = M(0x2b2824, {roughness:0.7});
const metal  = M(0x8d8f8b, {roughness:0.45, metalness:0.4});
const glass  = M(0x1c3d50, {roughness:0.18, metalness:0.15, flatShading:false});
const store  = paint(0x6e7375, SM);
const storeD = paint(0x5d6264, SM);
const white  = M(0xd9d8d2);
const yellow = M(0xc8a12a);
const redL   = M(0xc0281e, {emissive:0x400a06});
const greenL = M(0x2aa84a, {emissive:0x08300f});
const lamp   = mats.lamp;
const gearM  = M(0xb9bbb6, {roughness:0.6});   // light grey gear legs/wells
const wellM  = M(0x8e918c, {roughness:0.8});
const tyreM  = M(0x1b1b1b, {roughness:0.95, flatShading:false});

// ---------- generic helpers ----------
function pchip(xs, ys){
  const n = xs.length, d = [], m = new Array(n);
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
// closed loft through rings of points (each ring a closed polygon, same count); smooth sides, flat caps
function loftGeo(rings, capA = true, capB = true){
  const N = rings[0].length, R = rings.length, pos = [], idx = [];
  rings.forEach(r => r.forEach(p => pos.push(p.x, p.y, p.z)));
  for(let i=0;i<R-1;i++) for(let j=0;j<N;j++){
    const a = i*N+j, b = i*N+(j+1)%N, c = (i+1)*N+(j+1)%N, d = (i+1)*N+j;
    idx.push(a,b,c, a,c,d);
  }
  const cap = (ri, rev) => {
    const r = rings[ri], base = pos.length/3, c = V3(0,0,0);
    r.forEach(p => c.add(p)); c.multiplyScalar(1/N);
    pos.push(c.x,c.y,c.z); r.forEach(p => pos.push(p.x,p.y,p.z));
    for(let j=0;j<N;j++){ const a = base+1+j, b = base+1+(j+1)%N; rev ? idx.push(base, b, a) : idx.push(base, a, b); }
  };
  if(capA) cap(0, true);
  if(capB) cap(R-1, false);
  // make the whole thing face outward (signed volume)
  let vol = 0;
  for(let k=0;k<idx.length;k+=3){
    const A = idx[k]*3, B = idx[k+1]*3, C = idx[k+2]*3;
    vol += pos[A]*(pos[B+1]*pos[C+2]-pos[B+2]*pos[C+1]) - pos[A+1]*(pos[B]*pos[C+2]-pos[B+2]*pos[C]) + pos[A+2]*(pos[B]*pos[C+1]-pos[B+1]*pos[C]);
  }
  if(vol < 0) for(let k=0;k<idx.length;k+=3){ const t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.5 + pos[i+2]*0.3, pos[i+1]*0.5 + pos[i+2]*0.3);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// orient a mesh with local x along t, local y along n
function orient(m, t, n){
  const tt = t.clone().normalize(), nn = n.clone().sub(tt.clone().multiplyScalar(n.dot(tt))).normalize();
  const b = new THREE.Vector3().crossVectors(tt, nn);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tt, nn, b));
  return m;
}
// a box laid between two points, its "up" along n, raised by off along n
function seg(Pa, Pb, n, wid, hgt, mat, off = 0){
  const d = Pb.clone().sub(Pa), L = d.length();
  const m = add(new THREE.BoxGeometry(L, hgt, wid), mat);
  orient(m, d, n);
  const nn = n.clone().sub(d.clone().normalize().multiplyScalar(n.dot(d.clone().normalize()))).normalize();
  m.position.copy(Pa).add(Pb).multiplyScalar(0.5).addScaledVector(nn, off);
  return m;
}
// a small block centred at p, oriented (t along local x, n along local y)
function blk(geo, mat, p, t, n, off = 0){
  const m = add(geo, mat); orient(m, t, n);
  const tt = t.clone().normalize(), nn = n.clone().sub(tt.clone().multiplyScalar(n.dot(tt))).normalize();
  m.position.copy(p).addScaledVector(nn, off); return m;
}
const geoCache = {};
const BX = (w,h,d) => { const k = 'b'+w+'_'+h+'_'+d; return geoCache[k] || (geoCache[k] = new THREE.BoxGeometry(w,h,d)); };
const CY = (rt,rb,h,s=10) => { const k = 'c'+rt+'_'+rb+'_'+h+'_'+s; return geoCache[k] || (geoCache[k] = new THREE.CylinderGeometry(rt,rb,h,s)); };

// ---------- fuselage section table: s, half-width, top, bottom, y of max width, upper/lower squareness ----------
const FT = [
  [0.35, 0.035,2.02,1.96,1.99, 2.0,2.0],
  [0.55, 0.15, 2.13,1.85,1.99, 2.0,2.0],
  [1.00, 0.31, 2.28,1.69,1.99, 2.0,2.0],
  [1.60, 0.43, 2.41,1.55,1.98, 2.0,2.1],
  [2.30, 0.51, 2.51,1.44,1.98, 2.1,2.2],
  [2.95, 0.57, 2.59,1.35,1.99, 2.2,2.4],
  [3.60, 0.61, 2.64,1.28,2.02, 2.4,2.6],
  [4.60, 0.64, 2.68,1.22,2.05, 2.5,2.8],
  [5.50, 0.67, 2.75,1.17,2.08, 2.6,3.0],
  [6.30, 0.72, 3.03,1.12,2.10, 2.4,3.2],
  [7.20, 0.92, 3.07,1.08,2.05, 2.6,3.5],
  [8.40, 1.22, 2.98,1.05,1.95, 3.2,4.0],
  [10.0, 1.24, 2.92,1.05,1.95, 3.4,4.0],
  [12.0, 1.18, 2.86,1.08,1.95, 3.4,4.0],
  [14.0, 1.12, 2.78,1.13,1.95, 3.2,3.8],
  [15.4, 1.06, 2.70,1.20,1.95, 3.0,3.5],
  [16.25,1.00, 2.60,1.30,1.95, 2.8,3.2],
];
const FS = FT.map(r => r[0]);
const fI = [1,2,3,4,5,6].map(k => pchip(FS, FT.map(r => r[k])));
const sec = s => ({w:fI[0](s), yt:fI[1](s), yb:fI[2](s), ym:fI[3](s), pu:fI[4](s), pl:fI[5](s)});
function sePt(S, th){            // superellipse point (y, z) of a section
  const c = Math.cos(th), sn = Math.sin(th), up = sn >= 0, p = up ? S.pu : S.pl;
  const z = S.w*Math.sign(c)*Math.pow(Math.abs(c), 2/p);
  const y = up ? S.ym + (S.yt-S.ym)*Math.pow(sn, 2/p) : S.ym - (S.ym-S.yb)*Math.pow(-sn, 2/p);
  return [y, z];
}
// a lofted surface we can place details on
function surf(secFn, xFn){
  const pt = (s, th, side = 1) => { const S = secFn(s), [y, z] = sePt(S, th); return V3(xFn(s), y, z*side); };
  const frame = (s, th, side = 1) => {
    const p = pt(s, th, side), e = 1e-3;
    const ds = pt(s+e, th, side).sub(pt(s-e, th, side)), dt = pt(s, th+e, side).sub(pt(s, th-e, side));
    const n = new THREE.Vector3().crossVectors(ds, dt).normalize();
    const S = secFn(s); if(n.dot(p.clone().sub(V3(xFn(s), S.ym, 0))) < 0) n.negate();
    return {p, n, ts: ds.normalize(), tt: dt.normalize()};
  };
  return {pt, frame};
}
const FUS = surf(sec, X);
function loftSurf(secFn, xFn, s0, s1, step, nth = 40, th0 = 0, th1 = Math.PI*2, closed = true){
  const rings = [];
  for(let s = s0; s <= s1 + 1e-6; s += step){
    const S = secFn(Math.min(s, s1)), r = [];
    for(let j=0;j<nth;j++){ const th = th0 + (th1-th0)*j/(closed ? nth : nth-1); const [y, z] = sePt(S, th); r.push(V3(xFn(Math.min(s, s1)), y, z)); }
    rings.push(r);
  }
  return loftGeo(rings);
}
// ======================= FUSELAGE =======================
const fus = add(loftSurf(sec, X, 0.35, 16.25, 0.125, 44), grey); fus.name = 'fuselage';
// radome (slightly different shade), overlapping the nose
{
  const rs = s => { const S = sec(s); return {...S, w:S.w+0.006, yt:S.yt+0.006, yb:S.yb-0.006}; };
  add(loftSurf(rs, X, 0.36, 2.45, 0.09, 40), radome).name = 'radome';
  // radome joint ring
  const S = sec(2.45); const r = add(new THREE.TorusGeometry(1, 0.012, 4, 40), lineM, X(2.45), S.ym, 0);
  r.rotation.y = Math.PI/2; r.scale.set(S.w+0.004, (S.yt-S.yb)/2+0.004, 1); r.position.y = (S.yt+S.yb)/2;
}
// pitot boom
add(CY(0.035, 0.05, 0.32, 10), metal, X(0.2), 1.99, 0).rotation.z = Math.PI/2;
add(CY(0.012, 0.022, 0.2, 8), metal, X(0.1), 1.99, 0).rotation.z = Math.PI/2;
add(CY(0.04, 0.04, 0.05, 10), dark, X(0.37), 1.99, 0).rotation.z = Math.PI/2;

// ---------- canopy (glass) and rear canopy fairing ----------
const CT = [[3.05,0.40,2.60],[3.5,0.47,2.95],[4.0,0.50,3.20],[4.6,0.52,3.31],[5.4,0.53,3.37],[6.0,0.52,3.35],[6.55,0.48,3.24]];
const cW = pchip(CT.map(r=>r[0]), CT.map(r=>r[1])), cY = pchip(CT.map(r=>r[0]), CT.map(r=>r[2]));
const canSec = s => ({w:cW(s), yt:cY(s), yb:2.4, ym:2.5, pu:2.3, pl:2.3});
add(loftSurf(canSec, X, 3.05, 6.55, 0.1, 30, 0, Math.PI, false), glass).name = 'canopy';
const CAN = surf(canSec, X);
const RF = [[6.35,0.50,3.27],[6.9,0.46,3.19],[7.5,0.33,3.11],[8.1,0.14,3.06]];
const rW = pchip(RF.map(r=>r[0]), RF.map(r=>r[1])), rY = pchip(RF.map(r=>r[0]), RF.map(r=>r[2]));
const rfSec = s => ({w:rW(s), yt:rY(s), yb:2.6, ym:2.7, pu:2.4, pl:2.4});
add(loftSurf(rfSec, X, 6.35, 8.1, 0.1, 28, 0, Math.PI, false), grey).name = 'canopy fairing';

// ======================= INTAKES =======================
const lipS = y => 5.45 + (2.42 - y)/(2.42 - 1.22)*0.7;     // raked lip
function intakeRing(d, side){
  // rounded rectangle (inner z, outer z, bottom y, top y) at depth d behind the raked lip
  const T = [[0,0.81,1.43,1.22,2.42],[1.6,0.81,1.43,1.20,2.44],[2.6,0.80,1.39,1.15,2.47],[3.7,0.76,1.20,1.12,2.5]];
  let a = T[0], b = T[1]; for(let i=0;i<T.length-1;i++) if(d >= T[i][0]) { a = T[i]; b = T[i+1]; }
  const f = Math.min(1, Math.max(0, (d-a[0])/(b[0]-a[0]))), L = k => a[k] + (b[k]-a[k])*f;
  const zi = L(1), zo = L(2), yb = L(3), yt = L(4), r = 0.07, pts = [];
  const corner = (cz, cy, a0) => { for(let k=0;k<=3;k++){ const ang = a0 + k/3*Math.PI/2; pts.push([cz + r*Math.cos(ang), cy + r*Math.sin(ang)]); } };
  corner(zo-r, yt-r, 0); corner(zi+r, yt-r, Math.PI/2); corner(zi+r, yb+r, Math.PI); corner(zo-r, yb+r, Math.PI*1.5);
  return pts.map(([z, y]) => V3(X(lipS(Math.min(2.42, Math.max(1.22, y))) + d), y, z*side));
}
const intakes = [];
for(const side of [1,-1]){
  const rings = []; for(let d = 0; d <= 3.7001; d += 0.37) rings.push(intakeRing(d, side));
  const m = add(loftGeo(rings), grey); m.name = 'intake'; intakes.push(m);
  // dark mouth on the raked lip, inset by the lip thickness
  const ang = Math.atan2(0.7, 1.2);           // lip rake from vertical
  const mouth = add(BX(0.02, 1.08, 0.5), dark, (X(5.45)+X(6.15))/2 + 0.004, 1.82, 1.12*side);
  mouth.rotation.z = -ang;
  // lip rim (light metal leading edge)
  const rimTop = add(BX(0.05, 0.035, 0.62), greyL, X(5.45)+0.01, 2.40, 1.12*side);
  const rimBot = add(BX(0.05, 0.035, 0.62), greyL, X(6.15)+0.01, 1.24, 1.12*side);
  for(const z of [0.83, 1.41]){
    const rs = add(BX(0.035, 1.39, 0.035), greyL, (X(5.45)+X(6.15))/2 + 0.01, 1.82, z*side); rs.rotation.z = -ang;
  }
  // splitter plate standing off the fuselage, with diverter brackets
  const sp = add(new THREE.ExtrudeGeometry(new THREE.Shape([
    new THREE.Vector2(X(5.25), 2.43), new THREE.Vector2(X(6.6), 2.45), new THREE.Vector2(X(7.2), 2.2),
    new THREE.Vector2(X(7.2), 1.25), new THREE.Vector2(X(6.6), 1.17), new THREE.Vector2(X(6.0), 1.17)]),
    {depth:0.03, bevelEnabled:false}), greyL, 0, 0, side > 0 ? 0.73 : -0.76);
  for(const [s, y] of [[5.7,2.2],[5.9,1.6],[6.4,2.2],[6.5,1.4],[6.9,1.9]]){
    const S = sec(s), [, zf] = sePt(S, Math.asin(Math.max(-1, Math.min(1, (y-S.ym)/(S.yt-S.ym))))*0.95);
    const w = 0.83 - Math.min(zf, 0.8) + 0.02;
    add(BX(0.18, 0.05, w), greyD, X(s), y, side*(0.83 - w/2 + 0.01));
  }
}

// ======================= WINGS =======================
function foil(c){ c = Math.max(0, Math.min(1, c)); return 5*(0.2969*Math.sqrt(c) - 0.126*c - 0.3516*c*c + 0.2843*c*c*c - 0.1015*c*c*c*c); }
function wingDef(rootLE, rootCh, rootTh, tipLE, tipCh, tipTh, tn = V3(0,1,0), cdir = V3(-1,0,0)){
  return {r:{le:rootLE, ch:rootCh, th:rootTh}, t:{le:tipLE, ch:tipCh, th:tipTh}, tn:tn.normalize(), cdir:cdir.normalize()};
}
function wpt(W, u, c, sd, thMul = 1){
  const le = W.r.le.clone().lerp(W.t.le, u), ch = W.r.ch + (W.t.ch-W.r.ch)*u, th = (W.r.th + (W.t.th-W.r.th)*u)*thMul;
  return le.addScaledVector(W.cdir, c*ch).addScaledVector(W.tn, sd*th*foil(c));
}
function wspan(W){ return W.t.le.clone().sub(W.r.le).normalize(); }
function slice(W, u0, u1, c0, c1, mat, thMul = 1, n = 9){
  const ring = u => {
    const cs = []; for(let i=0;i<n;i++) cs.push(c0 + (c1-c0)*(1-Math.cos(Math.PI*i/(n-1)))/2);
    const up = cs.map(c => wpt(W, u, c, 1, thMul)), lo = cs.map(c => wpt(W, u, c, -1, thMul));
    const r = [...up, up[n-1].clone(), lo[n-1].clone(), ...lo.slice().reverse()];
    if(c0 > 0) r.push(lo[0].clone(), up[0].clone()); else r.pop();
    return r;
  };
  return add(loftGeo([ring(u0), ring(u1)]), mat);
}
const WINGS = {}, GLOVES = {}, TAILS = {};
for(const side of [1,-1]){
  // fixed glove: 60° leading edge from the intake top to the pivot
  const G = wingDef(V3(X(5.95), 2.55, 0.55*side), 5.65, 0.34, V3(X(8.3), 2.56, 2.17*side), 2.75, 0.25);
  GLOVES[side] = G;
  slice(G, 0, 1, 0, 1, grey, 1, 11).name = 'glove';
  // outer wing at 25° sweep, emerging from the glove
  const W = wingDef(V3(X(8.22), 2.56, 2.0*side), 2.7, 0.21, V3(X(10.56), 2.56, 6.93*side), 1.05, 0.075);
  WINGS[side] = W;
  slice(W, 0, 1, 0.12, 0.745, grey).name = 'wing';
  // leading-edge slats (4) and double-slotted flaps (4)
  const sl = [[0.05,0.3],[0.305,0.55],[0.555,0.78],[0.785,0.985]];
  sl.forEach(([a,b]) => slice(W, a, b, 0, 0.115, greyL, 1, 7));
  slice(W, 0, 0.05, 0, 0.115, grey, 1, 7); slice(W, 0.985, 1, 0, 0.115, grey, 1, 7);
  const fl = [[0.05,0.3],[0.305,0.52],[0.525,0.74],[0.745,0.93]];
  fl.forEach(([a,b]) => { slice(W, a, b, 0.752, 0.86, greyD, 1, 5); slice(W, a, b, 0.866, 1, greyD, 1, 5); });
  slice(W, 0, 0.05, 0.752, 1, grey, 1, 6); slice(W, 0.93, 1, 0.752, 1, grey, 1, 6);
  // tailerons (all-moving, slight anhedral)
  const an = -0.05;
  const T = wingDef(V3(X(13.35), 1.86, 0.9*side), 3.1, 0.22, V3(X(15.7), 1.86 + 2.5*Math.tan(an), 3.4*side), 0.95, 0.06, V3(0, 1, -Math.tan(an)*side));
  TAILS[side] = T;
  slice(T, 0, 1, 0, 1, grey, 1, 11).name = 'taileron';
}
// fin and rudder
const FIN = wingDef(V3(X(11.75), 2.5, 0), 4.5, 0.36, V3(X(14.8), 5.8, 0), 1.42, 0.15, V3(0,0,1));
slice(FIN, 0, 1, 0, 0.775, grey, 1, 11).name = 'fin';
slice(FIN, 0.17, 0.86, 0.782, 1, greyD, 1, 6).name = 'rudder';
slice(FIN, 0, 0.165, 0.782, 1, grey, 1, 6); slice(FIN, 0.865, 1, 0.782, 1, grey, 1, 6);
// dorsal fillet running into the fin
{
  const sh = new THREE.Shape([V3(X(9.2),2.88), V3(X(11.3),3.04), V3(X(12.5),3.3), V3(X(12.5),2.7), V3(X(9.2),2.7)].map(v => new THREE.Vector2(v.x, v.y)));
  const g = new THREE.ExtrudeGeometry(sh, {depth:0.22, bevelEnabled:true, bevelThickness:0.05, bevelSize:0.05, bevelSegments:2});
  g.translate(0, 0, -0.11); add(g, grey).name = 'dorsal fillet';
}

// ======================= REAR END: nozzles + thrust reversers =======================
for(const side of [1,-1]){
  const z = 0.5*side, y = 1.93;
  const inner = add(CY(0.37, 0.37, 0.5, 20), hotD, X(16.3), y, z); inner.rotation.z = Math.PI/2;
  const cone = add(new THREE.ConeGeometry(0.16, 0.25, 12), hot, X(16.52)+0.1, y, z); cone.rotation.z = -Math.PI/2;
  const np = 18;
  for(let k=0;k<np;k++){
    const a = k/np*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a);
    const p = add(BX(0.52, 0.03, 0.128), hot, X(16.46), y + 0.4*sa, z + 0.4*ca);
    p.rotation.set(Math.PI/2 - a, 0, 0); p.rotateZ(0.09);
  }
  const ring = add(new THREE.TorusGeometry(0.39, 0.03, 6, 24), hot, X(16.7), y, z); ring.rotation.y = Math.PI/2;
  // thrust-reverser bucket (upper half shell) and its lower eyelid
  for(const up of [1,-1]){
    const sh = new THREE.Shape(); const R0 = 0.425, R1 = 0.49, a0 = up > 0 ? 0.12 : Math.PI + 0.12, a1 = a0 + Math.PI - 0.24;
    sh.absarc(0, 0, R1, a0, a1, false); sh.absarc(0, 0, R0, a1, a0, true);
    const g = new THREE.ExtrudeGeometry(sh, {depth:0.5, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:1, curveSegments:16});
    const b = add(g, greyD, X(16.38), y, z); b.rotation.y = Math.PI/2; b.name = 'reverser';
  }
}

// ======================= LANDING GEAR =======================
function tyreGeo(R, W){
  const pts = [[R*0.56,-W/2],[R*0.84,-W/2],[R*0.95,-W*0.42],[R,-W*0.24],[R,W*0.24],[R*0.95,W*0.42],[R*0.84,W/2],[R*0.56,W/2]];
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 28);
  g.rotateX(Math.PI/2); return g;
}
function wheel(x, y, z, R, W, side){
  add(tyreGeo(R, W), tyreM, x, y, z).name = 'tyre';
  const hub = add(CY(R*0.58, R*0.58, W*0.9, 18), gearM, x, y, z); hub.rotation.x = Math.PI/2;
  const cap = add(CY(R*0.3, R*0.34, W*0.1, 14), metal, x, y, z + side*W*0.48); cap.rotation.x = Math.PI/2;
  const nb = 8; for(let k=0;k<nb;k++){ const a = k/nb*Math.PI*2; const b = add(CY(0.016,0.016,0.03,6), steel, x + Math.cos(a)*R*0.42, y + Math.sin(a)*R*0.42, z + side*W*0.47); b.rotation.x = Math.PI/2; }
}
// main gear (track 3.1 m, wheelbase 6.2 m)
for(const side of [1,-1]){
  const R = 0.39, Wd = 0.28, s = 10.2, zw = 1.55*side;
  wheel(X(s), R, zw, R, Wd, side);
  const axle = add(CY(0.06,0.06,0.3,10), gearM, X(s), R, (1.55-0.2)*side); axle.rotation.x = Math.PI/2;
  // oleo leg, canted out, from trunnion to axle
  const top = V3(X(s+0.1), 1.25, 1.12*side), bot = V3(X(s), R+0.02, 1.36*side);
  const leg = add(CY(0.075, 0.075, top.distanceTo(bot), 12), gearM); leg.position.copy(top).add(bot).multiplyScalar(0.5);
  leg.quaternion.setFromUnitVectors(V3(0,1,0), top.clone().sub(bot).normalize());
  const oleo = add(CY(0.055,0.055,0.35,10), metal); oleo.position.copy(bot).lerp(top, 0.25); oleo.quaternion.copy(leg.quaternion);
  add(BX(0.5, 0.16, 0.3), gearM, X(s+0.1), 1.25, 1.06*side).name = 'trunnion';
  // drag brace forward to the fuselage
  const db0 = V3(X(s-0.75), 1.15, 1.0*side), db1 = top.clone().lerp(bot, 0.45);
  const db = add(CY(0.04,0.04,db0.distanceTo(db1),8), gearM); db.position.copy(db0).add(db1).multiplyScalar(0.5); db.quaternion.setFromUnitVectors(V3(0,1,0), db1.clone().sub(db0).normalize());
  // gear door hanging outboard of the bay
  add(BX(1.4, 0.5, 0.025), grey, X(s-0.05), 0.99, 1.075*side).name = 'main door';
  const wl = add(BX(1.3, 0.02, 0.25), M(0x3c3f3e), X(s-0.05), 1.148, 0.95*side); wl.rotation.x = -0.43*side; wl.name = 'wheel well';
}
// nose gear: twin wheels
{
  const s = 4.0, R = 0.23, Wd = 0.15;
  for(const side of [1,-1]) wheel(X(s), R, 0.16*side, R, Wd, side);
  const axle = add(CY(0.04,0.04,0.3,8), gearM, X(s), R, 0); axle.rotation.x = Math.PI/2;
  add(CY(0.06,0.06,1.0,12), gearM, X(s-0.05), 0.75, 0);
  add(CY(0.045,0.045,0.3,10), metal, X(s-0.02), 0.4, 0);
  const sb = add(CY(0.035,0.035,0.75,8), gearM, X(s-0.35), 0.95, 0); sb.rotation.z = -0.65;
  for(const side of [1,-1]) add(BX(1.1, 0.42, 0.022), grey, X(s-0.1), 1.07, 0.24*side).name = 'nose door';
  add(BX(1.1, 0.02, 0.44), wellM, X(s-0.1), 1.25, 0);
}
// ======================= COCKPIT =======================
{
  const arch = (s, w = 0.06, h = 0.045, mat = greyD) => {
    let prev = null; const n = 12;
    for(let k=0;k<=n;k++){
      const th = Math.PI*(0.035 + 0.93*k/n), f = CAN.frame(s, th);
      if(prev) seg(prev.p, f.p, prev.n.clone().add(f.n), w, h, mat, 0.005);
      prev = f;
    }
  };
  arch(3.88, 0.08, 0.05); arch(5.02, 0.07, 0.05); arch(6.46, 0.09, 0.05); arch(3.1, 0.05, 0.03);
  // canopy sill rails (segmented along the curve)
  for(const side of [1,-1]){
    let prev = null;
    for(let s = 3.1; s <= 6.46 + 1e-6; s += 0.28){
      const f = CAN.frame(Math.min(s, 6.46), Math.PI*0.04, side);
      if(prev) seg(prev.p, f.p, prev.n.clone().add(f.n), 0.06, 0.04, greyD, 0.004);
      prev = f;
    }
  }
  // windscreen side posts
  for(const side of [1,-1]){ const a = CAN.frame(3.15, Math.PI*0.28, side), b = CAN.frame(3.86, Math.PI*0.36, side); seg(a.p, b.p, a.n, 0.05, 0.035, greyD, 0.004); }
  // rear-view mirrors on the windscreen arch
  for(const th of [0.32, 0.5, 0.68]){
    const f = CAN.frame(3.9, Math.PI*th);
    blk(BX(0.03, 0.05, 0.03), dark, f.p, V3(1,0,0), f.n, 0.04);
    blk(BX(0.03, 0.05, 0.11), metal, f.p.clone().addScaledVector(f.n, 0.055), V3(1,0,0), f.n, 0.03);
  }
  // canopy hinge / actuator fairing behind the rear arch
  add(BX(0.4, 0.08, 0.16), greyD, X(6.75), 3.2, 0);
}
// retractable refuelling probe in its starboard fairing
{
  const f = FUS.frame(4.9, Math.PI*0.2, 1);
  const tube = add(CY(0.085, 0.085, 2.3, 14), grey); tube.position.copy(f.p).addScaledVector(f.n, 0.03); tube.rotation.z = Math.PI/2;
  const nose = add(new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI*2, 0, Math.PI/2), grey); nose.position.copy(tube.position); nose.position.x += 1.15; nose.rotation.z = -Math.PI/2;
  const tip = add(CY(0.035, 0.05, 0.1, 10), metal); tip.position.copy(nose.position); tip.position.x += 0.1; tip.rotation.z = -Math.PI/2;
  const tail = add(new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI*2, 0, Math.PI/2), grey); tail.position.copy(tube.position); tail.position.x -= 1.15; tail.rotation.z = Math.PI/2;
}
// 27 mm cannon ports in the lower nose
for(const side of [1,-1]){
  const f = FUS.frame(3.2, -Math.PI*0.28, side);
  blk(BX(0.5, 0.03, 0.16), steel, f.p, f.ts.clone().negate(), f.n, 0.005);
  const mz = add(CY(0.04, 0.04, 0.14, 10), dark); mz.position.copy(f.p).addScaledVector(f.n, 0.02); mz.position.x += 0.24; mz.rotation.z = Math.PI/2;
  for(let k=0;k<4;k++) blk(BX(0.05, 0.02, 0.025), dark, f.p.clone().add(V3(-0.1 - k*0.07, 0, 0)), V3(1,0,0), f.n, 0.02);
}
// angle-of-attack vanes and probes on the nose
for(const side of [1,-1]){
  const f = FUS.frame(1.9, Math.PI*0.1, side);
  blk(CY(0.025, 0.03, 0.04, 8), steel, f.p, V3(1,0,0), f.n, 0.01);
  const v = blk(BX(0.12, 0.012, 0.05), dark, f.p.clone().addScaledVector(f.n, 0.045), V3(1,0,0), f.n.clone().cross(V3(1,0,0)), 0);
  const g = FUS.frame(2.6, -Math.PI*0.05, side);
  blk(CY(0.014, 0.018, 0.12, 6), metal, g.p.clone().addScaledVector(g.n, 0.05), V3(1,0,0), g.n, 0);
  blk(CY(0.01, 0.01, 0.12, 6), metal, g.p.clone().addScaledVector(g.n, 0.105).add(V3(0.05,0,0)), g.n, V3(1,0,0), 0);
}

// ======================= TAIL DETAILS =======================
// RWR / ECM fairing on the fin tip
{
  const pts = [[0,0],[0.06,0.05],[0.1,0.2],[0.11,0.5],[0.11,1.3],[0.09,1.6],[0.05,1.78],[0,1.85]].map(p => new THREE.Vector2(p[0], p[1]));
  const g = new THREE.LatheGeometry(pts, 14); g.rotateZ(Math.PI/2);
  add(g, greyD, X(14.75), 5.79, 0).name = 'fin-tip fairing';
  add(CY(0.06, 0.08, 0.14, 8), white, X(16.62)+0.05, 5.79, 0).rotation.z = Math.PI/2;
  add(BX(0.3, 0.09, 0.02), dark, X(15.3), 5.9, 0);
}
// heat-exchanger ram intake at the fin root
{
  add(BX(0.7, 0.24, 0.3), grey, X(11.05), 3.1, 0);
  add(BX(0.02, 0.16, 0.22), dark, X(10.7)-0.005, 3.11, 0);
  const lip = add(BX(0.25, 0.05, 0.32), greyL, X(10.78), 3.235, 0); lip.rotation.z = -0.15;
}
// taileron pivot fairings
for(const side of [1,-1]){
  const f = FUS.frame(14.6, -0.02, side);
  const pv = add(CY(0.16, 0.18, 0.12, 14), greyD); pv.position.copy(f.p).addScaledVector(f.n, 0.02); orient(pv, V3(1,0,0), f.n);
  pv.quaternion.setFromUnitVectors(V3(0,1,0), f.n);
}
// tail cone between the nozzles, under the rudder
{
  add(BX(0.55, 0.45, 0.2), greyD, X(16.4), 2.38, 0);
  add(new THREE.ConeGeometry(0.06, 0.25, 8), white, X(16.7)+0.05, 2.45, 0).rotation.z = -Math.PI/2;
}

// ======================= PYLONS AND STORES =======================
function latheAlong(prof, seg, mat, x, y, z){        // profile [r, t] with t from tail (0) to nose (L); points +X
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0.0005, p[0]), p[1])), seg);
  g.rotateZ(-Math.PI/2); return add(g, mat, x, y, z);
}
function pylonBlade(xf, xr, ytop, yb, z, w = 0.11, mat = greyD){
  const sh = new THREE.Shape([new THREE.Vector2(xf, ytop), new THREE.Vector2(xr, ytop), new THREE.Vector2(xr + 0.22, yb),
    new THREE.Vector2(xf + 0.3, yb), new THREE.Vector2(xf + 0.34, yb + 0.12)]);
  const g = new THREE.ExtrudeGeometry(sh, {depth:w - 0.03, bevelEnabled:true, bevelThickness:0.015, bevelSize:0.015, bevelSegments:1});
  g.translate(0, 0, -(w-0.03)/2); const m = add(g, mat, 0, 0, z); m.name = 'pylon'; return m;
}
function swayBraces(x, yb, z, len, span, n = 2){
  for(let i=0;i<n;i++){
    const xx = x + (i - (n-1)/2)*len;
    for(const sd of [1,-1]){
      const b = add(BX(0.05, 0.09, 0.04), steel, xx, yb - 0.035, z + sd*span); b.rotation.x = sd*0.5;
      add(CY(0.025, 0.025, 0.03, 8), dark, xx, yb - 0.08, z + sd*(span + 0.025));
    }
  }
}
function tank(xc, yc, z, L, R){
  const prof = [[0.0, 0],[R*0.35, L*0.02],[R*0.72, L*0.08],[R*0.95, L*0.2],[R, L*0.32],[R, L*0.62],[R*0.92, L*0.78],[R*0.62, L*0.92],[R*0.2, L*0.995],[0, L]];
  latheAlong(prof, 20, store, xc - L/2, yc, z).name = 'tank';
  for(const f of [0.32, 0.62]){ const r = add(new THREE.TorusGeometry(R*1.002, 0.008, 4, 28), lineM, xc - L/2 + L*f, yc, z); r.rotation.y = Math.PI/2; }
  add(CY(0.05, 0.05, 0.03, 10), steel, xc + L*0.05, yc + R - 0.005, z);
  // small tail fins
  for(const a of [Math.PI/4, -Math.PI/4, Math.PI*3/4, -Math.PI*3/4]){
    const fn = add(BX(0.35, 0.012, 0.2), storeD, xc - L/2 + L*0.12, yc + Math.sin(a)*R*0.75, z + Math.cos(a)*R*0.75); fn.rotation.x = -a;
    fn.position.y = yc + Math.sin(a)*(R*0.72 + 0.09); fn.position.z = z + Math.cos(a)*(R*0.72 + 0.09);
  }
}
function aim9(xc, yc, z){
  const L = 2.87, r = 0.064;
  const prof = [[0,0],[r,0.01],[r,L-0.3],[r*0.95,L-0.2],[r*0.75,L-0.08],[r*0.4,L-0.02],[0,L]];
  latheAlong(prof, 12, white, xc - L/2, yc, z).name = 'AIM-9';
  add(new THREE.SphereGeometry(r*0.62, 10, 6), glass, xc + L/2 - 0.035, yc, z);
  add(CY(r*1.02, r*1.02, 0.12, 12), yellow, xc + L/2 - 0.45, yc, z).rotation.z = Math.PI/2;
  add(CY(r*1.02, r*1.02, 0.1, 12), dark, xc - L/2 + 0.2, yc, z).rotation.z = Math.PI/2;
  for(const a of [Math.PI/4, -Math.PI/4, Math.PI*3/4, -Math.PI*3/4]){
    const ca = Math.cos(a), sa = Math.sin(a);
    const fin = add(BX(0.34, 0.25, 0.008), white, xc - L/2 + 0.22, yc + sa*(r + 0.12), z + ca*(r + 0.12)); fin.rotation.x = Math.PI/2 - a;
    const rol = add(CY(0.035, 0.035, 0.012, 10), metal, xc - L/2 + 0.12, yc + sa*(r + 0.23), z + ca*(r + 0.23)); rol.rotation.x = -a;
    const can = add(BX(0.16, 0.13, 0.006), white, xc + L/2 - 0.55, yc + sa*(r + 0.06), z + ca*(r + 0.06)); can.rotation.x = Math.PI/2 - a;
  }
}
for(const side of [1,-1]){
  const W = WINGS[side];
  // ---- inner swivelling pylon: 2250 l tank + AIM-9 on the inboard rail ----
  {
    const u = (3.3 - 2.0)/4.93, xf = wpt(W, u, 0.14, 0).x, xr = wpt(W, u, 0.72, 0).x;
    pylonBlade(xf, xr, 2.56, 1.96, 3.3*side);
    const xc = (xf + xr)/2 + 0.25;
    tank(xc, 1.615, 3.3*side, 6.0, 0.36);
    swayBraces(xc + 0.1, 1.96, 3.3*side, 0.75, 0.12);
    add(BX(0.7, 0.06, 0.16), steel, xc + 0.1, 1.97, 3.3*side);
    // LAU-7 launcher rail on the pylon's inboard face
    add(BX(1.7, 0.11, 0.3), greyD, xc + 0.35, 2.29, (3.3 - 0.2)*side).name = 'launcher';
    add(BX(1.2, 0.05, 0.04), steel, xc + 0.35, 2.21, (3.3 - 0.37)*side);
    aim9(xc + 0.45, 2.17, (3.3 - 0.38)*side);
  }
  // ---- outer swivelling pylon: ECM pod (stbd) / chaff-flare pod (port) ----
  {
    const u = (4.75 - 2.0)/4.93, xf = wpt(W, u, 0.16, 0).x, xr = wpt(W, u, 0.7, 0).x;
    pylonBlade(xf, xr, 2.56, 2.2, 4.75*side, 0.1);
    const xc = (xf + xr)/2 + 0.2;
    if(side > 0){ // Cerberus-style ECM pod: flat-sided with domed ends
      const L = 3.5, Rr = 0.2;
      const body = add(BX(2.6, 0.38, 0.34, 0.08), storeD, xc, 2.0, 4.75*side);
      for(const e of [1,-1]){ const d = add(new THREE.SphereGeometry(0.19, 14, 10), storeD, xc + e*1.3, 2.0, 4.75*side); d.scale.set(2.4, 1.0, 0.9); }
      for(const e of [1,-1]) add(BX(0.03, 0.3, 0.3), white, xc + e*1.62, 2.0, 4.75*side).scale.set(1, 0.7, 0.7);
      for(let k=0;k<4;k++) add(BX(0.25, 0.03, 0.2), dark, xc - 0.9 + k*0.6, 1.80, 4.75*side);
      add(BX(0.5, 0.15, 0.04), storeD, xc - 0.6, 1.76, 4.75*side);
      swayBraces(xc, 2.2, 4.75*side, 0.6, 0.1);
    } else {       // BOZ-107 dispenser pod
      const L = 3.65, Rr = 0.2;
      latheAlong([[0,0],[0.08,0.06],[Rr,0.35],[Rr,L-0.7],[0.16,L-0.3],[0.07,L-0.06],[0,L]], 16, storeD, xc - L/2, 1.995, 4.75*side).name = 'BOZ pod';
      for(const f of [0.3, 0.5, 0.7]){ const r = add(new THREE.TorusGeometry(Rr*1.003, 0.008, 4, 24), lineM, xc - L/2 + L*f, 1.995, 4.75*side); r.rotation.y = Math.PI/2; }
      for(let k=0;k<6;k++) add(BX(0.18, 0.02, 0.14), dark, xc - 1.0 + k*0.3, 1.80, 4.75*side);
      swayBraces(xc, 2.2, 4.75*side, 0.6, 0.1);
    }
  }
}
// ---- fuselage shoulder pylons with two Taurus KEPD 350 ----
const TAU = [[7.45,0.03,0.03],[7.6,0.12,0.08],[7.9,0.25,0.13],[8.5,0.35,0.165],[9.3,0.37,0.17],[11.6,0.37,0.17],[12.3,0.33,0.155],[12.6,0.22,0.11]];
for(const side of [1,-1]){
  const zc = 0.5*side, yc = 0.69;
  const tw = pchip(TAU.map(r=>r[0]), TAU.map(r=>r[1])), th = pchip(TAU.map(r=>r[0]), TAU.map(r=>r[2]));
  const tsec = s => ({w:tw(s), yt:yc + th(s), yb:yc - th(s), ym:yc, pu:3.2, pl:3.2});
  const tm = add(loftSurf(tsec, s => X(s), 7.45, 12.6, 0.1, 28), store); tm.position.z = zc; tm.name = 'Taurus';
  const TS = surf(tsec, X);
  add(BX(0.2, 0.06, 0.2), glass, X(7.62), yc - 0.02, zc).rotation.z = -0.4;           // seeker window
  // folded wings stowed along the top
  add(BX(2.0, 0.035, 0.66, 0.015), storeD, X(10.0), yc + 0.17, zc);
  add(BX(0.05, 0.05, 0.7), dark, X(9.0), yc + 0.18, zc);
  // ventral air intake
  const sh = new THREE.Shape([new THREE.Vector2(X(10.6), 0), new THREE.Vector2(X(11.9), 0), new THREE.Vector2(X(11.9), -0.12), new THREE.Vector2(X(10.85), -0.12)]);
  const ig = new THREE.ExtrudeGeometry(sh, {depth:0.26, bevelEnabled:false}); ig.translate(0, 0, -0.13);
  add(ig, storeD, 0, yc - 0.13, zc);
  add(BX(0.02, 0.09, 0.22), dark, X(10.86) + 0.012, yc - 0.2, zc).rotation.z = 0.3;
  // tail control fins (X)
  for(const a of [Math.PI/4, -Math.PI/4, Math.PI*3/4, -Math.PI*3/4]){
    const ca = Math.cos(a), sa = Math.sin(a);
    const fin = add(BX(0.45, 0.3, 0.02), storeD, X(12.3), yc + sa*0.24, zc + ca*0.36); fin.rotation.x = Math.PI/2 - a;
  }
  // panel seams and lifting lugs
  for(const s of [8.4, 9.6, 10.8, 12.0]){ const S = tsec(s); const r = add(new THREE.TorusGeometry(1, 0.008, 4, 24), lineM, X(s), yc, zc); r.rotation.y = Math.PI/2; r.scale.set(S.w*1.01, (S.yt-S.ym)*1.04, 1); }
  // shoulder pylon from the fuselage underside down to the missile
  pylonBlade(X(8.9), X(11.3), 1.12, 0.84, zc, 0.12);
  swayBraces(X(10.1), 0.88, zc, 0.8, 0.14);
}

// ======================= LIGHTS, ANTENNAS, PROBES =======================
for(const side of [1,-1]){
  const W = WINGS[side], tipF = wpt(W, 1, 0.08, 0), tipR = wpt(W, 1, 0.55, 0);
  const lt = add(new THREE.SphereGeometry(0.05, 8, 6), side > 0 ? greenL : redL, tipF.x - 0.05, tipF.y, tipF.z + side*0.01); lt.scale.set(1.6, 0.8, 0.8);
  add(BX(0.6, 0.05, 0.04), greyD, (tipF.x + tipR.x)/2, tipF.y, tipF.z);
}
add(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI*2, 0, Math.PI/2), redL, X(8.9), FUS.pt(8.9, Math.PI/2).y - 0.01, 0);
add(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI*2, Math.PI/2, Math.PI/2), redL, X(6.3), FUS.pt(6.3, -Math.PI/2).y + 0.01, 0);
// blade antennas
function blade(s, th, side, h, ch, mat = greyD){
  const f = FUS.frame(s, th, side);
  const sh = new THREE.Shape([new THREE.Vector2(-ch/2, 0), new THREE.Vector2(ch/2, 0), new THREE.Vector2(ch/2 - h*0.5, h), new THREE.Vector2(ch/2 - h*0.5 - ch*0.35, h)]);
  const g = new THREE.ExtrudeGeometry(sh, {depth:0.02, bevelEnabled:false}); g.translate(0, -0.01, -0.01);
  const m = add(g, mat); m.position.copy(f.p); orient(m, V3(1,0,0), f.n);
  blk(BX(ch*1.1, 0.02, 0.07), mat, f.p, V3(1,0,0), f.n, 0.005);
  return m;
}
blade(7.9, Math.PI/2, 1, 0.3, 0.32); blade(9.0, Math.PI/2, 1, 0.22, 0.26);
blade(5.4, -Math.PI/2, 1, 0.22, 0.3); blade(12.6, -Math.PI/2, 1, 0.25, 0.3); blade(14.2, -Math.PI/2, 1, 0.16, 0.2);
blade(15.2, Math.PI*0.4, 1, 0.12, 0.18); blade(15.2, Math.PI*0.4, -1, 0.12, 0.18);

// ======================= SURFACE DETAIL =======================
const FAST = CY(0.02, 0.02, 0.014, 6), FASTS = CY(0.014, 0.014, 0.012, 6);
function fastener(p, n, small = false){ const m = add(small ? FASTS : FAST, steel); m.position.copy(p).addScaledVector(n, 0.004); m.quaternion.setFromUnitVectors(V3(0,1,0), n); return m; }
// conforming thin patch on a lofted surface (s0..s1, th0..th1)
function patch(SU, s0, s1, th0, th1, side, mat, lift = 0.012, ns = 2, nt = 5){
  const rings = [];
  for(let i=0;i<=ns;i++){
    const s = s0 + (s1-s0)*i/ns, out = [], inn = [];
    for(let j=0;j<=nt;j++){ const f = SU.frame(s, th0 + (th1-th0)*j/nt, side); out.push(f.p.clone().addScaledVector(f.n, lift)); inn.push(f.p.clone().addScaledVector(f.n, -0.012)); }
    rings.push([...out, out[nt].clone(), inn[nt].clone(), ...inn.slice().reverse(), inn[0].clone(), out[0].clone()]);
  }
  return add(loftGeo(rings), mat);
}
function fusLine(SU, s0, s1, th, side, step = 0.25, w = 0.026){
  const n = Math.max(1, Math.round((s1-s0)/step)); let prev = null;
  for(let k=0;k<=n;k++){ const f = SU.frame(s0 + (s1-s0)*k/n, th, side); if(prev) seg(prev.p, f.p, prev.n.clone().add(f.n), w, 0.016, lineM, 0.003); prev = f; }
}
function fusArc(SU, s, th0, th1, side, n = 8, w = 0.026){
  let prev = null;
  for(let k=0;k<=n;k++){ const f = SU.frame(s, th0 + (th1-th0)*k/n, side); if(prev) seg(prev.p, f.p, prev.n.clone().add(f.n), w, 0.016, lineM, 0.003); prev = f; }
}
function panel(SU, s0, s1, th0, th1, side, mat = greyD, pitch = 0.2, handle = false){
  patch(SU, s0, s1, th0, th1, side, mat, 0.01);
  // fasteners around the edge
  const ns = Math.max(2, Math.round((s1-s0)/pitch)), f0 = SU.frame(s0, th0, side), f1 = SU.frame(s0, th1, side);
  const nt = Math.max(2, Math.round(f0.p.distanceTo(f1.p)/pitch));
  const at = (s, th) => { const f = SU.frame(s, th, side); fastener(f.p.clone().addScaledVector(f.n, 0.008), f.n, true); };
  const ins = 0.035, ds = (s1-s0), dth = (th1-th0), es = ins/ds*ds, et = (th1-th0)*0.06;
  for(let k=0;k<=ns;k++){ const s = s0 + es + (ds-2*es)*k/ns; at(s, th0 + et); at(s, th1 - et); }
  for(let k=1;k<nt;k++){ const th = th0 + et + (dth-2*et)*k/nt; at(s0 + es, th); at(s1 - es, th); }
  if(handle){ const f = SU.frame((s0+s1)/2, th0 + dth*0.2, side); blk(BX(0.12, 0.02, 0.04), dark, f.p, f.ts, f.n, 0.014); }
}
const PI = Math.PI;
for(const side of [1,-1]){
  // ---- panel lines on the fuselage ----
  fusLine(FUS, 2.55, 5.35, 0.0, side); fusLine(FUS, 2.55, 5.4, -0.36*PI, side); fusLine(FUS, 0.9, 2.4, -0.2*PI, side, 0.3);
  fusLine(FUS, 6.7, 11.5, 0.43*PI, side, 0.3); fusLine(FUS, 5.6, 15.9, -0.43*PI, side, 0.3);
  fusLine(FUS, 11.75, 16.1, 0.33*PI, side); fusLine(FUS, 11.75, 16.1, 0.12*PI, side); fusLine(FUS, 11.75, 16.1, -0.22*PI, side);
  for(const s of [3.62, 4.65]) fusArc(FUS, s, -0.47*PI, 0.17*PI, side, 9);
  for(const s of [11.8, 12.6, 13.3, 14.55, 15.3, 16.0]) fusArc(FUS, s, -0.47*PI, 0.47*PI, side, 12);
  for(const s of [7.2, 8.0, 9.1, 10.2, 11.2]) fusArc(FUS, s, 0.36*PI, 0.49*PI, side, 3);
  // ---- access panels with fasteners ----
  panel(FUS, 2.65, 3.5, -0.15*PI, 0.12*PI, side, greyD, 0.18, true);
  panel(FUS, 3.75, 4.55, -0.22*PI, 0.06*PI, side, greyD, 0.18, true);
  panel(FUS, 4.75, 5.3, -0.12*PI, 0.14*PI, side, greyD, 0.18);
  panel(FUS, 2.7, 3.05, -0.44*PI, -0.31*PI, side, greyD, 0.15);
  panel(FUS, 4.05, 4.55, -0.38*PI, -0.28*PI, side, greyD, 0.15);
  panel(FUS, 8.2, 9.0, 0.38*PI, 0.47*PI, side, greyD, 0.2);
  panel(FUS, 9.25, 10.15, 0.38*PI, 0.47*PI, side, greyD, 0.2);
  panel(FUS, 10.4, 11.2, 0.38*PI, 0.47*PI, side, greyD, 0.2);
  panel(FUS, 11.9, 13.15, 0.05*PI, 0.3*PI, side, greyD, 0.2, true);
  panel(FUS, 11.9, 13.15, -0.4*PI, -0.08*PI, side, greyD, 0.2, true);
  panel(FUS, 13.45, 14.45, 0.14*PI, 0.31*PI, side, greyD, 0.2);
  panel(FUS, 14.65, 15.85, 0.14*PI, 0.3*PI, side, greyD, 0.2);
  panel(FUS, 13.45, 15.85, -0.45*PI, -0.22*PI, side, greyD, 0.22, true);
  panel(FUS, 6.6, 8.4, -0.48*PI, -0.38*PI, side, greyD, 0.22);
  // airbrakes either side of the fin root (closed)
  panel(FUS, 12.85, 14.05, 0.36*PI, 0.455*PI, side, greyL, 0.16);
  { const f = FUS.frame(12.95, 0.41*PI, side); blk(BX(0.08, 0.03, 0.12), dark, f.p, f.ts, f.n, 0.02); }
  // NACA cooling vents and louvres on the rear fuselage
  for(const [s, th] of [[12.4, -0.15*PI],[14.0, 0.05*PI],[15.0, -0.15*PI],[13.0, 0.4*PI]]){
    const f = FUS.frame(s, th, side);
    blk(BX(0.32, 0.02, 0.12), dark, f.p, f.ts, f.n, 0.006);
    blk(BX(0.06, 0.03, 0.14), greyD, f.p.clone().addScaledVector(f.ts, -0.17), f.ts, f.n, 0.01);
  }
  for(let k=0;k<6;k++){ const f = FUS.frame(15.4 + k*0.09, -0.32*PI, side); blk(BX(0.05, 0.02, 0.2), dark, f.p, f.ts, f.n, 0.008); }
  // fasteners along the canopy sill and the radome joint
  for(let s = 3.2; s <= 6.3; s += 0.14){ const f = FUS.frame(s, 0.3*PI, side); if(side > 0 && s > 3.6 && s < 6.2) continue; fastener(f.p, f.n, true); }
  for(let k=0;k<=12;k++){ const f = FUS.frame(2.55, -0.48*PI + 0.96*PI*k/12, side); fastener(f.p, f.n, true); }
  // formation-light strips
  { const a = FUS.frame(12.0, -0.04*PI, side), b = FUS.frame(12.8, -0.04*PI, side); seg(a.p, b.p, a.n, 0.06, 0.018, M(0xc9d6a0, {emissive:0x1a2010}), 0.005); }
  { const a = FUS.frame(2.8, 0.2*PI, side), b = FUS.frame(3.4, 0.2*PI, side); seg(a.p, b.p, a.n, 0.05, 0.018, M(0xc9d6a0, {emissive:0x1a2010}), 0.005); }
  // boarding kick steps (port side) / probe fairing fasteners (stbd)
  if(side < 0){ for(const [s, th] of [[4.2, -0.12*PI],[4.9, 0.05*PI],[5.4, 0.2*PI]]){ const f = FUS.frame(s, th, side); blk(BX(0.16, 0.02, 0.1), dark, f.p, f.ts, f.n, 0.006); } }
}
// ---- wing surface detail ----
function wframe(W, u, c, sd){
  const e = 1e-3, p = wpt(W, u, c, sd);
  const dc = wpt(W, u, Math.min(1, c+e), sd).sub(wpt(W, u, Math.max(0, c-e), sd)), du = wpt(W, Math.min(1,u+e), c, sd).sub(wpt(W, Math.max(0,u-e), c, sd));
  const n = new THREE.Vector3().crossVectors(du, dc).normalize(); if(n.dot(W.tn.clone().multiplyScalar(sd)) < 0) n.negate();
  return {p, n, tu: du.normalize(), tc: dc.normalize()};
}
function wLineU(W, c, u0, u1, sd, nseg){ let prev = null; for(let k=0;k<=nseg;k++){ const f = wframe(W, u0 + (u1-u0)*k/nseg, c, sd); if(prev) seg(prev.p, f.p, prev.n.clone().add(f.n), 0.026, 0.014, lineM, 0.002); prev = f; } }
function wLineC(W, u, c0, c1, sd, nseg){ let prev = null; for(let k=0;k<=nseg;k++){ const f = wframe(W, u, c0 + (c1-c0)*k/nseg, sd); if(prev) seg(prev.p, f.p, prev.n.clone().add(f.n), 0.026, 0.014, lineM, 0.003); prev = f; } }
function wPatch(W, u0, u1, c0, c1, sd, mat, n = 6){
  const ring = u => {
    const out = [], inn = [];
    for(let i=0;i<=n;i++){ const c = c0 + (c1-c0)*i/n, f = wframe(W, u, c, sd); out.push(f.p.clone().addScaledVector(f.n, 0.008)); inn.push(f.p.clone().addScaledVector(f.n, -0.008)); }
    return [...out, out[n].clone(), inn[n].clone(), ...inn.slice().reverse(), inn[0].clone(), out[0].clone()];
  };
  return add(loftGeo([ring(u0), ring(u1)]), mat);
}
function discharger(p, dir){ const b = add(BX(0.06, 0.02, 0.03), dark); b.position.copy(p); const r = add(CY(0.006, 0.006, 0.16, 5), dark); r.position.copy(p).addScaledVector(dir, 0.08); r.quaternion.setFromUnitVectors(V3(0,1,0), dir); }
for(const side of [1,-1]){
  const W = WINGS[side], G = GLOVES[side], T = TAILS[side];
  // outer wing: spar and rib lines, fastener rows, spoilers, flap tracks, dischargers
  for(const sd of [1,-1]){
    wLineU(W, 0.3, 0.02, 0.985, sd, 8); wLineU(W, 0.6, 0.02, 0.985, sd, 8);
    for(const u of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) wLineC(W, u, 0.13, 0.74, sd, 3);
    for(let k=0;k<=24;k++){ const u = 0.03 + 0.95*k/24; for(const c of [0.27, 0.33, 0.57, 0.63]){ const f = wframe(W, u, c, sd); if(sd > 0 || c < 0.4) fastener(f.p, f.n, true); } }
  }
  for(const [a,b] of [[0.06,0.3],[0.31,0.52]]) wPatch(W, a, b, 0.64, 0.74, 1, greyL);
  for(const u of [0.3, 0.525, 0.745, 0.93]){
    const p0 = wpt(W, u, 0.7, -1), p1 = wpt(W, u, 1.0, -1);
    const L = p0.x - p1.x + 0.35, ft = add(BX(L, 0.1, 0.09, 0.03), greyD, (p0.x + p1.x)/2 - 0.12, p0.y - 0.04, p0.z);
    add(new THREE.ConeGeometry(0.045, 0.3, 8), greyD, (p0.x + p1.x)/2 - 0.12 - L/2 - 0.14, p0.y - 0.04, p0.z).rotation.z = Math.PI/2;
  }
  for(const u of [0.2, 0.45, 0.7, 0.92, 1.0]){ const p = wpt(W, u, 1, 0); discharger(p, V3(-1, 0, 0)); }
  // wing-tip team band and fasteners on the glove
  slice(W, 0.935, 0.975, 0.13, 0.74, team, 1.12, 7).name = 'team wingtip';
  wLineU(G, 0.18, 0.08, 0.95, 1, 5); wLineU(G, 0.5, 0.05, 0.95, 1, 5); wLineU(G, 0.06, 0.25, 1.0, 1, 4);   // Krueger flap line
  for(const u of [0.35, 0.6, 0.85]) wLineC(G, u, 0.12, 0.85, 1, 4);
  wPatch(G, 0.55, 0.78, 0.25, 0.45, 1, greyD); wPatch(G, 0.8, 0.97, 0.2, 0.42, 1, greyD); wPatch(G, 0.25, 0.5, 0.55, 0.8, 1, greyD);
  for(let k=0;k<=14;k++){ const f = wframe(G, 0.98, 0.1 + 0.8*k/14, 1); fastener(f.p, f.n, false); }
  for(let k=0;k<=10;k++){ const f = wframe(G, 0.2 + 0.75*k/10, 0.17, 1); fastener(f.p, f.n, true); }
  // pivot seal fairing at the glove tip
  { const a = wpt(G, 1, 0.04, 0), b = wpt(G, 1, 0.98, 0); const m = add(BX(a.x - b.x, 0.07, 0.06, 0.02), greyD, (a.x+b.x)/2, a.y + 0.02, a.z); }
  // tailerons: lines, dischargers, tip band
  for(const sd of [1,-1]){ wLineU(T, 0.25, 0.03, 0.97, sd, 5); wLineU(T, 0.6, 0.03, 0.97, sd, 5); for(const u of [0.3, 0.55, 0.8]) wLineC(T, u, 0.1, 0.85, sd, 3); }
  for(let k=0;k<=12;k++){ const f = wframe(T, 0.05 + 0.9*k/12, 0.28, 1); fastener(f.p, f.n, true); }
  for(const u of [0.4, 0.75, 1.0]) discharger(wpt(T, u, 1, 0), V3(-1, 0, 0));
  slice(T, 0.86, 0.92, 0.08, 0.9, team, 1.15, 7).name = 'team taileron';
}
// fin: spar/rib lines, rudder hinges, dischargers, team band each side
for(const sd of [1,-1]){
  wLineU(FIN, 0.22, 0.03, 0.97, sd, 6); wLineU(FIN, 0.55, 0.03, 0.97, sd, 6);
  for(const u of [0.15, 0.35, 0.75]) wLineC(FIN, u, 0.08, 0.76, sd, 3);
  for(let k=0;k<=14;k++){ const f = wframe(FIN, 0.04 + 0.9*k/14, 0.2, sd); fastener(f.p, f.n, true); }
  for(const u of [0.25, 0.45, 0.65, 0.82]){ const f = wframe(FIN, u, 0.79, sd); blk(BX(0.16, 0.03, 0.05), greyD, f.p, f.tc, f.n, 0.0); }
}
for(const u of [0.3, 0.55, 0.8]) discharger(wpt(FIN, u, 1, 0), V3(-1, 0, 0));
slice(FIN, 0.46, 0.6, 0.05, 0.775, team, 1.12, 9).name = 'team fin band';
slice(FIN, 0.46, 0.6, 0.782, 1.0, team, 1.12, 5).name = 'team fin band rudder';

// ======================= TEAM MARKINGS ON THE FUSELAGE =======================
for(const side of [1,-1]){
  for(let s = 2.75; s + 0.4 <= 5.35; s += 0.55) patch(FUS, s, s + 0.4, -0.045*PI, 0.045*PI, side, team, 0.016, 2, 4).name = 'team band fwd';
  for(let s = 11.85; s + 0.4 <= 16.1; s += 0.55) patch(FUS, s, s + 0.4, 0.15*PI, 0.27*PI, side, team, 0.016, 2, 4).name = 'team band aft';
}

// ======================= MORE DETAIL =======================
function fusRow(s0, s1, th, side, pitch = 0.15){ for(let s = s0; s <= s1 + 1e-6; s += pitch){ const f = FUS.frame(s, th, side); fastener(f.p, f.n, true); } }
for(const side of [1,-1]){
  fusRow(6.8, 11.4, 0.415*PI, side, 0.13); fusRow(6.8, 11.4, 0.445*PI, side, 0.13);
  for(const th of [0.315*PI, 0.105*PI, -0.235*PI]) fusRow(11.85, 16.0, th, side, 0.14);
  fusRow(2.6, 5.3, -0.015*PI, side, 0.14); fusRow(2.6, 5.3, -0.375*PI, side, 0.14);
  fusRow(5.7, 15.8, -0.415*PI, side, 0.2);
  // intake outer wall: panel lines, an access panel and lip fasteners
  const zo = 1.43*side + side*0.004;
  const v = add(BX(0.026, 1.12, 0.014), lineM, X(6.75), 1.82, zo);
  add(BX(1.0, 0.026, 0.014), lineM, X(6.75), 1.82, zo);
  add(BX(0.5, 0.42, 0.016), greyD, X(7.12), 2.08, zo);
  for(let k=0;k<4;k++){ const yy = 1.92 + k*0.11; add(FASTS, steel, X(6.88), yy, zo).rotation.x = Math.PI/2; add(FASTS, steel, X(7.36), yy, zo).rotation.x = Math.PI/2; }
  for(let k=0;k<=9;k++){ const y = 1.28 + k*0.12; const m = add(FASTS, steel, X(lipS(y) + 0.1), y, zo); m.rotation.x = Math.PI/2; }
  for(let k=0;k<=7;k++){ const m = add(FASTS, steel, X(6.2 + k*0.14), 1.32, zo); m.rotation.x = Math.PI/2; }
  // intake top: auxiliary spill-door outlines
  for(let k=0;k<3;k++) add(BX(0.32, 0.012, 0.36), greyD, X(6.0 + k*0.38), 2.425 + 0.006, 1.12*side);
  // glove underside lines
  const G = GLOVES[side];
  wLineU(G, 0.3, 0.3, 0.95, -1, 4); wLineU(G, 0.62, 0.3, 0.95, -1, 4);
  for(const u of [0.5, 0.75]) wLineC(G, u, 0.15, 0.85, -1, 3);
  // nozzle actuators and reverser hinge fairings
  for(let k=0;k<6;k++){
    const a = k/6*Math.PI*2 + 0.3, r = 0.445;
    const rod = add(CY(0.018, 0.018, 0.32, 6), steel, X(16.5), 1.93 + Math.sin(a)*r, 0.5*side + Math.cos(a)*r); rod.rotation.z = Math.PI/2;
  }
  for(const yy of [1.93 + 0.47, 1.93 - 0.47]) add(BX(0.42, 0.07, 0.12), greyD, X(16.1), yy, 0.5*side + 0.12*side);
  { const f = FUS.frame(15.95, 0.0, side); blk(BX(0.5, 0.06, 0.14), greyD, f.p, f.ts, f.n, 0.02); }
}
// gear extras: brakes, torque links, door actuators, tyre grooves, lights
for(const side of [1,-1]){
  const s = 10.2, zw = 1.55*side;
  const br = add(CY(0.24, 0.24, 0.08, 14), dark, X(s), 0.39, zw - side*0.17); br.rotation.x = Math.PI/2;
  for(const off of [-0.06, 0.06]){ const g = add(new THREE.TorusGeometry(0.39, 0.008, 4, 28), M(0x0e0e0e), X(s), 0.39, zw + off); }
  const tl1 = add(BX(0.2, 0.04, 0.05), gearM, X(s) + 0.11, 0.7, 1.31*side); tl1.rotation.z = 0.6;
  const tl2 = add(BX(0.2, 0.04, 0.05), gearM, X(s) + 0.11, 0.56, 1.33*side); tl2.rotation.z = -0.6;
  const act = add(CY(0.02, 0.02, 0.45, 6), metal, X(s - 0.05), 1.0, 1.1*side); act.rotation.x = side*0.6;
  add(BX(0.08, 0.06, 0.08), gearM, X(s - 0.05), 1.18, 1.0*side);
  for(let k=0;k<4;k++) add(BX(0.03, 0.03, 0.03), steel, X(s - 0.6 + k*0.4), 1.2, 1.09*side);
}
{
  const s = 4.0;
  for(const side of [1,-1]) for(const off of [-0.035, 0.035]) add(new THREE.TorusGeometry(0.23, 0.006, 4, 24), M(0x0e0e0e), X(s), 0.23, 0.16*side + off);
  const tl = add(BX(0.16, 0.04, 0.05), gearM, X(s) + 0.1, 0.5, 0); tl.rotation.z = 0.5;
  add(BX(0.16, 0.04, 0.05), gearM, X(s) + 0.1, 0.38, 0).rotation.z = -0.5;
  add(CY(0.08, 0.08, 0.1, 10), gearM, X(s - 0.05), 0.95, 0);
  const lb = add(BX(0.1, 0.12, 0.3), gearM, X(s - 0.05) + 0.08, 0.95, 0);
  for(const side of [1,-1]) add(CY(0.05, 0.05, 0.04, 10), lamp, X(s - 0.05) + 0.14, 0.95, 0.09*side).rotation.z = Math.PI/2;
  for(const side of [1,-1]){ const a = add(CY(0.015, 0.015, 0.35, 6), metal, X(s - 0.1), 1.1, 0.19*side); a.rotation.x = side*0.5; }
}
// Taurus detail: side seams, fasteners, lugs, umbilical
for(const side of [1,-1]){
  const zc = 0.5*side, yc = 0.69;
  for(const sd of [1,-1]){
    add(BX(3.6, 0.014, 0.012), lineM, X(10.1), yc + 0.06, zc + sd*0.372);
    add(BX(3.6, 0.014, 0.012), lineM, X(10.1), yc - 0.06, zc + sd*0.372);
    for(let k=0;k<12;k++) add(FASTS, steel, X(8.6 + k*0.3), yc, zc + sd*0.372).rotation.x = Math.PI/2;
    add(BX(0.6, 0.12, 0.014), storeD, X(9.3), yc, zc + sd*0.373);
  }
  for(const s of [9.5, 10.7]) add(BX(0.08, 0.05, 0.1), steel, X(s), yc + 0.19, zc);
  add(BX(0.25, 0.06, 0.1), dark, X(10.1), yc + 0.2, zc);
  for(let k=0;k<6;k++) add(BX(0.3, 0.014, 0.5), lineM, X(8.3 + k*0.7), yc - 0.172, zc);
}

}});
