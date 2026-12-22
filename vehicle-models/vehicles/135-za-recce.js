// South African Recce (special forces) trooper: halted on one knee under a heavy long-range pack, R4 at the low ready.
// Jointed THREE.Group skeleton on the shared infantry base body. Axes: +X front, +Y up, +Z his right.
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
  // body attitude: down on the right knee, trunk leaning into the straps, head up and looking out
  J.hips.position.set(0, 0.537, 0);
  J.hips.rotation.set(0, -10*D, -5*D);
  J.spine.rotation.set(0, -5*D, -7*D);
  J.chest.rotation.set(0, -8*D, -6*D);
  J.neck.rotation.set(0, 14*D, 6*D);
  J.head.rotation.set(0, 20*D, 9*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: left foot flat in front, right knee and tucked toes on the ground
  const HEEL = 50*D;
  ik2(J.l_thigh, J.l_shin, V(0.37, 0.0885, -0.150), V(0.7, 0.8, -0.25), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.427, 0.1855, 0.165), V(1, -0.8, 0.16), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -4*D, -HEEL, 'YZX')); J.r_toes.rotation.set(0, 0, HEEL);
  root.updateMatrixWorld(true);
  // fingers: right hand round the pistol grip, left hand open under the handguard
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index: [6, 4], middle: [76, 88], ring: [80, 88], pinky: [84, 86]} : {index: [38, 52], middle: [40, 54], ring: [42, 54], pinky: [46, 52]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
  }
  J.r_index.rotation.z = 38*D;
  J.r_thumb.rotation.set(78*D, 0, 26*D, 'ZXY'); J.r_thumb2.rotation.set(-62*D, 0, 0);
  J.l_thumb.rotation.set(-72*D, 0, 48*D, 'ZXY'); J.l_thumb2.rotation.set(-6*D, 0, 0);
  // hand pose expressed in the frame of the thing it holds (X of the hand = thumb side of the grip axis)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  // left palm cradles the handguard from below, fingers up the far side
  const LHinR = handInRifle(V(0.325, 0.004, 0), V(0.90, 0, -0.44), -72*D, -1, V(0.004, -0.056, 0.0475));
  // rifle: butt in the right shoulder pocket, muzzle dropped to the low ready
  const B = J.chest.localToWorld(V(0.168, 0.118, 0.118));
  const qR = qEuler(5*D, 13*D, -15*D, 'YZX');
  const org = B.clone().sub(V(-0.262, -0.05, 0).applyQuaternion(qR));
  const RH = new THREE.Matrix4().compose(org, qR, V(1,1,1)).multiply(RHinR); RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.25, -0.8, 1.2), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.05, -0.8, -1.1), LUA, LFA, 1);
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
  id:'za-recce', name:'South African Recce', nation:'South Africa',
  role:'Special forces long-range reconnaissance: R4 rifle, heavy pack',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // dry-bush camouflage: small upright leaf-shaped blotches of green, brown and straw over khaki
  function bush(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a = (r()-0.5)*1.3, lobes = 2+Math.floor(r()*3), L = [];
        for(let j=0;j<lobes;j++) L.push([(r()-0.5)*size*1.1, (r()-0.5)*size*1.5, size*(0.28+r()*0.25), size*(0.55+r()*0.45), a+(r()-0.5)*0.9]);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) for(const [x,y,rx,ry,q] of L){ g.beginPath();
          for(let i=0;i<9;i++){ const t = i/9*Math.PI*2, w = 0.82+0.18*Math.cos(3*t+q*5), px = Math.cos(t)*rx*w, py = Math.sin(t)*ry*w, X = cx+ox+x+px*Math.cos(q)-py*Math.sin(q), Y = cy+oy+y+px*Math.sin(q)+py*Math.cos(q); i ? g.lineTo(X,Y) : g.moveTo(X,Y); } g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = bush(3, '#a5915f', [['#6d7040', 34, 17], ['#5a4229', 24, 13], ['#c4b07a', 22, 8]], '#8a7d50');
  const cover = bush(11, '#9a8a58', [['#666a3c', 34, 16], ['#54402a', 24, 13], ['#bca972', 18, 8]], '#82774c');
  const hatM = paint(0x8a7048, sm()), hatD = paint(0x5f4a2e, sm());
  const nut = paint(0x7c5a38, sm()), nutD = paint(0x5e4229, sm()), web = paint(0x94754a, sm()), tanM = paint(0xb49a68, sm()), od = paint(0x5c6040, sm()), odD = paint(0x454a30, sm());
  const pk = paint(0x6f6a45, sm()), pkD = paint(0x57533a, sm());
  const skin = paint(0x5f3f2c, sm({roughness:0.7})), skinD = paint(0x432a1d, sm()), lip = paint(0x6b4038, sm()), nail = paint(0x96705a, sm()), hair = M(0x35322f, sm()), grey = paint(0x4a4642, sm());
  const eyeW = M(0xe6dfd0, sm({roughness:0.4})), iris = M(0x1d120b, sm({roughness:0.3})), tee = paint(0x5c5a3a, sm()), scarf = paint(0x6b7048, sm()), scarfD = paint(0x50553a, sm());
  const bootM = paint(0x7a5636, sm({roughness:0.7})), bootD = paint(0x5c3f27, sm()), bootC = paint(0x7a5636, sm({roughness:0.7})), sole = M(0x2b2520, sm()), lace = M(0x3f3022, sm());
  const blk = M(0x2a2b2c, sm({roughness:0.6})), gun = M(0x3b3d3e, sm({roughness:0.5})), gunD = M(0x232526, sm({roughness:0.6}));
  const poly = paint(0x434543, sm()), camT = paint(0xa58c58, sm()), camG = paint(0x5f6a3c, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x7a7d7f, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), team = mats.team;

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

  A(lathe([[0.055,0.24],[0.062,0.262],[0.061,0.284],[0.052,0.288]], 20).scale(0.95, 1, 1), tee, 0.004, 0, 0, CH);

  const JAW = 1.06, NOSE = 1.4;
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065*JAW, 20, 14), skin, 0.024, 0.036, 0, HD);                // jaw / lower face
  A(ell(0.024, 0.017, 0.03*JAW, 14, 8), skin, 0.071, -0.008, 0, HD);                  // chin
  for(const s of [-1,1]){
A(ell(0.052, 0.03, 0.03, 14, 10), skin, 0.032, 0.054, 0.0335*s, HD);             // flat cheek plane
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);             // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.008, 0.0075, 0.013, 12, 8), eyeW, 0.0945, 0.079, 0.031*s, HD);           // eye, iris, lids
    A(ell(0.003, 0.0058, 0.0058, 10, 8), iris, 0.1015, 0.0785, 0.0305*s, HD);
    A(ell(0.0095, 0.004, 0.0155, 12, 6), skinD, 0.0945, 0.0868, 0.031*s, HD);
    A(ell(0.0085, 0.003, 0.0145, 12, 6), skin, 0.0945, 0.0712, 0.031*s, HD);
    const eb = A(rbox(0.007, 0.0065, 0.032, 0.002), hair, 0.107, 0.101, 0.032*s, HD); eb.rotation.set(-0.14*s, 0.22*s, 0);
    A(ell(0.006, 0.0055, 0.0065, 8, 6), skin, 0.106, 0.043, 0.0105*NOSE*s, HD);      // nostril wings
  }
  A(ell(0.026, 0.015, 0.06, 14, 8), skin, 0.083, 0.098, 0, HD);                    // brow ridge
  A(ell(0.016, 0.026, 0.0095*NOSE, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = 0.3;  // nose bridge
  A(ell(0.0105, 0.0085, 0.0105*NOSE, 10, 8), skin, 0.111, 0.0455, 0, HD);                // nose tip
  A(ell(0.008, 0.0045, 0.02, 12, 6), lip, 0.0925, 0.0205, 0, HD);                    // lips
  A(ell(0.0085, 0.005, 0.018, 12, 6), lip, 0.0915, 0.0125, 0, HD);
  A(rbox(0.004, 0.0018, 0.032, 0.0008), skinD, 0.0995, 0.0165, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), hair, 0.008, 0.088, 0, HD); // cropped hair
  // patch that hugs an ellipsoid of the face (phi 180 = straight ahead)
  const facePatch = (c, r, k, p0, p1, t0, t1, mat) => A(new THREE.SphereGeometry(1, 14, 8, p0*D, (p1-p0)*D, t0*D, (t1-t0)*D).scale(r[0]*k, r[1]*k, r[2]*k), mat, c[0], c[1], c[2], HD);
  const cran = [[0.008,0.088,0],[0.098,0.112,0.079]], jaw = [[0.024,0.036,0],[0.072,0.074,0.065*JAW]];
  // short grizzled beard and moustache
  facePatch(jaw[0], jaw[1], 1.05, 132, 228, 120, 172, grey);
  for(const s of [-1,1]){ facePatch(jaw[0], jaw[1], 1.05, s > 0 ? 80 : 226, s > 0 ? 134 : 280, 103, 172, grey);
    facePatch(jaw[0], jaw[1], 1.045, s > 0 ? 80 : 260, s > 0 ? 100 : 280, 66, 106, grey);
    const m = A(ell(0.006, 0.0045, 0.014, 10, 6), hair, 0.0965, 0.0275, 0.0115*s, HD); m.rotation.x = 0.28*s; }
  A(ell(0.026, 0.02, 0.034, 14, 8), grey, 0.0715, -0.009, 0, HD);
  for(const y of [0.112, 0.119]) A(rbox(0.002, 0.0015, 0.05, 0.0006), skinD, 0.1035, y, 0, HD);     // forehead lines
  // ---------- bush hat: lower crown, narrow turned-down brim, plain drill cloth ----------
  const HAT = {x:0.004, rx:0.113, rz:0.095, y:0.124, brim:0.056, droop: ph => -0.026 + 0.012*Math.cos(2*ph) + 0.004*Math.sin(3*ph+1)};

  // ---------- soft hat: one closed lathe skin, crown + drooping brim ----------
  function hatPt(rho, y, ph){ const k = Math.min(rho, 1), b = Math.max(0, rho-1); const c = Math.cos(ph), s = Math.sin(ph);
    return V(HAT.x + c*(HAT.rx*k + b), y + (b > 0 ? HAT.droop(ph)*b/HAT.brim : 0), s*(HAT.rz*k + b)); }
  function hatLathe(pts, mat){ const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 48), P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), q = hatPt(r, P.getY(i), Math.atan2(z, x)); P.setXYZ(i, q.x, q.y, q.z); }
    g.computeVertexNormals(); return A(g, mat, 0, 0, 0, HD); }
  const HB = 1 + HAT.brim, hy = HAT.y;
  hatLathe([[0.8,hy+0.0],[1.0,hy-0.004],[1+HAT.brim*0.5,hy-0.004],[HB-0.003,hy-0.005],[HB,hy-0.002],[HB-0.003,hy+0.001],[1+HAT.brim*0.5,hy+0.003],[1.004,hy+0.004],[1.0,hy+0.012],[0.985,hy+0.045],[0.95,hy+0.068],[0.88,hy+0.081],[0.6,hy+0.089],[0.0004,hy+0.091]], hatM);
  const hatRing = (rho, y, r, mat, p0=0, p1=360, n=48) => { const pts = []; for(let i=0;i<=n;i++) pts.push(hatPt(rho, y, (p0+(p1-p0)*i/n)*D)); if(p1-p0 === 360) pts.pop(); return add(tube(pts, r, 72, 5, p1-p0 === 360), mat, 0, 0, 0, HD); };
  for(const k of [0.3, 0.55, 0.8]) hatRing(1 + HAT.brim*k, hy + 0.003, 0.0011, hatD);   // brim stitching
  hatRing(HB - 0.002, hy - 0.002, 0.0026, hatD);                                       // brim binding
  hatRing(0.9, hy + 0.0785, 0.0018, hatD);                                              // crown seam
  // team-colour hat band, with webbing loops over it
  hatLathe([[1.0,hy+0.006],[1.022,hy+0.007],[1.012,hy+0.034],[0.985,hy+0.035]], team);
  for(let i=0;i<10;i++){ const a = i*36 + 18, p = hatPt(1.03, hy+0.02, a*D), m = A(rbox(0.005, 0.034, 0.009, 0.0015), hatD, p.x, p.y, p.z, HD); m.rotation.set(0, -a*D, 0.12, 'YXZ'); }
  for(const s of [-1,1]) for(const a of [78, 102]){ const p = hatPt(0.985, hy+0.05, s*a*D), m = add(new THREE.TorusGeometry(0.0042, 0.0016, 5, 10), blk, p.x, p.y, p.z, HD); m.rotation.y = 0; } // eyelets
  // neck cloth sewn under the back of the brim
  { const g = new THREE.BufferGeometry(), pos = [], idx = [], nA = 16, nY = 6;
    for(let j=0;j<=nY;j++) for(let i=0;i<=nA;i++){ const a = (112 + 136*i/nA)*D, t = j/nY, f = 0.016*t + 0.005*t*Math.sin(i*1.9), p = hatPt(1.0, 0, a); pos.push(p.x + Math.cos(a)*f, HAT.y + 0.004 - 0.125*t, p.z + Math.sin(a)*f); }
    for(let j=0;j<nY;j++) for(let i=0;i<nA;i++){ const a = j*(nA+1)+i, b = a+1, c = a+nA+1, d = c+1; idx.push(a,b,c, b,d,c); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const clothM = M(0x86703f, {side:THREE.DoubleSide, flatShading:false}); cuv(g); add(g, clothM, 0, 0, 0, HD); }
  // sweat scarf wound round the neck, knotted on his left
  for(const [y, r, m, t] of [[0.012, 0.0145, scarf, 0.10], [0.033, 0.0135, scarfD, -0.12], [0.049, 0.011, scarf, 0.05]]) { const g = A(new THREE.TorusGeometry(0.066, r, 8, 26).rotateX(Math.PI/2), m, 0.004, y, 0, NK); g.rotation.set(0, 0, t - 0.1); }
  A(ell(0.017, 0.016, 0.017, 10, 8), scarfD, 0.06, 0.016, -0.042, NK);
  A(rbox(0.012, 0.07, 0.032, 0.005), scarf, 0.078, -0.022, -0.045, NK).rotation.set(0.15, 0.4, 0.35); A(rbox(0.01, 0.055, 0.028, 0.004), scarfD, 0.074, -0.016, -0.062, NK).rotation.set(0.45, 0.6, 0.3);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // shoulder top
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    onLimb(A(rbox(0.012, 0.1, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
    onLimb(A(rbox(0.016, 0.03, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.065, 0.057);       // pocket flap
    onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.07, 0.066);
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.04, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);
    // long sleeve, buttoned cuff, elbow patch
    A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), uni, 0, -0.236, 0, FAr);
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.236, 0.041);
    onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.236, 0.046).rotation.z = Math.PI/2;
    onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0425, 0.0425, 0.014, 16), nutD, 0, -0.205, 0, FAr); onLimb(A(rbox(0.012, 0.03, 0.032, 0.004), od, 0, 0, 0, FAr), s, 0, -0.205, 0.043); onLimb(A(rbox(0.003, 0.019, 0.022, 0.001), glassM, 0, 0, 0, FAr), s, 0, -0.205, 0.05); }
    // bare hand
    A(new THREE.CylinderGeometry(0.031, 0.031, 0.05, 14).scale(1, 1, 0.8), skin, 0, 0.004, 0, HA);
    A(rbox(0.078, 0.092, 0.028, 0.012), skin, 0, -0.05, 0, HA);
    A(ell(0.036, 0.04, 0.008, 12, 8), skin, 0, -0.052, 0.012*s, HA);                  // back of the hand
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);              // thenar
    A(ell(0.016, 0.032, 0.012, 10, 8), skin, -0.024, -0.05, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.94, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.93, r*0.8, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.95, r*0.9, r*0.6, 8, 6), skin, 0, 0.001, r*0.55*s, J[p+f]);              // knuckle
      A(rbox(r*1.1, r*1.2, 0.003, 0.001), nail, 0, -l2*0.92, r*0.74*s, J[p+f+'2']);      // nail
    }
    A(capsule(0.04, 0.012, 0.0112, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.0108, 0.009, 10), skin, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.012, 0.013, 0.003, 0.001), nail, 0, -0.03, 0.0085*s, J[p+'thumb2']);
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
    // reinforced knee patch with stitch lines
    A(ell(0.02, 0.07, 0.044, 14, 10), uni, 0.047, -0.03, 0, SH);
    for(const y of [-0.088, 0.02]) A(rbox(0.006, 0.005, 0.06, 0.002), uni, 0.057, y, 0, SH);
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.05,-0.31],[0.052,-0.245],[0.053,-0.232],[0.0004,-0.231]], 18).scale(1.16, 1, 1), bootC, 0, 0, 0, SH);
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
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, sole, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootM, -0.066, -0.055, 0, FT);                  // heel counter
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
    plate(grow(to, 1.025, 0.0), -0.016, -0.009, sole, TO, 0.002);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootM, 0.078, 0.002, 0, TO);                   // toe cap
    for(let i=0;i<2;i++) A(rbox(0.016, 0.006, 0.104, 0.002), sole, 0.02 + i*0.05, -0.024, 0, TO);
  }

  // =====================================================================
  // DENEL R4 5.56 (on the right hand's 'rifle' joint: x along the bore, grip at x = 0.028, 1.0 m long)
  // =====================================================================
  const R = J.rifle;
  const rx = (r, len, x, y, m, z=0, r2) => { const c = add(cyl(r2 === undefined ? r : r2, r, len, 12), m, x, y, z, R); c.rotation.z = -Math.PI/2; return c; };
  extrude([[-0.022,-0.05],[-0.022,0.004],[0.0,0.012],[0.236,0.012],[0.236,-0.044],[0.17,-0.05]], 0.032, gun, 0, R, 0.003);         // milled receiver
  extrude([[-0.012,0.01],[-0.006,0.034],[0.012,0.04],[0.2,0.04],[0.212,0.032],[0.214,0.01]], 0.03, poly, 0, R, 0.006);              // ribbed dust cover
  for(let i=0;i<5;i++) A(rbox(0.007, 0.004, 0.027, 0.0015), gun, 0.06+i*0.03, 0.041, 0, R);
  A(rbox(0.1, 0.012, 0.004, 0.001), gunD, 0.13, 0.012, 0.0165, R);                                                                  // bolt slot
  rod(R, V(0.17, 0.012, 0.012), V(0.17, 0.014, 0.036), 0.005, metal, 8); rod(R, V(0.17, 0.012, 0.036), V(0.17, 0.042, 0.04), 0.0055, metal, 8);   // upturned cocking handle
  A(rbox(0.1, 0.018, 0.004, 0.0015), gunD, 0.072, -0.008, 0.018, R); A(rbox(0.012, 0.022, 0.006, 0.002), gunD, 0.028, -0.018, 0.02, R);           // selector / dust lever
  A(rbox(0.026, 0.006, 0.006, 0.002), metal, 0.03, -0.034, -0.0185, R);                                                             // thumb selector
  for(const x of [0.01, 0.075, 0.12, 0.215]) for(const s of [-1,1]) add(C(0.0038, 0.003, 8), metal, x, -0.036, 0.0168*s, R).rotation.x = Math.PI/2;
  A(rbox(0.026, 0.018, 0.024, 0.003), gun, 0.008, 0.046, 0, R); A(rbox(0.006, 0.02, 0.018, 0.002), gunD, 0.0, 0.058, 0, R);              // rear aperture sight
  // pistol grip, guard, trigger, catch
  extrude([[0.02,-0.046],[0.062,-0.046],[0.056,-0.08],[0.042,-0.165],[-0.006,-0.168],[0.004,-0.12],[0.01,-0.08]], 0.03, poly, 0, R, 0.006);
  A(rbox(0.072, 0.004, 0.014, 0.0015), gun, 0.09, -0.088, 0, R); A(rbox(0.004, 0.04, 0.014, 0.0015), gun, 0.126, -0.069, 0, R);
  A(rbox(0.005, 0.03, 0.007, 0.002), gunD, 0.08, -0.064, 0, R).rotation.z = 0.25; A(rbox(0.012, 0.03, 0.012, 0.002), gunD, 0.121, -0.064, 0, R);
  // curved 35-round magazine
  extrude([[0.134,-0.044],[0.196,-0.044],[0.2,-0.09],[0.212,-0.14],[0.232,-0.19],[0.258,-0.236],[0.206,-0.262],[0.176,-0.21],[0.152,-0.15],[0.138,-0.09]], 0.024, gun, 0, R, 0.003);
  A(rbox(0.064, 0.009, 0.029, 0.003), gunD, 0.232, -0.25, 0, R).rotation.z = 0.46;
  for(const s of [-1,1]) for(const [a, b] of [[V(0.166,-0.06,0.0135*s), V(0.178,-0.13,0.0135*s)], [V(0.178,-0.13,0.0135*s), V(0.218,-0.225,0.0135*s)]]) rod(R, a, b, 0.0028, metal, 6);
  strap(R, V(0.147,-0.1,0), V(0.206,-0.092,0), 0.031, 0.03, camT, V(0,1,0));                                                          // tape wrap
  // handguard, gas tube, barrel, front sight, flash hider
  extrude([[0.236,0.016],[0.45,0.013],[0.45,-0.022],[0.43,-0.03],[0.25,-0.034],[0.236,-0.03]], 0.044, poly, 0, R, 0.01);
  for(const s of [-1,1]) for(let i=0;i<7;i++) A(rbox(0.006, 0.026, 0.003, 0.001), gunD, 0.256+i*0.028, -0.008, 0.0222*s, R);
  rx(0.0105, 0.31, 0.385, 0.028, gun); rx(0.0125, 0.02, 0.246, 0.028, gunD); rx(0.0088, 0.31, 0.575, 0, gun); rx(0.013, 0.014, 0.457, 0, gunD);
  A(rbox(0.036, 0.046, 0.022, 0.003), gun, 0.545, 0.014, 0, R); A(rbox(0.014, 0.034, 0.008, 0.002), gunD, 0.545, 0.05, 0, R);
  for(const s of [-1,1]) A(rbox(0.018, 0.03, 0.003, 0.001), gun, 0.545, 0.054, 0.0095*s, R);
  rx(0.012, 0.075, 0.70, 0, gunD); rx(0.0135, 0.006, 0.664, 0, gun); rx(0.0135, 0.006, 0.735, 0, gun);
  for(let i=0;i<4;i++){ const a = i*Math.PI/2+0.78; A(rbox(0.045, 0.004, 0.004, 0.001), metal, 0.7, Math.cos(a)*0.0112, Math.sin(a)*0.0112, R).rotation.x = a; }
  // bipod folded back under the barrel
  A(rbox(0.026, 0.03, 0.03, 0.003), gunD, 0.50, -0.012, 0, R);
  for(const s of [-1,1]){ rod(R, V(0.5,-0.022,0.011*s), V(0.405,-0.043,0.013*s), 0.0045, metal, 8); rod(R, V(0.405,-0.043,0.013*s), V(0.392,-0.046,0.013*s), 0.007, gunD, 8); }
  // long polymer folding stock
  A(rbox(0.03, 0.052, 0.034, 0.004), gun, -0.034, -0.018, 0, R); add(C(0.0075, 0.06, 10), metal, -0.042, -0.018, -0.018, R);
  extrude([[-0.045,0.004],[-0.045,-0.034],[-0.14,-0.05],[-0.25,-0.112],[-0.25,0.012],[-0.12,0.006]], 0.03, poly, 0, R, 0.007);
  for(const s of [-1,1]) A(rbox(0.12, 0.012, 0.003, 0.001), gunD, -0.17, -0.024, 0.0152*s, R).rotation.z = 0.12;
  A(rbox(0.013, 0.132, 0.036, 0.005), rub, -0.255, -0.05, 0, R);
  // hand-painted bush colours and rag strips on the furniture
  A(rbox(0.05, 0.075, 0.0325, 0.004), camT, -0.115, -0.018, 0, R).rotation.z = 0.05; A(rbox(0.035, 0.1, 0.0325, 0.004), camG, -0.2, -0.036, 0, R).rotation.z = 0.05;
  for(const [x, m] of [[0.405, camT], [0.437, camG]]) A(rbox(0.026, 0.049, 0.0465, 0.008), m, x, -0.008, 0, R);
  rx(0.0098, 0.03, 0.6, 0, camT); rx(0.0098, 0.03, 0.64, 0, camG); A(rbox(0.045, 0.008, 0.031, 0.003), camG, 0.11, 0.0385, 0, R);
  // optic on a side rail
  A(rbox(0.06, 0.04, 0.006, 0.002), gunD, 0.11, 0.028, -0.0185, R); A(rbox(0.07, 0.012, 0.03, 0.003), gunD, 0.11, 0.05, -0.006, R);
  rx(0.019, 0.075, 0.11, 0.072, gun); rx(0.0215, 0.012, 0.143, 0.072, gunD); for(const x of [0.0715, 0.1495]) rx(0.0165, 0.002, x, 0.072, glassM);
  add(C(0.0075, 0.012, 8), gunD, 0.11, 0.094, 0, R); add(C(0.0075, 0.012, 8), gunD, 0.11, 0.072, 0.022, R).rotation.x = Math.PI/2;
  add(new THREE.TorusGeometry(0.01, 0.0024, 6, 12), metal, 0.468, -0.008, -0.017, R); add(new THREE.TorusGeometry(0.01, 0.0024, 6, 12), metal, -0.225, -0.108, 0, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.28,1.22], spine:[1.3,1.22], chest:[1.34,1.24], neck:[1.26,1.24], clavicle:[1.3,1.6],
    upperarm:[1.32,1.32], forearm:[1.26,1.26], thigh:[1.28,1.28], shin:[1.2,1.2], foot:[1.08,1.12], toes:[1.08,1.12]};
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
  // GEAR: laid onto the finished (bulked) body by ray casting, so nothing sinks in or hangs off
  // =====================================================================
  const torso = []; root.traverse(o => { if(o.isMesh && (o.parent === CH || o.parent === SP || o.parent === H)) torso.push(o); });
  const rc = new THREE.Raycaster();
  function hit(B, o, d){ const w = B.localToWorld(o.clone()), dw = d.clone().normalize().transformDirection(B.matrixWorld); rc.set(w, dw);
    const h = rc.intersectObjects(torso, false)[0]; return h ? B.worldToLocal(h.point.clone()) : null; }
  const radial = th => V(Math.cos(th*D), 0, Math.sin(th*D));                 // 0 front, 90 right, 180 back
  const ringPt = (B, y, th) => hit(B, radial(th).multiplyScalar(0.7).setY(y), radial(th).negate()) || radial(th).multiplyScalar(0.15).setY(y);
  const arcPt = (z, ph, cy=0.12) => { const d = V(Math.cos(ph*D), Math.sin(ph*D), 0); return hit(CH, V(0, cy, z).addScaledVector(d, 0.7), d.clone().negate()) || V(0, cy, z).addScaledVector(d, 0.15); };
  // smooth flat strap through surface points; nrm(p) = outward direction
  function ribbon(parent, pts, w, t, mat, nrm, lift=0.002, closed=false, n=40){
    const cv = new THREE.CatmullRomCurve3(pts, closed), rings = [], pos = [];
    for(let i=0;i<=n;i++){ const p = cv.getPoint(i/n), T = cv.getTangent(i/n), N = nrm(p).clone(); N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
      const S = new THREE.Vector3().crossVectors(T, N), q = (a, b) => p.clone().addScaledVector(S, a*w/2).addScaledVector(N, b);
      rings.push([q(-1, lift+t), q(1, lift+t), q(1, lift-0.004), q(-1, lift-0.004)]); }
    const tri = (a, b, c) => pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z);
    for(let i=0;i<n;i++) for(let k=0;k<4;k++){ const a = rings[i][k], b = rings[i][(k+1)%4], c = rings[i+1][k], d = rings[i+1][(k+1)%4]; tri(a, b, c); tri(b, d, c); }
    if(!closed) for(const [r, f] of [[rings[0], 1], [rings[n], 0]]){ if(f){ tri(r[0], r[2], r[1]); tri(r[0], r[3], r[2]); } else { tri(r[0], r[1], r[2]); tri(r[0], r[2], r[3]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    // make sure the outer face points outward
    const a = rings[0], fn = a[1].clone().sub(a[0]).cross(rings[1][0].clone().sub(a[0]));
    if(fn.dot(a[0].clone().sub(a[3])) < 0){ for(let i=0;i<pos.length;i+=9) for(let c=0;c<3;c++){ const x = pos[i+3+c]; pos[i+3+c] = pos[i+6+c]; pos[i+6+c] = x; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
    cuv(g); return add(g, mat, 0, 0, 0, parent); }
  const outH = p => V(p.x, 0, p.z), outS = p => V(p.x, p.y-0.12, 0);
  // harness strap over a shoulder: lies flat on the slope of the trapezius
  function overShoulder(z, phs, w, t, mat, lift, n=40){ const P = phs.map(ph => arcPt(z, ph)), N = phs.map((ph, i) => {
      const S = arcPt(z+0.022, ph).sub(arcPt(z-0.022, ph)), T = P[Math.min(i+1, P.length-1)].clone().sub(P[Math.max(i-1, 0)]), c = S.cross(T).normalize();
      return c.dot(V(P[i].x, P[i].y-0.12, 0)) < 0 ? c.negate() : c; });
    ribbon(CH, P, w, t, mat, p => { const o = V(0,0,0); P.forEach((q, i) => { const d = q.distanceTo(p); o.addScaledVector(N[i], 1/(d*d+1e-5)); }); return o.normalize(); }, lift, false, n);
    return P; }
  const belt = (B, y, w, t, mat, lift=0.002) => { const pts = []; for(let a=0;a<360;a+=20) pts.push(ringPt(B, y, a)); return ribbon(B, pts, w, t, mat, outH, lift, true, 60); };
  const seat = (B, y, th, out=0, parent) => { const p = ringPt(B, y, th).addScaledVector(radial(th), out), g = new THREE.Group(); g.position.copy(p); g.rotation.y = -th*D; B.add(g); return g; };  // +X outward
  function pouch(g, w, h, d, mat, flap, o={}){                              // box pouch standing on its mount: back face at x=0
    const x = d/2 - 0.012; A(rbox(d, h, w, 0.009), mat, x, 0, 0, g);
    A(rbox(d+0.008, h*0.3, w+0.007, 0.006), flap, x+0.002, h*0.37, 0, g);
    A(rbox(0.005, h*0.4, 0.016, 0.0015), web, x+d/2+0.003, h*0.16, 0, g);
    add(C(0.0055, 0.004, 8), o.snap || blk, x+d/2+0.0065, h*0.05, 0, g).rotation.z = Math.PI/2;
    A(rbox(0.004, 0.004, w*0.86, 0.0012), flap, x+d/2, -h*0.34, 0, g);
    for(const k of [-1,1]) A(rbox(0.004, h*0.55, 0.004, 0.0012), flap, x+d/2, -h*0.1, k*w*0.4, g); }
  const BY = 0.075;
  belt(H, BY, 0.05, 0.005, nut, 0.003);
  { const g = seat(H, BY, 0, 0.006); A(rbox(0.009, 0.05, 0.062, 0.004), blk, 0.003, 0, 0, g); }
  // chest rig: broad cloth panel, four rifle-magazine pouches, two upper pouches, H straps
  const RY = 0.0;
  ribbon(CH, [-86,-68,-50,-34,-17,0,17,34,50,68,86].map(a => ringPt(CH, RY, a)), 0.15, 0.007, nut, outH, 0.004, false, 40);
  for(const y of [-0.06, 0.06]) ribbon(CH, [-84,-60,-40,-20,0,20,40,60,84].map(a => ringPt(CH, y, a)), 0.02, 0.004, web, outH, 0.01, false, 36);
  ribbon(CH, [84,100,120,140,160,180,200,220,240,260,276].map(a => ringPt(CH, RY+0.02, a)), 0.034, 0.005, nutD, outH, 0.003, false, 36);
  for(const th of [-50, -17, 17, 50]) pouch(seat(CH, RY-0.02, th, 0.012), 0.082, 0.175, 0.052, nut, nutD);
  for(const s of [-1,1]){ const P = overShoulder(0.105*s, [-8, 8, 24, 42, 60, 78, 96, 114, 132, 150, 168, 184], 0.044, 0.006, nutD, 0.003);
    const b = A(rbox(0.014, 0.034, 0.05, 0.004), blk, 0, 0, 0, CH); b.position.copy(P[1]).add(V(0.008, 0, 0)); }
  // rucksack harness: wide padded straps outside the rig straps, sternum strap
  const PS = {};
  for(const s of [-1,1]){ PS[s] = overShoulder(0.158*s, [2, 14, 28, 44, 60, 76, 92, 108, 124, 140, 156], 0.062, 0.02, pkD, 0.004);
    overShoulder(0.158*s, [6, 14, 28, 44, 60, 76, 92, 108], 0.024, 0.005, web, 0.022, 30);
    const a = PS[s][0].clone(), low = ringPt(CH, 0.0, 128*s), side = ringPt(CH, 0.055, 82*s);                                     // webbing tail back under the arm
    ribbon(CH, [a.clone().add(V(0.006,0,0)), ringPt(CH, 0.085, 60*s), side, low], 0.026, 0.004, web, outH, 0.012, false, 24);
    const b = A(rbox(0.014, 0.034, 0.04, 0.004), blk, 0, 0, 0, CH); b.position.copy(a).add(V(0.018, -0.002, 0)); }
  ribbon(CH, [-0.158,-0.08,0,0.08,0.158].map(z => { const p = hit(CH, V(0.7, 0.165, z), V(-1,0,0)) || V(0.13,0.165,z); return p; }), 0.022, 0.004, web, () => V(1,0,0), 0.02, false, 16);
  { const p = hit(CH, V(0.7, 0.165, 0), V(-1,0,0)); A(rbox(0.012, 0.03, 0.04, 0.004), blk, p.x+0.024, 0.165, 0, CH); }
  // smoke grenade, compass and handset on the straps
  { const p = PS[-1][2], g = new THREE.Group(); g.position.copy(p).add(V(0.04, -0.035, 0)); g.rotation.z = 0.2; CH.add(g);
    A(rbox(0.05, 0.09, 0.034, 0.008), blk, 0, 0, 0, g); for(let i=0;i<4;i++) A(rbox(0.003, 0.004, 0.022, 0.001), metal, 0.0255, 0.028-i*0.009, 0, g); A(rbox(0.02, 0.02, 0.03, 0.004), blk, 0.02, -0.035, 0, g);
    A(tube([V(0,-0.045,0), V(0.012,-0.1,-0.02), V(-0.02,-0.12,-0.06), V(-0.1,-0.085,-0.085), V(-0.2,-0.06,-0.045)], 0.0042, 30, 6), blk, 0, 0, 0, g); }
  { const g = seat(H, BY-0.05, 78, 0.012); A(rbox(0.05, 0.12, 0.09, 0.012), nut, 0.018, 0, 0, g); A(rbox(0.055, 0.03, 0.096, 0.006), nutD, 0.018, 0.048, 0, g); A(rbox(0.005, 0.05, 0.05, 0.002), web, 0.045, -0.01, 0, g); }
  for(const th of [-68]) { const g = seat(H, BY-0.02, th, 0.012); A(rbox(0.03, 0.05, 0.06, 0.005), nutD, 0.01, 0.02, 0, g); add(C(0.024, 0.105, 14), camG, 0.028, -0.02, 0, g); add(C(0.0245, 0.016, 14), team, 0.028, -0.045, 0, g); add(C(0.01, 0.02, 8), metal, 0.028, 0.042, 0, g); A(rbox(0.006, 0.06, 0.012, 0.002), metal, 0.05, 0.015, 0, g); }

  // =====================================================================
  // HEAVY RUCKSACK (frame coordinates: -X away from the back, Y up)
  // =====================================================================
  { const P = new THREE.Group(); P.position.set(-0.158, 0.03, 0); P.rotation.z = -0.03; CH.add(P);
    for(const s of [-1,1]){ rod(P, V(-0.02,-0.27,0.12*s), V(-0.02,0.245,0.108*s), 0.008, metal, 8); A(rbox(0.05, 0.46, 0.075, 0.014), pkD, 0.0, 0.0, 0.085*s, P); }
    for(const y of [-0.24, 0.24]) rod(P, V(-0.02,y,-0.13), V(-0.02,y,0.13), 0.008, metal, 8);
    A(rbox(0.2, 0.54, 0.35, 0.035), pk, -0.125, 0.0, 0, P);                                      // main sack
    A(rbox(0.225, 0.085, 0.37, 0.03), pkD, -0.13, 0.275, 0, P);                                   // lid
    A(rbox(0.13, 0.03, 0.27, 0.01), pk, -0.13, 0.322, 0, P); A(rbox(0.004, 0.006, 0.24, 0.0015), blk, -0.2445, 0.28, 0, P);
    A(rbox(0.085, 0.23, 0.25, 0.022), pk, -0.255, -0.12, 0, P); A(rbox(0.095, 0.05, 0.262, 0.012), pkD, -0.255, -0.015, 0, P);   // big rear pocket
    A(rbox(0.055, 0.12, 0.24, 0.016), pk, -0.24, 0.12, 0, P); A(rbox(0.062, 0.035, 0.25, 0.008), pkD, -0.24, 0.175, 0, P);     // upper rear pocket
    A(rbox(0.008, 0.05, 0.17, 0.003), team, -0.268, 0.11, 0, P);                                  // team recognition panel
    for(const s of [-1,1]){
      for(const [y, h] of [[-0.12, 0.23], [0.13, 0.19]]){ A(rbox(0.13, h, 0.07, 0.018), pk, -0.125, y, 0.2*s, P); A(rbox(0.138, 0.04, 0.078, 0.008), pkD, -0.125, y+h*0.42, 0.2*s, P);
        A(rbox(0.02, h*0.55, 0.004, 0.0015), web, -0.125, y+0.02, 0.2375*s, P); A(rbox(0.026, 0.018, 0.007, 0.002), blk, -0.125, y+0.01, 0.2385*s, P); }
      // lid and pocket straps with buckles
      A(rbox(0.005, 0.26, 0.022, 0.0015), web, -0.2985, -0.105, 0.075*s, P); A(rbox(0.01, 0.022, 0.03, 0.003), blk, -0.301, -0.055, 0.075*s, P);
      A(rbox(0.005, 0.12, 0.022, 0.0015), web, -0.2725, 0.135, 0.105*s, P); A(rbox(0.01, 0.022, 0.03, 0.003), blk, -0.275, 0.165, 0.105*s, P); A(rbox(0.005, 0.085, 0.022, 0.0015), web, -0.2445, 0.27, 0.105*s, P);
      strap(P, V(-0.245,0.232,0.105*s), V(-0.273,0.192,0.105*s), 0.022, 0.006, web, V(-1,1,0), 0.006);
      strap(P, V(-0.02,0.235,0.12*s), V(0.035,0.215,0.135*s), 0.03, 0.006, web, V(0,1,0), 0.03);          // load lifter to the shoulder strap
      strap(P, V(-0.02,-0.2,0.13*s), V(0.03,-0.09,0.19*s), 0.026, 0.005, web, V(-0.4,0,s), 0.04);          // lower strap
    }
    for(let i=0;i<5;i++) A(rbox(0.004, 0.018, 0.2, 0.0015), web, -0.2985, -0.2+i*0.028, 0, P);        // attachment ladder
    // sleeping mat across the bottom, tarp under the lid straps
    const mat = add(C(0.068, 0.44, 18), tanM, -0.15, -0.325, 0, P); mat.rotation.x = Math.PI/2;
    for(const s of [-1,1]){ for(const r of [0.05, 0.03]) add(new THREE.TorusGeometry(r, 0.0028, 5, 18), nutD, -0.15, -0.325, 0.22*s, P);
      add(new THREE.CylinderGeometry(0.0705, 0.0705, 0.024, 18), web, -0.15, -0.325, 0.12*s, P).rotation.x = Math.PI/2; A(rbox(0.024, 0.02, 0.03, 0.003), blk, -0.217, -0.31, 0.12*s, P); }
    // folding spade on his left, water bottle on his right, coiled line on the lid
    A(rbox(0.012, 0.16, 0.12, 0.004), odD, -0.21, -0.1, -0.245, P).rotation.y = Math.PI/2; rod(P, V(-0.21,-0.03,-0.247), V(-0.21,0.26,-0.247), 0.011, tanM, 8); rod(P, V(-0.21,0.26,-0.277), V(-0.21,0.26,-0.217), 0.009, blk, 8);
    for(const y of [0.02, 0.17]) A(rbox(0.05, 0.02, 0.05, 0.004), web, -0.195, y, -0.235, P);
    add(C(0.04, 0.17, 16), od, -0.125, 0.12, 0.262, P); add(C(0.022, 0.025, 12), blk, -0.125, 0.215, 0.262, P); for(const y of [0.07, 0.16]) add(C(0.042, 0.014, 16), web, -0.125, y, 0.262, P);
    for(const [r, y] of [[0.062, 0.343], [0.056, 0.353], [0.064, 0.362]]) add(new THREE.TorusGeometry(r, 0.0065, 6, 24), y > 0.35 && r < 0.06 ? tanM : od, -0.13, y, 0.045, P).rotation.x = Math.PI/2;
    // radio whip antenna, tied down in an arc to the lid
    add(C(0.011, 0.04, 10), blk, -0.09, 0.32, -0.145, P); add(C(0.007, 0.06, 8), metal, -0.09, 0.36, -0.145, P);
    A(tube([V(-0.09,0.38,-0.145), V(-0.1,0.55,-0.15), V(-0.14,0.7,-0.155), V(-0.22,0.82,-0.16)], 0.0026, 24, 5), blk, 0, 0, 0, P); add(new THREE.SphereGeometry(0.006, 8, 6), blk, -0.22, 0.82, -0.16, P);
  }
  // short rifle sling, hanging slack on his left of the weapon
  ribbon(R, [V(0.468,-0.018,-0.018), V(0.43,-0.12,-0.045), V(0.28,-0.205,-0.05), V(0.08,-0.225,-0.05), V(-0.12,-0.18,-0.035), V(-0.225,-0.118,0)], 0.026, 0.0035, nut, () => V(0,0,1), 0, false, 36);

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
