// IRGC heavy sniper: walking patrol, a 1.47 m AM-50 style 12.7 mm bolt-action rifle laid across the
// shoulders behind the neck, both hands hooked on it. Boonie hat, full beard, scarf, chest rig with
// loose 12.7 mm rounds, light pack with a rolled ghillie cape. Axes: +X front, +Y up, +Z his right.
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
const GRX = -0.13, GLX = 0.90;                              // where the right / left hands hold the rifle (bore x)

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
  // body attitude: unhurried walk, slight forward lean, looking off to his right
  J.hips.position.y = 0.925;
  J.hips.rotation.set(0, 7*D, 0);
  J.spine.rotation.set(0, -5*D, -4*D);
  J.chest.rotation.set(0, -5*D, -2*D);
  J.neck.rotation.set(0, -5*D, -3*D);
  J.head.rotation.set(0, -13*D, 5*D);
  J.l_clavicle.rotation.set(-5*D, 8*D, 0);
  J.r_clavicle.rotation.set(5*D, -8*D, 0);
  // left foot planted flat in front, right foot behind pushing off on the toes
  ik2(J.l_thigh, J.l_shin, V(0.20, 0.095, -0.115), V(1, 0, -0.1), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0));
  const ry = -9*D, rp0 = -30*D, qF = qEuler(0, ry, rp0, 'YZX'), toeW = V(-0.17, 0.0317, 0.125);
  ik2(J.r_thigh, J.r_shin, toeW.clone().sub(V(0.145, -0.068, 0).applyQuaternion(qF)), V(1, 0, 0.12), LTH, LSH, -1);
  setWQ(J.r_foot, qF); root.updateMatrixWorld(true); setWQ(J.r_toes, qEuler(0, ry, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_', curl = {index:[66, 80], middle:[74, 86], ring:[78, 88], pinky:[82, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // hand frame on a bar: X = bar direction (thumb side), Y = towards the wrist, both in rifle coordinates
  function handOnBar(gc, X, Y, off){
    X = X.clone().normalize(); Y = Y.clone().sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  function holdRifle(RW, RHinR, LHinR, poleR, poleL){
    const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
    RW.clone().multiply(RHinR).decompose(rp, rq, sc);
    ik2(J.r_upperarm, J.r_forearm, rp, poleR, LUA, LFA, 1);
    setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
    const rifle = joint('rifle', 'r_hand', 0, 0, 0);
    new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
    root.updateMatrixWorld(true);
    rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
    ik2(J.l_upperarm, J.l_forearm, rp, poleL, LUA, LFA, 1);
    setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  }
  // rifle lies across the back of the shoulders, muzzle to his left and a little high
  const f = V(-0.03, 0.075, -1).normalize(), u = V(0, 1, 0).sub(f.clone().multiplyScalar(f.y)).normalize();
  const RL = new THREE.Matrix4().makeBasis(f, u, new THREE.Vector3().crossVectors(f, u));
  RL.setPosition(V(-0.150, 0.281, 0).addScaledVector(f, -0.40));
  const RW = J.chest.matrixWorld.clone().multiply(RL);
  holdRifle(RW, handOnBar(V(GRX, -0.004, 0), V(1, 0, 0), V(0.0, -1, -0.12), V(-0.004, -0.072, -0.032)),
                handOnBar(V(GLX, 0, 0), V(-1, 0, 0), V(0.0, -1, -0.12), V(-0.004, -0.072, 0.032)),
                V(0.25, -1, 0.45), V(0.25, -1, -0.45));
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
  id:'ir-irgc', nation:'Iran', name:'IRGC Heavy Sniper',
  role:'Heavy sniper with a 12.7 mm anti-materiel rifle, on patrol',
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
  const uni = marpat(17, '#93865f', [['#6f7146', 30, 11], ['#5b4630', 22, 8], ['#b3a67c', 18, 6], ['#35301f', 13, 4]], '#82784f');
  const cover = marpat(23, '#93865f', [['#6f7146', 28, 9], ['#5b4630', 20, 7], ['#35301f', 10, 4]], '#82784f');
  const coy = paint(0x565a3a, sm()), coyD = paint(0x43472e, sm()), web = paint(0x6b6a48, sm());
  const tanM = paint(0xa08d64, sm()), od = paint(0x4d4f36, sm()), leather = paint(0x5a3d26, sm());
  const skin = paint(0xb58260, sm({roughness:0.78})), skinD = paint(0x8f6148, sm()), lip = paint(0x8d5748, sm());
  const hair = M(0x1d1814, sm()), eyeW = M(0xe6e0d4, sm({roughness:0.4})), eyeD = M(0x2a1a10, sm({roughness:0.3}));
  const glove = paint(0x5f5a44, sm()), gloveD = paint(0x3d3a2e, sm());
  const bootM = paint(0x4e4030, sm()), bootD = paint(0x382d20, sm()), sole = M(0x25211d, sm()), lace = M(0x8a7858, sm());
  const blk = M(0x2a2b2b, sm({roughness:0.6})), gun = M(0x3a3d3e, sm({roughness:0.5})), gunD = M(0x222425, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x6a6d6e, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const brass = M(0xb08a3c, sm({roughness:0.45})), copper = M(0x8a4c2c, sm({roughness:0.5}));
  const scarf = paint(0x77613f, sm()), scarfD = paint(0x3b3126, sm()), chassis = paint(0x6f6847, sm());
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

  // ---------- shirt pockets, chest rig ----------
  const FO = [0.128, 0.186];
  for(const s of [-1,1]){
    onEll(A(rbox(0.01, 0.075, 0.075, 0.004), uni, 0, 0, 0, CH), 0.112, 0.174, 30*s, 0.155, 0.003);
    onEll(A(rbox(0.012, 0.026, 0.08, 0.004), uni, 0, 0, 0, CH), 0.112, 0.174, 30*s, 0.186, 0.005);
    const st = A(new THREE.TorusGeometry(0.124, 0.007, 8, 22, Math.PI), web, 0.0, 0.15, 0.092*s, CH); st.scale.set(1.0, 1.06, 2.8);
    A(rbox(0.012, 0.024, 0.044, 0.003), blk, 0.126, 0.165, 0.092*s, CH).rotation.z = -0.25;
    strap(CH, V(0.1245, 0.16, 0.092*s), V(0.114, 0.055, 0.09*s), 0.04, 0.008, web, V(1, 0, 0), 0.01);
    strap(CH, V(-0.123, 0.15, 0.092*s), V(-0.128, -0.05, -0.05*s), 0.036, 0.006, web, V(-1, 0, 0), 0.01);   // crossed back straps
    onEll(A(rbox(0.05, 0.1, 0.07, 0.01), coy, 0, 0, 0, CH), 0.126, 0.187, 70*s, -0.055, 0.02);             // side pouches
    onEll(A(rbox(0.054, 0.03, 0.074, 0.006), coyD, 0, 0, 0, CH), 0.126, 0.187, 70*s, -0.012, 0.022);
    onEll(A(rbox(0.006, 0.03, 0.016, 0.002), web, 0, 0, 0, CH), 0.126, 0.187, 70*s, -0.034, 0.049);
    onEll(A(rbox(0.012, 0.03, 0.055, 0.003), team, 0, 0, 0, CH), 0.126, 0.187, 70*s, -0.078, 0.042);         // team tab
  }
  plate(crescent(0.112, 0.172, FO[0], FO[1], -62, 62, 16), -0.115, 0.075, coy, CH, 0.006);
  for(const t0 of [60, 180-60]) plate(crescent(0.112, 0.172, 0.121, 0.183, t0 > 90 ? 118 : 60, t0 > 90 ? 242 : 120, 14), -0.07, -0.03, web, CH, 0.003);
  plate(crescent(0.112, 0.172, 0.121, 0.183, -120, -60, 10), -0.07, -0.03, web, CH, 0.003);
  // seven loose 12.7 mm rounds in elastic loops
  plate(crescent(0.126, 0.184, 0.134, 0.192, -44, 44, 14), 0.012, 0.04, web, CH, 0.003);
  for(let i=0;i<7;i++){ const th = -39 + i*13;
    const put = (g, m, y) => onEll(add(g, m, 0, 0, 0, CH), 0.128, 0.186, th, y, 0.013);
    put(C(0.0085, 0.088, 10), brass, 0.028); put(cyl(0.0052, 0.0085, 0.012, 10), brass, 0.078);
    put(cyl(0.0012, 0.0052, 0.038, 10), copper, 0.102); put(C(0.0088, 0.004, 10), brass, -0.017);
    onEll(A(rbox(0.007, 0.022, 0.019, 0.003), coyD, 0, 0, 0, CH), 0.128, 0.186, th, 0.024, 0.02); }
  // three wide flap pouches
  for(const th of [-31, 0, 31]){
    onEll(A(rbox(0.036, 0.075, 0.082, 0.009), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.075, 0.015);
    onEll(A(rbox(0.041, 0.03, 0.086, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.046, 0.018);
    for(const k of [-0.022, 0.022]){ const b = onEll(add(C(0.005, 0.005, 8), brass, 0, 0, 0, CH), FO[0], FO[1], th, -0.052, 0.04); b.rotation.z = Math.PI/2; b.position.z += k*Math.cos(th*D); b.position.x -= k*Math.sin(th*D)*0.8; }
  }
  // light pack, kept narrow and below the rifle, with rolled ghillie cape strapped underneath
  A(rbox(0.09, 0.235, 0.23, 0.022), coy, -0.162, 0.005, 0, CH);
  A(rbox(0.1, 0.05, 0.235, 0.015), coyD, -0.165, 0.112, 0, CH);
  A(rbox(0.035, 0.12, 0.16, 0.012), coyD, -0.215, -0.03, 0, CH);
  A(rbox(0.006, 0.006, 0.14, 0.002), blk, -0.233, 0.018, 0, CH);
  for(const z of [-0.07, 0.07]){ A(rbox(0.006, 0.15, 0.02, 0.002), web, -0.209, 0.06, z, CH); A(rbox(0.01, 0.022, 0.028, 0.003), blk, -0.214, 0.075, z, CH); }
  const roll = A(C(0.046, 0.30, 14), uni, -0.17, -0.155, 0, CH); roll.rotation.x = Math.PI/2; roll.scale.set(1, 1, 1);
  for(const z of [-0.09, 0.09]) A(new THREE.TorusGeometry(0.047, 0.005, 6, 18), web, -0.17, -0.155, z, CH);
  for(const s of [-1,1]) add(C(0.03, 0.004, 12), scarfD, -0.17, -0.155, 0.151*s, CH).rotation.x = Math.PI/2;
  for(let i=0;i<16;i++){ const a = (i*137.5)*D, z = -0.135 + i*0.018, t = A(rbox(0.006, 0.045, 0.014, 0.002), i%3 ? tanM : od, -0.17 + 0.047*Math.cos(a), -0.155 + 0.047*Math.sin(a), z, CH); t.rotation.z = a; }
  // ---------- belt: canteen left, radio behind right, buckle ----------
  A(lathe([[0.17,-0.012],[0.182,-0.01],[0.182,0.03],[0.17,0.032]], 24).scale(0.72, 1, 1), web, -0.002, 0, 0, H);
  A(rbox(0.01, 0.042, 0.05, 0.004), blk, 0.131, 0.01, 0, H);
  A(ell(0.036, 0.075, 0.055, 14, 10), od, -0.05, -0.05, -0.2, H); add(C(0.014, 0.02, 10), blk, -0.05, 0.03, -0.2, H);
  A(rbox(0.078, 0.016, 0.075, 0.004), web, -0.05, -0.04, -0.2, H);
  A(rbox(0.045, 0.1, 0.06, 0.008), coyD, -0.09, -0.02, 0.165, H);
  // drop holster on the right thigh
  const HT = J.r_thigh;
  A(rbox(0.09, 0.15, 0.022, 0.007), blk, 0.0, -0.13, 0.098, HT); A(rbox(0.05, 0.13, 0.036, 0.007), leather, 0.004, -0.125, 0.115, HT);
  A(rbox(0.032, 0.07, 0.026, 0.006), blk, -0.018, -0.045, 0.117, HT).rotation.z = 0.25;
  A(rbox(0.03, 0.12, 0.008, 0.003), web, -0.005, 0.0, 0.098, HT);
  for(const y of [-0.09, -0.17]) A(new THREE.CylinderGeometry(0.0925, 0.0915, 0.018, 18).scale(1, 1, 0.94), web, 0, y, 0, HT);

  // =====================================================================
  // NECK, HEAD, SCARF, BOONIE HAT
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.058,0.02],[0.054,0.07],[0.054,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  // loosely wound scarf (three uneven coils and a front fold)
  [[0.080, 0.021, 0.022, 0.10, 0.06], [0.074, 0.019, 0.046, -0.12, -0.05], [0.066, 0.015, 0.064, 0.06, -0.10]].forEach(([r, t, y, a, b], i) => {
    const m = A(new THREE.TorusGeometry(r, t, 8, 24), i === 1 ? scarfD : scarf, 0.002, y, 0, NK); m.rotation.set(Math.PI/2 + a, b, 0); });
  const fold = A(new THREE.CylinderGeometry(1, 0.12, 1, 14, 1).scale(0.03, 0.135, 0.082), scarf, 0.088, -0.022, 0.004, NK); fold.rotation.z = 0.3;
  const fold2 = A(new THREE.CylinderGeometry(1, 0.15, 1, 14, 1).scale(0.03, 0.085, 0.07), scarfD, 0.095, 0.0, 0.004, NK); fold2.rotation.z = 0.3;
  // bare face: skull, jaw, ears, nose, simple eyes
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.074, 0.076, 0.064, 20, 14), skin, 0.024, 0.036, 0, HD);
  A(ell(0.024, 0.02, 0.028, 12, 8), skin, 0.08, -0.008, 0, HD);
  A(ell(0.022, 0.012, 0.058, 14, 8), skin, 0.086, 0.104, 0, HD);                   // brow ridge
  A(ell(0.016, 0.028, 0.0105, 10, 8), skin, 0.103, 0.064, 0, HD).rotation.z = 0.28; // nose
  A(ell(0.014, 0.011, 0.014, 10, 8), skin, 0.113, 0.046, 0, HD);
  A(rbox(0.008, 0.008, 0.034, 0.003), lip, 0.097, 0.012, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.007, 0.0065, 0.0125, 12, 8), eyeW, 0.0965, 0.082, 0.031*s, HD);
    A(ell(0.0035, 0.0055, 0.0055, 10, 8), eyeD, 0.1025, 0.082, 0.030*s, HD);
    const lid = A(rbox(0.008, 0.0045, 0.029, 0.002), skinD, 0.1, 0.0895, 0.032*s, HD); lid.rotation.y = -0.3*s;
    const eb = A(rbox(0.009, 0.007, 0.034, 0.003), hair, 0.103, 0.1055, 0.033*s, HD); eb.rotation.set(0.12*s, -0.3*s, 0);
  }
  // full beard and moustache
  A(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI*2, 0.44*Math.PI, 0.56*Math.PI).scale(0.078, 0.066, 0.0685), hair, 0.0225, 0.0, 0, HD);
  A(ell(0.034, 0.036, 0.042, 14, 10), hair, 0.068, -0.03, 0, HD);
  for(const s of [-1,1]){
    const m = A(ell(0.009, 0.0065, 0.02, 10, 8), hair, 0.1, 0.027, 0.015*s, HD); m.rotation.set(0.35*s, -0.3*s, 0);
    A(rbox(0.026, 0.055, 0.007, 0.003), hair, 0.018, 0.042, 0.071*s, HD).rotation.x = -0.12*s; // sideburn
  }
  A(rbox(0.006, 0.006, 0.03, 0.002), lip, 0.1035, 0.0125, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.103, 0.115, 0.082), hair, 0.008, 0.088, 0, HD).rotation.y = 0;
  // boonie: crown, uneven soft brim, team band, vents, foliage loops, chin cord
  const HT0 = new THREE.Group(); HD.add(HT0); HT0.position.set(0.004, 0.122, 0); HT0.rotation.z = -0.05;
  A(lathe([[0.112,-0.004],[0.113,0.02],[0.111,0.055],[0.104,0.078],[0.09,0.088],[0.0004,0.092]], 26).scale(1, 1, 0.86), cover, 0, 0, 0, HT0);
  A(lathe([[0.1105,0.076],[0.1065,0.0815],[0.101,0.082]], 26).scale(1, 1, 0.86), od, 0, 0, 0, HT0);
  { const n = 48, rings = [0.104, 0.13, 0.155, 0.174], pos = [], idx = [];
    for(const dy of [0.003, -0.003]) for(const r of rings) for(let j=0;j<=n;j++){ const a = j/n*Math.PI*2, k = (r-0.104)/0.07;
      pos.push(r*Math.cos(a), 0.002 + dy + k*(-0.016 - 0.02*Math.pow(Math.sin(a), 2)*(-1) + 0.005*Math.sin(3*a+0.6)), r*0.9*Math.sin(a)); }
    const w = n+1, m = rings.length;
    for(let i=0;i<m-1;i++) for(let j=0;j<n;j++){ const a = i*w+j; idx.push(a, a+1, a+w, a+1, a+w+1, a+w); const b = a + m*w; idx.push(b, b+w, b+1, b+1, b+w, b+w+1); }
    for(let j=0;j<n;j++){ const a = (m-1)*w+j, b = a + m*w; idx.push(a, a+1, b, a+1, b+1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bm = cover.clone(); bm.side = THREE.DoubleSide; bm.userData = cover.userData; add(cuv(g), bm, 0, 0, 0, HT0); }
  A(lathe([[0.1125,0.012],[0.1165,0.013],[0.1165,0.037],[0.1125,0.038]], 26).scale(1, 1, 0.865), team, 0, 0, 0, HT0);
  for(let i=0;i<10;i++){ const a = (18+i*36)*D; const l = A(rbox(0.005, 0.03, 0.008, 0.002), od, 0.1165*Math.cos(a), 0.025, 0.1165*0.865*Math.sin(a), HT0); l.rotation.y = -a; }
  for(const s of [-1,1]) for(const x of [-0.025, 0.025]){ const v = add(C(0.005, 0.005, 8), blk, x, 0.056, 0.0925*s, HT0); v.rotation.x = Math.PI/2; }
  for(const s of [-1,1]) A(tube([V(0.01, 0.118, 0.091*s), V(0.03, 0.05, 0.079*s), V(0.05, -0.02, 0.05*s), V(0.05, -0.064, 0.0)], 0.0022, 16, 5), leather, 0, 0, 0, HD);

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
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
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
  // 12.7 mm bolt-action anti-materiel rifle, 1.47 m (AM-50 class). x = bore, 0 = rear of receiver
  // =====================================================================
  const R = J.rifle;
  const alongX = (r, x0, x1, y, m, n=14, r2, z=0) => { const o = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), m, (x0+x1)/2, y, z, R); o.rotation.z = -Math.PI/2; return o; };
  // stock: tube, butt, cheek rest, lower strut, monopod
  alongX(0.0165, -0.29, 0.02, -0.004, gun, 16);
  extrude([[-0.29,0.022],[-0.20,0.024],[-0.194,0.0],[-0.235,-0.02],[-0.24,-0.10],[-0.262,-0.128],[-0.29,-0.128]], 0.04, chassis, 0, R, 0.005);
  A(rbox(0.022, 0.158, 0.046, 0.007), rub, -0.299, -0.052, 0, R);
  A(rbox(0.076, 0.016, 0.044, 0.006), blk, -0.243, 0.034, 0, R);
  strap(R, V(-0.245, -0.105, 0), V(0.012, -0.088, 0), 0.02, 0.014, chassis, V(0, 1, 0), 0.01);
  alongX(0.013, -0.215, -0.19, -0.106, gunD);
  { const o = add(C(0.009, 0.05, 10), gunD, -0.205, -0.135, 0, R); add(C(0.016, 0.01, 12), rub, -0.205, -0.163, 0, R); }
  // receiver, bolt, trigger group, grip
  A(rbox(0.29, 0.05, 0.044, 0.008), gun, 0.14, 0.002, 0, R);
  A(rbox(0.33, 0.034, 0.05, 0.006), chassis, 0.17, -0.036, 0, R);
  A(rbox(0.1, 0.022, 0.004, 0.0015), gunD, 0.16, 0.008, 0.022, R);
  alongX(0.0135, -0.018, 0.01, 0.006, metal, 12); add(C(0.015, 0.012, 12), gunD, -0.02, 0.006, 0, R).rotation.z = Math.PI/2;
  rod(R, V(0.03, 0.0, 0.018), V(0.018, -0.028, 0.066), 0.0055, metal, 8); add(new THREE.SphereGeometry(0.0125, 12, 8), gunD, 0.0165, -0.031, 0.072, R);
  extrude([[0.022,-0.045],[0.07,-0.045],[0.058,-0.08],[0.042,-0.16],[-0.004,-0.16],[0.006,-0.11]], 0.03, blk, 0, R, 0.005);
  for(let i=0;i<4;i++) A(rbox(0.036, 0.004, 0.033, 0.0015), gunD, 0.036 - i*0.005, -0.085 - i*0.018, 0, R).rotation.z = 0.1;
  A(rbox(0.07, 0.006, 0.013, 0.002), gun, 0.092, -0.086, 0, R); A(rbox(0.006, 0.036, 0.013, 0.002), gun, 0.127, -0.07, 0, R);
  A(rbox(0.005, 0.026, 0.007, 0.0015), metal, 0.088, -0.064, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]) for(const x of [0.05, 0.13, 0.2, 0.31]) add(C(0.004, 0.004, 6), metal, x, -0.036, 0.0255*s, R).rotation.x = Math.PI/2;
  // forend with lightening slots, carrying point
  A(rbox(0.2, 0.046, 0.05, 0.008), chassis, 0.385, -0.018, 0, R);
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.026, 0.014, 0.003, 0.0012), gunD, 0.32 + i*0.042, -0.016, 0.0252*s, R);
  // heavy fluted barrel and big three-port muzzle brake
  alongX(0.024, 0.27, 0.36, 0.002, gun, 16);
  alongX(0.0205, 0.35, 0.68, 0.002, gun, 16, 0.0185);
  alongX(0.0175, 0.67, 1.02, 0.002, gun, 16, 0.0155);
  for(let i=0;i<6;i++){ const a = i*60*D; A(rbox(0.14, 0.004, 0.004, 0.001), gunD, 0.575, 0.002 + 0.0192*Math.sin(a), 0.0192*Math.cos(a), R).rotation.x = -a; }
  alongX(0.021, 1.0, 1.025, 0.002, gunD, 14);
  for(let i=0;i<3;i++){ const x = 1.036 + i*0.04;
    extrude([[x-0.013,-0.024],[x+0.004,-0.024],[x+0.015,0.002],[x+0.004,0.028],[x-0.013,0.028]], 0.066 - i*0.004, gun, 0, R, 0.004);
    alongX(0.0165, x, x+0.034, 0.002, gunD, 12); }
  add(C(0.009, 0.002, 12), rub, 1.151, 0.002, 0, R).rotation.z = Math.PI/2;
  // burlap wrap on the barrel ahead of the bipod
  for(let i=0;i<5;i++){ const t = A(new THREE.TorusGeometry(0.0195, 0.006, 6, 14), i%2 ? tanM : od, 0.755 + i*0.014, 0.002, 0, R); t.rotation.set(0, Math.PI/2 + (i%2 ? 0.2 : -0.15), 0); }
  // bipod folded forward under the barrel
  A(rbox(0.04, 0.03, 0.056, 0.005), gunD, 0.47, -0.042, 0, R);
  for(const s of [-1,1]){
    add(C(0.011, 0.014, 10), metal, 0.475, -0.05, 0.032*s, R).rotation.x = Math.PI/2;
    rod(R, V(0.475, -0.05, 0.032*s), V(0.62, -0.047, 0.036*s), 0.0085, gun, 10); rod(R, V(0.61, -0.047, 0.036*s), V(0.725, -0.045, 0.038*s), 0.006, metal, 8);
    A(rbox(0.026, 0.012, 0.02, 0.003), rub, 0.728, -0.045, 0.038*s, R); }
  rod(R, V(0.6, -0.047, -0.036), V(0.6, -0.047, 0.036), 0.004, gunD, 6); rod(R, V(0.6, -0.047, 0), V(0.6, -0.01, 0), 0.004, gunD, 6);
  // rail and long scope
  A(rbox(0.26, 0.012, 0.024, 0.002), gunD, 0.15, 0.032, 0, R);
  for(let i=0;i<12;i++) A(rbox(0.008, 0.005, 0.025, 0.001), gun, 0.035 + i*0.021, 0.039, 0, R);
  for(const x of [0.09, 0.215]){ A(rbox(0.026, 0.034, 0.03, 0.004), gun, x, 0.053, 0, R); const t = add(new THREE.TorusGeometry(0.0195, 0.005, 6, 16), gun, x, 0.08, 0, R); t.rotation.y = Math.PI/2;
    add(C(0.005, 0.01, 6), metal, x, 0.052, 0.019, R).rotation.x = Math.PI/2; }
  alongX(0.0165, 0.02, 0.27, 0.08, blk, 16); alongX(0.0165, 0.255, 0.3, 0.08, blk, 16, 0.029); alongX(0.029, 0.3, 0.355, 0.08, blk, 18);
  alongX(0.0225, -0.02, 0.035, 0.08, blk, 16, 0.0205); alongX(0.0235, 0.035, 0.05, 0.08, gunD, 16);
  add(C(0.026, 0.002, 16), glassM, 0.3555, 0.08, 0, R).rotation.z = Math.PI/2; add(C(0.0195, 0.002, 14), glassM, -0.0205, 0.08, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.036, 0.034, 0.034, 0.006), blk, 0.152, 0.08, 0, R);
  add(C(0.0125, 0.022, 12), gunD, 0.152, 0.106, 0, R); add(C(0.0115, 0.02, 12), gunD, 0.152, 0.08, 0.026, R).rotation.x = Math.PI/2;
  add(new THREE.TorusGeometry(0.0295, 0.003, 6, 18), team, 0.335, 0.08, 0, R).rotation.y = Math.PI/2;
  // sling, slack along the front face of the rifle's left side
  A(new THREE.TorusGeometry(0.01, 0.003, 6, 10), metal, 0.44, -0.03, -0.034, R); A(new THREE.TorusGeometry(0.01, 0.003, 6, 10), metal, -0.262, -0.09, -0.027, R);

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

  // sling hangs behind him from the two swivels
  { const pts = []; for(let i=0;i<=14;i++){ const t = i/14; pts.push(V(-0.262 + 0.702*t, -0.09 + 0.06*t - 0.05*Math.sin(Math.PI*t), -0.03 - 0.075*Math.sin(Math.PI*t))); }
    for(let i=0;i<14;i++) strap(R, pts[i], pts[i+1], 0.03, 0.004, web, V(0, 0.35, -1), 0.004); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
