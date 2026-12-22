// Brazilian jungle fighter: stalking step, IMBEL IA2 at the hip in the right hand, machete cocked in the left.
// Jointed THREE.Group skeleton on the shared infantry base body. Axes: +X front, +Y up, +Z his right.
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
  // body attitude: sunk into a long stalking step, trunk forward and wound to the left behind the machete
  J.hips.position.set(0, 0.872, 0);
  J.hips.rotation.set(0, 4*D, -4*D);
  J.spine.rotation.set(0, 5*D, -7*D);
  J.chest.rotation.set(0, 6*D, -5*D);
  J.neck.rotation.set(0, -6*D, 6*D);
  J.head.rotation.set(0, -11*D, 6*D);
  J.l_clavicle.rotation.set(-6*D, 6*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  // legs: left foot flat in front, right foot behind on the ball of the foot
  const HEEL = 27*D, back = V(-0.33, 0.157, 0.125);
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.0958, -0.115), V(1, 0, -0.14), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, back, V(1, 0, 0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, -14*D, -HEEL, 'YZX')); J.r_toes.rotation.set(0, 0, HEEL);
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver, everything else wrapped round the grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [74, 84], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*78*D, 0, 26*D, 'ZXY');
    J[p+'thumb2'].rotation.set(-s*62*D, 0, 0);          // thumb folds over the front of the grip
  }
  // hand pose expressed in the frame of the thing it holds (X of the hand = thumb side of the grip axis)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  // rifle one-handed at the hip, muzzle ahead and a little down
  const qR = qEuler(4*D, -1*D, -9*D, 'YZX');
  const org = V(0.37, 1.045, 0.262).sub(V(0.028, -0.108, 0).applyQuaternion(qR));
  const RH = new THREE.Matrix4().compose(org, qR, V(1,1,1)).multiply(RHinR); RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.7, -0.5, 1.25), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  // machete: hand X runs up the blade, hand -Y is the cutting edge
  const bl = V(-0.30, 0.90, -0.34).normalize(), eg = V(0.95, 0.30, 0.0); eg.sub(bl.clone().multiplyScalar(eg.dot(bl))).normalize();
  const hy = eg.clone().negate(), hz = new THREE.Vector3().crossVectors(bl, hy), mh = new THREE.Matrix4().makeBasis(bl, hy, hz);
  rq.setFromRotationMatrix(mh);
  ik2(J.l_upperarm, J.l_forearm, V(0.10, 1.47, -0.50), V(-0.45, -0.75, -0.9), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  joint('machete', 'l_hand', 0.006, -0.073, 0.031);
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
  id:'br-jungle', name:'Brazilian Jungle Fighter', nation:'Brazil',
  role:'Jungle warfare infantry: IA2 rifle and machete',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // brush-stroke jungle camouflage: ragged horizontal licks of green and red-brown over pale olive
  function strokes(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, len, th]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, L = len*(0.6+r()*0.8), T = th*(0.6+r()*0.8), a = r()*6.3, w = 4+r()*7, up = [], dn = [];
        for(let i=0;i<=14;i++){ const t = i/14, e = Math.pow(Math.sin(Math.PI*Math.min(0.97, t+0.03)), 0.55), y = Math.sin(a+t*3.2)*w; up.push([(t-0.5)*L, y - T*e*(0.35+r()*0.4)]); dn.unshift([(t-0.5)*L, y + T*e*(0.35+r()*0.4)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); up.concat(dn).forEach(([x,y],i) => i ? g.lineTo(cx+ox+x, cy+oy+y) : g.moveTo(cx+ox+x, cy+oy+y)); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = strokes(4, '#8a8a58', [['#40602f', 17, 120, 26], ['#5a3a28', 11, 100, 17]], '#5f6a3f');
  const cover = strokes(8, '#8a8a58', [['#40602f', 17, 110, 24], ['#5a3a28', 11, 90, 16]], '#5f6a3f');
  const hatM = cover, hatD = paint(0x4a5a34, sm());
  const od = paint(0x566039, sm()), odD = paint(0x414a2c, sm()), web = paint(0x6d7449, sm()), tanM = paint(0xa08d5e, sm());
  const skin = paint(0xa06c47, sm({roughness:0.78})), skinD = paint(0x7a4d33, sm()), lip = paint(0x8a5240, sm()), nail = paint(0xc09078, sm()), hair = M(0x1f1814, sm());
  const eyeW = M(0xe9e3d6, sm({roughness:0.4})), iris = M(0x2a1a10, sm({roughness:0.3})), fpG = paint(0x3d5230, sm()), tee = paint(0x3f4a2b, sm());
  const bootM = paint(0x35322d, sm({roughness:0.6})), bootD = paint(0x4b4f36, sm()), bootC = paint(0x5d6540, sm()), sole = M(0x24211e, sm()), lace = M(0x3c3a30, sm());
  const blk = M(0x2a2b2c, sm({roughness:0.6})), gun = M(0x3a3d3f, sm({roughness:0.5})), gunD = M(0x232526, sm({roughness:0.6}));
  const poly = paint(0x44484a, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x7a7d7f, sm({roughness:0.4}));
  const steelB = M(0xb4b9bb, {roughness:0.32}), steelE = M(0xe3e7e8, {roughness:0.25}), orangeH = paint(0xc86a24, sm()), leaf = paint(0x4f7a32, sm()), leafD = paint(0x3a5f2a, sm()), rope = paint(0xb7a372, sm());
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), team = mats.team;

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

  // olive undershirt at the open collar
  A(lathe([[0.055,0.24],[0.062,0.262],[0.061,0.284],[0.052,0.288]], 20).scale(0.95, 1, 1), tee, 0.004, 0, 0, CH);

  const JAW = 0.97, NOSE = 1.2;
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065*JAW, 20, 14), skin, 0.024, 0.036, 0, HD);                // jaw / lower face
  A(ell(0.024, 0.017, 0.03*JAW, 14, 8), skin, 0.071, -0.008, 0, HD);                  // chin
  for(const s of [-1,1]){
A(ell(0.052, 0.03, 0.03, 14, 10), skin, 0.032, 0.054, 0.0335*s, HD);             // flat cheek plane
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);             // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.008, 0.0075, 0.013, 12, 8), eyeW, 0.0945, 0.079, 0.031*s, HD);           // eye, iris, lids
    A(ell(0.003, 0.0058, 0.0058, 10, 8), iris, 0.1015, 0.0785, 0.0305*s, HD);
    A(ell(0.0095, 0.004, 0.0155, 12, 6), skinD, 0.0945, 0.0868, 0.031*s, HD);
    A(ell(0.0085, 0.003, 0.0145, 12, 6), skin, 0.0945, 0.0712, 0.031*s, HD);
    const eb = A(rbox(0.007, 0.0065, 0.032, 0.002), hair, 0.107, 0.101, 0.032*s, HD); eb.rotation.set(-0.14*s, 0.22*s, 0);
    A(ell(0.006, 0.0055, 0.0065, 8, 6), skin, 0.106, 0.043, 0.0105*NOSE*s, HD);      // nostril wings
  }
  A(ell(0.026, 0.015, 0.06, 14, 8), skin, 0.083, 0.098, 0, HD);                    // brow ridge
  A(ell(0.016, 0.026, 0.0095*NOSE, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = 0.3;  // nose bridge
  A(ell(0.0105, 0.0085, 0.0105*NOSE, 10, 8), skin, 0.111, 0.0455, 0, HD);                // nose tip
  A(ell(0.008, 0.0045, 0.02, 12, 6), lip, 0.0925, 0.0205, 0, HD);                    // lips
  A(ell(0.0085, 0.005, 0.018, 12, 6), lip, 0.0915, 0.0125, 0, HD);
  A(rbox(0.004, 0.0018, 0.032, 0.0008), skinD, 0.0995, 0.0165, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), hair, 0.008, 0.088, 0, HD); // cropped hair
  // patch that hugs an ellipsoid of the face (phi 180 = straight ahead)
  const facePatch = (c, r, k, p0, p1, t0, t1, mat) => A(new THREE.SphereGeometry(1, 14, 8, p0*D, (p1-p0)*D, t0*D, (t1-t0)*D).scale(r[0]*k, r[1]*k, r[2]*k), mat, c[0], c[1], c[2], HD);
  const cran = [[0.008,0.088,0],[0.098,0.112,0.079]], jaw = [[0.024,0.036,0],[0.072,0.074,0.065*JAW]];
  // camouflage cream: slanting green smears that follow the skin
  facePatch(cran[0], cran[1], 1.012, 146, 214, 58, 72, fpG);                        // forehead
  facePatch(jaw[0], jaw[1], 1.03, 100, 148, 84, 102, fpG); facePatch(jaw[0], jaw[1], 1.03, 214, 264, 98, 116, fpG);
  facePatch(jaw[0], jaw[1], 1.03, 112, 140, 118, 132, fpG);
  A(ell(0.0165, 0.007, 0.0125, 10, 6), fpG, 0.1015, 0.062, 0, HD);                    // stripe over the nose
  facePatch(jaw[0], jaw[1], 1.008, 168, 192, 126, 150, hair);                        // small goatee
  A(rbox(0.004, 0.004, 0.036, 0.0015), hair, 0.0985, 0.029, 0, HD);                   // thin moustache
  // ---------- wide-brimmed boonie hat ----------
  const HAT = {x:0.004, rx:0.112, rz:0.094, y:0.122, brim:0.072, droop: ph => -0.010 - 0.014*Math.pow(Math.sin(ph), 2) + 0.010*Math.cos(3*ph+0.6) + 0.004*Math.sin(5*ph)};

  // ---------- soft hat: one closed lathe skin, crown + drooping brim ----------
  function hatPt(rho, y, ph){ const k = Math.min(rho, 1), b = Math.max(0, rho-1); const c = Math.cos(ph), s = Math.sin(ph);
    return V(HAT.x + c*(HAT.rx*k + b), y + (b > 0 ? HAT.droop(ph)*b/HAT.brim : 0), s*(HAT.rz*k + b)); }
  function hatLathe(pts, mat){ const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 48), P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), q = hatPt(r, P.getY(i), Math.atan2(z, x)); P.setXYZ(i, q.x, q.y, q.z); }
    g.computeVertexNormals(); return A(g, mat, 0, 0, 0, HD); }
  const HB = 1 + HAT.brim, hy = HAT.y;
  hatLathe([[0.8,hy+0.0],[1.0,hy-0.004],[1+HAT.brim*0.5,hy-0.004],[HB-0.003,hy-0.005],[HB,hy-0.002],[HB-0.003,hy+0.001],[1+HAT.brim*0.5,hy+0.003],[1.004,hy+0.004],[1.0,hy+0.012],[0.985,hy+0.045],[0.95,hy+0.068],[0.88,hy+0.081],[0.6,hy+0.089],[0.0004,hy+0.091]], hatM);
  const hatRing = (rho, y, r, mat, p0=0, p1=360, n=48) => { const pts = []; for(let i=0;i<=n;i++) pts.push(hatPt(rho, y, (p0+(p1-p0)*i/n)*D)); if(p1-p0 === 360) pts.pop(); return add(tube(pts, r, 72, 5, p1-p0 === 360), mat, 0, 0, 0, HD); };
  for(const k of [0.3, 0.55, 0.8]) hatRing(1 + HAT.brim*k, hy + 0.003, 0.0011, hatD);   // brim stitching
  hatRing(HB - 0.002, hy - 0.002, 0.0026, hatD);                                       // brim binding
  hatRing(0.9, hy + 0.0785, 0.0018, hatD);                                              // crown seam
  // team-colour hat band, with webbing loops over it
  hatLathe([[1.0,hy+0.006],[1.022,hy+0.007],[1.012,hy+0.034],[0.985,hy+0.035]], team);
  for(let i=0;i<10;i++){ const a = i*36 + 18, p = hatPt(1.03, hy+0.02, a*D), m = A(rbox(0.005, 0.034, 0.009, 0.0015), hatD, p.x, p.y, p.z, HD); m.rotation.set(0, -a*D, 0.12, 'YXZ'); }
  for(const s of [-1,1]) for(const a of [78, 102]){ const p = hatPt(0.985, hy+0.05, s*a*D), m = add(new THREE.TorusGeometry(0.0042, 0.0016, 5, 10), blk, p.x, p.y, p.z, HD); m.rotation.y = 0; } // eyelets
  // vent-side foliage pushed through the hat loops
  for(const [a, tilt, L, m] of [[150, 0.5, 0.10, leaf], [168, 0.25, 0.13, leafD], [186, 0.55, 0.09, leaf], [204, 0.2, 0.12, leaf], [-84, 0.6, 0.09, leafD], [-66, 0.35, 0.10, leaf], [222, 0.6, 0.08, leafD]]){
    const p = hatPt(1.02, hy+0.018, a*D), g = new THREE.Group(); g.position.copy(p); g.rotation.set(0, -a*D, -tilt, 'YXZ'); HD.add(g);
    rod(g, V(0,-0.006,0), V(0,L*0.7,0), 0.002, leafD, 5);
    for(const k of [-1,0,1]){ const l = A(ell(0.0035, L*0.3, 0.013, 8, 6), m, 0, L*(k ? 0.42 : 0.72), k*0.014, g); l.rotation.x = k*0.65; } }
  // chin cord hanging in a loop under the jaw
  A(tube([hatPt(0.97,hy,82*D), V(0.03, 0.05, 0.078), V(0.062, -0.022, 0.044), V(0.074, -0.034, 0), V(0.062, -0.022, -0.044), V(0.03, 0.05, -0.078), hatPt(0.97,hy,-82*D)], 0.0022, 40, 5), blk, 0, 0, 0, HD);
  add(new THREE.SphereGeometry(0.006, 8, 6), tanM, 0.075, -0.037, 0, HD);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // shoulder top
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    onLimb(A(rbox(0.012, 0.1, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
    onLimb(A(rbox(0.016, 0.03, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.065, 0.057);       // pocket flap
    onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.07, 0.066);
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.04, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);
    // rolled sleeve above a bare forearm
    A(lathe([[0.0004,-0.092],[0.046,-0.09],[0.0525,-0.08],[0.0525,-0.052],[0.049,-0.042],[0.048,-0.02],[0.044,0.012],[0.03,0.032],[0.0004,0.042]], 18).scale(1, 1, 0.96), uni, 0, 0, 0, FAr);
    A(lathe([[0.053,-0.079],[0.0545,-0.075],[0.0545,-0.057],[0.053,-0.053]], 18).scale(1, 1, 0.96), tee, 0, 0, 0, FAr);
    A(capsule(LFA, 0.040, 0.029, 16, [[0.043,-0.07],[0.036,-0.17]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0335, 0.0335, 0.016, 16).scale(1, 1, 0.92), blk, 0, -0.225, 0, FAr);          // watch
      onLimb(A(rbox(0.01, 0.026, 0.026, 0.003), gunD, 0, 0, 0, FAr), s, 0, -0.225, 0.034); onLimb(A(rbox(0.003, 0.017, 0.017, 0.001), glassM, 0, 0, 0, FAr), s, 0, -0.225, 0.0395);
    } else for(const dy of [0, 0.007]) A(new THREE.TorusGeometry(0.0318, 0.0038, 6, 18).rotateX(Math.PI/2).scale(1, 1, 0.92), dy ? rope : odD, 0, -0.222-dy, 0, FAr);  // cord bracelet
    // bare hand
    A(new THREE.CylinderGeometry(0.031, 0.031, 0.05, 14).scale(1, 1, 0.8), skin, 0, 0.004, 0, HA);
    A(rbox(0.078, 0.092, 0.028, 0.012), skin, 0, -0.05, 0, HA);
    A(ell(0.036, 0.04, 0.008, 12, 8), skin, 0, -0.052, 0.012*s, HA);                  // back of the hand
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);              // thenar
    A(ell(0.016, 0.032, 0.012, 10, 8), skin, -0.024, -0.05, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.94, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.93, r*0.8, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.95, r*0.9, r*0.6, 8, 6), skin, 0, 0.001, r*0.55*s, J[p+f]);              // knuckle
      A(rbox(r*1.1, r*1.2, 0.003, 0.001), nail, 0, -l2*0.92, r*0.74*s, J[p+f+'2']);      // nail
    }
    A(capsule(0.04, 0.012, 0.0112, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.0108, 0.009, 10), skin, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.012, 0.013, 0.003, 0.001), nail, 0, -0.03, 0.0085*s, J[p+'thumb2']);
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
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // reinforced knee patch with stitch lines
    A(ell(0.02, 0.07, 0.044, 14, 10), uni, 0.047, -0.03, 0, SH);
    for(const y of [-0.088, 0.02]) A(rbox(0.006, 0.005, 0.06, 0.002), uni, 0.057, y, 0, SH);
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.05,-0.31],[0.052,-0.245],[0.053,-0.232],[0.0004,-0.231]], 18).scale(1.16, 1, 1), bootC, 0, 0, 0, SH);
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
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, sole, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootM, -0.066, -0.055, 0, FT);                  // heel counter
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
    plate(grow(to, 1.025, 0.0), -0.016, -0.009, sole, TO, 0.002);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootM, 0.078, 0.002, 0, TO);                   // toe cap
    for(let i=0;i<2;i++) A(rbox(0.016, 0.006, 0.104, 0.002), sole, 0.02 + i*0.05, -0.024, 0, TO);
  }

  // =====================================================================
  // IMBEL IA2 5.56 (on the right hand's 'rifle' joint: x along the bore, grip at x = 0.028)
  // =====================================================================
  const R = J.rifle;
  const bolt = (x, y, z, r=0.0035, m=metal) => add(C(r, 0.004, 8), m, x, y, z, R).rotation.x = Math.PI/2;
  extrude([[-0.012,-0.012],[-0.012,0.022],[0.002,0.029],[0.218,0.029],[0.218,-0.014]], 0.032, gun, 0, R, 0.004);           // upper receiver
  extrude([[-0.006,-0.012],[0.2,-0.012],[0.2,-0.05],[0.168,-0.074],[0.104,-0.074],[0.09,-0.052],[0.0,-0.052]], 0.027, poly, 0, R, 0.004);  // lower receiver + magazine well
  extrude([[0.108,-0.07],[0.164,-0.07],[0.17,-0.12],[0.183,-0.168],[0.202,-0.214],[0.146,-0.232],[0.131,-0.18],[0.116,-0.125]], 0.023, metal, 0, R, 0.003); // steel magazine
  A(rbox(0.066, 0.01, 0.028, 0.003), gunD, 0.175, -0.225, 0, R).rotation.z = 0.31;
  for(const s of [-1,1]) for(const k of [0,1]){ const m = A(rbox(0.007, 0.115, 0.003, 0.001), gun, 0.136+k*0.022, -0.135, 0.0125*s, R); m.rotation.z = 0.2; }  // magazine ribs
  extrude([[0.022,-0.05],[0.066,-0.05],[0.056,-0.08],[0.04,-0.165],[-0.008,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, poly, 0, R, 0.005);          // pistol grip
  A(rbox(0.054, 0.006, 0.026, 0.002), gunD, 0.016, -0.167, 0, R);
  A(rbox(0.062, 0.005, 0.012, 0.002), gun, 0.084, -0.086, 0, R); A(rbox(0.006, 0.034, 0.012, 0.002), gun, 0.114, -0.07, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.064, 0, R).rotation.z = 0.2;
  A(rbox(0.072, 0.017, 0.003, 0.001), gunD, 0.125, 0.012, 0.0165, R);                                                                // ejection port
  A(rbox(0.012, 0.012, 0.008, 0.002), gun, 0.08, 0.012, 0.018, R);
  A(rbox(0.12, 0.005, 0.003, 0.001), gunD, 0.12, 0.012, -0.0165, R);                                                                // charging-handle slot
  rod(R, V(0.17, 0.012, -0.014), V(0.17, 0.014, -0.042), 0.005, metal, 8);
  for(const s of [-1,1]){ bolt(0.03, -0.026, 0.014*s, 0.007, gunD); A(rbox(0.018, 0.005, 0.004, 0.001), metal, 0.036, -0.024, 0.0165*s, R);
    for(const x of [0.004, 0.092, 0.188]) bolt(x, -0.03, 0.0138*s); }
  A(rbox(0.014, 0.018, 0.02, 0.003), gunD, 0.1, -0.074, 0, R);                                                                       // magazine catch
  // full-length top rail
  A(rbox(0.385, 0.008, 0.02, 0.002), gun, 0.2, 0.033, 0, R);
  for(let i=0;i<24;i++) A(rbox(0.007, 0.005, 0.021, 0.001), gunD, 0.018 + i*0.0158, 0.038, 0, R);
  // polymer handguard, vents, side and lower rails
  extrude([[0.212,0.03],[0.392,0.028],[0.392,-0.024],[0.38,-0.031],[0.226,-0.036],[0.212,-0.03]], 0.044, poly, 0, R, 0.007);
  for(const s of [-1,1]){ for(let i=0;i<5;i++) A(rbox(0.018, 0.007, 0.003, 0.001), gunD, 0.236+i*0.032, 0.015, 0.0225*s, R);
    A(rbox(0.12, 0.014, 0.006, 0.002), gun, 0.312, -0.008, 0.024*s, R); for(let i=0;i<6;i++) A(rbox(0.007, 0.016, 0.004, 0.001), gunD, 0.262+i*0.02, -0.008, 0.0268*s, R); }
  A(rbox(0.12, 0.007, 0.02, 0.002), gun, 0.312, -0.036, 0, R); for(let i=0;i<6;i++) A(rbox(0.007, 0.004, 0.022, 0.001), gunD, 0.262+i*0.02, -0.04, 0, R);
  // barrel, gas block with sight, birdcage
  add(C(0.0092, 0.2, 12), gun, 0.47, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0065, 0.07, 10), gunD, 0.425, 0.021, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.034, 0.042, 0.022, 0.003), gun, 0.45, 0.01, 0, R); A(rbox(0.012, 0.03, 0.008, 0.002), gunD, 0.45, 0.042, 0, R);
  for(const s of [-1,1]) A(rbox(0.016, 0.026, 0.003, 0.001), gun, 0.45, 0.044, 0.009*s, R);
  add(C(0.0125, 0.052, 12), gunD, 0.583, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0138, 0.008, 12), gun, 0.561, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0138, 0.006, 12), gun, 0.608, 0, 0, R).rotation.z = Math.PI/2;
  for(let i=0;i<4;i++){ const a = i*Math.PI/2+0.78, m = A(rbox(0.032, 0.004, 0.004, 0.001), metal, 0.585, Math.cos(a)*0.0115, Math.sin(a)*0.0115, R); m.rotation.x = a; }
  // side-folding skeleton stock
  A(rbox(0.026, 0.05, 0.03, 0.004), gun, -0.02, 0.0, 0, R); add(C(0.007, 0.056, 10), metal, -0.03, 0.0, -0.016, R);
  A(rbox(0.215, 0.026, 0.026, 0.006), poly, -0.13, 0.006, 0, R);
  extrude([[-0.075,-0.004],[-0.045,-0.004],[-0.21,-0.09],[-0.236,-0.082]], 0.022, poly, 0, R, 0.004);
  A(rbox(0.03, 0.128, 0.03, 0.006), poly, -0.233, -0.042, 0, R); A(rbox(0.012, 0.136, 0.034, 0.004), rub, -0.252, -0.042, 0, R);
  A(rbox(0.1, 0.012, 0.03, 0.005), poly, -0.15, 0.022, 0, R);
  // compact red-dot sight + flip-up rear sight
  A(rbox(0.05, 0.012, 0.028, 0.003), gunD, 0.12, 0.046, 0, R);
  A(rbox(0.05, 0.014, 0.034, 0.004), gun, 0.12, 0.057, 0, R); add(C(0.0185, 0.056, 16), gun, 0.12, 0.074, 0, R).rotation.z = Math.PI/2;
  for(const x of [0.0915, 0.1485]) add(C(0.0155, 0.002, 14), glassM, x, 0.074, 0, R).rotation.z = Math.PI/2;
  add(C(0.007, 0.01, 8), gunD, 0.12, 0.094, 0, R); add(C(0.007, 0.012, 8), gunD, 0.12, 0.074, 0.02, R).rotation.x = Math.PI/2;
  A(rbox(0.02, 0.016, 0.018, 0.003), gunD, 0.03, 0.046, 0, R);
  // sling: hangs in a slack loop from handguard to butt, outboard of the rifle
  for(const x of [0.375, -0.2]){ add(new THREE.TorusGeometry(0.01, 0.0024, 6, 12), metal, x, x > 0 ? -0.045 : -0.085, 0, R); }
  A(rbox(0.014, 0.012, 0.012, 0.002), gunD, 0.375, -0.035, 0, R);

  // =====================================================================
  // MACHETE (18-inch jungle blade; +X up the blade, -Y the cutting edge)
  // =====================================================================
  const MC = J.machete;
  extrude([[-0.062,-0.015],[-0.075,-0.026],[-0.088,-0.02],[-0.084,0.012],[-0.05,0.0165],[0.0,0.0145],[0.052,0.0165],[0.06,0.012],[0.06,-0.014],[0.03,-0.0125],[-0.03,-0.0135]], 0.025, orangeH, 0, MC, 0.005);
  for(const x of [-0.055, -0.002, 0.046]) for(const s of [-1,1]) add(C(0.0045, 0.003, 8), metal, x, 0.001, 0.0132*s, MC).rotation.x = Math.PI/2;
  extrude([[0.05,-0.012],[0.05,0.013],[0.30,0.017],[0.47,0.022],[0.515,0.012],[0.535,-0.012],[0.525,-0.036],[0.49,-0.05],[0.42,-0.05],[0.25,-0.036],[0.1,-0.026],[0.075,-0.022]], 0.0036, steelB, 0, MC, 0.0008);
  { const e = [[0.09,-0.024],[0.25,-0.036],[0.42,-0.05],[0.49,-0.05],[0.525,-0.036],[0.535,-0.012]];                       // ground edge
    for(let i=0;i<e.length-1;i++) strap(MC, V(e[i][0], e[i][1]+0.001, 0), V(e[i+1][0], e[i+1][1]+0.001, 0), 0.0048, 0.007, steelE, V(0,1,0), 0.004); }
  for(const s of [-1,1]) A(rbox(0.2, 0.003, 0.0012, 0.0004), metal, 0.2, 0.007, 0.0021*s, MC).rotation.z = 0.02;                // fuller
  A(tube([V(-0.078,-0.004,0), V(-0.115,-0.03,0.012), V(-0.15,-0.012,0.016), V(-0.135,0.022,0.006), V(-0.08,0.0,0)], 0.0022, 24, 5), rope, 0, 0, 0, MC);  // lanyard

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.2,1.14], spine:[1.22,1.14], chest:[1.27,1.18], neck:[1.12,1.12], clavicle:[1.25,1.6],
    upperarm:[1.24,1.24], forearm:[1.2,1.2], thigh:[1.2,1.2], shin:[1.14,1.14], foot:[1.06,1.08], toes:[1.06,1.08]};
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
  // GEAR: laid onto the finished (bulked) body by ray casting, so nothing sinks in or hangs off
  // =====================================================================
  const torso = []; root.traverse(o => { if(o.isMesh && (o.parent === CH || o.parent === SP || o.parent === H)) torso.push(o); });
  const rc = new THREE.Raycaster();
  function hit(B, o, d){ const w = B.localToWorld(o.clone()), dw = d.clone().normalize().transformDirection(B.matrixWorld); rc.set(w, dw);
    const h = rc.intersectObjects(torso, false)[0]; return h ? B.worldToLocal(h.point.clone()) : null; }
  const radial = th => V(Math.cos(th*D), 0, Math.sin(th*D));                 // 0 front, 90 right, 180 back
  const ringPt = (B, y, th) => hit(B, radial(th).multiplyScalar(0.7).setY(y), radial(th).negate()) || radial(th).multiplyScalar(0.15).setY(y);
  const arcPt = (z, ph, cy=0.12) => { const d = V(Math.cos(ph*D), Math.sin(ph*D), 0); return hit(CH, V(0, cy, z).addScaledVector(d, 0.7), d.clone().negate()) || V(0, cy, z).addScaledVector(d, 0.15); };
  // smooth flat strap through surface points; nrm(p) = outward direction
  function ribbon(parent, pts, w, t, mat, nrm, lift=0.002, closed=false, n=40){
    const cv = new THREE.CatmullRomCurve3(pts, closed), rings = [], pos = [];
    for(let i=0;i<=n;i++){ const p = cv.getPoint(i/n), T = cv.getTangent(i/n), N = nrm(p).clone(); N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
      const S = new THREE.Vector3().crossVectors(T, N), q = (a, b) => p.clone().addScaledVector(S, a*w/2).addScaledVector(N, b);
      rings.push([q(-1, lift+t), q(1, lift+t), q(1, lift-0.004), q(-1, lift-0.004)]); }
    const tri = (a, b, c) => pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z);
    for(let i=0;i<n;i++) for(let k=0;k<4;k++){ const a = rings[i][k], b = rings[i][(k+1)%4], c = rings[i+1][k], d = rings[i+1][(k+1)%4]; tri(a, b, c); tri(b, d, c); }
    if(!closed) for(const [r, f] of [[rings[0], 1], [rings[n], 0]]){ if(f){ tri(r[0], r[2], r[1]); tri(r[0], r[3], r[2]); } else { tri(r[0], r[1], r[2]); tri(r[0], r[2], r[3]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    // make sure the outer face points outward
    const a = rings[0], fn = a[1].clone().sub(a[0]).cross(rings[1][0].clone().sub(a[0]));
    if(fn.dot(a[0].clone().sub(a[3])) < 0){ for(let i=0;i<pos.length;i+=9) for(let c=0;c<3;c++){ const x = pos[i+3+c]; pos[i+3+c] = pos[i+6+c]; pos[i+6+c] = x; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
    cuv(g); return add(g, mat, 0, 0, 0, parent); }
  const outH = p => V(p.x, 0, p.z), outS = p => V(p.x, p.y-0.12, 0);
  // harness strap over a shoulder: lies flat on the slope of the trapezius
  function overShoulder(z, phs, w, t, mat, lift, n=40){ const P = phs.map(ph => arcPt(z, ph)), N = phs.map((ph, i) => {
      const S = arcPt(z+0.022, ph).sub(arcPt(z-0.022, ph)), T = P[Math.min(i+1, P.length-1)].clone().sub(P[Math.max(i-1, 0)]), c = S.cross(T).normalize();
      return c.dot(V(P[i].x, P[i].y-0.12, 0)) < 0 ? c.negate() : c; });
    ribbon(CH, P, w, t, mat, p => { const o = V(0,0,0); P.forEach((q, i) => { const d = q.distanceTo(p); o.addScaledVector(N[i], 1/(d*d+1e-5)); }); return o.normalize(); }, lift, false, n);
    return P; }
  const belt = (B, y, w, t, mat, lift=0.002) => { const pts = []; for(let a=0;a<360;a+=20) pts.push(ringPt(B, y, a)); return ribbon(B, pts, w, t, mat, outH, lift, true, 60); };
  const seat = (B, y, th, out=0, parent) => { const p = ringPt(B, y, th).addScaledVector(radial(th), out), g = new THREE.Group(); g.position.copy(p); g.rotation.y = -th*D; B.add(g); return g; };  // +X outward
  function pouch(g, w, h, d, mat, flap, o={}){                              // box pouch standing on its mount: back face at x=0
    const x = d/2 - 0.012; A(rbox(d, h, w, 0.009), mat, x, 0, 0, g);
    A(rbox(d+0.008, h*0.3, w+0.007, 0.006), flap, x+0.002, h*0.37, 0, g);
    A(rbox(0.005, h*0.4, 0.016, 0.0015), web, x+d/2+0.003, h*0.16, 0, g);
    add(C(0.0055, 0.004, 8), o.snap || blk, x+d/2+0.0065, h*0.05, 0, g).rotation.z = Math.PI/2;
    A(rbox(0.004, 0.004, w*0.86, 0.0012), flap, x+d/2, -h*0.34, 0, g);
    for(const k of [-1,1]) A(rbox(0.004, h*0.55, 0.004, 0.0012), flap, x+d/2, -h*0.1, k*w*0.4, g); }
  // pistol belt and buckle
  const BY = 0.075;
  belt(H, BY, 0.05, 0.004, od, 0.003);
  { const g = seat(H, BY, 0, 0.006); A(rbox(0.008, 0.046, 0.06, 0.004), odD, 0.003, 0, 0, g); A(rbox(0.006, 0.03, 0.03, 0.003), blk, 0.007, 0, 0, g); }
  for(const th of [38, 70, -38, -75, 112, 150, -150]){ const g = seat(H, BY, th, 0.006); A(rbox(0.005, 0.054, 0.012, 0.002), web, 0.002, 0, 0, g); }
  // H-harness: two shoulder straps, cross straps front and back, down to the belt
  for(const s of [-1,1]){ const pts = [];
    pts.push(...overShoulder(0.112*s, [-18, 0, 20, 42, 64, 84, 104, 126, 148, 168, 188], 0.048, 0.006, od, 0.003));
    overShoulder(0.112*s, [50, 66, 82, 98, 114, 130], 0.06, 0.011, odD, 0.003, 20);
    const link = (P, y, th) => { const a = P.clone(), w = CH.worldToLocal(H.localToWorld(ringPt(H, BY+0.02, th))), m = a.clone().lerp(w, 0.5), o = ringPt(CH, m.y, Math.atan2(m.z, m.x)/D);
      if(o.length() > 0) { m.x = Math.abs(o.x) > Math.abs(m.x) ? o.x : m.x; } ribbon(CH, [a, m, w], 0.026, 0.004, web, outH, 0.004, false, 14);
      const b = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); b.position.copy(a).addScaledVector(V(a.x, 0, 0).normalize(), 0.007); };
    link(pts[0], 0, 32*s); link(pts[pts.length-1], 0, 180-30*s); }
  for(const [y, a0] of [[0.13, 0], [0.12, 180]]){ const pts = [-40,-20,0,20,40].map(a => ringPt(CH, y, a0+a)); ribbon(CH, pts, 0.026, 0.004, web, outH, 0.006, false, 16); }
  { const g = seat(CH, 0.13, 0, 0.01); A(rbox(0.01, 0.034, 0.042, 0.004), blk, 0.003, 0, 0, g); }
  // front belt: twin magazine pouches each side
  for(const th of [26, 54, -26, -54]) pouch(seat(H, BY-0.03, th, 0.01), 0.078, 0.135, 0.05, od, odD);
  // sides and back: canteens in covers, field dressing, butt pack with poncho roll
  for(const th of [128, -128]){ const g = seat(H, BY-0.06, th, 0.012);
    A(rbox(0.07, 0.15, 0.115, 0.022), od, 0.025, 0, 0, g); A(rbox(0.075, 0.02, 0.12, 0.006), odD, 0.025, 0.055, 0, g);
    A(rbox(0.056, 0.03, 0.09, 0.012), leafD, 0.025, 0.082, 0, g); add(C(0.017, 0.03, 12), blk, 0.025, 0.108, 0, g); add(C(0.019, 0.006, 12), blk, 0.025, 0.118, 0, g);
    for(const k of [-1,1]){ A(rbox(0.076, 0.05, 0.018, 0.004), web, 0.027, 0.06, 0.03*k, g); add(C(0.005, 0.004, 8), metal, 0.0665, 0.05, 0.03*k, g).rotation.z = Math.PI/2; } }
  { const g = seat(H, BY-0.005, 180, 0.012);
    A(rbox(0.12, 0.17, 0.24, 0.02), cover, 0.048, 0, 0, g); A(rbox(0.128, 0.05, 0.248, 0.016), cover, 0.05, 0.078, 0, g);
    for(const k of [-1,1]){ A(rbox(0.005, 0.15, 0.022, 0.002), web, 0.1155, 0.01, 0.07*k, g); A(rbox(0.008, 0.02, 0.028, 0.002), blk, 0.118, -0.01, 0.07*k, g); }
    A(rbox(0.006, 0.05, 0.12, 0.002), team, 0.115, -0.045, 0, g);                                                               // team panel seen from behind
    const roll = add(C(0.052, 0.31, 16), od, 0.05, 0.145, 0, g); roll.rotation.x = Math.PI/2;
    for(const k of [-1,1]){ add(C(0.02, 0.004, 12), odD, 0.05, 0.145, 0.156*k, g).rotation.x = Math.PI/2; add(new THREE.CylinderGeometry(0.0545, 0.0545, 0.02, 16), web, 0.05, 0.145, 0.08*k, g).rotation.x = Math.PI/2; A(rbox(0.01, 0.08, 0.02, 0.002), web, 0.108, 0.1, 0.08*k, g); } }
  // coil of rope across the upper back, tied to the harness
  { const g = seat(CH, 0.09, 180, 0.022);
    for(const [r, x, a] of [[0.085, 0.0, 0], [0.078, 0.013, 0.3], [0.09, 0.012, 0.7], [0.082, 0.024, 1.1]]){ const m = add(new THREE.TorusGeometry(r, 0.0075, 6, 26), rope, x, 0, 0, g); m.rotation.set(a, Math.PI/2, 0, 'YXZ'); m.scale.set(1, 1.18, 1); }
    for(const k of [-1,1]) A(rbox(0.052, 0.034, 0.026, 0.006), od, 0.008, 0.095*0.55, 0.075*k, g);
    A(rbox(0.05, 0.04, 0.03, 0.006), rope, 0.012, -0.098, 0, g); }
  // machete sheath at the left hip, angled back
  { const g = seat(H, BY-0.01, -98, 0.012); A(rbox(0.012, 0.09, 0.045, 0.004), od, 0.006, -0.02, 0, g);
    const q = new THREE.Group(); q.position.set(0.02, -0.03, 0); q.rotation.set(-0.5, 0, 0.16, 'ZXY'); g.add(q);
    A(rbox(0.02, 0.4, 0.075, 0.006), odD, 0, -0.18, 0, q); A(rbox(0.024, 0.035, 0.085, 0.005), od, 0, 0.012, 0, q); A(rbox(0.024, 0.03, 0.06, 0.006), blk, 0, -0.375, 0, q);
    for(const y of [-0.08, -0.26]) A(rbox(0.023, 0.018, 0.08, 0.003), web, 0, y, 0, q);
    for(let i=0;i<6;i++) add(C(0.003, 0.003, 6), metal, 0.0105, -0.04-i*0.06, 0.03, q).rotation.z = Math.PI/2; }
  // chest kit: field dressing, compass, bayonet inverted on the left strap, whistle cord, light stick
  { const g = seat(CH, 0.165, 38, 0.012); pouch(g, 0.06, 0.07, 0.034, od, odD); }
  { const p = arcPt(-0.112, 12), g = new THREE.Group(); g.position.copy(p).add(V(0.02, -0.03, 0)); CH.add(g);
    A(rbox(0.016, 0.17, 0.034, 0.005), blk, 0.002, -0.03, 0, g); A(rbox(0.02, 0.018, 0.04, 0.003), web, 0.002, 0.02, 0, g); A(rbox(0.02, 0.018, 0.04, 0.003), web, 0.002, -0.07, 0, g);
    A(rbox(0.018, 0.01, 0.05, 0.003), metal, 0.002, 0.058, 0, g); add(C(0.012, 0.09, 10), odD, 0.002, 0.105, 0, g).rotation.z = 0.12; }
  A(tube([arcPt(0.10, 40).add(V(0.012,0,0)), ringPt(CH, 0.17, 14).add(V(0.008,0,0)), ringPt(CH, 0.13, 6).add(V(0.02,0,0))], 0.0025, 16, 5), tanM, 0, 0, 0, CH);
  // slack rifle sling, kept outboard and clear of the leg
  { const pts = [V(0.375,-0.054,0), V(0.33,-0.13,0.015), V(0.2,-0.262,0.03), V(0.04,-0.268,0.04), V(-0.1,-0.2,0.035), V(-0.2,-0.095,0)];
    ribbon(R, pts, 0.026, 0.0035, od, p => V(0, 0, 1), 0, false, 36); A(rbox(0.03, 0.012, 0.034, 0.003), blk, 0.2, -0.262, 0.031, R).rotation.x = Math.PI/2; }

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
