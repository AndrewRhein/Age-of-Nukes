// UK Gurkha GPMG gunner — L7A2 slung at the right hip, link belts crossed over the chest, kukri across the small of
// the back, wide-brimmed bush hat, sleeves rolled, spare barrel on the back. Same jointed base body as the other
// soldiers (THREE.Group bones, origin on each real joint). Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.315;                                          // where the left hand cups the folded bipod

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
  // body attitude: walking advance, trunk turned to bring the left hand to the gun, leaning back a touch against its weight
  J.hips.rotation.set(0, -16*D, 1*D);
  J.spine.rotation.set(0, -8*D, 1*D);
  J.chest.rotation.set(0, -10*D, -3*D);
  J.neck.rotation.set(0, 16*D, -2*D);
  J.head.rotation.set(0, 26*D, 1*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, -4*D, 0);
  // legs: a stride, left foot leading (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.24, 0.095, -0.12), V(1, 0, -0.10), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.21, 0.095, 0.14), V(1, 0, 0.40), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, -26*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [52, 66], middle: s > 0 ? [76, 88] : [54, 68], ring: s > 0 ? [80, 88] : [56, 68], pinky: s > 0 ? [84, 86] : [58, 66]};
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
  const LHinR = handInRifle(V(VFGX, -0.070, 0), V(0.86, 0.06, -0.5), -104*D, -1, V(0.0, -0.078, 0.036));   // palm up under the folded bipod
  // desired gun: slung at the right hip, butt clear of the ribs under the forearm, muzzle forward and a little inboard
  const qR = qEuler(3*D, 17*D, -1*D, 'YZX');
  const org = V(0.155, 1.075, 0.262);
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.9, -0.25, 0.75), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -0.7, -1.2), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'uk-gpmg', name:'UK Gurkha GPMG Gunner', nation:'United Kingdom',
  role:'Light-order machine gunner: slung L7A2 GPMG, crossed 7.62 mm belts, kukri',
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
  // multi-terrain camouflage in the British spirit: soft streaky brush marks, drawn here from scratch
  function brush(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, len, w]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const x0 = r()*n, y0 = r()*n, L = len*(0.6+r()*0.8), W = w*(0.6+r()*0.8), sl = (r()-0.5)*0.7, ph = r()*6;
        for(let i=0;i<=24;i++){ const t = i/24, x = x0 + (t-0.5)*L, y = y0 + (t-0.5)*L*sl + Math.sin(t*5+ph)*W*0.5, h = W*Math.pow(Math.sin(Math.PI*Math.min(1, t*0.94+0.03)), 0.6)*(0.7+0.5*r());
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(x+ox, y+oy, L/24*1.1+1, h/2, 0, 0, 7); g.fill(); } } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const mtp = [['#5d6637', 15, 92, 26], ['#7d8450', 11, 70, 15], ['#4c3a26', 13, 62, 12], ['#b3a378', 9, 46, 8], ['#33391f', 10, 50, 8]];
  const uni = brush(5, '#84784f', mtp, '#6d6a44'), cover = brush(11, '#82774f', mtp, '#6d6a44');
  const coy = paint(0x5c5c3c, sm()), coyD = paint(0x45462e, sm()), web = paint(0x6e6a48, sm());
  const tanM = paint(0x8a8059, sm()), od = paint(0x3f432b, sm()), tee = paint(0x6a6040, sm());
  const skin = paint(0x9a6440, sm({roughness:0.75})), skinD = paint(0x7b4b2f, sm()), brow = M(0x17120f, sm());
  const glove = skin, gloveD = skinD, nail = M(0xb98566, sm());
  const bootM = paint(0x4a3526, sm()), bootD = paint(0x38281d, sm()), sole = M(0x1d1916, sm()), lace = M(0x2a211a, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2b2d2f, sm({roughness:0.42})), gunD = M(0x1a1b1c, sm({roughness:0.55}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x63676a, sm({roughness:0.35, metalness:0.3})), leather = paint(0x2a1a12, sm({roughness:0.5}));
  const brassM = M(0xb8893a, sm({roughness:0.35, metalness:0.35})), tipM = M(0x9a5a35, sm({roughness:0.4, metalness:0.3})), wood = paint(0x4b2d1a, sm()), eyeW = M(0xe8e0d2, sm()), eyeB = M(0x1c120c, sm({roughness:0.2}));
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
  // open shirt collar over a T-shirt, chest pockets, button line
  A(lathe([[0.05,0.262],[0.071,0.265],[0.069,0.288],[0.058,0.29]], 20).scale(0.98, 1, 1.05), tee, 0.002, 0, 0, CH);
  A(lathe([[0.070,0.252],[0.082,0.258],[0.084,0.292],[0.078,0.298],[0.070,0.29]], 20).scale(0.92, 1, 1.05), uni, -0.012, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.007, 0.052, 0.05, 0.003), uni, 0.074, 0.25, 0.046*s, CH); c.rotation.set(0.35*s, -0.55*s, -0.62); }
  for(const s of [-1,1]){ onEll(A(rbox(0.012, 0.1, 0.095, 0.005), uni, 0, 0, 0, CH), 0.113, 0.172, 32*s, 0.09, 0.003); onEll(A(rbox(0.012, 0.03, 0.1, 0.005), uni, 0, 0, 0, CH), 0.113, 0.172, 32*s, 0.137, 0.007);
    onEll(add(C(0.006, 0.004, 8), blk, 0, 0, 0, CH), 0.113, 0.172, 32*s, 0.13, 0.014).rotation.z = Math.PI/2; }
  for(const [y, x] of [[-0.05,0.104],[0.02,0.112],[0.09,0.115],[0.16,0.113]]) add(C(0.006, 0.006, 8), blk, x, y, 0, CH).rotation.z = Math.PI/2;

  // =====================================================================
  // NECK and HEAD: broad cheekbones, dark eyes, cropped black hair, wide-brimmed bush hat
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.096, 0.110, 0.080, 24, 16), skin, 0.006, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.070, 0.069, 20, 14), skin, 0.024, 0.038, 0, HD);                  // jaw
  A(ell(0.036, 0.030, 0.042, 18, 12), skin, 0.057, 0.004, 0, HD);                   // chin
  A(ell(0.026, 0.014, 0.064, 14, 8), skin, 0.080, 0.103, 0, HD);                   // brow ridge
  for(const s of [-1,1]){
    A(ell(0.040, 0.034, 0.037, 18, 12), skin, 0.046, 0.055, 0.034*s, HD);           // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.082*s, HD); A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.089*s, HD);
    A(ell(0.0085, 0.0085, 0.0165, 12, 8), eyeW, 0.0915, 0.082, 0.032*s, HD);          // eyes, lids, brows
    A(ell(0.004, 0.0068, 0.0068, 10, 8), eyeB, 0.0985, 0.082, 0.031*s, HD);
    const l = A(ell(0.0105, 0.005, 0.0195, 12, 6), skin, 0.0915, 0.0895, 0.032*s, HD); l.rotation.x = -0.12*s;
    A(ell(0.0095, 0.004, 0.018, 12, 6), skinD, 0.090, 0.0745, 0.032*s, HD);
    A(rbox(0.008, 0.007, 0.034, 0.003), brow, 0.1005, 0.104, 0.032*s, HD).rotation.set(-0.12*s, 0.35*s, 0);
    A(ell(0.02, 0.035, 0.006, 8, 8), brow, 0.004, 0.105, 0.076*s, HD);             // sideburns
  }
  A(ell(0.017, 0.026, 0.0115, 10, 8), skin, 0.098, 0.066, 0, HD).rotation.z = -0.3; A(ell(0.0115, 0.009, 0.0155, 12, 8), skin, 0.106, 0.050, 0, HD);  // nose
  A(ell(0.007, 0.005, 0.021, 12, 6), skinD, 0.094, 0.0235, 0, HD); A(ell(0.008, 0.005, 0.018, 12, 6), skinD, 0.092, 0.0155, 0, HD); A(rbox(0.004, 0.002, 0.036, 0.0008), brow, 0.0985, 0.0195, 0, HD); // lips
  A(new THREE.SphereGeometry(1, 18, 10, -Math.PI/2, Math.PI, 0.25*Math.PI, 0.46*Math.PI).scale(0.099, 0.113, 0.083), brow, 0.004, 0.088, 0, HD);   // hair at the back
  // hat: soft crown, wavy stitched brim turned up a little on his left, band with foliage loops
  const hat = new THREE.Group(); HD.add(hat); hat.position.set(-0.004, 0.137, 0); hat.rotation.set(-0.05, 0, -0.06);
  A(lathe([[0.112,-0.012],[0.116,0.0],[0.113,0.045],[0.106,0.075],[0.088,0.094],[0.05,0.101],[0,0.102]], 28).scale(1.0, 1, 0.87), cover, -0.002, 0, 0, hat);
  { const nP = 48, rows = [0, 0.3, 0.65, 1], pos = [], idx = [];
    const bp = (t, a) => { const R1 = 0.108 + 0.082*t, up = Math.pow(Math.max(0, -Math.sin(a)), 3); return [R1*Math.cos(a)*1.0, -0.004 - 0.024*t*t + 0.006*t*Math.sin(3*a+0.6) + 0.062*t*t*up - 0.008*t*Math.cos(a), (R1 - 0.018*t*up)*Math.sin(a)*0.92]; };
    for(const side of [0, 1]) for(const t of rows) for(let j=0;j<=nP;j++){ const p = bp(t, j/nP*Math.PI*2); pos.push(p[0], p[1] - side*0.006, p[2]); }
    const w = nP+1, q = (a, b, c, d) => idx.push(a, b, c, b, d, c);
    for(let i=0;i<3;i++) for(let j=0;j<nP;j++){ const a = i*w+j; q(a, a+1, a+w, a+w+1); const b = (4+i)*w+j; q(b, b+w, b+1, b+w+1); }
    for(let j=0;j<nP;j++){ const a = 3*w+j, b = 7*w+j; q(a, a+1, b, b+1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bm = cover.clone(); bm.side = THREE.DoubleSide; bm.userData = cover.userData; add(cuv(g), bm, 0, 0, 0, hat);
    for(const t of [0.45, 0.97]){ const e = []; for(let j=0;j<40;j++){ const p = bp(t, j/40*Math.PI*2); e.push(V(p[0], p[1], p[2])); } add(tube(e, t > 0.9 ? 0.0045 : 0.0016, 80, 5, true), t > 0.9 ? cover : coyD, 0, t > 0.9 ? -0.003 : 0.0005, 0, hat); } }
  A(lathe([[0.1155,0.004],[0.1195,0.005],[0.1185,0.032],[0.1145,0.033]], 28).scale(1, 1, 0.87), team, -0.002, 0, 0, hat);     // team-colour hat band
  for(let i=0;i<10;i++){ const a = (i+0.5)/10*Math.PI*2; const l = A(rbox(0.004, 0.034, 0.009, 0.0015), web, 0.1195*Math.cos(a) - 0.002, 0.018, 0.1195*0.87*Math.sin(a), hat); l.rotation.y = -Math.atan2(Math.sin(a)*0.87, Math.cos(a)); }
  for(const s of [-1,1]) for(const x of [-0.016, 0.016]) add(C(0.0045, 0.004, 8), blk, x, 0.056, 0.0965*s, hat).rotation.x = Math.PI/2;                                   // vents
  // chin cord hanging behind the jaw
  for(const s of [-1,1]) A(tube([V(0.012, 0.115, 0.088*s), V(0.018, 0.06, 0.082*s), V(0.03, 0.0, 0.066*s), V(0.052, -0.034, 0.028*s), V(0.056, -0.04, 0)], 0.0028, 18, 5), leather, 0, 0, 0, HD);
  add(new THREE.SphereGeometry(0.007, 8, 6), leather, 0.056, -0.042, 0, HD);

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
    // bare forearm below a thick rolled cuff
    A(capsule(LFA, 0.040, 0.029, 16, [[0.043,-0.06],[0.037,-0.14],[0.030,-0.21]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    A(lathe([[0.041,-0.066],[0.05,-0.064],[0.053,-0.05],[0.052,-0.03],[0.049,-0.012],[0.043,0.0]], 18), uni, 0, 0, 0, FAr);
    A(new THREE.TorusGeometry(0.049, 0.005, 6, 20), uni, 0, -0.045, 0, FAr).rotation.x = Math.PI/2;
    if(s < 0){ A(new THREE.CylinderGeometry(0.0325, 0.032, 0.018, 16).scale(1, 1, 0.95), rub, 0, -0.215, 0, FAr); A(rbox(0.03, 0.03, 0.01, 0.004), gunD, 0, -0.215, 0.034*s, FAr); A(rbox(0.02, 0.02, 0.003, 0.001), metal, 0, -0.215, 0.040*s, FAr); }   // wristwatch
    // bare hand
    A(new THREE.CylinderGeometry(0.033, 0.033, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA);
    A(rbox(0.080, 0.095, 0.028, 0.012), glove, 0, -0.052, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.95, 0.008, r*0.6, 8, 6), glove, 0, -0.002, r*0.6*s, J[p+f]); A(rbox(r*1.1, 0.011, 0.003, 0.001), nail, 0, -l2-0.001, r*0.78*s, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.012, 0.014, 0.003, 0.001), nail, 0, -0.033, 0.0085*s, J[p+'thumb2']);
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
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    A(ell(0.018, 0.06, 0.05, 12, 8), uni, 0.046, -0.01, 0, SH);                      // reinforced knee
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
  // BELT KIT: webbing belt, pouches on the left and back, water bottle, kukri across the small of the back
  // =====================================================================
  A(lathe([[0.158,0.045],[0.176,0.047],[0.176,0.098],[0.158,0.1]], 28).scale(0.71, 1, 1), coy, -0.004, 0, 0, H);
  A(rbox(0.014, 0.046, 0.06, 0.004), blk, 0.123, 0.072, 0, H); A(rbox(0.006, 0.03, 0.03, 0.002), metal, 0.131, 0.072, 0, H);
  const onBelt = (th, y, out, f) => { const g = new THREE.Group(); H.add(g); onEll(g, 0.125, 0.176, th, y, out); g.position.x -= 0.004; f(g); };
  for(const th of [-48, -78]) onBelt(th, 0.02, 0.028, g => { A(rbox(0.06, 0.14, 0.085, 0.01), coy, 0, 0, 0, g); A(rbox(0.066, 0.05, 0.09, 0.008), coyD, 0, 0.052, 0, g);
    for(const z of [-0.02, 0.02]) A(rbox(0.006, 0.05, 0.016, 0.002), web, 0.033, 0.015, z, g); for(const z of [-0.02, 0.02]) A(rbox(0.008, 0.012, 0.018, 0.002), blk, 0.036, -0.004, z, g); });
  onBelt(-112, 0.0, 0.032, g => { add(cyl(0.040, 0.043, 0.15, 14), od, 0, -0.01, 0, g).scale.set(0.8, 1, 1.05); add(C(0.044, 0.09, 14), coy, 0, -0.045, 0, g).scale.set(0.82, 1, 1.08);          // water bottle in its cup pouch
    add(C(0.017, 0.022, 12), blk, 0, 0.075, 0, g); A(rbox(0.006, 0.15, 0.022, 0.002), web, 0.036, 0.0, 0, g); });
  onBelt(128, 0.012, 0.026, g => { A(rbox(0.05, 0.11, 0.09, 0.01), coy, 0, 0, 0, g); A(rbox(0.056, 0.036, 0.096, 0.006), coyD, 0, 0.042, 0, g); A(rbox(0.008, 0.012, 0.02, 0.002), blk, 0.028, 0.02, 0, g); });   // field dressing
  // kukri: forward-curved scabbard with brass chape, two small companion knives, wooden grip with brass bolster and pommel
  { const kg = new THREE.Group(); H.add(kg); kg.position.set(-0.146, 0.05, 0.02); kg.rotation.set(0.32, Math.PI/2, 0, 'YXZ'); kg.rotation.set(0, Math.PI/2, 0); const kk = new THREE.Group(); kg.add(kk); kk.rotation.z = -0.38;   // local x across the back
    extrude([[-0.03,0.024],[0.06,0.026],[0.13,0.012],[0.19,-0.022],[0.245,-0.072],[0.235,-0.084],[0.185,-0.075],[0.12,-0.052],[0.05,-0.028],[-0.03,-0.022]], 0.024, leather, 0, kk, 0.005);
    extrude([[0.205,-0.032],[0.252,-0.074],[0.238,-0.092],[0.19,-0.076]], 0.028, brassM, 0, kk, 0.003);
    A(rbox(0.05, 0.062, 0.034, 0.006), leather, 0.0, 0.0, 0, kk); A(rbox(0.008, 0.066, 0.036, 0.002), brassM, 0.026, 0.0, 0, kk);
    for(const x of [-0.016, 0.012]) A(rbox(0.02, 0.10, 0.012, 0.003), leather, x, 0.02, 0.012, kk);                                    // belt frog
    A(rbox(0.014, 0.036, 0.027, 0.004), brassM, -0.038, 0.002, 0, kk);
    extrude([[-0.042,0.014],[-0.075,0.012],[-0.10,0.017],[-0.135,0.012],[-0.152,0.022],[-0.156,-0.014],[-0.135,-0.012],[-0.10,-0.008],[-0.075,-0.014],[-0.042,-0.012]], 0.024, wood, 0, kk, 0.005);
    A(rbox(0.007, 0.046, 0.028, 0.003), brassM, -0.156, 0.004, 0, kk); add(C(0.0135, 0.027, 12), brassM, -0.1, 0.004, 0, kk).rotation.x = Math.PI/2;
    for(const y of [0.026, 0.034]) { rod(kk, V(0.03, y - 0.002, -0.013), V(-0.052 - (y-0.026)*2, y + 0.012, -0.013), 0.0048, wood, 7); } }

  // =====================================================================
  // L7A2 GPMG (parented to the right hand through the 'rifle' joint); 1.23 m overall
  // =====================================================================
  const R = J.rifle, X90 = Math.PI/2, cx = (r, l, x, y, z, m, n=12, r2) => { const c = add(C(r, l, n, r2), m, x, y, z, R); c.rotation.z = -X90; return c; };
  A(rbox(0.35, 0.062, 0.046, 0.004), gun, 0.085, -0.004, 0, R);                                             // receiver body
  for(const s of [-1,1]){ A(rbox(0.33, 0.012, 0.005, 0.002), gunD, 0.085, 0.002, 0.024*s, R); for(const x of [-0.07, -0.05, 0.2, 0.225, 0.24]) add(C(0.0038, 0.05, 7), metal, x, -0.02 + (x > 0.21 ? 0.025 : 0), 0, R).rotation.x = X90; }
  A(rbox(0.2, 0.026, 0.05, 0.005), gun, 0.115, 0.039, 0, R); A(rbox(0.12, 0.012, 0.042, 0.004), gun, 0.135, 0.056, 0, R);           // feed cover
  for(const z of [-0.014, 0, 0.014]) A(rbox(0.09, 0.003, 0.004, 0.001), gunD, 0.135, 0.063, z, R);
  A(rbox(0.026, 0.014, 0.056, 0.003), gunD, 0.024, 0.044, 0, R); add(C(0.007, 0.054, 10), gunD, 0.216, 0.042, 0, R).rotation.x = X90;     // cover catch and hinge
  A(rbox(0.075, 0.008, 0.075, 0.002), gun, 0.135, 0.023, -0.012, R); A(rbox(0.06, 0.006, 0.02, 0.002), gunD, 0.135, 0.031, -0.045, R);       // feed tray, open to the left
  A(rbox(0.07, 0.022, 0.006, 0.002), gunD, 0.115, -0.026, 0.024, R);                                         // ejection slot, right
  A(rbox(0.09, 0.012, 0.024, 0.003), gun, -0.04, 0.032, 0, R); A(rbox(0.05, 0.006, 0.02, 0.002), gunD, -0.045, 0.041, 0, R);          // rear sight bed, leaf folded
  A(rbox(0.008, 0.03, 0.026, 0.002), gunD, -0.018, 0.05, 0, R);
  { const h = add(C(0.006, 0.036, 8), gunD, 0.17, 0.0, 0.043, R); h.rotation.x = X90; add(C(0.0095, 0.03, 10), blk, 0.17, -0.0, 0.062, R).rotation.x = X90; }                // cocking handle
  // trigger group and pistol grip
  A(rbox(0.13, 0.03, 0.03, 0.004), gun, 0.045, -0.045, 0, R);
  extrude([[0.018,-0.052],[0.062,-0.052],[0.054,-0.08],[0.040,-0.168],[-0.006,-0.168],[0.002,-0.12],[0.008,-0.08]], 0.031, blk, 0, R, 0.006);
  A(rbox(0.056, 0.005, 0.014, 0.002), gun, 0.085, -0.088, 0, R); A(rbox(0.006, 0.034, 0.013, 0.002), gun, 0.112, -0.072, 0, R); A(rbox(0.005, 0.026, 0.007, 0.0015), gunD, 0.078, -0.068, 0, R).rotation.z = 0.2;
  add(C(0.006, 0.04, 8), metal, 0.03, -0.044, 0, R).rotation.x = X90;
  // butt
  A(rbox(0.03, 0.058, 0.04, 0.004), gunD, -0.1, -0.006, 0, R);
  extrude([[-0.108,0.022],[-0.18,0.024],[-0.35,0.020],[-0.35,-0.105],[-0.30,-0.098],[-0.2,-0.045],[-0.108,-0.032]], 0.036, blk, 0, R, 0.008);
  A(rbox(0.014, 0.132, 0.042, 0.005), gun, -0.355, -0.043, 0, R); A(rbox(0.05, 0.007, 0.034, 0.002), gunD, -0.34, 0.026, 0, R);
  // gas cylinder, plug and regulator; barrel with carry handle, sight and slotted flash hider
  cx(0.0145, 0.27, 0.385, -0.036, 0, gun); cx(0.0175, 0.02, 0.27, -0.036, 0, gunD, 8); cx(0.0185, 0.032, 0.535, -0.036, 0, gunD, 8); for(let i=0;i<3;i++) cx(0.0198, 0.004, 0.526+i*0.009, -0.036, 0, metal, 12);
  cx(0.017, 0.075, 0.295, 0, 0, gun, 14); cx(0.0135, 0.2, 0.42, 0, 0, gun, 14, 0.0115); cx(0.011, 0.24, 0.62, 0, 0, gun, 12, 0.0095);
  A(rbox(0.034, 0.05, 0.026, 0.004), gun, 0.535, -0.016, 0, R);
  A(rbox(0.026, 0.016, 0.022, 0.003), gun, 0.725, 0.008, 0, R); extrude([[0.713,0.012],[0.737,0.012],[0.732,0.05],[0.72,0.05]], 0.007, gun, 0, R, 0.0015); for(const s of [-1,1]) A(rbox(0.02, 0.034, 0.003, 0.001), gun, 0.725, 0.03, 0.0095*s, R);
  cx(0.0155, 0.085, 0.79, 0, 0, gunD, 12); cx(0.0125, 0.03, 0.845, 0, 0, gunD, 12, 0.0165); cx(0.007, 0.003, 0.861, 0, 0, blk, 10); for(let i=0;i<4;i++) cx(0.0163, 0.005, 0.76+i*0.018, 0, 0, gun, 12);
  A(rbox(0.018, 0.034, 0.016, 0.003), gun, 0.33, 0.028, 0, R); rod(R, V(0.33, 0.043, 0), V(0.33, 0.07, 0.03), 0.006, gun, 8); { const g = rod(R, V(0.275, 0.074, 0.034), V(0.385, 0.074, 0.034), 0.0125, wood, 12); for(const x of [0.272, 0.388]) cx(0.0135, 0.006, x, 0.074, 0.034, gunD, 12); }
  // bipod folded back under the gas cylinder; this is what his left hand cups
  A(rbox(0.03, 0.03, 0.04, 0.004), gunD, 0.575, -0.034, 0, R); cx(0.014, 0.03, 0.59, -0.036, 0, gun, 10);
  for(const s of [-1,1]){ rod(R, V(0.57, -0.05, 0.016*s), V(0.262, -0.070, 0.0125*s), 0.0085, gun, 8); A(rbox(0.05, 0.022, 0.018, 0.004), gunD, 0.25, -0.071, 0.0125*s, R); rod(R, V(0.45, -0.058, 0.0145*s), V(0.40, -0.0605, 0.0140*s), 0.0105, gunD, 8); }
  A(rbox(0.022, 0.034, 0.026, 0.003), gunD, 0.246, -0.047, 0, R);                                            // catch that holds the legs
  for(const x of [0.60, -0.135]) A(new THREE.TorusGeometry(0.011, 0.0028, 6, 12), metal, x, x > 0 ? -0.057 : -0.045, 0, R);                    // sling loops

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

  // ---------- surface-hugging loops (bandoliers, slings): slice the finished body with a plane ----------
  function loopPath(meshes, centre, nrm, up0, off, n=96, minR=0){
    const ax = nrm.clone().normalize(), u = up0.clone().sub(ax.clone().multiplyScalar(up0.dot(ax))).normalize(), w = new THREE.Vector3().crossVectors(ax, u);
    const rc = new THREE.Raycaster(), R0 = [];
    for(let i=0;i<n;i++){ const a = i/n*Math.PI*2, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      let best = minR; for(const k of [-0.022, 0, 0.022]){ rc.set(centre.clone().addScaledVector(d, 0.9).addScaledVector(ax, k), d.clone().negate());
        const h = rc.intersectObjects(meshes, false); if(h.length) best = Math.max(best, 0.9 - h[0].distance); }
      R0.push(best); }
    // straps are taut: take the convex hull of the slice so they bridge hollows
    const P = R0.map((r, i) => { const a = i/n*Math.PI*2; return [r*Math.cos(a), r*Math.sin(a), i]; });
    const cr = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
    const S = P.slice().sort((a, b) => a[0]-b[0] || a[1]-b[1]), half = arr => { const h = []; for(const p of arr){ while(h.length > 1 && cr(h[h.length-2], h[h.length-1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = half(S).concat(half(S.slice().reverse()));
    const out = [];
    for(let i=0;i<n;i++){ const a = i/n*Math.PI*2, dx = Math.cos(a), dy = Math.sin(a); let r = 0;
      for(let j=0;j<hull.length;j++){ const p = hull[j], q = hull[(j+1)%hull.length], ex = q[0]-p[0], ey = q[1]-p[1], den = dx*ey - dy*ex;
        if(Math.abs(den) < 1e-9) continue; const t = (p[0]*ey - p[1]*ex)/den, k = (p[0]*dy - p[1]*dx)/den; if(t > 0 && k >= -1e-6 && k <= 1+1e-6) r = Math.max(r, t); }
      out.push(centre.clone().addScaledVector(u, dx*(r+off)).addScaledVector(w, dy*(r+off))); }
    return out;
  }
  // merge many copies of simple geometries into one mesh (list of [geometry, Matrix4])
  function mergeGeo(list){
    const P = [], N = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for(const [g0, m] of list){ const g = g0.index ? g0.toNonIndexed() : g0; nm.getNormalMatrix(m); const p = g.attributes.position, q = g.attributes.normal;
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2), 2)); return g;
  }

  // =====================================================================
  // LINK BELTS: each round is a case, a neck and a bullet held in a dark link; whole belts are merged meshes
  // =====================================================================
  const RL = 0.071, caseG = lathe([[0,-RL/2],[0.0068,-RL/2],[0.0068,-RL/2+0.003],[0.0072,-RL/2+0.004],[0.0068,0.002],[0.0048,0.008],[0.0048,0.014],[0,0.0145]], 8), tipG = lathe([[0.0044,0.013],[0.0042,0.022],[0.0026,0.031],[0,RL/2+0.002]], 7), linkG = rbox(0.0185, 0.021, 0.0125, 0.002).translate(0, -0.012, 0.0005);
  // pts: closely spaced centres, nrmOf(i): outward normal; rounds lie across the path; flip chooses which edge the bullets face
  function linkBelt(parent, pts, nrmOf, flip, pitch=0.0163){
    const L = [0]; for(let i=1;i<pts.length;i++) L.push(L[i-1] + pts[i].distanceTo(pts[i-1]));
    const c = [], t = [], k = []; let j = 0;
    for(let d=pitch/2; d<L[L.length-1]; d+=pitch){ while(L[j+1] < d) j++; const f = (d-L[j])/(L[j+1]-L[j]), p = pts[j].clone().lerp(pts[j+1], f), T = pts[j+1].clone().sub(pts[j]).normalize();
      const N = nrmOf(j).clone().lerp(nrmOf(Math.min(j+1, pts.length-1)), f); N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
      const Yv = new THREE.Vector3().crossVectors(N, T).multiplyScalar(flip), Xv = new THREE.Vector3().crossVectors(Yv, N);
      const m = new THREE.Matrix4().makeBasis(Xv, Yv, N).setPosition(p); c.push([caseG, m]); t.push([tipG, m]); k.push([linkG, m]); }
    add(mergeGeo(c), brassM, 0, 0, 0, parent); add(mergeGeo(t), tipM, 0, 0, 0, parent); add(mergeGeo(k), gunD, 0, 0, 0, parent); return c.length;
  }
  root.updateMatrixWorld(true);
  const cq = new THREE.Quaternion(); CH.getWorldQuaternion(cq);
  const body = []; for(const o of [CH, SP, J.l_clavicle, J.r_clavicle]) o.children.forEach(m => { if(m.isMesh && m.material === uni) body.push(m); });
  const loopOn = (meshes, c0, nrm, up, off, n) => { const c = CH.localToWorld(c0.clone()); const p = loopPath(meshes, c, nrm.clone().applyQuaternion(cq), up.clone().applyQuaternion(cq), off, n).map(v => toL(CH, v)); p.c = c0.clone(); return p; };
  const smooth = (p, it=2) => { for(let k=0;k<it;k++){ const c = p.c, q = p.map((v, i) => v.clone().multiplyScalar(2).add(p[(i+1)%p.length]).add(p[(i+p.length-1)%p.length]).multiplyScalar(0.25)); q.c = c; p = q; } return p; };
  const beltLoop = (p) => { const q = p.concat([p[0]]); q.c = p.c; return linkBelt(CH, q, i => q[i].clone().sub(q.c), 1); };
  // belt one: left shoulder to right hip; belt two: right shoulder to left hip, riding over the first where they cross
  const bA = smooth(loopOn(body, V(0, 0.10, 0.0), V(0.0, 0.66, 1), V(0, 1, -0.66), 0.009, 84)); beltLoop(bA);
  let bB = loopOn(body, V(0, 0.10, 0.0), V(0.0, -0.66, 1), V(0, 1, 0.66), 0.009, 84);
  for(const v of bB){ let dm = 9; for(const w of bA) dm = Math.min(dm, v.distanceTo(w)); const lift = 0.017*sstep(0.085, 0.045, dm); v.add(v.clone().sub(bB.c).normalize().multiplyScalar(lift)); }
  bB = smooth(bB); beltLoop(bB);
  // the belt feeding the gun: out of the tray on the left, over and down in a free hanging tail
  { const pts = [], c = new THREE.CatmullRomCurve3([V(0.135, 0.031, -0.012), V(0.135, 0.033, -0.05), V(0.136, 0.018, -0.078), V(0.138, -0.03, -0.092), V(0.14, -0.10, -0.094), V(0.143, -0.17, -0.088), V(0.146, -0.23, -0.078)]);
    for(let i=0;i<=40;i++) pts.push(c.getPoint(i/40)); const N = pts.map((p, i) => { const T = pts[Math.min(40, i+1)].clone().sub(pts[Math.max(0, i-1)]); return new THREE.Vector3().crossVectors(V(1,0,0), T).normalize().negate(); }); linkBelt(R, pts, i => N[i], -1); }
  root.updateMatrixWorld(true);
  // =====================================================================
  // SLING (over the left shoulder, padded) and SPARE BARREL in a slim open carrier down the back
  // =====================================================================
  { const all = body.concat(CH.children.filter(m => m.isMesh && (m.material === brassM || m.material === gunD)));
    const lp = smooth(loopOn(all, V(-0.01, 0.10, 0.0), V(0.16, 0.95, 1), V(0, 1, -0.95), 0.004, 72), 1), n = lp.length;
    const near = w => { let b = 0; lp.forEach((p, i) => { if(p.distanceTo(w) < lp[b].distanceTo(w)) b = i; }); return b; };
    const fr = CH.worldToLocal(R.localToWorld(V(0.60, -0.066, 0))), re = CH.worldToLocal(R.localToWorld(V(-0.135, -0.054, 0)));
    // walk from the top of the shoulder both ways; leave the body on the front of the chest and behind the right hip
    let front = -1, back = -1; for(let i=0;i<n;i++){ const p = lp[i]; if(p.x > 0.12 && p.z < 0.0 && p.y < 0.2 && (front < 0 || p.y < lp[front].y) && p.y > 0.12) front = i; if(p.x < -0.02 && p.z > 0.08 && (back < 0 || p.z > lp[back].z)) back = i; }
    let top = 0; lp.forEach((p, i) => { if(p.y > lp[top].y) top = i; });
    const dir = ((front - top + n) % n) < n/2 ? 1 : -1, path = []; for(let i=front, g=0; g<n; i=(i - dir + n) % n, g++){ path.push(lp[i]); if(i === back) break; }
    for(let i=0;i<path.length-1;i++) strap(CH, path[i], path[i+1], 0.036, 0.004, od, path[i].clone().add(path[i+1]).multiplyScalar(0.5).sub(lp.c), 0.007);
    const k = path.findIndex(p => p === lp[top]); for(let i=Math.max(0, k-4);i<Math.min(path.length-1, k+4);i++) strap(CH, path[i], path[i+1], 0.056, 0.011, coyD, path[i].clone().add(path[i+1]).multiplyScalar(0.5).sub(lp.c), 0.008);
    strap(CH, path[0], fr, 0.03, 0.004, od, V(1, 0.4, 0), 0.01); strap(CH, path[path.length-1], re, 0.03, 0.004, od, V(0, 0.2, 1), 0.01);
    const lb = A(rbox(0.012, 0.034, 0.044, 0.003), blk, 0, 0, 0, CH); lb.position.copy(path[0]); lb.quaternion.setFromUnitVectors(V(1,0,0), path[0].clone().sub(lp.c).normalize()); }
  { const g = new THREE.Group(); CH.add(g); g.position.set(-0.222, 0.10, 0.0); g.rotation.x = 27*D;
    A(rbox(0.05, 0.40, 0.075, 0.014), coy, 0, -0.07, 0, g); A(rbox(0.056, 0.05, 0.082, 0.008), coyD, 0, 0.115, 0, g);
    for(const y of [-0.2, -0.08, 0.04]){ A(rbox(0.058, 0.022, 0.083, 0.004), web, 0, y, 0, g); A(rbox(0.008, 0.026, 0.026, 0.003), blk, -0.031, y, 0, g); }
    add(C(0.0135, 0.2, 14), gun, 0, 0.22, 0, g); add(C(0.0175, 0.05, 14), gunD, 0, 0.325, 0, g); add(C(0.0145, 0.012, 14), metal, 0, 0.355, 0, g);
    A(rbox(0.03, 0.016, 0.016, 0.003), gun, -0.02, 0.235, 0, g); rod(g, V(-0.04, 0.185, 0), V(-0.04, 0.285, 0), 0.0115, wood, 12); for(const y of [0.182, 0.288]) add(C(0.0125, 0.006, 12), gunD, -0.04, y, 0, g);
    A(rbox(0.1, 0.03, 0.05, 0.005), web, 0.045, -0.02, 0, g); A(rbox(0.1, 0.03, 0.05, 0.005), web, 0.045, 0.07, 0, g); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
