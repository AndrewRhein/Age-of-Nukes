// Colombian counter-guerrilla trooper, wading: mid-stride, trousers soaked, Galil ACE held crosswise above and
// ahead of the head in both hands. Same jointed base figure as the marine. Axes: +X front, +Y up, +Z his right.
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
  // wading: hips low, chest pushed forward, right leg driving through the water, left heel just leaving the bottom
  J.hips.position.set(0, 0.868, 0);
  J.hips.rotation.set(0, 7*D, -5*D);
  J.spine.rotation.set(0, -4*D, -5*D);
  J.chest.rotation.set(0, -3*D, 3*D);
  J.neck.rotation.set(0, 0, 1*D);
  J.head.rotation.set(0, 8*D, 7*D);
  J.r_clavicle.rotation.set(-15*D, -4*D, 0);
  J.l_clavicle.rotation.set(15*D, 4*D, 0);
  plant('r_', 0.40, 0.155, -7, 0, V(1, 0, 0.12));
  plant('l_', -0.17, -0.135, 9, 32, V(1, 0, -0.15), 0.005);
  // both hands hold the rifle like a bar: right on the stock tube, left under the handguard
  fingers(1, {index:[72,84], middle:[76,86], ring:[78,86], pinky:[80,84]}, [58, 40]);
  fingers(-1, {index:[56,76], middle:[58,80], ring:[58,78], pinky:[52,72]}, [44, 40]);
  const qR = qEuler(4*D, 78*D, 7*D, 'YZX');
  const RW = new THREE.Matrix4().compose(V(0.315, 1.905, 0.115), qR, V(1,1,1));
  const bore = V(1,0,0).applyQuaternion(qR), wrist = V(-0.42, -0.9, 0);
  reach('r_', onBar(V(-0.092, -0.004, 0).applyMatrix4(RW), bore, wrist, 1, 0.017), V(0.25, -0.5, 1));
  reach('l_', onBar(V(0.30, -0.004, 0).applyMatrix4(RW), bore.clone().negate(), wrist, -1, 0.026), V(0.25, -0.5, -1));
  hold('rifle', 'r_', RW);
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
  id:'co-jungle', name:'Colombian Jungle Trooper', nation:'Colombia',
  role:'Counter-guerrilla rifleman, wading with Galil ACE held high (jointed)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function marpat(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, ex = size*(0.6+r()), ey = size*(0.4+r()*0.8);
        for(let j=0;j<ex*ey*0.8;j++){ const px = Math.floor(cx+(r()+r()-1)*ex), py = Math.floor(cy+(r()+r()-1)*ey);
          const bw = 1+Math.floor(r()*2), bh = 1+Math.floor(r()*2);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(px+ox, py+oy, bw, bh); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  // blocky green / tan / brown digital pattern; the wet version is the same cloth soaked dark
  const uni = marpat(23, '#6f7a4a', [['#3f5730', 30, 9], ['#a3946a', 15, 6], ['#5a452e', 17, 6], ['#22261c', 10, 4]], '#5f6a42');
  const wet = marpat(23, '#434b31', [['#28371f', 30, 9], ['#61583f', 15, 6], ['#382b1e', 17, 6], ['#171a14', 10, 4]], '#3a4229');
  const rigM = paint(0x4b5433, sm()), rigD = paint(0x3a4229, sm()), web = paint(0x6e6d49, sm());
  const pack = paint(0x525b38, sm()), packD = paint(0x3f472c, sm()), ponch = paint(0x7a7850, sm());
  const leath = paint(0x7a4e2c, sm()), leathD = paint(0x5a381f, sm()), wood = paint(0x9a6a3a, sm());
  const skin = paint(0xb07a54, sm({roughness:0.78})), skinD = paint(0x91603f, sm()), brow = M(0x1f1713, sm()), lip = paint(0x8e5743, sm());
  const nail = M(0xcfa184, sm()), eyeW = M(0xe9e4da, sm()), iris = M(0x2a1a10, sm()), fpaint = paint(0x3d4a2b, sm());
  const bootM = paint(0x35352f, sm()), bootD = paint(0x4a5136, sm()), sole = M(0x232220, sm()), lace = M(0x55573f, sm());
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
  const isCamo = m => m === uni || m === wet;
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
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.151,0.04],[0.146,0.072],[0.135,0.095],[0.13,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.112],[0.150,-0.110],[0.166,-0.100],[0.167,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }


  // ---------- chest rig: low bib with five magazine pouches, H-harness ----------
  const F0 = [0.114, 0.174], F1 = [0.124, 0.184];
  for(const s of [-1,1]) plate(crescent(F0[0], F0[1], F1[0]-0.003, F1[1]-0.002, s > 0 ? 60 : -150, s > 0 ? 150 : -60, 12), -0.075, -0.03, web, CH, 0.003);  // side straps
  plate(crescent(F0[0], F0[1], F1[0], F1[1], -66, 66, 16), -0.115, 0.055, rigM, CH, 0.005);
  for(const y of [-0.105, 0.03]) plate(crescent(F1[0]-0.003, F1[1]-0.003, F1[0]+0.003, F1[1]+0.003, -64, 64, 16), y, y+0.014, web, CH, 0.002);
  for(const th of [-44, -22, 0, 22, 44]){
    onEll(A(rbox(0.044, 0.125, 0.064, 0.009), rigM, 0, 0, 0, CH), F1[0], F1[1], th, -0.045, 0.02);
    onEll(A(rbox(0.05, 0.036, 0.068, 0.007), rigD, 0, 0, 0, CH), F1[0], F1[1], th, 0.014, 0.023);
    onEll(A(rbox(0.006, 0.05, 0.016, 0.002), web, 0, 0, 0, CH), F1[0], F1[1], th, -0.012, 0.049);
    onEll(add(C(0.0055, 0.004, 8), metal, 0, 0, 0, CH), F1[0], F1[1], th, -0.028, 0.053).rotation.z = Math.PI/2;
    onEll(A(rbox(0.004, 0.005, 0.056, 0.0015), rigD, 0, 0, 0, CH), F1[0], F1[1], th, -0.085, 0.042);
  }
  for(const s of [-1,1]){
    // team-colour tape along the rig's side
    for(const tc of [72, 88, 104]) plate(crescent(F1[0]-0.004, F1[1]-0.004, F1[0]+0.004, F1[1]+0.006, s*tc-6, s*tc+6, 5), -0.07, -0.035, team, CH, 0.002);
    // pack straps over the shoulders, running down to the rig
    A(new THREE.TorusGeometry(0.124, 0.010, 8, 22, Math.PI), rigM, 0.0, 0.156, 0.094*s, CH).scale.set(1.02, 1, 2.6);
    A(ell(0.064, 0.013, 0.030, 14, 8), rigD, -0.005, 0.281, 0.094*s, CH);
    strap(CH, V(0.126, 0.165, 0.094*s), V(0.118, 0.04, 0.088*s), 0.042, 0.008, rigM, V(1, 0, 0.2*s), 0.02);
    A(rbox(0.012, 0.022, 0.05, 0.003), blk, 0.131, 0.125, 0.093*s, CH);
    A(rbox(0.012, 0.012, 0.046, 0.003), web, 0.131, 0.09, 0.092*s, CH);
  }
  strap(CH, V(0.129, 0.105, -0.092), V(0.129, 0.105, 0.092), 0.02, 0.005, web, V(1, 0, 0));      // sternum strap
  A(rbox(0.012, 0.028, 0.036, 0.004), blk, 0.133, 0.105, 0, CH);
  // compass pouch on the left strap, smoke grenade on the right strap
  A(rbox(0.026, 0.05, 0.045, 0.007), rigD, 0.143, 0.165, -0.094, CH); A(rbox(0.03, 0.016, 0.048, 0.004), rigM, 0.144, 0.187, -0.094, CH);
  A(C(0.017, 0.07, 12), ponch, 0.148, 0.165, 0.094, CH); add(C(0.0175, 0.012, 12), team, 0.148, 0.172, 0.094, CH);
  add(C(0.008, 0.018, 8), metal, 0.148, 0.207, 0.094, CH); A(rbox(0.005, 0.045, 0.01, 0.002), metal, 0.162, 0.195, 0.094, CH).rotation.z = 0.2;

  // ---------- belt ----------
  A(lathe([[0.170,0.03],[0.176,0.033],[0.176,0.072],[0.170,0.075]], 26).scale(0.7, 1, 1), rigM, -0.004, 0, 0, H);
  A(rbox(0.012, 0.044, 0.055, 0.004), blk, 0.121, 0.052, 0, H);
  for(const s of [-1,1]) A(rbox(0.01, 0.046, 0.012, 0.003), web, 0.116, 0.052, 0.05*s, H);
  // canteen in cover on the right rear, field-dressing pouch on the right side
  const cb = (th, y, o, m) => onEll(m, 0.122, 0.175, th, y, o);
  cb(128, 0.0, 0.03, A(ell(0.036, 0.075, 0.055, 14, 10), rigM, 0, 0, 0, H)); cb(128, 0.075, 0.03, add(C(0.015, 0.03, 10), blk, 0, 0, 0, H));
  cb(128, 0.02, 0.03, A(rbox(0.076, 0.018, 0.114, 0.004), web, 0, 0, 0, H));
  cb(84, 0.012, 0.022, A(rbox(0.045, 0.085, 0.075, 0.008), rigD, 0, 0, 0, H)); cb(84, 0.045, 0.024, A(rbox(0.05, 0.03, 0.079, 0.005), rigM, 0, 0, 0, H));
  cb(84, 0.012, 0.046, add(C(0.006, 0.004, 8), metal, 0, 0, 0, H)).rotation.z = Math.PI/2;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.074, 0.076, 0.066, 20, 14), skin, 0.024, 0.036, 0, HD);                  // jaw
  A(ell(0.026, 0.021, 0.028, 12, 8), skin, 0.08, -0.006, 0, HD);                   // chin
  A(ell(0.026, 0.013, 0.062, 14, 8), skin, 0.084, 0.102, 0, HD);                   // brow ridge
  A(ell(0.018, 0.027, 0.0105, 10, 8), skin, 0.1, 0.064, 0, HD).rotation.z = 0.25; // nose
  A(ell(0.012, 0.0105, 0.0145, 10, 8), skin, 0.110, 0.045, 0, HD);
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
  // moustache, stubble shade and face paint laid on the skin
  A(rbox(0.007, 0.007, 0.04, 0.003), brow, 0.0985, 0.0295, 0, HD);
  const skinPatch = (c, r, k, p0, p1, t0, t1, mat) => A(new THREE.SphereGeometry(1, 10, 6, Math.PI+p0*D, (p1-p0)*D, t0*Math.PI, (t1-t0)*Math.PI).scale(r[0]*k, r[1]*k, r[2]*k), mat, c[0], c[1], 0, HD);
  const cr = [0.098, 0.112, 0.079], jw = [0.074, 0.076, 0.066];
  for(const s of [-1,1]){ const f = (a, b) => s > 0 ? [-b, -a] : [a, b];
    skinPatch([0.008, 0.088], cr, 1.012, ...f(34, 78), 0.545, 0.60, fpaint); skinPatch([0.024, 0.036], jw, 1.015, ...f(28, 72), 0.44, 0.52, fpaint);
    skinPatch([0.024, 0.036], jw, 1.015, ...f(40, 84), 0.60, 0.68, fpaint); }
  // ---------- boonie hat ----------
  const hatM = uni.clone(); hatM.side = THREE.DoubleSide; hatM.userData = uni.userData;
  A(lathe([[0.107,0.112],[0.109,0.118],[0.1075,0.15],[0.104,0.19],[0.098,0.208],[0.085,0.216],[0,0.219]], 28).scale(1.02, 1, 0.86), uni, 0.006, 0, 0, HD);
  brim(0.006, 0.124, 0.106, 0.09, ph => (-15 + 13*Math.cos(2*ph) + 5*Math.sin(3*ph + 0.6))*D, ph => 0.074 + 0.004*Math.cos(ph), hatM, rigD, 0.0028);
  A(lathe([[0.108,0.128],[0.1125,0.13],[0.112,0.152],[0.107,0.154]], 28).scale(1.02, 1, 0.86), team, 0.006, 0, 0, HD);     // team band
  for(let i=0;i<12;i++){ const a = i*30 + 15, x = 0.1145*Math.cos(a*D), z = 0.0965*Math.sin(a*D); const l = A(rbox(0.004, 0.028, 0.010, 0.0015), rigD, 0.006+x, 0.141, z, HD); l.rotation.y = -Math.atan2(z/0.86, x*0.86); } // foliage loops
  for(const s of [-1,1]) for(const x of [-0.018, 0.018]) add(C(0.0045, 0.006, 8), blk, 0.006+x, 0.178, 0.0905*s, HD).rotation.x = Math.PI/2;   // vents
  A(tube([V(0.02,0.119,0.091), V(0.03,0.05,0.083), V(0.06,-0.015,0.055), V(0.082,-0.028,0), V(0.06,-0.015,-0.055), V(0.03,0.05,-0.083), V(0.02,0.119,-0.091)], 0.0024, 40, 5), rigD, 0, 0, 0, HD); // chin cord
  add(new THREE.SphereGeometry(0.007, 8, 6), leath, 0.084, -0.031, 0, HD);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.036, 0.085, 14, 10), uni, -0.012, 0, 0.08*s, CL);
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.03, 0.004*s, UA);
    A(ell(0.05, 0.05, 0.05, 14, 10), uni, 0, 0.01, -0.02*s, UA);                    // cloth bunched at the raised shoulder
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    onLimb(A(rbox(0.012, 0.09, 0.07, 0.004), uni, 0, 0, 0, UA), s, 20, -0.105, 0.054); onLimb(A(rbox(0.016, 0.028, 0.076, 0.005), uni, 0, 0, 0, UA), s, 20, -0.06, 0.057);
    A(new THREE.CylinderGeometry(0.0575, 0.0565, 0.04, 18).scale(1, 1, 0.96), team, 0, -0.19, 0, UA);
    onLimb(A(ell(0.01, 0.055, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.26, 0.04);
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);
    // sleeve rolled to mid-forearm, bare wrist
    A(capsule(LFA, 0.040, 0.0285, 16, [[0.043,-0.06],[0.036,-0.16]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    A(lathe([[0,0.044],[0.03,0.034],[0.045,0.0],[0.0475,-0.05],[0.046,-0.098],[0.036,-0.1]], 16), uni, 0, 0, 0, FAr);
    for(const y of [-0.092, -0.112]) A(new THREE.TorusGeometry(0.0425, 0.0085, 8, 18).rotateX(Math.PI/2), uni, 0, y, 0, FAr);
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
    if(s < 0){ A(new THREE.CylinderGeometry(0.0335, 0.0335, 0.018, 16), blk, 0, -0.225, 0, FAr); onLimb(add(C(0.017, 0.012, 14), gunD, 0, 0, 0, FAr), s, 0, -0.225, 0.034).rotation.z = Math.PI/2; } // watch
    else for(const y of [-0.215, -0.224]) A(new THREE.TorusGeometry(0.0295, 0.003, 5, 16).rotateX(Math.PI/2), y < -0.22 ? team : rigD, 0, y, 0, FAr);  // paracord bracelet
  }

  // =====================================================================
  // LEGS and BOOTS (soaked from mid-thigh down)
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(0.26, 0.088, 0.070, 18, [[0.09,-0.09],[0.082,-0.22]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    A(lathe([[0.076,-0.19],[0.0865,-0.193],[0.083,-0.24],[0.0715,-0.33],[0.0625,-0.40],[0.060,-0.43],[0.050,-0.458],[0.030,-0.478],[0,-0.485]], 18).scale(1, 1, 0.93), wet, 0, 0, 0, TH);
    onLimb(A(rbox(0.022, 0.12, 0.1, 0.008), wet, 0, 0, 0, TH), s, 8, -0.262, 0.077); onLimb(A(rbox(0.016, 0.036, 0.106, 0.006), wet, 0, 0, 0, TH), s, 8, -0.195, 0.088);
    for(const dz of [-0.03, 0.03]) onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 8 + dz*600, -0.2, 0.0975).rotation.z = Math.PI/2;
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.082]], 0.006, 0.004); limbSeam(TH, s, -40, [[-0.2, 0.084], [-0.39, 0.063]], 0.006, 0.004, wet);
    A(capsule(0.245, 0.058, 0.048, 16, [[0.059,-0.08],[0.054,-0.17]]).scale(1, 1, 0.94), wet, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), wet, -0.022, -0.115, 0, SH);
    onLimb(A(ell(0.010, 0.065, 0.042, 12, 8), wet, 0, 0, 0, SH), s, 90, -0.03, 0.054);     // knee reinforcement
    for(const [y, t] of [[-0.075, 0.25], [-0.15, -0.2], [-0.19, 0.15]]){ const f = A(new THREE.TorusGeometry(0.0545, 0.006, 6, 18).rotateX(Math.PI/2), wet, 0, y, 0, SH); f.rotation.z = t; } // wet folds clinging
    A(lathe([[0.05,-0.258],[0.057,-0.252],[0.059,-0.236],[0.056,-0.218],[0.051,-0.2]], 18).scale(1.12, 1, 1), wet, 0, 0, 0, SH);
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
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.24, 1.18], spine:[1.28, 1.18], chest:[1.30, 1.18], neck:[1.2,1.2], clavicle:[1.25, 1.5],
    upperarm:[1.2, 1.2], forearm:[1.14, 1.14], thigh:[1.2, 1.2], shin:[1.15, 1.15], foot:[1.08,1.12], toes:[1.08,1.12]};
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
  // RUCKSACK (true size, on the chest joint) and MACHETE (on the hips joint)
  // =====================================================================
  const PK = new THREE.Group(); CH.add(PK); PK.position.set(-0.150, 0.04, 0);
  A(rbox(0.17, 0.42, 0.33, 0.035), pack, -0.085, 0.0, 0, PK);
  A(rbox(0.19, 0.06, 0.35, 0.025), packD, -0.088, 0.205, 0, PK).rotation.z = 0.08;         // lid
  A(rbox(0.075, 0.2, 0.22, 0.02), pack, -0.195, -0.07, 0, PK); A(rbox(0.082, 0.05, 0.23, 0.014), packD, -0.197, 0.028, 0, PK);
  for(const z of [-0.065, 0.065]){
    A(rbox(0.006, 0.2, 0.022, 0.002), web, -0.236, -0.04, z, PK); A(rbox(0.012, 0.022, 0.03, 0.003), blk, -0.239, -0.02, z, PK);
    A(rbox(0.008, 0.16, 0.022, 0.002), web, -0.172, 0.12, z*1.6, PK); A(rbox(0.012, 0.024, 0.03, 0.003), blk, -0.177, 0.135, z*1.6, PK);
  }
  for(const s of [-1,1]){
    A(rbox(0.12, 0.24, 0.07, 0.02), pack, -0.09, -0.07, 0.185*s, PK); A(rbox(0.126, 0.05, 0.076, 0.014), packD, -0.09, 0.05, 0.186*s, PK);
    A(rbox(0.02, 0.09, 0.005, 0.002), web, -0.09, 0.02, 0.224*s, PK); A(rbox(0.028, 0.02, 0.01, 0.003), blk, -0.09, 0.0, 0.226*s, PK);
    strap(PK, V(0.01, 0.17, 0.10*s), V(-0.03, 0.225, 0.10*s), 0.035, 0.008, rigM, V(-0.6, 0.6, 0), 0.03);
  }
  // rolled poncho on top, hammock roll underneath, both strapped to the pack
  const roll = (y, x, r, L, m, md) => { add(C(r, L, 18), m, x, y, 0, PK).rotation.x = Math.PI/2;
    for(const s of [-1,1]){ add(C(r*0.72, 0.008, 16), md, x, y, s*(L/2), PK).rotation.x = Math.PI/2; add(C(r*0.35, 0.014, 12), m, x, y, s*(L/2), PK).rotation.x = Math.PI/2;
      A(new THREE.TorusGeometry(r+0.002, 0.005, 6, 22).scale(1, 1, 2.2), web, x, y, s*L*0.27, PK); } };
  roll(0.272, -0.085, 0.052, 0.40, ponch, packD); roll(-0.235, -0.095, 0.05, 0.36, packD, pack);
  A(tube([V(-0.03, 0.225, -0.05), V(0.012, 0.25, -0.03), V(0.012, 0.25, 0.03), V(-0.03, 0.225, 0.05)], 0.006, 16, 6), web, 0, 0, 0, PK);
  // enamel mug clipped to the pocket
  add(lathe([[0,-0.03],[0.032,-0.03],[0.035,0.03],[0.032,0.03],[0.03,-0.024],[0,-0.024]], 16), metal, -0.268, -0.12, 0.055, PK); add(new THREE.TorusGeometry(0.016, 0.0035, 6, 12), metal, -0.268, -0.12, 0.097, PK).rotation.y = Math.PI/2;

  // machete: leather frog on the belt, long sheath with metal throat and tassel, wooden grip above
  const MG = new THREE.Group(); H.add(MG); MG.position.set(-0.02, 0.03, -0.262); MG.rotation.set(0.10, 0, -0.42);
  A(rbox(0.062, 0.10, 0.016, 0.005), leathD, 0, -0.02, 0.014, MG);
  A(rbox(0.05, 0.07, 0.03, 0.006), leathD, 0, 0.012, 0.028, MG);                       // belt loop
  extrude([[-0.028,0.0],[0.028,0.0],[0.030,-0.30],[0.036,-0.42],[0.026,-0.475],[-0.004,-0.495],[-0.024,-0.45]], 0.020, leath, 0, MG, 0.004);
  A(rbox(0.062, 0.022, 0.026, 0.004), metal, 0, -0.008, 0, MG);
  for(const y of [-0.10, -0.22, -0.34]) A(rbox(0.064, 0.012, 0.025, 0.003), leathD, 0.002, y, 0, MG);
  for(let i=0;i<9;i++) A(rbox(0.004, 0.02, 0.0235, 0.001), web, -0.021, -0.05 - i*0.043, 0, MG);   // stitching
  A(rbox(0.044, 0.03, 0.005, 0.002), metal, 0, 0.014, 0, MG);                         // blade shoulder
  extrude([[-0.018,0.022],[0.018,0.022],[0.014,0.07],[0.017,0.115],[0.028,0.145],[0.012,0.156],[-0.016,0.15],[-0.014,0.08]], 0.026, wood, 0, MG, 0.006);
  for(const y of [0.045, 0.085, 0.125]) add(C(0.004, 0.029, 8), metal, 0.001, y, 0, MG).rotation.x = Math.PI/2;
  for(let i=0;i<3;i++) rod(MG, V(0.012, -0.48, 0), V(-0.006 + i*0.012, -0.545, (i-1)*0.006), 0.003, team, 5);

  // =====================================================================
  // GALIL ACE 22: boxy receiver, polymer lower, railed handguard with covers, telescoping stock
  // =====================================================================
  const R = J.rifle, poly = M(0x4a4e4c, sm());
  A(rbox(0.235, 0.046, 0.034, 0.005), gun, 0.095, 0.004, 0, R); A(rbox(0.225, 0.014, 0.028, 0.005), gun, 0.095, 0.03, 0, R);     // receiver + cover
  A(rbox(0.20, 0.03, 0.036, 0.006), poly, 0.085, -0.028, 0, R);
  extrude([[0.112,-0.03],[0.19,-0.03],[0.19,-0.07],[0.182,-0.082],[0.112,-0.074]], 0.04, poly, 0, R, 0.005);
  extrude([[0.121,-0.07],[0.179,-0.07],[0.184,-0.12],[0.196,-0.17],[0.215,-0.218],[0.156,-0.234],[0.139,-0.18],[0.126,-0.12]], 0.026, gunD, 0, R, 0.004);
  A(rbox(0.068, 0.012, 0.032, 0.004), poly, 0.186, -0.228, 0, R).rotation.z = 0.26;
  for(const k of [0,1,2]) A(rbox(0.05, 0.004, 0.029, 0.0015), gun, 0.156 + k*0.010, -0.125 - k*0.027, 0, R).rotation.z = 0.2;
  extrude([[0.018,-0.04],[0.066,-0.04],[0.054,-0.08],[0.034,-0.155],[-0.010,-0.15],[0.002,-0.10],[0.006,-0.07]], 0.032, poly, 0, R, 0.006);
  for(let i=0;i<4;i++) A(rbox(0.036, 0.004, 0.035, 0.0015), gunD, 0.026 - i*0.005, -0.09 - i*0.015, 0, R).rotation.z = 0.25;
  A(rbox(0.062, 0.006, 0.014, 0.002), poly, 0.088, -0.077, 0, R); A(rbox(0.006, 0.036, 0.012, 0.002), poly, 0.118, -0.06, 0, R); A(rbox(0.005, 0.026, 0.007, 0.002), gunD, 0.08, -0.056, 0, R).rotation.z = 0.2;
  A(rbox(0.10, 0.014, 0.003, 0.001), gunD, 0.115, 0.014, 0.0175, R); A(rbox(0.05, 0.016, 0.003, 0.001), metal, 0.14, 0.013, 0.0185, R);   // ejection port, bolt
  A(rbox(0.13, 0.006, 0.003, 0.001), gunD, 0.12, 0.016, -0.0175, R);                 // charging slot on the left
  add(C(0.006, 0.03, 8), metal, 0.155, 0.016, -0.031, R).rotation.x = Math.PI/2;
  for(const s of [-1,1]){ A(rbox(0.03, 0.007, 0.004, 0.0015), gunD, 0.045, -0.02, 0.0195*s, R); for(const x of [0.03, 0.1]) add(C(0.0035, 0.004, 8), metal, x, -0.034, 0.0185*s, R).rotation.x = Math.PI/2; }
  A(rbox(0.41, 0.007, 0.021, 0.002), gun, 0.20, 0.040, 0, R); for(let i=0;i<24;i++) A(rbox(0.007, 0.004, 0.022, 0.001), gunD, 0.008 + i*0.0166, 0.0452, 0, R);
  // stock: tube, telescoping body with cheek piece, butt pad
  add(C(0.016, 0.16, 14), gun, -0.085, -0.004, 0, R).rotation.z = Math.PI/2; A(rbox(0.022, 0.044, 0.034, 0.004), gunD, -0.026, -0.002, 0, R);
  extrude([[-0.145,0.017],[-0.258,0.020],[-0.262,-0.105],[-0.242,-0.112],[-0.20,-0.055],[-0.145,-0.026]], 0.042, poly, 0, R, 0.006);
  A(rbox(0.014, 0.134, 0.045, 0.006), rub, -0.266, -0.044, 0, R); A(rbox(0.085, 0.014, 0.05, 0.006), gunD, -0.2, 0.013, 0, R);
  A(rbox(0.035, 0.012, 0.016, 0.003), gunD, -0.165, -0.034, 0, R); add(new THREE.TorusGeometry(0.010, 0.0028, 6, 12), metal, -0.225, -0.085, 0, R);
  // handguard with rail covers, barrel, gas block with sight, hider
  A(rbox(0.19, 0.046, 0.040, 0.008), poly, 0.305, 0.006, 0, R); A(rbox(0.19, 0.007, 0.022, 0.002), gun, 0.305, -0.0195, 0, R);
  for(const s of [-1,1]){ A(rbox(0.17, 0.026, 0.006, 0.002), gunD, 0.305, 0.004, 0.0215*s, R); for(const x of [0.225, 0.385]) A(rbox(0.012, 0.022, 0.004, 0.001), poly, x, 0.004, 0.0245*s, R); }
  add(C(0.0085, 0.17, 12), gun, 0.465, 0, 0, R).rotation.z = Math.PI/2; A(rbox(0.032, 0.05, 0.022, 0.004), gunD, 0.42, 0.014, 0, R); add(C(0.009, 0.03, 10), gun, 0.44, 0.026, 0, R).rotation.z = Math.PI/2;
  for(const s of [-1,1]) A(rbox(0.012, 0.026, 0.004, 0.0015), gunD, 0.42, 0.05, 0.0085*s, R); add(C(0.002, 0.024, 6), metal, 0.42, 0.047, 0, R);
  add(C(0.0115, 0.045, 12), gunD, 0.565, 0, 0, R).rotation.z = Math.PI/2; for(let i=0;i<3;i++) add(C(0.0122, 0.003, 12), gun, 0.553 + i*0.011, 0, 0, R).rotation.z = Math.PI/2;
  add(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), metal, 0.42, -0.018, 0, R);
  // red-dot sight and rear aperture
  A(rbox(0.05, 0.012, 0.03, 0.003), gunD, 0.12, 0.053, 0, R); A(rbox(0.056, 0.03, 0.036, 0.006), gun, 0.12, 0.074, 0, R); for(const x of [0.091, 0.149]) add(C(0.0125, 0.003, 14), glassM, x, 0.074, 0, R).rotation.z = Math.PI/2;
  add(C(0.008, 0.012, 10), gunD, 0.12, 0.074, 0.022, R).rotation.x = Math.PI/2;
  A(rbox(0.016, 0.022, 0.024, 0.003), gunD, 0.0, 0.054, 0, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
