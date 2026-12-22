// North Korean light-infantry sniper-scout: crawling prone under a scrim net cape, long rifle held off the ground.
// Same jointed body as the US Marine base, posed face down. Axes: +X front (head end), +Y up, +Z his right.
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

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.152, 0);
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
  // body attitude: flat on his belly, chest just lifted, head craned up to see ahead
  J.hips.rotation.set(0, 0, -89*D);
  J.spine.rotation.set(0, 0, 7*D);
  J.chest.rotation.set(0, 0, 11*D);
  J.neck.rotation.set(0, 0, 30*D);
  J.head.rotation.set(0, 10*D, 31*D, 'ZYX');
  J.l_clavicle.rotation.set(0, 0, 4*D);
  J.r_clavicle.rotation.set(0, 0, 2*D);
  // left leg trails, turned out so the inside of the boot lies on the ground; right knee is drawn up to push
  ik2(J.l_thigh, J.l_shin, V(-0.838, 0.062, -0.215), V(0.0, -0.06, -1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.300, 0.062, 0.440), V(0.6, 0.0, 0.8), LTH, LSH, -1);
  const lay = (o, x, z, up) => { const X = V(x, 0, z).normalize(), Z = V(0, up, 0), Y = new THREE.Vector3().crossVectors(Z, X); setWQ(o, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z))); };
  lay(J.l_foot, -0.56, -0.83, -1); lay(J.r_foot, -0.376, 0.927, 1);                 // boots lie flat on their inner edges
  J.r_toes.rotation.z = 12*D;
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s < 0){ ['index','middle','ring','pinky'].forEach((f, i) => { J[p+f].rotation.set(-(6+i*3)*D, 0, (9-i*6)*D); J[p+f+'2'].rotation.set(-(10+i*4)*D, 0, 0); });
      J.l_thumb.rotation.set(-8*D, 0, 46*D, 'ZXY'); J.l_thumb2.rotation.set(-6*D, 0, -14*D); continue; }   // left hand spread flat on the ground
    if(s > 0) J.r_index.rotation.set(9*D, 0, 27*D);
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
  // arm IK that lowers the elbow until it rests on the ground (elbow joint at height yE)
  function ikElbow(up, lo, W, side, yE){
    let a = -20*D, b = 80*D; const E = new THREE.Vector3();
    for(let i=0;i<24;i++){ const m = (a+b)/2; ik2(up, lo, W, V(-0.15, -Math.sin(m), side*Math.cos(m)), LUA, LFA, 1); lo.getWorldPosition(E); if(E.y > yE) a = m; else b = m; }
  }
  // rifle carried level just off the ground, butt in front of the right shoulder
  const B = J.chest.localToWorld(V(0.070, 0.262, 0.150));
  const qR = qEuler(-4*D, 9*D, 1.5*D, 'YZX');
  const org = B.clone().sub(V(-0.262, -0.05, 0).applyQuaternion(qR)); org.y = 0.212;
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ikElbow(J.r_upperarm, J.r_forearm, rp, 1, 0.053);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  // left hand reaches ahead, palm on the ground
  const f = V(0.985, -0.07, 0.14).normalize(), Zp = V(0, -1, 0); Zp.addScaledVector(f, -Zp.dot(f)).normalize();
  const Yh = f.clone().negate(), Xh = new THREE.Vector3().crossVectors(Yh, Zp);
  const LS = new THREE.Vector3(); J.l_upperarm.getWorldPosition(LS);
  ikElbow(J.l_upperarm, J.l_forearm, V(LS.x + 0.435, 0.046, LS.z - 0.035), -1, 0.053);
  setWQ(J.l_hand, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xh, Yh, Zp))); root.updateMatrixWorld(true);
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
  id:'kp-sof', name:'North Korean Sniper-Scout', nation:'North Korea',
  role:'Light infantry sniper-scout crawling under a net cape',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own pattern: soft-edged leaf blotches with small dark flecks. net = open mesh with holes
  function blotch(seed, base, cols, preview, net){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    if(!net){ g.fillStyle = base; g.fillRect(0,0,n,n); }
    else { g.strokeStyle = base; g.lineWidth = 3.2; const q = 16; for(let i=-n;i<2*n;i+=q){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+n,n); g.moveTo(i,0); g.lineTo(i-n,n); g.stroke(); } }
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, rot = r()*Math.PI, P = [];
        for(let i=0;i<9;i++){ const a = i/9*Math.PI*2, q = size*(0.5+r()*0.65), x = Math.cos(a)*q*1.5, y = Math.sin(a)*q*0.75; P.push([x*Math.cos(rot)-y*Math.sin(rot), x*Math.sin(rot)+y*Math.cos(rot)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); P.forEach(([x,y],i) => i ? g.lineTo(cx+x+ox, cy+y+oy) : g.moveTo(cx+x+ox, cy+y+oy)); g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, Object.assign({map:t, vertexColors:true, flatShading:false}, net ? {alphaTest:0.5, side:THREE.DoubleSide} : {})); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = blotch(5, '#7f7c56', [['#5d6a3e', 20, 26], ['#6a5238', 14, 20], ['#a09470', 14, 13], ['#353a27', 26, 7]], '#6f7049');
  const cover = blotch(9, '#78744a', [['#55623a', 22, 22], ['#8f8258', 20, 16], ['#5b4a32', 14, 16]], '#6d6c44');
  const netM = blotch(12, '#6b6a47', [['#5f6d3d', 26, 19], ['#93875a', 22, 15], ['#64503a', 18, 15], ['#7f8a52', 14, 11]], '#6d6c44', true);
  const garn = [paint(0x66743f, sm({side:THREE.DoubleSide})), paint(0x9d9160, sm({side:THREE.DoubleSide})), paint(0x6d5539, sm({side:THREE.DoubleSide})), paint(0x84904f, sm({side:THREE.DoubleSide})), paint(0xb3a676, sm({side:THREE.DoubleSide}))];
  const coy = paint(0x6b6a45, sm()), coyD = paint(0x55543a, sm()), web = paint(0x7a7350, sm());
  const tanM = paint(0x9c8f66, sm()), od = paint(0x5c5f3f, sm());
  const skin = paint(0xc99a72, sm({roughness:0.78})), skinD = paint(0xa5714f, sm()), brow = M(0x1d1a18, sm());
  const pntG = paint(0x4f5d38, sm()), pntB = paint(0x57432e, sm());
  const glove = paint(0x5a5a40, sm()), gloveD = paint(0x47462f, sm());
  const bootM = paint(0x4d463b, sm()), bootD = paint(0x3a352d, sm()), sole = M(0x2a2622, sm()), lace = M(0x6a5d48, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x35383a, sm({roughness:0.5})), gunD = M(0x222425, sm({roughness:0.6}));
  const wood = paint(0x9a6238, sm({roughness:0.6})), woodD = paint(0x74452a, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x6d7174, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const eyeW = M(0xe6e0d6, sm({roughness:0.4})), iris = M(0x2a1a12, sm({roughness:0.3}));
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

  A(C(0.180, 0.012, 24).scale(0.7, 1, 1), uni, -0.004, -0.070, 0, H);                 // closes the open blouse hem, seen from behind when prone
  // belt with kit carried round the back: canteen, two pouches, bayonet; rolled poncho across the seat
  A(lathe([[0.170,0.040],[0.180,0.044],[0.180,0.082],[0.170,0.086]], 24).scale(0.7, 1, 1), coyD, -0.004, 0, 0, H);
  const roll = (z0, z1, r, m) => rod(H, V(-0.150, 0.012, z0), V(-0.150, 0.012, z1), r, m, 14);
  roll(-0.135, 0.135, 0.046, coy); for(const s of [-1,1]){ roll(0.128*s, 0.146*s, 0.036, coyD); roll(0.062*s, 0.090*s, 0.0495, team); A(rbox(0.05, 0.022, 0.028, 0.004), web, -0.118, 0.055, 0.076*s, H); }
  { const c = A(capsule(0.05, 0.046, 0.05, 14).scale(0.7, 1, 1), od, -0.075, 0.03, -0.172, H); c.rotation.x = 0.1; add(C(0.017, 0.022, 10), blk, -0.075, 0.084, -0.176, H); A(rbox(0.074, 0.014, 0.104, 0.004), web, -0.075, 0.02, -0.172, H); }
  A(rbox(0.06, 0.085, 0.05, 0.01), coy, -0.075, 0.015, 0.172, H); A(rbox(0.064, 0.028, 0.054, 0.006), coyD, -0.075, 0.05, 0.172, H);
  A(rbox(0.045, 0.075, 0.045, 0.01), coy, -0.015, 0.02, 0.186, H); A(rbox(0.049, 0.026, 0.049, 0.006), coyD, -0.015, 0.05, 0.186, H);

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

  // ---------- light webbing: flat chest band, side magazine pouches, H-straps on the back ----------
  plate(crescent(0.098, 0.150, 0.110, 0.168, -179, 179, 30), -0.075, -0.030, coyD, CH, 0.003);
  for(const s of [-1,1]){
    for(const th of [84, 104, 124]){ onEll(A(rbox(0.040, 0.105, 0.052, 0.008), coy, 0, 0, 0, CH), 0.118, 0.179, s*th, -0.040, 0.016); onEll(A(rbox(0.045, 0.032, 0.056, 0.006), coyD, 0, 0, 0, CH), 0.118, 0.179, s*th, 0.004, 0.018);
      onEll(A(rbox(0.005, 0.024, 0.014, 0.002), web, 0, 0, 0, CH), 0.118, 0.179, s*th, -0.014, 0.042); }
    strapPath(CH, [V(-0.122, -0.04, 0.060*s), V(-0.122, 0.09, 0.072*s), V(-0.108, 0.19, 0.082*s), V(-0.045, 0.262, 0.088*s), V(0.050, 0.255, 0.088*s), V(0.106, 0.17, 0.080*s), V(0.103, 0.06, 0.076*s), V(0.099, 0.0, 0.074*s), V(0.097, -0.05, 0.072*s)], 0.036, 0.006, web, V(0, 0.1, 0.05*s));
  }
  A(rbox(0.018, 0.034, 0.17, 0.004), web, -0.126, 0.10, 0, CH);
  // small radio high on the left of the back, aerial lying along the shoulder
  A(rbox(0.040, 0.095, 0.060, 0.007), gunD, -0.140, 0.045, -0.055, CH); add(C(0.007, 0.018, 8), blk, -0.140, 0.100, -0.040, CH);


  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.060,-0.035],[0.057,0.02],[0.055,0.07],[0.055,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  // knotted scrim scarf round the neck
  for(const [y, r, t, m] of [[0.0, 0.070, 0.020, cover], [0.026, 0.067, 0.017, coy], [0.048, 0.064, 0.013, cover]]){ const q = A(new THREE.TorusGeometry(r, t, 8, 20), m, 0.0, y, 0, NK); q.rotation.set(Math.PI/2, 0.10, 0); }
  const HD = J.head;
  A(ell(0.096, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.066, 20, 14), skin, 0.022, 0.036, 0, HD);                   // lower face
  A(ell(0.024, 0.019, 0.028, 12, 8), skin, 0.078, -0.006, 0, HD);                   // chin
  A(ell(0.030, 0.014, 0.064, 14, 8), skin, 0.080, 0.103, 0, HD);                    // brow ridge
  A(ell(0.016, 0.024, 0.010, 10, 8), skin, 0.096, 0.062, 0, HD).rotation.z = -0.3;  // nose
  A(ell(0.011, 0.010, 0.016, 10, 8), skin, 0.106, 0.046, 0, HD);
  A(rbox(0.006, 0.005, 0.036, 0.002), skinD, 0.0925, 0.018, 0, HD); A(rbox(0.006, 0.005, 0.026, 0.002), skinD, 0.091, 0.011, 0, HD); // mouth
  for(const s of [-1,1]){
    A(ell(0.010, 0.0075, 0.0145, 12, 8), eyeW, 0.0905, 0.083, 0.031*s, HD); A(ell(0.0045, 0.0065, 0.0065, 10, 8), iris, 0.0985, 0.083, 0.030*s, HD);
    A(ell(0.0115, 0.0045, 0.0175, 12, 8), skinD, 0.0915, 0.0905, 0.0315*s, HD).rotation.x = -0.12*s; A(ell(0.0105, 0.003, 0.0155, 12, 8), skinD, 0.0905, 0.0755, 0.031*s, HD);
    A(rbox(0.009, 0.006, 0.031, 0.002), brow, 0.103, 0.104, 0.032*s, HD).rotation.set(-0.10*s, 0.42*s, 0);
    A(ell(0.017, 0.030, 0.009, 10, 8), skin, -0.006, 0.072, 0.080*s, HD);
    // grease-paint bars across cheek and jaw, lying on the skin
    [[pntG, 0.050, 56], [pntB, 0.026, 68], [pntG, 0.004, 50]].forEach(([m, y, az]) => { const v = Math.sqrt(1 - Math.pow((y-0.036)/0.074, 2)), a = az*D;
      const pt = V(0.022 + 0.0715*v*Math.cos(a), y, 0.0655*v*Math.sin(a)*s), nn = V(Math.cos(a)/0.072, (y-0.036)/0.0055*0.07, Math.sin(a)*s/0.066).normalize();
      const q = A(ell(0.0045, 0.0085, 0.024, 10, 8), m, pt.x, pt.y, pt.z, HD); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(nn, V(0,1,0).addScaledVector(nn, -nn.y).normalize(), new THREE.Vector3().crossVectors(nn, V(0,1,0)).normalize())); });
  }
  A(ell(0.024, 0.006, 0.046, 12, 8), pntB, 0.083, 0.117, 0, HD);                    // paint on the forehead
  // ---------- soft field cap peak under a deep scrim hood ----------
  const hc = V(0.000, 0.100, 0), ha = 0.128, hb = 0.132, hcz = 0.108;
  const thMax = ph => 1.92 - 0.62*Math.pow(Math.max(0, Math.cos(ph)), 1.5) + 0.36*Math.max(0, -Math.cos(ph)) + 0.05*Math.sin(ph*7);
  const lump = (ph, th) => 1 + 0.022*Math.sin(ph*5+th*4) + 0.016*Math.sin(ph*9-th*6);
  const hpt = (ph, th, k=1) => { const q = k*lump(ph, th); return V(hc.x + ha*q*Math.sin(th)*Math.cos(ph), hc.y + hb*q*Math.cos(th), hc.z + hcz*q*Math.sin(Math.min(th, 1.75))*Math.sin(ph)); };
  function shell(k){
    const nP = 44, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*thMax(ph), p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x-hc.x, p.y-hc.y, p.z-hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1)), cvM, hc.x, hc.y, hc.z, HD); add(cuv(shell(1.05), 3.2), netM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.02)); }
  add(tube(rimPts, 0.0065, 72, 6, true), coyD, 0, 0, 0, HD);
  { const pk = plate([[0.095,0.074],[0.135,0.062],[0.160,0.032],[0.166,0],[0.160,-0.032],[0.135,-0.062],[0.095,-0.074]], 0, 0.009, coyD, HD, 0.002); pk.position.set(0, 0.128, 0); pk.rotation.z = -0.10; }
  // team-colour band round the hood
  for(const th of [0.93, 1.00, 1.07]){ const pts = []; for(let j=0;j<44;j++) pts.push(hpt(j/44*Math.PI*2, th, 1.045)); add(tube(pts, 0.0062, 66, 6, true), team, 0, 0, 0, HD); }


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
      A(capsule(l2, r*0.95, r*0.85, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.6, l1*0.55, 0.004, 0.0015), gloveD, 0, -l1*0.5, r*0.85*s, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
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
    A(ell(0.020, 0.068, 0.046, 14, 10), coyD, 0.049, -0.025, 0, SH);                    // sewn knee patch
    A(new THREE.CylinderGeometry(0.0625, 0.060, 0.016, 16).scale(1, 1, 0.95), web, 0, -0.10, 0, SH);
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
  // LONG SNIPER RIFLE (skeleton stock, slim barrel), parented to the right hand through the 'rifle' joint
  // =====================================================================
  const R = J.rifle, bar = (x0, x1, y, r, m, n=12, r2) => { const q = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), m, (x0+x1)/2, y, 0, R); q.rotation.z = -Math.PI/2; return q; };
  extrude([[-0.030,0.012],[-0.010,0.026],[0.215,0.026],[0.232,0.014],[0.232,-0.030],[0.205,-0.048],[0.000,-0.048],[-0.030,-0.028]], 0.030, gun, 0, R, 0.004);
  bar(-0.005, 0.215, 0.022, 0.0145, gunD, 14);                                        // rounded receiver cover
  for(let i=0;i<4;i++) A(rbox(0.005, 0.006, 0.026, 0.001), gun, 0.02+i*0.02, 0.0345, 0, R);
  extrude([[0.108,-0.044],[0.190,-0.044],[0.203,-0.118],[0.122,-0.126]], 0.026, gunD, 0, R, 0.004);     // short curved magazine
  for(const k of [0,1]) A(rbox(0.066, 0.004, 0.028, 0.001), gun, 0.152+k*0.005, -0.072-k*0.022, 0, R).rotation.z = 0.08;
  extrude([[0.022,-0.044],[0.066,-0.044],[0.056,-0.08],[0.038,-0.158],[-0.006,-0.158],[0.004,-0.12],[0.012,-0.08]], 0.030, wood, 0, R, 0.006);  // grip
  A(rbox(0.058, 0.005, 0.012, 0.002), gun, 0.082, -0.082, 0, R); A(rbox(0.005, 0.036, 0.010, 0.002), gun, 0.110, -0.064, 0, R); A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.076, -0.062, 0, R).rotation.z = 0.2;
  // open-frame stock: top rail, lower rail back to the grip foot, butt
  extrude([[-0.020,0.006],[-0.245,-0.006],[-0.245,-0.036],[-0.020,-0.034]], 0.032, wood, 0, R, 0.006);
  extrude([[0.002,-0.128],[-0.010,-0.156],[-0.245,-0.132],[-0.245,-0.106]], 0.028, wood, 0, R, 0.006);
  extrude([[-0.200,-0.008],[-0.252,-0.006],[-0.256,-0.134],[-0.214,-0.132]], 0.036, woodD, 0, R, 0.006);
  A(rbox(0.012, 0.132, 0.036, 0.005), rub, -0.259, -0.070, 0, R); A(rbox(0.120, 0.022, 0.040, 0.008), coyD, -0.135, 0.004, 0, R);
  for(const x of [-0.175, -0.095]) A(rbox(0.012, 0.046, 0.038, 0.003), web, x, -0.012, 0, R);
  // selector lever, charging handle, scope rail on the left
  A(rbox(0.080, 0.012, 0.004, 0.0015), gunD, 0.085, -0.012, 0.0165, R).rotation.z = 0.12; add(C(0.006, 0.006, 8), metal, 0.045, -0.018, 0.017, R).rotation.x = Math.PI/2;
  rod(R, V(0.165, 0.010, 0.012), V(0.165, 0.012, 0.042), 0.0055, metal, 8); A(rbox(0.055, 0.014, 0.004, 0.001), blk, 0.140, 0.010, 0.0155, R);
  // two-piece vented wooden handguard
  extrude([[0.232,0.022],[0.480,0.018],[0.480,-0.026],[0.232,-0.036]], 0.040, wood, 0, R, 0.007);
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.030, 0.009, 0.003, 0.001), blk, 0.285+i*0.050, 0.004, 0.0200*s, R);
  A(rbox(0.012, 0.054, 0.044, 0.003), gun, 0.236, -0.006, 0, R); A(rbox(0.014, 0.050, 0.042, 0.003), gun, 0.484, -0.004, 0, R);
  // barrel, gas tube and block, front sight, long slotted flash hider
  bar(0.480, 0.860, 0.0, 0.0105, gun, 12, 0.0085); bar(0.480, 0.640, 0.020, 0.0065, gunD, 8);
  A(rbox(0.052, 0.040, 0.022, 0.003), gun, 0.630, 0.010, 0, R); A(rbox(0.020, 0.030, 0.018, 0.003), gun, 0.800, 0.014, 0, R); A(rbox(0.004, 0.020, 0.004, 0.001), gunD, 0.800, 0.036, 0, R);
  for(const s of [-1,1]) A(rbox(0.014, 0.024, 0.003, 0.001), gun, 0.800, 0.038, 0.0085*s, R);
  bar(0.855, 0.950, 0.0, 0.0130, gunD, 12, 0.0145); for(let i=0;i<5;i++){ const a = i*Math.PI*0.4; A(rbox(0.055, 0.005, 0.003, 0.001), blk, 0.908, Math.cos(a)*0.0138, Math.sin(a)*0.0138, R).rotation.x = a; }
  // telescopic sight on a left-side bracket, rubber eyecup and sunshade
  A(rbox(0.080, 0.034, 0.008, 0.002), gun, 0.090, 0.006, -0.018, R); A(rbox(0.050, 0.050, 0.010, 0.003), gun, 0.090, 0.040, -0.020, R); A(rbox(0.060, 0.018, 0.026, 0.003), gun, 0.090, 0.056, -0.010, R);
  const sy = 0.080; bar(-0.010, 0.170, sy, 0.0165, gun, 16); bar(0.160, 0.215, sy, 0.0170, gun, 16, 0.0235); bar(0.213, 0.262, sy, 0.0235, gunD, 16); bar(0.2615, 0.2635, sy, 0.0195, glassM, 14);
  bar(-0.045, -0.005, sy, 0.0200, gun, 16); bar(-0.085, -0.040, sy, 0.0225, rub, 16, 0.0190); bar(-0.087, -0.084, sy, 0.0165, glassM, 14);
  add(C(0.011, 0.020, 12), gunD, 0.095, sy+0.024, 0, R); add(C(0.011, 0.018, 12), gunD, 0.095, sy, 0.023, R).rotation.x = Math.PI/2; A(rbox(0.036, 0.018, 0.018, 0.003), gunD, 0.045, sy-0.016, -0.014, R);
  // burlap windings and scrim tied round handguard, barrel and scope
  { let s = 77; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    for(const [x0, n, rad, y] of [[0.505, 8, 0.0155, 0.005], [0.690, 7, 0.0115, 0], [0.225, 3, 0.0245, sy], [0.020, 3, 0.0180, sy]]) for(let i=0;i<n;i++){ const q = A(new THREE.TorusGeometry(rad, 0.0045, 5, 12), garn[(i*2+n)%5], x0+i*0.0085, y, 0, R); q.rotation.set(0, Math.PI/2 + (r()-0.5)*0.35, 0); }
    for(let i=0;i<16;i++){ const x = i < 10 ? 0.270+r()*0.20 : 0.510+r()*0.22, side = r() < 0.5 ? -1 : 1, on = i < 10 ? [0.021, 0.020] : [0.016, 0.012];
      const q = A(rbox(0.012, 0.045+r()*0.03, 0.002, 0.0008), garn[i%5], x, on[0]*0.3, on[1]*side*1.02, R); q.rotation.set(side*(-0.15-r()*0.3), 0, (r()-0.5)*1.4); }
    for(const x of [0.300, 0.400]) A(rbox(0.024, 0.052, 0.048, 0.006), garn[x > 0.35 ? 2 : 0], x, -0.007, 0, R); }
  // sling hanging along the left side
  strapPath(R, [V(0.470,-0.026,-0.014), V(0.400,-0.060,-0.040), V(0.270,-0.098,-0.058), V(0.110,-0.120,-0.064), V(-0.060,-0.122,-0.052), V(-0.180,-0.116,-0.030), V(-0.225,-0.112,-0.014)], 0.026, 0.004, web, V(0.1, 0.1, 0.1));
  A(rbox(0.018, 0.012, 0.034, 0.003), metal, 0.470, -0.030, 0, R);


  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.10,1.12], spine:[1.14,1.12], chest:[1.16,1.14], neck:[1.1,1.1], clavicle:[1.15,1.45],
    upperarm:[1.14,1.14], forearm:[1.10,1.10], thigh:[1.12,1.12], shin:[1.08,1.08], foot:[1.05,1.08], toes:[1.05,1.08]};   // lean build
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
  // NET CAPE: a cloth surface dropped over the finished body (height map of the body, then relaxed),
  // tied on at the shoulders and carried by the chest bone; scrim strips and dry grass knotted into it
  // =====================================================================
  {
    root.updateMatrixWorld(true);
    const c0 = new THREE.Vector3(); CH.getWorldPosition(c0);
    const X0 = c0.x - 0.40, X1 = c0.x + 0.255, NX = 36, NZ = 40, ZW = 0.44, dx = (X1-X0)/NX, dz = 2*ZW/NZ, id = (i,j) => i*(NZ+1)+j;
    const body = new Float32Array((NX+1)*(NZ+1)), v = new THREE.Vector3();
    const top = n => { const o = J[n]; o.children.forEach(m => { if(!m.isMesh) return; const p = m.geometry.attributes.position;
      for(let k=0;k<p.count;k++){ v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld); const fi = (v.x-X0)/dx, fj = (v.z+ZW)/dz;
        for(let i=Math.max(0,Math.floor(fi)-1); i<=Math.min(NX,Math.ceil(fi)+1); i++) for(let j=Math.max(0,Math.floor(fj)-1); j<=Math.min(NZ,Math.ceil(fj)+1); j++) if(v.y > body[id(i,j)]) body[id(i,j)] = v.y; } }); };
    ['hips','spine','chest','l_clavicle','r_clavicle','l_upperarm','r_upperarm','l_thigh','r_thigh'].forEach(top);
    let h = body.map(y => Math.max(0.012, y + 0.012));
    for(let it=0; it<70; it++){ const n = h.slice(); for(let i=0;i<=NX;i++) for(let j=0;j<=NZ;j++){ let s = 0, w = 0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const ii = i+a, jj = j+b; if(ii<0||jj<0||ii>NX||jj>NZ) continue; s += h[id(ii,jj)]; w++; }
      n[id(i,j)] = Math.max(0.012, body[id(i,j)] + 0.012, s/w - 0.0035); } h = n; }
    // outline: narrow at the neck, over the shoulders (arm bands stay clear), ragged hem over the seat
    const half = u => { const w = [[0,0.20],[0.12,0.27],[0.45,0.285],[0.72,0.285],[0.86,0.25],[1,0.12]]; for(let k=0;k<w.length-1;k++) if(u <= w[k+1][0]){ const t = (u-w[k][0])/(w[k+1][0]-w[k][0]); return w[k][1] + (w[k+1][1]-w[k][1])*t; } return 0.12; };
    const H2 = (x, z) => { const fi = Math.min(NX-0.001, Math.max(0, (x-X0)/dx)), fj = Math.min(NZ-0.001, Math.max(0, (z+ZW)/dz)), i = Math.floor(fi), j = Math.floor(fj), a = fi-i, b = fj-j;
      return (h[id(i,j)]*(1-a)+h[id(i+1,j)]*a)*(1-b) + (h[id(i,j+1)]*(1-a)+h[id(i+1,j+1)]*a)*b; };
    const NU = 40, NV = 40, pos = [], uv = [], idx = [], P = (u, t) => { const hem = u < 0.001 ? 0.022*Math.sin(t*23)+0.012*Math.sin(t*41) : 0, x = X0 + (X1-X0)*u + hem, z = half(u)*t*(1+0.035*Math.sin(u*37+(t>0?2:0))*Math.abs(t)); return V(x, H2(x, z), z); };
    for(let i=0;i<=NU;i++) for(let j=0;j<=NV;j++){ const p = P(i/NU, j/NV*2-1); pos.push(p.x, p.y + 0.0025*Math.sin(p.x*70+p.z*50), p.z); uv.push(p.x*3.1, (p.z + Math.sign(p.z)*Math.max(0, 0.25-p.y)*0.5)*3.1); }
    for(let i=0;i<NU;i++) for(let j=0;j<NV;j++){ const a = i*(NV+1)+j, b = a+1, c = a+NV+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const hang = m => { root.updateMatrixWorld(true); CH.attach(m); return m; };
    hang(add(g, netM)).name = 'cape';
    let s = 4242; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const nrm = (x, z) => V(-(H2(x+0.02,z)-H2(x-0.02,z))/0.04, 1, -(H2(x,z+0.02)-H2(x,z-0.02))/0.04).normalize();
    for(let k=0;k<150;k++){
      const u = 0.02 + r()*0.95, t = (r()*2-1)*0.96, p = P(u, t), n = nrm(p.x, p.z), yaw = r()*Math.PI*2, grass = k%4 === 3;
      const T = V(Math.cos(yaw), 0, Math.sin(yaw)); T.addScaledVector(n, -T.dot(n)).normalize();
      if(grass){ const dir = n.clone().multiplyScalar(0.55).add(T).normalize(), L = 0.055+r()*0.05; rod(root, p.clone().addScaledVector(n, -0.004), p.clone().addScaledVector(dir, L), 0.0028, garn[r()<0.5?1:4], 4, 0.0006); hang(root.children[root.children.length-1]); continue; }
      const L = 0.045+r()*0.055, W = 0.012+r()*0.012, lift = 0.10+r()*0.35, dir = T.clone().addScaledVector(n, lift).normalize(), B = new THREE.Vector3().crossVectors(dir, n).normalize(), N2 = new THREE.Vector3().crossVectors(B, dir);
      const q = add(rbox(L, 0.0022, W, 0.0008), garn[Math.floor(r()*5)]); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, N2, B)); q.position.copy(p).addScaledVector(dir, L*0.42).addScaledVector(n, 0.001); hang(q);
    }
    // the same scrim on the hood, kept clear of the face and the team band
    for(let k=0;k<44;k++){ const ph = (28 + r()*304)*D, th = k%3 === 0 ? 0.12+r()*0.55 : 1.20+r()*0.55; if(Math.cos(ph) > 0.55 && th > 0.9) continue;
      const p = hpt(ph, Math.min(th, thMax(ph)-0.06), 1.04), n = p.clone().sub(hc).normalize(), dn = V(-0.45, -1, (r()-0.5)*1.2); dn.addScaledVector(n, -dn.dot(n)).normalize(); const dir = dn.addScaledVector(n, 0.22).normalize();
      const L = 0.04+r()*0.035, B = new THREE.Vector3().crossVectors(dir, n).normalize(), q = add(rbox(L, 0.0022, 0.012+r()*0.010, 0.0008), garn[k%5], 0, 0, 0, HD);
      q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, new THREE.Vector3().crossVectors(B, dir), B)); q.position.copy(p).addScaledVector(dir, L*0.42); }
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
