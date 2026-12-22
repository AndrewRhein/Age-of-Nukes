// Turkish commando — sentry with an MPT-76: digital camo, blue beret, checked scarf, chest rig. Jointed figure on the
// shared base body (each joint group sits on the real joint centre). Rifle butt on the right hip, left palm raised: "halt".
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
const BUTT = V => V(0.150, 1.035, 0.185);                    // where the rifle butt rests (world, front of the right hip)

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
  // body attitude: square and upright, feet apart, sentry challenging someone ahead and to his left
  J.hips.rotation.set(0, 4*D, 0);
  J.spine.rotation.set(0, 2*D, 1*D);
  J.chest.rotation.set(0, 2*D, 2*D);
  J.neck.rotation.set(0, 2*D, -1*D);
  J.head.rotation.set(0, 8*D, -1*D);
  J.l_clavicle.rotation.set(0, -6*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.05, 0.095, -0.175), V(1, 0, -0.25), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.045, 0.095, 0.175), V(1, 0, 0.35), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 14*D, 0)); setWQ(J.r_foot, qEuler(0, -22*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right hand round the pistol grip (index straight), left hand open, palm to the front
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6, 4], middle:[76, 88], ring:[80, 88], pinky:[84, 86]}
                       : {index:[2, 8], middle:[4, 9], ring:[7, 11], pinky:[10, 14]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0){ J.r_index.rotation.set(30*D, 0, 40*D, 'ZXY'); J.r_thumb.rotation.set(62*D, 0, 34*D, 'ZXY'); J.r_thumb2.rotation.set(34*D, 0, 0); }
    else { J.l_index.rotation.z = 5*D; J.l_ring.rotation.z = -4*D; J.l_pinky.rotation.z = -9*D;
      J.l_thumb.rotation.set(-14*D, 0, 42*D, 'ZXY'); J.l_thumb2.rotation.set(-8*D, 0, -12*D); }
  }
  // right hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -14*D, 1, V(-0.004, -0.072, -0.031));
  // rifle: butt planted on the front of the right hip, muzzle up and slightly outward
  const bx = V(0.46, 0.88, 0.10).normalize(), bz = V(0.05, 0, 1); bz.sub(bx.clone().multiplyScalar(bz.dot(bx))).normalize();
  const by = new THREE.Vector3().crossVectors(bz, bx), RW = new THREE.Matrix4().makeBasis(bx, by, bz);
  RW.setPosition(BUTT(V).sub(V(-0.236, -0.05, 0).applyMatrix4(RW)));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.7, -0.8, 1.0), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  // left arm: raised "halt", elbow down and out, palm to the front
  ik2(J.l_upperarm, J.l_forearm, V(0.27, 1.47, -0.39), V(-0.05, -1, -0.45), LUA, LFA, 1);
  setWQ(J.l_hand, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,0,1), V(0,-1,0), V(1,0,0)))
    .premultiply(qEuler(0, 8*D, -8*D)));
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
  id:'tr-commando', nation:'Turkey', name:'Turkish Commando',
  role:'Commando sentry with MPT-76 battle rifle',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // digital camo of its own: hard square pixels in three sizes, green / brown / black over khaki
  function pixelCamo(seed, base, layers, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    layers.forEach(([c, blobs, steps, px]) => { g.fillStyle = c;
      for(let k=0;k<blobs;k++){ let x = Math.floor(r()*n/px)*px, y = Math.floor(r()*n/px)*px;
        for(let j=0;j<steps;j++){ const w = px*(1+Math.floor(r()*3)), h = px*(1+Math.floor(r()*1.6));
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(x+ox, y+oy, w, h);
          x = (x + px*Math.floor(r()*5-2) + n) % n; y = (y + px*Math.floor(r()*3-1) + n) % n; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = pixelCamo(11, '#5d5e3e', [['#354426', 20, 16, 4], ['#4c3b26', 13, 12, 4], ['#354426', 40, 6, 2], ['#1d1f18', 16, 7, 2], ['#736e4c', 24, 4, 2]], '#4c5233');
  const cover = uni;
  const coy = paint(0x434a30, sm()), coyD = paint(0x343a26, sm()), web = paint(0x565a3d, sm());
  const tanM = paint(0x7d7452, sm()), od = paint(0x3f4530, sm());
  const skin = paint(0xb97f5b, sm({roughness:0.78})), skinD = paint(0x94604a, sm()), brow = M(0x1e1612, sm()), beardM = M(0x2a1f19, sm());
  const glove = paint(0x33342c, sm()), gloveD = paint(0x23241f, sm());
  const bootM = paint(0x4b3a29, sm()), bootD = paint(0x382b1f, sm()), sole = M(0x1c1916, sm()), lace = M(0x221d18, sm());
  const beretM = paint(0x24477e, sm()), beretD = paint(0x1b3560, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x8f7d5d, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  // ---------- low-profile chest rig (no plates): panel, four rifle pouches, H-harness ----------
  const RI = [0.104, 0.154], RO = [0.123, 0.172];
  plate(crescent(RI[0], RI[1], RO[0], RO[1], -66, 66, 16), -0.115, 0.042, coy, CH, 0.006);
  for(const y of [0.012, 0.03]) plate(crescent(RO[0]-0.004, RO[1]-0.002, RO[0]+0.003, RO[1]+0.004, -62, 62, 14), y, y+0.012, web, CH, 0.002);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 62 : -178, t1 = s > 0 ? 178 : -62;
    plate(crescent(RI[0], RI[1], 0.114, 0.165, t0, t1, 14), -0.09, -0.04, web, CH, 0.003);                                 // waist strap
    plate(crescent(0.112, 0.163, 0.119, 0.171, s*94-7, s*94+7, 4), -0.094, -0.036, blk, CH, 0.002);                       // side buckle
    for(const tc of [76, 116]) plate(crescent(0.112, 0.163, 0.119, 0.172, s*tc-8, s*tc+8, 5), -0.086, -0.044, team, CH, 0.002); // team segments
    const st = A(new THREE.TorusGeometry(0.117, 0.009, 8, 22, Math.PI), coy, -0.002, 0.158, 0.092*s, CH); st.scale.set(1.0, 1.02, 2.6);
    A(ell(0.062, 0.013, 0.03, 14, 8), coyD, -0.01, 0.274, 0.094*s, CH);
    strap(CH, V(0.115, 0.165, 0.092*s), V(0.119, 0.035, 0.085*s), 0.042, 0.012, coy, V(1,0,0.2*s));
    A(rbox(0.012, 0.024, 0.05, 0.004), blk, 0.124, 0.1, 0.088*s, CH);
    A(rbox(0.01, 0.012, 0.038, 0.003), web, 0.125, 0.135, 0.09*s, CH);
    strap(CH, V(-0.118, 0.165, 0.092*s), V(-0.116, -0.06, 0.05*s), 0.036, 0.01, coy, V(-1,0,0));
  }
  for(const zc of [-0.112, -0.038, 0.038, 0.112]){
    const th = Math.asin(zc/RO[1])/D, on = (m, y, out) => onEll(m, RO[0], RO[1], th, y, out);
    on(A(rbox(0.036, 0.118, 0.064, 0.007), coy, 0, 0, 0, CH), -0.066, 0.014);
    on(A(rbox(0.042, 0.036, 0.068, 0.006), coyD, 0, 0, 0, CH), -0.008, 0.017);
    on(A(rbox(0.005, 0.034, 0.018, 0.002), web, 0, 0, 0, CH), -0.028, 0.038);
    on(add(C(0.006, 0.004, 8), blk, 0, 0, 0, CH), -0.04, 0.042).rotation.z = Math.PI/2;
    on(A(rbox(0.004, 0.004, 0.056, 0.0015), coyD, 0, 0, 0, CH), -0.1, 0.033);
  }
  // hand-held radio on the left strap with a stub antenna, two smoke grenades on the right strap
  A(rbox(0.034, 0.085, 0.046, 0.006), gunD, 0.142, 0.125, -0.088, CH);
  A(rbox(0.004, 0.022, 0.03, 0.0015), metal, 0.161, 0.143, -0.088, CH);
  for(let i=0;i<3;i++) A(rbox(0.004, 0.004, 0.028, 0.001), blk, 0.161, 0.1 + i*0.008, -0.088, CH);
  add(C(0.006, 0.014, 8), blk, 0.142, 0.173, -0.098, CH);
  rod(CH, V(0.142, 0.165, -0.076), V(0.146, 0.275, -0.074), 0.0055, blk, 8, 0.004);
  A(rbox(0.012, 0.012, 0.054, 0.003), web, 0.156, 0.118, -0.088, CH);
  add(C(0.017, 0.07, 12), od, 0.142, 0.085, 0.09, CH); add(C(0.0172, 0.01, 12), mats.red, 0.142, 0.1, 0.09, CH);
  add(C(0.008, 0.016, 8), metal, 0.142, 0.126, 0.09, CH); A(rbox(0.006, 0.05, 0.01, 0.002), metal, 0.161, 0.105, 0.09, CH);
  A(new THREE.TorusGeometry(0.009, 0.0018, 5, 12), metal, 0.142, 0.13, 0.104, CH);
  // jacket details above the rig: placket, chest pocket flaps
  A(rbox(0.006, 0.2, 0.026, 0.002), uni, 0.113, 0.13, 0, CH);
  for(const s of [-1,1]) A(rbox(0.008, 0.026, 0.06, 0.003), uni, 0.112, 0.19, 0.045*s, CH);
  // ---------- compact patrol pack with rolled poncho ----------
  A(rbox(0.1, 0.3, 0.2, 0.024), uni, -0.166, 0.07, 0, CH);
  A(rbox(0.112, 0.05, 0.206, 0.018), coy, -0.166, 0.218, 0, CH);
  A(rbox(0.04, 0.14, 0.15, 0.012), uni, -0.226, 0.01, 0, CH);
  A(rbox(0.046, 0.03, 0.155, 0.006), coy, -0.226, 0.075, 0, CH);
  for(const z of [-0.055, 0.055]){ A(rbox(0.006, 0.3, 0.018, 0.002), web, -0.2175, 0.08, z, CH);
    A(rbox(0.01, 0.022, 0.026, 0.003), blk, -0.252, 0.055, z*0.8, CH); A(rbox(0.004, 0.05, 0.014, 0.001), web, -0.249, 0.03, z*0.8, CH); }
  for(const y of [0.13, 0.16]) A(rbox(0.006, 0.012, 0.19, 0.002), web, -0.218, y, 0, CH);
  for(const s of [-1,1]){ A(rbox(0.07, 0.11, 0.03, 0.01), coy, -0.165, -0.015, 0.105*s, CH); A(rbox(0.074, 0.024, 0.034, 0.005), coyD, -0.165, 0.035, 0.105*s, CH); }
  const dh = A(new THREE.TorusGeometry(0.026, 0.006, 6, 14, Math.PI), web, -0.15, 0.24, 0, CH); dh.rotation.y = Math.PI/2;
  const pr = add(C(0.044, 0.26, 16), od, -0.168, -0.115, 0, CH); pr.rotation.x = Math.PI/2;
  for(const z of [-0.08, 0.08]) A(new THREE.TorusGeometry(0.0455, 0.005, 6, 18), web, -0.168, -0.115, z, CH);
  for(const s of [-1,1]) A(new THREE.TorusGeometry(0.024, 0.004, 5, 14), coyD, -0.168, -0.115, 0.13*s, CH);
  // ---------- belt kit ----------
  A(lathe([[0.16,0.02],[0.186,0.022],[0.188,0.045],[0.186,0.066],[0.16,0.068]], 28).scale(0.7, 1, 1), web, -0.004, 0, 0, H);
  A(rbox(0.012, 0.04, 0.05, 0.004), blk, 0.13, 0.044, 0, H);
  const belt = (m, th, y, out) => { onEll(m, 0.131, 0.187, th, y, out); m.position.x -= 0.004; return m; };
  belt(A(rbox(0.05, 0.1, 0.085, 0.014), coy, 0, 0, 0, H), -62, 0.01, 0.026); belt(A(rbox(0.054, 0.03, 0.09, 0.006), coyD, 0, 0, 0, H), -62, 0.052, 0.028);
  belt(A(rbox(0.06, 0.13, 0.09, 0.02), od, 0, 0, 0, H), -128, -0.01, 0.03); belt(A(C(0.017, 0.02, 12), blk, 0, 0, 0, H), -128, 0.062, 0.03);   // canteen
  belt(A(rbox(0.064, 0.012, 0.094, 0.003), web, 0, 0, 0, H), -128, 0.02, 0.03);
  belt(A(rbox(0.055, 0.09, 0.1, 0.012), coy, 0, 0, 0, H), 136, 0.012, 0.028); belt(A(rbox(0.006, 0.03, 0.03, 0.002), mats.red, 0, 0, 0, H), 136, 0.015, 0.057);
  for(const th of [-32, -14]){ belt(A(rbox(0.026, 0.075, 0.034, 0.005), coy, 0, 0, 0, H), th, 0.02, 0.014); belt(A(rbox(0.03, 0.022, 0.038, 0.004), coyD, 0, 0, 0, H), th, 0.052, 0.016); }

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
    A(rbox(0.014, 0.0085, 0.036, 0.003), brow, 0.1065, 0.1035, 0.031*s, HD).rotation.set(-0.12*s, -0.42*s, 0);  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  for(const s of [-1,1]){   // open eyes: white, iris, upper lid
    A(ell(0.008, 0.0075, 0.0135, 12, 8), M(0xd9d2c4, sm()), 0.0975, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0062, 0.0062, 10, 8), M(0x2a1d14, sm()), 0.1045, 0.081, 0.0305*s, HD);
    A(ell(0.0095, 0.0045, 0.0165, 12, 8), skinD, 0.0985, 0.0885, 0.031*s, HD);
  }
  A(ell(0.013, 0.007, 0.024, 12, 8), skinD, 0.088, 0.013, 0, HD);   // lower lip
  // ---------- short full beard and moustache ----------
  A(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI*2, 0.5*Math.PI, 0.5*Math.PI).scale(0.076, 0.068, 0.0695), beardM, 0.0235, 0.022, 0, HD);
  A(ell(0.029, 0.024, 0.034, 14, 10), beardM, 0.079, -0.008, 0, HD);
  for(const s of [-1,1]){
    const mo = A(ell(0.009, 0.0065, 0.02, 12, 8), beardM, 0.0985, 0.0265, 0.015*s, HD); mo.rotation.set(0.28*s, -0.35*s, 0);
    A(ell(0.012, 0.022, 0.008, 10, 8), beardM, 0.078, 0.014, 0.04*s, HD);
    A(ell(0.022, 0.05, 0.007, 10, 8), beardM, 0.021, 0.07, 0.0745*s, HD);          // sideburn into beard
    A(ell(0.026, 0.03, 0.006, 10, 8), brow, 0.018, 0.108, 0.074*s, HD);              // hair at the temple
  }
  A(rbox(0.006, 0.005, 0.03, 0.002), skinD, 0.1, 0.0165, 0, HD);
  // ---------- beret: sweatband in team colour, crown pulled down over the right ear ----------
  const BT = new THREE.Group(); HD.add(BT); BT.position.set(0.004, 0.138, 0); BT.rotation.set(0.05, 0, 0.10);
  A(new THREE.CylinderGeometry(0.094, 0.098, 0.024, 32).scale(1.05, 1, 0.86), team, 0, 0, 0, BT);
  A(new THREE.TorusGeometry(0.0975, 0.0035, 6, 36).rotateX(Math.PI/2).scale(1.05, 1, 0.86), blk, 0, -0.011, 0, BT);
  {
    const g = new THREE.SphereGeometry(1, 36, 18), P = g.attributes.position;
    for(let i=0;i<P.count;i++){ let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const a = Math.atan2(z, x), rr = Math.hypot(x, z), fold = 1 + 0.022*Math.sin(a*5+0.6)*rr;
      const side = Math.max(0, z), left = Math.max(0, -z);
      x *= 0.122*fold; const zz = z*(0.112 + 0.026*side - 0.012*left)*fold;
      let yy = y*(y > 0 ? 0.062 : 0.034) + 0.03 + 0.012*Math.max(0, x/0.12)*(1-side);
      yy -= 0.062*side*side; yy += 0.016*left;
      P.setXYZ(i, x - 0.004, yy, zz + 0.004); }
    g.computeVertexNormals(); add(g, beretM, 0, 0, 0, BT);
  }
  A(tube([V(0.09,0.02,0.04), V(0.075,0.055,0.07), V(0.02,0.055,0.095), V(-0.05,0.045,0.085)], 0.0035, 18, 5), beretD, 0, 0, 0, BT);   // fold
  add(C(0.006, 0.006, 8), beretD, -0.004, 0.092, 0.0, BT);
  const bd = A(rbox(0.006, 0.034, 0.03, 0.003), beretD, 0.107, 0.028, -0.034, BT); bd.rotation.set(0, 0.3, 0.05);                     // plain backing
  const bg = add(C(0.0095, 0.005, 14), mats.brass, 0.111, 0.029, -0.0345, BT); bg.rotation.set(0, 0.3, Math.PI/2);                    // plain round badge
  for(const s of [-1,1]) strap(BT, V(-0.1, -0.006, 0.006*s), V(-0.112, -0.055, 0.016*s), 0.01, 0.003, blk, V(-1,0,0));              // ribbon tails
  // earpiece and cable
  add(C(0.009, 0.01, 10), blk, 0.0, 0.074, -0.089, HD).rotation.x = Math.PI/2;
  A(tube([V(0, 0.07, -0.092), V(-0.012, 0.03, -0.088), V(-0.022, -0.02, -0.078), V(-0.02, -0.075, -0.075)], 0.0028, 14, 5), blk, 0, 0, 0, HD);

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
    // rolled sleeve and bare forearm
    A(lathe([[0.04,-0.112],[0.05,-0.11],[0.0525,-0.098],[0.0525,-0.07],[0.05,-0.05],[0.047,0.0],[0.03,0.03],[0.0004,0.044]], 18).scale(1, 1, 0.95), uni, 0, 0, 0, FAr);
    A(new THREE.TorusGeometry(0.0505, 0.0045, 6, 20).rotateX(Math.PI/2), uni, 0, -0.08, 0, FAr);
    A(capsule(LFA, 0.042, 0.0285, 16, [[0.044,-0.09],[0.037,-0.17],[0.03,-0.235]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0318, 0.0318, 0.02, 16), blk, 0, -0.222, 0, FAr);        // watch
      const w = add(C(0.016, 0.009, 14), gunD, 0, 0, 0, FAr); onLimb(w, s, 0, -0.222, 0.033); w.rotation.z = Math.PI/2;
      const w2 = add(C(0.0125, 0.002, 14), glassM, 0, 0, 0, FAr); onLimb(w2, s, 0, -0.222, 0.038); w2.rotation.z = Math.PI/2; }
    else A(new THREE.TorusGeometry(0.031, 0.004, 6, 16).rotateX(Math.PI/2), od, 0, -0.226, 0, FAr);    // cord bracelet
    // fingerless glove
    A(new THREE.CylinderGeometry(0.036, 0.032, 0.034, 14).scale(1, 1, 0.82), glove, 0, -0.006, 0, HA);
    A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, -0.004, 0.028*s, HA);               // velcro strap
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(rbox(0.066, 0.058, 0.008, 0.003), gloveD, 0, -0.05, 0.016*s, HA);               // back padding
    A(rbox(0.08, 0.018, 0.012, 0.004), gloveD, 0, -0.088, 0.016*s, HA);               // knuckle guard
    A(rbox(0.06, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.016*s, HA);          // palm patch
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(new THREE.CylinderGeometry(r*1.12, r*1.12, l1*0.42, 10), glove, 0, -l1*0.24, 0, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.004, 0.012, 0.012, 0.0015), M(0xd0a084, sm()), 0, -0.027, 0.0085*s, J[p+'thumb2']);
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
    // reinforced knee patch sewn on the trousers
    A(ell(0.014, 0.075, 0.046, 14, 10), uni, 0.052, -0.03, 0, SH);
    for(const y of [-0.085, 0.022]) A(rbox(0.006, 0.004, 0.06, 0.0015), uni, 0.058, y, 0, SH);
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
  // drop holster on the right thigh
  { const TH = J.r_thigh, hl = m => onLimb(m, 1, 0, 0, 0);
    A(new THREE.CylinderGeometry(0.083, 0.08, 0.024, 18).scale(1, 1, 0.95), web, 0, -0.2, 0, TH);
    const put = (m, a, y, r) => onLimb(m, 1, a, y, r);
    put(A(rbox(0.012, 0.15, 0.075, 0.005), blk, 0, 0, 0, TH), -26, -0.17, 0.088);
    put(A(rbox(0.032, 0.13, 0.042, 0.007), blk, 0, 0, 0, TH), -26, -0.17, 0.106);
    put(A(rbox(0.024, 0.07, 0.034, 0.006), gunD, 0, 0, 0, TH), -34, -0.085, 0.108);
    put(A(rbox(0.036, 0.018, 0.05, 0.004), gunD, 0, 0, 0, TH), -26, -0.108, 0.107);
    put(A(rbox(0.006, 0.17, 0.03, 0.002), web, 0, 0, 0, TH), -20, -0.03, 0.092); }

  // =====================================================================
  // MPT-76 battle rifle (7.62 mm), parented to the right hand through the 'rifle' joint
  // =====================================================================
  const R = J.rifle, rx = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, R); m.rotation.z = Math.PI/2; return m; };
  const rz = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, R); m.rotation.x = Math.PI/2; return m; };
  extrude([[-0.012,0.02],[0.215,0.022],[0.215,-0.014],[0.165,-0.02],[-0.012,-0.02]], 0.03, gun, 0, R, 0.004);            // upper receiver
  extrude([[-0.012,-0.016],[0.2,-0.016],[0.206,-0.075],[0.118,-0.078],[0.108,-0.056],[0.0,-0.056]], 0.028, gun, 0, R, 0.004); // lower with flared well
  A(rbox(0.096, 0.012, 0.036, 0.004), gunD, 0.161, -0.074, 0, R);
  extrude([[0.124,-0.07],[0.198,-0.07],[0.204,-0.125],[0.217,-0.188],[0.142,-0.2],[0.13,-0.135]], 0.027, blk, 0, R, 0.004);  // 20-round magazine
  A(rbox(0.086, 0.014, 0.034, 0.004), gunD, 0.181, -0.198, 0, R).rotation.z = -0.16;
  for(let i=0;i<3;i++) A(rbox(0.066, 0.004, 0.0295, 0.0012), gunD, 0.166 + i*0.004, -0.11 - i*0.025, 0, R).rotation.z = -0.13;
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, R, 0.005); // pistol grip
  for(let i=0;i<4;i++) A(rbox(0.036, 0.003, 0.0315, 0.001), gunD, 0.033 - i*0.004, -0.095 - i*0.016, 0, R);
  A(rbox(0.066, 0.006, 0.012, 0.002), gun, 0.086, -0.086, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.08, -0.068, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){
    rz(C(0.007, 0.004, 10), gunD, 0.036, -0.03, 0.0155*s); A(rbox(0.02, 0.005, 0.003, 0.001), metal, 0.045, -0.027, 0.018*s, R);
    A(rbox(0.05, 0.02, 0.003, 0.001), gunD, 0.155, -0.045, 0.0155*s, R);
    for(const x of [0.012, 0.19]) rz(C(0.0035, 0.004, 8), metal, x, -0.024, 0.0155*s);
  }
  A(rbox(0.075, 0.02, 0.002, 0.0008), gunD, 0.128, 0.004, 0.0155, R);                  // ejection port
  A(rbox(0.016, 0.014, 0.009, 0.002), gun, 0.074, 0.01, 0.018, R);
  rx(C(0.007, 0.022, 8), gun, 0.048, 0.008, 0.018);                                     // forward assist
  A(rbox(0.026, 0.009, 0.056, 0.002), gunD, -0.004, 0.0215, 0, R);                      // charging handle
  A(rbox(0.018, 0.01, 0.003, 0.001), metal, 0.112, -0.026, -0.0155, R);
  // telescoping stock on a six-position tube
  rx(C(0.0165, 0.17, 12), gun, -0.08, -0.004, 0); rx(C(0.021, 0.014, 12), gunD, -0.018, -0.004, 0);
  extrude([[-0.075,0.016],[-0.222,0.022],[-0.226,-0.104],[-0.206,-0.108],[-0.176,-0.05],[-0.082,-0.03]], 0.04, blk, 0, R, 0.006);
  extrude([[-0.12,0.018],[-0.215,0.022],[-0.215,0.034],[-0.135,0.03]], 0.034, blk, 0, R, 0.004);
  A(rbox(0.014, 0.13, 0.044, 0.005), rub, -0.23, -0.041, 0, R);
  for(let i=0;i<4;i++) A(rbox(0.004, 0.006, 0.045, 0.001), gunD, -0.236, -0.085 + i*0.028, 0, R);
  A(rbox(0.03, 0.01, 0.016, 0.003), gunD, -0.115, -0.034, 0, R);
  // octagonal quad-rail handguard with vent slots
  const hg = add(new THREE.CylinderGeometry(0.031, 0.031, 0.285, 8), gun, 0.358, 0, 0, R); hg.rotation.set(Math.PI/8, 0, Math.PI/2);
  rx(C(0.034, 0.02, 14), gunD, 0.222, 0, 0);
  A(rbox(0.49, 0.009, 0.022, 0.002), gun, 0.255, 0.031, 0, R);
  for(let i=0;i<30;i++) A(rbox(0.007, 0.004, 0.023, 0.001), gunD, 0.018 + i*0.0163, 0.037, 0, R);
  for(let i=0;i<14;i++) A(rbox(0.007, 0.004, 0.021, 0.001), gunD, 0.25 + i*0.018, -0.031, 0, R);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){ rz(C(0.0055, 0.003, 8), blk, 0.26 + i*0.05, 0.021, 0.0215*s).rotation.x = Math.PI/2 - s*Math.PI/4; }
    for(let i=0;i<12;i++) A(rbox(0.007, 0.019, 0.004, 0.001), gunD, 0.262 + i*0.018, 0, 0.0305*s, R);
  }
  // angled hand stop, folded sights
  extrude([[0.33,-0.03],[0.41,-0.03],[0.4,-0.044],[0.375,-0.068],[0.358,-0.07],[0.345,-0.05]], 0.026, blk, 0, R, 0.004);
  A(rbox(0.028, 0.012, 0.02, 0.003), gunD, 0.482, 0.043, 0, R); A(new THREE.TorusGeometry(0.009, 0.0025, 6, 14), gunD, 0.482, 0.056, 0, R).rotation.y = Math.PI/2;
  A(rbox(0.026, 0.012, 0.02, 0.003), gunD, 0.018, 0.043, 0, R); rz(C(0.009, 0.014, 12), gunD, 0.018, 0.054, 0);
  // barrel, gas block, long slotted flash hider
  rx(C(0.0105, 0.15, 12), gun, 0.572, 0, 0); A(rbox(0.026, 0.032, 0.024, 0.004), gunD, 0.516, 0.004, 0, R);
  rx(C(0.0135, 0.06, 12), gunD, 0.672, 0, 0); rx(C(0.0142, 0.006, 12), gun, 0.645, 0, 0); rx(C(0.0142, 0.006, 12), gun, 0.7, 0, 0);
  for(let i=0;i<3;i++) A(rbox(0.036, 0.0285, 0.003, 0.001), blk, 0.673, 0, 0, R).rotation.x = i*Math.PI/3;
  // prismatic 4x day sight with a small reflex on top
  A(rbox(0.1, 0.014, 0.034, 0.003), gunD, 0.115, 0.043, 0, R);
  for(const x of [0.09, 0.14]) rz(C(0.0065, 0.01, 8), metal, x, 0.043, -0.021);
  extrude([[0.055,0.048],[0.175,0.048],[0.185,0.06],[0.185,0.1],[0.16,0.104],[0.13,0.092],[0.055,0.092]], 0.042, gun, 0, R, 0.006);
  rx(C(0.021, 0.02, 16), gunD, 0.192, 0.08, 0); rx(C(0.018, 0.002, 16), glassM, 0.203, 0.08, 0);
  rx(C(0.018, 0.034, 16), rub, 0.042, 0.072, 0); rx(C(0.014, 0.002, 14), glassM, 0.0245, 0.072, 0);
  add(C(0.009, 0.012, 10), gunD, 0.1, 0.098, 0, R); rz(C(0.009, 0.012, 10), gunD, 0.1, 0.072, 0.026);
  A(rbox(0.04, 0.006, 0.026, 0.002), gunD, 0.145, 0.104, 0, R);
  for(const s of [-1,1]) A(rbox(0.006, 0.026, 0.003, 0.001), gunD, 0.158, 0.118, 0.012*s, R);
  A(rbox(0.006, 0.003, 0.027, 0.001), gunD, 0.158, 0.131, 0, R); A(rbox(0.002, 0.022, 0.022, 0.0005), glassM, 0.158, 0.118, 0, R);
  // laser module on the top rail, light on the left
  A(rbox(0.07, 0.026, 0.05, 0.004), blk, 0.42, 0.051, 0, R);
  for(const z of [-0.013, 0.013]) rx(C(0.007, 0.003, 10), glassM, 0.456, 0.053, z);
  A(tube([V(0.386, 0.05, 0.016), V(0.36, 0.045, 0.026), V(0.33, 0.034, 0.03), V(0.3, 0.02, 0.031)], 0.0025, 14, 5), blk, 0, 0, 0, R);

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
  // CHECKED SCARF: thick wrapped folds round the neck with a pointed drape over the chest (after BULK, chest space)
  // =====================================================================
  {
    const n = 64, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    g.fillStyle = '#a79a72'; g.fillRect(0,0,n,n); g.fillStyle = '#3a3a28';
    for(let i=0;i<8;i++) for(let j=0;j<8;j++){ if((i+j)%2) g.fillRect(i*8+1, j*8+1, 6, 6); else { g.fillRect(i*8+3, j*8, 2, 8); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const sh = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); sh.userData.ao = true; sh.userData.preview = ['#857b58']; sh.side = THREE.DoubleSide;
    const wrap = (y0, rx_, rz_, r, tiltF, wob, ph) => { const pts = [];
      for(let i=0;i<24;i++){ const a = i/24*Math.PI*2; pts.push(V(0.012 + Math.cos(a)*(rx_ + wob*Math.sin(3*a+ph)), y0 - tiltF*Math.cos(a) + wob*Math.sin(2*a+ph), Math.sin(a)*(rz_ + wob*Math.cos(4*a+ph)))); }
      return add(cuv(tube(pts, r, 60, 9, true), 6), sh, 0, 0, 0, CH); };
    wrap(0.282, 0.112, 0.138, 0.027, 0.022, 0.005, 0.4);
    wrap(0.312, 0.098, 0.112, 0.025, 0.018, 0.005, 2.0);
    wrap(0.262, 0.128, 0.150, 0.020, 0.030, 0.004, 3.4);
    // drape: curved triangle that follows the chest, thicker at the top
    const rows = 9, cols = 12, pos = [], idx = [];
    const front = (y, z) => { const r = 0.151*(1 - 0.10*Math.max(0, (y-0.12)/0.14)); return r*Math.sqrt(Math.max(0.05, 1 - Math.pow(z/0.27, 2))); };
    for(const lay of [0.022, 0.006]) for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){ const u = i/rows, v = j/cols*2-1;
      const y = 0.25 - 0.165*u - 0.02*(1-Math.abs(v))*u, z = v*0.125*(1 - 0.93*u) + 0.012*u;
      pos.push(front(y, z) + lay + 0.005*Math.sin(v*9+u*3)*(1-u), y, z); }
    const N = (rows+1)*(cols+1);
    for(let l=0;l<2;l++) for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){ const a = l*N + i*(cols+1)+j, b = a+1, c = a+cols+1, d = c+1; if(l) idx.push(a,b,c, b,d,c); else idx.push(a,c,b, b,c,d); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dg.setIndex(idx); dg.computeVertexNormals();
    add(cuv(dg, 6), sh, 0, 0, 0, CH);
    const kn = add(cuv(ell(0.03, 0.026, 0.036, 14, 10), 6), sh, 0.158, 0.232, -0.012, CH); kn.rotation.z = -0.4;      // tucked knot
  }
  // rifle sling: hangs in a slack loop from the front swivel to the stock
  {
    const a = V(0.47, -0.024, -0.03), b = V(-0.17, -0.05, -0.022);
    A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, a.x, a.y, a.z, R); A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, b.x, b.y, b.z, R);
    const pts = new THREE.CatmullRomCurve3([a, V(0.43, -0.075, -0.034), V(0.31, -0.135, -0.036), V(0.17, -0.205, -0.04), V(0.03, -0.215, -0.045), V(-0.09, -0.175, -0.036), V(-0.165, -0.1, -0.026), b]).getPoints(16);
    for(let i=0;i<pts.length-1;i++){ const t = pts[i+1].clone().sub(pts[i]); strap(R, pts[i], pts[i+1], 0.026, 0.004, od, V(-t.y, t.x, 0), 0.006); }
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
