// Iranian builder: yellow hard hat, grey-blue work clothes with the sleeves rolled up under an orange vest with reflective bands, black and
// white checked scarf round the neck, moustache, slim team-colour armbands and helmet stripe, tool belt, leather gloves, tan safety boots;
// bench hammer raised in the right hand ('tool'), planks on the left shoulder ('load'). Same skeleton and stance as israel/81-il-builder.
// +X front, +Y up, +Z his right.
(function(){
const D = Math.PI / 180;
const CFG = {id:'ir-builder', name:'Iranian Builder', role:'Worker: puts up buildings with hammer and planks',
  k:1, hipY:0.925, shoulderZ:0.196, jawZ:0.067, nose:1.15, browY:0.104, browR:0.0052, lidR:0.0026, lash:false, shoulderK:0.36,
  spine:[[0.152,-0.13],[0.158,-0.06],[0.157,0.04],[0.151,0.09],[0.12,0.2]],
  chest:[[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28]],
  bulk:{hips:[1.28,1.22], spine:[1.34,1.2], chest:[1.42,1.2], neck:[1.2,1.2], head:[1.1,1.1,1.1], clavicle:[1.3,1.5],
    upperarm:[1.25,1.25], forearm:[1.22,1.22], hand:[1,1], thigh:[1.24,1.22], shin:[1.2,1.2], foot:[1.1,1.14], toes:[1.1,1.14]}};
const PLANK = {tilt:8, y:1.468, z:-0.305, w:0.17, t:0.036, n:3};    // stack of planks: underside over the shoulder
const HAM = {G:[0.13, 1.60, 0.60], U:[0.10, 0.95, 0.26]};           // hammer: middle of the fist, direction of the handle
const k = CFG.k;                                              // overall body scale (joint offsets and geometry)
const LUA = 0.30*k, LFA = 0.26*k, LTH = 0.425*k, LSH = 0.40*k; // upper arm, forearm, thigh, shin (m)
// finger: [x on hand, knuckle y, proximal length, distal length, radius] (unscaled)
const FING = {
  index:  [ 0.029, -0.093, 0.043, 0.041, 0.0098],
  middle: [ 0.0095,-0.097, 0.047, 0.045, 0.0102],
  ring:   [-0.0095,-0.093, 0.044, 0.042, 0.0097],
  pinky:  [-0.027, -0.085, 0.034, 0.032, 0.0087],
};

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x*k, y*k, z*k);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, CFG.hipY, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.012, 0.100, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, CFG.shoulderZ*s);
    joint(p+'forearm', p+'upperarm', 0, -0.30, 0);
    joint(p+'hand', p+'forearm', 0, -0.26, 0);
    joint(p+'thumb', p+'hand', 0.03, -0.022, -0.008*s);
    joint(p+'thumb2', p+'thumb', 0, -0.040, 0);
    for(const f of Object.keys(FING)){
      const [fx, fy, l1] = FING[f];
      joint(p+f, p+'hand', fx, fy, 0);
      joint(p+f+'2', p+f, 0, -l1, 0);
    }
    joint(p+'thigh', 'hips', 0, -0.045, 0.095*s);
    joint(p+'shin', p+'thigh', 0, -0.425, 0);
    joint(p+'foot', p+'shin', 0, -0.40, 0);
    joint(p+'toes', p+'foot', 0.145, -0.068, 0);
  }
  const setWQ = (o, q) => { const pq = new THREE.Quaternion(); o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(q)); };
  const qEuler = (x,y,z,o) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o||'XYZ'));
  function ik2(up, lo, W, pole, L1, L2, bend){
    root.updateMatrixWorld(true);
    const S = new THREE.Vector3(); up.getWorldPosition(S);
    const Dv = W.clone().sub(S); let d = Dv.length(); const Dn = Dv.clone().normalize();
    d = Math.max(Math.abs(L1-L2)+1e-3, Math.min(d, (L1+L2)*0.9995));
    const a = (L1*L1 - L2*L2 + d*d)/(2*d), h = Math.sqrt(Math.max(0, L1*L1 - a*a));
    const pp = pole.clone().sub(Dn.clone().multiplyScalar(pole.dot(Dn))).normalize();
    const E = S.clone().addScaledVector(Dn, a).addScaledVector(pp, h);
    const u = E.clone().sub(S).normalize();
    const f = S.clone().addScaledVector(Dn, d).sub(E).normalize();
    const X = pp.clone().multiplyScalar(-bend); X.sub(u.clone().multiplyScalar(X.dot(u))).normalize();
    const Y = u.clone().negate(), Z = new THREE.Vector3().crossVectors(X, Y);
    setWQ(up, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)));
    lo.quaternion.setFromAxisAngle(V(0,0,1), bend*Math.acos(Math.max(-1, Math.min(1, u.dot(f)))));
    root.updateMatrixWorld(true);
  }
  // fist round a bar: G = bar centre (world), U = bar direction (thumb side), F = way the knuckles point
  function grip(s, G, U, F, pole, off){
    const p = s > 0 ? 'r_' : 'l_';
    const X = U.clone().normalize(), Y = F.clone().negate(); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const o = (off || V(0, -0.072, -0.031*s)).clone().multiplyScalar(k).applyMatrix4(m);
    ik2(J[p+'upperarm'], J[p+'forearm'], G.clone().sub(o), pole, LUA, LFA, 1);
    setWQ(J[p+'hand'], new THREE.Quaternion().setFromRotationMatrix(m)); root.updateMatrixWorld(true);
  }
  // planted leg; lift > 0 raises the heel by that many degrees with the toes still flat on the ground
  function leg(s, x, z, yaw, lift, knee){
    const p = s > 0 ? 'r_' : 'l_', a = lift*D;
    const y = lift ? (0.027 + 0.145*Math.sin(a) + 0.068*Math.cos(a))*k : 0.095*k;
    ik2(J[p+'thigh'], J[p+'shin'], V(x, y, z), knee, LTH, LSH, -1);
    setWQ(J[p+'foot'], qEuler(0, yaw*D, -a, 'YXZ')); J[p+'toes'].rotation.z = a; root.updateMatrixWorld(true);
  }
  function fist(s, curl, thumb){
    const p = s > 0 ? 'r_' : 'l_';
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*thumb[0]*D, 0, thumb[1]*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*thumb[2]*D, 0, 0);
  }
  const FIST = {index:[72,82], middle:[76,88], ring:[80,88], pinky:[84,86]};
  J.hips.rotation.set(0, 6*D, 0); J.spine.rotation.set(0, -4*D, -2*D); J.chest.rotation.set(0, 0, 0);
  J.neck.rotation.set(0, -4*D, 0); J.head.rotation.set(0, -8*D, 2*D);
  root.updateMatrixWorld(true);
  leg(-1, 0.20, -0.16, 8, 0, V(1, 0, -0.15)); leg(1, -0.21, 0.17, -20, 18, V(1, 0, 0.35));
  fist(1, FIST, [62, 34, 34]);
  grip(1, V(...HAM.G), V(...HAM.U), V(1, -0.2, 0.1), V(-0.35, -1, 0.35));
  // left hand flat against the outer edge of the planks, fingers hooked over the top
  fist(-1, {index:[4,84], middle:[2,86], ring:[4,84], pinky:[8,70]}, [-4, 62, 8]);
  const a = PLANK.tilt*D, U = V(Math.cos(a), Math.sin(a), 0), N = V(-Math.sin(a), Math.cos(a), 0);
  const W = V(0, PLANK.y, PLANK.z - PLANK.w/2 - 0.017).addScaledVector(U, 0.30).addScaledVector(N, PLANK.n*PLANK.t - 0.133);
  grip(-1, W, U.clone().negate(), N, V(0.2, -1, -0.45), V(0, 0, 0));
  return J;
}
function describe(THREE, J){
  const r4 = v => +v.toFixed(4), p = new THREE.Vector3();
  return J._order.map(n => { const g = J[n]; g.getWorldPosition(p);
    return {name:n, parent:g.userData.parentName, pos:[r4(p.x), r4(p.y), r4(p.z)],
      local:[r4(g.position.x), r4(g.position.y), r4(g.position.z)],
      quat:[r4(g.quaternion.x), r4(g.quaternion.y), r4(g.quaternion.z), r4(g.quaternion.w)]}; });
}

