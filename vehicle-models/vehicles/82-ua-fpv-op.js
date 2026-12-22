// Ukrainian FPV drone pilot — built on the shared jointed base figure (chain of THREE.Group bones, origin of
// each group on the real joint centre). Kneeling on the right knee, FPV goggles on, flying with a two-stick radio;
// a 7-inch strike quad with an RPG warhead slung under it rests against his left boot. +X front, +Y up, +Z his right.
(function(){
const D = Math.PI / 180;
const GRIPZ = 0.08, HANG = 0.55, BETA = 0.25, TILT = 40*Math.PI/180, STICK = [-0.024, 0.024, 0.058];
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
  // body attitude: kneeling on the right knee, torso upright and leaning slightly into the goggles
  J.hips.position.y = 0.565;
  J.hips.rotation.set(0, 4*D, 0);
  J.spine.rotation.set(0, -2*D, -7*D);
  J.chest.rotation.set(0, -2*D, -4*D);
  J.neck.rotation.set(0, 0, 5*D);
  J.head.rotation.set(0, 0, 3*D);
  J.l_clavicle.rotation.set(0, -4*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: left foot planted forward (shin near vertical), right knee on the ground with the instep flat behind
  ik2(J.l_thigh, J.l_shin, V(0.40, 0.095, -0.17), V(1, 0.6, -0.15), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.33, 0.158, 0.13), V(1, -0.9, 0.05), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 10*D, 0));
  { // right foot: toes tucked under, ball of the foot on the ground, heel up
    setWQ(J.r_foot, qEuler(0, 0, -105*D)); J.r_toes.rotation.z = 100*D; }
  root.updateMatrixWorld(true);
  // fingers wrapped round the radio grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [58, 70], middle: [70, 84], ring: [76, 86], pinky: [80, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*20*D, 0, 0);
  }
  // radio frame: x up the face toward the antennas, y out of the face toward him, z his right
  function handIn(gc, up, beta, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinC = handIn(V(-0.06, -0.028, GRIPZ), V(1, -HANG, 0.22), BETA, V(-0.004, -0.07, -0.03));
  const LHinC = handIn(V(-0.06, -0.028, -GRIPZ), V(1, -HANG, -0.22), -BETA, V(-0.004, -0.07, 0.03));
  // radio held at the belly in front of the plate carrier, face tilted up toward him
  const C0 = J.chest.localToWorld(V(0.36, 0.02, 0.0));
  const qC = qEuler(0, 0, TILT);
  const CW = new THREE.Matrix4().compose(C0, qC, V(1,1,1));
  const RH = CW.clone().multiply(RHinC), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.3, -0.7, 1.7), LUA, LFA, 1);   // elbow down and well out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const ctrl = joint('ctrl', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinC).invert().decompose(ctrl.position, ctrl.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = ctrl.matrixWorld.clone().multiply(LHinC); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.3, -0.7, -1.7), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  // thumbs onto the gimbal stick tops
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_', T = J[p+'thumb'];
    const tip = ctrl.localToWorld(V(STICK[0], STICK[1] + 0.03, STICK[2]*s));
    const tb = new THREE.Vector3(); T.getWorldPosition(tb);
    const dir = tip.sub(tb).normalize();
    const pq = new THREE.Quaternion(); T.parent.getWorldQuaternion(pq);
    const dl = dir.applyQuaternion(pq.clone().invert());
    T.quaternion.setFromUnitVectors(V(0,-1,0), dl);
    J[p+'thumb2'].rotation.set(0, 0, 0);
  }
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
  id:'ua-fpv-op', name:'Ukrainian FPV Drone Pilot', nation:'Ukraine',
  role:'FPV strike-drone operator',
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
  // Ukrainian-style pixel woodland: square-cell blobs of green, brown and near-black over a khaki-olive base
  function pixcam(seed, base, cols, preview){
    let s = seed*7919 + 29; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, c = 4, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([col, count, size]) => { g.fillStyle = col;
      for(let k=0;k<count;k++){ let cx = Math.floor(r()*n/c), cy = Math.floor(r()*n/c);
        const len = size*(0.6 + r());
        for(let j=0;j<len;j++){ const w = 1 + Math.floor(r()*3), h = 1 + Math.floor(r()*2);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(cx*c+ox, cy*c+oy, w*c, h*c);
          cx += Math.floor(r()*3) - 1 + (r() < 0.5 ? 1 : 0); cy += Math.floor(r()*3) - 1; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = pixcam(3, '#6a6c4c', [['#46542f', 30, 10], ['#57462f', 22, 8], ['#24281d', 22, 5]], '#575c3f');
  const cover = pixcam(11, '#6e6f4e', [['#485631', 28, 10], ['#59482f', 20, 8], ['#24281d', 20, 5]], '#5a5e40');
  const coy = paint(0x585c3d, sm()), coyD = paint(0x474b31, sm()), web = paint(0x4f5337, sm());
  const tanM = paint(0x676a4b, sm()), od = paint(0x4d5136, sm());
  const skin = paint(0xd7a587, sm({roughness:0.78})), skinD = paint(0xb47f62, sm()), brow = M(0x6a4b32, sm());
  const glove = paint(0x34352f, sm()), gloveD = paint(0x22231f, sm());
  const bootM = paint(0x3d3630, sm()), bootD = paint(0x2c2723, sm()), sole = M(0x1e1c1a, sm()), lace = M(0x2a2622, sm());
  const plast = M(0x2a2b2d, sm({roughness:0.55})), plastL = M(0x3b3d40, sm({roughness:0.5})), carbon = M(0x1b1c1e, sm({roughness:0.35}));
  const ogM = paint(0x4b5434, sm()), alu = M(0x8a8c88, sm({roughness:0.35})), copper = M(0xa0623a, sm({roughness:0.4}));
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
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  // triple magazine pouch (front, low)
  for(const zc of [-0.072, 0, 0.072]){
    const th = Math.asin(zc/FO[1])/D;
    const p = onEll(A(rbox(0.046, 0.105, 0.068, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.062, 0.02);
    const f = onEll(A(rbox(0.052, 0.034, 0.072, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.008, 0.024);
    const tb = onEll(A(rbox(0.006, 0.03, 0.018, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.026, 0.051);
    onEll(A(rbox(0.004, 0.004, 0.06, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.09, 0.044); // stitch line
    onEll(add(C(0.006, 0.004, 8), blk, 0, 0, 0, CH), FO[0], FO[1], th, -0.04, 0.055).rotation.z = Math.PI/2; // snap
  }
  // admin pouch with zip
  onEll(A(rbox(0.03, 0.085, 0.15, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], 0, 0.085, 0.014);
  onEll(A(rbox(0.004, 0.006, 0.13, 0.002), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.122, 0.031);
  onEll(A(rbox(0.006, 0.016, 0.008, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], 0, 0.116, 0.032).position.z += 0.05;
  onEll(A(rbox(0.004, 0.035, 0.09, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.075, 0.031);   // blank velcro field
  // grenade pouches on right cummerbund, IFAK on left front, dump/utility pouch on left
  for(const th of [50, 62]){ onEll(A(rbox(0.05, 0.08, 0.05, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.075, 0.024);
    onEll(A(rbox(0.054, 0.026, 0.054, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.03, 0.026); }
  onEll(A(rbox(0.055, 0.11, 0.08, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.026);
  onEll(A(rbox(0.008, 0.07, 0.03, 0.003), web, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.054);    // pull tab
  onEll(A(rbox(0.004, 0.014, 0.06, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, -58, 0.0, 0.054);
  // IFAK on back right with handle
  onEll(A(rbox(0.06, 0.12, 0.11, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 140, -0.055, 0.03);
  onEll(A(rbox(0.012, 0.03, 0.04, 0.004), red(), 0, 0, 0, CH), 0.128, 0.19, 140, 0.004, 0.03);
  function red(){ return mats.red; }
  // radio pouch + AN/PRC-152-style radio on back left
  const radio = onEll(A(rbox(0.055, 0.12, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -122, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  add(C(0.009, 0.018, 10), blk, 0.004, 0.106, 0.016, rg); add(C(0.007, 0.016, 10), blk, 0.004, 0.106, -0.012, rg);
  add(C(0.007, 0.02, 8), blk, 0.004, 0.11, 0.0, rg);
  rod(rg, V(0.004, 0.118, 0), V(-0.07, 0.25, 0.0), 0.0035, blk, 6, 0.0025);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.07, 0.25, 0.0, rg);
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
  // ---------- high-cut helmet with pixel cover, pushed up off the brow to clear the goggles ----------
  const HG = new THREE.Group(); HD.add(HG); HG.position.set(-0.075, 0.09, 0); HG.rotation.z = 11*D;
  const HH = new THREE.Group(); HG.add(HH); HH.position.set(0.075, -0.09, 0);
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.69 - 0.15*Math.cos(ph) - 0.07*Math.pow(Math.sin(ph), 2) - 0.5*Math.max(0, Math.pow(Math.sin(ph), 2) - 0.55);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a3c), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HH);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HH);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HH);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HH); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HH);
  // ARC side rails with bolts
  for(const s of [-1,1]){
    const rp = []; for(let j=0;j<=10;j++){ const ph = s*(48 + j*8.4)*D; rp.push(hpt(ph, thMax(ph) - 0.2, 1.03)); }
    for(let j=0;j<10;j++) strap(HH, rp[j], rp[j+1], 0.018, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const j of [1, 5, 9]){ const ph = s*(48 + j*8.4)*D, p = hpt(ph, thMax(ph) - 0.2, 1.064);
      const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HH); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  }
  // NVG shroud (no tube fitted)
  const sp = hpt(0, 1.05, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HH.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.014, 0.05, 0.075, 0.006), blk, 0, 0, 0, sg);
  for(const z of [-0.026, 0, 0.026]) add(C(0.0035, 0.006, 6), metal, 0.008, 0.016, z, sg).rotation.z = Math.PI/2;
  // counterweight / battery pouch on the back
  const cp = hpt(Math.PI, 1.3, 1.02), cg = new THREE.Group(); HH.add(cg); cg.position.copy(cp);
  cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.03, 0.055, 0.085, 0.01), coy, 0.012, 0, 0, cg); A(rbox(0.008, 0.02, 0.09, 0.003), coyD, 0.026, 0.02, 0, cg);
  // blank velcro patch on top front
  const vp = hpt(0, 0.55, 1.02), vg = A(rbox(0.006, 0.04, 0.05, 0.003), tanM, vp.x, vp.y, vp.z, HH); vg.quaternion.setFromUnitVectors(V(1,0,0), vp.clone().sub(hc).normalize());
  // chinstrap (H-harness) + chin cup
  for(const s of [-1,1]){
    root.updateMatrixWorld(true);
    const h2h = v => HD.worldToLocal(HH.localToWorld(v.clone()));
    const fr = h2h(hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97)), bk = h2h(hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97)), jn = V(0.022, 0.03, 0.072*s), ch = V(0.064, -0.03, 0.036*s);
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
  // FPV GOGGLES (on the face) with strap round the head and helmet
  // =====================================================================
  {
    const gy = 0.086;
    A(rbox(0.026, 0.058, 0.15, 0.012), M(0x1a1a1a, sm({roughness:0.9})), 0.118, gy - 0.002, 0, HD);      // face foam
    A(rbox(0.058, 0.07, 0.172, 0.012), plast, 0.152, gy, 0, HD);                                          // body
    A(rbox(0.008, 0.058, 0.156, 0.006), plastL, 0.183, gy, 0, HD);                                        // front plate
    A(rbox(0.004, 0.012, 0.05, 0.002), M(0x5a6a74, sm({roughness:0.2})), 0.188, gy + 0.012, 0, HD);      // front camera window
    for(const s of [-1,1]){
      A(rbox(0.03, 0.008, 0.012, 0.003), plastL, 0.15, gy + 0.038, 0.035*s, HD);                          // buttons on top
      for(let i=0;i<3;i++) A(rbox(0.02, 0.003, 0.004, 0.001), M(0x111111), 0.168, gy - 0.036, (0.03 + i*0.012)*s, HD); // vent slots below
      // folding antennas at the front corners
      const ab = V(0.172, gy + 0.03, 0.074*s);
      A(rbox(0.016, 0.014, 0.014, 0.004), plast, ab.x, ab.y, ab.z, HD);
      rod(HD, ab, V(0.2, gy + 0.11, 0.092*s), 0.0055, plast, 8, 0.0045);
      add(new THREE.SphereGeometry(0.0055, 8, 6), plast, 0.2, gy + 0.11, 0.092*s, HD);
      A(rbox(0.014, 0.03, 0.01, 0.003), plast, 0.13, gy, 0.088*s, HD);                                    // strap lug
    }
    add(C(0.006, 0.01, 10), plastL, 0.15, gy + 0.042, 0, HD);                                              // IPD knob
    // strap loop: goggles -> over the ears -> round the back of the helmet shell
    const sp = []; const cx = -0.004, rx = 0.134, rz = 0.093;
    for(let i=0;i<=24;i++){ const a = (30 + i*300/24)*D; const yk = (1 - Math.cos(a))/2;
      sp.push(V(cx + rx*Math.cos(a), gy + 0.016*yk, rz*Math.sin(a))); }
    for(let i=0;i<sp.length-1;i++){ const mid = sp[i].clone().add(sp[i+1]).multiplyScalar(0.5);
      strap(HD, sp[i], sp[i+1], 0.022, 0.004, M(0x202020, sm()), V(mid.x - cx, 0, mid.z), 0.006); }
    A(rbox(0.006, 0.026, 0.03, 0.002), plastL, cx - rx - 0.003, gy + 0.016, 0, HD);                       // strap adjuster
    // cable from goggles down the back of the neck to the backpack (video receiver)
    A(tube([V(0.12, gy - 0.03, -0.088), V(0.03, gy - 0.07, -0.085), V(-0.06, gy - 0.1, -0.06), V(-0.09, gy - 0.16, -0.03)], 0.0035, 20, 5), M(0x151515), 0, 0, 0, HD);
  }

  // =====================================================================
  // RADIO CONTROLLER (parented to the right hand through the 'ctrl' joint)
  // frame: x up the face (toward antennas), y out of the face (toward him), z his right
  // =====================================================================
  const CT = J.ctrl;
  {
    A(rbox(0.125, 0.044, 0.19, 0.012), plast, 0.004, -0.006, 0, CT);                                 // main shell
    A(rbox(0.108, 0.006, 0.17, 0.004), plastL, 0.006, 0.017, 0, CT);                                // face plate
    A(rbox(0.05, 0.004, 0.064, 0.002), M(0x223038, sm({roughness:0.15})), 0.038, 0.021, 0, CT);     // screen
    A(rbox(0.054, 0.002, 0.068, 0.001), M(0x111111), 0.038, 0.0195, 0, CT);
    for(const s of [-1,1]){
      // grips (angled back toward him), with rubber panels
      const u = V(1, -HANG, 0.22*s).normalize(), gc = V(-0.072, -0.03, GRIPZ*s);
      rod(CT, gc.clone().addScaledVector(u, -0.06), gc.clone().addScaledVector(u, 0.05), 0.02, plast, 12, 0.023);
      add(new THREE.SphereGeometry(0.02, 10, 8), plast, ...gc.clone().addScaledVector(u, -0.06).toArray(), CT);
      for(const k of [-0.035, -0.015, 0.005]){ const r = add(new THREE.TorusGeometry(0.0205, 0.0025, 4, 12), rub, 0, 0, 0, CT);
        r.position.copy(gc).addScaledVector(u, k); r.quaternion.setFromUnitVectors(V(0,0,1), u); }
      // gimbal: base ring, boot, shaft, stick end
      const sx = STICK[0], sz = STICK[2]*s;
      add(C(0.024, 0.006, 16), plastL, sx, 0.021, sz, CT);
      add(C(0.017, 0.006, 14, 0.011), rub, sx, 0.026, sz, CT);
      add(C(0.003, 0.03, 8), alu, sx, 0.04, sz, CT);
      add(C(0.0075, 0.009, 12), alu, sx, 0.056, sz, CT);
      // trims either side of the gimbal
      A(rbox(0.006, 0.004, 0.024, 0.002), plastL, sx - 0.034, 0.021, sz, CT);
      A(rbox(0.024, 0.004, 0.006, 0.002), plastL, sx, 0.021, sz + 0.034*s, CT);
      // shoulder switches on the top edge
      for(const dz of [0.03, 0.07]){ add(C(0.006, 0.008, 8), plastL, 0.068, -0.004, dz*s, CT).rotation.z = Math.PI/2;
        add(C(0.0025, 0.016, 6), alu, 0.079, -0.004, dz*s, CT).rotation.z = -Math.PI/2 + 0.3*s; }
      // antenna hinge + folding antenna on each top corner, swung up
      const hb = V(0.072, -0.012, 0.086*s);
      A(rbox(0.016, 0.018, 0.018, 0.004), plast, hb.x, hb.y, hb.z, CT);
      rod(CT, hb, V(0.2, -0.05, 0.104*s), 0.0065, plast, 8, 0.005);
      add(new THREE.SphereGeometry(0.0065, 8, 6), plast, 0.2, -0.05, 0.104*s, CT);
      A(rbox(0.004, 0.012, 0.012, 0.002), M(0x111111), -0.03, 0.021, 0.05*s, CT);       // speaker grille
    }
    for(const z of [-0.012, 0.012]) A(rbox(0.008, 0.004, 0.01, 0.002), plastL, -0.02, 0.021, z, CT);  // menu buttons
    add(C(0.007, 0.005, 10), M(0x4c7a3a), -0.035, 0.021, 0, CT);                                       // power button
    add(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), alu, -0.01, -0.03, 0, CT).rotation.y = Math.PI/2;  // lanyard hook
    A(rbox(0.06, 0.008, 0.08, 0.004), plastL, -0.01, -0.03, 0, CT);                                    // back battery door
  }

  // =====================================================================
  // 7-inch FPV STRIKE QUAD with an RPG warhead strapped underneath, resting against his left boot
  // =====================================================================
  {
    root.updateMatrixWorld(true);
    const fw = new THREE.Vector3(); J.l_foot.getWorldPosition(fw);
    const yaw = 28*D, mo = 0.113;                                     // motor offset on each diagonal
    const DR = new THREE.Group(); root.add(DR); DR.rotation.y = yaw;
    // put the rear-right motor against the outside of his left boot shaft
    const rr = V(-mo, 0, mo).applyAxisAngle(V(0,1,0), yaw);
    DR.position.set(fw.x + 0.02 - rr.x, 0, fw.z - 0.079 - rr.z);
    const P = DR;
    // --- warhead (PG-7V style): body, ogive, piezo fuze, tail boom ---
    const wy = 0.04;
    const wh = add(lathe([[0.0004,-0.16],[0.008,-0.158],[0.009,-0.13],[0.016,-0.12],[0.017,-0.06],[0.03,-0.05],[0.04,-0.03],[0.04,0.06],
      [0.036,0.09],[0.026,0.12],[0.014,0.145],[0.009,0.155],[0.009,0.17],[0.0004,0.172]], 18), ogM, 0.01, wy, 0, P);
    wh.rotation.z = -Math.PI/2;
    add(C(0.0405, 0.012, 18), M(0x1c1c1c), 0.0, wy, 0, P).rotation.z = Math.PI/2;                  // black band
    add(C(0.0095, 0.02, 10), alu, 0.19, wy, 0, P).rotation.z = Math.PI/2;                          // fuze tip
    add(C(0.018, 0.03, 10), M(0x333333), -0.145, wy, 0, P).rotation.z = Math.PI/2;                 // tail fuze housing
    // printed cradle between warhead and frame + straps round the warhead
    A(rbox(0.1, 0.01, 0.04, 0.003), M(0x2a2a2a, sm()), 0.0, 0.085, 0, P);
    for(const x of [-0.045, 0.05]){ const t = add(new THREE.TorusGeometry(0.0415, 0.003, 4, 18), M(0x1d1d1d), x, wy, 0, P); t.rotation.y = Math.PI/2;
      for(const s of [-1,1]) A(rbox(0.012, 0.05, 0.003, 0.001), M(0x1d1d1d), x, 0.066, 0.02*s, P); }
    // initiation board + wires
    A(rbox(0.03, 0.006, 0.022, 0.002), M(0x2e4a2a, sm()), -0.03, 0.093, 0.0, P);
    A(tube([V(-0.03, 0.096, 0.008), V(-0.06, 0.085, 0.03), V(-0.12, 0.06, 0.02), V(-0.145, 0.045, 0.012)], 0.002, 12, 4), mats.red, 0, 0, 0, P);
    A(tube([V(-0.03, 0.096, -0.008), V(-0.06, 0.085, -0.03), V(-0.12, 0.06, -0.02), V(-0.145, 0.045, -0.012)], 0.002, 12, 4), M(0x111111), 0, 0, 0, P);
    // --- carbon frame: bottom plate, X arms, standoffs, top plate ---
    const fy = 0.093;
    A(rbox(0.13, 0.004, 0.056, 0.002), carbon, 0, fy, 0, P);
    for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
      const a = Math.atan2(sz, sx), arm = A(rbox(0.17, 0.006, 0.022, 0.002), carbon, 0, 0, 0, P);
      arm.position.set(sx*mo*0.52, fy + 0.002, sz*mo*0.52); arm.rotation.y = -a;
      // motor: mount, stator base, bell, shaft nut
      const mx = sx*mo, mz = sz*mo;
      add(C(0.017, 0.006, 14), carbon, mx, fy + 0.002, mz, P);
      add(C(0.0155, 0.006, 14), M(0x2c2c2c), mx, fy + 0.008, mz, P);
      add(C(0.016, 0.017, 14), M(0x9a2a24, sm({roughness:0.4})), mx, fy + 0.0195, mz, P);
      add(C(0.012, 0.003, 12), M(0x1a1a1a), mx, fy + 0.0295, mz, P);
      add(C(0.004, 0.008, 8), alu, mx, fy + 0.034, mz, P);
      // prop: hub + two pitched blades (blades of the rear-right prop lie along the boot)
      add(C(0.008, 0.008, 10), M(0x202020), mx, fy + 0.035, mz, P);
      const pa = (sx < 0 && sz > 0) ? yaw : (sx*sz > 0 ? 0.7 : 2.2);
      for(const k of [0, 1]){ const bl = A(rbox(0.082, 0.003, 0.017, 0.0012), M(0x2c3a46, sm({roughness:0.45})), 0, 0, 0, P);
        const d = V(Math.cos(pa + k*Math.PI), 0, -Math.sin(pa + k*Math.PI));
        bl.position.set(mx + d.x*0.045, fy + 0.035, mz + d.z*0.045);
        bl.rotation.set(0, pa + k*Math.PI, 0); bl.rotateX(0.22); }
      // ESC wires along the arm
      A(rbox(0.09, 0.004, 0.006, 0.001), M(0x161616), 0, 0, 0, P).position.set(sx*mo*0.55, fy + 0.0065, sz*mo*0.55);
      P.children[P.children.length-1].rotation.y = -a;
      // standoffs
      add(C(0.003, 0.034, 6), alu, sx*0.05, fy + 0.019, sz*0.02, P);
    }
    A(rbox(0.11, 0.003, 0.048, 0.0015), carbon, 0, fy + 0.037, 0, P);                               // top plate
    A(rbox(0.036, 0.012, 0.036, 0.003), M(0x2b3b2a, sm()), -0.005, fy + 0.012, 0, P);                // FC/ESC stack
    // camera between TPU side plates, tilted up
    for(const s of [-1,1]) A(rbox(0.034, 0.03, 0.004, 0.003), M(0x7c2a24, sm()), 0.06, fy + 0.02, 0.014*s, P);
    const cam = new THREE.Group(); P.add(cam); cam.position.set(0.062, fy + 0.02, 0); cam.rotation.z = 0.4;
    A(rbox(0.02, 0.019, 0.022, 0.004), M(0x1a1a1a), 0, 0, 0, cam);
    add(C(0.008, 0.014, 12), M(0x222222), 0.016, 0, 0, cam).rotation.z = Math.PI/2;
    add(C(0.006, 0.002, 12), M(0x3c5f78, {roughness:0.1}), 0.0235, 0, 0, cam).rotation.z = Math.PI/2;
    // battery on top, strapped, with lead
    A(rbox(0.085, 0.036, 0.042, 0.006), M(0x202325, sm()), -0.005, fy + 0.057, 0, P);
    A(rbox(0.087, 0.012, 0.044, 0.003), M(0x8c9094, sm()), -0.005, fy + 0.06, 0, P);                 // label band
    for(const x of [-0.03, 0.022]) A(rbox(0.016, 0.042, 0.048, 0.003), M(0x8a2020, sm()), x, fy + 0.056, 0, P); // straps
    A(tube([V(-0.048, fy + 0.06, 0.01), V(-0.064, fy + 0.05, 0.012), V(-0.06, fy + 0.035, 0.005)], 0.0035, 10, 5), M(0x111111), 0, 0, 0, P);
    A(rbox(0.012, 0.008, 0.016, 0.002), M(0xc8b228), -0.06, fy + 0.04, 0.0, P);                       // XT60
    // VTX antenna (rear, angled up) and receiver T-antenna
    const vb = V(-0.055, fy + 0.04, -0.012);
    rod(P, vb, V(-0.1, fy + 0.09, -0.012), 0.003, M(0x222222), 6);
    add(new THREE.SphereGeometry(0.012, 10, 8).scale(1, 0.6, 1), M(0x333333), -0.1, fy + 0.093, -0.012, P);
    rod(P, V(-0.05, fy + 0.04, 0.015), V(-0.075, fy + 0.07, 0.02), 0.0015, M(0x111111), 5);
    rod(P, V(-0.075, fy + 0.07, -0.005), V(-0.075, fy + 0.07, 0.045), 0.0015, M(0x111111), 5);
    // team-colour tape round the warhead
    add(C(0.0408, 0.012, 18), mats.team, 0.035, wy, 0, P).rotation.z = Math.PI/2;
  }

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
  // ASSAULT PACK (video receiver / spare batteries) + directional antenna on a short pole
  // built after BULK, against the bulked back of the plate carrier (chest frame)
  // =====================================================================
  {
    const bk = (x, y, z) => V(x*chestK[0], y, z*chestK[1]*shoulderK(y));
    const bx = -0.2, pd = 0.12, px = bx - pd/2;                     // pack front face sits on the carrier back
    A(rbox(pd, 0.32, 0.27, 0.025), coy, px, 0.07, 0, CH);
    A(rbox(0.04, 0.16, 0.21, 0.015), coyD, px - pd/2 - 0.012, 0.02, 0, CH);                       // front pocket
    A(rbox(0.006, 0.005, 0.18, 0.002), blk, px - pd/2 - 0.033, 0.09, 0, CH);                      // pocket zip
    A(rbox(pd + 0.01, 0.04, 0.275, 0.012), coyD, px, 0.225, 0, CH);                                // top lid
    for(const y of [-0.04, 0.02]) A(rbox(pd*0.8, 0.01, 0.28, 0.003), web, px, y, 0, CH);         // side compression straps
    for(let i=0;i<3;i++) A(rbox(0.004, 0.018, 0.2, 0.002), web, px - pd/2 - 0.033, -0.04 + i*0.03, 0, CH); // MOLLE
    for(const s of [-1,1]) A(rbox(0.07, 0.12, 0.03, 0.01), coyD, px + 0.005, 0.0, 0.15*s, CH);   // side pockets
    A(new THREE.TorusGeometry(0.024, 0.005, 6, 12, Math.PI), web, px, 0.245, 0, CH).rotation.y = Math.PI/2; // grab handle
    // shoulder straps over the shoulders onto the carrier straps
    for(const s of [-1,1]){
      const pts = [bk(-0.16, 0.2, 0.085*s), bk(-0.12, 0.262, 0.1*s), bk(0.0, 0.312, 0.108*s), bk(0.12, 0.25, 0.1*s), bk(0.155, 0.17, 0.095*s)];
      strapPath(CH, pts, 0.04, 0.008, coyD, V(0, 0.12, 0));
      A(rbox(0.02, 0.03, 0.04, 0.004), blk, pts[4].x + 0.004, pts[4].y, pts[4].z, CH).rotation.z = -0.5;
    }
    // video receiver box on the lid with the goggle cable plugged in
    A(rbox(0.07, 0.03, 0.09, 0.006), plast, px + 0.01, 0.26, 0.04, CH);
    for(const z of [0.015, 0.065]){ add(C(0.006, 0.02, 8), alu, px + 0.01, 0.285, z, CH); rod(CH, V(px + 0.01, 0.29, z), V(px - 0.01, 0.37, z + 0.01), 0.004, plast, 6); }
    // pole clamped to the left side of the pack, patch antenna on top facing forward
    const pz = -0.155, pole0 = V(px, -0.04, pz), pole1 = V(px, 0.62, pz);
    rod(CH, pole0, pole1, 0.011, M(0x2d2f2c, sm()), 10);
    for(const y of [0.03, 0.17]){ A(rbox(0.04, 0.03, 0.03, 0.006), blk, px, y, pz + 0.005, CH);
      A(rbox(0.012, 0.022, 0.03, 0.003), blk, px, y, pz + 0.025, CH); }
    add(C(0.014, 0.012, 10), blk, px, 0.625, pz, CH);
    const pg = new THREE.Group(); CH.add(pg); pg.position.set(px, 0.7, pz); pg.rotation.z = -0.05;
    A(rbox(0.03, 0.05, 0.03, 0.006), blk, -0.004, -0.06, 0, pg);                                    // tilt bracket
    A(rbox(0.032, 0.15, 0.15, 0.01), M(0xd0d0c8, sm()), 0.022, 0.02, 0, pg);                        // radome
    A(rbox(0.006, 0.13, 0.13, 0.003), M(0xb8b8b0, sm()), 0.04, 0.02, 0, pg);
    A(rbox(0.01, 0.152, 0.152, 0.003), M(0x55585a, sm()), 0.003, 0.02, 0, pg);                     // backplate
    add(C(0.007, 0.02, 8), copper, -0.01, -0.03, 0.03, pg).rotation.z = Math.PI/2;                   // SMA connector
    A(tube([V(px - 0.012, 0.67, pz + 0.03), V(px - 0.03, 0.55, pz + 0.04), V(px - 0.06, 0.4, pz + 0.05), V(px - 0.065, 0.29, pz + 0.07)], 0.004, 16, 5), M(0x151515), 0, 0, 0, CH);
    // team-colour band on the pack flap
    A(rbox(0.006, 0.03, 0.2, 0.002), mats.team, px - pd/2 - 0.033, 0.15, 0, CH);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
