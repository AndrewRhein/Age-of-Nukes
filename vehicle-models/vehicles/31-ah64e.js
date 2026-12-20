// Boeing AH-64E Apache Guardian — US Army attack helicopter.
// Built from scratch. Axes: +X nose, +Y up, +Z starboard. Units: metres. Parked on its wheels, blades static.
registerVehicle({ id:'ah64e', name:'AH-64E Apache Guardian', nation:'United States', role:'Attack helicopter', build(K){
const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
const root = K.root, team = mats.team;
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const PI = Math.PI, D2R = PI/180;

// ---------- materials: US Army dark aircraft green ----------
const body  = paint(0x3c4333);
const bodyD = paint(0x323828);
const bodyL = paint(0x485040);
const panel = paint(0x373e2f);
const rotorM = paint(0x2f3329);
const black = M(0x141514);
const dark  = mats.dark;
const steel = mats.steel;
const metal = M(0x6a6c66, {roughness:0.45, metalness:0.35});
const gunM  = M(0x2a2c2a, {roughness:0.55, metalness:0.2});
const glass = M(0x1c3a4c, {roughness:0.18, metalness:0.1});
const lens  = M(0x2c2140, {roughness:0.12, metalness:0.2});
const tyre  = mats.rubber;
const hub   = M(0x4b4e48, {roughness:0.6});
const lamp  = mats.lamp;
const red   = M(0xb3261e, {roughness:0.5});
const grn   = M(0x2aa84a, {roughness:0.5});
const white = M(0xd9d6cc);
const yellowTip = M(0xd8b324, {roughness:0.55});
const missileM = paint(0x4d5340);
const rocketM  = paint(0x454b3a);
const seat  = M(0x2d2a26);

// ---------- generic helpers ----------
function orient(m, xa, ya){
  const X = xa.clone().normalize();
  const Y = ya.clone().sub(X.clone().multiplyScalar(ya.dot(X))).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  return m;
}
// round rod between two points
function rod(a, b, r, mat, seg=8, parent=root){
  const d = b.clone().sub(a), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
  m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
  return m;
}
// rectangular bar between two points (local Y roughly along `up`)
function bar(a, b, w, h, mat, up=V(0,1,0), parent=root){
  const d = b.clone().sub(a), L = d.length();
  const m = add(box(L, h, w, Math.min(0.02, h*0.2)), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
  orient(m, d, Math.abs(d.clone().normalize().dot(up)) > 0.95 ? V(1,0,0) : up);
  return m;
}
// loft through cross-sections {x, pts:[[z,y]...]} (equal point counts), faces wound outward
function loft(secs, mat, parent=root, caps=true){
  const n = secs[0].pts.length, pos = [];
  const cen = s => { let z=0, y=0; s.pts.forEach(p => { z+=p[0]; y+=p[1]; }); return [s.x, y/n, z/n]; };
  const P = (s,i) => [s.x, s.pts[i][1], s.pts[i][0]];
  const tri = (a,b,c,o) => {
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
    if(nx*nx+ny*ny+nz*nz < 1e-12) return;
    const mx=(a[0]+b[0]+c[0])/3-o[0], my=(a[1]+b[1]+c[1])/3-o[1], mz=(a[2]+b[2]+c[2])/3-o[2];
    if(nx*mx+ny*my+nz*mz < 0) pos.push(...a,...c,...b); else pos.push(...a,...b,...c);
  };
  for(let k=0;k<secs.length-1;k++){
    const s0 = secs[k], s1 = secs[k+1], c0 = cen(s0), c1 = cen(s1);
    for(let i=0;i<n;i++){
      const j = (i+1)%n;
      const A=P(s0,i), B=P(s0,j), C=P(s1,j), Dd=P(s1,i);
      const o1 = [(c0[0]*2+c1[0])/3, (c0[1]*2+c1[1])/3, (c0[2]*2+c1[2])/3];
      const o2 = [(c0[0]+c1[0]*2)/3, (c0[1]+c1[1]*2)/3, (c0[2]+c1[2]*2)/3];
      tri(A,B,C,o1); tri(A,C,Dd,o2);
    }
  }
  if(caps){
    [[secs[0], secs[1]], [secs[secs.length-1], secs[secs.length-2]]].forEach(([s, nb]) => {
      const c = cen(s), dir = Math.sign(nb.x - s.x) || 1, o = [c[0]+dir*0.5, c[1], c[2]];
      for(let i=0;i<n;i++){ const j=(i+1)%n; tri(c, P(s,i), P(s,j), o); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const p = g.attributes.position, uv = new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i) + p.getZ(i)*0.7; uv[i*2+1] = p.getY(i) + p.getZ(i)*0.7; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return add(g, mat, 0, 0, 0, parent);
}
// octagonal section helpers
const sec8 = (x, yb, ym1, ym2, yt, wb, wm, wt, cz=0) => ({x, pts:[[cz+wb,yb],[cz+wm,ym1],[cz+wm,ym2],[cz+wt,yt],[cz-wt,yt],[cz-wm,ym2],[cz-wm,ym1],[cz-wb,yb]]});
const oct = (x, hw, hh, cz, cy, ch=0.3) => sec8(x, cy-hh, cy-hh*(1-2*ch), cy+hh*(1-2*ch), cy+hh, hw*(1-ch), hw, hw*(1-ch), cz);
const ring = (x, r, cz, cy, n=12, sy=1) => ({x, pts:[...Array(n)].map((_,i) => [cz+Math.cos(i/n*2*PI)*r, cy+Math.sin(i/n*2*PI)*r*sy])});

// =====================================================================
// FUSELAGE: narrow tandem-cockpit body tapering into the tail boom
// =====================================================================
const FUS = [
  sec8( 4.66, 1.12, 1.25, 1.55, 1.66, 0.20, 0.34, 0.22),
  sec8( 4.30, 0.96, 1.12, 1.64, 1.80, 0.28, 0.44, 0.31),
  sec8( 3.80, 0.86, 1.02, 1.74, 1.92, 0.33, 0.51, 0.37),
  sec8( 3.00, 0.80, 0.98, 1.82, 2.00, 0.36, 0.55, 0.42),
  sec8( 2.50, 0.79, 0.97, 1.94, 2.12, 0.36, 0.56, 0.44),
  sec8( 2.00, 0.78, 0.96, 2.06, 2.25, 0.36, 0.56, 0.44),
  sec8( 1.20, 0.80, 0.98, 2.12, 2.31, 0.36, 0.56, 0.44),
  sec8( 0.40, 0.85, 1.03, 2.16, 2.40, 0.36, 0.56, 0.40),
  sec8(-0.60, 0.93, 1.11, 2.16, 2.42, 0.34, 0.54, 0.38),
  sec8(-1.80, 1.06, 1.23, 2.12, 2.36, 0.32, 0.50, 0.34),
  sec8(-3.00, 1.24, 1.38, 2.06, 2.26, 0.27, 0.40, 0.28),
  sec8(-4.00, 1.29, 1.40, 2.00, 2.13, 0.22, 0.32, 0.22),
  sec8(-6.50, 1.25, 1.33, 1.88, 1.98, 0.17, 0.25, 0.17),
  sec8(-8.30, 1.22, 1.30, 1.80, 1.90, 0.15, 0.22, 0.15),
  sec8(-9.55, 1.32, 1.40, 1.82, 1.90, 0.11, 0.17, 0.11),
];
const fus = loft(FUS, body); fus.name = 'fuselage';

// surface sampler on the fuselage loft: edge e (0..7) of the octagon, t along the edge
function fusSec(x){
  let k = 0; while(k < FUS.length-2 && x < FUS[k+1].x) k++;
  const a = FUS[k], b = FUS[k+1], t = Math.max(0, Math.min(1, (x - a.x)/(b.x - a.x)));
  return a.pts.map((p,i) => [p[0] + (b.pts[i][0]-p[0])*t, p[1] + (b.pts[i][1]-p[1])*t]);
}
function surf(x, e, t=0.5){
  const s = fusSec(x), A = s[e], B = s[(e+1)%8];
  const z = A[0] + (B[0]-A[0])*t, y = A[1] + (B[1]-A[1])*t;
  let cz=0, cy=0; s.forEach(p => { cz+=p[0]; cy+=p[1]; }); cz/=8; cy/=8;
  let nz = (B[1]-A[1]), ny = -(B[0]-A[0]);
  if(nz*(z-cz) + ny*(y-cy) < 0){ nz=-nz; ny=-ny; }
  const n = V(0, ny, nz).normalize();
  return {p:V(x,y,z), n};
}
// place a geometry flush on the fuselage: local Y = surface normal, local X along the body (following slope)
function onFus(geo, mat, x, e, t, lift=0, len=0.3){
  const a = surf(x - len/2, e, t), b = surf(x + len/2, e, t), c = surf(x, e, t);
  const m = add(geo, mat, c.p.x + c.n.x*lift, c.p.y + c.n.y*lift, c.p.z + c.n.z*lift);
  orient(m, b.p.clone().sub(a.p), c.n);
  return m;
}

// forward avionics bays ("cheeks") along both sides of the cockpits
[-1,1].forEach(s => {
  const zi = 0.48, zo = 0.80, zt = 0.74;
  frustum([[3.98,s*zi],[3.55,s*zo],[0.95,s*zo],[0.70,s*zi]], [[3.80,s*zi],[3.45,s*zt],[1.05,s*zt],[0.82,s*zi]], 1.14, 1.90, body);
  // bay underside fairing
  frustum([[3.7,s*zi],[3.4,s*(zo-0.02)],[1.05,s*(zo-0.02)],[0.85,s*zi]], [[3.98,s*zi],[3.55,s*zo],[0.95,s*zo],[0.70,s*zi]], 1.02, 1.14, bodyD);
});

// =====================================================================
// CANOPIES: stepped tandem cockpits, flat-plate glazing with frames
// =====================================================================
const can = (x, ys, yt, ws, wt) => ({x, pts:[[ws,ys],[wt,yt],[-wt,yt],[-ws,ys]]});
// front (co-pilot/gunner) canopy
const C1 = [can(4.02, 1.90, 1.95, 0.40, 0.36), can(3.52, 1.95, 2.56, 0.43, 0.27), can(2.70, 2.00, 2.58, 0.44, 0.27), can(2.48, 2.08, 2.44, 0.44, 0.30)];
loft(C1, glass);
// rear (pilot) canopy, higher
const C2 = [can(2.64, 2.12, 2.30, 0.44, 0.36), can(2.16, 2.24, 3.00, 0.44, 0.27), can(1.22, 2.30, 3.02, 0.44, 0.27)];
loft(C2, glass);
// turtledeck behind pilot sloping into the transmission fairing
loft([can(1.26, 2.30, 3.02, 0.44, 0.27), can(0.70, 2.38, 2.80, 0.42, 0.28), can(0.05, 2.40, 2.62, 0.40, 0.30)], body);

// canopy frames: section bows and longitudinal rails
function canopyFrames(C){
  C.forEach((s,i) => {
    const p = s.pts.map(([z,y]) => V(s.x, y, z));
    for(let k=0;k<3;k++) bar(p[k], p[k+1], 0.05, 0.05, dark, V(1,0,0));
  });
  for(let i=0;i<C.length-1;i++){
    for(let k=0;k<4;k++){
      const a = C[i].pts[k], b = C[i+1].pts[k];
      bar(V(C[i].x, a[1], a[0]), V(C[i+1].x, b[1], b[0]), 0.05, 0.05, dark);
    }
  }
}
canopyFrames(C1); canopyFrames(C2);

// =====================================================================
// TRANSMISSION FAIRING (doghouse) and ENGINE NACELLES
// =====================================================================
const rect = (x, yb, yt, w, ch=0.12) => ({x, pts:[[w,yb],[w,yt-ch],[w-ch,yt],[-w+ch,yt],[-w,yt-ch],[-w,yb]]});
const DOG = [rect(0.85, 2.15, 2.42, 0.42), rect(0.45, 2.15, 2.92, 0.46), rect(-1.30, 2.15, 2.96, 0.46), rect(-2.10, 2.10, 2.70, 0.40), rect(-2.75, 2.05, 2.32, 0.30)];
loft(DOG, body);
const NAC = {};

const NZ = 0.93, NY = 2.12;
[-1,1].forEach(s => {
  const cz = s*NZ;
  NAC[s] = [oct(0.98, 0.27, 0.29, cz, NY), oct(0.80, 0.37, 0.39, cz, NY), oct(-0.40, 0.40, 0.42, cz, NY), oct(-1.90, 0.40, 0.41, cz, NY), oct(-2.50, 0.34, 0.35, cz, NY), oct(-2.85, 0.27, 0.28, cz, NY)];
  loft(NAC[s], body);
  // engine pylon fairing joining nacelle to fuselage
  add(box(3.0, 0.5, 0.42, 0.05), body, -0.75, 2.05, s*0.66);
  // intake: lip ring and dark throat with spinner
  const lip = add(new THREE.TorusGeometry(0.24, 0.05, 6, 12), bodyD, 0.99, NY, cz); lip.rotation.y = PI/2;
  add(cyl(0.22, 0.22, 0.05, 12), black, 0.98, NY, cz).rotation.z = PI/2;
  add(cyl(0.02, 0.09, 0.16, 10), metal, 1.02, NY, cz).rotation.z = -PI/2;
});

// =====================================================================
// STUB WINGS with pylons
// =====================================================================
const WY0 = 1.50, WY1 = 1.65;
[-1,1].forEach(s => {
  plate([[0.58, s*0.45], [0.47, s*2.62], [-0.50, s*2.62], [-0.72, s*0.45]], WY0, WY1, body, root, 0.04);
});

// =====================================================================
// MAIN LANDING GEAR (trailing arm) and TAILWHEEL
// =====================================================================
const WR = 0.33, WX = 2.0, WZ = 1.0;
function wheel(x, y, z, r, w, parent=root){
  const g = group(x, y, z, parent);
  const t = add(new THREE.TorusGeometry(r*0.72, r*0.28, 8, 18), tyre, 0, 0, 0, g);
  const rim = add(cyl(r*0.62, r*0.62, w*0.8, 14), hub, 0, 0, 0, g); rim.rotation.x = PI/2;
  t.scale.z = w/(r*0.56);
  return g;
}
[-1,1].forEach(s => {
  wheel(WX, WR, s*WZ, WR, 0.22);
  // gear sponson on the fuselage side
  add(box(1.25, 0.32, 0.32, 0.05), bodyD, 2.25, 0.98, s*0.58);
  // trailing arm from pivot to axle, shock strut, axle
  rod(V(2.62, 0.95, s*0.72), V(WX, WR, s*0.84), 0.06, steel);
  rod(V(2.18, 1.10, s*0.72), V(2.24, 0.60, s*0.80), 0.055, metal);
  rod(V(WX, WR, s*0.80), V(WX, WR, s*0.92), 0.05, steel);
});
// tailwheel
const TWX = -8.35, TWR = 0.19;
wheel(TWX, TWR, 0, TWR, 0.13);
rod(V(TWX+0.22, 1.28, 0), V(TWX+0.05, 0.55, 0), 0.06, metal);
[-1,1].forEach(s => rod(V(TWX+0.05, 0.6, s*0.08), V(TWX, TWR, s*0.08), 0.03, steel));
add(box(0.12, 0.08, 0.24), steel, TWX+0.05, 0.58, 0);

// =====================================================================
// TAIL: fin, stabilator, tail rotor
// =====================================================================
const FIN = [[-8.00,1.85],[-9.15,3.30],[-9.55,3.42],[-9.82,3.22],[-9.88,1.90],[-9.68,1.40],[-8.70,1.45]];
const fin = extrude(FIN, 0.22, body, 0, root, 0.04); fin.name = 'fin';
plate([[-9.45,0.05],[-9.55,1.70],[-10.12,1.70],[-10.12,0.05],[-10.12,-1.70],[-9.55,-1.70],[-9.45,-0.05]], 1.52, 1.60, body, root, 0.02);
// tail rotor gearbox on the port side of the fin top
const TRX = -9.40, TRY = 3.05, TRZ = -0.44;
rod(V(TRX, TRY, -0.05), V(TRX, TRY, -0.32), 0.15, body, 10);
rod(V(TRX, TRY, -0.30), V(TRX, TRY, TRZ+0.02), 0.08, metal, 10);

// =====================================================================
// MAIN ROTOR: mast, hub, four drooping blades, Longbow radome
// =====================================================================
const MX = 0.10, HY = 3.68;
add(cyl(0.26, 0.36, 0.40, 12), body, MX, 3.10, 0);
add(cyl(0.12, 0.12, 0.80, 10), metal, MX, 3.50, 0);
add(cyl(0.38, 0.38, 0.06, 16), steel, MX, 3.36, 0);
add(cyl(0.36, 0.36, 0.05, 16), metal, MX, 3.43, 0);
add(cyl(0.24, 0.26, 0.30, 12), hub, MX, HY, 0);
const tipDroop = 0.36;
const droop = r => tipDroop * Math.pow(Math.max(0, r-0.9)/6.4, 2);
for(let b=0;b<4;b++){
  const az = (45 + 90*b) * D2R;
  const g = group(MX, 0, 0); g.rotation.y = az;
  // pitch housing
  add(cyl(0.10, 0.11, 0.62, 10), metal, 0.50, HY, 0, g).rotation.z = PI/2;
  // root cuff
  add(box(0.55, 0.12, 0.36, 0.03), rotorM, 1.02, HY - droop(1.02), 0, g);
  // blade segments following the droop curve
  const N = 14, r0 = 1.20, r1 = 7.05;
  for(let i=0;i<N;i++){
    const ra = r0 + (r1-r0)*i/N, rb = r0 + (r1-r0)*(i+1)/N, rm = (ra+rb)/2;
    const ya = HY - droop(ra), yb = HY - droop(rb), ang = Math.atan2(yb-ya, rb-ra);
    const seg = add(box(rb-ra+0.03, 0.07, 0.533, 0.015), rotorM, rm, (ya+yb)/2, 0, g);
    seg.rotation.z = ang;
    // nickel leading-edge erosion strip (rotor turns anticlockwise from above, so the leading edge is local -z)
    const le = add(box(rb-ra+0.02, 0.045, 0.05, 0.008), metal, rm, (ya+yb)/2, -0.27, g);
    le.rotation.z = ang;
  }
  // swept tip cap, trim tab, root bolts, cuff fairing
  const yt = HY - droop(7.05), tipA = Math.atan2(-(droop(7.3)-droop(7.0)), 0.3);
  const tip = add(box(0.30, 0.06, 0.40, 0.015), rotorM, 7.17, yt - 0.01, 0.07, g); tip.rotation.set(0, -0.35, tipA);
  add(box(0.08, 0.062, 0.12, 0.01), yellowTip, 7.0, yt, -0.20, g).rotation.z = tipA;
  const tab = add(box(0.40, 0.025, 0.10, 0.006), metal, 5.0, HY - droop(5.0), 0.30, g); tab.rotation.z = Math.atan2(-(droop(5.2)-droop(4.8)), 0.4);
  [0.86, 1.10].forEach(r => add(cyl(0.035, 0.035, 0.18, 8), steel, r, HY - droop(r), 0.0, g));
  // hub arm: strap-pack housing, lead-lag damper with rod ends, pitch horn and pitch link, droop stop
  add(box(0.26, 0.17, 0.30, 0.03), hub, 0.32, HY, 0, g);
  add(cyl(0.045, 0.045, 0.46, 8), steel, 0.50, HY + 0.02, 0.17, g).rotation.z = PI/2;
  add(new THREE.SphereGeometry(0.05, 8, 6), metal, 0.26, HY + 0.02, 0.17, g);
  add(new THREE.SphereGeometry(0.05, 8, 6), metal, 0.74, HY + 0.02, 0.17, g);
  add(box(0.08, 0.06, 0.12), metal, 0.74, HY + 0.02, 0.10, g);
  add(box(0.08, 0.06, 0.12), metal, 0.26, HY + 0.02, 0.10, g);
  bar(V(0.45, HY-0.04, -0.06), V(0.45, HY-0.08, -0.21), 0.06, 0.05, metal, V(0,1,0), g);
  rod(V(0.45, HY-0.08, -0.21), V(0.30, 3.455, -0.20), 0.022, metal, 6, g);
  add(new THREE.SphereGeometry(0.03, 6, 5), steel, 0.30, 3.455, -0.20, g);
  add(box(0.10, 0.06, 0.10), steel, 0.24, HY - 0.15, 0, g);
}
// Longbow fire-control radar radome on the mast
add(cyl(0.10, 0.12, 0.50, 10), metal, MX, 4.05, 0);
const dome = add(new THREE.SphereGeometry(0.52, 18, 10), bodyL, MX, 4.60, 0); dome.scale.y = 0.58;

// =====================================================================
// NOSE SENSORS: TADS turret (drum + two side housings) and PNVS on top
// =====================================================================
add(box(0.30, 0.22, 0.30, 0.04), bodyD, 4.72, 1.30, 0);                        // TADS mount
add(cyl(0.25, 0.25, 0.44, 16), bodyD, 4.92, 1.17, 0);                          // drum
add(cyl(0.20, 0.25, 0.06, 16), bodyD, 4.92, 1.42, 0);
add(cyl(0.25, 0.20, 0.06, 16), bodyD, 4.92, 0.92, 0);
[-1,1].forEach(s => {
  add(box(0.52, 0.40, 0.20, 0.05), bodyD, 4.97, 1.17, s*0.33);                  // side housings
  add(box(0.04, 0.24, 0.13), lens, 5.24, 1.20, s*0.33);                        // sensor windows
  add(box(0.05, 0.30, 0.17, 0.02), black, 5.21, 1.20, s*0.33);
  add(box(0.30, 0.04, 0.22), bodyL, 4.95, 1.38, s*0.33);                       // housing top lip
});
add(box(0.04, 0.16, 0.16), lens, 5.17, 1.12, 0);                               // centre (laser) window
add(box(0.05, 0.22, 0.22, 0.02), black, 5.15, 1.12, 0);
// PNVS
add(cyl(0.12, 0.14, 0.12, 12), bodyD, 4.55, 1.76, 0);
const pn = add(new THREE.SphereGeometry(0.17, 14, 10), bodyD, 4.70, 1.80, 0); pn.scale.set(1.1, 0.85, 1);
add(box(0.05, 0.12, 0.14), lens, 4.87, 1.80, 0);
add(box(0.20, 0.16, 0.24, 0.03), bodyD, 4.58, 1.74, 0);

// =====================================================================
// M230 30 mm CHAIN GUN in the chin turret
// =====================================================================
add(cyl(0.24, 0.26, 0.12, 14), bodyD, 3.15, 0.76, 0);                          // turret ring
add(box(0.36, 0.14, 0.34, 0.03), gunM, 3.15, 0.66, 0);                          // yoke
add(box(0.70, 0.18, 0.22, 0.03), gunM, 3.30, 0.56, 0);                          // receiver
add(box(0.40, 0.12, 0.12, 0.02), gunM, 3.80, 0.57, 0);                          // barrel housing
rod(V(3.95, 0.57, 0), V(4.78, 0.57, 0), 0.035, gunM, 10);                       // barrel
add(cyl(0.05, 0.05, 0.14, 10), gunM, 4.75, 0.57, 0).rotation.z = PI/2;          // muzzle brake
rod(V(3.15, 0.62, 0.13), V(3.62, 0.56, 0.13), 0.022, metal, 6);                // elevation actuator
// ammunition feed chute climbing into the belly
{ const P = [V(3.08,0.55,-0.13), V(3.00,0.62,-0.17), V(2.92,0.70,-0.19), V(2.84,0.77,-0.20), V(2.76,0.84,-0.20)];
  for(let i=0;i<P.length-1;i++) bar(P[i], P[i+1].clone().add(P[i+1].clone().sub(P[i]).multiplyScalar(0.15)), 0.12, 0.07, dark, V(0,0,1)); }

// =====================================================================
// ENGINE EXHAUSTS: "black hole" IR suppressors turning outboard
// =====================================================================
[-1,1].forEach(s => {
  const g = group(-2.78, NY, s*NZ); g.rotation.y = -s*0.6;
  add(box(0.80, 0.42, 0.36, 0.05), body, -0.30, 0, 0, g);
  add(box(0.05, 0.34, 0.28), black, -0.71, 0, 0, g);
  for(let i=0;i<3;i++) add(box(0.04, 0.02, 0.28), steel, -0.72, -0.10 + i*0.10, 0, g);
  add(box(0.06, 0.44, 0.38, 0.02), bodyD, -0.68, 0, 0, g);
});

// =====================================================================
// WING STORES: pylons, Hellfire launchers (inboard), rocket pods (outboard)
// =====================================================================
function hellfire(x, y, z){
  const L = 1.63, R = 0.089, x0 = x - L/2;
  rod(V(x0+0.10, y, z), V(x0+L-0.18, y, z), R, missileM, 12);
  const nose = add(new THREE.SphereGeometry(R, 12, 8, 0, 2*PI, 0, PI/2), missileM, x0+L-0.18, y, z); nose.rotation.z = -PI/2; nose.scale.y = 1.6;
  add(cyl(R*0.55, R*0.55, 0.02, 10), lens, x0+L-0.04, y, z).rotation.z = PI/2;
  add(cyl(R*0.98, R*0.98, 0.10, 12), dark, x0+0.08, y, z).rotation.z = PI/2;  // motor end
  add(cyl(R*0.55, R*0.7, 0.05, 10), black, x0+0.01, y, z).rotation.z = PI/2;  // nozzle
  add(cyl(R*1.03, R*1.03, 0.03, 12), yellowTip, x0+L-0.40, y, z).rotation.z = PI/2; // warhead band
  add(cyl(R*1.03, R*1.03, 0.02, 12), dark, x0+0.75, y, z).rotation.z = PI/2;
  for(let k=0;k<4;k++){
    const a = PI/4 + k*PI/2, cy = Math.cos(a), sz = Math.sin(a);
    const can = add(box(0.10, 0.05, 0.012, 0.004), missileM, x0+L-0.42, y + cy*(R+0.02), z + sz*(R+0.02)); can.rotation.x = -a;
    const wng = add(box(0.40, 0.10, 0.012, 0.004), missileM, x0+0.40, y + cy*(R+0.045), z + sz*(R+0.045)); wng.rotation.x = -a;
    const fin = add(box(0.10, 0.08, 0.012, 0.004), missileM, x0+0.10, y + cy*(R+0.035), z + sz*(R+0.035)); fin.rotation.x = -a;
  }
  add(box(0.30, 0.04, 0.05), steel, x, y + R + 0.01, z);                        // rail hanger shoe
}
function rocketPod(x, y, z){
  const R = 0.20, L = 1.68;
  add(cyl(R, R, L, 18), rocketM, x, y, z).rotation.z = PI/2;
  [-0.62, 0.62].forEach(dx => add(cyl(R+0.012, R+0.012, 0.06, 18), bodyD, x+dx, y, z).rotation.z = PI/2);
  [1,-1].forEach(e => {
    add(cyl(R*0.96, R*0.96, 0.02, 18), bodyD, x + e*(L/2+0.005), y, z).rotation.z = PI/2;
    const tubes = [[0,0]];
    for(let i=0;i<6;i++) tubes.push([Math.cos(i*PI/3)*0.068, Math.sin(i*PI/3)*0.068]);
    for(let i=0;i<12;i++) tubes.push([Math.cos(i*PI/6+PI/12)*0.140, Math.sin(i*PI/6+PI/12)*0.140]);
    tubes.forEach(([dz,dy]) => {
      add(cyl(0.031, 0.031, 0.03, 8), black, x + e*(L/2+0.012), y+dy, z+dz).rotation.z = PI/2;
      if(e > 0) add(cyl(0.004, 0.026, 0.05, 8), white, x + L/2 - 0.005, y+dy, z+dz).rotation.z = -PI/2;
    });
  });
  [-0.35, 0.35].forEach(dx => add(box(0.08, 0.06, 0.06), steel, x+dx, y+R+0.01, z));   // suspension lugs
}
[-1,1].forEach(s => {
  [1.35, 2.10].forEach((zz, k) => {
    const z = s*zz;
    add(box(0.82, 0.30, 0.10, 0.03), body, 0.05, 1.37, z);                      // pylon
    add(box(0.30, 0.06, 0.16, 0.02), bodyD, 0.05, 1.50, z);                      // pylon pivot fairing
    if(k === 0){
      // M299 launcher: spine, two rail arms, four rails, four missiles
      add(box(1.30, 0.52, 0.06, 0.02), bodyD, 0.02, 0.98, z);
      [1.14, 0.86].forEach(yy => {
        add(box(1.20, 0.05, 0.48, 0.015), bodyD, 0.02, yy, z);
        [-1,1].forEach(q => {
          add(box(1.25, 0.04, 0.06), steel, 0.02, yy-0.04, z + q*0.20);
          hellfire(0.02, yy-0.06-0.10, z + q*0.20);
        });
      });
    } else {
      rocketPod(0.02, 1.02, z);
    }
  });
  // wingtip fairing with navigation light
  add(box(0.80, 0.18, 0.10, 0.03), body, 0.02, 1.575, s*2.66);
  add(box(0.12, 0.08, 0.04), s > 0 ? grn : red, 0.30, 1.60, s*2.72);
});

// =====================================================================
// TAIL ROTOR: four-blade "scissor" rotor on the port side of the fin
// =====================================================================
add(cyl(0.14, 0.14, 0.16, 12), hub, TRX, TRY, TRZ).rotation.x = PI/2;
add(cyl(0.02, 0.10, 0.12, 10), metal, TRX, TRY, TRZ-0.14).rotation.x = -PI/2;
[[-10, -0.035], [170, -0.035], [45, 0.035], [225, 0.035]].forEach(([deg, dz]) => {
  const g = group(TRX, TRY, TRZ+dz); g.rotation.z = deg*D2R;
  add(box(0.30, 0.10, 0.05, 0.015), metal, 0.20, 0, 0, g);                       // root fitting
  add(box(1.08, 0.25, 0.04, 0.012), rotorM, 0.86, 0, 0, g);                      // blade
  add(box(0.18, 0.252, 0.042, 0.01), yellowTip, 1.31, 0, 0, g);                  // tip band
  add(box(1.00, 0.03, 0.045), metal, 0.88, 0.125, 0, g);                        // leading-edge strip
});

// =====================================================================
// MARKINGS: segmented team band along both tail-boom sides, nacelle bands, fin bands
// =====================================================================
for(let x=-3.55; x>-7.9; x-=0.66){
  onFus(box(0.54, 0.025, 0.17), team, x, 1, 0.5, 0.008, 0.54);
  onFus(box(0.54, 0.025, 0.17), team, x, 5, 0.5, 0.008, 0.54);
}
[-1,1].forEach(s => {
  loft([oct(-0.95, 0.418, 0.438, s*NZ, NY), oct(-1.25, 0.418, 0.437, s*NZ, NY)], team);
  add(box(1.17, 0.18, 0.02), team, -9.24, 2.62, s*0.115);
});

// =====================================================================
// DETAIL PASS
// =====================================================================
const studM = M(0x2e3328, {roughness:0.7});
const latchM = M(0x2c3025, {roughness:0.6});
// generic surface sampler on any loft section list (sections ordered nose to tail)
function secAt(S, x){
  let k = 0; while(k < S.length-2 && x < S[k+1].x) k++;
  const a = S[k], b = S[k+1], t = Math.max(0, Math.min(1, (x - a.x)/(b.x - a.x)));
  return a.pts.map((p,i) => [p[0] + (b.pts[i][0]-p[0])*t, p[1] + (b.pts[i][1]-p[1])*t]);
}
function surfS(S, x, e, t=0.5){
  const s = secAt(S, x), n = s.length, A = s[e], B = s[(e+1)%n];
  const z = A[0] + (B[0]-A[0])*t, y = A[1] + (B[1]-A[1])*t;
  let cz=0, cy=0; s.forEach(p => { cz+=p[0]; cy+=p[1]; }); cz/=n; cy/=n;
  let nz = (B[1]-A[1]), ny = -(B[0]-A[0]);
  if(nz*(z-cz) + ny*(y-cy) < 0){ nz=-nz; ny=-ny; }
  return {p:V(x,y,z), n:V(0,ny,nz).normalize(), L:Math.hypot(B[0]-A[0], B[1]-A[1])};
}
// access panel: thin raised plate with a ring of fastener heads
function panelAt(c, axis, nrm, w, h, sp=0.11, mat=panel){
  const X = axis.clone().normalize(), Y = nrm.clone().sub(X.clone().multiplyScalar(nrm.dot(X))).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y);
  const pm = add(box(w, 0.012, h, 0.004), mat, c.x+Y.x*0.004, c.y+Y.y*0.004, c.z+Y.z*0.004); orient(pm, X, Y);
  const pts = [], nu = Math.max(2, Math.round(w/sp)), nv = Math.max(1, Math.round(h/sp));
  const hu = w/2 - 0.025, hv = h/2 - 0.025;
  for(let i=0;i<=nu;i++){ const u = -hu + 2*hu*i/nu; pts.push([u,-hv],[u,hv]); }
  for(let j=1;j<nv;j++){ const v = -hv + 2*hv*j/nv; pts.push([-hu,v],[hu,v]); }
  pts.forEach(([u,v]) => {
    const q = c.clone().addScaledVector(X,u).addScaledVector(Z,v).addScaledVector(Y,0.012);
    orient(add(box(0.024, 0.014, 0.024, 0.004), studM, q.x, q.y, q.z), X, Y);
  });
}
function lpanel(S, x, e, t, w, hf, sp){
  const c = surfS(S, x, e, t), a = surfS(S, x+0.15, e, t).p.sub(surfS(S, x-0.15, e, t).p);
  panelAt(c.p, a, c.n, w, c.L*hf, sp);
}
// any small part placed flush on a loft surface
function onS(S, geo, mat, x, e, t, lift=0){
  const c = surfS(S, x, e, t), a = surfS(S, x+0.15, e, t).p.sub(surfS(S, x-0.15, e, t).p);
  const m = add(geo, mat, c.p.x + c.n.x*lift, c.p.y + c.n.y*lift, c.p.z + c.n.z*lift);
  orient(m, a, c.n); return m;
}
const tY = (x, e, y) => { const s = secAt(FUS, x); const A = s[e], B = s[(e+1)%8]; return (y - A[1])/(B[1]-A[1]); };

// ---- fuselage access panels ----
for(let x=4.15; x>-9.0; x-=0.62){
  if(!(x < 3.05 && x > 1.4) && !(x < -2.55 && x > -3.65)) [0,6].forEach(e => lpanel(FUS, x, e, 0.5, 0.46, 0.62, 0.11));
  if(!(x < 3.55 && x > 2.75) && !(x < -7.85 && x > -8.6)) lpanel(FUS, x, 7, 0.5, 0.46, 0.55, 0.11);
}
for(let x=-3.55; x>-7.9; x-=0.66) [1,5].forEach(e => {
  lpanel(FUS, x, e, 0.16, 0.50, 0.22, 0.12);
  lpanel(FUS, x, e, 0.84, 0.50, 0.22, 0.12);
});
for(let x=-3.4; x>-8.0; x-=0.66) [2,4].forEach(e => lpanel(FUS, x, e, 0.5, 0.48, 0.6, 0.12));
[-1.3, -1.95].forEach(x => [1,5].forEach(e => lpanel(FUS, x, e, tY(x, e, 1.32), 0.5, 0.22, 0.12)));
[4.45, 4.18].forEach(x => { lpanel(FUS, x, 3, 0.5, 0.22, 0.6, 0.1); [2,4].forEach(e => lpanel(FUS, x, e, 0.5, 0.22, 0.55, 0.1)); });
// cheek-bay panels (flat outer faces), louvres and a step
[-1,1].forEach(s => {
  const n = V(0, 0.08, s).normalize();
  [[3.05,1.52,0.62,0.42],[2.25,1.52,0.62,0.42],[1.45,1.52,0.62,0.42]].forEach(([x,y,w,h]) => panelAt(V(x,y,s*0.775), V(1,0,0), n, w, h, 0.1));
  for(let i=0;i<6;i++) add(box(0.30, 0.025, 0.03), dark, 1.45, 1.27 + i*0.022, s*0.79);
  add(box(0.20, 0.03, 0.06), latchM, 2.6, 1.2, s*0.80);                         // fold-out step
  add(box(0.20, 0.03, 0.06), latchM, 1.7, 1.2, s*0.80);
  // CMWS / RWR sensors on the forward cheek corners
  add(new THREE.SphereGeometry(0.06, 10, 8), dark, 3.72, 1.62, s*0.70);
  add(cyl(0.055, 0.065, 0.05, 10), bodyD, 3.70, 1.62, s*0.67).rotation.x = PI/2;
  add(new THREE.SphereGeometry(0.05, 10, 8), dark, 3.70, 1.30, s*0.70);
  // pitot probe on the cheek top
  add(box(0.10, 0.05, 0.05), bodyD, 3.55, 1.92, s*0.62);
  rod(V(3.55, 1.95, s*0.62), V(3.95, 1.95, s*0.62), 0.012, metal, 6);
  // canopy side-door handles and hinges, door mid frames
  add(box(0.12, 0.03, 0.03), metal, 3.0, 2.05, s*0.445);
  add(box(0.12, 0.03, 0.03), metal, 1.65, 2.35, s*0.445);
  bar(V(3.10, 1.97, s*0.435), V(3.10, 2.57, s*0.27), 0.04, 0.04, dark, V(1,0,0));
  bar(V(1.70, 2.27, s*0.435), V(1.70, 3.01, s*0.27), 0.04, 0.04, dark, V(1,0,0));
  // canopy wire-strike deflectors on the windscreen frames
  bar(V(3.78, 2.25, s*0.40), V(3.66, 2.43, s*0.34), 0.03, 0.06, metal, V(1,0,0));
  bar(V(2.42, 2.62, s*0.40), V(2.30, 2.82, s*0.33), 0.03, 0.06, metal, V(1,0,0));
});
// windscreen wipers
rod(V(3.98, 1.98, 0.05), V(3.72, 2.38, 0.0), 0.012, black, 5);
rod(V(2.60, 2.33, 0.05), V(2.34, 2.80, 0.0), 0.012, black, 5);
// wire strike protection: upper cutters on canopy roofs, lower cutter under the nose
[[2.95, 2.60, 0.30], [1.75, 3.04, 0.32]].forEach(([x,y,h]) => {
  add(box(0.14, 0.04, 0.10), metal, x, y+0.01, 0);
  bar(V(x-0.04, y+0.02, 0), V(x+0.16, y+h, 0), 0.025, 0.07, metal, V(0,0,1));
  bar(V(x-0.06, y+0.02, 0), V(x+0.02, y+h*0.6, 0), 0.02, 0.05, metal, V(0,0,1));
});
add(box(0.20, 0.06, 0.08), metal, 4.05, 0.86, 0);
bar(V(4.12, 0.84, 0), V(4.42, 0.62, 0), 0.03, 0.07, metal, V(0,0,1));
// searchlight under the nose and belly anti-collision light
add(cyl(0.09, 0.09, 0.06, 12), bodyD, 3.75, 0.84, 0.22);
const sl = add(cyl(0.08, 0.08, 0.05, 12), lamp, 3.75, 0.80, 0.22);
add(cyl(0.05, 0.06, 0.06, 10), red, 0.0, 0.84, 0);
add(cyl(0.065, 0.065, 0.03, 10), bodyD, 0.0, 0.87, 0);
// belly and boom blade antennas, whip on the doghouse
[[0.6, 0.86], [-5.2, 1.28], [-1.6, 1.06]].forEach(([x,y]) => {
  add(box(0.22, 0.03, 0.06), bodyD, x, y-0.005, 0);
  const b = add(box(0.24, 0.26, 0.02, 0.008), dark, x-0.03, y-0.14, 0); b.rotation.z = 0.25;
});

// ---- tail boom: drive-shaft covers with latches, chaff dispensers, lights ----
for(let i=0;i<7;i++){
  const x = -2.95 - i*0.74;
  onS(FUS, box(0.70, 0.10, 0.24, 0.03), bodyL, x, 3, 0.5, 0.05);
  [-1,1].forEach(q => { onS(FUS, box(0.05, 0.04, 0.03), latchM, x+0.2, 3, 0.5 + q*0.5, 0.07); onS(FUS, box(0.05, 0.04, 0.03), latchM, x-0.2, 3, 0.5 + q*0.5, 0.07); });
}
[-1,1].forEach(s => {
  const e = s > 0 ? 0 : 6;
  const d = onS(FUS, box(0.50, 0.12, 0.20, 0.02), bodyD, -3.1, e, 0.5, 0.06);
  for(let i=0;i<5;i++) for(let j=0;j<3;j++) onS(FUS, cyl(0.022, 0.022, 0.03, 8), black, -3.30 + i*0.1, e, 0.22 + j*0.28, 0.125);
  // formation light strips (green "slime" lights) on boom, nacelles and fin
  onS(FUS, box(0.40, 0.02, 0.05), grn, -8.1, s > 0 ? 1 : 5, 0.5, 0.01);
  add(box(0.40, 0.05, 0.02), grn, -9.0, 3.05, s*0.115);
  // tail RWR sensors
  add(new THREE.SphereGeometry(0.05, 10, 8), dark, -9.30, 1.72, s*0.13);
});
// intermediate gearbox fairing at the fin root and tail gearbox fairing at the fin top
add(box(0.55, 0.22, 0.30, 0.06), bodyL, -8.15, 1.98, 0);
for(let i=0;i<4;i++) add(box(0.04, 0.03, 0.31), dark, -8.0 - i*0.08, 2.08, 0);
add(box(0.60, 0.20, 0.26, 0.06), body, -9.35, 3.32, -0.02);
add(cyl(0.06, 0.06, 0.08, 10), red, -9.50, 3.46, 0);                          // anti-collision beacon
add(box(0.06, 0.12, 0.08), lamp, -9.92, 2.4, 0);                               // tail position light
// fin access panels and tail rotor driveshaft cover on the fin leading edge
[-1,1].forEach(s => {
  panelAt(V(-9.35, 2.20, s*0.112), V(1,0,0), V(0,0,s), 0.50, 0.40, 0.1);
  panelAt(V(-9.50, 2.98, s*0.112), V(1,0,0), V(0,0,s), 0.40, 0.30, 0.1);
});
{ const a = V(-8.05, 1.92, 0), b = V(-9.12, 3.25, 0); bar(a, b, 0.14, 0.08, bodyL, V(0,0,1)).position.add(V(0.03, 0.04, 0)); }
// stabilator: hinge fairing, actuator, static dischargers
add(box(0.40, 0.14, 0.30, 0.04), bodyD, -9.75, 1.56, 0);
rod(V(-9.60, 1.62, 0.13), V(-9.75, 1.95, 0.13), 0.025, metal, 6);
[-1,1].forEach(s => {
  add(box(0.60, 0.10, 0.03), bodyD, -9.83, 1.56, s*1.70);
  for(let i=0;i<2;i++) rod(V(-10.10, 1.56, s*(1.2+i*0.4)), V(-10.24, 1.56, s*(1.2+i*0.4)), 0.006, black, 4);
  panelAt(V(-9.80, 1.605, s*0.9), V(1,0,0), V(0,1,0), 0.45, 0.6, 0.11);
});

// ---- engine nacelles: panels, latches, louvres, intake struts, steps ----
[-1,1].forEach(s => {
  const S = NAC[s], cz = s*NZ, outer = s > 0 ? [0,1,2,3,4] : [6,5,4,3,2], side = s > 0 ? 1 : 5;
  [0.45, -0.45, -1.62, -2.22].forEach(x => outer.forEach(e => lpanel(S, x, e, 0.5, x < -2 ? 0.34 : 0.46, 0.6, 0.11)));
  // cowling latches along the upper hinge line
  [0.5, 0.1, -0.5, -1.6, -2.0].forEach(x => onS(S, box(0.10, 0.03, 0.05), latchM, x, side, 0.95, 0.015));
  // cooling louvres on the nacelle top
  for(let i=0;i<9;i++) onS(S, box(0.05, 0.035, 0.30, 0.008), dark, -1.45 - i*0.075, 3, 0.5, 0.012);
  // intake guide struts
  for(let i=0;i<6;i++){ const a = i*PI/3; rod(V(0.99, NY + Math.sin(a)*0.04, cz + Math.cos(a)*0.04), V(0.99, NY + Math.sin(a)*0.22, cz + Math.cos(a)*0.22), 0.012, steel, 4); }
  // foot steps on the nacelle side
  [0.0, -0.9].forEach(x => onS(S, box(0.16, 0.04, 0.05), latchM, x, side, 0.25, 0.02));
  // engine oil-cooler grille on the outer lower chamfer
  for(let i=0;i<6;i++) onS(S, box(0.04, 0.03, 0.22, 0.006), dark, -0.20 - i*0.07, s > 0 ? 0 : 6, 0.5, 0.012);
});
// engine pylon fairing access panels
[-1,1].forEach(s => [-0.2, -1.0, -1.8].forEach(x => panelAt(V(x, 2.05, s*0.872), V(1,0,0), V(0,0,s), 0.55, 0.30, 0.11)));

// ---- transmission fairing: panels, cooling grilles, servo actuators ----
[-0.75, -1.45].forEach(x => lpanel(DOG, x, 2, 0.5, 0.5, 0.55, 0.11));
[0.35, -0.4, -1.1, -1.8].forEach(x => [1,3].forEach(e => lpanel(DOG, x, e, 0.5, 0.48, 0.6, 0.11)));
for(let i=0;i<10;i++) add(box(0.04, 0.03, 0.42, 0.006), dark, -2.05 - i*0.065, 2.72 - i*0.035, 0);
for(let i=0;i<7;i++) add(box(0.05, 0.025, 0.36, 0.006), dark, 0.70 - i*0.04, 2.48 + i*0.07, 0);
[[0.0, 0.30], [0.30, -0.10], [-0.10, -0.30]].forEach(([dx,dz]) => {
  rod(V(MX+dx, 2.95, dz), V(MX+dx*0.9, 3.33, dz*0.9), 0.035, metal, 8);
  add(cyl(0.06, 0.06, 0.10, 8), steel, MX+dx, 3.00, dz);
});
// mast-base fairing slats
for(let i=0;i<8;i++){ const a = i*PI/4; const sl2 = add(box(0.04, 0.30, 0.06), bodyD, MX + Math.cos(a)*0.31, 3.10, Math.sin(a)*0.31); sl2.rotation.y = -a; sl2.rotation.z = Math.cos(a)*0.2; sl2.rotation.x = -Math.sin(a)*0.2; }
// swashplate scissor links
[0, PI].forEach(a => { const g = group(MX, 0, 0); g.rotation.y = a + 0.3; rod(V(0.13, 3.55, 0), V(0.25, 3.46, 0), 0.02, metal, 6, g); rod(V(0.13, 3.25, 0), V(0.28, 3.34, 0), 0.02, metal, 6, g); });
// radome: base ring, RFI bump, seams
add(cyl(0.30, 0.34, 0.05, 16), metal, MX, 4.30, 0);
add(cyl(0.10, 0.12, 0.06, 10), bodyL, MX, 4.92, 0);
add(new THREE.TorusGeometry(0.50, 0.015, 4, 24), bodyD, MX, 4.60, 0).rotation.x = PI/2;

// ---- wings: flaps, hinge fairings, panels, static dischargers, sway braces ----
[-1,1].forEach(s => {
  add(box(0.18, 0.05, 1.95, 0.01), bodyD, -0.62, 1.53, s*1.55);
  [0.9, 1.7, 2.4].forEach(z => add(box(0.24, 0.06, 0.05), bodyD, -0.60, 1.49, s*z));
  [1.0, 1.75].forEach(z => panelAt(V(0.0, 1.655, s*z), V(1,0,0), V(0,1,0), 0.55, 0.38, 0.11));
  panelAt(V(0.05, 1.655, s*2.38), V(1,0,0), V(0,1,0), 0.5, 0.26, 0.11);
  for(let i=0;i<3;i++) rod(V(-0.42, 1.575, s*(2.68+0.0)), V(-0.56 - i*0.0, 1.575, s*2.68), 0.006, black, 4).position.y += (i-1)*0.04;
  [1.35, 2.10].forEach(zz => [-0.3, 0.35].forEach(dx => {
    [-1,1].forEach(q => rod(V(0.05+dx, 1.30, s*zz + q*0.05), V(0.05+dx, 1.18, s*zz + q*0.13), 0.015, steel, 4));
  }));
  // wing root fairing
  add(box(1.20, 0.10, 0.20, 0.03), body, -0.07, 1.58, s*0.55);
});

// ---- landing gear detail: tyre treads, brakes, hub caps, torque links ----
function treads(x, y, z, r, w, n){
  for(let i=0;i<n;i++){
    const a = i/n*2*PI, m = add(box(0.04, 0.016, w*0.78, 0.004), tyre, x + Math.cos(a)*(r-0.008), y + Math.sin(a)*(r-0.008), z);
    m.rotation.z = a;
  }
}
[-1,1].forEach(s => {
  treads(WX, WR, s*WZ, WR, 0.22, 22);
  add(cyl(0.10, 0.10, 0.04, 10), metal, WX, WR, s*(WZ+0.10)).rotation.x = PI/2;   // hub cap
  add(cyl(0.16, 0.16, 0.04, 12), steel, WX, WR, s*(WZ-0.10)).rotation.x = PI/2;   // brake disc
  add(box(0.10, 0.12, 0.06), red, WX+0.12, WR+0.08, s*(WZ-0.13));                  // brake calliper
  rod(V(2.30, 0.98, s*0.76), V(2.24, 0.60, s*0.80), 0.075, steel, 8);              // strut cylinder
  bar(V(2.20, 1.05, s*0.74), V(2.30, 0.86, s*0.78), 0.04, 0.03, metal, V(1,0,0));  // torque link
  bar(V(2.30, 0.86, s*0.78), V(2.22, 0.66, s*0.80), 0.04, 0.03, metal, V(1,0,0));
  add(box(0.08, 0.08, 0.08), steel, 2.62, 0.95, s*0.72);                           // pivot fitting
  add(box(0.16, 0.04, 0.10), latchM, 2.6, 0.84, s*0.66);                           // boarding step
});
treads(TWX, TWR, 0, TWR, 0.13, 14);
[-1,1].forEach(s => add(cyl(0.06, 0.06, 0.03, 8), metal, TWX, TWR, s*0.08).rotation.x = PI/2);
add(box(0.40, 0.14, 0.20, 0.03), bodyD, TWX+0.24, 1.25, 0);                        // tailwheel housing
rod(V(TWX+0.10, 0.85, 0.0), V(TWX+0.36, 1.22, 0.0), 0.03, steel, 6);               // drag brace

// ---- gun turret detail, Hellfire launcher end caps, rocket pod straps ----
for(let i=0;i<4;i++) add(cyl(0.045, 0.045, 0.03, 10), gunM, 4.0 + i*0.18, 0.57, 0).rotation.z = PI/2;
add(box(0.10, 0.10, 0.10), gunM, 3.62, 0.67, 0.13);
[-1,1].forEach(s => {
  add(box(0.20, 0.06, 0.08), metal, 0.02, 1.23, s*1.35);
});
}});
