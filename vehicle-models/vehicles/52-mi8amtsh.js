// Mil Mi-8AMTSh "Terminator" (Hip) — armed assault transport helicopter, Russia.
// Built from scratch for the RTS roster. Units: metres. +X nose, +Y up, +Z starboard.
registerVehicle({ id:'mi8amtsh', name:'Mil Mi-8AMTSh "Terminator"', nation:'Russia', role:'Armed transport helicopter', build(K){
const {THREE, add, box, cyl, group, paint, camo, M, mats} = K;
const root = K.root;
const team = mats.team;
const PI = Math.PI, D = PI/180;
const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const UP = V3(0,1,0);

// ---------------- materials ----------------
const SM = {flatShading:false};
const body   = camo(['#56653b','#7d6c48','#37402b'], {scale:0.9, seed:11, flatShading:false});
const green  = paint(0x56653b, SM);
const greenD = paint(0x434f2e, SM);
const brownP = paint(0x7d6c48, SM);
const frameM = paint(0x3b4529, SM);
const seamM  = M(0x2f3624, SM);
const metal  = M(0x6b6e6a, {roughness:0.55, metalness:0.35, flatShading:false});
const steel  = M(0x3a3d3c, {roughness:0.6, metalness:0.2, flatShading:false});
const dark   = M(0x232323, SM);
const black  = M(0x111111, SM);
const rubber = M(0x1a1a1a, SM);
const soot   = M(0x1d1b19, SM);
const glass  = M(0x234f66, {roughness:0.22, metalness:0.1, flatShading:false});
const bladeM = paint(0x464a47, SM);
const bladeL = paint(0x525652, SM);
const podM   = paint(0x5b6440, SM);
const white  = M(0xe6e3d8, SM);
const yellow = M(0xd6ae2c, SM);
const redL   = M(0xc0281e, {emissive:0x400a06, flatShading:false});
const greenL = M(0x1fae3a, {emissive:0x06300d, flatShading:false});
const lampM  = M(0xf4f1e8, {emissive:0x303028, flatShading:false});

// ---------------- generic helpers ----------------
function orient(m, n, axis=UP){ m.quaternion.setFromUnitVectors(axis, V3(n[0],n[1],n[2]).normalize()); return m; }
function rod(a, b, r, mat, seg=8, r2, parent=root){
  const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length();
  const m = add(cyl(r2===undefined ? r : r2, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
function sph(r, mat, x, y, z, sx=1, sy=1, sz=1, parent=root, ws=14, hs=10){
  const m = add(new THREE.SphereGeometry(r, ws, hs), mat, x, y, z, parent); m.scale.set(sx, sy, sz); return m;
}
// lathe along +X: prof = [[x, r], ...]
function latheX(prof, seg, mat, x=0, y=0, z=0, parent=root){
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0, p[1]), p[0])), seg);
  g.rotateZ(-PI/2);
  return add(g, mat, x, y, z, parent);
}
// lathe along +Z
function latheZ(prof, seg, mat, x=0, y=0, z=0, parent=root){
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0, p[1]), p[0])), seg);
  g.rotateX(PI/2);
  return add(g, mat, x, y, z, parent);
}
// side profile (x,y) extruded across z, smooth-ish
function prof(pts, depth, mat, z=0, parent=root, bev=0.03){
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const b = Math.min(bev, depth*0.25);
  const g = new THREE.ExtrudeGeometry(s, {depth:Math.max(0.001, depth-2*b), bevelEnabled:b>0, bevelThickness:b, bevelSize:b, bevelSegments:2, curveSegments:8});
  g.translate(0, 0, -(depth-2*b)/2);
  return add(g, mat, 0, 0, z, parent);
}
// airfoil-ish blade section points (chord along x from -c/2..c/2, thickness t)
function foil(c, t, n=10){
  const pts = [];
  for(let i=0;i<=n;i++){ const u = i/n, x = c/2 - u*c; pts.push([x, t*2.6*Math.sqrt(u)*(1-u)*(0.6+0.4*(1-u))]); }
  for(let i=n-1;i>0;i--){ const u = i/n, x = c/2 - u*c; pts.push([x, -t*2.2*Math.sqrt(u)*(1-u)*(0.6+0.4*(1-u))]); }
  return pts;
}

