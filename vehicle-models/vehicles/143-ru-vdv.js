// Russian VDV machine gunner — big, barrel-chested sergeant standing easy: RPK-74M laid over the right shoulder with
// the magazine up, left fist on the belt, sleeves rolled to the elbow, sky-blue beret, open smock, chest rig and small pack.
// Same jointed skeleton as the base marine. Axes: +X front, +Y up, +Z his right.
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
const GRIPX = 0.35;                                          // where the right hand holds the handguard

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
  // body attitude: feet wide, chest out, weight a little back, head turned towards his left
  J.hips.position.set(0, 0.928, 0);
  J.hips.rotation.set(0, 3*D, 2*D);
  J.spine.rotation.set(0, 2*D, 2*D);
  J.chest.rotation.set(0, 2*D, 1*D);
  J.neck.rotation.set(0, 7*D, -5*D);
  J.head.rotation.set(-2*D, 12*D, 3*D);
  J.l_clavicle.rotation.set(0, 6*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  for(const p of ['l_', 'r_']) J[p+'upperarm'].position.z *= 1.09;          // room for the wider rib cage
  ik2(J.l_thigh, J.l_shin, V(0.07, 0.095, -0.245), V(1, 0, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.05, 0.095, 0.215), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 20*D, 0)); setWQ(J.r_foot, qEuler(0, -30*D, 0));
  root.updateMatrixWorld(true);
  // right fingers wrapped over the handguard, left hand resting on the belt with the thumb behind it
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index: [58, 62], middle: [62, 64], ring: [64, 64], pinky: [66, 66]} : {index: [12, 30], middle: [16, 34], ring: [20, 38], pinky: [24, 42]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*(s > 0 ? 40 : 8)*D, 0, (s > 0 ? 40 : 48)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 40 : 14)*D, 0, 0);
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
  // the gun lies upside down on the shoulder, magazine up and leaning out, muzzle forward and slightly down
  const RHinR = handInRifle(V(GRIPX, -0.004, 0), V(-1, 0, 0), 196*D, 1, V(-0.002, -0.070, -0.041));
  const S0 = J.chest.localToWorld(V(-0.01, 0.262, 0.205));
  const qR = qEuler((180 + 24)*D, -3*D, -9*D, 'YZX');
  const org = S0.clone().add(V(0, 0.037, 0)).sub(V(0.06, 0, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(0.05, -1, 0.55), LUA, LFA, 1);   // elbow down and out, clear of the chest rig
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  // left hand on the hip: fingers forward and down along the belt, palm to the body, elbow out
  { const F = V(0.86, -0.46, 0.20).normalize(), Zp = V(-0.10, 0.28, 1); Zp.sub(F.clone().multiplyScalar(Zp.dot(F))).normalize();
    const Y = F.clone().negate(), X = new THREE.Vector3().crossVectors(Y, Zp);
    rq.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Zp)); rp.copy(J.hips.localToWorld(V(-0.045, 0.085, -0.282)));
    ik2(J.l_upperarm, J.l_forearm, rp, V(-0.55, -0.1, -1), LUA, LFA, 1); setWQ(J.l_hand, rq); root.updateMatrixWorld(true); }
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
  id:'ru-vdv', nation:'Russia', name:'VDV Machine Gunner',
  role:'Airborne squad machine gunner, RPK-74M (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});  // soft-edged leaf blotches in sand, olive and brown
  function blotch(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a = (r()-0.5)*1.2, L = size*(0.7+r()*0.8), pts = [];
        for(let j=0;j<11;j++){ const t = j/11*Math.PI*2, q = 0.55 + r()*0.7; const u = Math.cos(t)*L*q, v = Math.sin(t)*L*0.42*q; pts.push([cx + u*Math.cos(a) - v*Math.sin(a), cy + u*Math.sin(a) + v*Math.cos(a)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); pts.forEach(([x,y], j) => j ? g.lineTo(x+ox, y+oy) : g.moveTo(x+ox, y+oy)); g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = blotch(23, '#a39366', [['#7d7a4c', 26, 26], ['#6b5636', 20, 19], ['#c2b387', 16, 13], ['#4b4a30', 14, 11]], '#948659');
  const cover = uni;
  const coy = paint(0x5d5a3c, sm()), coyD = paint(0x4a4730, sm()), web = paint(0x6f6844, sm());
  const pack = paint(0x77704a, sm()), packD = paint(0x5f5939, sm()), belt = paint(0x6a4629, sm({roughness:0.6}));
  const skin = paint(0xbb7f5c, sm({roughness:0.78})), skinD = paint(0x96593f, sm()), brow = M(0x4a2f1c, sm()), hair = paint(0x7a5230, sm());
  const stub = paint(0xab7452, sm());
  const bootM = paint(0x4b3b2d, sm()), bootD = paint(0x35291f, sm()), sole = M(0x211d19, sm()), lace = M(0xb9b29c, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3b3d3f, sm({roughness:0.45})), gunD = M(0x27292b, sm({roughness:0.6}));
  const plum = paint(0x4a3631, sm()), plumD = paint(0x382925, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x767a7c, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), felt = paint(0x79b9e2, sm()), leather = M(0x1b1c1f, sm({roughness:0.45}));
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

  const DS = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.userData = m.userData; return c; };
  // ring surface: rings listed bottom to top, P(ph, ring) -> point
  function surf(rings, P, nP=40){ const pos = [], idx = [];
    rings.forEach(r => { for(let j=0;j<=nP;j++){ const p = P(j/nP*Math.PI*2, r); pos.push(p.x, p.y, p.z); } });
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // soft beret: leather band, crown pulled down to one side (side = +1 his right), badge and team band
  function beret(HD, side, felt, edge, o){
    const P = (ph, r) => { const k = r[0], h = r[1], f = Math.min(1, h/0.06), w = Math.max(0, side*Math.sin(ph))*Math.min(1, k);
      const lift = o.lift*f*Math.min(1, k)*Math.pow(Math.max(0, Math.cos(ph + side*0.5)), 2);
      return V(0.004 + 0.106*k*Math.cos(ph) - 0.012*f*k*(Math.cos(ph) < 0 ? 1 : 0), 0.119 + 0.010*Math.cos(ph)*Math.min(1, k) + h*1.07 + lift - o.drop*w*f, 0.0885*k*Math.sin(ph) + side*o.flop*w*f); };
    A(surf([[0.97,-0.002],[1.02,0.02],[1.12,0.03],[1.24,0.044],[1.25,0.056],[1.16,0.069],[0.92,0.08],[0.6,0.086],[0.3,0.088],[0.0,0.0885]], P), DS(felt), 0, 0, 0, HD);
    A(surf([[1.0,-0.004],[1.045,-0.003],[1.05,0.004],[1.0,0.005]], P), DS(edge), 0, 0, 0, HD);
    A(surf([[1.0,0.004],[1.052,0.005],[1.062,0.012],[1.05,0.021],[1.0,0.022]], P), DS(team), 0, 0, 0, HD);
    // soft creases running into the drape
    for(const a of [0.55, 1.15, 1.75]){ const pts = []; for(const r of [[1.2,0.064],[1.0,0.0785],[0.75,0.084],[0.45,0.0885]]) pts.push(P(side*a, r)); A(tube(pts, 0.0035, 12, 5), felt, 0, 0, 0, HD); }
    const bp = P(-side*0.42, [1.17, 0.043]), bg = new THREE.Group(); HD.add(bg); bg.position.copy(bp).add(V(0.005, 0.004, 0)); bg.rotation.set(0, side*0.42, 0.12);
    A(ell(0.007, 0.021, 0.0165, 14, 8), mats.brass, 0.0, 0, 0, bg); A(ell(0.006, 0.011, 0.0085, 10, 6), edge, 0.004, 0, 0, bg);
    for(const z of [-0.006, 0.006]){ const t = A(rbox(0.002, 0.04, 0.007, 0.001), edge, -0.115*1.02, 0.09, z, HD); t.rotation.set(z*30, 0, 0.12); }   // ribbon tails
  }
  function eyes(HD, iris, lid, squint){ for(const s of [-1,1]){
    A(ell(0.009, 0.0085, 0.0145, 14, 10), M(0xe9e4da, sm({roughness:0.4})), 0.0965, 0.078, 0.031*s, HD);
    A(ell(0.004, 0.0058, 0.0058, 10, 8), iris, 0.1035, 0.078, 0.030*s, HD); A(ell(0.0025, 0.0028, 0.0028, 8, 6), blk, 0.1063, 0.078, 0.030*s, HD);
    A(ell(0.011, 0.006, 0.0165, 12, 8), lid, 0.0968, 0.0868 - squint, 0.031*s, HD); A(ell(0.0095, 0.0035, 0.015, 12, 6), lid, 0.0965, 0.0695 + squint*0.5, 0.031*s, HD); } }
  // curved AK magazine: arc of slabs from (x0,y0), bending forward
  function akMag(R, x0, y0, n, len, a0, da, w, d, mat, rib){
    const g = new THREE.Group(); R.add(g); const c = [[x0, y0]]; let a = a0;
    for(let i=0;i<n;i++){ c.push([c[i][0] + Math.sin(a)*len/n, c[i][1] - Math.cos(a)*len/n]); a += da/n; }
    const f = [], b = []; c.forEach((p, i) => { const t = a0 + da*i/n; f.push([p[0] + Math.cos(t)*w/2, p[1] + Math.sin(t)*w/2]); b.push([p[0] - Math.cos(t)*w/2, p[1] - Math.sin(t)*w/2]); });
    extrude(f.concat(b.reverse()), d, mat, 0, g, 0.003);
    for(let i=1;i<n;i++){ const t = a0 + da*i/n; A(rbox(w*0.86, 0.005, d+0.006, 0.0015), rib, c[i][0], c[i][1], 0, g).rotation.z = t; }
    const e = c[n]; A(rbox(w+0.012, 0.012, d+0.008, 0.003), rib, e[0], e[1], 0, g).rotation.z = a0 + da; return g; }
  const hx = (r, h, mat, x, y, z, p, n=12) => { const m = add(C(r, h, n), mat, x, y, z, p); m.rotation.z = Math.PI/2; return m; };   // cylinder along x
  const hz = (r, h, mat, x, y, z, p, n=10) => { const m = add(C(r, h, n), mat, x, y, z, p); m.rotation.x = Math.PI/2; return m; };   // cylinder along z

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
  // brown leather belt with plain brass buckle; canteen, field dressing, entrenching tool and knife hang from it
  plate(crescent(0.100, 0.150, 0.137, 0.193, 0, 359.9, 40), 0.024, 0.074, belt, H, 0.003);
  A(rbox(0.01, 0.056, 0.074, 0.005), mats.brass, 0.137, 0.049, 0, H); A(rbox(0.006, 0.036, 0.05, 0.003), paint(0xa9873a, sm()), 0.143, 0.049, 0, H); A(rbox(0.014, 0.058, 0.014, 0.003), belt, 0.135, 0.049, 0.058, H);
  const hp = (geo, mat, th, y, out) => { const m = onEll(A(geo, mat, 0, 0, 0, H), 0.137, 0.193, th, y, out); m.position.x -= 0.004; return m; };
  hp(rbox(0.075, 0.15, 0.115, 0.03), packD, -150, -0.03, 0.034); hp(rbox(0.079, 0.02, 0.119, 0.006), web, -150, -0.03, 0.034); hp(C(0.018, 0.024, 12), blk, -150, 0.055, 0.034); hp(rbox(0.012, 0.09, 0.03, 0.003), web, -150, 0.028, 0.006);
  hp(rbox(0.05, 0.085, 0.09, 0.01), coy, 62, 0.012, 0.022); hp(rbox(0.055, 0.03, 0.095, 0.006), coyD, 62, 0.05, 0.023); hp(rbox(0.005, 0.03, 0.03, 0.002), mats.red, 62, 0.006, 0.049);
  { const g = new THREE.Group(); H.add(g); const q = ellPt(0.137, 0.193, 148), a = ellRot(0.137, 0.193, 148); g.position.set(q[0], 0, q[1]); g.rotation.y = a;       // entrenching tool
    A(rbox(0.024, 0.2, 0.15, 0.01), coyD, 0.02, -0.06, 0, g); A(rbox(0.008, 0.03, 0.156, 0.003), web, 0.032, -0.01, 0, g); A(C(0.0165, 0.36, 12), paint(0x9a7446, sm()), 0.044, -0.17, 0, g); A(ell(0.02, 0.018, 0.02, 12, 8), paint(0x9a7446, sm()), 0.044, -0.35, 0, g);
    for(const y of [-0.05, -0.13]) A(rbox(0.05, 0.022, 0.04, 0.004), belt, 0.04, y, 0, g); A(rbox(0.014, 0.08, 0.05, 0.003), web, 0.012, 0.045, 0, g); }

  // =====================================================================
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // striped undershirt: stripes follow the slope of the shoulders
  function stripes(col, n, frac){ const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#e6e4da'; g.fillRect(0,0,8,256); g.fillStyle = col; for(let i=0;i<n;i++) g.fillRect(0, i*256/n, 8, 256/n*frac);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false, side:THREE.DoubleSide}); m.userData.ao = true; m.userData.preview = [col]; return m; }
  function telUV(g){ const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x = p.getX(i), z = p.getZ(i); uv[i*2] = 0.5; uv[i*2+1] = (p.getY(i) + Math.max(0, 0.17 - Math.hypot(x/0.66, z)))*2.3; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
  // V of undershirt laid over the chest form: half angle grows with height
  const chestR = [[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.076,0.279]];
  const chR = y => { for(let i=0;i<chestR.length-1;i++){ const a = chestR[i], b = chestR[i+1]; if(y <= b[1]) return a[0] + (b[0]-a[0])*Math.max(0, (y-a[1])/(b[1]-a[1])); } return 0.076; };
  const chP = (y, th, off) => V((chR(y)+off)*0.66*Math.cos(th*D) + off*0.3, y, (chR(y)+off)*Math.sin(th*D));
  function telV(y0, y1, half, mat, off=0.003){ const n = 14, m = 10, pos = [], idx = [];
    for(let i=0;i<=n;i++){ const y = y0 + (y1-y0)*i/n; for(let j=0;j<=m;j++){ const p = chP(y, half(y)*(j/m*2-1), off); pos.push(p.x, p.y, p.z); } }
    for(let i=0;i<n;i++) for(let j=0;j<m;j++){ const a = i*(m+1)+j, b = a+1, c = a+m+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(telUV(g), mat, 0, 0, 0, CH); }
  const tel = stripes('#3f8fc4', 15, 0.5);
  const vh = y => 7 + Math.pow(Math.max(0, y-0.05)/0.23, 1.25)*39;
  telV(0.05, 0.279, vh, tel, 0.004);
  // smock worn open: rolled edges down the V, wide lapels, collar turned out behind the neck
  for(const s of [-1,1]){
    strapPath(CH, [0.045,0.09,0.13,0.17,0.205,0.24,0.264,0.276].map(y => chP(y, s*vh(y), 0.007)), 0.02, 0.008, uni, V(0,0.12,0));
    strapPath(CH, [0.175,0.21,0.245,0.27].map(y => chP(y, s*(vh(y)+9), 0.010)), 0.05, 0.007, uni, V(0,0.12,0)); }
  { const pts = []; for(let i=0;i<=12;i++){ const a = (70 + i*220/12)*D; pts.push(V(-0.006 + 0.062*Math.cos(a), 0.279 - 0.006*Math.cos(a), 0.088*Math.sin(a))); } const c = A(tube(pts, 0.0115, 24, 8), uni, 0, 0, 0, CH); c.scale.y = 1.0; }
  // ---------- chest rig: belly band, three long RPK magazine pouches, two utility pouches, H-harness ----------
  plate(crescent(0.11, 0.17, 0.123, 0.184, 0, 359.9, 44), -0.10, -0.006, coy, CH, 0.004);
  for(const y of [-0.088, -0.034]) plate(crescent(0.121, 0.182, 0.127, 0.189, 60, 300, 30), y, y+0.02, web, CH, 0.002);
  for(const s of [-1,1]) for(const tc of [80, 100, 120]) plate(crescent(0.125, 0.187, 0.1315, 0.1945, s*tc-8, s*tc+8, 5), -0.064, -0.036, team, CH, 0.002);
  const cp = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), 0.123, 0.184, th, y, out);
  for(const th of [-26, 0, 26]){
    cp(rbox(0.042, 0.165, 0.066, 0.009), coy, th, -0.04, 0.02); cp(rbox(0.048, 0.038, 0.071, 0.006), coyD, th, 0.036, 0.022);
    cp(rbox(0.006, 0.055, 0.02, 0.002), web, th, 0.012, 0.046); cp(C(0.007, 0.006, 10), metal, th, -0.006, 0.050).rotation.z = Math.PI/2;
    cp(rbox(0.004, 0.005, 0.06, 0.0015), coyD, th, -0.075, 0.042); cp(rbox(0.004, 0.005, 0.06, 0.0015), coyD, th, -0.09, 0.042); }
  for(const th of [-54, 54]){ cp(rbox(0.046, 0.1, 0.08, 0.012), coy, th, -0.05, 0.02); cp(rbox(0.05, 0.034, 0.085, 0.007), coyD, th, -0.008, 0.022); cp(rbox(0.006, 0.036, 0.018, 0.002), web, th, -0.026, 0.046); }
  for(const s of [-1,1]){
    const f = [-0.01, 0.05, 0.11, 0.17, 0.215, 0.245, 0.268].map((y, i) => chP(y, s*(33 + i*3.4), 0.011)), b = [0.268, 0.24, 0.2, 0.14, 0.07, 0.0].map((y, i) => chP(y, s*(180 - (52 - i*6.5)), 0.011));
    strapPath(CH, f.concat(b), 0.034, 0.006, web, V(0, 0.1, 0));
    const k = chP(0.11, s*40, 0.017); A(rbox(0.012, 0.03, 0.044, 0.003), blk, k.x, k.y, k.z, CH).rotation.y = -0.6*s; }
  // radio on his left strap with a stub antenna
  { const k = chP(0.15, -46, 0.026), g = new THREE.Group(); CH.add(g); g.position.copy(k); g.rotation.set(0, 0.85, 0.1); A(rbox(0.03, 0.09, 0.05, 0.007), coyD, 0, -0.01, 0, g); A(rbox(0.026, 0.05, 0.044, 0.005), gunD, 0, 0.05, 0, g);
    add(C(0.0065, 0.1, 8), rub, 0, 0.115, 0.012, g); add(C(0.007, 0.012, 8), blk, 0, 0.08, -0.012, g); A(rbox(0.004, 0.02, 0.03, 0.001), metal, 0.014, 0.052, 0, g); }
  // two hand grenades hooked on the rig beside the pouches, compass and pen pocket on the right strap
  for(const th of [-72, 72]){ const g = new THREE.Group(); CH.add(g); const q = ellPt(0.127, 0.189, th), a = ellRot(0.127, 0.189, th); g.position.set(q[0], -0.03, q[1]); g.rotation.y = a;
    A(ell(0.0215, 0.028, 0.0235, 14, 10), paint(0x4f5a34, sm()), 0.018, 0, 0, g); A(C(0.022, 0.004, 14), coyD, 0.018, 0, 0, g); A(C(0.0085, 0.024, 10), metal, 0.018, 0.036, 0, g); A(rbox(0.005, 0.045, 0.009, 0.002), metal, 0.030, 0.026, 0, g).rotation.z = 0.25; A(new THREE.TorusGeometry(0.008, 0.0016, 5, 12), metal, 0.018, 0.042, 0.012, g); }
  { const k = chP(0.15, 45, 0.019), g = new THREE.Group(); CH.add(g); g.position.copy(k); g.rotation.set(0, -0.8, 0.1); A(rbox(0.014, 0.065, 0.05, 0.005), coyD, 0, 0, 0, g); A(rbox(0.018, 0.022, 0.054, 0.004), coy, 0.001, 0.026, 0, g); for(const z of [-0.012, 0.004]) A(C(0.004, 0.03, 8), z > 0 ? mats.red : blk, 0.004, 0.045, z, g); }
  // ---------- small airborne pack: body, lid, side pockets, straps, rolled groundsheet beneath ----------
  { const g = new THREE.Group(); CH.add(g); g.position.set(-0.165, 0.045, 0);
    A(rbox(0.115, 0.25, 0.27, 0.028), pack, -0.015, 0, 0, g); A(rbox(0.128, 0.075, 0.282, 0.022), packD, -0.017, 0.098, 0, g);
    A(rbox(0.035, 0.12, 0.17, 0.014), pack, -0.082, -0.045, 0, g); A(rbox(0.012, 0.03, 0.176, 0.005), packD, -0.098, 0.008, 0, g);
    for(const s of [-1,1]){ A(rbox(0.075, 0.13, 0.04, 0.014), pack, -0.018, -0.045, 0.145*s, g); A(rbox(0.08, 0.034, 0.044, 0.008), packD, -0.018, 0.014, 0.146*s, g);
      A(rbox(0.006, 0.17, 0.022, 0.002), belt, -0.0835, 0.045, 0.1*s, g); A(rbox(0.01, 0.024, 0.032, 0.003), metal, -0.087, 0.0, 0.1*s, g); }
    const roll = A(C(0.052, 0.3, 18), coy, -0.02, -0.165, 0, g); roll.rotation.x = Math.PI/2; for(const s of [-1,1]){ const e = A(C(0.034, 0.306, 14), coyD, -0.02, -0.165, 0, g); e.rotation.x = Math.PI/2; const t = A(C(0.0545, 0.024, 18), belt, -0.02, -0.165, 0.095*s, g); t.rotation.x = Math.PI/2; }
    A(C(0.036, 0.05, 16), metal, -0.018, -0.075, -0.19, g); for(const y of [-0.097, -0.053]) A(C(0.0385, 0.005, 16), gunD, -0.018, y, -0.19, g); A(new THREE.TorusGeometry(0.018, 0.0035, 6, 12, Math.PI), metal, -0.055, -0.075, -0.19, g).rotation.set(0, 0, Math.PI/2);   // mess tin
    for(const s of [-1,1]) for(const y of [-0.09, 0.055]) A(rbox(y > 0 ? 0.11 : 0.076, 0.014, 0.006, 0.002), belt, -0.018, y, (y > 0 ? 0.142 : 0.167)*s, g);
    for(const z of [-0.05, 0, 0.05]) A(rbox(0.004, 0.09, 0.005, 0.0015), packD, -0.1, -0.055, z, g);
    const h = A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), belt, -0.01, 0.134, 0, g); h.rotation.y = Math.PI/2; }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.045],[0.072,-0.04],[0.064,0.02],[0.059,0.06],[0.055,0.09],[0.046,0.112],[0,0.12]], 18).scale(0.98, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.099, 0.112, 0.081, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.076, 0.072, 0.074, 20, 14), skin, 0.022, 0.032, 0, HD);                    // square jaw
  A(ell(0.03, 0.024, 0.042, 14, 10), skin, 0.066, -0.010, 0, HD);
  A(new THREE.SphereGeometry(1, 22, 10, -Math.PI*0.02, Math.PI*1.04, 0.52*Math.PI, 0.36*Math.PI).rotateY(Math.PI/2).scale(0.078, 0.074, 0.0755), stub, 0.022, 0.032, 0, HD);   // stubble
  for(const s of [-1,1]){
    A(ell(0.018, 0.032, 0.010, 10, 8), skin, -0.006, 0.072, 0.082*s, HD); A(ell(0.0095, 0.019, 0.0045, 8, 6), skinD, -0.003, 0.072, 0.09*s, HD);
    A(ell(0.007, 0.0065, 0.021, 10, 6), brow, 0.107, 0.1015, 0.032*s, HD).rotation.set(-0.12*s, -0.3*s, 0);
    A(ell(0.012, 0.0095, 0.027, 12, 8), hair, 0.102, 0.027, 0.0165*s, HD).rotation.set(0.30*s, -0.25*s, 0);             // moustache halves
    A(ell(0.007, 0.0125, 0.007, 8, 6), hair, 0.093, 0.0145, 0.042*s, HD);
    A(rbox(0.034, 0.055, 0.006, 0.002), hair, 0.008, 0.095, 0.0785*s, HD); }
  A(ell(0.026, 0.014, 0.064, 14, 8), skin, 0.084, 0.1, 0, HD);
  A(ell(0.018, 0.027, 0.0115, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.set(0.06, 0, -0.3); A(ell(0.015, 0.0125, 0.0175, 10, 8), skin, 0.112, 0.045, -0.001, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.36*Math.PI).scale(0.102, 0.115, 0.083), hair, 0.008, 0.088, 0, HD);
  A(rbox(0.007, 0.007, 0.034, 0.003), skinD, 0.094, 0.0115, 0, HD);
  A(rbox(0.003, 0.004, 0.03, 0.001), skinD, 0.0905, 0.053, -0.048, HD).rotation.set(0.5, 0.8, 0);                       // old scar
  eyes(HD, M(0x5a6b4a, sm()), skin, 0.0015);
  beret(HD, -1, felt, leather, {drop:0.046, flop:0.036, lift:0.034});

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.09, 14, 10), uni, -0.012, -0.0, 0.085*s, CL);
    A(ell(0.06, 0.072, 0.058, 16, 12), uni, 0, -0.035, 0.006*s, UA);
    A(lathe([[0,-0.262],[0.046,-0.258],[0.052,-0.2],[0.057,-0.11],[0.054,0],[0.03,0.04],[0,0.05]], 18), uni, 0, 0, 0, UA);   // sleeve
    // sleeve rolled above the elbow: three thick turns
    A(lathe([[0.045,-0.268],[0.053,-0.27],[0.0565,-0.262],[0.0565,-0.228],[0.053,-0.22],[0.045,-0.222]], 20), uni, 0, 0, 0, UA);
    for(const y of [-0.234, -0.247, -0.259]) A(new THREE.TorusGeometry(0.0565, 0.0026, 5, 20), web, 0, y, 0, UA).rotation.x = Math.PI/2;
    A(lathe([[0,-0.3435],[0.0225,-0.337],[0.038,-0.32],[0.0435,-0.3],[0.0445,-0.265],[0.044,-0.23],[0,-0.225]], 16), skin, 0, 0, 0, UA);
    onLimb(A(rbox(0.012, 0.085, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.1, 0.055); onLimb(A(rbox(0.016, 0.028, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.058, 0.058); onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.064, 0.067);
    A(new THREE.CylinderGeometry(0.0595, 0.0595, 0.036, 18), team, 0, -0.18, 0, UA);                 // armband
    // bare forearm
    A(capsule(LFA, 0.043, 0.031, 18, [[0.049,-0.05],[0.047,-0.09],[0.038,-0.17]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    A(ell(0.026, 0.07, 0.02, 12, 8), skin, 0.012, -0.075, 0.03*s, FAr); A(ell(0.014, 0.02, 0.012, 10, 6), skin, -0.036, 0.008, 0, FAr);
    // bare hand: palm, heel, knuckles, nails
    A(new THREE.CylinderGeometry(0.034, 0.036, 0.05, 14).scale(1, 1, 0.78), skin, 0, 0.004, 0, HA);
    A(rbox(0.084, 0.095, 0.031, 0.013), skin, 0, -0.052, 0, HA); A(ell(0.021, 0.032, 0.017, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [fx, fy, l1, l2, r] = FING[f];
      A(ell(0.0105, 0.010, 0.0075, 10, 6), skin, fx, fy + 0.002, 0.012*s, HA);
      A(capsule(l1, r*1.06, r, 10), skin, 0, 0, 0, J[p+f]); A(capsule(l2, r, r*0.88, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.1, 0.010, 0.003, 0.001), skinD, 0, -l2 - 0.001, r*0.82*s, J[p+f+'2']); }
    A(capsule(0.04, 0.0128, 0.012, 10), skin, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.0118, 0.0102, 10), skin, 0, 0, 0, J[p+'thumb2']);
  }
  // watch on the left wrist, cord bracelet on the right
  { const w = J.l_forearm; A(new THREE.CylinderGeometry(0.0365, 0.0365, 0.02, 16).scale(1, 1, 0.94), belt, 0, -0.222, 0, w); const c = onLimb(add(C(0.019, 0.011, 16), metal, 0, 0, 0, w), -1, 0, -0.222, 0.037); c.rotation.x = Math.PI/2; const g = onLimb(add(C(0.015, 0.003, 14), M(0xe6e2d2, sm()), 0, 0, 0, w), -1, 0, -0.222, 0.0435); g.rotation.x = Math.PI/2;
    for(const y of [-0.215, -0.224]) A(new THREE.TorusGeometry(0.0345, 0.0032, 5, 18), coyD, 0, y, 0, J.r_forearm).rotation.x = Math.PI/2; }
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
    // reinforced knee patch sewn to the trousers
    A(ell(0.026, 0.078, 0.046, 16, 12), uni, 0.042, -0.03, 0, SH); for(const y of [-0.07, 0.01]) A(rbox(0.004, 0.004, 0.056, 0.0015), web, 0.0645, y, 0, SH);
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
  // WEAPON
  // =====================================================================
  // RPK-74M: stamped receiver, ribbed dust cover, plum furniture, long heavy barrel, folded bipod, 45-round magazine
  const R = J.rifle;
  extrude([[-0.012,-0.05],[0.115,-0.05],[0.122,-0.056],[0.175,-0.056],[0.205,-0.034],[0.205,0.012],[-0.012,0.012]], 0.03, gun, 0, R, 0.003);
  A(rbox(0.2, 0.026, 0.028, 0.009), gun, 0.095, 0.02, 0, R); for(let i=0;i<6;i++) A(rbox(0.008, 0.028, 0.030, 0.006), gunD, 0.03 + i*0.027, 0.02, 0, R);
  A(rbox(0.09, 0.013, 0.004, 0.0015), gunD, 0.07, -0.006, 0.0168, R).rotation.z = -0.1; hz(0.006, 0.005, metal, 0.028, -0.004, 0.0175, R);
  A(rbox(0.07, 0.013, 0.003, 0.001), metal, 0.14, 0.008, 0.0155, R); hz(0.0045, 0.028, metal, 0.168, 0.008, 0.027, R);
  for(const x of [0.01, 0.045, 0.1, 0.185]) hz(0.003, 0.033, metal, x, -0.03, 0, R, 6);
  A(rbox(0.12, 0.018, 0.006, 0.002), gunD, 0.09, -0.02, -0.018, R);                                                  // side optic rail
  extrude([[0.022,-0.046],[0.062,-0.046],[0.052,-0.078],[0.030,-0.15],[-0.010,-0.145],[0.004,-0.105],[0.012,-0.078]], 0.03, plum, 0, R, 0.006);
  A(rbox(0.064, 0.005, 0.012, 0.002), gun, 0.086, -0.086, 0, R); A(rbox(0.005, 0.034, 0.012, 0.002), gun, 0.117, -0.07, 0, R); A(rbox(0.004, 0.028, 0.006, 0.0015), metal, 0.082, -0.064, 0, R).rotation.z = 0.25;
  A(rbox(0.012, 0.032, 0.014, 0.002), gunD, 0.124, -0.068, 0, R);
  akMag(R, 0.152, -0.046, 9, 0.265, 0.08, 0.66, 0.056, 0.026, plum, plumD);
  // solid folding stock
  A(rbox(0.024, 0.05, 0.032, 0.004), gunD, -0.02, -0.02, 0, R);
  extrude([[-0.026,0.004],[-0.24,-0.012],[-0.262,-0.018],[-0.262,-0.142],[-0.244,-0.146],[-0.17,-0.088],[-0.06,-0.046],[-0.026,-0.044]], 0.038, plum, 0, R, 0.007);
  A(rbox(0.014, 0.134, 0.042, 0.005), rub, -0.267, -0.08, 0, R); for(const s of [-1,1]) A(rbox(0.11, 0.03, 0.004, 0.002), plumD, -0.17, -0.045, 0.0195*s, R).rotation.z = 0.08;
  hz(0.008, 0.046, metal, -0.22, -0.06, 0, R);
  // sling rolled and taped round the stock
  for(let i=0;i<4;i++) A(rbox(0.026, 0.083 + i*0.006, 0.05, 0.004), web, -0.10 - i*0.021, -0.036 - i*0.0045, 0, R).rotation.z = 0.12;
  // rear sight block, handguards, gas tube
  extrude([[0.2,-0.02],[0.262,-0.02],[0.262,0.02],[0.245,0.036],[0.212,0.036],[0.2,0.026]], 0.032, gun, 0, R, 0.003); A(rbox(0.06, 0.006, 0.014, 0.002), gunD, 0.235, 0.041, 0, R).rotation.z = 0.06; A(rbox(0.012, 0.012, 0.02, 0.002), gunD, 0.21, 0.044, 0, R);
  extrude([[0.258,-0.032],[0.44,-0.028],[0.446,-0.02],[0.446,0.006],[0.258,0.006]], 0.046, plum, 0, R, 0.008);
  A(rbox(0.165, 0.026, 0.036, 0.010), plum, 0.348, 0.022, 0, R); for(const s of [-1,1]) for(const y of [-0.02, -0.008]) A(rbox(0.15, 0.004, 0.004, 0.001), plumD, 0.35, y, 0.0268*s, R);
  A(rbox(0.014, 0.05, 0.044, 0.004), gun, 0.45, -0.004, 0, R); hx(0.0095, 0.09, gun, 0.49, 0.024, 0, R);
  // barrel, gas block, front sight, slotted brake, cleaning rod
  hx(0.0105, 0.33, gun, 0.6, 0, 0, R, 14); extrude([[0.505,-0.013],[0.54,-0.013],[0.54,0.016],[0.52,0.036],[0.5,0.036]], 0.024, gun, 0, R, 0.003);
  extrude([[0.7,-0.015],[0.732,-0.015],[0.732,0.012],[0.722,0.046],[0.71,0.046],[0.7,0.012]], 0.02, gun, 0, R, 0.003); add(new THREE.TorusGeometry(0.0095, 0.0025, 6, 14), gun, 0.716, 0.054, 0, R).rotation.y = Math.PI/2; A(rbox(0.003, 0.014, 0.003, 0.001), metal, 0.716, 0.051, 0, R);
  hx(0.0125, 0.06, gunD, 0.772, 0, 0, R, 14); for(const x of [0.762, 0.782]) A(rbox(0.006, 0.008, 0.027, 0.001), metal, x, 0.002, 0, R);
  // folded bipod under the barrel
  A(rbox(0.026, 0.03, 0.036, 0.004), gunD, 0.675, -0.016, 0, R); for(const s of [-1,1]){ rod(R, V(0.675, -0.024, 0.014*s), V(0.46, -0.040, 0.017*s), 0.0058, gun, 8); rod(R, V(0.60, -0.0295, 0.0155*s), V(0.55, -0.0335, 0.016*s), 0.0078, gunD, 8); A(rbox(0.03, 0.012, 0.016, 0.003), gunD, 0.458, -0.040, 0.0175*s, R); }
  A(rbox(0.012, 0.01, 0.046, 0.002), metal, 0.52, -0.036, 0, R);
  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.34,1.24], spine:[1.42,1.27], chest:[1.44,1.31], neck:[1.18,1.18], clavicle:[1.35,1.5],
    upperarm:[1.42,1.42], forearm:[1.34,1.34], thigh:[1.34,1.32], shin:[1.24,1.24], foot:[1.1,1.14], toes:[1.1,1.14]};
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




  root.userData.skeleton = describe(THREE, J);
  }
});
})();

