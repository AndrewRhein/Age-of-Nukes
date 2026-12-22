// British paratrooper seconds after landing — same jointed base figure as the US Marine (THREE.Group bones on the
// real joint centres). Landing crouch, maroon beret, soft vest under a parachute harness with belly reserve, L85A3 at the
// ready, collapsed canopy behind and the lowered bergen beside him. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.215;                                           // vertical foregrip position on the rifle

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.850, 0);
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
  // body attitude: landing crouch, weight low over bent knees, leaning into the pull of the canopy
  J.hips.rotation.set(0, -14*D, -5*D);
  J.spine.rotation.set(0, -4*D, -7*D);
  J.chest.rotation.set(0, -4*D, -5*D);
  J.neck.rotation.set(0, 13*D, 8*D);
  J.head.rotation.set(0, 17*D, 5*D);
  J.l_clavicle.rotation.set(0, -16*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: feet planted (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.095, -0.17), V(1, 0, -0.22), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.21, 0.095, 0.17), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -30*D, 0));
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
  const B = J.chest.localToWorld(V(0.200, 0.185, 0.152));
  const qR = qEuler(4*D, 14*D, -13*D, 'YZX');
  const org = B.clone().sub(V(-0.340, -0.035, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -0.75, 1.3), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'uk-para', nation:'United Kingdom', name:'British Paratrooper',
  role:'Airborne rifleman just landed: harness on, canopy down, L85A3 up',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // multi-terrain camo: soft, mostly horizontal smears of green, brown and pale sand over a khaki base (own pattern)
  function mtp(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, rx, ry, al]) => { g.fillStyle = c; g.globalAlpha = al;
      for(let k=0;k<count;k++){ let cx = r()*n, cy = r()*n; const lobes = 3 + Math.floor(r()*4);
        for(let j=0;j<lobes;j++){ const ex = rx*(0.4+r()*0.8), ey = ry*(0.4+r()*0.8), a = (r()-0.5)*0.7;
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(cx+ox, cy+oy, ex, ey, a, 0, Math.PI*2); g.fill(); }
          cx += (r()-0.5)*rx*1.7; cy += (r()-0.5)*ry*1.6; } } });
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = mtp(4, '#67623f', [['#56603a', 20, 26, 12, 0.85], ['#3e4a2c', 14, 20, 8, 0.9], ['#4a3624', 15, 17, 4.5, 0.95], ['#958a62', 12, 13, 3, 0.9]], '#68663f');
  const cover = mtp(11, '#5d5a39', [['#4c5733', 20, 26, 12, 0.85], ['#38432a', 15, 20, 8, 0.9], ['#443222', 14, 17, 4.5, 0.95], ['#877d58', 11, 12, 3, 0.9]], '#5b5a38');
  const coy = paint(0x68623f, sm()), coyD = paint(0x524e33, sm()), web = paint(0x7f7650, sm());
  const tanM = paint(0x9c8f66, sm()), od = paint(0x3f4a30, sm()), odL = paint(0x55613e, sm());
  const skin = paint(0xd6a283, sm({roughness:0.78})), skinD = paint(0xb47a60, sm()), brow = M(0x7d4a28, sm());
  const glove = paint(0x6b6446, sm()), gloveD = paint(0x3c3a2c, sm());
  const bootM = paint(0x4b3424, sm()), bootD = paint(0x38271a, sm()), sole = M(0x241f1b, sm()), lace = M(0x33261c, sm());
  const maroon = paint(0x7a1f33, sm({roughness:0.95})), silver = M(0xb9bcbc, sm({roughness:0.35}));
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

  // ---------- body armour (soft vest) under the parachute harness ----------
  const FA = [0.116, 0.176], FO = [0.152, 0.190];
  const BA = [0.116, 0.176], BO = [0.146, 0.188];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -52, 52, 14), -0.118, 0.15, cover, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.145, 0.205, cover, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.118, 0.17, cover, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, cover, CH, 0.008);
  for(const m of CH.children.slice(-4)) if(m.isMesh) cuv(m.geometry);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.127, 0.188, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.10, 0.03]) plate(crescent(0.126, 0.187, 0.130, 0.192, t0+4, t1-4, 14), y, y+0.02, web, CH, 0.002);
    for(const tc of [100, 120]){ const tt = s*tc; plate(crescent(0.126, 0.188, 0.133, 0.195, tt-8, tt+8, 5), -0.05, 0.0, team, CH, 0.002); }
    // two magazine pouches each side with flaps
    for(const th of [54, 76]){ const a = th*s;
      onEll(A(rbox(0.045, 0.12, 0.06, 0.008), coy, 0, 0, 0, CH), 0.13, 0.19, a, -0.06, 0.02);
      onEll(A(rbox(0.051, 0.036, 0.064, 0.006), coyD, 0, 0, 0, CH), 0.13, 0.19, a, -0.012, 0.023);
      onEll(A(rbox(0.006, 0.03, 0.016, 0.002), web, 0, 0, 0, CH), 0.13, 0.19, a, -0.03, 0.049); }
    // main lift web: hip -> chest -> over the shoulder -> down the back
    const zz = 0.104*s, cen = V(0, 0.1, zz);
    strapPath(CH, [V(0.143,-0.115,0.09*s), V(0.146,0.02,0.096*s), V(0.142,0.16,zz), V(0.118,0.235,zz), V(0.06,0.292,zz), V(-0.03,0.302,zz), V(-0.11,0.258,zz), V(-0.146,0.17,0.095*s), V(-0.152,0.02,0.08*s)], 0.044, 0.009, web, cen);
    A(ell(0.075, 0.016, 0.036, 14, 8), coyD, -0.01, 0.286, zz, CH);
    // canopy release on the front of the shoulder, with cover and pull ring
    const cr = new THREE.Group(); CH.add(cr); cr.position.set(0.147, 0.165, zz); cr.rotation.z = 0.25;
    A(rbox(0.014, 0.062, 0.046, 0.004), metal, 0.004, 0, 0, cr); A(rbox(0.012, 0.032, 0.038, 0.004), silver, 0.013, 0.004, 0, cr);
    A(new THREE.TorusGeometry(0.011, 0.0028, 6, 14), silver, 0.02, -0.02, 0, cr).rotation.y = Math.PI/2;
    // D-ring to the reserve
    A(new THREE.TorusGeometry(0.017, 0.004, 6, 12), silver, 0.156, 0.005, 0.098*s, CH).rotation.y = Math.PI/2;
    A(rbox(0.012, 0.05, 0.024, 0.003), web, 0.156, -0.02, 0.098*s, CH);
  }
  // chest strap with quick-release buckle
  plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.006, FO[1]+0.006, -34, 34, 12), 0.072, 0.106, web, CH, 0.002);
  A(rbox(0.012, 0.046, 0.055, 0.004), metal, 0.162, 0.089, 0, CH);
  A(rbox(0.008, 0.024, 0.03, 0.003), silver, 0.169, 0.089, 0, CH);
  // reserve parachute across the stomach: pack, end flaps, pins, red ripcord handle
  A(rbox(0.092, 0.15, 0.27, 0.02), od, 0.192, -0.09, 0, CH);
  A(rbox(0.010, 0.13, 0.11, 0.004), odL, 0.240, -0.09, 0, CH);
  for(const z of [-0.09, 0.09]) A(rbox(0.012, 0.135, 0.055, 0.004), odL, 0.238, -0.09, z, CH);
  for(const y of [-0.13, -0.05]) A(rbox(0.006, 0.018, 0.272, 0.002), web, 0.241, y, 0, CH);
  for(const z of [-0.035, 0, 0.035]) add(C(0.005, 0.008, 8), silver, 0.247, -0.09, z, CH).rotation.z = Math.PI/2;
  A(rbox(0.05, 0.022, 0.12, 0.006), odL, 0.195, -0.012, 0, CH);                         // top carry handle
  A(rbox(0.014, 0.042, 0.026, 0.004), mats.red, 0.247, -0.09, 0.118, CH);              // ripcord handle
  A(new THREE.TorusGeometry(0.020, 0.0045, 6, 14), mats.red, 0.252, -0.09, 0.118, CH).rotation.y = Math.PI/2;
  // altimeter on the reserve's left end
  add(C(0.021, 0.014, 16), blk, 0.2, 0.0, -0.095, CH); add(C(0.017, 0.003, 16), tanM, 0.2, 0.008, -0.095, CH);
  // opened main pack on the back: flat container with its four flaps hanging loose
  onEll(A(rbox(0.05, 0.33, 0.25, 0.02), od, 0, 0, 0, CH), BO[0], BO[1], 180, 0.01, 0.02);
  onEll(A(rbox(0.012, 0.25, 0.19, 0.005), odL, 0, 0, 0, CH), BO[0], BO[1], 180, 0.02, 0.048);
  const flap = (w, h, x, y, z, rx, ry, rz) => { const f = A(rbox(0.010, h, w, 0.004), od, x, y, z, CH); f.rotation.set(rx, ry, rz); return f; };
  flap(0.2, 0.13, -0.225, -0.168, 0, 0, 0, -0.35);
  flap(0.2, 0.09, -0.215, 0.185, 0, 0, 0, 0.75);
  for(const s of [-1,1]){ flap(0.09, 0.26, -0.21, 0.01, 0.145*s, 0, -0.75*s, 0);
    for(const y of [-0.08, 0.0, 0.08]) add(C(0.006, 0.006, 8), silver, -0.218, y, 0.150*s, CH).rotation.z = Math.PI/2;
    A(tube([V(-0.2, 0.13, 0.05*s), V(-0.226, 0.06, 0.055*s), V(-0.206, -0.02, 0.07*s), V(-0.224, -0.1, 0.045*s)], 0.004, 16, 5), web, 0, 0, 0, CH); }  // stow loops
  for(let i=0;i<4;i++) A(rbox(0.012, 0.012, 0.15, 0.003), web, -0.203, -0.07+i*0.055, 0, CH);
  // personal radio on the left shoulder blade side + cable to the headset
  onEll(A(rbox(0.05, 0.11, 0.06, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -140, -0.05, 0.026);
  onEll(A(rbox(0.036, 0.05, 0.046, 0.005), gunD, 0, 0, 0, CH), 0.128, 0.19, -140, 0.02, 0.026);
  // harness saddle round the hips and leg straps
  A(lathe([[0.183,0.022],[0.191,0.024],[0.191,0.062],[0.176,0.064]], 24).scale(0.71, 1, 1), web, -0.004, 0, 0, H);
  A(rbox(0.012, 0.045, 0.06, 0.004), blk, 0.134, 0.043, 0, H);
  for(const s of [-1,1]){
    strapPath(H, [V(0.105, 0.05, 0.10*s), V(0.118, 0.0, 0.105*s), V(0.115, -0.05, 0.115*s)], 0.04, 0.007, web, V(0, 0, 0.08*s));
    const T = J[s > 0 ? 'r_thigh' : 'l_thigh'];
    A(new THREE.CylinderGeometry(0.0945, 0.0925, 0.044, 20).scale(1, 1, 0.95), web, 0, -0.095, 0, T);
    onLimb(A(rbox(0.012, 0.05, 0.05, 0.004), metal, 0, 0, 0, T), s, 62, -0.095, 0.095);
  }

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
    A(ell(0.018, 0.017, 0.022, 10, 8), skin, 0.066, 0.052, 0.043*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.106, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  for(const s of [-1,1]){
    A(ell(0.009, 0.0075, 0.013, 10, 8), M(0xe9e2d6, sm({roughness:0.4})), 0.0945, 0.078, 0.031*s, HD);   // eyes
    A(ell(0.0035, 0.0055, 0.0055, 8, 6), M(0x2c4a55, sm()), 0.1015, 0.078, 0.030*s, HD);
    A(rbox(0.012, 0.045, 0.012, 0.004), brow, 0.018, 0.075, 0.080*s, HD);                 // sideburn
  }
  // ---------- maroon beret, pulled down to his right, leather band with team-colour sides ----------
  const by = 0.128, bz = 0.86;
  const beret = lathe([[0.0935,0.0],[0.099,0.012],[0.113,0.022],[0.128,0.037],[0.131,0.050],[0.122,0.064],[0.096,0.078],[0.055,0.087],[0,0.089]], 32);
  { const P = beret.attributes.position; for(let i=0;i<P.count;i++){ let x=P.getX(i), y=P.getY(i), z=P.getZ(i)*bz; const h = Math.min(1, Math.max(0, (y-0.008)/0.035));
      const a = Math.atan2(z, x); y -= h*0.42*(z+0.012); z += h*0.016; x *= 1 + 0.02*Math.sin(a*5)*h; if(z > 0) z += h*0.010*Math.sin(a*3+0.6);
      P.setXYZ(i, x + 0.004, y, z); } beret.computeVertexNormals(); }
  const beM = maroon.clone(); beM.side = THREE.DoubleSide; beM.userData = maroon.userData;
  add(beret, beM, 0.002, by, 0, HD);
  const ring = (p0, p1, k, w, mat, n=24) => { for(let j=0;j<n;j++){ const f = a => V(0.006 + 0.0955*k*Math.cos(a), by, 0.0955*bz*k*Math.sin(a)); const a = f(p0+(p1-p0)*j/n), b = f(p0+(p1-p0)*(j+1)/n);
    strap(HD, a, b, w, 0.006, mat, a.clone().add(b).multiplyScalar(0.5).sub(V(0.006, by, 0)), 0.003); } };
  ring(0, Math.PI*2, 1.0, 0.018, blk, 20);
  for(const s of [-1,1]) ring(s*48*D, s*132*D, 1.05, 0.02, team, 6);
  { const g = new THREE.Group(); HD.add(g); g.position.set(0.105, by+0.034, -0.046); g.rotation.set(0, 0.42, 0.12);          // cap badge: plain winged disc
    A(rbox(0.012, 0.036, 0.034, 0.004), maroon, -0.004, 0, 0, g); add(C(0.010, 0.005, 14), silver, 0.004, 0, 0, g).rotation.z = Math.PI/2;
    for(const s of [-1,1]) A(rbox(0.004, 0.007, 0.018, 0.0015), silver, 0.004, 0.003, 0.014*s, g).rotation.x = -0.3*s; }
  for(const k of [-1,1]) A(rbox(0.004, 0.028, 0.006, 0.0015), blk, -0.092, by-0.014, 0.006*k, HD).rotation.x = 0.25*k;        // ribbon ends at the back
  // olive scarf wound round the neck, knot at the front
  A(lathe([[0.060,-0.03],[0.082,-0.028],[0.088,-0.008],[0.080,0.008],[0.084,0.02],[0.080,0.042],[0.066,0.054],[0.056,0.052]], 20), od, 0, 0, 0, NK).rotation.z = -0.12;
  A(tube([V(0.03,0.018,-0.075), V(0.078,0.004,-0.03), V(0.084,-0.004,0.03), V(0.03,0.012,0.078)], 0.012, 16, 6), odL, 0, 0, 0, NK);
  A(ell(0.018, 0.02, 0.024, 10, 8), odL, 0.082, -0.01, 0.02, NK);
  // personal-role-radio headset: left ear cup, neck band, boom microphone
  add(C(0.028, 0.02, 16), blk, -0.004, 0.072, -0.092, HD).rotation.x = Math.PI/2; add(C(0.018, 0.006, 14), gun, -0.004, 0.072, -0.104, HD).rotation.x = Math.PI/2;
  A(tube([V(-0.004, 0.072, -0.095), V(-0.07, 0.06, -0.078), V(-0.1, 0.055, 0), V(-0.07, 0.06, 0.078), V(-0.006, 0.072, 0.09)], 0.0045, 24, 5), blk, 0, 0, 0, HD);
  A(tube([V(0.008, 0.06, -0.098), V(0.06, 0.02, -0.088), V(0.105, 0.012, -0.045), V(0.112, 0.013, -0.022)], 0.003, 16, 5), blk, 0, 0, 0, HD);
  A(ell(0.008, 0.008, 0.013, 8, 6), blk, 0.111, 0.013, -0.018, HD);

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
    A(rbox(0.024, 0.125, 0.092, 0.011), cover, 0.050, -0.035, 0, SH);
    A(ell(0.018, 0.05, 0.036, 14, 10), coyD, 0.062, -0.035, 0, SH);
    A(rbox(0.006, 0.004, 0.05, 0.002), coy, 0.079, -0.035, 0, SH);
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
  // drop-leg pistol holster (Glock 17) on the right thigh
  { const T = J.r_thigh, hg = new THREE.Group(); T.add(hg); hg.position.set(-0.012, -0.21, 0.098); hg.rotation.y = 0.05;
    A(rbox(0.09, 0.13, 0.014, 0.005), coyD, 0, 0.0, 0, hg); A(rbox(0.05, 0.13, 0.034, 0.008), blk, 0.004, 0.0, 0.02, hg);
    const pg = A(rbox(0.034, 0.075, 0.024, 0.005), gunD, -0.018, 0.085, 0.02, hg); pg.rotation.z = 0.28;
    A(rbox(0.05, 0.022, 0.026, 0.004), gun, 0.004, 0.065, 0.02, hg); A(rbox(0.056, 0.014, 0.038, 0.004), web, 0.004, 0.02, 0.021, hg);
    A(new THREE.CylinderGeometry(0.0855, 0.083, 0.024, 18).scale(1, 1, 0.95), web, 0, -0.2, 0, T); }


  // =====================================================================
  // L85A3 (bullpup: magazine behind the grip), 0.785 m long, parented to the right hand via 'rifle'
  // =====================================================================
  const R = J.rifle, rz = m => { m.rotation.z = Math.PI/2; return m; }, rx = m => { m.rotation.x = Math.PI/2; return m; };
  extrude([[-0.332,0.030],[-0.10,0.034],[0.098,0.034],[0.104,0.028],[0.104,-0.022],[0.07,-0.046],[-0.03,-0.050],[-0.165,-0.050],[-0.235,-0.058],[-0.275,-0.088],[-0.332,-0.098]], 0.044, fde, 0, R, 0.006);   // body
  extrude([[-0.30,0.012],[-0.02,0.016],[-0.02,-0.012],[-0.30,-0.012]], 0.049, fde, 0, R, 0.003);          // receiver rib line
  A(rbox(0.014, 0.134, 0.046, 0.005), rub, -0.336, -0.034, 0, R);                                       // butt plate
  for(let i=0;i<5;i++) A(rbox(0.003, 0.004, 0.047, 0.001), gunD, -0.3435, -0.08+i*0.022, 0, R);
  A(rbox(0.15, 0.024, 0.047, 0.006), od, -0.215, 0.026, 0, R);                                          // cheek piece
  A(rbox(0.052, 0.02, 0.012, 0.003), gunD, -0.10, 0.004, 0.0235, R);                                    // ejection port
  A(rbox(0.09, 0.005, 0.003, 0.001), gunD, -0.03, 0.020, 0.0245, R);                                    // cocking slot
  rx(add(C(0.0055, 0.02, 8), gunD, -0.005, 0.020, 0.030, R)); add(new THREE.SphereGeometry(0.008, 8, 6), gunD, -0.005, 0.020, 0.040, R);
  for(const x of [-0.26, -0.03, 0.085]) rx(add(C(0.004, 0.052, 8), metal, x, -0.022, 0, R));
  A(rbox(0.018, 0.006, 0.006, 0.0015), gunD, -0.05, -0.03, -0.024, R); rx(add(C(0.006, 0.05, 10), gunD, -0.145, -0.03, 0, R));
  // magazine well and curved polymer magazine
  A(rbox(0.078, 0.032, 0.036, 0.004), fde, -0.105, -0.058, 0, R);
  extrude([[-0.136,-0.06],[-0.074,-0.06],[-0.069,-0.11],[-0.058,-0.16],[-0.042,-0.205],[-0.102,-0.222],[-0.119,-0.17],[-0.130,-0.115]], 0.026, blk, 0, R, 0.004);
  A(rbox(0.068, 0.012, 0.031, 0.004), blk, -0.071, -0.216, 0, R).rotation.z = 0.27;
  for(const k of [0,1,2]) A(rbox(0.045, 0.004, 0.0285, 0.0015), gun, -0.098+k*0.008, -0.11-k*0.028, 0, R).rotation.z = 0.22;
  // pistol grip, trigger and guard
  extrude([[0.018,-0.044],[0.066,-0.044],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.030, blk, 0, R, 0.005);
  A(rbox(0.066, 0.006, 0.012, 0.002), fde, 0.086, -0.084, 0, R); A(rbox(0.006, 0.05, 0.012, 0.002), fde, 0.117, -0.062, 0, R).rotation.z = -0.15;
  A(rbox(0.03, 0.02, 0.03, 0.003), fde, 0.103, -0.034, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.060, 0, R).rotation.z = 0.2;
  // free-float handguard with full top rail, side slots, vertical grip
  { const hg = add(new THREE.CylinderGeometry(0.0285, 0.0285, 0.25, 8), fde, 0.225, 0.004, 0, R); hg.rotation.set(Math.PI/8, 0, Math.PI/2); }
  A(rbox(0.42, 0.010, 0.021, 0.002), gun, 0.14, 0.036, 0, R);
  for(let i=0;i<26;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, -0.06 + i*0.0160, 0.042, 0, R);
  for(const s of [-1,1]) for(let i=0;i<5;i++) A(rbox(0.026, 0.009, 0.003, 0.001), gunD, 0.135 + i*0.045, 0.004, 0.0268*s, R);
  A(rbox(0.12, 0.008, 0.02, 0.002), gun, VFGX, -0.026, 0, R); A(rbox(0.04, 0.012, 0.024, 0.003), blk, VFGX, -0.034, 0, R);
  A(lathe([[0,-0.14],[0.014,-0.139],[0.017,-0.132],[0.0155,-0.1],[0.016,-0.06],[0.016,-0.038],[0,-0.037]], 14), blk, VFGX, 0, 0, R);
  // barrel, gas block, flash hider
  rz(add(C(0.0088, 0.09, 10), gun, 0.385, 0.004, 0, R)); A(rbox(0.024, 0.026, 0.02, 0.003), gun, 0.36, 0.012, 0, R);
  rz(add(C(0.0125, 0.05, 12), gunD, 0.425, 0.004, 0, R));
  for(let i=0;i<4;i++){ const a = i*Math.PI/2 + 0.4; A(rbox(0.03, 0.004, 0.004, 0.001), metal, 0.43, 0.004+Math.sin(a)*0.012, Math.cos(a)*0.012, R); }
  // combat sight: prismatic 4x body, rubber eyepiece, small reflex sight on top
  A(rbox(0.075, 0.012, 0.03, 0.003), gunD, 0.0, 0.047, 0, R); A(rbox(0.06, 0.02, 0.022, 0.004), fde, 0.0, 0.060, 0, R);
  A(rbox(0.09, 0.036, 0.038, 0.008), fde, 0.0, 0.082, 0, R);
  rz(add(cyl(0.024, 0.019, 0.045, 16), fde, 0.06, 0.082, 0, R)).rotation.z = -Math.PI/2; rz(add(C(0.0245, 0.01, 16), blk, 0.083, 0.082, 0, R)); rz(add(C(0.020, 0.002, 14), glassM, 0.0885, 0.082, 0, R));
  rz(add(C(0.0185, 0.045, 14), rub, -0.06, 0.082, 0, R)); rz(add(C(0.015, 0.002, 14), glassM, -0.083, 0.082, 0, R));
  rx(add(C(0.009, 0.05, 10), gunD, 0.0, 0.082, 0, R));
  A(rbox(0.034, 0.008, 0.026, 0.002), gunD, 0.0, 0.103, 0, R); A(rbox(0.006, 0.026, 0.028, 0.003), gunD, 0.012, 0.117, 0, R); A(rbox(0.002, 0.018, 0.020, 0.001), glassM, 0.0085, 0.118, 0, R);
  // laser module on the top rail, light on the right, sling loops
  A(rbox(0.07, 0.03, 0.05, 0.005), tanM, 0.285, 0.056, 0, R); for(const z of [-0.013, 0.013]) rz(add(C(0.007, 0.004, 10), glassM, 0.321, 0.058, z, R));
  rz(add(C(0.0125, 0.08, 12), blk, 0.29, 0.004, 0.041, R)); rz(add(C(0.0155, 0.02, 14), blk, 0.335, 0.004, 0.041, R)); rz(add(C(0.013, 0.002, 12), M(0xe8e4d0, {roughness:0.3}), 0.346, 0.004, 0.041, R));
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.15, 0.0, -0.034, R); A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, -0.27, -0.03, -0.029, R);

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
  // LANDING GEAR (built after the bulk step, straight in world space): risers, lines, collapsed canopy,
  // lowered bergen on its line. 'canopy' and 'bergen' are separate groups, so the game can drop them.
  // =====================================================================
  const canopy = new THREE.Group(); canopy.name = 'canopy'; root.add(canopy);
  const lineEnds = [];
  { const cx = -0.93, len = 0.72, NG = 16, NU = 12, SUB = 4, yaw = 0.0;
    const surf = (u, v) => { // u 0 = mouth, 1 = apex; v = angle round the mouth
      const gore = Math.abs(Math.sin(v*NG/2)), r = Math.pow(Math.max(0, 1 - u*u), 0.55)*(1 + 0.05*Math.sin(v*3+u*4));
      const sag = 1 - 0.34*Math.exp(-Math.pow((u-0.42)/0.17, 2))*Math.max(0, Math.sin(v+0.25));                 // buckled in the middle, losing its air
      const rr = r*(0.92 + 0.10*gore);
      const x = cx - len*u - 0.05*Math.sin(v*2+1)*(1-u) + 0.02*Math.sin(v*5);
      const y = 0.17 + 0.36*rr*Math.sin(v)*sag + 0.025*Math.sin(v*5+u*9)*(1-u), z = 0.60*rr*Math.cos(v) + 0.05*Math.sin(u*7);
      return V(x, Math.max(0.004, y), z); };
    const gm = [paint(0x4d5a38, sm({side:THREE.DoubleSide})), paint(0x5f6c45, sm({side:THREE.DoubleSide}))], tmD = team.clone(); tmD.side = THREE.DoubleSide;
    for(let g=0;g<NG;g++){
      const patch = (u0, u1, nu, mat, lift) => { const pos = [], idx = [];
        for(let i=0;i<=nu;i++) for(let j=0;j<=SUB;j++){ const p = surf(u0+(u1-u0)*i/nu, (g+j/SUB)/NG*Math.PI*2); if(lift){ const c = V(p.x, 0.17, 0); const n = p.clone().sub(c).normalize(); p.addScaledVector(n, lift); p.y = Math.max(0.004, p.y); } pos.push(p.x, p.y, p.z); }
        for(let i=0;i<nu;i++) for(let j=0;j<SUB;j++){ const a = i*(SUB+1)+j, b = a+1, c = a+SUB+1, d = c+1; idx.push(a,b,c, b,d,c); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); q.setIndex(idx); q.computeVertexNormals(); add(q, mat, 0, 0, 0, canopy); };
      patch(0, 0.995, NU, gm[g%2]);
      if(g < NG/2) patch(0.03, 0.12, 2, tmD, 0.006);                       // team-colour skirt band on the upper gores
      const e = surf(0, g/NG*Math.PI*2); lineEnds.push(e);
      const seamP = []; for(let i=0;i<=8;i++) { const p = surf(i/8*0.98, g/NG*Math.PI*2); p.y += 0.002; seamP.push(p); } if(g > 0 && g < NG/2) add(tube(seamP, 0.004, 16, 4), web, 0, 0, 0, canopy);
    }
    const ap = surf(0.99, 1.2); add(ell(0.03, 0.035, 0.05, 10, 8), web, ap.x, ap.y, ap.z, canopy);
  }
  root.updateMatrixWorld(true);
  const chW = (x, y, z) => CH.localToWorld(V(x*chestK[0], y, z*chestK[1]*shoulderK(y)));
  for(const s of [-1,1]){
    const a = chW(0.05, 0.300, 0.104*s), b = chW(-0.05, 0.318, 0.106*s), c = chW(-0.17, 0.30, 0.108*s), e = V(-0.60, 0.80, 0.15*s);
    strapPath(canopy, [a, b, c, e], 0.036, 0.006, web, V(-0.2, 0.6, c.z));
    const lk = A(rbox(0.03, 0.022, 0.05, 0.004), silver, e.x, e.y, e.z, canopy); lk.rotation.z = 0.9;
    lineEnds.forEach((p, i) => { const right = Math.cos(i/16*Math.PI*2); if(right*s > 0.05 || (Math.abs(right) <= 0.05 && s > 0)) rod(canopy, e.clone().add(V(0, 0, (i%4-1.5)*0.01)), p, 0.0022, tanM, 4); });
  }
  // --- bergen, lowered on its line and standing on the ground to his left ---
  const bg = new THREE.Group(); bg.name = 'bergen'; root.add(bg); bg.position.set(-0.10, 0, -0.70); bg.rotation.y = -1.25;
  A(rbox(0.27, 0.54, 0.36, 0.035), uni, 0, 0.272, 0, bg);                                      // main sack
  A(rbox(0.29, 0.10, 0.38, 0.03), cover, 0.005, 0.575, 0, bg);                                 // lid
  A(rbox(0.012, 0.05, 0.28, 0.004), coyD, 0.150, 0.575, 0, bg);                                // lid zip flap
  A(rbox(0.07, 0.30, 0.24, 0.02), cover, 0.155, 0.19, 0, bg);                                  // front pocket
  A(rbox(0.076, 0.05, 0.25, 0.012), uni, 0.157, 0.335, 0, bg);
  for(const s of [-1,1]){
    A(rbox(0.18, 0.40, 0.11, 0.03), cover, 0.01, 0.232, 0.225*s, bg);                          // side pouch
    A(rbox(0.19, 0.06, 0.118, 0.015), uni, 0.01, 0.435, 0.226*s, bg);
    for(const y of [0.12, 0.30]) A(rbox(0.186, 0.022, 0.122, 0.003), web, 0.01, y, 0.225*s, bg);
    A(rbox(0.014, 0.24, 0.03, 0.003), web, 0.192, 0.22, 0.07*s, bg);                         // compression straps
    A(rbox(0.016, 0.022, 0.036, 0.003), blk, 0.197, 0.26, 0.07*s, bg);
    A(rbox(0.008, 0.10, 0.025, 0.002), web, 0.142, 0.48, 0.11*s, bg);
    A(rbox(0.035, 0.40, 0.06, 0.012), coyD, -0.145, 0.33, 0.09*s, bg);                       // shoulder straps
  }
  A(rbox(0.04, 0.09, 0.34, 0.015), coyD, -0.145, 0.10, 0, bg);                               // hip pad
  for(const y of [0.05, 0.42]) A(rbox(0.285, 0.026, 0.372, 0.003), web, 0, y, 0, bg);          // lowering harness
  A(cyl(0.05, 0.05, 0.38, 14), odL, 0.0, 0.665, 0, bg).rotation.x = Math.PI/2;                   // rolled mat on the lid
  for(const z of [-0.12, 0.12]) A(cyl(0.0525, 0.0525, 0.022, 14), web, 0.0, 0.665, z, bg).rotation.x = Math.PI/2;
  add(C(0.017, 0.004, 14), mats.dark, 0, 0.665, 0.191, bg).rotation.x = Math.PI/2;
  A(rbox(0.012, 0.055, 0.12, 0.004), team, 0.192, 0.12, 0, bg);                               // team tag
  // helmet clipped to the front of the bergen
  { const hg = new THREE.Group(); bg.add(hg); hg.position.set(0.195, 0.475, 0); hg.rotation.z = -1.15;
    const dome = new THREE.SphereGeometry(1, 20, 9, 0, Math.PI*2, 0, Math.PI*0.52).scale(0.13, 0.12, 0.115); const cm = cover.clone(); cm.side = THREE.DoubleSide; cm.userData = cover.userData;
    add(cuv(dome), cm, 0, 0, 0, hg); A(new THREE.TorusGeometry(1, 0.045, 6, 28).rotateX(Math.PI/2).scale(0.13, 0.09, 0.115), od, 0, -0.004, 0, hg);
    A(new THREE.TorusGeometry(1, 0.05, 5, 24).rotateX(Math.PI/2).scale(0.122, 0.12, 0.108), team, 0, 0.045, 0, hg);
    A(rbox(0.016, 0.04, 0.05, 0.004), blk, 0.118, 0.052, 0, hg).rotation.z = 0.4; }
  // lowering line: from the harness at his left hip, down to a loose coil, up to the bergen
  root.updateMatrixWorld(true);
  const hipA = H.localToWorld(V(0.0, 0.043, -0.236)), top = bg.localToWorld(V(-0.145, 0.42, 0.0));
  A(rbox(0.03, 0.05, 0.02, 0.004), metal, 0.0, 0.03, -0.24, H);
  const coil = [], cc = V(0.22, 0.0, -0.50);
  for(let i=0;i<=30;i++){ const a = -0.6 + i/30*Math.PI*4.6, r = 0.085 + 0.018*Math.sin(i*0.9); coil.push(V(cc.x + Math.cos(a)*r, 0.007 + i*0.0004, cc.z + Math.sin(a)*r*0.9)); }
  add(tube([hipA, hipA.clone().add(V(0.05, -0.25, -0.06)), V(0.22, 0.25, -0.40), V(0.32, 0.03, -0.46)].concat(coil, [V(0.12, 0.012, -0.55), V(0.02, 0.16, -0.54), top]), 0.0065, 220, 5), web, 0, 0, 0, bg.parent);
  // short sling from the butt to the harness
  { const a = V(-0.27, -0.035, -0.03), b = toL(R, chW(0.146, 0.05, 0.096)); strap(R, a, b, 0.028, 0.004, od, V(0, 0, -1), 0.02); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
