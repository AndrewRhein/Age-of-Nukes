// Sukhoi Su-25SM3 "Frogfoot" — armoured close air support jet (Russia)
// +X = nose, +Y = up, +Z = starboard. Units: metres. Parked, gear down.
registerVehicle({ id:'su25sm3', name:'Su-25SM3 Frogfoot', nation:'Russia', role:'Armoured close air support jet', build(K){
const {THREE, add, box, cyl, group, paint, camo, M, mats} = K;
const DS = THREE.DoubleSide, V3 = THREE.Vector3, PI = Math.PI;
const X = s => 7.75 - s;                 // station (metres aft of the pitot tip) -> x
const lerp = (a,b,t) => a + (b-a)*t;
const SIDES = [1, -1];

// ---------------- materials ----------------
const SM = {flatShading:false, side:DS};
const CAM   = camo(['#8c8262','#58633f','#715739','#3e4a30'], Object.assign({scale:1.15, seed:11}, SM));
const BELLY = paint(0xa8bccb, SM);
const PANEL = paint(0x6f7564, SM);       // access / dielectric panels
const DIEL  = paint(0x4a5140, SM);       // dark green dielectric
const METAL = M(0x55595b, {roughness:0.5, metalness:0.35, flatShading:false});
const BURNT = M(0x3d3732, {roughness:0.6, metalness:0.3, flatShading:false, side:DS});
const HOT   = M(0x1a1817, {flatShading:false, side:DS});
const DARK  = M(0x222423, {flatShading:false, side:DS});
const STEEL = M(0x3b3f40, {roughness:0.6, metalness:0.2, flatShading:false});
const TYRE  = M(0x1c1c1c, {roughness:0.95, flatShading:false});
const HUB   = paint(0x56603f, SM);
const GLASS = M(0x2b5d78, {roughness:0.12, metalness:0.25, flatShading:false, side:DS, transparent:true, opacity:0.72});
const LENS  = M(0xe9eef0, {roughness:0.2, flatShading:false, emissive:new THREE.Color(0x202020)});
const NAVR  = M(0xd02a1e, {roughness:0.3, emissive:new THREE.Color(0x400000)});
const NAVG  = M(0x2ebd4a, {roughness:0.3, emissive:new THREE.Color(0x003a00)});
const TEAM  = mats.team;
const STRUT = M(0xb9bdb6, {roughness:0.4, metalness:0.6, flatShading:false}); // chrome oleo
const BOMBG = paint(0x4b5536, SM), KH29 = paint(0x9aa39a, SM), KH25 = paint(0xd2d5cf, SM), B8 = paint(0x6d7765, SM), R73 = paint(0xd9dcd6, SM);
const SEAT  = M(0x2d302c), SEATCUSH = M(0x5a4a33), INSTR = M(0x34393d);

// ---------------- geometry helpers ----------------
function mkGeo(pos, idx){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i] + pos[i+2]*0.7, pos[i+1] + pos[i+2]*0.7);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if(idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// rings: array of rings, each an array of [x,y,z]; same count. closed: ring wraps. caps: fan-close both ends.
function loftGeo(rings, closed=true, caps=true){
  const R = rings.length, n = rings[0].length, pos = [], idx = [];
  rings.forEach(r => r.forEach(p => pos.push(p[0], p[1], p[2])));
  const cols = closed ? n : n-1;
  for(let i=0;i<R-1;i++) for(let j=0;j<cols;j++){ const a=i*n+j, b=i*n+(j+1)%n, c=a+n, d=b+n; idx.push(a,b,d, a,d,c); }
  if(caps) [0, R-1].forEach(i => {
    const r = rings[i], base = pos.length/3, c = [0,0,0];
    r.forEach(p => { pos.push(p[0],p[1],p[2]); c[0]+=p[0]/n; c[1]+=p[1]/n; c[2]+=p[2]/n; });
    const ci = pos.length/3; pos.push(c[0],c[1],c[2]);
    for(let j=0;j<n;j++){ const k = (j+1)%n; if(i===0) idx.push(ci, base+k, base+j); else idx.push(ci, base+j, base+k); }
  });
  return mkGeo(pos, idx);
}
const sp = (v,p) => Math.sign(v)*Math.pow(Math.abs(v), 2/p);
function stn(s, zw, yt, yb, o={}){ return {s, zw, yt, yb, ym:o.ym!==undefined?o.ym:(yt+yb)/2, pt:o.pt||2.5, pb:o.pb||2.5, cz:o.cz||0}; }
// Catmull-Rom interpolation of a station table
function track(st){
  return s => {
    let i = 0; while(i < st.length-2 && s > st[i+1].s) i++;
    const p1 = st[i], p2 = st[i+1], p0 = st[Math.max(0,i-1)], p3 = st[Math.min(st.length-1,i+2)];
    const t = Math.min(1, Math.max(0, (s-p1.s)/(p2.s-p1.s))), o = {s};
    for(const k in p1){ if(k==='s') continue; const a=p0[k], b=p1[k], c=p2[k], d=p3[k];
      o[k] = 0.5*((2*b) + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t*t*t); }
    return o;
  };
}
function sePt(x, st, a, zs=1){
  const c = Math.cos(a), s = Math.sin(a), p = s >= 0 ? st.pt : st.pb;
  const z = (st.cz + st.zw*sp(c,p))*zs;
  const y = s >= 0 ? st.ym + (st.yt-st.ym)*sp(s,p) : st.ym + (st.ym-st.yb)*sp(s,p);
  return [x, y, z];
}
// loft of a station track between s0..s1, angle a0..a1 (full ring if a1-a0 = 2PI)
function trackLoft(F, s0, s1, ns, a0, a1, na, mat, zs=1, caps=true, scale=0){
  const full = Math.abs(a1-a0-2*PI) < 1e-6, rings = [];
  for(let i=0;i<=ns;i++){
    const s = lerp(s0, s1, i/ns), st = F(s), r = [];
    const stt = scale ? Object.assign({}, st, {zw:st.zw+scale, yt:st.yt+scale, yb:st.yb-scale}) : st;
    for(let j=0;j<(full?na:na+1);j++) r.push(sePt(X(s), stt, a0 + (a1-a0)*j/na, zs));
    rings.push(r);
  }
  return add(loftGeo(rings, full, caps), mat);
}
// surface function helpers: fn(u,v) -> [V3 point, V3 outward hint]
function nrm(fn, u, v){
  const e = 1e-3, [P, h] = fn(u, v), Pu = fn(u+e, v)[0], Pv = fn(u, v+e)[0];
  const N = new V3().subVectors(Pu, P).cross(new V3().subVectors(Pv, P)).normalize();
  if(N.dot(h) < 0) N.negate();
  return [P, N];
}
const trackSurf = (F, zs=1) => (s, a) => { const st = F(s), p = sePt(X(s), st, a, zs); return [new V3(...p), new V3(0, p[1]-st.ym, p[2]-st.cz*zs)]; };
// conformal raised plate on a surface (fn), u0..u1 x v0..v1
function patch(fn, u0, u1, v0, v1, off, th, mat, nu=4, nv=4){
  const top = [], bot = [];
  for(let i=0;i<=nu;i++){ const rt=[], rb=[]; for(let j=0;j<=nv;j++){
    const [P, N] = nrm(fn, lerp(u0,u1,i/nu), lerp(v0,v1,j/nv));
    rt.push(P.clone().addScaledVector(N, off)); rb.push(P.clone().addScaledVector(N, off-th)); }
    top.push(rt); bot.push(rb); }
  const pos = [], idx = [];
  const V = (p) => { pos.push(p.x, p.y, p.z); return pos.length/3 - 1; };
  const grid = (G, flip) => { const b = pos.length/3; G.forEach(r => r.forEach(p => V(p)));
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=b+i*(nv+1)+j, c=a+nv+1; if(flip) idx.push(a,c,a+1, a+1,c,c+1); else idx.push(a,a+1,c, a+1,c+1,c); } };
  grid(top, false); grid(bot, true);
  const wall = (A, B) => { for(let k=0;k<A.length-1;k++){ const a=V(A[k]), b=V(A[k+1]), c=V(B[k]), d=V(B[k+1]); idx.push(a,c,b, b,c,d); } };
  wall(top[0], bot[0]); wall(bot[nu], top[nu]);
  wall(top.map(r=>r[nv]), bot.map(r=>r[nv])); wall(bot.map(r=>r[0]), top.map(r=>r[0]));
  // make the winding face outward (mirrored surfaces flip it), so single-sided materials show
  const t0 = top[0][0], t1 = top[0][1], t2 = top[1][0], up = new V3().subVectors(top[0][0], bot[0][0]);
  const fnn = new V3().subVectors(t1, t0).cross(new V3().subVectors(t2, t0));
  if(fnn.dot(up) < 0) for(let i=0;i<idx.length;i+=3){ const t = idx[i+1]; idx[i+1] = idx[i+2]; idx[i+2] = t; }
  return add(mkGeo(pos, idx), mat);
}
// orient an object so local +Y = N and local +X follows F (projected)
function orient(o, N, F=new V3(1,0,0)){
  const y = N.clone().normalize(), x = F.clone().addScaledVector(y, -F.dot(y)).normalize(), z = new V3().crossVectors(x, y);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return o;
}
function put(geo, mat, fn, u, v, off=0, F){ const [P, N] = nrm(fn, u, v); const m = add(geo, mat, P.x+N.x*off, P.y+N.y*off, P.z+N.z*off); return orient(m, N, F); }
function putG(fn, u, v, off=0, F){ const [P, N] = nrm(fn, u, v); const g = group(P.x+N.x*off, P.y+N.y*off, P.z+N.z*off); return orient(g, N, F); }
// cylinder / bar between two points
function rod(r, A, B, mat, seg=10, r2){
  const a = new V3(...A), b = new V3(...B), d = new V3().subVectors(b, a);
  const m = add(cyl(r2!==undefined?r2:r, r, d.length(), seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize()); return m;
}
function bar(w, d, A, B, mat, up=new V3(0,0,1)){
  const a = new V3(...A), b = new V3(...B), dir = new V3().subVectors(b, a), L = dir.length();
  const m = add(box(w, L, d, 0.01), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
  const y = dir.normalize(), z = up.clone().addScaledVector(y, -up.dot(y)).normalize(), x = new V3().crossVectors(y, z);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return m;
}
// lathe along +X: profile [[r, axial]] with axial increasing toward the nose
function latheX(prof, seg, mat, x, y, z, parent){
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(p[0], 0.0001), p[1])), seg);
  g.rotateZ(-PI/2);
  return add(g, mat, x, y, z, parent);
}
// ---------- airfoil surfaces ----------
const naca = (x, t) => 5*t*(0.2969*Math.sqrt(Math.max(x,0)) - 0.126*x - 0.3516*x*x + 0.2843*x*x*x - 0.1036*x*x*x*x);
// section: {P:[x,y,z] leading edge, c chord, t thickness ratio, dc chord dir V3, dt thickness dir V3}
function foilPt(sec, xc, side){ const y = side*naca(xc, sec.t)*sec.c; return [sec.P[0]+sec.dc.x*xc*sec.c+sec.dt.x*y, sec.P[1]+sec.dc.y*xc*sec.c+sec.dt.y*y, sec.P[2]+sec.dc.z*xc*sec.c+sec.dt.z*y]; }
function foilRing(sec, a, b, half, n){
  const xs = []; for(let k=0;k<=n;k++) xs.push(a + (b-a)*(1-Math.cos(PI*k/n))/2);
  const up = xs.slice().reverse().map(x => foilPt(sec, x, 1)), lo = xs.map(x => foilPt(sec, x, -1));
  if(half === 'u') return [foilPt(sec, b, 0), ...up, foilPt(sec, a, 0)];
  if(half === 'l') return [foilPt(sec, a, 0), ...lo, foilPt(sec, b, 0)];
  return [...up, ...lo.slice(1, -1)];
}
function foil(secs, a, b, half, mat, n=12){ return add(loftGeo(secs.map(s => foilRing(s, a, b, half, n)), half==='both', true), mat); }
const foilSurf = (secAt, side) => (u, xc) => { const sec = secAt(u); return [new V3(...foilPt(sec, xc, side)), sec.dt.clone().multiplyScalar(side)]; };

// =====================================================================
// FUSELAGE
// =====================================================================
const FUS = track([
  stn(0.62, .10, 2.00, 1.80),
  stn(0.95, .20, 2.11, 1.70),
  stn(1.50, .33, 2.29, 1.58),
  stn(2.20, .46, 2.53, 1.49),
  stn(2.90, .56, 2.74, 1.43),
  stn(3.40, .61, 2.86, 1.40, {pt:2.8}),
  stn(4.20, .65, 2.89, 1.38, {pt:3}),
  stn(5.20, .66, 2.92, 1.38, {pt:3, pb:3}),
  stn(6.00, .64, 2.98, 1.40, {pt:3, pb:3}),
  stn(7.50, .60, 3.00, 1.45, {pt:3, pb:3}),
  stn(9.50, .55, 2.96, 1.55, {pt:3, pb:3}),
  stn(11.5, .48, 2.92, 1.66, {pt:2.8, pb:3}),
  stn(13.0, .40, 2.84, 1.82, {pt:2.6, pb:2.8}),
  stn(14.2, .30, 2.74, 2.00),
  stn(15.0, .22, 2.66, 2.14),
  stn(15.42, .15, 2.60, 2.22),
]);
const fusS = trackSurf(FUS);
trackLoft(FUS, 0.62, 15.42, 110, 0, PI, 22, CAM).name = 'fuselage-top';
trackLoft(FUS, 0.62, 15.42, 110, PI, 2*PI, 22, BELLY).name = 'fuselage-belly';
// laser rangefinder window (Klen-PS) at the nose tip
{
  const r0 = [], r1 = [], n = 16;
  for(let j=0;j<n;j++){ const a = 2*PI*j/n; r0.push(sePt(X(0.50), {cz:0, zw:.055, yt:2.0, yb:1.89, ym:1.95, pt:2.2, pb:2.2}, a)); r1.push(sePt(X(0.63), Object.assign({}, FUS(0.63), {zw:.105}), a)); }
  add(loftGeo([r0, r1], true, true), GLASS).name = 'laser-window';
  trackLoft(FUS, 0.62, 0.70, 1, 0, 2*PI, 24, METAL, 1, false, 0.008);
}

// =====================================================================
// ENGINE NACELLES (R-195) with intakes and nozzles
// =====================================================================
const NAC = track([
  stn(4.70, .33, 2.36, 1.36, {cz:1.03, pt:2.6, pb:2.6}),
  stn(5.30, .42, 2.48, 1.27, {cz:1.00, pt:2.6, pb:2.6}),
  stn(6.50, .48, 2.55, 1.20, {cz:0.97, pt:2.6, pb:2.8}),
  stn(9.50, .48, 2.52, 1.22, {cz:0.94, pt:2.6, pb:2.8}),
  stn(11.8, .42, 2.40, 1.34, {cz:0.87, pt:2.4, pb:2.6}),
  stn(13.0, .35, 2.27, 1.50, {cz:0.81}),
  stn(13.62, .31, 2.20, 1.60, {cz:0.78, pt:2.2, pb:2.2}),
]);
const nacS = SIDES.map(sd => trackSurf(NAC, sd));
SIDES.forEach((sd, k) => {
  // open at the front: the hollow mouth reads as the intake duct
  const top = trackLoft(NAC, 4.70, 13.62, 70, 0, PI, 18, CAM, sd, false); top.name = 'nacelle-top';
  const bot = trackLoft(NAC, 4.70, 13.62, 70, PI, 2*PI, 18, BELLY, sd, false); bot.name = 'nacelle-bottom';
  const f = NAC(4.70);
  // intake lip (oval torus)
  const lip = add(new THREE.TorusGeometry(1, 0.09, 8, 28), CAM, X(4.72), f.ym, f.cz*sd);
  lip.rotation.y = PI/2; lip.scale.set(f.zw, (f.yt-f.yb)/2, 1);
  lip.geometry.scale(1, 1, 1);
  // compressor face deep in the duct
  const cf = NAC(5.22);
  const face = add(cyl(1, 1, 0.04, 24), DARK, X(5.22), cf.ym, cf.cz*sd); face.rotation.z = PI/2; face.scale.set(cf.zw*0.9, 1, (cf.yt-cf.yb)/2*0.9);
  face.scale.set((cf.yt-cf.yb)/2*0.88, 1, cf.zw*0.85);
  const spin = latheX([[0.001,0.16],[0.06,0.12],[0.12,0.04],[0.13,0]], 14, METAL, X(5.20), cf.ym, cf.cz*sd);
  for(let i=0;i<12;i++){ // inlet guide vanes
    const a = i/12*2*PI, v = add(box(0.03, 0.34, 0.05, 0.005), STEEL, X(5.18), cf.ym + Math.sin(a)*0.25, cf.cz*sd + Math.cos(a)*0.22);
    v.rotation.x = -(a - PI/2); v.scale.y = 1;
  }
  // boundary-layer splitter plate + its standoffs
  const spl = add(box(0.55, 0.92, 0.025, 0.008), PANEL, X(4.95), f.ym, sd*0.675);
  [[2.1],[1.6]].forEach(([y]) => add(box(0.3, 0.05, 0.05, 0.008), METAL, X(5.05), y, sd*0.66));
  // nozzle
  const ne = NAC(13.62), ny = ne.ym, nz = ne.cz*sd;
  const noz = latheX([[0.27,0],[0.29,0.12],[0.31,0.34]], 20, BURNT, X(13.95), ny, nz); noz.name = 'nozzle';
  const inner = latheX([[0.001,0.05],[0.25,0.06],[0.25,0.30]], 20, HOT, X(13.92), ny, nz);
  latheX([[0.001,0.0],[0.08,0.10],[0.10,0.22]], 12, METAL, X(13.86), ny, nz); // exhaust centre body
  [13.66, 13.78].forEach(s => { const t = add(new THREE.TorusGeometry(0.305, 0.012, 6, 24), METAL, X(s), ny, nz); t.rotation.y = PI/2; });
});

// =====================================================================
// CANOPY / COCKPIT
// =====================================================================
const CAN = track([
  stn(3.38, .50, 2.89, 2.40, {pt:4, ym:2.62}),
  stn(3.96, .50, 3.36, 2.40, {pt:4, ym:2.62}),
  stn(4.50, .495, 3.44, 2.40, {pt:3.6, ym:2.62}),
  stn(5.10, .465, 3.38, 2.40, {pt:3.4, ym:2.62}),
  stn(5.45, .41, 3.22, 2.40, {pt:3.2, ym:2.64}),
]);
const canS = trackSurf(CAN);
trackLoft(CAN, 3.38, 3.96, 6, 0, PI, 20, GLASS).name = 'windscreen';
trackLoft(CAN, 3.98, 5.42, 14, 0, PI, 20, GLASS).name = 'canopy-hood';
// metal rear canopy fairing blending into the spine
const SPN = track([
  stn(5.38, .42, 3.24, 2.40, {pt:3.2, ym:2.66}),
  stn(6.10, .36, 3.15, 2.40, {pt:3, ym:2.70}),
  stn(7.00, .27, 3.05, 2.40, {pt:2.6, ym:2.75}),
  stn(8.40, .16, 2.99, 2.40, {pt:2.4, ym:2.80}),
]);
trackLoft(SPN, 5.38, 8.40, 16, 0, PI, 18, CAM).name = 'spine-fairing';
const spnS = trackSurf(SPN);
// canopy frames
[[3.40, 0.06],[3.95, 0.07],[4.75, 0.045],[5.40, 0.06]].forEach(([s, w]) => {
  trackLoft(CAN, s, s+w, 1, 0.02, PI-0.02, 18, CAM, 1, true, 0.014);
});
SIDES.forEach(sd => {
  add(box(2.05, 0.05, 0.05, 0.01), CAM, X(4.42), 2.73, sd*0.5);          // canopy sill rails
  // windscreen front-panel frame posts
  const A = sePt(X(3.40), CAN(3.40), sd>0?0.62:PI-0.62), B = sePt(X(3.96), CAN(3.96), sd>0?0.62:PI-0.62);
  bar(0.035, 0.03, [A[0],A[1]+0.012,A[2]], [B[0],B[1]+0.012,B[2]], CAM);
});
// rear-view periscope on the hood
{
  const g = putG(canS, 4.25, PI/2, 0.0);
  add(box(0.16, 0.05, 0.10, 0.01), CAM, 0, 0.02, 0, g);
  add(cyl(0.025, 0.03, 0.10, 8), STEEL, 0, 0.09, 0, g);
  add(box(0.12, 0.07, 0.11, 0.012), CAM, 0, 0.17, 0, g);
  add(box(0.01, 0.05, 0.08, 0.003), GLASS, -0.061, 0.17, 0, g);
}
// cockpit interior: K-36L seat, panel, HUD
{
  add(box(0.5, 0.5, 0.5, 0.03), SEAT, X(4.95), 2.85, 0);
  add(box(0.18, 0.62, 0.48, 0.03), SEAT, X(5.18), 3.0, 0);                 // seat back
  add(box(0.22, 0.22, 0.42, 0.03), SEAT, X(5.16), 3.27, 0);                // head box
  add(box(0.4, 0.06, 0.4, 0.02), SEATCUSH, X(4.95), 3.12, 0);
  add(box(0.06, 0.45, 0.36, 0.02), SEATCUSH, X(5.08), 3.05, 0);
  add(box(0.08, 0.06, 0.08, 0.01), M(0xe2c23a), X(5.07), 3.42, 0.12);       // firing handle
  add(box(0.3, 0.32, 0.85, 0.02), INSTR, X(4.05), 2.88, 0);                 // instrument panel
  add(box(0.22, 0.06, 0.8, 0.02), CAM, X(3.98), 3.06, 0);                   // coaming
  add(box(0.04, 0.16, 0.2, 0.01), STEEL, X(3.92), 3.14, 0);                 // HUD
  add(box(0.012, 0.13, 0.18, 0.003), GLASS, X(3.95), 3.24, 0).rotation.z = 0.35;
  rod(0.015, [X(4.55), 2.7, 0], [X(4.55), 3.0, 0], DARK, 6);                // stick
}

// =====================================================================
// WING (high, tapered, 20 deg LE sweep, -2.5 deg anhedral)
// =====================================================================
const W = {s0:6.60, c0:3.40, y0:2.62, z1:7.0, s1:6.60+7.0*Math.tan(20*PI/180), c1:1.34, y1:2.62-7.0*Math.tan(2.5*PI/180), t0:0.11, t1:0.085};
const wsec = z => { const f = Math.abs(z)/W.z1; return {P:[X(lerp(W.s0, W.s1, f)), lerp(W.y0, W.y1, f), z], c:lerp(W.c0, W.c1, f), t:lerp(W.t0, W.t1, f), dc:new V3(-1,0,0), dt:new V3(0,1,0)}; };
const wingU = foilSurf(wsec, 1), wingL = foilSurf(wsec, -1);
const wingY = (z, xc, side) => foilPt(wsec(z), xc, side)[1];
const wingXs = (z, xc) => lerp(W.s0, W.s1, Math.abs(z)/W.z1) + xc*wsec(z).c; // station of chord point
function wpiece(z0, z1, a, b, sd, matU=CAM, matL=BELLY){
  foil([wsec(sd*z0), wsec(sd*z1)], a, b, 'u', matU);
  foil([wsec(sd*z0), wsec(sd*z1)], a, b, 'l', matL);
}
SIDES.forEach(sd => {
  wpiece(0.30, 2.20, 0.00, 0.765, sd);
  wpiece(2.20, 7.00, 0.13, 0.765, sd);
  [[2.22,3.80],[3.82,5.40],[5.42,6.82]].forEach(([a,b]) => wpiece(a, b, 0.0, 0.145, sd));      // slats
  [[1.30,2.88],[2.90,4.40]].forEach(([a,b]) => wpiece(a, b, 0.75, 1.0, sd));                  // flaps
  wpiece(4.42, 6.82, 0.75, 1.0, sd);                                                           // aileron
});

// wing-tip pods with split "crocodile" airbrakes
const POD = track([
  stn(8.48, .09, .09, .09),
  stn(8.75, .15, .16, .15),
  stn(9.15, .18, .20, .19),
  stn(10.15, .18, .20, .19),
  stn(10.80, .14, .15, .14),
  stn(11.25, .05, .05, .05),
]);
SIDES.forEach(sd => {
  const yc = wingY(sd*7.0, 0, 0);
  const P = s => { const o = POD(s); return Object.assign({}, o, {cz:7.0, yt:yc+o.yt, yb:yc-o.yb, ym:yc}); };
  trackLoft(P, 8.48, 10.15, 14, 0, PI, 16, CAM, sd).name = 'tip-pod';
  trackLoft(P, 8.48, 10.15, 14, PI, 2*PI, 16, BELLY, sd);
  trackLoft(P, 10.15, 11.25, 8, 0.04, PI-0.04, 16, CAM, sd).name = 'airbrake-upper';
  trackLoft(P, 10.15, 11.25, 8, PI+0.04, 2*PI-0.04, 16, BELLY, sd).name = 'airbrake-lower';
  add(box(1.1, 0.018, 0.34, 0.004), DARK, X(10.7), yc, sd*7.0);           // petal split line
  const lens = add(new THREE.SphereGeometry(0.088, 14, 10, 0, PI*2, 0, PI/2), LENS, X(8.50), yc, sd*7.0); lens.rotation.z = -PI/2;
});

// =====================================================================
// FIN, RUDDER, TAILPLANE
// =====================================================================
const FIN = {y0:2.78, y1:4.70, s0:11.70, c0:3.30, s1:13.45, c1:1.42, t:0.085};
const fsec = y => { const f = (y-FIN.y0)/(FIN.y1-FIN.y0); return {P:[X(lerp(FIN.s0, FIN.s1, f)), y, 0], c:lerp(FIN.c0, FIN.c1, f), t:FIN.t, dc:new V3(-1,0,0), dt:new V3(0,0,1)}; };
foil([fsec(2.78), fsec(4.70)], 0, 0.70, 'both', CAM).name = 'fin';
[[3.0, 3.82],[3.84, 4.54]].forEach(([a,b]) => foil([fsec(a), fsec(b)], 0.70, 1.0, 'both', CAM).name = 'rudder');
foil([fsec(4.54), fsec(4.70)], 0.70, 1.0, 'both', CAM);
foil([fsec(2.78), fsec(3.0)], 0.70, 1.0, 'both', CAM);
const finS = [1,-1].map(sd => foilSurf(fsec, sd));
// dorsal fillet
foil([{P:[X(10.6), 2.86, 0], c:1.6, t:0.07, dc:new V3(-1,0,0), dt:new V3(0,0,1)}, {P:[X(11.75), 3.12, 0], c:0.6, t:0.07, dc:new V3(-1,0,0), dt:new V3(0,0,1)}], 0, 1, 'both', CAM);

const ST = {z0:0.15, z1:2.33, y0:2.36, s0:13.45, c0:1.90, s1:14.55, c1:0.85, t:0.08};
const ssec = z => { const f = (Math.abs(z)-ST.z0)/(ST.z1-ST.z0); return {P:[X(lerp(ST.s0, ST.s1, f)), ST.y0 + (Math.abs(z)-ST.z0)*Math.tan(5*PI/180), z], c:lerp(ST.c0, ST.c1, f), t:ST.t, dc:new V3(-1,0,0), dt:new V3(0,1,0)}; };
SIDES.forEach(sd => {
  foil([ssec(sd*0.15), ssec(sd*2.33)], 0, 0.68, 'u', CAM).name = 'stabiliser';
  foil([ssec(sd*0.15), ssec(sd*2.33)], 0, 0.68, 'l', BELLY);
  foil([ssec(sd*0.32), ssec(sd*2.28)], 0.68, 1.0, 'u', CAM).name = 'elevator';
  foil([ssec(sd*0.32), ssec(sd*2.28)], 0.68, 1.0, 'l', BELLY);
});

// =====================================================================
// LANDING GEAR
// =====================================================================
function wheel(cx, cy, cz, R, w, nTread, hubR){
  const g = new THREE.LatheGeometry([[R*0.62,-w/2],[R*0.9,-w/2],[R*0.985,-w*0.38],[R*0.985,w*0.38],[R*0.9,w/2],[R*0.62,w/2]].map(p => new THREE.Vector2(p[0], p[1])), 28);
  g.rotateX(PI/2);
  add(g, TYRE, cx, cy, cz).name = 'tyre';
  add(cyl(hubR, hubR, w*1.02, 18), HUB, cx, cy, cz).rotation.x = PI/2;
  add(cyl(hubR*0.45, hubR*0.5, w*1.1, 10), STEEL, cx, cy, cz).rotation.x = PI/2;
  for(let k=0;k<nTread;k++){
    const phi = -PI/2 + 2*PI*k/nTread;
    const b = add(box(2*PI*R/nTread*0.55, 0.024, w*0.72, 0.004), TYRE, cx + Math.cos(phi)*(R-0.012), cy + Math.sin(phi)*(R-0.012), cz);
    b.rotation.z = phi - PI/2;
  }
  for(let k=0;k<6;k++){ const a = k/6*2*PI; [1,-1].forEach(f => add(cyl(0.018,0.018,0.03,6), STEEL, cx + Math.cos(a)*hubR*0.72, cy + Math.sin(a)*hubR*0.72, cz + f*w*0.52).rotation.x = PI/2); }
}
// main gear (trailing-lever legs from the nacelles), wheels 840x360
SIDES.forEach(sd => {
  const zl = sd*0.96, zw = sd*1.27, sAx = 8.78, R = 0.42;
  const nb = NAC(8.25);
  rod(0.075, [X(8.25), nb.yb+0.12, zl], [X(8.25), 0.74, zl], STEEL, 12).name = 'main-leg';
  rod(0.05, [X(8.25), 0.98, zl], [X(8.25), 0.70, zl], STRUT, 10);
  bar(0.14, 0.12, [X(8.25), 0.74, zl], [X(sAx), R, zl], STEEL);                     // trailing lever
  rod(0.045, [X(8.05), 1.12, zl], [X(8.55), 0.60, zl], STEEL, 8);                   // shock absorber
  rod(0.03, [X(8.05), 1.12, zl], [X(8.30), 0.86, zl], STRUT, 8);
  rod(0.06, [X(sAx), R, zl], [X(sAx), R, zw], STEEL, 10);                           // axle
  add(cyl(0.2, 0.2, 0.05, 16), STEEL, X(sAx), R, sd*1.075).rotation.x = PI/2;        // brake
  wheel(X(sAx), R, zw, R, 0.36, 32, 0.23);
  // bay doors
  SIDES.forEach(e => { const z = nb.cz*sd + e*0.2; add(box(1.5, 0.27, 0.02, 0.006), BELLY, X(8.55), nb.yb-0.09, z); });
  add(box(0.7, 0.5, 0.02, 0.006), BELLY, X(8.30), 1.0, zl - sd*0.09);              // leg door
});
// nose gear (offset to port) with mudguard, wheel 660x200
{
  const z = -0.20, sAx = 5.42, R = 0.33, f = FUS(5.05);
  rod(0.06, [X(5.05), f.yb+0.1, z], [X(5.05), 0.62, z], STEEL, 12).name = 'nose-leg';
  rod(0.045, [X(5.05), 0.85, z], [X(5.05), 0.60, z], STRUT, 10);
  SIDES.forEach(e => bar(0.09, 0.04, [X(5.05), 0.62, z+e*0.135], [X(sAx), R, z+e*0.135], STEEL)); // fork levers
  rod(0.05, [X(5.05), 0.62, z-0.15], [X(5.05), 0.62, z+0.15], STEEL, 10);
  rod(0.035, [X(sAx), R, z-0.16], [X(sAx), R, z+0.16], STEEL, 8);
  wheel(X(sAx), R, z, R, 0.2, 24, 0.17);
  // mudguard: curved shell over the top and rear of the wheel
  const mrings = [];
  for(let i=0;i<=20;i++){ const ph = (40 + 190*i/20)*PI/180, c = Math.cos(ph), sn = Math.sin(ph);
    mrings.push([[X(sAx)+c*0.39, R+sn*0.39, z-0.16],[X(sAx)+c*0.42, R+sn*0.42, z-0.16],[X(sAx)+c*0.42, R+sn*0.42, z+0.16],[X(sAx)+c*0.39, R+sn*0.39, z+0.16]]); }
  add(loftGeo(mrings, true, true), paint(0x56603f, SM)).name = 'mudguard';
  SIDES.forEach(e => { rod(0.02, [X(5.05), 0.66, z+e*0.135], [X(sAx)+Math.cos(1.2)*0.4, R+Math.sin(1.2)*0.4, z+e*0.15], STEEL, 6); rod(0.018, [X(sAx), R, z+e*0.14], [X(sAx)+Math.cos(2.6)*0.4, R+Math.sin(2.6)*0.4, z+e*0.15], STEEL, 6); });
  // nose bay doors
  SIDES.forEach(e => add(box(1.2, 0.3, 0.02, 0.006), BELLY, X(4.95), f.yb-0.13, z+e*0.2));
}
// =====================================================================
// NOSE: air-data booms, gun, sensors
// =====================================================================
[[0.84*PI, 1.30, true],[0.12*PI, 1.30, false]].forEach(([a, s0, main]) => {
  const [P] = nrm(fusS, s0, a), y = P.y, z = P.z*0.92;
  rod(0.05, [X(s0+0.05), y, z], [X(s0-0.35), y, z], CAM, 10, 0.03).name = 'pitot-base';
  rod(0.022, [X(s0-0.35), y, z], [X(main?0.12:0.35), y, z], STEEL, 8).name = 'pitot-boom';
  rod(0.012, [X(main?0.12:0.35), y, z], [X(main?0.0:0.25), y, z], STEEL, 6);
  if(main) SIDES.forEach(e => { const v = add(box(0.07, 0.004, 0.05, 0.001), STEEL, X(0.45), y, z + e*0.035); });
  add(box(0.05, 0.05, 0.004, 0.001), STEEL, X(0.55), y + 0.035, z);
});
// GSh-30-2 twin cannon under the port nose
{
  const gy = 1.45, gz = -0.24;
  latheX([[0.001,-0.8],[0.08,-0.75],[0.11,-0.5],[0.115,0.5],[0.09,0.75],[0.05,0.82]], 14, CAM, X(3.1), gy, gz).name = 'gun-fairing';
  [[-0.045],[0.045]].forEach(([dz]) => {
    rod(0.032, [X(2.55), gy-0.02, gz+dz], [X(2.05), gy-0.02, gz+dz], DARK, 8).name = 'gun-barrel';
    const mz = add(cyl(0.04, 0.04, 0.06, 8), STEEL, X(2.06), gy-0.02, gz+dz); mz.rotation.z = PI/2;
  });
  add(box(0.5, 0.02, 0.12, 0.005), DARK, X(3.3), 1.36, gz);   // case ejection slot
}

// =====================================================================
// PYLONS AND STORES
// =====================================================================
function finGeo(rc, tc, span, sweep, th){
  const s = new THREE.Shape(); s.moveTo(0,0); s.lineTo(-rc,0); s.lineTo(-sweep-tc, span); s.lineTo(-sweep, span); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth:th, bevelEnabled:false}); g.translate(0, 0, -th/2); return g;
}
function fins(n, xLE, cy, cz, rb, rc, tc, span, sweep, mat, phase=PI/4, th=0.012){
  for(let i=0;i<n;i++){ const g = group(xLE, cy, cz); g.rotation.x = phase + i*2*PI/n; add(finGeo(rc, tc, span, sweep, th), mat, 0, rb-0.008, 0, g); }
}
function lugs(cx, top, cz, L){ [-L/2, L/2].forEach(d => add(box(0.07, 0.06, 0.05, 0.008), STEEL, cx+d, top+0.01, cz)); }
function fab500(cx, cy, cz){
  latheX([[0.001,-1.2],[0.12,-1.2],[0.15,-0.95],[0.2,-0.5],[0.2,0.62],[0.17,0.95],[0.1,1.15],[0.05,1.2],[0.001,1.21]], 20, BOMBG, cx, cy, cz).name = 'FAB-500';
  rod(0.025, [cx+1.2, cy, cz], [cx+1.3, cy, cz], STEEL, 8);
  const t = add(new THREE.TorusGeometry(0.155, 0.014, 6, 20), STEEL, cx+1.0, cy, cz); t.rotation.y = PI/2;
  fins(4, cx-0.75, cy, cz, 0.15, 0.48, 0.3, 0.2, 0.12, BOMBG);
  const b = add(new THREE.TorusGeometry(0.2, 0.008, 4, 24), M(0xc9b23a), cx+0.4, cy, cz); b.rotation.y = PI/2;
  lugs(cx, cy+0.2, cz, 0.5);
}
function kh29(cx, cy, cz){
  latheX([[0.001,-1.95],[0.14,-1.95],[0.19,-1.75],[0.19,1.55],[0.17,1.7],[0.12,1.8]], 20, KH29, cx, cy, cz).name = 'Kh-29L';
  add(new THREE.SphereGeometry(0.12, 14, 8, 0, 2*PI, 0, PI/2), GLASS, cx+1.8, cy, cz).rotation.z = -PI/2;
  add(cyl(0.12, 0.12, 0.03, 14), STEEL, cx+1.8, cy, cz).rotation.z = PI/2;
  fins(4, cx+1.35, cy, cz, 0.18, 0.32, 0.1, 0.17, 0.2, KH29);
  fins(4, cx-0.85, cy, cz, 0.18, 0.85, 0.42, 0.36, 0.42, KH29);
  fins(4, cx-1.5, cy, cz, 0.18, 0.3, 0.2, 0.12, 0.08, KH29, PI/4, 0.01);
  latheX([[0.09,-0.05],[0.11,0]], 12, HOT, cx-1.95, cy, cz);
  add(new THREE.TorusGeometry(0.19, 0.008, 4, 24), M(0xc9b23a), cx+0.9, cy, cz).rotation.y = PI/2;
}
function kh25(cx, cy, cz){
  latheX([[0.001,-1.85],[0.1,-1.85],[0.1375,-1.65],[0.1375,1.45],[0.12,1.62],[0.08,1.75]], 18, KH25, cx, cy, cz).name = 'Kh-25ML';
  add(new THREE.SphereGeometry(0.08, 12, 8, 0, 2*PI, 0, PI/2), GLASS, cx+1.75, cy, cz).rotation.z = -PI/2;
  fins(4, cx+1.3, cy, cz, 0.13, 0.28, 0.08, 0.14, 0.18, KH25);
  fins(4, cx-1.15, cy, cz, 0.13, 0.55, 0.25, 0.25, 0.28, KH25);
  latheX([[0.07,-0.04],[0.09,0]], 12, HOT, cx-1.85, cy, cz);
  add(new THREE.TorusGeometry(0.138, 0.007, 4, 20), M(0x3f5a2e), cx+0.3, cy, cz).rotation.y = PI/2;
}
function r73(cx, cy, cz){
  latheX([[0.001,-1.45],[0.07,-1.45],[0.085,-1.3],[0.085,1.15],[0.07,1.3],[0.04,1.4]], 14, R73, cx, cy, cz).name = 'R-73';
  add(new THREE.SphereGeometry(0.042, 10, 6, 0, 2*PI, 0, PI/2), GLASS, cx+1.4, cy, cz).rotation.z = -PI/2;
  fins(4, cx+1.05, cy, cz, 0.08, 0.16, 0.05, 0.09, 0.08, R73);
  fins(4, cx+0.8, cy, cz, 0.08, 0.2, 0.08, 0.11, 0.1, R73, 0);
  fins(4, cx-1.0, cy, cz, 0.08, 0.42, 0.2, 0.15, 0.2, R73);
}
const tubePos = []; tubePos.push([0,0]);
for(let i=0;i<6;i++) tubePos.push([Math.cos(i/6*2*PI)*0.098, Math.sin(i/6*2*PI)*0.098]);
for(let i=0;i<13;i++) tubePos.push([Math.cos(i/13*2*PI+0.2)*0.19, Math.sin(i/13*2*PI+0.2)*0.19]);
function b8(cx, cy, cz){
  latheX([[0.001,-1.375],[0.2,-1.375],[0.24,-1.2],[0.26,-0.95],[0.26,1.1],[0.25,1.3],[0.235,1.375],[0.001,1.375]], 24, B8, cx, cy, cz).name = 'B-8M1';
  tubePos.forEach(([a, b]) => {
    const t = add(cyl(0.037, 0.037, 0.06, 10), DARK, cx+1.39, cy+a, cz+b); t.rotation.z = PI/2;
    latheX([[0.03,0],[0.022,0.03],[0.001,0.06]], 8, M(0x7d806f), cx+1.41, cy+a, cz+b);
    const e = add(cyl(0.034, 0.034, 0.02, 8), HOT, cx-1.378, cy+a*0.9, cz+b*0.9); e.rotation.z = PI/2;
  });
  [0.8, -0.7].forEach(d => add(new THREE.TorusGeometry(0.262, 0.012, 5, 28), STEEL, cx+d, cy, cz).rotation.y = PI/2);
  lugs(cx, cy+0.26, cz, 0.5);
}
const LOAD = [[1.95,'fab'],[2.85,'kh29'],[3.75,'b8'],[4.65,'kh25'],[5.55,'b8'],[6.35,'r73']];
SIDES.forEach(sd => LOAD.forEach(([za, type]) => {
  const z = sd*za, sec = wsec(z), small = type === 'r73';
  const pc = small ? 1.1 : Math.min(1.85, sec.c*0.72), sLE = wingXs(z, small ? 0.12 : 0.1);
  const yTop = wingY(z, 0.4, 0), yBot = wingY(z, 0.4, -1) - (small ? 0.16 : 0.3);
  const pyl = foil([{P:[X(sLE+0.12), yBot, z], c:pc-0.12, t:0.13, dc:new V3(-1,0,0), dt:new V3(0,0,1)},
                    {P:[X(sLE), yTop, z], c:pc, t:0.13, dc:new V3(-1,0,0), dt:new V3(0,0,1)}], 0, 1, 'both', BELLY, 10);
  pyl.name = 'pylon';
  const cx = X(sLE + pc*0.5);
  if(type === 'fab'){ const cy = yBot-0.19; fab500(cx+0.1, cy, z); }
  if(type === 'b8'){ const cy = yBot-0.25; b8(cx+0.2, cy, z); }
  if(type === 'kh29'){ add(box(1.6, 0.12, 0.16, 0.02), STEEL, cx, yBot-0.05, z); kh29(cx+0.35, yBot-0.29, z); }
  if(type === 'kh25'){ add(box(1.7, 0.1, 0.12, 0.02), STEEL, cx, yBot-0.04, z); kh25(cx+0.3, yBot-0.22, z); }
  if(type === 'r73'){ add(box(1.3, 0.08, 0.1, 0.015), STEEL, cx, yBot-0.03, z); r73(cx+0.25, yBot-0.15, z); }
  // sway braces for hung stores
  if(type === 'fab' || type === 'b8'){
    const r = type === 'fab' ? 0.2 : 0.26, cy = yBot - (type === 'fab' ? 0.19 : 0.25);
    [-0.35, 0.35].forEach(dx => SIDES.forEach(e => rod(0.014, [cx+dx, yBot+0.01, z+e*0.05], [cx+dx, cy+r*0.75, z+e*r*0.62], STEEL, 6)));
  }
}));

