// Swedish Carl Gustaf M4 gunner - kneeling on the right knee, 84 mm launcher on the right shoulder,
// twin round container on the back. Same jointed base body as the US Marine. Axes: +X front, +Y up, +Z her right.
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
const TGX = 0.285, FGX = 0.425, GY = -0.122;                // trigger grip / front grip on the launcher (bore axis = y 0, shoulder pad = x 0)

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
  // body attitude: kneeling, bladed with the left side forward, head looking down the sight
  J.hips.position.set(0, 0.557, 0);
  J.hips.rotation.set(0, -12*D, 0);
  J.spine.rotation.set(0, -6*D, -3*D);
  J.chest.rotation.set(0, -8*D, -3*D);
  J.neck.rotation.set(3*D, 10*D, 1*D);
  J.head.rotation.set(5*D, 15*D, 2*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 6*D, 0);
  // left foot planted in front, right knee and toes on the ground
  ik2(J.l_thigh, J.l_shin, V(0.40, 0.095, -0.15), V(1, 0.4, -0.12), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0));
  const KY = 0.092, AY = 0.193, KN = V(0.05, KY, 0.135);
  const AN = KN.clone().add(V(-Math.sqrt(LSH*LSH - (AY-KY)*(AY-KY) - 0.0009), AY-KY, 0.03));
  ik2(J.r_thigh, J.r_shin, AN, V(1, -0.6, 0.1), LTH, LSH, -1);
  setWQ(J.r_foot, qEuler(0, 4*D, -60*D)); J.r_toes.rotation.z = 60*D;
  root.updateMatrixWorld(true);
  // fingers: right index straight along the receiver (trigger discipline), the rest wrapped round grips
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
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
  const RHinR = handInRifle(V(TGX, GY, 0), V(0.18, 0.98, 0), -4*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(FGX, GY, 0), V(0.0, 1, 0), -50*D, -1, V(0.006, -0.073, 0.031));
  // launcher: pad on the right shoulder, bore level with the cheek, a touch of elevation
  const org = J.chest.localToWorld(V(-0.005, 0.372, 0.19));
  const qR = qEuler(0, 0, 3*D, 'YZX');
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.25, -0.75, 1.0), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.35, -0.85, -0.95), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'se-carlgustaf', nation:'Sweden', name:'Swedish Carl Gustaf Gunner',
  role:'Anti-armour gunner with 84 mm Carl Gustaf M4 recoilless rifle',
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
  // angular splinter pattern: big sharp-edged shards, drawn at random, wrapped at the edges
  function splinter(seed, base, cols, preview){
    let q = seed*7919 + 13; const r = () => (q = (q*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a0 = r()*6.28, L = size*(0.7+r()*0.7), W = L*(0.28+r()*0.3);
        const loc = [[-L,-W*0.2],[-L*0.3,-W],[L*0.25,-W*0.45],[L,-W*0.75],[L*0.5,W*0.25],[L*0.75,W],[-L*0.1,W*0.5],[-L*0.6,W*0.9]];
        const pts = loc.map(([x,y]) => [cx + x*Math.cos(a0) - y*Math.sin(a0), cy + x*Math.sin(a0) + y*Math.cos(a0)]);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); pts.forEach(([x,y],i) => i ? g.lineTo(x+ox,y+oy) : g.moveTo(x+ox,y+oy)); g.closePath(); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const SPL = [['#22352a', 13, 46], ['#74744d', 10, 34], ['#161d27', 11, 34], ['#22352a', 6, 24]];
  const uni = splinter(5, '#3d5230', SPL, '#3f5434');
  const cover = splinter(11, '#3d5230', SPL, '#3f5434');
  const coy = paint(0x3f4a33, sm()), coyD = paint(0x2f3828, sm()), web = paint(0x4b553b, sm());
  const tanM = paint(0x5d6547, sm()), od = paint(0x39422e, sm());
  const skin = paint(0xdcab8c, sm({roughness:0.78})), skinD = paint(0xb9796a, sm()), brow = M(0xb8945a, sm());
  const glove = paint(0x33352f, sm()), gloveD = paint(0x232421, sm());
  const bootM = paint(0x2f2b27, sm()), bootD = paint(0x211e1b, sm()), sole = M(0x2f2a25, sm()), lace = M(0x4a443b, sm());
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

  // ---------- body armour with stand-up collar and a load-bearing vest ----------
  const FO = [0.150, 0.190], BO = [0.146, 0.188];
  plate(crescent(0.112, 0.17, FO[0], FO[1], -62, 62, 16), -0.125, 0.165, uni, CH, 0.008);
  plate(crescent(0.112, 0.17, BO[0], BO[1], 118, 242, 16), -0.125, 0.175, uni, CH, 0.008);
  cuvAll(CH);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 56 : -124, t1 = s > 0 ? 124 : -56;
    plate(crescent(0.112, 0.17, 0.130, 0.189, t0, t1, 12), -0.12, 0.05, coyD, CH, 0.005);
    for(const tc of [74, 90, 106]) plate(crescent(0.129, 0.188, 0.135, 0.195, s*tc-7, s*tc+7, 5), -0.01, 0.03, team, CH, 0.002);
    // wide vest yoke over each shoulder
    const st = A(new THREE.TorusGeometry(0.128, 0.010, 8, 22, Math.PI), coy, 0.0, 0.155, 0.098*s, CH); st.scale.set(1.02, 1, 3.2);
    A(rbox(0.02, 0.034, 0.05, 0.004), web, 0.128, 0.205, 0.098*s, CH).rotation.z = -0.6;
    A(rbox(0.008, 0.018, 0.03, 0.002), blk, 0.143, 0.198, 0.098*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.127, 0.208, 0.098*s, CH).rotation.z = 0.6;
  }
  // armour collar, split at the front
  A(lathe([[0.076,0.262],[0.088,0.266],[0.093,0.30],[0.089,0.318],[0.078,0.316],[0.076,0.262]], 20).scale(0.98, 1, 1.0), cover, -0.008, 0, 0, CH);
  A(rbox(0.014, 0.052, 0.012, 0.003), coyD, 0.08, 0.288, 0, CH);
  // vest front: central zip, chest band, four long magazine pouches, two small upper pouches
  plate(crescent(FO[0]-0.004, FO[1]-0.002, FO[0]+0.006, FO[1]+0.006, -58, 58, 14), -0.115, 0.03, coy, CH, 0.003);
  onEll(A(rbox(0.006, 0.27, 0.014, 0.002), coyD, 0, 0, 0, CH), FO[0], FO[1], 0, 0.02, 0.008);
  for(const th of [-46, -17, 17, 46]){
    onEll(A(rbox(0.044, 0.115, 0.066, 0.009), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.066, 0.022);
    onEll(A(rbox(0.050, 0.038, 0.071, 0.007), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.008, 0.024);
    onEll(A(rbox(0.006, 0.04, 0.016, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, -0.03, 0.049);
    onEll(add(C(0.006, 0.005, 8), blk, 0, 0, 0, CH), FO[0], FO[1], th, -0.044, 0.053).rotation.z = Math.PI/2;
  }
  for(const th of [-24, 24]){
    onEll(A(rbox(0.026, 0.06, 0.07, 0.007), coy, 0, 0, 0, CH), FO[0], FO[1], th, 0.075, 0.013);
    onEll(A(rbox(0.03, 0.022, 0.074, 0.005), coyD, 0, 0, 0, CH), FO[0], FO[1], th, 0.102, 0.015);
    onEll(A(rbox(0.005, 0.016, 0.014, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th, 0.09, 0.031);
  }
  for(const y of [0.05, 0.13]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.004, FO[1]+0.004, -52, 52, 12), y-0.009, y+0.009, web, CH, 0.002);
  // small radio on the left chest with a stub aerial, cable to the headset
  const rg = new THREE.Group(); CH.add(rg); onEll(rg, FO[0], FO[1], -50, 0.095, 0.02);
  A(rbox(0.034, 0.085, 0.05, 0.006), gunD, 0, 0, 0, rg); A(rbox(0.004, 0.02, 0.03, 0.001), metal, 0.018, 0.012, 0, rg);
  add(C(0.006, 0.014, 8), blk, 0, 0.048, -0.012, rg); add(C(0.004, 0.10, 8), blk, 0, 0.09, 0.012, rg);
  A(tube([V(0.13, 0.13, -0.12), V(0.12, 0.22, -0.10), V(0.075, 0.28, -0.08), V(0.03, 0.33, -0.076), V(0.0, 0.40, -0.082)], 0.0038, 20, 5), blk, 0, 0, 0, CH);
  // canteen and first-aid pouches on the rear of the vest
  for(const s of [-1,1]){
    onEll(A(rbox(0.066, 0.13, 0.095, 0.016), coy, 0, 0, 0, CH), 0.13, 0.188, 128*s, -0.07, 0.03);
    onEll(A(rbox(0.070, 0.034, 0.099, 0.01), coyD, 0, 0, 0, CH), 0.13, 0.188, 128*s, -0.012, 0.031);
    onEll(A(rbox(0.006, 0.05, 0.016, 0.002), web, 0, 0, 0, CH), 0.13, 0.188, 128*s, -0.03, 0.066);
  }
  function cuvAll(g){ g.children.forEach(m => { if(m.isMesh && isCamo(m.material) && !m.userData.uvd){ cuv(m.geometry); m.userData.uvd = 1; } }); }
  // belt with buckle, pistol holster on the right hip, small pouch on the left
  A(lathe([[0.170,0.045],[0.176,0.047],[0.176,0.083],[0.170,0.085]], 24).scale(0.71, 1, 1), od, -0.004, 0, 0, H);
  A(rbox(0.01, 0.036, 0.046, 0.003), blk, 0.123, 0.065, 0, H);
  A(rbox(0.075, 0.13, 0.03, 0.007), blk, -0.02, 0.005, 0.192, H).rotation.z = 0.12;
  A(rbox(0.034, 0.055, 0.024, 0.005), gunD, -0.034, 0.088, 0.193, H).rotation.z = 0.3;
  A(rbox(0.08, 0.07, 0.035, 0.008), coy, -0.02, 0.03, -0.19, H);
  A(rbox(0.084, 0.026, 0.039, 0.006), coyD, -0.02, 0.058, -0.19, H);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.024, 0.02, 0.028, 14, 10), skin, 0.072, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.022, 0.017, 0.022, 12, 10), skin, 0.060, 0.054, 0.040*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.015, 0.025, 0.009, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.009, 0.009, 0.032, 0.004), M(0xb5655c, sm()), 0.0925, 0.017, 0, HD);                  // mouth
  // eyes, lips, hair bun under the helmet
  for(const s of [-1,1]){
    A(ell(0.007, 0.0065, 0.013, 10, 8), M(0xe9e4dc, sm()), 0.0985, 0.081, 0.031*s, HD);
    add(new THREE.SphereGeometry(0.0058, 8, 6), M(0x35556b, sm()), 0.1015, 0.081, 0.031*s, HD);
    A(rbox(0.006, 0.0035, 0.028, 0.001), brow, 0.104, 0.089, 0.031*s, HD);
    A(ell(0.03, 0.045, 0.008, 10, 8), brow, -0.03, 0.055, 0.077*s, HD);
  }
  A(ell(0.05, 0.05, 0.062, 14, 10), brow, -0.068, 0.036, 0, HD);
  A(ell(0.03, 0.032, 0.036, 14, 10), brow, -0.118, 0.022, 0, HD);
  A(new THREE.TorusGeometry(0.024, 0.006, 6, 14), blk, -0.099, 0.026, 0, HD).rotation.y = Math.PI/2;
  // ---------- helmet (covered, goggles pushed up, headset cups) ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.69 - 0.15*Math.cos(ph) - 0.07*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a3c), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // headset cups below the rim on both sides, with a boom microphone on the left
  for(const s of [-1,1]){
    A(ell(0.036, 0.044, 0.022, 14, 10), od, -0.006, 0.062, 0.095*s, HD);
    A(rbox(0.036, 0.046, 0.008, 0.004), blk, -0.006, 0.062, 0.116*s, HD);
  }
  A(tube([V(0.01, 0.045, -0.108), V(0.06, 0.018, -0.092), V(0.098, 0.012, -0.05)], 0.003, 14, 5), blk, 0, 0, 0, HD);
  A(ell(0.008, 0.008, 0.012, 8, 6), blk, 0.101, 0.012, -0.042, HD);
  // dust goggles strapped round the front of the helmet
  { const gp = []; for(let j=0;j<=16;j++){ const ph = (-46 + 92*j/16)*D; gp.push(hpt(ph, 1.02, 1.05)); }
    add(tube(gp, 0.021, 24, 8), blk, 0, 0, 0, HD);
    const lp = []; for(let j=0;j<=16;j++){ const ph = (-40 + 80*j/16)*D; lp.push(hpt(ph, 1.02, 1.135)); }
    add(tube(lp, 0.0135, 24, 8), M(0x8a5a22, sm({roughness:0.15})), 0, 0, 0, HD);
    for(const s of [-1,1]) { const gs = []; for(let j=0;j<=14;j++){ const ph = s*(44 + 136*j/14)*D; gs.push(hpt(ph, 1.02 + 0.04*j/14, 1.022)); } add(tube(gs, 0.009, 24, 5), od, 0, 0, 0, HD); } }
  // chinstrap (H-harness) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.072*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), web, 0.075, -0.03, 0, HD);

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
    A(ell(0.022, 0.06, 0.042, 14, 10), blk, 0.064, -0.035, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), blk, 0.084, -0.035, 0, SH);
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
  // CARL GUSTAF M4 (parented to the right hand through the 'rifle' joint). Bore axis y = 0.
  // =====================================================================
  const R = J.rifle;
  const cgT = paint(0x3b4034, sm({roughness:0.65})), cgD = paint(0x2a2e27, sm({roughness:0.6})), pale = M(0xb9b28a, sm());
  const X = (r, x0, x1, mat, n=20, r2) => { const m = add(cyl(r, r2 === undefined ? r : r2, x1-x0, n), mat, (x0+x1)/2, 0, 0, R); m.rotation.z = -Math.PI/2; return m; };
  X(0.047, -0.25, 0.52, cgT, 22);                                                   // wound tube
  X(0.054, 0.495, 0.53, cgD, 22); X(0.051, 0.478, 0.497, cgT, 22);                  // muzzle ring
  X(0.0425, 0.5295, 0.532, M(0x090a0a, sm()), 20);                                  // bore
  for(const x of [-0.02, 0.17, 0.36]) X(0.0495, x-0.006, x+0.006, cgD, 22);          // clamp bands
  X(0.0505, 0.445, 0.468, team, 22); X(0.0505, -0.105, -0.075, team, 22);           // team bands
  X(0.0485, 0.20, 0.204, pale, 22);
  // breech ring, hinge and lock, flared venturi
  X(0.058, -0.262, -0.225, cgD, 22); X(0.056, -0.284, -0.264, gun, 22);
  add(lathe([[0.0004,-0.284],[0.052,-0.284],[0.046,-0.305],[0.050,-0.33],[0.066,-0.375],[0.083,-0.43],[0.087,-0.437],[0.080,-0.437],[0.0004,-0.40]].map(p => [p[0], p[1]]).reverse(), 24), cgD, 0, 0, 0, R).rotation.z = -Math.PI/2;
  add(cyl(0.078, 0.078, 0.004, 22), M(0x0b0b0b, sm()), -0.434, 0, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.05, 0.03, 0.018, 0.004), gun, -0.258, 0.0, -0.062, R); add(C(0.007, 0.05, 8), metal, -0.258, 0.0, -0.068, R);   // hinge
  A(rbox(0.07, 0.02, 0.014, 0.004), gun, -0.255, 0.012, 0.062, R); add(C(0.008, 0.02, 10), metal, -0.225, 0.012, 0.072, R).rotation.x = Math.PI/2; // locking lever
  // shoulder rest under the tube, on an adjustable rail
  A(rbox(0.52, 0.012, 0.026, 0.003), cgD, 0.215, -0.05, 0, R);
  for(let i=0;i<12;i++) A(rbox(0.008, 0.004, 0.028, 0.001), gunD, 0.06 + i*0.017, -0.057, 0, R);
  A(rbox(0.04, 0.03, 0.03, 0.005), gun, 0.0, -0.057, 0, R);
  extrude([[-0.075,-0.062],[0.065,-0.062],[0.078,-0.10],[0.06,-0.094],[0.03,-0.084],[-0.03,-0.082],[-0.07,-0.088]], 0.075, rub, 0, R, 0.006);
  // cheek pad on the left of the tube
  A(rbox(0.12, 0.05, 0.016, 0.006), rub, 0.10, 0.018, -0.049, R);
  // trigger housing and pistol grip
  A(rbox(0.12, 0.03, 0.036, 0.005), gun, TGX+0.008, -0.065, 0, R);
  { const g = A(rbox(0.032, 0.115, 0.03, 0.008), blk, TGX-0.004, GY-0.012, 0, R); g.rotation.z = -0.18; }
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.022, 0.004, 0.003, 0.001), gunD, TGX-0.008-i*0.0025, GY+0.02-i*0.016, 0.0155*s, R);
  A(rbox(0.05, 0.005, 0.012, 0.002), gun, TGX+0.043, -0.118, 0, R); A(rbox(0.005, 0.045, 0.012, 0.002), gun, TGX+0.067, -0.097, 0, R);
  A(rbox(0.005, 0.026, 0.007, 0.001), metal, TGX+0.032, -0.09, 0, R);
  // firing rod housing along the right side with cocking lever
  add(C(0.013, 0.34, 12), gun, 0.10, -0.022, 0.05, R).rotation.z = Math.PI/2;
  add(C(0.0155, 0.02, 12), gunD, 0.272, -0.022, 0.05, R).rotation.z = Math.PI/2;
  add(C(0.0155, 0.02, 12), gunD, -0.072, -0.022, 0.05, R).rotation.z = Math.PI/2;
  A(rbox(0.016, 0.012, 0.034, 0.003), gun, 0.19, -0.022, 0.07, R); add(C(0.008, 0.03, 10), blk, 0.19, -0.014, 0.088, R);
  // front grip
  A(rbox(0.05, 0.022, 0.034, 0.004), gun, FGX, -0.062, 0, R);
  A(lathe([[0,-0.188],[0.015,-0.187],[0.018,-0.18],[0.0155,-0.15],[0.016,-0.1],[0.016,-0.07],[0,-0.069]], 14), blk, FGX, 0, 0, R);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.016, 0.0018, 4, 14), gunD, FGX, -0.10 - i*0.018, 0, R).rotation.x = Math.PI/2;
  // folded bipod legs along the tube
  for(const s of [-1,1]){ rod(R, V(0.475, -0.045, 0.028*s), V(0.33, -0.036, 0.044*s), 0.006, gunD, 8); add(new THREE.SphereGeometry(0.009, 8, 6), rub, 0.33, -0.036, 0.044*s, R); }
  A(rbox(0.024, 0.02, 0.07, 0.004), gun, 0.475, -0.048, 0, R);
  // carrying handle on top
  for(const x of [0.02, 0.13]) A(rbox(0.014, 0.034, 0.014, 0.003), gun, x, 0.06, 0.012, R);
  add(C(0.009, 0.13, 10), blk, 0.075, 0.08, 0.012, R).rotation.z = Math.PI/2;
  // telescopic sight on a bracket to the left, at eye level
  A(rbox(0.075, 0.012, 0.028, 0.003), gun, 0.31, 0.05, -0.014, R);
  strap(R, V(0.31, 0.046, -0.02), V(0.31, 0.064, -0.108), 0.05, 0.012, gun, V(0, 1, 0.3), 0.02);
  { const sy = 0.084, sz = -0.118;
    const T = (r, x0, x1, mat, r2) => { const m = add(cyl(r, r2 === undefined ? r : r2, x1-x0, 16), mat, (x0+x1)/2, sy, sz, R); m.rotation.z = -Math.PI/2; return m; };
    A(rbox(0.09, 0.05, 0.046, 0.007), gun, 0.32, sy, sz, R);
    T(0.018, 0.262, 0.40, gunD); T(0.0225, 0.246, 0.272, rub); T(0.018, 0.2445, 0.2465, glassM);
    T(0.026, 0.385, 0.425, gun, 0.02); T(0.0225, 0.4245, 0.4265, glassM);
    add(C(0.011, 0.016, 10), gunD, 0.32, sy+0.03, sz, R); add(C(0.011, 0.016, 10), gunD, 0.32, sy, sz-0.028, R).rotation.x = Math.PI/2;
    A(rbox(0.05, 0.01, 0.02, 0.002), gunD, 0.36, sy+0.027, sz, R); }
  // iron sights, sling swivels
  A(rbox(0.012, 0.036, 0.01, 0.002), gunD, 0.485, 0.062, -0.01, R); add(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), gunD, 0.485, 0.085, -0.01, R).rotation.y = Math.PI/2;
  A(rbox(0.014, 0.034, 0.02, 0.002), gunD, 0.215, 0.06, -0.012, R);
  // warning plate (blank)
  A(rbox(0.08, 0.026, 0.003, 0.001), pale, 0.03, 0.02, 0.0455, R);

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
  // TWIN ROUND CONTAINER on the back, plus the harness that carries it (after BULK so tubes stay round)
  // =====================================================================
  {
    const G = new THREE.Group(); CH.add(G); G.position.set(-0.243, -0.075, 0); G.rotation.z = -0.04;
    const tubeM = paint(0x4a5238, sm()), cap = paint(0x23261f, sm());
    A(rbox(0.026, 0.40, 0.20, 0.008), coyD, 0.045, 0.03, 0, G);
    for(const s of [-1,1]){
      const z = 0.057*s;
      add(C(0.051, 0.50, 18), tubeM, -0.012, 0, z, G);
      for(const y of [-0.262, 0.262]) add(C(0.055, 0.035, 18), cap, -0.012, y, z, G);
      for(const y of [-0.283, 0.283]) add(C(0.03, 0.012, 12), blk, -0.012, y, z, G);
      for(const y of [-0.20, -0.02, 0.20]) add(C(0.0535, 0.014, 18), cap, -0.012, y, z, G);
      add(C(0.0525, 0.026, 18), team, -0.012, 0.13, z, G);
      add(C(0.0522, 0.008, 18), M(0xc2a93c, sm()), -0.012, -0.10, z, G);
      A(rbox(0.004, 0.07, 0.03, 0.001), M(0xb9b28a, sm()), -0.063, 0.055, z, G);
      A(rbox(0.012, 0.03, 0.016, 0.003), metal, -0.067, 0.24, z, G);
    }
    for(const y of [-0.15, 0.085]){ A(rbox(0.012, 0.028, 0.235, 0.004), web, -0.062, y, 0, G); for(const s of [-1,1]) A(rbox(0.11, 0.028, 0.008, 0.003), web, -0.008, y, 0.114*s, G); A(rbox(0.01, 0.036, 0.03, 0.003), blk, -0.069, y, 0, G); }
    add(tube([V(-0.03, 0.27, -0.04), V(-0.035, 0.32, -0.02), V(-0.035, 0.32, 0.02), V(-0.03, 0.27, 0.04)], 0.006, 14, 6), blk, 0, 0, 0, G);
  }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
