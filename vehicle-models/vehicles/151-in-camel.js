// Indian desert border trooper (camel corps, on foot) — same jointed base body as the US Marine, in a sand tunic,
// jodhpurs and riding boots with a tall striped turban, handlebar moustache, bandolier and INSAS rifle. +X front, +Y up, +Z right.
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
  joint('hips', null, 0, 0.94, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.012, 0.112, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, 0.196*s);   // set outboard so the bulked torso never swallows the arm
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
  // body attitude: easy stance, weight on the right leg, chest open, looking out across the sand
  J.hips.rotation.set(2*D, -10*D, 0);
  J.spine.rotation.set(-1*D, 3*D, 1*D);
  J.chest.rotation.set(-1*D, 3*D, 1*D);
  J.neck.rotation.set(0, 6*D, 0);
  J.head.rotation.set(0, 10*D, -2*D);
  J.l_clavicle.rotation.set(10*D, -6*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.16, 0.095, -0.19), V(1, 0, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.06, 0.095, 0.13), V(1, 0, 0.4), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 20*D, 0)); setWQ(J.r_foot, qEuler(0, -28*D, 0));
  root.updateMatrixWorld(true);
  // right hand on the pistol grip; left hand flat, shading the eyes
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6,4], middle:[76,88], ring:[80,88], pinky:[84,86]} : {index:[4,8], middle:[6,9], ring:[8,10], pinky:[10,12]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : -2)*D, 0, (s > 0 ? 34 : 10)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 34 : 4)*D, 0, 0);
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
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -20*D, 1, V(-0.004, -0.072, -0.031));
  // rifle: butt resting on the right hip, muzzle up and forward
  const qR = qEuler(0, -16*D, 56*D, 'YZX');
  const org = J.chest.localToWorld(V(0.235, -0.10, 0.315)).sub(V(0.028, -0.108, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-1, -0.35, 0.75), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  // left hand: palm down in front of the turban's lower edge, fingers across the brow (built in head space)
  { const Y = V(-0.22, -0.16, -0.95).normalize(), Z = V(0.12, -1, 0.1); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(V(0.172, 0.128, -0.05).addScaledVector(Y, 0.052));
    J.head.matrixWorld.clone().multiply(m).decompose(rp, rq, sc); }
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.25, -0.75, -1.0), LUA, LFA, 1);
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
  id:'in-camel', nation:'India', name:'Indian Camel Corps Trooper',
  role:'Desert border trooper on foot with INSAS rifle (jointed)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // desert pattern: wind-drawn streaks of brown and dry green on sand
  function duneCamo(seed, base, cols){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, len, th]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, f = r()*6; const L = len*(0.6+r()*0.8), T = th*(0.6+r()*0.8);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath();
          for(let i=0;i<=20;i++){ const u = i/20, x = cx + (u-0.5)*L + ox, y = cy + Math.sin(u*5+f)*T*0.8 - Math.sin(u*Math.PI)*T*(0.6+0.4*Math.sin(u*17+f)) + oy; g[i?'lineTo':'moveTo'](x, y); }
          for(let i=20;i>=0;i--){ const u = i/20, x = cx + (u-0.5)*L + ox, y = cy + Math.sin(u*5+f)*T*0.8 + Math.sin(u*Math.PI)*T*(0.6+0.4*Math.cos(u*13+f)) + oy; g.lineTo(x, y); }
          g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [base]; return m;
  }
  const uni = duneCamo(6, '#c2a673', [['#8d6f45', 22, 70, 9], ['#7b7a4c', 12, 56, 8], ['#d8c295', 14, 60, 6]]);
  const cover = uni;
  const kh = paint(0xb3966a, sm()), khD = paint(0x8f7550, sm()), khL = paint(0xcbb084, sm());
  const lea = paint(0x7a4524, sm({roughness:0.55})), leaD = paint(0x50301c, sm({roughness:0.55})), web = paint(0x6f6242, sm());
  const saf = paint(0xe07a1c, sm()), mar = paint(0x9c2430, sm()), crm = paint(0xecd9ae, sm()), gold = M(0xd9a83a, sm({roughness:0.4}));
  const skin = paint(0x8a5636, sm({roughness:0.78})), skinD = paint(0x6b4028, sm()), nail = paint(0xb07f62, sm()), brow = M(0x1d1815, sm()), greyH = M(0x6a635c, sm());
  const eyeW = M(0xe9e2d6, sm({roughness:0.4})), iris = M(0x2a1a10, sm({roughness:0.3}));
  const bootM = lea, bootD = leaD, sole = M(0x2a211b, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x37393a, sm({roughness:0.5})), gunD = M(0x212324, sm({roughness:0.6}));
  const furn = paint(0xa35a2c, sm({roughness:0.6})), furnD = paint(0x743d1c, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x8a8d8e, sm({roughness:0.4})), brass = mats.brass;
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

  // ===================== TUNIC =====================
  const H = J.hips, SP = J.spine, CH = J.chest;
  A(ell(0.112, 0.108, 0.162, 20, 14), kh, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), kh, 0.0, -0.085, 0, H);
  // flared skirts with folds
  const skirt = (() => { const nP = 48, ys = [[0.09,0.142],[0.04,0.154],[-0.02,0.172],[-0.09,0.192],[-0.16,0.208],[-0.215,0.219],[-0.225,0.218],[-0.222,0.205]], pos = [], idx = [];
    ys.forEach(([y, r], i) => { for(let j=0;j<=nP;j++){ const a = j/nP*Math.PI*2, f = 1 + 0.028*Math.max(0, i-1)/5*Math.cos(a*9), q = r*f; pos.push(q*0.76*Math.cos(a), y, q*Math.sin(a)); } });
    for(let i=0;i<ys.length-1;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, q = a+1, c = a+nP+1, d = c+1; idx.push(a, q, c, q, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g);
    const um = uni.clone(); um.side = THREE.DoubleSide; um.userData = uni.userData; return add(g, um, 0, 0, 0, H); })();
  const waist = A(lathe([[0,-0.135],[0.158,-0.13],[0.156,-0.06],[0.152,0.02],[0.153,0.1],[0.157,0.2],[0,0.205]], 24).scale(0.72, 1, 1), uni, 0, 0, 0, SP);
  const torso = A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.172,0.07],[0.175,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.68, 1, 1), uni, 0, 0, 0, CH);
  const collar = A(lathe([[0.062,0.25],[0.069,0.26],[0.071,0.31],[0.066,0.316],[0.06,0.31]], 20), khD, -0.002, 0, 0, CH);
  for(const s of [-1,1]) A(rbox(0.006, 0.022, 0.026, 0.002), mar, 0.068, 0.29, 0.024*s, CH).rotation.y = -0.35*s;     // collar tabs

  // ===================== NECK, FACE =====================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.06,-0.035],[0.056,0.02],[0.054,0.07],[0.055,0.11],[0,0.125]], 18).scale(0.98, 1, 1), skin, 0, 0, 0, NK);
  A(ell(0.096, 0.112, 0.077, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.07, 0.078, 0.06, 20, 14), skin, 0.024, 0.03, 0, HD);
  A(ell(0.024, 0.021, 0.026, 12, 8), skin, 0.079, -0.018, 0, HD);
  A(ell(0.03, 0.013, 0.058, 14, 8), skin, 0.079, 0.106, 0, HD);                                   // brow ridge
  { const nb = A(cyl(0.009, 0.0145, 0.056, 8), skin, 0.106, 0.072, 0, HD); nb.rotation.z = 0.32; nb.scale.set(1.1, 1, 0.9); }   // straight nose
  A(ell(0.0135, 0.0105, 0.0125, 12, 8), skin, 0.115, 0.047, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.009, 0.008, 0.008, 8, 6), skin, 0.107, 0.045, 0.011*s, HD);
    A(ell(0.026, 0.04, 0.02, 16, 10), skin, 0.06, 0.044, 0.035*s, HD);                             // lean cheek plane
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.078*s, HD); A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.085*s, HD);
    A(new THREE.TorusGeometry(0.0065, 0.0018, 6, 12), gold, 0.0, 0.041, 0.081*s, HD);               // gold ear ring
    A(ell(0.008, 0.0085, 0.0145, 12, 8), eyeW, 0.09, 0.084, 0.031*s, HD);
    A(ell(0.0035, 0.0062, 0.0062, 10, 8), iris, 0.0968, 0.084, 0.031*s, HD);
    const ul = A(ell(0.0095, 0.0052, 0.0165, 12, 6), skinD, 0.0905, 0.0912, 0.031*s, HD); ul.rotation.x = 0.1*s;
    A(ell(0.0085, 0.004, 0.015, 12, 6), skin, 0.0905, 0.0762, 0.031*s, HD);
    const eb = A(ell(0.0085, 0.0052, 0.02, 10, 6), brow, 0.1, 0.1035, 0.032*s, HD); eb.rotation.x = 0.16*s; eb.rotation.y = 0.3*s;
    // sideburn and the long moustache: thick roll sweeping out and curling up at the tips
    A(rbox(0.026, 0.042, 0.006, 0.002), brow, 0.018, 0.058, 0.0745*s, HD).rotation.y = -0.1*s;
    const c = new THREE.CatmullRomCurve3([V(0.112,0.034,0.002*s), V(0.108,0.028,0.02*s), V(0.095,0.022,0.045*s), V(0.08,0.026,0.072*s), V(0.069,0.044,0.094*s), V(0.066,0.068,0.1*s), V(0.07,0.08,0.09*s)]).getPoints(16);
    const rr = i => { const u = i/16; return 0.0125*Math.pow(1-u, 0.75) + 0.0022; };
    for(let i=0;i<16;i++){ rod(HD, c[i], c[i+1], rr(i), brow, 8, rr(i+1)); A(ell(rr(i+1), rr(i+1), rr(i+1), 8, 6), brow, c[i+1].x, c[i+1].y, c[i+1].z, HD); }
  }
  A(rbox(0.008, 0.0065, 0.03, 0.003), skinD, 0.095, 0.009, 0, HD);
  A(ell(0.007, 0.005, 0.017, 10, 6), skinD, 0.094, 0.003, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI*0.42, Math.PI*0.84, 0.35*Math.PI, 0.38*Math.PI).scale(0.099, 0.115, 0.08), brow, 0.008, 0.088, 0, HD);

  // ===================== TALL TURBAN: wound cloth, fan crest, tail =====================
  const tu = new THREE.Group(); HD.add(tu); tu.position.set(-0.004, 0.112, 0); tu.rotation.z = 0.14;
  A(lathe([[0,0.0],[0.098,0.0],[0.108,0.02],[0.113,0.06],[0.112,0.11],[0.104,0.15],[0.086,0.185],[0.055,0.208],[0,0.216]], 28).scale(1.05, 1, 0.94), saf, 0, 0, 0, tu);
  const wind = (y, r, w, tilt, dir, mat, bulge=0.012) => { const n = 40, pts = [];           // one flattened, tilted turn of cloth
    const pos = [], idx = []; for(let i=0;i<=n;i++){ const a = i/n*Math.PI*2, cy = y + tilt*Math.cos(a - dir);
      for(let k=0;k<8;k++){ const b2 = k/8*Math.PI*2, q = r + bulge*Math.cos(b2); pos.push(q*1.05*Math.cos(a), cy + w*Math.sin(b2), q*0.94*Math.sin(a)); } }
    for(let i=0;i<n;i++) for(let k=0;k<8;k++){ const a = i*8+k, q = i*8+(k+1)%8, c = a+8, d = q+8; idx.push(a, q, c, q, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g); return add(g, mat, 0, 0, 0, tu); };
  wind(0.014, 0.103, 0.017, 0.004, 0, saf); wind(0.04, 0.109, 0.017, 0.012, 1.1, mar); wind(0.047, 0.110, 0.015, 0.014, -1.1, crm);
  wind(0.074, 0.1115, 0.021, 0.004, 0, team, 0.0165);                                         // team-colour turn
  wind(0.1, 0.109, 0.016, 0.014, 1.0, saf); wind(0.106, 0.1085, 0.016, 0.015, -1.0, mar); wind(0.13, 0.103, 0.015, 0.014, 1.2, crm);
  wind(0.138, 0.101, 0.015, 0.013, -1.2, saf); wind(0.162, 0.089, 0.014, 0.01, 0.9, mar); wind(0.18, 0.076, 0.012, 0.008, -0.9, saf);
  wind(0.197, 0.056, 0.01, 0.004, 0, crm, 0.011);
  // pleated fan standing out of the top, held by a brooch
  { const fan = new THREE.Group(); tu.add(fan); fan.position.set(0.012, 0.165, -0.035); fan.rotation.set(-0.22, 0.35, 0);
    const n = 12; for(let i=0;i<n;i++){ const a = (-52 + 104*i/(n-1))*D, h = 0.15 - 0.018*Math.abs(i-(n-1)/2)/3;
      const pl = new THREE.Group(); fan.add(pl); pl.rotation.x = a;
      const f = A(cyl(0.021, 0.006, h, 4), i%2 ? saf : mar, 0, h/2, 0, pl); f.scale.set(0.35, 1, 1); f.rotation.y = 0.0; 
      const t = A(cyl(0.0225, 0.021, 0.014, 4), i%2 ? gold : crm, 0, h, 0, pl); t.scale.set(0.38, 1, 1); }
    A(ell(0.016, 0.02, 0.022, 12, 8), saf, 0, 0.004, 0, fan); }
  { const bp = V(0.129, 0.074, -0.0); const d = A(C(0.017, 0.008, 16), brass, bp.x, bp.y, bp.z, tu); d.rotation.z = Math.PI/2; const e = A(C(0.009, 0.006, 12), mar, bp.x+0.005, bp.y, 0, tu); e.rotation.z = Math.PI/2; }

  // ===================== ARMS: rolled cuffs, epaulettes, bare hands =====================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);
    A(ell(0.056, 0.07, 0.054, 16, 12), uni, 0, -0.035, 0.006*s, UA);
    A(capsule(LUA, 0.051, 0.043, 16, [[0.054,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    onLimb(A(rbox(0.012, 0.085, 0.065, 0.004), uni, 0, 0, 0, UA), s, 30, -0.1, 0.053); onLimb(A(rbox(0.014, 0.026, 0.07, 0.004), khD, 0, 0, 0, UA), s, 30, -0.062, 0.055);
    A(new THREE.CylinderGeometry(0.057, 0.057, 0.036, 18).scale(1, 1, 0.96), team, 0, -0.19, 0, UA);
    limbSeam(UA, s, -60, [[-0.04, 0.051], [-0.12, 0.053], [-0.26, 0.045]]);
    A(capsule(LFA, 0.044, 0.034, 16, [[0.047,-0.06],[0.041,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(lathe([[0.036,-0.25],[0.042,-0.248],[0.044,-0.2],[0.042,-0.186],[0.036,-0.185]], 16), khD, 0, 0, 0, FAr);
    onLimb(A(C(0.005, 0.005, 8), brass, 0, 0, 0, FAr), s, -30, -0.225, 0.045).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.18, 0.04]]);
    // hand
    A(cyl(0.031, 0.03, 0.05, 14).scale(1, 1, 0.78), skin, 0, 0.012, 0, HA);
    A(rbox(0.078, 0.09, 0.027, 0.012), skin, 0, -0.052, 0, HA);
    A(ell(0.019, 0.03, 0.015, 10, 8), skin, 0.026, -0.036, -0.009*s, HA); A(ell(0.014, 0.032, 0.012, 10, 8), skin, -0.026, -0.05, -0.008*s, HA);
    for(const f of Object.keys(FING)){ const [fx, fy, l1, l2, r] = FING[f];
      A(ell(0.0085, 0.008, 0.005, 8, 6), skin, fx, fy, 0.011*s, HA);
      A(capsule(l1, r, r*0.95, 10), skin, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.95, r*0.8, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.05, 0.0095, 0.002, 0.0008), nail, 0, -l2 - r*0.1, r*0.74*s, J[p+f+'2']); }
    A(capsule(0.04, 0.0118, 0.011, 10), skin, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.0108, 0.009, 10), skin, 0, 0, 0, J[p+'thumb2']);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0335, 0.0335, 0.016, 16).scale(1, 1, 0.82), leaD, 0, 0.014, 0, HA); A(C(0.014, 0.008, 14), metal, 0, 0.014, -0.028, HA).rotation.x = Math.PI/2; A(C(0.0115, 0.002, 14), crm, 0, 0.014, -0.0325, HA).rotation.x = Math.PI/2; }
    else A(new THREE.TorusGeometry(0.031, 0.003, 6, 18).scale(1, 0.84, 1), metal, 0, 0.018, 0, HA).rotation.x = Math.PI/2;      // steel bangle
  }

  // ===================== LEGS: jodhpurs, tall riding boots, spurs =====================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.058, 18, [[0.092,-0.09],[0.086,-0.22],[0.068,-0.34]]).scale(1, 1, 0.93), kh, 0, 0, 0, TH);
    { const f = A(ell(0.066, 0.16, 0.052, 16, 12), kh, -0.006, -0.17, 0.05*s, TH); f.rotation.x = -0.06*s; }                    // jodhpur flare
    limbSeam(TH, s, 0, [[-0.05, 0.096], [-0.15, 0.1], [-0.26, 0.09], [-0.34, 0.066]], 0.012, 0.005, mar);                       // outseam piping
    A(ell(0.026, 0.13, 0.03, 12, 8), khD, -0.03, -0.3, -0.045*s, TH);                                                            // inner-knee riding patch
    A(capsule(0.2, 0.059, 0.048, 16, [[0.058,-0.08]]).scale(1, 1, 0.95), kh, 0, 0, 0, SH);
    A(ell(0.02, 0.05, 0.045, 12, 8), khD, 0.045, -0.005, 0, SH);
    // boot shaft
    A(lathe([[0,-0.41],[0.047,-0.405],[0.046,-0.36],[0.05,-0.29],[0.058,-0.21],[0.062,-0.14],[0.063,-0.085],[0.06,-0.078],[0,-0.077]], 20).scale(1.12, 1, 1), bootM, -0.003, 0, 0, SH);
    A(lathe([[0.061,-0.112],[0.0655,-0.108],[0.0655,-0.08],[0.061,-0.074]], 20).scale(1.12, 1, 1), bootD, -0.003, 0, 0, SH);
    A(rbox(0.012, 0.045, 0.05, 0.005), bootM, 0.066, -0.066, 0, SH);
    for(const y of [-0.15, -0.36]){ const r = y < -0.3 ? 0.0495 : 0.0645; A(new THREE.CylinderGeometry(r, r, 0.014, 18).scale(1.12, 1, 1), bootD, -0.003, y, 0, SH); onLimb(A(rbox(0.008, 0.022, 0.02, 0.003), brass, 0, 0, 0, SH), s, 10, y, r+0.002); }
    A(rbox(0.006, 0.27, 0.007, 0.002), bootD, -0.064, -0.23, 0, SH).rotation.z = 0.05;
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    // instep strap and spur
    { const i = A(ell(0.05, 0.028, 0.04, 14, 8), bootM, 0.045, 0.002, 0, FT); i.rotation.z = -0.5; }
    for(const k of [-1,1]) strap(FT, V(-0.066, -0.03, 0.036*k), V(0.05, 0.012, 0.04*k), 0.012, 0.004, bootD, V(0, 0, k), 0.008);
    strap(FT, V(0.052, 0.018, -0.042), V(0.052, 0.018, 0.042), 0.022, 0.005, bootD, V(0.5, 1, 0), 0.006);
    rod(FT, V(-0.07,-0.028,0), V(-0.115,-0.022,0), 0.0045, metal, 8); A(C(0.012, 0.003, 8), metal, -0.12, -0.022, 0, FT).rotation.x = Math.PI/2;
    A(rbox(0.012, 0.012, 0.078, 0.003), metal, -0.07, -0.029, 0, FT);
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

  // ===================== INSAS RIFLE (brown furniture), on the 'rifle' joint =====================
  const R = J.rifle, AX = Math.PI/2;
  const xrod = (x0, x1, y, z, r, mat, n=12, r2) => rod(R, V(x0, y, z), V(x1, y, z), r, mat, n, r2);
  extrude([[-0.02,-0.04],[0.235,-0.04],[0.245,-0.03],[0.245,0.016],[-0.02,0.016]], 0.03, gun, 0, R, 0.004);                       // receiver
  extrude([[-0.02,0.012],[0.2,0.012],[0.2,0.032],[0.18,0.04],[-0.005,0.04],[-0.02,0.03]], 0.028, gunD, 0, R, 0.007);              // top cover
  for(let i=0;i<4;i++) A(rbox(0.005, 0.03, 0.03, 0.002), gun, 0.03 + i*0.042, 0.027, 0, R);
  A(rbox(0.07, 0.016, 0.004, 0.0015), gunD, 0.12, 0.006, 0.016, R); { rod(R, V(0.15,0.008,-0.012), V(0.15,0.012,-0.04), 0.005, metal, 8); A(ell(0.007,0.007,0.008,8,6), blk, 0.15, 0.012, -0.042, R); }
  A(rbox(0.072, 0.005, 0.003, 0.001), metal, 0.05, -0.016, -0.0165, R).rotation.z = 0.12;                                        // selector
  for(const x of [0.0, 0.09, 0.225]) A(C(0.0035, 0.033, 8), metal, x, -0.028, 0, R).rotation.x = AX;
  extrude([[0.016,-0.036],[0.062,-0.036],[0.056,-0.075],[0.04,-0.162],[-0.004,-0.166],[0.004,-0.12],[0.01,-0.08]], 0.031, furn, 0, R, 0.006);
  for(const s of [-1,1]) for(const y of [-0.09, -0.11, -0.13]) A(rbox(0.026, 0.004, 0.003, 0.001), furnD, 0.026 + (y+0.11)*0.2, y, 0.0165*s, R);
  A(rbox(0.064, 0.005, 0.012, 0.002), gun, 0.09, -0.078, 0, R); A(rbox(0.005, 0.042, 0.012, 0.002), gun, 0.12, -0.058, 0, R); A(rbox(0.005, 0.03, 0.006, 0.0015), gunD, 0.078, -0.054, 0, R).rotation.z = 0.25;
  { const m = [[0.142,-0.035],[0.2,-0.035],[0.207,-0.085],[0.222,-0.135],[0.246,-0.182],[0.192,-0.202],[0.168,-0.152],[0.15,-0.095]]; extrude(m, 0.024, furnD, 0, R, 0.004);     // curved magazine
    for(const s of [-1,1]) for(const [x,y,a] of [[0.178,-0.085,0.13],[0.191,-0.125,0.32],[0.207,-0.162,0.44]]) A(rbox(0.05, 0.004, 0.003, 0.001), furn, x, y, 0.0125*s, R).rotation.z = a;
    A(rbox(0.066, 0.009, 0.029, 0.003), gunD, 0.22, -0.193, 0, R).rotation.z = 0.36; A(rbox(0.02, 0.02, 0.02, 0.003), gunD, 0.133, -0.045, 0, R); }
  // fixed stock with a straight comb
  extrude([[-0.015,0.03],[-0.08,0.022],[-0.28,0.014],[-0.292,0.004],[-0.292,-0.112],[-0.278,-0.12],[-0.19,-0.082],[-0.1,-0.045],[-0.015,-0.038]], 0.036, furn, 0, R, 0.008);
  A(rbox(0.014, 0.134, 0.039, 0.005), rub, -0.297, -0.053, 0, R); A(rbox(0.014, 0.066, 0.035, 0.004), gun, -0.018, -0.004, 0, R);
  for(const s of [-1,1]) extrude([[-0.13,-0.016],[-0.25,-0.016],[-0.25,-0.076],[-0.2,-0.06]], 0.004, furnD, 0.0165*s, R, 0.001);
  A(new THREE.TorusGeometry(0.01, 0.0025, 6, 10), metal, -0.21, -0.096, 0, R);
  // handguard, gas tube, carrying handle, barrel, sights
  extrude([[0.242,-0.034],[0.42,-0.027],[0.432,-0.02],[0.432,0.012],[0.242,0.014]], 0.044, furn, 0, R, 0.009);
  for(const s of [-1,1]) for(let i=0;i<8;i++) A(rbox(0.006, 0.03, 0.004, 0.0015), furnD, 0.262 + i*0.02, -0.009, 0.0225*s, R);
  extrude([[0.245,0.014],[0.4,0.014],[0.4,0.032],[0.255,0.036]], 0.03, furnD, 0, R, 0.006);
  xrod(0.4, 0.475, 0.024, 0, 0.0085, gun); A(rbox(0.024, 0.04, 0.02, 0.003), gun, 0.474, 0.012, 0, R);
  { const h = A(tube([V(0.262,0.03,-0.012), V(0.264,0.068,-0.014), V(0.3,0.078,-0.014), V(0.345,0.078,-0.014), V(0.372,0.066,-0.014), V(0.374,0.03,-0.012)], 0.005, 24, 6), gunD, 0, 0, 0, R); xrod(0.288, 0.35, 0.078, -0.014, 0.0085, furn); }
  xrod(0.42, 0.6, 0, 0, 0.0088, gun); xrod(0.6, 0.668, 0, 0, 0.0115, gunD); for(let i=0;i<3;i++) xrod(0.617 + i*0.016, 0.621 + i*0.016, 0, 0, 0.0128, gun);
  xrod(0.545, 0.551, 0, 0, 0.0125, gun); xrod(0.565, 0.571, 0, 0, 0.0125, gun);
  A(rbox(0.018, 0.034, 0.014, 0.003), gun, 0.528, 0.02, 0, R); for(const s of [-1,1]) A(rbox(0.014, 0.022, 0.003, 0.001), gun, 0.528, 0.045, 0.008*s, R); A(rbox(0.003, 0.016, 0.003, 0.001), gunD, 0.528, 0.042, 0, R);
  A(rbox(0.05, 0.012, 0.02, 0.003), gun, 0.21, 0.034, 0, R); A(rbox(0.006, 0.016, 0.018, 0.002), gunD, 0.194, 0.045, 0, R);
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.455, -0.012, 0, R);
  // sling hanging in a loose curve
  { const c = new THREE.CatmullRomCurve3([V(0.455,-0.02,0), V(0.42,-0.075,0.004), V(0.33,-0.17,0.008), V(0.24,-0.25,0.01), V(0.12,-0.27,0.01), V(-0.03,-0.235,0.008), V(-0.15,-0.16,0.004), V(-0.21,-0.104,0)]).getPoints(20);
    for(let i=0;i<20;i++) strap(R, c[i], c[i+1], 0.024, 0.004, web, V(0.3,-1,0), 0.004); }
  // team-colour cloth tied round the stock wrist
  A(rbox(0.03, 0.058, 0.041, 0.005), team, -0.075, -0.006, 0, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.2,1.14], spine:[1.18,1.12], chest:[1.24,1.17], neck:[1.12,1.12], clavicle:[1.2,1.5],
    upperarm:[1.16,1.16], forearm:[1.12,1.12], thigh:[1.14,1.14], shin:[1.14,1.14], foot:[1.05,1.08], toes:[1.05,1.08]};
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

  // ---------- helpers that work on the finished (bulked) body: ray-cast on to the surface ----------
  const rc = new THREE.Raycaster();
  // hit the listed meshes along dir (parent space) towards centre c; returns {p, n} in parent space
  function surf(parent, targets, c, dir){
    const o = parent.localToWorld(c.clone().addScaledVector(dir, 1)), e = parent.localToWorld(c.clone());
    rc.set(o, e.sub(o).normalize()); const h = rc.intersectObjects(targets, false)[0];
    if(!h) return {p:c.clone().addScaledVector(dir, 0.15), n:dir.clone()};
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), q = new THREE.Quaternion(); parent.getWorldQuaternion(q);
    return {p:parent.worldToLocal(h.point.clone()), n:n.applyQuaternion(q.invert())};
  }
  // put a part flat on the surface at angle th (0 = front, 90 = his right) and height y; local X = outward
  function stick(parent, targets, geo, mat, th, y, out, roll=0){
    const dir = V(Math.cos(th*D), 0, Math.sin(th*D)), s = surf(parent, targets, V(0, y, 0), dir);
    const X = s.n.clone().lerp(dir, 0.3).normalize(), Z = new THREE.Vector3().crossVectors(X, V(0,1,0)).normalize(), Y = new THREE.Vector3().crossVectors(Z, X);
    const m = A(geo, mat, 0, 0, 0, parent); m.position.copy(s.p).addScaledVector(X, out);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0), roll)); return m;
  }
  // smooth path through guide points, pulled on to the surface; returns [{p, n}]
  function hug(parent, targets, guide, n, out, axisY){
    return new THREE.CatmullRomCurve3(guide).getPoints(n).map(g => { const c = V(0, axisY === undefined ? g.y : axisY, 0);
      const s = surf(parent, targets, c, g.clone().sub(c).normalize()); s.p.addScaledVector(g.clone().sub(c).normalize(), out); return s; });
  }
  function ribbon(parent, path, w, t, mat){ for(let i=0;i<path.length-1;i++) strap(parent, path[i].p, path[i+1].p, w, t, mat, path[i].n.clone().add(path[i+1].n), w*0.12); }

  // ===================== KIT ON THE FINISHED BODY =====================
  const bodyT = [torso, collar]; [J.l_clavicle, J.r_clavicle].forEach(c => c.children.forEach(m => { if(m.isMesh && m.material === uni) bodyT.push(m); }));
  const midT = [waist, skirt], hipT = [skirt];
  // placket, brass buttons, pleated chest pockets
  for(let i=0;i<9;i++) stick(CH, bodyT, rbox(0.008, 0.036, 0.034, 0.002), khD, 0, -0.08 + i*0.034, 0.003);
  for(let i=0;i<5;i++) stick(CH, bodyT, C(0.008, 0.007, 12), brass, 0, -0.03 + i*0.062, 0.01).rotateZ(Math.PI/2);
  for(const s of [-1,1]){ stick(CH, bodyT, rbox(0.014, 0.092, 0.084, 0.005), uni, 32*s, 0.085, 0.009); stick(CH, bodyT, rbox(0.014, 0.03, 0.09, 0.004), khD, 32*s, 0.126, 0.015);
    stick(CH, bodyT, C(0.006, 0.006, 10), brass, 32*s, 0.12, 0.024).rotateZ(Math.PI/2); stick(CH, bodyT, rbox(0.006, 0.086, 0.014, 0.002), khD, 32*s, 0.07, 0.016);
    stick(H, hipT, rbox(0.016, 0.1, 0.1, 0.005), uni, 58*s, -0.12, 0.006); stick(H, hipT, rbox(0.014, 0.032, 0.106, 0.004), khD, 58*s, -0.072, 0.012); }
  for(const s of [-1,1]){ const p = [0.125, 0.155, 0.185, 0.215, 0.24].map(z => { const q = surf(CH, bodyT, V(-0.012, 0.1, z*s), V(0,1,0)); q.p.y += 0.004; return q; });   // epaulettes
    ribbon(CH, p, 0.052, 0.009, khD); strap(CH, p[3].p.clone().add(V(0,0.003,0)), p[4].p.clone().add(V(0,0.003,0)), 0.055, 0.01, mar, p[3].n); A(C(0.007, 0.01, 10), brass, p[0].p.x, p[0].p.y+0.007, p[0].p.z + 0.006*s, CH); }
  // sash (maroon) with leather belt over it, brass plate, hanging sash ends
  const girdle = (y, h, t, mat, out) => { const p = []; for(let i=0;i<=30;i++){ const a = i/30*Math.PI*2, d = V(Math.cos(a), 0, Math.sin(a)), q = surf(SP, midT, V(0, y, 0), d); q.p.addScaledVector(d, out); q.n = d; p.push(q); } ribbon(SP, p, h, t, mat); };
  girdle(-0.03, 0.11, 0.016, mar, 0.009); girdle(0.022, 0.012, 0.016, gold, 0.013); girdle(-0.082, 0.012, 0.016, gold, 0.013); girdle(-0.03, 0.048, 0.01, lea, 0.019);
  stick(SP, midT, rbox(0.012, 0.056, 0.07, 0.005), brass, 0, -0.03, 0.027); stick(SP, midT, C(0.018, 0.006, 14), gold, 0, -0.03, 0.035).rotateZ(Math.PI/2);
  for(const [th, L] of [[-24, 0.2], [-33, 0.16]]){ const a = surf(H, hipT, V(0,0.0,0), V(Math.cos(th*D),0,Math.sin(th*D))), n0 = 4, pts = [];
    for(let i=0;i<=n0;i++){ const y = 0.03 - L*i/n0, q = surf(H, hipT, V(0,y,0), V(Math.cos(th*D),0,Math.sin(th*D))); q.p.addScaledVector(q.n, 0.007); pts.push(q); }
    ribbon(H, pts, 0.05, 0.006, mar); const e = pts[n0]; strap(H, e.p, e.p.clone().add(V(0.002,-0.022,0)), 0.052, 0.007, gold, e.n); }
  // INSAS magazine pouches at the left front, leather holster-style utility pouch at the back
  for(const th of [-58, -80]){ stick(SP, midT, rbox(0.046, 0.14, 0.07, 0.008), lea, th, -0.075, 0.034); stick(SP, midT, rbox(0.052, 0.048, 0.076, 0.006), leaD, th, -0.022, 0.036); stick(SP, midT, rbox(0.006, 0.05, 0.014, 0.002), lea, th, -0.05, 0.063); stick(SP, midT, C(0.006, 0.005, 10), brass, th, -0.066, 0.066).rotateZ(Math.PI/2); }
  stick(SP, midT, rbox(0.05, 0.09, 0.12, 0.01), lea, 146, -0.05, 0.032); stick(SP, midT, rbox(0.056, 0.038, 0.126, 0.006), leaD, 146, -0.016, 0.034); stick(SP, midT, C(0.006, 0.005, 10), brass, 146, -0.04, 0.064).rotateZ(Math.PI/2);
  // felt-covered water bottle on the left hip, behind the pouches
  { const w = stick(SP, midT, C(0.066, 0.05, 20), khL, -112, -0.12, 0.034); w.rotateZ(Math.PI/2); const w2 = stick(SP, midT, C(0.068, 0.014, 20), leaD, -112, -0.12, 0.034); w2.rotateZ(Math.PI/2);
    stick(SP, midT, C(0.013, 0.03, 12), metal, -112, -0.044, 0.034); stick(SP, midT, C(0.016, 0.018, 12), leaD, -112, -0.028, 0.034); }
  // striped camel blanket rolled across the small of the back, two leather straps
  { const g = new THREE.Group(), q = surf(SP, midT, V(0,0.08,0), V(-1,0,0)); SP.add(g); g.position.copy(q.p).add(V(-0.062, 0, 0));
    const cols = [mar, crm, saf, crm, mar, khL, mar, khL, mar, crm, saf, crm, mar]; let z = -0.18; const w = 0.36/cols.length;
    cols.forEach((m, i) => { A(C(0.066 + (i%2)*0.0015, w + 0.001, 18), m, 0, 0, z + w/2, g).rotation.x = AX; z += w; });
    for(const s of [-1,1]){ A(new THREE.TorusGeometry(0.036, 0.007, 6, 18), saf, 0, 0, 0.18*s, g); A(C(0.014, 0.006, 10), mar, 0, 0, 0.181*s, g).rotation.x = AX;
      A(new THREE.CylinderGeometry(0.0705, 0.0705, 0.02, 18), leaD, 0, 0, 0.1*s, g).rotation.x = AX; A(rbox(0.012, 0.028, 0.026, 0.003), brass, -0.07, 0.01, 0.1*s, g);
      strap(g, V(0.03, -0.055, 0.1*s), V(0.052, -0.12, 0.1*s), 0.02, 0.006, leaD, V(-1,0,0), 0.02);
      for(let k=0;k<5;k++) rod(g, V(0.0, -0.06, (0.17 - k*0.012)*s), V(-0.004, -0.1, (0.171 - k*0.012)*s), 0.0025, crm, 5); } }
  // bandolier: broad leather belt from the left shoulder to the right hip, brass rounds in loops
  { const g = [V(0.13,-0.10,0.16), V(0.17,-0.02,0.1), V(0.18,0.08,0.01), V(0.15,0.18,-0.075), V(0.05,0.28,-0.12), V(-0.06,0.27,-0.115), V(-0.15,0.16,-0.05), V(-0.17,0.04,0.04), V(-0.12,-0.07,0.14), V(0.0,-0.11,0.21), V(0.13,-0.10,0.16)];
    const p = hug(CH, bodyT.concat([waist]), g, 48, 0.014, 0.06); for(const q of p) q.n.copy(q.p).sub(V(0, 0.06, 0)).normalize();
    for(let i=1;i<48;i++) p[i].n.add(p[i-1].n).normalize(); ribbon(CH, p, 0.06, 0.009, lea);
    let acc = 0; for(let i=1;i<40;i++){ const a = p[i], d = p[i+1].p.clone().sub(p[i-1].p).normalize(); acc += p[i].p.distanceTo(p[i-1].p); if(acc < 0.0225 || a.p.y > 0.2 && a.p.x < 0.1 && a.p.x > -0.08) continue; acc = 0;
      const side = new THREE.Vector3().crossVectors(d, a.n).normalize(); if(side.y < 0) side.negate(); const c = a.p.clone().addScaledVector(a.n, 0.0115), L = (u) => c.clone().addScaledVector(side, u);
      rod(CH, L(-0.034), L(0.022), 0.0068, brass, 8); rod(CH, L(0.022), L(0.043), 0.005, mats.steel, 8, 0.0012); rod(CH, L(-0.02), L(0.004), 0.0088, leaD, 8); }
    const b0 = p[1]; const bk = A(rbox(0.05, 0.012, 0.07, 0.003), brass, 0, 0, 0, CH); bk.position.copy(p[22].p).addScaledVector(p[22].n, 0.006); bk.quaternion.setFromUnitVectors(V(0,1,0), p[22].n); }
  // whistle cord from the right epaulette to the pocket
  { const p = hug(CH, bodyT, [V(0.02,0.27,0.15), V(0.12,0.22,0.12), V(0.16,0.17,0.07), V(0.16,0.13,0.085)], 10, 0.008, 0.08); A(tube(p.map(q => q.p), 0.0042, 24, 6), crm, 0, 0, 0, CH); }
  // turban tail: from the back of the turban down between the shoulder blades
  root.updateMatrixWorld(true);
  { const a = [V(-0.112,0.17,0.01), V(-0.125,0.12,0.015), V(-0.12,0.04,0.02), V(-0.125,-0.04,0.022)].map(v => toL(CH, HD.localToWorld(v)));
    const q = [0.23, 0.17, 0.11, 0.06].map((y, i) => surf(CH, bodyT, V(0, y, 0.02), V(-1, 0, 0.02)).p.add(V(-0.03 - (i===0 ? 0.01 : 0), 0, 0)));
    const c = new THREE.CatmullRomCurve3(a.concat(q)).getPoints(16); for(let i=0;i<16;i++) for(let k=-1;k<=1;k++){ const w = 0.024 + 0.0004*i, o1 = V(0.006*Math.abs(k), 0, k*w); strap(CH, c[i].clone().add(o1), c[i+1].clone().add(o1), w*1.06, 0.006, k ? saf : mar, V(-1, 0, 0.25*k), 0.004); }
    A(rbox(0.012, 0.018, 0.092, 0.003), gold, c[16].x+0.003, c[16].y-0.006, c[16].z, CH); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