// =====================================================================
// TAIL CONE: brake-chute container, EW antenna
// =====================================================================
{
  const e = FUS(15.42);
  add(new THREE.SphereGeometry(0.16, 14, 8, 0, 2*PI, 0, PI/2), DIEL, X(15.42), e.ym, 0).rotation.z = PI/2;
  SIDES.forEach(sd => add(box(0.9, 0.012, 0.012, 0.002), DARK, X(14.95), FUS(14.95).ym + 0.02, sd*0.2));
  add(box(0.06, 0.04, 0.05, 0.01), LENS, X(15.2), FUS(15.2).yt + 0.01, 0);
}
// =====================================================================
// DETAIL: panels with fasteners, panel lines, vents, lights, antennas
// =====================================================================
const LINE = M(0x3f3d33, {flatShading:false, side:DS});
const fusSide = SIDES.map(sd => trackSurf(FUS, sd));
const SCREW = M(0x6e6853, {flatShading:false}), SCREWB = M(0x8496a3, {flatShading:false});
const screwGeo = cyl(0.016, 0.016, 0.014, 6);
function panel(fn, u0, u1, v0, v1, mat=PANEL, spacing=0.16){
  patch(fn, u0, u1, v0, v1, 0.007, 0.014, mat, 4, 4);
  const edge = (ua, va, ub, vb) => {
    const A = fn(ua, va)[0], B = fn(ub, vb)[0], n = Math.max(2, Math.round(A.distanceTo(B)/spacing));
    for(let i=0;i<n;i++){ const t = (i+0.5)/n; put(screwGeo, mat === BELLY ? SCREWB : SCREW, fn, lerp(ua, ub, t), lerp(va, vb, t), 0.013); }
  };
  const du = (u1-u0)*0.06, dv = (v1-v0)*0.08;
  edge(u0+du, v0+dv, u1-du, v0+dv); edge(u0+du, v1-dv, u1-du, v1-dv);
  edge(u0+du, v0+dv*2.5, u0+du, v1-dv*2.5); edge(u1-du, v0+dv*2.5, u1-du, v1-dv*2.5);
}
function band(F, s, a0, a1, zs=1, w=0.022){ trackLoft(F, s, s+w, 1, a0, a1, 24, LINE, zs, false, 0.005); }

