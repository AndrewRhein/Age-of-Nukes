// Indian Ghatak assault trooper — low sprint with a SIG716: disruptive digital camo, patka ring helmet, rope and khukri.
// Jointed figure on the shared base body; each joint group sits on the real joint centre.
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
const VFGX = 0.27;                                           // vertical foregrip position on the rifle
const R_ANKLE = 0.095, L_ANKLE = 0.1915;                      // ankle heights: right sole flat, left foot up on its toes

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
  // low sprint: hips dropped, trunk pitched hard forward, right foot planted, left toes pushing off
  J.hips.position.set(0, 0.795, 0);
  J.hips.rotation.set(0, 9*D, -14*D, 'YZX');
  J.spine.rotation.set(0, -6*D, -12*D);
  J.chest.rotation.set(0, -11*D, -9*D);
  J.neck.rotation.set(0, 4*D, 14*D);
  J.head.rotation.set(0, 5*D, 14*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  ik2(J.r_thigh, J.r_shin, V(0.40, R_ANKLE, 0.085), V(1, 0.2, 0.12), LTH, LSH, -1);
  ik2(J.l_thigh, J.l_shin, V(-0.50, L_ANKLE, -0.10), V(1, -0.5, -0.10), LTH, LSH, -1);
  setWQ(J.r_foot, qEuler(0, -5*D, 0));
  setWQ(J.l_foot, qEuler(0, 4*D, -50*D, 'YZX')); setWQ(J.l_toes, qEuler(0, 4*D, -4*D, 'YZX'));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.set(26*D, 0, 40*D, 'ZXY');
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
  const LHinR = handInRifle(V(VFGX, -0.086, 0), V(0.0, 1, 0), -34*D, -1, V(0.006, -0.073, 0.031));
  // rifle carried across the chest, butt by the right shoulder, muzzle forward-left and level
  const B = J.chest.localToWorld(V(0.215, 0.075, 0.165));
  const qR = qEuler(4*D, 50*D, 3*D, 'YZX');
  const org = B.clone().sub(V(-0.252, -0.05, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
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
  id:'in-ghatak', nation:'India', name:'Indian Ghatak Trooper',
  role:'Assault trooper sprinting with SIG716 battle rifle',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // disruptive digital camo of its own: big blocky bands of green and earth over sand-olive, edges broken into pixels
  function bandCamo(seed, base, layers, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const px = (x, y, w, h) => { for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(x+ox, y+oy, w, h); };
    layers.forEach(([c, count, len, thick]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ let x = Math.floor(r()*32)*4, y = Math.floor(r()*32)*4; const dir = r() < 0.5 ? 1 : -1;
        for(let j=0;j<len;j++){ const h = thick*4*(0.5+0.5*Math.floor(1+r()*2)); px(x, y, 8, h);
          for(let q=0;q<4;q++) px(x + Math.floor(r()*6)*2 - 2, y + (r()<0.5 ? -2-2*Math.floor(r()*2) : h + 2*Math.floor(r()*2)), 2, 2);
          x = (x+4)%n; if(r() < 0.45) y = (y + dir*4 + n)%n; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = bandCamo(23, '#5c6440', [['#2f4227', 11, 9, 2], ['#5b4630', 8, 7, 2], ['#7f7a55', 9, 5, 1], ['#23281c', 9, 4, 1]], '#48522f');
  const cover = uni;
  const coy = paint(0x5a5637, sm()), coyD = paint(0x454229, sm()), web = paint(0x6c6644, sm());
  const tanM = paint(0x8a7d56, sm()), od = paint(0x3d4a2e, sm());
  const skin = paint(0x8a5a3c, sm({roughness:0.78})), skinD = paint(0x6a4230, sm()), brow = M(0x15100d, sm()), beardM = brow;
  const glove = paint(0x5b5238, sm()), gloveD = paint(0x2e2b22, sm());
  const bootM = paint(0x2b2724, sm()), bootD = paint(0x1f1c1a, sm()), sole = M(0x141312, sm()), lace = M(0x3b352c, sm());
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
    const st = A(new THREE.TorusGeometry(0.128, 0.013, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.9);
    A(ell(0.072, 0.02, 0.042, 14, 8), coyD, -0.01, 0.282, 0.105*s, CH);
    A(rbox(0.024, 0.034, 0.055, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
  }
  // stiff collar guard, open at the throat
  A(new THREE.CylinderGeometry(0.098, 0.106, 0.05, 28, 1, true, 128*D, 284*D), (() => { const m = coy.clone(); m.side = THREE.DoubleSide; m.userData = coy.userData; return m; })(), -0.006, 0.296, 0, CH).scale.set(0.95, 1, 0.98);
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -46, 46, 12), y, y+0.018, web, CH, 0.002);
  // front: two double magazine pouches with bungee pulls, map pocket, two grenades on the upper left
  const onF = (m, zc, y, out) => onEll(m, FO[0], FO[1], Math.asin(zc/FO[1])/D, y, out);
  for(const zc of [-0.052, 0.052]){
    onF(A(rbox(0.05, 0.11, 0.09, 0.009), coy, 0, 0, 0, CH), zc, -0.06, 0.021);
    for(const d of [-0.021, 0.021]){ onF(A(rbox(0.026, 0.05, 0.036, 0.004), blk, 0, 0, 0, CH), zc+d, 0.012, 0.022);        // magazine tops
      onF(A(rbox(0.03, 0.012, 0.04, 0.003), gunD, 0, 0, 0, CH), zc+d, 0.038, 0.022);
      onF(A(rbox(0.006, 0.09, 0.008, 0.002), od, 0, 0, 0, CH), zc+d, -0.02, 0.046); onF(A(rbox(0.01, 0.016, 0.016, 0.003), web, 0, 0, 0, CH), zc+d, 0.018, 0.043); }
    onF(A(rbox(0.004, 0.02, 0.092, 0.0015), coyD, 0, 0, 0, CH), zc, -0.085, 0.046);
  }
  onF(A(rbox(0.024, 0.07, 0.13, 0.007), coy, 0, 0, 0, CH), 0.0, 0.115, 0.012); onF(A(rbox(0.028, 0.022, 0.134, 0.004), coyD, 0, 0, 0, CH), 0.0, 0.146, 0.014);
  for(const th of [-52, -66]){ onEll(add(ell(0.027, 0.033, 0.027, 12, 10), od, 0, 0, 0, CH), 0.133, 0.194, th, -0.045, 0.022);     // grenades
    onEll(add(C(0.009, 0.02, 8), metal, 0, 0, 0, CH), 0.133, 0.194, th, -0.006, 0.022); onEll(A(rbox(0.006, 0.045, 0.01, 0.002), metal, 0, 0, 0, CH), 0.133, 0.194, th, -0.02, 0.045);
    onEll(A(rbox(0.012, 0.02, 0.056, 0.003), web, 0, 0, 0, CH), 0.133, 0.194, th, -0.055, 0.044); }
  onEll(A(rbox(0.05, 0.1, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, 56, -0.065, 0.024); onEll(A(rbox(0.054, 0.028, 0.08, 0.005), coyD, 0, 0, 0, CH), 0.128, 0.19, 56, -0.02, 0.026);
  A(rbox(0.02, 0.075, 0.03, 0.006), blk, 0.137, 0.18, -0.118, CH).rotation.z = -0.55;                                              // tourniquet
  onEll(A(rbox(0.05, 0.12, 0.07, 0.008), coy, 0, 0, 0, CH), 0.128, 0.19, -126, -0.04, 0.026);                                       // radio + whip
  onEll(A(rbox(0.04, 0.05, 0.056, 0.005), gunD, 0, 0, 0, CH), 0.128, 0.19, -126, 0.035, 0.026);
  { const q = onEll(add(C(0.008, 0.02, 8), blk, 0, 0, 0, CH), 0.128, 0.19, -126, 0.068, 0.026).position.clone();
    rod(CH, q, V(q.x-0.03, q.y+0.33, q.z-0.015), 0.003, blk, 6, 0.0018); }
  // ---------- assault pack: camo sack, lid, rolled mat below, coiled climbing rope on the back ----------
  A(rbox(0.1, 0.27, 0.21, 0.024), uni, -0.196, 0.07, 0, CH); A(rbox(0.112, 0.045, 0.216, 0.016), coy, -0.196, 0.205, 0, CH);
  for(const z of [-0.075, 0.075]){ A(rbox(0.006, 0.26, 0.018, 0.002), web, -0.248, 0.07, z, CH); A(rbox(0.012, 0.022, 0.026, 0.003), blk, -0.251, 0.15, z, CH); }
  for(const s of [-1,1]){ A(rbox(0.07, 0.11, 0.03, 0.01), coy, -0.195, 0.0, 0.112*s, CH); A(rbox(0.074, 0.024, 0.034, 0.005), coyD, -0.195, 0.05, 0.112*s, CH); }
  const mat_ = add(C(0.042, 0.29, 16), od, -0.196, -0.1, 0, CH); mat_.rotation.x = Math.PI/2;
  for(const z of [-0.09, 0.09]) A(new THREE.TorusGeometry(0.0435, 0.005, 6, 18), web, -0.196, -0.1, z, CH);
  for(const s of [-1,1]) for(const r of [0.012, 0.026]) A(new THREE.TorusGeometry(r, 0.003, 5, 14), coyD, -0.196, -0.1, 0.145*s, CH);
  const ropeM = paint(0xa89a6a, sm()), ropeD = paint(0x5d5a3a, sm());
  for(let i=0;i<6;i++){ const t = A(new THREE.TorusGeometry(0.066 + 0.006*Math.sin(i*2.1), 0.0085, 7, 26), i%3 === 1 ? ropeD : ropeM, -0.256 - (i%3)*0.012, 0.075 + 0.006*Math.cos(i*1.7), 0.004*Math.sin(i*2.7), CH);
    t.scale.set(1, 1.28 + 0.04*Math.sin(i), 1); t.rotation.set(0.05*Math.sin(i*1.3), Math.PI/2, 0); }
  for(let i=0;i<5;i++) A(new THREE.TorusGeometry(0.02, 0.0075, 6, 14).scale(1, 1.15, 1), ropeM, -0.267, 0.146 + i*0.0115 - 0.02, 0, CH).rotation.x = Math.PI/2;   // whipping turns
  A(new THREE.TorusGeometry(0.017, 0.0045, 6, 14).scale(1, 1.6, 1), metal, -0.286, 0.06, 0.03, CH).rotation.set(0.3, Math.PI/2, 0);          // karabiner
  A(rbox(0.05, 0.016, 0.03, 0.003), web, -0.268, 0.0, 0, CH);
  // belt: khukri across the small of the back, canteen, dump pouch
  A(lathe([[0.16,0.02],[0.186,0.022],[0.188,0.045],[0.186,0.066],[0.16,0.068]], 28).scale(0.7, 1, 1), web, -0.004, 0, 0, H);
  A(rbox(0.012, 0.04, 0.05, 0.004), blk, 0.13, 0.044, 0, H);
  const belt = (m, th, y, out) => { onEll(m, 0.131, 0.187, th, y, out); m.position.x -= 0.004; return m; };
  belt(A(rbox(0.06, 0.13, 0.09, 0.02), od, 0, 0, 0, H), 118, -0.01, 0.03); belt(A(C(0.017, 0.02, 12), blk, 0, 0, 0, H), 118, 0.062, 0.03);
  belt(A(rbox(0.064, 0.012, 0.094, 0.003), web, 0, 0, 0, H), 118, 0.02, 0.03);
  belt(A(rbox(0.05, 0.1, 0.09, 0.014), coy, 0, 0, 0, H), -112, 0.0, 0.026); belt(A(rbox(0.054, 0.02, 0.094, 0.005), coyD, 0, 0, 0, H), -112, 0.046, 0.027);
  { const kg = new THREE.Group(); H.add(kg); kg.position.set(-0.152, 0.03, 0); kg.rotation.set(0.28, 0, 0);
    const sheath = plate([[-0.13,-0.016],[-0.02,-0.02],[0.04,-0.034],[0.075,-0.028],[0.075,0.004],[0.02,0.012],[-0.06,0.024],[-0.13,0.014]], -0.011, 0.011, blk, kg, 0.004);
    sheath.rotation.set(Math.PI/2, 0, Math.PI/2);
    A(rbox(0.018, 0.03, 0.012, 0.003), mats.brass, 0, 0.013, 0.082, kg); A(rbox(0.02, 0.026, 0.085, 0.007), M(0x4a2c1a, sm()), 0, 0.014, 0.128, kg);
    A(rbox(0.022, 0.034, 0.012, 0.004), mats.brass, 0, 0.014, 0.172, kg);
    for(const z of [-0.05, 0.03]) A(rbox(0.03, 0.055, 0.02, 0.004), web, 0.004, 0.0, z, kg); }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.014, 0.01, 0.038, 0.003), brow, 0.1065, 0.1025, 0.031*s, HD).rotation.set(-0.2*s, -0.42*s, 0);  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  for(const s of [-1,1]){   // open eyes: white, iris, upper lid
    A(ell(0.008, 0.0075, 0.0135, 12, 8), M(0xd9d2c4, sm()), 0.0975, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0062, 0.0062, 10, 8), M(0x2a1d14, sm()), 0.1045, 0.081, 0.0305*s, HD);
    A(ell(0.0095, 0.0045, 0.0165, 12, 8), skinD, 0.0985, 0.0885, 0.031*s, HD);
  }
  A(ell(0.013, 0.007, 0.024, 12, 8), skinD, 0.088, 0.013, 0, HD);   // lower lip
  // thick moustache with turned-up ends
  for(const s of [-1,1]){
    A(ell(0.011, 0.009, 0.021, 12, 8), beardM, 0.0985, 0.0275, 0.014*s, HD).rotation.set(0.2*s, -0.35*s, 0);
    A(ell(0.008, 0.007, 0.016, 10, 8), beardM, 0.086, 0.0285, 0.037*s, HD).rotation.set(-0.5*s, -0.7*s, 0);
    A(ell(0.02, 0.04, 0.006, 10, 8), brow, 0.016, 0.085, 0.0755*s, HD);
    // smeared green face paint across the cheeks
    const fp = A(ell(0.009, 0.0055, 0.02, 10, 6), od, 0.0875, 0.058, 0.047*s, HD); fp.rotation.set(0.35*s, -0.7*s, 0);
  }
  // ---------- patka: thick armoured ring round the head, open crown closed by a cloth cap ----------
  {
    const cx = 0.006, ringPt = (ph, k, y) => V(cx + 0.128*k*Math.cos(ph), y, 0.113*k*Math.sin(ph));
    const yB = ph => 0.093 + 0.028*Math.cos(ph) - 0.012*Math.pow(Math.sin(ph), 2) - 0.012*Math.max(0, -Math.cos(ph));
    const yT = ph => 0.186 + 0.012*Math.cos(ph);
    // closed cross-section swept round the head: inner wall, bottom, bulged outer wall, top
    const sec = [[0.86,0],[0.94,-0.006],[1.0,0.02],[1.03,0.35],[1.02,0.7],[0.97,0.97],[0.9,1.03],[0.82,0.98]];
    const nP = 48, nS = sec.length, pos = [], idx = [];
    for(let i=0;i<=nP;i++){ const ph = i/nP*Math.PI*2; for(let j=0;j<=nS;j++){ const [k, t] = sec[j%nS]; const p = ringPt(ph, k, yB(ph) + (yT(ph)-yB(ph))*t); pos.push(p.x, p.y, p.z); } }
    for(let i=0;i<nP;i++) for(let j=0;j<nS;j++){ const a = i*(nS+1)+j, b = a+1, c = a+nS+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const cm = cover.clone(); cm.side = THREE.DoubleSide; cm.userData = cover.userData; add(cuv(g), cm, 0, 0, 0, HD);
    A(ell(0.112, 0.052, 0.098, 26, 14), coy, cx, 0.178, 0, HD).rotation.z = 0.09;                                         // cloth crown
    A(tube([V(cx+0.098,0.206,0), V(cx+0.05,0.229,0), V(cx,0.234,0), V(cx-0.05,0.224,0), V(cx-0.1,0.19,0)], 0.0032, 20, 5), coyD, 0, 0, 0, HD);
    A(tube([V(cx,0.193,-0.094), V(cx,0.222,-0.055), V(cx,0.234,0), V(cx,0.222,0.055), V(cx,0.193,0.094)], 0.0032, 20, 5), coyD, 0, 0, 0, HD);
    add(C(0.008, 0.006, 10), coyD, cx, 0.236, 0, HD);
    const loop = (k, t, r, mat) => { const pts = []; for(let i=0;i<40;i++){ const ph = i/40*Math.PI*2; pts.push(ringPt(ph, k, yB(ph) + (yT(ph)-yB(ph))*t)); } return add(tube(pts, r, 64, 6, true), mat, 0, 0, 0, HD); };
    loop(1.0, 0.03, 0.0045, coyD); loop(0.955, 1.0, 0.004, coyD);
    // team-colour band sewn round the ring
    { const q = [], id = []; const n = 48; for(let i=0;i<=n;i++){ const ph = i/n*Math.PI*2, h = yT(ph)-yB(ph); for(const [k,t] of [[1.022,0.36],[1.05,0.38],[1.047,0.62],[1.015,0.64]]){ const p = ringPt(ph, k, yB(ph)+h*t); q.push(p.x,p.y,p.z); } }
      for(let i=0;i<n;i++) for(let j=0;j<3;j++){ const a = i*4+j, b = a+1, c = a+4, d = c+1; id.push(a,b,c, b,d,c); }
      const bgm = new THREE.BufferGeometry(); bgm.setAttribute('position', new THREE.Float32BufferAttribute(q,3)); bgm.setIndex(id); bgm.computeVertexNormals(); const tm = team.clone(); tm.side = THREE.DoubleSide; add(bgm, tm, 0, 0, 0, HD); }
    // plate seams, retaining loops, rivets
    for(const a of [38, 90, 142, 218, 270, 322]){ const ph = a*D, lo = ringPt(ph, 1.035, yB(ph)+0.006), hi = ringPt(ph, 1.03, yT(ph)-0.012);
      strap(HD, lo, hi, 0.012, 0.006, coyD, V(Math.cos(ph), 0, Math.sin(ph)));
      const p = ringPt(ph, 1.075, (yB(ph)+yT(ph))/2), m = A(rbox(0.006, 0.026, 0.018, 0.002), blk, p.x, p.y, p.z, HD); m.rotation.y = -ph; }
    // elastic with a head torch at the front
    const lp = ringPt(0, 1.06, 0.17); A(rbox(0.018, 0.026, 0.044, 0.005), blk, lp.x, lp.y - 0.002, 0, HD);
    add(C(0.009, 0.012, 12), gunD, lp.x+0.012, lp.y, 0.008, HD).rotation.z = Math.PI/2; add(C(0.0075, 0.002, 12), M(0xe8e4d0, {roughness:0.3}), lp.x+0.0185, lp.y, 0.008, HD).rotation.z = Math.PI/2;
    // chinstrap
    for(const s of [-1,1]){ const f = ringPt(s*60*D, 0.9, yB(1.05)+0.004), b = ringPt(s*125*D, 0.9, yB(2.2)+0.004), jn = V(0.03, 0.026, 0.0715*s), ch = V(0.074, -0.028, 0.03*s);
      strap(HD, f, jn, 0.013, 0.003, web, V(0.2,0,s)); strap(HD, b, jn, 0.013, 0.003, web, V(-0.2,0,s)); strap(HD, jn, ch, 0.013, 0.003, web, V(0.3,-0.6,s));
      A(rbox(0.016, 0.02, 0.006, 0.002), blk, jn.x, jn.y, jn.z+0.003*s, HD); }
    A(ell(0.024, 0.012, 0.034, 12, 8), web, 0.08, -0.024, 0, HD);
    // ear-cup headset under the ring, boom mic
    for(const s of [-1,1]){ const e = add(C(0.026, 0.018, 16), od, -0.006, 0.07, 0.092*s, HD); e.rotation.x = Math.PI/2; add(C(0.017, 0.006, 14), blk, -0.006, 0.07, 0.103*s, HD).rotation.x = Math.PI/2; }
    A(tube([V(0.012, 0.055, -0.098), V(0.06, 0.03, -0.085), V(0.1, 0.018, -0.05), V(0.112, 0.016, -0.026)], 0.0028, 16, 5), blk, 0, 0, 0, HD);
    add(ell(0.007, 0.007, 0.011, 8, 6), blk, 0.112, 0.016, -0.022, HD);
  }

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
  // SIG716-style 7.62 mm rifle, parented to the right hand through the 'rifle' joint
  // =====================================================================
  const R = J.rifle, rx = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, R); m.rotation.z = Math.PI/2; return m; };
  const rz = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, R); m.rotation.x = Math.PI/2; return m; };
  extrude([[-0.01,0.018],[0.02,0.024],[0.2,0.024],[0.2,-0.018],[-0.01,-0.016]], 0.028, gun, 0, R, 0.004);
  extrude([[-0.012,-0.014],[0.182,-0.014],[0.186,-0.072],[0.108,-0.074],[0.1,-0.054],[0.0,-0.056]], 0.027, gun, 0, R, 0.004);
  extrude([[0.112,-0.066],[0.182,-0.066],[0.184,-0.13],[0.192,-0.198],[0.12,-0.206],[0.113,-0.13]], 0.026, tanM, 0, R, 0.004);       // polymer 20-round magazine
  A(rbox(0.086, 0.016, 0.034, 0.004), tanM, 0.157, -0.206, 0, R).rotation.z = -0.1;
  for(const y of [-0.105, -0.13, -0.155]) A(rbox(0.06, 0.005, 0.0285, 0.0015), coyD, 0.15, y, 0, R);
  for(const s of [-1,1]) A(rbox(0.008, 0.08, 0.002, 0.0008), blk, 0.174, -0.14, 0.0135*s, R);
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, R, 0.005);
  A(rbox(0.066, 0.006, 0.012, 0.002), gun, 0.084, -0.083, 0, R); A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){ rz(C(0.006, 0.004, 10), gunD, 0.035, -0.028, 0.0145*s); A(rbox(0.018, 0.005, 0.003, 0.001), metal, 0.044, -0.026, 0.017*s, R);
    for(const x of [0.01, 0.175]) rz(C(0.0032, 0.004, 8), metal, x, -0.024, 0.0145*s); }
  A(rbox(0.07, 0.02, 0.002, 0.0008), gunD, 0.12, 0.005, 0.0145, R); A(rbox(0.014, 0.014, 0.008, 0.002), gun, 0.07, 0.012, 0.017, R);
  rx(C(0.0065, 0.02, 8), gun, 0.046, 0.01, 0.017); A(rbox(0.025, 0.009, 0.05, 0.002), gunD, -0.002, 0.023, 0, R);
  A(rbox(0.016, 0.01, 0.003, 0.001), metal, 0.105, -0.024, -0.0145, R);
  // tube and slim stock with open strut
  rx(C(0.0155, 0.19, 12), gun, -0.085, -0.004, 0); rx(C(0.02, 0.012, 12), gunD, -0.016, -0.004, 0);
  extrude([[-0.09,0.014],[-0.235,0.02],[-0.24,0.008],[-0.236,-0.02],[-0.1,-0.022]], 0.036, blk, 0, R, 0.005);
  A(rbox(0.024, 0.115, 0.032, 0.005), blk, -0.226, -0.045, 0, R); strap(R, V(-0.11, -0.022, 0), V(-0.225, -0.088, 0), 0.026, 0.014, blk, V(0.5,-1,0));
  A(rbox(0.013, 0.13, 0.042, 0.005), rub, -0.243, -0.042, 0, R);
  A(rbox(0.07, 0.01, 0.038, 0.004), blk, -0.17, 0.021, 0, R); rz(C(0.007, 0.036, 8), metal, -0.2, -0.004, 0);
  // slim free-float handguard: flat-sided with long slots, full top rail
  extrude([[0.198,0.022],[0.505,0.022],[0.51,0.016],[0.5,-0.024],[0.198,-0.03]], 0.044, gun, 0, R, 0.006);
  rx(C(0.027, 0.022, 14), gunD, 0.2, -0.002, 0);
  A(rbox(0.5, 0.009, 0.021, 0.002), gun, 0.255, 0.028, 0, R);
  for(let i=0;i<31;i++) A(rbox(0.007, 0.004, 0.022, 0.001), gunD, 0.012 + i*0.016, 0.034, 0, R);
  for(const s of [-1,1]) for(let i=0;i<6;i++){ A(rbox(0.032, 0.008, 0.003, 0.001), blk, 0.236 + i*0.046, -0.004, 0.022*s, R); if(i%2) A(rbox(0.03, 0.02, 0.005, 0.002), tanM, 0.236 + i*0.046, -0.004, 0.0235*s, R); }
  A(rbox(0.05, 0.01, 0.024, 0.003), blk, VFGX, -0.034, 0, R);
  A(lathe([[0,-0.14],[0.013,-0.139],[0.0175,-0.13],[0.015,-0.1],[0.016,-0.06],[0.0175,-0.042],[0,-0.03]], 14), blk, VFGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0158, 0.0018, 4, 14), gunD, VFGX, -0.07 - i*0.015, 0, R).rotation.x = Math.PI/2;
  // barrel, gas block, three-prong hider
  rx(C(0.0098, 0.12, 12), gun, 0.56, 0, 0); A(rbox(0.022, 0.03, 0.022, 0.003), gunD, 0.52, 0.004, 0, R); rx(C(0.0125, 0.02, 12), gunD, 0.618, 0, 0);
  for(let i=0;i<3;i++){ const a = i*Math.PI*2/3 + 0.5; A(rbox(0.04, 0.009, 0.011, 0.002), gunD, 0.644, Math.cos(a)*0.008, Math.sin(a)*0.008, R).rotation.x = a; }
  // closed reflex sight on a riser + flip magnifier, folded irons
  A(rbox(0.05, 0.018, 0.03, 0.003), gunD, 0.15, 0.04, 0, R); A(rbox(0.066, 0.036, 0.038, 0.007), gun, 0.15, 0.066, 0, R);
  for(const x of [0.1165, 0.1835]) rx(C(0.0145, 0.003, 14), glassM, x, 0.068, 0); A(rbox(0.02, 0.006, 0.02, 0.002), rub, 0.15, 0.086, 0, R); rz(C(0.007, 0.008, 10), gunD, 0.15, 0.066, 0.022);
  A(rbox(0.03, 0.016, 0.028, 0.003), gunD, 0.07, 0.04, 0, R); rx(C(0.0175, 0.07, 16), gun, 0.07, 0.066, 0); rx(C(0.0195, 0.014, 16), rub, 0.036, 0.066, 0); rx(C(0.0195, 0.01, 16), gunD, 0.1, 0.066, 0);
  rx(C(0.0145, 0.002, 14), glassM, 0.0285, 0.066, 0);
  A(rbox(0.03, 0.011, 0.019, 0.003), gunD, 0.485, 0.04, 0, R); A(rbox(0.026, 0.01, 0.018, 0.003), gunD, 0.012, 0.039, 0, R);
  // aiming laser on top, weapon light on the right
  A(rbox(0.06, 0.028, 0.044, 0.004), coyD, 0.42, 0.049, 0, R); for(const z of [-0.011, 0.011]) rx(C(0.006, 0.003, 10), glassM, 0.451, 0.05, z);
  A(rbox(0.03, 0.014, 0.014, 0.002), gunD, 0.45, 0.0, 0.028, R); rx(C(0.0115, 0.08, 12), blk, 0.45, 0, 0.044); rx(C(0.0145, 0.02, 14), blk, 0.497, 0, 0.044); rx(C(0.0125, 0.002, 14), M(0xe8e4d0, {roughness:0.3}), 0.5075, 0, 0.044);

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
  // two-point sling: round the back from the left shoulder to the right ribs, tails clipped to the rifle
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.168, 0.15, -0.075), V(0.12, 0.25, -0.1), V(0.0, 0.31, -0.112), V(-0.12, 0.262, -0.1), V(-0.15, 0.19, -0.075), V(-0.15, 0.1, -0.0), V(-0.15, 0.07, 0.09), V(-0.092, 0.064, 0.158), V(0.0, 0.058, 0.2), V(0.1, 0.055, 0.18)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.032, 0.004, od, sc);
  const ladder = A(rbox(0.012, 0.03, 0.04, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const frontW = CH.localToWorld(sl[0].clone()), rearW = CH.localToWorld(sl[sl.length-1].clone());
  const fL = toL(R, frontW), rL = toL(R, rearW);
  strap(R, V(0.215, -0.012, -0.024), fL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  strap(R, V(-0.2, -0.03, -0.014), rL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, 0.215, -0.018, -0.025, R);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, -0.2, -0.03, -0.016, R);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
