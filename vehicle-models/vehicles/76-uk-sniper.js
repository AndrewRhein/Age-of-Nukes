// British Army sniper — same jointed base figure as the US Marine (chain of THREE.Group bones on the real joint
// centres), lying PRONE behind an L115A3 on its bipod: cheek on the stock, eye behind the scope, right hand on the
// grip, left fist under the stock. Multi-terrain style camo, boonie hat, partial ghillie cape. Axes: +X front, +Y up, +Z his right.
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
// L115A3 layout in rifle coordinates (x along the bore, y up; origin at the rear of the action)
const SCOPEY = 0.072, OCULARX = -0.085, EYERELIEF = 0.075, STOCKX = -0.165, STOCKY = -0.088, BIPODX = 0.47;
// pose parameters (degrees / metres)
const P = {hipY:0.17, yaw:-12, spX:0, spY:0, spZ:4, chX:0, chY:0, chZ:6, nkX:0, nkY:0, nkZ:34, hdX:-8, hdY:6, hdZ:22,
  lA:[-0.80, 0.05, -0.40], rA:[-0.84, 0.06, 0.06], rYaw:0, rPitch:0, rPole:[0.1, -1, 0.35], lPole:[0.2, -1, -0.6]};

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
  // ---- PRONE: body lies along +X (head forward), chest down, propped on the elbows ----
  J.hips.position.set(0, P.hipY, 0);
  J.hips.rotation.set(0, P.yaw*D, -84*D, 'YZX');            // lie down (spine -> +X), legs angled off to the left
  J.spine.rotation.set(P.spX*D, P.spY*D, P.spZ*D);
  J.chest.rotation.set(P.chX*D, P.chY*D, P.chZ*D);
  J.neck.rotation.set(P.nkX*D, P.nkY*D, P.nkZ*D);
  J.head.rotation.set(P.hdX*D, P.hdY*D, P.hdZ*D);
  J.l_clavicle.rotation.set(22*D, 0, 6*D);     // shoulders hunched forward, as in a real prone position
  J.r_clavicle.rotation.set(-38*D, 0, 10*D);
  root.updateMatrixWorld(true);
  // legs: straight back and spread, knees down, toes dug into the ground
  ik2(J.l_thigh, J.l_shin, V(P.lA[0], P.lA[1], P.lA[2]), V(0.1, -0.6, -1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(P.rA[0], P.rA[1], P.rA[2]), V(0.1, -0.6, 1), LTH, LSH, -1);
  const footQ = (tx, ty, tz) => { const X = V(tx, ty, tz).normalize(), Y = V(1, 0, 0); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); };
  setWQ(J.l_foot, footQ(-1, -0.5, -0.3)); setWQ(J.r_foot, footQ(-1, -0.5, 0.25));
  root.updateMatrixWorld(true);
  // fingers: right index on the trigger, left hand a loose fist under the stock
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [38, 46] : [72, 84], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  // left fist under the stock: thumb side up against the stock, fingers across to the right, wrist on the left
  const LHinR = (() => { const m = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0.25, 0, -1).normalize(), V(-1, 0, -0.25).normalize());
    const off = V(0.05, -0.062, 0).applyMatrix4(m); m.setPosition(V(STOCKX, STOCKY, 0).sub(off)); return m; })();
  // rifle: scope axis runs through the right eye, bore along +X
  root.updateMatrixWorld(true);
  const E = J.head.localToWorld(V(0.092, 0.078, 0.032));
  const qR = qEuler(0, P.rYaw*D, P.rPitch*D, 'YZX');
  const org = E.clone().sub(V(OCULARX - EYERELIEF, SCOPEY, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(P.rPole[0], P.rPole[1], P.rPole[2]), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(P.lPole[0], P.lPole[1], P.lPole[2]), LUA, LFA, 1);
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
  id:'uk-sniper', name:'British Army Sniper', nation:'United Kingdom',
  role:'Sniper (L115A3 long-range rifle)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // multi-terrain style camo of our own: soft overlapping blobs on khaki + thin dark branch strokes
  function mtp(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const blob = (cx, cy, sz) => { const k = 3 + Math.floor(r()*3);
      for(let i=0;i<k;i++){ const ox = cx + (r()-0.5)*sz*1.3, oy = cy + (r()-0.5)*sz*1.6;
        for(const dx of [-n,0,n]) for(const dy of [-n,0,n]){ g.beginPath(); g.ellipse(ox+dx, oy+dy, sz*(0.35+r()*0.4), sz*(0.5+r()*0.6), (r()-0.5)*0.8, 0, Math.PI*2); g.fill(); } } };
    cols.forEach(([c, count, size, kind]) => { g.fillStyle = c; g.strokeStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n;
        if(kind === 'twig'){ g.lineWidth = 1 + r()*1.2; for(const dx of [-n,0,n]) for(const dy of [-n,0,n]){ g.beginPath(); let x = cx+dx, y = cy+dy; g.moveTo(x, y);
            for(let j=0;j<4;j++){ x += (r()-0.5)*size; y += r()*size*0.9; g.lineTo(x, y); } g.stroke(); } }
        else blob(cx, cy, size*(0.7+r()*0.6)); } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const MTPC = [['#59603a', 30, 7], ['#6a563b', 24, 6], ['#9a9070', 14, 5], ['#424729', 22, 5], ['#2f281c', 24, 7, 'twig']];
  const uni = mtp(3, '#7a7353', MTPC, '#6c6649');
  const cover = mtp(11, '#7a7353', MTPC, '#6c6649');
  const coy = cover, coyD = paint(0x5e5a40, sm()), web = paint(0x6f6a4c, sm());
  const tanM = paint(0x8f8562, sm()), od = paint(0x55573c, sm());
  const skin = paint(0xd6a789, sm({roughness:0.78})), skinD = paint(0xb07f63, sm()), brow = M(0x6a4a2e, sm());
  const facePaint = paint(0x4d5232, sm()), facePaintB = paint(0x3b3424, sm());
  const glove = paint(0x5d5a42, sm()), gloveD = paint(0x3f3d2f, sm());
  const bootM = paint(0x5a4533, sm()), bootD = paint(0x45352a, sm()), sole = M(0x2a2622, sm()), lace = M(0x4e4234, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x8f7d5d, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const hessian = [paint(0x7d6a48, sm()), paint(0x5f5a3a, sm()), paint(0x8c7d55, sm()), paint(0x4b4a30, sm()), paint(0x6b5a3c, sm())];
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
  // low-profile front: a flat admin panel only (he lies on it)
  onEll(A(rbox(0.016, 0.09, 0.15, 0.006), coy, 0, 0, 0, CH), FO[0], FO[1], 0, 0.05, 0.006);
  onEll(A(rbox(0.004, 0.006, 0.13, 0.002), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.09, 0.015);
  onEll(A(rbox(0.004, 0.035, 0.09, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.04, 0.015);   // blank velcro field
  // grenade pouches on right cummerbund, IFAK on left front, dump/utility pouch on left
  for(const th of [50, 62]){ onEll(A(rbox(0.05, 0.08, 0.05, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.075, 0.024);
    onEll(A(rbox(0.054, 0.026, 0.054, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.03, 0.026); }
  onEll(A(rbox(0.055, 0.11, 0.08, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.026);
  onEll(A(rbox(0.008, 0.07, 0.03, 0.003), web, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.054);    // pull tab
  onEll(A(rbox(0.004, 0.014, 0.06, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, -58, 0.0, 0.054);
  function red(){ return mats.red; }
  // compact radio in a pouch on the left side, short antenna bent back along the body, PTT lead to the left strap
  const radio = onEll(A(rbox(0.05, 0.11, 0.07, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -100, -0.05, 0.026);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.04, 0.05, 0.058, 0.006), gunD, 0.002, 0.064, 0, rg);
  add(C(0.008, 0.016, 10), blk, 0.002, 0.096, 0.014, rg); add(C(0.006, 0.014, 10), blk, 0.002, 0.096, -0.012, rg);
  rod(rg, V(0.002, 0.1, 0.014), V(0.01, 0.12, 0.014), 0.004, blk, 6);
  rod(rg, V(0.01, 0.118, 0.014), V(0.02, -0.08, 0.014), 0.0028, blk, 6, 0.0022);      // antenna folded back
  A(tube([V(-0.03, 0.06, -0.21), V(0.02, 0.16, -0.19), V(0.1, 0.22, -0.14), V(0.14, 0.17, -0.1)], 0.004, 20, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // IFAK low on the right side
  onEll(A(rbox(0.05, 0.1, 0.09, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 100, -0.06, 0.026);
  onEll(A(rbox(0.012, 0.028, 0.036, 0.004), red(), 0, 0, 0, CH), 0.128, 0.19, 100, -0.004, 0.05);

  // ---------- partial ghillie cape: netting yoke over the shoulders and back, hessian strips tied to it ----------
  const CI = [0.156, 0.192], CO = [0.166, 0.202];
  plate(crescent(CI[0], CI[1], CO[0], CO[1], 124, 236, 16), -0.11, 0.22, hessian[1], CH, 0.01);      // back panel
  for(const y of [-0.06, 0.03, 0.12]) plate(crescent(CO[0]-0.002, CO[1]-0.002, CO[0]+0.004, CO[1]+0.004, 118, 242, 14), y, y+0.008, coyD, CH, 0.002); // netting cords
  for(const th of [140, 180, 220]) onEll(A(rbox(0.008, 0.33, 0.008, 0.002), coyD, 0, 0, 0, CH), CO[0], CO[1], th, 0.05, 0.002);
  {
    let sd = 4242; const rnd = () => (sd = (sd*16807) % 2147483647) / 2147483647;
    const rows = [[0.215, 124, 236, 14], [0.16, 124, 236, 14], [0.105, 124, 236, 13], [0.05, 124, 236, 13], [-0.005, 126, 234, 12], [-0.06, 126, 234, 11], [-0.105, 128, 232, 9]];
    for(const [y, t0, t1, n] of rows) for(let i=0;i<n;i++){
      const th = t0 + (t1-t0)*(i + 0.25 + rnd()*0.5)/n, L = 0.09 + rnd()*0.14, w = 0.009 + rnd()*0.012;
      const st = A(rbox(0.003, L, w, 0.0012), hessian[Math.floor(rnd()*hessian.length)], 0, 0, 0, CH);
      const k = 1;
      const [ex, ez] = CO;
      const [x, z] = ellPt(ex, ez, th), rot = ellRot(ex, ez, th);
      const tilt = 0.03 + rnd()*0.14;
      st.rotation.order = 'YZX'; st.rotation.set((rnd()-0.5)*1.0, rot, tilt);
      // top end tied on the cape surface, the strip hangs back towards the hips and lifts away a little
      const top = V(x + Math.cos(rot)*0.006*k, y, z - Math.sin(rot)*0.006*k);
      const dirDown = V(0, -1, 0).applyEuler(st.rotation);
      st.position.copy(top).addScaledVector(dirDown, L*0.5 - 0.01);
    }
  }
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
  // face camouflage cream: dark green and brown smears on cheeks, nose and brow
  for(const s of [-1,1]){
    A(ell(0.019, 0.011, 0.024, 10, 8), facePaint, 0.076, 0.058, 0.046*s, HD).rotation.x = 0.4*s;
    A(ell(0.02, 0.009, 0.022, 10, 8), facePaintB, 0.068, 0.03, 0.052*s, HD).rotation.x = -0.3*s;
    A(ell(0.012, 0.008, 0.02, 10, 8), facePaint, 0.088, 0.108, 0.03*s, HD);
  }
  A(ell(0.014, 0.012, 0.012, 10, 8), facePaintB, 0.108, 0.05, 0, HD);
  A(ell(0.018, 0.01, 0.026, 10, 8), facePaintB, 0.082, -0.006, 0, HD);
  // ---------- boonie hat: crown, stitched brim (front flipped up, clear of the scope), foliage loops, team band ----------
  const hat = new THREE.Group(); HD.add(hat); hat.position.set(0.006, 0.118, 0); hat.rotation.z = 0.1;
  const HZ = 0.86;                                                                     // crown is an ellipse in plan
  A(lathe([[0.107,-0.004],[0.106,0.03],[0.104,0.055],[0.097,0.078],[0.08,0.093],[0.045,0.101],[0.0004,0.103]], 22).scale(1, 1, HZ), cover, 0, 0, 0, hat);
  const hatIn = M(0x3c3a2a, {side:THREE.DoubleSide});
  A(new THREE.CylinderGeometry(0.1, 0.1, 0.004, 22).scale(1, 1, HZ), hatIn, 0, -0.002, 0, hat);   // sweatband underside
  // brim: param surface, droops at back and sides, turned up at the front
  {
    const nP = 44, nR = 4, pos = [], idx = [], r0 = 0.104, r1 = 0.158;
    for(let i=0;i<=nR;i++) for(let j=0;j<=nP;j++){
      const t = i/nR, ph = j/nP*Math.PI*2, c = Math.cos(ph), front = Math.max(0, (c - 0.55)/0.45);
      const r = r0 + (r1-r0)*t, y = -0.004 - 0.028*t*t*(1-front) + 0.05*t*front*front;
      pos.push(r*c, y, r*Math.sin(ph)*(HZ + (1-HZ)*t*0.6)); }
    for(let i=0;i<nR;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const brimM = cover.clone(); brimM.side = THREE.DoubleSide; brimM.userData = cover.userData;
    add(cuv(g), brimM, 0, 0, 0, hat);
    // stitching rings on the brim
    for(const t of [0.4, 0.8]){ const pts = [];
      for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, c = Math.cos(ph), front = Math.max(0, (c - 0.55)/0.45), r = r0 + (r1-r0)*t;
        pts.push(V(r*c, -0.004 - 0.028*t*t*(1-front) + 0.05*t*front*front + 0.002, r*Math.sin(ph)*(HZ + (1-HZ)*t*0.6))); }
      add(tube(pts, 0.0014, 60, 4, true), coyD, 0, 0, 0, hat); }
  }
  // foliage band with loops, team-colour band on each side
  const bandPts = (p0, p1, y, k) => { const pts = []; for(let j=0;j<=20;j++){ const ph = p0 + (p1-p0)*j/20; pts.push(V(0.108*k*Math.cos(ph), y, 0.108*k*HZ*Math.sin(ph))); } return pts; };
  add(tube(bandPts(0, Math.PI*2, 0.02, 1.0), 0.0075, 48, 6, true), coyD, 0, 0, 0, hat);
  for(const s of [-1,1]) add(tube(bandPts(s*55*D, s*125*D, 0.02, 1.03), 0.0085, 24, 6), team, 0, 0, 0, hat);
  for(let k=0;k<10;k++){ const ph = (k*36 + 18)*D, x = 0.112*Math.cos(ph), z = 0.112*HZ*Math.sin(ph);
    const lp = A(rbox(0.006, 0.022, 0.012, 0.002), coyD, x, 0.02, z, hat); lp.rotation.y = Math.atan2(-z/HZ, x); }
  // a few hessian strips tied into the band at the back and sides
  for(let k=0;k<9;k++){ const ph = (118 + k*15.5)*D, x = 0.114*Math.cos(ph), z = 0.114*HZ*Math.sin(ph), L = 0.08 + (k%3)*0.025;
    const st = A(rbox(0.004, L, 0.018, 0.0015), hessian[k % hessian.length], 0, 0, 0, hat);
    st.rotation.order = 'YZX'; st.rotation.set(((k*37)%11 - 5)*0.05, Math.atan2(-z/HZ, x), 0.35);
    const dn = V(0, -1, 0).applyEuler(st.rotation); st.position.set(x, 0.022, z).addScaledVector(dn, L*0.5 - 0.006); }
  // chin cord with toggle
  for(const s of [-1,1]) A(tube([V(0.0, 0.0, 0.092*s), V(0.012, -0.06, 0.083*s), V(0.04, -0.13, 0.05*s), V(0.064, -0.152, 0.014*s)], 0.0022, 14, 4), coyD, 0, 0, 0, hat);
  A(rbox(0.012, 0.01, 0.034, 0.003), blk, 0.066, -0.154, 0, hat);
  for(const s of [-1,1]) add(new THREE.TorusGeometry(0.006, 0.0015, 4, 8), metal, 0.0, 0.05, 0.091*s, hat).rotation.y = Math.PI/2;  // vent eyelets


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
  // L115A3 long-range rifle (parented to the right hand through the 'rifle' joint)
  // =====================================================================
  const R = J.rifle;
  const ax = (m) => { m.rotation.z = Math.PI/2; return m; };            // cylinder along the bore
  const sand = paint(0x8a7a58, sm()), sandD = paint(0x6e6046, sm());
  // chassis (sand), round action with bolt, magazine, trigger group
  A(rbox(0.33, 0.046, 0.05, 0.008), sand, 0.12, -0.03, 0, R);                         // chassis under the action
  ax(add(C(0.0175, 0.25, 16), gun, 0.1, 0.002, 0, R));                                 // round action
  ax(add(C(0.019, 0.012, 16), gunD, -0.024, 0.002, 0, R));                             // bolt shroud
  ax(add(C(0.012, 0.03, 12), gunD, -0.045, 0.002, 0, R));                              // cocking piece
  A(rbox(0.07, 0.014, 0.004, 0.002), gunD, 0.085, 0.006, 0.0175, R);                   // ejection port
  rod(R, V(0.005, 0.004, 0.016), V(-0.005, -0.028, 0.058), 0.0045, gun, 8);            // bolt handle
  add(new THREE.SphereGeometry(0.011, 10, 8), blk, -0.006, -0.031, 0.062, R);           // bolt knob
  A(rbox(0.075, 0.022, 0.044, 0.005), sandD, 0.13, -0.062, 0, R);                      // mag well
  extrude([[0.098,-0.07],[0.166,-0.07],[0.172,-0.15],[0.096,-0.15]], 0.036, gunD, 0, R, 0.004); // 10-rd magazine
  A(rbox(0.08, 0.008, 0.04, 0.003), blk, 0.134, -0.152, 0, R);                         // floor plate
  A(rbox(0.014, 0.02, 0.006, 0.002), gunD, 0.176, -0.06, 0, R);                        // mag catch
  A(rbox(0.07, 0.006, 0.014, 0.002), sandD, 0.078, -0.09, 0, R);                       // trigger guard bottom
  A(rbox(0.006, 0.04, 0.014, 0.002), sandD, 0.112, -0.072, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.082, -0.07, 0, R).rotation.z = 0.25;   // trigger
  add(C(0.006, 0.004, 10), gunD, 0.045, -0.02, -0.026, R).rotation.x = Math.PI/2;      // safety
  extrude([[0.022,-0.05],[0.066,-0.05],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, sand, 0, R, 0.006); // pistol grip
  A(rbox(0.05, 0.006, 0.034, 0.002), sandD, 0.016, -0.166, 0, R).rotation.z = 0.2;     // grip cap
  for(let i=0;i<4;i++) A(rbox(0.004, 0.012, 0.032, 0.0015), sandD, 0.016 + i*0.007, -0.105 - i*0.014, 0, R).rotation.z = 0.25; // grip texture
  // folding skeleton stock: hinge, comb with cheek piece, lower spine, butt plate, monopod
  add(C(0.012, 0.056, 12), gunD, -0.034, -0.035, 0, R).rotation.x = Math.PI/2;          // hinge
  A(rbox(0.012, 0.07, 0.052, 0.004), sandD, -0.03, -0.03, 0, R);
  A(rbox(0.25, 0.026, 0.042, 0.006), sand, -0.16, -0.008, 0, R);                       // comb spine
  A(rbox(0.16, 0.024, 0.05, 0.008), sand, -0.18, 0.03, 0, R);                          // cheek piece (raised for the high scope)
  for(const x of [-0.13, -0.23]) add(C(0.005, 0.04, 8), metal, x, 0.01, 0, R);        // cheek-piece posts
  add(C(0.007, 0.006, 10), gunD, -0.18, 0.03, -0.027, R).rotation.x = Math.PI/2;      // cheek knob
  extrude([[-0.03,-0.06],[0.0,-0.13],[0.0,-0.16],[-0.28,-0.135],[-0.28,-0.105],[-0.04,-0.12],[-0.05,-0.05]], 0.032, sand, 0, R, 0.006); // lower spine/thumbhole
  A(rbox(0.035, 0.03, 0.03, 0.004), sandD, -0.10, -0.135, 0, R);                       // rear-bag rider
  A(rbox(0.024, 0.175, 0.05, 0.008), sandD, -0.29, -0.06, 0, R);                       // butt plate
  A(rbox(0.012, 0.165, 0.054, 0.006), rub, -0.306, -0.06, 0, R);                       // recoil pad
  for(const y of [-0.02, -0.1]) add(C(0.0035, 0.03, 8), metal, -0.276, y, 0, R).rotation.z = Math.PI/2; // LOP spacers
  rod(R, V(-0.23, -0.135, 0), V(-0.23, -0.2, 0), 0.008, gunD, 10);                     // monopod (stowed up)
  A(rbox(0.02, 0.01, 0.02, 0.003), rub, -0.23, -0.205, 0, R);
  add(new THREE.TorusGeometry(0.01, 0.0025, 6, 10), metal, -0.26, -0.13, -0.02, R);    // rear sling swivel
  // forend tube with side rails, front sling stud
  A(rbox(0.32, 0.05, 0.058, 0.01), sand, 0.42, -0.016, 0, R);
  for(const s of [-1,1]){ A(rbox(0.22, 0.012, 0.008, 0.002), gunD, 0.44, -0.016, 0.031*s, R);
    for(let i=0;i<5;i++) A(rbox(0.024, 0.02, 0.004, 0.0015), sandD, 0.34 + i*0.04, -0.016, 0.03*s, R); }  // vent slots
  A(rbox(0.012, 0.006, 0.016, 0.002), gunD, 0.25, -0.044, 0, R);
  // long fluted barrel, suppressor
  ax(add(C(0.0125, 0.7, 14), gun, 0.58, 0.002, 0, R));
  for(let k=0;k<6;k++){ const a = k*Math.PI/3, f = A(rbox(0.42, 0.004, 0.006, 0.0015), gunD, 0.69, 0.002 + Math.cos(a)*0.0118, Math.sin(a)*0.0118, R); f.rotation.x = -a; }
  ax(add(C(0.015, 0.03, 14), gunD, 0.905, 0.002, 0, R));                               // muzzle collar
  ax(add(C(0.023, 0.24, 18), M(0x2c2d28, sm({roughness:0.75})), 1.04, 0.002, 0, R));  // suppressor
  for(const x of [0.93, 1.155]) ax(add(C(0.0245, 0.012, 18), gunD, x, 0.002, 0, R));
  ax(add(cyl(0.012, 0.022, 0.012, 16), gunD, 1.166, 0.002, 0, R)).rotation.z = -Math.PI/2;
  // optic rail and rings
  A(rbox(0.29, 0.012, 0.022, 0.002), gunD, 0.1, 0.022, 0, R);
  for(let i=0;i<14;i++) A(rbox(0.007, 0.004, 0.023, 0.001), blk, -0.02 + i*0.019, 0.03, 0, R);
  for(const x of [0.02, 0.17]){
    A(rbox(0.024, 0.024, 0.04, 0.004), gunD, x, 0.04, 0, R);
    add(new THREE.TorusGeometry(0.019, 0.005, 8, 18), gunD, x, SCOPEY, 0, R).rotation.y = Math.PI/2;
    for(const s of [-1,1]) add(C(0.004, 0.006, 6), metal, x, SCOPEY - 0.004, 0.024*s, R).rotation.x = Math.PI/2;
  }
  // 5-25x56 scope: tube, objective bell, ocular, turrets, sunshade
  ax(add(C(0.0172, 0.34, 18), gun, 0.1, SCOPEY, 0, R));
  add(lathe([[0.0172,0],[0.03,0.06],[0.032,0.11],[0.0004,0.11]], 20), gun, 0.25, SCOPEY, 0, R).rotation.z = -Math.PI/2;   // objective bell
  ax(add(C(0.031, 0.06, 20), blk, 0.39, SCOPEY, 0, R));                                // sunshade
  ax(add(C(0.028, 0.003, 18), glassM, 0.4215, SCOPEY, 0, R));
  add(lathe([[0.0172,0],[0.022,0.03],[0.022,0.06],[0.02,0.07],[0.0004,0.07]], 18), gun, -0.015, SCOPEY, 0, R).rotation.z = Math.PI/2; // ocular
  for(let i=0;i<3;i++) ax(add(C(0.0235, 0.005, 18), gunD, -0.025 - i*0.008, SCOPEY, 0, R));                  // magnification ring ribs
  ax(add(C(0.019, 0.002, 16), glassM, OCULARX + 0.001, SCOPEY, 0, R));
  A(rbox(0.04, 0.018, 0.04, 0.004), gun, 0.1, SCOPEY + 0.014, 0, R);                  // turret saddle
  add(C(0.016, 0.026, 16), gunD, 0.1, SCOPEY + 0.03, 0, R);                            // elevation turret
  for(let i=0;i<8;i++){ const a = i*Math.PI/4; A(rbox(0.004, 0.022, 0.004, 0.001), blk, 0.1 + Math.cos(a)*0.016, SCOPEY + 0.03, Math.sin(a)*0.016, R); }
  add(C(0.011, 0.006, 14), metal, 0.1, SCOPEY + 0.045, 0, R);
  add(C(0.014, 0.022, 14), gunD, 0.1, SCOPEY, 0.026, R).rotation.x = Math.PI/2;        // windage turret
  add(C(0.012, 0.018, 14), gunD, 0.1, SCOPEY, -0.024, R).rotation.x = Math.PI/2;       // parallax knob
  add(C(0.006, 0.01, 10), gunD, 0.155, SCOPEY + 0.02, 0, R);                           // illumination
  // Harris-type bipod under the forend: clamp, swivel, legs to the ground, rubber feet
  A(rbox(0.04, 0.02, 0.05, 0.004), gunD, BIPODX, -0.05, 0, R);
  add(C(0.012, 0.02, 10), gunD, BIPODX, -0.066, 0, R);
  A(rbox(0.032, 0.022, 0.07, 0.004), gunD, BIPODX, -0.084, 0, R);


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

  // ---------- world-aligned mesh frames: bake each mesh's world rotation into its geometry and counter-rotate the
  // mesh inside its bone (it stays parented, so it still moves with the skeleton). Gives tight bounding boxes in
  // this lying pose, so the viewer sits the body itself on the ground rather than inflated boxes of tilted limbs.
  {
    root.updateMatrixWorld(true);
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push(o); });
    const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const Lw = new THREE.Matrix4(), pInv = new THREE.Matrix4(), wp = new THREE.Vector3();
    for(const m of meshes){
      Lw.multiplyMatrices(rootInv, m.matrixWorld); wp.setFromMatrixPosition(Lw); Lw.setPosition(0, 0, 0);
      const g = m.geometry.clone(); g.applyMatrix4(Lw);
      if(Lw.determinant() < 0){
        if(g.index){ const a = g.index.array; for(let i=0;i<a.length;i+=3){ const t=a[i+1]; a[i+1]=a[i+2]; a[i+2]=t; } g.index.needsUpdate = true; }
        else for(const key of Object.keys(g.attributes)){ const at = g.attributes[key], n = at.itemSize, arr = at.array;
          for(let i=0;i<at.count;i+=3) for(let c=0;c<n;c++){ const t = arr[(i+1)*n+c]; arr[(i+1)*n+c] = arr[(i+2)*n+c]; arr[(i+2)*n+c] = t; } at.needsUpdate = true; }
      }
      g.computeBoundingBox(); g.computeBoundingSphere(); m.geometry = g;
      pInv.multiplyMatrices(rootInv, m.parent.matrixWorld).invert();
      new THREE.Matrix4().makeTranslation(wp.x, wp.y, wp.z).premultiply(pInv).decompose(m.position, m.quaternion, m.scale);
    }
    root.updateMatrixWorld(true);
  }
  // bipod legs last: their feet go down to the lowest point of the body (the ground)
  let groundY = Infinity; root.traverse(o => { if(o.isMesh) groundY = Math.min(groundY, new THREE.Box3().setFromObject(o).min.y); });
  root.updateMatrixWorld(true);
  for(const s of [-1,1]){
    const top = V(BIPODX, -0.088, 0.03*s), tw = R.localToWorld(top.clone());
    const foot = toL(R, V(tw.x + 0.03, groundY + 0.012, tw.z + 0.11*s));
    const mid = top.clone().lerp(foot, 0.45);
    rod(R, top, mid, 0.008, gunD, 10);                                                  // upper leg
    rod(R, mid.clone().lerp(top, 0.06), foot, 0.0055, metal, 8);                        // extension
    add(C(0.0095, 0.012, 10), blk, mid.x, mid.y, mid.z, R).quaternion.setFromUnitVectors(V(0,1,0), foot.clone().sub(top).normalize());
    add(new THREE.SphereGeometry(0.013, 10, 8), rub, foot.x, foot.y, foot.z, R);        // foot
    add(new THREE.TorusGeometry(0.012, 0.002, 4, 10), metal, top.x, top.y - 0.012, top.z + 0.008*s, R).rotation.y = Math.PI/2; // spring
  }  root.userData.skeleton = describe(THREE, J);
  }
});
})();
