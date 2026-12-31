// Gurkha rifleman: British multi-terrain camouflage, tan-olive plate vest, L85A3 bullpup rifle, the wide felt terai hat worn tilted to the
// right with its chin strap, and a curved kukri in a dark sheath across the back of the belt. Same jointed base figure as the other
// soldiers: a chain of THREE.Group bones, origin of each group on the real joint centre. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.215;                                          // vertical foregrip position on the rifle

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
  // body attitude: slightly bladed stance, left side forward, head looking ahead
  J.hips.rotation.set(0, -8*D, 0);
  J.spine.rotation.set(0, -4*D, -3*D);
  J.chest.rotation.set(0, -6*D, -2*D);
  J.neck.rotation.set(0, 8*D, 4*D);
  J.head.rotation.set(0, 10*D, -2*D);
  J.l_clavicle.rotation.set(0, -16*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // legs: feet planted (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.10, 0.095, -0.13), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.075, 0.095, 0.145), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -24*D, 0));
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
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(VFGX, -0.086, 0), V(0.0, 1, 0), -34*D, -1, V(0.006, -0.073, 0.031));
  // desired rifle: butt in the right shoulder pocket, muzzle low and to the left
  const B = J.chest.localToWorld(V(0.136, 0.08, 0.112));
  const qR = qEuler(6*D, 32*D, -30*D, 'YZX');
  const org = B.clone().sub(V(-0.330, -0.040, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.15, -0.8, 1.2), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.05, -0.8, -1.3), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'gb-gurkha', name:'Gurkha Rifleman', nation:'United Kingdom',
  role:'Gurkha rifleman with L85A3 and kukri (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);


  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // multi-terrain camo: soft, mostly horizontal smears of green, brown and pale sand over a khaki base (own pattern)
  function mtp(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, rx, ry, al]) => { g.fillStyle = c; g.globalAlpha = al;
      for(let k=0;k<count;k++){ let cx = r()*n, cy = r()*n; const lobes = 3 + Math.floor(r()*4);
        for(let j=0;j<lobes;j++){ const ex = rx*(0.4+r()*0.8), ey = ry*(0.4+r()*0.8), a = (r()-0.5)*0.7;
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(cx+ox, cy+oy, ex, ey, a, 0, Math.PI*2); g.fill(); }
          cx += (r()-0.5)*rx*1.7; cy += (r()-0.5)*ry*1.6; } } });
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = mtp(4, '#7d7650', [['#68734b', 20, 26, 12, 0.85], ['#4f5b38', 13, 20, 8, 0.9], ['#5e472f', 14, 17, 4.5, 0.95], ['#a39770', 13, 13, 3.5, 0.9]], '#6f6b46');
  const cover = uni, vest = mtp(11, '#706b47', [['#525d38', 20, 26, 12, 0.85], ['#3d482d', 15, 20, 8, 0.9], ['#4a3825', 14, 17, 4.5, 0.95], ['#90865f', 11, 12, 3, 0.9]], '#63603d');   // jacket and trousers, pack cloth
  const felt = paint(0x6f6648, sm({roughness:0.97, side:THREE.DoubleSide})), feltD = paint(0x544c35, sm({roughness:0.97})), pugg = paint(0x8a8059, sm({roughness:0.95})), leather = paint(0x2a201a, sm({roughness:0.6})), brassM = M(0x8a7440, sm({roughness:0.4}));
  const fde = paint(0x7f7153, sm()), tanM = paint(0x8c8160, sm());
  const coy = paint(0x5f583d, sm()), coyD = paint(0x4c4731, sm()), web = paint(0x565038, sm());   // tan-olive vest and pouches
  const od = paint(0x4a4c33, sm()), scarf = paint(0x5d6040, sm()), scarfD = paint(0x4b4f35, sm());
  const skin = paint(0xcf9c76, sm({roughness:0.78})), skinD = paint(0xa87353, sm()), brow = M(0x1f1916, sm());
  const glove = paint(0x3a392e, sm()), gloveD = paint(0x26261f, sm());
  const bootM = paint(0x4a3a2b, sm()), bootD = paint(0x372b20, sm()), sole = M(0x1f1c19, sm()), lace = M(0x2c261f, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const poly = M(0x2b2c2b, sm({roughness:0.75})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15}));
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
  const isCamo = m => m === uni || m === cover || m === vest;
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

  // trouser belt with buckle, folded dump pouch behind the left hip
  // trouser belt with buckle
  A(lathe([[0.178,-0.028],[0.189,-0.026],[0.189,0.012],[0.178,0.014]], 24).scale(0.7, 1, 1), coyD, -0.004, 0, 0, H);
  A(rbox(0.01, 0.034, 0.046, 0.004), blk, 0.133, -0.007, 0.0, H);

  // kukri: forward-curved sheath in dark leather lying across the back of the belt, brass tip, two small knives' pocket, wooden grip to his right hand
  { const KU = new THREE.Group(); KU.name = 'kukri'; H.add(KU); KU.position.set(-0.158, 0.040, 0.045);
    KU.rotation.set(0, -Math.PI/2, 0.10, 'YZX');                                         // local x runs to his right, y up, z backwards from him
    const mid = [[0.075,0.0],[0.02,0.004],[-0.05,0.002],[-0.10,-0.012],[-0.15,-0.040],[-0.195,-0.078],[-0.225,-0.112]], hw = [0.021,0.024,0.029,0.036,0.038,0.026,0.006];
    const nrm = i => { const a = mid[Math.max(0,i-1)], b = mid[Math.min(mid.length-1,i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]); return [-(b[1]-a[1])/l, (b[0]-a[0])/l]; };
    const out = (k, f=1) => mid.slice(k).map(([x,y], i) => { const n = nrm(i+k); return [x + n[0]*hw[i+k]*f, y + n[1]*hw[i+k]*f]; }).concat(mid.slice(k).map(([x,y], i) => { const n = nrm(i+k); return [x - n[0]*hw[i+k]*f, y - n[1]*hw[i+k]*f]; }).reverse());
    extrude(out(0), 0.026, leather, 0, KU, 0.006); extrude(out(5, 1.12), 0.030, brassM, 0, KU, 0.004); extrude(out(0, 0.55).slice(1, -1), 0.030, feltD, 0, KU, 0.003);
    for(const [x, y, a, h] of [[0.066,0.0,0,0.050],[-0.040,0.002,0.05,0.064]]) A(rbox(0.018, h, 0.034, 0.003), bootD, x, y, 0, KU).rotation.z = a;          // frog loops
    for(const x of [0.046, -0.020]) A(rbox(0.016, 0.070, 0.008, 0.002), leather, x, 0.018, 0.012, KU);
    // grip: steel bolster, waisted wood with a ring, flared butt plate; two little by-knives behind it
    add(C(0.0145, 0.014, 12), brassM, 0.083, 0, 0, KU).rotation.z = Math.PI/2; const grip = add(lathe([[0.012,0],[0.0135,0.02],[0.0165,0.045],[0.0145,0.07],[0.019,0.098],[0.019,0.104],[0,0.105]], 14), paint(0x5b3d26, sm({roughness:0.55})), 0.088, 0, 0, KU); grip.rotation.z = -Math.PI/2; grip.scale.set(1.15, 1, 0.8);
    add(new THREE.TorusGeometry(0.0165, 0.002, 6, 14), blk, 0.133, 0, 0, KU).rotation.y = Math.PI/2; add(C(0.021, 0.004, 14), brassM, 0.194, 0, 0, KU).rotation.z = Math.PI/2;
    for(const k of [-1,1]) add(C(0.005, 0.05, 8), blk, 0.092, 0.020*k + 0.006, 0.010, KU).rotation.z = Math.PI/2; }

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

  // ---------- plate vest: tan-olive panels, webbing rows, padded shoulders and a soft neck collar ----------
  const FA = [0.116, 0.176], FO = [0.158, 0.192];                // front panel inner/outer ellipse (x,z)
  const BA = [0.116, 0.176], BO = [0.150, 0.190];
  plate(crescent(FA[0], FA[1], FO[0], FO[1], -50, 50, 14), -0.12, 0.15, coy, CH, 0.008);
  plate(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.145, 0.205, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.12, 0.17, coy, CH, 0.008);
  plate(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){ // cummerbund
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    plate(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.1, -0.066, 0.026]) plate(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.02, web, CH, 0.002); // webbing rows
    // one slim team-colour stripe along the side
    plate(crescent(0.127, 0.189, 0.133, 0.196, s > 0 ? 66 : -118, s > 0 ? 118 : -66, 10), -0.016, 0.006, team, CH, 0.002);
    // wide shoulder yoke, square pad and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.8);
    A(ell(0.072, 0.017, 0.038, 14, 8), coyD, -0.01, 0.282, 0.104*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.012, 0.024, 0.036, 0.004), blk, 0.147, 0.18, 0.1*s, CH).rotation.z = -0.3;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  for(const y of [0.012, 0.046, 0.08, 0.114]) plate(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  for(const y of [-0.10, -0.066, 0.12]) plate(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 136, 224, 12), y, y+0.02, web, CH, 0.002);
  A(lathe([[0.098,0.22],[0.106,0.232],[0.104,0.262],[0.094,0.276],[0.086,0.27],[0.09,0.24]], 22).scale(0.92, 1, 1.05), coy, -0.006, 0, 0, CH);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  const onF = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), FO[0], FO[1], th, y, out);     // front panel
  const onS = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), 0.128, 0.19, th, y, out);      // cummerbund
  const onB = (geo, mat, th, y, out) => onEll(A(geo, mat, 0, 0, 0, CH), BO[0], BO[1], th, y, out);     // back panel
  const magPouch = (th, open) => {
    onF(rbox(0.046, 0.108, 0.066, 0.008), coy, th, -0.062, 0.02); onF(rbox(0.004, 0.004, 0.058, 0.0015), coyD, th, -0.092, 0.044);
    if(open){ for(const k of [0.0085, 0.031]){ onF(rbox(0.02, 0.07, 0.054, 0.004), poly, th, 0.012, k); onF(rbox(0.022, 0.009, 0.058, 0.003), gunD, th, 0.048, k); }
      onF(rbox(0.049, 0.018, 0.069, 0.004), coyD, th, -0.014, 0.02); onF(rbox(0.004, 0.07, 0.007, 0.0015), blk, th, 0.016, 0.0445); onF(rbox(0.006, 0.022, 0.018, 0.002), web, th, -0.036, 0.044); }
    else { onF(rbox(0.052, 0.036, 0.07, 0.006), coyD, th, -0.008, 0.023); onF(rbox(0.006, 0.03, 0.018, 0.002), web, th, -0.026, 0.05); onF(rbox(0.007, 0.012, 0.022, 0.002), blk, th, -0.038, 0.051); }
  };
  magPouch(-25, false); magPouch(0, true); magPouch(25, false);
  // map pouch with zip and blank patch, grenade pouches right, dressing pouch left, tourniquet on the right strap
  onF(rbox(0.026, 0.07, 0.14, 0.008), coy, 0, 0.1, 0.012); onF(rbox(0.004, 0.006, 0.12, 0.002), coyD, 0, 0.124, 0.027); onF(rbox(0.004, 0.026, 0.08, 0.002), web, 0, 0.092, 0.027);
  for(const th of [60, 73]){ onS(rbox(0.05, 0.08, 0.05, 0.01), coy, th, -0.075, 0.024); onS(rbox(0.054, 0.026, 0.054, 0.006), coyD, th, -0.034, 0.026); onS(rbox(0.006, 0.02, 0.014, 0.002), blk, th, -0.05, 0.05); }
  onS(rbox(0.05, 0.1, 0.08, 0.012), coy, -66, -0.066, 0.024); onS(rbox(0.008, 0.06, 0.026, 0.003), web, -66, -0.066, 0.05); onS(rbox(0.004, 0.014, 0.03, 0.002), mats.red, -66, -0.03, 0.0495);
  onS(rbox(0.055, 0.105, 0.09, 0.012), coy, 122, -0.06, 0.027); onS(rbox(0.059, 0.026, 0.094, 0.006), coyD, 122, -0.012, 0.028); onS(rbox(0.006, 0.022, 0.016, 0.002), blk, 122, -0.03, 0.056);
  A(rbox(0.02, 0.066, 0.028, 0.006), blk, 0.138, 0.182, 0.13, CH).rotation.z = -0.5;
  // radio on the back left with a whip aerial, cable to the push-to-talk box on the left strap
  const radio = onS(rbox(0.055, 0.12, 0.075, 0.01), coy, -126, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  for(const z of [0.016, -0.012]) add(C(0.0075, 0.016, 10), blk, 0.004, 0.106, z, rg);
  rod(rg, V(0.004, 0.1, 0.002), V(-0.02, 0.47, 0.016), 0.0032, blk, 6, 0.002); add(new THREE.SphereGeometry(0.0045, 8, 6), blk, -0.02, 0.47, 0.016, rg);
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.296, -0.116), V(0.1, 0.25, -0.112), V(0.142, 0.165, -0.105)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.145, 0.16, -0.112, CH).rotation.z = -0.4;
  // day pack in uniform cloth: lid, front pocket, side pocket, compression straps, rolled poncho strapped on top
  { const pk = new THREE.Group(); CH.add(pk); pk.position.set(-BO[0], 0.03, 0);
    A(rbox(0.1, 0.27, 0.22, 0.028), vest, -0.05, 0, 0, pk); A(rbox(0.094, 0.05, 0.21, 0.02), vest, -0.05, 0.142, 0, pk);
    A(rbox(0.036, 0.13, 0.17, 0.014), vest, -0.106, -0.05, 0, pk); A(rbox(0.006, 0.006, 0.15, 0.002), blk, -0.124, 0.006, 0, pk);
    A(rbox(0.07, 0.13, 0.03, 0.012), vest, -0.052, -0.045, 0.118, pk); A(rbox(0.074, 0.024, 0.034, 0.006), coyD, -0.052, 0.016, 0.119, pk);
    for(const s of [-1,1]){ for(const y of [-0.085, 0.07]) A(rbox(0.092, 0.016, 0.004, 0.0015), web, -0.052, y, 0.111*s, pk);
      A(rbox(0.005, 0.12, 0.018, 0.002), web, -0.101, 0.075, 0.066*s, pk); A(rbox(0.008, 0.018, 0.022, 0.002), blk, -0.103, 0.05, 0.066*s, pk); }
    const roll = add(C(0.034, 0.25, 14), od, -0.056, 0.196, 0, pk); roll.rotation.x = Math.PI/2;
    for(const s of [-1,1]){ add(C(0.022, 0.004, 12), coyD, -0.056, 0.196, 0.1255*s, pk).rotation.x = Math.PI/2; const t = add(new THREE.TorusGeometry(0.035, 0.0035, 6, 16), web, -0.056, 0.196, 0.066*s, pk); t.scale.z = 2.4; }
    A(tube([V(-0.092, 0.12, -0.05), V(-0.122, 0.09, -0.02), V(-0.127, 0.06, 0.02), V(-0.12, 0.03, 0.05)], 0.003, 14, 5), blk, 0, 0, 0, pk); }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  // sand-coloured scarf wound round the neck, tucked at the front
  for(const [y, r, t, m] of [[-0.012, 0.071, 0.14, scarf], [0.01, 0.0725, -0.1, scarfD], [0.031, 0.069, 0.1, scarf], [0.049, 0.064, -0.05, scarf]]) A(new THREE.TorusGeometry(r, 0.0125, 7, 20), m, 0.002, y, 0, NK).rotation.set(Math.PI/2 + t*0.5, t, 0);
  A(ell(0.026, 0.034, 0.05, 12, 8), scarf, 0.066, -0.012, 0.008, NK).rotation.z = 0.25; A(ell(0.02, 0.026, 0.03, 10, 8), scarfD, 0.072, -0.028, -0.02, NK);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.024, 0.019, 0.022, 12, 8), skin, 0.06, 0.056, 0.043*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.0075, 0.0065, 0.0125, 12, 8), M(0xe0d8c8, sm({roughness:0.4})), 0.0965, 0.081, 0.031*s, HD);
    A(ell(0.004, 0.0052, 0.0052, 10, 8), M(0x4a3b28, sm({roughness:0.3})), 0.1015, 0.081, 0.030*s, HD);
    A(ell(0.0022, 0.0026, 0.0026, 8, 6), blk, 0.1045, 0.081, 0.030*s, HD);
    A(ell(0.0085, 0.0048, 0.015, 10, 6), skinD, 0.097, 0.0885, 0.031*s, HD).rotation.x = -0.08*s;    // upper lid
    A(ell(0.0075, 0.003, 0.013, 10, 6), skinD, 0.096, 0.0735, 0.031*s, HD);
    A(rbox(0.009, 0.006, 0.031, 0.002), brow, 0.1035, 0.1, 0.03*s, HD).rotation.x = -0.14*s;         // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), skinD, 0.092, 0.017, 0, HD);                  // mouth
  // ---------- terai hat: stiff felt, wide curved brim, crown pinched front to back, pleated band, tilted to his right ----------
  const HT = new THREE.Group(); HT.name = 'hat'; HD.add(HT); HT.position.set(0.004, 0.138, 0.004); HT.rotation.set(0.20, 0, 0.035);
  const HRX = 0.110, HRZ = 0.092, BRIM = 0.112;
  // crown profile: k = ring scale, y = height; a trough along x and two dimples at the front corners
  const crown = (k, y, ph) => { const x = HRX*k*Math.cos(ph), z = HRZ*k*Math.sin(ph), top = Math.min(1, Math.max(0, (y-0.05)/0.055));
    return V(x, y - top*0.030*Math.exp(-Math.pow(z/0.026, 2)) - top*0.010*Math.max(0, Math.cos(ph))*k, z*(1 - top*0.16*Math.exp(-Math.pow((x-0.075)/0.045, 2)))); };
  // brim: curves up at both sides, dips a little in front and behind, rolled lip at the edge
  const brim = (v, ph) => { const u = Math.max(0, v), c = Math.cos(ph), q = Math.sin(ph); return V((HRX+v*BRIM*1.04)*c, 0.030*Math.pow(u,1.7)*q*q - 0.016*Math.pow(u,1.4)*c*c, (HRZ+v*BRIM)*q); };
  { const N = 48, ring = f => Array.from({length:N}, (_, j) => f(j/N*Math.PI*2));
    const surf = (rows, mat) => { const pos = [], idx = []; rows.forEach(rw => rw.forEach(p => pos.push(p.x, p.y, p.z)));
      for(let i=0;i<rows.length-1;i++) for(let j=0;j<N;j++){ const a = i*N+j, b = i*N+(j+1)%N, c = a+N, d = b+N; idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(cuv(g), mat, 0, 0, 0, HT); };
    surf([[1.0,-0.004],[1.0,0.03],[0.99,0.06],[0.96,0.085],[0.90,0.100],[0.78,0.107],[0.55,0.108],[0.3,0.108],[0.02,0.108]].map(([k,y]) => ring(ph => crown(k, y, ph))), felt);
    surf([1.0, 0.75, 0.5, 0.25, -0.06].map(u => ring(ph => brim(u, ph).add(V(0, 0.0025, 0)))), felt); surf([1.0, 0.66, 0.33, -0.10].map(u => ring(ph => brim(u, ph).add(V(0, -0.0025, 0)))), felt);
    add(tube(ring(ph => brim(1, ph)), 0.0042, 80, 6, true), feltD, 0, 0, 0, HT); add(tube(ring(ph => brim(0.93, ph).add(V(0, 0.003, 0))), 0.0016, 80, 4, true), feltD, 0, 0, 0, HT);
    // pleated cloth band in folds, one slim fold in the team colour, small dark buckle tab without a badge
    [[0.008,pugg],[0.016,pugg],[0.024,team],[0.032,pugg],[0.040,pugg]].forEach(([y, m], i) => add(tube(ring(ph => crown(1.028, y, ph)), m === team ? 0.0062 : 0.0056, 64, 6, true), m, 0, 0, 0, HT));
    A(rbox(0.030, 0.044, 0.008, 0.003), feltD, 0.0, 0.026, -HRZ*1.09, HT);
    for(const s of [-1,1]) for(const x of [0.03, -0.03]) add(C(0.0035, 0.004, 8), brassM, x, 0.062, HRZ*0.985*s, HT).rotation.x = Math.PI/2; }
  // chin strap: narrow brown leather from inside the brim to the point of the jaw, with its buckle on the left cheek
  for(const s of [-1,1]) strapPath(HD, [V(0.018, 0.150, 0.090*s), V(0.026, 0.085, 0.088*s), V(0.040, 0.030, 0.074*s), V(0.066, -0.018, 0.046*s), V(0.082, -0.030, 0.0)], 0.011, 0.0035, leather, V(0.01, 0.06, 0));
  A(rbox(0.014, 0.016, 0.006, 0.002), brassM, 0.032, 0.056, -0.086, HD); A(rbox(0.009, 0.012, 0.022, 0.003), leather, 0.086, -0.028, 0, HD);
  // cropped sides below the hat
  for(const s of [-1,1]) A(ell(0.030, 0.030, 0.006, 10, 8), brow, -0.022, 0.112, 0.074*s, HD);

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
    // knee pad: tan-olive shell with a dark cap
    A(rbox(0.02, 0.135, 0.098, 0.012), coyD, 0.05, -0.035, 0, SH);
    A(ell(0.026, 0.07, 0.049, 16, 10), coy, 0.062, -0.034, 0, SH);
    A(ell(0.014, 0.034, 0.034, 12, 8), blk, 0.078, -0.028, 0, SH);
    for(const y of [-0.075, -0.062]) A(rbox(0.008, 0.004, 0.056, 0.0015), blk, 0.0795 - (y+0.075)*-0.3, y, 0, SH);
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
  // L85A3 (bullpup: magazine behind the grip), 0.785 m long, parented to the right hand via 'rifle'
  // =====================================================================
  const R = J.rifle, rz = m => { m.rotation.z = Math.PI/2; return m; }, rx = m => { m.rotation.x = Math.PI/2; return m; };
  extrude([[-0.332,0.030],[-0.10,0.034],[0.098,0.034],[0.104,0.028],[0.104,-0.022],[0.07,-0.046],[-0.03,-0.050],[-0.165,-0.050],[-0.235,-0.058],[-0.275,-0.088],[-0.332,-0.098]], 0.044, fde, 0, R, 0.006);   // body
  extrude([[-0.30,0.012],[-0.02,0.016],[-0.02,-0.012],[-0.30,-0.012]], 0.049, fde, 0, R, 0.003);          // receiver rib line
  A(rbox(0.014, 0.134, 0.046, 0.005), rub, -0.336, -0.034, 0, R);                                       // butt plate
  for(let i=0;i<5;i++) A(rbox(0.003, 0.004, 0.047, 0.001), gunD, -0.3435, -0.08+i*0.022, 0, R);
  A(rbox(0.15, 0.024, 0.047, 0.006), od, -0.215, 0.026, 0, R);                                          // cheek piece
  A(rbox(0.052, 0.02, 0.012, 0.003), gunD, -0.10, 0.004, 0.0235, R);                                    // ejection port
  A(rbox(0.09, 0.005, 0.003, 0.001), gunD, -0.03, 0.020, 0.0245, R);                                    // cocking slot
  rx(add(C(0.0055, 0.02, 8), gunD, -0.005, 0.020, 0.030, R)); add(new THREE.SphereGeometry(0.008, 8, 6), gunD, -0.005, 0.020, 0.040, R);
  for(const x of [-0.26, -0.03, 0.085]) rx(add(C(0.004, 0.052, 8), metal, x, -0.022, 0, R));
  A(rbox(0.018, 0.006, 0.006, 0.0015), gunD, -0.05, -0.03, -0.024, R); rx(add(C(0.006, 0.05, 10), gunD, -0.145, -0.03, 0, R));
  // magazine well and curved polymer magazine
  A(rbox(0.078, 0.032, 0.036, 0.004), fde, -0.105, -0.058, 0, R);
  extrude([[-0.136,-0.06],[-0.074,-0.06],[-0.069,-0.11],[-0.058,-0.16],[-0.042,-0.205],[-0.102,-0.222],[-0.119,-0.17],[-0.130,-0.115]], 0.026, blk, 0, R, 0.004);
  A(rbox(0.068, 0.012, 0.031, 0.004), blk, -0.071, -0.216, 0, R).rotation.z = 0.27;
  for(const k of [0,1,2]) A(rbox(0.045, 0.004, 0.0285, 0.0015), gun, -0.098+k*0.008, -0.11-k*0.028, 0, R).rotation.z = 0.22;
  // pistol grip, trigger and guard
  extrude([[0.018,-0.044],[0.066,-0.044],[0.056,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.004,-0.12],[0.012,-0.08]], 0.030, blk, 0, R, 0.005);
  A(rbox(0.066, 0.006, 0.012, 0.002), fde, 0.086, -0.084, 0, R); A(rbox(0.006, 0.05, 0.012, 0.002), fde, 0.117, -0.062, 0, R).rotation.z = -0.15;
  A(rbox(0.03, 0.02, 0.03, 0.003), fde, 0.103, -0.034, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), gunD, 0.078, -0.060, 0, R).rotation.z = 0.2;
  // free-float handguard with full top rail, side slots, vertical grip
  { const hg = add(new THREE.CylinderGeometry(0.0285, 0.0285, 0.25, 8), fde, 0.225, 0.004, 0, R); hg.rotation.set(Math.PI/8, 0, Math.PI/2); }
  A(rbox(0.42, 0.010, 0.021, 0.002), gun, 0.14, 0.036, 0, R);
  for(let i=0;i<26;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, -0.06 + i*0.0160, 0.042, 0, R);
  for(const s of [-1,1]) for(let i=0;i<5;i++) A(rbox(0.026, 0.009, 0.003, 0.001), gunD, 0.135 + i*0.045, 0.004, 0.0268*s, R);
  A(rbox(0.12, 0.008, 0.02, 0.002), gun, VFGX, -0.026, 0, R); A(rbox(0.04, 0.012, 0.024, 0.003), blk, VFGX, -0.034, 0, R);
  A(lathe([[0,-0.14],[0.014,-0.139],[0.017,-0.132],[0.0155,-0.1],[0.016,-0.06],[0.016,-0.038],[0,-0.037]], 14), blk, VFGX, 0, 0, R);
  // barrel, gas block, flash hider
  rz(add(C(0.0088, 0.09, 10), gun, 0.385, 0.004, 0, R)); A(rbox(0.024, 0.026, 0.02, 0.003), gun, 0.36, 0.012, 0, R);
  rz(add(C(0.0125, 0.05, 12), gunD, 0.425, 0.004, 0, R));
  for(let i=0;i<4;i++){ const a = i*Math.PI/2 + 0.4; A(rbox(0.03, 0.004, 0.004, 0.001), metal, 0.43, 0.004+Math.sin(a)*0.012, Math.cos(a)*0.012, R); }
  // combat sight: prismatic 4x body, rubber eyepiece, small reflex sight on top
  A(rbox(0.075, 0.012, 0.03, 0.003), gunD, 0.0, 0.047, 0, R); A(rbox(0.06, 0.02, 0.022, 0.004), fde, 0.0, 0.060, 0, R);
  A(rbox(0.09, 0.036, 0.038, 0.008), fde, 0.0, 0.082, 0, R);
  rz(add(cyl(0.024, 0.019, 0.045, 16), fde, 0.06, 0.082, 0, R)).rotation.z = -Math.PI/2; rz(add(C(0.0245, 0.01, 16), blk, 0.083, 0.082, 0, R)); rz(add(C(0.020, 0.002, 14), glassM, 0.0885, 0.082, 0, R));
  rz(add(C(0.0185, 0.045, 14), rub, -0.06, 0.082, 0, R)); rz(add(C(0.015, 0.002, 14), glassM, -0.083, 0.082, 0, R));
  rx(add(C(0.009, 0.05, 10), gunD, 0.0, 0.082, 0, R));
  A(rbox(0.034, 0.008, 0.026, 0.002), gunD, 0.0, 0.103, 0, R); A(rbox(0.006, 0.026, 0.028, 0.003), gunD, 0.012, 0.117, 0, R); A(rbox(0.002, 0.018, 0.020, 0.001), glassM, 0.0085, 0.118, 0, R);
  // laser module on the top rail, light on the right, sling loops
  A(rbox(0.07, 0.03, 0.05, 0.005), tanM, 0.285, 0.056, 0, R); for(const z of [-0.013, 0.013]) rz(add(C(0.007, 0.004, 10), glassM, 0.321, 0.058, z, R));
  rz(add(C(0.0125, 0.08, 12), blk, 0.29, 0.004, 0.041, R)); rz(add(C(0.0155, 0.02, 14), blk, 0.335, 0.004, 0.041, R)); rz(add(C(0.013, 0.002, 12), M(0xe8e4d0, {roughness:0.3}), 0.346, 0.004, 0.041, R));
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.15, 0.0, -0.034, R); A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, -0.27, -0.03, -0.029, R);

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
  // SLING: body loop over left shoulder / under right arm (chest), short straps on the rifle
  // =====================================================================
  const sc = V(0.0, 0.12, 0);
  const sl0 = [V(0.168, 0.15, -0.075), V(0.12, 0.25, -0.1), V(0.0, 0.31, -0.112), V(-0.12, 0.262, -0.1), V(-0.19, 0.19, -0.06), V(-0.214, 0.1, 0.0), V(-0.205, 0.035, 0.08), V(-0.145, 0.03, 0.162), V(0.0, 0.02, 0.205), V(0.1, 0.03, 0.18)];
  const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
  strapPath(CH, sl, 0.032, 0.004, od, sc);
  const ladder = A(rbox(0.012, 0.03, 0.04, 0.003), blk, 0, 0, 0, CH); ladder.position.copy(sl[0]).add(V(0.006, 0, 0)); ladder.rotation.set(-0.45, 0, -0.55);
  root.updateMatrixWorld(true);
  const frontW = CH.localToWorld(sl[0].clone()), rearW = CH.localToWorld(sl[sl.length-1].clone());
  const fL = toL(R, frontW), rL = toL(R, rearW);
  strap(R, V(0.15, -0.008, -0.036), fL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  strap(R, V(-0.27, -0.036, -0.030), rL, 0.03, 0.004, od, V(0, 0, -1), 0.02);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, 0.15, -0.012, -0.036, R);
  A(rbox(0.02, 0.012, 0.034, 0.003), blk, -0.27, -0.04, -0.030, R);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
