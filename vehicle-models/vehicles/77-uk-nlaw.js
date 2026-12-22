// British NLAW gunner — same jointed base figure as the US Marine (chain of THREE.Group bones on the real joint
// centres), kneeling with an NLAW on his right shoulder, eye at the sight, both hands on the grips.
// Multi-terrain style camo, Virtus-style helmet and plate carrier. Axes: +X front, +Y up, +Z his right.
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
// NLAW layout in launcher coordinates (x along the tube, y up, z his right; origin on the tube axis above the shoulder rest)
const TUBER = 0.074, TREAR = -0.42, TFRONT = 0.596, RGX = 0.06, FGX = 0.34, GRIPY = -0.142;
const SIGHTX = 0.0, SIGHTY = 0.062, SIGHTZ = -0.134;          // rear of the sight's eyepiece (left side of the tube)
// pose parameters (degrees / metres)
const P = {hipY:0.5, hipYaw:-34, hipLean:-4, sp:[0, -4, -6], ch:[0, -8, -4], nk:[0, 14, 2], hd:[-4, 12, -8],
  lcl:[0, -14, 0], rcl:[0, 6, 0], lA:[0.33, 0.042, -0.06], rA:[-0.40, 0.19, 0.13], lFootYaw:-6, rToe:[-0.3, -1, 0.08], toeBend:50,
  lYaw:0, lPitch:2, rPole:[-0.3, -0.4, 1], lPole:[0.1, -0.8, -1.2]};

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
  // ---- KNEELING: right knee and toes on the ground, left foot planted forward, bladed to the right ----
  J.hips.position.set(0, P.hipY, 0);
  J.hips.rotation.set(0, P.hipYaw*D, P.hipLean*D, 'YXZ');
  J.spine.rotation.set(P.sp[0]*D, P.sp[1]*D, P.sp[2]*D);
  J.chest.rotation.set(P.ch[0]*D, P.ch[1]*D, P.ch[2]*D);
  J.neck.rotation.set(P.nk[0]*D, P.nk[1]*D, P.nk[2]*D);
  J.head.rotation.set(P.hd[0]*D, P.hd[1]*D, P.hd[2]*D);
  J.l_clavicle.rotation.set(P.lcl[0]*D, P.lcl[1]*D, P.lcl[2]*D);
  J.r_clavicle.rotation.set(P.rcl[0]*D, P.rcl[1]*D, P.rcl[2]*D);
  root.updateMatrixWorld(true);
  ik2(J.l_thigh, J.l_shin, V(P.lA[0], P.lA[1], P.lA[2]), V(1, 0.3, -0.25), LTH, LSH, -1);   // left knee up and forward
  ik2(J.r_thigh, J.r_shin, V(P.rA[0], P.rA[1], P.rA[2]), V(0.6, -1, 0.15), LTH, LSH, -1);   // right knee down on the ground
  setWQ(J.l_foot, qEuler(0, P.lFootYaw*D, 0));
  { const X = V(P.rToe[0], P.rToe[1], P.rToe[2]).normalize(), Y = V(1, 0.2, 0); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    setWQ(J.r_foot, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y)))); }
  root.updateMatrixWorld(true);
  J.r_toes.rotation.z = P.toeBend*D;                                   // toes bent flat on the ground
  // fingers wrapped round the two grips, right index on the trigger
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [40, 50] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinL = handInRifle(V(RGX + 0.012, GRIPY, 0), V(0.22, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinL = handInRifle(V(FGX, GRIPY + 0.004, 0), V(0.0, 1, 0), -30*D, -1, V(0.006, -0.073, 0.031));
  // launcher: the sight's eyepiece sits just in front of the right eye; tube along +X
  root.updateMatrixWorld(true);
  const E = J.head.localToWorld(V(0.092, 0.078, 0.032));
  const qL = qEuler(0, P.lYaw*D, P.lPitch*D, 'YZX');
  const org = E.clone().sub(V(SIGHTX - 0.04, SIGHTY, SIGHTZ).applyQuaternion(qL));
  const LW = new THREE.Matrix4().compose(org, qL, V(1,1,1));
  const RH = LW.clone().multiply(RHinL), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(P.rPole[0], P.rPole[1], P.rPole[2]), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const launcher = joint('launcher', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinL).invert().decompose(launcher.position, launcher.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = launcher.matrixWorld.clone().multiply(LHinL); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(P.lPole[0], P.lPole[1], P.lPole[2]), LUA, LFA, 1);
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
  id:'uk-nlaw', name:'British NLAW Gunner', nation:'United Kingdom',
  role:'Anti-tank infantry (NLAW)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // multi-terrain style camo of our own: soft overlapping blobs on khaki + thin dark branch strokes
  function mtp(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const blob = (cx, cy, sz) => { const k = 3 + Math.floor(r()*3);
      for(let i=0;i<k;i++){ const ox = cx + (r()-0.5)*sz*1.3, oy = cy + (r()-0.5)*sz*1.6;
        for(const dx of [-n,0,n]) for(const dy of [-n,0,n]){ g.beginPath(); g.ellipse(ox+dx, oy+dy, sz*(0.35+r()*0.4), sz*(0.5+r()*0.6), (r()-0.5)*0.8, 0, Math.PI*2); g.fill(); } } };
    cols.forEach(([c, count, size, kind]) => { g.fillStyle = c; g.strokeStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n;
        if(kind === 'twig'){ g.lineWidth = 1 + r()*1.2; for(const dx of [-n,0,n]) for(const dy of [-n,0,n]){ g.beginPath(); let x = cx+dx, y = cy+dy; g.moveTo(x, y);
            for(let j=0;j<4;j++){ x += (r()-0.5)*size; y += r()*size*0.9; g.lineTo(x, y); } g.stroke(); } }
        else blob(cx, cy, size*(0.7+r()*0.6)); } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const MTPC = [['#59603a', 30, 7], ['#6a563b', 24, 6], ['#9a9070', 14, 5], ['#424729', 22, 5], ['#2f281c', 24, 7, 'twig']];
  const uni = mtp(7, '#7a7353', MTPC, '#6c6649');
  const cover = mtp(13, '#7a7353', MTPC, '#6c6649');
  const coy = cover, coyD = paint(0x5e5a40, sm()), web = paint(0x6f6a4c, sm());
  const tanM = paint(0x8f8562, sm()), od = paint(0x55573c, sm());
  const skin = paint(0x7a5139, sm({roughness:0.78})), skinD = paint(0x5f3d2a, sm()), brow = M(0x1e1813, sm());
  const facePaint = paint(0x4d5232, sm()), facePaintB = paint(0x3b3424, sm());
  const glove = paint(0x5d5a42, sm()), gloveD = paint(0x3f3d2f, sm());
  const bootM = paint(0x5a4533, sm()), bootD = paint(0x45352a, sm()), sole = M(0x2a2622, sm()), lace = M(0x4e4234, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x8f7d5d, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const hessian = [paint(0x7d6a48, sm()), paint(0x5f5a3a, sm()), paint(0x8c7d55, sm()), paint(0x4b4a30, sm()), paint(0x6b5a3c, sm())];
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
  rod(rg, V(0.004, 0.118, 0), V(-0.02, 0.45, 0.02), 0.0028, blk, 6, 0.0018);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.02, 0.45, 0.02, rg);
  // PTT cable from radio to left shoulder strap and the PTT button
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.29, -0.115), V(0.1, 0.25, -0.11), V(0.14, 0.17, -0.1)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // hydration carrier on back + tube over right shoulder to the bite valve
  onEll(A(rbox(0.055, 0.3, 0.2, 0.02), coy, 0, 0, 0, CH), BO[0], BO[1], 180, 0.02, 0.025);
  onEll(A(rbox(0.006, 0.26, 0.004, 0.002), coyD, 0, 0, 0, CH), BO[0], BO[1], 180, 0.02, 0.053);
  for(const y of [-0.05, 0.02, 0.09]) onEll(A(rbox(0.006, 0.02, 0.21, 0.003), web, 0, 0, 0, CH), BO[0], BO[1], 180, y, 0.052);
  A(tube([V(-0.17, 0.16, 0.06), V(-0.13, 0.24, 0.07), V(-0.03, 0.305, 0.075), V(0.08, 0.28, 0.08), V(0.14, 0.2, 0.08), V(0.152, 0.14, 0.075)], 0.0055, 28, 6), od, 0, 0, 0, CH);
  add(C(0.008, 0.03, 8), blk, 0.153, 0.125, 0.075, CH).rotation.z = 0.15;
  A(rbox(0.012, 0.03, 0.018, 0.003), blk, 0.142, 0.19, 0.083, CH).rotation.z = -0.5;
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
  // ARC side rails with bolts
  for(const s of [-1,1]){
    const rp = []; for(let j=0;j<=10;j++){ const ph = s*(48 + j*8.4)*D; rp.push(hpt(ph, thMax(ph) - 0.2, 1.03)); }
    for(let j=0;j<10;j++) strap(HD, rp[j], rp[j+1], 0.018, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const j of [1, 5, 9]){ const ph = s*(48 + j*8.4)*D, p = hpt(ph, thMax(ph) - 0.2, 1.064);
      const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  }
  // NVG shroud and mount (no device fitted)
  const sp = hpt(0, 1.05, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.014, 0.05, 0.075, 0.006), blk, 0, 0, 0, sg);
  for(const z of [-0.026, 0, 0.026]) add(C(0.0035, 0.006, 6), metal, 0.008, 0.016, z, sg).rotation.z = Math.PI/2;
  A(rbox(0.026, 0.032, 0.04, 0.005), gunD, 0.018, -0.006, 0, sg);                   // mount
  // counterweight / battery pouch on the back
  const cp = hpt(Math.PI, 1.3, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp);
  cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.03, 0.055, 0.085, 0.01), coy, 0.012, 0, 0, cg); A(rbox(0.008, 0.02, 0.09, 0.003), coyD, 0.026, 0.02, 0, cg);
  // blank velcro patch on top front
  const vp = hpt(0, 0.55, 1.02), vg = A(rbox(0.006, 0.04, 0.05, 0.003), tanM, vp.x, vp.y, vp.z, HD); vg.quaternion.setFromUnitVectors(V(1,0,0), vp.clone().sub(hc).normalize());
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
  // BRITISH KIT EXTRAS: drop-leg pistol holster, elbow pads, small daysack, hip pouches
  // =====================================================================
  {
    const TH = J.r_thigh;
    const hg = new THREE.Group(); TH.add(hg); onLimb(hg, 1, -8, -0.16, 0.088);
    A(rbox(0.02, 0.05, 0.07, 0.006), web, 0, 0.06, 0, hg);                               // hanger
    A(rbox(0.045, 0.17, 0.06, 0.01), blk, 0.02, -0.03, 0, hg);                          // holster body
    A(rbox(0.05, 0.04, 0.066, 0.008), blk, 0.02, 0.06, 0, hg);                          // hood
    A(rbox(0.012, 0.03, 0.02, 0.004), gunD, 0.048, 0.06, 0, hg);                         // release lever
    A(rbox(0.035, 0.06, 0.03, 0.006), gunD, 0.018, 0.095, -0.012, hg);                   // pistol grip showing
    for(const y of [-0.02, -0.12]){ const b = A(new THREE.CylinderGeometry(0.08, 0.078, 0.022, 16).scale(1, 1, 0.95), web, 0, 0, 0, TH); b.position.y = -0.16 + y; } // leg straps
    for(const y of [-0.02, -0.12]) onLimb(A(rbox(0.01, 0.026, 0.024, 0.003), blk, 0, 0, 0, TH), 1, -8, -0.16 + y, 0.082);
    const LT = J.l_thigh;                                                                 // map/utility pocket on the left thigh
    onLimb(A(rbox(0.016, 0.06, 0.07, 0.006), coyD, 0, 0, 0, LT), -1, 60, -0.09, 0.088);
  }
  for(const s of [-1,1]){                                                                 // elbow pads
    const UA = J[s > 0 ? 'r_upperarm' : 'l_upperarm'];
    onLimb(A(ell(0.016, 0.05, 0.04, 12, 8), blk, 0, 0, 0, UA), s, -90, -0.27, 0.043);
    onLimb(A(rbox(0.01, 0.07, 0.056, 0.006), coyD, 0, 0, 0, UA), s, -90, -0.27, 0.036);
    A(new THREE.CylinderGeometry(0.05, 0.05, 0.016, 14), web, 0, -0.235, 0, UA);
  }
  {                                                                                       // small daysack on the back
    const dg = new THREE.Group(); CH.add(dg); onEll(dg, BO[0], BO[1], 180, 0.02, 0.05);
    A(rbox(0.11, 0.3, 0.26, 0.03), cover, 0.055, 0, 0, dg);
    A(rbox(0.05, 0.14, 0.2, 0.02), cover, 0.13, -0.06, 0, dg);                            // front pocket
    A(rbox(0.054, 0.006, 0.2, 0.002), coyD, 0.13, 0.01, 0, dg);                           // zip
    A(rbox(0.012, 0.02, 0.008, 0.003), blk, 0.158, 0.012, 0.06, dg);                       // zip pull
    A(rbox(0.11, 0.06, 0.27, 0.02), coyD, 0.055, 0.15, 0, dg);                            // lid
    for(const s of [-1,1]){
      A(rbox(0.09, 0.22, 0.03, 0.01), cover, 0.05, -0.02, 0.14*s, dg);                    // side pockets
      A(rbox(0.006, 0.26, 0.024, 0.002), web, 0.113, 0.0, 0.08*s, dg);                    // compression straps
      A(rbox(0.012, 0.02, 0.03, 0.004), blk, 0.118, 0.06, 0.08*s, dg);                    // buckles
      A(rbox(0.03, 0.03, 0.03, 0.004), blk, 0.0, 0.14, 0.11*s, dg);                       // strap anchors
    }
    A(new THREE.TorusGeometry(0.025, 0.006, 6, 12, Math.PI), web, 0.04, 0.18, 0, dg).rotation.y = Math.PI/2;  // grab handle
    for(let k=0;k<3;k++) A(rbox(0.006, 0.02, 0.22, 0.002), web, 0.112, -0.12 + k*0.035, 0, dg);              // MOLLE rows
  }
  // chemlights and a multitool pouch on the left shoulder strap
  for(let k=0;k<2;k++) add(C(0.007, 0.1, 8), M(k ? 0x9fd46a : 0xd8e86a, sm()), 0.138 - k*0.006, 0.2, -0.122 - k*0.014, CH).rotation.z = -0.55;
  A(rbox(0.024, 0.06, 0.04, 0.006), coyD, 0.13, 0.12, -0.13, CH).rotation.z = -0.3;

  // =====================================================================
  // NLAW (parented to the right hand through the 'launcher' joint)
  // =====================================================================
  const L = J.launcher;
  const ax = (m) => { m.rotation.z = Math.PI/2; return m; };
  const odL = paint(0x4f5638, sm()), odD = paint(0x3d4330, sm()), capM = paint(0x3a3c36, sm()), capD = M(0x2a2b28, sm());
  const sandL = paint(0xb7a77a, sm()), yel = M(0xc9b24a, sm());
  // main tube with moulded bands, seam and label panels
  ax(add(C(TUBER, TFRONT - TREAR - 0.14, 24), odL, (TFRONT + TREAR)/2, 0, 0, L));
  for(const x of [-0.27, -0.12, 0.2, 0.4]) ax(add(C(TUBER + 0.004, 0.018, 24), odD, x, 0, 0, L));
  A(rbox(0.86, 0.006, 0.006, 0.002), odD, (TFRONT + TREAR)/2, TUBER - 0.001, 0, L);          // top seam
  for(const s of [-1,1]){ const pn = A(rbox(0.16, 0.05, 0.004, 0.0015), sandL, 0.27, 0.0, (TUBER - 0.004)*s, L);
    for(let i=0;i<3;i++) A(rbox(0.11 - i*0.025, 0.004, 0.003, 0.001), capD, 0.26 - i*0.012, 0.014 - i*0.012, (TUBER - 0.002)*s, L); }
  ax(add(C(TUBER + 0.005, 0.03, 24), team, 0.5, 0, 0, L));                                  // team-colour band near the muzzle
  // end caps: bulged rubber-edged drums, pull loops, yellow ammunition band near the rear
  for(const [x0, dir] of [[TREAR, 1], [TFRONT, -1]]){
    const cap = new THREE.Group(); L.add(cap); cap.position.set(x0, 0, 0); cap.rotation.z = dir > 0 ? -Math.PI/2 : Math.PI/2;
    add(lathe([[0.0004,0],[0.05,0],[0.08,0.008],[0.091,0.025],[0.093,0.05],[0.09,0.07],[0.078,0.078],[0.0004,0.078]], 26), capM, 0, 0, 0, cap);
    add(new THREE.TorusGeometry(0.091, 0.006, 6, 26), capD, 0, 0.04, 0, cap).rotation.x = Math.PI/2;
    add(C(0.05, 0.006, 20), capD, 0, 0.0, 0, cap);
    const loop = add(new THREE.TorusGeometry(0.022, 0.005, 6, 14, Math.PI), capD, 0, -0.004, 0.0, cap); loop.rotation.set(Math.PI/2, 0, 0); loop.rotation.order = 'XZY';
    for(let k=0;k<6;k++){ const a = k*Math.PI/3; A(rbox(0.008, 0.05, 0.012, 0.003), capD, Math.cos(a)*0.093, 0.045, Math.sin(a)*0.093, cap).rotation.y = -a; }
  }
  ax(add(C(TUBER + 0.003, 0.02, 24), yel, TREAR + 0.11, 0, 0, L));
  // sight unit on the left: bracket off the tube, sight body, rubber eyecup at the rear, objective window, flip cover
  A(rbox(0.12, 0.03, 0.06, 0.006), odD, 0.08, 0.042, -0.058, L);                             // mounting bracket
  A(rbox(0.05, 0.05, 0.03, 0.006), odD, 0.08, 0.05, -0.1, L);
  A(rbox(0.19, 0.056, 0.05, 0.01), capM, SIGHTX + 0.1, SIGHTY, SIGHTZ, L);                    // sight body
  A(rbox(0.16, 0.01, 0.054, 0.003), capD, SIGHTX + 0.1, SIGHTY + 0.03, SIGHTZ, L);
  ax(add(cyl(0.022, 0.026, 0.035, 16), rub, SIGHTX + 0.0, SIGHTY, SIGHTZ, L)).rotation.z = Math.PI/2;   // eyecup
  ax(add(C(0.018, 0.002, 14), glassM, SIGHTX - 0.018, SIGHTY, SIGHTZ, L));
  ax(add(C(0.022, 0.02, 14), capD, SIGHTX + 0.2, SIGHTY, SIGHTZ, L));
  ax(add(C(0.019, 0.002, 14), glassM, SIGHTX + 0.211, SIGHTY, SIGHTZ, L));
  A(rbox(0.006, 0.05, 0.05, 0.002), capD, SIGHTX + 0.216, SIGHTY + 0.046, SIGHTZ, L).rotation.z = -0.4;   // flipped-up cover
  add(C(0.006, 0.054, 8), metal, SIGHTX + 0.21, SIGHTY + 0.028, SIGHTZ, L).rotation.x = Math.PI/2;      // cover hinge
  add(C(0.008, 0.012, 10), capD, SIGHTX + 0.1, SIGHTY, SIGHTZ - 0.03, L).rotation.x = Math.PI/2;        // adjuster
  // shoulder rest under the tube (sits on the shoulder)
  A(rbox(0.14, 0.03, 0.07, 0.01), odD, -0.03, -TUBER - 0.008, 0, L);
  A(rbox(0.12, 0.012, 0.078, 0.005), rub, -0.03, -TUBER - 0.026, 0, L);
  // firing grip: housing, pistol grip, trigger + guard, safety and arming levers
  A(rbox(0.12, 0.032, 0.05, 0.008), odD, RGX + 0.01, -TUBER - 0.01, 0, L);
  extrude([[RGX-0.025,-0.084],[RGX+0.035,-0.084],[RGX+0.04,-0.12],[RGX+0.04,-0.2],[RGX-0.012,-0.2],[RGX-0.018,-0.14]], 0.034, capM, 0, L, 0.007);
  for(let i=0;i<4;i++) A(rbox(0.004, 0.012, 0.036, 0.0015), capD, RGX - 0.016, -0.125 - i*0.018, 0, L);
  A(rbox(0.05, 0.006, 0.014, 0.002), odD, RGX + 0.07, -0.13, 0, L);                          // trigger guard
  A(rbox(0.006, 0.05, 0.014, 0.002), odD, RGX + 0.094, -0.107, 0, L);
  A(rbox(0.005, 0.026, 0.008, 0.0015), capD, RGX + 0.066, -0.105, 0, L).rotation.z = 0.2;   // trigger
  A(rbox(0.03, 0.01, 0.012, 0.003), yel, RGX - 0.01, -0.085, 0.028, L);                     // safety
  A(rbox(0.04, 0.014, 0.012, 0.004), capD, RGX + 0.04, -0.084, -0.03, L);                   // arming handle
  // front grip
  A(rbox(0.06, 0.03, 0.044, 0.008), odD, FGX, -TUBER - 0.01, 0, L);
  A(lathe([[0,-0.2],[0.016,-0.199],[0.019,-0.192],[0.0175,-0.16],[0.018,-0.11],[0.018,-0.085],[0,-0.084]], 14), capM, FGX, 0, 0, L);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.018, 0.0018, 4, 14), capD, FGX, -0.115 - i*0.018, 0, L).rotation.x = Math.PI/2;
  // carry sling stowed along the right side, swivels at both ends
  for(const x of [TREAR + 0.1, TFRONT - 0.1]) add(new THREE.TorusGeometry(0.012, 0.003, 6, 12), metal, x, -0.02, TUBER + 0.006, L);
  A(rbox(0.82, 0.03, 0.006, 0.002), od, (TFRONT + TREAR)/2, -0.03, TUBER + 0.009, L);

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

  // ---------- world-aligned mesh frames: bake each mesh's world rotation into its geometry and counter-rotate the
  // mesh inside its bone (it stays parented, so it still moves with the skeleton). Gives tight bounding boxes in
  // this lying pose, so the viewer sits the body itself on the ground rather than inflated boxes of tilted limbs.
  {
    root.updateMatrixWorld(true);
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push(o); });
    const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const Lw = new THREE.Matrix4(), pInv = new THREE.Matrix4(), wp = new THREE.Vector3();
    for(const m of meshes){
      Lw.multiplyMatrices(rootInv, m.matrixWorld); wp.setFromMatrixPosition(Lw); Lw.setPosition(0, 0, 0);
      const g = m.geometry.clone(); g.applyMatrix4(Lw);
      if(Lw.determinant() < 0){
        if(g.index){ const a = g.index.array; for(let i=0;i<a.length;i+=3){ const t=a[i+1]; a[i+1]=a[i+2]; a[i+2]=t; } g.index.needsUpdate = true; }
        else for(const key of Object.keys(g.attributes)){ const at = g.attributes[key], n = at.itemSize, arr = at.array;
          for(let i=0;i<at.count;i+=3) for(let c=0;c<n;c++){ const t = arr[(i+1)*n+c]; arr[(i+1)*n+c] = arr[(i+2)*n+c]; arr[(i+2)*n+c] = t; } at.needsUpdate = true; }
      }
      g.computeBoundingBox(); g.computeBoundingSphere(); m.geometry = g;
      pInv.multiplyMatrices(rootInv, m.parent.matrixWorld).invert();
      new THREE.Matrix4().makeTranslation(wp.x, wp.y, wp.z).premultiply(pInv).decompose(m.position, m.quaternion, m.scale);
    }
    root.updateMatrixWorld(true);
  }
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
