// Sikorsky UH-60M Black Hawk — utility transport helicopter (United States Army)
// Built from scratch: lofted fuselage, roof engines with HIRSS, 4-blade main rotor, canted tail rotor,
// stabilator, wheeled gear, ESSS stub wings with external tanks, door guns.
registerVehicle({ id:'uh60m', name:'UH-60M Black Hawk', nation:'United States', role:'Utility transport helicopter', build(K){
const {THREE, add, box, cyl, extrude, group, paint, M, mats, root} = K;
const team = mats.team;
const PI = Math.PI, V3 = THREE.Vector3;
const SM = {flatShading:false};
// ---------- materials (US Army green 383) ----------
const body  = paint(0x434a37, SM);
const bodyD = paint(0x393f2f, SM);
const bodyL = paint(0x4d5541, SM);
const walk  = M(0x252825, SM);
const steel = mats.steel, dark = mats.dark, rub = mats.rubber;
const metal = M(0x5c605e, {roughness:0.5, metalness:0.3, flatShading:false});
const glass = M(0x1a3442, {roughness:0.2, metalness:0.15, flatShading:false});
const bladeM = paint(0x2b2d2c, SM);
const tipM  = M(0xb8a65a, {roughness:0.6});
const lamp = mats.lamp, red = mats.red;
const green = M(0x2f9a4a, {roughness:0.5});
const soot = M(0x1a1a18, SM);

// ---------- lofted surface helpers ----------
// station: {x, yb, yt, w, nt, nb, th}; cross-section = superellipse (top exponent nt, bottom nb), th = top tumblehome
function mkI(st){
  st = st.slice().sort((a,b)=>a.x-b.x);
  const keys = Object.keys(st[0]).filter(k=>k!=='x'), n = st.length;
  return x => {
    if(x <= st[0].x) return Object.assign({}, st[0], {x});
    if(x >= st[n-1].x) return Object.assign({}, st[n-1], {x});
    let i = 0; while(i < n-2 && x > st[i+1].x) i++;
    const t = (x - st[i].x)/(st[i+1].x - st[i].x), o = {x};
    for(const k of keys){
      const p0 = st[Math.max(0,i-1)][k], p1 = st[i][k], p2 = st[i+1][k], p3 = st[Math.min(n-1,i+2)][k];
      const v = 0.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t*t*t);
      o[k] = Math.min(Math.max(v, Math.min(p1,p2)), Math.max(p1,p2));
    }
    return o;
  };
}
const pw = (v, e) => Math.sign(v)*Math.pow(Math.abs(v), e);
function rawS(s, th){
  const c = Math.cos(th), sn = Math.sin(th), n = sn >= 0 ? s.nt : s.nb;
  const a = s.w/2*(1 - (s.th||0)*Math.max(0, sn)), b = (s.yt - s.yb)/2, cy = (s.yt + s.yb)/2;
  return new V3(s.x, cy + b*pw(sn, 2/n), a*pw(c, 2/n));
}
function SN(I, x, th){
  const e = 2e-3;
  const dx = rawS(I(x+e), th).sub(rawS(I(x-e), th));
  const dt = rawS(I(x), th+e).sub(rawS(I(x), th-e));
  const n = new V3().crossVectors(dx, dt);
  if(n.lengthSq() < 1e-12) n.set(0, Math.sin(th), Math.cos(th));
  n.normalize();
  const s = I(x), p = rawS(s, th);
  if(n.y*(p.y - (s.yt+s.yb)/2) + n.z*p.z < 0) n.negate();
  return n;
}
function S(I, x, th, off=0){ const p = rawS(I(x), th); return off ? p.addScaledVector(SN(I,x,th), off) : p; }
// generic surface patch: fn(u,v) -> [x, theta]
function surf(I, fn, nu, nv, off, mat, parent=root){
  const pos = [], uv = [], idx = [];
  for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){
    const [x, th] = fn(i/nu, j/nv), p = S(I, x, th, off);
    pos.push(p.x, p.y, p.z); uv.push(p.x*0.5, p.y*0.5 + p.z*0.5);
  }
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a = i*(nv+1)+j, b = a+1, c = a+nv+1, d = c+1; idx.push(a,c,b, b,c,d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mi = Math.floor(nu/2), mj = Math.floor(nv/2), [mx, mt] = fn(mi/nu, mj/nv), nn = SN(I, mx, mt), k = mi*(nv+1)+mj;
  const gn = g.attributes.normal;
  if(gn.getX(k)*nn.x + gn.getY(k)*nn.y + gn.getZ(k)*nn.z < 0){
    for(let q=0;q<idx.length;q+=3){ const t = idx[q+1]; idx[q+1] = idx[q+2]; idx[q+2] = t; }
    g.setIndex(idx); g.computeVertexNormals();
  }
  return add(g, mat, 0, 0, 0, parent);
}
function cap(I, x, dir, mat, nv=40, parent=root){
  const s = I(x), c = new V3(x, (s.yt+s.yb)/2, 0), pos = [];
  for(let j=0;j<nv;j++){
    const a = rawS(s, -PI/2 + 2*PI*j/nv), b = rawS(s, -PI/2 + 2*PI*(j+1)/nv);
    if(dir > 0) pos.push(c.x,c.y,c.z, a.x,a.y,a.z, b.x,b.y,b.z); else pos.push(c.x,c.y,c.z, b.x,b.y,b.z, a.x,a.y,a.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal; if(n.getX(0)*dir < 0){ for(let q=0;q<pos.length;q+=9){ for(let k=0;k<3;k++){ const t = pos[q+3+k]; pos[q+3+k] = pos[q+6+k]; pos[q+6+k] = t; } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
  return add(g, mat, 0, 0, 0, parent);
}
function loft(I, x0, x1, nu, nv, mat, parent=root, caps=[true,true]){
  const m = surf(I, (u,v) => [x0 + (x1-x0)*u, -PI/2 + 2*PI*v], nu, nv, 0, mat, parent);
  if(caps[0]) cap(I, x0, -1, mat, nv, parent);
  if(caps[1]) cap(I, x1, 1, mat, nv, parent);
  return m;
}
function thetaAt(I, x, y, side){
  const s = I(x), cy = (s.yt+s.yb)/2, b = (s.yt-s.yb)/2;
  const v = Math.max(-0.999, Math.min(0.999, (y-cy)/b)), n = v >= 0 ? s.nt : s.nb;
  const t = Math.asin(pw(v, n/2));
  return side > 0 ? t : PI - t;
}
// side patch in (x,y) on one side
const sideP = (I, xa, xb, ya, yb, side, off, mat, nu=6, nv=4, parent=root) =>
  surf(I, (u,v) => { const x = xa+(xb-xa)*u, y = ya+(yb-ya)*v; return [x, thetaAt(I, x, y, side)]; }, nu, nv, off, mat, parent);
// (x,theta) patch
const thP = (I, xa, xb, ta, tb, off, mat, nu=6, nv=6, parent=root) => surf(I, (u,v) => [xa+(xb-xa)*u, ta+(tb-ta)*v], nu, nv, off, mat, parent);
// orient a mesh on the surface: local Z = outward normal, local Y = up along the surface (or X on near-horizontal faces)
function basisAt(n){
  const z = n.clone().normalize(), x = new V3(), y = new V3();
  if(Math.abs(z.y) < 0.85){ y.set(0,1,0).addScaledVector(z, -z.y).normalize(); x.crossVectors(y, z); }
  else { x.set(1,0,0).addScaledVector(z, -z.x).normalize(); y.crossVectors(z, x); }
  return new THREE.Matrix4().makeBasis(x, y, z);
}
function stick(mesh, I, x, th, off=0, spin=0){
  const p = S(I, x, th, off), n = SN(I, x, th);
  mesh.position.copy(p); mesh.quaternion.setFromRotationMatrix(basisAt(n));
  if(spin) mesh.rotateZ(spin);
  return mesh;
}
const on = (geo, mat, I, x, th, off=0, spin=0, parent=root) => stick(add(geo, mat, 0,0,0, parent), I, x, th, off, spin);
const onSide = (geo, mat, I, x, y, side, off=0, spin=0, parent=root) => on(geo, mat, I, x, thetaAt(I, x, y, side), off, spin, parent);
// cylinder between two points
function rod(a, b, r, mat, seg=8, parent=root, r2){
  const d = new V3().subVectors(b, a), L = d.length();
  const m = add(cyl(r, r2===undefined ? r : r2, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
  m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
  return m;
}
const v3 = (x,y,z) => new V3(x,y,z);

// =====================================================================
// FUSELAGE
// =====================================================================
const F = mkI([
  {x:-7.05, yb:1.86, yt:2.15, w:0.46, nt:2.4, nb:2.4, th:0},
  {x:-6.3,  yb:1.81, yt:2.17, w:0.52, nt:2.5, nb:2.5, th:0},
  {x:-5.3,  yb:1.70, yt:2.21, w:0.62, nt:2.6, nb:2.6, th:0},
  {x:-4.3,  yb:1.53, yt:2.26, w:0.78, nt:2.7, nb:2.8, th:0.02},
  {x:-3.3,  yb:1.26, yt:2.31, w:1.04, nt:3.0, nb:3.0, th:0.04},
  {x:-2.5,  yb:0.96, yt:2.35, w:1.48, nt:3.2, nb:3.4, th:0.06},
  {x:-1.8,  yb:0.66, yt:2.38, w:1.96, nt:3.5, nb:4.4, th:0.07},
  {x:-1.15, yb:0.50, yt:2.40, w:2.20, nt:3.6, nb:5.0, th:0.07},
  {x:0.0,   yb:0.47, yt:2.40, w:2.24, nt:3.6, nb:5.5, th:0.07},
  {x:3.0,   yb:0.47, yt:2.40, w:2.24, nt:3.6, nb:5.5, th:0.07},
  {x:4.4,   yb:0.48, yt:2.38, w:2.22, nt:3.4, nb:5.0, th:0.07},
  {x:5.2,   yb:0.50, yt:2.33, w:2.18, nt:3.0, nb:4.5, th:0.09},
  {x:5.8,   yb:0.52, yt:2.17, w:2.12, nt:2.6, nb:4.0, th:0.13},
  {x:6.3,   yb:0.56, yt:1.93, w:2.02, nt:2.3, nb:3.5, th:0.15},
  {x:6.8,   yb:0.62, yt:1.70, w:1.84, nt:2.2, nb:3.0, th:0.10},
  {x:7.2,   yb:0.72, yt:1.56, w:1.50, nt:2.1, nb:2.6, th:0.05},
  {x:7.45,  yb:0.84, yt:1.46, w:1.06, nt:2.0, nb:2.2, th:0},
  {x:7.58,  yb:0.98, yt:1.37, w:0.56, nt:2.0, nb:2.0, th:0},
  {x:7.65,  yb:1.12, yt:1.26, w:0.12, nt:2.0, nb:2.0, th:0},
]);
loft(F, -7.05, 7.65, 124, 56, body);
// ---------- extra geometry helpers ----------
function smooth(g, crease=0.7){
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, cnt = p.count, fn = new Array(cnt), map = new Map();
  const a = new V3(), b = new V3(), c = new V3();
  for(let i=0;i<cnt;i+=3){
    a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,i+1); c.fromBufferAttribute(p,i+2);
    const n = new V3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    fn[i] = fn[i+1] = fn[i+2] = n;
  }
  const key = i => Math.round(p.getX(i)*2000)+','+Math.round(p.getY(i)*2000)+','+Math.round(p.getZ(i)*2000);
  for(let i=0;i<cnt;i++){ const k = key(i); if(!map.has(k)) map.set(k, []); map.get(k).push(i); }
  const out = new Float32Array(cnt*3), ct = Math.cos(crease);
  for(let i=0;i<cnt;i++){
    const ni = fn[i].clone().normalize(), acc = new V3();
    for(const j of map.get(key(i))){ const nj = fn[j].clone().normalize(); if(nj.dot(ni) > ct) acc.add(fn[j]); }
    if(acc.lengthSq() < 1e-20) acc.copy(ni); acc.normalize();
    out[i*3] = acc.x; out[i*3+1] = acc.y; out[i*3+2] = acc.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
// airfoil outline in (x,y): leading edge at xLE, chord running toward -x
function foilPts(c, t, xLE, y0=0, n=9){
  const top = [], bot = [];
  for(let i=0;i<=n;i++){
    const s = (1 - Math.cos(i/n*PI))/2;
    const h = Math.max(5*t*c*(0.2969*Math.sqrt(s) - 0.126*s - 0.3516*s*s + 0.2843*s*s*s - 0.1015*s*s*s*s), i ? 0.003 : 0);
    top.push([xLE - s*c, y0 + h]); bot.push([xLE - s*c, y0 - h]);
  }
  return top.concat(bot.reverse().slice(0, -1));
}
// airfoil solid extruded across Z (wings, stabilator), smooth-shaded
function foilZ(c, t, xLE, y0, span, mat, z=0, parent=root){
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(foilPts(c, t, xLE, y0).map(q => new THREE.Vector2(q[0], q[1]))), {depth:span, bevelEnabled:false});
  g.translate(0, 0, -span/2);
  return add(smooth(g, 0.8), mat, 0, 0, z, parent);
}
// rotor blade segment: span along +X (0..L), chord along Z (LE at -c/4, TE at +3c/4), thickness Y
function bladeGeo(c, t, L, sweep=0, taper=0){
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(foilPts(c, t, c*0.25, 0, 8).map(q => new THREE.Vector2(q[0], q[1]))), {depth:L, bevelEnabled:false});
  g.rotateY(PI/2);
  if(sweep || taper){
    const p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const f = p.getX(i)/L; p.setZ(i, p.getZ(i)*(1 - taper*f) + p.getX(i)*Math.tan(sweep)); p.setY(i, p.getY(i)*(1 - taper*f*0.7)); }
  }
  return smooth(g, 0.8);
}
// flat (x,y) profile extruded across Z with smooth shading option
function prof(pts, depth, mat, z=0, parent=root, bev=0.03){ return extrude(pts, depth, mat, z, parent, bev); }
function lathe(pts, seg, mat, parent=root){ return add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg), mat, 0, 0, 0, parent); }

// =====================================================================
// UPPER DECK: transmission "doghouse", engine nacelles, HIRSS exhausts
// =====================================================================
const D = mkI([
  {x:-3.75, yb:2.14, yt:2.29, w:0.30, nt:2.5, nb:6, th:0},
  {x:-2.9,  yb:2.17, yt:2.55, w:0.72, nt:2.8, nb:6, th:0.08},
  {x:-1.9,  yb:2.20, yt:2.86, w:1.04, nt:3.0, nb:6, th:0.10},
  {x:-0.8,  yb:2.22, yt:3.00, w:1.14, nt:3.2, nb:6, th:0.10},
  {x:1.6,   yb:2.22, yt:3.06, w:1.14, nt:3.2, nb:6, th:0.10},
  {x:3.3,   yb:2.22, yt:3.02, w:1.10, nt:3.2, nb:6, th:0.10},
  {x:4.1,   yb:2.22, yt:2.80, w:0.96, nt:3.0, nb:6, th:0.10},
  {x:4.7,   yb:2.22, yt:2.47, w:0.66, nt:2.6, nb:6, th:0.05},
  {x:4.98,  yb:2.22, yt:2.31, w:0.30, nt:2.2, nb:6, th:0},
]);
loft(D, -3.75, 4.98, 70, 40, body);
const NZ = 0.74;
const N = mkI([
  {x:-1.38, yb:2.38, yt:2.84, w:0.42, nt:2.2, nb:3.0, th:0},
  {x:-1.0,  yb:2.12, yt:2.96, w:0.62, nt:2.2, nb:3.0, th:0},
  {x:0.0,   yb:2.05, yt:3.00, w:0.70, nt:2.2, nb:3.0, th:0},
  {x:1.35,  yb:2.06, yt:3.00, w:0.70, nt:2.2, nb:3.0, th:0},
  {x:1.9,   yb:2.22, yt:2.97, w:0.64, nt:2.2, nb:2.6, th:0},
  {x:2.12,  yb:2.35, yt:2.93, w:0.58, nt:2.0, nb:2.0, th:0},
]);
const nac = [], hirss = [];
[1,-1].forEach(sd => {
  const g = group(0, 0, sd*NZ, root); nac.push(g);
  surf(N, (u,v) => [-1.38 + 3.5*u, -PI/2 + 2*PI*v], 44, 36, 0, body, g);
  cap(N, -1.38, -1, body, 36, g);
  cap(N, 2.12, 1, dark, 36, g);                                    // intake throat
  const lip = add(new THREE.TorusGeometry(0.285, 0.035, 8, 28), metal, 2.12, 2.64, 0, g); lip.rotation.y = PI/2;
  const spin = add(new THREE.ConeGeometry(0.11, 0.2, 14), steel, 2.14, 2.64, 0, g); spin.rotation.z = -PI/2;
  // FOD screen: rings and spokes across the inlet
  [0.12, 0.2].forEach(r => { const t = add(new THREE.TorusGeometry(r, 0.008, 4, 22), steel, 2.13, 2.64, 0, g); t.rotation.y = PI/2; });
  for(let k=0;k<6;k++){ const sp = add(box(0.012, 0.5, 0.012, 0), steel, 2.13, 2.64, 0, g); sp.rotation.x = k*PI/6; }
  // HIRSS suppressor: boxy duct angled outboard behind the engine
  const h = group(-1.05, 0, sd*NZ, root); h.rotation.y = sd*0.24; hirss.push(h);
  const H = mkI([
    {x:-1.9, yb:2.50, yt:2.86, w:0.40, nt:7, nb:7, th:0},
    {x:-0.6, yb:2.42, yt:2.90, w:0.46, nt:7, nb:7, th:0},
    {x:0.05, yb:2.36, yt:2.92, w:0.50, nt:6, nb:6, th:0},
  ]);
  surf(H, (u,v) => [-1.9 + 1.95*u, -PI/2 + 2*PI*v], 10, 32, 0, bodyD, h);
  cap(H, -1.9, -1, soot, 32, h);
  // exit lip frame
  [[0, 0.18, 0.44, 0.04],[0, -0.18, 0.44, 0.04],[0, 0, 0.04, 0.40]].forEach(([dz, dy, w, hh], i) => {
    if(i < 2) add(box(0.05, 0.035, 0.40, 0.01), metal, -1.92, 2.68 + dy, 0, h);
  });
  [-0.2, 0.2].forEach(dz => add(box(0.05, 0.36, 0.035, 0.01), metal, -1.92, 2.68, dz, h));
});

// =====================================================================
// TAIL: pylon, canted fin, stabilator
// =====================================================================
prof([[-5.55,2.06],[-6.3,2.5],[-6.6,2.86],[-7.74,2.86],[-7.78,2.25],[-7.6,1.84],[-6.9,1.82],[-6.2,1.88]], 0.42, body, 0, root, 0.08);
const FIN = group(0, 2.66, 0, root); FIN.rotation.x = -0.35;      // canted 20 deg so the tail rotor gives lift
prof([[-6.5,-0.1],[-7.16,1.45],[-7.62,1.47],[-7.8,1.25],[-7.76,-0.1]], 0.32, body, 0, FIN, 0.07);
// tail rotor gearbox fairing on the right face of the fin top
const TG = add(cyl(0.2, 0.24, 0.2, 16), bodyD, -7.42, 0.94, 0.2, FIN); TG.rotation.x = PI/2;
const TG2 = add(new THREE.SphereGeometry(0.2, 14, 10), bodyD, -7.42, 0.94, 0.3, FIN); TG2.scale.set(1, 1, 0.6);
// stabilator: big all-moving tailplane through the lower pylon, parked trailing edge down
const STB = group(-6.95, 2.02, 0, root); STB.rotation.z = -0.22;
foilZ(1.08, 0.12, 0.27, 0, 4.38, body, 0, STB);
[1,-1].forEach(sd => { const ep = add(box(0.9, 0.12, 0.03, 0.01), bodyD, -0.25, 0, sd*2.2, STB); });

// =====================================================================
// MAIN ROTOR: mast, swashplate, hub, bifilar, four wide-chord swept-tip blades
// =====================================================================
const MX = 2.35, HY = 3.80;
add(cyl(0.34, 0.4, 0.14, 20), bodyD, MX, 3.08, 0);                  // mast base fairing
add(cyl(0.12, 0.13, 1.05, 16), metal, MX, 3.5, 0);                   // mast
add(cyl(0.29, 0.29, 0.06, 20), steel, MX, 3.30, 0);                  // stationary swashplate
add(cyl(0.32, 0.32, 0.05, 20), metal, MX, 3.37, 0);                  // rotating swashplate
[0, 2.1, 4.2].forEach(a => rod(v3(MX + 0.3*Math.cos(a), 3.06, 0.3*Math.sin(a)), v3(MX + 0.27*Math.cos(a), 3.3, 0.27*Math.sin(a)), 0.035, steel, 8)); // servos
const hub = group(MX, HY, 0, root);
add(cyl(0.36, 0.36, 0.17, 8), metal, 0, 0, 0, hub);
add(cyl(0.2, 0.26, 0.1, 12), steel, 0, -0.12, 0, hub);
add(cyl(0.11, 0.11, 0.25, 12), metal, 0, 0.2, 0, hub);              // bifilar post
const bif = group(0, 0.33, 0, hub);
add(cyl(0.14, 0.14, 0.06, 12), metal, 0, 0, 0, bif);
for(let k=0;k<4;k++){
  const a = k*PI/2, arm = add(box(0.62, 0.05, 0.08, 0.01), metal, 0.31*Math.cos(a), 0, -0.31*Math.sin(a), bif); arm.rotation.y = a;
  const w = add(cyl(0.085, 0.085, 0.14, 12), steel, 0.6*Math.cos(a), -0.02, -0.6*Math.sin(a), bif);
}
const BL = 8.18, BC = 0.53;
for(let k=0;k<4;k++){
  const phi = PI/4 + k*PI/2;
  const bg = group(MX, HY, 0, root); bg.rotation.y = phi;
  add(box(0.42, 0.13, 0.2, 0.02), metal, 0.48, 0, 0, bg);                         // hub arm / yoke
  const eb = add(cyl(0.12, 0.12, 0.16, 12), dark, 0.62, 0, 0, bg); eb.rotation.z = PI/2; // elastomeric bearing
  add(box(0.5, 0.11, 0.16, 0.02), metal, 0.92, 0, 0, bg);                         // spindle
  const ph = add(box(0.1, 0.05, 0.26, 0.01), steel, 0.78, -0.02, -0.18, bg);      // pitch horn (leading side)
  rod(v3(0.8, -0.03, -0.29), v3(0.32*Math.SQRT1_2, 3.395 - HY, -0.32*Math.SQRT1_2), 0.022, steel, 6, bg); // pitch link
  const dmp = rod(v3(0.3, 0.06, 0.2), v3(1.05, 0.06, 0.16), 0.045, steel, 10, bg); // lead-lag damper
  const dg = group(0, 0, 0, bg); dg.rotation.z = -0.022;                         // static droop
  add(box(0.48, 0.12, 0.42, 0.03), bodyD, 1.2, 0, 0.06, dg);                       // blade cuff
  [-0.1, 0.18].forEach(z => { const b = add(cyl(0.035, 0.035, 0.16, 8), steel, 1.1, 0, z, dg); });
  const n = 11, r0 = 1.0, L = 0.6;
  for(let i=0;i<n;i++){
    const r = r0 + i*L, f = (r + L/2)/BL, pitch = 0.12 - 0.2*f;
    const sg = add(bladeGeo(BC, 0.095, L + 0.02), bladeM, r, 0, 0, dg); sg.rotation.x = pitch;
    const zl = -BC*0.25 - 0.005, ab = add(box(L + 0.02, 0.03, 0.03, 0), steel, r + L/2 + 0.01, -zl*Math.sin(pitch), zl*Math.cos(pitch), dg); ab.rotation.x = pitch;  // abrasion strip
  }
  const rt = r0 + n*L, Lt = BL - rt, pt = 0.12 - 0.2;
  const tip = add(bladeGeo(BC, 0.095, Lt, 0.35, 0.45), bladeM, rt, 0, 0, dg); tip.rotation.x = pt;
  const tc = add(box(0.16, 0.035, 0.26, 0.005), tipM, BL - 0.05, 0, 0.21, dg); tc.rotation.y = -0.35;  // tip cap
  [rt - 1.1, rt - 0.45].forEach(r => { const p = 0.12 - 0.2*(r/BL), zt = BC*0.75 + 0.03; add(box(0.3, 0.012, 0.08, 0), metal, r, -zt*Math.sin(p), zt*Math.cos(p), dg).rotation.x = p; }); // trim tabs
}

// =====================================================================
// TAIL ROTOR: four blades on the right side of the canted fin
// =====================================================================
const TR = group(-7.42, 0.94, 0.42, FIN);
add(cyl(0.13, 0.15, 0.16, 12), metal, 0, 0, 0, TR).rotation.x = PI/2;
add(cyl(0.06, 0.09, 0.12, 10), steel, 0, 0, 0.13, TR).rotation.x = PI/2;
for(let k=0;k<4;k++){
  const ps = PI/4 + k*PI/2 + (k%2 ? 0.08 : 0);
  const tb = group(0, 0, (k%2 ? 0.05 : -0.05), TR); tb.rotation.z = ps;
  add(box(0.3, 0.07, 0.14, 0.01), metal, 0.2, 0, 0, tb);
  [0, 1, 2].forEach(i => { const s = add(bladeGeo(0.25, 0.1, 0.48), bladeM, 0.3 + i*0.46, 0, 0, tb); s.rotation.x = PI/2 + 0.1 - i*0.04; });
  const tt = add(box(0.12, 0.25, 0.03, 0.005), tipM, 1.62, 0.0, 0, tb);
}

// =====================================================================
// LANDING GEAR
// =====================================================================
const WR = 0.36, WX = 3.72, WZ = 1.36;
function wheel(x, y, z, r, wdt, parent=root, treads=20){
  const g = group(x, y, z, parent);
  const t = add(new THREE.TorusGeometry(r - wdt*0.42, wdt*0.44, 10, 26), rub, 0, 0, 0, g);
  const c = add(cyl(r - wdt*0.3, r - wdt*0.3, wdt*0.9, 24), rub, 0, 0, 0, g); c.rotation.x = PI/2;
  const hb = add(cyl(r*0.52, r*0.52, wdt + 0.02, 16), metal, 0, 0, 0, g); hb.rotation.x = PI/2;
  const hc = add(cyl(r*0.22, r*0.26, wdt + 0.06, 10), steel, 0, 0, 0, g); hc.rotation.x = PI/2;
  for(let i=0;i<treads;i++){ const a = i/treads*2*PI, tr = add(box(0.05, 0.03, wdt*0.8, 0), rub, Math.cos(a)*(r - 0.008), Math.sin(a)*(r - 0.008), 0, g); tr.rotation.z = a + PI/2; }
  return g;
}
[1,-1].forEach(sd => {
  wheel(WX, WR, sd*WZ, WR, 0.25);
  rod(v3(WX, WR, sd*(WZ - 0.12)), v3(WX, WR, sd*0.98), 0.055, steel, 10);               // axle
  rod(v3(WX, WR, sd*1.02), v3(4.62, 0.56, sd*0.86), 0.07, steel, 10);                   // drag beam
  add(box(0.24, 0.14, 0.2, 0.02), bodyD, 4.64, 0.55, sd*0.82);                          // drag beam pivot fitting
  rod(v3(WX + 0.02, 0.42, sd*1.06), v3(WX + 0.05, 0.85, sd*1.1), 0.05, metal, 10);       // piston
  rod(v3(WX + 0.05, 0.8, sd*1.1), v3(WX + 0.09, 1.42, sd*1.13), 0.075, bodyD, 12);      // shock strut cylinder
  onSide(box(0.42, 0.42, 0.16, 0.05), bodyD, F, WX + 0.09, 1.5, sd, 0.02);              // upper strut fairing
});
// tail wheel under the tail cone
const TX = -5.15;
wheel(TX - 0.22, 0.25, 0, 0.25, 0.17, root, 14);
[1,-1].forEach(sd => rod(v3(TX - 0.22, 0.25, sd*0.13), v3(TX, 0.62, sd*0.11), 0.03, steel, 8)); // fork arms
rod(v3(TX - 0.22, 0.25, -0.14), v3(TX - 0.22, 0.25, 0.14), 0.03, steel, 8);
add(box(0.12, 0.08, 0.3, 0.01), steel, TX, 0.64, 0);
rod(v3(TX, 0.64, 0), v3(TX + 0.05, 1.1, 0), 0.04, metal, 10);
rod(v3(TX + 0.05, 1.05, 0), v3(TX + 0.1, 1.7, 0), 0.065, bodyD, 12);
rod(v3(TX + 0.05, 1.0, 0), v3(TX + 0.75, 1.58, 0), 0.035, steel, 8);                   // drag brace
add(box(0.3, 0.1, 0.22, 0.02), bodyD, TX + 0.1, 1.7, 0);
add(box(0.2, 0.1, 0.16, 0.02), bodyD, TX + 0.75, 1.6, 0);

// =====================================================================
// ESSS stub wings with 230-gal external tanks
// =====================================================================
[1,-1].forEach(sd => {
  const W = group(0.95, 2.2, sd*0.9, root); W.rotation.x = sd*0.17;
  foilZ(1.12, 0.15, 0.56, 0, 2.15, bodyD, sd*1.07, W);
  [0.8, 1.6].forEach((zz, i) => {
    add(box(0.85, 0.28, 0.12, 0.03), bodyD, -0.02, -0.2, sd*(zz + 0.1), W);             // pylon
    if(i === 0){
      const tk = group(0.1, -0.68, sd*(zz + 0.1), W);
      lathe([[0,-1.7],[0.12,-1.6],[0.24,-1.35],[0.3,-1.0],[0.31,-0.6],[0.31,0.7],[0.29,1.1],[0.2,1.45],[0.08,1.65],[0,1.72]], 18, bodyL, tk).rotation.z = -PI/2;
      [-0.25, 0.25].forEach(dx => add(box(0.06, 0.2, 0.06, 0.01), steel, dx, 0.32, 0, tk)); // sway braces
    } else {
      add(box(0.6, 0.12, 0.14, 0.02), steel, -0.02, -0.38, sd*(zz + 0.1), W);            // empty bomb rack
    }
  });
  rod(v3(0.95, 2.2 - 0.06 - Math.sin(0.17)*(1.07+0.85), sd*(0.9 + Math.cos(0.17)*(1.07+0.85))), v3(0.9, 0.95, sd*1.1), 0.05, steel, 10); // support strut
});
// =====================================================================
// DETAIL PASS
// =====================================================================
const seamM = M(0x2c3124, SM), frameM = M(0x2a2e26, SM), formL = M(0xa8d6a0, {roughness:0.5});
const rivG = cyl(0.014, 0.016, 0.012, 6).rotateX(PI/2);
const riv = (I, x, th, parent=root, mat=metal) => on(rivG, mat, I, x, th, 0.002, 0, parent);
// windows: frame patch under a glass patch
function winS(I, xa, xb, ya, yb, side, fw=0.05){
  sideP(I, xa - fw, xb + fw, ya - fw, yb + fw, side, 0.006, frameM, 6, 4);
  sideP(I, xa, xb, ya, yb, side, 0.014, glass, 8, 6);
}
function winT(I, xa, xb, ta, tb, fw=0.05, ft=0.04){
  thP(I, xa - fw, xb + fw, ta - ft, tb + ft, 0.006, frameM, 8, 8);
  thP(I, xa, xb, ta, tb, 0.014, glass, 10, 10);
}
function outline(I, xa, xb, ya, yb, side, w=0.022){
  sideP(I, xa, xb, yb - w, yb, side, 0.004, seamM, 6, 1);
  sideP(I, xa, xb, ya, ya + w, side, 0.004, seamM, 6, 1);
  sideP(I, xa, xa + w, ya, yb, side, 0.004, seamM, 1, 6);
  sideP(I, xb - w, xb, ya, yb, side, 0.004, seamM, 1, 6);
}
const ring = (I, x, ta, tb, parent=root, w=0.016, n=24) => thP(I, x - w/2, x + w/2, ta, tb, 0.004, seamM, 1, n, parent);
const longSeam = (I, xa, xb, y, side, w=0.016) => sideP(I, xa, xb, y - w/2, y + w/2, side, 0.004, seamM, 10, 1);
function rivRing(I, x, ta, tb, step=0.1, parent=root){
  const s = I(x), circ = Math.abs(tb - ta)*((s.w + s.yt - s.yb)/4);
  const n = Math.max(2, Math.round(circ/step));
  for(let i=0;i<=n;i++) riv(I, x + 0.025, ta + (tb - ta)*i/n, parent);
}
function rivLine(I, xa, xb, y, side, step=0.1){
  const n = Math.round(Math.abs(xb - xa)/step);
  for(let i=0;i<=n;i++){ const x = xa + (xb - xa)*i/n; riv(I, x, thetaAt(I, x, y, side)); }
}

// ---------- cockpit glazing ----------
winT(F, 5.7, 6.72, 0.66, 1.5, 0.05, 0.05);                  // right windscreen
winT(F, 5.7, 6.72, 1.64, 2.48, 0.05, 0.05);                 // left windscreen
thP(F, 5.62, 6.8, 1.5, 1.64, 0.02, frameM, 10, 2);          // centre post
thP(F, 5.0, 5.55, 1.08, 1.48, 0.014, glass, 6, 6); thP(F, 5.0, 5.55, 1.66, 2.06, 0.014, glass, 6, 6);   // overhead windows
thP(F, 4.95, 5.6, 1.03, 1.53, 0.008, frameM, 6, 6); thP(F, 4.95, 5.6, 1.61, 2.11, 0.008, frameM, 6, 6);
// windshield wipers
[1.1, 2.05].forEach(t => { const w = on(box(0.035, 0.6, 0.02, 0), dark, F, 6.38, t, 0.03, 0); on(box(0.06, 0.06, 0.04, 0.01), steel, F, 6.66, t, 0.02); });
// windshield wire deflector along the centre post + upper wire cutter
rod(S(F, 6.78, PI/2, 0.02), S(F, 5.62, PI/2, 0.05), 0.022, steel, 6);
const wc = prof([[5.35,2.38],[5.62,2.38],[5.42,2.78],[5.3,2.72]], 0.05, steel, 0, root, 0.01);
add(box(0.4, 0.06, 0.12, 0.02), steel, 5.48, 2.38, 0);
// lower wire cutter under the nose
prof([[6.6,0.6],[6.95,0.66],[6.85,0.42],[6.72,0.44]], 0.05, steel, 0, root, 0.01);
add(box(0.36, 0.06, 0.12, 0.02), steel, 6.75, 0.62, 0);
// pitot tubes on the cockpit roof
[1,-1].forEach(sd => {
  const b = on(box(0.12, 0.06, 0.18, 0.02), bodyD, F, 5.42, PI/2 - sd*0.55, 0.01);
  const p0 = S(F, 5.42, PI/2 - sd*0.55, 0.12);
  rod(S(F, 5.42, PI/2 - sd*0.55, 0.0), p0, 0.018, steel, 6);
  rod(p0, p0.clone().add(v3(0.55, 0.02, 0)), 0.016, steel, 6);
  rod(p0.clone().add(v3(0.5, 0.02, 0)), p0.clone().add(v3(0.68, 0.02, 0)), 0.011, metal, 6);
});

// ---------- doors, windows, seams on both sides ----------
[1,-1].forEach(sd => {
  // cockpit door
  outline(F, 4.36, 5.52, 0.86, 2.25, sd);
  winS(F, 4.46, 5.38, 1.38, 2.12, sd, 0.045);
  on(box(0.14, 0.04, 0.05, 0.01), steel, F, 4.52, thetaAt(F, 4.52, 1.28, sd), 0.02);           // door handle
  [1.1, 2.0].forEach(y => on(box(0.06, 0.12, 0.05, 0.01), steel, F, 5.5, thetaAt(F, 5.5, y, sd), 0.015)); // hinges
  // gunner's window panel
  outline(F, 3.56, 4.3, 1.32, 2.25, sd);
  winS(F, 3.64, 4.22, 1.46, 2.12, sd, 0.04);
  // cabin door with two windows, rails and handle
  outline(F, 1.66, 3.5, 0.62, 2.25, sd);
  winS(F, 2.72, 3.36, 1.5, 2.06, sd, 0.045);
  winS(F, 1.84, 2.5, 1.5, 2.06, sd, 0.045);
  sideP(F, 1.7, 3.46, 1.2, 1.24, sd, 0.005, seamM, 6, 1);                                     // door panel break
  on(box(0.16, 0.05, 0.05, 0.01), steel, F, 3.36, thetaAt(F, 3.36, 1.28, sd), 0.02);
  for(let i=0;i<8;i++){ const x = 3.48 - i*0.42; on(box(0.36, 0.05, 0.06, 0.01), steel, F, x - 0.18, thetaAt(F, x - 0.18, 2.29, sd), 0.02); } // upper rail
  for(let i=0;i<8;i++){ const x = 3.48 - i*0.42; on(box(0.36, 0.05, 0.06, 0.01), steel, F, x - 0.18, thetaAt(F, x - 0.18, 0.66, sd), 0.02); } // lower rail
  [1.72, 3.44].forEach(x => { on(box(0.08, 0.08, 0.07, 0.01), dark, F, x, thetaAt(F, x, 2.29, sd), 0.035); on(box(0.08, 0.08, 0.07, 0.01), dark, F, x, thetaAt(F, x, 0.66, sd), 0.035); }); // door rollers
  // kick-in steps and grab handles up to the roof (behind the cockpit door)
  [1.0, 1.45, 1.9].forEach((y, i) => sideP(F, 4.32 - 0.02*i - 0.11, 4.32 - 0.02*i + 0.05, y, y + 0.09, sd, 0.008, dark, 1, 1));
  [3.56, 1.6].forEach(x => {
    const a = S(F, x, thetaAt(F, x, 2.0, sd), 0.0), b = S(F, x, thetaAt(F, x, 2.3, sd), 0.0), n = SN(F, x, thetaAt(F, x, 2.15, sd));
    const a2 = a.clone().addScaledVector(n, 0.07), b2 = b.clone().addScaledVector(n, 0.07);
    rod(a, a2, 0.014, steel, 6); rod(b, b2, 0.014, steel, 6); rod(a2, b2, 0.014, steel, 6);
  });
  // seams: roof line, floor line, nose avionics doors
  longSeam(F, -1.4, 5.3, 2.3, sd); longSeam(F, -1.3, 6.6, 0.72, sd);
  outline(F, 6.05, 7.15, 0.85, 1.38, sd, 0.018);
  [6.2, 6.95].forEach(x => on(box(0.08, 0.03, 0.03, 0.005), steel, F, x, thetaAt(F, x, 1.12, sd), 0.01));  // nose door latches
  outline(F, -1.2, 1.46, 0.75, 1.7, sd, 0.018);                                                  // aft cabin panel
  outline(F, 4.4, 5.5, 0.56, 0.8, sd, 0.016);
  // fuel filler and gravity refuel cap, aft lower side
  on(cyl(0.07, 0.07, 0.03, 12).rotateX(PI/2), steel, F, -0.6, thetaAt(F, -0.6, 1.0, sd), 0.01);
  sideP(F, -0.9, -0.3, 0.82, 1.2, sd, 0.004, bodyD, 3, 3);
  // rivet rows along roof and floor seams
  rivLine(F, -1.3, 5.2, 2.36, sd, 0.12); rivLine(F, -1.2, 6.5, 0.78, sd, 0.12);
  rivLine(F, 4.38, 5.5, 0.9, sd, 0.1);
  // navigation light on the upper side (green right / red left)
  on(new THREE.SphereGeometry(0.05, 8, 6), sd > 0 ? green : red, F, 1.7, thetaAt(F, 1.7, 2.34, sd), 0.01);
  // cabin air scoop
  on(box(0.3, 0.08, 0.08, 0.02), bodyD, F, 0.4, thetaAt(F, 0.4, 2.18, sd), 0.02);
  // ground handling / jacking points
  [5.0, 0.2, -1.0].forEach(x => on(box(0.1, 0.06, 0.06, 0.01), steel, F, x, thetaAt(F, x, 0.58, sd), 0.01));
});
// nose details: front avionics seam, APR-39 spiral antennas, landing and search lights
ring(F, 7.15, -1.2, PI + 1.2, root, 0.016, 30);
[1,-1].forEach(sd => {
  const d = on(cyl(0.07, 0.08, 0.04, 12).rotateX(PI/2), dark, F, 7.32, sd > 0 ? 0.25 : PI - 0.25, 0.015);
  on(cyl(0.05, 0.05, 0.02, 10).rotateX(PI/2), walk, F, 7.32, sd > 0 ? 0.25 : PI - 0.25, 0.035);
});
[[6.3, 0.18], [5.6, -0.25]].forEach(([x, z]) => {
  const t = -PI/2 + z*1.4;
  on(cyl(0.11, 0.12, 0.06, 14).rotateX(PI/2), steel, F, x, t, 0.02);
  on(cyl(0.085, 0.085, 0.02, 14).rotateX(PI/2), lamp, F, x, t, 0.055);
});
// belly: cargo hook well, antennas, beacon, radar altimeter
thP(F, 0.6, 1.4, -PI/2 - 0.25, -PI/2 + 0.25, 0.004, dark, 4, 4);
add(box(0.2, 0.1, 0.1, 0.02), steel, 1.0, 0.44, 0);
const hk = add(new THREE.TorusGeometry(0.07, 0.02, 6, 12, PI*1.4), steel, 1.0, 0.35, 0); hk.rotation.y = PI/2;
[[3.0, 0.3], [-0.4, -0.3], [2.0, -0.35]].forEach(([x, dz]) => { const a = add(box(0.3, 0.16, 0.025, 0.01), dark, x, 0.4, dz); a.rotation.z = -0.3; add(box(0.34, 0.03, 0.08, 0.01), dark, x - 0.02, 0.47, dz); });
add(cyl(0.06, 0.07, 0.06, 10), steel, -1.0, 0.46, 0); add(new THREE.SphereGeometry(0.055, 8, 6), red, -1.0, 0.42, 0);
[-3.6, -4.1].forEach(x => add(box(0.18, 0.03, 0.18, 0.01), dark, x, S(F, x, -PI/2).y - 0.005, 0));

// ---------- upper deck ----------
// IR jammer (disco ball) on a pedestal behind the mast
add(cyl(0.12, 0.15, 0.22, 12), bodyD, -0.95, 3.07, 0);
add(cyl(0.17, 0.17, 0.32, 10), dark, -0.95, 3.32, 0);
add(cyl(0.18, 0.18, 0.04, 12), steel, -0.95, 3.5, 0); add(cyl(0.18, 0.18, 0.04, 12), steel, -0.95, 3.15, 0);
// anti-collision beacon, GPS dome, VHF blade
add(cyl(0.06, 0.07, 0.05, 10), steel, -2.0, S(D, -2.0, PI/2).y + 0.01, 0); add(new THREE.SphereGeometry(0.06, 10, 6, 0, 2*PI, 0, PI/2), red, -2.0, S(D, -2.0, PI/2).y + 0.03, 0);
add(new THREE.SphereGeometry(0.1, 12, 6, 0, 2*PI, 0, PI/2), bodyL, 0.2, S(D, 0.2, PI/2).y - 0.01, 0.3);
prof([[3.7,3.0],[3.95,3.0],[3.84,3.32],[3.74,3.32]], 0.03, dark, 0, root, 0.005);
// oil cooler grille and APU exhaust at the rear of the doghouse
for(let i=0;i<7;i++){ const x = -1.25 - i*0.11; on(box(0.05, 0.42, 0.03, 0.005), dark, D, x, PI/2, 0.01); }
on(box(0.88, 0.5, 0.02, 0.01), frameM, D, -1.58, PI/2, 0.003);
const apu = on(cyl(0.09, 0.1, 0.18, 12).rotateX(PI/2), soot, D, -2.45, 0.55, 0.02);
// walkway patches on the cabin roof ahead of the engines
[1,-1].forEach(sd => { thP(F, 2.6, 4.3, sd > 0 ? 1.05 : 1.85, sd > 0 ? 1.29 : 2.09, 0.005, walk, 6, 3); });
// doghouse seams and fasteners
[4.2, 3.3, 1.2, -0.3, -1.1, -2.3].forEach(x => { ring(D, x, 0.05, PI - 0.05, root, 0.014, 18); rivRing(D, x, 0.1, PI - 0.1, 0.12); });
// mast fairing bolts and swashplate links
for(let k=0;k<8;k++){ const a = k*PI/4; add(cyl(0.025, 0.025, 0.04, 6), steel, MX + 0.36*Math.cos(a), 3.17, 0.36*Math.sin(a)); }
for(let k=0;k<2;k++){ const a = k*PI + 0.4; rod(v3(MX + 0.15*Math.cos(a), 3.42, 0.15*Math.sin(a)), v3(MX + 0.25*Math.cos(a), 3.62, 0.25*Math.sin(a)), 0.02, steel, 6); } // scissors

// ---------- engine nacelles: cowl seams, latches, louvres, formation lights, team bands ----------
nac.forEach((g, i) => {
  const sd = i ? -1 : 1, out = sd > 0 ? 0 : PI;
  [1.75, 0.65, -0.55].forEach(x => { ring(N, x, -1.0, PI + 1.0, g, 0.014, 22); rivRing(N, x, -0.8, PI + 0.8, 0.11, g); });
  // cowling hinge line along the top and latches along the lower edge
  surf(N, (u,v) => [-1.0 + 2.8*u, PI/2 - 0.012 + 0.024*v], 10, 1, 0.004, seamM, g);
  [-0.8, -0.2, 0.4, 1.0, 1.5].forEach(x => on(box(0.1, 0.03, 0.03, 0.005), steel, N, x, sd > 0 ? -0.45 : PI + 0.45, 0.008, 0, g));
  // louvres on the outer cowl
  for(let k=0;k<9;k++){ const x = 0.85 + k*0.075; on(box(0.03, 0.22, 0.025, 0.004), dark, N, x, out + sd*0.35, 0.01, 0, g); }
  on(box(0.72, 0.28, 0.012, 0.004), frameM, N, 1.15, out + sd*0.35, 0.003, 0, g);
  // formation light strip
  on(box(0.5, 0.05, 0.015, 0), formL, N, -0.6, out + sd*0.6, 0.01, 0, g);
  // team band around the outer side of the engine housing
  surf(N, (u,v) => [0.0 + 0.42*u, sd > 0 ? (-0.75 + 2.0*v) : (PI - 1.25 + 2.0*v)], 4, 14, 0.008, team, g);
});
// HIRSS cooling slots on top of each suppressor
hirss.forEach(h => { for(let k=0;k<6;k++) add(box(0.06, 0.02, 0.36, 0.005), dark, -0.25 - k*0.22, 2.92, 0, h); });

// ---------- tail cone: drive-shaft cover, seams, rivets, antennas, dispensers, team bands ----------
for(let i=0;i<7;i++){
  const x = -3.5 - i*0.44, y0 = S(F, x, PI/2).y, y1 = S(F, x - 0.44, PI/2).y, sl = Math.atan2(y0 - y1, 0.44);
  const c = add(box(0.42, 0.1, 0.26, 0.03), bodyD, x - 0.22, (y0 + y1)/2 + 0.03, 0); c.rotation.z = sl;
  [1,-1].forEach(sd => add(box(0.08, 0.04, 0.03, 0.005), steel, x - 0.12, (y0 + y1)/2 + 0.02, sd*0.13));
  add(box(0.03, 0.105, 0.27, 0.005), seamM, x, y0 + 0.03, 0);
}
for(let i=0;i<10;i++){ const x = -1.6 - i*0.52; ring(F, x, -1.2, PI + 1.2, root, 0.014, 22); rivRing(F, x, -1.1, PI + 1.1, 0.11); }
[1,-1].forEach(sd => {
  const s0 = sd > 0 ? 0 : PI;
  // segmented team band along the tail boom
  for(let i=0;i<7;i++){ const xa = -2.05 - i*0.62;
    surf(F, (u,v) => { const x = xa - 0.5*u, s = F(x), cy = s.yb + (s.yt - s.yb)*0.52; return [x, thetaAt(F, x, cy + (v - 0.5)*0.2, sd)]; }, 5, 4, 0.008, team); }
  // formation light strip
  thP(F, -4.6, -3.6, s0 + sd*0.62 - 0.03, s0 + sd*0.62 + 0.03, 0.01, formL, 4, 1);
  // M130 chaff/flare dispenser on the lower aft fuselage
  const xd = -2.55, td = thetaAt(F, xd, 1.25, sd);
  on(box(0.42, 0.3, 0.08, 0.02), bodyD, F, xd, td, 0.02);
  for(let r=0;r<3;r++) for(let c=0;c<5;c++){
    const m = on(box(0.06, 0.06, 0.02, 0), soot, F, xd, td, 0.065);
    m.translateX((c - 2)*0.075*sd); m.translateY((r - 1)*0.08);
  }
});
// FM whip antennas on the tail cone
[-3.2, -4.9].forEach((x, i) => {
  const b = S(F, x, PI/2 - (i ? 0.6 : -0.6), 0);
  add(cyl(0.05, 0.06, 0.06, 8), dark, b.x, b.y + 0.01, b.z);
  rod(b.clone().add(v3(0, 0.03, 0)), b.clone().add(v3(-0.25, 1.05, 0)), 0.01, dark, 5, root, 0.016);
});
// tail-pylon details: intermediate gearbox fairing, drive cover, white tail light, team bands
add(new THREE.SphereGeometry(0.24, 12, 8), bodyD, -6.45, 2.62, 0).scale.set(1.3, 0.9, 0.85);
prof([[-6.55,-0.05],[-6.62,0.1],[-7.08,1.2],[-7.0,1.25]], 0.2, bodyD, 0, FIN, 0.03);        // drive shaft fairing up the leading edge
add(new THREE.SphereGeometry(0.05, 8, 6), lamp, -7.8, 1.3, 0, FIN);
[1,-1].forEach(sd => {
  add(box(0.92, 0.18, 0.012, 0), team, -7.25, 0.42, sd*0.163, FIN);                          // fin team band
  add(box(0.5, 0.05, 0.012, 0), formL, -7.28, 0.12, sd*0.163, FIN);                          // formation light
  add(cyl(0.06, 0.06, 0.03, 10).rotateX(PI/2), dark, -7.62, 0.7, sd*0.165, FIN);           // APR-39 tail antennas
  add(box(0.08, 0.08, 0.06, 0.01), steel, 0.05, 0.0, sd*0.22, STB);                         // stabilator hinge
  add(box(0.7, 0.012, 0.12, 0), bodyD, -0.58, 0.0, sd*1.3, STB);                              // trailing-edge tab
});
add(box(0.4, 0.14, 0.14, 0.03), bodyD, -0.1, 0.06, 0, STB);                                   // stabilator actuator fairing
// tail rotor pitch-change spider and links
add(cyl(0.18, 0.18, 0.03, 12), steel, 0, 0, 0.13, TR).rotation.x = PI/2;
for(let k=0;k<4;k++){ const a = PI/4 + k*PI/2; rod(v3(0.17*Math.cos(a), 0.17*Math.sin(a), 0.13), v3(0.28*Math.cos(a + 0.2), 0.28*Math.sin(a + 0.2), 0.04), 0.012, steel, 5, TR); }

// ---------- door guns: M240H on pintle arms in the gunner's windows ----------
[1,-1].forEach(sd => {
  const gx = 3.92, t0 = thetaAt(F, gx, 1.6, sd), base = S(F, gx, t0, 0), n = SN(F, gx, t0);
  const arm = base.clone().addScaledVector(n, 0.3);
  rod(base, arm, 0.035, steel, 8);
  add(box(0.12, 0.1, 0.12, 0.02), steel, arm.x, arm.y, arm.z);
  const G = group(arm.x, arm.y + 0.14, arm.z, root); G.rotation.y = -sd*0.18;
  add(cyl(0.025, 0.025, 0.12, 8), steel, 0, -0.08, 0, G);
  add(box(0.56, 0.11, 0.07, 0.015), dark, 0.05, 0, 0, G);                                // receiver
  add(box(0.3, 0.08, 0.06, 0.015), dark, -0.36, -0.02, 0, G);                             // buttstock/grips
  add(box(0.18, 0.05, 0.08, 0.01), dark, 0.08, 0.075, 0, G);                              // feed cover
  add(cyl(0.018, 0.018, 0.62, 8), dark, 0.62, 0.01, 0, G).rotation.z = PI/2;            // barrel
  add(cyl(0.028, 0.028, 0.1, 8), dark, 0.95, 0.01, 0, G).rotation.z = PI/2;             // flash hider
  add(cyl(0.03, 0.03, 0.08, 8), dark, 0.4, 0.01, 0, G).rotation.z = PI/2;               // gas block
  rod(v3(0.45, -0.02, 0), v3(0.52, -0.2, 0), 0.008, dark, 4, G); rod(v3(0.45, -0.02, 0), v3(0.38, -0.2, 0), 0.008, dark, 4, G); // bipod folded
  add(box(0.24, 0.16, 0.12, 0.02), mats.olive, 0.05, -0.04, -sd*0.1, G);                 // ammo can
  add(box(0.14, 0.03, 0.05, 0.01), dark, -0.2, -0.065, 0, G);                             // spade grips
  add(box(0.04, 0.06, 0.02, 0.005), dark, 0.22, 0.09, 0, G);                              // rear sight
});
// =====================================================================
// FINE DETAIL: fasteners, dischargers, gear hardware, stores hardware, antennas
// =====================================================================
function rivRect(I, xa, xb, ya, yb, side, step=0.1, ins=0.045){
  const xs = Math.round((xb - xa - 2*ins)/step), ys = Math.round((yb - ya - 2*ins)/step);
  for(let i=0;i<=xs;i++){ const x = xa + ins + (xb - xa - 2*ins)*i/xs; riv(I, x, thetaAt(I, x, ya + ins, side)); riv(I, x, thetaAt(I, x, yb - ins, side)); }
  for(let j=1;j<ys;j++){ const y = ya + ins + (yb - ya - 2*ins)*j/ys; riv(I, xa + ins, thetaAt(I, xa + ins, y, side)); riv(I, xb - ins, thetaAt(I, xb - ins, y, side)); }
}
[1,-1].forEach(sd => {
  rivRect(F, 4.36, 5.52, 0.86, 2.25, sd);            // cockpit door
  rivRect(F, 3.56, 4.3, 1.32, 2.25, sd);             // gunner panel
  rivRect(F, 1.66, 3.5, 0.62, 2.25, sd);             // cabin door
  rivRect(F, -1.2, 1.46, 0.75, 1.7, sd);             // aft cabin panel
  rivRect(F, 6.05, 7.15, 0.85, 1.38, sd, 0.09);      // nose avionics door
  // tail cone stringer rivet lines
  [0.55, 1.15, -0.45].forEach(t => { const th = sd > 0 ? t : PI - t; for(let x=-1.7; x>-6.8; x-=0.13) riv(F, x, th); });
  // nacelle longitudinal fasteners
  const g = nac[sd > 0 ? 0 : 1];
  [0.95, 2.2].forEach(t => { const th = sd > 0 ? t : PI - t; for(let x=1.7; x>-1.2; x-=0.12) riv(N, x, th, g); });
  // ECS exhaust grille on the aft upper fuselage
  const ge = thetaAt(F, -1.0, 2.12, sd);
  on(box(0.5, 0.2, 0.015, 0.004), frameM, F, -1.0, ge, 0.004);
  for(let k=0;k<6;k++){ const m = on(box(0.025, 0.17, 0.02, 0.003), dark, F, -1.0, ge, 0.012); m.translateX((k - 2.5)*0.075); }
  // tie-down rings
  [4.9, -0.9].forEach(x => { const t = on(new THREE.TorusGeometry(0.04, 0.01, 4, 10), steel, F, x, thetaAt(F, x, 0.62, sd), 0.03); });
  // cockpit door jettison handle and window frame bolts
  on(box(0.05, 0.1, 0.03, 0.005), M(0xc9a227), F, 4.48, thetaAt(F, 4.48, 1.95, sd), 0.02);
  // static dischargers on stabilator trailing edge, ESSS wing tip and fin
  [0.5, 1.2, 1.9].forEach(z => { rod(v3(-0.78, 0, sd*z), v3(-0.98, 0, sd*z), 0.006, dark, 4, STB); add(box(0.04, 0.02, 0.03, 0.003), dark, -0.79, 0, sd*z, STB); });
  // stabilator tip caps and leading-edge strip
  add(box(1.0, 0.06, 0.05, 0.01), steel, -0.25, 0, sd*2.2, STB);
  add(box(0.06, 0.03, 2.0, 0.005), metal, 0.27, 0.0, sd*1.1, STB);
});
// rivets on the cabin roof frames and nose ring
[5.6, 4.36, 3.56, 1.66, 0.9, 0.2, -0.5].forEach(x => { ring(F, x, 0.95, PI - 0.95, root, 0.014, 12); rivRing(F, x, 0.98, PI - 0.98, 0.1); });
rivRing(F, 7.15, -1.1, PI + 1.1, 0.1);
[6.0, 5.2].forEach(x => rivRing(F, x, -1.35, -0.25, 0.1)); [6.0, 5.2].forEach(x => rivRing(F, x, PI + 0.25, PI + 1.35, 0.1));
// rotor hub bolts
for(let k=0;k<16;k++){ const a = k*PI/8; add(cyl(0.022, 0.022, 0.2, 6), steel, MX + 0.3*Math.cos(a), HY, 0.3*Math.sin(a)); }
for(let k=0;k<4;k++){
  const phi = PI/4 + k*PI/2, c = Math.cos(phi), s = -Math.sin(phi);
  [[0.72, 0.08], [0.72, -0.08], [1.05, 0.08], [1.05, -0.08]].forEach(([r, o]) => add(cyl(0.02, 0.02, 0.15, 6), steel, MX + r*c - o*s, HY, r*s + o*c));
  // blade tip balance-weight covers and root BIM indicator
  const bg = group(MX, HY, 0, root); bg.rotation.y = phi;
  const dg = group(0, 0, 0, bg); dg.rotation.z = -0.022;
  add(cyl(0.035, 0.035, 0.07, 8), M(0xd0b030), 1.3, 0.07, 0.25, dg);
  [6.8, 7.3].forEach(r => add(box(0.12, 0.06, 0.08, 0.01), bladeM, r, 0, 0.04, dg));
}
// tail rotor blade abrasion strips and root bolts
TR.children.filter(o => o.isGroup).forEach(tb => {
  add(box(1.38, 0.025, 0.03, 0), steel, 0.98, -0.032, 0, tb);
  [0.12, 0.26].forEach(x => add(cyl(0.018, 0.018, 0.16, 6).rotateX(PI/2), steel, x, 0, 0, tb));
});
// main gear hardware: torque links, brake, axle nut, tow lug
[1,-1].forEach(sd => {
  rod(v3(WX + 0.03, 0.55, sd*1.08), v3(WX - 0.12, 0.68, sd*1.09), 0.02, steel, 6);
  rod(v3(WX - 0.12, 0.68, sd*1.09), v3(WX + 0.05, 0.84, sd*1.1), 0.02, steel, 6);
  add(cyl(0.2, 0.2, 0.03, 16).rotateX(PI/2), steel, WX, WR, sd*(WZ - 0.15));                  // brake disc
  add(box(0.1, 0.12, 0.06, 0.01), dark, WX + 0.12, WR + 0.12, sd*(WZ - 0.16));                // caliper
  rod(v3(WX + 0.12, WR + 0.18, sd*(WZ - 0.17)), v3(WX + 0.09, 1.3, sd*1.16), 0.008, dark, 4); // brake line
  add(cyl(0.05, 0.05, 0.05, 6).rotateX(PI/2), metal, WX, WR, sd*(WZ + 0.155));               // axle nut
  add(box(0.1, 0.05, 0.05, 0.01), steel, WX + 0.12, WR - 0.02, sd*1.0);                       // tow lug
  add(box(0.22, 0.03, 0.14, 0.01), steel, WX + 0.08, 0.95, sd*1.17);                         // boarding step on strut
});
add(box(0.08, 0.1, 0.06, 0.01), steel, TX + 0.08, 1.35, 0.06);                                // tail wheel lock actuator
add(new THREE.TorusGeometry(0.05, 0.012, 4, 10), steel, TX - 0.22, 0.25, 0.17);              // tow ring
// ESSS hardware: wing tip caps, leading-edge strip, pylon sway braces, tank straps and caps, dischargers
[1,-1].forEach(sd => {
  const W = root.children.find(o => o.isGroup && Math.abs(o.position.x - 0.95) < 1e-6 && Math.abs(o.position.z - sd*0.9) < 1e-6);
  add(box(1.0, 0.1, 0.04, 0.01), steel, 0.02, 0, sd*2.16, W);
  add(box(0.06, 0.04, 2.0, 0.005), metal, 0.55, 0, sd*1.1, W);
  [0.5, 1.5].forEach(z => { rod(v3(-0.56, 0, sd*z), v3(-0.76, 0, sd*z), 0.006, dark, 4, W); });
  [0.9, 1.7].forEach(zz => {
    [-0.28, 0.28].forEach(dx => [-1, 1].forEach(dz => add(cyl(0.02, 0.02, 0.06, 6), steel, dx, -0.08, sd*(zz + 0.1) + dz*0.065, W)));
  });
  const tk = W.children.find(o => o.isGroup);
  [-0.7, 0.7].forEach(x => { const t = add(new THREE.TorusGeometry(0.312, 0.012, 4, 20), steel, x, 0, 0, tk); t.rotation.y = PI/2; });
  add(cyl(0.05, 0.05, 0.03, 10), steel, 0.3, 0.31, 0, tk);
  [0, 1, 2].forEach(i => { const f = add(box(0.3, 0.01, 0.16, 0.003), bodyL, -1.55, 0, 0, tk); f.rotation.x = i*PI/3; });
});
// cutter serrations
for(let i=0;i<5;i++){ const t = add(new THREE.ConeGeometry(0.025, 0.06, 4), steel, 5.4 + i*0.05, 2.45 + i*0.06, 0); t.rotation.z = 0.5; }
for(let i=0;i<4;i++){ const t = add(new THREE.ConeGeometry(0.025, 0.06, 4), steel, 6.85 - i*0.04, 0.48 + i*0.04, 0); t.rotation.z = -2.6; }
// maintenance rungs on the doghouse sides
[1,-1].forEach(sd => [3.9, 3.6].forEach(x => {
  const t = sd > 0 ? 0.45 : PI - 0.45, a = S(D, x, t), n = SN(D, x, t);
  const g = on(new THREE.TorusGeometry(0.06, 0.012, 4, 10, PI), steel, D, x, t, 0.0); g.rotateX(PI/2);
}));
// UHF blade antenna on the cabin roof and IFF blade under the tail cone, VOR horns on the fin
prof([[1.2,2.36],[1.45,2.36],[1.36,2.7],[1.26,2.7]], 0.03, dark, 0.55, root, 0.005);
prof([[-2.9,1.1],[-2.6,1.1],[-2.75,0.86],[-2.85,0.86]], 0.03, dark, 0, root, 0.005);
[1,-1].forEach(sd => { add(cyl(0.012, 0.012, 0.4, 5).rotateX(PI/2), dark, -6.9, 0.9, sd*0.33, FIN); add(cyl(0.025, 0.025, 0.05, 6).rotateX(PI/2), dark, -6.9, 0.9, sd*0.15, FIN); });
// servo clevis caps
[0, 2.1, 4.2].forEach(a => add(new THREE.SphereGeometry(0.04, 8, 6), steel, MX + 0.27*Math.cos(a), 3.3, 0.27*Math.sin(a)));
// ---------- structural fastener rows on fin, pylon, stabilator, ESSS wings and doghouse ----------
const rivZ = (x, y, z, parent) => add(rivG, metal, x, y, z, parent);
[1,-1].forEach(sd => {
  for(let i=0;i<=12;i++){
    const f = i/12, y = -0.05 + 1.42*f;
    if(y > 0.3 && y < 0.54) continue;
    rivZ(-6.62 - 0.66*f, y, sd*0.166, FIN);          // front spar
    rivZ(-7.66 - 0.06*f, y, sd*0.166, FIN);          // rear spar
  }
  for(let i=0;i<=9;i++){ const x = -6.45 - i*0.14; rivZ(x, 2.78, sd*0.214, root); rivZ(x - 0.05, 1.95 + (i/9)*0.0, sd*0.214, root); }
  [[0.0, 0.064], [-0.45, 0.043]].forEach(([x, h]) => {
    for(let z=0.32; z<2.12; z+=0.12){ const t = add(cyl(0.013, 0.015, 0.012, 6), metal, x, h, sd*z, STB); const b = add(cyl(0.013, 0.015, 0.012, 6), metal, x, -h, sd*z, STB); }
  });
  const W = root.children.find(o => o.isGroup && Math.abs(o.position.x - 0.95) < 1e-6 && Math.abs(o.position.z - sd*0.9) < 1e-6);
  [[0.28, 0.083], [-0.2, 0.055]].forEach(([x, h]) => { for(let z=0.2; z<2.06; z+=0.13) add(cyl(0.013, 0.015, 0.012, 6), metal, x, h, sd*z, W); });
  for(let x=4.3; x>-2.7; x-=0.13) riv(D, x, sd > 0 ? 0.55 : PI - 0.55);
  // VHF-FM homing blades under the tail cone
  const hb = S(F, -3.9, sd > 0 ? -0.9 : PI + 0.9, 0);
  add(box(0.1, 0.05, 0.1, 0.01), dark, hb.x, hb.y - 0.01, hb.z);
  rod(hb, hb.clone().add(v3(-0.12, -0.38, sd*0.12)), 0.012, dark, 5);
  // louvre frame fasteners on the cowls
  const g = nac[sd > 0 ? 0 : 1], out = sd > 0 ? 0 : PI;
  [0.82, 1.5].forEach(x => [0.18, 0.52].forEach(t => riv(N, x, out + sd*t, g)));
});
// belly drain valves
[4.0, 2.6, 1.6, 0.0, -0.8, -1.4].forEach(x => add(cyl(0.015, 0.015, 0.05, 6), steel, x, S(F, x, -PI/2).y - 0.015, 0.2));
}});
