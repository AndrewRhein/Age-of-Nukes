// Indonesian special forces trooper - red beret, flowing-stripe jungle uniform, SS2 rifle slung behind the
// left shoulder, saluting. Built on the shared jointed base body. Axes: +X front, +Y up, +Z his right.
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
const FIST = [0.192, 0.10, -0.165];                           // left fist on the sling (chest coordinates)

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
  // body attitude: at attention, heels together, right hand at the beret, left fist on the rifle sling
  J.hips.position.set(0, 0.961, 0);
  J.spine.rotation.set(0, 0, 2*D);
  J.chest.rotation.set(0, 0, 2*D);
  J.neck.rotation.set(0, 0, -3*D);
  J.head.rotation.set(0, 0, -1*D);
  J.l_clavicle.rotation.set(0, 4*D, 0);
  J.r_clavicle.rotation.set(-6*D, 6*D, 0);
  ik2(J.l_thigh, J.l_shin, V(-0.005, 0.095, -0.078), V(1, 0, -0.25), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.005, 0.095, 0.078), V(1, 0, 0.25), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 20*D, 0)); setWQ(J.r_foot, qEuler(0, -20*D, 0));
  root.updateMatrixWorld(true);
  // hand basis from wrist->fingertip direction f and palm normal n (world)
  const handQ = (f, n, s) => { const Y = f.clone().normalize().negate(), Z = n.clone().multiplyScalar(-s); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z)); };
  // salute: flat hand in line with the forearm, forefinger at the beret rim over the right eye
  for(const f of Object.keys(FING)){ J['r_'+f].rotation.set(3*D, 0, {index:2, middle:0, ring:-1, pinky:-3}[f]*D); J['r_'+f+'2'].rotation.set(3*D, 0, 0); }
  J.r_thumb.rotation.set(6*D, 0, 10*D, 'ZXY'); J.r_thumb2.rotation.set(4*D, 0, -10*D);
  const tip = J.head.localToWorld(V(0.096, 0.108, 0.096)), f = V(-0.10, 0.27, -0.34).normalize();
  const rw = tip.clone().addScaledVector(f, -0.187);
  ik2(J.r_upperarm, J.r_forearm, rw, V(0.42, -0.32, 0.8), LUA, LFA, 1);
  setWQ(J.r_hand, handQ(f, V(0.42, -0.85, -0.2), 1));
  // left fist closed round the sling in front of the shoulder
  { const curl = {index:[74, 84], middle:[78, 88], ring:[80, 88], pinky:[82, 86]};
    for(const k of Object.keys(FING)){ J['l_'+k].rotation.set(-curl[k][0]*D, 0, 0); J['l_'+k+'2'].rotation.set(-curl[k][1]*D, 0, 0); }
    J.l_thumb.rotation.set(-60*D, 0, 34*D, 'ZXY'); J.l_thumb2.rotation.set(-36*D, 0, 0); }
  const q = handQ(V(-0.12, 0.42, 0.9), V(-1, 0, -0.1), -1), grip = J.chest.localToWorld(V(...FIST));
  const lw = grip.clone().sub(V(0.0, -0.075, 0.03).applyQuaternion(q));
  ik2(J.l_upperarm, J.l_forearm, lw, V(-0.35, -0.75, -0.75), LUA, LFA, 1);
  setWQ(J.l_hand, q); root.updateMatrixWorld(true);
  // rifle slung muzzle-up behind the left shoulder: right side outward, sights to his left
  const rifle = joint('rifle', 'chest', 0, 0, 0);
  const X = V(-0.05, 1, -0.10).normalize(), Zr = V(-1, 0, -0.06); Zr.sub(X.clone().multiplyScalar(Zr.dot(X))).normalize();
  const W = new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Zr, X), Zr); W.setPosition(-0.184, 1.10, -0.14);
  const L = J.chest.matrixWorld.clone().invert().multiply(W); L.decompose(rifle.position, rifle.quaternion, new THREE.Vector3());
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
  id:'id-kopassus', nation:'Indonesia', name:'Indonesian Kopassus Trooper',
  role:'Special forces trooper: red beret, SS2 rifle slung, saluting',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // flowing-stripe jungle pattern: long wavering brush strokes that taper and fork, drawn from scratch
  function tiger(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    const stroke = (x0, y0, L, w, ph, sl) => { const up = [], dn = [];
      for(let i=0;i<=22;i++){ const t = i/22, x = x0 + L*t, y = y0 + sl*L*t + Math.sin(ph + t*7)*w*0.55 + Math.sin(ph*2 + t*17)*w*0.22;
        const h = w*Math.pow(Math.sin(Math.PI*Math.min(1, 0.04 + t*0.94)), 0.6)*(0.6 + 0.4*Math.sin(ph*3 + t*11)); up.push([x, y - h/2]); dn.unshift([x, y + h/2]); }
      for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); up.concat(dn).forEach(([x, y], i) => i ? g.lineTo(x+ox, y+oy) : g.moveTo(x+ox, y+oy)); g.closePath(); g.fill(); } };
    cols.forEach(([c, rows, w, len]) => { g.fillStyle = c;
      for(let k=0;k<rows;k++) for(let j=0;j<2;j++){ const x = r()*n, y = (k + r()*0.9)/rows*n, ph = r()*9, L = len*(0.6 + r()*0.8), sl = (r()-0.5)*0.16;
        stroke(x, y, L, w*(0.7 + r()*0.6), ph, sl); stroke(x + L*0.4, y + w*0.6, L*0.5, w*0.5, ph + 1, sl + 0.14); } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = tiger(11, '#a19c6b', [['#66743d', 9, 34, 300], ['#6d4a2c', 8, 24, 260], ['#23241c', 9, 17, 250]], '#6b6a42');
  const cover = uni;
  const beretM = paint(0xa81f28, sm({roughness:0.95})), beretD = paint(0x861820, sm()), scarf = paint(0x9b1d26, sm());
  const web = paint(0x4d5238, sm()), webD = paint(0x3a3e2b, sm()), pch = paint(0x565b3f, sm()), rope = paint(0xb79f6d, sm()), ropeD = paint(0x937c50, sm());
  const skin = paint(0xa87350, sm({roughness:0.76})), skinD = paint(0x7c5038, sm()), lip = paint(0x8f5747, sm()), brow = M(0x17130f, sm());
  const eyeW = M(0xe6ded0, sm({roughness:0.4})), eyeD = M(0x1d120b, sm({roughness:0.3})), nail = paint(0xc08f72, sm());
  const bootM = paint(0x34322f, sm({roughness:0.6})), bootD = paint(0x44413c, sm()), sole = M(0x201e1c, sm()), lace = M(0xd9d4c4, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x34373a, sm({roughness:0.5})), gunD = M(0x1f2122, sm({roughness:0.6})), poly = paint(0x34362f, sm());
  const metal = M(0x7c8082, sm({roughness:0.4})), brass = M(0xc2a24e, sm({roughness:0.35})), rub = M(0x1d1d1d, sm()), leather = paint(0x4a3526, sm());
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
  // PELVIS, ABDOMEN and CHEST: striped field jacket
  // =====================================================================
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);
  const hipM = A(lathe([[0.170,-0.088],[0.184,-0.08],[0.184,-0.06],[0.176,0.0],[0.164,0.05],[0.158,0.085],[0.0004,0.086]], 28).scale(0.7, 1, 1), uni, -0.004, 0, 0, H);
  A(lathe([[0.178,-0.092],[0.189,-0.088],[0.188,-0.072],[0.182,-0.07]], 28).scale(0.7, 1, 1), uni, -0.004, 0, 0, H);        // hem
  A(rbox(0.008, 0.1, 0.03, 0.003), uni, 0.124, -0.02, 0.006, H); for(const y of [-0.05, -0.01]) add(C(0.006, 0.004, 10), webD, 0.129, y, 0.006, H).rotation.z = Math.PI/2;
  A(lathe([[0.158,0.046],[0.172,0.048],[0.172,0.09],[0.158,0.092]], 28).scale(0.7, 1, 1), web, -0.004, 0, 0, H);           // webbing belt
  A(rbox(0.012, 0.046, 0.056, 0.004), brass, 0.12, 0.069, 0, H); A(rbox(0.006, 0.03, 0.04, 0.002), metal, 0.1265, 0.069, 0, H);
  for(const y of [0.056, 0.082]) for(let i=0;i<14;i++) onEll(add(C(0.0028, 0.003, 6), brass, 0, 0, 0, H), 0.1165, 0.172, 20 + i*24.6, y, 0.001).rotation.z = Math.PI/2;   // eyelets
  const bE = [0.12, 0.173], P = (geo, m, th, y, o) => onEll(A(geo, m, 0, 0, 0, H), ...bE, th, y, o);
  for(const th of [40, -40]){                                                          // twin magazine pouches at the front
    P(rbox(0.05, 0.115, 0.09, 0.01), pch, th, 0.015, 0.022); P(rbox(0.056, 0.036, 0.096, 0.007), web, th, 0.066, 0.023);
    for(const k of [-1, 1]){ P(rbox(0.005, 0.045, 0.014, 0.002), webD, th + k*8, 0.05, 0.05); P(C(0.0055, 0.004, 8), brass, th + k*8, 0.036, 0.0535).rotation.z = Math.PI/2; }
    P(rbox(0.004, 0.09, 0.004, 0.0015), webD, th, 0.005, 0.0475); }
  P(C(0.054, 0.13, 16).scale(0.62, 1, 1), pch, 142, 0.01, 0.034); P(C(0.056, 0.03, 16).scale(0.64, 1, 1), web, 142, 0.062, 0.034); P(C(0.017, 0.026, 12), blk, 142, 0.088, 0.034);  // canteen
  P(rbox(0.004, 0.06, 0.016, 0.0015), webD, 142, 0.035, 0.07); P(C(0.006, 0.004, 8), brass, 142, 0.02, 0.0715).rotation.z = Math.PI/2;
  // coil of climbing rope on the right hip, hung from a snap link
  { const cg = new THREE.Group(); H.add(cg); onEll(cg, ...bE, 92, -0.045, 0.034);
    for(let i=0;i<5;i++){ const t = A(new THREE.TorusGeometry(0.066 + (i%2)*0.007, 0.0075, 6, 26), i%2 ? ropeD : rope, -0.018 + i*0.009, (i%3)*0.003, 0, cg); t.rotation.y = Math.PI/2; t.scale.y = 1.25; }
    for(const a of [-0.5, 0, 0.5]) A(rbox(0.056, 0.013, 0.034, 0.005), rope, 0, 0.086 - Math.abs(a)*0.012, 0.022*a*2, cg).rotation.x = -a;
    const sl = add(new THREE.TorusGeometry(0.016, 0.0035, 6, 16), metal, 0, 0.106, 0, cg); sl.rotation.y = Math.PI/2; sl.scale.y = 1.5; }
  // fighting knife on the left hip
  { const kg = new THREE.Group(); H.add(kg); onEll(kg, ...bE, -88, -0.085, 0.024); A(rbox(0.008, 0.1, 0.026, 0.002), webD, -0.012, 0.09, 0, kg); kg.rotation.x = 0; 
    A(rbox(0.016, 0.19, 0.036, 0.005), leather, 0, -0.065, 0, kg); A(rbox(0.018, 0.02, 0.04, 0.003), metal, 0, -0.155, 0, kg); A(rbox(0.02, 0.018, 0.04, 0.003), webD, 0, 0.015, 0, kg);
    A(rbox(0.02, 0.008, 0.052, 0.003), metal, 0, 0.035, 0, kg); A(C(0.0105, 0.1, 10), blk, 0, 0.088, 0, kg); for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.0108, 0.002, 5, 12).rotateX(Math.PI/2), gunD, 0, 0.056 + i*0.02, 0, kg); A(C(0.013, 0.012, 10), metal, 0, 0.142, 0, kg); }

  const SP = J.spine;
  const spineM = A(lathe([[0,-0.075],[0.158,-0.07],[0.162,-0.03],[0.156,0.05],[0.15,0.09],[0.14,0.14],[0,0.15]], 28).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.111, 0.03, 0.006, SP); add(C(0.006, 0.004, 10), webD, 0.1165, 0.03, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  const chestM = A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 28).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // front placket, buttons, two flapped chest pockets, name strips
  { let prev = null; for(const [y, x] of [[-0.09, 0.103], [-0.02, 0.109], [0.07, 0.115], [0.14, 0.117], [0.19, 0.113], [0.228, 0.101]]){ const p = V(x, y, 0.004); if(prev) strap(CH, prev, p, 0.03, 0.006, uni, V(1, 0, 0), 0.003); prev = p; } }
  for(const [y, x] of [[-0.05, 0.111], [0.03, 0.1165], [0.11, 0.1205]]) add(C(0.006, 0.004, 10), webD, x, y, 0.004, CH).rotation.z = Math.PI/2;
  for(const s of [-1,1]){ const O = [0.1135, 0.172], q = (g, m, th, y, o) => onEll(A(g, m, 0, 0, 0, CH), ...O, th*s, y, o);
    q(rbox(0.012, 0.1, 0.082, 0.004), uni, 36, 0.052, 0.004); q(rbox(0.012, 0.03, 0.088, 0.004), uni, 36, 0.105, 0.008); q(rbox(0.004, 0.09, 0.012, 0.0015), uni, 36, 0.045, 0.011);
    q(C(0.0055, 0.004, 8), webD, 36, 0.098, 0.0155).rotation.z = Math.PI/2; q(rbox(0.005, 0.018, 0.08, 0.002), webD, 36, 0.134, 0.002); }
  // open collar with a red neck scarf
  A(lathe([[0.052,0.25],[0.066,0.256],[0.069,0.288],[0.064,0.306],[0.056,0.304]], 20).scale(0.92, 1, 1.0), scarf, -0.002, 0, 0, CH);
  A(ell(0.014, 0.03, 0.03, 12, 8), scarf, 0.06, 0.262, 0, CH); A(ell(0.012, 0.014, 0.015, 10, 8), beretD, 0.069, 0.278, 0, CH);
  A(new THREE.CylinderGeometry(0.069, 0.079, 0.036, 22, 1, true, Math.PI/2 + 0.42, Math.PI*2 - 0.84).scale(0.96, 1, 1.04), Object.assign(uni.clone(), {side:THREE.DoubleSide}), -0.006, 0.276, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.007, 0.036, 0.055, 0.003), uni, 0.07, 0.247, 0.052*s, CH); c.rotation.set(0.35*s, -0.55*s, 0.55); }
  // compact butt pack in the small of the back
  A(rbox(0.075, 0.12, 0.17, 0.018), pch, -0.158, 0.035, 0.03, H); A(rbox(0.082, 0.04, 0.178, 0.012), web, -0.159, 0.085, 0.03, H);
  for(const z of [-0.025, 0.085]){ A(rbox(0.006, 0.1, 0.018, 0.002), webD, -0.197, 0.045, z, H); A(rbox(0.008, 0.016, 0.024, 0.002), blk, -0.2, 0.03, z, H); }

  // =====================================================================
  // NECK and HEAD: moustache, red beret pulled down to the right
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

  for(const s of [-1,1]){ const mo = A(rbox(0.007, 0.0085, 0.026, 0.0035), brow, 0.0975, 0.0305, 0.012*s, HD); mo.rotation.set(0.22*s, 0.16*s, 0); }
  patch(SK, SR, 1.018, Math.PI - 1.4, Math.PI + 1.4, 1.2, 2.08, brow, HD);               // cropped hair
  for(const s of [-1,1]) patch(SK, SR, 1.014, s > 0 ? 1.15 : -1.8, s > 0 ? 1.8 : -1.15, 1.2, 1.72, brow, HD);   // sideburns
  const bc = V(0.006, 0.122, 0), bandP = (ph, y, k=1) => V(bc.x + 0.101*k*Math.cos(ph), y + 0.012*Math.cos(ph) , bc.z + 0.083*k*Math.sin(ph));
  const bandRing = (y, k, r, mat, p0, p1) => { const pts = []; for(let j=0;j<=32;j++) pts.push(bandP(p0 + (p1-p0)*j/32, y, k)); return A(tube(pts, r, 60, 6), mat, 0, 0, 0, HD); };
  for(const y of [0.114, 0.121, 0.128]) bandRing(y, 1.0, 0.0052, blk, 158*D, 448*D);      // leather rim (hidden where the cloth hangs over it)
  for(const s of [-1,1]) for(const y of [0.1145, 0.121, 0.1275]) bandRing(y, 1.02, 0.0058, team, s*42*D, s*(s > 0 ? 88 : 148)*D);   // team-colour band
  { // crown: rises from the rim, stiff at the front left, falls over the right side and back
    const prof = [[1.0, 0.0], [1.05, 0.012], [1.16, 0.03], [1.2, 0.045], [1.1, 0.06], [0.85, 0.071], [0.5, 0.076], [0.0, 0.077]], nP = 44, pos = [], idx = [];
    const fall = V(-0.45, 0, 0.89);
    prof.forEach(([k, h], i) => { for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, b = bandP(ph, 0.13), dx = Math.cos(ph), dz = Math.sin(ph), t = dx*fall.x + dz*fall.z, w = Math.min(1, h/0.05);
      const out = i === 0 ? 1 : 1 + (k - 1)*(k > 1 ? 0.7 + 1.5*Math.max(0, t) : 1);
      const drop = w*(0.075*Math.pow(Math.max(0, t), 1.5)*Math.max(0, Math.min(1, k)) + 0.02*t*Math.min(1, k)) - w*0.022*Math.max(0, dx*0.8 - dz*0.6)*Math.min(1, k);
      const wr = 0.0025*Math.sin(ph*9 + i*1.7)*w*(k > 0.6 ? 1 : 0);
      const p = V(bc.x + (b.x - bc.x)*out + fall.x*0.018*w, b.y + h - drop + wr, b.z*out + fall.z*0.018*w);
      const sk = V(...SK), q = p.clone().sub(sk), e = Math.sqrt((q.x/SR[0])**2 + (q.y/SR[1])**2 + (q.z/SR[2])**2); if(e < 1.09) p.copy(sk).addScaledVector(q, 1.09/e);   // cloth rests on the skull
      pos.push(p.x, p.y, p.z); } });
    for(let i=0;i<prof.length-1;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bm = beretM.clone(); bm.side = THREE.DoubleSide; bm.userData = beretM.userData; add(cuv(g), bm, 0, 0, 0, HD).name = 'beret'; }
  { const a = -0.45, p = bandP(a, 0.158, 1.05), bg = new THREE.Group(); HD.add(bg); bg.position.copy(p); bg.rotation.set(0, -a, 0.0);   // plain metal badge on a dark backing
    A(rbox(0.014, 0.044, 0.036, 0.004), blk, -0.003, 0, 0, bg); A(rbox(0.006, 0.028, 0.022, 0.002), brass, 0.005, 0.0, 0, bg); add(C(0.007, 0.005, 10), metal, 0.008, 0.001, 0, bg).rotation.z = Math.PI/2; }
  for(const s of [-1,1]) strap(HD, bandP(Math.PI + 0.06*s, 0.112, 1.03), bandP(Math.PI + 0.12*s, 0.078, 1.0), 0.007, 0.003, blk, V(-1, 0, 0));   // ribbon tails

  // =====================================================================
  // ARMS and bare HANDS
  // =====================================================================
  const clavM = [];
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    clavM.push(A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, 0, 0.08*s, CL));
    A(ell(0.056, 0.068, 0.054, 16, 12), uni, 0, -0.03, 0.004*s, UA);
    A(capsule(LUA, 0.052, 0.043, 16, [[0.054,-0.11],[0.049,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    onLimb(A(rbox(0.010, 0.075, 0.065, 0.004), uni, 0, 0, 0, UA), s, 20, -0.115, 0.053); onLimb(A(rbox(0.012, 0.026, 0.07, 0.004), uni, 0, 0, 0, UA), s, 20, -0.075, 0.056);
    onLimb(A(rbox(0.004, 0.03, 0.045, 0.0015), webD, 0, 0, 0, UA), s, 20, -0.12, 0.0595);             // blank patch
    A(new THREE.CylinderGeometry(0.0575, 0.0565, 0.036, 18).scale(1, 1, 0.96), team, 0, -0.19, 0, UA);  // armband
    onLimb(A(ell(0.009, 0.055, 0.033, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);
    A(capsule(LFA, 0.044, 0.034, 16, [[0.046,-0.06],[0.041,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.0385, 0.0395, 0.034, 16), uni, 0, -0.235, 0, FAr);
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.235, 0.0395); onLimb(add(C(0.0045, 0.004, 8), webD, 0, 0, 0, FAr), s, -30, -0.235, 0.0435).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.044], [-0.08, 0.045], [-0.21, 0.037]]); limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);
    A(new THREE.CylinderGeometry(0.031, 0.030, 0.05, 14).scale(1, 1, 0.82), skin, 0, -0.002, 0, HA);
    A(rbox(0.076, 0.088, 0.027, 0.012), skin, 0, -0.052, 0, HA); A(ell(0.018, 0.03, 0.015, 10, 8), skin, 0.024, -0.036, -0.008*s, HA); A(ell(0.014, 0.032, 0.011, 10, 8), skin, -0.024, -0.05, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [fx, fy, l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.94, 10), skin, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.94, r*0.8, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(0.007, 0.008, 0.005, 8, 6), skin, fx, fy + 0.004, 0.0115*s, HA); A(rbox(r*1.0, 0.009, 0.003, 0.001), nail, 0, -l2*0.88, r*0.78*s, J[p+f+'2']); }
    A(capsule(0.04, 0.0125, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
  }

  // =====================================================================
  // LEGS and high black boots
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

  // drop-leg pistol holster on the right thigh
  { const TH = J.r_thigh, g = new THREE.Group(); TH.add(g); onLimb(g, 1, -14, -0.21, 0.096);
    A(rbox(0.012, 0.16, 0.085, 0.006), webD, -0.004, 0, 0, g); A(rbox(0.034, 0.125, 0.05, 0.009), blk, 0.016, -0.02, 0, g); A(rbox(0.028, 0.05, 0.036, 0.005), gunD, 0.016, 0.06, -0.008, g).rotation.x = 0.2;
    A(rbox(0.036, 0.014, 0.054, 0.003), web, 0.016, 0.012, 0, g); A(rbox(0.004, 0.02, 0.014, 0.0015), metal, 0.036, 0.012, 0.01, g); strap(g, V(-0.002, 0.06, 0), V(0.0, 0.24, 0), 0.03, 0.006, web, V(1, 0, 0));
    for(const y of [-0.15, -0.26]) A(new THREE.CylinderGeometry(y < -0.2 ? 0.0815 : 0.0905, y < -0.2 ? 0.0795 : 0.0885, 0.022, 18).scale(1, 1, 0.93), web, 0, y, 0, TH); }

  // =====================================================================
  // SS2 RIFLE (joint 'rifle', slung on the chest bone). x along the bore, y up, z the rifle's right.
  // =====================================================================
  const R = J.rifle;
  A(rbox(0.235, 0.036, 0.034, 0.005), gun, 0.09, 0.006, 0, R);                       // stamped upper receiver
  A(rbox(0.19, 0.036, 0.029, 0.004), gun, 0.075, -0.028, 0, R);                      // alloy lower
  A(rbox(0.066, 0.034, 0.032, 0.004), gun, 0.135, -0.05, 0, R);                      // magazine well
  extrude([[0.108,-0.06],[0.164,-0.06],[0.17,-0.11],[0.183,-0.16],[0.203,-0.208],[0.148,-0.226],[0.129,-0.175],[0.114,-0.12]], 0.025, gunD, 0, R, 0.003);
  A(rbox(0.064, 0.009, 0.03, 0.003), gun, 0.1765, -0.219, 0, R).rotation.z = 0.31;
  for(const s of [-1,1]) for(const k of [0, 1]) strap(R, V(0.128 + k*0.02, -0.08, 0.0125*s), V(0.143 + k*0.02, -0.165, 0.0125*s), 0.005, 0.003, gun, V(0, 0, s));
  extrude([[0.02,-0.042],[0.062,-0.042],[0.052,-0.075],[0.03,-0.152],[-0.014,-0.152],[-0.002,-0.105],[0.008,-0.072]], 0.03, poly, 0, R, 0.006);  // pistol grip
  for(let i=0;i<4;i++) A(rbox(0.036, 0.003, 0.0325, 0.001), blk, 0.027 - i*0.006, -0.085 - i*0.016, 0, R).rotation.z = -0.1;
  A(rbox(0.06, 0.005, 0.012, 0.002), gun, 0.082, -0.078, 0, R); A(rbox(0.005, 0.03, 0.012, 0.002), gun, 0.111, -0.064, 0, R); A(rbox(0.004, 0.022, 0.006, 0.0015), metal, 0.076, -0.06, 0, R).rotation.z = 0.2;
  A(rbox(0.075, 0.016, 0.003, 0.001), gunD, 0.12, 0.012, 0.0175, R); A(rbox(0.15, 0.005, 0.004, 0.001), gunD, 0.09, 0.0, 0.018, R);   // ejection port, cocking slot
  add(C(0.005, 0.022, 8), gun, 0.15, 0.012, 0.028, R).rotation.x = Math.PI/2; add(C(0.0075, 0.012, 10), blk, 0.15, 0.012, 0.042, R).rotation.x = Math.PI/2;                             // cocking handle
  for(const s of [-1,1]){ add(C(0.0065, 0.004, 10), gunD, 0.035, -0.024, 0.016*s, R).rotation.x = Math.PI/2; for(const x of [0.0, 0.1, 0.16]) add(C(0.003, 0.003, 6), metal, x, -0.03, 0.0155*s, R).rotation.x = Math.PI/2; }
  A(rbox(0.19, 0.008, 0.02, 0.002), gun, 0.085, 0.027, 0, R); for(let i=0;i<10;i++) A(rbox(0.007, 0.004, 0.021, 0.001), gunD, 0.0 + i*0.0185, 0.032, 0, R);                             // top rail
  A(rbox(0.026, 0.024, 0.024, 0.003), gunD, 0.0, 0.04, 0, R); add(new THREE.TorusGeometry(0.007, 0.0025, 6, 12), gunD, 0.0, 0.056, 0, R).rotation.y = Math.PI/2;                         // rear sight
  // ribbed handguard with cooling holes, gas tube, front sight tower
  extrude([[0.205,0.026],[0.42,0.02],[0.42,-0.03],[0.205,-0.036]], 0.046, poly, 0, R, 0.009);
  for(let i=0;i<8;i++) A(rbox(0.008, 0.056, 0.049, 0.004), blk, 0.225 + i*0.025, -0.0055, 0, R);
  for(let i=0;i<5;i++) add(C(0.0042, 0.05, 8), gunD, 0.2375 + i*0.0375, 0.012, 0, R).rotation.x = Math.PI/2;
  add(C(0.0075, 0.07, 10), gun, 0.445, 0.02, 0, R).rotation.z = Math.PI/2; add(cyl(0.0082, 0.0095, 0.26, 12), gun, 0.54, 0, 0, R).rotation.z = -Math.PI/2;
  extrude([[0.445,-0.012],[0.49,-0.012],[0.486,0.03],[0.474,0.058],[0.458,0.058],[0.45,0.03]], 0.018, gunD, 0, R, 0.002);
  for(const s of [-1,1]) A(rbox(0.014, 0.022, 0.003, 0.001), gunD, 0.466, 0.066, 0.008*s, R); A(rbox(0.003, 0.016, 0.003, 0.001), metal, 0.466, 0.063, 0, R);
  add(C(0.0125, 0.055, 12), gunD, 0.67, 0, 0, R).rotation.z = Math.PI/2; for(let k=0;k<4;k++) A(rbox(0.03, 0.004, 0.004, 0.001), metal, 0.675, 0.0115*Math.cos(k*1.57), 0.0115*Math.sin(k*1.57), R); add(C(0.0145, 0.006, 12), gun, 0.643, 0, 0, R).rotation.z = Math.PI/2;
  // side-folding skeleton stock
  A(rbox(0.03, 0.046, 0.034, 0.004), gunD, -0.034, -0.004, 0, R); add(C(0.007, 0.052, 10), metal, -0.04, -0.004, 0, R).rotation.x = 0;
  rod(R, V(-0.04, 0.004, 0), V(-0.255, 0.0, 0), 0.0125, poly, 10); rod(R, V(-0.045, -0.02, 0), V(-0.25, -0.092, 0), 0.0085, gun, 10); rod(R, V(-0.165, 0.0, 0), V(-0.175, -0.062, 0), 0.006, gun, 8);
  A(rbox(0.018, 0.128, 0.034, 0.005), rub, -0.262, -0.045, 0, R); for(let i=0;i<4;i++) A(rbox(0.004, 0.005, 0.035, 0.001), gunD, -0.271, -0.085 + i*0.026, 0, R);
  const SF = V(0.44, -0.004, -0.026), SB = V(-0.215, -0.084, -0.014);                // sling loops on the left side
  for(const p of [SF, SB]){ add(new THREE.TorusGeometry(0.013, 0.0028, 6, 12), metal, p.x, p.y, p.z, R).rotation.y = Math.PI/2; A(rbox(0.014, 0.012, 0.016, 0.002), gunD, p.x, p.y + 0.01, p.z + 0.01, R); }

  // =====================================================================
  // BULK: thicken each part around its own bone (joints stay put)
  // =====================================================================
  const BULK = {hips:[1.26,1.2], spine:[1.26,1.16], chest:[1.28,1.18], neck:[1.08,1.06], clavicle:[1.24,1.45],
    upperarm:[1.2,1.2], forearm:[1.18,1.18], thigh:[1.2,1.2], shin:[1.14,1.14], foot:[1.06,1.06], toes:[1.06,1.06]};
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
  // LOAD HARNESS laid on the finished jacket, and the rifle sling: over the left shoulder, through the
  // left fist, back under the arm to the stock
  // =====================================================================
  const T = [chestM, spineM, clavM[0], clavM[1]];
  for(const s of [-1,1]){
    const rb = ribbon(CH, [V(0.17, -0.19, 0.12*s), V(0.17, -0.02, 0.105*s), V(0.16, 0.13, 0.105*s), V(0.09, 0.27, 0.11*s), V(-0.02, 0.3, 0.105*s), V(-0.12, 0.23, 0.085*s), V(-0.17, 0.12, 0.05*s), V(-0.17, 0.0, 0.03*s), V(-0.16, -0.19, 0.06*s)], 0.036, 0.006, web, {targets:T, n:52});
    onRibbon(rb, 11, rbox(0.01, 0.026, 0.046, 0.003), metal, 0.002); onRibbon(rb, 13, rbox(0.006, 0.03, 0.026, 0.002), webD, 0.003);
    onRibbon(rb, 23, rbox(0.014, 0.09, 0.052, 0.005), pch, 0.003); onRibbon(rb, 40, rbox(0.009, 0.022, 0.044, 0.003), metal, 0.002);
    if(s > 0){ onRibbon(rb, 16, rbox(0.022, 0.06, 0.036, 0.006), blk, 0.012); onRibbon(rb, 16, rbox(0.004, 0.022, 0.02, 0.0015), metal, 0.024); } }
  ribbon(CH, [V(-0.17, 0.09, -0.05), V(-0.17, 0.09, 0), V(-0.17, 0.09, 0.05)], 0.03, 0.006, webD, {targets:T, n:8});
  root.updateMatrixWorld(true);
  { const fr = toL(CH, R.localToWorld(SF.clone())), bk = toL(CH, R.localToWorld(SB.clone())), F = V(...FIST);
    const sg = ribbon(CH, [fr, V(-0.1, 0.292, -0.178), V(0.0, 0.302, -0.17), V(0.09, 0.25, -0.17), F.clone().add(V(0.0, 0.09, 0.0)), F, F.clone().add(V(-0.012, -0.085, -0.008)), V(0.06, -0.06, -0.205), V(-0.06, -0.14, -0.222), V(-0.15, -0.2, -0.19), bk], 0.028, 0.004, leather, {centre:V(-0.03, 0.08, -0.19), n:70});
    onRibbon(sg, 52, rbox(0.008, 0.02, 0.036, 0.003), metal, 0.0); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
