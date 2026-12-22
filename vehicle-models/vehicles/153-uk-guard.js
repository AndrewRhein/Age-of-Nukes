// British King's Guard in scarlet tunic and bearskin: jointed figure at attention, L85A2 sloped on the left shoulder.
// Axes: +X front, +Y up, +Z his right.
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
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, 0.204*s);   // set outboard so the bulked torso never swallows the arm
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
  // attention: heels together, toes turned out, right arm straight at the side, rifle sloped on the left shoulder
  J.hips.position.y = 0.963;                                   // knees braced straight
  ik2(J.l_thigh, J.l_shin, V(-0.01, 0.095, -0.062), V(1, 0, -0.3), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.01, 0.095, 0.062), V(1, 0, 0.3), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 15*D, 0)); setWQ(J.r_foot, qEuler(0, -15*D, 0));
  root.updateMatrixWorld(true);
  const rs = J.r_upperarm.getWorldPosition(new THREE.Vector3());
  ik2(J.r_upperarm, J.r_forearm, rs.add(V(0.03, -0.543, 0.105)), V(-0.6, 0, 1), LUA, LFA, 1);
  for(const f of Object.keys(FING)){ J['r_'+f].rotation.set(88*D, 0, 0); J['r_'+f+'2'].rotation.set(98*D, 0, 0); }
  J.r_thumb.rotation.set(14*D, 0, 4*D); J.r_thumb2.rotation.set(10*D, 0, -6*D);
  // rifle carried on the shoulder: butt cupped in the palm (hand s), fingers up its front face, underside outward
  function shoulderRifle(s, xb, yb, butt, elev, top, pole){
    const p = s > 0 ? 'r_' : 'l_', b = V(-Math.cos(elev*D), Math.sin(elev*D), 0);
    const Y = top.clone(); Y.sub(b.clone().multiplyScalar(Y.dot(b))).normalize();
    const RW = new THREE.Matrix4().makeBasis(b, Y, new THREE.Vector3().crossVectors(b, Y));
    RW.setPosition(butt.clone().sub(V(xb, yb, 0).applyMatrix4(RW)));
    const HinR = new THREE.Matrix4().makeBasis(V(0,-1,0), V(0,0,s), V(-s,0,0));
    HinR.setPosition(xb - 0.0165, yb - 0.004, 0.057*s);
    const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
    RW.clone().multiply(HinR).decompose(rp, rq, sc);
    ik2(J[p+'upperarm'], J[p+'forearm'], rp, pole, LUA, LFA, 1);
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true);
    const rifle = joint('rifle', p+'hand', 0, 0, 0);
    HinR.invert().decompose(rifle.position, rifle.quaternion, sc); root.updateMatrixWorld(true);
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*82*D, 0, 0); J[p+f+'2'].rotation.set(s*10*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*84*D, 0, 0); J[p+'thumb2'].rotation.set(s*6*D, 0, 0);
  }
  shoulderRifle(-1, -0.362, -0.035, V(0.315, 1.08, -0.215), 62, V(-0.32, 0, 1), V(-0.8, -0.8, -0.9));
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
  id:'uk-guard', nation:'United Kingdom', name:"King's Guard",
  role:'Ceremonial guard in bearskin and scarlet tunic, L85A2 (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const uni = null, cover = null, team = mats.team;
  const red = paint(0xb8201f, sm()), redD = paint(0x8a1718, sm()), navy = paint(0x2b3350, sm()), navyD = paint(0x1f2640, sm()), wht = paint(0xece8dd, sm()), whtD = paint(0xbfbbb0, sm());
  const gold = M(0xd2a83e, sm({roughness:0.4})), goldD = M(0x9c7a2c, sm({roughness:0.5}));
  const fur = M(0x2c2b2d, sm({roughness:1})), furL = M(0x424044, sm({roughness:1})), furD = M(0x1e1d1f, sm({roughness:1}));
  const skin = paint(0x7d5238, sm({roughness:0.78})), skinD = paint(0x5c3828, sm()), hairM = M(0x1d1613, sm());
  const boot = M(0x26262a, sm({roughness:0.5})), bootD = M(0x35353a, sm({roughness:0.5})), sole = M(0x1b1a1a, sm());
  const grn = paint(0x4e5a3a, sm()), grnD = paint(0x3b452c, sm()), gun = M(0x3a3d40, sm({roughness:0.5})), gunD = M(0x26282a, sm({roughness:0.6})), rub = M(0x1f1f20, sm()), metal = M(0xb4b9bc, sm({roughness:0.35})), glassM = M(0x3a5e6c, sm({roughness:0.15}));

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

  // ---------- dress-uniform helpers ----------
  const DS = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.userData = m.userData; return c; };
  const interp = (T, y) => { if(y <= T[0][1]) return T[0][0]; for(let i=1;i<T.length;i++) if(y <= T[i][1]){ const [r0,y0] = T[i-1], [r1,y1] = T[i]; return r0 + (r1-r0)*(y-y0)/(y1-y0); } return T[T.length-1][0]; };
  const CHP = [[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28]];
  const onCh = (m, th, y, out=0) => { const r = interp(CHP, y); return onEll(m, r*0.66, r, th, y, out); };        // chest surface
  const SPP = [[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12]];
  const onSp = (m, th, y, out=0) => { const r = interp(SPP, y); return onEll(m, r*0.7, r, th, y, out); };          // waist surface
  const ring = (r, t, n=14, a=6) => new THREE.TorusGeometry(r, t, a, n).rotateY(Math.PI/2);                        // faces +X
  const btn = r => new THREE.SphereGeometry(r, 10, 6).scale(0.55, 1, 1);
  function face(skin, skinD, hairM, irisC){
    A(lathe([[0,-0.04],[0.064,-0.035],[0.060,0.02],[0.055,0.065],[0.044,0.10],[0,0.115]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, J.neck);
    const HD = J.head, white = M(0xe9e4da, sm()), iris = M(irisC, sm()), lip = skinD;
    A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
    A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);
    A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.078, -0.004, 0, HD);
    A(ell(0.022, 0.014, 0.062, 14, 8), skin, 0.084, 0.099, 0, HD);
    A(ell(0.018, 0.028, 0.0105, 10, 8), skin, 0.1, 0.064, 0, HD).rotation.z = -0.3;
    A(ell(0.013, 0.011, 0.0145, 10, 8), skin, 0.110, 0.046, 0, HD);
    A(ell(0.007, 0.0045, 0.02, 10, 6), lip, 0.0935, 0.0215, 0, HD); A(ell(0.007, 0.005, 0.017, 10, 6), lip, 0.0925, 0.0145, 0, HD);
    for(const s of [-1,1]){
      A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
      A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
      A(ell(0.010, 0.0075, 0.0135, 12, 8), white, 0.0925, 0.080, 0.032*s, HD);
      A(ell(0.0045, 0.0062, 0.0062, 10, 8), iris, 0.1000, 0.080, 0.0315*s, HD);
      A(ell(0.011, 0.0042, 0.016, 12, 6), skin, 0.0935, 0.0885, 0.032*s, HD);
      A(rbox(0.008, 0.006, 0.03, 0.002), hairM, 0.101, 0.106, 0.033*s, HD).rotation.set(-0.12*s, 0.25*-s, 0);
    }
  }
  function hand(s, m, mD){
    const p = s > 0 ? 'r_' : 'l_', HA = J[p+'hand'];
    A(new THREE.CylinderGeometry(0.034, 0.033, 0.05, 14).scale(1, 1, 0.8), m, 0, 0.004, 0, HA);
    A(rbox(0.082, 0.095, 0.03, 0.013), m, 0, -0.052, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), m, 0.026, -0.036, -0.007*s, HA);
    for(const f of Object.keys(FING)){ const [fx, fy, l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), m, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.95, r*0.85, 10), m, 0, 0, 0, J[p+f+'2']);
      A(ell(0.008, 0.009, 0.005, 8, 6), m, fx, fy+0.004, 0.013*s, HA);                                             // knuckles
      if(mD) A(rbox(0.0035, 0.045, 0.003, 0.001), mD, fx*0.85, -0.055, 0.0155*s, HA); }                                   // back-of-hand lines
    A(capsule(0.04, 0.012, 0.0115, 10), m, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.011, 0.0095, 10), m, 0, 0, 0, J[p+'thumb2']);
  }
  function torso(coat){
    A(ell(0.100, 0.100, 0.15, 20, 14), coat, -0.010, -0.018, 0, J.hips);
    A(lathe([[0,-0.135],[0.150,-0.13],[0.150,-0.02],[0.140,0.02],[0.135,0.2],[0,0.205]], 28).scale(0.68, 1, 1), coat, 0, 0, 0, J.spine);
    A(lathe([[0,-0.176],[0.153,-0.172],[0.1525,-0.13],...CHP,[0,0.286]], 32).scale(0.66, 1, 1), coat, 0, 0, 0, J.chest);
  }
  function armBase(s, coat){
    const p = s > 0 ? 'r_' : 'l_', UA = J[p+'upperarm'];
    A(ell(0.05, 0.035, 0.085, 14, 10), coat, -0.012, 0, 0.08*s, J[p+'clavicle']);
    A(ell(0.058, 0.072, 0.056, 16, 12), coat, 0, -0.035, 0.008*s, UA);
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), coat, 0, 0, 0, UA);
    A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.04, 18), team, 0, -0.19, 0, UA);
  }
  const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
  const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
  const grow = (pts, k, cx=0) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
  function shoe(p, up, upD, soleM){
    const FT = J[p+'foot'], TO = J[p+'toes'];
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, soleM, FT, 0.003); plate(grow(fo, 1.025, 0.04), -0.084, -0.077, upD, FT, 0.002);
    plate(fo, -0.084, -0.046, up, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, up, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), upD, -0.066, -0.055, 0, FT);
    plate(grow(to, 1.05), -0.027, -0.013, soleM, TO, 0.003); plate(grow(to, 1.025), -0.016, -0.009, upD, TO, 0.002);
    plate(to, -0.016, 0.003, up, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, up, TO);
  }
  let seed = 4242; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

  // =====================================================================
  // SCARLET TUNIC: body, skirt, collar, belt
  // =====================================================================
  const CH = J.chest, SP = J.spine, HD = J.head, H = J.hips;
  torso(red);
  const SK = [[0.186,-0.165],[0.184,-0.12],[0.179,-0.05],[0.166,0.02],[0.152,0.09]];
  A(lathe([[0,-0.13],[0.176,-0.150],[0.186,-0.167],[0.187,-0.16],...SK.slice(1),[0,0.092]], 30).scale(0.71, 1, 1), red, 0, 0, 0, H);
  A(lathe([[0.184,-0.169],[0.1895,-0.168],[0.1895,-0.161],[0.184,-0.160]], 30).scale(0.71, 1, 1), wht, 0, 0, 0, H);
  const onSk = (m, th, y, out=0) => { const r = interp(SK, y); return onEll(m, r*0.71, r, th, y, out); };
  // white-piped front edge and the row of evenly spaced buttons
  const line = (T, sx, th, y0, y1, r, m, parent, out=0.001) => { const pts = []; for(let i=0;i<=12;i++){ const y = y0 + (y1-y0)*i/12, R = interp(T, y) + out, [x, z] = ellPt(R*sx, R, th(i/12)); pts.push(V(x, y, z)); } A(tube(pts, r, 24, 5), m, 0, 0, 0, parent); };
  line(CHP, 0.66, () => 6, -0.15, 0.25, 0.0028, wht, CH); line(SK, 0.71, () => 6, -0.163, 0.05, 0.0028, wht, H);
  for(let i=0;i<9;i++){ const y = -0.127 + i*0.042; onCh(A(btn(0.0095), gold, 0, 0, 0, CH), 0, y, 0.004); onCh(A(ring(0.0085, 0.0014, 12, 4), goldD, 0, 0, 0, CH), 0, y, 0.003); }
  for(const y of [-0.03]) onSk(A(btn(0.0095), gold, 0, 0, 0, H), 0, y, 0.004);
  // back skirt slashes: white edging and buttons
  for(const s of [-1,1]){ for(const y of [-0.02, -0.07, -0.125]){ onSk(A(rbox(0.005, 0.048, 0.03, 0.002), red, 0, 0, 0, H), 180 - s*16, y, 0.002);
      onSk(A(rbox(0.005, 0.05, 0.005, 0.0015), wht, 0, 0, 0, H), 180 - s*25, y, 0.003); onSk(A(btn(0.009), gold, 0, 0, 0, H), 180 - s*16, y, 0.007); } }
  onSk(A(rbox(0.005, 0.14, 0.005, 0.0015), wht, 0, 0, 0, H), 180, -0.08, 0.002);
  for(const s of [-1,1]) line(CHP, 0.66, t => 180 - s*(19 + 17*t*t), -0.14, 0.2, 0.002, redD, CH, 0);                       // back seams
  // stand collar, blue with white piping, small badge each side
  A(lathe([[0.066,0.245],[0.067,0.256],[0.0645,0.302],[0.058,0.305]], 24).scale(0.95, 1, 1.05), navy, -0.002, 0, 0, CH);
  for(const [y, r] of [[0.262, 0.067], [0.303, 0.0635]]) A(new THREE.TorusGeometry(r, 0.0026, 5, 28).rotateX(Math.PI/2).scale(0.95, 1, 1.05), wht, -0.002, y, 0, CH);
  for(const s of [-1,1]) onEll(A(btn(0.008), wht, 0, 0, 0, CH), 0.0605, 0.0675, s*28, 0.283, 0.001);
  // blue shoulder straps
  for(const s of [-1,1]){ const st = [V(-0.005, 0.286, 0.066*s), V(-0.006, 0.272, 0.110*s), V(-0.007, 0.257, 0.139*s), V(-0.008, 0.246, 0.156*s)];
    const up = V(0, -0.3, 0); for(let i=0;i<3;i++){ strap(CH, st[i], st[i+1], 0.05, 0.007, wht, V(0,1,0), 0.004); const q = v => v.clone().add(V(0, 0.003, 0)); strap(CH, q(st[i]), q(st[i+1]), 0.038, 0.007, navy, V(0,1,0), i == 2 ? -0.004 : 0.003); }
    A(new THREE.SphereGeometry(0.008, 10, 6), gold, -0.005, 0.292, 0.074*s, CH); }
  // white buff belt with brass plate and bayonet frog
  A(lathe([[0.140,-0.022],[0.1595,-0.020],[0.1605,0.005],[0.1595,0.030],[0.140,0.032]], 30).scale(0.70, 1, 1), wht, 0, 0, 0, SP);
  for(const y of [-0.019, 0.029]) A(new THREE.TorusGeometry(0.160, 0.0016, 4, 36).rotateX(Math.PI/2).scale(0.70, 1, 1), whtD, 0, y, 0, SP);
  A(rbox(0.009, 0.052, 0.066, 0.004), gold, 0.1145, 0.005, 0, SP); A(ring(0.017, 0.003, 18), goldD, 0.1195, 0.005, 0, SP); A(btn(0.009), wht, 0.1195, 0.005, 0, SP);
  for(const s of [-1,1]) onEll(A(rbox(0.006, 0.055, 0.012, 0.002), gold, 0, 0, 0, SP), 0.1125, 0.1605, 30*s, 0.005, 0.002);
  onEll(A(rbox(0.012, 0.12, 0.045, 0.004), wht, 0, 0, 0, H), 0.130, 0.184, -118, 0.035, 0.004);
  onEll(A(rbox(0.018, 0.17, 0.028, 0.005), boot, 0, 0, 0, H), 0.134, 0.190, -118, -0.075, 0.008); onEll(A(rbox(0.02, 0.016, 0.03, 0.003), gold, 0, 0, 0, H), 0.134, 0.190, -118, -0.162, 0.008);

  // =====================================================================
  // FACE and BEARSKIN
  // =====================================================================
  face(skin, skinD, hairM, 0x24170f);
  const bs = new THREE.Group(); HD.add(bs); bs.position.set(0.004, 0.105, 0);
  const BP = [[0.106,0.0],[0.122,0.012],[0.134,0.06],[0.143,0.13],[0.147,0.20],[0.143,0.27],[0.128,0.33],[0.098,0.375],[0.055,0.398],[0.0,0.404]];
  const low = (x, y) => y - (0.045 - 0.42*x)*Math.max(0, 1 - y/0.22);                                              // rim dips toward the nape
  const bg = lathe([[0,0.03],...BP], 40), bp = bg.attributes.position;
  for(let i=0;i<bp.count;i++){ const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), a = Math.atan2(z, x), n = 1 + 0.018*Math.sin(a*9 + y*31)*Math.sin(y*40 + a*4); bp.setXYZ(i, x*n, low(x, y), z*n*0.93); }
  bg.computeVertexNormals(); A(bg, fur, 0, 0, 0, bs);
  for(let i=0;i<230;i++){ const y = 0.012 + 0.385*Math.pow((i+0.5)/230, 0.95), a = i*2.39996, r = interp(BP, y), x = r*Math.cos(a), z = r*Math.sin(a)*0.93;
    const c = A(new THREE.ConeGeometry(0.011+rnd()*0.005, 0.05+rnd()*0.03, 5), [fur, furL, furD][i%3], 0, 0, 0, bs);
    const slope = (interp(BP, y+0.015) - interp(BP, y-0.015))/0.03;                                                // hair lies down the surface, tips lifted a little
    const nr = V(Math.cos(a), 0, Math.sin(a)), d = V(0,-1,0).addScaledVector(nr, -slope*0.9 + 0.2).normalize(); d.addScaledVector(V(-nr.z,0,nr.x), (rnd()-0.5)*0.3).normalize();
    c.position.set(x*0.985, low(x, y), z*0.985); c.quaternion.setFromUnitVectors(V(0,1,0), d); }
  // team colour: band segments round the lower sides and the feather plume on the right
  for(const s of [-1,1]){ const pts = []; for(let j=0;j<=10;j++){ const a = s*(50 + j*8)*D, y = 0.05, r = 0.144; pts.push(V(r*Math.cos(a), low(r*Math.cos(a), y), r*Math.sin(a)*0.93)); } A(tube(pts, 0.009, 20, 6), team, 0, 0, 0, bs); }
  A(lathe([[0,-0.075],[0.012,-0.07],[0.019,-0.03],[0.021,0.02],[0.017,0.06],[0.007,0.085],[0,0.088]], 12).scale(1, 1, 0.8), team, 0.0, 0.17, 0.145, bs);
  for(let i=0;i<14;i++){ const c = A(new THREE.ConeGeometry(0.008, 0.045, 5), team, 0.018*Math.cos(i*2.4), 0.115 + i*0.009, 0.149 + 0.012*Math.abs(Math.sin(i*2.4)), bs); c.rotation.set(0.25, 0, 0.35*Math.cos(i*2.4)); }
  // brass curb chain, worn under the lower lip
  const cc = new THREE.CatmullRomCurve3([V(0.018, 0.10, -0.088), V(0.034, 0.055, -0.078), V(0.068, 0.018, -0.056), V(0.094, 0.004, -0.026), V(0.1015, 0.002, 0), V(0.094, 0.004, 0.026), V(0.068, 0.018, 0.056), V(0.034, 0.055, 0.078), V(0.018, 0.10, 0.088)]);
  A(new THREE.TubeGeometry(cc, 40, 0.0035, 5, false), goldD, 0, 0, 0, HD);
  for(let i=0;i<30;i++){ const u = (i+0.5)/30, t = A(new THREE.TorusGeometry(0.0062, 0.0021, 5, 8), gold, 0, 0, 0, HD); t.position.copy(cc.getPointAt(u)); t.quaternion.setFromUnitVectors(V(1,0,0), cc.getTangentAt(u)); t.rotateX(i%2 ? 0.7 : -0.7); }

  // =====================================================================
  // ARMS: scarlet sleeves, blue cuffs with white slash; white gloves
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', FAr = J[p+'forearm'], UA = J[p+'upperarm'];
    armBase(s, red); limbSeam(UA, s, -80, [[-0.04, 0.054], [-0.12, 0.055], [-0.16, 0.053]], 0.004, 0.004, redD);
    A(capsule(LFA-0.01, 0.044, 0.036, 16, [[0.047,-0.06],[0.043,-0.14]]).scale(1, 1, 0.96), red, 0, 0, 0, FAr);
    limbSeam(FAr, s, -80, [[-0.03, 0.045], [-0.08, 0.046], [-0.16, 0.043]], 0.004, 0.004, redD);
    A(new THREE.CylinderGeometry(0.0435, 0.0425, 0.066, 18), navy, 0, -0.212, 0, FAr);
    for(const y of [-0.178, -0.244]) A(new THREE.TorusGeometry(0.0425, 0.0026, 5, 22).rotateX(Math.PI/2), wht, 0, y, 0, FAr);
    onLimb(A(rbox(0.006, 0.084, 0.032, 0.002), wht, 0, 0, 0, FAr), s, -20, -0.200, 0.0435); onLimb(A(rbox(0.006, 0.076, 0.024, 0.002), red, 0, 0, 0, FAr), s, -20, -0.200, 0.045);
    for(let i=0;i<4;i++) onLimb(A(btn(0.006), gold, 0, 0, 0, FAr), s, -20, -0.172 - i*0.019, 0.049);
    hand(s, wht, whtD);
  }

  // =====================================================================
  // LEGS: dark blue trousers with a scarlet stripe, polished boots
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.084, 0.058, 18, [[0.084,-0.09],[0.076,-0.22],[0.066,-0.33]]).scale(1, 1, 0.9), navy, 0, 0, 0, TH);
    A(lathe([[0,-0.402],[0.056,-0.40],[0.057,-0.385],[0.056,-0.28],[0.058,-0.14],[0.058,-0.02],[0.05,0.03],[0,0.05]], 18).scale(1.05, 1, 0.95), navy, 0, 0, 0, SH);
    limbSeam(TH, s, 0, [[-0.10, 0.0765], [-0.22, 0.0695], [-0.33, 0.061], [-0.42, 0.055]], 0.022, 0.006, red);
    limbSeam(SH, s, 0, [[0.0, 0.0555], [-0.14, 0.0565], [-0.28, 0.0545], [-0.392, 0.0555]], 0.022, 0.006, red);
    limbSeam(TH, s, 90, [[-0.10, 0.085], [-0.22, 0.078], [-0.33, 0.068], [-0.41, 0.060]], 0.004, 0.005, navyD);     // front crease
    limbSeam(SH, s, 90, [[-0.01, 0.0615], [-0.14, 0.0615], [-0.28, 0.0595], [-0.39, 0.0605]], 0.004, 0.005, navyD);
    A(lathe([[0,-0.42],[0.047,-0.415],[0.047,-0.38],[0,-0.379]], 18).scale(1.15, 1, 1), boot, 0, 0, 0, SH);
    shoe(p, boot, bootD, sole);
    A(rbox(0.05, 0.014, 0.088, 0.003), sole, -0.04, -0.088, 0, FT); A(ell(0.036, 0.02, 0.043, 14, 8), bootD, 0.07, 0.003, 0, TO);
    const sn = V(0.573, 0.819, 0), sd = Math.atan2(-0.07, 0.1);
    for(let i=0;i<5;i++){ const t = 0.1 + i*0.19; A(rbox(0.005, 0.004, 0.04, 0.0012), sole, 0.05+0.1*t+sn.x*0.002, 0.02-0.07*t+sn.y*0.002, 0, FT).rotation.z = sd; }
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

  // =====================================================================
  // L85A2 with fixed bayonet (rifle joint; x along the bore, pistol grip at the origin)
  // =====================================================================
  const R = J.rifle;
  extrude([[-0.35,0.022],[-0.35,-0.095],[-0.325,-0.098],[-0.27,-0.062],[-0.225,-0.054],[0.075,-0.052],[0.095,-0.03],[0.095,0.022]], 0.040, gun, 0, R, 0.005);   // pressed-steel body
  A(rbox(0.014, 0.126, 0.044, 0.005), rub, -0.355, -0.035, 0, R);
  A(rbox(0.115, 0.05, 0.047, 0.006), grn, -0.275, -0.006, 0, R);                                                    // cheek piece
  A(rbox(0.09, 0.03, 0.044, 0.004), gun, -0.170, -0.066, 0, R);                                                     // magazine housing
  extrude([[-0.205,-0.07],[-0.140,-0.07],[-0.134,-0.12],[-0.120,-0.17],[-0.105,-0.212],[-0.168,-0.232],[-0.186,-0.18],[-0.199,-0.125]], 0.026, gunD, 0, R, 0.004);
  A(rbox(0.07, 0.011, 0.031, 0.003), gun, -0.137, -0.226, 0, R).rotation.z = 0.3;
  for(const k of [0,1,2]) A(rbox(0.004, 0.11, 0.029, 0.001), gun, -0.182 + k*0.017, -0.13 , 0, R).rotation.z = 0.16;
  extrude([[-0.022,-0.05],[0.03,-0.05],[0.022,-0.09],[0.005,-0.152],[-0.034,-0.146],[-0.024,-0.1]], 0.032, grn, 0, R, 0.006);                                // pistol grip
  for(let i=0;i<4;i++) A(rbox(0.026, 0.003, 0.034, 0.001), grnD, -0.004 - i*0.003, -0.092 - i*0.013, 0, R).rotation.z = 0.15;
  A(tube([V(0.02,-0.092,0), V(0.05,-0.094,0), V(0.074,-0.085,0), V(0.078,-0.05,0)], 0.0035, 14, 6), gun, 0, 0, 0, R); A(rbox(0.005, 0.026, 0.006, 0.0015), gunD, 0.045, -0.064, 0, R).rotation.z = 0.2;
  extrude([[0.085,0.024],[0.085,-0.050],[0.11,-0.058],[0.285,-0.046],[0.30,-0.03],[0.30,0.022]], 0.05, grn, 0, R, 0.008);                                       // handguard
  for(const s of [-1,1]) for(let i=0;i<6;i++) A(rbox(0.016, 0.009, 0.004, 0.0015), grnD, 0.125 + i*0.028, 0.006, 0.0255*s, R);
  A(rbox(0.08, 0.02, 0.004, 0.001), gunD, -0.16, 0.0, 0.0205, R); A(rbox(0.012, 0.012, 0.02, 0.003), gunD, -0.095, 0.004, 0.028, R);                         // ejection port, cocking handle
  for(const x of [-0.21, -0.06, 0.06]) add(cyl(0.004, 0.004, 0.044, 8), metal, x, -0.036, 0, R).rotation.x = Math.PI/2;
  for(const x of [0.02]) add(cyl(0.008, 0.008, 0.046, 10), gunD, x, -0.02, 0, R).rotation.x = Math.PI/2;
  rod(R, V(0.09, 0, 0), V(0.40, 0, 0), 0.009, gun, 12); rod(R, V(0.29, 0.02, 0), V(0.335, 0.02, 0), 0.007, gun, 10); A(rbox(0.024, 0.04, 0.018, 0.003), gun, 0.33, 0.01, 0, R);
  A(rbox(0.012, 0.022, 0.006, 0.0015), gunD, 0.33, 0.038, 0, R); rod(R, V(0.39, 0, 0), V(0.43, 0, 0), 0.0125, gunD, 12);
  // low optical sight on its rail
  A(rbox(0.13, 0.008, 0.02, 0.002), gunD, 0.0, 0.026, 0, R); A(rbox(0.10, 0.026, 0.030, 0.005), gun, 0.0, 0.042, 0, R);
  rod(R, V(-0.062, 0.046, 0), V(-0.045, 0.046, 0), 0.0145, rub, 12); rod(R, V(0.048, 0.046, 0), V(0.066, 0.046, 0), 0.0165, gunD, 12); rod(R, V(0.066, 0.046, 0), V(0.0672, 0.046, 0), 0.0135, glassM, 12);
  // bayonet: tubular handle over the muzzle, bright blade offset below
  rod(R, V(0.405, 0, 0), V(0.49, 0, 0), 0.0155, gun, 12); A(rbox(0.02, 0.034, 0.024, 0.004), gun, 0.478, -0.01, 0, R);
  extrude([[0.482,-0.004],[0.482,-0.030],[0.60,-0.032],[0.655,-0.014],[0.62,-0.004]], 0.007, metal, 0, R, 0.0015);
  // white parade sling pulled tight along the rifle's flat side
  strapPath(R, [V(-0.30, 0.0, 0.0265), V(-0.12, 0.012, 0.027), V(0.12, 0.004, 0.0295), V(0.27, -0.01, 0.0295)], 0.026, 0.004, wht, V(0, 0, -0.5));
  for(const [x,y] of [[-0.30,0],[0.27,-0.01]]) A(rbox(0.014, 0.034, 0.012, 0.003), gold, x, y, 0.025, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
