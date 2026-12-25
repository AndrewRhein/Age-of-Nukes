// Iranian drone operator: the infantryman's desert camouflage, tan helmet cover and checked scarf, one-piece video goggles over his eyes
// and a tablet ground station with side grips in both hands; hard-framed canvas pack with a small delta-wing drone strapped on the back, a
// quadcopter flat on the lid and a tracking aerial on a mast, folding-stock AKM on the right side. Shared jointed body; +X front, +Y up, +Z his right.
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
  J.neck.rotation.set(0, 0, -8*D);
  J.head.rotation.set(0, 0, -12*D);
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
  // folding-stock AKM strapped to the right side of the antenna pack, muzzle down (rifle x along the bore)
  const rifle = joint('rifle', 'chest', 0, 0, 0);
  const X = V(0.05, -1, 0).normalize(), Z = V(0, 0, 1), Y = new THREE.Vector3().crossVectors(Z, X);
  rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  rifle.position.set(-0.265, 0.31, 0.212);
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
  id:'ir-operator', name:'Iranian Drone Operator', nation:'Iran',
  role:'Drone operator (video goggles, tablet ground station, delta-wing drone and quadcopter on the pack)',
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
  const bagM = pack, bagD = packD, pnl = paint(0x6b6a55, sm()), pnlM = paint(0x5c5f4e, sm()), mast = M(0x2c2e28, sm());
  const wht = paint(0xcfcabb, sm({roughness:0.7})), whtD = paint(0xaaa596, sm()), propW = paint(0x6b4a2c, sm({roughness:0.5}));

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
    const st = A(new THREE.TorusGeometry(0.122, 0.009, 8, 22, Math.PI), web, 0.0, 0.158, 0.088*s, CH); st.scale.set(1.03, 1, 2.4);
    A(rbox(0.012, 0.1, 0.042, 0.004), web, 0.129, 0.115, 0.088*s, CH); A(rbox(0.018, 0.022, 0.05, 0.003), blk, 0.133, 0.105, 0.088*s, CH);
    A(rbox(0.012, 0.21, 0.042, 0.004), web, -0.126, 0.055, 0.088*s, CH);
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
  A(rbox(0.06, 0.1, 0.1, 0.012), coy, -0.13, -0.02, 0.075, H); A(rbox(0.065, 0.03, 0.105, 0.006), coyD, -0.132, 0.025, 0.075, H); A(rbox(0.006, 0.03, 0.03, 0.002), mats.red, -0.163, -0.03, 0.075, H);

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
  const stub = paint(0x7a5640, sm({roughness:0.95}));
  // short stubble and moustache
  A(ell(0.076, 0.06, 0.07, 20, 14), stub, 0.028, 0.008, 0, HD); A(ell(0.028, 0.023, 0.032, 12, 8), stub, 0.078, -0.012, 0, HD);
  for(const s of [-1,1]){ A(ell(0.01, 0.009, 0.02, 10, 6), beard, 0.101, 0.026, 0.015*s, HD).rotation.x = 0.35*s; A(ell(0.02, 0.04, 0.008, 10, 8), stub, 0.018, 0.05, 0.074*s, HD); }
  // ---------- steel-grey helmet under a tan cloth cover, dropping over the ears and nape ----------
  const hc = V(0.004, 0.107, 0), ha = 0.136, hb = 0.129, hcz = 0.119;
  const thMax = ph => 1.66 - 0.17*Math.cos(ph) + 0.03*Math.pow(Math.sin(ph), 2);
  const flare = th => { const t = Math.min(1, Math.max(0, (th - 1.0)/0.62)); return t*t*(3-2*t); };
  const hpt = (ph, th, k=1) => { const e = 1 + 0.065*flare(th)*Math.pow(Math.sin(ph), 2) + 0.03*flare(th)*Math.max(0, -Math.cos(ph));
    return V(hc.x + ha*k*e*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*e*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4636), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.014, 0.012)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.004)); }
  add(tube(rimPts, 0.005, 72, 6, true), coyD, 0, 0, 0, HD);
  // team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  // cover seams: crown strip front to back, and the drawcord hem
  for(const z of [-0.2, 0.2]){ const seam = []; for(let i=0;i<=14;i++){ const a = (i/14*2 - 1)*1.25; seam.push(hpt(a < 0 ? z*(1.0) : Math.PI - z, Math.max(0.12, Math.abs(a)), 1.016).setZ(hc.z + z*0.2)); }
    A(tube(seam, 0.0025, 24, 4), cover, 0, 0, 0, HD); }
  { const hemP = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; hemP.push(hpt(ph, thMax(ph) - 0.13, 1.016)); } add(tube(hemP, 0.0024, 72, 4, true), od, 0, 0, 0, HD); }
  // webbing loops over the drawcord, blank patches
  const onH = (geo, mat, ph, th, k) => { const p = hpt(ph, th, k), m = A(geo, mat, p.x, p.y, p.z, HD); m.quaternion.setFromUnitVectors(V(1,0,0), p.clone().sub(hc).normalize()); return m; };
  for(const s of [-1,1]) for(const a of [70, 100, 130]) onH(rbox(0.005, 0.02, 0.014, 0.002), od, s*a*D, thMax(s*a*D) - 0.14, 1.02);
  onH(rbox(0.006, 0.045, 0.06, 0.003), cover, Math.PI, 0.62, 1.015); onH(rbox(0.006, 0.034, 0.045, 0.003), cover, 0, 0.32, 1.015);
  // chinstrap and cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.074*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.014, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.014, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.014, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), blk, 0.075, -0.03, 0, HD);

  // ---------- one-piece video goggles over the eyes: padded box with a bevelled face plate, strap to the helmet, two stub aerials below ----------
  { const gg = new THREE.Group(); HD.add(gg); gg.position.set(0.126, 0.076, 0); const gb = paint(0x3b3c38, sm()), gc = paint(0x2a2b28, sm());
    A(rbox(0.032, 0.08, 0.152, 0.013), rub, -0.02, 0, 0, gg);
    const b = extrude([[0.0,-0.046],[0.036,-0.046],[0.056,-0.03],[0.062,0.012],[0.05,0.036],[0.0,0.038]], 0.168, gb, 0, gg, 0.008); b.position.z += 0;
    A(rbox(0.006, 0.05, 0.13, 0.003), glassM, 0.0655, -0.004, 0, gg).rotation.z = 0.12; A(rbox(0.004, 0.006, 0.11, 0.001), gc, 0.07, -0.02, 0, gg);
    A(rbox(0.04, 0.006, 0.07, 0.002), gc, 0.022, 0.046, 0, gg); for(let i=0;i<5;i++) A(rbox(0.026, 0.003, 0.006, 0.001), blk, 0.022, 0.0495, -0.024 + i*0.012, gg);
    for(const s of [-1,1]){ A(rbox(0.04, 0.034, 0.008, 0.002), gc, 0.022, 0.0, 0.093*s, gg); add(C(0.0085, 0.02, 10), gunD, 0.03, 0.0, 0.103*s, gg).rotation.x = Math.PI/2; const pd = new THREE.Group(); gg.add(pd); pd.position.set(0.03, -0.006, 0.112*s); pd.rotation.x = -0.35*s; rod(pd, V(0, 0, 0), V(0, -0.05, 0), 0.0042, blk, 6); A(rbox(0.008, 0.05, 0.026, 0.004), gc, 0, -0.06, 0, pd); }
    const st = []; for(let j=0;j<=24;j++){ const ph = (62 + j/24*236)*D; st.push(hpt(ph, 1.4, 1.035)); }
    for(let j=0;j<24;j++) strap(HD, st[j], st[j+1], 0.028, 0.005, coyD, st[j].clone().add(st[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    for(const s of [-1,1]) strap(HD, V(0.14, 0.08, 0.086*s), s > 0 ? st[0] : st[24], 0.026, 0.005, coyD, V(0.3, 0, s), 0.01); }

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
  // AKM type rifle with folding stock, 0.65 m folded on the right side of the pack, muzzle down (the 'rifle' joint); y = 0 is the bore line, muzzle at x = 0.622
  // =====================================================================
  const R = J.rifle, rx = (m) => { m.rotation.z = Math.PI/2; return m; }, rz = (m) => { m.rotation.x = Math.PI/2; return m; };
  A(rbox(0.262, 0.058, 0.032, 0.004), gun, 0.111, -0.02, 0, R);                       // stamped receiver
  { const g = new THREE.CylinderGeometry(0.0165, 0.0165, 0.215, 14); rx(add(g, gun, 0.09, 0.014, 0, R)).scale.set(1.15, 1, 1); }  // dust cover
  for(let i=0;i<5;i++) rx(add(C(0.0172, 0.004, 14), gunD, 0.04 + i*0.03, 0.014, 0, R)).scale.set(1.15, 1, 1);   // cover ribs
  for(const s of [-1,1]){ A(rbox(0.03, 0.016, 0.003, 0.001), gunD, 0.145, -0.036, 0.0165*s, R);                  // mag-well dimple
    for(const x of [0.0, 0.045, 0.075, 0.215]) rz(add(C(0.0035, 0.004, 8), metal, x, -0.032, 0.0165*s, R)); }     // rivets
  A(rbox(0.14, 0.012, 0.004, 0.0015), gunD, 0.105, -0.007, 0.018, R).rotation.z = 0.06;                            // selector lever
  rz(add(C(0.009, 0.006, 10), gunD, 0.04, -0.012, 0.018, R));
  A(rbox(0.055, 0.012, 0.004, 0.001), metal, 0.155, 0.008, 0.0165, R);                                             // bolt carrier in the port
  rz(add(C(0.0045, 0.026, 8), metal, 0.178, 0.008, 0.028, R)); add(new THREE.SphereGeometry(0.006, 8, 6), metal, 0.178, 0.008, 0.041, R); // charging handle
  A(rbox(0.012, 0.012, 0.018, 0.002), gunD, -0.02, 0.012, 0, R);                                                    // cover catch
  // pistol grip, trigger, guard
  extrude([[0.016,-0.046],[0.056,-0.046],[0.05,-0.08],[0.03,-0.152],[-0.008,-0.152],[0.002,-0.11],[0.012,-0.075]], 0.03, bakeD, 0, R, 0.006);
  for(let i=0;i<4;i++) for(const s of [-1,1]) A(rbox(0.026, 0.003, 0.002, 0.0008), bake, 0.026 - i*0.004, -0.09 - i*0.014, 0.0165*s, R);
  A(rbox(0.062, 0.005, 0.012, 0.002), gun, 0.082, -0.084, 0, R); A(rbox(0.005, 0.036, 0.012, 0.002), gun, 0.112, -0.066, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.062, 0, R).rotation.z = 0.25;
  A(rbox(0.005, 0.026, 0.014, 0.001), gunD, 0.104, -0.062, 0, R).rotation.z = -0.3;                               // mag catch
  // deeply curved ribbed steel magazine for 7.62 mm
  extrude([[0.112,-0.04],[0.178,-0.04],[0.186,-0.085],[0.206,-0.13],[0.24,-0.172],[0.192,-0.208],[0.156,-0.162],[0.128,-0.105]], 0.026, magM, 0, R, 0.004);
  A(rbox(0.064, 0.009, 0.031, 0.002), gunD, 0.217, -0.192, 0, R).rotation.z = 0.65;
  for(const s of [-1,1]) for(const k of [0.25, 0.5, 0.75]){ const P = [[0.112,0.178,-0.055],[0.132,0.19,-0.1],[0.163,0.214,-0.146],[0.196,0.236,-0.186]].map(([a, b, y], i) => V(a + (b-a)*k, y + (i > 1 ? 0.03*(k-0.5)*(i-1) : 0), 0.0145*s));
    for(let i=0;i<3;i++) strap(R, P[i], P[i+1], 0.005, 0.003, gunD, V(0,0,s), 0.003); }
  // steel stock folded forward under the receiver: two arms, hinge block, butt plate below the handguard
  A(rbox(0.016, 0.05, 0.036, 0.004), gun, -0.026, -0.018, 0, R); rz(add(C(0.011, 0.052, 12), gunD, -0.02, -0.03, 0, R));
  for(const s of [-1,1]) strap(R, V(-0.02, -0.03, 0.0235*s), V(0.262, -0.052, 0.0235*s), 0.016, 0.006, gun, V(0, 0, s), 0.01);
  A(rbox(0.012, 0.05, 0.056, 0.004), gun, 0.266, -0.066, 0, R); A(rbox(0.05, 0.008, 0.05, 0.003), gun, 0.246, -0.09, 0, R);
  // rear sight block and leaf, lower + upper wooden handguards, gas tube
  A(rbox(0.05, 0.036, 0.03, 0.003), gun, 0.262, 0.012, 0, R); A(rbox(0.05, 0.006, 0.014, 0.0015), gunD, 0.272, 0.036, 0, R).rotation.z = 0.12;
  A(rbox(0.006, 0.012, 0.018, 0.001), gunD, 0.25, 0.036, 0, R);
  extrude([[0.286,-0.036],[0.3,-0.041],[0.41,-0.033],[0.428,-0.024],[0.428,0.004],[0.286,0.006]], 0.03, wood, 0, R, 0.008);
  for(const s of [-1,1]) A(rbox(0.1, 0.006, 0.003, 0.001), woodD, 0.356, -0.012, 0.0232*s, R);
  rx(A(C(0.0155, 0.128, 12), wood, 0.352, 0.022, 0, R)); A(rbox(0.012, 0.05, 0.036, 0.003), gun, 0.432, 0.0, 0, R); A(rbox(0.01, 0.046, 0.038, 0.003), gun, 0.288, -0.006, 0, R);
  rx(add(C(0.009, 0.05, 10), gun, 0.44, 0.022, 0, R)); A(rbox(0.032, 0.04, 0.02, 0.003), gun, 0.472, 0.012, 0, R).rotation.z = -0.25;     // gas block
  // barrel, cleaning rod, hooded front sight, slanted muzzle piece
  rx(add(C(0.0085, 0.17, 12), gun, 0.515, 0, 0, R)); rx(add(C(0.003, 0.15, 6), metal, 0.5, -0.017, 0, R));
  A(rbox(0.03, 0.03, 0.02, 0.003), gun, 0.562, 0.004, 0, R); A(rbox(0.016, 0.03, 0.01, 0.002), gun, 0.564, 0.03, 0, R);
  for(const s of [-1,1]) A(rbox(0.014, 0.024, 0.003, 0.001), gun, 0.564, 0.052, 0.0075*s, R); add(C(0.002, 0.02, 6), gunD, 0.564, 0.05, 0, R);
  A(rbox(0.014, 0.012, 0.008, 0.001), gun, 0.562, -0.017, 0, R);
  rx(add(C(0.0112, 0.024, 14), gun, 0.592, 0, 0, R)); { const o = add(new THREE.CylinderGeometry(0.0112, 0.0112, 0.03, 14, 1, true, 0, Math.PI*1.15), gunS, 0.609, 0, 0, R); o.rotation.set(Math.PI*0.42, 0, Math.PI/2, 'ZYX'); }
  rx(add(C(0.0062, 0.003, 10), blk, 0.605, 0, 0, R));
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

  const FRX = 0.19, BKX = 0.15, FRY = 0.13;                                                // shawl reach at the front and back, drop of the front point
  // =====================================================================
  // CHECKED SCARF (added after BULK, in bulked chest space): shawl over the shoulders with a point on the chest, coils round the neck
  // =====================================================================
  {
    const st = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };
    const shawl = (u, t) => { const ph = u*2*Math.PI, c = Math.cos(ph), s = Math.sin(ph), d = Math.abs(Math.atan2(s, c))/D;
      const fr = st(1 - d/68), bk = st((d - 125)/55), o = 1 - (1-t)*(1-t);
      const rx = 0.088 + ((c > 0 ? FRX : BKX) - 0.088)*o, rz = 0.088 + (0.212 - 0.088)*o, fold = t*(0.0065*Math.sin(7*ph + 1) + 0.004*Math.sin(13*ph));
      const y0 = 0.328, y1 = 0.268 - FRY*fr - 0.05*bk;
      return V((rx + fold)*c, y0 + (y1 - y0)*Math.pow(t, 1.35 + 0.25*fr) + 0.012*Math.sin(t*Math.PI)*(1 - fr) + 0.5*fold, (rz + fold)*s*(1 - 0.22*fr*t)); };
    add(checked(28, 6, shawl), keff, 0, 0, 0, CH);
    // rolled hem and tassels
    for(let i=0;i<44;i++){ const u = i/44, a = shawl(u, 0.985), b = shawl(u, 0.9), d = a.clone().sub(b).normalize(); d.y -= 0.6; d.normalize(); rod(CH, a, a.clone().addScaledVector(d, 0.018 + 0.006*(i%3)), 0.0032, i%2 ? ivory : dark, 5); }
    for(const [y, r, t, a, b] of [[0.322, 0.094, 0.026, 0.10, 0.13], [0.35, 0.086, 0.023, -0.12, -0.10]]){
      const m = add(checked(16, 6, (u, v) => { const p = u*2*Math.PI, q = -v*2*Math.PI, k = r + t*Math.cos(q)*(1 + 0.12*Math.sin(5*p)); return V(k*0.92*Math.cos(p), t*Math.sin(q), k*Math.sin(p)); }), keff, 0.01, y, 0, CH); m.rotation.set(a, 0, b); }
    // knot at the throat with one loose end
    add(checked(6, 4, (u, v) => V(0.03*Math.sin(v*Math.PI)*Math.cos(-u*2*Math.PI), -0.03*Math.cos(v*Math.PI), 0.036*Math.sin(v*Math.PI)*Math.sin(-u*2*Math.PI))), keff, 0.118, 0.305, 0.028, CH);
    add(checked(2, 5, (u, v) => V(0.126 + (FRX - 0.098)*st(v*1.3) + 0.006*Math.sin(v*7), 0.3 - 0.165*v, 0.036 + 0.02*v + (u - 0.5)*(0.05 + 0.03*v))), keff, 0, 0, 0, CH);
    for(let i=0;i<5;i++){ const z = 0.056 + (i/4 - 0.5)*0.074; rod(CH, V(FRX + 0.027, 0.137, z), V(FRX + 0.029, 0.112, z*1.02), 0.0032, i%2 ? ivory : dark, 5); }
  }
  // =====================================================================
  // FPV QUADCOPTER: carbon X frame, battery strapped on top, tilted camera, three-blade propellers (x nose, y top)
  // =====================================================================
  const prop = M(0x4b4d46, sm({roughness:0.5})), carbon = M(0x232422, sm({roughness:0.6})), batt = paint(0x5a5c4c, sm());
  function quad(DG, a0){
    A(rbox(0.15, 0.006, 0.046, 0.002), carbon, 0, 0.004, 0, DG); A(rbox(0.14, 0.004, 0.04, 0.0015), carbon, 0, 0.034, 0, DG);
    for(const x of [-0.058, 0, 0.05]) for(const z of [-0.016, 0.016]) add(C(0.0032, 0.03, 6), metal, x, 0.019, z, DG);
    A(rbox(0.05, 0.022, 0.034, 0.003), gunD, -0.012, 0.019, 0, DG);                                                       // stack of boards
    A(rbox(0.115, 0.034, 0.042, 0.006), batt, -0.01, 0.054, 0, DG); for(const x of [-0.035, 0.018]) A(rbox(0.016, 0.037, 0.046, 0.003), blk, x, 0.054, 0, DG);
    A(tube([V(-0.066, 0.056, 0.006), V(-0.088, 0.05, 0.01), V(-0.082, 0.026, 0.006), V(-0.05, 0.02, 0)], 0.0035, 12, 5), M(0x7a2b20, sm()), 0, 0, 0, DG);
    const cm = new THREE.Group(); DG.add(cm); cm.position.set(0.074, 0.022, 0); cm.rotation.z = 0.5; A(rbox(0.022, 0.024, 0.026, 0.003), gunD, 0, 0, 0, cm); add(C(0.009, 0.014, 12), blk, 0.017, 0, 0, cm).rotation.z = Math.PI/2; add(C(0.0075, 0.002, 10), glassM, 0.0245, 0, 0, cm).rotation.z = Math.PI/2;
    for(const z of [-0.017, 0.017]) A(rbox(0.034, 0.03, 0.003, 0.001), carbon, 0.068, 0.02, z, DG);
    rod(DG, V(-0.07, 0.03, -0.012), V(-0.115, 0.066, -0.02), 0.003, blk, 6); add(lathe([[0,-0.008],[0.011,-0.006],[0.013,0.001],[0.009,0.008],[0,0.01]], 10), gunD, -0.119, 0.07, -0.0205, DG).rotation.z = 0.8;
    for(const sx of [-1,1]) for(const sz of [-1,1]){ const mp = V(sx*0.093, 0.004, sz*0.098);
      strap(DG, V(sx*0.02, 0.002, sz*0.012), mp, 0.018, 0.007, carbon, V(0, 1, 0), 0.02);
      add(C(0.0145, 0.02, 12), gunD, mp.x, 0.018, mp.z, DG); add(C(0.012, 0.004, 12), metal, mp.x, 0.029, mp.z, DG);
      for(let k=0;k<3;k++){ const a = a0 + (sx*sz)*0.5 + k*Math.PI*2/3, bl = extrude([[0.004,-0.005],[0.03,-0.0105],[0.055,-0.0085],[0.076,-0.003],[0.076,0.004],[0.05,0.008],[0.004,0.005]], 0.0022, prop, 0, DG, 0); bl.position.set(mp.x, 0.034, mp.z); bl.rotation.set(-Math.PI/2 + 0.12, 0, a); bl.rotation.order = 'YXZ'; bl.rotation.set(-Math.PI/2, a, 0); }
      add(C(0.0065, 0.012, 8), metal, mp.x, 0.036, mp.z, DG); }
  }

  // =====================================================================
  // DRONE PACK (true sizes, after BULK): canvas pack on a flat frame, delta-wing drone strapped to the back, quadcopter on the lid,
  // tracking aerial on a mast at the left, rifle at the right
  // =====================================================================
  { const pk = new THREE.Group(); CH.add(pk); pk.position.set(-0.246, 0.03, 0);
    A(rbox(0.12, 0.4, 0.29, 0.028), bagM, 0.008, 0, 0, pk); A(rbox(0.026, 0.36, 0.25, 0.01), coyD, 0.076, 0, 0, pk); A(rbox(0.135, 0.045, 0.3, 0.018), bagD, 0.006, 0.196, 0, pk);
    for(const s of [-1,1]){ for(const y of [-0.14, 0.13]) A(rbox(0.11, 0.022, 0.005, 0.0015), web, 0.008, y, 0.1455*s, pk);
      rod(pk, V(-0.06, -0.225, 0.118*s), V(-0.06, 0.25, 0.118*s), 0.008, mast, 10); }                                                  // frame tubes behind the drones
    for(const y of [-0.215, -0.005, 0.215]) rod(pk, V(-0.06, y, -0.118), V(-0.06, y, 0.118), 0.007, mast, 8);
    // small delta-wing attack drone strapped flat on the back, nose up: thick wing, slim body, wingtip fins, two-blade pusher propeller
    { const dw = new THREE.Group(); pk.add(dw); dw.position.set(-0.112, -0.005, 0); dw.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(-1, 0, 0), V(0, 0, 1)));   // x = nose, y = its upper side, z = span
      const w = extrude([[0.3,0.028],[0.02,0.2],[-0.2,0.345],[-0.29,0.345],[-0.225,0.05],[-0.225,-0.05],[-0.29,-0.345],[-0.2,-0.345],[0.02,-0.2],[0.3,-0.028]], 0.022, wht, 0, dw, 0.007); w.rotation.x = Math.PI/2; w.position.y = 0.002;
      A(lathe([[0,-0.27],[0.03,-0.265],[0.044,-0.2],[0.046,0.12],[0.04,0.25],[0.027,0.32],[0.012,0.352],[0,0.357]], 16), wht, 0, 0.014, 0, dw).rotation.z = -Math.PI/2;
      for(const s of [-1,1]){ const f = extrude([[-0.3,-0.045],[-0.2,-0.045],[-0.225,0.075],[-0.3,0.085]], 0.007, whtD, 0.345*s, dw, 0.002); A(rbox(0.018, 0.004, 0.24, 0.001), whtD, -0.236, 0.0155, 0.2*s, dw); A(rbox(0.09, 0.004, 0.03, 0.001), team, -0.17, 0.0195, 0.27*s, dw); }   // fins, elevon gap, team mark
      add(C(0.026, 0.05, 14), gunD, -0.285, 0.014, 0, dw).rotation.z = Math.PI/2; for(const s of [-1,1]) rod(dw, V(-0.27, 0.03, 0.02*s), V(-0.27, 0.055, 0.045*s), 0.008, gunD, 8);
      add(C(0.014, 0.03, 10), metal, -0.322, 0.014, 0, dw).rotation.z = Math.PI/2; for(const s of [-1,1]){ const p = extrude([[0,-0.008],[0.05,-0.013],[0.12,-0.009],[0.125,0.002],[0.05,0.009],[0,0.007]], 0.004, propW, 0, dw, 0.001); p.position.set(-0.325, 0.014, 0); p.rotation.set(0, Math.PI/2*s, 0.35, 'YXZ'); }
      add(new THREE.SphereGeometry(0.018, 12, 8), glassM, 0.29, 0.006, 0, dw); for(const x of [0.16, -0.12]){ A(rbox(0.026, 0.012, x > 0 ? 0.2 : 0.3, 0.003), web, x, 0.058, 0, dw).scale.set(1, 1, 0.34); for(const s of [-1,1]) strap(dw, V(x, 0.058, 0.03*s), V(x, 0.012, (x > 0 ? 0.13 : 0.2)*s), 0.026, 0.005, web, V(0, 1, 0.3*s), 0.01); }
      for(const x of [0.12, -0.14]) A(rbox(0.05, 0.04, 0.2, 0.006), coyD, x, -0.02, 0, dw); }
    // the ready drone on a cradle over the lid, nose to the rear, a slim team-colour strip on its battery
    { const dg = new THREE.Group(); pk.add(dg); dg.position.set(-0.03, 0.262, -0.015); dg.rotation.set(0, Math.PI, 0); dg.scale.setScalar(1.12); quad(dg, 0.9); A(rbox(0.09, 0.03, 0.07, 0.005), coyD, 0, -0.018, 0, dg); for(const x of [-0.05, 0.05]) A(rbox(0.012, 0.022, 0.15, 0.003), mast, x, -0.026, 0, dg); A(rbox(0.05, 0.003, 0.03, 0.001), team, -0.008, 0.0735, 0, dg); }
    // left: mast with a flat tracking aerial and a stub whip, relay box low on the side
    A(rbox(0.09, 0.15, 0.055, 0.008), pnl, 0.0, -0.075, -0.176, pk); for(let i=0;i<6;i++) A(rbox(0.07, 0.007, 0.006, 0.001), gunD, 0.0, -0.13 + i*0.02, -0.2045, pk); for(const x of [-0.025, 0.0, 0.025]) add(C(0.0075, 0.014, 8), metal, x, 0.006, -0.176, pk);
    rod(pk, V(0.03, 0.0, -0.17), V(0.022, 0.36, -0.176), 0.0085, mast, 10); add(C(0.012, 0.03, 10), blk, 0.026, 0.19, -0.173, pk); rod(pk, V(0.022, 0.34, -0.176), V(0.016, 0.5, -0.18), 0.0062, mast, 8);
    { const pa = new THREE.Group(); pk.add(pa); pa.position.set(0.012, 0.52, -0.181); pa.rotation.z = 0.32; A(rbox(0.022, 0.13, 0.13, 0.008), pnl, 0, 0, 0, pa); A(rbox(0.006, 0.105, 0.105, 0.003), pnlM, 0.013, 0, 0, pa); for(const y of [-0.036, 0, 0.036]) A(rbox(0.01, 0.006, 0.11, 0.002), gunD, -0.014, y, 0, pa); A(rbox(0.026, 0.032, 0.036, 0.004), blk, -0.016, -0.05, 0, pa); A(rbox(0.004, 0.01, 0.1, 0.001), team, 0.0165, 0.045, 0, pa); }
    A(tube([V(-0.025, 0.01, -0.176), V(-0.04, 0.06, -0.182), V(-0.012, 0.16, -0.186), V(0.008, 0.3, -0.19), V(-0.004, 0.47, -0.186)], 0.0036, 24, 5), blk, 0, 0, 0, pk);
    for(const y of [0.06, -0.12]){ A(rbox(0.08, 0.024, 0.006, 0.002), web, -0.02, y, 0.24, pk); for(const x of [-0.058, 0.022]) A(rbox(0.006, 0.024, 0.09, 0.002), web, x, y, 0.195, pk); }   // rifle straps
  }

  // TABLET GROUND STATION in both hands (the 'controller' joint: x away from him, y face normal, z his right)
  { const CT = J.controller, cb = paint(0x4d4b3a, sm()), cd = M(0x1f201e, sm({roughness:0.7})), gz = GRIP[2];
    A(rbox(0.158, 0.026, 0.232, 0.009), cb, 0.004, 0.0, 0, CT); A(rbox(0.142, 0.004, 0.214, 0.002), cd, 0.004, 0.0135, 0, CT); A(rbox(0.118, 0.002, 0.186, 0.0008), M(0x55707a, sm({roughness:0.2})), 0.004, 0.0162, 0, CT);                    // wide screen
    A(rbox(0.05, 0.001, 0.08, 0.0004), M(0x7b8d62, sm()), 0.018, 0.0178, -0.03, CT); A(rbox(0.003, 0.001, 0.05, 0.0004), M(0xc9c6a8, sm()), -0.02, 0.0178, 0.045, CT); A(rbox(0.03, 0.001, 0.003, 0.0004), M(0xc9c6a8, sm()), -0.02, 0.0178, 0.045, CT);
    for(const x of [-0.078, 0.086]) for(const s of [-1,1]) A(rbox(0.026, 0.034, 0.026, 0.006), rub, x*0.98, 0, 0.108*s, CT);                                                   // corner bumpers
    for(const s of [-1,1]){ A(rbox(0.128, 0.04, 0.056, 0.015), cb, -0.002, -0.004, s*gz, CT); const z = s*(gz - 0.002);
      add(C(0.021, 0.006, 18), blk, 0.022, 0.018, z, CT); rod(CT, V(0.022, 0.02, z), V(0.019, 0.042, z), 0.0036, metal, 8); add(C(0.0085, 0.007, 12), rub, 0.019, 0.045, z, CT);                       // thumb stick
      for(let i=0;i<3;i++) add(C(0.0046, 0.006, 8), i ? cd : pnlM, -0.026 - (i%2)*0.012, 0.0175, z + (i-1)*0.013, CT); rod(CT, V(0.052, 0.016, z), V(0.058, 0.032, z), 0.0024, metal, 6);
      A(rbox(0.018, 0.016, 0.032, 0.004), cd, 0.062, 0.0, s*gz, CT);
      A(lathe([[0,-0.054],[0.014,-0.053],[0.017,-0.046],[0.0155,-0.014],[0.016,0.026],[0.016,0.05],[0,0.051]], 14), rub, GRIP[0], GRIP[1], s*gz, CT); }
    A(rbox(0.09, 0.024, 0.13, 0.006), cd, 0.006, -0.024, 0, CT); for(let i=0;i<4;i++) A(rbox(0.07, 0.003, 0.008, 0.001), gunD, 0.006, -0.037, -0.04 + i*0.027, CT);                          // battery block below
    for(const s of [-1,1]){ add(C(0.0075, 0.016, 10), metal, 0.088, 0.0, 0.07*s, CT).rotation.z = Math.PI/2; rod(CT, V(0.094, 0.0, 0.07*s), V(0.13, 0.1, 0.082*s), 0.0055, blk, 8, 0.0042); }
    A(tube([V(-0.076, 0.0, -0.06), V(-0.11, -0.03, -0.05), V(-0.13, -0.06, -0.02), V(-0.128, -0.1, 0.0)], 0.0034, 14, 5), blk, 0, 0, 0, CT); }
  { const CT = J.controller;
  for(const s of [-1, 1]){
    const a0 = V(-0.058, 0.014, s*0.11), a1 = CT.worldToLocal(NK.localToWorld(V(0.075, 0.03, s*0.05))), a2 = CT.worldToLocal(NK.localToWorld(V(0.0, 0.06, s*0.082)));
    const a3 = CT.worldToLocal(NK.localToWorld(V(-0.07, 0.07, s*0.03)));
    A(tube([a0, a0.clone().lerp(a1, 0.5).add(V(0, 0.03, 0)), a1, a2, a3], 0.0035, 20, 5), od, 0, 0, 0, CT);
    A(rbox(0.012, 0.01, 0.014, 0.003), blk, a0.x, a0.y + 0.004, a0.z, CT);
  }
  A(tube([CT.worldToLocal(NK.localToWorld(V(-0.07, 0.07, -0.03))), CT.worldToLocal(NK.localToWorld(V(-0.078, 0.072, 0))), CT.worldToLocal(NK.localToWorld(V(-0.07, 0.07, 0.03)))], 0.0035, 8, 5), od, 0, 0, 0, CT);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
