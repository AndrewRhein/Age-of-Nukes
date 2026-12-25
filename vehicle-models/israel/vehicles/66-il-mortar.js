// Israeli mortar crewman: the infantryman's plain olive fatigues, dark olive vest and floppy mitznefet helmet cover, kneeling beside
// an emplaced Soltam 81 mm mortar (round ribbed baseplate, two-piece smooth tube) with a bomb in both hands, its tail in the
// muzzle; X95 slung across the back, open bomb crate beside. Shared jointed body; +X front (he faces the tube), +Y up, +Z his right (the mortar fires that way).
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
// emplaced mortar (root coordinates): ball socket on the baseplate, elevation, tube length
const MX = 0.66, MY = 0.075, MZ = -0.50, MEL = 55*D, MLEN = 1.15;
const GRIP = 0.215;                                          // where the hands hold the bomb, measured up from its tail
const TAILIN = 0.07;                                         // tail fins already inside the muzzle
const KNEEY = 0.098;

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
  // body attitude: KNEELING on the right knee, turned a little to his right and leaning in over the tube
  J.hips.rotation.set(0, -8*D, -6*D, 'YXZ');
  J.spine.rotation.set(0, -5*D, -6*D);
  J.chest.rotation.set(0, -8*D, -4*D);
  J.neck.rotation.set(0, -8*D, 2*D);
  J.head.rotation.set(0, -16*D, -4*D);
  J.l_clavicle.rotation.set(0, -14*D, 4*D);
  J.r_clavicle.rotation.set(0, 12*D, 4*D);
  // right shin on the ground behind him, toes tucked under; hips drop until the knee pad rests on the ground
  { const kp = V(0,0,0);
    for(let y = 0.66; y > 0.45; y -= 0.002){ J.hips.position.y = y; root.updateMatrixWorld(true);
      ik2(J.r_thigh, J.r_shin, V(-0.35, 0.192, 0.17), V(1, 0, 0.12), LTH, LSH, -1);
      J.r_shin.getWorldPosition(kp); if(kp.y <= KNEEY) break; } }
  setWQ(J.r_foot, qEuler(0, -6*D, -65*D, 'YXZ')); J.r_toes.rotation.z = 65*D;
  // left foot flat on the ground in front, knee up and turned out clear of the tube
  ik2(J.l_thigh, J.l_shin, V(0.22, 0.095, -0.20), V(1, 0, -0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 14*D, 0));
  root.updateMatrixWorld(true);
  // fingers wrapped round the 82 mm body of the bomb, thumbs lying along it
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index:[34, 46], middle:[36, 50], ring:[36, 50], pinky:[34, 46]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*30*D, 0, 48*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*28*D, 0, 0);
  }
  // bomb frame: x along its axis (tail at 0, nose up), y and z across it. The bomb lies on the bore axis.
  const u = V(0, Math.sin(MEL), Math.cos(MEL)), w = V(0, -Math.cos(MEL), Math.sin(MEL));
  const tail = V(MX, MY, MZ).addScaledVector(u, MLEN - TAILIN);
  const BW = new THREE.Matrix4().makeBasis(u, V(-1,0,0), w).setPosition(tail);
  // hand frame in bomb coordinates: thumb side up the axis, palm on the bomb, fingers reaching round the far side
  const handOnBomb = (s, ax) => new THREE.Matrix4().makeTranslation(ax, 0.060, s*0.060);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  const RH = handOnBomb(1, GRIP - 0.045), LH = handOnBomb(-1, GRIP + 0.045);
  BW.clone().multiply(RH).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -1, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const bomb = joint('bomb', 'r_hand', 0, 0, 0);
  RH.clone().invert().decompose(bomb.position, bomb.quaternion, sc);
  root.updateMatrixWorld(true);
  bomb.matrixWorld.clone().multiply(LH).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.1, -1, -0.75), LUA, LFA, 1);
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
  id:'il-mortar', name:'Israeli Mortar Crewman', nation:'Israel',
  role:'81 mm mortar crewman (Soltam 81 mm)',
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
  const uni = twill(11, '#5b5b3b', '#535335', '#616140', '#595939');                    // jacket and trousers
  const coy = paint(0x3f422c, sm()), coyD = paint(0x343724, sm()), web = paint(0x494c34, sm());   // dark olive vest, lids, webbing
  const od = paint(0x474a32, sm()), shirt = paint(0x3a3d29, sm());
  const skin = paint(0xb98660, sm({roughness:0.78})), skinD = paint(0x96664a, sm()), brow = M(0x241a13, sm());
  const glove = paint(0x3b3b31, sm()), gloveD = paint(0x27271f, sm());
  const bootM = paint(0x523829, sm()), bootD = paint(0x402c20, sm()), sole = M(0x241f1b, sm()), lace = M(0x3e3128, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const poly = M(0x2b2c2b, sm({roughness:0.75})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  for(const th of [-39, -13.5, 13.5, 39]) magPouch(th);
  // firing-table case across the chest, grenades right, canteen left, field dressing and tourniquet on the straps
  onF(rbox(0.024, 0.08, 0.13, 0.007), coy, 0, 0.092, 0.012); onF(rbox(0.028, 0.024, 0.134, 0.005), coyD, 0, 0.124, 0.013); onF(rbox(0.004, 0.034, 0.018, 0.002), web, 0, 0.106, 0.0285);
  for(const th of [64, 78]) pouch(onS, th, -0.066, 0.082, 0.05, 0.05);
  pouch(onS, -76, -0.058, 0.12, 0.115, 0.066); onS(rbox(0.004, 0.09, 0.02, 0.002), web, -88, -0.07, 0.066); onS(C(0.016, 0.018, 12), blk, -76, 0.012, 0.034);
  A(rbox(0.02, 0.066, 0.028, 0.006), blk, 0.138, 0.182, 0.13, CH).rotation.z = -0.5;
  A(rbox(0.022, 0.05, 0.04, 0.008), paint(0x5c5a42, sm()), 0.146, 0.176, -0.12, CH).rotation.z = -0.4; for(const y of [-0.014, 0.014]) A(rbox(0.026, 0.006, 0.044, 0.002), coyD, 0.146 - y*0.4, 0.176 + y, -0.12, CH).rotation.z = -0.4;
  // radio on the back left with a short whip, cable to the push-to-talk box on the left strap
  onS(rbox(0.055, 0.12, 0.075, 0.01), coy, -126, -0.045, 0.03); { const q = onS(rbox(0.042, 0.06, 0.062, 0.006), gunD, -126, 0.03, 0.032), g = new THREE.Group(); CH.add(g); g.position.copy(q.position); g.rotation.copy(q.rotation);
    for(const z of [0.016, -0.012]) add(C(0.0075, 0.016, 10), blk, 0, 0.036, z, g); rod(g, V(0, 0.03, 0.002), V(-0.02, 0.16, 0.016), 0.0032, blk, 6, 0.002); }
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.3, -0.116), V(0.1, 0.25, -0.112), V(0.142, 0.165, -0.105)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  pouch(onS, 130, -0.066, 0.1, 0.075, 0.055);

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
    A(ell(0.004, 0.0052, 0.0052, 10, 8), M(0x3b2c1f, sm({roughness:0.3})), 0.1015, 0.081, 0.030*s, HD);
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
  { const st = paint(0x2a211c, sm({roughness:0.95})); A(ell(0.0735, 0.05, 0.0665, 18, 10), st, 0.0245, 0.006, 0, HD); A(ell(0.027, 0.021, 0.0315, 12, 8), st, 0.0805, -0.006, 0, HD); }   // short beard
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
  mitznefet(HD, {seed:88, cloth:31});

  // radio headset under the helmet edge, boom microphone on the left
  for(const s of [-1,1]){ A(ell(0.032, 0.038, 0.018, 14, 10), coyD, -0.006, 0.058, 0.092*s, HD); A(ell(0.026, 0.031, 0.012, 12, 8), blk, -0.006, 0.058, 0.104*s, HD); }
  A(tube([V(0.008, 0.04, -0.106), V(0.05, 0.016, -0.098), V(0.09, 0.012, -0.06), V(0.106, 0.014, -0.032)], 0.0028, 14, 5), blk, 0, 0, 0, HD);
  A(ell(0.009, 0.0075, 0.013, 8, 6), blk, 0.108, 0.014, -0.028, HD);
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

  // =====================================================================
  // MORTAR BOMB (81 mm, ten-finned), held in both hands. bomb coords: x along the axis, tail at 0
  // =====================================================================
  const place = (geo, mat, x, B) => { const m = add(geo, mat, x, 0, 0, B); m.rotation.z = -Math.PI/2; return m; };
  const shellM = paint(0x4a4e41, sm()), alu = M(0x686a64, sm({roughness:0.6})), blackM = M(0x23241f, sm()), chalk = M(0xc9c6b6, sm());
  const bombMeshes = (B) => {
    place(lathe([[0,0.10],[0.0155,0.102],[0.0225,0.125],[0.033,0.17],[0.0395,0.215],[0.041,0.248],[0.0405,0.275],[0.036,0.318],[0.0285,0.352],[0.021,0.372],[0,0.374]], 20), shellM, 0, B);
    for(const x of [0.236, 0.244, 0.252, 0.260]) place(C(0.0418, 0.0035, 20), metal, x, B);                    // gas-check grooves
    place(lathe([[0,0.371],[0.0205,0.372],[0.0205,0.383],[0.0165,0.387],[0.0155,0.405],[0.0105,0.417],[0,0.419]], 14), alu, 0, B);   // point fuze with cap
    place(C(0.0315, 0.006, 18), blackM, 0.341, B); place(C(0.0128, 0.1, 12), shellM, 0.054, B); place(C(0.0165, 0.01, 12), metal, 0.005, B);
    for(let i=0;i<10;i++){ const g = new THREE.BoxGeometry(0.046, 0.025, 0.0025); g.translate(0.028, 0.0265, 0); g.rotateX(i*Math.PI/5); add(g, shellM, 0, 0, 0, B); }
    for(let i=0;i<2;i++){ const c = add(new THREE.TorusGeometry(0.0195, 0.0075, 6, 16), paint(0xb9ad8a, sm()), 0.067 + i*0.016, 0, 0, B); c.rotation.y = Math.PI/2; } };   // charge bags
  bombMeshes(J.bomb);

  // =====================================================================
  // Soltam 81 mm on the ground (root coordinates; it is ground gear, not part of the skeleton)
  // =====================================================================
  const mort = paint(0x525c3a, sm()), mortD = paint(0x3f4730, sm());
  const u = V(0, Math.sin(MEL), Math.cos(MEL)), up = V(0, Math.cos(MEL), -Math.sin(MEL)), base = V(MX, MY, MZ);
  const at = (d, x=0, h=0) => base.clone().addScaledVector(u, d).add(V(x, 0, 0)).addScaledVector(up, h);
  const seg = (d0, d1, r, mat, n=20, r2) => rod(root, at(d0), at(d1), r, mat, n, r2);
  const tilt = Math.PI/2 - MEL;
  // baseplate: round dish with a rolled rim, six deep webs running up to the socket, two carrying loops
  const bp = new THREE.Group(); root.add(bp); bp.position.set(MX, 0, MZ);
  const ring = r => { const o = []; for(let i=0;i<36;i++){ const a = i/36*Math.PI*2; o.push([r*Math.cos(a), r*Math.sin(a)]); } return o; };
  plate(ring(0.236), 0.0, 0.012, mortD, bp, 0.004); plate(ring(0.212), 0.01, 0.024, mort, bp, 0.006); A(tube(ring(0.236).map(([x, z]) => V(x, 0.021, z)), 0.0088, 72, 6, true), mort, 0, 0, 0, bp);
  add(new THREE.TorusGeometry(0.14, 0.0045, 5, 32), mortD, 0, 0.0245, 0, bp).rotation.x = Math.PI/2;
  for(let i=0;i<6;i++){ const g = new THREE.Group(); bp.add(g); g.rotation.y = -Math.PI/2 + i*Math.PI/3;
    extrude([[0.036,0.02],[0.226,0.018],[0.226,0.034],[0.085,0.066],[0.036,0.074]], 0.01, mortD, 0, g, 0.002); const q = new THREE.Group(); bp.add(q); q.rotation.y = g.rotation.y + Math.PI/6; add(C(0.017, 0.004, 12), blackM, 0.178, 0.0245, 0, q);
    if(i % 3 === 1) A(new THREE.TorusGeometry(0.034, 0.0055, 6, 14, Math.PI), metal, 0.2, 0.024, 0, q).rotation.set(0, Math.PI/2, 0); }
  add(C(0.06, 0.034, 18, 0.046), mortD, 0, 0.057, 0, bp); add(C(0.049, 0.008, 18), metal, 0, 0.076, 0, bp);          // socket cup and lock ring
  rod(bp, V(0.04, 0.072, 0.02), V(0.086, 0.078, 0.045), 0.0055, metal, 8);                                         // lock lever
  add(new THREE.SphereGeometry(0.032, 16, 12), metal, MX, MY, MZ);                       // breech ball
  // tube: breech piece, smooth drawn barrel, muzzle ring (open bore)
  seg(0.01, 0.05, 0.03, gunD, 18, 0.046); seg(0.045, 0.125, 0.0535, mortD); for(const d of [0.058, 0.108]) seg(d, d + 0.007, 0.0555, gun);
  seg(0.12, 0.62, 0.0472, mort, 24);
  { const g = new THREE.LatheGeometry([[0.0412,0.6],[0.0472,0.6],[0.0472,MLEN-0.022],[0.0505,MLEN-0.018],[0.0505,MLEN],[0.0412,MLEN],[0.0412,0.6]].map(p => new THREE.Vector2(p[0], p[1])), 24);
    const m = add(g, mort, base.x, base.y, base.z); m.quaternion.setFromUnitVectors(V(0,1,0), u); }
  seg(0.6, 0.61, 0.042, gunD);                                                          // dark floor inside the bore
  // the two halves of the tube screw together in a knurled collar; plain rounded muzzle bead
  { const ring2 = (d, h, r, mat) => { const m = add(new THREE.LatheGeometry([[0.044, -h/2],[r-0.002, -h/2],[r, -h/2+0.003],[r, h/2-0.003],[r-0.002, h/2],[0.044, h/2]].map(p => new THREE.Vector2(p[0], p[1])), 24), mat, 0, 0, 0); m.position.copy(at(d)); m.quaternion.setFromUnitVectors(V(0,1,0), u); };
    ring2(0.545, 0.062, 0.0535, mortD); for(const d of [0.522, 0.534, 0.546, 0.558, 0.57]) ring2(d, 0.004, 0.0548, gun); ring2(MLEN - 0.05, 0.012, 0.0515, mortD); ring2(MLEN - 0.012, 0.02, 0.0535, mortD); }
  seg(0.93, 0.936, 0.0482, chalk); seg(0.965, 0.988, 0.0486, team);                       // aiming band, team-colour band
  strap(root, at(0.84, 0, 0.0472), at(1.03, 0, 0.0472), 0.004, 0.002, chalk, up);          // sighting line
  // bipod collar with hinge bolt, twin shock absorbers, traversing yoke
  const CD = 0.70;
  seg(CD - 0.028, CD + 0.028, 0.0565, mortD); for(const e of [-0.024, 0.024]) seg(CD + e - 0.004, CD + e + 0.004, 0.06, mort);
  { const c = at(CD, 0.066, 0), b = A(rbox(0.026, 0.044, 0.034, 0.004), mortD, c.x, c.y, c.z); b.rotation.x = tilt;
    rod(root, at(CD, 0.068, -0.03), at(CD, 0.068, 0.05), 0.0058, metal, 8); rod(root, at(CD, 0.045, 0.05), at(CD, 0.091, 0.05), 0.0048, metal, 8); }   // clamp wing nut
  for(const s of [-1,1]){ rod(root, at(CD - 0.17, 0.033*s, -0.074), at(CD + 0.012, 0.033*s, -0.074), 0.0165, mort, 14); rod(root, at(CD + 0.012, 0.033*s, -0.074), at(CD + 0.05, 0.033*s, -0.074), 0.009, metal, 10);
    rod(root, at(CD - 0.182, 0.033*s, -0.074), at(CD - 0.168, 0.033*s, -0.074), 0.0185, mortD, 14); rod(root, at(CD, 0.033*s, -0.074), at(CD + 0.014, 0.033*s, -0.074), 0.0185, mortD, 14); }
  { const c = at(CD, 0, -0.064), b = A(rbox(0.098, 0.026, 0.05, 0.005), mortD, c.x, c.y, c.z); b.rotation.x = tilt; }
  const yk = at(CD - 0.05, 0, -0.108);                                                  // yoke centre under the tube
  { const b = A(rbox(0.12, 0.034, 0.036, 0.006), mort, yk.x, yk.y, yk.z); b.rotation.x = tilt; rod(root, at(CD - 0.04, 0, -0.06), yk, 0.016, mortD, 10); }
  rod(root, yk.clone().add(V(-0.12, 0, 0)), yk.clone().add(V(0.11, 0, 0)), 0.0105, metal, 10); rod(root, yk.clone().add(V(-0.13, 0, 0)), yk.clone().add(V(-0.06, 0, 0)), 0.017, mortD, 12);   // traversing screw and housing
  const crank = (c, axis, r) => { const g = new THREE.Group(); root.add(g); g.position.copy(c); g.quaternion.setFromUnitVectors(V(0,1,0), axis);
    add(C(0.013, 0.02, 12), gun, 0, 0, 0, g); A(rbox(r + 0.012, 0.007, 0.014, 0.002), gun, r*0.5, 0.004, 0, g); rod(g, V(r, 0, 0), V(r, 0.042, 0), 0.0068, blk, 10); };
  crank(yk.clone().add(V(0.118, 0, 0)), V(1,0,0), 0.045);
  // elevating screw from the yoke down into its housing between the legs, crank at the back
  const pv = V(MX, 0.36, 0.13);
  rod(root, yk, yk.clone().lerp(pv, 0.55), 0.0125, metal, 12); rod(root, yk.clone().lerp(pv, 0.42), pv, 0.021, mort, 14);
  for(const t of [0.42, 0.9]) rod(root, yk.clone().lerp(pv, t), yk.clone().lerp(pv, t + 0.09), 0.0245, mortD, 14);
  A(rbox(0.082, 0.044, 0.045, 0.008), mortD, pv.x, pv.y, pv.z);
  { const g0 = yk.clone().lerp(pv, 0.8); rod(root, g0, g0.clone().add(V(-0.045, 0, 0)), 0.013, gun, 12); crank(g0.clone().add(V(-0.05, 0, 0)), V(-1,0,0), 0.042); }
  // two plain tube legs with cross-levelling collar, spiked feet and a chain between them
  const mids = [];
  for(const s of [-1,1]){
    const a = pv.clone().add(V(0.03*s, -0.008, 0)), f = V(MX + 0.25*s, 0.02, 0.27), m = a.clone().lerp(f, 0.6); mids.push(m);
    rod(root, a, f, 0.0135, mort, 12); rod(root, a.clone().lerp(f, 0.57), a.clone().lerp(f, 0.63), 0.0175, mortD, 12);
    rod(root, a.clone().lerp(f, 0.9), a.clone().lerp(f, 0.985), 0.0165, gun, 12);
    add(C(0.036, 0.007, 16), mortD, f.x, 0.0125, f.z); add(C(0.004, 0.012, 8, 0.011), gun, f.x, 0.006, f.z); add(C(0.015, 0.016, 10), gun, f.x, 0.022, f.z);
    add(C(0.021, 0.028, 12), gun, a.x, a.y, a.z).rotation.x = Math.PI/2;
  }
  for(let i=0;i<13;i++){ const t = (i + 0.5)/13, p0 = mids[0].clone().lerp(mids[1], t); p0.y -= 0.06*4*t*(1-t);
    const l = add(new THREE.TorusGeometry(0.0102, 0.0024, 5, 10), metal, p0.x, p0.y, p0.z); l.scale.set(1.35, 1, 1); l.rotation.x = i % 2 ? Math.PI/2 : 0; }
  { const q = pv.clone().add(V(0.03, -0.008, 0)).lerp(V(MX + 0.25, 0.02, 0.27), 0.3), k = yk.clone().add(V(0.05, -0.01, 0));        // levelling turnbuckle
    rod(root, k, q, 0.0058, metal, 8); rod(root, k.clone().lerp(q, 0.35), k.clone().lerp(q, 0.7), 0.0125, mortD, 12); add(new THREE.SphereGeometry(0.017, 10, 8), gun, q.x, q.y, q.z); }
  // elbow sight on the yoke, gunner's side
  { const g = new THREE.Group(); root.add(g); g.position.copy(yk).add(V(-0.052, 0.0, 0.0)); g.scale.x = -1;
    A(rbox(0.05, 0.018, 0.024, 0.003), gun, 0.03, 0.02, 0.012, g); rod(g, V(0.052, 0.015, 0.012), V(0.052, 0.1, 0.012), 0.009, gun, 10);
    add(C(0.034, 0.03, 18), gunD, 0.052, 0.112, 0.012, g); add(C(0.035, 0.004, 18), chalk, 0.052, 0.117, 0.012, g);
    rod(g, V(0.052, 0.12, 0.012), V(0.052, 0.21, 0.012), 0.0145, gun, 14); A(rbox(0.036, 0.04, 0.036, 0.006), gunD, 0.052, 0.215, 0.012, g);
    rod(g, V(0.052, 0.215, 0.012), V(0.052, 0.222, 0.075), 0.0135, gun, 14); rod(g, V(0.052, 0.222, 0.073), V(0.052, 0.2225, 0.079), 0.0125, glassM, 14);
    rod(g, V(0.052, 0.15, 0.0), V(0.052, 0.158, -0.05), 0.012, gun, 12); rod(g, V(0.052, 0.158, -0.048), V(0.052, 0.161, -0.066), 0.0165, rub, 14);
    rod(g, V(0.085, 0.112, 0.012), V(0.105, 0.112, 0.012), 0.012, gun, 12); }

  // =====================================================================
  // BOMB CRATE: olive steel box with the lid laid open, four bombs lying nose to tail in cradles; one packing tube beside it
  // =====================================================================
  { const bx = paint(0x46472f, sm()), bxD = paint(0x383925, sm()), raw = paint(0x6b5d40, sm()), inn = paint(0x37382a, sm()), fib = M(0x2b2c28, sm({roughness:0.75})), cs = new THREE.Group(); root.add(cs); cs.position.set(MX - 0.06, 0, MZ - 0.44); const L = 0.52, W = 0.27, HH = 0.17;
    for(const x of [-0.18, 0.18]) A(rbox(0.045, 0.022, W + 0.01, 0.004), raw, x, 0.011, 0, cs);
    A(rbox(L, 0.012, W, 0.003), bx, 0, 0.027, 0, cs); for(const s of [-1,1]){ A(rbox(L, HH, 0.01, 0.003), bx, 0, 0.022 + HH/2, s*(W/2 - 0.005), cs); A(rbox(0.01, HH, W, 0.003), bx, s*(L/2 - 0.005), 0.022 + HH/2, 0, cs);
      for(const y of [0.05, 0.16]) A(rbox(L + 0.006, 0.014, 0.006, 0.002), bxD, 0, y, s*(W/2 + 0.001), cs); for(const x of [-0.17, 0.17]) A(rbox(0.02, HH - 0.01, 0.006, 0.002), bxD, x, 0.022 + HH/2, s*(W/2 + 0.002), cs);
      A(tube([V(s*(L/2 + 0.002), 0.13, -0.05), V(s*(L/2 + 0.03), 0.105, -0.045), V(s*(L/2 + 0.034), 0.1, 0), V(s*(L/2 + 0.03), 0.105, 0.045), V(s*(L/2 + 0.002), 0.13, 0.05)], 0.0055, 16, 6), metal, 0, 0, 0, cs);      // rope-thick steel handles
      A(rbox(0.024, 0.034, 0.008, 0.002), metal, s*0.12, 0.165, W/2 + 0.006, cs); }
    A(rbox(0.13, 0.05, 0.003, 0.001), chalk, 0, 0.105, W/2 + 0.0015, cs); for(let i=0;i<2;i++) A(rbox(0.1 - i*0.03, 0.007, 0.003, 0.0008), blk, 0, 0.115 - i*0.018, W/2 + 0.003, cs);                                              // stencil panel
    A(rbox(L - 0.02, 0.105, W - 0.02, 0.003), inn, 0, 0.083, 0, cs); for(const x of [-0.13, 0.13]) A(rbox(0.03, 0.03, W - 0.022, 0.004), raw, x, 0.142, 0, cs);
    for(let i=0;i<3;i++){ const b = new THREE.Group(); cs.add(b); b.position.set(i % 2 ? 0.205 : -0.205, 0.178, (i-1)*0.0835); if(i % 2) b.rotation.y = Math.PI; bombMeshes(b); }
    // lid leaning back on its hinges against the far side
    { const ld = new THREE.Group(); cs.add(ld); ld.position.set(0, 0.022 + HH - 0.006, -W/2 - 0.004); ld.rotation.x = -1.15; A(rbox(L + 0.012, W + 0.008, 0.012, 0.004), bx, 0, (W + 0.008)/2 - 0.012, 0, ld); for(const x of [-0.17, 0.17]){ A(rbox(0.03, W - 0.03, 0.008, 0.002), raw, x, W/2 - 0.01, 0.009, ld); A(rbox(0.05, 0.02, 0.018, 0.003), metal, x, -0.004, -0.002, ld); }
      A(rbox(L + 0.012, 0.024, 0.02, 0.003), bxD, 0, W - 0.012, 0.004, ld); }
    add(C(0.0515, 0.46, 18), fib, 0.0, 0.0535, 0.215, cs).rotation.z = Math.PI/2; for(const x of [-0.23, 0.23]){ add(C(0.0535, 0.05, 18), od, x, 0.0535, 0.215, cs).rotation.z = Math.PI/2; add(C(0.038, 0.054, 16), blackM, x, 0.0535, 0.215, cs).rotation.z = Math.PI/2; } A(rbox(0.12, 0.003, 0.03, 0.001), chalk, 0, 0.1045, 0.215, cs); }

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
  // X95, 0.64 m, slung across the back
  // =====================================================================
  const R = new THREE.Group(), HZ = Math.PI/2; CH.add(R);
  R.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0.80, -0.60), V(0, 0.60, 0.80), V(1, 0, 0)));   // right side of the gun against the back plate
  R.position.set(-0.238, 0.085, 0.01);
  // one-piece polymer body: deep butt behind the magazine, slim waist over the grip, square forend
  extrude([[-0.292,0.034],[-0.278,0.043],[-0.12,0.046],[0.215,0.044],[0.236,0.03],[0.24,-0.028],[0.222,-0.043],[0.128,-0.045],[0.108,-0.058],[0.02,-0.056],[-0.092,-0.058],[-0.108,-0.088],[-0.212,-0.09],[-0.222,-0.07],[-0.238,-0.074],[-0.262,-0.116],[-0.292,-0.122]], 0.042, poly, 0, R, 0.006);
  A(rbox(0.014, 0.162, 0.046, 0.006), rub, -0.297, -0.041, 0, R); for(let i=0;i<6;i++) A(rbox(0.004, 0.004, 0.047, 0.001), gunD, -0.3035, -0.105 + i*0.026, 0, R);
  for(const s of [-1,1]){
    extrude([[-0.27,0.028],[-0.1,0.032],[-0.085,-0.01],[-0.1,-0.046],[-0.215,-0.05],[-0.245,-0.068],[-0.268,-0.066]], 0.006, gunD, 0.0215*s, R, 0.002);        // cheek and action cover
    A(rbox(0.056, 0.02, 0.004, 0.0015), s > 0 ? gun : poly, -0.165, 0.012, 0.0255*s, R); A(rbox(0.064, 0.004, 0.006, 0.001), poly, -0.165, 0.025, 0.026*s, R);  // ejection port, blanked on the left
    if(s > 0) A(rbox(0.05, 0.012, 0.003, 0.001), metal, -0.165, 0.011, 0.0275, R);
    A(rbox(0.05, 0.004, 0.003, 0.001), poly, -0.22, -0.02, 0.0255*s, R).rotation.z = 0.25; A(rbox(0.05, 0.004, 0.003, 0.001), poly, -0.22, -0.034, 0.0255*s, R).rotation.z = 0.25;
    // waist panel, take-down pins, safety lever, magazine button
    extrude([[-0.066,0.03],[0.06,0.03],[0.078,0.008],[0.06,-0.042],[-0.05,-0.046],[-0.07,-0.02]], 0.005, gunD, 0.0205*s, R, 0.0015);
    for(const [x, y] of [[-0.052, 0.02], [0.056, 0.018], [-0.1, -0.05], [-0.274, -0.02]]) add(C(0.0045, 0.004, 8), metal, x, y, 0.0245*s, R).rotation.x = HZ;
    add(C(0.0075, 0.005, 10), blk, 0.03, -0.034, 0.024*s, R).rotation.x = HZ; A(rbox(0.026, 0.006, 0.004, 0.001), metal, 0.041, -0.031, 0.0265*s, R).rotation.z = 0.25; add(C(0.006, 0.005, 10), blk, 0.082, -0.036, 0.0225*s, R).rotation.x = HZ;
    // forend: ribbed grip panel over a short rail, cooling slots
    A(rbox(0.09, 0.05, 0.007, 0.003), gunD, 0.166, -0.006, 0.0215*s, R); for(let i=0;i<8;i++) A(rbox(0.005, 0.044, 0.004, 0.001), poly, 0.13 + i*0.0103, -0.006, 0.026*s, R);
    for(let i=0;i<4;i++) A(rbox(0.013, 0.006, 0.003, 0.001), blk, 0.13 + i*0.024, 0.031, 0.0215*s, R);
    A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.2, -0.026, 0.03*s, R); A(rbox(0.013, 0.01, 0.012, 0.002), blk, 0.2, -0.016, 0.024*s, R);
  }
  add(C(0.009, 0.014, 10), metal, -0.262, -0.02, -0.03, R).rotation.x = HZ;                                                                                   // rear sling button
  // cocking handle in its slot on the left of the forend
  A(rbox(0.12, 0.007, 0.003, 0.001), blk, 0.07, 0.036, -0.0215, R); A(rbox(0.016, 0.014, 0.02, 0.003), gunD, 0.112, 0.036, -0.031, R); add(C(0.0065, 0.024, 8), poly, 0.114, 0.036, -0.045, R).rotation.x = HZ;
  // STANAG magazine behind the grip, second one clipped beside it
  for(const [z, dy] of [[0, 0], [-0.03, -0.012]]){ extrude([[-0.198,-0.08],[-0.126,-0.08],[-0.122,-0.13],[-0.108,-0.182],[-0.092,-0.224],[-0.156,-0.24],[-0.176,-0.19],[-0.192,-0.13]].map(([x, y]) => [x, y + dy]), 0.023, gun, z, R, 0.003);
    A(rbox(0.07, 0.01, 0.027, 0.003), poly, -0.126, -0.236 + dy, z, R).rotation.z = -0.24; for(const s of [-1,1]) A(rbox(0.005, 0.12, 0.002, 0.0008), gunD, -0.148, -0.15 + dy, z + 0.0117*s, R).rotation.z = 0.16; }
  A(rbox(0.076, 0.026, 0.06, 0.004), blk, -0.148, -0.158, -0.015, R).rotation.z = 0.12;
  // pistol grip, trigger guard and trigger
  extrude([[0.02,-0.052],[0.068,-0.052],[0.058,-0.08],[0.042,-0.165],[-0.006,-0.165],[0.0,-0.12],[0.008,-0.08]], 0.032, poly, 0, R, 0.006);
  for(const s of [-1,1]) for(let i=0;i<5;i++) A(rbox(0.028, 0.0035, 0.002, 0.0008), gunD, 0.03 - i*0.0036, -0.09 - i*0.014, 0.0165*s, R);
  A(rbox(0.058, 0.006, 0.014, 0.002), poly, 0.086, -0.092, 0, R); A(rbox(0.007, 0.04, 0.014, 0.002), poly, 0.116, -0.074, 0, R).rotation.z = 0.12; A(rbox(0.004, 0.024, 0.007, 0.0015), blk, 0.078, -0.07, 0, R).rotation.z = 0.2;
  // full-length top rail, folded sights
  A(rbox(0.32, 0.01, 0.021, 0.002), gun, 0.07, 0.048, 0, R); for(let i=0;i<20;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, -0.08 + i*0.0155, 0.054, 0, R);
  A(rbox(0.034, 0.01, 0.018, 0.003), blk, -0.07, 0.06, 0, R); A(rbox(0.034, 0.01, 0.018, 0.003), blk, 0.205, 0.06, 0, R);
  // barrel, gas block nose, bird-cage flash hider
  add(C(0.0092, 0.07, 12), gun, 0.265, 0, 0, R).rotation.z = HZ; add(C(0.014, 0.014, 14), gunD, 0.243, 0, 0, R).rotation.z = HZ; add(C(0.006, 0.016, 8), gunD, 0.244, 0.022, 0, R).rotation.z = HZ;
  add(C(0.0118, 0.04, 14), gunD, 0.317, 0, 0, R).rotation.z = HZ; add(C(0.0128, 0.006, 14), gun, 0.294, 0, 0, R).rotation.z = HZ;
  for(let i=0;i<5;i++) A(rbox(0.024, 0.0035, 0.0035, 0.001), blk, 0.32, 0.0112*Math.cos(i*72*D), 0.0112*Math.sin(i*72*D), R); add(C(0.0045, 0.002, 8), blk, 0.3375, 0, 0, R).rotation.z = HZ;
  // box red-dot sight: solid base with side knob, tall window in a rounded frame, light-gathering strip on top
  A(rbox(0.09, 0.012, 0.03, 0.003), gunD, 0.045, 0.062, 0, R); for(const x of [0.02, 0.068]) add(C(0.006, 0.012, 8), metal, x, 0.062, 0.02, R).rotation.x = HZ;
  A(rbox(0.092, 0.024, 0.036, 0.005), gun, 0.045, 0.078, 0, R); A(rbox(0.05, 0.004, 0.014, 0.001), M(0x6b3a2c, sm({roughness:0.3})), 0.03, 0.0905, 0, R);
  { const s = new THREE.Shape(); const rr = (p, w, h, c) => { p.moveTo(-w+c, -h); p.lineTo(w-c, -h); p.lineTo(w, -h+c); p.lineTo(w, h-c); p.lineTo(w-c, h); p.lineTo(-w+c, h); p.lineTo(-w, h-c); p.lineTo(-w, -h+c); p.lineTo(-w+c, -h); };
    rr(s, 0.025, 0.026, 0.008); const h = new THREE.Path(); rr(h, 0.0195, 0.0205, 0.006); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {depth:0.022, bevelEnabled:false}); g.rotateY(HZ); A(g, gun, 0.066, 0.106, 0, R); A(rbox(0.002, 0.041, 0.039, 0.0005), M(0x47606a, sm({roughness:0.12})), 0.082, 0.106, 0, R).rotation.z = 0.12; }
  add(C(0.0085, 0.01, 10), gunD, 0.022, 0.08, 0.022, R).rotation.x = HZ;
  {
    const sc = V(0, 0.12, 0);
    R.updateMatrix(); const r0 = V(0.2, -0.02, 0.0).applyMatrix4(R.matrix), r1 = V(-0.262, -0.02, 0.0).applyMatrix4(R.matrix);
    const k = v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y));
    strapPath(CH, [r0, k(V(-0.10, 0.285, -0.10)), k(V(0.0, 0.31, -0.108)), k(V(0.12, 0.25, -0.1)), k(V(0.176, 0.17, -0.07)), k(V(0.194, 0.12, -0.01)), k(V(0.186, 0.09, 0.07)), k(V(0.125, 0.08, 0.155)), k(V(0.0, 0.075, 0.186)), k(V(-0.10, 0.065, 0.166)), k(V(-0.165, 0.03, 0.115)), r1], 0.03, 0.004, od, sc);
  }

  // =====================================================================
  // Re-express every mesh with world-aligned local axes (same vertices, same parent bone), so bounding boxes
  // are tight and the viewer seats the crewman and the mortar exactly on the ground.
  // =====================================================================
  {
    root.updateMatrixWorld(true);
    const list = []; root.traverse(o => { if(o.isMesh) list.push(o); });
    const inv = new THREE.Matrix4(), rot = new THREE.Matrix4(), qw = new THREE.Quaternion();
    for(const m of list){
      const g = m.geometry.clone(); m.updateMatrix(); g.applyMatrix4(m.matrix);
      m.parent.getWorldQuaternion(qw); rot.makeRotationFromQuaternion(qw); g.applyMatrix4(rot);
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.scale.set(1,1,1); m.quaternion.copy(qw).invert();
    }
    root.updateMatrixWorld(true);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
