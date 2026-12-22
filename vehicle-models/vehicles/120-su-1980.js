// Soviet motor rifleman, 1980s — khaki afghanka, panama hat, canvas chest rig, AK-74 at high ready, mid-stride.
// Built on the jointed base figure (THREE.Group bones, origin on each joint). Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.335;                                          // left-hand hold on the handguard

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
  // body attitude: walking forward, left foot leading, chest turned a little to his left
  J.hips.position.y = 0.934;
  J.hips.rotation.set(0, -8*D, 0);
  J.spine.rotation.set(0, -2*D, -3*D);
  J.chest.rotation.set(0, -4*D, -3*D);
  J.neck.rotation.set(0, 2*D, 3*D);
  J.head.rotation.set(0, -8*D, 1*D);
  J.l_clavicle.rotation.set(0, -14*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.205, 0.095, -0.115), V(1, 0, -0.10), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.165, 0.095, 0.135), V(1, 0, 0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, -18*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6,4], middle:[76,88], ring:[80,88], pinky:[84,86]} : {index:[44,62], middle:[46,66], ring:[48,66], pinky:[50,64]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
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
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(VFGX, 0.002, 0), V(1, 0, 0), -118*D, -1, V(0.0, -0.066, 0.043));   // left hand under the wooden handguard
  // rifle at high ready: grip in front of the right ribs, muzzle up and to the left
  const qR = qEuler(8*D, 40*D, 30*D, 'YZX');
  const RW = new THREE.Matrix4().compose(V(0.315, 1.10, 0.20), qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.15, -0.8, 1.2), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.05, -0.8, -1.3), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'su-1980', name:'Soviet Motor Rifleman (1980s)', nation:'Soviet Union',
  role:'Cold War rifleman with an AK-74 (jointed, ready to animate)',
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
  const uni = marpat(3, '#8d8456', [['#898053', 40, 9], ['#91885a', 34, 8], ['#847b4f', 18, 6]], '#8b8255');   // sun-faded cotton
  const cover = uni;
  const uniD = paint(0x6f683f, sm()), rigC = paint(0x5a5f3a, sm()), rigD = paint(0x474c2d, sm()), web = paint(0x6a6843, sm());
  const skin = paint(0xc98f6c, sm({roughness:0.78})), skinD = paint(0xa56d50, sm()), brow = M(0x6b4a2c, sm()), nail = M(0xd9ab90, sm()), iris = M(0x4a6a78, sm());
  const leather = paint(0x6b4527, sm()), bootM = paint(0x3d3c3a, sm()), bootD = paint(0x2f2e2d, sm()), sole = M(0x26231f, sm());
  const wood = paint(0x9a5526, sm({roughness:0.55})), woodD = paint(0x74401d, sm()), bake = paint(0xa8451c, sm({roughness:0.45})), bakeD = paint(0x86351a, sm());
  const blk = M(0x2b2a26, sm({roughness:0.6})), gun = M(0x34373a, sm({roughness:0.45})), gunD = M(0x222426, sm({roughness:0.6})), metal = M(0x6a6d6f, sm({roughness:0.4}));
  const brass = mats.brass, linen = M(0xddd6c2, sm()), tog = M(0xb08d58, sm()), team = mats.team;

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
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.156,0.03],[0.150,0.08],[0.13,0.13],[0,0.135]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.114],[0.157,-0.112],[0.1645,-0.10],[0.1635,-0.06],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.058,0.27],[0.066,0.275],[0.067,0.313],[0.06,0.314]], 20).scale(0.95, 1, 1.05), linen, -0.004, 0, 0, CH);   // white collar liner
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }

  // jacket front: fly placket and chest patch pockets
  for(const y of [0.03, 0.09, 0.15, 0.20]) add(C(0.006, 0.005, 10), uniD, 0.1165 - Math.max(0, y-0.14)*0.12, y, 0.012, CH).rotation.z = Math.PI/2;
  // yoke seam across the back
  plate(crescent(0.10, 0.155, 0.118, 0.176, 126, 234, 12), 0.165, 0.169, uniD, CH, 0.001);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.022, 0.02, 0.028, 14, 10), skin, 0.076, -0.006, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.030, 0.022, 0.029, 16, 10), skin, 0.054, 0.052, 0.036*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  A(new THREE.SphereGeometry(1, 18, 10, -Math.PI/2, Math.PI, 0.28*Math.PI, 0.40*Math.PI).scale(0.102, 0.114, 0.083), brow, 0.004, 0.09, 0, HD); // hair at the back
  for(const s of [-1,1]){
    A(rbox(0.026, 0.032, 0.006, 0.003), brow, 0.024, 0.1, 0.08*s, HD);                 // sideburns
    A(ell(0.008, 0.008, 0.021, 10, 6), brow, 0.103, 0.028, 0.016*s, HD).rotation.x = 0.35*s;   // moustache
  }
  for(const s of [-1,1]){                                                          // eyes, lids, nostrils
    A(ell(0.007, 0.0075, 0.0125, 12, 8), M(0xe9e4da, sm()), 0.0965, 0.0795, 0.031*s, HD);
    A(ell(0.003, 0.0055, 0.0055, 10, 8), iris, 0.1025, 0.0795, 0.031*s, HD);
    A(ell(0.008, 0.004, 0.0145, 10, 6), skinD, 0.0965, 0.087, 0.031*s, HD);
    A(ell(0.007, 0.003, 0.013, 10, 6), skinD, 0.0955, 0.0715, 0.031*s, HD);
  }
  // ---------- panama hat ----------
  const HT = new THREE.Group(); HD.add(HT); HT.position.set(0.002, 0.122, 0); HT.rotation.z = 0.09;
  const hs = g => g.scale(1.0, 1, 0.87);
  A(hs(lathe([[0.100,0.0],[0.1155,0.0],[0.1155,0.02],[0.112,0.06],[0.107,0.084],[0.098,0.097],[0.085,0.1],[0.05,0.09],[0,0.086]], 28)), uni, 0, 0, 0, HT);   // crown
  A(hs(new THREE.TorusGeometry(0.101, 0.0035, 5, 32).rotateX(Math.PI/2)), uniD, 0, 0.0965, 0, HT);                       // crown edge seam
  { // wide brim: dips front and back, lifts slightly at the sides
    const nP = 44, pos = [], idx = [], rr = [[0.104,0.006],[0.135,0.003],[0.168,-0.006],[0.19,-0.014],[0.192,-0.018],[0.188,-0.019],[0.166,-0.011],[0.134,-0.003],[0.104,0.0]];
    const by = (r, y, ph) => y + (r-0.104)/0.088*(0.016*Math.pow(Math.sin(ph), 2) - 0.007*Math.pow(Math.cos(ph), 2));
    rr.forEach(([r, y]) => { for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2; pos.push(r*Math.cos(ph), by(r, y, ph), r*0.89*Math.sin(ph)); } });
    for(let i=0;i<rr.length-1;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const um = uni.clone(); um.side = THREE.DoubleSide; um.userData = uni.userData; add(cuv(g), um, 0, 0, 0, HT);
    for(const [r, y] of [[0.122,0.0045],[0.138,0.0025],[0.154,-0.002],[0.17,-0.0065],[0.184,-0.0118]]){           // concentric stitching
      const P = []; for(let j=0;j<40;j++){ const ph = j/40*Math.PI*2; P.push(V(r*Math.cos(ph), by(r, y, ph)+0.0004, r*0.89*Math.sin(ph))); }
      add(tube(P, 0.0013, 60, 4, true), uniD, 0, 0, 0, HT); }
  }
  A(hs(lathe([[0.113,0.004],[0.1195,0.004],[0.1185,0.027],[0.112,0.027]], 32)), team, 0, 0, 0, HT);                       // team hat band
  A(hs(lathe([[0.112,0.027],[0.117,0.027],[0.1165,0.033],[0.111,0.033]], 32)), uniD, 0, 0, 0, HT);
  for(const s of [-1,1]) for(const a of [70, 100]){ const m = add(new THREE.TorusGeometry(0.0055, 0.002, 5, 10), metal, 0.112*Math.cos(a*D), 0.055, 0.0985*Math.sin(a*D)*s, HT); m.rotation.y = -s*(a-90)*D; } // vents
  for(const s of [-1,1]) strap(HD, V(0.03, 0.118, 0.093*s), V(0.022, 0.02, 0.071*s), 0.007, 0.003, leather, V(0,0,s));   // chin cord
  for(const s of [-1,1]) strap(HD, V(0.022, 0.024, 0.071*s), V(0.066, -0.026, 0.032*s), 0.007, 0.003, leather, V(0.3,-0.5,s));
  strap(HD, V(0.066, -0.026, 0.034), V(0.066, -0.026, -0.034), 0.007, 0.004, leather, V(0.3,-1,0));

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
    // bare hand
    A(new THREE.CylinderGeometry(0.031, 0.031, 0.05, 14).scale(1, 1, 0.8), skin, 0, 0.012, 0, HA);
    A(rbox(0.08, 0.092, 0.029, 0.012), skin, 0, -0.052, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);
    A(ell(0.036, 0.012, 0.009, 10, 6), skin, 0, -0.088, 0.012*s, HA);
    for(const f of Object.keys(FING)){
      const [fx, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.95, r*0.8, 0.004, 8, 6), skinD, 0, -0.002, r*0.75*s, J[p+f+'2']);           // knuckle crease
      A(rbox(r*1.1, 0.011, 0.003, 0.001), nail, 0, -l2*0.92, r*0.82*s, J[p+f+'2']);
      A(rbox(0.003, 0.03, 0.003, 0.001), skinD, fx, -0.062, 0.0145*s, HA);                   // tendon
    }
    A(capsule(0.04, 0.012, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.003, 0.014, 0.012, 0.001), nail, 0.0095, -0.026, 0, J[p+'thumb2']);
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
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    onLimb(A(rbox(0.012, 0.1, 0.08, 0.005), uni, 0, 0, 0, SH), s, 90, -0.045, 0.054);     // sewn knee patch
    // tall kirza jackboot
    A(lathe([[0.0004,-0.41],[0.05,-0.405],[0.053,-0.36],[0.057,-0.30],[0.063,-0.22],[0.067,-0.15],[0.0685,-0.118],[0.066,-0.112],[0.055,-0.116],[0.0004,-0.118]], 20).scale(1.12, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.066,-0.128],[0.0705,-0.127],[0.0705,-0.114],[0.066,-0.111]], 20).scale(1.12, 1, 1), bootD, 0, 0, 0, SH);
    for(const y of [-0.355, -0.335, -0.312]) A(new THREE.TorusGeometry(0.0545, 0.0035, 5, 20).rotateX(Math.PI/2).scale(1.12, 1, 1), bootD, 0, y, 0, SH).rotation.z = 0.12;   // creases at the ankle
    onLimb(A(rbox(0.006, 0.23, 0.012, 0.002), bootD, 0, 0, 0, SH), s, -90, -0.25, 0.066).rotation.z = -0.06;  // back seam
    for(const k of [-1,1]) onLimb(A(rbox(0.005, 0.045, 0.014, 0.002), leather, 0, 0, 0, SH), s, k*12, -0.135, 0.07);  // pull loops
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    for(const t of [0.15, 0.4]){ const m = A(rbox(0.012, 0.007, 0.062 - t*0.02, 0.003), bootD, 0.052 + 0.1*t, 0.02 - 0.07*t, 0, FT); m.rotation.z = -0.6; }   // instep creases
    const hw = x => x < -0.05 ? 0.041 : x < 0.06 ? 0.045 : 0.05;
    for(let i=0;i<5;i++){ const x = -0.058 + i*0.05; A(rbox(i < 2 ? 0.045 : 0.016, 0.006, 2*hw(x)*1.05 + 0.004, 0.002), sole, x, -0.092, 0, FT); } // tread lugs
    // toe box
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.05, 0.0), -0.027, -0.013, sole, TO, 0.003);
    plate(grow(to, 1.025, 0.0), -0.016, -0.009, bootD, TO, 0.002);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootM, 0.078, 0.002, 0, TO);                   // toe cap
    for(let i=0;i<2;i++) A(rbox(0.016, 0.006, 0.104, 0.002), sole, 0.02 + i*0.05, -0.024, 0, TO);
  }


  // =====================================================================
  // AK-74 (parented to the right hand through the 'rifle' joint); y = 0 is the bore line
  // =====================================================================
  const R = J.rifle, rx = (m) => { m.rotation.z = Math.PI/2; return m; }, rz = (m) => { m.rotation.x = Math.PI/2; return m; };
  A(rbox(0.262, 0.058, 0.032, 0.004), gun, 0.111, -0.02, 0, R);                       // stamped receiver
  { const g = new THREE.CylinderGeometry(0.0165, 0.0165, 0.215, 14); rx(add(g, gun, 0.09, 0.014, 0, R)).scale.set(1.15, 1, 1); }  // dust cover
  for(let i=0;i<5;i++) rx(add(C(0.0172, 0.004, 14), gunD, 0.04 + i*0.03, 0.014, 0, R)).scale.set(1.15, 1, 1);   // cover ribs
  for(const s of [-1,1]){ A(rbox(0.03, 0.016, 0.003, 0.001), gunD, 0.145, -0.036, 0.0165*s, R);                  // mag-well dimple
    for(const x of [0.0, 0.045, 0.075, 0.215]) rz(add(C(0.0035, 0.004, 8), metal, x, -0.032, 0.0165*s, R)); }     // rivets
  A(rbox(0.14, 0.012, 0.004, 0.0015), gunD, 0.105, -0.007, 0.018, R).rotation.z = 0.06;                            // selector lever
  rz(add(C(0.009, 0.006, 10), gunD, 0.04, -0.012, 0.018, R));
  A(rbox(0.055, 0.012, 0.004, 0.001), metal, 0.155, 0.008, 0.0165, R);                                             // bolt carrier in the port
  rz(add(C(0.0045, 0.026, 8), metal, 0.178, 0.008, 0.028, R)); add(new THREE.SphereGeometry(0.006, 8, 6), metal, 0.178, 0.008, 0.041, R); // charging handle
  A(rbox(0.012, 0.012, 0.018, 0.002), gunD, -0.02, 0.012, 0, R);                                                    // cover catch
  // pistol grip, trigger, guard
  extrude([[0.016,-0.046],[0.056,-0.046],[0.05,-0.08],[0.03,-0.152],[-0.008,-0.152],[0.002,-0.11],[0.012,-0.075]], 0.03, bakeD, 0, R, 0.006);
  for(let i=0;i<4;i++) for(const s of [-1,1]) A(rbox(0.026, 0.003, 0.002, 0.0008), bake, 0.026 - i*0.004, -0.09 - i*0.014, 0.0165*s, R);
  A(rbox(0.062, 0.005, 0.012, 0.002), gun, 0.082, -0.084, 0, R); A(rbox(0.005, 0.036, 0.012, 0.002), gun, 0.112, -0.066, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.062, 0, R).rotation.z = 0.25;
  A(rbox(0.005, 0.026, 0.014, 0.001), gunD, 0.104, -0.062, 0, R).rotation.z = -0.3;                               // mag catch
  // curved bakelite magazine
  extrude([[0.112,-0.04],[0.176,-0.04],[0.182,-0.09],[0.196,-0.14],[0.218,-0.188],[0.166,-0.212],[0.142,-0.16],[0.122,-0.105]], 0.024, bake, 0, R, 0.004);
  A(rbox(0.064, 0.009, 0.03, 0.002), bakeD, 0.193, -0.2, 0, R).rotation.z = 0.43;
  for(const s of [-1,1]){ const P = [[0.168,-0.06],[0.173,-0.1],[0.186,-0.146],[0.203,-0.184]];
    for(let i=0;i<3;i++) strap(R, V(P[i][0], P[i][1], 0.0135*s), V(P[i+1][0], P[i+1][1], 0.0135*s), 0.006, 0.003, bakeD, V(0,0,s), 0.003);
    for(let i=0;i<3;i++) A(rbox(0.036, 0.004, 0.003, 0.001), bakeD, 0.143 + i*0.012, -0.08 - i*0.035, 0.0135*s, R).rotation.z = 0.12 + i*0.13; }
  // fixed wooden stock with the lightening groove
  extrude([[-0.018,0.01],[-0.018,-0.044],[-0.07,-0.048],[-0.246,-0.118],[-0.25,-0.012],[-0.14,-0.002]], 0.034, wood, 0, R, 0.006);
  for(const s of [-1,1]) A(rbox(0.09, 0.014, 0.004, 0.0015), woodD, -0.16, -0.045, 0.0185*s, R).rotation.z = 0.17;
  A(rbox(0.008, 0.112, 0.038, 0.003), gun, -0.254, -0.065, 0, R).rotation.z = 0.02; A(rbox(0.02, 0.05, 0.036, 0.004), gun, -0.022, -0.018, 0, R);
  // rear sight block and leaf, lower + upper wooden handguards, gas tube
  A(rbox(0.05, 0.036, 0.03, 0.003), gun, 0.262, 0.012, 0, R); A(rbox(0.05, 0.006, 0.014, 0.0015), gunD, 0.272, 0.036, 0, R).rotation.z = 0.12;
  A(rbox(0.006, 0.012, 0.018, 0.001), gunD, 0.25, 0.036, 0, R);
  extrude([[0.286,-0.036],[0.3,-0.041],[0.41,-0.033],[0.428,-0.024],[0.428,0.004],[0.286,0.006]], 0.03, wood, 0, R, 0.008);
  for(const s of [-1,1]) A(rbox(0.1, 0.006, 0.003, 0.001), woodD, 0.356, -0.012, 0.0232*s, R);
  rx(A(C(0.0155, 0.128, 12), wood, 0.352, 0.022, 0, R)); A(rbox(0.012, 0.05, 0.036, 0.003), gun, 0.432, 0.0, 0, R); A(rbox(0.01, 0.046, 0.038, 0.003), gun, 0.288, -0.006, 0, R);
  rx(add(C(0.009, 0.05, 10), gun, 0.44, 0.022, 0, R)); A(rbox(0.032, 0.04, 0.02, 0.003), gun, 0.472, 0.012, 0, R).rotation.z = -0.25;     // gas block
  // barrel, cleaning rod, front sight, two-chamber muzzle brake
  rx(add(C(0.0085, 0.2, 12), gun, 0.52, 0, 0, R)); rx(add(C(0.003, 0.17, 6), metal, 0.51, -0.017, 0, R));
  A(rbox(0.03, 0.03, 0.02, 0.003), gun, 0.576, 0.004, 0, R); A(rbox(0.016, 0.03, 0.01, 0.002), gun, 0.578, 0.03, 0, R);
  for(const s of [-1,1]) A(rbox(0.014, 0.02, 0.003, 0.001), gun, 0.578, 0.05, 0.007*s, R); add(C(0.002, 0.02, 6), gunD, 0.578, 0.048, 0, R);
  A(rbox(0.014, 0.012, 0.008, 0.001), gun, 0.576, -0.017, 0, R);
  rx(add(C(0.0135, 0.078, 14), gun, 0.647, 0, 0, R)); rx(add(C(0.0145, 0.012, 14), gunD, 0.612, 0, 0, R)); rx(add(C(0.006, 0.002, 10), blk, 0.687, 0, 0, R));
  for(const s of [-1,1]) for(const x of [0.655, 0.672]) A(rbox(0.008, 0.012, 0.003, 0.001), blk, x, 0, 0.013*s, R);
  // sling swivels
  A(new THREE.TorusGeometry(0.009, 0.002, 5, 10), metal, 0.455, 0.0, -0.022, R); A(new THREE.TorusGeometry(0.009, 0.002, 5, 10), metal, -0.21, -0.075, -0.022, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.28,1.24], spine:[1.34,1.24], chest:[1.34,1.24], neck:[1.2,1.2], clavicle:[1.3,1.6],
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
  // KIT laid on the finished body: everything below is ray-cast onto the clothed torso
  // =====================================================================
  root.updateMatrixWorld(true);
  const boneOf = o => { while(o && !(o.name && J[o.name] === o)) o = o.parent; return o; };
  const torsoList = () => { root.updateMatrixWorld(true); const L = [];
    root.traverse(o => { if(o.isMesh && [J.hips, J.spine, J.chest, J.l_clavicle, J.r_clavicle].includes(boneOf(o))) L.push(o); }); return L; };
  const ray = new THREE.Raycaster();
  function hit(bone, list, c, d, out=0){                          // surface point seen from outside, in bone space
    const o = bone.localToWorld(c.clone().addScaledVector(d, 0.7)), e = bone.localToWorld(c.clone());
    ray.set(o, e.clone().sub(o).normalize()); ray.far = 0.7;
    const h = ray.intersectObjects(list, false)[0];
    const p = h ? bone.worldToLocal(h.point.clone()) : c.clone();
    return p.addScaledVector(d, out); }
  const dirT = th => V(Math.cos(th*D), 0, Math.sin(th*D));
  // frame on the torso: +X outward, +Y up, +Z along the body
  function spot(bone, list, th, y, out=0){
    const c = V(0, y, 0), p = hit(bone, list, c, dirT(th)), a = hit(bone, list, c, dirT(th-6)), b = hit(bone, list, c, dirT(th+6));
    const t = b.sub(a), n = V(t.z, 0, -t.x).normalize(); if(n.dot(dirT(th)) < 0) n.negate();
    const g = new THREE.Group(); g.position.copy(p).addScaledVector(n, out); g.rotation.y = Math.atan2(-n.z, n.x); bone.add(g); return g; }
  // curved panel that follows the body between two angles and heights
  function wrapPanel(bone, list, t0, t1, y0, y1, thick, mat, nT=14){
    const pos = [], idx = [], nY = 3, W = nT+1, th = i => t0 + (t1-t0)*i/nT;
    const ringMax = i => { let r = 0; for(let j=0;j<=nY;j++){ const y = y0 + (y1-y0)*j/nY, p = hit(bone, list, V(0,y,0), dirT(th(i))); r = Math.max(r, Math.hypot(p.x, p.z)); } return r; };
    const R0 = []; for(let i=0;i<=nT;i++) R0.push(ringMax(i));
    const lv = [[y0, -0.006], [y0, thick*0.7], [y0+Math.min(0.003,(y1-y0)*0.2), thick], [y1-Math.min(0.003,(y1-y0)*0.2), thick], [y1, thick*0.7], [y1, -0.006]];
    lv.forEach(([y, o]) => { for(let i=0;i<=nT;i++){ const d = dirT(th(i)); pos.push(d.x*(R0[i]+o), y, d.z*(R0[i]+o)); } });
    for(let j=0;j<lv.length-1;j++) for(let i=0;i<nT;i++){ const a = j*W+i, b = a+1, c = a+W, d = c+1; idx.push(a, c, b, b, c, d); }
    const e = lv.length; for(const i of [0, nT]) for(let j=1;j<e-1;j++){ const a = i, b = j*W+i, c = (j+1)*W+i; i ? idx.push(a, c, b) : idx.push(a, b, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const g2 = g.toNonIndexed(); g2.computeVertexNormals(); return A(g2, mat, 0, 0, 0, bone); }
  // points along a loop round the torso. c = centre, U = "up" axis of the loop plane, a0..a1 in degrees (0 = front, 90 = U)
  function loop(bone, list, c, U, a0, a1, n, out, U2){ const P = [], N = [];
    for(let i=0;i<=n;i++){ const a = (a0 + (a1-a0)*i/n)*D, d = V(Math.cos(a), 0, 0).addScaledVector(U2 && Math.sin(a) < 0 ? U2 : U, Math.sin(a)).normalize(); P.push(hit(bone, list, c, d, out)); N.push(d); }
    for(let k=0;k<2;k++) for(let i=1;i<n;i++){ const m = P[i-1].clone().add(P[i+1]).multiplyScalar(0.5); if(m.clone().sub(c).length() > P[i].clone().sub(c).length()) P[i].copy(m); }   // bridge hollows
    return {P, N}; }
  function lay(bone, L, w, t, mat){ for(let i=0;i<L.P.length-1;i++) strap(bone, L.P[i], L.P[i+1], w, t, mat, L.N[i].clone().add(L.N[i+1]), w*0.12); }

  const T0 = torsoList();
  // brown leather belt with plain brass buckle, on the jacket waist
  const BY = 0.045;
  wrapPanel(H, T0, -180, 180, BY-0.022, BY+0.022, 0.007, leather, 40);
  { const g = spot(H, T0, 0, BY, 0.008); A(rbox(0.008, 0.05, 0.066, 0.003), brass, 0, 0, 0, g); A(rbox(0.004, 0.034, 0.05, 0.002), M(0x8c6c30, sm()), 0.0045, 0, 0, g); }
  { const g = spot(H, T0, 14, BY, 0.009); A(rbox(0.006, 0.05, 0.014, 0.002), leather, 0, 0, 0, g); }
  // chest rig: canvas panel, four magazine pouches with toggles, flare/grenade pouches at the sides
  wrapPanel(CH, T0, -78, 78, -0.115, 0.055, 0.009, rigC, 26);
  wrapPanel(CH, T0, 76, 284, -0.055, -0.015, 0.007, rigD, 26);                                                    // back band
  wrapPanel(CH, T0, 166, 194, -0.062, -0.008, 0.011, web, 6);
  const pouch = (th, w, h, dp, y, big) => { const g = spot(CH, T0, th, y, 0.008 + dp/2);
    A(rbox(dp, h, w, 0.009), rigC, 0, 0, 0, g);
    A(rbox(dp+0.007, 0.05, w+0.005, 0.006), rigD, 0.002, h/2-0.018, 0, g);                                        // flap
    A(rbox(0.004, 0.05, 0.012, 0.0015), web, dp/2+0.004, h/2-0.052, 0, g);                                       // tab
    const t = A(C(0.0045, 0.028, 8), tog, dp/2+0.008, h/2-0.068, 0, g); t.rotation.x = Math.PI/2;                   // wooden toggle
    A(rbox(0.003, 0.004, w*0.9, 0.001), rigD, dp/2, -h/2+0.012, 0, g);                                            // hem stitch
    if(big) for(const k of [-1,1]) A(rbox(0.003, h*0.6, 0.003, 0.001), rigD, dp/2, -0.02, k*w*0.4, g);
    return g; };
  for(const th of [-39, -13.5, 13.5, 39]) pouch(th, 0.072, 0.155, 0.04, -0.03, true);
  for(const s of [-1,1]) for(const a of [61, 77]){ const g = pouch(s*a, 0.05, 0.095, 0.034, -0.045, false); }
  // team strip under the pouch row
  for(const s of [-1,1]) for(const a of [90, 104, 118]) wrapPanel(CH, T0, s*a-6, s*a+6, -0.05, -0.02, 0.0105, team, 4);
  // flare tubes standing in the right side pouch
  { const g = spot(CH, T0, 61, 0.02, 0.022); for(const z of [-0.014, 0.012]){ add(C(0.0095, 0.1, 10), metal, 0, 0.005, z, g); add(C(0.0105, 0.018, 10), mats.red, 0, 0.058, z, g); } }
  // shoulder straps crossing behind
  for(const s of [-1,1]){ const P = [], N = [];
    for(let i=0;i<=16;i++){ const a = (22 + 142*i/16)*D, z = (i < 9 ? 0.118 : 0.118 - 0.17*(i-8)/8)*s, d = V(Math.cos(a), Math.sin(a), 0); P.push(hit(CH, T0, V(-0.005, 0.03, z), d, s > 0 ? 0.005 : 0.0065)); N.push(d); }
    P[16].y = Math.min(P[16].y, -0.012); lay(CH, {P, N}, 0.036, 0.006, rigD);
    const b = P[3]; const k = A(rbox(0.008, 0.03, 0.046, 0.002), metal, 0, 0, 0, CH); k.position.copy(b).addScaledVector(N[3], 0.002); k.rotation.z = Math.atan2(P[4].y-P[2].y, P[4].x-P[2].x) - Math.PI/2; }
  // belt kit: canteen (right rear), entrenching tool (left), bayonet (left front), rolled cape across the small of the back
  { const g = spot(H, T0, 118, -0.03, 0.036); A(ell(0.036, 0.075, 0.062, 16, 12), rigC, 0, -0.03, 0, g); A(rbox(0.012, 0.075, 0.03, 0.003), rigD, 0.0, 0.05, 0, g).rotation.z = 0.0;
    add(C(0.017, 0.022, 12), metal, 0, 0.05, 0.022, g); A(new THREE.TorusGeometry(0.063, 0.004, 5, 20).scale(1,1,1), rigD, 0, -0.03, 0, g).rotation.y = Math.PI/2; A(rbox(0.076, 0.012, 0.03, 0.003), rigD, 0, -0.03, 0, g); 
    A(rbox(0.05, 0.02, 0.03, 0.003), rigD, -0.022, 0.082, 0, g); }
  { const g = spot(H, T0, -112, -0.05, 0.022); A(rbox(0.022, 0.16, 0.13, 0.008), rigC, 0, -0.03, 0, g); A(rbox(0.028, 0.03, 0.136, 0.004), rigD, 0, 0.04, 0, g);
    for(const z of [-0.035, 0.035]) A(rbox(0.012, 0.07, 0.018, 0.002), leather, -0.006, 0.075, z, g);
    rod(g, V(0.004, -0.1, 0), V(0.0, -0.27, 0), 0.0135, wood, 10); add(new THREE.SphereGeometry(0.0165, 10, 8), wood, 0, -0.275, 0, g); }
  { const g = spot(H, T0, -72, -0.02, 0.018); A(rbox(0.012, 0.07, 0.024, 0.002), leather, -0.004, 0.04, 0, g); A(rbox(0.018, 0.16, 0.03, 0.005), bakeD, 0.002, -0.07, 0, g); A(rbox(0.02, 0.012, 0.036, 0.002), metal, 0.002, 0.012, 0, g);
    A(rbox(0.02, 0.085, 0.026, 0.006), bake, 0.004, 0.055, 0, g); }
  { const g = spot(H, T0, 180, 0.035, 0.062), y0 = 0.0;
    const roll = A(C(0.056, 0.27, 16), rigC, 0, y0, 0, g); roll.rotation.x = Math.PI/2;
    for(const z of [-0.136, 0.136]) for(const r of [0.045, 0.028, 0.012]) A(new THREE.TorusGeometry(r, 0.003, 5, 16), rigD, 0, y0, z, g);
    for(const z of [-0.075, 0.075]){ A(new THREE.TorusGeometry(0.057, 0.0045, 5, 18).scale(1,1,2.4), leather, 0, y0, z, g); A(rbox(0.008, 0.02, 0.026, 0.002), metal, 0.058, y0+0.01, z, g); } }
  // jacket chest-pocket flaps peeking over the rig
  for(const s of [-1,1]){ const g = spot(CH, T0, s*30, 0.095, 0.003); A(rbox(0.008, 0.075, 0.092, 0.003), uni, 0, 0, 0, g); A(rbox(0.01, 0.028, 0.098, 0.003), uni, 0.002, 0.036, 0, g); add(C(0.006, 0.004, 8), uniD, 0.009, 0.028, 0, g).rotation.z = Math.PI/2; }

  // rifle sling: over the left shoulder, across the back, forward under the right arm
  const T1 = torsoList(), sa = 38*D;
  const SL = loop(CH, T1, V(0, 0.10, 0), V(0, Math.cos(sa), -Math.sin(sa)), 34, 318, 26, 0.004); lay(CH, SL, 0.028, 0.004, web);
  root.updateMatrixWorld(true);
  strap(R, V(0.455, -0.006, -0.026), toL(R, CH.localToWorld(SL.P[0].clone())), 0.026, 0.004, web, V(0,0,-1), 0.01);
  strap(R, V(-0.21, -0.08, -0.024), toL(R, CH.localToWorld(SL.P[26].clone())), 0.026, 0.004, web, V(0,0,-1), 0.01);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
