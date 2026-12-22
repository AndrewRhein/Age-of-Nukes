// US Army EOD technician — base jointed figure in a full bomb-disposal suit (blast plate, collar, visor helmet),
// both hands on a telescoping remote manipulator pole. Axes: +X front, +Y up, +Z her right.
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
const LG = [0.30, 0.10, -0.25];                              // upright side-handle centre in the pole frame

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
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, 0.228*s);   // set further outboard than the base figure: the padded jacket is wider
    joint(p+'forearm', p+'upperarm', 0, -LUA, 0);
    joint(p+'hand', p+'forearm', 0, -LFA, 0);
    joint(p+'thumb', p+'hand', 0.03, -0.022, -0.008*s);
    joint(p+'thumb2', p+'thumb', 0, -0.040, 0);
    for(const f of Object.keys(FING)){
      const [fx, fy, l1] = FING[f];
      joint(p+f, p+'hand', fx, fy, 0);
      joint(p+f+'2', p+f, 0, -l1, 0);
    }
    joint(p+'thigh', 'hips', 0, -0.045, 0.112*s);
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
  // body attitude: careful wide stance, left foot forward, leaning in and looking down the pole
  J.hips.position.set(0, 0.925, 0);
  J.hips.rotation.set(0, -10*D, 0);
  J.spine.rotation.set(0, -7*D, -5*D);
  J.chest.rotation.set(0, -8*D, -5*D);
  J.neck.rotation.set(0, 11*D, -1*D);
  J.head.rotation.set(0, 12*D, -5*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, 2*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.21, 0.095, -0.20), V(1, 0, -0.25), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.17, 0.095, 0.21), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -28*D, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [40, 48] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // pole frame: x along the pole towards the claw, y up, origin above the pistol grip
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0, -0.092, 0), V(0.22, 0.97, 0), 0, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(LG[0], LG[1], LG[2]), V(-0.36, 0.93, 0), -46*D, -1, V(0.006, -0.073, 0.031));
  const RW = new THREE.Matrix4().compose(V(0.15, 1.17, 0.395), qEuler(0, 2*D, -25*D), V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.5, -0.6, 0.95), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.05, -0.7, -1.1), LUA, LFA, 1);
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
  id:'us-eod', name:'EOD Technician', nation:'United States',
  role:'Bomb-disposal technician with remote manipulator pole',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const uni = paint(0x434a32, sm()), cover = uni;                                       // heavy aramid outer cover, dark olive
  const pad = paint(0x4d5539, sm()), padD = paint(0x363c29, sm()), trim = paint(0x24271f, sm());
  const coy = paint(0x6f6046, sm()), coyD = paint(0x584b37, sm()), web = paint(0x2b2d26, sm()), tanM = paint(0x8a7956, sm());
  const skin = paint(0x8a5a3e, sm({roughness:0.78})), skinD = paint(0x6d4230, sm()), brow = M(0x1d1613, sm()), lip = M(0x7a3f38, sm());
  const glove = paint(0x6f6046, sm()), gloveD = paint(0x3a342a, sm());
  const bootM = paint(0x3a3429, sm()), bootD = paint(0x2a261f, sm()), sole = M(0x1f1d1a, sm()), lace = M(0x4a4438, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x6b6f72, sm({roughness:0.4})), alu = M(0x8d9294, sm({roughness:0.4}));
  const carbon = M(0x303335, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15})), lampM = M(0xf4f1e0, sm({roughness:0.3}));
  const yel = M(0xc09a2c, sm());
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
  const lathe = (pts, seg=16) => { if(pts[0][1] > pts[pts.length-1][1]) pts = pts.slice().reverse(); return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.0004), p[1])), seg); };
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
  // BOMB SUIT: trousers seat, jacket, groin apron, blast plate, spine protector, collar
  // =====================================================================
  const H = J.hips, SP = J.spine, CH = J.chest;
  A(ell(0.122, 0.12, 0.172, 20, 14), uni, -0.014, -0.025, 0, H);
  A(ell(0.085, 0.075, 0.10, 14, 10), uni, 0.0, -0.095, 0, H);
  A(lathe([[0.175,-0.105],[0.198,-0.10],[0.202,-0.06],[0.194,0.0],[0.186,0.07],[0.18,0.10],[0.0004,0.101]], 26).scale(0.76, 1, 1), uni, -0.004, 0, 0, H);
  A(lathe([[0.196,-0.112],[0.207,-0.106],[0.207,-0.088],[0.2,-0.082]], 26).scale(0.76, 1, 1), trim, -0.004, 0, 0, H);
  A(lathe([[0,-0.135],[0.160,-0.13],[0.170,-0.06],[0.180,0.04],[0.180,0.12],[0.178,0.2],[0,0.205]], 26).scale(0.76, 1, 1), uni, 0, 0, 0, SP);
  A(lathe([[0,-0.10],[0.176,-0.095],[0.184,-0.02],[0.188,0.07],[0.186,0.14],[0.178,0.19],[0.158,0.236],[0.128,0.27],[0.10,0.29],[0,0.30]], 26).scale(0.74, 1, 1), uni, 0, 0, 0, CH);
  // blast plate: one big rigid chest slab with a chamfered top, and two sliding belly lames below
  const FI = [0.122, 0.165], FO = [0.182, 0.178];
  plate(crescent(FI[0], FI[1], FO[0], FO[1], -56, 56, 16), -0.09, 0.165, pad, CH, 0.014);
  plate(crescent(FI[0], FI[1], FO[0]-0.012, FO[1]-0.012, -42, 42, 12), 0.155, 0.225, pad, CH, 0.014);
  plate(crescent(FO[0]-0.006, FO[1]-0.004, FO[0]+0.009, FO[1]+0.008, -57, 57, 16), -0.096, -0.078, trim, CH, 0.003);
  plate(crescent(FO[0]-0.006, FO[1]-0.004, FO[0]+0.009, FO[1]+0.008, -57, 57, 16), 0.148, 0.162, trim, CH, 0.003);
  for(const [y0, y1, o] of [[-0.02, 0.085, 0.176], [-0.105, -0.005, 0.180]]){
    plate(crescent(0.12, 0.165, o, 0.183, -58, 58, 16), y0, y1, y0 < -0.05 ? padD : pad, SP, 0.012);
    plate(crescent(o-0.004, 0.180, o+0.003, 0.186, -58, 58, 16), y0+0.002, y0+0.014, trim, SP, 0.002); }
  // groin apron, three lames tapering between the thighs
  for(const [y0, y1, t, o] of [[-0.10, 0.045, 52, 0.186], [-0.175, -0.085, 37, 0.192], [-0.245, -0.16, 25, 0.188]]){
    plate(crescent(o-0.034, 0.17, o, 0.196, -t, t, 14), y0, y1, y0 > -0.12 ? pad : padD, H, 0.01);
    plate(crescent(o-0.006, 0.190, o+0.003, 0.199, -t, t, 14), y0+0.003, y0+0.014, trim, H, 0.002); }
  // spine protector: stacked back lames from collar to seat
  for(let i=0;i<4;i++){ const y = -0.09 + i*0.075, w = 34 - (i%2)*2;
    plate(crescent(0.118, 0.165, 0.168 + 0.004*(i%2), 0.186, 180-w, 180+w, 12), y, y+0.082, i%2 ? pad : padD, CH, 0.01); }
  for(let i=0;i<3;i++){ const y = -0.12 + i*0.08; plate(crescent(0.118, 0.165, 0.166 + 0.004*(i%2), 0.186, 150, 210, 12), y, y+0.086, i%2 ? padD : pad, SP, 0.01); }
  for(let i=0;i<2;i++) plate(crescent(0.13, 0.17, 0.176 - i*0.004, 0.196, 152 + i*8, 208 - i*8, 12), -0.05 - i*0.09, 0.05 - i*0.09, i ? padD : pad, H, 0.01);
  // side buckles + team-colour blocks along the flanks
  for(const s of [-1,1]){
    for(const y of [-0.065, 0.0, 0.065]){ plate(crescent(0.134, 0.181, 0.142, 0.190, s > 0 ? 50 : -130, s > 0 ? 130 : -50, 12), y, y+0.024, web, CH, 0.002);
      onEll(A(rbox(0.012, 0.034, 0.03, 0.004), blk, 0, 0, 0, CH), 0.142, 0.190, 72*s, y+0.012, 0.003); }
    for(const tc of [84, 100, 116]) plate(crescent(0.138, 0.184, 0.144, 0.193, s*tc-6, s*tc+6, 4), 0.028, 0.062, team, CH, 0.002);
    for(const y of [-0.05, 0.03]){ plate(crescent(0.134, 0.178, 0.140, 0.186, s > 0 ? 52 : -128, s > 0 ? 128 : -52, 12), y, y+0.022, web, SP, 0.002);
      onEll(A(rbox(0.012, 0.032, 0.028, 0.004), blk, 0, 0, 0, SP), 0.140, 0.186, 76*s, y+0.011, 0.003); }
    // shoulder yoke
    A(ell(0.092, 0.028, 0.05, 16, 10), pad, -0.004, 0.258, 0.108*s, CH);
    A(rbox(0.15, 0.008, 0.022, 0.003), web, -0.004, 0.284, 0.108*s, CH);
  }
  // tall blast collar: full ring, higher at the back and sides
  const ringL = (y0, y1, r0, r1, ph0, phl, mat) => { const pr = [[r0-0.022,y0],[r0,y0],[r1-0.002,y1-0.008],[r1-0.006,y1],[r1-0.018,y1],[r0-0.022,y0]].map(q => new THREE.Vector2(q[0], q[1]));
    const g = new THREE.LatheGeometry(pr, 28, ph0*D, phl*D).scale(1.08, 1, 0.98); const m = mat.clone(); m.side = THREE.DoubleSide; m.userData = mat.userData; return add(g, m, 0.006, 0, 0, CH); };
  ringL(0.225, 0.335, 0.135, 0.148, 0, 360, pad);
  ringL(0.30, 0.425, 0.146, 0.156, 142, 256, padD);
  A(new THREE.TorusGeometry(0.1475, 0.005, 6, 32).rotateX(Math.PI/2).scale(1.08, 1, 0.98), trim, 0.006, 0.300, 0, CH);
  // chest: remote control box for lamp and fan, cable, tool roll, printed-free tag
  { const g0 = onEll(A(rbox(0.032, 0.085, 0.06, 0.007), blk, 0, 0, 0, CH), FO[0], FO[1], -26, 0.07, 0.012);
    const cb = new THREE.Group(); CH.add(cb); cb.position.copy(g0.position); cb.rotation.copy(g0.rotation);
    A(rbox(0.004, 0.026, 0.044, 0.002), glassM, 0.017, 0.02, 0, cb);
    for(const [y, z, m] of [[-0.008, -0.013, mats.red], [-0.008, 0.013, lampM], [-0.027, -0.013, metal], [-0.027, 0.013, metal]]) add(C(0.006, 0.006, 10), m, 0.017, y, z, cb).rotation.z = Math.PI/2;
    A(tube([V(0.0, 0.04, 0), V(0.0, 0.10, -0.02), V(-0.045, 0.17, -0.05), V(-0.085, 0.235, -0.05)], 0.005, 20, 6), blk, 0, 0, 0, cb); }
  onEll(A(rbox(0.006, 0.05, 0.075, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 24, 0.10, 0.001);
  onEll(A(rbox(0.008, 0.02, 0.10, 0.002), team, 0, 0, 0, CH), FO[0]-0.012, FO[1]-0.012, 0, 0.192, 0.001);
  // tool roll across the belly lame: snips, ceramic knife, probe, tape
  onEll(A(rbox(0.018, 0.075, 0.17, 0.006), coy, 0, 0, 0, SP), 0.176, 0.183, 6, 0.03, 0.006);
  onEll(A(rbox(0.022, 0.02, 0.174, 0.004), coyD, 0, 0, 0, SP), 0.176, 0.183, 6, 0.002, 0.006);
  [[-12, mats.red, 0.05], [-4, yel, 0.06], [5, alu, 0.075], [13, mats.red, 0.05], [21, blk, 0.06]].forEach(([th, m, h]) => onEll(add(C(0.0075, h, 8), m, 0, 0, 0, SP), 0.176, 0.183, th, 0.055, 0.017));
  // back unit: battery / cooling pack with vents, hose to the helmet
  { const bp = new THREE.Group(); CH.add(bp); bp.position.set(-0.182, 0.06, 0);
    A(rbox(0.05, 0.19, 0.17, 0.012), blk, 0, 0, 0, bp); A(rbox(0.014, 0.15, 0.13, 0.006), gunD, -0.026, 0, 0, bp);
    for(let i=0;i<5;i++) A(rbox(0.008, 0.008, 0.10, 0.002), metal, -0.033, -0.05 + i*0.018, 0, bp);
    add(C(0.022, 0.01, 16), metal, -0.034, 0.05, 0.03, bp).rotation.z = Math.PI/2; add(C(0.007, 0.012, 8), mats.red, -0.034, 0.05, -0.035, bp).rotation.z = Math.PI/2;
    for(const z of [-0.05, 0.05]) A(rbox(0.056, 0.2, 0.018, 0.003), web, -0.002, 0, z, bp);
    A(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), web, -0.005, 0.09, 0, bp).rotation.y = Math.PI/2;
    A(tube([V(0.0, 0.09, 0.055), V(-0.02, 0.16, 0.06), V(0.0, 0.24, 0.055), V(0.03, 0.30, 0.045)], 0.010, 20, 8), rub, 0, 0, 0, bp); }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.058,-0.035],[0.054,0.02],[0.05,0.07],[0.05,0.11],[0,0.125]], 18), skin, 0, 0, 0, NK);
  const HD = J.head;
  // her face behind the visor
  A(ell(0.094, 0.108, 0.075, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.068, 0.072, 0.058, 20, 14), skin, 0.024, 0.036, 0, HD);
  A(ell(0.022, 0.018, 0.024, 12, 8), skin, 0.078, -0.006, 0, HD);
  A(ell(0.099, 0.108, 0.081, 24, 16), brow, -0.004, 0.113, 0, HD);                         // dark hair pulled back
  for(const s of [-1,1]){
    A(ell(0.02, 0.018, 0.022, 12, 10), skin, 0.066, 0.05, 0.038*s, HD);
    A(ell(0.009, 0.0085, 0.013, 12, 8), M(0xe9e4dc, sm()), 0.0905, 0.083, 0.030*s, HD);
    A(ell(0.005, 0.0062, 0.0062, 10, 8), brow, 0.0975, 0.083, 0.029*s, HD);
    A(rbox(0.008, 0.004, 0.03, 0.0015), brow, 0.096, 0.102, 0.031*s, HD).rotation.x = -0.18*s;
  }
  A(ell(0.016, 0.024, 0.009, 10, 8), skin, 0.098, 0.062, 0, HD).rotation.z = -0.3;
  A(ell(0.011, 0.009, 0.012, 10, 8), skin, 0.108, 0.047, 0, HD);
  A(ell(0.008, 0.006, 0.019, 12, 8), lip, 0.089, 0.019, 0, HD);
  A(ell(0.006, 0.003, 0.018, 10, 6), skinD, 0.0945, 0.0195, 0, HD);
  A(tube([V(0.03, 0.03, -0.07), V(0.075, 0.004, -0.055), V(0.10, 0.008, -0.022)], 0.003, 14, 6), blk, 0, 0, 0, HD); A(ell(0.008, 0.007, 0.01, 8, 6), blk, 0.10, 0.008, -0.02, HD); // boom mic
  // ---------- blast helmet: big shell with a cut-out, thick framed visor ----------
  const hc = V(0.006, 0.092, 0), ha = 0.176, hb = 0.172, hcz = 0.158;
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  const oP = 63*D, o0 = 52*D, o1 = 124*D, tEnd = 134*D;                                    // visor opening (half azimuth, top, bottom)
  function patch(k, p0, p1, t0, t1, nP, nT, skip){
    const pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const p = hpt(p0 + (p1-p0)*j/nP, Math.max(1e-4, t0 + (t1-t0)*i/nT), k); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ if(skip && skip(p0 + (p1-p0)*(j+0.5)/nP, t0 + (t1-t0)*(i+0.5)/nT)) continue;
      const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return cuv(g); }
  const dbl = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.userData = m.userData; return c; };
  const inOpen = (ph, th) => { const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))); return a < oP && th > o0 && th < o1; };
  add(patch(1, 0, Math.PI*2, 0, tEnd, 80, 34, inOpen), dbl(pad), 0, 0, 0, HD);
  { const v = add(patch(1.045, -oP-3*D, oP+3*D, o0-3*D, o1+2*D, 30, 16), M(0x9fc4bd, {roughness:0.08, transparent:true, opacity:0.30, side:THREE.DoubleSide, flatShading:false, depthWrite:false}), 0, 0, 0, HD); v.castShadow = false; v.receiveShadow = false; }
  { const f = [], n = 12, a = oP+2*D, t0 = o0-2*D, t1 = o1+1*D;                            // visor frame + bolts
    for(let i=0;i<n;i++) f.push(hpt(-a+2*a*i/n, t0, 1.045)); for(let i=0;i<n;i++) f.push(hpt(a, t0+(t1-t0)*i/n, 1.045));
    for(let i=0;i<n;i++) f.push(hpt(a-2*a*i/n, t1, 1.045)); for(let i=0;i<n;i++) f.push(hpt(-a, t1-(t1-t0)*i/n, 1.045));
    add(tube(f, 0.0095, 120, 6, true), blk, 0, 0, 0, HD);
    for(const i of [1, 6, 11, 14, 18, 22, 25, 30, 35, 38, 42, 46]){ const p = f[i].clone().sub(hc), q = hc.clone().add(p.clone().multiplyScalar(1.05)); add(new THREE.SphereGeometry(0.005, 8, 6), metal, q.x, q.y, q.z, HD); } }
  { const r = []; for(let j=0;j<48;j++) r.push(hpt(j/48*Math.PI*2, tEnd, 1.0)); add(tube(r, 0.006, 72, 6, true), trim, 0, 0, 0, HD); }
  // crown ridge, team bands, side pods (visor pivots / ear cups), rear fan housing, lamp
  { const r = []; for(let i=0;i<=14;i++){ const t = -46*D + i/14*(46+100)*D; r.push(hpt(t < 0 ? 0 : Math.PI, Math.abs(t), 1.015)); }
    for(let i=0;i<r.length-1;i++) strap(HD, r[i], r[i+1], 0.05, 0.012, padD, r[i].clone().add(r[i+1]).multiplyScalar(0.5).sub(hc), 0.004); }
  const band = (p0, p1, th, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++) pts.push(hpt(p0 + (p1-p0)*j/16, th, k)); return add(tube(pts, r, 26, 5), mat, 0, 0, 0, HD); };
  for(const s of [-1,1]){ band(s*30*D, s*158*D, 42*D, 1.008, team, 0.0105);
    const p = hpt(s*88*D, 92*D, 1.0), pg = new THREE.Group(); HD.add(pg); pg.position.copy(p);
    add(C(0.040, 0.028, 18), padD, 0, 0, 0.008*s, pg).rotation.x = Math.PI/2; add(C(0.029, 0.012, 18), blk, 0, 0, 0.025*s, pg).rotation.x = Math.PI/2;
    add(C(0.008, 0.008, 8), metal, 0, 0, 0.033*s, pg).rotation.x = Math.PI/2;
    for(let i=0;i<4;i++) A(rbox(0.036 - Math.abs(i-1.5)*0.008, 0.003, 0.004, 0.001), metal, 0, -0.0135 + i*0.009, 0.0315*s, pg);
    strap(HD, V(p.x+0.02, p.y+0.005, p.z+0.012*s), hpt(s*64*D, 84*D, 1.05), 0.022, 0.008, blk, V(0.4, 0, s)); }
  { const p = hpt(Math.PI, 78*D, 1.0), fg = new THREE.Group(); HD.add(fg); fg.position.copy(p);
    A(rbox(0.045, 0.085, 0.11, 0.012), padD, -0.004, 0, 0, fg); A(rbox(0.008, 0.055, 0.08, 0.003), blk, -0.028, 0, 0, fg);
    for(let i=0;i<4;i++) A(rbox(0.005, 0.005, 0.07, 0.0015), metal, -0.033, -0.018 + i*0.012, 0, fg); }
  { const p = hpt(0, 34*D, 1.03), lg = new THREE.Group(); HD.add(lg); lg.position.copy(p); lg.rotation.z = -12*D;
    A(rbox(0.06, 0.03, 0.10, 0.007), blk, 0.008, 0.012, 0, lg);
    for(const z of [-0.028, 0.028]){ add(C(0.019, 0.03, 16), gunD, 0.042, 0.016, z, lg).rotation.z = Math.PI/2; add(C(0.0155, 0.004, 16), lampM, 0.0575, 0.016, z, lg).rotation.z = Math.PI/2; }
    A(tube([V(-0.02, 0.012, -0.045), V(-0.06, 0.0, -0.075), V(-0.09, -0.05, -0.112)], 0.004, 14, 6), blk, 0, 0, 0, lg); }

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.055, 0.042, 0.075, 14, 10), uni, -0.008, 0.0, 0.085*s, CL);
    // padded sleeve: pauldron, upper-arm lames, elbow cup, forearm guard
    A(capsule(LUA, 0.063, 0.052, 18, [[0.066,-0.10],[0.061,-0.2]]), uni, 0, 0, 0, UA);
    A(ell(0.073, 0.078, 0.066, 18, 12), pad, 0, -0.022, 0.012*s, UA);
    A(new THREE.TorusGeometry(0.0665, 0.005, 6, 20), trim, 0, -0.085, 0, UA).rotation.x = Math.PI/2;
    for(const [y, a] of [[-0.05, 0], [-0.128, 0]]) onLimb(A(rbox(0.022, 0.075, 0.085, 0.01), y < -0.1 ? padD : pad, 0, 0, 0, UA), s, a, y, y < -0.1 ? 0.063 : 0.074);
    onLimb(A(new THREE.CylinderGeometry(0.068, 0.068, 0.038, 20), team, 0, 0, 0, UA), s, 0, -0.196, 0);
    onLimb(A(ell(0.026, 0.058, 0.05, 14, 10), padD, 0, 0, 0, UA), s, -90, -0.285, 0.036);
    limbSeam(UA, s, 60, [[-0.09, 0.067], [-0.17, 0.063]], 0.006, 0.005, trim);
    A(capsule(LFA-0.02, 0.054, 0.046, 18, [[0.059,-0.05],[0.055,-0.14],[0.050,-0.2]]), uni, 0, 0, 0, FAr);
    onLimb(A(rbox(0.018, 0.13, 0.07, 0.008), pad, 0, 0, 0, FAr), s, -35, -0.115, 0.055);
    onLimb(A(rbox(0.008, 0.10, 0.012, 0.003), trim, 0, 0, 0, FAr), s, -35, -0.115, 0.064);
    for(const y of [-0.075, -0.155]){ const r = y > -0.1 ? 0.0595 : 0.0555; A(new THREE.CylinderGeometry(r, r, 0.016, 18), web, 0, y, 0, FAr); onLimb(A(rbox(0.008, 0.024, 0.02, 0.003), blk, 0, 0, 0, FAr), s, 25, y, r); }
    A(lathe([[0.040,-0.250],[0.052,-0.248],[0.055,-0.225],[0.052,-0.205],[0.040,-0.2]], 18), trim, 0, 0, 0, FAr);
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
    // padded trouser leg with overlapping lames and knee cup
    A(capsule(LTH, 0.092, 0.069, 18, [[0.094,-0.09],[0.088,-0.22],[0.077,-0.33]]).scale(1, 1, 0.95), uni, 0, 0, 0, TH);
    const lame = (P, r, zr, y0, y1, half, mat, out=0.02) => { const pts = []; const a0 = 0, h = half;
      for(let i=0;i<=10;i++){ const a = (a0-h+2*h*i/10)*D; pts.push([(r+out)*Math.cos(a), (zr+out)*Math.sin(a)]); }
      for(let i=10;i>=0;i--){ const a = (a0-h+2*h*i/10)*D; pts.push([(r-0.01)*Math.cos(a), (zr-0.01)*Math.sin(a)]); }
      return plate(pts, y0, y1, mat, P, 0.008); };
    lame(TH, 0.090, 0.086, -0.20, -0.10, 66, pad); lame(TH, 0.084, 0.080, -0.285, -0.185, 66, padD); lame(TH, 0.076, 0.074, -0.36, -0.27, 66, pad, 0.021);
    for(const [y, r] of [[-0.145, 0.0935], [-0.235, 0.089], [-0.32, 0.081]]){ A(new THREE.CylinderGeometry(r, r, 0.022, 20).scale(1, 1, 0.95), web, 0, y, 0, TH); onLimb(A(rbox(0.008, 0.03, 0.026, 0.003), blk, 0, 0, 0, TH), s, -12, y, r-0.002); }
    A(capsule(0.27, 0.068, 0.062, 18, [[0.070,-0.08],[0.068,-0.17]]), uni, 0, 0, 0, SH);
    A(ell(0.036, 0.085, 0.05, 14, 10), uni, -0.026, -0.12, 0, SH);
    A(ell(0.036, 0.068, 0.062, 16, 12), padD, 0.052, -0.008, 0, SH); A(rbox(0.012, 0.05, 0.06, 0.005), trim, 0.086, -0.008, 0, SH);
    lame(SH, 0.066, 0.066, -0.155, -0.062, 70, pad); lame(SH, 0.063, 0.063, -0.235, -0.14, 70, padD, 0.021); lame(SH, 0.060, 0.060, -0.325, -0.22, 74, pad, 0.026);
    for(const [y, r] of [[-0.10, 0.0715], [-0.19, 0.0695], [-0.275, 0.0665]]){ A(new THREE.CylinderGeometry(r, r, 0.02, 20), web, 0, y, 0, SH); onLimb(A(rbox(0.008, 0.028, 0.024, 0.003), blk, 0, 0, 0, SH), s, -8, y, r); }
    A(lathe([[0.056,-0.335],[0.066,-0.33],[0.068,-0.31],[0.062,-0.295]], 18), trim, 0, 0, 0, SH);
    // armoured spat over the instep and toes
    { const m = A(rbox(0.13, 0.022, 0.098, 0.008), pad, 0.098, -0.008, 0, FT); m.rotation.z = -0.56; A(rbox(0.02, 0.028, 0.102, 0.004), trim, 0.10, -0.012, 0, FT).rotation.z = -0.56; }
    A(ell(0.052, 0.026, 0.052, 16, 10), padD, 0.052, 0.006, 0, TO);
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
  // REMOTE MANIPULATOR POLE (parented to the right hand through the 'rifle' joint)
  // =====================================================================
  const R = J.rifle;
  const PX = (x0, x1, r, mat, n=18, r2) => { const m = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), mat, (x0+x1)/2, 0, 0, R); m.rotation.z = -Math.PI/2; return m; };
  // rear: battery/drive housing and end cap, pistol grip with trigger
  A(rbox(0.17, 0.062, 0.056, 0.01), blk, -0.015, 0.004, 0, R); A(rbox(0.12, 0.012, 0.04, 0.004), gunD, -0.02, 0.039, 0, R);
  PX(-0.125, -0.095, 0.026, gunD); for(const x of [-0.07, 0.04]) A(rbox(0.012, 0.066, 0.060, 0.003), metal, x, 0.004, 0, R);
  A(rbox(0.05, 0.022, 0.004, 0.0015), glassM, -0.015, 0.012, 0.029, R); add(C(0.006, 0.005, 10), mats.red, 0.025, 0.012, 0.030, R).rotation.x = Math.PI/2;
  add(C(0.006, 0.005, 10), lampM, -0.052, 0.012, 0.030, R).rotation.x = Math.PI/2;
  extrude([[-0.012,-0.024],[0.034,-0.024],[0.024,-0.06],[0.004,-0.150],[-0.040,-0.150],[-0.026,-0.09]], 0.03, rub, 0, R, 0.005);
  A(rbox(0.05, 0.010, 0.036, 0.003), gunD, -0.018, -0.152, 0, R).rotation.z = 0.0;
  A(rbox(0.066, 0.006, 0.012, 0.002), gun, 0.062, -0.072, 0, R); A(rbox(0.006, 0.05, 0.012, 0.002), gun, 0.093, -0.05, 0, R); A(rbox(0.005, 0.034, 0.008, 0.0015), mats.red, 0.048, -0.045, 0, R).rotation.z = 0.2;
  // telescoping tubes with twist locks
  PX(0.06, 0.70, 0.0205, carbon, 20); PX(0.68, 1.22, 0.0165, alu, 18); PX(1.20, 1.62, 0.0128, carbon, 16);
  for(const [x, r] of [[0.68, 0.027], [1.20, 0.022]]){ PX(x, x+0.06, r, blk, 14); for(let i=0;i<8;i++){ const a = i*Math.PI/4; A(rbox(0.046, 0.004, 0.005, 0.001), gunD, x+0.03, r*Math.cos(a), r*Math.sin(a), R).rotation.x = a; } PX(x+0.06, x+0.068, r*0.9, metal, 14); }
  for(const x of [0.50, 0.545, 0.59]) PX(x, x+0.026, 0.0215, team, 18);
  for(let i=0;i<5;i++) PX(0.80 + i*0.08, 0.805 + i*0.08, 0.0168, blk, 16);                          // length marks
  PX(0.40, 0.48, 0.0225, rub, 18);
  // left side handle: clamp, cross arm and upright grip
  A(rbox(0.05, 0.056, 0.052, 0.006), blk, LG[0], 0, 0, R); for(const y of [-0.02, 0.02]) add(C(0.005, 0.006, 8), metal, LG[0], y, 0.028, R).rotation.x = Math.PI/2;
  rod(R, V(LG[0], 0, -0.02), V(LG[0], 0, LG[2]), 0.0125, alu, 12); add(new THREE.SphereGeometry(0.0165, 12, 8), blk, LG[0], 0, LG[2], R);
  { const u = V(-0.36, 0.93, 0).normalize(), c0 = V(LG[0], 0, LG[2]), g1 = V(...LG), at = k => g1.clone().addScaledVector(u, k); rod(R, c0, at(-0.05), 0.0125, alu, 12);
    rod(R, at(-0.058), at(0.056), 0.0155, rub, 14); rod(R, at(0.056), at(0.066), 0.019, blk, 14); rod(R, at(-0.064), at(-0.057), 0.020, blk, 14); }
  // drive cable clipped along the tube, camera with lamp, monitor by the side handle
  { const w = [V(0.06, 0.02, 0.028)]; for(let i=0;i<=12;i++) w.push(V(0.12 + i*0.118, 0.012 - (i%2)*0.004, 0.030 - i*0.0009)); w.push(V(1.60, 0.014, 0.018)); A(tube(w, 0.0035, 70, 5), rub, 0, 0, 0, R);
    for(const [x, r] of [[0.24, 0.026], [0.63, 0.026], [0.92, 0.022], [1.12, 0.022], [1.36, 0.019], [1.52, 0.019]]) A(rbox(0.012, r*2, r*2.4, 0.003), blk, x, 0.0, 0.003, R); }
  { const mg = new THREE.Group(); R.add(mg); mg.position.set(0.24, 0.085, 0); rod(R, V(0.24, 0.01, 0), V(0.24, 0.07, 0), 0.008, metal, 10); mg.rotation.z = 0.35;
    A(rbox(0.022, 0.075, 0.115, 0.006), blk, 0, 0.02, 0, mg); A(rbox(0.004, 0.056, 0.092, 0.0015), M(0x4f8f86, {roughness:0.2, flatShading:false}), -0.0115, 0.022, 0, mg);
    A(rbox(0.05, 0.005, 0.12, 0.002), gunD, -0.02, 0.06, 0, mg); }
  { rod(R, V(1.50, 0.005, 0), V(1.50, 0.045, 0), 0.006, metal, 8); A(rbox(0.07, 0.034, 0.036, 0.005), blk, 1.505, 0.056, 0, R); add(C(0.012, 0.016, 14), gunD, 1.545, 0.058, 0, R).rotation.z = Math.PI/2; add(C(0.009, 0.003, 12), glassM, 1.554, 0.058, 0, R).rotation.z = Math.PI/2;
    for(const z of [-0.013, 0.013]) add(C(0.004, 0.004, 8), lampM, 1.541, 0.045, z, R).rotation.z = Math.PI/2; }
  // claw: wrist motor, palm, two-segment jaws closed on the device
  PX(1.60, 1.70, 0.027, gunD, 16); PX(1.625, 1.635, 0.0285, metal, 16); PX(1.67, 1.68, 0.0285, metal, 16);
  A(rbox(0.045, 0.085, 0.05, 0.006), alu, 1.72, 0, 0, R);
  const DV = V(1.835, 0, 0);
  for(const s of [-1,1]) for(const z of [-0.018, 0.018]){
    strap(R, V(1.725, 0.032*s, z), V(1.79, 0.070*s, z), 0.012, 0.012, metal, V(0, s, 0), 0.012); strap(R, V(1.79, 0.070*s, z), V(1.865, 0.054*s, z), 0.012, 0.012, metal, V(0, s, 0), 0.012);
    add(C(0.008, 0.016, 8), gunD, 1.79, 0.070*s, z, R).rotation.x = Math.PI/2; }
  for(const s of [-1,1]){ const m = A(rbox(0.075, 0.016, 0.062, 0.005), rub, 1.845, 0.047*s, 0, R); m.rotation.z = -0.2*s; }
  // the suspect device: two capped pipes taped to a battery and timer
  { const dg = new THREE.Group(); R.add(dg); dg.position.copy(DV);
    for(const y of [-0.0205, 0.0205]){ add(C(0.0205, 0.24, 16), paint(0x6a6d66, sm()), 0, y, 0, dg).rotation.x = Math.PI/2; for(const s of [-1,1]) add(C(0.0245, 0.028, 8), metal, 0, y, 0.122*s, dg).rotation.x = Math.PI/2; }
    for(const z of [-0.075, 0.075]) A(rbox(0.045, 0.088, 0.018, 0.008), blk, 0, 0, z, dg);
    A(rbox(0.026, 0.05, 0.07, 0.004), yel, 0.030, 0, 0.0, dg); A(rbox(0.004, 0.022, 0.042, 0.0015), gunD, 0.044, 0.006, 0, dg); A(rbox(0.003, 0.010, 0.026, 0.001), mats.red, 0.0455, 0.006, 0, dg);
    A(tube([V(0.035, 0.02, 0.03), V(0.05, 0.05, 0.06), V(0.02, 0.05, 0.10), V(0.0, 0.03, 0.125)], 0.0025, 16, 5), mats.red, 0, 0, 0, dg); A(tube([V(0.035, -0.02, -0.03), V(0.055, -0.045, -0.06), V(0.02, -0.05, -0.10), V(0.0, -0.03, -0.125)], 0.0025, 16, 5), blk, 0, 0, 0, dg); }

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

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
