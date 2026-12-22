// West German panzergrenadier, about 1980: MG3 gunner in olive moleskin, M1-style steel helmet, canvas webbing.
// Same jointed base body as the other infantry, advancing with the gun at the hip. Axes: +X front, +Y up, +Z his right.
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
const LGX = 0.455;                                           // left hand position under the barrel jacket

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.895, 0);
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
  // body attitude: walking into the assault, left side leading, leaning into the gun
  J.hips.rotation.set(0, -14*D, -3*D);
  J.spine.rotation.set(0, -8*D, -5*D);
  J.chest.rotation.set(0, -10*D, -4*D);
  J.neck.rotation.set(0, 14*D, 2*D);
  J.head.rotation.set(0, 14*D, 5*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.25, 0.095, -0.12), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.25, 0.095, 0.15), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 4*D, 0)); setWQ(J.r_foot, qEuler(0, -26*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [52, 74], middle: s > 0 ? [76, 88] : [56, 76], ring: s > 0 ? [80, 88] : [58, 76], pinky: s > 0 ? [84, 86] : [62, 74]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    if(s > 0){ J.r_thumb.rotation.set(62*D, 0, 34*D, 'ZXY'); J.r_thumb2.rotation.set(34*D, 0, 0); }
    else { J.l_thumb.rotation.set(-16*D, 0, 58*D, 'ZXY'); J.l_thumb2.rotation.set(-14*D, 0, 0); }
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
  // left hand: palm up under the barrel jacket and folded bipod
  const LHinR = handInRifle(V(LGX, -0.004, 0), V(1, 0, 0), -112*D, -1, V(0.006, -0.066, 0.066));
  const qR = qEuler(0, 17*D, -3*D, 'YZX');
  const RW = new THREE.Matrix4().compose(V(0.12, 1.12, 0.30), qR, V(1,1,1));   // grip beside the right hip
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.9, -0.1, 0.85), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.15, -0.75, -1.1), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'de-1980', nation:'West Germany', name:'Panzergrenadier MG3 Gunner (1980)',
  role:'Cold War machine gunner with MG3 (jointed, ready to animate)',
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
  // plain olive moleskin: one colour with a faint cloth fleck, no camouflage
  const uni = marpat(5, '#50543a', [['#4b4f36', 30, 9], ['#555a3f', 26, 8], ['#474b33', 18, 5]], '#50543a');
  const cover = uni;
  const steelH = M(0x3f4530, sm({roughness:0.62})), net = paint(0x333825, sm());
  const canvas = paint(0x6a6848, sm()), canvasD = paint(0x54533a, sm()), web = paint(0x5e5c40, sm());
  const leather = paint(0x3a322a, sm()), grey = paint(0x6a6c62, sm());
  const skin = paint(0xd0a084, sm({roughness:0.78})), skinD = paint(0xb17d62, sm()), brow = M(0x6b4c2e, sm());
  const bootM = paint(0x2c2b29, sm()), bootD = paint(0x3a3835, sm()), sole = M(0x23211f, sm()), lace = M(0x59534a, sm());
  const blk = M(0x2a2b2b, sm({roughness:0.6})), gun = M(0x34373a, sm({roughness:0.45})), gunD = M(0x1e2022, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x74777a, sm({roughness:0.4})), brass = M(0xb08a3c, sm({roughness:0.4})), copper = M(0x9a5a34, sm({roughness:0.45}));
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

  // ---------- field blouse: chest pockets, shoulder loops, open collar with undershirt ----------
  for(const s of [-1,1]){
    onEll(A(rbox(0.012, 0.105, 0.088, 0.004), uni, 0, 0, 0, CH), 0.114, 0.172, 33*s, 0.085, 0.002);
    onEll(A(rbox(0.012, 0.034, 0.094, 0.004), uni, 0, 0, 0, CH), 0.114, 0.172, 33*s, 0.128, 0.006);
    onEll(add(C(0.006, 0.005, 10), blk, 0, 0, 0, CH), 0.114, 0.172, 33*s, 0.118, 0.014).rotation.z = Math.PI/2;
    const lp = A(rbox(0.034, 0.007, 0.066, 0.003), uni, -0.012, 0.270, 0.096*s, CH); lp.rotation.x = 0.72*s;       // shoulder loop
    add(C(0.005, 0.005, 8), blk, -0.012, 0.290, 0.082*s, CH).rotation.x = 0.72*s;
  }
  A(rbox(0.007, 0.30, 0.03, 0.003), uni, 0.113, 0.06, 0.006, CH);
  for(const y of [-0.05, 0.03, 0.11, 0.18]) add(C(0.006, 0.005, 10), blk, 0.118, y, 0.006, CH).rotation.z = Math.PI/2;
  A(ell(0.03, 0.035, 0.036, 12, 8), paint(0x6b7052, sm()), 0.045, 0.262, 0, CH);                                    // undershirt at the open collar

  // ---------- belt order on the waist: canvas belt, buckle, pistol holster, MG tool pouch, canteen, mask bag, spade ----------
  const BY = -0.035, bA = 0.114, bB = 0.163;
  plate(crescent(bA-0.012, bB-0.014, bA+0.006, bB+0.006, 0, 360, 40), BY-0.024, BY+0.024, canvas, SP, 0.003);
  onEll(A(rbox(0.008, 0.05, 0.058, 0.003), grey, 0, 0, 0, SP), bA, bB, 0, BY, 0.009);
  onEll(A(rbox(0.004, 0.03, 0.036, 0.0015), metal, 0, 0, 0, SP), bA, bB, 0, BY, 0.014);
  const pouch = (th, y, w, h, d, mat, matD) => { const o = 0.004 + d/2;
    onEll(A(rbox(d, h, w, 0.009), mat, 0, 0, 0, SP), bA, bB, th, y, o);
    onEll(A(rbox(d+0.006, h*0.36, w+0.006, 0.006), matD, 0, 0, 0, SP), bA, bB, th, y+h*0.34, o+0.002);
    onEll(A(rbox(0.005, h*0.34, 0.016, 0.002), web, 0, 0, 0, SP), bA, bB, th, y+h*0.12, o+d/2+0.004);
    onEll(add(C(0.005, 0.005, 8), metal, 0, 0, 0, SP), bA, bB, th, y+h*0.03, o+d/2+0.007).rotation.z = Math.PI/2; };
  pouch(-34, BY-0.018, 0.074, 0.10, 0.036, canvas, canvasD);                                                        // double pouch, left front
  pouch(-66, BY-0.018, 0.074, 0.10, 0.036, canvas, canvasD);
  pouch(36, BY-0.022, 0.082, 0.11, 0.032, leather, leather);                                                        // MG tool pouch, right front
  pouch(-112, BY-0.05, 0.115, 0.17, 0.07, canvasD, canvas);                                                         // mask bag, left hip
  onEll(A(rbox(0.05, 0.16, 0.012, 0.004), web, 0, 0, 0, SP), bA, bB, -112, BY-0.05, 0.05);
  // canteen with cup, right rear
  const ct = onEll(A(ell(0.034, 0.085, 0.055, 16, 12), canvasD, 0, 0, 0, SP), bA, bB, 142, BY-0.045, 0.034);
  const cx = ct.position; add(C(0.014, 0.03, 12), blk, cx.x, BY+0.045, cx.z, SP); add(C(0.018, 0.012, 12), blk, cx.x, BY+0.06, cx.z, SP);
  onEll(A(rbox(0.074, 0.016, 0.03, 0.003), web, 0, 0, 0, SP), bA, bB, 142, BY-0.03, 0.034);
  onEll(A(rbox(0.076, 0.07, 0.10, 0.02), grey, 0, 0, 0, SP), bA, bB, 142, BY-0.095, 0.034);
  // folding spade in its canvas carrier, centre rear left
  onEll(A(rbox(0.022, 0.17, 0.13, 0.01), canvas, 0, 0, 0, SP), bA, bB, 200, BY-0.065, 0.018);
  onEll(A(rbox(0.026, 0.02, 0.134, 0.004), web, 0, 0, 0, SP), bA, bB, 200, BY-0.02, 0.018);
  { const b = onEll(A(cyl(0.013, 0.013, 0.24, 10), paint(0x7d6440, sm()), 0, 0, 0, SP), bA, bB, 200, BY-0.13, 0.042); }
  onEll(A(rbox(0.05, 0.03, 0.04, 0.004), canvasD, 0, 0, 0, SP), bA, bB, 200, BY-0.10, 0.028);
  // rolled poncho under the belt at the small of the back
  { const r = A(cyl(0.036, 0.036, 0.20, 14), canvasD, -0.158, BY+0.075, 0.0, SP); r.rotation.x = Math.PI/2;
    for(const z of [-0.06, 0.06]) A(new THREE.TorusGeometry(0.037, 0.004, 5, 16), leather, -0.158, BY+0.075, z, SP); }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.030, 0.024, 0.034, 14, 10), skin, 0.068, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
                 // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.009, 0.0125, 12, 8), skin, 0.106, 0.046, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  // moustache, sideburns
  for(const s of [-1,1]){ const m = A(ell(0.009, 0.0075, 0.021, 10, 6), brow, 0.1, 0.028, 0.015*s, HD); m.rotation.x = 0.3*s;
    A(rbox(0.026, 0.045, 0.008, 0.003), brow, 0.022, 0.062, 0.077*s, HD); }
  for(const s of [-1,1]){                                                          // eyes: white, iris, lids
    A(ell(0.011, 0.0085, 0.0145, 12, 8), M(0xd9d3c6, sm()), 0.0945, 0.079, 0.031*s, HD);
    A(ell(0.004, 0.0062, 0.0062, 10, 8), M(0x4a6a80, sm({roughness:0.3})), 0.1035, 0.079, 0.030*s, HD);
    A(ell(0.0125, 0.005, 0.0165, 12, 6), skinD, 0.095, 0.0865, 0.031*s, HD);
    A(ell(0.0115, 0.0035, 0.015, 12, 6), skin, 0.0945, 0.0705, 0.031*s, HD);
  }
  // ---------- M1-style steel helmet: deep round pot, flared rim, short visor ----------
  const hc = V(0.006, 0.104, 0), ha = 0.139, hb = 0.137, hcz = 0.125;
  const thMax = ph => 1.70 - 0.14*Math.cos(ph) - 0.05*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => { const t = th/thMax(ph), e = Math.max(0, (t-0.8)/0.2), f = 1 + e*e*(0.055 + 0.075*Math.pow(Math.max(0, Math.cos(ph)), 3));
    return V(hc.x + ha*k*f*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*f*Math.sin(th)*Math.sin(ph)); };
  { const nP = 44, nT = 18, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, p = hpt(ph, Math.max(1e-4, i/nT*thMax(ph))); pos.push(p.x-hc.x, p.y-hc.y, p.z-hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, new THREE.MeshStandardMaterial({color:KIT.lin(0x474d36), roughness:0.6, side:THREE.DoubleSide}), hc.x, hc.y, hc.z, HD); }
  const rim = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rim.push(hpt(ph, thMax(ph), 1.002)); }
  add(tube(rim, 0.0042, 72, 6, true), steelH, 0, 0, 0, HD);
  const hband = (p0, p1, th, k, mat, r) => { const pts = []; for(let j=0;j<=20;j++) pts.push(hpt(p0 + (p1-p0)*j/20, th, k)); return add(tube(pts, r, 40, 5), mat, 0, 0, 0, HD); };
  // string net over the pot
  for(let j=0;j<14;j++){ const p = []; for(let i=0;i<=10;i++) p.push(hpt(j/14*Math.PI*2 + i*0.05, 0.1 + i/10*1.28, 1.008)); add(tube(p, 0.0017, 14, 4), net, 0, 0, 0, HD);
    const q = []; for(let i=0;i<=10;i++) q.push(hpt(j/14*Math.PI*2 - i*0.05, 0.1 + i/10*1.28, 1.008)); add(tube(q, 0.0017, 14, 4), net, 0, 0, 0, HD); }
  hband(0, Math.PI*2, 1.22, 1.015, rub, 0.006);                                    // rubber band cut from an inner tube
  for(const s of [-1,1]) hband(s*50*D, s*130*D, 1.2, 1.03, team, 0.0095);          // team colour each side
  // liner web, leather chin strap and buckle
  for(const s of [-1,1]){ const a = hpt(s*88*D, thMax(s*88*D)-0.05, 0.965), b = V(0.03, 0.02, 0.0735*s), c = V(0.066, -0.026, 0.037*s);
    strap(HD, a, b, 0.014, 0.0035, leather, V(0, 0, s), 0.004); strap(HD, b, c, 0.014, 0.0035, leather, V(0.35, -0.5, s), 0.006);
    A(rbox(0.018, 0.02, 0.005, 0.002), metal, 0.03, 0.026, 0.0755*s, HD); }
  A(ell(0.022, 0.008, 0.036, 12, 6), leather, 0.078, -0.0225, 0, HD);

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
    A(new THREE.CylinderGeometry(0.030, 0.031, 0.05, 14).scale(1, 1, 0.8), skin, 0, 0.004, 0, HA); // gauntlet
    A(rbox(0.082, 0.095, 0.03, 0.012), skin, 0, -0.052, 0, HA);                       // palm
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), skin, 0, 0, 0, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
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
    A(new THREE.CylinderGeometry(0.066, 0.064, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
    
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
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
  // MG3 (parented to the right hand through the 'rifle' joint; bore along +x)
  // =====================================================================
  const R = J.rifle;
  const RX = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, R); m.rotation.z = Math.PI/2; return m; };
  const RZ = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, R); m.rotation.x = Math.PI/2; return m; };
  // receiver, cover, feed tray
  A(rbox(0.475, 0.062, 0.050, 0.005), gun, 0.105, -0.006, 0, R);
  A(rbox(0.20, 0.022, 0.056, 0.006), gun, 0.225, 0.034, 0, R);                     // feed cover
  A(rbox(0.15, 0.010, 0.036, 0.004), gunD, 0.225, 0.048, 0, R);
  A(rbox(0.20, 0.014, 0.044, 0.005), gun, 0.02, 0.030, 0, R);                      // rear top
  for(const x of [-0.05, 0.0, 0.05]) A(rbox(0.018, 0.005, 0.030, 0.0015), gunD, x, 0.038, 0, R);
  A(rbox(0.016, 0.022, 0.034, 0.003), gunD, 0.12, 0.040, 0, R);                    // cover latch
  A(rbox(0.13, 0.010, 0.082, 0.003), gun, 0.225, 0.016, -0.008, R);                // feed tray lip
  RZ(C(0.006, 0.062, 8), metal, 0.322, 0.034, 0);                                  // cover hinge pin
  for(const s of [-1,1]){ A(rbox(0.40, 0.007, 0.004, 0.0015), gunD, 0.10, -0.018, 0.026*s, R); A(rbox(0.30, 0.004, 0.004, 0.0012), gunD, 0.06, 0.008, 0.026*s, R);
    for(const x of [-0.10, 0.07, 0.30]) RZ(C(0.004, 0.005, 8), metal, x, -0.005, 0.0265*s); }
  A(rbox(0.055, 0.012, 0.012, 0.002), gunD, 0.10, -0.018, 0.032, R);               // cocking slide and handle
  RZ(C(0.008, 0.045, 10), blk, 0.115, -0.018, 0.052);
  A(rbox(0.075, 0.008, 0.032, 0.002), gunD, 0.21, -0.040, 0, R);                   // ejection port, underneath
  // pistol grip, trigger, guard, safety
  extrude([[0.015,-0.034],[0.066,-0.034],[0.056,-0.07],[0.036,-0.160],[-0.010,-0.160],[0.0,-0.11],[0.006,-0.07]], 0.032, blk, 0, R, 0.005);
  A(rbox(0.13, 0.014, 0.034, 0.003), gun, 0.07, -0.040, 0, R);
  A(rbox(0.066, 0.006, 0.013, 0.002), gun, 0.088, -0.086, 0, R); A(rbox(0.006, 0.046, 0.013, 0.002), gun, 0.12, -0.064, 0, R);
  A(rbox(0.005, 0.028, 0.007, 0.0015), gunD, 0.082, -0.060, 0, R).rotation.z = 0.2;
  RZ(C(0.006, 0.038, 10), metal, 0.03, -0.05, 0);
  // buffer housing and fishtail stock
  RX(C(0.026, 0.05, 14), gun, -0.150, -0.004, 0); RX(C(0.029, 0.014, 14), gunD, -0.170, -0.004, 0);
  extrude([[-0.165,0.020],[-0.23,0.022],[-0.335,0.034],[-0.347,0.030],[-0.347,-0.098],[-0.335,-0.104],[-0.29,-0.066],[-0.235,-0.034],[-0.165,-0.028]], 0.040, blk, 0, R, 0.007);
  A(rbox(0.010, 0.128, 0.040, 0.004), rub, -0.352, -0.035, 0, R);
  A(new THREE.TorusGeometry(0.010, 0.0028, 6, 12), metal, -0.27, -0.056, -0.022, R); 
  // barrel jacket: four corner rails and cross webs leave the cooling slots open on the barrel
  RX(C(0.0125, 0.50, 14), gunD, 0.575, 0.002, 0);
  for(const y of [-0.021, 0.025]) for(const s of [-1,1]) A(rbox(0.44, 0.012, 0.010, 0.002), gun, 0.555, y, 0.0185*s, R);
  A(rbox(0.44, 0.006, 0.030, 0.002), gun, 0.555, 0.029, 0, R); A(rbox(0.44, 0.006, 0.030, 0.002), gun, 0.555, -0.025, 0, R);
  for(let i=0;i<8;i++) for(const s of [-1,1]) A(rbox(i%7 ? 0.014 : 0.024, 0.044, 0.007, 0.0015), gun, 0.343 + i*0.061, 0.002, 0.0200*s, R);
  for(let i=0;i<7;i++) A(rbox(0.034, 0.003, 0.010, 0.001), gunD, 0.373 + i*0.061, 0.0325, 0, R);
  A(rbox(0.12, 0.034, 0.008, 0.002), gun, 0.39, 0.002, 0.0245, R);                 // barrel change door, right side
  A(rbox(0.02, 0.022, 0.010, 0.002), gunD, 0.345, 0.002, 0.030, R);
  // muzzle: collar, recoil booster, flash cone
  RX(C(0.027, 0.018, 16), gun, 0.782, 0.002, 0); RX(C(0.023, 0.03, 16), gunD, 0.803, 0.002, 0);
  { const m = add(cyl(0.024, 0.014, 0.055, 16), gunD, 0.843, 0.002, 0, R); m.rotation.z = -Math.PI/2; }
  RX(C(0.015, 0.003, 12), rub, 0.8705, 0.002, 0);
  // sights: rear leaf on the jacket, front post, anti-aircraft ring base
  A(rbox(0.05, 0.010, 0.020, 0.002), gunD, 0.37, 0.036, 0, R); A(rbox(0.036, 0.022, 0.018, 0.002), gunD, 0.365, 0.048, 0, R).rotation.z = 0.3;
  A(rbox(0.018, 0.020, 0.012, 0.002), gunD, 0.752, 0.041, 0, R); A(rbox(0.005, 0.016, 0.004, 0.001), metal, 0.752, 0.055, 0, R);
  // bipod folded back under the jacket
  A(rbox(0.026, 0.020, 0.052, 0.003), gunD, 0.735, -0.034, 0, R); RZ(C(0.006, 0.062, 8), metal, 0.735, -0.040, 0);
  for(const s of [-1,1]){ rod(R, V(0.735, -0.040, 0.018*s), V(0.44, -0.040, 0.012*s), 0.0065, gun, 8);
    A(rbox(0.05, 0.014, 0.018, 0.003), gunD, 0.425, -0.040, 0.013*s, R); }
  A(rbox(0.012, 0.018, 0.046, 0.002), gunD, 0.52, -0.034, 0, R);                   // spring clip
  // 50-round belt drum on the left of the feed tray, belt running up into the gun
  { const dx = 0.225, dy = -0.052, dz = -0.092;
    const dr = add(C(0.066, 0.086, 20), paint(0x4a5034, sm()), dx, dy, dz, R); dr.rotation.z = Math.PI/2;
    for(const e of [-1,1]){ RX(C(0.069, 0.007, 20), paint(0x3c422b, sm()), dx + 0.041*e, dy, dz); RX(C(0.02, 0.010, 12), metal, dx + 0.043*e, dy, dz); }
    A(rbox(0.088, 0.050, 0.030, 0.004), paint(0x4a5034, sm()), dx, 0.0, dz+0.018, R);
    A(rbox(0.05, 0.024, 0.060, 0.003), gunD, dx, -0.022, -0.045, R);               // hanger to the receiver
    for(let i=0;i<4;i++){ const z = -0.076 + i*0.014, y = 0.028 - i*0.001; RX(C(0.0058, 0.052, 8), brass, dx-0.010, y, z); { const b = add(cyl(0.0005, 0.0040, 0.022, 8), copper, dx+0.027, y, z, R); b.rotation.z = -Math.PI/2; } }
    A(rbox(0.030, 0.005, 0.056, 0.0015), metal, dx-0.012, 0.0215, -0.055, R); }

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.26,1.20], spine:[1.34,1.24], chest:[1.34,1.24], neck:[1.2,1.2], clavicle:[1.3,1.6],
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
  // Y-STRAPS, AMMUNITION BELT, SPARE BARREL CASE and GUN SLING (laid on the bulked chest)
  // =====================================================================

  // ---------- surface of the bulked chest: z across, y up, sgn = front/back, off = height above cloth ----------
  const PROF = [[-0.30,0.158],[-0.10,0.155],[-0.02,0.162],[0.07,0.171],[0.14,0.174],[0.19,0.168],[0.232,0.148],[0.262,0.11],[0.28,0.07],[0.286,0.02]];
  const rAt = y => { if(y <= PROF[0][0]) return PROF[0][1]; for(let i=1;i<PROF.length;i++) if(y <= PROF[i][0]){ const a = PROF[i-1], b = PROF[i]; return a[1] + (b[1]-a[1])*(y-a[0])/(b[0]-a[0]); } return 0.02; };
  function surf(z, y, sgn, off){
    const r = rAt(y), a = 0.66*r*chestK[0], b = r*chestK[1]*shoulderK(y), q = Math.max(-1, Math.min(1, z/b));
    const p = V(sgn*a*Math.sqrt(1-q*q), y, q*b), n = V(p.x/(a*a), 0, p.z/(b*b)).normalize();
    const up = sstep(0.17, 0.285, y); n.multiplyScalar(1-up*0.8); n.y = up; n.normalize();
    return p.addScaledVector(n, off);
  }
  const resample = (pts, step, closed) => { const c = new THREE.CatmullRomCurve3(pts, !!closed, 'centripetal'); return c.getSpacedPoints(Math.max(2, Math.round(c.getLength()/step))); };

  const cc = V(0, 0.08, 0);
  const waist = (th) => { const [x, z] = ellPt((bA+0.008)*1.34, (bB+0.008)*1.24, th); return CH.worldToLocal(SP.localToWorld(V(x, BY+0.02, z))); };
  for(const s of [-1,1]){                                                          // braces
    const f = [waist(30*s)]; for(let i=0;i<=8;i++){ const t = i/8; f.push(surf((0.10+0.035*t)*s, -0.08 + 0.35*t, 1, 0.004)); }
    f.push(V(0, 0.292, 0.138*s));
    for(let i=0;i<=6;i++){ const t = i/6; f.push(surf((0.135 - 0.125*t)*s, 0.265 - 0.20*t, -1, 0.004)); }
    strapPath(CH, resample(f, 0.03), 0.034, 0.005, canvas, cc);
    const b = surf(0.115*s, 0.06, 1, 0.009); const m = A(rbox(0.006, 0.03, 0.042, 0.002), metal, b.x, b.y, b.z, CH); m.rotation.y = -0.5*s;
  }
  strapPath(CH, resample([surf(0, 0.07, -1, 0.004), surf(0, -0.02, -1, 0.004), surf(0, -0.09, -1, 0.005), waist(180)], 0.04), 0.036, 0.005, canvas, cc);
  { const b = surf(0, 0.068, -1, 0.006); A(rbox(0.008, 0.045, 0.05, 0.003), leather, b.x, b.y, b.z, CH); }
  // 7.62 mm belt slung from the right shoulder to the left hip
  { const pts = []; const N = 9;
    for(let i=0;i<=N;i++){ const t = i/N; pts.push(surf(0.150 - 0.33*t, 0.255 - 0.335*t, 1, 0.016)); }
    pts.push(surf(-0.5, -0.105, 1, 0.018));
    for(let i=N;i>=0;i--){ const t = i/N; pts.push(surf(0.150 - 0.33*t, 0.255 - 0.335*t, -1, 0.016)); }
    pts.push(V(0, 0.308, 0.150));
    const loop = resample(pts, 0.0165, true); loop.pop();
    const n = loop.length;
    for(let i=0;i<n;i++){ const p = loop[i], q = loop[(i+1)%n], o = loop[(i+n-1)%n];
      const X = q.clone().sub(o).normalize(), out = p.clone().sub(V(0, Math.min(0.17, p.y), p.z*0.35)); const Y = out.sub(X.clone().multiplyScalar(out.dot(X))).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
      const g = new THREE.Group(); CH.add(g); g.position.copy(p); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      const c = add(lathe([[0,-0.036],[0.0062,-0.036],[0.0062,0.010],[0.0042,0.017],[0.0042,0.020],[0.0036,0.026],[0,0.037]], 8), i%5 ? brass : copper, 0, 0, 0, g); c.rotation.x = Math.PI/2;
      A(rbox(0.0195, 0.0035, 0.020, 0.0012), metal, 0.004, 0.0045, -0.012, g); } }
  // spare barrel case on the back, with its own strap
  { const a = V(-0.216, -0.20, -0.150), b = V(-0.226, 0.32, 0.075), dir = b.clone().sub(a).normalize(), at = t => a.clone().lerp(b, t);
    rod(CH, a, b, 0.036, paint(0x4b5136, sm()), 16);
    for(const [t, l] of [[0.0, 0.03], [0.82, 0.02], [1.0, 0.035]]){ const p = at(t); rod(CH, p.clone().addScaledVector(dir, -l/2), p.clone().addScaledVector(dir, l/2), 0.040, canvasD, 16); }
    { const p = at(0.62); rod(CH, p.clone().addScaledVector(dir, -0.025), p.clone().addScaledVector(dir, 0.025), 0.0375, team, 16); }
    for(const t of [0.30, 0.74]){ const p = at(t), q = surf(p.z, Math.min(p.y, 0.21), -1, 0.0); rod(CH, p.clone().addScaledVector(dir, -0.012), p.clone().addScaledVector(dir, 0.012), 0.0385, leather, 16); strap(CH, p, q, 0.03, 0.03, canvasD, V(0, 1, 0)); } }
  // gun sling: over the left shoulder, down the chest and back to the gun
  root.updateMatrixWorld(true);
  { const fG = CH.worldToLocal(R.localToWorld(V(0.335, 0.012, -0.030))), rG = CH.worldToLocal(R.localToWorld(V(-0.27, -0.050, -0.026)));
    const f = []; for(let i=0;i<=7;i++){ const t = i/7; f.push(surf(-0.135 + 0.235*t, 0.262 - 0.24*t, 1, 0.031)); }
    const pts = [fG].concat(f.reverse(), [V(0, 0.313, -0.148)]);
    for(let i=0;i<=9;i++){ const t = i/9; pts.push(surf(-0.140 + 0.36*t, 0.262 - 0.30*t, -1, 0.031)); }
    pts.push(rG);
    strapPath(CH, resample(pts, 0.03), 0.032, 0.004, leather, cc);
    A(new THREE.TorusGeometry(0.010, 0.003, 6, 12), metal, 0.335, 0.008, -0.030, R); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
