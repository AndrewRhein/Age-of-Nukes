// Chinese urban assault shield trooper — same jointed base figure as the US Marine (THREE.Group bones on the real joint
// centres). Deep crouch behind a tall ballistic shield (own 'shield' joint in the left hand), QSZ-92 pistol out past its
// right edge ('rifle' joint). Axes: +X front, +Y up, +Z his right.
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
const SG = [-0.085, 0.20];                                   // shield frame: grip bar x and height above the shield centre

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.620, 0);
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
  // body attitude: deep crouch behind the shield, left foot forward, right heel up, eyes at the viewport
  J.hips.rotation.set(0, -6*D, -12*D);
  J.spine.rotation.set(0, 0, -11*D);
  J.chest.rotation.set(0, 2*D, -7*D);
  J.neck.rotation.set(0, 0, 14*D);
  J.head.rotation.set(0, 2*D, 14*D);
  J.l_clavicle.rotation.set(0, -6*D, 0);
  J.r_clavicle.rotation.set(0, 10*D, 0);
  // legs: left sole flat; right foot rolled up on the ball, toes flat
  ik2(J.l_thigh, J.l_shin, V(0.20, 0.095, -0.17), V(1, 0.2, -0.30), LTH, LSH, -1);
  const RQ = new THREE.Quaternion().setFromAxisAngle(V(0,1,0), -20*D).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1), -38*D));
  const RA = V(-0.19, 0.032, 0.17).sub(V(0.145, -0.068, 0).applyQuaternion(RQ));      // ankle found from the ball of the foot
  ik2(J.r_thigh, J.r_shin, RA, V(1, 0, 0.42), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, RQ); J.r_toes.rotation.set(0, 0, 38*D);
  root.updateMatrixWorld(true);
  // fingers: right index straight along the frame (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // held-item frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.012, -0.066, 0), V(0.22, 0.975, 0), -8*D, 1, V(-0.004, -0.072, -0.031));
  // the pistol is the 'rifle' joint: held out past the right edge of the shield, level, pointing forward
  const RW = new THREE.Matrix4().compose(V(0.570, 1.115, 0.350), qEuler(0, 2*D, -1*D, 'YZX'), V(1,1,1));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RW.clone().multiply(RHinR).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -0.9, 0.9), LUA, LFA, 1);      // elbow down and out, clear of the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  // shield: extra joint carried by the left hand
  const SHW = new THREE.Matrix4().compose(V(0.595, 0.865, -0.035), qEuler(0, 3*D, 5*D, 'YZX'), V(1,1,1));
  const LHinS = handInRifle(V(SG[0], SG[1], 0), V(0, 1, 0), -48*D, -1, V(0.006, -0.073, 0.031));
  SHW.clone().multiply(LHinS).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.75, -1.0, -0.8), LUA, LFA, 1);     // elbow flared out from the ribs
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  const shield = joint('shield', 'l_hand', 0, 0, 0);
  new THREE.Matrix4().copy(LHinS).invert().decompose(shield.position, shield.quaternion, sc);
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
  id:'cn-shield', nation:'China', name:'Chinese Shield Trooper',
  role:'Urban assault point man: tall ballistic shield with viewport, QSZ-92 pistol',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // urban digital camo: square-pixel clusters of slate, pale grey and near-black on mid grey (own pattern)
  function digi(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, px = 4, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, len]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ let x = Math.floor(r()*n/px), y = Math.floor(r()*n/px);
        for(let j=0;j<len;j++){ const w = 1+Math.floor(r()*3), h = 1+Math.floor(r()*1.6);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(x*px+ox, y*px+oy, w*px, h*px);
          x = (x + Math.floor(r()*4) - 1 + 32) % 32; y = (y + Math.floor(r()*3) - 1 + 32) % 32; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = digi(6, '#737c84', [['#4a545d', 17, 9], ['#8d969c', 11, 6], ['#2b3238', 10, 5]], '#68727a');
  const cover = digi(3, '#66707a', [['#434d56', 15, 8], ['#838c93', 8, 5], ['#2b3238', 7, 4]], '#5a646d');
  const coy = paint(0x474f57, sm()), coyD = paint(0x363d44, sm()), web = paint(0x646c70, sm());
  const tanM = paint(0x9a8d70, sm()), od = paint(0x4d555a, sm());
  const skin = paint(0xc99a72, sm({roughness:0.78})), skinD = paint(0xa87a58, sm()), brow = M(0x1c1714, sm());
  const bala = paint(0x32383e, sm()), hard = paint(0x525b63, sm({roughness:0.6})), hardD = paint(0x3d454c, sm({roughness:0.6}));
  const glove = paint(0x3f464c, sm()), gloveD = paint(0x5d5b50, sm());
  const bootM = paint(0x34383b, sm()), bootD = paint(0x282b2e, sm()), sole = M(0x1b1c1d, sm()), lace = M(0x70777a, sm());
  const white = M(0xeceade, {roughness:0.3});
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x8f7d5d, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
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
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), od, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), coyD, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), coyD, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }

  // ---------- heavy assault vest: thick panels, throat collar, groin flap ----------
  const FA = [0.116, 0.176], FO = [0.160, 0.192];
  const BA = [0.116, 0.176], BO = [0.152, 0.190];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -52, 52, 14), -0.118, 0.155, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.004, FO[1], -36, 36, 10), 0.15, 0.21, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.118, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  A(lathe([[0.076,0.25],[0.092,0.252],[0.099,0.262],[0.095,0.305],[0.087,0.312],[0.080,0.306]], 22).scale(0.86, 1, 1), coyD, -0.004, 0, 0, CH);   // collar
  for(const s of [-1,1]){
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.130, 0.190, t0, t1, 14), -0.12, 0.07, coyD, CH, 0.005);
    for(const y of [-0.10, 0.04]) plate(crescent(0.128, 0.189, 0.133, 0.194, t0+4, t1-4, 14), y, y+0.02, web, CH, 0.002);
    for(const tc of [68, 90, 112]){ const tt = s*tc; plate(crescent(0.129, 0.190, 0.135, 0.197, tt-9, tt+9, 5), -0.045, 0.012, team, CH, 0.002); }
    const st = A(new THREE.TorusGeometry(0.128, 0.013, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.6);
    A(ell(0.072, 0.018, 0.036, 14, 8), coyD, -0.01, 0.284, 0.102*s, CH);
    A(rbox(0.022, 0.034, 0.05, 0.004), web, 0.135, 0.205, 0.1*s, CH).rotation.z = -0.6;
    // two pistol-magazine pouches each side of the front
    for(const zc of [0.055, 0.100]){ const th = Math.asin(zc*s/FO[1])/D;
      onEll(A(rbox(0.032, 0.085, 0.036, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.065, 0.014);
      onEll(A(rbox(0.036, 0.028, 0.04, 0.005), hard, 0, 0, 0, CH), FO[0], FO[1], th, -0.026, 0.016);
      onEll(add(C(0.005, 0.004, 8), metal, 0, 0, 0, CH), FO[0], FO[1], th, -0.03, 0.035).rotation.z = Math.PI/2; }
  }
  for(const y of [0.012, 0.05, 0.088]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.004, FO[1]+0.004, -46, 46, 12), y, y+0.02, web, CH, 0.002);
  // two flash-bang canisters on the right chest, radio on the left chest, blank patch
  for(const th of [24, 38]){ onEll(add(C(0.019, 0.085, 12), hardD, 0, 0, 0, CH), FO[0], FO[1], th, 0.075, 0.018);
    onEll(add(C(0.0195, 0.012, 12), tanM, 0, 0, 0, CH), FO[0], FO[1], th, 0.085, 0.018); onEll(add(C(0.012, 0.022, 10), metal, 0, 0, 0, CH), FO[0], FO[1], th, 0.126, 0.018);
    onEll(A(rbox(0.004, 0.045, 0.012, 0.0015), metal, 0, 0, 0, CH), FO[0], FO[1], th, 0.112, 0.038); }
  onEll(A(rbox(0.036, 0.11, 0.062, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], -30, 0.06, 0.018);
  onEll(A(rbox(0.030, 0.06, 0.052, 0.005), gunD, 0, 0, 0, CH), FO[0], FO[1], -30, 0.135, 0.016);
  rod(CH, V(0.150, 0.155, -0.10), V(0.128, 0.31, -0.112), 0.0045, blk, 6);
  onEll(A(rbox(0.005, 0.032, 0.075, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], -4, 0.175, 0.0);
  onEll(A(rbox(0.055, 0.11, 0.08, 0.012), coy, 0, 0, 0, CH), 0.13, 0.19, -128, -0.05, 0.028);          // first-aid pouch
  onEll(A(rbox(0.008, 0.02, 0.05, 0.002), mats.red, 0, 0, 0, CH), 0.13, 0.19, -128, -0.03, 0.056);
  // compact assault pack with a pry bar strapped across it
  A(rbox(0.105, 0.31, 0.25, 0.028), cover, -0.198, 0.045, 0, CH);
  A(rbox(0.045, 0.16, 0.20, 0.016), coy, -0.262, -0.01, 0, CH); A(rbox(0.05, 0.03, 0.206, 0.008), coyD, -0.264, 0.07, 0, CH);
  for(const s of [-1,1]){ A(rbox(0.115, 0.32, 0.022, 0.003), web, -0.2, 0.045, 0.085*s, CH); A(rbox(0.012, 0.02, 0.03, 0.003), blk, -0.260, 0.12, 0.085*s, CH); }
  A(rbox(0.012, 0.03, 0.11, 0.003), team, -0.287, -0.02, 0, CH);
  A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), web, -0.175, 0.198, 0, CH).rotation.y = Math.PI/2;
  { const a = V(-0.262, -0.10, 0.165), b = V(-0.262, 0.27, -0.10), d = b.clone().sub(a).normalize();
    rod(CH, a, b, 0.0105, mats.red, 10); rod(CH, a, a.clone().addScaledVector(d, 0.09), 0.013, metal, 8);
    const c = A(rbox(0.012, 0.07, 0.026, 0.003), metal, b.x+0.012, b.y+0.008, b.z-0.018, CH); c.rotation.x = 1.0;
    const f = A(rbox(0.010, 0.05, 0.034, 0.003), metal, a.x, a.y-0.016, a.z+0.012, CH); f.rotation.x = -0.62;
    for(const t of [0.24, 0.72]){ const q = a.clone().lerp(b, t); A(rbox(0.032, 0.03, 0.034, 0.003), web, q.x, q.y, q.z, CH).rotation.x = -0.62; } }
  // duty belt with drop holster on the right, groin flap
  A(lathe([[0.183,0.012],[0.193,0.014],[0.193,0.056],[0.178,0.058]], 24).scale(0.71, 1, 1), coyD, -0.004, 0, 0, H);
  A(rbox(0.012, 0.036, 0.05, 0.004), metal, 0.136, 0.035, 0, H);
  for(const a of [118, 148, 212, 240]){ const x = 0.137*Math.cos(a*D)-0.004, z = 0.193*Math.sin(a*D);
    const m = A(rbox(0.04, 0.075, 0.055, 0.008), coy, x*1.1, 0.02, z*1.06, H); m.rotation.y = ellRot(0.137, 0.193, a); }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), bala, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), bala, 0.008, 0.088, 0, HD);                  // cranium (balaclava)
  A(ell(0.075, 0.076, 0.068, 20, 14), bala, 0.024, 0.034, 0, HD);                   // jaw
  A(ell(0.026, 0.021, 0.03, 12, 8), bala, 0.082, -0.004, 0, HD);
  A(ell(0.030, 0.026, 0.024, 12, 8), bala, 0.092, 0.046, 0, HD);                    // nose under the cloth
  A(ell(0.022, 0.022, 0.058, 14, 10), skin, 0.088, 0.082, 0, HD);                   // eye opening
  A(ell(0.010, 0.016, 0.010, 10, 8), skin, 0.108, 0.076, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.007, 0.0055, 0.012, 10, 8), white, 0.1035, 0.080, 0.029*s, HD);
    A(ell(0.0035, 0.0052, 0.0052, 8, 6), brow, 0.1088, 0.080, 0.028*s, HD);
    A(rbox(0.008, 0.006, 0.028, 0.002), brow, 0.109, 0.095, 0.028*s, HD).rotation.x = 0.10*s; }

  // ---------- helmet (ECH with cover) ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.69 - 0.15*Math.cos(ph) - 0.07*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x59636c), roughness:0.6, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.006, 72, 6, true), blk, 0, 0, 0, HD);
  const band = (p0, p1, k, mat, r, th=1.08) => { const pts = []; for(let j=0;j<=16;j++) pts.push(hpt(p0 + (p1-p0)*j/16, th, k)); return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  for(const s of [-1,1]) band(s*62*D, s*150*D, 1.015, team, 0.010);
  band(-0.35, 0.35, 1.01, hardD, 0.006, 0.55); 
  for(const s of [-1,1]) { const c = []; for(let i=0;i<=10;i++){ const th = 0.25 + i*0.075; c.push(hpt(s*28*D, th, 1.008)); } add(tube(c, 0.0045, 14, 5), hardD, 0, 0, 0, HD); }   // crown ribs
  // swing-down ballistic face visor on side pivots, with a heavy brow frame
  const vR = 0.150, vis = M(0x9cc3cf, {roughness:0.1, transparent:true, opacity:0.34, side:THREE.DoubleSide, flatShading:false, depthWrite:false}); 
  add(new THREE.CylinderGeometry(vR, vR-0.010, 0.135, 20, 1, true, Math.PI/2-64*D, 128*D).scale(1, 1, 0.93), vis, 0.012, 0.053, 0, HD);
  const arc = (y, r, rad, a, mat) => { const p = []; for(let i=0;i<=16;i++){ const t = (-a + 2*a*i/16)*D; p.push(V(0.012 + r*Math.cos(t), y, 0.93*r*Math.sin(t))); } add(tube(p, rad, 26, 6), mat, 0, 0, 0, HD); };
  arc(0.122, vR, 0.010, 68, hardD); arc(-0.014, vR-0.010, 0.0045, 64, blk);
  for(const s of [-1,1]){ const e = V(0.012+vR*Math.cos(64*D), 0.055, 0.93*vR*Math.sin(64*D)*s);
    rod(HD, V(e.x, 0.122, e.z), V(e.x-0.003, -0.014, e.z*0.94), 0.0045, blk, 6);
    strap(HD, V(e.x, 0.122, e.z), V(0.0, 0.118, 0.128*s), 0.026, 0.009, hardD, V(0, 0, s), 0.01);
    add(C(0.021, 0.018, 16), hard, -0.002, 0.118, 0.130*s, HD).rotation.x = Math.PI/2; add(C(0.010, 0.006, 6), metal, -0.002, 0.118, 0.141*s, HD).rotation.x = Math.PI/2;
    strap(HD, V(0.004, 0.09, 0.105*s), V(0.066, -0.026, 0.040*s), 0.014, 0.003, blk, V(0.2, -0.2, s)); }
  A(ell(0.026, 0.013, 0.036, 12, 8), blk, 0.077, -0.026, 0, HD);
  // neck guard skirt and small helmet light
  A(new THREE.CylinderGeometry(0.128, 0.140, 0.075, 16, 1, true, Math.PI*1.5-66*D, 132*D).scale(1, 1, 0.93), paint(0x363d44, sm({side:THREE.DoubleSide})), 0.0, 0.050, 0, HD);
  { const p = hpt(-112*D, 1.32, 1.04); rod(HD, p.clone().add(V(-0.03,0,-0.008)), p.clone().add(V(0.04,0,-0.008)), 0.011, blk, 10); add(C(0.0095, 0.003, 10), white, p.x+0.041, p.y, p.z-0.008, HD).rotation.z = Math.PI/2; }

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
    // hard shoulder cap (two lames) and elbow cup
    { const q = A(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI*2, 0, Math.PI*0.52).scale(0.070, 0.070, 0.066), hard, 0, -0.028, 0.012*s, UA); q.rotation.x = 0.55*s;
      onLimb(A(rbox(0.012, 0.075, 0.088, 0.005), hard, 0, 0, 0, UA), s, 0, -0.105, 0.064); onLimb(A(rbox(0.012, 0.045, 0.076, 0.005), hardD, 0, 0, 0, UA), s, 0, -0.155, 0.060);
      A(ell(0.030, 0.052, 0.042, 14, 10), hard, -0.030, -0.004, 0, FAr); A(new THREE.CylinderGeometry(0.0485, 0.047, 0.018, 16), blk, 0, -0.055, 0, FAr);
      onLimb(A(rbox(0.010, 0.11, 0.055, 0.004), hard, 0, 0, 0, FAr), s, -20, -0.135, 0.046); }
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
    A(new THREE.CylinderGeometry(0.066, 0.064, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
    onLimb(A(rbox(0.008, 0.026, 0.02, 0.003), blk, 0, 0, 0, TH), s, 0, -0.375, 0.066);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // knee pad
    A(rbox(0.024, 0.115, 0.092, 0.011), hardD, 0.052, -0.030, 0, SH);
    A(rbox(0.018, 0.17, 0.082, 0.008), hard, 0.062, -0.155, 0, SH); A(rbox(0.010, 0.15, 0.022, 0.004), hardD, 0.073, -0.155, 0, SH);   // shin guard
    A(new THREE.CylinderGeometry(0.060, 0.059, 0.02, 16).scale(1, 1, 0.95), blk, 0, -0.195, 0, SH);
    A(ell(0.022, 0.06, 0.042, 14, 10), hard, 0.066, -0.030, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), hardD, 0.086, -0.030, 0, SH);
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
  // empty drop holster on the right thigh
  { const T = J.r_thigh, g = new THREE.Group(); T.add(g); g.position.set(-0.012, -0.20, 0.098);
    A(rbox(0.09, 0.13, 0.014, 0.005), coyD, 0, 0, 0, g); A(rbox(0.05, 0.12, 0.036, 0.008), blk, 0.004, -0.005, 0.021, g); A(rbox(0.056, 0.014, 0.040, 0.004), web, 0.004, 0.02, 0.022, g);
    A(new THREE.CylinderGeometry(0.0855, 0.083, 0.024, 18).scale(1, 1, 0.95), web, 0, -0.2, 0, T); }


  // =====================================================================
  // QSZ-92 pistol (0.19 m), parented to the right hand via 'rifle'
  // =====================================================================
  const R = J.rifle, rz = m => { m.rotation.z = Math.PI/2; return m; }, rx = m => { m.rotation.x = Math.PI/2; return m; };
  extrude([[-0.040,0.036],[0.146,0.036],[0.150,0.030],[0.150,0.008],[-0.046,0.008],[-0.046,0.026]], 0.027, gun, 0, R, 0.004);     // slide
  extrude([[-0.050,0.010],[0.132,0.010],[0.132,-0.012],[0.075,-0.016],[-0.030,-0.018],[-0.052,-0.004]], 0.026, blk, 0, R, 0.004); // frame
  extrude([[-0.024,-0.012],[0.032,-0.012],[0.026,-0.04],[0.014,-0.116],[-0.034,-0.116],[-0.030,-0.07]], 0.029, blk, 0, R, 0.005);  // grip
  A(rbox(0.052, 0.012, 0.032, 0.003), gunD, -0.010, -0.121, 0, R);
  for(let i=0;i<5;i++) A(rbox(0.003, 0.018, 0.0285, 0.001), gunD, -0.036+i*0.007, 0.022, 0, R);
  A(rbox(0.040, 0.012, 0.002, 0.0008), metal, 0.045, 0.026, 0.0135, R);
  A(rbox(0.050, 0.005, 0.011, 0.002), blk, 0.052, -0.046, 0, R); A(rbox(0.005, 0.036, 0.011, 0.002), blk, 0.077, -0.030, 0, R); A(rbox(0.004, 0.022, 0.006, 0.0015), metal, 0.046, -0.026, 0, R);
  rz(add(C(0.0075, 0.012, 10), metal, 0.152, 0.021, 0, R)); rz(add(C(0.005, 0.002, 8), mats.dark, 0.1585, 0.021, 0, R));
  A(rbox(0.005, 0.007, 0.004, 0.001), white, 0.140, 0.039, 0, R); A(rbox(0.008, 0.008, 0.020, 0.0015), gunD, -0.036, 0.039, 0, R);
  A(rbox(0.050, 0.024, 0.027, 0.004), gunD, 0.108, -0.024, 0, R); rz(add(C(0.011, 0.012, 12), blk, 0.138, -0.024, 0, R)); rz(add(C(0.009, 0.002, 12), white, 0.1445, -0.024, 0, R));
  // =====================================================================
  // BALLISTIC SHIELD (1.28 x 0.60 m): own joint, carried by the left hand. x = towards the enemy.
  // Flat centre panel with a viewport opening and two angled wings, rubber edge, lamps, team band.
  // =====================================================================
  const Q = J.shield, HH = 0.64, HW = 0.185, WW = 0.125, WA = 0.42, TH0 = 0.020;
  const shM = paint(0x5c6872, sm({roughness:0.65, flatShading:true})), shB = paint(0x3a424a, sm({flatShading:true}));
  const slab = (pts, hole, t, mat, parent) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));   // pts are [z, y]
    if(hole) s.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(-p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:t-0.006, bevelEnabled:true, bevelThickness:0.003, bevelSize:0.003, bevelSegments:1}); g.translate(0, 0, -(t-0.006)/2); g.rotateY(Math.PI/2); return add(g, mat, 0, 0, 0, parent); };
  const VY = 0.420, VH = 0.062, VW = 0.142;                                    // viewport centre height, half sizes
  slab([[-HW,-HH],[HW,-HH],[HW,HH],[-HW,HH]], [[-VW,VY-VH],[VW,VY-VH],[VW,VY+VH],[-VW,VY+VH]], TH0, shM, Q);
  const wings = {};
  for(const s of [-1,1]){ const w = new THREE.Group(); Q.add(w); w.position.set(0, 0, HW*s); w.rotation.y = -WA*s; wings[s] = w;
    slab([[0,-HH],[WW*s,-HH+0.05],[WW*s,HH-0.10],[0,HH]], null, TH0, shM, w);
    rod(w, V(0,-HH,0), V(0,-HH+0.05,WW*s), 0.013, rub, 8); rod(w, V(0,-HH+0.05,WW*s), V(0,HH-0.10,WW*s), 0.013, rub, 8); rod(w, V(0,HH-0.10,WW*s), V(0,HH,0), 0.013, rub, 8);
    rod(w, V(0.004,-HH+0.02,0), V(0.004,HH-0.02,0), 0.009, shB, 6);              // fold line
    A(rbox(0.008, 0.055, WW*0.86, 0.002), team, 0.011, 0.12, WW*0.5*s, w);         // team band
    for(const y of [-0.50, -0.25, 0.0, 0.25, 0.42]) add(C(0.008, 0.006, 8), metal, 0.012, y, WW*0.76*s, w).rotation.z = Math.PI/2; }
  for(const y of [-HH, HH]) rod(Q, V(0, y, -HW), V(0, y, HW), 0.013, rub, 8);
  A(rbox(0.008, 0.055, 2*HW-0.03, 0.002), team, 0.011, 0.12, 0, Q);
  // viewport: thick clear block in a bolted frame, front and back
  A(rbox(0.026, 2*VH+0.004, 2*VW+0.004, 0.003), M(0x86b4c0, {roughness:0.08, transparent:true, opacity:0.42, flatShading:false, depthWrite:false}), 0, VY, 0, Q);
  for(const x of [0.013, -0.013]){
    for(const k of [-1,1]){ A(rbox(0.012, 0.022, 2*VW+0.044, 0.003), shB, x, VY+(VH+0.010)*k, 0, Q); A(rbox(0.012, 2*VH+0.02, 0.022, 0.003), shB, x, VY, (VW+0.010)*k, Q); }
    if(x > 0) for(const z of [-0.152, -0.05, 0.05, 0.152]) for(const k of [-1,1]) add(C(0.0055, 0.006, 6), metal, x+0.007, VY+(VH+0.010)*k, z, Q).rotation.z = Math.PI/2; }
  // reinforcing plate and carry-handle bolts low down, scuff bar at the foot
  slab([[-0.135,-0.50],[0.135,-0.50],[0.155,-0.44],[0.155,-0.08],[0.125,-0.03],[-0.125,-0.03],[-0.155,-0.08],[-0.155,-0.44]], null, 0.010, hardD, Q).position.x = 0.012;
  for(const z of [-0.125, 0.125]) for(const y of [-0.44, -0.26, -0.09]) add(C(0.008, 0.006, 8), metal, 0.020, y, z, Q).rotation.z = Math.PI/2;
  A(rbox(0.012, 0.035, 2*HW-0.02, 0.003), rub, 0.013, -0.565, 0, Q);
  // twin LED lamp bar between viewport and team band
  A(rbox(0.030, 0.050, 0.20, 0.006), blk, 0.022, 0.245, 0, Q);
  for(const z of [-0.055, 0.055]){ add(C(0.020, 0.012, 14), gunD, 0.040, 0.245, z, Q).rotation.z = Math.PI/2; add(C(0.0165, 0.003, 14), white, 0.047, 0.245, z, Q).rotation.z = Math.PI/2; }
  // inside: vertical grip on two brackets, padded back, forearm sling, battery box and cable, spare magazines
  A(rbox(0.020, 0.30, 0.20, 0.008), bala, -0.016, SG[1]-0.02, 0, Q);
  add(C(0.0155, 0.17, 12), rub, SG[0], SG[1], 0, Q); for(let i=0;i<5;i++) add(C(0.0165, 0.004, 12), blk, SG[0], SG[1]-0.05+i*0.025, 0, Q);
  for(const k of [-1,1]) A(rbox(0.085, 0.018, 0.034, 0.004), metal, SG[0]/2-0.004, SG[1]+0.082*k, 0, Q);
  A(rbox(0.030, 0.075, 0.10, 0.006), gunD, -0.024, -0.05, 0.08, Q); A(tube([V(-0.03,-0.02,0.08), V(-0.045,0.08,0.13), V(-0.02,0.20,0.135), V(-0.014,0.245,0.09)], 0.004, 18, 5), blk, 0, 0, 0, Q);
  add(C(0.007, 0.006, 8), mats.red, -0.040, -0.035, 0.10, Q).rotation.z = Math.PI/2;
  for(const z of [-0.10, -0.055, -0.01]){ A(rbox(0.030, 0.10, 0.034, 0.005), coy, -0.024, -0.06, z, Q); A(rbox(0.024, 0.03, 0.026, 0.003), gunD, -0.024, 0.0, z, Q); }
  for(const k of [-1,1]) A(rbox(0.018, 0.030, 0.26, 0.003), shB, -0.014, -0.30+0.17*k, 0, Q);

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

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