// panel lines (fuselage / nacelles / tail cone)
[1.05, 1.85, 2.65].forEach(s => band(FUS, s, 0, 2*PI));
[11.0, 12.2, 13.3].forEach(s => band(FUS, s, 0.35, PI-0.35));
[14.0, 14.75].forEach(s => band(FUS, s, 0, 2*PI));
[6.3, 7.9, 9.5, 11.1, 12.6].forEach(s => SIDES.forEach(sd => band(NAC, s, -PI*0.45, PI*0.6, sd)));
[6.5, 7.6].forEach(s => band(SPN, s, 0.1, PI-0.1));

SIDES.forEach((sd, k) => {
  const F = fusSide[k], N = nacS[k];
  // nose
  panel(F, 1.15, 1.75, 0.15, 0.85);
  panel(F, 1.95, 2.55, 0.10, 0.80);
  panel(F, 2.75, 3.30, 0.05, 0.55, CAM);
  panel(F, 1.15, 1.75, -0.85, -0.15, BELLY);
  panel(F, 1.95, 2.55, -0.75, -0.10, BELLY);
  panel(F, 1.2, 1.8, -1.45, -1.0, BELLY);
  panel(F, 2.80, 3.35, -0.55, -0.10, CAM);
  panel(F, 3.55, 4.45, -0.20, 0.10, CAM);           // cockpit side armour panel
  // rear fuselage top and tail cone
  panel(F, 11.15, 12.05, 0.85, 1.35, CAM);
  panel(F, 12.35, 13.15, 0.80, 1.30, CAM);
  panel(F, 14.05, 14.65, 0.05, 0.60, CAM);
  panel(F, 14.05, 14.65, -0.60, -0.05, BELLY);
  panel(F, 13.25, 13.85, 0.15, 0.62, CAM);
  panel(F, 14.85, 15.25, -0.5, 0.25, CAM);
  // nacelles: above and below the team stripe
  [[5.5,6.2],[6.45,7.7],[8.0,9.3],[9.7,10.9],[11.3,12.4]].forEach(([a,b], i) => {
    panel(N, a, b, 0.42, 0.95, i%2 ? PANEL : CAM);
    panel(N, a, b, -0.95, -0.28, i%2 ? BELLY : PANEL);
  });
  [[5.6,6.8],[7.2,8.0],[9.6,10.8],[11.2,12.3]].forEach(([a,b]) => panel(N, a, b, -2.0, -1.45, BELLY));
  [[9.7,10.6],[11.0,11.8]].forEach(([a,b]) => panel(N, a, b, -1.35, -1.05, BELLY));  // nacelle undersides
  // spine
  panel(spnS, 6.0, 6.45, sd > 0 ? 0.35 : PI-1.05, sd > 0 ? 1.05 : PI-0.35, CAM);
  // wings: access panels on the upper and lower skins
  const WU = wingU, WL = wingL;
  [[1.5,2.4,0.22,0.48],[2.7,3.6,0.24,0.5],[3.9,4.8,0.26,0.52],[5.1,5.9,0.28,0.52],[6.1,6.7,0.3,0.5]].forEach(([a,b,c,d]) => {
    panel(WU, sd*a, sd*b, c, d, CAM);
    panel(WL, sd*a, sd*b, c+0.05, d+0.05, BELLY);
  });
  [[2.0,3.2,0.58,0.7],[3.6,4.9,0.58,0.7],[5.2,6.4,0.58,0.7],[1.5,2.3,0.08,0.18]].forEach(([a,b,c,d]) => panel(WL, sd*a, sd*b, c, d, BELLY));
  // tailplane panels
  const SU = foilSurf(ssec, 1), SL = foilSurf(ssec, -1);
  panel(SU, sd*0.7, sd*1.4, 0.15, 0.5, CAM); panel(SU, sd*1.55, sd*2.05, 0.18, 0.5, CAM);
  panel(SL, sd*0.8, sd*1.6, 0.18, 0.5, BELLY);
  [[2.0,3.2,0.55,0.70],[3.6,4.9,0.55,0.70],[5.2,6.5,0.55,0.70]].forEach(([a,b,c,d]) => panel(WU, sd*a, sd*b, c, d, CAM));
  // fin panels
  panel(finS[k], 3.05, 3.50, 0.12, 0.45, CAM);
  panel(finS[k], 3.58, 3.88, 0.15, 0.5, CAM);
  panel(finS[k], 4.32, 4.55, 0.2, 0.5, CAM);
});

