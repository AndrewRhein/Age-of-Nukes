// Oil rig worker (roughneck) — jointed figure: oil-stained red coveralls, full-brim aluminium hard hat, thick gloves,
// giant 1.2 m pipe wrench over the right shoulder, left fist on the hip. Axes: +X front, +Y up, +Z his right.
(function(){
const D = Math.PI / 180;
const LUA = 0.30, LFA = 0.26, LTH = 0.425, LSH = 0.40, HIPY = 0.945, SHZ = 0.192;
const WGRIP = 0.13;                                          // hand position along the wrench handle, from its end
function pose({THREE, V, J, root, ik2, grip, fingers, carry, setWQ, qEuler}){
  J.hips.rotation.set(3*D, 4*D, 1*D); J.spine.rotation.set(-3*D, 3*D, 1*D); J.chest.rotation.set(-2*D, 3*D, -1*D);
  J.neck.rotation.set(0, -4*D, -2*D); J.head.rotation.set(0, -12*D, 1*D); J.head.position.y = 0.094;
  ik2(J.l_thigh, J.l_shin, V(0.05, 0.095, -0.215), V(1, 0, -0.45), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.03, 0.095, 0.17), V(1, 0, 0.4), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 24*D, 0)); setWQ(J.r_foot, qEuler(0, -16*D, 0)); root.updateMatrixWorld(true);
  // wrench rests on the shoulder at S, handle end low in front, jaws high behind
  const S = J.chest.localToWorld(V(-0.01, 0.326, 0.178)), q = new THREE.Quaternion(), dir = V(-0.80, 0.56, 0.15).normalize();
  const Yw = V(0,1,0); Yw.sub(dir.clone().multiplyScalar(Yw.dot(dir))).normalize();
  q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, Yw, new THREE.Vector3().crossVectors(dir, Yw)));
  const W = new THREE.Matrix4().compose(S.clone().addScaledVector(dir, -0.50), q, V(1,1,1));
  grip('r_', V(WGRIP, 0, 0).applyMatrix4(W), dir, V(-0.35, -0.9, 0.55));
  fingers('r_', {index:[64,72], middle:[68,76], ring:[70,78], pinky:[72,78]}, [52, 24, 38]);
  carry('tool', 'r_hand', W);
  // left fist planted on the hip, elbow out
  ik2(J.l_upperarm, J.l_forearm, J.hips.localToWorld(V(0.0, 0.12, -0.298)), V(-0.45, 0.0, -1), LUA, LFA, 1);
  const Y = V(-0.12, 0.42, -0.9).normalize(), Z = V(-0.45, -0.8, -0.2); Z.sub(Y.clone().multiplyScalar(Z.dot(Y))).normalize();
  setWQ(J.l_hand, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z)));
  fingers('l_', {index:[80,92], middle:[84,94], ring:[86,94], pinky:[86,94]}, [56, 20, 50]); root.updateMatrixWorld(true);
}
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
  joint('hips', null, 0, HIPY, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.012, 0.112, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, SHZ*s);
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
  // close a hand round a bar: P = point on the bar, axis = bar direction on the thumb side
  function grip(p, P, axis, pole){
    const s = p === 'r_' ? 1 : -1, X = axis.clone().normalize(), off = V(-0.004, -0.072, -0.030*s);
    let W = P.clone(); const m = new THREE.Matrix4(), a = V(0,0,0), b = V(0,0,0);
    for(let i=0;i<8;i++){
      ik2(J[p+'upperarm'], J[p+'forearm'], W, pole, LUA, LFA, 1);
      J[p+'forearm'].getWorldPosition(a); J[p+'hand'].getWorldPosition(b);
      const Y = a.clone().sub(b); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
      m.makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y));
      W = P.clone().sub(off.clone().applyMatrix4(m));
    }
    ik2(J[p+'upperarm'], J[p+'forearm'], W, pole, LUA, LFA, 1);
    setWQ(J[p+'hand'], new THREE.Quaternion().setFromRotationMatrix(m)); root.updateMatrixWorld(true);
  }
  function fingers(p, curl, thumb){
    const s = p === 'r_' ? 1 : -1;
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*thumb[0]*D, 0, thumb[1]*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*thumb[2]*D, 0, 0);
  }
  // hang a carried object (world matrix W) on a hand joint
  function carry(name, parent, W){
    root.updateMatrixWorld(true);
    const g = joint(name, parent, 0, 0, 0), sc = V(1,1,1);
    new THREE.Matrix4().copy(J[parent].matrixWorld).invert().multiply(W).decompose(g.position, g.quaternion, sc);
    root.updateMatrixWorld(true); return g;
  }
  pose({THREE, V, J, root, ik2, grip, fingers, carry, setWQ, qEuler});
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
  id:'oilworker', name:'Oil Rig Worker', nation:'United States',
  role:'Works the oil derrick and wellhead',
  skeleton: SKEL,
  build(K){
  const {THREE, add, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const sm = o => Object.assign({flatShading:false}, o || {});
  const team = mats.team;

  // ---------- geometry helpers ----------
  const TILE = 0.085;                                        // size of one cloth-pattern repeat (m)
  function clothUV(g){                                       // round shapes wrap the pattern, boxes project it
    const p = g.attributes.position, uv = g.attributes.uv; g.computeBoundingBox(); const b = g.boundingBox;
    if(/Lathe|Sphere|Cylinder/.test(g.type)){ const reps = Math.max(1, Math.round(Math.PI*((b.max.x-b.min.x)+(b.max.z-b.min.z))/2/TILE));
      for(let i=0;i<p.count;i++) uv.setXY(i, uv.getX(i)*reps, p.getY(i)/TILE); return g; }
    const nn = g.attributes.normal, o = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      const q = ay>=ax && ay>=az ? [x,z] : ax>=az ? [z,y] : [x,y]; o[i*2] = q[0]/TILE; o[i*2+1] = q[1]/TILE; }
    g.setAttribute('uv', new THREE.BufferAttribute(o, 2)); return g;
  }
  const A = (geo, mat, x, y, z, parent) => { if(mat.userData && mat.userData.cloth) clothUV(geo); return add(geo, mat, x, y, z, parent); };
  const lathe = (pts, seg=18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.0004), p[1])), seg);   // bottom to top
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
  const C = (r, h, n=12) => cyl(r, r, h, n);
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
  function strapPath(parent, pts, w, t, mat, centre, ext=0.006){
    for(let i=0;i<pts.length-1;i++){ const mid = pts[i].clone().add(pts[i+1]).multiplyScalar(0.5);
      strap(parent, pts[i], pts[i+1], w, t, mat, mid.clone().sub(centre), ext); }
  }
  const tube = (pts, r, seg=20, rs=6, closed=false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, rs, closed);
  // place a mesh on a limb surface: ang 0 = lateral, 90 = front, -90 = back; thickness along local X
  function onLimb(mesh, s, ang, y, r){ const a = ang*D, dir = V(Math.sin(a), 0, s*Math.cos(a));
    mesh.position.set(dir.x*r, y, dir.z*r); mesh.rotation.set(0, Math.atan2(-dir.z, dir.x), 0); return mesh; }
  function limbSeam(parent, s, ang, pts, w, t, mat){ const a = ang*D, dir = V(Math.sin(a), 0, s*Math.cos(a));
    for(let i=0;i<pts.length-1;i++) strap(parent, V(dir.x*pts[i][1], pts[i][0], dir.z*pts[i][1]), V(dir.x*pts[i+1][1], pts[i+1][0], dir.z*pts[i+1][1]), w, t, mat, dir, w); }
  const ellPt = (ax, az, th) => [ax*Math.cos(th*D), az*Math.sin(th*D)];
  const ellRot = (ax, az, th) => { const nx = Math.cos(th*D)/ax, nz = Math.sin(th*D)/az; return Math.atan2(-nz, nx); };
  function crescent(axi, azi, axo, azo, t0, t1, n=12){ const pts = [];
    for(let i=0;i<=n;i++) pts.push(ellPt(axo, azo, t0 + (t1-t0)*i/n));
    for(let i=n;i>=0;i--) pts.push(ellPt(axi, azi, t0 + (t1-t0)*i/n));
    return pts; }
  function onEll(mesh, ax, az, th, y, out){ const [x,z] = ellPt(ax, az, th); const rot = ellRot(ax, az, th);
    mesh.position.set(x + Math.cos(rot)*out, y, z - Math.sin(rot)*out); mesh.rotation.y = rot; return mesh; }
  // point on a torso shell (lathe profile flattened front to back by k) at height y and side offset z
  const surf = (prof, k, y, z, side, out=0) => { let r = 0;
    for(let i=0;i<prof.length-1;i++){ const [r0,y0] = prof[i], [r1,y1] = prof[i+1]; if(y >= y0 && y <= y1 && y1 > y0){ r = r0 + (r1-r0)*(y-y0)/(y1-y0); break; } }
    return V(side*(k*Math.sqrt(Math.max(0, r*r - z*z)) + out), y, z); };

  // cloth sheet draped on the torso: rows = [y, half width]; side +1 front, -1 back
  function drape(parent, prof, k, rows, side, out, mat, nz=8){
    const pos = [], idx = [];
    rows.forEach(([y, w]) => { for(let j=0;j<=nz;j++){ const t = j/nz*2-1, q = surf(prof, k, y, w*t, side, out*(1-0.45*t*t)); pos.push(q.x, q.y, q.z); } });
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<nz;j++){ const a = i*(nz+1)+j, b = a+1, c = a+nz+1, d = c+1; if(side < 0) idx.push(a,c,b, b,c,d); else idx.push(a,b,c, b,d,c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.setIndex(idx); g.computeVertexNormals(); return A(g, mat, 0, 0, 0, parent);
  }

  // face: smooth cheeks, simple eyes, brows, nose and mouth
  function face(HD, o){
    const {skin, skinD, brow, jaw} = o;
    A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
    A(ell(jaw[0], jaw[1], jaw[2], 22, 16), skin, 0.026, 0.036, 0, HD);
    A(ell(0.024*o.chin, 0.02, 0.026*o.chin, 12, 8), skin, 0.022 + jaw[0]*(0.78 - (1-o.chin)*0.5), -0.012, 0, HD);
    const eyeW = M(0xf3efe6, sm({roughness:0.5})), iris = M(o.iris, sm({roughness:0.4})), pup = M(0x17120f, sm({roughness:0.3}));
    for(const s of [-1,1]){
      const e = new THREE.Group(); e.position.set(0.0925, 0.073, 0.0315*s); e.rotation.y = -0.30*s; HD.add(e);
      A(ell(0.0085, 0.0115, 0.0175, 14, 10), eyeW, 0, 0, 0, e);
      A(ell(0.004, 0.0088, 0.0088, 12, 8), iris, 0.0067, -0.0005, -0.001*s, e);
      A(ell(0.003, 0.005, 0.005, 10, 6), pup, 0.0094, -0.0005, -0.001*s, e);
      const lid = A(ell(0.0105, 0.0055, 0.0195, 12, 8), o.lid || skinD, 0.0012, 0.0105, 0, e); lid.rotation.x = o.lidTilt*s;
      A(ell(0.0085, 0.0035, 0.0165, 12, 8), skinD, 0.0, -0.0115, 0, e);
      const b = A(rbox(0.009, o.browT, 0.036, 0.003), brow, 0.0045, 0.0265, 0, e); b.rotation.x = o.browTilt*s;
      A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.068, 0.081*s, HD);
      A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.068, 0.088*s, HD);
    }
    const n = o.nose;
    A(ell(0.015, 0.027, 0.0095*n, 12, 10), skin, 0.1, 0.062, 0, HD).rotation.z = 0.28;
    A(ell(0.014*n, 0.0115*n, 0.0135*n, 12, 10), o.noseTip || skin, 0.1075, 0.041, 0, HD);
    for(const s of [-1,1]) A(ell(0.009, 0.0075*n, 0.0075*n, 8, 6), o.noseTip || skin, 0.0995, 0.0385, 0.0115*n*s, HD);
  }

  // ---------- clothing helpers ----------
  const radAt = (prof, y) => { for(let i=0;i<prof.length-1;i++){ const [r0,y0] = prof[i], [r1,y1] = prof[i+1]; if(y >= y0 && y <= y1 && y1 > y0) return r0 + (r1-r0)*(y-y0)/(y1-y0); } return y < prof[0][1] ? prof[0][0] : prof[prof.length-1][0]; };
  // fitted ring / shell over a turned shape: follows its profile from y0 to y1, standing out by `out`
  function wrap(parent, prof, kx, kz, y0, y1, out, mat, a0=0, a1=360){
    const ys = [y0].concat(prof.map(p => p[1]).filter(y => y > y0+0.004 && y < y1-0.004), [y1]);
    const pts = [[radAt(prof,y0)-0.004, y0]]; ys.forEach(y => pts.push([radAt(prof,y)+out, y])); pts.push([radAt(prof,y1)-0.004, y1]);
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0],0.0004), p[1])), a1-a0 >= 360 ? 26 : 16, (90-a1)*D, (a1-a0)*D);   // angle 0 = front, 90 = +Z side
    return A(g.scale(kx, 1, kz), mat, 0, 0, 0, parent);
  }
  // irregular flat patch (stain) lying on a turned shape at angle ang (0 front, 90 = +Z) and height y
  function splat(parent, prof, kx, kz, ang, y, w, h, seed, mat, out=0.0022){
    let s = seed*7919+11; const r = () => (s = (s*16807)%2147483647)/2147483647; r(); r();
    const n = 32, pos = [], idx = [], c = [], R = []; for(let i=0;i<8;i++) c.push(0.55 + 0.45*r());
    for(let i=0;i<n;i++){ const j = i>>2, t = (i%4)/4, e = t*t*(3-2*t); R.push(c[j]*(1-e) + c[(j+1)%8]*e); }                  // smooth, lobed outline
    const put = (u, v) => { const yy = y+v, rr = radAt(prof, yy), a = ang*D + u/rr; pos.push((rr+out)*Math.cos(a)*kx, yy, (rr+out)*Math.sin(a)*kz); };
    put(0,0);
    for(const f of [0.5,1]) for(let i=0;i<n;i++){ const a = i/n*Math.PI*2; put(w*f*R[i]*Math.cos(a), h*f*R[i]*Math.sin(a)); }
    for(let i=0;i<n;i++){ const j=(i+1)%n; idx.push(0,1+j,1+i, 1+i,1+j,1+n+i, 1+j,1+n+j,1+n+i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
    g.setIndex(idx); g.computeVertexNormals(); return A(g, mat, 0, 0, 0, parent);
  }
  // leather work glove, k = thickness of palm and fingers
  function glove(p, mat, matD, k, cuffR, cuffL){
    const s = p === 'r_' ? 1 : -1, HA = J[p+'hand'], FA = J[p+'forearm'], w = -LFA;           // cuff follows the forearm, ball covers the bent wrist
    A(lathe([[0.0004,w-0.012],[0.031*k,w-0.01],[0.034*k,w+0.012],[cuffR,w+cuffL-0.004],[cuffR-0.002,w+cuffL],[0.0004,w+cuffL-0.002]], 18), mat, 0, 0, 0, FA);
    A(lathe([[cuffR-0.003,w+cuffL-0.013],[cuffR+0.003,w+cuffL-0.011],[cuffR+0.003,w+cuffL-0.001],[cuffR-0.003,w+cuffL+0.001]], 18), matD, 0, 0, 0, FA);
    A(ell(0.034*k, 0.034*k, 0.026*k, 14, 10), mat, 0, -0.006, 0, HA);
    A(rbox(0.078+0.012*(k-1)*5, 0.098, 0.029*k, 0.012), mat, 0, -0.052, 0, HA);
    A(rbox(0.066, 0.052, 0.008, 0.003), matD, 0, -0.045, 0.0135*k*s, HA);
    A(ell(0.02*k, 0.03, 0.016*k, 10, 8), mat, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [fx, fy, l1, l2, r0] = FING[f], r = r0*k;
      A(capsule(l1, r, r*0.96, 10), mat, 0, 0, 0, J[p+f]); A(capsule(l2, r*0.96, r*0.86, 10), mat, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.4, l1*0.5, 0.005, 0.0015), matD, 0, -l1*0.5, r*0.86*s, J[p+f]); }
    A(capsule(0.04, 0.012*k, 0.0115*k, 10), mat, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.0115*k, 0.0098*k, 10), mat, 0, 0, 0, J[p+'thumb2']);
  }
  // laced leather work boot (shaft on the shin, foot and toe box on their own joints)
  function workBoot(p, bootM, bootD, sole, lace, metal){
    const SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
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


  // ---------- materials ----------
  const red = paint(0xc22a1c, sm()), redD = paint(0x8f1d14, sm()), silver = M(0xe2e4dc, sm({roughness:0.45})), lime = M(0xd6e23a, sm({roughness:0.6}));
  const oil = M(0x24130f, sm({roughness:0.32, side:THREE.DoubleSide})), oilB = M(0x5a1a12, sm({roughness:0.6, side:THREE.DoubleSide}));
  const skin = paint(0xb67a50, sm({roughness:0.78})), skinD = paint(0x935d3b, sm()), hair = paint(0x2a2420, sm()), stub = paint(0x86583c, sm());
  const alu = M(0xb3babf, sm({roughness:0.3, metalness:0.3})), aluD = M(0x8b9398, sm({roughness:0.35, metalness:0.25}));
  const iron = M(0x4b5156, sm({roughness:0.45})), ironD = M(0x2c3033, sm({roughness:0.6})), bright = M(0xc4cacd, sm({roughness:0.3})), handleM = M(0xa9b1b6, sm({roughness:0.35, metalness:0.15})), handleD = M(0x737b80, sm({roughness:0.5}));
  const glv = paint(0xe0a93a, sm()), glvD = paint(0x2e2b29, sm()), blk = M(0x232323, sm()), metal = M(0x9aa0a3, sm({roughness:0.4}));
  const boot = paint(0x3a2c24, sm()), bootD = paint(0x29201b, sm()), sole = M(0x1d1b1a, sm()), lace = M(0x9a7a45, sm());

  // ---------- hips ----------
  const H = J.hips, hipP = [[0.10,-0.12],[0.150,-0.09],[0.163,-0.05],[0.164,0.0],[0.160,0.05],[0.157,0.10]], kh = 0.74;
  A(ell(0.115, 0.108, 0.158, 20, 14), red, -0.022, -0.018, 0, H); A(ell(0.078, 0.066, 0.10, 14, 10), red, 0, -0.085, 0, H);
  A(lathe([[0.0004,-0.122]].concat(hipP, [[0.0004,0.101]]), 26).scale(kh, 1, 1), red, 0, 0, 0, H);
  for(const z of [-0.075, 0.075]){ const g = A(rbox(0.008, 0.075, 0.08, 0.003), red, -0.137, -0.03, z, H); g.rotation.y = z*3; const f = A(rbox(0.012, 0.024, 0.084, 0.004), redD, -0.137, 0.008, z, H); f.rotation.y = z*3; }
  for(const s of [-1,1]) onEll(A(rbox(0.006, 0.09, 0.012, 0.002), redD, 0, 0, 0, H), 0.163*kh, 0.163, 52*s, 0.0, 0.002).rotateX(0.35*s);  // slash pockets

  // ---------- spine and chest: coveralls with zip, pockets, reflective tape, coloured shoulders ----------
  const SP = J.spine, CH = J.chest, k = 0.72;
  const spP = [[0.158,-0.05],[0.163,-0.01],[0.160,0.04],[0.140,0.085],[0.10,0.14]];
  A(lathe([[0.0004,-0.055]].concat(spP, [[0.0004,0.145]]), 26).scale(0.76, 1, 1), red, 0, 0, 0, SP);
  A(ell(0.108, 0.092, 0.135, 22, 16), red, 0.028, 0.004, 0, SP);                         // a bit of a belly
  A(lathe([[0.15,-0.045],[0.166,-0.038],[0.168,-0.012],[0.164,-0.006],[0.15,0]], 26).scale(0.76, 1, 1), redD, 0, 0, 0, SP);   // elasticated waist
  for(let i=0;i<9;i++) onEll(A(rbox(0.006, 0.03, 0.004, 0.0015), red, 0, 0, 0, SP), 0.168*0.76, 0.168, 110+i*17.5, -0.025, 0.001);
  const chP = [[0.158,-0.10],[0.164,-0.02],[0.171,0.07],[0.173,0.14],[0.167,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0.0004,0.286]];
  A(lathe([[0.0004,-0.105]].concat(chP), 26).scale(k, 1, 1), red, 0, 0, 0, CH);
  wrap(CH, chP, k, 1, 0.142, 0.279, 0.006, team); wrap(CH, chP, k, 1, 0.128, 0.146, 0.0085, silver);
  wrap(CH, chP, k, 1, -0.102, -0.04, 0.0045, lime); wrap(CH, chP, k, 1, -0.086, -0.056, 0.0065, silver);
  for(const s of [-1,1]) strapPath(CH, [-0.045, 0.02, 0.08, 0.135].map(y => surf(chP, k, y, 0.085*s, -1, 0.003)), 0.034, 0.006, silver, V(0, 0.05, 0.06*s));
  { const zp = [-0.035, 0.03, 0.09, 0.142].map(y => surf(chP, k, y, 0, 1, 0.003)); strapPath(CH, zp, 0.034, 0.005, redD, V(-0.05, 0.05, 0)); strapPath(CH, zp.map(v => v.clone().add(V(0.003,0,0))), 0.009, 0.005, metal, V(-0.05, 0.05, 0)); }
  A(rbox(0.008, 0.03, 0.012, 0.003), metal, 0.137, 0.112, 0, CH);
  { const e = [-0.035, 0.0, 0.035, 0.065].map(y => V(0.028 + 0.108*Math.sqrt(1-Math.pow((y-0.004)/0.092, 2)) + 0.001, y, 0)); strapPath(SP, e, 0.034, 0.006, redD, V(0,0.02,0)); strapPath(SP, e.map(v => v.clone().add(V(0.003,0,0))), 0.009, 0.006, metal, V(0,0.02,0)); }
  for(const s of [-1,1]){ const c = surf(chP, k, 0.055, 0.085*s, 1, 0.004), g = new THREE.Group(); g.position.copy(c); g.rotation.y = -0.42*s; CH.add(g);     // chest pockets
    A(rbox(0.012, 0.085, 0.082, 0.004), red, 0, 0, 0, g); A(rbox(0.016, 0.03, 0.088, 0.005), redD, 0.001, 0.036, 0, g); A(C(0.006, 0.005, 10), metal, 0.0105, 0.03, 0, g).rotation.z = Math.PI/2;
    if(s > 0){ A(C(0.0045, 0.05, 8), bright, 0.008, 0.055, 0.022, g); A(C(0.0055, 0.03, 8), blk, 0.008, 0.045, 0.006, g); } }
  A(lathe([[0.062,0.256],[0.074,0.262],[0.078,0.302],[0.073,0.312],[0.062,0.306]], 20).scale(1, 1, 1.02), redD, 0, 0, 0, CH);
  for(const s of [-1,1]) A(rbox(0.008, 0.038, 0.056, 0.003), redD, 0.074, 0.274, 0.036*s, CH).rotation.set(0.35*s, -0.4*s, -0.5, 'YXZ');
  // leather pad on the shoulder that carries the wrench
  A(ell(0.066, 0.028, 0.046, 18, 12), glvD, -0.012, 0.252, 0.108, CH);

  // ---------- neck and head ----------
  A(lathe([[0.0004,-0.04],[0.062,-0.035],[0.059,0.02],[0.057,0.07],[0.057,0.11],[0.0004,0.125]], 18), skin, 0, 0, 0, J.neck);
  const HD = J.head;
  face(HD, {skin, skinD, brow:hair, jaw:[0.074, 0.076, 0.069], iris:0x4a2f1c, lidTilt:0.12, browT:0.012, browTilt:0.16, nose:1.22, noseTip:paint(0xaa6c47, sm()), chin:1.15});
  A(ell(0.0715, 0.07, 0.0695, 22, 14), stub, 0.0255, 0.026, 0, HD);                      // stubble shadow round the jaw
  A(ell(0.008, 0.005, 0.022, 12, 8), M(0x8a4a3a, sm()), 0.0945, 0.0085, 0, HD);
  for(const s of [-1,1]){ const m = A(ell(0.011, 0.0095, 0.022, 12, 8), hair, 0.1, 0.0235, 0.015*s, HD); m.rotation.x = 0.28*s; const e = A(ell(0.009, 0.019, 0.0085, 10, 8), hair, 0.091, 0.009, 0.0345*s, HD); e.rotation.x = -0.1*s; }   // drooping moustache
  A(ell(0.093, 0.09, 0.0825, 22, 14), hair, -0.013, 0.085, 0, HD);
  for(const s of [-1,1]) A(ell(0.013, 0.036, 0.007, 10, 8), hair, 0.026, 0.066, 0.0745*s, HD);   // sideburns
  { const f = A(ell(0.004, 0.013, 0.018, 10, 6), oilB, 0.0855, 0.048, -0.038, HD); f.rotation.set(0.5, 0.55, 0); }        // smudge on the cheek

  // ---------- full-brim aluminium hard hat ----------
  const HM = new THREE.Group(); HM.name = 'helmet'; HM.position.set(0.004, 0.118, 0); HM.rotation.z = -3*D; HD.add(HM);
  const hP = [[0.112,0],[0.115,0.014],[0.113,0.05],[0.102,0.083],[0.078,0.108],[0.044,0.122],[0.0004,0.127]], hx = 1.12, hz = 0.98;
  A(lathe([[0.0004,-0.001]].concat(hP), 32).scale(hx, 1, hz), alu, 0, 0, 0, HM);
  A(lathe([[0.108,-0.004],[0.135,-0.009],[0.166,-0.016],[0.174,-0.016],[0.175,-0.010],[0.168,-0.008],[0.137,0.001],[0.112,0.008]], 36).scale(1.10, 1, 1), alu, 0, 0, 0, HM);   // brim
  A(tube(Array.from({length:32}, (_,i) => V(0.175*1.1*Math.cos(i/16*Math.PI), -0.013, 0.175*Math.sin(i/16*Math.PI))), 0.005, 56, 6, true), aluD, 0, 0, 0, HM);
  wrap(HM, hP, hx, hz, 0.012, 0.044, 0.004, team);                                       // team band
  const over = (z, y0, out) => { const P = []; for(let i=0;i<=16;i++){ const t = i/16*2-1, y = y0 + (0.127-y0)*(1-Math.pow(Math.abs(t), 2.4)); const r = radAt(hP, Math.min(y,0.1265)), zz = z/hz; P.push(V(Math.sign(t)*Math.sqrt(Math.max(0, r*r-zz*zz))*hx, y+out, z)); } return P; };
  A(tube(over(0, 0.05, 0), 0.011, 28, 8), alu, 0, 0, 0, HM); for(const s of [-1,1]) A(tube(over(0.034*s, 0.05, -0.003), 0.0075, 28, 8), aluD, 0, 0, 0, HM);   // pressed ridges
  splat(HM, hP, hx, hz, 150, 0.068, 0.03, 0.014, 5, oil, 0.002); splat(HM, hP, hx, hz, 48, 0.066, 0.018, 0.012, 9, oil, 0.002);
  for(const s of [-1,1]) strap(HD, V(0.0, 0.112, 0.083*s), V(0.004, 0.052, 0.089*s), 0.012, 0.004, blk, V(0,0,s));

  // ---------- arms ----------
  const upP = [[0.043,-0.30],[0.05,-0.2],[0.055,-0.11],[0.052,-0.03]], foP = [[0.036,-0.26],[0.042,-0.14],[0.047,-0.06],[0.044,0]];
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', UA = J[p+'upperarm'], FA = J[p+'forearm'];
    A(ell(0.05, 0.034, 0.085, 14, 10), team, -0.012, -0.004, 0.08*s, J[p+'clavicle']);
    A(ell(0.0565, 0.078, 0.0545, 16, 12), team, 0, -0.028, 0.002*s, UA);
    A(capsule(LUA, 0.045, 0.044, 16, [[0.055,-0.11],[0.05,-0.2]]), red, 0, 0, 0, UA);
    wrap(UA, upP, 1, 1, -0.215, -0.155, 0.0045, lime); wrap(UA, upP, 1, 1, -0.2, -0.17, 0.0065, silver);
    A(capsule(LFA-0.035, 0.0445, 0.037, 16, [[0.048,-0.06],[0.043,-0.14]]), red, 0, 0, 0, FA);
    A(ell(0.0475, 0.02, 0.0465, 14, 8), red, 0.004, -0.035, 0, FA); A(ell(0.0485, 0.016, 0.0475, 14, 8), red, 0, -0.09, 0, FA);
    onLimb(A(ell(0.01, 0.055, 0.034, 12, 8), redD, 0, 0, 0, UA), s, -90, -0.265, 0.040);
    splat(FA, foP, 1, 1, 80*s, -0.115, 0.03, 0.035, 3+s, oil, 0.0035); splat(FA, foP, 1, 1, -30*s, -0.13, 0.02, 0.028, 7+s, oilB, 0.003);
    splat(UA, upP, 1, 1, 60*s, -0.25, 0.022, 0.026, 12+s, oilB, 0.003);
    glove(p, glv, glvD, 1.3, 0.057, 0.085);
    A(rbox(0.05, 0.03, 0.006, 0.002), oil, 0.004, -0.083, 0.0195*s, J[p+'hand']);
  }

  // ---------- legs ----------
  const thP = [[0.062,-0.42],[0.072,-0.33],[0.083,-0.22],[0.091,-0.09],[0.09,0.03]], shP = [[0.068,-0.325],[0.064,-0.26],[0.062,-0.17],[0.064,-0.08],[0.061,0.02]];
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'];
    A(capsule(LTH, 0.09, 0.061, 18, [[0.091,-0.09],[0.083,-0.22],[0.072,-0.33]]), red, 0, 0, 0, TH);
    A(lathe([[0.0004,-0.327],[0.066,-0.326],[0.068,-0.318],[0.064,-0.26],[0.062,-0.17],[0.064,-0.08],[0.061,0.0],[0.045,0.04],[0.0004,0.058]], 20), red, 0, 0, 0, SH);
    A(ell(0.036, 0.085, 0.044, 14, 10), red, -0.028, -0.115, 0, SH);
    for(const y of [-0.30, -0.275]) A(ell(0.069, 0.014, 0.068, 18, 8), red, 0.002, y, 0, SH);        // stacked trouser folds
    wrap(TH, thP, 1, 1, -0.335, -0.265, 0.0045, lime); wrap(TH, thP, 1, 1, -0.318, -0.282, 0.0065, silver);
    wrap(SH, shP, 1, 1, -0.235, -0.165, 0.005, lime); wrap(SH, shP, 1, 1, -0.218, -0.182, 0.007, silver);
    A(rbox(0.012, 0.12, 0.085, 0.005), redD, 0.062, -0.02, 0, SH);
    onLimb(A(rbox(0.016, 0.12, 0.09, 0.005), red, 0, 0, 0, TH), s, 8, -0.19, 0.083); onLimb(A(rbox(0.018, 0.034, 0.096, 0.005), redD, 0, 0, 0, TH), s, 8, -0.125, 0.09);
    splat(TH, thP, 1, 1, 12*s, -0.16, 0.036, 0.055, 21+s, oil); splat(TH, thP, 1, 1, 48*s, -0.09, 0.024, 0.03, 31+s, oilB); splat(TH, thP, 1, 1, -150*s, -0.17, 0.034, 0.05, 41+s, oil);
    splat(SH, shP, 1, 1, 40*s, -0.12, 0.028, 0.035, 51+s, oil); splat(SH, shP, 1, 1, -25*s, -0.27, 0.03, 0.026, 61+s, oilB, 0.006); splat(SH, shP, 1, 1, 165*s, -0.26, 0.03, 0.035, 66+s, oil, 0.007);
    workBoot(p, boot, bootD, sole, lace, metal);
  }
  // oil on the body: hand wipes on the chest, belly, back and seat
  for(const [a, y, w, h, sd, m] of [[34,-0.01,0.034,0.03,71,oil],[-30,0.0,0.03,0.022,73,oilB],[-52,0.065,0.03,0.045,75,oil],[160,0.045,0.045,0.05,77,oil],[196,0.0,0.04,0.03,79,oilB],[212,0.09,0.03,0.035,81,oil]]) splat(CH, chP, k, 1, a, y, w, h, sd, m, 0.003);
  for(const [a, y, w, h, sd, m] of [[50,0.03,0.05,0.036,83,oil],[-62,0.03,0.045,0.04,85,oil],[170,0.045,0.05,0.035,87,oil]]) splat(SP, spP, 0.76, 1, a, y, w, h, sd, m, 0.004);
  splat(H, hipP, kh, 1, 40, 0.03, 0.05, 0.035, 91, oil, 0.004); splat(H, hipP, kh, 1, 180, 0.055, 0.05, 0.028, 93, oilB, 0.004);

  // ---------- giant pipe wrench: X from handle end to jaws, +Y = mouth side (group 'tool') ----------
  const T = J.tool;
  extrude([[0.02,-0.018],[0.05,-0.024],[0.24,-0.021],[0.80,-0.036],[0.86,-0.04],[0.86,0.036],[0.80,0.032],[0.24,0.021],[0.05,0.024],[0.02,0.018]], 0.024, handleM, 0, T, 0.004);   // tapered handle
  for(const s of [-1,1]){ rod(T, V(0.03, 0.021*s, 0), V(0.24, 0.019*s, 0), 0.0085, handleM, 10); rod(T, V(0.24, 0.019*s, 0), V(0.84, 0.034*s, 0), 0.0125, handleM, 10, 0.016);     // I-beam edges
    extrude([[0.30,-0.009],[0.78,-0.02],[0.78,0.018],[0.30,0.009]], 0.004, handleD, 0.0125*s, T, 0.001); }
  A(new THREE.TorusGeometry(0.024, 0.011, 8, 20), handleM, 0.012, 0, 0, T);               // hanging eye
  // heel jaw head and the housing that carries the hook jaw
  extrude([[0.84,-0.045],[0.90,-0.052],[1.005,-0.03],[1.02,0.005],[1.02,0.098],[0.985,0.105],[0.93,0.066],[0.84,0.038]], 0.046, handleM, 0, T, 0.006);
  extrude([[1.012,0.0],[1.034,0.0],[1.034,0.1],[1.012,0.1]], 0.05, iron, 0, T, 0.003);
  extrude([[0.835,-0.115],[0.87,-0.122],[0.885,-0.122],[0.885,-0.04],[0.835,-0.035]], 0.058, handleM, 0, T, 0.006); extrude([[0.955,-0.118],[0.985,-0.112],[1.0,-0.09],[1.0,-0.025],[0.955,-0.03]], 0.058, handleM, 0, T, 0.006);
  for(const s of [-1,1]) A(rbox(0.12, 0.022, 0.012, 0.003), handleM, 0.915, -0.115, 0.024*s, T);
  // hook jaw: threaded shank, hook and teeth
  A(rbox(0.36, 0.044, 0.030, 0.005), iron, 0.985, -0.078, 0, T);
  for(let i=0;i<9;i++) A(rbox(0.007, 0.05, 0.034, 0.002), ironD, 0.815+i*0.017 + (i > 3 ? 0.10 : 0), -0.078, 0, T);
  extrude([[1.10,-0.10],[1.165,-0.10],[1.205,-0.07],[1.222,-0.02],[1.222,0.06],[1.200,0.112],[1.165,0.125],[1.152,0.118],[1.152,-0.01],[1.13,-0.05],[1.10,-0.056]], 0.046, iron, 0, T, 0.007);
  extrude([[1.134,0.0],[1.156,0.0],[1.156,0.112],[1.134,0.112]], 0.05, iron, 0, T, 0.003);
  for(let i=0;i<7;i++) for(const [x, r] of [[1.034,0],[1.134,Math.PI]]){ const t = A(new THREE.CylinderGeometry(0.0085, 0.0085, 0.048, 3), bright, x, 0.012+i*0.0135, 0, T); t.rotation.set(Math.PI/2, 0, 0); t.rotation.order = 'ZXY'; }
  // knurled adjusting nut
  A(C(0.039, 0.058, 20), ironD, 0.92, -0.08, 0, T).rotation.z = Math.PI/2; for(let i=0;i<14;i++){ const a = i/14*Math.PI*2; A(rbox(0.05, 0.007, 0.007, 0.002), bright, 0.92, -0.08+0.039*Math.cos(a), 0.039*Math.sin(a), T).rotation.x = a; }
  for(const [x, w] of [[0.48,0.05],[0.70,0.06]]) for(const s of [-1,1]) A(ell(w*0.7, 0.012, 0.0022, 12, 6), oil, x, 0.002, 0.0148*s, T);


  const BULK = {hips:[1.24,1.2], spine:[1.26,1.2], chest:[1.24,1.18], neck:[1.18,1.18], clavicle:[1.25,1.35],
    upperarm:[1.28,1.28], forearm:[1.2,1.2], thigh:[1.2,1.18], shin:[1.2,1.18], foot:[1.1,1.14], toes:[1.1,1.14]};
  // ---------- BULK: thicken each bone's meshes about its own axis (joints stay put) ----------
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.26*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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
