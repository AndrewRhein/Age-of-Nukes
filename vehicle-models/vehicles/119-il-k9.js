// Israeli dog handler (Oketz-style K9 unit) with a Belgian Malinois: jointed figure on the shared base body plus a
// separate jointed 'dog' group sitting at her left side. Right arm sends the dog, left hand holds the lead,
// bullpup carbine slung across the vest ('rifle' joint hangs from the chest). Axes: +X front, +Y up, +Z her right.
(function(){
const D = Math.PI / 180;
const LUA = 0.30, LFA = 0.26, LTH = 0.425, LSH = 0.40;       // upper arm, forearm, thigh, shin (m)
// finger: [x on hand, knuckle y, proximal length, distal length, radius]
const FING = {
  index:  [ 0.029, -0.093, 0.043, 0.041, 0.0098],
  middle: [ 0.0095,-0.097, 0.047, 0.045, 0.0102],
  ring:   [-0.0095,-0.093, 0.044, 0.042, 0.0097],
  pinky:  [-0.027, -0.085, 0.034, 0.032, 0.0087],
};
const DOGX = 0.10, DOGZ = -0.63;                             // where the dog sits, at the handler's left

// ---------- the dog: its own joint tree under the 'dog' group (sitting). Points are in dog space:
// x forward, y up from the ground, z to its right. Leg bones hang along local -Y, the body lies along local +X.
function dogRig(THREE, root, J, joint, setWQ){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  joint('dog', null, DOGX, 0, DOGZ); J.dog.rotation.y = 5*D; root.updateMatrixWorld(true);
  const put = (name, parent, p, q) => { const w = J.dog.localToWorld(V(p[0], p[1], p[2])), l = J[parent].worldToLocal(w); joint(name, parent, l.x, l.y, l.z);
    const dq = new THREE.Quaternion(); J.dog.getWorldQuaternion(dq); setWQ(J[name], dq.multiply(q || new THREE.Quaternion())); root.updateMatrixWorld(true); };
  const down = (a, b) => { const Y = V(a[0]-b[0], a[1]-b[1], a[2]-b[2]).normalize(), Z = V(0,0,1); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z)); };
  const rz = a => new THREE.Quaternion().setFromAxisAngle(V(0,0,1), a*D);
  put('dog_body', 'dog', [-0.26, 0.125, 0], rz(52));
  put('dog_neck', 'dog_body', [0.045, 0.535, 0], rz(66));
  put('dog_head', 'dog_neck', [0.125, 0.715, 0], new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -8*D, 3*D, 'YXZ')));
  put('dog_tail', 'dog_body', [-0.335, 0.075, 0], rz(192));
  put('dog_tail2', 'dog_tail', [-0.48, 0.038, 0.01], new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 200*D, 0)));
  for(const s of [-1, 1]){
    const f = s > 0 ? 'dog_fr_' : 'dog_fl_', h = s > 0 ? 'dog_hr_' : 'dog_hl_';
    const A = [0.03, 0.44, 0.07*s], E = [0.015, 0.275, 0.08*s], W = [0.055, 0.085, 0.078*s];
    put(f+'leg', 'dog_body', A, down(A, E)); put(f+'fore', f+'leg', E, down(E, W)); put(f+'paw', f+'fore', W);
    const Hp = [-0.215, 0.17, 0.075*s], K = [-0.045, 0.225, 0.125*s], Hk = [-0.215, 0.06, 0.12*s];
    put(h+'thigh', 'dog_body', Hp, down(Hp, K)); put(h+'shin', h+'thigh', K, down(K, Hk));
    put(h+'foot', h+'shin', Hk, new THREE.Quaternion().setFromAxisAngle(V(0,1,0), -8*s*D));
  }
}
// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.947, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.014, 0.092, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, 0.192*s);   // set outboard so the bulked torso never swallows the arm
    joint(p+'forearm', p+'upperarm', 0, -LUA, 0);
    joint(p+'hand', p+'forearm', 0, -LFA, 0);
    joint(p+'thumb', p+'hand', 0.03, -0.022, -0.008*s);
    joint(p+'thumb2', p+'thumb', 0, -0.040, 0);
    for(const f of Object.keys(FING)){
      const [fx, fy, l1] = FING[f];
      joint(p+f, p+'hand', fx, fy, 0);
      joint(p+f+'2', p+f, 0, -l1, 0);
    }
    joint(p+'thigh', 'hips', 0, -0.045, 0.095*s);
    joint(p+'shin', p+'thigh', 0, -LTH, 0);
    joint(p+'foot', p+'shin', 0, -LSH, 0);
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
  // body attitude: weight on the right leg, right arm sending the dog forward, left hand on the lead
  J.hips.rotation.set(-2*D, -6*D, 0);
  J.spine.rotation.set(1*D, 0, -1*D);
  J.chest.rotation.set(1*D, 4*D, -3*D);
  J.neck.rotation.set(0, 4*D, -4*D);
  J.head.rotation.set(0, 6*D, 2*D);
  J.r_clavicle.rotation.set(0, -14*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.15, 0.095, -0.155), V(1, 0, -0.15), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.06, 0.095, 0.125), V(1, 0, 0.35), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 10*D, 0)); setWQ(J.r_foot, qEuler(0, -22*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index points, the rest folded; left fist closed round the lead
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [2, 3] : [72, 84], middle: [s > 0 ? 82 : 76, 92], ring: [84, 92], pinky: [86, 90]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*(s > 0 ? 44 : 62)*D, 0, 30*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*36*D, 0, 0);
  }
  // hand frame from the finger direction and the thumb side
  const handQ = (dir, thumb) => { const Y = dir.clone().normalize().negate(), X = thumb.clone(); X.sub(Y.clone().multiplyScalar(X.dot(Y))).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); };
  ik2(J.r_upperarm, J.r_forearm, V(0.505, 1.365, 0.30), V(-0.1, -1, 0.55), LUA, LFA, 1);
  setWQ(J.r_hand, handQ(V(1, -0.10, 0.06), V(0, 1, 0.25)));
  ik2(J.l_upperarm, J.l_forearm, V(0.13, 0.955, -0.37), V(-0.75, -0.1, -0.7), LUA, LFA, 1);
  setWQ(J.l_hand, handQ(V(0.25, -1, -0.08), V(1, 0.2, -0.25)));
  root.updateMatrixWorld(true);
  // slung bullpup hangs diagonally across the front of the vest: right side outward, muzzle down to his left
  { const g = joint('rifle', 'chest', 0.208, -0.035, 0.0);
    const X = V(0.09, -0.62, -0.78).normalize(), Z = V(1, 0, 0); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z)); }
  dogRig(THREE, root, J, joint, setWQ);
  root.updateMatrixWorld(true);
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
  id:'il-k9', nation:'Israel', name:'Israeli Dog Handler',
  role:'Dog handler with a Belgian Malinois, slung X95',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const uni = paint(0x565b38, sm()), cover = uni;
  const vest = paint(0x363d2c, sm()), coy = vest, coyD = paint(0x2c3225, sm()), web = paint(0x6c6a48, sm()), tanM = paint(0xa48d62, sm()), tanD = paint(0x7f6a45, sm());
  const skin = paint(0xc4926c, sm({roughness:0.78})), skinD = paint(0x96553f, sm()), brow = M(0x2e1f17, sm()), hair = paint(0x3d281b, sm()), hairD = paint(0x2c1c13, sm());
  const glove = paint(0x9a8259, sm()), gloveD = paint(0x5e5138, sm());
  const bootM = paint(0x74402a, sm()), bootD = paint(0x55301f, sm()), sole = M(0x2a2522, sm()), lace = M(0x3a2a20, sm());
  const blk = M(0x282b2b, sm({roughness:0.6})), gun = M(0x3d4243, sm({roughness:0.5})), gunD = M(0x26292a, sm({roughness:0.6})), poly = M(0x4a4f4c, sm({roughness:0.7}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x85898a, sm({roughness:0.4})), glassM = M(0x3f7f96, sm({roughness:0.12})), white = M(0xe0dccf, sm()), orange = M(0xd0662a, sm()), jute = paint(0xb0925c, sm());
  const fawn = paint(0xb27b45), fawnL = paint(0xcb9f6c), fawnD = paint(0x80532e), mask = paint(0x2f2824), pink = M(0xc9676a, sm()), harn = paint(0x4b5238), harnD = paint(0x363c29);
  const team = mats.team;

  // ---------- geometry helpers ----------
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const isCamo = m => m === uni || m === cover;
  const A = (geo, mat, x, y, z, parent) => { if(isCamo(mat)) cuv(geo); return add(geo, mat, x, y, z, parent); };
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

  // =====================================================================
  // PELVIS / HIPS
  // =====================================================================
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
  A(lathe([[0.168,-0.078],[0.184,-0.07],[0.186,-0.05],[0.178,0.0],[0.168,0.05],[0.162,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // blouse skirt
  A(lathe([[0.18,-0.082],[0.19,-0.078],[0.19,-0.064],[0.186,-0.06]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // hem
  // front placket + buttons, side vents
  A(rbox(0.008, 0.13, 0.03, 0.003), uni, 0.128, -0.01, 0.006, H).rotation.y = 0;
  for(const y of [-0.05, 0.01]) add(C(0.006, 0.004, 10), blk, 0.133, y, 0.006, H).rotation.z = Math.PI/2;
  for(const s of [-1,1]) A(rbox(0.05, 0.004, 0.004, 0.0015), uni, -0.005, -0.06, 0.182*s, H);

  // =====================================================================
  // SPINE and CHEST
  // =====================================================================
  const SP = J.spine, CH = J.chest;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.156,-0.06],[0.152,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  const PROF = [[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]];
  A(lathe(PROF, 28).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  A(lathe([[0.064,0.25],[0.07,0.262],[0.076,0.292],[0.072,0.302],[0.062,0.298]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.034, 0.045, 0.003), uni, 0.078, 0.262, 0.036*s, CH); c.rotation.set(0.35*s, -0.5*s, -0.5); }

  // =====================================================================
  // NECK, HEAD, HAIR and BUSH HAT
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.058,-0.035],[0.052,0.02],[0.05,0.07],[0.05,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(ell(0.096, 0.112, 0.077, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.068, 0.072, 0.056, 20, 14), skin, 0.026, 0.036, 0, HD);
  A(ell(0.021, 0.018, 0.022, 12, 8), skin, 0.08, -0.008, 0, HD);
  A(ell(0.026, 0.013, 0.058, 14, 8), skin, 0.084, 0.098, 0, HD);
  A(ell(0.015, 0.024, 0.009, 10, 8), skin, 0.0985, 0.062, 0, HD).rotation.z = -0.3;
  A(ell(0.010, 0.009, 0.0115, 10, 8), skin, 0.1075, 0.046, 0, HD);
  A(ell(0.006, 0.006, 0.0175, 10, 8), skinD, 0.0925, 0.0175, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.019, 0.015, 0.022, 10, 8), skin, 0.072, 0.054, 0.04*s, HD);
    A(ell(0.007, 0.008, 0.0125, 10, 8), white, 0.0935, 0.079, 0.031*s, HD);
    A(ell(0.004, 0.0065, 0.006, 8, 6), brow, 0.0995, 0.079, 0.031*s, HD);
    A(rbox(0.006, 0.003, 0.028, 0.001), brow, 0.1, 0.0885, 0.032*s, HD);                       // lashes
    A(rbox(0.008, 0.005, 0.03, 0.002), brow, 0.1045, 0.1, 0.031*s, HD).rotation.x = -0.12*s;
    A(ell(0.014, 0.025, 0.008, 10, 8), skin, -0.002, 0.07, 0.079*s, HD);
    A(ell(0.022, 0.036, 0.012, 10, 8), hair, 0.03, 0.088, 0.071*s, HD).rotation.z = 0.2;            // hair swept to the ear
  }
  A(new THREE.SphereGeometry(1, 18, 12, -Math.PI/2, Math.PI, 0.25*Math.PI, 0.5*Math.PI).scale(0.105, 0.119, 0.086), hair, 0.006, 0.088, 0, HD);
  // braid from the nape down the back of the collar
  { const pts = [V(-0.09, 0.055, 0), V(-0.118, 0.03, 0), V(-0.135, -0.01, 0), V(-0.146, -0.055, 0.002), V(-0.156, -0.10, 0.004), V(-0.166, -0.143, 0.006), V(-0.174, -0.18, 0.008)];
    pts.forEach((p, i) => { const r = 0.027 - i*0.0022; const m = A(ell(r, 0.028, r*1.05, 10, 8), i % 2 ? hairD : hair, p.x, p.y, p.z, HD); m.rotation.z = 0.25; });
    A(C(0.017, 0.016, 10), team, -0.178, -0.205, 0.009, HD).rotation.z = -0.2; A(ell(0.015, 0.03, 0.015, 8, 6), hair, -0.184, -0.232, 0.01, HD); }
  // bush hat: crown, stitched brim, team band, vents, chin cord
  const HT = new THREE.Group(); HD.add(HT); HT.position.set(0.004, 0.113, 0); HT.rotation.z = -0.03; HT.scale.set(1, 1, 0.88);
  A(lathe([[0.116,-0.004],[0.1155,0.03],[0.111,0.066],[0.098,0.094],[0.07,0.106],[0.0004,0.109]], 26), uni, 0, 0, 0, HT);
  { const g = lathe([[0.112,0.004],[0.14,0.004],[0.168,-0.006],[0.186,-0.022],[0.187,-0.026],[0.184,-0.028],[0.166,-0.012],[0.14,-0.003],[0.112,-0.004]], 32), P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), k = Math.max(0, r-0.12)/0.066; P.setY(i, P.getY(i) + k*(0.02*Math.pow(z/r, 2) - 0.004)); } g.computeVertexNormals();
    A(g, uni, 0, 0, 0, HT); }
  A(lathe([[0.1165,0.006],[0.1195,0.008],[0.1185,0.032],[0.1145,0.034]], 26), team, 0, 0, 0, HT);
  for(const s of [-1,1]) for(const x of [-0.02, 0.02]) add(C(0.005, 0.006, 8), metal, x, 0.052, 0.112*s, HT).rotation.x = Math.PI/2;
  add(tube([V(0.01, 0.0, 0.108), V(0.012, -0.06, 0.092), V(0.03, -0.115, 0.05), V(0.04, -0.128, 0), V(0.03, -0.115, -0.05), V(0.012, -0.06, -0.092), V(0.01, 0.0, -0.108)], 0.0028, 34, 5), blk, 0, 0, 0, HT);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
    // upper arm
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    const pk = onLimb(A(rbox(0.012, 0.1, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
    onLimb(A(rbox(0.016, 0.03, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.065, 0.057);       // flap
    onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.07, 0.066);       // flap tab
    for(const a of [24, 32]) onLimb(A(rbox(0.008, 0.05, 0.012, 0.003), uni, 0, 0, 0, UA), s, a, -0.135, 0.063); // pen slots
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.2, 0).scale.set(1, 1, 0.96); // armband
    onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);       // elbow patch
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
    // forearm
    A(capsule(LFA, 0.041, 0.029, 16, [[0.043,-0.06],[0.036,-0.14]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    A(lathe([[0.036,-0.082],[0.05,-0.08],[0.053,-0.066],[0.05,-0.04],[0.048,0.0],[0.03,0.01]], 16), uni, 0, 0, 0, FAr);   // sleeve rolled to the elbow
    A(new THREE.TorusGeometry(0.0495, 0.0045, 6, 18), uni, 0, -0.066, 0, FAr).rotation.x = Math.PI/2;
    // gloved hand
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA); // gauntlet
    A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, 0.012, 0.028*s, HA);               // velcro strap
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(rbox(0.066, 0.058, 0.008, 0.003), gloveD, 0, -0.05, 0.016*s, HA);               // back padding
    A(rbox(0.08, 0.018, 0.012, 0.004), gloveD, 0, -0.088, 0.016*s, HA);               // knuckle guard
    A(rbox(0.06, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.016*s, HA);          // palm patch
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.6, l1*0.55, 0.004, 0.0015), gloveD, 0, -l1*0.5, r*0.85*s, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.004, 0.018, 0.016, 0.0015), gloveD, 0, -0.016, 0.0105*s, J[p+'thumb2']);
  }

  // =====================================================================
  // LEGS and BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    // cargo pocket with bellows, flap and buttons
    onLimb(A(rbox(0.024, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 18, -0.235, 0.083);
    onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), uni, 0, 0, 0, TH), s, 18, -0.155, 0.092);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.165, 0.101); b.rotation.z = Math.PI/2; }
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, -10, -0.235, 0.094);
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, 46, -0.235, 0.094);
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    // knee-pad upper strap (rides on the thigh) with buckle
    A(new THREE.CylinderGeometry(0.0705, 0.069, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
    onLimb(A(rbox(0.008, 0.026, 0.02, 0.003), blk, 0, 0, 0, TH), s, 0, -0.375, 0.0705);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // knee pad
    A(rbox(0.02, 0.115, 0.088, 0.01), coyD, 0.052, -0.035, 0, SH);
    A(ell(0.022, 0.06, 0.042, 14, 10), blk, 0.064, -0.035, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), blk, 0.084, -0.035, 0, SH);
    A(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 16).scale(1, 1, 0.95), web, 0, -0.088, 0, SH);
    onLimb(A(rbox(0.008, 0.024, 0.02, 0.003), blk, 0, 0, 0, SH), s, 0, -0.088, 0.062);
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

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.2,1.12], spine:[1.14,1.0], chest:[1.22,1.04], neck:[1.02,1.02], clavicle:[1.2,1.42],
    upperarm:[1.1,1.1], forearm:[1.08,1.08], thigh:[1.16,1.16], shin:[1.12,1.12], foot:[1.08,1.12], toes:[1.08,1.12]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // the torso widens (less than on the male base) toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.31*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
  {
    root.updateMatrixWorld(true);
    const isJoint = o => o && o.name && J[o.name] === o;
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push(o); });
    const inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), S = new THREE.Matrix4();
    for(const m of meshes){
      let b = m.parent; while(b && !isJoint(b)) b = b.parent;
      if(!b || !bulkOf(b.name)) continue;
      const [kx, kz] = bulkOf(b.name);
      inv.copy(b.matrixWorld).invert(); rel.multiplyMatrices(inv, m.matrixWorld);
      S.makeScale(kx, 1, kz);
      const g = m.geometry.clone(); g.applyMatrix4(rel); g.applyMatrix4(S);
      if(rel.determinant() < 0){                       // mirrored part: keep faces pointing outward
        if(g.index){ const a = g.index.array; for(let i=0;i<a.length;i+=3){ const t=a[i+1]; a[i+1]=a[i+2]; a[i+2]=t; } g.index.needsUpdate = true; }
        else for(const key of Object.keys(g.attributes)){ const at = g.attributes[key], n = at.itemSize, arr = at.array;
          for(let i=0;i<at.count;i+=3) for(let c=0;c<n;c++){ const t = arr[(i+1)*n+c]; arr[(i+1)*n+c] = arr[(i+2)*n+c]; arr[(i+2)*n+c] = t; } at.needsUpdate = true; }
      }
      if(b === J.chest){ const P = g.attributes.position; for(let i=0;i<P.count;i++) P.setZ(i, P.getZ(i)*shoulderK(P.getY(i))); P.needsUpdate = true; g.computeVertexNormals(); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.quaternion.identity(); m.scale.set(1,1,1);
      b.add(m);
    }
    root.updateMatrixWorld(true);
  }

  // =====================================================================
  // LOAD-BEARING VEST (built after the bulk step, on the finished torso surface)
  // =====================================================================
  const profR = y => { for(let i=0;i<PROF.length-1;i++){ const a = PROF[i], b = PROF[i+1]; if(y >= a[1] && y <= b[1]) return a[0] + (b[0]-a[0])*(y-a[1])/(b[1]-a[1]); } return y < 0 ? 0.152 : 0; };
  const inside = (x, y, z) => { const r = profR(y); return r > 0 && (x/(0.66*r*chestK[0]))**2 + (z/(r*chestK[1]*shoulderK(y)))**2 < 1; };
  const surf = (z, ang, out=0) => { const c = Math.cos(ang*D), s = Math.sin(ang*D); let a = 0, b = 0.4;
    for(let i=0;i<22;i++){ const m = (a+b)/2; if(inside(c*m, 0.1+s*m, z)) a = m; else b = m; } return V(c*(a+out), 0.1+s*(a+out), z); };
  const over = (z, a0, a1, w, t, mat, out) => { const q = [], n = 14; for(let i=0;i<=n;i++) q.push(surf(z, a0+(a1-a0)*i/n, out)); strapPath(CH, q, w, t, mat, V(0, 0.1, z)); };
  const AX = 0.142, AZ = 0.181;                                                      // torso half-axes under the vest
  plate(crescent(AX-0.03, AZ-0.02, AX+0.018, AZ+0.008, -58, 58, 16), -0.13, 0.13, vest, CH, 0.006);
  plate(crescent(AX-0.03, AZ-0.02, AX+0.018, AZ+0.008, 122, 238, 16), -0.13, 0.16, vest, CH, 0.006);
  for(const s of [-1,1]){
    plate(crescent(AX-0.03, AZ-0.02, AX+0.01, AZ+0.006, s > 0 ? 52 : -128, s > 0 ? 128 : -52, 12), -0.125, -0.005, coyD, CH, 0.004);
    for(const y of [-0.105, -0.055]) plate(crescent(AX, AZ, AX+0.015, AZ+0.011, s > 0 ? 58 : -122, s > 0 ? 122 : -58, 12), y, y+0.02, web, CH, 0.002);
    for(const tc of [80, 100]) plate(crescent(AX, AZ, AX+0.019, AZ+0.014, s*tc-7, s*tc+7, 4), -0.083, -0.057, team, CH, 0.002);
    over(0.098*s, 8, 172, 0.05, 0.014, vest, 0.007); over(0.098*s, 55, 125, 0.058, 0.012, coyD, 0.014);
    const bk = surf(0.098*s, 24, 0.018); A(rbox(0.014, 0.034, 0.05, 0.003), blk, bk.x, bk.y, bk.z, CH).rotation.z = 0.3;
  }
  const onV = (mesh, th, y, out) => onEll(mesh, AX+0.018, AZ+0.008, th, y, out);
  for(const y of [0.03, 0.07, 0.108]) plate(crescent(AX+0.01, AZ, AX+0.021, AZ+0.011, -48, 48, 12), y-0.009, y+0.009, web, CH, 0.002);
  // double magazine pouches low on the front, either side of the zip
  for(const th of [-40, -16, 16, 40]){
    onV(A(rbox(0.036, 0.12, 0.066, 0.008), vest, 0, 0, 0, CH), th, -0.075, 0.016); onV(A(rbox(0.042, 0.036, 0.07, 0.006), coyD, 0, 0, 0, CH), th, -0.022, 0.018);
    onV(A(rbox(0.006, 0.034, 0.018, 0.002), web, 0, 0, 0, CH), th, -0.042, 0.039); }
  // radio on the left shoulder blade, whip aerial, headset cable; first-aid pouch on the back right
  const rad = onV(A(rbox(0.045, 0.12, 0.066, 0.008), coyD, 0, 0, 0, CH), -140, 0.0, 0.02);
  { const rg = new THREE.Group(); CH.add(rg); rg.position.copy(rad.position); rg.rotation.copy(rad.rotation);
    A(rbox(0.034, 0.05, 0.054, 0.005), gunD, 0, 0.07, 0, rg); add(C(0.007, 0.018, 8), blk, 0, 0.1, 0.014, rg); add(C(0.006, 0.024, 8), blk, 0, 0.102, -0.012, rg);
    rod(rg, V(0, 0.1, -0.012), V(-0.01, 0.36, -0.03), 0.0028, blk, 6, 0.0018); }
  onV(A(rbox(0.045, 0.1, 0.09, 0.01), vest, 0, 0, 0, CH), 140, -0.06, 0.02); onV(A(rbox(0.008, 0.03, 0.03, 0.003), mats.red, 0, 0, 0, CH), 140, -0.05, 0.044);
  // small day pack: water for the dog, folded bowl, jute bite sleeve strapped underneath
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.225, 0.03, 0);
  A(rbox(0.11, 0.27, 0.22, 0.02), web, 0, 0, 0, PK); A(rbox(0.05, 0.14, 0.17, 0.015), uni, -0.07, -0.045, 0, PK); A(rbox(0.12, 0.05, 0.225, 0.015), uni, -0.002, 0.13, 0, PK);
  A(rbox(0.006, 0.006, 0.15, 0.002), blk, -0.096, 0.005, 0, PK); A(rbox(0.006, 0.05, 0.09, 0.002), team, -0.095, -0.05, 0, PK);
  for(const z of [-0.075, 0.075]){ A(rbox(0.008, 0.24, 0.02, 0.002), coyD, -0.057, 0.0, z, PK); A(rbox(0.012, 0.024, 0.028, 0.003), blk, -0.061, 0.075, z, PK); }
  { const h = add(new THREE.TorusGeometry(0.026, 0.006, 6, 12, Math.PI), coyD, 0.02, 0.152, 0, PK); h.rotation.y = Math.PI/2; }
  { const j = add(cyl(0.056, 0.046, 0.3, 14), jute, -0.012, -0.19, 0, PK); j.rotation.x = Math.PI/2;
    for(const z of [-0.12, -0.06, 0, 0.06, 0.12]){ const r = add(new THREE.TorusGeometry(0.0515 + z*0.035, 0.004, 5, 16), tanD, -0.012, -0.19, z, PK); }
    add(C(0.05, 0.012, 14), coyD, -0.012, -0.19, 0.151, PK).rotation.x = Math.PI/2; add(C(0.041, 0.012, 14), coyD, -0.012, -0.19, -0.151, PK).rotation.x = Math.PI/2;
    for(const z of [-0.085, 0.085]){ const b = add(new THREE.TorusGeometry(0.058, 0.0065, 6, 18), blk, -0.012, -0.186, z, PK); } }
  // belt: treat pouch, dog ball on a rope, canteen
  A(lathe([[0.166,-0.09],[0.173,-0.086],[0.173,-0.05],[0.166,-0.046]], 28).scale(0.945, 1, 1.21), coyD, -0.004, 0.06, 0, H);
  const onBelt = (geo, mat, th, y, out) => { const a = Math.atan2(Math.sin(th*D)/0.196, Math.cos(th*D)/0.155); const m = A(geo, mat, -0.004 + 0.155*Math.cos(th*D) + Math.cos(a)*out, y, 0.196*Math.sin(th*D) + Math.sin(a)*out, H); m.rotation.y = -a; return m; };
  onBelt(rbox(0.012, 0.044, 0.056, 0.004), metal, 0, -0.008, 0.009);
  onBelt(rbox(0.06, 0.1, 0.09, 0.016), tanM, 62, -0.035, 0.03); onBelt(rbox(0.066, 0.02, 0.094, 0.006), tanD, 62, 0.016, 0.03);         // treats
  onBelt(rbox(0.05, 0.11, 0.08, 0.01), vest, 128, -0.03, 0.026); onBelt(rbox(0.054, 0.03, 0.084, 0.006), coyD, 128, 0.015, 0.028);
  onBelt(rbox(0.05, 0.12, 0.085, 0.018), vest, -132, -0.035, 0.026); onBelt(C(0.016, 0.03, 10), blk, -132, 0.035, 0.026);
  { const c = onBelt(rbox(0.012, 0.03, 0.02, 0.003), metal, 34, -0.02, 0.012), p = c.position;
    add(tube([p.clone(), p.clone().add(V(0.02, -0.04, 0.004)), p.clone().add(V(0.026, -0.085, 0.006))], 0.005, 10, 6), tanM, 0, 0, 0, H); add(ell(0.031, 0.031, 0.031, 14, 10), orange, p.x + 0.027, p.y - 0.108, p.z + 0.006, H); }
  // watch on the left wrist
  A(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 16), blk, 0, -0.2, 0, J.l_forearm); onLimb(A(rbox(0.012, 0.03, 0.03, 0.004), blk, 0, 0, 0, J.l_forearm), -1, 0, -0.2, 0.037);

  // =====================================================================
  // X95-STYLE BULLPUP, slung (own joint 'rifle', hanging from the chest)
  // =====================================================================
  const R = J.rifle, HP = Math.PI/2;
  extrude([[-0.30,0.026],[-0.05,0.03],[0.06,0.03],[0.17,0.024],[0.175,-0.012],[0.15,-0.03],[0.075,-0.034],[0.055,-0.042],[-0.045,-0.042],[-0.075,-0.058],[-0.19,-0.062],[-0.235,-0.098],[-0.30,-0.105]], 0.046, poly, 0, R, 0.008);
  A(rbox(0.014, 0.134, 0.05, 0.005), rub, -0.303, -0.039, 0, R);
  extrude([[-0.005,-0.036],[0.04,-0.036],[0.032,-0.075],[0.02,-0.135],[-0.026,-0.135],[-0.016,-0.08]], 0.034, blk, 0, R, 0.006);                 // grip
  extrude([[0.034,-0.034],[0.10,-0.03],[0.094,-0.05],[0.062,-0.112],[0.022,-0.132],[0.02,-0.122],[0.054,-0.104],[0.08,-0.052],[0.036,-0.046]], 0.022, poly, 0, R, 0.003); // full-hand guard
  A(rbox(0.005, 0.026, 0.008, 0.0015), gunD, 0.048, -0.052, 0, R);
  extrude([[-0.172,-0.05],[-0.11,-0.05],[-0.1,-0.11],[-0.082,-0.168],[-0.142,-0.186],[-0.16,-0.12]], 0.025, gun, 0, R, 0.004);                    // magazine
  A(rbox(0.066, 0.011, 0.031, 0.003), blk, -0.112, -0.18, 0, R).rotation.z = 0.29;
  for(const k of [0,1]) A(rbox(0.045, 0.004, 0.028, 0.001), gunD, -0.133 + k*0.012, -0.105 - k*0.034, 0, R).rotation.z = 0.25;
  A(rbox(0.38, 0.01, 0.022, 0.002), gun, -0.015, 0.034, 0, R); for(let i=0;i<20;i++) A(rbox(0.008, 0.005, 0.023, 0.001), gunD, -0.19 + i*0.0185, 0.041, 0, R);
  for(const s of [-1,1]){ A(rbox(0.07, 0.022, 0.004, 0.0015), gunD, -0.135, 0.004, 0.0235*s, R);                                             // ejection port covers
    A(rbox(0.075, 0.018, 0.007, 0.002), gun, 0.12, 0.002, 0.024*s, R); for(let i=0;i<4;i++) A(rbox(0.008, 0.02, 0.004, 0.001), gunD, 0.092 + i*0.0185, 0.002, 0.028*s, R);
    add(C(0.006, 0.005, 10), gunD, 0.008, -0.018, 0.0245*s, R).rotation.x = HP; for(const x of [-0.25, -0.06]) add(C(0.004, 0.049, 8), metal, x, -0.02, 0, R).rotation.x = HP;
    A(rbox(0.12, 0.004, 0.003, 0.001), gunD, -0.17, -0.035, 0.0235*s, R); }
  A(rbox(0.024, 0.01, 0.018, 0.002), gunD, 0.05, 0.012, -0.03, R);                                                                      // charging handle
  add(C(0.0085, 0.12, 10), gunD, 0.225, 0.004, 0, R).rotation.z = HP; add(C(0.0125, 0.045, 12), gun, 0.292, 0.004, 0, R).rotation.z = HP;
  for(const x of [0.282, 0.3]) add(C(0.0132, 0.005, 12), gunD, x, 0.004, 0, R).rotation.z = HP;
  A(rbox(0.05, 0.014, 0.02, 0.003), gun, 0.2, 0.012, 0, R);
  // reflex sight
  A(rbox(0.07, 0.014, 0.03, 0.003), gunD, -0.02, 0.048, 0, R); extrude([[-0.03,0],[0.034,0],[0.03,0.036],[-0.012,0.038]], 0.036, gun, 0, R, 0.004).position.set(-0.02, 0.052, 0);
  A(rbox(0.003, 0.026, 0.026, 0.0008), glassM, 0.0145, 0.07, 0, R).rotation.z = 0.1; A(rbox(0.004, 0.026, 0.026, 0.0008), glassM, -0.044, 0.07, 0, R).rotation.z = -0.4;
  // sling: round the neck and shoulders, clipped to both ends of the carbine
  root.updateMatrixWorld(true);
  { const back = CH.worldToLocal(R.localToWorld(V(-0.27, 0.02, 0.0))), frnt = CH.worldToLocal(R.localToWorld(V(0.15, 0.02, 0.0)));
    const q = [back]; for(let i=0;i<=5;i++) q.push(surf(0.135 - i*0.004, 28 + i*22, 0.026));
    strapPath(CH, q, 0.026, 0.005, tanD, V(0, 0.1, 0.13));
    const b0 = q[q.length-1], q2 = [b0]; for(let i=0;i<=3;i++) q2.push(surf(0.075 - i*0.06, 140 - i*3, 0.03)); for(let i=0;i<=5;i++) q2.push(surf(-0.12, 125 - i*21, 0.026)); q2.push(frnt);
    strapPath(CH, q2, 0.026, 0.005, tanD, V(0, 0.1, -0.02));
    for(const x of [-0.27, 0.15]) add(new THREE.TorusGeometry(0.011, 0.0035, 6, 10), metal, x, 0.026, 0, R); }

  // =====================================================================
  // THE DOG: Belgian Malinois, faceted lofts on the dog_* joints
  // =====================================================================
  // rings along +X: [x, y centre, half height, half width]
  function loft(rings, n=10){
    const pos = [], pt = (r, j) => { const t = j/n*Math.PI*2; return [r[0], r[1] + r[2]*Math.cos(t), (r[4]||0) + r[3]*Math.sin(t)]; };
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<n;j++){ const a = pt(rings[i], j), b = pt(rings[i], j+1), c = pt(rings[i+1], j), d = pt(rings[i+1], j+1); pos.push(...a,...b,...c,...b,...d,...c); }
    const p = rings[0], q = rings[rings.length-1];
    for(let j=0;j<n;j++){ pos.push(p[0],p[1],p[4]||0,...pt(p,j+1),...pt(p,j)); pos.push(q[0],q[1],q[4]||0,...pt(q,j),...pt(q,j+1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 2), 2)); return g; }
  const loftD = (rings, n=8) => loft(rings, n).rotateZ(-HP);                              // same, running down -Y
  const DB = J.dog_body, DN = J.dog_neck, DH = J.dog_head;
  const BR = [[-0.1,0.0,0.04,0.04],[-0.05,0.0,0.088,0.082],[0.05,0.0,0.112,0.1],[0.17,-0.005,0.105,0.09],[0.29,-0.025,0.122,0.098],[0.41,-0.04,0.138,0.108],[0.5,-0.03,0.115,0.092],[0.56,-0.002,0.07,0.064]];
  add(loft(BR, 12), fawn, 0, 0, 0, DB);
  add(loft([[0.0,0.03,0.09,0.075],[0.1,0.03,0.087,0.07],[0.2,0.024,0.086,0.066],[0.3,0.012,0.092,0.066]], 10), fawnD, 0, 0, 0, DB);       // dark saddle
  add(loft([[0.42,-0.075,0.085,0.075],[0.5,-0.07,0.085,0.07],[0.56,-0.045,0.06,0.05]], 10), fawnL, 0, 0, 0, DB);                       // pale chest
  // harness vest
  add(loft([[0.25,-0.018,0.13,0.105],[0.27,-0.022,0.135,0.111],[0.41,-0.04,0.152,0.121],[0.475,-0.033,0.138,0.109],[0.49,-0.03,0.128,0.1]], 14), harn, 0, 0, 0, DB);
  for(const x of [0.285, 0.445]) add(loft([[x-0.011,-0.03,0.144+(x-0.285)*0.05,0.117],[x+0.011,-0.032,0.146+(x-0.285)*0.05,0.119]], 14), harnD, 0, 0, 0, DB);
  for(const s of [-1,1]){
    A(rbox(0.1, 0.055, 0.014, 0.004), team, 0.365, 0.015, 0.108*s, DB); A(rbox(0.12, 0.016, 0.016, 0.003), tanD, 0.365, -0.035, 0.115*s, DB);
    A(rbox(0.028, 0.034, 0.018, 0.003), blk, 0.285, -0.055, 0.108*s, DB); A(rbox(0.028, 0.034, 0.018, 0.003), blk, 0.445, -0.055, 0.108*s, DB); }
  { const h = add(new THREE.TorusGeometry(0.05, 0.009, 6, 14, Math.PI), tanD, 0.375, 0.098, 0, DB); h.scale.set(1, 0.85, 1.6); for(const x of [0.325, 0.425]) A(rbox(0.026, 0.018, 0.034, 0.003), blk, x, 0.103, 0, DB); }
  A(rbox(0.05, 0.022, 0.05, 0.005), harnD, 0.29, 0.112, 0, DB); add(new THREE.TorusGeometry(0.014, 0.004, 6, 12), metal, 0.29, 0.134, 0, DB);   // lead ring
  // neck, collar
  add(loft([[-0.05,-0.005,0.092,0.078],[0.03,0,0.079,0.068],[0.12,0.002,0.066,0.058],[0.2,0.004,0.058,0.054]], 12), fawn, 0, 0, 0, DN);
  add(loft([[0.0,-0.025,0.075,0.056],[0.1,-0.016,0.058,0.048],[0.17,-0.01,0.05,0.044]], 10), fawnL, 0, 0, 0, DN);
  add(loft([[0.085,0,0.077,0.068],[0.115,0,0.074,0.065]], 14), team, 0, 0, 0, DN); { const t = add(C(0.013, 0.004, 12), metal, 0.09, -0.08, 0, DN); t.rotation.z = 0.2; }
  // head: skull, black mask, open jaw with tongue, ears
  add(loft([[-0.085,0.0,0.035,0.036],[-0.055,0.016,0.062,0.058],[0.0,0.022,0.066,0.064],[0.05,0.014,0.053,0.054],[0.08,0.0,0.038,0.038]], 10), fawn, 0, 0, 0, DH);
  add(loft([[0.045,-0.002,0.043,0.047],[0.075,-0.006,0.036,0.037],[0.125,-0.010,0.028,0.0285],[0.175,-0.012,0.0235,0.0235],[0.19,-0.012,0.015,0.017]], 10), mask, 0, 0, 0, DH);
  { const j = add(loft([[0,0,0.02,0.032],[0.05,-0.003,0.014,0.024],[0.1,-0.004,0.011,0.019],[0.122,-0.002,0.007,0.012]], 8), mask, 0.035, -0.034, 0, DH); j.rotation.z = -0.24;
    const t = A(rbox(0.095, 0.007, 0.026, 0.003), pink, 0.115, -0.043, 0, DH); t.rotation.z = -0.2; const t2 = A(rbox(0.03, 0.006, 0.024, 0.003), pink, 0.168, -0.062, 0, DH); t2.rotation.z = -0.9; }
  add(ell(0.0125, 0.011, 0.0145, 10, 8), blk, 0.191, -0.001, 0, DH);
  for(const s of [-1,1]){
    add(ell(0.007, 0.0085, 0.0085, 8, 6), brow, 0.063, 0.03, 0.036*s, DH); add(ell(0.0025, 0.0025, 0.0025, 6, 4), white, 0.0695, 0.0335, 0.0385*s, DH);
    A(rbox(0.02, 0.006, 0.016, 0.002), fawnL, 0.055, 0.043, 0.031*s, DH).rotation.set(0.5*s, 0, -0.5);
    const e = new THREE.ConeGeometry(0.038, 0.125, 4, 1).toNonIndexed(); e.rotateY(Math.PI/4); e.scale(0.55, 1, 1); e.computeVertexNormals();
    const m = add(e, mask, -0.022, 0.118, 0.041*s, DH); m.rotation.set(0.16*s, 0.35*s, 0.02);
    const e2 = new THREE.ConeGeometry(0.024, 0.09, 4, 1).toNonIndexed(); e2.rotateY(Math.PI/4); e2.scale(0.4, 1, 1); e2.computeVertexNormals();
    const m2 = add(e2, fawnD, -0.0115, 0.108, 0.041*s, DH); m2.rotation.copy(m.rotation); }
  // legs
  for(const s of [-1,1]){
    const f = s > 0 ? 'dog_fr_' : 'dog_fl_', h = s > 0 ? 'dog_hr_' : 'dog_hl_';
    add(loftD([[-0.07,0.0,0.05,0.036],[0.0,0.0,0.066,0.042],[0.08,-0.004,0.053,0.038],[0.165,-0.004,0.036,0.029],[0.185,-0.002,0.026,0.024]]), fawn, 0, 0, 0, J[f+'leg']);
    add(loftD([[-0.02,-0.006,0.03,0.026],[0.03,0,0.034,0.027],[0.12,0,0.024,0.021],[0.2,0,0.021,0.02]]), fawn, 0, 0, 0, J[f+'fore']);
    const paw = J[f+'paw'];
    add(loftD([[-0.015,0,0.021,0.02],[0.035,0.006,0.021,0.0205],[0.065,0.012,0.026,0.025]]), fawnD, 0, 0, 0, paw);
    add(loft([[-0.022,-0.063,0.018,0.022],[0.01,-0.055,0.026,0.029],[0.045,-0.06,0.023,0.029],[0.066,-0.068,0.014,0.022]], 8), fawnD, 0, 0, 0, paw);
    for(const z of [-0.018, 0, 0.018]) A(rbox(0.026, 0.02, 0.015, 0.004), mask, 0.058, -0.0745, z, paw);
    A(rbox(0.07, 0.01, 0.044, 0.003), mask, 0.015, -0.08, 0, paw);
    add(loftD([[-0.05,0.0,0.06,0.036],[0.02,-0.012,0.096,0.048],[0.1,-0.012,0.083,0.046],[0.17,0,0.05,0.036],[0.205,0,0.026,0.024]]), fawn, 0, 0, 0, J[h+'thigh']);
    add(loftD([[-0.02,0,0.03,0.027],[0.04,0.0,0.043,0.032],[0.13,0.0,0.03,0.024],[0.22,0,0.02,0.019],[0.25,0,0.014,0.015]]), fawn, 0, 0, 0, J[h+'shin']);
    const ft = J[h+'foot'];
    add(loft([[-0.03,-0.016,0.02,0.018],[0.0,-0.02,0.028,0.02],[0.07,-0.033,0.022,0.02],[0.12,-0.034,0.022,0.024],[0.17,-0.036,0.021,0.029],[0.198,-0.044,0.013,0.022]], 8), fawnD, 0, 0, 0, ft);
    for(const z of [-0.018, 0, 0.018]) A(rbox(0.026, 0.018, 0.015, 0.004), mask, 0.188, -0.0505, z, ft);
    A(rbox(0.17, 0.012, 0.03, 0.003), mask, 0.085, -0.054, 0, ft);
  }
  // tail curling along the ground
  add(loft([[-0.03,0,0.03,0.028],[0.05,0,0.031,0.028],[0.13,0,0.028,0.026],[0.17,0,0.025,0.024]], 8), fawn, 0, 0, 0, J.dog_tail);
  add(loft([[-0.02,0,0.026,0.024],[0.06,-0.004,0.027,0.026],[0.13,-0.01,0.02,0.02],[0.17,-0.014,0.007,0.007]], 8), mask, 0, 0, 0, J.dog_tail2);

  // ---------- the lead: loop in the fist, slack line down to the ring on the dog's harness ----------
  root.updateMatrixWorld(true);
  { const L = J.l_hand, gc = V(0.006, -0.073, 0.031), ring = toL(L, DB.localToWorld(V(0.29, 0.146, 0)));
    const w = o => toL(L, o), mid = L.localToWorld(gc.clone()), rw = L.localToWorld(ring.clone());
    const a = gc.clone().add(V(-0.05, 0.0, 0)), b = gc.clone().add(V(0.05, 0.0, 0));
    add(tube([a, gc, b, w(mid.clone().lerp(rw, 0.35).add(V(0.075, -0.075, 0))), w(mid.clone().lerp(rw, 0.7).add(V(0.03, -0.06, 0))), ring], 0.0065, 40, 6), tanM, 0, 0, 0, L);
    add(tube([a, a.clone().add(V(-0.03, -0.07, 0.004)), a.clone().add(V(0.03, -0.15, 0.008)), b.clone().add(V(0.0, -0.13, 0.008)), b.clone().add(V(0.012, -0.05, 0.004)), b], 0.0065, 30, 6), tanM, 0, 0, 0, L);
    const clip = A(rbox(0.014, 0.034, 0.012, 0.003), metal, ring.x, ring.y, ring.z, L); }

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