// ----- flare dispensers (UV-26): two on each nacelle top, two each side of the tail cone -----
const HOLE = M(0x161616), holeGeo = cyl(0.022, 0.022, 0.02, 7);
function dispenser(fn, s, a, F){
  const g = putG(fn, s, a, 0.0, F);
  add(box(0.80, 0.07, 0.28, 0.012), PANEL, 0, 0.0, 0, g);
  for(let i=0;i<8;i++) for(let j=0;j<4;j++) add(holeGeo, HOLE, -0.315 + i*0.09, 0.033, -0.1 + j*0.0667, g);
}
SIDES.forEach((sd, k) => {
  dispenser(nacS[k], 10.95, 1.72); dispenser(nacS[k], 11.85, 1.72);
  dispenser(fusSide[k], 13.95, 0.62); dispenser(fusSide[k], 14.75, 0.55);
});

// ----- cooling scoops and louvre grilles on the nacelles -----
function scoop(fn, s, a){
  const g = putG(fn, s, a, 0);
  add(box(0.34, 0.07, 0.14, 0.015), CAM, 0, 0.02, 0, g);
  add(box(0.02, 0.05, 0.11, 0.004), HOLE, 0.165, 0.025, 0, g);
}
function louvre(fn, s, a){
  const g = putG(fn, s, a, 0);
  add(box(0.5, 0.03, 0.24, 0.006), METAL, 0, 0.0, 0, g);
  for(let i=0;i<6;i++){ const l = add(box(0.03, 0.03, 0.2, 0.003), DARK, -0.19 + i*0.076, 0.02, 0, g); l.rotation.z = 0.5; }
}
SIDES.forEach((sd, k) => {
  [7.0, 8.6, 10.2].forEach(s => scoop(nacS[k], s, 1.15));
  [6.0, 12.75].forEach(s => scoop(nacS[k], s, -0.15));
  louvre(nacS[k], 12.0, -0.55); louvre(nacS[k], 12.7, -0.6); louvre(nacS[k], 12.9, -1.6);
  scoop(fusSide[k], 3.9, -0.6);
});

