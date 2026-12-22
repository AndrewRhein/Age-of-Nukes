// KSK breacher (Germany) — crouched entry stance, pump shotgun at high ready, enforcer ram and bolt
// cutters crossed on the back; ball cap, headset and beard, sleeves rolled. Built on the shared jointed
// body (71). Axes: +X front, +Y up, +Z his right.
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
const PUMPX = 0.315;                                         // left-hand position on the pump fore-end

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
  // body attitude: wide, low, weight forward; gun angled up across the chest, eyes ahead
  J.hips.position.y = 0.868;
  J.hips.rotation.set(0, -4*D, -7*D);
  J.spine.rotation.set(0, 4*D, -5*D);
  J.chest.rotation.set(0, 6*D, -3*D);
  J.neck.rotation.set(0, -4*D, 5*D);
  J.head.rotation.set(0, -8*D, 6*D);
  J.l_clavicle.rotation.set(0, -12*D, 0);
  J.r_clavicle.rotation.set(0, 8*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.215, 0.095, -0.20), V(1, 0, -0.34), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.235, 0.095, 0.215), V(1, 0, 0.55), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 12*D, 0)); setWQ(J.r_foot, qEuler(0, -34*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver, the rest wrapped
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6, 4], middle:[76, 88], ring:[80, 88], pinky:[84, 86]}
                       : {index:[62, 66], middle:[64, 70], ring:[66, 70], pinky:[70, 72]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 48)*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // shotgun frame: x along the bore, y up, z the gun's right
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(PUMPX, -0.03, 0), V(1, 0, 0), -68*D, -1, V(0.0, -0.066, 0.042));
  // high ready: butt low against the right chest, muzzle up and across to the left
  const B = J.chest.localToWorld(V(0.225, 0.0, 0.175));
  const qR = qEuler(8*D, 40*D, 27*D, 'YZX');
  const org = B.clone().sub(V(-0.29, -0.06, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.15, -0.8, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.0, -1, -0.9), LUA, LFA, 1);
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
  id:'de-breacher', name:'German KSK Breacher', nation:'Germany',
  role:'Door breacher: pump shotgun, enforcer ram and bolt cutters',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own spotted camouflage: clusters of small irregular dots in four colours
  function dots(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([col, count, num, rad]) => { g.fillStyle = col;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, sp = rad*(2.2 + r()*2.4);
        for(let j=0;j<num;j++){ const x = cx + (r()+r()-1)*sp*1.5, y = cy + (r()+r()-1)*sp, q = rad*(0.45 + r()*0.75), a = r()*3, e = 0.7 + r()*0.3;
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(x+ox, y+oy, q, q*e, a, 0, 7); g.fill(); } } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const FLK = [['#4f6136', 34, 15, 9], ['#2f4027', 30, 13, 8.5], ['#6b4229', 19, 11, 6.5], ['#181b15', 17, 9, 5.5]];
  const uni = dots(3, '#7d7f59', FLK, '#4e5a38');
  const cover = dots(8, '#7d7f59', FLK, '#4e5a38');
  const coy = paint(0x3f4434, sm()), coyD = paint(0x2f3328, sm()), web = paint(0x4d5240, sm());
  const tanM = paint(0x8b7f5e, sm()), od = paint(0x393d2f, sm()), cap = paint(0x5d5a41, sm()), capD = paint(0x4a4734, sm());
  const skin = paint(0xc99272, sm({roughness:0.78})), skinD = paint(0xa36b55, sm()), brow = M(0x5a3318, sm()), beard = paint(0x7a4522, sm()), beardD = paint(0x63371b, sm());
  const glove = paint(0x3a3c38, sm()), gloveD = paint(0x232522, sm());
  const bootM = paint(0x5f5138, sm()), bootD = paint(0x3d3527, sm()), sole = M(0x1b1a18, sm()), lace = M(0x25231f, sm());
  const blk = M(0x232425, sm({roughness:0.6})), gun = M(0x2b2d2f, sm({roughness:0.45})), gunD = M(0x1a1b1c, sm({roughness:0.6}));
  const rub = M(0x1b1b1b, sm()), metal = M(0x7b7d7e, sm({roughness:0.4})), brass = M(0xb08d3c, sm({roughness:0.4})), shellR = M(0xa92a20, sm());
  const ramM = paint(0x24282b, sm({roughness:0.5})), ramR = M(0xb23323, sm()), white = M(0xe4e1d6, sm()), yel = M(0xd9b22c, sm());
  const amber = M(0xe0b45a, {roughness:0.12, transparent:true, opacity:0.38, side:THREE.DoubleSide, flatShading:false, depthWrite:false});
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

  // ---------- low-profile plate carrier: slick front with shell loops, small back panel ----------
  const FA = [0.116, 0.176], FO = [0.152, 0.190], BA = [0.116, 0.176], BO = [0.146, 0.188];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -42, 42, 14), -0.10, 0.13, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -29, 29, 10), 0.125, 0.19, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 136, 224, 14), -0.10, 0.15, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 150, 210, 10), 0.145, 0.2, coy, CH, 0.008);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 39 : -141, t1 = s > 0 ? 141 : -39;
    for(const [y0, y1] of [[-0.098, -0.048], [-0.036, 0.014]]) plate(crescent(0.112, 0.172, 0.126, 0.188, t0, t1, 14), y0, y1, coyD, CH, 0.005);  // skeleton cummerbund
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.124, 0.186, 0.131, 0.194, tt-9, tt+9, 5), -0.03, 0.008, team, CH, 0.002); }
    A(rbox(0.012, 0.09, 0.02, 0.003), web, 0.0, -0.042, 0.189*s, CH).rotation.y = Math.PI/2;
    const st = A(new THREE.TorusGeometry(0.128, 0.010, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.03, 1, 2.2);
    A(ell(0.07, 0.015, 0.032, 14, 8), coyD, -0.01, 0.281, 0.102*s, CH);
    A(rbox(0.022, 0.03, 0.044, 0.004), blk, 0.129, 0.2, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.044, 0.004), web, -0.128, 0.2, 0.1*s, CH).rotation.z = 0.6;
  }
  // shotshell card across the chest: nine red shells in elastic loops
  plate(crescent(FO[0]-0.004, FO[1]-0.002, FO[0]+0.006, FO[1]+0.006, -31, 31, 12), 0.028, 0.105, od, CH, 0.002);
  for(let i=0;i<9;i++){ const th = -26 + i*6.5;
    onEll(add(C(0.0095, 0.058, 12), shellR, 0, 0, 0, CH), FO[0]+0.006, FO[1]+0.006, th, 0.076, 0.008);
    onEll(add(C(0.0102, 0.016, 12), brass, 0, 0, 0, CH), FO[0]+0.006, FO[1]+0.006, th, 0.041, 0.008);
    onEll(A(rbox(0.018, 0.018, 0.024, 0.003), web, 0, 0, 0, CH), FO[0]+0.006, FO[1]+0.006, th, 0.066, 0.006); }
  A(rbox(0.012, 0.035, 0.09, 0.003), tanM, 0.152, 0.148, 0, CH);                          // blank hook-and-loop field
  // front row: two pistol mags, charge pouch, two flashbangs
  for(const th of [-30, -20]){ onEll(A(rbox(0.032, 0.085, 0.032, 0.005), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.05, 0.014);
    onEll(A(rbox(0.022, 0.03, 0.026, 0.003), gunD, 0, 0, 0, CH), FO[0], FO[1], th, 0.0, 0.014); }
  onEll(A(rbox(0.042, 0.095, 0.09, 0.009), coy, 0, 0, 0, CH), FO[0], FO[1], -3, -0.05, 0.018); onEll(A(rbox(0.047, 0.032, 0.095, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], -3, -0.008, 0.02);
  onEll(A(rbox(0.006, 0.05, 0.02, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], -3, -0.035, 0.045);
  for(const th of [19, 31]){ onEll(A(rbox(0.036, 0.06, 0.044, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.07, 0.015);
    onEll(add(C(0.0165, 0.085, 12), metal, 0, 0, 0, CH), FO[0], FO[1], th, -0.035, 0.016); onEll(add(C(0.0172, 0.012, 12), yel, 0, 0, 0, CH), FO[0], FO[1], th, -0.012, 0.016);
    onEll(add(C(0.009, 0.022, 10), gunD, 0, 0, 0, CH), FO[0], FO[1], th, 0.014, 0.016); onEll(A(rbox(0.005, 0.045, 0.01, 0.002), gunD, 0, 0, 0, CH), FO[0], FO[1], th, 0.004, 0.034); }
  // radio, left rear, with whip antenna and headset lead
  const rg = new THREE.Group(); CH.add(rg); onEll(rg, 0.126, 0.188, -126, -0.03, 0.026);
  A(rbox(0.045, 0.1, 0.07, 0.008), coyD, 0, -0.01, 0, rg); A(rbox(0.038, 0.06, 0.058, 0.005), gunD, 0, 0.065, 0, rg);
  add(C(0.008, 0.016, 10), blk, 0, 0.1, 0.015, rg); add(C(0.006, 0.014, 10), blk, 0, 0.1, -0.012, rg); rod(rg, V(0, 0.09, -0.02), V(-0.02, 0.36, -0.03), 0.0032, blk, 6, 0.002);
  A(rbox(0.018, 0.034, 0.03, 0.005), blk, 0.138, 0.165, -0.098, CH).rotation.z = -0.5;                  // push-to-talk
  // back panel dressing
  for(const y of [-0.08, -0.046, -0.012]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 142, 218, 12), y, y+0.022, web, CH, 0.002);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.066,-0.035],[0.063,0.02],[0.060,0.07],[0.059,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(lathe([[0.066,-0.035],[0.074,-0.028],[0.073,0.004],[0.064,0.012]], 18), od, 0, 0, 0, NK);            // neck scarf
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.073, 0.076, 0.067, 20, 14), skin, 0.024, 0.036, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.021, 0.022, 0.024, 14, 10), skin, 0.066, 0.056, 0.042*s, HD);
    A(ell(0.007, 0.0075, 0.0135, 10, 8), white, 0.0965, 0.082, 0.031*s, HD).rotation.y = -0.32*s;
    A(ell(0.005, 0.0065, 0.0065, 8, 6), M(0x3b566b, sm()), 0.1015, 0.0815, 0.031*s, HD);
    A(rbox(0.01, 0.009, 0.034, 0.003), brow, 0.1015, 0.1, 0.031*s, HD).rotation.set(0.1*s, -0.25*s, 0);
    // full beard: cheeks, jaw line, moustache half
    A(ell(0.044, 0.044, 0.022, 14, 10), beard, 0.03, 0.02, 0.05*s, HD);
    A(ell(0.026, 0.042, 0.013, 12, 10), beard, 0.0, 0.05, 0.068*s, HD);
    A(ell(0.028, 0.026, 0.026, 12, 8), beard, 0.066, 0.0, 0.032*s, HD);
    const mo = A(ell(0.013, 0.0085, 0.024, 12, 8), beardD, 0.0995, 0.0275, 0.017*s, HD); mo.rotation.set(0.32*s, -0.35*s, 0);
  }
  A(ell(0.036, 0.034, 0.04, 14, 10), beard, 0.072, -0.018, 0, HD); A(ell(0.026, 0.026, 0.026, 12, 8), beardD, 0.081, -0.038, 0, HD);
  A(rbox(0.008, 0.006, 0.026, 0.002), skinD, 0.0985, 0.0165, 0, HD);
  A(ell(0.028, 0.015, 0.066, 14, 8), skin, 0.086, 0.1, 0, HD);
  A(ell(0.019, 0.027, 0.012, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = -0.3;
  A(ell(0.014, 0.012, 0.0155, 10, 8), skin, 0.112, 0.044, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.40*Math.PI).scale(0.102, 0.115, 0.083), beard, 0.008, 0.088, 0, HD); // hair
  // amber shooting glasses
  add(new THREE.CylinderGeometry(0.114, 0.112, 0.036, 20, 1, true, Math.PI/2 - 56*D, 112*D), amber, 0.004, 0.08, 0, HD).castShadow = false;
  add(new THREE.CylinderGeometry(0.1155, 0.1155, 0.006, 20, 1, true, Math.PI/2 - 58*D, 116*D), M(0x222222, {side:THREE.DoubleSide}), 0.004, 0.099, 0, HD);
  for(const s of [-1,1]) strap(HD, V(0.004+0.115*Math.cos(56*D), 0.097, 0.115*Math.sin(56*D)*s), V(-0.012, 0.09, 0.085*s), 0.007, 0.003, blk, V(0, 0, s));
  // ---------- ball cap ----------
  const CY = 0.112, cx = 0.008;
  const crown = lathe([[1.0,0],[1.0,0.12],[0.985,0.35],[0.92,0.6],[0.78,0.82],[0.5,0.96],[0.2,1.0],[0,1.005]], 28).scale(0.109, 0.106, 0.091);
  A(crown, cap, cx, CY, 0, HD);
  A(lathe([[0.985,-0.02],[1.018,-0.02],[1.018,0.14],[0.985,0.14]], 28).scale(0.109, 0.106, 0.091), capD, cx, CY, 0, HD);
  const cpt = (ph, y, k) => { const q = Math.max(0, 1 - Math.pow(Math.max(0, y-0.12)/0.9, 2.4)); const f = Math.pow(q, 0.5)*k; return V(cx + 0.109*f*Math.cos(ph), CY + 0.106*y, 0.091*f*Math.sin(ph)); };
  for(let i=0;i<6;i++){ const ph = (i*60+30)*D, pts = []; const prof = [[1.0,0.12],[0.985,0.35],[0.92,0.6],[0.78,0.82],[0.5,0.96],[0.2,1.0]];
    prof.forEach(([r,y]) => pts.push(V(cx+0.109*r*1.008*Math.cos(ph), CY+0.106*y*1.004, 0.091*r*1.008*Math.sin(ph)))); A(tube(pts, 0.0022, 16, 4), capD, 0, 0, 0, HD); }
  add(C(0.008, 0.007, 10), capD, cx, CY+0.108, 0, HD);
  // curved bill
  { const nu = 14, nv = 5, pos = [], idx = []; const P = (u, v, t) => { const a = (-62 + 124*u)*D, r0x = 0.104, r0z = 0.088; const out = 0.078*v*Math.pow(Math.max(0, Math.cos(a*1.25)), 0.55);
      const x = cx + r0x*Math.cos(a) + out, z = r0z*Math.sin(a)*(1 - 0.1*v); return [x, CY + 0.006 - 0.012*v - 3.4*z*z*(0.6+0.4*v) + t, z]; };
    for(const t of [0.003, -0.003]) for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++) pos.push(...P(j/nu, i/nv, t));
    const W = nu+1, N0 = W*(nv+1);
    for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const a = i*W+j, b = a+1, c = a+W, d = c+1; idx.push(a, b, c, b, d, c, a+N0, c+N0, b+N0, b+N0, c+N0, d+N0); }
    for(let j=0;j<nu;j++){ const a = nv*W+j; idx.push(a, a+1, a+N0, a+1, a+1+N0, a+N0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4734), roughness:0.9, side:THREE.DoubleSide}); add(g, bm, 0, 0, 0, HD); }
  // team band round the cap + blank patch
  for(const s of [-1,1]){ const pts = []; for(let j=0;j<=16;j++){ const ph = s*(34 + j*7.4)*D; pts.push(V(cx+0.1125*Math.cos(ph), CY+0.024, 0.0945*Math.sin(ph))); }
    for(let j=0;j<16;j++) strap(HD, pts[j], pts[j+1], 0.024, 0.005, team, V(pts[j].x-cx, 0, pts[j].z), 0.003); }
  A(rbox(0.005, 0.036, 0.055, 0.002), tanM, cx+0.104, CY+0.052, 0, HD).rotation.z = 0.12;
  // ---------- headset: band over the cap, ear cups, boom mic ----------
  { const pts = []; for(let i=0;i<=20;i++){ const a = (i/20)*Math.PI; pts.push(V(-0.004, 0.082 + 0.146*Math.sin(a), 0.101*Math.cos(a))); }
    for(let i=0;i<20;i++) strap(HD, pts[i], pts[i+1], 0.02, 0.007, blk, pts[i].clone().add(pts[i+1]).multiplyScalar(0.5).sub(V(-0.004, 0.082, 0)), 0.004);
    for(let i=7;i<13;i++) strap(HD, pts[i].clone().add(V(0, 0.005, 0)), pts[i+1].clone().add(V(0, 0.005, 0)), 0.028, 0.007, od, V(0, 1, 0), 0.004); }
  for(const s of [-1,1]){
    A(rbox(0.062, 0.078, 0.02, 0.009), blk, -0.004, 0.07, 0.086*s, HD);
    A(rbox(0.058, 0.074, 0.022, 0.01), od, -0.004, 0.07, 0.102*s, HD); A(rbox(0.034, 0.044, 0.006, 0.003), coyD, -0.004, 0.066, 0.1145*s, HD);
    add(C(0.005, 0.01, 8), blk, 0.012, 0.106, 0.104*s, HD);
  }
  add(tube([V(0.012, 0.045, -0.104), V(0.05, 0.018, -0.1), V(0.09, 0.008, -0.076), V(0.116, 0.012, -0.042)], 0.003, 20, 5), blk, 0, 0, 0, HD); A(ell(0.011, 0.009, 0.015, 10, 8), rub, 0.118, 0.012, -0.034, HD);
  add(tube([V(-0.02, 0.036, -0.1), V(-0.05, -0.02, -0.095), V(-0.075, -0.085, -0.09), V(-0.09, -0.15, -0.1)], 0.0034, 20, 5), blk, 0, 0, 0, HD);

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
    A(capsule(LFA, 0.033, 0.024, 16, [[0.036,-0.02],[0.0435,-0.06],[0.038,-0.14],[0.0295,-0.21],[0.0255,-0.24]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    A(lathe([[0.044,-0.055],[0.0505,-0.05],[0.052,-0.03],[0.0495,-0.01],[0.044,0.0]], 18), uni, 0, 0, 0, FAr); A(new THREE.TorusGeometry(0.0485, 0.005, 6, 20), uni, 0, -0.03, 0, FAr).rotation.x = Math.PI/2; // rolled sleeve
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
  // PUMP SHOTGUN (the 'rifle' joint; x along the bore, origin above the grip)
  // =====================================================================
  const R = J.rifle;
  const ax = m => { m.rotation.z = Math.PI/2; return m; };
  extrude([[-0.03,0.022],[0.185,0.028],[0.195,0.02],[0.195,-0.05],[0.06,-0.054],[0.0,-0.05],[-0.035,-0.02]], 0.036, gun, 0, R, 0.006);     // receiver
  A(rbox(0.075, 0.018, 0.003, 0.001), gunD, 0.115, 0.004, 0.0195, R);                 // ejection port
  A(rbox(0.07, 0.008, 0.02, 0.002), gunD, 0.12, -0.054, 0, R);                        // loading gate
  A(rbox(0.066, 0.006, 0.012, 0.002), gun, 0.086, -0.086, 0, R); A(rbox(0.006, 0.034, 0.012, 0.002), gun, 0.117, -0.07, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), metal, 0.08, -0.068, 0, R).rotation.z = 0.2;
  extrude([[0.022,-0.046],[0.066,-0.046],[0.056,-0.08],[0.038,-0.168],[-0.008,-0.168],[0.004,-0.12],[0.008,-0.08]], 0.031, blk, 0, R, 0.006);   // pistol grip
  // telescoping stock with recoil pad and cheek rest
  ax(add(C(0.0165, 0.2, 12), gun, -0.115, -0.006, 0, R)); ax(add(C(0.021, 0.014, 12), gunD, -0.034, -0.006, 0, R));
  extrude([[-0.12,0.014],[-0.262,0.018],[-0.276,0.01],[-0.276,-0.118],[-0.256,-0.122],[-0.18,-0.06],[-0.125,-0.034]], 0.042, blk, 0, R, 0.006);
  A(rbox(0.022, 0.14, 0.046, 0.008), rub, -0.284, -0.053, 0, R); A(rbox(0.08, 0.012, 0.038, 0.004), blk, -0.2, 0.022, 0, R);
  // barrel, magazine tube, clamp, vented stand-off muzzle
  ax(add(C(0.0125, 0.40, 14), gun, 0.385, 0.010, 0, R)); ax(add(C(0.0135, 0.34, 14), gun, 0.36, -0.024, 0, R)); ax(add(C(0.0155, 0.022, 14), gunD, 0.535, -0.024, 0, R));
  A(rbox(0.018, 0.062, 0.03, 0.005), gunD, 0.505, -0.007, 0, R);
  ax(add(C(0.0185, 0.075, 14), gunD, 0.61, 0.010, 0, R)); for(let i=0;i<6;i++){ const a = i*60*D; const t = ax(add(cyl(0.0008, 0.0055, 0.018, 5), gunD, 0.654, 0.010 + 0.0135*Math.cos(a), 0.0135*Math.sin(a), R)); t.rotation.z = -Math.PI/2; }
  for(const x of [0.595, 0.622]) ax(add(C(0.0192, 0.007, 14), metal, x, 0.010, 0, R));
  // ribbed pump fore-end
  A(rbox(0.165, 0.046, 0.044, 0.012), blk, PUMPX, -0.027, 0, R); for(let i=0;i<8;i++) A(rbox(0.006, 0.05, 0.048, 0.01), gunD, PUMPX-0.063+i*0.018, -0.027, 0, R);
  for(const s of [-1,1]) A(rbox(0.09, 0.006, 0.004, 0.001), metal, 0.2, -0.024, 0.0165*s, R);
  // top rail, red-dot sight, front sight
  A(rbox(0.15, 0.008, 0.021, 0.002), gunD, 0.09, 0.031, 0, R); for(let i=0;i<9;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gun, 0.026+i*0.016, 0.036, 0, R);
  A(rbox(0.05, 0.014, 0.03, 0.003), blk, 0.09, 0.042, 0, R); A(rbox(0.05, 0.008, 0.034, 0.003), blk, 0.09, 0.084, 0, R);
  for(const z of [-0.0155, 0.0155]) A(rbox(0.046, 0.036, 0.004, 0.0015), blk, 0.09, 0.064, z, R);
  A(rbox(0.003, 0.032, 0.028, 0.001), M(0x6a2f2a, sm({roughness:0.15})), 0.106, 0.064, 0, R); add(C(0.005, 0.006, 8), gunD, 0.08, 0.064, 0.019, R).rotation.x = Math.PI/2;
  A(rbox(0.014, 0.018, 0.005, 0.0015), gunD, 0.56, 0.030, 0, R); add(new THREE.SphereGeometry(0.0035, 8, 6), ramR, 0.56, 0.040, 0, R);
  // side saddle: six spare shells on the left of the receiver, weapon light on the tube clamp
  A(rbox(0.125, 0.05, 0.004, 0.0015), od, 0.115, -0.012, -0.0205, R);
  for(let i=0;i<6;i++){ const x = 0.063 + i*0.021; add(C(0.0092, 0.052, 10), shellR, x, -0.006, -0.031, R); add(C(0.0098, 0.014, 10), brass, x, -0.038, -0.031, R); }
  A(rbox(0.115, 0.012, 0.012, 0.003), od, 0.115, -0.006, -0.0375, R);
  ax(add(C(0.0115, 0.075, 12), blk, 0.49, -0.012, 0.03, R)); ax(add(C(0.0145, 0.02, 12), blk, 0.535, -0.012, 0.03, R)); ax(add(C(0.0125, 0.002, 12), white, 0.546, -0.012, 0.03, R));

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
  // LOAD-BEARING GEAR (added after BULK, so these are true sizes on the finished body)
  // =====================================================================
  const HX = 0.158, HZ = 0.218;
  A(lathe([[0.198,0.022],[0.214,0.026],[0.214,0.07],[0.198,0.074]], 28).scale(0.74, 1, 1.02), coyD, 0, 0, 0, H);
  A(rbox(0.018, 0.05, 0.06, 0.005), blk, HX+0.004, 0.048, 0, H); A(rbox(0.008, 0.03, 0.036, 0.003), metal, HX+0.013, 0.048, 0, H);
  const on = (th, y, out) => { const g = new THREE.Group(); H.add(g); return onEll(g, HX, HZ, th, y, out); };
  { const g = on(-78, 0.0, 0.034); A(rbox(0.06, 0.13, 0.13, 0.016), coy, 0, -0.03, 0, g); A(rbox(0.064, 0.02, 0.134, 0.006), web, 0, 0.034, 0, g);         // open shell bag
    for(let i=0;i<6;i++){ const m = add(C(0.0095, 0.05, 10), shellR, -0.012 + (i%2)*0.024, 0.05 + (i%3)*0.004, -0.04 + Math.floor(i/2)*0.036, g); m.rotation.set(0.3*(i%3-1), 0, 0.25*(i%2 ? 1 : -1)); add(C(0.01, 0.012, 10), brass, 0, 0.022, 0, m); } }
  { const g = on(-136, -0.005, 0.03); A(rbox(0.055, 0.11, 0.1, 0.012), coyD, 0, 0, 0, g); A(rbox(0.006, 0.03, 0.03, 0.002), mats.red, 0.028, 0.015, 0, g); }  // first aid
  { const g = on(138, 0.0, 0.03); for(const z of [-0.026, 0.026]){ A(rbox(0.04, 0.07, 0.044, 0.006), coyD, 0, -0.01, z, g); add(C(0.0165, 0.09, 12), metal, 0, 0.022, z, g); add(C(0.0172, 0.012, 12), yel, 0, 0.044, z, g); add(C(0.009, 0.02, 8), gunD, 0, 0.073, z, g); } }
  // roll of flexible breaching strip on the left thigh
  { const TL = J.l_thigh, g = new THREE.Group(); TL.add(g); g.position.set(0.05, -0.2, -0.135); g.rotation.y = 0.35;
    A(rbox(0.12, 0.13, 0.03, 0.008), coyD, 0, 0, 0, g); for(const x of [-0.036, 0, 0.036]){ add(C(0.0135, 0.15, 10), yel, x, 0.012, -0.022, g); add(C(0.0145, 0.02, 10), blk, x, 0.08, -0.022, g); A(rbox(0.032, 0.018, 0.03, 0.003), web, x, -0.02, -0.024, g); }
    A(rbox(0.13, 0.022, 0.02, 0.003), web, 0, 0.03, -0.024, g); A(new THREE.CylinderGeometry(0.118, 0.116, 0.024, 18).scale(1, 1, 0.94), web, 0, -0.2, 0, TL); }
  // drop-leg pistol holster on the right thigh
  { const TR = J.r_thigh, HO = new THREE.Group(); TR.add(HO); HO.position.set(0.0, -0.17, 0.142);
    A(rbox(0.095, 0.15, 0.032, 0.008), blk, 0, -0.02, 0, HO); A(rbox(0.06, 0.05, 0.036, 0.006), gunD, 0.012, 0.055, 0, HO); A(rbox(0.036, 0.08, 0.029, 0.006), gun, -0.03, 0.078, 0, HO).rotation.z = 0.25;
    A(rbox(0.034, 0.17, 0.008, 0.002), web, 0, 0.12, -0.012, HO).rotation.x = 0.1;
    for(const y of [-0.13, -0.21]) A(new THREE.CylinderGeometry(0.119, 0.117, 0.024, 18).scale(1, 1, 0.94), web, 0, y, 0, TR); }
  // watch on the bare left wrist, dive-style, over the glove cuff
  { const FL = J.l_forearm; A(new THREE.CylinderGeometry(0.0375, 0.0385, 0.02, 16).scale(1, 1, 0.95), blk, 0, -0.205, 0, FL); add(C(0.018, 0.01, 14), metal, 0, -0.205, -0.0385, FL).rotation.x = Math.PI/2; add(C(0.0145, 0.003, 14), gunD, 0, -0.205, -0.0445, FL).rotation.x = Math.PI/2; }

  // ---- carrying frame on the back: ram and bolt cutters crossed, strapped down ----
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.222, 0.03, 0);
  A(rbox(0.05, 0.32, 0.25, 0.018), coy, 0, 0, 0, PK); A(rbox(0.012, 0.28, 0.2, 0.004), coyD, -0.026, 0, 0, PK);
  for(const y of [-0.11, 0.0, 0.11]) A(rbox(0.006, 0.026, 0.24, 0.002), web, -0.031, y, 0, PK);
  // bolt cutters (against the frame, jaws over the right shoulder)
  const BC = new THREE.Group(); PK.add(BC); BC.position.set(-0.047, 0.02, 0.0); BC.rotation.set(0.46, 0, 0);
  for(const s of [-1,1]){
    rod(BC, V(0, 0.13, 0.013*s), V(0, -0.16, 0.036*s), 0.0095, gun, 10); rod(BC, V(0, -0.15, 0.0352*s), V(0, -0.31, 0.047*s), 0.0135, ramR, 10); add(new THREE.SphereGeometry(0.0145, 10, 8), rub, 0, -0.312, 0.047*s, BC);
    const jw = new THREE.Shape(); [[0.0,0.12],[0.026,0.13],[0.034,0.2],[0.026,0.26],[0.004,0.29],[0.001,0.235]].forEach(([z,y],i) => i ? jw.lineTo(z*s, y) : jw.moveTo(z*s, y));
    const jg = new THREE.ExtrudeGeometry(jw, {depth:0.016, bevelEnabled:true, bevelThickness:0.002, bevelSize:0.002, bevelSegments:1}); jg.translate(0, 0, -0.008);
    add(jg, metal, 0, 0, 0, BC).rotation.y = -Math.PI/2; add(C(0.008, 0.032, 10), gunD, 0, 0.175, 0.02*s, BC).rotation.z = Math.PI/2; }
  A(rbox(0.024, 0.06, 0.044, 0.004), gunD, 0, 0.13, 0, BC); add(C(0.008, 0.034, 10), metal, 0, 0.13, 0, BC).rotation.z = Math.PI/2;
  // enforcer ram (outside, striking head over the left shoulder)
  const RM = new THREE.Group(); PK.add(RM); RM.position.set(-0.118, 0.0, 0.0); RM.rotation.set(-0.42, 0, 0);
  add(C(0.052, 0.46, 20), ramM, 0, 0, 0, RM); add(cyl(0.066, 0.052, 0.03, 20), ramM, 0, 0.243, 0, RM); A(rbox(0.145, 0.034, 0.145, 0.008), ramR, 0, 0.273, 0, RM); A(rbox(0.12, 0.012, 0.12, 0.004), metal, 0, 0.295, 0, RM);
  for(const x of [-0.055, 0.055]) for(const z of [-0.055, 0.055]) add(C(0.007, 0.012, 6), metal, x, 0.254, z, RM);
  add(C(0.056, 0.026, 20), ramR, 0, -0.238, 0, RM); add(C(0.054, 0.02, 20), ramR, 0, 0.15, 0, RM); add(C(0.0535, 0.012, 20), white, 0, 0.128, 0, RM);
  // carry handles: forward hoop and rear grip
  for(const [y, h] of [[0.055, 0.115], [-0.17, 0.09]]){ rod(RM, V(-0.045, y+h/2, 0), V(-0.105, y+h/2, 0), 0.0095, ramM, 10); rod(RM, V(-0.045, y-h/2, 0), V(-0.105, y-h/2, 0), 0.0095, ramM, 10);
    rod(RM, V(-0.105, y-h/2-0.008, 0), V(-0.105, y+h/2+0.008, 0), 0.0125, rub, 12); }
  // straps over the ram into the frame
  for(const y of [-0.075, 0.075]){ const zc = -y*0.0; const g = new THREE.Group(); RM.add(g); g.position.set(0, y + (y > 0 ? 0.045 : -0.02), zc);
    A(new THREE.TorusGeometry(0.0555, 0.005, 6, 22), web, 0, 0, 0, g).rotation.x = Math.PI/2; A(rbox(0.09, 0.024, 0.006, 0.002), web, 0.05, 0, 0.054, g); A(rbox(0.09, 0.024, 0.006, 0.002), web, 0.05, 0, -0.054, g); A(rbox(0.012, 0.028, 0.03, 0.003), blk, -0.02, 0, 0.056, g).rotation.y = 0.35; }

  root.updateMatrixWorld(true);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
