// JGSDF rifleman - the shared jointed infantry body (see 71-us-marine.js) standing alert at the high ready
// with a Howa Type 20 rifle. Dotted woodland camo, Type 88-style helmet, camo body armour, small pack.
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
const VFGX = 0.285;                                           // vertical foregrip position on the rifle

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.932, 0);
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
  // body attitude: knees soft, left foot stepped forward, head turned to scan his right
  J.hips.rotation.set(0, -14*D, 0);
  J.spine.rotation.set(0, -4*D, -3*D);
  J.chest.rotation.set(0, -6*D, -2*D);
  J.neck.rotation.set(0, -2*D, 2*D);
  J.head.rotation.set(0, -8*D, 0);
  J.l_clavicle.rotation.set(0, -16*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: feet planted (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.185, 0.095, -0.125), V(1, 0, -0.15), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.15, 0.095, 0.15), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -32*D, 0));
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
  // desired rifle: high ready - butt low against the right ribs, muzzle up at eye height
  const B = J.chest.localToWorld(V(0.262, 0.045, 0.105));
  const qR = qEuler(4*D, 38*D, 22*D, 'YZX');
  const org = B.clone().sub(V(-0.252, -0.05, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.35, -0.8, 1.0), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'jp-howa20', name:'JGSDF Rifleman (Howa Type 20)', nation:'Japan',
  role:'Japanese rifleman with a Howa Type 20 rifle, standing alert',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // dotted woodland: clusters of round spots in three colours over a mid green
  function dots(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const dot = (x, y, q) => { for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.arc(x+ox, y+oy, q, 0, 6.3); g.fill(); } };
    cols.forEach(([c, blobs, size, loose]) => { g.fillStyle = c;
      for(let k=0;k<blobs;k++){ const cx = r()*n, cy = r()*n, an = r()*3.14, ex = size*(0.7+r()*0.8), ey = size*(0.35+r()*0.4);
        for(let j=0;j<20;j++){ const a = r()*6.283, q = Math.pow(r(), 0.6), u = Math.cos(a)*q*ex, v = Math.sin(a)*q*ey;
          dot(cx + u*Math.cos(an) - v*Math.sin(an), cy + u*Math.sin(an) + v*Math.cos(an), 2.6 + r()*3.6); } }
      for(let k=0;k<loose;k++) dot(r()*n, r()*n, 1.8 + r()*2.4); });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const JC = [['#2c4024', 20, 25, 60], ['#5c4329', 15, 22, 50], ['#1b1d17', 9, 17, 36]];
  const uni = dots(5, '#566840', JC, '#48573a');
  const cover = dots(9, '#566840', JC, '#48573a');
  const vest = dots(14, '#50603b', JC, '#435236');
  const coy = paint(0x4a5535, sm()), coyD = paint(0x3a442b, sm()), web = paint(0x434d31, sm());
  const tanM = paint(0x5b6644, sm()), od = paint(0x3d4530, sm());
  const skin = paint(0xd2a27c, sm({roughness:0.78})), skinD = paint(0xad7a5a, sm()), brow = M(0x17130f, sm());
  const glove = paint(0x2d2f2a, sm()), gloveD = paint(0x1d1f1c, sm());
  const bootM = paint(0x2c2824, sm({roughness:0.6})), bootD = paint(0x1f1c19, sm()), sole = M(0x141312, sm()), lace = M(0x3b3832, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x5a594e, sm()), gry = M(0x47483f, sm({roughness:0.62})), gryD = M(0x35362f, sm({roughness:0.65})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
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
  const isCamo = m => m === uni || m === cover || m === vest;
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

  // ---------- body armour: full camo vest with a raised collar and shoulder pads ----------
  const FO = [0.150, 0.190], BO = [0.146, 0.189];
  const P = (pts, y0, y1, mat, b) => { const m = plate(pts, y0, y1, mat, CH, b); if(isCamo(mat)) cuv(m.geometry); return m; };
  P(crescent(0.112, 0.172, FO[0], FO[1], -62, 62, 16), -0.135, 0.16, vest, 0.008);
  P(crescent(0.112, 0.172, FO[0]-0.003, FO[1], -44, 44, 12), 0.155, 0.212, vest, 0.008);
  P(crescent(0.112, 0.172, BO[0], BO[1], 118, 242, 16), -0.135, 0.17, vest, 0.008);
  P(crescent(0.112, 0.172, BO[0]-0.003, BO[1], 136, 224, 12), 0.165, 0.222, vest, 0.008);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 56 : -124, t1 = s > 0 ? 124 : -56;
    P(crescent(0.112, 0.172, 0.134, 0.191, t0, t1, 14), -0.13, 0.05, vest, 0.005);
    P(crescent(0.132, 0.189, 0.138, 0.195, t0+3, t1-3, 14), -0.045, -0.02, web, 0.002);       // side strap
    P(crescent(0.134, 0.19, 0.142, 0.199, s*76-6, s*76+6, 4), -0.05, -0.015, blk, 0.002);     // its buckle
    for(const tc of [68, 90, 112]){ const tt = s*tc; P(crescent(0.132, 0.189, 0.138, 0.196, tt-9, tt+9, 5), -0.005, 0.035, team, 0.002); }
    const st = A(new THREE.TorusGeometry(0.128, 0.012, 8, 22, Math.PI), vest, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 3.0);
    A(ell(0.082, 0.02, 0.046, 14, 8), vest, -0.006, 0.284, 0.108*s, CH);                       // shoulder pad
    A(rbox(0.024, 0.042, 0.042, 0.004), web, 0.137, 0.196, 0.1*s, CH).rotation.z = -0.5;
    A(rbox(0.008, 0.024, 0.05, 0.003), blk, 0.153, 0.19, 0.1*s, CH).rotation.z = -0.5;
  }
  // ballistic collar, open at the throat
  A(new THREE.LatheGeometry([[0.082,0.25],[0.094,0.262],[0.096,0.30],[0.089,0.318],[0.080,0.312],[0.078,0.262]].map(p => new THREE.Vector2(p[0], p[1])), 26, 0.62 + Math.PI/2 - Math.PI/2, Math.PI*2), vest, -0.012, 0, 0, CH).scale.set(0.95, 1, 1.02);
  A(rbox(0.012, 0.03, 0.045, 0.004), coyD, 0.079, 0.283, 0, CH);                               // collar closure tab
  // MOLLE rows, front and back
  for(const y of [0.018, 0.056, 0.094, 0.132]) P(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -46, 46, 12), y, y+0.02, web, 0.002);
  // three double magazine pouches with long flaps
  for(const th of [-24, 0, 24]){
    onEll(A(rbox(0.056, 0.13, 0.071, 0.009), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.07, 0.024);
    onEll(A(rbox(0.062, 0.055, 0.075, 0.008), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.016, 0.027);
    onEll(A(rbox(0.006, 0.045, 0.02, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.05, 0.056);
    onEll(A(rbox(0.006, 0.012, 0.026, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], th, -0.048, 0.059);
    onEll(A(rbox(0.004, 0.004, 0.062, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.11, 0.052);
  }
  // map / notebook pouch on the upper chest, small light clipped beside it
  onEll(A(rbox(0.026, 0.085, 0.12, 0.007), vest, 0, 0, 0, CH), FO[0], FO[1], -10, 0.092, 0.012);
  onEll(A(rbox(0.008, 0.03, 0.124, 0.003), coyD, 0, 0, 0, CH), FO[0], FO[1], -10, 0.123, 0.025);
  onEll(A(rbox(0.004, 0.03, 0.05, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], -10, 0.082, 0.026);
  const tl = onEll(A(C(0.013, 0.075, 12), coyD, 0, 0, 0, CH), FO[0], FO[1], -36, 0.115, 0.014);
  const tl2 = onEll(A(C(0.017, 0.022, 12), coyD, 0, 0, 0, CH), FO[0], FO[1], -36, 0.152, 0.018); tl2.rotation.z = -Math.PI/2;
  onEll(add(C(0.014, 0.003, 12), glassM, 0, 0, 0, CH), FO[0], FO[1], -36, 0.152, 0.03).rotation.z = -Math.PI/2;
  // grenade pouch left, medical pouch left rear, utility right rear
  onEll(A(rbox(0.05, 0.085, 0.055, 0.01), coy, 0, 0, 0, CH), 0.134, 0.191, -56, -0.085, 0.02);
  onEll(A(rbox(0.054, 0.028, 0.059, 0.006), coyD, 0, 0, 0, CH), 0.134, 0.191, -56, -0.04, 0.022);
  onEll(A(rbox(0.05, 0.11, 0.09, 0.012), coy, 0, 0, 0, CH), 0.134, 0.191, -128, -0.075, 0.022);
  onEll(A(rbox(0.006, 0.03, 0.03, 0.003), mats.red, 0, 0, 0, CH), 0.134, 0.191, -128, -0.07, 0.048);
  onEll(A(rbox(0.05, 0.1, 0.09, 0.012), coy, 0, 0, 0, CH), 0.134, 0.191, 128, -0.08, 0.022);
  onEll(A(rbox(0.054, 0.034, 0.094, 0.008), coyD, 0, 0, 0, CH), 0.134, 0.191, 128, -0.035, 0.024);
  // handset radio on the left chest strap, curly lead over the shoulder
  A(rbox(0.026, 0.07, 0.038, 0.006), gunD, 0.15, 0.17, -0.128, CH).rotation.z = -0.35;
  A(rbox(0.006, 0.03, 0.028, 0.002), blk, 0.165, 0.172, -0.128, CH).rotation.z = -0.35;
  A(tube([V(0.138, 0.2, -0.128), V(0.08, 0.275, -0.128), V(0.0, 0.31, -0.12), V(-0.09, 0.285, -0.11), V(-0.16, 0.21, -0.09)], 0.004, 24, 5), blk, 0, 0, 0, CH);

  // ---------- three-day pack: camo bag, lid, side pockets, compression straps, entrenching tool ----------
  A(rbox(0.13, 0.34, 0.25, 0.03), vest, -0.205, 0.015, 0, CH);
  A(rbox(0.145, 0.055, 0.262, 0.022), vest, -0.207, 0.19, 0, CH);                              // lid
  A(rbox(0.05, 0.17, 0.2, 0.018), vest, -0.282, -0.045, 0, CH);                                // outer pocket
  A(rbox(0.008, 0.006, 0.18, 0.002), blk, -0.302, 0.028, 0, CH);                               // zip
  A(rbox(0.05, 0.016, 0.05, 0.005), web, -0.19, 0.224, 0, CH);                                 // grab handle
  for(const z of [-0.075, 0.075]){
    A(rbox(0.008, 0.33, 0.022, 0.003), web, -0.273, 0.03, z, CH);
    A(rbox(0.012, 0.022, 0.03, 0.003), blk, -0.277, 0.115, z, CH);
    A(rbox(0.15, 0.007, 0.022, 0.003), web, -0.207, 0.218, z, CH);
  }
  for(const s of [-1,1]) for(const y of [-0.09, 0.08]) A(rbox(0.12, 0.018, 0.008, 0.003), web, -0.205, y, 0.126*s, CH);
  const et = A(rbox(0.03, 0.11, 0.1, 0.012), coyD, -0.316, -0.04, 0, CH); et.rotation.x = 0.08; // folding shovel cover
  A(rbox(0.008, 0.016, 0.11, 0.003), web, -0.332, -0.01, 0, CH);
  A(C(0.05, 0.27, 14), coyD, -0.215, -0.19, 0, CH).rotation.x = Math.PI/2;                     // rolled poncho under the pack
  for(const z of [-0.08, 0.08]) A(new THREE.TorusGeometry(0.051, 0.005, 6, 18), web, -0.215, -0.19, z, CH);
  // whip aerial from the pack's left side pocket
  A(rbox(0.07, 0.13, 0.035, 0.008), coy, -0.205, 0.0, -0.135, CH);
  add(C(0.009, 0.03, 10), blk, -0.205, 0.075, -0.137, CH);
  rod(CH, V(-0.205, 0.085, -0.137), V(-0.235, 0.46, -0.13), 0.0028, blk, 6, 0.0018);

  // ---------- pistol belt: canteen on the right rear, bayonet on the left hip ----------
  A(lathe([[0.170,0.045],[0.178,0.047],[0.178,0.083],[0.170,0.085]], 26).scale(0.7, 1, 1), od, -0.004, 0, 0, H);
  A(rbox(0.014, 0.045, 0.06, 0.004), blk, 0.123, 0.065, 0, H);
  A(rbox(0.055, 0.12, 0.09, 0.02), coy, -0.095, 0.005, 0.145, H).rotation.y = 0.85;            // canteen cover
  A(rbox(0.058, 0.03, 0.094, 0.008), coyD, -0.095, 0.045, 0.145, H).rotation.y = 0.85;
  add(C(0.014, 0.024, 12), blk, -0.095, 0.072, 0.145, H);
  const by = new THREE.Group(); H.add(by); by.position.set(0.025, 0.05, -0.186); by.rotation.set(0.10, 0, 0.12);
  A(rbox(0.034, 0.06, 0.014, 0.004), web, 0, 0, 0, by);                                        // frog
  A(rbox(0.026, 0.2, 0.014, 0.005), gryD, 0, -0.10, -0.008, by);                                // scabbard
  A(rbox(0.03, 0.016, 0.018, 0.003), metal, 0, 0.012, -0.008, by);
  A(rbox(0.024, 0.1, 0.02, 0.006), blk, 0, 0.065, -0.008, by);                                 // hilt

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.022, 0.034, 14, 10), skin, 0.069, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.022, 0.019, 0.026, 12, 8), skin, 0.0585, 0.055, 0.0405*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = 0.06*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(ell(0.006, 0.0042, 0.019, 12, 6), skinD, 0.0935, 0.018, 0, HD);                  // mouth
  // eyes
  for(const s of [-1,1]){
    A(ell(0.008, 0.0062, 0.0125, 10, 8), M(0xe6dfd2, sm({roughness:0.5})), 0.0955, 0.079, 0.031*s, HD);
    A(ell(0.0028, 0.0052, 0.0056, 8, 6), M(0x1d1511, sm({roughness:0.3})), 0.1025, 0.079, 0.0305*s, HD);
    A(ell(0.0085, 0.0034, 0.0145, 10, 6), skinD, 0.0965, 0.0855, 0.031*s, HD);      // upper lid
    A(ell(0.0075, 0.0026, 0.0125, 10, 6), skinD, 0.0945, 0.0725, 0.031*s, HD);      // lower lid
  }
  // ---------- helmet: Type 88 style - deep over the ears, short brim, camo cloth cover ----------
  const hc = V(0.004, 0.106, 0), ha = 0.136, hb = 0.13, hcz = 0.122;
  const smst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const thMax = ph => 1.53 + 0.36*smst(0.72, 1.25, Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)))) - 0.05*smst(2.2, 3.0, Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))));
  const flare = (ph, th) => 1 + 0.085*smst(thMax(ph)-0.42, thMax(ph), th) + 0.05*Math.max(0, Math.cos(ph))*smst(thMax(ph)-0.2, thMax(ph), th);
  const hpt = (ph, th, k=1) => { const f = k*flare(ph, th); return V(hc.x + ha*f*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*f*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth){
    const nP = 56, nT = 18, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x3a4030), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.014, 0.02)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<64;j++){ const ph = j/64*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.004)); }
  add(tube(rimPts, 0.0045, 96, 6, true), od, 0, 0, 0, HD);
  // elastic band with the team-colour band on each side
  const band = (p0, p1, k, mat, r, th=1.2) => { const pts = []; for(let j=0;j<=24;j++){ const ph = p0 + (p1-p0)*j/24; pts.push(hpt(ph, th, k)); } return add(tube(pts, r, 40, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.006);
  for(const s of [-1,1]) band(s*50*D, s*130*D, 1.034, team, 0.0085);
  // stitched cover seams front-to-back either side of the crown, plus foliage loops
  for(const s of [-1,1]){ const sm2 = []; for(let i=0;i<=14;i++){ const u = -1 + 2*i/14; const x = 0.125*u, z = 0.05*s*Math.sqrt(Math.max(0, 1 - 0.75*u*u));
      const q = 1 - (x/ha)*(x/ha) - (z/hcz)*(z/hcz); sm2.push(V(hc.x + x*1.018, hc.y + hb*1.018*Math.sqrt(Math.max(0.0, q)), z*1.018)); }
    A(tube(sm2, 0.0026, 30, 4), cover, 0, 0, 0, HD); }
  for(let k=0;k<8;k++){ const ph = (22.5 + k*45)*D, p = hpt(ph, 0.92, 1.02), l = A(rbox(0.005, 0.014, 0.034, 0.002), od, p.x, p.y, p.z, HD);
    l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...(() => { const X = p.clone().sub(hc).normalize(), Z = V(-Math.sin(ph), 0, Math.cos(ph)), Y = new THREE.Vector3().crossVectors(Z, X).normalize(); return [X, Y, new THREE.Vector3().crossVectors(X, Y)]; })())); }
  // name-tape strip on the back of the band
  { const p = hpt(Math.PI, 1.2, 1.045); A(rbox(0.006, 0.02, 0.05, 0.002), tanM, p.x, p.y, p.z, HD); }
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
  // HOWA TYPE 20 (parented to the right hand through the 'rifle' joint). 0.85 m long, 330 mm barrel.
  // =====================================================================
  const R = J.rifle;
  const zc = (r, h, mat, x, y, z, n=10) => { const m = add(C(r, h, n), mat, x, y, z, R); m.rotation.x = Math.PI/2; return m; };
  const xc = (r, h, mat, x, y, z, n=12, r2) => { const m = add(C(r, h, n, r2), mat, x, y, z, R); m.rotation.z = -Math.PI/2; return m; };
  // one-piece upper running right through into the handguard, slab sided with chamfered top
  extrude([[-0.03,-0.016],[0.20,-0.016],[0.20,-0.026],[0.418,-0.026],[0.424,-0.012],[0.424,0.022],[0.414,0.032],[-0.022,0.032],[-0.03,0.022]], 0.040, gry, 0, R, 0.006);
  A(rbox(0.215, 0.02, 0.044, 0.005), gry, 0.31, -0.012, 0, R);
  A(rbox(0.44, 0.009, 0.0215, 0.002), gryD, 0.195, 0.0355, 0, R);                              // full-length top rail
  for(let i=0;i<27;i++) A(rbox(0.0065, 0.0045, 0.0225, 0.001), gunD, -0.018 + i*0.0163, 0.0415, 0, R);
  // lower receiver, magazine well with flared mouth
  extrude([[-0.028,-0.014],[-0.028,-0.036],[0.02,-0.052],[0.092,-0.052],[0.096,-0.080],[0.176,-0.080],[0.182,-0.05],[0.182,-0.014]], 0.032, gryD, 0, R, 0.004);
  A(rbox(0.086, 0.012, 0.038, 0.003), gryD, 0.136, -0.079, 0, R);
  for(const s of [-1,1]){
    A(rbox(0.05, 0.022, 0.004, 0.0015), gry, 0.137, -0.055, 0.0165*s, R);                      // well side panel
    for(const x of [-0.012, 0.172]) zc(0.0042, 0.004, metal, x, -0.026, 0.0175*s, 8);
    zc(0.0075, 0.006, gunD, 0.036, -0.034, 0.018*s); A(rbox(0.024, 0.006, 0.004, 0.0015), gunD, 0.046, -0.031, 0.0215*s, R).rotation.z = 0.3; // selector
    A(rbox(0.018, 0.012, 0.004, 0.0015), gunD, 0.09, -0.043, 0.0175*s, R);                     // magazine catch
    // M-LOK slots and a rail cover panel each side
    for(let i=0;i<4;i++) A(rbox(0.032, 0.008, 0.003, 0.0012), blk, 0.232 + i*0.047, 0.006, 0.0205*s, R);
    for(let i=0;i<4;i++) A(rbox(0.032, 0.007, 0.003, 0.0012), blk, 0.232 + i*0.047, -0.013, 0.0222*s, R);
    // forward-set charging handle slot
    A(rbox(0.115, 0.006, 0.003, 0.0012), blk, 0.142, 0.019, 0.0202*s, R);
  }
  A(rbox(0.014, 0.012, 0.03, 0.004), gunD, 0.186, 0.019, -0.033, R);                            // charging handle, left
  A(rbox(0.07, 0.02, 0.003, 0.001), gunD, 0.108, 0.002, 0.0205, R);                            // ejection port
  A(rbox(0.05, 0.012, 0.003, 0.001), metal, 0.11, 0.003, 0.0215, R);
  A(rbox(0.012, 0.018, 0.009, 0.003), gry, 0.064, 0.003, 0.022, R);                            // brass deflector
  A(rbox(0.026, 0.01, 0.004, 0.0015), gunD, 0.07, -0.022, -0.0185, R);                         // bolt release
  // pistol grip, guard, trigger
  extrude([[0.018,-0.045],[0.066,-0.05],[0.056,-0.08],[0.040,-0.168],[-0.008,-0.168],[0.002,-0.12],[0.008,-0.08]], 0.031, blk, 0, R, 0.006);
  A(rbox(0.05, 0.007, 0.034, 0.003), gryD, 0.017, -0.169, 0, R);
  A(rbox(0.056, 0.006, 0.013, 0.002), gryD, 0.079, -0.086, 0, R); A(rbox(0.006, 0.02, 0.013, 0.002), gryD, 0.105, -0.078, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.064, 0, R).rotation.z = 0.2;
  // magazine: ribbed polymer with a clear round-count window
  extrude([[0.106,-0.075],[0.168,-0.075],[0.175,-0.125],[0.189,-0.175],[0.209,-0.225],[0.147,-0.243],[0.133,-0.19],[0.117,-0.13]], 0.025, blk, 0, R, 0.004);
  A(rbox(0.074, 0.014, 0.033, 0.004), gunD, 0.180, -0.238, 0, R).rotation.z = -0.26;
  for(const s of [-1,1]){ const w = A(rbox(0.012, 0.085, 0.003, 0.001), M(0x8d8668, {roughness:0.35, flatShading:false}), 0.166, -0.152, 0.0125*s, R); w.rotation.z = 0.25;
    for(let k=0;k<3;k++) A(rbox(0.03, 0.005, 0.003, 0.001), gunD, 0.136 + k*0.009, -0.13 - k*0.026, 0.0128*s, R).rotation.z = -0.22; }
  // telescoping, side-folding stock with adjustable cheek piece
  A(rbox(0.026, 0.052, 0.04, 0.005), gunD, -0.04, -0.004, 0, R);                               // hinge block
  zc(0.007, 0.05, metal, -0.045, -0.004, 0);
  A(rbox(0.12, 0.034, 0.028, 0.007), gryD, -0.10, 0.004, 0, R);                                // strut
  extrude([[-0.098,0.024],[-0.232,0.024],[-0.242,0.014],[-0.242,-0.108],[-0.222,-0.112],[-0.196,-0.07],[-0.125,-0.034],[-0.098,-0.026]], 0.040, gry, 0, R, 0.007);
  A(rbox(0.086, 0.014, 0.036, 0.006), gryD, -0.165, 0.031, 0, R);                              // cheek piece
  A(rbox(0.014, 0.142, 0.043, 0.006), rub, -0.246, -0.041, 0, R);
  for(let k=0;k<5;k++) A(rbox(0.004, 0.005, 0.044, 0.0015), blk, -0.2525, 0.01 - k*0.026, 0, R);
  for(const s of [-1,1]){ A(rbox(0.06, 0.012, 0.004, 0.0015), blk, -0.17, -0.012, 0.0195*s, R); zc(0.007, 0.006, metal, -0.215, -0.045, 0.021*s, 8); zc(0.006, 0.005, gunD, -0.14, 0.012, 0.0195*s, 8); }
  // barrel, gas block with regulator above it, three-prong flash hider
  xc(0.0092, 0.16, gunD, 0.49, 0.0, 0);
  A(rbox(0.034, 0.04, 0.024, 0.005), gunD, 0.436, 0.008, 0, R);
  xc(0.0075, 0.03, metal, 0.462, 0.021, 0, 10); xc(0.0095, 0.007, gunD, 0.475, 0.021, 0, 10);
  xc(0.0125, 0.02, gunD, 0.545, 0, 0); xc(0.0095, 0.05, gunD, 0.57, 0, 0);
  for(let k=0;k<3;k++){ const a = k*2.094; A(rbox(0.05, 0.0065, 0.008, 0.002), gunD, 0.578, Math.cos(a)*0.0095, Math.sin(a)*0.0095, R).rotation.x = a; }
  A(rbox(0.02, 0.014, 0.012, 0.003), gunD, 0.505, -0.011, 0, R);                               // bayonet lug
  // folding iron sights
  for(const x of [0.004, 0.398]){ A(rbox(0.03, 0.01, 0.022, 0.003), gunD, x, 0.046, 0, R); A(rbox(0.008, 0.03, 0.016, 0.003), gunD, x, 0.064, 0, R); }
  // low-power optic: compact red dot on a riser, with a flip-to-side magnifier behind it
  A(rbox(0.048, 0.02, 0.028, 0.004), gunD, 0.14, 0.050, 0, R);
  xc(0.021, 0.062, blk, 0.14, 0.078, 0, 16); for(const x of [0.107, 0.173]) xc(0.0225, 0.008, gunD, x, 0.078, 0, 16);
  for(const x of [0.1025, 0.1775]) xc(0.018, 0.002, glassM, x, 0.078, 0, 16);
  add(C(0.009, 0.014, 10), gunD, 0.14, 0.103, 0, R); zc(0.009, 0.014, gunD, 0.14, 0.078, 0.025);
  A(rbox(0.034, 0.016, 0.026, 0.004), gunD, 0.058, 0.050, 0, R);
  xc(0.0165, 0.066, blk, 0.056, 0.074, 0, 14); xc(0.0185, 0.018, gunD, 0.028, 0.074, 0, 14); xc(0.0145, 0.002, glassM, 0.0185, 0.074, 0, 14);
  // infrared laser box, right side weapon light, pressure pad lead
  A(rbox(0.062, 0.024, 0.036, 0.004), gryD, 0.335, 0.054, 0, R);
  for(const z of [-0.009, 0.009]) xc(0.006, 0.004, glassM, 0.367, 0.055, z, 10);
  A(rbox(0.026, 0.014, 0.014, 0.003), gunD, 0.375, 0.004, 0.027, R);
  xc(0.0115, 0.075, blk, 0.385, 0.006, 0.042); xc(0.0145, 0.02, blk, 0.428, 0.006, 0.042); xc(0.0125, 0.002, M(0xe8e4d0, {roughness:0.3}), 0.439, 0.006, 0.042);
  A(tube([V(0.348, 0.006, 0.042), V(0.325, 0.02, 0.034), V(0.312, 0.046, 0.017)], 0.0024, 12, 5), blk, 0, 0, 0, R);
  // vertical grip that hides a small folding bipod
  A(rbox(0.06, 0.012, 0.026, 0.003), blk, VFGX, -0.034, 0, R);
  A(lathe([[0,-0.142],[0.016,-0.141],[0.018,-0.133],[0.0155,-0.1],[0.0165,-0.06],[0.018,-0.044],[0,-0.038]], 14), blk, VFGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0158, 0.0018, 4, 14), gunD, VFGX, -0.066 - i*0.015, 0, R).rotation.x = Math.PI/2;
  for(const s of [-1,1]) A(rbox(0.014, 0.018, 0.008, 0.002), metal, VFGX, -0.146, 0.007*s, R);
  // sling mounts
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.215, -0.014, -0.029, R); A(rbox(0.014, 0.012, 0.01, 0.002), gunD, 0.215, -0.004, -0.024, R);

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
  const sl0 = [V(0.178, 0.165, -0.06), V(0.13, 0.262, -0.085), V(0.0, 0.318, -0.1), V(-0.12, 0.27, -0.09), V(-0.165, 0.2, -0.04), V(-0.168, 0.1, 0.06), V(-0.158, 0.04, 0.12), V(-0.10, 0.045, 0.176), V(0.0, 0.045, 0.206), V(0.08, 0.045, 0.186)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.032, 0.004, od, sc);
  const ladder = A(rbox(0.012, 0.03, 0.04, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const frontW = CH.localToWorld(sl[0].clone()), rearW = CH.localToWorld(sl[sl.length-1].clone());
  const fL = toL(R, frontW), rL = toL(R, rearW);
  strap(R, V(0.215, -0.022, -0.030), fL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  strap(R, V(-0.215, -0.045, 0.026), rL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, 0.215, -0.026, -0.030, R);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, -0.215, -0.05, 0.022, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