// ---------------- lofted bodies ----------------
// station: [x, yc, a(half width), bTop, bBot, nTop, nBot]  (superellipse cross-sections)
const cr = (p0,p1,p2,p3,t) => { const t2=t*t, t3=t2*t; return 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3); };
function makeLoft(st){
  const n = st.length, gS = k => st[Math.max(0, Math.min(n-1, k))];
  const param = t => { const i = Math.min(n-2, Math.max(0, Math.floor(t))), f = t - i; return st[0].map((_,c) => cr(gS(i-1)[c], gS(i)[c], gS(i+1)[c], gS(i+2)[c], f)); };
  const tOfX = x => { if(x <= st[0][0]) return 0; if(x >= st[n-1][0]) return n-1; let lo=0, hi=n-1; for(let k=0;k<40;k++){ const m=(lo+hi)/2; if(param(m)[0] < x) lo=m; else hi=m; } return (lo+hi)/2; };
  const at = x => param(tOfX(x));
  const P = (s, th) => {
    const [x, yc, a, bt, bb, nt, nb] = s, c = Math.cos(th), sn = Math.sin(th);
    const top = sn >= 0, nn = top ? nt : nb, b = top ? bt : bb;
    return [x, yc + b*Math.sign(sn)*Math.pow(Math.abs(sn), 2/nn), a*Math.sign(c)*Math.pow(Math.abs(c), 2/nn)];
  };
  const surf = (x, th, off=0) => {
    const e = 1e-3, s = at(x), p = P(s, th);
    const a1 = P(s, th+e), a0 = P(s, th-e), b1 = P(at(x+e), th), b0 = P(at(x-e), th);
    const dt = [a1[0]-a0[0], a1[1]-a0[1], a1[2]-a0[2]], dx = [b1[0]-b0[0], b1[1]-b0[1], b1[2]-b0[2]];
    let nx = dx[1]*dt[2]-dx[2]*dt[1], ny = dx[2]*dt[0]-dx[0]*dt[2], nz = dx[0]*dt[1]-dx[1]*dt[0];
    if(ny*(p[1]-s[1]) + nz*p[2] + nx*0.0001 < 0 || (Math.abs(p[1]-s[1]) + Math.abs(p[2]) < 1e-4 && nx < 0)){ nx=-nx; ny=-ny; nz=-nz; }
    const L = Math.hypot(nx, ny, nz) || 1; nx/=L; ny/=L; nz/=L;
    return {p:[p[0]+nx*off, p[1]+ny*off, p[2]+nz*off], n:[nx, ny, nz], s};
  };
  return {st, at, P, surf, param, n};
}
// grid mesh helper: f(u,v) -> [x,y,z]; outward reference given by refN(u,v)
function gridMesh(nu, nv, f, refN, mat, uvf, parent=root){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const u=i/nu, v=j/nv, p=f(u,v); pos.push(...p); const q = uvf ? uvf(u,v,p) : [p[0]*0.5, v]; uv.push(q[0], q[1]); }
  const id = (i,j) => i*(nv+1)+j;
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ idx.push(id(i,j), id(i+1,j), id(i+1,j+1), id(i,j), id(i+1,j+1), id(i,j+1)); }
  // orientation test on a middle quad
  const i0 = Math.floor(nu/2), j0 = Math.floor(nv/2);
  const A = V3(...pos.slice(id(i0,j0)*3, id(i0,j0)*3+3)), B = V3(...pos.slice(id(i0+1,j0)*3, id(i0+1,j0)*3+3)), C = V3(...pos.slice(id(i0+1,j0+1)*3, id(i0+1,j0+1)*3+3));
  const fn = B.clone().sub(A).cross(C.clone().sub(A));
  if(fn.dot(V3(...refN((i0+0.5)/nu, (j0+0.5)/nv))) < 0){ for(let k=0;k<idx.length;k+=3){ const t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return add(g, mat, 0, 0, 0, parent);
}
function loftMesh(L, mat, nPer=8, nTh=56){
  const n = L.n, T = (n-1)*nPer;
  const m = gridMesh(T, nTh, (u,v) => L.P(L.param(u*(n-1)), -PI/2 + v*2*PI),
    (u,v) => { const s = L.param(u*(n-1)), p = L.P(s, -PI/2 + v*2*PI); return [0, p[1]-s[1], p[2]]; }, mat,
    (u,v,p) => [p[0]*0.45, v*3.2]);
  // end caps
  [0, n-1].forEach(t => {
    const s = L.param(t), pts = []; for(let j=0;j<=nTh;j++) pts.push(L.P(s, -PI/2 + j/nTh*2*PI));
    const pos = [], c = [s[0], s[1], 0];
    for(let j=0;j<nTh;j++){ pos.push(...c, ...pts[j], ...pts[j+1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // orient: front cap faces +x if t is last (higher x) else -x
    g.computeVertexNormals();
    const want = t === 0 ? -1 : 1;
    if(Math.sign(g.attributes.normal.getX(0)) !== want){ const p = g.attributes.position; for(let k=0;k<p.count;k+=3){ const x=p.getX(k+1), y=p.getY(k+1), z=p.getZ(k+1); p.setXYZ(k+1, p.getX(k+2), p.getY(k+2), p.getZ(k+2)); p.setXYZ(k+2, x, y, z); } g.computeVertexNormals(); }
    add(g, mat);
  });
  return m;
}
// surface patch on a loft between x0..x1, th0..th1, offset outward by off
function patch(L, x0, x1, th0, th1, off, mat, nu=8, nv=8){
  return gridMesh(nu, nv, (u,v) => L.surf(x0+(x1-x0)*u, th0+(th1-th0)*v, off).p, (u,v) => L.surf(x0+(x1-x0)*u, th0+(th1-th0)*v).n, mat, (u,v,p) => [p[0]*0.45, p[1]*0.45 + p[2]*0.3]);
}
// place a mesh on a loft surface, local +Y along the surface normal
function onSurf(L, x, th, off, geo, mat){ const s = L.surf(x, th, off); const m = add(geo, mat, ...s.p); orient(m, s.n); return m; }

// ======================= FUSELAGE POD =======================
const POD = makeLoft([
  [-2.36, 2.62, 0.40, 0.24, 0.40, 3.0, 2.5],
  [-2.16, 2.46, 0.72, 0.42, 0.60, 3.2, 2.6],
  [-1.90, 2.26, 0.95, 0.67, 0.80, 3.5, 2.8],
  [-1.50, 2.06, 1.12, 0.91, 1.00, 3.8, 3.0],
  [-1.00, 1.90, 1.22, 1.08, 1.16, 4.0, 3.4],
  [-0.40, 1.78, 1.25, 1.22, 1.23, 4.0, 3.8],
  [ 3.00, 1.78, 1.25, 1.22, 1.23, 4.0, 3.8],
  [ 6.60, 1.78, 1.25, 1.22, 1.23, 4.0, 3.8],
  [ 7.30, 1.77, 1.24, 1.18, 1.20, 3.4, 3.4],
  [ 7.90, 1.73, 1.17, 1.04, 1.12, 2.7, 2.8],
  [ 8.40, 1.66, 1.01, 0.85, 0.96, 2.3, 2.4],
  [ 8.80, 1.59, 0.77, 0.61, 0.74, 2.1, 2.1],
  [ 9.05, 1.54, 0.45, 0.36, 0.45, 2.0, 2.0],
  [ 9.16, 1.52, 0.08, 0.06, 0.08, 2.0, 2.0],
]);
loftMesh(POD, body, 10, 64).name = 'pod';

// ======================= ENGINE / GEARBOX COWLING =======================
const COWL = makeLoft([
  [-2.15, 2.90, 0.30, 0.12, 0.50, 2.5, 4],
  [-1.80, 2.95, 0.45, 0.20, 0.60, 2.5, 6],
  [-0.80, 3.04, 0.62, 0.27, 0.70, 2.6, 8],
  [ 1.00, 3.14, 0.76, 0.34, 0.80, 2.6, 8],
  [ 2.60, 3.27, 0.86, 0.42, 0.85, 2.7, 8],
  [ 3.40, 3.40, 0.97, 0.55, 0.90, 2.8, 8],
  [ 4.20, 3.44, 1.04, 0.60, 0.92, 2.8, 8],
  [ 4.80, 3.42, 1.08, 0.58, 0.92, 3.0, 8],
  [ 6.80, 3.40, 1.08, 0.55, 0.92, 3.0, 8],
  [ 7.05, 3.36, 1.00, 0.46, 0.88, 3.0, 8],
  [ 7.16, 3.33, 0.86, 0.32, 0.84, 3.0, 8],
]);
loftMesh(COWL, body, 6, 48).name = 'cowl';

// ======================= TAIL BOOM =======================
const BOOM = makeLoft([
  [-8.78, 2.99, 0.19, 0.19, 0.19, 2.0, 2.0],
  [-8.40, 2.95, 0.27, 0.28, 0.27, 2.0, 2.0],
  [-5.00, 2.72, 0.40, 0.41, 0.40, 2.0, 2.0],
  [-2.00, 2.50, 0.55, 0.55, 0.58, 2.2, 2.2],
  [-1.40, 2.45, 0.60, 0.60, 0.65, 2.3, 2.3],
]);
loftMesh(BOOM, body, 8, 40).name = 'boom';

// tail pylon / fin (swept, thick, carries the tail rotor gearbox)
const finPts = [[-7.55,2.92],[-7.95,3.22],[-8.38,3.78],[-8.56,4.00],[-8.74,4.08],[-8.98,4.05],[-9.05,3.85],[-9.08,3.30],[-9.02,2.88],[-8.70,2.72],[-8.10,2.74]];
prof(finPts, 0.30, body, 0, root, 0.06).name = 'fin';
// fin root fairing
latheX([[-8.95,0.0],[-8.9,0.18],[-8.5,0.27],[-8.1,0.3],[-7.7,0.26],[-7.5,0.0]], 18, green, 0, 2.93, 0);

// horizontal stabiliser (one each side, under the boom)
[-1, 1].forEach(sd => {
  const sp = new THREE.Shape(foil(0.86, 0.09).map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(sp, {depth:1.25, bevelEnabled:false, curveSegments:6});
  g.translate(0, 0, sd > 0 ? 0.22 : -1.47);
  const m = add(g, green, -6.30, 2.58, 0); m.rotation.z = 2*D;
  m.name = 'stab';
  // tip cap
  sph(0.05, green, -6.30, 2.58, sd*1.47, 8.6, 1.0, 0.6);
});

// ======================= LANDING GEAR =======================
function wheel(x, y, z, r, w, hubR, nTread, side){
  const g = group(x, y, z);
  const pr = [[-w/2, hubR*1.02],[-w/2, r*0.80],[-w*0.47, r*0.90],[-w*0.40, r*0.97],[-w*0.30, r],[w*0.30, r],[w*0.40, r*0.97],[w*0.47, r*0.90],[w/2, r*0.80],[w/2, hubR*1.02]];
  latheZ(pr, 30, rubber, 0, 0, 0, g);
  // hub + rim
  const hub = latheZ([[-w*0.46, 0],[-w*0.46, hubR*0.55],[-w*0.42, hubR*0.95],[-w*0.40, hubR*1.05],[w*0.40, hubR*1.05],[w*0.42, hubR*0.95],[w*0.46, hubR*0.55],[w*0.46, 0]], 20, metal, 0, 0, 0, g);
  // hub cap and bolts on the outer face
  latheZ([[0,0],[0, hubR*0.38],[0.05, hubR*0.3],[0.07,0]], 14, steel, 0, 0, side*w*0.45, g).scale.z = side;
  for(let k=0;k<8;k++){ const a = k/8*2*PI; add(cyl(0.018,0.018,0.04,6), steel, Math.cos(a)*hubR*0.62, Math.sin(a)*hubR*0.62, side*w*0.46, g).rotation.x = PI/2; }
  // tread blocks
  for(let k=0;k<nTread;k++){
    const a = (k+0.5)/nTread*2*PI;
    const t = add(box(0.055, 0.022, w*0.62, 0.008), dark, Math.cos(a)*(r-0.011), Math.sin(a)*(r-0.011), 0, g);
    t.rotation.z = a + PI/2;
  }
  return g;
}
// nose gear (twin wheels, 595x185)
const NGX = 7.45;
[-1, 1].forEach(sd => wheel(NGX, 0.30, sd*0.19, 0.30, 0.18, 0.13, 18, sd));
add(cyl(0.035, 0.035, 0.30, 10), steel, NGX, 0.30, 0, ).rotation.x = PI/2;           // axle
rod([NGX, 0.30, 0], [NGX+0.06, 0.95, 0], 0.07, metal, 12);                              // oleo
rod([NGX+0.04, 0.62, 0], [NGX+0.08, 1.0, 0], 0.095, steel, 12);                         // cylinder
rod([NGX, 0.32, 0], [NGX-0.75, 0.75, 0], 0.04, steel, 8);                               // drag strut
add(box(0.25, 0.12, 0.22, 0.02), steel, NGX-0.75, 0.72, 0);                             // drag strut fitting
// torque links
rod([NGX+0.02, 0.38, 0.06], [NGX+0.16, 0.5, 0.06], 0.018, steel, 6);
rod([NGX+0.16, 0.5, 0.06], [NGX+0.04, 0.62, 0.06], 0.018, steel, 6);

// main gear (865x280) — oleo up to the fuselage side, V half-axle to the belly
const MGX = 3.30, MGZ = 2.20;
[-1, 1].forEach(sd => {
  wheel(MGX, 0.43, sd*MGZ, 0.43, 0.28, 0.20, 24, sd);
  const hz = sd*(MGZ-0.15);
  add(cyl(0.06, 0.06, 0.3, 10), steel, MGX, 0.43, sd*(MGZ-0.08)).rotation.x = PI/2;   // stub axle
  add(box(0.28, 0.22, 0.14, 0.03), steel, MGX, 0.43, hz);                                // axle box
  // main shock strut (oleo) from the axle box up to a fitting on the fuselage side
  rod([MGX, 0.48, hz], [MGX+0.05, 1.45, sd*1.62], 0.075, metal, 12);
  rod([MGX+0.04, 1.25, sd*1.58], [MGX+0.08, 2.30, sd*1.24], 0.11, green, 12);
  add(box(0.36, 0.26, 0.14, 0.03), green, MGX+0.08, 2.32, sd*1.24);                      // upper fitting
  // V half-axle struts to the belly
  rod([MGX+0.05, 0.43, hz], [MGX+0.55, 0.70, sd*0.70], 0.05, steel, 8);
  rod([MGX-0.05, 0.43, hz], [MGX-0.55, 0.70, sd*0.70], 0.05, steel, 8);
  add(box(0.22, 0.12, 0.18, 0.02), steel, MGX+0.55, 0.70, sd*0.70);
  add(box(0.22, 0.12, 0.18, 0.02), steel, MGX-0.55, 0.70, sd*0.70);
});

// ======================= MAIN ROTOR =======================
const RX = 4.0, RY = 3.98;
const RG = group(RX, RY, 0); RG.rotation.z = -4.5*D;   // shaft tilted forward
add(cyl(0.16, 0.19, 0.92, 16), steel, 0, 0.42, 0, RG);   // mast
const HUBY = 0.82;
add(cyl(0.40, 0.42, 0.30, 20), metal, 0, HUBY, 0, RG);   // hub body
const BL = 10.65, NB = 5;
for(let b=0;b<NB;b++){
  const psi = (b/NB)*2*PI + PI;      // one blade over the tail
  const bg = new THREE.Group(); bg.rotation.y = psi; bg.position.y = HUBY; RG.add(bg);
  add(box(0.62, 0.16, 0.24, 0.03), metal, 0.62, 0, 0, bg);              // hub arm
  const dg = new THREE.Group(); dg.position.x = 0.9; dg.rotation.z = -2.2*D; bg.add(dg);
  add(cyl(0.11, 0.11, 0.6, 12), metal, 0.28, 0, 0, dg).rotation.z = PI/2; // blade sleeve
  // blade: spar + pockets
  const span = BL - 1.5;
  add(box(span, 0.075, 0.22, 0.02), bladeM, 0.58 + span/2, 0, -0.14, dg);
  // trailing edge pockets
  const np = 21, pl = span/np;
  for(let k=0;k<np;k++) add(box(pl-0.025, 0.05, 0.31, 0.01), bladeL, 0.58 + pl*(k+0.5), 0, 0.12, dg);
}
// ======================= COCKPIT GLAZING =======================
const gz = (x0,x1,t0,t1,nu=8,nv=8) => patch(POD, x0, x1, t0*D, t1*D, 0.006, glass, nu, nv);
const fr = (x0,x1,t0,t1,nu=6,nv=3) => patch(POD, x0, x1, t0*D, t1*D, 0.014, frameM, nu, nv);
// windscreens, roof panes, sliding side windows, chin windows
gz(8.28, 8.97, 25, 87); gz(8.28, 8.97, 93, 155);
gz(7.78, 8.22, 50, 87); gz(7.78, 8.22, 93, 130);
gz(7.42, 8.15, 7, 45); gz(7.42, 8.15, 135, 173);
gz(8.42, 8.86, -62, -30); gz(8.42, 8.86, 210, 242);
// frames
fr(7.72, 9.00, 86.5, 93.5, 10, 2);                       // centre post
fr(8.22, 8.28, 20, 160, 2, 14);                          // windscreen top bow
fr(7.72, 7.78, 46, 134, 2, 10);                          // roof pane rear bow
[[21,25],[155,159]].forEach(([a,b]) => fr(8.22, 9.0, a, b, 8, 2));   // windscreen lower frames
[[46,50],[130,134]].forEach(([a,b]) => fr(7.72, 8.28, a, b, 5, 2));  // roof side frames
[[3,7],[45,49],[131,135],[173,177]].forEach(([a,b]) => fr(7.36, 8.2, a, b, 6, 2));
[[8.15,8.21],[7.36,7.42]].forEach(([a,b]) => { fr(a, b, 3, 49, 2, 6); fr(a, b, 131, 177, 2, 6); });
[[-66,-62],[-30,-26],[206,210],[242,246]].forEach(([a,b]) => fr(8.38, 8.9, a, b, 4, 2));
[[8.38,8.42],[8.86,8.9]].forEach(([a,b]) => { fr(a, b, -66, -26, 2, 4); fr(a, b, 206, 246, 2, 4); });
// bulged sliding blister windows
[26, 154].forEach(t => {
  const s = POD.surf(7.79, t*D, 0.0);
  const b = add(new THREE.SphereGeometry(1, 18, 10, 0, 2*PI, 0, PI/2), glass, ...s.p); orient(b, s.n); b.scale.set(0.30, 0.11, 0.22);
  const ring = add(new THREE.TorusGeometry(1, 0.06, 6, 24), frameM, ...s.p); orient(ring, s.n, V3(0,0,1)); ring.scale.set(0.31, 0.23, 1);
});
// windscreen wipers
[[55, 1], [125, -1]].forEach(([t, sd]) => {
  const a = POD.surf(8.30, t*D, 0.03), b = POD.surf(8.80, (t - sd*14)*D, 0.03);
  rod(a.p, b.p, 0.012, dark, 5);
  onSurf(POD, 8.30, t*D, 0.02, cyl(0.035, 0.035, 0.05, 8), dark);
});

// ======================= CABIN WINDOWS, DOOR, CLAMSHELLS =======================
function porthole(x, th, r=0.17){
  onSurf(POD, x, th, 0.0, cyl(r, r, 0.03, 18), glass);
  onSurf(POD, x, th, 0.004, new THREE.TorusGeometry(r+0.01, 0.026, 6, 20), frameM).rotateX(PI/2);
}
const WY = 2.0 * D;
[4.70, 4.00, 2.60, 1.80, 1.00, 0.20].forEach(x => porthole(x, PI - WY));
[6.20, 5.40, 4.70, 4.00, 2.60, 1.80, 1.00, 0.20].forEach(x => porthole(x, WY));
// left sliding door
patch(POD, 5.52, 6.36, 173.5*D, 224.5*D, 0.012, body, 6, 10);
[[5.46,5.52],[6.36,6.42]].forEach(([a,b]) => patch(POD, a, b, 172*D, 226*D, 0.016, seamM, 2, 10));
patch(POD, 5.46, 6.42, 172*D, 173.5*D, 0.016, seamM, 4, 2); patch(POD, 5.46, 6.42, 224.5*D, 226*D, 0.016, seamM, 4, 2);
porthole(5.94, PI - 6*D, 0.15);
rod(POD.surf(6.45, 171*D, 0.05).p, POD.surf(4.85, 171*D, 0.05).p, 0.025, steel, 6);          // upper door rail
rod(POD.surf(6.45, 228*D, 0.05).p, POD.surf(4.85, 228*D, 0.05).p, 0.025, steel, 6);          // lower door rail
[6.4, 5.6, 4.9].forEach(x => { onSurf(POD, x, 171*D, 0.02, box(0.06, 0.06, 0.06, 0.01), steel); onSurf(POD, x, 228*D, 0.02, box(0.06, 0.06, 0.06, 0.01), steel); });
onSurf(POD, 5.62, 195*D, 0.03, box(0.04, 0.05, 0.22, 0.01), steel);                       // door handle
// clamshell door seams + hinges
patch(POD, -2.30, -0.95, 268.6*D, 271.4*D, 0.008, seamM, 10, 2);
patch(POD, -1.00, -0.94, 190*D, 350*D, 0.008, seamM, 2, 16);
[[-1, 205], [-1, 230], [-1, 310], [-1, 335]].forEach(([_, t]) => onSurf(POD, -0.97, t*D, 0.02, cyl(0.035, 0.035, 0.16, 8), steel).rotateX(PI/2));

// ======================= ENGINE INTAKES (PZU dust filters) & FAN =======================
[-1, 1].forEach(sd => {
  const z = sd*0.55, y = 3.36;
  latheX([[6.90,0.43],[7.00,0.445],[7.52,0.445],[7.56,0.43],[7.56,0.0]], 24, green, 0, y, z);          // intake collar
  latheX([[7.54,0.0],[7.54,0.41],[7.66,0.41],[7.66,0.0]], 24, black, 0, y, z);                        // annular inlet slot
  latheX([[7.62,0.0],[7.62,0.40],[7.68,0.455],[7.80,0.465],[7.93,0.43],[8.04,0.34],[8.12,0.20],[8.15,0.0]], 24, greenD, 0, y, z); // PZU dome
  for(let k=0;k<3;k++){ const xx = 7.70 + k*0.12, rr = [0.462, 0.44, 0.36][k]; latheX([[xx-0.012, rr],[xx+0.012, rr+0.004],[xx+0.012,0],[xx-0.012,0]], 24, steel, 0, y, z); }
  latheX([[8.08,0.0],[8.08,0.12],[8.18,0.06],[8.22,0.0]], 12, steel, 0, y, z);                         // centre spinner
});
latheX([[5.90,0.0],[6.00,0.22],[6.30,0.33],[6.90,0.355],[6.97,0.355],[6.97,0.0]], 24, body, 0, 3.86, 0); // fan intake hump
latheX([[6.96,0.0],[6.96,0.30],[6.99,0.30],[6.99,0.0]], 24, black, 0, 3.86, 0);
add(new THREE.TorusGeometry(0.32, 0.03, 6, 24), green, 6.98, 3.86, 0).rotation.y = PI/2;
for(let k=-3;k<=3;k++) add(box(0.03, 0.02, 2*Math.sqrt(0.30*0.30 - (k*0.075)**2), 0.005), steel, 7.0, 3.86 + k*0.075, 0);

// ======================= EXHAUST IR SUPPRESSORS (EVU) =======================
[-1, 1].forEach(sd => {
  const crv = new THREE.CatmullRomCurve3([V3(5.0, 3.40, sd*0.85), V3(4.75, 3.38, sd*1.15), V3(4.35, 3.32, sd*1.42), V3(3.95, 3.26, sd*1.52)]);
  add(new THREE.TubeGeometry(crv, 16, 0.24, 14, false), greenD);
  latheX([[2.45,0.0],[2.45,0.24],[2.55,0.29],[2.75,0.31],[3.85,0.31],[3.98,0.26],[4.0,0.0]], 18, green, 0, 3.24, sd*1.53);  // mixer body
  // outlet elbow at the rear, angled outward and down
  const ob = new THREE.CatmullRomCurve3([V3(2.55, 3.24, sd*1.53), V3(2.35, 3.20, sd*1.62), V3(2.20, 3.08, sd*1.80)]);
  add(new THREE.TubeGeometry(ob, 10, 0.22, 14, false), greenD);
  const lip = add(cyl(0.23, 0.23, 0.05, 16), soot, 2.20, 3.08, sd*1.80); lip.quaternion.setFromUnitVectors(UP, V3(-0.55, -0.55, sd*0.63).normalize());
  // support brackets to the cowling
  [3.75, 2.95].forEach(x => { const zc = COWL.surf(x, sd > 0 ? 0 : PI).p[2]; rod([x, 3.20, sd*1.26], [x, 3.20, zc - sd*0.04], 0.035, steel, 6); });
  // louvre bands on the mixer
  [2.9, 3.25, 3.6].forEach(x => latheX([[x-0.03,0.0],[x-0.03,0.322],[x+0.03,0.322],[x+0.03,0.0]], 18, steel, 0, 3.24, sd*1.53));
});

// ======================= MAIN GEARBOX FAIRING + APU =======================
add(cyl(0.50, 0.62, 0.28, 20), green, RX, 3.90, 0);
latheX([[1.40,0.0],[1.50,0.20],[1.70,0.28],[2.70,0.30],[2.95,0.25],[3.05,0.0]], 18, body, 0, 3.52, 0.18); // APU housing
const apuEx = new THREE.CatmullRomCurve3([V3(2.0, 3.55, 0.35), V3(1.9, 3.55, 0.7), V3(1.75, 3.52, 0.86)]);
add(new THREE.TubeGeometry(apuEx, 8, 0.1, 10, false), metal);
add(cyl(0.105, 0.105, 0.04, 10), soot, 1.75, 3.52, 0.87).rotation.x = PI/2;

// ======================= EXTERNAL FUEL TANKS =======================
[-1, 1].forEach(sd => {
  const t = latheX([[-0.62,0.0],[-0.55,0.22],[-0.42,0.36],[-0.22,0.44],[0.1,0.46],[2.5,0.46],[2.75,0.42],[2.9,0.32],[2.98,0.16],[3.0,0.0]], 24, green, 0, 1.12, sd*1.62);
  t.scale.z = 0.92; t.name = 'fueltank';
  [-0.2, 0.75, 1.65, 2.55].forEach(x => {
    const s = latheX([[x-0.035,0.0],[x-0.035,0.475],[x+0.035,0.475],[x+0.035,0.0]], 24, steel, 0, 1.12, sd*1.62); s.scale.z = 0.92;
    add(box(0.09, 0.08, 0.22, 0.01), steel, x, 1.56, sd*1.36);                       // upper strap fitting
    add(box(0.09, 0.08, 0.22, 0.01), steel, x, 0.70, sd*1.36);                       // lower strap fitting
  });
  add(cyl(0.07, 0.07, 0.06, 10), steel, 1.2, 1.57, sd*1.68);                           // filler cap
  add(cyl(0.02, 0.02, 0.1, 6), steel, 0.9, 0.64, sd*1.62);                             // drain
});

// ======================= WEAPON OUTRIGGERS + STORES =======================
const OX = 1.45, OY = 2.36;
const ptsBeam = foil(0.86, 0.17).map(p => [OX + p[0], OY + p[1]]);
function b8pod(x, y, z){
  latheX([[-1.34,0.0],[-1.34,0.22],[-1.28,0.255],[-1.18,0.26],[1.0,0.26],[1.18,0.248],[1.30,0.222],[1.33,0.218],[1.33,0.0]], 24, podM, x, y, z);
  latheX([[-0.95,0.0],[-0.95,0.265],[-0.88,0.265],[-0.88,0.0]], 24, steel, x, y, z);        // suspension band
  latheX([[0.62,0.0],[0.62,0.265],[0.69,0.265],[0.69,0.0]], 24, steel, x, y, z);
  const ring = (n, rr, ph) => { for(let k=0;k<n;k++){ const a = ph + k/n*2*PI; const yy = y + Math.sin(a)*rr, zz = z + Math.cos(a)*rr;
    add(cyl(0.034, 0.034, 0.04, 10), metal, x+1.335, yy, zz).rotation.z = PI/2;
    add(cyl(0.025, 0.025, 0.05, 8), black, x+1.34, yy, zz).rotation.z = PI/2;
    add(cyl(0.032, 0.032, 0.03, 8), black, x-1.345, yy, zz).rotation.z = PI/2; } };
  ring(7, 0.088, 0.2); ring(13, 0.172, 0);
}
function atakaRack(x, y, z){
  add(box(1.05, 0.09, 0.30, 0.02), steel, x, y - 0.045, z);                                    // rack beam
  [[0.08, -0.13],[-0.08, -0.13],[0.08, -0.28],[-0.08, -0.28]].forEach(([dz, dy]) => {
    latheX([[-0.93,0.0],[-0.93,0.068],[-0.9,0.076],[0.88,0.076],[0.92,0.07],[0.92,0.0]], 16, green, x, y + dy, z + dz);
    latheX([[0.91,0.0],[0.91,0.062],[0.95,0.055],[0.96,0.0]], 12, brownP, x, y + dy, z + dz);     // frangible front cap
    [-0.55, 0.0, 0.55].forEach(bx => latheX([[bx-0.02,0.0],[bx-0.02,0.082],[bx+0.02,0.082],[bx+0.02,0.0]], 16, steel, x, y + dy, z + dz));
  });
}
[-1, 1].forEach(sd => {
  prof(ptsBeam, 2.95, green, sd*2.58, root, 0.03).name = 'outrigger';
  sph(0.1, green, OX, OY + 0.005, sd*4.05, 4.3, 1.4, 0.8);                                          // tip fairing
  add(box(1.0, 0.36, 0.08, 0.02), green, OX, OY, sd*1.22);                                           // root fitting
  [1.92, 1.0].forEach(x => rod([x, OY - 0.10, sd*2.16], [x, 1.62, sd*1.20], 0.045, steel, 8));        // braces
  [1.92, 1.0].forEach(x => add(box(0.12, 0.1, 0.12, 0.02), steel, x, 1.62, sd*1.22));
  // pylons
  [2.55, 3.20, 3.85].forEach((pz, i) => {
    const z = sd*pz;
    add(box(0.72, 0.18, 0.09, 0.02), steel, OX, 2.15, z);
    if(i < 2){
      b8pod(OX, 1.80, z);
      [-0.28, 0.28].forEach(dx => [-1, 1].forEach(s2 => rod([OX+dx, 2.12, z + s2*0.05], [OX+dx, 2.03, z + s2*0.14], 0.016, steel, 5)));
    } else atakaRack(OX, 2.07, z);
  });
});

// ======================= TAIL ROTOR (port side) =======================
const TRX = -8.82, TRY = 3.70, TRZ = -0.44;
latheZ([[-0.10,0.0],[-0.10,0.20],[-0.22,0.19],[-0.32,0.14],[-0.36,0.0]], 16, green, TRX, TRY, 0);      // tail gearbox fairing
latheZ([[-0.34,0.0],[-0.34,0.07],[-0.50,0.07],[-0.50,0.0]], 12, steel, TRX, TRY, 0);                  // output shaft
const TR = group(TRX, TRY, TRZ - 0.06);
latheZ([[0.06,0.0],[0.06,0.13],[-0.05,0.13],[-0.10,0.08],[-0.12,0.0]], 14, metal, 0, 0, 0, TR);
for(let b=0;b<3;b++){
  const g = new THREE.Group(); g.rotation.z = PI/2 + b*2*PI/3; TR.add(g);
  add(box(0.30, 0.10, 0.08, 0.02), metal, 0.18, 0, 0, g);                              // hub arm
  const bl = add(box(1.62, 0.24, 0.045, 0.015), bladeM, 1.12, 0, -0.01, g); bl.rotation.x = 10*D;
  add(box(0.18, 0.242, 0.05, 0.01), white, 1.86, 0, -0.01, g).rotation.x = 10*D;    // tip band
}
// ======================= DETAIL: panel seams, rivets, access panels =======================
const rivM = M(0x3a4430, SM);
const rivG = cyl(0.017, 0.017, 0.016, 6);
const screwG = cyl(0.022, 0.022, 0.016, 6);
function rivets(L, x0, x1, t0, t1, n, off=0.003, g=rivG, m=rivM){ for(let i=0;i<n;i++){ const u = n===1 ? 0.5 : i/(n-1); onSurf(L, x0+(x1-x0)*u, (t0+(t1-t0)*u)*D, off, g, m); } }
const seamRing = (L, x, t0, t1, w=0.022, nv=12) => patch(L, x - w/2, x + w/2, t0*D, t1*D, 0.004, seamM, 1, nv);
const seamLine = (L, x0, x1, t, w=1.0, nu=12) => patch(L, x0, x1, (t - w/2)*D, (t + w/2)*D, 0.004, seamM, nu, 1);
// pod frames (between windows), sides only (top is under the cowl, bottom behind the tanks)
[6.85, 5.05, 4.35, 3.30, 2.20, 0.60, -0.25].forEach(x => {
  seamRing(POD, x, -22, 56); seamRing(POD, x, 124, 202);
  rivets(POD, x + 0.04, x + 0.04, -20, 54, 13); rivets(POD, x + 0.04, x + 0.04, 126, 200, 13);
});
// pod stringers above and below the window line
[[25, -0.8, 7.05], [155, -0.8, 5.40], [155, 6.45, 7.05], [-13, -0.8, 7.05], [193, -0.8, 5.40], [193, 6.45, 7.05]].forEach(([t, a, b]) => {
  seamLine(POD, a, b, t, 0.9, 16);
  rivets(POD, a + 0.05, b - 0.05, t + 1.6, t + 1.6, Math.round((b - a)/0.16));
});
// access panels with screws on the pod sides (below the windows, ahead of the tanks / behind them)
function hatch(L, x, t, w, h, mat=body){
  // w along x (m), h in degrees
  patch(L, x - w/2, x + w/2, (t - h/2)*D, (t + h/2)*D, 0.009, mat, 3, 3);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b]) => onSurf(L, x + a*(w/2 - 0.05), (t + b*(h/2 - 1.2))*D, 0.011, screwG, steel));
}
[[6.7, -28, 0.42, 9], [3.85, -30, 0.5, 8], [-0.55, -32, 0.4, 9], [7.0, 212, 0.35, 9], [-0.55, 212, 0.4, 9], [4.45, 205, 0.36, 8], [2.0, 40, 0.5, 7], [2.0, 140, 0.5, 7], [-0.6, 42, 0.42, 7], [-0.6, 138, 0.42, 7]].forEach(h => hatch(POD, ...h));

// cowling: frames, hinge lines, latches, louvres
[6.20, 5.30, 3.60, 2.20, 0.80, -0.60].forEach(x => { seamRing(COWL, x, 8, 172, 0.022, 14); rivets(COWL, x + 0.04, x + 0.04, 12, 168, 17); });
[[28, -1.6, 7.0], [152, -1.6, 7.0], [-8, 1.0, 6.9], [188, 1.0, 6.9]].forEach(([t, a, b]) => seamLine(COWL, a, b, t, 0.9, 18));
for(let i=0;i<16;i++){ const x = -1.3 + i*0.52; [-6, 186].forEach(t => onSurf(COWL, x, t*D, 0.006, box(0.10, 0.03, 0.05, 0.008), steel)); }
// engine bay ventilation louvres on both cowl sides
[[6.05, 12], [5.45, 12], [6.05, 168], [5.45, 168]].forEach(([x, t]) => {
  patch(COWL, x - 0.24, x + 0.24, (t - 7)*D, (t + 7)*D, 0.006, dark, 2, 3);
  for(let k=0;k<8;k++) onSurf(COWL, x - 0.2 + k*0.057, t*D, 0.012, box(0.022, 0.02, 0.2, 0.005), green);
});
// hatches on the cowl top
[[6.4, 60, 0.6, 14], [6.4, 120, 0.6, 14], [2.0, 90, 0.7, 30], [0.2, 90, 0.6, 30]].forEach(h => hatch(COWL, ...h));
// grab handles + steps on the cowl sides for maintenance
[[5.0, 20], [3.8, 25], [5.0, 160], [3.8, 155]].forEach(([x, t]) => {
  const a = COWL.surf(x - 0.12, t*D, 0.0).p, b = COWL.surf(x + 0.12, t*D, 0.0).p, n = COWL.surf(x, t*D).n;
  rod([a[0]+n[0]*0.06, a[1]+n[1]*0.06, a[2]+n[2]*0.06], [b[0]+n[0]*0.06, b[1]+n[1]*0.06, b[2]+n[2]*0.06], 0.014, steel, 5);
  rod(a, [a[0]+n[0]*0.07, a[1]+n[1]*0.07, a[2]+n[2]*0.07], 0.014, steel, 5); rod(b, [b[0]+n[0]*0.07, b[1]+n[1]*0.07, b[2]+n[2]*0.07], 0.014, steel, 5);
});

// boom frames + rivet lines
for(let i=0;i<10;i++){ const x = -2.45 - i*0.6; seamRing(BOOM, x, -90, 270, 0.02, 24); rivets(BOOM, x + 0.035, x + 0.035, -80, 260, 16); }
[60, 120, -40, 220].forEach(t => rivets(BOOM, -2.3, -8.1, t, t, 34));

// fin + stabiliser rivets
for(let i=0;i<8;i++){ const y = 2.95 + i*0.14, xl = -7.62 - (y - 2.92)*1.1; [-1, 1].forEach(sd => add(rivG, rivM, xl - 0.12, y, sd*0.152).rotation.x = PI/2); }
for(let i=0;i<8;i++){ const y = 2.9 + i*0.14; [-1, 1].forEach(sd => add(rivG, rivM, -8.96, y, sd*0.152).rotation.x = PI/2); }
[-1, 1].forEach(sd => { for(let i=0;i<9;i++) add(rivG, rivM, -6.18, 2.62, sd*(0.4 + i*0.13)); for(let i=0;i<9;i++) add(rivG, rivM, -6.5, 2.625, sd*(0.4 + i*0.13)); });

// ======================= TEAM MARKINGS =======================
// segmented band along both sides of the tail boom
for(let i=0;i<6;i++){ const x1 = -2.35 - i*0.86, x0 = x1 - 0.72; [0, PI].forEach(t => patch(BOOM, x0, x1, t - 0.24, t + 0.24, 0.009, team, 4, 4)); }
// segmented band along the cabin, above the windows
[[6.9,6.25],[6.1,5.45],[5.3,4.6],[4.45,3.7],[3.0,2.3],[0.85,0.15],[0.0,-0.75]].forEach(([a,b]) => { patch(POD, b, a, 12*D, 17.5*D, 0.009, team, 4, 2); patch(POD, b, a, 162.5*D, 168*D, 0.009, team, 4, 2); });
// band on each side of the engine housing
patch(COWL, 5.05, 6.65, 28*D, 40*D, 0.012, team, 6, 3); patch(COWL, 5.05, 6.65, 140*D, 152*D, 0.012, team, 6, 3);
// band on each side of the tail fin
[-1, 1].forEach(sd => prof([[-7.98,3.22],[-8.16,3.46],[-9.06,3.46],[-9.08,3.22]], 0.03, team, sd*0.16, root, 0.006));
// tactical number plates on the nose
patch(POD, 7.98, 8.36, -24*D, -10*D, 0.010, team, 3, 2); patch(POD, 7.98, 8.36, 190*D, 204*D, 0.010, team, 3, 2);
[[8.07, -17], [8.17, -17], [8.27, -17], [8.07, 197], [8.17, 197], [8.27, 197]].forEach(([x, t]) => onSurf(POD, x, t*D, 0.012, box(0.06, 0.008, 0.13, 0.003), white));

// ======================= ROTOR HEAD DETAIL =======================
add(cyl(0.46, 0.46, 0.05, 20), metal, 0, 0.44, 0, RG);            // upper swashplate
add(cyl(0.40, 0.44, 0.07, 20), steel, 0, 0.38, 0, RG);            // lower swashplate
add(cyl(0.22, 0.22, 0.12, 14), steel, 0, 0.30, 0, RG);            // swash guide
add(cyl(0.30, 0.38, 0.12, 18), steel, 0, 1.02, 0, RG);            // hub top cap
add(cyl(0.12, 0.12, 0.12, 12), metal, 0, 1.13, 0, RG);            // top nut
add(new THREE.TorusGeometry(0.43, 0.035, 6, 24), steel, 0, 0.66, 0, RG).rotation.x = PI/2;   // anti-flap ring
[0, PI].forEach(a => { const g = new THREE.Group(); g.rotation.y = a; RG.add(g);            // scissor links
  rod([0.17, 0.12, 0], [0.32, 0.25, 0], 0.025, steel, 6, undefined, g); rod([0.32, 0.25, 0], [0.38, 0.38, 0], 0.025, steel, 6, undefined, g); });
for(let b=0;b<NB;b++){
  const psi = (b/NB)*2*PI + PI;
  const bg = new THREE.Group(); bg.rotation.y = psi; bg.position.y = HUBY; RG.add(bg);
  add(cyl(0.075, 0.075, 0.34, 10), steel, 0.44, 0, 0, bg).rotation.x = PI/2;                 // flapping hinge pin
  add(cyl(0.065, 0.065, 0.28, 10), steel, 0.80, 0, 0, bg);                                    // lead-lag hinge pin
  rod([0.38, 0.05, 0.16], [1.02, 0.03, 0.17], 0.05, metal, 10, undefined, bg);                // hydraulic drag damper
  rod([0.95, 0.03, 0.17], [1.25, 0.02, 0.13], 0.022, steel, 6, undefined, bg);
  add(box(0.12, 0.1, 0.1, 0.02), steel, 0.38, 0.04, 0.12, bg);
  add(box(0.1, 0.06, 0.24, 0.015), steel, 0.76, -0.10, -0.15, bg);                           // pitch horn
  rod([0.40, -0.38, -0.21], [0.76, -0.12, -0.24], 0.022, metal, 6, undefined, bg);            // pitch link
  sph(0.035, steel, 0.40, -0.38, -0.21, 1, 1, 1, bg, 8, 6); sph(0.035, steel, 0.76, -0.12, -0.24, 1, 1, 1, bg, 8, 6);
  const dg = new THREE.Group(); dg.position.x = 0.9; dg.rotation.z = -2.2*D; bg.add(dg);
  [0.08, 0.2, 0.36, 0.48].forEach(x => add(cyl(0.02, 0.02, 0.25, 6), steel, x, 0, 0, dg).rotation.x = PI/2);  // sleeve bolts
  add(box(0.34, 0.09, 0.50, 0.02), metal, 0.62, 0, -0.01, dg);                                // blade root fitting
  const span = BL - 1.5;
  add(box(span, 0.028, 0.03, 0.008), metal, 0.58 + span/2, 0, -0.262, dg);                    // leading-edge erosion strip
  add(box(0.28, 0.074, 0.54, 0.02), steel, 0.58 + span + 0.12, 0, -0.01, dg);                 // tip cap
  add(box(0.36, 0.015, 0.06, 0.005), steel, 0.58 + span*0.72, 0, 0.30, dg);                   // trim tab
  add(box(0.3, 0.078, 0.2, 0.01), yellow, 0.58 + span - 0.2, 0, -0.14, dg);                   // tip marking
}
// tail rotor detail
add(cyl(0.05, 0.05, 0.12, 8), steel, 0, 0, -0.15, TR).rotation.x = PI/2;
for(let b=0;b<3;b++){
  const g = new THREE.Group(); g.rotation.z = PI/2 + b*2*PI/3; TR.add(g);
  rod([0.08, 0.10, 0.02], [0.28, 0.09, -0.05], 0.014, steel, 5, undefined, g);                 // pitch link
  add(cyl(0.05, 0.05, 0.2, 8), metal, 0.38, 0, -0.01, g).rotation.z = PI/2;                    // blade root sleeve
}

// ======================= FLARE DISPENSERS (ASO-2V) =======================
[[-2.95, -38], [-3.75, -40], [-2.95, 218], [-3.75, 220]].forEach(([x, t]) => {
  const s = BOOM.surf(x, t*D, 0.06), n = V3(...s.n);
  const g = new THREE.Group(); g.position.set(...s.p); g.quaternion.setFromUnitVectors(UP, n); root.add(g);
  add(box(0.62, 0.14, 0.34, 0.02), greenD, 0, 0, 0, g);
  for(let r=0;r<4;r++) for(let c=0;c<8;c++) add(cyl(0.024, 0.024, 0.02, 6), black, -0.245 + c*0.07, 0.07, -0.105 + r*0.07, g);
  [-0.22, 0.22].forEach(dx => add(box(0.06, 0.14, 0.36, 0.01), steel, dx, -0.09, 0, g));      // mounting brackets
});

// ======================= NOSE EQUIPMENT =======================
// pitot tubes
[[10, 1], [170, -1]].forEach(([t]) => {
  const s = POD.surf(8.55, t*D, 0.0);
  const base = add(box(0.16, 0.06, 0.06, 0.01), steel, ...s.p);
  rod([s.p[0], s.p[1], s.p[2]], [s.p[0]+0.75, s.p[1]+0.02, s.p[2]], 0.016, steel, 6);
  add(cyl(0.022, 0.012, 0.12, 6), metal, s.p[0]+0.8, s.p[1]+0.02, s.p[2]).rotation.z = -PI/2;
});
// weather radar radome on the nose
latheX([[8.80,0.0],[8.80,0.22],[9.0,0.21],[9.15,0.17],[9.24,0.10],[9.28,0.0]], 18, greenD, 0, 1.32, -0.12);
// Ataka guidance antenna fairing (starboard chin)
{
  const s = POD.surf(8.25, -62*D, 0.0);
  latheX([[-0.38,0.0],[-0.35,0.12],[-0.25,0.16],[0.25,0.16],[0.36,0.13],[0.44,0.0]], 18, greenD, s.p[0], s.p[1] - 0.12, s.p[2] + 0.02);
  add(box(0.5, 0.16, 0.08, 0.02), green, s.p[0], s.p[1] - 0.02, s.p[2] + 0.0);
  latheX([[0.40,0.0],[0.40,0.08],[0.46,0.0]], 12, glass, s.p[0], s.p[1] - 0.12, s.p[2] + 0.02);
}
// optical sensor ball (port chin)
{
  const s = POD.surf(8.45, 238*D, 0.0);
  add(box(0.18, 0.14, 0.14, 0.02), green, s.p[0], s.p[1] - 0.04, s.p[2]);
  sph(0.13, steel, s.p[0], s.p[1] - 0.15, s.p[2], 1, 1, 1);
  const w = add(cyl(0.07, 0.07, 0.04, 12), glass, s.p[0] + 0.12, s.p[1] - 0.15, s.p[2]); w.rotation.z = PI/2;
}
// searchlights under the nose
[[7.75, -78], [7.75, 258]].forEach(([x, t]) => {
  const s = POD.surf(x, t*D, 0.0);
  add(cyl(0.12, 0.10, 0.12, 12), steel, s.p[0], s.p[1] - 0.04, s.p[2]);
  add(cyl(0.10, 0.10, 0.02, 12), lampM, s.p[0], s.p[1] - 0.105, s.p[2]);
});
// armour plates on the cockpit sides (bolted)
[[7.35, -12], [7.35, 192]].forEach(([x, t]) => {
  const s = POD.surf(x, t*D, 0.02);
  const g = new THREE.Group(); g.position.set(...s.p); g.quaternion.setFromUnitVectors(UP, V3(...s.n)); root.add(g);
  add(box(0.62, 0.05, 0.5, 0.015), greenD, 0, 0, 0, g);
  for(let i=0;i<4;i++) for(let j=0;j<2;j++) add(cyl(0.024, 0.024, 0.03, 6), steel, -0.26 + i*0.173, 0.03, -0.2 + j*0.4, g);
});
// missile approach warning / RWR sensor domes
[[8.88, -12], [8.88, 192], [-1.6, 40], [-1.6, 140]].forEach(([x, t]) => { onSurf(POD, x, t*D, 0.0, cyl(0.09, 0.1, 0.06, 12), steel); onSurf(POD, x, t*D, 0.03, new THREE.SphereGeometry(0.075, 10, 6, 0, 2*PI, 0, PI/2), glass); });

// ======================= ANTENNAS & LIGHTS =======================
function whip(L, x, t, len, lean=0.25){
  const s = L.surf(x, t*D, 0.0); onSurf(L, x, t*D, 0.02, cyl(0.05, 0.06, 0.05, 8), steel);
  const n = V3(...s.n); const tip = V3(...s.p).add(n.clone().multiplyScalar(len)).add(V3(-lean*len, 0, 0));
  rod(s.p, [tip.x, tip.y, tip.z], 0.012, dark, 5, 0.008);
}
function blade(L, x, t, h=0.28, c=0.3){ onSurf(L, x, t*D, h/2 - 0.01, box(c, h, 0.03, 0.01), dark).rotateY(0); }
whip(BOOM, -4.4, 270, 0.9); whip(BOOM, -4.95, 270, 0.6); whip(POD, 1.8, 268, 0.32, 1.2); whip(POD, -0.6, 272, 0.4, 1.2);
whip(COWL, -0.9, 90, 0.9, 0.5);
blade(COWL, -1.4, 90); blade(POD, 6.0, 272); blade(POD, 4.6, 268, 0.22, 0.24); blade(BOOM, -6.9, 90, 0.24, 0.28);
// long-wire antenna mast on the boom top, wire to the fin
{ const s = BOOM.surf(-3.2, PI/2, 0.0); rod(s.p, [s.p[0] - 0.1, s.p[1] + 0.55, 0], 0.022, dark, 6); onSurf(BOOM, -3.2, PI/2, 0.02, cyl(0.06, 0.07, 0.05, 8), steel);
  rod([s.p[0] - 0.1, s.p[1] + 0.55, 0], [-8.5, 3.95, 0], 0.006, dark, 4); }
// radio altimeter antenna plates under the rear fuselage
[-1.25, -1.75].forEach(x => onSurf(POD, x, 270*D, 0.01, box(0.32, 0.03, 0.32, 0.01), dark));
// doppler (DISS) fairing under the boom root
onSurf(BOOM, -3.2, 270*D, 0.04, box(1.15, 0.12, 0.6, 0.04), greenD);
onSurf(BOOM, -3.2, 270*D, 0.10, box(1.0, 0.02, 0.48, 0.01), dark);
// nav lights at the outrigger tips, tail light, beacons
sph(0.05, greenL, OX + 0.1, OY + 0.02, 4.2, 1, 1, 1);
sph(0.05, redL, OX + 0.1, OY + 0.02, -4.2, 1, 1, 1);
add(cyl(0.05, 0.05, 0.08, 8), lampM, -9.08, 3.05, 0).rotation.z = PI/2;
onSurf(BOOM, -2.4, PI/2, 0.02, cyl(0.07, 0.08, 0.06, 10), steel); onSurf(BOOM, -2.4, PI/2, 0.07, new THREE.SphereGeometry(0.07, 10, 6, 0, 2*PI, 0, PI/2), redL);
onSurf(POD, 3.6, 270*D, 0.02, cyl(0.07, 0.08, 0.06, 10), steel); onSurf(POD, 3.6, 270*D, 0.07, new THREE.SphereGeometry(0.07, 10, 6, 0, 2*PI, 0, PI/2), redL);
// formation lights on the boom sides
[-3.0, -5.5].forEach(x => [0, PI].forEach(t => onSurf(BOOM, x, t + 0.35, 0.005, box(0.22, 0.02, 0.06, 0.008), lampM)));

// ======================= STEPS, HANDHOLDS, MIRROR =======================
// boarding step under the sliding door
{ const a = POD.surf(5.75, 236*D, 0.0).p, b = POD.surf(6.15, 236*D, 0.0).p;
  rod(a, [a[0], 0.55, -1.42], 0.022, steel, 6); rod(b, [b[0], 0.55, -1.42], 0.022, steel, 6);
  add(box(0.5, 0.03, 0.22, 0.01), steel, 5.95, 0.55, -1.40); }
// kick steps and handholds up to the engine deck (port side, ahead of the door)
[[6.85, 200], [6.85, 186], [6.9, 172]].forEach(([x, t]) => onSurf(POD, x, t*D, 0.004, box(0.2, 0.02, 0.08, 0.01), black));
[[6.6, 160], [6.95, 150]].forEach(([x, t]) => { const s = POD.surf(x, t*D, 0.0), n = s.n, e = 0.08;
  rod([s.p[0]-0.1, s.p[1], s.p[2]], [s.p[0]-0.1+n[0]*e, s.p[1]+n[1]*e, s.p[2]+n[2]*e], 0.014, steel, 5);
  rod([s.p[0]+0.1, s.p[1], s.p[2]], [s.p[0]+0.1+n[0]*e, s.p[1]+n[1]*e, s.p[2]+n[2]*e], 0.014, steel, 5);
  rod([s.p[0]-0.1+n[0]*e, s.p[1]+n[1]*e, s.p[2]+n[2]*e], [s.p[0]+0.1+n[0]*e, s.p[1]+n[1]*e, s.p[2]+n[2]*e], 0.014, steel, 5); });
// rear-view mirror on the port side of the cockpit
{ const s = POD.surf(7.6, 172*D, 0.0); rod(s.p, [s.p[0] + 0.15, s.p[1] + 0.1, s.p[2] - 0.32], 0.015, steel, 5);
  const mm = add(box(0.03, 0.14, 0.2, 0.01), dark, s.p[0] + 0.16, s.p[1] + 0.1, s.p[2] - 0.38); mm.rotation.y = 0.3; }

// ======================= TAIL SKID, REAR GUN =======================
{ const a = BOOM.surf(-5.35, 270*D, 0.0).p, b = BOOM.surf(-5.85, 270*D, 0.0).p;
  rod(a, [-5.65, 1.15, 0], 0.045, metal, 8); rod(b, [-5.68, 1.15, 0], 0.035, steel, 8);
  const sk = new THREE.CatmullRomCurve3([V3(-5.45, 1.18, 0), V3(-5.7, 1.08, 0), V3(-6.0, 1.1, 0), V3(-6.15, 1.2, 0)]);
  add(new THREE.TubeGeometry(sk, 8, 0.045, 8, false), steel);
  add(box(0.3, 0.06, 0.1, 0.02), dark, -5.75, 1.06, 0);
  onSurf(BOOM, -5.35, 270*D, 0.02, box(0.16, 0.08, 0.14, 0.02), steel); onSurf(BOOM, -5.85, 270*D, 0.02, box(0.16, 0.08, 0.14, 0.02), steel); }
// tail PKT in the clamshell doors
{ const s = POD.surf(-2.12, 275*D, 0.0);
  sph(0.13, greenD, s.p[0], s.p[1], s.p[2], 1, 1, 1);
  rod([s.p[0], s.p[1], s.p[2]], [s.p[0] - 0.75, s.p[1] - 0.08, s.p[2]], 0.018, dark, 6);
  add(cyl(0.03, 0.025, 0.12, 8), dark, s.p[0] - 0.8, s.p[1] - 0.085, s.p[2]).rotation.z = PI/2; }

// ======================= EXTRA STORE / GEAR / TANK DETAIL =======================
// S-8 rocket noses visible inside the front of each B-8V20 tube
[-1, 1].forEach(sd => [2.55, 3.20].forEach(pz => {
  const z = sd*pz, y = 1.80;
  const ring = (n, rr, ph) => { for(let k=0;k<n;k++){ const a = ph + k/n*2*PI; add(cyl(0.0, 0.022, 0.06, 6), steel, OX + 1.37, y + Math.sin(a)*rr, z + Math.cos(a)*rr).rotation.z = -PI/2; } };
  ring(7, 0.088, 0.2); ring(13, 0.172, 0);
  // pylon hooks + sway brace pads
  [-0.18, 0.18].forEach(dx => add(box(0.05, 0.06, 0.05, 0.01), steel, OX + dx, 2.07, z));
}));
// fuel tank seams + rivets
[-1, 1].forEach(sd => {
  const zc = sd*1.62;
  for(let i=0;i<14;i++){ const x = -0.25 + i*0.2; add(rivG, rivM, x, 1.12 + 0.46, zc + sd*0.0).position.y = 1.585; }
  for(let i=0;i<14;i++){ const x = -0.25 + i*0.2; const m = add(rivG, rivM, x, 1.12, zc + sd*0.425); m.rotation.x = PI/2; }
});
// brake lines and gear fittings
[-1, 1].forEach(sd => {
  rod([MGX - 0.08, 0.55, sd*(MGZ - 0.15)], [MGX - 0.05, 1.45, sd*1.6], 0.012, dark, 5);
  add(cyl(0.12, 0.12, 0.05, 14), steel, MGX, 0.43, sd*(MGZ - 0.165)).rotation.x = PI/2;          // brake disc housing
  add(box(0.18, 0.06, 0.06, 0.01), steel, MGX + 0.05, 1.45, sd*1.62);                              // oleo collar
});
// ======================= MORE SURFACE DETAIL =======================
// screws around every porthole
{ const ports = [[4.70,PI-WY],[4.00,PI-WY],[2.60,PI-WY],[1.80,PI-WY],[1.00,PI-WY],[0.20,PI-WY],[5.94,PI-6*D],[6.20,WY],[5.40,WY],[4.70,WY],[4.00,WY],[2.60,WY],[1.80,WY],[1.00,WY],[0.20,WY]];
  ports.forEach(([x, t]) => { const c = POD.surf(x, t); const r = 0.235;
    for(let k=0;k<8;k++){ const a = k/8*2*PI; const yy = c.p[1] + Math.sin(a)*r, xx = x + Math.cos(a)*r;
      // find theta for this height on the cabin side
      const s = POD.at(xx), sgn = c.p[2] > 0 ? 1 : -1, q = (yy - s[1]) / (yy >= s[1] ? s[3] : s[4]);
      const nn = yy >= s[1] ? s[5] : s[6], sn = Math.sign(q)*Math.pow(Math.min(1, Math.abs(q)), nn/2), th = sgn > 0 ? Math.asin(sn) : PI - Math.asin(sn);
      onSurf(POD, xx, th, 0.004, rivG, rivM); } }); }
// screws along the windscreen frames
for(let i=0;i<12;i++){ const x = 7.8 + i*0.1; onSurf(POD, x, 87.2*D, 0.018, rivG, steel); onSurf(POD, x, 92.8*D, 0.018, rivG, steel); }
for(let i=0;i<14;i++){ const t = 24 + i*10; if(Math.abs(t - 90) > 4) onSurf(POD, 8.25, t*D, 0.018, rivG, steel); }
for(let i=0;i<8;i++){ const x = 8.3 + i*0.085; onSurf(POD, x, 23*D, 0.018, rivG, steel); onSurf(POD, x, 157*D, 0.018, rivG, steel); }
// rivets around the sliding door
for(let i=0;i<9;i++){ const x = 5.48 + i*0.115; onSurf(POD, x, 172.8*D, 0.018, rivG, rivM); onSurf(POD, x, 225.3*D, 0.018, rivG, rivM); }
for(let i=0;i<9;i++){ const t = 176 + i*5.8; onSurf(POD, 5.49, t*D, 0.018, rivG, rivM); onSurf(POD, 6.39, t*D, 0.018, rivG, rivM); }
// lower pod rivet rows
rivets(POD, 3.65, 7.05, -40, -40, 22); rivets(POD, 3.65, 5.35, 220, 220, 11); rivets(POD, 6.5, 7.05, 220, 220, 4);
rivets(POD, -0.75, -1.9, -42, -46, 9); rivets(POD, -0.75, -1.9, 222, 226, 9);
// cowling hinge-line rivets
rivets(COWL, -1.5, 6.9, 31, 31, 56); rivets(COWL, -1.5, 6.9, 149, 149, 56);
// boom rivet rows above the team band
rivets(BOOM, -2.3, -8.1, 24, 24, 34); rivets(BOOM, -2.3, -8.1, 156, 156, 34);
// tail rotor drive shaft cover along the top of the boom (hinged sections)
for(let i=0;i<8;i++){
  const x1 = -2.2 - i*0.74, x0 = x1 - 0.7;
  patch(BOOM, x0, x1, 80*D, 100*D, 0.03, green, 4, 4);
  [[x0 + 0.04, 80], [x0 + 0.04, 100]].forEach(([x, t]) => patch(BOOM, x - 0.02, x + 0.02, (t - 2)*D, (t + 2)*D, 0.035, seamM, 1, 1));
  onSurf(BOOM, x0 + 0.35, 79*D, 0.04, box(0.08, 0.03, 0.05, 0.008), steel);
  onSurf(BOOM, x0 + 0.35, 101*D, 0.04, box(0.08, 0.03, 0.05, 0.008), steel);
}
// cover side walls (so the raised cover reads as a solid fairing)
[80, 100].forEach(t => patch(BOOM, -8.1, -2.2, (t - 0.6)*D, (t + 0.6)*D, 0.015, green, 12, 1));
// intermediate gearbox bulge at the fin root
latheX([[-7.75,0.0],[-7.65,0.16],[-7.4,0.2],[-7.15,0.16],[-7.05,0.0]], 14, green, 0, 3.08, 0);
// outrigger rivets
[-1, 1].forEach(sd => { for(let i=0;i<18;i++){ const z = sd*(1.3 + i*0.155); add(rivG, rivM, OX + 0.22, OY + 0.15, z); add(rivG, rivM, OX - 0.18, OY + 0.13, z); } });
// fuel tank end-cap rivet rings
[-1, 1].forEach(sd => [[2.62, 0.43], [-0.30, 0.41]].forEach(([x, r]) => { for(let k=0;k<12;k++){ const a = k/12*2*PI; const m = add(rivG, rivM, x, 1.12 + Math.sin(a)*r, sd*1.62 + Math.cos(a)*r*0.92); m.rotation.z = PI/2; } }));
// B-8V20 nose fairing rivet rings
[-1, 1].forEach(sd => [2.55, 3.20].forEach(pz => { for(let k=0;k<10;k++){ const a = k/10*2*PI; const m = add(rivG, rivM, OX + 1.1, 1.80 + Math.sin(a)*0.257, sd*pz + Math.cos(a)*0.257); m.quaternion.setFromUnitVectors(UP, V3(0, Math.sin(a), Math.cos(a))); } }));
// static ports, drain masts, cargo-hook hatch
[[7.1, -6], [7.1, 186], [6.95, -6], [6.95, 186]].forEach(([x, t]) => onSurf(POD, x, t*D, 0.003, cyl(0.04, 0.04, 0.012, 10), steel));
[[4.2, 262], [2.3, 278], [0.2, 262], [-0.4, 278]].forEach(([x, t]) => { const s = POD.surf(x, t*D, 0.0); rod(s.p, [s.p[0] - 0.12, s.p[1] - 0.09, s.p[2]], 0.014, steel, 5); });
hatch(POD, 3.0, 270, 0.6, 22, greenD);
hatch(POD, 5.0, 270, 0.5, 18, greenD);
// blade tip position lights
for(let b=0;b<NB;b++){ const g = new THREE.Group(); g.rotation.y = (b/NB)*2*PI + PI; g.position.y = HUBY; RG.add(g);
  const dg = new THREE.Group(); dg.position.x = 0.9; dg.rotation.z = -2.2*D; g.add(dg);
  add(box(0.06, 0.04, 0.06, 0.01), lampM, 0.58 + BL - 1.5 + 0.27, 0.0, -0.18, dg); }
} });
