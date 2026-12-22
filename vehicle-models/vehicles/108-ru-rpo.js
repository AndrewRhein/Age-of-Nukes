// Russian RPO-A Shmel gunner (NBC-protection troops) — base jointed figure, kneeling with the thermobaric
// launcher on the right shoulder and a second tube slung on the back. Axes: +X front, +Y up, +Z his right.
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
const RGX = 0.15, LGX = 0.36;                                // pistol grip and front grip positions on the launcher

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
  // body attitude: kneeling on the right knee, torso bladed (left shoulder forward), leaning into the launcher
  J.hips.position.set(0, 0.549, 0);
  J.hips.rotation.set(0, -12*D, -4*D);
  J.spine.rotation.set(0, -8*D, -5*D);
  J.chest.rotation.set(0, -8*D, -3*D);
  J.neck.rotation.set(-3*D, 14*D, 6*D);
  J.head.rotation.set(-3*D, 12*D, 3*D);
  J.l_clavicle.rotation.set(0, -14*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // left foot planted forward, right knee and toes on the ground
  ik2(J.l_thigh, J.l_shin, V(0.33, 0.095, -0.17), V(1, 0.6, -0.2), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.43, 0.189, 0.16), V(0.35, -1, 0.12), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0));
  setWQ(J.r_foot, qEuler(0, -4*D, -59*D, 'YXZ')); J.r_toes.rotation.z = 59*D;
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [34, 40] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // launcher frame: x along the tube, origin on the tube axis above the shoulder
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(RGX, -0.128, 0), V(0.22, 0.97, 0), 4*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(LGX, -0.122, 0), V(0.0, 1, 0), -52*D, -1, V(0.006, -0.073, 0.031));
  const sh = J.chest.localToWorld(V(-0.01, 0.352, 0.17));
  const qR = qEuler(0, 0, 3*D);
  const RW = new THREE.Matrix4().compose(V(sh.x, sh.y, 0.198), qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(0.05, -0.9, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.15, -1, -0.55), LUA, LFA, 1);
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
  id:'ru-rpo', name:'RPO-A Shmel Gunner', nation:'Russia',
  role:'Thermobaric rocket launcher gunner, NBC troops',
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
  const uni = marpat(5, '#414d2f', [['#2c3a22', 36, 8], ['#4a3f2a', 22, 6], ['#171a14', 20, 4], ['#6a6d4a', 12, 3]], '#37432a');
  const cover = uni;
  const coy = paint(0x4a4d33, sm()), coyD = paint(0x3a3d29, sm()), web = paint(0x55553a, sm());
  const tanM = paint(0x7a6f4c, sm()), od = paint(0x4c4c35, sm());
  const ozk = paint(0x566047, sm({roughness:0.6})), ozkD = paint(0x3f4835, sm({roughness:0.6})), hoodM = paint(0x4d543c, sm({roughness:0.65}));
  const tubeM = paint(0x3f4a2b, sm({roughness:0.6})), tubeD = paint(0x2f3822, sm({roughness:0.6}));
  const steelG = paint(0x3d482b, sm({roughness:0.55}));
  const glove = paint(0x2e3028, sm()), gloveD = paint(0x1f211c, sm());
  const bootM = ozk, bootD = ozkD, sole = M(0x252722, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const rub = M(0x1d1f1e, sm({roughness:0.55})), metal = M(0x55585a, sm({roughness:0.4}));
  const glassM = M(0x5c8894, sm({roughness:0.12})), yel = M(0xb99a35, sm()), wood = paint(0x7a5a36, sm());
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
  const lathe = (pts, seg=16) => { if(pts[0][1] > pts[pts.length-1][1]) pts = pts.slice().reverse(); return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.0004), p[1])), seg); };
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

  // ---------- olive assault vest (smooth fabric cover, no MOLLE) ----------
  const FA = [0.116, 0.172], FO = [0.150, 0.186], BA = [0.116, 0.172], BO = [0.146, 0.186];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -52, 52, 14), -0.125, 0.15, coy, CH, 0.01);
  plate(crescent(FA[0], FA[1], FO[0]-0.004, FO[1]-0.006, -36, 36, 10), 0.145, 0.205, coy, CH, 0.01);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 128, 232, 14), -0.125, 0.165, coy, CH, 0.01);
  plate(crescent(BA[0], BA[1], BO[0]-0.004, BO[1]-0.006, 146, 214, 10), 0.16, 0.215, coy, CH, 0.01);
  plate(crescent(FO[0]-0.002, FO[1]-0.002, FO[0]+0.003, FO[1]+0.003, -50, 50, 14), -0.128, -0.112, coyD, CH, 0.003);
  plate(crescent(FO[0]-0.004, FO[1]-0.004, FO[0]+0.002, FO[1]+0.002, -50, 50, 14), 0.136, 0.150, coyD, CH, 0.003);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 46 : -134, t1 = s > 0 ? 134 : -46;
    plate(crescent(0.112, 0.168, 0.126, 0.182, t0, t1, 14), -0.115, 0.05, coyD, CH, 0.005);
    for(const y of [-0.085, -0.005]){ plate(crescent(0.124, 0.180, 0.129, 0.186, t0+3, t1-3, 14), y, y+0.026, web, CH, 0.002);
      onEll(A(rbox(0.01, 0.034, 0.024, 0.003), blk, 0, 0, 0, CH), 0.129, 0.186, s*66, y+0.013, 0.003); }
    const st = A(new THREE.TorusGeometry(0.126, 0.011, 8, 22, Math.PI), coy, 0.0, 0.156, 0.1*s, CH); st.scale.set(1.04, 1, 2.7);
    A(ell(0.075, 0.018, 0.036, 14, 8), coyD, -0.005, 0.282, 0.105*s, CH);
    A(rbox(0.022, 0.034, 0.05, 0.004), web, 0.130, 0.205, 0.1*s, CH).rotation.z = -0.6;
  }
  // front: three AK magazine pouches with wooden-toggle style flaps, two smoke grenades above
  for(const zc of [-0.078, 0, 0.078]){
    const th = Math.asin(zc/FO[1])/D;
    onEll(A(rbox(0.042, 0.13, 0.07, 0.008), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.055, 0.018);
    onEll(A(rbox(0.048, 0.045, 0.074, 0.006), coy, 0, 0, 0, CH), FO[0], FO[1], th, 0.006, 0.02);
    onEll(A(rbox(0.006, 0.04, 0.014, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.022, 0.046);
    onEll(add(C(0.0055, 0.022, 8), wood, 0, 0, 0, CH), FO[0], FO[1], th, -0.03, 0.05).rotation.x = Math.PI/2;
    onEll(A(rbox(0.004, 0.004, 0.058, 0.0015), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.095, 0.04);
  }
  for(const zc of [-0.075, -0.035]){ const th = Math.asin(zc/FO[1])/D;     // RDG smoke grenades in elastic loops
    onEll(add(C(0.017, 0.10, 12), paint(0x5e6a4c, sm()), 0, 0, 0, CH), FO[0], FO[1], th, 0.092, 0.012);
    onEll(add(C(0.0185, 0.014, 12), blk, 0, 0, 0, CH), FO[0], FO[1], th, 0.085, 0.012);
    onEll(add(C(0.0175, 0.008, 12), mats.red, 0, 0, 0, CH), FO[0], FO[1], th, 0.142, 0.012); }
  onEll(A(rbox(0.026, 0.09, 0.08, 0.006), coy, 0, 0, 0, CH), FO[0], FO[1], 16, 0.092, 0.012);     // document pocket
  onEll(A(rbox(0.03, 0.026, 0.084, 0.004), coyD, 0, 0, 0, CH), FO[0], FO[1], 16, 0.128, 0.013);
  // team tag on the left breast and the back
  onEll(A(rbox(0.006, 0.026, 0.07, 0.002), team, 0, 0, 0, CH), BO[0], BO[1], 180, 0.19, 0.006);
  // ---------- belt kit on the hips ----------
  A(lathe([[0.176,0.012],[0.188,0.014],[0.188,0.052],[0.176,0.054]], 28).scale(0.72, 1, 1), paint(0x4e3b26, sm()), -0.004, 0, 0, H);   // leather belt
  A(rbox(0.01, 0.044, 0.056, 0.004), mats.brass, 0.134, 0.033, 0, H);
  const onHip = (m, th, y, out) => onEll(m, 0.135, 0.188, th, y, out);
  // gas-mask bag on the left hip with strap
  onHip(A(rbox(0.07, 0.19, 0.15, 0.014), tanM, 0, 0, 0, H), -98, -0.055, 0.04);
  onHip(A(rbox(0.076, 0.07, 0.156, 0.01), od, 0, 0, 0, H), -98, 0.012, 0.042);
  for(const dz of [-0.04, 0.04]){ const m = onHip(A(rbox(0.006, 0.06, 0.014, 0.002), web, 0, 0, 0, H), -98, -0.02, 0.082); m.position.x += dz; }
  // canteen, entrenching tool, pistol holster
  onHip(A(ell(0.036, 0.08, 0.055, 14, 10), od, 0, 0, 0, H), -150, -0.045, 0.034);
  onHip(add(C(0.014, 0.022, 10), blk, 0, 0, 0, H), -150, 0.036, 0.034);
  onHip(A(rbox(0.022, 0.15, 0.12, 0.006), od, 0, 0, 0, H), 158, -0.05, 0.016);
  onHip(add(C(0.014, 0.14, 10), wood, 0, 0, 0, H), 158, 0.07, 0.02);
  onHip(A(rbox(0.036, 0.13, 0.075, 0.008), paint(0x4e3b26, sm()), 0, 0, 0, H), 105, -0.035, 0.02);
  onHip(A(rbox(0.042, 0.05, 0.08, 0.008), paint(0x3f2f1e, sm()), 0, 0, 0, H), 105, 0.02, 0.021);

  // R-187 style radio on the left side of the vest, knife, frag pouches
  { const rd = onEll(A(rbox(0.04, 0.115, 0.06, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.184, -72, -0.035, 0.024);
    const rg = new THREE.Group(); CH.add(rg); rg.position.copy(rd.position); rg.rotation.copy(rd.rotation);
    A(rbox(0.032, 0.05, 0.05, 0.005), gunD, 0, 0.06, 0, rg); add(C(0.008, 0.014, 10), blk, 0, 0.09, 0.012, rg);
    A(rbox(0.006, 0.1, 0.014, 0.002), web, 0.021, 0, 0, rg);
    for(const y of [-0.03, 0.02]) A(rbox(0.004, 0.006, 0.056, 0.0015), coy, 0.021, y, 0, rg); }
  for(const th of [58, 78]){ onEll(A(rbox(0.04, 0.075, 0.052, 0.008), coyD, 0, 0, 0, CH), 0.128, 0.184, th, -0.07, 0.022);
    onEll(A(rbox(0.045, 0.028, 0.056, 0.006), coy, 0, 0, 0, CH), 0.128, 0.184, th, -0.035, 0.024);
    onEll(add(C(0.005, 0.02, 8), wood, 0, 0, 0, CH), 0.128, 0.184, th, -0.055, 0.047).rotation.x = Math.PI/2; }
  // jacket: buttons and hem draw-cord, bag details, tool cover straps
  A(rbox(0.008, 0.10, 0.03, 0.003), uni, 0.129, -0.04, 0.006, H);
  for(const y of [-0.07, -0.03]) add(C(0.006, 0.004, 10), blk, 0.134, y, 0.006, H).rotation.z = Math.PI/2;
  for(const s of [-1,1]){ onHip(A(rbox(0.01, 0.05, 0.075, 0.004), uni, 0, 0, 0, H), 42*s, -0.045, 0.0); onHip(A(rbox(0.012, 0.016, 0.08, 0.003), uni, 0, 0, 0, H), 42*s, -0.02, 0.002); }
  onHip(A(rbox(0.026, 0.02, 0.125, 0.003), web, 0, 0, 0, H), 158, -0.02, 0.016);
  for(const y of [-0.075, -0.015]) onHip(A(ell(0.0375, 0.008, 0.0565, 14, 6), web, 0, 0, 0, H), -150, y - 0.01, 0.034);
  onHip(A(rbox(0.006, 0.05, 0.014, 0.002), mats.brass, 0, 0, 0, H), 105, -0.01, 0.042);
  onHip(add(C(0.004, 0.17, 8), gun, 0, 0, 0, H), 90, -0.03, 0.006);
  // quilted seams on the vest cover
  for(const th of [-30, -10, 10, 30]) onEll(A(rbox(0.004, 0.05, 0.004, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, 0.055, 0.001);
  for(const y of [-0.08, -0.02, 0.04, 0.10]) plate(crescent(BO[0]-0.004, BO[1]-0.004, BO[0]+0.002, BO[1]+0.002, 132, 228, 14), y, y+0.006, coyD, CH, 0.001);
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  // butyl hood of the protective suit, draped over the collar and shoulders
  A(lathe([[0.166,0.205],[0.164,0.232],[0.132,0.272],[0.092,0.302],[0.078,0.325],[0.07,0.33]], 24).scale(0.72, 1, 1), hoodM, -0.004, 0, 0, CH);
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.074,-0.035],[0.070,0.0],[0.074,0.03],[0.069,0.055],[0.074,0.09],[0.07,0.12],[0,0.13]], 18), hoodM, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.106, 0.118, 0.088, 24, 16), hoodM, 0.0, 0.086, 0, HD);
  A(ell(0.084, 0.08, 0.077, 20, 14), hoodM, 0.008, 0.03, 0, HD);
  // full-face respirator
  A(ell(0.080, 0.098, 0.070, 22, 16), rub, 0.036, 0.055, 0, HD);
  A(ell(0.036, 0.034, 0.038, 14, 10), rub, 0.098, 0.018, 0, HD);
  { const rim = []; for(let i=0;i<24;i++){ const a = i/24*Math.PI*2; rim.push(V(0.052 + 0.012*Math.cos(2*a), 0.055 + 0.092*Math.sin(a), 0.072*Math.cos(a))); }
    add(tube(rim, 0.0055, 48, 6, true), gunD, 0, 0, 0, HD); }
  for(const s of [-1,1]){
    const lg = new THREE.Group(); HD.add(lg); lg.position.set(0.099, 0.082, 0.034*s); lg.rotation.set(0, -0.42*s, 0.05);
    add(C(0.030, 0.014, 18), gunD, 0, 0, 0, lg).rotation.z = Math.PI/2;
    add(C(0.0245, 0.004, 18), glassM, 0.0075, 0, 0, lg).rotation.z = Math.PI/2;
    const hl = A(rbox(0.002, 0.007, 0.012, 0.0008), M(0xcfe0e2, sm({roughness:0.2})), 0.0095, 0.010, -0.007, lg); hl.rotation.x = 0.6;
    strap(HD, V(0.055, 0.03, 0.068*s), V(-0.03, 0.02, 0.086*s), 0.014, 0.004, gunD, V(0, 0, s));
    A(rbox(0.014, 0.02, 0.006, 0.002), metal, 0.03, 0.026, 0.079*s, HD);
  }
  A(rbox(0.02, 0.012, 0.02, 0.004), rub, 0.115, 0.082, 0, HD);
  add(C(0.021, 0.018, 16), gunD, 0.132, 0.016, 0, HD).rotation.z = Math.PI/2;                        // speech diaphragm
  add(C(0.014, 0.004, 12), metal, 0.142, 0.016, 0, HD).rotation.z = Math.PI/2;
  A(rbox(0.026, 0.02, 0.024, 0.005), gunD, 0.102, -0.02, 0, HD);                                      // exhale valve
  // filter canister on the left cheek (keeps the launcher side clear)
  { const c0 = V(0.086, 0.012, -0.044), d = V(0.62, -0.28, -0.74).normalize(), at = k => c0.clone().addScaledVector(d, k);
    rod(HD, at(-0.01), at(0.02), 0.024, gunD, 14); rod(HD, at(0.018), at(0.078), 0.043, paint(0x6d7455, sm()), 20);
    for(const k of [0.026, 0.05, 0.072]) rod(HD, at(k), at(k+0.005), 0.045, paint(0x596046, sm()), 20);
    rod(HD, at(0.078), at(0.081), 0.030, gunD, 16); }
  // ---------- bare SSh-68 style steel helmet ----------
  const hc = V(0.0, 0.112, 0), ha = 0.142, hb = 0.128, hcz = 0.124;
  const thMax = ph => 1.66 - 0.13*Math.cos(ph) + 0.02*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  { const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, t = i/nT, th = t*thMax(ph);
      const flare = 1 + 0.075*Math.pow(Math.max(0, (t-0.8)/0.2), 2);
      const p = hpt(ph, Math.max(th, 0.0001), flare); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const hm = steelG.clone(); hm.side = THREE.DoubleSide; hm.userData = steelG.userData; add(cuv(g), hm, hc.x, hc.y, hc.z, HD); }
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.076)); }
  add(tube(rimPts, 0.0042, 72, 6, true), tubeD, 0, 0, 0, HD);
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.18, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.004, blk, 0.005);
  for(const s of [-1,1]) band(s*48*D, s*132*D, 1.012, team, 0.0095);
  for(const a of [30, 150, 210, 330]){ const p = hpt(a*D, 1.36, 1.012); add(new THREE.SphereGeometry(0.0055, 8, 6), tubeD, p.x, p.y, p.z, HD); }  // liner rivets
  for(const s of [-1,1]){ strap(HD, hpt(s*85*D, thMax(s*85*D)-0.03, 1.0), V(0.03, -0.035, 0.066*s), 0.014, 0.004, tanM, V(0, 0, s)); strap(HD, V(0.03, -0.035, 0.066*s), V(0.075, -0.052, 0), 0.014, 0.004, tanM, V(0.5, -1, 0.3*s), 0.01); }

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
    // rubberised elbow patches, forearm straps and long protective gloves
    onLimb(A(rbox(0.014, 0.075, 0.062, 0.006), ozkD, 0, 0, 0, FAr), s, -90, -0.045, 0.042);
    A(new THREE.CylinderGeometry(0.0445, 0.040, 0.06, 16), glove, 0, -0.215, 0, FAr);
    for(const y of [-0.10, -0.19]) A(new THREE.CylinderGeometry(0.0462 - (y < -0.15 ? 0.001 : 0), 0.0462 - (y < -0.15 ? 0.001 : 0), 0.012, 16), y < -0.15 ? gloveD : ozkD, 0, y, 0, FAr);
    onLimb(A(rbox(0.007, 0.02, 0.018, 0.002), metal, 0, 0, 0, FAr), s, 10, -0.10, 0.046);
  }

  // =====================================================================
  // LEGS and BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);
    onLimb(A(rbox(0.02, 0.085, 0.09, 0.008), uni, 0, 0, 0, TH), s, 10, -0.13, 0.086);
    onLimb(A(rbox(0.014, 0.03, 0.096, 0.005), uni, 0, 0, 0, TH), s, 10, -0.092, 0.094);
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08]], 0.006, 0.004);
    // rubberised over-stocking: baggy thigh section with rolled top, straps and hip tie
    A(lathe([[0.076,-0.205],[0.092,-0.200],[0.095,-0.215],[0.090,-0.24],[0.086,-0.29],[0.080,-0.33],[0.077,-0.38],[0.072,-0.425],[0.063,-0.455],[0.04,-0.482],[0.0004,-0.494]], 18).scale(1, 1, 0.95), ozk, 0, 0, 0, TH);
    A(new THREE.TorusGeometry(0.091, 0.006, 6, 20), ozkD, 0, -0.205, 0, TH).rotation.x = Math.PI/2;
    for(const [y, r] of [[-0.27, 0.0885], [-0.345, 0.080]]){ A(new THREE.CylinderGeometry(r, r, 0.018, 18).scale(1, 1, 0.95), ozkD, 0, y, 0, TH);
      onLimb(A(rbox(0.008, 0.026, 0.022, 0.003), metal, 0, 0, 0, TH), s, 20, y, r); }
    onLimb(A(rbox(0.006, 0.2, 0.024, 0.002), ozkD, 0, 0, 0, TH), s, 6, -0.11, 0.094);          // tie strap up to the belt
    // shin of the stocking with soft folds
    A(lathe([[0.0004,0.07],[0.045,0.055],[0.066,0.02],[0.070,-0.03],[0.067,-0.08],[0.071,-0.12],[0.066,-0.17],[0.069,-0.21],[0.062,-0.26],[0.066,-0.30],[0.059,-0.345],[0.056,-0.40],[0.0004,-0.41]], 18), ozk, 0, 0, 0, SH);
    A(ell(0.036, 0.085, 0.046, 14, 10), ozk, -0.030, -0.125, 0, SH);
    for(const [y, r] of [[-0.095, 0.0705], [-0.265, 0.0655], [-0.37, 0.0605]]){ A(new THREE.CylinderGeometry(r, r, 0.018, 18), ozkD, 0, y, 0, SH);
      onLimb(A(rbox(0.008, 0.026, 0.022, 0.003), metal, 0, 0, 0, SH), s, 20, y, r); }
    A(ell(0.014, 0.055, 0.045, 14, 10), ozkD, 0.062, -0.02, 0, SH);                              // knee reinforcement
    // rubber overboot
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.079, sole, FT, 0.003);
    plate(grow(fo, 1.03, 0.04), -0.080, -0.046, bootM, FT, 0.01);
    frustum(grow([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]], 1.03, 0),
            grow([[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], 1.05, 0), -0.05, 0.022, bootM, FT);
    A(ell(0.018, 0.034, 0.042, 12, 8), bootD, -0.066, -0.052, 0, FT);
    { const m = A(rbox(0.016, 0.012, 0.098, 0.004), bootD, 0.085, -0.028, 0, FT); m.rotation.z = -0.6;
      A(rbox(0.016, 0.014, 0.02, 0.003), metal, 0.085, -0.024, 0.036*s, FT).rotation.z = -0.6; }  // instep strap
    for(let i=0;i<5;i++){ const x = -0.058 + i*0.05; A(rbox(0.016, 0.006, 0.1, 0.002), sole, x, -0.092, 0, FT); }
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.05, 0.0), -0.027, -0.011, sole, TO, 0.003);
    plate(grow(to, 1.03, 0.0), -0.014, 0.004, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.026, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootD, 0.078, 0.002, 0, TO);
    for(let i=0;i<2;i++) A(rbox(0.016, 0.006, 0.104, 0.002), sole, 0.02 + i*0.05, -0.024, 0, TO);
  }

  // =====================================================================
  // RPO-A SHMEL (93 mm, 0.92 m tube). The same builder makes the spare on the back.
  // =====================================================================
  const TB0 = -0.40, TB1 = 0.52;
  function shmel(P, ready){
    const X = (r, x0, x1, mat, n=22, r2) => { const m = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), mat, (x0+x1)/2, 0, 0, P); m.rotation.z = -Math.PI/2; return m; };
    X(0.0505, TB0+0.01, TB1-0.01, tubeM, 26);
    X(0.0585, TB1-0.045, TB1, tubeD); X(0.0545, TB1-0.075, TB1-0.045, tubeM);
    X(0.0585, TB0, TB0+0.045, tubeD); X(0.0545, TB0+0.045, TB0+0.085, tubeM);
    for(const x of [-0.17, 0.045, 0.30]) X(0.0535, x, x+0.022, tubeD);
    for(const x of [0.395, 0.415]) X(0.0512, x, x+0.009, mats.red);                         // twin red fill bands
    X(0.0512, -0.24, -0.231, yel);
    if(ready){ add(new THREE.TorusGeometry(0.052, 0.006, 6, 24), tubeD, TB1, 0, 0, P).rotation.y = Math.PI/2;
      X(0.047, TB1-0.002, TB1+0.002, gunD); add(new THREE.SphereGeometry(0.034, 14, 8), M(0x6b6f5a, sm()), TB1-0.018, 0, 0, P);
      X(0.047, TB0-0.002, TB0+0.004, gunD); }
    else for(const [x, k] of [[TB1, 1], [TB0, -1]]){ X(0.056, Math.min(x, x+0.014*k), Math.max(x, x+0.014*k), blk); A(rbox(0.006, 0.05, 0.016, 0.002), web, x+0.016*k, 0, 0, P); }
    for(const x of [-0.159, 0.056, 0.311]) for(let i=0;i<8;i++){ const a = (i+0.5)*Math.PI/4; add(new THREE.SphereGeometry(0.0034, 6, 4), metal, x, 0.0535*Math.cos(a), 0.0535*Math.sin(a), P); }
    // stencil plates + lug rail on the upper side
    for(const s of [-1,1]) A(rbox(0.10, 0.028, 0.004, 0.0015), yel, -0.08, 0.008, 0.0495*s, P);
    for(const s of [-1,1]) for(let i=0;i<3;i++) A(rbox(0.075 - i*0.014, 0.0032, 0.003, 0.001), blk, -0.085, 0.016 - i*0.008, 0.0515*s, P);
    for(const x of [-0.159, 0.311]){ A(rbox(0.03, 0.016, 0.026, 0.003), tubeD, x, 0.056, 0, P); }   // coupling lugs for the two-tube pack
    // trigger unit
    A(rbox(0.17, 0.028, 0.034, 0.005), blk, RGX+0.03, -0.060, 0, P);
    if(ready){
      extrude([[RGX-0.018,-0.07],[RGX+0.03,-0.07],[RGX+0.024,-0.105],[RGX+0.006,-0.186],[RGX-0.036,-0.186],[RGX-0.024,-0.13]], 0.03, blk, 0, P, 0.005);
      for(let i=0;i<3;i++) A(rbox(0.038, 0.004, 0.033, 0.0015), gunD, RGX-0.012-i*0.004, -0.13-i*0.016, 0, P);
      A(rbox(0.066, 0.006, 0.012, 0.002), gun, RGX+0.062, -0.108, 0, P); A(rbox(0.006, 0.04, 0.012, 0.002), gun, RGX+0.095, -0.09, 0, P);
      A(rbox(0.005, 0.026, 0.007, 0.0015), metal, RGX+0.052, -0.086, 0, P).rotation.z = 0.2;
      A(rbox(0.03, 0.02, 0.028, 0.003), blk, LGX, -0.060, 0, P);
      A(lathe([[0,-0.182],[0.014,-0.181],[0.0175,-0.174],[0.015,-0.14],[0.016,-0.10],[0.015,-0.066],[0,-0.065]], 14), blk, LGX, 0, 0, P);
      for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0158, 0.0018, 4, 14), gunD, LGX, -0.10 - i*0.018, 0, P).rotation.x = Math.PI/2;
      // flip-up sights on the left, in front of the masked face
      for(const [x, h] of [[0.235, 0.125], [0.44, 0.115]]){
        A(rbox(0.03, 0.03, 0.02, 0.004), blk, x, 0.018, -0.054, P);
        A(rbox(0.010, h-0.03, 0.012, 0.002), gun, x, 0.02+(h-0.03)/2, -0.064, P); }
      A(rbox(0.006, 0.042, 0.034, 0.003), gun, 0.235, 0.122, -0.066, P); add(C(0.006, 0.008, 10), glassM, 0.235, 0.124, -0.066, P).rotation.z = Math.PI/2;
      { const f = add(new THREE.TorusGeometry(0.02, 0.0032, 6, 18), gun, 0.44, 0.122, -0.066, P); f.rotation.y = Math.PI/2;
        A(rbox(0.003, 0.036, 0.0025, 0.0008), gun, 0.44, 0.122, -0.066, P); A(rbox(0.003, 0.0025, 0.036, 0.0008), gun, 0.44, 0.122, -0.066, P); }
      // carrying sling hanging from two swivels on the outer side
      for(const x of [-0.30, 0.36]) A(new THREE.TorusGeometry(0.011, 0.003, 6, 12), metal, x, -0.022, 0.056, P);
      const sp = []; for(let i=0;i<=10;i++){ const t = i/10; sp.push(V(-0.30+0.66*t, -0.03-0.10*4*t*(1-t)*(1-0.25*t), 0.062+0.075*4*t*(1-t))); }
      SLG.push([P, sp]);
    } else { A(rbox(0.12, 0.024, 0.03, 0.004), blk, RGX-0.02, -0.078, 0, P); A(rbox(0.12, 0.022, 0.026, 0.004), blk, LGX-0.05, -0.064, 0, P);  // folded grips
      A(rbox(0.10, 0.012, 0.03, 0.003), gun, 0.24, 0.02, -0.054, P); }
  }
  const SLG = [];
  shmel(J.rifle, true);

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

  // spare tube slung diagonally across the back (added after the bulk step so it keeps its true round section)
  const chS = (x, y, z) => V(x*chestK[0], y, z*chestK[1]*shoulderK(y));
  const BT = new THREE.Group(); CH.add(BT); BT.position.set(-0.275, 0.045, -0.01);
  { const ax = V(0, Math.cos(26*D), -Math.sin(26*D)), dn = V(-1, 0, 0), zz = new THREE.Vector3().crossVectors(ax, dn.clone().negate());
    const up = V(1, 0, 0); const z2 = new THREE.Vector3().crossVectors(ax, up); BT.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, up.clone().negate(), z2.negate())); }
  const BI = new THREE.Group(); BT.add(BI); BI.position.x = -0.06; shmel(BI, false);
  for(const x of [-0.16, 0.12]){ const t = add(new THREE.TorusGeometry(0.0565, 0.0055, 6, 24), web, x, 0, 0, BT); t.rotation.y = Math.PI/2; t.scale.set(1, 1, 2.6);
    A(rbox(0.05, 0.05, 0.10, 0.008), coyD, x, -0.066, 0, BT); }
  // its sling: over the left shoulder, round the back, under the right arm, across the chest
  const loop = [[0.162,0.13,-0.06],[0.142,0.2,-0.088],[0.10,0.262,-0.1],[0.0,0.312,-0.108],[-0.11,0.27,-0.1],[-0.165,0.19,-0.06],[-0.17,0.1,0.0],[-0.164,0.045,0.07],[-0.135,0.03,0.14],[-0.06,0.028,0.186],[0.03,0.028,0.194],[0.105,0.034,0.152],[0.158,0.045,0.085],[0.196,0.062,0.03],[0.182,0.10,-0.03],[0.162,0.13,-0.06]].map(v => chS(...v));
  strapPath(CH, loop, 0.034, 0.005, od, V(0.0, 0.12, 0));
  A(rbox(0.012, 0.036, 0.044, 0.003), metal, 0, 0, 0, CH).position.copy(loop[1]).add(V(0.004, 0, 0));
  for(const [P, sp] of SLG) for(let i=0;i<sp.length-1;i++) strap(P, sp[i], sp[i+1], 0.026, 0.004, od, V(0, 0.25, 1), 0.006);
  root.updateMatrixWorld(true);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
