// Greek Evzone in ceremonial dress: jointed figure in the slow high step, M1 Garand on the right shoulder.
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
  // slow ceremonial step: left leg planted, right leg swung up high in front, left arm swung forward
  J.hips.position.y = 0.963;
  J.chest.rotation.set(0, 0, 1*D);
  ik2(J.l_thigh, J.l_shin, V(0.0, 0.095, -0.085), V(1, 0, -0.1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(0.745, 0.60, 0.10), V(0.4, 1, 0), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, 0, 50*D));
  root.updateMatrixWorld(true);
  const ls = J.l_upperarm.getWorldPosition(new THREE.Vector3());
  ik2(J.l_upperarm, J.l_forearm, ls.add(V(0.535, -0.06, -0.10)), V(0, -1, -0.5), LUA, LFA, 1);
  for(const f of Object.keys(FING)){ J['l_'+f].rotation.set(-12*D, 0, 0); J['l_'+f+'2'].rotation.set(-16*D, 0, 0); }
  J.l_thumb.rotation.set(-14*D, 0, 14*D);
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
  shoulderRifle(1, -0.41, -0.105, V(0.315, 1.08, 0.205), 62, V(0, 0, -1), V(-0.8, -0.8, 0.9));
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
  id:'gr-evzone', nation:'Greece', name:'Evzone Ceremonial Guard',
  role:'Ceremonial guard in kilt and tasselled cap, M1 Garand (jointed, ready to animate)',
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
  const wht = paint(0xe6e2d6, sm()), whtF = paint(0xf0ece2), whtD = paint(0xc4c0b4, sm()), navy = paint(0x26304f, sm()), cream = paint(0xe0cf9c, sm()), gold = M(0xc9a040, sm({roughness:0.45}));
  const scar = paint(0xb3221f, sm()), scarD = paint(0x86191a, sm()), blu = paint(0x3a6cb8, sm()), silk = M(0x26262a, sm({roughness:0.6})), silkL = M(0x3b3b42, sm({roughness:0.6}));
  const skin = paint(0xc99470, sm({roughness:0.78})), skinD = paint(0xa56c54, sm()), hairM = M(0x2a1f1a, sm()), leather = M(0x2a2725, sm({roughness:0.5}));
  const sole = M(0x3a2c22, sm()), nail = M(0x8d9092, sm({roughness:0.4}));
  const wood = paint(0x7a4a2a, sm()), woodD = paint(0x5f371f, sm()), gun = M(0x3c4042, sm({roughness:0.5})), gunD = M(0x25282a, sm({roughness:0.6})), metal = M(0xb4b9bc, sm({roughness:0.35}));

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
  // SHIRT, WAISTCOAT (fermeli) and BELT
  // =====================================================================
  const CH = J.chest, SP = J.spine, HD = J.head;
  torso(wht);
  A(lathe([[0.066,0.25],[0.066,0.262],[0.0635,0.292],[0.058,0.296]], 20).scale(0.95, 1, 1.05), wht, -0.004, 0, 0, CH);
  for(let i=0;i<5;i++) onCh(A(btn(0.006), whtD, 0, 0, 0, CH), 0, -0.03 + i*0.045, 0.002);
  const navyDS = DS(navy);
  const vest = (T, k, half, parent, sx) => A(new THREE.LatheGeometry(T.map(([r,y]) => new THREE.Vector2(r+k, y)), 36, (90+half)*D, (360-2*half)*D).scale(sx, 1, 1), navyDS, 0, 0, 0, parent);
  vest(CHP.slice(0, 7), 0.007, 17, CH, 0.66);
  vest([[0.157,-0.008],[0.157,0.01],[0.155,0.04],[0.153,0.12]], 0.007, 14, SP, 0.7);
  // gold braid along the front edges, cream scroll embroidery over chest and back
  for(const s of [-1,1]){
    const e1 = [], e2 = []; for(let i=0;i<=10;i++){ const y = -0.09 + i*0.033, r = interp(CHP, y) + 0.009;
      for(const [L, a] of [[e1, 18], [e2, 24]]){ const [x, z] = ellPt(r*0.66, r, s*a); L.push(V(x, y, z)); } }
    A(tube(e1, 0.004, 26, 5), gold, 0, 0, 0, CH); A(tube(e2, 0.0025, 26, 5), cream, 0, 0, 0, CH);
    for(let i=0;i<8;i++){ const y = -0.075 + i*0.036;
      onCh(A(ring(0.013, 0.0024), cream, 0, 0, 0, CH), s*33, y, 0.009); onCh(A(btn(0.005), gold, 0, 0, 0, CH), s*33, y, 0.009);
      if(i > 0 && i < 7) onCh(A(ring(0.010, 0.0022), i%2 ? gold : cream, 0, 0, 0, CH), s*47, y+0.016, 0.009);
      onCh(A(ring(0.014, 0.0024), cream, 0, 0, 0, CH), 180 - s*12, y, 0.009);
      if(i < 7){ onCh(A(ring(0.010, 0.0022), gold, 0, 0, 0, CH), 180 - s*26, y+0.016, 0.009); } }
    for(let i=1;i<3;i++) onSp(A(ring(0.011, 0.0024), cream, 0, 0, 0, SP), s*32, 0.045 + i*0.03, 0.009);
    // false sleeves of the waistcoat hanging down the back
    const fs = new THREE.Object3D(); fs.position.set(-0.100, 0.03, 0.098*s); fs.rotation.set(0, 0.62*s, -0.04);
    fs.updateMatrix(); const onFs = (m, y, z) => { m.position.set(-0.007, y, z); m.updateMatrix(); m.applyMatrix4(fs.matrix); return m; };
    for(let i=0;i<9;i++){ const y = -0.15 + i*0.037, bk = m => { m.geometry.translate(0.007, 0, 0); return m; };
      onFs(bk(A(new THREE.BoxGeometry(0.012, 0.0372, 0.075), navy, 0, 0, 0, CH)), y, 0);
      for(const z of [-0.031, 0.031]) onFs(A(new THREE.BoxGeometry(0.005, 0.0372, 0.005), gold, 0, 0, 0, CH), y, z); }
    for(let i=0;i<9;i++) onFs(A(ring(0.012, 0.0024), cream, 0, 0, 0, CH), -0.15 + i*0.037, 0);
    onFs(A(rbox(0.005, 0.006, 0.07, 0.0015), gold, 0, 0, 0, CH), -0.172, 0);
  }
  // black leather belt with a brass buckle
  A(lathe([[0.150,-0.012],[0.168,-0.010],[0.169,0.018],[0.168,0.046],[0.150,0.048]], 30).scale(0.71, 1, 1), leather, 0, 0, 0, SP);
  A(rbox(0.008, 0.05, 0.058, 0.004), gold, 0.1225, 0.018, 0, SP); A(rbox(0.006, 0.028, 0.034, 0.002), leather, 0.1255, 0.018, 0, SP); A(rbox(0.006, 0.006, 0.03, 0.002), gold, 0.128, 0.018, 0, SP);

  // =====================================================================
  // NECK, FACE, CAP (farion) with long silk tassel
  // =====================================================================
  face(skin, skinD, hairM, 0x3b2a1c);
  A(new THREE.SphereGeometry(1, 18, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.4*Math.PI).scale(0.1005, 0.114, 0.0815), hairM, 0.006, 0.088, 0, HD);
  for(const s of [-1,1]){ A(rbox(0.02, 0.04, 0.005, 0.002), hairM, 0.022, 0.082, 0.0785*s, HD).rotation.y = 0.12*s;
    A(ell(0.0065, 0.0045, 0.016, 10, 6), hairM, 0.0985, 0.0305, 0.013*s, HD).rotation.x = 0.3*s; }                 // moustache
  const cap = new THREE.Group(); HD.add(cap); cap.position.set(0.004, 0.122, 0); cap.rotation.z = 0.08;
  A(lathe([[0.0,-0.004],[0.1,-0.002],[0.105,0.0],[0.104,0.03],[0.1,0.07],[0.094,0.1],[0.084,0.112],[0.05,0.117],[0,0.118]], 28).scale(1, 1, 0.86), scar, 0, 0, 0, cap);
  A(new THREE.CylinderGeometry(0.1072, 0.1085, 0.022, 28, 1, true).scale(1, 1, 0.86), team, 0, 0.013, 0, cap);      // team band
  A(new THREE.TorusGeometry(0.0865, 0.003, 5, 28).rotateX(Math.PI/2).scale(1, 1, 0.86), scarD, 0, 0.11, 0, cap);
  onEll(A(cyl(0.017, 0.017, 0.006, 16).rotateZ(Math.PI/2), gold, 0, 0, 0, cap), 0.1, 0.086, 0, 0.062, 0.002); onEll(A(ring(0.017, 0.0028, 16), cream, 0, 0, 0, cap), 0.1, 0.086, 0, 0.062, 0.005);
  A(new THREE.SphereGeometry(0.014, 10, 8), silk, 0, 0.12, 0, cap);
  // tassel: strands over the left edge, down past the ear, resting on the left shoulder and chest
  for(let i=0;i<20;i++){ const u = (i-9.5)/9.5, j = (i%3)*0.004;
    A(tube([V(0, 0.122, 0), V(0.012+u*0.012, 0.127+j, -0.045), V(0.02+u*0.022, 0.112+j, -0.088), V(0.022+u*0.026, 0.05, -0.108-j), V(0.03+u*0.028, -0.06, -0.113-j), V(0.05+u*0.03, -0.17, -0.122-j), V(0.098+u*0.03-Math.abs(u)*0.004, -0.27+j, -0.128-j), V(0.142+u*0.026, -0.36-(i%4)*0.008, -0.128-j)], 0.0042, 30, 5), i%3 ? silk : silkL, 0, 0, 0, cap); }
  A(ring(0.02, 0.006, 14).rotateY(0).rotateZ(Math.PI/2).scale(1.35, 1, 0.8), gold, 0.02, 0.042, -0.108, cap);

  // =====================================================================
  // ARMS: wide-sleeved shirt; HANDS bare
  // =====================================================================
  const wDS = DS(wht);
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', FAr = J[p+'forearm'], UA = J[p+'upperarm'];
    armBase(s, wht);
    for(const a of [-70, 0, 70]) limbSeam(UA, s, a, [[-0.02, 0.057], [-0.10, 0.0555], [-0.165, 0.053]], 0.004, 0.004, whtD);
    A(ell(0.046, 0.05, 0.045, 14, 10), wht, 0, 0, 0, FAr);
    A(capsule(LFA-0.02, 0.036, 0.029, 14), skin, 0, 0, 0, FAr);
    // bell sleeve: opens toward the wrist and hangs toward the ground
    const dn = V(0,-1,0).applyQuaternion(FAr.getWorldQuaternion(new THREE.Quaternion()).invert()); dn.y = 0; const hang = dn.length(); if(hang > 0) dn.normalize();
    const nA = 36, nT = 8, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let k=0;k<=nA;k++){ const t = i/nT, a = k/nA*Math.PI*2, cx = Math.cos(a), cz = Math.sin(a), dd = Math.max(0, cx*dn.x + cz*dn.z);
      const r = 0.045 + 0.026*t + (k%2 ? 0.005*t : 0) + 0.075*hang*Math.pow(t, 1.5)*dd*dd;
      pos.push(cx*r, 0.01 - t*0.225, cz*r); }
    for(let i=0;i<nT;i++) for(let k=0;k<nA;k++){ const a = i*(nA+1)+k, b = a+1, c = a+nA+1, d = c+1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); A(cuv(g), wDS, 0, 0, 0, FAr);
    const hem = []; for(let k=0;k<nA;k++){ const o = (nT*(nA+1)+k)*3; hem.push(V(pos[o], pos[o+1], pos[o+2])); }
    A(tube(hem, 0.0028, 72, 5, true), whtD, 0, 0, 0, FAr);
    hand(s, skin, null);
  }

  // =====================================================================
  // LEGS: white wool stockings, black silk garters; red shoes with pom-poms and hobnails
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.055, 18, [[0.088,-0.09],[0.079,-0.22],[0.064,-0.33]]).scale(1, 1, 0.93), wht, 0, 0, 0, TH);
    A(capsule(0.37, 0.054, 0.038, 18, [[0.054,-0.05],[0.056,-0.13],[0.047,-0.24],[0.039,-0.33]]).scale(1, 1, 0.94), wht, 0, 0, 0, SH);
    A(ell(0.036, 0.085, 0.044, 14, 10), wht, -0.022, -0.125, 0, SH); A(ell(0.02, 0.035, 0.036, 12, 8), wht, 0.04, 0.0, 0, SH);
    for(const a of [-90]) limbSeam(SH, s, a, [[-0.05, 0.057], [-0.13, 0.060], [-0.22, 0.052], [-0.34, 0.041]], 0.004, 0.004, whtD);
    A(new THREE.CylinderGeometry(0.0575, 0.0585, 0.022, 20), silk, 0, -0.062, 0, SH);                                // garter
    A(new THREE.TorusGeometry(0.0585, 0.003, 5, 22).rotateX(Math.PI/2), silkL, 0, -0.062, 0, SH);
    onLimb(A(new THREE.SphereGeometry(0.011, 10, 8), silk, 0, 0, 0, SH), s, 25, -0.064, 0.06);
    for(let i=0;i<7;i++){ const a = 25 + (i-3)*5, q = a*D, y1 = -0.175 - (i%2)*0.008; rod(SH, V(0.06*Math.sin(25*D), -0.066, 0.06*s*Math.cos(25*D)), V(0.0585*Math.sin(q), y1, 0.0585*s*Math.cos(q)), 0.0035, i%2 ? silkL : silk, 5); }
    shoe(p, scar, scarD, sole);
    for(const k of [-1,1]) A(tube([V(-0.06, 0.012, 0.02*k), V(-0.02, 0.022, 0.043*k), V(0.04, 0.021, 0.036*k), V(0.055, 0.02, 0.0)], 0.0035, 16, 5), scarD, 0, 0, 0, FT);
    A(tube([V(0.07, -0.002, 0), V(0.105, 0.014, 0), V(0.112, 0.045, 0)], 0.017, 12, 8), scar, 0, 0, 0, TO);          // turned-up toe
    const pc = V(0.085, 0.048, 0); A(new THREE.IcosahedronGeometry(0.047, 2), silk, pc.x, pc.y, pc.z, TO);            // pom-pom
    for(let i=0;i<80;i++){ const y = 1 - 2*(i+0.5)/80, a = i*2.39996, q = Math.sqrt(1-y*y), d = V(q*Math.cos(a), y, q*Math.sin(a)); if(d.y < -0.6) continue;
      const c = A(new THREE.ConeGeometry(0.0125, 0.017, 6), i%3 ? silk : silkL, 0, 0, 0, TO); c.position.copy(pc).addScaledVector(d, 0.049); c.quaternion.setFromUnitVectors(V(0,1,0), d); }
    for(const x of [-0.05, -0.015, 0.02, 0.055, 0.09, 0.125]) for(const z of [-0.027, 0, 0.027]) add(cyl(0.005, 0.005, 0.004, 7), nail, x, -0.0945, z, FT);
    for(const x of [0.02, 0.055]) for(const z of [-0.027, 0, 0.027]) add(cyl(0.005, 0.005, 0.004, 7), nail, x, -0.0265, z, TO);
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
  // KILT (foustanella): one mesh per pleat, draped over the raised right thigh (hips space, after BULK)
  // =====================================================================
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  function kiltPt(th, t, k=0){
    const e = Math.pow(t, 0.82), c = Math.cos(th), z0 = Math.sin(th);
    let x = (0.150 + 0.185*e + k)*c, y = 0.100 - 0.45*t, z = (0.212 + 0.165*e + k)*z0;
    const u = Math.abs(z - 0.10), w = (1 - sst(0.13, 0.27, u))*sst(0.05, 0.45, c);
    if(w > 0){ const R = 0.145, drop = u < R ? R - Math.sqrt(R*R - u*u*0.9) : R*0.684 + (u-R)*2.2;
      const lx = 0.150*c + 0.325*t + k*0.3, ly = 0.100 - 0.110*t*t - 0.012*t + 0.014*Math.sin(t*Math.PI) - drop*sst(0, 0.5, t) + k;
      x += (lx-x)*w; y += (ly-y)*w; }
    return V(x, y, z);
  }
  const nP = 60, nT = 9, kM = DS(whtF);
  for(let i=0;i<nP;i++){
    const pos = [], a0 = i/nP*Math.PI*2, da = Math.PI*2/nP, row = [];
    for(let j=0;j<=nT;j++){ const t = j/nT, h = 0.005 + 0.017*t; row.push([kiltPt(a0, t, 0), kiltPt(a0+da*0.68, t, h), kiltPt(a0+da*1.02, t, 0)]); }
    const T = (a,b,c) => pos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z);
    for(let j=0;j<nT;j++) for(let q=0;q<2;q++){ const a = row[j][q], b = row[j][q+1], c = row[j+1][q], d = row[j+1][q+1]; T(a,b,c); T(b,d,c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); A(cuv(g), kM, 0, 0, 0, J.hips);
  }
  // blue and white fringe hanging from the belt over the left front of the kilt
  for(let i=0;i<16;i++){ const th = (-64 + i*2.3)*D, pts = []; for(let j=0;j<=7;j++) pts.push(kiltPt(th, j/7*0.66 + (i%2)*0.012*j/7, 0.012 + 0.018*j/7*0.66)); pts[0].y += 0.03;
    A(tube(pts, 0.0042, 14, 5), i%4 < 2 ? blu : whtD, 0, 0, 0, J.hips); }

  // =====================================================================
  // M1 GARAND with fixed bayonet (rifle joint; x along the bore, trigger at the origin)
  // =====================================================================
  const R = J.rifle;
  extrude([[-0.405,-0.045],[-0.40,-0.166],[-0.30,-0.146],[-0.13,-0.092],[-0.075,-0.088],[-0.045,-0.066],[0.10,-0.06],[0.36,-0.036],[0.36,-0.006],[0.09,-0.004],[-0.06,-0.012],[-0.12,-0.032],[-0.2,-0.034]], 0.044, wood, 0, R, 0.008);
  A(rbox(0.008, 0.124, 0.042, 0.003), gun, -0.406, -0.105, 0, R).rotation.z = 0.04;
  for(const y of [-0.075, -0.14]) add(cyl(0.004, 0.004, 0.003, 8), metal, -0.4105, y, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.26, 0.03, 0.036, 0.005), gun, -0.005, 0.006, 0, R);                                                      // receiver
  A(rbox(0.07, 0.012, 0.024, 0.003), gunD, 0.045, 0.021, 0, R);                                                     // clip well
  A(rbox(0.05, 0.014, 0.016, 0.004), gunD, -0.035, 0.022, 0, R);                                                    // bolt
  A(rbox(0.035, 0.022, 0.03, 0.004), gun, -0.105, 0.026, 0, R); A(rbox(0.006, 0.018, 0.012, 0.002), gunD, -0.105, 0.043, 0, R);
  for(const s of [-1,1]) add(cyl(0.011, 0.011, 0.01, 12), gunD, -0.105, 0.026, 0.02*s, R).rotation.x = Math.PI/2;   // sight knobs
  A(rbox(0.13, 0.012, 0.006, 0.002), gunD, 0.05, 0.004, 0.021, R); A(rbox(0.012, 0.01, 0.026, 0.003), gun, 0.0, 0.008, 0.032, R);   // op rod + handle
  A(tube([V(-0.045,-0.066,0), V(-0.035,-0.096,0), V(0.0,-0.1,0), V(0.03,-0.092,0), V(0.04,-0.062,0)], 0.0035, 18, 6), gun, 0, 0, 0, R);
  A(rbox(0.006, 0.026, 0.007, 0.002), gunD, -0.008, -0.078, 0, R).rotation.z = 0.25; A(rbox(0.13, 0.008, 0.026, 0.002), gun, 0.0, -0.066, 0, R);
  rod(R, V(0.12, 0, 0), V(0.70, 0, 0), 0.0095, gun, 12);                                                            // barrel
  rod(R, V(0.13, 0.006, 0), V(0.36, 0.005, 0), 0.0195, wood, 14); rod(R, V(0.375, 0.002, 0), V(0.555, 0.0, 0), 0.0185, wood, 14);
  for(const x of [0.366, 0.56]) rod(R, V(x-0.008, -0.004, 0), V(x+0.008, -0.004, 0), 0.0225, gun, 14);
  rod(R, V(0.36, -0.02, 0), V(0.66, -0.018, 0), 0.0085, gun, 10); rod(R, V(0.565, -0.018, 0), V(0.675, -0.018, 0), 0.0115, gunD, 12); // op rod, gas cylinder
  A(rbox(0.018, 0.032, 0.014, 0.003), gun, 0.655, -0.006, 0, R); A(rbox(0.02, 0.012, 0.022, 0.003), gun, 0.655, 0.013, 0, R); A(rbox(0.012, 0.018, 0.004, 0.001), gunD, 0.655, 0.026, 0, R);
  for(const z of [-0.009, 0.009]) A(rbox(0.014, 0.02, 0.003, 0.001), gunD, 0.655, 0.026, z, R);
  A(rbox(0.1, 0.022, 0.02, 0.005), woodD, 0.635, -0.034, 0, R); A(rbox(0.008, 0.052, 0.022, 0.002), gun, 0.688, -0.014, 0, R);       // bayonet grip, guard
  extrude([[0.69,-0.024],[0.69,-0.042],[0.84,-0.04],[0.875,-0.026]], 0.006, metal, 0, R, 0.0015);
  // white parade sling, tight under the stock
  strapPath(R, [V(-0.31,-0.151,0), V(-0.2,-0.128,0), V(-0.05,-0.112,0), V(0.03,-0.110,0), V(0.13,-0.075,0), V(0.35,-0.044,0)], 0.028, 0.004, whtF, V(0, 0.4, 0));
  for(const [x,y] of [[-0.31,-0.15],[0.35,-0.041]]) A(new THREE.TorusGeometry(0.013, 0.003, 5, 10).rotateY(Math.PI/2), gun, x, y, 0, R);
  A(rbox(0.018, 0.008, 0.034, 0.002), gold, -0.12, -0.118, 0, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
