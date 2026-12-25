// Israeli sniper: the infantryman's plain olive fatigues, dark olive vest and floppy mitznefet helmet cover, with a short cape of
// net and cloth strips over the shoulders and back, standing with the long IWI DAN .338 bolt rifle at the shoulder: sand-coloured
// chassis, folding skeleton butt, heavy fluted barrel with a big muzzle brake, long scope. Same jointed base figure. +X front, +Y up, +Z his right.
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
const FGX = 0.27, BUTT = -0.25, RI = [34, 40, 16];   // support-hand station, butt plate x on the rifle, index finger on the trigger
// ---------- skeleton: joints + pose (pure maths, no meshes) ----------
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
  // hand clamped on a fore-end: f = finger direction, n = palm normal, gc = gun axis point, half = gun half height
  function handClamp(gc, f, n, s, half){
    const Y = f.clone().normalize().negate(), Z = n.clone().multiplyScalar(-s); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(V(0, -0.066, -s*(0.017 + half)).applyMatrix4(m))); return m;
  }
  // body attitude: standing offhand, left foot and shoulder leading, cheek down on the stock
  J.hips.position.set(0, 0.935, 0);
  J.hips.rotation.set(-1*D, -12*D, -3*D);
  J.spine.rotation.set(-3*D, -6*D, -4*D);
  J.chest.rotation.set(-2*D, -6*D, -5*D);
  J.neck.rotation.set(34*D, 4*D, -40*D);
  setWQ(J.head, qEuler(15*D, 1*D, -5*D, 'YZX'));   // level gaze, cheek rolled on to the stock
  J.l_clavicle.rotation.set(2*D, -20*D, 0);
  J.r_clavicle.rotation.set(-12*D, -6*D, 0);
  // legs: feet planted a stride apart, left foot forward
  ik2(J.l_thigh, J.l_shin, V(0.21, 0.095, -0.15), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.17, 0.095, 0.15), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 2*D, 0)); setWQ(J.r_foot, qEuler(0, -34*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [RI[0], RI[1]] : [40, 62], middle: s > 0 ? [76, 88] : [42, 66], ring: s > 0 ? [80, 88] : [44, 66], pinky: s > 0 ? [84, 86] : [46, 62]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = RI[2]*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 26)*D, 0, (s > 0 ? 34 : 30)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 34 : 24)*D, 0, 0);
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
  const RHinR = handInRifle(V(0.02, -0.104, 0), V(0.3, 0.95, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handClamp(V(FGX, -0.006, 0), V(0.75, 0.42, 0.52), V(0, 0.85, -0.5), -1, 0.028);
  // desired rifle: sight line through the right eye, butt landing in the right shoulder pocket
  const qR = qEuler(0, 2*D, -1*D, 'YZX');
  const EYE = J.head.localToWorld(V(0.095, 0.078, 0.032));
  const org = EYE.clone().sub(V(-0.12, 0.082, 0).applyQuaternion(qR));
  const LPOLE = V(0.1, -1, -0.6), RPOLE = V(-0.1, -0.8, 1.0);
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, RPOLE, LUA, LFA, 1);   
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, LPOLE, LUA, LFA, 1);   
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
  id:'il-sniper', name:'Israeli Sniper', nation:'Israel',
  role:'Sniper with IWI DAN .338 rifle (jointed, ready to animate)',
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);


  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // plain olive green fatigues: fine diagonal twill with slubs and soft fading, drawn here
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
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = twill(7, '#5b5b3b', '#535335', '#616140', '#595939');                    // jacket and trousers
  const coy = paint(0x3f422c, sm()), coyD = paint(0x343724, sm()), web = paint(0x494c34, sm());   // dark olive vest, lids, webbing
  const od = paint(0x474a32, sm()), shirt = paint(0x3a3d29, sm());
  const skin = paint(0xb07f5b, sm({roughness:0.78})), skinD = paint(0x8b6046, sm()), brow = M(0x2b1f17, sm());
  const glove = paint(0x3b3b31, sm()), gloveD = paint(0x27271f, sm());
  const bootM = paint(0x523829, sm()), bootD = paint(0x402c20, sm()), sole = M(0x241f1b, sm()), lace = M(0x3e3128, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const poly = M(0x2b2c2b, sm({roughness:0.75})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const team = mats.team;

  const tanM = paint(0x857656, sm({roughness:0.75})), tanD = paint(0x685c43, sm()), wrap = paint(0x6d6446, sm());
  const slingM = od;

  // ---------- geometry helpers ----------
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const isCamo = m => m === uni;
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

  // trouser belt with buckle, folded dump pouch behind the left hip
  // trouser belt with buckle
  A(lathe([[0.178,-0.028],[0.189,-0.026],[0.189,0.012],[0.178,0.014]], 24).scale(0.7, 1, 1), coyD, -0.004, 0, 0, H);
  A(rbox(0.01, 0.034, 0.046, 0.004), blk, 0.133, -0.007, 0.0, H);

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

  // ---------- combat vest: dark olive panels with a zip, wide padded shoulder straps, elastic side bands, low pouches ----------
  const FA = [0.116, 0.176], FO = [0.158, 0.192];                // front panel inner/outer ellipse (x,z)
  const BA = [0.116, 0.176], BO = [0.150, 0.190];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -50, 50, 14), -0.12, 0.15, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.145, 0.205, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.12, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){ // side bands
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.1, -0.066, 0.026]) plate(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.02, web, CH, 0.002); // webbing rows
    // one slim team-colour stripe along the side
    plate(crescent(0.127, 0.189, 0.133, 0.196, s > 0 ? 66 : -118, s > 0 ? 118 : -66, 10), -0.016, 0.006, team, CH, 0.002);
    // wide shoulder strap, pad, adjuster and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.8);
    A(ell(0.072, 0.017, 0.038, 14, 8), coyD, -0.01, 0.282, 0.104*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.012, 0.024, 0.036, 0.004), blk, 0.147, 0.18, 0.1*s, CH).rotation.z = -0.3;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.016, web, CH, 0.002);
  for(const y of [-0.10, -0.066, 0.12]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 136, 224, 12), y, y+0.02, web, CH, 0.002);
  A(lathe([[0.098,0.22],[0.106,0.232],[0.103,0.25],[0.094,0.258],[0.088,0.25]], 22).scale(0.92, 1, 1.05), coyD, -0.006, 0, 0, CH);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  const onF = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), FO[0], FO[1], th, y, out);     // front panel
  const onS = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), 0.128, 0.19, th, y, out);      // side bands
  const onB = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), BO[0], BO[1], th, y, out);     // back panel
  // front zip with its flap and pull
  onF(rbox(0.012, 0.3, 0.034, 0.004), coyD, 0, 0.034, 0.004); onF(rbox(0.004, 0.29, 0.007, 0.001), blk, 0, 0.034, 0.0105); onF(rbox(0.006, 0.026, 0.01, 0.002), blk, 0, 0.146, 0.013);
  // magazine pouch: deep lid, pull tab, snap, stitch line, drain eyelet
  const magPouch = th => { onF(rbox(0.044, 0.112, 0.06, 0.008), coy, th, -0.07, 0.02); onF(rbox(0.051, 0.044, 0.064, 0.007), coyD, th, -0.02, 0.022); onF(rbox(0.006, 0.05, 0.016, 0.002), web, th, -0.036, 0.049);
    onF(C(0.006, 0.004, 8), blk, th, -0.052, 0.0525).rotation.z = Math.PI/2; onF(rbox(0.004, 0.003, 0.054, 0.001), coyD, th, -0.108, 0.043); };
  // square pouch with a lid on a band: th angle, y centre, height, width, depth
  const pouch = (on, th, y, h, w, d, m=coy) => { on(rbox(d, h, w, 0.011), m, th, y, d*0.47); on(rbox(d + 0.006, h*0.27, w + 0.005, 0.007), coyD, th, y + h*0.42, d*0.49); on(rbox(0.006, h*0.42, 0.018, 0.002), web, th, y + h*0.18, d*0.99); on(rbox(0.007, 0.012, 0.022, 0.002), blk, th, y + h*0.05, d*1.02); };
  for(const th of [-20, 20]) magPouch(th);
  // map case, grenades right, canteen left, flat rangefinder case low on the front
  onF(rbox(0.026, 0.07, 0.13, 0.008), coy, 0, 0.1, 0.012); onF(rbox(0.004, 0.006, 0.11, 0.002), blk, 0, 0.124, 0.026); onF(rbox(0.004, 0.026, 0.07, 0.002), web, 0, 0.09, 0.026);
  for(const th of [64, 78]) pouch(onS, th, -0.066, 0.082, 0.05, 0.05);
  pouch(onS, -76, -0.058, 0.12, 0.115, 0.066); onS(rbox(0.004, 0.09, 0.02, 0.002), web, -88, -0.07, 0.066); onS(C(0.016, 0.018, 12), blk, -76, 0.012, 0.034);
  // flat pack under the cape
  { const pk = new THREE.Group(); CH.add(pk); pk.position.set(-BO[0], 0.0, 0);
    A(rbox(0.075, 0.24, 0.2, 0.026), coy, -0.038, 0, 0, pk); A(rbox(0.03, 0.1, 0.15, 0.012), coyD, -0.082, -0.055, 0, pk);
    for(const s of [-1,1]) A(rbox(0.07, 0.016, 0.004, 0.0015), web, -0.04, -0.075, 0.101*s, pk); }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(new THREE.TorusGeometry(0.063, 0.009, 7, 20), shirt, 0.002, 0.0, 0, NK).rotation.set(Math.PI/2, 0.1, 0);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.024, 0.019, 0.022, 12, 8), skin, 0.06, 0.056, 0.043*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.0075, 0.0065, 0.0125, 12, 8), M(0xe0d8c8, sm({roughness:0.4})), 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0052, 0.0052, 10, 8), M(0x3f4a3c, sm({roughness:0.3})), 0.1015, 0.081, 0.030*s, HD);
    A(ell(0.0022, 0.0026, 0.0026, 8, 6), blk, 0.1045, 0.081, 0.030*s, HD);
    A(ell(0.0085, 0.0048, 0.015, 10, 6), skinD, 0.097, 0.0885, 0.031*s, HD).rotation.x = -0.08*s;    // upper lid
    A(ell(0.0075, 0.003, 0.013, 10, 6), skinD, 0.096, 0.0735, 0.031*s, HD);
    A(rbox(0.009, 0.006, 0.031, 0.002), brow, 0.1035, 0.1, 0.03*s, HD).rotation.x = -0.14*s;         // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  { const st = paint(0x5f4433, sm({roughness:0.95})); A(ell(0.0728, 0.05, 0.0658, 18, 10), st, 0.0243, 0.008, 0, HD); A(ell(0.0266, 0.0205, 0.0308, 12, 8), st, 0.0803, -0.0055, 0, HD); }   // stubble
  // ---------- MITZNEFET: helmet under a wide floppy cloth cover (paste whole: needs V, D, M, KIT, add, tube, strap, rbox, ell, blk, web, od) ----------
  // The bag puffs over the crown, spreads far past the rim and flops down to one side and the back; the brow stays free.
  // o.seed: other folds. o.push(p): moves cloth points (head coordinates) out of the way of a launcher on the shoulder.
  // o.cloth: pattern seed. Returns the helmet surface (hpt, thMax, hc) and the cloth surface on(ph, s, out), s 0 crown to 1 hem.
  function mitznefet(HD, o={}){
    const hc = V(0.006, 0.107, 0), ha = 0.136, hb = 0.13, hcz = 0.12, push = o.push || (p => p);
    const thMax = ph => 1.69 - 0.15*Math.cos(ph) - 0.05*Math.pow(Math.sin(ph), 2);
    const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
    const grid = (nP, nT, f, uvf) => { const pos = [], idx = [], uv = [];
      for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, p = f(ph, i/nT); pos.push(p.x, p.y, p.z); const q = uvf(ph, i/nT); uv.push(q[0], q[1]); }
      for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const N = g.attributes.normal; // close the seam and the pole
      for(let i=0;i<=nT;i++){ const a = i*(nP+1), b = a+nP, n = V(N.getX(a)+N.getX(b), N.getY(a)+N.getY(b), N.getZ(a)+N.getZ(b)).normalize(); if(i === 0) for(let j=0;j<=nP;j++) N.setXYZ(j, 0, 1, 0); else { N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
      return g; };
    // composite helmet with its rubber rim
    add(grid(40, 12, (ph, t) => hpt(ph, Math.max(0.0001, t*thMax(ph))), (ph, t) => [ph, t]), new THREE.MeshStandardMaterial({color:KIT.lin(0x383a2b), roughness:0.85, side:THREE.DoubleSide}), 0, 0, 0, HD);
    const rim = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rim.push(hpt(ph, thMax(ph), 1.004)); }
    add(tube(rim, 0.0045, 72, 6, true), M(0x2c2d24, {flatShading:false}), 0, 0, 0, HD);
    // mottled cloth: soft tan, dark olive and brown blotches on olive
    let rs = (o.cloth || 5)*7919 + 13; const r = () => (rs = (rs*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g2 = cv.getContext('2d'); g2.fillStyle = '#5e5b3c'; g2.fillRect(0, 0, n, n);
    for(const [c, count, size] of [['#83775a', 18, 26], ['#3b4028', 12, 20], ['#8b7d5c', 11, 13], ['#443723', 12, 13], ['#2f3220', 9, 8]]){ g2.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a0 = r()*Math.PI, np = 8 + Math.floor(r()*4), pts = [];
        for(let i=0;i<np;i++){ const a = i/np*Math.PI*2, q = size*(0.45 + r()*0.75); pts.push([Math.cos(a)*q*1.3, Math.sin(a)*q*0.75]); }
        for(const ox of [-n, 0, n]) for(const oy of [-n, 0, n]){ g2.save(); g2.translate(cx + ox, cy + oy); g2.rotate(a0); g2.beginPath();
          const mid = i => { const p = pts[(i + np) % np], q = pts[(i + 1) % np]; return [(p[0] + q[0])/2, (p[1] + q[1])/2]; }; g2.moveTo(...mid(-1));
          for(let i=0;i<np;i++) g2.quadraticCurveTo(pts[i][0], pts[i][1], ...mid(i)); g2.closePath(); g2.fill(); g2.restore(); } } }
    const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.encoding = THREE.sRGBEncoding;
    const cloth = M(0xffffff, {map:tx, vertexColors:true, flatShading:false, side:THREE.DoubleSide}); cloth.userData.ao = true; cloth.userData.preview = ['#5f5b3d'];
    // shape: an outline that is wide and low at the back left, a leaning crown, sharp-valleyed folds that open towards the hem
    let hs = (o.seed || 41)*7919 + 7; const hr = () => (hs = (hs*16807) % 2147483647) / 2147483647;
    const g = (ph, at, w) => { const d = Math.atan2(Math.sin(ph - at*D), Math.cos(ph - at*D)); return Math.exp(-d*d/(w*w)); };
    const W = ph => 1.44 + 0.2*g(ph, 180, 0.9) + 0.3*g(ph, -115, 0.6) + 0.13*g(ph, 75, 0.5) - 0.06*g(ph, 5, 0.6);
    const drop = ph => 0.05*Math.sin(3*ph + f1) + 0.035*Math.sin(7*ph + f2) + 0.36*g(ph, 180, 0.8) + 0.56*g(ph, -115, 0.55) + 0.12*g(ph, 95, 0.6) - 0.12*g(ph, 5, 0.75);
    const lumps = []; for(let i=0;i<22;i++) lumps.push([hr()*360, 0.12 + hr()*0.7, (hr() < 0.35 ? -1 : 1)*(0.04 + hr()*0.075), 0.26 + hr()*0.3]);
    const f1 = hr()*6, f2 = hr()*6, da = hr()*Math.PI;
    const raw = (ph, s) => { const w = W(ph), dp = drop(ph), c = [[0, 1.16], [0.46, 1.15], [0.9, 0.93], [w*0.86, 0.55], [w, 0.16 - dp*0.4], [w*1.03, -0.02 - dp*0.76], [w*0.96, -0.04 - dp]];
      const u = Math.min(5.9999, s*6), i = Math.floor(u), t = u - i, P = k => k < 0 ? [-c[1][0], c[1][1]] : c[Math.min(6, k)], q = [0, 1].map(m => { const a = P(i-1)[m], b = P(i)[m], d = P(i+1)[m], e = P(i+2)[m]; return 0.5*(2*b + (d-a)*t + (2*a-5*b+4*d-e)*t*t + (3*b-a-3*d+e)*t*t*t); });
      const wp = ph + 0.34*Math.sin(2*ph + f1) + 0.17*Math.sin(3*ph + f2), am = 0.55 + 0.45*Math.sin(2*ph + f2) + 0.3*Math.sin(5*ph + f1), fold = am*(Math.abs(Math.sin(3.5*wp + f1 + 1.4*s)) - 0.6) + 0.45*(Math.abs(Math.sin(5.5*wp + f2 - 2.2*s)) - 0.6);
      let k = fold*0.3*Math.pow(s, 1.9), up = fold*0.07*Math.sin(Math.min(1, s*1.6)*Math.PI);
      for(const [a, b, h, q2] of lumps){ const e = g(ph, a, q2*1.5)*Math.exp(-Math.pow((s - b)/(q2*0.55), 2)); k += h*e*s; up += h*e*1.2*Math.min(1, s*5); }
      let rho = q[0]*(1 + k), y = q[1] + up; const X = rho*Math.cos(ph), Z = rho*Math.sin(ph);
      y -= 0.1*Math.exp(-Math.pow((X*Math.cos(da) + Z*Math.sin(da) - 0.12)/0.15, 2))*Math.max(0, y - 0.4) + 0.08*Math.exp(-Math.pow((X*Math.sin(da) - Z*Math.cos(da) + 0.35)/0.13, 2))*Math.max(0, y - 0.4); // two slack valleys over the crown
      const far = Math.sqrt(X*X + Z*Z + y*y), out = Math.max(1, 1.07/far); y *= out;   // never inside the helmet
      const ln = Math.max(0, y - 0.2); return V(hc.x + ha*(X*out - 0.1*ln), hc.y + hb*y, hc.z + hcz*(Z*out*1.06 - 0.12*ln)); };
    const on = (ph, s, lift=0) => { let p = raw(ph, s); if(lift) p.add(p.clone().sub(hc).normalize().multiplyScalar(lift)); return push(p); };
    const uvs = (ph, s) => [0.5 + 0.62*s*Math.cos(ph), 0.5 + 0.62*s*Math.sin(ph)];
    const bake = geo => { const p = geo.attributes.position, uv = new Float32Array(p.count*2); for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i)*2.4; uv[i*2+1] = p.getZ(i)*2.4 + p.getY(i); } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; };
    add(grid(88, 22, (ph, s) => on(ph, Math.max(0.0001, s)), uvs), cloth, 0, 0, 0, HD);
    // rolled hem, frayed tufts and loose scrim strips, tie cord round the crown
    const hem = []; for(let j=0;j<72;j++) hem.push(on(j/72*Math.PI*2, 1, 0.001)); add(bake(tube(hem, 0.0052, 120, 6, true)), cloth, 0, 0, 0, HD);
    for(let j=0;j<9;j++){ const ph = (j + hr())/9*Math.PI*2; if(Math.cos(ph) > 0.7) continue; const p = on(ph, 1), h = 0.006 + hr()*0.012; const t = add(bake(ell(0.003, h, 0.006, 8, 6)), cloth, p.x, p.y - h*0.6, p.z, HD); t.rotation.y = -ph; }
    for(let j=0;j<9;j++){ const ph = hr()*Math.PI*2, s = 0.35 + hr()*0.4, p = on(ph, s, 0.002), q = on(ph + 0.12, s + 0.1, 0.004); add(bake(tube([p, p.clone().add(q).multiplyScalar(0.5).add(V(0, 0.006, 0)), q], 0.0055, 8, 5)), cloth, 0, 0, 0, HD); }
    { const p = on(0, 0.0001); add(ell(0.017, 0.0055, 0.015, 12, 6), od, p.x, p.y + 0.001, p.z, HD); }   // gathered tuft on the crown
    const cord = []; for(let j=0;j<60;j++) cord.push(on(j/60*Math.PI*2, 0.47, 0.001)); add(tube(cord, 0.003, 90, 5, true), od, 0, 0, 0, HD);
    // team tape on the cloth, one length each side
    const team = KIT.mats.team;
    const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=24;j++) pts.push(on(p0 + (p1-p0)*j/24, 0.47, (k - 1.02)*0.12)); return add(tube(pts, r, 40, 5), mat, 0, 0, 0, HD); };
    for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
    // chinstrap and cup
    for(const s of [-1,1]){
      const fr = hpt(s*56*D, thMax(s*56*D) - 0.02, 0.97), bk = hpt(s*132*D, thMax(s*132*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.073*s), ch = V(0.064, -0.03, 0.036*s);
      strap(HD, fr, jn, 0.013, 0.003, web, V(0.2, 0, s)); strap(HD, bk, jn, 0.013, 0.003, web, V(-0.2, 0, s)); strap(HD, jn, ch, 0.013, 0.003, web, V(0.3, -0.6, s));
      A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
    }
    A(ell(0.026, 0.014, 0.036, 12, 8), blk, 0.075, -0.03, 0, HD);
    return {hc, hpt, thMax, on, cloth};
  }
  // the hem is folded up over the brow so the scope stays clear
  mitznefet(HD, {seed:67, cloth:22, push:p => { if(p.x > 0.1) p.y = Math.max(p.y, 0.107 + 0.03*Math.min(1, (p.x - 0.1)/0.05)); return p; }});

  // cloth strips: short bent tapering ribbons, many joined into one mesh per colour. [root, direction, normal, length, width, colour]
  const leafM = [0x55542f, 0x685c3d, 0x483f29, 0x3c4027].map(c => paint(c, sm({flatShading:true})));
  function leaves(parent, list){
    leafM.forEach((mat, c) => { const pos = [];
      for(const [p, dir, nrm, len, w, col] of list){ if(col !== c) continue;
        const X = dir.clone().normalize(), Y = nrm.clone().addScaledVector(X, -nrm.dot(X)).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
        const st = [[0, 0.55, 0], [0.45, 1, 0.1], [0.8, 0.75, 0.04], [1, 0.12, -0.1]].map(([t, k, h]) => { const q = p.clone().addScaledVector(X, t*len).addScaledVector(Y, h*len);
          return [q.clone().addScaledVector(Z, k*w/2), q.clone().addScaledVector(Z, -k*w/2)]; });
        for(let i=0;i<3;i++){ const [a, b] = st[i], [d, e] = st[i+1]; for(const t of [[a,b,d],[b,e,d],[a,d,b],[b,d,e]]) for(const v of t) pos.push(v.x, v.y, v.z); } }
      if(!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.computeVertexNormals(); add(g, mat, 0, 0, 0, parent); });
  }
  let lfS = 4711; const rnd = () => (lfS = (lfS*16807) % 2147483647)/2147483647;
  const strip = (p, d, n, L, W=0.017) => [p, d.clone().add(V(rnd()-0.5, rnd()-0.5, rnd()-0.5).multiplyScalar(0.42)), n, L*(0.75 + rnd()*0.5), W*(0.75 + rnd()*0.5), Math.floor(rnd()*4)];
  { // cape: four overlapping rows round the back and flanks, then over the shoulders (the butt pocket stays clear)
    const list = [];
    for(const [y, k, n, t0, t1] of [[0.235, 0.74, 26, 105, 255], [0.17, 1.03, 40, 100, 262], [0.095, 1.18, 42, 100, 262], [0.02, 1.27, 42, 104, 258], [-0.05, 1.29, 38, 110, 252]])
      for(let i=0;i<n;i++){ const th = (t0 + (t1-t0)*(i + rnd()*0.6)/n)*D, back = Math.max(0, -Math.cos(th)), q = V(0.158*k*Math.cos(th) - 0.05*back*back*(y < 0.12 ? 1 : 0.3), y + (rnd()-0.5)*0.03, 0.2*Math.min(k, 1.06)*Math.sin(th));
        list.push(strip(q, V(Math.cos(th)*0.12, -1, Math.sin(th)*0.12), V(Math.cos(th), 0.15, Math.sin(th)), 0.13, 0.02)); }
    for(const s of [-1,1]) for(let i=0;i<22;i++){ const x = 0.055 - rnd()*0.17, z = s*(0.075 + rnd()*0.075); list.push(strip(V(x, 0.3 - Math.abs(x)*0.45 - Math.max(0, Math.abs(z) - 0.11)*0.4, z), V(x < 0 ? -0.8 : 0.5, -0.4, 0.5*s), V(0, 1, 0), 0.1, 0.019)); }
    leaves(CH, list); }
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

  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', up = [], cl = [];                       // strips on the shoulders and upper arms, armband left clear
    const on = (y, r, a0, a1) => { const a = (a0 + (a1-a0)*rnd())*D, d = V(Math.sin(a), 0, s*Math.cos(a)); up.push(strip(d.clone().multiplyScalar(r).setY(y), d.clone().multiplyScalar(0.25).setY(-1), d, 0.09, 0.018)); };
    for(let i=0;i<20;i++) on(0.03 - rnd()*0.05, 0.05, -110, 70); for(let i=0;i<14;i++) on(-0.05 - rnd()*0.04, 0.062, -110, 60);
    leaves(J[p+'upperarm'], up);
    for(let i=0;i<14;i++){ const z = (0.03 + rnd()*0.11)*s, x = (rnd()-0.6)*0.07; cl.push(strip(V(x, 0.034, z), V(-0.4 + rnd()*0.5, -0.2, 0.8*s), V(0, 1, 0.3*s), 0.09, 0.018)); }
    leaves(J[p+'clavicle'], cl); }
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
    // knee pad: tan-olive shell with a dark cap
    A(rbox(0.02, 0.135, 0.098, 0.012), coyD, 0.05, -0.035, 0, SH);
    A(ell(0.026, 0.07, 0.049, 16, 10), coy, 0.062, -0.034, 0, SH);
    A(ell(0.014, 0.034, 0.034, 12, 8), blk, 0.078, -0.028, 0, SH);
    for(const y of [-0.075, -0.062]) A(rbox(0.008, 0.004, 0.056, 0.0015), blk, 0.0795 - (y+0.075)*-0.3, y, 0, SH);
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

  { const th = J.l_thigh, m = []; for(let i=0;i<8;i++){ const a = (-100 + i*22)*D, d = V(Math.sin(a), 0, -Math.cos(a)); m.push(strip(d.clone().multiplyScalar(0.092).setY(-0.1 - rnd()*0.02), d.clone().multiplyScalar(0.15).setY(-1), d, 0.09)); } leaves(th, m); }

  // =====================================================================
  // IWI DAN .338 bolt-action rifle, 1.28 m (bore on y = 0, origin above the pistol grip, muzzle at x = 1.027)
  // =====================================================================
  const R = J.rifle, HZ = Math.PI/2;
  // folding skeleton butt: spine tube, cheek piece on posts, deep hooked toe, rubber pad
  A(rbox(0.21, 0.026, 0.03, 0.005), tanM, -0.135, -0.026, 0, R); extrude([[-0.196,-0.03],[-0.24,-0.03],[-0.24,-0.142],[-0.222,-0.144],[-0.205,-0.126],[-0.2,-0.07]], 0.032, tanM, 0, R, 0.005);
  extrude([[-0.06,-0.036],[-0.2,-0.036],[-0.207,-0.108],[-0.196,-0.112],[-0.06,-0.058]].reverse(), 0.012, tanD, 0, R, 0.003);
  extrude([[-0.05,-0.004],[-0.062,0.018],[-0.19,0.016],[-0.202,-0.002]], 0.034, poly, 0, R, 0.007); for(const x of [-0.09, -0.165]) add(C(0.0055, 0.03, 8), metal, x, -0.012, 0, R);
  for(const x of [-0.236]) A(rbox(0.006, 0.12, 0.04, 0.002), gunD, x, -0.084, 0, R); A(rbox(0.016, 0.128, 0.042, 0.006), rub, -0.247, -0.084, 0, R); for(let i=0;i<5;i++) A(rbox(0.003, 0.003, 0.043, 0.001), gunD, -0.2555, -0.13 + i*0.023, 0, R);
  A(rbox(0.026, 0.046, 0.036, 0.004), gunD, -0.036, -0.028, 0, R); add(C(0.006, 0.052, 10), metal, -0.036, -0.026, -0.018, R); for(const s of [-1,1]) add(C(0.006, 0.004, 10), blk, -0.12, -0.026, 0.0165*s, R).rotation.x = HZ;      // folding hinge
  // pistol grip, guard, trigger
  extrude([[-0.012,-0.04],[0.06,-0.04],[0.052,-0.07],[0.034,-0.158],[-0.01,-0.158],[-0.004,-0.11],[-0.004,-0.06]], 0.03, poly, 0, R, 0.006);
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.026, 0.0035, 0.002, 0.0008), gunD, 0.02 - i*0.004, -0.085 - i*0.016, 0.0165*s, R);
  A(rbox(0.062, 0.006, 0.012, 0.002), gunD, 0.08, -0.08, 0, R); A(rbox(0.006, 0.04, 0.012, 0.002), gunD, 0.108, -0.06, 0, R); A(rbox(0.005, 0.026, 0.007, 0.0015), metal, 0.076, -0.052, 0, R).rotation.z = 0.25;
  // aluminium chassis round a flat-sided action, bolt with a long down-turned handle, ten-round magazine
  extrude([[-0.03,-0.008],[-0.03,-0.046],[0.1,-0.05],[0.2,-0.05],[0.215,-0.036],[0.215,-0.008]], 0.036, tanM, 0, R, 0.005); add(C(0.0185, 0.25, 12), gun, 0.08, 0.004, 0, R).rotation.z = HZ; A(rbox(0.23, 0.02, 0.03, 0.003), gun, 0.085, 0.01, 0, R);
  add(C(0.0125, 0.06, 12), metal, -0.062, 0.004, 0, R).rotation.z = HZ; add(C(0.015, 0.016, 12), gunD, -0.088, 0.004, 0, R).rotation.z = HZ; A(rbox(0.075, 0.014, 0.004, 0.001), gunD, 0.125, 0.01, 0.0165, R);
  rod(R, V(-0.028, 0.0, 0.014), V(-0.02, -0.024, 0.052), 0.0055, metal, 8); add(cyl(0.011, 0.008, 0.026, 12), gunD, -0.0195, -0.029, 0.06, R).rotation.x = HZ - 0.5;
  extrude([[0.106,-0.046],[0.192,-0.046],[0.196,-0.122],[0.112,-0.126]], 0.028, gun, 0, R, 0.004); A(rbox(0.092, 0.008, 0.036, 0.002), gunD, 0.154, -0.126, 0, R);
  for(const s of [-1,1]){ for(const x of [0.128, 0.152, 0.176]) A(rbox(0.004, 0.056, 0.003, 0.001), gunD, x, -0.084, 0.0165*s, R); for(const x of [-0.014, 0.03, 0.09, 0.2]) add(C(0.0036, 0.003, 8), metal, x, -0.03, 0.0215*s, R).rotation.x = HZ; A(rbox(0.05, 0.012, 0.003, 0.001), tanD, 0.06, -0.022, 0.0205*s, R); }
  // long eight-sided fore-end with cooling slots and a full-length top rail
  { const g = add(new THREE.CylinderGeometry(0.0285, 0.0285, 0.36, 8), tanM, 0.39, -0.003, 0, R); g.rotation.set(Math.PI/8, 0, HZ); add(C(0.03, 0.01, 8), tanD, 0.215, -0.003, 0, R).rotation.set(Math.PI/8, 0, HZ); add(C(0.0295, 0.008, 8), tanD, 0.567, -0.003, 0, R).rotation.set(Math.PI/8, 0, HZ); }
  for(const s of [-1,1]) for(let i=0;i<8;i++){ A(rbox(0.026, 0.008, 0.003, 0.0012), blk, 0.25 + i*0.04, -0.003, 0.0265*s, R); A(rbox(0.026, 0.007, 0.003, 0.001), blk, 0.25 + i*0.04, -0.022, 0.0187*s, R).rotation.x = 0.78*s; }
  A(rbox(0.6, 0.01, 0.021, 0.002), gun, 0.27, 0.026, 0, R); for(let i=0;i<37;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, -0.02 + i*0.0158, 0.032, 0, R);
  // heavy fluted barrel with a two-chamber muzzle brake
  add(cyl(0.0118, 0.0135, 0.4, 16), gun, 0.77, 0, 0, R).rotation.z = -HZ; for(let i=0;i<8;i++) A(rbox(0.27, 0.0026, 0.0045, 0.001), blk, 0.735, 0.0122*Math.cos(i*45*D), 0.0122*Math.sin(i*45*D), R).rotation.x = i*45*D;
  add(C(0.0155, 0.012, 14), gunD, 0.958, 0, 0, R).rotation.z = HZ; add(C(0.0175, 0.066, 14), gunD, 0.993, 0, 0, R).rotation.z = HZ; for(const s of [-1,1]) for(const x of [0.976, 0.994, 1.012]) A(rbox(0.009, 0.02, 0.006, 0.001), blk, x, 0, 0.0158*s, R); add(C(0.0062, 0.002, 10), blk, 1.0265, 0, 0, R).rotation.z = HZ;
  // sand cloth wrapped round the barrel, a few loose strips
  for(const x of [0.63, 0.652, 0.676, 0.7]) add(C(0.0185, 0.024, 10), x > 0.66 ? tanD : wrap, x, 0.0, 0, R).rotation.set(0, 0.14, HZ);
  { const m = []; for(let i=0;i<12;i++){ const a = rnd()*6.28, d = V(0, Math.cos(a), Math.sin(a)); m.push(strip(d.clone().multiplyScalar(0.017).setX(0.625 + rnd()*0.09), V(-0.6, -0.7, 0).addScaledVector(d, 0.4), d, 0.05, 0.015)); } leaves(R, m); }
  // bipod folded forward under the fore-end
  A(rbox(0.04, 0.026, 0.05, 0.005), gunD, 0.5, -0.04, 0, R);
  for(const s of [-1,1]){ rod(R, V(0.5, -0.044, 0.02*s), V(0.68, -0.04, 0.022*s), 0.0068, gun, 8); rod(R, V(0.66, -0.0405, 0.022*s), V(0.73, -0.039, 0.0225*s), 0.0048, metal, 8); A(rbox(0.024, 0.017, 0.015, 0.004), rub, 0.737, -0.039, 0.0225*s, R); }
  A(rbox(0.014, 0.036, 0.05, 0.003), rub, 0.65, -0.022, 0, R);
  // long day scope in two tall rings (axis y = 0.082, on the eye line)
  for(const x of [0.02, 0.14]){ A(rbox(0.024, 0.032, 0.03, 0.003), gunD, x, 0.046, 0, R); add(C(0.0225, 0.022, 16), gun, x, 0.082, 0, R).rotation.z = HZ; for(const s of [-1,1]) add(C(0.0035, 0.004, 8), metal, x, 0.044, 0.0165*s, R).rotation.x = HZ; }
  add(C(0.0172, 0.27, 16), gunD, 0.075, 0.082, 0, R).rotation.z = HZ; A(rbox(0.042, 0.038, 0.038, 0.008), gunD, 0.08, 0.082, 0, R);
  add(lathe([[0,0],[0.0305,0],[0.0305,0.115],[0.029,0.12],[0.0172,0.165],[0,0.165]], 18), gunD, 0.365, 0.082, 0, R).rotation.z = HZ; add(C(0.0265, 0.002, 16), glassM, 0.3655, 0.082, 0, R).rotation.z = HZ;
  add(lathe([[0,0],[0.0225,0],[0.0225,0.045],[0.0172,0.06],[0,0.06]], 16), gunD, -0.062, 0.082, 0, R).rotation.z = -HZ; add(lathe([[0.012,0],[0.0232,0.002],[0.0215,0.022],[0.012,0.022]], 16), rub, -0.078, 0.082, 0, R).rotation.z = -HZ;
  for(const x of [0.25, 0.31, 0.358]) add(C(0.0316, 0.006, 18), gun, x, 0.082, 0, R).rotation.z = HZ;
  add(C(0.0155, 0.028, 14), gunD, 0.08, 0.112, 0, R); add(C(0.0165, 0.007, 14), metal, 0.08, 0.125, 0, R); add(C(0.0145, 0.024, 14), gunD, 0.08, 0.082, 0.03, R).rotation.x = HZ; add(C(0.012, 0.016, 14), gunD, 0.08, 0.082, -0.026, R).rotation.x = HZ;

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
  // SLING: body loop over the left shoulder / under the right arm, short straps out to the rifle
  // =====================================================================
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.118, 0.15, -0.075), V(0.107, 0.205, -0.085), V(0.074, 0.25, -0.095), V(0.0, 0.29, -0.095), V(-0.074, 0.25, -0.095), V(-0.112, 0.205, -0.08), V(-0.128, 0.15, -0.045), V(-0.132, 0.1, 0.01), V(-0.118, 0.07, 0.08), V(-0.078, 0.05, 0.15), V(0.0, 0.04, 0.188), V(0.072, 0.04, 0.156)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.03, 0.004, slingM, sc);
  const ladder = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
  strap(R, V(0.23, -0.03, -0.026), fL, 0.024, 0.004, slingM, V(0, 0.4, -1), 0.02);
  strap(R, V(-0.18, -0.135, 0), rL, 0.024, 0.004, slingM, V(0, 0, -1), 0.02);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
