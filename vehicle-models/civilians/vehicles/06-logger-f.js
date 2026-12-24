// Logger (woman) — jointed figure: orange forestry helmet with raised mesh visor and ear defenders, saw chaps,
// hi-vis shirt, chainsaw held low in both hands. Axes: +X front, +Y up, +Z her right.
(function(){
const D = Math.PI / 180;
const LUA = 0.285, LFA = 0.25, LTH = 0.425, LSH = 0.40, HIPY = 0.918, SHZ = 0.158;
const KS = 1.16;                                             // chainsaw drawn a little oversize
const REAR = [-0.235, 0.028, 0], FRONT = [0.03, 0.127, -0.03];  // grip points on the saw
function pose({THREE, V, J, root, ik2, grip, fingers, carry, setWQ, qEuler}){
  J.hips.rotation.set(0, -6*D, -4*D); J.spine.rotation.set(0, -5*D, -7*D); J.chest.rotation.set(0, -8*D, -5*D);
  J.neck.rotation.set(0, 10*D, 6*D); J.head.rotation.set(0, 14*D, 1*D);
  J.head.position.y = 0.096;
  J.l_clavicle.rotation.set(0, -16*D, 0); J.r_clavicle.rotation.set(0, 4*D, 0);
  ik2(J.l_thigh, J.l_shin, V(0.15, 0.095, -0.165), V(1, 0, -0.35), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.15, 0.095, 0.17), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 10*D, 0)); setWQ(J.r_foot, qEuler(0, -32*D, 0)); root.updateMatrixWorld(true);
  const q = qEuler(0, 30*D, -9*D, 'YZX'), sv = a => V(a[0]*KS, a[1]*KS, a[2]*KS);
  const org = V(0.07, 0.838, 0.222).sub(sv(REAR).applyQuaternion(q)), W = new THREE.Matrix4().compose(org, q, V(1,1,1));
  grip('r_', sv(REAR).applyMatrix4(W), V(1, -0.14, 0).applyQuaternion(q), V(-0.7, -0.3, 0.7));
  grip('l_', sv(FRONT).applyMatrix4(W), V(-0.1, -0.12, 1).applyQuaternion(q), V(-0.35, -0.3, -1.1));
  fingers('r_', {index:[62,74], middle:[72,84], ring:[76,86], pinky:[80,84]}, [58, 26, 40]);
  fingers('l_', {index:[70,80], middle:[74,84], ring:[76,86], pinky:[80,84]}, [78, 6, 52]);
  carry('tool', 'r_hand', W);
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
  id:'logger-f', name:'Logger (Woman)', nation:'United States',
  role:'Fells timber with a chainsaw',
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
  const hiv = paint(0xd3e62c, sm()), hivD = paint(0xaabb20, sm()), silver = M(0xdfe3e2, sm({roughness:0.45}));
  const pants = paint(0x8b7350, sm()), chap = paint(0x24483a, sm()), chapD = paint(0x17322a, sm()), edge = M(0xf2701d, sm({roughness:0.7}));
  chap.side = THREE.DoubleSide;
  const skin = paint(0xe9b795, sm({roughness:0.78})), skinD = paint(0xcf9072, sm()), hair = paint(0x9c4320, sm()), hairD = paint(0x7a3118, sm());
  const orange = M(0xf26a14, sm({roughness:0.45})), orangeD = M(0xc9500c, sm({roughness:0.55})), blk = M(0x232526, sm({roughness:0.65})), grey = M(0x4c5153, sm({roughness:0.6}));
  const white = M(0xe8e6de, sm({roughness:0.6})), steel = M(0xc3c9cb, sm({roughness:0.3})), chain = M(0x3a3e40, sm({roughness:0.4})), metal = M(0x8c9194, sm({roughness:0.4}));
  const glv = paint(0xb98a4e, sm()), glvD = paint(0x3b3a38, sm()), boot = paint(0x5f3a22, sm()), bootD = paint(0x472a19, sm()), sole = M(0x26221f, sm()), lace = M(0xd9b45a, sm());

  // ---------- hips: work trousers, chaps apron and belt ----------
  const H = J.hips, hipP = [[0.10,-0.115],[0.150,-0.085],[0.160,-0.05],[0.158,-0.01],[0.148,0.04],[0.137,0.075],[0.128,0.09]], kh = 0.72;
  A(ell(0.112, 0.105, 0.156, 20, 14), pants, -0.02, -0.022, 0, H);
  A(ell(0.075, 0.065, 0.09, 14, 10), pants, 0, -0.085, 0, H);
  A(lathe([[0.0004,-0.117]].concat(hipP, [[0.0004,0.091]]), 26).scale(kh, 1, 1), pants, 0, 0, 0, H);
  drape(H, hipP, kh, [[0.075,0.118],[0.04,0.128],[0,0.136],[-0.045,0.14],[-0.085,0.128]], 1, 0.014, chap, 10);
  wrap(H, hipP, kh, 1, 0.058, 0.094, 0.012, blk);                                        // chaps belt
  A(rbox(0.012, 0.044, 0.056, 0.004), metal, 0.137*kh+0.017, 0.076, 0, H); A(rbox(0.008, 0.026, 0.036, 0.003), blk, 0.137*kh+0.022, 0.076, 0, H);
  for(const z of [-0.07, 0.07]) A(rbox(0.006, 0.05, 0.075, 0.003), pants, -0.126, -0.03, z, H).rotation.y = z*3.2;   // back pockets
  for(const th of [60, 120, 180, 240, 300]) onEll(A(rbox(0.008, 0.05, 0.014, 0.003), pants, 0, 0, 0, H), 0.137*kh, 0.137, th, 0.078, 0.012);
  // small first-aid pouch at the back left of the belt
  onEll(A(rbox(0.045, 0.075, 0.075, 0.008), orangeD, 0, 0, 0, H), 0.137*kh, 0.137, 215, 0.06, 0.03);
  onEll(A(rbox(0.05, 0.026, 0.08, 0.006), blk, 0, 0, 0, H), 0.137*kh, 0.137, 215, 0.088, 0.03);

  // ---------- spine and chest: fitted hi-vis shirt with coloured shoulders ----------
  const SP = J.spine, CH = J.chest, k = 0.68;
  const spP = [[0.139,-0.045],[0.132,-0.01],[0.122,0.05],[0.112,0.10],[0.09,0.15]];
  A(lathe([[0.0004,-0.05]].concat(spP, [[0.0004,0.155]]), 26).scale(k, 1, 1), hiv, 0, 0, 0, SP);
  A(ell(0.103, 0.024, 0.144, 22, 8), hiv, 0, -0.012, 0, SP);                             // shirt bloused over the belt
  const chP = [[0.124,-0.095],[0.136,-0.02],[0.146,0.06],[0.150,0.13],[0.146,0.185],[0.128,0.23],[0.098,0.262],[0.062,0.28],[0.0004,0.286]];
  A(lathe([[0.0004,-0.1]].concat(chP), 26).scale(k, 1, 1), hiv, 0, 0, 0, CH);
  A(ell(0.037, 0.115, 0.134, 24, 16), hiv, 0.068, 0.058, 0, CH);
  wrap(CH, chP, k, 1, 0.148, 0.279, 0.006, team);                                       // team-colour yoke
  wrap(CH, chP, k, 1, 0.136, 0.152, 0.0085, silver);                                    // piping under it
  wrap(CH, chP, k, 1, -0.098, -0.056, 0.005, silver);                                   // reflective band
  wrap(CH, chP, k, 1, -0.104, -0.096, 0.0045, orange); wrap(CH, chP, k, 1, -0.058, -0.050, 0.0045, orange);
  for(const s of [-1,1]){ const B = [-0.055, 0.0, 0.06, 0.142].map(y => surf(chP, k, y, 0.075*s, -1, 0.003));
    strapPath(CH, B, 0.034, 0.005, silver, V(0, 0.05, 0.06*s)); }
  for(const [a, y0, y1] of [[SP, -0.02, 0.10]]) A(rbox(0.006, y1-y0, 0.026, 0.002), hivD, 0.0915, (y0+y1)/2, 0, a);   // placket
  { const fx = y => Math.max(0.068 + 0.037*Math.sqrt(Math.max(0, 1-Math.pow((y-0.058)/0.115, 2))), k*radAt(chP, y)) + 0.002; strapPath(CH, [-0.05,-0.02,0.02,0.06,0.10,0.138].map(y => V(fx(y), y, 0)), 0.026, 0.006, hivD, V(0,0.05,0));
    for(const y of [-0.02, 0.04, 0.1]) A(C(0.0055, 0.005, 10), white, fx(y)+0.004, y, 0, CH).rotation.z = Math.PI/2; }
  for(const [a, x, y] of [[SP,0.096,0.0],[SP,0.096,0.06]]) A(C(0.0055, 0.005, 10), white, x, y, 0, a).rotation.z = Math.PI/2;
  // shirt collar
  A(lathe([[0.056,0.258],[0.066,0.264],[0.067,0.3],[0.063,0.308],[0.055,0.304]], 20).scale(0.98, 1, 1.02), hiv, 0.0, 0, 0, CH);
  for(const s of [-1,1]) A(rbox(0.007, 0.034, 0.046, 0.003), hiv, 0.066, 0.276, 0.03*s, CH).rotation.set(0.35*s, -0.4*s, -0.55, 'YXZ');

  // ---------- neck and head ----------
  A(lathe([[0.0004,-0.04],[0.055,-0.035],[0.05,0.02],[0.047,0.07],[0.047,0.11],[0.0004,0.125]], 18), skin, 0, 0, 0, J.neck);
  const HD = J.head;
  face(HD, {skin, skinD, brow:hairD, jaw:[0.066, 0.068, 0.058], iris:0x3f7d5a, lidTilt:-0.10, browT:0.0065, browTilt:0.10, nose:0.86, chin:0.72, noseTip:paint(0xe3a384, sm()), lid:hairD});
  const lip = M(0xb85a50, sm({roughness:0.6}));
  A(ell(0.0065, 0.0042, 0.019, 12, 8), lip, 0.0885, 0.0145, 0, HD); A(ell(0.0065, 0.0048, 0.016, 12, 8), lip, 0.0865, 0.0085, 0, HD);
  for(const s of [-1,1]){ A(ell(0.004, 0.009, 0.013, 10, 6), paint(0xe6a084, sm()), 0.083, 0.045, 0.036*s, HD);
    for(const [y,z] of [[0.052,0.024],[0.047,0.032],[0.054,0.038]]) A(ell(0.0022, 0.0018, 0.0018, 6, 4), skinD, 0.0935-z*0.13, y, z*s, HD); }
  // auburn hair: cap at the back, side locks, plait down the nape
  A(ell(0.093, 0.10, 0.084, 22, 14), hair, -0.012, 0.09, 0, HD);
  for(const s of [-1,1]) A(ell(0.017, 0.05, 0.01, 10, 8), hair, 0.03, 0.082, 0.077*s, HD);
  A(ell(0.03, 0.03, 0.036, 12, 8), hair, -0.095, 0.035, 0, HD);
  A(new THREE.TorusGeometry(0.02, 0.006, 6, 14).rotateX(Math.PI/2), team, -0.107, 0.012, 0, HD);
  for(let i=0;i<6;i++){ const t = i/5; for(const z of [-1,1]) A(ell(0.017-0.005*t, 0.019, 0.016-0.005*t, 10, 8), (i+(z>0))%2 ? hair : hairD, -0.112-0.036*t, -0.008-0.024*i - (z>0?0.008:0), 0.0085*z, HD); }
  A(C(0.0105, 0.012, 10), team, -0.149, -0.152, 0, HD); A(ell(0.01, 0.022, 0.012, 10, 8), hair, -0.151, -0.174, 0, HD);

  // ---------- forestry helmet, raised mesh visor and ear defenders ----------
  const HM = new THREE.Group(); HM.name = 'helmet'; HM.position.set(0.0, 0.116, 0); HM.rotation.z = -2*D; HD.add(HM);
  const hP = [[0.112,0],[0.1145,0.016],[0.112,0.045],[0.101,0.078],[0.078,0.104],[0.045,0.12],[0.0004,0.126]], hx = 1.14, hz = 0.95;
  A(lathe([[0.0004,-0.001]].concat(hP), 30).scale(hx, 1, hz), orange, 0, 0, 0, HM);
  wrap(HM, hP, hx, hz, 0.0, 0.014, 0.004, orangeD);
  plate(crescent(0.115, 0.10, 0.178, 0.112, -64, 64, 16), -0.002, 0.007, orange, HM, 0.002);    // peak
  const over = (z, y0, out) => { const P = []; for(let i=0;i<=16;i++){ const t = i/16*2-1, y = y0 + (0.126-y0)*(1-Math.pow(Math.abs(t), 2.4)); const r = radAt(hP, Math.min(y,0.1255)), zz = z/hz; P.push(V(Math.sign(t)*Math.sqrt(Math.max(0, r*r-zz*zz))*hx, y+out, z)); } return P; };
  strapPath(HM, over(0, 0.02, 0.001), 0.036, 0.008, team, V(0, -0.03, 0), 0.008);        // team stripe over the crown
  for(const s of [-1,1]) A(tube(over(0.043*s, 0.03, -0.004), 0.0065, 24, 6), orangeD, 0, 0, 0, HM);
  for(const s of [-1,1]) for(const x of [-0.035, 0, 0.035]) A(rbox(0.018, 0.02, 0.008, 0.003), blk, x, 0.078, 0.086*s, HM).rotation.x = -0.75*s;   // vents
  const VS = new THREE.Group(); VS.name = 'visor'; VS.position.set(0.012, 0.022, 0); VS.rotation.z = 58*D; HM.add(VS);    // hinge at the temples: rotation.z 0 = lowered
  { const vx = 0.152, vz = 0.118, a0 = 68, vp = (a, y) => V(vx*Math.cos(a*D), y, vz*Math.sin(a*D)), arc = y => Array.from({length:15}, (_,i) => vp(-a0 + i*2*a0/14, y));
    const net = new THREE.MeshStandardMaterial({color:KIT.lin(0x15191a), roughness:0.8, side:THREE.DoubleSide, transparent:true, opacity:0.5, depthWrite:false});
    const g = new THREE.CylinderGeometry(1, 1, 0.14, 20, 1, true, (90-a0)*D, 2*a0*D); g.scale(vx, 1, vz); A(g, net, 0, -0.082, 0, VS);
    for(const y of [-0.012, -0.152]) A(tube(arc(y), 0.0055, 28, 6), blk, 0, 0, 0, VS);
    for(let i=1;i<8;i++) A(tube(arc(-0.012-i*0.0175), 0.0014, 20, 4), blk, 0, 0, 0, VS);
    for(let i=0;i<=16;i++){ const a = -a0 + i*2*a0/16; rod(VS, vp(a,-0.012), vp(a,-0.152), i%16 ? 0.0014 : 0.0055, blk, 5); }
    for(const s of [-1,1]){ rod(VS, V(0, 0, vz*0.99*s), vp(a0*s, -0.012), 0.006, blk, 8); A(C(0.013, 0.014, 14), grey, 0, 0, 0.1155*s, VS).rotation.x = Math.PI/2; } }
  for(const s of [-1,1]){
    A(rbox(0.03, 0.03, 0.014, 0.004), blk, -0.012, 0.018, 0.112*s, HM);
    rod(HM, V(-0.03, 0.02, 0.116*s), V(-0.022, -0.048, 0.121*s), 0.0045, metal, 8); rod(HM, V(0.004, 0.02, 0.116*s), V(0.004, -0.048, 0.121*s), 0.0045, metal, 8);
    A(ell(0.036, 0.045, 0.014, 18, 12), blk, -0.008, -0.052, 0.091*s, HM);                 // cushion
    A(ell(0.033, 0.042, 0.027, 18, 12), team, -0.008, -0.052, 0.103*s, HM);                // cup
    A(ell(0.017, 0.024, 0.008, 14, 10), silver, -0.008, -0.052, 0.126*s, HM);
  }

  // ---------- arms ----------
  const upP = [[0.040,-0.285],[0.045,-0.2],[0.05,-0.11],[0.049,-0.03]], foP = [[0.033,-0.25],[0.039,-0.14],[0.044,-0.06],[0.041,0]];
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', UA = J[p+'upperarm'], FA = J[p+'forearm'];
    A(ell(0.047, 0.032, 0.076, 14, 10), team, -0.012, -0.002, 0.075*s, J[p+'clavicle']);
    A(ell(0.051, 0.076, 0.049, 16, 12), team, 0, -0.026, 0.0, UA);
    A(capsule(LUA, 0.040, 0.041, 16, [[0.05,-0.11],[0.045,-0.2]]), hiv, 0, 0, 0, UA);
    wrap(UA, upP, 1, 1, -0.115, -0.085, 0.007, silver); wrap(UA, upP, 1, 1, -0.205, -0.17, 0.0045, silver);
    A(capsule(LFA-0.035, 0.0415, 0.034, 16, [[0.045,-0.06],[0.04,-0.14]]), hiv, 0, 0, 0, FA);
    A(ell(0.044, 0.02, 0.043, 14, 8), hiv, 0.004, -0.035, 0, FA); A(ell(0.0455, 0.016, 0.0445, 14, 8), hiv, 0, -0.085, 0, FA);
    wrap(FA, foP, 1, 1, -0.16, -0.128, 0.0045, silver); wrap(FA, foP, 1, 1, -0.225, -0.195, 0.004, hivD);
    glove(p, glv, glvD, 1.08, 0.043, 0.046);
  }

  // ---------- legs: trousers, saw chaps (front only, buckled behind) and boots ----------
  const thP = [[0.066,-0.43],[0.07,-0.33],[0.081,-0.22],[0.089,-0.09],[0.088,0.03]], shP = [[0.073,-0.335],[0.064,-0.26],[0.062,-0.17],[0.066,-0.08],[0.064,0.035]];
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'];
    A(capsule(LTH, 0.088, 0.059, 18, [[0.089,-0.09],[0.08,-0.22],[0.067,-0.33]]).scale(1, 1, 0.95), pants, 0, 0, 0, TH);
    A(capsule(0.24, 0.059, 0.05, 16, [[0.059,-0.08],[0.055,-0.17]]), pants, 0, 0, 0, SH); A(ell(0.038, 0.085, 0.042, 14, 10), pants, -0.022, -0.115, 0, SH);
    A(lathe([[0.05,-0.262],[0.06,-0.256],[0.062,-0.236],[0.056,-0.205]], 18).scale(1.1, 1, 1), pants, 0, 0, 0, SH);
    const a0 = s > 0 ? -72 : -104, a1 = s > 0 ? 104 : 72;                                // wraps further round the outside
    wrap(TH, thP, 1, 0.95, -0.44, 0.02, 0.012, chap, a0, a1); wrap(SH, shP, 1.04, 1, -0.33, 0.035, 0.01, chap, a0, a1);
    const strip = (par, pr, kx, kz, a, y0, y1, w, m, o) => { const P = []; for(let i=0;i<=5;i++){ const y = y0+(y1-y0)*i/5, r = radAt(pr,y)+o; P.push(V(r*Math.cos(a*D)*kx, y, r*Math.sin(a*D)*kz)); }
      for(let i=0;i<5;i++) strap(par, P[i], P[i+1], w, 0.007, m, V(Math.cos(a*D), 0, Math.sin(a*D)), 0.004); };
    for(const a of [a0+1, a1-1]){ strip(TH, thP, 1, 0.95, a, -0.435, 0.0, 0.014, edge, 0.011); strip(SH, shP, 1.04, 1, a, -0.328, 0.03, 0.014, edge, 0.0095); }
    strip(TH, thP, 1, 0.95, 38*s, -0.43, -0.03, 0.022, edge, 0.012);                       // hi-vis stripe down the leg
    strip(SH, shP, 1.04, 1, 38*s, -0.325, 0.03, 0.022, edge, 0.0105);
    wrap(SH, shP, 1.04, 1, -0.334, -0.318, 0.014, edge, a0, a1);
    A(rbox(0.012, 0.12, 0.085, 0.006), chapD, 0.079, -0.02, 0, SH);                       // knee reinforcement
    for(const y of [-0.035, 0]) A(rbox(0.006, 0.005, 0.07, 0.002), edge, 0.0865, y-0.005, 0, SH);
    for(const y of [-0.12, -0.30]){ wrap(TH, thP, 1, 0.95, y-0.011, y+0.011, 0.006, blk, a1-4, a0+364); onLimb(A(rbox(0.012, 0.028, 0.03, 0.003), metal, 0, 0, 0, TH), s, -42, y, radAt(thP,y)+0.007); }
    for(const y of [-0.10, -0.23]){ wrap(SH, shP, 1.04, 1, y-0.011, y+0.011, 0.003, blk, a1-4, a0+364); onLimb(A(rbox(0.012, 0.028, 0.03, 0.003), metal, 0, 0, 0, SH), s, -42, y, radAt(shP,y)+0.004); }
    workBoot(p, boot, bootD, sole, lace, metal);
  }

  // ---------- chainsaw (hangs on the right hand; group 'tool') ----------
  const T = new THREE.Group(); T.scale.setScalar(KS); J.tool.add(T);
  extrude([[-0.13,-0.072],[0.118,-0.072],[0.128,-0.03],[0.122,0.03],[0.07,0.062],[-0.07,0.074],[-0.135,0.05]], 0.104, orange, 0, T, 0.012);   // engine housing
  extrude([[-0.125,0.05],[0.055,0.05],[0.04,0.082],[-0.06,0.094],[-0.115,0.078]], 0.084, white, 0, T, 0.01);                                  // filter cover
  A(C(0.009, 0.012, 12), blk, -0.03, 0.093, 0, T);
  for(let i=0;i<4;i++) A(rbox(0.006, 0.006, 0.088, 0.002), grey, 0.0+i*0.013, 0.088-i*0.004, 0, T);
  // starter side (left): round vented cover and pull cord
  A(C(0.054, 0.02, 24), blk, -0.01, -0.012, -0.058, T).rotation.x = Math.PI/2; A(C(0.044, 0.012, 24), orangeD, -0.01, -0.012, -0.069, T).rotation.x = Math.PI/2;
  for(let i=0;i<6;i++) A(rbox(0.032, 0.006, 0.004, 0.0015), blk, -0.01+0.024*Math.cos(i*60*D), -0.012+0.024*Math.sin(i*60*D), -0.0755, T).rotation.z = i*60*D;
  A(rbox(0.04, 0.014, 0.014, 0.005), blk, 0.045, 0.045, -0.062, T); for(const x of [-0.095, 0.08]) A(C(0.015, 0.012, 14), grey, x, -0.048, -0.055, T).rotation.x = Math.PI/2;
  // clutch side (right): bar cover with nuts
  extrude([[-0.06,-0.066],[0.15,-0.06],[0.165,-0.012],[0.13,0.03],[-0.03,0.036],[-0.07,0.0]], 0.026, grey, 0.064, T, 0.006);
  for(const x of [0.055, 0.095]) A(C(0.009, 0.01, 6), metal, x, -0.014, 0.079, T).rotation.x = Math.PI/2;
  A(rbox(0.09, 0.03, 0.005, 0.002), orange, 0.0, -0.02, 0.078, T);
  // muffler and spiked bumper
  A(rbox(0.03, 0.06, 0.07, 0.006), metal, 0.132, 0.005, -0.012, T); for(let i=0;i<3;i++) A(rbox(0.005, 0.005, 0.05, 0.001), blk, 0.148, -0.01+i*0.014, -0.012, T);
  for(let i=0;i<4;i++) A(new THREE.ConeGeometry(0.008, 0.034, 6), metal, 0.155, -0.05+i*0.017, 0.03, T).rotation.z = -Math.PI/2;
  A(rbox(0.02, 0.075, 0.016, 0.003), metal, 0.135, -0.024, 0.03, T);
  // guide bar, chain and cutters
  { const x0 = 0.09, x1 = 0.69, h = 0.044, y = -0.016, z = 0.046, out = (e, n=8) => { const P = [[x0, y-h-e]]; for(let i=0;i<=n;i++){ const a = -90+180*i/n; P.push([x1-h + (h+e)*Math.cos(a*D), y + (h+e)*Math.sin(a*D)]); } P.push([x0, y+h+e]); return P; };
    extrude(out(0.007), 0.006, chain, z, T, 0.001); extrude(out(0), 0.0095, steel, z, T, 0.0015);
    A(rbox(0.30, 0.013, 0.0115, 0.002), orange, 0.38, y, z, T); A(C(0.007, 0.012, 12), blk, x1-h, y, z, T).rotation.x = Math.PI/2;
    const tooth = (px, py, a) => { const t = A(rbox(0.018, 0.010, 0.011, 0.002), steel, px, py, z, T); t.rotation.z = a + 0.18; };
    for(let i=0;i<14;i++){ const x = 0.185+i*0.035; tooth(x, y+h+0.009, 0); tooth(x, y-h-0.009, Math.PI); }
    for(const a of [-60,-20,20,60]) tooth(x1-h+(h+0.009)*Math.cos(a*D), y+(h+0.009)*Math.sin(a*D), (a-90)*D); }
  // front handle (tubular, wraps round the left side) and hand guard
  const fz = [V(0.05, -0.066, 0.05), V(0.05, 0.0, 0.074), V(0.035, 0.085, 0.075), V(0.03, 0.124, 0.05), V(0.03, 0.128, 0.0), V(0.03, 0.126, -0.06), V(0.03, 0.10, -0.095), V(0.035, 0.02, -0.103), V(0.04, -0.05, -0.09), V(0.04, -0.07, -0.045)];
  A(tube(fz, 0.0145, 60, 10), blk, 0, 0, 0, T);
  const gd = A(rbox(0.012, 0.115, 0.15, 0.005), blk, 0.108, 0.115, -0.008, T); gd.rotation.z = -0.22;
  for(const z of [-0.07, 0.054]) A(rbox(0.05, 0.03, 0.012, 0.004), blk, 0.085, 0.055, z*0.85, T);
  // rear handle: grip, throttle, lower guard
  const rg = A(tube([V(-0.11, 0.05, 0), V(-0.15, 0.045, 0), V(-0.235, 0.028, 0), V(-0.315, 0.008, 0), V(-0.345, -0.02, 0), V(-0.335, -0.06, 0), V(-0.28, -0.078, 0), V(-0.18, -0.078, 0), V(-0.11, -0.062, 0)], 0.0155, 60, 10), blk, 0, 0, 0, T);
  A(rbox(0.05, 0.008, 0.06, 0.003), blk, -0.29, -0.078, 0, T); A(rbox(0.034, 0.02, 0.012, 0.004), orangeD, -0.185, 0.018, 0, T); A(rbox(0.06, 0.008, 0.014, 0.003), orangeD, -0.175, 0.056, 0, T).rotation.z = 0.2;


  const BULK = {hips:[1.16,1.1], spine:[1.14,1.06], chest:[1.14,1.06], neck:[1.08,1.06], clavicle:[1.08,1.05],
    upperarm:[1.12,1.12], forearm:[1.08,1.08], thigh:[1.1,1.06], shin:[1.08,1.06], foot:[1.04,1.04], toes:[1.04,1.04]};
  // ---------- BULK: thicken each bone's meshes about its own axis (joints stay put) ----------
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.10*sstep(0.08, 0.235, y) - 0.06*sstep(0.27, 0.30, y);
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