// ----- lights -----
SIDES.forEach((sd, k) => {
  const yc = wingY(sd*7.0, 0, 0);
  add(box(0.16, 0.06, 0.04, 0.01), sd > 0 ? NAVG : NAVR, X(9.7), yc+0.02, sd*7.17);
  add(box(0.1, 0.04, 0.03, 0.01), LENS, X(10.9), yc, sd*7.12);
  const ll = put(cyl(0.07, 0.07, 0.03, 12), LENS, nacS[k], 6.1, -1.75, 0.01); // landing light
  put(cyl(0.085, 0.085, 0.02, 12), METAL, nacS[k], 6.1, -1.75, 0.0);
});
put(new THREE.SphereGeometry(0.06, 10, 6, 0, 2*PI, 0, PI/2), NAVR, spnS, 7.9, PI/2, 0);
put(new THREE.SphereGeometry(0.06, 10, 6, 0, 2*PI, 0, PI/2), NAVR, fusS, 9.0, 1.5*PI, 0);

// ----- antennas -----
function blade(fn, s, a, h=0.28, mat=DIEL){
  const g = putG(fn, s, a, 0);
  add(box(0.24, 0.025, 0.08, 0.008), METAL, 0, 0, 0, g);
  const sh = new THREE.Shape(); sh.moveTo(0.1,0); sh.lineTo(-0.12,0); sh.lineTo(-0.16,h); sh.lineTo(-0.07,h); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, {depth:0.02, bevelEnabled:false}); bg.translate(0,0,-0.01);
  add(bg, mat, 0, 0.005, 0, g);
}
blade(spnS, 8.1, PI/2, 0.3); blade(fusS, 10.4, PI/2, 0.26); blade(fusS, 12.6, PI/2, 0.2);
blade(fusS, 7.0, 1.5*PI, 0.3); blade(fusS, 10.2, 1.5*PI, 0.22); blade(fusS, 3.0, 1.5*PI, 0.18);
// three-rod IFF antenna under the nose
{
  const g = putG(fusS, 1.7, 1.5*PI, 0);
  add(box(0.2, 0.03, 0.1, 0.008), METAL, 0, 0, 0, g);
  [-0.06, 0, 0.06].forEach(dx => add(cyl(0.008, 0.008, 0.2, 5), STEEL, dx, 0.1, 0, g));
}
// RWR / Pastel EW antennas on the fin tip and tail cone
{
  const ft = fsec(4.70);
  latheX([[0.001,0.0],[0.07,0.12],[0.08,0.3],[0.075,0.42],[0.001,0.5]], 12, DIEL, ft.P[0]-0.32, 4.70, 0).name = 'rwr-fore';
  latheX([[0.001,0.0],[0.06,0.1],[0.07,0.32],[0.001,0.42]], 12, DIEL, ft.P[0]-ft.c-0.06, 4.695, 0).name = 'rwr-aft';
  SIDES.forEach((sd, k) => {
    put(new THREE.SphereGeometry(0.07, 10, 6, 0, 2*PI, 0, PI/2), DIEL, fusSide[k], 15.05, 0.1, 0);
    put(new THREE.SphereGeometry(0.06, 10, 6, 0, 2*PI, 0, PI/2), DIEL, fusSide[k], 0.95, 0.3, 0);  // laser warning
  });
}
// dielectric panels: radio compass on the spine, radio altimeter under the belly
patch(spnS, 6.9, 7.6, PI/2-0.5, PI/2+0.5, 0.006, 0.012, DIEL);
patch(fusS, 8.0, 8.4, 1.5*PI-0.25, 1.5*PI+0.25, 0.006, 0.012, DIEL);
patch(fusS, 8.6, 9.0, 1.5*PI-0.25, 1.5*PI+0.25, 0.006, 0.012, DIEL);

