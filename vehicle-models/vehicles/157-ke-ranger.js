// Kenyan wildlife ranger: lean figure in khaki bush shirt, shorts and long socks, scanning through binoculars held
// in the left hand with a G3-type rifle tucked under the right arm. Same jointed base figure. +X front, +Y up, +Z right.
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
  // place a foot by its toe joint: pitch > 0 lifts the heel while the toes stay flat on the ground
  function plant(p, toeX, toeZ, yaw, pitch, pole, lift=0){
    const q = qEuler(0, yaw*D, -pitch*D, 'YZX');
    const ank = V(toeX, 0.027 + lift, toeZ).sub(V(0.145, -0.068, 0).applyQuaternion(q));
    ik2(J[p+'thigh'], J[p+'shin'], ank, pole, LTH, LSH, -1);
    setWQ(J[p+'foot'], q); setWQ(J[p+'toes'], qEuler(0, yaw*D, 0)); root.updateMatrixWorld(true);
  }
  // hand closed round a bar of radius r: gc = bar centre, Xd = thumb side along the bar, Yd = towards the wrist
  function onBar(gc, Xd, Yd, s, r){
    const X = Xd.clone().normalize(), Y = Yd.clone(); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
    return m.setPosition(gc.clone().sub(V(-0.004, -0.072, -(0.016 + r)*s).applyMatrix4(m)));
  }
  function fingers(s, c, th){
    const p = s > 0 ? 'r_' : 'l_';
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*c[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*c[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*th[0]*D, 0, 34*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*th[1]*D, 0, 0);
  }
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  function reach(p, m, pole){ m.decompose(rp, rq, sc); ik2(J[p+'upperarm'], J[p+'forearm'], rp, pole, LUA, LFA, 1); setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true); }
  function hold(name, p, W){ const j = joint(name, p+'hand', 0, 0, 0); J[p+'hand'].matrixWorld.clone().invert().multiply(W).decompose(j.position, j.quaternion, sc); root.updateMatrixWorld(true); return j; }
  // easy upright stance, left foot forward, head turned a little along the glasses
  J.hips.position.set(0, 0.950, 0);
  J.hips.rotation.set(0, -9*D, 0);
  J.spine.rotation.set(0, 4*D, 1*D);
  J.chest.rotation.set(0, 6*D, 0);
  J.neck.rotation.set(0, 3*D, -2*D);
  J.head.rotation.set(0, 4*D, 1*D);
  J.l_clavicle.rotation.set(6*D, -10*D, 0);
  plant('l_', 0.285, -0.125, 7, 0, V(1, 0, -0.1));
  plant('r_', 0.03, 0.165, -26, 0, V(1, 0, 0.45));
  fingers(1, {index:[6,4], middle:[76,88], ring:[80,88], pinky:[84,86]}, [62, 34]); J.r_index.rotation.z = 50*D;
  fingers(-1, {index:[56,62], middle:[58,64], ring:[60,66], pinky:[62,70]}, [52, 36]);
  // rifle: right hand on the pistol grip, stock clamped between ribs and upper arm, muzzle low
  const qR = qEuler(-6*D, -9*D, -13*D, 'YZX'), up = V(0.25, 0.97, 0).normalize();
  const RW = new THREE.Matrix4().compose(V(0.300, 1.175, 0.300), qR, V(1,1,1));
  const X = up.clone().applyQuaternion(qR), Y = V(-0.97, 0.25, 0.10).applyQuaternion(qR);
  reach('r_', onBar(V(0.028, -0.108, 0).applyMatrix4(RW), X, Y, 1, 0.015), V(-0.7, -0.35, 1));
  hold('rifle', 'r_', RW);
  // binoculars at the eyes, gripped round the left barrel
  const hq = new THREE.Quaternion(); J.head.getWorldQuaternion(hq);
  const BW = new THREE.Matrix4().compose(J.head.localToWorld(V(0.118, 0.079, 0)), hq, V(1,1,1));
  reach('l_', onBar(V(0.066, -0.002, -0.036).applyMatrix4(BW), V(-1, 0, 0).applyQuaternion(hq), V(0, -0.86, -0.5).applyQuaternion(hq), -1, 0.024), V(0.15, -0.9, -1));
  hold('binoculars', 'l_', BW);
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
  id:'ke-ranger', name:'Kenyan Ranger', nation:'Kenya',
  role:'Bush ranger and scout with G3-type rifle and binoculars (jointed)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  const uni = paint(0xa8965f, sm()), uniD = paint(0x8c7c4c, sm()), shorts = paint(0x9a8854, sm()), shortD = paint(0x7f6f43, sm());
  const sock = paint(0x4f6038, sm()), sockD = paint(0x415030, sm());
  const rigM = paint(0x586140, sm()), rigD = paint(0x454d32, sm()), web = paint(0x6d7049, sm());
  const felt = paint(0x8a7750, sm({side:THREE.DoubleSide})), feltD = paint(0x65563a, sm());
  const leath = paint(0x6b4226, sm()), leathD = paint(0x4c2e1b, sm());
  const skin = paint(0x6e4830, sm({roughness:0.72})), skinD = paint(0x563623, sm()), brow = M(0x17110e, sm()), lip = paint(0x5f3630, sm());
  const nail = M(0xa67c68, sm()), eyeW = M(0xe6dfd2, sm()), iris = M(0x1d120b, sm());
  const bootM = paint(0x744a2b, sm()), bootD = paint(0x583720, sm()), sole = M(0x2b2420, sm()), lace = M(0x3b2a1e, sm());
  const blk = M(0x2c2e2e, sm({roughness:0.6})), gun = M(0x3a3d3f, sm({roughness:0.5})), gunD = M(0x25272a, sm({roughness:0.6}));
  const rub = M(0x232322, sm()), metal = M(0x74787a, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  const isCamo = () => false;
  const A = (geo, mat, x, y, z, parent) => { if(isCamo(mat)) cuv(geo); return add(geo, mat, x, y, z, parent); };
  const lathe = (pts, seg=16) => new THREE.LatheGeometry((pts[0][1] > pts[pts.length-1][1] ? pts.slice().reverse() : pts).map(p => new THREE.Vector2(Math.max(p[0], 0.0004), p[1])), seg);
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
  function limbSeam(parent, s, ang, pts, w=0.005, t=0.004, mat=uniD){ const a = ang*D, dir = V(Math.sin(a), 0, s*Math.cos(a));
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
  A(ell(0.112, 0.108, 0.162, 20, 14), shorts, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), shorts, 0.0, -0.085, 0, H);                    // crotch
  A(lathe([[0.168,-0.078],[0.184,-0.07],[0.186,-0.05],[0.178,0.0],[0.168,0.05],[0.162,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), shorts, -0.004, 0, 0, H); // blouse skirt
  A(lathe([[0.18,-0.082],[0.19,-0.078],[0.19,-0.064],[0.186,-0.06]], 24).scale(0.7, 1, 1), shorts, -0.004, 0, 0, H); // hem
  // front placket + buttons, side vents
  A(rbox(0.008, 0.13, 0.03, 0.003), shorts, 0.128, -0.01, 0.006, H).rotation.y = 0;
  for(const y of [-0.05, 0.01]) add(C(0.006, 0.004, 10), blk, 0.133, y, 0.006, H).rotation.z = Math.PI/2;
  for(const s of [-1,1]) A(rbox(0.05, 0.004, 0.004, 0.0015), shorts, -0.005, -0.06, 0.182*s, H);

  // =====================================================================
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.151,0.04],[0.146,0.072],[0.135,0.095],[0.13,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.112],[0.150,-0.110],[0.166,-0.100],[0.167,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }


  // ---------- bush shirt: breast pockets, epaulettes, yoke, placket ----------
  const S0 = [0.1125, 0.170];
  for(const th of [-33, 33]){
    onEll(A(rbox(0.014, 0.085, 0.08, 0.005), uni, 0, 0, 0, CH), S0[0], S0[1], th, 0.085, 0.004); onEll(A(rbox(0.018, 0.028, 0.086, 0.005), uniD, 0, 0, 0, CH), S0[0], S0[1], th, 0.125, 0.006);
    onEll(add(C(0.005, 0.004, 8), leathD, 0, 0, 0, CH), S0[0], S0[1], th, 0.118, 0.016).rotation.z = Math.PI/2;
  }
  A(rbox(0.008, 0.30, 0.028, 0.003), uniD, 0.1115, 0.05, 0, CH); for(const y of [-0.05, 0.03, 0.11, 0.18]) add(C(0.005, 0.004, 8), leathD, 0.117, y, 0, CH).rotation.z = Math.PI/2;
  A(ell(0.012, 0.03, 0.022, 10, 8), skin, 0.070, 0.245, 0, CH);                         // open neck
  for(const s of [-1,1]){
    A(rbox(0.05, 0.009, 0.085, 0.003), uniD, -0.004, 0.262, 0.115*s, CH).rotation.x = 0.42*s; A(rbox(0.054, 0.012, 0.022, 0.003), team, -0.004, 0.252, 0.137*s, CH).rotation.x = 0.42*s;   // epaulettes with slide
    // H-harness
    A(new THREE.TorusGeometry(0.122, 0.009, 8, 22, Math.PI), rigM, 0.0, 0.158, 0.088*s, CH).scale.set(1.0, 1, 2.2);
    strap(CH, V(0.122, 0.165, 0.088*s), V(0.113, -0.14, 0.080*s), 0.036, 0.007, rigM, V(1, 0, 0.3*s), 0.02); strap(CH, V(-0.122, 0.165, 0.088*s), V(-0.116, -0.14, 0.050*s), 0.036, 0.007, rigM, V(-1, 0, 0.2*s), 0.02);
    A(rbox(0.012, 0.02, 0.044, 0.003), metal, 0.121, 0.03, 0.084*s, CH); A(rbox(0.01, 0.014, 0.04, 0.003), web, 0.123, 0.15, 0.088*s, CH);
  }
  strap(CH, V(-0.126, 0.11, -0.08), V(-0.126, 0.11, 0.08), 0.03, 0.006, rigM, V(-1, 0, 0));
  // team-colour panel across the back yoke
  strap(CH, V(-0.129, 0.155, -0.068), V(-0.129, 0.155, 0.068), 0.036, 0.008, team, V(-1, 0, 0));
  // hand-held radio on the left harness strap, whistle on the right one
  A(rbox(0.028, 0.075, 0.045, 0.005), rigD, 0.140, 0.055, -0.092, CH); A(rbox(0.024, 0.04, 0.04, 0.005), gunD, 0.140, 0.105, -0.092, CH);
  rod(CH, V(0.140, 0.12, -0.104), V(0.158, 0.215, -0.090), 0.005, blk, 8, 0.0035); add(C(0.006, 0.014, 8), blk, 0.14, 0.13, -0.082, CH);
  add(C(0.007, 0.03, 8), metal, 0.130, 0.085, 0.088, CH); A(tube([V(0.13,0.10,0.088), V(0.139,0.125,0.092), V(0.13,0.15,0.088)], 0.0018, 10, 4), leathD, 0, 0, 0, CH);

  // ---------- belt and pouches ----------
  A(lathe([[0.170,0.034],[0.1765,0.037],[0.1765,0.078],[0.170,0.081]], 26).scale(0.7, 1, 1), rigM, -0.004, 0, 0, H);
  A(rbox(0.012, 0.046, 0.052, 0.004), metal, 0.121, 0.057, 0, H); A(rbox(0.014, 0.028, 0.032, 0.003), rigD, 0.122, 0.057, 0, H);
  const cb = (th, y, o, m) => onEll(m, 0.122, 0.176, th, y, o);
  for(const th of [-62, -34, 38]){                                                // G3 magazine pouches
    cb(th, 0.018, 0.022, A(rbox(0.046, 0.125, 0.066, 0.008), rigM, 0, 0, 0, H)); cb(th, 0.066, 0.025, A(rbox(0.053, 0.042, 0.071, 0.006), rigD, 0, 0, 0, H));
    cb(th, 0.035, 0.05, A(rbox(0.006, 0.04, 0.018, 0.002), web, 0, 0, 0, H)); cb(th, 0.026, 0.054, add(C(0.0055, 0.004, 8), metal, 0, 0, 0, H)).rotation.z = Math.PI/2;
  }
  cb(-128, 0.0, 0.032, A(ell(0.038, 0.078, 0.058, 14, 10), rigM, 0, 0, 0, H)); cb(-128, 0.078, 0.032, add(C(0.015, 0.03, 10), blk, 0, 0, 0, H)); cb(-128, 0.022, 0.032, A(rbox(0.08, 0.018, 0.118, 0.004), web, 0, 0, 0, H));  // canteen
  // rump pouch with a rolled groundsheet strapped under it
  cb(180, 0.045, 0.045, A(rbox(0.085, 0.12, 0.20, 0.014), rigM, 0, 0, 0, H)); cb(180, 0.092, 0.048, A(rbox(0.095, 0.035, 0.21, 0.010), rigD, 0, 0, 0, H));
  for(const s of [-1,1]){ const b = cb(180, 0.05, 0.090, A(rbox(0.008, 0.075, 0.020, 0.002), web, 0, 0, 0, H)); b.position.z = 0.055*s; const c = cb(180, 0.04, 0.095, A(rbox(0.008, 0.02, 0.028, 0.002), metal, 0, 0, 0, H)); c.position.z = 0.055*s; }
  add(C(0.034, 0.25, 16), uniD, -0.166, -0.040, 0, H).rotation.x = Math.PI/2;
  for(const s of [-1,1]){ A(new THREE.TorusGeometry(0.036, 0.0045, 6, 18).scale(1, 1, 2.4), leath, -0.166, -0.040, 0.06*s, H); add(C(0.022, 0.006, 12), shortD, -0.166, -0.040, 0.126*s, H).rotation.x = Math.PI/2; }
  // cartridge loops on the belt, both sides: brass case, bullet and leather loop each
  for(const t0 of [57, -103]) for(let i=0;i<6;i++){ const th = t0 + i*5.4;
    cb(th, 0.050, 0.011, add(C(0.0062, 0.050, 10), mats.brass, 0, 0, 0, H)); cb(th, 0.084, 0.011, add(cyl(0.0015, 0.0052, 0.020, 10), metal, 0, 0, 0, H));
    cb(th, 0.054, 0.011, A(rbox(0.017, 0.022, 0.0155, 0.003), leath, 0, 0, 0, H)); }
  // trouser-belt keepers and hem stitching on the shirt
  for(const th of [-16, 16, 152, -152]) cb(th, 0.057, 0.003, A(rbox(0.010, 0.054, 0.014, 0.002), web, 0, 0, 0, H));
  for(let i=0;i<14;i++) onEll(A(rbox(0.004, 0.004, 0.022, 0.001), shortD, 0, 0, 0, H), 0.131, 0.187, -65 + i*10, -0.050, 0.001);
  // sheath knife on the right side
  cb(98, -0.035, 0.014, A(rbox(0.018, 0.15, 0.036, 0.005), leath, 0, 0, 0, H)); cb(98, 0.052, 0.016, A(rbox(0.024, 0.012, 0.044, 0.003), metal, 0, 0, 0, H)); cb(98, 0.10, 0.016, A(C(0.012, 0.09, 10), leathD, 0, 0, 0, H)); cb(98, 0.147, 0.016, add(C(0.014, 0.010, 10), metal, 0, 0, 0, H));

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.074, 0.076, 0.062, 20, 14), skin, 0.024, 0.036, 0, HD);                  // jaw
  A(ell(0.026, 0.021, 0.028, 12, 8), skin, 0.08, -0.006, 0, HD);                   // chin
  A(ell(0.026, 0.013, 0.062, 14, 8), skin, 0.084, 0.102, 0, HD);                   // brow ridge
  A(ell(0.018, 0.027, 0.0105, 10, 8), skin, 0.1, 0.064, 0, HD).rotation.z = 0.25; // nose
  A(ell(0.012, 0.0105, 0.018, 10, 8), skin, 0.110, 0.045, 0, HD);
  A(rbox(0.008, 0.0055, 0.034, 0.0025), lip, 0.0945, 0.0215, 0, HD); A(rbox(0.008, 0.0065, 0.03, 0.003), lip, 0.0935, 0.0145, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.008, 0.0065, 0.0125, 12, 8), eyeW, 0.0945, 0.080, 0.031*s, HD);         // eye, iris, upper lid, brow
    A(ell(0.003, 0.0052, 0.0052, 10, 8), iris, 0.1015, 0.080, 0.0305*s, HD);
    A(ell(0.0085, 0.004, 0.0145, 10, 6), skinD, 0.0955, 0.0865, 0.031*s, HD);
    A(rbox(0.008, 0.0065, 0.03, 0.002), brow, 0.1045, 0.1045, 0.032*s, HD).rotation.set(-0.12*s, 0.3*s, 0);
  }
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.38*Math.PI).scale(0.101, 0.115, 0.082), brow, 0.008, 0.088, 0, HD); // hair at the back
  // brim: a sheet running out from the crown; ang(ph) = its rise in radians, len(ph) = its width
  function brim(cx, cy, rx, rz, ang, len, mat, edge, edgeR){
    const nP = 56, nR = 5, pos = [], idx = [], rim = [];
    const pt = (ph, t) => { const a = ang(ph), L = len(ph)*t, k = Math.sin(t*Math.PI)*0.004;
      return V(cx + Math.cos(ph)*(rx + L*Math.cos(a)), cy + L*Math.sin(a) + k, Math.sin(ph)*(rz + L*Math.cos(a))); };
    for(const side of [0, 1]) for(let i=0;i<=nR;i++) for(let j=0;j<=nP;j++){ const p = pt(j/nP*Math.PI*2, i/nR); pos.push(p.x, p.y - side*0.004, p.z); }
    const N = (nR+1)*(nP+1);
    for(let i=0;i<nR;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c, a+N, c+N, b+N, b+N, c+N, d+N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g);
    add(g, mat, 0, 0, 0, HD);
    for(let j=0;j<nP;j++) rim.push(pt(j/nP*Math.PI*2, 1).add(V(0, -0.002, 0)));
    A(tube(rim, edgeR, 90, 5, true), edge, 0, 0, 0, HD);
    return pt;
  }
  A(rbox(0.007, 0.0055, 0.036, 0.0025), brow, 0.0985, 0.0300, 0, HD);              // thin moustache
  // ---------- slouch hat: creased felt crown, wide brim pinned up on the left ----------
  { const g = lathe([[0.106,0.112],[0.108,0.118],[0.1065,0.16],[0.102,0.205],[0.094,0.232],[0.078,0.245],[0.05,0.249],[0.025,0.25],[0,0.25]], 32).scale(1.03, 1, 0.87);
    const P = g.attributes.position;                                                  // centre dent and front pinch
    for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = Math.max(0, (y-0.17)/0.08);
      P.setY(i, y - 0.030*t*Math.exp(-(z*z)/0.0009)*(0.6 + 0.4*Math.exp(-x*x/0.006)) - 0.010*t*Math.max(0, -x/0.1)); P.setZ(i, z*(1 - 0.22*t*Math.max(0, x/0.1))); }
    g.computeVertexNormals(); A(g, felt, 0.006, 0, 0, HD); }
  const pin = ph => { let d = Math.abs(((ph - 1.58*Math.PI + Math.PI) % (2*Math.PI) + 2*Math.PI) % (2*Math.PI) - Math.PI)/D; const t = Math.max(0, Math.min(1, (74 - d)/36)); return t*t*(3 - 2*t); };
  const bp = brim(0.006, 0.122, 0.106, 0.090, ph => (-7 + 9*Math.max(0, Math.cos(ph)) + 86*pin(ph))*D, ph => 0.092, felt, feltD, 0.0032);
  A(lathe([[0.107,0.126],[0.1115,0.128],[0.1105,0.156],[0.1055,0.158]], 30).scale(1.03, 1, 0.87), team, 0.006, 0, 0, HD);   // team hat band
  { const q = bp(1.5*Math.PI, 0.72); add(C(0.012, 0.006, 14), mats.brass, q.x, q.y, q.z - 0.003, HD).rotation.x = Math.PI/2; add(C(0.007, 0.028, 10), mats.brass, q.x, q.y, q.z + 0.010, HD).rotation.x = Math.PI/2; }  // plain stud holding the brim up
  for(const s of [-1,1]) for(const x of [-0.016, 0.016]) add(C(0.0042, 0.006, 8), mats.brass, 0.006+x, 0.182, 0.0895*s, HD).rotation.x = Math.PI/2;   // vents
  A(tube([V(0.02,0.119,0.092), V(0.028,0.05,0.083), V(0.055,-0.018,0.055), V(0.080,-0.029,0), V(0.055,-0.018,-0.055), V(0.028,0.05,-0.083), V(0.02,0.119,-0.092)], 0.0030, 40, 5), leath, 0, 0, 0, HD); // chin strap
  A(rbox(0.006, 0.012, 0.010, 0.002), metal, 0.050, -0.012, 0.062, HD);

  // =====================================================================
  // ARMS and HANDS (short rolled sleeves, bare forearms)
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, 0, 0.08*s, CL);
    A(ell(0.063, 0.066, 0.061, 20, 14), uni, 0, -0.026, 0.004*s, UA);
    A(capsule(LUA, 0.028, 0.039, 16, [[0.049,-0.11],[0.045,-0.2]]).scale(1, 1, 0.95), skin, 0, 0, 0, UA);
    A(lathe([[0.03,0.02],[0.054,0.0],[0.056,-0.10],[0.057,-0.205],[0.046,-0.207]], 18).scale(1, 1, 0.96), uni, 0, 0, 0, UA);
    A(lathe([[0.056,-0.176],[0.061,-0.179],[0.0615,-0.205],[0.059,-0.211],[0.046,-0.211]], 18).scale(1, 1, 0.96), uniD, 0, 0, 0, UA);    // turned-up cuff
    A(new THREE.CylinderGeometry(0.0595, 0.0595, 0.042, 18).scale(1, 1, 0.97), team, 0, -0.145, 0, UA);
    limbSeam(UA, s, -60, [[-0.04, 0.054], [-0.12, 0.056]]);
    A(ell(0.036, 0.036, 0.034, 12, 8), skin, -0.006, -LUA, 0, UA);
    A(capsule(LFA, 0.041, 0.0275, 16, [[0.043,-0.06],[0.035,-0.16]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    A(capsule(0.03, 0.031, 0.031, 12).scale(1, 1, 0.8), skin, 0, 0.016, 0, HA);        // bare hand: wrist
    A(rbox(0.08, 0.092, 0.028, 0.012), skin, 0, -0.052, 0, HA);
    A(ell(0.036, 0.034, 0.009, 12, 8), skin, 0, -0.06, 0.012*s, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.95, r*0.82, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.95, r*0.8, r*0.5, 8, 6), skinD, 0, 0, r*0.62*s, J[p+f]);
      A(rbox(r*1.1, 0.010, 0.002, 0.0008), nail, 0, -l2 - r*0.1, r*0.8*s, J[p+f+'2']);
    }
    A(capsule(0.04, 0.0125, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.010, 0.011, 0.002, 0.0008), nail, 0, -0.034, 0.0092*s, J[p+'thumb2']);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0335, 0.0335, 0.018, 16), leath, 0, -0.222, 0, FAr); onLimb(add(C(0.017, 0.012, 14), metal, 0, 0, 0, FAr), s, 0, -0.222, 0.034).rotation.z = Math.PI/2; } // watch
    else for(const [y, m] of [[-0.212, mats.red], [-0.219, brow], [-0.226, sock]]) A(new THREE.TorusGeometry(0.0285, 0.0036, 5, 16).rotateX(Math.PI/2), m, 0, y, 0, FAr);  // beaded bracelet
  }

  // =====================================================================
  // LEGS: bush shorts, bare knees, long socks with garter flashes, ankle boots
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.078, 0.053, 18, [[0.080,-0.09],[0.074,-0.22],[0.061,-0.33],[0.054,-0.38]]).scale(1, 1, 0.93), skin, 0, 0, 0, TH);
    A(lathe([[0.05,0.06],[0.084,0.03],[0.092,-0.08],[0.095,-0.18],[0.0985,-0.262],[0.0985,-0.268],[0.070,-0.262]], 22).scale(1, 1, 0.94), shorts, 0, 0, 0, TH);
    A(lathe([[0.097,-0.236],[0.1005,-0.238],[0.1015,-0.268],[0.096,-0.271],[0.070,-0.266]], 22).scale(1, 1, 0.94), shortD, 0, 0, 0, TH);   // hem
    onLimb(A(rbox(0.018, 0.095, 0.085, 0.006), shorts, 0, 0, 0, TH), s, -4, -0.165, 0.090); onLimb(A(rbox(0.014, 0.03, 0.091, 0.005), shortD, 0, 0, 0, TH), s, -4, -0.115, 0.095);
    onLimb(add(C(0.0055, 0.005, 8), leathD, 0, 0, 0, TH), s, -4, -0.12, 0.104).rotation.z = Math.PI/2;
    limbSeam(TH, s, 90, [[-0.05, 0.090], [-0.14, 0.0935], [-0.235, 0.0975]], 0.005, 0.004, shortD);   // pressed crease
    A(ell(0.024, 0.036, 0.031, 20, 16), skin, 0.040, 0.002, 0, SH);                       // kneecap
    A(capsule(0.2, 0.046, 0.044, 16, [[0.049,-0.04],[0.052,-0.09]]).scale(1, 1, 0.95), skin, 0, 0, 0, SH);
    A(lathe([[0.040,-0.33],[0.0455,-0.31],[0.047,-0.26],[0.055,-0.17],[0.059,-0.11],[0.0565,-0.065],[0.050,-0.062]], 18).scale(1, 1, 0.96), sock, 0, 0, 0, SH);
    A(ell(0.036, 0.085, 0.042, 14, 10), sock, -0.022, -0.128, 0, SH);                   // calf
    A(lathe([[0.056,-0.058],[0.0625,-0.060],[0.0665,-0.080],[0.0665,-0.112],[0.059,-0.116]], 20).scale(1.06, 1, 0.98), sockD, -0.004, 0, 0, SH);     // turnover
    for(const y of [-0.075, -0.097]) A(new THREE.TorusGeometry(0.0665, 0.0022, 5, 22).rotateX(Math.PI/2).scale(1.06, 1, 0.98), web, -0.004, y, 0, SH);
    for(const [y, w, x] of [[-0.128, 0.040, 0.0625], [-0.142, 0.022, 0.0635]]) onLimb(A(rbox(0.012, 0.046, w, 0.002), team, 0, 0, 0, SH), s, 0, y, x);                  // garter flashes
    for(let i=0;i<8;i++) limbSeam(SH, s, 22 + i*45, [[-0.13, 0.0585], [-0.18, 0.0545], [-0.26, 0.0475]], 0.004, 0.003, sockD);                 // rib knit
    A(new THREE.TorusGeometry(0.049, 0.008, 6, 18).rotateX(Math.PI/2).scale(1.08, 1, 1), sock, 0, -0.290, 0, SH);                              // sock rolled at the boot top
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.049,-0.335],[0.051,-0.308],[0.052,-0.300],[0.0004,-0.299]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.052,-0.318],[0.0555,-0.313],[0.0555,-0.300],[0.052,-0.296]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH); // padded collar
    A(rbox(0.01, 0.09, 0.032, 0.004), bootD, 0.057, -0.345, 0, SH);                  // tongue / lace panel
    for(let i=0;i<3;i++){ const y = -0.375 + i*0.027;
      for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.04, 0.0012), lace, 0.063, y, 0, SH); l.rotation.x = k*0.5; }
      for(const k of [-1,1]) add(C(0.0035, 0.008, 6), metal, 0.058, y, 0.021*k, SH).rotation.x = Math.PI/2; }
    A(new THREE.TorusGeometry(0.012, 0.003, 4, 10), bootD, -0.061, -0.294, 0, SH).rotation.y = Math.PI/2;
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
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.18, 1.12], spine:[1.20, 1.10], chest:[1.22, 1.10], neck:[1.08, 1.08], clavicle:[1.2, 1.45],
    upperarm:[1.12, 1.12], forearm:[1.08, 1.08], thigh:[1.14, 1.10], shin:[1.08, 1.08], foot:[1.08,1.12], toes:[1.08,1.12]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.33*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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
  // G3-TYPE RIFLE: stamped receiver, green furniture, cocking tube over the barrel, drum rear sight
  // =====================================================================
  const R = J.rifle, grn = paint(0x5f6b42, sm()), grnD = paint(0x4a5434, sm());
  A(rbox(0.30, 0.040, 0.030, 0.007), gun, 0.110, 0.006, 0, R); A(rbox(0.29, 0.016, 0.022, 0.006), gun, 0.110, 0.030, 0, R);
  for(const s of [-1,1]) A(rbox(0.26, 0.008, 0.005, 0.002), gunD, 0.110, 0.012, 0.0155*s, R);               // pressed ribs
  A(rbox(0.145, 0.034, 0.028, 0.004), grnD, 0.045, -0.030, 0, R);                                            // grip frame
  A(rbox(0.078, 0.036, 0.031, 0.004), gun, 0.158, -0.028, 0, R); extrude([[0.128,-0.03],[0.186,-0.03],[0.190,-0.10],[0.200,-0.176],[0.142,-0.184],[0.132,-0.10]], 0.025, metal, 0, R, 0.004);
  for(const x of [0.150, 0.170]) A(rbox(0.006, 0.10, 0.028, 0.002), gun, x, -0.105, 0, R).rotation.z = 0.08;
  A(rbox(0.064, 0.009, 0.029, 0.003), gunD, 0.171, -0.181, 0, R).rotation.z = 0.13; A(rbox(0.008, 0.032, 0.016, 0.002), gunD, 0.118, -0.056, 0, R);        // mag floor, catch
  extrude([[0.018,-0.04],[0.064,-0.04],[0.052,-0.085],[0.036,-0.160],[-0.008,-0.158],[0.004,-0.105],[0.008,-0.07]], 0.030, grn, 0, R, 0.006);
  A(rbox(0.058, 0.006, 0.014, 0.002), grnD, 0.086, -0.082, 0, R); A(rbox(0.006, 0.042, 0.012, 0.002), grnD, 0.112, -0.063, 0, R); A(rbox(0.005, 0.028, 0.007, 0.002), gunD, 0.080, -0.058, 0, R).rotation.z = 0.2;
  add(C(0.007, 0.033, 10), gunD, 0.030, -0.028, 0, R).rotation.x = Math.PI/2; A(rbox(0.024, 0.006, 0.004, 0.0015), metal, 0.040, -0.026, -0.0165, R);
  A(rbox(0.055, 0.014, 0.003, 0.001), gunD, 0.150, 0.006, 0.0165, R); A(rbox(0.045, 0.009, 0.003, 0.001), metal, 0.150, 0.006, 0.0178, R);
  // fixed stock
  A(rbox(0.030, 0.056, 0.036, 0.005), gunD, -0.048, 0.002, 0, R);
  extrude([[-0.055,0.026],[-0.17,0.024],[-0.312,0.016],[-0.318,-0.112],[-0.296,-0.116],[-0.20,-0.052],[-0.12,-0.026],[-0.055,-0.022]], 0.036, grn, 0, R, 0.007);
  A(rbox(0.014, 0.138, 0.040, 0.005), rub, -0.321, -0.048, 0, R); for(const s of [-1,1]) add(C(0.008, 0.004, 10), metal, -0.24, -0.02, 0.0185*s, R).rotation.x = Math.PI/2;
  // handguard, barrel, cocking tube with handle, sights, flash hider
  extrude([[0.258,0.016],[0.470,0.013],[0.470,-0.018],[0.440,-0.026],[0.290,-0.030],[0.258,-0.024]], 0.040, grn, 0, R, 0.008);
  for(let i=0;i<6;i++) A(rbox(0.006, 0.020, 0.043, 0.002), grnD, 0.290 + i*0.030, -0.008, 0, R);
  add(C(0.0088, 0.24, 12), gun, 0.560, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0115, 0.27, 12), gun, 0.385, 0.028, 0, R).rotation.z = Math.PI/2; add(C(0.0125, 0.012, 12), gunD, 0.522, 0.028, 0, R).rotation.z = Math.PI/2;
  rod(R, V(0.440, 0.028, -0.006), V(0.446, 0.036, -0.042), 0.0052, metal, 8); A(rbox(0.018, 0.012, 0.018, 0.003), gunD, 0.448, 0.037, -0.046, R);
  A(rbox(0.030, 0.044, 0.018, 0.004), gunD, 0.500, 0.014, 0, R); add(new THREE.TorusGeometry(0.014, 0.0032, 6, 18), gunD, 0.500, 0.056, 0, R).rotation.y = Math.PI/2; A(rbox(0.004, 0.018, 0.003, 0.001), metal, 0.500, 0.050, 0, R);
  A(rbox(0.030, 0.012, 0.024, 0.003), gunD, 0.005, 0.040, 0, R); add(C(0.0135, 0.022, 14), gunD, 0.005, 0.054, 0, R).rotation.x = 0.25; for(const s of [-1,1]) A(rbox(0.026, 0.02, 0.003, 0.001), gunD, 0.005, 0.050, 0.0135*s, R);
  add(C(0.0112, 0.050, 12), gunD, 0.690, 0, 0, R).rotation.z = Math.PI/2; for(let i=0;i<3;i++) add(C(0.0122, 0.004, 12), gun, 0.672 + i*0.013, 0, 0, R).rotation.z = Math.PI/2;
  // sling hanging slack under the rifle, front swivel to stock
  add(new THREE.TorusGeometry(0.010, 0.0025, 6, 12), metal, 0.480, -0.018, -0.014, R); add(new THREE.TorusGeometry(0.010, 0.0025, 6, 12), metal, -0.275, -0.092, -0.016, R);
  { const c = new THREE.CatmullRomCurve3([V(0.480,-0.026,-0.016), V(0.420,-0.110,-0.022), V(0.300,-0.205,-0.028), V(0.150,-0.250,-0.030), V(0.0,-0.250,-0.030), V(-0.150,-0.195,-0.024), V(-0.275,-0.100,-0.016)]).getPoints(16);
    for(let i=0;i<c.length-1;i++) strap(R, c[i], c[i+1], 0.026, 0.004, leath, V(0, 0, 1).cross(c[i+1].clone().sub(c[i])), 0.004); }

  // =====================================================================
  // BINOCULARS (joint in the left hand) and neck strap
  // =====================================================================
  const BN = J.binoculars, bg = paint(0x4a5240, sm());
  for(const s of [-1,1]){ const z = 0.036*s, bar = (r, r2, x, L, m) => add(C(r, L, 16, r2), m, x, 0, z, BN).rotation.z = -Math.PI/2;
    add(C(0.0165, 0.022, 14), rub, 0.002, 0, z*0.88, BN).rotation.z = Math.PI/2; add(C(0.0145, 0.02, 14), gunD, 0.018, 0, z*0.9, BN).rotation.z = Math.PI/2;
    A(rbox(0.050, 0.044, 0.044, 0.010), bg, 0.050, 0, z, BN); bar(0.0205, 0.0255, 0.100, 0.055, bg); bar(0.0268, 0.0268, 0.132, 0.016, rub); bar(0.0225, 0.0225, 0.1405, 0.002, glassM);
    A(rbox(0.010, 0.008, 0.008, 0.002), metal, 0.040, 0.004, 0.0605*s, BN); }
  rod(BN, V(0.030, 0.006, 0), V(0.105, 0.006, 0), 0.0085, gunD, 12); add(C(0.0135, 0.016, 14), rub, 0.036, 0.008, 0, BN).rotation.z = Math.PI/2; for(const x of [0.056, 0.094]) A(rbox(0.012, 0.010, 0.040, 0.003), gunD, x, 0.004, 0, BN);
  root.updateMatrixWorld(true);
  for(const s of [-1,1]){ const a = CH.worldToLocal(BN.localToWorld(V(0.040, 0.002, 0.063*s)));
    A(tube([a, V(a.x*0.93, a.y - 0.10, 0.074*s), V(0.150, 0.270, 0.078*s), V(0.085, 0.305, 0.083*s), V(0.0, 0.318, 0.080*s), V(-0.062, 0.312, 0.045*s), V(-0.084, 0.305, 0)], 0.0042, 34, 6), leath, 0, 0, 0, CH); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
