// US Exo Trooper 2045: near-future heavy rifleman in a load-bearing powered exoskeleton (own design).
// Same jointed body as the US Marine base; frame struts are parented to the bones they move with. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.30;                                           // vertical foregrip position on the rifle

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.915, 0);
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
  // body attitude: powered stride, trunk driving forward, head level
  J.hips.rotation.set(0, -6*D, -3*D);
  J.spine.rotation.set(0, -5*D, -5*D);
  J.chest.rotation.set(0, -8*D, -4*D);
  J.neck.rotation.set(0, 8*D, 5*D);
  J.head.rotation.set(0, 10*D, 5*D);
  J.l_clavicle.rotation.set(0, -14*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: left foot planted flat, right foot pushing off its toes (both frame soles on y = 0)
  const push = 27*D;
  ik2(J.l_thigh, J.l_shin, V(0.25, 0.109, -0.155), V(1, 0, -0.10), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.29, 0.041 + 0.145*Math.sin(push) + 0.068*Math.cos(push), 0.165), V(1, 0, 0.22), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 7*D, 0)); setWQ(J.r_foot, qEuler(0, -12*D, -push, 'YXZ'));
  J.r_toes.rotation.z = push;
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
  // desired rifle: butt in the right shoulder pocket, muzzle low and to the left
  const B = J.chest.localToWorld(V(0.20, 0.09, 0.125));
  const qR = qEuler(5*D, 27*D, -15*D, 'YZX');
  const org = B.clone().sub(V(-0.252, -0.05, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.15, -0.8, 1.2), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'us-2045', name:'US Exo Trooper 2045', nation:'United States',
  role:'Near-future powered exoskeleton heavy rifleman',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own pattern: angular shards in cool grey-greens
  function shard(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a = Math.PI/6*Math.floor(r()*6), l = size*(0.7+r()), w = size*(0.2+r()*0.35);
        const P = [[-l,0],[-l*0.2,-w],[l,-w*0.4],[l*0.5,w]].map(([x,y]) => [x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)]);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); P.forEach(([x,y],i) => i ? g.lineTo(cx+x+ox, cy+y+oy) : g.moveTo(cx+x+ox, cy+y+oy)); g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = shard(5, '#566058', [['#6f7a6c', 34, 24], ['#3a443f', 34, 22], ['#8a8f7c', 14, 16], ['#2a302e', 16, 14]], '#566058');
  const cover = uni;
  const arm = paint(0x8f9684), armD = paint(0x676e60), arm2 = paint(0xa3a894);          // armour plates (grey-green)
  const frm = paint(0xc0a878), frmD = paint(0x957f58);                                   // exo frame (pale sand)
  const coy = paint(0x4b5049, sm()), coyD = paint(0x3b403b, sm()), web = paint(0x5d6156, sm());
  const tanM = paint(0x9c8763, sm()), od = paint(0x4a5048, sm());
  const glove = paint(0x50544e, sm()), gloveD = paint(0x353936, sm());
  const bootM = paint(0x5f6055, sm()), bootD = paint(0x47493f, sm()), sole = M(0x282a28, sm()), lace = M(0x3b3d38, sm());
  const blk = M(0x2a2c2d, sm({roughness:0.6})), gun = M(0x3a3e40, {roughness:0.5}), gunD = M(0x232628, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x8b9094, sm({roughness:0.35})), chrome = M(0xc6ccd0, sm({roughness:0.25}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const visor = M(0x17353a, {roughness:0.12, emissive:KIT.lin(0x0d3b3e), emissiveIntensity:0.55});
  const glow = M(0x8fe9d6, {emissive:KIT.lin(0x5fe0c8), emissiveIntensity:0.9});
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

  // front hip plates + belt pouches hung under the frame ring
  for(const s of [-1,1]){
    A(rbox(0.022, 0.13, 0.085, 0.008), armD, 0.118, -0.03, 0.082*s, H).rotation.set(0, -0.42*s, 0.12);
    A(rbox(0.012, 0.085, 0.058, 0.004), arm, 0.133, -0.034, 0.088*s, H).rotation.set(0, -0.42*s, 0.12);
    A(rbox(0.05, 0.09, 0.075, 0.01), coy, -0.128, -0.02, 0.075*s, H).rotation.y = 0.35*s;
    A(rbox(0.054, 0.028, 0.079, 0.006), coyD, -0.13, 0.018, 0.075*s, H).rotation.y = 0.35*s;
  }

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

  // ---------- hard cuirass: lames over the belly, two breastplates, side plates, back plate ----------
  const FA = [0.116, 0.176], FO = [0.146, 0.190], BA = [0.116, 0.176], BO = [0.146, 0.190];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -52, 52, 14), -0.13, 0.15, coyD, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.145, 0.205, coyD, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.13, 0.17, coyD, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coyD, CH, 0.008);
  for(let i=0;i<3;i++) plate(crescent(FO[0]-0.004, FO[1]-0.004, FO[0]+0.016-i*0.003, FO[1]+0.005, -40+i*3, 40-i*3, 8), -0.03-i*0.045, 0.008-i*0.045, i%2 ? armD : arm, CH, 0.006);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    plate(crescent(0.127, 0.189, 0.137, 0.199, s>0?62:-118, s>0?118:-62, 8), -0.10, -0.03, arm, CH, 0.005);
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.127, 0.189, 0.134, 0.197, tt-10, tt+10, 5), -0.018, 0.034, team, CH, 0.002); }
    // breastplate (sloped, with a raised inner facet) and collarbone plate
    const bp = onEll(A(rbox(0.03, 0.125, 0.115, 0.012), arm, 0, 0, 0, CH), FO[0], FO[1], 25*s, 0.085, 0.012); bp.rotation.z = 0.06;
    onEll(A(rbox(0.014, 0.07, 0.07, 0.005), arm2, 0, 0, 0, CH), FO[0], FO[1], 25*s, 0.09, 0.028);
    for(const y of [0.035, 0.137]) onEll(add(C(0.005, 0.006, 8), metal, 0, 0, 0, CH), FO[0], FO[1], 34*s, y, 0.028).rotation.z = Math.PI/2;
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coyD, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), armD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.035, 0.055, 0.004), armD, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
  }
  // sloped gorget closing the gap between the breastplates and the neck seal
  for(const s of [-1,1]){ const g = A(rbox(0.020, 0.075, 0.098, 0.007), armD, 0.121, 0.196, 0.047*s, CH); g.rotation.set(0, -0.16*s, 0.42); }
  A(rbox(0.018, 0.05, 0.034, 0.005), arm2, 0.133, 0.196, 0, CH).rotation.z = 0.42;
  // sternum control module with status bars
  onEll(A(rbox(0.036, 0.12, 0.046, 0.008), gunD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.09, 0.014);
  onEll(A(rbox(0.01, 0.05, 0.03, 0.003), blk, 0, 0, 0, CH), FO[0], FO[1], 0, 0.105, 0.032);
  for(let i=0;i<3;i++) onEll(A(rbox(0.004, 0.007, 0.022, 0.0015), glow, 0, 0, 0, CH), FO[0], FO[1], 0, 0.092+i*0.013, 0.038);
  onEll(add(C(0.011, 0.01, 12), frm, 0, 0, 0, CH), FO[0], FO[1], 0, 0.055, 0.034).rotation.z = Math.PI/2;
  // heavy magazine pouches (left front) and a cutter/IFAK pouch on the right side
  for(const th of [-20, 0, 20]){
    onEll(A(rbox(0.044, 0.095, 0.062, 0.008), coy, 0, 0, 0, CH), FO[0]+0.012, FO[1], th, -0.088, 0.02);
    onEll(A(rbox(0.05, 0.03, 0.066, 0.006), web, 0, 0, 0, CH), FO[0]+0.012, FO[1], th, -0.036, 0.022);
    onEll(A(rbox(0.006, 0.026, 0.018, 0.002), frmD, 0, 0, 0, CH), FO[0]+0.012, FO[1], th, -0.05, 0.048);
  }



  // =====================================================================
  // NECK SEAL and SEALED HELMET (own design: stacked facets, brow shelf, one offset filter, keel)
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.05],[0.078,-0.045],[0.07,0.0],[0.066,0.05],[0.07,0.09],[0,0.11]], 18), blk, 0, 0, 0, NK);
  for(let i=0;i<5;i++) A(new THREE.TorusGeometry(0.072, 0.006, 6, 20), rub, 0, -0.025+i*0.022, 0, NK).rotation.x = Math.PI/2;
  const ring = (f, b, w) => [[f, w*0.42],[f*0.70, w],[-b*0.55, w],[-b, w*0.5],[-b, -w*0.5],[-b*0.55, -w],[f*0.70, -w],[f, -w*0.42]];
  A(ell(0.108, 0.125, 0.092, 14, 10), blk, 0, 0.09, 0, HD);                           // inner shell
  frustum(ring(0.092, 0.085, 0.082), ring(0.124, 0.112, 0.098), -0.062, -0.022, gunD, HD);  // collar seal
  frustum(ring(0.128, 0.114, 0.098), ring(0.140, 0.130, 0.116), -0.024, 0.045, arm, HD);    // jaw
  frustum(ring(0.126, 0.132, 0.114), ring(0.124, 0.142, 0.120), 0.042, 0.125, armD, HD);    // mid band behind the visor
  frustum(ring(0.146, 0.146, 0.124), ring(0.116, 0.130, 0.104), 0.122, 0.186, arm, HD);     // crown
  frustum(ring(0.114, 0.128, 0.102), ring(0.058, 0.076, 0.056), 0.185, 0.229, arm, HD);     // cap
  const vis = (f, w, x0) => [[f, w*0.40],[f*0.70, w],[x0, w],[x0, -w],[f*0.70, -w],[f, -w*0.40]];
  frustum(vis(0.146, 0.119, 0.02), vis(0.142, 0.124, 0.02), 0.052, 0.118, visor, HD);       // visor
  frustum(vis(0.150, 0.123, 0.0), vis(0.150, 0.123, 0.0), 0.044, 0.054, gunD, HD);           // lower gasket
  frustum(vis(0.170, 0.131, -0.01), vis(0.150, 0.128, -0.01), 0.117, 0.137, armD, HD);       // brow shelf
  for(const s of [-1,1]){
    A(rbox(0.034, 0.078, 0.012, 0.004), armD, 0.012, 0.085, 0.121*s, HD);                    // visor hinge plate
    add(C(0.013, 0.012, 12), frm, 0.012, 0.085, 0.129*s, HD).rotation.x = Math.PI/2;
    // team band on each side of the crown, lying on the slope
    const tb = A(rbox(0.15, 0.030, 0.007, 0.002), team, -0.012, 0.155, 0.1175*s, HD); tb.rotation.x = -0.302*s;
    A(rbox(0.05, 0.016, 0.01, 0.003), gunD, 0.098, 0.0, 0.088*s, HD).rotation.y = 0.98*s;    // jaw vents
    A(rbox(0.05, 0.007, 0.01, 0.002), gunD, 0.103, 0.02, 0.092*s, HD).rotation.y = 0.98*s;
    A(rbox(0.05, 0.05, 0.01, 0.004), arm2, -0.075, 0.012, 0.108*s, HD).rotation.x = 0.25*s;  // ear plate
  }
  A(rbox(0.022, 0.042, 0.054, 0.006), armD, 0.137, 0.006, 0, HD);                            // chin block
  for(const y of [-0.004, 0.007, 0.018]) A(rbox(0.006, 0.005, 0.04, 0.0015), blk, 0.149, y, 0, HD);
  // one filter canister, left cheek only
  { const f = new THREE.Group(); HD.add(f); f.position.set(0.108, -0.002, -0.088); f.rotation.y = 0.95;
    add(C(0.027, 0.03, 14), gunD, 0.006, 0, 0, f).rotation.z = Math.PI/2; add(C(0.031, 0.018, 14), frmD, 0.026, 0, 0, f).rotation.z = Math.PI/2;
    for(const a of [0, 1, 2]) A(rbox(0.004, 0.004, 0.042, 0.0015), blk, 0.036, 0, 0, f).rotation.x = a*Math.PI/3; }
  // keel over the crown, sensor puck above the right brow, work light on the left
  extrude([[0.128,0.155],[0.112,0.200],[0.062,0.242],[-0.074,0.242],[-0.125,0.200],[-0.140,0.150],[-0.11,0.150],[0.10,0.150]], 0.026, armD, 0, HD, 0.004);
  A(rbox(0.045, 0.03, 0.036, 0.006), gunD, 0.128, 0.160, 0.055, HD);
  add(C(0.012, 0.012, 14), blk, 0.153, 0.160, 0.055, HD).rotation.z = Math.PI/2; add(C(0.009, 0.004, 12), glow, 0.160, 0.160, 0.055, HD).rotation.z = Math.PI/2;
  A(rbox(0.04, 0.022, 0.024, 0.004), gunD, 0.128, 0.156, -0.055, HD);
  add(C(0.009, 0.004, 12), mats.lamp, 0.149, 0.156, -0.055, HD).rotation.z = Math.PI/2;
  // rear comms box and stub aerial
  A(rbox(0.03, 0.06, 0.09, 0.006), gunD, -0.146, 0.09, 0, HD); for(const z of [-0.025,0,0.025]) A(rbox(0.006, 0.04, 0.01, 0.002), blk, -0.162, 0.09, z, HD);
  add(C(0.007, 0.03, 8), blk, -0.135, 0.128, 0.05, HD); rod(HD, V(-0.135, 0.14, 0.05), V(-0.165, 0.29, 0.055), 0.0032, blk, 6, 0.002);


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
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    // knee-pad upper strap (rides on the thigh) with buckle
    A(new THREE.CylinderGeometry(0.066, 0.064, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
    onLimb(A(rbox(0.008, 0.026, 0.02, 0.003), blk, 0, 0, 0, TH), s, 0, -0.375, 0.066);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // armoured thigh, knee and shin plates
    A(rbox(0.022, 0.19, 0.105, 0.009), arm, 0.088, -0.205, 0, TH).rotation.z = 0.045; A(rbox(0.01, 0.12, 0.066, 0.004), arm2, 0.103, -0.205, 0, TH).rotation.z = 0.045;
    A(rbox(0.026, 0.10, 0.096, 0.012), armD, 0.06, -0.018, 0, SH); A(rbox(0.016, 0.05, 0.06, 0.007), arm2, 0.075, -0.014, 0, SH);
    A(rbox(0.022, 0.165, 0.086, 0.009), arm, 0.062, -0.155, 0, SH).rotation.z = 0.03; A(rbox(0.008, 0.12, 0.03, 0.003), arm2, 0.074, -0.155, 0, SH).rotation.z = 0.03;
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
  // HEAVY RIFLE (own design), parented to the right hand through the 'rifle' joint
  // =====================================================================
  const R = J.rifle;
  extrude([[-0.075,0.042],[-0.055,0.058],[0.225,0.058],[0.245,0.040],[0.245,-0.030],[0.222,-0.052],[-0.03,-0.052],[-0.075,-0.020]], 0.052, gun, 0, R, 0.006);  // receiver
  extrude([[0.075,-0.040],[0.225,-0.040],[0.215,-0.085],[0.095,-0.085]], 0.046, gunD, 0, R, 0.004);   // mag well
  extrude([[0.105,-0.080],[0.205,-0.080],[0.222,-0.235],[0.118,-0.235]], 0.040, frmD, 0, R, 0.005);   // big box magazine
  extrude([[0.114,-0.230],[0.226,-0.230],[0.227,-0.248],[0.116,-0.248]], 0.046, blk, 0, R, 0.004);
  for(const k of [0,1,2]) A(rbox(0.09, 0.006, 0.043, 0.002), frm, 0.160+k*0.004, -0.120-k*0.035, 0, R);
  extrude([[0.022,-0.050],[0.066,-0.050],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, R, 0.005); // pistol grip
  A(rbox(0.05, 0.006, 0.014, 0.002), gunD, 0.074, -0.092, 0, R); A(rbox(0.004, 0.028, 0.007, 0.0015), gunD, 0.070, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){
    A(rbox(0.12, 0.030, 0.006, 0.003), frm, 0.145, 0.022, 0.027*s, R);                 // side plates
    A(rbox(0.05, 0.012, 0.005, 0.002), team, 0.145, 0.022, 0.0305*s, R);
    add(C(0.007, 0.006, 10), gunD, 0.030, -0.028, 0.028*s, R).rotation.x = Math.PI/2; A(rbox(0.018, 0.005, 0.004, 0.001), metal, 0.036, -0.026, 0.0315*s, R);
    for(const x of [-0.045, 0.205]) add(C(0.004, 0.008, 6), metal, x, -0.012, 0.026*s, R).rotation.x = Math.PI/2;
  }
  A(rbox(0.055, 0.020, 0.004, 0.0015), blk, 0.030, 0.026, 0.0275, R); A(rbox(0.016, 0.012, 0.03, 0.003), metal, -0.005, 0.044, 0.035, R);   // port, charging handle
  // recoil sled stock: two rails, buffer cylinder, tall pad
  for(const y of [0.028, -0.012]) add(C(0.0085, 0.19, 10), metal, -0.155, y, 0, R).rotation.z = Math.PI/2;
  extrude([[-0.150,0.046],[-0.236,0.046],[-0.246,0.030],[-0.246,-0.118],[-0.226,-0.120],[-0.196,-0.050],[-0.150,-0.034]], 0.042, gun, 0, R, 0.006);
  A(rbox(0.014, 0.170, 0.050, 0.006), rub, -0.251, -0.038, 0, R); A(rbox(0.08, 0.012, 0.044, 0.004), frmD, -0.190, 0.050, 0, R);
  // faceted barrel shroud with cooling slots, top rail, grip rail
  const sh = add(new THREE.CylinderGeometry(0.034, 0.040, 0.36, 6), gun, 0.420, 0.004, 0, R); sh.rotation.set(0, 0, -Math.PI/2);
  add(new THREE.CylinderGeometry(0.043, 0.043, 0.022, 6), frm, 0.255, 0.004, 0, R).rotation.set(0, 0, -Math.PI/2);
  add(new THREE.CylinderGeometry(0.038, 0.038, 0.022, 6), frm, 0.592, 0.004, 0, R).rotation.set(0, 0, -Math.PI/2);
  for(const s of [-1,1]) for(let i=0;i<5;i++){ const x = 0.355+i*0.045; A(rbox(0.026, 0.012, 0.004, 0.001), blk, x, 0.020, (0.0325-i*0.0013)*s, R).rotation.x = -0.5*s; }
  A(rbox(0.50, 0.012, 0.024, 0.003), gunD, 0.300, 0.050, 0, R); for(let i=0;i<14;i++) A(rbox(0.008, 0.005, 0.026, 0.001), blk, 0.330+i*0.0155, 0.058, 0, R);
  A(rbox(0.09, 0.014, 0.028, 0.003), gunD, VFGX, -0.034, 0, R);
  A(lathe([[0,-0.145],[0.015,-0.144],[0.018,-0.136],[0.0155,-0.1],[0.016,-0.06],[0.018,-0.036],[0,-0.035]], 14), blk, VFGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0158, 0.0018, 4, 14), gunD, VFGX, -0.07 - i*0.015, 0, R).rotation.x = Math.PI/2;
  // heavy barrel, gas tube, slab muzzle brake
  add(C(0.0165, 0.24, 14), gunD, 0.700, 0.004, 0, R).rotation.z = Math.PI/2;
  add(C(0.008, 0.10, 8), metal, 0.640, -0.022, 0, R).rotation.z = Math.PI/2; A(rbox(0.022, 0.046, 0.026, 0.004), gun, 0.690, -0.010, 0, R);
  A(rbox(0.105, 0.046, 0.058, 0.007), gun, 0.850, 0.004, 0, R); for(const s of [-1,1]) for(const x of [0.822, 0.850, 0.878]) A(rbox(0.012, 0.030, 0.004, 0.001), blk, x, 0.004, 0.0285*s, R);
  add(C(0.012, 0.004, 12), blk, 0.904, 0.004, 0, R).rotation.z = Math.PI/2; add(C(0.021, 0.014, 14), frm, 0.790, 0.004, 0, R).rotation.z = Math.PI/2;
  // boxy smart sight with hood, side display, laser under the shroud nose
  A(rbox(0.12, 0.018, 0.034, 0.003), gunD, 0.115, 0.066, 0, R);
  extrude([[0.045,0.072],[0.185,0.072],[0.200,0.128],[0.165,0.134],[0.050,0.120]], 0.050, armD, 0, R, 0.005);
  A(rbox(0.005, 0.036, 0.036, 0.002), glassM, 0.194, 0.102, 0, R).rotation.z = -0.26; A(rbox(0.005, 0.028, 0.032, 0.002), glassM, 0.046, 0.096, 0, R);
  A(rbox(0.04, 0.022, 0.012, 0.003), gunD, 0.100, 0.100, -0.029, R); A(rbox(0.026, 0.012, 0.003, 0.001), glow, 0.100, 0.100, -0.0355, R);
  add(C(0.010, 0.012, 10), gunD, 0.110, 0.132, 0, R); add(C(0.009, 0.012, 10), gunD, 0.110, 0.104, 0.029, R).rotation.x = Math.PI/2;
  A(rbox(0.075, 0.030, 0.034, 0.004), frmD, 0.535, -0.040, 0, R); add(C(0.009, 0.004, 12), glassM, 0.574, -0.040, 0, R).rotation.z = Math.PI/2;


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
  // EXOSKELETON (built at true size after BULK; every strut hangs on the bone it moves with, and the
  // actuator discs sit on the real joint axes so knees and elbows can bend)
  // =====================================================================
  const rel = (a, dx, dy, dz) => V(a.x+dx, a.y+dy, a.z+dz);
  // round actuator, axis along local Z: from z0 outward by h on side s
  function hub(par, x, y, z0, s, r, h, cap){
    const c = (rr, hh, z, m, n=16) => { const k = add(C(rr, hh, n), m, x, y, z*s, par); k.rotation.x = Math.PI/2; return k; };
    c(r, h, z0+h/2, gunD); c(r*1.10, h*0.34, z0+h*0.42, frm, 12); c(r*0.72, 0.010, z0+h+0.004, cap || frmD); c(r*0.30, 0.008, z0+h+0.011, metal, 10);
    for(let i=0;i<6;i++){ const a = i*Math.PI/3+0.3; const b = add(C(r*0.10, 0.008, 6), metal, x+Math.cos(a)*r*0.88, y+Math.sin(a)*r*0.88, (z0+h+0.001)*s, par); b.rotation.x = Math.PI/2; }
  }
  function ram(par, a, b, r=0.011){                                                       // hydraulic ram with clevis ends
    const m = a.clone().lerp(b, 0.56); rod(par, a, m, r, gunD, 10); rod(par, m.clone().lerp(a, 0.06), m, r*1.18, frmD, 10); rod(par, m, b, r*0.52, chrome, 8);
    for(const p of [a, b]) add(new THREE.SphereGeometry(r*1.15, 10, 8), metal, p.x, p.y, p.z, par);
  }
  const beam = (par, a, b, w, t, mat, s) => strap(par, a, b, w, t, mat, V(0, 0, s));        // flat bar, face outward
  const cuff = (par, y, rx, rz, h, mat) => add(new THREE.CylinderGeometry(1, 1, h, 18).scale(rx, 1, rz), mat, 0, y, 0, par);

  // ---- power pack on the back ----
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.205, 0.06, 0);
  A(rbox(0.05, 0.33, 0.27, 0.012), gunD, 0, 0, 0, PK);                                     // mounting frame
  extrude([[-0.02,-0.155],[-0.150,-0.125],[-0.170,-0.09],[-0.170,0.105],[-0.135,0.165],[-0.02,0.175]], 0.215, arm, 0, PK, 0.012);
  extrude([[-0.160,-0.085],[-0.186,-0.065],[-0.186,0.075],[-0.160,0.098]], 0.105, armD, 0, PK, 0.008);
  for(let i=0;i<6;i++) A(rbox(0.012, 0.010, 0.085, 0.002), blk, -0.187, -0.050+i*0.022, 0, PK);     // cooling louvres
  for(const s of [-1,1]){
    rod(PK, V(-0.075, -0.125, 0.135*s), V(-0.075, 0.115, 0.135*s), 0.042, frmD, 16);                // energy cells
    for(const y of [-0.125, 0.110]) rod(PK, V(-0.075, y-0.014, 0.135*s), V(-0.075, y+0.014, 0.135*s), 0.0465, gunD, 16);
    rod(PK, V(-0.075, 0.124, 0.135*s), V(-0.075, 0.150, 0.135*s), 0.020, metal, 12);
    A(rbox(0.012, 0.115, 0.022, 0.003), blk, -0.1165, -0.005, 0.135*s, PK);
    for(let i=0;i<4;i++) A(rbox(0.004, 0.016, 0.014, 0.001), glow, -0.123, -0.042+i*0.025, 0.135*s, PK);
    A(rbox(0.007, 0.16, 0.026, 0.002), team, -0.170, 0.005, 0.078*s, PK);                          // team stripes
    A(new THREE.TorusGeometry(0.020, 0.005, 6, 12, Math.PI), metal, -0.075, 0.168, 0.065*s, PK);    // lift eyes
    add(tube([V(-0.075, 0.145, 0.135*s), V(-0.05, 0.19, 0.125*s), V(0.0, 0.17, 0.10*s), V(0.0, 0.13, 0.09*s)], 0.007, 14, 6), rub, 0, 0, 0, PK);
  }
  rod(PK, V(-0.085, 0.165, 0), V(-0.085, 0.186, 0), 0.044, gunD, 16); rod(PK, V(-0.085, 0.184, 0), V(-0.085, 0.190, 0), 0.034, blk, 16);   // top fan
  for(const a of [0,1,2]) A(rbox(0.070, 0.005, 0.007, 0.001), metal, -0.085, 0.191, 0, PK).rotation.y = a*Math.PI/3;
  root.updateMatrixWorld(true);
  { const a = V(-0.150, 0.07, -0.02), b = CH.worldToLocal(HD.localToWorld(a.clone()));       // air line, helmet to pack
    add(tube([b, V(b.x-0.045, b.y-0.05, b.z), V(-0.265, 0.305, -0.045), V(-0.265, 0.232, -0.05)], 0.011, 20, 8), rub, 0, 0, 0, CH); }

  // ---- articulated spine column down to the pelvic ring ----
  const vert = (par, x, y, w) => { A(rbox(0.055, 0.036, w, 0.006), frm, x, y, 0, par); A(rbox(0.030, 0.022, w*0.45, 0.004), gunD, x-0.030, y, 0, par); };
  vert(SP, -0.158, 0.055, 0.105); vert(SP, -0.156, 0.008, 0.10); vert(SP, -0.158, -0.038, 0.10);
  for(const s of [-1,1]) rod(SP, V(-0.158, -0.075, 0.034*s), V(-0.160, 0.095, 0.034*s), 0.010, metal, 8);
  const ringP = (t0, t1, y0, y1, a, b, m) => plate(crescent(0.160, 0.228, a, b, t0, t1, 18), y0, y1, m, H, 0.006);
  ringP(62, 298, 0.012, 0.062, 0.190, 0.254, frm); ringP(80, 280, 0.026, 0.048, 0.196, 0.260, gunD);
  ringP(-64, 64, 0.022, 0.054, 0.176, 0.240, web); A(rbox(0.018, 0.044, 0.062, 0.005), gunD, 0.180, 0.038, 0, H); A(rbox(0.008, 0.024, 0.030, 0.003), frm, 0.190, 0.038, 0, H);
  A(rbox(0.060, 0.070, 0.120, 0.008), gunD, -0.186, 0.040, 0, H);

  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    // ---- leg ----
    A(rbox(0.075, 0.120, 0.024, 0.006), frm, -0.004, -0.008, 0.250*s, H);                    // hip hanger
    hub(TH, 0, 0, 0.158, s, 0.056, 0.046, team);
    beam(TH, V(0, -0.045, 0.176*s), V(0, -0.225, 0.150*s), 0.046, 0.020, frm, s);
    beam(TH, V(0, -0.215, 0.150*s), V(0, -0.385, 0.128*s), 0.038, 0.018, frmD, s);
    A(rbox(0.054, 0.026, 0.030, 0.004), gunD, 0, -0.222, 0.150*s, TH);
    ram(TH, V(-0.052, -0.030, 0.178*s), V(-0.046, -0.360, 0.128*s));
    A(rbox(0.050, 0.022, 0.020, 0.004), gunD, -0.024, -0.352, 0.128*s, TH);
    for(const [y, r] of [[-0.130, 0.1175], [-0.300, 0.1000]]){ cuff(TH, y, r, r*0.94, 0.030, web); A(rbox(0.036, 0.034, 0.034, 0.005), gunD, 0, y, (r*0.94+0.012)*s, TH); }
    hub(SH, 0, 0, 0.070, s, 0.030, 0.046); hub(SH, 0, 0, 0.108, s, 0.046, 0.038);
    beam(SH, V(0, -0.035, 0.124*s), V(0.004, -0.215, 0.106*s), 0.040, 0.018, frm, s);
    beam(SH, V(0.004, -0.205, 0.106*s), V(0, -0.385, 0.088*s), 0.032, 0.016, frmD, s);
    A(rbox(0.046, 0.024, 0.026, 0.004), gunD, 0.004, -0.210, 0.106*s, SH);
    cuff(SH, -0.125, 0.080, 0.077, 0.028, web); A(rbox(0.032, 0.032, 0.030, 0.005), gunD, 0.002, -0.125, 0.094*s, SH);
    ram(SH, V(-0.040, -0.040, 0.124*s), V(-0.040, -0.365, 0.090*s), 0.009); A(rbox(0.044, 0.018, 0.016, 0.003), gunD, -0.020, -0.360, 0.090*s, SH);
    hub(SH, 0, -0.400, 0.062, s, 0.029, 0.034);
    beam(FT, V(0, -0.010, 0.088*s), V(0.010, -0.096, 0.074*s), 0.044, 0.014, frm, s);
    // frame sole: heel cup, long plate, side rail, toe plate
    const fo2 = [[-0.088,0.026],[-0.060,0.050],[0.06,0.062],[0.152,0.066],[0.152,-0.066],[0.06,-0.062],[-0.060,-0.050],[-0.088,-0.026]];
    plate(fo2, -0.109, -0.095, gunD, FT, 0.003); for(const k of [-1,1]) strap(FT, V(-0.05, -0.088, 0.056*k), V(0.14, -0.088, 0.066*k), 0.022, 0.008, frmD, V(0, 0, k));
    A(rbox(0.018, 0.055, 0.076, 0.006), frm, -0.088, -0.072, 0, FT);
    plate([[-0.002,0.066],[0.05,0.064],[0.09,0.050],[0.116,0.026],[0.116,-0.026],[0.09,-0.050],[0.05,-0.064],[-0.002,-0.066]], -0.041, -0.026, gunD, TO, 0.003);
    A(rbox(0.016, 0.030, 0.062, 0.005), frm, 0.114, -0.020, 0, TO);
    // ---- arm: strut runs on the elbow-hinge side ----
    A(ell(0.050, 0.050, 0.030, 14, 10), gunD, 0, -0.030, 0.076*s, UA);                       // shoulder ball
    hub(UA, 0, -0.030, 0.080, s, 0.040, 0.034, team);
    beam(UA, V(0, -0.055, 0.097*s), V(0, -0.275, 0.088*s), 0.034, 0.016, frm, s);
    ram(UA, V(-0.036, -0.045, 0.094*s), V(-0.032, -0.255, 0.088*s), 0.008); A(rbox(0.036, 0.016, 0.014, 0.003), gunD, -0.016, -0.250, 0.088*s, UA);
    cuff(UA, -0.120, 0.0765, 0.0735, 0.026, web); A(rbox(0.028, 0.030, 0.026, 0.004), gunD, 0, -0.120, 0.084*s, UA);
    cuff(UA, -0.255, 0.0665, 0.064, 0.022, web); A(rbox(0.026, 0.026, 0.026, 0.004), gunD, 0, -0.255, 0.076*s, UA);
    hub(FAr, 0, 0, 0.052, s, 0.024, 0.030); hub(FAr, 0, 0, 0.076, s, 0.036, 0.030);
    beam(FAr, V(0, -0.025, 0.090*s), V(0, -0.225, 0.066*s), 0.028, 0.014, frm, s);
    for(const [y, r] of [[-0.085, 0.0605], [-0.205, 0.0535]]){ cuff(FAr, y, r, r*0.95, 0.022, web); A(rbox(0.026, 0.026, 0.026, 0.004), gunD, 0, y, (r*0.95+0.008)*s, FAr); }
    // outer pauldron and forearm plate on the side facing away from the body
    { const pl = A(ell(0.052, 0.080, 0.078, 12, 8), arm, -0.040, -0.030, 0, UA); pl.rotation.z = 0.12; const p2 = A(rbox(0.018, 0.060, 0.090, 0.007), armD, -0.082, -0.098, 0, UA); p2.rotation.z = 0.12; }
    A(rbox(0.018, 0.130, 0.066, 0.007), arm, -0.056, -0.130, 0, FAr).rotation.z = 0.05;
    // ---- load yoke: pack corner, up over the shoulder, down to the shoulder ball ----
    root.updateMatrixWorld(true);
    const e = CH.worldToLocal(UA.localToWorld(V(-0.01, 0.035, 0.030*s)));
    const yk = [V(-0.215, 0.165, 0.115*s), V(-0.225, 0.285, 0.165*s), V(-0.150, 0.350, 0.225*s), V(e.x*0.5-0.05, 0.350, e.z*0.93), V(e.x, e.y, e.z)];
    for(let i=0;i<4;i++){ rod(CH, yk[i], yk[i+1], 0.0135, frm, 10); if(i) add(new THREE.SphereGeometry(0.0185, 10, 8), gunD, yk[i].x, yk[i].y, yk[i].z, CH); }
    A(rbox(0.05, 0.045, 0.045, 0.006), gunD, -0.215, 0.160, 0.115*s, CH);
  }
  // wrist display on the left forearm
  A(rbox(0.016, 0.062, 0.050, 0.004), gunD, -0.068, -0.150, 0, J.l_forearm); A(rbox(0.004, 0.042, 0.034, 0.001), glow, -0.077, -0.150, 0, J.l_forearm);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
