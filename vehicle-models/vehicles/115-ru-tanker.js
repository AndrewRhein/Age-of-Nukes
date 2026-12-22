// Russian tank crewman — base marine skeleton and body in greasy blue-grey coveralls and a ribbed padded helmet,
// track wrench over the right shoulder, left hand on the hip, AKS-74U slung across the belly. Axes: +X front, +Y up, +Z right.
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
  // body attitude: weight on the right leg, wrench over the right shoulder, left hand on the hip
  J.hips.rotation.set(1.5*D, 4*D, 0);
  J.spine.rotation.set(-2*D, 2*D, 1*D);
  J.chest.rotation.set(-1*D, 2*D, 0);
  J.neck.rotation.set(0, -6*D, -1*D);
  J.head.rotation.set(3*D, -14*D, 2*D);
  J.neck.position.y -= 0.03;
  J.l_clavicle.rotation.set(0, 4*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.105, 0.095, -0.20), V(1, 0, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.04, 0.095, 0.125), V(1, 0, 0.2), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 28*D, 0)); setWQ(J.r_foot, qEuler(0, -12*D, 0));
  root.updateMatrixWorld(true);
  const setFing = (p, s, f, a, b) => { J[p+f].rotation.set(s*a*D, 0, 0); J[p+f+'2'].rotation.set(s*b*D, 0, 0); };
  // right hand: closed round the wrench handle; left hand: resting on the hip, fingers forward
  setFing('r_', 1, 'index', 74, 84); setFing('r_', 1, 'middle', 78, 88); setFing('r_', 1, 'ring', 80, 88); setFing('r_', 1, 'pinky', 82, 86);
  J.r_thumb.rotation.set(66*D, 0, 26*D, 'ZXY'); J.r_thumb2.rotation.set(38*D, 0, 0);
  setFing('l_', -1, 'index', 16, 22); setFing('l_', -1, 'middle', 18, 24); setFing('l_', -1, 'ring', 20, 26); setFing('l_', -1, 'pinky', 24, 28);
  J.l_thumb.rotation.set(-8*D, 0, 46*D, 'ZXY'); J.l_thumb2.rotation.set(-10*D, 0, 0);
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  // wrench: handle axis +y in its own frame, lying back over the right shoulder
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  const WG = V(0.245, 1.335, 0.315), WS = V(-0.02, 1.532, 0.215);                      // grip centre, contact on the shoulder
  const wy = WS.clone().sub(WG).normalize(), wz = V(0.18, 0, 1).sub(wy.clone().multiplyScalar(V(0.18, 0, 1).dot(wy))).normalize(), wx = new THREE.Vector3().crossVectors(wy, wz);
  const WW = new THREE.Matrix4().makeBasis(wx, wy, wz); WW.setPosition(WG);
  const RHinW = handInRifle(V(0,0,0), V(0,1,0), 8*D, 1, V(-0.004, -0.072, -0.031));
  WW.clone().multiply(RHinW).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.35, -0.75, 0.8), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const wrench = joint('wrench', 'r_hand', 0, 0, 0);
  RHinW.clone().invert().decompose(wrench.position, wrench.quaternion, sc);
  // left hand on the hip, elbow out to the side
  ik2(J.l_upperarm, J.l_forearm, V(-0.045, 1.062, -0.262), V(-0.45, 0, -1), LUA, LFA, 1);
  const hz = V(-0.46, 0.06, 1).normalize(), hy = V(-0.80, 0.55, 0); hy.sub(hz.clone().multiplyScalar(hy.dot(hz))).normalize();
  setWQ(J.l_hand, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(hy, hz), hy, hz)));
  root.updateMatrixWorld(true);
  // AKS-74U slung across the belly, muzzle down to his left, right side of the gun outward
  const rifle = joint('rifle', 'chest', 0.202, 0.095, 0.105);
  { const X = V(0.0, -0.84, -0.5426), Y = V(0, 0.5426, -0.84); rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); }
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
  id:'ru-tanker', name:'Russian Tank Crewman', nation:'Russia',
  role:'Tank crewman and field mechanic: wrench, AKS-74U',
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
  const uni = marpat(5, '#566471', [['#4d5a66', 16, 8], ['#616f7c', 14, 8], ['#3b4349', 4, 4]], '#55626e'), cover = uni;   // faded blue-grey coverall with grease marks
  const uniD = paint(0x46525d, sm()), uniL = paint(0x687682, sm());
  const web = paint(0x8f7750, sm()), webD = paint(0x6b5738, sm()), canvasM = paint(0x8a8260, sm()), canvasD = paint(0x6d6749, sm()), coy = web;
  const cap = paint(0x3d4042, sm()), capR = paint(0x53575a, sm()), capL = paint(0x9a8464, sm());
  const skin = paint(0xc9977a, sm({roughness:0.78})), skinD = paint(0xa87058, sm()), brow = M(0x6b6259, sm()), stache = paint(0x7a7067, sm());
  const eyeW = M(0xe6e0d6, sm({roughness:0.4})), iris = M(0x3f5563, sm({roughness:0.3}));
  const glove = skin, gloveD = skinD, grease = M(0x4c3a30, sm());
  const bootM = paint(0x3a3733, sm()), bootD = paint(0x2b2927, sm()), sole = M(0x1f1e1d, sm()), lace = M(0x57514a, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x34373a, sm({roughness:0.45})), gunD = M(0x1f2021, sm({roughness:0.6}));
  const wood = paint(0x8a4a24, sm({roughness:0.6})), plum = paint(0x6e3a26, sm({roughness:0.55}));
  const metal = M(0x8c9092, sm({roughness:0.35})), steel = M(0xaab0b3, sm({roughness:0.32, metalness:0.25})), steelD = M(0x7d8386, sm({roughness:0.4}));
  const brass = M(0xb08d45, sm({roughness:0.4})), rag = paint(0xc9c2ae, sm()), ragD = paint(0x9c7c5c, sm()), yel = M(0xd8a526, sm());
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
  // PELVIS / HIPS: one-piece coverall, leather belt, tool pouch, rag
  // =====================================================================
  const H = J.hips;
  A(ell(0.114, 0.108, 0.160, 20, 14), uni, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);
  A(lathe([[0.10,-0.06],[0.160,-0.055],[0.166,-0.01],[0.160,0.05],[0.154,0.085],[0.0004,0.09]], 24).scale(0.71, 1, 1), uni, -0.004, 0, 0, H);
  A(rbox(0.006, 0.11, 0.026, 0.002), uniD, 0.1155, -0.03, 0, H);                       // fly flap
  A(lathe([[0.150,0.052],[0.168,0.053],[0.1695,0.075],[0.168,0.097],[0.150,0.098]], 28).scale(0.72, 1, 1), web, -0.003, 0, 0, H);   // belt
  A(rbox(0.012, 0.056, 0.066, 0.004), brass, 0.121, 0.075, 0, H); A(rbox(0.006, 0.034, 0.042, 0.002), webD, 0.127, 0.075, 0, H); // buckle
  for(const th of [-150, -115, -60, 60, 115, 150]) onEll(A(rbox(0.007, 0.064, 0.02, 0.002), uniD, 0, 0, 0, H), 0.122, 0.170, th, 0.075, 0.0);                 // belt loops
  for(const s of [-1,1]){ onEll(A(rbox(0.008, 0.09, 0.075, 0.003), uniD, 0, 0, 0, H), 0.117, 0.163, s*145, -0.03, 0.004);       // seat pockets
    strap(H, V(0.09, 0.03, 0.105*s), V(0.045, -0.045, 0.155*s), 0.008, 0.008, uniD, V(0.6, 0, s)); }                                 // slant hand pockets
  const TP = new THREE.Group(); H.add(TP); onEll(TP, 0.122, 0.170, 98, 0.015, 0.022);     // canvas tool pouch on the right hip
  A(rbox(0.046, 0.12, 0.115, 0.008), canvasM, 0, -0.005, 0, TP); A(rbox(0.012, 0.075, 0.10, 0.004), canvasD, 0.026, -0.025, 0, TP);
  A(rbox(0.012, 0.03, 0.05, 0.003), web, -0.012, 0.062, 0, TP);
  for(const z of [-0.018, 0.018]) A(rbox(0.004, 0.07, 0.004, 0.001), canvasM, 0.0325, -0.025, z, TP);
  [[-0.036, mats.red, 0.03], [-0.004, yel, 0.045], [0.03, steelD, 0.02]].forEach(([z, m, h], i) => { rod(TP, V(0.006, 0.03, z), V(0.006, 0.066+h*0.2, z), 0.0045, metal, 8);
    if(i < 2){ rod(TP, V(0.006, 0.062, z), V(0.006, 0.075+h, z), 0.0115, m, 10); add(new THREE.SphereGeometry(0.0115, 10, 8), m, 0.006, 0.075+h, z, TP); }
    else { rod(TP, V(0.006, 0.06, z), V(0.006, 0.10, z), 0.007, metal, 8); A(rbox(0.02, 0.022, 0.034, 0.003), metal, 0.006, 0.105, z, TP); } });
  const RG = new THREE.Group(); H.add(RG); onEll(RG, 0.117, 0.163, -147, 0.0, 0.012);      // greasy rag hanging from the seat pocket
  A(ell(0.014, 0.026, 0.03, 10, 8), rag, 0.002, 0.022, 0, RG); { const a = A(rbox(0.008, 0.13, 0.05, 0.003), rag, 0.012, -0.05, 0.008, RG); a.rotation.set(0.08, 0, 0.06);
    const b = A(rbox(0.007, 0.10, 0.04, 0.003), rag, 0.017, -0.035, -0.016, RG); b.rotation.set(-0.14, 0, 0.09); A(rbox(0.004, 0.03, 0.026, 0.0015), ragD, 0.0195, -0.085, 0.01, RG); }
  onEll(A(rbox(0.036, 0.10, 0.062, 0.007), canvasM, 0, 0, 0, H), 0.122, 0.170, 142, 0.05, 0.018);     // spare magazine pouch
  onEll(A(rbox(0.042, 0.034, 0.066, 0.005), canvasD, 0, 0, 0, H), 0.122, 0.170, 142, 0.088, 0.018);
  onEll(add(C(0.006, 0.005, 8), brass, 0, 0, 0, H), 0.122, 0.170, 142, 0.08, 0.041).rotation.z = Math.PI/2;

  // =====================================================================
  // SPINE and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.150,-0.13],[0.156,-0.06],[0.157,0.0],[0.154,0.08],[0.156,0.2],[0,0.205]], 24).scale(0.71, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.007, 0.17, 0.03, 0.002), uniD, 0.111, 0.045, 0, SP);
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  strapPath(CH, [V(0.107, -0.09, 0), V(0.111, 0.0, 0), V(0.115, 0.1, 0), V(0.114, 0.17, 0), V(0.098, 0.232, 0)], 0.03, 0.007, uniD, V(0, 0.08, 0));   // zip flap
  A(rbox(0.006, 0.02, 0.006, 0.0015), brass, 0.105, 0.222, 0, CH);
  // turn-down collar and dark undershirt (striped tanker T-shirt) at the neck
  A(lathe([[0.060,0.25],[0.068,0.262],[0.076,0.284],[0.074,0.292],[0.060,0.296]], 20).scale(0.92, 1, 0.80), uniD, -0.004, 0, 0, CH);
  A(lathe([[0.050,0.27],[0.0595,0.275],[0.0595,0.306],[0.050,0.308]], 20).scale(1.0, 1, 0.76), rag, 0.0, 0, 0, CH);
  A(lathe([[0.050,0.287],[0.0605,0.288],[0.0605,0.296],[0.050,0.297]], 20).scale(1.0, 1, 0.76), uniD, 0.0, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.009, 0.045, 0.045, 0.003), uniD, 0.086, 0.246, 0.032*s, CH); c.rotation.set(-0.5*s, -0.4*s, -0.7);
    // chest pockets with flaps and buttons
    onEll(A(rbox(0.012, 0.075, 0.066, 0.004), uni, 0, 0, 0, CH), 0.114, 0.172, 27*s, 0.115, 0.003);
    onEll(A(rbox(0.014, 0.024, 0.071, 0.004), uniD, 0, 0, 0, CH), 0.114, 0.172, 27*s, 0.15, 0.006);
    onEll(add(C(0.005, 0.004, 8), brass, 0, 0, 0, CH), 0.114, 0.172, 27*s, 0.145, 0.0145).rotation.z = Math.PI/2;
    strap(CH, V(-0.03, 0.289, 0.055*s), V(0.0, 0.246, 0.128*s), 0.03, 0.01, uniD, V(0, 1, 0.5*s));       // shoulder tabs
    A(rbox(0.01, 0.13, 0.007, 0.002), uniD, -0.113, 0.06, 0.055*s, CH);                      // back pleats
  }
  onEll(A(rbox(0.004, 0.02, 0.058, 0.0015), blk, 0, 0, 0, CH), 0.114, 0.172, 27, 0.18, 0.001);    // blank name tapes
  onEll(A(rbox(0.004, 0.02, 0.058, 0.0015), blk, 0, 0, 0, CH), 0.114, 0.172, -27, 0.18, 0.001);
  strapPath(CH, [128, 145, 162, 180, 198, 215, 232].map(a => { const q = ellPt(0.1145, 0.172, a); return V(q[0], 0.17, q[1]); }), 0.012, 0.006, uniD, V(0, 0.17, 0));   // back yoke seam
  A(rbox(0.012, 0.055, 0.085, 0.004), uniD, -0.103, 0.212, 0, CH).rotation.z = -0.45;       // evacuation-handle flap on the upper back
  A(tube([V(-0.107, 0.21, -0.03), V(-0.126, 0.205, -0.015), V(-0.126, 0.205, 0.015), V(-0.107, 0.21, 0.03)], 0.006, 14, 6), web, 0, 0, 0, CH);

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
    A(ell(0.02, 0.018, 0.024, 12, 8), skin, 0.066, 0.052, 0.040*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.011, 0.008, 0.034, 0.003), brow, 0.1045, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  for(const s of [-1,1]){                                                             // eyes, lids
    A(ell(0.009, 0.0075, 0.0135, 12, 8), eyeW, 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.0035, 0.0062, 0.0062, 10, 8), iris, 0.1045, 0.081, 0.031*s, HD);
    A(ell(0.010, 0.0035, 0.0155, 10, 6), skinD, 0.0975, 0.0885, 0.031*s, HD);
  }

  // throat microphone, heavy moustache, stubble shadow, creases, grease smears
  A(new THREE.TorusGeometry(0.068, 0.0055, 6, 26), blk, 0.0, 0.052, 0, NK).rotation.x = Math.PI/2;
  for(const s of [-1,1]){ A(ell(0.011, 0.014, 0.017, 10, 8), capR, 0.064, 0.052, 0.024*s, NK);
    const m = A(ell(0.0115, 0.0085, 0.022, 12, 8), stache, 0.0985, 0.027, 0.017*s, HD); m.rotation.set(0.28*s, 0, 0);
    A(ell(0.006, 0.010, 0.0065, 8, 6), stache, 0.0875, 0.016, 0.037*s, HD);
    strap(HD, V(0.089, 0.046, 0.040*s), V(0.0905, 0.036, 0.0405*s), 0.003, 0.004, skinD, V(1, 0, 0.4*s)); }
  A(ell(0.006, 0.0045, 0.016, 10, 8), skinD, 0.094, 0.0135, 0, HD);

  // =====================================================================
  // PADDED TANKER HELMET (ribbed cloth, ear-phone cups, neck flap)
  // =====================================================================
  const tC = V(0.0, 0.094, 0), tR = [0.121, 0.127, 0.100];
  const aa = ph => Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)))/D;
  const te = ph => 1.20 + 1.15*sstep(40, 66, aa(ph)) + 0.05*sstep(110, 170, aa(ph));
  eshell(tC, tR, te, 1.0, cap, HD);
  eband(tC, tR, te, 0, Math.PI*2, 0.985, capL, 0.0085, HD, 60);                          // fleece edge round the face
  for(const a of [-58, -29, 0, 29, 58]){                                                 // fore-and-aft crash pads
    const t0 = 33 + Math.abs(a)*0.10, pts = []; for(let i=0;i<=16;i++){ const t = (t0 + (156-t0)*i/16)*D; pts.push(V(tC.x + tR[0]*1.015*Math.cos(t), tC.y + tR[1]*1.015*Math.sin(t)*Math.cos(a*D), tR[2]*1.015*Math.sin(t)*Math.sin(a*D))); }
    A(tube(pts, 0.0135, 34, 8), capR, 0, 0, 0, HD); for(const q of [pts[0], pts[16]]) A(new THREE.SphereGeometry(0.0135, 10, 8), capR, q.x, q.y, q.z, HD);
    for(const i of [5, 9, 13]){ const q = pts[i], n = q.clone().sub(tC).normalize(), r = A(new THREE.TorusGeometry(0.0138, 0.0018, 4, 14), cap, q.x, q.y, q.z, HD); r.quaternion.setFromUnitVectors(V(0,0,1), pts[i+1].clone().sub(pts[i-1]).normalize()); }
  }
  for(const y of [0, 1, 2]) eband(tC, tR, () => 1.02 + y*0.085, -60*D, 60*D, 1.035 , y === 1 ? team : capR, y === 1 ? 0.0095 : 0.0085, HD, 16);   // brow pad with team band
  for(const s of [-1,1]) eband(tC, tR, () => 1.42, s*104*D, s*172*D, 1.03, team, 0.0095, HD, 12);     // team band at the back
  for(const y of [1.62, 1.80, 1.98]) eband(tC, tR, () => y, 118*D, 242*D, 1.02, capR, 0.010, HD, 18);   // neck pads
  for(const s of [-1,1]){                                                               // ear-phone cups, straps, chin strap
    const e = add(C(0.043, 0.026, 20, 0.036), capR, 0.0, 0.062, 0.103*s, HD); e.rotation.x = s*Math.PI/2;
    const e2 = add(C(0.03, 0.008, 18), cap, 0.0, 0.062, 0.119*s, HD); e2.rotation.x = s*Math.PI/2;
    A(new THREE.TorusGeometry(0.034, 0.004, 6, 20), cap, 0.0, 0.062, 0.116*s, HD);
    add(C(0.006, 0.006, 8), metal, 0.0, 0.062, 0.124*s, HD).rotation.x = Math.PI/2;
    strap(HD, V(0.03, 0.02, 0.094*s), V(0.062, -0.018, 0.052*s), 0.017, 0.005, webD, V(0.4, -0.5, s), 0.01);
    strap(HD, V(0.062, -0.018, 0.052*s), V(0.074, -0.028, 0), 0.017, 0.005, webD, V(0.3, -1, 0), 0.012);
    A(rbox(0.014, 0.018, 0.006, 0.002), metal, 0.044, 0.004, 0.083*s, HD).rotation.y = -0.5*s;
  }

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
    A(capsule(LFA, 0.036, 0.0235, 16, [[0.0385,-0.07],[0.034,-0.14],[0.026,-0.22]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    A(ell(0.0465, 0.048, 0.0445, 16, 12), uni, 0, -0.008, 0, FAr);
    A(lathe([[0.036,-0.082],[0.047,-0.080],[0.0495,-0.066],[0.0485,-0.05],[0.0495,-0.034],[0.046,-0.022],[0.040,-0.02]], 18), uniD, 0, 0, 0, FAr);   // rolled sleeve
    A(new THREE.TorusGeometry(0.0492, 0.0022, 4, 18), uniL, 0, -0.05, 0, FAr).rotation.x = Math.PI/2;
    if(s < 0){ A(new THREE.TorusGeometry(0.0265, 0.006, 6, 18), webD, 0, -0.225, 0, FAr).rotation.x = Math.PI/2; onLimb(A(C(0.0155, 0.009, 16), metal, 0, 0, 0, FAr), s, -10, -0.225, 0.031).rotation.z = Math.PI/2; onLimb(A(C(0.0125, 0.003, 16), rag, 0, 0, 0, FAr), s, -10, -0.225, 0.0365).rotation.z = Math.PI/2; }   // wristwatch

    // gloved hand
    A(ell(0.031, 0.032, 0.0225, 14, 10), glove, 0, -0.004, 0, HA);                    // wrist
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    for(const f of Object.keys(FING)) A(ell(0.009, 0.010, 0.008, 8, 6), skin, FING[f][0], FING[f][1]+0.004, 0.009*s, HA);  // knuckles
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.1, 0.010, 0.003, 0.001), skinD, 0, -l2*0.92, r*0.78*s, J[p+f+'2']);           // nail
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.004, 0.018, 0.016, 0.0015), gloveD, 0, -0.016, 0.0105*s, J[p+'thumb2']).scale.set(1, 0.6, 0.5);
  }
  // =====================================================================
  // LEGS: coverall trousers bloused into leather boots
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.090, 0.062, 18, [[0.092,-0.09],[0.084,-0.22],[0.073,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.04, 0.087], [-0.2, 0.081], [-0.37, 0.066]], 0.007, 0.004, uniD);
    if(s < 0){ onLimb(A(rbox(0.022, 0.14, 0.095, 0.007), uni, 0, 0, 0, TH), s, 42, -0.215, 0.083); onLimb(A(rbox(0.016, 0.036, 0.10, 0.005), uniD, 0, 0, 0, TH), s, 42, -0.14, 0.09);
      for(const a of [30, 54]) onLimb(add(C(0.0055, 0.005, 8), brass, 0, 0, 0, TH), s, a, -0.147, 0.1).rotation.z = Math.PI/2; }
    else { // narrow tool pocket with a small spanner and a torch
      onLimb(A(rbox(0.020, 0.15, 0.07, 0.006), uniD, 0, 0, 0, TH), s, 55, -0.215, 0.084);
      const q = new THREE.Group(); TH.add(q); onLimb(q, s, 55, -0.15, 0.09);
      A(rbox(0.006, 0.09, 0.014, 0.002), steel, 0, 0.0, 0.016, q); A(new THREE.TorusGeometry(0.0115, 0.0045, 6, 14), steel, 0, 0.054, 0.016, q).rotation.y = Math.PI/2;
      rod(q, V(0.001, -0.03, -0.015), V(0.001, 0.034, -0.015), 0.009, gunD, 10); rod(q, V(0.001, 0.03, -0.015), V(0.001, 0.05, -0.015), 0.0125, gunD, 12); }
    // knee patch across thigh and shin
    onLimb(A(rbox(0.010, 0.085, 0.085, 0.004), uniD, 0, 0, 0, TH), s, 90, -0.375, 0.0615);
    A(capsule(0.245, 0.062, 0.054, 16, [[0.064,-0.08],[0.061,-0.17]]).scale(1, 1, 0.95), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.046, 14, 10), uni, -0.022, -0.115, 0, SH);
    onLimb(A(rbox(0.012, 0.075, 0.085, 0.004), uniD, 0, 0, 0, SH), s, 90, -0.045, 0.0595);
    A(lathe([[0.050,-0.262],[0.062,-0.254],[0.068,-0.234],[0.066,-0.208],[0.058,-0.185]], 18).scale(1.12, 1, 1.02), uni, 0, 0, 0, SH);   // bloused hem
    limbSeam(SH, s, 0, [[-0.02, 0.060], [-0.1, 0.0625], [-0.19, 0.059]], 0.007, 0.004, uniD);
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
  // TRACK WRENCH over the right shoulder (own 'wrench' joint in the right hand; handle along y)
  // =====================================================================
  const W = J.wrench, wg = new THREE.Group(); W.add(wg); wg.rotation.y = Math.PI/2;       // flat of the wrench faces along the wrench's x
  extrude([[-0.0165,-0.10],[0.0165,-0.10],[0.0165,0.30],[0.022,0.36],[-0.022,0.36],[-0.0165,0.30]], 0.013, steel, 0, wg, 0.003);
  for(const z of [-1,1]) A(rbox(0.015, 0.17, 0.003, 0.001), steelD, 0, 0.195, 0.0088*z, wg);   // recessed panel
  extrude([[-0.02,0.345],[0.02,0.345],[0.046,0.375],[0.060,0.415],[0.056,0.455],[0.040,0.482],[0.026,0.474],[0.027,0.425],[0.014,0.408],[-0.014,0.408],[-0.027,0.425],[-0.026,0.474],[-0.040,0.482],[-0.056,0.455],[-0.060,0.415],[-0.046,0.375]], 0.019, steel, 0, wg, 0.004);   // open jaw
  A(new THREE.TorusGeometry(0.030, 0.011, 8, 22), steel, 0, -0.128, 0, wg);                 // ring end
  A(rbox(0.036, 0.02, 0.016, 0.003), steel, 0, -0.098, 0, wg);

  // =====================================================================
  // AKS-74U (on the 'rifle' joint, slung across the belly; stock folded along its left side)
  // =====================================================================
  const R = J.rifle;
  A(rbox(0.245, 0.044, 0.030, 0.004), gun, 0.118, -0.012, 0, R);                       // receiver
  A(rbox(0.215, 0.018, 0.029, 0.008), gun, 0.105, 0.017, 0, R);                        // dust cover
  for(let i=0;i<5;i++) A(rbox(0.003, 0.015, 0.0295, 0.001), gunD, 0.03 + i*0.035, 0.018, 0, R);
  A(rbox(0.075, 0.012, 0.003, 0.001), gunD, 0.145, 0.006, 0.0155, R);                   // ejection port
  A(rbox(0.026, 0.006, 0.014, 0.002), metal, 0.165, 0.004, 0.022, R);                   // charging handle
  A(rbox(0.095, 0.012, 0.003, 0.001), gunD, 0.07, -0.008, 0.0165, R).rotation.z = 0.05;     // selector lever
  A(rbox(0.024, 0.014, 0.018, 0.002), gunD, 0.205, 0.030, 0, R);                        // rear sight on the cover hinge
  extrude([[0.018,-0.030],[0.052,-0.030],[0.044,-0.06],[0.026,-0.118],[-0.006,-0.112],[0.008,-0.066]], 0.028, plum, 0, R, 0.005);   // pistol grip
  A(rbox(0.062, 0.004, 0.012, 0.0015), gun, 0.082, -0.066, 0, R); A(rbox(0.004, 0.034, 0.012, 0.0015), gun, 0.112, -0.05, 0, R);
  A(rbox(0.004, 0.026, 0.006, 0.0015), gunD, 0.075, -0.047, 0, R).rotation.z = 0.25;
  extrude([[0.128,-0.028],[0.186,-0.028],[0.190,-0.07],[0.202,-0.12],[0.224,-0.172],[0.172,-0.190],[0.150,-0.135],[0.133,-0.08]], 0.023, plum, 0, R, 0.004);   // curved magazine
  A(rbox(0.058, 0.009, 0.027, 0.002), plum, 0.199, -0.182, 0, R).rotation.z = 0.33;
  for(const k of [0,1,2]) A(rbox(0.045, 0.003, 0.025, 0.001), webD, 0.163 + k*0.009, -0.065 - k*0.034, 0, R).rotation.z = 0.12 + k*0.09;
  A(rbox(0.105, 0.030, 0.036, 0.008), wood, 0.292, -0.017, 0, R); A(rbox(0.098, 0.022, 0.032, 0.008), wood, 0.290, 0.014, 0, R);   // handguards
  for(const s of [-1,1]) A(rbox(0.08, 0.004, 0.003, 0.001), plum, 0.292, -0.017, 0.0185*s, R);
  A(rbox(0.014, 0.05, 0.034, 0.003), gunD, 0.348, -0.002, 0, R);                        // handguard cap
  add(C(0.0085, 0.05, 12), gun, 0.372, -0.008, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.026, 0.05, 0.02, 0.003), gun, 0.366, 0.010, 0, R); A(rbox(0.006, 0.022, 0.005, 0.001), gunD, 0.366, 0.043, 0, R);   // front sight block
  for(const s of [-1,1]) A(rbox(0.016, 0.022, 0.003, 0.001), gun, 0.366, 0.043, 0.009*s, R);
  add(C(0.0165, 0.062, 14), gunD, 0.420, -0.008, 0, R).rotation.z = Math.PI/2;           // expansion-chamber muzzle booster
  add(cyl(0.021, 0.012, 0.030, 14), gunD, 0.463, -0.008, 0, R).rotation.z = -Math.PI/2;
  for(const x of [0.400, 0.436]) add(C(0.018, 0.005, 14), gun, x, -0.008, 0, R).rotation.z = Math.PI/2;
  // triangular skeleton stock folded forward on the left
  A(rbox(0.018, 0.04, 0.03, 0.003), gunD, -0.008, -0.012, -0.006, R);
  strap(R, V(-0.006, 0.002, -0.022), V(0.232, 0.004, -0.022), 0.010, 0.006, gun, V(0, 0, -1));
  strap(R, V(-0.006, -0.022, -0.022), V(0.225, -0.062, -0.022), 0.010, 0.006, gun, V(0, 0, -1));
  strap(R, V(0.232, 0.014, -0.022), V(0.226, -0.082, -0.022), 0.012, 0.008, gunD, V(0, 0, -1));
  A(new THREE.TorusGeometry(0.009, 0.0024, 6, 12), metal, -0.012, -0.030, 0, R); A(new THREE.TorusGeometry(0.009, 0.0024, 6, 12), metal, 0.352, -0.03, 0, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.28,1.24], spine:[1.38,1.26], chest:[1.34,1.24], neck:[1.12,1.12], clavicle:[1.3,1.6],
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
  // =====================================================================
  // SLING (over the right shoulder, across the back, under the left arm) and the headset lead
  // =====================================================================
  const bulked = v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y));
  const rearS = toL(CH, R.localToWorld(V(-0.012, -0.030, 0))), foreS = toL(CH, R.localToWorld(V(0.352, -0.034, 0)));
  const sl = [V(0.118, 0.19, 0.072), V(0.094, 0.246, 0.077), V(0.045, 0.290, 0.080), V(-0.02, 0.297, 0.080), V(-0.078, 0.254, 0.074), V(-0.116, 0.17, 0.035), V(-0.121, 0.08, -0.03), V(-0.106, 0.005, -0.092), V(-0.06, -0.045, -0.142), V(0.0, -0.075, -0.160), V(0.055, -0.10, -0.140)].map(bulked);
  strapPath(CH, [rearS, V(rearS.x-0.02, (rearS.y+sl[0].y)/2, (rearS.z+sl[0].z)/2)].concat(sl).concat([foreS]), 0.030, 0.005, canvasD, V(0, 0.1, 0));
  const lad = A(rbox(0.010, 0.026, 0.040, 0.003), metal, 0, 0, 0, CH); lad.position.copy(sl[0]).add(V(0.004, -0.006, 0)); lad.rotation.z = 0.2;
  // chest switch box, and the lead from the left ear cup down to it
  root.updateMatrixWorld(true);
  const bx = bulked(V(0.118, 0.062, -0.082)), sb = new THREE.Group(); CH.add(sb); sb.position.copy(bx); sb.rotation.y = 0.42;
  A(rbox(0.032, 0.062, 0.050, 0.005), blk, 0.006, 0, 0, sb); A(rbox(0.008, 0.016, 0.022, 0.002), mats.red, 0.024, 0.012, 0, sb); add(C(0.008, 0.01, 12), metal, 0.024, -0.014, 0, sb).rotation.z = Math.PI/2;
  A(rbox(0.012, 0.012, 0.06, 0.002), metal, -0.008, 0.032, 0, sb);
  const e0 = toL(CH, HD.localToWorld(V(0.02, 0.028, -0.108)));
  A(tube([e0, V(e0.x+0.02, e0.y-0.05, e0.z-0.012), V(0.075, 0.262, -0.128), V(0.142, 0.20, -0.125), V(0.166, 0.13, -0.110), V(bx.x+0.008, bx.y+0.028, bx.z)], 0.0052, 40, 6), blk, 0, 0, 0, CH);
  A(tube([V(bx.x+0.008, bx.y-0.028, bx.z), V(0.166, -0.03, -0.120), V(0.150, -0.10, -0.135), V(0.128, -0.135, -0.155)], 0.0052, 20, 6), blk, 0, 0, 0, CH);
  rod(CH, V(0.129, -0.13, -0.154), V(0.127, -0.175, -0.157), 0.010, metal, 12);

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
