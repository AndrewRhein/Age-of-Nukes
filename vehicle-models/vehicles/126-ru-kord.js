// Kord heavy machine gunner — the shared jointed figure lying prone behind the bipod (6T19) Kord: belly and legs on the
// ground, both elbows planted, right hand on the pistol grip, left hand holding the stock. Axes: +X front, +Y up, +Z his right.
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
const BORE = 0.393;                                          // height of the bore above the ground on the bipod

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
  // elbow placed at a chosen height (resting on the ground, or tucked at the side), on the outer side of the body
  function ikElbow(up, lo, W, side, elbowY){
    root.updateMatrixWorld(true);
    const S = new THREE.Vector3(); up.getWorldPosition(S);
    const Dn = W.clone().sub(S), d = Math.min(Dn.length(), (LUA+LFA)*0.9995); Dn.normalize();
    const a = (LUA*LUA - LFA*LFA + d*d)/(2*d), h = Math.sqrt(Math.max(0, LUA*LUA - a*a));
    const p1 = V(0,1,0); p1.sub(Dn.clone().multiplyScalar(p1.dot(Dn))).normalize(); const p2 = new THREE.Vector3().crossVectors(Dn, p1);
    let best = null, bs = 1e9;
    for(let i=0;i<720;i++){ const t = i/360*Math.PI, pole = p1.clone().multiplyScalar(Math.cos(t)).addScaledVector(p2, Math.sin(t));
      const E = S.clone().addScaledVector(Dn, a).addScaledVector(pole, h), sc = Math.abs(E.y - elbowY)*10 - side*E.z;
      if(sc < bs){ bs = sc; best = pole; } }
    ik2(up, lo, W, best, LUA, LFA, 1);
  }
  // body attitude: flat on the belly, chest propped on the elbows, head craned up to the sight
  J.hips.position.set(0, 0.170, 0);
  J.hips.rotation.set(0, -7*D, -89*D, 'YZX');
  J.spine.rotation.set(0, 0, 14*D);
  J.chest.rotation.set(-3*D, 3*D, 14*D);
  J.neck.rotation.set(9*D, -6*D, 27*D);
  J.head.rotation.set(9*D, 0, 34*D);
  J.l_clavicle.rotation.set(-6*D, -8*D, 0);
  J.r_clavicle.rotation.set(9*D, -4*D, 0);
  // legs: spread flat behind him, right knee drawn out to the side, boots turned outward on their inner edges
  ik2(J.l_thigh, J.l_shin, V(-0.815, 0.076, -0.27), V(0, -0.2, -1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.62, 0.076, 0.36), V(0, -0.12, 1), LTH, LSH, -1);
  const lay = (s, k) => { const X = V(-k, 0, s*Math.sqrt(1-k*k)), Y = V(Math.sqrt(1-k*k), 0, s*k);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); };
  setWQ(J.l_foot, lay(-1, 0.38)); setWQ(J.r_foot, lay(1, 0.12));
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
  const RHinR = handInRifle(V(0.026, -0.160, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(-0.135, -0.135, 0), V(0.0, 1, 0), -30*D, -1, V(0.006, -0.073, 0.031));
  // the gun stands on its own bipod: bore level, butt in the right shoulder
  const RW = new THREE.Matrix4().makeTranslation(0.785, BORE, 0.205);
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ikElbow(J.r_upperarm, J.r_forearm, rp, 1, 0.062);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ikElbow(J.l_upperarm, J.l_forearm, rp, -1, 0.062);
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
  id:'ru-kord', name:'Russian Kord Heavy Machine Gunner', nation:'Russia',
  role:'12.7 mm Kord heavy machine gunner, prone behind the bipod',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function pixel(seed, base, cols, preview){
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
  // small-square summer pattern: light grass green with dark green, rust brown and near-black specks
  const uni = pixel(11, '#66704a', [['#3d4f2e', 52, 10], ['#5e4429', 34, 7], ['#20231a', 34, 5]], '#525c3c');
  const cover = pixel(23, '#5f6942', [['#394a29', 48, 9], ['#5e4429', 30, 6], ['#20231a', 28, 5]], '#4d5838');
  const coy = paint(0x5c6440, sm()), coyD = paint(0x474e31, sm()), web = paint(0x6f744f, sm());
  const od = paint(0x4d5236, sm()), tanM = paint(0x9c8a63, sm()), wood = paint(0x9a7446, sm());
  const skin = paint(0xd3a183, sm({roughness:0.78})), skinD = paint(0xb27a62, sm()), brow = M(0x7a5a38, sm());
  const glove = paint(0x6b5a42, sm()), gloveD = paint(0x3f382c, sm());
  const bootM = paint(0x3f3a33, sm()), bootD = paint(0x2f2b26, sm()), sole = M(0x201e1c, sm()), lace = M(0x57503f, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3d3e, sm({roughness:0.5})), gunD = M(0x222425, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x6a6d6e, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), amber = M(0xb07a2c, sm({roughness:0.2}));
  const boxG = paint(0x5b6436, sm()), boxD = paint(0x454d29, sm()), brass = M(0xa58a4a, sm({roughness:0.45})), link = M(0x4b4d4a, sm({roughness:0.5}));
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


  // ---------- light armour vest: thin smooth front (he lies on it), bags on the flanks and back ----------
  plate(crescent(0.114, 0.174, 0.132, 0.186, -50, 50, 14), -0.10, 0.155, coy, CH, 0.008);
  plate(crescent(0.114, 0.174, 0.131, 0.186, -34, 34, 10), 0.15, 0.205, coy, CH, 0.008);
  plate(crescent(0.116, 0.176, 0.146, 0.19, 130, 230, 14), -0.118, 0.17, coy, CH, 0.008);
  plate(crescent(0.116, 0.176, 0.144, 0.19, 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const y of [0.03, 0.07, 0.11]) plate(crescent(0.128, 0.184, 0.135, 0.189, -40, 40, 12), y, y+0.022, web, CH, 0.002);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const tc of [62, 84]){ const tt = s*tc; plate(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), 0.012, 0.052, team, CH, 0.002); }
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.0, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
    // flank pouches with flap, tab and stitch line
    for(const [tc, w, h] of [[98, 0.075, 0.11], [122, 0.06, 0.1]]){ const th = s*tc;
      onEll(A(rbox(0.05, h, w, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.065, 0.022);
      onEll(A(rbox(0.055, 0.034, w+0.004, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.065 + h/2 - 0.012, 0.024);
      onEll(A(rbox(0.006, 0.03, 0.018, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, th, -0.04, 0.052);
      onEll(A(rbox(0.004, 0.004, w*0.85, 0.0015), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.1, 0.047); }
  }
  // ---------- assault pack on the back (top of the silhouette when prone) ----------
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.148, 0.0, 0);
  A(rbox(0.12, 0.30, 0.27, 0.03), cover, -0.058, -0.02, 0, PK);
  A(rbox(0.05, 0.19, 0.21, 0.02), cover, -0.133, -0.055, 0, PK);                      // outer pocket
  A(rbox(0.13, 0.035, 0.275, 0.014), coyD, -0.058, 0.115, 0, PK);                     // lid seam
  for(const z of [-0.075, 0.075]){ A(rbox(0.008, 0.21, 0.024, 0.003), web, -0.158, -0.045, z, PK);
    for(const y of [0.035, -0.11]) A(rbox(0.012, 0.022, 0.032, 0.003), blk, -0.161, y, z, PK); }
  A(rbox(0.008, 0.05, 0.10, 0.003), team, -0.158, -0.01, 0, PK);                      // team recognition panel
  for(const y of [-0.06, -0.09, -0.12]) A(rbox(0.006, 0.014, 0.12, 0.002), web, -0.158, y, 0, PK);
  A(rbox(0.006, 0.006, 0.2, 0.002), blk, -0.12, 0.045, 0, PK);                        // zip
  { const h = A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), web, -0.04, 0.128, 0, PK); h.rotation.y = Math.PI/2; }
  // short spade strapped to the left of the pack, rolled poncho under it
  rod(PK, V(-0.075, 0.16, -0.15), V(-0.075, -0.13, -0.15), 0.013, wood, 10); add(new THREE.SphereGeometry(0.019, 10, 8), wood, -0.075, 0.165, -0.15, PK);
  A(rbox(0.13, 0.15, 0.012, 0.005), coyD, -0.075, -0.115, -0.15, PK); A(rbox(0.10, 0.03, 0.016, 0.004), metal, -0.075, -0.185, -0.15, PK);
  A(rbox(0.05, 0.02, 0.04, 0.004), web, -0.075, 0.05, -0.142, PK);
  rod(PK, V(-0.055, -0.205, -0.16), V(-0.055, -0.205, 0.16), 0.045, od, 16);
  for(const z of [-0.162, 0.162]) rod(PK, V(-0.055, -0.205, z - 0.004), V(-0.055, -0.205, z + 0.004), 0.03, coyD, 14);
  for(const z of [-0.09, 0.09]) rod(PK, V(-0.055, -0.205, z - 0.011), V(-0.055, -0.205, z + 0.011), 0.048, web, 16);
  // radio in the right side pocket, whip lying back
  A(rbox(0.055, 0.13, 0.035, 0.008), coy, -0.05, -0.03, 0.148, PK); A(rbox(0.042, 0.06, 0.028, 0.005), gunD, -0.05, 0.06, 0.148, PK);
  add(C(0.008, 0.016, 10), blk, -0.04, 0.096, 0.148, PK); rod(PK, V(-0.06, 0.088, 0.148), V(-0.21, 0.32, 0.17), 0.003, blk, 6, 0.002);

  // ---------- belt kit ----------
  A(lathe([[0.176,0.012],[0.186,0.016],[0.186,0.056],[0.174,0.06]], 24).scale(0.71, 1, 1), web, -0.004, 0, 0, H);
  for(const s of [-1, 1]){ A(rbox(0.09, 0.13, 0.055, 0.014), coy, -0.075, -0.01, 0.165*s, H).rotation.y = 0.5*s;    // hip bags
    A(rbox(0.095, 0.04, 0.06, 0.008), coyD, -0.075, 0.04, 0.166*s, H).rotation.y = 0.5*s;
    A(rbox(0.018, 0.03, 0.008, 0.002), web, -0.09, 0.015, 0.194*s, H).rotation.y = 0.5*s; }
  A(lathe([[0,-0.075],[0.036,-0.072],[0.04,-0.06],[0.04,0.035],[0.028,0.055],[0.014,0.06],[0,0.06]], 16).scale(0.8,1,1.1), od, -0.145, 0.0, 0.03, H); // canteen
  add(C(0.015, 0.02, 10), blk, -0.145, 0.068, 0.03, H);
  A(rbox(0.05, 0.11, 0.07, 0.01), coy, -0.14, -0.005, -0.055, H); A(rbox(0.054, 0.03, 0.074, 0.006), mats.red, -0.14, 0.035, -0.055, H); // first-aid kit

  // =====================================================================
  // NECK and HEAD: young, clean-shaven, neck gaiter
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(lathe([[0.066,-0.03],[0.072,-0.02],[0.073,0.02],[0.07,0.055],[0.068,0.082],[0.062,0.086]], 20).scale(1.0, 1, 1), od, 0, 0, 0, NK);   // gaiter
  for(const y of [0.0, 0.03, 0.058]) A(new THREE.TorusGeometry(0.071, 0.005, 5, 22).rotateX(Math.PI/2 + 0.08), coyD, 0, y, 0, NK);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.071, 0.072, 0.061, 20, 14), skin, 0.026, 0.036, 0, HD);
  A(ell(0.024, 0.02, 0.027, 12, 8), skin, 0.082, -0.004, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.018, 0.016, 0.022, 10, 8), skin, 0.075, 0.056, 0.044*s, HD);
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
    A(ell(0.007, 0.0065, 0.0125, 12, 8), M(0xe9e4da, sm({roughness:0.4})), 0.0965, 0.08, 0.031*s, HD);     // eye
    A(ell(0.004, 0.0055, 0.0055, 10, 8), M(0x3f5d74, sm({roughness:0.3})), 0.1015, 0.08, 0.030*s, HD);
    A(rbox(0.006, 0.004, 0.028, 0.0015), skinD, 0.1, 0.0885, 0.031*s, HD);                                  // eyelid
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.102, 0.103, 0.031*s, HD).rotation.x = -0.12*s;
  }
  A(ell(0.026, 0.013, 0.062, 14, 8), skin, 0.084, 0.1, 0, HD);
  A(ell(0.017, 0.026, 0.0105, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = -0.3;
  A(ell(0.012, 0.0105, 0.0135, 10, 8), skin, 0.112, 0.045, 0, HD);
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.093, 0.018, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD);
  // ---------- 6B47-style helmet: deep over the ears, netted cover with rag strips ----------
  const hc = V(0.004, 0.108, 0), ha = 0.138, hb = 0.132, hcz = 0.122;
  const thMax = ph => 1.72 - 0.15*Math.cos(ph) + 0.20*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  add(shell(1, 0), new THREE.MeshStandardMaterial({color:KIT.lin(0x44483a), roughness:0.8, side:THREE.DoubleSide}), hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.014, 0.03)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.004)); }
  add(tube(rimPts, 0.0055, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  const band = (p0, p1, k, mat, r, th=1.2) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, th, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  for(const s of [-1,1]) for(const k of [0, 1, 2]) band(s*52*D, s*165*D, 1.036, team, 0.007, 1.17 + k*0.085);   // wide team band
  { let q = 77; const r = () => (q = (q*16807) % 2147483647) / 2147483647; const cols = [paint(0x4c5a30, sm()), paint(0x7a6a42, sm()), paint(0x5f4a2f, sm()), paint(0x7d8a55, sm())];
    for(let i=0;i<30;i++){ const ph = r()*Math.PI*2, th = 0.12 + 0.88*Math.sqrt(r()); const p = hpt(ph, th, 1.03), n = p.clone().sub(hc).normalize();
      const m = A(rbox(0.012, 0.045 + r()*0.03, 0.017, 0.004), cols[i%4], p.x, p.y, p.z, HD);
      m.quaternion.setFromUnitVectors(V(1,0,0), n).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0), r()*3.1)); } }
  // dust goggles pushed up on the front
  { const p = hpt(0, 1.08, 1.05), g = new THREE.Group(); HD.add(g); g.position.copy(p); g.quaternion.setFromUnitVectors(V(1,0,0), p.clone().sub(hc).normalize());
    for(const [z, r] of [[-0.052, 0.42], [0, 0], [0.052, -0.42]]){ const dx = -Math.abs(z)*0.3;
      A(rbox(0.026, 0.058, 0.058, 0.009), blk, 0.006+dx, 0, z, g).rotation.y = r; A(rbox(0.008, 0.042, 0.054, 0.003), amber, 0.019+dx, 0, z*1.04, g).rotation.y = r; } }
  for(const s of [-1,1]) band(s*36*D, s*70*D, 1.03, blk, 0.007, 1.06);
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), jn = V(0.026, 0.012, 0.069*s), ch = V(0.066, -0.026, 0.034*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s)); strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
  }
  A(ell(0.024, 0.012, 0.034, 12, 8), web, 0.078, -0.022, 0, HD);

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
    A(ell(0.022, 0.06, 0.042, 14, 10), coy, 0.064, -0.035, 0, SH);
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
  // KORD 12.7 mm on the 6T19 bipod mount (parented to the right hand through the 'rifle' joint; origin on the bore over the grip)
  // =====================================================================
  const R = J.rifle, X90 = Math.PI/2;
  const bx = (w,h,d,mat,x,y,z,r=0.004) => A(rbox(w,h,d,r), mat, x, y, z, R);
  const tx = (r, x0, x1, y, z, mat, n=14, r2) => { const m = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), mat, (x0+x1)/2, y, z, R); m.rotation.z = -X90; return m; };
  const tz = (r, w, x, y, z, mat, n=10) => { const m = add(C(r, w, n), mat, x, y, z, R); m.rotation.x = X90; return m; };
  // receiver
  bx(0.50, 0.082, 0.086, gun, 0.25, -0.008, 0, 0.006); bx(0.34, 0.028, 0.078, gun, 0.19, 0.044, 0, 0.008);           // body, feed cover
  bx(0.05, 0.05, 0.09, gunD, 0.395, 0.05, 0, 0.008); bx(0.13, 0.012, 0.092, gunD, 0.24, 0.06, 0);                    // cover hinge block, ribs
  for(let i=0;i<5;i++) bx(0.008, 0.006, 0.07, gunD, 0.05 + i*0.025, 0.06, 0, 0.0015);
  bx(0.024, 0.10, 0.092, gunD, -0.005, -0.004, 0, 0.006); bx(0.02, 0.03, 0.04, gun, -0.02, 0.025, 0);                // back plate, latch
  for(const s of [-1,1]){ bx(0.42, 0.012, 0.006, gunD, 0.25, 0.02, 0.044*s, 0.002); bx(0.42, 0.012, 0.006, gunD, 0.25, -0.036, 0.044*s, 0.002);
    for(const x of [0.03, 0.12, 0.33, 0.47]) tz(0.006, 0.096, x, -0.008, 0, metal, 8); }
  bx(0.15, 0.034, 0.022, gunD, 0.24, 0.038, 0.05); bx(0.12, 0.022, 0.012, blk, 0.24, 0.036, 0.062);                   // feed port, right side
  bx(0.10, 0.03, 0.026, gunD, 0.42, -0.02, 0.054); tx(0.015, 0.44, 0.53, -0.02, 0.058, gun, 10);                      // forward ejection tube
  // cradle, pistol grip, trigger, charging handle
  bx(0.55, 0.03, 0.074, boxD, 0.245, -0.064, 0, 0.006); bx(0.14, 0.03, 0.05, gunD, 0.05, -0.089, 0, 0.006);
  for(const s of [-1,1]) for(const x of [0.12, 0.44]) bx(0.05, 0.05, 0.012, boxD, x, -0.045, 0.047*s);
  extrude([[0.022,-0.104],[0.066,-0.104],[0.056,-0.132],[0.038,-0.219],[-0.006,-0.219],[0.004,-0.172],[0.012,-0.132]], 0.03, blk, 0, R, 0.005);
  bx(0.068, 0.006, 0.012, gun, 0.086, -0.138, 0, 0.002); bx(0.006, 0.036, 0.012, gun, 0.118, -0.121, 0, 0.002); bx(0.004, 0.026, 0.007, gunD, 0.08, -0.116, 0, 0.0015);
  bx(0.20, 0.014, 0.012, gunD, 0.20, -0.052, 0.053); tz(0.009, 0.05, 0.15, -0.052, 0.082, blk, 10);                    // charging handle on the right
  // stock: twin tubes, butt plate, lower hand strut
  for(const s of [-1,1]) rod(R, V(0.0, -0.06, 0.024*s), V(-0.315, -0.056, 0.024*s), 0.0095, gun, 10);
  bx(0.05, 0.026, 0.062, boxD, -0.03, -0.062, 0); bx(0.09, 0.022, 0.058, blk, -0.24, -0.04, 0, 0.007);                // clamp, cheek pad
  bx(0.028, 0.15, 0.056, boxD, -0.322, -0.088, 0, 0.008); bx(0.022, 0.156, 0.06, rub, -0.341, -0.088, 0, 0.008);
  rod(R, V(-0.135, -0.062, 0), V(-0.135, -0.196, 0), 0.0165, blk, 14); bx(0.045, 0.014, 0.06, gun, -0.135, -0.068, 0);
  rod(R, V(-0.135, -0.19, 0), V(-0.318, -0.152, 0), 0.009, gun, 10);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0165, 0.002, 4, 14).rotateX(X90), gunD, -0.135, -0.1 - i*0.022, 0, R);
  // barrel: heavy, stepped, cooling flutes, carry handle, flat muzzle brake
  tx(0.034, 0.49, 0.545, 0, 0, gunD, 16); tx(0.026, 0.54, 0.90, 0, 0, gun, 16); tx(0.0225, 0.90, 1.49, 0, 0, gun, 16, 0.0185);
  for(let i=0;i<8;i++){ const a = i/8*Math.PI*2; const m = bx(0.28, 0.006, 0.006, gunD, 0.73, 0.0255*Math.cos(a), 0.0255*Math.sin(a), 0.002); m.rotation.x = -a; }
  for(const x of [0.575, 0.6, 0.88, 1.12, 1.47]) tx(x < 0.9 ? 0.0295 : 0.0245, x-0.006, x+0.006, 0, 0, gunD, 16);
  tx(0.026, 1.475, 1.50, 0, 0, gunD, 12);
  bx(0.155, 0.05, 0.034, gun, 1.572, 0, 0, 0.006);                                                                     // brake core
  for(const y of [-0.021, 0.021]) bx(0.15, 0.010, 0.096, gun, 1.572, y, 0, 0.004);                                     // top and bottom plates
  for(const x of [1.506, 1.553, 1.60, 1.643]) bx(0.012, 0.05, 0.096, gunD, x, 0, 0, 0.003);                            // baffles
  for(const x of [1.53, 1.577, 1.622]) bx(0.02, 0.012, 0.074, blk, x, 0.022, 0, 0.002);                               // vents
  tx(0.0105, 1.64, 1.6525, 0, 0, blk, 12);
  bx(0.035, 0.03, 0.03, gunD, 0.635, 0.032, 0); rod(R, V(0.635, 0.035, 0), V(0.635, 0.095, -0.03), 0.007, gun, 8);      // carry handle
  rod(R, V(0.57, 0.095, -0.03), V(0.70, 0.095, -0.03), 0.013, wood, 12);
  // gas tube and block below the barrel, front sight, rear tangent sight
  tx(0.0165, 0.49, 0.93, -0.05, 0, gun, 12); bx(0.06, 0.09, 0.044, gunD, 0.94, -0.026, 0, 0.006); tx(0.012, 0.965, 0.995, -0.05, 0, metal, 10);
  bx(0.02, 0.05, 0.014, gunD, 0.945, 0.04, 0); A(new THREE.TorusGeometry(0.014, 0.003, 6, 14).rotateY(X90), gunD, 0.945, 0.077, 0, R); rod(R, V(0.945, 0.06, 0), V(0.945, 0.08, 0), 0.0025, metal, 6);
  bx(0.075, 0.014, 0.036, gunD, 0.43, 0.079, 0); { const m = bx(0.07, 0.006, 0.022, gun, 0.43, 0.09, 0, 0.002); m.rotation.z = 0.12; }
  // optic on the left side rail
  bx(0.15, 0.028, 0.012, gunD, 0.13, 0.012, -0.05); bx(0.07, 0.08, 0.014, gun, 0.13, 0.05, -0.06); bx(0.07, 0.016, 0.05, gun, 0.13, 0.09, -0.05);
  tx(0.021, 0.055, 0.235, 0.115, -0.045, gun, 16); tx(0.029, 0.225, 0.30, 0.115, -0.045, gunD, 18, 0.032); tx(0.027, 0.298, 0.302, 0.115, -0.045, glassM, 16);
  tx(0.026, 0.0, 0.06, 0.115, -0.045, gunD, 16); tx(0.031, -0.032, 0.004, 0.115, -0.045, rub, 16, 0.026); tx(0.022, -0.034, -0.031, 0.115, -0.045, glassM, 14);
  for(const x of [0.10, 0.17]) tx(0.025, x-0.008, x+0.008, 0.115, -0.045, gunD, 16);
  add(C(0.012, 0.026, 12), gunD, 0.135, 0.145, -0.045, R); tz(0.012, 0.026, 0.135, 0.115, -0.074, gunD, 12);
  // bipod: head clamped to the cradle, two braced legs, spiked feet flat on the ground
  bx(0.06, 0.05, 0.09, gunD, 0.49, -0.088, 0, 0.008); tz(0.013, 0.12, 0.49, -0.10, 0, metal, 12);
  for(const s of [-1,1]){ const a = V(0.49, -0.10, 0.045*s), f = V(0.555, -BORE + 0.016, 0.265*s), at = t => a.clone().lerp(f, t);
    rod(R, a, at(0.6), 0.0145, gun, 12); rod(R, at(0.55), f, 0.0105, metal, 10); rod(R, at(0.55), at(0.63), 0.0175, gunD, 12);
    rod(R, at(0.09), at(0.16), 0.0185, team, 12);
    bx(0.085, 0.012, 0.055, gunD, 0.555, -BORE + 0.006, 0.265*s, 0.004); bx(0.03, 0.024, 0.026, gunD, 0.555, -BORE + 0.018, 0.265*s); }
  rod(R, V(0.49, -0.10, -0.045).lerp(V(0.555, -BORE+0.016, -0.265), 0.42), V(0.49, -0.10, 0.045).lerp(V(0.555, -BORE+0.016, 0.265), 0.42), 0.006, metal, 8);
  // 50-round belt box standing at the right of the gun, with the belt climbing into the feed port
  { const bz = 0.185, by = -BORE;
    bx(0.19, 0.20, 0.15, boxG, 0.24, by + 0.103, bz, 0.008); bx(0.196, 0.012, 0.156, boxD, 0.24, by + 0.012, bz); bx(0.196, 0.014, 0.156, boxD, 0.24, by + 0.196, bz);
    for(const z of [-0.045, 0, 0.045]) for(const s of [-1,1]) bx(0.006, 0.15, 0.012, boxD, 0.24 + 0.096*s, by + 0.103, bz + z, 0.002);
    for(const x of [-0.055, 0.055]) bx(0.012, 0.15, 0.006, boxD, 0.24 + x, by + 0.103, bz + 0.076, 0.002);
    bx(0.07, 0.045, 0.004, team, 0.24, by + 0.12, bz + 0.076, 0.0015);
    { const m = bx(0.19, 0.012, 0.13, boxG, 0.24, by + 0.255, bz + 0.095); m.rotation.x = 1.25; }                      // open lid
    tz(0.006, 0.02, 0.17, by + 0.198, bz + 0.076, metal, 8); tz(0.006, 0.02, 0.31, by + 0.198, bz + 0.076, metal, 8);
    A(new THREE.TorusGeometry(0.03, 0.005, 6, 14, Math.PI).rotateY(X90), metal, 0.337, by + 0.15, bz, R);
    const path = new THREE.CatmullRomCurve3([V(0.24, by + 0.17, bz), V(0.24, by + 0.25, bz + 0.012), V(0.24, by + 0.345, bz - 0.012), V(0.24, by + 0.415, bz - 0.055), V(0.24, by + 0.442, 0.06)]);
    const N = 9; for(let i=0;i<N;i++){ const p = path.getPointAt(i/(N-1)), t = path.getTangentAt(i/(N-1));
      tx(0.0105, 0.165, 0.272, p.y, p.z, brass, 10); tx(0.0085, 0.27, 0.315, p.y, p.z, i%4 === 3 ? mats.red : metal, 10, 0.002);
      const l = bx(0.05, 0.03, 0.026, link, 0.215, p.y, p.z, 0.004); l.rotation.x = Math.atan2(t.z, t.y)*1; }
  }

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


  root.userData.skeleton = describe(THREE, J);
  }
});
})();
