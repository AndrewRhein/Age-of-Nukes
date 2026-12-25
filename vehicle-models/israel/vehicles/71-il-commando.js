// Israeli naval commando: plain dark grey-olive fatigues, black balaclava, bare high-cut bump helmet with headset and flipped-up night
// goggles, slim dark plate carrier, waterproof pack with swim fins strapped over it, drop-leg pistol; short M4 carbine with a silencer.
// Moves in a crouch. Same jointed base figure (origin of each group on the real joint centre). Axes: +X front, +Y up, +Z his right.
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
const FGX = 0.255, BUTT = -0.25, RI = [6, 4, 38];    // support-hand station, butt plate x on the rifle, index finger pose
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
  J.l_clavicle.rotation.set(4*D, -16*D, 0);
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
  const org = EYE.clone().sub(V(-0.17, 0.098, 0).applyQuaternion(qR));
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
  id:'il-commando', name:'Israeli Naval Commando', nation:'Israel',
  role:'Special forces: short M4 carbine with silencer',
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);


  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // plain dark grey-olive fatigues: fine diagonal twill with slubs and soft fading, drawn here
  function twill(seed, base, line, dark, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 255, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const d = (x + y) % 3;
      if(d === 0){ g.fillStyle = line; g.fillRect(x, y, 1, 1); } else if(d === 2 && r() < 0.45){ g.fillStyle = dark; g.fillRect(x, y, 1, 1); } }
    for(let k=0;k<260;k++){ g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(235,235,200,0.06)';
      const x = r()*n, y = r()*n, w = 2 + r()*7, h = 1 + r()*2; for(const ox of [-n,0,n]) g.fillRect(x+ox, y, w, h); }
    for(let k=0;k<14;k++){ g.fillStyle = 'rgba(210,205,160,0.05)'; const x = r()*n, y = r()*n, rr = 6 + r()*14;
      for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.arc(x+ox, y+oy, rr, 0, Math.PI*2); g.fill(); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = twill(31, '#41453a', '#3a3e34', '#474b3f', '#3f4338');                   // jacket and trousers
  const cover = uni;
  const coy = paint(0x34372e, sm()), coyD = paint(0x272922, sm()), web = paint(0x404338, sm());   // near-black grey-olive carrier and pouches
  const od = paint(0x3a3e34, sm()), tanM = paint(0x474a40, sm()), slingM = paint(0x20211d, sm());
  const knit = paint(0x1f2221, sm()), knitD = paint(0x151716, sm()), fin = M(0x1a1c1e, sm({roughness:0.7})), finD = M(0x101112, sm({roughness:0.8}));
  const skin = paint(0xb07f5b, sm({roughness:0.78})), skinD = paint(0x8b6046, sm()), brow = M(0x2d2119, sm());
  const glove = paint(0x2c2d2a, sm()), gloveD = paint(0x1b1c1a, sm());
  const bootM = paint(0x2f2a25, sm()), bootD = paint(0x211e1b, sm()), sole = M(0x1f1c19, sm()), lace = M(0x2c261f, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const poly = M(0x2b2c2b, sm({roughness:0.75})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  const isCamo = m => m === uni;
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

  // trouser belt with buckle, folded dump pouch behind the left hip
  // rigger belt
  A(lathe([[0.176,-0.012],[0.184,-0.01],[0.184,0.026],[0.176,0.028]], 24).scale(0.7, 1, 1), coyD, -0.004, 0, 0, H);
  A(rbox(0.01, 0.044, 0.05, 0.004), blk, 0.132, 0.008, 0, H);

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
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.068,-0.035],[0.064,0.02],[0.061,0.07],[0.06,0.11],[0,0.125]], 18).scale(0.95, 1, 1), knit, 0, 0, 0, NK);
  for(const y of [-0.004, 0.022, 0.046]) A(new THREE.TorusGeometry(0.0625, 0.005, 6, 20), knitD, 0, y, 0, NK).rotation.set(Math.PI/2 + 0.1, 0, 0);   // bunched fabric
  A(ell(0.098, 0.112, 0.079, 24, 16), knit, 0.008, 0.088, 0, HD);                  // cranium under the balaclava
  A(ell(0.075, 0.077, 0.068, 20, 14), knit, 0.024, 0.036, 0, HD);                   // jaw
  A(ell(0.027, 0.022, 0.031, 12, 8), knit, 0.081, -0.004, 0, HD);                   // chin
  A(ell(0.036, 0.04, 0.042, 18, 12), knit, 0.072, 0.024, 0, HD);                      // cloth over nose and mouth
  A(ell(0.022, 0.026, 0.017, 14, 10), knit, 0.093, 0.045, 0, HD).rotation.z = -0.35;
  for(const y of [0.004, 0.018]) A(ell(0.006, 0.003, 0.026, 12, 6), knitD, 0.1035 - (0.018-y)*0.35, y, 0, HD);      // breath folds
  // eye opening
  A(new THREE.SphereGeometry(1, 20, 6, Math.PI - 0.92, 1.84, 1.34, 0.5).scale(0.0995, 0.1135, 0.0805), skin, 0.008, 0.088, 0, HD);
  A(ell(0.026, 0.012, 0.056, 14, 8), skin, 0.083, 0.1, 0, HD);                      // brow ridge
  A(ell(0.015, 0.02, 0.01, 10, 8), skin, 0.101, 0.07, 0, HD).rotation.z = -0.3;     // nose bridge
  const rimP = []; for(let j=0;j<28;j++){ const a = j/28*Math.PI*2, ph = 0.94*Math.cos(a), th = 1.585 + 0.262*Math.sin(a)*(0.75+0.25*Math.abs(Math.cos(a)));
    rimP.push(V(0.008 + 0.1005*Math.sin(th)*Math.cos(ph), 0.088 + 0.1145*Math.cos(th), 0.0815*Math.sin(th)*Math.sin(ph))); }
  A(tube(rimP, 0.0042, 48, 6, true), knitD, 0, 0, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.007, 0.0065, 0.0125, 12, 8), M(0xe4ddd0, sm({roughness:0.4})), 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0052, 0.0052, 10, 8), M(0x3b2a1c, sm({roughness:0.3})), 0.1015, 0.081, 0.030*s, HD);
    A(ell(0.0022, 0.0026, 0.0026, 8, 6), blk, 0.1045, 0.081, 0.030*s, HD);
    A(ell(0.0085, 0.0045, 0.015, 10, 6), skinD, 0.097, 0.0885, 0.031*s, HD).rotation.x = -0.12*s;      // upper lid
    A(ell(0.0075, 0.003, 0.013, 10, 6), skinD, 0.096, 0.0735, 0.031*s, HD);                            // lower lid
    A(rbox(0.009, 0.006, 0.03, 0.002), brow, 0.1045, 0.1005, 0.029*s, HD).rotation.x = -0.22*s;
  }
  // ---------- bare high-cut helmet ----------
  const hc = V(0.006, 0.108, 0), ha = 0.134, hb = 0.128, hcz = 0.117;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const thMax = ph => { const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)))/D; return 1.52 - 0.30*ss(38, 62, a) + 0.58*ss(118, 146, a); };   // cut up over the ears, deep at the nape
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = paint(0x3d4137, sm({side:THREE.DoubleSide}));
  const pad = M(0x26261f, sm({side:THREE.DoubleSide}));
  add(shell(0.985, 0.0), pad, hc.x, hc.y, hc.z, HD);
  add(cuv(shell(1.012, 0.0)), hm, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<64;j++){ const ph = j/64*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 120, 6, true), M(0x23231d, sm()), 0, 0, 0, HD);
  const band = (p0, p1, k, mat, r, th=1.0) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, th, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  for(const s of [-1,1]) for(const th of [0.84, 0.90]) band(s*42*D, s*138*D, 1.02, team, 0.0075, th);     // team band
  // velcro panels, strobe on the crown, bungee over the shell
  const onH = (geo, mat, ph, th, k) => { const p = hpt(ph, th, k), m = A(geo, mat, p.x, p.y, p.z, HD); m.quaternion.setFromUnitVectors(V(1,0,0), p.clone().sub(hc).normalize()); return m; };
  onH(rbox(0.006, 0.05, 0.05, 0.003), coyD, 0, 0.5, 1.015); onH(rbox(0.006, 0.05, 0.05, 0.003), coyD, Math.PI, 0.62, 1.015);
  onH(rbox(0.02, 0.05, 0.026, 0.006), blk, Math.PI, 0.08, 1.05); onH(rbox(0.008, 0.02, 0.016, 0.003), M(0xb9c4b0, sm()), Math.PI, 0.08, 1.13);
  for(const s of [-1,1]) for(const ph of [32, 150]) { const pts = []; for(let i=0;i<=8;i++) pts.push(hpt(s*ph*D, 0.2 + i/8*0.95, 1.025)); A(tube(pts, 0.0026, 14, 5), web, 0, 0, 0, HD); }
  // accessory rails above the ear cut
  for(const s of [-1,1]){
    const rp = []; for(let j=0;j<=8;j++){ const ph = s*(56 + j*8)*D; rp.push(hpt(ph, thMax(ph) - 0.115, 1.03)); }
    for(let j=0;j<8;j++) strap(HD, rp[j], rp[j+1], 0.02, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const j of [1, 7]){ const p = rp[j].clone().sub(hc).multiplyScalar(1.035).add(hc);
      const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
    // ear-pro cups hung off the rails, chinstrap
    A(ell(0.036, 0.042, 0.02, 16, 10), blk, -0.004, 0.066, 0.083*s, HD);
    A(ell(0.031, 0.037, 0.016, 16, 10), coyD, -0.004, 0.066, 0.094*s, HD);
    A(rbox(0.022, 0.03, 0.006, 0.002), blk, -0.004, 0.066, 0.109*s, HD);
    strap(HD, V(-0.004, 0.094, 0.1*s), rp[4], 0.014, 0.006, blk, V(0, 0, s), 0.006);
    const fr = hpt(s*52*D, thMax(s*52*D) - 0.03, 0.985), bk = hpt(s*140*D, thMax(s*140*D) - 0.1, 0.985), jn = V(0.042, 0.026, 0.076*s), ch = V(0.066, -0.034, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s)); strap(HD, bk, V(-0.02, 0.01, 0.078*s), 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, V(-0.02, 0.01, 0.078*s), ch, 0.012, 0.003, web, V(0.1, -0.5, s)); strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.3, s));
  }
  A(ell(0.027, 0.013, 0.036, 12, 8), web, 0.077, -0.034, 0, HD);
  A(tube([V(0.012, 0.05, -0.105), V(0.06, 0.02, -0.098), V(0.1, 0.012, -0.05), V(0.108, 0.014, -0.028)], 0.0028, 18, 5), blk, 0, 0, 0, HD);   // boom mic
  A(ell(0.008, 0.007, 0.012, 10, 6), blk, 0.11, 0.014, -0.024, HD);
  // shroud, arm and twin-tube night vision flipped up
  const sp = hpt(0, 1.12, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.012, 0.05, 0.055, 0.005), blk, 0, 0, 0, sg);
  A(rbox(0.026, 0.03, 0.036, 0.005), gunD, 0.018, 0.002, 0, sg);
  A(rbox(0.045, 0.012, 0.02, 0.003), gunD, 0.036, 0.014, 0, sg);
  A(rbox(0.022, 0.018, 0.07, 0.004), blk, 0.056, 0.022, 0, sg);
  for(const z of [-0.03, 0.03]){
    rod(sg, V(0.058, -0.008, z), V(0.058, 0.07, z), 0.0175, gunD, 14); rod(sg, V(0.058, 0.066, z), V(0.058, 0.08, z), 0.0205, blk, 14);
    add(C(0.016, 0.003, 14), glassM, 0.058, 0.0815, z, sg); rod(sg, V(0.058, -0.022, z), V(0.058, -0.006, z), 0.0155, rub, 12);
    add(C(0.005, 0.01, 8), blk, 0.078, 0.03, z, sg).rotation.z = Math.PI/2; }
  // battery box at the nape
  const cp = hpt(Math.PI, 1.35, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp); cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.026, 0.045, 0.08, 0.006), blk, 0.01, 0, 0, cg); add(C(0.007, 0.01, 10), gunD, 0.026, 0.006, 0.02, cg).rotation.z = Math.PI/2;
  A(tube([V(0.012, 0.02, 0), V(0.03, 0.06, 0.004), V(0.014, 0.1, 0)].map(v => v.applyQuaternion(cg.quaternion).add(cp)), 0.003, 12, 5), blk, 0, 0, 0, HD);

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
  // Short M4 carbine, 5.56 mm, with a fat silencer (bore on y = 0, origin above the pistol grip, muzzle at x = 0.665)
  // =====================================================================
  const R = J.rifle, HZ = Math.PI/2;
  // straight-sided upper and lower receiver
  A(rbox(0.2, 0.036, 0.026, 0.004), gun, 0.095, 0.004, 0, R); A(rbox(0.165, 0.042, 0.024, 0.004), gun, 0.085, -0.034, 0, R); A(rbox(0.072, 0.03, 0.029, 0.004), gun, 0.132, -0.06, 0, R);
  A(rbox(0.076, 0.007, 0.032, 0.002), gunD, 0.132, -0.074, 0, R);
  extrude([[0.1,-0.07],[0.163,-0.07],[0.171,-0.12],[0.186,-0.17],[0.206,-0.224],[0.143,-0.238],[0.129,-0.18],[0.113,-0.125]], 0.024, poly, 0, R, 0.004);          // curved 30-round magazine
  A(rbox(0.07, 0.012, 0.031, 0.004), gunD, 0.175, -0.236, 0, R).rotation.z = -0.22; for(const s of [-1,1]) for(const k of [0, 1, 2]) A(rbox(0.046, 0.004, 0.003, 0.001), gunD, 0.142 + k*0.012, -0.115 - k*0.032, 0.0165*s, R).rotation.z = -0.25;
  extrude([[0.022,-0.052],[0.066,-0.052],[0.057,-0.08],[0.04,-0.165],[-0.006,-0.165],[0.002,-0.12],[0.01,-0.08]], 0.03, poly, 0, R, 0.005);                       // pistol grip
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.026, 0.0035, 0.002, 0.0008), gunD, 0.028 - i*0.004, -0.095 - i*0.016, 0.0205*s, R);
  A(rbox(0.062, 0.006, 0.012, 0.002), gun, 0.084, -0.085, 0, R); A(rbox(0.006, 0.03, 0.01, 0.002), gun, 0.113, -0.07, 0, R); A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){ add(C(0.0065, 0.004, 10), gunD, 0.035, -0.026, 0.0135*s, R).rotation.x = HZ; A(rbox(0.02, 0.0045, 0.003, 0.001), metal, 0.041, -0.024, 0.016*s, R).rotation.z = 0.3;
    for(const x of [0.02, 0.062, 0.166]) add(C(0.0032, 0.003, 8), metal, x, -0.024, 0.0135*s, R).rotation.x = HZ; }
  A(rbox(0.062, 0.018, 0.003, 0.001), gunD, 0.112, 0.004, 0.0135, R); A(rbox(0.014, 0.014, 0.009, 0.002), gun, 0.062, 0.012, 0.016, R); add(C(0.006, 0.02, 8), gun, 0.044, 0.01, 0.017, R).rotation.z = HZ;
  A(rbox(0.024, 0.008, 0.048, 0.002), gunD, 0.0, 0.021, 0, R);                                                                                                          // charging handle
  A(rbox(0.2, 0.008, 0.021, 0.002), gun, 0.095, 0.027, 0, R); for(let i=0;i<12;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.006 + i*0.0155, 0.032, 0, R);
  // buffer tube and sliding stock with its thick cheek piece
  add(C(0.0155, 0.17, 12), gun, -0.085, -0.004, 0, R).rotation.z = HZ; add(C(0.019, 0.014, 12), gunD, -0.004, -0.004, 0, R).rotation.z = HZ;
  extrude([[-0.088,0.012],[-0.225,0.02],[-0.246,0.014],[-0.246,-0.108],[-0.228,-0.114],[-0.2,-0.092],[-0.158,-0.046],[-0.092,-0.034]], 0.036, poly, 0, R, 0.006);
  for(const s of [-1,1]){ A(rbox(0.11, 0.024, 0.01, 0.004), poly, -0.17, 0.004, 0.024*s, R); A(rbox(0.05, 0.004, 0.003, 0.001), gunD, -0.21, -0.045, 0.024*s, R); }
  A(rbox(0.012, 0.128, 0.044, 0.005), rub, -0.251, -0.046, 0, R); A(rbox(0.034, 0.01, 0.014, 0.003), gunD, -0.125, -0.046, 0, R).rotation.z = -0.5;
  // square four-rail handguard (short)
  const HG0 = 0.196, HG1 = 0.43, HGL = HG1 - HG0, HGM = (HG0 + HG1)/2;
  const hg = add(new THREE.CylinderGeometry(0.031, 0.031, HGL, 8), gun, HGM, 0, 0, R); hg.rotation.set(Math.PI/8, 0, HZ);
  A(rbox(HGL, 0.008, 0.021, 0.002), gun, HGM, 0.0325, 0, R); for(let i=0;i<Math.floor(HGL/0.0155);i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, HG0 + 0.008 + i*0.0155, 0.0375, 0, R);
  A(rbox(HGL, 0.008, 0.021, 0.002), gun, HGM, -0.0325, 0, R);
  for(const s of [-1,1]){ A(rbox(HGL, 0.021, 0.008, 0.002), gun, HGM, 0, 0.0325*s, R); A(rbox(HGL - 0.06, 0.024, 0.007, 0.002), poly, HGM - 0.012, 0, 0.038*s, R);
    for(let i=0;i<5;i++) A(rbox(0.004, 0.024, 0.003, 0.001), gunD, HG0 + 0.034 + i*0.027, 0, 0.0422*s, R);
    for(let i=0;i<5;i++) add(C(0.0045, 0.002, 8), gunD, HG0 + 0.022 + i*0.033, 0.0215, 0.0215*s, R).rotation.x = s*0.8 + HZ; }
  // folded front and rear sights
  A(rbox(0.03, 0.012, 0.018, 0.003), gunD, HG1 - 0.024, 0.043, 0, R); A(rbox(0.026, 0.012, 0.018, 0.003), gunD, 0.012, 0.038, 0, R);
  add(C(0.0265, 0.02, 16), gunD, 0.198, 0, 0, R).rotation.z = HZ; add(cyl(0.0225, 0.028, 0.012, 16), gun, 0.182, 0, 0, R).rotation.z = HZ;                                                    // delta ring
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.036, 0.003, 0.003, 0.001), gunD, -0.17, -0.02 - i*0.011, 0.0185*s, R);                                                            // ribbed stock sides
  // front sling loop on the left
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.225, -0.016, -0.046, R); A(rbox(0.014, 0.012, 0.012, 0.002), gunD, 0.225, -0.004, -0.043, R);
  const supM = M(0x3a3d33, sm({roughness:0.7}));
  add(C(0.0095, 0.08, 12), gun, 0.46, 0, 0, R).rotation.z = HZ; add(C(0.0135, 0.026, 12), gunD, 0.482, 0, 0, R).rotation.z = HZ;
  add(C(0.0205, 0.166, 18), supM, 0.574, 0, 0, R).rotation.z = HZ; for(const x of [0.496, 0.55, 0.622]) add(C(0.0216, 0.007, 18), gunD, x, 0, 0, R).rotation.z = HZ;
  add(cyl(0.0155, 0.0205, 0.01, 18), gunD, 0.659, 0, 0, R).rotation.z = -HZ; add(C(0.006, 0.002, 10), blk, 0.6645, 0, 0, R).rotation.z = HZ;
  // square holographic sight on a riser (eye line y = 0.098), flip-to-side magnifier behind it
  A(rbox(0.09, 0.024, 0.03, 0.003), gunD, 0.105, 0.046, 0, R); A(rbox(0.085, 0.022, 0.044, 0.004), blk, 0.108, 0.066, 0, R);
  for(const z of [-0.022, 0.022]) A(rbox(0.05, 0.05, 0.005, 0.002), gun, 0.122, 0.098, z, R); A(rbox(0.054, 0.006, 0.049, 0.002), gun, 0.122, 0.124, 0, R);
  A(rbox(0.003, 0.04, 0.038, 0.001), M(0x5a7f86, sm({roughness:0.12})), 0.138, 0.098, 0, R);
  A(rbox(0.03, 0.02, 0.026, 0.003), gunD, 0.03, 0.043, 0, R); A(rbox(0.012, 0.04, 0.02, 0.003), gunD, 0.03, 0.066, 0, R); add(C(0.0185, 0.055, 16), gun, 0.03, 0.098, 0, R).rotation.z = HZ;
  for(const [x, r] of [[0.058, 0.0205], [0.002, 0.0215]]) add(C(r, 0.012, 16), gunD, x, 0.098, 0, R).rotation.z = HZ; add(C(0.0155, 0.002, 14), glassM, 0.065, 0.098, 0, R).rotation.z = HZ;
  // laser box on the top rail, torch on the right rail
  A(rbox(0.07, 0.026, 0.042, 0.004), blk, 0.355, 0.055, 0, R); for(const z of [-0.011, 0.01]) add(C(0.0055, 0.003, 10), glassM, 0.391, 0.056, z, R).rotation.z = HZ;
  add(C(0.0125, 0.09, 12), gunD, 0.4, 0.004, 0.056, R).rotation.z = HZ; add(C(0.0155, 0.026, 12), gunD, 0.45, 0.004, 0.056, R).rotation.z = HZ; add(C(0.0125, 0.002, 12), glassM, 0.4635, 0.004, 0.056, R).rotation.z = HZ; A(rbox(0.03, 0.02, 0.018, 0.003), gunD, 0.395, 0.004, 0.044, R);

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
  const sl0 = [V(0.158, 0.13, -0.07), V(0.12, 0.25, -0.1), V(0.0, 0.31, -0.112), V(-0.12, 0.262, -0.1), V(-0.196, 0.19, -0.06), V(-0.222, 0.12, 0.02), V(-0.2, 0.06, 0.1), V(-0.145, 0.05, 0.165), V(0.0, 0.045, 0.204), V(0.1, 0.05, 0.175)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.03, 0.004, slingM, sc);
  const ladder = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
  strap(R, V(0.225, -0.028, -0.048), fL, 0.024, 0.004, slingM, V(0, 0.4, -1), 0.02);
  strap(R, V(-0.2, -0.045, -0.026), rL, 0.024, 0.004, slingM, V(0, 0, -1), 0.02);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
