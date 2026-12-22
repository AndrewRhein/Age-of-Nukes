// Finnish mortar crewman — the shared jointed infantry base (chain of THREE.Group bones, origin of each group on
// the real joint centre), kneeling beside an emplaced 81 mm mortar with a bomb in both hands, its tail in the
// muzzle. Axes: +X front (he faces the tube), +Y up, +Z his right (the mortar fires that way).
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
// emplaced mortar (root coordinates): ball socket on the baseplate, elevation, tube length
const MX = 0.66, MY = 0.075, MZ = -0.50, MEL = 55*D, MLEN = 1.15;
const GRIP = 0.215;                                          // where the hands hold the bomb, measured up from its tail
const TAILIN = 0.07;                                         // tail fins already inside the muzzle
const KNEEY = 0.098;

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
  // body attitude: KNEELING on the right knee, turned a little to his right and leaning in over the tube
  J.hips.rotation.set(0, -8*D, -6*D, 'YXZ');
  J.spine.rotation.set(0, -5*D, -6*D);
  J.chest.rotation.set(0, -8*D, -4*D);
  J.neck.rotation.set(0, -8*D, 2*D);
  J.head.rotation.set(0, -16*D, -4*D);
  J.l_clavicle.rotation.set(0, -14*D, 4*D);
  J.r_clavicle.rotation.set(0, 12*D, 4*D);
  // right shin on the ground behind him, toes tucked under; hips drop until the knee pad rests on the ground
  { const kp = V(0,0,0);
    for(let y = 0.66; y > 0.45; y -= 0.002){ J.hips.position.y = y; root.updateMatrixWorld(true);
      ik2(J.r_thigh, J.r_shin, V(-0.35, 0.192, 0.17), V(1, 0, 0.12), LTH, LSH, -1);
      J.r_shin.getWorldPosition(kp); if(kp.y <= KNEEY) break; } }
  setWQ(J.r_foot, qEuler(0, -6*D, -65*D, 'YXZ')); J.r_toes.rotation.z = 65*D;
  // left foot flat on the ground in front, knee up and turned out clear of the tube
  ik2(J.l_thigh, J.l_shin, V(0.22, 0.095, -0.20), V(1, 0, -0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 14*D, 0));
  root.updateMatrixWorld(true);
  // fingers wrapped round the 81 mm body of the bomb, thumbs lying along it
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index:[34, 46], middle:[36, 50], ring:[36, 50], pinky:[34, 46]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*30*D, 0, 48*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*28*D, 0, 0);
  }
  // bomb frame: x along its axis (tail at 0, nose up), y and z across it. The bomb lies on the bore axis.
  const u = V(0, Math.sin(MEL), Math.cos(MEL)), w = V(0, -Math.cos(MEL), Math.sin(MEL));
  const tail = V(MX, MY, MZ).addScaledVector(u, MLEN - TAILIN);
  const BW = new THREE.Matrix4().makeBasis(u, V(-1,0,0), w).setPosition(tail);
  // hand frame in bomb coordinates: thumb side up the axis, palm on the bomb, fingers reaching round the far side
  const handOnBomb = (s, ax) => new THREE.Matrix4().makeTranslation(ax, 0.060, s*0.060);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  const RH = handOnBomb(1, GRIP - 0.045), LH = handOnBomb(-1, GRIP + 0.045);
  BW.clone().multiply(RH).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -1, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const bomb = joint('bomb', 'r_hand', 0, 0, 0);
  RH.clone().invert().decompose(bomb.position, bomb.quaternion, sc);
  root.updateMatrixWorld(true);
  bomb.matrixWorld.clone().multiply(LH).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -1, -0.75), LUA, LFA, 1);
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
  id:'fi-mortar', name:'Finnish Mortar Crewman', nation:'Finland',
  role:'81 mm mortar crewman',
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
  // summer forest camouflage: mid green with light green, dark green and earth-brown patches (own pattern)
  const PAT = [['#7d8a52', 22, 13], ['#2f4027', 30, 12], ['#4a3b28', 16, 9], ['#20261a', 12, 5]];
  const uni = marpat(17, '#566738', PAT, '#4d5d34');
  const cover = marpat(23, '#566738', PAT, '#4d5d34');
  const coy = paint(0x4a5136, sm()), coyD = paint(0x3b412c, sm()), web = paint(0x5c6244, sm());
  const tanM = paint(0x666c4c, sm()), od = paint(0x3f452f, sm());
  const skin = paint(0xd6a585, sm({roughness:0.78})), skinD = paint(0xb27f66, sm()), brow = M(0x8f6d42, sm());
  const glove = paint(0x4b4a3a, sm()), gloveD = paint(0x2f2f27, sm());
  const bootM = paint(0x2d2a26, sm()), bootD = paint(0x201e1b, sm()), sole = M(0x171615, sm()), lace = M(0x3f3b34, sm());
  const eyeM = M(0x2b3238, sm()), mort = paint(0x47503a, sm()), mortD = paint(0x353c2c, sm());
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
  const radio = onEll(A(rbox(0.055, 0.12, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -142, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  add(C(0.009, 0.018, 10), blk, 0.004, 0.106, 0.016, rg); add(C(0.007, 0.016, 10), blk, 0.004, 0.106, -0.012, rg);
  add(C(0.007, 0.02, 8), blk, 0.004, 0.11, 0.0, rg);
  rod(rg, V(0.004, 0.118, 0), V(-0.03, 0.36, 0.02), 0.0028, blk, 6, 0.0018);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.03, 0.36, 0.02, rg);
  // PTT cable from radio to left shoulder strap and the PTT button
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.29, -0.115), V(0.1, 0.25, -0.11), V(0.14, 0.17, -0.1)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // tourniquet on right shoulder strap front
  A(rbox(0.02, 0.07, 0.03, 0.006), blk, 0.135, 0.18, 0.118, CH).rotation.z = -0.55;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.057,0.045],[0.052,0.07],[0.042,0.09],[0.026,0.102],[0,0.108]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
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
  // eyes: white, iris, upper lid
  for(const s of [-1,1]){ A(ell(0.008, 0.008, 0.014, 10, 8), M(0xe9e4da, sm()), 0.0925, 0.081, 0.034*s, HD);
    A(ell(0.004, 0.0065, 0.0065, 10, 8), eyeM, 0.0985, 0.081, 0.033*s, HD);
    A(ell(0.009, 0.005, 0.017, 10, 8), skin, 0.0935, 0.09, 0.034*s, HD); }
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
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a3c), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // hearing protectors (mortar crew): cup, cushion, outer cap and spring arm up to the helmet rim
  for(const s of [-1,1]){
    add(C(0.036, 0.03, 18), od, -0.004, 0.066, 0.104*s, HD).rotation.x = Math.PI/2;
    add(C(0.033, 0.014, 18), rub, -0.004, 0.066, 0.086*s, HD).rotation.x = Math.PI/2;
    add(cyl(s > 0 ? 0.024 : 0.034, s > 0 ? 0.034 : 0.024, 0.01, 18), coyD, -0.004, 0.066, 0.123*s, HD).rotation.x = Math.PI/2;
    rod(HD, V(-0.004, 0.066, 0.122*s), V(0.0, 0.135, 0.128*s), 0.0035, metal, 6);
    A(rbox(0.026, 0.022, 0.012, 0.003), blk, 0.0, 0.137, 0.123*s, HD);
  }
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
  // MORTAR BOMB (81 mm HE), held in both hands. bomb coords: x along the axis, tail at 0
  // =====================================================================
  const BB = J.bomb;
  const ax = (geo, mat, x) => { const m = add(geo, mat, x, 0, 0, BB); m.rotation.z = -Math.PI/2; return m; };   // lathe/cylinder along +x
  const bombMeshes = (P, B, body) => {                                                   // shared with the rounds in the case
    P(lathe([[0,0.095],[0.016,0.098],[0.024,0.12],[0.0355,0.17],[0.0395,0.20],[0.0395,0.275],[0.036,0.315],[0.027,0.36],[0.0185,0.385],[0,0.386]], 20), body, 0, B);
    P(C(0.0402, 0.007, 20), metal, 0.232, B);                                            // driving band
    P(C(0.0402, 0.007, 20), metal, 0.244, B);
    P(lathe([[0,0.384],[0.0185,0.385],[0.0175,0.405],[0.011,0.425],[0.006,0.432],[0,0.433]], 14), mats.brass, 0, B);   // fuze
    P(C(0.0125, 0.1, 12), metal, 0.05, B);                                               // tail boom
    P(C(0.017, 0.012, 12), metal, 0.006, B);
  };
  const place = (geo, mat, x, B) => { const m = add(geo, mat, x, 0, 0, B); m.rotation.z = -Math.PI/2; return m; };
  bombMeshes(place, BB, mort);
  for(let i=0;i<8;i++){ const g = new THREE.BoxGeometry(0.05, 0.024, 0.003); g.translate(0.03, 0.026, 0); g.rotateX(i*Math.PI/4); add(g, metal, 0, 0, 0, BB); } // fins
  for(let i=0;i<3;i++){ const c = add(new THREE.TorusGeometry(0.019, 0.0065, 6, 16, Math.PI*1.7), paint(0xd9cfae, sm()), 0.066 + i*0.0135, 0, 0, BB); c.rotation.y = Math.PI/2; } // charge rings
  ax(C(0.0372, 0.008, 20), M(0xd2b23c, sm()), 0.309);                                    // yellow HE band

  // =====================================================================
  // 81 mm MORTAR on the ground (root coordinates; it is ground gear, not part of the skeleton)
  // =====================================================================
  const u = V(0, Math.sin(MEL), Math.cos(MEL)), up = V(0, Math.cos(MEL), -Math.sin(MEL)), base = V(MX, MY, MZ);
  const at = (d, x=0, h=0) => base.clone().addScaledVector(u, d).add(V(x, 0, 0)).addScaledVector(up, h);
  const seg = (d0, d1, r, mat, n=20, r2) => rod(root, at(d0), at(d1), r, mat, n, r2);
  // baseplate: round ribbed dish with spades, handles and ball socket
  const bp = new THREE.Group(); root.add(bp); bp.position.set(MX, 0, MZ);
  A(lathe([[0,0.012],[0.205,0.0],[0.222,0.004],[0.222,0.02],[0.205,0.026],[0.09,0.044],[0.06,0.05],[0,0.05]], 28), mort, 0, 0, 0, bp);
  for(let i=0;i<8;i++){ const g = new THREE.Group(); bp.add(g); g.rotation.y = i*Math.PI/4 + Math.PI/8;
    const rb = A(rbox(0.13, 0.022, 0.01, 0.003), mortD, 0.13, 0.038, 0, g); rb.rotation.z = -0.13;
    add(C(0.007, 0.008, 8), metal, 0.202, 0.029, 0, g); }
  A(new THREE.TorusGeometry(0.214, 0.007, 6, 36), mortD, 0, 0.021, 0, bp).rotation.x = Math.PI/2;
  for(const a of [0.25, Math.PI - 0.25]){ const g = new THREE.Group(); bp.add(g); g.rotation.y = a; A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), metal, 0.186, 0.024, 0, g).rotation.y = Math.PI/2; }
  add(C(0.056, 0.032, 18, 0.046), mortD, 0, 0.058, 0, bp);                                // socket housing
  for(let i=0;i<4;i++) add(C(0.006, 0.01, 6), metal, 0.046*Math.cos(i*Math.PI/2 + 0.785), 0.07, 0.046*Math.sin(i*Math.PI/2 + 0.785), bp);
  add(new THREE.SphereGeometry(0.032, 16, 12), metal, MX, MY, MZ);                       // breech ball
  // tube: breech piece, cooling-finned lower half, plain upper half, muzzle ring (open bore)
  seg(0.01, 0.05, 0.03, gunD, 18, 0.05); seg(0.045, 0.13, 0.054, gun);
  for(let i=0;i<3;i++) seg(0.055 + i*0.024, 0.063 + i*0.024, 0.057, gunD);
  seg(0.12, 0.62, 0.0475, mort, 24);
  for(let i=0;i<14;i++) seg(0.15 + i*0.024, 0.158 + i*0.024, 0.053, mortD, 20);
  { const bore = new THREE.Mesh(new THREE.LatheGeometry([[0.0415,0.6],[0.0475,0.6],[0.0475,MLEN-0.03],[0.053,MLEN-0.026],[0.053,MLEN],[0.0415,MLEN],[0.0415,0.6]].map(p => new THREE.Vector2(p[0], p[1])), 24), mort);
    const m = add(bore.geometry, mort, base.x, base.y, base.z); m.quaternion.setFromUnitVectors(V(0,1,0), u); }
  seg(0.6, 0.61, 0.042, gunD);                                                          // dark floor inside the bore
  for(const d of [0.93, 1.02]) seg(d, d + 0.006, 0.0485, M(0xd8d6cc, sm()));               // white aiming bands
  seg(0.965, 0.99, 0.049, team);                                                         // team-colour band
  strap(root, at(0.86, 0, 0.0475), at(1.10, 0, 0.0475), 0.004, 0.002, M(0xd8d6cc, sm()), up);  // sighting line
  // bipod collar (clamp, hinge bolts), buffer cylinders, traversing yoke
  const CD = 0.70;
  seg(CD - 0.035, CD + 0.035, 0.058, mortD); for(const e of [-0.03, 0.03]) seg(CD + e - 0.004, CD + e + 0.004, 0.0615, gun);
  for(const s of [-1,1]){ const c = at(CD, 0.064*s, 0); const b = A(rbox(0.024, 0.05, 0.03, 0.004), mortD, c.x, c.y, c.z); b.rotation.x = Math.PI/2 - MEL;
    rod(root, at(CD, 0.07*s, -0.03), at(CD, 0.07*s, 0.032), 0.006, metal, 8); }
  for(const s of [-1,1]){ rod(root, at(CD - 0.13, 0.03*s, -0.072), at(CD + 0.03, 0.03*s, -0.072), 0.014, gun, 12); rod(root, at(CD + 0.03, 0.03*s, -0.072), at(CD + 0.06, 0.03*s, -0.072), 0.009, metal, 10); }
  { const c = at(CD, 0, -0.064), b = A(rbox(0.09, 0.03, 0.05, 0.005), mortD, c.x, c.y, c.z); b.rotation.x = Math.PI/2 - MEL; }
  const yk = at(CD - 0.03, 0, -0.105);                                                  // yoke centre under the tube
  { const b = A(rbox(0.13, 0.034, 0.036, 0.006), mort, yk.x, yk.y, yk.z); b.rotation.x = Math.PI/2 - MEL;
    rod(root, at(CD - 0.02, 0, -0.06), yk, 0.016, mortD, 10); }
  rod(root, yk.clone().add(V(-0.13, 0, 0)), yk.clone().add(V(0.12, 0, 0)), 0.0085, metal, 10);   // traversing screw
  const wheel = (c, axis, r) => { const g = new THREE.Group(); root.add(g); g.position.copy(c); g.quaternion.setFromUnitVectors(V(0,1,0), axis);
    A(new THREE.TorusGeometry(r, 0.005, 6, 20), gunD, 0, 0, 0, g).rotation.x = Math.PI/2; add(C(0.01, 0.02, 10), gun, 0, 0, 0, g);
    for(let i=0;i<3;i++){ const k = A(rbox(r*2, 0.005, 0.007, 0.0015), gunD, 0, 0, 0, g); k.rotation.y = i*Math.PI/3; }
    rod(g, V(r, 0, 0), V(r, 0.032, 0), 0.005, blk, 8); };
  wheel(yk.clone().add(V(0.125, 0, 0)), V(1,0,0), 0.036);
  // elevating column from the yoke down to the leg pivot, with crank
  const pv = V(MX, 0.36, 0.13);
  rod(root, yk, yk.clone().lerp(pv, 0.5), 0.011, metal, 12); rod(root, yk.clone().lerp(pv, 0.4), pv, 0.019, mort, 14);
  { const g0 = yk.clone().lerp(pv, 0.42); rod(root, g0, g0.clone().lerp(pv, 0.12), 0.023, gunD, 14); }
  A(rbox(0.075, 0.05, 0.045, 0.008), mortD, pv.x, pv.y, pv.z);
  rod(root, pv, pv.clone().add(V(0, 0.01, 0.06)), 0.008, metal, 8); wheel(pv.clone().add(V(0, 0.01, 0.06)), V(0,0.16,1).normalize(), 0.032);
  // two legs: upper tube, clamp, lower tube, foot disc with spike, joined by a spreader chain
  const mids = [];
  for(const s of [-1,1]){
    const a = pv.clone().add(V(0.026*s, -0.008, 0)), f = V(MX + 0.25*s, 0.014, 0.27), m = a.clone().lerp(f, 0.52); mids.push(m);
    rod(root, a, m, 0.0155, mort, 12); rod(root, m, f, 0.0115, mortD, 12);
    rod(root, a.clone().lerp(f, 0.47), a.clone().lerp(f, 0.55), 0.02, gun, 12);
    rod(root, m.clone().add(V(0, 0, 0.012)), m.clone().add(V(0, 0, 0.042)), 0.005, metal, 8);
    add(C(0.036, 0.008, 16), mortD, f.x, 0.0065, f.z); add(C(0.014, 0.024, 10, 0.012), gun, f.x, 0.02, f.z);
    add(C(0.021, 0.026, 12), gun, a.x, a.y, a.z).rotation.x = Math.PI/2;
  }
  for(let i=0;i<13;i++){ const t = (i + 0.5)/13, p0 = mids[0].clone().lerp(mids[1], t); p0.y -= 0.05*4*t*(1-t);
    const l = add(new THREE.TorusGeometry(0.0095, 0.0024, 5, 10), metal, p0.x, p0.y, p0.z); l.scale.set(1.35, 1, 1); l.rotation.x = i % 2 ? Math.PI/2 : 0; }
  // cross-levelling stay from the right leg to the yoke
  rod(root, yk.clone().add(V(-0.055, -0.01, 0)), pv.clone().lerp(V(MX - 0.25, 0.014, 0.27), 0.3), 0.007, metal, 8);
  // sight unit on the yoke, gunner's side
  { const g = new THREE.Group(); root.add(g); g.position.copy(yk).add(V(0.055, 0.0, 0.0));
    A(rbox(0.06, 0.018, 0.024, 0.003), gun, 0.03, 0.02, 0.012, g);
    rod(g, V(0.055, 0.015, 0.012), V(0.055, 0.10, 0.012), 0.009, gun, 10);
    A(rbox(0.05, 0.055, 0.05, 0.006), gunD, 0.055, 0.125, 0.012, g);
    add(C(0.03, 0.014, 18), gun, 0.055, 0.158, 0.012, g); add(C(0.031, 0.004, 18), M(0xd8d6cc, sm()), 0.055, 0.153, 0.012, g);
    A(rbox(0.032, 0.05, 0.034, 0.005), gunD, 0.055, 0.187, 0.012, g);
    rod(g, V(0.055, 0.2, -0.045), V(0.055, 0.2, 0.065), 0.0145, gun, 14);
    rod(g, V(0.055, 0.2, -0.06), V(0.055, 0.2, -0.045), 0.018, rub, 14); rod(g, V(0.055, 0.2, 0.065), V(0.055, 0.2, 0.069), 0.0125, glassM, 14);
    rod(g, V(0.08, 0.125, 0.012), V(0.102, 0.125, 0.012), 0.013, gun, 12); rod(g, V(0.055, 0.13, 0.036), V(0.055, 0.13, 0.054), 0.011, gun, 12);
    A(rbox(0.036, 0.012, 0.012, 0.003), glassM, 0.055, 0.105, 0.042, g); }

  // =====================================================================
  // OPEN AMMO CASE touching the baseplate: wooden box, hinged lid thrown back, bombs in cradles
  // =====================================================================
  const wood = paint(0x5a6040, sm()), woodD = paint(0x474c33, sm()), raw = paint(0xb39a6b, sm());
  const cs = new THREE.Group(); root.add(cs); cs.position.set(MX - 0.08, 0, MZ - 0.222 - 0.165);      // long axis along x
  const CL = 0.56, CW = 0.34, CHh = 0.17;
  A(rbox(CL, 0.016, CW, 0.003), wood, 0, 0.022, 0, cs);
  for(const x of [-0.2, 0, 0.2]) A(rbox(0.05, 0.016, CW, 0.003), woodD, x, 0.008, 0, cs);            // skids
  for(const s of [-1,1]){ for(const k of [0,1]) A(rbox(CL, 0.074, 0.015, 0.003), wood, 0, 0.056 + k*0.077, s*(CW/2 - 0.0075), cs);
    A(rbox(0.015, 0.151, CW - 0.028, 0.003), wood, s*(CL/2 - 0.0075), 0.095, 0, cs);
    for(const x of [-0.2, 0.2]) A(rbox(0.035, 0.15, 0.01, 0.003), woodD, x, 0.095, s*(CW/2 + 0.003), cs);
    A(new THREE.TorusGeometry(0.036, 0.006, 6, 14, Math.PI), od, s*(CL/2 + 0.001), 0.115, 0, cs).rotation.set(Math.PI, Math.PI/2, 0);
    for(const z of [-0.036, 0.036]) A(rbox(0.012, 0.018, 0.02, 0.003), metal, s*(CL/2 + 0.002), 0.115, z, cs); }
  for(const x of [-0.17, 0.17]) A(rbox(0.02, 0.05, 0.006, 0.002), metal, x, 0.145, CW/2 + 0.004, cs);     // latches
  for(const x of [-0.14, 0.13]) A(rbox(0.024, 0.09, CW - 0.03, 0.003), raw, x, 0.072, 0, cs);        // cradles
  A(rbox(0.18, 0.05, 0.004, 0.001), M(0xd8d6cc, sm()), 0, 0.10, CW/2 + 0.0005, cs);                    // stencil panel
  for(let i=0;i<3;i++) A(rbox(0.14 - i*0.03, 0.006, 0.003, 0.0008), blk, -0.005 - i*0.012, 0.113 - i*0.014, CW/2 + 0.003, cs);
  { const lid = new THREE.Group(); cs.add(lid); lid.position.set(0, 0.172, -CW/2); lid.rotation.x = -0.35;   // lid leaning back on its hinges
    A(rbox(CL, CW, 0.016, 0.003), wood, 0, CW/2, -0.008, lid);
    for(const x of [-0.2, 0.2]){ A(rbox(0.04, CW - 0.02, 0.012, 0.003), woodD, x, CW/2, -0.02, lid); A(rbox(0.05, 0.03, 0.006, 0.002), metal, x, 0.014, 0.003, lid); rod(lid, V(x - 0.025, 0, -0.004), V(x + 0.025, 0, -0.004), 0.008, metal, 8); }
    for(const x of [-0.14, 0.13]) A(rbox(0.022, CW - 0.05, 0.02, 0.003), raw, x, CW/2, 0.008, lid);
    A(rbox(0.12, 0.09, 0.003, 0.001), M(0xe6e2cf, sm()), -0.01, 0.2, 0.0015, lid);
    for(let i=0;i<4;i++) A(rbox(0.09, 0.004, 0.002, 0.0006), blk, -0.01, 0.226 - i*0.017, 0.0035, lid); }
  for(const z of [-0.1, 0, 0.1]) if(z < 0.05){                                             // two bombs left, one slot empty
    const g = new THREE.Group(); cs.add(g); g.position.set(z < -0.05 ? -0.215 : 0.215, 0.125, z); if(z > -0.05) g.rotation.y = Math.PI;
    bombMeshes(place, g, mort);
    for(let i=0;i<4;i++){ const f = new THREE.BoxGeometry(0.05, 0.072, 0.003); f.translate(0.03, 0, 0); f.rotateX(i*Math.PI/4); add(f, metal, 0, 0, 0, g); }
    place(C(0.0372, 0.008, 20), M(0xd2b23c, sm()), 0.309, g); }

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
  // SLUNG ASSAULT RIFLE (7.62 mm, Finnish pattern: tubular butt, long gas tube) lying diagonally on his back
  // =====================================================================
  {
    const G = new THREE.Group(); CH.add(G); G.position.set(-0.221, 0.07, 0.02);
    // rifle coords: x muzzle, y up; its flat side lies against the back plate
    G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0.80, -0.60), V(0, 0.60, 0.80), V(1, 0, 0)));
    A(rbox(0.25, 0.052, 0.034, 0.005), gun, 0.0, 0, 0, G); A(rbox(0.24, 0.018, 0.03, 0.006), gunD, 0.0, 0.032, 0, G);
    extrude([[0.02,-0.02],[0.075,-0.02],[0.09,-0.08],[0.125,-0.145],[0.075,-0.165],[0.04,-0.1]], 0.026, gunD, 0, G, 0.004);
    extrude([[-0.095,-0.02],[-0.05,-0.02],[-0.07,-0.115],[-0.115,-0.11]], 0.028, blk, 0, G, 0.004);
    A(rbox(0.06, 0.005, 0.012, 0.002), gun, -0.02, -0.052, 0, G); A(rbox(0.005, 0.03, 0.01, 0.002), gun, 0.01, -0.04, 0, G);
    A(rbox(0.17, 0.05, 0.042, 0.008), blk, 0.205, 0.004, 0, G); for(let i=0;i<5;i++) A(rbox(0.006, 0.052, 0.045, 0.002), gunD, 0.145 + i*0.03, 0.004, 0, G);
    rod(G, V(0.12, 0.034, 0), V(0.38, 0.034, 0), 0.009, gun, 10); rod(G, V(0.28, 0.004, 0), V(0.50, 0.004, 0), 0.0085, gun, 10);
    A(rbox(0.022, 0.05, 0.018, 0.003), gun, 0.375, 0.02, 0, G); rod(G, V(0.46, 0.004, 0), V(0.51, 0.004, 0), 0.0125, gunD, 10);
    A(rbox(0.012, 0.036, 0.012, 0.002), gunD, 0.43, 0.024, 0, G); A(rbox(0.03, 0.02, 0.022, 0.003), gunD, -0.1, 0.048, 0, G);
    rod(G, V(-0.12, 0.002, 0), V(-0.34, -0.012, 0), 0.0125, gun, 12); A(rbox(0.016, 0.12, 0.032, 0.005), blk, -0.345, -0.03, 0, G);
    // sling: rifle to his left shoulder, over the front, under the right arm and back to the butt
    const sc = V(0, 0.12, 0);
    G.updateMatrix(); const r0 = V(0.30, 0.0, 0.0).applyMatrix4(G.matrix), r1 = V(-0.31, -0.012, 0.0).applyMatrix4(G.matrix);
    const k = v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y));
    strapPath(CH, [r0, k(V(-0.10, 0.285, -0.10)), k(V(0.0, 0.31, -0.108)), k(V(0.12, 0.25, -0.1)), k(V(0.176, 0.17, -0.07)), k(V(0.194, 0.12, -0.01)), k(V(0.186, 0.09, 0.07)), k(V(0.125, 0.08, 0.155)), k(V(0.0, 0.075, 0.186)), k(V(-0.10, 0.065, 0.166)), k(V(-0.165, 0.03, 0.115)), r1], 0.03, 0.004, od, sc);
  }

  // =====================================================================
  // Re-express every mesh with world-aligned local axes (same vertices, same parent bone), so bounding boxes
  // are tight and the viewer seats the crewman and the mortar exactly on the ground.
  // =====================================================================
  {
    root.updateMatrixWorld(true);
    const list = []; root.traverse(o => { if(o.isMesh) list.push(o); });
    const inv = new THREE.Matrix4(), rot = new THREE.Matrix4(), qw = new THREE.Quaternion();
    for(const m of list){
      const g = m.geometry.clone(); m.updateMatrix(); g.applyMatrix4(m.matrix);
      m.parent.getWorldQuaternion(qw); rot.makeRotationFromQuaternion(qw); g.applyMatrix4(rot);
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.scale.set(1,1,1); m.quaternion.copy(qw).invert();
    }
    root.updateMatrixWorld(true);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