// ----- static dischargers -----
function wick(A, dir){ rod(0.008, A, [A[0]+dir[0], A[1]+dir[1], A[2]+dir[2]], DARK, 5); }
SIDES.forEach(sd => {
  [4.8, 5.7, 6.5].forEach(z => { const P = foilPt(wsec(sd*z), 0.985, 0); wick(P, [-0.14, 0, 0]); });
  const yc = wingY(sd*7.0, 0, 0);
  [0.05, -0.05].forEach(dy => wick([X(11.2), yc+dy, sd*7.0], [-0.16, dy, 0]));
  [1.4, 2.2].forEach(z => { const P = foilPt(ssec(sd*z), 0.98, 0); wick(P, [-0.13, 0, 0]); });
});
[3.6, 4.1, 4.5].forEach(y => { const P = foilPt(fsec(y), 0.98, 0); wick(P, [-0.14, 0, 0]); });

// ----- flap-track and aileron-hinge fairings under the wing -----
SIDES.forEach(sd => {
  [1.75, 2.55, 3.35, 4.1].forEach(za => {
    const z = sd*za, sec = wsec(z), y = wingY(z, 0.75, -1);
    latheX([[0.001,-0.45],[0.05,-0.35],[0.07,0],[0.05,0.4],[0.001,0.55]], 10, BELLY, X(wingXs(z, 0.78)), y-0.03, z).name = 'flap-track';
    rod(0.018, [X(wingXs(z, 0.7)), y-0.05, z], [X(wingXs(z, 0.9)), y-0.01, z], STEEL, 6);
  });
  [4.9, 5.75, 6.5].forEach(za => { const z = sd*za; add(box(0.3, 0.06, 0.05, 0.01), BELLY, X(wingXs(z, 0.77)), wingY(z, 0.77, -1)-0.015, z); });
  // aileron trim tab + rudder/elevator style hinge line strips
  foil([wsec(sd*5.0), wsec(sd*5.8)], 0.92, 1.0, 'u', PANEL, 4);
  // wing-root fillet/fairing strip on the upper skin
  [1.7, 2.6].forEach(za => add(box(0.06, 0.03, 0.06, 0.008), STEEL, X(wingXs(sd*za, 0.75)), wingY(sd*za, 0.75, 1)+0.0, sd*za));
});
foil([fsec(3.2), fsec(3.6)], 0.93, 1.0, 'both', PANEL, 4);    // rudder trim tab
SIDES.forEach(sd => foil([ssec(sd*0.9), ssec(sd*1.6)], 0.92, 1.0, 'u', PANEL, 4));

