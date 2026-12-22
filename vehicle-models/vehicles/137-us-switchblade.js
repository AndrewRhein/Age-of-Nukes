// US loitering-munition operator: kneeling, tube launcher on its bipod in front, control unit in both hands.
// A jointed figure (THREE.Group bones, origins on the joint centres). Axes: +X front, +Y up, +Z her right.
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
const HIPY = 0.502, RANK = 0.187;                             // hip height, right (kneeling) ankle height
const GRZ = 0.147, GRX = -0.5;                               // controller side grips: distance from centre, cant
const TUBE = {x:0.50, y:0.062, z:0.40, el:46};               // launch tube breech position and elevation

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
  // body attitude: down on the right knee, bent over the controller, eyes on the screen
  J.hips.position.set(0, HIPY, 0);
  J.hips.rotation.set(0, 0, -5*D);
  J.spine.rotation.set(0, 2*D, -6*D);
  J.chest.rotation.set(0, -2*D, -5*D);
  J.neck.rotation.set(0, 0, -9*D);
  J.head.rotation.set(3*D, 0, -13*D);
  J.l_clavicle.rotation.set(0, -8*D, 0);
  J.r_clavicle.rotation.set(0, 8*D, 0);
  // legs: left foot planted, right knee and toes on the ground
  ik2(J.l_thigh, J.l_shin, V(0.31, 0.095, -0.155), V(1, 0.6, -0.22), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.20, RANK, 0.15), V(1, -0.8, 0.10), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -4*D, -62*D, 'YZX')); setWQ(J.r_toes, qEuler(0, -4*D, 0));
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [62, 74], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*40*D, 0, 14*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*48*D, 0, 0);
  }
  // hand frames: hand pose expressed in the coordinates of the thing it holds
  function handOn(gc, up, beta, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  // controller: screen faces -x, y runs up the screen, z to the operator's right; canted side grips
  const RHinC = handOn(V(0, 0, GRZ), V(GRX, 1, 0), 24*D, V(-0.002, -0.072, -0.031));
  const LHinC = handOn(V(0, 0, -GRZ), V(GRX, 1, 0), -24*D, V(-0.002, -0.072, 0.031));
  const CW = new THREE.Matrix4().compose(V(0.435, HIPY + 0.365, 0.0), qEuler(0, 0, -38*D), V(1,1,1));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  CW.clone().multiply(RHinC).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.35, -0.8, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const ctl = joint('controller', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinC).invert().decompose(ctl.position, ctl.quaternion, sc);
  root.updateMatrixWorld(true);
  ctl.matrixWorld.clone().multiply(LHinC).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.35, -0.8, -0.75), LUA, LFA, 1);
  setWQ(J.l_hand, rq);
  // the weapon: launch tube standing on the ground, front right (x along the tube, origin at the breech)
  joint('rifle', null, TUBE.x, TUBE.y, TUBE.z).rotation.set(0, 0, TUBE.el*D);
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
  id:'us-switchblade', nation:'United States', name:'US Switchblade Operator',
  role:'Loitering-munition operator with tube launcher and hand controller',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // own woodland-to-arid blend: soft overlapping patches in tan, sage and brown with thin twig strokes
  const uni = (() => { let s = 41*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.fillStyle = '#a99d74'; g.fillRect(0,0,n,n);
    const blob = (x, y, a, b, rot, c) => { for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.save(); g.translate(x+ox, y+oy); g.rotate(rot); g.scale(a, b);
      const gr = g.createRadialGradient(0,0,0.55,0,0,1); gr.addColorStop(0, c); gr.addColorStop(1, c+'00'); g.fillStyle = gr; g.fillRect(-1,-1,2,2); g.restore(); } };
    for(const [c, k, a] of [['#c8bc93', 16, 24], ['#6c7349', 26, 26], ['#86694a', 17, 20], ['#c8bc93', 10, 12], ['#59603d', 14, 13]])
      for(let i=0;i<k;i++){ const x = r()*n, y = r()*n, t = r()*3; for(let q=0;q<3;q++) blob(x+(r()-0.5)*a*1.5, y+(r()-0.5)*a*1.5, a*(0.5+r()*0.7), a*(0.3+r()*0.45), t+r()*0.6, c); }
    for(const [c, k] of [['#5a4936', 15], ['#d6cba6', 16]]){ for(let i=0;i<k;i++){ const x = r()*n, y = r()*n, t = 1.2+r()*0.9; blob(x, y, 11+r()*9, 2+r()*1.6, t, c); blob(x+3+r()*6, y-4+r()*8, 7+r()*7, 1.8+r(), t+(r()-0.5)*0.7, c); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = ['#8f8760']; return m; })();
  const coy = paint(0x9a8258, sm()), coyD = paint(0x7d6845, sm()), web = paint(0x857049, sm());
  const tanM = paint(0x9c8763, sm()), od = paint(0x56583e, sm());
  const skin = paint(0xd2a07e, sm({roughness:0.78})), skinD = paint(0xb27a5e, sm()), brow = M(0x5a3222, sm());
  const glove = paint(0x7f6d52, sm()), gloveD = paint(0x4d4538, sm());
  const bootM = paint(0x8b7253, sm()), bootD = paint(0x6c573f, sm()), sole = M(0x2f2a25, sm()), lace = M(0x6a5d48, sm());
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

  // ---------- plate carrier ----------
  const FA = [0.116, 0.176], FO = [0.150, 0.190];                // front panel inner/outer ellipse (x,z)
  const BA = [0.116, 0.176], BO = [0.142, 0.188];
  const pc1 = plate(crescent(FA[0], FA[1], FO[0], FO[1], -50, 50, 14), -0.118, 0.155, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.15, 0.205, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.118, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){ // cummerbund
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.098, -0.06]) plate(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.022, web, CH, 0.002); // MOLLE rows
    // team-colour segments along the side
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), -0.012, 0.03, team, CH, 0.002); }
    // shoulder strap over each shoulder, pad and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front MOLLE rows (visible above/between pouches)
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  function sheet(fn, nu, nv, mat, parent){ const pos = [], idx = [];
    for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++){ const p = fn(j/nu, i/nv); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nv;i++) for(let j=0;j<nu;j++){ const a = i*(nu+1)+j, b = a+1, c = a+nu+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return A(g, mat, 0, 0, 0, parent); }


  // front: two carbine magazine pouches (her left), flat utility pouch (right), admin pouch with chart window
  for(const zc of [-0.105, -0.038]){ const th = Math.asin(zc/FO[1])/D, P = (m, y, o) => onEll(m, FO[0], FO[1], th, y, o);
    P(A(rbox(0.03, 0.11, 0.06, 0.007), coy, 0, 0, 0, CH), -0.055, 0.012); P(A(rbox(0.036, 0.034, 0.064, 0.005), coyD, 0, 0, 0, CH), -0.008, 0.014);
    P(A(rbox(0.005, 0.034, 0.018, 0.002), web, 0, 0, 0, CH), -0.026, 0.033); P(add(C(0.005, 0.004, 8), blk, 0, 0, 0, CH), -0.036, 0.036).rotation.z = Math.PI/2; }
  { const th = Math.asin(0.07/FO[1])/D, P = (m, y, o) => onEll(m, FO[0], FO[1], th, y, o);
    P(A(rbox(0.04, 0.1, 0.12, 0.01), coy, 0, 0, 0, CH), -0.06, 0.012); P(A(rbox(0.044, 0.03, 0.124, 0.006), coyD, 0, 0, 0, CH), -0.012, 0.013);
    P(A(rbox(0.005, 0.03, 0.026, 0.002), web, 0, 0, 0, CH), -0.034, 0.036); P(A(rbox(0.004, 0.005, 0.1, 0.0015), coyD, 0, 0, 0, CH), -0.078, 0.032); }
  onEll(A(rbox(0.022, 0.085, 0.15, 0.007), coy, 0, 0, 0, CH), FO[0], FO[1], 0, 0.09, 0.01);
  onEll(A(rbox(0.004, 0.05, 0.11, 0.0015), tanM, 0, 0, 0, CH), FO[0], FO[1], 0, 0.08, 0.021);
  onEll(A(rbox(0.004, 0.006, 0.13, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.122, 0.021);
  // tourniquet, push-to-talk and headset lead on the shoulder straps
  A(rbox(0.018, 0.065, 0.028, 0.005), blk, 0.128, 0.178, 0.112, CH).rotation.z = -0.55; A(rbox(0.02, 0.012, 0.03, 0.003), mats.red, 0.130, 0.176, 0.112, CH).rotation.z = -0.55;
  A(rbox(0.016, 0.034, 0.03, 0.005), blk, 0.136, 0.165, -0.1, CH).rotation.z = -0.5; add(C(0.008, 0.006, 10), metal, 0.146, 0.171, -0.1, CH).rotation.z = -Math.PI/2 - 0.5;
  A(tube([V(0.134, 0.18, -0.1), V(0.085, 0.262, -0.105), V(0.0, 0.303, -0.1), V(-0.075, 0.268, -0.09), V(-0.13, 0.2, -0.08)], 0.004, 24, 5), blk, 0, 0, 0, CH);

  // ---------- launcher pack: frame, spare launch tube strapped upright on the left, data-link antennas ----------
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.205, 0.075, 0);
  const tubeP = paint(0x7a7a50, sm()), tubeD = paint(0x5c5d3d, sm());
  A(rbox(0.13, 0.36, 0.24, 0.028), coy, 0, 0, 0.02, PK); A(rbox(0.136, 0.055, 0.246, 0.02), coyD, -0.002, 0.165, 0.02, PK);
  A(rbox(0.045, 0.19, 0.17, 0.016), coy, -0.078, -0.05, 0.03, PK); A(rbox(0.05, 0.03, 0.174, 0.007), coyD, -0.079, 0.04, 0.03, PK);
  A(rbox(0.004, 0.006, 0.14, 0.002), coyD, -0.101, 0.0, 0.03, PK);
  for(const z of [-0.055, 0.115]){ A(rbox(0.006, 0.35, 0.02, 0.002), web, -0.066, 0, z, PK); A(rbox(0.012, 0.026, 0.028, 0.003), blk, -0.07, 0.09, z, PK); }
  for(const y of [-0.16, -0.12]) A(rbox(0.006, 0.02, 0.2, 0.002), web, -0.067, y, 0.02, PK);
  A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), web, 0.03, 0.19, 0.02, PK).rotation.y = Math.PI/2;
  // spare tube
  const sv = new THREE.Group(); PK.add(sv); sv.position.set(-0.03, 0.045, -0.147); sv.rotation.x = -0.05;
  A(C(0.047, 0.56, 20), tubeP, 0, 0, 0, sv);
  for(const y of [-0.285, 0.285]) { A(C(0.052, 0.03, 20), blk, 0, y, 0, sv); }
  for(const y of [-0.2, 0.21]) A(C(0.0495, 0.018, 20), tubeD, 0, y, 0, sv);
  A(C(0.0488, 0.05, 20), team, 0, 0.14, 0, sv);
  A(rbox(0.004, 0.09, 0.04, 0.001), tanM, -0.0465, 0.03, 0, sv);
  for(const y of [-0.12, 0.085]){ A(C(0.0505, 0.026, 20), web, 0, y, 0, sv); A(rbox(0.05, 0.026, 0.06, 0.004), web, 0.015, y, 0.045, sv); A(rbox(0.014, 0.03, 0.028, 0.003), blk, -0.052, y, 0, sv); }
  // two paddle antennas and a whip on a small bracket at the top right of the pack
  A(rbox(0.05, 0.03, 0.11, 0.005), gunD, -0.02, 0.2, 0.085, PK);
  for(const z of [0.05, 0.12]){ add(C(0.007, 0.03, 10), metal, -0.02, 0.225, z, PK); A(rbox(0.012, 0.15, 0.032, 0.005), blk, -0.02, 0.31, z, PK); }
  rod(PK, V(-0.02, 0.21, 0.085), V(-0.055, 0.5, 0.09), 0.003, blk, 6, 0.0018);

  // ---------- belt: canteen, pistol on the right hip, pouch ----------
  const BX = 0.124, BZ = 0.177, belt = (m, th, y, o) => onEll(m, BX, BZ, th, y, o);
  A(lathe([[0.16,0.045],[0.176,0.046],[0.178,0.05],[0.178,0.088],[0.176,0.092],[0.16,0.093]], 28).scale(0.7, 1, 1), web, -0.004, 0, 0, H);
  A(rbox(0.012, 0.042, 0.05, 0.004), blk, 0.124, 0.069, 0, H);
  const ho = new THREE.Group(); H.add(ho); belt(ho, 96, 0.03, 0.014); ho.rotation.x = 0.0;
  A(rbox(0.03, 0.15, 0.052, 0.007), tanM, 0.004, -0.03, 0, ho); A(rbox(0.024, 0.03, 0.05, 0.004), gunD, 0.004, 0.055, 0, ho); A(rbox(0.024, 0.075, 0.032, 0.006), gunD, 0.004, 0.075, -0.025, ho).rotation.x = -0.35;
  A(rbox(0.034, 0.014, 0.056, 0.003), web, 0.004, 0.028, 0, ho);
  belt(A(rbox(0.05, 0.1, 0.1, 0.014), coy, 0, 0, 0, H), 180, 0.03, 0.02); belt(A(rbox(0.054, 0.03, 0.104, 0.006), coyD, 0, 0, 0, H), 180, 0.066, 0.022);
  belt(A(rbox(0.05, 0.1, 0.08, 0.012), coy, 0, 0, 0, H), -118, 0.025, 0.022); belt(A(rbox(0.006, 0.028, 0.028, 0.003), mats.red, 0, 0, 0, H), -118, 0.02, 0.048); belt(A(rbox(0.054, 0.028, 0.084, 0.006), coyD, 0, 0, 0, H), -118, 0.064, 0.024);

  // =====================================================================
  // NECK and HEAD (woman, late twenties; auburn hair in a low bun)
  // =====================================================================
  const NK = J.neck, HD = J.head, hair = paint(0x5c2f1d, sm()), lip = paint(0xa85c4c, sm());
  A(lathe([[0,-0.04],[0.056,-0.035],[0.052,0.02],[0.05,0.07],[0.05,0.11],[0,0.125]], 18).scale(0.95, 1, 0.95), skin, 0, 0, 0, NK);
  A(ell(0.096, 0.11, 0.076, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.068, 0.073, 0.058, 20, 14), skin, 0.026, 0.036, 0, HD);
  A(ell(0.02, 0.017, 0.021, 12, 8), skin, 0.082, -0.008, 0, HD);
  A(ell(0.013, 0.009, 0.054, 14, 8), skin, 0.088, 0.107, 0, HD);
  A(ell(0.013, 0.03, 0.0085, 10, 8), skin, 0.099, 0.070, 0, HD).rotation.z = -0.12;
  A(ell(0.0125, 0.0095, 0.0125, 10, 8), skin, 0.106, 0.047, 0, HD);
  const white = M(0xeae4d8, sm({roughness:0.5})), iris = M(0x3d5a48, sm({roughness:0.3}));
  for(const s of [-1,1]){
    A(ell(0.0095, 0.0085, 0.0135, 12, 8), white, 0.0885, 0.084, 0.030*s, HD);
    A(ell(0.0035, 0.007, 0.0068, 10, 8), iris, 0.0965, 0.0825, 0.029*s, HD);
    A(ell(0.0115, 0.0045, 0.0165, 12, 8), hair, 0.0885, 0.0925, 0.0305*s, HD).rotation.x = 0.12*s;      // lash line
    A(ell(0.0112, 0.0065, 0.016, 12, 8), skin, 0.0885, 0.0965, 0.030*s, HD);
    A(rbox(0.008, 0.0055, 0.032, 0.0025), hair, 0.0985, 0.112, 0.031*s, HD).rotation.set(0.1*s, 0.22*s, 0);
  }
  A(ell(0.008, 0.0042, 0.019, 12, 6), lip, 0.0905, 0.0205, 0, HD); A(ell(0.009, 0.005, 0.016, 12, 6), lip, 0.0895, 0.0135, 0, HD);
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI/2 - 0.35, Math.PI + 0.7, 0.2*Math.PI, 0.56*Math.PI).scale(0.103, 0.118, 0.082), hair, 0.006, 0.09, 0, HD);
  const bun = A(ell(0.036, 0.034, 0.042, 16, 12), hair, -0.108, 0.018, 0, HD);
  A(new THREE.TorusGeometry(0.026, 0.008, 6, 16), blk, -0.088, 0.024, 0, HD).rotation.y = Math.PI/2;
  for(const k of [-1, 0, 1]) A(new THREE.TorusGeometry(0.034, 0.005, 5, 14, Math.PI*1.2), hair, -0.110, 0.018, 0.013*k, HD).rotation.z = 0.8;

  // ---------- high-cut helmet, bare shell in tan with rails, headset ----------
  const hc = V(0.004, 0.106, 0), shellM = new THREE.MeshStandardMaterial({color:KIT.lin(0xa38c62), roughness:0.8, side:THREE.DoubleSide});
  const thMax = ph => 1.60 - 0.17*Math.cos(ph) - 0.24*Math.pow(Math.abs(Math.sin(ph)), 3);
  const hpt = (ph, th, k=1) => V(hc.x + 0.131*k*Math.sin(th)*Math.cos(ph), hc.y + 0.127*k*Math.cos(th), hc.z + 0.112*k*Math.sin(th)*Math.sin(ph));
  sheet((u, v) => { const ph = u*Math.PI*2; return hpt(ph, Math.max(0.0002, v*thMax(ph))); }, 44, 14, shellM, HD);
  const rim = []; for(let j=0;j<52;j++){ const ph = j/52*Math.PI*2; rim.push(hpt(ph, thMax(ph), 1.0)); }
  A(tube(rim, 0.0048, 80, 6, true), rub, 0, 0, 0, HD);
  const arc = (p0, p1, th, k, mat, r) => { const pts = []; for(let j=0;j<=18;j++) pts.push(hpt((p0+(p1-p0)*j/18)*D, th, k)); return add(tube(pts, r, 28, 6), mat, 0, 0, 0, HD); };
  for(const th of [0.98, 1.06]) arc(28, 332, th, 1.008, team, 0.0068);                                       // team band
  for(const s of [-1,1]){
    const q = []; for(let j=0;j<=8;j++){ const ph = s*(50 + j*9.5)*D; q.push(hpt(ph, thMax(ph) - 0.13, 1.03)); }
    for(let j=0;j<8;j++) strap(HD, q[j], q[j+1], 0.02, 0.008, blk, q[j].clone().add(q[j+1]).multiplyScalar(0.5).sub(hc), 0.004);   // side rail
    // loop-tape panels on the crown
    const v0 = hpt(s*48*D, 0.55, 1.012), vg = A(rbox(0.005, 0.045, 0.05, 0.002), coyD, v0.x, v0.y, v0.z, HD); vg.quaternion.setFromUnitVectors(V(1,0,0), v0.clone().sub(hc).normalize());
    const v1 = hpt(s*135*D, 0.6, 1.012), v2 = A(rbox(0.005, 0.045, 0.05, 0.002), coyD, v1.x, v1.y, v1.z, HD); v2.quaternion.setFromUnitVectors(V(1,0,0), v1.clone().sub(hc).normalize());
    // ear cup on a rail arm
    A(ell(0.036, 0.043, 0.02, 18, 12), coyD, -0.004, 0.066, 0.088*s, HD); A(ell(0.026, 0.032, 0.012, 16, 10), coy, -0.004, 0.066, 0.102*s, HD);
    A(C(0.034, 0.014, 18).rotateX(Math.PI/2).scale(1, 1.2, 1), blk, -0.004, 0.066, 0.077*s, HD);
    strap(HD, V(-0.004, 0.08, 0.107*s), V(-0.004, 0.142, 0.116*s), 0.018, 0.007, blk, V(0, 0, s), 0.01);
    // chinstrap
    strap(HD, V(0.045, 0.118, 0.094*s), V(0.052, -0.004, 0.048*s), 0.011, 0.003, web, V(0.3, 0, s), 0.006); strap(HD, V(0.052, -0.004, 0.048*s), V(0.078, -0.022, 0.014*s), 0.011, 0.003, web, V(0.5, -0.6, s), 0.006);
    strap(HD, V(-0.05, 0.05, 0.079*s), V(0.052, -0.004, 0.051*s), 0.011, 0.003, web, V(0, -0.3, s), 0.004);
  }
  A(ell(0.02, 0.008, 0.024, 12, 8), web, 0.078, -0.022, 0, HD);
  A(tube([V(0.012, 0.05, -0.1), V(0.05, 0.022, -0.09), V(0.088, 0.012, -0.056), V(0.104, 0.012, -0.03)], 0.0032, 18, 6), blk, 0, 0, 0, HD);   // boom mic
  A(ell(0.008, 0.008, 0.011, 10, 8), rub, 0.105, 0.012, -0.026, HD);
  // night-vision shroud (empty), counterweight pouch, strobe
  const sp = hpt(0, 1.0, 1.02), sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sp.clone().sub(hc).normalize());
  A(rbox(0.012, 0.045, 0.05, 0.005), blk, 0, 0, 0, sg); A(rbox(0.01, 0.022, 0.024, 0.003), gunD, 0.008, 0.002, 0, sg);
  const cp = hpt(Math.PI, 1.12, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp); cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.028, 0.05, 0.08, 0.009), coy, 0.012, 0, 0, cg); A(rbox(0.007, 0.018, 0.084, 0.003), coyD, 0.026, 0.016, 0, cg);
  const st = hpt(Math.PI, 0.25, 1.02); A(rbox(0.045, 0.014, 0.026, 0.005), od, st.x, st.y, 0, HD); A(ell(0.008, 0.006, 0.008, 10, 6), M(0xd8dcd0, sm()), st.x + 0.008, st.y + 0.008, 0, HD);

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
    // knee pad
    A(rbox(0.02, 0.115, 0.088, 0.01), coyD, 0.052, -0.035, 0, SH);
    A(ell(0.017, 0.058, 0.042, 14, 10), tanM, 0.059, -0.035, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), coyD, 0.076, -0.035, 0, SH);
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
  // CONTROLLER (parented to the right hand through the 'controller' joint)
  // =====================================================================
  const T = J.controller, hsg = paint(0x6b6a4e, sm()), hsgD = paint(0x4a4a37, sm());
  A(rbox(0.034, 0.158, 0.222, 0.01), hsg, 0, 0, 0, T);
  A(rbox(0.014, 0.14, 0.2, 0.006), hsgD, 0.022, 0, 0, T);                                                      // battery back
  for(const z of [-0.05, 0, 0.05]) A(rbox(0.006, 0.1, 0.012, 0.002), hsg, 0.03, 0, z, T);
  // live picture: horizon, field, road, target box and read-outs
  const scr = (() => { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 112; const c = cv.getContext('2d');
    c.fillStyle = '#7fa7b8'; c.fillRect(0,0,160,34); c.fillStyle = '#8b9a62'; c.fillRect(0,34,160,78); c.fillStyle = '#6d7f4c'; c.fillRect(0,34,70,22); c.fillRect(104,60,56,52);
    c.fillStyle = '#c9b88a'; c.beginPath(); c.moveTo(78,34); c.lineTo(84,34); c.lineTo(120,112); c.lineTo(70,112); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.strokeRect(68,48,26,20); c.beginPath(); c.moveTo(81,40); c.lineTo(81,76); c.moveTo(60,58); c.lineTo(102,58); c.stroke();
    c.fillStyle = '#ffe27a'; for(const [x,y,w] of [[6,6,30],[6,13,20],[124,6,30],[134,13,20],[6,100,40]]) c.fillRect(x,y,w,4);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return new THREE.MeshStandardMaterial({map:t, roughness:0.4, emissive:0xffffff, emissiveMap:t, emissiveIntensity:0.45}); })();
  A(rbox(0.006, 0.106, 0.15, 0.002), blk, -0.017, 0.016, 0, T);
  const pic = add(new THREE.PlaneGeometry(0.138, 0.094), scr, -0.0206, 0.016, 0, T); pic.rotation.y = -Math.PI/2;
  // sun hood on three sides of the screen
  A(rbox(0.036, 0.004, 0.156, 0.0015), blk, -0.036, 0.071, 0, T); for(const s of [-1,1]) extrude([[-0.018,-0.036],[-0.022,-0.036],[-0.054,0.071],[-0.018,0.071]], 0.004, blk, 0.077*s, T, 0.001);
  for(let i=0;i<6;i++) A(rbox(0.006, 0.01, 0.016, 0.002), i === 5 ? mats.red : tanM, -0.018, -0.054, -0.055 + i*0.022, T);                    // buttons
  for(const s of [-1,1]){
    add(C(0.011, 0.006, 14), blk, -0.019, -0.052, 0.09*s, T).rotation.z = Math.PI/2; rod(T, V(-0.018, -0.052, 0.09*s), V(-0.034, -0.048, 0.09*s), 0.0035, metal, 8); A(ell(0.006, 0.0085, 0.0085, 12, 8), rub, -0.035, -0.048, 0.09*s, T);   // thumb sticks
    A(rbox(0.004, 0.05, 0.008, 0.0015), team, -0.017, 0.04, 0.096*s, T);
    // canted side grip with brackets above and below the fist
    const u = V(GRX, 1, 0).normalize(), g0 = u.clone().multiplyScalar(-0.064).add(V(0, 0, GRZ*s)), g1 = u.clone().multiplyScalar(0.062).add(V(0, 0, GRZ*s));
    rod(T, g0, g1, 0.0145, rub, 14); A(ell(0.018, 0.01, 0.018, 12, 8), hsgD, g0.x, g0.y, g0.z, T); A(ell(0.018, 0.01, 0.018, 12, 8), hsgD, g1.x, g1.y, g1.z, T);
    rod(T, g0, V(0.012, g0.y, 0.1*s), 0.0085, hsgD, 10); rod(T, g1, V(-0.008, g1.y, 0.1*s), 0.0085, hsgD, 10);
    add(C(0.006, 0.05, 10), blk, 0.012, 0.095, 0.085*s, T); add(C(0.0085, 0.014, 10), metal, 0.012, 0.081, 0.085*s, T);     // stub antennas
  }
  A(rbox(0.022, 0.016, 0.03, 0.003), blk, 0.008, -0.083, 0.055, T);                                             // cable plug

  // =====================================================================
  // LAUNCH TUBE on bipod and foot plate ('rifle' joint: x along the bore, origin at the breech)
  // =====================================================================
  const R = J.rifle, el = TUBE.el*D, tX = (r, h, x, mat, n=24, r2) => { const m = A(C(r, h, n, r2), mat, x, 0, 0, R); m.rotation.z = -Math.PI/2; return m; };
  A(lathe([[0.0004,0.04],[0.0455,0.04],[0.0455,0.61],[0.0515,0.61],[0.0515,0.0],[0.0004,0.0]], 28), Object.assign(tubeP.clone(), {side:THREE.DoubleSide, userData:tubeP.userData}), 0, 0, 0, R).rotation.z = -Math.PI/2;
  tX(0.056, 0.036, 0.016, blk); tX(0.0555, 0.026, 0.598, tubeD).geometry; tX(0.0535, 0.014, 0.12, tubeD); tX(0.0535, 0.014, 0.41, tubeD);
  tX(0.0528, 0.055, 0.50, team); tX(0.0525, 0.012, 0.455, M(0xd2b24a, sm()));
  A(rbox(0.1, 0.05, 0.003, 0.001), tanM, 0.26, 0.0, 0.0515, R); for(let i=0;i<3;i++) A(rbox(0.07 - i*0.015, 0.005, 0.002, 0.0006), blk, 0.255, 0.012 - i*0.012, 0.0535, R);   // data label
  A(rbox(0.09, 0.012, 0.012, 0.003), blk, 0.25, 0.057, 0, R); for(const x of [0.2, 0.3]) A(rbox(0.014, 0.024, 0.014, 0.003), blk, x, 0.052, 0, R);
  { const h1 = A(tube([V(0.16, 0.05, 0), V(0.18, 0.082, 0), V(0.25, 0.09, 0), V(0.32, 0.082, 0), V(0.34, 0.05, 0)], 0.007, 24, 7), web, 0, 0, 0, R); }                          // carry handle
  A(rbox(0.075, 0.034, 0.05, 0.005), gunD, 0.075, 0.062, 0, R); add(C(0.008, 0.012, 12), mats.red, 0.09, 0.083, 0, R); add(C(0.005, 0.01, 10), glassM, 0.062, 0.083, 0.012, R);     // launch electronics
  A(rbox(0.024, 0.024, 0.024, 0.004), blk, 0.05, 0.058, 0.034, R);                                              // socket for the lead
  // munition waiting in the tube: rounded nose with camera window, folded wings
  A(lathe([[0.0004,0.30],[0.034,0.30],[0.034,0.60],[0.031,0.635],[0.022,0.662],[0.0004,0.674]], 20), M(0xb9b8ac, sm()), 0, 0, 0, R).rotation.z = -Math.PI/2;
  A(ell(0.013, 0.013, 0.016, 14, 10), lens, 0.658, -0.008, 0, R); tX(0.0345, 0.008, 0.618, gunD, 20);
  for(const s of [-1,1]) A(rbox(0.3, 0.004, 0.022, 0.001), gunD, 0.475, 0.0335, 0.012*s, R);
  A(lathe([[0.0004,0.045],[0.046,0.045],[0.046,0.055],[0.0004,0.055]], 20), blk, 0, 0, 0, R).rotation.z = -Math.PI/2;
  for(const a of [0, 1, 2]) { const an = a*2*Math.PI/3; A(rbox(0.04, 0.014, 0.01, 0.002), blk, 0.56, 0.039*Math.cos(an + Math.PI), 0.039*Math.sin(an + Math.PI), R).rotation.x = -an; }   // sabot shoes hold it centred
  // end cap swung open on its hinge
  A(rbox(0.024, 0.014, 0.03, 0.003), blk, 0.598, 0, 0.061, R); const cap = A(C(0.054, 0.018, 24), blk, 0.612, 0, 0.122, R); cap.rotation.z = Math.PI/2; A(C(0.044, 0.006, 20), tanM, 0.624, 0, 0.122, R).rotation.z = Math.PI/2;
  // ground frame: level with the world, y = -TUBE.y is the ground
  const gr = new THREE.Group(); R.add(gr); gr.rotation.z = -el; const gy = -TUBE.y;
  A(rbox(0.17, 0.012, 0.18, 0.004), tubeD, 0.0, gy + 0.006, 0, gr); A(rbox(0.05, 0.03, 0.05, 0.005), blk, 0.02, gy + 0.024, 0, gr);
  for(const s of [-1,1]){ A(rbox(0.05, 0.05, 0.008, 0.003), blk, 0.0, gy + 0.03, 0.06*s, gr); add(C(0.007, 0.012, 8), metal, 0.0, 0, 0.063*s, gr).rotation.x = Math.PI/2; 
    for(const x of [-0.07, 0.07]) add(C(0.007, 0.008, 8), metal, x, gy + 0.014, 0.075*s, gr); }
  const bx = 0.36*Math.cos(el), by = 0.36*Math.sin(el);
  { const c = tX(0.058, 0.032, 0.36, blk); }
  for(const s of [-1,1]){ const a = V(bx, by - 0.01, 0.055*s), m = V(bx + 0.055, (by + gy)*0.5, 0.115*s), f = V(bx + 0.11, gy + 0.014, 0.175*s);
    A(rbox(0.026, 0.03, 0.022, 0.004), gunD, a.x, a.y, a.z, gr); rod(gr, a, m, 0.0095, tubeD, 10); rod(gr, m, f, 0.007, metal, 10); rod(gr, m.clone().add(V(-0.002, 0.012, -0.002*s)), m.clone().add(V(0.003, -0.014, 0.003*s)), 0.012, blk, 10);
    const ft = A(C(0.024, 0.01, 14, 0.02), rub, f.x, gy + 0.005, f.z, gr); add(new THREE.SphereGeometry(0.011, 10, 8), blk, f.x, gy + 0.013, f.z, gr); }
  { const y = (by + gy)*0.5; rod(gr, V(bx + 0.055, y, -0.115), V(bx + 0.055, y, 0.115), 0.004, web, 8); }       // spreader strap

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.20,1.14], spine:[1.14,1.03], chest:[1.17,1.07], neck:[1.0,1.0], clavicle:[1.15,1.35],
    upperarm:[1.1,1.1], forearm:[1.08,1.08], thigh:[1.16,1.16], shin:[1.08,1.08], foot:[1.0,1.02], toes:[1.0,1.02]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // slimmer than the male base: only a little extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.2*sstep(0.08, 0.235, y) - 0.08*sstep(0.27, 0.30, y);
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

  // data lead: controller -> slack loop on the ground -> launch electronics
  { const a = T.localToWorld(V(0.008, -0.09, 0.055)), a2 = T.localToWorld(V(0.004, -0.15, 0.065)), e = R.localToWorld(V(0.05, 0.058, 0.046)), g = 0.0105;
    A(tube([a, a2, V(a2.x - 0.01, 0.42, 0.13), V(0.43, 0.12, 0.17), V(0.46, g, 0.215), V(0.52, g, 0.25), V(0.56, g, 0.31), V(0.50, g, 0.355), V(0.40, g, 0.36), V(0.33, g, 0.43), V(0.36, g, 0.52), V(0.43, 0.05, 0.535), e.clone().add(V(-0.01, 0.0, 0.05)), e], 0.0048, 110, 6), blk, 0, 0, 0, root); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
