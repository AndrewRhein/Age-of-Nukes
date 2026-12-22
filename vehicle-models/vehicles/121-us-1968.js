// US machine gunner, Vietnam 1968 — jungle fatigues with rolled sleeves, M1 helmet with cover and band, flak vest,
// crossed 7.62 mm belts, M60 fired from the hip on a sling in a wide bladed stance.
// Built on the jointed base figure (THREE.Group bones, origin on each joint). Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.285;                                          // left-hand hold on the forearm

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
  // body attitude: wide bladed stance, left side leading, knees bent, head on the target
  J.hips.position.y = 0.890;
  J.hips.rotation.set(0, -24*D, 0);
  J.spine.rotation.set(0, -8*D, -5*D);
  J.chest.rotation.set(0, -8*D, -4*D);
  J.neck.rotation.set(0, 16*D, 4*D);
  J.head.rotation.set(0, 20*D, 3*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.29, 0.095, -0.175), V(1, 0, -0.30), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.255, 0.095, 0.225), V(1, 0, 0.75), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -42*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[10,8], middle:[76,88], ring:[80,88], pinky:[84,86]} : {index:[34,52], middle:[36,56], ring:[38,56], pinky:[40,54]};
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
  const LHinR = handInRifle(V(VFGX, -0.026, 0), V(1, 0, 0), -112*D, -1, V(0.0, -0.062, 0.052));   // left hand cupped under the forearm
  // gun at the right hip, muzzle almost level and a little to his left
  const qR = qEuler(0, 7*D, 2*D, 'YZX');
  const RW = new THREE.Matrix4().compose(V(0.15, 1.055, 0.295), qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-1.0, -0.1, 0.75), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.25, -0.9, -0.9), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'us-1968', name:'US M60 Gunner (1968)', nation:'United States',
  role:'Vietnam-era machine gunner with an M60 (jointed, ready to animate)',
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
  const uni = marpat(3, '#4a5434', [['#465031', 40, 9], ['#4f5938', 34, 8], ['#424b2e', 16, 6]], '#4a5434');          // plain cotton, slightly mottled
  // helmet cover: my own leaf-blob pattern in greens and browns
  function leaves(seed){ let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.fillStyle = '#7d7f52'; g.fillRect(0,0,n,n);
    for(const [c, k, z] of [['#5f7040', 26, 26], ['#3e4b2a', 22, 20], ['#6a5535', 14, 18], ['#98925f', 14, 13], ['#2f3521', 12, 10]]){ g.fillStyle = c;
      for(let i=0;i<k;i++){ const x = r()*n, y = r()*n, a = r()*Math.PI, e = z*(0.6 + r()*0.6);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.save(); g.translate(x+ox, y+oy); g.rotate(a); g.beginPath(); g.moveTo(-e, 0);
          g.quadraticCurveTo(-e*0.3, -e*0.75, e, 0); g.quadraticCurveTo(-e*0.1, e*0.6, -e, 0); g.fill(); g.restore(); } } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = ['#5f7040']; return m; }
  const cover = leaves(4);
  const uniD = paint(0x3c4529, sm()), vest = paint(0x6d6c49, sm()), vestD = paint(0x57573a, sm()), web = paint(0x5c5f3e, sm()), webD = paint(0x474a2f, sm());
  const skin = paint(0x7a4d34, sm({roughness:0.74})), skinD = paint(0x5c3826, sm()), brow = M(0x1d1613, sm()), nail = M(0xa9806a, sm()), iris = M(0x2a1a12, sm());
  const bootM = paint(0x343331, sm()), bootD = paint(0x272625, sm()), sole = M(0x201e1c, sm()), lace = M(0x4b4a38, sm());
  const leather = paint(0x2f2a26, sm()), towel = paint(0x7f8a5c, sm()), blk = M(0x2a2b2b, sm({roughness:0.6}));
  const gun = M(0x3a3d3f, sm({roughness:0.45})), gunD = M(0x252729, sm({roughness:0.6})), poly = M(0x2c2d2c, sm({roughness:0.7})), metal = M(0x74777a, sm({roughness:0.4}));
  const caseM = M(0xc79a3f, sm({roughness:0.35})), ball = M(0xb0673a, sm({roughness:0.4})), linkM = M(0x3a3a38, sm({roughness:0.5}));
  const rubber = M(0x23241f, sm()), linen = M(0xddd6c2, sm()), team = mats.team;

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
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.156,0.03],[0.150,0.08],[0.13,0.13],[0,0.135]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.114],[0.157,-0.112],[0.1645,-0.10],[0.1635,-0.06],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }

  // open collar shows an olive undershirt
  A(ell(0.03, 0.05, 0.045, 12, 8), uniD, 0.062, 0.245, 0, CH);
  // ---------- flak vest: sleeveless shell open down the front, closed low collar ----------
  A(lathe([[0.150,-0.15],[0.170,-0.152],[0.176,-0.14],[0.180,-0.08],[0.184,-0.01],[0.187,0.07],[0.183,0.14],[0.175,0.19],[0.154,0.236],[0.122,0.268],[0.09,0.286],[0.082,0.286],[0.10,0.262]].map(p => p), 30)
    .copy(new THREE.LatheGeometry([[0.150,-0.15],[0.170,-0.152],[0.176,-0.14],[0.180,-0.08],[0.184,-0.01],[0.187,0.07],[0.183,0.14],[0.175,0.19],[0.154,0.236],[0.122,0.268],[0.09,0.286],[0.082,0.286],[0.10,0.262]].map(p => new THREE.Vector2(p[0], p[1])), 34, 96.5*D, 347*D)).scale(0.7, 1, 1), vest, 0, 0, 0, CH);
  A(new THREE.LatheGeometry([[0.082,0.27],[0.094,0.272],[0.096,0.30],[0.09,0.306],[0.082,0.30]].map(p => new THREE.Vector2(p[0], p[1])), 26, 108*D, 324*D).scale(0.78, 1, 1), vestD, 0, 0, 0, CH); // collar
  A(lathe([[0.170,-0.157],[0.180,-0.155],[0.182,-0.138],[0.172,-0.136]], 30).scale(0.7, 1, 1), vestD, 0, 0, 0, CH);        // hem binding

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.022, 0.02, 0.028, 14, 10), skin, 0.076, -0.006, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.030, 0.022, 0.029, 16, 10), skin, 0.054, 0.052, 0.036*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  A(new THREE.SphereGeometry(1, 18, 10, -Math.PI/2, Math.PI, 0.28*Math.PI, 0.38*Math.PI).scale(0.101, 0.114, 0.082), brow, 0.005, 0.09, 0, HD);  // close-cropped hair
  A(ell(0.010, 0.006, 0.022, 12, 6), skinD, 0.0955, 0.0225, 0, HD); A(ell(0.010, 0.007, 0.020, 12, 6), skinD, 0.0935, 0.0125, 0, HD);              // lips
  for(const s of [-1,1]) A(ell(0.007, 0.007, 0.008, 8, 6), skin, 0.104, 0.042, 0.012*s, HD);                                                             // nostrils
  for(const s of [-1,1]){                                                          // eyes, lids, nostrils
    A(ell(0.007, 0.0075, 0.0125, 12, 8), M(0xe9e4da, sm()), 0.0965, 0.0795, 0.031*s, HD);
    A(ell(0.003, 0.0055, 0.0055, 10, 8), iris, 0.1025, 0.0795, 0.031*s, HD);
    A(ell(0.008, 0.004, 0.0145, 10, 6), skinD, 0.0965, 0.087, 0.031*s, HD);
    A(ell(0.007, 0.003, 0.013, 10, 6), skinD, 0.0955, 0.0715, 0.031*s, HD);
  }
  // ---------- M1 helmet: steel pot, leaf cover, rubber band ----------
  const hc = V(0.004, 0.108, 0), ha = 0.147, hb = 0.134, hcz = 0.131;
  const thMax = ph => 1.66 - 0.10*Math.cos(ph) - 0.02*Math.pow(Math.sin(ph), 2);
  const flare = th => 1 + 0.055*Math.pow(Math.max(0, (th-1.25)/0.45), 2);                       // the pot's rolled-out brim
  const hpt = (ph, th, k=1) => { const f = k*flare(th); return V(hc.x + ha*f*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*f*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth){ const nP = 40, nT = 16, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, p = hpt(ph, Math.max(i/nT*(thMax(ph)-dth), 0.0001), k); pos.push(p.x-hc.x, p.y-hc.y, p.z-hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  add(shell(0.985, 0), new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a34), roughness:0.8, side:THREE.DoubleSide}), hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData; add(cuv(shell(1.0, 0.0), 3.2), cvM, hc.x, hc.y, hc.z, HD);
  { const P = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; P.push(hpt(ph, thMax(ph), 0.997)); } add(tube(P, 0.0045, 72, 6, true), webD, 0, 0, 0, HD); }
  const ribbon = (p0, p1, th0, th1, k, mat) => { const n = 36, pos = [], idx = [];
    for(let j=0;j<=n;j++){ const ph = p0 + (p1-p0)*j/n; [[th0,0.995],[th0,k],[th1,k],[th1,0.995]].forEach(([t, q]) => { const p = hpt(ph, t, q); pos.push(p.x, p.y, p.z); }); }
    for(let j=0;j<n;j++) for(let i=0;i<3;i++){ const a = j*4+i, b = a+1, c = a+4, d = c+1; idx.push(a, c, b, b, c, d); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
    const m2 = mat.clone(); m2.side = THREE.DoubleSide; m2.userData = mat.userData; return add(g, mat === team ? mat : m2, 0, 0, 0, HD); };
  ribbon(0, Math.PI*2, 1.18, 1.36, 1.018, rubber);                                                // elastic band
  const tb = (a, b) => { const P = []; for(let j=0;j<=16;j++){ const ph = (a+(b-a)*j/16)*D; P.push(hpt(ph, 1.27, 1.022)); }
    for(let j=0;j<16;j++) strap(HD, P[j], P[j+1], 0.019, 0.008, team, P[j].clone().add(P[j+1]).multiplyScalar(0.5).sub(V(hc.x, P[j].y, hc.z)), 0.004); };
  tb(38, 142); tb(-142, -38);                                                                       // team colour on both sides of the band
  // things tucked under the band: insect-repellent bottle, a folded paper packet, rifle-oil bottle
  const tuck = (ph, geo, mat, dy=0.012, k=1.035) => { const p = hpt(ph*D, 1.25, k), m = A(geo, mat, p.x, p.y + dy, p.z, HD); m.rotation.y = -ph*D; m.rotation.order = 'YXZ'; m.rotation.z = 0.32; return m; };
  tuck(24, C(0.0095, 0.05, 12), linen); tuck(24, C(0.006, 0.012, 10), mats.red, 0.041, 0.975);
  tuck(-22, rbox(0.012, 0.055, 0.042, 0.003), linen); tuck(-22, rbox(0.013, 0.014, 0.043, 0.002), mats.red, 0.024, 1.02);
  tuck(168, rbox(0.014, 0.05, 0.026, 0.005), poly);
  for(const ph of [70, 110, -70, -110]){ const p = hpt(ph*D, 0.75, 1.0); add(C(0.0045, 0.004, 8), webD, p.x, p.y, p.z, HD).quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }  // foliage slits
  // chinstrap left unbuckled
  for(const s of [-1,1]){ const a = hpt(s*82*D, thMax(s*82*D)-0.03, 0.97), b = V(0.028, 0.035, 0.0745*s), c = V(0.034, -0.045, 0.073*s);
    strap(HD, a, b, 0.012, 0.003, webD, V(0,0,s), 0.004); strap(HD, b, c, 0.012, 0.003, webD, V(0,0,s), 0.004); A(rbox(0.018, 0.014, 0.006, 0.002), metal, c.x, c.y, c.z, HD); A(rbox(0.016, 0.012, 0.007, 0.002), metal, b.x, b.y+0.012, b.z+0.001*s, HD); }
  // sweat towel round the neck
  A(tube([V(0.088, -0.045, 0.066), V(0.045, 0.008, 0.084), V(-0.025, 0.040, 0.078), V(-0.074, 0.048, 0.03), V(-0.074, 0.048, -0.03), V(-0.025, 0.040, -0.078), V(0.045, 0.008, -0.084), V(0.088, -0.045, -0.066)], 0.019, 34, 8), towel, 0, 0, 0, NK);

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
    A(capsule(LFA, 0.040, 0.0275, 16, [[0.043,-0.06],[0.037,-0.14],[0.029,-0.21]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    A(lathe([[0.043,-0.048],[0.0505,-0.046],[0.053,-0.036],[0.053,-0.012],[0.05,0.0],[0.044,0.004]], 18), uni, 0, 0, 0, FAr);          // rolled sleeve
    A(lathe([[0.0525,-0.034],[0.0545,-0.032],[0.0545,-0.027],[0.0525,-0.025]], 18), uniD, 0, 0, 0, FAr);
    A(lathe([[0.0505,-0.012],[0.0535,-0.011],[0.0535,-0.006],[0.0505,-0.004]], 18), uniD, 0, 0, 0, FAr);
    if(s < 0){ A(lathe([[0.028,-0.236],[0.0325,-0.235],[0.0325,-0.219],[0.028,-0.218]], 16), leather, 0, 0, 0, FAr);                       // wristwatch
      const w = onLimb(A(C(0.0145, 0.007, 14), metal, 0, 0, 0, FAr), s, 0, -0.227, 0.034); w.rotation.z = Math.PI/2; const f = onLimb(A(C(0.0115, 0.002, 14), linen, 0, 0, 0, FAr), s, 0, -0.227, 0.0385); f.rotation.z = Math.PI/2; }
    // bare hand
    A(new THREE.CylinderGeometry(0.031, 0.031, 0.05, 14).scale(1, 1, 0.8), skin, 0, 0.012, 0, HA);
    A(rbox(0.08, 0.092, 0.029, 0.012), skin, 0, -0.052, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);
    A(ell(0.036, 0.012, 0.009, 10, 6), skin, 0, -0.088, 0.012*s, HA);
    for(const f of Object.keys(FING)){
      const [fx, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.95, r*0.8, 0.004, 8, 6), skinD, 0, -0.002, r*0.75*s, J[p+f+'2']);           // knuckle crease
      A(rbox(r*1.1, 0.011, 0.003, 0.001), nail, 0, -l2*0.92, r*0.82*s, J[p+f+'2']);
      A(rbox(0.003, 0.03, 0.003, 0.001), skinD, fx, -0.062, 0.0145*s, HA);                   // tendon
    }
    A(capsule(0.04, 0.012, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.003, 0.014, 0.012, 0.001), nail, 0.0095, -0.026, 0, J[p+'thumb2']);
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
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused over the boot
    // canvas jungle-boot shaft with leather back stay
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.05,-0.31],[0.052,-0.245],[0.053,-0.232],[0.0004,-0.231]], 18).scale(1.16, 1, 1), web, 0, 0, 0, SH);
    A(lathe([[0.054,-0.25],[0.0565,-0.245],[0.0565,-0.232],[0.054,-0.228]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH); // padded collar
    A(rbox(0.01, 0.15, 0.032, 0.004), webD, 0.057, -0.315, 0, SH); A(rbox(0.008, 0.16, 0.022, 0.003), bootM, -0.058, -0.32, 0, SH);                  // tongue / lace panel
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
  // M60 (parented to the right hand through the 'rifle' joint); y = 0 is the bore line, 1.10 m overall
  // =====================================================================
  const R = J.rifle, rx = m => { m.rotation.z = Math.PI/2; return m; }, rz = m => { m.rotation.x = Math.PI/2; return m; };
  A(rbox(0.265, 0.062, 0.05, 0.004), gun, 0.09, -0.012, 0, R);                                     // receiver
  A(rbox(0.13, 0.02, 0.034, 0.003), gunD, 0.04, -0.05, 0, R);                                      // trigger housing
  extrude([[0.018,-0.052],[0.06,-0.052],[0.054,-0.085],[0.034,-0.166],[-0.008,-0.166],[0.002,-0.12],[0.012,-0.08]], 0.032, poly, 0, R, 0.006);
  for(let i=0;i<4;i++) for(const s of [-1,1]) A(rbox(0.026, 0.003, 0.002, 0.0008), gunD, 0.028 - i*0.004, -0.098 - i*0.014, 0.0175*s, R);
  A(rbox(0.066, 0.005, 0.014, 0.002), gun, 0.087, -0.094, 0, R); A(rbox(0.005, 0.042, 0.014, 0.002), gun, 0.118, -0.074, 0, R); A(rbox(0.005, 0.028, 0.007, 0.001), gunD, 0.082, -0.07, 0, R).rotation.z = 0.25;
  rz(add(C(0.006, 0.044, 8), gunD, 0.0, -0.045, 0, R)); A(rbox(0.016, 0.005, 0.004, 0.001), gunD, 0.006, -0.042, -0.0225, R);  // safety
  // feed tray + top cover with ribs, hinge and latch
  A(rbox(0.13, 0.012, 0.088, 0.002), gunD, 0.125, 0.022, -0.012, R);
  extrude([[0.02,0.018],[0.2,0.018],[0.2,0.044],[0.17,0.052],[0.07,0.052],[0.03,0.036]], 0.05, gun, 0, R, 0.005);
  for(let i=0;i<4;i++) A(rbox(0.005, 0.005, 0.044, 0.0015), gunD, 0.085 + i*0.026, 0.056, 0, R);
  for(const s of [-1,1]) A(rbox(0.13, 0.005, 0.003, 0.001), gunD, 0.12, 0.037, 0.0305*s, R);
  rz(add(C(0.006, 0.062, 8), gunD, 0.203, 0.03, 0, R)); A(rbox(0.018, 0.012, 0.018, 0.002), gunD, 0.024, 0.032, 0.026, R);
  A(rbox(0.05, 0.022, 0.004, 0.001), gunD, 0.12, 0.002, 0.0265, R);                                                             // ejection port
  A(rbox(0.17, 0.008, 0.006, 0.001), gunD, 0.1, -0.018, 0.0275, R); rz(add(C(0.006, 0.034, 8), metal, 0.155, -0.018, 0.043, R)); // cocking handle and slot
  for(const s of [-1,1]) for(const x of [-0.02, 0.06, 0.19]) rz(add(C(0.0035, 0.003, 8), metal, x, -0.03, 0.026*s, R));
  // straight-line rubber stock with the hinged shoulder rest
  extrude([[-0.03,0.022],[-0.03,-0.04],[-0.09,-0.045],[-0.2,-0.085],[-0.272,-0.1],[-0.272,0.026],[-0.1,0.03]], 0.04, poly, 0, R, 0.008);
  A(rbox(0.014, 0.136, 0.046, 0.005), rubber, -0.277, -0.037, 0, R); A(rbox(0.05, 0.007, 0.036, 0.002), gunD, -0.262, 0.034, 0, R);
  for(const s of [-1,1]) for(let i=0;i<3;i++) A(rbox(0.1, 0.004, 0.003, 0.001), gunD, -0.18, 0.006 - i*0.018, 0.0265*s, R);
  A(rbox(0.03, 0.068, 0.054, 0.004), gun, -0.03, -0.008, 0, R);
  // fore-end with cooling slots, trunnion
  A(rbox(0.03, 0.066, 0.056, 0.004), gunD, 0.225, -0.012, 0, R);
  extrude([[0.236,0.004],[0.45,0.004],[0.45,-0.044],[0.43,-0.054],[0.26,-0.058],[0.236,-0.05]], 0.046, poly, 0, R, 0.008);
  for(const s of [-1,1]) for(let i=0;i<5;i++) A(rbox(0.024, 0.008, 0.003, 0.001), gunD, 0.265 + i*0.038, -0.008, 0.0305*s, R);
  for(const s of [-1,1]) A(rbox(0.2, 0.005, 0.003, 0.001), gunD, 0.345, -0.034, 0.0305*s, R);
  // barrel, rear sight, carrying handle, gas cylinder, front sight, flash hider
  rx(add(C(0.0125, 0.2, 14), gun, 0.33, 0.012, 0, R)); rx(add(C(0.0125, 0.32, 14), gun, 0.58, 0.0, 0, R)); rx(add(C(0.0165, 0.03, 14), gunD, 0.452, 0.0, 0, R));
  A(rbox(0.03, 0.03, 0.03, 0.003), gun, 0.236, 0.034, 0, R); A(rbox(0.004, 0.045, 0.022, 0.001), gunD, 0.23, 0.066, 0, R); A(rbox(0.006, 0.01, 0.026, 0.001), gunD, 0.229, 0.066, 0, R);
  A(rbox(0.03, 0.02, 0.03, 0.003), gun, 0.285, 0.024, 0, R); rod(R, V(0.285, 0.03, 0.0), V(0.285, 0.082, 0.026), 0.005, gunD, 8); rod(R, V(0.27, 0.084, 0.027), V(0.385, 0.084, 0.027), 0.0105, poly, 12);
  rx(add(C(0.0155, 0.17, 14), gun, 0.545, -0.033, 0, R)); rx(add(C(0.0175, 0.014, 14), gunD, 0.625, -0.033, 0, R)); rx(add(C(0.0175, 0.014, 14), gunD, 0.47, -0.033, 0, R));
  A(rbox(0.022, 0.034, 0.02, 0.002), gun, 0.6, -0.016, 0, R); A(rbox(0.022, 0.034, 0.02, 0.002), gun, 0.49, -0.016, 0, R);
  rx(add(C(0.02, 0.026, 14), gunD, 0.662, 0, 0, R)); A(rbox(0.03, 0.026, 0.05, 0.004), gun, 0.664, -0.02, 0, R);        // bipod yoke
  for(const s of [-1,1]){                                                                                                 // bipod legs folded back along the barrel
    rod(R, V(0.66, -0.024, 0.022*s), V(0.50, -0.05, 0.030*s), 0.0065, gun, 8); rod(R, V(0.52, -0.047, 0.029*s), V(0.40, -0.064, 0.033*s), 0.0048, metal, 8);
    A(rbox(0.03, 0.007, 0.024, 0.002), gunD, 0.392, -0.066, 0.034*s, R); rz(add(C(0.006, 0.012, 8), metal, 0.662, -0.022, 0.028*s, R)); A(rbox(0.012, 0.012, 0.015, 0.002), gunD, 0.52, -0.047, 0.029*s, R); }
  A(rbox(0.03, 0.018, 0.02, 0.002), gun, 0.728, 0.014, 0, R); A(rbox(0.022, 0.032, 0.005, 0.001), gunD, 0.728, 0.034, 0, R).rotation.z = -0.1;
  rx(add(C(0.0135, 0.075, 12), gun, 0.782, 0, 0, R)); rx(add(C(0.0155, 0.01, 12), gunD, 0.747, 0, 0, R)); for(const s of [-1,1]) A(rbox(0.05, 0.005, 0.003, 0.001), blk, 0.787, 0.0, 0.0128*s, R);
  rx(add(C(0.0095, 0.002, 10), blk, 0.82, 0, 0, R));
  // sling loops
  A(new THREE.TorusGeometry(0.011, 0.0025, 5, 12), metal, 0.452, -0.012, -0.027, R); A(new THREE.TorusGeometry(0.011, 0.0025, 5, 12), metal, -0.23, -0.05, -0.028, R);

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
  // KIT laid on the finished body: everything below is ray-cast onto the clothed torso
  // =====================================================================
  root.updateMatrixWorld(true);
  const boneOf = o => { while(o && !(o.name && J[o.name] === o)) o = o.parent; return o; };
  const torsoList = () => { root.updateMatrixWorld(true); const L = [];
    root.traverse(o => { if(o.isMesh && [J.hips, J.spine, J.chest, J.l_clavicle, J.r_clavicle].includes(boneOf(o))) L.push(o); }); return L; };
  const ray = new THREE.Raycaster();
  function hit(bone, list, c, d, out=0){                          // surface point seen from outside, in bone space
    const o = bone.localToWorld(c.clone().addScaledVector(d, 0.7)), e = bone.localToWorld(c.clone());
    ray.set(o, e.clone().sub(o).normalize()); ray.far = 0.7;
    const h = ray.intersectObjects(list, false)[0];
    const p = h ? bone.worldToLocal(h.point.clone()) : c.clone();
    return p.addScaledVector(d, out); }
  const dirT = th => V(Math.cos(th*D), 0, Math.sin(th*D));
  // frame on the torso: +X outward, +Y up, +Z along the body
  function spot(bone, list, th, y, out=0){
    const c = V(0, y, 0), p = hit(bone, list, c, dirT(th)), a = hit(bone, list, c, dirT(th-6)), b = hit(bone, list, c, dirT(th+6));
    const t = b.sub(a), n = V(t.z, 0, -t.x).normalize(); if(n.dot(dirT(th)) < 0) n.negate();
    const g = new THREE.Group(); g.position.copy(p).addScaledVector(n, out); g.rotation.y = Math.atan2(-n.z, n.x); bone.add(g); return g; }
  // curved panel that follows the body between two angles and heights
  function wrapPanel(bone, list, t0, t1, y0, y1, thick, mat, nT=14){
    const pos = [], idx = [], nY = 3, W = nT+1, th = i => t0 + (t1-t0)*i/nT;
    const ringMax = i => { let r = 0; for(let j=0;j<=nY;j++){ const y = y0 + (y1-y0)*j/nY, p = hit(bone, list, V(0,y,0), dirT(th(i))); r = Math.max(r, Math.hypot(p.x, p.z)); } return r; };
    const R0 = []; for(let i=0;i<=nT;i++) R0.push(ringMax(i));
    const lv = [[y0, -0.006], [y0, thick*0.7], [y0+Math.min(0.003,(y1-y0)*0.2), thick], [y1-Math.min(0.003,(y1-y0)*0.2), thick], [y1, thick*0.7], [y1, -0.006]];
    lv.forEach(([y, o]) => { for(let i=0;i<=nT;i++){ const d = dirT(th(i)); pos.push(d.x*(R0[i]+o), y, d.z*(R0[i]+o)); } });
    for(let j=0;j<lv.length-1;j++) for(let i=0;i<nT;i++){ const a = j*W+i, b = a+1, c = a+W, d = c+1; idx.push(a, c, b, b, c, d); }
    const e = lv.length; for(const i of [0, nT]) for(let j=1;j<e-1;j++){ const a = i, b = j*W+i, c = (j+1)*W+i; i ? idx.push(a, c, b) : idx.push(a, b, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const g2 = g.toNonIndexed(); g2.computeVertexNormals(); return A(g2, mat, 0, 0, 0, bone); }
  // points along a loop round the torso. c = centre, U = "up" axis of the loop plane, a0..a1 in degrees (0 = front, 90 = U)
  function loop(bone, list, c, U, a0, a1, n, out, U2){ const P = [], N = [];
    for(let i=0;i<=n;i++){ const a = (a0 + (a1-a0)*i/n)*D, d = V(Math.cos(a), 0, 0).addScaledVector(U2 && Math.sin(a) < 0 ? U2 : U, Math.sin(a)).normalize(); P.push(hit(bone, list, c, d, out)); N.push(d); }
    for(let k=0;k<2;k++) for(let i=1;i<n;i++){ const m = P[i-1].clone().add(P[i+1]).multiplyScalar(0.5); if(m.clone().sub(c).length() > P[i].clone().sub(c).length()) P[i].copy(m); }   // bridge hollows
    return {P, N}; }
  function lay(bone, L, w, t, mat){ for(let i=0;i<L.P.length-1;i++) strap(bone, L.P[i], L.P[i+1], w, t, mat, L.N[i].clone().add(L.N[i+1]), w*0.12); }

  const T0 = torsoList();
  // ---------- linked 7.62 mm belts: rounds laid side by side, merged per few links ----------
  function mergeG(list){ const P = [], N = []; list.forEach(g => { const h = g.index ? g.toNonIndexed() : g; P.push(...h.attributes.position.array); N.push(...h.attributes.normal.array); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; }
  const caseG = () => lathe([[0,-0.0355],[0.006,-0.0355],[0.006,-0.032],[0.0052,-0.031],[0.0058,-0.029],[0.0056,0.004],[0.0039,0.0085],[0.0039,0.0155],[0,0.0157]], 8);
  const ballG = () => lathe([[0,0.015],[0.0038,0.015],[0.0036,0.023],[0.0022,0.031],[0,0.0355]], 8);
  const linkG = () => mergeG([rbox(0.0148, 0.013, 0.0132, 0.002).translate(0.004, -0.004, 0), rbox(0.0125, 0.006, 0.0126, 0.002).translate(-0.003, -0.018, 0)]);
  function belt(parent, P, N, side, per=5){                          // P points, N outward normals; bullets point to `side`
    const S = [0]; for(let i=1;i<P.length;i++) S.push(S[i-1] + P[i].distanceTo(P[i-1]));
    const pitch = 0.0138, n = Math.floor(S[S.length-1]/pitch); let cs = [], bl = [], lk = [];
    const flush = () => { if(cs.length){ add(mergeG(cs), caseM, 0, 0, 0, parent); add(mergeG(bl), ball, 0, 0, 0, parent); add(mergeG(lk), linkM, 0, 0, 0, parent); } cs = []; bl = []; lk = []; };
    let k = 0;
    for(let i=0;i<=n;i++){ const s = Math.min(i*pitch, S[S.length-1]-1e-5); while(k < S.length-2 && S[k+1] < s) k++;
      const f = (s-S[k])/(S[k+1]-S[k]), p = P[k].clone().lerp(P[k+1], f), t = P[k+1].clone().sub(P[k]).normalize(), nn = N[k].clone().lerp(N[k+1], f);
      nn.sub(t.clone().multiplyScalar(nn.dot(t))).normalize(); const y = new THREE.Vector3().crossVectors(nn, t).multiplyScalar(side), z = new THREE.Vector3().crossVectors(t, y);
      const m = new THREE.Matrix4().makeBasis(t, y, z).setPosition(p);
      cs.push(caseG().applyMatrix4(m)); bl.push(ballG().applyMatrix4(m)); lk.push(linkG().applyMatrix4(m)); if(cs.length === per) flush(); }
    flush(); }
  // vest details: zip strip, patch pockets, side lacing, shoulder seams, back panel seams
  { const n = 9, P = [], N = []; for(let i=0;i<=n;i++){ const y = -0.145 + 0.36*i/n; P.push(hit(CH, T0, V(0, y, 0), V(1,0,0), 0.002)); N.push(V(1,0,0)); } lay(CH, {P, N}, 0.03, 0.006, vestD);
    lay(CH, {P:P.map(p => p.clone().add(V(0.004, 0, 0))), N}, 0.007, 0.004, metal); }
  for(const s of [-1,1]){ const g = spot(CH, T0, s*40, -0.075, 0.009); A(rbox(0.022, 0.095, 0.115, 0.006), vest, 0, 0, 0, g); A(rbox(0.026, 0.032, 0.121, 0.005), vestD, 0.002, 0.036, 0, g); for(const z of [-0.035, 0.035]) add(C(0.0055, 0.004, 8), metal, 0.0155, 0.028, z, g).rotation.z = Math.PI/2;
    for(let i=0;i<5;i++){ const q = spot(CH, T0, s*90, -0.12 + i*0.032, 0.002); for(const k of [-1,1]) A(rbox(0.004, 0.005, 0.04, 0.001), webD, 0, 0, 0, q).rotation.x = k*0.6; } }
  // pistol belt with buckle
  const BY = 0.02;
  wrapPanel(H, T0, -180, 180, BY-0.026, BY+0.026, 0.007, web, 40);
  { const g = spot(H, T0, 0, BY, 0.009); A(rbox(0.006, 0.05, 0.06, 0.003), metal, 0, 0, 0, g); A(rbox(0.006, 0.054, 0.01, 0.002), blk, 0.001, 0, 0.036, g); A(rbox(0.006, 0.054, 0.01, 0.002), blk, 0.001, 0, -0.036, g); }
  // two ammo pouches, pistol holster, canteens, field dressing, butt pack with rolled poncho
  for(const a of [-38, 30]){ const g = spot(H, T0, a, BY-0.035, 0.034); A(rbox(0.055, 0.125, 0.085, 0.009), web, 0, 0, 0, g); A(rbox(0.061, 0.04, 0.09, 0.007), webD, 0.001, 0.046, 0, g); A(rbox(0.004, 0.05, 0.02, 0.0015), webD, 0.03, 0.005, 0, g); A(rbox(0.006, 0.012, 0.024, 0.002), metal, 0.031, 0.0, 0, g); }
  { const g = spot(H, T0, -80, BY-0.05, 0.022); A(rbox(0.036, 0.1, 0.075, 0.009), leather, 0, 0.015, 0, g); A(rbox(0.032, 0.12, 0.042, 0.009), leather, 0, -0.085, -0.004, g); A(rbox(0.04, 0.05, 0.08, 0.01), blk, 0.002, 0.045, 0, g); add(C(0.005, 0.004, 8), mats.brass, 0.0225, 0.028, 0, g).rotation.z = Math.PI/2; }
  for(const a of [-124, 126]){ const g = spot(H, T0, a, BY-0.045, 0.036); A(ell(0.036, 0.085, 0.058, 16, 12), web, 0, -0.015, 0, g); add(C(0.0155, 0.026, 12), blk, 0, 0.074, 0, g); A(rbox(0.066, 0.05, 0.05, 0.008), webD, 0.0, 0.035, 0, g); for(const z of [-0.016, 0.016]) add(C(0.0045, 0.004, 8), metal, 0.034, 0.03, z, g).rotation.z = Math.PI/2; A(rbox(0.03, 0.02, 0.05, 0.004), webD, -0.018, 0.058, 0, g); }
  { const g = spot(H, T0, 180, BY-0.02, 0.055); A(rbox(0.1, 0.15, 0.2, 0.016), web, 0, 0, 0, g); A(rbox(0.108, 0.04, 0.206, 0.012), webD, 0.001, 0.062, 0, g);
    for(const z of [-0.055, 0.055]){ A(rbox(0.006, 0.12, 0.016, 0.002), webD, 0.052, 0.0, z, g); A(rbox(0.008, 0.016, 0.022, 0.002), metal, 0.054, 0.02, z, g); }
    const r = A(C(0.042, 0.25, 14), uniD, 0.006, -0.112, 0, g); r.rotation.x = Math.PI/2; for(const z of [-0.126, 0.126]) A(new THREE.TorusGeometry(0.026, 0.003, 5, 14), webD, 0.006, -0.112, z, g);
    for(const z of [-0.07, 0.07]) A(new THREE.TorusGeometry(0.043, 0.004, 5, 16).scale(1,1,2.4), webD, 0.006, -0.112, z, g); }
  // field dressing and smoke grenade on the vest
  { const g = spot(CH, T0, -52, 0.10, 0.013); A(rbox(0.024, 0.06, 0.085, 0.006), web, 0, 0, 0, g); A(rbox(0.028, 0.02, 0.09, 0.004), webD, 0.001, 0.022, 0, g); }
  { const g = spot(CH, T0, 47, 0.085, 0.024); A(C(0.022, 0.092, 14), uniD, 0, 0, 0, g); A(C(0.0226, 0.014, 14), mats.lamp || linen, 0, 0.022, 0, g); add(C(0.012, 0.018, 10), metal, 0, 0.054, 0, g); A(rbox(0.006, 0.075, 0.014, 0.002), metal, 0.024, 0.02, 0, g); A(rbox(0.012, 0.012, 0.014, 0.002), metal, 0.015, 0.058, 0, g); add(new THREE.TorusGeometry(0.01, 0.0018, 5, 12), metal, 0.0, 0.056, 0.02, g); }

  // two bandoliers crossed on chest and back, one over each shoulder
  for(const s of [1, -1]){ const T = T0.concat(torsoList().filter(o => o.material === caseM)), sa = 40*D, sb = 63*D;
    const L = loop(CH, T, V(0, 0.075, 0), V(0, Math.cos(sa), Math.sin(sa)*s), 0, 360, 72, 0.0075, V(0, Math.cos(sb), Math.sin(sb)*s)); belt(CH, L.P, L.N, s, 5); }

  // ---------- gun sling: over the left shoulder, across the back ----------
  const T1 = T0.concat(torsoList().filter(o => o.material === caseM)), ga = 34*D, gb = 60*D;
  const SL = loop(CH, T1, V(0, 0.10, 0), V(0, Math.cos(ga), -Math.sin(ga)), 42, 256, 30, 0.004, V(0, Math.cos(gb), -Math.sin(gb))); lay(CH, SL, 0.036, 0.005, webD);
  root.updateMatrixWorld(true);
  strap(R, V(0.452, -0.02, -0.03), toL(R, CH.localToWorld(SL.P[0].clone())), 0.034, 0.005, webD, V(0,0.3,-1), 0.012);
  strap(R, V(-0.23, -0.055, -0.03), toL(R, CH.localToWorld(SL.P[30].clone())), 0.034, 0.005, webD, V(0,0,-1), 0.012);

  // ---------- feed belt: up into the tray from a loop hanging on the gun's left ----------
  { const c = new THREE.CatmullRomCurve3([V(0.125, 0.034, 0.0), V(0.125, 0.034, -0.045), V(0.125, 0.018, -0.082), V(0.127, -0.05, -0.105), V(0.13, -0.14, -0.108), V(0.134, -0.22, -0.10), V(0.14, -0.29, -0.095)]);
    const P = c.getPoints(40), N = P.map((p, i) => { const t = c.getTangent(i/40); return V(0, -t.z, t.y).normalize().multiplyScalar(-1); }); belt(R, P, N, -1, 4); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
