// Ukrainian combat engineer — walking a lane with a mine detector in both hands, blast visor down,
// demolition satchel on the left hip, flag quiver and prodder on the pack. Built on the shared jointed
// body (71). Axes: +X front, +Y up, +Z her right.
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
const LGX = 0.205;                                          // left-hand position on the detector shaft
const HINGE = 1.52;                                          // shaft length from the grip to the search-head hinge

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
  // body attitude: stooped, slow heel-to-toe walk, eyes on the search head
  J.hips.position.y = 0.898;
  J.hips.rotation.set(0, -6*D, -5*D);
  J.spine.rotation.set(0, -5*D, -7*D);
  J.chest.rotation.set(0, -13*D, -4*D);
  J.neck.rotation.set(0, 10*D, -8*D);
  J.head.rotation.set(0, 18*D, -13*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 0, 0);
  // legs: left foot planted flat in front, right foot pushing off its toes behind
  const push = 27*D, ry = -10*D;
  ik2(J.l_thigh, J.l_shin, V(0.235, 0.095, -0.115), V(1, 0, -0.1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.33, 0.033 + 0.145*Math.sin(push) + 0.068*Math.cos(push), 0.125), V(1, 0, 0.16), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, ry, -push));
  J.r_toes.rotation.z = push;
  root.updateMatrixWorld(true);
  // fingers: both hands wrapped, right index on the pinpoint button
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[52, 62], middle:[76, 88], ring:[80, 88], pinky:[84, 86]}
                       : {index:[74, 86], middle:[76, 88], ring:[78, 88], pinky:[82, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // detector frame: x along the shaft towards the search head, y up, z right
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.022, -0.088, 0), V(-0.30, 0.95, 0), -4*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(LGX, 0, 0), V(1, 0, 0), -62*D, -1, V(0.0, -0.073, 0.036));
  // shaft runs down and to the left from the right hand so the head sweeps just clear of the ground
  const org = V(0.335, 1.165, 0.232), pitch = Math.asin((org.y - 0.062)/HINGE);
  const qR = qEuler(0, 15*D, -pitch, 'YZX');
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.5, -0.7, 0.95), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.0, 0.15, -1.6), LUA, LFA, 1);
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
  id:'ua-sapper', name:'Ukrainian Sapper', nation:'Ukraine',
  role:'Combat engineer: mine detector, lane markers and demolition satchel',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own pixel camouflage: square cells grown into stepped clusters
  function pixel(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, c = 4, N = n/c, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([col, count, len]) => { g.fillStyle = col;
      for(let k=0;k<count;k++){ let x = Math.floor(r()*N), y = Math.floor(r()*N);
        for(let j=0;j<len;j++){ g.fillRect(((x%N+N)%N)*c, ((y%N+N)%N)*c, c, c); if(r() < 0.35) g.fillRect((((x+1)%N+N)%N)*c, ((y%N+N)%N)*c, c, c);
          const q = r(); if(q < 0.36) x++; else if(q < 0.72) x--; else if(q < 0.86) y++; else y--; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const PIX = [['#4c5638', 24, 16], ['#8d8765', 13, 10], ['#5a4c37', 13, 11], ['#30382a', 11, 8]];
  const uni = pixel(4, '#6d7353', PIX, '#626848');
  const cover = pixel(11, '#697050', PIX, '#5e6546');
  const coy = paint(0x565b3f, sm()), coyD = paint(0x43482f, sm()), web = paint(0x676a4b, sm());
  const tanM = paint(0x8d8765, sm()), od = paint(0x4a4e36, sm()), sat = paint(0x8a7a52, sm()), satD = paint(0x6b5d3d, sm());
  const skin = paint(0xd6a486, sm({roughness:0.78})), skinD = paint(0xb67a66, sm()), brow = M(0x5a3f26, sm()), hair = paint(0x8a5f34, sm());
  const glove = paint(0x5b5a45, sm()), gloveD = paint(0x35372c, sm());
  const bootM = paint(0x4b3c2b, sm()), bootD = paint(0x382d21, sm()), sole = M(0x1f1c19, sm()), lace = M(0x2c2620, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x77797a, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), white = M(0xe4e1d6, sm()), orange = M(0xd9701f, sm()), tnt = paint(0xb99a45, sm());
  const visM = M(0xa9c4c4, {roughness:0.12, transparent:true, opacity:0.3, side:THREE.DoubleSide, flatShading:false, depthWrite:false});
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

  // ---------- engineer's armour vest: high blast collar, one-piece front, side plates ----------
  const FA = [0.116, 0.176], FO = [0.158, 0.192], BA = [0.116, 0.176], BO = [0.150, 0.190];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -43, 43, 14), -0.135, 0.15, cover, CH, 0.008).name = '';
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.145, 0.205, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.135, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 40 : -134, t1 = s > 0 ? 134 : -40;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.13, 0.05, coyD, CH, 0.005);
    for(const y of [-0.108, -0.07]) plate(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.022, web, CH, 0.002);
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), -0.02, 0.022, team, CH, 0.002); }
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.6);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // blast collar: open at the throat
  A(new THREE.LatheGeometry([[0.082,0.255],[0.094,0.262],[0.1,0.31],[0.094,0.32],[0.085,0.312],[0.08,0.27]].map(p => new THREE.Vector2(p[0], p[1])), 22, 118*D, 304*D - 0.0), coy, -0.012, 0, 0, CH);
  for(const y of [0.02, 0.054]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -40, 40, 12), y, y+0.022, web, CH, 0.002);
  // two wide tool pouches low on the front, one detonator box between them
  for(const s of [-1,1]){ const th = 27*s;
    onEll(A(rbox(0.05, 0.12, 0.098, 0.01), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.07, 0.02);
    onEll(A(rbox(0.056, 0.04, 0.104, 0.007), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.012, 0.023);
    for(const dz of [-9, 9]){ onEll(A(rbox(0.006, 0.05, 0.014, 0.002), web, 0, 0, 0, CH), FO[0]+0.052, FO[1]+0.05, th*0.86+dz*0.75, -0.04, 0.0);
      onEll(A(rbox(0.008, 0.012, 0.018, 0.002), blk, 0, 0, 0, CH), FO[0]+0.052, FO[1]+0.05, th*0.86+dz*0.75, -0.052, 0.002); }
  }
  onEll(A(rbox(0.036, 0.09, 0.05, 0.005), orange, 0, 0, 0, CH), FO[0], FO[1], 0, -0.075, 0.016);       // detonator box
  onEll(A(rbox(0.04, 0.018, 0.054, 0.004), blk, 0, 0, 0, CH), FO[0], FO[1], 0, -0.03, 0.017);
  onEll(A(rbox(0.004, 0.03, 0.03, 0.001), white, 0, 0, 0, CH), FO[0], FO[1], 0, -0.08, 0.036);
  // lane-log notebook + pencil, cutter pliers, tourniquet
  onEll(A(rbox(0.018, 0.075, 0.1, 0.005), od, 0, 0, 0, CH), FO[0], FO[1], 13, 0.105, 0.01);
  onEll(A(rbox(0.004, 0.055, 0.075, 0.001), white, 0, 0, 0, CH), FO[0], FO[1], 13, 0.105, 0.02);
  for(let i=0;i<4;i++) onEll(A(rbox(0.003, 0.003, 0.06, 0.001), blk, 0, 0, 0, CH), FO[0], FO[1], 13, 0.122-i*0.011, 0.0225);
  onEll(A(rbox(0.016, 0.06, 0.026, 0.004), blk, 0, 0, 0, CH), FO[0], FO[1], -22, 0.1, 0.01);
  for(const k of [-1,1]) onEll(A(rbox(0.012, 0.07, 0.009, 0.004), mats.red, 0, 0, 0, CH), FO[0], FO[1], -22 + k*2.6, 0.135, 0.018).rotation.x = 0.12*k;
  onEll(A(rbox(0.02, 0.07, 0.03, 0.006), blk, 0, 0, 0, CH), 0.128, 0.19, -52, -0.05, 0.02);
  // first-aid pouch, right rear
  onEll(A(rbox(0.05, 0.11, 0.09, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 128, -0.07, 0.026);
  onEll(A(rbox(0.006, 0.03, 0.03, 0.002), mats.red, 0, 0, 0, CH), 0.128, 0.19, 128, -0.065, 0.053);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.058,-0.035],[0.054,0.02],[0.052,0.07],[0.053,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(lathe([[0.06,-0.03],[0.066,-0.02],[0.064,0.03],[0.057,0.036]], 18), od, 0, 0, 0, NK);                // neck gaiter
  const HD = J.head;
  A(ell(0.096, 0.112, 0.077, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.068, 0.068, 0.058, 20, 14), skin, 0.026, 0.036, 0, HD);
  A(ell(0.021, 0.018, 0.022, 12, 8), skin, 0.08, -0.008, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.02, 0.022, 0.022, 14, 10), skin, 0.064, 0.052, 0.039*s, HD);
    A(ell(0.015, 0.027, 0.008, 10, 8), skin, -0.006, 0.072, 0.078*s, HD);
    A(ell(0.007, 0.0085, 0.014, 10, 8), white, 0.0955, 0.081, 0.029*s, HD).rotation.y = -0.32*s;          // eyes
    A(ell(0.005, 0.007, 0.007, 8, 6), M(0x3d5a4a, sm()), 0.1005, 0.0805, 0.029*s, HD);
    A(rbox(0.006, 0.004, 0.03, 0.0015), brow, 0.0985, 0.091, 0.03*s, HD).rotation.set(-0.1*s, -0.3*s, 0); // lashes
    A(rbox(0.007, 0.005, 0.03, 0.002), brow, 0.1015, 0.104, 0.031*s, HD).rotation.set(-0.16*s, -0.25*s, 0);
    // hair at the temples, swept back under the helmet
    A(ell(0.05, 0.04, 0.012, 12, 8), hair, 0.012, 0.1, 0.074*s, HD);
  }
  A(ell(0.022, 0.012, 0.06, 14, 8), skin, 0.084, 0.102, 0, HD);
  A(ell(0.015, 0.024, 0.009, 10, 8), skin, 0.098, 0.062, 0, HD).rotation.z = -0.3;
  A(ell(0.01, 0.0095, 0.0115, 10, 8), skin, 0.109, 0.047, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.103, 0.116, 0.083), hair, 0.008, 0.088, 0, HD);
  A(ell(0.007, 0.005, 0.019, 10, 6), skinD, 0.089, 0.0195, 0, HD); A(ell(0.007, 0.005, 0.016, 10, 6), skinD, 0.088, 0.013, 0, HD);
  // plait hanging from under the helmet
  const pl = [[-0.084,0.028],[-0.101,0.002],[-0.114,-0.026],[-0.124,-0.054],[-0.131,-0.082],[-0.135,-0.108]];
  pl.forEach(([x,y],i) => { for(const k of [-1,1]){ const e = A(ell(0.017-i*0.0012, 0.021, 0.015-i*0.001, 10, 8), hair, x, y+0.006*k, 0.007*k*(i%2?1:-1), HD); e.rotation.x = 0.5*k*(i%2?1:-1); } });
  add(C(0.0115, 0.012, 10), orange, -0.137, -0.125, 0, HD); A(ell(0.011, 0.022, 0.011, 8, 6), hair, -0.139, -0.142, 0, HD);
  // ---------- helmet with cover ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.72 - 0.17*Math.cos(ph) - 0.03*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x42452f), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x2c2e22, sm()), 0, 0, 0, HD);
  const band = (p0, p1, k, mat, r, th=1.05) => { const pts = []; for(let j=0;j<=16;j++) pts.push(hpt(p0 + (p1-p0)*j/16, th, k)); return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*40*D, s*140*D, 1.035, team, 0.0085);
  // blast visor, lowered: clear wrap-around shield on side pivots, framed
  const VP = 78*D, vpt = (u, v) => { const ph = -VP + 2*VP*u, y = 0.158 - 0.232*v, R0 = 0.168 + 0.02*Math.sin(v*2.6);
    return V(0.0 + R0*Math.cos(ph), y, (0.15 + 0.008*Math.sin(v*2.6))*Math.sin(ph)); };
  { const nu = 20, nv = 8, pos = [], idx = [];
    for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++){ const p = vpt(j/nu, i/nv); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const a = i*(nu+1)+j, b = a+1, c = a+nu+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, visM, 0, 0, 0, HD).castShadow = false; }
  const edge = f => { const pts = []; for(let i=0;i<=14;i++) pts.push(f(i/14)); return pts; };
  add(tube([...edge(t => vpt(t, 0)), ...edge(t => vpt(1, t)).slice(1), ...edge(t => vpt(1-t, 1)).slice(1), ...edge(t => vpt(0, 1-t)).slice(1, -1)], 0.004, 90, 6, true), blk, 0, 0, 0, HD);
  { const pts = []; for(let i=0;i<=14;i++) pts.push(vpt(i/14, 0.02)); for(let i=0;i<14;i++) strap(HD, pts[i], pts[i+1], 0.026, 0.007, od, pts[i].clone().setY(0), 0.004); }  // brow band
  for(const s of [-1,1]){
    const e = vpt(s > 0 ? 1 : 0, 0.02), h = hpt(s*92*D, 1.35, 1.02);
    strap(HD, V(e.x-0.004, e.y, e.z), V(h.x-0.006, h.y, h.z+0.012*s), 0.03, 0.007, blk, V(0, 0, s), 0.012);
    const pv = add(C(0.02, 0.022, 14), blk, h.x-0.006, h.y, h.z+0.008*s, HD); pv.rotation.x = Math.PI/2;
    add(C(0.009, 0.006, 10), metal, h.x-0.006, h.y, h.z+0.021*s, HD).rotation.x = Math.PI/2;
    // chinstrap
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.068*s), ch = V(0.064, -0.03, 0.03*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s)); strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s)); strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
  }
  A(ell(0.024, 0.012, 0.031, 12, 8), web, 0.075, -0.03, 0, HD);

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
    onLimb(A(rbox(0.026, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 18, -0.235, 0.083);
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
    A(ell(0.022, 0.06, 0.042, 14, 10), od, 0.064, -0.035, 0, SH);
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
  // MINE DETECTOR (the 'rifle' joint; x runs down the shaft to the search head)
  // =====================================================================
  const R = J.rifle;
  const along = (m) => { m.rotation.z = Math.PI/2; return m; };
  const alu = paint(0x3d4038, sm()), hsg = paint(0x5f6446, sm());
  along(add(C(0.0165, 0.62, 14), alu, 0.21, 0, 0, R));                               // upper tube
  along(add(C(0.0125, HINGE-0.48, 12), metal, (HINGE+0.48)/2, 0, 0, R));               // telescoping lower tube
  along(add(C(0.023, 0.05, 14), blk, 0.52, 0, 0, R)); add(C(0.007, 0.03, 8), blk, 0.52, 0.024, 0, R);   // clamp collar + knob
  along(add(C(0.0175, 0.03, 12), blk, 1.0, 0, 0, R)); along(add(C(0.0175, 0.05, 12), blk, HINGE-0.035, 0, 0, R));
  along(add(C(0.0185, 0.13, 14), rub, LGX, 0, 0, R));                                // foam sleeve for the left hand
  for(const x of [LGX-0.068, LGX+0.068]) along(add(C(0.022, 0.01, 14), blk, x, 0, 0, R));
  for(const x of [0.72, 0.78]) along(add(C(0.0138, 0.03, 12), team, x, 0, 0, R));
  // pistol grip under the shaft
  extrude([[-0.004,-0.012],[0.04,-0.012],[0.044,-0.05],[0.062,-0.145],[0.026,-0.152],[0.006,-0.08]], 0.029, blk, 0, R, 0.006);
  A(rbox(0.06, 0.02, 0.034, 0.004), blk, 0.02, -0.012, 0, R);
  // control box ahead of the grip: display, buttons, speaker; battery box at the tail
  A(rbox(0.095, 0.05, 0.075, 0.008), hsg, 0.075, 0.036, 0, R);
  A(rbox(0.052, 0.006, 0.054, 0.002), blk, 0.066, 0.062, 0, R); A(rbox(0.04, 0.003, 0.042, 0.001), M(0x8fd3a0, {emissive:0x2c6b3c, roughness:0.4}), 0.066, 0.0655, 0, R);
  for(const z of [-0.02, 0, 0.02]) add(C(0.006, 0.006, 8), z ? orange : mats.red, 0.107, 0.063, z, R);
  A(rbox(0.03, 0.022, 0.036, 0.003), blk, 0.075, 0.008, 0, R);
  A(rbox(0.07, 0.046, 0.05, 0.007), hsg, -0.05, 0.004, 0, R); A(rbox(0.012, 0.05, 0.054, 0.003), blk, -0.088, 0.004, 0, R);
  A(rbox(0.03, 0.006, 0.02, 0.002), metal, -0.05, 0.029, 0, R);
  // coiled cable down the shaft
  { const pts = []; const n = 90; for(let i=0;i<=n;i++){ const t = i/n, x = 0.36 + t*(HINGE-0.42), a = t*Math.PI*2*9, r = 0.0195; pts.push(V(x, r*Math.cos(a), r*Math.sin(a))); }
    add(tube(pts, 0.0035, 200, 5), blk, 0, 0, 0, R); }
  along(add(C(0.0195, 0.02, 12), blk, 0.355, 0, 0, R));
  // search head: kept level with the ground whatever the shaft angle
  root.updateMatrixWorld(true);
  const SHd = new THREE.Group(); R.add(SHd); SHd.position.set(HINGE, 0, 0);
  { const q = new THREE.Quaternion(); R.getWorldQuaternion(q); SHd.quaternion.copy(q.invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 15*D, 0)))); }
  const HY = -0.038;                                                             // plate centre below the hinge
  for(const s of [-1,1]) A(rbox(0.05, 0.05, 0.007, 0.002), blk, 0.004, -0.012, 0.0195*s, SHd);
  add(C(0.008, 0.062, 10), metal, 0, 0, 0, SHd).rotation.x = Math.PI/2; along(add(C(0.0135, 0.04, 12), blk, -0.012, 0.004, 0, SHd));
  add(C(0.012, 0.012, 8), orange, 0, 0, 0.036, SHd).rotation.x = Math.PI/2;
  const tor = add(new THREE.TorusGeometry(0.155, 0.0175, 10, 40), hsg, 0.02, HY, 0, SHd); tor.rotation.x = Math.PI/2; tor.scale.set(0.95, 1.12, 0.9);
  const tor2 = add(new THREE.TorusGeometry(0.155, 0.0095, 8, 40), blk, 0.02, HY-0.0105, 0, SHd); tor2.rotation.x = Math.PI/2; tor2.scale.set(0.95, 1.12, 0.9);
  for(const z of [-0.055, 0.055]) A(rbox(0.29, 0.018, 0.026, 0.005), hsg, 0.02, HY, z, SHd);
  A(rbox(0.09, 0.024, 0.13, 0.006), hsg, 0.004, HY+0.004, 0, SHd);
  for(const x of [-0.028, 0.036]) for(const z of [-0.045, 0.045]) add(C(0.005, 0.006, 8), metal, x, HY+0.018, z, SHd);
  for(const s of [-1,1]) A(rbox(0.05, 0.004, 0.03, 0.001), white, 0.02, HY+0.0165, 0.172*s, SHd);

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
  // belt with groin flap, tape reel and canteen
  const HX = 0.158, HZ = 0.218;
  A(lathe([[0.198,0.022],[0.214,0.026],[0.214,0.068],[0.198,0.072]], 28).scale(0.74, 1, 1.02), web, 0, 0, 0, H);
  A(rbox(0.016, 0.05, 0.062, 0.005), blk, HX+0.004, 0.047, 0, H);
  { const gf = new THREE.Group(); H.add(gf); gf.position.set(0.176, 0.03, 0); gf.rotation.z = 0.16;
    A(rbox(0.022, 0.24, 0.2, 0.01), cover, 0, -0.115, 0, gf); A(rbox(0.026, 0.02, 0.206, 0.004), coyD, 0, -0.226, 0, gf);
    for(const y of [-0.06, -0.12]) A(rbox(0.006, 0.02, 0.17, 0.002), web, 0.013, y, 0, gf); }
  const reel = onEll(new THREE.Group(), HX, HZ, 128, 0.0, 0.04); H.add(reel);                         // red/white marking tape
  add(C(0.055, 0.044, 18), white, 0, -0.01, 0, reel).rotation.z = Math.PI/2; for(const x of [-0.013, 0.013]) add(C(0.0565, 0.009, 18), mats.red, x, -0.01, 0, reel).rotation.z = Math.PI/2;
  add(C(0.018, 0.052, 12), blk, 0, -0.01, 0, reel).rotation.z = Math.PI/2; A(rbox(0.05, 0.05, 0.02, 0.003), web, -0.012, 0.045, 0, reel);
  const cant = onEll(new THREE.Group(), HX, HZ, 86, -0.02, 0.036); H.add(cant);
  A(rbox(0.055, 0.12, 0.095, 0.018), od, 0, -0.015, 0, cant); A(rbox(0.059, 0.05, 0.1, 0.01), coyD, 0, 0.025, 0, cant); add(C(0.014, 0.024, 10), blk, 0, 0.058, 0, cant);

  // ---- demolition satchel on the left hip ----
  const SG = new THREE.Group(); H.add(SG); SG.position.set(-0.04, -0.075, -0.292); SG.rotation.set(0.05, 0.06, 0.06);
  A(rbox(0.30, 0.225, 0.12, 0.014), sat, 0, 0, 0, SG);
  A(rbox(0.312, 0.13, 0.014, 0.005), satD, 0, 0.045, -0.063, SG); A(rbox(0.312, 0.014, 0.075, 0.005), satD, 0, 0.113, -0.032, SG);   // flap
  for(const x of [-0.08, 0.08]){ A(rbox(0.024, 0.15, 0.006, 0.002), web, x, 0.01, -0.072, SG); A(rbox(0.032, 0.022, 0.01, 0.002), metal, x, -0.035, -0.073, SG); }
  A(rbox(0.1, 0.05, 0.005, 0.001), orange, 0, 0.055, -0.0715, SG);
  for(const [x, h] of [[-0.09, 0.05], [-0.035, 0.035], [0.02, 0.055]]){ A(rbox(0.048, 0.09, 0.044, 0.004), tnt, x, 0.075+h, 0.03, SG); A(rbox(0.05, 0.014, 0.046, 0.002), od, x, 0.085+h, 0.03, SG); }
  { const pts = []; for(let i=0;i<=60;i++){ const a = i/60*Math.PI*2*3; pts.push(V(0.098 + 0.034*Math.cos(a), 0.135 + 0.028*Math.sin(a), 0.012 + i*0.0006)); }
    add(tube(pts, 0.005, 110, 5), orange, 0, 0, 0, SG); A(rbox(0.012, 0.045, 0.03, 0.003), blk, 0.098, 0.112, 0.03, SG); }              // det-cord coil
  // satchel strap: up the front over the right shoulder and down the back
  const chK = v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y));
  const ctr = V(0, 0.12, 0);
  const sf = [V(0.118,-0.13,-0.155), V(0.168,-0.02,-0.1), V(0.178,0.07,-0.035), V(0.166,0.16,0.05), V(0.125,0.248,0.098), V(0.0,0.308,0.108), V(-0.125,0.258,0.1), V(-0.166,0.17,0.06)].map(chK);
  strapPath(CH, sf, 0.036, 0.005, satD, ctr);
  root.updateMatrixWorld(true);
  { const a = CH.localToWorld(sf[0].clone()), l = toL(SG, a); strap(SG, l, V(0.12, 0.1, 0.03), 0.036, 0.005, satD, V(0.3, 0, -1), 0.03);
    const b = toL(H, CH.localToWorld(V(-0.17, -0.12, -0.17))), e = toL(H, SG.localToWorld(V(-0.13, 0.1, 0.03))); strap(H, b, e, 0.036, 0.005, satD, V(-0.6, 0, -1), 0.04); }

  // ---- small assault pack ----
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.265, 0.02, 0);
  A(rbox(0.135, 0.34, 0.27, 0.03), cover, 0, 0, 0, PK); A(rbox(0.05, 0.17, 0.2, 0.018), coy, -0.08, -0.06, 0, PK);
  A(rbox(0.14, 0.03, 0.276, 0.01), coyD, -0.002, 0.13, 0, PK); A(rbox(0.006, 0.006, 0.17, 0.002), blk, -0.106, 0.005, 0, PK);
  for(const z of [-0.08, 0.08]){ A(rbox(0.006, 0.25, 0.022, 0.002), web, -0.069, 0.03, z, PK); A(rbox(0.012, 0.024, 0.03, 0.003), blk, -0.072, 0.08, z, PK); }
  A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), web, 0.02, 0.165, 0, PK).rotation.y = Math.PI/2;
  A(new THREE.CylinderGeometry(0.048, 0.048, 0.27, 16), tanM, -0.0, -0.205, 0, PK).rotation.x = Math.PI/2;                       // rolled mat
  for(const z of [-0.08, 0.08]) A(new THREE.TorusGeometry(0.05, 0.005, 6, 18), blk, 0, -0.205, z, PK);
  // folding spade on the pack
  A(rbox(0.012, 0.15, 0.11, 0.004), M(0x3a3d36, sm()), -0.112, -0.055, 0, PK); A(rbox(0.012, 0.03, 0.05, 0.004), blk, -0.112, 0.03, 0, PK);
  rod(PK, V(-0.108, 0.02, 0), V(-0.095, 0.17, 0), 0.011, tnt, 10); A(rbox(0.016, 0.02, 0.09, 0.006), blk, -0.094, 0.175, 0, PK); A(rbox(0.05, 0.02, 0.035, 0.003), web, -0.085, 0.1, 0, PK);
  // ---- quiver of lane-marker flags on the right side of the pack ----
  const QV = new THREE.Group(); PK.add(QV); QV.position.set(-0.03, 0.0, 0.158); QV.rotation.set(0.13, 0, 0.1);
  add(cyl(0.046, 0.038, 0.36, 14), od, 0, 0, 0, QV); add(C(0.049, 0.018, 14), web, 0, 0.172, 0, QV); add(C(0.044, 0.018, 14), web, 0, -0.06, 0, QV); add(C(0.041, 0.02, 14), blk, 0, -0.178, 0, QV);
  for(const y of [0.1, -0.06]) A(rbox(0.05, 0.022, 0.05, 0.004), web, 0.0, y, -0.04, QV);
  const flg = (sgn) => { const s = new THREE.Shape(); s.moveTo(0,0); s.lineTo(-0.115,-0.036); s.lineTo(0,-0.076); s.lineTo(0,0); return new THREE.ExtrudeGeometry(s, {depth:0.003, bevelEnabled:false}); };
  for(let i=0;i<8;i++){ const a = i*2.4, r = i ? 0.029 : 0, x = r*Math.cos(a), z = r*Math.sin(a), h = 0.40 + (i*37%5)*0.03, tl = 0.16;
    const f = new THREE.Group(); QV.add(f); f.position.set(x, 0.1, z); f.rotation.set(z*tl*22, 0, -x*tl*22);
    add(C(0.003, h, 6), metal, 0, h/2, 0, f); const fl = add(flg(), i%3 === 2 ? white : mats.red, 0, h, 0, f); fl.rotation.y = (i%2 ? 1 : -1)*(0.25 + 0.12*i) ; }
  // ---- mine prodder in a sleeve on the left side of the pack ----
  const PR = new THREE.Group(); PK.add(PR); PR.position.set(-0.01, 0, -0.15); PR.rotation.set(-0.06, 0, 0.08);
  A(rbox(0.03, 0.35, 0.026, 0.005), sat, 0, -0.08, 0, PR); for(const y of [0.05, -0.1]) A(rbox(0.036, 0.018, 0.034, 0.003), web, 0, y, 0.003, PR);
  rod(PR, V(0, -0.24, 0), V(0, 0.14, 0), 0.005, metal, 8); add(cyl(0.005, 0.0005, 0.03, 8), metal, 0, -0.262, 0, PR);
  add(C(0.026, 0.006, 12), blk, 0, 0.142, 0, PR); add(cyl(0.017, 0.014, 0.12, 12), orange, 0, 0.2, 0, PR); add(new THREE.SphereGeometry(0.0175, 10, 8), blk, 0, 0.262, 0, PR);
  // pistol in a holster on the right thigh
  const TR = J.r_thigh, HO = new THREE.Group(); TR.add(HO); HO.position.set(0.0, -0.17, 0.142);
  A(rbox(0.095, 0.15, 0.03, 0.008), blk, 0, -0.02, 0, HO); A(rbox(0.06, 0.05, 0.034, 0.006), gunD, 0.012, 0.055, 0, HO); A(rbox(0.036, 0.075, 0.028, 0.006), gun, -0.03, 0.075, 0, HO).rotation.z = 0.25;
  A(rbox(0.034, 0.16, 0.008, 0.002), web, 0, 0.11, -0.012, HO).rotation.x = 0.1;
  A(new THREE.CylinderGeometry(0.118, 0.116, 0.024, 18).scale(1, 1, 0.94), web, 0, -0.2, 0, TR);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
