// PLA rifleman — QBZ-191 carbine at high port, caught at toe-off in a full sprint. Built on the shared
// jointed base figure (chain of THREE.Group bones). Axes: +X front, +Y up, +Z his right.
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
const SUPX = 0.315;                                          // where the left hand cups the handguard

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.952, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.012, 0.112, 0);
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
  // body attitude: leaning hard into the run, left knee driving, right shoulder swung forward, eyes level
  J.hips.position.set(0, 0.935, 0);
  J.hips.rotation.set(0, -12*D, -9*D, 'YZX');
  J.spine.rotation.set(0, 6*D, -9*D);
  J.chest.rotation.set(0, 8*D, -8*D);
  J.neck.rotation.set(0, -2*D, 10*D);
  J.head.rotation.set(0, 2*D, 12*D);
  J.l_clavicle.rotation.set(0, -12*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  // legs: right foot pushing off on its toes, left leg swinging through with the knee high
  ik2(J.l_thigh, J.l_shin, V(0.29, 0.45, -0.105), V(1, 0.3, -0.06), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.42, 0.187, 0.10), V(1, 0, 0.10), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 2*D, -12*D, 'YZX')); setWQ(J.r_foot, qEuler(0, -4*D, -45*D, 'YZX'));
  root.updateMatrixWorld(true);
  setWQ(J.r_toes, qEuler(0, -4*D, -5*D, 'YZX')); J.l_toes.rotation.z = 8*D;
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index: [6, 4], middle: [76, 88], ring: [80, 88], pinky: [84, 86]} : {index: [40, 62], middle: [42, 66], ring: [44, 66], pinky: [46, 64]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    if(s < 0){ J.l_thumb.rotation.set(-20*D, 0, 50*D, 'ZXY'); J.l_thumb2.rotation.set(-30*D, 0, 0); continue; }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // hand pose in rifle coordinates from finger direction F, palm normal N and the point the palm presses on
  function handAt(gc, F, N, s, lift){
    const Y = F.clone().normalize().negate(), Z = N.clone().multiplyScalar(-s);
    Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z);
    m.setPosition(gc.clone().sub(V(0.004, -0.066, -s*lift).applyMatrix4(m))); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handAt(V(SUPX, 0, 0), V(0.12, 0.72, 0.69), V(0, 0.69, -0.72), -1, 0.044);
  // desired rifle: high port, bore running from the right hip up past the left shoulder, held off the chest
  const bx = V(0.10, 0.56, -0.82).normalize(), by = V(0.12, 0.82, 0.56); by.sub(bx.clone().multiplyScalar(by.dot(bx))).normalize();
  const RL = new THREE.Matrix4().makeBasis(bx, by, new THREE.Vector3().crossVectors(bx, by));
  RL.setPosition(V(0.345, -0.045, 0.13).sub(V(0.028, -0.108, 0).applyMatrix4(RL)));
  const RW = J.chest.matrixWorld.clone().multiply(RL);
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.9, -0.35, 1.1), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -0.7, -1.3), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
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
  id:'cn-qbz191', nation:'China', name:'PLA Rifleman (QBZ-191)',
  role:'Assault rifleman sprinting with a QBZ-191 carbine at high port',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function marpat(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, ex = size*(0.6+r()), ey = size*(0.4+r()*0.8);
        for(let j=0;j<ex*ey*0.8;j++){ const px = Math.floor(cx+(r()+r()-1)*ex), py = Math.floor(cy+(r()+r()-1)*ey);
          const bw = 1+Math.floor(r()*2), bh = 1+Math.floor(r()*2);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(px+ox, py+oy, bw, bh); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  // starry woodland digital: pale green ground, mid green, brown and near-black pixel clusters
  const uni = marpat(17, '#7d8a5c', [['#56693f', 34, 9], ['#6a5638', 22, 7], ['#2c3324', 18, 5], ['#a3a67c', 16, 3]], '#6b774e');
  const cover = marpat(23, '#79865a', [['#52653c', 32, 9], ['#665335', 22, 7], ['#2c3324', 16, 5], ['#a3a67c', 14, 3]], '#68744c');
  const coy = paint(0x6f7350, sm()), coyD = paint(0x575b3f, sm()), web = paint(0x81835f, sm());
  const tanM = paint(0x969570, sm()), od = paint(0x4b4f38, sm());
  const skin = paint(0xd3a27a, sm({roughness:0.78})), skinD = paint(0xab7a5a, sm()), brow = M(0x1b1613, sm());
  const lip = paint(0xb87760, sm());
  const glove = paint(0x5b5f45, sm()), gloveD = paint(0x3a3d30, sm());
  const bootM = paint(0x6d543a, sm()), bootD = paint(0x4f3d2b, sm()), sole = M(0x25211d, sm()), lace = M(0x3f3428, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3b3e40, sm({roughness:0.5})), gunD = M(0x26282a, sm({roughness:0.6}));
  const fde = paint(0x54524a, sm()), amber = M(0x8a5a26, sm({roughness:0.4})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }

  // ---------- plate carrier ----------
  const FA = [0.116, 0.176], FO = [0.158, 0.192];                // front panel inner/outer ellipse (x,z)
  const BA = [0.116, 0.176], BO = [0.150, 0.190];
  const pc1 = plate(crescent(FA[0], FA[1], FO[0], FO[1], -50, 50, 14), -0.118, 0.155, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.15, 0.205, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.118, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){ // cummerbund
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.098, -0.06]) plate(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.022, web, CH, 0.002); // MOLLE rows
    // team-colour segments along the side
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), -0.012, 0.03, team, CH, 0.002); }
    // shoulder strap over each shoulder, pad and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front MOLLE rows (visible above/between pouches)
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  // four open-top magazine pouches in camouflage cloth with the curved magazines showing and shock-cord loops
  for(const zc of [-0.108, -0.036, 0.036, 0.108]){
    const th = Math.asin(zc/FO[1])/D;
    onEll(A(rbox(0.032, 0.1, 0.062, 0.007), cover, 0, 0, 0, CH), FO[0], FO[1], th, -0.066, 0.014);
    onEll(A(rbox(0.02, 0.05, 0.05, 0.004), fde, 0, 0, 0, CH), FO[0], FO[1], th, 0.0, 0.014);        // magazine
    onEll(A(rbox(0.023, 0.01, 0.054, 0.003), gunD, 0, 0, 0, CH), FO[0], FO[1], th, 0.025, 0.014);   // base plate
    onEll(A(rbox(0.004, 0.09, 0.012, 0.0015), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.04, 0.031);  // pull strap
    onEll(A(rbox(0.004, 0.006, 0.058, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.03, 0.031);
    onEll(A(rbox(0.008, 0.014, 0.018, 0.003), blk, 0, 0, 0, CH), FO[0], FO[1], th, 0.006, 0.027);
  }
  // blank name-tape field and quick-release handle high on the chest
  onEll(A(rbox(0.005, 0.03, 0.11, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.135, 0.004);
  onEll(A(rbox(0.008, 0.05, 0.02, 0.003), blk, 0, 0, 0, CH), FO[0], FO[1], 14, 0.09, 0.005);
  // grenade pouches (right), aid pouch (left), dump pouch (left rear)
  for(const th of [58, 70]){ onEll(A(rbox(0.044, 0.075, 0.042, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.075, 0.02);
    onEll(A(rbox(0.048, 0.022, 0.046, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.032, 0.021); }
  onEll(A(rbox(0.045, 0.1, 0.078, 0.012), cover, 0, 0, 0, CH), 0.128, 0.19, -62, -0.066, 0.02);
  onEll(A(rbox(0.006, 0.03, 0.03, 0.002), mats.red, 0, 0, 0, CH), 0.128, 0.19, -62, -0.055, 0.044);
  onEll(A(rbox(0.004, 0.012, 0.07, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, -62, -0.025, 0.043);
  // radio on the left back
  const radio = onEll(A(rbox(0.05, 0.11, 0.06, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -122, -0.045, 0.024);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.04, 0.06, 0.05, 0.006), gunD, 0, 0.07, 0, rg); add(C(0.008, 0.018, 10), blk, 0, 0.106, 0.012, rg);
  add(C(0.007, 0.022, 8), blk, 0, 0.108, -0.012, rg); rod(rg, V(0, 0.115, -0.012), V(-0.03, 0.40, -0.012), 0.003, blk, 6, 0.002);
  // assault pack: main bag, front pocket, lid, side pockets, compression straps, webbing, haul loop
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.142, 0.025, 0);
  A(rbox(0.105, 0.29, 0.22, 0.028), cover, -0.05, 0, 0, PK);
  A(rbox(0.05, 0.16, 0.17, 0.018), cover, -0.112, -0.05, 0, PK);
  A(rbox(0.108, 0.035, 0.215, 0.014), uni, -0.054, 0.138, 0, PK);
  A(rbox(0.006, 0.006, 0.15, 0.002), blk, -0.138, 0.022, 0, PK);
  for(const y of [-0.09, -0.055, -0.02]) A(rbox(0.006, 0.02, 0.155, 0.002), web, -0.137, y, 0, PK);
  for(const s of [-1,1]){
    A(rbox(0.07, 0.13, 0.03, 0.01), coy, -0.05, -0.07, 0.115*s, PK);
    A(rbox(0.074, 0.022, 0.034, 0.005), coyD, -0.05, 0.0, 0.115*s, PK);
    for(const y of [0.055, 0.095]) A(rbox(0.09, 0.012, 0.006, 0.002), web, -0.05, y, 0.111*s, PK);
    A(rbox(0.005, 0.1, 0.016, 0.002), web, -0.104, 0.085, 0.06*s, PK); A(rbox(0.01, 0.02, 0.022, 0.003), blk, -0.106, 0.06, 0.06*s, PK);
  }
  A(rbox(0.006, 0.035, 0.09, 0.002), tanM, -0.104, 0.09, 0, PK);
  // rolled mat strapped under the pack
  add(C(0.036, 0.26, 16), od, -0.06, -0.168, 0, PK).rotation.x = Math.PI/2;
  for(const s of [-1,1]){ add(C(0.0385, 0.016, 16), web, -0.06, -0.168, 0.075*s, PK).rotation.x = Math.PI/2; add(C(0.022, 0.264, 12), coyD, -0.06, -0.168, 0, PK).rotation.x = Math.PI/2; }
  // PTT cable from radio to left shoulder strap and the PTT button
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.29, -0.115), V(0.1, 0.25, -0.11), V(0.14, 0.17, -0.1)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // tourniquet on right shoulder strap front
  A(rbox(0.02, 0.07, 0.03, 0.006), blk, 0.135, 0.18, 0.118, CH).rotation.z = -0.55;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.02, 0.032, 14, 10), skin, 0.068, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.034, 0.024, 0.032, 14, 10), skin, 0.046, 0.057, 0.036*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(ell(0.007, 0.0045, 0.019, 10, 6), lip, 0.0925, 0.0215, 0, HD); A(ell(0.008, 0.005, 0.016, 10, 6), lip, 0.0915, 0.014, 0, HD); A(rbox(0.003, 0.0018, 0.034, 0.0006), brow, 0.0985, 0.0178, 0, HD);                  // mouth
  // open eyes: white, dark iris, upper lid
  for(const s of [-1,1]){
    A(ell(0.007, 0.0075, 0.0135, 10, 8), M(0xe9e3d8, sm({roughness:0.4})), 0.0945, 0.077, 0.031*s, HD);
    A(ell(0.003, 0.0062, 0.0062, 10, 8), M(0x1d1612, sm({roughness:0.3})), 0.1, 0.077, 0.031*s, HD);
    A(rbox(0.008, 0.005, 0.03, 0.002), skinD, 0.098, 0.0855, 0.031*s, HD).rotation.x = 0.12*s;
    A(rbox(0.006, 0.003, 0.024, 0.001), skinD, 0.097, 0.0685, 0.031*s, HD);
  }
  // olive neck gaiter bunched under the jaw
  A(lathe([[0.066,0.03],[0.074,0.036],[0.076,0.055],[0.07,0.07],[0.074,0.08],[0.07,0.094],[0.06,0.098]], 18), od, 0.002, -0.02, 0, NK);
  // ---------- helmet (ECH with cover) ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.70 - 0.17*Math.cos(ph) - 0.15*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a3c), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) { band(s*66*D, s*140*D, 1.03, team, 0.0095); };
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // ARC side rails with bolts
  for(const s of [-1,1]){
    const rp = []; for(let j=0;j<=10;j++){ const ph = s*(48 + j*8.4)*D; rp.push(hpt(ph, thMax(ph) - 0.2, 1.03)); }
    for(let j=0;j<10;j++) strap(HD, rp[j], rp[j+1], 0.018, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const j of [1, 5, 9]){ const ph = s*(48 + j*8.4)*D, p = hpt(ph, thMax(ph) - 0.2, 1.064);
      const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  }
  // NVG shroud, mount and a stowed monocular
  const sp = hpt(0, 0.92, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.014, 0.045, 0.06, 0.006), blk, 0, 0, 0, sg); A(rbox(0.008, 0.026, 0.026, 0.003), gunD, 0.008, 0, 0, sg);
  for(const z of [-0.022, 0.022]) add(C(0.0035, 0.006, 6), metal, 0.008, 0.012, z, sg).rotation.z = Math.PI/2;
  // dust goggles parked on the helmet brow: frame, lens panels, strap round the back
  { const gp = [], up = [], dn = []; for(let j=0;j<=10;j++){ const ph = (-46 + j*9.2)*D; gp.push(hpt(ph, 1.26, 1.075)); up.push(hpt(ph, 1.08, 1.06)); dn.push(hpt(ph, 1.43, 1.075)); }
    for(let j=0;j<10;j++) strap(HD, gp[j], gp[j+1], 0.042, 0.02, lens, gp[j].clone().add(gp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    add(tube(up, 0.008, 20, 6), rub, 0, 0, 0, HD); add(tube(dn, 0.008, 20, 6), rub, 0, 0, 0, HD);
    for(const s of [-1,1]){ const e = hpt(s*48*D, 1.26, 1.06); add(ell(0.014, 0.028, 0.012, 10, 8), rub, e.x, e.y, e.z, HD);
      const st = []; for(let j=0;j<=12;j++) st.push(hpt(s*(48 + j*11)*D, 1.30 + 0.02*Math.sin(j/12*Math.PI), 1.022));
      for(let j=0;j<12;j++) strap(HD, st[j], st[j+1], 0.022, 0.005, blk, st[j].clone().add(st[j+1]).multiplyScalar(0.5).sub(hc), 0.004); } }
  // battery pouch on the back
  const cp = hpt(Math.PI, 1.3, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp);
  cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.026, 0.045, 0.07, 0.008), coy, 0.012, 0, 0, cg);
  // headset cups under the helmet edge with a boom microphone on the left
  for(const s of [-1,1]){ add(ell(0.028, 0.034, 0.016, 14, 10), od, -0.006, 0.07, 0.093*s, HD); add(ell(0.016, 0.02, 0.008, 10, 8), blk, -0.006, 0.07, 0.106*s, HD); }
  A(tube([V(0.01, 0.055, -0.102), V(0.05, 0.022, -0.095), V(0.094, 0.012, -0.05)], 0.003, 14, 5), blk, 0, 0, 0, HD);
  add(ell(0.008, 0.007, 0.011, 8, 6), blk, 0.096, 0.012, -0.045, HD);
  // chinstrap (H-harness) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.072*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), web, 0.075, -0.03, 0, HD);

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
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);       // elbow patch
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
    // forearm
    A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), uni, 0, -0.238, 0, FAr);      // cuff
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.238, 0.041);   // cuff tab
    onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.238, 0.046).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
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
    // pistol holster on the right thigh with two leg straps
    if(s > 0){
      onLimb(A(rbox(0.03, 0.15, 0.06, 0.008), coyD, 0, 0, 0, TH), s, 4, -0.19, 0.1); onLimb(A(rbox(0.02, 0.05, 0.03, 0.005), gunD, 0, 0, 0, TH), s, -2, -0.105, 0.104);
      onLimb(A(rbox(0.01, 0.16, 0.08, 0.004), od, 0, 0, 0, TH), s, 4, -0.19, 0.086);
      for(const [y, r] of [[-0.14, 0.09], [-0.225, 0.084]]) A(new THREE.CylinderGeometry(r, r-0.002, 0.018, 18).scale(1, 1, 0.94), od, 0, y, 0, TH);
    }
    onLimb(A(rbox(0.024, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 18, -0.235, 0.083);
    onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), uni, 0, 0, 0, TH), s, 18, -0.155, 0.092);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.165, 0.101); b.rotation.z = Math.PI/2; }
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, -10, -0.235, 0.094);
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, 46, -0.235, 0.094);
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    // knee-pad upper strap (rides on the thigh) with buckle
    A(new THREE.CylinderGeometry(0.066, 0.064, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
    onLimb(A(rbox(0.008, 0.026, 0.02, 0.003), blk, 0, 0, 0, TH), s, 0, -0.375, 0.066);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // knee pad
    A(rbox(0.02, 0.115, 0.088, 0.01), od, 0.052, -0.035, 0, SH);
    A(ell(0.022, 0.06, 0.042, 14, 10), coyD, 0.064, -0.035, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), od, 0.084, -0.035, 0, SH);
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
  // QBZ-191 (parented to the right hand through the 'rifle' joint): bore on y = 0
  // =====================================================================
  const R = J.rifle;
  extrude([[-0.03,-0.024],[-0.03,0.014],[-0.012,0.026],[0.205,0.026],[0.205,-0.022],[0.19,-0.03]], 0.032, gun, 0, R, 0.004);   // slab-sided upper
  extrude([[-0.03,-0.02],[0.19,-0.028],[0.178,-0.066],[0.112,-0.066],[0.104,-0.052],[0.0,-0.054],[-0.026,-0.044]], 0.028, gun, 0, R, 0.004); // lower + mag well
  A(rbox(0.076, 0.012, 0.033, 0.003), gunD, 0.145, -0.066, 0, R);                    // flared mag well lip
  // curved 5.8 mm magazine: body, amber window, ribs, base plate
  extrude([[0.116,-0.06],[0.17,-0.06],[0.177,-0.11],[0.19,-0.158],[0.212,-0.205],[0.162,-0.228],[0.138,-0.178],[0.123,-0.12]], 0.025, fde, 0, R, 0.004);
  for(const s of [-1,1]){ extrude([[0.137,-0.085],[0.146,-0.085],[0.153,-0.13],[0.172,-0.185],[0.163,-0.189],[0.144,-0.133]], 0.003, amber, 0.0125*s, R, 0.0005);
    for(const k of [0,1,2]) A(rbox(0.05, 0.004, 0.003, 0.001), gunD, 0.15 + k*0.011, -0.105 - k*0.035, 0.0128*s, R).rotation.z = 0.12 + k*0.13; }
  A(rbox(0.062, 0.012, 0.031, 0.004), gunD, 0.188, -0.219, 0, R).rotation.z = 0.42;
  extrude([[0.02,-0.05],[0.066,-0.05],[0.058,-0.08],[0.04,-0.162],[-0.004,-0.166],[0.004,-0.12],[0.01,-0.08]], 0.03, blk, 0, R, 0.006);  // pistol grip
  for(const y of [-0.1, -0.12, -0.14]) A(rbox(0.036, 0.003, 0.032, 0.001), gunD, 0.028 + (y+0.12)*0.25, y, 0, R);
  A(rbox(0.05, 0.005, 0.012, 0.002), gun, 0.085, -0.086, 0, R); A(rbox(0.005, 0.026, 0.012, 0.002), gun, 0.109, -0.073, 0, R);
  A(rbox(0.005, 0.024, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){
    add(C(0.007, 0.005, 10), gunD, 0.032, -0.032, 0.0155*s, R).rotation.x = Math.PI/2; A(rbox(0.018, 0.005, 0.004, 0.001), gunD, 0.04, -0.03, 0.0175*s, R);
    for(const x of [-0.012, 0.18]) add(C(0.0035, 0.004, 8), metal, x, -0.018, 0.0165*s, R).rotation.x = Math.PI/2;
    A(rbox(0.012, 0.014, 0.004, 0.001), gunD, 0.104, -0.048, 0.0155*s, R);
    A(rbox(0.13, 0.004, 0.003, 0.001), gunD, 0.09, -0.008, 0.016*s, R);
  }
  A(rbox(0.062, 0.018, 0.003, 0.001), gunD, 0.115, 0.007, 0.0165, R); A(rbox(0.016, 0.014, 0.008, 0.002), gun, 0.072, 0.009, 0.018, R);
  A(rbox(0.012, 0.012, 0.014, 0.002), gunD, 0.172, 0.01, -0.02, R);                  // side charging handle
  // full-length top rail
  A(rbox(0.455, 0.008, 0.021, 0.002), gun, 0.222, 0.029, 0, R);
  for(let i=0;i<26;i++) A(rbox(0.007, 0.004, 0.022, 0.001), gunD, 0.004 + i*0.0175, 0.034, 0, R);
  // telescoping stock on its tube
  add(C(0.015, 0.16, 12), gun, -0.1, 0.0, 0, R).rotation.z = Math.PI/2; add(C(0.019, 0.012, 12), gunD, -0.034, 0, 0, R).rotation.z = Math.PI/2;
  extrude([[-0.105,0.018],[-0.235,0.022],[-0.248,0.014],[-0.248,-0.104],[-0.228,-0.11],[-0.205,-0.09],[-0.19,-0.045],[-0.11,-0.026]], 0.036, blk, 0, R, 0.006);
  A(rbox(0.012, 0.126, 0.04, 0.005), rub, -0.253, -0.043, 0, R); A(rbox(0.09, 0.012, 0.04, 0.005), gunD, -0.165, 0.024, 0, R);
  A(rbox(0.03, 0.01, 0.014, 0.003), gunD, -0.13, -0.034, 0, R);
  for(const s of [-1,1]) A(rbox(0.06, 0.014, 0.003, 0.001), gunD, -0.165, -0.008, 0.0185*s, R);
  // handguard with vent slots and accessory rail
  extrude([[0.203,0.026],[0.455,0.026],[0.462,0.016],[0.462,-0.016],[0.448,-0.027],[0.203,-0.029]], 0.044, fde, 0, R, 0.008);
  for(const s of [-1,1]) for(let i=0;i<5;i++){ A(rbox(0.032, 0.009, 0.003, 0.001), gunD, 0.234 + i*0.046, 0.009, 0.0215*s, R); A(rbox(0.032, 0.007, 0.003, 0.001), gunD, 0.234 + i*0.046, -0.011, 0.0215*s, R); }
  A(rbox(0.06, 0.008, 0.02, 0.002), gunD, 0.415, -0.03, 0, R);
  // gas block, barrel, flash hider, bayonet lug
  A(rbox(0.026, 0.036, 0.022, 0.004), gunD, 0.474, 0.008, 0, R);
  add(C(0.0088, 0.12, 12), gun, 0.51, 0, 0, R).rotation.z = Math.PI/2; A(rbox(0.02, 0.012, 0.01, 0.002), gunD, 0.51, -0.012, 0, R);
  add(C(0.0125, 0.052, 12), gunD, 0.584, 0, 0, R).rotation.z = Math.PI/2; for(const x of [0.572, 0.584, 0.596]) add(C(0.0135, 0.004, 12), metal, x, 0, 0, R).rotation.z = Math.PI/2;
  // folding sights
  A(rbox(0.026, 0.012, 0.018, 0.003), gunD, 0.435, 0.04, 0, R); A(rbox(0.008, 0.026, 0.014, 0.002), gunD, 0.438, 0.054, 0, R);
  A(rbox(0.026, 0.012, 0.018, 0.003), gunD, 0.0, 0.04, 0, R);
  // prismatic 3x day scope on a throw-lever mount
  A(rbox(0.085, 0.016, 0.03, 0.003), gunD, 0.1, 0.042, 0, R); A(rbox(0.02, 0.012, 0.01, 0.002), metal, 0.1, 0.04, -0.019, R);
  extrude([[0.05,0.05],[0.15,0.05],[0.158,0.062],[0.158,0.094],[0.145,0.1],[0.075,0.096],[0.05,0.088]], 0.038, blk, 0, R, 0.006);
  add(C(0.021, 0.03, 16), blk, 0.168, 0.077, 0, R).rotation.z = Math.PI/2; add(C(0.0185, 0.003, 16), glassM, 0.1835, 0.077, 0, R).rotation.z = Math.PI/2;
  add(C(0.0175, 0.035, 16), rub, 0.038, 0.073, 0, R).rotation.z = Math.PI/2; add(C(0.0145, 0.003, 14), glassM, 0.0205, 0.073, 0, R).rotation.z = Math.PI/2;
  add(C(0.009, 0.014, 10), gunD, 0.108, 0.104, 0, R); add(C(0.009, 0.012, 10), gunD, 0.108, 0.076, 0.023, R).rotation.x = Math.PI/2;
  // weapon light on the left front, sling loops
  A(rbox(0.026, 0.014, 0.014, 0.002), gunD, 0.425, 0.004, -0.026, R); add(C(0.012, 0.07, 12), blk, 0.43, 0.004, -0.04, R).rotation.z = Math.PI/2; add(C(0.0125, 0.003, 12), M(0xe8e4d0, {roughness:0.3}), 0.466, 0.004, -0.04, R).rotation.z = Math.PI/2;

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.28,1.24], spine:[1.34,1.24], chest:[1.34,1.24], neck:[1.12,1.12], clavicle:[1.3,1.6],
    upperarm:[1.3,1.3], forearm:[1.24,1.24], thigh:[1.28,1.28], shin:[1.2,1.2], foot:[1.08,1.12], toes:[1.08,1.12]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.36*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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
  // SLING: body loop over left shoulder / under right arm (chest), short straps on the rifle
  // =====================================================================
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.168, 0.15, -0.075), V(0.12, 0.25, -0.1), V(0.0, 0.31, -0.112), V(-0.12, 0.262, -0.1), V(-0.168, 0.19, -0.06), V(-0.165, 0.1, 0.0), V(-0.16, 0.05, 0.08), V(-0.13, 0.04, 0.162), V(0.0, 0.03, 0.202), V(0.1, 0.03, 0.18)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));
  strapPath(CH, new THREE.CatmullRomCurve3(sl).getPoints(26), 0.03, 0.004, od, sc);
  const ladder = A(rbox(0.012, 0.03, 0.04, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
  strap(R, V(0.225, -0.02, -0.024), fL, 0.026, 0.004, od, V(0, 0, -1), 0.01);
  strap(R, V(-0.19, -0.03, -0.02), rL, 0.026, 0.004, od, V(0, 0, -1), 0.01);
  for(const [x, y, z] of [[0.225, -0.02, -0.024], [-0.19, -0.03, -0.02]]) A(rbox(0.02, 0.014, 0.012, 0.003), metal, x, y, z, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
