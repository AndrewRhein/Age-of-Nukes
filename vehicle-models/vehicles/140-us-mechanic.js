// US vehicle mechanic — jointed figure on the shared marine skeleton. Coveralls tied at the waist, tan t-shirt,
// loaded tool belt, cap; a 28-inch adjustable wrench over the right shoulder ('rifle' joint), left hand on her hip.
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
  // hand on a tool: grip centre (world), thumb-ward grip axis, direction from fingers to wrist, elbow pole
  function handOn(p, s, grip, axis, toWrist, off, pole){
    const X = axis.clone().normalize(), Y = toWrist.clone(); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    ik2(J[p+'upperarm'], J[p+'forearm'], grip.clone().sub(off.clone().applyQuaternion(q)), pole, LUA, LFA, 1);
    setWQ(J[p+'hand'], q); root.updateMatrixWorld(true);
  }
  function fingers(p, s, c, th){
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*c[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*c[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*th[0]*D, 0, th[1]*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*th[2]*D, 0, 0);
  }
  const GRIP = {index:[68,84], middle:[72,88], ring:[74,88], pinky:[78,86]};
  // body attitude: weight on the right leg, hips cocked, chest countering, head turned a little left
  J.hips.position.y = 0.935;
  for(const s of [-1,1]) J[(s > 0 ? 'r_' : 'l_')+'upperarm'].position.z = 0.158*s;        // narrower shoulders
  J.hips.rotation.set(-4*D, -6*D, 0);
  J.spine.rotation.set(4*D, 4*D, -1*D);
  J.chest.rotation.set(3*D, 2*D, 3*D);
  J.neck.rotation.set(-1*D, 4*D, -3*D);
  J.head.rotation.set(-3*D, 8*D, 1*D);
  J.r_clavicle.rotation.set(-3*D, 0, 0);
  ik2(J.l_thigh, J.l_shin, V(0.13, 0.095, -0.20), V(1, 0, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.03, 0.095, 0.125), V(1, 0, 0.15), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 28*D, 0)); setWQ(J.r_foot, qEuler(0, -10*D, 0));
  root.updateMatrixWorld(true);
  fingers('r_', 1, GRIP, [62, 34, 34]);
  fingers('l_', -1, {index:[14,22], middle:[18,26], ring:[22,30], pinky:[26,34]}, [8, 50, 12]);
  // wrench line: from the fist in front of the chest up over the right shoulder
  const gripW = J.chest.localToWorld(V(0.335, 0.035, 0.235)), restW = J.chest.localToWorld(V(-0.01, 0.302, 0.172));
  const offR = V(-0.004, -0.072, -0.031);
  handOn('r_', 1, gripW, restW.clone().sub(gripW), V(-0.55, -0.8, 0.18), offR, V(-0.25, -1, 0.55));
  joint('rifle', 'r_hand', offR.x, offR.y, offR.z);
  // left palm on the hip, fingers forward and down
  const hipW = J.hips.localToWorld(V(0.02, 0.075, -0.214));
  handOn('l_', -1, hipW, V(0.6, 0.8, 0), V(-0.8, 0.6, -0.42), V(0, -0.06, 0.018), V(-0.45, 0, -1));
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
  id:'us-mechanic', name:'US Vehicle Mechanic', nation:'United States',
  role:'Support crew: repairs damaged vehicles',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // plain cloth with a weave, faint creases and optional stains [u, v, radius, colour, alpha]
  function cloth(seed, base, crease, stains, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    for(let i=0;i<5000;i++){ g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(Math.floor(r()*n), Math.floor(r()*n), 2, 1); }
    g.strokeStyle = crease; g.lineWidth = 2.5;
    for(let i=0;i<16;i++){ const x = r()*n, y = r()*n, a = (r()-0.5)*1.2, L = 14+r()*26; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.cos(a)*L*0.5, y+Math.sin(a)*L*0.5+4, x+Math.cos(a)*L, y+Math.sin(a)*L); g.stroke(); }
    for(const [u, v, rad, col, al] of stains){ g.fillStyle = col;
      for(let k=0;k<9;k++){ g.globalAlpha = al*(0.35+r()*0.5); const a = r()*6.28, d = rad*n*r()*0.75, q = rad*n*(0.35+r()*0.5);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(u*n+Math.cos(a)*d+ox, (1-v)*n+Math.sin(a)*d+oy, q, q*(0.5+r()*0.5), a, 0, 6.3); g.fill(); } }
      g.globalAlpha = 1; }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = cloth(5, '#74806a', 'rgba(40,48,36,0.30)', [[0.22,0.3,0.08,'#2c2c22',0.36],[0.7,0.62,0.05,'#2c2c22',0.36],[0.5,0.9,0.07,'#2c2c22',0.3]], '#6a7560');
  const shirt = cloth(8, '#c2a577', 'rgba(120,92,58,0.13)', [[0.47,0.87,0.07,'#4a3b28',0.34],[0.12,0.47,0.05,'#4a3b28',0.32],[0.64,0.73,0.04,'#4a3b28',0.35]], '#b89b6e');
  const CLOTHS = [uni, shirt];
  const uniD = paint(0x59634f, sm({side:THREE.DoubleSide})), hemM = paint(0x838e77, sm());
  const lea = paint(0x8a5a35, sm()), leaD = paint(0x633e25, sm()), web = paint(0x4a4438, sm());
  const skin = paint(0x9a6444, sm({roughness:0.78})), skinD = paint(0x74452e, sm()), hair = M(0x2a1c16, sm());
  const eyeW = M(0xe9e2d6, sm({roughness:0.5})), iris = M(0x2a1a12, sm({roughness:0.3})), lipM = paint(0x8a4a3c, sm());
  const glove = paint(0x8d8f8a, sm()), gloveD = paint(0x50534f, sm());
  const bootM = paint(0x7a5334, sm()), bootD = paint(0x573820, sm()), sole = M(0x2f2a25, sm()), lace = M(0xb09a6a, sm());
  const blk = M(0x2c2d2e, sm({roughness:0.6})), rub = M(0x222222, sm()), metal = M(0x8d9396, sm({roughness:0.4}));
  const chrome = M(0xb4babd, sm({roughness:0.32})), chromeD = M(0x7d8487, sm({roughness:0.45})), grease = M(0x3a3127, sm()), smear = M(0x55382a, sm());
  const redG = M(0xa83222, sm()), yel = M(0xd9a521, sm()), rag = paint(0xb8512f, sm()), glassM = M(0x9fc3cc, sm({roughness:0.15}));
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
  const isCamo = m => CLOTHS.includes(m);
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

  // bare face: one smooth surface, simple eyes, brows, nose, lips, ears
  function face(HD, o){
    // skull, cheeks and jaw as one smooth surface: rows of [y, front x, back x, half width]
    const rows = [[-0.030,0.050,0.010,0.012],[-0.027,0.074,-0.012,0.026],[-0.020,0.087,-0.030,0.037],[-0.008,0.0925,-0.045,0.046],[0.010,0.0925,-0.062,0.054],[0.030,0.0945,-0.078,0.062],
      [0.050,0.0975,-0.087,0.0685],[0.070,0.0985,-0.090,0.0735],[0.085,0.098,-0.0915,0.0765],[0.105,0.102,-0.092,0.079],[0.130,0.097,-0.089,0.078],[0.155,0.084,-0.076,0.068],[0.178,0.061,-0.053,0.050],[0.193,0.034,-0.024,0.027],[0.200,0.006,0.002,0.002]];
    const n = 32, pos = [], idx = [];
    rows.forEach(([y, f, b, w]) => { const k = y < 0.06 ? 1 - o.slim*Math.min(1, (0.06-y)/0.05) : 1;
      for(let j=0;j<=n;j++){ const a = j/n*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a), cx = ca > 0 ? 0.006 : 0.006; pos.push(cx + (ca > 0 ? f - cx : cx - b)*Math.sign(ca)*Math.pow(Math.abs(ca), 0.92), y, w*k*Math.sign(sa)*Math.pow(Math.abs(sa), 0.92)); } });
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n;j++){ const a = i*(n+1)+j, b = a+n+1; idx.push(a, b, a+1, a+1, b, b+1); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
    { const N = hg.attributes.normal; for(let i=0;i<rows.length;i++){ const a = i*(n+1), b = a+n, v = V(N.getX(a)+N.getX(b), N.getY(a)+N.getY(b), N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); A(hg, skin, 0, 0, 0, HD);
    A(ell(0.02, 0.012, 0.055, 14, 8), skin, 0.085, 0.104, 0, HD);                   // brow
    for(const s of [-1,1]){
      A(ell(0.016, 0.028, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
      A(ell(0.009, 0.017, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
      A(ell(0.008, 0.0075, 0.0135, 12, 8), eyeW, 0.094, 0.083, 0.031*s, HD);
      A(ell(0.004, 0.0062, 0.0058, 10, 8), iris, 0.1005, 0.083, 0.030*s, HD);
      const lid = A(rbox(0.008, 0.0035, 0.03, 0.0015), o.lid, 0.099, 0.0912, 0.031*s, HD); lid.rotation.set(0.1*s, 0.18*s, 0);
      const b = A(rbox(0.007, o.brow, 0.032, 0.002), hair, 0.102, 0.105, 0.031*s, HD); b.rotation.set(0.12*s, 0.2*s, 0);
    }
    A(ell(0.015, 0.026, 0.0095, 10, 8), skin, 0.1, 0.064, 0, HD).rotation.z = -0.3;
    A(ell(0.011, 0.0095, 0.0135, 10, 8), skin, 0.109, 0.047, 0, HD);
    A(ell(0.007, 0.0045, 0.018, 12, 6), o.lip, 0.094, 0.022, 0, HD); A(ell(0.007, 0.005, 0.015, 12, 6), o.lip, 0.0925, 0.0155, 0, HD);
    A(rbox(0.003, 0.0018, 0.032, 0.0008), skinD, 0.1005, 0.0187, 0, HD);
  }

  // PELVIS: coverall trousers, bunched top tied round the waist, tool belt
  const H = J.hips;
  A(ell(0.114, 0.112, 0.150, 20, 14), uni, -0.016, -0.02, 0, H);
  for(const s of [-1,1]) A(ell(0.066, 0.078, 0.07, 16, 12), uni, -0.06, -0.045, 0.062*s, H);
  A(ell(0.075, 0.065, 0.09, 14, 10), uni, 0, -0.085, 0, H);
  A(lathe([[0.150,-0.06],[0.158,-0.03],[0.155,0.02],[0.144,0.06],[0.136,0.105],[0.0004,0.106]], 24).scale(0.72, 1, 1), uni, 0, 0, 0, H);
  // bunched roll: three twisted strands
  for(let k=0;k<3;k++){ const pts = []; for(let i=0;i<24;i++){ const a = i/24*Math.PI*2, w = a*4 + k*2.094;
      pts.push(V((0.106 + 0.011*Math.cos(w))*Math.cos(a), 0.084 + 0.013*Math.sin(w), (0.143 + 0.011*Math.cos(w))*Math.sin(a))); }
    A(tube(pts, 0.0165, 72, 8, true), k === 1 ? uniD : uni, 0, 0, 0, H); }
  // knot and the two hanging sleeves with cuffs and buttons
  A(ell(0.027, 0.028, 0.034, 14, 10), uni, 0.132, 0.076, 0.004, H); A(ell(0.02, 0.034, 0.017, 12, 8), uniD, 0.148, 0.074, 0.004, H).rotation.x = 0.3;
  for(const s of [-1,1]){
    const g = new THREE.Group(); H.add(g); g.position.set(0.138, 0.066, 0.012*s); g.rotation.set(-0.20*s - 0.05, 0, 0.05);
    const L = s > 0 ? 0.27 : 0.225;
    A(lathe([[0,-L],[0.036,-L+0.002],[0.037,-L+0.04],[0.032,-L*0.55],[0.022,-0.05],[0.013,0.004],[0,0.008]], 14).scale(0.42, 1, 1), uni, 0, 0, 0, g);
    A(lathe([[0.036,-L-0.002],[0.04,-L],[0.04,-L+0.034],[0.036,-L+0.036]], 14).scale(0.46, 1, 1), uniD, 0, 0, 0, g);
    add(C(0.005, 0.004, 8), blk, 0.0185, -L+0.018, 0.012*s, g).rotation.z = Math.PI/2;
    for(const y of [-0.08, -0.14]) A(rbox(0.004, 0.04, 0.004, 0.0015), uniD, 0.011 + (y < -0.1 ? 0.002 : 0), y, -0.006*s, g).rotation.x = 0.25*s;
  }
  // coverall back hanging over the seat, with its collar at the bottom
  uni.side = THREE.DoubleSide;
  const drape = (pts, half, mat, seg=26) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, -Math.PI/2 - half*D, 2*half*D), P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.028*Math.sin(Math.atan2(z, -x)*9 + y*8)*Math.min(1, Math.max(0, (0.07-y)/0.12)); P.setXYZ(i, x*0.80*k, y, z*k); }
    g.computeVertexNormals(); return A(g, mat, 0, 0, 0, H); };
  drape([[0.150,0.09],[0.162,0.094],[0.176,0.07],[0.182,0.03],[0.186,-0.03],[0.189,-0.09],[0.186,-0.125],[0.174,-0.128],[0.150,-0.09],[0.150,0.09]], 44, uni);
  const cf = drape([[0.176,-0.082],[0.192,-0.080],[0.198,-0.115],[0.194,-0.142],[0.180,-0.140],[0.176,-0.082]], 26, uniD, 16);
  // tool belt
  A(lathe([[0.158,-0.012],[0.169,-0.010],[0.169,0.028],[0.158,0.03]], 28).scale(0.74, 1, 1), lea, 0, 0, 0, H);
  for(const y of [-0.006, 0.024]) A(new THREE.TorusGeometry(0.169, 0.0016, 4, 40).rotateX(Math.PI/2).scale(0.74, 1, 1), leaD, 0, y, 0, H);
  A(rbox(0.008, 0.05, 0.056, 0.003), chrome, 0.127, 0.009, 0.0, H); A(rbox(0.006, 0.03, 0.034, 0.002), leaD, 0.130, 0.009, 0, H); A(rbox(0.006, 0.006, 0.036, 0.002), chrome, 0.134, 0.009, 0.004, H);
  const on = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, H), 0.125, 0.169, th, y, out);
  function pouch(th, y, h, w, d){
    on(rbox(d, h, w, 0.008), lea, th, y, d/2 - 0.002); on(rbox(d*0.72, h*0.55, w*0.8, 0.008), lea, th, y - h*0.16, d*0.86);
    on(rbox(0.005, h*0.5, w*0.86, 0.002), leaD, th, y - h*0.16, d*0.86 + d*0.35); on(rbox(d+0.004, 0.008, w+0.004, 0.003), leaD, th, y + h/2, d/2 - 0.002);
    for(const k of [-1,1]) onEll(add(C(0.004, 0.004, 8), metal, 0, 0, 0, H), 0.125, 0.169, th + k*w*0.36/0.169/D*0.62, y - h*0.16 + h*0.2, d*0.86 + d*0.37).rotation.z = Math.PI/2;
  }
  function driver(th, y, out, col, r=0.011){ // screwdriver standing in a pouch, handle up
    on(lathe([[0,-0.03],[r*0.7,-0.028],[r*0.75,-0.012],[r,0.0],[r,0.045],[r*0.7,0.058],[0,0.06]], 8), col, th, y, out); on(C(r*1.05, 0.006, 8), blk, th, y+0.004, out); on(C(0.0035, 0.06, 6), chrome, th, y-0.045, out); }
  pouch(66, -0.07, 0.12, 0.085, 0.045);
  driver(56, 0.012, 0.018, redG); driver(65, 0.024, 0.02, yel); driver(74, 0.008, 0.018, redG, 0.009);
  on(rbox(0.012, 0.07, 0.022, 0.003), chrome, 70, -0.0, 0.052);                       // steel rule and marker in the front pocket
  on(C(0.006, 0.07, 8), yel, 61, 0.0, 0.052);
  pouch(-40, -0.062, 0.10, 0.075, 0.04);
  driver(-34, 0.012, 0.016, yel, 0.009);
  for(const k of [-1,1]){ const h = on(C(0.006, 0.075, 8), k > 0 ? redG : redG, -44 + k*3, 0.02, 0.02); h.rotation.x = 0.14*k; }  // pliers handles
  on(ell(0.007, 0.016, 0.012, 10, 8), chromeD, -44, -0.018, 0.02);
  // claw hammer hanging from a steel loop on the right rear
  on(new THREE.TorusGeometry(0.02, 0.0035, 6, 16).rotateX(Math.PI/2), chrome, 112, 0.004, 0.024); on(rbox(0.01, 0.05, 0.04, 0.003), leaD, 112, 0.008, 0.004);
  on(lathe([[0,-0.245],[0.012,-0.24],[0.0145,-0.2],[0.013,-0.13],[0.009,-0.08],[0.009,0.05],[0,0.052]], 10), blk, 112, 0.0, 0.026);
  on(lathe([[0.0125,-0.245],[0.0155,-0.235],[0.0155,-0.15],[0.0135,-0.14]], 10), redG, 112, 0.0, 0.026);
  on(rbox(0.024, 0.026, 0.05, 0.005), chromeD, 112, 0.045, 0.026);
  { const h = on(C(0.013, 0.03, 12), chromeD, 104, 0.045, 0.028); h.rotation.x += Math.PI/2; h.rotation.order = 'YXZ'; }
  { const h = on(rbox(0.018, 0.012, 0.05, 0.004), chromeD, 121, 0.038, 0.026); h.rotation.order = 'YXZ'; h.rotation.x = 0.35; }
  for(const th of [16, 86, 128, 160, 200, 226, 255, 338]){ on(rbox(0.005, 0.05, 0.014, 0.002), uniD, th, 0.01, 0.002); for(const y of [0.0, 0.019]) on(C(0.003, 0.003, 8), metal, th + 5, y, 0.001).rotation.z = Math.PI/2; }  // belt loops, rivets
  // tape measure, torch and socket rail on the left/back
  on(rbox(0.032, 0.056, 0.056, 0.01), yel, -122, -0.024, 0.018); on(rbox(0.004, 0.034, 0.034, 0.002), blk, -122, -0.024, 0.035); on(rbox(0.01, 0.012, 0.016, 0.002), chrome, -112, -0.046, 0.018);
  on(C(0.013, 0.09, 12), blk, -140, -0.04, 0.016); on(C(0.018, 0.026, 12), blk, -140, 0.014, 0.016); on(C(0.0155, 0.004, 12), glassM, -140, 0.028, 0.016); on(rbox(0.006, 0.03, 0.034, 0.002), leaD, -140, -0.02, 0.026);
  // shop rag from the right back pocket
  on(rbox(0.016, 0.10, 0.06, 0.006), rag, 140, -0.09, 0.0); { const r1 = on(rbox(0.012, 0.13, 0.04, 0.005), rag, 135, -0.11, 0.012); r1.rotation.x = 0.16; } on(rbox(0.013, 0.02, 0.03, 0.004), grease, 135, -0.14, 0.014);
  // spanner ring clipped to the belt front right
  on(new THREE.TorusGeometry(0.015, 0.0028, 6, 14).rotateY(Math.PI/2), chrome, 32, -0.014, 0.008);
  for(let i=0;i<4;i++){ const w = on(rbox(0.004, 0.075 - i*0.008, 0.009, 0.0015), i%2 ? chromeD : chrome, 32, -0.06 + i*0.003, 0.007 + i*0.0045); w.rotation.order = 'YXZ'; w.rotation.x = (i-1.5)*0.16;
    const e = on(C(0.0085, 0.005, 10), chromeD, 32 + (i-1.5)*2.4, -0.096 + i*0.007, 0.007 + i*0.0045); e.rotation.z = Math.PI/2; }

  // SPINE and CHEST: tan t-shirt
  const SP = J.spine;
  A(lathe([[0,-0.12],[0.122,-0.115],[0.114,-0.05],[0.110,0.02],[0.108,0.08],[0.10,0.13],[0,0.135]], 26).scale(0.70, 1, 1), shirt, 0, 0, 0, SP);   // under the shirt (the chest part hangs over it)
  const CH = J.chest;
  { const prof = [[0,-0.268],[0.139,-0.265],[0.139,-0.24],[0.136,-0.20],[0.1335,-0.16],[0.1325,-0.12],[0.134,-0.08],[0.138,-0.045],[0.143,-0.015],[0.148,0.01],[0.152,0.035],[0.155,0.06],[0.157,0.085],[0.158,0.11],[0.158,0.14],[0.156,0.165],[0.152,0.19],[0.134,0.228],[0.10,0.256],[0.062,0.274],[0,0.28]];
    const g = lathe(prof, 44).scale(0.68, 1, 1), P = g.attributes.position;                    // one smooth surface, gently shaped bust
    for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if(x <= 0) continue;
      const dy = (y-0.062)/(y > 0.062 ? 0.066 : 0.044), f = Math.exp(-dy*dy)*(Math.exp(-Math.pow((z-0.056)/0.046, 2)) + Math.exp(-Math.pow((z+0.056)/0.046, 2)));
      P.setX(i, x + 0.030*f*Math.min(1, x/0.05)); }
    g.computeVertexNormals(); A(g, shirt, 0, 0, 0, CH); }
  for(const s of [-1,1]){
    A(tube([V(0.098,0.19,0.10*s), V(0.03,0.248,0.103*s), V(-0.06,0.235,0.103*s)], 0.002, 14, 4), shirt, 0, 0, 0, CH); }
  A(new THREE.TorusGeometry(0.063, 0.0075, 8, 28).rotateX(Math.PI/2).scale(1.05, 1, 1.02), shirt, 0.004, 0.268, 0, CH).rotation.z = -0.24;     // neckband
  // ear defenders resting round the neck
  { const pts = []; for(let i=0;i<=16;i++){ const a = (52 + i/16*256)*D; pts.push(V(0.086*Math.cos(a) - 0.004, 0.274 - 0.012*Math.cos(a), 0.090*Math.sin(a))); }
    A(tube(pts, 0.0065, 40, 6), blk, 0, 0, 0, CH); A(tube(pts.slice(4,13), 0.0105, 24, 8), yel, 0, 0, 0, CH);
    for(const s of [-1,1]){ const g = new THREE.Group(); CH.add(g); g.position.set(0.082, 0.256, 0.066*s); g.quaternion.setFromUnitVectors(V(0,1,0), V(0.75, 0.55, 0.38*s).normalize());
      A(lathe([[0,-0.014],[0.03,-0.012],[0.034,-0.002],[0.03,0.004]], 18), rub, 0, 0, 0, g); A(lathe([[0.03,0.0],[0.036,0.003],[0.034,0.02],[0.02,0.028],[0,0.029]], 18), yel, 0, 0, 0, g); A(C(0.012, 0.004, 12), blk, 0, 0.029, 0, g); } }
  // dog-tag chain and tags
  A(tube([V(0.052,0.255,0.05), V(0.098,0.19,0.03), V(0.122,0.125,0.004), V(0.098,0.19,-0.028), V(0.052,0.255,-0.05)], 0.0016, 28, 4), chrome, 0, 0, 0, CH);
  A(rbox(0.004, 0.034, 0.02, 0.0015), chrome, 0.120, 0.108, 0.006, CH).rotation.set(0.12, 0, -0.1); A(rbox(0.004, 0.034, 0.02, 0.0015), chromeD, 0.118, 0.106, -0.004, CH).rotation.set(-0.16, 0, -0.1);

  // NECK, HEAD, HAIR and CAP
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.058,-0.035],[0.052,0.02],[0.049,0.07],[0.05,0.11],[0,0.125]], 18), skin, 0, 0, 0, NK);
  const HD = J.head;
  face(HD, {slim:0.10, lip:lipM, lid:hair, brow:0.0045});
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI/2, Math.PI, 0.25*Math.PI, 0.46*Math.PI).scale(0.107, 0.118, 0.085), hair, 0.006, 0.09, 0, HD);
  for(const s of [-1,1]){ A(ell(0.013, 0.026, 0.006, 10, 8), hair, 0.016, 0.092, 0.0775*s, HD); A(new THREE.SphereGeometry(0.0035, 8, 6), chrome, -0.002, 0.045, 0.089*s, HD); }
  // ponytail through the back of the cap
  { const pt = [[-0.108,0.118,0.026],[-0.135,0.108,0.03],[-0.152,0.08,0.031],[-0.158,0.045,0.028],[-0.156,0.012,0.022],[-0.15,-0.02,0.013]];
    pt.forEach(([x,y,r], i) => A(ell(r, 0.03, r*0.95, 12, 8), hair, x, y, 0, HD).rotation.z = i < 2 ? 0.8 : 0.1);
    A(new THREE.TorusGeometry(0.021, 0.0055, 6, 14), team, -0.12, 0.115, 0, HD).rotation.y = Math.PI/2; }
  const cx = 0.004, cy = 0.116;
  A(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI*2, 0, Math.PI/2).scale(0.110, 0.099, 0.091), uniD, cx, cy, 0, HD);
  A(lathe([[1.0,-0.014],[1.035,-0.013],[1.035,0.022],[1.0,0.026]], 32).scale(0.110, 1, 0.091), team, cx, cy, 0, HD);                              // team band
  for(let k=0;k<3;k++){ const a = k*Math.PI/3 + Math.PI/6, pts = []; for(let i=0;i<=12;i++){ const t = -Math.PI/2 + i/12*Math.PI; pts.push(V(0.111*Math.sin(t)*Math.cos(a), 0.1*Math.cos(t), 0.092*Math.sin(t)*Math.sin(a))); }
    A(tube(pts, 0.0016, 24, 4), uni, cx, cy, 0, HD); }
  A(C(0.007, 0.005, 10), uni, cx, cy + 0.1, 0, HD);
  { const o = [], n = 14; for(let i=0;i<=n;i++){ const a = (-62 + 124*i/n)*D; o.push([0.016 + 0.172*Math.pow(Math.cos(a), 0.55), 0.079*Math.sin(a)/Math.sin(62*D)]); }
    for(let i=n;i>=0;i--){ const a = (-58 + 116*i/n)*D; o.push([cx + 0.107*Math.cos(a), 0.0885*Math.sin(a)]); }
    const bend = m => { const P = m.geometry.attributes.position; for(let i=0;i<P.count;i++) P.setY(i, P.getY(i) - 4.2*P.getZ(i)*P.getZ(i) - 0.14*Math.max(0, P.getX(i) - 0.09)); m.geometry.computeVertexNormals(); return m; };
    bend(plate(o, 0.108, 0.115, uniD, HD, 0.002)); }
  for(let k=0;k<6;k++){ const a = k*Math.PI/3, t = 0.95; const e = A(new THREE.TorusGeometry(0.0035, 0.0012, 5, 10), hemM, cx + 0.110*Math.sin(t)*Math.cos(a), cy + 0.0995*Math.cos(t), 0.0912*Math.sin(t)*Math.sin(a), HD);
    e.quaternion.setFromUnitVectors(V(0,0,1), V(Math.sin(t)*Math.cos(a)/0.11, Math.cos(t)/0.099, Math.sin(t)*Math.sin(a)/0.091).normalize()); }
  // safety glasses parked on the cap
  for(const s of [-1,1]){ const l = A(ell(0.005, 0.015, 0.026, 14, 8), glassM, 0.111, 0.156, 0.029*s, HD); l.rotation.set(0, -0.28*s, 0.42); A(tube([V(0.107,0.158,0.054*s), V(0.07,0.16,0.081*s), V(0.0,0.148,0.092*s), V(-0.03,0.14,0.09*s)], 0.0025, 14, 5), blk, 0, 0, 0, HD); }
  A(rbox(0.006, 0.005, 0.014, 0.002), blk, 0.115, 0.157, 0, HD);

  // ARMS: short sleeves, bare forearms, work gloves
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.034, 0.085, 14, 10), shirt, -0.012, 0, 0.07*s, CL);
    A(ell(0.056, 0.066, 0.053, 16, 12), shirt, 0, -0.03, 0.004*s, UA);
    A(lathe([[0,-LUA-0.04],[0.026,-LUA-0.03],[0.0385,-LUA-0.01],[0.04,-LUA],[0.046,-0.2],[0.049,-0.13],[0.046,-0.09],[0,-0.088]], 16).scale(1, 1, 0.95), skin, 0, 0, 0, UA);
    A(lathe([[0.05,-0.138],[0.060,-0.137],[0.059,-0.09],[0.055,-0.04]], 18).scale(1, 1, 0.96), shirt, 0, 0, 0, UA);
    A(lathe([[0.056,-0.142],[0.062,-0.14],[0.062,-0.126],[0.057,-0.124]], 18).scale(1, 1, 0.96), shirt, 0, 0, 0, UA);
    A(new THREE.CylinderGeometry(0.0525, 0.0515, 0.036, 18).scale(1, 1, 0.96), team, 0, -0.172, 0, UA);
    A(capsule(LFA, 0.041, 0.031, 16, [[0.045,-0.06],[0.039,-0.14]]).scale(1, 1, 0.94), skin, 0, 0, 0, FAr);
    for(const [a, y, w, h, t] of [[20,-0.085,0.007,0.026,0.5],[12,-0.105,0.006,0.02,-0.3],[50,-0.16,0.005,0.02,0.4]]){ const g = onLimb(A(ell(0.003, h, w, 10, 6), smear, 0, 0, 0, FAr), s, a, y, y < -0.12 ? 0.0365 : 0.0415); g.rotation.order = 'YXZ'; g.rotation.x = t; }
    if(s < 0){ A(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 16), blk, 0, -0.205, 0, FAr); onLimb(A(rbox(0.012, 0.032, 0.03, 0.004), blk, 0, 0, 0, FAr), s, 0, -0.205, 0.036); onLimb(A(rbox(0.003, 0.02, 0.02, 0.001), glassM, 0, 0, 0, FAr), s, 0, -0.205, 0.043); }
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


  // LEGS: straight coverall legs over work boots
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.087, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.069,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.04, 0.083], [-0.2, 0.079], [-0.37, 0.061]], 0.006, 0.004, uniD);
    const onTh = (m, s, a, y, r) => { onLimb(m, s, a, y, r - 0.006); m.rotation.order = 'YXZ'; m.rotation.z = -0.15; return m; };
    onTh(A(rbox(0.022, 0.15, 0.085, 0.006), uni, 0, 0, 0, TH), s, 28, -0.25, 0.079); onTh(A(rbox(0.014, 0.012, 0.089, 0.004), uniD, 0, 0, 0, TH), s, 28, -0.178, 0.080);
    for(const a of [2, 54]) onTh(A(rbox(0.004, 0.14, 0.004, 0.0015), uniD, 0, 0, 0, TH), s, a, -0.25, 0.085);
    if(s > 0){ for(const [a, c] of [[18, chrome], [34, chromeD]]){ onTh(A(rbox(0.005, 0.07, 0.012, 0.002), c, 0, 0, 0, TH), s, a, -0.158, 0.094); onTh(A(C(0.012, 0.007, 12), c, 0, 0, 0, TH), s, a, -0.12, 0.099).rotation.z = Math.PI/2; } }
    else onTh(A(C(0.005, 0.09, 8), yel, 0, 0, 0, TH), s, 26, -0.17, 0.084);
    // knee patch, grease
    onLimb(A(ell(0.012, 0.055, 0.040, 14, 10), uniD, 0, 0, 0, TH), s, 90, -0.392, 0.0535);
    { const g = onLimb(A(ell(0.003, 0.034, 0.012, 10, 6), grease, 0, 0, 0, TH), s, 74, -0.21, 0.0795); g.rotation.order = 'YXZ'; g.rotation.set(0.5, g.rotation.y, -0.09); }
    A(lathe([[0.0004,-0.288],[0.064,-0.286],[0.067,-0.27],[0.064,-0.2],[0.0635,-0.1],[0.062,-0.03],[0.05,0.03],[0.0004,0.05]], 18).scale(1.02, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.02, -0.115, 0, SH);
    A(lathe([[0.064,-0.29],[0.069,-0.288],[0.069,-0.262],[0.065,-0.258]], 18).scale(1.02, 1, 0.94), hemM, 0, 0, 0, SH);              // rolled cuff
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.05,-0.31],[0.052,-0.245],[0.053,-0.232],[0.0004,-0.231]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.054,-0.25],[0.0565,-0.245],[0.0565,-0.232],[0.054,-0.228]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH); // padded collar
    A(rbox(0.01, 0.15, 0.032, 0.004), bootD, 0.057, -0.315, 0, SH);                  // tongue / lace panel
    for(let i=0;i<5;i++){ const y = -0.375 + i*0.027;
      for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.04, 0.0012), lace, 0.063, y, 0, SH); l.rotation.x = k*0.5; }
      for(const k of [-1,1]) add(C(0.0035, 0.008, 6), metal, 0.058, y, 0.021*k, SH).rotation.x = Math.PI/2; }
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


  // ADJUSTABLE WRENCH on the 'rifle' joint: +X runs from the fist to the jaws
  const R = J.rifle;
  extrude([[-0.075,-0.014],[-0.085,0],[-0.075,0.014],[0.10,0.0145],[0.46,0.021],[0.50,0.032],[0.50,-0.032],[0.46,-0.021],[0.10,-0.0145]], 0.017, chrome, 0, R, 0.003);
  for(const y of [-1,1]) { const r = A(rbox(0.38, 0.006, 0.024, 0.0025), chrome, 0.27, 0.0165*y, 0, R); r.rotation.z = 0.0145*y; }     // I-beam flanges
  A(rbox(0.23, 0.014, 0.0195, 0.002), chromeD, 0.27, 0, 0, R);                                                                       // recessed web
  A(rbox(0.16, 0.034, 0.025, 0.009), redG, 0.0, 0, 0, R); A(rbox(0.012, 0.038, 0.029, 0.005), redG, 0.078, 0, 0, R);              // dipped grip
  add(new THREE.TorusGeometry(0.012, 0.004, 6, 14), chrome, -0.086, 0, 0, R);
  extrude([[0.47,-0.026],[0.47,0.026],[0.53,0.060],[0.61,0.086],[0.672,0.088],[0.684,0.074],[0.676,0.044],[0.602,0.024],[0.588,-0.03],[0.598,-0.064],[0.566,-0.076],[0.52,-0.05]], 0.034, chrome, 0, R, 0.004);
  extrude([[0.594,-0.026],[0.664,-0.006],[0.676,-0.022],[0.664,-0.058],[0.622,-0.088],[0.578,-0.084],[0.574,-0.062]], 0.027, chromeD, 0, R, 0.004);
  A(rbox(0.018, 0.104, 0.026, 0.003), chromeD, 0.585, -0.03, 0, R).rotation.z = 0.25;
  A(C(0.0125, 0.034, 12), chromeD, 0.553, -0.012, 0, R).rotation.z = 0.25; for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0128, 0.0016, 4, 14).rotateX(Math.PI/2), blk, 0.553 + (i-1.5)*-0.002, -0.012 + (i-1.5)*0.008, 0.006, R).rotation.z = 0.25;
  for(const z of [-1,1]){ add(C(0.005, 0.004, 10), blk, 0.545, 0.032, 0.0175*z, R).rotation.x = Math.PI/2; A(ell(0.026, 0.013, 0.002, 10, 6), grease, 0.63, 0.064, 0.0165*z, R); }

  // BULK: thicken each bone's parts around its own axis (joints stay put)
  const BULK = {hips:[1.22,1.2], spine:[1.18,1.06], chest:[1.18,1.05], neck:[1.03,1.03], clavicle:[1.15,1.3],
    upperarm:[1.1,1.1], forearm:[1.06,1.06], thigh:[1.18,1.17], shin:[1.12,1.12], foot:[1.0,1.0], toes:[1.0,1.0]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.20*sstep(0.08, 0.225, y) - 0.10*sstep(0.255, 0.29, y);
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
