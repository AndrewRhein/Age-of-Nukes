// Swiss alpine rifleman: jointed figure, SIG 550 carried muzzle-up in the right hand, left hand on a folding
// military bicycle. The bicycle is its own group ('bicycle') so the game can hide it. Axes: +X front, +Y up, +Z his right.
(function(){
const D = Math.PI / 180;
const LUA = 0.30, LFA = 0.26, LTH = 0.425, LSH = 0.40;       // upper arm, forearm, thigh, shin (m)
// finger: [x on hand, knuckle y, proximal length, distal length, radius]
const BIKE = {x:0.02, z:-0.63, grip:[0.232, 1.03, 0.255], axis:[-0.25, 0, 0.968]};   // bicycle position and its near grip
const FING = {
  index:  [ 0.029, -0.093, 0.043, 0.041, 0.0098],
  middle: [ 0.0095,-0.097, 0.047, 0.045, 0.0102],
  ring:   [-0.0095,-0.093, 0.044, 0.042, 0.0097],
  pinky:  [-0.027, -0.085, 0.034, 0.032, 0.0087],
};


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
  // hand pose from a grip centre, the thumb-side axis and the way the palm faces
  function handF(gc, X, palm, s, off){
    X = X.clone().normalize(); const Z = palm.clone().sub(X.clone().multiplyScalar(palm.dot(X))).normalize().multiplyScalar(-s);
    const Y = new THREE.Vector3().crossVectors(Z, X), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const gunFrame = (grip, bore, up) => { const X = bore.clone().normalize(), Y = up.clone().sub(X.clone().multiplyScalar(up.dot(X))).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
    return m.setPosition(grip.clone().sub(V(0.028, -0.108, 0).applyMatrix4(m))); };
  // body attitude: relaxed upright stand beside the bicycle, looking ahead and a little right
  J.hips.rotation.set(0, 4*D, 0);
  J.spine.rotation.set(0, -2*D, 1*D);
  J.chest.rotation.set(0, -4*D, -1*D);
  J.neck.rotation.set(0, -6*D, -1*D);
  J.head.rotation.set(0, -12*D, 1*D);
  J.l_clavicle.rotation.set(0, -8*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.075, 0.095, -0.115), V(1, 0, -0.1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.06, 0.095, 0.155), V(1, 0, 0.4), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 4*D, 0)); setWQ(J.r_foot, qEuler(0, -26*D, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [72, 84], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 17*D;
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // right hand: rifle carried one-handed, butt at the hip, muzzle up and forward
  const RW = gunFrame(V(0.215, 1.165, 0.335), V(0.66, 0.74, 0.10), V(-0.74, 0.66, 0));
  const RHinR = handF(V(0.028, -0.108, 0), V(0.25, 0.97, 0), V(0.1, 0, -1), 1, V(-0.004, -0.072, -0.031));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RW.clone().multiply(RHinR).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-1, -0.5, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  // left hand: on the near handlebar grip of the bicycle
  handF(V(BIKE.x, 0, BIKE.z).add(V(...BIKE.grip)), V(...BIKE.axis), V(-0.55, -0.83, 0), -1, V(0.006, -0.073, 0.031)).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.8, -0.4, -0.6), LUA, LFA, 1);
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
  id:'ch-guard', nation:'Switzerland', name:'Swiss Alpine Guard',
  role:'Alpine rifleman with SIG 550 and folding military bicycle',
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
  // four-colour alpine camouflage: rounded blotches with small pale flecks (own drawing)
  function blotch(seed, base, layers, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, n, n);
    for(const [c, count, size, steps] of layers){ g.fillStyle = c;
      for(let k=0;k<count;k++){ let x = r()*n, y = r()*n, a = r()*6.28;
        for(let j=0;j<steps;j++){ const q = size*(0.5+r()*0.7); a += (r()-0.5)*1.8; x += Math.cos(a)*size*0.7; y += Math.sin(a)*size*0.7;
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse((x+n)%n+ox, (y+n)%n+oy, q, q*0.7, a, 0, 6.3); g.fill(); } } } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const LAY = [['#4f5a35', 15, 13, 5], ['#7d4733', 13, 11, 4], ['#2b2722', 13, 7, 4], ['#cfc9b2', 26, 2.8, 2]];
  const uni = blotch(5, '#77775a', LAY, '#6a6248'), cover = blotch(11, '#77775a', LAY, '#6a6248');
  const wool = paint(0x6b6f66, sm()), woolD = paint(0x54584f, sm()), web = paint(0x66694f, sm()), webD = paint(0x4c4f3c, sm());
  const packM = paint(0x7a7455, sm()), packD = paint(0x5d583f, sm()), leather = paint(0x7a4d2c, sm()), leatherD = paint(0x634025, sm());
  const rope = paint(0xc4622f, sm()), ropeD = paint(0xe0c9a0, sm());
  const skin = paint(0xcf9a78, sm({roughness:0.78})), skinD = paint(0xa8705a, sm()), hair = paint(0x8b8378, sm());
  const eyeW = M(0xe9e4da, sm({roughness:0.4})), iris = M(0x34556b, sm({roughness:0.3}));
  const glove = paint(0x5c5f58, sm()), gloveD = paint(0x434640, sm());
  const bootM = paint(0x57412f, sm()), bootD = paint(0x3f2f22, sm()), sole = M(0x2a2622, sm()), lace = M(0xa58a62, sm());
  const blk = M(0x2b2c2c, sm({roughness:0.6})), gun = M(0x3b403a, sm({roughness:0.5})), gunD = M(0x262926, sm({roughness:0.6}));
  const poly = M(0x4a5046, sm({roughness:0.75})), rub = M(0x222222, sm()), metal = M(0x777b7c, sm({roughness:0.4}));
  const magM = M(0x7f7762, sm({roughness:0.35})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const bikeG = paint(0x55613f, sm()), bikeD = paint(0x3f492f, sm()), chrome = M(0x9aa0a2, sm({roughness:0.35}));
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
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.156,0.035],[0.15,0.072],[0.128,0.12],[0.12,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  // jacket: chest pockets with flaps, storm flap, shoulder tabs
  for(const s of [-1,1]) for(const [y, h, z] of [[0.115, 0.12, 0.078], [-0.045, 0.1, 0.08]]){ const th = s*Math.asin(z/0.172)/D;
    onEll(A(rbox(0.018, h, 0.096, 0.007), uni, 0, 0, 0, CH), 0.112, 0.17, th, y, 0.006);
    onEll(A(rbox(0.022, 0.034, 0.102, 0.006), uni, 0, 0, 0, CH), 0.112, 0.17, th, y + h/2 - 0.012, 0.009);
    onEll(add(C(0.006, 0.006, 8), webD, 0, 0, 0, CH), 0.112, 0.17, th, y + h/2 - 0.02, 0.021).rotation.z = Math.PI/2; }
  plate(crescent(0.108, 0.168, 0.119, 0.178, -7, 7, 4), -0.1, 0.225, uni, CH, 0.003);
  for(let i=0;i<4;i++) add(C(0.0055, 0.005, 8), webD, 0.1205, -0.07 + i*0.08, 0.006, CH).rotation.z = Math.PI/2;
  // roll-neck jumper showing in the collar
  A(lathe([[0.055,0.25],[0.063,0.262],[0.066,0.315],[0.06,0.322]], 18).scale(0.95, 1, 1), wool, 0.002, 0, 0, CH);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.024, 0.024, 0.036, 14, 10), skin, 0.0705, -0.004, 0, HD);                    // chin
  A(ell(0.03, 0.013, 0.06, 16, 8), skin, 0.0765, 0.101, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.013, 0.011, 0.015, 10, 8), skin, 0.111, 0.044, 0, HD);                    // nose tip
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.093, 0.016, 0, HD);                  // mouth
  for(const s of [-1,1]){
    A(ell(0.05, 0.036, 0.035, 18, 12), skin, 0.041, 0.043, 0.021*s, HD);            // cheek, blended flat
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);             // ear
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.008, 0.0072, 0.0135, 12, 8), eyeW, 0.0945, 0.08, 0.031*s, HD);          // eye, iris, lids
    A(ell(0.003, 0.0055, 0.0055, 10, 8), iris, 0.1008, 0.0798, 0.030*s, HD);
    A(ell(0.0095, 0.0038, 0.0155, 10, 6), skinD, 0.0945, 0.0868, 0.031*s, HD);
    A(ell(0.0085, 0.003, 0.0145, 10, 6), skin, 0.0945, 0.0735, 0.031*s, HD);
    A(rbox(0.01, 0.007, 0.032, 0.0025), hair, 0.101, 0.106, 0.031*s, HD).rotation.x = -0.14*s;   // eyebrow
    A(rbox(0.03, 0.045, 0.008, 0.003), hair, 0.014, 0.088, 0.077*s, HD);            // sideburn
  }
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.101, 0.115, 0.082), hair, 0.008, 0.088, 0, HD); // cropped hair at the back
  for(const s of [-1,1]) A(ell(0.008, 0.0065, 0.018, 10, 8), hair, 0.099, 0.0275, 0.014*s, HD).rotation.x = 0.3*s;   // moustache
  for(const s of [-1,1]) A(rbox(0.004, 0.022, 0.003, 0.001), skinD, 0.093, 0.028, 0.034*s, HD).rotation.x = 0.35*s;    // laugh lines
  // mountain cap: soft crown, folded ear flaps buttoned at the front, short peak
  const cap = new THREE.Group(); HD.add(cap); cap.position.set(0.006, 0, 0); cap.rotation.z = 0.05;
  A(lathe([[0.1,0.118],[0.109,0.116],[0.112,0.13],[0.113,0.165],[0.111,0.2],[0.102,0.219],[0.06,0.23],[0,0.232]], 28).scale(1, 1, 0.85), wool, 0, 0, 0, cap);
  A(lathe([[0.112,0.117],[0.119,0.12],[0.12,0.165],[0.114,0.172]], 28).scale(1, 1, 0.85), woolD, 0, 0, 0, cap);
  A(lathe([[0.119,0.127],[0.1225,0.129],[0.1225,0.153],[0.119,0.155]], 28).scale(1, 1, 0.85), team, 0, 0, 0, cap);  // team band
  { const pk = [], n = 12; for(let i=0;i<=n;i++){ const a = (-62 + 124*i/n)*D; pk.push([0.108*Math.cos(a) + 0.058*Math.pow(Math.cos(a*1.42), 0.8), 0.094*Math.sin(a)]); }
    for(let i=n;i>=0;i--){ const a = (-62 + 124*i/n)*D; pk.push([0.1*Math.cos(a), 0.085*Math.sin(a)]); }
    const pe = plate(pk, 0, 0.007, wool, cap, 0.002); pe.position.y += 0.128; pe.rotation.z = -0.16; }
  for(const s of [-1,1]){ add(C(0.006, 0.005, 10), chrome, 0.118, 0.163, 0.02*s, cap).rotation.z = Math.PI/2;
    A(rbox(0.07, 0.045, 0.007, 0.003), wool, 0.0, 0.17, 0.1*s, cap); }
  A(tube([V(-0.105,0.226,0), V(0,0.236,0), V(0.1,0.222,0)], 0.003, 12, 5), woolD, 0, -0.003, 0, cap);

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
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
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
  // SIG 550 (own model): long ribbed handguard, folded bipod, drum sight, skeleton stock, studded clear magazine
  // =====================================================================
  const R = J.rifle;
  extrude([[-0.012,0.022],[0.2,0.022],[0.2,-0.018],[0.17,-0.03],[-0.012,-0.026]], 0.034, gun, 0, R, 0.004);           // receiver top half
  extrude([[-0.006,-0.02],[0.178,-0.02],[0.178,-0.052],[0.1,-0.06],[0.0,-0.056]], 0.03, gun, 0, R, 0.004);              // lower
  A(rbox(0.19, 0.006, 0.02, 0.002), gunD, 0.1, 0.026, 0, R);
  A(rbox(0.07, 0.016, 0.004, 0.001), gunD, 0.105, 0.004, 0.018, R);                                                    // ejection port
  A(rbox(0.1, 0.005, 0.005, 0.001), gunD, 0.14, 0.014, 0.0185, R); rod(R, V(0.16, 0.014, 0.016), V(0.16, 0.014, 0.042), 0.005, gunD, 8); // cocking handle
  for(const s of [-1,1]){ add(C(0.007, 0.005, 10), gunD, 0.035, -0.032, 0.0165*s, R).rotation.x = Math.PI/2; A(rbox(0.02, 0.005, 0.004, 0.001), metal, 0.044, -0.03, 0.019*s, R);
    for(const x of [0.004, 0.17]) add(C(0.004, 0.005, 8), metal, x, -0.032, 0.0165*s, R).rotation.x = Math.PI/2; }
  extrude([[0.018,-0.05],[0.064,-0.05],[0.054,-0.08],[0.04,-0.166],[-0.006,-0.166],[0.003,-0.12],[0.01,-0.08]], 0.03, poly, 0, R, 0.006); // pistol grip
  for(let i=0;i<3;i++) A(rbox(0.034, 0.004, 0.033, 0.001), gunD, 0.022 - i*0.004, -0.115 - i*0.014, 0, R).rotation.z = 0.05;
  A(rbox(0.058, 0.005, 0.012, 0.002), gunD, 0.083, -0.09, 0, R); A(rbox(0.005, 0.036, 0.012, 0.002), gunD, 0.111, -0.073, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  // 20-round translucent magazine with coupling studs and visible brass
  extrude([[0.114,-0.05],[0.172,-0.05],[0.177,-0.11],[0.19,-0.172],[0.132,-0.186],[0.119,-0.12]], 0.025, magM, 0, R, 0.004);
  A(rbox(0.066, 0.01, 0.03, 0.003), gunD, 0.161, -0.181, 0, R).rotation.z = 0.235;
  for(const s of [-1,1]){ for(const [x,y] of [[0.135,-0.09],[0.158,-0.09],[0.146,-0.15],[0.168,-0.146]]) add(C(0.0045, 0.006, 8), magM, x, y, 0.0145*s, R).rotation.x = Math.PI/2;
    for(let i=0;i<4;i++) A(rbox(0.042, 0.006, 0.002, 0.0008), mats.brass, 0.147 + i*0.005, -0.072 - i*0.024, 0.0132*s, R).rotation.z = 0.16; }
  // skeleton stock, hinged on the left
  A(rbox(0.026, 0.05, 0.034, 0.004), gunD, -0.02, -0.008, 0, R); rod(R, V(-0.022, -0.036, -0.018), V(-0.022, 0.02, -0.018), 0.0065, metal, 8);
  extrude([[-0.03,0.014],[-0.25,0.006],[-0.25,-0.018],[-0.03,-0.012]], 0.032, poly, 0, R, 0.006);
  extrude([[-0.03,-0.008],[-0.06,-0.008],[-0.225,-0.082],[-0.225,-0.108],[-0.03,-0.03]], 0.026, poly, 0, R, 0.005);
  extrude([[-0.215,0.006],[-0.25,0.006],[-0.25,-0.122],[-0.215,-0.108]], 0.034, poly, 0, R, 0.006);
  A(rbox(0.01, 0.132, 0.038, 0.004), rub, -0.252, -0.056, 0, R);
  // handguard: two ribbed halves, vents
  extrude([[0.196,0.024],[0.425,0.018],[0.425,-0.026],[0.196,-0.034]], 0.046, poly, 0, R, 0.01);
  for(const s of [-1,1]){ for(let i=0;i<9;i++) A(rbox(0.006, 0.036, 0.004, 0.0015), gunD, 0.22 + i*0.0235, -0.007, 0.0235*s, R); }
  for(let i=0;i<4;i++) A(rbox(0.026, 0.004, 0.014, 0.001), gunD, 0.235 + i*0.05, 0.0225 - i*0.001, 0, R);
  // gas block, barrel, hooded front sight, bird-cage flash hider, bayonet ring
  A(rbox(0.05, 0.046, 0.024, 0.004), gun, 0.45, 0.004, 0, R); add(C(0.0085, 0.05, 10), gunD, 0.485, 0.024, 0, R).rotation.z = Math.PI/2;
  add(C(0.0085, 0.26, 12), gun, 0.58, 0, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.016, 0.026, 0.01, 0.002), gun, 0.455, 0.036, 0, R); add(new THREE.TorusGeometry(0.0095, 0.0025, 6, 14), gunD, 0.455, 0.056, 0, R).rotation.y = Math.PI/2; rod(R, V(0.455, 0.045, 0), V(0.455, 0.058, 0), 0.0016, metal, 6);
  for(const x of [0.6, 0.655]) add(C(0.0115, 0.008, 12), gunD, x, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.0115, 0.052, 12), gunD, 0.72, 0, 0, R).rotation.z = Math.PI/2; for(let i=0;i<3;i++) add(C(0.0125, 0.003, 12), metal, 0.704 + i*0.013, 0, 0, R).rotation.z = Math.PI/2;
  // rear diopter drum on its base
  A(rbox(0.034, 0.014, 0.022, 0.003), gunD, 0.014, 0.032, 0, R); add(C(0.013, 0.02, 14), gun, 0.014, 0.05, 0, R).rotation.x = Math.PI/2; add(C(0.0145, 0.004, 14), gunD, 0.014, 0.05, 0.011, R).rotation.x = Math.PI/2;
  // bipod folded back under the handguard
  A(rbox(0.024, 0.022, 0.034, 0.003), gunD, 0.432, -0.028, 0, R);
  for(const s of [-1,1]){ rod(R, V(0.432, -0.034, 0.011*s), V(0.215, -0.044, 0.014*s), 0.0052, metal, 8); A(rbox(0.024, 0.01, 0.014, 0.003), gunD, 0.212, -0.044, 0.014*s, R); }
  // sling drawn tight along the left side
  { const p = [V(0.44,-0.006,-0.016), V(0.4,-0.006,-0.03), V(0.2,0.004,-0.03), V(0.0,0.006,-0.031), V(-0.12,-0.002,-0.028), V(-0.21,-0.03,-0.02)];
    for(let i=0;i<p.length-1;i++) strap(R, p[i], p[i+1], 0.024, 0.0035, web, V(0,0,-1), 0.006); }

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


  // ---------- kit fitted to the finished body: rays find the cloth surface, so straps lie on it ----------
  const bodyM = []; for(const n of ['hips','spine','chest','l_clavicle','r_clavicle']) J[n].children.forEach(o => { if(o.isMesh) bodyM.push(o); });
  const rc = new THREE.Raycaster();
  function hit(jp, c, d, out=0){                       // from outside towards point c (joint coords) along -d
    const o = jp.localToWorld(c.clone().addScaledVector(d, 0.7)), t = jp.localToWorld(c.clone());
    rc.set(o, t.clone().sub(o).normalize()); const h = rc.intersectObjects(bodyM, false)[0];
    return (h ? jp.worldToLocal(h.point.clone()) : c.clone()).addScaledVector(d, out);
  }
  const dirXZ = a => V(Math.cos(a*D), 0, Math.sin(a*D)), dirXY = a => V(Math.cos(a*D), Math.sin(a*D), 0);
  function belt(jp, y, w, t, mat, out, a0=0, a1=360, n=30){ const c = V(0, y, 0), p = [];
    for(let i=0;i<=n;i++) p.push(hit(jp, c, dirXZ(a0+(a1-a0)*i/n), out)); strapPath(jp, p, w, t, mat, c); return p; }
  function overShoulder(z0, z1, a0, a1, w, t, mat, out, n=18, cy=0.1){ const p = [];
    for(let i=0;i<=n;i++){ const f = i/n; p.push(hit(CH, V(0, cy, z0+(z1-z0)*f), dirXY(a0+(a1-a0)*f), out)); }
    for(let i=0;i<n;i++) strap(CH, p[i], p[i+1], w, t, mat, p[i].clone().add(p[i+1]).multiplyScalar(0.5).sub(V(0, cy, p[i].z)), 0.012); return p; }
  function mount(jp, y, a, out=0){ const d = dirXZ(a), p = hit(jp, V(0, y, 0), d, out), q = hit(jp, V(0, y, 0), dirXZ(a+7), out), r = hit(jp, V(0, y, 0), dirXZ(a-7), out);
    const g = new THREE.Group(); jp.add(g); g.position.copy(p); const T = q.sub(r); g.rotation.y = Math.atan2(T.x, T.z); return g; }   // +X points out of the body
  // belt and Y-straps, ammunition pouches, canteen, bayonet
  const HP = J.hips;
  belt(HP, 0.075, 0.046, 0.006, leatherD, 0.004);
  { const g = mount(HP, 0.075, 0, 0.006); A(rbox(0.012, 0.05, 0.062, 0.004), leatherD, 0.003, 0, 0, g); A(rbox(0.008, 0.034, 0.04, 0.003), chrome, 0.009, 0, 0, g); }
  for(const a of [-26, -50, 26, 50]){ const g = mount(HP, 0.055, a, 0.004);
    A(rbox(0.05, 0.13, 0.078, 0.009), web, 0.026, -0.005, 0, g); A(rbox(0.056, 0.045, 0.084, 0.007), webD, 0.028, 0.045, 0, g);
    A(rbox(0.005, 0.045, 0.018, 0.002), leather, 0.056, 0.022, 0, g); add(C(0.006, 0.005, 8), chrome, 0.059, 0.008, 0, g).rotation.z = Math.PI/2; }
  { const g = mount(HP, 0.03, 148, 0.004); A(rbox(0.07, 0.15, 0.11, 0.028), wool, 0.036, -0.01, 0, g); add(C(0.018, 0.03, 12), blk, 0.036, 0.075, 0, g);
    for(const z of [-0.028, 0.028]) A(rbox(0.076, 0.155, 0.014, 0.004), webD, 0.036, -0.01, z, g); }
  { const g = mount(HP, 0.0, -98, 0.004); A(rbox(0.018, 0.22, 0.036, 0.007), webD, 0.02, -0.06, 0, g); A(rbox(0.018, 0.1, 0.026, 0.006), blk, 0.02, 0.095, 0, g);
    A(rbox(0.02, 0.01, 0.05, 0.003), metal, 0.02, 0.05, 0, g); A(rbox(0.022, 0.05, 0.03, 0.003), web, 0.008, 0.065, 0, g); add(C(0.008, 0.01, 8), chrome, 0.02, 0.146, 0, g); }
  for(const s of [-1,1]){ const p = overShoulder(0.112*s, 0.168*s, -48, 172, 0.044, 0.008, leatherD, 0.005, 22);
    const w = CH.localToWorld(p[0].clone()), q = HP.worldToLocal(w), e = hit(HP, V(0, 0.09, 0), dirXZ(34*s), 0.006);
    strap(HP, q, e, 0.03, 0.006, leatherD, V(1, 0, 0.4*s), 0.02);
    const b = p[6]; A(rbox(0.012, 0.03, 0.05, 0.003), metal, b.x + 0.004, b.y, b.z, CH).rotation.z = 0.1; }
  { const y = 0.13, p = [-33, -16, 0, 16, 33].map(a => hit(CH, V(0, y, 0), dirXZ(a), 0.016)); for(let i=0;i<4;i++) strap(CH, p[i], p[i+1], 0.018, 0.004, webD, V(1,0,0), 0.01); }  // sternum strap
  // ---------- mountain rucksack ----------
  const pk = new THREE.Group(); pk.name = 'rucksack'; CH.add(pk); pk.position.set(-0.145, 0.0, 0);
  A(rbox(0.19, 0.42, 0.32, 0.03), packM, -0.095, 0.03, 0, pk); A(rbox(0.21, 0.075, 0.335, 0.025), packD, -0.1, 0.255, 0, pk);            // sack, lid
  A(rbox(0.02, 0.1, 0.27, 0.008), packD, -0.205, 0.21, 0, pk);
  A(rbox(0.07, 0.18, 0.2, 0.02), packM, -0.215, -0.045, 0, pk); A(rbox(0.076, 0.05, 0.21, 0.012), packD, -0.217, 0.045, 0, pk);          // outer pocket
  for(const s of [-1,1]){ A(rbox(0.006, 0.31, 0.024, 0.002), leather, -0.193, 0.06, 0.125*s, pk); A(rbox(0.012, 0.03, 0.034, 0.003), chrome, -0.2, 0.13, 0.125*s, pk);
    A(rbox(0.11, 0.2, 0.045, 0.014), packM, -0.1, -0.06, 0.175*s, pk); A(rbox(0.116, 0.045, 0.05, 0.01), packD, -0.1, 0.035, 0.176*s, pk); A(rbox(0.018, 0.05, 0.006, 0.002), leather, -0.1, 0.012, 0.2*s, pk); }
  const mat_ = add(C(0.062, 0.42, 16), wool, -0.1, -0.235, 0, pk); mat_.rotation.x = Math.PI/2;                                              // rolled blanket under the sack
  for(const s of [-1,1]){ add(new THREE.CylinderGeometry(0.0645, 0.0645, 0.024, 16), leather, -0.1, -0.235, 0.12*s, pk).rotation.x = Math.PI/2; add(C(0.03, 0.006, 12), woolD, -0.1, -0.235, 0.211*s, pk).rotation.x = Math.PI/2; }
  // climbing rope coil lying over the lid
  for(let i=0;i<5;i++){ const t = add(new THREE.TorusGeometry(0.1 - (i%2)*0.012, 0.011, 7, 24), i === 2 ? ropeD : rope, -0.1, 0.298 + i*0.0145, 0, pk); t.rotation.x = Math.PI/2 + (i%3-1)*0.05; t.scale.set(0.85, 1.3, 1); }
  for(const a of [0, 1]) add(new THREE.TorusGeometry(0.043, 0.008, 6, 14), rope, -0.1, 0.326, a ? 0.119 : -0.119, pk).rotation.y = Math.PI/2 * 0;
  // ice axe strapped to the left of the sack
  rod(pk, V(-0.2, -0.26, -0.168), V(-0.2, 0.34, -0.168), 0.0095, leather, 10); rod(pk, V(-0.2, -0.31, -0.168), V(-0.2, -0.26, -0.168), 0.002, metal, 8, 0.0095);
  extrude([[-0.33,0.31],[-0.29,0.338],[-0.2,0.35],[-0.13,0.35],[-0.1,0.362],[-0.1,0.322],[-0.13,0.33],[-0.2,0.328],[-0.28,0.322]], 0.012, metal, -0.168, pk, 0.002);
  for(const y of [-0.12, 0.16]) A(rbox(0.05, 0.016, 0.04, 0.004), leather, -0.185, y, -0.16, pk);
  // wool gaiters
  for(const s of [-1,1]){ const SH = J[(s > 0 ? 'r_' : 'l_')+'shin']; A(lathe([[0.06,-0.372],[0.064,-0.368],[0.069,-0.3],[0.072,-0.24],[0.0745,-0.18],[0.075,-0.162],[0.068,-0.158]], 18).scale(1.13, 1, 1), wool, 0, 0, 0, SH);
    A(lathe([[0.073,-0.184],[0.0775,-0.182],[0.078,-0.166],[0.073,-0.164]], 18).scale(1.13, 1, 1), leather, 0, 0, 0, SH);
    for(let i=0;i<4;i++) add(C(0.0055, 0.006, 8), chrome, 0.01, -0.21 - i*0.042, (0.0735 - i*0.0022)*s, SH).rotation.x = Math.PI/2; }

  // =====================================================================
  // FOLDING MILITARY BICYCLE: own group, hide it with getObjectByName('bicycle').visible = false
  // =====================================================================
  const BK = new THREE.Group(); BK.name = 'bicycle'; root.add(BK); BK.position.set(BIKE.x, 0, BIKE.z);
  const WR = 0.335, HF = V(0.535, WR, 0), HRr = V(-0.51, WR, 0), BB = V(-0.075, 0.285, 0), ST = V(-0.225, 0.8, 0), HT = V(0.335, 0.88, 0), HB = V(0.372, 0.73, 0);
  const dbl = M(0x55613f, {side:THREE.DoubleSide, flatShading:false});
  function wheel(name, at){ const w = new THREE.Group(); w.name = name; BK.add(w); w.position.copy(at);
    add(new THREE.TorusGeometry(WR - 0.02, 0.02, 10, 44), rub, 0, 0, 0, w); add(new THREE.TorusGeometry(WR - 0.041, 0.0085, 6, 40), chrome, 0, 0, 0, w);
    for(let i=0;i<30;i++){ const a = i/30*Math.PI*2; A(rbox(0.012, 0.004, 0.036, 0.001), rub, Math.cos(a)*(WR-0.002), Math.sin(a)*(WR-0.002), 0, w).rotation.z = a + Math.PI/2; }
    for(let i=0;i<12;i++){ const a = i/12*Math.PI, z = i%2 ? 0.02 : -0.02, b = V(Math.cos(a), Math.sin(a), 0).multiplyScalar(WR-0.045); rod(w, b.clone().setZ(0), b.clone().negate().multiplyScalar(0.05).setZ(z), 0.0016, chrome, 4); rod(w, b.clone().negate().setZ(0), b.clone().multiplyScalar(0.05).setZ(z), 0.0016, chrome, 4); }
    add(C(0.02, 0.075, 14), bikeD, 0, 0, 0, w).rotation.x = Math.PI/2; for(const s of [-1,1]) add(C(0.034, 0.005, 14), chrome, 0, 0, 0.022*s, w).rotation.x = Math.PI/2;
    add(C(0.006, 0.13, 8), chrome, 0, 0, 0, w).rotation.x = Math.PI/2;
    // mudguard with a team-colour tail
    const mg = (a0, a1, m, r) => { const g = new THREE.CylinderGeometry(r, r, 0.058, 20, 1, true, a0*D, (a1-a0)*D); add(g, m, at.x, at.y, 0, BK).rotation.set(-Math.PI/2, 0, 0); };
    return mg; }
  const mgF = wheel('bike_wheel_front', HF), mgR = wheel('bike_wheel_rear', HRr);
  // CylinderGeometry laid on its side: angle 0 = top, 90 = front, 180 = bottom, 270 = back
  mgF(292, 400, dbl, WR+0.018); mgF(255, 292, team2(), WR+0.018); mgR(292, 420, dbl, WR+0.018); mgR(255, 292, team2(), WR+0.018);
  function team2(){ const m = team.clone(); m.side = THREE.DoubleSide; return m; }
  const T = (a, b, r=0.0155, m=bikeG, n=10) => rod(BK, a, b, r, m, n);
  // main frame with a folding hinge in each long tube
  T(BB, ST, 0.016); T(V(-0.205, 0.735, 0), HT.clone().lerp(HB, 0.15), 0.0165); T(BB, HB.clone().lerp(HT, 0.12), 0.0185); T(HB, HT, 0.021);
  add(C(0.026, 0.085, 14), bikeD, BB.x, BB.y, 0, BK).rotation.x = Math.PI/2;
  for(const [a, b, t] of [[V(-0.205,0.735,0), HT.clone().lerp(HB,0.15), 0.42], [BB, HB.clone().lerp(HT,0.12), 0.45]]){ const d = b.clone().sub(a).normalize(), c = a.clone().lerp(b, t);
    for(const k of [-1,1]) T(c.clone().addScaledVector(d, 0.009*k), c.clone().addScaledVector(d, 0.017*k), 0.027, chrome, 14);
    T(c.clone().addScaledVector(d, -0.01), c.clone().addScaledVector(d, 0.01), 0.022, bikeD, 14);
    T(c.clone().add(V(0,0.0,0.024)), c.clone().add(V(0.0,0,0.036)), 0.007, chrome, 8); T(c.clone().add(V(0,0,0.034)), c.clone().addScaledVector(d,-0.075).add(V(0,0,0.03)), 0.005, chrome, 8); }
  for(const s of [-1,1]){ const z = 0.052*s;
    T(V(-0.215,0.76,0.012*s), HRr.clone().setZ(z), 0.0085); T(BB.clone().setZ(0.03*s), HRr.clone().setZ(z), 0.0095);                                    // stays
    T(V(0.392,0.665,0.045*s), V(0.45,0.5,0.05*s), 0.012); T(V(0.45,0.5,0.05*s), HF.clone().setZ(z), 0.0105);                                          // fork blade
    add(C(0.013, 0.012, 8), chrome, HF.x, HF.y, 0.062*s, BK).rotation.x = Math.PI/2; add(C(0.013, 0.012, 8), chrome, HRr.x, HRr.y, 0.062*s, BK).rotation.x = Math.PI/2; }
  A(rbox(0.045, 0.03, 0.12, 0.008), bikeD, 0.389, 0.67, 0, BK); T(HB, V(0.389,0.67,0), 0.017);
  for(const p of [HT, HB]) add(C(0.0265, 0.014, 14), chrome, p.x, p.y, 0, BK).rotation.z = 0.24;
  // saddle on its post: sprung brown leather
  T(ST.clone().lerp(BB, 0.02), V(-0.25, 0.925, 0), 0.012, chrome); add(C(0.021, 0.022, 12), chrome, ST.x, ST.y, 0, BK).rotation.z = 0.28;
  plate([[0.13,0.012],[0.05,0.024],[-0.03,0.055],[-0.09,0.08],[-0.13,0.066],[-0.14,0],[-0.13,-0.066],[-0.09,-0.08],[-0.03,-0.055],[0.05,-0.024],[0.13,-0.012]].map(([x,z]) => [x-0.25, z]), 0.945, 0.985, leather, BK, 0.012);
  A(rbox(0.2, 0.012, 0.03, 0.004), blk, -0.25, 0.938, 0, BK); for(const s of [-1,1]) for(let i=0;i<3;i++) add(new THREE.TorusGeometry(0.014, 0.0035, 5, 12), chrome, -0.345, 0.92 + i*0.0095, 0.045*s, BK).rotation.x = Math.PI/2;
  A(rbox(0.03, 0.01, 0.12, 0.003), blk, -0.345, 0.915, 0, BK); A(rbox(0.1, 0.01, 0.02, 0.003), blk, -0.3, 0.922, 0, BK);
  // stem, handlebar, grips, brake levers, bell
  T(HT, V(0.315, 1.0, 0), 0.012, chrome); T(V(0.315,1.0,0), V(0.335,1.03,0), 0.013, chrome);
  const ga = V(...BIKE.axis).normalize(), gc = V(...BIKE.grip);
  for(const s of [-1,1]){ const f = v => V(v.x, v.y, v.z*s), a0 = f(gc.clone().addScaledVector(ga, -0.075)), a1 = f(gc.clone().addScaledVector(ga, 0.07));
    A(tube([V(0.335,1.03,0), V(0.332,1.03,0.05*s), V(0.31,1.03,0.12*s), a0], 0.0115, 14, 8), chrome, 0, 0, 0, BK); T(a0, a1, 0.0155, rub, 12);
    T(a1.clone().addScaledVector(f(ga.clone()), -0.006), a1.clone().addScaledVector(f(ga.clone()), 0.004), 0.0185, rub, 12);
    const lv = f(gc.clone().addScaledVector(ga, -0.088)); A(rbox(0.03, 0.022, 0.02, 0.004), gunD, lv.x + 0.012, lv.y - 0.004, lv.z, BK);
    A(tube([lv.clone().add(V(0.02,-0.006,0)), lv.clone().add(V(0.05,-0.022,0.03*s)), a1.clone().add(V(0.058,-0.03,-0.01*s))], 0.0045, 10, 6), chrome, 0, 0, 0, BK);
    A(tube([lv.clone().add(V(0.02,0,0)), V(0.40,1.0,0.09*s), V(0.41,0.88,0.035*s), s > 0 ? V(0.4,0.69,0.02) : V(0.31,0.8,-0.018)], 0.003, 16, 5), blk, 0, 0, 0, BK); }
  add(ell(0.022, 0.016, 0.022, 12, 8), chrome, 0.318, 1.052, 0.09, BK);
  // cranks, chainring, chain, pedals, rear sprocket
  const cr = V(BB.x, BB.y, 0.05); add(new THREE.TorusGeometry(0.082, 0.006, 6, 28), chrome, cr.x, cr.y, cr.z, BK);
  for(let i=0;i<5;i++){ const a = i*72*D; rod(BK, cr, cr.clone().add(V(Math.cos(a)*0.08, Math.sin(a)*0.08, 0)), 0.006, chrome, 6); }
  for(const s of [-1,1]){ const d = V(0.92, -0.38, 0).multiplyScalar(0.165*s), a = V(BB.x, BB.y, 0.066*s), e = a.clone().add(d).setZ(0.075*s);
    T(BB, a, 0.01, chrome); T(a, e, 0.0095, chrome); T(e, e.clone().add(V(0,0,0.09*s)), 0.006, chrome, 8);
    for(const k of [-1,1]) A(rbox(0.022, 0.024, 0.075, 0.004), rub, e.x + 0.026*k, e.y, e.z + 0.05*s, BK); A(rbox(0.07, 0.008, 0.012, 0.002), chrome, e.x, e.y, e.z + 0.05*s, BK); A(rbox(0.07, 0.008, 0.008, 0.002), chrome, e.x, e.y, e.z + 0.084*s, BK); }
  add(C(0.036, 0.018, 16), gunD, HRr.x, HRr.y, 0.046, BK).rotation.x = Math.PI/2;
  T(V(cr.x, cr.y+0.082, 0.05), V(HRr.x, HRr.y+0.036, 0.05), 0.004, gunD, 5); T(V(cr.x, cr.y-0.082, 0.05), V(HRr.x, HRr.y-0.036, 0.05), 0.004, gunD, 5);
  // side stand
  T(V(-0.13,0.29,-0.03), V(-0.2,0.012,-0.2), 0.008, chrome); T(V(-0.13,0.29,-0.032), V(-0.1,0.285,0), 0.009, chrome); A(rbox(0.05, 0.012, 0.03, 0.004), rub, -0.2, 0.0065, -0.2, BK);
  // racks: tubular platforms with struts to the axles
  const rack = (x0, x1, y, hub) => { for(const s of [-1,1]){ T(V(x0,y,0.062*s), V(x1,y,0.062*s), 0.0065, bikeD, 8); T(V(x0+(x1-x0)*0.3,y,0.062*s), hub.clone().setZ(0.066*s), 0.0055, bikeD, 8); T(V(x0+(x1-x0)*0.8,y,0.062*s), hub.clone().setZ(0.066*s), 0.0055, bikeD, 8); }
    for(let i=0;i<4;i++) T(V(x0+(x1-x0)*i/3,y,-0.062), V(x0+(x1-x0)*i/3,y,0.062), 0.006, bikeD, 8); };
  rack(-0.72, -0.27, 0.725, HRr); T(V(-0.27,0.725,0), V(-0.21,0.74,0), 0.008, bikeD); rack(0.43, 0.74, 0.725, HF); T(V(0.43,0.725,0), V(0.372,0.73,0), 0.008, bikeD);
  // rear: canvas panniers with a team stripe, blanket roll on top
  for(const s of [-1,1]){ const z = 0.132*s; A(rbox(0.32, 0.3, 0.11, 0.02), packM, -0.51, 0.56, z, BK); A(rbox(0.33, 0.1, 0.122, 0.014), packD, -0.51, 0.69, z, BK);
    A(rbox(0.325, 0.034, 0.006, 0.002), team, -0.51, 0.545, z + 0.055*s, BK);
    for(const x of [-0.61, -0.41]){ A(rbox(0.02, 0.17, 0.006, 0.002), leather, x, 0.62, z + 0.062*s, BK); A(rbox(0.028, 0.024, 0.008, 0.002), chrome, x, 0.6, z + 0.066*s, BK); } }
  const br = add(C(0.07, 0.36, 18), wool, -0.5, 0.805, 0, BK); br.rotation.x = Math.PI/2; for(const s of [-1,1]){ add(C(0.0725, 0.022, 18), leather, -0.5, 0.805, 0.1*s, BK).rotation.x = Math.PI/2; add(C(0.036, 0.004, 14), woolD, -0.5, 0.805, 0.181*s, BK).rotation.x = Math.PI/2; }
  // front: deep steel helmet strapped to the rack over a folded cape, lamp below
  A(rbox(0.27, 0.06, 0.24, 0.02), packD, 0.585, 0.76, 0, BK);
  const hel = new THREE.Group(); BK.add(hel); hel.position.set(0.59, 0.785, 0);
  A(lathe([[0.155,0.0],[0.16,0.004],[0.145,0.028],[0.134,0.06],[0.125,0.1],[0.1,0.137],[0.058,0.158],[0,0.164]], 28).scale(1, 1, 0.88), wool, 0, 0, 0, hel);
  A(lathe([[0.146,0.031],[0.1435,0.044],[0.139,0.047],[0.14,0.03]], 28).scale(1.012, 1, 0.892), team, 0, 0, 0, hel);
  for(const x of [-0.045, 0.05]){ const p = []; const pr = [[0.162,0.0],[0.148,0.028],[0.137,0.06],[0.128,0.1],[0.103,0.139],[0.06,0.161]]; const q = pr.map(([rr,yy]) => V(x, yy, 0.88*Math.sqrt(rr*rr - x*x) + 0.002)); p.push(...q, V(x, 0.164, 0), ...q.slice().reverse().map(v => V(v.x, v.y, -v.z))); for(let i=0;i<p.length-1;i++) strap(hel, p[i], p[i+1], 0.02, 0.005, leather, p[i].clone().add(p[i+1]).multiplyScalar(0.5).sub(V(x,0,0)), 0.008); }
  A(rbox(0.05, 0.02, 0.025, 0.004), gunD, 0.755, 0.7, 0, BK); const lm = add(C(0.034, 0.055, 16, 0.022), gunD, 0.785, 0.7, 0, BK); lm.rotation.z = Math.PI/2; add(C(0.03, 0.004, 16), M(0xf0ead2, {roughness:0.3}), 0.8135, 0.7, 0, BK).rotation.z = Math.PI/2;
  A(rbox(0.02, 0.035, 0.05, 0.004), mats.red, -0.735, 0.71, 0, BK);
  // frame bag and tyre pump
  extrude([[-0.17,0.712],[0.05,0.765],[0.05,0.71],[-0.04,0.62],[-0.17,0.6]], 0.05, leather, 0, BK, 0.008); A(rbox(0.03, 0.06, 0.056, 0.004), leatherD, -0.06, 0.715, 0, BK);
  T(V(-0.09,0.41,0.024), V(-0.17,0.68,0.024), 0.01, chrome, 10);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
