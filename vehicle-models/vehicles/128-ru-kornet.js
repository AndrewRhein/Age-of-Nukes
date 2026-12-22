// Russian Kornet missile gunner - jointed figure kneeling behind a 9P163M-1 tripod launcher, eye at the
// 1P45M sight and both hands on the traverse / elevation handwheels. Axes: +X front, +Y up, +Z his right.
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
// launcher layout (metres): tripod centre on the ground, traverse head height, handwheel knob centres (launcher frame)
const TRI = [0.89, 0.18], HEADY = 0.745, KNOB_L = [-0.25, 0.075, -0.2], KNOB_R = [-0.19, 0.07, 0.2];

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
  // kneeling on the right knee, left foot planted, leaning in to the sight
  J.hips.position.set(0, 0.445, -0.105);
  J.hips.rotation.set(0, -4*D, -9*D);
  J.spine.rotation.set(0, 2*D, -11*D);
  J.chest.rotation.set(0, 2*D, -9*D);
  J.neck.rotation.set(0, 0, 8*D);
  J.head.rotation.set(0, 0, 19*D);
  J.l_clavicle.rotation.set(0, -12*D, 0);
  J.r_clavicle.rotation.set(0, 12*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.30, 0.095, -0.27), V(1, 0.6, -0.45), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.125, 0.191, 0.05), V(1, -0.7, 0.32), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0));
  setWQ(J.r_foot, qEuler(0, -10*D, -50*D, 'YZX')); root.updateMatrixWorld(true);
  setWQ(J.r_toes, qEuler(0, -10*D, 0)); root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index:[66, 78], middle:[76, 88], ring:[80, 88], pinky:[84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // hand frame: gc = grip centre, up = thumb side, fore = wrist-to-knuckle direction, off = grip centre in the hand
  function handAt(gc, up, fore, off){
    const Y = fore.clone().normalize().negate(), X = up.clone(); X.sub(Y.clone().multiplyScalar(X.dot(Y))).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  // the launcher stands on the ground: 'tripod' is fixed, 'rifle' (the main weapon joint) traverses on it
  joint('tripod', null, TRI[0], 0, TRI[1]);
  const rifle = joint('rifle', 'tripod', 0, HEADY, 0);
  root.updateMatrixWorld(true);
  rifle.matrixWorld.clone().multiply(handAt(V(...KNOB_R), V(0.1, 0, -1), V(1, -0.12, -0.1), V(-0.004, -0.072, -0.031))).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.2, -0.8, 0.9), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  rifle.matrixWorld.clone().multiply(handAt(V(...KNOB_L), V(0, 1, 0), V(0.9, -0.05, 0.35), V(0.006, -0.073, 0.031))).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -0.6, -1.0), LUA, LFA, 1);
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
  id:'ru-kornet', name:'Russian Kornet Gunner', nation:'Russia',
  role:'Heavy anti-tank missile gunner, 9M133 Kornet on tripod',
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
  const uni = marpat(17, '#6f7550', [['#414d2c', 36, 9], ['#5d4a32', 24, 7], ['#23261c', 16, 4], ['#8a8a62', 12, 5]], '#596141');
  const cover = marpat(23, '#6a704c', [['#3f4b2b', 32, 9], ['#5a4830', 22, 7], ['#23261c', 14, 4]], '#566040');
  const coy = paint(0x59603f, sm()), coyD = paint(0x474d33, sm()), web = paint(0x6a7050, sm());
  const od = paint(0x4b5138, sm()), bala = paint(0x3f4437, sm());
  const skin = paint(0xd3a184, sm({roughness:0.78})), brow = M(0x7a5c3d, sm());
  const glove = paint(0x55573f, sm()), gloveD = paint(0x35372b, sm());
  const bootM = paint(0x4b3f33, sm()), bootD = paint(0x3a3129, sm()), sole = M(0x232120, sm()), lace = M(0x2c2723, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3d3b, sm({roughness:0.5})), gunD = M(0x252726, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x6b6e6c, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const lg = paint(0x5c6a3e, sm()), lgD = paint(0x465231, sm()), lgL = paint(0x72804f, sm()), amber = M(0x8a5a24, sm({roughness:0.2}));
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

  // ---------- 6B45-style vest: olive carrier, chest radio, side pouches (front kept low-profile for kneeling) ----------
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
  onEll(A(rbox(0.026, 0.1, 0.16, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], 0, 0.07, 0.012);         // map / admin pocket
  onEll(A(rbox(0.006, 0.034, 0.165, 0.003), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.105, 0.027);
  for(const z of [-0.05, 0.05]) onEll(A(rbox(0.006, 0.03, 0.014, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], 0, 0.09, 0.03).position.z += z;
  for(const th of [66, 86, -66, -86]){                                                                        // double magazine pouches, both flanks
    onEll(A(rbox(0.045, 0.12, 0.06, 0.008), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.075, 0.022);
    onEll(A(rbox(0.05, 0.035, 0.064, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.022, 0.025);
    onEll(A(rbox(0.006, 0.034, 0.016, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, th, -0.04, 0.052); }
  onEll(A(rbox(0.05, 0.11, 0.09, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 126, -0.06, 0.026);           // medical pouch
  onEll(A(rbox(0.008, 0.03, 0.03, 0.003), mats.red, 0, 0, 0, CH), 0.128, 0.19, 126, -0.05, 0.053);
  // chest radio on the left strap, antenna, cable to the headset
  A(rbox(0.04, 0.09, 0.05, 0.006), gunD, 0.166, 0.13, -0.1, CH); A(rbox(0.03, 0.05, 0.056, 0.005), coyD, 0.17, 0.10, -0.1, CH);
  add(C(0.007, 0.014, 8), blk, 0.168, 0.18, -0.088, CH); rod(CH, V(0.166, 0.176, -0.112), V(0.15, 0.34, -0.135), 0.004, blk, 6, 0.003);
  // backpack with pockets, straps and a rolled sleeping mat underneath
  A(rbox(0.12, 0.31, 0.25, 0.03), od, -0.205, 0.065, 0, CH); A(rbox(0.13, 0.05, 0.255, 0.02), coyD, -0.205, 0.2, 0, CH);
  A(rbox(0.05, 0.16, 0.19, 0.02), od, -0.275, 0.02, 0, CH); A(rbox(0.055, 0.04, 0.195, 0.012), coyD, -0.276, 0.095, 0, CH);
  for(const s of [-1,1]){ A(rbox(0.135, 0.012, 0.022, 0.003), web, -0.21, 0.145, 0.075*s, CH);
    A(rbox(0.006, 0.2, 0.02, 0.002), web, -0.302, 0.02, 0.06*s, CH); A(rbox(0.008, 0.02, 0.026, 0.002), blk, -0.306, 0.06, 0.06*s, CH);
    A(rbox(0.09, 0.15, 0.04, 0.012), coy, -0.2, 0.0, 0.14*s, CH); A(rbox(0.095, 0.03, 0.045, 0.006), coyD, -0.2, 0.07, 0.14*s, CH);
    A(new THREE.TorusGeometry(0.05, 0.005, 6, 16), web, -0.225, -0.128, 0.1*s, CH); }
  add(C(0.048, 0.36, 14), lgL, -0.225, -0.128, 0, CH).rotation.x = Math.PI/2;
  for(const s of [-1,1]) for(const r of [0.034, 0.018]) add(new THREE.TorusGeometry(r, 0.004, 5, 14), od, -0.225, -0.128, 0.18*s, CH);
  A(new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI), web, -0.17, 0.222, 0, CH).rotation.y = Math.PI/2;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.066,-0.035],[0.063,0.02],[0.06,0.07],[0.06,0.11],[0,0.125]], 18).scale(0.95, 1, 1), bala, 0, 0, 0, NK);
  for(const y of [0.0, 0.022]) A(new THREE.TorusGeometry(0.061, 0.006, 6, 18), bala, 0, y, 0, NK).rotation.x = Math.PI/2;   // folds
  const HD = J.head;
  A(ell(0.099, 0.112, 0.081, 24, 16), bala, 0.006, 0.088, 0, HD);                  // balaclava hood
  A(ell(0.055, 0.034, 0.068, 20, 12), skin, 0.051, 0.086, 0, HD);                   // eye opening
  A(ell(0.078, 0.076, 0.071, 20, 14), bala, 0.024, 0.032, 0, HD);                   // balaclava over the jaw
  A(ell(0.029, 0.023, 0.034, 12, 8), bala, 0.083, -0.004, 0, HD);
  A(ell(0.024, 0.026, 0.024, 12, 8), bala, 0.098, 0.042, 0, HD);                    // over the nose
  A(ell(0.014, 0.02, 0.01, 10, 8), skin, 0.105, 0.07, 0, HD);                        // nose bridge
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.084, 0.104, 0, HD);
  for(const s of [-1,1]){ A(ell(0.022, 0.018, 0.026, 10, 8), bala, 0.074, 0.05, 0.045*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.107, 0.107, 0.03*s, HD).rotation.x = 0.12*s; }
  for(const s of [-1,1]){ A(ell(0.007, 0.0075, 0.013, 10, 8), M(0xe9e2d4, sm()), 0.1, 0.082, 0.031*s, HD);        // eyes
    A(ell(0.004, 0.006, 0.006, 8, 6), M(0x2a211b, sm()), 0.1055, 0.082, 0.031*s, HD); }
  // ---------- helmet (6B47 with cover) ----------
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
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a3c), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0125);
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // goggles pushed up on the helmet front, strap round the back
  { let prev = null; for(let i=-3;i<=3;i++){ const p = hpt(i*15*D, 0.98, 1.09), g = new THREE.Group(); HD.add(g); g.position.copy(p);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(p, hc, V(0,1,0)));                // +z points outward
      A(rbox(0.04, i ? 0.052 : 0.042, 0.022, 0.006), blk, 0, 0, 0, g); A(rbox(0.036, i ? 0.036 : 0.026, 0.006, 0.002), amber, 0, 0, 0.011, g);
      prev = p; } }
  for(const s of [-1,1]){ band(s*46*D, s*60*D, 1.04, blk, 0.008); band(s*120*D, s*181*D, 1.04, blk, 0.008); }
  // active headset: cups under the rim, boom microphone on the left
  for(const s of [-1,1]){ A(ell(0.036, 0.042, 0.02, 14, 10), lgD, 0.0, 0.058, 0.09*s, HD); A(rbox(0.036, 0.046, 0.012, 0.005), blk, 0.0, 0.058, 0.108*s, HD);
    strap(HD, V(0.0, 0.07, 0.106*s), V(0.0, 0.125, 0.122*s), 0.014, 0.006, blk, V(0,0,s)); }
  A(tube([V(0.02, 0.04, -0.107), V(0.07, 0.012, -0.095), V(0.108, 0.01, -0.045)], 0.0035, 14, 5), blk, 0, 0, 0, HD);
  A(ell(0.01, 0.008, 0.013, 8, 6), rub, 0.11, 0.01, -0.038, HD);
  for(const s of [-1,1]) strap(HD, hpt(s*62*D, thMax(s*62*D)-0.02, 0.97), V(0.075, -0.018, 0.045*s), 0.012, 0.004, blk, V(0.3, 0, s));   // chinstrap
  A(ell(0.026, 0.014, 0.046, 12, 8), blk, 0.082, -0.022, 0, HD);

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
  // 9P163M-1 TRIPOD (static, on the ground)
  // =====================================================================
  const T = J.tripod, R = J.rifle, HX = o => { o.rotation.z = Math.PI/2; return o; }, HZ = o => { o.rotation.x = Math.PI/2; return o; };
  add(C(0.058, 0.11, 16), lg, 0, HEADY-0.095, 0, T); add(C(0.07, 0.022, 18), lgD, 0, HEADY-0.045, 0, T); add(C(0.045, 0.06, 14), lgD, 0, HEADY-0.17, 0, T);
  add(C(0.012, 0.05, 8), gun, 0, HEADY-0.21, 0, T);
  for(const [fx, fz] of [[0.64, 0], [-0.27, -0.62], [-0.27, 0.62]]){
    const r = Math.hypot(fx, fz), u = V(fx/r, 0, fz/r), side = V(-u.z, 0, u.x);
    const top = u.clone().multiplyScalar(0.085).setY(HEADY-0.11), foot = V(fx, 0.03, fz), at = t => top.clone().lerp(foot, t);
    for(const k of [-1,1]){ const a = u.clone().multiplyScalar(0.045).addScaledVector(side, 0.026*k).setY(HEADY-0.1); // hinge lugs
      const b = u.clone().multiplyScalar(0.105).addScaledVector(side, 0.026*k).setY(HEADY-0.115); strap(T, a, b, 0.05, 0.012, lgD, side, 0.01); }
    rod(T, top.clone().addScaledVector(side, -0.042), top.clone().addScaledVector(side, 0.042), 0.011, metal, 10);  // hinge bolt
    rod(T, top, at(0.62), 0.026, lg, 12); rod(T, at(0.55), foot, 0.018, gun, 10);                                      // telescopic leg
    rod(T, at(0.57), at(0.64), 0.032, lgD, 12); rod(T, at(0.03), at(0.08), 0.031, lgD, 12); rod(T, at(0.3), at(0.325), 0.0285, team, 12);
    const cl = at(0.605); rod(T, cl, cl.clone().addScaledVector(side, 0.055), 0.007, metal, 8);                       // clamp lever
    rod(T, cl.clone().addScaledVector(side, 0.05), cl.clone().addScaledVector(side, 0.05).add(V(0, 0.05, 0)), 0.006, blk, 8);
    rod(T, V(0, HEADY-0.18, 0), at(0.33), 0.008, gun, 8);                                                                // spreader strut
    add(cyl(0.036, 0.052, 0.018, 14), lgD, fx, 0.009, fz, T); add(new THREE.SphereGeometry(0.024, 12, 8), gun, fx, 0.03, fz, T);
    const sk = V(fx, 0, fz).addScaledVector(u, 0.05); A(rbox(0.05, 0.012, 0.03, 0.003), lgD, sk.x, 0.007, sk.z, T).rotation.y = Math.atan2(-u.z, u.x);
  }
  // =====================================================================
  // KORNET LAUNCHER (traverses on the 'rifle' joint)
  // =====================================================================
  const TY = 0.40, TR = 0.081;                                                      // missile tube height above the head, radius
  add(C(0.074, 0.03, 20), gun, 0, -0.02, 0, R); add(C(0.066, 0.03, 20), lg, 0, 0.006, 0, R);
  A(rbox(0.17, 0.1, 0.12, 0.01), lg, -0.01, 0.065, 0, R); A(rbox(0.1, 0.012, 0.09, 0.003), lgD, -0.01, 0.118, 0, R);
  for(const s of [-1,1]){                                                              // yoke arms and trunnions
    extrude([[-0.075,0.03],[0.065,0.03],[0.045,0.2],[0.03,0.29],[-0.03,0.29],[-0.05,0.2]], 0.014, lg, 0.062*s, R, 0.003);
    HZ(add(C(0.03, 0.022, 14), lgD, 0, 0.25, 0.074*s, R)); HZ(add(C(0.012, 0.03, 8), metal, 0, 0.25, 0.076*s, R));
    for(const x of [-0.05, 0.04]) HZ(add(C(0.006, 0.006, 6), metal, x, 0.06, 0.071*s, R)); }
  A(rbox(0.66, 0.035, 0.085, 0.006), lgD, 0.03, 0.27, 0, R);                              // cradle beam
  A(rbox(0.6, 0.02, 0.05, 0.004), lg, 0.03, 0.295, 0, R);
  for(let i=0;i<4;i++) for(const s of [-1,1]) HZ(add(C(0.012, 0.004, 8), gunD, -0.2 + i*0.16 + (i>1?0.02:0), 0.27, 0.0435*s, R));   // lightening holes
  for(const x of [-0.24, 0.3]){                                                            // saddles with clamp rings
    A(rbox(0.055, 0.05, 0.13, 0.008), lg, x, 0.31, 0, R); HX(add(C(TR+0.008, 0.036, 24), lgD, x, TY, 0, R));
    A(rbox(0.03, 0.022, 0.03, 0.004), gun, x, TY+TR+0.012, 0, R); A(rbox(0.05, 0.008, 0.012, 0.002), metal, x-0.015, TY+TR+0.024, 0, R).rotation.z = 0.15; }
  // elevation screw between gearbox and beam
  rod(R, V(-0.07, 0.09, 0), V(-0.2, 0.26, 0), 0.016, gun, 10); rod(R, V(-0.07, 0.09, 0), V(-0.13, 0.17, 0), 0.024, lgD, 12);
  // 9M133 transport-launch tube
  HX(add(C(TR, 1.18, 28), lg, 0.115, TY, 0, R));
  for(const [x, w] of [[-0.47, 0.05], [0.7, 0.05]]) HX(add(C(TR+0.012, w, 24), lgD, x, TY, 0, R));
  HX(add(C(TR+0.002, 0.03, 24), gunD, -0.503, TY, 0, R)); HX(add(C(TR-0.012, 0.012, 24), blk, -0.518, TY, 0, R)); HX(add(C(TR+0.002, 0.024, 24), gunD, 0.732, TY, 0, R));
  HX(add(C(TR-0.012, 0.01, 24), lgL, 0.746, TY, 0, R)); HX(add(C(0.02, 0.01, 10), gunD, 0.752, TY, 0, R));
  for(let i=0;i<8;i++){ const a = i*45*D; for(const x of [-0.446, 0.676]) add(new THREE.SphereGeometry(0.0065, 6, 5), metal, x, TY+Math.cos(a)*(TR+0.009), Math.sin(a)*(TR+0.009), R); }
  for(const x of [-0.34, 0.12, 0.56]) HX(add(C(TR+0.004, 0.014, 24), lgD, x, TY, 0, R));
  HX(add(C(TR+0.003, 0.05, 24), team, 0.47, TY, 0, R)); HX(add(C(TR+0.003, 0.05, 24), team, -0.39, TY, 0, R));     // team bands
  HX(add(C(TR+0.002, 0.012, 24), M(0xd8d3bf), 0.62, TY, 0, R));
  A(rbox(0.13, 0.03, 0.002, 0.0008), M(0xd8d3bf), 0.2, TY+0.01, TR+0.0005, R);                                          // blank stencil plate
  A(rbox(0.14, 0.012, 0.022, 0.004), blk, 0.05, TY+TR+0.034, 0, R); for(const x of [-0.012, 0.112]) A(rbox(0.014, 0.038, 0.02, 0.003), blk, x, TY+TR+0.016, 0, R); // carry handle
  A(rbox(0.08, 0.04, 0.03, 0.005), lgD, -0.14, TY-0.02, TR+0.008, R);                                                     // umbilical connector
  A(tube([V(-0.14, TY-0.035, TR+0.012), V(-0.12, 0.27, 0.13), V(-0.06, 0.17, 0.115), V(-0.03, 0.1, 0.055)], 0.008, 22, 6), blk, 0, 0, 0, R);
  // 1P45M sight-guidance unit on the left, with day eyepiece and two front windows
  const EYEDY = 0.045, SX = -0.14, SY = 0.325, SZ = -0.245;
  A(rbox(0.12, 0.05, 0.14, 0.006), lgD, SX+0.12, 0.27, -0.13, R);                                                            // bracket to the yoke
  A(rbox(0.32, 0.155, 0.15, 0.012), lg, SX, SY, SZ, R); A(rbox(0.29, 0.13, 0.008, 0.003), lgL, SX, SY, SZ-0.076, R);
  for(const x of [-0.13, 0, 0.13]) A(rbox(0.012, 0.16, 0.156, 0.004), lgD, SX+x, SY, SZ, R);
  for(const [y, r] of [[0.035, 0.032], [-0.038, 0.027]]){ HX(add(C(r+0.008, 0.06, 18), lgD, SX+0.185, SY+y, SZ-0.02, R)); HX(add(C(r, 0.004, 18), glassM, SX+0.2155, SY+y, SZ-0.02, R)); }
  A(rbox(0.07, 0.008, 0.11, 0.002), lgD, SX+0.195, SY+0.08, SZ-0.015, R);
  A(rbox(0.05, 0.07, 0.08, 0.008), gun, SX-0.175, SY+EYEDY, SZ+0.0, R);
  HX(add(C(0.022, 0.1, 16), gun, SX-0.235, SY+EYEDY, SZ, R)); HX(add(C(0.026, 0.012, 16), gunD, SX-0.262, SY+EYEDY, SZ, R));
  HX(add(cyl(0.025, 0.032, 0.03, 16), rub, SX-0.292, SY+EYEDY, SZ, R)).rotation.z = -Math.PI/2; HX(add(C(0.019, 0.003, 14), glassM, SX-0.308, SY+EYEDY, SZ, R));
  for(const [x, y] of [[-0.06, -0.03], [0.0, -0.03], [0.06, -0.03]]){ HZ(add(C(0.014, 0.014, 12), blk, SX+x, SY+y, SZ-0.084, R)); A(rbox(0.004, 0.022, 0.004, 0.001), metal, SX+x, SY+y, SZ-0.092, R); }
  A(rbox(0.1, 0.03, 0.004, 0.0015), team, SX, SY+0.035, SZ-0.081, R);
  // 1PN79 thermal sight on top, with coolant bottle
  const NY = SY + 0.145;
  A(rbox(0.16, 0.02, 0.09, 0.004), gun, SX+0.02, SY+0.085, SZ, R); A(rbox(0.27, 0.105, 0.115, 0.012), lgD, SX+0.03, NY, SZ, R);
  A(rbox(0.2, 0.012, 0.09, 0.003), lg, SX+0.03, NY+0.055, SZ, R); for(let i=0;i<5;i++) A(rbox(0.01, 0.016, 0.085, 0.002), gun, SX-0.04+i*0.035, NY+0.06, SZ, R);
  HX(add(C(0.046, 0.07, 20), lgD, SX+0.195, NY, SZ, R)); HX(add(C(0.05, 0.014, 20), gun, SX+0.225, NY, SZ, R)); HX(add(C(0.039, 0.004, 20), amber, SX+0.231, NY, SZ, R));
  HX(add(C(0.02, 0.15, 12), lgL, SX+0.02, NY-0.01, SZ-0.076, R)); add(new THREE.SphereGeometry(0.02, 10, 8), lgL, SX+0.095, NY-0.01, SZ-0.076, R); HX(add(C(0.009, 0.03, 8), metal, SX-0.065, NY-0.01, SZ-0.076, R));
  HX(add(C(0.018, 0.05, 14), gunD, SX-0.125, NY+0.01, SZ-0.015, R)); HX(add(C(0.024, 0.02, 14), rub, SX-0.155, NY+0.01, SZ-0.015, R));
  // handwheels: traverse (flat, left) and elevation (upright, right), knobs centred in the fists
  const wl = V(KNOB_L[0]+0.045, 0.015, KNOB_L[2]+0.03), wr = V(KNOB_R[0]+0.05, KNOB_R[1]+0.03, 0.165);
  rod(R, V(-0.06, 0.03, -0.02), V(wl.x, 0.0, wl.z), 0.016, lgD, 10); add(C(0.014, 0.035, 10), gun, wl.x, 0.01, wl.z, R);
  const w1 = add(new THREE.TorusGeometry(0.056, 0.007, 8, 24), gun, wl.x, wl.y, wl.z, R); w1.rotation.x = Math.PI/2;
  for(let i=0;i<3;i++){ const a = i*120*D + 2.6; rod(R, wl, wl.clone().add(V(Math.cos(a)*0.055, 0, Math.sin(a)*0.055)), 0.005, gun, 6); }
  rod(R, V(KNOB_L[0], wl.y, KNOB_L[2]), V(KNOB_L[0], KNOB_L[1]+0.05, KNOB_L[2]), 0.0145, blk, 12); add(new THREE.SphereGeometry(0.017, 12, 8), blk, KNOB_L[0], KNOB_L[1]+0.052, KNOB_L[2], R);
  rod(R, V(-0.05, 0.08, 0.03), V(wr.x, wr.y, 0.09), 0.018, lgD, 10); rod(R, V(wr.x, wr.y, 0.075), V(wr.x, wr.y, 0.17), 0.013, gun, 10);
  add(new THREE.TorusGeometry(0.058, 0.007, 8, 24), gun, wr.x, wr.y, wr.z, R);
  for(let i=0;i<3;i++){ const a = i*120*D + 3.68; rod(R, wr, wr.clone().add(V(Math.cos(a)*0.057, Math.sin(a)*0.057, 0)), 0.005, gun, 6); }
  rod(R, V(KNOB_R[0], KNOB_R[1], wr.z), V(KNOB_R[0], KNOB_R[1], KNOB_R[2]+0.05), 0.0145, blk, 12); add(new THREE.SphereGeometry(0.017, 12, 8), blk, KNOB_R[0], KNOB_R[1], KNOB_R[2]+0.052, R);
  // firing lever and guard on the gearbox
  A(rbox(0.05, 0.05, 0.05, 0.006), gun, -0.105, 0.07, 0.03, R); A(rbox(0.008, 0.045, 0.012, 0.002), mats.red, -0.135, 0.085, 0.03, R).rotation.z = 0.3;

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
