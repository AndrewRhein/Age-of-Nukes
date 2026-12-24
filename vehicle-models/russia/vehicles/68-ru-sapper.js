// Russian combat engineer — the motor rifleman's uniform and helmet under a heavy olive OVR-type protective suit with a tall
// clear visor; AK-12 at high ready, folded mine detector, block charges and marker stakes on the back. Shared jointed body
// in a crouched stance. Axes: +X front, +Y up, +Z his right.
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
const FOREX = 0.325;                                         // left hand on the handguard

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
  // body attitude: wide, low, weight forward; gun angled up across the chest, eyes ahead
  J.hips.position.y = 0.868;
  J.hips.rotation.set(0, -4*D, -7*D);
  J.spine.rotation.set(0, 4*D, -5*D);
  J.chest.rotation.set(0, 6*D, -3*D);
  J.neck.rotation.set(0, -4*D, 5*D);
  J.head.rotation.set(0, -8*D, 6*D);
  J.l_clavicle.rotation.set(0, -12*D, 0);
  J.r_clavicle.rotation.set(0, 8*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.215, 0.095, -0.20), V(1, 0, -0.34), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.235, 0.095, 0.215), V(1, 0, 0.55), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 12*D, 0)); setWQ(J.r_foot, qEuler(0, -34*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver, the rest wrapped
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6, 4], middle:[76, 88], ring:[80, 88], pinky:[84, 86]}
                       : {index:[62, 66], middle:[64, 70], ring:[66, 70], pinky:[70, 72]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 48)*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // rifle frame: x along the bore, y up, z the rifle's right
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(FOREX, -0.016, 0), V(1, 0, 0), -68*D, -1, V(0.0, -0.066, 0.042));
  // high ready: butt low against the right chest, muzzle up and across to the left
  const B = J.chest.localToWorld(V(0.225, 0.0, 0.175));
  const qR = qEuler(8*D, 40*D, 27*D, 'YZX');
  const org = B.clone().sub(V(-0.29, -0.06, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.15, -0.8, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.0, -1, -0.9), LUA, LFA, 1);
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
  id:'ru-sapper', name:'Russian Combat Engineer', nation:'Russia',
  role:'Combat engineer: protective suit, mine detector, breaching charges, AK-12',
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
  const suit = paint(0x62684a, sm()), suitD = paint(0x545a3e, sm()), chg = paint(0x5a5f40, sm()), stn = paint(0xb4ae90, sm()), coilM = paint(0x353a2b, sm({roughness:0.65}));
  const cordM = paint(0x857b5a, sm()), white = paint(0xd2cfc2, sm()), dullR = paint(0x8a332b, sm()), dblGun = M(0x1c1d1e, sm({roughness:0.6, side:THREE.DoubleSide}));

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

  // ---------- OVR-type protective suit: heavy olive jacket plates, high collar, groin and tail flaps, limb guards ----------
  const P = (pts, y0, y1, mat, par, b) => { const m = plate(pts, y0, y1, mat, par, b); if(isCamo(mat)) cuv(m.geometry); return m; };
  const FA = [0.116, 0.176], FO = [0.166, 0.196], BA = [0.116, 0.176], BO = [0.156, 0.194];
  // curved armour shell on a limb or the hips: closed profile swept round the front (deg from +X, + towards the outside)
  const shellArc = (par, s, rows, t, a0, a1, mat, sx=1, sz=1) => { const o = rows.map(([r,y]) => new THREE.Vector2(r, y)), i = rows.slice().reverse().map(([r,y]) => new THREE.Vector2(r - t, y));
    const lo = s > 0 ? 90 - a1 : 90 + a0, m = mat.clone(); m.side = THREE.DoubleSide; m.userData = mat.userData;
    return A(new THREE.LatheGeometry(o.concat(i, [o[0].clone()]), 16, lo*D, (a1 - a0)*D).scale(sx, 1, sz), m, 0, 0, 0, par); };
  P(crescent(FA[0], FA[1], FO[0], FO[1], -56, 56, 14), -0.125, 0.15, suit, CH, 0.012);
  P(crescent(FA[0], FA[1], FO[0]-0.004, FO[1]-0.004, -42, 42, 12), 0.145, 0.222, suit, CH, 0.012);
  P(crescent(BA[0], BA[1], BO[0], BO[1], 124, 236, 14), -0.125, 0.17, suit, CH, 0.012);
  P(crescent(BA[0], BA[1], BO[0]-0.004, BO[1]-0.004, 138, 222, 12), 0.165, 0.225, suit, CH, 0.012);
  for(const y of [0.024, 0.146]) plate(crescent(FO[0]-0.004, FO[1]-0.002, FO[0]+0.0025, FO[1]+0.0025, -54, 54, 14), y, y+0.006, suitD, CH, 0.002);        // stitched channels
  plate(crescent(FO[0]-0.004, FO[1]-0.002, FO[0]+0.006, FO[1]+0.006, -9, 9, 6), -0.12, 0.2, suitD, CH, 0.003);                                      // storm flap over the zip
  // high blast collar in two overlapping layers, open a little at the throat
  { const cr = (r0, r1, g) => { const p = []; for(let i=0;i<=24;i++) p.push(ellPt(r1*0.9, r1, g + i*(360-2*g)/24)); for(let i=24;i>=0;i--) p.push(ellPt(r0*0.9, r0, g + i*(360-2*g)/24)); return p; };
    P(cr(0.086, 0.112, 20), 0.215, 0.318, suit, CH, 0.008); P(cr(0.088, 0.121, 34), 0.215, 0.268, suitD, CH, 0.008);
    const e = []; for(let i=0;i<=24;i++){ const [x, z] = ellPt(0.0995*0.9, 0.0995, 20 + i*320/24); e.push(V(x, 0.322, z)); } A(tube(e, 0.0075, 44, 6), web, 0, 0, 0, CH); }
  for(const s of [-1,1]){ // side closure
    const t0 = s > 0 ? 46 : -134, t1 = s > 0 ? 134 : -46;
    plate(crescent(0.112, 0.172, 0.138, 0.193, t0, t1, 14), -0.122, 0.07, suitD, CH, 0.006);
    for(const y of [-0.1, 0.028]) plate(crescent(0.136, 0.191, 0.142, 0.197, t0+3, t1-3, 14), y, y+0.026, web, CH, 0.002);
    for(const y of [-0.087, 0.041]) onEll(A(rbox(0.01, 0.034, 0.034, 0.003), blk, 0, 0, 0, CH), 0.142, 0.197, s*64, y, 0.003);
    plate(crescent(0.136, 0.191, 0.1435, 0.1985, s*66 - 4*(s<0) - (s<0 ? 48 : 0), s*66 + (s>0 ? 52 : 0), 10), -0.03, -0.008, team, CH, 0.002);   // one slim team-colour stripe
    // broad shoulder yoke and pack strap
    const st = A(new THREE.TorusGeometry(0.128, 0.015, 8, 22, Math.PI), suit, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.08, 1, 3.2);
    A(rbox(0.13, 0.016, 0.075, 0.007), suitD, -0.004, 0.285, 0.108*s, CH).rotation.x = 0.16*s;
    const pk2 = A(new THREE.TorusGeometry(0.143, 0.004, 6, 22, Math.PI), web, 0.0, 0.158, 0.095*s, CH); pk2.scale.set(1.08, 1, 4.2);
    A(rbox(0.016, 0.05, 0.036, 0.004), web, 0.155, 0.165, 0.095*s, CH).rotation.z = -0.2; A(rbox(0.012, 0.024, 0.04, 0.004), blk, 0.166, 0.148, 0.095*s, CH).rotation.z = -0.15;
  }
  // front row: one open rifle magazine pouch, two demolition charge pouches, probe case, clippers; chest pocket and firing device
  const on = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), FO[0], FO[1], th, y, out);
  on(rbox(0.044, 0.12, 0.067, 0.008), coy, -40, -0.06, 0.018); for(const k of [0.0085, 0.03]){ on(rbox(0.021, 0.07, 0.056, 0.004), poly, -40, 0.022, k); on(rbox(0.0225, 0.009, 0.06, 0.003), gunD, -40, 0.056, k); } on(rbox(0.005, 0.1, 0.01, 0.002), blk, -40, -0.01, 0.0435);
  for(const th of [-19, 19]){ on(rbox(0.052, 0.1, 0.082, 0.01), coy, th, -0.068, 0.02); on(rbox(0.058, 0.036, 0.087, 0.007), coyD, th, -0.018, 0.022); on(rbox(0.006, 0.05, 0.02, 0.002), web, th, -0.045, 0.0495); on(rbox(0.01, 0.016, 0.026, 0.002), blk, th, -0.056, 0.051); }
  on(rbox(0.034, 0.125, 0.045, 0.008), coy, 41, -0.058, 0.014); on(rbox(0.012, 0.05, 0.012, 0.003), metal, 39, 0.024, 0.014); on(rbox(0.012, 0.05, 0.012, 0.003), metal, 43.5, 0.024, 0.014);          // wire clippers
  on(rbox(0.022, 0.066, 0.075, 0.007), suitD, 24, 0.09, 0.01); on(rbox(0.026, 0.02, 0.079, 0.005), suit, 24, 0.12, 0.011);
  on(rbox(0.024, 0.052, 0.05, 0.006), gunD, -23, 0.092, 0.011); on(rbox(0.006, 0.012, 0.03, 0.002), metal, -23, 0.102, 0.024); on(C(0.006, 0.02, 10), blk, -23, 0.126, 0.011);                         // firing device
  // groin apron and short tail flap hanging from the belt, three overlapping rows
  for(const [y0, y1, r0, r1, m, a] of [[0.004, -0.085, 0.196, 0.207, suit, 58], [-0.07, -0.15, 0.202, 0.214, suitD, 50], [-0.137, -0.205, 0.207, 0.218, suit, 40]]) shellArc(H, 1, [[r0, y0],[(r0+r1)/2 + 0.004, (y0+y1)/2],[r1, y1]], 0.014, -a, a, m, 0.72, 1);
  { const t = shellArc(H, 1, [[0.196, 0.004],[0.206, -0.05],[0.212, -0.115]], 0.014, -56, 56, suit, 0.72, 1); t.rotation.y = Math.PI; }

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
  // ---------- 6B47-style helmet: round cloth-covered shell dropping over the ears and nape, no side rails ----------
  const hc = V(0.004, 0.107, 0), ha = 0.136, hb = 0.129, hcz = 0.119;
  const thMax = ph => 1.66 - 0.17*Math.cos(ph) + 0.03*Math.pow(Math.sin(ph), 2);
  const flare = th => { const t = Math.min(1, Math.max(0, (th - 1.0)/0.62)); return t*t*(3-2*t); };
  const hpt = (ph, th, k=1) => { const e = 1 + 0.065*flare(th)*Math.pow(Math.sin(ph), 2) + 0.03*flare(th)*Math.max(0, -Math.cos(ph));
    return V(hc.x + ha*k*e*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*e*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x33352a), roughness:0.8, side:THREE.DoubleSide});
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
  onH(rbox(0.006, 0.045, 0.06, 0.003), coyD, Math.PI, 0.62, 1.015); onH(rbox(0.006, 0.034, 0.045, 0.003), coyD, 0, 0.32, 1.015);
  // chinstrap and cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.074*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.014, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.014, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.014, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), blk, 0.075, -0.03, 0, HD);

  // ---------- tall ballistic visor hung from the temples: brow bar, curved clear plate down past the chin, framed edge ----------
  { const vp = (ph, t, k=0) => { const y = 0.075 - 0.255*t, r = 1 + 0.05*Math.sin(t*Math.PI) - 0.10*Math.max(0, t - 0.6); return V(hc.x + (0.171 + k)*r*Math.cos(ph), hc.y + y, hc.z + (0.156 + k)*r*Math.sin(ph)); };
    const VP = 72*D, nP = 26, nT = 10, pos = [], idx = []; for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const p = vp(-VP + 2*VP*j/nP, i/nT); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g);
    const v = add(g, M(0x8fa9a2, {roughness:0.08, transparent:true, opacity:0.34, side:THREE.DoubleSide, flatShading:false, depthWrite:false}), 0, 0, 0, HD); v.castShadow = false; v.receiveShadow = false;
    const f = [], n = 12; for(let i=0;i<n;i++) f.push(vp(-VP + 2*VP*i/n, 0)); for(let i=0;i<n;i++) f.push(vp(VP, i/n)); for(let i=0;i<n;i++) f.push(vp(VP - 2*VP*i/n, 1)); for(let i=0;i<n;i++) f.push(vp(-VP, 1 - i/n));
    add(tube(f, 0.0068, 120, 6, true), blk, 0, 0, 0, HD);
    const br = []; for(let i=0;i<=20;i++) br.push(vp(-VP + 2*VP*i/20, 0.035, 0.003)); for(let i=0;i<20;i++) strap(HD, br[i], br[i+1], 0.034, 0.009, gunD, br[i].clone().add(br[i+1]).multiplyScalar(0.5).sub(hc).setY(0), 0.004);   // brow bar
    for(const a of [-50, -25, 0, 25, 50]){ const q = vp(a*D, 0.035, 0.009); add(new THREE.SphereGeometry(0.0048, 8, 6), metal, q.x, q.y, q.z, HD); }
    for(const s of [-1,1]){ const pv = hpt(s*96*D, 1.18, 1.05), e = vp(s*VP, 0.05); const d1 = add(C(0.021, 0.018, 16), blk, pv.x, pv.y, pv.z, HD); d1.rotation.x = Math.PI/2; const d2 = add(C(0.012, 0.024, 12), metal, pv.x, pv.y, pv.z + 0.001*s, HD); d2.rotation.x = Math.PI/2;
      strap(HD, pv, e, 0.026, 0.008, gunD, V(0, 0, s), 0.012); } }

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

  // ---------- limb guards of the suit: layered shoulder caps, forearm, thigh and shin shells with straps ----------
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', UA = J[p+'upperarm'], FAr = J[p+'forearm'], TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'];
    A(ell(0.069, 0.066, 0.066, 18, 12), suit, 0, -0.026, 0.008*s, UA); A(lathe([[0.05,-0.028],[0.0715,-0.03],[0.0755,-0.07],[0.074,-0.084],[0.05,-0.084]], 20), suit, 0, 0, 0.004*s, UA);
    A(lathe([[0.052,-0.075],[0.072,-0.075],[0.075,-0.115],[0.073,-0.128],[0.052,-0.128]], 20), suitD, 0, 0, 0.004*s, UA); A(lathe([[0.05,-0.118],[0.067,-0.118],[0.0685,-0.172],[0.066,-0.182],[0.05,-0.182]], 20), suit, 0, 0, 0.003*s, UA);
    A(lathe([[0.04,-0.045],[0.053,-0.043],[0.0545,-0.09],[0.0505,-0.165],[0.046,-0.21],[0.036,-0.21]], 18).scale(1, 1, 0.96), suit, 0, 0, 0, FAr);
    for(const y of [-0.075, -0.17]){ { const r = y < -0.1 ? 0.0515 : 0.0555; A(new THREE.CylinderGeometry(r + 0.0005, r - 0.0005, 0.016, 18).scale(1, 1, 0.96), suitD, 0, y, 0, FAr); } onLimb(A(rbox(0.007, 0.024, 0.022, 0.002), blk, 0, 0, 0, FAr), s, -20, y, y < -0.1 ? 0.053 : 0.057); }
    shellArc(TH, s, [[0.1055,-0.085],[0.109,-0.15],[0.104,-0.24],[0.092,-0.345]], 0.016, -48, 104, suit); shellArc(TH, s, [[0.1115,-0.15],[0.1095,-0.235],[0.1075,-0.25]], 0.01, -30, 60, suitD);
    for(const y of [-0.13, -0.3]) { { const r = y < -0.2 ? 0.0985 : 0.1095; A(new THREE.CylinderGeometry(r + 0.0012, r - 0.0012, 0.02, 20), suitD, 0, y, 0, TH); } onLimb(A(rbox(0.008, 0.028, 0.026, 0.003), blk, 0, 0, 0, TH), s, -4, y, y < -0.2 ? 0.1 : 0.1115); }
    shellArc(SH, s, [[0.0745,-0.085],[0.0755,-0.13],[0.0735,-0.21],[0.0725,-0.31]], 0.014, -78, 92, suit); shellArc(SH, s, [[0.0775,-0.1],[0.079,-0.15],[0.077,-0.2]], 0.01, -34, 34, suitD);
    for(const y of [-0.225]){ A(new THREE.CylinderGeometry(0.0745, 0.0745, 0.02, 18), suitD, 0, y, 0, SH); onLimb(A(rbox(0.007, 0.026, 0.024, 0.003), blk, 0, 0, 0, SH), s, 5, y, 0.076); }
    shellArc(FT, 1, [[0.062,0.03],[0.075,0.0],[0.088,-0.035]], 0.012, -60, 60, suitD, 1.18, 0.86).position.x = -0.002;                                    // spat over the instep
  }

  // =====================================================================
  // AK-12, 5.45x39 mm, 0.94 m with the stock out (parented to the right hand through the 'rifle' joint)
  // frame: x along the bore, y up, z rifle right; origin above the pistol grip, muzzle at x = 0.688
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
  add(C(0.0118, 0.012, 12), gunD, 0.622, 0, 0, R).rotation.z = HZ; add(C(0.0128, 0.052, 14), gunD, 0.654, 0, 0, R).rotation.z = HZ;
  add(cyl(0.0105, 0.0128, 0.008, 14), gunD, 0.684, 0, 0, R).rotation.z = -HZ;
  for(const s of [-1,1]) for(const x of [0.642, 0.66]) A(rbox(0.01, 0.007, 0.003, 0.001), metal, x, 0.002, 0.0118*s, R);
  add(C(0.0035, 0.002, 8), blk, 0.6885, 0, 0, R).rotation.z = HZ;
  A(rbox(0.02, 0.014, 0.022, 0.003), gunD, -0.008, 0.052, 0, R); add(new THREE.TorusGeometry(0.0062, 0.0022, 6, 12), gunD, -0.008, 0.064, 0, R).rotation.y = HZ;    // rear peep sight
  // square-hooded red-dot sight on the cover rail
  A(rbox(0.082, 0.014, 0.03, 0.003), gunD, 0.1, 0.053, 0, R); A(rbox(0.05, 0.016, 0.036, 0.004), gun, 0.085, 0.066, 0, R);
  for(const z of [-0.0195, 0.0195]) A(rbox(0.044, 0.044, 0.004, 0.0015), gun, 0.114, 0.083, z, R);
  A(rbox(0.048, 0.005, 0.043, 0.002), gun, 0.112, 0.105, 0, R);
  A(rbox(0.003, 0.037, 0.035, 0.001), M(0x4c6f78, sm({roughness:0.12})), 0.126, 0.083, 0, R);
  add(C(0.0065, 0.01, 10), blk, 0.075, 0.068, 0.0215, R).rotation.x = HZ; A(rbox(0.024, 0.012, 0.01, 0.002), blk, 0.095, 0.053, -0.019, R);
  // sling loop on the left of the receiver front
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.225, -0.016, -0.03, R); A(rbox(0.014, 0.012, 0.01, 0.002), gunD, 0.225, -0.004, -0.024, R);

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
  // ENGINEER LOAD on the back (added after BULK, true sizes): pack, two block charges, folded mine detector, marker stakes
  // =====================================================================
  { const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.272, 0.02, 0);
    A(rbox(0.105, 0.32, 0.27, 0.026), vest, 0, 0, 0, PK); A(rbox(0.115, 0.055, 0.28, 0.022), vest, -0.002, 0.155, 0, PK); A(rbox(0.02, 0.29, 0.24, 0.008), coyD, 0.055, 0, 0, PK);
    for(const s of [-1,1]) for(const y of [-0.09, 0.09]) A(rbox(0.09, 0.02, 0.005, 0.0015), web, 0, y, 0.1355*s, PK);
    // two olive block charges side by side in webbing, fuze wells and carrying handles up
    for(const z of [-0.064, 0.064]){ const g = new THREE.Group(); PK.add(g); g.position.set(-0.083, -0.03, z); A(rbox(0.07, 0.2, 0.112, 0.007), chg, 0, 0, 0, g);
      for(const y of [-0.086, 0.086]) A(rbox(0.074, 0.006, 0.116, 0.002), od, 0, y, 0, g); add(C(0.013, 0.02, 12), metal, -0.012, 0.106, -0.028, g); add(C(0.013, 0.006, 12), blk, -0.012, 0.117, -0.028, g);
      A(tube([V(0, 0.1, 0.0), V(0, 0.124, 0.006), V(0, 0.126, 0.026), V(0, 0.1, 0.034)], 0.0035, 12, 6), metal, 0, 0, 0, g);
      A(rbox(0.003, 0.05, 0.07, 0.001), stn, -0.035, 0.028, 0, g); for(let i=0;i<3;i++) A(rbox(0.003, 0.0045, 0.054 - i*0.012, 0.0008), blk, -0.0365, 0.042 - i*0.013, 0, g); }
    for(const y of [-0.09, 0.035]){ A(rbox(0.006, 0.026, 0.262, 0.002), web, -0.121, y, 0, PK); for(const s of [-1,1]) A(rbox(0.09, 0.026, 0.006, 0.002), web, -0.078, y, 0.13*s, PK); A(rbox(0.011, 0.034, 0.036, 0.003), blk, -0.125, y, 0.004, PK); }
    // mine detector: open search coil over the right shoulder, shaft folded down across the pack, control box and arm cuff
    const MD = new THREE.Group(); PK.add(MD); MD.position.set(-0.143, 0.02, 0.0); MD.rotation.x = 0.44;
    rod(MD, V(0, -0.34, 0), V(0, 0.27, 0), 0.0115, gunD, 12); rod(MD, V(0, -0.36, 0.0), V(0, -0.12, 0.0), 0.0145, coilM, 12); for(const y of [-0.115, 0.06]) rod(MD, V(0, y - 0.014, 0), V(0, y + 0.014, 0), 0.0175, blk, 12);
    { const co = new THREE.Group(); MD.add(co); co.position.set(0.004, 0.345, 0); co.scale.set(1, 1.18, 1);
      add(new THREE.TorusGeometry(0.108, 0.0135, 10, 40), coilM, 0, 0, 0, co).rotation.y = Math.PI/2; add(new THREE.TorusGeometry(0.062, 0.0085, 8, 30), coilM, 0, 0, 0, co).rotation.y = Math.PI/2;
      A(rbox(0.014, 0.212, 0.03, 0.005), coilM, 0, 0, 0, co); A(rbox(0.012, 0.024, 0.205, 0.004), coilM, 0, 0, 0, co); A(rbox(0.03, 0.05, 0.034, 0.005), blk, -0.008, -0.058, 0, co); }
    A(tube([V(-0.014, 0.28, 0.01), V(-0.018, 0.2, 0.014), V(-0.013, 0.12, -0.013), V(-0.017, 0.03, 0.014), V(-0.015, -0.05, -0.006), V(-0.02, -0.16, 0.012)], 0.0035, 30, 5), blk, 0, 0, 0, MD);        // cable wound down the shaft
    A(rbox(0.05, 0.11, 0.062, 0.008), coilM, -0.018, -0.2, 0, MD); A(rbox(0.006, 0.04, 0.044, 0.002), gunD, -0.043, -0.182, 0, MD); for(const z of [-0.014, 0.014]) add(C(0.0075, 0.012, 10), blk, -0.046, -0.226, z, MD).rotation.z = Math.PI/2;
    { const cf = add(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 16, 1, true, 0.6, 5.0), dblGun, -0.03, -0.325, 0, MD); cf.rotation.y = Math.PI; } rod(MD, V(0, -0.27, 0), V(-0.05, -0.265, 0), 0.0125, rub, 12);   // arm cuff, grip
    // lane-marker stakes with rolled dull red and white pennants on the left
    const ST = new THREE.Group(); PK.add(ST); ST.position.set(-0.01, 0.06, -0.158); ST.rotation.x = -0.05;
    for(let i=0;i<6;i++){ const x = -0.022 + (i%3)*0.022, z = i > 2 ? 0.016 : 0, h = 0.24 + (i*7%4)*0.012; rod(ST, V(x, -0.26, z), V(x, h, z), 0.0042, metal, 6); rod(ST, V(x, h - 0.075, z), V(x, h - 0.006, z), 0.0098, i%2 ? white : dullR, 8); }
    A(rbox(0.08, 0.17, 0.05, 0.01), coyD, 0, -0.18, 0.004, ST); for(const y of [-0.12, 0.05]) A(rbox(0.076, 0.02, 0.046, 0.004), web, 0, y, 0.008, ST); }
  // on the belt: grapnel with its coiled cord (left), folding probe case and pliers (right), first-aid pouch behind
  A(lathe([[0.198,0.022],[0.216,0.026],[0.216,0.066],[0.198,0.07]], 28).scale(0.76, 1, 1.02), coyD, 0, 0, 0, H); A(rbox(0.018, 0.044, 0.056, 0.005), blk, 0.166, 0.046, 0, H);
  const onB = (th, y, out) => { const g = new THREE.Group(); H.add(g); return onEll(g, 0.164, 0.222, th, y, out); };
  { const g = onB(-84, -0.03, 0.04); for(let i=0;i<4;i++){ const t = A(new THREE.TorusGeometry(0.056 - (i%2)*0.007, 0.0075, 6, 22), cordM, -0.012 + i*0.0075, 0, 0, g); t.rotation.y = Math.PI/2; t.scale.y = 1.25; } A(rbox(0.05, 0.035, 0.02, 0.003), web, 0, 0.066, 0, g);
    rod(g, V(0.022, 0.04, 0), V(0.022, -0.11, 0), 0.0085, gunD, 10); for(let i=0;i<4;i++){ const a = i*Math.PI/2 + 0.4, c = Math.cos(a), sn = Math.sin(a); A(tube([V(0.022, -0.105, 0), V(0.022 + 0.018*c, -0.118, 0.018*sn), V(0.022 + 0.04*c, -0.1, 0.04*sn), V(0.022 + 0.046*c, -0.07, 0.046*sn)], 0.0055, 10, 6), gunD, 0, 0, 0, g); } }
  { const g = onB(104, -0.02, 0.026); A(rbox(0.045, 0.14, 0.075, 0.01), coy, 0, -0.01, 0, g); A(rbox(0.05, 0.034, 0.08, 0.006), coyD, 0, 0.05, 0, g); A(rbox(0.006, 0.05, 0.018, 0.002), web, 0.0235, 0.02, 0, g); for(const z of [-0.018, 0.018]) rod(g, V(0.004, 0.05, z), V(0.004, 0.085, z), 0.0065, z > 0 ? metal : rub, 8); }
  { const g = onB(-134, -0.01, 0.03); A(rbox(0.055, 0.1, 0.1, 0.012), coy, 0, 0, 0, g); A(rbox(0.059, 0.028, 0.104, 0.006), coyD, 0, 0.044, 0, g); A(rbox(0.004, 0.016, 0.03, 0.002), mats.red, 0.0285, 0.0, 0, g); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
