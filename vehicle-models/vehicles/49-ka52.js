// Kamov Ka-52 Alligator — coaxial-rotor attack helicopter (Russia)
// Axes: +X nose, +Y up, +Z starboard. Metres. Built from scratch for the RTS roster.
registerVehicle({ id:'ka52', name:'Kamov Ka-52 Alligator', nation:'Russia', role:'Coaxial-rotor attack helicopter', build(K){
const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats} = K;
const root = K.root, team = mats.team, PI = Math.PI;
const STAGE = 9;

// ---------- materials ----------
const S = {flatShading:false};
const sm = (c, o={}) => M(c, Object.assign({flatShading:false}, o));
const bodyM = paint(0x434b47, S), panelM = paint(0x3b433f, S), radomeM = paint(0x353b38, S);
const seamM = sm(0x2c3133), rivM = sm(0x363c3e), darkM = sm(0x202325);
const metal = sm(0x7a7f82, {roughness:0.5, metalness:0.35}), steelM = sm(0x3c4042, {roughness:0.7});
const hubM = sm(0x595e61, {roughness:0.6, metalness:0.2});
const bladeM = paint(0x2d3133, S), bladeSeam = sm(0x2a2e30), leM = sm(0x5f6467, {roughness:0.45, metalness:0.4});
const glass = sm(0x173244, {roughness:0.15, metalness:0.25}), lensM = sm(0x2a5a70, {roughness:0.1, metalness:0.4});
const tyreM = sm(0x161718, {side:THREE.DoubleSide}), sootM = sm(0x121212);
const tubeM = paint(0x56603e, S), capM = sm(0x2f3426);
const lampM = sm(0xf2efe6, {emissive:new THREE.Color(0x24221a)});
const redL = sm(0xd02a1e, {emissive:new THREE.Color(0x400a06)}), grnL = sm(0x20b048, {emissive:new THREE.Color(0x063a12)});
const yelM = sm(0xc9a227);

// ---------- loft helpers (superellipse cross-sections along X) ----------
// rows: [x, halfWidth, yBottom, yTop, nTop, nBottom]
function mkSect(rows){
  const r = rows.slice().sort((a,b) => a[0]-b[0]), n = r.length, ks = [1,2,3,4,5];
  const tan = r.map((_,i) => ks.map(k => { const i0 = Math.max(0,i-1), i1 = Math.min(n-1,i+1); return (r[i1][k]-r[i0][k])/(r[i1][0]-r[i0][0]); }));
  const f = x => {
    x = Math.min(r[n-1][0], Math.max(r[0][0], x));
    let i = 0; while(i < n-2 && x > r[i+1][0]) i++;
    const h = r[i+1][0]-r[i][0], t = (x-r[i][0])/h, t2 = t*t, t3 = t2*t;
    const h00 = 2*t3-3*t2+1, h10 = t3-2*t2+t, h01 = -2*t3+3*t2, h11 = t3-t2, o = [];
    ks.forEach((k,j) => { o[k] = h00*r[i][k] + h10*h*tan[i][j] + h01*r[i+1][k] + h11*h*tan[i+1][j]; });
    return {w:o[1], yb:o[2], yt:o[3], nt:o[4], nb:o[5]};
  };
  f.x0 = r[0][0]; f.x1 = r[n-1][0];
  return f;
}
// point on surface; a = 0 top, +PI/2 starboard (+z), PI bottom
function F(sec, x, a){
  const s = sec(x), sa = Math.sin(a), ca = Math.cos(a), n = ca >= 0 ? s.nt : s.nb;
  const yc = (s.yb+s.yt)/2, h = (s.yt-s.yb)/2, p = 2/n;
  return new THREE.Vector3(x, yc + h*Math.sign(ca)*Math.pow(Math.abs(ca), p), s.w*Math.sign(sa)*Math.pow(Math.abs(sa), p));
}
function Nrm(sec, x, a){
  const e = 1e-3, dx = F(sec,x+e,a).sub(F(sec,x-e,a)), da = F(sec,x,a+e).sub(F(sec,x,a-e));
  const n = new THREE.Vector3().crossVectors(da, dx);
  if(n.lengthSq() < 1e-12) return new THREE.Vector3(Math.sign(x), 0, 0);
  return n.normalize();
}
function surf(sec, x0, x1, nx, a0, a1, na, off, mat, parent=root, o={}){
  const wrap = (a1-a0) > 2*PI-1e-4, nA = wrap ? na : na+1;
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=nx;i++){ const x = x0+(x1-x0)*i/nx;
    for(let j=0;j<nA;j++){ const a = a0+(a1-a0)*j/na; const p = F(sec,x,a); if(off) p.addScaledVector(Nrm(sec,x,a), off); pos.push(p.x,p.y,p.z); uv.push(x*0.35, a*0.4); } }
  for(let i=0;i<nx;i++) for(let j=0;j<na;j++){
    const j1 = wrap ? (j+1)%nA : j+1, A = i*nA+j, B = (i+1)*nA+j, C = (i+1)*nA+j1, D = i*nA+j1;
    idx.push(A,D,B, B,D,C);
  }
  const cap = (i, dir) => {
    const base = pos.length/3, x = x0+(x1-x0)*i/nx; const s = sec(x);
    pos.push(x+dir*(off||0), (s.yb+s.yt)/2, 0); uv.push(0,0);
    for(let j=0;j<nA;j++){ const k = (i*nA+j)*3; pos.push(pos[k],pos[k+1],pos[k+2]); uv.push(0,0); }
    for(let j=0;j<na;j++){ const j1 = wrap ? (j+1)%nA : j+1;
      const a = base, b = base+1+j, c = base+1+j1;
      const P = k => new THREE.Vector3(pos[k*3],pos[k*3+1],pos[k*3+2]);
      const nn = new THREE.Vector3().crossVectors(P(b).sub(P(a)), P(c).sub(P(a)));
      if(nn.x*dir >= 0) idx.push(a,b,c); else idx.push(a,c,b);
    }
  };
  if(o.capLo) cap(0, -1);
  if(o.capHi) cap(nx, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return add(g, mat, 0, 0, 0, parent);
}
const UP = new THREE.Vector3(0,1,0);
function rod(p1, p2, r, mat, parent=root, seg=8){
  const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2), d = b.clone().sub(a), L = d.length();
  const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
const alongX = (m) => { m.rotation.z = PI/2; return m; };
const alongZ = (m) => { m.rotation.x = PI/2; return m; };

// solids used to skip fasteners that would be buried
const solids = [], boxes = [];
function buried(p, host){
  for(const s of solids){ if(s === host) continue;
    if(p.x < s.x0 || p.x > s.x1) continue;
    const c = s.sec(p.x), y = p.y - s.oy, z = p.z - s.oz, yc = (c.yb+c.yt)/2, h = (c.yt-c.yb)/2, n = y >= yc ? c.nt : c.nb;
    if(Math.pow(Math.abs(z/c.w), n) + Math.pow(Math.abs((y-yc)/h), n) < 0.97) return true;
  }
  for(const b of boxes) if(p.x>b[0] && p.x<b[1] && p.y>b[2] && p.y<b[3] && p.z>b[4] && p.z<b[5]) return true;
  return false;
}
const rivG = cyl(0.017, 0.017, 0.014, 6);
const noRiv = [];   // [host, x0, x1, a0, a1] areas covered by team markings
function fastener(host, x, a, mat=rivM, geo=rivG, off=0.004){
  for(const r of noRiv) if(r[0] === host && x > r[1] && x < r[2] && a > r[3] && a < r[4]) return null;
  const p = F(host.sec, x, a), n = Nrm(host.sec, x, a);
  p.y += host.oy; p.z += host.oz;
  if(buried(p, host)) return null;
  const m = add(geo, mat, p.x + n.x*off, p.y + n.y*off, p.z + n.z*off);
  m.quaternion.setFromUnitVectors(UP, n); return m;
}
function rowX(host, x0, x1, a, step){ const n = Math.max(1, Math.round((x1-x0)/step)); for(let i=0;i<=n;i++) fastener(host, x0+(x1-x0)*i/n, a); }
function rowA(host, x, a0, a1, step){
  // walk around the section, a fastener every `step` metres of arc
  let acc = step, prev = F(host.sec, x, a0);
  for(let k=1;k<=200;k++){ const a = a0+(a1-a0)*k/200, p = F(host.sec, x, a); acc += p.distanceTo(prev); prev = p; if(acc >= step){ acc = 0; fastener(host, x, a); } }
}

// ======================= AIRFRAME =======================
const FUS = mkSect([
  [7.07, 0.02, 1.62, 1.68, 2.0, 2.0],
  [7.0,  0.26, 1.38, 1.92, 2.1, 2.1],
  [6.88, 0.45, 1.20, 2.07, 2.2, 2.2],
  [6.65, 0.63, 1.05, 2.20, 2.4, 2.4],
  [6.3,  0.76, 0.95, 2.27, 2.7, 2.6],
  [5.8,  0.86, 0.88, 2.30, 3.0, 2.9],
  [5.0,  0.98, 0.84, 2.32, 3.3, 3.1],
  [4.0,  1.02, 0.84, 2.36, 3.4, 3.2],
  [3.0,  1.00, 0.86, 2.50, 3.4, 3.2],
  [2.0,  0.97, 0.90, 2.65, 3.3, 3.2],
  [1.0,  0.94, 0.94, 2.72, 3.2, 3.0],
  [0.0,  0.88, 1.00, 2.72, 3.0, 2.8],
  [-1.0, 0.70, 1.16, 2.70, 2.8, 2.6],
  [-2.2, 0.50, 1.45, 2.64, 2.5, 2.4],
  [-4.0, 0.38, 1.70, 2.56, 2.3, 2.3],
  [-5.6, 0.30, 1.85, 2.50, 2.2, 2.2],
  [-6.55,0.22, 1.93, 2.44, 2.2, 2.2],
]);
const fus = {sec:FUS, x0:-6.55, x1:7.07, oy:0, oz:0}; solids.push(fus);
surf(FUS, -6.55, 6.3, 130, -PI, PI, 56, 0, bodyM, root, {capLo:true}).name = 'fuselage';
surf(FUS, 6.28, 7.07, 18, -PI, PI, 56, 0, radomeM, root, {capHi:true}).name = 'radome';
surf(FUS, 6.27, 6.31, 1, -PI, PI, 56, 0.006, seamM);                         // radome joint

// cockpit canopy (side-by-side crew) — glazed part and painted rear fairing
const CAN = mkSect([
  [5.8,  0.72, 1.95, 2.30, 2.4, 3.0],
  [5.55, 0.86, 1.90, 2.62, 2.4, 3.0],
  [5.1,  0.94, 1.86, 2.94, 2.6, 3.0],
  [4.4,  0.97, 1.85, 3.10, 2.8, 3.0],
  [3.7,  0.96, 1.85, 3.14, 2.8, 3.0],
  [3.2,  0.90, 1.90, 3.08, 2.8, 3.0],
  [2.95, 0.84, 1.95, 3.00, 2.8, 3.0],
]);
const can = {sec:CAN, x0:2.95, x1:5.8, oy:0, oz:0}; solids.push(can);
surf(CAN, 3.35, 5.8, 40, -PI, PI, 48, 0, glass, root, {capHi:true}).name = 'canopy';
surf(CAN, 2.95, 3.37, 6, -PI, PI, 48, 0, bodyM, root, {capLo:true});

// dorsal spine over the main gearbox
const SPN = mkSect([
  [3.3,  0.52, 2.10, 2.76, 2.6, 2.0],
  [2.9,  0.72, 2.10, 3.00, 2.6, 2.0],
  [2.2,  0.77, 2.10, 3.12, 2.6, 2.0],
  [1.0,  0.75, 2.10, 3.15, 2.6, 2.0],
  [0.0,  0.66, 2.10, 3.02, 2.6, 2.0],
  [-1.0, 0.52, 2.15, 2.85, 2.5, 2.0],
  [-2.0, 0.32, 2.20, 2.66, 2.4, 2.0],
]);
const spn = {sec:SPN, x0:-2.0, x1:3.3, oy:0, oz:0}; solids.push(spn);
surf(SPN, -2.0, 3.3, 50, -PI, PI, 40, 0, bodyM, root, {capLo:true, capHi:true}).name = 'spine';

// engine nacelles (TV3-117VMA) high on the shoulders
const NAC = mkSect([
  [2.2,  0.34, -0.38, 0.38, 2.2, 2.2],
  [1.6,  0.38, -0.43, 0.43, 2.3, 2.3],
  [0.2,  0.39, -0.45, 0.45, 2.4, 2.4],
  [-0.8, 0.35, -0.40, 0.40, 2.4, 2.4],
  [-1.3, 0.29, -0.34, 0.34, 2.4, 2.4],
]);
const NY = 2.62, NZ = 0.92, nacs = {};
for(const sd of [-1, 1]){
  const g = group(0, NY, sd*NZ);
  surf(NAC, -1.3, 2.2, 44, -PI, PI, 36, 0, bodyM, g, {capLo:true, capHi:true}).name = 'nacelle';
  const host = {sec:NAC, x0:-1.3, x1:2.2, oy:NY, oz:sd*NZ, g}; solids.push(host); nacs[sd] = host;
}

// ======================= TAIL =======================
// central fin, rudder, ventral fin, stabiliser with endplate fins
extrude([[-4.85,2.42],[-5.25,2.66],[-5.95,3.42],[-6.15,3.43],[-6.15,2.30],[-5.0,2.30]], 0.14, bodyM, 0, root, 0.04).name = 'fin';
extrude([[-6.17,2.45],[-6.17,3.41],[-6.42,3.42],[-6.62,3.05],[-6.60,2.45]], 0.10, panelM, 0, root, 0.03).name = 'rudder';
extrude([[-5.7,2.02],[-6.22,1.5],[-6.52,1.5],[-6.56,2.02]], 0.10, bodyM, 0, root, 0.03).name = 'ventral fin';
add(box(0.3,0.06,0.12,0.02), steelM, -6.37, 1.49, 0);                        // tail bumper
plate([[-4.35,1.0],[-4.48,1.45],[-5.06,1.45],[-5.2,1.0],[-5.2,-1.0],[-5.06,-1.45],[-4.48,-1.45],[-4.35,-1.0]], 2.17, 2.27, bodyM, root, 0.02).name = 'stabiliser';
for(const sd of [-1, 1]){
  plate([[-5.2,sd*0.3],[-5.2,sd*1.4],[-5.42,sd*1.4],[-5.42,sd*0.3]], 2.185, 2.255, panelM, root, 0.01);   // elevator
  extrude([[-4.32,1.88],[-4.58,2.82],[-5.02,2.86],[-5.32,1.82],[-4.9,1.8]], 0.06, bodyM, sd*1.48, root, 0.02); // endplate fin
}

// ======================= LANDING GEAR =======================
function wheel(x, y, z, r, w, parent=root){
  const prof = [[r*0.55,-w*0.42],[r*0.82,-w*0.5],[r*0.95,-w*0.44],[r,-w*0.22],[r,w*0.22],[r*0.95,w*0.44],[r*0.82,w*0.5],[r*0.55,w*0.42]].map(p => new THREE.Vector2(p[0], p[1]));
  const t = add(new THREE.LatheGeometry(prof, 28), tyreM, x, y, z, parent); t.rotation.x = PI/2; t.name = 'tyre';
  alongZ(add(cyl(r*0.58, r*0.58, w*0.86, 18), hubM, x, y, z, parent));
  alongZ(add(cyl(r*0.25, r*0.3, w*0.98, 12), metal, x, y, z, parent));
  for(const s of [-1,1]) add(new THREE.TorusGeometry(r*0.99, 0.008, 4, 32), darkM, x, y, z + s*w*0.16, parent);  // tread grooves
  const nt = r > 0.3 ? 18 : 12;
  for(let i=0;i<nt;i++){ const an = (i+0.5)/nt*PI*2; const tb = add(box(r*0.16, 0.024, w*0.3, 0.006), tyreM, x+Math.cos(an)*(r-0.012), y+Math.sin(an)*(r-0.012), z, parent); tb.rotation.z = an+PI/2; } // tread blocks
  return t;
}
// main gear: legs from housings on the lower fuselage sides
for(const sd of [-1, 1]){
  add(new THREE.SphereGeometry(1, 24, 14), bodyM, 0.35, 1.12, sd*0.8).scale.set(0.78, 0.2, 0.24); root.children[root.children.length-1].name = 'gear housing';
  boxes.push([-0.35,1.05, 0.96,1.3, sd>0?0.61:-1.03, sd>0?1.03:-0.61]);
  wheel(0.45, 0.36, sd*1.3, 0.36, 0.24);
  for(let i=0;i<6;i++){ const an = i/6*PI*2; add(cyl(0.016,0.016,0.03,6), metal, 0.45+Math.cos(an)*0.13, 0.36+Math.sin(an)*0.13, sd*1.42).rotation.x = PI/2; }
  alongZ(add(cyl(0.05,0.05,0.32,10), steelM, 0.45, 0.36, sd*1.16));            // axle
  add(box(0.22,0.14,0.14,0.03), steelM, 0.45, 0.38, sd*1.03);                    // yoke
  rod([0.56,1.02,sd*0.95], [0.5,0.68,sd*1.0], 0.075, steelM);                    // oleo cylinder
  rod([0.5,0.72,sd*1.0], [0.46,0.42,sd*1.03], 0.05, metal);                      // piston
  rod([-0.25,1.06,sd*0.93], [0.49,0.62,sd*1.0], 0.035, steelM);                  // drag strut
  rod([0.6,0.66,sd*1.03], [0.53,0.5,sd*1.05], 0.022, steelM);                    // torque links
  rod([0.6,0.66,sd*1.03], [0.55,0.86,sd*1.0], 0.022, steelM);
  rod([0.53,1.0,sd*1.0], [0.47,0.44,sd*1.08], 0.01, darkM);                       // brake line
}
// nose gear: twin wheels, doors
{ const nx = 5.25;
  for(const s of [-1,1]) wheel(nx, 0.22, s*0.15, 0.22, 0.13);
  alongZ(add(cyl(0.035,0.035,0.46,8), steelM, nx, 0.22, 0));
  add(box(0.14,0.2,0.18,0.03), steelM, nx, 0.34, 0);
  rod([nx+0.04,0.98,0], [nx+0.02,0.6,0], 0.065, steelM);
  rod([nx+0.02,0.64,0], [nx,0.42,0], 0.045, metal);
  rod([nx+0.06,0.62,0.06], [nx+0.02,0.44,0.08], 0.018, steelM);
  rod([nx+0.4,0.9,0], [nx+0.04,0.7,0], 0.025, steelM);                          // retraction jack
  for(const s of [-1,1]){
    add(box(0.85,0.36,0.03,0.01), bodyM, nx+0.05, 0.67, s*0.32).name = 'nose gear door';
    add(box(0.8,0.04,0.05,0.01), steelM, nx+0.05, 0.84, s*0.31);
  }
}
if(STAGE < 2) return;

// ======================= ENGINE INTAKES (PZU dust filters) & EXHAUSTS =======================
for(const sd of [-1, 1]){
  const g = nacs[sd].g;
  const dg = group(2.18, 0, 0, g); dg.scale.set(0.78, 1, 1);
  add(new THREE.SphereGeometry(0.345, 24, 16), sm(0x2f3533), 0, 0, 0, dg).name = 'PZU dome';
  for(const th of [0.35, 0.62, 0.9, 1.18, 1.42]){                                  // mesh rings
    const t = add(new THREE.TorusGeometry(0.348*Math.sin(th), 0.011, 4, 28), metal, 0.348*Math.cos(th), 0, 0, dg); t.rotation.y = PI/2; }
  for(let k=0;k<8;k++){                                                             // meridian ribs
    const t = add(new THREE.TorusGeometry(0.35, 0.012, 4, 10, PI/2), steelM, 0, 0, 0, dg); t.rotation.x = k*PI/4; }
  add(cyl(0.05, 0.08, 0.1, 10), steelM, 0.36, 0, 0, dg).rotation.z = -PI/2;          // centre boss
  add(new THREE.TorusGeometry(0.345, 0.03, 6, 28), steelM, 2.18, 0, 0, g).rotation.y = PI/2;   // intake lip
  // IR-suppressing exhaust duct turned outboard and down
  const eg = group(-1.0, -0.02, 0, g); eg.rotation.set(0, sd*0.5, 0.16);
  alongX(add(cyl(0.27, 0.3, 0.95, 20), bodyM, -0.45, 0, 0, eg)).name = 'exhaust duct';
  for(const xx of [-0.2, -0.45, -0.7]) add(new THREE.TorusGeometry(0.29, 0.016, 5, 24), steelM, xx, 0, 0, eg).rotation.y = PI/2;
  add(new THREE.TorusGeometry(0.27, 0.035, 6, 24), sootM, -0.93, 0, 0, eg).rotation.y = PI/2;
  alongX(add(cyl(0.24, 0.24, 0.04, 20), sootM, -0.9, 0, 0, eg));
  alongX(add(cyl(0.12, 0.16, 0.2, 14), darkM, -0.85, 0, 0, eg));                   // turbine cone
}

// ======================= ROTOR SYSTEM (coaxial, 2 x 3 blades) =======================
const MX = 1.6;
add(cyl(0.34, 0.52, 0.38, 24), bodyM, MX, 3.2, 0).name = 'mast fairing';
add(cyl(0.135, 0.135, 1.62, 16), metal, MX, 4.17, 0).name = 'mast';
function swash(y, r){
  add(cyl(r, r, 0.06, 24), steelM, MX, y, 0);
  add(cyl(r-0.03, r-0.03, 0.06, 24), hubM, MX, y+0.06, 0);
  add(cyl(0.2, 0.2, 0.12, 16), steelM, MX, y+0.03, 0);
  for(let k=0;k<3;k++){ const an = k*2*PI/3+0.4; add(box(0.05, 0.16, 0.05, 0.01), steelM, MX+Math.cos(an)*0.22, y+0.12, Math.sin(an)*0.22); } // scissors
}
swash(3.45, 0.44);
swash(4.3, 0.38);
const bladePts = [[1.15,-0.17],[1.6,-0.26],[6.75,-0.26],[7.25,-0.05],[7.25,0.12],[7.1,0.26],[1.6,0.26],[1.15,0.17]];
function rotor(hy, angs, droop, swTop){
  add(cyl(0.3, 0.3, 0.24, 20), hubM, MX, hy, 0).name = 'rotor hub';
  add(cyl(0.22, 0.3, 0.08, 20), steelM, MX, hy+0.16, 0);
  add(cyl(0.3, 0.22, 0.08, 20), steelM, MX, hy-0.16, 0);
  angs.forEach(ang => {
    const g = group(MX, hy, 0); g.rotation.set(0, -ang, -droop);
    add(box(0.62, 0.16, 0.18, 0.03), steelM, 0.5, 0, 0, g);                      // hub arm
    alongZ(add(cyl(0.075, 0.075, 0.26, 10), metal, 0.68, 0, 0, g));              // flap hinge
    add(box(0.62, 0.13, 0.22, 0.03), hubM, 1.0, 0, 0, g);                        // blade grip
    for(let i=0;i<4;i++) for(const zz of [-0.06, 0.06]) add(cyl(0.022, 0.022, 0.02, 6), metal, 0.8+i*0.13, 0.072, zz, g);
    add(box(0.5, 0.09, 0.42, 0.03), bladeM, 1.45, 0, 0, g);                      // root cuff
    plate(bladePts, -0.03, 0.03, bladeM, g, 0.02).name = 'blade';
    for(let i=0;i<13;i++) add(box(0.02, 0.006, 0.5, 0.002), bladeSeam, 1.95+i*0.38, 0.031, 0, g);   // pocket seams
    for(let i=0;i<4;i++) add(box(1.2, 0.064, 0.05, 0.01), leM, 2.25+i*1.22, 0, -0.25, g);         // erosion strip
    add(box(0.32, 0.016, 0.08, 0.005), bladeM, 5.0, 0, 0.29, g);                // trim tabs
    add(box(0.32, 0.016, 0.08, 0.005), bladeM, 5.6, 0, 0.29, g);
    add(box(0.12, 0.066, 0.24, 0.02), leM, 7.18, 0, 0.03, g);                   // tip cap
    add(box(0.12, 0.05, 0.22, 0.02), steelM, 0.36, -0.05, -0.16, g);            // pitch horn
    rod([0.36, -0.07, -0.25], [0.36, swTop-hy+0.0, -0.25], 0.022, metal, g);    // pitch link
    rod([0.3, 0.06, 0.1], [0.92, 0.04, 0.1], 0.03, metal, g);                   // lag damper
  });
}
rotor(3.85, [0, 2*PI/3, 4*PI/3], 0.025, 3.54);
rotor(4.62, [PI/3, PI, 5*PI/3], 0.015, 4.39);
for(let k=0;k<3;k++){ const an = k*2*PI/3+PI/3; rod([MX+Math.cos(an)*0.2, 3.95, Math.sin(an)*0.2], [MX+Math.cos(an)*0.2, 4.31, Math.sin(an)*0.2], 0.022, metal); } // inter-rotor control rods
add(cyl(0.18, 0.22, 0.08, 20), hubM, MX, 4.84, 0);
add(new THREE.SphereGeometry(0.17, 18, 10, 0, PI*2, 0, PI/2), steelM, MX, 4.87, 0).scale.y = 0.55; root.children[root.children.length-1].name = 'hub cap';

// ======================= STUB WINGS, PYLONS, STORES =======================
const WY0 = 1.86, WY1 = 2.1;
for(const sd of [-1, 1]){
  plate([[2.45,sd*0.6],[2.36,sd*3.45],[1.0,sd*3.45],[0.85,sd*0.6]], WY0, WY1, bodyM, root, 0.05).name = 'stub wing';
  boxes.push([0.85,2.45, WY0-0.02,WY1+0.02, sd>0?0.6:-3.45, sd>0?3.45:-0.6]);
  // wingtip countermeasure / missile-warning pod
  const pz = sd*3.62;
  add(box(1.7, 0.42, 0.32, 0.08), bodyM, 1.7, 1.98, pz).name = 'wingtip pod';
  add(new THREE.SphereGeometry(0.16, 14, 10), lensM, 2.55, 1.98, pz).scale.set(1.2, 1.2, 0.95);
  add(new THREE.SphereGeometry(0.16, 14, 10), lensM, 0.85, 1.98, pz).scale.set(1.2, 1.2, 0.95);
  add(box(0.9, 0.05, 0.26, 0.01), steelM, 1.6, 1.755, pz);                       // UV-26 cassette
  for(let i=0;i<8;i++) for(let j=0;j<3;j++) add(box(0.07, 0.012, 0.06, 0.003), sootM, 1.25+i*0.1, 1.728, pz+(j-1)*0.075);
  add(new THREE.SphereGeometry(0.04, 8, 6), sd>0 ? grnL : redL, 2.3, 2.12, sd*3.79);  // nav light
  // pylons
  for(const z of [1.85, 2.9]){
    extrude([[2.2,WY0+0.04],[2.32,WY0-0.08],[2.16,WY0-0.2],[0.98,WY0-0.2],[0.9,WY0-0.1],[0.96,WY0+0.04]], 0.1, panelM, sd*z, root, 0.02).name = 'pylon';
    for(const xx of [1.25, 1.95]) add(box(0.06, 0.04, 0.16, 0.01), steelM, xx, WY0-0.2, sd*z);   // ejector hooks
    for(const f of [-1,1]) for(let i=0;i<5;i++) alongZ(add(rivG, rivM, 1.1+i*0.25, WY0-0.07, sd*z+f*0.052));
  }
  // B-8V20A rocket pod (inner)
  const rp = group(1.55, WY0-0.2-0.27, sd*1.85);
  alongX(add(cyl(0.27, 0.27, 1.5, 24), tubeM, 0, 0, 0, rp)).name = 'rocket pod';
  add(cyl(0.2, 0.27, 0.32, 24), tubeM, 0.91, 0, 0, rp).rotation.z = -PI/2;
  add(cyl(0.27, 0.22, 0.22, 24), tubeM, -0.86, 0, 0, rp).rotation.z = -PI/2;
  alongX(add(cyl(0.2, 0.2, 0.02, 24), darkM, 1.075, 0, 0, rp));
  alongX(add(cyl(0.22, 0.22, 0.02, 24), darkM, -0.975, 0, 0, rp));
  const tubesAt = [[0,0]]; for(let k=0;k<6;k++) tubesAt.push([Math.cos(k/6*PI*2)*0.075, Math.sin(k/6*PI*2)*0.075]);
  for(let k=0;k<13;k++) tubesAt.push([Math.cos(k/13*PI*2)*0.152, Math.sin(k/13*PI*2)*0.152]);
  for(const [ty,tz] of tubesAt){
    alongX(add(cyl(0.032, 0.032, 0.04, 8), steelM, 1.09, ty, tz, rp));
    alongX(add(cyl(0.02, 0.02, 0.042, 6), sootM, 1.092, ty, tz, rp));
    alongX(add(cyl(0.03, 0.03, 0.03, 8), sootM, -0.985, ty, tz, rp));
  }
  for(const xx of [-0.5, 0, 0.5]) add(new THREE.TorusGeometry(0.272, 0.012, 5, 30), capM, xx, 0, 0, rp).rotation.y = PI/2;
  for(const xx of [-0.3, 0.4]) add(box(0.1, 0.06, 0.08, 0.01), steelM, xx, 0.27, 0, rp);
  for(const xx of [-0.3, 0.4]) for(const zz of [-1,1]) rod([xx, 0.24, zz*0.14], [xx, 0.3, zz*0.04], 0.015, steelM, rp);
  // APU-6 launcher with six 9M120 Vikhr tubes (outer)
  const vg = group(1.55, WY0-0.2-0.05, sd*2.9);
  add(box(2.3, 0.1, 0.36, 0.02), steelM, 0, 0, 0, vg).name = 'Vikhr launcher';
  for(let r=0;r<2;r++) for(let c=-1;c<=1;c++){
    const ty = -0.05-0.075-r*0.152, tz = c*0.152;
    alongX(add(cyl(0.075, 0.075, 2.9, 14), tubeM, 0, ty, tz, vg)).name = 'Vikhr tube';
    alongX(add(cyl(0.079, 0.079, 0.06, 14), capM, 1.45, ty, tz, vg));
    alongX(add(cyl(0.079, 0.079, 0.06, 14), capM, -1.45, ty, tz, vg));
    alongX(add(cyl(0.05, 0.05, 0.02, 10), darkM, 1.485, ty, tz, vg));
    for(const xx of [-0.8, 0.8]) add(new THREE.TorusGeometry(0.077, 0.008, 4, 16), capM, xx, ty, tz, vg).rotation.y = PI/2;
  }
  for(const xx of [-1.1, 1.1]){
    for(const zz of [-0.235, 0.235]) add(box(0.06, 0.34, 0.03, 0.008), steelM, xx, -0.2, zz, vg);
    add(box(0.06, 0.03, 0.5, 0.008), steelM, xx, -0.37, 0, vg);
  }
}

// ======================= 2A42 30 mm CANNON (starboard) =======================
add(box(1.5, 0.34, 0.32, 0.07), bodyM, 1.9, 1.36, 0.97).name = 'gun mount fairing';
add(box(1.15, 0.2, 0.2, 0.03), steelM, 2.42, 1.34, 1.22).name = 'cannon';
add(box(0.6, 0.12, 0.18, 0.02), darkM, 2.05, 1.2, 1.2);                          // feed chute
for(const zz of [1.1, 1.34]) add(box(0.16, 0.3, 0.04, 0.01), steelM, 2.3, 1.36, zz); // trunnion yoke
alongZ(add(cyl(0.05, 0.05, 0.3, 10), metal, 2.3, 1.4, 1.22));
alongX(add(cyl(0.07, 0.07, 0.5, 14), steelM, 3.2, 1.34, 1.22));
alongX(add(cyl(0.042, 0.042, 1.26, 12), darkM, 4.07, 1.34, 1.22)).name = 'gun barrel';
alongX(add(cyl(0.062, 0.062, 0.16, 12), steelM, 4.76, 1.34, 1.22));
for(const xx of [4.72, 4.8]) alongX(add(cyl(0.064, 0.064, 0.02, 12), darkM, xx, 1.34, 1.22));
alongX(add(cyl(0.03, 0.03, 0.02, 8), sootM, 4.845, 1.34, 1.22));
rod([2.95, 1.41, 1.22], [3.8, 1.41, 1.22], 0.022, steelM);
add(box(0.05, 0.09, 0.05, 0.01), steelM, 3.8, 1.385, 1.22);

// ======================= SENSORS =======================
// GOES-451 ball under the chin
add(cyl(0.2, 0.22, 0.2, 18), steelM, 5.95, 0.82, 0);
add(new THREE.SphereGeometry(0.27, 20, 14), bodyM, 5.95, 0.56, 0).name = 'chin sensor ball';
add(new THREE.TorusGeometry(0.272, 0.015, 5, 28), steelM, 5.95, 0.56, 0);
alongX(add(cyl(0.11, 0.11, 0.04, 16), lensM, 6.2, 0.6, -0.04));
alongX(add(cyl(0.06, 0.06, 0.04, 12), lensM, 6.205, 0.5, 0.09));
alongX(add(cyl(0.045, 0.045, 0.04, 10), lensM, 6.2, 0.66, 0.12));
// roof-mounted sight ball over the cockpit
add(cyl(0.09, 0.12, 0.16, 14), steelM, 4.05, 3.18, 0);
add(new THREE.SphereGeometry(0.18, 18, 12), bodyM, 4.05, 3.38, 0).name = 'roof sight';
add(new THREE.TorusGeometry(0.182, 0.012, 5, 24), steelM, 4.05, 3.38, 0).rotation.y = PI/2;
alongX(add(cyl(0.075, 0.075, 0.03, 14), lensM, 4.22, 3.4, 0));
alongX(add(cyl(0.04, 0.04, 0.03, 10), lensM, 4.215, 3.32, 0.07));

if(STAGE < 3) return;

// ======================= CANOPY FRAMING =======================
for(const [x, w] of [[5.735,0.05],[5.2,0.06],[4.45,0.06],[3.75,0.05],[3.4,0.05]]) surf(CAN, x-w/2, x+w/2, 1, -2.1, 2.1, 44, 0.012, bodyM);
surf(CAN, 3.37, 5.78, 24, -0.03, 0.03, 1, 0.012, bodyM);                           // centre post / roof spine
surf(CAN, 3.37, 4.95, 14, -0.3, 0.3, 8, 0.01, bodyM);                              // solid roof panel
for(const sd of [-1, 1]){
  surf(CAN, 3.37, 5.2, 18, sd>0?0.92:-0.98, sd>0?0.98:-0.92, 1, 0.012, bodyM);     // roof edge (door hinge line)
  surf(CAN, 3.37, 5.78, 24, sd>0?1.86:-2.1, sd>0?2.1:-1.86, 3, 0.012, bodyM);      // sill
  for(const x of [3.7, 4.1, 4.8]) fastener(can, x, sd*0.95, steelM, box(0.08,0.03,0.04,0.008), 0.018); // door hinges
  const hp = F(CAN, 4.0, sd*1.75), hn = Nrm(CAN, 4.0, sd*1.75);
  const hh = add(box(0.14, 0.025, 0.03, 0.008), steelM, hp.x+hn.x*0.02, hp.y+hn.y*0.02, hp.z+hn.z*0.02); hh.quaternion.setFromUnitVectors(UP, hn); // door handle
}
rod([5.68, 2.37, -0.2], [5.55, 2.6, -0.05], 0.012, darkM);                         // wipers
rod([5.68, 2.37, 0.2], [5.55, 2.6, 0.35], 0.012, darkM);

// ======================= TEAM MARKINGS =======================
noRiv.push([fus, -4.3, -1.8, 1.0, 1.67], [fus, -4.3, -1.8, -1.67, -1.0]);
for(const sd of [-1, 1]) noRiv.push(sd > 0 ? [nacs[1], 0.2, 1.1, 0.4, 2.35] : [nacs[-1], 0.2, 1.1, -2.35, -0.4]);
for(let i=0;i<5;i++){ const x0 = -4.25 + i*0.47;                                  // segmented boom band
  surf(FUS, x0, x0+0.38, 4, 1.05, 1.62, 8, 0.008, team);
  surf(FUS, x0, x0+0.38, 4, -1.62, -1.05, 8, 0.008, team);
}
for(const sd of [-1, 1]){
  const h = nacs[sd];                                                               // engine housing bands
  surf(NAC, 0.25, 1.05, 6, sd>0?0.45:-2.3, sd>0?2.3:-0.45, 14, 0.008, team, h.g);
  // fin + rudder bands (both sides)
  extrude([[-5.48,2.72],[-6.14,2.72],[-6.14,2.96],[-5.66,2.96]], 0.016, team, sd*0.078, root, 0.004);
  extrude([[-6.18,2.72],[-6.6,2.72],[-6.6,2.96],[-6.18,2.96]], 0.016, team, sd*0.058, root, 0.004);
  // endplate bands, both faces
  for(const f of [-1, 1]) extrude([[-4.43,2.22],[-5.2,2.22],[-5.14,2.44],[-4.49,2.44]], 0.012, team, sd*1.48 + f*0.036, root, 0.003);
  add(box(0.18, 0.44, 0.34, 0.06), team, 1.3, 1.98, sd*3.62);                       // wingtip pod band
  add(box(0.3, 0.16, 0.012, 0.004), team, 5.3, 0.72, sd*0.338);                     // number plate on nose door
}

// ======================= PANEL SEAMS, ACCESS PANELS, FASTENERS =======================
for(const x of [5.9, 2.85, 2.2, 1.0, -0.3, -1.5, -2.6, -3.5, -4.4, -5.3, -6.1]){
  surf(FUS, x, x+0.022, 1, -PI, PI, 48, 0.003, seamM);
  rowA(fus, x+0.06, -PI, PI, 0.1);
}
for(const sd of [-1, 1]){
  surf(FUS, -6.2, 6.2, 90, sd>0?2.18:-2.2, sd>0?2.2:-2.18, 1, 0.003, seamM);
  surf(FUS, -6.3, 2.8, 60, sd>0?1.33:-1.35, sd>0?1.35:-1.33, 1, 0.003, seamM);
  for(const a of [2.25, 1.4, 1.78, 2.75, 2.5]) rowX(fus, -6.3, 6.15, sd*a, 0.12);
}
rowX(fus, -6.3, 6.15, PI, 0.12);
const panels = [[2.9,3.5,1.3,1.8],[5.95,6.2,1.2,1.85],[3.6,4.6,2.15,2.6],[-1.2,-0.45,1.45,2.0],[-2.85,-2.25,1.2,1.85],[-4.05,-3.6,1.25,1.8],[4.7,5.6,1.5,1.95],[-0.2,0.9,2.3,2.7]];
for(const sd of [-1, 1]) for(const [x0,x1,a0,a1] of panels){
  if(sd > 0 && x0 > 1 && x1 < 3.0 && a0 > 1.4) continue;
  surf(FUS, x0, x1, 6, sd>0?a0:-a1, sd>0?a1:-a0, 6, 0.006, panelM);
  for(const x of [x0+0.04, (x0+x1)/2, x1-0.04]) for(const a of [a0+0.03, a1-0.03]) fastener(fus, x, sd*a, rivM, rivG, 0.009);
}
// gun ammunition-bay door with fasteners
add(box(0.9, 0.22, 0.02, 0.005), panelM, 1.8, 1.4, 1.135);
for(let i=0;i<5;i++) for(const yy of [1.3, 1.5]) alongZ(add(rivG, rivM, 1.42+i*0.19, yy, 1.148));
// nacelle cowling seams and fasteners
for(const sd of [-1, 1]){
  const h = nacs[sd];
  for(const x of [1.85, 1.0, 0.05, -0.9]){ surf(NAC, x, x+0.02, 1, -PI, PI, 36, 0.003, seamM, h.g); rowA(h, x+0.05, -PI, PI, 0.08); }
  for(const a of [1.05, 2.3]) rowX(h, -1.2, 2.05, sd*a, 0.1);
  surf(NAC, -1.2, 2.1, 30, sd>0?2.0:-2.02, sd>0?2.02:-2.0, 1, 0.003, seamM, h.g);
  // cooling louvres on the outer cowling
  for(let i=0;i<10;i++){ const x = -0.65 + i*0.075, a = sd*1.45, p = F(NAC, x, a), n = Nrm(NAC, x, a);
    const m = add(box(0.03, 0.03, 0.22, 0.006), darkM, p.x+n.x*0.01, p.y+n.y*0.01, p.z+n.z*0.01, h.g); m.quaternion.setFromUnitVectors(UP, n); }
}
// spine: seams, fasteners, gearbox cooling grille
for(const x of [2.6, 0.55, -0.75]){ surf(SPN, x, x+0.02, 1, -PI, PI, 36, 0.003, seamM); rowA(spn, x+0.05, -1.6, 1.6, 0.09); }
for(const a of [0.55, -0.55, 1.15, -1.15]) rowX(spn, -1.9, 3.1, a, 0.12);
{ const top = x => F(SPN, x, 0).y;
  for(let i=0;i<11;i++){ const x = -0.55 + i*0.11; add(box(0.035, 0.04, 0.46, 0.008), darkM, x, top(x)+0.012, 0); }
  for(const zz of [-0.25, 0.25]) add(box(1.25, 0.04, 0.03, 0.008), steelM, 0.0, top(0.0)+0.008, zz);
  for(const x of [-0.64, 0.64]) add(box(0.03, 0.04, 0.53, 0.008), steelM, x, top(x)+0.01, 0);
  add(cyl(0.06, 0.06, 0.03, 12), metal, 2.5, top(2.5)+0.005, -0.3);                 // fuel filler
}
// wing fasteners and seams
for(const sd of [-1, 1]){
  for(const x of [1.05, 1.6, 2.25]) for(let z=1.0; z<=3.35; z+=0.12) add(rivG, rivM, x, WY1+0.004, sd*z);
  for(const z of [1.4, 2.4]) add(box(1.4, 0.006, 0.02, 0.002), seamM, 1.65, WY1+0.002, sd*z);
  add(box(1.45, 0.006, 0.02, 0.002), seamM, 1.65, WY1+0.002, sd*3.3);
}
// fin, rudder hinges, stabiliser fasteners
for(const sd of [-1, 1]){
  for(const y of [2.5, 3.1, 3.3]) for(let x=-6.1; x > -4.9 - (y-2.42)*0.8; x -= 0.12) alongZ(add(rivG, rivM, x, y, sd*0.074));
  for(let y=2.45; y<3.3; y+=0.12) alongZ(add(rivG, rivM, -6.1, y, sd*0.074));
  for(let z=0.3; z<1.4; z+=0.11) for(const x of [-4.6, -5.0]) add(rivG, rivM, x, 2.274, sd*z);
  for(const z of [0.5, 0.95, 1.3]) add(box(0.06, 0.05, 0.05, 0.01), steelM, -5.2, 2.22, sd*z);  // elevator hinges
}
for(const y of [2.6, 2.95, 3.25]) add(box(0.06, 0.06, 0.14, 0.01), steelM, -6.16, y, 0);   // rudder hinges

// ======================= ANTENNAS, LIGHTS, SMALL FITTINGS =======================
function bladeAnt(x, y, z, h, flip=1, rx=0){
  const g = group(x, y, z); g.rotation.x = rx;
  add(box(0.22, 0.02, 0.08, 0.005), steelM, 0, 0, 0, g);
  extrude([[0.08,0],[-0.08,0],[-0.14,flip*h],[-0.06,flip*h]], 0.025, darkM, 0, g, 0.006);
}
const topY = x => F(FUS, x, 0).y, botY = x => F(FUS, x, PI).y;
bladeAnt(-3.0, topY(-3.0)+0.005, 0, 0.32);
bladeAnt(-4.0, topY(-4.0)+0.005, 0, 0.26);
bladeAnt(3.4, botY(3.4)-0.005, 0, 0.26, -1);
bladeAnt(-0.6, botY(-0.6)-0.005, 0, 0.3, -1);
bladeAnt(-2.3, botY(-2.3)-0.005, 0, 0.22, -1);
add(cyl(0.04, 0.05, 0.05, 8), steelM, -2.55, topY(-2.55)+0.02, 0);                 // whip antenna
rod([-2.55, topY(-2.55)+0.03, 0], [-2.95, topY(-2.55)+0.75, 0], 0.01, darkM);
add(cyl(0.06, 0.07, 0.04, 12), steelM, -1.45, F(SPN,-1.45,0).y+0.01, 0);           // anti-collision beacons
add(new THREE.SphereGeometry(0.055, 10, 8, 0, PI*2, 0, PI/2), redL, -1.45, F(SPN,-1.45,0).y+0.03, 0);
add(cyl(0.07, 0.06, 0.04, 12), steelM, 2.6, botY(2.6)-0.01, 0);
add(new THREE.SphereGeometry(0.055, 10, 8, 0, PI*2, PI/2, PI/2), redL, 2.6, botY(2.6)-0.03, 0);
add(new THREE.SphereGeometry(0.035, 8, 6), lampM, -6.62, 3.06, 0);                 // tail light
add(box(0.12, 0.05, 0.06, 0.01), steelM, -6.06, 3.45, 0);
add(new THREE.SphereGeometry(0.03, 8, 6), redL, -6.06, 3.49, 0);
for(const sd of [-1, 1]){
  // landing / search lights under the nose
  add(cyl(0.09, 0.08, 0.08, 14), steelM, 4.6, botY(4.6)-0.02, sd*0.42);
  add(cyl(0.07, 0.07, 0.02, 14), lampM, 4.6, botY(4.6)-0.065, sd*0.42);
  // pitot booms
  rod([5.95, 1.98, sd*0.66], [6.1, 2.0, sd*0.8], 0.03, steelM);
  alongX(add(cyl(0.018, 0.018, 0.8, 8), metal, 6.5, 2.0, sd*0.8));
  alongX(add(cyl(0.006, 0.018, 0.12, 8), metal, 6.96, 2.0, sd*0.8)).rotation.z = -PI/2;
  // missile approach warning sensors (nose sides and tail)
  for(const [x, a] of [[6.05, 1.35], [6.05, 1.95], [-5.9, 1.45]]){
    const p = F(FUS, x, sd*a), n = Nrm(FUS, x, sd*a);
    const b = add(cyl(0.07, 0.08, 0.04, 12), steelM, p.x+n.x*0.01, p.y+n.y*0.01, p.z+n.z*0.01); b.quaternion.setFromUnitVectors(UP, n);
    const l = add(new THREE.SphereGeometry(0.055, 10, 8, 0, PI*2, 0, PI/2), lensM, p.x+n.x*0.03, p.y+n.y*0.03, p.z+n.z*0.03); l.quaternion.setFromUnitVectors(UP, n);
  }
  // boarding steps and handholds below the cockpit doors
  for(const [x, y] of [[4.0, 1.02], [4.75, 1.02]]){
    const z = F(FUS, x, sd*2.45).z;
    add(box(0.26, 0.035, 0.12, 0.01), steelM, x, y, z + sd*0.03);
    add(box(0.04, 0.1, 0.05, 0.01), steelM, x, y+0.05, z);
  }
  for(const x of [3.55, 5.1]){ const p = F(FUS, x, sd*1.5), n = Nrm(FUS, x, sd*1.5);
    const t = add(new THREE.TorusGeometry(0.07, 0.012, 5, 12, PI), metal, p.x - n.x*0.01, p.y - n.y*0.01, p.z - n.z*0.01); t.rotation.x = sd*PI/2; }  // grab handles stand off the skin
  // static dischargers
  for(const yy of [3.38, 3.2]) rod([-6.5, yy, sd*0.03], [-6.72, yy, sd*0.03], 0.006, darkM);
  rod([-5.2, 2.6, sd*1.48], [-5.4, 2.6, sd*1.48], 0.006, darkM);
  rod([0.82, 2.12, sd*3.62], [0.62, 2.12, sd*3.62], 0.006, darkM);
  // static ports / vents
  for(const [x, a] of [[5.4, 1.75], [2.4, 1.0], [-0.9, 2.0], [-1.9, 1.85]]) fastener(fus, x, sd*a, sootM, cyl(0.035, 0.035, 0.012, 10), 0.005);
}
// wing root fairings
for(const sd of [-1, 1]) add(box(1.7, 0.06, 0.12, 0.02), bodyM, 1.65, WY0+0.02, sd*0.9);

}});
