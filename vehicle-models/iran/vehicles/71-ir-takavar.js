// Iranian naval commando (Takavar): green beret pulled down to the right, darker woodland camouflage, slim dark plate carrier, waterproof
// pack with swim fins strapped over it, drop-leg pistol; short AK with a silencer, held at the shoulder in a crouched advance.
// Same jointed base figure (origin of each group on the real joint centre). Axes: +X front, +Y up, +Z his right.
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
const FGX = 0.315, BUTT = -0.25, RI = [6, 4, 38];    // support-hand station, butt plate x on the rifle, index finger pose
const BALL = 0.036;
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
  // body attitude: crouched advance, torso pitched forward over bent knees, cheek down on the stock
  J.hips.position.set(0, 0.815, 0);
  J.hips.rotation.set(0, -10*D, -9*D);
  J.spine.rotation.set(-4*D, -4*D, -9*D);
  J.chest.rotation.set(0, -4*D, -6*D);
  J.neck.rotation.set(32*D, 2*D, -44*D);
  setWQ(J.head, qEuler(16*D, 1*D, -5*D, 'YZX'));   // level gaze, cheek rolled on to the stock
  J.l_clavicle.rotation.set(4*D, -32*D, 0);
  J.r_clavicle.rotation.set(-12*D, -6*D, 0);
  // legs: long step, left foot flat in front, right foot pushing off its ball behind
  ik2(J.l_thigh, J.l_shin, V(0.33, 0.095, -0.12), V(1, 0.2, -0.18), LTH, LSH, -1);
  const [ra, rqf] = ballAnkle(-0.30, 0.15, -14*D, 38*D);
  ik2(J.r_thigh, J.r_shin, ra, V(1, 0, 0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 4*D, 0)); setWQ(J.r_foot, rqf); J.r_toes.rotation.z = 38*D;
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
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handClamp(V(FGX, -0.004, 0), V(0.55, 0.42, 0.72), V(0, 0.88, -0.48), -1, 0.036);
  // desired rifle: sight line through the right eye, butt landing in the right shoulder pocket
  const qR = qEuler(0, 2*D, -2*D, 'YZX');
  const EYE = J.head.localToWorld(V(0.095, 0.078, 0.032));
  const org = EYE.clone().sub(V(-0.145, 0.098, 0).applyQuaternion(qR));
  const LPOLE = V(0.1, -1, -0.75), RPOLE = V(-0.15, -0.8, 1.0);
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
  id:'ir-takavar', name:'Iranian Naval Commando', nation:'Iran',
  role:'Takavar naval commando: short AK with silencer, green beret',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // blotched desert camouflage: soft-edged irregular patches, drawn as overlapping discs
  function blotch(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ let x = r()*n, y = r()*n, a = r()*6.28; const m = 4 + Math.floor(r()*5);
        for(let j=0;j<m;j++){ const q = size*(0.5+r()*0.7);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.arc(x+ox, y+oy, q, 0, 6.3); g.fill(); }
          a += (r()-0.5)*1.6; x += Math.cos(a)*size*0.9; y += Math.sin(a)*size*0.9; } } });
    return canvasMat(cv, preview);
  }
  function canvasMat(cv, preview){
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = blotch(41, '#5c6440', [['#36432b', 17, 12], ['#6f5637', 12, 9], ['#25271f', 9, 6]], '#4b5437');             // darker woodland camouflage
  const cover = blotch(29, '#c4ab80', [['#ad9064', 9, 12], ['#86673f', 5, 7]], '#b59b70');                 // helmet cover: plain desert tan with a few brown patches
  const shem = uni;
  const coy = paint(0x34382a, sm()), coyD = paint(0x282b21, sm()), web = paint(0x3d4131, sm());
  const od = paint(0x5b5b3a, sm());
  const skin = paint(0xb07a55, sm({roughness:0.78})), skinD = paint(0x8d5c41, sm()), brow = M(0x211a16, sm()), beard = paint(0x2f2621, sm());
  const glove = paint(0x2b2c28, sm()), gloveD = paint(0x1e1f1c, sm());
  const bootM = paint(0x2e2b27, sm()), bootD = paint(0x211f1c, sm()), sole = M(0x28231f, sm()), lace = M(0x3a2d22, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3d3b, sm({roughness:0.5})), gunD = M(0x252726, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x74777a, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const lg = paint(0x687250, sm()), lgD = paint(0x4a5239, sm()), lgL = paint(0x87906b, sm()), yel = M(0xc9a02c, sm());
  const pack = paint(0x7d6c48, sm()), packD = paint(0x65563a, sm());                       // canvas packs
  const team = mats.team;

  const ivory = paint(0xd2cab8, sm()), dark = paint(0x33312d, sm());
  const wood = paint(0x80502f, sm({roughness:0.6})), woodD = paint(0x5c3821, sm()), bake = paint(0x5d3824, sm({roughness:0.6})), bakeD = paint(0x4a2c1d, sm()), magM = M(0x2f3132, sm({roughness:0.5}));
  const gunS = M(0x3a3d3b, sm({roughness:0.5, side:THREE.DoubleSide}));
  const poly = M(0x2b2c2b, sm({roughness:0.75}));
  const tanM = paint(0x4a4d3c, sm()), slingM = paint(0x20211d, sm()), fin = M(0x1a1c1e, sm({roughness:0.7})), finD = M(0x101112, sm({roughness:0.8}));
  const felt = paint(0x24502c, sm({roughness:0.95})), leather = paint(0x1d1c1a, sm()), feltD = paint(0x1a3a20, sm());

  // ---------- geometry helpers ----------
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const isCamo = m => m === uni || m === shem || m === cover;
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

  // cloth laid out in checks: nu x nv checks, point f(u, v) with u, v from 0 to 1
  function checked(nu, nv, f, sub=2){ const U = nu*sub, W = nv*sub, pos = [], uv = [], idx = [];
    for(let j=0;j<=W;j++) for(let i=0;i<=U;i++){ const p = f(i/U, j/W); pos.push(p.x, p.y, p.z); uv.push(i/sub/8, j/sub/8); }
    for(let j=0;j<W;j++) for(let i=0;i<U;i++){ const a = j*(U+1)+i, b = a+1, c = a+U+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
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

  // ---------- low-profile plate carrier with an open-top magazine placard ----------
  const FA = [0.116, 0.176], FO = [0.150, 0.190], BA = [0.116, 0.176], BO = [0.146, 0.189];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -46, 46, 14), -0.105, 0.135, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.004, FO[1]-0.004, -30, 30, 10), 0.13, 0.182, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 134, 226, 14), -0.105, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 148, 212, 10), 0.165, 0.212, coy, CH, 0.008);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 42 : -138, t1 = s > 0 ? 138 : -42;
    for(const y of [-0.098, -0.05, -0.002]) plate(crescent(0.114, 0.174, 0.125, 0.187, t0, t1, 14), y, y+0.04, coyD, CH, 0.004);   // three-band elastic cummerbund
    plate(crescent(0.123, 0.185, 0.13, 0.193, s > 0 ? 66 : -118, s > 0 ? 118 : -66, 10), 0.002, 0.024, team, CH, 0.002);        // one slim team-colour stripe
    const st = A(new THREE.TorusGeometry(0.128, 0.008, 8, 22, Math.PI), coy, 0.0, 0.155, 0.1*s, CH); st.scale.set(1.02, 1, 2.6);
    A(rbox(0.02, 0.026, 0.044, 0.004), web, 0.13, 0.196, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.018, 0.03, 0.044, 0.004), web, -0.128, 0.206, 0.1*s, CH).rotation.z = 0.6;
  }
  for(const y of [0.05, 0.084]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -40, 40, 12), y, y+0.022, web, CH, 0.002);
  // placard: four rifle magazines standing proud of an elastic sleeve
  plate(crescent(FO[0]-0.004, FO[1]-0.004, FO[0]+0.026, FO[1]+0.014, -34, 34, 12), -0.105, -0.02, coyD, CH, 0.006);
  plate(crescent(FO[0]+0.02, FO[1]+0.008, FO[0]+0.029, FO[1]+0.017, -33, 33, 12), -0.045, -0.03, web, CH, 0.002);
  for(const th of [-24, -8, 8, 24]){
    onEll(A(rbox(0.022, 0.12, 0.034, 0.004), blk, 0, 0, 0, CH), FO[0], FO[1], th, -0.022, 0.014);
    onEll(A(rbox(0.026, 0.012, 0.038, 0.003), gunD, 0, 0, 0, CH), FO[0], FO[1], th, 0.038, 0.014);
    onEll(A(rbox(0.004, 0.05, 0.006, 0.0015), gunD, 0, 0, 0, CH), FO[0], FO[1], th, 0.004, 0.0255);
    onEll(A(rbox(0.004, 0.05, 0.012, 0.0015), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.072, 0.029);
  }
  // blank velcro panel, chest light, PTT box on the left strap
  onEll(A(rbox(0.006, 0.03, 0.1, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.112, 0.006);
  onEll(A(rbox(0.022, 0.036, 0.034, 0.006), blk, 0, 0, 0, CH), FO[0], FO[1], -36, 0.112, 0.012);
  onEll(add(C(0.011, 0.012, 12), gunD, 0, 0, 0, CH), FO[0], FO[1], -36, 0.112, 0.026).rotation.z = Math.PI/2;
  // left side: two stun grenades and a folded pouch; right side: dressing pouch and tourniquet
  const onS = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), 0.126, 0.188, th, y, out), onB = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), BO[0], BO[1], th, y, out);
  for(const th of [-56, -70]){ onS(rbox(0.046, 0.05, 0.046, 0.008), coyD, th, -0.075, 0.022); onS(C(0.017, 0.1, 6), metal, th, -0.04, 0.024); onS(C(0.01, 0.022, 10), gunD, th, 0.02, 0.024); onS(rbox(0.006, 0.05, 0.01, 0.002), gunD, th, 0.0, 0.043); }
  onS(rbox(0.05, 0.1, 0.08, 0.012), coy, 62, -0.066, 0.024); onS(rbox(0.008, 0.06, 0.026, 0.003), web, 62, -0.066, 0.05); onS(rbox(0.004, 0.014, 0.03, 0.002), mats.red, 62, -0.03, 0.0495);
  onS(rbox(0.034, 0.07, 0.09, 0.01), coy, 90, -0.07, 0.016); onS(rbox(0.008, 0.016, 0.094, 0.003), web, 90, -0.055, 0.034);
  A(rbox(0.02, 0.066, 0.028, 0.006), blk, 0.138, 0.18, 0.13, CH).rotation.z = -0.5;
  // back: slim waterproof pack with a roll-top closure and a pair of short swim fins strapped over it
  { const pk = new THREE.Group(); CH.add(pk); pk.position.set(-BO[0], 0.02, 0);
    A(rbox(0.075, 0.27, 0.2, 0.026), coy, -0.036, 0, 0, pk); A(rbox(0.05, 0.035, 0.205, 0.014), coyD, -0.036, 0.148, 0, pk); for(const s of [-1,1]) A(rbox(0.014, 0.05, 0.012, 0.003), blk, -0.036, 0.13, 0.104*s, pk);
    for(const s of [-1,1]){ const f = new THREE.Group(); pk.add(f); f.position.set(s > 0 ? -0.09 : -0.106, 0.035, 0.05*s); f.rotation.x = -0.2*s;          // foot pocket down, blade up
      const blade = extrude([[-0.042,-0.04],[0.042,-0.04],[0.062,0.09],[0.074,0.25],[0.062,0.262],[0.02,0.236],[-0.02,0.236],[-0.062,0.262],[-0.074,0.25],[-0.062,0.09]], 0.009, fin, 0, f, 0.003); blade.rotation.y = Math.PI/2;
      for(const z of [-1, 1]) rod(f, V(-0.004, -0.06, 0.04*z), V(-0.004, 0.24, 0.07*z), 0.0075, finD, 8, 0.0045); for(const z of [-0.018, 0.018]) A(rbox(0.004, 0.2, 0.006, 0.0015), finD, -0.008, 0.09, z, f);
      A(rbox(0.04, 0.17, 0.084, 0.018), fin, -0.004, -0.105, 0, f); A(ell(0.021, 0.034, 0.043, 12, 8), fin, -0.004, -0.02, 0, f); A(rbox(0.03, 0.012, 0.068, 0.005), finD, -0.004, -0.19, 0, f);
      A(tube([V(0, -0.16, 0.043), V(-0.004, -0.215, 0.034), V(-0.006, -0.234, 0), V(-0.004, -0.215, -0.034), V(0, -0.16, -0.043)], 0.006, 14, 6), finD, 0, 0, 0, f); }
    for(const y of [-0.075, 0.075]){ A(rbox(0.006, 0.022, 0.23, 0.002), web, -0.122, y, 0, pk); for(const s of [-1,1]){ A(rbox(0.1, 0.022, 0.006, 0.002), web, -0.075, y, 0.114*s, pk); } A(rbox(0.012, 0.03, 0.036, 0.003), blk, -0.126, y, 0.02, pk); }
  }
  const radio = onEll(A(rbox(0.05, 0.11, 0.07, 0.01), coyD, 0, 0, 0, CH), 0.126, 0.188, -128, -0.045, 0.026);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.036, 0.05, 0.056, 0.005), gunD, 0.0, 0.066, 0, rg);
  add(C(0.0065, 0.016, 8), blk, 0, 0.098, 0.014, rg);
  rod(rg, V(0, 0.09, -0.014), V(-0.01, 0.23, -0.014), 0.0055, blk, 8, 0.004);
  A(tube([V(-0.11, 0.06, -0.15), V(-0.115, 0.18, -0.12), V(-0.02, 0.292, -0.1), V(0.09, 0.262, -0.098), V(0.136, 0.17, -0.09)], 0.0038, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.018, 0.034, 0.03, 0.005), blk, 0.142, 0.16, -0.09, CH).rotation.z = -0.4;
  // jacket collar hood rolled behind the neck
  A(ell(0.046, 0.036, 0.088, 16, 10), uni, -0.09, 0.256, 0, CH);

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
    A(rbox(0.012, 0.009, 0.036, 0.002), brow, 0.107, 0.105, 0.031*s, HD).rotation.x = 0.1*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.008, 0.03, 0.003), skinD, 0.103, 0.012, 0, HD);                  // mouth
  for(const s of [-1,1]){ A(ell(0.007, 0.0075, 0.013, 10, 8), M(0xe9e2d4, sm()), 0.1, 0.082, 0.031*s, HD);        // eyes
    A(ell(0.004, 0.006, 0.006, 8, 6), M(0x2a211b, sm()), 0.1055, 0.082, 0.031*s, HD); }
  const stub = paint(0x7a5640, sm({roughness:0.95}));
  // short stubble and moustache
  A(ell(0.076, 0.06, 0.07, 20, 14), stub, 0.028, 0.008, 0, HD); A(ell(0.028, 0.023, 0.032, 12, 8), stub, 0.078, -0.012, 0, HD);
  for(const s of [-1,1]){ A(ell(0.01, 0.009, 0.02, 10, 6), beard, 0.101, 0.026, 0.015*s, HD).rotation.x = 0.35*s; A(ell(0.02, 0.04, 0.008, 10, 8), stub, 0.018, 0.05, 0.074*s, HD); }
  // ---------- green beret, headset with a boom microphone ----------
  const DS = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.userData = m.userData; return c; };
  // ring surface: rings listed bottom to top, P(ph, ring) -> point
  function surf(rings, P, nP=40){ const pos = [], idx = [];
    rings.forEach(r => { for(let j=0;j<=nP;j++){ const p = P(j/nP*Math.PI*2, r); pos.push(p.x, p.y, p.z); } });
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // soft beret: leather band, crown pulled down to one side (side = +1 his right), plain round badge and team band
  function beret(HD, side, felt, edge, o){
    const P = (ph, r) => { const k = r[0], h = r[1], f = Math.min(1, h/0.06), w = Math.max(0, side*Math.sin(ph))*Math.min(1, k);
      const lift = o.lift*f*Math.min(1, k)*Math.pow(Math.max(0, Math.cos(ph + side*0.5)), 2);
      return V(0.004 + 0.106*k*Math.cos(ph) - 0.012*f*k*(Math.cos(ph) < 0 ? 1 : 0), 0.119 + 0.010*Math.cos(ph)*Math.min(1, k) + h*1.07 + lift - o.drop*w*f, 0.0885*k*Math.sin(ph) + side*o.flop*w*f); };
    A(surf([[0.97,-0.002],[1.02,0.02],[1.12,0.03],[1.24,0.044],[1.25,0.056],[1.16,0.069],[0.92,0.08],[0.6,0.086],[0.3,0.088],[0.0,0.0885]], P), DS(felt), 0, 0, 0, HD);
    A(surf([[1.0,-0.004],[1.045,-0.003],[1.05,0.004],[1.0,0.005]], P), DS(edge), 0, 0, 0, HD);
    A(surf([[1.0,0.004],[1.052,0.005],[1.062,0.012],[1.05,0.021],[1.0,0.022]], P), DS(team), 0, 0, 0, HD);
    // soft creases running into the drape
    for(const a of [0.55, 1.15, 1.75]){ const pts = []; for(const r of [[1.2,0.064],[1.0,0.0785],[0.75,0.084],[0.45,0.0885]]) pts.push(P(side*a, r)); A(tube(pts, 0.0035, 12, 5), feltD, 0, 0, 0, HD); }
    const bp = P(-side*0.42, [1.17, 0.043]), bg = new THREE.Group(); HD.add(bg); bg.position.copy(bp).add(V(0.005, 0.004, 0)); bg.rotation.set(0, side*0.42, 0.12);
    A(ell(0.007, 0.021, 0.0165, 14, 8), metal, 0.0, 0, 0, bg); A(ell(0.006, 0.011, 0.0085, 10, 6), edge, 0.004, 0, 0, bg);
    for(const z of [-0.006, 0.006]){ const t = A(rbox(0.002, 0.04, 0.007, 0.001), edge, -0.115*1.02, 0.09, z, HD); t.rotation.set(z*30, 0, 0.12); }   // ribbon tails
  }
  beret(HD, 1, felt, leather, {drop:0.056, flop:0.05, lift:0.03});
  A(ell(0.03, 0.036, 0.018, 16, 10), blk, -0.004, 0.066, -0.088, HD); A(rbox(0.02, 0.028, 0.006, 0.002), gunD, -0.004, 0.066, -0.106, HD);
  A(tube([V(0.012, 0.05, -0.1), V(0.06, 0.02, -0.094), V(0.1, 0.012, -0.05), V(0.108, 0.014, -0.028)], 0.0028, 18, 5), blk, 0, 0, 0, HD); A(ell(0.008, 0.007, 0.012, 10, 6), blk, 0.11, 0.014, -0.024, HD);
  // dark streaks of face paint
  for(const s of [-1,1]){ A(ell(0.014, 0.006, 0.02, 10, 6), paint(0x3c4230, sm()), 0.083, 0.052, 0.046*s, HD).rotation.set(0.3*s, -0.5*s, 0.2); }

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
    // bare hand
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA); // wrist
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.012, 0.012, 0.003, 0.001), skinD, 0, -0.03, 0.0095*s, J[p+'thumb2']);                       // thumbnail
    if(s < 0){ A(new THREE.CylinderGeometry(0.0375, 0.0375, 0.016, 16).scale(1, 1, 0.85), blk, 0, 0.012, 0, HA); add(C(0.016, 0.01, 14), metal, 0, 0.012, 0.034*s, HA).rotation.x = Math.PI/2; } // watch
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
    // knee pad: tan-olive shell with a dark cap
    A(rbox(0.02, 0.135, 0.098, 0.012), coyD, 0.05, -0.035, 0, SH);
    A(ell(0.026, 0.07, 0.049, 16, 10), coy, 0.062, -0.034, 0, SH);
    A(ell(0.014, 0.034, 0.034, 12, 8), blk, 0.078, -0.028, 0, SH);
    for(const y of [-0.075, -0.062]) A(rbox(0.008, 0.004, 0.056, 0.0015), blk, 0.0795 - (y+0.075)*-0.3, y, 0, SH);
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

  // drop-leg pistol holster on the right thigh, tourniquet pouch on the left
  { const TH = J.r_thigh, hg0 = new THREE.Group(); TH.add(hg0); onLimb(hg0, 1, 6, -0.17, 0.104);
    A(rbox(0.012, 0.15, 0.1, 0.004), coyD, -0.004, 0, 0, hg0); A(rbox(0.032, 0.13, 0.05, 0.006), blk, 0.017, -0.012, 0.0, hg0);
    A(rbox(0.026, 0.05, 0.034, 0.005), blk, 0.016, -0.09, -0.004, hg0);
    const pg = A(rbox(0.024, 0.075, 0.034, 0.006), gunD, 0.017, 0.075, 0.018, hg0); pg.rotation.x = 0.45; A(rbox(0.022, 0.03, 0.05, 0.004), gun, 0.017, 0.055, -0.006, hg0);
    A(rbox(0.006, 0.016, 0.06, 0.002), web, 0.034, 0.03, 0, hg0);
    for(const [y, rr] of [[-0.13, 0.0915], [-0.215, 0.0855]]) A(new THREE.CylinderGeometry(rr + 0.001, rr - 0.001, 0.024, 24).scale(1, 1, 0.95), web, 0, y, 0, TH);
    strap(TH, V(0.008, 0.045, 0.092), V(0.008, -0.1, 0.1), 0.03, 0.006, web, V(0, 0, 1));
    const TL = J.l_thigh; onLimb(A(rbox(0.03, 0.09, 0.05, 0.008), coyD, 0, 0, 0, TL), -1, 52, -0.13, 0.095); onLimb(A(rbox(0.008, 0.02, 0.054, 0.003), web, 0, 0, 0, TL), -1, 52, -0.105, 0.112); }

  // =====================================================================
  // Short AK with a side-folding stock, railed handguard, red-dot sight and a fat silencer (parented to the right hand through the 'rifle' joint);
  // y = 0 is the bore line, butt at x = -0.25, muzzle at x = 0.665
  // =====================================================================
  const R = J.rifle, rx = (m) => { m.rotation.z = Math.PI/2; return m; }, rz = (m) => { m.rotation.x = Math.PI/2; return m; };
  A(rbox(0.262, 0.058, 0.032, 0.004), gun, 0.111, -0.02, 0, R);                       // stamped receiver
  { const g = new THREE.CylinderGeometry(0.0165, 0.0165, 0.215, 14); rx(add(g, gun, 0.09, 0.014, 0, R)).scale.set(1.15, 1, 1); }  // dust cover
  for(let i=0;i<5;i++) rx(add(C(0.0172, 0.004, 14), gunD, 0.04 + i*0.03, 0.014, 0, R)).scale.set(1.15, 1, 1);   // cover ribs
  for(const s of [-1,1]){ A(rbox(0.03, 0.016, 0.003, 0.001), gunD, 0.145, -0.036, 0.0165*s, R);                  // mag-well dimple
    for(const x of [0.0, 0.045, 0.075, 0.215]) rz(add(C(0.0035, 0.004, 8), metal, x, -0.032, 0.0165*s, R)); }     // rivets
  A(rbox(0.14, 0.012, 0.004, 0.0015), gunD, 0.105, -0.007, 0.018, R).rotation.z = 0.06;                            // selector lever
  rz(add(C(0.009, 0.006, 10), gunD, 0.04, -0.012, 0.018, R));
  A(rbox(0.055, 0.012, 0.004, 0.001), metal, 0.155, 0.008, 0.0165, R);                                             // bolt carrier in the port
  rz(add(C(0.0045, 0.026, 8), metal, 0.178, 0.008, 0.028, R)); add(new THREE.SphereGeometry(0.006, 8, 6), metal, 0.178, 0.008, 0.041, R); // charging handle
  A(rbox(0.012, 0.012, 0.018, 0.002), gunD, -0.02, 0.012, 0, R);                                                    // cover catch
  // pistol grip, trigger, guard
  extrude([[0.016,-0.046],[0.056,-0.046],[0.05,-0.08],[0.03,-0.152],[-0.008,-0.152],[0.002,-0.11],[0.012,-0.075]], 0.03, poly, 0, R, 0.006);
  for(let i=0;i<4;i++) for(const s of [-1,1]) A(rbox(0.026, 0.003, 0.002, 0.0008), gunD, 0.026 - i*0.004, -0.09 - i*0.014, 0.0165*s, R);
  A(rbox(0.062, 0.005, 0.012, 0.002), gun, 0.082, -0.084, 0, R); A(rbox(0.005, 0.036, 0.012, 0.002), gun, 0.112, -0.066, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.062, 0, R).rotation.z = 0.25;
  A(rbox(0.005, 0.026, 0.014, 0.001), gunD, 0.104, -0.062, 0, R).rotation.z = -0.3;                               // mag catch
  // deeply curved ribbed steel magazine for 7.62 mm
  extrude([[0.112,-0.04],[0.178,-0.04],[0.186,-0.085],[0.206,-0.13],[0.24,-0.172],[0.192,-0.208],[0.156,-0.162],[0.128,-0.105]], 0.026, magM, 0, R, 0.004);
  A(rbox(0.064, 0.009, 0.031, 0.002), gunD, 0.217, -0.192, 0, R).rotation.z = 0.65;
  for(const s of [-1,1]) for(const k of [0.25, 0.5, 0.75]){ const P = [[0.112,0.178,-0.055],[0.132,0.19,-0.1],[0.163,0.214,-0.146],[0.196,0.236,-0.186]].map(([a, b, y], i) => V(a + (b-a)*k, y + (i > 1 ? 0.03*(k-0.5)*(i-1) : 0), 0.0145*s));
    for(let i=0;i<3;i++) strap(R, P[i], P[i+1], 0.005, 0.003, gunD, V(0,0,s), 0.003); }
  // skeleton stock on a hinge at the rear of the receiver
  A(rbox(0.024, 0.052, 0.036, 0.004), gun, -0.022, -0.018, 0, R); add(C(0.009, 0.05, 10), gunD, -0.036, -0.018, -0.012, R);
  extrude([[-0.036,0.004],[-0.036,-0.016],[-0.15,-0.024],[-0.24,-0.028],[-0.24,0.004]], 0.026, poly, 0, R, 0.005); extrude([[-0.05,-0.034],[-0.07,-0.038],[-0.24,-0.112],[-0.24,-0.09],[-0.1,-0.034]], 0.02, poly, 0, R, 0.004);
  A(rbox(0.016, 0.122, 0.036, 0.005), rub, -0.242, -0.054, 0, R); A(rbox(0.09, 0.012, 0.034, 0.005), poly, -0.15, 0.008, 0, R); A(rbox(0.014, 0.04, 0.02, 0.003), poly, -0.15, -0.045, 0, R);
  // railed handguard, short barrel, front sight
  A(rbox(0.04, 0.04, 0.032, 0.003), gun, 0.262, 0.01, 0, R); { const hg = add(new THREE.CylinderGeometry(0.0285, 0.0285, 0.16, 8), gun, 0.355, 0.004, 0, R); hg.rotation.set(Math.PI/8, 0, Math.PI/2); }
  for(const [y, z] of [[0.036, 0], [-0.028, 0]]){ A(rbox(0.158, 0.008, 0.021, 0.002), gun, 0.355, y, z, R); for(let i=0;i<9;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.288 + i*0.0165, y + (y > 0 ? 0.005 : -0.005), z, R); }
  for(const s of [-1,1]){ A(rbox(0.13, 0.024, 0.008, 0.002), poly, 0.352, 0.004, 0.0295*s, R); for(let i=0;i<6;i++) A(rbox(0.004, 0.024, 0.003, 0.001), gunD, 0.302 + i*0.02, 0.004, 0.034*s, R); }
  rx(add(C(0.0092, 0.09, 12), gun, 0.46, 0, 0, R)); A(rbox(0.03, 0.044, 0.022, 0.003), gun, 0.458, 0.012, 0, R); for(const s of [-1,1]) A(rbox(0.014, 0.022, 0.003, 0.001), gun, 0.458, 0.045, 0.0075*s, R); add(C(0.002, 0.018, 6), gunD, 0.458, 0.042, 0, R);
  // silencer
  const supM = M(0x33362f, sm({roughness:0.7})); rx(add(C(0.0135, 0.024, 12), gunD, 0.486, 0, 0, R)); rx(add(C(0.0215, 0.166, 18), supM, 0.575, 0, 0, R)); for(const x of [0.498, 0.552, 0.624]) rx(add(C(0.0226, 0.007, 18), gunD, x, 0, 0, R));
  add(cyl(0.0165, 0.0215, 0.009, 18), gunD, 0.6605, 0, 0, R).rotation.z = -Math.PI/2; rx(add(C(0.006, 0.002, 10), blk, 0.6645, 0, 0, R));
  // side rail over the dust cover with a tube red-dot sight (eye line y = 0.098)
  A(rbox(0.07, 0.05, 0.008, 0.002), gunD, 0.07, 0.012, -0.022, R); A(rbox(0.15, 0.01, 0.022, 0.002), gun, 0.085, 0.044, -0.002, R); for(let i=0;i<9;i++) A(rbox(0.006, 0.004, 0.023, 0.001), gunD, 0.02 + i*0.0165, 0.05, -0.002, R);
  A(rbox(0.05, 0.03, 0.026, 0.004), gunD, 0.09, 0.064, 0, R); rx(add(C(0.0215, 0.085, 18), blk, 0.09, 0.098, 0, R)); for(const x of [0.05, 0.13]) rx(add(C(0.0235, 0.012, 18), gunD, x, 0.098, 0, R)); for(const x of [0.0435, 0.1365]) rx(add(C(0.0185, 0.001, 16), glassM, x, 0.098, 0, R));
  add(C(0.009, 0.016, 10), gunD, 0.09, 0.124, 0, R); add(C(0.009, 0.016, 10), gunD, 0.09, 0.098, 0.028, R).rotation.x = Math.PI/2;
  // torch on the right rail, sling loops
  rx(add(C(0.0125, 0.08, 12), gunD, 0.4, 0.004, 0.05, R)); rx(add(C(0.0155, 0.024, 12), gunD, 0.445, 0.004, 0.05, R)); rx(add(C(0.0125, 0.002, 12), glassM, 0.458, 0.004, 0.05, R)); A(rbox(0.03, 0.018, 0.02, 0.003), gunD, 0.39, 0.004, 0.038, R);
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.285, -0.016, -0.036, R); A(rbox(0.014, 0.012, 0.012, 0.002), gunD, 0.285, -0.006, -0.03, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.18,1.14], spine:[1.2,1.14], chest:[1.22,1.18], neck:[1.2,1.2], clavicle:[1.3,1.6],
    upperarm:[1.2,1.2], forearm:[1.16,1.16], thigh:[1.18,1.18], shin:[1.16,1.16], foot:[1.08,1.12], toes:[1.08,1.12]};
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
  const sl0 = [V(0.158, 0.13, -0.07), V(0.12, 0.25, -0.1), V(0.0, 0.31, -0.112), V(-0.12, 0.262, -0.1), V(-0.196, 0.19, -0.06), V(-0.222, 0.12, 0.02), V(-0.2, 0.06, 0.1), V(-0.145, 0.05, 0.165), V(0.0, 0.045, 0.204), V(0.1, 0.05, 0.175)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.03, 0.004, slingM, sc);
  const ladder = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
  strap(R, V(0.285, -0.026, -0.038), fL, 0.024, 0.004, slingM, V(0, 0.4, -1), 0.02);
  strap(R, V(-0.2, -0.045, -0.026), rL, 0.024, 0.004, slingM, V(0, 0, -1), 0.02);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
