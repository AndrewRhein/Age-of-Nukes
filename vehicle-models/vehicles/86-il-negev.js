// Israeli (IDF) Negev gunner — built on the shared jointed base figure (chain of THREE.Group bones whose
// origins sit on the real joint centres). Olive-drab IDF uniform, composite helmet under a lumpy mitznefet
// cover, olive combat vest; standing ready with an IWI Negev NG7 shouldered. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.32;                                            // vertical foregrip position on the Negev handguard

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
  // body attitude: slightly bladed stance, left side forward, head looking ahead
  J.hips.rotation.set(0, -11*D, 0);
  J.spine.rotation.set(0, -9*D, -3*D);
  J.chest.rotation.set(0, -12*D, -3*D);
  J.neck.rotation.set(0, 14*D, 3*D);
  J.head.rotation.set(0, 20*D, -3*D);
  J.l_clavicle.rotation.set(0, -16*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: feet planted (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.10, 0.095, -0.13), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.075, 0.095, 0.145), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -24*D, 0));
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
  const LHinR = handInRifle(V(VFGX, -0.101, 0), V(0.0, 1, 0), -34*D, -1, V(0.006, -0.073, 0.031));
  // desired gun: butt in the right shoulder pocket, muzzle slightly low, pointing ahead (ready)
  const B = J.chest.localToWorld(V(0.205, 0.15, 0.125));
  const qR = qEuler(4*D, 17*D, -12*D, 'YZX');
  const org = B.clone().sub(V(-0.338, -0.055, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.15, -0.8, 1.2), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.05, -0.8, -1.3), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'il-negev', name:'Israeli Negev Gunner', nation:'Israel',
  role:'Light machine gunner (IWI Negev NG7)',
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
  // solid IDF olive drab: a fine diagonal twill weave with slubs and fading, drawn on a canvas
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
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = twill(3, '#464932', '#40432d', '#4c4f37', '#45482f');
  // mitznefet cloth: olive with khaki and brown blotches
  const cover = marpat(17, '#55553a', [['#73684a', 26, 11], ['#3f4029', 24, 9], ['#2e2b1f', 14, 5]], '#545239');
  const coy = paint(0x50523a, sm()), coyD = paint(0x41432f, sm()), web = paint(0x4a4c35, sm());
  const tanM = paint(0x5b5c42, sm()), od = paint(0x4b4d36, sm());
  const skin = paint(0xb27a55, sm({roughness:0.78})), skinD = paint(0x8f5f42, sm()), brow = M(0x231a14, sm());
  const glove = paint(0x3a3a33, sm()), gloveD = paint(0x262622, sm());
  const bootM = paint(0x5e4130, sm()), bootD = paint(0x4a3325, sm()), sole = M(0x241f1b, sm()), lace = M(0x3e3128, sm());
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
  // ---------- helmet (IDF composite helmet) under a mitznefet cloth cover ----------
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
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x3f4233), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x2c2d24, sm()), 0, 0, 0, HD);
  // mitznefet: a loose cloth cover, lumpy all over, gathered into a soft peak on top and hanging lower at the back
  let hs = 41; const hr = () => (hs = (hs*16807) % 2147483647) / 2147483647;
  const uvec = (ph, th) => V(Math.sin(th)*Math.cos(ph), Math.cos(th), Math.sin(th)*Math.sin(ph));
  const lumps = []; for(let i=0;i<34;i++) lumps.push([uvec(hr()*Math.PI*2, 0.2 + hr()*1.5), 0.03 + hr()*0.05, 0.14 + hr()*0.18]);
  const mzK = (ph, th) => { const u = uvec(ph, th); let k = 1.15 + 0.12*Math.exp(-th*th/0.07);
    for(const [lu, a, w] of lumps) k += a*Math.exp(-u.distanceToSquared(lu)/(w*w));
    return k + 0.01*Math.sin(7*ph + 5*th)*Math.sin(th); };
  const mzTh = ph => thMax(ph) + 0.05 + 0.32*Math.pow(Math.max(0, -Math.cos(ph)), 2) - 0.13*Math.pow(Math.max(0, Math.cos(ph)), 3);
  const mzP = (ph, th, dk=0) => hpt(ph, Math.max(th, 0.0001), mzK(ph, th) + dk);
  {
    const nP = 56, nT = 20, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*mzTh(ph);
      const p = mzP(ph, th); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
    add(cuv(g, 2.0), cvM, 0, 0, 0, HD);
  }
  // rolled, frayed hem with little tufts hanging from it
  const hemPts = []; for(let j=0;j<64;j++){ const ph = j/64*Math.PI*2; hemPts.push(mzP(ph, mzTh(ph), 0.004)); }
  A(tube(hemPts, 0.0065, 96, 6, true), cover, 0, 0, 0, HD);
  for(let j=0;j<14;j++){ const ph = (j + 0.5)/14*Math.PI*2; if(Math.cos(ph) > 0.55) continue;
    const p = mzP(ph, mzTh(ph), 0.0), t = A(ell(0.007, 0.016, 0.009, 8, 6), cover, p.x, p.y - 0.01, p.z, HD); t.rotation.y = -ph; }
  // cloth bunches standing proud of the surface
  for(let j=0;j<9;j++){ const ph = hr()*Math.PI*2, th = 0.45 + hr()*0.9, p = mzP(ph, th, -0.01);
    const b = A(ell(0.026, 0.012, 0.02, 10, 6), cover, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); b.rotateY(hr()*3); }
  // elastic band round the cover with a team-colour band on each side
  const band = (p0, p1, mat, r, dk) => { const pts = []; for(let j=0;j<=20;j++){ const ph = p0 + (p1-p0)*j/20; pts.push(mzP(ph, 1.18, dk)); } return add(tube(pts, r, 30, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, od, 0.0055, 0.004);
  for(const s of [-1,1]) band(s*55*D, s*125*D, team, 0.008, 0.012);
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
  // IWI NEGEV NG7 7.62 mm LMG (parented to the right hand through the 'rifle' joint)
  // x along the bore (0 ~ back of the pistol grip), y up, z = gun's right. Bore at y = 0.
  // =====================================================================
  const R = J.rifle;
  const poly = M(0x24252a, sm({roughness:0.75})), pouchM = paint(0x4c4e36, sm()), pouchD = paint(0x3d3f2c, sm());
  const brass = M(0xb08d45, sm({roughness:0.35, metalness:0.4})), cu = M(0x8a5a32, sm({roughness:0.4}));
  // receiver, trigger housing, ribs
  A(rbox(0.32, 0.058, 0.05, 0.005), gun, 0.10, -0.012, 0, R);
  A(rbox(0.12, 0.03, 0.044, 0.004), gun, 0.045, -0.05, 0, R);
  for(const s of [-1,1]){
    A(rbox(0.30, 0.006, 0.003, 0.001), gunD, 0.105, -0.03, 0.026*s, R);               // lower side rib
    for(let i=0;i<5;i++) A(rbox(0.004, 0.03, 0.003, 0.001), gunD, -0.045 + i*0.012, -0.008, 0.026*s, R); // grip grooves on the rear
    add(C(0.006, 0.004, 10), gunD, 0.03, -0.045, 0.023*s, R).rotation.x = Math.PI/2;  // selector hub
    A(rbox(0.016, 0.004, 0.003, 0.001), gunD, 0.036, -0.042, 0.0255*s, R);
    for(const x of [-0.03, 0.09, 0.2]) add(C(0.0035, 0.054, 6), metal, x, -0.022, 0, R).rotation.x = Math.PI/2; // pins
  }
  // feed cover with top rail, latch and hinge
  A(rbox(0.21, 0.026, 0.054, 0.005), gun, 0.135, 0.03, 0, R);
  A(rbox(0.205, 0.008, 0.022, 0.002), gunD, 0.135, 0.047, 0, R);
  for(let i=0;i<13;i++) A(rbox(0.006, 0.004, 0.023, 0.001), gun, 0.042 + i*0.0155, 0.052, 0, R);
  A(rbox(0.022, 0.018, 0.034, 0.004), gunD, 0.026, 0.036, 0, R);                     // cover latch
  add(C(0.007, 0.06, 10), gunD, 0.238, 0.028, 0, R).rotation.x = Math.PI/2;          // hinge pin
  A(rbox(0.075, 0.024, 0.012, 0.003), gunD, 0.125, 0.0, -0.031, R);                  // feed tray port (left)
  A(rbox(0.06, 0.004, 0.022, 0.001), gunD, 0.165, -0.042, 0.008, R);                 // ejection port (bottom)
  // charging handle (right side) in its slot
  A(rbox(0.13, 0.01, 0.003, 0.001), gunD, 0.19, -0.004, 0.0255, R);
  A(rbox(0.018, 0.016, 0.022, 0.004), gunD, 0.232, -0.004, 0.034, R);
  add(C(0.008, 0.016, 10), poly, 0.232, -0.004, 0.051, R).rotation.x = Math.PI/2;
  // pistol grip, trigger guard, trigger
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, poly, 0, R, 0.005);
  for(let i=0;i<4;i++) A(rbox(0.003, 0.004, 0.032, 0.001), gunD, 0.006 + i*0.004, -0.1 - i*0.016, 0, R).rotation.z = -0.25;
  A(rbox(0.062, 0.006, 0.012, 0.002), gun, 0.084, -0.084, 0, R);
  A(rbox(0.006, 0.03, 0.01, 0.002), gun, 0.113, -0.07, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  // side-folding skeleton stock (extended): hinge, top tube, lower strut, cheek rest, butt
  A(rbox(0.032, 0.052, 0.048, 0.006), gunD, -0.074, -0.014, 0, R);
  add(C(0.009, 0.06, 10), metal, -0.074, -0.014, 0, R).rotation.x = Math.PI/2;
  rod(R, V(-0.088, 0.002, 0), V(-0.316, -0.004, 0), 0.011, poly, 10);
  rod(R, V(-0.088, -0.034, 0), V(-0.312, -0.104, 0), 0.009, poly, 8);
  rod(R, V(-0.24, -0.003, 0), V(-0.25, -0.083, 0), 0.007, poly, 8);
  A(rbox(0.13, 0.016, 0.036, 0.006), poly, -0.205, 0.012, 0, R);                     // cheek rest
  A(rbox(0.022, 0.15, 0.044, 0.006), poly, -0.322, -0.055, 0, R);                    // butt plate
  A(rbox(0.012, 0.15, 0.046, 0.005), rub, -0.336, -0.055, 0, R);                     // rubber pad
  for(let i=0;i<5;i++) A(rbox(0.004, 0.004, 0.048, 0.001), gunD, -0.343, -0.115 + i*0.03, 0, R);
  add(C(0.007, 0.01, 8), metal, -0.25, -0.083, -0.012, R).rotation.x = Math.PI/2;    // rear sling loop
  // barrel collar (quick-change), barrel, handguard, gas system
  add(C(0.022, 0.04, 14), gunD, 0.28, 0, 0, R).rotation.z = Math.PI/2;
  for(const x of [0.266, 0.294]) add(C(0.0235, 0.004, 14), gun, x, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.0125, 0.42, 12), gun, 0.49, 0, 0, R).rotation.z = Math.PI/2;
  const hgd = add(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 8), gun, 0.39, -0.012, 0, R); hgd.rotation.set(Math.PI/8, 0, Math.PI/2);
  for(const s of [-1,1]) for(let i=0;i<5;i++) A(rbox(0.018, 0.008, 0.004, 0.0015), gunD, 0.33 + i*0.03, -0.004, 0.0335*s, R); // vents
  A(rbox(0.18, 0.008, 0.02, 0.002), gunD, 0.39, -0.05, 0, R);                         // bottom rail
  for(let i=0;i<11;i++) A(rbox(0.006, 0.004, 0.021, 0.001), gun, 0.31 + i*0.016, -0.055, 0, R);
  add(C(0.008, 0.1, 10), gun, 0.53, -0.03, 0, R).rotation.z = Math.PI/2;              // gas tube
  A(rbox(0.04, 0.062, 0.036, 0.006), gunD, 0.575, -0.014, 0, R);                      // gas block
  add(C(0.009, 0.026, 10), gun, 0.605, -0.03, 0, R).rotation.z = Math.PI/2;           // gas regulator
  A(rbox(0.012, 0.012, 0.03, 0.002), gunD, 0.618, -0.03, 0, R);
  A(rbox(0.024, 0.012, 0.026, 0.003), gunD, 0.575, 0.022, 0, R);                      // front sight base
  for(const s of [-1,1]) A(rbox(0.012, 0.03, 0.004, 0.0015), gunD, 0.575, 0.038, 0.01*s, R); // sight ears
  A(rbox(0.004, 0.022, 0.003, 0.001), gunD, 0.575, 0.036, 0, R);                      // post
  // flash hider (slotted)
  add(C(0.015, 0.055, 12), gunD, 0.725, 0, 0, R).rotation.z = Math.PI/2;
  for(let k=0;k<4;k++){ const a = k*Math.PI/2 + Math.PI/4; A(rbox(0.035, 0.004, 0.004, 0.001), blk, 0.735, Math.sin(a)*0.0145, Math.cos(a)*0.0145, R); }
  // bipod: clamp under the gas block, legs folded back along the handguard
  A(rbox(0.034, 0.022, 0.034, 0.004), gunD, 0.565, -0.052, 0, R);
  add(C(0.006, 0.05, 8), metal, 0.565, -0.058, 0, R).rotation.x = Math.PI/2;
  for(const s of [-1,1]){
    rod(R, V(0.565, -0.06, 0.02*s), V(0.44, -0.066, 0.03*s), 0.0075, gun, 8);
    rod(R, V(0.45, -0.066, 0.03*s), V(0.385, -0.068, 0.033*s), 0.0058, metal, 8);
    A(rbox(0.016, 0.014, 0.018, 0.004), rub, 0.383, -0.068, 0.033*s, R);
    A(rbox(0.012, 0.016, 0.014, 0.003), gunD, 0.45, -0.066, 0.03*s, R);              // leg lock collar
  }
  // carrying handle folded up and over to the left, pivoting on the barrel collar
  A(rbox(0.03, 0.02, 0.018, 0.004), gunD, 0.282, 0.016, -0.016, R);
  rod(R, V(0.275, 0.022, -0.022), V(0.30, 0.05, -0.058), 0.0055, gunD, 8);
  rod(R, V(0.29, 0.022, -0.022), V(0.415, 0.05, -0.058), 0.0055, gunD, 8);
  rod(R, V(0.30, 0.05, -0.058), V(0.42, 0.05, -0.058), 0.0105, poly, 10);
  // vertical foregrip on the handguard bottom rail
  A(rbox(0.06, 0.01, 0.024, 0.003), gunD, VFGX, -0.058, 0, R);
  A(lathe([[0,-0.155],[0.014,-0.154],[0.017,-0.147],[0.0155,-0.115],[0.016,-0.075],[0.016,-0.059],[0,-0.058]], 14), poly, VFGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0158, 0.0018, 4, 14), gunD, VFGX, -0.085 - i*0.015, 0, R).rotation.x = Math.PI/2;
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.285, -0.022, -0.024, R);   // front sling loop
  // rear notch sight on the feed cover + optic (compact reflex sight on a rail mount)
  A(rbox(0.016, 0.014, 0.026, 0.003), gunD, 0.036, 0.057, 0, R);
  A(rbox(0.085, 0.014, 0.034, 0.003), gunD, 0.12, 0.062, 0, R);
  for(const x of [0.095, 0.145]){ add(C(0.006, 0.012, 8), gunD, x, 0.06, 0.021, R).rotation.x = Math.PI/2; A(rbox(0.008, 0.016, 0.004, 0.0015), gunD, x, 0.06, 0.028, R); }
  A(rbox(0.1, 0.044, 0.04, 0.008), gun, 0.12, 0.09, 0, R);
  add(C(0.024, 0.024, 16), gun, 0.172, 0.094, 0, R).rotation.z = Math.PI/2;           // front lens hood
  add(C(0.02, 0.002, 14), glassM, 0.185, 0.094, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.003, 0.028, 0.03, 0.001), glassM, 0.069, 0.094, 0, R);                     // rear window
  add(C(0.009, 0.014, 10), gunD, 0.12, 0.092, 0.025, R).rotation.x = Math.PI/2;      // brightness knob
  add(C(0.011, 0.01, 10), gunD, 0.12, 0.116, 0, R);                                  // battery cap
  // soft 125-round ammo pouch clipped under the left of the receiver, with belt feeding up into the tray
  A(rbox(0.12, 0.12, 0.075, 0.016), pouchM, 0.135, -0.1, -0.05, R);
  A(rbox(0.126, 0.03, 0.08, 0.008), pouchD, 0.135, -0.048, -0.05, R);                // lid
  A(rbox(0.06, 0.03, 0.03, 0.006), pouchD, 0.128, -0.032, -0.031, R);                // adapter to the feed port
  for(const x of [0.1, 0.17]){ A(rbox(0.016, 0.08, 0.004, 0.0015), web, x, -0.08, -0.089, R);
    A(rbox(0.018, 0.012, 0.006, 0.002), blk, x, -0.05, -0.091, R); }                  // straps + buckles
  for(const y of [-0.115, -0.14]) A(rbox(0.11, 0.012, 0.003, 0.001), web, 0.135, y, -0.089, R); // MOLLE strip
  A(rbox(0.004, 0.09, 0.07, 0.002), pouchD, 0.197, -0.1, -0.05, R);                  // front seam
  for(let i=0;i<3;i++){ const z = -0.044 - i*0.011, y = 0.004 - i*0.006;
    add(C(0.0058, 0.048, 8), brass, 0.12, y, z, R).rotation.z = Math.PI/2;
    add(cyl(0.0015, 0.0045, 0.018, 8), cu, 0.153, y, z, R).rotation.z = -Math.PI/2;
    A(rbox(0.01, 0.004, 0.012, 0.0015), gunD, 0.105, y + 0.005, z, R); }             // links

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
  // SLING: body loop over left shoulder / under right arm (chest), short straps on the rifle
  // =====================================================================
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.168, 0.15, -0.075), V(0.12, 0.25, -0.1), V(0.0, 0.31, -0.112), V(-0.12, 0.262, -0.1), V(-0.19, 0.19, -0.06), V(-0.214, 0.1, 0.0), V(-0.205, 0.035, 0.08), V(-0.145, 0.03, 0.162), V(0.0, 0.02, 0.205), V(0.1, 0.03, 0.18)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.032, 0.004, od, sc);
  const ladder = A(rbox(0.012, 0.03, 0.04, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const frontW = CH.localToWorld(sl[0].clone()), rearW = CH.localToWorld(sl[sl.length-1].clone());
  const fL = toL(R, frontW), rL = toL(R, rearW);
  strap(R, V(0.285, -0.026, -0.03), fL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  strap(R, V(-0.25, -0.083, -0.016), rL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, 0.285, -0.03, -0.03, R);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, -0.25, -0.088, -0.02, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
