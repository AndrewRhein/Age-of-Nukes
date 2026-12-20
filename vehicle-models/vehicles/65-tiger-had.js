// Airbus Helicopters (Eurocopter) Tiger HAD — tandem-seat attack helicopter.
// Built from scratch: lofted fuselage, faceted flat-plate canopy, roof sight, chin 30 mm turret,
// stub wings with rocket pods / Hellfire / Mistral, 4-blade hingeless rotor, 3-blade tail rotor.
registerVehicle({ id:'tiger-had', name:'Tiger HAD', nation:'France · Germany · Spain', role:'Attack helicopter', build(K){
const {THREE, add, box, cyl, extrude, plate, group, paint, camo, M, mats} = K;
const root = K.root;
const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z), UP = V3(0,1,0);
const team = mats.team;
const SM = {flatShading:false};

// ---------- materials ----------
const skin  = camo(['#4a5345','#363c34','#5d6359'], {scale:1.25, seed:11, flatShading:false});
const skinP = paint(0x485044, SM);            // same paint on small parts
const skinD = paint(0x3b4138, SM);            // darker access panels
const seam  = M(0x262a24, {roughness:0.9});   // panel lines
const metal = M(0x3c3f3d, {roughness:0.55, metalness:0.3, flatShading:false});
const steel = mats.steel;
const chrome= M(0x8c918e, {roughness:0.3, metalness:0.6, flatShading:false});
const blk   = mats.dark;
const rub   = M(0x1a1a1a, {roughness:0.95, flatShading:false, side:THREE.DoubleSide});
const glass = M(0x1f3d4e, {roughness:0.15, metalness:0.35});
const glassD= M(0x10202a, {roughness:0.1, metalness:0.5, flatShading:false});
const frame = paint(0x30352f, SM);
const bladeM= paint(0x33362f, SM);
const leM   = M(0x6c706b, {roughness:0.4, metalness:0.5});
const ord   = paint(0x585c4e, SM);            // ordnance olive grey
const ordD  = paint(0x41443a, SM);
const sand  = paint(0x8d8262, SM);
const brass = mats.brass;
const lamp  = mats.lamp, red = mats.red, green = M(0x2c8a3c, {roughness:0.5});
const exhM  = M(0x2b2723, {roughness:0.7, metalness:0.4, flatShading:false});

// ---------- small helpers ----------
function rod(a, b, r, mat, seg=10, parent=root){
  const A = V3(...a), B = V3(...b), L = A.distanceTo(B);
  const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
  m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
  return m;
}
function cylX(rt, rb, len, seg, mat, x, y, z, parent=root){ // axis along +X, rt at +X end
  const m = add(cyl(rt, rb, len, seg), mat, x, y, z, parent); m.rotation.z = -PI/2; return m;
}
function cylZ(r, len, seg, mat, x, y, z, parent=root){
  const m = add(cyl(r, r, len, seg), mat, x, y, z, parent); m.rotation.x = PI/2; return m;
}

// ---------- lofted surfaces: sections [x, yBottom, yTop, halfWidth, superellipse n, top pinch] ----------
function cr(a,b,c,d,t){ const t2=t*t, t3=t2*t; return 0.5*(2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t2 + (-a+3*b-3*c+d)*t3); }
function sec(S, x){
  const L = S.length;
  if(x <= S[0][0]) return [x, ...S[0].slice(1)];
  if(x >= S[L-1][0]) return [x, ...S[L-1].slice(1)];
  let i = 0; while(S[i+1][0] < x) i++;
  const a = S[Math.max(0,i-1)], b = S[i], c = S[i+1], d = S[Math.min(L-1,i+2)];
  const t = (x-b[0])/(c[0]-b[0]), o = [x];
  for(let k=1;k<b.length;k++) o.push(cr(a[k],b[k],c[k],d[k],t));
  o[3] = Math.max(o[3], 0.004);
  return o;
}
function spt(s, th){
  const yb=s[1], yt=s[2], w=s[3], n=s[4]||2.4, tp=s[5]||0;
  const yc=(yb+yt)/2, h=(yt-yb)/2, e=2/n, sn=Math.sin(th), cs=Math.cos(th);
  const z = w*Math.sign(sn)*Math.pow(Math.abs(sn),e)*(1-tp*Math.max(0,cs));
  const y = yc + h*Math.sign(cs)*Math.pow(Math.abs(cs),e);
  return [s[0], y, z];
}
function planarUV(g){
  const p = g.attributes.position, uv = new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i) + p.getZ(i)*0.6; uv[i*2+1] = p.getY(i) + p.getZ(i)*0.6; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function loft(S, x0, x1, nx, nr, mat, o={}){
  const zc = o.zc||0, half = !!o.half, th0 = half ? -PI/2 : 0, span = half ? PI : 2*PI, ring = half ? nr+1 : nr;
  const P = [], I = [];
  const id = (i,j) => i*ring + (half ? j : j%nr);
  for(let i=0;i<=nx;i++){
    const x = x0+(x1-x0)*i/nx, s = sec(S,x);
    for(let j=0;j<ring;j++){ const p = spt(s, th0+span*j/nr); P.push(p[0], p[1], p[2]+zc); }
  }
  for(let i=0;i<nx;i++) for(let j=0;j<nr;j++){
    const a=id(i,j), b=id(i,j+1), c=id(i+1,j), d=id(i+1,j+1); I.push(a,b,c, b,d,c);
  }
  const cap = (i, end) => {
    const x = x0+(x1-x0)*i/nx, s = sec(S,x), ci = P.length/3;
    P.push(x, (s[1]+s[2])/2, zc);
    const r0 = P.length/3;
    for(let j=0;j<ring;j++){ const p = spt(s, th0+span*j/nr); P.push(p[0], p[1], p[2]+zc); }
    for(let j=0;j<nr;j++){ const a = r0+j, b = r0+(half ? j+1 : (j+1)%nr); if(end) I.push(ci,a,b); else I.push(ci,b,a); }
  };
  if(o.capS) cap(0, false);
  if(o.capE) cap(nx, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals(); planarUV(g);
  const mesh = add(g, mat);
  const surf = (x, th) => {
    const e = 1e-3, p = spt(sec(S,x),th), px = spt(sec(S,x+e),th), pt = spt(sec(S,x),th+e);
    const dx = V3(px[0]-p[0], px[1]-p[1], px[2]-p[2]), dt = V3(pt[0]-p[0], pt[1]-p[1], pt[2]-p[2]);
    return {p: V3(p[0], p[1], p[2]+zc), n: dt.cross(dx).normalize()};
  };
  return {mesh, surf, S};
}
// thin skin patch laid on a loft (panels, stripes, frames)
function patch(L, xa, xb, ta, tb, off, mat, nx=6, nt=6){
  const P = [], I = [];
  for(let i=0;i<=nx;i++) for(let j=0;j<=nt;j++){
    const {p, n} = L.surf(xa+(xb-xa)*i/nx, ta+(tb-ta)*j/nt);
    P.push(p.x+n.x*off, p.y+n.y*off, p.z+n.z*off);
  }
  for(let i=0;i<nx;i++) for(let j=0;j<nt;j++){
    const a=i*(nt+1)+j, b=a+1, c=a+nt+1, d=c+1; I.push(a,b,c, b,d,c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals(); planarUV(g);
  return add(g, mat);
}
// a group sitting on a loft surface: local +Y = outward normal, local +X ≈ aircraft +X
function onS(L, x, th, off=0){
  const {p, n} = L.surf(x, th);
  let xa = V3(1,0,0).sub(n.clone().multiplyScalar(n.x));
  if(xa.lengthSq() < 1e-4) xa = V3(0,0,1);
  xa.normalize();
  const za = xa.clone().cross(n).normalize();
  const g = group(p.x+n.x*off, p.y+n.y*off, p.z+n.z*off);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, n, za));
  return g;
}
const fastG = cyl(0.011, 0.014, 0.014, 6);
function fastener(L, x, th, mat=metal, off=0.003){
  const {p, n} = L.surf(x, th);
  const m = add(fastG, mat, p.x+n.x*off, p.y+n.y*off, p.z+n.z*off);
  m.quaternion.setFromUnitVectors(UP, n);
  return m;
}
function seamX(L, x, ta, tb, nt=10){ return patch(L, x-0.008, x+0.008, ta, tb, 0.004, seam, 1, nt); }
function seamT(L, xa, xb, th, nx=10){ return patch(L, xa, xb, th-0.006, th+0.006, 0.004, seam, nx, 1); }

// =====================================================================
// FUSELAGE
// =====================================================================
const FS = [
  [-6.95, 1.42, 1.66, 0.07, 2.2, 0.0],
  [-6.60, 1.38, 1.70, 0.13, 2.4, 0.1],
  [-5.50, 1.34, 1.72, 0.18, 2.4, 0.15],
  [-4.20, 1.27, 1.75, 0.24, 2.4, 0.15],
  [-3.00, 1.13, 1.84, 0.33, 2.5, 0.15],
  [-2.00, 0.98, 1.95, 0.45, 2.6, 0.15],
  [-1.00, 0.82, 2.04, 0.57, 2.8, 0.15],
  [ 0.00, 0.70, 2.08, 0.63, 2.8, 0.15],
  [ 1.00, 0.64, 2.08, 0.64, 2.8, 0.18],
  [ 2.00, 0.61, 2.04, 0.61, 2.8, 0.22],
  [ 3.00, 0.60, 1.98, 0.57, 2.8, 0.25],
  [ 4.00, 0.60, 1.86, 0.54, 2.8, 0.28],
  [ 5.00, 0.62, 1.76, 0.50, 2.6, 0.30],
  [ 5.90, 0.68, 1.66, 0.45, 2.5, 0.30],
  [ 6.40, 0.77, 1.52, 0.37, 2.4, 0.30],
  [ 6.80, 0.90, 1.36, 0.23, 2.2, 0.20],
  [ 7.02, 1.05, 1.20, 0.05, 2.0, 0.0],
];
const F = loft(FS, -6.95, 7.02, 150, 44, skin, {capS:true, capE:true});
F.mesh.name = 'fuselage';
const R = PI/2, Lf = 3*PI/2;   // right side / left side angles

// helper: height + half-width of a fuselage section at a fraction of its half-height above centre
function baseAt(s, frac){
  const yc=(s[1]+s[2])/2, h=(s[2]-s[1])/2, n=s[4]||2.4, tp=s[5]||0;
  const c = Math.pow(frac, n/2), sn = Math.sqrt(Math.max(0, 1-c*c));
  return [yc+frac*h, s[3]*Math.pow(sn, 2/n)*(1-tp*c)];
}

// ---------- canopy (faceted flat-plate glazing, gunner sits higher behind the pilot) ----------
const CT = [[1.50,2.38],[1.90,2.58],[2.40,2.66],[3.00,2.64],[3.40,2.56],[3.70,2.40],[4.20,2.34],[4.90,2.28],[5.45,2.10],[5.85,1.80],[6.02,1.58]];
const CS = CT.map(([x,top]) => { const [yB, wB] = baseAt(sec(FS,x), 0.5); const h = Math.max(0.02, top-yB); return [x, yB-h, yB+h, wB*1.03, 2.0, 0]; });
const C = loft(CS, 1.50, 6.02, 22, 6, glass, {half:true});
C.mesh.name = 'canopy';
// canopy frames
[1.56, 3.40, 3.72, 5.42].forEach(x => patch(C, x-0.03, x+0.03, -PI/2, PI/2, 0.012, frame, 1, 12));
[-PI/3, 0, PI/3].forEach(t => patch(C, 1.55, 5.9, t-0.03, t+0.03, 0.012, frame, 26, 1));
[-PI/2, PI/2-0.07].forEach(t => patch(C, 1.55, 5.98, t, t+0.07, 0.012, frame, 26, 1));
// door split frames (side doors of both cockpits)
[2.55, 4.55].forEach(x => { patch(C, x-0.025, x+0.025, PI/3, PI/2, 0.012, frame, 1, 4); patch(C, x-0.025, x+0.025, -PI/2, -PI/3, 0.012, frame, 1, 4); });
// rear turtle deck behind the gunner
const DT = [[0.15,2.06],[0.60,2.22],[1.10,2.42],[1.45,2.50],[1.72,2.53]];
const DS = DT.map(([x,top]) => { const [yB, wB] = baseAt(sec(FS,x), 0.5); const h = Math.max(0.02, top-yB); return [x, yB-h, yB+h, wB*1.06, 2.0, 0]; });
const D = loft(DS, 0.15, 1.72, 12, 16, skin, {half:true, capE:true});
// main rotor pylon / gearbox fairing
const PS = [[-2.55,1.95,2.10,0.06,2.6],[-2.0,1.95,2.30,0.18,2.6],[-1.2,1.95,2.55,0.26,2.6],[-0.2,1.95,2.74,0.30,2.6],[0.8,1.95,2.74,0.30,2.6],[1.30,2.00,2.62,0.22,2.6],[1.62,2.20,2.40,0.06,2.6]];
const PY = loft(PS, -2.55, 1.62, 30, 20, skin, {capS:true, capE:true});
// engine nacelles (MTR390 either side of the gearbox)
const NS = [[-2.30,1.86,2.22,0.17,2.6],[-1.90,1.78,2.30,0.26,2.6],[-1.0,1.72,2.38,0.32,2.6],[0.30,1.70,2.38,0.32,2.6],[0.80,1.73,2.32,0.29,2.6],[0.97,1.80,2.26,0.22,2.6]];
const NAC = [1,-1].map(sd => loft(NS, -2.30, 0.97, 28, 24, skin, {zc:sd*0.52, capS:true, capE:true}));
const nacSide = sd => sd > 0 ? R : Lf;

// =====================================================================
// ENGINES: intakes, exhausts, cowl detail
// =====================================================================
[1,-1].forEach((sd, k) => {
  const N = NAC[k], zc = sd*0.52;
  // intake: lip ring, dark duct, FOD grille
  cylX(0.205, 0.21, 0.08, 20, skinP, 0.99, 2.03, zc);
  cylX(0.17, 0.17, 0.02, 20, blk, 1.035, 2.03, zc);
  for(let i=-2;i<=2;i++) add(box(0.025, 0.012, 0.34 - Math.abs(i)*0.05, 0.004), steel, 1.05, 2.03+i*0.065, zc);
  for(let i=-2;i<=2;i++) add(box(0.025, 0.32 - Math.abs(i)*0.05, 0.012, 0.004), steel, 1.05, 2.03, zc+i*0.065);
  add(box(0.03, 0.03, 0.03, 0.005), metal, 1.07, 2.03, zc);   // grille hub
  // exhaust: duct turned up and outboard, IR-suppressing nozzle
  const dir = V3(-0.45, 0.5, sd*0.74).normalize();
  const s0 = V3(-1.95, 2.12, zc + sd*0.18), s1 = s0.clone().add(dir.clone().multiplyScalar(0.5));
  rod(s0.toArray(), s1.toArray(), 0.15, exhM, 16);
  const lip = s1.clone().add(dir.clone().multiplyScalar(0.02));
  const lp = add(cyl(0.17, 0.165, 0.07, 18), exhM, lip.x, lip.y, lip.z); lp.quaternion.setFromUnitVectors(UP, dir);
  const inn = s1.clone().add(dir.clone().multiplyScalar(0.045));
  const ip = add(cyl(0.13, 0.13, 0.02, 16), blk, inn.x, inn.y, inn.z); ip.quaternion.setFromUnitVectors(UP, dir);
  for(let i=0;i<3;i++){ const q = s0.clone().add(dir.clone().multiplyScalar(0.1+i*0.12)); const r = add(cyl(0.158,0.158,0.025,16), metal, q.x, q.y, q.z); r.quaternion.setFromUnitVectors(UP, dir); }
  // heat shield plate under the exhaust
  const hs = onS(N, -1.85, nacSide(sd) + sd*0.15*0, 0.0);
  add(box(0.5, 0.03, 0.3, 0.01), metal, 0.05, 0.01, 0, hs);
  // cowl louvres on the outer upper face
  for(let i=0;i<10;i++){ const g = onS(N, -0.25 - i*0.11, nacSide(sd) - sd*0.55, 0); add(box(0.04, 0.03, 0.24, 0.008), skinD, 0, 0.008, 0, g).rotation.z = 0.5; }
  // cowl panel seams + latches
  [0.55, -0.15, -1.6].forEach(x => seamX(N, x, sd>0 ? 0.1 : PI+0.6, sd>0 ? PI-0.6 : 2*PI-0.1, 10));
  seamT(N, -1.9, 0.75, nacSide(sd) + sd*0.5, 18);
  for(let i=0;i<6;i++){ const g = onS(N, 0.45 - i*0.4, nacSide(sd) + sd*0.5, 0); add(box(0.07, 0.022, 0.035, 0.006), steel, 0, 0.008, 0.03*sd, g); }
  // fire-access door + handle
  const fd = onS(N, 0.15, nacSide(sd) - sd*0.15, 0);
  add(box(0.28, 0.012, 0.2, 0.004), skinD, 0, 0.004, 0, fd);
  add(box(0.08, 0.02, 0.025, 0.005), steel, 0.06, 0.012, 0.05, fd);
});

// =====================================================================
// ROOF SIGHT (Strix/Osiris) above the gunner
// =====================================================================
{
  const sx = 2.72;
  add(cyl(0.11, 0.15, 0.36, 16), skinP, sx, 2.78, 0);
  add(cyl(0.17, 0.17, 0.05, 18), metal, sx, 2.96, 0);
  add(cyl(0.235, 0.235, 0.3, 24), skinP, sx, 3.12, 0);
  const dm = add(new THREE.SphereGeometry(0.235, 24, 10, 0, 2*PI, 0, PI/2), skinP, sx, 3.27, 0); dm.scale.y = 0.45;
  // sensor windows (TV, IR, laser) on the front face
  [[-0.08,0.11,0.07],[0.0,0.08,0.06],[0.08,0.11,0.07]].forEach(([z,h,w],i) => add(box(0.05, h, w, 0.01), glassD, sx+0.215, 3.12 + (i===1?0.05:0), z));
  add(box(0.05, 0.04, 0.2, 0.01), glassD, sx+0.215, 3.04, 0);
  // side rails and top fairing strip
  [1,-1].forEach(sd => add(box(0.3, 0.035, 0.03, 0.008), metal, sx, 3.12, sd*0.235));
  add(box(0.25, 0.03, 0.05, 0.01), metal, sx-0.02, 3.36, 0);
}

// =====================================================================
// NOSE, CHIN GUN, WIRE CUTTERS, PITOTS
// =====================================================================
// 30 mm chin turret
add(cyl(0.21, 0.21, 0.08, 22), metal, 5.2, 0.6, 0);
add(cyl(0.19, 0.16, 0.2, 20), skinP, 5.2, 0.46, 0);
add(box(0.36, 0.17, 0.2, 0.03), skinD, 5.38, 0.42, 0);
cylX(0.05, 0.055, 0.45, 14, metal, 5.72, 0.42, 0);
cylX(0.028, 0.028, 1.15, 10, steel, 6.35, 0.415, 0);
cylX(0.046, 0.046, 0.14, 12, steel, 6.95, 0.415, 0);
for(let i=0;i<4;i++) cylX(0.05, 0.05, 0.015, 12, blk, 6.9+i*0.03, 0.415, 0);
add(box(0.22, 0.24, 0.1, 0.02), metal, 5.05, 0.5, 0.08);   // ammo feed chute
// nose: pilot night-sight window, laser warner, landing light
add(box(0.06, 0.12, 0.16, 0.02), glassD, 6.83, 1.18, 0);
add(cyl(0.11, 0.11, 0.04, 16), lamp, 5.75, 0.64, 0);
add(cyl(0.13, 0.13, 0.03, 16), metal, 5.75, 0.655, 0);
// twin pitot booms
[1,-1].forEach(sd => {
  rod([6.35, 1.36, sd*0.24], [6.95, 1.36, sd*0.21], 0.016, metal, 8);
  rod([6.95, 1.36, sd*0.21], [7.2, 1.36, sd*0.205], 0.008, chrome, 6);
  add(box(0.12, 0.08, 0.04, 0.01), skinP, 6.38, 1.36, sd*0.22);
});
// wire-strike cutters: on the canopy roof and under the chin
{
  const up = extrude([[5.22,2.05],[5.42,2.05],[5.12,2.46],[5.04,2.46]], 0.02, steel, 0, root, 0.004);
  add(box(0.12, 0.03, 0.06, 0.01), metal, 5.32, 2.07, 0);
  extrude([[6.05,0.78],[6.35,0.86],[6.6,0.56],[6.52,0.54]], 0.02, steel, 0, root, 0.004);
  extrude([[3.62,2.45],[3.78,2.38],[3.56,2.72],[3.5,2.72]], 0.02, steel, 0, root, 0.004);
}

// =====================================================================
// STUB WINGS + STORES
// =====================================================================
const WY0 = 1.27, WY1 = 1.41;
[1,-1].forEach(sd => {
  plate([[0.15,sd*0.45],[1.25,sd*0.45],[1.15,sd*2.25],[0.35,sd*2.25]], WY0, WY1, skin);
  add(box(0.82, 0.16, 0.05, 0.02), skinP, 0.75, 1.34, sd*2.25);                // tip cap
  add(box(0.06, 0.05, 0.04, 0.01), sd>0 ? green : red, 1.17, 1.34, sd*2.28);    // nav light
  add(box(0.06, 0.05, 0.04, 0.01), lamp, 0.37, 1.34, sd*2.28);                  // tail-facing light
  // wing panel seams & fasteners
  [0.9, 1.6].forEach(z => add(box(0.85, 0.008, 0.012, 0.002), seam, 0.72, WY1+0.002, sd*z));
  for(let i=0;i<14;i++) add(box(0.018, 0.01, 0.018, 0.003), metal, 0.3+i*0.065, WY1+0.004, sd*0.62);
  for(let i=0;i<12;i++) add(box(0.018, 0.01, 0.018, 0.003), metal, 0.38+i*0.065, WY1+0.004, sd*2.12);
  // wing root fillet
  add(box(1.0, 0.24, 0.12, 0.05), skinP, 0.7, 1.34, sd*0.62);
});

function pylon(z){
  add(box(0.8, 0.2, 0.1, 0.03), skinP, 0.72, 1.17, z);
  add(box(0.6, 0.03, 0.12, 0.01), metal, 0.72, 1.075, z);
  [0.45, 1.0].forEach(x => add(box(0.04, 0.06, 0.16, 0.01), steel, x, 1.06, z));   // sway-brace bars
}
// ---------- 22-tube 68 mm rocket pod ----------
function rocketPod(cx, cy, cz){
  const g = group(cx, cy, cz);
  cylX(0.22, 0.22, 1.4, 26, ord, 0, 0, 0, g);
  cylX(0.2, 0.22, 0.08, 26, ord, 0.74, 0, 0, g);
  cylX(0.2, 0.2, 0.02, 26, blk, 0.785, 0, 0, g);
  cylX(0.215, 0.205, 0.06, 26, ord, -0.73, 0, 0, g);
  cylX(0.2, 0.2, 0.02, 26, blk, -0.765, 0, 0, g);
  const tubes = [[0,0]];
  for(let i=0;i<7;i++) tubes.push([0.08*Math.cos(i/7*2*PI), 0.08*Math.sin(i/7*2*PI)]);
  for(let i=0;i<14;i++) tubes.push([0.155*Math.cos((i+0.5)/14*2*PI), 0.155*Math.sin((i+0.5)/14*2*PI)]);
  tubes.forEach(([y,z]) => {
    cylX(0.031, 0.031, 0.03, 10, ordD, 0.8, y, z, g);
    cylX(0.0, 0.021, 0.05, 8, sand, 0.83, y, z, g);          // rocket nose in the tube
    cylX(0.03, 0.03, 0.02, 10, ordD, -0.78, y, z, g);
    cylX(0.018, 0.018, 0.012, 8, blk, -0.795, y, z, g);      // motor nozzle
  });
  [-0.38, 0.38].forEach(x => cylX(0.228, 0.228, 0.06, 26, metal, x, 0, 0, g));
  [-0.27, 0.27].forEach(x => add(box(0.06, 0.05, 0.05, 0.01), steel, x, 0.235, 0, g));
  add(box(0.08, 0.05, 0.06, 0.01), blk, 0.05, 0.225, 0.04, g);                    // umbilical plug
  add(box(0.25, 0.01, 0.1, 0.003), sand, -0.1, 0.04, 0.218, g).rotation.x = 0;    // stencil plate
  return g;
}
// ---------- Hellfire / launcher ----------
function hellfire(g, x, y, z){
  cylX(0.089, 0.089, 1.2, 16, ord, x, y, z, g);
  cylX(0.07, 0.089, 0.2, 16, ord, x+0.7, y, z, g);
  const sk = add(new THREE.SphereGeometry(0.07, 14, 8), glassD, x+0.8, y, z, g); sk.scale.x = 0.7;
  cylX(0.091, 0.091, 0.03, 16, sand, x+0.35, y, z, g);
  cylX(0.091, 0.091, 0.03, 16, red, x+0.25, y, z, g);
  cylX(0.085, 0.089, 0.08, 16, ordD, x-0.64, y, z, g);
  cylX(0.05, 0.06, 0.05, 12, blk, x-0.7, y, z, g);
  for(let k=0;k<4;k++){
    const a = PI/4 + k*PI/2;
    const c = add(box(0.1, 0.05, 0.008, 0.002), ordD, x+0.5, y+Math.cos(a)*0.105, z+Math.sin(a)*0.105, g); c.rotation.x = a;
    const w = add(box(0.24, 0.06, 0.01, 0.002), ordD, x-0.46, y+Math.cos(a)*0.112, z+Math.sin(a)*0.112, g); w.rotation.x = a;
  }
}
function hellfireRack(cz){
  const g = group(0.62, 0, cz);
  add(box(1.4, 0.05, 0.4, 0.015), skinD, 0, 1.045, 0, g);
  add(box(1.45, 0.36, 0.06, 0.015), skinD, 0, 0.85, 0, g);
  add(box(0.3, 0.05, 0.08, 0.01), metal, 0.62, 0.68, 0, g);
  [0.92, 0.70].forEach((y, row) => [1,-1].forEach(s => {
    add(box(1.1, 0.04, 0.035, 0.008), metal, 0.05, y, s*0.045, g);          // side rail
    if(row === 0) add(box(1.0, 0.025, 0.05, 0.006), metal, 0.05, 1.012, s*0.135, g);
    hellfire(g, 0.05, y, s*0.135);
  }));
  // retaining latches on the spine
  [-0.4, 0, 0.4].forEach(x => add(box(0.05, 0.05, 0.08, 0.01), steel, x, 0.81, 0, g));
}
// ---------- Mistral twin launcher ----------
function mistralPair(cz, sd){
  add(box(0.5, 0.12, 0.08, 0.02), skinP, 0.75, 1.22, cz);
  add(box(1.0, 0.07, 0.28, 0.02), skinD, 0.72, 1.13, cz);
  [1,-1].forEach(s => {
    const z = cz + s*0.075;
    cylX(0.065, 0.065, 1.7, 16, ord, 0.62, 1.03, z);
    cylX(0.07, 0.07, 0.05, 16, ordD, 1.47, 1.03, z);
    const fc = add(new THREE.SphereGeometry(0.06, 12, 8, 0, 2*PI, 0, PI/2), sand, 1.495, 1.03, z); fc.rotation.z = -PI/2; fc.scale.y = 0.6;
    cylX(0.07, 0.07, 0.05, 16, ordD, -0.23, 1.03, z);
    cylX(0.055, 0.055, 0.02, 14, blk, -0.26, 1.03, z);
    [0.2, 1.0].forEach(x => cylX(0.068, 0.068, 0.04, 16, sand, x, 1.03, z));
  });
  [0.35, 1.1].forEach(x => add(box(0.06, 0.05, 0.3, 0.01), metal, x, 1.095, cz));
}
[1,-1].forEach(sd => {
  pylon(sd*1.1);  rocketPod(0.68, 0.84, sd*1.1);
  pylon(sd*1.78); hellfireRack(sd*1.78);
  mistralPair(sd*2.25, sd);
});

// =====================================================================
// LANDING GEAR
// =====================================================================
function wheel(cx, cy, cz, r, w, nTread){
  const g = group(cx, cy, cz);
  const prof = [[r*0.5,-w/2],[r*0.86,-w/2],[r*0.96,-w*0.4],[r,-w*0.16],[r,w*0.16],[r*0.96,w*0.4],[r*0.86,w/2],[r*0.5,w/2]].map(p => new THREE.Vector2(p[0], p[1]));
  add(new THREE.LatheGeometry(prof, 30), rub, 0, 0, 0, g).rotation.x = PI/2;
  cylZ(r*0.52, w*0.92, 18, metal, 0, 0, 0, g);
  [1,-1].forEach(s => {
    cylZ(r*0.3, 0.03, 14, steel, 0, 0, s*w*0.47, g);
    for(let i=0;i<6;i++){ const a = i/6*2*PI; cylZ(0.012, 0.03, 6, chrome, Math.cos(a)*r*0.2, Math.sin(a)*r*0.2, s*w*0.49, g); }
  });
  for(let i=0;i<nTread;i++){
    const a = i/nTread*2*PI;
    [1,-1].forEach(s => {
      const aa = a + (s>0 ? 0 : PI/nTread);
      const t = add(box(r*0.16, 0.016, w*0.26, 0.003), rub, Math.cos(aa)*(r-0.002), Math.sin(aa)*(r-0.002), s*w*0.17, g);
      t.rotation.z = aa - PI/2;
    });
  }
  return g;
}
const MR = 0.3, MW = 0.17, TR = 0.19;
[1,-1].forEach(sd => {
  // sponson stub
  add(box(0.44, 0.2, 0.5, 0.05), skinP, 2.6, 0.8, sd*0.72);
  add(box(0.3, 0.02, 0.3, 0.005), steel, 2.6, 0.905, sd*0.78);     // anti-slip step
  // trailing arm, oleo, axle, torque link
  rod([2.78, 0.74, sd*0.92], [2.42, MR+0.006, sd*0.98], 0.045, metal, 10);
  rod([2.5, 1.05, sd*0.5], [2.49, 0.72, sd*0.78], 0.055, skinP, 12);
  rod([2.49, 0.72, sd*0.78], [2.45, 0.40, sd*0.97], 0.034, chrome, 10);
  add(box(0.1, 0.08, 0.12, 0.02), metal, 2.45, 0.39, sd*0.97);
  cylZ(0.04, 0.2, 10, steel, 2.42, MR+0.006, sd*1.02);
  rod([2.47, 0.62, sd*0.84], [2.62, 0.52, sd*0.94], 0.02, steel, 6);
  add(box(0.06, 0.1, 0.03, 0.01), steel, 2.42, MR+0.006, sd*1.035);     // brake caliper
  rod([2.5, 0.95, sd*0.55], [2.43, 0.42, sd*0.99], 0.008, blk, 5);      // brake line
  wheel(2.42, MR+0.006, sd*1.13, MR, MW, 22);
});
// tail wheel on a ventral strut
extrude([[-5.5,1.45],[-5.95,1.45],[-6.02,0.56],[-5.86,0.52]], 0.08, skin, 0, root, 0.02);
[1,-1].forEach(s => add(box(0.24, 0.38, 0.025, 0.01), metal, -5.98, 0.38, s*0.075));
cylZ(0.025, 0.2, 8, steel, -6.02, TR+0.006, 0);
rod([-5.6, 1.3, 0.0], [-5.93, 0.55, 0.0], 0.03, chrome, 8);
add(box(0.12, 0.06, 0.18, 0.015), metal, -5.95, 0.56, 0);
wheel(-6.02, TR+0.006, 0, TR, 0.11, 14);

// =====================================================================
// TAIL: fin, tailplane with endplates, tail rotor
// =====================================================================
extrude([[-5.75,1.66],[-6.35,2.70],[-6.72,3.70],[-7.05,3.70],[-7.02,2.2],[-6.98,1.12],[-6.62,1.02],[-6.25,1.40]], 0.16, skin, 0, root, 0.03);
add(box(0.24, 0.06, 0.08, 0.02), red, -6.9, 3.74, 0);                        // anti-collision beacon
add(box(0.08, 0.05, 0.04, 0.01), lamp, -7.06, 3.0, 0);                       // tail light
// fin panel seams
[[2.0],[2.9]].forEach(([y]) => [1,-1].forEach(s => add(box(0.55, 0.012, 0.01, 0.002), seam, -6.75, y, s*0.112)));
// tailplane
plate([[-4.95,0],[-5.05,1.25],[-5.55,1.25],[-5.65,0],[-5.55,-1.25],[-5.05,-1.25]], 1.47, 1.56, skin);
[1,-1].forEach(sd => {
  const ep = extrude([[-4.98,1.25],[-5.12,1.9],[-5.42,1.94],[-5.62,1.22],[-5.5,1.13],[-5.08,1.13]], 0.05, skin, sd*1.27, root, 0.015);
  add(box(0.06, 0.04, 0.03, 0.008), lamp, -5.18, 1.86, sd*1.3);
  add(box(0.45, 0.01, 0.01, 0.002), seam, -5.3, 1.565, sd*0.7);
});
// tail-rotor gearbox and drive fairing on the right side of the fin
const TRH = V3(-6.62, 2.45, 0.32);
add(cyl(0.13, 0.15, 0.22, 16), skinP, -6.62, 2.45, 0.17).rotation.x = PI/2;
add(cyl(0.08, 0.13, 0.08, 16), metal, -6.62, 2.45, 0.31).rotation.x = PI/2;
add(box(0.9, 0.12, 0.1, 0.03), skinP, -6.15, 2.0, 0.08).rotation.z = 1.05;   // drive-shaft fairing up the fin
{
  const g = group(TRH.x, TRH.y, TRH.z);
  add(cyl(0.09, 0.09, 0.1, 14), metal, 0, 0, 0, g).rotation.x = PI/2;
  add(cyl(0.04, 0.06, 0.06, 12), steel, 0, 0, 0.07, g).rotation.x = PI/2;
  for(let k=0;k<3;k++){
    const b = group(0, 0, 0, g); b.rotation.z = PI/6 + k*2*PI/3;
    add(box(0.22, 0.05, 0.08, 0.015), metal, 0.15, 0, 0, b);
    add(cyl(0.035, 0.04, 0.16, 10), metal, 0.3, 0, 0, b).rotation.z = PI/2;
    add(box(1.0, 0.2, 0.035, 0.012), bladeM, 0.85, 0, 0, b);
    add(box(0.1, 0.19, 0.04, 0.012), skinD, 1.33, 0, 0, b);           // tip cap
    add(box(0.5, 0.03, 0.04, 0.008), leM, 1.0, 0.1, 0, b);             // leading-edge strip
    rod([0.2, 0.06, -0.03], [0.05, 0.07, -0.1], 0.012, steel, 6, b);  // pitch link
    add(box(0.05, 0.05, 0.05, 0.01), steel, 0.24, 0.05, -0.02, b);
  }
  add(cyl(0.12, 0.12, 0.03, 14), metal, 0, 0, -0.1, g).rotation.x = PI/2;  // pitch-change spider
}

// =====================================================================
// MAIN ROTOR (4 blades, hingeless hub)
// =====================================================================
const MX = 1.0, HY = 3.58;
add(cyl(0.2, 0.26, 0.12, 20), skinP, MX, 2.76, 0);           // mast collar
add(cyl(0.11, 0.11, 0.85, 16), metal, MX, 3.15, 0);          // mast
add(cyl(0.3, 0.3, 0.06, 22), metal, MX, 3.13, 0);            // stationary swashplate
add(cyl(0.26, 0.26, 0.05, 22), steel, MX, 3.19, 0);          // rotating swashplate
for(let k=0;k<3;k++){                                        // servo actuators
  const a = k*2*PI/3 + PI/6;
  rod([MX+Math.cos(a)*0.24, 2.72, Math.sin(a)*0.24], [MX+Math.cos(a)*0.27, 3.11, Math.sin(a)*0.27], 0.025, chrome, 8);
  add(cyl(0.04, 0.04, 0.12, 8), metal, MX+Math.cos(a)*0.24, 2.8, Math.sin(a)*0.24);
}
rod([MX-0.12, 3.25, 0.0], [MX-0.2, 3.42, 0.0], 0.018, steel, 6);  // scissor link
rod([MX-0.2, 3.42, 0.0], [MX-0.1, 3.53, 0.0], 0.018, steel, 6);
add(cyl(0.3, 0.3, 0.12, 24), metal, MX, HY, 0);              // hub plate
add(cyl(0.13, 0.27, 0.14, 24), skinP, MX, HY+0.13, 0);       // hub cap
add(cyl(0.04, 0.09, 0.05, 14), skinD, MX, HY+0.225, 0);
{
  const hub = group(MX, HY, 0);
  for(let k=0;k<4;k++){
    const b = group(0, 0, 0, hub); b.rotation.y = PI/4 + k*PI/2;   // blade spans local +Z
    add(box(0.2, 0.1, 0.3, 0.02), metal, 0, 0, 0.3, b);                // flex-beam arm
    add(cyl(0.075, 0.09, 0.55, 14), skinD, 0, 0, 0.62, b).rotation.x = PI/2;   // blade cuff
    add(box(0.07, 0.04, 0.14, 0.01), steel, 0.13, -0.02, 0.5, b);       // pitch horn
    rod([0.16, -0.03, 0.47], [0.16, -0.38, 0.42], 0.016, chrome, 6, b); // pitch link
    add(box(0.06, 0.04, 0.3, 0.01), steel, 0.16, -0.39, 0.32, b);       // swashplate arm
    add(box(0.06, 0.06, 0.08, 0.01), metal, -0.1, 0, 0.75, b);          // lag damper
    // blade: airfoil segments, erosion strip, tip, trim tab
    const af = [[0.27,0],[0.24,0.026],[0.13,0.036],[-0.05,0.028],[-0.27,0.004],[-0.27,-0.004],[-0.05,-0.02],[0.13,-0.03],[0.24,-0.022]];
    const zs = [0.82, 1.7, 2.6, 3.5, 4.4, 5.3, 6.1];
    for(let i=0;i<zs.length-1;i++){
      extrude(af, zs[i+1]-zs[i], bladeM, (zs[i]+zs[i+1])/2, b, 0.006);
      if(i >= 2) add(box(0.03, 0.05, zs[i+1]-zs[i]-0.01, 0.006), leM, 0.27, 0, (zs[i]+zs[i+1])/2, b);
    }
    const tip = extrude(af, 0.4, skinD, 6.3, b, 0.006); tip.scale.set(0.82, 0.85, 1); tip.position.x = -0.03;
    add(box(0.14, 0.04, 0.04, 0.008), skinD, -0.06, 0, 6.5, b);
    add(box(0.09, 0.008, 0.3, 0.003), bladeM, -0.31, 0, 4.8, b);       // trim tab
    add(box(0.5, 0.075, 0.05, 0.01), skinD, 0, 0, 0.84, b);            // root doubler
  }
}

// =====================================================================
// FUSELAGE DETAIL
// =====================================================================
// chaff/flare dispensers on the boom sides
[1,-1].forEach(sd => {
  const g = onS(F, -2.55, sd>0 ? R+0.5 : Lf-0.5, 0);
  add(box(0.56, 0.07, 0.24, 0.015), skinD, 0, 0.02, 0, g);
  for(let i=0;i<7;i++) for(let j=0;j<3;j++) add(box(0.055, 0.012, 0.055, 0.004), j===1 ? brass : blk, -0.21+i*0.07, 0.056, -0.07+j*0.07, g);
});
// missile-launch detectors (domes) and RWR spirals
[[6.05, R-0.35],[6.05, Lf+0.35],[-3.6, R-0.2],[-3.6, Lf+0.2]].forEach(([x,t]) => {
  const g = onS(F, x, t, 0);
  add(cyl(0.06, 0.07, 0.04, 12), skinD, 0, 0.01, 0, g);
  const d = add(new THREE.SphereGeometry(0.05, 12, 6, 0, 2*PI, 0, PI/2), glassD, 0, 0.03, 0, g);
});
[[6.5, R-0.1],[6.5, Lf+0.1]].forEach(([x,t]) => { const g = onS(F, x, t, 0); add(cyl(0.045, 0.045, 0.03, 12), sand, 0, 0.01, 0, g); });
// antennas
[[-3.0, 0, 0.32],[-4.6, 0, 0.26],[0.2, PI, 0.22],[-1.2, PI, 0.3]].forEach(([x,t,h]) => {
  const g = onS(F, x, t, 0);
  add(box(0.14, 0.03, 0.06, 0.01), metal, 0, 0.01, 0, g);
  const bl = add(box(0.1, h, 0.018, 0.006), skinD, -0.02, h/2, 0, g); bl.rotation.z = 0.35;
});
{ const g = onS(F, -1.9, PI, 0); add(cyl(0.05, 0.05, 0.03, 10), metal, 0, 0.01, 0, g); const wp = add(cyl(0.006, 0.01, 0.42, 6), blk, -0.08, 0.2, 0, g); wp.rotation.z = 0.45; }  // belly whip
{ const g = onS(F, -0.6, PI, 0); add(cyl(0.07, 0.07, 0.03, 12), metal, 0, 0.01, 0, g); add(box(0.13, 0.05, 0.08, 0.01), red, 0, 0.04, 0, g); }  // belly beacon
// formation-light strips on the boom and nose
[1,-1].forEach(sd => {
  [[-4.0, 0.25],[-5.2, 0.2],[4.2, 0.2]].forEach(([x,l]) => { const g = onS(F, x, sd>0 ? R-0.55 : Lf+0.55, 0); add(box(l, 0.012, 0.03, 0.004), lamp, 0, 0.004, 0, g); });
});
// boarding steps and grab handles on the fuselage sides
[1,-1].forEach(sd => {
  [[4.6, 1.0],[3.05, 1.0],[2.2, 1.45]].forEach(([x,y]) => {
    const s = sec(FS, x), frac = (y-(s[1]+s[2])/2)/((s[2]-s[1])/2);
    const t = Math.acos(Math.max(-1, Math.min(1, Math.sign(frac)*Math.pow(Math.abs(frac), (s[4]||2.4)/2))));
    const g = onS(F, x, sd>0 ? t : 2*PI-t, 0);
    add(box(0.2, 0.025, 0.08, 0.006), skinD, 0, 0.006, 0, g);
    add(box(0.16, 0.02, 0.012, 0.004), steel, 0, 0.03, 0.03*sd, g);
  });
  // canopy hinges on the right sill / handles on the left
  [2.2, 3.0, 4.1, 5.0].forEach(x => { const g = onS(C, x, sd>0 ? PI/2-0.04 : -PI/2+0.04, 0); add(box(sd>0 ? 0.06 : 0.12, 0.03, 0.03, 0.006), steel, 0, 0.01, 0, g); });
});
// pylon top: oil-cooler grille behind the mast
{
  const g = onS(PY, -0.8, 0, 0);
  add(box(0.7, 0.03, 0.34, 0.01), blk, 0, 0.005, 0, g);
  for(let i=0;i<9;i++) add(box(0.025, 0.035, 0.32, 0.005), metal, -0.32+i*0.08, 0.02, 0, g);
}
[1,-1].forEach(sd => {
  for(let i=0;i<5;i++){ const g = onS(PY, 0.6 - i*0.25, sd>0 ? 1.0 : 2*PI-1.0, 0); add(box(0.06, 0.02, 0.03, 0.005), steel, 0, 0.007, 0, g); }
});
// tail drive-shaft cover on top of the boom: hinged sections with latches
for(let i=0;i<5;i++){
  const x = -2.6 - i*0.75;
  const g = onS(F, x, 0, 0);
  add(box(0.7, 0.05, 0.16, 0.02), skinP, 0, 0.012, 0, g);
  [1,-1].forEach(s => add(box(0.05, 0.02, 0.025, 0.005), steel, 0.25, 0.04, s*0.08, g));
}
// access panels on the nose and centre fuselage
[[6.2, R-0.6, 0.35, 0.22],[6.2, Lf+0.6, 0.35, 0.22],[0.3, R+0.15, 0.5, 0.4],[0.3, Lf-0.15, 0.5, 0.4],[-1.0, R+0.3, 0.4, 0.3],[-1.0, Lf-0.3, 0.4, 0.3]].forEach(([x,t,l,w]) => {
  const g = onS(F, x, t, 0); add(box(l, 0.012, w, 0.004), skinD, 0, 0.003, 0, g);
});
// fuel filler caps
[[-0.5, R-0.3],[-0.5, Lf+0.3]].forEach(([x,t]) => { const g = onS(F, x, t, 0); add(cyl(0.05, 0.05, 0.02, 12), metal, 0, 0.005, 0, g); });
// tie-down rings under the fuselage
[[3.5, PI-0.5],[3.5, PI+0.5],[-1.5, PI-0.5],[-1.5, PI+0.5]].forEach(([x,t]) => { const g = onS(F, x, t, 0); add(new THREE.TorusGeometry(0.04, 0.01, 6, 12), steel, 0, 0.03, 0, g); });

// ---------- panel lines + fastener rows on the fuselage ----------
const panelXs = [6.55, 6.05, 4.0, 1.4, 0.25, -0.9, -2.0, -3.25, -4.5, -5.7];
panelXs.forEach(x => {
  const s = sec(FS, x), lo = x > 1.6 && x < 6.0 ? 0.9 : 0.35;
  [[lo, PI-0.25], [PI+0.25, 2*PI-lo]].forEach(([a,b]) => {
    seamX(F, x, a, b, 14);
    const n = Math.round((b-a)*((s[3]+(s[2]-s[1])/2))/0.075);
    for(let i=1;i<n;i++) fastener(F, x+0.025, a+(b-a)*i/n);
  });
});
// longitudinal seams along the lower sides and the spine of the boom
[[R+0.75],[Lf-0.75],[R-0.35],[Lf+0.35]].forEach(([t], k) => {
  const xa = k < 2 ? -5.9 : -5.9, xb = k < 2 ? 6.4 : -1.2;
  seamT(F, xa, xb, t, 60);
  const n = Math.round((xb-xa)/0.085);
  for(let i=1;i<n;i++) fastener(F, xa+(xb-xa)*i/n, t+0.02);
});
// fastener rows around the nacelles and pylon
NAC.forEach((N, k) => {
  const sd = k===0 ? 1 : -1, t = nacSide(sd) - sd*0.9;
  for(let i=0;i<32;i++) fastener(N, -2.0 + i*0.09, t);
  for(let i=0;i<30;i++) fastener(N, -1.9 + i*0.09, nacSide(sd) + sd*0.55);
});
[1,-1].forEach(sd => { for(let i=0;i<34;i++) fastener(PY, -2.2 + i*0.1, sd>0 ? 0.6 : 2*PI-0.6); });


// ---------- extra fastener detail: canopy frames, hub, fin, tailplane ----------
[-PI/3, PI/3].forEach(t => { for(let i=0;i<22;i++) fastener(C, 1.75 + i*0.18, t+0.012, steel, 0.018); });
[-PI/2+0.035, PI/2-0.035].forEach(t => { for(let i=0;i<22;i++) fastener(C, 1.7 + i*0.19, t, steel, 0.018); });
for(let i=0;i<12;i++){ const a = i/12*2*PI; add(cyl(0.018, 0.018, 0.03, 6), chrome, MX+Math.cos(a)*0.25, HY+0.07, Math.sin(a)*0.25); }
for(let i=0;i<10;i++){ const a = i/10*2*PI; add(cyl(0.014, 0.014, 0.025, 6), chrome, MX+Math.cos(a)*0.27, 3.17, Math.sin(a)*0.27); }
[1,-1].forEach(s => {
  for(let i=0;i<14;i++){ const t = i/13; add(box(0.018, 0.018, 0.012, 0.003), metal, -5.82 - t*0.85, 1.75 + t*1.85, s*0.112); }
  for(let i=0;i<12;i++) add(box(0.018, 0.018, 0.012, 0.003), metal, -6.95 + i*0.03*0, 1.3 + i*0.2, s*0.112);
  [2.0, 2.9].forEach(y => { for(let i=0;i<7;i++) add(box(0.018, 0.018, 0.012, 0.003), metal, -6.52 - i*0.075, y+0.025, s*0.112); });
  for(let i=0;i<12;i++) add(box(0.018, 0.01, 0.018, 0.003), metal, -5.12 - (i%2)*0.3, 1.565, s*(0.25 + Math.floor(i/2)*0.18));
});

// =====================================================================
// TEAM MARKINGS
// =====================================================================
// segmented band along both sides of the tail boom (follows the surface)
for(let i=0;i<6;i++){
  const xa = -5.4 + i*0.62, xb = xa + 0.5;
  patch(F, xa, xb, R-0.2, R+0.2, 0.012, team, 6, 6);
  patch(F, xa, xb, Lf-0.2, Lf+0.2, 0.012, team, 6, 6);
}
// band on the outer side of each engine housing
[1,-1].forEach((sd,k) => patch(NAC[k], -1.75, -0.45, nacSide(sd)-0.22, nacSide(sd)+0.12, 0.012, team, 10, 6));
// band on each side of the fin, following the swept leading edge
[1,-1].forEach(sd => extrude([[-6.32,3.0],[-7.03,3.0],[-7.03,3.25],[-6.42,3.25]], 0.014, team, sd*0.112, root, 0.004));
// small team number plates on the nose sides
[1,-1].forEach(sd => { const g = onS(F, 5.4, sd>0 ? R-0.15 : Lf+0.15, 0); add(box(0.32, 0.012, 0.16, 0.004), team, 0, 0.006, 0, g); });
}});
