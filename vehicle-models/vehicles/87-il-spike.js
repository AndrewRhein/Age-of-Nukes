// Israeli (IDF) Spike ATGM gunner — built on the shared jointed base figure (chain of THREE.Group bones whose
// origins sit on the real joint centres). Olive-drab IDF uniform, mitznefet-covered helmet, olive vest; kneeling
// behind a tripod-mounted Spike-LR (canister + CLU), eye at the sight, a spare canister strapped to his back.
// Axes: +X front, +Y up, +Z his right.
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
const TRI = [55, -55, 184], TRIR = 0.42;                    // tripod leg azimuths (deg) and spread (m)
const GRIP = [0.205, -0.062, 0.168], GRIPUP = [0.2, 1];       // CLU handle centre (z mirrored) and handle axis, launcher frame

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
  // body attitude: kneeling on the right knee, left foot forward, leaning into the sight
  J.hips.position.set(-0.03, 0.549, 0);
  J.hips.rotation.set(0, -4*D, -8*D);
  J.spine.rotation.set(0, 2*D, -10*D);
  J.chest.rotation.set(0, 2*D, -8*D);
  J.neck.rotation.set(0, 0, 14*D);
  J.head.rotation.set(0, 0, 9*D);
  J.l_clavicle.rotation.set(0, -4*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: right knee on the ground (toes dug in behind), left foot planted forward
  ik2(J.r_thigh, J.r_shin, V(-0.33, 0.2115, 0.13), V(1, -0.25, 0.05), LTH, LSH, -1);
  ik2(J.l_thigh, J.l_shin, V(0.36, 0.095, -0.23), V(1, 0.5, -0.25), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 10*D, 0)); setWQ(J.r_foot, qEuler(0, 0, -104*D));
  J.r_toes.rotation.z = 72*D;
  root.updateMatrixWorld(true);
  // fingers wrapped round the CLU handles (right index on the fire button)
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [62, 72], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // hand pose expressed in a weapon frame (x along the weapon, y up, z weapon's right); grip axis = 'up'
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // launcher frame: origin at the rear of the CLU eyepiece, right in front of his right eye
  const eye = J.head.localToWorld(V(0.098, 0.084, 0.03));
  const lau = joint('launcher', null, 0, 0, 0);
  lau.position.copy(eye).add(V(0.032, 0, 0)); lau.rotation.set(0, 0, -2*D);
  root.updateMatrixWorld(true);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  for(const s of [1, -1]){
    const p = s > 0 ? 'r_' : 'l_';
    const HinL = handInRifle(V(GRIP[0], GRIP[1], GRIP[2]*s), V(GRIPUP[0], GRIPUP[1], 0), s*12*D, s, V(0, -0.073, -0.031*s));
    lau.matrixWorld.clone().multiply(HinL).decompose(rp, rq, sc);
    ik2(J[p+'upperarm'], J[p+'forearm'], rp, V(0.1, -1, 0.75*s), LUA, LFA, 1);   // elbows down and out
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true);
  }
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
  id:'il-spike', name:'Israeli Spike ATGM Gunner', nation:'Israel',
  role:'Anti-tank missile infantry (Spike-LR)',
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
  // solid IDF olive drab: a fine diagonal twill weave with slubs and fading, drawn on a canvas
  function twill(seed, base, line, dark, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 255, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const d = (x + y) % 3;
      if(d === 0){ g.fillStyle = line; g.fillRect(x, y, 1, 1); } else if(d === 2 && r() < 0.45){ g.fillStyle = dark; g.fillRect(x, y, 1, 1); } }
    for(let k=0;k<260;k++){ g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(235,235,200,0.06)';
      const x = r()*n, y = r()*n, w = 2 + r()*7, h = 1 + r()*2; for(const ox of [-n,0,n]) g.fillRect(x+ox, y, w, h); }
    for(let k=0;k<14;k++){ g.fillStyle = 'rgba(210,205,160,0.05)'; const x = r()*n, y = r()*n, rr = 6 + r()*14;
      for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.arc(x+ox, y+oy, rr, 0, Math.PI*2); g.fill(); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = twill(3, '#464932', '#40432d', '#4c4f37', '#45482f');
  // mitznefet cloth: olive with khaki and brown blotches
  const cover = marpat(17, '#55553a', [['#73684a', 26, 11], ['#3f4029', 24, 9], ['#2e2b1f', 14, 5]], '#545239');
  const coy = paint(0x50523a, sm()), coyD = paint(0x41432f, sm()), web = paint(0x4a4c35, sm());
  const tanM = paint(0x5b5c42, sm()), od = paint(0x4b4d36, sm());
  const skin = paint(0x9c6a48, sm({roughness:0.78})), skinD = paint(0x7d5338, sm()), brow = M(0x231a14, sm());
  const glove = paint(0x3a3a33, sm()), gloveD = paint(0x262622, sm());
  const bootM = paint(0x5e4130, sm()), bootD = paint(0x4a3325, sm()), sole = M(0x241f1b, sm()), lace = M(0x3e3128, sm());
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
  A(lathe([[0,-0.12],[0.112,-0.115],[0.138,-0.06],[0.15,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }

  // ---------- plate carrier ----------
  const FA = [0.116, 0.176], FO = [0.158, 0.192];                // front panel inner/outer ellipse (x,z)
  const BA = [0.116, 0.176], BO = [0.150, 0.190];
  const pc1 = plate(crescent(FA[0], FA[1], FO[0], FO[1], -50, 50, 14), -0.118, 0.155, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.15, 0.205, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.118, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){ // cummerbund
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.098, -0.06]) plate(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.022, web, CH, 0.002); // MOLLE rows
    // team-colour segments along the side
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), -0.012, 0.03, team, CH, 0.002); }
    // shoulder strap over each shoulder, pad and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front MOLLE rows (visible above/between pouches)
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  // triple magazine pouch (front, low)
  for(const zc of [-0.072, 0, 0.072]){
    const th = Math.asin(zc/FO[1])/D;
    const p = onEll(A(rbox(0.046, 0.105, 0.068, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.062, 0.02);
    const f = onEll(A(rbox(0.052, 0.034, 0.072, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.008, 0.024);
    const tb = onEll(A(rbox(0.006, 0.03, 0.018, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.026, 0.051);
    onEll(A(rbox(0.004, 0.004, 0.06, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.09, 0.044); // stitch line
    onEll(add(C(0.006, 0.004, 8), blk, 0, 0, 0, CH), FO[0], FO[1], th, -0.04, 0.055).rotation.z = Math.PI/2; // snap
  }
  // admin pouch with zip
  onEll(A(rbox(0.03, 0.085, 0.15, 0.008), coy, 0, 0, 0, CH), FO[0], FO[1], 0, 0.085, 0.014);
  onEll(A(rbox(0.004, 0.006, 0.13, 0.002), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.122, 0.031);
  onEll(A(rbox(0.006, 0.016, 0.008, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], 0, 0.116, 0.032).position.z += 0.05;
  onEll(A(rbox(0.004, 0.035, 0.09, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.075, 0.031);   // blank velcro field
  // grenade pouches on right cummerbund, IFAK on left front, dump/utility pouch on left
  for(const th of [50, 62]){ onEll(A(rbox(0.05, 0.08, 0.05, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, th, -0.075, 0.024);
    onEll(A(rbox(0.054, 0.026, 0.054, 0.006), coyD, 0, 0, 0, CH), 0.128, 0.19, th, -0.03, 0.026); }
  onEll(A(rbox(0.055, 0.11, 0.08, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.026);
  onEll(A(rbox(0.008, 0.07, 0.03, 0.003), web, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.054);    // pull tab
  onEll(A(rbox(0.004, 0.014, 0.06, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, -58, 0.0, 0.054);
  // IFAK on back right with handle
  onEll(A(rbox(0.06, 0.12, 0.11, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 140, -0.055, 0.03);
  onEll(A(rbox(0.012, 0.03, 0.04, 0.004), red(), 0, 0, 0, CH), 0.128, 0.19, 140, 0.004, 0.03);
  function red(){ return mats.red; }
  // radio pouch + AN/PRC-152-style radio on back left
  const radio = onEll(A(rbox(0.055, 0.12, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -142, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  add(C(0.009, 0.018, 10), blk, 0.004, 0.106, 0.016, rg); add(C(0.007, 0.016, 10), blk, 0.004, 0.106, -0.012, rg);
  add(C(0.007, 0.02, 8), blk, 0.004, 0.11, 0.0, rg);
  rod(rg, V(0.004, 0.118, 0), V(-0.02, 0.45, 0.02), 0.0028, blk, 6, 0.0018);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.02, 0.45, 0.02, rg);
  // PTT cable from radio to left shoulder strap and the PTT button
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.29, -0.115), V(0.1, 0.25, -0.11), V(0.14, 0.17, -0.1)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // hydration carrier on back + tube over right shoulder to the bite valve
  onEll(A(rbox(0.055, 0.3, 0.2, 0.02), coy, 0, 0, 0, CH), BO[0], BO[1], 180, 0.02, 0.025);
  onEll(A(rbox(0.006, 0.26, 0.004, 0.002), coyD, 0, 0, 0, CH), BO[0], BO[1], 180, 0.02, 0.053);
  for(const y of [-0.05, 0.02, 0.09]) onEll(A(rbox(0.006, 0.02, 0.21, 0.003), web, 0, 0, 0, CH), BO[0], BO[1], 180, y, 0.052);
  A(tube([V(-0.17, 0.16, 0.06), V(-0.13, 0.24, 0.07), V(-0.03, 0.305, 0.075), V(0.08, 0.28, 0.08), V(0.14, 0.2, 0.08), V(0.152, 0.14, 0.075)], 0.0055, 28, 6), od, 0, 0, 0, CH);
  add(C(0.008, 0.03, 8), blk, 0.153, 0.125, 0.075, CH).rotation.z = 0.15;
  A(rbox(0.012, 0.03, 0.018, 0.003), blk, 0.142, 0.19, 0.083, CH).rotation.z = -0.5;
  // tourniquet on right shoulder strap front
  A(rbox(0.02, 0.07, 0.03, 0.006), blk, 0.135, 0.18, 0.118, CH).rotation.z = -0.55;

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
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  // eyes (no eyewear: his right eye is on the sight), short dark beard and moustache
  for(const s of [-1,1]){
    A(ell(0.008, 0.007, 0.012, 10, 8), M(0xe8e2d6, sm()), 0.094, 0.084, 0.032*s, HD);
    A(ell(0.004, 0.0055, 0.0055, 8, 6), M(0x2a1d14, sm()), 0.1015, 0.084, 0.032*s, HD);
    A(ell(0.01, 0.004, 0.015, 10, 6), skinD, 0.097, 0.091, 0.032*s, HD);                // upper lid
  }
  A(ell(0.074, 0.07, 0.068, 18, 12), M(0x231a14, sm({roughness:0.95})), 0.026, 0.03, 0, HD).scale.set(1, 0.92, 1); // beard shell over the jaw
  A(ell(0.028, 0.022, 0.032, 12, 8), M(0x231a14, sm({roughness:0.95})), 0.081, -0.006, 0, HD);   // chin beard
  A(ell(0.01, 0.006, 0.026, 10, 6), M(0x231a14, sm()), 0.101, 0.026, 0, HD);                 // moustache
  A(rbox(0.008, 0.006, 0.03, 0.003), skinD, 0.1005, 0.016, 0, HD);                        // mouth
  // ---------- helmet (IDF composite helmet) under a mitznefet cloth cover ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.69 - 0.15*Math.cos(ph) - 0.07*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x3f4233), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x2c2d24, sm()), 0, 0, 0, HD);
  // mitznefet: a loose cloth cover, lumpy all over, gathered into a soft peak on top and hanging lower at the back
  let hs = 97; const hr = () => (hs = (hs*16807) % 2147483647) / 2147483647;
  const uvec = (ph, th) => V(Math.sin(th)*Math.cos(ph), Math.cos(th), Math.sin(th)*Math.sin(ph));
  const lumps = []; for(let i=0;i<34;i++) lumps.push([uvec(hr()*Math.PI*2, 0.2 + hr()*1.5), 0.03 + hr()*0.05, 0.14 + hr()*0.18]);
  const mzK = (ph, th) => { const u = uvec(ph, th); let k = 1.15 + 0.12*Math.exp(-th*th/0.07);
    for(const [lu, a, w] of lumps) k += a*Math.exp(-u.distanceToSquared(lu)/(w*w));
    return k + 0.01*Math.sin(7*ph + 5*th)*Math.sin(th); };
  const mzTh = ph => thMax(ph) + 0.05 + 0.32*Math.pow(Math.max(0, -Math.cos(ph)), 2) - 0.13*Math.pow(Math.max(0, Math.cos(ph)), 3);
  const mzP = (ph, th, dk=0) => hpt(ph, Math.max(th, 0.0001), mzK(ph, th) + dk);
  {
    const nP = 56, nT = 20, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*mzTh(ph);
      const p = mzP(ph, th); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
    add(cuv(g, 2.0), cvM, 0, 0, 0, HD);
  }
  // rolled, frayed hem with little tufts hanging from it
  const hemPts = []; for(let j=0;j<64;j++){ const ph = j/64*Math.PI*2; hemPts.push(mzP(ph, mzTh(ph), 0.004)); }
  A(tube(hemPts, 0.0065, 96, 6, true), cover, 0, 0, 0, HD);
  for(let j=0;j<14;j++){ const ph = (j + 0.5)/14*Math.PI*2; if(Math.cos(ph) > 0.55) continue;
    const p = mzP(ph, mzTh(ph), 0.0), t = A(ell(0.007, 0.016, 0.009, 8, 6), cover, p.x, p.y - 0.01, p.z, HD); t.rotation.y = -ph; }
  // cloth bunches standing proud of the surface
  for(let j=0;j<9;j++){ const ph = hr()*Math.PI*2, th = 0.45 + hr()*0.9, p = mzP(ph, th, -0.01);
    const b = A(ell(0.026, 0.012, 0.02, 10, 6), cover, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); b.rotateY(hr()*3); }
  // elastic band round the cover with a team-colour band on each side
  const band = (p0, p1, mat, r, dk) => { const pts = []; for(let j=0;j<=20;j++){ const ph = p0 + (p1-p0)*j/20; pts.push(mzP(ph, 1.18, dk)); } return add(tube(pts, r, 30, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, od, 0.0055, 0.004);
  for(const s of [-1,1]) band(s*55*D, s*125*D, team, 0.008, 0.012);
  // chinstrap (H-harness) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.072*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), web, 0.075, -0.03, 0, HD);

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
    // knee pad
    A(rbox(0.02, 0.115, 0.088, 0.01), coyD, 0.052, -0.035, 0, SH);
    A(ell(0.022, 0.06, 0.042, 14, 10), blk, 0.064, -0.035, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), blk, 0.084, -0.035, 0, SH);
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
  // SPIKE-LR on its tripod: missile canister + command launch unit (CLU) on a pan/tilt head.
  // Launcher frame (joint 'launcher'): origin at the eyepiece rear, x forward, y up, z gunner's right.
  // =====================================================================
  const L = J.launcher;
  const can = paint(0x4d5636, sm()), canD = paint(0x3c4329, sm()), cluM = paint(0x464b37, sm()), cluD = M(0x2a2c26, sm({roughness:0.6}));
  const ylw = M(0xc9a33a, sm()), white = M(0xd8d4c4, sm());
  // eyepiece: rubber eyecup, tube, dioptre ring
  rod(L, V(0.0, 0, 0), V(0.036, 0, 0), 0.024, rub, 14, 0.021);
  rod(L, V(0.034, 0, 0), V(0.1, 0, 0), 0.018, cluD, 14);
  add(C(0.021, 0.012, 14), gunD, 0.05, 0, 0, L).rotation.z = Math.PI/2;
  for(let i=0;i<6;i++){ const a = i/6*Math.PI*2; A(rbox(0.012, 0.004, 0.004, 0.001), blk, 0.05, Math.sin(a)*0.021, Math.cos(a)*0.021, L); }
  // CLU body (thermal + day sight, fire control), rear panel, cooling ribs, front optics
  A(rbox(0.24, 0.16, 0.22, 0.016), cluM, 0.21, -0.03, 0, L);
  A(rbox(0.012, 0.12, 0.18, 0.005), cluD, 0.086, -0.035, 0, L);                       // rear panel
  for(const [z, y] of [[0.055, 0.0], [0.075, 0.0], [0.055, -0.03], [0.075, -0.03]]) add(C(0.007, 0.01, 8), blk, 0.079, y, z, L).rotation.z = Math.PI/2; // buttons
  A(rbox(0.004, 0.03, 0.05, 0.002), M(0x2f4a3a, sm({roughness:0.2})), 0.079, -0.07, -0.05, L);    // status display
  for(let i=0;i<5;i++) A(rbox(0.18, 0.012, 0.006, 0.002), cluD, 0.215, -0.07 + i*0.022, 0.113, L);   // ribs right
  for(let i=0;i<5;i++) A(rbox(0.18, 0.012, 0.006, 0.002), cluD, 0.215, -0.07 + i*0.022, -0.113, L);  // ribs left
  rod(L, V(0.33, -0.045, -0.04), V(0.36, -0.045, -0.04), 0.047, cluD, 18);             // thermal objective housing
  add(C(0.04, 0.004, 18), glassM, 0.362, -0.045, -0.04, L).rotation.z = Math.PI/2;
  rod(L, V(0.33, -0.02, 0.065), V(0.355, -0.02, 0.065), 0.027, cluD, 14);              // day camera
  add(C(0.021, 0.004, 14), glassM, 0.357, -0.02, 0.065, L).rotation.z = Math.PI/2;
  A(rbox(0.03, 0.02, 0.05, 0.004), cluD, 0.335, -0.095, 0.05, L);                      // range-finder port
  // battery box underneath with latches
  A(rbox(0.17, 0.06, 0.15, 0.01), cluD, 0.21, -0.135, 0, L);
  for(const s of [-1,1]) A(rbox(0.024, 0.03, 0.006, 0.002), metal, 0.21, -0.135, 0.078*s, L);
  // handles: brackets from the CLU sides to tilted grips; fire button on the right one
  const gu = V(GRIPUP[0], GRIPUP[1], 0).normalize();
  for(const s of [-1,1]){
    const gc = V(GRIP[0], GRIP[1], GRIP[2]*s), top = gc.clone().addScaledVector(gu, 0.07), bot = gc.clone().addScaledVector(gu, -0.07);
    rod(L, bot, top, 0.0165, poly(), 12);
    for(let i=0;i<4;i++){ const r = A(new THREE.TorusGeometry(0.0168, 0.0018, 4, 14), blk, 0, 0, 0, L); r.position.copy(gc).addScaledVector(gu, -0.04 + i*0.022); r.quaternion.setFromUnitVectors(V(0,0,1), gu); }
    for(const e of [top, bot]){ A(rbox(0.03, 0.016, Math.abs(e.z) - 0.1, 0.004), cluD, e.x, e.y, s*(0.1 + (Math.abs(e.z) - 0.1)/2), L); }
    add(C(0.019, 0.01, 12), cluD, top.x, top.y, top.z, L).quaternion.setFromUnitVectors(V(0,1,0), gu);
    add(C(0.019, 0.01, 12), cluD, bot.x, bot.y, bot.z, L).quaternion.setFromUnitVectors(V(0,1,0), gu);
  }
  A(rbox(0.012, 0.016, 0.014, 0.003), red(), GRIP[0] + 0.004, GRIP[1] + 0.078, GRIP[2] - 0.004, L);   // fire button (top of right grip)
  A(rbox(0.012, 0.012, 0.012, 0.003), blk, GRIP[0] + 0.004, GRIP[1] + 0.078, -GRIP[2] + 0.004, L);    // thumb switch (left grip)
  function poly(){ return M(0x24252a, sm({roughness:0.75})); }
  // canister mount: two saddles on the CLU top
  for(const x of [0.15, 0.29]){ A(rbox(0.05, 0.03, 0.12, 0.005), cluD, x, 0.06, 0, L); }
  // missile canister (Spike-LR): body, end caps with covers, bands, handle, umbilical, markings
  const CY = 0.137, CR = 0.085, CX0 = 0.13, CX1 = 1.25;
  rod(L, V(CX0, CY, 0), V(CX1, CY, 0), CR, can, 22);
  for(const x of [CX0, CX1 - 0.06]){ rod(L, V(x, CY, 0), V(x + 0.06, CY, 0), 0.097, canD, 22);
    for(const dx of [0.012, 0.048]) rod(L, V(x + dx - 0.003, CY, 0), V(x + dx + 0.003, CY, 0), 0.1, blk, 22); }
  const fc = add(new THREE.SphereGeometry(0.094, 20, 10, 0, Math.PI*2, 0, Math.PI/2), canD, CX1, CY, 0, L); fc.rotation.z = -Math.PI/2; fc.scale.set(1, 0.35, 1); // front cover
  add(C(0.094, 0.012, 22), canD, CX0 - 0.004, CY, 0, L).rotation.z = Math.PI/2;           // rear cover
  add(C(0.035, 0.006, 12), cluD, CX0 - 0.012, CY, 0, L).rotation.z = Math.PI/2;           // rear cover pull tab
  for(const x of [0.45, 0.8]) rod(L, V(x, CY, 0), V(x + 0.025, CY, 0), 0.089, canD, 22);   // reinforcing bands
  rod(L, V(1.08, CY, 0), V(1.1, CY, 0), 0.0865, ylw, 22);                                // warhead colour band
  rod(L, V(1.11, CY, 0), V(1.115, CY, 0), 0.0865, white, 22);
  // carry handle on top of the canister
  for(const x of [0.52, 0.72]) A(rbox(0.024, 0.03, 0.03, 0.005), canD, x, CY + CR + 0.01, 0, L);
  rod(L, V(0.52, CY + CR + 0.03, 0), V(0.72, CY + CR + 0.03, 0), 0.011, rub, 10);
  // umbilical box + cable from canister to CLU, sling loops, stencil plate
  A(rbox(0.05, 0.03, 0.05, 0.005), canD, 0.36, CY - CR + 0.005, 0.06, L);
  A(tube([V(0.36, CY - CR - 0.005, 0.085), V(0.34, 0.03, 0.105), V(0.31, 0.0, 0.112)], 0.006, 10, 5), blk, 0, 0, 0, L);
  for(const x of [0.3, 0.98]){ const lp = A(new THREE.TorusGeometry(0.012, 0.003, 6, 10), metal, x, CY, -CR - 0.008, L); lp.rotation.x = Math.PI/2; }
  A(rbox(0.16, 0.05, 0.004, 0.002), M(0x2f3424, sm()), 0.62, CY, CR - 0.003 + 0.004, L).rotation.x = 0;   // stencil plate (right side)
  // pan/tilt head under the battery box
  A(rbox(0.14, 0.03, 0.1, 0.006), cluD, 0.21, -0.18, 0, L);                              // dovetail plate
  for(const s of [-1,1]) A(rbox(0.05, 0.07, 0.014, 0.004), gunD, 0.21, -0.22, 0.045*s, L); // tilt yoke arms
  add(C(0.012, 0.11, 10), metal, 0.21, -0.225, 0, L).rotation.x = Math.PI/2;              // tilt axle
  add(C(0.012, 0.012, 10), cluD, 0.21, -0.225, 0.058, L).rotation.x = Math.PI/2;         // tilt lock knob
  rod(L, V(0.21, -0.255, 0.05), V(0.21, -0.245, 0.12), 0.006, blk, 6);                   // pan/tilt lock lever
  add(C(0.045, 0.04, 18), gunD, 0.21, -0.27, 0, L);                                      // pan bearing
  root.updateMatrixWorld(true);
  // tripod in body space: column from the pan bearing down to the leg hub, three legs to the ground
  const W0 = L.localToWorld(V(0.21, -0.29, 0)), RT = K.root;
  const hub = V(W0.x, 0.46, W0.z);
  rod(RT, W0.clone().add(V(0, 0.02, 0)), hub, 0.021, metal, 12);                         // telescopic column
  add(C(0.03, 0.03, 12), gunD, W0.x, W0.y - 0.04, W0.z, RT);                             // column clamp
  add(C(0.01, 0.03, 8), blk, W0.x + 0.035, W0.y - 0.04, W0.z, RT).rotation.z = Math.PI/2; // clamp knob
  add(C(0.045, 0.06, 12), gunD, hub.x, hub.y, hub.z, RT);                                // leg hub
  for(const az of TRI){
    const a = az*D, dir = V(Math.cos(a), 0, Math.sin(a));
    const top = hub.clone().addScaledVector(dir, 0.04), foot = V(hub.x + Math.cos(a)*TRIR, 0.03, hub.z + Math.sin(a)*TRIR);
    const mid = top.clone().lerp(foot, 0.55);
    A(rbox(0.03, 0.04, 0.03, 0.005), gunD, top.x, top.y, top.z, RT).rotation.y = -a;    // hinge
    rod(RT, top, mid, 0.014, gun, 10);
    rod(RT, mid, foot, 0.0105, metal, 10);
    const cl = rod(RT, mid.clone().lerp(top, 0.06), mid.clone().lerp(foot, 0.06), 0.018, gunD, 10);   // leg lock collar
    A(rbox(0.05, 0.012, 0.04, 0.004), rub, foot.x, 0.006, foot.z, RT).rotation.y = -a;  // foot pad on the ground
    A(lathe([[0.0004,0],[0.016,0.002],[0.014,0.03],[0.0004,0.032]], 10), rub, foot.x, 0.004, foot.z, RT);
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
  // SPARE MISSILE CANISTER strapped to his back (after BULK so it keeps its round shape)
  // =====================================================================
  {
    const can = paint(0x4d5636, sm()), canD = paint(0x3c4329, sm());
    const bx = -0.375, bz = -0.02, y0 = -0.43, y1 = 0.73, br = 0.085;
    const bg = new THREE.Group(); CH.add(bg); bg.position.set(bx, 0, bz); bg.rotation.x = 0.0;
    add(C(br, y1 - y0, 22), can, 0, (y0 + y1)/2, 0, bg);
    for(const y of [y0, y1 - 0.06]){ add(C(0.097, 0.06, 22), canD, 0, y + 0.03, 0, bg);
      for(const dy of [0.012, 0.048]) add(C(0.1, 0.006, 22), blk, 0, y + dy, 0, bg); }
    add(C(0.094, 0.012, 22), canD, 0, y0 - 0.004, 0, bg);
    const tc = add(new THREE.SphereGeometry(0.094, 20, 10, 0, Math.PI*2, 0, Math.PI/2), canD, 0, y1, 0, bg); tc.scale.set(1, 0.35, 1);
    add(C(0.0865, 0.02, 22), M(0xc9a33a, sm()), 0, y1 - 0.17, 0, bg);
    add(C(0.091, 0.04, 22), web, 0, 0.29, 0, bg);
    for(const y of [0.22, 0.45]) add(C(0.089, 0.025, 22), canD, 0, y, 0, bg);
    // carry harness: two wide bands round the canister and straps to the vest back
    for(const y of [-0.08, 0.13]){
      add(C(0.091, 0.04, 22), web, 0, y, 0, bg);
      for(const s of [-1,1]) strap(CH, V(bx + 0.06, y, bz + 0.06*s), V(-0.24, y, 0.105*s), 0.04, 0.006, web, V(0, 0, s), 0.02);
      A(rbox(0.02, 0.05, 0.06, 0.004), blk, bx + 0.093, y, bz, CH);                        // buckle
    }
    // shoulder straps from the upper band over the shoulders
    for(const s of [-1,1]) strapPath(CH, [V(bx + 0.06, 0.29, bz + 0.065*s), V(-0.21, 0.265, 0.125*s), V(-0.1, 0.302, 0.14*s), V(0.0, 0.306, 0.14*s), V(0.1, 0.275, 0.14*s), V(0.185, 0.19, 0.14*s)], 0.036, 0.008, web, V(0, 0.05, 0));
  }
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
