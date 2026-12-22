// PLA heavy machine gunner — the shared jointed base figure (THREE.Group bones on the real joint centres),
// seated behind a QJZ-89 12.7 mm HMG on its low tripod. Axes: +X front, +Y up, +Z his right.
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
// QJZ-89 layout (gun coordinates: origin on the bore axis at the receiver backplate)
const SC = {ocx:-0.085, y:0.14, z:0.033};                     // scope: eyecup rear x, axis height, offset to the right
const MG_EYE = [SC.ocx - 0.09, SC.y, SC.z];                  // where the right eye sits (90 mm eye relief)
const GRIP = {x:-0.05, y:-0.095, z:0.068, up:[-0.3, 1, 0], beta:-12*D};   // spade grips (z mirrored for the left)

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
  // body attitude: seated on the ground behind the tripod, knees up either side of the rear tripod leg,
  // leaning hard into the gun with the head raised to the sight
  J.hips.position.set(0, 0.152, 0);
  J.hips.rotation.set(0, 0, -14*D);
  J.spine.rotation.set(0, 0, -10*D);
  J.chest.rotation.set(0, 0, -10*D);
  J.neck.rotation.set(0, 0, 14*D);
  J.head.rotation.set(0, 0, 18*D);
  J.l_clavicle.rotation.set(0, -10*D, 0);
  J.r_clavicle.rotation.set(0, 10*D, 0);
  // legs: feet flat on the ground in front, knees up and out
  ik2(J.l_thigh, J.l_shin, V(0.56, 0.095, -0.32), V(0.25, 1, -0.6), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(0.56, 0.095, 0.32), V(0.25, 1, 0.6), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 20*D, 0)); setWQ(J.r_foot, qEuler(0, -20*D, 0));
  root.updateMatrixWorld(true);
  // fingers: both hands wrapped round the spade grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [66, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // hand pose expressed in gun coordinates (x along bore, y up, z gun's right)
  function handIn(gc, up, beta, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // the gun (QJZ-89) sits on its tripod: placed so the scope eyecup is eye relief ahead of the right eye
  const eye = J.head.localToWorld(V(0.098, 0.084, 0.033));
  const mg = joint('mg', null, 0, 0, 0);
  mg.position.copy(eye).sub(V(...MG_EYE));
  root.updateMatrixWorld(true);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  for(const s of [1, -1]){
    const p = s > 0 ? 'r_' : 'l_';
    const HinG = handIn(V(GRIP.x, GRIP.y, GRIP.z*s), V(...GRIP.up), GRIP.beta*s, V(0.006, -0.073, -0.031*s));
    mg.matrixWorld.clone().multiply(HinG).decompose(rp, rq, sc);
    ik2(J[p+'upperarm'], J[p+'forearm'], rp, V(-0.6, -0.7, 1.0*s), LUA, LFA, 1);   // elbows down and out, clear of the ribs
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true);
  }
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
  id:'cn-hmg', name:'Chinese QJZ-89 Heavy Machine Gunner', nation:'China',
  role:'Heavy machine gunner (12.7 mm QJZ-89 on tripod)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own digital woodland pattern in the spirit of PLA Type 07 issue camo: small square pixels grouped into
  // horizontal-leaning clusters of mid green, dark green, brown and near-black on an olive base
  function digi(seed, base, cols, preview, cell=2){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const N = n/cell;
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ let cx = Math.floor(r()*N), cy = Math.floor(r()*N);
        const len = Math.floor(size*(0.6+r()*0.8));
        for(let j=0;j<len;j++){
          const w = 1 + Math.floor(r()*3), h = 1 + Math.floor(r()*2);
          for(const ox of [-N,0,N]) for(const oy of [-N,0,N]) g.fillRect((cx+ox)*cell, (cy+oy)*cell, w*cell, h*cell);
          cx += Math.floor(r()*3) - (r() < 0.35 ? 0 : 1) + (r() < 0.5 ? 1 : 0); cy += Math.floor(r()*3) - 1;
          cx = (cx + N) % N; cy = (cy + N) % N; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni   = digi(21, '#45523a', [['#5d6a47', 40, 16], ['#2b3622', 46, 18], ['#43382a', 34, 12], ['#1a1c15', 26, 8]], '#3c4732');
  const cover = digi(33, '#47543b', [['#606c49', 36, 14], ['#2c3723', 42, 16], ['#453a2b', 30, 11], ['#1a1c15', 22, 7]], '#3e4933');
  const vestC = digi(47, '#3f4b34', [['#56623f', 36, 14], ['#28331f', 44, 16], ['#3e3427', 30, 11], ['#181913', 22, 7]], '#38432f');
  const coy = vestC, coyD = paint(0x2f3825, sm()), web = paint(0x343d29, sm());
  const tanM = paint(0x4a5638, sm()), od = paint(0x3d4630, sm());
  const skin = paint(0xd3a47c, sm({roughness:0.78})), skinD = paint(0xb07f5c, sm()), brow = M(0x15120f, sm());
  const glove = paint(0x353b2b, sm()), gloveD = paint(0x1f221b, sm());
  const bootM = paint(0x272522, sm()), bootD = paint(0x1b1a18, sm()), sole = M(0x161514, sm()), lace = M(0x22211f, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2b2d2c, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x4a5232, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const brass = M(0xb08d3e, sm({roughness:0.35, metalness:0.6})), copper = M(0x9a6a3e, sm({roughness:0.35, metalness:0.5}));
  const boxM = paint(0x4b5434, sm()), boxD = paint(0x3a4229, sm());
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
  const isCamo = m => m === uni || m === cover || m === vestC;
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

  // ---------- PLA-style load-bearing vest in the same digital camo ----------
  const P = (...a) => { const m = plate(...a); if(isCamo(m.material)) cuv(m.geometry); return m; };
  const FA = [0.116, 0.176], FO = [0.156, 0.192];
  const BA = [0.116, 0.176], BO = [0.150, 0.190];
  P(crescent(FA[0], FA[1], FO[0], FO[1], -52, 52, 14), -0.125, 0.15, coy, CH, 0.008);
  P(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -36, 36, 10), 0.145, 0.2, coy, CH, 0.008);
  P(crescent(BA[0], BA[1], BO[0], BO[1], 128, 232, 14), -0.125, 0.17, coy, CH, 0.008);
  P(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.212, coy, CH, 0.008);
  // binding tape round the panel edges
  P(crescent(FO[0]-0.002, FO[1], FO[0]+0.002, FO[1]+0.003, -52, 52, 14), -0.128, -0.118, web, CH, 0.002);
  P(crescent(BO[0]-0.002, BO[1], BO[0]+0.002, BO[1]+0.003, 128, 232, 14), -0.128, -0.118, web, CH, 0.002);
  for(const s of [-1,1]){ // side panels with elastic straps
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    P(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.125, 0.05, coy, CH, 0.005);
    for(const y of [-0.09, -0.03]) P(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.018, coyD, CH, 0.002);
    for(const tc of [66, 90, 114]){ const tt = s*tc; P(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), 0.0, 0.036, team, CH, 0.002); }
    // broad padded shoulder straps with quick-release buckles
    const st = A(new THREE.TorusGeometry(0.128, 0.013, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.8);
    A(ell(0.074, 0.018, 0.038, 14, 8), coy, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.026, 0.034, 0.052, 0.004), blk, 0.133, 0.2, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.022, 0.03, 0.05, 0.004), coyD, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front: row of four single magazine pouches (QBZ-191 mags) with flaps and buckles
  for(const zc of [-0.096, -0.032, 0.032, 0.096]){
    const th = Math.asin(zc/FO[1])/D;
    onEll(A(rbox(0.044, 0.1, 0.056, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.066, 0.02);
    onEll(A(rbox(0.05, 0.03, 0.06, 0.006), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.012, 0.023);
    onEll(A(rbox(0.008, 0.024, 0.016, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], th, -0.03, 0.05);
    onEll(A(rbox(0.004, 0.004, 0.05, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.095, 0.043);
  }
  // chest: map/document pocket with zip and a blank name tape
  onEll(A(rbox(0.03, 0.08, 0.17, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], 0, 0.075, 0.014);
  onEll(A(rbox(0.004, 0.006, 0.15, 0.002), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.11, 0.031);
  onEll(A(rbox(0.006, 0.016, 0.008, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], 0, 0.104, 0.032).position.z += 0.06;
  onEll(A(rbox(0.004, 0.026, 0.09, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.062, 0.031);
  // grenade pouches (right), canteen pouch (left), first-aid pouch (back right)
  for(const th of [52, 66]){ onEll(A(rbox(0.05, 0.075, 0.048, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.075, 0.024);
    onEll(A(rbox(0.054, 0.024, 0.052, 0.006), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.032, 0.026); }
  onEll(A(rbox(0.07, 0.12, 0.085, 0.02), coy, 0, 0, 0, CH), 0.128, 0.19, -62, -0.06, 0.032);
  onEll(A(rbox(0.074, 0.03, 0.09, 0.008), coy, 0, 0, 0, CH), 0.128, 0.19, -62, 0.0, 0.034);
  onEll(add(C(0.012, 0.03, 10), blk, 0, 0, 0, CH), 0.128, 0.19, -62, 0.024, 0.032);           // canteen cap
  onEll(A(rbox(0.06, 0.11, 0.1, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 140, -0.055, 0.03);
  onEll(A(rbox(0.012, 0.028, 0.036, 0.004), mats.red, 0, 0, 0, CH), 0.128, 0.19, 140, 0.0, 0.03);
  // radio pouch + handset radio on the back left, PTT lead to the left strap
  const radio = onEll(A(rbox(0.055, 0.12, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -142, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  add(C(0.009, 0.018, 10), blk, 0.004, 0.106, 0.016, rg); add(C(0.007, 0.016, 10), blk, 0.004, 0.106, -0.012, rg);
  rod(rg, V(0.004, 0.112, 0.016), V(-0.02, 0.42, 0.03), 0.0028, blk, 6, 0.0018);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.02, 0.42, 0.03, rg);
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.29, -0.115), V(0.1, 0.25, -0.11), V(0.14, 0.17, -0.1)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // back: small assault pack with straps, zips and a rolled mat on top
  onEll(A(rbox(0.09, 0.26, 0.24, 0.03), coy, 0, 0, 0, CH), BO[0], BO[1], 180, 0.0, 0.04);
  onEll(A(rbox(0.04, 0.14, 0.18, 0.015), coy, 0, 0, 0, CH), BO[0], BO[1], 180, -0.04, 0.1);
  onEll(A(rbox(0.006, 0.006, 0.16, 0.002), coyD, 0, 0, 0, CH), BO[0], BO[1], 180, 0.03, 0.121);
  for(const z of [-0.06, 0.06]) onEll(A(rbox(0.006, 0.24, 0.018, 0.003), coyD, 0, 0, 0, CH), BO[0], BO[1], 180, 0.0, 0.086).position.z += z;
  for(const z of [-0.06, 0.06]) onEll(A(rbox(0.01, 0.022, 0.024, 0.004), blk, 0, 0, 0, CH), BO[0], BO[1], 180, -0.07, 0.124).position.z += z;
  const mat = add(C(0.034, 0.2, 12), M(0x3a4030, sm()), 0, 0, 0, CH); onEll(mat, BO[0], BO[1], 180, 0.15, 0.06); mat.rotation.set(Math.PI/2, 0, 0);
  for(const z of [-0.06, 0.06]){ const b = add(C(0.036, 0.014, 12), blk, 0, 0, 0, CH); onEll(b, BO[0], BO[1], 180, 0.15, 0.06); b.rotation.set(Math.PI/2, 0, 0); b.position.z += z; }
  A(rbox(0.012, 0.07, 0.03, 0.006), blk, 0.135, 0.18, 0.118, CH).rotation.z = -0.55;       // torch on the right strap
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.096, 0.11, 0.08, 24, 16), skin, 0.008, 0.088, 0, HD);                    // cranium
  A(ell(0.07, 0.07, 0.068, 20, 14), skin, 0.022, 0.036, 0, HD);                     // broad lower face
  A(ell(0.024, 0.019, 0.032, 12, 8), skin, 0.07, -0.004, 0, HD);                   // chin
  for(const s of [-1,1]){
    A(ell(0.024, 0.018, 0.026, 12, 8), skin, 0.06, 0.056, 0.044*s, HD);             // high cheekbones
    A(ell(0.016, 0.029, 0.009, 10, 8), skin, -0.006, 0.072, 0.081*s, HD);          // ears
    A(ell(0.008, 0.017, 0.004, 8, 6), skinD, -0.003, 0.072, 0.088*s, HD);
    A(rbox(0.008, 0.005, 0.03, 0.002), brow, 0.098, 0.1, 0.031*s, HD).rotation.x = -0.1*s;   // eyebrows
    A(rbox(0.004, 0.005, 0.019, 0.002), brow, 0.1, 0.084, 0.031*s, HD);              // narrow eyes
    A(ell(0.008, 0.005, 0.012, 8, 6), skin, 0.095, 0.09, 0.031*s, HD);              // upper lids
  }
  A(ell(0.024, 0.014, 0.064, 14, 8), skin, 0.084, 0.098, 0, HD);                   // brow ridge
  A(ell(0.016, 0.022, 0.012, 10, 8), skin, 0.098, 0.06, 0, HD).rotation.z = -0.25;  // low nose bridge
  A(ell(0.012, 0.011, 0.017, 10, 8), skin, 0.101, 0.046, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.098, 0.112, 0.082), brow, 0.008, 0.088, 0, HD); // short black hair
  A(rbox(0.007, 0.006, 0.032, 0.003), skinD, 0.09, 0.018, 0, HD);                   // mouth
  // ---------- helmet: PLA QGF-03 style composite helmet with a digital camo cover ----------
  const hc = V(0.006, 0.106, 0), ha = 0.136, hb = 0.13, hcz = 0.122;
  const thMax = ph => 1.74 - 0.12*Math.cos(ph) - 0.02*Math.pow(Math.sin(ph), 2);   // deeper sides, PASGT-like profile
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x3c4530), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.03)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.01)); }
  add(tube(rimPts, 0.006, 72, 6, true), M(0x2c3324, sm()), 0, 0, 0, HD);           // flared edge trim
  const band = (p0, p1, k, mat, r, th=1.22) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, th, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // cover drawstring toggles at the back, blank front patch, side bolts
  for(const s of [-1,1]){ const p = hpt(Math.PI + s*0.35, thMax(Math.PI) - 0.04, 1.03); add(C(0.005, 0.012, 8), blk, p.x, p.y, p.z, HD); }
  const vp = hpt(0, 0.62, 1.02), vg = A(rbox(0.006, 0.034, 0.05, 0.003), tanM, vp.x, vp.y, vp.z, HD); vg.quaternion.setFromUnitVectors(V(1,0,0), vp.clone().sub(hc).normalize());
  for(const s of [-1,1]){ const p = hpt(s*90*D, thMax(s*90*D) - 0.32, 1.02); const b = add(C(0.006, 0.006, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  // chinstrap (Y-harness) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.074*s), ch = V(0.062, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), web, 0.073, -0.03, 0, HD);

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
  // QJZ-89 12.7 mm HMG on its tripod ('mg' joint: x along the bore, origin at the receiver backplate)
  // =====================================================================
  const G = J.mg, gy = -G.position.y;                      // ground level in gun coordinates
  const X90 = m => { m.rotation.z = Math.PI/2; return m; }, Z90 = m => { m.rotation.x = Math.PI/2; return m; };
  // receiver
  A(rbox(0.36, 0.1, 0.074, 0.006), gun, 0.18, -0.005, 0, G);
  A(rbox(0.32, 0.016, 0.078, 0.004), gunD, 0.18, -0.048, 0, G);
  for(const s of [-1,1]){
    for(const x of [0.04, 0.27, 0.33]) A(rbox(0.012, 0.064, 0.004, 0.0015), gunD, x, -0.006, 0.038*s, G);   // side ribs
    for(const x of [0.03, 0.31]) X90(add(C(0.005, 0.004, 8), metal, x, 0.024, 0.039*s, G)).rotation.set(Math.PI/2, 0, 0); // pins
  }
  // feed cover (hinged at the front), latch, rear-sight leaf on top
  A(rbox(0.2, 0.026, 0.078, 0.005), gun, 0.13, 0.057, 0, G);
  A(rbox(0.17, 0.006, 0.05, 0.002), gunD, 0.13, 0.072, 0, G);
  Z90(add(C(0.008, 0.088, 10), metal, 0.233, 0.05, 0, G));
  A(rbox(0.022, 0.018, 0.034, 0.003), gunD, 0.024, 0.058, 0, G);
  // feed tray mouth (left) and empty-link chute (right)
  A(rbox(0.11, 0.044, 0.022, 0.004), gunD, 0.13, 0.026, -0.046, G);
  A(rbox(0.06, 0.03, 0.02, 0.004), gunD, 0.14, -0.03, 0.046, G);
  // charging handle on the right
  A(rbox(0.14, 0.008, 0.004, 0.0015), blk, 0.2, 0.0, 0.0385, G);
  A(rbox(0.016, 0.016, 0.024, 0.004), gunD, 0.26, 0.0, 0.05, G);
  Z90(add(C(0.01, 0.03, 10), blk, 0.26, 0.0, 0.07, G));
  // backplate, buffer cap, spade grips with butterfly trigger
  A(rbox(0.026, 0.12, 0.09, 0.006), gun, -0.012, -0.01, 0, G);
  X90(add(C(0.024, 0.016, 12), gunD, -0.03, 0.01, 0, G));
  const gu = V(...GRIP.up).normalize();
  for(const s of [-1,1]){
    const c = V(GRIP.x, GRIP.y, GRIP.z*s), top = c.clone().addScaledVector(gu, 0.066), bot = c.clone().addScaledVector(gu, -0.066);
    rod(G, bot, top, 0.0155, rub, 12);                                                  // rubber grip
    for(let i=0;i<5;i++){ const rr = A(new THREE.TorusGeometry(0.0158, 0.0022, 4, 12), gunD, 0, 0, 0, G);
      rr.position.copy(c.clone().addScaledVector(gu, -0.044 + i*0.022)); rr.quaternion.setFromUnitVectors(V(0,0,1), gu); }
    const tc = add(C(0.019, 0.012, 12), gunD, top.x, top.y, top.z, G); tc.quaternion.setFromUnitVectors(V(0,1,0), gu);
    const bc = add(C(0.019, 0.012, 12), gunD, bot.x, bot.y, bot.z, G); bc.quaternion.setFromUnitVectors(V(0,1,0), gu);
    strap(G, V(-0.02, 0.03, 0.035*s), top.clone().addScaledVector(gu, 0.01), 0.02, 0.012, gun, V(0, 1, 0), 0.01);   // grip frame arms
    strap(G, V(0.004, -0.06, 0.036*s), V(0.004, bot.y - 0.008, 0.044*s), 0.016, 0.012, gun, V(1, 0, 0), 0.008);        // drop arm, clear of the fingers
    strap(G, V(0.004, bot.y - 0.008, 0.044*s), bot.clone().addScaledVector(gu, -0.008), 0.018, 0.012, gun, V(0, 1, 0), 0.012);
  }
  { const bt = A(rbox(0.012, 0.03, 0.1, 0.004), gunD, GRIP.x + 0.012, GRIP.y + 0.07, 0, G); bt.rotation.z = 0.3; }  // butterfly trigger
  A(rbox(0.016, 0.03, 0.03, 0.004), blk, GRIP.x + 0.024, GRIP.y + 0.05, 0, G);        // trigger housing
  // barrel extension, barrel, gas system, carrying handle, front sight, muzzle brake
  X90(add(C(0.026, 0.1, 14), gun, 0.41, 0, 0, G));
  X90(add(C(0.0175, 0.6, 12, 0.0155), gun, 0.76, 0, 0, G));
  for(const x of [0.47, 0.5]) X90(add(C(0.021, 0.008, 12), gunD, x, 0, 0, G));
  X90(add(C(0.012, 0.42, 10), gun, 0.57, -0.036, 0, G));                                 // gas cylinder
  A(rbox(0.05, 0.06, 0.04, 0.006), gunD, 0.8, -0.02, 0, G);                              // gas block
  Z90(add(C(0.009, 0.05, 8), metal, 0.8, -0.036, 0, G));                                // regulator
  A(rbox(0.04, 0.02, 0.05, 0.004), gunD, 0.38, -0.036, 0, G);                            // gas piston housing at the receiver
  // carrying handle (also the barrel-change handle)
  A(rbox(0.03, 0.036, 0.034, 0.004), gunD, 0.56, 0.018, 0, G);
  rod(G, V(0.55, 0.03, 0), V(0.55, 0.085, 0.0), 0.007, gunD);
  rod(G, V(0.55, 0.085, 0), V(0.68, 0.085, 0.0), 0.012, rub, 10);
  rod(G, V(0.68, 0.085, 0), V(0.68, 0.03, 0.0), 0.007, gunD);
  A(rbox(0.02, 0.03, 0.03, 0.004), gunD, 0.68, 0.016, 0, G);
  // hooded front sight on the gas block
  A(rbox(0.02, 0.03, 0.03, 0.004), gunD, 0.81, 0.024, 0, G);
  for(const s of [-1,1]) A(rbox(0.016, 0.03, 0.004, 0.0015), gunD, 0.81, 0.05, 0.012*s, G);
  A(rbox(0.004, 0.024, 0.004, 0.001), metal, 0.81, 0.046, 0, G);
  // muzzle brake: big perforated cylinder
  X90(add(C(0.033, 0.13, 16), gun, 1.125, 0, 0, G));
  X90(add(C(0.035, 0.012, 16), gunD, 1.066, 0, 0, G));
  X90(add(C(0.034, 0.008, 16), gunD, 1.187, 0, 0, G));
  X90(add(C(0.009, 0.004, 8), blk, 1.192, 0, 0, G));
  for(const x of [1.09, 1.12, 1.15]) for(const a of [-60, 0, 60, 120, 180, 240]){
    const h = add(C(0.007, 0.006, 8), blk, x, 0.031*Math.cos(a*D), 0.031*Math.sin(a*D), G); h.quaternion.setFromUnitVectors(V(0,1,0), V(0, Math.cos(a*D), Math.sin(a*D))); }
  // telescopic sight on a side bracket (right side), rings, turrets, eyecup
  A(rbox(0.11, 0.07, 0.008, 0.003), gunD, 0.06, 0.03, 0.042, G);
  for(const x of [0.02, 0.1]){ A(rbox(0.02, 0.07, 0.012, 0.003), gunD, x, 0.085, 0.042, G);
    A(rbox(0.02, 0.012, 0.03, 0.003), gunD, x, 0.116, SC.z, G);
    A(new THREE.TorusGeometry(0.019, 0.004, 6, 16), gunD, x, SC.y, SC.z, G).rotation.y = Math.PI/2; }
  X90(add(C(0.017, 0.2, 14), gun, 0.06, SC.y, SC.z, G));
  add(lathe([[0,0],[0.024,0],[0.024,0.04],[0.017,0.055],[0.0004,0.055]], 16), gun, 0.215, SC.y, SC.z, G).rotation.z = Math.PI/2;
  add(lathe([[0,0],[0.02,0],[0.02,0.03],[0.017,0.04],[0.0004,0.04]], 16), gun, SC.ocx + 0.018, SC.y, SC.z, G).rotation.z = -Math.PI/2;
  X90(add(C(0.019, 0.02, 14), rub, SC.ocx + 0.01, SC.y, SC.z, G));                        // rubber eyecup
  X90(add(C(0.0205, 0.002, 14), glassM, 0.2155, SC.y, SC.z, G));
  add(C(0.009, 0.02, 10), gunD, 0.06, SC.y + 0.024, SC.z, G);
  Z90(add(C(0.009, 0.02, 10), gunD, 0.06, SC.y, SC.z + 0.024, G));
  A(rbox(0.03, 0.012, 0.03, 0.003), gunD, 0.06, SC.y + 0.012, SC.z, G);
  // cradle, trunnion, pintle
  A(rbox(0.17, 0.036, 0.064, 0.006), gunD, 0.29, -0.072, 0, G);
  for(const s of [-1,1]) Z90(add(C(0.012, 0.012, 10), metal, 0.3, -0.07, 0.036*s, G));
  add(C(0.018, 0.12, 12), gun, 0.3, -0.15, 0, G);
  add(C(0.026, 0.02, 14), gunD, 0.3, -0.1, 0, G);                                         // traverse lock collar
  Z90(add(C(0.006, 0.05, 8), metal, 0.3, -0.1, 0.03, G));                                 // lock handle
  // tripod head and three telescopic legs (two forward, one back between the gunner's legs)
  const th0 = V(0.3, -0.225, 0);
  add(C(0.042, 0.05, 16), gun, th0.x, th0.y, th0.z, G);
  add(C(0.046, 0.008, 16), gunD, th0.x, th0.y + 0.024, th0.z, G);
  const feet = [V(0.86, gy, -0.42), V(0.86, gy, 0.42), V(-0.32, gy, 0)];
  const legTops = [];
  feet.forEach((f, i) => {
    const dir = f.clone().sub(th0); dir.y = 0; dir.normalize();
    const a = th0.clone().addScaledVector(dir, 0.04).add(V(0, -0.01, 0));
    A(rbox(0.04, 0.03, 0.03, 0.004), gunD, a.x, a.y, a.z, G).rotation.y = Math.atan2(-dir.z, dir.x);   // hinge knuckle
    const tip = f.clone().add(V(0, 0.022, 0)), mid = a.clone().lerp(tip, 0.55);
    rod(G, a, mid, 0.017, gun, 10);
    rod(G, mid, tip, 0.013, gun, 10);
    const cl = add(C(0.021, 0.026, 12), gunD, mid.x, mid.y, mid.z, G); cl.quaternion.setFromUnitVectors(V(0,1,0), tip.clone().sub(a).normalize());
    Z90(add(C(0.005, 0.03, 8), metal, mid.x, mid.y, mid.z + 0.022, G)).quaternion.multiply(new THREE.Quaternion());
    A(rbox(0.07, 0.014, 0.05, 0.004), gunD, f.x, gy + 0.007, f.z, G).rotation.y = Math.atan2(-dir.z, dir.x);   // foot plate
    add(cyl(0.004, 0.014, 0.03, 8), metal, tip.x, gy + 0.03, tip.z, G);                                  // foot hinge
    legTops.push([a, tip]);
  });
  // elevation screw from the rear leg to the back of the cradle, with handwheel
  const [ra, rt] = legTops[2], ep = ra.clone().lerp(rt, 0.22);
  rod(G, ep, V(0.22, -0.085, 0), 0.011, metal, 10);
  A(rbox(0.03, 0.03, 0.04, 0.005), gunD, ep.x, ep.y, ep.z, G);
  const hw = A(new THREE.TorusGeometry(0.03, 0.005, 6, 16), gunD, ep.x + 0.03, ep.y + 0.024, ep.z + 0.03, G); hw.rotation.y = 0;
  rod(G, V(ep.x + 0.03, ep.y + 0.024, ep.z), V(ep.x + 0.03, ep.y + 0.024, ep.z + 0.03), 0.004, metal);
  // ammunition box on the left side bracket, lid open, belt of 12.7 mm rounds feeding in
  rod(G, V(0.09, -0.04, -0.034), V(0.09, -0.04, -0.09), 0.008, gunD);
  rod(G, V(0.2, -0.04, -0.034), V(0.2, -0.04, -0.09), 0.008, gunD);
  A(rbox(0.16, 0.012, 0.012, 0.003), gunD, 0.145, -0.04, -0.088, G);
  const bx = V(0.145, -0.115, -0.14);
  A(rbox(0.25, 0.15, 0.1, 0.008), boxM, bx.x, bx.y, bx.z, G);
  for(const x of [-0.08, 0.08]) A(rbox(0.016, 0.152, 0.102, 0.003), boxD, bx.x + x, bx.y, bx.z, G);   // pressed ribs
  A(rbox(0.06, 0.03, 0.004, 0.0015), M(0xd8d2b8, sm()), bx.x, bx.y + 0.01, bx.z - 0.051, G);     // stencil plate
  A(rbox(0.07, 0.012, 0.016, 0.004), blk, bx.x, bx.y - 0.04, bx.z - 0.054, G);                    // carry handle
  for(const x of [-0.1, 0.1]) A(rbox(0.016, 0.024, 0.01, 0.003), gunD, bx.x + x, bx.y + 0.06, bx.z - 0.054, G); // latches
  const lid = A(rbox(0.25, 0.008, 0.1, 0.004), boxM, bx.x, bx.y + 0.075 + 0.05, bx.z - 0.054, G); lid.rotation.x = -Math.PI/2 + 0.12;  // lid hinged open on the outer edge
  Z90(add(C(0.006, 0.25, 8), boxD, bx.x, bx.y + 0.075, bx.z - 0.05, G)).rotation.set(0, 0, Math.PI/2);
  // belt path (in the y-z plane) from the box mouth up and over into the feed tray
  const bp = new THREE.CatmullRomCurve3([V(0, bx.y + 0.06, bx.z), V(0, -0.005, -0.13), V(0, 0.03, -0.108), V(0, 0.045, -0.078), V(0, 0.03, -0.052)]);
  const nR = 8, L0 = 0.16;
  const bl = bp.getLength();
  for(let i=0;i<nR;i++){
    const t = Math.min(1, (i*0.022 + 0.004)/bl), p = bp.getPointAt(t), tg = bp.getTangentAt(t);
    const rx = 0.07;
    X90(add(C(0.0105, 0.1, 10, 0.0095), brass, rx + 0.05, p.y, p.z, G));
    add(lathe([[0.0004,0],[0.0068,0],[0.0068,0.022],[0.005,0.038],[0.0004,0.05]], 10), copper, rx + 0.1, p.y, p.z, G).rotation.z = -Math.PI/2;
    for(const lx of [0.035, 0.085]){ const lk = add(C(0.0122, 0.012, 10), gunD, rx + lx, p.y, p.z, G); lk.rotation.z = Math.PI/2; }
    if(i < nR-1){ const q = bp.getPointAt(Math.min(1, ((i+1)*0.022 + 0.004)/bl)); rod(G, V(rx + 0.06, p.y, p.z), V(rx + 0.06, q.y, q.z), 0.004, gunD, 6); }
  }
  // spare rounds visible in the open box
  for(let i=0;i<3;i++) X90(add(C(0.0105, 0.1, 10, 0.0095), brass, 0.12, bx.y + 0.062, bx.z - 0.03 + i*0.022, G));
  // pistol holster on the right thigh
  { const T = J.r_thigh;
    onLimb(A(rbox(0.034, 0.16, 0.07, 0.01), coy, 0, 0, 0, T), 1, 8, -0.15, 0.095);
    onLimb(A(rbox(0.04, 0.045, 0.076, 0.008), coy, 0, 0, 0, T), 1, 8, -0.06, 0.098);
    onLimb(A(rbox(0.008, 0.03, 0.016, 0.003), blk, 0, 0, 0, T), 1, 8, -0.07, 0.12);
    for(const y of [-0.12, -0.2]) A(new THREE.CylinderGeometry(0.093, 0.091, 0.022, 16).scale(1, 1, 0.95), coyD, 0, y, 0, T); }
  // folding shovel strapped to the pack
  { const sp0 = V(-BO[0] - 0.1, 0.02, 0.0);
    const sh = A(rbox(0.012, 0.15, 0.13, 0.01), M(0x3d4430, sm()), sp0.x - 0.012, -0.06, 0, CH);
    rod(CH, V(sp0.x - 0.012, 0.015, 0), V(sp0.x - 0.012, 0.2, 0), 0.012, M(0x5a4630, sm()), 8);
    A(rbox(0.018, 0.04, 0.05, 0.006), blk, sp0.x - 0.012, 0.21, 0, CH);
    A(rbox(0.014, 0.02, 0.15, 0.004), coyD, sp0.x - 0.004, -0.06, 0, CH); }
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

  // Re-express the body meshes in world-aligned holders under their own joints. Nothing moves; it only makes the
  // axis-aligned bounds tight, so the viewer sets the boots, seat and knees on the ground instead of above it.
  {
    root.updateMatrixWorld(true);
    for(const n of J._order){
      if(!bulkOf(n)) continue;
      const q = new THREE.Quaternion(); J[n].getWorldQuaternion(q);
      const h = new THREE.Group(); h.quaternion.copy(q).invert(); J[n].add(h);
      const rm = new THREE.Matrix4().makeRotationFromQuaternion(q);
      for(const m of J[n].children.filter(o => o.isMesh)){ m.geometry.applyMatrix4(rm); m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); h.add(m); }
    }
    root.updateMatrixWorld(true);
  }
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
