// AGS-30 grenade launcher gunner — the shared jointed figure sitting on the ground behind the tripod, legs spread either
// side of it, both fists on the spade grips, a spare drum on his back. Axes: +X front, +Y up, +Z his right.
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
const GUNX = 0.575, GUNY = 0.575, ELEV = 7;                    // launcher origin (rear of the receiver, on the bore) and elevation in degrees
const GRIP = [-0.105, -0.045, 0.092];                        // spade-grip centres in launcher coordinates (z = +/-)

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
  // elbow placed at a chosen height (resting on the ground, or tucked at the side), on the outer side of the body
  function ikElbow(up, lo, W, side, elbowY){
    root.updateMatrixWorld(true);
    const S = new THREE.Vector3(); up.getWorldPosition(S);
    const Dn = W.clone().sub(S), d = Math.min(Dn.length(), (LUA+LFA)*0.9995); Dn.normalize();
    const a = (LUA*LUA - LFA*LFA + d*d)/(2*d), h = Math.sqrt(Math.max(0, LUA*LUA - a*a));
    const p1 = V(0,1,0); p1.sub(Dn.clone().multiplyScalar(p1.dot(Dn))).normalize(); const p2 = new THREE.Vector3().crossVectors(Dn, p1);
    let best = null, bs = 1e9;
    for(let i=0;i<720;i++){ const t = i/360*Math.PI, pole = p1.clone().multiplyScalar(Math.cos(t)).addScaledVector(p2, Math.sin(t));
      const E = S.clone().addScaledVector(Dn, a).addScaledVector(pole, h), sc = Math.abs(E.y - elbowY)*10 - side*E.z;
      if(sc < bs){ bs = sc; best = pole; } }
    ik2(up, lo, W, best, LUA, LFA, 1);
  }
  // body attitude: sitting, back rounded, leaning in to the grips, looking over the sight at the target
  J.hips.position.set(0, 0.155, 0);
  J.hips.rotation.set(0, 0, 10*D);
  J.spine.rotation.set(0, 0, -20*D);
  J.chest.rotation.set(0, 0, -18*D);
  J.neck.rotation.set(-3*D, 0, 8*D);
  J.head.rotation.set(-5*D, 4*D, 12*D);
  J.l_clavicle.rotation.set(0, -10*D, 0);
  J.r_clavicle.rotation.set(0, 10*D, 0);
  // legs: right knee up with the boot flat, left leg reaching further out on its heel
  ik2(J.r_thigh, J.r_shin, V(0.64, 0.106, 0.47), V(0, 1, 0.8), LTH, LSH, -1);
  ik2(J.l_thigh, J.l_shin, V(0.70, 0.129, -0.43), V(0, 1, -0.8), LTH, LSH, -1);
  setWQ(J.r_foot, qEuler(0, -32*D, 0)); setWQ(J.l_foot, qEuler(0, 30*D, 52*D, 'YZX'));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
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
  // the launcher stands on its tripod; the hands come to it, so its joint hangs from the root and not from a hand
  const rifle = joint('rifle', null, GUNX, GUNY, 0); rifle.rotation.z = ELEV*D;
  root.updateMatrixWorld(true);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  for(const s of [1, -1]){ const p = s > 0 ? 'r_' : 'l_';
    const HinR = handInRifle(V(GRIP[0], GRIP[1], s*GRIP[2]), V(0.10, 0.995, 0), s*16*D, s, V(0.0, -0.072, -0.031*s));
    rifle.matrixWorld.clone().multiply(HinR).decompose(rp, rq, sc);
    ikElbow(J[p+'upperarm'], J[p+'forearm'], rp, s, 0.485);
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true); }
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
  id:'ru-ags30', name:'Russian AGS-30 Grenadier', nation:'Russia',
  role:'30 mm AGS-30 automatic grenade launcher gunner, seated behind the tripod',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // leaf-shaped blotches for the reinforcement panels of the storm suit
  function leaf(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, rot = r()*6.283, N = 11, pts = [];
        for(let i=0;i<N;i++){ const a = i/N*6.283, q = size*(i%2 ? 0.45 + r()*0.25 : 0.85 + r()*0.45), x = Math.cos(a)*q*1.7, y = Math.sin(a)*q*0.8;
          pts.push([cx + x*Math.cos(rot) - y*Math.sin(rot), cy + x*Math.sin(rot) + y*Math.cos(rot)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); pts.forEach(([x,y], i) => i ? g.lineTo(x+ox, y+oy) : g.moveTo(x+ox, y+oy)); g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = paint(0xa08c5e, sm());                                                 // plain khaki canvas
  const cover = leaf(7, '#6a6b3d', [['#3c4a29', 26, 17], ['#5a3f26', 18, 14], ['#a8935c', 12, 9]], '#5a5c36');
  const coy = paint(0x5a5335, sm()), coyD = paint(0x433e29, sm()), web = paint(0x6e6643, sm()), od = paint(0x4b4f35, sm());
  const skin = paint(0xb98262, sm({roughness:0.8})), skinD = paint(0x92604a, sm()), hair = M(0x8d8880, sm());
  const glove = skin, gloveD = paint(0x3d3a30, sm()), palmM = paint(0x55503c, sm());
  const bootM = paint(0x6b4a30, sm()), bootD = paint(0x4b3423, sm()), sole = M(0x231f1c, sm()), lace = M(0x8a7a58, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3b3e3f, sm({roughness:0.5})), gunD = M(0x232526, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x74777a, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const grn = paint(0x56603a, sm()), grnD = paint(0x414a2b, sm()), brass = M(0xa58a4a, sm({roughness:0.45})), alu = M(0x9a9c98, sm({roughness:0.5}));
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


  // ---------- storm suit: camouflage yoke and seat, drawcord hem, hood lying on the back ----------
  A(lathe([[0.176,0.135],[0.179,0.15],[0.174,0.19],[0.154,0.234],[0.116,0.265],[0.078,0.282]], 24).scale(0.67, 1, 1), cover, 0, 0, 0, CH);
  A(ell(0.10, 0.085, 0.166, 18, 12), cover, -0.034, -0.02, 0, H);
  A(new THREE.TorusGeometry(0.183, 0.006, 6, 28).rotateX(Math.PI/2).scale(0.7, 1, 1), coyD, -0.004, -0.06, 0, H);
  A(ell(0.05, 0.062, 0.10, 16, 10), uni, -0.115, 0.245, 0, CH); A(new THREE.TorusGeometry(0.075, 0.016, 8, 20, Math.PI*1.2).rotateX(Math.PI/2).rotateY(Math.PI*0.6), uni, -0.03, 0.285, 0, CH);
  A(rbox(0.01, 0.20, 0.034, 0.003), uni, 0.112, 0.045, 0.006, CH);                    // placket
  for(const y of [-0.03, 0.03, 0.09]) add(C(0.006, 0.005, 10), blk, 0.118, y, 0.006, CH).rotation.z = Math.PI/2;
  for(const s of [-1,1]) rod(CH, V(0.085, 0.262, 0.03*s), V(0.118, 0.175, 0.034*s), 0.0028, lace, 6);   // hood cords
  // ---------- load harness: shoulder straps, chest strap, belt with pouches ----------
  const mid = V(0, 0.1, 0);
  for(const s of [-1,1]){
    strapPath(CH, [V(0.108, -0.03, 0.080*s), V(0.110, 0.0, 0.080*s), V(0.114, 0.12, 0.084*s), V(0.100, 0.215, 0.086*s), V(0.058, 0.268, 0.088*s), V(0.0, 0.286, 0.088*s), V(-0.055, 0.268, 0.086*s), V(-0.098, 0.215, 0.082*s), V(-0.117, 0.12, 0.075*s), V(-0.110, -0.1, 0.06*s)], 0.044, 0.014, coy, mid);
    A(rbox(0.012, 0.024, 0.05, 0.003), blk, 0.118, 0.06, 0.085*s, CH);                                    // buckle
    A(rbox(0.012, 0.045, 0.034, 0.003), team, 0.118, 0.115, 0.088*s, CH);                                 // team tab on each strap
    A(rbox(0.02, 0.075, 0.042, 0.006), coyD, 0.116, -0.01, 0.081*s, CH);                                  // small strap pouch
  }
  strap(CH, V(0.121, 0.08, -0.085), V(0.121, 0.08, 0.085), 0.022, 0.006, web, V(1, 0, 0)); A(rbox(0.012, 0.03, 0.036, 0.004), blk, 0.125, 0.08, 0.0, CH);
  // hand-held radio on the left strap with a coiled lead
  A(rbox(0.032, 0.09, 0.045, 0.006), gunD, 0.128, 0.165, -0.1, CH); add(C(0.007, 0.02, 8), blk, 0.128, 0.217, -0.11, CH); rod(CH, V(0.128, 0.22, -0.11), V(0.115, 0.36, -0.125), 0.0035, blk, 6, 0.0025);
  A(rbox(0.004, 0.02, 0.03, 0.001), M(0x6f8a7a, sm()), 0.145, 0.185, -0.1, CH);
  // gathered waist: carries the jacket smoothly from chest to belt when he bends
  A(lathe([[0.150,-0.09],[0.160,-0.02],[0.168,0.05],[0.170,0.11],[0.166,0.16],[0.140,0.21],[0,0.215]], 24).scale(0.74, 1, 1), uni, 0, 0, 0, SP);
  // belt
  A(lathe([[0.160,-0.040],[0.181,-0.035],[0.181,0.018],[0.158,0.023]], 24).scale(0.77, 1, 1), coyD, 0, 0, 0, SP);
  A(rbox(0.012, 0.045, 0.06, 0.004), brass, 0.142, -0.008, 0, SP);
  for(const s of [-1,1]){
    for(const [t, w, h] of [[62, 0.07, 0.10], [92, 0.075, 0.12], [122, 0.07, 0.12]]){ const th = s*t;
      onEll(A(rbox(0.05, h, w, 0.01), coy, 0, 0, 0, SP), 0.128, 0.178, th, -0.03, 0.024);
      onEll(A(rbox(0.055, 0.036, w+0.005, 0.006), cover, 0, 0, 0, SP), 0.128, 0.178, th, -0.03 + h/2 - 0.012, 0.026);
      onEll(A(rbox(0.006, 0.035, 0.016, 0.002), web, 0, 0, 0, SP), 0.128, 0.178, th, -0.006, 0.054);
      onEll(add(C(0.0055, 0.004, 8), metal, 0, 0, 0, SP), 0.128, 0.178, th, -0.018, 0.058).rotation.z = Math.PI/2; } }

  // ---------- drum magazine (29 belted grenades); axis along local X ----------
  function drum(parent, x, y, z, k=1){
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const c = (r, w, mat, px, n=28) => { const m = add(C(r, w, n), mat, px, 0, 0, g); m.rotation.z = Math.PI/2; return m; };
    c(0.128, 0.15, grn, 0); for(const px of [-0.074, 0.074]) c(0.134, 0.012, grnD, px); c(0.1315, 0.012, grnD, 0);
    for(const e of [-1, 1]){ c(0.105, 0.006, grnD, 0.081*e, 24); c(0.036, 0.016, gunD, 0.084*e, 14); c(0.012, 0.022, metal, 0.086*e, 8);
      for(let i=0;i<6;i++){ const a = i/6*Math.PI*2, m = A(rbox(0.008, 0.062, 0.012, 0.003), grn, 0.0845*e, Math.cos(a)*0.068, Math.sin(a)*0.068, g); m.rotation.x = a; } }
    for(let i=0;i<4;i++){ const a = (100 + i*52)*D; const m = A(rbox(0.05, 0.007, 0.034, 0.002), team, 0.037, Math.cos(a)*0.1285, Math.sin(a)*0.1285, g); m.rotation.x = a; }
    return g;
  }
  // ---------- pack frame with the spare drum on his back ----------
  { const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.118, 0.0, 0); PK.scale.set(1/1.34, 1, 1/1.24);
    A(rbox(0.03, 0.33, 0.26, 0.012), coyD, -0.018, -0.015, 0, PK);
    for(const s of [-1,1]){ rod(PK, V(-0.04, -0.19, 0.115*s), V(-0.04, 0.165, 0.115*s), 0.011, metal, 10); A(rbox(0.05, 0.03, 0.022, 0.004), blk, -0.03, 0.10, 0.115*s, PK); }
    for(const y of [-0.185, 0.16]) rod(PK, V(-0.04, y, -0.115), V(-0.04, y, 0.115), 0.011, metal, 10);
    A(rbox(0.17, 0.014, 0.18, 0.004), gunD, -0.115, -0.178, 0, PK);                    // shelf
    drum(PK, -0.125, -0.035, 0);
    for(const s of [-1,1]){ strap(PK, V(-0.04, 0.155, 0.055*s), V(-0.215, 0.085, 0.055*s), 0.026, 0.006, web, V(-0.3, 1, 0)); strap(PK, V(-0.215, 0.088, 0.055*s), V(-0.217, -0.155, 0.055*s), 0.026, 0.006, web, V(-1, 0, 0)); strap(PK, V(-0.217, -0.15, 0.055*s), V(-0.19, -0.18, 0.055*s), 0.026, 0.006, web, V(-1, -0.5, 0));
      A(rbox(0.014, 0.03, 0.036, 0.004), blk, -0.22, 0.02, 0.055*s, PK); }
    rod(PK, V(-0.04, 0.195, -0.15), V(-0.04, 0.195, 0.15), 0.04, cover, 16);              // rolled ground sheet on top
    for(const z of [-0.09, 0.09]) rod(PK, V(-0.04, 0.195, z-0.011), V(-0.04, 0.195, z+0.011), 0.043, coyD, 16);
    for(const z of [-0.151, 0.151]) rod(PK, V(-0.04, 0.195, z-0.003), V(-0.04, 0.195, z+0.003), 0.025, coyD, 12);
  }

  // =====================================================================
  // NECK and HEAD: older man, weathered, grey moustache and sideburns, camouflage field hat
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(lathe([[0.064,-0.035],[0.069,-0.03],[0.069,0.0],[0.065,0.008]], 20), M(0x9fb0b8, sm()), 0, 0, 0, NK);   // undershirt collar
  A(ell(0.097, 0.112, 0.080, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.074, 0.074, 0.069, 20, 14), skin, 0.022, 0.034, 0, HD);
  A(ell(0.026, 0.023, 0.034, 12, 8), skin, 0.079, -0.007, 0, HD);
  A(ell(0.04, 0.02, 0.05, 12, 8), skin, 0.045, -0.024, 0, HD);                            // under-chin
  for(const s of [-1,1]){
    A(ell(0.021, 0.018, 0.024, 10, 8), skin, 0.072, 0.05, 0.047*s, HD);
    A(ell(0.018, 0.033, 0.01, 10, 8), skin, -0.006, 0.07, 0.082*s, HD); A(ell(0.009, 0.019, 0.004, 8, 6), skinD, -0.003, 0.07, 0.0895*s, HD);
    A(ell(0.007, 0.006, 0.0125, 12, 8), M(0xe6dfd2, sm({roughness:0.4})), 0.0965, 0.08, 0.032*s, HD);
    A(ell(0.004, 0.0052, 0.0055, 10, 8), M(0x4a3a28, sm({roughness:0.3})), 0.1015, 0.08, 0.031*s, HD);
    A(rbox(0.007, 0.005, 0.029, 0.0015), skin, 0.1, 0.0885, 0.032*s, HD); A(rbox(0.006, 0.004, 0.024, 0.0015), skinD, 0.098, 0.0705, 0.033*s, HD);
    A(rbox(0.013, 0.009, 0.034, 0.003), hair, 0.101, 0.103, 0.033*s, HD).rotation.x = 0.16*s;
    A(rbox(0.02, 0.05, 0.007, 0.003), hair, 0.012, 0.075, 0.078*s, HD);                                    // sideburn
    const mo = A(ell(0.011, 0.010, 0.027, 12, 8), hair, 0.103, 0.027, 0.018*s, HD); mo.rotation.set(0.38*s, 0.25*s, 0);   // moustache
    A(rbox(0.004, 0.022, 0.004, 0.0015), skinD, 0.092, 0.036, 0.036*s, HD).rotation.x = -0.5*s;             // cheek fold
  }
  A(ell(0.028, 0.015, 0.066, 14, 8), skin, 0.084, 0.099, 0, HD);
  A(ell(0.019, 0.027, 0.012, 10, 8), skin, 0.101, 0.061, 0, HD).rotation.z = -0.35; A(ell(0.014, 0.012, 0.0165, 10, 8), skin, 0.114, 0.044, 0, HD);
  A(rbox(0.008, 0.006, 0.032, 0.002), skinD, 0.092, 0.013, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.101, 0.114, 0.083), hair, 0.008, 0.088, 0, HD);
  // field hat: soft crown, stitched floppy brim, team band, vents, cord under the chin
  { const HT = new THREE.Group(); HD.add(HT); HT.position.set(0.006, 0.118, 0); HT.rotation.z = -0.05; const zs = 0.86;
    A(lathe([[0.119,-0.004],[0.120,0.02],[0.117,0.055],[0.111,0.078],[0.098,0.092],[0.05,0.098],[0,0.099]], 28).scale(1, 1, zs), cover, 0, 0, 0, HT);
    { const g = lathe([[0.112,-0.006],[0.150,-0.007],[0.184,-0.019],[0.188,-0.017],[0.186,-0.012],[0.150,0.001],[0.112,0.004]], 36).scale(1, 1, 0.92);
      const P = g.attributes.position; for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), k = Math.max(0, r-0.12)/0.068; P.setY(i, P.getY(i) - 0.016*k*Math.pow(Math.abs(z)/Math.max(r, 1e-4), 2) + 0.012*k*Math.max(0, x/Math.max(r,1e-4))); }
      g.computeVertexNormals(); A(g, cover, 0, 0, 0, HT); }
    for(const r of [0.134]) A(new THREE.TorusGeometry(r, 0.0018, 4, 40).rotateX(Math.PI/2).scale(1, 1, 0.92), coyD, 0, 0.001, 0, HT);
    add(new THREE.CylinderGeometry(0.1215, 0.1225, 0.028, 32, 1, true).scale(1, 1, zs), new THREE.MeshStandardMaterial({color:0x000000}), 0, 0.02, 0, HT).material = team;
    A(new THREE.TorusGeometry(0.112, 0.003, 5, 32).rotateX(Math.PI/2).scale(1, 1, zs), coyD, 0, 0.077, 0, HT);
    for(const s of [-1,1]) for(const x of [-0.025, 0.025]) add(C(0.005, 0.005, 10), metal, x, 0.055, 0.0985*s, HT).rotation.x = Math.PI/2;
    for(const s of [-1,1]) A(tube([V(0.0, -0.006, 0.100*s), V(0.012, -0.05, 0.088*s), V(0.028, -0.105, 0.070*s), V(0.05, -0.148, 0.03*s), V(0.052, -0.156, 0)], 0.0028, 18, 5), lace, 0, 0, 0, HT);
    A(rbox(0.014, 0.018, 0.014, 0.004), coyD, 0.052, -0.156, 0, HT);
  }

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.052, 0.037, 0.087, 14, 10), cover, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
    // upper arm
    A(ell(0.0595, 0.074, 0.058, 16, 12), cover, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    const pk = onLimb(A(rbox(0.012, 0.1, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
    onLimb(A(rbox(0.016, 0.03, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.065, 0.057);       // flap
    onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.07, 0.066);       // flap tab
    for(const a of [24, 32]) onLimb(A(rbox(0.008, 0.05, 0.012, 0.003), uni, 0, 0, 0, UA), s, a, -0.135, 0.063); // pen slots
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    onLimb(A(ell(0.014, 0.07, 0.038, 12, 8), cover, 0, 0, 0, UA), s, -90, -0.262, 0.036);       // elbow patch
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
    // forearm
    A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), uni, 0, -0.238, 0, FAr);      // cuff
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.238, 0.041);   // cuff tab
    onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.238, 0.046).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
    // gloved hand
    A(new THREE.CylinderGeometry(0.031, 0.029, 0.05, 14).scale(1, 1, 0.8), skin, 0, 0.004, 0, HA); A(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 14).scale(1, 1, 0.85), blk, 0, 0.012, 0, HA); // bare wrist, strap
    A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, 0.012, 0.028*s, HA);               // velcro strap
    A(rbox(0.082, 0.095, 0.03, 0.012), palmM, 0, -0.052, 0, HA);                       // palm
    A(rbox(0.066, 0.058, 0.008, 0.003), gloveD, 0, -0.05, 0.016*s, HA);               // back padding
    A(rbox(0.08, 0.018, 0.012, 0.004), gloveD, 0, -0.088, 0.016*s, HA);               // knuckle guard
    A(rbox(0.06, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.016*s, HA);          // palm patch
    A(ell(0.02, 0.03, 0.016, 10, 8), palmM, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(capsule(l1*0.5, r*1.14, r*1.12, 10), palmM, 0, 0, 0, J[p+f]);        // fingerless glove
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
    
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
    A(lathe([[0.05,-0.43],[0.0640,-0.425],[0.0675,-0.38],[0.0755,-0.325],[0.0855,-0.228],[0.078,-0.225]], 18).scale(1, 1, 0.94), cover, 0, 0, 0, TH);                  // camouflage knee panel, upper half
    onLimb(A(rbox(0.03, 0.10, 0.075, 0.012), cover, 0, 0, 0, TH), s, 90, -0.33, 0.052);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    A(ell(0.03, 0.078, 0.052, 14, 10), cover, 0.04, -0.045, 0, SH);                                  // knee panel, lower half
    for(const y of [-0.115, 0.012]) A(rbox(0.006, 0.004, 0.07, 0.0015), coyD, y < 0 ? 0.056 : 0.066, y, 0, SH);
    A(lathe([[0.0595,-0.215],[0.0625,-0.21],[0.0625,-0.185],[0.0595,-0.18]], 18).scale(1.05, 1, 0.98), coyD, 0, 0, 0, SH);   // elastic below the knee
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
  // AGS-30 (its own 'rifle' joint: origin on the bore at the rear of the receiver) and tripod
  // =====================================================================
  const R = J.rifle, X90 = Math.PI/2;
  const bx = (w,h,d,mat,x,y,z,r=0.004,p=R) => A(rbox(w,h,d,r), mat, x, y, z, p);
  const tx = (r, x0, x1, y, z, mat, n=14, r2) => { const m = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), mat, (x0+x1)/2, y, z, R); m.rotation.z = -X90; return m; };
  const tz = (r, w, x, y, z, mat, n=10, p=R) => { const m = add(C(r, w, n), mat, x, y, z, p); m.rotation.x = X90; return m; };
  // receiver with top cover, ribs, bolts, cocking cable ring
  bx(0.36, 0.105, 0.098, gun, 0.18, -0.004, 0, 0.008); bx(0.29, 0.026, 0.086, grn, 0.165, 0.058, 0, 0.008);
  for(let i=0;i<6;i++) bx(0.01, 0.008, 0.07, grnD, 0.06 + i*0.04, 0.072, 0, 0.002);
  bx(0.03, 0.03, 0.102, gunD, 0.325, 0.05, 0, 0.006); bx(0.022, 0.12, 0.108, gunD, -0.008, -0.002, 0, 0.006);
  for(const s of [-1,1]){ bx(0.30, 0.014, 0.008, gunD, 0.18, 0.026, 0.05*s, 0.002); bx(0.30, 0.014, 0.008, gunD, 0.18, -0.044, 0.05*s, 0.002); for(const x of [0.03, 0.33]) tz(0.007, 0.108, x, -0.01, 0, metal, 8); }
  A(new THREE.TorusGeometry(0.018, 0.004, 6, 14).rotateY(X90), metal, -0.03, 0.036, 0, R); tx(0.007, -0.035, -0.01, 0.018, 0, blk, 8);
  // barrel: collar, cooling rings, plain tube, muzzle ring
  tx(0.040, 0.35, 0.395, 0, 0, gunD, 18); tx(0.0275, 0.39, 0.66, 0, 0, gun, 18);
  for(let i=0;i<7;i++) tx(0.036, 0.403 + i*0.0165, 0.410 + i*0.0165, 0, 0, gunD, 18);
  tx(0.0325, 0.635, 0.665, 0, 0, gunD, 18); tx(0.019, 0.66, 0.6665, 0, 0, blk, 16); tx(0.031, 0.53, 0.545, 0, 0, team, 18);
  // cradle: side plates and rails under the receiver, recoil springs
  bx(0.40, 0.022, 0.11, grnD, 0.16, -0.072, 0, 0.005); for(const s of [-1,1]){ bx(0.16, 0.055, 0.012, grn, 0.20, -0.055, 0.058*s); tz(0.013, 0.012, 0.20, -0.05, 0.068*s, metal, 12); tx(0.009, 0.28, 0.42, -0.062, 0.034*s, metal, 10); }
  bx(0.02, 0.05, 0.10, grnD, 0.42, -0.045, 0);
  // spade grips on arms from the cradle, trigger on the right one
  { const [gx, gy, gz] = GRIP; for(const s of [-1,1]){
      strap(R, V(-0.02, -0.072, 0.04*s), V(gx, gy - 0.066, gz*s), 0.024, 0.014, grnD, V(0, 1, 0), 0.02); strap(R, V(-0.008, 0.04, 0.045*s), V(gx + 0.006, gy + 0.066, gz*s), 0.02, 0.012, grnD, V(0, 1, 0), 0.02);
      rod(R, V(gx, gy - 0.066, gz*s), V(gx + 0.007, gy + 0.066, gz*s), 0.0165, blk, 14); for(const k of [-1, 1]) rod(R, V(gx, gy + k*0.062, gz*s), V(gx, gy + k*0.072, gz*s), 0.021, gunD, 14); }
    strap(R, V(gx + 0.03, gy + 0.06, gz - 0.012), V(gx + 0.045, gy + 0.005, gz - 0.028), 0.012, 0.007, metal, V(1, 0, 0)); }   // trigger lever
  // PAG-17 style sight on the left: bracket, periscope body, eyepiece, range drum
  bx(0.09, 0.05, 0.024, gunD, 0.07, 0.03, -0.062); bx(0.05, 0.12, 0.045, gun, 0.07, 0.085, -0.088, 0.006); bx(0.07, 0.044, 0.05, gun, 0.08, 0.138, -0.088, 0.008);
  tx(0.018, 0.10, 0.15, 0.138, -0.088, gunD, 14); tx(0.016, 0.149, 0.152, 0.138, -0.088, glassM, 12); tx(0.015, 0.0, 0.05, 0.138, -0.088, gun, 14); tx(0.021, -0.03, 0.004, 0.138, -0.088, rub, 14, 0.018); tx(0.014, -0.0315, -0.028, 0.138, -0.088, glassM, 12);
  tz(0.026, 0.022, 0.07, 0.07, -0.118, gunD, 18); tz(0.02, 0.006, 0.07, 0.07, -0.131, alu, 14); for(let i=0;i<8;i++){ const a = i/8*Math.PI*2; bx(0.004, 0.006, 0.02, metal, 0.07 + Math.cos(a)*0.026, 0.07 + Math.sin(a)*0.026, -0.118, 0.001); }
  bx(0.012, 0.03, 0.006, gunD, 0.34, 0.075, 0); bx(0.012, 0.022, 0.02, gunD, 0.03, 0.08, 0);                          // iron sights
  // feed: drum on the right of the receiver, chute and two belted grenades going in
  { const dz = 0.215, dy = -0.03, dx = 0.185; drum(R, dx, dy, dz);
    bx(0.16, 0.05, 0.07, grnD, dx, 0.028, 0.075, 0.006); bx(0.15, 0.03, 0.05, grn, dx, 0.062, 0.115, 0.006).rotation.x = 0.25;
    bx(0.13, 0.016, 0.06, gunD, dx, -0.055, 0.078); bx(0.05, 0.03, 0.014, metal, dx, -0.055, 0.105);
    for(const [z, y] of [[0.105, 0.088], [0.140, 0.088]]){ tx(0.0155, dx-0.065, dx-0.01, y, z, brass, 12); tx(0.0155, dx-0.01, dx+0.03, y, z, grnD, 12); tx(0.0155, dx+0.03, dx+0.062, y, z, alu, 12, 0.006); bx(0.02, 0.012, 0.036, gunD, dx-0.04, y-0.01, z, 0.002); }
    A(new THREE.TorusGeometry(0.036, 0.0055, 6, 14, Math.PI).rotateY(X90), metal, dx, dy + 0.10, dz + 0.075, R).rotation.x = 0.65; }  // carry handle of the drum
  // tripod: kept level while the launcher is elevated
  const T = new THREE.Group(); R.add(T); T.position.set(0.20, -0.095, 0); T.rotation.z = -ELEV*D;
  const GY = -(GUNY + 0.20*Math.sin(ELEV*D) - 0.095*Math.cos(ELEV*D));                                               // ground level in tripod coordinates
  { const c = (r, y0, y1, mat, n=16, r2) => add(cyl(r2 === undefined ? r : r2, r, y1-y0, n), mat, 0, (y0+y1)/2, 0, T);
    c(0.045, -0.03, 0.02, grnD); c(0.026, -0.10, -0.02, metal); c(0.040, -0.125, -0.06, grn); bx(0.10, 0.035, 0.11, grn, 0.0, -0.125, 0, 0.008, T);
    for(const s of [-1,1]) bx(0.05, 0.06, 0.012, grnD, 0, 0.005, 0.05*s, 0.004, T);
    // elevation quadrant and handwheel on the left, traverse lock and folding carry handle on the right
    const q = add(new THREE.TorusGeometry(0.075, 0.007, 6, 18, Math.PI*0.6), metal, -0.005, -0.02, -0.066, T); q.rotation.z = -Math.PI*0.95; tz(0.010, 0.03, -0.01, 0.005, -0.06, metal, 10, T);
    bx(0.09, 0.014, 0.010, grnD, -0.04, -0.018, -0.066, 0.003, T); bx(0.014, 0.085, 0.012, grnD, -0.02, -0.055, -0.064, 0.003, T);
    tz(0.032, 0.012, -0.02, -0.095, -0.082, gunD, 18, T); tz(0.011, 0.05, -0.02, -0.095, -0.072, metal, 10, T); tz(0.007, 0.03, -0.02, -0.073, -0.10, blk, 8, T);
    rod(T, V(0.03, -0.11, 0.05), V(0.05, -0.11, 0.10), 0.006, metal, 8); add(new THREE.SphereGeometry(0.012, 10, 8), blk, 0.05, -0.11, 0.10, T);
    // legs: one forward, two back either side of his shins
    for(const [ax, az] of [[0.46, 0], [-0.21, -0.27], [-0.21, 0.27]]){
      const L = Math.hypot(ax, az), u = V(ax/L, 0, az/L), a = V(u.x*0.045, -0.128, u.z*0.05), f = V(ax, GY + 0.018, az), at = t => a.clone().lerp(f, t);
      const hb = add(C(0.022, 0.05, 12), gunD, a.x, a.y, a.z, T); hb.quaternion.setFromUnitVectors(V(0,1,0), V(-u.z, 0, u.x));
      rod(T, a, at(0.62), 0.0165, grn, 14); rod(T, at(0.58), f, 0.0115, metal, 12); rod(T, at(0.57), at(0.66), 0.0205, gunD, 14); rod(T, at(0.20), at(0.29), 0.0185, team, 14);
      const k = at(0.615); rod(T, k, k.clone().add(V(-u.z*0.04, 0.0, u.x*0.04)), 0.006, metal, 8); 
      const ft = bx(0.075, 0.012, 0.062, gunD, f.x, GY + 0.006, f.z, 0.004, T); ft.rotation.y = Math.atan2(-u.z, u.x); const sp = bx(0.03, 0.03, 0.028, gunD, f.x, GY + 0.02, f.z, 0.005, T); sp.rotation.y = ft.rotation.y;
      if(az !== 0){ rod(T, V(0, -0.20, 0), at(0.36), 0.0065, metal, 8); } else rod(T, V(0, -0.20, 0), at(0.24), 0.0065, metal, 8);
    }
    c(0.017, -0.215, -0.12, metal, 12); c(0.024, -0.212, -0.188, gunD, 12);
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


  // lower ends of the harness straps, from the chest down to the belt
  for(const s of [-1,1]){ const a = toL(SP, CH.localToWorld(V(0.108*1.34, -0.025, 0.080*1.24*s))), b = V(0.166, -0.008, 0.095*s); strap(SP, a, b, 0.052, 0.014, coy, V(1, 0, 0), 0.02); A(rbox(0.016, 0.03, 0.064, 0.004), blk, b.x + 0.004, b.y + 0.012, b.z, SP); }
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
