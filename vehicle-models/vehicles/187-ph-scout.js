// Philippine scout ranger - black t-shirt, bandana, M14 and a bolo machete, stalking forward in a low crouch.
// Built on the shared jointed base body (THREE.Group bones). Axes: +X front, +Y up, +Z his right.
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
const FEX = 0.285;                                           // support-hand position on the M14 fore-end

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
  // body attitude: stalking crouch - hips low, back bent forward, left shoulder leading, face up and ahead
  J.hips.position.set(0, 0.665, 0);
  J.hips.rotation.set(0, -14*D, -14*D);
  J.spine.rotation.set(0, -5*D, -13*D);
  J.chest.rotation.set(0, -7*D, -12*D);
  J.neck.rotation.set(0, 8*D, 14*D);
  J.head.rotation.set(0, 16*D, 17*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(0, 2*D, 0);
  // legs: left foot flat in front, right foot trailing on its toes with the heel up
  ik2(J.l_thigh, J.l_shin, V(0.27, 0.095, -0.135), V(1, 0.1, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.33, 0.1795, 0.15), V(1, 0.1, 0.42), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -16*D, -40*D, 'YXZ'));
  root.updateMatrixWorld(true); setWQ(J.r_toes, qEuler(0, -16*D, -4*D, 'YXZ'));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[8, 14], middle:[62, 84], ring:[66, 84], pinky:[70, 82]} : {index:[44, 62], middle:[48, 64], ring:[50, 64], pinky:[54, 62]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 30*D;
    if(s > 0){ J.r_thumb.rotation.set(58*D, 0, 30*D, 'ZXY'); J.r_thumb2.rotation.set(34*D, 0, 0); }
    else { J.l_thumb.rotation.set(-14*D, 0, 40*D, 'ZXY'); J.l_thumb2.rotation.set(-10*D, 0, 0); }
  }
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  const RHinR = handInRifle(V(-0.016, -0.058, 0), V(0.6, 0.8, 0), -4*D, 1, V(-0.002, -0.07, -0.037));     // semi-pistol grip of the M14 stock
  const LHinR = handInRifle(V(FEX, -0.032, 0), V(1, 0.05, 0.12), -62*D, -1, V(0.0, -0.066, 0.039));      // fore-end cradled from below
  const B = J.chest.localToWorld(V(0.125, 0.115, 0.125));
  const qR = qEuler(4*D, 9*D, -9*D, 'YZX');
  const org = B.clone().sub(V(-0.27, -0.085, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.25, -0.75, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.0, -0.9, -0.9), LUA, LFA, 1);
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
  id:'ph-scout', nation:'Philippines', name:'Philippine Scout Ranger',
  role:'Jungle scout: M14 rifle and bolo, stalks low and unseen',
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
  const uni = marpat(17, '#5d6a42', [['#3c4a2b', 46, 9], ['#6e5c3c', 34, 7], ['#8a8a5e', 24, 5], ['#23261c', 16, 4]], '#4f5a38');   // four-colour jungle digital
  const cover = marpat(23, '#4a5a34', [['#2f3c24', 30, 7], ['#6d6140', 18, 5], ['#20231a', 12, 3]], '#43502f');
  const tee = paint(0x3f4347, sm()), teeL = paint(0x54595d, sm()), web = paint(0x7d7650, sm()), webD = paint(0x5d5a3c, sm()), pch = paint(0x6d6a47, sm());
  const skin = paint(0x8f6243, sm({roughness:0.76})), skinD = paint(0x6a452f, sm()), lip = paint(0x7f4a38, sm()), brow = M(0x17130f, sm());
  const eyeW = M(0xe6ded0, sm({roughness:0.4})), eyeD = M(0x1d120b, sm({roughness:0.3})), fpaint = M(0x2f3a24, sm());
  const glove = paint(0x6a6248, sm()), gloveD = paint(0x4b4634, sm());
  const bootM = paint(0x484540, sm()), bootD = paint(0x5c6040, sm()), sole = M(0x24211e, sm()), lace = M(0x8b8560, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x35383a, sm({roughness:0.5})), gunD = M(0x1f2122, sm({roughness:0.6}));
  const wood = paint(0x63401f, sm({roughness:0.6})), woodD = paint(0x46290f, sm()), hgM = paint(0x432a1a, sm()), leather = paint(0x5e3f26, sm()), leaD = paint(0x4a2e1a, sm());
  const metal = M(0x7c8082, sm({roughness:0.4})), brass = M(0xa08a4c, sm({roughness:0.4})), rub = M(0x1d1d1d, sm());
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


  // point on the face/skull ellipsoids and a thin patch that follows them (phi 0 = front, + = his right)
  const patch = (c, r, k, p0, p1, t0, t1, mat, parent) => A(new THREE.SphereGeometry(1, 10, 4, Math.PI - p1, p1 - p0, t0, t1 - t0).scale(r[0]*k, r[1]*k, r[2]*k), mat, c[0], c[1], c[2], parent);
  // strap that follows the real body surface: every edge point is dropped on to the target meshes
  const ray = new THREE.Raycaster();
  function ribbon(parent, ctrl, w, t, mat, o){
    o = Object.assign({n:40, closed:false, lo:-0.2, hi:0.16, targets:null, centre:null}, o || {});
    root.updateMatrixWorld(true);
    const cv = new THREE.CatmullRomCurve3(ctrl, o.closed), n = o.n, P = [], H = [[], []], hasT = !!o.targets;
    const nm = new THREE.Matrix3().getNormalMatrix(parent.matrixWorld);
    for(let i=0;i<=n;i++){ const u = i/n, p = cv.getPoint(u), T = cv.getTangent(u);
      const c = o.centre ? o.centre.clone() : V(0, Math.max(o.lo, Math.min(o.hi, p.y)), 0), R = p.clone().sub(c); R.sub(T.clone().multiplyScalar(R.dot(T))).normalize();
      const side = new THREE.Vector3().crossVectors(T, R).normalize(); P.push({p, R, side});
      [-1, 1].forEach((k, q) => { const e = p.clone().addScaledVector(side, k*w/2); let h = 0;
        if(hasT){ const from = parent.localToWorld(e.clone().addScaledVector(R, 0.3)), d = R.clone().negate().applyMatrix3(nm).normalize();
          ray.set(from, d); const hit = ray.intersectObjects(o.targets)[0]; h = hit && hit.distance < 0.6 ? 0.3 - hit.distance : null; }
        H[q].push(h); }); }
    for(const h of H) for(let i=0;i<=n;i++) if(h[i] === null){ let a = i; while(a > 0 && h[a] === null) a--; let b = i; while(b < n && h[b] === null) b++; h[i] = h[a] !== null ? h[a] : (h[b] || 0); }
    const at = (h, i) => h[o.closed ? (i + n) % n : Math.max(0, Math.min(n, i))];
    const mx = H.map(h => h.map((_, i) => Math.max(at(h, i-1), h[i], at(h, i+1)))), hs = mx.map(h => h.map((_, i) => (at(h, i-1) + 2*h[i] + at(h, i+1))/4));
    const O = [[], []], I = [[], []];
    for(let i=0;i<=n;i++) [-1, 1].forEach((k, q) => { const b = P[i].p.clone().addScaledVector(P[i].side, k*w/2).addScaledVector(P[i].R, hs[q][i]);
      O[q].push(b.clone().addScaledVector(P[i].R, t)); I[q].push(b.clone().addScaledVector(P[i].R, hasT ? -0.004 : 0)); });
    const pos = [], idx = [], strip = (a, b) => { const s0 = pos.length/3; for(let i=0;i<=n;i++) pos.push(a[i].x, a[i].y, a[i].z, b[i].x, b[i].y, b[i].z);
      for(let i=0;i<n;i++){ const j = s0 + i*2; idx.push(j, j+1, j+2, j+1, j+3, j+2); } };
    strip(O[0], O[1]); strip(O[1], I[1]); strip(I[0], O[0]); if(!hasT) strip(I[1], I[0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = add(cuv(g), mat, 0, 0, 0, parent);
    m.userData.at = i => ({p: O[0][i].clone().add(O[1][i]).multiplyScalar(0.5), R:P[i].R, T:cv.getTangent(i/n)}); return m;
  }
  // buckle / slider sitting on a ribbon at sample i
  function onRibbon(rb, i, geo, mat, out=0){ const a = rb.userData.at(i), m = add(geo, mat, 0, 0, 0, rb.parent);
    const Y = a.T.clone(), X = a.R.clone(), Z = new THREE.Vector3().crossVectors(X, Y); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); m.position.copy(a.p).addScaledVector(X, out); return m; }

  // =====================================================================
  // PELVIS (jungle trousers, web belt) and TORSO (black t-shirt)
  // =====================================================================
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);
  const hipM = A(lathe([[0.150,-0.085],[0.166,-0.06],[0.168,-0.02],[0.162,0.03],[0.158,0.085],[0.0004,0.086]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H);
  A(rbox(0.008, 0.1, 0.03, 0.003), uni, 0.114, 0.0, 0.006, H);
  A(lathe([[0.158,0.046],[0.169,0.048],[0.169,0.086],[0.158,0.088]], 28).scale(0.7, 1, 1), web, -0.004, 0, 0, H);   // belt
  A(rbox(0.012, 0.042, 0.05, 0.004), blk, 0.118, 0.067, 0, H); A(rbox(0.006, 0.026, 0.032, 0.002), metal, 0.124, 0.067, 0, H);
  for(const th of [28, 78, 128, 180, -28, -78, -128]) onEll(A(rbox(0.006, 0.058, 0.014, 0.002), uni, 0, 0, 0, H), 0.119, 0.17, th, 0.066, 0.0);
  const bE = [0.119, 0.17];
  const drum = (th, geoW, h, d, m1, y) => onEll(A(rbox(d, h, geoW, 0.012), m1, 0, 0, 0, H), ...bE, th, y, d*0.42);
  // canteen in cover (right rear), first aid pouch (left rear), folded poncho (small of the back)
  onEll(A(C(0.052, 0.13, 16).scale(0.62, 1, 1), pch, 0, 0, 0, H), ...bE, 128, 0.005, 0.03);
  onEll(A(C(0.054, 0.03, 16).scale(0.64, 1, 1), webD, 0, 0, 0, H), ...bE, 128, 0.056, 0.03);
  onEll(add(C(0.017, 0.028, 12), blk, 0, 0, 0, H), ...bE, 128, 0.084, 0.03);
  onEll(A(rbox(0.004, 0.06, 0.016, 0.0015), web, 0, 0, 0, H), ...bE, 128, 0.03, 0.065);
  onEll(add(C(0.006, 0.004, 8), brass, 0, 0, 0, H), ...bE, 128, 0.015, 0.0665).rotation.z = Math.PI/2;
  drum(-122, 0.085, 0.09, 0.05, pch, 0.04); onEll(A(rbox(0.054, 0.034, 0.089, 0.006), webD, 0, 0, 0, H), ...bE, -122, 0.075, 0.021);
  onEll(A(rbox(0.006, 0.02, 0.02, 0.002), mats.red, 0, 0, 0, H), ...bE, -122, 0.03, 0.047);
  const pon = add(cuv(C(0.036, 0.2, 14)), cover, -0.155, 0.055, 0, H); pon.rotation.x = Math.PI/2;
  for(const z of [-0.06, 0.06]) A(new THREE.TorusGeometry(0.0365, 0.004, 5, 16), web, -0.155, 0.055, z, H);
  for(const z of [-0.1, 0.1]) A(new THREE.TorusGeometry(0.018, 0.004, 5, 12), webD, -0.155, 0.055, z, H);

  const SP = J.spine;
  const spineM = A(lathe([[0,-0.075],[0.15,-0.07],[0.157,-0.03],[0.157,0.05],[0.152,0.09],[0.138,0.14],[0,0.15]], 24).scale(0.7, 1, 1), tee, 0, 0, 0, SP);
  A(lathe([[0.154,-0.052],[0.163,-0.048],[0.162,-0.02],[0.154,-0.01]], 24).scale(0.7, 1, 1), tee, 0, 0, 0, SP);     // shirt bloused over the belt
  for(const [y, a, b] of [[0.0, 25, 80], [0.03, -75, -30], [0.045, 120, 170], [0.015, -165, -115], [0.075, 40, 85]]){ const pp = [];
    for(let i=0;i<=6;i++){ const [x, z] = ellPt(0.1085, 0.155, a + (b-a)*i/6); pp.push(V(x, y + 0.008*Math.sin(i*0.9), z)); } A(tube(pp, 0.004, 12, 5), tee, 0, 0, 0, SP); }   // cloth folds
  const CH = J.chest;
  const chestM = A(lathe([[0,-0.165],[0.13,-0.16],[0.153,-0.09],[0.160,-0.02],[0.170,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 28).scale(0.66, 1, 1), tee, 0, 0, 0, CH);
  for(const s of [-1,1]) A(ell(0.035, 0.05, 0.07, 14, 10), tee, 0.082, 0.125, 0.066*s, CH);                         // chest muscles under the shirt
  A(lathe([[0.06,0.262],[0.07,0.266],[0.073,0.278],[0.068,0.29],[0.056,0.29]], 20).scale(0.86, 1, 0.98), teeL, -0.004, 0, 0, CH);   // ribbed crew neck

  // ---------- light chest rig: three M14 magazine pouches, a grenade pouch and a radio ----------
  const F = [0.108, 0.162];
  plate(crescent(0.1, 0.15, 0.112, 0.168, -72, 72, 16), -0.095, 0.025, webD, CH, 0.004);
  for(const y of [-0.088, 0.002]) plate(crescent(0.108, 0.162, 0.115, 0.172, -72, 72, 16), y, y+0.018, web, CH, 0.002);
  for(const th of [-27, 0, 27]){
    onEll(A(rbox(0.044, 0.125, 0.068, 0.009), pch, 0, 0, 0, CH), ...F, th, -0.043, 0.024);
    onEll(A(rbox(0.05, 0.04, 0.073, 0.007), webD, 0, 0, 0, CH), ...F, th, 0.014, 0.025);
    onEll(A(rbox(0.005, 0.055, 0.02, 0.002), web, 0, 0, 0, CH), ...F, th, 0.0, 0.051);
    onEll(add(C(0.0065, 0.004, 8), brass, 0, 0, 0, CH), ...F, th, -0.016, 0.0545).rotation.z = Math.PI/2;
    onEll(A(rbox(0.004, 0.004, 0.06, 0.0015), webD, 0, 0, 0, CH), ...F, th, -0.075, 0.046);
    onEll(add(C(0.004, 0.004, 8), blk, 0, 0, 0, CH), ...F, th, -0.095, 0.046).rotation.z = Math.PI/2;
  }
  for(const th of [54, -54]){ onEll(A(rbox(0.042, 0.08, 0.05, 0.01), pch, 0, 0, 0, CH), ...F, th, -0.045, 0.022);
    onEll(A(rbox(0.046, 0.026, 0.054, 0.006), webD, 0, 0, 0, CH), ...F, th, -0.004, 0.023); onEll(A(rbox(0.004, 0.036, 0.014, 0.0015), web, 0, 0, 0, CH), ...F, th, -0.014, 0.047); }

  // =====================================================================
  // NECK and HEAD: bare face with camouflage paint, bandana knotted at the back
  // =====================================================================

  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head, SK = [0.008, 0.088, 0], SR = [0.098, 0.112, 0.079], JW = [0.024, 0.036, 0], JR = [0.072, 0.074, 0.065];
  A(ell(...SR, 24, 16), skin, ...SK, HD);                                           // cranium
  A(ell(...JR, 20, 14), skin, ...JW, HD);                                           // jaw / lower face
  A(ell(0.024, 0.018, 0.034, 14, 10), skin, 0.073, -0.007, 0, HD);                    // chin
  A(ell(0.02, 0.013, 0.062, 16, 10), skin, 0.084, 0.1, 0, HD);                        // brow ridge
  for(const s of [-1,1]){
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);             // ear
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(ell(0.01, 0.0075, 0.0135, 12, 8), eyeW, 0.0925, 0.079, 0.031*s, HD);          // eye
    add(ell(0.004, 0.0058, 0.0058, 10, 8), eyeD, 0.1008, 0.079, 0.0305*s, HD);      // iris
    const ld = A(rbox(0.013, 0.0065, 0.032, 0.0025), skinD, 0.0975, 0.0855, 0.032*s, HD); ld.rotation.set(-0.12*s, 0.32*s, 0);   // upper lid
    const lo = A(rbox(0.009, 0.0035, 0.026, 0.0015), skinD, 0.0945, 0.0705, 0.032*s, HD); lo.rotation.y = 0.32*s;           // lower lid
    const eb = A(rbox(0.008, 0.006, 0.034, 0.0025), brow, 0.1005, 0.1005, 0.031*s, HD); eb.rotation.set(-0.12*s, 0.3*s, 0);
    A(ell(0.007, 0.007, 0.007, 8, 6), skin, 0.105, 0.044, 0.0115*s, HD);            // nostril wing
  }
  A(ell(0.016, 0.026, 0.011, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = 0.3;     // nose bridge
  A(ell(0.012, 0.01, 0.013, 10, 8), skin, 0.112, 0.046, 0, HD);                     // nose tip
  A(ell(0.007, 0.005, 0.021, 10, 6), lip, 0.0925, 0.02, 0, HD); A(ell(0.007, 0.0055, 0.018, 10, 6), lip, 0.091, 0.0125, 0, HD);
  A(rbox(0.004, 0.002, 0.034, 0.0008), skinD, 0.0985, 0.0165, 0, HD);               // mouth line

  for(const s of [-1,1]){ const q = (a, b) => s > 0 ? [a, b] : [-b, -a];                // face paint
    patch(SK, SR, 1.012, ...q(0.42, 1.12), 1.80, 1.93, fpaint, HD);
    patch(JW, JR, 1.012, ...q(0.45, 1.15), 1.74, 1.9, fpaint, HD); }
  patch(SK, SR, 1.02, Math.PI - 1.45, Math.PI + 1.45, 1.4, 2.12, brow, HD);              // short black hair below the cloth
  const hc = V(0.004, 0.09, 0), ha = 0.112, hb = 0.119, hcz = 0.0905;
  const thMax = ph => 1.55 - 0.24*Math.cos(ph) - 0.02*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  { const nP = 40, nT = 12, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = Math.max(i/nT*thMax(ph), 1e-4);
      const p = hpt(ph, th, 1 + 0.012*Math.sin(ph*7 + th*3)*Math.sin(th)); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); 
    const ix = g.index.array; for(let i=0;i<ix.length;i+=3){ const t = ix[i+1]; ix[i+1] = ix[i+2]; ix[i+2] = t; } g.computeVertexNormals();
    add(cuv(g, 4), cover, 0, 0, 0, HD).name = 'bandana'; }
  const ring = (dth, k, r, mat, p0=0, p1=Math.PI*2) => { const pts = []; for(let j=0;j<=36;j++){ const ph = p0 + (p1-p0)*j/36; pts.push(hpt(ph, thMax(ph) - dth, k)); } return A(tube(pts, r, 60, 6), mat, 0, 0, 0, HD); };
  ring(0.0, 1.0, 0.0055, cover); ring(0.27, 1.01, 0.005, cover);                         // rolled edges of the head band
  for(const d of [0.075, 0.135, 0.195]) ring(d, 1.012, 0.0052, team);                    // team-colour band
  for(const s of [-1,1]) for(const a of [0.5, 1.0]){ const pts = []; for(let j=0;j<=8;j++) pts.push(hpt(Math.PI - s*a*(1 - j/12), 0.2 + (thMax(Math.PI)-0.5)*j/8, 1.012)); A(tube(pts, 0.0035, 14, 5), cover, 0, 0, 0, HD); }  // folds to the knot
  const kn = hpt(Math.PI, thMax(Math.PI) - 0.13, 1.05);
  A(ell(0.017, 0.016, 0.02, 12, 8), cover, kn.x, kn.y, kn.z, HD); A(rbox(0.022, 0.03, 0.014, 0.005), cover, kn.x - 0.006, kn.y, 0, HD);
  for(const s of [-1,1]){ let a = V(kn.x - 0.008, kn.y - 0.005, 0.006*s);                // two loose tails
    for(const [dx, dy, dz, w] of [[-0.03, -0.022, 0.018, 0.026], [-0.016, -0.045, 0.012, 0.034], [-0.004, -0.045, 0.004, 0.028]]){ const b = a.clone().add(V(dx, dy, dz*s)); strap(HD, a, b, w, 0.005, cover, V(-1, 0.3, 0.4*s), 0.008); a = b; } }

  // =====================================================================
  // ARMS (short sleeves, bare forearms) and HANDS (fingerless gloves)
  // =====================================================================
  const clavM = [];
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    clavM.push(A(ell(0.05, 0.035, 0.085, 14, 10), tee, -0.012, 0, 0.08*s, CL));
    clavM.push(A(ell(0.06, 0.07, 0.057, 16, 12), tee, 0, -0.03, 0.004*s, UA));
    A(capsule(LUA - 0.1, 0.046, 0.041, 16, [[0.049,-0.08],[0.043,-0.15]]).scale(1, 1, 0.95), skin, 0, -0.1, 0, UA);
    A(ell(0.022, 0.07, 0.036, 12, 8), skin, 0.026, -0.18, 0, UA);                     // biceps
    A(lathe([[0.05,-0.168],[0.0585,-0.166],[0.0575,-0.1],[0.0565,-0.03],[0.034,0.02],[0,0.028]], 18).scale(1, 1, 0.97), tee, 0, 0, 0, UA);   // sleeve
    A(new THREE.CylinderGeometry(0.0592, 0.0598, 0.014, 18).scale(1, 1, 0.97), teeL, 0, -0.16, 0, UA);      // hem
    A(new THREE.CylinderGeometry(0.0535, 0.0525, 0.036, 18), team, 0, -0.203, 0, UA);  // armband
    for(const [a, y] of [[30, -0.09], [70, -0.12], [-50, -0.1]]) onLimb(A(rbox(0.006, 0.045, 0.006, 0.002), tee, 0, 0, 0, UA), s, a, y, 0.056).rotation.x = 0.3;
    A(capsule(LFA, 0.039, 0.027, 16, [[0.043,-0.055],[0.038,-0.11],[0.030,-0.19]]).scale(1, 1, 0.9), skin, 0, 0, 0, FAr);
    A(ell(0.016, 0.016, 0.016, 10, 8), skin, -0.03, -0.004, 0, FAr);                   // elbow point
    A(new THREE.CylinderGeometry(0.0335, 0.0335, 0.026, 14).scale(1, 1, 0.92), glove, 0, -0.243, 0, FAr);
    A(rbox(0.026, 0.018, 0.008, 0.003), gloveD, 0, -0.243, 0.031*s, FAr);
    if(s < 0){ A(new THREE.CylinderGeometry(0.0335, 0.034, 0.016, 14).scale(1, 1, 0.92), webD, 0, -0.205, 0, FAr);   // wrist watch
      const w = add(C(0.017, 0.01, 14), blk, 0, -0.205, 0.034*s, FAr); w.rotation.x = Math.PI/2; const wf = add(C(0.013, 0.002, 14), metal, 0, -0.205, 0.0395*s, FAr); wf.rotation.x = Math.PI/2; }
    else for(const y of [-0.2, -0.208]) A(new THREE.TorusGeometry(0.0335, 0.0035, 5, 16).rotateX(Math.PI/2).scale(1, 1, 0.92), y < -0.205 ? leather : web, 0, y, 0, FAr);  // cord bracelets
    A(new THREE.CylinderGeometry(0.034, 0.032, 0.04, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA);
    A(rbox(0.082, 0.09, 0.03, 0.012), glove, 0, -0.05, 0, HA);
    A(rbox(0.066, 0.05, 0.007, 0.003), gloveD, 0, -0.045, 0.015*s, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.94, 10), skin, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.94, r*0.8, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(C(r*1.1, l1*0.42, 10), glove, 0, -l1*0.16, 0, J[p+f]); A(rbox(r*1.0, 0.009, 0.003, 0.001), lip, 0, -l2*0.85, r*0.78*s, J[p+f+'2']); }
    A(capsule(0.04, 0.0125, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
  }

  // =====================================================================
  // LEGS and JUNGLE BOOTS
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
    onLimb(A(rbox(0.008, 0.07, 0.07, 0.004), uni, 0, 0, 0, TH), s, 90, -0.36, 0.062);     // knee reinforcement
    limbSeam(TH, s, 150, [[-0.1, 0.086], [-0.24, 0.079], [-0.38, 0.062]], 0.005, 0.004);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    onLimb(A(rbox(0.008, 0.09, 0.07, 0.004), uni, 0, 0, 0, SH), s, 90, -0.055, 0.06);
    for(const y of [-0.012, -0.098]) onLimb(A(rbox(0.004, 0.004, 0.064, 0.0015), uni, 0, 0, 0, SH), s, 90, y, 0.0645);
    limbSeam(SH, s, -40, [[-0.03, 0.06], [-0.1, 0.06], [-0.2, 0.055]], 0.005, 0.004);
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
  // M14 RIFLE (parented to the right hand through the 'rifle' joint). Bore on y=0, 1.12 m long.
  // =====================================================================
  const R = J.rifle, ax = m => { m.rotation.z = Math.PI/2; return m; };
  extrude([[-0.262,-0.036],[-0.262,-0.138],[-0.246,-0.14],[-0.1,-0.092],[-0.072,-0.09],[-0.05,-0.104],[-0.022,-0.104],[-0.004,-0.084],[0.03,-0.056],[0.12,-0.056],[0.215,-0.056],[0.36,-0.05],[0.49,-0.04],[0.5,-0.03],[0.5,-0.012],[0.225,-0.008],[-0.02,-0.008],[-0.052,-0.022],[-0.09,-0.03]], 0.044, wood, 0, R, 0.01);
  A(rbox(0.25, 0.03, 0.05, 0.012), wood, 0.34, -0.03, 0, R).rotation.z = 0.03;       // fuller fore-end
  A(rbox(0.012, 0.108, 0.046, 0.004), gunD, -0.266, -0.088, 0, R);                  // butt plate
  A(rbox(0.004, 0.05, 0.03, 0.0015), metal, -0.273, -0.088, 0, R);
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.05, 0.003, 0.002, 0.0008), woodD, -0.02 + i*0.006, -0.05 - i*0.011, 0.0218*s, R).rotation.z = 0.9;  // grip chequering
  for(const s of [-1,1]) for(let i=0;i<3;i++) A(rbox(0.075, 0.0045, 0.003, 0.001), woodD, 0.43, -0.021 - i*0.009, 0.0245*s, R);                            // fore-end vents
  // receiver, bolt, op-rod handle, sights
  A(rbox(0.225, 0.03, 0.034, 0.005), gun, 0.115, 0.004, 0, R);
  A(rbox(0.05, 0.022, 0.032, 0.005), gun, 0.005, 0.022, 0, R);                      // rear sight base / heel
  add(C(0.0105, 0.12, 12), metal, 0.115, 0.016, 0, R).rotation.z = Math.PI/2;       // bolt
  A(rbox(0.04, 0.012, 0.026, 0.003), gunD, 0.045, 0.026, 0, R);                      // clip guide
  A(rbox(0.006, 0.022, 0.018, 0.002), gunD, 0.0, 0.042, 0, R); add(new THREE.TorusGeometry(0.006, 0.0025, 6, 12), gunD, 0.0, 0.053, 0, R).rotation.y = Math.PI/2;
  for(const s of [-1,1]){ add(C(0.0095, 0.012, 12), gunD, 0.0, 0.028, 0.022*s, R).rotation.x = Math.PI/2; for(const x of [0.05, 0.19]) add(C(0.0035, 0.003, 8), metal, x, 0.002, 0.0175*s, R).rotation.x = Math.PI/2; }
  A(rbox(0.11, 0.012, 0.008, 0.002), gun, 0.185, 0.004, 0.021, R);                   // operating rod
  A(rbox(0.014, 0.012, 0.026, 0.003), gun, 0.14, 0.01, 0.033, R); add(C(0.006, 0.014, 10), gun, 0.14, 0.012, 0.046, R).rotation.x = Math.PI/2;
  rod(R, V(0.23, -0.006, 0.021), V(0.54, -0.02, 0.008), 0.0045, gun, 8);
  A(rbox(0.012, 0.018, 0.006, 0.002), gunD, 0.09, -0.004, -0.02, R);                 // bolt lock
  // trigger group
  A(rbox(0.075, 0.006, 0.014, 0.002), gunD, 0.078, -0.09, 0, R); A(rbox(0.006, 0.036, 0.014, 0.002), gunD, 0.114, -0.073, 0, R); A(rbox(0.006, 0.03, 0.014, 0.002), gunD, 0.042, -0.077, 0, R).rotation.z = -0.25;
  A(rbox(0.005, 0.026, 0.007, 0.0015), metal, 0.074, -0.068, 0, R).rotation.z = 0.25; A(rbox(0.004, 0.016, 0.008, 0.0015), gunD, 0.108, -0.084, 0, R);
  // 20-round magazine
  extrude([[0.126,-0.045],[0.206,-0.045],[0.21,-0.11],[0.216,-0.158],[0.134,-0.172],[0.129,-0.11]], 0.029, gunD, 0, R, 0.003);
  A(rbox(0.09, 0.008, 0.033, 0.002), gun, 0.1755, -0.166, 0, R).rotation.z = 0.17;
  for(const s of [-1,1]) for(const x of [0.15, 0.185]) A(rbox(0.006, 0.09, 0.003, 0.001), gun, x + 0.002, -0.11, 0.0145*s, R).rotation.z = 0.05;
  A(rbox(0.012, 0.022, 0.012, 0.002), gunD, 0.12, -0.06, 0, R);                      // magazine catch
  // handguard with ribs, barrel, gas cylinder, bands
  add(new THREE.CylinderGeometry(0.0205, 0.0205, 0.27, 14, 1, false), hgM, 0.365, 0.0, 0, R).rotation.z = Math.PI/2;
  for(let i=0;i<9;i++) add(new THREE.CylinderGeometry(0.0218, 0.0218, 0.006, 14), wood, 0.25 + i*0.028, 0, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.016, 0.052, 0.05, 0.005), gunD, 0.503, -0.014, 0, R);                      // front band
  add(cyl(0.0085, 0.0105, 0.34, 12), gun, 0.6, 0, 0, R).rotation.z = -Math.PI/2;
  add(C(0.0135, 0.075, 12), gunD, 0.565, -0.022, 0, R).rotation.z = Math.PI/2; add(C(0.0105, 0.02, 6), metal, 0.61, -0.022, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.022, 0.03, 0.022, 0.004), gunD, 0.545, -0.008, 0, R);
  // flash suppressor with slots, bayonet lug, front sight and wings
  add(C(0.0125, 0.04, 12), gunD, 0.725, 0, 0, R).rotation.z = Math.PI/2; add(cyl(0.012, 0.0108, 0.115, 12), gunD, 0.8, 0, 0, R).rotation.z = -Math.PI/2;
  for(let k=0;k<5;k++){ const a = k/5*Math.PI*2 + 0.3; A(rbox(0.07, 0.003, 0.004, 0.001), metal, 0.8, 0.0115*Math.cos(a), 0.0115*Math.sin(a), R).rotation.x = a; }
  A(rbox(0.024, 0.014, 0.01, 0.002), gunD, 0.735, -0.017, 0, R); A(rbox(0.024, 0.01, 0.018, 0.002), gunD, 0.725, 0.015, 0, R);
  A(rbox(0.004, 0.02, 0.003, 0.001), gunD, 0.725, 0.028, 0, R); for(const s of [-1,1]) A(rbox(0.016, 0.024, 0.003, 0.001), gunD, 0.725, 0.028, 0.009*s, R).rotation.x = 0.25*s;
  // sling swivels and cloth-tape wraps that break up the outline
  for(const [x, y] of [[-0.19, -0.128], [0.485, -0.046]]){ add(new THREE.TorusGeometry(0.012, 0.0028, 6, 12), metal, x, y - 0.006, 0, R).rotation.y = Math.PI/2; A(rbox(0.022, 0.006, 0.016, 0.002), gunD, x, y + 0.005, 0, R); }
  A(rbox(0.045, 0.09, 0.05, 0.012), cover, -0.165, -0.074, 0, R).rotation.z = 0.12; A(rbox(0.02, 0.084, 0.052, 0.01), cover, -0.13, -0.066, 0, R).rotation.z = -0.1;
  A(rbox(0.032, 0.054, 0.054, 0.012), cover, 0.455, -0.022, 0, R).rotation.z = 0.1;

  // =====================================================================
  // BULK: thicken each part around its own bone (joints stay put). Leaner than the armoured marine.
  // =====================================================================
  const BULK = {hips:[1.22,1.16], spine:[1.22,1.12], chest:[1.26,1.14], neck:[1.06,1.04], clavicle:[1.2,1.4],
    upperarm:[1.24,1.24], forearm:[1.2,1.2], thigh:[1.2,1.2], shin:[1.14,1.14], foot:[1.06,1.1], toes:[1.06,1.1]};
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
  // STRAPS laid on the finished body, and the bolo machete slung across the back
  // =====================================================================
  const T = [chestM, spineM, clavM[0], clavM[2]];
  for(const s of [-1,1]){                                                              // chest-rig shoulder straps, crossing behind
    const rb = ribbon(CH, [V(0.15, 0.015, 0.1*s), V(0.15, 0.13, 0.11*s), V(0.09, 0.27, 0.115*s), V(-0.02, 0.3, 0.11*s), V(-0.12, 0.23, 0.085*s), V(-0.16, 0.12, 0.02*s), V(-0.15, 0.0, -0.075*s), V(-0.1, -0.06, -0.15*s)], 0.03, 0.005, web, {targets:T, n:44});
    onRibbon(rb, 7, rbox(0.01, 0.03, 0.04, 0.003), blk, 0.002); onRibbon(rb, 11, rbox(0.007, 0.012, 0.036, 0.002), webD, 0.002); onRibbon(rb, 27, rbox(0.008, 0.022, 0.038, 0.003), blk, 0.002);
    if(s < 0){ onRibbon(rb, 9, rbox(0.022, 0.05, 0.034, 0.006), blk, 0.012); onRibbon(rb, 9, rbox(0.004, 0.02, 0.022, 0.0015), metal, 0.024); }   // press-to-talk
  }
  ribbon(CH, Array.from({length:9}, (_, i) => { const a = (68 + i*28)*D; return V(0.16*Math.cos(a), -0.055, 0.2*Math.sin(a)); }), 0.03, 0.005, web, {targets:T, n:36});  // rig waist strap
  // machete: raycast the back so the scabbard lies on it
  root.updateMatrixWorld(true);
  const backX = (y, z) => { const a = CH.localToWorld(V(-0.5, y, z)), b = CH.localToWorld(V(0, y, z)); ray.set(a, b.sub(a).normalize()); const h = ray.intersectObjects(T)[0]; return h ? -0.5 + h.distance : -0.1; };
  const m0 = V(backX(0.21, -0.105) - 0.03, 0.24, -0.118), m1 = V(backX(-0.05, 0.09) - 0.027, -0.13, 0.115);
  const MG = new THREE.Group(); CH.add(MG); MG.position.copy(m0);
  { const X = m1.clone().sub(m0).normalize(), Z0 = V(-1, 0, 0), Z = Z0.sub(X.clone().multiplyScalar(Z0.dot(X))).normalize(), Y = new THREE.Vector3().crossVectors(Z, X); MG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
  extrude([[-0.005,-0.026],[0.2,-0.03],[0.33,-0.042],[0.42,-0.036],[0.46,-0.01],[0.465,0.012],[0.44,0.026],[-0.005,0.024]], 0.02, leather, 0, MG, 0.005);     // scabbard, bolo belly
  for(const [x, h, m] of [[0.012, 0.062, leaD], [0.13, 0.064, leaD], [0.3, 0.078, leaD]]) A(rbox(0.024, h, 0.026, 0.004), m, x, x > 0.25 ? -0.008 : -0.002, 0, MG);
  extrude([[0.425,-0.036],[0.463,-0.012],[0.469,0.012],[0.442,0.028],[0.43,0.027]], 0.025, brass, 0, MG, 0.004);
  for(let i=0;i<9;i++) A(rbox(0.012, 0.003, 0.003, 0.001), lace, 0.045 + i*0.043, 0.018, 0.0105, MG);              // stitching
  A(rbox(0.012, 0.056, 0.026, 0.004), brass, -0.012, 0, 0, MG);                       // guard
  extrude([[-0.015,-0.016],[-0.06,-0.018],[-0.1,-0.016],[-0.125,-0.03],[-0.148,-0.03],[-0.15,0.004],[-0.135,0.018],[-0.015,0.016]], 0.026, wood, 0, MG, 0.006);  // carved handle
  for(const x of [-0.035, -0.07, -0.105]) add(C(0.004, 0.029, 8), brass, x, 0, 0, MG).rotation.x = Math.PI/2;
  A(new THREE.TorusGeometry(0.014, 0.0025, 5, 12), web, -0.153, -0.012, 0, MG);        // lanyard
  const mt = x => m0.clone().addScaledVector(m1.clone().sub(m0).normalize(), x);
  const bs = ribbon(CH, [mt(0.02).add(V(0.02, 0, 0)), V(-0.05, 0.28, -0.135), V(0.05, 0.26, -0.135), V(0.14, 0.17, -0.085), V(0.17, 0.09, 0.03), V(0.13, 0.05, 0.14), V(0.0, 0.03, 0.2), V(-0.12, 0.01, 0.15), mt(0.3).add(V(0.02, 0, 0))], 0.024, 0.005, leather, {targets:T, n:48});
  onRibbon(bs, 17, rbox(0.007, 0.03, 0.034, 0.003), brass, 0.002); onRibbon(bs, 22, rbox(0.006, 0.01, 0.03, 0.002), leaD, 0.002);

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