const SKEL = (typeof THREE !== 'undefined') ? describe(THREE, rig(THREE, new THREE.Group())) : [];

registerVehicle({
  id:CFG.id, name:CFG.name, nation:'Iran', role:CFG.role, skeleton:SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const two = o => sm(Object.assign({side:THREE.DoubleSide}, o || {}));
  const team = mats.team;
  const silver = M(0xdfe3e4, two({roughness:0.45})), leather = paint(0x8a5530, sm()), leatherD = paint(0x5f3a20, sm());
  const metal = M(0x9aa0a3, sm({roughness:0.4})), blk = M(0x262728, sm({roughness:0.6}));
  const sole = M(0x1d1a17, sm()), eyeW = M(0xf6f4ee, sm({roughness:0.5})), pupil = M(0x1c1410, sm({roughness:0.3}));
  const gr = paint(0x6d7982, two()), grD = paint(0x4f5a63, two()), jac = paint(0xd4662a, two()), jacD = paint(0x9c4a22, two()), amber = M(0xc29a35, two()), hat = paint(0xe2a91e, sm({roughness:0.5})), hatD = paint(0xb98715, sm({roughness:0.6}));
  const cotton = paint(0xa98a5c, sm()), cottonD = paint(0x7d6440, sm());
  const shirt = paint(0x626e77, sm()), sleeve = gr, trouser = paint(0x59636b, sm()), trouserD = paint(0x3f484f, sm());
  const skin = paint(0xbd8860, sm({roughness:0.78})), skinD = paint(0x9a6a4c, sm()), stub = paint(0x8a6650, sm({roughness:0.95})), hand = cotton, handD = cottonD, lip = M(0x9c4a3c, sm());
  const hair = paint(0x241b15, sm()), iris = M(0x4a3322, sm());
  const bootM = paint(0x7b5a3c, sm()), bootD = paint(0x523b27, sm());
  const wood = [paint(0xdcab66, sm()), paint(0xcf9a55, sm()), paint(0xe5b978, sm())], endW = paint(0xb67f42, sm()), grain = paint(0xb98545, sm());
  const hat2 = M(0xa8842e, sm()), steel = M(0xb9bfc2, sm({roughness:0.35})), hickory = paint(0xc98b46, sm()), rubR = M(0x7d2a1e, sm());
  const A = add, uni = trouser;
  // checked scarf: one texture cell per woven check, so the pattern stays black and white at any size
  const keff = (() => { const n = 256, q = n/8, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const b = (i + j)%2; g.fillStyle = b ? '#2f2d2a' : '#e6dfcf'; g.fillRect(i*q, j*q, q, q);
      g.fillStyle = b ? '#a39d90' : '#5a564f'; g.fillRect(i*q, j*q + 3, q, 2); g.fillRect(i*q + 3, j*q, 2, q); g.fillRect(i*q, j*q + q - 5, q, 2); g.fillRect(i*q + q - 5, j*q, 2, q); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false, side:THREE.DoubleSide, roughness:0.9}); m.userData.ao = true; return m; })();
  const ivory = paint(0xd2cab8, sm()), dark = paint(0x33312d, sm());
  // cloth laid out in checks: nu x nv checks, point f(u, v) with u, v from 0 to 1
  function checked(nu, nv, f, sub=2){ const U = nu*sub, W = nv*sub, pos = [], uv = [], idx = [];
    for(let j=0;j<=W;j++) for(let i=0;i<=U;i++){ const p = f(i/U, j/W); pos.push(p.x, p.y, p.z); uv.push(i/sub/8, j/sub/8); }
    for(let j=0;j<W;j++) for(let i=0;i<U;i++){ const a = j*(U+1)+i, b = a+1, c = a+U+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // ---------- geometry helpers ----------
  const lathe = (pts, seg=16) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.0004), p[1])), seg);
  function capsule(len, r0, r1, seg=16, mids=[]){
    const pts = [];
    for(let i=0;i<=4;i++){ const a = -Math.PI/2 + i/4*Math.PI/2; pts.push([r1*Math.cos(a), -len + r1*Math.sin(a)]); }
    mids.slice().sort((a,b) => a[1]-b[1]).forEach(p => pts.push(p));
    for(let i=0;i<=4;i++){ const a = i/4*Math.PI/2; pts.push([r0*Math.cos(a), r0*Math.sin(a)]); }
    return lathe(pts, seg);
  }
  const ell = (rx, ry, rz, ws=18, hs=12) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
  function rbox(w, h, d, r=0.005){
    r = Math.min(r, w*0.45, h*0.45, d*0.45); const hw = w/2-r, hh = h/2-r, s = new THREE.Shape();
    s.moveTo(-hw,-hh); s.lineTo(hw,-hh); s.lineTo(hw,hh); s.lineTo(-hw,hh); s.lineTo(-hw,-hh);
    const g = new THREE.ExtrudeGeometry(s, {depth:Math.max(0.0004, d-2*r), bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:2});
    g.translate(0, 0, -Math.max(0.0004, d-2*r)/2); return g;
  }
  const C = (r, h, n=12, r2) => cyl(r2 === undefined ? r : r2, r, h, n);
  function rod(parent, a, b, r, mat, n=8, r2){
    const d = b.clone().sub(a), L = d.length();
    const m = A(cyl(r2 === undefined ? r : r2, r, L, n), mat, 0, 0, 0, parent);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); return m;
  }
  function strap(parent, a, b, w, t, mat, nrm, ext=0){
    const d = b.clone().sub(a), L = d.length() + ext, X = d.clone().normalize();
    const Y = nrm.clone().sub(X.clone().multiplyScalar(nrm.dot(X))).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
    const m = A(rbox(L, t, w, Math.min(0.003, t*0.4)), mat, 0, 0, 0, parent);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); return m;
  }
  function strapPath(parent, pts, w, t, mat, centre){
    for(let i=0;i<pts.length-1;i++){ const mid = pts[i].clone().add(pts[i+1]).multiplyScalar(0.5);
      strap(parent, pts[i], pts[i+1], w, t, mat, mid.clone().sub(centre), w*0.6); }
  }
  const tube = (pts, r, seg=20, rs=6, closed=false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, rs, closed);
  const toL = (obj, w) => obj.worldToLocal(w.clone());
  // place a mesh on a limb surface: ang 0 = lateral, 90 = front, -90 = back; thickness along local X
  function onLimb(mesh, s, ang, y, r){ const a = ang*D, dir = V(Math.sin(a), 0, s*Math.cos(a));
    mesh.position.set(dir.x*r, y, dir.z*r); mesh.rotation.set(0, Math.atan2(-dir.z, dir.x), 0); return mesh; }
  function limbSeam(parent, s, ang, pts, w=0.005, t=0.004, mat=uni){ const a = ang*D, dir = V(Math.sin(a), 0, s*Math.cos(a));
    for(let i=0;i<pts.length-1;i++) strap(parent, V(dir.x*pts[i][1], pts[i][0], dir.z*pts[i][1]), V(dir.x*pts[i+1][1], pts[i+1][0], dir.z*pts[i+1][1]), w, t, mat, dir, w); }
  // point and outward angle on an ellipse in the chest plan (theta from +X towards +Z)
  const ellPt = (ax, az, th) => [ax*Math.cos(th*D), az*Math.sin(th*D)];
  const ellRot = (ax, az, th) => { const nx = Math.cos(th*D)/ax, nz = Math.sin(th*D)/az; return Math.atan2(-nz, nx); };
  function crescent(axi, azi, axo, azo, t0, t1, n=12){ const pts = [];
    for(let i=0;i<=n;i++) pts.push(ellPt(axo, azo, t0 + (t1-t0)*i/n));
    for(let i=n;i>=0;i--) pts.push(ellPt(axi, azi, t0 + (t1-t0)*i/n));
    return pts; }
  function onEll(mesh, ax, az, th, y, out){ const [x,z] = ellPt(ax, az, th); const rot = ellRot(ax, az, th);
    mesh.position.set(x + Math.cos(rot)*out, y, z - Math.sin(rot)*out); mesh.rotation.y = rot; return mesh; }


  // ---------- PELVIS: trousers, waistband, tool belt ----------
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), trouser, -0.014, -0.018, 0, H);
  A(ell(0.078, 0.07, 0.10, 16, 12), trouser, -0.02, -0.075, 0, H);
  A(lathe([[0.0004,-0.05],[0.166,-0.045],[0.17,0.0],[0.165,0.05],[0.158,0.085],[0.0004,0.086]], 24).scale(0.7,1,1), trouser, -0.004, 0, 0, H);
  // jacket skirt hanging below the belt, open at the front, with a stitched hem
  A(new THREE.LatheGeometry([[0.178,-0.05],[0.187,-0.116],[0.193,-0.112],[0.189,-0.05],[0.180,0.012],[0.172,0.03]].map(q => new THREE.Vector2(...q)), 32, Math.PI/2 + 7*D, Math.PI*2 - 14*D).scale(0.72,1,1), gr, -0.004, 0, 0, H);
  A(new THREE.LatheGeometry([[0.192,-0.115],[0.1955,-0.113],[0.1945,-0.094],[0.1915,-0.092]].map(q => new THREE.Vector2(...q)), 32, Math.PI/2 + 7*D, Math.PI*2 - 14*D).scale(0.72,1,1), grD, -0.004, 0, 0, H);
  const BX = 0.130, BZ = 0.184;                                                                 // belt ellipse
  A(lathe([[0.172,0.012],[0.187,0.014],[0.187,0.064],[0.172,0.066]], 28).scale(0.7,1,1), leather, -0.004, 0, 0, H);
  for(const y of [0.017, 0.061]) A(lathe([[0.1865,y-0.002],[0.1895,y],[0.1865,y+0.002]], 28).scale(0.7,1,1), leatherD, -0.004, 0, 0, H);
  A(rbox(0.014, 0.062, 0.066, 0.004), metal, BX, 0.039, 0, H); A(rbox(0.016, 0.034, 0.04, 0.003), leatherD, BX+0.002, 0.039, 0, H);
  A(rbox(0.012, 0.008, 0.034, 0.002), metal, BX+0.008, 0.039, 0.008, H);
  function pouch(th, w, h, d){                                                                  // open-topped leather pouch
    const g = new THREE.Group(); H.add(g); const [x,z] = ellPt(BX, BZ, th); g.position.set(x, 0.05, z); g.rotation.y = ellRot(BX, BZ, th);
    A(rbox(d, h, w, 0.012), leather, d/2 - 0.004, -h/2, 0, g);
    A(rbox(d+0.012, h*0.55, w*0.8, 0.01), leatherD, d/2 + 0.002, -h*0.66, 0, g);
    A(rbox(d+0.008, 0.012, w+0.008, 0.004), leatherD, d/2 - 0.004, -0.002, 0, g);
    A(rbox(0.012, 0.06, w*0.5, 0.004), leatherD, 0.0, 0.0, 0, g);
    for(const q of [-1,1]) A(ell(0.004, 0.005, 0.005, 8, 6), metal, d + 0.006, -h*0.45, q*w*0.32, g);
    return g; }
  { const g = pouch(68, 0.115, 0.15, 0.062);                                                    // right: nails, pliers
    for(const [x,z,h] of [[0.02,-0.03,0.05],[0.035,-0.012,0.04],[0.018,0.004,0.055]]) rod(g, V(x,-0.03,z), V(x+0.004,h,z), 0.0045, metal, 6);
    for(const q of [-1,1]) rod(g, V(0.03,-0.03,0.032), V(0.03+q*0.012,0.07,0.034+q*0.006), 0.007, rubR, 8);
    const f = pouch(-66, 0.115, 0.15, 0.062);                                                   // left: screwdriver, chisel
    rod(f, V(0.03,-0.03,-0.024), V(0.03,0.028,-0.024), 0.005, metal, 8); rod(f, V(0.03,0.02,-0.024), V(0.034,0.085,-0.024), 0.013, hickory, 10);
    rod(f, V(0.028,-0.03,0.024), V(0.028,0.07,0.024), 0.011, rubR, 10); A(ell(0.012,0.008,0.012,10,6), blk, 0.028, 0.072, 0.024, f);
    const tm = onEll(A(rbox(0.036, 0.062, 0.062, 0.01), amber, 0,0,0, H), BX, BZ, 36, 0.03, 0.018); // tape measure
    onEll(A(C(0.02, 0.006, 14).rotateZ(Math.PI/2), blk, 0,0,0, H), BX, BZ, 36, 0.032, 0.038);
    const b = pouch(140, 0.10, 0.12, 0.045), c = pouch(-140, 0.10, 0.12, 0.045);
    for(const g2 of [b, c]) A(rbox(0.012, 0.055, 0.088, 0.005), leather, 0.045, -0.025, 0, g2); }

  // ---------- TORSO ----------
  const SP = J.spine, CH = J.chest;
  const spP = CFG.spine, chP = CFG.chest;
  const rAt = (P, y) => { for(let i=0;i<P.length-1;i++) if(y <= P[i+1][1] || i === P.length-2){ const t = Math.min(1, Math.max(0, (y-P[i][1])/(P[i+1][1]-P[i][1]))); return P[i][0] + (P[i+1][0]-P[i][0])*t; } };
  A(lathe([[0,spP[0][1]-0.005]].concat(spP, [[0,0.205]]), 28).scale(0.7,1,1), shirt, 0, 0, 0, SP);
  { const pts = [[0,-0.10]]; for(let i=0;i<=26;i++){ const y = chP[0][1] + (0.28-chP[0][1])*i/26; pts.push([rAt(chP, y), y]); } pts.push([0,0.286]);
    const g = lathe(pts, 40).scale(0.66,1,1), P = g.attributes.position;                        // chest, with the bust shaped into the shirt
    if(CFG.bust) for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if(x > 0) P.setX(i, x + CFG.bust*Math.exp(-(((y-0.075)/(y > 0.075 ? 0.075 : 0.05))**2))*Math.pow(Math.max(0, 1-(z/0.158)**2), 0.8)*Math.min(1, x/0.03)); }
    g.computeVertexNormals(); A(g, shirt, 0, 0, 0, CH); }
  // tape or trim lying on the torso surface: a band all round (gap degrees left open at the front)
  const shell = (P, y0, y1, out, gap, mat, parent, sx, n=5) => { const pts = [];
    for(let i=0;i<=n;i++){ const y = y0+(y1-y0)*i/n; pts.push(new THREE.Vector2(rAt(P,y)+out, y)); }
    return A(new THREE.LatheGeometry(pts, 40, Math.PI/2 + gap*D, Math.PI*2 - 2*gap*D).scale(sx,1,1), mat, 0, 0, 0, parent); };
  // point on the torso surface at height y, side offset z (dir 1 front, -1 back)
  const onT = (P, sx, y, z, out, dir=1) => { const r = rAt(P, y) + out; return V(dir*sx*Math.sqrt(Math.max(0.0004, r*r - z*z)), y, z); };
  // smooth ribbon through rows of points (each row runs across the width)
  const ribbon = (parent, rows, mat) => { const P = [], I = [], w = rows[0].length; rows.forEach(r => r.forEach(v => P.push(v.x, v.y, v.z)));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<w-1;j++){ const a = i*w+j, b = a+1, c = a+w, d = c+1; I.push(a,b,c, b,d,c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2), 2));
    g.setIndex(I); g.computeVertexNormals(); return A(g, mat, 0, 0, 0, parent); };
  // tape over the shoulder, from height yf at the front to yb at the back
  const brace = (z, w, mat, out, yf, yb) => { const rows = [], N = 14, top = 0.25;
    const row = (y, dir) => [-0.5,0,0.5].map(q => onT(chP, 0.66, y, z + q*w, out, dir));
    for(let i=0;i<=N;i++) rows.push(row(yf + (top-yf)*i/N, 1));
    for(let i=1;i<5;i++){ const a = rows[N], b = row(top, -1), t = i/5; rows.push(a.map((v,j) => v.clone().lerp(b[j], t).add(V(0, 0.016*Math.sin(t*Math.PI), 0)))); }
    for(let i=0;i<=N;i++) rows.push(row(top + (yb-top)*i/N, -1));
    ribbon(CH, rows, mat); };
  // orange-yellow vest over the grey jacket: two reflective bands, shoulder tapes, breast pockets; jacket collar turned down above it
  const GAP = 6;
  shell(spP, -0.03, 0.10, 0.014, GAP, jac, SP, 0.7);
  shell(chP, -0.095, 0.262, 0.013, GAP, jac, CH, 0.66, 12);
  shell(chP, -0.030, 0.014, 0.0165, GAP, silver, CH, 0.66, 3); shell(spP, 0.008, 0.052, 0.0175, GAP, silver, SP, 0.7, 3);
  for(const s of [-1,1]) brace(0.098*s, 0.040, silver, 0.0175, 0.012, 0.012);                    // shoulder tapes
  
  for(const y of [-0.034, 0.018]) shell(chP, y-0.002, y+0.002, 0.0165, GAP, jacD, CH, 0.66, 1);
  for(const s of [-1,1]){
    const ed = (P, sx, ys, out) => ys.map(y => { const r = rAt(P,y)+out; return V(sx*r*Math.cos(GAP*D), y, s*r*Math.sin(GAP*D)); });
    A(tube(ed(spP, 0.7, [-0.03,0,0.04,0.075,0.095], 0.015), 0.0066, 12, 6), jacD, 0,0,0, SP);
    A(tube(ed(chP, 0.66, [-0.092,-0.03,0.04,0.1,0.15,0.19,0.232,0.262], 0.014), 0.0066, 20, 6), jacD, 0,0,0, CH);
    const pk = (P, sx, ys, o, mat, par) => ribbon(par, ys.map((y,i) => [0.062,0.085,0.108,0.128].map(z => onT(P, sx, y, z*s, o + (i ? 0.002 : 0)))), mat);
    pk(spP, 0.7, [0.07,0.06,0.052], 0.0175, jacD, SP);                                          // hand pocket welt
    A(rbox(0.012, 0.062, 0.044, 0.005), grD, 0.078, 0.246, 0.060*s, CH).rotation.set(0.45*s, -0.5*s, 0.85);  // collar points
    if(s > 0) for(const y of [-0.06, 0.06, 0.12, 0.18]){ const r = rAt(chP,y)+0.017; A(ell(0.004,0.0065,0.0065,8,6), metal, 0.66*r*Math.cos((GAP+3.5)*D), y, r*Math.sin((GAP+3.5)*D), CH); }
  }
  A(new THREE.LatheGeometry([[0.072,0.25],[0.094,0.252],[0.096,0.266],[0.084,0.292],[0.074,0.294]].map(q => new THREE.Vector2(...q)), 28, Math.PI/2 + 34*D, Math.PI*2 - 68*D), grD, -0.004, 0, 0, CH);
  A(new THREE.TorusGeometry(0.076, 0.009, 8, 24).rotateX(Math.PI/2).scale(0.95,1,1), team, 0, 0.274, 0, CH); // crew neck

  // ---------- NECK and HEAD ----------
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95,1,1), skin, 0, 0, 0, J.neck);
  const HD = J.head;
  // head: cranium and jaw blended into one smooth surface (distance from the middle of the head, per direction)
  const HC = V(0.018, 0.064, 0), EL = [[0.008,0.088,0.098,0.112,0.079],[0.026,0.036,0.074,0.076,CFG.jawZ]];
  const headR = d => { let t = 0; for(const [cx,cy,rx,ry,rz] of EL){ const ox=(HC.x-cx)/rx, oy=(HC.y-cy)/ry, dx=d.x/rx, dy=d.y/ry, dz=d.z/rz;
    const a = dx*dx+dy*dy+dz*dz, b = ox*dx+oy*dy, q = ox*ox+oy*oy-1; t += Math.pow((-b + Math.sqrt(b*b - a*q))/a, 16); } return Math.pow(t, 1/16); };
  { const g = new THREE.SphereGeometry(1, 36, 28), P = g.attributes.position, d = new THREE.Vector3();
    for(let i=0;i<P.count;i++){ d.fromBufferAttribute(P, i).normalize(); const r = headR(d); P.setXYZ(i, HC.x + d.x*r, HC.y + d.y*r, d.z*r); }
    g.computeVertexNormals(); A(g, skin, 0, 0, 0, HD); }
  A(ell(0.024, 0.021, 0.034, 18, 12), skin, 0.069, -0.012, 0, HD);                              // chin
  const faceX = (y, z) => { let lo = HC.x, hi = 0.14; const v = new THREE.Vector3();
    for(let i=0;i<24;i++){ const x = (lo+hi)/2; v.set(x-HC.x, y-HC.y, z); const L = v.length(); if(L < headR(v.divideScalar(L))) lo = x; else hi = x; } return lo; };
  for(const s of [-1,1]){
    A(ell(0.017, 0.028, 0.009, 12, 8), skin, -0.004, 0.066, 0.079*s, HD);                       // ears
    A(ell(0.009, 0.017, 0.004, 8, 6), skinD, -0.001, 0.066, 0.086*s, HD);
    const ex = faceX(0.077, 0.034);
    A(ell(0.009, 0.0125, 0.0165, 14, 10), eyeW, ex-0.001, 0.077, 0.034*s, HD);                  // eyes
    A(ell(0.005, 0.0095, 0.0092, 12, 8), iris, ex+0.0052, 0.0765, 0.033*s, HD);
    A(ell(0.003, 0.0055, 0.0055, 10, 8), pupil, ex+0.0087, 0.0765, 0.033*s, HD);
    A(ell(0.0014, 0.0022, 0.0022, 6, 5), eyeW, ex+0.0112, 0.0795, 0.031*s, HD);                 // catch-light
    A(tube([0.017, 0.033, 0.05].map((z,i) => V(faceX(CFG.browY, z)+0.003, CFG.browY + [-0.001,0.004,-0.001][i], z*s)), CFG.browR, 8, 6), hair, 0, 0, 0, HD); // brows
    A(tube([0.018, 0.034, 0.05].map((z,i) => V(faceX(0.089, z)+0.0035, 0.087 + [-0.002,0.0035,-0.002][i], z*s)), CFG.lidR, 8, 6), CFG.lash ? pupil : skinD, 0, 0, 0, HD); // upper lids
  }
  A(ell(0.013, 0.026, 0.0095, 12, 8), skin, 0.101, 0.06, 0, HD).rotation.z = 0.28;              // nose
  A(ell(0.0135, 0.0115, 0.0145*CFG.nose, 12, 8), skin, 0.109, 0.043, 0, HD);
  A(ell(0.0752, 0.050, 0.0685, 18, 10), stub, 0.0262, 0.008, 0, HD); A(ell(0.026, 0.0215, 0.034, 14, 8), stub, 0.0702, -0.012, 0, HD);       // stubble on the jaw
  A(tube([-0.026,-0.014,0,0.014,0.026].map(z => V(faceX(0.024, z)+0.001, 0.0235 - 6*z*z, z)), 0.0050, 14, 6), stub, 0, 0, 0, HD);
  A(tube([-0.027,-0.015,0,0.015,0.027].map(z => { const y = 0.0075 + 13*z*z; return V(faceX(y, z)+0.0025, y, z); }), 0.0034, 14, 6), lip, 0, 0, 0, HD); // smile
  A(new THREE.SphereGeometry(1, 18, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.4*Math.PI).scale(0.102, 0.116, 0.083), hair, 0.006, 0.088, 0, HD);
  for(const s of [-1,1]){ const m = A(ell(0.0125, 0.0115, 0.028, 12, 8), hair, 0.1045, 0.026, 0.018*s, HD); m.rotation.set(0.34*s, -0.42*s, 0); }        // moustache
  // carpenter's pencil behind the right ear
  rod(HD, V(-0.055,0.088,0.088), V(0.075,0.074,0.091), 0.0052, hat2, 6); rod(HD, V(0.075,0.074,0.091), V(0.092,0.072,0.0915), 0.0052, wood[2], 6, 0.0012); A(ell(0.006,0.0055,0.0055,8,6), rubR, -0.056, 0.088, 0.088, HD);
  // sideburns
  for(const s of [-1,1]){
    A(ell(0.016, 0.034, 0.008, 12, 8), hair, 0.016, 0.066, 0.073*s, HD);                        // sideburns
  }
  // hard hat: dome, ridges, brim with a front peak, team stripe and band
  const HT = new THREE.Group(); HT.name = 'hat'; HD.add(HT); HT.position.set(0.004, 0.118, 0); HT.rotation.z = 0.05;
  A(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI*2, 0, Math.PI/2).scale(0.143, 0.128, 0.126), hat, 0, 0.004, 0, HT);
  const brim = kk => { const o = []; for(let i=0;i<32;i++){ const a = i/32*Math.PI*2, c = Math.cos(a), q = Math.max(0, c); o.push([(0.158*c + 0.05*q*q)*kk, 0.143*Math.sin(a)*kk]); } return o; };
  plate(brim(1), -0.006, 0.007, hat, HT, 0.004);
  A(lathe([[0.99,-0.0],[1.035,0.002],[1.02,0.028],[0.975,0.03]], 32).scale(0.143, 1, 0.126), team, 0, 0.007, 0, HT);
  const ridge = (z, w, h, mat, a0, a1) => { const c = Math.sqrt(1 - (z/0.126)**2), o = [], n = [];
    for(let i=0;i<=20;i++){ const a = (a0 + (a1-a0)*i/20)*D; o.push([0.143*c*Math.cos(a) + h*Math.cos(a), 0.004 + 0.128*c*Math.sin(a) + h*Math.sin(a)]); n.push([0.132*c*Math.cos(a), 0.004 + 0.117*c*Math.sin(a)]); }
    return extrude(o.concat(n.reverse()), w, mat, z, HT, 0.003); };
  ridge(0, 0.034, 0.009, team, 14, 166); for(const s of [-1,1]) ridge(0.052*s, 0.014, 0.007, hatD, 18, 162);

  // ---------- ARMS and HANDS ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 16, 10), jac, -0.012, 0, 0.08*s, CL);
    A(lathe([[0.0004,-0.345],[0.03,-0.336],[0.046,-0.31],[0.0535,-0.26],[0.056,-0.19],[0.054,-0.13],[0.0004,-0.12]], 18).scale(1,1,0.96), gr, 0, 0, 0, UA);
    A(lathe([[0.05,-0.182],[0.061,-0.18],[0.062,-0.166],[0.0605,-0.1],[0.0595,-0.05],[0.056,-0.01],[0.045,0.018],[0.025,0.034],[0.0004,0.038]], 20).scale(1,1,0.96), sleeve, 0, 0, 0, UA); // short sleeve
    A(lathe([[0.0605,-0.164],[0.0645,-0.162],[0.0645,-0.108],[0.0605,-0.106]], 20).scale(1,1,0.96), team, 0, 0, 0, UA);   // team armband
    A(capsule(LFA/k - 0.03, 0.0445, 0.031, 18, [[0.0465,-0.06],[0.040,-0.15]]).scale(1,1,0.95), skin, 0, 0, 0, FAr);
    A(lathe([[0.040,-0.074],[0.0545,-0.072],[0.0565,-0.058],[0.0555,-0.034],[0.0525,-0.012],[0.036,-0.010]], 20).scale(1,1,0.96), gr, 0, 0, 0, FAr);   // sleeve rolled to below the elbow
    for(const y of [-0.066, -0.040]) A(new THREE.TorusGeometry(0.0555, 0.0024, 5, 20).rotateX(Math.PI/2).scale(1,1,0.96), grD, 0, y, 0, FAr);
    onLimb(A(ell(0.008, 0.04, 0.032, 12, 8), grD, 0, 0, 0, FAr), s, -90, -0.006, 0.0465);                               // elbow patch
    A(lathe([[0.028,-0.275],[0.0345,-0.272],[0.0355,-0.24],[0.03,-0.238]], 16), cotton, 0, 0, 0, FAr);                 // knitted glove wrist
    A(lathe([[0.034,-0.262],[0.0362,-0.261],[0.0362,-0.255],[0.034,-0.254]], 16), cottonD, 0, 0, 0, FAr);
    A(new THREE.TorusGeometry(0.058, 0.004, 5, 22).rotateX(Math.PI/2), jacD, 0, -0.022, 0, UA).rotation.x = 0.45*s;   // armhole binding
    // hand
    A(rbox(0.066, 0.088, 0.032, 0.014), hand, 0, -0.050, 0, HA); A(ell(0.043, 0.054, 0.0205, 16, 12), hand, 0, -0.054, 0, HA); A(ell(0.033, 0.03, 0.032, 14, 10), hand, 0, 0, 0, HA);
    A(new THREE.CylinderGeometry(0.031, 0.034, 0.04, 14).scale(1,1,0.75), hand, 0, -0.004, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), hand, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), hand, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), hand, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.8, r*0.9, 0.003, 8, 6), handD, 0, -0.002, r*0.9*s, J[p+f]);                      // knuckles
    }
    A(capsule(0.04, 0.012, 0.0115, 10), hand, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), hand, 0, 0, 0, J[p+'thumb2']);
  }

  // ---------- LEGS and BOOTS ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH/k, 0.088, 0.062, 18, [[0.09,-0.09],[0.082,-0.22],[0.071,-0.33]]).scale(1,1,0.93), trouser, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.05,0.083],[-0.2,0.078],[-0.38,0.062]], 0.007, 0.004, trouserD);
    A(capsule(0.23, 0.062, 0.055, 16, [[0.062,-0.08],[0.058,-0.17]]).scale(1,1,0.95), trouser, 0, 0, 0, SH);
    A(ell(0.038, 0.085, 0.043, 14, 10), trouser, -0.022, -0.115, 0, SH);
    A(lathe([[0.052,-0.338],[0.0705,-0.336],[0.0715,-0.315],[0.0705,-0.25],[0.071,-0.17],[0.068,-0.11],[0.058,-0.08]], 20).scale(1.12,1,1), trouser, 0, 0, 0, SH);  // straight leg over the ankle boot
    A(lathe([[0.070,-0.334],[0.0732,-0.332],[0.0732,-0.316],[0.070,-0.314]], 20).scale(1.12,1,1), trouserD, 0, 0, 0, SH);
    limbSeam(SH, s, 0, [[-0.02,0.059],[-0.08,0.062],[-0.14,0.074]], 0.007, 0.004, trouserD);
    onLimb(A(rbox(0.007, 0.075, 0.06, 0.003), trouserD, 0,0,0, TH), s, 62, -0.045, 0.088);      // front pocket
    A(rbox(0.008, 0.10, 0.07, 0.003), trouserD, 0.058, -0.015, 0, SH);                          // knee patch
    // safety boot shaft (moves with the shin): padded collar, creases at the ankle, back seam
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.051,-0.37],[0.054,-0.31],[0.061,-0.24],[0.067,-0.18],[0.068,-0.155],[0.0004,-0.15]], 20).scale(1.12, 1, 1), bootM, 0, 0, 0, SH);
    for(const [y,r] of [[-0.362,0.0515],[-0.345,0.0525],[-0.326,0.0535]]) A(new THREE.TorusGeometry(r, 0.0042, 6, 20).rotateX(Math.PI/2).scale(1.12,1,1), bootM, 0, y, 0, SH).rotation.z = 0.10;
    A(rbox(0.006, 0.05, 0.012, 0.002), bootD, -0.058, -0.372, 0, SH).rotation.z = 0.07;
    A(ell(0.066, 0.045, 0.05, 16, 10), bootM, 0.0, -0.004, 0, FT);
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    const hw = x => x < -0.05 ? 0.041 : x < 0.06 ? 0.045 : 0.05;
    for(let i=0;i<5;i++){ const x = -0.058 + i*0.05; A(rbox(0.016, 0.006, 2*hw(x)*1.05 + 0.004, 0.002), sole, x, -0.092, 0, FT); } // tread lugs
    // toe box
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.05, 0.0), -0.027, -0.013, sole, TO, 0.003);
    plate(grow(to, 1.025, 0.0), -0.016, -0.009, bootD, TO, 0.002);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootD, 0.078, 0.002, 0, TO);                   // toe cap
    for(let i=0;i<2;i++) A(rbox(0.016, 0.006, 0.104, 0.002), sole, 0.02 + i*0.05, -0.024, 0, TO);
  }


  // ---------- thicken each part around its own bone (joints stay put) ----------
  const BULK = CFG.bulk, sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + CFG.shoulderK*sstep(0.08, 0.235, y) - (CFG.shoulderK + 0.02)*sstep(0.235, 0.285, y);
  {
    root.updateMatrixWorld(true);
    const isJoint = o => o && o.name && J[o.name] === o;
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push(o); });
    const inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), S = new THREE.Matrix4();
    for(const m of meshes){
      let b = m.parent; while(b && !isJoint(b)) b = b.parent;
      const [kx, kz, ky] = BULK[b.name.replace(/^[lr]_/, '')] || BULK.hand;
      inv.copy(b.matrixWorld).invert(); rel.multiplyMatrices(inv, m.matrixWorld);
      S.makeScale(kx, ky || 1, kz);
      const g = m.geometry.clone(); g.applyMatrix4(rel); g.applyMatrix4(S);
      if(b === J.chest){ const P = g.attributes.position; for(let i=0;i<P.count;i++) P.setZ(i, P.getZ(i)*shoulderK(P.getY(i))); P.needsUpdate = true; g.computeVertexNormals(); }
      g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.quaternion.identity(); m.scale.set(1,1,1);
      (m.parent.name === 'hat' ? m.parent : b).add(m);
    }
    HT.position.set(0,0,0); HT.rotation.set(0,0,0);
    root.updateMatrixWorld(true);
  }

  // ---------- checked scarf (after the bulking, in chest space): shawl on the shoulders with a short point on the chest, coils, knot ----------
  { const st = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); }, FRX = 0.205, BKX = 0.172, FRY = 0.095;
    const shawl = (u, t) => { const ph = u*2*Math.PI, c = Math.cos(ph), s = Math.sin(ph), d = Math.abs(Math.atan2(s, c))/D;
      const fr = st(1 - d/62), bk = st((d - 125)/55), o = 1 - (1-t)*(1-t), rx = 0.088 + ((c > 0 ? FRX : BKX) - 0.088)*o, rz = 0.088 + (0.178 - 0.088)*o, fold = t*(0.0065*Math.sin(7*ph + 1) + 0.004*Math.sin(13*ph));
      const y0 = 0.322, y1 = 0.272 - FRY*fr - 0.055*bk;
      return V((rx + fold)*c, y0 + (y1 - y0)*Math.pow(t, 1.35 + 0.25*fr) + 0.012*Math.sin(t*Math.PI)*(1 - fr) + 0.5*fold, (rz + fold)*s*(1 - 0.22*fr*t)); };
    A(checked(26, 5, shawl), keff, 0, 0, 0, CH);
    for(let i=0;i<40;i++){ const u = i/40, a = shawl(u, 0.985), b = shawl(u, 0.9), d = a.clone().sub(b).normalize(); d.y -= 0.6; d.normalize(); rod(CH, a, a.clone().addScaledVector(d, 0.016 + 0.006*(i%3)), 0.0032, i%2 ? ivory : dark, 5); }   // tassels
    for(const [y, r, t, a, b] of [[0.316, 0.092, 0.025, 0.10, 0.13], [0.342, 0.084, 0.021, -0.12, -0.10]]){
      const m = A(checked(16, 6, (u, v) => { const p = u*2*Math.PI, q = -v*2*Math.PI, k = r + t*Math.cos(q)*(1 + 0.12*Math.sin(5*p)); return V(k*0.96*Math.cos(p), t*Math.sin(q), k*Math.sin(p)); }), keff, 0.008, y, 0, CH); m.rotation.set(a, 0, b); }
    A(checked(6, 4, (u, v) => V(0.028*Math.sin(v*Math.PI)*Math.cos(-u*2*Math.PI), -0.028*Math.cos(v*Math.PI), 0.034*Math.sin(v*Math.PI)*Math.sin(-u*2*Math.PI))), keff, 0.118, 0.298, 0.028, CH); }

  // ---------- claw hammer (slightly oversized so it reads from far away) ----------
  const put = (name, joint, m) => { const g = new THREE.Group(); g.name = name; const q = new THREE.Vector3();
    new THREE.Matrix4().copy(J[joint].matrixWorld).invert().multiply(m).decompose(g.position, g.quaternion, q); J[joint].add(g); root.updateMatrixWorld(true); return g; };
  { const u = V(...HAM.U).normalize(), y = V(-1, 0.2, 0.05); y.sub(u.clone().multiplyScalar(y.dot(u))).normalize();
    const m = new THREE.Matrix4().makeBasis(u, y, new THREE.Vector3().crossVectors(u, y)); m.setPosition(V(...HAM.G));
    const T = put('tool', 'r_hand', m);                      // local x = up the handle, -y = the way it strikes
    rod(T, V(-0.095,0,0), V(0.33,0,0), 0.0165, hickory, 12, 0.0145);
    rod(T, V(-0.10,0,0), V(0.075,0,0), 0.0185, blk, 12); A(ell(0.012,0.021,0.021,12,8), hickory, -0.10, 0, 0, T);
    A(rbox(0.062, 0.062, 0.05, 0.008), steel, 0.345, 0, 0, T);                                   // eye
    rod(T, V(0.345,-0.02,0), V(0.345,-0.075,0), 0.021, steel, 14);
    rod(T, V(0.345,-0.07,0), V(0.345,-0.112,0), 0.032, steel, 16);                               // face
    rod(T, V(0.345,-0.108,0), V(0.345,-0.116,0), 0.028, metal, 16);
    frustum([[0.317,0.025],[0.373,0.025],[0.373,-0.025],[0.317,-0.025]], [[0.338,0.025],[0.348,0.025],[0.348,-0.025],[0.338,-0.025]], 0.028, 0.118, steel, T); // wedge peen
    A(rbox(0.012, 0.03, 0.026, 0.003), hickory, 0.378, 0, 0, T); }
  // ---------- planks on the left shoulder ----------
  { const a = PLANK.tilt*D, m = new THREE.Matrix4().makeRotationZ(a); m.setPosition(V(0, PLANK.y, PLANK.z));
    const L = put('load', 'l_clavicle', m);
    const len = [1.95, 1.8, 1.9], dx = [0.0, 0.06, -0.05];
    for(let i=0;i<PLANK.n;i++){ const y = PLANK.t*(i+0.5), z = [0,0.004,-0.003][i];
      A(rbox(len[i], PLANK.t-0.003, PLANK.w, 0.004), wood[i], dx[i], y, z, L);
      for(const e of [-1,1]) A(rbox(0.006, PLANK.t-0.008, PLANK.w-0.008, 0.002), endW, dx[i]+e*len[i]/2, y, z, L);
      for(const e of [-1,1]) for(const h of [-0.35,0.05,0.4]) A(rbox(0.36, 0.004, 0.003, 0.001), grain, dx[i]+h*len[i]*0.9, y+0.004*e, z+e*PLANK.w/2, L); }
    for(const [x,z,l] of [[-0.6,0.04,0.5],[-0.35,-0.045,0.6],[0.55,0.03,0.5],[0.35,-0.03,0.4],[0.72,-0.05,0.3]]) A(rbox(l, 0.003, 0.005, 0.001), grain, dx[2]+x, PLANK.t*3, z, L);
    for(const [x,z] of [[-0.75,-0.02],[0.62,0.0],[-0.2,0.05]]) A(C(0.012,0.003,10), endW, dx[2]+x, PLANK.t*3, z, L);  // knots
  }
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
