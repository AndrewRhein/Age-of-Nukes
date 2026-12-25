// PLA mortar crewman: kneeling beside an emplaced PP-87 82 mm mortar with a bomb in both hands, its tail in the
// muzzle. Skeleton, pose and grip are those of the Finnish mortar crewman. The bomb hangs from the 'bomb' joint.
// Axes: +X front (he faces the tube), +Y up, +Z his right (the mortar fires that way).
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
// emplaced mortar (root coordinates): ball socket on the baseplate, elevation, tube length
const MX = 0.66, MY = 0.075, MZ = -0.50, MEL = 55*D, MLEN = 1.15;
const GRIP = 0.215;                                          // where the hands hold the bomb, measured up from its tail
const TAILIN = 0.07;                                         // tail fins already inside the muzzle
const KNEEY = 0.098;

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
  // body attitude: KNEELING on the right knee, turned a little to his right and leaning in over the tube
  J.hips.rotation.set(0, -8*D, -6*D, 'YXZ');
  J.spine.rotation.set(0, -5*D, -6*D);
  J.chest.rotation.set(0, -8*D, -4*D);
  J.neck.rotation.set(0, -8*D, 2*D);
  J.head.rotation.set(0, -16*D, -4*D);
  J.l_clavicle.rotation.set(0, -14*D, 4*D);
  J.r_clavicle.rotation.set(0, 12*D, 4*D);
  // right shin on the ground behind him, toes tucked under; hips drop until the knee pad rests on the ground
  { const kp = V(0,0,0);
    for(let y = 0.66; y > 0.45; y -= 0.002){ J.hips.position.y = y; root.updateMatrixWorld(true);
      ik2(J.r_thigh, J.r_shin, V(-0.35, 0.192, 0.17), V(1, 0, 0.12), LTH, LSH, -1);
      J.r_shin.getWorldPosition(kp); if(kp.y <= KNEEY) break; } }
  setWQ(J.r_foot, qEuler(0, -6*D, -65*D, 'YXZ')); J.r_toes.rotation.z = 65*D;
  // left foot flat on the ground in front, knee up and turned out clear of the tube
  ik2(J.l_thigh, J.l_shin, V(0.22, 0.095, -0.20), V(1, 0, -0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 14*D, 0));
  root.updateMatrixWorld(true);
  // fingers wrapped round the 81 mm body of the bomb, thumbs lying along it
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index:[34, 46], middle:[36, 50], ring:[36, 50], pinky:[34, 46]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*30*D, 0, 48*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*28*D, 0, 0);
  }
  // bomb frame: x along its axis (tail at 0, nose up), y and z across it. The bomb lies on the bore axis.
  const u = V(0, Math.sin(MEL), Math.cos(MEL)), w = V(0, -Math.cos(MEL), Math.sin(MEL));
  const tail = V(MX, MY, MZ).addScaledVector(u, MLEN - TAILIN);
  const BW = new THREE.Matrix4().makeBasis(u, V(-1,0,0), w).setPosition(tail);
  // hand frame in bomb coordinates: thumb side up the axis, palm on the bomb, fingers reaching round the far side
  const handOnBomb = (s, ax) => new THREE.Matrix4().makeTranslation(ax, 0.060, s*0.060);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  const RH = handOnBomb(1, GRIP - 0.045), LH = handOnBomb(-1, GRIP + 0.045);
  BW.clone().multiply(RH).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -1, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const bomb = joint('bomb', 'r_hand', 0, 0, 0);
  RH.clone().invert().decompose(bomb.position, bomb.quaternion, sc);
  root.updateMatrixWorld(true);
  bomb.matrixWorld.clone().multiply(LH).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -1, -0.75), LUA, LFA, 1);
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
  id:'cn-mortar', name:'PLA Mortar Crewman (PP-87)', nation:'China',
  role:'82 mm mortar crewman loading a PP-87',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const LOOK = {skin:0xd3a57f, skinD:0xab7a59, glasses:false, gaiter:true};

  // ######################################################################################
  // ##  PLA SHARED KIT  --  copy this whole block (down to "END OF PLA SHARED KIT") into   ##
  // ##  every PLA soldier. Needs from above: K destructured, J = rig(), LOOK = {...}.      ##
  // ##  Call: plaUniform(); plaVest(); plaHead(); plaHelmet(); plaArms(); plaLegsBoots();  ##
  // ##  then role gear + weapon, then plaBulk(BULK), plaSling(...), plaGround().           ##
  // ######################################################################################

  // ---------- PLA materials: Type 21 "starry sky" digital cloth, vest cloth, webbing, boots, gloves ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // small square blocks, clustered by a tiling noise field, edges broken into single "stars"
  function starry(seed, pal, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, b = 2, m = n/b, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'), waves = k => { const w = []; for(let i=0;i<9;i++) w.push([Math.round((r()-0.5)*2*k), Math.round((r()-0.5)*2*k), r()*6.28]); return (x, y) => { let v = 0; for(const [a, c, p] of w) v += Math.sin(6.2832*(a*x + c*y)/m + p); return v/3; }; };
    const f1 = waves(5), f2 = waves(6), f3 = waves(9), f4 = waves(8);
    for(let y=0;y<m;y++) for(let x=0;x<m;x++){ const j = () => (r()-0.5)*0.95; let c = pal[0];
      if(f1(x,y) + j() > 0.18) c = pal[1];
      if(f2(x,y) + j() > 0.72) c = pal[2];
      if(f3(x,y) + j() > 0.86) c = pal[3];
      if(f4(x,y) + j() > 1.18) c = pal[4];
      g.fillStyle = c; g.fillRect(x*b, y*b, b, b); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const mt = M(0xffffff, {map:t, vertexColors:true, flatShading:false, roughness:0.95, metalness:0}); mt.userData.ao = true; mt.userData.preview = [preview]; return mt;
  }
  //                       sage base   leaf green  tan        dark grey  pale fleck
  const uni   = starry(5,  ['#9a9e78', '#6c7d52', '#b0a27c', '#4e5446', '#c6c3a0'], '#838a66');
  const cover = starry(9,  ['#959a74', '#68794f', '#ab9d78', '#4b5244', '#c2bf9c'], '#7f8662');
  const coy   = starry(14, ['#7f8462', '#5b6a46', '#918662', '#3a4034', '#a5a382'], '#6b7152');     // vest and pouch cloth, a shade darker
  const coyD = paint(0x74785a, sm({roughness:0.95})), web = paint(0x8c8a68, sm({roughness:0.95})), od = paint(0x5f6549, sm({roughness:0.95}));
  const tanM = paint(0xa39a78, sm()), fde = paint(0x6a6b5c, sm());
  const skin = paint(LOOK.skin || 0xcf9f78, sm({roughness:0.78})), skinD = paint(LOOK.skinD || 0xa67655, sm()), brow = M(0x1b1613, sm()), lip = paint(0xb0705a, sm());
  skin.color.copy(K.raw(LOOK.skin || 0xd9ae88)); skinD.color.copy(K.raw(LOOK.skinD || 0xb07f5e)); lip.color.copy(K.raw(0xb57a66));   // true skin tone: the viewer's paint grading turns it too dark
  const eyeW = M(0xe4ddd0, sm({roughness:0.4})), eyeB = M(0x1d1612, sm({roughness:0.3}));
  const glove = paint(0x4a4c44, sm()), gloveD = paint(0x33352f, sm());
  const bootM = paint(0x79603f, sm()), bootD = paint(0x5e4831, sm()), sole = M(0x2f2a25, sm()), lace = M(0x5e4e3a, sm());
  const blk = M(0x2a2b2c, sm({roughness:0.6})), gun = M(0x383b3d, sm({roughness:0.5})), gunD = M(0x242628, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x5a5d5f, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15})), lensM = M(0x2b3439, {roughness:0.15, side:THREE.DoubleSide, flatShading:false});
  const team = mats.team;
  const isCamo = m => m === uni || m === cover || m === coy;

  // ---------- geometry helpers ----------
  // block-project the cloth pattern triangle by triangle, so the squares never smear on curved cloth
  function cuv(g, sc=2.8){
    if(!g.attributes.normal) g.computeVertexNormals(); if(g.index) g = g.toNonIndexed();
    const p = g.attributes.position, uv = new Float32Array(p.count*2), a = V(0,0,0), b = V(0,0,0), c = V(0,0,0);
    for(let i=0;i<p.count;i+=3){ a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i+1).sub(a); c.fromBufferAttribute(p, i+2).sub(a); b.cross(c);
      const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z);
      for(let k=i;k<i+3;k++){ const x = p.getX(k), y = p.getY(k), z = p.getZ(k), top = ay >= ax && ay >= az;
        uv[k*2] = (top || ax < az ? x : z)*sc + 0.37; uv[k*2+1] = (top ? z : y)*sc + 0.11; } }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const A = (geo, mat, x, y, z, parent) => { if(isCamo(mat)) geo = cuv(geo); return add(geo, mat, x, y, z, parent); };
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
  // soft cloth fold: a low ridge wrapped part of the way round a limb. ang as in onLimb, tilt lifts one end
  function fold(parent, s, ang, y, r, sweep, tilt, mat=uni, t=0.0055){ const pts = [];
    for(let i=0;i<=8;i++){ const u = i/4 - 1, a = (ang + u*sweep)*D, k = r - 0.004*u*u; pts.push(V(Math.sin(a)*k, y + tilt*u, s*Math.cos(a)*k*0.95)); }
    return A(tube(pts, t, 14, 5), mat, 0, 0, 0, parent); }

  // =====================================================================
  // PLA UNIFORM: trunk (trousers seat, blouse, stand collar)
  // =====================================================================
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;
  function plaUniform(){
    A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
    A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
    A(lathe([[0.168,-0.078],[0.184,-0.07],[0.186,-0.05],[0.178,0.0],[0.168,0.05],[0.162,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // blouse skirt
    A(lathe([[0.18,-0.082],[0.19,-0.078],[0.19,-0.064],[0.186,-0.06]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // hem
    // front placket + buttons, side vents
    A(rbox(0.008, 0.13, 0.03, 0.003), uni, 0.128, -0.01, 0.006, H).rotation.y = 0;
    for(const y of [-0.05, 0.01]) add(C(0.006, 0.004, 10), blk, 0.133, y, 0.006, H).rotation.z = Math.PI/2;
    for(const s of [-1,1]) A(rbox(0.05, 0.004, 0.004, 0.0015), uni, -0.005, -0.06, 0.182*s, H);

    A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
    A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
    add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
    A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
    // collar (stand-up, open at front) + collar points
    A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
    for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }
    // blouse creases at the waist and lower back
    for(const [th, y, w, tl] of [[40, 0.03, 24, 0.012], [-46, 0.022, 22, -0.012], [128, 0.036, 26, -0.01], [-122, 0.02, 26, 0.012], [176, 0.05, 20, 0.006]]){ const pts = [];
      for(let i=0;i<=8;i++){ const u = i/4 - 1, [x, z] = ellPt(0.119, 0.171, th + u*w); pts.push(V(x - 0.004, y + tl*u, z)); } A(tube(pts, 0.0055, 14, 5), uni, 0, 0, 0, H); }
    // trouser belt just showing, small radio cable clip
    A(lathe([[0.166,0.062],[0.176,0.066],[0.176,0.094],[0.166,0.098]], 24).scale(0.7, 1, 1), od, -0.004, -0.004, 0, H);
    A(rbox(0.01, 0.036, 0.05, 0.003), blk, 0.122, 0.076, 0, H);
  }

  // =====================================================================
  // PLA VEST: slim plate carrier, cummerbund, webbing rows, shoulder straps
  // =====================================================================
  const FA = [0.116, 0.176], FO = [0.148, 0.189], BA = [0.116, 0.176], BO = [0.144, 0.187], SD0 = [0.126, 0.188];   // inner/outer ellipses: front, back, side
  function plaVest(){
    plate(crescent(FA[0], FA[1], FO[0], FO[1], -48, 48, 14), -0.118, 0.145, coy, CH, 0.008);
    plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -31, 31, 10), 0.14, 0.198, coy, CH, 0.008);
    plate(crescent(BA[0], BA[1], BO[0], BO[1], 132, 228, 14), -0.118, 0.16, coy, CH, 0.008);
    plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 148, 212, 10), 0.155, 0.21, coy, CH, 0.008);
    plate(crescent(FO[0]-0.003, FO[1], FO[0]+0.003, FO[1]+0.003, -46, 46, 12), 0.137, 0.144, coyD, CH, 0.001);   // binding on the front bag
    for(const s of [-1,1]){
      const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
      plate(crescent(0.112, 0.172, SD0[0], SD0[1], t0, t1, 14), -0.115, 0.035, coyD, CH, 0.005);                 // cummerbund
      for(const y of [-0.098, -0.056, -0.014]) plate(crescent(0.124, 0.186, 0.129, 0.191, t0+4, t1-4, 14), y, y+0.02, web, CH, 0.002);
      const st = A(new THREE.TorusGeometry(0.128, 0.0095, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.03, 1, 2.3);
      A(ell(0.066, 0.013, 0.03, 14, 8), coyD, -0.008, 0.281, 0.1*s, CH);                                          // strap pad
      A(rbox(0.018, 0.026, 0.036, 0.004), blk, 0.132, 0.202, 0.1*s, CH).rotation.z = -0.6;                        // quick-release buckles
      A(rbox(0.016, 0.026, 0.04, 0.004), web, -0.128, 0.206, 0.1*s, CH).rotation.z = 0.6;
      onEll(A(rbox(0.01, 0.06, 0.02, 0.003), blk, 0, 0, 0, CH), SD0[0], SD0[1], s*50, -0.04, 0.006);              // side release
    }
    for(const y of [0.03, 0.064, 0.098]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.0025, FO[1]+0.003, -42, 42, 12), y, y+0.018, web, CH, 0.002);
    for(const y of [-0.10, -0.066]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.0025, BO[1]+0.003, 138, 222, 12), y, y+0.02, web, CH, 0.002);
    const dh = A(new THREE.TorusGeometry(0.03, 0.005, 6, 14, Math.PI), web, -0.145, 0.2, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.1, 1.3);
    onEll(A(rbox(0.004, 0.026, 0.09, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.168, 0.0);                      // blank tape field
  }
  // closed pouch on an ellipse of the chest or hips: body, flap, pull tab, stitch line. e = [ax, az]
  function plaPouch(P, e, th, y, h, w, d, mat=coy){
    onEll(A(rbox(d, h, w, 0.009), mat, 0, 0, 0, P), e[0], e[1], th, y, d*0.42);
    onEll(A(rbox(d+0.006, h*0.32, w+0.005, 0.006), coyD, 0, 0, 0, P), e[0], e[1], th, y + h*0.38, d*0.42 + 0.002);
    onEll(A(rbox(0.005, h*0.3, 0.016, 0.0015), web, 0, 0, 0, P), e[0], e[1], th, y + h*0.2, d*0.92 + 0.003);
    onEll(A(rbox(0.006, 0.012, 0.018, 0.002), blk, 0, 0, 0, P), e[0], e[1], th, y + h*0.08, d*0.92 + 0.003);
  }
  // open-top rifle magazine pouch with the magazine showing
  function plaMagPouch(th, y, magM){
    onEll(A(rbox(0.032, 0.098, 0.064, 0.007), coy, 0, 0, 0, CH), FO[0], FO[1], th, y, 0.014);
    onEll(A(rbox(0.021, 0.05, 0.054, 0.004), magM, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.064, 0.014);
    onEll(A(rbox(0.024, 0.009, 0.057, 0.003), gunD, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.09, 0.014);
    onEll(A(rbox(0.004, 0.088, 0.012, 0.0015), web, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.024, 0.031);
    onEll(A(rbox(0.008, 0.014, 0.018, 0.003), blk, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.07, 0.027);
  }
  // small squad radio with short aerial, cable to a push-to-talk on the left strap
  function plaRadio(th=-136){
    const rd = onEll(A(rbox(0.046, 0.1, 0.062, 0.009), coy, 0, 0, 0, CH), SD0[0], SD0[1], th, -0.045, 0.022);
    const rg = new THREE.Group(); CH.add(rg); rg.position.copy(rd.position); rg.rotation.copy(rd.rotation);
    A(rbox(0.036, 0.06, 0.05, 0.006), gunD, 0, 0.066, 0, rg); add(C(0.008, 0.016, 10), blk, 0, 0.102, 0.013, rg);
    add(C(0.0065, 0.022, 8), blk, 0, 0.105, -0.012, rg); rod(rg, V(0, 0.112, -0.012), V(-0.012, 0.29, -0.012), 0.003, blk, 6, 0.002);
    A(tube([V(-0.115, 0.075, -0.14), V(-0.11, 0.2, -0.115), V(-0.02, 0.291, -0.112), V(0.1, 0.25, -0.108), V(0.136, 0.17, -0.1)], 0.0035, 24, 5), blk, 0, 0, 0, CH);
    A(rbox(0.015, 0.034, 0.026, 0.005), blk, 0.139, 0.162, -0.1, CH).rotation.z = -0.5;
  }

  // =====================================================================
  // PLA HEAD: neck, face. LOOK.glasses / LOOK.gaiter / LOOK.paint switch details
  // =====================================================================
  function plaHead(){
    A(lathe([[0,-0.04],[0.062,-0.035],[0.058,0.02],[0.056,0.07],[0.056,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
    if(LOOK.gaiter) A(lathe([[0.062,0.0],[0.071,0.008],[0.074,0.03],[0.067,0.044],[0.072,0.056],[0.066,0.074],[0.055,0.078]], 20), od, 0.001, 0, 0, NK);
    A(ell(0.097, 0.112, 0.077, 24, 16), skin, 0.008, 0.088, 0, HD);                    // cranium
    A(ell(0.071, 0.074, 0.063, 20, 14), skin, 0.023, 0.036, 0, HD);                    // jaw
    A(ell(0.024, 0.019, 0.028, 14, 10), skin, 0.072, -0.004, 0, HD);                   // chin
    A(ell(0.026, 0.014, 0.062, 14, 8), skin, 0.084, 0.1, 0, HD);                       // brow ridge
    A(ell(0.014, 0.025, 0.0105, 10, 8), skin, 0.098, 0.062, 0, HD).rotation.z = -0.26; // nose
    A(ell(0.011, 0.0095, 0.0145, 10, 8), skin, 0.107, 0.045, 0, HD);
    A(ell(0.0065, 0.0042, 0.018, 10, 6), lip, 0.0925, 0.0215, 0, HD); A(ell(0.0075, 0.0048, 0.0155, 10, 6), lip, 0.0915, 0.0145, 0, HD);
    A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.099, 0.114, 0.079), brow, 0.008, 0.088, 0, HD);   // cropped black hair
    for(const s of [-1,1]){
      A(ell(0.03, 0.021, 0.03, 14, 10), skin, 0.05, 0.057, 0.036*s, HD);               // cheekbones
      A(ell(0.016, 0.029, 0.0085, 10, 8), skin, -0.006, 0.072, 0.078*s, HD);           // ears
      A(ell(0.0085, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.085*s, HD);
      A(ell(0.007, 0.0062, 0.0135, 10, 8), eyeW, 0.0945, 0.079, 0.031*s, HD); A(ell(0.0035, 0.0055, 0.0055, 10, 8), eyeB, 0.0995, 0.079, 0.031*s, HD);
      A(ell(0.0085, 0.0045, 0.0165, 10, 6), skin, 0.0958, 0.0862, 0.031*s, HD).rotation.x = 0.1*s;      // upper lid
      A(ell(0.0075, 0.0032, 0.014, 10, 6), skinD, 0.0945, 0.0715, 0.031*s, HD);
      A(rbox(0.007, 0.0055, 0.03, 0.002), brow, 0.1, 0.0995, 0.031*s, HD).rotation.x = -0.1*s;
      if(LOOK.paint) for(const [y, w, m] of [[0.055, 0.012, od], [0.034, 0.009, gloveD]]){ const pts = []; for(let i=0;i<=4;i++){ const u = i/4; pts.push(V(0.0995 - 0.034*u*u - 0.012*u + (y < 0.04 ? -0.012 : -0.01), y - 0.006*u, (0.022 + 0.045*u)*s)); }
        A(tube(pts, w*0.45, 8, 6), m, 0, 0, 0, HD); }
    }
    if(LOOK.glasses){
      for(const t0 of [34, 95]) add(new THREE.CylinderGeometry(0.111, 0.111, 0.032, 12, 1, true, t0*D, 51*D), lensM, 0.0, 0.08, 0, HD);
      add(new THREE.CylinderGeometry(0.1125, 0.1125, 0.005, 20, 1, true, Math.PI/2 - 58*D, 116*D), M(0x222222, {side:THREE.DoubleSide}), 0.0, 0.096, 0, HD);
      A(rbox(0.007, 0.012, 0.014, 0.003), blk, 0.111, 0.09, 0, HD);
      for(const s of [-1,1]) strap(HD, V(0.112*Math.cos(57*D), 0.093, 0.112*Math.sin(57*D)*s), V(-0.012, 0.09, 0.083*s), 0.006, 0.003, blk, V(0, 0, s));
    }
  }

  // =====================================================================
  // PLA HELMET: QGF-style low-cut shell with cloth cover, side rails, TEAM BAND
  // =====================================================================
  const hc = V(0.006, 0.106, 0), ha = 0.133, hb = 0.128, hcz = 0.117;
  const thMax = ph => { const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))); return 1.70 - 0.16*Math.cos(ph) - 0.06*Math.pow(Math.sin(ph), 2) - 0.17*Math.exp(-Math.pow((a-1.62)/0.42, 2)); };   // rim line, lifted over the ears
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  const TB = ph => 1.08 + 0.05*Math.cos(ph);                                             // team band height round the helmet
  function plaHelmet(o={}){
    function shell(k, dth){
      const nP = 40, nT = 14, pos = [], idx = [];
      for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, p = hpt(ph, Math.max(i/nT*(thMax(ph)-dth), 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
      for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    add(shell(1, 0), M(0x5c6049, {side:THREE.DoubleSide, flatShading:false, roughness:0.85}), hc.x, hc.y, hc.z, HD);
    const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
    add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
    const rim = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rim.push(hpt(ph, thMax(ph), 1.003)); }
    add(tube(rim, 0.004, 72, 6, true), M(0x3a3b30, sm()), 0, 0, 0, HD);
    // TEAM BAND: flat cloth band round the helmet, open at the front mount
    const bp = [], n = 26; for(let j=0;j<=n;j++){ const ph = (32 + j*296/n)*D; bp.push(hpt(ph, TB(ph), 1.026)); }
    for(let j=0;j<n;j++) strap(HD, bp[j], bp[j+1], 0.025, 0.005, team, bp[j].clone().add(bp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    // cover seams: centre line and two side darts, small slits with loops
    for(const [p0, w] of [[0, 1], [0.52, 0.85], [-0.52, 0.85]]){ const sm0 = []; for(let i=0;i<=12;i++){ const u = i/12*2 - 1, th = Math.abs(u)*1.45*w; sm0.push(u < 0 ? hpt(p0, th, 1.014) : hpt(Math.PI - p0, th, 1.014)); }
      A(tube(sm0.filter((_, i) => p0 === 0 || i !== 6), 0.002, 24, 4), od, 0, 0, 0, HD); }
    // side rails with bolts
    for(const s of [-1,1]){
      const rp = []; for(let j=0;j<=8;j++){ const ph = s*(52 + j*9)*D; rp.push(hpt(ph, thMax(ph) - 0.15, 1.03)); }
      for(let j=0;j<8;j++) strap(HD, rp[j], rp[j+1], 0.016, 0.007, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
      for(const j of [1, 7]){ const ph = s*(52 + j*9)*D, p = hpt(ph, thMax(ph) - 0.15, 1.06);
        const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
    }
    // front mount plate
    const sp = hpt(0, 1.08, 1.028), sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sp.clone().sub(hc).normalize());
    A(rbox(0.012, 0.042, 0.052, 0.005), blk, 0, 0, 0, sg); A(rbox(0.007, 0.024, 0.024, 0.003), gunD, 0.008, 0, 0, sg);
    for(const z of [-0.018, 0.018]) add(C(0.0032, 0.005, 6), metal, 0.007, 0.012, z, sg).rotation.z = Math.PI/2;
    // counterweight pouch at the back, below the band
    const cp = hpt(Math.PI, 1.42, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp); cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
    A(rbox(0.024, 0.038, 0.07, 0.008), coy, 0.01, 0, 0, cg); A(rbox(0.006, 0.012, 0.074, 0.002), coyD, 0.021, 0.012, 0, cg);
    // chin harness
    for(const s of [-1,1]){
      const fr = hpt(s*60*D, thMax(s*60*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.02, 0.028, 0.07*s), ch = V(0.06, -0.026, 0.035*s);
      strap(HD, fr, jn, 0.011, 0.003, od, V(0.2, 0, s)); strap(HD, bk, jn, 0.011, 0.003, od, V(-0.2, 0, s)); strap(HD, jn, ch, 0.011, 0.003, od, V(0.3, -0.6, s));
      A(rbox(0.014, 0.018, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
    }
    A(ell(0.023, 0.011, 0.033, 12, 8), od, 0.07, -0.024, 0, HD);
    // low-profile headset cups, boom microphone on the left
    if(!o.noHeadset){
      for(const s of [-1,1]){ add(ell(0.026, 0.032, 0.014, 14, 10), od, -0.006, 0.07, 0.089*s, HD); add(ell(0.015, 0.019, 0.007, 10, 8), blk, -0.006, 0.07, 0.101*s, HD); }
      A(tube([V(0.01, 0.055, -0.098), V(0.05, 0.022, -0.09), V(0.092, 0.01, -0.046)], 0.0026, 14, 5), blk, 0, 0, 0, HD); add(ell(0.008, 0.006, 0.01, 8, 6), blk, 0.094, 0.01, -0.042, HD);
    }
  }
  // dust goggles pushed up on the helmet brow (optional)
  function plaGoggles(){ const gp = [], up = [], dn = []; for(let j=0;j<=8;j++){ const ph = (-44 + j*11)*D; gp.push(hpt(ph, 1.3, 1.07)); up.push(hpt(ph, 1.15, 1.06)); dn.push(hpt(ph, 1.45, 1.07)); }
    for(let j=0;j<8;j++) strap(HD, gp[j], gp[j+1], 0.036, 0.016, lensM, gp[j].clone().add(gp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    add(tube(up, 0.0065, 20, 6), rub, 0, 0, 0, HD); add(tube(dn, 0.0065, 20, 6), rub, 0, 0, 0, HD);
    for(const s of [-1,1]){ const e = hpt(s*46*D, 1.3, 1.055); add(ell(0.012, 0.025, 0.011, 10, 8), rub, e.x, e.y, e.z, HD); } }

  // =====================================================================
  // PLA ARMS: sleeves, TEAM ARM BANDS, dark gloves
  // =====================================================================
  function plaArms(){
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
      onLimb(A(new THREE.CylinderGeometry(0.0580, 0.0575, 0.046, 20, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
      onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);       // elbow patch
      limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
      fold(UA, s, 95, -0.262, 0.0475, 62, 0.008); fold(UA, s, 100, -0.238, 0.0495, 55, -0.007); fold(UA, s, 20, -0.075, 0.0575, 60, 0.012);   // sleeve creases
      // forearm
      fold(FAr, s, 95, -0.03, 0.0465, 60, -0.008); fold(FAr, s, 30, -0.205, 0.041, 90, 0.006);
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
  }

  // =====================================================================
  // PLA LEGS and BOOTS: trousers, knee pads, tan-brown boots
  // =====================================================================
  function plaLegsBoots(){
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
      fold(TH, s, 100, -0.05, 0.0875, 50, 0.022); fold(TH, s, 85, -0.105, 0.0885, 55, 0.018); fold(TH, s, -90, -0.355, 0.066, 60, 0.008); fold(TH, s, -90, -0.325, 0.0705, 55, -0.008);   // trouser creases
      // shin with calf
      fold(SH, s, -90, -0.185, 0.0575, 80, 0.008); fold(SH, s, 60, -0.205, 0.0555, 80, -0.008);
      A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
      A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
      A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
      // knee pad
      A(rbox(0.02, 0.115, 0.088, 0.01), od, 0.052, -0.035, 0, SH);
      A(ell(0.022, 0.06, 0.042, 14, 10), gloveD, 0.064, -0.035, 0, SH);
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
      const insN = V(0.573, 0.819, 0), sd = Math.atan2(-0.07, 0.1);
      const tg = A(rbox(0.115, 0.006, 0.03, 0.002), bootD, 0.1 + insN.x*0.002, -0.015 + insN.y*0.002, 0, FT); tg.rotation.z = sd;   // tongue
      for(const t of [0.12, 0.38, 0.64, 0.88]){ const x = 0.05 + 0.1*t + insN.x*0.006, y = 0.02 - 0.07*t + insN.y*0.006;
        for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.042, 0.0012), lace, x, y, 0, FT); l.rotation.set(k*0.5, 0, sd, 'ZYX'); }
        for(const k of [-1,1]) add(C(0.0032, 0.006, 6), metal, x - insN.x*0.002, y - insN.y*0.002, 0.021*k, FT).rotation.x = Math.PI/2; }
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
  }

  // =====================================================================
  // PLA BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the grip
  // and skeleton are unchanged). Same step as the reference soldiers.
  // =====================================================================
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.36*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
  function plaBulk(BULK){
    const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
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
      if(b === J.chest){ const P = g.attributes.position; for(let i=0;i<P.count;i++) P.setZ(i, P.getZ(i)*shoulderK(P.getY(i))); P.needsUpdate = true; if(g.index) g.computeVertexNormals(); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.quaternion.identity(); m.scale.set(1,1,1);
      b.add(m);
    }
    root.updateMatrixWorld(true);
  }
  // =====================================================================
  // PLA SLING: body loop over left shoulder / under right arm (chest), short straps to the weapon at front and rear
  // =====================================================================
  function plaSling(sl0, chestK, R, front, rear){
    const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
    strapPath(CH, new THREE.CatmullRomCurve3(sl).getPoints(20), 0.028, 0.004, od, V(0, 0.12, 0));
    const ld = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); ld.position.copy(sl[0]).add(V(0.006, 0, 0)); ld.rotation.set(-0.45, 0, -0.55);
    root.updateMatrixWorld(true);
    const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
    for(const [p, q] of [[front, fL], [rear, rL]]){ strap(R, p, q, 0.026, 0.004, od, V(0, 0, -1), 0.012); A(rbox(0.02, 0.014, 0.014, 0.003), metal, p.x, p.y, p.z, R); }
  }
  // press anything that dips under the ground (knee, toes, sole edges) flat on to y = 0. Call last
  function plaGround(){ root.updateMatrixWorld(true); const bb = new THREE.Box3(), low = [];
    root.traverse(o => { if(o.isMesh){ o.geometry.computeBoundingBox(); if(bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).min.y < 0) low.push(o); } });
    for(const o of low){ const g = o.geometry.clone().applyMatrix4(o.matrixWorld), a = g.attributes.position;      // world-aligned copy, still a child of its bone
      for(let i=0;i<a.count;i++) if(a.getY(i) < 0) a.setY(i, 0);
      g.computeBoundingBox(); g.computeBoundingSphere(); o.geometry = g;
      new THREE.Matrix4().copy(o.parent.matrixWorld).invert().decompose(o.position, o.quaternion, o.scale); }
    root.updateMatrixWorld(true); }
  // ################################ END OF PLA SHARED KIT ################################

  plaUniform(); plaVest(); plaHead(); plaHelmet({noHeadset:true}); plaArms(); plaLegsBoots();

  // =====================================================================
  // MORTAR CREW GEAR: ear defenders, rifle magazines, charge pouch, sight-setting tools
  // =====================================================================
  const HZ = Math.PI/2;
  for(const s of [-1,1]){ A(ell(0.028, 0.036, 0.016, 14, 10), od, -0.006, 0.068, 0.089*s, HD); A(rbox(0.03, 0.044, 0.008, 0.003), coyD, -0.006, 0.068, 0.104*s, HD); }       // ear defenders
  for(const th of [-30, -10]) plaMagPouch(th, -0.066, fde);
  plaPouch(CH, FO, 16, -0.06, 0.115, 0.12, 0.05);
  plaPouch(CH, SD0, 64, -0.066, 0.09, 0.08, 0.044); plaPouch(CH, SD0, -64, -0.062, 0.1, 0.08, 0.044);
  onEll(A(rbox(0.005, 0.026, 0.026, 0.002), mats.red, 0, 0, 0, CH), SD0[0], SD0[1], -64, -0.085, 0.041);
  plaRadio(-136);
  plaPouch(H, [0.138, 0.194], -100, -0.012, 0.12, 0.11, 0.052); plaPouch(H, [0.138, 0.194], 142, 0.0, 0.1, 0.1, 0.045);
  onEll(A(C(0.036, 0.15, 16), od, 0, 0, 0, H), 0.138, 0.194, 104, -0.012, 0.026); onEll(A(C(0.038, 0.09, 16), coyD, 0, 0, 0, H), 0.138, 0.194, 104, -0.045, 0.026); onEll(add(C(0.016, 0.022, 12), blk, 0, 0, 0, H), 0.138, 0.194, 104, 0.07, 0.026); onEll(A(rbox(0.012, 0.09, 0.03, 0.003), web, 0, 0, 0, H), 0.138, 0.194, 104, 0.02, -0.008);   // water bottle

  // =====================================================================
  // 82 mm HE BOMB, held in both hands. bomb coords: x along the axis, tail at 0
  // =====================================================================
  const BB = J.bomb, shell = paint(0x5c6345, sm()), mort = paint(0x5a6147, sm()), mortD = paint(0x434936, sm()), pale = paint(0xb0a888, sm()), ochre = M(0x9a8340, sm()), chg = paint(0xbcb08a, sm());
  const onAx = (geo, mat, x, B) => { const m = add(geo, mat, x, 0, 0, B); m.rotation.z = -HZ; return m; };
  function bomb82(B, full){
    onAx(lathe([[0,0.098],[0.0155,0.101],[0.023,0.122],[0.034,0.165],[0.0392,0.20],[0.0403,0.225],[0.0403,0.268],[0.0365,0.312],[0.0285,0.352],[0.0195,0.38],[0,0.381]], 22), shell, 0, B);
    for(const x of [0.232, 0.243, 0.254]) onAx(C(0.0409, 0.0045, 22), mortD, x, B);              // gas-check grooves
    onAx(lathe([[0,0.379],[0.0195,0.38],[0.019,0.398],[0.0125,0.412],[0.0115,0.424],[0.006,0.43],[0,0.431]], 16), mats.brass, 0, B);
    onAx(C(0.0125, 0.1, 12), metal, 0.055, B); onAx(C(0.0165, 0.012, 12), metal, 0.006, B); onAx(C(0.0372, 0.007, 20), ochre, 0.307, B);
    for(let i=0;i<4;i++){ const g = new THREE.BoxGeometry(0.048, 0.077, 0.0028); g.translate(0.03, 0, 0); g.rotateX(i*Math.PI/4); add(g, metal, 0, 0, 0, B); }      // eight fins
    if(full) for(let i=0;i<3;i++) add(new THREE.TorusGeometry(0.0205, 0.0068, 7, 18, Math.PI*1.72), chg, 0.066 + i*0.0142, 0, 0, B).rotation.y = HZ;                   // propellant rings
  }
  bomb82(BB, true);

  // =====================================================================
  // PP-87 82 mm MORTAR on the ground (root coordinates; ground gear, not part of the skeleton)
  // =====================================================================
  const u = V(0, Math.sin(MEL), Math.cos(MEL)), up = V(0, Math.cos(MEL), -Math.sin(MEL)), base = V(MX, MY, MZ);
  const at = (d, x=0, h=0) => base.clone().addScaledVector(u, d).add(V(x, 0, 0)).addScaledVector(up, h);
  const seg = (d0, d1, r, mat, n=20, r2) => rod(root, at(d0), at(d1), r, mat, n, r2);
  const tilt = m => { m.rotation.x = HZ - MEL; return m; };
  // round pressed baseplate with radial ribs, rolled rim, carrying handle and ball socket
  const bp = new THREE.Group(); root.add(bp); bp.position.set(MX, 0, MZ);
  A(lathe([[0,0.0],[0.22,0.0],[0.232,0.006],[0.232,0.018],[0.216,0.026],[0.10,0.036],[0.066,0.046],[0,0.046]], 32), mort, 0, 0, 0, bp);
  for(let i=0;i<6;i++){ const g = new THREE.Group(); bp.add(g); g.rotation.y = i*Math.PI/3 + 0.26; A(rbox(0.155, 0.026, 0.011, 0.003), mortD, 0.136, 0.036, 0, g).rotation.z = -0.1;
    const k = new THREE.Group(); bp.add(k); k.rotation.y = i*Math.PI/3 + 0.26 + Math.PI/6; add(C(0.006, 0.01, 6), metal, 0.158, 0.036, 0, k); }
  A(new THREE.TorusGeometry(0.224, 0.0075, 6, 40), mortD, 0, 0.018, 0, bp).rotation.x = HZ;
  { const g = new THREE.Group(); bp.add(g); g.rotation.y = 0.05; A(new THREE.TorusGeometry(0.05, 0.0065, 6, 16, Math.PI), metal, 0.196, 0.022, 0, g).rotation.set(0, HZ, 0); }
  add(C(0.06, 0.034, 20, 0.047), mortD, 0, 0.058, 0, bp); add(new THREE.SphereGeometry(0.032, 16, 12), metal, MX, MY, MZ);
  // tube: breech piece
  // smooth tube: breech cap with firing-pin housing, long plain barrel, thickened muzzle with open bore
  seg(0.008, 0.05, 0.03, gunD, 18, 0.05); seg(0.045, 0.12, 0.053, mortD, 24); for(const d of [0.06, 0.1]) seg(d, d + 0.006, 0.0555, gun, 20);
  rod(root, at(0.082, 0.045, 0), at(0.082, 0.068, 0), 0.011, metal, 12); { const c = at(0.082, 0.07, 0.012); tilt(A(rbox(0.01, 0.036, 0.014, 0.003), gunD, c.x, c.y, c.z)); }     // safety lever
  seg(0.115, 0.62, 0.0465, mort, 26, 0.0462);
  { const m = add(lathe([[0.0415,0.6],[0.0462,0.6],[0.0462,MLEN-0.055],[0.0515,MLEN-0.045],[0.0515,MLEN-0.004],[0.048,MLEN],[0.0415,MLEN],[0.0415,0.6]], 26), mort, base.x, base.y, base.z); m.quaternion.setFromUnitVectors(V(0,1,0), u); }
  seg(0.6, 0.61, 0.042, gunD); for(const d of [0.98]) seg(d, d + 0.007, 0.0475, pale); seg(0.93, 0.956, 0.0482, team);
  strap(root, at(0.80, 0, 0.0465), at(1.09, 0, 0.0465), 0.004, 0.002, pale, up);
  // bipod collar
  // clamp collar, single recoil buffer each side under the tube, traversing yoke and screw
  const CD = 0.70;
  seg(CD - 0.03, CD + 0.03, 0.057, mortD, 24); for(const e of [-0.026, 0.026]) seg(CD + e - 0.004, CD + e + 0.004, 0.0605, gun, 24);
  for(const s of [-1,1]){ const c = at(CD, 0.063*s, 0); tilt(A(rbox(0.022, 0.044, 0.044, 0.005), mortD, c.x, c.y, c.z)); rod(root, at(CD, 0.068*s, -0.034), at(CD, 0.068*s, 0.036), 0.0055, metal, 8);
    rod(root, at(CD - 0.17, 0.034*s, -0.074), at(CD + 0.02, 0.034*s, -0.074), 0.0155, mort, 14); rod(root, at(CD + 0.02, 0.034*s, -0.074), at(CD + 0.055, 0.034*s, -0.074), 0.009, metal, 10); rod(root, at(CD - 0.182, 0.034*s, -0.074), at(CD - 0.168, 0.034*s, -0.074), 0.0175, gunD, 14); }
  { const c = at(CD, 0, -0.062); tilt(A(rbox(0.1, 0.03, 0.05, 0.005), mortD, c.x, c.y, c.z)); }
  const yk = at(CD - 0.05, 0, -0.108); tilt(A(rbox(0.14, 0.032, 0.036, 0.006), mort, yk.x, yk.y, yk.z)); rod(root, at(CD - 0.05, 0, -0.06), yk, 0.016, mortD, 10);
  rod(root, yk.clone().add(V(-0.13, 0, 0)), yk.clone().add(V(0.13, 0, 0)), 0.0085, metal, 10);
  const wheel = (c, axis, r) => { const g = new THREE.Group(); root.add(g); g.position.copy(c); g.quaternion.setFromUnitVectors(V(0,1,0), axis);
    A(new THREE.TorusGeometry(r, 0.005, 6, 20), gunD, 0, 0, 0, g).rotation.x = HZ; add(C(0.01, 0.02, 10), gun, 0, 0, 0, g); for(let i=0;i<2;i++) A(rbox(r*2, 0.005, 0.007, 0.0015), gunD, 0, 0, 0, g).rotation.y = i*HZ; rod(g, V(r, 0, 0), V(r, 0.032, 0), 0.005, blk, 8); };
  wheel(yk.clone().add(V(-0.13, 0, 0)), V(-1,0,0), 0.034);
  // elevating column down to the leg pivot, crank, two legs with spiked feet, spreader chain, cross-levelling stay
  const pv = V(MX, 0.36, 0.13);
  rod(root, yk, yk.clone().lerp(pv, 0.5), 0.011, metal, 12); rod(root, yk.clone().lerp(pv, 0.38), pv, 0.0185, mort, 14); rod(root, yk.clone().lerp(pv, 0.38), yk.clone().lerp(pv, 0.46), 0.0225, gunD, 14);
  A(rbox(0.08, 0.05, 0.045, 0.008), mortD, pv.x, pv.y, pv.z); rod(root, pv, pv.clone().add(V(0, 0.01, 0.06)), 0.008, metal, 8); wheel(pv.clone().add(V(0, 0.01, 0.06)), V(0, 0.16, 1).normalize(), 0.032);
  const mids = [];
  for(const s of [-1,1]){ const a = pv.clone().add(V(0.028*s, -0.008, 0)), f = V(MX + 0.25*s, 0.014, 0.27), m = a.clone().lerp(f, 0.52); mids.push(m);
    rod(root, a, m, 0.0155, mort, 12); rod(root, m, f, 0.0115, mortD, 12); rod(root, a.clone().lerp(f, 0.47), a.clone().lerp(f, 0.55), 0.02, gun, 12); add(C(0.021, 0.026, 12), gun, a.x, a.y, a.z).rotation.x = HZ;
    add(C(0.036, 0.008, 16), mortD, f.x, 0.005, f.z); add(C(0.015, 0.024, 10, 0.012), gun, f.x, 0.02, f.z); }
  for(let i=0;i<9;i++){ const t = (i + 0.5)/9, p0 = mids[0].clone().lerp(mids[1], t); p0.y -= 0.05*4*t*(1-t); const l = add(new THREE.TorusGeometry(0.0095, 0.0024, 5, 10), metal, p0.x, p0.y, p0.z); l.scale.set(1.9, 1, 1); l.rotation.x = i % 2 ? HZ : 0; }
  rod(root, yk.clone().add(V(-0.06, -0.01, 0)), pv.clone().lerp(V(MX - 0.25, 0.014, 0.27), 0.3), 0.007, metal, 8);
  // panoramic sight on a bracket at the right end of the yoke
  { const g = new THREE.Group(); root.add(g); g.position.copy(yk).add(V(0.055, 0, 0));
    A(rbox(0.06, 0.018, 0.024, 0.003), gun, 0.03, 0.02, 0.012, g); rod(g, V(0.055, 0.015, 0.012), V(0.055, 0.09, 0.012), 0.009, gun, 10); A(rbox(0.046, 0.05, 0.05, 0.006), gunD, 0.055, 0.112, 0.012, g);
    add(C(0.029, 0.013, 18), gun, 0.055, 0.143, 0.012, g); add(C(0.03, 0.004, 18), pale, 0.055, 0.139, 0.012, g); A(rbox(0.032, 0.05, 0.036, 0.005), gunD, 0.055, 0.172, 0.012, g);
    rod(g, V(0.055, 0.186, -0.04), V(0.055, 0.186, 0.06), 0.014, gun, 14); rod(g, V(0.055, 0.186, -0.056), V(0.055, 0.186, -0.04), 0.0175, rub, 14); rod(g, V(0.055, 0.186, 0.06), V(0.055, 0.186, 0.064), 0.012, glassM, 14); rod(g, V(0.078, 0.112, 0.012), V(0.1, 0.112, 0.012), 0.012, gun, 12); }

  // =====================================================================
  // AMMUNITION: low wooden crate beside the baseplate, lid thrown back, black packing tubes stacked at its end
  // =====================================================================
  const wood = paint(0x6a6e4c, sm()), woodD = paint(0x53573b, sm()), raw = paint(0xa8936a, sm()), tubeB = M(0x33352f, sm({roughness:0.85}));
  const cs = new THREE.Group(); root.add(cs); cs.position.set(MX - 0.08, 0, MZ - 0.232 - 0.165);
  const CL = 0.56, CW = 0.34;
  A(rbox(CL, 0.016, CW, 0.003), wood, 0, 0.022, 0, cs); for(const x of [-0.2, 0.2]) A(rbox(0.05, 0.018, CW, 0.003), woodD, x, 0.009, 0, cs);
  for(const s of [-1,1]){ for(const k of [0,1]) A(rbox(CL, 0.073, 0.015, 0.003), wood, 0, 0.056 + k*0.077, s*(CW/2 - 0.0075), cs); A(rbox(0.015, 0.15, CW - 0.028, 0.003), wood, s*(CL/2 - 0.0075), 0.095, 0, cs);
    for(const x of [-0.2, 0.2]) A(rbox(0.035, 0.15, 0.01, 0.003), woodD, x, 0.095, s*(CW/2 + 0.003), cs); A(new THREE.TorusGeometry(0.036, 0.006, 6, 14, Math.PI), od, s*(CL/2 + 0.001), 0.115, 0, cs).rotation.set(Math.PI, HZ, 0); }
  for(const x of [-0.14, 0.13]) A(rbox(0.024, 0.09, CW - 0.03, 0.003), raw, x, 0.072, 0, cs);
  A(rbox(0.18, 0.05, 0.004, 0.001), pale, 0, 0.10, CW/2 + 0.0005, cs); for(let i=0;i<2;i++) A(rbox(0.14 - i*0.04, 0.008, 0.003, 0.0008), blk, -0.005 - i*0.016, 0.109 - i*0.018, CW/2 + 0.003, cs);
  { const lid = new THREE.Group(); cs.add(lid); lid.position.set(0, 0.172, -CW/2); lid.rotation.x = -0.35;
    A(rbox(CL, CW, 0.016, 0.003), wood, 0, CW/2, -0.008, lid); for(const x of [-0.2, 0.2]){ A(rbox(0.04, CW - 0.02, 0.012, 0.003), woodD, x, CW/2, -0.02, lid); }
    for(const x of [-0.14, 0.13]) A(rbox(0.022, CW - 0.05, 0.02, 0.003), raw, x, CW/2, 0.008, lid); }
  for(const [z, r] of [[-0.1, 0], [0, 1]]){ const g = new THREE.Group(); cs.add(g); g.position.set(r ? 0.215 : -0.215, 0.127, z); if(r) g.rotation.y = Math.PI; bomb82(g, false); }        // two left, one slot empty
  // packing tubes lying at the end of the crate
  { const g = new THREE.Group(); cs.add(g); g.position.set(CL/2 + 0.055, 0, 0.0);
    for(const [x, y] of [[0, 0.048], [0.097, 0.048], [0.0485, 0.132]]){ const c = add(C(0.047, 0.44, 20), tubeB, x, y, 0, g); c.rotation.x = HZ; for(const s of [-1,1]) add(C(0.048, 0.03, 20), mortD, x, y, 0.206*s, g).rotation.x = HZ; add(C(0.0476, 0.05, 20), pale, x, y, 0.09, g).rotation.x = HZ; } }

  // =====================================================================
  // QBZ-191 slung flat across the back
  // =====================================================================
  // QBZ-191 family, bore on y = 0, x to the muzzle, origin above the grip. s = shorter barrel of the QBZ-192
  function qbz(R, s){
    const amber = M(0x7a5630, sm({roughness:0.5})), hx = s ? 0.365 : 0.462, mz = s ? 0.50 : 0.61, HZ = Math.PI/2;
    extrude([[-0.03,-0.024],[-0.03,0.014],[-0.012,0.026],[0.205,0.026],[0.205,-0.022],[0.19,-0.03]], 0.032, gun, 0, R, 0.004);
    extrude([[-0.03,-0.02],[0.19,-0.028],[0.178,-0.066],[0.112,-0.066],[0.104,-0.052],[0.0,-0.054],[-0.026,-0.044]], 0.028, gun, 0, R, 0.004);
    A(rbox(0.076, 0.012, 0.033, 0.003), gunD, 0.145, -0.066, 0, R);
    extrude([[0.116,-0.06],[0.17,-0.06],[0.177,-0.11],[0.19,-0.158],[0.212,-0.205],[0.162,-0.228],[0.138,-0.178],[0.123,-0.12]], 0.025, fde, 0, R, 0.004);   // magazine
    extrude([[0.137,-0.085],[0.146,-0.085],[0.153,-0.13],[0.172,-0.185],[0.163,-0.189],[0.144,-0.133]], 0.003, amber, -0.0125, R, 0.0005);
    A(rbox(0.062, 0.012, 0.031, 0.004), gunD, 0.188, -0.219, 0, R).rotation.z = 0.42;
    extrude([[0.02,-0.05],[0.066,-0.05],[0.058,-0.08],[0.04,-0.162],[-0.004,-0.166],[0.004,-0.12],[0.01,-0.08]], 0.03, blk, 0, R, 0.006);                   // pistol grip
    A(rbox(0.05, 0.005, 0.012, 0.002), gun, 0.085, -0.086, 0, R); A(rbox(0.005, 0.026, 0.012, 0.002), gun, 0.109, -0.073, 0, R); A(rbox(0.005, 0.024, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R);
    add(C(0.007, 0.005, 10), gunD, 0.032, -0.032, -0.0155, R).rotation.x = HZ; A(rbox(0.13, 0.004, 0.003, 0.001), gunD, 0.09, -0.008, -0.016, R); A(rbox(0.012, 0.012, 0.014, 0.002), gunD, 0.172, 0.01, -0.02, R);
    const rl = hx - 0.012; A(rbox(rl, 0.008, 0.021, 0.002), gun, rl/2 - 0.005, 0.029, 0, R); for(let i=0;i<12;i++) A(rbox(0.011, 0.004, 0.022, 0.001), gunD, 0.006 + i*(rl - 0.022)/11, 0.034, 0, R);   // top rail
    add(C(0.015, 0.16, 12), gun, -0.1, 0, 0, R).rotation.z = HZ;
    extrude([[-0.105,0.018],[-0.235,0.022],[-0.248,0.014],[-0.248,-0.104],[-0.228,-0.11],[-0.205,-0.09],[-0.19,-0.045],[-0.11,-0.026]], 0.036, blk, 0, R, 0.006);     // stock
    A(rbox(0.012, 0.126, 0.04, 0.005), rub, -0.253, -0.043, 0, R);
    extrude([[0.203,0.026],[hx-0.007,0.026],[hx,0.016],[hx,-0.016],[hx-0.014,-0.027],[0.203,-0.029]], 0.044, fde, 0, R, 0.008);                              // handguard
    for(let i=0;i<(s ? 3 : 5);i++) A(rbox(0.032, 0.009, 0.003, 0.001), gunD, 0.234 + i*0.046, 0.002, -0.0215, R);
    A(rbox(0.024, 0.034, 0.022, 0.004), gunD, hx + 0.01, 0.006, 0, R); add(C(0.0088, mz - hx - 0.03, 12), gun, (hx + mz)/2 - 0.012, 0, 0, R).rotation.z = HZ;
    add(C(0.0125, 0.052, 12), gunD, mz - 0.026, 0, 0, R).rotation.z = HZ; for(const x of [0.014, 0.03]) add(C(0.0135, 0.004, 12), metal, mz - x, 0, 0, R).rotation.z = HZ;
    A(rbox(0.026, 0.012, 0.018, 0.003), gunD, hx - 0.03, 0.04, 0, R); A(rbox(0.026, 0.012, 0.018, 0.003), gunD, 0.0, 0.04, 0, R);
    A(rbox(0.07, 0.016, 0.03, 0.003), gunD, 0.1, 0.042, 0, R); extrude([[0.05,0.05],[0.15,0.05],[0.158,0.062],[0.158,0.094],[0.145,0.1],[0.075,0.096],[0.05,0.088]], 0.038, blk, 0, R, 0.006);   // day scope
    for(const [x, r] of [[0.166, 0.02], [0.04, 0.0175]]){ add(C(r, 0.03, 16), blk, x, 0.075, 0, R).rotation.z = HZ; add(C(r*0.84, 0.032, 14), glassM, x, 0.075, 0, R).rotation.z = HZ; }
  }
  plaBulk({hips:[1.28,1.24], spine:[1.34,1.24], chest:[1.34,1.24], neck:[1.2,1.2], clavicle:[1.3,1.6],
    upperarm:[1.3,1.3], forearm:[1.24,1.24], thigh:[1.28,1.28], shin:[1.2,1.2], foot:[1.08,1.12], toes:[1.08,1.12]});
  const G = new THREE.Group(); CH.add(G); G.position.set(-0.236, 0.05, 0.03);
  G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0.80, -0.60), V(0, 0.60, 0.80), V(1, 0, 0))); qbz(G, false);      // muzzle up behind the left shoulder
  plaSling([V(-0.12, 0.27, -0.1), V(0.0, 0.31, -0.108), V(0.12, 0.25, -0.1), V(0.176, 0.17, -0.07), V(0.194, 0.12, -0.01), V(0.186, 0.09, 0.07), V(0.125, 0.08, 0.155), V(0.0, 0.075, 0.19), V(-0.10, 0.065, 0.17), V(-0.15, 0.03, 0.12)],
    [1.34, 1.24], G, V(0.4, -0.01, 0.024), V(-0.22, -0.02, 0.02));
  plaGround();
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