// ----- boarding ladder (port side, deployed) and steps -----
{
  const z0 = -0.55, top = 2.25, s0 = 4.35;
  SIDES.forEach(e => rod(0.022, [X(s0+e*0.17), top, z0-0.03], [X(s0+e*0.17), 0.22, z0-0.38], METAL, 6));
  for(let i=0;i<7;i++){ const t = i/6, y = lerp(0.3, top-0.15, t), z = lerp(z0-0.37, z0-0.05, t); rod(0.016, [X(s0-0.17), y, z], [X(s0+0.17), y, z], STEEL, 6); }
  SIDES.forEach(e => add(box(0.06, 0.08, 0.1, 0.01), STEEL, X(s0+e*0.17), top, -0.6));
  [[3.0, 2.25],[3.4, 2.55]].forEach(([s, y]) => { const [P] = nrm(fusSide[1], s, 0.15); add(box(0.18, 0.04, 0.05, 0.01), DARK, P.x, y, P.z - 0.01); });
}

// ----- gear extras: torque links, door rods, taxi light -----
SIDES.forEach(sd => {
  const zl = sd*0.96;
  bar(0.05, 0.03, [X(8.15), 0.98, zl], [X(8.35), 0.78, zl], STEEL);
  rod(0.012, [X(8.25), 1.2, zl+sd*0.06], [X(8.6), 0.5, zl+sd*0.08], DARK, 5);          // brake line
  const nb = NAC(8.55);
  SIDES.forEach(e => rod(0.015, [X(8.55), nb.yb+0.03, nb.cz*sd + e*0.12], [X(8.55), nb.yb-0.16, nb.cz*sd + e*0.19], STEEL, 5));
});
{
  const z = -0.2;
  bar(0.04, 0.03, [X(4.95), 0.92, z+0.07], [X(5.15), 0.72, z+0.07], STEEL);
  add(box(0.1, 0.1, 0.1, 0.015), STEEL, X(4.95), 1.0, z);
  add(cyl(0.045, 0.045, 0.03, 10), LENS, X(4.89), 1.0, z).rotation.z = PI/2;
}

