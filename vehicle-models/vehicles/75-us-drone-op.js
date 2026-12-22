// US Army small-UAS operator — built on the shared jointed soldier base (chain of THREE.Group bones, each origin on
// the real joint centre). Standing, looking down at a handheld ground-control station held in both hands; a small
// quadcopter is clipped to the front of his plate carrier and an M4 carbine is slung across his back.
// Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.30;                                           // vertical foregrip position on the rifle
const DRONE = [0.282, 0.175, -0.135];                           // drone centre on the carrier front (chest coords, bulked)
const CTRL_POS = [0.33, 1.15, 0.0], CTRL_TILT = 28, GRIP = [-0.012, -0.058, 0.158];   // controller pose (world) + right grip centre (controller coords)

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
  // body attitude: standing square, shoulders slightly rounded, head bowed to the controller screen
  J.hips.rotation.set(0, 2*D, -2*D);
  J.spine.rotation.set(0, 0, -4*D);
  J.chest.rotation.set(0, -2*D, -4*D);
  J.neck.rotation.set(0, 0, -14*D);
  J.head.rotation.set(0, 0, -22*D);
  J.l_clavicle.rotation.set(0, -8*D, 0);
  J.r_clavicle.rotation.set(0, 8*D, 0);
  // legs: feet planted shoulder width apart (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.03, 0.095, -0.17), V(1, 0, -0.15), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.04, 0.095, 0.175), V(1, 0, 0.15), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 12*D, 0)); setWQ(J.r_foot, qEuler(0, -14*D, 0));
  root.updateMatrixWorld(true);
  // fingers wrapped round the two controller handgrips, thumbs over the top toward the sticks
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [64, 72], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*50*D, 0, 30*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*20*D, 0, 0);
  }
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // ground-control station frame: x forward (away from him), y = screen normal, z his right; tilted up toward his face
  const CW = new THREE.Matrix4().compose(V(CTRL_POS[0], CTRL_POS[1], CTRL_POS[2]), qEuler(0, 0, CTRL_TILT*D), V(1,1,1));
  const gR = V(GRIP[0], GRIP[1], GRIP[2]), gL = V(GRIP[0], GRIP[1], -GRIP[2]);
  const RHinC = handInRifle(gR, V(0, 1, 0), 34*D, 1, V(0.006, -0.073, -0.031));
  const LHinC = handInRifle(gL, V(0, 1, 0), -34*D, -1, V(0.006, -0.073, 0.031));
  const RH = CW.clone().multiply(RHinC), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.35, -1, 0.75), LUA, LFA, 1);    // elbow down and out, clear of the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const ctrl = joint('controller', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinC).invert().decompose(ctrl.position, ctrl.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = ctrl.matrixWorld.clone().multiply(LHinC); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.35, -1, -0.75), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  // M4 slung diagonally across the back: butt high behind the right shoulder, muzzle low by the left hip
  // (rifle frame in chest coordinates: x along the bore, y rifle top, z rifle right = facing his back)
  const rifle = joint('rifle', 'chest', -0.315, 0.1, 0.12);
  const ra = 55*D, bx = V(0, -Math.sin(ra), -Math.cos(ra)), by = V(0, Math.cos(ra), -Math.sin(ra));
  rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, by, new THREE.Vector3().crossVectors(bx, by)));
  root.updateMatrixWorld(true);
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
  id:'us-drone-op', name:'US Army Drone Operator', nation:'United States',
  role:'Small-UAS operator (quadcopter + controller)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // scorpion-style multicam-ish pattern: soft overlapping blobs in olive/brown/dark brown/pale tan over khaki,
  // with thin vertical twig strokes (own pattern, drawn here)
  function scorp(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const blob = (cx, cy, rx, ry, a) => { for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(cx+ox, cy+oy, rx, ry, a, 0, Math.PI*2); g.fill(); } };
    cols.forEach(([c, count, size, twig]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n;
        if(twig){ const h = size*(1+r()); for(let j=0;j<3;j++) blob(cx + (r()-0.5)*3, cy + (r()-0.5)*h, 0.8+r()*0.7, h*0.5, (r()-0.5)*0.25); continue; }
        const parts = 2 + Math.floor(r()*3);
        for(let j=0;j<parts;j++) blob(cx + (r()-0.5)*size*1.4, cy + (r()-0.5)*size*1.8, size*(0.35+r()*0.5), size*(0.5+r()*0.7), (r()-0.5)*0.9); } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const SC = [['#5d5e41', 20, 11], ['#6f5a41', 16, 9], ['#a49b79', 12, 6], ['#3f3428', 18, 4], ['#4b4d34', 14, 5, true]];
  const uni = scorp(41, '#857d60', SC, '#756d53');
  const cover = scorp(47, '#857d60', SC, '#756d53');
  const coy = scorp(55, '#7e775b', SC, '#716a51'), coyD = scorp(63, '#6c664e', [['#4f5038', 20, 11], ['#5d4c37', 16, 9], ['#8c8467', 10, 6], ['#352c22', 18, 4]], '#615b45');
  const web = paint(0x80765a, sm());
  const tanM = paint(0x9c8763, sm()), od = paint(0x56583e, sm());
  const skin = paint(0xd6a07c, sm({roughness:0.78})), skinD = paint(0xb07a5a, sm()), brow = M(0x6a4a30, sm());
  const glove = paint(0x7f6d52, sm()), gloveD = paint(0x4d4538, sm());
  const bootM = paint(0x7d6a4f, sm()), bootD = paint(0x5e4e3a, sm()), sole = M(0x2f2a25, sm()), lace = M(0x6a5d48, sm());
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
  const isCamo = m => m === uni || m === cover || m === coy || m === coyD;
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
  // ---------- helmet (ECH with cover) ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => { const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))); return 1.69 - 0.15*Math.cos(ph) - 0.07*Math.pow(Math.sin(ph), 2) - 0.34*Math.exp(-Math.pow((a-1.72)/0.42, 2)); };
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x6b6650), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // ARC side rails with bolts
  for(const s of [-1,1]){
    const rp = []; for(let j=0;j<=10;j++){ const ph = s*(48 + j*8.4)*D; rp.push(hpt(ph, thMax(ph) - 0.2, 1.03)); }
    for(let j=0;j<10;j++) strap(HD, rp[j], rp[j+1], 0.018, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const j of [1, 5, 9]){ const ph = s*(48 + j*8.4)*D, p = hpt(ph, thMax(ph) - 0.2, 1.064);
      const b = add(C(0.0045, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
  }
  // NVG shroud, mount and a stowed monocular
  const sp = hpt(0, 1.05, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.014, 0.05, 0.075, 0.006), blk, 0, 0, 0, sg);
  for(const z of [-0.026, 0, 0.026]) add(C(0.0035, 0.006, 6), metal, 0.008, 0.016, z, sg).rotation.z = Math.PI/2;
  A(rbox(0.026, 0.032, 0.04, 0.005), gunD, 0.018, -0.006, 0, sg);                   // mount
  A(rbox(0.04, 0.012, 0.016, 0.003), gunD, 0.038, 0.004, 0, sg);                    // J-arm
  rod(sg, V(0.05, -0.024, 0), V(0.05, 0.05, 0), 0.02, gunD, 14);                 // PVS-14 body (flipped up)
  rod(sg, V(0.05, 0.05, 0), V(0.05, 0.062, 0), 0.0225, blk, 14);                   // objective
  add(C(0.018, 0.003, 14), glassM, 0.05, 0.0635, 0, sg);
  rod(sg, V(0.05, -0.036, 0), V(0.05, -0.024, 0), 0.017, rub, 12);                 // eyecup
  add(C(0.006, 0.01, 8), blk, 0.05, 0.012, 0.022, sg).rotation.x = Math.PI/2;       // focus knob
  A(rbox(0.014, 0.026, 0.026, 0.004), blk, 0.032, 0.012, 0, sg);                    // arm to body
  // counterweight / battery pouch on the back
  const cp = hpt(Math.PI, 1.3, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp);
  cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.03, 0.055, 0.085, 0.01), coy, 0.012, 0, 0, cg); A(rbox(0.008, 0.02, 0.09, 0.003), coyD, 0.026, 0.02, 0, cg);
  // blank velcro patch on top front
  const vp = hpt(0, 0.55, 1.02), vg = A(rbox(0.006, 0.04, 0.05, 0.003), tanM, vp.x, vp.y, vp.z, HD); vg.quaternion.setFromUnitVectors(V(1,0,0), vp.clone().sub(hc).normalize());
  // chinstrap (H-harness) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.072*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), web, 0.075, -0.03, 0, HD);
  // rail-mounted electronic hearing protection (cups over the ears, arms up to the ARC rails, boom mic on the left)
  const cupM = paint(0x5f5643, sm()), cupD = M(0x2a2825, sm());
  for(const s of [-1,1]){
    const cz0 = 0.098*s;
    const cup = add(C(0.044, 0.034, 18), cupM, -0.004, 0.066, cz0, HD); cup.rotation.x = Math.PI/2;
    const cus = add(C(0.04, 0.016, 16), cupD, -0.004, 0.066, cz0 - 0.022*s, HD); cus.rotation.x = Math.PI/2;
    add(C(0.024, 0.008, 12), cupD, -0.004, 0.066, cz0 + 0.02*s, HD).rotation.x = Math.PI/2;
    for(const dy of [0.012, -0.012]) add(C(0.006, 0.01, 8), blk, 0.034, 0.066 + dy, cz0 + 0.006*s, HD).rotation.z = Math.PI/2; // volume buttons
    const ph = s*90*D, rp = hpt(ph, thMax(ph) - 0.2, 1.04);
    rod(HD, V(-0.004, 0.105, cz0 + 0.004*s), rp, 0.006, blk, 8);
    A(rbox(0.026, 0.02, 0.02, 0.004), blk, rp.x, rp.y, rp.z, HD);
  }
  A(tube([V(0.03, 0.05, -0.12), V(0.075, 0.03, -0.1), V(0.1, 0.02, -0.06), V(0.108, 0.018, -0.035)], 0.0035, 14, 5), blk, 0, 0, 0, HD);
  add(new THREE.SphereGeometry(0.009, 10, 8), cupD, 0.108, 0.018, -0.032, HD);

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
    onLimb(A(rbox(0.006, 0.05, 0.055, 0.002), tanM, 0, 0, 0, UA), s, 40, -0.12, 0.061);       // blank velcro patch on the sleeve pocket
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
  // M4A1 carbine (slung on the back through the 'rifle' joint)
  // =====================================================================
  const R = J.rifle;
  A(rbox(0.19, 0.034, 0.024, 0.004), gun, 0.095, 0.005, 0, R);                       // upper receiver
  A(rbox(0.165, 0.045, 0.023, 0.004), gun, 0.085, -0.034, 0, R);                     // lower receiver
  A(rbox(0.07, 0.026, 0.027, 0.004), gun, 0.13, -0.06, 0, R);                        // mag well
  extrude([[0.1,-0.07],[0.162,-0.07],[0.17,-0.12],[0.185,-0.17],[0.205,-0.222],[0.142,-0.236],[0.128,-0.18],[0.112,-0.125]], 0.026, fde, 0, R, 0.004); // magazine
  A(rbox(0.07, 0.012, 0.032, 0.004), fde, 0.174, -0.235, 0, R).rotation.z = -0.22;   // base plate
  for(const k of [0, 1]) A(rbox(0.05, 0.004, 0.028, 0.0015), fde, 0.15 + k*0.015, -0.16 - k*0.03, 0, R).rotation.z = -0.35;
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, R, 0.005); // pistol grip
  A(rbox(0.062, 0.006, 0.012, 0.002), gun, 0.084, -0.084, 0, R);                     // trigger guard
  A(rbox(0.006, 0.03, 0.01, 0.002), gun, 0.113, -0.07, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;  // trigger
  for(const s of [-1,1]){
    add(C(0.006, 0.004, 10), gunD, 0.035, -0.025, 0.013*s, R).rotation.x = Math.PI/2;  // selector hub
    A(rbox(0.014, 0.004, 0.003, 0.001), gunD, 0.04, -0.023, 0.0155*s, R);
    for(const x of [0.02, 0.165]) add(C(0.003, 0.026, 6), metal, x, -0.025, 0, R).rotation.x = Math.PI/2; // pins
  }
  add(C(0.0055, 0.004, 8), gunD, 0.105, -0.034, 0.0135, R).rotation.x = Math.PI/2;   // mag release
  A(rbox(0.016, 0.01, 0.003, 0.001), gunD, 0.115, -0.022, -0.013, R);               // bolt catch
  A(rbox(0.06, 0.018, 0.002, 0.0008), gunD, 0.11, 0.006, 0.0125, R);                // ejection port cover
  A(rbox(0.014, 0.012, 0.008, 0.002), gun, 0.062, 0.014, 0.015, R);                 // brass deflector
  add(C(0.006, 0.02, 8), gun, 0.045, 0.012, 0.016, R).rotation.z = Math.PI/2;       // forward assist
  A(rbox(0.024, 0.008, 0.048, 0.002), gunD, 0.004, 0.02, 0, R);                     // charging handle
  // top rail on receiver
  A(rbox(0.19, 0.008, 0.021, 0.002), gun, 0.095, 0.026, 0, R);
  for(let i=0;i<12;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.012 + i*0.0155, 0.031, 0, R);
  // buffer tube, castle nut, stock
  add(C(0.0155, 0.18, 12), gun, -0.08, -0.004, 0, R).rotation.z = Math.PI/2;
  add(C(0.019, 0.012, 12), gunD, -0.004, -0.004, 0, R).rotation.z = Math.PI/2;
  extrude([[-0.085,0.012],[-0.23,0.018],[-0.246,0.012],[-0.246,-0.112],[-0.226,-0.118],[-0.15,-0.062],[-0.09,-0.036]], 0.042, blk, 0, R, 0.006);
  A(rbox(0.012, 0.132, 0.046, 0.005), rub, -0.251, -0.05, 0, R);                    // butt pad
  A(rbox(0.07, 0.01, 0.04, 0.004), blk, -0.17, 0.022, 0, R);                        // cheek riser
  A(rbox(0.03, 0.01, 0.014, 0.003), gunD, -0.12, -0.05, 0, R).rotation.z = -0.5;    // adjust lever
  add(C(0.007, 0.01, 8), metal, -0.2, -0.045, -0.024, R).rotation.x = Math.PI/2;    // rear QD socket
  // handguard (free-float rail) with top rail, side rail covers, VFG
  const hg = add(new THREE.CylinderGeometry(0.029, 0.029, 0.31, 8), gun, 0.345, 0, 0, R); hg.rotation.set(Math.PI/8, 0, Math.PI/2);
  A(rbox(0.31, 0.008, 0.021, 0.002), gun, 0.345, 0.03, 0, R);
  for(let i=0;i<20;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.198 + i*0.0155, 0.035, 0, R);
  for(const s of [-1,1]){ A(rbox(0.17, 0.022, 0.006, 0.002), fde, 0.29, 0, 0.029*s, R);
    for(let i=0;i<5;i++) A(rbox(0.004, 0.022, 0.003, 0.001), coyD, 0.22 + i*0.035, 0, 0.0325*s, R); }
  A(rbox(0.07, 0.008, 0.02, 0.002), gun, VFGX, -0.03, 0, R);
  A(rbox(0.04, 0.012, 0.024, 0.003), blk, VFGX, -0.038, 0, R);
  A(lathe([[0,-0.14],[0.014,-0.139],[0.017,-0.132],[0.0155,-0.1],[0.016,-0.06],[0.016,-0.044],[0,-0.043]], 14), blk, VFGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0158, 0.0018, 4, 14), gunD, VFGX, -0.07 - i*0.015, 0, R).rotation.x = Math.PI/2;
  // front sling mount (left side) + front folding sight
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.22, -0.012, -0.034, R);
  A(rbox(0.014, 0.012, 0.01, 0.002), gunD, 0.22, -0.0, -0.031, R);
  A(rbox(0.03, 0.01, 0.018, 0.003), gunD, 0.485, 0.039, 0, R);
  A(rbox(0.024, 0.01, 0.018, 0.003), gunD, 0.012, 0.037, 0, R);                      // rear folding sight
  // barrel, muzzle device, suppressor
  add(C(0.0085, 0.1, 10), gun, 0.545, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.012, 0.03, 10), gunD, 0.598, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.0205, 0.17, 16), M(0x34332f, sm({roughness:0.7})), 0.695, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.0215, 0.014, 16), gunD, 0.612, 0, 0, R).rotation.z = Math.PI/2;
  add(cyl(0.015, 0.0205, 0.012, 16), gunD, 0.786, 0, 0, R).rotation.z = -Math.PI/2;
  for(const x of [0.66, 0.73]) add(C(0.0212, 0.004, 16), gunD, x, 0, 0, R).rotation.z = Math.PI/2;
  // optic (variable-power scope on a cantilever mount)
  A(rbox(0.07, 0.016, 0.03, 0.003), gunD, 0.12, 0.038, 0, R);
  for(const x of [0.1, 0.14]) add(C(0.006, 0.01, 8), gunD, x, 0.036, -0.019, R).rotation.x = Math.PI/2;
  A(rbox(0.05, 0.018, 0.018, 0.003), gun, 0.12, 0.054, 0, R);
  for(const x of [0.085, 0.155]) add(new THREE.TorusGeometry(0.019, 0.004, 6, 16), gun, x, 0.068, 0, R).rotation.y = Math.PI/2;
  add(C(0.017, 0.14, 16), gun, 0.125, 0.068, 0, R).rotation.z = Math.PI/2;
  add(lathe([[0,0],[0.022,0.0],[0.022,0.035],[0.017,0.05],[0.0004,0.05]], 16), gun, 0.24, 0.068, 0, R).rotation.z = Math.PI/2;   // objective bell
  add(lathe([[0,0],[0.021,0],[0.021,0.04],[0.017,0.05],[0.0004,0.05]], 16), gun, 0.01, 0.068, 0, R).rotation.z = -Math.PI/2;   // ocular bell
  add(C(0.0195, 0.002, 14), glassM, 0.2405, 0.068, 0, R).rotation.z = Math.PI/2;
  add(C(0.018, 0.002, 14), glassM, 0.0095, 0.068, 0, R).rotation.z = Math.PI/2;
  for(let i=0;i<4;i++) add(C(0.0225, 0.004, 14), gunD, 0.04 + i*0.006, 0.068, 0, R).rotation.z = Math.PI/2;   // zoom ring ribs
  add(C(0.009, 0.018, 10), gunD, 0.125, 0.091, 0, R);                                // elevation turret
  add(C(0.009, 0.018, 10), gunD, 0.125, 0.068, 0.023, R).rotation.x = Math.PI/2;     // windage turret
  add(C(0.007, 0.014, 10), gunD, 0.125, 0.068, -0.021, R).rotation.x = Math.PI/2;    // illumination
  // laser aiming module on top front + weapon light on the right side
  A(rbox(0.072, 0.03, 0.044, 0.004), fde, 0.43, 0.049, 0, R);
  for(const z of [-0.01, 0.012]) add(C(0.006, 0.003, 10), glassM, 0.467, 0.052, z, R).rotation.z = Math.PI/2;
  for(const x of [0.41, 0.43]) add(C(0.004, 0.004, 8), blk, x, 0.065, 0.008, R);
  add(C(0.006, 0.008, 8), gunD, 0.43, 0.036, -0.026, R).rotation.x = Math.PI/2;
  A(rbox(0.03, 0.018, 0.016, 0.003), gunD, 0.44, 0.0, 0.036, R);
  add(C(0.012, 0.1, 12), blk, 0.44, 0.0, 0.054, R).rotation.z = Math.PI/2;
  add(C(0.0155, 0.022, 14), blk, 0.495, 0.0, 0.054, R).rotation.z = Math.PI/2;
  add(C(0.0135, 0.002, 14), M(0xe8e4d0, {roughness:0.3}), 0.507, 0.0, 0.054, R).rotation.z = Math.PI/2;
  add(C(0.011, 0.01, 10), rub, 0.388, 0.0, 0.054, R).rotation.z = Math.PI/2;

  root.traverse(o => { if(o.isMesh && isCamo(o.material)) cuv(o.geometry); });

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
  // SLING: rear swivel (butt, behind the right shoulder) over the right shoulder, diagonally across the chest
  // to the left hip and round the left side to the front swivel by the muzzle
  // =====================================================================
  root.updateMatrixWorld(true);
  const rsw = CH.worldToLocal(R.localToWorld(V(-0.2, -0.045, -0.034))), fsw = CH.worldToLocal(R.localToWorld(V(0.22, -0.02, -0.036)));
  const slp = [rsw, V(-0.2, 0.33, 0.2), V(-0.08, 0.335, 0.15), V(0.06, 0.32, 0.14), V(0.2, 0.235, 0.12), V(0.245, 0.12, 0.05),
    V(0.262, 0.0, -0.06), V(0.245, -0.09, -0.16), V(0.16, -0.12, -0.255), V(-0.02, -0.13, -0.285), V(-0.17, -0.12, -0.26), fsw];
  strapPath(CH, slp, 0.032, 0.004, od, V(0, 0.1, 0));
  A(rbox(0.04, 0.012, 0.034, 0.003), blk, 0.226, 0.2, 0.12, CH).rotation.z = -0.9;   // adjuster
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, 0.22, -0.028, -0.034, R);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, -0.2, -0.05, -0.034, R);

  // =====================================================================
  // HANDHELD GROUND-CONTROL STATION (parented to the right hand through the 'controller' joint)
  // x forward, y screen normal, z his right
  // =====================================================================
  const CT = J.controller, cgM = paint(0x3f4236, sm()), cgD = M(0x24261f, sm({roughness:0.7}));
  A(rbox(0.17, 0.03, 0.27, 0.01), cgM, 0, 0, 0, CT);                                   // rugged body
  for(const x of [-1, 1]) for(const z of [-1, 1]) A(rbox(0.035, 0.038, 0.035, 0.01), rub, x*0.072, 0, z*0.122, CT); // corner bumpers
  // screen with a drawn map / video feed
  const scv = document.createElement('canvas'); scv.width = 128; scv.height = 96; const sg2 = scv.getContext('2d');
  sg2.fillStyle = '#20342a'; sg2.fillRect(0, 0, 128, 96);
  sg2.strokeStyle = '#4f7a55'; sg2.lineWidth = 1; for(let i=0;i<9;i++){ sg2.beginPath(); sg2.moveTo(0, i*12 + 4); sg2.bezierCurveTo(40, i*12 - 6, 80, i*12 + 14, 128, i*12); sg2.stroke(); }
  sg2.strokeStyle = '#c9b46a'; sg2.lineWidth = 2; sg2.beginPath(); sg2.moveTo(8, 88); sg2.lineTo(50, 52); sg2.lineTo(96, 40); sg2.stroke();
  sg2.fillStyle = '#d24b3a'; sg2.fillRect(92, 36, 8, 8); sg2.fillStyle = '#60b0e0'; sg2.beginPath(); sg2.moveTo(50, 46); sg2.lineTo(56, 58); sg2.lineTo(44, 58); sg2.fill();
  sg2.fillStyle = '#0d1410'; sg2.fillRect(84, 4, 40, 28); sg2.strokeStyle = '#8fd18f'; sg2.strokeRect(84, 4, 40, 28); sg2.beginPath(); sg2.moveTo(104, 10); sg2.lineTo(104, 26); sg2.moveTo(96, 18); sg2.lineTo(112, 18); sg2.stroke();
  sg2.fillStyle = '#8fd18f'; sg2.fillRect(4, 4, 30, 4); sg2.fillRect(4, 11, 20, 3);
  const stx = new THREE.CanvasTexture(scv); stx.encoding = THREE.sRGBEncoding;
  const scr = add(new THREE.PlaneGeometry(0.19, 0.125), new THREE.MeshBasicMaterial({map:stx}), -0.006, 0.0158, 0, CT);
  scr.rotation.set(-Math.PI/2, 0, Math.PI/2);   // plane normal → +y, image top toward the far (x+) edge
  A(rbox(0.008, 0.004, 0.2, 0.002), cgD, 0.068, 0.016, 0, CT);
  for(let i=0;i<4;i++) add(C(0.0055, 0.006, 8), blk, -0.074, 0.016, -0.06 + i*0.04, CT);   // bezel buttons
  // side handle housings with thumbsticks, and the handgrips under them
  const gz = GRIP[2];
  for(const s of [-1, 1]){
    A(rbox(0.12, 0.04, 0.06, 0.012), cgM, -0.012, -0.004, s*gz, CT);
    add(C(0.012, 0.01, 12), cgD, 0.02, 0.019, s*gz, CT);
    add(C(0.004, 0.018, 8), blk, 0.02, 0.028, s*gz, CT);
    add(C(0.009, 0.006, 12), rub, 0.02, 0.039, s*gz, CT);                                 // thumbstick
    for(const dx of [-0.03, -0.05]) add(C(0.006, 0.006, 8), M(s > 0 ? 0xb03a2e : 0x3f6fa8, sm()), dx, 0.018, s*gz, CT);
    A(rbox(0.02, 0.01, 0.024, 0.003), blk, 0.045, 0.006, s*gz, CT);                       // shoulder button
    A(lathe([[0,-0.054],[0.014,-0.053],[0.017,-0.046],[0.0155,-0.014],[0.016,0.026],[0.016,0.05],[0,0.051]], 14), rub, GRIP[0], GRIP[1], s*gz, CT);
    for(let i=0;i<3;i++) A(new THREE.TorusGeometry(0.0162, 0.0018, 4, 14), cgD, GRIP[0], GRIP[1] - 0.02 - i*0.014, s*gz, CT).rotation.x = Math.PI/2;
    // folding antennas on the far corners
    const ab = V(0.07, 0.012, s*0.135);
    add(C(0.011, 0.018, 10), cgD, ab.x, ab.y + 0.006, ab.z, CT);
    A(rbox(0.016, 0.016, 0.016, 0.004), blk, ab.x, ab.y + 0.02, ab.z, CT);
    rod(CT, V(ab.x, ab.y + 0.024, ab.z), V(ab.x + 0.07, ab.y + 0.15, ab.z + s*0.02), 0.0075, blk, 8, 0.0055);
    add(new THREE.SphereGeometry(0.0062, 8, 6), blk, ab.x + 0.07, ab.y + 0.15, ab.z + s*0.02, CT);
  }
  // neck lanyard from the near corners up round his neck
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const a0 = V(-0.085, 0.01, s*0.11), a1 = CT.worldToLocal(NK.localToWorld(V(0.075, 0.03, s*0.05))), a2 = CT.worldToLocal(NK.localToWorld(V(0.0, 0.06, s*0.082)));
    const a3 = CT.worldToLocal(NK.localToWorld(V(-0.07, 0.07, s*0.03)));
    A(tube([a0, a0.clone().lerp(a1, 0.5).add(V(0, 0.03, 0)), a1, a2, a3], 0.0035, 20, 5), od, 0, 0, 0, CT);
    A(rbox(0.012, 0.01, 0.014, 0.003), blk, a0.x, a0.y + 0.004, a0.z, CT);
  }
  A(tube([CT.worldToLocal(NK.localToWorld(V(-0.07, 0.07, -0.03))), CT.worldToLocal(NK.localToWorld(V(-0.078, 0.072, 0))), CT.worldToLocal(NK.localToWorld(V(-0.07, 0.07, 0.03)))], 0.0035, 8, 5), od, 0, 0, 0, CT);

  // =====================================================================
  // SMALL QUADCOPTER clipped flat to the plate carrier front (nose up, top facing out, belly + gimbal to the chest)
  // drone coords: x nose, y top, z drone right
  // =====================================================================
  const DG = new THREE.Group(); CH.add(DG); DG.position.set(DRONE[0], DRONE[1], DRONE[2]);
  DG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1)));
  DG.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 24*D));   // follows the curve of the carrier, left of centre
  const drM = paint(0x4a4c42, sm()), drD = M(0x2a2b27, sm({roughness:0.6})), prop = M(0x1d1e1c, sm({roughness:0.5}));
  A(rbox(0.13, 0.04, 0.072, 0.012), drM, 0, 0, 0, DG);                                 // fuselage
  A(rbox(0.09, 0.014, 0.056, 0.006), drD, -0.015, 0.025, 0, DG);                        // battery on top
  A(rbox(0.012, 0.01, 0.03, 0.003), M(0x8c8a80, sm()), -0.062, 0.03, 0, DG);           // battery latch
  A(rbox(0.03, 0.02, 0.05, 0.006), drD, 0.07, 0.004, 0, DG);                            // nose sensor block
  for(const z of [-0.014, 0.014]) add(C(0.005, 0.004, 8), glassM, 0.086, 0.006, z, DG).rotation.z = Math.PI/2;   // obstacle cameras
  for(const z of [-0.02, 0.02]) add(C(0.004, 0.004, 8), glassM, -0.066, 0.004, z, DG).rotation.z = Math.PI/2;
  // gimbal camera under the nose (sits against the carrier)
  A(rbox(0.02, 0.012, 0.03, 0.004), drD, 0.05, -0.026, 0, DG);
  A(rbox(0.008, 0.026, 0.036, 0.003), drD, 0.05, -0.04, 0, DG);
  add(new THREE.SphereGeometry(0.016, 14, 10), drM, 0.054, -0.048, 0, DG);
  add(C(0.008, 0.006, 12), glassM, 0.068, -0.048, 0, DG).rotation.z = Math.PI/2;
  // arms, motors, two-blade props, legs
  for(const sx of [-1, 1]) for(const sz of [-1, 1]){
    const mp = V(sx*0.09, 0.006, sz*0.092);
    rod(DG, V(sx*0.035, 0.004, sz*0.025), mp, 0.0075, drM, 8);
    add(C(0.014, 0.026, 12), drD, mp.x, mp.y + 0.008, mp.z, DG);
    add(C(0.004, 0.008, 8), metal, mp.x, mp.y + 0.025, mp.z, DG);
    const ang = (sx*sz > 0 ? 20 : 70)*D;
    const bl = A(rbox(0.13, 0.003, 0.014, 0.0012), prop, mp.x, mp.y + 0.03, mp.z, DG); bl.rotation.y = ang;
    add(C(0.008, 0.006, 10), drD, mp.x, mp.y + 0.032, mp.z, DG);
    add(new THREE.TorusGeometry(0.069, 0.0042, 6, 24), drM, mp.x, mp.y + 0.03, mp.z, DG).rotation.x = Math.PI/2;   // prop guard
    rod(DG, V(mp.x + sx*0.069*0.707, mp.y + 0.03, mp.z + sz*0.069*0.707), V(mp.x + sx*0.012, mp.y + 0.012, mp.z + sz*0.012), 0.003, drM, 6); // guard strut
    rod(DG, V(mp.x, mp.y - 0.004, mp.z), V(mp.x, -0.05, mp.z), 0.004, drD, 6);          // landing leg (touches the carrier)
    add(new THREE.SphereGeometry(0.004, 6, 5), M(sx > 0 ? (sz > 0 ? 0x3cbf5a : 0xd23a2e) : 0xe8e4d0, sm()), mp.x + sx*0.012, mp.y, mp.z, DG);   // nav light
  }
  add(C(0.0025, 0.05, 6), blk, -0.06, 0.038, 0.026, DG).rotation.z = 0.5;               // GPS/datalink whip
  // clip: MOLLE mount plate on the carrier and two velcro straps over the arms
  A(rbox(0.06, 0.02, 0.05, 0.004), web, -0.01, -0.03, 0, DG);
  for(const x of [-0.035, 0.03]) strapPath(DG, [V(x, -0.05, -0.05), V(x, 0.03, -0.042), V(x, 0.03, 0.042), V(x, -0.05, 0.05)], 0.016, 0.003, blk, V(x, -0.02, 0));
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
