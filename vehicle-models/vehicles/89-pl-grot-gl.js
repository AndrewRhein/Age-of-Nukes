// Polish grenadier — the shared jointed infantry figure (chain of THREE.Group bones, origin of each group on the
// real joint centre) in Polish woodland camo, wz.2005-style helmet, olive plate carrier and a 40 mm grenade
// bandolier, aiming a Grot-style modular rifle with underbarrel grenade launcher. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.272, VFGY = -0.142;                           // grenade-launcher grip (left hand) on the rifle
const AIM = [0, 6];                                      // rifle pitch, yaw (deg); eye on the sight line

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
  // body attitude: bladed firing stance, right shoulder back, leaning into the rifle, cheek on the stock
  J.hips.rotation.set(0, -20*D, 0);
  J.spine.rotation.set(0, -8*D, -3*D);
  J.chest.rotation.set(0, -16*D, -10*D);
  J.neck.rotation.set(22*D, 14*D, -26*D);
  root.updateMatrixWorld(true);
  setWQ(J.head, qEuler(25*D, AIM[1]*D, -6*D, 'YZX'));                      // head canted over the stock, eyes on target
  J.l_clavicle.rotation.set(0, -16*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: feet planted (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.10, 0.095, -0.13), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.075, 0.095, 0.145), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -24*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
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
  const LHinR = handInRifle(V(VFGX, VFGY, 0), V(0.12, 1, 0), -38*D, -1, V(0.006, -0.073, 0.031));
  // desired rifle: aimed level, the sight line (0.10 m above the bore) running through the right eye
  const EYE = J.head.localToWorld(V(0.095, 0.085, 0.032));
  const qR = qEuler(0, AIM[1]*D, AIM[0]*D, 'YZX');
  const org = EYE.clone().sub(V(-0.08, 0.10, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  J._butt = V(-0.256, -0.075, 0).applyMatrix4(RW);
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  const rpWant = rp.clone();
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.25, -0.35, 1.0), LUA, LFA, 1);   // right elbow raised and out
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  const lpWant = rp.clone();
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.15, -1, -0.45), LUA, LFA, 1);    // left elbow under the launcher
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  const got = new THREE.Vector3(); J._reach = [];
  J.r_hand.getWorldPosition(got); J._reach.push(+got.distanceTo(rpWant).toFixed(4));
  J.l_hand.getWorldPosition(got); J._reach.push(+got.distanceTo(lpWant).toFixed(4));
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
  id:'pl-grot-gl', name:'Polish Grenadier', nation:'Poland',
  role:'Rifleman with underbarrel grenade launcher (Grot + 40 mm GL)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  if(J._reach.some(e => e > 0.01)) console.error('hand reach error', J._reach);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // Polish-woodland-spirit camo: jagged, ragged-edged blobs of green, brown and black on an olive-khaki base
  function wzCamo(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){
        const cx = r()*n, cy = r()*n, a0 = r()*Math.PI, sx = size*(0.7+r()*0.8), sy = size*(0.35+r()*0.5), nv = 16 + Math.floor(r()*10);
        const pts = [];
        for(let j=0;j<nv;j++){ const a = j/nv*Math.PI*2, jag = (j%2 ? 0.55 + r()*0.25 : 0.95 + r()*0.3);
          const lx = Math.cos(a)*sx*jag, ly = Math.sin(a)*sy*jag;
          pts.push([cx + lx*Math.cos(a0) - ly*Math.sin(a0), cy + lx*Math.sin(a0) + ly*Math.cos(a0)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); pts.forEach(([x,y],j) => j ? g.lineTo(x+ox, y+oy) : g.moveTo(x+ox, y+oy)); g.closePath(); g.fill(); }
      } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const CAMO = [['#303f25', 34, 22], ['#4a3727', 26, 15], ['#1b1c17', 26, 9]];
  const uni = wzCamo(12, '#555a3d', CAMO, '#4c5136');
  const cover = wzCamo(24, '#585c3f', CAMO, '#4e5237');
  const coy = paint(0x4b5236, sm()), coyD = paint(0x3d4330, sm()), web = paint(0x555b42, sm());
  const tanM = paint(0x5f6548, sm()), od = paint(0x4f5539, sm());
  const skin = paint(0xb98466, sm({roughness:0.78})), skinD = paint(0x99694f, sm()), brow = M(0x2a211b, sm());
  const glove = paint(0x3f4232, sm()), gloveD = paint(0x2a2c24, sm());
  const bootM = paint(0x2c2b29, sm()), bootD = paint(0x1f1e1d, sm()), sole = M(0x161616, sm()), lace = M(0x333230, sm());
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
    // shoulder strap over each shoulder, pad and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front MOLLE rows (visible above/between pouches)
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.0115, FO[1]+0.0115, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066, -0.032, 0.002, 0.036, 0.07, 0.104]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.0115, BO[1]+0.0115, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  for(const y of [-0.105, -0.07, -0.035]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.0115, FO[1]+0.0115, -44, 44, 12), y, y+0.022, web, CH, 0.002);   // lower front rows
  onEll(A(rbox(0.055, 0.11, 0.08, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.026);
  onEll(A(rbox(0.008, 0.07, 0.03, 0.003), web, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.054);    // pull tab
  onEll(A(rbox(0.004, 0.014, 0.06, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, -58, 0.0, 0.054);
  function red(){ return mats.red; }
  // radio pouch + AN/PRC-152-style radio on back left
  const radio = onEll(A(rbox(0.055, 0.12, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -142, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  add(C(0.009, 0.018, 10), blk, 0.004, 0.106, 0.016, rg); add(C(0.007, 0.016, 10), blk, 0.004, 0.106, -0.012, rg);
  add(C(0.007, 0.02, 8), blk, 0.004, 0.11, 0.0, rg);
  rod(rg, V(0.004, 0.118, 0), V(-0.02, 0.45, 0.02), 0.0028, blk, 6, 0.0018);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.02, 0.45, 0.02, rg);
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
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  // ballistic eyewear: wrap lens, frame, arms
  const lensM = M(0x2b3439, {roughness:0.15, side:THREE.DoubleSide, flatShading:false});
  for(const t0 of [32, 96]) add(new THREE.CylinderGeometry(0.112, 0.112, 0.032, 12, 1, true, t0*D, 52*D), lensM, 0.0, 0.085, 0, HD);
  add(new THREE.CylinderGeometry(0.1135, 0.1135, 0.006, 20, 1, true, Math.PI/2 - 60*D, 120*D), M(0x222222, {side:THREE.DoubleSide}), 0.0, 0.102, 0, HD);
  A(rbox(0.008, 0.012, 0.016, 0.003), blk, 0.112, 0.094, 0, HD);                    // bridge
  for(const s of [-1,1]) strap(HD, V(0.112*Math.cos(57*D), 0.098, 0.112*Math.sin(57*D)*s), V(-0.012, 0.092, 0.084*s), 0.006, 0.003, blk, V(0, 0, s));
  // ---------- helmet (wz.2005-style composite helmet: PASGT-like deep sides and back, short front lip) ----------
  const hc = V(0.004, 0.104, 0), ha = 0.138, hb = 0.132, hcz = 0.124;
  const thMax = ph => 1.5 + 0.4*Math.min(1, (1 - Math.cos(ph))*1.1);
  const hpt = (ph, th, k=1) => { const t = Math.min(1, Math.max(0, (th - thMax(ph) + 0.45)/0.45)), kk = k*(1 + 0.07*t*t);
    return V(hc.x + ha*kk*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*kk*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x3f4532), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.03)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.004)); }
  add(tube(rimPts, 0.005, 72, 6, true), M(0x2e3226, sm()), 0, 0, 0, HD);
  // cover edge tuck, elastic band, team bands on each side
  const ring = (thF, k, mat, r, p0=0, p1=Math.PI*2, n=24) => { const pts = []; for(let j=0;j<=n;j++){ const ph = p0 + (p1-p0)*j/n; pts.push(hpt(ph, thF(ph), k)); } return add(tube(pts, r, n*2, 5), mat, 0, 0, 0, HD); };
  ring(ph => thMax(ph) - 0.05, 1.018, od, 0.004);
  ring(() => 1.22, 1.022, od, 0.0055);
  for(const s of [-1,1]) ring(() => 1.22, 1.036, team, 0.0078, s*58*D, s*122*D, 16);
  // foliage loops sewn on the cover
  for(const th of [0.62, 0.98]) for(let j=0;j<(th < 0.8 ? 6 : 10);j++){
    const ph = (j + 0.5)/(th < 0.8 ? 6 : 10)*Math.PI*2, p = hpt(ph, th, 1.02), nrm = p.clone().sub(hc).normalize();
    const lp = A(rbox(0.004, 0.012, 0.02, 0.0015), od, p.x, p.y, p.z, HD); lp.quaternion.setFromUnitVectors(V(1,0,0), nrm); }
  // chinstrap (two-point) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*70*D, thMax(s*70*D) - 0.04, 0.97), bk = hpt(s*120*D, thMax(s*120*D) - 0.04, 0.97), jn = V(0.02, 0.022, 0.074*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.014, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.014, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.014, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.018, 0.024, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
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
  // BELT KIT: padded battle belt with 40 mm grenade pouches, canteen, utility and dump pouches
  // =====================================================================
  {
    const BA = [0.119, 0.170], BB = [0.13, 0.182];
    for(const [t0, t1] of [[-90, 90], [90, 270]]) plate(crescent(BA[0], BA[1], BB[0], BB[1], t0, t1, 16), 0.035, 0.085, coyD, H, 0.004);
    for(const [t0, t1] of [[-88, 88], [92, 268]]) plate(crescent(BB[0]-0.003, BB[1]-0.003, BB[0]+0.003, BB[1]+0.003, t0, t1, 16), 0.052, 0.068, web, H, 0.002);
    onEll(A(rbox(0.014, 0.04, 0.06, 0.006), blk, 0, 0, 0, H), BB[0], BB[1], 0, 0.06, 0.004);          // buckle
    // two double 40 mm grenade pouches on the right hip
    for(const th of [96, 122]){ onEll(A(rbox(0.05, 0.11, 0.075, 0.012), coy, 0, 0, 0, H), BB[0], BB[1], th, 0.005, 0.026);
      onEll(A(rbox(0.054, 0.026, 0.08, 0.006), coyD, 0, 0, 0, H), BB[0], BB[1], th, 0.07, 0.027);
      onEll(A(rbox(0.006, 0.026, 0.016, 0.002), web, 0, 0, 0, H), BB[0], BB[1], th, 0.048, 0.053); }
    // canteen pouch on the left hip, behind
    onEll(A(rbox(0.07, 0.12, 0.09, 0.02), coy, 0, 0, 0, H), BB[0], BB[1], -118, 0.0, 0.036);
    onEll(A(rbox(0.074, 0.028, 0.094, 0.008), coyD, 0, 0, 0, H), BB[0], BB[1], -118, 0.068, 0.036);
    for(const dz of [-0.025, 0.025]){ const sn = onEll(add(C(0.006, 0.004, 8), blk, 0, 0, 0, H), BB[0], BB[1], -118, 0.05, 0.072); sn.rotation.z = Math.PI/2; sn.position.y += 0; sn.translateZ(dz); }
    // utility pouch at the back
    onEll(A(rbox(0.05, 0.08, 0.12, 0.012), coy, 0, 0, 0, H), BB[0], BB[1], 180, 0.02, 0.026);
    onEll(A(rbox(0.054, 0.024, 0.124, 0.006), coyD, 0, 0, 0, H), BB[0], BB[1], 180, 0.058, 0.026);
    // dump pouch rolled on the left front of the belt
    onEll(A(rbox(0.05, 0.06, 0.09, 0.015), coyD, 0, 0, 0, H), BB[0], BB[1], -62, 0.03, 0.024);
    onEll(A(rbox(0.006, 0.065, 0.02, 0.002), web, 0, 0, 0, H), BB[0], BB[1], -62, 0.03, 0.05);
  }

  // =====================================================================
  // GROT-STYLE MODULAR RIFLE with 40 mm underbarrel launcher (parented to the right hand, 'rifle' joint)
  // =====================================================================
  const R = J.rifle;
  const pol = paint(0x565a40, sm()), polD = paint(0x43472f, sm()), alu = M(0x35373a, sm({roughness:0.5}));
  const AX = (geo, mat, x, y=0, z=0) => { const m = add(geo, mat, x, y, z, R); m.rotation.z = -Math.PI/2; return m; };
  // upper receiver: tall slab-sided housing with a sloped shoulder at the front, lower receiver, magazine well
  extrude([[-0.012,-0.012],[0.205,-0.012],[0.215,0.0],[0.215,0.026],[0.0,0.026],[-0.012,0.014]], 0.030, alu, 0, R, 0.003);
  extrude([[-0.012,-0.012],[0.178,-0.012],[0.178,-0.074],[0.098,-0.074],[0.09,-0.054],[0.01,-0.054],[-0.012,-0.034]], 0.025, pol, 0, R, 0.003);
  A(rbox(0.076, 0.012, 0.031, 0.004), polD, 0.138, -0.073, 0, R);                    // flared magazine well
  extrude([[0.106,-0.07],[0.17,-0.07],[0.177,-0.12],[0.19,-0.17],[0.209,-0.225],[0.147,-0.239],[0.13,-0.18],[0.116,-0.125]], 0.023, gunD, 0, R, 0.003);
  A(rbox(0.07, 0.012, 0.029, 0.004), blk, 0.179, -0.237, 0, R).rotation.z = -0.22;
  for(let k=0;k<3;k++) A(rbox(0.05, 0.004, 0.026, 0.0015), blk, 0.151 + k*0.013, -0.135 - k*0.028, 0, R).rotation.z = -0.28;
  extrude([[0.018,-0.05],[0.066,-0.05],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.010,-0.08]], 0.030, pol, 0, R, 0.005);
  A(rbox(0.05, 0.007, 0.033, 0.002), polD, 0.016, -0.166, 0, R);
  A(rbox(0.06, 0.006, 0.012, 0.002), gun, 0.084, -0.088, 0, R);                      // trigger guard
  A(rbox(0.006, 0.036, 0.01, 0.002), gun, 0.056, -0.072, 0, R);
  A(rbox(0.004, 0.026, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){
    add(C(0.0065, 0.005, 10), gunD, 0.03, -0.028, 0.0145*s, R).rotation.x = Math.PI/2;
    A(rbox(0.018, 0.005, 0.004, 0.001), gunD, 0.038, -0.026, 0.0165*s, R);            // selector
    A(rbox(0.012, 0.009, 0.004, 0.001), gunD, 0.102, -0.042, 0.0145*s, R);            // magazine release
    for(const x of [0.004, 0.166]) add(C(0.0035, 0.004, 8), metal, x, -0.024, 0.0135*s, R).rotation.x = Math.PI/2;
    A(rbox(0.09, 0.004, 0.003, 0.001), gunD, 0.12, -0.004, 0.0155*s, R);              // charging-handle slot
    A(rbox(0.012, 0.01, 0.022, 0.003), gunD, 0.158, -0.002, 0.024*s, R);              // forward charging handle
  }
  A(rbox(0.062, 0.016, 0.003, 0.001), gunD, 0.085, 0.01, 0.0155, R);                 // ejection port
  A(rbox(0.012, 0.014, 0.009, 0.002), alu, 0.044, 0.008, 0.018, R);                  // case deflector
  // one-piece top rail, receiver to muzzle end of the handguard
  A(rbox(0.475, 0.008, 0.021, 0.002), alu, 0.2325, 0.029, 0, R);
  for(let i=0;i<29;i++) A(rbox(0.007, 0.004, 0.022, 0.001), gunD, 0.006 + i*0.0162, 0.0345, 0, R);
  // folding stock: hinge, tube, cheek piece, skeleton struts and butt pad
  A(rbox(0.026, 0.044, 0.03, 0.004), gunD, -0.022, -0.006, 0, R);
  add(C(0.006, 0.046, 8), metal, -0.028, -0.006, -0.016, R);
  A(rbox(0.19, 0.024, 0.026, 0.006), pol, -0.125, -0.010, 0, R);
  extrude([[-0.075,-0.008],[-0.215,-0.008],[-0.215,0.004],[-0.205,0.008],[-0.09,0.008]], 0.034, polD, 0, R, 0.003);
  extrude([[-0.05,-0.016],[-0.085,-0.016],[-0.225,-0.106],[-0.225,-0.134]], 0.022, pol, 0, R, 0.004);
  A(rbox(0.03, 0.146, 0.034, 0.006), pol, -0.23, -0.072, 0, R);
  A(rbox(0.014, 0.152, 0.038, 0.005), rub, -0.249, -0.072, 0, R);
  for(let i=0;i<5;i++) A(rbox(0.003, 0.005, 0.036, 0.001), gunD, -0.256, -0.13 + i*0.028, 0, R);
  for(const s of [-1,1]) add(C(0.0065, 0.004, 10), metal, -0.17, -0.010, 0.0135*s, R).rotation.x = Math.PI/2;
  // handguard with vent slots
  const hg = add(new THREE.CylinderGeometry(0.0285, 0.0285, 0.265, 8), pol, 0.3425, 0, 0, R); hg.rotation.set(Math.PI/8, 0, Math.PI/2);
  for(const s of [-1,1]) for(let i=0;i<5;i++) A(rbox(0.032, 0.009, 0.003, 0.001), gunD, 0.245 + i*0.048, 0.002, 0.0262*s, R);
  AX(C(0.0275, 0.008, 12), gunD, 0.476);
  // barrel, gas block, flash hider, folding sights
  AX(C(0.009, 0.16, 12), gun, 0.545);
  A(rbox(0.03, 0.034, 0.022, 0.004), gunD, 0.495, 0.008, 0, R);
  AX(C(0.0125, 0.05, 12), gunD, 0.645);
  for(let k=0;k<4;k++) A(rbox(0.03, 0.003, 0.0255, 0.001), blk, 0.65, 0, 0, R).rotation.x = k*Math.PI/4;
  AX(C(0.0135, 0.006, 12), gun, 0.623);
  A(rbox(0.03, 0.01, 0.018, 0.003), gunD, 0.44, 0.04, 0, R); A(rbox(0.026, 0.01, 0.018, 0.003), gunD, 0.012, 0.04, 0, R);
  // red-dot sight on a riser (axis 0.10 above the bore)
  A(rbox(0.056, 0.014, 0.03, 0.003), gunD, 0.12, 0.041, 0, R);
  A(rbox(0.036, 0.044, 0.018, 0.003), gun, 0.12, 0.064, 0, R);
  AX(new THREE.CylinderGeometry(0.0205, 0.0205, 0.082, 18), gun, 0.12, 0.10);
  for(const x of [0.082, 0.158]) AX(C(0.0225, 0.01, 18), gunD, x, 0.10);
  for(const x of [0.0765, 0.1635]) AX(C(0.0185, 0.002, 16), glassM, x, 0.10);
  add(C(0.008, 0.012, 10), gunD, 0.125, 0.123, 0, R);
  add(C(0.0095, 0.018, 10), gunD, 0.13, 0.102, 0.026, R).rotation.x = Math.PI/2;
  add(C(0.006, 0.01, 8), metal, 0.12, 0.041, -0.018, R).rotation.x = Math.PI/2;
  // aiming laser on the top rail, forward
  A(rbox(0.06, 0.024, 0.036, 0.004), polD, 0.375, 0.046, 0, R);
  for(const z of [-0.009, 0.009]) AX(C(0.0055, 0.003, 10), glassM, 0.406, 0.047, z);
  // 40 mm launcher: mount, breech block, tube with ribs, fore grip, trigger, leaf sight
  A(rbox(0.2, 0.014, 0.024, 0.003), gunD, 0.35, -0.032, 0, R);
  A(rbox(0.1, 0.056, 0.042, 0.006), alu, 0.27, -0.062, 0, R);
  AX(C(0.0255, 0.21, 20), gun, 0.415, -0.063);
  for(let i=0;i<7;i++) AX(C(0.0272, 0.009, 20), gunD, 0.345 + i*0.018, -0.063);
  AX(C(0.028, 0.014, 20), gunD, 0.516, -0.063);
  AX(C(0.0205, 0.002, 18), M(0x0c0c0c), 0.5235, -0.063);                            // bore
  A(rbox(0.024, 0.03, 0.026, 0.003), gunD, 0.44, -0.036, 0, R);                      // front clamp
  A(lathe([[0,-0.2],[0.015,-0.199],[0.018,-0.192],[0.0165,-0.16],[0.017,-0.11],[0.019,-0.086],[0,-0.085]], 14), blk, VFGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0166, 0.0018, 4, 14), gunD, VFGX, -0.125 - i*0.016, 0, R).rotation.x = Math.PI/2;
  A(rbox(0.004, 0.022, 0.007, 0.0015), metal, 0.305, -0.098, 0, R).rotation.z = 0.25;
  A(rbox(0.03, 0.01, 0.006, 0.002), gunD, 0.29, -0.056, -0.0235, R);                 // barrel latch
  for(const x of [0.24, 0.3]) for(const s of [-1,1]) add(C(0.004, 0.004, 8), metal, x, -0.074, 0.0215*s, R).rotation.x = Math.PI/2;
  A(rbox(0.03, 0.016, 0.012, 0.003), gunD, 0.31, 0.032, -0.016, R);                  // leaf-sight base
  for(const z of [-0.03, -0.012]) A(rbox(0.004, 0.056, 0.003, 0.001), gunD, 0.31, 0.062, z, R);
  for(const y of [0.05, 0.068, 0.088]) A(rbox(0.004, 0.003, 0.02, 0.001), gunD, 0.31, y, -0.021, R);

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
  // 40 mm BANDOLIER: over the left shoulder, across the chest, round the right side (follows the bulked chest)
  // =====================================================================
  {
    const p0 = [[0,.306,-.108],[.10,.268,-.104],[.150,.20,-.088],[.168,.13,-.045],[.172,.06,.012],[.158,-.01,.08],[.130,-.06,.135],[.075,-.085,.18],
      [0,-.085,.205],[-.08,-.06,.18],[-.135,-.01,.115],[-.158,.05,.05],[-.164,.11,-.005],[-.157,.18,-.05],[-.115,.262,-.09]];
    const cv = new THREE.CatmullRomCurve3(p0.map(([x,y,z]) => V(x*1.035*chestK[0], y, z*1.035*chestK[1]*shoulderK(y))), true);
    const mid = V(0, 0.1, 0), pts = cv.getSpacedPoints(44);
    strapPath(CH, pts, 0.05, 0.006, od, mid);
    const L = cv.getLength(), caseM = M(0x9a7f42, sm({roughness:0.45})), headM = paint(0x5c6a3c, sm()), tipM = M(0xb59a45, sm());
    for(let i=0;i<8;i++){
      const u = (0.135 + i*0.053)/L, c = cv.getPointAt(u), t = cv.getTangentAt(u);
      const n = V(c.x/(0.158*0.158*1.8), 0, c.z/(0.192*0.192*1.54)); n.sub(t.clone().multiplyScalar(n.dot(t))).normalize();
      const up = new THREE.Vector3().crossVectors(n, t).normalize(); if(up.y < 0) up.negate();
      const g = new THREE.Group(); CH.add(g); g.position.copy(c).addScaledVector(n, 0.019);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, up, new THREE.Vector3().crossVectors(n, up)));
      add(C(0.0195, 0.044, 14), caseM, 0, -0.024, 0, g);                              // cartridge case
      add(C(0.0208, 0.004, 14), caseM, 0, -0.046, 0, g);                              // rim
      add(lathe([[0.019,-0.002],[0.019,0.018],[0.0165,0.03],[0.009,0.04],[0.0004,0.042]], 14), headM, 0, 0, 0, g);   // grenade
      add(C(0.0194, 0.005, 14), tipM, 0, 0.012, 0, g);                                // marking band
      A(new THREE.CylinderGeometry(0.0215, 0.0215, 0.022, 14), web, 0, -0.018, 0, g); // elastic loop
    }
    const bk = pts[41]; A(rbox(0.05, 0.03, 0.05, 0.004), blk, bk.x, bk.y, bk.z, CH);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
