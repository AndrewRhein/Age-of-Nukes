// US Army M2HB gunner — seated behind a .50 calibre Browning on its M3 tripod, elbows over his thighs, both hands on
// the spade grips. Same jointed base body as the rifleman; the gun hangs on its own 'tripod' > 'rifle' joints.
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
const TRX = 0.93, PINY = 0.445, BORE = 0.085, GUNEL = 0, GTILT = 0, GRIP = [-0.478, 0.077, 0.068], HBETA = 24, POLE = [-0.25, -0.62, 1.3];
const REAR = [-0.50, 0.30], FRONTX = 0.50, BARX = -0.29, TETOP = 0.004, TRICOL = 0x4b5136, TRICOLD = 0x3b402b;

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
  // body attitude: sitting on the ground, back rounded forward over the gun, eyes along the sights
  J.hips.position.set(0.0, 0.152, 0);
  J.hips.rotation.set(0, 0, 6*D);
  J.spine.rotation.set(0, 0, -17*D);
  J.chest.rotation.set(0, 0, -14*D);
  J.neck.rotation.set(0, 0, -4*D);
  J.head.rotation.set(2*D, 0, 17*D);
  J.l_clavicle.rotation.set(0, -14*D, 0);
  J.r_clavicle.rotation.set(0, 14*D, 0);
  // legs: knees up and splayed outside the rear tripod legs, boots flat
  ik2(J.l_thigh, J.l_shin, V(0.585, 0.095, -0.50), V(0.1, 1, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(0.50, 0.095, 0.52), V(0.1, 1, 0.35), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 22*D, 0)); setWQ(J.r_foot, qEuler(0, -34*D, 0));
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
  id:'us-m2', nation:'United States', name:'US M2 .50 Cal Gunner',
  role:'Heavy machine gunner: seated behind an M2HB on an M3 tripod',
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
  // soft-edged woodland/arid blotch pattern: broad horizontal smears, then small dark and pale flecks
  function smear(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, len, th, al]) => { g.fillStyle = c; g.globalAlpha = al;
      for(let k=0;k<count;k++){ let x = r()*n, y = r()*n; const L = len*(0.6+r()*0.8), st = Math.ceil(L/3), dy = (r()-0.5)*0.9;
        for(let j=0;j<st;j++){ const w = th*(0.35 + Math.sin((j+0.5)/st*Math.PI)*0.8)*(0.8+r()*0.4); x += 3; y += dy + (r()-0.5)*1.6;
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(x+ox, y+oy, 3.4, w, 0, 0, 7); g.fill(); } } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const SM = [['#6f7450', 26, 60, 11, 0.8], ['#aa9b76', 16, 46, 7, 0.75], ['#59603f', 15, 46, 7, 0.85], ['#6a5138', 14, 34, 3.6, 0.9], ['#3d3426', 14, 20, 2.0, 0.95], ['#c4b795', 12, 16, 1.8, 0.9]];
  const uni = smear(5, '#8c8561', SM, '#87805c');
  const cover = smear(23, '#8c8561', SM, '#87805c');
  const coy = paint(0x86704f, sm()), coyD = paint(0x6d5b41, sm()), web = paint(0x77654b, sm());
  const tanM = paint(0x9c8763, sm()), od = paint(0x56583e, sm());
  const skin = paint(0x7a4f36, sm({roughness:0.78})), skinD = paint(0x5e3a28, sm()), brow = M(0x17110e, sm());
  const glove = paint(0x5b5a48, sm()), gloveD = paint(0x3a3a30, sm());
  const bootM = paint(0x8b7253, sm()), bootD = paint(0x6c573f, sm()), sole = M(0x2f2a25, sm()), lace = M(0x6a5d48, sm());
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

  // ---------- full-coverage armour vest in uniform camouflage ----------
  const FA = [0.116, 0.176], FO = [0.160, 0.194], BA = FA, BO = [0.154, 0.192];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -54, 54, 16), -0.125, 0.16, cover, CH, 0.01);
  plate(crescent(FA[0], FA[1], FO[0]-0.003, FO[1], -40, 40, 12), 0.152, 0.222, cover, CH, 0.01);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 126, 234, 16), -0.125, 0.17, cover, CH, 0.01);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 142, 218, 12), 0.165, 0.232, cover, CH, 0.01);
  for(const s of [-1,1]){
    const t0 = s > 0 ? 46 : -134, t1 = s > 0 ? 134 : -46;
    plate(crescent(0.112, 0.172, 0.134, 0.192, t0, t1, 14), -0.125, 0.05, cover, CH, 0.006);
    for(const y of [-0.1, -0.06]) plate(crescent(0.131, 0.19, 0.136, 0.196, t0+4, t1-4, 14), y, y+0.022, web, CH, 0.002);
    for(const tc of [66, 90, 114]){ const tt = s*tc; plate(crescent(0.132, 0.191, 0.138, 0.198, tt-9, tt+9, 5), -0.018, 0.024, team, CH, 0.002); }
    const st = A(new THREE.TorusGeometry(0.13, 0.013, 8, 22, Math.PI), cover, 0.0, 0.16, 0.1*s, CH); st.scale.set(1.04, 1, 2.8);
    A(ell(0.075, 0.018, 0.038, 14, 8), cover, -0.01, 0.285, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.055, 0.004), web, 0.136, 0.212, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.055, 0.004), web, -0.134, 0.214, 0.1*s, CH).rotation.z = 0.6;
  }
  for(const y of [0.02, 0.054, 0.088, 0.122]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -48, 48, 12), y, y+0.02, web, CH, 0.002);
  for(const y of [-0.1, -0.066, -0.032, 0.002, 0.036, 0.07, 0.104]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 134, 226, 12), y, y+0.02, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.034, 0.007, 6, 14, Math.PI), web, -0.152, 0.222, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  // two double magazine pouches low on the front, admin panel above
  for(const zc of [-0.05, 0.05]){ const th = Math.asin(zc/FO[1])/D;
    onEll(A(rbox(0.05, 0.1, 0.088, 0.009), coy, 0, 0, 0, CH), FO[0], FO[1], th, -0.068, 0.022);
    onEll(A(rbox(0.056, 0.036, 0.092, 0.007), coyD, 0, 0, 0, CH), FO[0], FO[1], th, -0.012, 0.025);
    for(const d of [-7, 7]){ onEll(A(rbox(0.006, 0.032, 0.018, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], th+d, -0.032, 0.052);
      onEll(add(C(0.006, 0.004, 8), blk, 0, 0, 0, CH), FO[0], FO[1], th+d, -0.044, 0.056).rotation.z = Math.PI/2; } }
  onEll(A(rbox(0.012, 0.05, 0.13, 0.004), cover, 0, 0, 0, CH), FO[0], FO[1], 0, 0.185, 0.0);
  onEll(A(rbox(0.004, 0.03, 0.055, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], 10, 0.188, 0.007);
  // shears and chemlight in the webbing
  onEll(A(rbox(0.01, 0.075, 0.014, 0.003), blk, 0, 0, 0, CH), FO[0], FO[1], 30, 0.08, 0.009);
  onEll(add(C(0.006, 0.09, 8), mats.lamp, 0, 0, 0, CH), FO[0], FO[1], -28, 0.09, 0.01);
  // medical pouch, canteen, radio on the rear quarters
  onEll(A(rbox(0.06, 0.12, 0.11, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 142, -0.055, 0.032);
  onEll(A(rbox(0.012, 0.03, 0.04, 0.004), mats.red, 0, 0, 0, CH), 0.128, 0.19, 142, 0.004, 0.032);
  const radio = onEll(A(rbox(0.06, 0.15, 0.08, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -142, -0.03, 0.032);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.044, 0.06, 0.066, 0.006), od, 0.004, 0.085, 0, rg);
  for(const z of [-0.016, 0.016]) add(C(0.008, 0.018, 10), blk, 0.004, 0.122, z, rg);
  rod(rg, V(0.004, 0.115, 0), V(-0.03, 0.42, 0.0), 0.0032, blk, 6, 0.002); add(new THREE.SphereGeometry(0.005, 8, 6), blk, -0.03, 0.42, 0, rg);
  A(tube([V(-0.12, 0.08, -0.15), V(-0.12, 0.2, -0.12), V(-0.02, 0.3, -0.115), V(0.1, 0.26, -0.11), V(0.145, 0.18, -0.1)], 0.0042, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.018, 0.045, 0.034, 0.005), blk, 0.15, 0.165, -0.1, CH).rotation.z = -0.35;
  // assault pack, flat against the back plate
  onEll(A(rbox(0.085, 0.27, 0.23, 0.026), cover, 0, 0, 0, CH), BO[0], BO[1], 180, 0.03, 0.04);
  onEll(A(rbox(0.045, 0.13, 0.17, 0.016), cover, 0, 0, 0, CH), BO[0], BO[1], 180, -0.03, 0.092);
  onEll(A(rbox(0.006, 0.006, 0.16, 0.002), coyD, 0, 0, 0, CH), BO[0], BO[1], 180, 0.015, 0.116);
  for(const z of [-0.075, 0.075]) A(rbox(0.006, 0.26, 0.02, 0.002), web, -0.238, 0.03, z, CH);
  onEll(A(rbox(0.006, 0.02, 0.22, 0.003), web, 0, 0, 0, CH), BO[0], BO[1], 180, 0.115, 0.083);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  // tan shemagh bunched round the neck
  const shm = paint(0xb7a37c, sm()), shmD = paint(0x99835d, sm());
  A(lathe([[0.05,-0.03],[0.088,-0.022],[0.098,0.0],[0.092,0.024],[0.08,0.045],[0.066,0.052],[0.05,0.05]], 18), shm, 0.006, 0, 0, NK);
  for(const [y, r, t] of [[-0.006, 0.097, 0.14], [0.018, 0.09, -0.16], [0.036, 0.081, 0.1]]){ const f = A(new THREE.TorusGeometry(r, 0.008, 6, 24), shmD, 0.006, y, 0, NK); f.rotation.set(Math.PI/2 + t, 0, 0); }
  A(ell(0.026, 0.05, 0.05, 12, 8), shm, 0.092, -0.022, 0.012, NK).rotation.x = 0.25;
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
  A(rbox(0.009, 0.009, 0.036, 0.003), skinD, 0.094, 0.012, 0, HD);                  // mouth
  for(const s of [-1,1]) A(ell(0.008, 0.008, 0.019, 10, 6), brow, 0.099, 0.028, 0.014*s, HD).rotation.x = 0.3*s;   // moustache
  // dust goggles worn down over the eyes
  const DS = {side:THREE.DoubleSide, flatShading:false};
  const gf = M(0x9a8258, DS), gl = M(0xb06a1e, Object.assign({roughness:0.12}, DS));
  add(new THREE.CylinderGeometry(0.121, 0.121, 0.062, 24, 1, true, Math.PI/2 - 50*D, 100*D), gf, 0, 0.08, 0, HD);
  add(new THREE.CylinderGeometry(0.1235, 0.1235, 0.041, 24, 1, true, Math.PI/2 - 44*D, 88*D), gl, 0, 0.081, 0, HD);
  for(const y of [0.053, 0.108]) add(new THREE.CylinderGeometry(0.125, 0.125, 0.008, 24, 1, true, Math.PI/2 - 51*D, 102*D), gf, 0, y, 0, HD);
  for(const s of [-1,1]){ A(rbox(0.02, 0.058, 0.012, 0.003), gf, 0.12*Math.cos(50*D), 0.08, 0.12*Math.sin(50*D)*s, HD).rotation.y = -0.7*s;
    A(rbox(0.05, 0.05, 0.02, 0.004), blk, 0.072, 0.08, 0.075*s, HD).rotation.y = 0.45*s; }
  // ---------- helmet (ECH with cover) ----------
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
  // bare NVG bracket, goggle strap round the shell, cat-eye tabs on the back
  const sp = hpt(0, 1.05, 1.03), sn = sp.clone().sub(hc).normalize();
  const sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sn);
  A(rbox(0.012, 0.036, 0.05, 0.005), blk, 0, 0, 0, sg); for(const z of [-0.016, 0.016]) add(C(0.0035, 0.006, 6), metal, 0.007, 0.0, z, sg).rotation.z = Math.PI/2;
  for(const s of [-1,1]){ const g0 = []; g0.push(V(0.12*Math.cos(50*D), 0.082, 0.12*Math.sin(50*D)*s));
    for(let j=0;j<=10;j++){ const ph = s*(66 + j*11.4)*D; g0.push(hpt(ph, 1.46 - 0.012*j, 1.045)); }
    for(let j=0;j<g0.length-1;j++) strap(HD, g0[j], g0[j+1], 0.024, 0.005, j % 4 === 2 ? gf : coyD, g0[j].clone().add(g0[j+1]).multiplyScalar(0.5).sub(hc), 0.008); }
  for(const s of [-1,1]){ const p = hpt(Math.PI - s*0.3, 1.2, 1.045), q = A(rbox(0.005, 0.02, 0.022, 0.002), tanM, p.x, p.y, p.z, HD); q.quaternion.setFromUnitVectors(V(1,0,0), p.clone().sub(hc).normalize()); }
  for(const [ph, th] of [[0.5,0.7],[-0.7,0.55],[2.3,0.7],[-2.2,0.8],[1.5,0.45]]){ const p = hpt(ph, th, 1.02), q = A(rbox(0.004, 0.012, 0.03, 0.0015), cover, p.x, p.y, p.z, HD); q.quaternion.setFromUnitVectors(V(1,0,0), p.clone().sub(hc).normalize()); }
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
    if(s > 0) { onLimb(A(rbox(0.022, 0.11, 0.034, 0.005), blk, 0, 0, 0, TH), s, 62, -0.2, 0.094); for(const y of [-0.165, -0.235]) A(new THREE.CylinderGeometry(0.089, 0.087, 0.018, 18).scale(1, 1, 0.95), web, 0, y, 0, TH); } // tourniquet
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    A(ell(0.016, 0.055, 0.045, 12, 8), uni, 0.05, -0.03, 0, SH);                     // reinforced knee patch
    for(const y of [0.012, -0.075]) A(rbox(0.005, 0.004, 0.07, 0.0015), uni, 0.061, y, 0, SH);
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
  // BROWNING M2HB (child of the 'rifle' joint, whose origin is the pintle pivot). Bore on y = 0 of group G.
  // =====================================================================
  const R = J.rifle, G = new THREE.Group(); G.position.set(0, BORE, 0); R.add(G);
  const GY = GRIP[1] - BORE, GRIPM = M(0x5a3d26, sm({roughness:0.7}));
  const cylX = (r, x0, x1, y, z, mat, n=16, r2) => { const m = add(C(r, x1-x0, n, r2), mat, (x0+x1)/2, y, z, G); m.rotation.z = -Math.PI/2; return m; };
  A(rbox(0.12, 0.052, 0.05, 0.005), triD, 0, -0.078, 0, G);                          // cradle block on the pintle
  for(const s of [-1,1]) A(rbox(0.09, 0.07, 0.012, 0.003), triD, 0, -0.06, 0.044*s, G);
  add(C(0.009, 0.115, 10), metal, 0.0, -0.066, 0, G).rotation.x = Math.PI/2;
  A(rbox(0.5, 0.118, 0.076, 0.005), gun, -0.155, -0.012, 0, G);                      // receiver side plates
  A(rbox(0.31, 0.03, 0.07, 0.007), gun, -0.09, 0.057, 0, G);                         // top cover
  A(rbox(0.13, 0.014, 0.05, 0.004), gunD, -0.045, 0.076, 0, G);
  A(rbox(0.15, 0.022, 0.07, 0.004), gun, -0.32, 0.05, 0, G);
  for(const s of [-1,1]){ for(const [x,y] of [[-0.38,0.03],[-0.38,-0.055],[-0.3,-0.055],[-0.22,-0.055],[-0.14,-0.055],[0.07,-0.04],[0.07,0.03],[-0.3,0.03]]) add(C(0.0048, 0.005, 8), metal, x, y, 0.039*s, G).rotation.x = Math.PI/2;
    A(rbox(0.28, 0.01, 0.006, 0.002), gunD, -0.24, 0.012, 0.039*s, G); }
  // feedway: tray, pawl arms, belt guide lips on both sides
  A(rbox(0.16, 0.012, 0.15, 0.003), gunD, -0.02, 0.012, -0.01, G);
  A(rbox(0.012, 0.05, 0.045, 0.003), gunD, 0.062, 0.03, -0.056, G); A(rbox(0.012, 0.05, 0.045, 0.003), gunD, -0.1, 0.03, -0.056, G);
  A(rbox(0.13, 0.02, 0.02, 0.003), gunD, -0.02, 0.05, 0.043, G);
  // retracting slide and charging handle, right side
  A(rbox(0.21, 0.022, 0.014, 0.003), gunD, -0.18, -0.012, 0.044, G);
  A(rbox(0.03, 0.03, 0.016, 0.003), gunD, -0.12, -0.012, 0.055, G);
  rod(G, V(-0.12, -0.012, 0.055), V(-0.12, -0.012, 0.12), 0.0085, metal, 10); rod(G, V(-0.12, -0.012, 0.085), V(-0.12, -0.012, 0.128), 0.0125, blk, 12);
  // rear leaf sight and front blade
  A(rbox(0.05, 0.012, 0.04, 0.003), gunD, -0.27, 0.066, 0, G);
  for(const s of [-1,1]) A(rbox(0.006, 0.075, 0.006, 0.0015), gunD, -0.272, 0.105, 0.017*s, G);
  A(rbox(0.007, 0.007, 0.04, 0.0015), gunD, -0.272, 0.143, 0, G); A(rbox(0.008, 0.012, 0.032, 0.002), metal, -0.272, 0.108, 0, G);
  add(C(0.007, 0.012, 8), metal, -0.272, 0.076, 0.027, G).rotation.x = Math.PI/2;
  A(rbox(0.03, 0.016, 0.03, 0.003), gunD, 0.085, 0.05, 0, G); A(rbox(0.02, 0.045, 0.005, 0.0015), gunD, 0.085, 0.076, 0, G);
  for(const s of [-1,1]) A(rbox(0.022, 0.03, 0.004, 0.001), gunD, 0.085, 0.07, 0.012*s, G);
  // trunnion, vented barrel support, heavy barrel, carrying handle
  A(rbox(0.05, 0.1, 0.082, 0.006), gun, 0.105, -0.002, 0, G);
  cylX(0.036, 0.12, 0.37, 0, 0, gun, 20); cylX(0.0385, 0.345, 0.372, 0, 0, gunD, 20); cylX(0.0385, 0.128, 0.146, 0, 0, gunD, 20);
  for(let i=0;i<5;i++) for(let k=0;k<6;k++){ const a = (k + (i%2)*0.5)*Math.PI/3, m = add(C(0.0088, 0.003, 10), blk, 0.172 + i*0.036, 0.036*Math.cos(a), 0.036*Math.sin(a), G); m.rotation.x = a; }
  cylX(0.0245, 0.36, 0.72, 0, 0, gun, 18, 0.022); cylX(0.022, 0.72, 1.12, 0, 0, gun, 18, 0.0185); cylX(0.0225, 1.115, 1.165, 0, 0, gunD, 18); cylX(0.009, 1.16, 1.167, 0, 0, blk, 10);
  cylX(0.0285, 0.405, 0.44, 0, 0, gunD, 16); rod(G, V(0.422, 0.02, 0), V(0.422, 0.062, 0.045), 0.006, gunD, 8); rod(G, V(0.38, 0.062, 0.045), V(0.49, 0.062, 0.045), 0.0125, GRIPM, 12);
  // back plate, buffer tube, butterfly trigger, bolt latch
  A(rbox(0.024, 0.125, 0.084, 0.005), gunD, -0.412, -0.008, 0, G);
  cylX(0.0215, -0.462, -0.41, -0.022, 0, gun, 16); cylX(0.017, -0.472, -0.46, -0.022, 0, gunD, 14);
  for(const k of [-1,1]) A(rbox(0.026, 0.016, 2*GRIP[2]+0.03, 0.004), gun, -0.424, GY+0.064*k, 0, G);
  A(rbox(0.012, 0.014, 0.075, 0.003), metal, -0.438, 0.034, 0, G); for(const s of [-1,1]) A(rbox(0.014, 0.028, 0.026, 0.005), metal, -0.444, 0.034, 0.024*s, G);
  // spade grips and thumb trigger
  for(const s of [-1,1]){ const gz = GRIP[2]*s;
    A(lathe([[0,-0.062],[0.013,-0.061],[0.0165,-0.05],[0.0155,-0.02],[0.017,0.0],[0.0155,0.025],[0.0165,0.05],[0.013,0.061],[0,0.062]], 14), GRIPM, GRIP[0], GY, gz, G);
    for(const k of [-1,1]){ A(rbox(0.074, 0.012, 0.022, 0.003), gun, GRIP[0]+0.03, GY+0.064*k, gz, G); add(C(0.007, 0.008, 8), metal, GRIP[0], GY+0.072*k, gz, G); }
  }

  // ---------- .50 calibre belt: steel can on the ground at his left, links up into the feedway ----------
  const copper = M(0xa8623a, sm({roughness:0.5})), brass = M(0xb08a42, sm({roughness:0.45})), canM = paint(0x4c5433, sm()), canD = paint(0x3d452a, sm()), yel = M(0xcaa53a, sm());
  function ammoCan(x, z, rot, open){ const g = new THREE.Group(); T.add(g); g.position.set(x, 0, z); g.rotation.y = rot;
    A(rbox(0.29, 0.175, 0.15, 0.007), canM, 0, 0.0875, 0, g);
    for(const s of [-1,1]){ A(rbox(0.24, 0.1, 0.006, 0.003), canD, 0, 0.08, 0.075*s, g); A(rbox(0.13, 0.012, 0.003, 0.001), yel, 0.0, 0.105, 0.079*s, g); A(rbox(0.09, 0.01, 0.003, 0.001), yel, -0.02, 0.08, 0.079*s, g); A(rbox(0.296, 0.012, 0.156, 0.003), canD, 0, s > 0 ? 0.15 : 0.012, 0, g); }
    A(rbox(0.01, 0.075, 0.05, 0.003), gunD, 0.149, 0.135, 0, g); A(rbox(0.014, 0.012, 0.06, 0.003), metal, 0.152, 0.105, 0, g);
    if(open){ const lid = A(rbox(0.298, 0.018, 0.156, 0.005), canD, 0, 0.245, -0.088, g); lid.rotation.x = -Math.PI/2 + 0.12; A(rbox(0.26, 0.004, 0.12, 0.001), blk, 0, 0.176, 0, g);
      rod(g, V(-0.12, 0.17, -0.077), V(0.12, 0.17, -0.077), 0.006, metal, 8); }
    else { A(rbox(0.298, 0.022, 0.158, 0.006), canD, 0, 0.183, 0, g); const h = A(new THREE.TorusGeometry(0.045, 0.005, 6, 14, Math.PI), metal, 0, 0.19, 0, g); h.scale.set(1.2, 0.6, 1); }
    return g; }
  ammoCan(-0.02, -0.29, 0, true); ammoCan(0.02, 0.29, 0.14, false);
  const by0 = PINY + BORE;
  const bc = new THREE.CatmullRomCurve3([V(0, 0.15, -0.29), V(0, 0.27, -0.285), V(0, by0-0.12, -0.235), V(0, by0+0.0, -0.165), V(0, by0+0.032, -0.1), V(0, by0+0.032, -0.03)]);
  const nR = Math.round(bc.getLength()/0.0245);
  for(let i=0;i<=nR;i++){ const p = bc.getPointAt(i/nR), t = bc.getTangentAt(i/nR), g = new THREE.Group(); T.add(g); g.position.set(-0.02, p.y, p.z); g.rotation.x = Math.atan2(-t.y, t.z);
    add(C(0.0102, 0.088, 10), brass, -0.022, 0, 0, g).rotation.z = Math.PI/2;
    add(cyl(0.0022, 0.0066, 0.052, 8), copper, 0.047, 0, 0, g).rotation.z = -Math.PI/2;
    A(rbox(0.03, 0.0225, 0.026, 0.004), gunD, -0.018, 0, 0.002, g);
  }

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.32,1.28], spine:[1.42,1.3], chest:[1.36,1.25], neck:[1.25,1.25], clavicle:[1.3,1.6],
    upperarm:[1.34,1.34], forearm:[1.28,1.28], thigh:[1.28,1.28], shin:[1.2,1.2], foot:[1.08,1.12], toes:[1.08,1.12]};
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

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
