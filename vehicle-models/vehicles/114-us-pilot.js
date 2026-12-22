// US Air Force fighter pilot — base marine skeleton and body, walking out with the flight helmet carried on
// the left forearm and an M18 pistol lowered in the right hand. Axes: +X front, +Y up, +Z right.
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
  // body attitude: walking out to the aircraft, left foot forward, helmet carried on the left forearm
  J.hips.position.y = 0.928; J.neck.position.y -= 0.036;
  J.hips.rotation.set(0, -7*D, 0);
  J.spine.rotation.set(0, 5*D, -1*D);
  J.chest.rotation.set(0, 6*D, 1*D);
  J.neck.rotation.set(0, 4*D, 1*D);
  J.head.rotation.set(0, 14*D, 1*D);
  J.l_clavicle.rotation.set(0, -4*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.21, 0.095, -0.115), V(1, 0, -0.10), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 7*D, 0));
  const hp = 20*D, tj = V(-0.09, 0.031, 0.135), qf = qEuler(0, -10*D, -hp, 'YXZ');      // rear foot: heel up, toes flat
  ik2(J.r_thigh, J.r_shin, tj.clone().sub(V(0.145, -0.068, 0).applyQuaternion(qf)), V(1, 0, 0.18), LTH, LSH, -1);
  setWQ(J.r_foot, qf); J.r_toes.rotation.set(0, 0, hp);
  root.updateMatrixWorld(true);
  const setFing = (p, s, f, a, b) => { J[p+f].rotation.set(s*a*D, 0, 0); J[p+f+'2'].rotation.set(s*b*D, 0, 0); };
  // right hand: pistol grip, index finger straight along the frame; left hand: open, palm up under the helmet
  setFing('r_', 1, 'index', 8, 6); J.r_index.rotation.z = 14*D;
  setFing('r_', 1, 'middle', 76, 88); setFing('r_', 1, 'ring', 80, 88); setFing('r_', 1, 'pinky', 84, 86);
  J.r_thumb.rotation.set(58*D, 0, 26*D, 'ZXY'); J.r_thumb2.rotation.set(20*D, 0, 0);
  setFing('l_', -1, 'index', 12, 16); setFing('l_', -1, 'middle', 9, 16); setFing('l_', -1, 'ring', 10, 18); setFing('l_', -1, 'pinky', 14, 20);
  J.l_thumb.rotation.set(-14*D, 0, 48*D, 'ZXY'); J.l_thumb2.rotation.set(-12*D, 0, 0);
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // right arm hangs clear of the hip, pistol pointing at the ground ahead of the foot
  const RHinR = handInRifle(V(0, -0.072, 0), V(0.26, 0.97, 0), -4*D, 1, V(-0.004, -0.072, -0.031));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  const qR = qEuler(0, -4*D, -64*D, 'YZX');
  const RH = new THREE.Matrix4().compose(V(0,0,0), qR, V(1,1,1)).multiply(RHinR);
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, V(0.04, 0.895, 0.445), V(-0.8, 0, 1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  // left arm: elbow back, forearm level and forward, palm up
  ik2(J.l_upperarm, J.l_forearm, V(0.105, 1.085, -0.400), V(-0.75, -0.2, -1), LUA, LFA, 1);
  const hm = new THREE.Matrix4().makeBasis(V(0,0,-1), V(-1,0,0), V(0,1,0));
  setWQ(J.l_hand, new THREE.Quaternion().setFromRotationMatrix(hm).premultiply(qEuler(0, -3*D, 2*D))); root.updateMatrixWorld(true);
  const helmet = joint('helmet', 'l_hand', 0, 0, 0);
  helmet.position.copy(J.l_hand.worldToLocal(V(0.205, 1.206, -0.408))); setWQ(helmet, qEuler(0, 16*D, 0));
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
  id:'us-pilot', name:'US Fighter Pilot', nation:'United States',
  role:'Fighter pilot on foot: G-suit, harness, survival vest, pistol',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const uni = paint(0x68714f, sm()), uniD = paint(0x565e41, sm()), cover = uni;           // sage flight suit
  const gs = paint(0x4a5139, sm()), gsD = paint(0x353b2a, sm());                          // G-suit
  const vest = paint(0x4f5238, sm()), vestD = paint(0x3f422e, sm());                      // survival vest
  const web = paint(0xa39772, sm()), webD = paint(0x7d7355, sm());                        // harness webbing
  const lpu = paint(0x33372f, sm());
  const skin = paint(0xb97f58, sm({roughness:0.78})), skinD = paint(0x96604a, sm()), brow = M(0x2e1f17, sm());
  const hair = paint(0x3f2a1d, sm()), hairD = paint(0x322117, sm()), lip = paint(0x9a5148, sm());
  const eyeW = M(0xe6e0d6, sm({roughness:0.4})), iris = M(0x33231a, sm({roughness:0.3}));
  const glove = paint(0x5d654b, sm()), gloveD = paint(0x9b9680, sm());                    // Nomex gloves, grey leather palm
  const bootM = paint(0x35322e, sm()), bootD = paint(0x282624, sm()), sole = M(0x1d1c1b, sm()), lace = M(0x4a4640, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3c3e, sm({roughness:0.45})), gunD = M(0x1f2021, sm({roughness:0.6}));
  const rub = M(0x2b2d2b, sm()), metal = M(0x8c9092, sm({roughness:0.35})), zip = M(0xb59b58, sm({roughness:0.4}));
  const shellM = paint(0xb4b8b4, sm({roughness:0.45})), shellD = paint(0x84898a, sm()), visorM = M(0x15191d, sm({roughness:0.12, metalness:0.3}));
  const paper = M(0xe8e4d4, sm()), orange = M(0xd2661e, sm()), maskM = paint(0x4b514b, sm());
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
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  // open shell on an ellipsoid: c centre, r radii, tm(ph) = polar angle of the lower edge
  const ept = (c, r, ph, th, k=1) => V(c.x + r[0]*k*Math.sin(th)*Math.cos(ph), c.y + r[1]*k*Math.cos(th), c.z + r[2]*k*Math.sin(th)*Math.sin(ph));
  function eshell(c, r, tm, k, mat, parent, p0=0, p1=Math.PI*2, tt=() => 0.0001){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = p0 + (p1-p0)*j/nP, a = tt(ph), p = ept(c, r, ph, a + (tm(ph)-a)*i/nT, k); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, q = a+nP+1, d = q+1; idx.push(a, b, q, b, d, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m2 = mat.clone(); m2.side = THREE.DoubleSide; m2.userData = mat.userData; return A(cuv(g), m2, 0, 0, 0, parent);
  }
  const eband = (c, r, tf, p0, p1, k, mat, w, parent, n=20) => { const pts = []; for(let j=0;j<=n;j++){ const ph = p0+(p1-p0)*j/n; pts.push(ept(c, r, ph, tf(ph), k)); } return A(tube(pts, w, n*2, 6), mat, 0, 0, 0, parent); };

  // =====================================================================
  // PELVIS / HIPS: one-piece flight suit, G-suit waist, harness leg loops
  // =====================================================================
  const H = J.hips;
  A(ell(0.112, 0.108, 0.158, 20, 14), uni, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);
  A(lathe([[0.10,-0.05],[0.158,-0.045],[0.164,0.0],[0.158,0.05],[0.15,0.085],[0.0004,0.09]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H);
  A(lathe([[0.15,-0.012],[0.169,-0.008],[0.172,0.03],[0.168,0.075],[0.15,0.08]], 24).scale(0.71, 1, 1), gs, -0.004, 0, 0, H);   // G-suit girdle
  for(const y of [0.0, 0.064]) A(lathe([[0.165,y-0.004],[0.1745,y-0.003],[0.1745,y+0.003],[0.165,y+0.004]], 24).scale(0.715, 1, 1), gsD, -0.004, 0, 0, H);
  A(rbox(0.006, 0.09, 0.012, 0.002), zip, 0.119, 0.03, 0.045, H);                      // G-suit waist zip
  A(rbox(0.006, 0.09, 0.028, 0.002), uniD, 0.114, -0.052, 0.0, H).rotation.z = -0.25;   // fly
  for(const s of [-1,1]) for(let i=0;i<4;i++) strap(H, V(-0.03+i*0.018, 0.012, 0.171*s), V(-0.012+i*0.018, 0.056, 0.171*s), 0.004, 0.004, web, V(0,0,s)); // waist lacing

  // =====================================================================
  // SPINE and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.15,-0.13],[0.15,-0.06],[0.147,0.04],[0.15,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.006, 0.19, 0.012, 0.002), zip, 0.107, -0.0, 0, SP);                         // suit zip
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  A(ell(0.05, 0.055, 0.125, 18, 12), uni, 0.075, 0.075, 0, CH);                        // bust line under the vest
  A(lathe([[0.062,0.25],[0.069,0.262],[0.072,0.288],[0.069,0.296],[0.061,0.294]], 20).scale(0.92, 1, 0.78), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.008, 0.045, 0.05, 0.003), uni, 0.083, 0.247, 0.034*s, CH); c.rotation.set(-0.5*s, -0.45*s, -0.75); }   // open collar points
  A(tube([0, 45, 90, 135, 180, 225, 270, 315].map(a => V(0.004 + 0.054*Math.cos(a*D), 0.287 - 0.012*Math.cos(a*D), 0.044*Math.sin(a*D))), 0.0165, 40, 8, true), team, 0, 0, 0, CH);  // squadron scarf
  A(ell(0.014, 0.024, 0.022, 10, 8), team, 0.076, 0.256, 0, CH);
  // survival vest: two front halves, back panel, zip gap in the middle
  const VI = [0.108, 0.166], VO = [0.140, 0.184], BO = [0.128, 0.182];
  for(const s of [-1,1]){
    plate(crescent(VI[0], VI[1], VO[0], VO[1], s > 0 ? 6 : -64, s > 0 ? 64 : -6, 12), -0.105, 0.165, vest, CH, 0.006);
    plate(crescent(VI[0], VI[1], 0.124, 0.18, s > 0 ? 60 : -124, s > 0 ? 124 : -60, 12), -0.09, 0.05, vestD, CH, 0.005);
    const st = A(new THREE.TorusGeometry(0.112, 0.009, 8, 22, Math.PI), vest, 0.0, 0.158, 0.088*s, CH); st.scale.set(1.1, 1.06, 2.4);
  }
  plate(crescent(VI[0], VI[1], BO[0], BO[1], 120, 240, 16), -0.105, 0.17, vest, CH, 0.006);
  A(rbox(0.006, 0.255, 0.014, 0.002), zip, 0.122, 0.028, 0, CH);
  A(rbox(0.02, 0.27, 0.05, 0.004), uniD, 0.111, 0.028, 0, CH);
  // vest pockets: radio (his/her right), flares, medical, compass, GPS
  const pocket = (th, y, w, h, d, m, md) => { onEll(A(rbox(d, h, w, 0.007), m, 0, 0, 0, CH), VO[0], VO[1], th, y, d*0.42);
    onEll(A(rbox(d+0.006, h*0.27, w+0.005, 0.005), md, 0, 0, 0, CH), VO[0], VO[1], th, y + h*0.4, d*0.42);
    onEll(A(rbox(0.005, h*0.2, w*0.3, 0.0015), web, 0, 0, 0, CH), VO[0], VO[1], th, y + h*0.3, d*0.92 + 0.004);
    onEll(add(C(0.005, 0.004, 8), blk, 0, 0, 0, CH), VO[0], VO[1], th, y + h*0.25, d*0.92 + 0.0075).rotation.z = Math.PI/2; };
  pocket(24, -0.05, 0.062, 0.085, 0.032, vest, vestD);
  pocket(-24, -0.05, 0.062, 0.085, 0.032, vest, vestD);
  pocket(48, -0.045, 0.055, 0.095, 0.036, vestD, vest);
  pocket(-48, -0.045, 0.055, 0.08, 0.03, vestD, vest);
  pocket(-27, 0.06, 0.05, 0.062, 0.022, vest, vestD);
  const rd = ellPt(VO[0], VO[1], 33);                                                    // survival radio
  A(rbox(0.03, 0.085, 0.045, 0.006), vestD, rd[0]+0.012, 0.055, rd[1], CH); A(rbox(0.025, 0.035, 0.038, 0.004), gunD, rd[0]+0.012, 0.108, rd[1], CH);
  rod(CH, V(rd[0]+0.012, 0.12, rd[1]+0.01), V(rd[0]+0.016, 0.205, rd[1]+0.012), 0.0045, blk, 8, 0.0032);
  add(C(0.006, 0.012, 10), metal, rd[0]+0.012, 0.13, rd[1]-0.01, CH);
  // parachute harness: shoulder straps with canopy releases, chest strap, crossed back
  const hc0 = V(0, 0.08, 0);
  for(const s of [-1,1]){
    strapPath(CH, [V(0.149, -0.108, 0.052*s), V(0.153, 0.0, 0.056*s), V(0.151, 0.09, 0.064*s), V(0.137, 0.17, 0.076*s), V(0.108, 0.232, 0.085*s), V(0.05, 0.292, 0.092*s), V(-0.03, 0.300, 0.092*s), V(-0.09, 0.25, 0.082*s), V(-0.127, 0.17, 0.06*s), V(-0.137, 0.08, 0.02*s), V(-0.139, 0.0, -0.022*s), V(-0.137, -0.1, -0.055*s)], 0.026, 0.007, web, hc0);
    const kg = new THREE.Group(); CH.add(kg); kg.position.set(0.133, 0.193, 0.08*s); kg.rotation.set(0, -0.35*s, 0.55);       // canopy release
    A(rbox(0.016, 0.052, 0.034, 0.004), metal, 0.006, 0, 0, kg); A(rbox(0.012, 0.02, 0.026, 0.003), gunD, 0.014, 0.006, 0, kg);
    A(rbox(0.01, 0.008, 0.04, 0.003), metal, 0.01, 0.028, 0, kg);
    A(rbox(0.012, 0.032, 0.036, 0.003), metal, 0.155, 0.032, 0.058*s, CH);              // chest-strap adjusters
  }
  strap(CH, V(0.158, 0.032, -0.06), V(0.158, 0.032, 0.06), 0.024, 0.006, web, V(1,0,0));
  A(rbox(0.014, 0.034, 0.042, 0.004), metal, 0.163, 0.032, 0, CH); A(rbox(0.008, 0.016, 0.026, 0.002), gunD, 0.171, 0.032, 0, CH);
  strap(CH, V(-0.139, -0.06, -0.06), V(-0.139, -0.06, 0.06), 0.028, 0.008, web, V(-1,0,0));
  onEll(A(rbox(0.02, 0.06, 0.07, 0.006), webD, 0, 0, 0, CH), BO[0], BO[1], 180, 0.045, 0.014);        // back cross plate
  // horse-collar life preserver round the neck with inflation toggles
  const lp = [V(0.128, 0.1, 0.112), V(0.123, 0.17, 0.112), V(0.088, 0.244, 0.108), V(0.02, 0.29, 0.107), V(-0.06, 0.285, 0.092), V(-0.094, 0.268, 0.04)];
  A(tube(lp.concat(lp.slice().reverse().map(v => V(v.x, v.y, -v.z))), 0.0175, 60, 10), lpu, 0, 0, 0, CH);
  for(const s of [-1,1]){ A(ell(0.021, 0.026, 0.021, 12, 8), lpu, 0.128, 0.095, 0.112*s, CH);
    for(const q of [lp[1], lp[3]]) A(ell(0.021, 0.021, 0.0215, 12, 8), webD, q.x, q.y, q.z*s, CH).scale.set(1, 0.42, 1);
    rod(CH, V(0.136, 0.08, 0.114*s), V(0.15, 0.045, 0.118*s), 0.003, blk, 6); add(new THREE.SphereGeometry(0.0085, 10, 8), mats.red, 0.151, 0.04, 0.118*s, CH); }
  // name tape and wings (blank)
  onEll(A(rbox(0.005, 0.022, 0.055, 0.002), blk, 0, 0, 0, CH), VO[0], VO[1], -27, 0.118, 0.004);
  onEll(A(rbox(0.004, 0.005, 0.042, 0.0015), metal, 0, 0, 0, CH), VO[0], VO[1], -27, 0.118, 0.008);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.069, 0.071, 0.059, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.022, 0.018, 0.022, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.018, 0.018, 0.024, 12, 8), skin, 0.0625, 0.052, 0.036*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.007, 0.0045, 0.03, 0.002), brow, 0.1045, 0.105, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.024, 0.013, 0.062, 14, 8), skin, 0.084, 0.098, 0, HD);                   // brow ridge
  A(ell(0.016, 0.026, 0.009, 12, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.010, 0.0085, 0.0115, 12, 8), skin, 0.108, 0.044, 0, HD);                     // nose tip
  for(const s of [-1,1]){                                                             // eyes, lids
    A(ell(0.009, 0.0075, 0.0135, 12, 8), eyeW, 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.0035, 0.0062, 0.0062, 10, 8), iris, 0.1045, 0.081, 0.031*s, HD);
    A(ell(0.010, 0.0035, 0.0155, 10, 6), skinD, 0.0975, 0.0885, 0.031*s, HD);
  }

  A(ell(0.007, 0.0045, 0.0175, 12, 8), lip, 0.0925, 0.0195, 0, HD); A(ell(0.007, 0.005, 0.0145, 12, 8), lip, 0.0915, 0.0125, 0, HD);
  // hair: swept back to a low regulation bun
  const hC = V(0.004, 0.092, 0), hR = [0.104, 0.119, 0.0845];
  const hm = ph => { const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)))/D; return 0.90 + 0.54*sstep(30, 74, a) - 0.12*sstep(82, 98, a) + 0.78*sstep(104, 140, a); };
  eshell(hC, hR, hm, 1.0, hair, HD);
  for(const a of [-64, -40, -18, 6, 28, 48, 68]){ const pts = []; for(let i=0;i<=10;i++){ const t = (52 + i*10.5 + Math.abs(a)*0.06)*D; pts.push(V(hC.x + hR[0]*1.005*Math.cos(t), hC.y + hR[1]*1.005*Math.sin(t)*Math.cos(a*D), hR[2]*1.005*Math.sin(t)*Math.sin(a*D))); }
    A(tube(pts, 0.0042, 22, 5), hairD, 0, 0, 0, HD); }
  A(ell(0.034, 0.037, 0.042, 16, 12), hair, -0.112, 0.062, 0, HD);
  for(const r of [0.02, 0.031]) A(new THREE.TorusGeometry(r, 0.0065, 6, 18), hairD, -0.128 - (0.031-r)*0.9, 0.062, 0, HD).rotation.y = Math.PI/2;
  A(new THREE.TorusGeometry(0.031, 0.005, 6, 18), blk, -0.094, 0.066, 0, HD).rotation.y = Math.PI/2;       // hair tie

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
    if(s < 0) onLimb(A(rbox(0.012, 0.09, 0.055, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
    else onLimb(A(rbox(0.007, 0.06, 0.06, 0.003), uniD, 0, 0, 0, UA), s, 5, -0.11, 0.055);
    if(s < 0) onLimb(A(rbox(0.004, 0.08, 0.006, 0.0015), zip, 0, 0, 0, UA), s, 30, -0.12, 0.062);
    if(s < 0) for(const a of [44, 54]) onLimb(A(rbox(0.008, 0.05, 0.012, 0.003), uni, 0, 0, 0, UA), s, a, -0.135, 0.063); // pen slots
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
    A(rbox(0.066, 0.058, 0.008, 0.003), uniD, 0, -0.05, 0.016*s, HA);               // back padding
    A(rbox(0.08, 0.018, 0.012, 0.004), uniD, 0, -0.088, 0.016*s, HA);               // knuckle guard
    A(rbox(0.06, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.016*s, HA);          // palm patch
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.6, l1*0.55, 0.004, 0.0015), uniD, 0, -l1*0.5, r*0.85*s, J[p+f]);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.004, 0.018, 0.016, 0.0015), gloveD, 0, -0.016, 0.0105*s, J[p+'thumb2']);
  }
  // =====================================================================
  // LEGS: flight suit, cutaway G-suit, harness leg loops, kneeboard, boots
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.086, 0.058, 18, [[0.088,-0.09],[0.079,-0.22],[0.066,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    A(lathe([[0.075,-0.33],[0.0745,-0.334],[0.079,-0.326],[0.088,-0.22],[0.096,-0.10],[0.096,-0.088],[0.085,-0.08]], 20).scale(1, 1, 0.93), gs, 0, 0, 0, TH); // thigh bladder
    for(const [y, r] of [[-0.10, 0.0975], [-0.318, 0.081]]) A(new THREE.TorusGeometry(r, 0.0035, 6, 24), gsD, 0, y, 0, TH).rotation.x = Math.PI/2;
    for(let i=0;i<9;i++){ const y = -0.118 - i*0.0225, r = 0.0965 - (i+0.5)*0.0018;                // side lacing
      const l = onLimb(A(rbox(0.004, 0.004, 0.03, 0.001), web, 0, 0, 0, TH), s, 8, y, r - 0.001); l.rotation.order = 'YXZ'; l.rotation.x = (i%2 ? 0.55 : -0.55); }
    limbSeam(TH, s, 150, [[-0.11, 0.096], [-0.22, 0.089], [-0.315, 0.0805]], 0.008, 0.005, zip);   // G-suit leg zip
    // harness leg loop, with buckle
    const ll = A(new THREE.TorusGeometry(0.0965, 0.0085, 6, 26).scale(1, 0.95, 1.7), web, 0, -0.052, 0, TH); ll.rotation.set(Math.PI/2, 0.32*s, 0);
    onLimb(A(rbox(0.014, 0.034, 0.036, 0.004), metal, 0, 0, 0, TH), s, 68, -0.064, 0.102);
    if(s > 0){ // kneeboard strapped to the right thigh
      const kb = new THREE.Group(); TH.add(kb); onLimb(kb, s, 72, -0.245, 0.092); kb.rotation.order = 'YXZ'; kb.rotation.z = -0.07;
      A(rbox(0.012, 0.16, 0.105, 0.004), blk, 0, 0, 0, kb); A(rbox(0.004, 0.13, 0.088, 0.001), paper, 0.0075, -0.008, 0, kb);
      A(rbox(0.01, 0.016, 0.06, 0.003), metal, 0.01, 0.066, 0, kb);
      for(let i=0;i<4;i++) A(rbox(0.002, 0.003, 0.066, 0.0006), shellD, 0.0098, 0.03 - i*0.022, 0, kb);
      rod(kb, V(0.01, -0.06, 0.047), V(0.01, 0.05, 0.047), 0.0035, orange, 6);
      A(new THREE.CylinderGeometry(0.0885, 0.0865, 0.022, 20).scale(1, 1, 0.94), blk, 0, -0.245, 0, TH);
    } else {   // zipped pocket with orange strap-cutter on the left thigh
      onLimb(A(rbox(0.018, 0.12, 0.078, 0.006), gs, 0, 0, 0, TH), s, 58, -0.225, 0.09);
      onLimb(A(rbox(0.005, 0.1, 0.006, 0.0015), zip, 0, 0, 0, TH), s, 46, -0.225, 0.101);
      onLimb(A(rbox(0.012, 0.075, 0.02, 0.003), gsD, 0, 0, 0, TH), s, 66, -0.235, 0.102);
      onLimb(A(rbox(0.013, 0.045, 0.017, 0.004), orange, 0, 0, 0, TH), s, 66, -0.185, 0.104);
    }
    // shin
    A(capsule(0.255, 0.058, 0.052, 16, [[0.06,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.02, -0.115, 0, SH);
    A(lathe([[0.055,-0.232],[0.0585,-0.236],[0.063,-0.19],[0.067,-0.115],[0.063,-0.074],[0.055,-0.07]], 18).scale(1, 1, 0.98), gs, -0.004, 0, 0, SH);   // calf bladder
    for(const [y, r] of [[-0.078, 0.0655], [-0.226, 0.061]]) A(new THREE.TorusGeometry(r, 0.0032, 6, 22), gsD, -0.004, y, 0, SH).rotation.x = Math.PI/2;
    for(let i=0;i<5;i++){ const l = onLimb(A(rbox(0.004, 0.004, 0.026, 0.001), web, 0, 0, 0, SH), s, 8, -0.1 - i*0.026, 0.0662 - Math.max(0, i-1)*0.0014); l.rotation.order = 'YXZ'; l.rotation.x = (i%2 ? 0.55 : -0.55); }
    limbSeam(SH, s, 40, [[-0.085, 0.066], [-0.13, 0.0665], [-0.222, 0.0605]], 0.007, 0.005, zip);
    A(lathe([[0.049,-0.285],[0.057,-0.282],[0.0575,-0.26],[0.055,-0.235],[0.05,-0.225]], 18).scale(1.14, 1, 1.02), uni, 0, 0, 0, SH);          // trouser hem over the boot
    onLimb(A(rbox(0.005, 0.045, 0.006, 0.0015), zip, 0, 0, 0, SH), s, 20, -0.258, 0.0605);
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
  // G-suit hose with quick-disconnect, hanging from the left of the waist
  const hoseP = [V(0.075, 0.03, -0.142), V(0.112, 0.022, -0.162), V(0.128, -0.045, -0.166), V(0.118, -0.12, -0.16), V(0.112, -0.19, -0.155)];
  A(tube(hoseP, 0.0125, 30, 8), rub, 0, 0, 0, H);
  { const cv = new THREE.CatmullRomCurve3(hoseP); for(let i=2;i<15;i++){ const t = i/15, r = A(new THREE.TorusGeometry(0.0132, 0.0024, 4, 12), gunD, 0, 0, 0, H); r.position.copy(cv.getPoint(t)); r.quaternion.setFromUnitVectors(V(0,0,1), cv.getTangent(t)); } }
  rod(H, V(0.112, -0.185, -0.155), V(0.11, -0.225, -0.154), 0.0155, metal, 12); A(ell(0.02, 0.018, 0.02, 12, 8), gs, 0.088, 0.032, -0.146, H);

  // =====================================================================
  // PISTOL (M18-style 9 mm, on the 'rifle' joint in the right hand)
  // =====================================================================
  const R = J.rifle;
  A(rbox(0.178, 0.026, 0.026, 0.004), gun, 0.05, 0.002, 0, R);                          // slide
  A(rbox(0.15, 0.02, 0.023, 0.003), gun, 0.052, -0.02, 0, R);                          // frame
  A(rbox(0.05, 0.014, 0.022, 0.002), gun, 0.106, -0.028, 0, R);                        // rail
  for(const x of [0.094, 0.108, 0.122]) A(rbox(0.004, 0.005, 0.024, 0.001), gunD, x, -0.034, 0, R);
  extrude([[-0.022,-0.024],[0.03,-0.024],[0.022,-0.06],[0.006,-0.122],[-0.04,-0.122],[-0.028,-0.07],[-0.034,-0.036]], 0.028, gun, 0, R, 0.004);
  A(rbox(0.052, 0.01, 0.034, 0.003), gunD, -0.018, -0.126, 0, R);                     // magazine floorplate
  A(rbox(0.05, 0.005, 0.01, 0.0015), gun, 0.05, -0.062, 0, R); A(rbox(0.005, 0.034, 0.01, 0.0015), gun, 0.074, -0.045, 0, R);
  A(rbox(0.004, 0.022, 0.007, 0.0015), gunD, 0.044, -0.044, 0, R).rotation.z = 0.25;
  A(rbox(0.036, 0.012, 0.004, 0.001), gunD, 0.056, 0.006, 0.0125, R);
  for(let i=0;i<5;i++) for(const s of [-1,1]) A(rbox(0.003, 0.02, 0.002, 0.0006), gunD, -0.032 + i*0.007, 0.002, 0.0132*s, R);
  A(rbox(0.006, 0.007, 0.005, 0.001), gunD, 0.13, 0.017, 0, R); A(rbox(0.012, 0.008, 0.02, 0.0015), gunD, -0.028, 0.017, 0, R);
  add(C(0.0065, 0.008, 12), gunD, 0.142, 0.003, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.018, 0.004, 0.003, 0.001), gunD, 0.0, -0.016, -0.013, R);
  add(new THREE.TorusGeometry(0.007, 0.0018, 5, 12), metal, -0.044, -0.12, 0, R);      // lanyard ring

  // =====================================================================
  // FLIGHT HELMET with visor and oxygen mask, resting on the left palm and forearm
  // =====================================================================
  const HL = J.helmet, h0 = V(0,0,0), hr = [0.142, 0.136, 0.121];
  const aa = ph => Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)))/D;
  const he = ph => 1.22 + 0.98*sstep(34, 66, aa(ph)) - 0.14*sstep(120, 175, aa(ph));
  eshell(h0, hr, he, 1.0, shellM, HL);
  A(ell(0.118, 0.106, 0.104, 20, 14), rub, -0.012, 0.0, 0, HL);                        // liner
  A(ell(0.10, 0.03, 0.09, 18, 8), lpu, -0.02, -0.078, 0, HL);
  eband(h0, hr, he, 0, Math.PI*2, 1.0, gunD, 0.0055, HL, 60);                            // edge roll
  // visor and its lock track
  eshell(h0, hr, ph => 1.78 - 0.26*sstep(25, 62, aa(ph)) - 0.16*(1 - sstep(0, 22, aa(ph))), 1.045, visorM, HL, -66*D, 66*D, () => 0.98);
  eband(h0, hr, () => 0.98, -68*D, 68*D, 1.045, shellD, 0.006, HL, 24);
  for(const s of [-1,1]){ const q = ept(h0, hr, 68*D*s, 1.28, 1.03); const k = add(C(0.017, 0.014, 14), gunD, q.x, q.y, q.z, HL); k.quaternion.setFromUnitVectors(V(0,1,0), q.clone().normalize());
    const k2 = add(C(0.008, 0.02, 10), metal, q.x, q.y, q.z, HL); k2.quaternion.copy(k.quaternion);
    A(ell(0.044, 0.05, 0.014, 16, 10), shellM, -0.008, -0.036, 0.112*s, HL);            // ear-cup bulges
    A(rbox(0.034, 0.02, 0.012, 0.003), metal, 0.052, -0.046, 0.106*s, HL).rotation.y = -0.45*s;   // bayonet receivers
    strap(HL, V(0.055, -0.05, 0.108*s), V(0.13, -0.068, 0.046*s), 0.014, 0.004, web, V(0.6, 0, s), 0.01);
  }
  // team bands: broad stripe over the crown, one bar each side
  for(const z of [-0.011, 0, 0.011]){ const pts = []; for(let i=0;i<=16;i++){ const t = (40 + i*8.4)*D; pts.push(V(hr[0]*1.004*Math.cos(t), hr[1]*1.004*Math.sin(t), z)); } A(tube(pts, 0.0062, 32, 6), team, 0, 0, 0, HL); }
  for(const s of [-1,1]) for(const t of [1.36, 1.45]) eband(h0, hr, () => t, 92*D*s, 150*D*s, 1.0, team, 0.0062, HL, 12);
  // oxygen mask, valve, hose and connector (hangs beside the hand)
  const mg = new THREE.Group(); HL.add(mg); mg.position.set(0.128, -0.058, 0); mg.rotation.z = -0.12;
  A(ell(0.042, 0.05, 0.044, 16, 12), maskM, 0.0, 0.0, 0, mg); A(ell(0.026, 0.034, 0.024, 12, 8), maskM, 0.016, 0.034, 0, mg);
  A(rbox(0.03, 0.05, 0.056, 0.008), gunD, 0.028, -0.008, 0, mg);
  add(C(0.018, 0.016, 14), rub, 0.046, -0.01, 0, mg).rotation.z = Math.PI/2; add(C(0.011, 0.02, 12), metal, 0.048, -0.01, 0, mg).rotation.z = Math.PI/2;
  const oh = [V(0.142, -0.09, 0), V(0.158, -0.135, 0.0), V(0.166, -0.2, 0.012), V(0.15, -0.275, 0.026), V(0.15, -0.34, 0.03)];
  A(tube(oh, 0.0135, 36, 8), rub, 0, 0, 0, HL);
  { const cv = new THREE.CatmullRomCurve3(oh); for(let i=1;i<20;i++){ const t = i/20, r = A(new THREE.TorusGeometry(0.0143, 0.0026, 4, 12), gunD, 0, 0, 0, HL); r.position.copy(cv.getPoint(t)); r.quaternion.setFromUnitVectors(V(0,0,1), cv.getTangent(t)); } }
  rod(HL, V(0.15, -0.335, 0.03), V(0.15, -0.385, 0.03), 0.018, metal, 14); rod(HL, V(0.15, -0.38, 0.03), V(0.15, -0.395, 0.03), 0.013, gunD, 12);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.28,1.24], spine:[1.34,1.24], chest:[1.34,1.24], neck:[1.04,1.04], clavicle:[1.3,1.6],
    upperarm:[1.3,1.3], forearm:[1.24,1.24], thigh:[1.28,1.28], shin:[1.2,1.2], foot:[1.08,1.12], toes:[1.08,1.12]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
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
  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
