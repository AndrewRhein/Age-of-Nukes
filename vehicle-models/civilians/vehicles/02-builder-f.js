// Construction worker (woman): yellow hard hat over a ponytail, hi-vis T-shirt, tool belt, work gloves, pushing a
// wheelbarrow of bricks ('load', carried by the right hand; its wheel is 'wheel_1'). +X front, +Y up, +Z her right.
(function(){
const D = Math.PI / 180;
const CFG = {id:'builder-f', name:'Construction Worker', role:'Villager: wheels bricks to the building site',
  k:0.95, hipY:0.915, shoulderZ:0.172, jawZ:0.062, nose:0.9, browY:0.105, browR:0.0036, lidR:0.0034, lash:true, shoulderK:0.2, bust:0.034,
  spine:[[0.16,-0.13],[0.154,-0.06],[0.142,0.03],[0.140,0.09],[0.11,0.2]],
  chest:[[0.143,-0.095],[0.152,-0.02],[0.163,0.07],[0.166,0.14],[0.160,0.19],[0.142,0.232],[0.106,0.262],[0.07,0.28]],
  bulk:{hips:[1.2,1.14], spine:[1.12,1.0], chest:[1.19,1.0], neck:[0.98,0.96], head:[1.12,1.12,1.12], clavicle:[1.05,1.25],
    upperarm:[1.0,1.0], forearm:[1.0,1.0], hand:[1,1], thigh:[1.16,1.14], shin:[1.08,1.08], foot:[1.08,1.1], toes:[1.08,1.1]}};
const GR = {x:0.24, y:0.80, z:0.325, slope:-0.30, zf:0.115, xf:1.52};   // barrow rails: grip point, slope, front end
const railY = x => GR.y + GR.slope*(x - GR.x), railZ = x => GR.z + (GR.zf - GR.z)*(x - GR.x)/(GR.xf - GR.x);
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
  J.hips.rotation.set(0, 0, -5*D); J.spine.rotation.set(0, 0, -5*D); J.chest.rotation.set(0, 0, -4*D);
  J.neck.rotation.set(0, -4*D, 5*D); J.head.rotation.set(0, -8*D, 6*D);
  root.updateMatrixWorld(true);
  leg(-1, 0.20, -0.10, 4, 0, V(1, 0, -0.08)); leg(1, -0.27, 0.11, -6, 28, V(1, 0, 0.08));
  for(const s of [-1,1]){ fist(s, FIST, [62, 34, 34]);
    grip(s, V(GR.x, GR.y, GR.z*s), V(1, GR.slope, s*(GR.zf-GR.z)/(GR.xf-GR.x)), V(0.12, -1, 0), V(-1, 0, 0.75*s)); }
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
  id:CFG.id, name:CFG.name, nation:'United States', role:CFG.role, skeleton:SKEL,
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
  const sole = M(0x3a2c20, sm()), eyeW = M(0xf6f4ee, sm({roughness:0.5})), pupil = M(0x1c1410, sm({roughness:0.3}));
  const lime = M(0xc9ee2a, sm({roughness:0.85})), orange = M(0xf4661a, two()), hat = paint(0xffc81e, sm({roughness:0.55}));
  const shirt = lime, sleeve = lime, sleeveTrim = orange, trouser = paint(0x5b5348, sm()), trouserD = paint(0x423b33, sm());
  const skin = paint(0x9a6240, sm({roughness:0.78})), skinD = paint(0x74452b, sm()), hand = paint(0xe0913a, sm()), handD = paint(0x9c5c22, sm()), lip = M(0x8c2f2c, sm());
  const hair = paint(0x2a1a14, sm()), iris = M(0x5a3218, sm());
  const bootM = paint(0x9a6335, sm()), bootD = paint(0x6f4525, sm()), lace = M(0xe6d6b0, sm());
  const rubR = M(0xc2331f, sm()), wood = paint(0xcf9a55, sm()), tyre = M(0x222222, sm()), steel = M(0x5c6265, sm({roughness:0.5}));
  const brick = [paint(0xb5482e), paint(0xa23c26), paint(0xc65a3a)], floorM = M(0x34383a);
  const A = add, uni = trouser;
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
  A(rbox(0.008, 0.10, 0.012, 0.003), trouserD, 0.114, -0.025, 0.0, H);                         // fly seam
  for(const s of [-1,1]) onEll(A(rbox(0.012, 0.075, 0.075, 0.006), trouserD, 0,0,0, H), 0.112, 0.162, 180 + 32*s, -0.035, 0.004); // back pockets
  const BX = 0.125, BZ = 0.176;                                                                 // belt ellipse
  A(lathe([[0.17,0.012],[0.18,0.014],[0.18,0.064],[0.17,0.066]], 28).scale(0.7,1,1), leather, -0.004, 0, 0, H);
  for(const y of [0.017, 0.061]) A(lathe([[0.1795,y-0.002],[0.1825,y],[0.1795,y+0.002]], 28).scale(0.7,1,1), leatherD, -0.004, 0, 0, H);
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
  { const g = pouch(58, 0.10, 0.135, 0.055);
    for(const q of [-1,1]) rod(g, V(0.026,-0.03,0.022), V(0.026+q*0.012,0.065,0.024+q*0.006), 0.0065, rubR, 8);
    rod(g, V(0.026,-0.03,-0.024), V(0.026,0.02,-0.024), 0.005, metal, 8); rod(g, V(0.026,0.015,-0.024), V(0.028,0.075,-0.024), 0.012, orange, 10);
    const f = pouch(-58, 0.10, 0.135, 0.055);
    A(rbox(0.05, 0.004, 0.06, 0.0015), metal, 0.026, 0.045, 0, f).rotation.z = Math.PI/2; rod(f, V(0.026,-0.03,0), V(0.026,0.03,0), 0.008, wood, 8); // putty knife
    onEll(A(rbox(0.034, 0.056, 0.056, 0.01), hat, 0,0,0, H), BX, BZ, -28, 0.03, 0.017); onEll(A(C(0.018, 0.006, 14).rotateZ(Math.PI/2), blk, 0,0,0, H), BX, BZ, -28, 0.032, 0.036);
    for(const t of [142, -142]){ const b = pouch(t, 0.09, 0.11, 0.04); A(rbox(0.012, 0.05, 0.08, 0.005), leather, 0.04, -0.022, 0, b); } }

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
  shell(spP, 0.0, 0.056, 0.003, 0, orange, SP, 0.7, 2); shell(spP, 0.011, 0.045, 0.0055, 0, silver, SP, 0.7, 2);
  for(const s of [-1,1]){ brace(0.095*s, 0.042, orange, 0.004, 0.17, -0.09); brace(0.095*s, 0.025, silver, 0.007, 0.17, -0.09); }   // tape over the shoulders
  // team-colour neckerchief: roll, point at the front, knot and tails at the back
  A(new THREE.TorusGeometry(0.076, 0.019, 10, 26).rotateX(Math.PI/2).scale(1.0,1,1.06), team, 0.004, 0.277, 0, CH);
  { const rows = [], back = []; for(let i=0;i<=10;i++){ const t = i/10, w = [-1,-0.66,-0.33,0,0.33,0.66,1];
      const y = 0.262 - 0.118*t; rows.push(w.map(q => onT(chP, 0.66, y + 0.012*q*q*(1-t), q*(0.075*(1-t) + 0.003), 0.009 + 0.012*t)));
      const yb = 0.262 - 0.055*t; back.push(w.map(q => onT(chP, 0.66, yb, -q*(0.07*(1-t) + 0.003), 0.008, -1))); }
    ribbon(CH, rows, team); ribbon(CH, back, team);
    A(ell(0.02,0.017,0.022,12,8), team, 0.088, 0.268, 0, CH); }                                  // knot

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
  A(tube([-0.027,-0.015,0,0.015,0.027].map(z => { const y = 0.0075 + 13*z*z; return V(faceX(y, z)+0.0015, y, z); }), 0.0032, 14, 6), lip, 0, 0, 0, HD); // smile
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI*0.52, Math.PI*1.04, 0.25*Math.PI, 0.42*Math.PI).scale(0.105, 0.118, 0.085), hair, 0.006, 0.088, 0, HD);
  for(const s of [-1,1]) A(ell(0.011, 0.032, 0.007, 10, 8), hair, 0.03, 0.094, 0.077*s, HD);     // hair in front of the ears
  A(ell(0.006, 0.0042, 0.016, 12, 8), lip, faceX(0.007, 0)+0.0005, 0.0065, 0, HD);              // lower lip
  for(const s of [-1,1]) A(ell(0.004,0.004,0.004,8,6), metal, 0.0, 0.036, 0.083*s, HD);         // ear studs
  // ponytail through the back of the hat
  A(new THREE.TorusGeometry(0.021, 0.009, 8, 14).rotateY(Math.PI/2), team, -0.112, 0.078, 0, HD).rotation.z = 0.2;
  { const pts = [[-0.085,0.078,0.018],[-0.125,0.082,0.026],[-0.158,0.062,0.034],[-0.178,0.022,0.037],[-0.186,-0.024,0.035],[-0.184,-0.07,0.029],[-0.174,-0.112,0.019],[-0.160,-0.145,0.007]];
    for(let i=0;i<pts.length-1;i++){ const a = pts[i], b = pts[i+1]; rod(HD, V(a[0],a[1],0), V(b[0],b[1],0), a[2], hair, 12, b[2]); A(ell(b[2],b[2],b[2],12,8), hair, b[0], b[1], 0, HD); } }
  // hard hat: dome, ridges, brim with a front peak, team stripe and band
  const HT = new THREE.Group(); HT.name = 'hat'; HD.add(HT); HT.position.set(0.004, 0.118, 0); HT.rotation.z = 0.05;
  A(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI*2, 0, Math.PI/2).scale(0.143, 0.128, 0.126), hat, 0, 0.004, 0, HT);
  const brim = kk => { const o = []; for(let i=0;i<32;i++){ const a = i/32*Math.PI*2, c = Math.cos(a), q = Math.max(0, c); o.push([(0.158*c + 0.05*q*q)*kk, 0.143*Math.sin(a)*kk]); } return o; };
  plate(brim(1), -0.006, 0.007, hat, HT, 0.004);
  A(lathe([[0.99,-0.0],[1.035,0.002],[1.02,0.028],[0.975,0.03]], 32).scale(0.143, 1, 0.126), team, 0, 0.007, 0, HT);
  const ridge = (z, w, h, mat, a0, a1) => { const c = Math.sqrt(1 - (z/0.126)**2), o = [], n = [];
    for(let i=0;i<=20;i++){ const a = (a0 + (a1-a0)*i/20)*D; o.push([0.143*c*Math.cos(a) + h*Math.cos(a), 0.004 + 0.128*c*Math.sin(a) + h*Math.sin(a)]); n.push([0.132*c*Math.cos(a), 0.004 + 0.117*c*Math.sin(a)]); }
    return extrude(o.concat(n.reverse()), w, mat, z, HT, 0.003); };
  ridge(0, 0.052, 0.009, team, 14, 166); for(const s of [-1,1]) ridge(0.052*s, 0.014, 0.007, hat, 18, 162);

  // ---------- ARMS and HANDS ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 16, 10), sleeve, -0.012, 0, 0.08*s, CL);
    A(lathe([[0.0004,-0.34],[0.028,-0.329],[0.04,-0.3],[0.047,-0.2],[0.05,-0.13],[0.0004,-0.12]], 16).scale(1,1,0.95), skin, 0, 0, 0, UA);
    A(lathe([[0.05,-0.182],[0.061,-0.18],[0.062,-0.166],[0.0605,-0.1],[0.0595,-0.05],[0.056,-0.01],[0.045,0.018],[0.025,0.034],[0.0004,0.038]], 20).scale(1,1,0.96), sleeve, 0, 0, 0, UA); // short sleeve
    A(lathe([[0.061,-0.183],[0.064,-0.181],[0.064,-0.168],[0.061,-0.166]], 20).scale(1,1,0.96), sleeveTrim, 0, 0, 0, UA);
    A(capsule(LFA/k, 0.042, 0.029, 16, [[0.045,-0.06],[0.039,-0.14]]).scale(1,1,0.94), skin, 0, 0, 0, FAr);
    A(lathe([[0.0585,-0.142],[0.0655,-0.14],[0.0645,-0.092],[0.058,-0.09]], 20).scale(1,1,0.96), team, 0, 0, 0, UA);  // team armband
    A(lathe([[0.03,-0.262],[0.036,-0.262],[0.045,-0.2],[0.043,-0.196],[0.032,-0.2]], 18), hand, 0, 0, 0, FAr);          // glove gauntlet
    A(lathe([[0.043,-0.206],[0.047,-0.204],[0.0465,-0.194],[0.042,-0.193]], 18), handD, 0, 0, 0, FAr);
    A(rbox(0.066, 0.055, 0.006, 0.003), handD, 0, -0.05, 0.0155*s, HA);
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
    A(lathe([[0.056,-0.285],[0.066,-0.283],[0.067,-0.262],[0.063,-0.2],[0.058,-0.15]], 18).scale(1.08,1,1), trouser, 0, 0, 0, SH); // leg opening
    A(lathe([[0.0655,-0.286],[0.0695,-0.284],[0.0695,-0.258],[0.0655,-0.256]], 18).scale(1.08,1,1), trouserD, 0, 0, 0, SH);        // turned-up cuff
    limbSeam(SH, s, 0, [[-0.02,0.059],[-0.14,0.058],[-0.26,0.064]], 0.007, 0.004, trouserD);
    onLimb(A(rbox(0.012, 0.11, 0.085, 0.005), trouserD, 0,0,0, TH), s, 0, -0.24, 0.079);        // thigh pocket
    onLimb(A(rbox(0.012, 0.032, 0.092, 0.005), trouser, 0,0,0, TH), s, 0, -0.18, 0.084);
    A(rbox(0.012, 0.11, 0.08, 0.005), trouserD, 0.057, -0.02, 0, SH);                           // knee pad
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.05,-0.31],[0.052,-0.245],[0.053,-0.232],[0.0004,-0.231]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.054,-0.25],[0.0565,-0.245],[0.0565,-0.232],[0.054,-0.228]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH); // padded collar
    A(rbox(0.01, 0.15, 0.032, 0.004), bootD, 0.057, -0.315, 0, SH);                  // tongue / lace panel
    for(let i=0;i<5;i++){ const y = -0.375 + i*0.027;
      for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.04, 0.0012), lace, 0.063, y, 0, SH); l.rotation.x = k*0.5; }
      for(const k of [-1,1]) add(C(0.0035, 0.008, 6), metal, 0.058, y, 0.021*k, SH).rotation.x = Math.PI/2; }
    A(new THREE.TorusGeometry(0.012, 0.003, 4, 10), bootD, -0.063, -0.226, 0, SH).rotation.y = Math.PI/2;
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    const sn = V(0.573, 0.819, 0), sd = Math.atan2(-0.07, 0.1);
    const tg = A(rbox(0.115, 0.006, 0.03, 0.002), bootD, 0.1 + sn.x*0.002, -0.015 + sn.y*0.002, 0, FT); tg.rotation.z = sd;   // tongue
    for(const t of [0.12, 0.38, 0.64, 0.88]){ const x = 0.05 + 0.1*t + sn.x*0.006, y = 0.02 - 0.07*t + sn.y*0.006;
      for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.042, 0.0012), lace, x, y, 0, FT); l.rotation.set(k*0.5, 0, sd, 'ZYX'); }
      for(const k of [-1,1]) add(C(0.0032, 0.006, 6), metal, x - sn.x*0.002, y - sn.y*0.002, 0.021*k, FT).rotation.x = Math.PI/2; }
    for(const k of [-1,1]){ const l = A(rbox(0.004, 0.03, 0.004, 0.0015), lace, 0.05, 0.016, 0.012*k, FT); l.rotation.set(0, 0, 0.5); }
    A(rbox(0.008, 0.006, 0.03, 0.002), lace, 0.048, 0.03, 0, FT);                    // bow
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

  // ---------- wheelbarrow of bricks ----------
  const L = new THREE.Group(); L.name = 'load';
  { const inv = new THREE.Matrix4().copy(J.r_hand.matrixWorld).invert(), q = new THREE.Vector3(); inv.decompose(L.position, L.quaternion, q); J.r_hand.add(L); root.updateMatrixWorld(true); }
  const P = (x, s, dy=0) => V(x, railY(x) + dy, railZ(x)*s);
  const beam = (a, b, w, h, mat, up) => { const d = b.clone().sub(a); return strap(L, a, b, w, h, mat, up || V(0,1,0)); };
  for(const s of [-1,1]){
    rod(L, P(0.12, s), P(0.40, s), 0.0165, wood, 12);                                            // round grip end
    rod(L, P(0.13, s), P(0.35, s), 0.0185, blk, 12); A(ell(0.014,0.02,0.02,12,8), blk, 0.13, railY(0.13), railZ(0.13)*s, L);
    beam(P(0.38, s), P(GR.xf, s), 0.04, 0.046, wood);                                            // timber rail
    // leg: down from the rail, foot, and brace
    const a = P(0.76, s, -0.01), f = V(0.72, 0.13, railZ(0.76)*s + 0.015*s), b = P(1.06, s, -0.01);
    rod(L, a, f, 0.013, steel, 8); rod(L, b, f, 0.011, steel, 8); A(rbox(0.09, 0.016, 0.05, 0.005), steel, f.x, f.y, f.z, L);
    // axle bracket
    const ax = V(1.44, 0.205, 0.085*s); beam(P(1.36, s, 0), ax, 0.03, 0.012, steel, V(0,0,1)); beam(P(1.50, s, 0), ax, 0.03, 0.012, steel, V(0,0,1));
    for(const x of [0.80, 1.18, 1.36, 1.49]) A(C(0.009, 0.01, 8), metal, x, railY(x)+0.026, railZ(x)*s, L);
  }
  rod(L, V(0.72,0.24,-0.25), V(0.72,0.24,0.25), 0.010, steel, 8);                                // cross bar between the legs
  beam(V(GR.xf, railY(GR.xf), -GR.zf-0.02), V(GR.xf, railY(GR.xf), GR.zf+0.02), 0.04, 0.046, wood); // nose bar
  // wheel
  const WH = new THREE.Group(); WH.name = 'wheel_1'; WH.position.set(1.44, 0.205, 0); L.add(WH);
  A(new THREE.TorusGeometry(0.158, 0.047, 12, 32), tyre, 0, 0, 0, WH);
  for(let i=0;i<20;i++){ const a = i/20*Math.PI*2, t = A(rbox(0.012, 0.022, 0.07, 0.003), tyre, Math.cos(a)*0.198, Math.sin(a)*0.198, 0, WH); t.rotation.z = a; }
  A(C(0.118, 0.05, 24).rotateX(Math.PI/2), hat, 0, 0, 0, WH); A(C(0.085, 0.058, 20).rotateX(Math.PI/2), steel, 0, 0, 0, WH);
  A(C(0.032, 0.12, 14).rotateX(Math.PI/2), hat, 0, 0, 0, WH); A(C(0.013, 0.2, 10).rotateX(Math.PI/2), metal, 0, 0, 0, WH);
  for(let i=0;i<5;i++){ const a = i/5*Math.PI*2; A(C(0.012, 0.062, 8).rotateX(Math.PI/2), blk, Math.cos(a)*0.058, Math.sin(a)*0.058, 0, WH); }
  // tray (team colour), rolled rim, risers under the front
  const TR = new THREE.Group(); L.add(TR); TR.position.set(0.95, railY(0.95)+0.062, 0); TR.rotation.z = -9*D;
  const tb = [[-0.27,-0.21],[0.20,-0.17],[0.20,0.17],[-0.27,0.21]], tt = [[-0.36,-0.325],[0.43,-0.285],[0.43,0.285],[-0.36,0.325]];
  frustum(tb, tt, 0, 0.21, team, TR);
  plate(tt.map(([x,z]) => [x*0.96, z*0.95]), 0.205, 0.214, floorM, TR, 0.002);
  for(let i=0;i<4;i++){ const a = tt[i], b = tt[(i+1)%4]; rod(TR, V(a[0],0.222,a[1]), V(b[0],0.222,b[1]), 0.0165, team, 10); A(ell(0.0165,0.0165,0.0165,10,8), team, a[0], 0.222, a[1], TR); }
  for(const s of [-1,1]) for(const [x,h] of [[0.74,0.07],[1.12,0.10]]) A(rbox(0.05, h, 0.036, 0.005), steel, x, railY(x)+0.012+h/2, railZ(x)*s*0.9, L);
  // bricks: two neat courses and a loose top
  let n = 0; const br = (x, y, z, ry=0, rx=0, rz=0) => { const m = A(box(0.215, 0.078, 0.112, 0.012), brick[(n*7+(n>>2))%3], x, y, z, TR); m.rotation.set(rx, ry, rz); n++; };
  for(let i=0;i<3;i++) for(let j=0;j<4;j++) br(-0.205+i*0.232, 0.252, -0.18+j*0.12, ((i*5+j*3)%5-2)*0.012);
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) br(-0.225+i*0.122, 0.331, -0.115+j*0.23, Math.PI/2 + ((i+j)%3-1)*0.03);
  for(const [x,z,r] of [[-0.12,-0.07,0.25],[-0.09,0.09,-0.12],[0.13,0.02,0.5]]) br(x, 0.410, z, r);
  br(0.0, 0.488, 0.02, 1.1);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
