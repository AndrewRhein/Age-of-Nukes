// Russian CBRN (RKhBZ) reconnaissance trooper: hooded rubber L-1 type suit, gas mask with cheek filter, a chest-hung
// dosimeter in the left hand, a long probe wand in the right, AK-74M slung across the back. Built on the shared
// jointed base figure. Axes: +X front, +Y up, +Z his right.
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
  const setW = (o, m) => { root.updateMatrixWorld(true); const s = V(1,1,1);
    o.parent.matrixWorld.clone().invert().multiply(m).decompose(o.position, o.quaternion, s); root.updateMatrixWorld(true); };
  // body attitude: careful forward step, knees bent, torso leaning over the probe, eyes on the ground ahead
  J.hips.position.y = 0.885;
  J.hips.rotation.set(0, -8*D, -5*D);
  J.spine.rotation.set(0, 2*D, -9*D);
  J.chest.rotation.set(0, 6*D, -7*D);
  J.neck.rotation.set(0, 2*D, 3*D);
  J.head.rotation.set(0, 6*D, -7*D);
  J.l_clavicle.rotation.set(0, -8*D, 0);
  J.r_clavicle.rotation.set(0, 10*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.095, -0.135), V(1, 0, -0.16), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.24, 0.095, 0.15), V(1, 0, 0.4), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 7*D, 0)); setWQ(J.r_foot, qEuler(0, -24*D, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [58, 72] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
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
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  // probe wand: pistol grip in the right hand, shaft pointing down and forward
  const WH = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const WW = new THREE.Matrix4().compose(V(0.45, 1.10, 0.27), qEuler(0, 5*D, -50*D, 'YZX'), V(1,1,1));
  WW.clone().multiply(WH).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.5, -0.5, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  setW(joint('probe', 'r_hand', 0, 0, 0), WW);
  // dosimeter box: hangs from the neck, steadied by the left hand on its side handle
  const MW = new THREE.Matrix4().compose(V(0.45, 1.075, -0.10), qEuler(0, 10*D, 24*D, 'YZX'), V(1,1,1));
  setW(joint('meter', 'chest', 0, 0, 0), MW);
  const LH = handInRifle(V(0, 0, -0.128), V(0, 1, 0), -34*D, -1, V(0.006, -0.073, 0.031));
  MW.clone().multiply(LH).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.3, -0.7, -1.2), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  // AK-74M flat across the back, muzzle up over the left shoulder
  const rifle = joint('rifle', 'chest', 0, 0, 0), dir = V(0.02, 0.84, -0.54).normalize(), out = V(1, 0, 0);
  out.sub(dir.clone().multiplyScalar(out.dot(dir))).normalize();
  rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, new THREE.Vector3().crossVectors(out, dir), out));
  rifle.position.copy(V(-0.198, 0.045, 0.0).addScaledVector(dir, -0.17));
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
  id:'ru-cbrn', name:'Russian CBRN Trooper', nation:'Russia',
  role:'CBRN reconnaissance: detects and marks contamination',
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
  // rubberised fabric: nearly plain grey-green with faint mottling and a slight sheen; digital flora for the webbing
  const uni = marpat(5, '#66705a', [['#5f6954', 30, 9], ['#6c7660', 24, 7]], '#66705a'); uni.roughness = 0.5;
  const cover = marpat(9, '#59643f', [['#39452a', 36, 6], ['#77704a', 20, 4], ['#24261c', 22, 3]], '#4b5535');
  const suitD = paint(0x4b5444, sm({roughness:0.5})), web = paint(0x4a4c36, sm()), webD = paint(0x35372a, sm());
  const od = paint(0x4f5a3c, sm()), yel = paint(0xd0a024, sm()), tanM = paint(0x9a8b62, sm());
  const mask = M(0x24272a, sm({roughness:0.45})), maskD = M(0x15171a, sm({roughness:0.5})), can = paint(0x59664a, sm({roughness:0.55}));
  const glove = M(0x23262a, sm({roughness:0.5})), gloveD = M(0x17191c, sm({roughness:0.5}));
  const bootM = M(0x33382f, sm({roughness:0.5})), bootD = M(0x272b25, sm({roughness:0.5})), sole = M(0x1b1d1a, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const metal = M(0x7a7f82, sm({roughness:0.4})), alu = M(0xa9aeb0, sm({roughness:0.4}));
  const glassM = M(0x7fb0bd, sm({roughness:0.1})), white = M(0xdedbcd, sm()), team = mats.team;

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
  let fs = 77; const rnd = () => (fs = (fs*16807) % 2147483647) / 2147483647;
  // soft fold / wrinkle ring round a rubber limb
  const fold = (parent, y, r, kx=1, kz=0.94, t=0.006) => { t *= 0.75; r += 0.001; const m = A(new THREE.TorusGeometry(r, t, 6, 18), uni, 0, y, 0, parent);
    m.scale.set(kx, kz, 1); m.rotation.set(Math.PI/2 + (rnd()-0.5)*0.75, (rnd()-0.5)*0.75, 0); return m; };
  const ringStrap = (parent, y, r, mat=webD, h=0.02, kz=0.95, kx=1) => A(new THREE.CylinderGeometry(r, r, h, 18).scale(kx, 1, kz), mat, 0, y, 0, parent);
  const buckle = (parent, s, ang, y, r) => { onLimb(A(rbox(0.008, 0.028, 0.026, 0.003), metal, 0, 0, 0, parent), s, ang, y, r);
    onLimb(A(rbox(0.008, 0.012, 0.05, 0.002), webD, 0, 0, 0, parent), s, ang-20, y, r+0.001); };

  // ---------- hips and smock ----------
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
  A(lathe([[0.176,-0.155],[0.205,-0.15],[0.203,-0.10],[0.192,-0.04],[0.176,0.03],[0.165,0.08],[0.0004,0.081]], 26).scale(0.72, 1, 1), uni, -0.002, 0, 0, H); // smock skirt
  A(new THREE.TorusGeometry(0.203, 0.006, 6, 30).rotateX(Math.PI/2).scale(0.72, 1, 1), suitD, -0.002, -0.150, 0, H);
  A(lathe([[0,-0.135],[0.156,-0.13],[0.162,-0.06],[0.160,0.04],[0.157,0.12],[0.158,0.2],[0,0.205]], 24).scale(0.72, 1, 1), uni, 0, 0, 0, SP);
  for(const y of [0.05, 0.13]){ const t = A(new THREE.TorusGeometry(0.157, 0.007, 6, 26), uni, 0, y, 0, SP); t.scale.set(0.72, 1, 1); t.rotation.set(Math.PI/2 + (rnd()-0.5)*0.16, (rnd()-0.5)*0.12, 0); }
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  for(const y of [-0.03, 0.05]){ const t = A(new THREE.TorusGeometry(0.166, 0.006, 6, 26), uni, 0, y, 0, CH); t.scale.set(0.67, 1, 1); t.rotation.set(Math.PI/2, (rnd()-0.5)*0.2, 0); }
  // gas-tight chest flap with peg fasteners
  A(rbox(0.016, 0.26, 0.055, 0.005), uni, 0.112, 0.09, 0.03, CH).rotation.z = 0.02;
  A(rbox(0.006, 0.25, 0.006, 0.002), suitD, 0.121, 0.09, 0.054, CH);
  for(const y of [0.0, 0.07, 0.14, 0.2]){ A(rbox(0.008, 0.014, 0.05, 0.003), suitD, 0.121, y, 0.036, CH); add(C(0.007, 0.012, 8), blk, 0.126, y, 0.05, CH).rotation.z = Math.PI/2; }

  // ---------- neck and hood ----------
  A(lathe([[0.13,-0.045],[0.116,-0.02],[0.098,0.015],[0.092,0.05],[0.096,0.09],[0.09,0.12],[0,0.125]], 22), uni, -0.006, 0, 0, NK);
  for(const y of [-0.012, 0.03, 0.075]) fold(NK, y, y < 0 ? 0.111 : 0.094, 1, 1, 0.007);
  ringStrap(NK, 0.05, 0.103, webD, 0.018, 1);                                      // neck strap
  A(rbox(0.012, 0.026, 0.03, 0.003), metal, 0.100, 0.05, 0.02, NK);
  A(rbox(0.006, 0.014, 0.05, 0.002), webD, 0.103, 0.05, -0.02, NK).rotation.y = 0.2;
  A(ell(0.094, 0.108, 0.076, 20, 14), mask, 0.006, 0.086, 0, HD);                    // mask harness / head under the hood
  const HC = V(-0.004, 0.092, 0), HR = [0.122, 0.134, 0.104];
  const hoodP = (a, ph, k=1) => { const bk = Math.max(0, -Math.cos(a)); return V(HC.x + HR[0]*k*Math.cos(a) - 0.012*bk, HC.y + HR[1]*k*Math.sin(a)*Math.cos(ph) - (Math.cos(ph) < 0 ? 0.012*Math.sin(a) : 0) + 0.012*bk, HR[2]*k*Math.sin(a)*Math.sin(ph)); };
  { const nP = 32, nA = 14, a0 = 50*D, pos = [], idx = [];
    for(let i=0;i<=nA;i++) for(let j=0;j<=nP;j++){ const q = hoodP(a0 + (Math.PI-a0)*i/nA, j/nP*Math.PI*2, 1 + 0.012*Math.sin(j/nP*Math.PI*2*5)*Math.sin(i/nA*Math.PI)); pos.push(q.x, q.y, q.z); }
    for(let i=0;i<nA;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const hm = uni.clone(); hm.side = THREE.DoubleSide; hm.userData = uni.userData; add(cuv(g), hm, 0, 0, 0, HD);
    const rim = []; for(let j=0;j<28;j++) rim.push(hoodP(a0, j/28*Math.PI*2, 1.0)); add(tube(rim, 0.0085, 56, 7, true), suitD, 0, 0, 0, HD);
    const seam = []; for(let i=0;i<=12;i++) seam.push(hoodP(a0 + (Math.PI-a0)*i/12, 0, 1.012)); add(tube(seam, 0.004, 24, 5), suitD, 0, 0, 0, HD);
    // team-colour band round the hood
    const bp = []; for(let j=0;j<=18;j++){ const t = (48 + j*264/18)*D, y = 0.05, k = Math.sqrt(1 - Math.pow(y/HR[1], 2))*1.03; bp.push(V(HC.x + HR[0]*k*Math.cos(t) - 0.014*Math.max(0, -Math.cos(t)), HC.y + y + 0.006, HR[2]*k*Math.sin(t))); }
    for(let j=0;j<18;j++) strap(HD, bp[j], bp[j+1], 0.026, 0.007, team, bp[j].clone().add(bp[j+1]).multiplyScalar(0.5).sub(V(HC.x, HC.y+0.056, 0)), 0.006);
    // drawstrings
    for(const s of [-1,1]){ const q = hoodP(a0, Math.PI*0.86*s, 1.02); rod(HD, q, V(q.x+0.012, q.y-0.06, q.z), 0.003, tanM, 6); add(new THREE.SphereGeometry(0.006, 8, 6), blk, q.x+0.012, q.y-0.062, q.z, HD); }
  }
  // ---------- gas mask ----------
  A(ell(0.076, 0.098, 0.074, 22, 16), mask, 0.032, 0.07, 0, HD);
  A(ell(0.05, 0.045, 0.05, 16, 12), mask, 0.072, 0.018, 0, HD);                     // chin / nose cup
  A(ell(0.03, 0.03, 0.02, 12, 8), mask, 0.106, 0.062, 0, HD);                       // nose
  A(rbox(0.02, 0.012, 0.10, 0.004), maskD, 0.092, 0.137, 0, HD).rotation.z = 0.4;   // brow ridge
  for(const s of [-1,1]){
    const g = new THREE.Group(); HD.add(g); g.position.set(0.096, 0.095, 0.037*s); g.quaternion.setFromUnitVectors(V(1,0,0), V(0.9, 0.05, 0.38*s).normalize());
    add(C(0.0325, 0.022, 18), maskD, 0, 0, 0, g).rotation.z = Math.PI/2;            // eyepiece housing
    add(new THREE.TorusGeometry(0.029, 0.0045, 6, 20), metal, 0.011, 0, 0, g).rotation.y = Math.PI/2;
    A(ell(0.007, 0.0265, 0.0265, 16, 8), glassM, 0.011, 0, 0, g);
    A(rbox(0.006, 0.014, 0.036, 0.002), maskD, 0.05, 0.125, 0.066*s, HD).rotation.y = -0.9*s;   // head-harness straps
    A(rbox(0.006, 0.014, 0.036, 0.002), maskD, 0.052, 0.045, 0.069*s, HD).rotation.y = -0.9*s;
    A(rbox(0.01, 0.018, 0.014, 0.003), metal, 0.062, 0.048, 0.066*s, HD).rotation.y = -0.9*s;
  }
  rod(HD, V(0.095, 0.02, 0), V(0.134, 0.012, 0), 0.028, maskD, 16);                 // speech diaphragm / outlet valve
  rod(HD, V(0.134, 0.012, 0), V(0.139, 0.011, 0), 0.023, metal, 16);
  for(const z of [-0.012, 0, 0.012]) A(rbox(0.004, 0.032, 0.004, 0.0015), maskD, 0.140, 0.011, z, HD);
  { // screw-in filter canister on the left cheek, plugged port on the right
    const a = V(0.082, 0.014, -0.04), d = V(0.62, -0.26, -0.74).normalize(), q = t => a.clone().addScaledVector(d, t);
    rod(HD, a, q(0.05), 0.024, maskD, 14); rod(HD, q(0.042), q(0.052), 0.034, gunD, 16);
    rod(HD, q(0.05), q(0.112), 0.047, can, 22); for(const t of [0.058, 0.082, 0.106]) rod(HD, q(t-0.003), q(t+0.003), 0.0495, od, 22);
    rod(HD, q(0.112), q(0.118), 0.034, od, 18); rod(HD, q(0.118), q(0.121), 0.018, blk, 12);
    rod(HD, V(0.082, 0.014, 0.04), V(0.118, -0.002, 0.082), 0.022, maskD, 14); rod(HD, V(0.114, 0, 0.077), V(0.121, -0.004, 0.086), 0.025, gunD, 8);
  }

  // ---------- arms and gloved hands ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, 0, 0.08*s, CL);
    A(ell(0.06, 0.072, 0.057, 16, 12), uni, 0, -0.035, 0.008*s, UA);
    A(capsule(LUA, 0.054, 0.047, 16, [[0.058,-0.11],[0.054,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    for(const [y, r] of [[-0.125,0.057],[-0.25,0.05],[-0.278,0.048]]) fold(UA, y, r);
    A(new THREE.CylinderGeometry(0.0605, 0.0605, 0.036, 18).scale(1, 1, 0.96), team, 0, -0.203, 0, UA);  // armband
    limbSeam(UA, s, -60, [[-0.04, 0.054], [-0.12, 0.058], [-0.26, 0.049]], 0.006, 0.004, suitD);
    A(capsule(LFA-0.02, 0.048, 0.039, 16, [[0.051,-0.06],[0.046,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    for(const [y, r] of [[-0.035,0.049],[-0.085,0.051]]) fold(FAr, y, r);
    A(lathe([[0.036,-0.262],[0.041,-0.24],[0.051,-0.16],[0.054,-0.13],[0.05,-0.125]], 18).scale(1, 1, 0.94), glove, 0, 0, 0, FAr); // long gauntlet over the sleeve
    A(new THREE.TorusGeometry(0.0525, 0.004, 6, 18), gloveD, 0, -0.128, 0, FAr).rotation.x = Math.PI/2;
    ringStrap(FAr, -0.205, 0.0475, webD, 0.016, 0.94); buckle(FAr, s, 0, -0.205, 0.048);
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA);
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);
    A(rbox(0.07, 0.07, 0.006, 0.0025), gloveD, 0, -0.052, 0.0145*s, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r0] = FING[f], r = r0*1.06;
      A(capsule(l1, r, r*0.98, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.98, r*0.9, 10), glove, 0, 0, 0, J[p+f+'2']);
    }
    A(capsule(0.04, 0.0125, 0.012, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.0118, 0.0105, 10), glove, 0, 0, 0, J[p+'thumb2']);
  }

  // ---------- wader legs with moulded overboots ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.09, 0.066, 18, [[0.093,-0.09],[0.089,-0.22],[0.078,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    for(const [y, r] of [[-0.17,0.089],[-0.3,0.081],[-0.37,0.072]]) fold(TH, y, r, 1, 0.93, 0.007);
    limbSeam(TH, s, -30, [[-0.1, 0.09], [-0.22, 0.088], [-0.39, 0.069]], 0.007, 0.005, suitD);
    ringStrap(TH, -0.235, 0.0905, webD, 0.022, 0.93); buckle(TH, s, 14, -0.235, 0.088);
    A(capsule(0.3, 0.068, 0.056, 16, [[0.071,-0.08],[0.068,-0.17],[0.061,-0.26]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.09, 0.046, 14, 10), uni, -0.028, -0.115, 0, SH);
    A(rbox(0.014, 0.10, 0.08, 0.006), suitD, 0.064, -0.02, 0, SH);                  // vulcanised knee patch
    for(const [y, r] of [[-0.15,0.071],[-0.2,0.067],[-0.245,0.064]]) fold(SH, y, r, 1.03, 0.94, 0.007);
    ringStrap(SH, -0.1, 0.0735, webD, 0.02, 0.95, 1.05); buckle(SH, s, 10, -0.1, 0.073);
    A(lathe([[0.0004,-0.41],[0.054,-0.405],[0.055,-0.36],[0.058,-0.30],[0.064,-0.272],[0.066,-0.262],[0.0004,-0.26]], 18).scale(1.14, 1, 1), bootM, 0, 0, 0, SH);
    A(new THREE.TorusGeometry(0.0655, 0.005, 6, 20).rotateX(Math.PI/2).scale(1.14, 1, 1), bootD, 0, -0.264, 0, SH);
    for(const y of [-0.30, -0.345]){ ringStrap(SH, y, y > -0.32 ? 0.061 : 0.0575, bootD, 0.016, 1, 1.14); onLimb(A(rbox(0.012, 0.024, 0.02, 0.003), metal, 0, 0, 0, SH), s, 25, y, 0.062); }
    limbSeam(SH, s, -90, [[-0.27, 0.073], [-0.40, 0.062]], 0.008, 0.005, bootD);
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.02, 0.034, 0.044, 12, 8), bootD, -0.064, -0.055, 0, FT);
    strap(FT, V(0.05, 0.026, 0), V(0.05, -0.03, 0.053), 0.022, 0.006, webD, V(0, 0.6, 1), 0.01); strap(FT, V(0.05, 0.026, 0), V(0.05, -0.03, -0.053), 0.022, 0.006, webD, V(0, 0.6, -1), 0.01);
    A(rbox(0.026, 0.01, 0.024, 0.003), metal, 0.052, 0.027, 0, FT);
    A(rbox(0.19, 0.012, 0.004, 0.0015), bootD, 0.04, -0.062, 0.052*s, FT);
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
  // GEAR (added after the bulk step, so all sizes below are real metres on the final body)
  // =====================================================================
  const lat2 = (pts, kx, kz) => lathe(pts, 28).scale(kx, 1, kz);
  // belt with pouches in digital flora, gas-mask bag, canteen, sample tubes
  const BX = 0.174, BZ = 0.226, by = -0.055;
  A(lat2([[0.99,by-0.022],[1.0,by-0.022],[1.0,by+0.022],[0.99,by+0.022]].map(([r,y]) => [r*1, y]), BX, BZ), web, 0, 0, 0, SP);
  const onB = (g, m, th, y, out, t=0) => { const o = onEll(A(g, m, 0, 0, 0, SP), BX, BZ, th, y, out); return o; };
  onB(rbox(0.012, 0.05, 0.065, 0.004), metal, 0, by, 0.003); onB(rbox(0.006, 0.03, 0.042, 0.002), gunD, 0, by, 0.010);
  const pouch = (th, w, h, d, y, mat=cover) => { onB(rbox(d, h, w, 0.008), mat, th, y, d/2); onB(rbox(d+0.008, h*0.3, w+0.006, 0.006), mat, th, y+h*0.36, d/2+0.001);
    onB(rbox(0.006, h*0.26, 0.018, 0.002), webD, th, y+h*0.16, d+0.003); onB(C(0.006, 0.006, 8).rotateZ(Math.PI/2), blk, th, y+h*0.12, d+0.006);
    for(const k of [-1,1]) onB(rbox(0.006, 0.06, 0.012, 0.002), web, th + k*w*70, by, 0.003); };
  pouch(38, 0.085, 0.15, 0.045, by-0.035); pouch(66, 0.085, 0.15, 0.045, by-0.035); pouch(-34, 0.06, 0.095, 0.045, by-0.02);
  pouch(150, 0.10, 0.12, 0.055, by-0.03, od);
  // gas-mask bag at the left hip, with its own strap over the right shoulder
  pouch(-88, 0.21, 0.23, 0.085, by-0.085, od);
  onB(rbox(0.006, 0.10, 0.13, 0.003), cover, -88, by-0.12, 0.087);
  for(const k of [-1,1]) onB(rbox(0.008, 0.19, 0.016, 0.002), webD, -88 + k*16, by-0.08, 0.080);
  // roll of sample tubes at the back left
  onB(rbox(0.03, 0.09, 0.15, 0.008), tanM, -140, by-0.03, 0.013);
  for(let i=0;i<5;i++){ const th = -140 + (i-2)*7.2; onB(C(0.0115, 0.105, 10), i%2 ? alu : white, th, by-0.02, 0.036); onB(C(0.013, 0.018, 10), i%2 ? yel : mats.red, th, by+0.038, 0.036); }
  onB(rbox(0.006, 0.02, 0.15, 0.002), webD, -140, by-0.045, 0.048);
  // shoulder braces and their buckles
  const cc = V(0, 0.1, 0);
  for(const s of [-1,1]){
    strapPath(CH, [V(0.150,-0.16,0.10*s), V(0.160,-0.02,0.105*s), V(0.158,0.10,0.11*s), V(0.135,0.205,0.115*s), V(0.085,0.262,0.12*s), V(0.0,0.288,0.122*s), V(-0.085,0.262,0.12*s), V(-0.138,0.205,0.10*s), V(-0.158,0.10,0.07*s), V(-0.16,-0.03,0.05*s), V(-0.152,-0.17,0.05*s)], 0.032, 0.006, web, cc);
    A(rbox(0.01, 0.036, 0.044, 0.003), metal, 0.164, 0.05, 0.108*s, CH); A(rbox(0.008, 0.05, 0.04, 0.003), webD, 0.166, 0.0, 0.106*s, CH);
  }
  strap(CH, V(-0.166, 0.06, -0.075), V(-0.166, 0.06, 0.075), 0.03, 0.006, web, V(-1, 0, 0), 0.02);
  // personal dose badge and first-aid pouch on the chest
  A(rbox(0.022, 0.05, 0.036, 0.004), yel, 0.171, 0.115, 0.108, CH); A(rbox(0.006, 0.02, 0.024, 0.002), blk, 0.182, 0.12, 0.108, CH);
  A(rbox(0.035, 0.075, 0.06, 0.007), cover, 0.176, 0.10, -0.112, CH); A(rbox(0.038, 0.024, 0.064, 0.005), cover, 0.177, 0.132, -0.112, CH);
  // team-colour bars on both flanks of the smock
  for(const s of [-1,1]) for(const th of [68, 90, 112]){ onEll(A(rbox(0.008, 0.045, 0.045, 0.003), team, 0, 0, 0, SP), 0.153, 0.198, th*s, 0.075, 0.003); }

  // ---------- probe wand ----------
  const W = J.probe, wr = (x0, x1, r, mat, n=12, y=0, z=0) => rod(W, V(x0, y, z), V(x1, y, z), r, mat, n);
  extrude([[0.022,-0.02],[0.066,-0.02],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, W, 0.005);
  A(rbox(0.15, 0.045, 0.04, 0.006), od, 0.05, 0.0, 0, W);                           // handle housing
  A(rbox(0.05, 0.008, 0.026, 0.002), blk, 0.02, 0.025, 0, W); add(C(0.007, 0.01, 10), mats.red, 0.075, 0.027, 0, W);
  A(rbox(0.012, 0.022, 0.012, 0.003), gunD, 0.07, -0.032, 0, W);
  wr(0.115, 0.50, 0.0145, alu); wr(0.48, 0.80, 0.0115, alu); wr(0.78, 1.04, 0.009, alu);
  for(const [x, r] of [[0.13,0.019],[0.49,0.019],[0.79,0.0155]]){ wr(x-0.02, x+0.02, r, blk, 10); add(C(0.006, 0.018, 8), metal, x, r+0.004, 0, W); }
  for(const x of [0.24, 0.32, 0.40]) wr(x-0.014, x+0.014, 0.0158, yel);
  wr(1.02, 1.05, 0.016, gunD); wr(1.045, 1.20, 0.025, gunD, 16); wr(1.075, 1.095, 0.027, yel, 16); wr(1.15, 1.17, 0.027, yel, 16); wr(1.20, 1.215, 0.019, alu, 14);
  for(const s of [-1,1]) A(rbox(0.045, 0.012, 0.004, 0.0015), alu, 1.122, 0, 0.0255*s, W);
  // spiral cable up the shaft
  { const pts = []; for(let i=0;i<=60;i++){ const x = 0.13 + 0.92*i/60, a = i*0.9, r = x < 0.5 ? 0.018 : x < 0.8 ? 0.015 : 0.0125; pts.push(V(x, Math.cos(a)*r, Math.sin(a)*r)); } A(tube(pts, 0.0028, 150, 4), blk, 0, 0, 0, W); }

  // ---------- dosimeter ----------
  const E = J.meter;
  A(rbox(0.13, 0.095, 0.185, 0.008), od, 0, -0.01, 0, E); A(rbox(0.136, 0.012, 0.19, 0.004), can, 0, 0.034, 0, E);
  A(rbox(0.118, 0.008, 0.172, 0.003), gunD, 0, 0.042, 0, E);                        // panel
  A(rbox(0.056, 0.012, 0.086, 0.004), blk, 0.022, 0.048, -0.032, E); A(rbox(0.044, 0.004, 0.074, 0.0015), white, 0.022, 0.0545, -0.032, E);
  A(rbox(0.034, 0.003, 0.003, 0.001), mats.red, 0.016, 0.0575, -0.026, E).rotation.y = 0.5;
  for(let i=0;i<5;i++) A(rbox(0.008, 0.002, 0.002, 0.0008), blk, 0.034, 0.057, -0.058 + i*0.013, E);
  add(C(0.018, 0.016, 14), blk, 0.022, 0.053, 0.05, E); A(rbox(0.03, 0.006, 0.006, 0.002), white, 0.022, 0.063, 0.05, E);
  for(const z of [-0.06, -0.03, 0, 0.03]) add(C(0.007, 0.012, 10), z ? blk : mats.red, -0.032, 0.05, z, E);
  A(rbox(0.004, 0.05, 0.10, 0.0015), yel, 0.066, -0.012, 0.0, E);                   // blank caution plate
  for(const z of [-0.07, 0.07]) A(rbox(0.012, 0.03, 0.022, 0.003), metal, 0.067, 0.022, z, E);
  for(const y of [-0.05, 0.05]) rod(E, V(0, y*0.8-0.004, -0.088), V(0, y*1.05-0.004, -0.128), 0.008, gunD, 8);
  rod(E, V(0, -0.064, -0.128), V(0, 0.056, -0.128), 0.0135, blk, 12);                // side handle in the left fist
  rod(E, V(-0.02, -0.01, 0.09), V(-0.02, -0.01, 0.112), 0.012, metal, 10);
  root.updateMatrixWorld(true);
  const w2 = (o, x, y, z) => o.localToWorld(V(x, y, z));
  for(const s of [-1,1]){ const a = V(-0.055, 0.02, 0.085*s), b = toL(E, w2(CH, 0.128, 0.215, 0.085*s));
    A(rbox(0.02, 0.03, 0.02, 0.003), metal, a.x, a.y, a.z, E); strap(E, a, b, 0.02, 0.004, webD, V(1, 0.6, 0), 0.03);
    strapPath(CH, [V(0.128, 0.215, 0.085*s), V(0.08, 0.272, 0.095*s), V(0.0, 0.298, 0.10*s), V(-0.08, 0.274, 0.135*s), V(-0.15, 0.236, 0.08*s), V(-0.180, 0.215, 0.0)], 0.02, 0.005, webD, V(0, 0.15, 0)); }
  { const a = V(-0.02, -0.01, 0.11), b = toL(E, w2(W, -0.025, 0, 0)), m = a.clone().add(b).multiplyScalar(0.5); m.y -= 0.11;
    A(tube([a, a.clone().add(V(0, -0.012, 0.03)), m, b.clone().add(V(-0.04, -0.03, 0)), b], 0.005, 30, 6), blk, 0, 0, 0, E); }

  // ---------- AK-74M ----------
  const R = J.rifle, rr = (x0, x1, y, r, mat, n=10, z=0) => rod(R, V(x0, y, z), V(x1, y, z), r, mat, n);
  A(rbox(0.265, 0.045, 0.034, 0.004), gun, 0.075, -0.022, 0, R);                     // receiver
  rr(-0.05, 0.155, 0.004, 0.0175, gun, 12);
  for(let i=0;i<4;i++) A(rbox(0.006, 0.008, 0.036, 0.002), gunD, 0.0 + i*0.035, 0.012, 0, R);
  extrude([[-0.055,0.002],[-0.285,-0.014],[-0.292,-0.022],[-0.292,-0.115],[-0.272,-0.122],[-0.12,-0.062],[-0.055,-0.045]], 0.03, blk, 0, R, 0.005); // polymer stock
  A(rbox(0.01, 0.108, 0.034, 0.004), M(0x1d1d1d, sm()), -0.293, -0.068, 0, R); 
  for(const s of [-1,1]) A(rbox(0.13, 0.012, 0.004, 0.0015), gunD, -0.19, -0.035, 0.0165*s, R).rotation.z = 0.07;
  extrude([[-0.01,-0.04],[0.03,-0.04],[0.018,-0.085],[-0.004,-0.14],[-0.04,-0.134],[-0.026,-0.085]], 0.028, blk, 0, R, 0.005);
  A(rbox(0.066, 0.005, 0.012, 0.002), gun, 0.062, -0.082, 0, R); A(rbox(0.005, 0.038, 0.012, 0.002), gun, 0.093, -0.063, 0, R); A(rbox(0.005, 0.026, 0.006, 0.002), gunD, 0.05, -0.058, 0, R);
  extrude([[0.105,-0.035],[0.162,-0.035],[0.168,-0.09],[0.184,-0.145],[0.21,-0.20],[0.158,-0.222],[0.13,-0.165],[0.112,-0.10]], 0.025, blk, 0, R, 0.004);   // 5.45 magazine
  for(const s of [-1,1]) for(const k of [0,1]) A(rbox(0.006, 0.11, 0.003, 0.001), gunD, 0.142 + k*0.018, -0.12, 0.0135*s, R).rotation.z = 0.28;
  A(rbox(0.058, 0.012, 0.03, 0.003), gunD, 0.186, -0.211, 0, R).rotation.z = 0.4;
  A(rbox(0.09, 0.012, 0.004, 0.0015), gunD, 0.03, -0.012, 0.0185, R).rotation.z = -0.08;   // selector
  A(rbox(0.05, 0.012, 0.004, 0.0015), gunD, 0.12, -0.002, 0.018, R); rod(R, V(0.135, -0.002, 0.016), V(0.135, -0.002, 0.04), 0.005, metal, 8);
  A(rbox(0.09, 0.02, 0.006, 0.002), gunD, 0.05, -0.028, -0.019, R);                  // side rail
  A(rbox(0.05, 0.026, 0.026, 0.003), gun, 0.2, 0.014, 0, R); A(rbox(0.05, 0.006, 0.014, 0.002), gunD, 0.185, 0.03, 0, R).rotation.z = 0.12;  // rear sight
  A(rbox(0.155, 0.032, 0.04, 0.009), blk, 0.295, -0.012, 0, R); A(rbox(0.13, 0.022, 0.032, 0.008), blk, 0.295, 0.02, 0, R);
  for(const s of [-1,1]) for(let i=0;i<2;i++) A(rbox(0.12, 0.005, 0.004, 0.0015), gunD, 0.295, -0.006 - i*0.012, 0.02*s, R);
  rr(0.36, 0.42, 0.022, 0.009, gun); rr(0.36, 0.53, -0.002, 0.0085, gun); rr(0.36, 0.53, -0.022, 0.003, metal, 6);
  A(rbox(0.022, 0.04, 0.02, 0.003), gun, 0.425, 0.01, 0, R); A(rbox(0.022, 0.05, 0.018, 0.003), gun, 0.505, 0.018, 0, R); rr(0.498, 0.512, 0.048, 0.011, gunD);
  rr(0.53, 0.61, -0.002, 0.0135, gunD, 12); for(const x of [0.545, 0.575, 0.6]) rr(x-0.003, x+0.003, -0.002, 0.0148, gun, 12);
  A(new THREE.TorusGeometry(0.010, 0.003, 6, 10), metal, 0.43, -0.018, 0, R); A(new THREE.TorusGeometry(0.010, 0.003, 6, 10), metal, -0.2, -0.096, 0, R);
  // sling: over the left shoulder, across the chest, round the right waist to the butt
  root.updateMatrixWorld(true);
  const gA = toL(CH, w2(R, 0.43, -0.024, 0)), gB = toL(CH, w2(R, -0.2, -0.1, 0));
  strapPath(CH, [gA, V(-0.13, 0.262, -0.15), V(-0.04, 0.30, -0.15), V(0.05, 0.288, -0.145), V(0.118, 0.235, -0.12), V(0.158, 0.15, -0.055), V(0.17, 0.05, 0.03), V(0.155, -0.05, 0.12), V(0.10, -0.12, 0.185), V(0.0, -0.16, 0.222), V(-0.1, -0.19, 0.20), gB], 0.03, 0.005, od, cc);
  strap(CH, V(0.166, 0.085, 0.0), V(0.172, 0.055, 0.026), 0.036, 0.014, blk, V(1, 0, 0));

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
