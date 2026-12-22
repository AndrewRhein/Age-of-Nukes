// French Foreign Legion pioneer (sapeur): white kepi, full beard, buff leather apron, green and red epaulettes, blue
// waist sash, felling axe over the right shoulder, FAMAS slung from the left shoulder with the left hand on its grip.
// Built on the shared jointed base figure. Axes: +X front, +Y up, +Z his right.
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
  const setW = (o, m) => { root.updateMatrixWorld(true); const s = V(1,1,1);
    o.parent.matrixWorld.clone().invert().multiply(m).decompose(o.position, o.quaternion, s); root.updateMatrixWorld(true); };
  // body attitude: upright, chest out, caught in the Legion's slow march
  J.hips.position.y = 0.932;
  J.hips.rotation.set(0, -4*D, 0);
  J.spine.rotation.set(0, 2*D, 1*D);
  J.chest.rotation.set(0, 2*D, 1*D);
  J.neck.rotation.set(0, 0, -1*D);
  J.head.rotation.set(0, -4*D, 1*D);
  J.l_clavicle.rotation.set(0, 6*D, 0);
  J.r_clavicle.rotation.set(0, -4*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.21, 0.095, -0.115), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.16, 0.095, 0.125), V(1, 0, 0.2), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -12*D, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [66, 78] : [6, 4], middle: [74, 86], ring: [78, 86], pinky: [82, 84]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s < 0) J.l_index.rotation.z = 34*D;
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
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  // axe frame: x up the handle, z to his right (cutting edge), handle resting on top of the right shoulder
  const gp = V(0.315, 1.125, 0.225), ax = V(-0.02, 1.535, 0.222).sub(gp).normalize(), az = V(0, 0, 1);
  az.sub(ax.clone().multiplyScalar(az.dot(ax))).normalize();
  const AW = new THREE.Matrix4().makeBasis(ax, new THREE.Vector3().crossVectors(az, ax), az).setPosition(gp);
  const RH = handInRifle(V(0, 0, 0), V(1, 0, 0), 24*D, 1, V(-0.002, -0.073, -0.031));
  AW.clone().multiply(RH).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.35, -0.6, 1.0), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  setW(joint('axe', 'r_hand', 0, 0, 0), AW);
  // FAMAS hanging at the left hip, left hand on the pistol grip
  const RW = new THREE.Matrix4().compose(V(0.10, 1.075, -0.355), qEuler(0, 5*D, -9*D, 'YZX'), V(1,1,1));
  setW(joint('rifle', 'chest', 0, 0, 0), RW);
  const LH = handInRifle(V(0.012, -0.095, 0), V(0.25, 0.97, 0), 6*D, -1, V(-0.004, -0.072, 0.031));
  RW.clone().multiply(LH).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.55, -0.1, -1.0), LUA, LFA, 1);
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
  id:'fr-legion', name:'Foreign Legion Pioneer', nation:'France',
  role:'Legion sapper: breaches obstacles with axe and FAMAS',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  const sm = o => Object.assign({flatShading:false}, o || {});
  // four-tone Central European style camouflage: broad, ragged, mostly horizontal strokes
  const uni = (() => {
    let s = 40961; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = '#7d7650'; g.fillRect(0,0,n,n);
    for(const [c, count, L, W] of [['#46592f', 15, 74, 25], ['#5f4329', 11, 58, 17], ['#20211a', 13, 46, 7]]){ g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, l = L*(0.6+r()*0.7), w = W*(0.6+r()*0.7), sl = (r()-0.5)*0.5, up = [], dn = [];
        for(let i=0;i<=9;i++){ const t = i/9, x = (t-0.5)*l, e = Math.sqrt(Math.sin(Math.PI*Math.min(0.97, Math.max(0.03, t)))); up.push([x, sl*x - w*e*(0.3+r()*0.35)]); dn.push([x, sl*x + w*e*(0.3+r()*0.35)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); up.concat(dn.reverse().slice()).forEach(([x,y],i) => i ? g.lineTo(cx+ox+x, cy+oy+y) : g.moveTo(cx+ox+x, cy+oy+y)); dn.reverse(); g.closePath(); g.fill(); } } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = ['#5c5f3a']; return m;
  })(), cover = uni;
  const skin = paint(0xb98060, sm({roughness:0.78})), skinD = paint(0x96624a, sm()), lip = paint(0x9a5a4c, sm());
  const hair = paint(0x5e3a20, sm({roughness:0.95})), hairL = paint(0x77492a, sm({roughness:0.95})), hairD = paint(0x452a18, sm({roughness:0.95})), brow = hairD;
  const buff = paint(0xc08a4a, sm({roughness:0.75})), buffD = paint(0x8a5d2e, sm()), kepi = paint(0xeeece4, sm()), kepiD = paint(0xd2cfc4, sm());
  const wht = paint(0xe6e2d6, sm()), whtD = paint(0xc4bfb0, sm()), gold = M(0xc99a35, sm({roughness:0.35, metalness:0.3})), patent = M(0x131416, sm({roughness:0.2}));
  const epG = paint(0x1f5a35, sm()), epR = paint(0xa8201f, sm()), sash = paint(0x27407c, sm());
  const bootM = M(0x232323, sm({roughness:0.4})), bootD = M(0x181818, sm({roughness:0.45})), sole = M(0x121212, sm()), lace = M(0x2e2d2b, sm());
  const wood = paint(0xb98a52, sm()), steel = M(0x8d9396, sm({roughness:0.35})), edge = M(0xd5dadc, sm({roughness:0.2})), od = paint(0x4c5136, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2b2e2e, sm({roughness:0.5})), gunD = M(0x1a1b1c, sm({roughness:0.6})), poly = M(0x30342f, sm({roughness:0.65}));
  const metal = M(0x7d8284, sm({roughness:0.4})), rub = M(0x1d1d1d, sm()), eyeW = M(0xe9e6dd, sm({roughness:0.3})), iris = M(0x35506a, sm({roughness:0.2})), team = mats.team;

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
  let fs = 991; const rnd = () => (fs = (fs*16807) % 2147483647) / 2147483647;
  const bodyM = []; const S = (m) => { bodyM.push(m); return m; };                  // meshes the apron drapes over

  // ---------- trousers seat, field shirt ----------
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
  S(A(lathe([[0.170,-0.09],[0.174,-0.06],[0.170,0.0],[0.162,0.05],[0.155,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H));
  for(const s of [-1,1]){ A(rbox(0.05, 0.055, 0.008, 0.003), uni, -0.09, -0.03, 0.132*s, H).rotation.y = 0.75*s; }     // back pockets
  S(A(lathe([[0,-0.135],[0.148,-0.13],[0.152,-0.06],[0.150,0.04],[0.150,0.12],[0.155,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP));
  S(A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH));
  A(lathe([[0.066,0.25],[0.073,0.258],[0.077,0.29],[0.073,0.30],[0.064,0.296]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.008, 0.035, 0.05, 0.003), uni, 0.066, 0.262, 0.042*s, CH); c.rotation.set(0.25*s, -0.5*s, -0.75); }
  A(rbox(0.006, 0.30, 0.004, 0.0015), uni, -0.115, 0.05, 0, CH);                    // back pleat

  // ---------- neck, face ----------
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  for(const s of [-1,1]){
    A(ell(0.0115, 0.0085, 0.0145, 12, 8), eyeW, 0.0965, 0.080, 0.031*s, HD);
    add(C(0.0058, 0.003, 12), iris, 0.1075, 0.0795, 0.030*s, HD).rotation.z = Math.PI/2; add(C(0.0028, 0.0036, 8), blk, 0.1078, 0.0795, 0.030*s, HD).rotation.z = Math.PI/2;
    A(ell(0.0125, 0.004, 0.0175, 12, 6), skin, 0.0965, 0.0895, 0.031*s, HD); A(ell(0.012, 0.004, 0.0165, 12, 6), skinD, 0.096, 0.0715, 0.031*s, HD);
    const eb = A(ell(0.008, 0.006, 0.022, 10, 6), hairD, 0.111, 0.103, 0.032*s, HD); eb.rotation.x = 0.18*s; eb.rotation.y = -0.25*s;
    A(ell(0.007, 0.006, 0.007, 8, 6), skin, 0.106, 0.043, 0.012*s, HD);              // nostrils
    A(ell(0.017, 0.036, 0.008, 10, 8), hair, 0.022, 0.066, 0.0745*s, HD).rotation.y = 0.12*s;   // sideburns
    A(ell(0.03, 0.038, 0.016, 12, 8), hair, 0.036, 0.024, 0.064*s, HD);              // beard on the cheeks
  }
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  // full beard: solid core, then overlapping tapered locks; moustache
  A(ell(0.05, 0.055, 0.062, 18, 12), hair, 0.058, -0.004, 0, HD);
  A(ell(0.036, 0.075, 0.05, 16, 12), hair, 0.076, -0.055, 0, HD);
  A(ell(0.008, 0.005, 0.02, 10, 6), lip, 0.1085, 0.0165, 0, HD);
  const lock = (x, y, z, L, r, rx, rz, m) => { const k = A(capsule(L, r, r*0.25, 7, [[r*0.95, -L*0.45]]), m, x, y, z, HD); k.rotation.set(rx, 0, rz); return k; };
  for(let row=0; row<4; row++) for(let i=0;i<9;i++){ const u = (i-4 + (row%2 ? 0.5 : 0))/4.5, w = 0.062 - row*0.008, z = u*w, x = 0.052 + (0.058 + row*0.003)*Math.sqrt(Math.max(0, 1 - u*u*0.85)), y = 0.012 - row*0.032 + 0.028*u*u;
    lock(x, y, z, 0.05 + rnd()*0.016, 0.0125, -u*0.28 + (rnd()-0.5)*0.16, -0.02 + (rnd()-0.5)*0.12, [hair, hairL, hair, hairD][Math.floor(rnd()*4)]); }
  for(const s of [-1,1]) for(let i=0;i<3;i++){ const k = A(capsule(0.034 + i*0.006, 0.0085, 0.003, 8), i%2 ? hairL : hair, 0.112 - i*0.002, 0.029 - i*0.004, 0.005*s, HD); k.rotation.set(-s*(1.15 - i*0.22), 0, 0); k.rotation.y = 0.35*s; }

  // ---------- white kepi ----------
  const kp = new THREE.Group(); HD.add(kp); kp.position.set(0.0, 0.134, 0); kp.rotation.z = -0.03;
  const kS = [1, 1, 0.86];
  A(lathe([[0.108,0],[0.113,0.002],[0.113,0.044],[0.109,0.048],[0.101,0.112],[0.098,0.117],[0.092,0.117],[0.088,0.110],[0,0.109]], 32).scale(...kS), kepi, 0, 0, 0, kp);
  A(new THREE.TorusGeometry(0.0985, 0.003, 6, 32).rotateX(Math.PI/2).scale(...kS), kepiD, 0, 0.115, 0, kp);
  for(const a of [0, 90, 180, 270]) strap(kp, V(0.110*Math.cos(a*D), 0.048, 0.0946*Math.sin(a*D)), V(0.1005*Math.cos(a*D), 0.114, 0.0864*Math.sin(a*D)), 0.004, 0.003, kepiD, V(Math.cos(a*D), 0.1, Math.sin(a*D)));
  { const pts = []; for(let j=0;j<=24;j++){ const t = (62 + j*236/24)*D; pts.push(V(0.1145*Math.cos(t), 0.028, 0.1145*0.86*Math.sin(t))); }  // team-colour band, open at the front
    for(let j=0;j<24;j++) strap(kp, pts[j], pts[j+1], 0.027, 0.005, team, pts[j].clone().add(pts[j+1]).multiplyScalar(0.5).setY(0), 0.003); }
  { // patent visor: downward-sloping crescent
    const pos = [], idx = [], n = 18, m = 5; for(const lay of [0, 1]) for(let i=0;i<=m;i++) for(let j=0;j<=n;j++){ const t = (-64 + 128*j/n)*D, u = i/m, w = 0.050*Math.pow(Math.cos(t*0.98*90/64), 0.55), r = 0.108 + w*u;
      pos.push(r*Math.cos(t*(1-0.06*u)), 0.006 - 0.021*u*Math.max(0.2, Math.cos(t)) - 0.008*u*u - lay*0.004, r*0.86*Math.sin(t*(1-0.06*u))); }
    const o = (m+1)*(n+1); for(let i=0;i<m;i++) for(let j=0;j<n;j++){ const a = i*(n+1)+j, b = a+1, c = a+n+1, d = c+1; idx.push(a,b,c,b,d,c, a+o,c+o,b+o,b+o,c+o,d+o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); 
    const vm = patent.clone(); vm.side = THREE.DoubleSide; add(g, vm, 0, 0, 0, kp);
    const rim = []; for(let j=0;j<=n;j++){ const k = (m*(n+1)+j)*3; rim.push(V(pos[k], pos[k+1]-0.002, pos[k+2])); } add(tube(rim, 0.0028, 40, 5), patent, 0, 0, 0, kp);
    const ch = []; for(let j=0;j<=14;j++){ const t = (-66 + 132*j/14)*D; ch.push(V(0.1165*Math.cos(t), 0.009, 0.1165*0.86*Math.sin(t))); } add(tube(ch, 0.0042, 40, 6), gold, 0, 0, 0, kp);
    for(const s of [-1,1]) add(new THREE.SphereGeometry(0.0085, 10, 8), gold, 0.1165*Math.cos(66*D), 0.010, 0.1165*0.86*Math.sin(66*D)*s, kp);
    add(new THREE.SphereGeometry(1, 14, 8).scale(0.005, 0.012, 0.012), gold, 0.1125, 0.032, 0, kp);   // plain round boss
  }

  // ---------- arms: rolled sleeves, bare forearms, white gauntlet gloves ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, 0, 0.08*s, CL);
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);
    A(capsule(0.245, 0.054, 0.05, 16, [[0.057,-0.11],[0.053,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    A(capsule(LUA, 0.044, 0.042, 14, [[0.045,-0.2]]).scale(1, 1, 0.95), skin, 0, 0, 0, UA);
    A(lathe([[0.04,-0.273],[0.0585,-0.27],[0.060,-0.255],[0.0595,-0.236],[0.052,-0.23]], 18).scale(1, 1, 0.95), uni, 0, 0, 0, UA);   // rolled cuff
    A(new THREE.TorusGeometry(0.0585, 0.0035, 6, 18), uni, 0, -0.252, 0, UA).rotation.x = Math.PI/2;
    A(new THREE.CylinderGeometry(0.060, 0.060, 0.036, 18).scale(1, 1, 0.96), team, 0, -0.188, 0, UA);   // armband
    onLimb(A(rbox(0.012, 0.085, 0.066, 0.004), uni, 0, 0, 0, UA), s, 30, -0.112, 0.056); onLimb(A(rbox(0.014, 0.026, 0.07, 0.004), uni, 0, 0, 0, UA), s, 30, -0.076, 0.058);
    onLimb(add(C(0.005, 0.005, 8), blk, 0, 0, 0, UA), s, 30, -0.08, 0.067).rotation.z = Math.PI/2;
    limbSeam(UA, s, -60, [[-0.04, 0.053], [-0.12, 0.057], [-0.23, 0.052]]);
    A(capsule(LFA-0.02, 0.043, 0.024, 16, [[0.046,-0.05],[0.041,-0.13]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    A(ell(0.024, 0.075, 0.02, 12, 8), skin, 0.018, -0.075, 0.024*s, FAr);            // forearm muscle
    A(lathe([[0.034,-0.262],[0.036,-0.25],[0.045,-0.20],[0.0595,-0.135],[0.062,-0.122],[0.045,-0.115]], 20).scale(1, 1, 0.95), wht, 0, 0, 0, FAr);  // flared gauntlet
    A(new THREE.TorusGeometry(0.0605, 0.0035, 6, 20).scale(1, 0.95, 1), whtD, 0, -0.121, 0, FAr).rotation.x = Math.PI/2;
    A(new THREE.TorusGeometry(0.0415, 0.003, 6, 20).scale(1, 0.95, 1), whtD, 0, -0.222, 0, FAr).rotation.x = Math.PI/2;
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), wht, 0, 0.004, 0, HA);
    A(rbox(0.082, 0.095, 0.03, 0.012), wht, 0, -0.052, 0, HA);
    for(const k of [-0.019, 0, 0.019]) A(rbox(0.004, 0.06, 0.004, 0.0015), whtD, k, -0.055, 0.015*s, HA);   // stitched points
    A(ell(0.02, 0.03, 0.016, 10, 8), wht, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), wht, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.95, r*0.85, 10), wht, 0, 0, 0, J[p+f+'2']); }
    A(capsule(0.04, 0.012, 0.0115, 10), wht, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.011, 0.0095, 10), wht, 0, 0, 0, J[p+'thumb2']);
  }

  // ---------- legs: camo trousers bloused into high black combat boots with two-buckle cuffs ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    S(A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH));
    onLimb(A(rbox(0.022, 0.14, 0.1, 0.008), uni, 0, 0, 0, TH), s, 0, -0.235, 0.080); onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), uni, 0, 0, 0, TH), s, 0, -0.155, 0.088);
    for(const a of [-14, 14]) onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, a, -0.165, 0.096).rotation.z = Math.PI/2;
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);
    S(A(capsule(0.2, 0.06, 0.053, 16, [[0.062,-0.08],[0.058,-0.15]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH));
    A(ell(0.04, 0.07, 0.044, 14, 10), uni, -0.02, -0.105, 0, SH);
    A(lathe([[0.05,-0.222],[0.061,-0.216],[0.064,-0.198],[0.061,-0.178],[0.053,-0.16]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH);
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.36],[0.052,-0.29],[0.056,-0.22],[0.056,-0.205],[0.0004,-0.204]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.053,-0.31],[0.0575,-0.306],[0.0595,-0.222],[0.0555,-0.216]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH);                 // leather cuff
    for(const y of [-0.243, -0.282]){ A(new THREE.CylinderGeometry(0.0605, 0.0605, 0.015, 18).scale(1.16, 1, 1), bootM, 0, y, 0, SH);
      onLimb(A(rbox(0.008, 0.022, 0.022, 0.003), metal, 0, 0, 0, SH), s, 20, y, 0.066); onLimb(A(rbox(0.007, 0.012, 0.03, 0.002), bootD, 0, 0, 0, SH), s, -8, y, 0.063); }
    A(rbox(0.01, 0.07, 0.032, 0.004), bootD, 0.057, -0.35, 0, SH);
    for(let i=0;i<3;i++){ const y = -0.375 + i*0.025; for(const k of [-1,1]) A(rbox(0.004, 0.0035, 0.04, 0.0012), lace, 0.063, y, 0, SH).rotation.x = k*0.5; }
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
  // DRESS AND GEAR (after the bulk step: sizes are real metres on the final body)
  // =====================================================================
  const w2 = (o, x, y, z) => o.localToWorld(V(x, y, z)), cc = V(0, 0.1, 0);
  // blue waist sash: three wound turns, with the loose end hanging at the right back
  for(let i=0;i<3;i++){ const m = A(lathe([[0.93,-0.022],[0.985,-0.018],[1.0,0],[0.985,0.018],[0.93,0.022]], 28).scale(0.171, 1, 0.216), sash, 0, -0.03 + i*0.034, 0, SP); m.rotation.set((i-1)*0.05, 0, (i%2 ? 1 : -1)*0.03); }
  // leather apron: a sheet draped over chest, hips and thighs by casting rays from the front
  const apM = buff.clone(); apM.side = THREE.DoubleSide; apM.userData = buff.userData;
  const ray = new THREE.Raycaster(), hipsX = V(1, 0, 0).transformDirection(H.matrixWorld);
  function drape(parent, rows, cols, half, y0, y1, off, slack){
    parent.updateMatrixWorld(true); const g = [], fx = V(1,0,0).transformDirection(parent.matrixWorld).negate();
    for(let i=0;i<=rows;i++){ const y = y0 + (y1-y0)*i/rows, hw = half(i/rows), row = [];
      for(let j=0;j<=cols;j++){ const z = -hw + 2*hw*j/cols; ray.set(w2(parent, 1.2, y, z), fx); const h = ray.intersectObjects(bodyM, false)[0];
        row.push({y, z, x: h ? parent.worldToLocal(h.point.clone()).x + off : null}); }
      g.push(row); }
    for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){ const up = i ? g[i-1][j].x : null, c = g[i][j]; if(c.x === null) c.x = up === null ? 0.05 : up - 0.004; if(up !== null) c.x = Math.max(c.x, up - slack); }
    for(let k=0;k<10;k++) for(let i=1;i<=rows;i++) for(let j=0;j<=cols;j++){ const c = g[i][j], a = g[i][Math.max(0, j-1)], b = g[i][Math.min(cols, j+1)], u = g[i-1][j], d = g[Math.min(rows, i+1)][j];
      if(j && j < cols) c.x = Math.max(c.x, (a.x+b.x)/2); if(i < rows) c.x = Math.max(c.x, (u.x+d.x)/2); }
    return g; }
  function sheet(parent, g, m){ const pos = [], idx = [], n = g[0].length; g.forEach(r => r.forEach(c => pos.push(c.x, c.y, c.z)));
    for(let i=0;i<g.length-1;i++) for(let j=0;j<n-1;j++){ const a = i*n+j; idx.push(a, a+n, a+1, a+1, a+n, a+n+1); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(idx); b.computeVertexNormals(); return add(b, m, 0, 0, 0, parent); }
  const pv = c => V(c.x, c.y, c.z);
  const bib = drape(CH, 14, 14, t => 0.105 + 0.055*t, 0.16, -0.20, 0.014, 0.02);
  sheet(CH, bib, apM);
  const skirt = drape(H, 24, 20, t => 0.185 + 0.03*t, 0.10, -0.46, 0.026, 0.004);
  sheet(H, skirt, apM);
  const edgeT = (parent, pts, r=0.005) => A(tube(pts, r, pts.length*3, 6), buffD, 0, 0, 0, parent);
  edgeT(CH, bib[0].map(pv)); edgeT(CH, bib.map(r => pv(r[0]))); edgeT(CH, bib.map(r => pv(r[14])));
  edgeT(H, skirt[24].map(pv)); edgeT(H, skirt.map(r => pv(r[0]))); edgeT(H, skirt.map(r => pv(r[20])));
  for(const j of [2, 18]) { const pts = skirt.slice(3).map(r => pv(r[j]).add(V(0.002,0,0))); A(tube(pts, 0.0025, 50, 4), buffD, 0, 0, 0, H); }   // stitched seams
  for(const j of [2, 12]) for(const i of [1]) { const c = pv(bib[i][j]); add(C(0.011, 0.008, 12), gold, c.x+0.003, c.y, c.z, CH).rotation.z = Math.PI/2; }
  // apron pocket with folding rule and chisel
  { const c = pv(bib[5][7]); A(rbox(0.016, 0.085, 0.12, 0.005), buff, c.x+0.007, c.y-0.02, c.z, CH); A(rbox(0.020, 0.012, 0.124, 0.003), buffD, c.x+0.008, c.y+0.02, c.z, CH);
    A(rbox(0.006, 0.09, 0.02, 0.002), wood, c.x+0.004, c.y+0.03, c.z-0.035, CH); rod(CH, V(c.x+0.004, c.y, c.z+0.03), V(c.x+0.004, c.y+0.062, c.z+0.03), 0.009, wood, 10); add(C(0.010, 0.006, 10), steel, c.x+0.004, c.y+0.064, c.z+0.03, CH); }
  for(const s of [-1,1]){                                                             // neck straps of the apron
    const c = pv(bib[0][s > 0 ? 13 : 1]); strapPath(CH, [c, V(0.142, 0.21, 0.108*s), V(0.09, 0.262, 0.106*s), V(0.0, 0.29, 0.102*s), V(-0.08, 0.272, 0.09*s), V(-0.128, 0.237, 0.074*s), V(-0.156, 0.18, 0.042*s), V(-0.164, 0.10, -0.01*s), V(-0.154, -0.02, -0.06*s), V(-0.142, -0.14, -0.10*s)], 0.026, 0.006, buffD, cc);
    A(rbox(0.008, 0.032, 0.036, 0.003), gold, 0.150, 0.198, 0.108*s, CH); }
  // belt over the apron: white leather with a plain brass plate, magazine pouches, hatchet sheath, canteen
  const BX = 0.182, BZ = 0.226, by = -0.045;
  const onB = (g, m, th, y, out) => onEll(A(g, m, 0, 0, 0, SP), BX, BZ, th, y, out);
  A(lathe([[0.985,-0.024],[1.0,-0.024],[1.0,0.024],[0.985,0.024]], 32).scale(BX, 1, BZ), wht, 0, by, 0, SP);
  A(lathe([[0.90,-0.02],[0.99,-0.02],[0.99,0.02],[0.90,0.02]], 32).scale(BX, 1, BZ), whtD, 0, by, 0, SP);
  onB(rbox(0.012, 0.058, 0.07, 0.006), gold, 0, by, 0.004); onB(C(0.018, 0.006, 16).rotateZ(Math.PI/2), gold, 0, by, 0.011);
  for(const s of [-1,1]) onB(rbox(0.008, 0.054, 0.014, 0.002), gold, 17*s, by, 0.002);
  const pouch = (th, w, h, d, y, mat, m2) => { onB(rbox(d, h, w, 0.007), mat, th, y, d/2); onB(rbox(d+0.008, h*0.36, w+0.006, 0.006), m2, th, y+h*0.34, d/2+0.001);
    onB(rbox(0.006, h*0.3, 0.016, 0.002), m2, th, y+h*0.08, d+0.004); onB(C(0.006, 0.006, 8).rotateZ(Math.PI/2), gold, th, y-h*0.02, d+0.007); };
  pouch(56, 0.085, 0.13, 0.045, by-0.03, wht, whtD);
  pouch(152, 0.085, 0.13, 0.05, by-0.03, od, od); pouch(-150, 0.12, 0.14, 0.06, by-0.045, od, od);
  onB(rbox(0.03, 0.06, 0.09, 0.006), buffD, 100, by-0.02, 0.014); onB(rbox(0.026, 0.12, 0.034, 0.005), buffD, 100, by-0.09, 0.014);        // billhook sheath
  { const m = onB(C(0.012, 0.11, 10), wood, 100, by+0.06, 0.016); onB(C(0.014, 0.012, 10), steel, 100, by+0.012, 0.016); }
  // epaulettes: green strap and pad, red crescent and fringe
  for(const s of [-1,1]){
    const e = new THREE.Group(); CH.add(e); e.position.set(-0.004, 0.284, 0.178*s); e.rotation.x = 0.17*s;
    A(rbox(0.062, 0.012, 0.12, 0.004), epG, 0, 0.006, -0.03*s, e); for(const x of [-0.028, 0.028]) A(rbox(0.005, 0.015, 0.12, 0.002), epR, x, 0.006, -0.03*s, e);
    A(ell(0.066, 0.013, 0.052, 20, 10), epG, 0, 0.005, 0.055*s, e);
    add(C(0.008, 0.008, 10), gold, 0, 0.015, -0.075*s, e);
    const cr = []; for(let i=0;i<=12;i++){ const t = (-100 + i*200/12)*D; cr.push(V(0.066*Math.sin(t), 0.004, (0.055 + 0.052*Math.cos(t))*s)); }
    A(tube(cr, 0.010, 36, 8), epR, 0, 0, 0, e); A(tube(cr.map(v => V(v.x*0.8, 0.013, (v.z*s*0.8 + 0.011)*s)), 0.004, 36, 6), epR, 0, 0, 0, e);
    for(let i=0;i<=16;i++){ const t = (-92 + i*184/16)*D, a = V(0.068*Math.sin(t), 0.002, (0.055 + 0.055*Math.cos(t))*s), o = V(Math.sin(t), 0, Math.cos(t)*s); rod(e, a, a.clone().add(V(o.x*0.012, -0.062, o.z*0.012)), 0.0052, epR, 6, 0.0044); }
  }
  // braided lanyard at the left shoulder
  A(tube([V(0.06, 0.262, -0.17), V(0.12, 0.2, -0.185), V(0.150, 0.12, -0.165), V(0.166, 0.10, -0.13), V(0.160, 0.16, -0.11), V(0.13, 0.22, -0.13)], 0.0055, 36, 6), epR, 0, 0, 0, CH);

  // ---------- felling axe ----------
  const X = J.axe;
  { const c = [], n = 22; for(let i=0;i<=n;i++){ const x = -0.17 + 0.95*i/n; c.push([x, 0.006*Math.sin(i/n*6.0)]); }      // slightly curved ash handle, oval section
    for(let i=0;i<4;i++){ const seg = c.slice(Math.round(i*n/4), Math.round((i+1)*n/4)+1), pts = seg.map(([x,z]) => V(x, 0, z*0.5)); A(tube(pts, i ? 0.0145 : 0.0155, 14, 10).scale(1, 1.0, 1.25), wood, 0, 0, 0, X); } }
  A(ell(0.022, 0.018, 0.026, 12, 8), wood, -0.172, 0, 0, X);
  for(const x of [-0.12, 0.10]) rod(X, V(x, 0, 0), V(x+0.014, 0, 0), 0.0195, buffD, 12);
  // head: z is the cutting direction, x along the handle, y the thickness
  const wedge = (o, y0, y1, m) => { const g = [], f = [], N = o.length;                                                        // o: [z, x, half thickness]
    const s = new THREE.Shape(); o.forEach(([z,x],i) => i ? s.lineTo(z, x) : s.moveTo(z, x)); s.closePath();
    const q = new THREE.ExtrudeGeometry(s, {depth:2, bevelEnabled:false}); const p = q.attributes.position;
    for(let i=0;i<p.count;i++){ const z = p.getX(i), x = p.getY(i), k = p.getZ(i) - 1; const t = y0 + (y1-y0)*Math.min(1, Math.max(0, (z-o[0][0])/(o[2][0]-o[0][0]))); p.setXYZ(i, x, k*t, z); }
    if(q.index){ const a = q.index.array; for(let i=0;i<a.length;i+=3){ const t = a[i]; a[i] = a[i+1]; a[i+1] = t; } } else { const a = p.array; for(let i=0;i<p.count;i+=3) for(let c=0;c<3;c++){ const t = a[i*3+c]; a[i*3+c] = a[(i+1)*3+c]; a[(i+1)*3+c] = t; } }
    q.deleteAttribute('uv'); q.computeVertexNormals(); return add(q, m, 0.715, 0, 0, X); };
  A(rbox(0.082, 0.050, 0.062, 0.006), steel, 0.715, 0, 0, X); A(rbox(0.07, 0.044, 0.045, 0.006), steel, 0.715, 0, -0.048, X);   // eye and poll
  wedge([[0.024,-0.038],[0.10,-0.056],[0.185,-0.088],[0.200,-0.03],[0.200,0.03],[0.185,0.075],[0.10,0.046],[0.024,0.038]], 0.022, 0.006, steel);
  wedge([[0.176,-0.086],[0.187,-0.091],[0.216,-0.05],[0.222,-0.005],[0.216,0.04],[0.187,0.078],[0.176,0.073],[0.194,0.03],[0.194,-0.03]], 0.0075, 0.003, edge);
  rod(X, V(0.75, 0, 0), V(0.782, 0, 0), 0.0175, wood, 12); A(rbox(0.004, 0.006, 0.026, 0.001), steel, 0.782, 0, 0, X);
  for(const k of [-1,1]) A(rbox(0.02, 0.004, 0.012, 0.0015), blk, 0.715, 0.0255*k, 0, X);

  // ---------- FAMAS F1 ----------
  const R = J.rifle, rr = (x0, x1, y, r, mat, n=10, z=0) => rod(R, V(x0, y, z), V(x1, y, z), r, mat, n);
  extrude([[-0.055,-0.045],[-0.055,0.034],[-0.30,0.034],[-0.345,0.022],[-0.352,-0.112],[-0.335,-0.122],[-0.24,-0.085],[-0.175,-0.052]], 0.044, poly, 0, R, 0.007);  // butt with receiver
  A(rbox(0.014, 0.135, 0.046, 0.005), rub, -0.354, -0.045, 0, R); A(rbox(0.13, 0.012, 0.036, 0.004), gunD, -0.225, 0.038, 0, R);
  A(rbox(0.20, 0.064, 0.040, 0.006), poly, 0.03, -0.006, 0, R);                      // lower body over the grip
  extrude([[-0.012,-0.034],[0.034,-0.034],[0.024,-0.08],[0.006,-0.145],[-0.034,-0.138],[-0.018,-0.08]], 0.030, poly, 0, R, 0.006);  // pistol grip
  extrude([[0.034,-0.036],[0.150,-0.036],[0.150,-0.046],[0.128,-0.092],[0.040,-0.098],[0.028,-0.092],[0.030,-0.086],[0.044,-0.088],[0.120,-0.083],[0.138,-0.046],[0.034,-0.046]], 0.014, gun, 0, R, 0.002);  // large trigger guard
  A(rbox(0.006, 0.028, 0.007, 0.002), gunD, 0.056, -0.05, 0, R).rotation.z = 0.2;
  extrude([[-0.155,-0.04],[-0.092,-0.04],[-0.088,-0.10],[-0.080,-0.215],[-0.140,-0.222],[-0.150,-0.10]], 0.024, gun, 0, R, 0.003);   // straight 25-round magazine
  for(const s of [-1,1]) for(const k of [0,1,2]) A(rbox(0.005, 0.13, 0.003, 0.001), gunD, -0.137 + k*0.018, -0.135, 0.0125*s, R).rotation.z = 0.06;
  A(rbox(0.066, 0.01, 0.030, 0.003), gunD, -0.110, -0.219, 0, R).rotation.z = -0.1; A(rbox(0.09, 0.022, 0.046, 0.004), gun, -0.124, -0.05, 0, R);
  extrude([[0.12,-0.040],[0.12,0.030],[0.275,0.022],[0.283,0.014],[0.283,-0.022],[0.268,-0.034]], 0.046, poly, 0, R, 0.006);         // handguard
  for(const s of [-1,1]) for(let i=0;i<6;i++) A(rbox(0.006, 0.04, 0.004, 0.0015), gunD, 0.145 + i*0.022, -0.006, 0.0235*s, R);
  // long carrying handle with sights inside
  extrude([[-0.13,0.030],[-0.115,0.092],[-0.095,0.106],[0.155,0.106],[0.182,0.094],[0.205,0.026],[0.182,0.026],[0.164,0.082],[0.145,0.090],[-0.085,0.090],[-0.098,0.080],[-0.105,0.030]], 0.026, poly, 0, R, 0.004);
  for(const s of [-1,1]) A(rbox(0.25, 0.012, 0.005, 0.002), gunD, 0.03, 0.104, 0.0125*s, R);
  A(rbox(0.012, 0.022, 0.012, 0.002), gunD, -0.075, 0.112, 0, R); A(rbox(0.006, 0.026, 0.005, 0.0015), gunD, 0.14, 0.114, 0, R);
  A(rbox(0.05, 0.014, 0.012, 0.003), gun, 0.05, 0.034, 0, R); add(C(0.007, 0.024, 8), metal, 0.05, 0.048, 0, R);                      // cocking lever
  for(const s of [-1,1]){ A(rbox(0.075, 0.022, 0.004, 0.002), gunD, -0.13, 0.008, 0.0225*s, R); A(rbox(0.03, 0.008, 0.005, 0.0015), metal, 0.0, -0.014, 0.0215*s, R);
    rod(R, V(0.215, 0.022, 0.029*s), V(0.01, 0.010, 0.030*s), 0.0055, gun, 8); A(rbox(0.03, 0.014, 0.010, 0.003), rub, 0.005, 0.010, 0.030*s, R); A(rbox(0.024, 0.022, 0.014, 0.003), gun, 0.215, 0.02, 0.024*s, R);   // folded bipod legs
    for(const x of [-0.30, -0.04, 0.10]) add(C(0.004, 0.004, 8), metal, x, 0.0, 0.0225*s, R).rotation.x = Math.PI/2; }
  rr(0.28, 0.36, 0.0, 0.0105, gun, 12); rr(0.30, 0.316, 0.0, 0.017, gunD, 14); rr(0.33, 0.337, 0.0, 0.016, gunD, 14); rr(0.355, 0.425, 0.0, 0.0125, gunD, 12); rr(0.412, 0.426, 0.0, 0.0138, gun, 12);
  for(const x of [0.375, 0.39, 0.403]) A(rbox(0.006, 0.027, 0.005, 0.001), blk, x, 0, 0, R);
  A(new THREE.TorusGeometry(0.010, 0.003, 6, 10), metal, 0.262, -0.036, 0, R); A(new THREE.TorusGeometry(0.010, 0.003, 6, 10), metal, -0.325, 0.034, 0, R);
  // sling: both ends of the rifle up over the left shoulder, inboard of the epaulette
  root.updateMatrixWorld(true);
  const gA = toL(CH, w2(R, 0.262, -0.036, 0.004)), gB = toL(CH, w2(R, -0.325, 0.040, 0.004));
  strapPath(CH, [gA, V(0.172, 0.13, -0.175), V(0.128, 0.225, -0.138), V(0.07, 0.276, -0.132), V(0.0, 0.302, -0.13), V(-0.07, 0.276, -0.135), V(-0.132, 0.215, -0.145), V(-0.166, 0.12, -0.175), gB], 0.028, 0.005, wht, cc);
  A(rbox(0.01, 0.034, 0.036, 0.003), gold, 0.172, 0.12, -0.170, CH);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
