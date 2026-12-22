// US JTAC (joint terminal attack controller) — same jointed body as the marine rifleman, kneeling on the right knee
// behind a tripod-mounted laser designator, radio handset at the left ear, SATCOM/whip antenna pack on the back.
// Axes: +X front, +Y up, +Z her right. The designator is the 'rifle' joint; it stands on the ground, so its parent is the root.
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
const DESY = 0.80;                                           // designator optical axis height
const HIPY = 0.569;                                          // hip height when kneeling

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, -0.02, HIPY, 0);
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
  // body attitude: kneeling on the right knee, torso leaning toward the designator, head up on the target
  J.hips.rotation.set(0, 6*D, -4*D);
  J.spine.rotation.set(0, 6*D, -6*D);
  J.chest.rotation.set(0, 9*D, -5*D);
  J.neck.rotation.set(0, -8*D, 5*D);
  J.head.rotation.set(-3*D, -11*D, 4*D);
  J.l_clavicle.rotation.set(0, 8*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  // left foot planted in front; right knee, toes and boot sole edge on the ground
  ik2(J.l_thigh, J.l_shin, V(0.345, 0.095, -0.165), V(0.3, 1, -0.22), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.445, 0.192, 0.15), V(0.45, -1, 0.12), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0));
  root.updateMatrixWorld(true);
  setWQ(J.r_foot, qEuler(0, -4*D, -60*D, 'YZX')); root.updateMatrixWorld(true);
  setWQ(J.r_toes, qEuler(0, -4*D, 0)); root.updateMatrixWorld(true);
  // fingers: right index on the fire button of the grip, everything else wrapped
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [52, 40] : [72, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // hand pose expressed in the held item's frame (x forward, y up, z right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // designator on its tripod: fixed in the world, optical axis DESY above the ground
  const rifle = joint('rifle', null, 0.80, DESY, 0.045); rifle.rotation.set(0, -3*D, 0);
  root.updateMatrixWorld(true);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  const RHinR = handInRifle(V(-0.185, -0.045, 0.085), V(-0.22, 0.97, 0), -8*D, 1, V(-0.004, -0.072, -0.031));
  rifle.matrixWorld.clone().multiply(RHinR).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -0.7, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const HSET = V(0.05, 0.016, -0.132);
  // handset: expressed in the head's frame, earpiece on the left ear, mouthpiece beside the mouth
  const LHinH = handInRifle(HSET, V(-0.74, 0.67, 0), -50*D, -1, V(0.006, -0.073, 0.031));
  J.head.matrixWorld.clone().multiply(LHinH).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.1, -1.0, -1.0), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  const hs = joint('handset', 'l_hand', 0, 0, 0);
  LHinH.clone().invert().decompose(hs.position, hs.quaternion, sc);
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
  id:'us-jtac', name:'US JTAC', nation:'United States',
  role:'Forward air controller: laser designator, radio handset, SATCOM pack',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // blotch-and-twig woodland/desert blend drawn on a canvas
  function blotch(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size, len]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, q = size*(0.6+r()*0.8), a = (r()-0.5)*0.7, pts = [];
        for(let i=0;i<11;i++){ const t = i/11*Math.PI*2, w = q*(0.6+r()*0.65); const x = Math.cos(t)*w*len, y = Math.sin(t)*w; pts.push([x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath();
          for(let i=0;i<11;i++){ const p = pts[i], q2 = pts[(i+1)%11], mx = (p[0]+q2[0])/2, my = (p[1]+q2[1])/2; if(!i) g.moveTo(cx+ox+mx, cy+oy+my); else g.quadraticCurveTo(cx+ox+p[0], cy+oy+p[1], cx+ox+mx, cy+oy+my); }
          g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const mix = [['#7d7c55', 16, 20, 1.9], ['#5d6440', 15, 15, 1.7], ['#b5a67f', 13, 11, 2.0], ['#5b4631', 17, 6, 2.6], ['#3c3526', 14, 3, 3.2], ['#cabd98', 12, 3, 3.0]];
  const uni = blotch(4, '#978c68', mix, '#85805a'), cover = uni;
  const coy = paint(0x5f6246, sm()), coyD = paint(0x4b4e38, sm()), web = paint(0x77765a, sm());    // ranger-green armour
  const tanM = paint(0xa38d66, sm()), od = paint(0x8b7550, sm()), pack = paint(0x84704d, sm()), packD = paint(0x6a583c, sm());
  const skin = paint(0x7d5139, sm({roughness:0.75})), skinD = paint(0x5f3a28, sm()), skinN = paint(0x6b432e, sm({roughness:0.75})), brow = M(0x1b1512, sm()), hair = paint(0x211915, sm()), lips = paint(0x7a3f35, sm());
  const glove = paint(0x8f7a57, sm()), gloveD = paint(0x54493a, sm());
  const bootM = paint(0x8f7756, sm()), bootD = paint(0x6f5b41, sm()), sole = M(0x2f2a25, sm()), lace = M(0x6a5d48, sm());
  const blk = M(0x2b2c2d, sm({roughness:0.6})), gun = M(0x333537, sm({roughness:0.5})), gunD = M(0x202223, sm({roughness:0.6}));
  const fde = paint(0x9a8460, sm()), rub = M(0x1f1f1f, sm()), metal = M(0x6b6e70, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), ruby = M(0x7d2620, sm({roughness:0.15}));
  const helmM = paint(0xa08c67, sm()), radioM = paint(0x5c6048, sm()), scr = M(0x2f5a4a, sm({roughness:0.2})), scrL = M(0x9fc47a, sm({roughness:0.2}));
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

  // belt with pouches (left hip) 
  A(lathe([[0.166,0.052],[0.175,0.056],[0.175,0.09],[0.166,0.094]], 24).scale(0.7, 1, 1), coyD, -0.004, 0, 0, H);
  for(const a of [-60, -95, -128]){ onEll(A(rbox(0.04, 0.075, 0.055, 0.008), coy, 0, 0, 0, H), 0.122, 0.175, a, 0.055, 0.018);
    onEll(A(rbox(0.044, 0.022, 0.058, 0.005), coyD, 0, 0, 0, H), 0.122, 0.175, a, 0.088, 0.019); }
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
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), od, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), packD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front MOLLE rows (visible above/between pouches)
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  // two short rifle magazine pouches low on the front, open topped with the magazines showing
  for(const zc of [-0.045, 0.045]){ const th = Math.asin(zc/FO[1])/D;
    onEll(A(rbox(0.036, 0.085, 0.078, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.072, 0.016);
    onEll(A(rbox(0.024, 0.05, 0.064, 0.004), gunD, 0, 0, 0, CH), FO[0], FO[1], th, -0.018, 0.016);
    onEll(A(rbox(0.028, 0.01, 0.068, 0.003), fde, 0, 0, 0, CH), FO[0], FO[1], th, 0.009, 0.016);
    onEll(A(rbox(0.005, 0.03, 0.014, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.04, 0.035); }
  // fold-down tablet on the chest: hinged shelf, rugged case, map screen
  const tb = new THREE.Group(); CH.add(tb); tb.position.set(FO[0]+0.004, 0.034, 0); tb.rotation.z = -0.95;
  A(rbox(0.012, 0.13, 0.175, 0.005), blk, 0.012, 0.062, 0, tb); A(rbox(0.004, 0.105, 0.145, 0.0015), scr, 0.005, 0.064, 0, tb);
  for(const [y,z,w,r] of [[0.05,-0.02,0.09,0.4],[0.08,0.03,0.07,-0.6],[0.07,-0.045,0.05,1.1]]) A(rbox(0.003, 0.004, w, 0.001), scrL, 0.0035, y, z, tb).rotation.x = r;
  A(rbox(0.003, 0.012, 0.012, 0.001), mats.red, 0.0032, 0.066, 0.012, tb);
  for(const y of [0.004, 0.12]) for(const z of [-0.08, 0.08]) A(rbox(0.018, 0.016, 0.018, 0.005), rub, 0.012, y, z, tb);
  A(rbox(0.03, 0.02, 0.16, 0.004), coyD, 0.0, -0.004, 0, tb);
  onEll(A(rbox(0.022, 0.09, 0.17, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.09, 0.01);
  onEll(A(rbox(0.005, 0.03, 0.09, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.108, 0.022);
  // smoke grenades on the right side, handheld radio on the left, medical pouch at the back right
  for(const [th, cm] of [[52, mats.red], [66, scrL]]){ onEll(A(rbox(0.045, 0.06, 0.046, 0.008), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.085, 0.022);
    onEll(add(C(0.018, 0.1, 12), radioM, 0, 0, 0, CH), 0.128, 0.19, th, -0.045, 0.024); onEll(add(C(0.0187, 0.012, 12), cm, 0, 0, 0, CH), 0.128, 0.19, th, -0.022, 0.024);
    onEll(add(C(0.007, 0.02, 8), metal, 0, 0, 0, CH), 0.128, 0.19, th, 0.012, 0.024); onEll(A(rbox(0.008, 0.045, 0.01, 0.002), metal, 0, 0, 0, CH), 0.128, 0.19, th, -0.004, 0.036); }
  onEll(A(rbox(0.045, 0.1, 0.062, 0.008), coy, 0, 0, 0, CH), 0.128, 0.19, -56, -0.065, 0.024);
  onEll(A(rbox(0.036, 0.05, 0.05, 0.005), gunD, 0, 0, 0, CH), 0.128, 0.19, -56, 0.0, 0.024);
  for(const dz of [-0.013, 0.012]) onEll(add(C(0.006, 0.016, 8), blk, 0, 0, 0, CH), 0.128, 0.19, -56 + dz*300, 0.03, 0.024);
  onEll(A(rbox(0.05, 0.09, 0.08, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, 118, -0.075, 0.024);
  onEll(A(rbox(0.01, 0.022, 0.03, 0.003), mats.red, 0, 0, 0, CH), 0.128, 0.19, 118, -0.06, 0.05);
  // infrared strobe / chem lights / compass on the shoulder straps
  A(rbox(0.018, 0.05, 0.022, 0.005), blk, 0.136, 0.185, 0.115, CH).rotation.z = -0.55;
  for(const z of [-0.09, -0.105, -0.12]) { const q = add(C(0.0045, 0.075, 8), z < -0.1 && z > -0.11 ? scrL : tanM, 0.139, 0.18, z, CH); q.rotation.z = 0.55; }
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skinN, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  for(const s of [-1,1]){                                                             // eyes: white, iris, lid
    A(ell(0.011, 0.0085, 0.0135, 12, 8), M(0xe6e0d6, sm()), 0.093, 0.079, 0.031*s, HD);
    A(ell(0.004, 0.0058, 0.0058, 10, 6), M(0x2a1a12, sm({roughness:0.3})), 0.1025, 0.079, 0.031*s, HD);
    A(ell(0.012, 0.0045, 0.0155, 12, 6), skinD, 0.094, 0.0865, 0.031*s, HD);
  }
  for(const s of [-1,1]) strap(HD, V(0.107, 0.1, 0.016*s), V(0.094, 0.105, 0.046*s), 0.006, 0.004, brow, V(1, 0.2, 0));
  A(ell(0.007, 0.0045, 0.019, 12, 6), lips, 0.0945, 0.020, 0, HD); A(ell(0.007, 0.0055, 0.016, 12, 6), lips, 0.0935, 0.013, 0, HD);
  // hair: smooth to the scalp under the helmet, tied in a low bun at the nape
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI*0.62, Math.PI*1.24, 0.25*Math.PI, 0.44*Math.PI).scale(0.102, 0.114, 0.083), hair, 0.006, 0.09, 0, HD);
  A(ell(0.034, 0.03, 0.036, 14, 10), hair, -0.112, 0.036, 0, HD);
  for(const r of [0.02, 0.029]) A(new THREE.TorusGeometry(r, 0.005, 6, 16), hair, -0.128 + (r-0.02)*1.2, 0.036, 0, HD).rotation.y = Math.PI/2;
  A(new THREE.TorusGeometry(0.03, 0.004, 6, 16), od, -0.098, 0.04, 0, HD).rotation.y = Math.PI/2;
  // ---------- helmet (high-cut shell, bare tan paint, rim well above the ears) ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.62 - 0.15*Math.cos(ph) - 0.30*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hmO = helmM.clone(); hmO.side = THREE.DoubleSide; hmO.userData = helmM.userData;
  add(cuv(shell(1, 0), 1), hmO, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // team band on each side and over the back, raised ridge on the crown, velcro panels
  const band = (p0, p1, k, mat, r, th=0.86) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, th, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(40*D, 320*D, 1.018, team, 0.0085);
  const patch = (ph, th, h, w, mat, k=1.008, t=0.006) => { const p = hpt(ph, th, k), m = A(rbox(t, h, w, 0.0025), mat, p.x, p.y, p.z, HD); m.quaternion.setFromUnitVectors(V(1,0,0), p.clone().sub(hc).normalize()); return m; };
  patch(0, 0.5, 0.045, 0.06, coyD); patch(Math.PI, 0.45, 0.05, 0.05, coyD);
  for(const s of [-1,1]) for(const t of [0.35, 0.6]) patch(s*90*D, t, 0.012, 0.06, helmM, 1.01, 0.01);
  for(const s of [-1,1]) for(const a of [25, 155]) { const p = hpt(s*a*D, 1.1, 1.01), b = add(C(0.005, 0.005, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  const stb = patch(Math.PI, 0.12, 0.045, 0.03, gunD, 1.02, 0.022); const stl = hpt(Math.PI, 0.12, 1.11); A(ell(0.012, 0.006, 0.012, 10, 6), glassM, stl.x, stl.y, stl.z, HD);   // strobe
  // ARC side rails with bolts
  for(const s of [-1,1]){
    const rp = []; for(let j=0;j<=10;j++){ const ph = s*(48 + j*8.4)*D; rp.push(hpt(ph, thMax(ph) - 0.13, 1.03)); }
    for(let j=0;j<10;j++) strap(HD, rp[j], rp[j+1], 0.018, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const j of [1, 5, 9]){ const ph = s*(48 + j*8.4)*D, p = hpt(ph, thMax(ph) - 0.13, 1.064);
      const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  }
  // night-vision mount with twin tubes flipped up
  const sp = hpt(0, 1.05, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.014, 0.05, 0.06, 0.006), blk, 0, 0, 0, sg); A(rbox(0.03, 0.03, 0.036, 0.005), gunD, 0.018, -0.002, 0, sg);
  A(rbox(0.022, 0.018, 0.09, 0.004), gunD, 0.042, 0.01, 0, sg);
  for(const s of [-1,1]){ rod(sg, V(0.05, -0.02, 0.033*s), V(0.05, 0.045, 0.033*s), 0.0175, gunD, 14); rod(sg, V(0.05, 0.045, 0.033*s), V(0.05, 0.058, 0.033*s), 0.0205, blk, 14);
    add(C(0.0165, 0.003, 14), glassM, 0.05, 0.0595, 0.033*s, sg); rod(sg, V(0.05, -0.034, 0.033*s), V(0.05, -0.02, 0.033*s), 0.015, rub, 12); }
  // battery box on the back of the helmet with a cable forward
  const cp = hpt(Math.PI, 1.25, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp); cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.026, 0.04, 0.08, 0.007), blk, 0.012, 0, 0, cg); A(rbox(0.006, 0.02, 0.05, 0.002), tanM, 0.026, 0, 0, cg);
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

  { // pistol in a thigh holster on the right leg
    const TH = J.r_thigh, hg = new THREE.Group(); TH.add(hg); hg.position.set(-0.012, -0.21, 0.094);
    A(rbox(0.085, 0.15, 0.012, 0.004), blk, 0, 0, 0, hg); A(rbox(0.05, 0.15, 0.034, 0.007), coyD, 0.002, -0.01, 0.02, hg);
    A(rbox(0.05, 0.035, 0.026, 0.004), gun, 0.002, 0.078, 0.02, hg); extrude([[-0.018,0.06],[-0.03,0.13],[-0.06,0.126],[-0.05,0.06]], 0.026, gunD, 0.02, hg, 0.004);
    A(rbox(0.054, 0.012, 0.036, 0.003), web, 0.002, 0.04, 0.02, hg); A(rbox(0.03, 0.15, 0.006, 0.002), web, -0.005, 0.13, -0.006, hg);
    for(const y of [-0.17, -0.25]) A(new THREE.CylinderGeometry(0.091 + (y+0.17)*0.12, 0.089 + (y+0.17)*0.12, 0.02, 18).scale(1, 1, 0.95), web, 0, y, 0, TH);
  }
  // =====================================================================
  // LASER DESIGNATOR on its tripod ('rifle' joint: x along the beam, origin on the optical axis)
  // =====================================================================
  const R = J.rifle;
  A(rbox(0.27, 0.105, 0.15, 0.012), radioM, 0, 0, 0, R);                              // main housing
  A(rbox(0.25, 0.018, 0.12, 0.006), coyD, 0, 0.056, 0, R);                             // top cover
  for(let i=0;i<8;i++) A(rbox(0.008, 0.012, 0.11, 0.002), radioM, -0.09 + i*0.025, 0.066, 0, R);   // cooling ribs
  A(rbox(0.024, 0.115, 0.16, 0.008), rub, 0.128, 0, 0, R); A(rbox(0.024, 0.115, 0.16, 0.008), rub, -0.128, 0, 0, R);   // bumpers
  const xc = (r, h, x, y, z, mat, n=18, r2) => { const m = add(C(r, h, n, r2), mat, x, y, z, R); m.rotation.z = Math.PI/2; return m; };
  xc(0.036, 0.05, 0.155, 0.006, 0.032, gunD); xc(0.031, 0.004, 0.181, 0.006, 0.032, ruby);        // laser aperture
  xc(0.028, 0.045, 0.152, 0.006, -0.040, gunD); xc(0.0235, 0.004, 0.176, 0.006, -0.040, glassM);  // sight objective
  xc(0.012, 0.03, 0.148, -0.036, -0.005, gunD, 12); xc(0.009, 0.003, 0.164, -0.036, -0.005, glassM, 12);
  extrude([[0.13,0.05],[0.2,0.05],[0.2,0.058],[0.13,0.06]], 0.15, radioM, 0, R, 0.002);             // sunshade
  // angled eyepiece at the back left
  rod(R, V(-0.12, 0.012, -0.036), V(-0.165, 0.03, -0.036), 0.02, gunD, 14); rod(R, V(-0.155, 0.02, -0.036), V(-0.2, 0.066, -0.036), 0.018, gunD, 14); rod(R, V(-0.195, 0.061, -0.036), V(-0.214, 0.08, -0.036), 0.024, rub, 14, 0.027);
  // control panel, connectors, side carry handle
  A(rbox(0.006, 0.05, 0.05, 0.002), blk, -0.142, -0.018, 0.01, R);
  for(const [y,z] of [[-0.005,0.0],[-0.005,0.02],[-0.03,0.0],[-0.03,0.02]]) A(rbox(0.005, 0.012, 0.012, 0.002), y < -0.02 ? tanM : metal, -0.146, y, z, R);
  for(const x of [-0.05, 0.0]) add(C(0.011, 0.014, 12), metal, x, -0.02, -0.081, R).rotation.x = Math.PI/2;
  A(tube([V(-0.08, 0.055, 0.05), V(-0.08, 0.1, 0.05), V(0.08, 0.1, 0.05), V(0.08, 0.055, 0.05)], 0.007, 24, 6), blk, 0, 0, 0, R);
  // GPS receiver bracketed on top, compass dial
  A(rbox(0.05, 0.02, 0.04, 0.003), gunD, 0.01, 0.073, -0.04, R); A(rbox(0.1, 0.038, 0.062, 0.006), tanM, 0.01, 0.098, -0.04, R); A(rbox(0.045, 0.003, 0.045, 0.001), scr, -0.012, 0.1175, -0.04, R); add(C(0.014, 0.012, 10), tanM, 0.045, 0.12, -0.04, R);
  // right-hand control grip on a bracket at the back
  A(rbox(0.075, 0.018, 0.03, 0.004), gunD, -0.15, 0.022, 0.083, R); A(rbox(0.05, 0.03, 0.03, 0.004), gunD, -0.115, 0.015, 0.078, R);
  { const g = new THREE.Group(); R.add(g); g.position.set(-0.185, -0.045, 0.085); g.rotation.z = 0.223;
    A(lathe([[0,-0.062],[0.014,-0.06],[0.0165,-0.05],[0.0145,-0.02],[0.0155,0.02],[0.0165,0.055],[0.012,0.066],[0,0.067]], 14), blk, 0, 0, 0, g); for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0153, 0.0018, 4, 14), gunD, 0, -0.04 + i*0.016, 0, g).rotation.x = Math.PI/2;
    A(rbox(0.014, 0.01, 0.01, 0.002), mats.red, 0.017, 0.045, 0, g); }
  // pan/tilt head, levelling plate, centre column
  A(rbox(0.09, 0.014, 0.07, 0.003), metal, 0, -0.058, 0, R); A(rbox(0.05, 0.035, 0.045, 0.005), gunD, 0, -0.08, 0, R); add(C(0.03, 0.016, 18), metal, 0, -0.102, 0, R); add(C(0.034, 0.03, 18), gunD, 0, -0.122, 0, R);
  const tl = add(C(0.014, 0.016, 12), blk, 0.0, -0.08, 0.029, R); tl.rotation.x = Math.PI/2;
  rod(R, V(-0.02, -0.085, 0), V(-0.13, -0.13, -0.02), 0.005, metal, 8); rod(R, V(-0.09, -0.114, -0.013), V(-0.135, -0.132, -0.021), 0.009, rub, 10);
  add(C(0.014, 0.22, 12), metal, 0, -0.24, 0, R); add(C(0.02, 0.02, 12), gunD, 0, -0.35, 0, R);
  // three telescopic legs with clamps, spreader arms, spiked feet
  for(const a of [0, 122, 238]){ const ca = Math.cos(a*D), sa = Math.sin(a*D), at = (r, y) => V(ca*r, y, sa*r), top = at(0.036, -0.128), knee = at(0.145, -0.47), foot = at(0.238, -DESY + 0.012);
    A(rbox(0.03, 0.03, 0.03, 0.004), gunD, top.x, top.y, top.z, R).rotation.y = -a*D;
    for(const w of [-0.009, 0.009]) rod(R, top.clone().add(V(-sa*w, 0, ca*w)), knee.clone().add(V(-sa*w, 0, ca*w)), 0.0065, radioM, 8);
    rod(R, top.clone().lerp(knee, 0.6), foot, 0.0075, metal, 8);
    const kc = A(rbox(0.032, 0.034, 0.036, 0.004), blk, knee.x, knee.y, knee.z, R); kc.rotation.y = -a*D; const kn = at(0.165, -0.468); add(C(0.008, 0.014, 8), metal, kn.x, kn.y, kn.z, R).quaternion.setFromUnitVectors(V(0,1,0), V(ca,0,sa));
    const sp2 = top.clone().lerp(knee, 0.72); rod(R, V(ca*0.012, -0.35, sa*0.012), sp2, 0.004, metal, 6);
    add(cyl(0.012, 0.024, 0.024, 12), rub, foot.x, foot.y, foot.z, R);
  }
  // battery slung under the column with a cable up to the housing
  A(rbox(0.07, 0.09, 0.05, 0.007), radioM, 0, -0.40, 0, R); A(rbox(0.074, 0.012, 0.054, 0.003), web, 0, -0.375, 0, R); add(C(0.008, 0.012, 8), metal, 0.022, -0.352, 0, R);
  A(tube([V(0.022, -0.348, 0), V(0.05, -0.28, -0.05), V(0.03, -0.14, -0.11), V(0.0, -0.05, -0.115), V(0.0, -0.02, -0.084)], 0.0045, 28, 6), blk, 0, 0, 0, R);

  // =====================================================================
  // RADIO HANDSET ('handset' joint under the left hand; drawn in the head's frame)
  // =====================================================================
  { const G = J.handset, e = V(-0.004, 0.066, -0.108), m = V(0.110, -0.034, -0.086), h1 = V(0.018, 0.045, -0.13), h2 = V(0.082, -0.013, -0.128);
    A(tube([V(0.0, 0.064, -0.12), h1, V(0.05, 0.016, -0.133), h2, V(0.108, -0.034, -0.1)], 0.0125, 24, 10), blk, 0, 0, 0, G);
    const cup = (p, r, n) => { const c = add(cyl(r, r*0.85, 0.024, 16), blk, p.x, p.y, p.z, G); c.quaternion.setFromUnitVectors(V(0,1,0), n.normalize()); const d = add(C(r*0.8, 0.004, 14), metal, 0, 0.0125, 0, c); return c; };
    cup(e.clone(), 0.027, V(0.05, 0, 1)); cup(m.clone(), 0.022, V(-0.4, 0.25, 1));
    A(rbox(0.03, 0.01, 0.012, 0.003), tanM, 0.05, 0.03, -0.138, G).rotation.z = -0.73;                 // press-to-talk bar
    rod(G, V(0.108, -0.034, -0.1), V(0.12, -0.056, -0.104), 0.0065, rub, 8);
  }
  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grips and the skeleton are unchanged). x = front/back, z = side to side, per bone.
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
  // ANTENNA PACK (built on the finished chest, real metres; back of the armour is x = -0.205)
  // =====================================================================
  const P = new THREE.Group(); CH.add(P); P.position.set(-0.200, 0.02, 0);
  A(rbox(0.19, 0.40, 0.30, 0.025), pack, -0.115, 0.0, 0, P);                            // main bag
  A(rbox(0.012, 0.42, 0.27, 0.005), packD, -0.012, 0.0, 0, P);                          // back panel
  for(const s of [-1,1]) rod(P, V(-0.012, -0.21, 0.13*s), V(-0.012, 0.25, 0.13*s), 0.009, metal, 8);
  rod(P, V(-0.012, 0.25, -0.13), V(-0.012, 0.25, 0.13), 0.009, metal, 8);
  A(rbox(0.205, 0.045, 0.31, 0.016), packD, -0.115, 0.205, 0, P);                        // lid
  A(rbox(0.055, 0.19, 0.22, 0.016), pack, -0.232, -0.075, 0, P); A(rbox(0.06, 0.035, 0.225, 0.008), packD, -0.233, 0.02, 0, P);   // rear pocket
  for(const z of [-0.06, 0.06]){ A(rbox(0.006, 0.09, 0.02, 0.002), web, -0.265, -0.01, z, P); A(rbox(0.01, 0.018, 0.028, 0.003), blk, -0.267, -0.045, z, P); }
  for(const y of [-0.13, -0.09]) A(rbox(0.005, 0.02, 0.2, 0.0015), web, -0.2605, y, 0, P);
  for(const z of [-0.1, 0.1]){ A(rbox(0.006, 0.18, 0.022, 0.002), web, -0.212, 0.13, z, P); A(rbox(0.21, 0.006, 0.022, 0.002), web, -0.115, 0.229, z, P); A(rbox(0.012, 0.02, 0.03, 0.003), blk, -0.216, 0.12, z, P); }
  for(const s of [-1,1]) for(const y of [-0.12, 0.10]) A(rbox(0.2, 0.02, 0.006, 0.002), web, -0.112, y, 0.152*s, P);
  // sleeping mat roll strapped below
  { const r = add(C(0.05, 0.34, 16), coyD, -0.12, -0.235, 0, P); r.rotation.x = Math.PI/2; for(const s of [-1,1]){ A(new THREE.TorusGeometry(0.0505, 0.006, 6, 18), web, -0.12, -0.235, 0.1*s, P); add(C(0.03, 0.342, 14), pack, -0.12, -0.235, 0, P).rotation.x = Math.PI/2; } }
  // left side pouch
  A(rbox(0.12, 0.2, 0.06, 0.014), pack, -0.115, -0.07, -0.175, P); A(rbox(0.125, 0.035, 0.064, 0.008), packD, -0.115, 0.03, -0.175, P); A(rbox(0.02, 0.06, 0.005, 0.002), web, -0.115, 0.0, -0.208, P);
  // manpack radio seated on the lid in a cradle: front panel, knobs, connectors
  A(rbox(0.17, 0.015, 0.24, 0.004), blk, -0.11, 0.233, 0, P); A(rbox(0.15, 0.085, 0.22, 0.007), radioM, -0.11, 0.28, 0, P);
  for(const y of [0.25, 0.31]) A(rbox(0.158, 0.01, 0.226, 0.003), coyD, -0.11, y, 0, P);
  A(rbox(0.004, 0.035, 0.07, 0.0015), scr, -0.187, 0.285, 0.03, P);
  for(const z of [-0.03, -0.055, -0.08]) add(C(0.0085, 0.014, 10), blk, -0.19, 0.275, z, P).rotation.z = Math.PI/2;
  for(let i=0;i<4;i++) A(rbox(0.004, 0.008, 0.01, 0.001), tanM, -0.187, 0.26, 0.004 + i*0.017, P);
  for(const s of [-1,1]) A(rbox(0.012, 0.09, 0.02, 0.003), web, -0.186, 0.28, 0.1*s, P);
  // SATCOM antenna: mast, hub, two tiers of crossed elements with ring
  const mx = -0.11, mz = 0.055; add(C(0.016, 0.03, 12), gunD, mx, 0.335, mz, P); rod(P, V(mx, 0.33, mz), V(mx, 0.86, mz), 0.0085, metal, 10); add(C(0.012, 0.04, 10), blk, mx, 0.6, mz, P);
  add(C(0.024, 0.05, 14), blk, mx, 0.80, mz, P); add(C(0.02, 0.03, 14), blk, mx, 0.68, mz, P); A(ell(0.017, 0.02, 0.017, 12, 8), blk, mx, 0.865, mz, P);
  for(let i=0;i<4;i++){ const a = (45 + i*90)*D, c = Math.cos(a), s = Math.sin(a);
    rod(P, V(mx, 0.805, mz), V(mx + c*0.2, 0.825, mz + s*0.2), 0.0052, metal, 6); add(new THREE.SphereGeometry(0.009, 8, 6), rub, mx + c*0.2, 0.825, mz + s*0.2, P);
    strap(P, V(mx + c*0.02, 0.8, mz + s*0.02), V(mx + c*0.15, 0.818, mz + s*0.15), 0.024, 0.004, tanM, V(0,1,0));
    rod(P, V(mx, 0.68, mz), V(mx + c*0.13, 0.665, mz + s*0.13), 0.0045, metal, 6); add(new THREE.SphereGeometry(0.0075, 8, 6), rub, mx + c*0.13, 0.665, mz + s*0.13, P); }
  // long whip on a flexible base at the left corner, team pennant tab at its foot
  add(C(0.013, 0.035, 12), gunD, -0.13, 0.335, -0.085, P);
  A(tube([V(-0.13, 0.345, -0.085), V(-0.131, 0.39, -0.086), V(-0.138, 0.43, -0.09)], 0.009, 10, 8), rub, 0, 0, 0, P);
  A(tube([V(-0.137, 0.425, -0.09), V(-0.17, 0.72, -0.10), V(-0.26, 1.28, -0.12)], 0.006, 20, 6), blk, 0, 0, 0, P); add(new THREE.SphereGeometry(0.010, 8, 6), blk, -0.26, 1.28, -0.12, P);
  A(rbox(0.05, 0.028, 0.004, 0.0015), team, -0.172, 0.56, -0.094, P);
  // carbine strapped muzzle-up to the right side of the pack
  { const g = new THREE.Group(); P.add(g); g.position.set(-0.115, -0.03, 0.185); g.rotation.z = Math.PI/2 + 0.05;
    A(rbox(0.2, 0.052, 0.026, 0.005), gun, 0, 0, 0, g); A(rbox(0.05, 0.02, 0.028, 0.003), gunD, 0.03, -0.034, 0, g);
    extrude([[0.01,-0.03],[0.06,-0.03],[0.085,-0.15],[0.035,-0.16]], 0.022, fde, 0, g, 0.003); extrude([[-0.06,-0.02],[-0.025,-0.02],[-0.05,-0.1],[-0.085,-0.1]], 0.024, blk, 0, g, 0.004);
    const hg = add(new THREE.CylinderGeometry(0.024, 0.024, 0.19, 8), fde, 0.19, 0.006, 0, g); hg.rotation.set(Math.PI/8, 0, Math.PI/2); A(rbox(0.36, 0.008, 0.018, 0.002), gunD, 0.1, 0.033, 0, g);
    add(C(0.008, 0.1, 10), gun, 0.33, 0.006, 0, g).rotation.z = Math.PI/2; add(C(0.012, 0.05, 10), gunD, 0.39, 0.006, 0, g).rotation.z = Math.PI/2;
    add(C(0.014, 0.12, 10), gun, -0.14, 0.004, 0, g).rotation.z = Math.PI/2; extrude([[-0.12,0.018],[-0.24,0.018],[-0.24,-0.1],[-0.215,-0.1],[-0.13,-0.025]], 0.032, blk, 0, g, 0.005);
    A(rbox(0.06, 0.03, 0.03, 0.005), gunD, 0.0, 0.05, 0, g); add(C(0.013, 0.003, 12), glassM, 0.031, 0.052, 0, g).rotation.z = Math.PI/2;
    for(const x of [-0.1, 0.14]) A(rbox(0.026, 0.074, 0.062, 0.004), web, x, 0.004, -0.008, g); }
  root.updateMatrixWorld(true);
  // coiled handset cord from the radio to the handset
  { const G = J.handset, end = toL(P, G.localToWorld(V(0.12, -0.056, -0.104))), c = new THREE.CatmullRomCurve3([V(-0.05, 0.27, -0.112), V(0.03, 0.315, -0.155), V(0.16, 0.345, -0.165), V(0.29, 0.27, -0.13), end.clone().add(V(0.0, -0.05, -0.005)), end]);
    const pts = [], N = 420, up = V(0.2, 1, 0.1).normalize(); for(let i=0;i<=N;i++){ const t = i/N, p = c.getPoint(t), T = c.getTangent(t), n1 = new THREE.Vector3().crossVectors(T, up).normalize(), n2 = new THREE.Vector3().crossVectors(T, n1), a = t*Math.PI*2*34, r = 0.0075*Math.min(1, t*12, (1-t)*12); pts.push(p.addScaledVector(n1, r*Math.cos(a)).addScaledVector(n2, r*Math.sin(a))); }
    A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 420, 0.0032, 4), blk, 0, 0, 0, P); add(C(0.009, 0.02, 10), metal, -0.05, 0.27, -0.114, P).rotation.x = Math.PI/2; }
  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
