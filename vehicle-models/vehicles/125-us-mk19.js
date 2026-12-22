// US Marine Mk 19 gunner — a woman kneeling on her right knee behind the 40 mm grenade machine gun on its M3 tripod,
// boonie hat and headset, sleeves rolled. Same jointed base body; the gun sits on its own 'tripod' > 'rifle' joints.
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
// weapon layout: tripod centre, pintle height, bore above pintle, grip centre (gun frame, right side), rear/front feet
const TRX = 0.88, PINY = 0.47, BORE = 0.145, GUNEL = 3, GTILT = 0.08, GRIP = [-0.458, 0.139, 0.072], HBETA = 22, POLE = [-0.35, -0.5, 1.2];
const REAR = [-0.46, 0.32], FRONTX = 0.50, BARX = -0.27, TETOP = 0.022, TRICOL = 0x8a7a58, TRICOLD = 0x6f6146;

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
  joint('head', 'neck', 0.012, 0.098, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.008, 0.178*s);   // set outboard so the bulked torso never swallows the arm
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
  // body attitude: sitting back on the right heel, leaning in, head up to watch the fall of shot
  J.hips.position.set(-0.03, 0.405, 0);
  J.hips.rotation.set(0, 6*D, -6*D);
  J.spine.rotation.set(0, -2*D, -9*D);
  J.chest.rotation.set(0, -4*D, -8*D);
  J.neck.rotation.set(0, 0, 4*D);
  J.head.rotation.set(-3*D, 6*D, 15*D);
  J.l_clavicle.rotation.set(0, -10*D, 0);
  J.r_clavicle.rotation.set(0, 12*D, 0);
  // legs: left boot planted outside the tripod leg, right knee down with the toes tucked under
  ik2(J.l_thigh, J.l_shin, V(0.40, 0.095, -0.455), V(0.5, 1, -0.45), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.092, 0.187, 0.14), V(1, -0.2, 0.12), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 14*D, 0)); setWQ(J.r_foot, qEuler(0, -6*D, -70*D, 'YZX')); J.r_toes.rotation.set(0, 0, 70*D);
  root.updateMatrixWorld(true);
  // fingers wrapped round the spade grips, thumbs over the trigger
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*46*D, 0, 12*D, 'ZXY');
    J[p+'thumb2'].rotation.set(-s*10*D, 0, 0);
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
  // tripod and gun are ground equipment: the gun pivots on the pintle ('rifle'), the hands reach for its spade grips
  joint('tripod', null, TRX, 0, 0);
  const rifle = joint('rifle', 'tripod', 0, PINY, 0);
  rifle.rotation.set(0, 0, GUNEL*D);
  root.updateMatrixWorld(true);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const HinR = handInRifle(V(GRIP[0], GRIP[1], GRIP[2]*s), V(GTILT, 1, 0), HBETA*s*D, s, V(-0.004, -0.072, -0.031*s));
    rifle.matrixWorld.clone().multiply(HinR).decompose(rp, rq, sc);
    ik2(J[p+'upperarm'], J[p+'forearm'], rp, V(POLE[0], POLE[1], POLE[2]*s), LUA, LFA, 1);   // elbows flared clear of the ribs
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true);
  }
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
  id:'us-mk19', nation:'United States', name:'US Mk 19 Grenade Gunner',
  role:'Area suppression: kneeling behind a Mk 19 40 mm automatic grenade launcher',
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
  const uni = marpat(17, '#b39c72', [['#a0865c', 34, 9], ['#c9b78f', 24, 7], ['#7c6242', 16, 4]], '#ad966c');
  const cover = marpat(31, '#b8a279', [['#a0865c', 30, 9], ['#cbb992', 24, 7], ['#7c6242', 16, 4]], '#b09a70');
  const coy = paint(0x6b6a49, sm()), coyD = paint(0x55553a, sm()), web = paint(0x5e5d41, sm());
  const tanM = paint(0x9c8763, sm()), od = paint(0x56583e, sm());
  const skin = paint(0xd6a27e, sm({roughness:0.78})), skinD = paint(0xb47b5e, sm()), brow = M(0x5b2f1c, sm());
  const glove = paint(0x6a675c, sm()), gloveD = paint(0x45433c, sm());
  const bootM = paint(0x9a8058, sm()), bootD = paint(0x6c573f, sm()), sole = M(0x2f2a25, sm()), lace = M(0x6a5d48, sm());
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

  // ---------- light chest rig over the field shirt (no plates) ----------
  const FA = [0.112, 0.17], FO = [0.140, 0.182], BO = [0.120, 0.178];
  plate(crescent(FA[0], FA[1], FO[0]-0.004, FO[1], -58, 58, 16), -0.1, 0.055, coy, CH, 0.008);
  plate(crescent(0.108, 0.166, BO[0], BO[1], 56, 304, 26), -0.075, -0.04, web, CH, 0.004);     // waist strap right round the back
  for(const s of [-1,1]) for(const tc of [74, 96, 118]) plate(crescent(BO[0]-0.002, BO[1]-0.002, BO[0]+0.005, BO[1]+0.006, s*tc-9, s*tc+9, 5), -0.077, -0.038, team, CH, 0.002);
  for(const y of [-0.0, 0.03]) plate(crescent(FO[0]-0.008, FO[1]-0.004, FO[0]+0.0, FO[1]+0.004, -54, 54, 14), y, y+0.018, web, CH, 0.002);
  // X-back shoulder straps
  for(const s of [-1,1]){
    strapPath(CH, [V(0.134, 0.045, 0.075*s), V(0.132, 0.12, 0.083*s), V(0.118, 0.2, 0.09*s), V(0.075, 0.258, 0.092*s), V(0.0, 0.282, 0.088*s), V(-0.07, 0.258, 0.078*s), V(-0.115, 0.19, 0.05*s), V(-0.121, 0.1, 0.01*s), V(-0.118, 0.02, -0.045*s), V(-0.112, -0.055, -0.075*s)], 0.036, 0.008, coyD, V(0, 0.05, 0.04*s));
    A(rbox(0.012, 0.03, 0.044, 0.004), blk, 0.137, 0.1, 0.08*s, CH);
  }
  A(rbox(0.012, 0.05, 0.05, 0.004), coy, -0.124, 0.09, 0, CH);
  // four slim magazine pouches with bungee pulls, a smoke grenade each side
  for(const th of [-33, -11, 11, 33]){
    onEll(A(rbox(0.04, 0.12, 0.062, 0.008), coy, 0, 0, 0, CH), FO[0]-0.004, FO[1], th, -0.052, 0.018);
    onEll(A(rbox(0.026, 0.05, 0.052, 0.004), blk, 0, 0, 0, CH), FO[0]-0.004, FO[1], th, 0.02, 0.016);
    onEll(A(rbox(0.045, 0.014, 0.066, 0.004), coyD, 0, 0, 0, CH), FO[0]-0.004, FO[1], th, -0.002, 0.018);
    onEll(A(rbox(0.005, 0.07, 0.012, 0.002), web, 0, 0, 0, CH), FO[0]-0.004, FO[1], th, -0.035, 0.039);
  }
  const smoke = M(0x6d7455, sm());
  for(const s of [-1,1]){ onEll(A(rbox(0.045, 0.07, 0.048, 0.008), coyD, 0, 0, 0, CH), FO[0]-0.01, FO[1], 56*s, -0.065, 0.02);
    onEll(add(C(0.019, 0.1, 12), smoke, 0, 0, 0, CH), FO[0]-0.01, FO[1], 56*s, -0.03, 0.022); onEll(add(C(0.0195, 0.012, 12), team, 0, 0, 0, CH), FO[0]-0.01, FO[1], 56*s, -0.018, 0.022);
    onEll(add(C(0.008, 0.02, 8), metal, 0, 0, 0, CH), FO[0]-0.01, FO[1], 56*s, 0.028, 0.022); }
  // map pocket and pens above the pouches
  A(rbox(0.012, 0.055, 0.075, 0.004), uni, 0.122, 0.135, -0.045, CH).rotation.z = 0.02;
  A(rbox(0.014, 0.018, 0.079, 0.004), uni, 0.123, 0.165, -0.045, CH);
  // slim water carrier high on the back with drinking tube over the right shoulder
  onEll(A(rbox(0.05, 0.25, 0.15, 0.02), tanM, 0, 0, 0, CH), BO[0]+0.004, BO[1], 180, 0.08, 0.026);
  for(const y of [0.0, 0.08, 0.15]) A(rbox(0.006, 0.016, 0.156, 0.003), web, -0.174, y, 0, CH);
  A(rbox(0.006, 0.2, 0.004, 0.002), coyD, -0.175, 0.08, 0.03, CH); add(C(0.024, 0.014, 14), blk, -0.172, 0.165, -0.03, CH).rotation.z = Math.PI/2;
  A(tube([V(-0.14, 0.19, 0.045), V(-0.09, 0.262, 0.06), V(0.0, 0.29, 0.064), V(0.08, 0.262, 0.064), V(0.128, 0.19, 0.062), V(0.14, 0.12, 0.055)], 0.006, 28, 6), od, 0, 0, 0, CH);
  add(C(0.008, 0.03, 8), blk, 0.141, 0.11, 0.055, CH);
  // belt with dump pouch and canteen (hips)
  A(lathe([[0.166,0.045],[0.176,0.047],[0.176,0.085],[0.166,0.087]], 24).scale(0.72, 1, 1), web, -0.002, 0, 0, H);
  A(rbox(0.012, 0.036, 0.05, 0.004), blk, 0.128, 0.066, 0, H);
  A(rbox(0.07, 0.12, 0.05, 0.012), coy, -0.065, 0.02, -0.172, H).rotation.y = 0.35; A(rbox(0.074, 0.03, 0.054, 0.008), coyD, -0.065, 0.066, -0.172, H).rotation.y = 0.35;
  A(rbox(0.05, 0.12, 0.09, 0.016), coy, -0.135, 0.02, 0.07, H); add(C(0.015, 0.02, 12), blk, -0.135, 0.088, 0.07, H);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.096, 0.112, 0.077, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.068, 0.074, 0.057, 20, 14), skin, 0.024, 0.038, 0, HD);                   // finer jaw
  A(ell(0.022, 0.02, 0.027, 14, 10), skin, 0.065, -0.004, 0, HD);                   // chin
  for(const s of [-1,1]){
    A(ell(0.032, 0.03, 0.034, 16, 12), skin, 0.05, 0.05, 0.028*s, HD);            // cheekbones
    A(ell(0.007, 0.009, 0.013, 10, 8), M(0xe9e2d6, sm()), 0.0955, 0.083, 0.029*s, HD);   // eyes
    A(ell(0.004, 0.0065, 0.0065, 8, 6), M(0x3a2a1c, sm()), 0.101, 0.083, 0.029*s, HD);
    A(rbox(0.008, 0.0035, 0.027, 0.0015), brow, 0.1, 0.0925, 0.029*s, HD).rotation.x = 0.06*s;   // lashes
    A(rbox(0.007, 0.0045, 0.028, 0.0015), brow, 0.1035, 0.106, 0.029*s, HD).rotation.x = 0.14*s;  // eyebrows
  }
  A(ell(0.022, 0.013, 0.058, 14, 8), skin, 0.084, 0.102, 0, HD);                   // brow
  A(ell(0.014, 0.024, 0.008, 10, 8), skin, 0.1, 0.064, 0, HD).rotation.z = -0.3;
  A(ell(0.01, 0.0085, 0.011, 10, 8), skin, 0.109, 0.049, 0, HD);
  A(ell(0.007, 0.0045, 0.017, 10, 6), M(0xa35a4c, sm()), 0.0905, 0.021, 0, HD); A(ell(0.007, 0.0045, 0.014, 10, 6), M(0xa35a4c, sm()), 0.0895, 0.0135, 0, HD); // lips
  // auburn hair pinned up: back of the head, temples, low bun
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI/2 - 0.35, Math.PI + 0.7, 0.1*Math.PI, 0.62*Math.PI).scale(0.101, 0.117, 0.083), brow, 0.004, 0.088, 0, HD);
  for(const s of [-1,1]) A(ell(0.022, 0.04, 0.012, 10, 8), brow, 0.028, 0.098, 0.074*s, HD);
  A(ell(0.036, 0.038, 0.042, 16, 10), brow, -0.112, 0.05, 0, HD);
  for(const r of [0.024, 0.036]) A(new THREE.TorusGeometry(r, 0.0045, 6, 16), brow, -0.128 + (r-0.024)*0.6, 0.05, 0, HD).rotation.y = Math.PI/2;
  // ---------- boonie hat ----------
  const DSC = cover.clone(); DSC.side = THREE.DoubleSide; DSC.userData = cover.userData;
  const HAT = new THREE.Group(); HD.add(HAT); HAT.position.set(0.006, 0.002, 0); HAT.rotation.z = 0.03;
  add(cuv(lathe([[0.112,0.118],[0.113,0.15],[0.109,0.182],[0.1,0.204],[0.07,0.215],[0,0.219]], 28).scale(1, 1, 0.9)), DSC, 0, 0, 0, HAT);
  { const n = 56, pos = [], idx = [];                                                // floppy brim, dipping front and back, curling at the sides
    const rows = [[0.108, 0.128], [0.132, 0.123], [0.155, 0.114], [0.176, 0.104], [0.176, 0.099], [0.15, 0.109], [0.108, 0.12]];
    rows.forEach(([r, y]) => { for(let j=0;j<=n;j++){ const a = j/n*Math.PI*2, k = (r-0.108)/0.068; pos.push(r*Math.cos(a), y + k*(0.016*Math.pow(Math.sin(a), 2) - 0.004 + 0.004*Math.sin(a*5+1)), r*0.92*Math.sin(a)); } });
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n;j++){ const p = i*(n+1)+j, q = p+n+1; idx.push(p, p+1, q, q, p+1, q+1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(cuv(g), DSC, 0, 0, 0, HAT); }
  for(const [r, y, k] of [[0.143, 0.1205, 0.5], [0.16, 0.1135, 0.76]]){ const p = []; for(let j=0;j<40;j++){ const a = j/40*Math.PI*2; p.push(V(r*Math.cos(a), y + k*(0.016*Math.pow(Math.sin(a), 2) - 0.004 + 0.004*Math.sin(a*5+1)), r*0.92*Math.sin(a))); } add(tube(p, 0.0016, 60, 4, true), coyD, 0, 0, 0, HAT); }
  A(new THREE.CylinderGeometry(0.1155, 0.1165, 0.026, 28).scale(1, 1, 0.9), team, 0, 0.142, 0, HAT);           // team-colour hat band
  for(let i=0;i<10;i++){ const a = (i+0.5)/10*Math.PI*2, m = A(rbox(0.004, 0.03, 0.007, 0.0015), coyD, 0.117*Math.cos(a), 0.142, 0.117*0.9*Math.sin(a), HAT); m.rotation.y = -a; } // foliage loops
  for(const s of [-1,1]) for(const x of [-0.018, 0.018]) add(C(0.0045, 0.004, 8), metal, x, 0.172, 0.1*s, HAT).rotation.x = Math.PI/2;   // vents
  // hearing-protection headset, band behind the neck, boom mike
  const hsM = paint(0x5c6145, sm());
  for(const s of [-1,1]){
    A(ell(0.03, 0.038, 0.012, 14, 10), blk, -0.004, 0.066, 0.079*s, HD); A(rbox(0.05, 0.066, 0.024, 0.011), hsM, -0.004, 0.066, 0.096*s, HD); A(rbox(0.026, 0.04, 0.006, 0.002), blk, -0.004, 0.066, 0.108*s, HD);
    for(const y of [0.052, 0.08]) add(C(0.004, 0.004, 8), metal, -0.004, y, 0.111*s, HD).rotation.x = Math.PI/2;
  }
  A(tube([V(-0.02, 0.05, 0.095), V(-0.09, 0.03, 0.082), V(-0.125, 0.008, 0.04), V(-0.132, 0.0, 0), V(-0.125, 0.008, -0.04), V(-0.09, 0.03, -0.082), V(-0.02, 0.05, -0.095)], 0.0045, 30, 6), blk, 0, 0, 0, HD);
  A(tube([V(0.012, 0.042, -0.098), V(0.055, 0.018, -0.082), V(0.092, 0.01, -0.046), V(0.1, 0.01, -0.024)], 0.0028, 18, 5), blk, 0, 0, 0, HD); A(ell(0.008, 0.008, 0.011, 8, 6), rub, 0.101, 0.01, -0.02, HD);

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
    A(capsule(LFA, 0.04, 0.024, 16, [[0.043,-0.06],[0.037,-0.14],[0.03,-0.205],[0.026,-0.235]]).scale(1, 1, 0.92), skin, 0, 0, 0, FAr);
    A(ell(0.049, 0.05, 0.047, 16, 10), uni, 0, 0.0, 0, FAr);
    A(lathe([[0.044,-0.075],[0.051,-0.07],[0.053,-0.05],[0.05,-0.028],[0.044,-0.022]], 18), uni, 0, 0, 0, FAr);    // rolled sleeve
    A(lathe([[0.046,-0.055],[0.0555,-0.05],[0.0555,-0.036],[0.046,-0.031]], 18), cover, 0, 0, 0, FAr);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0335, 0.0325, 0.02, 14).scale(1, 1, 0.92), blk, 0, -0.205, 0, FAr); onLimb(A(rbox(0.012, 0.032, 0.034, 0.004), blk, 0, 0, 0, FAr), s, 0, -0.205, 0.034); onLimb(A(rbox(0.003, 0.022, 0.024, 0.001), glassM, 0, 0, 0, FAr), s, 0, -0.205, 0.0405); } // watch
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
    // cargo pocket with bellows, flap and buttons (left leg only: holster on the right)
    if(s < 0){
    onLimb(A(rbox(0.024, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 18, -0.235, 0.083);
    onLimb(A(rbox(0.016, 0.04, 0.106, 0.006), uni, 0, 0, 0, TH), s, 18, -0.155, 0.092);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.165, 0.101); b.rotation.z = Math.PI/2; }
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, -10, -0.235, 0.094);
    onLimb(A(rbox(0.006, 0.12, 0.004, 0.0015), uni, 0, 0, 0, TH), s, 46, -0.235, 0.094);
    }
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    onLimb(A(rbox(0.012, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 75, -0.04, 0.085);     // front pocket
    if(s > 0){ A(rbox(0.09, 0.15, 0.016, 0.006), blk, 0.0, -0.175, 0.098, TH); A(rbox(0.05, 0.14, 0.032, 0.008), tanM, 0.004, -0.185, 0.115, TH); A(rbox(0.034, 0.07, 0.024, 0.006), blk, -0.006, -0.095, 0.115, TH).rotation.z = 0.3;
      for(const y of [-0.13, -0.225]) A(new THREE.CylinderGeometry(0.0905, 0.088, 0.018, 18).scale(1, 1, 0.95), web, 0, y, 0, TH); A(rbox(0.03, 0.16, 0.006, 0.002), web, 0.0, -0.05, 0.094, TH); }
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
  // M3 TRIPOD (own joint, stands on the ground)
  // =====================================================================
  const T = J.tripod, HT = PINY - 0.065;                                             // top of the tripod head
  const tri = paint(TRICOL, sm()), triD = paint(TRICOLD, sm());
  add(C(0.047, 0.05, 16), tri, 0, HT-0.025, 0, T); add(C(0.053, 0.014, 16), triD, 0, HT-0.046, 0, T);
  add(C(0.036, 0.03, 14, 0.041), triD, 0, HT-0.066, 0, T);
  add(C(0.026, 0.07, 12), gunD, 0, HT+0.018, 0, T);                                   // pintle
  A(rbox(0.05, 0.014, 0.02, 0.003), gunD, -0.055, HT-0.012, 0.018, T).rotation.y = 0.5;   // pintle latch
  const legs = [[V(0.03, HT-0.045, 0), V(FRONTX, 0.02, 0)], [V(-0.025, HT-0.045, 0.035), V(REAR[0], 0.02, REAR[1])], [V(-0.025, HT-0.045, -0.035), V(REAR[0], 0.02, -REAR[1])]];
  const along = (l, t) => l[0].clone().lerp(l[1], t);
  legs.forEach((l, i) => {
    rod(T, along(l, 0), along(l, 0.62), 0.021, tri, 12); rod(T, along(l, 0.55), l[1], 0.0155, triD, 10);
    rod(T, along(l, 0.0), along(l, 0.09), 0.028, triD, 12);                            // socket
    rod(T, along(l, 0.57), along(l, 0.64), 0.0265, triD, 12);                          // extension clamp
    const h = along(l, 0.605), out = i === 0 ? V(0, 0, 1) : V(0.3, 0, i === 1 ? 1 : -1).normalize();
    rod(T, h, h.clone().addScaledVector(out, 0.045), 0.006, gunD, 8);
    const w = h.clone().addScaledVector(out, 0.042); rod(T, w.clone().add(V(0, -0.02, 0)), w.clone().add(V(0, 0.02, 0)), 0.0055, gunD, 8);
    for(const t of [0.68, 0.76, 0.84]){ const q = along(l, t); rod(T, q.clone().addScaledVector(out, -0.0175), q.clone().addScaledVector(out, 0.0175), 0.004, blk, 6); } // index holes
    const yaw = Math.atan2(-(l[1].z-l[0].z), l[1].x-l[0].x), sh = new THREE.Group(); T.add(sh); sh.position.set(l[1].x, 0, l[1].z); sh.rotation.y = yaw;
    A(rbox(0.105, 0.009, 0.066, 0.002), triD, 0.012, 0.0045, 0, sh);                  // foot shoe
    A(rbox(0.05, 0.03, 0.036, 0.004), tri, -0.004, 0.02, 0, sh);
    for(const z of [-0.022, 0.022]) add(C(0.004, 0.005, 6), metal, 0.045, 0.01, z, sh);
  });
  // traversing bar across the rear legs, with scale marks and sleeve ends
  const bt = (-BARX - 0.025)/(-REAR[0] - 0.025), bL = along(legs[2], bt), bR = along(legs[1], bt);
  rod(T, bL, bR, 0.0125, gun, 10);
  for(const e of [[bL, bR], [bR, bL]]){ const d = e[1].clone().sub(e[0]).normalize(); rod(T, e[0].clone().addScaledVector(d, -0.026), e[0].clone().addScaledVector(d, 0.03), 0.027, triD, 12); }
  for(let i=-6;i<=6;i++) A(rbox(0.004, 0.004, 0.0025, 0.0008), tanM, bL.x - 0.004, bL.y + 0.0125, i*0.017, T);
  // traversing and elevating mechanism: slide on the bar, screw, two handwheels, yoke to the receiver
  const ey = PINY + TETOP, by = bL.y, bx = bL.x;
  A(rbox(0.046, 0.05, 0.05, 0.006), triD, bx, by, 0, T);
  rod(T, V(bx, by, 0.02), V(bx, by, 0.052), 0.007, gunD, 8); add(C(0.018, 0.012, 14), blk, bx, by, 0.055, T).rotation.x = Math.PI/2;   // lock knob
  rod(T, V(bx, by, 0), V(bx, ey, 0), 0.009, metal, 10);
  add(C(0.021, (ey-by)*0.34, 12), gun, bx, by + (ey-by)*0.42, 0, T);
  add(C(0.031, 0.013, 18), gunD, bx, by + (ey-by)*0.24, 0, T); add(C(0.031, 0.013, 18), gunD, bx, by + (ey-by)*0.62, 0, T);
  for(let i=0;i<8;i++) for(const k of [0.24, 0.62]) add(C(0.0036, 0.014, 6), blk, bx + 0.031*Math.cos(i*Math.PI/4), by + (ey-by)*k, 0.031*Math.sin(i*Math.PI/4), T);
  rod(T, V(bx, by + (ey-by)*0.42, 0.015), V(bx, by + (ey-by)*0.42, -0.052), 0.007, gunD, 8); add(C(0.02, 0.012, 14), blk, bx, by + (ey-by)*0.42, -0.054, T).rotation.x = Math.PI/2;
  A(rbox(0.034, 0.045, 0.036, 0.004), gunD, bx, ey - 0.012, 0, T);
  add(C(0.005, 0.062, 8), metal, bx, ey - 0.004, 0, T).rotation.x = Math.PI/2;

  // =====================================================================
  // MK 19 MOD 3 40 mm GRENADE MACHINE GUN (child of the 'rifle' joint = pintle pivot). Bore on y = 0 of group G.
  // =====================================================================
  const R = J.rifle, G = new THREE.Group(); G.position.set(0, BORE, 0); R.add(G);
  const GY = GRIP[1] - BORE, GRIPM = blk, gunL = M(0x41464a, sm({roughness:0.55}));
  const cylX = (r, x0, x1, y, z, mat, n=16, r2) => { const m = add(C(r, x1-x0, n, r2), mat, (x0+x1)/2, y, z, G); m.rotation.z = -Math.PI/2; return m; };
  // cradle: pintle block, two side arms, cross pins
  A(rbox(0.1, 0.05, 0.09, 0.006), triD, 0, -0.125, 0, G); A(rbox(0.36, 0.018, 0.19, 0.004), triD, -0.04, -0.106, 0, G);
  for(const s of [-1,1]){ A(rbox(0.4, 0.05, 0.012, 0.004), triD, -0.03, -0.08, 0.1*s, G); for(const x of [-0.2, 0.14]) add(C(0.011, 0.012, 10), metal, x, -0.075, 0.11*s, G).rotation.x = Math.PI/2; }
  // receiver box with ribbed sides, top cover, hinge and latch
  A(rbox(0.6, 0.165, 0.176, 0.008), gunL, -0.07, -0.01, 0, G);
  A(rbox(0.36, 0.034, 0.17, 0.01), gun, 0.01, 0.086, 0, G); A(rbox(0.3, 0.012, 0.11, 0.004), gunL, 0.01, 0.106, 0, G);
  for(let i=0;i<4;i++) A(rbox(0.012, 0.008, 0.14, 0.002), gunD, -0.1 + i*0.07, 0.112, 0, G);
  A(rbox(0.17, 0.022, 0.16, 0.006), gun, -0.27, 0.08, 0, G);
  add(C(0.01, 0.17, 10), gunD, 0.19, 0.082, 0, G).rotation.x = Math.PI/2; for(const s of [-1,1]) A(rbox(0.04, 0.022, 0.016, 0.004), gunD, -0.165, 0.075, 0.09*s, G);
  for(const s of [-1,1]){
    A(rbox(0.46, 0.014, 0.008, 0.002), gun, -0.1, 0.036, 0.09*s, G); A(rbox(0.46, 0.014, 0.008, 0.002), gun, -0.1, -0.05, 0.09*s, G);
    for(const [x,y] of [[-0.35,0.055],[-0.35,-0.075],[-0.25,-0.075],[0.2,0.055],[0.2,-0.05],[-0.25,0.055],[-0.1,-0.035]]) add(C(0.0055, 0.006, 8), metal, x, y, 0.09*s, G).rotation.x = Math.PI/2;
    // charging handle: slotted rail, folding arm, knob
    A(rbox(0.26, 0.02, 0.012, 0.003), gunD, -0.2, -0.01, 0.092*s, G); A(rbox(0.03, 0.085, 0.014, 0.004), gunD, -0.29, 0.02, 0.103*s, G);
    rod(G, V(-0.29, 0.054, 0.1*s), V(-0.29, 0.054, 0.165*s), 0.0095, blk, 10);
  }
  // sights: leaf at the rear, blade at the front
  A(rbox(0.05, 0.014, 0.06, 0.003), gunD, -0.29, 0.096, 0, G); for(const s of [-1,1]) A(rbox(0.007, 0.095, 0.007, 0.0015), gunD, -0.29, 0.145, 0.023*s, G);
  A(rbox(0.008, 0.008, 0.053, 0.0015), gunD, -0.29, 0.192, 0, G); A(rbox(0.009, 0.014, 0.044, 0.002), metal, -0.29, 0.148, 0, G); add(C(0.008, 0.012, 8), metal, -0.29, 0.11, 0.034, G).rotation.x = Math.PI/2;
  A(rbox(0.024, 0.026, 0.03, 0.003), gunD, 0.215, 0.085, 0, G); A(rbox(0.014, 0.04, 0.006, 0.0015), gunD, 0.215, 0.112, 0, G);
  // front plate, short stepped barrel, flash hider
  A(rbox(0.04, 0.14, 0.15, 0.008), gun, 0.245, -0.008, 0, G); for(const s of [-1,1]) for(const y of [-0.055, 0.04]) add(C(0.007, 0.008, 8), metal, 0.268, y, 0.055*s, G).rotation.z = Math.PI/2;
  cylX(0.046, 0.26, 0.3, 0, 0, gunD, 20); cylX(0.034, 0.29, 0.5, 0, 0, gun, 20, 0.031); cylX(0.039, 0.33, 0.345, 0, 0, gunD, 20); cylX(0.039, 0.4, 0.41, 0, 0, gunD, 20);
  cylX(0.031, 0.49, 0.56, 0, 0, gunL, 20, 0.043); cylX(0.043, 0.56, 0.635, 0, 0, gunL, 20); cylX(0.0445, 0.622, 0.638, 0, 0, gunD, 20); cylX(0.026, 0.634, 0.6395, 0, 0, M(0x0c0c0c), 18);
  for(let k=0;k<6;k++){ const a = k*Math.PI/3; const m = A(rbox(0.05, 0.004, 0.013, 0.0015), blk, 0.59, 0.043*Math.cos(a), 0.043*Math.sin(a), G); m.rotation.x = a; }
  // back plate, buffer housing, thumb trigger and safety
  A(rbox(0.026, 0.15, 0.17, 0.006), gunD, -0.378, -0.008, 0, G); for(const s of [-1,1]) for(const y of [-0.066, 0.05]) add(C(0.006, 0.006, 8), metal, -0.392, y, 0.07*s, G).rotation.z = Math.PI/2;
  for(const k of [-1,1]) A(rbox(0.03, 0.018, 2*GRIP[2]+0.032, 0.004), gun, -0.396, GY+0.064*k, 0, G);
  A(rbox(0.05, 0.05, 0.05, 0.006), gun, -0.412, -0.022, 0, G); A(rbox(0.012, 0.02, 0.085, 0.004), metal, -0.428, 0.028, 0, G); for(const s of [-1,1]) A(rbox(0.014, 0.03, 0.03, 0.005), metal, -0.434, 0.028, 0.03*s, G);
  A(rbox(0.01, 0.012, 0.03, 0.003), mats.red, -0.44, -0.04, 0, G);
  // spade grips and thumb trigger
  for(const s of [-1,1]){ const gz = GRIP[2]*s;
    A(lathe([[0,-0.062],[0.013,-0.061],[0.0165,-0.05],[0.0155,-0.02],[0.017,0.0],[0.0155,0.025],[0.0165,0.05],[0.013,0.061],[0,0.062]], 14), GRIPM, GRIP[0], GY, gz, G);
    for(const k of [-1,1]){ A(rbox(0.074, 0.012, 0.022, 0.003), gun, GRIP[0]+0.03, GY+0.064*k, gz, G); add(C(0.007, 0.008, 8), metal, GRIP[0], GY+0.072*k, gz, G); }
  }

  // ---------- 40 mm belt: big can on a cradle bracket on the left, belt over the lip into the feed throat ----------
  const canM = paint(0x5a6040, sm()), canD = paint(0x474d32, sm()), yel = M(0xcaa53a, sm()), hed = M(0xb7923a, sm({roughness:0.5})), alu = M(0xa9aaa2, sm({roughness:0.45})), grn = M(0x56663a, sm());
  A(rbox(0.15, 0.09, 0.06, 0.006), gun, 0.1, 0.02, -0.112, G);                       // feed throat
  A(rbox(0.16, 0.01, 0.1, 0.003), gunD, 0.1, -0.024, -0.14, G);
  const cz = -0.29, cy = -0.12;                                                      // can centre
  for(const x of [0.03, 0.15]){ A(rbox(0.024, 0.014, 0.27, 0.004), triD, x, cy-0.105, -0.232, G); rod(G, V(x, cy-0.105, -0.1), V(x, -0.085, -0.1), 0.01, triD, 8); }
  A(rbox(0.3, 0.01, 0.16, 0.003), triD, 0.09, cy-0.098, cz, G);
  A(rbox(0.28, 0.19, 0.145, 0.007), canM, 0.09, cy, cz, G); A(rbox(0.29, 0.016, 0.155, 0.004), canD, 0.09, cy+0.09, cz, G); A(rbox(0.288, 0.012, 0.152, 0.003), canD, 0.09, cy-0.086, cz, G);
  A(rbox(0.22, 0.11, 0.006, 0.003), canD, 0.09, cy-0.005, cz-0.073, G); for(const [y, w] of [[0.025, 0.16], [0.0, 0.11], [-0.025, 0.14]]) A(rbox(w, 0.01, 0.003, 0.001), yel, 0.09, cy+y, cz-0.077, G);
  A(rbox(0.25, 0.02, 0.006, 0.002), team, 0.09, cy+0.062, cz-0.074, G);
  for(const s of [-1,1]){ A(rbox(0.01, 0.07, 0.045, 0.003), gunD, 0.09+0.143*s, cy+0.05, cz, G); const h = A(new THREE.TorusGeometry(0.03, 0.004, 6, 12, Math.PI), metal, 0.09+0.145*s, cy-0.02, cz, G); h.rotation.set(0, Math.PI/2, 0); }
  A(rbox(0.27, 0.004, 0.13, 0.001), blk, 0.09, cy+0.099, cz, G);
  const lid = A(rbox(0.29, 0.15, 0.012, 0.004), canD, 0.09, cy+0.165, cz-0.088, G); lid.rotation.x = -0.2;
  const bc = new THREE.CatmullRomCurve3([V(0, cy+0.07, cz+0.0), V(0, cy+0.135, cz+0.005), V(0, 0.056, cz+0.045), V(0, 0.054, cz+0.1), V(0, 0.026, -0.14), V(0, 0.02, -0.09)]);
  const nR = Math.round(bc.getLength()/0.044);
  function round40(g){ add(C(0.0205, 0.05, 14), alu, -0.03, 0, 0, g).rotation.z = Math.PI/2; add(C(0.0215, 0.006, 14), alu, -0.054, 0, 0, g).rotation.z = Math.PI/2;
    add(C(0.0195, 0.03, 14), grn, 0.01, 0, 0, g).rotation.z = Math.PI/2; add(lathe([[0,0],[0.0195,0],[0.018,0.014],[0.012,0.026],[0.005,0.031],[0,0.0315]], 14), hed, 0.025, 0, 0, g).rotation.z = -Math.PI/2; }
  for(let i=0;i<=nR;i++){ const p = bc.getPointAt(i/nR), t = bc.getTangentAt(i/nR), g = new THREE.Group(); G.add(g); g.position.set(0.1, p.y, p.z); g.rotation.x = Math.atan2(-t.y, t.z); round40(g);
    A(rbox(0.012, 0.03, 0.05, 0.004), gunD, -0.034, 0, 0.004, g); }
  // spare can on the ground at the right of the tripod
  { const g = new THREE.Group(); T.add(g); g.position.set(0.02, 0, 0.32); g.rotation.y = -0.2;
    A(rbox(0.3, 0.19, 0.15, 0.007), canM, 0, 0.095, 0, g); A(rbox(0.31, 0.024, 0.16, 0.006), canD, 0, 0.196, 0, g); A(rbox(0.306, 0.012, 0.156, 0.003), canD, 0, 0.012, 0, g);
    for(const s of [-1,1]){ A(rbox(0.23, 0.1, 0.006, 0.003), canD, 0, 0.095, 0.075*s, g); for(const [y, w] of [[0.12, 0.16], [0.095, 0.11], [0.07, 0.14]]) A(rbox(w, 0.01, 0.003, 0.001), yel, 0, y, 0.079*s, g);
      A(rbox(0.01, 0.07, 0.045, 0.003), gunD, 0.152*s, 0.16, 0, g); }
    A(new THREE.TorusGeometry(0.045, 0.005, 6, 14, Math.PI), metal, 0, 0.205, 0, g).scale.set(1.2, 0.6, 1); }

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.16,1.1], spine:[1.16,1.08], chest:[1.16,1.05], neck:[0.95,0.92], clavicle:[1.15,1.45],
    upperarm:[1.12,1.12], forearm:[1.08,1.08], thigh:[1.2,1.2], shin:[1.12,1.12], foot:[1.0,1.02], toes:[1.0,1.02]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.24*sstep(0.08, 0.235, y) - 0.10*sstep(0.27, 0.30, y);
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
