// Egyptian desert commando — head wrap, goggles, chest rig; a jointed figure built as a chain of THREE.Group bones (origin of each group
// sits on the real joint centre), advancing in a crouch with an M4-type carbine shouldered. Axes: +X front, +Y up, +Z his right.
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
const HGX = 0.275;                                            // where the left hand cups the handguard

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
  // body attitude: walking assault crouch, left side forward, torso leaning in behind the weapon
  J.hips.position.set(0, 0.885, 0);
  J.hips.rotation.set(0, -14*D, -6*D);
  J.spine.rotation.set(0, -5*D, -7*D);
  J.chest.rotation.set(0, -6*D, -5*D);
  J.neck.rotation.set(2*D, 10*D, -9*D);
  J.head.rotation.set(5*D, 15*D, 20*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  // legs: long stride, left foot leading, right foot trailing and turned out
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.095, -0.13), V(1, 0, -0.10), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.31, 0.095, 0.17), V(1, 0, 0.35), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 4*D, 0)); setWQ(J.r_foot, qEuler(0, -28*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [66, 70], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s < 0){ J.l_middle.rotation.x = -66*D; J.l_middle2.rotation.x = -72*D; J.l_ring.rotation.x = -66*D; J.l_ring2.rotation.x = -72*D; J.l_pinky.rotation.x = -68*D; J.l_pinky2.rotation.x = -66*D; }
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
  const LHinR = handInRifle(V(HGX, 0, 0), V(0.86, 0.10, -0.42), -118*D, -1, V(0.0, -0.066, 0.046));
  // desired rifle: butt in the right shoulder pocket, bore level and straight ahead
  const B = J.chest.localToWorld(V(0.142, 0.232, 0.128));
  const qR = qEuler(3*D, 2*D, -3*D, 'YZX');
  const org = B.clone().sub(V(-0.236, -0.045, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -0.9, 0.9), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.0, -1.0, -0.75), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'eg-ranger', nation:'Egypt', name:'Egyptian Desert Ranger',
  role:'Desert commando with M4-type carbine (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own desert pattern: wind-drawn streaks of brown and pale sand with a few dark flecks
  function dune(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, len, wid]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a = -0.35 + r()*0.5, L = len*(0.6+r()*0.8), W = wid*(0.6+r()*0.8), lobes = 4 + Math.floor(r()*3);
        for(let i=0;i<lobes;i++){ const t = (i/(lobes-1) - 0.5)*L, w = W*(1 - Math.abs(t/L)*1.1)*(0.75+r()*0.5), oy2 = (r()-0.5)*W*0.7;
          const x = cx + Math.cos(a)*t - Math.sin(a)*oy2, y = cy + Math.sin(a)*t + Math.cos(a)*oy2;
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(x+ox, y+oy, L/lobes*0.85, w, a, 0, 7); g.fill(); } } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = dune(5, '#c4a877', [['#dcc79c', 15, 62, 9], ['#96724a', 19, 70, 9], ['#5f4a33', 11, 34, 4]], '#b8996a');
  // shemagh cloth: woven check, dark brown on sand
  const shem = (() => { const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    g.fillStyle = '#d9c7a0'; g.fillRect(0,0,n,n); g.fillStyle = '#5d4531';
    const q = n/8; for(let i=0;i<8;i++) for(let j=0;j<8;j++) if((i+j)%2){ g.fillRect(i*q+2, j*q+2, q-4, q-4); }
    g.fillStyle = '#7d6246'; for(let i=0;i<8;i++){ g.fillRect(i*q-1, 0, 2, n); g.fillRect(0, i*q-1, n, 2); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false, side:THREE.DoubleSide}); m.userData.ao = true; m.userData.preview = ['#a58c68']; return m; })();
  const coy = paint(0x6f6844, sm()), coyD = paint(0x565134, sm()), web = paint(0x4d4a33, sm());
  const tanM = paint(0xb09468, sm()), od = paint(0x56583e, sm());
  const skin = paint(0x9a6845, sm({roughness:0.78})), skinD = paint(0x7b4f34, sm()), brow = M(0x1d1613, sm());
  const glove = paint(0x5f4c37, sm()), gloveD = paint(0x3d332a, sm());
  const bootM = paint(0x7a5535, sm()), bootD = paint(0x583c27, sm()), sole = M(0x2f2a25, sm()), lace = M(0x6a5d48, sm());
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
  const isCamo = m => m === uni || m === shem;
  const A = (geo, mat, x, y, z, parent) => { if(isCamo(mat)) cuv(geo, mat === shem ? 6.2 : 2.0); return add(geo, mat, x, y, z, parent); };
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

  // ---------- chest rig (soft kit, no plates): bib, four magazine pouches, H-harness ----------
  // cloth sheet from a grid of points: fn(u, v) -> Vector3, u and v in 0..1
  function sheet(fn, nu, nv, mat, parent){ const pos = [], idx = [];
    for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++){ const p = fn(j/nu, i/nv); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const a = i*(nu+1)+j, b = a+1, c = a+nu+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return A(g, mat, 0, 0, 0, parent); }
  const RI = [0.108, 0.168], RO = [0.124, 0.183];
  plate(crescent(RI[0], RI[1], RO[0], RO[1], -66, 66, 16), -0.085, 0.052, coy, CH, 0.006);
  plate(crescent(RI[0], RI[1], RO[0]+0.004, RO[1]+0.004, -64, 64, 16), 0.04, 0.056, coyD, CH, 0.003);          // top binding
  plate(crescent(0.106, 0.166, 0.119, 0.179, 64, 296, 22), -0.045, -0.01, web, CH, 0.003);                    // back strap
  for(const s of [-1,1]){
    plate(crescent(0.108, 0.168, 0.126, 0.186, s > 0 ? 70 : -84, s > 0 ? 84 : -70, 4), -0.05, -0.005, blk, CH, 0.003);   // side buckle
    const hp = [[0.112,0.045],[0.108,0.10],[0.106,0.15],[0.1,0.195],[0.082,0.236],[0.046,0.268],[0,0.283],[-0.046,0.268],[-0.082,0.236],[-0.1,0.195],[-0.106,0.14],[-0.106,0.07],[-0.108,-0.03]];
    strapPath(CH, hp.map(([x,y]) => V(x, y, 0.094*s)), 0.046, 0.01, coy, V(0, 0.08, 0.094*s));
    strapPath(CH, hp.slice(1, 5).map(([x,y]) => V(x+0.006, y, 0.094*s)), 0.022, 0.005, web, V(0, 0.08, 0.094*s));
    A(rbox(0.012, 0.026, 0.05, 0.003), blk, 0.118, 0.085, 0.094*s, CH);                                       // ladder buckle
    // short brass-tipped cartridges in loops on the strap would be too small to read: a flat clip-on light and a clip instead
    A(rbox(0.018, 0.05, 0.026, 0.004), s > 0 ? blk : tanM, 0.122, 0.15, 0.094*s, CH).rotation.z = 0.1;
  }
  for(const th of [-40, -14, 14, 40]){
    onEll(A(rbox(0.046, 0.135, 0.062, 0.008), coy, 0, 0, 0, CH), RO[0], RO[1], th, -0.035, 0.02);
    onEll(A(rbox(0.052, 0.045, 0.066, 0.006), coyD, 0, 0, 0, CH), RO[0], RO[1], th, 0.022, 0.022);
    onEll(A(rbox(0.006, 0.038, 0.018, 0.002), web, 0, 0, 0, CH), RO[0], RO[1], th, -0.006, 0.048);
    onEll(add(C(0.006, 0.005, 8), metal, 0, 0, 0, CH), RO[0], RO[1], th, -0.012, 0.053).rotation.z = Math.PI/2;
    onEll(A(rbox(0.004, 0.004, 0.056, 0.0015), coyD, 0, 0, 0, CH), RO[0], RO[1], th, -0.075, 0.044);
    onEll(A(rbox(0.004, 0.014, 0.05, 0.0015), web, 0, 0, 0, CH), RO[0], RO[1], th, -0.052, 0.044);
  }
  // team-colour tabs on the rig sides
  for(const s of [-1,1]) onEll(A(rbox(0.01, 0.07, 0.034, 0.004), team, 0, 0, 0, CH), RO[0], RO[1], 60*s, -0.02, 0.004);

  // ---------- desert day pack with bedroll, radio and whip antenna ----------
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.178, 0.075, 0);
  A(rbox(0.13, 0.32, 0.25, 0.03), tanM, 0, 0, 0, PK);
  A(rbox(0.136, 0.05, 0.256, 0.02), coy, -0.002, 0.15, 0, PK);                                                 // lid
  A(rbox(0.05, 0.17, 0.19, 0.018), tanM, -0.08, -0.05, 0, PK);                                                 // outer pocket
  A(rbox(0.056, 0.03, 0.194, 0.008), coy, -0.081, 0.035, 0, PK);
  for(const s of [-1,1]){
    A(rbox(0.006, 0.31, 0.022, 0.002), web, -0.066, 0, 0.1*s, PK); A(rbox(0.012, 0.026, 0.03, 0.003), blk, -0.07, 0.075, 0.1*s, PK);
    A(rbox(0.09, 0.19, 0.03, 0.012), coy, -0.005, -0.055, 0.135*s, PK);                                       // side pockets
    A(rbox(0.095, 0.022, 0.034, 0.005), coyD, -0.005, 0.03, 0.136*s, PK);
    A(rbox(0.008, 0.02, 0.022, 0.003), blk, -0.107, 0.028, 0.055*s, PK);
    strap(PK, V(0.05, 0.1, 0.094*s), V(0.085, 0.13, 0.094*s), 0.03, 0.01, web, V(0, 1, 0), 0.02);
  }
  A(rbox(0.004, 0.006, 0.16, 0.002), coyD, -0.106, -0.01, 0, PK);
  A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), web, 0.02, 0.172, 0, PK).rotation.y = Math.PI/2;    // grab handle
  const roll = A(C(0.05, 0.3, 18), uni, -0.02, -0.205, 0, PK); roll.rotation.x = Math.PI/2;                   // bedroll under the pack
  for(const s of [-1,1]){ const e = add(new THREE.TorusGeometry(0.026, 0.007, 6, 16), tanM, -0.02, -0.205, 0.15*s, PK);
    const t = A(C(0.053, 0.02, 18), web, -0.02, -0.205, 0.09*s, PK); t.rotation.x = Math.PI/2;
    A(rbox(0.014, 0.022, 0.026, 0.003), blk, -0.074, -0.205, 0.09*s, PK); }
  A(rbox(0.05, 0.1, 0.034, 0.005), gunD, 0.0, 0.1, -0.128, PK);                                                // radio in the left pocket
  add(C(0.008, 0.016, 10), blk, 0.012, 0.155, -0.128, PK); add(C(0.008, 0.02, 10), blk, -0.012, 0.157, -0.128, PK);
  rod(PK, V(-0.012, 0.16, -0.128), V(-0.05, 0.5, -0.135), 0.003, blk, 6, 0.0018);

  // ---------- belt kit ----------
  const BX = 0.124, BZ = 0.177;
  A(lathe([[0.16,0.045],[0.176,0.046],[0.178,0.05],[0.178,0.088],[0.176,0.092],[0.16,0.093]], 28).scale(0.7, 1, 1), web, -0.004, 0, 0, H);
  A(rbox(0.014, 0.046, 0.05, 0.004), blk, 0.126, 0.069, 0, H);
  const belt = (m, th, y, o) => onEll(m, BX, BZ, th, y, o);
  belt(A(lathe([[0,-0.075],[0.036,-0.073],[0.04,-0.06],[0.04,0.03],[0.034,0.045],[0.02,0.052],[0,0.053]], 16).scale(0.72, 1, 1), coy, 0, 0, 0, H), 128, 0.02, 0.026);     // canteen
  belt(add(C(0.014, 0.018, 12), blk, 0, 0, 0, H), 128, 0.078, 0.026);
  belt(A(rbox(0.06, 0.012, 0.03, 0.003), web, 0, 0, 0, H), 128, 0.045, 0.026);
  belt(A(rbox(0.05, 0.1, 0.1, 0.014), coy, 0, 0, 0, H), 180, 0.03, 0.022);                                    // rear utility pouch
  belt(A(rbox(0.054, 0.034, 0.104, 0.006), coyD, 0, 0, 0, H), 180, 0.068, 0.024);
  belt(A(rbox(0.05, 0.11, 0.085, 0.014), coy, 0, 0, 0, H), -128, 0.02, 0.022);                                // first-aid pouch
  belt(A(rbox(0.006, 0.03, 0.03, 0.003), mats.red, 0, 0, 0, H), -128, 0.02, 0.048);
  belt(A(rbox(0.054, 0.03, 0.088, 0.006), coyD, 0, 0, 0, H), -128, 0.062, 0.024);
  // fighting knife in a sheath on the left hip
  const kn = new THREE.Group(); H.add(kn); belt(kn, -82, 0.03, 0.014); kn.rotation.x = 0.12;
  A(rbox(0.014, 0.16, 0.034, 0.005), blk, 0, -0.06, 0, kn); A(rbox(0.018, 0.012, 0.05, 0.003), metal, 0, 0.026, 0, kn);
  A(rbox(0.018, 0.09, 0.024, 0.006), paint(0x5a3c25, sm()), 0, 0.074, 0, kn); A(rbox(0.018, 0.012, 0.028, 0.004), metal, 0, 0.122, 0, kn);
  A(rbox(0.018, 0.014, 0.038, 0.003), web, 0, -0.02, 0, kn);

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
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.0085, 0.036, 0.003), brow, 0.1045, 0.109, 0.031*s, HD).rotation.x = -0.1*s;  // eyebrows
  }
  A(ell(0.018, 0.012, 0.06, 14, 8), skin, 0.088, 0.108, 0, HD);                   // brow ridge
  A(ell(0.017, 0.034, 0.0105, 10, 8), skin, 0.1, 0.069, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.0145, 0.012, 0.0165, 10, 8), skin, 0.110, 0.046, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  // eyes: white, iris, lids; moustache and light stubble
  const white = M(0xe6ddcd, sm({roughness:0.5})), iris = M(0x2a1a10, sm({roughness:0.3})), stub = paint(0x845740, sm());
  for(const s of [-1,1]){
    A(ell(0.0095, 0.0075, 0.0125, 12, 8), white, 0.0905, 0.086, 0.031*s, HD);
    A(ell(0.0035, 0.0062, 0.0062, 10, 8), iris, 0.0985, 0.0862, 0.030*s, HD);
    A(ell(0.0115, 0.0045, 0.0155, 12, 8), skinD, 0.0905, 0.0935, 0.031*s, HD).rotation.x = 0.1*s;
    A(ell(0.0105, 0.0035, 0.014, 12, 8), skinD, 0.0895, 0.0785, 0.031*s, HD);
    const ms = A(rbox(0.011, 0.011, 0.03, 0.004), brow, 0.0965, 0.0285, 0.0145*s, HD); ms.rotation.set(0.28*s, 0.28*s, 0);
  }
  A(ell(0.0725, 0.0735, 0.0655, 20, 14).scale(1, 0.72, 1), stub, 0.0245, 0.018, 0, HD);
  A(ell(0.0265, 0.0205, 0.031, 12, 8), stub, 0.0805, -0.004, 0, HD);
  A(ell(0.006, 0.0045, 0.018, 10, 6), skinD, 0.0985, 0.0115, 0, HD);                // lower lip

  // ---------- shemagh: wrapped over the crown and round the neck, tails blowing behind ----------
  const hc = V(0.004, 0.103, 0);
  const wrapMax = ph => { const a = Math.abs(ph) > Math.PI ? 2*Math.PI - Math.abs(ph) : Math.abs(ph), t = Math.min(1, Math.max(0, (a/D-40)/34)); return 1.12 + 1.38*t*t*(3-2*t); };
  const hpt = (ph, th, k=1) => { const over = Math.max(0, th - Math.PI/2), kr = 1 - 0.16*over*over;
    const sr = th > Math.PI/2 ? kr : Math.sin(th);
    return V(hc.x + 0.121*k*sr*Math.cos(ph), hc.y + 0.127*k*Math.cos(th), hc.z + 0.104*k*sr*Math.sin(ph)); };
  sheet((u, v) => { const ph = (u*2-1)*Math.PI, th = Math.max(0.0005, v*wrapMax(ph)); return hpt(ph, th, 1 + 0.014*Math.sin(th*9 + 2.2*Math.sin(ph)) * Math.min(1, th)); }, 44, 18, shem, HD);
  const edge = []; for(let j=0;j<56;j++){ const ph = (j/56*2-1)*Math.PI; edge.push(hpt(ph, wrapMax(ph), 1.0)); }
  A(tube(edge, 0.0065, 90, 6, true), shem, 0, 0, 0, HD);                            // rolled hem framing the face
  // overlapping turns of cloth round the brow, each a flattened roll at its own tilt
  for(const [th0, tilt, side, r, k] of [[1.02, 0.10, 0.06, 0.0125, 1.03], [0.84, -0.03, -0.12, 0.0125, 1.03], [0.64, 0.12, 0.10, 0.011, 1.03]]){
    const pts = []; for(let j=0;j<40;j++){ const ph = j/40*Math.PI*2; pts.push(hpt(ph, th0 + tilt*(1-Math.cos(ph)) + side*Math.sin(ph) + 0.02*Math.sin(ph*5), k)); }
    A(tube(pts, r, 80, 7, true), shem, 0, 0, 0, HD); }
  A(ell(0.074, 0.03, 0.062, 20, 10), shem, hc.x - 0.006, hc.y + 0.112, 0, HD);          // cloth bunched over the crown
  // neck rolls (on the neck joint) and the triangular fall over the chest rig
  const ring = (y, rx, rz, r, tilt, wob, parent, x0) => { const pts = []; for(let j=0;j<30;j++){ const a = j/30*Math.PI*2; pts.push(V(x0 + rx*Math.cos(a), y + tilt*Math.cos(a) + wob*Math.sin(3*a+y*40), rz*Math.sin(a))); }
    return A(tube(pts, r, 64, 9, true), shem, 0, 0, 0, parent); };
  ring(0.012, 0.075, 0.088, 0.027, -0.014, 0.005, NK, 0.002);
  ring(0.045, 0.068, 0.076, 0.024, -0.012, 0.005, NK, 0.004);
  ring(0.076, 0.062, 0.068, 0.019, -0.012, 0.004, NK, 0.0);
  const tx = (y, z) => { const rr = y > 0.232 ? 0.148 - (y-0.232)*1.27 : y > 0.19 ? 0.168 - (y-0.19)*0.476 : 0.172; return 0.66*Math.sqrt(Math.max(0.0004, rr*rr - z*z)); };
  for(const [w, len, dx, zc, tw] of [[0.088, 0.155, 0.012, 0.012, 0.018], [0.074, 0.115, 0.021, -0.018, -0.014]])
    sheet((u, v) => { const y = 0.262 - len*v, z = zc*v + (u*2-1)*w*(1 - 0.94*v) + tw*v*v; return V(Math.max(tx(y, z), 0.03 + 0.05*v) + dx + 0.006*Math.sin(u*9 + v*4)*(1-v*0.5) + 0.03*(1-v)*(1-v), y, z); }, 16, 12, shem, CH);
  // knot and two tails streaming back
  const kp = hpt(Math.PI, 1.55, 1.04);
  A(ell(0.024, 0.026, 0.032, 14, 10), shem, kp.x, kp.y, 0.012, HD);
  for(const [z0, len, w, drop, sw, ph0] of [[0.03, 0.27, 0.036, 0.13, 0.05, 0], [-0.008, 0.21, 0.032, 0.17, -0.06, 1.6]])
    sheet((u, v) => { const wv = w*(0.45 + 0.75*Math.min(1, v*2.2)); return V(kp.x + 0.006 - len*v, kp.y + 0.004 - drop*v*v + 0.016*Math.sin(v*7 + ph0)*v + (u-0.5)*wv*2*0.8, z0 + sw*v + 0.014*Math.sin(v*8 + ph0 + u*1.5)*v + (u-0.5)*wv*0.7); }, 5, 16, shem, HD);
  // team-colour goggle strap round the wrap
  { const pts = [-0.009, 0.009].map(dy => { const a = []; for(let j=0;j<=36;j++){ const ph = (34 + j/36*292)*D; const p = hpt(ph, 0.92 + 0.16*(1-Math.cos(ph))*0.5, 1.115); p.y += dy; a.push(p); } return a; });
    sheet((u, v) => { const q = u*36, i = Math.min(35, Math.floor(q)), a = pts[0][i].clone().lerp(pts[0][i+1], q-i), b = pts[1][i].clone().lerp(pts[1][i+1], q-i); return a.lerp(b, v); }, 72, 1, (() => { const m = team; return m; })(), HD);
    for(const p of pts) A(tube(p, 0.0042, 60, 5), team, 0, 0, 0, HD);
    A(rbox(0.012, 0.026, 0.02, 0.003), blk, ...hpt(-100*D, 0.92 + 0.16*(1-Math.cos(100*D))*0.5, 1.15).toArray(), HD).rotation.y = 100*D + Math.PI; }
  // sand goggles pushed up on the brow
  const gg = new THREE.Group(); HD.add(gg); gg.position.set(0.012, 0.135, 0); gg.rotation.z = 0.42;
  const amber = M(0xb8742a, sm({roughness:0.12, metalness:0.2}));
  plate(crescent(0.098, 0.086, 0.128, 0.112, -50, 50, 14), -0.033, 0.031, blk, gg, 0.006);
  plate(crescent(0.120, 0.105, 0.1325, 0.1155, -43, -4, 8), -0.021, 0.020, amber, gg, 0.003);
  plate(crescent(0.120, 0.105, 0.1325, 0.1155, 4, 43, 8), -0.021, 0.020, amber, gg, 0.003);
  plate(crescent(0.090, 0.079, 0.104, 0.092, -52, 52, 12), -0.036, 0.034, tanM, gg, 0.004);     // face foam
  for(const th of [-32, -16, 0, 16, 32]) onEll(A(rbox(0.012, 0.005, 0.016, 0.0015), gunD, 0, 0, 0, gg), 0.114, 0.1, th, 0.033, 0);   // vents
  for(const s of [-1,1]) onEll(A(rbox(0.02, 0.03, 0.016, 0.004), blk, 0, 0, 0, gg), 0.118, 0.103, 52*s, 0, 0.002);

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
    // sleeve rolled to just below the elbow, bare forearm
    A(capsule(0.07, 0.044, 0.044, 16, [[0.047,-0.045]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.0505, 0.0495, 0.036, 18), uni, 0, -0.086, 0, FAr);
    A(new THREE.CylinderGeometry(0.0515, 0.0515, 0.006, 18), uni, 0, -0.075, 0, FAr);
    A(capsule(LFA, 0.04, 0.0285, 16, [[0.0415,-0.09],[0.037,-0.15],[0.030,-0.225]]).scale(1, 1, 0.9), skin, 0, 0, 0, FAr);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0325, 0.0325, 0.018, 16).scale(1, 1, 0.92), blk, 0, -0.225, 0, FAr);          // wristwatch
      onLimb(add(C(0.017, 0.01, 14), gunD, 0, 0, 0, FAr), s, 0, -0.225, 0.034).rotation.z = Math.PI/2; onLimb(add(C(0.0135, 0.003, 14), glassM, 0, 0, 0, FAr), s, 0, -0.225, 0.0395).rotation.z = Math.PI/2; }
    // fingerless glove
    A(new THREE.CylinderGeometry(0.033, 0.033, 0.034, 14).scale(1, 1, 0.8), glove, 0, -0.004, 0, HA);
    A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, -0.004, 0.026*s, HA);
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(rbox(0.066, 0.058, 0.008, 0.003), gloveD, 0, -0.05, 0.016*s, HA);               // back padding
    A(rbox(0.08, 0.018, 0.012, 0.004), gloveD, 0, -0.088, 0.016*s, HA);               // knuckle guard
    A(rbox(0.06, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.016*s, HA);          // palm patch
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.93, r*0.82, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.6, l1*0.55, 0.004, 0.0015), gloveD, 0, -l1*0.5, r*0.85*s, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.0105, 0.0092, 10), skin, 0, 0, 0, J[p+'thumb2']);
  }
  // =====================================================================
  // LEGS and BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    if(s < 0){ // cargo pocket with bellows, flap and buttons (left leg; the right carries the holster)
    onLimb(A(rbox(0.024, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 18, -0.235, 0.083);
    onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), uni, 0, 0, 0, TH), s, 18, -0.155, 0.092);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.165, 0.101); b.rotation.z = Math.PI/2; }
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, -10, -0.235, 0.094);
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, 46, -0.235, 0.094);
    } else {   // drop-leg holster with pistol
      const ho = new THREE.Group(); TH.add(ho); onLimb(ho, s, 4, -0.2, 0.094); 
      A(rbox(0.014, 0.17, 0.1, 0.008), coyD, -0.004, 0, 0, ho); A(rbox(0.034, 0.13, 0.05, 0.008), blk, 0.016, -0.012, 0, ho);
      A(rbox(0.024, 0.036, 0.11, 0.004), gunD, 0.016, 0.062, 0.0, ho).rotation.x = 1.45; const gp = A(rbox(0.024, 0.085, 0.034, 0.006), gunD, 0.016, 0.075, -0.03, ho); gp.rotation.x = -0.95;
      A(rbox(0.038, 0.016, 0.054, 0.003), web, 0.016, 0.02, 0, ho);
      for(const y of [-0.14, -0.25]) A(new THREE.CylinderGeometry(y > -0.2 ? 0.0895 : 0.0825, y > -0.2 ? 0.0885 : 0.081, 0.024, 18).scale(1, 1, 0.94), web, 0, y, 0, TH);
      strap(TH, V(0.0, -0.13, 0.092), V(-0.012, 0.055, 0.094), 0.035, 0.007, web, V(0, 0, 1), 0.01);
    }
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // sewn knee reinforcement
    A(ell(0.02, 0.07, 0.045, 14, 10), tanM, 0.049, -0.02, 0, SH);
    for(const y of [-0.06, 0.02]) A(rbox(0.005, 0.004, 0.06, 0.0015), coyD, y < 0 ? 0.064 : 0.063, y, 0, SH);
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
  // M4-TYPE CARBINE (parented to the right hand through the 'rifle' joint)
  // carry handle, round double-heat-shield handguard, fixed triangular front sight, sliding stock
  // =====================================================================
  const R = J.rifle, sand = paint(0xa98e62, sm());
  const X = (r, h, x, y, z, mat, n=14, r2) => { const m = add(C(r, h, n, r2), mat, x, y, z, R); m.rotation.z = -Math.PI/2; return m; };
  extrude([[0.0,-0.012],[0.0,0.02],[0.19,0.02],[0.19,-0.014]], 0.024, gun, 0, R, 0.004);                              // upper receiver
  extrude([[-0.004,-0.012],[0.19,-0.012],[0.19,-0.03],[0.166,-0.036],[0.166,-0.07],[0.1,-0.07],[0.1,-0.05],[0.02,-0.054],[-0.004,-0.034]], 0.022, gun, 0, R, 0.003);   // lower + mag well
  extrude([[0.108,-0.066],[0.16,-0.066],[0.166,-0.115],[0.18,-0.165],[0.202,-0.215],[0.146,-0.236],[0.125,-0.18],[0.112,-0.12]], 0.022, sand, 0, R, 0.003);                 // magazine
  A(rbox(0.066, 0.01, 0.027, 0.003), sand, 0.175, -0.2275, 0, R).rotation.z = 0.36;
  for(const s of [-1,1]) for(const k of [0,1]) extrude([[0.122+k*0.02,-0.085],[0.127+k*0.02,-0.085],[0.135+k*0.02,-0.135],[0.156+k*0.02,-0.195],[0.151+k*0.02,-0.196],[0.13+k*0.02,-0.137]], 0.002, coyD, 0.0135*s, R, 0.0006);
  extrude([[0.022,-0.048],[0.06,-0.048],[0.052,-0.08],[0.03,-0.158],[-0.01,-0.15],[0.004,-0.11],[0.01,-0.08]], 0.026, blk, 0, R, 0.005);       // pistol grip
  A(rbox(0.05, 0.005, 0.012, 0.002), gun, 0.078, -0.082, 0, R); A(rbox(0.005, 0.03, 0.01, 0.002), gun, 0.055, -0.068, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.077, -0.064, 0, R).rotation.z = 0.25;
  for(const s of [-1,1]){ add(C(0.006, 0.004, 10), gunD, 0.036, -0.026, 0.0125*s, R).rotation.x = Math.PI/2; A(rbox(0.016, 0.004, 0.003, 0.001), gunD, 0.043, -0.026, 0.0145*s, R); }
  for(const x of [0.018, 0.176]) add(C(0.0035, 0.027, 8), metal, x, -0.022, 0, R).rotation.x = Math.PI/2;
  A(rbox(0.066, 0.018, 0.003, 0.001), gunD, 0.108, 0.004, 0.0125, R); A(rbox(0.014, 0.014, 0.009, 0.002), gun, 0.066, 0.008, 0.015, R);
  X(0.0065, 0.022, 0.046, 0.007, 0.016, gun, 10); add(C(0.0055, 0.004, 8), gunD, 0.112, -0.032, 0.013, R).rotation.x = Math.PI/2;
  A(rbox(0.018, 0.012, 0.003, 0.001), gunD, 0.118, -0.022, -0.0125, R); A(rbox(0.024, 0.008, 0.046, 0.002), gunD, 0.002, 0.016, 0, R);
  // detachable carry handle with rear sight
  A(rbox(0.17, 0.009, 0.021, 0.002), gun, 0.1, 0.0245, 0, R);
  extrude([[0.018,0.027],[0.05,0.027],[0.056,0.052],[0.066,0.062],[0.14,0.062],[0.154,0.05],[0.16,0.027],[0.182,0.027],[0.17,0.06],[0.156,0.076],[0.03,0.076],[0.02,0.066]], 0.014, gun, 0, R, 0.0025);
  A(rbox(0.042, 0.016, 0.026, 0.003), gun, 0.042, 0.074, 0, R); A(rbox(0.004, 0.016, 0.012, 0.001), gunD, 0.038, 0.088, 0, R);
  for(const s of [-1,1]) A(rbox(0.028, 0.016, 0.004, 0.0015), gun, 0.038, 0.086, 0.0105*s, R);
  add(C(0.009, 0.007, 12), gunD, 0.044, 0.074, 0.0165, R).rotation.x = Math.PI/2;
  for(const x of [0.045, 0.165]) add(C(0.007, 0.008, 10), gunD, x, 0.03, -0.0135, R).rotation.x = Math.PI/2;
  // buffer tube and sliding stock
  X(0.0145, 0.19, -0.095, -0.004, 0, gun); X(0.0185, 0.01, -0.008, -0.004, 0, gunD);
  extrude([[-0.1,0.014],[-0.225,0.016],[-0.23,0.012],[-0.23,-0.108],[-0.214,-0.112],[-0.196,-0.074],[-0.12,-0.036],[-0.1,-0.022]], 0.036, blk, 0, R, 0.005);
  A(rbox(0.01, 0.126, 0.04, 0.004), rub, -0.232, -0.046, 0, R);
  for(const s of [-1,1]) for(const y of [-0.018, -0.036]) A(rbox(0.07, 0.006, 0.003, 0.001), gunD, -0.178, y, 0.0185*s, R);
  A(rbox(0.036, 0.008, 0.014, 0.002), gunD, -0.135, -0.05, 0, R).rotation.z = -0.5;
  // round ribbed handguard with delta ring
  X(0.0265, 0.012, 0.196, 0, 0, gunD, 18); X(0.024, 0.01, 0.206, 0, 0, gun, 18);
  X(0.0275, 0.165, 0.292, 0, 0, blk, 16, 0.0255);
  for(let i=0;i<9;i++) X(0.0288, 0.007, 0.222 + i*0.0175, 0, 0, blk, 16);
  for(const x of [0.355, 0.366]) X(0.0296, 0.009, x, 0, 0, sand, 16);                                        // sand tape at the front
  X(0.027, 0.006, 0.377, 0, 0, gunD, 16);
  // barrel, front sight tower with bayonet lug and sling loop, flash hider
  X(0.0095, 0.09, 0.42, 0, 0, gun, 12); X(0.0075, 0.1, 0.51, 0, 0, gun, 12);
  extrude([[0.384,-0.014],[0.436,-0.014],[0.436,0.012],[0.418,0.03],[0.41,0.074],[0.398,0.074],[0.39,0.03],[0.384,0.014]], 0.012, gun, 0, R, 0.002);
  for(const s of [-1,1]) A(rbox(0.012, 0.018, 0.003, 0.001), gun, 0.404, 0.078, 0.0065*s, R);
  A(rbox(0.003, 0.016, 0.003, 0.0008), gunD, 0.404, 0.078, 0, R); A(rbox(0.03, 0.012, 0.01, 0.002), gun, 0.42, -0.02, 0, R);
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), metal, 0.394, -0.022, 0, R);
  X(0.0112, 0.042, 0.578, 0, 0, gunD, 12); X(0.0125, 0.006, 0.56, 0, 0, gunD, 12); X(0.0062, 0.002, 0.6, 0, 0, blk, 10);
  for(const a of [0, 1.05, 2.1]) { const m = A(rbox(0.024, 0.0235, 0.0025, 0.001), blk, 0.58, 0, 0, R); m.rotation.x = a; }
  // weapon light clamped to the right of the front sight
  A(rbox(0.02, 0.012, 0.026, 0.002), gunD, 0.42, 0, 0.018, R); X(0.0115, 0.075, 0.425, 0, 0.038, blk, 12); X(0.015, 0.02, 0.47, 0, 0.038, blk, 14); X(0.013, 0.002, 0.481, 0, 0.038, M(0xe8e4d0, {roughness:0.3}), 14);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.22,1.18], spine:[1.24,1.17], chest:[1.24,1.18], neck:[1.12,1.12], clavicle:[1.3,1.6],
    upperarm:[1.24,1.24], forearm:[1.2,1.2], thigh:[1.22,1.22], shin:[1.16,1.16], foot:[1.08,1.12], toes:[1.08,1.12]};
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

  // single-point sling: from the rear of the receiver to a loop on the right harness strap
  root.updateMatrixWorld(true);
  { const a = V(-0.012, -0.03, 0.0), e = toL(R, CH.localToWorld(V(0.108*1.24, 0.09, 0.094*1.18))), m = a.clone().add(e).multiplyScalar(0.5); m.y -= 0.035;
    const c = [a, a.clone().lerp(m, 0.6).add(V(0,-0.008,0)), m, e.clone().lerp(m, 0.5).add(V(0,-0.006,0)), e];
    strapPath(R, c, 0.022, 0.004, od, m.clone().add(V(0, 0.3, 0)));
    A(new THREE.TorusGeometry(0.01, 0.003, 6, 12), metal, -0.012, -0.03, 0, R); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
