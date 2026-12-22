// North Korean rifleman — Type 88 with the under-barrel helical magazine, advancing with the weapon at the
// waist. Built on the shared jointed base figure (THREE.Group bones). Axes: +X front, +Y up, +Z his right.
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
const SUPX = 0.285;                                          // where the left hand cups the helical magazine
const HMY = -0.068, HMR = 0.039;                             // helical magazine axis height and radius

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
  // body attitude: bladed advance, left foot leading, knees bent, chest turned to his right, eyes front
  J.hips.position.set(0, 0.892, 0);
  J.hips.rotation.set(0, -16*D, -4*D, 'YZX');
  J.spine.rotation.set(0, -9*D, -5*D);
  J.chest.rotation.set(0, -11*D, -4*D);
  J.neck.rotation.set(0, 14*D, 5*D);
  J.head.rotation.set(0, 17*D, 6*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.095, -0.11), V(1, 0, -0.08), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.25, 0.095, 0.16), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 2*D, 0)); setWQ(J.r_foot, qEuler(0, -34*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index: [42, 72], middle: [76, 88], ring: [80, 88], pinky: [84, 86]} : {index: [30, 52], middle: [32, 55], ring: [34, 55], pinky: [36, 52]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 22*D;
    if(s < 0){ J.l_thumb.rotation.set(-26*D, 0, 46*D, 'ZXY'); J.l_thumb2.rotation.set(-34*D, 0, 0); continue; }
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
  // hand pose in rifle coordinates from finger direction F, palm normal N and the point the palm presses on
  function handAt(gc, F, N, s, lift){
    const Y = F.clone().normalize().negate(), Z = N.clone().multiplyScalar(-s);
    Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z);
    m.setPosition(gc.clone().sub(V(0.004, -0.066, -s*lift).applyMatrix4(m))); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handAt(V(SUPX, HMY, 0), V(0.62, 0.12, 0.77), V(0, 1, -0.12), -1, 0.018 + HMR);
  // desired rifle: level at the waist in front of the right ribs, muzzle to the front
  const qR = qEuler(0, 5*D, -2*D, 'YZX');
  const org = J.chest.localToWorld(V(0.245, -0.055, 0.115)).sub(V(0.028, -0.108, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-1.0, -0.3, 0.9), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.15, -0.9, -1.0), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'kp-guard', nation:'North Korea', name:'KPA Rifleman (Type 88)',
  role:'Rifleman advancing with a Type 88 and high-capacity helical magazine',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // older plain cloth: khaki-brown wool-cotton, greener canvas webbing, brown leather
  const uni = paint(0x857650, sm()), uniD = paint(0x6b5e3e, sm()), cover = uni;
  const coy = paint(0x6a7048, sm()), coyD = paint(0x535839, sm()), web = paint(0x8f8560, sm()), od = paint(0x4d5335, sm());
  const lea = paint(0x6b4527, sm({roughness:0.6})), leaD = paint(0x4c301c, sm()), blanket = paint(0x7b6a55, sm());
  const helm = paint(0x55603a, sm({roughness:0.7})), wood = paint(0x7d4520, sm({roughness:0.55}));
  const skin = paint(0xc4926a, sm({roughness:0.78})), skinD = paint(0x99694a, sm()), brow = M(0x17130f, sm());
  const lip = paint(0xa06a50, sm());
  const glove = skin, gloveD = skinD;
  const bootM = paint(0x4f3a2a, sm()), bootD = paint(0x3a2a1f, sm()), sole = M(0x201c19, sm()), lace = M(0x8a7a5a, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3c3e, sm({roughness:0.45})), gunD = M(0x26282a, sm({roughness:0.6}));
  const metal = M(0x6a6d6f, sm({roughness:0.4})), brass = mats.brass;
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
  for(const y of [-0.05, 0.01]) add(C(0.006, 0.004, 10), brass, 0.133, y, 0.006, H).rotation.z = Math.PI/2;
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
  // buttoned-up stand-and-fall collar with plain red tabs
  A(lathe([[0.06,0.25],[0.072,0.256],[0.07,0.3],[0.066,0.312],[0.058,0.31]], 20).scale(0.86, 1, 0.98), uni, -0.002, 0, 0, CH);
  A(lathe([[0.066,0.312],[0.073,0.309],[0.088,0.272],[0.084,0.268],[0.07,0.29]], 20).scale(0.86, 1, 0.98), uniD, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const t = A(rbox(0.005, 0.022, 0.04, 0.0015), mats.red, 0.0655, 0.288, 0.027*s, CH); t.rotation.set(0, -0.42*s, 0.36, 'YXZ'); }
  // tunic front: fly, brass buttons, two flapped breast pockets
  onEll(A(rbox(0.008, 0.1, 0.03, 0.003), uni, 0, 0, 0, CH), 0.114, 0.173, 0, 0.17, -0.002).rotation.z = 0.12;
  for(const y of [0.14, 0.185, 0.225]) onEll(add(C(0.0065, 0.006, 10), brass, 0, 0, 0, CH), 0.114 - Math.max(0, y-0.18)*0.35, 0.173, 0, y, 0.004).rotation.z = Math.PI/2;
  for(const s of [-1,1]){ onEll(A(rbox(0.01, 0.07, 0.058, 0.004), uni, 0, 0, 0, CH), 0.114, 0.173, 24*s, 0.115, 0.006);
    onEll(A(rbox(0.012, 0.026, 0.064, 0.003), uniD, 0, 0, 0, CH), 0.114, 0.173, 24*s, 0.152, 0.008);
    onEll(add(C(0.006, 0.006, 8), brass, 0, 0, 0, CH), 0.114, 0.173, 24*s, 0.146, 0.016).rotation.z = Math.PI/2;
    A(rbox(0.055, 0.008, 0.075, 0.003), uniD, -0.004, 0.247, 0.128*s, CH).rotation.x = 0.55*s; }                              // shoulder boards
  // round hand grenades clipped to the shoulder straps
  for(const [y, z] of [[0.165, 0.098], [0.1, -0.105]]){ A(ell(0.018, 0.026, 0.018, 10, 8), od, 0.135, y, z, CH); add(C(0.007, 0.02, 8), metal, 0.135, y+0.034, z, CH); A(rbox(0.006, 0.036, 0.007, 0.002), metal, 0.15, y+0.016, z, CH); }
  // tunic hem pockets with flaps and buttons
  for(const s of [-1,1]){ const q = onEll(A(rbox(0.01, 0.034, 0.085, 0.004), uniD, 0, 0, 0, H), 0.128, 0.182, 48*s, 0.006, -0.007); q.rotation.x = 0.06*s; onEll(add(C(0.006, 0.006, 8), brass, 0, 0, 0, H), 0.128, 0.182, 48*s, -0.004, 0.0).rotation.z = Math.PI/2; }
  // leather waist belt with plain brass plate, belt kit
  A(lathe([[0.158,-0.012],[0.167,-0.01],[0.167,0.03],[0.158,0.032]], 24).scale(0.71, 1, 1), lea, 0, 0, 0, SP);
  A(rbox(0.01, 0.046, 0.06, 0.003), brass, 0.121, 0.01, 0, SP); A(rbox(0.004, 0.032, 0.044, 0.002), metal, 0.127, 0.01, 0, SP);
  { const bt = (th, y, out, g, m) => onEll(A(g, m, 0, 0, 0, SP), 0.118, 0.167, th, y, out);
    bt(150, -0.03, 0.03, ell(0.034, 0.062, 0.05, 14, 10), coy); bt(150, 0.034, 0.03, C(0.016, 0.024, 10), blk); bt(150, -0.02, 0.031, ell(0.037, 0.007, 0.053, 14, 6), web);   // canteen
    bt(150, -0.03, 0.031, ell(0.037, 0.065, 0.009, 12, 12), web); for(const a of [-20, 20, 60, 100, -60, -100, 180]) bt(a, 0.01, 0.0, rbox(0.006, 0.054, 0.016, 0.002), uniD);
    bt(-128, -0.05, 0.03, rbox(0.055, 0.13, 0.1, 0.012), coy); bt(-128, 0.0, 0.032, rbox(0.06, 0.045, 0.106, 0.008), coyD);   // gas-mask satchel
    for(const dz of [-6, 6]) bt(-128 + dz, -0.03, 0.062, rbox(0.006, 0.06, 0.012, 0.002), web); }
  // canvas chest rig: panel, three long rifle-magazine pouches, end pouches, crossed shoulder straps
  plate(crescent(0.104, 0.162, 0.12, 0.18, -78, 78, 16), -0.085, 0.062, coyD, CH, 0.005);
  for(const zc of [-0.068, 0, 0.068]){ const th = Math.asin(zc/0.18)/D;
    onEll(A(rbox(0.04, 0.15, 0.06, 0.01), coy, 0, 0, 0, CH), 0.12, 0.18, th, -0.014, 0.014);
    onEll(A(rbox(0.045, 0.045, 0.065, 0.007), coyD, 0, 0, 0, CH), 0.12, 0.18, th, 0.046, 0.015);
    onEll(A(rbox(0.004, 0.045, 0.014, 0.0015), web, 0, 0, 0, CH), 0.12, 0.18, th, 0.018, 0.037);
    onEll(add(C(0.007, 0.014, 8), wood, 0, 0, 0, CH), 0.12, 0.18, th, 0.012, 0.039).rotation.x = Math.PI/2; }                   // toggle
  for(const th of [-50, -66, 50, 66]){ onEll(A(rbox(0.036, 0.075, 0.042, 0.01), coy, 0, 0, 0, CH), 0.12, 0.18, th, -0.03, 0.012);
    onEll(A(rbox(0.04, 0.025, 0.046, 0.005), coyD, 0, 0, 0, CH), 0.12, 0.18, th, 0.008, 0.013); }
  plate(crescent(0.108, 0.166, 0.12, 0.178, 78, 282, 18), -0.045, -0.015, web, CH, 0.003);
  for(const s of [-1,1]) strapPath(CH, [V(0.128, 0.055, 0.095*s), V(0.124, 0.14, 0.1*s), V(0.1, 0.215, 0.1*s), V(0.05, 0.268, 0.1*s), V(-0.01, 0.282, 0.098*s), V(-0.07, 0.262, 0.09*s), V(-0.112, 0.2, 0.075*s), V(-0.122, 0.1, 0.05*s)], 0.034, 0.006, web, V(0, 0.12, 0.05*s));
  for(const s of [-1,1]) for(const [x, y, rz] of [[0.133, 0.09, 0.05], [0.122, 0.175, 0.3]]) A(rbox(0.006, 0.022, 0.04, 0.002), metal, x, y, 0.097*s, CH).rotation.z = rz;   // strap adjusters
  for(const th of [-50, -66, 50, 66]) onEll(add(C(0.006, 0.012, 8), wood, 0, 0, 0, CH), 0.12, 0.18, th, -0.002, 0.034).rotation.x = Math.PI/2;
  // canvas rucksack: bag, drawcord lid, two pockets, leather straps, horseshoe blanket roll, spare helical magazine beneath
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.118, 0.055, 0);
  A(rbox(0.1, 0.23, 0.205, 0.03), coy, -0.045, -0.005, 0, PK); A(rbox(0.112, 0.05, 0.19, 0.016), coyD, -0.05, 0.1, 0, PK);
  for(const s of [-1,1]){ A(rbox(0.04, 0.1, 0.08, 0.014), coy, -0.105, -0.05, 0.048*s, PK); A(rbox(0.044, 0.034, 0.086, 0.008), coyD, -0.107, -0.008, 0.048*s, PK);
    A(rbox(0.005, 0.045, 0.014, 0.002), lea, -0.13, -0.025, 0.048*s, PK); A(rbox(0.007, 0.012, 0.018, 0.002), brass, -0.131, -0.04, 0.048*s, PK);
    A(rbox(0.005, 0.075, 0.014, 0.002), lea, -0.106, 0.07, 0.048*s, PK); }
  // mess tin on the lid and a short spade strapped down the middle of the bag
  A(rbox(0.05, 0.028, 0.085, 0.01), od, -0.065, 0.135, 0, PK); A(rbox(0.056, 0.006, 0.09, 0.002), metal, -0.065, 0.142, 0, PK); A(rbox(0.06, 0.036, 0.012, 0.002), lea, -0.065, 0.136, 0, PK);
  rod(PK, V(-0.112, 0.09, 0), V(-0.112, -0.05, 0), 0.008, wood, 10); A(rbox(0.012, 0.075, 0.06, 0.004), metal, -0.131, -0.075, 0, PK); A(rbox(0.022, 0.012, 0.022, 0.003), lea, -0.11, 0.03, 0, PK); A(rbox(0.012, 0.012, 0.045, 0.004), wood, -0.112, 0.092, 0, PK);
  const roll = [V(-0.045, -0.1, -0.122), V(-0.045, 0.02, -0.125), V(-0.045, 0.115, -0.098), V(-0.045, 0.152, 0), V(-0.045, 0.115, 0.098), V(-0.045, 0.02, 0.125), V(-0.045, -0.1, 0.122)];
  A(tube(roll, 0.032, 36, 12), blanket, 0, 0, 0, PK);
  for(const s of [-1,1]){ A(new THREE.CylinderGeometry(0.02, 0.0325, 0.012, 12), blanket, -0.045, -0.105, 0.122*s, PK).rotation.x = Math.PI;
    for(const [y, z, rx] of [[-0.05, 0.124, 0], [0.06, 0.119, -0.35], [0.142, 0.05, -1.2]]) A(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 14), lea, -0.045, y, z*s, PK).rotation.x = rx*s; }
  add(C(0.034, 0.25, 16), gun, -0.055, -0.145, 0, PK).rotation.x = Math.PI/2;
  for(const z of [-0.115, -0.04, 0.04, 0.115]) add(C(0.0365, 0.012, 16), gunD, -0.055, -0.145, z, PK).rotation.x = Math.PI/2;
  for(const s of [-1,1]) add(C(0.038, 0.016, 16), lea, -0.055, -0.145, 0.075*s, PK).rotation.x = Math.PI/2;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.02, 0.032, 14, 10), skin, 0.068, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.034, 0.024, 0.032, 14, 10), skin, 0.046, 0.057, 0.036*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(ell(0.007, 0.0045, 0.019, 10, 6), lip, 0.0925, 0.0215, 0, HD); A(ell(0.008, 0.005, 0.016, 10, 6), lip, 0.0915, 0.014, 0, HD); A(rbox(0.003, 0.0018, 0.034, 0.0006), brow, 0.0985, 0.0178, 0, HD);                  // mouth
  // open eyes: white, dark iris, upper lid
  for(const s of [-1,1]){
    A(ell(0.007, 0.0075, 0.0135, 10, 8), M(0xe9e3d8, sm({roughness:0.4})), 0.0945, 0.077, 0.031*s, HD);
    A(ell(0.003, 0.0062, 0.0062, 10, 8), M(0x1d1612, sm({roughness:0.3})), 0.1, 0.077, 0.031*s, HD);
    A(rbox(0.008, 0.005, 0.03, 0.002), skinD, 0.098, 0.0855, 0.031*s, HD).rotation.x = 0.12*s;
    A(rbox(0.006, 0.003, 0.024, 0.001), skinD, 0.097, 0.0685, 0.031*s, HD);
  }
  // older, thinner face: hollow cheeks, bags under the eyes, greying temples
  for(const s of [-1,1]){ A(ell(0.014, 0.017, 0.006, 10, 8), skinD, 0.05, 0.024, 0.0575*s, HD); A(ell(0.004, 0.0035, 0.012, 8, 6), skinD, 0.0945, 0.066, 0.031*s, HD);
    A(ell(0.02, 0.02, 0.004, 10, 8), M(0x55504a, sm()), 0.012, 0.086, 0.0775*s, HD); }
  // ---------- helmet (older pressed-steel dome with a flared skirt) ----------
  const hc = V(0.004, 0.108, 0), ha = 0.137, hb = 0.142, hcz = 0.121;
  const thMax = ph => 1.74 - 0.19*Math.cos(ph) + 0.03*Math.pow(Math.sin(ph), 2);
  const flare = th => { const t = Math.min(1, Math.max(0, (th - 1.22)/0.5)); return 1 + 0.13*t*t; };
  const hpt = (ph, th, k=1) => { k *= flare(th); return V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hmO = helm.clone(); hmO.side = THREE.DoubleSide; hmO.userData = helm.userData;
  add(cuv(shell(1, 0)), hmO, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0055, 72, 6, true), od, 0, 0, 0, HD);
  // painted team band right round the dome, liner rivets, crown vent
  { const pts = []; for(let j=0;j<40;j++) pts.push(hpt(j/40*Math.PI*2, 1.12, 1.004)); 
    for(let j=0;j<40;j++) strap(HD, pts[j], pts[(j+1)%40], 0.024, 0.005, team, pts[j].clone().add(pts[(j+1)%40]).multiplyScalar(0.5).sub(hc), 0.003); }
  for(const a of [30, 90, 150, 210, 270, 330]){ const p = hpt(a*D, 1.36, 1.01); const b = add(C(0.006, 0.006, 10), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  // leather chinstrap with buckle
  for(const s of [-1,1]){ const fr = hpt(s*82*D, thMax(s*82*D) - 0.05, 0.97), jn = V(0.03, 0.02, 0.078*s), ch = V(0.066, -0.026, 0.03*s);
    strap(HD, fr, jn, 0.013, 0.004, lea, V(0.1, 0, s), 0.006); strap(HD, jn, ch, 0.013, 0.004, lea, V(0.3, -0.6, s), 0.006); }
  A(ell(0.024, 0.008, 0.036, 12, 8), lea, 0.072, -0.028, 0, HD); A(rbox(0.014, 0.018, 0.006, 0.002), brass, 0.03, 0.02, -0.081, HD);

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
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);       // elbow patch
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
    // forearm
    A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), uni, 0, -0.238, 0, FAr);      // cuff
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.238, 0.041);   // cuff tab
    onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.238, 0.046).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
    A(new THREE.CylinderGeometry(0.0425, 0.0425, 0.006, 16), uniD, 0, -0.2, 0, FAr);
    for(const y of [-0.215, -0.232]) onLimb(add(C(0.005, 0.005, 8), brass, 0, 0, 0, FAr), s, 0, y, 0.0415).rotation.z = Math.PI/2;
    // bare hand and wrist
    A(new THREE.CylinderGeometry(0.03, 0.031, 0.05, 14).scale(1, 1, 0.82), glove, 0, 0.004, 0, HA); // gauntlet
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.003, 0.012, 0.012, 0.0012), skinD, 0, -0.022, 0.0105*s, J[p+'thumb2']);
  }

  // =====================================================================
  // LEGS and BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    // baggy breeches gathered at the knee, slash pocket, side seam, sewn knee patch
    A(capsule(LTH, 0.09, 0.066, 18, [[0.1,-0.10],[0.106,-0.2],[0.092,-0.31]]).scale(0.96, 1, 1.02), uni, 0, 0, 0, TH);
    onLimb(A(rbox(0.012, 0.085, 0.012, 0.004), uniD, 0, 0, 0, TH), s, 62, -0.07, 0.094);
    limbSeam(TH, s, 0, [[-0.04, 0.094], [-0.12, 0.104], [-0.2, 0.108], [-0.31, 0.094], [-0.4, 0.07]], 0.006, 0.004, uniD);
    A(ell(0.022, 0.062, 0.05, 14, 10), uniD, 0.05, -0.03, 0, SH);                    // padded knee patch
    for(const z of [-0.035, 0.035]) A(rbox(0.004, 0.07, 0.004, 0.0015), uni, 0.066, -0.03, z, SH);
    A(capsule(0.245, 0.066, 0.05, 16, [[0.066,-0.06],[0.058,-0.15]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.125, 0, SH);
    // canvas gaiter over the boot top: three leather straps with buckles, side lacing strip
    A(lathe([[0.0004,-0.375],[0.057,-0.37],[0.055,-0.31],[0.058,-0.22],[0.066,-0.15],[0.066,-0.125],[0.0004,-0.124]], 18).scale(1.1, 1, 1), coy, 0, 0, 0, SH);
    A(lathe([[0.064,-0.142],[0.069,-0.14],[0.069,-0.122],[0.063,-0.12]], 18).scale(1.1, 1, 1), coyD, 0, 0, 0, SH);
    for(const [y, r] of [[-0.165, 0.066], [-0.24, 0.0585], [-0.33, 0.057]]){ A(new THREE.CylinderGeometry(r, r, 0.016, 18).scale(1.1, 1, 1), lea, 0, y, 0, SH);
      onLimb(A(rbox(0.007, 0.024, 0.02, 0.002), brass, 0, 0, 0, SH), s, 10, y, r + 0.002); }
    onLimb(A(rbox(0.006, 0.2, 0.012, 0.002), coyD, 0, 0, 0, SH), s, -12, -0.25, 0.058);
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.36],[0.0004,-0.355]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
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
  // TYPE 88 (parented to the right hand through the 'rifle' joint): bore on y = 0, stock folded over the top
  // =====================================================================
  const R = J.rifle;
  const cx = (r, h, n, x, y, z, m) => { const o = add(C(r, h, n), m, x, y, z, R); o.rotation.z = Math.PI/2; return o; };
  extrude([[-0.045,0.012],[-0.045,-0.034],[-0.03,-0.046],[0.215,-0.046],[0.215,0.012]], 0.032, gun, 0, R, 0.003);          // stamped receiver
  extrude([[-0.045,0.01],[-0.045,0.03],[-0.032,0.042],[0.165,0.042],[0.175,0.034],[0.175,0.01]], 0.029, gunD, 0, R, 0.008); // dust cover
  for(let i=0;i<5;i++) A(rbox(0.006, 0.03, 0.031, 0.002), gun, -0.01 + i*0.036, 0.024, 0, R);                              // cover ribs
  for(const s of [-1,1]){ for(const [x,y] of [[-0.03,-0.02],[0.0,-0.034],[0.19,-0.03],[0.2,-0.01],[0.085,-0.034]]) add(C(0.0035, 0.003, 8), metal, x, y, 0.0165*s, R).rotation.x = Math.PI/2;
    A(rbox(0.05, 0.016, 0.002, 0.0008), gunD, 0.14, -0.028, 0.0165*s, R); }
  A(rbox(0.095, 0.01, 0.004, 0.0015), metal, 0.05, 0.0, 0.018, R).rotation.z = 0.06;                                      // selector lever
  A(rbox(0.055, 0.014, 0.003, 0.001), metal, 0.125, 0.014, 0.0155, R); rod(R, V(0.15, 0.012, 0.014), V(0.156, 0.016, 0.038), 0.0045, metal, 8);  // bolt, charging handle
  extrude([[0.02,-0.044],[0.062,-0.044],[0.054,-0.08],[0.036,-0.16],[-0.004,-0.162],[0.004,-0.12],[0.01,-0.08]], 0.029, wood, 0, R, 0.006); // pistol grip
  A(rbox(0.062, 0.004, 0.012, 0.0015), gun, 0.084, -0.08, 0, R); A(rbox(0.004, 0.036, 0.012, 0.0015), gun, 0.114, -0.063, 0, R); A(rbox(0.005, 0.026, 0.006, 0.0015), gunD, 0.076, -0.06, 0, R).rotation.z = 0.25;
  // furniture, gas tube, rear sight
  extrude([[0.215,-0.022],[0.215,0.014],[0.38,0.012],[0.386,-0.018],[0.3,-0.027]], 0.044, wood, 0, R, 0.008);
  extrude([[0.232,0.016],[0.232,0.046],[0.24,0.052],[0.365,0.048],[0.37,0.016]], 0.034, wood, 0, R, 0.009);
  for(const s of [-1,1]) for(const x of [0.27, 0.31, 0.35]) A(rbox(0.026, 0.006, 0.003, 0.001), gunD, x, 0.0, 0.0215*s, R);
  A(rbox(0.055, 0.03, 0.026, 0.004), gunD, 0.205, 0.03, 0, R); A(rbox(0.05, 0.006, 0.014, 0.002), gun, 0.195, 0.052, 0, R).rotation.z = 0.12; A(rbox(0.006, 0.014, 0.02, 0.002), gunD, 0.172, 0.054, 0, R);
  A(rbox(0.016, 0.05, 0.036, 0.004), gunD, 0.388, 0.01, 0, R);
  cx(0.0095, 0.07, 12, 0.41, 0.032, 0, gun); extrude([[0.42,-0.014],[0.42,0.044],[0.436,0.044],[0.462,0.012],[0.462,-0.014]], 0.022, gunD, 0, R, 0.004); // gas block
  cx(0.0085, 0.26, 12, 0.49, 0, 0, gun);
  extrude([[0.545,-0.014],[0.545,0.02],[0.552,0.066],[0.566,0.066],[0.578,0.02],[0.578,-0.014]], 0.02, gunD, 0, R, 0.003); add(new THREE.TorusGeometry(0.011, 0.003, 6, 14), gunD, 0.559, 0.07, 0, R).rotation.y = Math.PI/2;
  add(C(0.002, 0.02, 6), metal, 0.559, 0.068, 0, R); cx(0.003, 0.2, 6, 0.5, -0.016, 0, metal);                             // front post, cleaning rod
  cx(0.0135, 0.07, 14, 0.645, 0, 0, gunD); cx(0.0155, 0.012, 14, 0.618, 0, 0, gun); for(const x of [0.64, 0.655, 0.67]) cx(0.0145, 0.004, 14, x, 0, 0, metal);  // muzzle brake
  // stock folded forward over the receiver: hinge, two struts, curved butt frame
  cx(0.001, 0.001, 6, 0, 0, 0, gunD); A(rbox(0.024, 0.05, 0.04, 0.004), gunD, -0.05, 0.012, 0, R); add(C(0.008, 0.052, 10), metal, -0.05, 0.03, 0, R).rotation.x = Math.PI/2;
  for(const s of [-1,1]) strap(R, V(-0.05, 0.03, 0.0225*s), V(0.232, 0.068, 0.0225*s), 0.006, 0.013, gun, V(0, 1, 0), 0.01);
  A(rbox(0.014, 0.016, 0.052, 0.004), gunD, 0.232, 0.07, 0, R); A(rbox(0.012, 0.012, 0.05, 0.003), gunD, 0.09, 0.05, 0, R);
  // HELICAL MAGAZINE: long drum under the barrel, ribbed, feed tower into the mag well, front clamp to the barrel
  cx(HMR, 0.33, 24, 0.305, HMY, 0, fdeM()); function fdeM(){ return paint(0x4a4d4a, sm({roughness:0.55})); }
  for(let i=0;i<7;i++) cx(HMR + 0.0018, 0.007, 24, 0.165 + i*0.0465, HMY, 0, gun);
  cx(HMR + 0.004, 0.022, 24, 0.148, HMY, 0, gunD); cx(HMR + 0.004, 0.02, 24, 0.462, HMY, 0, gunD); cx(0.026, 0.012, 16, 0.476, HMY, 0, gun); cx(0.01, 0.014, 6, 0.484, HMY, 0, metal);
  A(rbox(0.03, 0.006, 0.008, 0.002), metal, 0.478, HMY, 0.012, R);
  extrude([[0.122,-0.036],[0.178,-0.036],[0.182,-0.07],[0.17,-0.1],[0.13,-0.1],[0.12,-0.07]], 0.03, gunD, 0, R, 0.004);
  A(rbox(0.018, 0.05, 0.014, 0.003), gunD, 0.45, -0.028, 0, R); A(rbox(0.024, 0.014, 0.026, 0.003), gun, 0.45, -0.012, 0, R);
  for(const s of [-1,1]) A(rbox(0.27, 0.005, 0.004, 0.001), gunD, 0.305, HMY + 0.018, 0.0352*s, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.20,1.17], spine:[1.22,1.15], chest:[1.26,1.18], neck:[1.06,1.06], clavicle:[1.25,1.5],
    upperarm:[1.2,1.2], forearm:[1.14,1.14], thigh:[1.18,1.18], shin:[1.14,1.14], foot:[1.06,1.10], toes:[1.06,1.10]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.34*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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
  // SLING: body loop over left shoulder / under right arm (chest), short straps on the rifle
  // =====================================================================
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.137, 0.13, -0.075), V(0.118, 0.21, -0.105), V(0.05, 0.276, -0.122), V(-0.01, 0.292, -0.12), V(-0.08, 0.262, -0.1), V(-0.122, 0.19, -0.06), V(-0.13, 0.09, 0.02), V(-0.115, 0.05, 0.10), V(-0.06, 0.03, 0.163), V(0.0, 0.015, 0.186), V(0.07, 0.01, 0.17)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));
  strapPath(CH, new THREE.CatmullRomCurve3(sl).getPoints(26), 0.026, 0.005, lea, sc);
  root.updateMatrixWorld(true);
  const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
  strap(R, V(0.235, -0.005, -0.026), fL, 0.022, 0.005, lea, V(0, 0, -1), 0.01);
  strap(R, V(-0.04, -0.02, -0.02), rL, 0.022, 0.005, lea, V(0, 0, -1), 0.01);
  for(const [x, y, z] of [[0.235, -0.005, -0.025], [-0.04, -0.02, -0.02]]) A(rbox(0.018, 0.024, 0.01, 0.003), metal, x, y, z, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
