// US Navy SEAL combat swimmer: jointed figure on the shared base body (origin of each bone group sits on the
// real joint centre). Low stalking crouch, chest-worn closed-circuit rebreather, dive mask pushed up on the
// hood, swim fins clipped across the back, short suppressed carbine. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.215;                                          // vertical foregrip position on the rifle

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, -0.02, 0.835, 0);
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
  // body attitude: low stalking crouch, left side leading, eyes just over the carbine
  J.hips.rotation.set(0, -16*D, -5*D, 'YXZ');
  J.spine.rotation.set(0, -8*D, -8*D);
  J.chest.rotation.set(0, -8*D, -7*D);
  J.neck.rotation.set(0, 14*D, -3*D);
  J.head.rotation.set(0, 17*D, 14*D);
  J.l_clavicle.rotation.set(0, -26*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.235, 0.096, -0.14), V(1, 0, -0.16), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.255, 0.096, 0.15), V(1, 0, 0.42), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 4*D, 0)); setWQ(J.r_foot, qEuler(0, -28*D, 0));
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
  const LHinR = handInRifle(V(VFGX, -0.086, 0), V(0.0, 1, 0), -34*D, -1, V(0.006, -0.073, 0.031));
  // desired rifle: butt in the right shoulder pocket, muzzle low and to the left
  const B = J.chest.localToWorld(V(0.185, 0.205, 0.135));
  const qR = qEuler(0, 9*D, -5*D, 'YZX');
  const org = B.clone().sub(V(-0.215, -0.045, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -0.9, 0.95), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -0.9, -0.9), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'us-seal', nation:'United States', name:'US Navy SEAL Combat Swimmer',
  role:'Combat swimmer: rebreather, fins and suppressed carbine',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const uni = paint(0x414b52, sm({roughness:0.7})), pan = paint(0x65757e, sm({roughness:0.7})), neo = paint(0x343c42, sm({roughness:0.75}));
  const cover = neo;
  const coy = paint(0x927b56, sm()), coyD = paint(0x72603f, sm()), web = paint(0x84704e, sm());
  const skin = paint(0x8f5f43, sm({roughness:0.78})), skinD = paint(0x70452f, sm()), brow = M(0x1d1613, sm()), facep = paint(0x4b5136, sm());
  const glove = paint(0x59646a, sm()), gloveD = paint(0x2f3539, sm());
  const bootM = paint(0x4a5257, sm()), bootD = paint(0x31383c, sm()), sole = M(0x23272a, sm());
  const blk = M(0x262a2c, sm({roughness:0.6})), gun = M(0x34383a, sm({roughness:0.5})), gunD = M(0x202325, sm({roughness:0.6}));
  const fde = paint(0x9a8259, sm()), rub = M(0x1d2022, sm()), metal = M(0x7d8486, sm({roughness:0.4}));
  const glassM = M(0x4f8296, sm({roughness:0.12})), white = M(0xd9d5c8, sm());
  const shellM = paint(0x6d7468, sm()), shellD = paint(0x50574e, sm()), bottle = paint(0xa9aea6, sm({roughness:0.5})), hose = M(0x2c3134, sm()), hoseR = M(0x454c50, sm());
  const finM = paint(0x7a7146, sm()), finD = paint(0x565131, sm()), orange = M(0xc4652a, sm());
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

  // partial lathe hugging the outside of a limb (contrast panel of the wetsuit)
  const sidePanel = (pts, s, half, k=1.045) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0]*k, p[1])), 10, (s > 0 ? 0 : Math.PI) - half*D, 2*half*D);
  // =====================================================================
  // WETSUIT TORSO
  // =====================================================================
  const H = J.hips, SP = J.spine, CH = J.chest;
  A(ell(0.114, 0.11, 0.158, 20, 14), uni, -0.012, -0.014, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);
  A(lathe([[0.15,-0.06],[0.163,-0.02],[0.16,0.04],[0.156,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H);
  A(lathe([[0,-0.135],[0.152,-0.13],[0.155,-0.06],[0.152,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  for(const s of [-1,1]){ // flank panels
    A(sidePanel([[0.156,-0.12],[0.158,-0.06],[0.155,0.04],[0.155,0.12],[0.158,0.17]], s, 34, 1.03).scale(0.7, 1, 1), pan, 0, 0, 0, SP);
    A(sidePanel([[0.154,-0.09],[0.162,-0.02],[0.171,0.07],[0.174,0.12]], s, 34, 1.03).scale(0.66, 1, 1), pan, 0, 0, 0, CH);
  }
  const PROF = [[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]];
  A(lathe(PROF, 28).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  A(rbox(0.006, 0.26, 0.01, 0.002), blk, -0.112, 0.06, 0, CH);                          // back zip

  // =====================================================================
  // NECK, HEAD, HOOD AND MASK
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.06,0.07],[0.06,0.105],[0,0.12]], 18).scale(0.98, 1, 1), neo, 0, 0, 0, NK);
  { const q = add(new THREE.TorusGeometry(0.066, 0.0095, 8, 24), pan, 0.002, 0.018, 0, NK); q.rotation.set(Math.PI/2, 0.12, 0); }   // rolled neck seal
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);
  A(ell(0.027, 0.022, 0.034, 12, 8), skin, 0.08, -0.004, 0, HD);
  A(ell(0.028, 0.014, 0.062, 14, 8), skin, 0.084, 0.098, 0, HD);
  A(ell(0.018, 0.026, 0.012, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = -0.3;
  A(ell(0.012, 0.011, 0.017, 10, 8), skin, 0.111, 0.045, 0, HD);
  A(rbox(0.008, 0.007, 0.036, 0.003), skinD, 0.093, 0.016, 0, HD);
  A(ell(0.026, 0.017, 0.036, 12, 8), brow, 0.0825, -0.006, 0, HD);                       // short beard
  A(rbox(0.007, 0.006, 0.042, 0.002), brow, 0.0955, 0.027, 0, HD);                      // moustache
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.043*s, HD);
    A(ell(0.007, 0.0075, 0.012, 10, 8), white, 0.0955, 0.079, 0.031*s, HD);               // eyes
    A(ell(0.004, 0.0055, 0.0055, 8, 6), brow, 0.1015, 0.079, 0.031*s, HD);
    A(rbox(0.012, 0.007, 0.032, 0.002), brow, 0.103, 0.101, 0.03*s, HD).rotation.x = -0.15*s;
    A(ell(0.0212, 0.0065, 0.0252, 12, 8), facep, 0.072, 0.056, 0.043*s, HD);  // camouflage cream
    A(ell(0.011, 0.028, 0.009, 8, 6), brow, 0.068, 0.012, 0.041*s, HD).rotation.z = 0.5;        // beard along the jaw
  }
  const hc = V(-0.002, 0.083, 0), sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const wrap = p => Math.abs(Math.atan2(Math.sin(p), Math.cos(p)));
  const thEnd = p => 1.12 + 1.5*sst(0.42, 0.95, wrap(p));
  const hp = (p, t, k=1) => V(hc.x + 0.121*k*Math.sin(t)*Math.cos(p), hc.y + 0.128*k*Math.cos(t), hc.z + 0.093*k*Math.sin(t)*Math.sin(p));
  { const nP = 56, nT = 18, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const p = j/nP*Math.PI*2, q = hp(p, Math.max(1e-4, i/nT*thEnd(p))); pos.push(q.x, q.y, q.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const hm = neo.clone(); hm.side = THREE.DoubleSide; hm.userData = neo.userData; add(g, hm, 0, 0, 0, HD);
    const rim = []; for(let j=0;j<64;j++){ const p = j/64*Math.PI*2; rim.push(hp(p, thEnd(p), 1.0)); }
    add(tube(rim, 0.0045, 96, 6, true), pan, 0, 0, 0, HD); }
  { const sm1 = []; for(let i=0;i<=14;i++){ const t = -0.9 + i/14*3.2; sm1.push(hp(t < 0 ? 0 : Math.PI, Math.abs(t), 1.008)); } add(tube(sm1, 0.003, 24, 4), pan, 0, 0, 0, HD); }
  // mask strap round the hood with the team band riding on it
  const sBand = (p0, p1, k, mat, r, sy=1) => { const q = []; for(let j=0;j<=18;j++){ const p = p0+(p1-p0)*j/18; q.push(hp(p, 0.72 + 0.62*sst(0, 2.2, wrap(p)), k)); } return add(tube(q, r, 30, 6), mat, 0, 0, 0, HD); };
  sBand(0.45, Math.PI*2-0.45, 1.012, blk, 0.008);
  for(const s of [-1,1]) sBand(s*0.85, s*2.55, 1.03, team, 0.0105);
  // dive mask pushed up on the forehead
  const mp = hp(0, 0.78, 1.0), mg = new THREE.Group(); HD.add(mg); mg.position.copy(mp); mg.rotation.z = 0.62;
  extrude([[-0.084,0.03],[-0.07,0.044],[0.07,0.044],[0.084,0.03],[0.082,-0.018],[0.06,-0.04],[0.024,-0.036],[0.012,-0.02],[-0.012,-0.02],[-0.024,-0.036],[-0.06,-0.04],[-0.082,-0.018]], 0.034, rub, 0, mg, 0.004).rotation.y = Math.PI/2;
  { const f = extrude([[-0.088,0.032],[-0.073,0.048],[0.073,0.048],[0.088,0.032],[0.086,-0.02],[0.062,-0.043],[0.024,-0.039],[0.012,-0.022],[-0.012,-0.022],[-0.024,-0.039],[-0.062,-0.043],[-0.086,-0.02]], 0.014, shellD, 0, mg, 0.003); f.rotation.y = Math.PI/2; f.position.x = 0.02; }
  for(const s of [-1,1]){ const l = extrude([[-0.034,0.032],[0.034,0.032],[0.034*1.0,-0.008],[0.02,-0.028],[-0.024,-0.028],[-0.034,-0.01]].map(([x,y]) => [x*s, y]), 0.006, glassM, 0, mg, 0.001); l.rotation.y = Math.PI/2; l.position.set(0.027, 0.004, -0.043*s);
    A(rbox(0.018, 0.022, 0.016, 0.004), blk, 0.006, 0.006, 0.088*s, mg); }
  A(ell(0.024, 0.022, 0.017, 12, 8), rub, 0.018, -0.024, 0, mg);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);
    A(ell(0.057, 0.072, 0.055, 16, 12), uni, 0, -0.035, 0.008*s, UA);
    A(capsule(LUA, 0.051, 0.042, 16, [[0.055,-0.10],[0.049,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    A(sidePanel([[0.054,-0.05],[0.055,-0.10],[0.052,-0.16],[0.048,-0.22],[0.044,-0.28]], s, 40).scale(1, 1, 0.97), pan, 0, 0, 0, UA);
    A(new THREE.CylinderGeometry(0.0565, 0.0555, 0.038, 18), team, 0, -0.165, 0, UA).scale.set(1, 1, 0.96);
    onLimb(A(ell(0.01, 0.055, 0.034, 12, 8), neo, 0, 0, 0, UA), s, -90, -0.262, 0.039);
    limbSeam(UA, s, -60, [[-0.04, 0.051], [-0.12, 0.054], [-0.26, 0.044]], 0.005, 0.004, pan);
    A(capsule(LFA, 0.043, 0.033, 16, [[0.046,-0.06],[0.04,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(sidePanel([[0.045,-0.02],[0.046,-0.06],[0.041,-0.14],[0.037,-0.2]], s, 40).scale(1, 1, 0.96), pan, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.0385, 0.0385, 0.024, 16), neo, 0, -0.236, 0, FAr);
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA);
    A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, 0.012, 0.028*s, HA);
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);
    A(rbox(0.066, 0.058, 0.008, 0.003), gloveD, 0, -0.05, 0.016*s, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.6, l1*0.55, 0.004, 0.0015), gloveD, 0, -l1*0.5, r*0.85*s, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
  }
  { // dive computer on the left wrist, compass on the right
    const f = J.l_forearm; A(new THREE.CylinderGeometry(0.041, 0.041, 0.02, 16), blk, 0, -0.2, 0, f);
    onLimb(A(rbox(0.018, 0.05, 0.046, 0.005), blk, 0, 0, 0, f), -1, 0, -0.195, 0.046); onLimb(A(rbox(0.004, 0.032, 0.032, 0.001), glassM, 0, 0, 0, f), -1, 0, -0.195, 0.056);
    const h = J.r_forearm; A(new THREE.CylinderGeometry(0.041, 0.041, 0.018, 16), blk, 0, -0.2, 0, h);
    onLimb(A(C(0.022, 0.014, 14), blk, 0, 0, 0, h), 1, 0, -0.2, 0.045).rotation.z = Math.PI/2; }

  // =====================================================================
  // LEGS and NEOPRENE BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.087, 0.058, 18, [[0.089,-0.09],[0.08,-0.22],[0.067,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    A(sidePanel([[0.089,-0.05],[0.09,-0.09],[0.081,-0.22],[0.068,-0.33],[0.062,-0.39]], s, 36, 1.045).scale(1, 1, 0.94), pan, 0, 0, 0, TH);
    limbSeam(TH, s, 70, [[-0.05, 0.088], [-0.2, 0.082], [-0.35, 0.066]], 0.005, 0.004, pan);
    A(capsule(LSH-0.03, 0.058, 0.046, 16, [[0.06,-0.08],[0.054,-0.17],[0.045,-0.28]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.09, 0.044, 14, 10), uni, -0.02, -0.115, 0, SH);
    A(sidePanel([[0.06,-0.04],[0.061,-0.08],[0.056,-0.17],[0.052,-0.21]], s, 40, 1.045).scale(1, 1, 0.95), pan, 0, 0, 0, SH);
    // moulded knee pad with ribs
    A(rbox(0.018, 0.125, 0.084, 0.008), neo, 0.05, -0.02, 0, SH);
    A(ell(0.022, 0.062, 0.042, 14, 10), pan, 0.057, -0.02, 0, SH);
    for(let i=0;i<4;i++) A(rbox(0.008, 0.008, 0.06, 0.002), neo, 0.077 - Math.abs(i-1.5)*0.003, 0.01 - i*0.02, 0, SH);
    // boot: shaft with side zip and strap
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.049,-0.31],[0.051,-0.245],[0.052,-0.225],[0.0004,-0.224]], 18).scale(1.14, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.0525,-0.246],[0.056,-0.24],[0.056,-0.222],[0.052,-0.218]], 18).scale(1.14, 1, 1), bootD, 0, 0, 0, SH);
    A(rbox(0.1, 0.022, 0.006, 0.002), bootD, 0.012, -0.335, 0.05*s, SH); A(rbox(0.018, 0.03, 0.008, 0.002), metal, 0.03, -0.335, 0.053*s, SH);
    A(rbox(0.012, 0.13, 0.03, 0.004), bootD, 0.054, -0.31, 0, SH);
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.079, sole, FT, 0.003);
    plate(grow(fo, 1.03, 0.04), -0.082, -0.066, bootD, FT, 0.003);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(rbox(0.12, 0.007, 0.04, 0.003), bootD, 0.101, -0.013, 0, FT).rotation.z = -0.61;
    A(rbox(0.03, 0.02, 0.05, 0.005), rub, -0.066, -0.03, 0, FT);                              // fin-strap ledge on the heel
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.05, 0.0), -0.027, -0.011, sole, TO, 0.003);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootD, 0.078, 0.002, 0, TO);
  }

  // =====================================================================
  // SHORT SUPPRESSED CARBINE (on the right hand through the 'rifle' joint)
  // =====================================================================
  const R = J.rifle, HP = Math.PI/2;
  A(rbox(0.185, 0.034, 0.025, 0.004), gun, 0.092, 0.005, 0, R);
  A(rbox(0.16, 0.044, 0.024, 0.004), gun, 0.083, -0.033, 0, R);
  A(rbox(0.066, 0.03, 0.028, 0.004), gun, 0.131, -0.062, 0, R);
  extrude([[0.102,-0.07],[0.16,-0.07],[0.166,-0.12],[0.18,-0.17],[0.198,-0.215],[0.14,-0.232],[0.125,-0.18],[0.11,-0.125]], 0.024, fde, 0, R, 0.004);
  A(rbox(0.068, 0.012, 0.03, 0.004), blk, 0.169, -0.226, 0, R).rotation.z = 0.28;
  for(const k of [0,1,2]) A(rbox(0.046, 0.004, 0.027, 0.0015), coyD, 0.141 + k*0.011, -0.12 - k*0.03, 0, R).rotation.z = 0.25;
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, R, 0.005);
  A(rbox(0.062, 0.006, 0.012, 0.002), gun, 0.084, -0.084, 0, R); A(rbox(0.006, 0.03, 0.01, 0.002), gun, 0.113, -0.07, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){ add(C(0.006, 0.005, 10), gunD, 0.035, -0.025, 0.0135*s, R).rotation.x = HP; A(rbox(0.016, 0.004, 0.003, 0.001), metal, 0.04, -0.023, 0.016*s, R); }
  A(rbox(0.056, 0.018, 0.002, 0.0008), metal, 0.11, 0.006, 0.0132, R); A(rbox(0.014, 0.012, 0.008, 0.002), gun, 0.062, 0.014, 0.0155, R);
  A(rbox(0.024, 0.008, 0.046, 0.002), gunD, 0.004, 0.02, 0, R);
  A(rbox(0.185, 0.008, 0.021, 0.002), gun, 0.092, 0.026, 0, R);
  for(let i=0;i<11;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.012 + i*0.0165, 0.031, 0, R);
  // collapsed stock
  add(C(0.0155, 0.15, 12), gun, -0.07, -0.004, 0, R).rotation.z = HP; add(C(0.019, 0.012, 12), gunD, -0.004, -0.004, 0, R).rotation.z = HP;
  extrude([[-0.05,0.014],[-0.2,0.018],[-0.21,0.01],[-0.21,-0.1],[-0.192,-0.106],[-0.12,-0.05],[-0.06,-0.032]], 0.044, fde, 0, R, 0.006);
  for(const s of [-1,1]) add(C(0.011, 0.13, 10), fde, -0.13, 0.002, 0.021*s, R).rotation.z = HP;
  A(rbox(0.013, 0.122, 0.046, 0.005), rub, -0.2145, -0.043, 0, R);
  // quad-rail handguard
  A(rbox(0.19, 0.044, 0.04, 0.005), gun, 0.282, 0.002, 0, R);
  A(rbox(0.19, 0.008, 0.021, 0.002), gun, 0.282, 0.027, 0, R);
  for(let i=0;i<11;i++){ A(rbox(0.007, 0.005, 0.022, 0.001), gunD, 0.198 + i*0.0165, 0.032, 0, R);
    for(const s of [-1,1]) A(rbox(0.007, 0.022, 0.005, 0.001), gunD, 0.198 + i*0.0165, 0.002, 0.0215*s, R); }
  for(const s of [-1,1]) A(rbox(0.09, 0.024, 0.007, 0.002), fde, 0.3, 0.002, 0.0245*s, R);
  A(rbox(0.05, 0.014, 0.026, 0.003), blk, VFGX, -0.026, 0, R);
  A(lathe([[0,-0.138],[0.014,-0.137],[0.017,-0.13],[0.0155,-0.1],[0.016,-0.05],[0.0165,-0.028],[0,-0.027]], 14), blk, VFGX, 0, 0, R);
  // barrel and fat suppressor
  add(C(0.009, 0.06, 10), gun, 0.4, 0, 0, R).rotation.z = HP;
  add(C(0.0225, 0.19, 18), fde, 0.51, 0, 0, R).rotation.z = HP;
  for(const x of [0.417, 0.6]) add(C(0.0235, 0.014, 18), gunD, x, 0, 0, R).rotation.z = HP;
  for(const x of [0.46, 0.51, 0.56]) add(C(0.0232, 0.005, 18), coyD, x, 0, 0, R).rotation.z = HP;
  add(C(0.008, 0.003, 10), M(0x080808), 0.6075, 0, 0, R).rotation.z = HP;
  // red-dot sight on a riser, folding sights, laser box, light
  A(rbox(0.046, 0.022, 0.026, 0.003), gunD, 0.1, 0.04, 0, R);
  A(rbox(0.062, 0.014, 0.034, 0.003), gun, 0.1, 0.055, 0, R);
  for(const s of [-1,1]) A(rbox(0.056, 0.036, 0.005, 0.002), gun, 0.1, 0.078, 0.0165*s, R);
  A(rbox(0.056, 0.006, 0.038, 0.002), gun, 0.1, 0.097, 0, R);
  A(rbox(0.003, 0.034, 0.03, 0.0008), glassM, 0.122, 0.078, 0, R); A(rbox(0.003, 0.034, 0.03, 0.0008), glassM, 0.08, 0.078, 0, R);
  A(rbox(0.024, 0.01, 0.018, 0.003), gunD, 0.012, 0.037, 0, R); A(rbox(0.026, 0.01, 0.018, 0.003), gunD, 0.205, 0.037, 0, R);
  A(rbox(0.075, 0.028, 0.044, 0.004), fde, 0.32, 0.047, 0, R);
  for(const z of [-0.012, 0.012]) add(C(0.007, 0.004, 10), glassM, 0.358, 0.05, z, R).rotation.z = HP;
  A(rbox(0.03, 0.016, 0.014, 0.003), gunD, 0.345, 0.004, 0.031, R);
  add(C(0.012, 0.075, 12), blk, 0.345, 0.004, 0.047, R).rotation.z = HP; add(C(0.0155, 0.02, 14), blk, 0.388, 0.004, 0.047, R).rotation.z = HP;
  add(C(0.0135, 0.002, 14), white, 0.399, 0.004, 0.047, R).rotation.z = HP;

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.24,1.18], spine:[1.26,1.16], chest:[1.34,1.24], neck:[1.2,1.2], clavicle:[1.3,1.6],
    upperarm:[1.26,1.26], forearm:[1.2,1.2], thigh:[1.2,1.2], shin:[1.14,1.14], foot:[1.08,1.12], toes:[1.08,1.12]};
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
  // DIVE GEAR (built after the bulk step, straight onto the finished torso surface)
  // =====================================================================
  const profR = y => { for(let i=0;i<PROF.length-1;i++){ const a = PROF[i], b = PROF[i+1]; if(y >= a[1] && y <= b[1]) return a[0] + (b[0]-a[0])*(y-a[1])/(b[1]-a[1]); } return y < 0 ? 0.152 : 0; };
  const inside = (x, y, z) => { const r = profR(y); return r > 0 && (x/(0.66*r*chestK[0]))**2 + (z/(r*chestK[1]*shoulderK(y)))**2 < 1; };
  // torso surface point in the plane z = const, seen from (0, 0.1): ang 0 = front, 90 = up, 180 = back
  const surf = (z, ang, out=0) => { const c = Math.cos(ang*D), s = Math.sin(ang*D); let a = 0, b = 0.4;
    for(let i=0;i<22;i++){ const m = (a+b)/2; if(inside(c*m, 0.1+s*m, z)) a = m; else b = m; } return V(c*(a+out), 0.1+s*(a+out), z); };
  const over = (z, a0, a1, w, t, mat, out) => { const q = [], n = 14; for(let i=0;i<=n;i++) q.push(surf(z, a0+(a1-a0)*i/n, out)); strapPath(CH, q, w, t, mat, V(0, 0.1, z)); };
  // harness: shoulder straps, back pad, waist belt
  for(const s of [-1,1]){ over(0.108*s, -38, 222, 0.052, 0.012, coy, 0.006); over(0.108*s, 42, 138, 0.066, 0.012, coyD, 0.011);
    const bk = surf(0.108*s, 12, 0.016); A(rbox(0.012, 0.034, 0.058, 0.003), blk, bk.x, bk.y, bk.z, CH); }
  const bar = surf(0, 180, 0); A(rbox(0.03, 0.26, 0.24, 0.012), coy, bar.x - 0.008, 0.06, 0, CH);
  for(const y of [-0.03, 0.03, 0.09, 0.15]) A(rbox(0.008, 0.022, 0.235, 0.002), coyD, bar.x - 0.024, y, 0, CH);
  A(lathe([[0.166,-0.09],[0.172,-0.086],[0.172,-0.046],[0.166,-0.042]], 28).scale(0.92, 1, 1.14), coy, -0.004, 0.06, 0, H);
  const beltPt = th => V(-0.004 + 0.158*Math.cos(th*D), -0.006, 0.196*Math.sin(th*D));
  const onBelt = (th, y, out, w, h, d, mat, r=0.006) => { const q = beltPt(th), a = Math.atan2(Math.sin(th*D)/0.196, Math.cos(th*D)/0.158); const m = A(rbox(w, h, d, r), mat, q.x + Math.cos(a)*out, y, q.z + Math.sin(a)*out, H); m.rotation.y = -a; return m; };
  onBelt(0, -0.006, 0.006, 0.014, 0.05, 0.062, metal, 0.004);
  for(const th of [-62, -92, 118]){ onBelt(th, -0.03, 0.022, 0.044, 0.12, 0.068, coy, 0.008); onBelt(th, 0.03, 0.025, 0.05, 0.034, 0.072, coyD); onBelt(th, 0.006, 0.05, 0.006, 0.03, 0.018, blk, 0.002); }
  onBelt(-126, -0.02, 0.03, 0.06, 0.11, 0.1, coy, 0.012); onBelt(-126, 0.02, 0.06, 0.008, 0.02, 0.1, coyD, 0.002);
  onBelt(152, -0.01, 0.026, 0.05, 0.08, 0.09, shellD, 0.012); onBelt(152, 0.0, 0.05, 0.006, 0.018, 0.092, blk, 0.002);

  // waist strap that holds the rebreather in, covering the jacket hem
  A(lathe([[0.158,-0.098],[0.166,-0.094],[0.168,-0.056],[0.16,-0.052]], 28).scale(0.9, 1, 1.25), coyD, 0, 0, 0, CH);
  for(const s of [-1,1]) A(rbox(0.05, 0.05, 0.012, 0.003), blk, 0.05, -0.075, 0.2*s, CH).rotation.y = 0.15*s;

  // ---- closed-circuit oxygen rebreather on the chest ----
  const RB = new THREE.Group(); CH.add(RB); RB.position.set(0.158, -0.055, 0); RB.rotation.z = -0.03;
  A(rbox(0.05, 0.30, 0.25, 0.012), coyD, -0.004, 0, 0, RB);                                    // backing pad
  { const o = [[-0.13,-0.13],[-0.13,0.09],[-0.1,0.145],[0.1,0.145],[0.13,0.09],[0.13,-0.13],[0.1,-0.155],[-0.1,-0.155]];
    const m = extrude(o, 0.085, shellM, 0, RB, 0.014); m.rotation.y = HP; m.position.x = 0.055;
    const n = extrude(o.map(([x,y]) => [x*0.78, y*0.72+0.02]), 0.02, shellD, 0, RB, 0.006); n.rotation.y = HP; n.position.x = 0.102; }
  for(const k of [-1,0,1]) A(rbox(0.008, 0.13, 0.014, 0.003), shellM, 0.113, 0.03, 0.05*k, RB);
  add(C(0.034, 0.016, 18), blk, 0.112, 0.085, 0, RB).rotation.z = HP; add(C(0.026, 0.02, 18), metal, 0.114, 0.085, 0, RB).rotation.z = HP;   // demand valve
  add(C(0.008, 0.026, 10), blk, 0.115, 0.085, 0, RB).rotation.z = HP;
  const bot = add(C(0.043, 0.2, 18), bottle, 0.062, -0.158, -0.012, RB); bot.rotation.x = HP;            // oxygen bottle
  add(ell(0.043, 0.043, 0.03, 16, 10), bottle, 0.062, -0.158, -0.112, RB); add(ell(0.043, 0.043, 0.03, 16, 10), bottle, 0.062, -0.158, 0.088, RB);
  add(C(0.014, 0.04, 10), metal, 0.062, -0.158, 0.13, RB).rotation.x = HP; add(C(0.021, 0.018, 10), blk, 0.062, -0.158, 0.153, RB).rotation.x = HP;
  for(const z of [-0.075, 0.05]) add(C(0.0455, 0.022, 18), blk, 0.062, -0.158, z, RB).rotation.x = HP;
  A(rbox(0.012, 0.03, 0.09, 0.003), team, 0.1, -0.095, 0, RB);
  A(tube([V(0.062, -0.158, 0.13), V(0.1, -0.13, 0.138), V(0.105, -0.05, 0.12), V(0.112, 0.05, 0.05), V(0.112, 0.08, 0.02)], 0.006, 24, 6), blk, 0, 0, 0, RB);
  { const g = add(C(0.022, 0.016, 14), blk, 0.095, -0.03, -0.112, RB); g.rotation.z = HP; const f = add(C(0.018, 0.003, 14), white, 0.104, -0.03, -0.112, RB); f.rotation.z = HP; A(rbox(0.002, 0.014, 0.003, 0.0005), orange, 0.106, -0.027, -0.112, RB); }
  root.updateMatrixWorld(true);
  for(const s of [-1,1]){ // straps from the case to the shoulder harness and round the waist
    A(rbox(0.02, 0.05, 0.036, 0.004), blk, 0.045, 0.135, 0.108*s, RB);
    const a = CH.worldToLocal(RB.localToWorld(V(0.03, 0.15, 0.108*s))), b = surf(0.108*s, 20, 0.012); strap(CH, a, b, 0.032, 0.006, web, V(1, 0.4, 0), 0.02);
  }
  // corrugated loop hoses up to the mouthpiece resting under the chin
  root.updateMatrixWorld(true);
  const mpc = V(0.182, 0.262, 0);
  for(const s of [-1,1]){
    const a = CH.worldToLocal(RB.localToWorld(V(0.06, 0.135, 0.066*s)));
    const cv = new THREE.CatmullRomCurve3([a, a.clone().add(V(0.0, 0.05, 0.004*s)), V(0.212, 0.205, 0.074*s), V(0.196, 0.254, 0.056*s), mpc.clone().add(V(0, 0, 0.026*s))]);
    add(new THREE.TubeGeometry(cv, 30, 0.0155, 10), hose, 0, 0, 0, CH);
    add(C(0.021, 0.02, 14), metal, a.x, a.y + 0.012, a.z, CH);
    for(let i=2;i<17;i++){ const t = i/18, m = add(new THREE.TorusGeometry(0.0165, 0.0036, 5, 12), hoseR, 0, 0, 0, CH); m.position.copy(cv.getPoint(t)); m.quaternion.setFromUnitVectors(V(0,0,1), cv.getTangent(t)); }
  }
  add(C(0.021, 0.058, 14), blk, mpc.x, mpc.y, 0, CH).rotation.x = HP;
  A(rbox(0.026, 0.024, 0.036, 0.005), hoseR, mpc.x + 0.014, mpc.y + 0.012, 0, CH); add(C(0.007, 0.02, 8), orange, mpc.x + 0.022, mpc.y - 0.012, 0, CH).rotation.z = HP;

  // ---- fins clipped across the back, blades up ----
  for(const s of [-1,1]){
    const F = new THREE.Group(); CH.add(F); F.position.set(bar.x - 0.062 - (s > 0 ? 0.0 : 0.0), -0.13, 0.068*s); F.rotation.set(0.19*s, 0, 0.03);
    const G = new THREE.Group(); F.add(G); G.rotation.y = -HP;                                       // local x = across, y = along the fin
    extrude([[-0.05,0.16],[0.05,0.16],[0.084,0.5],[0.074,0.54],[0.03,0.522],[-0.03,0.522],[-0.074,0.54],[-0.084,0.5]], 0.014, finM, 0, G, 0.003);
    for(const k of [-1,1]){ const r = strap(G, V(0.05*k, 0.13, 0), V(0.082*k, 0.505, 0), 0.03, 0.012, finD, V(1, 0, 0)); }
    for(const x of [-0.03, 0, 0.03]) strap(G, V(x*0.8, 0.2, 0.0), V(x*1.4, 0.48, 0.0), 0.022, 0.007, finD, V(1, 0, 0));
    extrude([[-0.044,0.0],[0.044,0.0],[0.054,0.07],[0.052,0.2],[0.03,0.225],[-0.03,0.225],[-0.052,0.2],[-0.054,0.07]], 0.066, finM, 0, G, 0.014);
    A(rbox(0.07, 0.012, 0.05, 0.004), blk, 0, 0.0, 0, G);                                              // open heel
    for(const y of [0.06, 0.12, 0.18]) A(rbox(0.07, 0.01, 0.072, 0.003), finD, 0, y, 0, G);
    const hs = add(new THREE.TorusGeometry(0.046, 0.006, 6, 14, Math.PI), blk, 0, 0.004, 0, G); hs.rotation.z = Math.PI; hs.scale.set(1, 0.9, 2);
    for(const k of [-1,1]) A(rbox(0.012, 0.028, 0.026, 0.003), metal, 0.05*k, 0.012, 0, G);
    A(rbox(0.13, 0.024, 0.018, 0.003), team, 0, 0.44, 0, G);
  }
  for(const y of [0.0, 0.1]){ A(rbox(0.1, 0.026, 0.012, 0.003), web, bar.x - 0.055, y, 0.142 + y*0.1, CH); A(rbox(0.1, 0.026, 0.012, 0.003), web, bar.x - 0.055, y, -0.142 - y*0.1, CH);
    A(rbox(0.01, 0.028, 0.30 + y*0.2, 0.003), web, bar.x - 0.102, y, 0, CH); A(rbox(0.012, 0.036, 0.04, 0.003), blk, bar.x - 0.106, y, 0, CH); }

  // ---- drop-leg holster (right), dive knife (left calf) ----
  { const T = J.r_thigh; for(const y of [-0.15, -0.25]) A(new THREE.CylinderGeometry(0.108, 0.103, 0.024, 20).scale(1, 1, 0.95), coyD, 0, y - 0.0, 0, T).scale.setScalar(y < -0.2 ? 0.94 : 1.01);
    A(rbox(0.09, 0.15, 0.02, 0.006), coy, 0.005, -0.19, 0.106, T); A(rbox(0.05, 0.16, 0.036, 0.008), blk, 0.01, -0.21, 0.128, T);
    A(rbox(0.034, 0.075, 0.028, 0.005), gunD, -0.012, -0.108, 0.128, T).rotation.z = -0.35; A(rbox(0.07, 0.024, 0.024, 0.004), gun, 0.015, -0.13, 0.128, T);
    strap(T, V(-0.0, -0.12, 0.108), V(-0.01, 0.03, 0.122), 0.036, 0.008, coyD, V(0, 0, 1), 0.02);
    const S = J.l_shin; for(const y of [-0.09, -0.185]) A(new THREE.CylinderGeometry(0.073, 0.069, 0.016, 18).scale(1, 1, 0.95), blk, -0.003, y, 0, S).scale.setScalar(y < -0.1 ? 0.92 : 1);
    A(rbox(0.036, 0.15, 0.016, 0.004), blk, 0.0, -0.15, -0.076, S); A(rbox(0.024, 0.09, 0.018, 0.005), orange, 0.0, -0.035, -0.078, S); A(rbox(0.044, 0.01, 0.022, 0.003), metal, 0, -0.078, -0.078, S); }

  // bungee sling from the receiver end plate to the right harness strap
  root.updateMatrixWorld(true);
  { const a = V(-0.012, -0.03, 0.0), b = toL(R, CH.localToWorld(surf(0.108, 14, 0.02))), m = a.clone().add(b).multiplyScalar(0.5); m.y -= 0.05;
    add(tube([a, m, b], 0.006, 20, 6), web, 0, 0, 0, R); add(new THREE.TorusGeometry(0.01, 0.0035, 6, 10), metal, a.x, a.y, a.z, R); }

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
