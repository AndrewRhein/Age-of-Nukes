// Russian designated marksman — same jointed base body as the US Marine (each group's origin is the real joint
// centre), kneeling with the left elbow braced on the raised knee behind an SVD: leafy hooded over-smock, canvas
// harness, greying beard and face paint. Axes: +X front, +Y up, +Z his right.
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
const FGX = 0.21, BUTT = -0.25, RI = [34, 40, 16];   // support-hand station, butt plate x on the rifle, index finger on the trigger
const BALL = 0.0275;
// ---------- skeleton: joints + pose (pure maths, no meshes) ----------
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
  // hand clamped on a fore-end: f = finger direction, n = palm normal, gc = gun axis point, half = gun half height
  function handClamp(gc, f, n, s, half){
    const Y = f.clone().normalize().negate(), Z = n.clone().multiplyScalar(-s); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(V(0, -0.066, -s*(0.017 + half)).applyMatrix4(m))); return m;
  }
  // foot rolled up on its ball: toe joint planted, heel raised by pitch
  function ballAnkle(tx, tz, yaw, pitch){ const q = qEuler(0, yaw, -pitch, 'YXZ');
    const a = V(tx, BALL, tz).sub(V(0.145, -0.068, 0).applyQuaternion(q)); return [a, q]; }
  // body attitude: right knee down, seated on the right heel, chest over the raised left knee
  J.hips.position.set(0.02, 0.37, 0);
  J.hips.rotation.set(-6*D, -12*D, -8*D);
  J.spine.rotation.set(-8*D, -4*D, -14*D);
  J.chest.rotation.set(-4*D, -4*D, -14*D);
  J.neck.rotation.set(34*D, 2*D, -32*D);
  setWQ(J.head, qEuler(15*D, 1*D, -5*D, 'YZX'));   // level gaze, cheek rolled on to the stock
  J.l_clavicle.rotation.set(0, -24*D, 0);
  J.r_clavicle.rotation.set(-12*D, -6*D, 0);
  // legs: left foot flat with the knee up, right shin along the ground with the toes curled under
  ik2(J.l_thigh, J.l_shin, V(0.46, 0.095, -0.09), V(0.5, 1, -0.10), LTH, LSH, -1);
  const [ra, rqf] = ballAnkle(-0.10, 0.13, -26*D, 78*D);
  ik2(J.r_thigh, J.r_shin, ra, V(1, -0.9, 0.55), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, rqf); J.r_toes.rotation.z = 78*D;
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [RI[0], RI[1]] : [40, 62], middle: s > 0 ? [76, 88] : [42, 66], ring: s > 0 ? [80, 88] : [44, 66], pinky: s > 0 ? [84, 86] : [46, 62]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = RI[2]*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 26)*D, 0, (s > 0 ? 34 : 30)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 34 : 24)*D, 0, 0);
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
  const RHinR = handInRifle(V(0.012, -0.102, 0), V(0.42, 0.91, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handClamp(V(FGX, -0.006, 0), V(0.75, 0.42, 0.52), V(0, 0.85, -0.5), -1, 0.028);
  // desired rifle: sight line through the right eye, butt landing in the right shoulder pocket
  const qR = qEuler(0, 2*D, -1*D, 'YZX');
  const EYE = J.head.localToWorld(V(0.095, 0.078, 0.032));
  const org = EYE.clone().sub(V(-0.12, 0.082, 0).applyQuaternion(qR));
  const LPOLE = V(-0.5, -1, -0.25), RPOLE = V(-0.1, -0.8, 1.0);
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, RPOLE, LUA, LFA, 1);   
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, LPOLE, LUA, LFA, 1);   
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
  id:'ru-svd', name:'SVD Marksman', nation:'Russia',
  role:'Designated marksman with SVD Dragunov, kneeling',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own camouflage texture: soft-edged blotches broken up with speckle. layers = [colour, count, size, stretch]
  function blotch(seed, base, layers, speck, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const px = (x, y, w, h) => { for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(Math.floor(x)+ox, Math.floor(y)+oy, w, h); };
    layers.forEach(([c, count, size, str]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a0 = r()*6.28, R0 = size*(0.6+r()*0.7);
        for(let y=-Math.ceil(R0);y<=R0;y++) for(let x=-Math.ceil(R0*str);x<=R0*str;x++){
          const an = Math.atan2(y, x/str), rr = Math.hypot(x/str, y), lim = R0*(0.62 + 0.24*Math.sin(3*an+a0) + 0.14*Math.sin(5*an+a0*2.3));
          if(rr < lim*(0.86 + r()*0.24)) px(cx+x, cy+y, 1, 1); } } });
    speck.forEach(([c, count]) => { g.fillStyle = c; for(let k=0;k<count;k++) px(r()*n, r()*n, 1+Math.floor(r()*2), 1+Math.floor(r()*2)); });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = blotch(23, '#58603a', [['#3b4526', 26, 11, 1.2], ['#6e5a38', 16, 8, 1.2]], [['#7b8150', 260], ['#262a1b', 200]], '#4b5432');     // dotted green trousers
  const smock = blotch(31, '#515c30', [['#39451f', 24, 13, 0.8], ['#75713c', 18, 9, 0.8], ['#5a4628', 14, 7, 0.9]], [['#272d18', 240], ['#868548', 160]], '#4a552c');
  const coy = paint(0x6b6644, sm()), coyD = paint(0x565236, sm()), web = paint(0x454229, sm());
  const od = paint(0x4a5030, sm()), slingM = paint(0x5d5838, sm()), scarf = paint(0x5f6440, sm());
  const skin = paint(0xb98462, sm({roughness:0.78})), skinD = paint(0x91634a, sm()), beard = paint(0x4d443b, sm()), beardG = paint(0x7d766c, sm());
  const fpG = paint(0x46552e, sm()), fpD = paint(0x2c3022, sm()), wood = paint(0x74482a, sm({roughness:0.6})), woodD = paint(0x5c351c, sm());
  const glove = paint(0x5a6040, sm()), gloveD = paint(0x3e432c, sm());
  const bootM = paint(0x2a2825, sm()), bootD = paint(0x1d1c1a, sm()), sole = M(0x171615, sm()), lace = M(0x35322b, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  const isCamo = m => m === uni || m === smock;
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
  // leaves: folded lance-shaped cloth leaves, merged a sprig at a time. each = {p, n (outward), d (direction), L, W}
  const lp = (hex) => paint(hex, {side:THREE.DoubleSide, flatShading:true, roughness:0.95});
  const LEAF = [lp(0x4a5a2a), lp(0x36451f), lp(0x6e7236), lp(0x7a5f34), lp(0x59682f)];
  let ls = 4711; const rr = () => (ls = (ls*16807) % 2147483647) / 2147483647;
  function sprig(parent, mat, list){
    const pos = [];
    for(const {p, n, d, L, W} of list){
      const N = n.clone().normalize(), Dr = d.clone().normalize(), S = new THREE.Vector3().crossVectors(N, Dr).normalize();
      const at = (u, v, w) => p.clone().addScaledVector(Dr, u*L).addScaledVector(S, v*W).addScaledVector(N, w*L);
      const b = at(0, 0, -0.10), m1 = at(0.35, 0, 0.20), m2 = at(0.7, 0, 0.27), t = at(1, 0, 0.18), l1 = at(0.32, 0.5, 0.06), r1 = at(0.32, -0.5, 0.06), l2 = at(0.68, 0.36, 0.15), r2 = at(0.68, -0.36, 0.15);
      for(const q of [[b,m1,l1],[b,r1,m1],[l1,m1,m2],[l1,m2,l2],[r1,m2,m1],[r1,r2,m2],[l2,m2,t],[r2,t,m2]]) for(const v of q) pos.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.computeVertexNormals();
    return add(g, mat, 0, 0, 0, parent);
  }
  // scatter count leaves over a surface: fn() returns [point, normal]; hang = preferred leaf direction
  function scatter(parent, count, fn, hang, size=1, per=7){
    const by = LEAF.map(() => []);
    for(let i=0;i<count;i++){ const [p, n] = fn(); const N = n.clone().normalize();
      const d = hang.clone().add(V(rr()-0.5, rr()-0.5, rr()-0.5).multiplyScalar(1.3)); d.sub(N.clone().multiplyScalar(d.dot(N)));
      const L = (0.05 + rr()*0.028)*size, k = Math.min(4, Math.floor(rr()*5.4)); by[k].push({p, n:N, d, L, W:L*(0.36 + rr()*0.14)}); }
    by.forEach((list, k) => { for(let i=0;i<list.length;i+=per) sprig(parent, LEAF[k], list.slice(i, i+per)); });
  }
  const lerpR = (prof, y) => { for(let i=0;i<prof.length-1;i++){ const [y0, r0] = prof[i], [y1, r1] = prof[i+1]; if(y >= y0 && y <= y1) return r0 + (r1-r0)*(y-y0)/(y1-y0); } return prof[prof.length-1][1]; };
  const onLathe = (prof, flat, y0, y1, a0, a1) => () => { const y = y0 + (y1-y0)*rr(), a = (a0 + (a1-a0)*rr())*D, r = lerpR(prof, y); return [V(r*flat*Math.cos(a), y, r*Math.sin(a)), V(Math.cos(a), 0.25, Math.sin(a))]; };
  const onArm = (s, prof, y0, y1, a0, a1) => () => { const y = y0 + (y1-y0)*rr(), a = (a0 + (a1-a0)*rr())*D, r = lerpR(prof, y), d = V(Math.sin(a), 0, s*Math.cos(a)); return [d.clone().multiplyScalar(r), d]; };

  // ---------- loose over-smock: blouse, long skirt, drawcord ----------
  A(lathe([[0.158,-0.075],[0.174,-0.06],[0.178,0.02],[0.183,0.10],[0.182,0.16],[0.172,0.205],[0.148,0.238],[0.11,0.268],[0.075,0.285]], 26).scale(0.68, 1, 1), smock, 0, 0, 0, CH);
  A(lathe([[0.198,-0.125],[0.202,-0.11],[0.196,-0.04],[0.182,0.03],[0.166,0.085]], 26).scale(0.74, 1, 1), smock, -0.012, 0, 0, H);
  A(lathe([[0.199,-0.132],[0.206,-0.126],[0.206,-0.112],[0.2,-0.106]], 26).scale(0.74, 1, 1), smock, -0.012, 0, 0, H);
  A(tube([V(0.128, 0.255, -0.05).multiplyScalar(0.86), V(0.1, 0.27, 0.0), V(0.128, 0.255, 0.05).multiplyScalar(0.86)], 0.004, 12, 5), od, 0, 0, 0, CH);
  // hood cowl gathered round the neck
  A(lathe([[0.066,0.25],[0.094,0.252],[0.104,0.272],[0.096,0.297],[0.078,0.306],[0.066,0.3]], 22).scale(0.92, 1, 1.02), smock, -0.008, 0, 0, CH);
  // ---------- canvas load-bearing harness over the smock ----------
  const BX = 0.129, BZ = 0.19;
  plate(crescent(0.114, 0.172, BX, BZ, 0, 359.9, 40), -0.062, -0.024, coyD, CH, 0.004);                 // belt round the ribs
  plate(crescent(BX-0.003, BZ-0.003, BX+0.004, BZ+0.004, 4, 356, 40), -0.047, -0.039, web, CH, 0.001);
  for(const s of [-1,1]){
    // shoulder strap laid on the smock: front of the belt, over the shoulder, down to the back of the belt
    const sp = [[0.108,-0.03],[0.107,0.06],[0.112,0.13],[0.110,0.175],[0.100,0.21],[0.080,0.242],[0.048,0.268],[0.0,0.285],[-0.048,0.268],[-0.080,0.242],[-0.100,0.21],[-0.110,0.175],[-0.112,0.13],[-0.107,0.06],[-0.108,-0.03]].map(([x, y]) => V(x, y, 0.092*s));
    strapPath(CH, sp, 0.034, 0.008, coyD, V(0, 0.08, 0.092*s));
    A(rbox(0.014, 0.026, 0.044, 0.003), metal, 0.116, 0.10, 0.092*s, CH);
    for(const tc of [80, 98, 116]){ const tt = s*tc; plate(crescent(BX-0.004, BZ-0.004, BX+0.007, BZ+0.007, tt-7.5, tt+7.5, 5), -0.06, -0.026, team, CH, 0.002); }
  }
  // SVD magazine pouches (canvas, two pockets each) on the right front and left rear, canteen, first-aid pouch
  for(const th of [22, 46]){ onEll(A(rbox(0.042, 0.115, 0.074, 0.009), coy, 0, 0, 0, CH), BX, BZ, th, -0.03, 0.022);
    onEll(A(rbox(0.048, 0.042, 0.079, 0.006), coyD, 0, 0, 0, CH), BX, BZ, th, 0.012, 0.024);
    onEll(A(rbox(0.006, 0.034, 0.016, 0.002), web, 0, 0, 0, CH), BX, BZ, th, -0.012, 0.047); onEll(add(C(0.005, 0.005, 8), metal, 0, 0, 0, CH), BX, BZ, th, -0.02, 0.051).rotation.z = Math.PI/2; }
  for(const th of [212, 238]){ onEll(A(rbox(0.042, 0.11, 0.07, 0.009), coy, 0, 0, 0, CH), BX, BZ, th, -0.05, 0.022); onEll(A(rbox(0.048, 0.04, 0.075, 0.006), coyD, 0, 0, 0, CH), BX, BZ, th, -0.01, 0.024);
    onEll(A(rbox(0.006, 0.032, 0.016, 0.002), web, 0, 0, 0, CH), BX, BZ, th, -0.032, 0.047); }
  { const ct = onEll(A(lathe([[0,-0.062],[0.038,-0.06],[0.044,-0.05],[0.044,0.03],[0.034,0.05],[0.016,0.056],[0,0.057]], 16), od, 0, 0, 0, CH), BX, BZ, 150, -0.045, 0.034); ct.scale.set(0.72, 1, 1.05);
    onEll(add(C(0.014, 0.02, 12), blk, 0, 0, 0, CH), BX, BZ, 150, 0.018, 0.034); onEll(A(rbox(0.07, 0.014, 0.1, 0.003), web, 0, 0, 0, CH), BX, BZ, 150, -0.04, 0.032); }
  onEll(A(rbox(0.045, 0.075, 0.09, 0.01), coyD, 0, 0, 0, CH), BX, BZ, 180, -0.045, 0.022); onEll(A(rbox(0.006, 0.03, 0.03, 0.002), mats.red, 0, 0, 0, CH), BX, BZ, 180, -0.045, 0.045);
  // leaves over back, shoulders, flanks and skirt (kept clear of the butt pocket)
  const cp0 = [[-0.075,0.158],[-0.06,0.174],[0.02,0.178],[0.10,0.183],[0.16,0.182],[0.205,0.172],[0.238,0.148],[0.268,0.11]];
  scatter(CH, 95, onLathe(cp0, 0.68, 0.015, 0.262, 112, 248), V(0, -1, 0), 1.15);
  scatter(CH, 26, onLathe(cp0, 0.68, 0.0, 0.17, 262, 338), V(0, -1, 0), 1.05);
  scatter(CH, 16, onLathe(cp0, 0.68, 0.03, 0.13, 20, 95), V(0, -1, 0), 1.0);
  scatter(CH, 14, onLathe(cp0, 0.68, 0.205, 0.255, 275, 330), V(0.6, -0.6, 0), 1.0);
  const hp0 = [[-0.125,0.198],[-0.11,0.202],[-0.04,0.196],[0.03,0.182],[0.085,0.166]];
  scatter(H, 62, onLathe(hp0, 0.74, -0.12, 0.07, 70, 290), V(0, -1, 0), 1.15);

  // =====================================================================
  // NECK, HEAD and HOOD
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), scarf, 0, 0, 0, NK);
  for(const [y, r] of [[-0.012, 0.068], [0.014, 0.067], [0.038, 0.064]]) A(new THREE.TorusGeometry(r, 0.0125, 8, 22), scarf, 0, y, 0, NK).rotation.set(Math.PI/2 + 0.08, 0, 0);   // net scarf
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.071, 0.074, 0.063, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  // greying full beard, moustache
  A(ell(0.073, 0.05, 0.067, 20, 12), beard, 0.025, 0.004, 0, HD); A(ell(0.031, 0.027, 0.036, 14, 10), beard, 0.081, -0.008, 0, HD);
  A(ell(0.012, 0.0075, 0.03, 12, 8), beardG, 0.103, 0.026, 0, HD); A(ell(0.008, 0.013, 0.02, 10, 8), beard, 0.104, -0.008, 0, HD);
  A(rbox(0.008, 0.005, 0.026, 0.002), skinD, 0.108, 0.0155, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.021, 0.015, 0.023, 10, 8), skin, 0.074, 0.057, 0.043*s, HD);           // cheekbones
    A(ell(0.0075, 0.0065, 0.0125, 12, 8), M(0xe0d8c8, sm({roughness:0.4})), 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0052, 0.0052, 10, 8), M(0x4a3a24, sm({roughness:0.3})), 0.1015, 0.081, 0.030*s, HD);
    A(ell(0.0022, 0.0026, 0.0026, 8, 6), blk, 0.1045, 0.081, 0.030*s, HD);
    A(ell(0.009, 0.0055, 0.0155, 10, 6), skinD, 0.097, 0.0885, 0.031*s, HD).rotation.x = 0.14*s;       // heavy lids
    A(ell(0.0075, 0.0035, 0.0135, 10, 6), skinD, 0.0955, 0.0725, 0.031*s, HD);
    A(ell(0.005, 0.004, 0.018, 10, 6), beardG, 0.1045, 0.1025, 0.031*s, HD).rotation.x = 0.1*s;       // bushy brows
    // face paint: broken green and dark bars
    for(const [th, w, m] of [[1.79, 0.010, fpG], [2.0, 0.008, fpD]]) { const pts = []; for(let i=0;i<=5;i++){ const ph = s*(26 + i*6)*D; pts.push(V(0.008 + 0.0985*Math.sin(th - i*0.03)*Math.cos(ph) + 0.003*(1-i/5), 0.088 + 0.112*Math.cos(th - i*0.03), 0.0795*Math.sin(th - i*0.03)*Math.sin(ph) + 0.003*s)); }
      A(tube(pts, w*0.45, 10, 5), m, 0, 0, 0, HD); }
  }
  A(ell(0.028, 0.015, 0.064, 14, 8), skin, 0.086, 0.099, 0, HD);                   // brow ridge
  A(ell(0.019, 0.028, 0.0115, 10, 8), skin, 0.101, 0.061, 0, HD).rotation.z = -0.3; // nose
  A(ell(0.0135, 0.0125, 0.0155, 10, 8), skin, 0.112, 0.043, 0, HD); A(ell(0.006, 0.02, 0.0085, 8, 6), fpG, 0.1115, 0.062, 0, HD).rotation.z = -0.3;
  // ---------- smock hood: crown pulled to the brow, drape down past the cheeks to the shoulders ----------
  const hc = V(0.002, 0.098, 0), ha = 0.122, hb = 0.126, hcz = 0.103;
  const thB = ph => 1.36 + 0.24*(1 - Math.cos(ph))/2;                                // brow line, lower at the back
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  const PF = 57*D, wob = (ph, v) => 1 + 0.022*Math.sin(ph*7 + 1.3)*v;
  function drape(ph, v){ const a = hpt(ph, thB(ph)); const y1 = -0.075 - 0.02*Math.cos(ph), y = a.y + (y1 - a.y)*v;     // v 0 = brow line, 1 = shoulder
    const sq = 1 - 0.16*Math.sin(v*Math.PI*0.8), fl = 1 + 0.10*v*v; const k = sq*fl*wob(ph, v); return V(hc.x + (a.x - hc.x)*k - 0.012*v, y, a.z*k); }
  function sheet(fn, nu, nv){ const pos = [], idx = []; for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++){ const p = fn(j/nu, i/nv); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const a = i*(nu+1)+j, b = a+1, c = a+nu+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return cuv(g); }
  const hoodM = smock.clone(); hoodM.side = THREE.DoubleSide; hoodM.userData = smock.userData;
  add(sheet((u, v) => hpt(u*Math.PI*2, Math.max(1e-4, v*thB(u*Math.PI*2))), 40, 12), hoodM, 0, 0, 0, HD);
  add(sheet((u, v) => drape(PF + u*(Math.PI*2 - 2*PF), v), 34, 9), hoodM, 0, 0, 0, HD);
  // turned hem round the face, with drawcord toggles
  const hem = []; for(let i=8;i>=0;i--) hem.push(drape(PF, i/8)); for(let i=1;i<12;i++) { const ph = PF - i/12*2*PF; hem.push(hpt(ph, thB(ph), 1.012)); } for(let i=0;i<=8;i++) hem.push(drape(-PF, i/8));
  A(tube(hem, 0.0065, 70, 6), smock, 0, 0, 0, HD);
  for(const s of [-1,1]){ const p = drape(s*PF, 0.92); rod(HD, p, p.clone().add(V(0.012, -0.05, 0)), 0.0022, od, 6); add(C(0.006, 0.016, 8), blk, p.x + 0.01, p.y - 0.04, p.z, HD); }
  // team band round the hood
  { const pts = []; for(let i=0;i<=30;i++){ const ph = (34 + i/30*292)*D; pts.push(hpt(ph, thB(ph) - 0.22, 1.015)); }
    for(let i=0;i<30;i++){ const mid = pts[i].clone().add(pts[i+1]).multiplyScalar(0.5); strap(HD, pts[i], pts[i+1], 0.024, 0.006, team, mid.sub(hc), 0.004); } }
  // leaves on the crown and down the back of the hood
  const nrmH = p => p.clone().sub(hc).setY((p.y - hc.y)*0.9 + 0.02);
  scatter(HD, 46, () => { const ph = rr()*Math.PI*2, p = hpt(ph, 0.12 + rr()*0.85, 1.0); return [p, nrmH(p)]; }, V(-0.35, -0.8, 0), 1.0);
  scatter(HD, 48, () => { const p = drape((74 + rr()*212)*D, 0.08 + rr()*0.8); return [p, V(p.x - hc.x, 0.02, p.z)]; }, V(-0.2, -1, 0), 1.05);
  scatter(HD, 9, () => { const p = hpt((rr()-0.5)*1.5, 1.05 + rr()*0.2, 1.0); return [p, nrmH(p)]; }, V(0.5, -0.4, 0), 0.7);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), smock, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
    // upper arm
    A(ell(0.058, 0.072, 0.056, 16, 12), smock, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.055, 0.046, 16, [[0.058,-0.11],[0.053,-0.2]]).scale(1, 1, 0.95), smock, 0, 0, 0, UA);
    onLimb(A(new THREE.CylinderGeometry(0.061, 0.061, 0.036, 20, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), smock, 0, 0, 0, UA), s, -90, -0.262, 0.04);       // elbow patch
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
    // forearm
    A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), smock, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), smock, 0, -0.238, 0, FAr);      // cuff
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), smock, 0, 0, 0, FAr), s, -30, -0.238, 0.041);   // cuff tab
    onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.238, 0.046).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
    A(new THREE.TorusGeometry(0.0395, 0.005, 6, 18), smock, 0, -0.214, 0, FAr).rotation.x = Math.PI/2;       // elastic gather
    scatter(CL, 14, () => { const x = (rr()-0.5)*0.07, z = (0.035 + rr()*0.1)*s, q = Math.sqrt(Math.max(0, 1 - (x/0.05)**2 - ((z - 0.08*s)/0.085)**2)); return [V(x - 0.012, 0.035*q, z), V(x*6, 1, 0.3*s)]; }, V(-0.3, 0, s), 1.0);
    scatter(UA, 22, onArm(s, [[-0.18,0.056],[-0.11,0.058],[0.02,0.058]], -0.17, 0.015, s > 0 ? -95 : -95, 60), V(0, -1, 0), 1.0);
    scatter(UA, 9, onArm(s, [[-0.29,0.047],[-0.23,0.051]], -0.285, -0.235, -80, 40), V(0, -1, 0), 0.9);
    scatter(FAr, 20, onArm(s, [[-0.19,0.039],[-0.14,0.042],[-0.06,0.047],[0,0.044]], -0.18, -0.02, -100, 45), V(0, -1, 0), 0.85);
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
    A(new THREE.CylinderGeometry(0.0685, 0.0665, 0.022, 20).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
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
  // a few leaves tied to the thighs and shins
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_';
    scatter(J[p+'thigh'], 20, onArm(s, [[-0.34,0.069],[-0.22,0.082],[-0.09,0.09],[0,0.088]], -0.33, -0.08, -110, 100), V(0, -1, 0), 1.0);
    scatter(J[p+'shin'], 9, onArm(s, [[-0.2,0.054],[-0.1,0.06]], -0.19, -0.1, -120, 40), V(0, -1, 0), 0.85); }

  // =====================================================================
  // SVD: 7.62x54R semi-automatic marksman rifle, 1.22 m (bore on y = 0, origin above the pistol grip)
  // =====================================================================
  const R = J.rifle, HZ = Math.PI/2;
  // skeleton stock with thumbhole, one piece of laminate
  { const s = new THREE.Shape([[0.054,-0.036],[0.0,-0.014],[-0.06,-0.013],[-0.246,-0.03],[-0.246,-0.148],[-0.222,-0.152],[-0.052,-0.182],[-0.03,-0.184],[0.0,-0.172],[0.008,-0.162],[0.026,-0.11],[0.05,-0.062]].map(p => new THREE.Vector2(p[0], p[1])));
    s.holes.push(new THREE.Path([[0.006,-0.052],[-0.034,-0.146],[-0.052,-0.152],[-0.195,-0.126],[-0.204,-0.116],[-0.2,-0.082],[-0.185,-0.066],[-0.06,-0.044],[-0.012,-0.04]].map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.022, bevelEnabled:true, bevelThickness:0.005, bevelSize:0.004, bevelSegments:2}); g.translate(0, 0, -0.011); A(g, wood, 0, 0, 0, R); }
  A(rbox(0.014, 0.124, 0.036, 0.005), rub, -0.254, -0.089, 0, R); A(rbox(0.006, 0.118, 0.035, 0.002), metal, -0.245, -0.089, 0, R);
  A(rbox(0.13, 0.03, 0.036, 0.01), M(0x2b2621, sm({roughness:0.8})), -0.145, -0.012, 0, R).rotation.z = 0.08;             // clip-on cheek rest
  for(const x of [-0.18, -0.11]) A(rbox(0.012, 0.04, 0.038, 0.003), metal, x, -0.028, 0, R).rotation.z = 0.08;
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.026, 0.003, 0.002, 0.0008), woodD, 0.012 - i*0.009, -0.09 - i*0.02, 0.0165*s, R).rotation.z = 0.4;   // grip grooves
  // milled receiver, ribbed cover, controls
  extrude([[-0.012,0.014],[-0.012,-0.02],[0.03,-0.04],[0.19,-0.04],[0.196,-0.02],[0.196,0.014]], 0.034, gun, 0, R, 0.004);
  extrude([[-0.012,0.01],[0.0,0.027],[0.15,0.027],[0.156,0.01]], 0.03, gun, 0, R, 0.006);
  for(let i=0;i<6;i++) A(rbox(0.005, 0.005, 0.028, 0.001), gunD, 0.014 + i*0.022, 0.027, 0, R);
  A(rbox(0.05, 0.022, 0.032, 0.003), gun, 0.175, 0.014, 0, R); A(rbox(0.03, 0.012, 0.018, 0.002), gunD, 0.176, 0.028, 0, R); A(rbox(0.05, 0.004, 0.014, 0.001), gunD, 0.168, 0.036, 0, R).rotation.z = 0.12;   // rear sight
  A(rbox(0.07, 0.014, 0.003, 0.001), gunD, 0.1, 0.006, 0.0175, R); rod(R, V(0.115, 0.008, 0.016), V(0.118, 0.012, 0.043), 0.005, metal, 8);
  A(rbox(0.09, 0.009, 0.003, 0.001), metal, 0.055, -0.014, 0.0185, R).rotation.z = 0.12; add(C(0.0085, 0.004, 12), metal, 0.014, -0.018, 0.0185, R).rotation.x = HZ;
  for(const s of [-1,1]) for(const x of [0.05, 0.082, 0.18]) add(C(0.0033, 0.003, 8), metal, x, -0.03, 0.0175*s, R).rotation.x = HZ;
  extrude([[0.096,-0.036],[0.172,-0.036],[0.178,-0.08],[0.188,-0.122],[0.118,-0.132],[0.106,-0.085]], 0.026, gunD, 0, R, 0.004);     // 10-round magazine
  A(rbox(0.078, 0.007, 0.03, 0.002), gun, 0.153, -0.128, 0, R).rotation.z = 0.14;
  for(const s of [-1,1]) for(const x of [0.122, 0.14, 0.158]) A(rbox(0.004, 0.066, 0.003, 0.001), gun, x, -0.08, 0.0132*s, R).rotation.z = 0.12;
  A(rbox(0.044, 0.005, 0.012, 0.002), gun, 0.072, -0.078, 0, R); A(rbox(0.005, 0.042, 0.012, 0.002), gun, 0.094, -0.059, 0, R); A(rbox(0.005, 0.026, 0.007, 0.0015), metal, 0.072, -0.054, 0, R).rotation.z = 0.25;
  // two-piece laminate handguard with cooling slots
  extrude([[0.196,0.022],[0.196,-0.024],[0.215,-0.03],[0.4,-0.022],[0.425,-0.014],[0.425,0.024],[0.4,0.03],[0.23,0.031]], 0.046, wood, 0, R, 0.009);
  for(const s of [-1,1]){ for(let i=0;i<2;i++) for(let j=0;j<3;j++) A(rbox(0.045, 0.006, 0.003, 0.001), gunD, 0.262 + j*0.056, 0.014 - i*0.014, 0.0225*s, R); A(rbox(0.2, 0.002, 0.003, 0.0008), woodD, 0.31, -0.008, 0.0226*s, R); }
  A(rbox(0.016, 0.05, 0.044, 0.004), gun, 0.43, 0.004, 0, R); A(rbox(0.01, 0.052, 0.048, 0.004), gun, 0.2, 0.0, 0, R);
  // long thin barrel, gas tube and block, front sight, slotted flash hider
  add(cyl(0.0085, 0.0105, 0.41, 12), gun, 0.635, 0, 0, R).rotation.z = -HZ; add(C(0.0085, 0.1, 12), gun, 0.485, 0.024, 0, R).rotation.z = HZ;
  A(rbox(0.05, 0.05, 0.024, 0.004), gun, 0.555, 0.012, 0, R); add(C(0.01, 0.018, 10), metal, 0.587, 0.024, 0, R).rotation.z = HZ;
  A(rbox(0.034, 0.024, 0.022, 0.003), gun, 0.8, 0.006, 0, R); A(rbox(0.018, 0.022, 0.012, 0.002), gun, 0.8, 0.026, 0, R); add(C(0.0018, 0.022, 6), metal, 0.8, 0.046, 0, R);
  const sr = add(new THREE.TorusGeometry(0.0115, 0.002, 6, 16), gun, 0.8, 0.046, 0, R); sr.rotation.y = HZ;
  add(lathe([[0,0],[0.013,0],[0.0135,0.012],[0.0135,0.095],[0.0155,0.105],[0.0155,0.12],[0.008,0.122],[0.006,0.116],[0,0.116]], 16), gun, 0.955, 0, 0, R).rotation.z = HZ;
  R.children[R.children.length-1].position.x = 0.835; R.children[R.children.length-1].rotation.z = -HZ;
  for(let i=0;i<5;i++) A(rbox(0.055, 0.0045, 0.0045, 0.001), blk, 0.89, 0.0128*Math.cos(i*72*D), 0.0128*Math.sin(i*72*D), R);
  // camouflage wrap and a few leaves on the barrel
  for(const x of [0.63, 0.648, 0.666, 0.70, 0.718]) add(C(0.0135, 0.021, 10), smock, x, 0, 0, R).rotation.set(0, 0.12, HZ);
  scatter(R, 16, () => { const a = rr()*6.28, d = V(0, Math.cos(a), Math.sin(a)); return [d.clone().multiplyScalar(0.0125).setX(0.625 + rr()*0.1), d]; }, V(-0.8, -0.5, 0), 0.75);
  // PSO-1 telescopic sight on its left-side rail (tube axis y = 0.082, on the eye line)
  A(rbox(0.1, 0.018, 0.008, 0.002), gun, 0.06, -0.01, -0.02, R); A(rbox(0.07, 0.062, 0.009, 0.003), gunD, 0.06, 0.02, -0.027, R); A(rbox(0.06, 0.03, 0.022, 0.004), gunD, 0.06, 0.056, -0.014, R);
  rod(R, V(0.045, -0.012, -0.03), V(0.085, -0.018, -0.034), 0.0045, metal, 8);
  add(C(0.0165, 0.2, 18), gunD, 0.065, 0.082, 0, R).rotation.z = HZ; A(rbox(0.06, 0.036, 0.036, 0.007), gunD, 0.06, 0.082, 0, R);
  add(lathe([[0,0],[0.0225,0],[0.0225,0.07],[0.0165,0.085],[0,0.085]], 18), gunD, 0.245, 0.082, 0, R).rotation.z = HZ; add(C(0.0195, 0.002, 16), glassM, 0.2455, 0.082, 0, R).rotation.z = HZ; 
  for(const x of [0.185, 0.235]) add(C(0.0236, 0.006, 18), gun, x, 0.082, 0, R).rotation.z = HZ;
  add(lathe([[0,0],[0.0215,0],[0.0195,0.012],[0.0205,0.024],[0.0185,0.036],[0.0195,0.046],[0.017,0.052],[0,0.052]], 16), rub, -0.082, 0.082, 0, R).rotation.z = -HZ;                         // rubber eyecup
  add(C(0.0145, 0.022, 14), gunD, 0.055, 0.11, 0, R); add(C(0.0155, 0.006, 14), metal, 0.055, 0.118, 0, R); add(C(0.0125, 0.02, 14), gunD, 0.055, 0.082, 0.026, R).rotation.x = HZ; add(C(0.0135, 0.005, 14), metal, 0.055, 0.082, 0.034, R).rotation.x = HZ;
  add(C(0.0085, 0.034, 12), gunD, 0.1, 0.064, -0.014, R).rotation.z = HZ;                                 // reticle lamp battery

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
  // SLING: body loop over the left shoulder / under the right arm, short straps out to the rifle
  // =====================================================================
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.118, 0.15, -0.075), V(0.107, 0.205, -0.085), V(0.074, 0.25, -0.095), V(0.0, 0.29, -0.095), V(-0.074, 0.25, -0.095), V(-0.112, 0.205, -0.08), V(-0.128, 0.15, -0.045), V(-0.132, 0.1, 0.01), V(-0.118, 0.07, 0.08), V(-0.078, 0.05, 0.15), V(0.0, 0.04, 0.188), V(0.072, 0.04, 0.156)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.03, 0.004, slingM, sc);
  const ladder = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
  strap(R, V(0.004, -0.03, -0.018), fL, 0.024, 0.004, slingM, V(0, 0.4, -1), 0.02);
  strap(R, V(-0.21, -0.145, 0), rL, 0.024, 0.004, slingM, V(0, 0, -1), 0.02);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
