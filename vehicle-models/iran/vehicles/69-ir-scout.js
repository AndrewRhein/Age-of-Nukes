// Iranian mountain scout: desert camouflage with a soft field cap, the checked scarf spread wide over both shoulders with its point down
// the back, chest rig, binoculars, spotting scope in a sleeve across the back; long slim Dragunov pattern rifle with a telescopic
// sight. Same crouched, jointed pose as the other scouts. +X front, +Y up, +Z his right.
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
const FGX = 0.265;                                           // left-hand hold on the handguard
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
  // hand clamped on a fore-end: f = finger direction, n = palm normal, gc = gun axis point, half = gun half height
  function handClamp(gc, f, n, s, half){
    const Y = f.clone().normalize().negate(), Z = n.clone().multiplyScalar(-s); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(V(0, -0.066, -s*(0.017 + half)).applyMatrix4(m))); return m;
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
    const curl = s > 0 ? {index:[6, 4], middle:[76, 88], ring:[80, 88], pinky:[84, 86]} : {index:[40, 62], middle:[42, 66], ring:[44, 66], pinky:[46, 62]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    if(s > 0){ J.r_thumb.rotation.set(62*D, 0, 34*D, 'ZXY'); J.r_thumb2.rotation.set(34*D, 0, 0); }
    else { J.l_thumb.rotation.set(-26*D, 0, 30*D, 'ZXY'); J.l_thumb2.rotation.set(-24*D, 0, 0); }
  }
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const RHinR = handInRifle(V(0.012, -0.102, 0), V(0.42, 0.91, 0), -6*D, 1, V(-0.004, -0.072, -0.031));     // grip of the skeleton stock
  const LHinR = handClamp(V(FGX, -0.006, 0), V(0.75, 0.42, 0.52), V(0, 0.85, -0.5), -1, 0.028);     // left hand under the handguard
  const B = J.chest.localToWorld(V(0.10, 0.12, 0.105));
  const qR = qEuler(4*D, 9*D, -9*D, 'YZX');
  const org = B.clone().sub(V(-0.256, -0.085, 0).applyQuaternion(qR));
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
  id:'ir-scout', name:'Iranian Mountain Scout', nation:'Iran',
  role:'Reconnaissance scout: long marksman rifle, binoculars, spotting scope, field cap',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // blotched desert camouflage: soft-edged irregular patches, drawn as overlapping discs
  function blotch(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ let x = r()*n, y = r()*n, a = r()*6.28; const m = 4 + Math.floor(r()*5);
        for(let j=0;j<m;j++){ const q = size*(0.5+r()*0.7);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.arc(x+ox, y+oy, q, 0, 6.3); g.fill(); }
          a += (r()-0.5)*1.6; x += Math.cos(a)*size*0.9; y += Math.sin(a)*size*0.9; } } });
    return canvasMat(cv, preview);
  }
  function canvasMat(cv, preview){
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = blotch(11, '#c0a57a', [['#9a7a50', 15, 11], ['#74704a', 10, 9], ['#5b442f', 8, 5]], '#ab9068');
  const cover = blotch(29, '#c4ab80', [['#ad9064', 9, 12], ['#86673f', 5, 7]], '#b59b70');                 // helmet cover: plain desert tan with a few brown patches
  const shem = (() => { const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    g.fillStyle = '#e6dfcf'; g.fillRect(0,0,n,n); g.fillStyle = '#3a3834';
    for(let i=0;i<8;i++) for(let j=0;j<8;j++){ g.save(); g.translate(i*16+8, j*16+8); g.rotate(Math.PI/4); g.fillRect(-4,-4,8,8); g.restore(); g.fillRect(i*16, j*16+7, 16, 2); }
    const m = canvasMat(cv, '#a9a498'); m.map.repeat.set(1.7, 1.7); return m; })();
  const coy = paint(0x6d6a43, sm()), coyD = paint(0x55532f, sm()), web = paint(0x837c54, sm());
  const od = paint(0x5b5b3a, sm());
  const skin = paint(0xb07a55, sm({roughness:0.78})), skinD = paint(0x8d5c41, sm()), brow = M(0x211a16, sm()), beard = paint(0x2f2621, sm());
  const glove = skin, gloveD = skinD;
  const bootM = paint(0x6b4f36, sm()), bootD = paint(0x513b29, sm()), sole = M(0x28231f, sm()), lace = M(0x3a2d22, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3d3b, sm({roughness:0.5})), gunD = M(0x252726, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x74777a, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const lg = paint(0x687250, sm()), lgD = paint(0x4a5239, sm()), lgL = paint(0x87906b, sm()), yel = M(0xc9a02c, sm());
  const pack = paint(0x7d6c48, sm()), packD = paint(0x65563a, sm());                       // canvas packs
  // checked scarf: one texture cell per woven check, so the pattern stays black and white at any size
  const keff = (() => { const n = 256, q = n/8, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const b = (i + j)%2; g.fillStyle = b ? '#2f2d2a' : '#e6dfcf'; g.fillRect(i*q, j*q, q, q);
      g.fillStyle = b ? '#a39d90' : '#5a564f'; g.fillRect(i*q, j*q + 3, q, 2); g.fillRect(i*q + 3, j*q, 2, q); g.fillRect(i*q, j*q + q - 5, q, 2); g.fillRect(i*q + q - 5, j*q, 2, q); }
    const m = canvasMat(cv, '#8b867b'); m.side = THREE.DoubleSide; return m; })();
  const team = mats.team;

  const ivory = paint(0xd2cab8, sm()), dark = paint(0x33312d, sm());
  const wood = paint(0x80502f, sm({roughness:0.6})), woodD = paint(0x5c3821, sm()), bake = paint(0x5d3824, sm({roughness:0.6})), bakeD = paint(0x4a2c1d, sm()), magM = M(0x2f3132, sm({roughness:0.5}));
  const gunS = M(0x3a3d3b, sm({roughness:0.5, side:THREE.DoubleSide}));
  const poly = M(0x2b2c2b, sm({roughness:0.75}));
  const wrapM = paint(0xa8946a, sm());

  // ---------- geometry helpers ----------
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const isCamo = m => m === uni || m === shem || m === cover;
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

  // cloth laid out in checks: nu x nv checks, point f(u, v) with u, v from 0 to 1
  function checked(nu, nv, f, sub=2){ const U = nu*sub, W = nv*sub, pos = [], uv = [], idx = [];
    for(let j=0;j<=W;j++) for(let i=0;i<=U;i++){ const p = f(i/U, j/W); pos.push(p.x, p.y, p.z); uv.push(i/sub/8, j/sub/8); }
    for(let j=0;j<W;j++) for(let i=0;i<U;i++){ const a = j*(U+1)+i, b = a+1, c = a+U+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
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

  // ---------- olive chest rig: four long magazine pouches, side pouches, crossed back straps ----------
  plate(crescent(0.112, 0.17, 0.13, 0.186, -62, 62, 16), -0.115, 0.075, coy, CH, 0.005);
  for(const s of [-1,1]){
    plate(crescent(0.112, 0.17, 0.124, 0.182, s > 0 ? 58 : -182, s > 0 ? 182 : -58, 16), -0.085, -0.035, web, CH, 0.004);       // waist belt round the back
    for(const tc of [100, 122]) plate(crescent(0.122, 0.181, 0.129, 0.188, s*tc-9, s*tc+9, 5), -0.08, -0.04, team, CH, 0.002);
    A(rbox(0.012, 0.1, 0.042, 0.004), web, 0.129, 0.115, 0.088*s, CH); A(rbox(0.018, 0.022, 0.05, 0.003), blk, 0.133, 0.105, 0.088*s, CH);
  }
  for(const th of [-39, -13, 13, 39]){
    onEll(A(rbox(0.036, 0.165, 0.07, 0.008), coy, 0, 0, 0, CH), 0.13, 0.186, th, -0.03, 0.016);
    onEll(A(rbox(0.042, 0.05, 0.074, 0.006), coyD, 0, 0, 0, CH), 0.13, 0.186, th, 0.036, 0.019);
    onEll(A(rbox(0.006, 0.05, 0.018, 0.002), web, 0, 0, 0, CH), 0.13, 0.186, th, 0.012, 0.041);
    onEll(add(C(0.006, 0.004, 8), metal, 0, 0, 0, CH), 0.13, 0.186, th, -0.004, 0.045).rotation.z = Math.PI/2; }
  for(const th of [70, -70]){ onEll(A(rbox(0.045, 0.1, 0.06, 0.01), coy, 0, 0, 0, CH), 0.124, 0.182, th, -0.06, 0.022);
    onEll(A(rbox(0.05, 0.03, 0.064, 0.006), coyD, 0, 0, 0, CH), 0.124, 0.182, th, -0.012, 0.025); }
  for(const th of [-39, -13, 13, 39]) for(const y of [-0.075, -0.1]) onEll(A(rbox(0.004, 0.004, 0.062, 0.0012), coyD, 0, 0, 0, CH), 0.13, 0.186, th, y, 0.034);   // stitch lines
  for(const th of [70, -70]){ onEll(A(rbox(0.006, 0.03, 0.016, 0.002), web, 0, 0, 0, CH), 0.124, 0.182, th, -0.03, 0.05); onEll(add(C(0.005, 0.004, 8), metal, 0, 0, 0, CH), 0.124, 0.182, th, -0.038, 0.054).rotation.z = Math.PI/2; }
  for(const s of [-1,1]){ A(rbox(0.01, 0.075, 0.075, 0.003), uni, 0.117, 0.13, 0.09*s, CH); A(rbox(0.02, 0.02, 0.046, 0.003), blk, -0.132, 0.0, 0.088*s, CH); }          // shirt pockets, strap sliders
  for(const th of [35, 70, 110, 150, -35, -70, -150]) { const m = onEll(A(rbox(0.008, 0.056, 0.022, 0.002), uni, 0, 0, 0, H), 0.129, 0.184, th, 0.012, 0.002); m.position.x -= 0.004; }   // belt loops
  // belt kit on the hips: webbing belt, canteen, first-aid pouch
  A(lathe([[0.176,-0.03],[0.184,-0.028],[0.184,0.012],[0.176,0.014]], 24).scale(0.7, 1, 1), web, -0.004, 0.02, 0, H); A(rbox(0.012, 0.045, 0.06, 0.004), metal, 0.128, 0.012, 0, H);
  A(ell(0.045, 0.075, 0.05, 14, 10), coy, -0.085, -0.045, -0.16, H); add(C(0.018, 0.03, 10), blk, -0.085, 0.036, -0.16, H); A(rbox(0.095, 0.012, 0.105, 0.004), web, -0.085, -0.03, -0.16, H);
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
    A(rbox(0.012, 0.009, 0.036, 0.002), brow, 0.107, 0.105, 0.031*s, HD).rotation.x = 0.1*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.008, 0.03, 0.003), skinD, 0.103, 0.012, 0, HD);                  // mouth
  for(const s of [-1,1]){ A(ell(0.007, 0.0075, 0.013, 10, 8), M(0xe9e2d4, sm()), 0.1, 0.082, 0.031*s, HD);        // eyes
    A(ell(0.004, 0.006, 0.006, 8, 6), M(0x2a211b, sm()), 0.1055, 0.082, 0.031*s, HD); }
  // full beard and moustache
  A(ell(0.076, 0.06, 0.07, 20, 14), beard, 0.028, 0.008, 0, HD); A(ell(0.031, 0.026, 0.035, 12, 8), beard, 0.078, -0.014, 0, HD);
  for(const s of [-1,1]){ A(ell(0.01, 0.009, 0.02, 10, 6), beard, 0.101, 0.026, 0.015*s, HD).rotation.x = 0.35*s; A(ell(0.02, 0.04, 0.008, 10, 8), beard, 0.018, 0.05, 0.074*s, HD); }
  // field cap in uniform cloth: soft crown, team-colour band, stitched peak
  const CAP = new THREE.Group(); HD.add(CAP); CAP.position.set(0.006, 0.128, 0); CAP.rotation.z = 0.1;
  A(lathe([[0.1,0],[0.106,0.004],[0.108,0.03],[0.111,0.062],[0.106,0.082],[0.085,0.092],[0.0004,0.097]], 26).scale(1, 1, 0.86), uni, 0, 0, 0, CAP);
  add(lathe([[0.107,0.006],[0.1125,0.009],[0.114,0.036],[0.109,0.04]], 26).scale(1, 1, 0.86), team, 0, 0, 0, CAP);
  A(new THREE.TorusGeometry(0.106, 0.004, 5, 26).rotateX(Math.PI/2).scale(1, 1, 0.86), uni, 0, 0.082, 0, CAP);
  const bill = plate([[0.06,-0.078],[0.10,-0.078],[0.14,-0.062],[0.163,-0.03],[0.168,0],[0.163,0.03],[0.14,0.062],[0.10,0.078],[0.06,0.078]], -0.004, 0.004, uni, CAP, 0.002); cuv(bill.geometry); bill.rotation.z = -0.2; bill.position.y = 0.018;
  for(const s of [-1,1]) for(const a of [70, 105]) { const m = add(C(0.004, 0.004, 8), metal, 0.1095*Math.cos(a*D), 0.055, 0.0945*Math.sin(a*D)*s, CAP); m.quaternion.setFromUnitVectors(V(0,1,0), V(Math.cos(a*D), 0, Math.sin(a*D)*s)); }  // eyelets
  for(const s of [-1,1]) for(const k of [0,1,2]) A(rbox(0.05-k*0.01, 0.0025, 0.003, 0.0008), web, 0.118, 0.0235-0.0235+0.0, 0, CAP).position.set(0.118+k*0.004, 0.0-0.0005, (0.018+k*0.02)*s);   // peak stitching
  A(rbox(0.006, 0.026, 0.03, 0.002), uni, -0.112, 0.022, 0, CAP);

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
    // bare hand
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA); // wrist
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.012, 0.012, 0.003, 0.001), skinD, 0, -0.03, 0.0095*s, J[p+'thumb2']);                       // thumbnail
    if(s < 0){ A(new THREE.CylinderGeometry(0.0375, 0.0375, 0.016, 16).scale(1, 1, 0.85), blk, 0, 0.012, 0, HA); add(C(0.016, 0.01, 14), metal, 0, 0.012, 0.034*s, HA).rotation.x = Math.PI/2; } // watch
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
    // knee pad: tan-olive shell with a dark cap
    A(rbox(0.02, 0.135, 0.098, 0.012), coyD, 0.05, -0.035, 0, SH);
    A(ell(0.026, 0.07, 0.049, 16, 10), coy, 0.062, -0.034, 0, SH);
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
  const R = J.rifle, HZ = Math.PI/2;
  // skeleton stock with thumbhole, one piece of laminate
  { const s = new THREE.Shape([[0.054,-0.036],[0.0,-0.014],[-0.06,-0.013],[-0.246,-0.03],[-0.246,-0.148],[-0.222,-0.152],[-0.052,-0.182],[-0.03,-0.184],[0.0,-0.172],[0.008,-0.162],[0.026,-0.11],[0.05,-0.062]].map(p => new THREE.Vector2(p[0], p[1])));
    s.holes.push(new THREE.Path([[0.006,-0.052],[-0.034,-0.146],[-0.052,-0.152],[-0.195,-0.126],[-0.204,-0.116],[-0.2,-0.082],[-0.185,-0.066],[-0.06,-0.044],[-0.012,-0.04]].map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.022, bevelEnabled:true, bevelThickness:0.005, bevelSize:0.004, bevelSegments:2}); g.translate(0, 0, -0.011); A(g, wood, 0, 0, 0, R); }
  A(rbox(0.014, 0.124, 0.036, 0.005), rub, -0.254, -0.089, 0, R); A(rbox(0.006, 0.118, 0.035, 0.002), metal, -0.245, -0.089, 0, R);
  A(rbox(0.13, 0.03, 0.036, 0.01), M(0x2b2621, sm({roughness:0.8})), -0.145, -0.012, 0, R).rotation.z = 0.08;             // clip-on cheek rest
  for(const x of [-0.18, -0.11]) A(rbox(0.012, 0.04, 0.038, 0.003), metal, x, -0.028, 0, R).rotation.z = 0.08;
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.026, 0.003, 0.002, 0.0008), woodD, 0.012 - i*0.009, -0.09 - i*0.02, 0.0165*s, R).rotation.z = 0.4;   // grip grooves
  // milled receiver, ribbed cover, controls
  extrude([[-0.012,0.014],[-0.012,-0.02],[0.03,-0.04],[0.19,-0.04],[0.196,-0.02],[0.196,0.014]], 0.034, gun, 0, R, 0.004);
  extrude([[-0.012,0.01],[0.0,0.027],[0.15,0.027],[0.156,0.01]], 0.03, gun, 0, R, 0.006);
  for(let i=0;i<6;i++) A(rbox(0.005, 0.005, 0.028, 0.001), gunD, 0.014 + i*0.022, 0.027, 0, R);
  A(rbox(0.05, 0.022, 0.032, 0.003), gun, 0.175, 0.014, 0, R); A(rbox(0.03, 0.012, 0.018, 0.002), gunD, 0.176, 0.028, 0, R); A(rbox(0.05, 0.004, 0.014, 0.001), gunD, 0.168, 0.036, 0, R).rotation.z = 0.12;   // rear sight
  A(rbox(0.07, 0.014, 0.003, 0.001), gunD, 0.1, 0.006, 0.0175, R); rod(R, V(0.115, 0.008, 0.016), V(0.118, 0.012, 0.043), 0.005, metal, 8);
  A(rbox(0.09, 0.009, 0.003, 0.001), metal, 0.055, -0.014, 0.0185, R).rotation.z = 0.12; add(C(0.0085, 0.004, 12), metal, 0.014, -0.018, 0.0185, R).rotation.x = HZ;
  for(const s of [-1,1]) for(const x of [0.05, 0.082, 0.18]) add(C(0.0033, 0.003, 8), metal, x, -0.03, 0.0175*s, R).rotation.x = HZ;
  extrude([[0.096,-0.036],[0.172,-0.036],[0.178,-0.08],[0.188,-0.122],[0.118,-0.132],[0.106,-0.085]], 0.026, gunD, 0, R, 0.004);     // 10-round magazine
  A(rbox(0.078, 0.007, 0.03, 0.002), gun, 0.153, -0.128, 0, R).rotation.z = 0.14;
  for(const s of [-1,1]) for(const x of [0.122, 0.14, 0.158]) A(rbox(0.004, 0.066, 0.003, 0.001), gun, x, -0.08, 0.0132*s, R).rotation.z = 0.12;
  A(rbox(0.044, 0.005, 0.012, 0.002), gun, 0.072, -0.078, 0, R); A(rbox(0.005, 0.042, 0.012, 0.002), gun, 0.094, -0.059, 0, R); A(rbox(0.005, 0.026, 0.007, 0.0015), metal, 0.072, -0.054, 0, R).rotation.z = 0.25;
  // two-piece laminate handguard with cooling slots
  extrude([[0.196,0.022],[0.196,-0.024],[0.215,-0.03],[0.4,-0.022],[0.425,-0.014],[0.425,0.024],[0.4,0.03],[0.23,0.031]], 0.046, wood, 0, R, 0.009);
  for(const s of [-1,1]){ for(let i=0;i<2;i++) for(let j=0;j<3;j++) A(rbox(0.045, 0.006, 0.003, 0.001), gunD, 0.262 + j*0.056, 0.014 - i*0.014, 0.0225*s, R); A(rbox(0.2, 0.002, 0.003, 0.0008), woodD, 0.31, -0.008, 0.0226*s, R); }
  A(rbox(0.016, 0.05, 0.044, 0.004), gun, 0.43, 0.004, 0, R); A(rbox(0.01, 0.052, 0.048, 0.004), gun, 0.2, 0.0, 0, R);
  // long thin barrel, gas tube and block, front sight, slotted flash hider
  add(cyl(0.0085, 0.0105, 0.41, 12), gun, 0.635, 0, 0, R).rotation.z = -HZ; add(C(0.0085, 0.1, 12), gun, 0.485, 0.024, 0, R).rotation.z = HZ;
  A(rbox(0.05, 0.05, 0.024, 0.004), gun, 0.555, 0.012, 0, R); add(C(0.01, 0.018, 10), metal, 0.587, 0.024, 0, R).rotation.z = HZ;
  A(rbox(0.034, 0.024, 0.022, 0.003), gun, 0.8, 0.006, 0, R); A(rbox(0.018, 0.022, 0.012, 0.002), gun, 0.8, 0.026, 0, R); add(C(0.0018, 0.022, 6), metal, 0.8, 0.046, 0, R);
  const sr = add(new THREE.TorusGeometry(0.0115, 0.002, 6, 16), gun, 0.8, 0.046, 0, R); sr.rotation.y = HZ;
  add(lathe([[0,0],[0.013,0],[0.0135,0.012],[0.0135,0.095],[0.0155,0.105],[0.0155,0.12],[0.008,0.122],[0.006,0.116],[0,0.116]], 16), gun, 0.955, 0, 0, R).rotation.z = HZ;
  R.children[R.children.length-1].position.x = 0.835; R.children[R.children.length-1].rotation.z = -HZ;
  for(let i=0;i<5;i++) A(rbox(0.055, 0.0045, 0.0045, 0.001), blk, 0.89, 0.0128*Math.cos(i*72*D), 0.0128*Math.sin(i*72*D), R);
  // turns of sand-coloured cloth on the barrel
  for(const x of [0.63, 0.648, 0.666, 0.70, 0.718]) add(C(0.0135, 0.021, 10), wrapM, x, 0, 0, R).rotation.set(0, 0.12, HZ);
  // PSO-1 telescopic sight on its left-side rail (tube axis y = 0.082, on the eye line)
  A(rbox(0.1, 0.018, 0.008, 0.002), gun, 0.06, -0.01, -0.02, R); A(rbox(0.07, 0.062, 0.009, 0.003), gunD, 0.06, 0.02, -0.027, R); A(rbox(0.06, 0.03, 0.022, 0.004), gunD, 0.06, 0.056, -0.014, R);
  rod(R, V(0.045, -0.012, -0.03), V(0.085, -0.018, -0.034), 0.0045, metal, 8);
  add(C(0.0165, 0.2, 18), gunD, 0.065, 0.082, 0, R).rotation.z = HZ; A(rbox(0.06, 0.036, 0.036, 0.007), gunD, 0.06, 0.082, 0, R);
  add(lathe([[0,0],[0.0225,0],[0.0225,0.07],[0.0165,0.085],[0,0.085]], 18), gunD, 0.245, 0.082, 0, R).rotation.z = HZ; add(C(0.0195, 0.002, 16), glassM, 0.2455, 0.082, 0, R).rotation.z = HZ; 
  for(const x of [0.185, 0.235]) add(C(0.0236, 0.006, 18), gun, x, 0.082, 0, R).rotation.z = HZ;
  add(lathe([[0,0],[0.0215,0],[0.0195,0.012],[0.0205,0.024],[0.0185,0.036],[0.0195,0.046],[0.017,0.052],[0,0.052]], 16), rub, -0.082, 0.082, 0, R).rotation.z = -HZ;                         // rubber eyecup
  add(C(0.0145, 0.022, 14), gunD, 0.055, 0.11, 0, R); add(C(0.0155, 0.006, 14), metal, 0.055, 0.118, 0, R); add(C(0.0125, 0.02, 14), gunD, 0.055, 0.082, 0.026, R).rotation.x = HZ; add(C(0.0135, 0.005, 14), metal, 0.055, 0.082, 0.034, R).rotation.x = HZ;
  add(C(0.0085, 0.034, 12), gunD, 0.1, 0.064, -0.014, R).rotation.z = HZ;                                 // reticle lamp battery

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.18,1.14], spine:[1.2,1.14], chest:[1.22,1.18], neck:[1.2,1.2], clavicle:[1.3,1.6],
    upperarm:[1.2,1.2], forearm:[1.16,1.16], thigh:[1.18,1.18], shin:[1.16,1.16], foot:[1.08,1.12], toes:[1.08,1.12]};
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
  // CHECKED SCARF SPREAD WIDE (added after BULK, in bulked chest space): over both shoulders, short point on the chest, long point down the back
  // =====================================================================
  {
    const st = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };
    const shawl = (u, t) => { const ph = u*2*Math.PI, c = Math.cos(ph), s = Math.sin(ph), d = Math.abs(Math.atan2(s, c))/D;
      const fr = st(1 - d/64), bk = st((d - 108)/72), o = 1 - (1-t)*(1-t);
      const rx = 0.088 + ((c > 0 ? 0.19 : 0.182) - 0.088)*o, rz = 0.088 + (0.252 - 0.088)*o, fold = t*(0.0075*Math.sin(7*ph + 1) + 0.0045*Math.sin(13*ph));
      const y0 = 0.328, y1 = 0.235 - 0.09*fr - 0.255*bk;
      return V((rx + fold)*c, y0 + (y1 - y0)*Math.pow(t, 1.35 + 0.25*Math.max(fr, bk)) + 0.014*Math.sin(t*Math.PI)*(1 - fr)*(1 - bk) + 0.5*fold, (rz + fold)*s*(1 - 0.22*fr*t - 0.12*bk*t)); };
    add(checked(32, 9, shawl), keff, 0, 0, 0, CH);
    for(let i=0;i<54;i++){ const u = i/54, a = shawl(u, 0.985), b = shawl(u, 0.9), d = a.clone().sub(b).normalize(); d.y -= 0.6; d.normalize(); rod(CH, a, a.clone().addScaledVector(d, 0.02 + 0.006*(i%3)), 0.0034, i%2 ? ivory : dark, 5); }   // tassels
    for(const [y, r, t, a, b] of [[0.32, 0.096, 0.028, 0.10, 0.15], [0.35, 0.086, 0.023, -0.12, -0.08]]){
      const m = add(checked(16, 6, (u, v) => { const p = u*2*Math.PI, q = -v*2*Math.PI, k = r + t*Math.cos(q)*(1 + 0.12*Math.sin(5*p)); return V(k*0.92*Math.cos(p), t*Math.sin(q), k*Math.sin(p)); }), keff, 0.01, y, 0, CH); m.rotation.set(a, 0, b); }
    add(checked(6, 4, (u, v) => V(0.03*Math.sin(v*Math.PI)*Math.cos(-u*2*Math.PI), -0.03*Math.cos(v*Math.PI), 0.036*Math.sin(v*Math.PI)*Math.sin(-u*2*Math.PI))), keff, 0.118, 0.305, -0.028, CH);   // knot
  }
  // =====================================================================
  // SCOUT'S LOAD: spotting scope slung in a canvas sleeve down the left of the back, field pack low on the hips, binoculars on the chest
  // =====================================================================
  { const ss = new THREE.Group(); CH.add(ss); ss.position.set(-0.212, 0.07, -0.05); ss.rotation.x = -0.5;
    add(C(0.037, 0.36, 18), pack, 0, 0, 0, ss); for(const y of [-0.13, 0.13]) add(C(0.0395, 0.022, 18), web, 0, y, 0, ss); add(C(0.039, 0.012, 18), packD, 0, 0.18, 0, ss); add(C(0.039, 0.02, 18), packD, 0, -0.18, 0, ss);
    add(C(0.027, 0.06, 16), lgD, 0, 0.215, 0, ss); add(cyl(0.018, 0.027, 0.03, 16), lgD, 0, 0.258, 0, ss); add(C(0.02, 0.032, 14), rub, 0, 0.288, 0, ss); add(C(0.015, 0.002, 12), glassM, 0, 0.3045, 0, ss);
    for(let i=0;i<3;i++) rod(ss, V(-0.043, -0.15, -0.016 + i*0.016), V(-0.043, 0.12, -0.016 + i*0.016), 0.0066, gunD, 8); for(const y of [-0.07, 0.06]) A(rbox(0.03, 0.02, 0.056, 0.003), web, -0.036, y, 0, ss);
    const k = v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)), ends = [0.14, -0.14].map(y => V(0.02, y, 0).applyEuler(ss.rotation).add(ss.position));
    strapPath(CH, [ends[0], V(-0.13, 0.33, 0.085), V(-0.02, 0.345, 0.13), V(0.09, 0.32, 0.115), V(0.178, 0.245, 0.085), V(0.212, 0.15, 0.03), V(0.2, 0.08, -0.06), k(V(0.12, 0.03, -0.165)), k(V(0.0, 0.0, -0.198)), k(V(-0.11, -0.04, -0.165)), ends[1]], 0.03, 0.005, web, V(0, 0.12, 0)); }
  { const wp = new THREE.Group(); H.add(wp); wp.position.set(-0.2, 0.03, 0); A(rbox(0.1, 0.13, 0.23, 0.025), pack, 0, 0, 0, wp); A(rbox(0.106, 0.045, 0.236, 0.016), packD, -0.002, 0.052, 0, wp); for(const z of [-0.06, 0.06]){ A(rbox(0.006, 0.1, 0.02, 0.002), web, -0.054, 0.0, z, wp); A(rbox(0.012, 0.018, 0.026, 0.003), blk, -0.057, 0.012, z, wp); }
    { const b = A(C(0.042, 0.25, 14), uni, -0.012, -0.1, 0, wp); b.rotation.x = Math.PI/2; for(const s of [-1,1]) add(C(0.0445, 0.02, 14), web, -0.012, -0.1, 0.07*s, wp).rotation.x = Math.PI/2; } }
  // binoculars hanging on the chest, objective lenses down
  { const bn = new THREE.Group(); CH.add(bn); bn.position.set(0.225, 0.062, -0.02); bn.rotation.set(0.06, 0.05, -0.05); const grn = paint(0x383c2c, sm());
    for(const s of [-1,1]){ const z = 0.034*s; add(lathe([[0,-0.07],[0.026,-0.07],[0.027,-0.052],[0.0235,-0.03],[0.022,0.0],[0.0,0.0]], 14), grn, 0, 0, z, bn); A(rbox(0.042, 0.042, 0.046, 0.008), grn, 0, 0.012, z*0.94, bn);
      add(C(0.0155, 0.04, 12), blk, 0, 0.046, z*0.9, bn); add(C(0.0185, 0.012, 12), rub, 0, 0.066, z*0.9, bn); add(C(0.0225, 0.002, 12), glassM, 0, -0.0705, z, bn); add(new THREE.TorusGeometry(0.0268, 0.0022, 5, 16), rub, 0, -0.066, z, bn).rotation.x = Math.PI/2; }
    add(C(0.008, 0.075, 10), blk, 0.004, 0.0, 0, bn); A(rbox(0.024, 0.012, 0.03, 0.003), grn, 0, -0.028, 0, bn); add(C(0.012, 0.014, 12), blk, 0.004, 0.04, 0, bn); }
  for(const s of [-1,1]) A(tube([V(0.222, 0.085, -0.02 + 0.045*s), V(0.21, 0.15, -0.01 + 0.055*s), V(0.17, 0.25, 0.07*s), V(0.09, 0.325, 0.1*s)], 0.0045, 18, 5), blk, 0, 0, 0, CH);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
