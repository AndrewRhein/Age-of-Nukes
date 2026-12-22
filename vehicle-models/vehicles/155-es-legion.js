// Spanish legionary: jointed figure striding with an HK G36 at the port, open-collar shirt with rolled sleeves,
// tasselled side cap, full beard. Axes: +X front, +Y up, +Z his right.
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
  joint('hips', null, 0, 0.905, 0);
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
  // hand pose from a grip centre, the thumb-side axis and the way the palm faces
  function handF(gc, X, palm, s, off){
    X = X.clone().normalize(); const Z = palm.clone().sub(X.clone().multiplyScalar(palm.dot(X))).normalize().multiplyScalar(-s);
    const Y = new THREE.Vector3().crossVectors(Z, X), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const gunFrame = (grip, bore, up) => { const X = bore.clone().normalize(), Y = up.clone().sub(X.clone().multiplyScalar(up.dot(X))).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
    return m.setPosition(grip.clone().sub(V(0.028, -0.108, 0).applyMatrix4(m))); };
  // body attitude: brisk legion stride, chest out, chin up, rifle at the port
  J.hips.rotation.set(0, 5*D, -2*D);
  J.spine.rotation.set(0, -4*D, 3*D);
  J.chest.rotation.set(0, -5*D, 4*D);
  J.neck.rotation.set(0, 3*D, -3*D);
  J.head.rotation.set(0, 6*D, 4*D);
  J.l_clavicle.rotation.set(0, -12*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.25, 0.095, -0.115), V(1, 0, -0.08), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.285, 0.1615, 0.125), V(1, 0, 0.12), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, -7*D, -30*D, 'YZX')); J.r_toes.rotation.set(0, 0, 30*D);
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';                      // left hand opens round the wide handguard
    const curl = s > 0 ? {index: [6, 4], middle: [76, 88], ring: [80, 88], pinky: [84, 86]} : {index: [58, 46], middle: [62, 50], ring: [64, 52], pinky: [68, 54]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 17*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 30)*D, 0, (s > 0 ? 34 : 48)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 34 : 24)*D, 0, 0);
  }
  const bore = V(0.22, 0.66, -0.72);
  const RW = gunFrame(V(0.325, 1.075, 0.175), bore, V(0.0, 0.74, 0.67));
  const RHinR = handF(V(0.028, -0.108, 0), V(0.25, 0.97, 0), V(0.1, 0, -1), 1, V(-0.004, -0.072, -0.031));
  const LHinR = handF(V(0.325, -0.004, 0), V(1, 0, 0), V(0, 0.95, -0.3), -1, V(0.0, -0.062, 0.052));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RW.clone().multiply(RHinR).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.5, -0.5, 1.2), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -0.9, -1.1), LUA, LFA, 1);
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
  id:'es-legion', nation:'Spain', name:'Spanish Legionary',
  role:'Shock infantryman with HK G36',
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
  const uni = marpat(5, '#7f8b63', [['#768259', 30, 9], ['#87936a', 26, 7]], '#7f8b63');          // sun-faded green shirt cloth
  const trs = marpat(9, '#66724c', [['#5d6845', 30, 9], ['#6f7b54', 24, 7]], '#66724c'), cover = trs;   // darker trousers
  const web = paint(0x4f5638, sm()), webD = paint(0x3e452c, sm()), leather = paint(0x4b3524, sm()), leatherD = paint(0x38281b, sm());
  const skin = paint(0xb07a55, sm({roughness:0.78})), skinD = paint(0x8a583d, sm()), hair = paint(0x2c211b, sm()), beard = paint(0x33261e, sm());
  const eyeW = M(0xe9e4da, sm({roughness:0.4})), iris = M(0x3c2616, sm({roughness:0.3})), ink = M(0x3c4a50, sm());
  const bootM = paint(0x3f3a35, sm()), bootD = paint(0x2f2b28, sm()), sole = M(0x201d1b, sm()), lace = M(0x5e574c, sm());
  const blk = M(0x2b2c2c, sm({roughness:0.6})), gun = M(0x35383a, sm({roughness:0.6})), gunD = M(0x222425, sm({roughness:0.6}));
  const poly = M(0x3e4244, sm({roughness:0.8})), rub = M(0x1f1f1f, sm()), metal = M(0x7a7d7e, sm({roughness:0.4}));
  const magM = M(0x6e6a5a, sm({roughness:0.35})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const redM = mats.red, brass = mats.brass, canvasG = paint(0x6a7048, sm());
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
  const isCamo = m => m === uni || m === trs;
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
  A(ell(0.112, 0.108, 0.162, 20, 14), trs, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), trs, 0.0, -0.085, 0, H);                    // crotch
  A(lathe([[0.13,-0.085],[0.158,-0.07],[0.17,-0.04],[0.169,0.0],[0.163,0.05],[0.16,0.075],[0.0004,0.076]], 24).scale(0.7, 1, 1), trs, -0.004, 0, 0, H); // blouse skirt
  // front placket + buttons, side vents
  A(rbox(0.008, 0.13, 0.03, 0.003), trs, 0.116, -0.01, 0.006, H).rotation.y = 0;
  for(const y of [-0.045]) add(C(0.006, 0.004, 10), blk, 0.121, y, 0.006, H).rotation.z = Math.PI/2;

  // =====================================================================
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.156,0.035],[0.15,0.072],[0.128,0.12],[0.12,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // shirt: breast pockets with pointed flaps, placket below the opening
  for(const s of [-1,1]){ const th = s*Math.asin(0.09/0.174)/D;
    onEll(A(rbox(0.012, 0.105, 0.09, 0.005), uni, 0, 0, 0, CH), 0.113, 0.172, th, 0.07, 0.004);
    onEll(A(rbox(0.016, 0.03, 0.096, 0.005), uni, 0, 0, 0, CH), 0.113, 0.172, th, 0.118, 0.006);
    onEll(A(rbox(0.004, 0.09, 0.014, 0.001), uni, 0, 0, 0, CH), 0.113, 0.172, th, 0.066, 0.012);
    onEll(add(C(0.006, 0.005, 8), webD, 0, 0, 0, CH), 0.113, 0.172, th, 0.11, 0.016).rotation.z = Math.PI/2; }
  plate(crescent(0.106, 0.166, 0.1165, 0.176, -5, 5, 4), -0.1, 0.075, uni, CH, 0.003);
  for(let i=0;i<3;i++) add(C(0.0055, 0.005, 8), webD, 0.118, -0.07 + i*0.06, 0.0, CH).rotation.z = Math.PI/2;
  // open collar: bare chest wedge that follows the shirt front, wide lapels folded back over the shoulders
  const prof = [[-0.02,0.162],[0.07,0.171],[0.14,0.174],[0.19,0.168],[0.232,0.148],[0.262,0.11],[0.28,0.07],[0.30,0.06]];
  const rAt = y => { for(let i=1;i<prof.length;i++) if(y <= prof[i][0]){ const [a, ra] = prof[i-1], [b, rb] = prof[i]; return ra + (rb-ra)*(y-a)/(b-a); } return 0.06; };
  const onCh = (y, z, o) => { const q = rAt(y); return V(0.66*Math.sqrt(Math.max(0, q*q - z*z)) + o, y, z); };
  const wV = y => 0.004 + 0.058*Math.pow((y-0.072)/0.2, 0.85);
  { const pos = [], idx = [], ny = 14, nz = 10; for(let i=0;i<=ny;i++) for(let j=0;j<=nz;j++){ const y = 0.073 + 0.2*i/ny, p = onCh(y, wV(y)*(2*j/nz-1), 0.0045); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<ny;i++) for(let j=0;j<nz;j++){ const a = i*(nz+1)+j, b = a+1, c = a+nz+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if(g.attributes.normal.getX(60) < 0){ for(let i=0;i<idx.length;i+=3){ const t = idx[i]; idx[i] = idx[i+1]; idx[i+1] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); add(g, skin, 0, 0, 0, CH); }
  for(const s of [-1,1]){
    const e = [0.0755, 0.105, 0.14, 0.175, 0.21, 0.245].map(y => onCh(y, s*(wV(y) + 0.004), 0.007));
    for(let i=0;i<e.length-1;i++) strap(CH, e[i], e[i+1], 0.016, 0.006, uni, V(1, 0.3, 0.35*s), 0.006);                  // turned edge
    // lapel / collar wing
    const wing = (() => { const P = [onCh(0.252, 0.05*s, 0.012), onCh(0.205, 0.052*s, 0.012), onCh(0.172, 0.088*s, 0.014), onCh(0.212, 0.112*s, 0.012), onCh(0.248, 0.098*s, 0.014)], N = V(0.8, 0.5, 0.25*s).normalize().multiplyScalar(0.007);
      const Q = P.map(p => p.clone().add(N)), v = [], tri = (a,b,c) => { const n = b.clone().sub(a).cross(c.clone().sub(a)); void n; v.push(...a.toArray(), ...b.toArray(), ...c.toArray()); };
      const f = s > 0; for(let i=1;i<4;i++){ f ? tri(Q[0],Q[i+1],Q[i]) : tri(Q[0],Q[i],Q[i+1]); f ? tri(P[0],P[i],P[i+1]) : tri(P[0],P[i+1],P[i]); }
      for(let i=0;i<5;i++){ const j = (i+1)%5; if(f){ tri(P[i],Q[i],Q[j]); tri(P[i],Q[j],P[j]); } else { tri(P[i],Q[j],Q[i]); tri(P[i],P[j],Q[j]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; })();
    const wm = uni.clone(); wm.side = THREE.DoubleSide; wm.userData = uni.userData; add(cuv(wing), wm, 0, 0, 0, CH);
  }
  // back half of the collar, turned down
  A(new THREE.CylinderGeometry(0.062, 0.088, 0.05, 20, 1, true, Math.PI*0.98, Math.PI*1.04), (() => { const m = uni.clone(); m.side = THREE.DoubleSide; m.userData = uni.userData; return m; })(), -0.004, 0.287, 0, CH);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.024, 0.024, 0.036, 14, 10), skin, 0.0705, -0.004, 0, HD);                    // chin
  A(ell(0.03, 0.013, 0.06, 16, 8), skin, 0.0765, 0.101, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.013, 0.011, 0.015, 10, 8), skin, 0.111, 0.044, 0, HD);                    // nose tip
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.093, 0.016, 0, HD);                  // mouth
  for(const s of [-1,1]){
    A(ell(0.05, 0.036, 0.035, 18, 12), skin, 0.041, 0.043, 0.021*s, HD);            // cheek, blended flat
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);             // ear
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.008, 0.0072, 0.0135, 12, 8), eyeW, 0.0945, 0.08, 0.031*s, HD);          // eye, iris, lids
    A(ell(0.003, 0.0055, 0.0055, 10, 8), iris, 0.1008, 0.0798, 0.030*s, HD);
    A(ell(0.0095, 0.0038, 0.0155, 10, 6), skinD, 0.0945, 0.0868, 0.031*s, HD);
    A(ell(0.0085, 0.003, 0.0145, 10, 6), skin, 0.0945, 0.0735, 0.031*s, HD);
    A(rbox(0.01, 0.007, 0.032, 0.0025), hair, 0.101, 0.106, 0.031*s, HD).rotation.x = -0.14*s;   // eyebrow
    A(rbox(0.03, 0.045, 0.008, 0.003), hair, 0.014, 0.088, 0.077*s, HD);            // sideburn
  }
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.101, 0.115, 0.082), hair, 0.008, 0.088, 0, HD); // cropped hair at the back
  // full beard: a shell over the jaw that starts under the lip and climbs to the sideburns
  { const nP = 32, nT = 10, pos = [], idx = [], uvs = []; const t0 = a => { const k = Math.min(1, Math.abs(a)/(62*D)); return 1.92 - 0.98*k*k; };
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const a = (-1 + 2*j/nP)*118*D, th = t0(a) + (Math.PI-0.05-t0(a))*i/nT, ed = Math.min(1, i/2), k = 1.02 + 0.13*ed + (i > 4 ? 0.05 : 0);
      pos.push(0.026 + 0.073*k*Math.sin(th)*Math.cos(a), 0.034 + 0.078*k*Math.cos(th), 0.068*k*Math.sin(th)*Math.sin(a)); uvs.push(j/nP, i/nT); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    const bm = beard.clone(); bm.side = THREE.DoubleSide; bm.userData = beard.userData; add(g, bm, 0, 0, 0, HD); }
  A(ell(0.026, 0.028, 0.034, 14, 10), beard, 0.079, -0.018, 0, HD);                                                          // chin tuft
  for(const s of [-1,1]){ A(ell(0.009, 0.0065, 0.021, 10, 8), beard, 0.0975, 0.0275, 0.016*s, HD).rotation.x = 0.28*s; A(ell(0.01, 0.022, 0.007, 10, 8), beard, 0.087, 0.012, 0.035*s, HD); }
  // legion side cap: folded boat shape, turned-up curtain with red piping, tassel swinging from the front peak
  const cap = new THREE.Group(); HD.add(cap); cap.position.set(0.006, 0, 0); cap.rotation.set(0.07, 0, 0.05);
  const two = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.userData = m.userData; return c; };
  const loft = (fn, nT, mat) => { const nP = 40, pos = [], idx = []; for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++) pos.push(...fn(i/nT, j/nP*Math.PI*2));
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(cuv(g), two(mat), 0, 0, 0, cap); };
  const ridge = c => 0.222 + 0.033*Math.pow(Math.max(0, c), 3) + 0.018*Math.pow(Math.max(0, -c), 3);                       // peaks front and back
  loft((t, a) => { const c = Math.cos(a), z = 0.093*Math.sin(a)*(1 - Math.pow(t, 2.8)); return [0.112*c*(1 + 0.10*t), 0.118 + (ridge(c)-0.118)*t, z]; }, 10, uni);
  const cTop = a => 0.166 + 0.03*Math.pow(Math.abs(Math.cos(a)), 4) - 0.022*Math.exp(-Math.pow((((a+Math.PI)%(2*Math.PI))-Math.PI)/0.16, 2));   // curtain edge, notched at the front
  const cPt = (t, a, o) => { const c = Math.cos(a), y = 0.116 + (cTop(a)-0.116)*t, u = (y-0.118)/(ridge(c)-0.118); return [(0.112+o)*c*(1 + 0.10*u), y, (0.093+o)*Math.sin(a)*(1 - Math.pow(Math.max(0,u), 2.8)) + 0.004*t*Math.sin(a)]; };
  loft((t, a) => cPt(t, a, 0.006), 4, trs);
  loft((t, a) => { const p = cPt(0, a, 0.009); return [p[0], 0.121 + 0.019*t, p[2]]; }, 1, team);                                // team band
  { const e = [], rg = []; for(let j=0;j<48;j++) e.push(V(...cPt(1, j/48*Math.PI*2, 0.0065))); add(tube(e, 0.0032, 96, 6, true), redM, 0, 0, 0, cap);
    for(let i=0;i<=12;i++){ const c = -1 + i/6; rg.push(V(0.112*c*1.10, ridge(c) + 0.001, 0)); } add(tube(rg, 0.0034, 28, 6), redM, 0, 0, 0, cap); }
  A(ell(0.007, 0.007, 0.007, 10, 8), redM, 0.125, 0.254, 0, cap);
  add(tube([V(0.125,0.251,0), V(0.14,0.25,0.006), V(0.15,0.235,0.014), V(0.148,0.205,0.018)], 0.0028, 14, 6), redM, 0, 0, 0, cap);
  add(ell(0.0085, 0.0085, 0.0085, 10, 8), redM, 0.148, 0.202, 0.018, cap); add(lathe([[0.005,0],[0.0095,-0.008],[0.013,-0.046],[0,-0.045]], 12), redM, 0.148, 0.2, 0.018, cap);
  add(new THREE.TorusGeometry(0.009, 0.0022, 5, 12), brass, 0.148, 0.193, 0.018, cap).rotation.x = Math.PI/2;
  add(C(0.009, 0.004, 14), brass, 0.123, 0.158, 0, cap).rotation.z = Math.PI/2;

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
    // upper arm
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(0.215, 0.052, 0.047, 16, [[0.055,-0.09],[0.052,-0.16]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.182, 0).scale.set(1, 1, 0.96); // armband
    // sleeve rolled above the elbow: two thick turns, bare arm below
    A(lathe([[0.047,-0.222],[0.0555,-0.225],[0.058,-0.24],[0.0565,-0.256],[0.046,-0.258]], 18), uni, 0, 0, 0, UA);
    A(lathe([[0.05,-0.236],[0.0605,-0.24],[0.0615,-0.248],[0.059,-0.262],[0.045,-0.263]], 18), uni, 0, 0, 0, UA);
    A(capsule(0.06, 0.044, 0.041, 16), skin, 0, -LUA+0.055, 0, UA);
    A(ell(0.015, 0.024, 0.022, 10, 8), skin, -0.031, -LUA-0.002, 0, UA);                      // point of the elbow
    A(capsule(LFA, 0.0425, 0.0265, 18, [[0.047,-0.05],[0.045,-0.09],[0.036,-0.16],[0.028,-0.225]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    A(ell(0.026, 0.06, 0.024, 12, 10), skin, 0.018, -0.065, 0.012*s, FAr);                    // forearm muscle
    if(s < 0){ A(new THREE.CylinderGeometry(0.0315, 0.032, 0.016, 16).scale(1, 1, 0.95), blk, 0, -0.222, 0, FAr);   // watch
      onLimb(add(C(0.015, 0.008, 14), metal, 0, 0, 0, FAr), s, 0, -0.222, 0.033).rotation.z = Math.PI/2; onLimb(add(C(0.012, 0.003, 12), blk, 0, 0, 0, FAr), s, 0, -0.222, 0.038).rotation.z = Math.PI/2; }
    else { A(lathe([[0.0425,-0.118],[0.0432,-0.12],[0.042,-0.128],[0.041,-0.129]], 18).scale(1, 1, 0.93), ink, 0, 0, 0, FAr);  // two inked rings
      A(lathe([[0.0405,-0.138],[0.0408,-0.14],[0.0393,-0.148],[0.0385,-0.149]], 18).scale(1, 1, 0.93), ink, 0, 0, 0, FAr); }
    A(ell(0.03, 0.03, 0.021, 14, 10), skin, 0, -0.004, 0, HA);                                // wrist
    A(rbox(0.082, 0.095, 0.03, 0.012), skin, 0, -0.052, 0, HA);                       // palm
    A(ell(0.036, 0.04, 0.012, 14, 8), skin, 0, -0.056, 0.0105*s, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*1.05, r*0.9, r*0.95, 8, 6), skin, 0, 0, r*0.2*s, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
  }

  // =====================================================================
  // LEGS and BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), trs, 0, 0, 0, TH);
    // cargo pocket with bellows, flap and buttons
    onLimb(A(rbox(0.024, 0.13, 0.1, 0.008), trs, 0, 0, 0, TH), s, 18, -0.235, 0.083);
    onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), trs, 0, 0, 0, TH), s, 18, -0.155, 0.092);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.165, 0.101); b.rotation.z = Math.PI/2; }
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), trs, 0, 0, 0, TH), s, -10, -0.235, 0.094);
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), trs, 0, 0, 0, TH), s, 46, -0.235, 0.094);
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), trs, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), trs, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), trs, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), trs, 0, 0, 0, SH); // bloused hem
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
  // HK G36 (own model): polymer body, high carry handle with twin sights, folding skeleton stock, curved clear magazine
  // =====================================================================
  const R = J.rifle;
  extrude([[-0.03,0.026],[0.2,0.026],[0.2,-0.03],[0.18,-0.046],[-0.03,-0.036]], 0.042, poly, 0, R, 0.007);                 // receiver
  extrude([[-0.012,-0.03],[0.096,-0.03],[0.096,-0.054],[-0.004,-0.058]], 0.034, poly, 0, R, 0.005);                        // grip module
  extrude([[0.1,-0.03],[0.182,-0.03],[0.18,-0.078],[0.104,-0.074]], 0.036, poly, 0, R, 0.005);                              // magazine well
  extrude([[0.018,-0.05],[0.062,-0.05],[0.054,-0.082],[0.04,-0.166],[-0.006,-0.166],[0.002,-0.12],[0.01,-0.08]], 0.03, poly, 0, R, 0.006);
  for(let i=0;i<4;i++) A(rbox(0.036, 0.004, 0.0325, 0.001), gunD, 0.024 - i*0.0045, -0.1 - i*0.014, 0, R).rotation.z = 0.05;
  A(rbox(0.056, 0.006, 0.014, 0.002), gunD, 0.082, -0.09, 0, R); A(rbox(0.006, 0.034, 0.014, 0.002), gunD, 0.108, -0.076, 0, R); A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  extrude([[0.114,-0.066],[0.172,-0.066],[0.182,-0.118],[0.202,-0.17],[0.228,-0.216],[0.172,-0.238],[0.144,-0.186],[0.124,-0.124]], 0.026, magM, 0, R, 0.004);
  A(rbox(0.066, 0.011, 0.031, 0.003), gunD, 0.2, -0.23, 0, R).rotation.z = 0.37;
  for(const s of [-1,1]){ for(let i=0;i<5;i++) A(rbox(0.044, 0.006, 0.002, 0.0008), brass, 0.149 + i*i*0.0022 + i*0.003, -0.09 - i*0.026, 0.0138*s, R).rotation.z = 0.14 + i*0.05;
    for(const [x,y] of [[0.14,-0.105],[0.176,-0.185]]) add(C(0.0045, 0.006, 8), magM, x, y, 0.015*s, R).rotation.x = Math.PI/2;
    add(C(0.008, 0.005, 10), gunD, 0.03, -0.036, 0.0195*s, R).rotation.x = Math.PI/2; A(rbox(0.022, 0.006, 0.004, 0.001), redM, 0.04, -0.034, 0.0225*s, R);   // selector
    for(const x of [-0.012, 0.09, 0.186]) add(C(0.0045, 0.005, 8), metal, x, -0.022, 0.0215*s, R).rotation.x = Math.PI/2; }
  A(rbox(0.075, 0.018, 0.004, 0.001), gunD, 0.09, 0.002, 0.021, R); A(rbox(0.018, 0.022, 0.012, 0.003), poly, 0.04, 0.002, 0.024, R);
  // carry handle with integral sights, cocking handle under it
  extrude([[-0.012,0.02],[0.022,0.02],[0.03,0.062],[0.012,0.066],[-0.02,0.066]], 0.026, poly, 0, R, 0.004);
  extrude([[0.176,0.02],[0.214,0.02],[0.2,0.066],[0.17,0.066]], 0.024, poly, 0, R, 0.004);
  extrude([[-0.03,0.06],[0.21,0.06],[0.214,0.076],[0.09,0.084],[-0.03,0.084]], 0.026, poly, 0, R, 0.005);
  A(rbox(0.082, 0.042, 0.036, 0.007), poly, 0.0, 0.092, 0, R); A(rbox(0.05, 0.022, 0.028, 0.005), gunD, 0.012, 0.12, 0, R);
  add(C(0.0125, 0.014, 14), gunD, -0.045, 0.09, 0, R).rotation.z = Math.PI/2; add(C(0.0095, 0.002, 12), glassM, -0.0525, 0.09, 0, R).rotation.z = Math.PI/2;
  add(C(0.0125, 0.01, 14), gunD, 0.044, 0.094, 0, R).rotation.z = Math.PI/2; add(C(0.01, 0.002, 12), glassM, 0.0495, 0.094, 0, R).rotation.z = Math.PI/2; add(C(0.007, 0.003, 10), M(0xb0412f, {roughness:0.2}), 0.0375, 0.12, 0, R).rotation.z = Math.PI/2;
  for(let i=0;i<6;i++) A(rbox(0.007, 0.004, 0.022, 0.001), gunD, 0.075 + i*0.018, 0.0825 - i*0.0008, 0, R);
  A(rbox(0.05, 0.012, 0.012, 0.003), gunD, 0.13, 0.034, 0, R); A(rbox(0.012, 0.01, 0.04, 0.003), gunD, 0.15, 0.036, 0, R);
  // folding skeleton stock
  A(rbox(0.024, 0.06, 0.036, 0.005), gunD, -0.036, -0.006, 0, R); rod(R, V(-0.036, -0.04, 0.02), V(-0.036, 0.028, 0.02), 0.007, metal, 8);
  extrude([[-0.044,0.02],[-0.25,0.016],[-0.25,-0.008],[-0.044,-0.004]], 0.03, poly, 0, R, 0.006);
  extrude([[-0.044,-0.012],[-0.075,-0.012],[-0.225,-0.078],[-0.225,-0.1],[-0.044,-0.034]], 0.024, poly, 0, R, 0.005);
  extrude([[-0.218,0.016],[-0.252,0.016],[-0.252,-0.112],[-0.218,-0.1]], 0.034, poly, 0, R, 0.006); A(rbox(0.011, 0.13, 0.038, 0.004), rub, -0.256, -0.046, 0, R);
  // tapered handguard with vents, barrel, front sling loop, flash hider
  extrude([[0.196,0.03],[0.47,0.02],[0.47,-0.02],[0.44,-0.03],[0.196,-0.034]], 0.046, poly, 0, R, 0.01);
  for(const s of [-1,1]) for(let i=0;i<6;i++) A(rbox(0.026, 0.01, 0.004, 0.0015), gunD, 0.225 + i*0.043, 0.008, 0.0235*s, R);
  for(let i=0;i<5;i++) A(rbox(0.028, 0.004, 0.016, 0.001), gunD, 0.235 + i*0.05, 0.03 - i*0.0019, 0, R);
  add(C(0.0125, 0.016, 12), gunD, 0.476, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0088, 0.24, 12), gun, 0.59, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0125, 0.024, 12), gunD, 0.55, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.0115, 0.05, 12), gunD, 0.714, 0, 0, R).rotation.z = Math.PI/2; for(let i=0;i<3;i++) add(C(0.0124, 0.0035, 12), metal, 0.699 + i*0.013, 0, 0, R).rotation.z = Math.PI/2;
  add(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), metal, 0.455, -0.034, 0, R); 
  { const p = [V(0.455,-0.03,-0.012), V(0.43,-0.016,-0.0285), V(0.38,-0.004,-0.0285)]; for(let i=0;i<2;i++) strap(R, p[i], p[i+1], 0.02, 0.0035, web, V(0,0,-1), 0.006); }   // sling end, stowed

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


  // ---------- kit fitted to the finished body: rays find the cloth surface, so straps lie on it ----------
  const bodyM = []; for(const n of ['hips','spine','chest','l_clavicle','r_clavicle']) J[n].children.forEach(o => { if(o.isMesh) bodyM.push(o); });
  const rc = new THREE.Raycaster();
  function hit(jp, c, d, out=0){                       // from outside towards point c (joint coords) along -d
    const o = jp.localToWorld(c.clone().addScaledVector(d, 0.7)), t = jp.localToWorld(c.clone());
    rc.set(o, t.clone().sub(o).normalize()); const h = rc.intersectObjects(bodyM, false)[0];
    return (h ? jp.worldToLocal(h.point.clone()) : c.clone()).addScaledVector(d, out);
  }
  const dirXZ = a => V(Math.cos(a*D), 0, Math.sin(a*D)), dirXY = a => V(Math.cos(a*D), Math.sin(a*D), 0);
  function belt(jp, y, w, t, mat, out, a0=0, a1=360, n=30){ const c = V(0, y, 0), p = [];
    for(let i=0;i<=n;i++) p.push(hit(jp, c, dirXZ(a0+(a1-a0)*i/n), out)); strapPath(jp, p, w, t, mat, c); return p; }
  function overShoulder(z0, z1, a0, a1, w, t, mat, out, n=18, cy=0.1){ const p = [];
    for(let i=0;i<=n;i++){ const f = i/n; p.push(hit(CH, V(0, cy, z0+(z1-z0)*f), dirXY(a0+(a1-a0)*f), out)); }
    for(let i=0;i<n;i++) strap(CH, p[i], p[i+1], w, t, mat, p[i].clone().add(p[i+1]).multiplyScalar(0.5).sub(V(0, cy, p[i].z)), 0.012); return p; }
  function mount(jp, y, a, out=0){ const d = dirXZ(a), p = hit(jp, V(0, y, 0), d, out), q = hit(jp, V(0, y, 0), dirXZ(a+7), out), r = hit(jp, V(0, y, 0), dirXZ(a-7), out);
    const g = new THREE.Group(); jp.add(g); g.position.copy(p); const T = q.sub(r); g.rotation.y = Math.atan2(T.x, T.z); return g; }   // +X points out of the body
  // ---------- webbing: belt with brass buckle, Y-harness, G36 pouches, canteen, field knife, rolled cape ----------
  const HP = J.hips;
  belt(HP, 0.055, 0.05, 0.007, web, 0.004);
  { const g = mount(HP, 0.055, 0, 0.007); A(rbox(0.01, 0.056, 0.074, 0.004), brass, 0.004, 0, 0, g); A(rbox(0.006, 0.034, 0.05, 0.003), leatherD, 0.009, 0, 0, g); A(rbox(0.006, 0.03, 0.008, 0.002), brass, 0.012, 0, 0, g); }
  for(const a of [-37, 37]){ const g = mount(HP, 0.05, a, 0.006);
    for(const z of [-0.036, 0.036]){ A(rbox(0.05, 0.17, 0.068, 0.009), canvasG, 0.026, -0.018, z, g); A(rbox(0.056, 0.05, 0.073, 0.008), web, 0.028, 0.052, z, g); A(rbox(0.005, 0.05, 0.018, 0.002), webD, 0.057, 0.025, z, g); add(C(0.006, 0.005, 8), brass, 0.06, 0.008, z, g).rotation.z = Math.PI/2; } }
  { const g = mount(HP, 0.02, 128, 0.005); A(rbox(0.066, 0.16, 0.115, 0.028), canvasG, 0.034, -0.02, 0, g); add(C(0.018, 0.028, 12), blk, 0.034, 0.07, 0, g); A(rbox(0.072, 0.02, 0.12, 0.005), webD, 0.034, 0.02, 0, g); A(rbox(0.072, 0.165, 0.018, 0.004), webD, 0.034, -0.02, 0, g); }
  { const g = mount(HP, 0.0, -100, 0.005); A(rbox(0.018, 0.24, 0.044, 0.008), leather, 0.018, -0.08, 0, g); A(rbox(0.02, 0.012, 0.062, 0.003), brass, 0.018, 0.045, 0, g); A(rbox(0.02, 0.1, 0.028, 0.007), leatherD, 0.018, 0.1, 0, g); A(rbox(0.022, 0.016, 0.04, 0.004), brass, 0.018, 0.152, 0, g);
    A(rbox(0.024, 0.05, 0.05, 0.003), leather, 0.006, 0.02, 0, g); add(C(0.012, 0.012, 10), brass, 0.018, -0.2, 0, g); }
  { const g = mount(HP, 0.055, -140, 0.005); A(rbox(0.05, 0.1, 0.09, 0.012), canvasG, 0.026, 0, 0, g); A(rbox(0.055, 0.035, 0.095, 0.008), web, 0.027, 0.036, 0, g); }
  { const g = mount(HP, 0.09, 180, 0.005); const rl = add(C(0.058, 0.34, 18), canvasG, 0.058, 0.03, 0, g); rl.rotation.x = Math.PI/2;                                   // rolled cape on the belt
    for(const s of [-1,1]){ add(C(0.0605, 0.022, 18), leather, 0.058, 0.03, 0.1*s, g).rotation.x = Math.PI/2; A(rbox(0.012, 0.022, 0.03, 0.003), brass, 0.118, 0.03, 0.1*s, g); add(C(0.028, 0.005, 12), web, 0.058, 0.03, 0.1705*s, g).rotation.x = Math.PI/2; } }
  for(const s of [-1,1]){ const p = overShoulder(0.125*s, 0.165*s, -40, 160, 0.036, 0.007, web, 0.005, 22);
    const q = HP.worldToLocal(CH.localToWorld(p[0].clone())), e = hit(HP, V(0, 0.075, 0), dirXZ(38*s), 0.008); strap(HP, q, e, 0.03, 0.006, web, V(1, 0, 0.5*s), 0.02);
    // straps meet between the shoulder blades and run down to the belt
    const bk = p[p.length-1], mid = hit(CH, V(0, 0.0, 0), dirXZ(180), 0.007); const n = 5; let last = bk;
    for(let i=1;i<=n;i++){ const f = i/n, y = bk.y + (0.0-bk.y)*f, z = bk.z*(1-f), w = i === n ? mid : (() => { rc.set(CH.localToWorld(V(-0.8, y, z)), V(1,0,0).transformDirection(CH.matrixWorld)); const h = rc.intersectObjects(bodyM, false)[0]; return CH.worldToLocal(h.point.clone()).add(V(-0.006,0,0)); })();
      strap(CH, last, w, 0.034, 0.007, web, V(-1,0,0), 0.012); last = w; }
    const b = p[7]; A(rbox(0.012, 0.028, 0.046, 0.003), brass, b.x + 0.004, b.y, b.z, CH).rotation.z = 0.1;
    if(s > 0){ const h = HP.worldToLocal(CH.localToWorld(mid.clone())), e2 = hit(HP, V(0, 0.09, 0), dirXZ(180), 0.008), c = h.clone().lerp(e2, 0.5).add(V(-0.012,0,0)); strap(HP, h, c, 0.036, 0.007, web, V(-1,0,0), 0.012); strap(HP, c, e2, 0.036, 0.007, web, V(-1,0,0), 0.012);
      A(rbox(0.01, 0.055, 0.06, 0.006), leather, mid.x - 0.004, mid.y, mid.z, CH); } }
  // neck cord with a plain tag in the open collar
  { const p = [V(-0.02,0.262,0.085), V(0.045,0.262,0.078), V(0.095,0.235,0.055), V(0.143,0.19,0.024), V(0.152,0.165,0)].map(v => v); const q = p.concat(p.slice(0,4).reverse().map(v => V(v.x, v.y, -v.z)));
    const sn = q.map(v => { if(v.x < 0) return v; rc.set(CH.localToWorld(V(0.8, v.y, v.z)), V(-1,0,0).transformDirection(CH.matrixWorld)); const h = rc.intersectObjects(bodyM, false)[0]; return h ? CH.worldToLocal(h.point.clone()).add(V(0.003,0,0)) : v; });
    add(tube(sn, 0.0022, 40, 5), leatherD, 0, 0, 0, CH); const t = sn[4]; A(rbox(0.004, 0.026, 0.016, 0.002), metal, t.x + 0.001, t.y - 0.012, t.z, CH); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
