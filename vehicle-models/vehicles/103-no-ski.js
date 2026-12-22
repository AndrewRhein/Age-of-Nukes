// Norwegian arctic ski trooper - mid-stride on white skis, a pole in each hand, HK416 slung across the chest,
// white over-suit and rucksack. Same jointed base body as the US Marine. Axes: +X front, +Y up, +Z his right.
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
const SKI = 0.036, POLE = 1.27;                             // ski + binding height under the boot sole; pole length below the grip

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
  // body attitude: leaning into the stride, left leg forward, right arm forward
  J.hips.position.set(0, 0.905, 0);
  J.hips.rotation.set(0, 6*D, -7*D);
  J.spine.rotation.set(0, 2*D, -6*D);
  J.chest.rotation.set(0, 5*D, -5*D);
  J.neck.rotation.set(0, -5*D, 5*D);
  J.head.rotation.set(0, -8*D, 10*D);
  J.r_clavicle.rotation.set(0, 14*D, 0);
  J.l_clavicle.rotation.set(0, 10*D, 0);
  // legs: front foot flat on its ski, back foot up on the toes (free-heel binding)
  ik2(J.l_thigh, J.l_shin, V(0.25, 0.095+SKI, -0.13), V(1, 0, -0.06), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 0, 0));
  ik2(J.r_thigh, J.r_shin, V(-0.47, 0.166+SKI, 0.13), V(1, 0, 0.08), LTH, LSH, -1);
  setWQ(J.r_foot, qEuler(0, 0, -35*D)); J.r_toes.rotation.z = 35*D;
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [72, 82], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // ski poles: 'r_pole' / 'l_pole' joints sit at the grip centre, +Y up the shaft, tip on the snow (y = 0)
  function pole(p, s, grip, tipZ, dirX, elbow, roll){
    const run = Math.sqrt(Math.max(0, POLE*POLE - grip.y*grip.y - (tipZ-grip.z)*(tipZ-grip.z)));
    const tip = V(grip.x + dirX*run, 0, tipZ), X = grip.clone().sub(tip).normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, roll);
    const Y = new THREE.Vector3().crossVectors(Z, X), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = grip.clone().sub(V(-0.002, -0.074, -0.031*s).applyMatrix4(m)), q = new THREE.Quaternion().setFromRotationMatrix(m);
    ik2(J[p+'upperarm'], J[p+'forearm'], w, elbow, LUA, LFA, 1);
    setWQ(J[p+'hand'], q); root.updateMatrixWorld(true);
    const g = joint(p+'pole', p+'hand', 0, 0, 0);
    g.position.copy(J[p+'hand'].worldToLocal(grip.clone()));
    setWQ(g, new THREE.Quaternion().setFromUnitVectors(V(0,1,0), X)); root.updateMatrixWorld(true);
  }
  pole('r_', 1, V(0.53, 1.13, 0.33), 0.40, -1, V(-0.3, -0.8, 0.9), 0);
  pole('l_', -1, V(-0.02, 0.86, -0.42), -0.46, -1, V(-1, 0.1, -0.7), 0);
  // HK416 hangs flat on the chest: muzzle down to his left, ejection side outward
  const rifle = joint('rifle', 'chest', 0.262, 0.045, -0.015);
  { const X = V(0.0, -0.70, -0.714).normalize(), Z = V(1, 0, 0), Y = new THREE.Vector3().crossVectors(Z, X);
    rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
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
  id:'no-ski', nation:'Norway', name:'Norwegian Ski Trooper',
  role:'Arctic light infantry on skis with slung HK416',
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
  // over-suit: snow white with sparse, soft grey digital smudges; under-uniform shows as muted green
  const uni = marpat(5, '#dfe4e6', [['#c3ccd1', 16, 8], ['#cfd6da', 18, 10], ['#a9b4ba', 5, 4]], '#d6dcdf');
  const cover = marpat(9, '#dfe4e6', [['#c3ccd1', 14, 8], ['#9aa6a0', 7, 5]], '#d6dcdf');
  const coy = paint(0x4d5740, sm()), coyD = paint(0x3a4231, sm()), web = paint(0x5a634a, sm());
  const tanM = paint(0xb9c1c4, sm()), od = paint(0x454e39, sm());
  const wht = paint(0xdfe3e4, sm()), whtD = paint(0xb4bdc2, sm()), wool = paint(0x3b4238, sm()), woolD = paint(0x2b312a, sm());
  const skin = paint(0xd99f80, sm({roughness:0.78})), skinD = paint(0xb2705a, sm()), brow = M(0x8a4a22, sm());
  const glove = paint(0x4a4d42, sm()), gloveD = paint(0x2d2f29, sm());
  const bootM = paint(0x2b2a28, sm()), bootD = paint(0x1c1b1a, sm()), sole = M(0x2f2a25, sm()), lace = M(0x59584f, sm());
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

  // ---------- smock: long skirt, hood bunched behind the neck, zip, drawcord ----------
  A(lathe([[0.176,-0.20],[0.194,-0.185],[0.199,-0.15],[0.196,-0.075],[0.186,-0.02],[0.170,0.03]], 24).scale(0.72, 1, 1), uni, -0.004, 0, 0, H);
  A(lathe([[0.186,-0.198],[0.200,-0.19],[0.200,-0.178],[0.195,-0.172]], 24).scale(0.72, 1, 1), whtD, -0.004, 0, 0, H);
  A(lathe([[0.158,0.056],[0.167,0.060],[0.167,0.072],[0.158,0.076]], 24).scale(0.71, 1, 1), whtD, -0.004, 0, 0, H);   // waist drawcord
  for(const s of [-1,1]){ const pk = A(rbox(0.014, 0.075, 0.085, 0.005), uni, 0.129, -0.055, 0.078*s, H); pk.rotation.y = -0.42*s;
    const fl = A(rbox(0.018, 0.022, 0.09, 0.005), whtD, 0.129, -0.014, 0.078*s, H); fl.rotation.y = -0.42*s; }
  { const hr = A(new THREE.TorusGeometry(0.070, 0.024, 10, 22).rotateX(Math.PI/2), uni, -0.012, 0.292, 0, CH); hr.rotation.z = -0.22;                 // hood roll, low at the throat
    const h2 = A(new THREE.TorusGeometry(0.078, 0.016, 8, 22).rotateX(Math.PI/2), whtD, -0.016, 0.276, 0, CH); h2.rotation.z = -0.2; }
  A(ell(0.044, 0.070, 0.080, 16, 12), uni, -0.092, 0.268, 0, CH);                                                          // hood bag
  for(const s of [-1,1]){ A(tube([V(0.082, 0.285, 0.03*s), V(0.118, 0.24, 0.035*s), V(0.125, 0.19, 0.034*s)], 0.003, 12, 5), od, 0, 0, 0, CH); add(C(0.006, 0.014, 8), blk, 0.125, 0.186, 0.034*s, CH); }
  // ---------- olive chest rig over the smock ----------
  const FO = [0.128, 0.182], BO = [0.120, 0.180];
  const PROF = [[0.262,0.11],[0.232,0.148],[0.19,0.168],[0.14,0.174],[0.07,0.171],[-0.02,0.162],[-0.095,0.152]];
  const prof = y => { for(let i=0;i<PROF.length-1;i++) if(y <= PROF[i][0] && y >= PROF[i+1][0]) return PROF[i][1] + (PROF[i+1][1]-PROF[i][1])*(PROF[i][0]-y)/(PROF[i][0]-PROF[i+1][0]); return 0.11; };
  function SF(y, z, out, dir){ const r = prof(y); return V(dir*(0.66*r*Math.sqrt(Math.max(0.05, 1 - z*z/(r*r))) + out), y, z); }   // point on the chest surface (before BULK)
  plate(crescent(0.108, 0.168, FO[0], FO[1], -66, 66, 16), -0.095, 0.075, coy, CH, 0.006);
  plate(crescent(0.108, 0.168, BO[0]+0.002, BO[1], 62, 298, 24), -0.07, -0.03, coyD, CH, 0.003);                            // back strap
  for(const s of [-1,1]){
    for(const tc of [80, 96]) plate(crescent(0.118, 0.178, 0.126, 0.186, s*tc-7, s*tc+7, 5), -0.072, -0.028, team, CH, 0.002);
    strapPath(CH, [V(0.112, 0.06, 0.085*s), SF(0.12, 0.082*s, 0.008, 1), SF(0.18, 0.080*s, 0.008, 1), SF(0.235, 0.076*s, 0.010, 1), V(0.0, 0.286, 0.078*s), SF(0.225, 0.08*s, 0.010, -1), SF(0.10, 0.08*s, 0.008, -1), V(-0.108, -0.04, 0.08*s)], 0.036, 0.009, coy, V(0, 0.1, 0.08*s));
    A(rbox(0.012, 0.028, 0.044, 0.003), blk, SF(0.13, 0.082, 0.014, 1).x, 0.13, 0.082*s, CH);
  }
  // magazine pouches low across the front (the rifle lies over the upper edge), side utility pouches
  for(const th of [-24, 0, 24]){
    onEll(A(rbox(0.030, 0.095, 0.062, 0.007), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.045, 0.014);
    onEll(A(rbox(0.034, 0.03, 0.066, 0.006), coyD, 0, 0, 0, CH), FO[0], FO[1], th, 0.0, 0.015);
    onEll(A(rbox(0.005, 0.03, 0.014, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.02, 0.033);
  }
  for(const s of [-1,1]){
    onEll(A(rbox(0.048, 0.10, 0.075, 0.012), coy, 0, 0, 0, CH), FO[0], FO[1], 54*s, -0.035, 0.022);
    onEll(A(rbox(0.052, 0.03, 0.079, 0.007), coyD, 0, 0, 0, CH), FO[0], FO[1], 54*s, 0.014, 0.023);
    onEll(add(C(0.006, 0.005, 8), blk, 0, 0, 0, CH), FO[0], FO[1], 54*s, 0.008, 0.051).rotation.z = Math.PI/2;
  }
  // map case and compass on a cord at the left shoulder strap
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, SF(0.17, 0.08, 0.016, 1).x, 0.17, -0.08, CH).rotation.z = 0.2;
  add(C(0.012, 0.004, 14), glassM, SF(0.17, 0.08, 0.025, 1).x, 0.172, -0.08, CH).rotation.z = Math.PI/2 + 0.2;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  // red beard and moustache
  A(ell(0.066, 0.056, 0.0675, 18, 12), brow, 0.026, 0.012, 0, HD);
  A(ell(0.030, 0.034, 0.037, 14, 10), brow, 0.078, -0.022, 0, HD);
  A(rbox(0.012, 0.011, 0.046, 0.005), brow, 0.1, 0.029, 0, HD);
  A(rbox(0.006, 0.006, 0.028, 0.002), skinD, 0.103, 0.0175, 0, HD);
  for(const s of [-1,1]) A(ell(0.026, 0.045, 0.007, 10, 8), brow, 0.012, 0.045, 0.077*s, HD);
  // ski goggles: soft frame, amber wrap lens, strap over the beanie
  {
    const arc = (r, y, a, n=14) => { const pts = []; for(let i=0;i<=n;i++){ const t = (-a + 2*a*i/n)*D; pts.push(V(0.008 + r*Math.cos(t), y, r*0.87*Math.sin(t))); } return pts; };
    add(tube(arc(0.106, 0.108, 62), 0.0085, 24, 6), blk, 0, 0, 0, HD); add(tube(arc(0.107, 0.058, 58), 0.0075, 24, 6), blk, 0, 0, 0, HD);
    const lens = new THREE.CylinderGeometry(0.112, 0.112, 0.05, 20, 1, true, Math.PI/2 - 58*D, 116*D).scale(1, 1, 0.87);
    add(lens, M(0xc8701c, {roughness:0.12, metalness:0.2, side:THREE.DoubleSide, flatShading:false}), 0.008, 0.083, 0, HD);
    for(const s of [-1,1]){ A(rbox(0.022, 0.056, 0.012, 0.004), blk, 0.062, 0.083, 0.083*s, HD); }
    for(const s of [-1,1]) strapPath(HD, [V(0.062, 0.086, 0.088*s), V(0.0, 0.094, 0.098*s), V(-0.06, 0.098, 0.083*s), V(-0.10, 0.10, 0.045*s), V(-0.115, 0.10, 0.0)], 0.026, 0.006, team, V(0, 0.095, 0));
  }
  // ---------- knitted wool beanie with a turned-up cuff ----------
  const hc = V(0.004, 0.098, 0), ha = 0.112, hb = 0.120, hcz = 0.094;
  const thMax = ph => 1.47 - 0.21*Math.cos(ph);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const woolM = wool.clone(); woolM.side = THREE.DoubleSide; woolM.userData = wool.userData;
  add(shell(1, 0), woolM, hc.x, hc.y, hc.z, HD);
  const ring = (dth, k, r, mat) => { const pts = []; for(let j=0;j<40;j++){ const ph = j/40*Math.PI*2; pts.push(hpt(ph, thMax(ph) - dth, k)); } return add(tube(pts, r, 60, 6, true), mat, 0, 0, 0, HD); };
  ring(0.02, 1.02, 0.009, woolD); ring(0.13, 1.03, 0.0095, wool); ring(0.24, 1.03, 0.0095, team); ring(0.34, 1.025, 0.008, woolD);
  for(let k=0;k<8;k++){ const pts = []; for(let i=0;i<=7;i++) pts.push(hpt(k*Math.PI/4, 0.05 + i/7*0.88, 1.004)); add(tube(pts, 0.0035, 14, 4), woolD, 0, 0, 0, HD); }
  add(ell(0.018, 0.012, 0.018, 10, 8), woolD, hc.x, hc.y + hb + 0.002, hc.z, HD);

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
    onLimb(A(rbox(0.024, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 18, -0.235, 0.074);
    onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), uni, 0, 0, 0, TH), s, 18, -0.155, 0.084);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.165, 0.093); b.rotation.z = Math.PI/2; }
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, -10, -0.235, 0.082);
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, 46, -0.235, 0.082);
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // white gaiter over the boot top, with side zip and hook strap; knee reinforcement patch
    A(ell(0.022, 0.068, 0.046, 14, 10), whtD, 0.046, -0.028, 0, SH);
    A(lathe([[0.0004,-0.375],[0.060,-0.372],[0.063,-0.33],[0.062,-0.26],[0.064,-0.20],[0.061,-0.185],[0.0004,-0.184]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH);
    for(const y of [-0.20, -0.355]) A(new THREE.CylinderGeometry(0.0655, 0.0655, 0.014, 18).scale(1.12, 1, 1), whtD, 0, y, 0, SH);
    onLimb(A(rbox(0.006, 0.15, 0.012, 0.002), od, 0, 0, 0, SH), s, 0, -0.28, 0.064);
    onLimb(A(rbox(0.008, 0.018, 0.02, 0.002), blk, 0, 0, 0, SH), s, 0, -0.20, 0.067);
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
  // HK416 (on the 'rifle' joint, hung from the chest). Bore axis x, wrapped with white tape.
  // =====================================================================
  const R = J.rifle;
  A(rbox(0.19, 0.034, 0.024, 0.004), gun, 0.095, 0.005, 0, R); A(rbox(0.165, 0.045, 0.023, 0.004), gun, 0.085, -0.034, 0, R);
  A(rbox(0.07, 0.03, 0.027, 0.004), gun, 0.13, -0.062, 0, R);
  extrude([[0.1,-0.07],[0.162,-0.07],[0.168,-0.12],[0.182,-0.17],[0.198,-0.215],[0.138,-0.23],[0.126,-0.18],[0.112,-0.125]], 0.024, gunD, 0, R, 0.004);
  A(rbox(0.068, 0.012, 0.03, 0.004), blk, 0.169, -0.226, 0, R).rotation.z = -0.24;
  for(const k of [0, 1]) A(rbox(0.05, 0.02, 0.0265, 0.001), wht, 0.14 + k*0.014, -0.13 - k*0.045, 0, R).rotation.z = -0.25;
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.16],[-0.006,-0.16],[0.004,-0.12],[0.012,-0.08]], 0.03, blk, 0, R, 0.005);
  A(rbox(0.062, 0.006, 0.012, 0.002), gun, 0.084, -0.084, 0, R); A(rbox(0.006, 0.03, 0.01, 0.002), gun, 0.113, -0.07, 0, R);
  A(rbox(0.004, 0.022, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  add(C(0.006, 0.004, 10), gunD, 0.035, -0.025, 0.013, R).rotation.x = Math.PI/2; A(rbox(0.014, 0.004, 0.003, 0.001), gunD, 0.04, -0.023, 0.0155, R);
  for(const x of [0.02, 0.165]) add(C(0.003, 0.026, 6), metal, x, -0.025, 0, R).rotation.x = Math.PI/2;
  A(rbox(0.06, 0.018, 0.002, 0.0008), gunD, 0.11, 0.006, 0.0125, R); A(rbox(0.014, 0.012, 0.008, 0.002), gun, 0.062, 0.014, 0.015, R);
  add(C(0.006, 0.02, 8), gun, 0.045, 0.012, 0.016, R).rotation.z = Math.PI/2; A(rbox(0.024, 0.008, 0.048, 0.002), gunD, 0.004, 0.02, 0, R);
  A(rbox(0.48, 0.008, 0.021, 0.002), gun, 0.24, 0.028, 0, R);
  for(let i=0;i<20;i++) A(rbox(0.008, 0.004, 0.022, 0.001), gunD, 0.012 + i*0.0242, 0.033, 0, R);
  // collapsed stock
  add(C(0.0155, 0.12, 12), gun, -0.055, -0.004, 0, R).rotation.z = Math.PI/2; add(C(0.019, 0.012, 12), gunD, -0.004, -0.004, 0, R).rotation.z = Math.PI/2;
  extrude([[-0.04,0.012],[-0.16,0.018],[-0.176,0.012],[-0.176,-0.105],[-0.156,-0.11],[-0.1,-0.058],[-0.045,-0.034]], 0.04, blk, 0, R, 0.006);
  A(rbox(0.012, 0.126, 0.044, 0.005), rub, -0.181, -0.046, 0, R); A(rbox(0.045, 0.034, 0.043, 0.003), wht, -0.125, -0.004, 0, R);
  // free-float quad-rail handguard with tape, folded vertical grip, light
  A(rbox(0.27, 0.05, 0.044, 0.006), gun, 0.325, -0.002, 0, R);
  for(const z of [-0.024, 0.024]) for(let i=0;i<8;i++) A(rbox(0.012, 0.02, 0.004, 0.001), gunD, 0.215 + i*0.031, -0.002, z, R);
  for(const x of [0.245, 0.36, 0.43]) A(rbox(0.026, 0.0545, 0.051, 0.004), wht, x, -0.002, 0, R);
  A(rbox(0.09, 0.02, 0.026, 0.005), blk, 0.30, -0.034, 0, R);
  add(C(0.011, 0.085, 12), blk, 0.415, -0.002, 0.036, R).rotation.z = Math.PI/2; add(C(0.0145, 0.02, 12), blk, 0.463, -0.002, 0.036, R).rotation.z = Math.PI/2; add(C(0.012, 0.002, 12), glassM, 0.474, -0.002, 0.036, R).rotation.z = Math.PI/2;
  // barrel, gas block/front sight, birdcage
  add(C(0.0088, 0.15, 10), gun, 0.53, 0, 0, R).rotation.z = Math.PI/2; A(rbox(0.026, 0.04, 0.02, 0.003), gunD, 0.48, 0.012, 0, R);
  add(C(0.0115, 0.045, 10), gunD, 0.615, 0, 0, R).rotation.z = Math.PI/2; add(C(0.0125, 0.008, 10), gun, 0.592, 0, 0, R).rotation.z = Math.PI/2;
  add(C(0.0125, 0.03, 10), wht, 0.555, 0, 0, R).rotation.z = Math.PI/2;
  // red-dot sight and flip-up sights
  A(rbox(0.055, 0.014, 0.028, 0.003), gunD, 0.12, 0.04, 0, R); A(rbox(0.04, 0.016, 0.016, 0.003), gun, 0.12, 0.052, 0, R);
  add(C(0.021, 0.075, 16), gun, 0.12, 0.076, 0, R).rotation.z = Math.PI/2;
  for(const x of [0.085, 0.155]) add(C(0.0235, 0.014, 16), gunD, x, 0.076, 0, R).rotation.z = Math.PI/2;
  for(const x of [0.0775, 0.1625]) add(C(0.0185, 0.002, 14), glassM, x, 0.076, 0, R).rotation.z = Math.PI/2;
  add(C(0.009, 0.012, 10), gunD, 0.12, 0.076, 0.025, R).rotation.x = Math.PI/2;
  A(rbox(0.024, 0.01, 0.018, 0.003), gunD, 0.012, 0.037, 0, R); A(rbox(0.024, 0.026, 0.014, 0.003), gunD, 0.445, 0.044, 0, R);
  // sling loops
  for(const x of [-0.13, 0.22]) A(new THREE.TorusGeometry(0.011, 0.003, 6, 10), metal, x, x < 0 ? 0.022 : 0.03, -0.02, R);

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
  // SLING, RUCKSACK, SKIS and POLES (after BULK, so they keep their real sizes)
  // =====================================================================
  const K0 = v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y));
  {
    // single loop round the neck and under the left arm, both ends on the rifle
    const back = CH.worldToLocal(R.localToWorld(V(-0.13, 0.022, -0.012))), front = CH.worldToLocal(R.localToWorld(V(0.22, 0.03, -0.012)));
    const sc = V(0, 0.12, 0), S2 = (y, z, out, dir) => { const v = K0(SF(y, z/(chestK[1]*shoulderK(y)), 0, dir)); v.x += out*dir; return v; };
    strapPath(CH, [back, S2(0.215, 0.085, 0.03, 1), V(0.055, 0.302, 0.082), V(-0.03, 0.318, 0.07), V(-0.13, 0.30, 0.02)], 0.028, 0.005, od, sc);
    strapPath(CH, [front, V(0.165, -0.015, -0.172), V(0.07, 0.005, -0.232), V(-0.04, 0.03, -0.238), V(-0.13, 0.05, -0.175), V(-0.19, 0.07, -0.10)], 0.028, 0.005, od, sc);
  }
  {
    // rucksack: white cover, lid, side pockets, roll mat, folding shovel, coiled rope
    const G = new THREE.Group(); CH.add(G); G.position.set(-0.142, -0.02, 0);
    A(rbox(0.19, 0.44, 0.31, 0.035), uni, -0.10, 0.0, 0, G);
    A(rbox(0.215, 0.085, 0.325, 0.03), uni, -0.10, 0.235, 0, G); A(rbox(0.218, 0.012, 0.328, 0.004), whtD, -0.10, 0.195, 0, G);
    for(const s of [-1,1]){
      A(rbox(0.13, 0.22, 0.06, 0.02), uni, -0.10, -0.08, 0.172*s, G); A(rbox(0.134, 0.04, 0.066, 0.01), whtD, -0.10, 0.035, 0.173*s, G);
      A(rbox(0.012, 0.36, 0.022, 0.003), od, -0.199, 0.03, 0.085*s, G); A(rbox(0.012, 0.03, 0.03, 0.003), blk, -0.205, 0.09, 0.085*s, G);
      A(rbox(0.20, 0.010, 0.022, 0.003), od, -0.10, 0.281, 0.085*s, G);
      // shoulder straps
      const g0 = v => v.sub(G.position), S2 = (y, z, out, dir) => { const v = K0(SF(y, z/(chestK[1]*shoulderK(y)), 0, dir)); v.x += out*dir; return v; };
      const p = [V(-0.15, 0.20, 0.13*s), S2(0.24, 0.15*s, 0.014, -1), V(-0.03, 0.283, 0.15*s), V(0.03, 0.281, 0.152*s), S2(0.235, 0.155*s, 0.016, 1), S2(0.18, 0.16*s, 0.012, 1), S2(0.115, 0.168*s, 0.012, 1)].map(g0);
      strapPath(G, p, 0.05, 0.013, whtD, V(0.142, 0.14, 0.15*s));
      strapPath(G, [S2(0.115, 0.168*s, 0.014, 1), V(0.10, 0.055, 0.215*s), V(0.0, 0.0, 0.243*s), V(-0.09, -0.05, 0.21*s), V(-0.16, -0.09, 0.14*s)].map(g0), 0.022, 0.006, od, V(0.142, 0.0, 0));
      const bk = A(rbox(0.012, 0.03, 0.034, 0.003), blk, 0, 0, 0, G); bk.position.copy(g0(S2(0.12, 0.168*s, 0.02, 1))); bk.rotation.y = -0.5*s;
    }
    add(C(0.058, 0.44, 16), paint(0x5d6a4c, sm()), -0.115, -0.268, 0, G).rotation.x = Math.PI/2;                     // roll mat
    for(const s of [-1,1]){ add(C(0.040, 0.004, 14), coyD, -0.115, -0.268, 0.221*s, G).rotation.x = Math.PI/2; add(C(0.061, 0.02, 16), blk, -0.115, -0.268, 0.12*s, G).rotation.x = Math.PI/2; }
    A(rbox(0.018, 0.17, 0.12, 0.006), metal, -0.206, -0.07, 0, G); A(rbox(0.02, 0.05, 0.13, 0.005), od, -0.208, -0.05, 0, G);      // shovel blade + strap
    add(C(0.013, 0.24, 10), od, -0.206, 0.12, 0, G); add(C(0.012, 0.09, 10), blk, -0.206, 0.242, 0, G).rotation.x = Math.PI/2;
    for(let i=0;i<3;i++) add(new THREE.TorusGeometry(0.066, 0.008, 6, 20).scale(1.3, 0.75, 1).rotateX(Math.PI/2), M(i === 1 ? 0xb8562a : 0xc4662f, sm()), -0.125, 0.284 + i*0.013, 0, G);   // rope coil
    A(rbox(0.06, 0.05, 0.03, 0.004), od, -0.125, 0.297, 0.052, G);
  }
  // skis hang on the toe joints (free heel): toe joint is 0.027 above the sole, sole is SKI above the snow
  for(const p of ['l_', 'r_']){
    const s = p === 'r_' ? 1 : -1, G = new THREE.Group(); J[p+'toes'].add(G); G.position.set(0, -0.0265 - SKI, 0); root.updateMatrixWorld(true);
    const n = 26, x0 = -0.92, x1 = 1.02, top = [], half = [];
    for(let i=0;i<=n;i++){ const x = x0 + (x1-x0)*i/n, t = Math.max(0, (x-0.74)/(x1-0.74)), b = Math.max(0, (-0.84-x)/0.08);
      top.push([x, 0.115*t*t + 0.012*b]); half.push(0.036*(t > 0.55 ? Math.sqrt(Math.max(0.02, 1-Math.pow((t-0.55)/0.45, 2))) : 1) * (1 - 0.35*b) + 0.004*Math.max(0, x)*(t > 0.55 ? 0 : 1)); }
    const mk = (y0, y1, k, c0, c1, mat) => { const pos = [], idx = []; let m = 0;
      for(let i=c0;i<=c1;i++){ const [x, y] = top[i], h = half[i]*k; pos.push(x,y+y1,h, x,y+y1,-h, x,y+y0,-h, x,y+y0,h); m++; }
      const q = (a,b,c,d) => idx.push(a,b,c, a,c,d);
      for(let i=0;i<m-1;i++){ const a = i*4, b = a+4; q(a, b, b+1, a+1); q(a+1, b+1, b+2, a+2); q(a+2, b+2, b+3, a+3); q(a+3, b+3, b, a); }
      q(0,1,2,3); const e = (m-1)*4; q(e+3,e+2,e+1,e);
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed();
      g.computeVertexNormals(); cuv(g); return add(g, mat, 0, 0, 0, G); };
    mk(0.0, 0.006, 1.03, 0, n, M(0x3a3f42, sm())); mk(0.005, 0.020, 1, 0, n, wht);
    mk(0.019, 0.0215, 0.55, 14, 21, team); mk(0.019, 0.0215, 0.55, 1, 5, team);
    mk(0.019, 0.0212, 0.25, 6, 9, whtD);
    // binding: riser plate, toe bail, side cheeks, heel plate, cable to the heel
    A(rbox(0.13, 0.016, 0.078, 0.004), blk, 0.045, 0.027, 0, G); A(rbox(0.07, 0.016, 0.07, 0.004), blk, -0.20, 0.027, 0, G);
    for(const z of [-1,1]) A(rbox(0.075, 0.034, 0.008, 0.003), metal, 0.055, 0.046, 0.062*z, G);
    for(const z of [-1,1]) A(rbox(0.05, 0.007, 0.03, 0.002), metal, 0.055, 0.031, 0.05*z, G);
    add(tube([V(0.05, 0.05, -0.064), V(0.06, 0.088, -0.045), V(0.062, 0.094, 0), V(0.06, 0.088, 0.045), V(0.05, 0.05, 0.064)], 0.0055, 20, 6), blk, 0, 0, 0, G);
    A(rbox(0.05, 0.012, 0.03, 0.003), metal, 0.128, 0.029, 0, G);
    const heel = z => { const w = J[p+'foot'].localToWorld(V(-0.066, -0.058, z)); return G.worldToLocal(w); };
    for(const z of [-1,1]) rod(G, V(0.03, 0.046, 0.062*z), heel(0.045*z), 0.0032, metal, 6);
    rod(G, heel(-0.045), heel(0.045), 0.0045, metal, 6);
  }
  // poles: cork-dark grip, wrist strap, white shaft with team bands, basket and steel tip
  for(const p of ['l_', 'r_']){
    const P = J[p+'pole'], s = p === 'r_' ? 1 : -1;
    add(lathe([[0.0004,-0.07],[0.013,-0.068],[0.0155,-0.055],[0.0145,0.0],[0.0155,0.045],[0.021,0.062],[0.019,0.078],[0.0004,0.084]], 14), blk, 0, 0, 0, P);
    add(cyl(0.0085, 0.007, POLE-0.10, 10), wht, 0, -(POLE-0.10)/2 - 0.05, 0, P);
    for(const y of [-0.20, -0.62]) add(C(0.0098, 0.07, 10), team, 0, y, 0, P);
    add(C(0.0098, 0.02, 10), blk, 0, -0.42, 0, P);
    add(cyl(0.007, 0.0016, 0.055, 8), metal, 0, -POLE+0.0275, 0, P);
    const bk = new THREE.Group(); P.add(bk); bk.position.set(0, -POLE+0.085, 0);
    add(new THREE.TorusGeometry(0.052, 0.005, 6, 20).rotateX(Math.PI/2), blk, 0, 0, 0, bk); add(C(0.012, 0.024, 10), blk, 0, 0.002, 0, bk);
    for(let i=0;i<3;i++) A(rbox(0.104, 0.005, 0.008, 0.002), blk, 0, 0, 0, bk).rotation.y = i*Math.PI/3;
    add(tube([V(0.0, 0.066, 0.012*s), V(-0.02, 0.045, 0.046*s), V(-0.045, -0.02, 0.05*s), V(-0.03, -0.055, 0.03*s), V(-0.008, -0.045, 0.012*s)], 0.0035, 18, 5), od, 0, 0, 0, P);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
