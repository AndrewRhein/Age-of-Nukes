// Foreign Legion pioneer: full beard, white kepi, buff leather apron and gauntlets over field fatigues, blue sash in the team
// colour, green and red epaulettes, long felling axe held across the body in both fists. Skeleton of 61-fr-rifle.js with the same
// joint names; the axe hangs on the 'rifle' joint. Axe frame: x runs up the handle to the head, origin in the right fist,
// middle of the head at x = 0.66, top of the head at x = 0.735. Axes: +X front, +Y up, +Z his right.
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
const LGX = 0.33;                                            // left fist, metres up the axe handle from the right one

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
  // fingers: both fists closed round the axe handle
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [72, 82], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // axe frame: hand pose expressed in axe coordinates (x up the handle). wr = which way the wrist lies, in axe coordinates
  function handOnAxe(gx, wr, off){
    const X = V(1,0,0), Y = wr.clone(); Y.x = 0; Y.normalize(); const Z = new THREE.Vector3().crossVectors(X, Y);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z); m.setPosition(V(gx,0,0).sub(off.clone().applyMatrix4(m))); return m;
  }
  // the axe lies across the body: right fist low in front of the right hip, head beside the left shoulder, edge outboard
  const dx = V(0.10, 0.70, -0.71).normalize(), ey = V(0.18, -0.70, -0.70); ey.sub(dx.clone().multiplyScalar(ey.dot(dx))).normalize();
  const RW = new THREE.Matrix4().makeBasis(dx, ey, new THREE.Vector3().crossVectors(dx, ey)); RW.setPosition(0.315, 1.045, 0.135);
  const inAxe = v => v.clone().transformDirection(RW.clone().invert());
  const RHinR = handOnAxe(0, inAxe(V(-0.55, 0.05, 0.75)), V(-0.004, -0.072, -0.031)), LHinR = handOnAxe(LGX, inAxe(V(-0.6, -0.55, -0.45)), V(0.006, -0.073, 0.031));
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
  id:'fr-legion-pioneer', name:'Legion pioneer', nation:'France',
  role:'Foreign Legion sapper with felling axe and leather apron (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);


  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // French fatigues of our own drawing: big soft-edged patches of green, brown and tan over olive
  function patches(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, rx = size*(0.7+r()*0.8), ry = size*(0.35+r()*0.45), rot = r()*Math.PI, np = 7 + Math.floor(r()*4);
        const pts = []; for(let i=0;i<np;i++){ const a = i/np*Math.PI*2, kk = 0.5 + r()*0.7; pts.push([Math.cos(a)*rx*kk, Math.sin(a)*ry*kk]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.save(); g.translate(cx+ox, cy+oy); g.rotate(rot); g.beginPath();
          const mid = i => { const p = pts[i % np], q = pts[(i+1) % np]; return [(p[0]+q[0])/2, (p[1]+q[1])/2]; };
          const m0 = mid(np-1); g.moveTo(m0[0], m0[1]);
          for(let i=0;i<np;i++){ const m = mid(i); g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
          g.closePath(); g.fill(); g.restore(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const PATCH = [['#434d2f', 24, 25], ['#5b4630', 17, 20], ['#786a4a', 11, 12], ['#27261c', 12, 10]];
  const uni = patches(3, '#5b5a3a', PATCH, '#57553a');                                // jacket and trousers
  const cover = patches(7, '#5d5c3c', PATCH, '#58573b');                              // helmet cover
  const vest = patches(12, '#5a583a', PATCH, '#56543a');                              // pack cloth
  const coy = paint(0x5f583d, sm()), coyD = paint(0x4c4731, sm()), web = paint(0x565038, sm());   // tan-olive vest and pouches
  const od = paint(0x4a4c33, sm()), scarf = paint(0x766b4c, sm()), scarfD = paint(0x60573d, sm());
  const skin = paint(0xc9997a, sm({roughness:0.78})), skinD = paint(0xa87658, sm()), brow = M(0x3a2a20, sm());
  const glove = paint(0xb8905a, sm()), gloveD = paint(0x7b5d38, sm());
  const bootM = paint(0x4a3a2b, sm()), bootD = paint(0x372b20, sm()), sole = M(0x1f1c19, sm()), lace = M(0x2c261f, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const poly = M(0x2b2c2b, sm({roughness:0.75})), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const team = mats.team;
  const buff = paint(0xcfa468, sm({roughness:0.82})), buffD = paint(0x946f42, sm()), buffL = paint(0xd8b078, sm()), white = paint(0xe9e6da, sm({roughness:0.85})), whiteD = paint(0xc9c5b6, sm()), brass = M(0x9a8146, sm({roughness:0.4, metalness:0.4}));
  const epG = paint(0x2f4a35, sm()), epR = paint(0x7d2b24, sm()), hair = paint(0x6b4526, sm({roughness:0.95})), hairD = paint(0x51341e, sm({roughness:0.95})), lip = M(0x8f5648, sm());
  const wood = paint(0x8a6a40, sm()), woodD = paint(0x5f472b, sm()), steelF = M(0x4a4e50, {roughness:0.5, metalness:0.35}), edgeM = M(0xb9bdbd, {roughness:0.3, metalness:0.5});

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

  // ---------- shirt front, sash, epaulettes, apron ----------
  A(rbox(0.008, 0.2, 0.03, 0.003), uni, 0.114, 0.12, 0.004, CH); for(const s of [-1,1]){ A(rbox(0.03, 0.05, 0.06, 0.006), uni, 0.05, 0.283, 0.045*s, CH).rotation.set(0.35*s, 0, -0.7); // collar points
    // epaulette: green board, crescent, red fringe hanging over the shoulder
    const E = new THREE.Group(); CH.add(E); E.position.set(-0.004, 0.262, 0.112*s); E.rotation.x = 0.46*s;
    A(rbox(0.05, 0.012, 0.085, 0.005), epG, 0, 0.01, 0, E); A(rbox(0.054, 0.004, 0.012, 0.0015), epR, 0, 0.017, -0.02*s, E); add(C(0.006, 0.005, 10), brass, 0, 0.018, -0.032*s, E);
    A(ell(0.05, 0.012, 0.028, 16, 8), epG, 0, 0.008, 0.052*s, E); add(new THREE.TorusGeometry(0.056, 0.0085, 6, 18, Math.PI), epR, 0, 0.01, 0.048*s, E).rotation.set(s > 0 ? Math.PI/2 : -Math.PI/2, 0, 0);
    for(let i=0;i<13;i++){ const a = (i/12-0.5)*Math.PI*0.96, x = 0.062*Math.sin(a), z = 0.052 + 0.04*Math.cos(a); A(rbox(0.013, 0.056, 0.009, 0.002), i%3 ? epR : epG, x, -0.014, z*s, E).rotation.x = -0.22*s; }
    // breast pocket shows beside the bib
    A(rbox(0.01, 0.07, 0.05, 0.004), uni, 0.086, 0.115, 0.118*s, CH).rotation.y = -0.72*s; }
  // cloth sash in the team colour wound over the trousers, knotted fringe on the left
  A(lathe([[0.154,-0.142],[0.166,-0.138],[0.168,-0.112],[0.163,-0.107],[0.168,-0.102],[0.168,-0.074],[0.155,-0.07]], 26).scale(0.71, 1, 1.02), team, 0, 0.055, 0, SP);
  A(rbox(0.02, 0.15, 0.052, 0.006), team, -0.06, -0.075, -0.186, H).rotation.set(0.05, 0.4, 0.08);
  // leather apron: bib on the chest, middle on the spine, skirt on the hips, two leaves that move with the thighs
  plate(crescent(0.117, 0.168, 0.128, 0.178, -31, 31, 12), 0.10, 0.205, buff, CH, 0.004); plate(crescent(0.117, 0.17, 0.129, 0.181, -43, 43, 14), -0.10, 0.105, buff, CH, 0.004);
  plate(crescent(0.108, 0.16, 0.129, 0.18, -50, 50, 14), -0.13, 0.10, buff, SP, 0.004);
  plate(crescent(0.127, 0.182, 0.144, 0.198, -62, 62, 16), -0.20, 0.09, buff, H, 0.005);
  plate(crescent(0.125, 0.166, 0.1315, 0.181, -32, 32, 12), 0.188, 0.208, buffD, CH, 0.002); plate(crescent(0.125, 0.166, 0.131, 0.18, -29, 29, 12), 0.172, 0.176, buffD, CH, 0.001);
  for(const s of [-1,1]){ for(let i=0;i<5;i++) onEll(A(rbox(0.003, 0.03, 0.004, 0.001), buffD, 0, 0, 0, CH), 0.129, 0.181, 40*s, -0.08 + i*0.042, 0.001);
    onEll(A(rbox(0.012, 0.022, 0.03, 0.004), brass, 0, 0, 0, CH), 0.128, 0.178, 25*s, 0.196, 0.004); }
  // tool pocket with folding rule and two nails on the skirt, crease lines
  onEll(A(rbox(0.014, 0.1, 0.1, 0.005), buffL, 0, 0, 0, H), 0.144, 0.198, 24, -0.05, 0.005); onEll(A(rbox(0.004, 0.006, 0.09, 0.0015), buffD, 0, 0, 0, H), 0.144, 0.198, 24, -0.012, 0.014); onEll(A(rbox(0.008, 0.09, 0.02, 0.002), woodD, 0, 0, 0, H), 0.144, 0.198, 18, 0.02, 0.008);
  for(const t of [-46, -18, 4, 46]) onEll(A(rbox(0.004, 0.2, 0.005, 0.0015), buffD, 0, 0, 0, H), 0.144, 0.198, t, -0.09, 0.0005);
  // waist belt over the apron with plain brass plate, pouch and canteen behind
  A(lathe([[0.196,-0.012],[0.212,-0.01],[0.212,0.03],[0.196,0.032]], 28).scale(0.66, 1, 0.965), bootD, 0.01, -0.085, 0, SP); A(rbox(0.012, 0.05, 0.062, 0.004), brass, 0.151, -0.075, 0, SP); add(C(0.013, 0.006, 14), bootD, 0.158, -0.075, 0, SP).rotation.z = Math.PI/2;
  A(rbox(0.07, 0.1, 0.09, 0.012), bootM, -0.135, -0.015, 0.09, H); A(rbox(0.074, 0.04, 0.094, 0.008), bootD, -0.137, 0.025, 0.09, H); A(ell(0.045, 0.075, 0.06, 16, 12), od, -0.14, -0.02, -0.075, H); add(C(0.014, 0.03, 12), blk, -0.14, 0.058, -0.075, H); A(rbox(0.004, 0.13, 0.02, 0.0015), web, -0.183, -0.01, -0.075, H);
  // shoulder straps crossing on the back, neck loop
  { const c0 = V(0, 0.12, 0); for(const s of [-1,1]) strapPath(CH, [V(0.13, 0.196, 0.076*s), V(0.09, 0.262, 0.088*s), V(0.0, 0.293, 0.083*s), V(-0.085, 0.256, 0.066*s), V(-0.121, 0.17, 0.03*s), V(-0.126, 0.08, -0.018*s), V(-0.122, -0.02, -0.07*s), V(-0.11, -0.10, -0.1*s), V(-0.108, -0.165, -0.12*s)], 0.026, 0.005, buffD, c0); A(rbox(0.008, 0.04, 0.04, 0.004), bootD, -0.131, 0.105, 0, CH).rotation.x = Math.PI/4; }

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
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
  // ---------- full beard: jaw mass, side whiskers, hanging locks, moustache ----------
  A(ell(0.07, 0.066, 0.076, 16, 10), hair, 0.034, -0.002, 0, HD); A(ell(0.05, 0.075, 0.062, 14, 10), hair, 0.07, -0.05, 0, HD).scale.set(1.12, 1.1, 1.1);
  for(const s of [-1,1]) A(ell(0.028, 0.062, 0.012, 12, 8), hair, 0.018, 0.05, 0.072*s, HD);
  for(const [x, y, z, l, rr] of [[0.084,-0.075,0,0.12,0.032],[0.08,-0.07,0.027,0.11,0.027],[0.08,-0.07,-0.027,0.11,0.027],[0.064,-0.05,0.048,0.085,0.026],[0.064,-0.05,-0.048,0.085,0.026],[0.104,-0.055,0.014,0.11,0.021],[0.104,-0.055,-0.014,0.11,0.021],[0.043,-0.03,0.062,0.06,0.02],[0.043,-0.03,-0.062,0.06,0.02]]){
    const c = A(new THREE.ConeGeometry(rr, l, 7), rr > 0.025 ? hair : hairD, x, y - l*0.25, z, HD); c.rotation.set(Math.PI + z*3, 0, 0.1); }
  A(ell(0.007, 0.006, 0.02, 12, 8), lip, 0.109, 0.011, 0, HD);
  for(const s of [-1,1]){ A(ell(0.014, 0.0125, 0.03, 12, 8), hairD, 0.107, 0.026, 0.021*s, HD).rotation.set(0.32*s, -0.45*s, 0); A(new THREE.ConeGeometry(0.009, 0.038, 7), hairD, 0.092, 0.008, 0.049*s, HD).rotation.set(Math.PI - 0.35*s, 0, 0); }
  A(ell(0.08, 0.05, 0.078, 14, 9), hairD, -0.014, 0.07, 0, HD);
  // ---------- white kepi: stiff drum with sunk crown, band seam, black peak, chin strap on two buttons ----------
  { const KP = new THREE.Group(); KP.name = 'kepi'; HD.add(KP); KP.position.set(0.006, 0.118, 0); KP.rotation.z = -0.05;
    A(lathe([[0.1,-0.004],[0.108,0],[0.109,0.032],[0.1065,0.036],[0.101,0.095],[0.097,0.101],[0.09,0.101],[0.087,0.092],[0,0.09]], 32).scale(1.04, 1, 0.9), white, 0, 0, 0, KP);
    for(const [y, rr] of [[0.034,0.1075],[0.099,0.0985]]){ const t = add(new THREE.TorusGeometry(rr, 0.0022, 6, 40), whiteD, 0, y, 0, KP); t.rotation.x = Math.PI/2; t.scale.set(1.04, 0.9, 1); }
    for(const a of [90, -90, 180]) A(rbox(0.003, 0.06, 0.004, 0.001), whiteD, 1.04*0.1045*Math.cos(a*D), 0.066, 0.9*0.1045*Math.sin(a*D), KP);
    // peak: thin curved plate sloping down in front
    const pk = []; for(let i=0;i<=14;i++){ const a = (-62 + i*124/14)*D; pk.push([0.112*Math.cos(a), 0.097*Math.sin(a)]); } for(let i=14;i>=0;i--){ const a = (-62 + i*124/14)*D, e = Math.cos((i-7)/7*Math.PI/2); pk.push([0.112*Math.cos(a) + 0.052*e, 0.099*Math.sin(a)]); }
    const vz = new THREE.Group(); KP.add(vz); vz.position.set(0.045, 0.012, 0); vz.rotation.z = -0.36; plate(pk.map(([x,z]) => [x-0.045, z]), -0.004, 0.002, blk, vz, 0.001);
    const cs = []; for(let i=0;i<=14;i++){ const a = (-78 + i*156/14)*D; cs.push(V(1.04*0.1115*Math.cos(a), 0.013, 0.9*0.1115*Math.sin(a))); } A(tube(cs, 0.0042, 26, 5), bootD, 0, 0, 0, KP); for(const s of [-1,1]) add(new THREE.SphereGeometry(0.007, 10, 8), brass, 1.04*0.111*Math.cos(80*D), 0.013, 0.9*0.112*Math.sin(80*D)*s, KP); }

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
    A(capsule(0.2, 0.044, 0.034, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.14, 0.043]]);
    // wide leather gauntlet cuff, then the gloved hand
    A(lathe([[0,-0.264],[0.036,-0.262],[0.041,-0.25],[0.05,-0.165],[0.053,-0.14],[0.049,-0.139],[0.04,-0.2]], 18).scale(1, 1, 0.95), glove, 0, 0, 0, FAr); A(lathe([[0.0535,-0.152],[0.0555,-0.15],[0.0555,-0.141],[0.053,-0.139]], 18).scale(1, 1, 0.95), gloveD, 0, 0, 0, FAr);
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
    // apron leaf over the front of the thigh with a stitched hem
    plate(crescent(0.092, 0.092, 0.106, 0.104, s > 0 ? -86 : -66, s > 0 ? 66 : 86, 14), -0.405, -0.03, buff, TH, 0.004); plate(crescent(0.102, 0.1, 0.109, 0.107, s > 0 ? -86 : -66, s > 0 ? 66 : 86, 14), -0.408, -0.388, buffD, TH, 0.002);
    for(const a of [-30, 22]) onEll(A(rbox(0.004, 0.3, 0.005, 0.0015), buffD, 0, 0, 0, TH), 0.106, 0.104, a*s, -0.22, 0.0005);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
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
  // FELLING AXE on the 'rifle' joint: x up the handle, +y the cutting edge
  // =====================================================================
  const R = J.rifle;
  A(lathe([[0,-0.265],[0.018,-0.262],[0.022,-0.245],[0.0185,-0.21],[0.0165,-0.1],[0.0165,0.2],[0.018,0.42],[0.02,0.6],[0.0195,0.715],[0,0.718]], 14).scale(1, 1, 0.88), wood, 0, 0, 0, R).rotation.z = -Math.PI/2;
  A(lathe([[0.0185,0.5],[0.0215,0.505],[0.0215,0.59],[0.0195,0.6]], 14), woodD, 0, 0, 0, R).rotation.z = -Math.PI/2; for(const x of [-0.19, -0.165]){ const t = add(new THREE.TorusGeometry(0.019, 0.0028, 6, 16), bootD, x, 0, 0, R); t.rotation.y = Math.PI/2; }
  { const X = 0.66; extrude([[-0.05,-0.095],[0.05,-0.095],[0.058,-0.085],[0.055,-0.02],[0.062,0],[0.05,0.04],[-0.05,0.04],[-0.062,0],[-0.055,-0.02],[-0.058,-0.085]].map(([x,y]) => [x+X, y]), 0.058, steelF, 0, R, 0.006);
    const wedge = (y0, a0, b0, t0, y1, a1, b1, t1, mat) => { const m = frustum([[-a0,-t0],[b0,-t0],[b0,t0],[-a0,t0]], [[-a1,-t1],[b1,-t1],[b1,t1],[-a1,t1]], y0, y1, mat, R); m.position.x = X; return m; };
    wedge(0.035, 0.05, 0.05, 0.028, 0.115, 0.075, 0.062, 0.015, steelF); wedge(0.114, 0.075, 0.062, 0.015, 0.17, 0.115, 0.078, 0.008, steelF); wedge(0.169, 0.115, 0.078, 0.008, 0.2, 0.122, 0.082, 0.001, edgeM);
    A(rbox(0.012, 0.03, 0.01, 0.002), metal, 0.719, 0, 0, R); }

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

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