// ----- tactical number (team colour, 7-segment digits) on both nose sides -----
{
  // segment endpoints in digit space (x right, y up), digit 0..1 wide, 0..1 tall
  const SEG = {a:[0,1,1,1], b:[1,1,1,0.5], c:[1,0.5,1,0], d:[0,0,1,0], e:[0,0.5,0,0], f:[0,1,0,0.5], g:[0,0.5,1,0.5]};
  const DIG = {'0':'abcdef','7':'abc'};
  SIDES.forEach((sd, k) => {
    ['0','7'].forEach((ch, i) => {
      for(const sg of DIG[ch]){
        const [x0,y0,x1,y1] = SEG[sg], W0 = 0.2, H0 = 0.34;
        const r = i*0.3 + (x0+x1)/2*W0;                    // reading position (left to right)
        const s = sd > 0 ? 2.62 - r : 2.12 + r;             // starboard reads aft->fwd, port fwd->aft
        const y = 2.10 + (y0+y1)/2*H0 - H0/2, horiz = y0 === y1;
        const [P, N] = nrm(fusSide[k], s, 0.12);
        const m = add(box(horiz ? 0.17 : 0.04, horiz ? 0.04 : 0.16, 0.012, 0.004), TEAM, P.x, y, P.z + sd*0.004);
        m.rotation.y = -sd*Math.atan2(N.x, Math.abs(N.z));
      }
    });
  });
}

// ----- team-colour markings -----
SIDES.forEach((sd, k) => {
  // segmented band along each nacelle side (the visible fuselage side) and the nose
  [[5.6,6.3],[6.45,7.15],[7.3,8.0],[8.15,8.85],[9.0,9.7],[9.85,10.55],[10.7,11.4],[11.55,12.25],[12.4,13.0]].forEach(([a,b]) => patch(nacS[k], a, b, 0.03, 0.27, 0.012, 0.016, TEAM, 3, 3).name = 'team-stripe');
  [[3.6,4.15],[4.25,4.6]].forEach(([a,b]) => patch(fusSide[k], a, b, 0.25, 0.42, 0.012, 0.016, TEAM, 3, 3).name = 'team-stripe');
  // band on each side of the fin
  patch(finS[k], 3.98, 4.22, 0.02, 0.69, 0.009, 0.014, TEAM, 3, 6).name = 'team-fin';
  // wing-tip pod bands
  const yc = wingY(sd*7.0, 0, 0);
  const P = s => { const o = POD(s); return Object.assign({}, o, {cz:7.0, yt:yc+o.yt, yb:yc-o.yb, ym:yc}); };
  trackLoft(P, 9.3, 9.55, 1, 0, 2*PI, 20, TEAM, sd, false, 0.008);
});
// ----- more fine detail -----
SIDES.forEach((sd, k) => {
  // turbine blades visible in each exhaust
  const ne = NAC(13.62), ny = ne.ym, nz = ne.cz*sd;
  for(let i=0;i<16;i++){ const a = i/16*2*PI, b = add(box(0.02, 0.17, 0.05, 0.003), STEEL, X(13.9), ny + Math.sin(a)*0.15, nz + Math.cos(a)*0.15); b.rotation.x = PI/2 - a; b.rotation.y = 0.4; }
  // extra inlet guide vanes (struts)
  const cf = NAC(5.22);
  for(let i=0;i<6;i++){ const a = (i+0.5)/6*2*PI, v = add(box(0.02, 0.3, 0.07, 0.004), METAL, X(5.24), cf.ym + Math.sin(a)*0.27, cf.cz*sd + Math.cos(a)*0.2); v.rotation.x = PI/2 - a; }
  // rudder / elevator hinge fairings
  [0.8, 1.5, 2.1].forEach(za => { const z = sd*za, P = foilPt(ssec(z), 0.68, -1); add(box(0.2, 0.05, 0.04, 0.01), BELLY, P[0], P[1]-0.01, z); });
});
[3.3, 3.95, 4.4].forEach(y => { const P = foilPt(fsec(y), 0.70, 0); add(box(0.22, 0.05, 0.13, 0.01), CAM, P[0], y, 0); });
// cockpit instruments
for(let i=0;i<5;i++) for(let j=0;j<3;j++){ const g = add(cyl(0.045, 0.045, 0.02, 10), M(0x111314), X(3.89), 2.78 + j*0.1, -0.3 + i*0.15); g.rotation.z = PI/2; }
SIDES.forEach(sd => { add(box(0.7, 0.12, 0.14, 0.02), INSTR, X(4.75), 2.8, sd*0.42); add(box(0.1, 0.12, 0.04, 0.01), DARK, X(4.6), 2.9, sd*0.42); });
add(box(0.06, 0.18, 0.05, 0.01), DARK, X(4.5), 2.95, -0.38);    // throttle
// pylon hardware: front fairing caps and ejector hooks
SIDES.forEach(sd => LOAD.forEach(([za, type]) => {
  const z = sd*za, small = type === 'r73', sLE = wingXs(z, small ? 0.12 : 0.1), yBot = wingY(z, 0.4, -1) - (small ? 0.16 : 0.3);
  add(box(0.12, 0.05, 0.08, 0.01), STEEL, X(sLE+0.45), yBot+0.01, z);
  add(box(0.12, 0.05, 0.08, 0.01), STEEL, X(sLE+(small?0.85:1.3)), yBot+0.01, z);
}));
}});
