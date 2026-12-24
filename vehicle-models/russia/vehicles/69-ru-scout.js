// Russian reconnaissance scout — the motor rifleman's uniform with light kit: boonie hat, neck gaiter over the lower face,
// low chest rig, small day pack, binoculars, leafy camouflage strips, and a suppressed AK-12 with a compact scope.
// Same crouched, jointed pose as the other scouts. +X front, +Y up, +Z his right.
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
const FEX = 0.315;                                           // support-hand position on the handguard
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
  // body attitude: stalking crouch - hips low, back bent forward, left shoulder leading, face up and ahead
  J.hips.position.set(0, 0.665, 0);
  J.hips.rotation.set(0, -14*D, -14*D);
  J.spine.rotation.set(0, -5*D, -13*D);
  J.chest.rotation.set(0, -7*D, -12*D);
  J.neck.rotation.set(0, 8*D, 14*D);
  J.head.rotation.set(0, 16*D, 17*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, 2*D, 0);
  // legs: left foot flat in front, right foot trailing on its toes with the heel up
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.095, -0.135), V(1, 0.1, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.33, 0.1795, 0.15), V(1, 0.1, 0.42), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -16*D, -40*D, 'YXZ'));
  root.updateMatrixWorld(true); setWQ(J.r_toes, qEuler(0, -16*D, -4*D, 'YXZ'));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6, 4], middle:[76, 88], ring:[80, 88], pinky:[84, 86]} : {index:[44, 62], middle:[48, 64], ring:[50, 64], pinky:[54, 62]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    if(s > 0){ J.r_thumb.rotation.set(62*D, 0, 34*D, 'ZXY'); J.r_thumb2.rotation.set(34*D, 0, 0); }
    else { J.l_thumb.rotation.set(-14*D, 0, 40*D, 'ZXY'); J.l_thumb2.rotation.set(-10*D, 0, 0); }
  }
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));     // AK pistol grip
  const LHinR = handInRifle(V(FEX, -0.044, 0), V(1, 0.05, 0.12), -62*D, -1, V(0.0, -0.066, 0.039));      // handguard cradled from below
  const B = J.chest.localToWorld(V(0.125, 0.115, 0.125));
  const qR = qEuler(4*D, 9*D, -9*D, 'YZX');
  const org = B.clone().sub(V(-0.252, -0.05, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.25, -0.75, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.0, -0.9, -0.9), LUA, LFA, 1);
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
  id:'ru-scout', name:'Russian Reconnaissance Scout', nation:'Russia',
  role:'Reconnaissance scout: suppressed AK-12, binoculars, stalks low and unseen',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // Digital flora of our own drawing: stair-edged clumps, wider than tall, built from square cells.
  // layers = [colour, clumps, half width, half height] in cells; specks = [colour, count]
  function emrFlora(seed, base, layers, specks, preview){
    let s = seed*7919 + 41; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, c = 2, N = n/c, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const cell = (x, y, w=1, h=1) => { for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(x*c+ox, y*c+oy, w*c, h*c); };
    layers.forEach(([col, count, hw, hh]) => { g.fillStyle = col;
      for(let k=0;k<count;k++){ let cx = Math.floor(r()*N), cy = Math.floor(r()*N);
        for(let b=0;b<3;b++){ const w = Math.max(1, hw*(0.5+r()*0.8)), h = Math.max(1, hh*(0.5+r()*0.8));
          for(let y=-Math.ceil(h);y<=h;y++) for(let x=-Math.ceil(w);x<=w;x++){ const d = Math.hypot(x/w, y/h); if(d < 0.72 || r() < (1.15-d)*1.1) cell(cx+x, cy+y); }
          cx += Math.round((r()-0.5)*hw*2.4); cy += Math.round((r()-0.5)*hh*2.6); } } });
    specks.forEach(([col, count]) => { g.fillStyle = col; for(let k=0;k<count;k++) cell(Math.floor(r()*N), Math.floor(r()*N), 1+Math.floor(r()*2), 1); });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const FLORA = [['#3a4429', 13, 7, 4], ['#4e3e2a', 9, 5, 3], ['#1f2419', 9, 3, 2]], FLECK = [['#737d4c', 60], ['#1f2419', 50]];
  const uni = emrFlora(5, '#585f3a', FLORA, FLECK, '#3c4829');                       // jacket and trousers
  const cover = emrFlora(9, '#5b623c', FLORA, FLECK, '#3f4b2b');                     // helmet cover
  const vest = emrFlora(17, '#5a5d3f', FLORA, FLECK, '#454a2f');                     // vest and pack cloth, a shade browner
  const coy = paint(0x55563a, sm()), coyD = paint(0x43452e, sm()), web = paint(0x4a4c33, sm());
  const od = paint(0x3e4229, sm()), knit = paint(0x3f4631, sm()), knitD = paint(0x30362a, sm());
  const skin = paint(0xc99a7a, sm({roughness:0.78})), skinD = paint(0xa57058, sm()), brow = M(0x4d3a28, sm());
  const glove = paint(0x34362f, sm()), gloveD = paint(0x22241f, sm());
  const bootM = paint(0x2b2723, sm()), bootD = paint(0x1f1c19, sm()), sole = M(0x181715, sm()), lace = M(0x26231e, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const poly = M(0x2b2c2b, sm({roughness:0.75})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const wood = paint(0x64492f, sm()), glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  // strap that follows the real body surface: every edge point is dropped on to the target meshes
  const ray = new THREE.Raycaster();
  function ribbon(parent, ctrl, w, t, mat, o){
    o = Object.assign({n:40, closed:false, lo:-0.2, hi:0.16, targets:null, centre:null}, o || {});
    root.updateMatrixWorld(true);
    const cv = new THREE.CatmullRomCurve3(ctrl, o.closed), n = o.n, P = [], H = [[], []], hasT = !!o.targets;
    const nm = new THREE.Matrix3().getNormalMatrix(parent.matrixWorld);
    for(let i=0;i<=n;i++){ const u = i/n, p = cv.getPoint(u), T = cv.getTangent(u);
      const c = o.centre ? o.centre.clone() : V(0, Math.max(o.lo, Math.min(o.hi, p.y)), 0), R = p.clone().sub(c); R.sub(T.clone().multiplyScalar(R.dot(T))).normalize();
      const side = new THREE.Vector3().crossVectors(T, R).normalize(); P.push({p, R, side});
      [-1, 1].forEach((k, q) => { const e = p.clone().addScaledVector(side, k*w/2); let h = 0;
        if(hasT){ const from = parent.localToWorld(e.clone().addScaledVector(R, 0.3)), d = R.clone().negate().applyMatrix3(nm).normalize();
          ray.set(from, d); const hit = ray.intersectObjects(o.targets)[0]; h = hit && hit.distance < 0.6 ? 0.3 - hit.distance : null; }
        H[q].push(h); }); }
    for(const h of H) for(let i=0;i<=n;i++) if(h[i] === null){ let a = i; while(a > 0 && h[a] === null) a--; let b = i; while(b < n && h[b] === null) b++; h[i] = h[a] !== null ? h[a] : (h[b] || 0); }
    const at = (h, i) => h[o.closed ? (i + n) % n : Math.max(0, Math.min(n, i))];
    const mx = H.map(h => h.map((_, i) => Math.max(at(h, i-1), h[i], at(h, i+1)))), hs = mx.map(h => h.map((_, i) => (at(h, i-1) + 2*h[i] + at(h, i+1))/4));
    const O = [[], []], I = [[], []];
    for(let i=0;i<=n;i++) [-1, 1].forEach((k, q) => { const b = P[i].p.clone().addScaledVector(P[i].side, k*w/2).addScaledVector(P[i].R, hs[q][i]);
      O[q].push(b.clone().addScaledVector(P[i].R, t)); I[q].push(b.clone().addScaledVector(P[i].R, hasT ? -0.004 : 0)); });
    const pos = [], idx = [], strip = (a, b) => { const s0 = pos.length/3; for(let i=0;i<=n;i++) pos.push(a[i].x, a[i].y, a[i].z, b[i].x, b[i].y, b[i].z);
      for(let i=0;i<n;i++){ const j = s0 + i*2; idx.push(j, j+1, j+2, j+1, j+3, j+2); } };
    strip(O[0], O[1]); strip(O[1], I[1]); strip(I[0], O[0]); if(!hasT) strip(I[1], I[0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = add(cuv(g), mat, 0, 0, 0, parent);
    m.userData.at = i => ({p: O[0][i].clone().add(O[1][i]).multiplyScalar(0.5), R:P[i].R, T:cv.getTangent(i/n)}); return m;
  }
  // buckle / slider sitting on a ribbon at sample i
  function onRibbon(rb, i, geo, mat, out=0){ const a = rb.userData.at(i), m = add(geo, mat, 0, 0, 0, rb.parent);
    const Y = a.T.clone(), X = a.R.clone(), Z = new THREE.Vector3().crossVectors(X, Y); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); m.position.copy(a.p).addScaledVector(X, out); return m; }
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

  // trouser belt with buckle, folded dump pouch behind the left hip
  A(lathe([[0.178,-0.028],[0.189,-0.026],[0.189,0.012],[0.178,0.014]], 24).scale(0.7, 1, 1), coyD, -0.004, 0, 0, H);
  A(rbox(0.01, 0.034, 0.046, 0.004), blk, 0.133, -0.007, 0.0, H);
  { const [x, z] = ellPt(0.132, 0.189, -138), dp = A(rbox(0.034, 0.062, 0.075, 0.01), coy, x*1.0, -0.036, z*1.0, H); dp.rotation.y = ellRot(0.132, 0.189, -138); }

  // belt kit: water bottle in a cover, dressing pouch, folded net roll at the small of the back
  { const e = [0.132, 0.189], on = (g, m, th, y, o) => onEll(A(g, m, 0, 0, 0, H), ...e, th, y, o);
    on(C(0.045, 0.12, 14).scale(0.66, 1, 1), coy, 118, -0.03, 0.026); on(C(0.047, 0.03, 14).scale(0.68, 1, 1), coyD, 118, 0.018, 0.026); on(C(0.016, 0.026, 10), blk, 118, 0.045, 0.026); on(rbox(0.004, 0.06, 0.016, 0.0015), web, 118, -0.02, 0.0575);
    on(rbox(0.045, 0.085, 0.08, 0.01), coy, -112, -0.03, 0.02); on(rbox(0.049, 0.03, 0.084, 0.006), coyD, -112, 0.006, 0.021); on(rbox(0.005, 0.02, 0.016, 0.002), blk, -112, -0.012, 0.046); }
  // =====================================================================
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  const spineM = A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  const chestM = A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);

  for(const [y, a, b] of [[0.02, 25, 80], [0.05, -75, -30], [0.06, 120, 170], [0.03, -165, -115]]){ const pp = [];                    // cloth folds at the waist
    for(let i=0;i<=6;i++){ const [x, z] = ellPt(0.1085, 0.155, a + (b-a)*i/6); pp.push(V(x, y + 0.008*Math.sin(i*0.9), z)); } A(tube(pp, 0.004, 12, 5), uni, 0, 0, 0, SP); }
  for(const s of [-1,1]){ const m = onEll(A(rbox(0.01, 0.075, 0.075, 0.004), uni, 0, 0, 0, CH), 0.112, 0.168, 32*s, 0.125, 0.004); onEll(A(rbox(0.012, 0.026, 0.08, 0.004), uni, 0, 0, 0, CH), 0.112, 0.168, 32*s, 0.163, 0.006); }  // jacket chest pockets

  // ---------- low chest rig: three AK magazine pouches, grenade pouch each side ----------
  const F = [0.110, 0.165];
  plate(crescent(0.1, 0.15, 0.114, 0.171, -74, 74, 16), -0.095, 0.022, coyD, CH, 0.004);
  for(const y of [-0.09, -0.002]) plate(crescent(0.11, 0.165, 0.117, 0.175, -74, 74, 16), y, y+0.018, web, CH, 0.002);
  { const on = (g, m, th, y, o) => onEll(A(g, m, 0, 0, 0, CH), ...F, th, y, o);
    for(const th of [-27, 0, 27]){ on(rbox(0.044, 0.122, 0.067, 0.008), coy, th, -0.05, 0.025); on(rbox(0.05, 0.044, 0.071, 0.007), coyD, th, 0.008, 0.027); on(rbox(0.004, 0.004, 0.06, 0.0015), coyD, th, -0.085, 0.0475);
      for(const k of [-6, 6]){ on(rbox(0.005, 0.044, 0.012, 0.002), web, th + k, -0.022, 0.05); on(rbox(0.007, 0.014, 0.017, 0.002), blk, th + k, -0.036, 0.052); } }
    for(const th of [56, 70]){ on(rbox(0.046, 0.075, 0.048, 0.01), coy, th, -0.05, 0.022); on(rbox(0.05, 0.026, 0.052, 0.006), coyD, th, -0.01, 0.024); on(rbox(0.006, 0.02, 0.014, 0.002), blk, th, -0.026, 0.048); }
    on(rbox(0.045, 0.09, 0.075, 0.011), coy, -60, -0.046, 0.022); on(rbox(0.007, 0.055, 0.024, 0.003), web, -60, -0.044, 0.046); }
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(lathe([[0.062,-0.035],[0.068,-0.03],[0.067,0.03],[0.0645,0.066],[0.061,0.078],[0.055,0.08]], 18).scale(0.95, 1, 1), knit, 0, 0, 0, NK);       // knitted neck tube
  for(const [y, t] of [[0.004, 0.12], [0.024, -0.08], [0.045, 0.1], [0.064, -0.06], [0.076, 0.04]]) A(new THREE.TorusGeometry(0.0625, 0.0055, 6, 20), y > 0.07 ? knitD : knit, 0, y, 0, NK).rotation.set(Math.PI/2 + t, 0, 0);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.024, 0.019, 0.022, 12, 8), skin, 0.06, 0.056, 0.043*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.0075, 0.0065, 0.0125, 12, 8), M(0xe0d8c8, sm({roughness:0.4})), 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0052, 0.0052, 10, 8), M(0x3f5058, sm({roughness:0.3})), 0.1015, 0.081, 0.030*s, HD);
    A(ell(0.0022, 0.0026, 0.0026, 8, 6), blk, 0.1045, 0.081, 0.030*s, HD);
    A(ell(0.0085, 0.0048, 0.015, 10, 6), skinD, 0.097, 0.0885, 0.031*s, HD).rotation.x = -0.08*s;    // upper lid
    A(ell(0.0075, 0.003, 0.013, 10, 6), skinD, 0.096, 0.0735, 0.031*s, HD);
    A(rbox(0.009, 0.006, 0.031, 0.002), brow, 0.1035, 0.1, 0.03*s, HD).rotation.x = -0.14*s;         // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  // knitted gaiter pulled up over the lower face and nose
  A(ell(0.077, 0.066, 0.0695, 20, 12), knit, 0.026, 0.02, 0, HD); A(ell(0.02, 0.022, 0.022, 12, 8), knit, 0.101, 0.046, 0, HD); A(ell(0.03, 0.026, 0.036, 12, 8), knit, 0.078, 0.0, 0, HD);
  A(ell(0.076, 0.06, 0.073, 20, 12), knit, 0.0, 0.02, 0, HD);
  for(const y of [0.0, 0.026]) A(tube([V(-0.03, y + 0.008, 0.073), V(0.045, y - 0.004, 0.064), V(0.1, y - 0.006, 0.02), V(0.1, y - 0.006, -0.02), V(0.045, y - 0.004, -0.064), V(-0.03, y + 0.008, -0.073)], 0.0035, 24, 5), knitD, 0, 0, 0, HD);
  // ---------- boonie hat: soft crown, floppy stitched brim, slim team tape on each side ----------
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  const HX = 0.004, HY = 0.128, kz = 0.865;                                          // hat band centre and side-to-side squash
  const crown = A(lathe([[0.1105,-0.012],[0.1125,0.0],[0.1115,0.03],[0.109,0.062],[0.099,0.084],[0.076,0.094],[0,0.095]], 26).scale(1, 1, kz), cover, HX, HY, 0, HD); crown.rotation.z = 0.03;
  const brimY = (a, u) => -0.012 - u*u*0.012 + u*(0.017*Math.sin(2*a + 0.5) - 0.013*Math.cos(a) + 0.005*Math.sin(5*a + 1)), brimP = (a, u, d=0) => V(HX + (0.108 + 0.074*u)*Math.cos(a), HY + brimY(a, u) + d, (0.108*kz + 0.074*u)*Math.sin(a));
  { const pos = [], idx = [], nA = 40, nU = 4; for(let i=0;i<=nU;i++) for(let j=0;j<=nA;j++){ const p = brimP(j/nA*Math.PI*2, i/nU); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nU;i++) for(let j=0;j<nA;j++){ const a = i*(nA+1)+j, b = a+1, c = a+nA+1, d = c+1; idx.push(a, b, c, b, d, c); idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); const n = pos.length/3, p2 = pos.concat(pos.map((v, i) => i%3 === 1 ? v - 0.004 : v)), id = []; for(let i=0;i<idx.length;i+=6) id.push(idx[i], idx[i+1], idx[i+2], idx[i+3]+n, idx[i+4]+n, idx[i+5]+n);
    const id2 = []; for(let i=0;i<nU;i++) for(let j=0;j<nA;j++){ const a = i*(nA+1)+j, b = a+1, c = a+nA+1, d = c+1; id2.push(a, b, c, b, d, c, a+n, c+n, b+n, b+n, c+n, d+n); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g.setIndex(id2); g.computeVertexNormals(); add(cuv(g), cvM, 0, 0, 0, HD);
    for(const [u, r, m] of [[1, 0.0036, coyD], [0.75, 0.0018, od], [0.5, 0.0018, od]]){ const e = []; for(let j=0;j<36;j++) e.push(brimP(j/36*Math.PI*2, u, u < 1 ? 0.001 : -0.002)); add(tube(e, r, 60, 5, true), m, 0, 0, 0, HD); } }
  const hatBand = (p0, p1, y, r, h, t, mat) => { const n = 14; for(let i=0;i<n;i++){ const f = a => V(HX + r*Math.cos(a), HY + y, r*kz*Math.sin(a)), a = p0 + (p1-p0)*i/n, b = p0 + (p1-p0)*(i+1)/n; const c = (a+b)/2; strap(HD, f(a), f(b), h, t, mat, V(Math.cos(c)*kz, 0, Math.sin(c)), 0.004); } };
  hatBand(0, Math.PI*2, 0.02, 0.1135, 0.02, 0.004, web);                                                                            // branch loops
  for(const s of [-1,1]) hatBand(s*52*D, s*128*D, 0.02, 0.1162, 0.015, 0.004, team);
  for(const s of [-1,1]) for(const x of [-0.02, 0.02]) add(C(0.004, 0.004, 8), blk, HX + x, HY + 0.05, 0.096*s, HD).rotation.x = Math.PI/2;                      // vents
  A(tube([V(0.012, 0.115, 0.093), V(0.03, 0.04, 0.074), V(0.062, -0.018, 0.045), V(0.074, -0.036, 0), V(0.062, -0.018, -0.045), V(0.03, 0.04, -0.074), V(0.012, 0.115, -0.093)], 0.0028, 30, 5), blk, 0, 0, 0, HD);     // chin cord

  // leafy camouflage strips: short bent tapering strips, many joined into one mesh per colour. [root, direction, normal, length, width, colour]
  const leafM = [paint(0x434d2b, sm({flatShading:true})), paint(0x57543a, sm({flatShading:true})), paint(0x4a3d2b, sm({flatShading:true})), paint(0x353d24, sm({flatShading:true}))];
  function leaves(parent, list){
    leafM.forEach((mat, c) => { const pos = [];
      for(const [p, dir, nrm, len, w, col] of list){ if(col !== c) continue;
        const X = dir.clone().normalize(), Y = nrm.clone().addScaledVector(X, -nrm.dot(X)).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
        const st = [[0, 0.55, 0], [0.45, 1, 0.1], [0.8, 0.75, 0.04], [1, 0.12, -0.1]].map(([t, k, h]) => { const q = p.clone().addScaledVector(X, t*len).addScaledVector(Y, h*len);
          return [q.clone().addScaledVector(Z, k*w/2), q.clone().addScaledVector(Z, -k*w/2)]; });
        for(let i=0;i<3;i++){ const [a, b] = st[i], [d, e] = st[i+1]; for(const t of [[a,b,d],[b,e,d],[a,d,b],[b,d,e]]) for(const v of t) pos.push(v.x, v.y, v.z); } }
      if(!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.computeVertexNormals(); add(g, mat, 0, 0, 0, parent); });
  }
  let lfS = 4711; const rnd = () => (lfS = (lfS*16807) % 2147483647)/2147483647;

  { const list = []; for(let i=0;i<34;i++){ const a = i/34*Math.PI*2 + rnd()*0.15, up = 0, c = Math.cos(a), s = Math.sin(a);
      if(Math.abs(Math.abs(Math.atan2(s, c)) - Math.PI/2) < 0.66) continue;                                          // keep the tape clear
      list.push([V(HX + 0.113*c, HY + 0.02, 0.113*kz*s), V(c*0.5 - s*(rnd() - 0.5)*3.2, rnd()*1.25 - 0.4, s*0.5 + c*(rnd() - 0.5)*3.2), V(c*0.5, 1, s*0.5), 0.05 + rnd()*0.035, 0.02 + rnd()*0.014, Math.floor(rnd()*4)]); }
    leaves(HD, list); }
  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  const clavM = [];
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    clavM.push(A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL));            // trapezius / shoulder top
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
    // knee pad: broad olive shell with a dark cap
    A(rbox(0.02, 0.135, 0.098, 0.012), coyD, 0.05, -0.035, 0, SH);
    A(ell(0.026, 0.07, 0.049, 16, 10), od, 0.062, -0.034, 0, SH);
    A(ell(0.014, 0.034, 0.034, 12, 8), blk, 0.078, -0.028, 0, SH);
    for(const y of [-0.075, -0.062]) A(rbox(0.008, 0.004, 0.056, 0.0015), blk, 0.0795 - (y+0.075)*-0.3, y, 0, SH);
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
  // AK-12, 5.45x39 mm, suppressed (parented to the right hand through the 'rifle' joint)
  // frame: x along the bore, y up, z rifle right; origin above the pistol grip, muzzle at x = 0.86
  // =====================================================================
  const R = J.rifle, HZ = Math.PI/2;
  extrude([[-0.032,0.012],[-0.032,-0.026],[-0.02,-0.038],[0.215,-0.04],[0.236,-0.03],[0.236,0.012]], 0.032, gun, 0, R, 0.004);   // stamped receiver
  extrude([[-0.032,0.008],[-0.03,0.026],[-0.018,0.033],[0.206,0.034],[0.212,0.008]], 0.026, gun, 0, R, 0.006);                 // hinged top cover
  A(rbox(0.23, 0.008, 0.021, 0.002), gun, 0.092, 0.041, 0, R);                                                          // rail on the cover
  for(let i=0;i<14;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, -0.016 + i*0.0165, 0.046, 0, R);
  A(rbox(0.08, 0.015, 0.003, 0.001), gunD, 0.145, 0.006, 0.0185, R);                                                    // ejection port
  rod(R, V(0.168, 0.008, 0.016), V(0.17, 0.011, 0.04), 0.0048, metal, 8); add(C(0.0062, 0.012, 10), gunD, 0.17, 0.0115, 0.043, R).rotation.x = HZ; // cocking handle
  A(rbox(0.105, 0.011, 0.003, 0.001), metal, 0.066, -0.006, 0.0195, R).rotation.z = 0.06;                                   // long selector lever
  A(rbox(0.012, 0.007, 0.012, 0.002), metal, 0.024, -0.011, 0.025, R); add(C(0.0085, 0.005, 12), metal, 0.016, -0.012, 0.0195, R).rotation.x = HZ;
  for(const s of [-1,1]) for(const [x, y] of [[0.05,-0.026],[0.083,-0.026],[0.2,-0.026],[0.222,-0.006],[-0.022,-0.004]]) add(C(0.0032, 0.003, 8), metal, x, y, 0.0205*s, R).rotation.x = HZ;
  for(const s of [-1,1]) A(rbox(0.052, 0.012, 0.0025, 0.001), gunD, 0.146, -0.026, 0.0198*s, R);                                // pressed dimple over the magazine
  // curved 30-round magazine
  { const cx = 0.5, cy = -0.036, r0 = 0.333, r1 = 0.392, o = [], i2 = []; // arcs about a centre far ahead of the gun: the box sweeps forward as it drops
    for(let i=0;i<=9;i++){ const a = Math.PI + i/9*0.52; o.push([cx + r1*Math.cos(a), cy + r1*Math.sin(a)*1.06]); i2.push([cx + r0*Math.cos(a), cy + r0*Math.sin(a)*1.06]); }
    extrude(o.concat(i2.slice().reverse()), 0.018, poly, 0, R, 0.004);
    for(const s of [-1,1]) for(const r of [0.348, 0.362, 0.376]){ const p = []; for(let i=1;i<=8;i++){ const a = Math.PI + i/9*0.515; p.push(V(cx + r*Math.cos(a), cy + r*Math.sin(a)*1.06, 0.0128*s)); } A(tube(p, 0.0021, 12, 4), gunD, 0, 0, 0, R); }
    const e = Math.PI + 0.526, m = 0.5*(r0 + r1), bp = A(rbox(0.07, 0.011, 0.03, 0.003), gunD, cx + m*Math.cos(e), cy + m*Math.sin(e)*1.06, 0, R); bp.rotation.z = 0.54; }
  A(rbox(0.01, 0.026, 0.014, 0.003), metal, 0.1, -0.05, 0, R);                                                          // magazine catch
  // pistol grip, trigger and guard
  extrude([[0.012,-0.036],[0.062,-0.036],[0.058,-0.075],[0.038,-0.165],[-0.004,-0.165],[0.004,-0.12],[0.01,-0.08]], 0.028, poly, 0, R, 0.006);
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.026, 0.0035, 0.002, 0.0008), gunD, 0.027 - i*0.004, -0.095 - i*0.016, 0.0205*s, R);
  A(rbox(0.05, 0.005, 0.013, 0.002), gun, 0.08, -0.083, 0, R); A(rbox(0.005, 0.046, 0.013, 0.002), gun, 0.106, -0.062, 0, R);
  A(rbox(0.005, 0.028, 0.007, 0.0015), gunD, 0.079, -0.055, 0, R).rotation.z = 0.2;
  // side hinge, straight tube and telescoping stock
  A(rbox(0.018, 0.04, 0.034, 0.004), gunD, -0.041, -0.008, 0, R); add(C(0.006, 0.046, 10), metal, -0.044, -0.008, -0.016, R);
  add(C(0.0145, 0.14, 12), gun, -0.115, -0.004, 0, R).rotation.z = HZ;
  extrude([[-0.094,0.011],[-0.236,0.016],[-0.245,0.01],[-0.245,-0.112],[-0.224,-0.116],[-0.196,-0.098],[-0.16,-0.042],[-0.1,-0.028]], 0.03, poly, 0, R, 0.006);
  for(const s of [-1,1]){ A(rbox(0.09, 0.004, 0.003, 0.001), gunD, -0.165, -0.022, 0.0208*s, R); A(rbox(0.045, 0.02, 0.003, 0.001), gunD, -0.212, -0.06, 0.0208*s, R); }
  A(rbox(0.012, 0.132, 0.042, 0.005), rub, -0.25, -0.05, 0, R);
  A(rbox(0.03, 0.01, 0.014, 0.003), gunD, -0.122, -0.036, 0, R);
  // long handguard: lower half, vented upper half over the gas tube, rails
  extrude([[0.234,0.012],[0.234,-0.026],[0.244,-0.031],[0.422,-0.027],[0.43,-0.02],[0.43,0.012]], 0.034, poly, 0, R, 0.007);
  extrude([[0.234,0.008],[0.234,0.03],[0.24,0.035],[0.42,0.035],[0.426,0.03],[0.426,0.008]], 0.028, poly, 0, R, 0.006);
  A(rbox(0.192, 0.008, 0.021, 0.002), gun, 0.331, 0.041, 0, R); for(let i=0;i<11;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.246 + i*0.0165, 0.046, 0, R);
  for(const s of [-1,1]){ for(let i=0;i<4;i++) A(rbox(0.028, 0.008, 0.003, 0.001), gunD, 0.262 + i*0.044, -0.009, 0.0238*s, R); for(let i=0;i<5;i++) A(rbox(0.014, 0.006, 0.003, 0.001), gunD, 0.258 + i*0.036, 0.022, 0.0198*s, R); }
  A(rbox(0.008, 0.066, 0.044, 0.003), gun, 0.434, 0.004, 0, R); A(rbox(0.08, 0.008, 0.02, 0.002), gun, 0.315, -0.036, 0, R);
  // gas block with the front sight tower, barrel, brake
  add(C(0.0085, 0.05, 10), gun, 0.45, 0.024, 0, R).rotation.z = HZ; add(C(0.0088, 0.2, 12), gun, 0.53, 0, 0, R).rotation.z = HZ;
  A(rbox(0.044, 0.045, 0.024, 0.004), gun, 0.468, 0.01, 0, R); add(C(0.0098, 0.014, 10), metal, 0.496, 0.024, 0, R).rotation.z = HZ;
  extrude([[0.45,0.03],[0.486,0.03],[0.48,0.05],[0.474,0.066],[0.46,0.066],[0.456,0.05]], 0.008, gun, 0, R, 0.002);
  for(const z of [-0.0085, 0.0085]) A(rbox(0.011, 0.024, 0.003, 0.001), gun, 0.467, 0.071, z, R); add(C(0.0018, 0.022, 6), metal, 0.467, 0.074, 0, R);
  // long suppressor, muzzle at x = 0.86, with a wrap of net and cloth strips
  add(C(0.0135, 0.03, 12), gunD, 0.622, 0, 0, R).rotation.z = HZ; add(C(0.0205, 0.215, 16), M(0x2f302c, sm({roughness:0.75})), 0.7455, 0, 0, R).rotation.z = HZ;
  for(const x of [0.638, 0.852]) add(C(0.0215, 0.014, 16), gunD, x, 0, 0, R).rotation.z = HZ; add(C(0.006, 0.002, 10), blk, 0.8596, 0, 0, R).rotation.z = HZ;
  for(const x of [0.69, 0.712, 0.735, 0.758]) A(new THREE.TorusGeometry(0.021, 0.0042, 5, 14), x > 0.72 ? coyD : coy, x, 0, 0, R).rotation.set(0, HZ, 0.2);
  A(rbox(0.02, 0.014, 0.022, 0.003), gunD, -0.008, 0.052, 0, R); add(new THREE.TorusGeometry(0.0062, 0.0022, 6, 12), gunD, -0.008, 0.064, 0, R).rotation.y = HZ;    // rear peep sight
  // compact 4x scope on the cover rail
  A(rbox(0.07, 0.014, 0.03, 0.003), gunD, 0.1, 0.053, 0, R); for(const x of [0.08, 0.125]){ A(rbox(0.014, 0.022, 0.026, 0.003), gun, x, 0.065, 0, R); add(new THREE.TorusGeometry(0.0185, 0.0042, 6, 16), gun, x, 0.083, 0, R).rotation.y = HZ; }
  add(C(0.0165, 0.12, 14), gun, 0.1, 0.083, 0, R).rotation.z = HZ; add(lathe([[0,0],[0.0225,0],[0.0225,0.04],[0.0165,0.056],[0,0.056]], 16), gun, 0.196, 0.083, 0, R).rotation.z = HZ;
  add(lathe([[0,0],[0.0205,0],[0.0205,0.036],[0.0165,0.046],[0,0.046]], 16), gun, 0.018, 0.083, 0, R).rotation.z = -HZ;
  for(const [x, r] of [[0.1965, 0.0195], [0.0175, 0.0175]]) add(C(r, 0.002, 14), glassM, x, 0.083, 0, R).rotation.z = HZ;
  add(C(0.0085, 0.018, 10), gunD, 0.103, 0.105, 0, R); add(C(0.0085, 0.018, 10), gunD, 0.103, 0.083, 0.0235, R).rotation.x = HZ;
  // sling loop on the left of the receiver front
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.225, -0.016, -0.03, R); A(rbox(0.014, 0.012, 0.01, 0.002), gunD, 0.225, -0.004, -0.024, R);
  // sling wound round the stock; cloth strips tied to handguard and stock
  for(const x of [-0.13, -0.148, -0.166]) A(rbox(0.015, 0.064 + (-0.13-x)*0.9, 0.046, 0.004), od, x, -0.016 - (-0.13-x)*0.55, 0, R).rotation.z = 0.12;
  { const list = []; for(const [x, y] of [[0.39, 0.0], [0.41, 0.03], [0.375, 0.03], [0.4, -0.022], [0.7, 0], [0.735, 0.005], [0.758, 0], [-0.15, 0.012]]) for(const s of [-1,1])
      list.push([V(x, y, 0.021*s), V(rnd() - 0.3, -0.9 + rnd()*1.1, s*(0.4 + rnd()*0.5)), V(0, 0.3, s), 0.045 + rnd()*0.03, 0.018 + rnd()*0.01, Math.floor(rnd()*4)]);
    leaves(R, list); }
  for(const x of [0.376, 0.392, 0.408]) A(rbox(0.012, 0.075, 0.049, 0.005), x === 0.392 ? coy : coyD, x, 0.004, 0, R).rotation.z = 0.1;

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.22,1.16], spine:[1.22,1.12], chest:[1.26,1.14], neck:[1.06,1.04], clavicle:[1.2,1.4],
    upperarm:[1.24,1.24], forearm:[1.2,1.2], thigh:[1.2,1.2], shin:[1.14,1.14], foot:[1.06,1.1], toes:[1.06,1.1]};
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
  // STRAPS, PACK, BINOCULARS laid on the finished body
  // =====================================================================
  const T = [chestM, spineM, clavM[0], clavM[1]];
  for(const s of [-1,1]){                                                              // rig straps, crossing under the pack
    const rb = ribbon(CH, [V(0.15, 0.015, 0.1*s), V(0.15, 0.13, 0.11*s), V(0.09, 0.27, 0.115*s), V(-0.02, 0.3, 0.11*s), V(-0.12, 0.23, 0.095*s), V(-0.16, 0.12, 0.07*s)], 0.036, 0.007, web, {targets:T, n:34});
    onRibbon(rb, 7, rbox(0.01, 0.026, 0.044, 0.003), blk, 0.002); onRibbon(rb, 16, rbox(0.014, 0.075, 0.05, 0.005), coyD, 0.004);
    if(s < 0) onRibbon(rb, 10, rbox(0.022, 0.045, 0.032, 0.006), blk, 0.012);                                                  // press-to-talk
  }
  ribbon(CH, Array.from({length:9}, (_, i) => { const a = (68 + i*28)*D; return V(0.16*Math.cos(a), -0.055, 0.2*Math.sin(a)); }), 0.03, 0.005, web, {targets:T, n:36});  // rig waist strap
  // small day pack with a rolled net under it, radio pouch on its left side
  { const pk = new THREE.Group(); CH.add(pk); pk.position.set(-0.2, 0.06, 0);
    A(rbox(0.12, 0.27, 0.23, 0.032), vest, 0, 0, 0, pk); A(rbox(0.022, 0.24, 0.19, 0.01), coyD, 0.058, 0, 0, pk); A(rbox(0.112, 0.05, 0.22, 0.02), vest, 0, 0.128, 0, pk);
    A(rbox(0.04, 0.13, 0.18, 0.016), vest, -0.068, -0.045, 0, pk); A(rbox(0.005, 0.006, 0.16, 0.002), blk, -0.0885, 0.004, 0, pk);
    A(tube([V(0.0, 0.1, -0.115), V(-0.055, 0.1, -0.104), V(-0.063, 0.098, 0), V(-0.055, 0.1, 0.104), V(0.0, 0.1, 0.115)], 0.003, 24, 5), blk, 0, 0, 0, pk);
    for(const z of [-0.07, 0.07]){ A(rbox(0.005, 0.1, 0.018, 0.002), web, -0.062, 0.078, z, pk); A(rbox(0.009, 0.018, 0.024, 0.002), blk, -0.066, 0.045, z, pk); }
    for(const s of [-1,1]) for(const y of [-0.085, 0.05]) A(rbox(0.1, 0.018, 0.005, 0.0015), web, 0, y, 0.116*s, pk);
    const nr = add(C(0.036, 0.26, 14), od, -0.012, -0.162, 0, pk); nr.rotation.x = Math.PI/2; for(const z of [-0.075, 0.075]){ const t = add(new THREE.TorusGeometry(0.037, 0.004, 6, 16), web, -0.012, -0.162, z, pk); t.scale.z = 2.4; }
    for(const s of [-1,1]) add(C(0.022, 0.004, 12), knitD, -0.012, -0.162, 0.131*s, pk).rotation.x = Math.PI/2;
    A(rbox(0.065, 0.13, 0.045, 0.01), coy, 0.0, -0.01, -0.134, pk); A(rbox(0.05, 0.04, 0.034, 0.005), gunD, 0.0, 0.07, -0.134, pk); add(C(0.007, 0.014, 8), blk, 0.014, 0.095, -0.134, pk);
    A(tube([V(-0.012, 0.085, -0.134), V(-0.012, 0.125, -0.134), V(-0.022, 0.18, -0.132), V(-0.045, 0.25, -0.126)], 0.0045, 16, 6), blk, 0, 0, 0, pk);
    const list = []; for(let i=0;i<34;i++){ const y = 0.14 - 0.25*Math.pow(rnd(), 1.3), z = (rnd() - 0.5)*0.22, top = y > 0.115; list.push([V(top ? -0.05 + rnd()*0.09 : -0.058, top ? 0.15 : y, z), V(-0.3 - rnd()*0.4, top ? 0.1 : -0.7*rnd(), (rnd() - 0.5)*1.6), top ? V(0, 1, 0) : V(-1, 0.4, 0), 0.05 + rnd()*0.04, 0.018 + rnd()*0.012, Math.floor(rnd()*4)]); }
    leaves(pk, list); }
  // leafy strips tied over the shoulders
  root.updateMatrixWorld(true);
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', list = [], UA = J[p+'upperarm'];
    for(let i=0;i<13;i++){ const a = (-70 + 150*rnd())*D, y = 0.025 - 0.1*rnd(), r = y > -0.02 ? 0.058 : 0.069, d = V(Math.sin(a), 0, s*Math.cos(a)); list.push([d.clone().multiplyScalar(r).setY(y), V(d.x*0.6 + (rnd() - 0.5), -0.5 - rnd()*0.6, d.z*0.7), d.clone().setY(0.5), 0.06 + rnd()*0.04, 0.022 + rnd()*0.012, Math.floor(rnd()*4)]); }
    leaves(UA, list); }
  // binoculars hanging on the chest, objective lenses down
  { const bn = new THREE.Group(); CH.add(bn); bn.position.set(0.176, 0.098, -0.03); bn.rotation.set(0.06, 0.05, -0.05); const grn = paint(0x383c2c, sm());
    for(const s of [-1,1]){ const z = 0.034*s; add(lathe([[0,-0.07],[0.026,-0.07],[0.027,-0.052],[0.0235,-0.03],[0.022,0.0],[0.0,0.0]], 14), grn, 0, 0, z, bn); A(rbox(0.042, 0.042, 0.046, 0.008), grn, 0, 0.012, z*0.94, bn);
      add(C(0.0155, 0.04, 12), blk, 0, 0.046, z*0.9, bn); add(C(0.0185, 0.012, 12), rub, 0, 0.066, z*0.9, bn); add(C(0.0225, 0.002, 12), glassM, 0, -0.0705, z, bn); add(new THREE.TorusGeometry(0.0268, 0.0022, 5, 16), rub, 0, -0.066, z, bn).rotation.x = Math.PI/2; }
    add(C(0.008, 0.075, 10), blk, 0.004, 0.0, 0, bn); A(rbox(0.024, 0.012, 0.03, 0.003), grn, 0, -0.028, 0, bn); add(C(0.012, 0.014, 12), blk, 0.004, 0.04, 0, bn); }
  for(const s of [-1,1]) ribbon(CH, [V(0.16, 0.112, -0.03 + 0.05*s), V(0.15, 0.17, -0.02 + 0.062*s), V(0.09, 0.25, 0.078*s), V(0.02, 0.292, 0.088*s), V(-0.06, 0.29, 0.06*s), V(-0.085, 0.285, 0)], 0.016, 0.005, blk, {targets:T, n:22});

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
