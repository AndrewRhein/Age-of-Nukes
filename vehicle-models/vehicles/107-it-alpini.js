// Italian Alpino — base jointed figure standing with one boot up on a boulder, left hand on a planted ice axe,
// ARX160 held by the grip muzzle-up at the right hip. Feathered felt hat, climbing harness, rope, gaiters, alpine pack.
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
const SPIKE = [0.40, 0.250, -0.435], AXE = 0.70;             // where the ice axe stands on the boulder, shaft length
const ROCK = 0.262;                                          // boulder top under the left boot

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.945, 0);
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
  // body attitude: upright on the slope, left boot up on a boulder, scanning to the left
  J.hips.rotation.set(0, -4*D, 0);
  J.spine.rotation.set(0, -2*D, -5*D);
  J.chest.rotation.set(0, -2*D, -3*D);
  J.neck.rotation.set(0, 10*D, 3*D);
  J.head.rotation.set(0, 20*D, 6*D);
  J.l_clavicle.rotation.set(0, -10*D, 0);
  J.r_clavicle.rotation.set(0, 0, 0);
  // legs: right sole flat on the ground, left sole flat on the boulder
  ik2(J.l_thigh, J.l_shin, V(0.33, ROCK + 0.095, -0.15), V(1, 0, -0.22), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.10, 0.095, 0.135), V(1, 0, 0.4), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 10*D, 0)); setWQ(J.r_foot, qEuler(0, -22*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [-3, 2] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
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
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), 14*D, 1, V(-0.004, -0.072, -0.031));
  // desired rifle: held one-handed by the grip, butt near the right hip, muzzle up and forward
  const qR = qEuler(0, -10*D, 40*D, 'YZX');
  const org = V(0.30, 1.13, 0.335).sub(V(0.028, -0.108, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.7, -0.6, 0.9), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  // left palm rests on the head of the ice axe: X along the axe head, fingers draped outward and down
  const hc = Math.cos(48*D), hs = Math.sin(48*D), tilt = 34*D;
  const hX = V(hc, 0, hs), hY = V(-hs*Math.cos(tilt), Math.sin(tilt), hc*Math.cos(tilt)), hZ = new THREE.Vector3().crossVectors(hX, hY);
  const LH = new THREE.Matrix4().makeBasis(hX, hY, hZ), top = V(SPIKE[0], SPIKE[1] + AXE, SPIKE[2]);
  LH.setPosition(top.clone().sub(V(0, -0.070, 0.030).applyMatrix4(LH))); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.5, -0.5, -1.2), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  const axe = joint('iceaxe', 'l_hand', 0, 0, 0);
  axe.position.copy(J.l_hand.worldToLocal(top.clone())); setWQ(axe, qEuler(0, -48*D, 0)); root.updateMatrixWorld(true);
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
  id:'it-alpini', name:'Italian Alpino', nation:'Italy',
  role:'Mountain trooper with ARX160 rifle, rope and ice axe',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // vegetation-like pattern: ragged leaf and branch clusters on a grey-green ground (own drawing)
  function veg(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size, leaf]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ let x = r()*n, y = r()*n, a = -Math.PI/2 + (r()-0.5)*1.6; const steps = 3 + Math.floor(r()*4);
        for(let j=0;j<steps;j++){ x += Math.cos(a)*size*0.7; y += Math.sin(a)*size*0.7; a += (r()-0.5)*1.1;
          for(let q=0;q<leaf;q++){ const b = a + (r()-0.5)*2.6, l = size*(0.5 + r()*0.9), w = l*(0.22 + r()*0.2);
            const P = [[0,0],[l*0.45*Math.cos(b)-w*Math.sin(b), l*0.45*Math.sin(b)+w*Math.cos(b)],[l*Math.cos(b), l*Math.sin(b)],[l*0.5*Math.cos(b)+w*Math.sin(b), l*0.5*Math.sin(b)-w*Math.cos(b)]];
            for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); P.forEach((p,i) => i ? g.lineTo(x+ox+p[0], y+oy+p[1]) : g.moveTo(x+ox+p[0], y+oy+p[1])); g.fill(); } } } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const VG = [['#40502c', 26, 17, 4], ['#5b4630', 17, 15, 4], ['#8a8a5e', 12, 11, 3], ['#24291b', 14, 11, 3]];
  const uni = veg(4, '#66704a', VG, '#4f5a38');
  const cover = veg(17, '#5c6643', VG, '#48532f');
  const coy = paint(0x4f5638, sm()), coyD = paint(0x3b412b, sm()), web = paint(0x474c33, sm());
  const tanM = paint(0x9c8763, sm()), od = paint(0x56583e, sm());
  const skin = paint(0xbd8560, sm({roughness:0.78})), skinD = paint(0x96604a, sm()), brow = M(0x8c877e, sm());
  const glove = paint(0x7a5a38, sm()), gloveD = paint(0x3c2f22, sm());
  const bootM = paint(0x4a3626, sm()), bootD = paint(0x2c231c, sm()), sole = M(0x2f2a25, sm()), lace = M(0xa3402c, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x8f7d5d, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const felt = paint(0x59604a, sm()), feltD = paint(0x3d4334, sm()), beard = paint(0x9a958b, sm()), feather = paint(0x2a211c, sm({side:THREE.DoubleSide}));
  const ropeA = paint(0xa8581f, sm()), ropeB = paint(0xd0a052, sm()), alu = M(0x9aa0a4, sm({roughness:0.35, metalness:0.3})), steelA = M(0x6d7276, sm({roughness:0.35}));
  const poly = paint(0x34362f, sm()), gait = paint(0x34382b, sm()), rockM = paint(0x74736c), rockD = paint(0x5c5b55), moss = paint(0x55602f);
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

  // climbing sit-harness: waist belt, buckle, belay loop, gear loops with karabiners
  A(lathe([[0.176,0.02],[0.19,0.022],[0.193,0.045],[0.19,0.07],[0.17,0.072]], 28).scale(0.72, 1, 1), gloveD, -0.004, 0, 0, H);
  A(lathe([[0.19,0.036],[0.197,0.038],[0.197,0.054],[0.19,0.056]], 28).scale(0.72, 1, 1), ropeA, -0.004, 0, 0, H);
  A(rbox(0.012, 0.034, 0.04, 0.004), alu, 0.140, 0.046, 0.03, H);
  A(new THREE.TorusGeometry(0.03, 0.006, 8, 18), ropeA, 0.146, 0.012, 0, H).rotation.y = 0.3;
  const HB = [0.139, 0.193];
  function krab(th, y, m){ const g = onEll(new THREE.Group(), HB[0], HB[1], th, y, 0.007); H.add(g);
    const pts = [V(0,0.026,-0.006), V(0,0.026,0.01), V(0,0.012,0.017), V(0,-0.024,0.012), V(0,-0.032,0), V(0,-0.024,-0.012), V(0,0.012,-0.013)];
    A(tube(pts, 0.0038, 26, 6, true), m, 0.004, 0, 0, g); }
  for(const s of [-1,1]){
    const lp = []; for(let i=0;i<=8;i++){ const a = i/8, th = s*(70 + 62*a), [x,z] = ellPt(HB[0]+0.004, HB[1]+0.004, th); lp.push(V(x, 0.03 - 0.045*Math.sin(Math.PI*a), z)); }
    A(tube(lp, 0.0045, 20, 6), ropeB, 0, 0, 0, H);
    [82, 96, 110, 122].forEach((d, i) => krab(s*d, -0.028 + (i === 0 || i === 3 ? 0.012 : -0.002), i%2 ? alu : steelA));
    for(const d of [96, 110]){ onEll(A(rbox(0.005, 0.07, 0.014, 0.002), i2(d, s), 0, 0, 0, H), HB[0], HB[1], s*d, -0.085, 0.012); krab(s*d, -0.128, alu); }
  }
  function i2(d, s){ return (d > 100) === (s > 0) ? ropeA : ropeB; }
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

  // windproof smock: hood rolled behind the neck, zip, chest pockets with flaps
  A(new THREE.TorusGeometry(0.076, 0.026, 10, 22), uni, -0.012, 0.274, 0, CH).rotation.set(Math.PI/2, 0.22, 0);
  A(rbox(0.006, 0.24, 0.012, 0.002), feltD, 0.114, 0.07, 0, CH);
  A(rbox(0.008, 0.02, 0.008, 0.002), alu, 0.119, 0.16, 0, CH);
  for(const s of [-1,1]){
    onEll(A(rbox(0.014, 0.085, 0.075, 0.006), uni, 0, 0, 0, CH), 0.113, 0.172, 30*s, 0.115, 0.002);
    onEll(A(rbox(0.014, 0.028, 0.08, 0.005), uni, 0, 0, 0, CH), 0.113, 0.172, 30*s, 0.155, 0.007);
    onEll(add(C(0.006, 0.004, 8), blk, 0, 0, 0, CH), 0.113, 0.172, 30*s, 0.15, 0.015).rotation.z = Math.PI/2;
  }
  // low chest rig: band, three rifle pouches, radio, compass pouch
  plate(crescent(0.104, 0.158, 0.120, 0.175, -80, 80, 18), -0.115, -0.02, coyD, CH, 0.004);
  plate(crescent(0.104, 0.158, 0.119, 0.174, 100, 260, 18), -0.09, -0.055, web, CH, 0.003);
  for(const th of [-34, -11, 12, 35]){
    onEll(A(rbox(0.042, 0.115, 0.066, 0.008), cover, 0, 0, 0, CH), 0.120, 0.175, th, -0.07, 0.018);
    onEll(A(rbox(0.048, 0.04, 0.07, 0.006), coy, 0, 0, 0, CH), 0.120, 0.175, th, -0.02, 0.021);
    onEll(A(rbox(0.006, 0.03, 0.018, 0.002), blk, 0, 0, 0, CH), 0.120, 0.175, th, -0.04, 0.045);
    onEll(A(rbox(0.004, 0.004, 0.056, 0.0015), coyD, 0, 0, 0, CH), 0.120, 0.175, th, -0.1, 0.039);
  }
  onEll(A(rbox(0.045, 0.1, 0.06, 0.008), cover, 0, 0, 0, CH), 0.120, 0.175, -62, -0.065, 0.02);
  onEll(A(rbox(0.036, 0.05, 0.048, 0.005), gunD, 0, 0, 0, CH), 0.120, 0.175, -62, 0.005, 0.02);
  const rq0 = onEll(new THREE.Group(), 0.120, 0.175, -62, 0.03, 0.02); CH.add(rq0);
  add(C(0.006, 0.02, 8), blk, 0, 0.008, 0.012, rq0); rod(rq0, V(0,-0.005,-0.01), V(0.004,0.13,-0.01), 0.004, blk, 8, 0.003);
  onEll(A(rbox(0.036, 0.07, 0.056, 0.008), coy, 0, 0, 0, CH), 0.120, 0.175, 62, -0.075, 0.016);
  onEll(A(rbox(0.04, 0.024, 0.06, 0.005), cover, 0, 0, 0, CH), 0.120, 0.175, 62, -0.045, 0.018);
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
    A(ell(0.026, 0.024, 0.030, 16, 10), skin, 0.058, 0.052, 0.035*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  // cropped grey hair, full beard and moustache of an older man
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI/2, Math.PI, 0.25*Math.PI, 0.4*Math.PI).scale(0.101, 0.115, 0.0825), brow, 0.008, 0.088, 0, HD);
  A(ell(0.066, 0.052, 0.0685, 20, 12), beard, 0.026, 0.008, 0, HD); A(ell(0.036, 0.032, 0.04, 16, 10), beard, 0.074, -0.012, 0, HD); A(ell(0.026, 0.026, 0.028, 14, 8), beard, 0.078, -0.036, 0, HD);
  for(const s of [-1,1]){ A(ell(0.013, 0.034, 0.007, 10, 8), beard, 0.026, 0.055, 0.072*s, HD);
    A(ell(0.012, 0.009, 0.024, 12, 8), beard, 0.101, 0.028, 0.017*s, HD).rotation.x = 0.28*s; }
  // round glacier glasses with leather side shields
  for(const s of [-1,1]){
    const e = V(0.104, 0.082, 0.031*s), n = V(0.97, 0, 0.24*s).normalize(), g = new THREE.Group(); HD.add(g); g.position.copy(e); g.quaternion.setFromUnitVectors(V(0,1,0), n);
    A(C(0.0215, 0.004, 20), lens, 0, 0, 0, g); A(new THREE.TorusGeometry(0.0215, 0.003, 6, 22), alu, 0, 0, 0, g).rotation.x = Math.PI/2;
    strap(HD, V(0.099, 0.082, 0.05*s), V(0.066, 0.082, 0.071*s), 0.03, 0.004, gloveD, V(0.4, 0, s));
    strap(HD, V(0.072, 0.086, 0.070*s), V(-0.012, 0.09, 0.083*s), 0.006, 0.004, alu, V(0, 0, s));
  }
  A(rbox(0.005, 0.005, 0.02, 0.002), alu, 0.112, 0.087, 0, HD);
  A(ell(0.005, 0.004, 0.016, 10, 6), skinD, 0.106, 0.012, 0, HD);                  // mouth

  // felt hat pieces: crown (creased) and a brim whose width and lift vary round the head
  function crown(ax, az, h, taper, dent){
    const g = lathe([[1,0],[1.0,0.12*h],[0.985,0.45*h],[taper,0.8*h],[taper*0.9,0.93*h],[taper*0.68,0.99*h],[taper*0.35,h],[0,h]], 32).scale(ax, 1, az);
    const P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const y = P.getY(i), z = P.getZ(i), x = P.getX(i), k = Math.max(0, (y/h - 0.7)/0.3);
      P.setY(i, y - dent*k*Math.exp(-z*z/0.0009) - dent*0.5*k*Math.max(0, x/ax));
      if(k > 0 && x > 0) P.setZ(i, z*(1 - 0.28*k*x/ax)); }
    g.computeVertexNormals(); return g;
  }
  function brim(ax, az, wf, ef, mat, edge, parent, x, y){
    const nP = 56, nT = 5, pos = [], idx = [], rim = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, t = i/nT, w = wf(ph)*t, e = ef(ph)*D*Math.min(1, 0.35 + t);
      const p = V((ax + w*Math.cos(e))*Math.cos(ph), w*Math.sin(e), (az + w*Math.cos(e))*Math.sin(ph)); pos.push(p.x, p.y, p.z); if(i === nT && j < nP) rim.push(p); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g);
    const m2 = mat.clone(); m2.side = THREE.DoubleSide; m2.userData = mat.userData; m2.shadowSide = THREE.DoubleSide;
    add(g, m2, x, y, 0, parent); add(tube(rim, 0.0032, 90, 6, true), edge, x, y, 0, parent);
  }
  // alpine felt hat: tall creased crown, brim turned down in front and up behind, cord band, tuft and long feather on the left
  const HX = 0.004, HY = 0.128;
  const bk = ph => { const t = Math.min(1, Math.max(0, (0.55 - Math.cos(ph))/1.1)); return t*t*(3-2*t); };
  A(crown(0.110, 0.095, 0.128, 0.80, 0.014), felt, HX, HY, 0, HD);
  brim(0.107, 0.092, ph => 0.056 - 0.012*bk(ph), ph => -20 + 88*bk(ph), felt, feltD, HD, HX, HY + 0.004);
  A(lathe([[1.0,0],[1.05,0.002],[1.055,0.012],[1.0,0.016]], 32).scale(0.110, 1, 0.095), team, HX, HY + 0.034, 0, HD);
  for(const y of [0.029, 0.054]) A(lathe([[1.0,0],[1.05,0.003],[1.0,0.006]], 32).scale(0.110, 1, 0.095), feltD, HX, HY + y, 0, HD);
  { const f = new THREE.Group(); HD.add(f); f.position.set(0.012, HY + 0.044, -0.103); f.rotation.set(-0.16, 0, 0.30);
    A(ell(0.013, 0.021, 0.012, 14, 10), M(0xd8d3c4, sm()), 0, 0.004, 0, f); A(C(0.008, 0.012, 10), alu, 0, -0.02, 0.002, f);       // plain wool tuft in a metal cup
    const sh = [], L0 = [], n = 12; for(let i=0;i<=n;i++){ const a = i/n; sh.push(V(-0.085*a*a, 0.285*a, 0)); }
    A(tube(sh, 0.0024, 24, 5), beard, 0, 0, 0, f);
    const pos = [], idx = []; for(let i=0;i<=n;i++){ const a = i/n, w = 0.021*Math.pow(Math.sin(Math.PI*Math.min(1, 0.12 + 0.88*a)), 0.6)*(a > 0.96 ? 0.55 : 1), c = sh[i], d = V(1, 0.6*a + 0.1, 0).normalize();
      pos.push(c.x + d.x*w*0.8, c.y - d.y*w*0.2, 0.002, c.x, c.y, -0.003, c.x - d.x*w*1.1, c.y - d.y*w*0.6, 0.002); }
    for(let i=0;i<n;i++) for(let k=0;k<2;k++){ const a = i*3+k, b = a+1, c = a+3, d = a+4; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g);
    add(g, feather, 0, 0, 0, f); }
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
    A(new THREE.CylinderGeometry(0.0425, 0.037, 0.058, 16).scale(1, 1, 0.96), glove, 0, 0.004, 0, HA); // gauntlet
    A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, 0.012, 0.039*s, HA);               // velcro strap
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
    // harness leg loop
    A(lathe([[0.0885,-0.118],[0.094,-0.114],[0.094,-0.086],[0.0905,-0.082]], 22).scale(1, 1, 0.95), gloveD, 0, 0, 0, TH);
    A(lathe([[0.093,-0.107],[0.0965,-0.105],[0.0965,-0.096],[0.093,-0.094]], 22).scale(1, 1, 0.95), ropeA, 0, 0, 0, TH);
    onLimb(A(rbox(0.008, 0.026, 0.024, 0.003), alu, 0, 0, 0, TH), s, 60, -0.1, 0.095);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    // reinforced knee and knee-high gaiter: hem cord, front flap, straps, instep strap
    A(ell(0.022, 0.065, 0.046, 14, 10), cover, 0.046, -0.03, 0, SH);
    A(lathe([[0.050,-0.392],[0.064,-0.388],[0.066,-0.33],[0.064,-0.24],[0.067,-0.17],[0.068,-0.125],[0.064,-0.118],[0.05,-0.116]], 20).scale(1.05, 1, 0.98), gait, -0.004, 0, 0, SH);
    A(lathe([[0.066,-0.142],[0.071,-0.139],[0.071,-0.126],[0.066,-0.123]], 20).scale(1.05, 1, 0.98), ropeA, -0.004, 0, 0, SH);
    A(rbox(0.008, 0.235, 0.03, 0.003), coyD, 0.066, -0.255, 0, SH);
    for(const y of [-0.17, -0.225, -0.28, -0.335]) A(rbox(0.006, 0.01, 0.036, 0.002), alu, 0.07, y, 0, SH);
    A(lathe([[0.063,-0.318],[0.069,-0.316],[0.069,-0.302],[0.063,-0.3]], 20).scale(1.05, 1, 0.98), blk, -0.004, 0, 0, SH);
    onLimb(A(rbox(0.008, 0.022, 0.022, 0.003), alu, 0, 0, 0, SH), s, 0, -0.309, 0.068);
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
    plate(grow(fo, 1.045, 0.04), -0.078, -0.066, rub, FT, 0.003);                    // rubber rand of the mountain boot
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
  // ARX160 (parented to the right hand through the 'rifle' joint): bore on y = 0, grip centred on (0.028, -0.108)
  // =====================================================================
  const R = J.rifle, ry = Math.PI/2;
  extrude([[-0.01,0.036],[0.24,0.036],[0.262,0.026],[0.262,-0.018],[-0.01,-0.018],[-0.024,0.0]], 0.036, poly, 0, R, 0.005);         // upper receiver
  extrude([[-0.006,-0.014],[0.18,-0.014],[0.18,-0.072],[0.108,-0.072],[0.098,-0.054],[0.0,-0.052]], 0.032, poly, 0, R, 0.004);     // lower with magazine well
  extrude([[0.018,-0.048],[0.064,-0.048],[0.054,-0.08],[0.038,-0.166],[-0.008,-0.166],[0.002,-0.12],[0.01,-0.08]], 0.03, blk, 0, R, 0.005);
  for(let i=0;i<5;i++) A(rbox(0.004, 0.005, 0.031, 0.001), poly, 0.05 - i*0.0045, -0.085 - i*0.017, 0, R);
  A(rbox(0.056, 0.006, 0.012, 0.002), poly, 0.084, -0.088, 0, R); A(rbox(0.006, 0.026, 0.012, 0.002), poly, 0.111, -0.077, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  extrude([[0.114,-0.066],[0.172,-0.066],[0.178,-0.12],[0.192,-0.17],[0.21,-0.218],[0.15,-0.234],[0.136,-0.18],[0.122,-0.12]], 0.025, gun, 0, R, 0.004); // magazine
  A(rbox(0.068, 0.012, 0.031, 0.004), gunD, 0.18, -0.231, 0, R).rotation.z = 0.24;
  for(const s of [-1,1]){
    for(const k of [0, 1, 2]) A(rbox(0.046, 0.004, 0.027, 0.0015), gunD, 0.152 + k*0.011, -0.11 - k*0.034, 0, R).rotation.z = 0.12 + k*0.1;
    A(rbox(0.075, 0.02, 0.004, 0.0015), gunD, 0.115, 0.012, 0.0185*s, R);                     // ejection port on both sides
    A(rbox(0.1, 0.006, 0.004, 0.0015), gunD, 0.12, 0.028, 0.0185*s, R);                       // cocking slot
    add(C(0.0055, 0.022, 8), gunD, 0.165, 0.028, 0.026*s, R).rotation.x = ry;                  // cocking handle
    add(C(0.0085, 0.005, 10), gunD, 0.036, -0.03, 0.0175*s, R).rotation.x = ry; A(rbox(0.02, 0.006, 0.005, 0.0015), gunD, 0.044, -0.027, 0.0205*s, R);  // selector
    for(const x of [0.008, 0.17]) add(C(0.0035, 0.036, 8), metal, x, -0.036, 0, R).rotation.x = ry;
    A(rbox(0.012, 0.012, 0.006, 0.002), gunD, 0.108, -0.05, 0.018*s, R);                       // mag release
  }
  // folding stock: hinge, upper strut, butt, cheek ridge, rubber pad
  A(rbox(0.03, 0.052, 0.034, 0.004), gunD, -0.024, 0.004, 0, R); add(C(0.007, 0.056, 10), metal, -0.034, 0.004, 0.016, R);
  extrude([[-0.03,0.024],[-0.2,0.03],[-0.232,0.026],[-0.236,-0.1],[-0.215,-0.108],[-0.19,-0.07],[-0.14,-0.03],[-0.03,-0.018]], 0.036, poly, 0, R, 0.006);
  A(rbox(0.09, 0.012, 0.038, 0.005), gunD, -0.15, 0.034, 0, R); A(rbox(0.014, 0.136, 0.042, 0.005), rub, -0.24, -0.038, 0, R);
  for(const s of [-1,1]){ A(rbox(0.1, 0.008, 0.004, 0.0015), gunD, -0.11, 0.004, 0.0185*s, R); A(rbox(0.03, 0.012, 0.004, 0.0015), gunD, -0.2, -0.03, 0.0185*s, R); }
  // fore-end with rails on three sides, bipod-free vertical grip
  extrude([[0.255,0.032],[0.44,0.03],[0.452,0.018],[0.446,-0.022],[0.40,-0.032],[0.255,-0.034]], 0.042, poly, 0, R, 0.006);
  for(const s of [-1,1]){ A(rbox(0.13, 0.02, 0.006, 0.002), gunD, 0.35, 0.002, 0.023*s, R); for(let i=0;i<7;i++) A(rbox(0.007, 0.021, 0.004, 0.001), poly, 0.296 + i*0.018, 0.002, 0.0265*s, R);
    for(const x of [0.275, 0.43]) add(C(0.004, 0.005, 8), metal, x, 0.018, 0.0215*s, R).rotation.x = ry; }
  A(rbox(0.13, 0.012, 0.021, 0.002), gunD, 0.34, -0.037, 0, R);
  A(lathe([[0,-0.135],[0.014,-0.134],[0.017,-0.126],[0.015,-0.09],[0.0165,-0.048],[0,-0.047]], 14), blk, 0.325, 0, 0, R); A(rbox(0.04, 0.012, 0.026, 0.003), blk, 0.325, -0.045, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0155, 0.0018, 4, 14), gunD, 0.325, -0.07 - i*0.014, 0, R).rotation.x = ry;
  A(rbox(0.44, 0.01, 0.021, 0.002), gun, 0.222, 0.038, 0, R);
  for(let i=0;i<26;i++) A(rbox(0.0065, 0.004, 0.022, 0.001), gunD, 0.012 + i*0.0168, 0.044, 0, R);
  // barrel, gas block, muzzle brake, folding sights
  add(C(0.009, 0.16, 12), gun, 0.525, 0, 0, R).rotation.z = ry; A(rbox(0.03, 0.03, 0.022, 0.004), gunD, 0.472, 0.008, 0, R);
  add(C(0.0118, 0.055, 12), gunD, 0.617, 0, 0, R).rotation.z = ry; for(const x of [0.602, 0.616, 0.63]) add(C(0.0128, 0.004, 12), gun, x, 0, 0, R).rotation.z = ry;
  for(const x of [0.02, 0.43]){ A(rbox(0.026, 0.01, 0.02, 0.003), gunD, x, 0.05, 0, R); A(rbox(0.006, 0.034, 0.016, 0.002), gunD, x + 0.004, 0.066, 0, R); }
  // reflex sight with magnifier, laser module, torch
  A(rbox(0.07, 0.014, 0.028, 0.003), gunD, 0.15, 0.051, 0, R); A(rbox(0.066, 0.034, 0.032, 0.006), gun, 0.15, 0.07, 0, R);
  add(C(0.0215, 0.05, 16), gun, 0.155, 0.083, 0, R).rotation.z = ry; for(const x of [0.1295, 0.1805]) add(C(0.0185, 0.002, 14), glassM, x, 0.083, 0, R).rotation.z = ry;
  A(rbox(0.026, 0.02, 0.024, 0.003), gunD, 0.085, 0.054, 0, R); add(C(0.0175, 0.062, 16), gun, 0.085, 0.078, 0, R).rotation.z = ry;
  for(const x of [0.0535, 0.1165]) add(C(0.0145, 0.002, 14), glassM, x, 0.078, 0, R).rotation.z = ry;
  A(rbox(0.06, 0.026, 0.038, 0.004), fde, 0.355, 0.058, 0, R); for(const z of [-0.009, 0.01]) add(C(0.0055, 0.003, 10), glassM, 0.386, 0.06, z, R).rotation.z = ry;
  // loose sling: both ends fixed to the rifle, hanging in a shallow loop beneath it
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), metal, 0.40, -0.036, 0, R); A(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), metal, -0.222, -0.108, 0, R);

  // =====================================================================
  // ICE AXE (joint 'iceaxe': origin at the head, shaft down -Y, pick towards +X)
  // =====================================================================
  const X = J.iceaxe;
  A(lathe([[0.0115,-0.60],[0.0125,-0.59],[0.0115,-0.3],[0.0115,-0.012],[0,-0.01]], 14).scale(1.25, 1, 0.85), ropeB, 0, 0, 0, X);
  A(lathe([[0.0145,-0.58],[0.0155,-0.575],[0.0155,-0.43],[0.0145,-0.425]], 14).scale(1.2, 1, 0.9), rub, 0, 0, 0, X);
  for(let i=0;i<5;i++) A(new THREE.TorusGeometry(0.0155, 0.002, 4, 14), blk, 0, -0.45 - i*0.027, 0, X).rotation.x = ry;
  add(cyl(0.0125, 0.0105, 0.04, 12), steelA, 0, -0.615, 0, X); add(cyl(0.010, 0.0015, 0.068, 10), steelA, 0, -AXE + 0.034, 0, X);          // ferrule, spike
  extrude([[-0.03,0.008],[0.045,0.01],[0.11,-0.004],[0.168,-0.034],[0.172,-0.043],[0.15,-0.036],[0.10,-0.022],[0.03,-0.012],[-0.03,-0.012]], 0.009, steelA, 0, X, 0.002);
  for(let i=0;i<5;i++) A(rbox(0.005, 0.008, 0.009, 0.001), steelA, 0.095 + i*0.013, -0.021 - i*0.0048, 0, X).rotation.z = 0.5;                 // teeth
  const adz = frustum([[-0.115,-0.028],[-0.115,0.028],[-0.03,0.007],[-0.03,-0.007]], [[-0.113,-0.027],[-0.113,0.027],[-0.03,0.006],[-0.03,-0.006]], -0.012, -0.004, steelA, X); adz.rotation.z = 0.12;
  A(rbox(0.034, 0.05, 0.02, 0.004), steelA, 0, -0.024, 0, X); for(const y of [-0.02, -0.038]) add(C(0.003, 0.024, 6), alu, 0, y, 0, X).rotation.x = ry;
  A(tube([V(0.0,-0.06,0.01), V(0.02,-0.13,0.022), V(0.012,-0.24,0.02), V(-0.006,-0.33,0.016), V(0,-0.4,0.011)], 0.0045, 24, 5), ropeA, 0, 0, 0, X);   // leash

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
  // ALPINE PACK and ROPE (true chest coordinates, after the bulk step)
  // =====================================================================
  const PK = (w, h, d, r, mat, x, y, z) => A(rbox(w, h, d, r), mat, x, y, z, CH);
  PK(0.05, 0.44, 0.24, 0.015, coyD, -0.175, 0.03, 0);
  PK(0.17, 0.46, 0.27, 0.04, coy, -0.262, 0.03, 0);
  PK(0.2, 0.08, 0.29, 0.032, cover, -0.262, 0.285, 0);
  PK(0.05, 0.2, 0.2, 0.02, cover, -0.355, -0.07, 0); PK(0.056, 0.026, 0.206, 0.008, coyD, -0.355, 0.02, 0);
  for(const s of [-1,1]){
    PK(0.09, 0.15, 0.04, 0.016, cover, -0.27, -0.1, 0.148*s);
    for(const y of [0.0, 0.16]) PK(0.172, 0.016, 0.008, 0.002, web, -0.262, y, 0.136*s);
    PK(0.006, 0.3, 0.02, 0.002, web, -0.349, 0.13, 0.085*s); PK(0.012, 0.024, 0.028, 0.003, blk, -0.352, 0.2, 0.085*s);
    PK(0.202, 0.006, 0.02, 0.002, web, -0.262, 0.326, 0.085*s);
    // shoulder straps: over the shoulder and down to the chest rig
    const p = [V(-0.17, 0.2, 0.095*s), V(-0.12, 0.275, 0.115*s), V(-0.02, 0.297, 0.128*s), V(0.075, 0.268, 0.132*s), V(0.142, 0.19, 0.138*s), V(0.168, 0.08, 0.15*s), V(0.158, -0.02, 0.165*s)];
    strapPath(CH, p, 0.05, 0.014, coyD, V(0, 0.1, 0.1*s)); strapPath(CH, p.slice(2).map(v => V(v.x*1.05, v.y*1.02 + 0.003, v.z)), 0.022, 0.006, web, V(0, 0.1, 0.1*s));
    const b = PK(0.012, 0.028, 0.03, 0.003, blk, 0.170, 0.12, 0.146*s); b.rotation.z = -0.1;
  }
  PK(0.012, 0.016, 0.27, 0.003, web, 0.172, 0.10, 0); PK(0.016, 0.026, 0.034, 0.004, blk, 0.176, 0.10, 0);          // sternum strap
  // foam mat strapped upright on the pack's left, crampons on the back, snow shovel blade
  add(C(0.052, 0.42, 18), feltD, -0.275, 0.09, -0.186, CH); for(const y of [-0.05, 0.22]) add(C(0.055, 0.02, 18), web, -0.275, y, -0.186, CH);
  for(const y of [-0.122, 0.302]) add(new THREE.TorusGeometry(0.028, 0.005, 6, 16), coyD, -0.275, y, -0.186, CH).rotation.x = Math.PI/2;
  for(const s of [-1,1]){ A(rbox(0.006, 0.2, 0.012, 0.002), steelA, -0.357, 0.15, 0.03*s + 0.022, CH); A(rbox(0.006, 0.2, 0.012, 0.002), steelA, -0.357, 0.15, 0.03*s - 0.022, CH);
    for(let k=0;k<4;k++){ const y = 0.07 + k*0.052; A(rbox(0.006, 0.01, 0.05, 0.002), steelA, -0.358, y, 0.03*s, CH); for(const q of [-1,1]) add(cyl(0.0045, 0.0005, 0.034, 6), steelA, -0.374, y, 0.03*s + 0.022*q, CH).rotation.z = -Math.PI/2; } }
  // climbing rope: one coil worn across the body (left shoulder to right hip) ...
  const loop = [V(0.205, 0.12, -0.035), V(0.160, 0.215, -0.105), V(0.06, 0.300, -0.142), V(-0.06, 0.295, -0.142), V(-0.15, 0.22, -0.11), V(-0.185, 0.1, -0.02), V(-0.17, -0.05, 0.12), V(-0.06, -0.135, 0.232), V(0.075, -0.135, 0.236), V(0.19, -0.05, 0.13), V(0.222, 0.03, 0.045)];
  const off = [[0,0],[0.012,0.010],[0.0,0.021],[0.013,0.031],[0.002,0.042]];
  off.forEach(([o, w], i) => { const c = V(0.01, 0.09, 0.03);
    const pts = loop.map(v => { const d = v.clone().sub(c), n = d.clone().normalize(), side = V(0, 0.55, 0.83); side.sub(n.clone().multiplyScalar(side.dot(n))).normalize();
      return v.clone().addScaledVector(n, o).addScaledVector(side, w - 0.021); });
    A(tube(pts, 0.0072, 72, 7, true), i === 2 ? ropeB : ropeA, 0, 0, 0, CH); });
  for(const [q, ry2] of [[0, 0]]) { const w = loop[10]; for(let k=0;k<4;k++){ const m = add(new THREE.TorusGeometry(0.027, 0.0062, 6, 16), ropeB, w.x + 0.004 - k*0.002, w.y + 0.016 - k*0.011, w.z + 0.008 + k*0.009, CH); m.scale.set(1, 1, 1); m.rotation.set(0.9, 0.35, 0); } }
  // ... and a second coil lashed under the lid of the pack
  for(let k=0;k<4;k++) add(new THREE.TorusGeometry(0.075 + (k%2)*0.007, 0.0068, 6, 28), k === 1 ? ropeB : ropeA, -0.27 + (k%2)*0.004, 0.15, 0.140 + k*0.0125, CH).scale.set(0.9, 1.35, 1);
  PK(0.03, 0.02, 0.062, 0.004, web, -0.27, 0.246, 0.166); PK(0.03, 0.02, 0.062, 0.004, web, -0.27, 0.054, 0.166);

  // rifle sling as a flat hanging strap
  { const s0 = [V(0.40,-0.044,0), V(0.385,-0.09,0.012), V(0.34,-0.17,0.02), V(0.25,-0.245,0.026), V(0.1,-0.275,0.03), V(-0.05,-0.25,0.026), V(-0.16,-0.185,0.012), V(-0.222,-0.116,0)];
    const cr = new THREE.CatmullRomCurve3(s0).getPoints(16); for(let i=0;i<cr.length-1;i++) strap(R, cr[i], cr[i+1], 0.026, 0.004, od, V(cr[i].x-0.1, cr[i].y+0.05, 0), 0.006); }

  // =====================================================================
  // BOULDER under the left boot and the axe spike, small stones and moss
  // =====================================================================
  frustum([[0.10,-0.10],[0.16,-0.52],[0.34,-0.66],[0.62,-0.60],[0.80,-0.34],[0.74,-0.02],[0.52,0.06],[0.22,0.03]],
          [[0.14,-0.13],[0.21,-0.46],[0.36,-0.58],[0.58,-0.53],[0.72,-0.32],[0.67,-0.07],[0.50,0.01],[0.24,-0.02]], 0, 0.15, rockD);
  frustum([[0.13,-0.12],[0.20,-0.47],[0.36,-0.59],[0.59,-0.54],[0.73,-0.32],[0.68,-0.06],[0.50,0.02],[0.23,-0.01]],
          [[0.21,-0.16],[0.27,-0.42],[0.38,-0.51],[0.54,-0.46],[0.65,-0.29],[0.62,-0.11],[0.49,-0.05],[0.27,-0.06]], 0.14, ROCK, rockM);
  for(const [x, z, r, h, k] of [[0.80,-0.17,0.07,0.07,0], [0.16,-0.57,0.09,0.10,1], [0.68,-0.54,0.06,0.05,2], [0.55,0.065,0.055,0.045,3]]){
    const n = 6, b = [], t2 = []; for(let i=0;i<n;i++){ const a = i/n*Math.PI*2 + k, q = r*(0.85 + 0.25*((i*7+k*3)%5)/4); b.push([x + q*Math.cos(a), z + q*Math.sin(a)]); t2.push([x + q*0.6*Math.cos(a), z + q*0.6*Math.sin(a)]); }
    frustum(b, t2, 0, h, k%2 ? rockM : rockD); }
  for(const [x, y, z, a, b] of [[0.56,0.255,-0.40,0.06,0.045], [0.24,0.135,-0.30,0.035,0.07], [0.66,0.145,-0.12,0.05,0.05]]) A(ell(a, 0.014, b, 12, 6), moss, x, y, z);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
