// Saudi national guardsman: sentry at the high port with a G36-type rifle. Red-and-white checked headscarf
// held by a black double cord, sand uniform, webbing belt with braces and pouches, bare hands.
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
const HGX = 0.37, SAG = 0.0;                                 // left hand on the handguard (bore x), sling slack
const GRIPW = {x:0.285, y:1.13, z:0.075};                    // rifle origin in the world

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
  // body attitude: upright sentry, feet apart, head turned a little to his left
  J.hips.rotation.set(0, 0, 0);
  J.spine.rotation.set(0, 0, 1*D);
  J.chest.rotation.set(0, 0, 1*D);
  J.neck.rotation.set(0, 6*D, -1*D);
  J.head.rotation.set(0, 10*D, -1*D);
  J.l_clavicle.rotation.set(0, -8*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.0, 0.095, -0.185), V(1, 0, -0.25), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.01, 0.095, 0.185), V(1, 0, 0.25), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 16*D, 0)); setWQ(J.r_foot, qEuler(0, -16*D, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[8, 6], middle:[76, 88], ring:[80, 88], pinky:[84, 86]} : {index:[38, 52], middle:[42, 56], ring:[44, 56], pinky:[46, 54]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 40)*D, 0, (s > 0 ? 34 : 28)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 34 : 16)*D, 0, 0);
  }
  // hand frame on a bar: X = bar direction (thumb side), Y = towards the wrist, both in rifle coordinates
  function handOnBar(gc, X, Y, off){
    X = X.clone().normalize(); Y = Y.clone().sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    const m = new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  function holdRifle(RW, RHinR, LHinR, poleR, poleL){
    const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
    RW.clone().multiply(RHinR).decompose(rp, rq, sc);
    ik2(J.r_upperarm, J.r_forearm, rp, poleR, LUA, LFA, 1);
    setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
    const rifle = joint('rifle', 'r_hand', 0, 0, 0);
    new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
    root.updateMatrixWorld(true);
    rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
    ik2(J.l_upperarm, J.l_forearm, rp, poleL, LUA, LFA, 1);
    setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  }
  // rifle diagonal in front of the chest, muzzle up past his left shoulder, right side facing forward
  const f = V(0.06, 0.72, -0.69).normalize(), u = V(0.42, 0.62, 0.66); u.sub(f.clone().multiplyScalar(u.dot(f))).normalize();
  const RW = new THREE.Matrix4().makeBasis(f, u, new THREE.Vector3().crossVectors(f, u));
  RW.setPosition(GRIPW.x, GRIPW.y, GRIPW.z);
  const b = -28*D;
  holdRifle(RW, handOnBar(V(0.028, -0.108, 0), V(0.25, 0.97, 0), V(-Math.cos(b)*0.97, Math.cos(b)*0.25, Math.sin(b)), V(-0.004, -0.072, -0.031)),
                handOnBar(V(HGX, -0.008, 0), V(1, 0, 0), V(0, -0.55, -0.83), V(0.006, -0.068, 0.046)),
                V(-0.35, -0.7, 1.0), V(-0.25, -0.75, -1.0));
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
  id:'sa-guard', nation:'Saudi Arabia', name:'Saudi National Guardsman',
  role:'National Guard rifleman with a G36-type rifle',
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
  const uni = marpat(31, '#c4ab7c', [['#b39868', 26, 9], ['#d0ba90', 22, 8], ['#a08556', 9, 4]], '#bda475');
  const cover = uni;
  // red-and-white checked cloth: small woven checks with a heavier line grid
  const shem = (() => { const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    g.fillStyle = '#f0e8e0'; g.fillRect(0, 0, n, n); g.fillStyle = '#b3202a';
    for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const x = i*16, y = j*16; if((i+j)%2 === 0) g.fillRect(x+1, y+1, 14, 14); else { g.fillRect(x+6, y, 4, 16); g.fillRect(x, y+6, 16, 4); } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false, side:THREE.DoubleSide}); m.userData.ao = true; m.userData.preview = ['#cc6a68']; return m; })();
  const shemHem = paint(0xe9e0d6, sm()), agal = M(0x1b1a1c, sm({roughness:0.8}));
  const coy = paint(0x927648, sm()), coyD = paint(0x755d38, sm()), web = paint(0x846a42, sm()), od = paint(0x6d5b3c, sm());
  const skin = paint(0xa87350, sm({roughness:0.78})), skinD = paint(0x845639, sm()), lip = paint(0x85503f, sm());
  const hair = M(0x17130f, sm()), eyeW = M(0xe6e0d4, sm({roughness:0.4})), eyeD = M(0x24160d, sm({roughness:0.3}));
  const nail = paint(0xc39278, sm());
  const glove = skin, gloveD = skinD;
  const bootM = paint(0xa5865a, sm()), bootD = paint(0x86693f, sm()), sole = M(0x3a3028, sm()), lace = M(0x6f5a3a, sm());
  const blk = M(0x2a2b2c, sm({roughness:0.6})), gun = M(0x35383a, sm({roughness:0.55})), gunD = M(0x202223, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x5e6163, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const smoke = M(0x5b5443, sm({roughness:0.35})), brass = M(0xb8944a, sm({roughness:0.4})), copper = M(0x9a7a44, sm());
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

  // ---------- shirt: placket, buttons, pockets, shoulder straps ----------
  onEll(A(rbox(0.008, 0.30, 0.034, 0.003), uni, 0, 0, 0, CH), 0.112, 0.17, 0, 0.07, 0.001);
  for(const y of [-0.04, 0.03, 0.1, 0.17]) onEll(add(C(0.0055, 0.004, 10), brass, 0, 0, 0, CH), 0.112, 0.17, 0, y, 0.006).rotation.z = Math.PI/2;
  for(const s of [-1,1]){
    onEll(A(rbox(0.012, 0.09, 0.08, 0.004), uni, 0, 0, 0, CH), 0.112, 0.172, 34*s, 0.085, 0.003);
    onEll(A(rbox(0.012, 0.03, 0.086, 0.004), uni, 0, 0, 0, CH), 0.112, 0.172, 34*s, 0.13, 0.006);
    onEll(add(C(0.0055, 0.004, 10), brass, 0, 0, 0, CH), 0.112, 0.172, 34*s, 0.122, 0.014).rotation.z = Math.PI/2;
    onEll(A(rbox(0.004, 0.075, 0.018, 0.0015), uni, 0, 0, 0, CH), 0.112, 0.172, 34*s, 0.078, 0.01);
    // braces: over the shoulder, down to the belt front and back, with adjusters
    const st = A(new THREE.TorusGeometry(0.121, 0.005, 8, 22, Math.PI), web, 0.0, 0.15, 0.092*s, CH); st.scale.set(1.0, 1.06, 3.2);
    strap(CH, V(0.1205, 0.155, 0.092*s), V(0.118, 0.03, 0.088*s), 0.034, 0.006, web, V(1, 0, 0), 0.01);
    strap(CH, V(0.118, 0.035, 0.088*s), V(0.114, -0.12, 0.08*s), 0.034, 0.006, web, V(1, 0, 0), 0.01);
    A(rbox(0.01, 0.024, 0.044, 0.003), blk, 0.121, 0.03, 0.088*s, CH);
    strap(CH, V(-0.1205, 0.155, 0.092*s), V(-0.121, 0.04, 0.0), 0.034, 0.006, web, V(-1, 0, 0), 0.012);
  }
  strap(CH, V(-0.121, 0.045, 0), V(-0.114, -0.13, 0), 0.036, 0.006, web, V(-1, 0, 0), 0.01);
  A(rbox(0.01, 0.045, 0.05, 0.004), coyD, -0.123, 0.04, 0, CH);
  // small radio on the left brace
  A(rbox(0.032, 0.085, 0.045, 0.006), blk, 0.138, 0.07, -0.1, CH); add(C(0.006, 0.014, 8), gunD, 0.138, 0.118, -0.108, CH);
  A(rbox(0.004, 0.03, 0.03, 0.001), gunD, 0.155, 0.055, -0.1, CH); A(rbox(0.036, 0.016, 0.05, 0.003), web, 0.138, 0.045, -0.1, CH);
  rod(CH, V(0.138, 0.11, -0.088), V(0.134, 0.17, -0.09), 0.0035, blk, 6);
  strap(SP, V(0.112, -0.10, 0.076), V(0.112, 0.07, 0.08), 0.034, 0.006, web, V(1, 0, 0)); strap(SP, V(0.112, -0.10, -0.076), V(0.112, 0.07, -0.08), 0.034, 0.006, web, V(1, 0, 0));
  strap(SP, V(-0.112, -0.10, 0), V(-0.112, 0.07, 0), 0.036, 0.006, web, V(-1, 0, 0));
  // ---------- webbing belt: brass buckle, magazine pouches, canteen, first-aid and utility pouches ----------
  const BY = 0.022, BE = [0.128, 0.184];
  A(lathe([[0.166,BY-0.03],[0.181,BY-0.028],[0.181,BY+0.026],[0.166,BY+0.028]], 28).scale(0.72, 1, 1), web, -0.002, 0, 0, H);
  A(rbox(0.012, 0.052, 0.06, 0.005), brass, 0.13, BY, 0, H); A(rbox(0.006, 0.032, 0.036, 0.003), coyD, 0.136, BY, 0, H);
  for(const s of [-1,1]){
    for(const th of [30, 52]){
      onEll(A(rbox(0.05, 0.135, 0.062, 0.009), coy, 0, 0, 0, H), BE[0], BE[1], th*s, BY-0.045, 0.022);
      onEll(A(rbox(0.055, 0.045, 0.066, 0.007), coyD, 0, 0, 0, H), BE[0], BE[1], th*s, BY+0.012, 0.024);
      onEll(A(rbox(0.006, 0.05, 0.016, 0.002), web, 0, 0, 0, H), BE[0], BE[1], th*s, BY-0.015, 0.052);
      onEll(add(C(0.005, 0.004, 8), brass, 0, 0, 0, H), BE[0], BE[1], th*s, BY-0.028, 0.056).rotation.z = Math.PI/2; }
    onEll(A(rbox(0.012, 0.044, 0.05, 0.004), team, 0, 0, 0, H), BE[0], BE[1], 76*s, BY, 0.004);
    onEll(A(rbox(0.006, 0.05, 0.018, 0.002), brass, 0, 0, 0, H), BE[0], BE[1], 90*s, BY, 0.002);
  }
  for(const th of [-12, 12, 100, 112, 148, 160, -100, -112, -152, -164]) for(const dy of [-0.014, 0.014]) onEll(add(C(0.004, 0.004, 8), brass, 0, 0, 0, H), BE[0], BE[1], th, BY+dy, 0.001).rotation.z = Math.PI/2; // eyelets
  { const g = new THREE.Group(); H.add(g); onEll(g, BE[0], BE[1], 128, BY-0.05, 0.03);         // canteen in its cover
    A(ell(0.036, 0.08, 0.055, 16, 12), coy, 0, -0.005, 0, g); A(rbox(0.074, 0.05, 0.1, 0.012), coyD, 0, -0.045, 0, g); add(C(0.015, 0.024, 12), blk, 0, 0.082, 0, g);
    for(const z of [-0.026, 0.026]) A(rbox(0.076, 0.075, 0.014, 0.004), web, 0, 0.012, z, g); }
  { const g = new THREE.Group(); H.add(g); onEll(g, BE[0], BE[1], -130, BY-0.03, 0.024);        // utility pouch
    A(rbox(0.055, 0.11, 0.12, 0.01), coy, 0, 0, 0, g); A(rbox(0.06, 0.045, 0.125, 0.008), coyD, 0, 0.04, 0, g);
    for(const z of [-0.035, 0.035]) A(rbox(0.006, 0.05, 0.016, 0.002), web, 0.031, 0.01, z, g); }
  onEll(A(rbox(0.045, 0.08, 0.075, 0.01), coy, 0, 0, 0, H), BE[0], BE[1], 180, BY-0.02, 0.018);
  onEll(A(rbox(0.05, 0.03, 0.079, 0.006), coyD, 0, 0, 0, H), BE[0], BE[1], 180, BY+0.014, 0.02);

  // =====================================================================
  // NECK, HEAD (the headscarf is laid over the shoulders after BULK, below)
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.058,0.02],[0.054,0.07],[0.054,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  // bare face: skull, jaw, ears, nose, simple eyes
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.074, 0.076, 0.064, 20, 14), skin, 0.024, 0.036, 0, HD);
  A(ell(0.024, 0.02, 0.028, 12, 8), skin, 0.08, -0.008, 0, HD);
  A(ell(0.022, 0.012, 0.058, 14, 8), skin, 0.086, 0.104, 0, HD);                   // brow ridge
  A(ell(0.016, 0.028, 0.0105, 10, 8), skin, 0.103, 0.064, 0, HD).rotation.z = 0.28; // nose
  A(ell(0.014, 0.011, 0.014, 10, 8), skin, 0.113, 0.046, 0, HD);
  A(rbox(0.008, 0.008, 0.034, 0.003), lip, 0.097, 0.012, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.007, 0.0065, 0.0125, 12, 8), eyeW, 0.0965, 0.082, 0.031*s, HD);
    A(ell(0.0035, 0.0055, 0.0055, 10, 8), eyeD, 0.1025, 0.082, 0.030*s, HD);
    const lid = A(rbox(0.008, 0.0045, 0.029, 0.002), skinD, 0.1, 0.0895, 0.032*s, HD); lid.rotation.y = -0.3*s;
    const eb = A(rbox(0.009, 0.007, 0.034, 0.003), hair, 0.103, 0.1055, 0.033*s, HD); eb.rotation.set(0.12*s, -0.3*s, 0);
  }
  // thick moustache and a short chin beard
  for(const s of [-1,1]){ const m = A(ell(0.01, 0.0075, 0.021, 10, 8), hair, 0.0995, 0.0265, 0.015*s, HD); m.rotation.set(0.3*s, -0.3*s, 0);
    A(rbox(0.012, 0.034, 0.009, 0.003), hair, 0.0915, 0.008, 0.032*s, HD).rotation.y = -0.4*s; }
  A(ell(0.03, 0.021, 0.033, 14, 10), hair, 0.0795, -0.0155, 0, HD);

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
    A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
    }
    A(new THREE.CylinderGeometry(0.029, 0.031, 0.05, 14).scale(1, 1, 0.85), skin, 0, 0.004, 0, HA);   // wrist
    for(const f of ['index','middle','ring','pinky']){ const [, , , l2, r] = FING[f]; A(rbox(r*1.1, 0.01, 0.003, 0.001), nail, 0, -l2*0.92, r*0.86*s, J[p+f+'2']); }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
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
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    A(rbox(0.012, 0.13, 0.085, 0.005), uni, 0.053, -0.045, 0, SH);                    // sewn knee patch
    for(const y of [-0.1, 0.012]) A(rbox(0.004, 0.004, 0.078, 0.0015), coyD, 0.0595, y, 0, SH);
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
  // G36-type rifle, 1.0 m, stock unfolded (parented to the right hand through the 'rifle' joint)
  // =====================================================================
  const R = J.rifle;
  const alongX = (r, x0, x1, y, m, n=14, r2, z=0) => { const o = add(cyl(r2 === undefined ? r : r2, r, x1-x0, n), m, (x0+x1)/2, y, z, R); o.rotation.z = -Math.PI/2; return o; };
  extrude([[-0.03,-0.03],[0.0,-0.052],[0.24,-0.052],[0.25,-0.03],[0.25,0.026],[0.235,0.034],[-0.02,0.034],[-0.03,0.024]], 0.044, gun, 0, R, 0.006);   // receiver
  A(rbox(0.23, 0.007, 0.047, 0.002), gunD, 0.11, -0.014, 0, R);                     // moulded rib
  A(rbox(0.07, 0.022, 0.004, 0.0015), gunD, 0.155, 0.008, 0.0225, R);               // ejection port
  A(rbox(0.018, 0.02, 0.012, 0.003), gun, 0.108, 0.008, 0.026, R);                  // brass deflector
  extrude([[0.118,-0.045],[0.21,-0.045],[0.206,-0.08],[0.124,-0.08]], 0.036, gun, 0, R, 0.005); // magazine well
  // curved smoky magazine with visible rounds, ribs and coupling studs
  extrude([[0.13,-0.07],[0.197,-0.07],[0.2,-0.12],[0.21,-0.17],[0.23,-0.222],[0.168,-0.243],[0.147,-0.19],[0.135,-0.13]], 0.025, smoke, 0, R, 0.004);
  A(rbox(0.07, 0.013, 0.031, 0.004), blk, 0.2, -0.235, 0, R).rotation.z = 0.33;
  for(let i=0;i<7;i++){ const t = i/6, x = 0.166 + 0.026*t*t, y = -0.092 - 0.118*t; for(const s of [-1,1]) A(rbox(0.044, 0.0065, 0.003, 0.001), copper, x, y, 0.0122*s, R).rotation.z = 0.05 + 0.27*t; }
  for(const s of [-1,1]) for(const [x,y] of [[0.166,-0.115],[0.183,-0.19]]) add(C(0.005, 0.006, 8), blk, x, y, 0.0145*s, R).rotation.x = Math.PI/2;
  // pistol grip, guard, trigger, selector, pins
  extrude([[0.012,-0.048],[0.066,-0.048],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.002,-0.12],[0.01,-0.08]], 0.03, blk, 0, R, 0.005);
  A(rbox(0.066, 0.007, 0.014, 0.002), gun, 0.088, -0.092, 0, R); A(rbox(0.007, 0.044, 0.014, 0.002), gun, 0.119, -0.072, 0, R);
  A(rbox(0.005, 0.028, 0.007, 0.0015), metal, 0.082, -0.066, 0, R).rotation.z = 0.2;
  for(const s of [-1,1]){ add(C(0.008, 0.005, 12), gunD, 0.04, -0.034, 0.0235*s, R).rotation.x = Math.PI/2; A(rbox(0.024, 0.006, 0.004, 0.0015), metal, 0.05, -0.031, 0.0255*s, R);
    for(const x of [0.0, 0.1, 0.225]) add(C(0.0045, 0.004, 8), metal, x, -0.036, 0.0232*s, R).rotation.x = Math.PI/2; }
  // folding skeleton stock with hinge and butt pad
  A(rbox(0.03, 0.062, 0.042, 0.006), gunD, -0.04, -0.002, 0, R); add(C(0.007, 0.07, 10), metal, -0.045, -0.002, -0.021, R);
  extrude([[-0.05,0.026],[-0.285,0.022],[-0.285,-0.004],[-0.05,-0.002]], 0.034, blk, 0, R, 0.005);
  extrude([[-0.05,-0.026],[-0.09,-0.028],[-0.285,-0.098],[-0.285,-0.12],[-0.23,-0.105],[-0.05,-0.042]], 0.026, blk, 0, R, 0.004);
  A(rbox(0.03, 0.146, 0.036, 0.006), blk, -0.277, -0.049, 0, R); A(rbox(0.016, 0.152, 0.042, 0.006), rub, -0.297, -0.049, 0, R);
  A(rbox(0.09, 0.012, 0.04, 0.004), blk, -0.16, 0.028, 0, R);
  // carry handle with built-in scope and dot sight
  extrude([[-0.012,0.03],[0.022,0.03],[0.03,0.066],[0.262,0.066],[0.282,0.03],[0.306,0.03],[0.292,0.088],[0.0,0.092]], 0.026, gun, 0, R, 0.004);
  extrude([[-0.03,0.062],[0.075,0.062],[0.09,0.09],[0.085,0.118],[-0.026,0.118]], 0.046, gun, 0, R, 0.006);
  for(const y of [0.078, 0.104]){ add(C(0.0125, 0.004, 14), rub, -0.031, y, 0, R).rotation.z = Math.PI/2; add(C(0.0095, 0.002, 12), glassM, -0.0335, y, 0, R).rotation.z = Math.PI/2; }
  add(C(0.012, 0.003, 14), glassM, 0.0885, 0.1, 0, R).rotation.z = Math.PI/2 - 0.1;
  for(const s of [-1,1]) add(C(0.008, 0.006, 10), gunD, 0.03, 0.095, 0.025*s, R).rotation.x = Math.PI/2;
  A(rbox(0.05, 0.008, 0.01, 0.002), gunD, 0.17, 0.056, 0, R); A(rbox(0.012, 0.03, 0.01, 0.002), gunD, 0.19, 0.044, 0, R);   // cocking handle under the bridge
  // handguard with cooling slots
  extrude([[0.245,-0.036],[0.27,-0.042],[0.47,-0.034],[0.482,-0.022],[0.482,0.022],[0.47,0.03],[0.245,0.032]], 0.05, blk, 0, R, 0.008);
  for(const s of [-1,1]) for(let i=0;i<6;i++) A(rbox(0.019, 0.013, 0.003, 0.0012), gunD, 0.285 + i*0.033, 0.012, 0.0252*s, R);
  for(let i=0;i<5;i++) A(rbox(0.018, 0.003, 0.02, 0.001), gunD, 0.32 + i*0.033, 0.0315, 0, R);
  // barrel, gas block, front sight stub, flash hider, bayonet lug
  alongX(0.0095, 0.48, 0.665, 0, gun, 12); alongX(0.0125, 0.478, 0.505, 0, gunD, 12); A(rbox(0.022, 0.03, 0.02, 0.003), gunD, 0.52, 0.008, 0, R);
  alongX(0.0055, 0.478, 0.525, 0.02, metal, 8); alongX(0.012, 0.655, 0.705, 0, gunD, 12);
  for(let i=0;i<4;i++) A(rbox(0.026, 0.003, 0.0255, 0.0008), rub, 0.682, 0, 0, R).rotation.x = i*45*D;
  add(C(0.0065, 0.002, 10), rub, 0.7055, 0, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.018, 0.014, 0.01, 0.002), gunD, 0.6, -0.012, 0, R);
  // sling: from the front swivel to the stock, hanging down in front
  A(new THREE.TorusGeometry(0.01, 0.0028, 6, 10), metal, 0.468, -0.036, 0.0, R); A(new THREE.TorusGeometry(0.01, 0.0028, 6, 10), metal, -0.24, -0.105, 0.0, R);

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
  // HEADSCARF: a dome over the head, then cloth that falls to the shoulders and lies on them. Worked out in
  // chest coordinates against the (bulked) chest and collarbone shapes, then handed to the head joint.
  // =====================================================================
  {
    const toC = CH.matrixWorld.clone().invert().multiply(HD.matrixWorld), toH = toC.clone().invert();
    const cl = [-1,1].map(s => { const c = J[(s>0?'r_':'l_')+'clavicle']; c.updateMatrix(); return [s, c.matrix.clone().invert()]; });
    const ua = ['l_upperarm','r_upperarm'].map(n => CH.matrixWorld.clone().invert().multiply(J[n].matrixWorld).invert());
    const RC = [[-0.10,0.150],[-0.02,0.162],[0.07,0.171],[0.14,0.174],[0.19,0.168],[0.232,0.148],[0.256,0.118],[0.318,0.110]];
    const rAt = y => { for(let i=0;i<RC.length-1;i++) if(y <= RC[i+1][0]) return RC[i][1] + (RC[i+1][1]-RC[i][1])*Math.max(0, (y-RC[i][0])/(RC[i+1][0]-RC[i][0])); return 0; };
    const q = V(0,0,0);
    const inside = (x, y, z) => { const r = rAt(y); if(r > 0){ const a = r*0.66*1.34 + 0.016, b = r*1.24*shoulderK(y) + 0.006; if(x*x/(a*a) + z*z/(b*b) < 1) return true; }
      for(const [s, m] of cl){ q.set(x, y, z).applyMatrix4(m); const X = (q.x+0.0156)/0.074, Y = q.y/0.044, Z = (q.z - 0.128*s)/0.142; if(X*X+Y*Y+Z*Z < 1) return true; }
      for(const m of ua){ q.set(x, y, z).applyMatrix4(m); const X = q.x/0.088, Y = (q.y+0.035)/0.084, Z = q.z/0.088; if(X*X+Y*Y+Z*Z < 1) return true; }
      const az = Math.abs(z);                                            // the braces, so the cloth lies over them
      if(az > 0.105 && az < 0.20 && y > 0.0){ const X = x/0.182, Y = y > 0.15 ? (y-0.15)/0.150 : 0; if(X*X+Y*Y < 1) return true; }
      return false; };
    const cx = 0.012;                                                    // drape axis in the chest frame
    const rBody = (ca, sa, y) => { for(let r=0.30; r>0.03; r-=0.004) if(inside(cx + r*ca, y, r*sa)) return r + 0.004; return 0; };
    // dome in head coordinates; front edge sits on the brow
    const HC = V(0.008, 0.088, 0), HA = 0.112, HB = 0.131, HZ = 0.0945, F0 = 58*D, yaw = 16*D;
    const dome = (ph, th, k=1) => V(HC.x + HA*k*Math.sin(th)*Math.cos(ph), HC.y + HB*k*Math.cos(th), HC.z + HZ*k*Math.sin(th)*Math.sin(ph));
    const thB = ph => { const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))); return (72 + 20*sstep(35*D, 75*D, a))*D; };
    const grid = (nP, nT, f, wrap) => { const pos = [], uv = [], idx = [];
      for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const [p, u, v] = f(j/nP, i/nT); pos.push(p.x, p.y, p.z); uv.push(u, v); }
      for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const US = 5;                                                        // cloth repeats per metre (one check = 25 mm)
    add(grid(56, 14, (a, b) => { const ph = a*Math.PI*2, th = Math.max(0.001, b*thB(ph)), p = dome(ph, th, 1 + 0.012*Math.sin(ph*9)*b*b); return [p, p.z*US, (p.x + (HC.y+HB-p.y)*Math.sign(p.x-HC.x || 1))*US]; }), shem, 0, 0, 0, HD);
    // curtain: columns from the dome edge down
    const nC = 76, nR = 30, cols = [];
    for(let j=0;j<=nC;j++){
      const t = j/nC, ph = F0 + t*(Math.PI*2 - 2*F0), start = dome(ph, thB(ph)*0.93).applyMatrix4(toC);
      const back = Math.abs(ph - Math.PI)/(Math.PI - F0);                // 0 = middle of the back, 1 = front edge
      let len = back < 0.5 ? 0.47 - 0.30*back : 0.32 + 0.34*(back-0.5);  // pointed at the back, long ends at the front
      if(ph > Math.PI && back > 0.6) len -= 0.05*sstep(0.6, 0.9, back);  // uneven ends
      const dx = start.x - cx, dz = start.z; let r = Math.hypot(dx, dz), an = Math.atan2(dz, dx); const r0 = r;
      const path = [start.clone()]; let y = start.y, L = 0, a0 = an, prev = start.clone();
      while(L < len && y > -0.12){ y -= 0.006; const drop = start.y - y;
        const ease = sstep(0, 0.12, drop); r = Math.max(r - (r > r0*0.94 && y > 0.33 ? 0.0009 : 0), 0.05);
        const fold = 0.007*Math.sin(j*0.92 + 0.6*Math.sin(j*0.35))*sstep(0.05, 0.22, drop);
        const need = y < 0.325 ? rBody(Math.cos(a0), Math.sin(a0), y) : 0; if(need > r) r = need;
        const p = V(cx + (r + Math.max(fold, -0.002) + 0.004*ease)*Math.cos(a0), y, (r + Math.max(fold, -0.002) + 0.004*ease)*Math.sin(a0));
        L += p.distanceTo(prev); path.push(p); prev = p; }
      // even spacing along the cloth
      const acc = [0]; for(let i=1;i<path.length;i++) acc.push(acc[i-1] + path[i].distanceTo(path[i-1]));
      const T = acc[acc.length-1], out = []; let k = 0;
      for(let i=0;i<=nR;i++){ const d = T*i/nR; while(k < acc.length-2 && acc[k+1] < d) k++; const u = (d-acc[k])/Math.max(1e-6, acc[k+1]-acc[k]); out.push([path[k].clone().lerp(path[k+1], Math.min(1, Math.max(0, u))).applyMatrix4(toH), d]); }
      cols.push(out);
    }
    add(grid(nC, nR, (a, b) => { const c = cols[Math.round(a*nC)][Math.round(b*nR)]; return [c[0], a*0.62*US, c[1]*US]; }), shem, 0, 0, 0, HD);
    // hems: front edges, bottom edge, brow edge
    add(tube(cols[0].map(c => c[0]), 0.0035, 40, 5), shemHem, 0, 0, 0, HD); add(tube(cols[nC].map(c => c[0]), 0.0035, 40, 5), shemHem, 0, 0, 0, HD);
    add(tube(cols.map(c => c[nR][0]), 0.0038, 150, 5), shemHem, 0, 0, 0, HD);
    { const e = []; for(let i=0;i<=14;i++){ const ph = -F0*1.05 + i/14*F0*2.1; e.push(dome(ph, thB(ph), 1.004)); } add(tube(e, 0.004, 30, 6), shemHem, 0, 0, 0, HD); }
    // tassels along the back edge
    for(let j=14;j<=nC-14;j+=2){ const p = cols[j][nR][0], u = cols[j][nR-1][0]; rod(HD, p.clone(), p.clone().addScaledVector(p.clone().sub(u).normalize(), 0.018), 0.0025, shemHem, 5); }
    // double black cord with the team band beneath it
    const ring = (th, k, r, m, tilt) => { const e = []; for(let i=0;i<40;i++){ const ph = i/40*Math.PI*2; e.push(dome(ph, th + tilt*Math.cos(ph), k)); } return add(tube(e, r, 80, 7, true), m, 0, 0, 0, HD); };
    ring(47*D, 1.055, 0.0085, agal, 0.05); ring(55*D, 1.06, 0.0085, agal, 0.05);
    ring(62.5*D, 1.025, 0.0075, team, 0.05);
    for(const s of [-1,1]){ const p0 = dome(Math.PI + 0.1*s, 58*D, 1.09), p1 = p0.clone().add(V(-0.028, -0.085, 0.012*s)); rod(HD, p0, p1, 0.004, agal, 6); add(ell(0.007, 0.014, 0.007, 8, 6), agal, p1.x, p1.y, p1.z, HD); }
  }
  // rifle sling
  { const pts = []; for(let i=0;i<=14;i++){ const t = i/14; pts.push(V(-0.24 + 0.708*t, -0.112 + 0.068*t - SAG*Math.sin(Math.PI*t), 0.034*Math.sin(Math.PI*t) + 0.002)); }
    for(let i=0;i<14;i++) strap(R, pts[i], pts[i+1], 0.028, 0.004, od, V(0, -0.2, 1), 0.004); }
  // wristwatch
  A(new THREE.TorusGeometry(0.0405, 0.006, 6, 18), blk, 0, -0.214, 0, J.l_forearm).rotation.x = Math.PI/2; A(rbox(0.026, 0.026, 0.01, 0.003), metal, 0, -0.214, -0.049, J.l_forearm);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
