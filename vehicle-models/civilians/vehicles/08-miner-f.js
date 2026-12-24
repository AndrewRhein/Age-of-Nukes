// Miner, woman — a jointed figure (THREE.Group bones on the real joint centres) leaning into a loaded ore cart.
(function(){
const D = Math.PI / 180;
const LUA = 0.285, LFA = 0.25, LTH = 0.425, LSH = 0.40;      // upper arm, forearm, thigh, shin (m)
const HIPY = 0.885, SHZ = 0.166;                             // hip height in the stride, half shoulder width
const BAR = {x:0.60, y:0.985, z:0.21};                       // push bar of the cart, hand spacing
function plant(o, p, x, z, up, yaw, kz){                     // foot on the ground, heel raised by `up` degrees
  const {V, J} = o, a = up*D, s = p === 'r_' ? 1 : -1;
  o.ik2(J[p+'thigh'], J[p+'shin'], V(x, 0.0275 + 0.145*Math.sin(a) + 0.068*Math.cos(a) + 0.0085*Math.sin(a), z), V(1, 0, kz*s), LTH, LSH, -1);
  o.setWQ(J[p+'foot'], o.qEuler(0, -yaw*s*D, -a, 'YZX')); J[p+'toes'].rotation.z = a; o.root.updateMatrixWorld(true);
}
function pose(o){
  const {V, J} = o; J.head.position.y = 0.082;
  J.hips.rotation.set(0, 5*D, -7*D); J.spine.rotation.set(0, -2*D, -9*D); J.chest.rotation.set(0, -3*D, -8*D);
  J.neck.rotation.set(0, 2*D, 4*D); J.head.rotation.set(0, 8*D, 14*D);
  plant(o, 'l_', 0.235, -0.10, 0, 5, 0.12); plant(o, 'r_', -0.46, 0.105, 34, 7, 0.12);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    o.fingers(p, {index:[72,84], middle:[76,88], ring:[78,88], pinky:[82,86]}, [70, 18, -55]);
    o.grip(p, V(BAR.x, BAR.y, BAR.z*s), V(0, 0, -s), V(-0.15, -0.55, 1.0*s));
  }
  o.carry('load', 'r_hand', new o.THREE.Matrix4());          // cart is modelled in world axes, hung on the right hand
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
  id:'miner-f', name:'Miner', nation:'United States', role:'Hauls ore from the mine in a cart', skeleton:SKEL,
  build(K){
  const {THREE, add, cyl, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const sm = o => Object.assign({flatShading:false}, o || {});
  const team = mats.team;

  // ---------- geometry helpers ----------
  const TILE = 0.085;                                        // size of one cloth-pattern repeat (m)
  function fabric(draw){                                     // woven cloth texture, one repeat per tile
    const n = 64, cv = document.createElement('canvas'); cv.width = cv.height = n; draw(cv.getContext('2d'), n);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, sm({map:t, vertexColors:true})); m.userData.ao = true; m.userData.cloth = true; return m;
  }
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

  // bare hand with knuckles, nails and thumb
  function hand(p, skin, skinD, k){
    const s = p === 'r_' ? 1 : -1, HA = J[p+'hand'];
    A(new THREE.CylinderGeometry(0.030*k, 0.031*k, 0.05, 14).scale(1, 1, 0.82), skin, 0, 0.006, 0, HA);   // wrist
    A(rbox(0.080, 0.094, 0.029, 0.012), skin, 0, -0.052, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), skin, 0.026, -0.036, -0.009*s, HA);
    A(ell(0.014, 0.034, 0.012, 10, 8), skin, -0.028, -0.045, -0.008*s, HA);
    for(const f of Object.keys(FING)){
      const [fx, fy, l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), skin, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.82, 10), skin, 0, 0, 0, J[p+f+'2']);
      A(ell(r*0.9, r*0.9, 0.005, 8, 6), skinD, fx, fy + 0.004, 0.0135*s, HA);
      A(rbox(r*1.2, 0.011, 0.003, 0.001), skinD, 0, -l2, r*0.78*s, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), skin, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), skin, 0, 0, 0, J[p+'thumb2']);
  }

  // face: smooth cheeks, simple eyes, brows, nose and mouth
  function face(HD, o){
    const {skin, skinD, brow, jaw} = o;
    A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
    A(ell(jaw[0], jaw[1], jaw[2], 22, 16), skin, 0.026, 0.036, 0, HD);
    A(ell(0.024, 0.02, 0.026, 12, 8), skin, 0.022 + jaw[0]*0.78, -0.012, 0, HD);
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
  // rubber boot: shaft on the shin, foot and toe box on their own joints
  function rubberBoot(p, mat, trim, sole, top, rT){
    const SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'], b = -LSH;
    A(lathe([[0.0004,b-0.012],[0.05,b-0.008],[0.051,b+0.03],[0.053,b+0.09],[rT-0.002,top-0.04],[rT,top-0.004],[rT-0.004,top],[0.0004,top-0.001]], 20).scale(1.12, 1, 1), mat, 0, 0, 0, SH);
    A(lathe([[rT-0.002,top-0.024],[rT+0.0035,top-0.02],[rT+0.0035,top-0.002],[rT-0.002,top+0.003]], 20).scale(1.12, 1, 1), trim, 0, 0, 0, SH);
    A(new THREE.TorusGeometry(0.053, 0.0035, 5, 18).rotateX(Math.PI/2).scale(1.12, 1, 1), mat, 0, b+0.05, 0, SH);
    A(new THREE.TorusGeometry(0.0525, 0.0035, 5, 18).rotateX(Math.PI/2).scale(1.12, 1, 1), mat, 0, b+0.03, 0, SH);
    A(rbox(0.006, 0.045, 0.022, 0.002), trim, -(rT+0.001)*1.12, top-0.045, 0, SH);
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.06, 0.04), -0.095, -0.074, sole, FT, 0.003);
    plate(fo, -0.078, -0.046, mat, FT, 0.008);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.052,0.03],[0.052,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.022, mat, FT);
    A(rbox(0.012, 0.035, 0.05, 0.004), trim, -0.071, -0.056, 0, FT);
    const hw = x => x < -0.05 ? 0.041 : x < 0.06 ? 0.045 : 0.05;
    for(let i=0;i<5;i++){ const x = -0.058 + i*0.05; A(rbox(0.018, 0.012, 2*hw(x)*1.06 + 0.006, 0.002), sole, x, -0.088, 0, FT); }
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.06, 0.0), -0.027, -0.006, sole, TO, 0.003);
    frustum(to, [[-0.006,0.046],[0.03,0.045],[0.058,0.036],[0.072,0.018],[0.076,0],[0.072,-0.018],[0.058,-0.036],[0.03,-0.045],[-0.006,-0.046]], -0.01, 0.026, mat, TO);
    A(ell(0.05, 0.022, 0.045, 16, 10), mat, 0.045, 0.016, 0, TO);
    A(rbox(0.012, 0.014, 0.06, 0.004), sole, 0.1, -0.006, 0, TO);
    for(let i=0;i<2;i++) A(rbox(0.018, 0.012, 0.108, 0.002), sole, 0.02 + i*0.045, -0.020, 0, TO);
  }

  // ---------- materials ----------
  const cov = paint(0xd2601f, sm()), covD = paint(0xa84915, sm()), tape = M(0xdfe3dc, sm({roughness:0.45}));
  const skin = paint(0xe0ac88, sm({roughness:0.78})), skinD = paint(0xbd8264, sm());
  const hair = paint(0x9a4218, sm()), hairD = paint(0x74300f, sm()), lip = M(0xb4604f, sm());
  const glove = paint(0xb58b4e, sm()), gloveD = paint(0x7d5a2e, sm());
  const hat = paint(0xf1efe6, sm({roughness:0.6})), hatD = paint(0xc9c6ba, sm()), blk = M(0x26282a, sm({roughness:0.6}));
  const lampM = new THREE.MeshStandardMaterial({color:0xfff2b8, emissive:0xffd95a, emissiveIntensity:0.75, roughness:0.3});
  const bootM = paint(0x3a3532, sm()), bootT = paint(0xe0b32a, sm()), soleM = M(0x1e1c1a, sm());
  const metal = M(0x8b9094, sm({roughness:0.4}));
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;

  // ---------- hips: coverall seat, rolled waist, knotted sleeves ----------
  A(ell(0.108, 0.105, 0.156, 22, 14), cov, -0.012, -0.03, 0, H);
  A(ell(0.075, 0.06, 0.09, 14, 10), cov, 0, -0.09, 0, H);
  A(lathe([[0.158,-0.07],[0.157,-0.03],[0.148,0.02],[0.136,0.07],[0.128,0.10],[0.0004,0.101]], 26).scale(0.74, 1, 1), cov, -0.002, 0, 0, H);
  A(lathe([[0.135,0.028],[0.155,0.032],[0.163,0.046],[0.158,0.06],[0.137,0.064]], 28).scale(0.78, 1, 1), cov, -0.002, 0, 0, H);
  A(lathe([[0.130,0.056],[0.149,0.060],[0.156,0.074],[0.150,0.089],[0.128,0.093]], 28).scale(0.78, 1, 1), covD, -0.002, 0, 0, H);
  const knot = A(ell(0.030, 0.034, 0.040, 14, 10), cov, 0.128, 0.052, 0, H); knot.rotation.x = 0.3;
  A(rbox(0.030, 0.062, 0.030, 0.011), covD, 0.142, 0.052, 0, H).rotation.x = 0.35;
  // the coverall's top hangs folded over the seat
  A(ell(0.034, 0.105, 0.128, 18, 12), cov, -0.120, -0.018, 0, H).rotation.z = -0.10;
  A(ell(0.030, 0.034, 0.120, 16, 10), covD, -0.134, 0.052, 0, H);
  A(new THREE.CylinderGeometry(1, 1, 0.026, 20, 1).scale(0.0375, 1, 0.1300), tape, -0.1215, -0.035, 0, H).rotation.z = -0.10;
  A(rbox(0.012, 0.03, 0.12, 0.005), covD, -0.137, -0.105, 0, H).rotation.z = 0.35;
  for(const s of [-1,1]) A(rbox(0.006, 0.075, 0.006, 0.002), covD, 0.108, -0.035, 0.045*s, H).rotation.x = 0.5*s;

  // cap-lamp battery on the waist, her right hip at the back
  const bat = new THREE.Group(); H.add(bat); bat.position.set(-0.088, 0.066, 0.118); bat.rotation.y = 0.85*Math.PI;
  A(rbox(0.044, 0.085, 0.07, 0.008), blk, 0, 0, 0, bat); A(rbox(0.047, 0.016, 0.073, 0.004), metal, 0, 0.036, 0, bat);
  A(rbox(0.004, 0.03, 0.04, 0.001), bootT, 0.023, -0.008, 0, bat);

  // ---------- torso: tank top over bare shoulders ----------
  const spP = [[0.0004,-0.09],[0.134,-0.085],[0.129,-0.03],[0.122,0.03],[0.124,0.09],[0.118,0.15],[0.0004,0.155]];
  A(lathe(spP, 28).scale(0.74, 1, 1), team, 0, 0, 0, SP);
  const chS = [[0.0004,-0.05],[0.122,-0.045],[0.130,0.02],[0.139,0.08],[0.144,0.13],[0.149,0.17],[0.143,0.202],[0.113,0.232],[0.078,0.254],[0.054,0.274],[0.0004,0.28]];
  const chT = [[0.0004,-0.075],[0.128,-0.07],[0.131,-0.03],[0.137,0.02],[0.145,0.075],[0.149,0.115],[0.151,0.142],[0.146,0.150],[0.130,0.152]];
  A(lathe(chS, 28).scale(0.70, 1, 1), skin, 0, 0, 0, CH);
  A(lathe(chT, 28).scale(0.72, 1, 1), team, 0, 0, 0, CH);
  A(ell(0.060, 0.066, 0.112, 26, 16), team, 0.066, 0.082, 0, CH);                  // bust, one soft volume
  for(const s of [-1,1]){ const z = 0.076*s, P = (y, d) => surf(chS, 0.70, y, z, d, 0.006), ys = [0.125, 0.150, 0.170, 0.190, 0.205, 0.220, 0.232, 0.243, 0.250];
    strapPath(CH, [...ys.map(y => P(y, 1)), V(0, 0.262, z), ...ys.slice().reverse().map(y => P(y, -1))], 0.034, 0.010, team, V(0, 0.12, z), 0.007);
    A(ell(0.052, 0.056, 0.058, 18, 14), skin, -0.026, 0.178, 0.106*s, CH); }          // shoulder blades
  A(tube([V(0.102,0.140,-0.058), V(0.110,0.128,-0.03), V(0.112,0.124,0), V(0.110,0.128,0.03), V(0.102,0.140,0.058)], 0.0045, 18, 6), team, 0, 0, 0, CH);

  // ---------- neck, head, braid ----------
  A(lathe([[0.0004,-0.04],[0.066,-0.036],[0.056,-0.008],[0.0515,0.03],[0.051,0.09],[0.0004,0.10]], 18).scale(0.98, 1, 1), skin, 0, 0, 0, NK);
  face(HD, {skin, skinD, brow:hairD, jaw:[0.066, 0.069, 0.058], iris:0x3f7a55, lidTilt:-0.10, browT:0.0055, browTilt:-0.12, nose:0.86});
  A(ell(0.050, 0.046, 0.044, 18, 12), skin, 0.038, 0.012, 0, HD);                  // chin line
  A(ell(0.0055, 0.0038, 0.0165, 12, 6), lip, 0.0905, 0.0125, 0, HD); A(ell(0.006, 0.0042, 0.013, 12, 6), lip, 0.0895, 0.0065, 0, HD);
  A(new THREE.SphereGeometry(1, 22, 12, -Math.PI*0.5, Math.PI, 0.18*Math.PI, 0.55*Math.PI).scale(0.107, 0.121, 0.089), hair, 0.004, 0.086, 0, HD);
  A(ell(0.05, 0.065, 0.074, 16, 12), hair, -0.054, 0.045, 0, HD);
  for(const s of [-1,1]){ A(ell(0.026, 0.05, 0.010, 12, 8), hair, 0.028, 0.092, 0.0775*s, HD).rotation.z = -0.15;
    A(tube([V(0.045,0.105,0.077*s), V(0.054,0.06,0.074*s), V(0.047,0.012,0.068*s)], 0.006, 12, 5), hair, 0, 0, 0, HD); }
  { root.updateMatrixWorld(true);                                                  // braid lies on her back
    const a = CH.worldToLocal(HD.localToWorld(V(-0.090, 0.012, 0)));
    const c = new THREE.CatmullRomCurve3([a, V(-0.098, 0.27, 0.004), V(-0.112, 0.20, 0.014), V(-0.124, 0.12, 0.026), V(-0.122, 0.03, 0.034)]);
    for(let i=0;i<=11;i++){ const t = i/11, q = c.getPoint(t), d = c.getTangent(t), k = 1.05 - 0.38*t;
      const m = A(ell(0.019*k, 0.024, 0.024*k, 12, 8), i%2 ? hairD : hair, q.x, q.y, q.z + (i%2 ? 0.006 : -0.006), CH);
      m.quaternion.setFromUnitVectors(V(0,-1,0), d); m.rotateX(i%2 ? 0.45 : -0.45); }
    A(C(0.015, 0.018, 12), team, -0.121, 0.012, 0.034, CH); A(ell(0.014, 0.032, 0.017, 10, 8), hair, -0.120, -0.018, 0.034, CH); }

  // ---------- hard hat with cap lamp ----------
  const HT = new THREE.Group(); HT.name = 'hat'; HT.position.set(0.004, 0.118, 0); HT.rotation.z = 0.07; HD.add(HT);
  A(lathe([[0.110,-0.006],[0.127,-0.006],[0.128,0.006],[0.123,0.045],[0.106,0.086],[0.076,0.112],[0.038,0.125],[0.0004,0.128]], 30).scale(1, 1, 0.88), hat, 0, 0, 0, HT);
  A(lathe([[0.120,-0.012],[0.139,-0.011],[0.141,-0.003],[0.137,0.003],[0.122,0.004]], 30).scale(1, 1, 0.89), hatD, 0, 0, 0, HT);
  { const pts = []; for(let i=0;i<=14;i++){ const t = (-62 + i*124/14)*D; pts.push([0.105 + 0.082*Math.cos(t), 0.110*Math.sin(t)]); } pts.push([0.09, 0.09], [0.09, -0.09]);
    plate(pts, -0.012, -0.001, hat, HT, 0.003); }
  const HP = [[0.128,0.006],[0.123,0.045],[0.106,0.086],[0.076,0.112],[0.038,0.125]];
  const over = (z, o) => { const q = []; for(const k of [1,-1]){ const l = HP.map(([R, y]) => { const w = z/0.88, x = Math.sqrt(Math.max(0, R*R - w*w)), n = Math.hypot(x, y*0.9) || 1; return V(k*x*(1 + o/n), y + 0.9*y*o/n, z); }).filter(v => Math.abs(v.x) > 0.02); if(k < 0) l.reverse(); else l.push(V(0, l[l.length-1].y + 0.003, z)); q.push(...l); } return q; };
  for(const z of [-0.013, 0.013]) strapPath(HT, over(z, 0.003), 0.027, 0.009, team, V(0, 0, z), 0.007);
  for(const z of [-0.046, 0.046]) A(tube(over(z, 0.0015), 0.0055, 30, 6), hatD, 0, 0, 0, HT);
  const LP = new THREE.Group(); HT.add(LP); LP.position.set(0.122, 0.050, 0); LP.rotation.z = -0.02;
  A(rbox(0.024, 0.05, 0.046, 0.005), blk, 0.002, 0, 0, LP);
  A(C(0.034, 0.036, 20), blk, 0.028, 0, 0, LP).rotation.z = Math.PI/2; A(C(0.037, 0.010, 20), metal, 0.046, 0, 0, LP).rotation.z = Math.PI/2;
  A(ell(0.010, 0.030, 0.030, 18, 10), lampM, 0.050, 0, 0, LP); A(C(0.006, 0.016, 8), blk, 0.026, 0.038, 0, LP);
  A(tube([V(0.120,0.034,0.03), V(0.092,0.040,0.080), V(0.0,0.038,0.1125), V(-0.092,0.030,0.080), V(-0.131,0.01,0.02)], 0.0045, 26, 6), blk, 0, 0, 0, HT);
  { root.updateMatrixWorld(true); const a = CH.worldToLocal(HT.localToWorld(V(-0.131,0.01,0.02))), b = CH.worldToLocal(bat.localToWorld(V(0, 0.045, 0)));
    A(tube([a, V(-0.108, 0.27, 0.045), V(-0.108, 0.20, 0.060), V(-0.110, 0.10, 0.072), V(-0.108, 0.0, 0.085), V(-0.100, -0.10, 0.10), b], 0.0045, 40, 6), blk, 0, 0, 0, CH); }

  // ---------- arms ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', CL = J[p+'clavicle'], UA = J[p+'upperarm'], FA = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.050, 0.042, 0.082, 18, 12), skin, -0.020, -0.018, 0.084*s, CL);
    A(ell(0.048, 0.062, 0.046, 16, 12), skin, 0, -0.024, 0, UA);
    A(capsule(LUA, 0.043, 0.034, 16, [[0.045,-0.09],[0.0415,-0.18]]), skin, 0, 0, 0, UA);
    A(ell(0.022, 0.055, 0.028, 12, 8), skin, 0.018, -0.135, 0, UA);
    A(new THREE.CylinderGeometry(0.0475, 0.0465, 0.040, 20), team, 0, -0.105, 0, UA);              // armband
    A(new THREE.TorusGeometry(0.0465, 0.003, 5, 20).rotateX(Math.PI/2), tape, 0, -0.105, 0, UA);
    A(capsule(LFA, 0.0355, 0.0255, 16, [[0.038,-0.06],[0.033,-0.14]]), skin, 0, 0, 0, FA);
    A(lathe([[0.027,-0.245],[0.031,-0.24],[0.040,-0.175],[0.041,-0.168],[0.034,-0.166]], 18), glove, 0, 0, 0, FA);   // gauntlet cuff
    A(new THREE.TorusGeometry(0.040, 0.0035, 5, 18).rotateX(Math.PI/2), gloveD, 0, -0.171, 0, FA);
    hand(p, glove, gloveD, 1.05);
  }

  // ---------- legs: baggy coverall legs, reflective bands, boots ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'];
    A(capsule(LTH, 0.094, 0.066, 20, [[0.095,-0.09],[0.087,-0.22],[0.074,-0.33]]).scale(1, 1, 0.95), cov, 0, 0, 0, TH);
    A(capsule(0.235, 0.066, 0.063, 18, [[0.067,-0.08],[0.064,-0.16]]).scale(1, 1, 0.97), cov, 0, 0, 0, SH);
    A(ell(0.040, 0.08, 0.045, 14, 10), cov, -0.026, -0.11, 0, SH);
    A(lathe([[0.056,-0.272],[0.068,-0.266],[0.073,-0.245],[0.068,-0.222],[0.060,-0.21]], 20).scale(1.06, 1, 1), covD, 0, 0, 0, SH);
    for(const [y, r, P2] of [[-0.12, 0.0705, SH], [-0.175, 0.0685, SH]]) A(lathe([[r-0.006,y-0.017],[r+0.001,y-0.015],[r+0.001,y+0.015],[r-0.006,y+0.017]], 20).scale(1.06, 1, 1), y < -0.15 ? tape : tape, -0.004, 0, 0, P2);
    A(rbox(0.018, 0.125, 0.092, 0.008), covD, 0.054, -0.012, 0, SH);                                 // knee patch
    for(const k of [-1,1]) A(rbox(0.004, 0.115, 0.004, 0.001), cov, 0.0645, -0.012, 0.036*k, SH);
    onLimb(A(rbox(0.018, 0.12, 0.09, 0.007), cov, 0, 0, 0, TH), s, 0, -0.235, 0.083);                 // leg pocket
    onLimb(A(rbox(0.014, 0.034, 0.096, 0.005), covD, 0, 0, 0, TH), s, 0, -0.178, 0.091);
    limbSeam(TH, s, -35, [[-0.05, 0.095], [-0.2, 0.089], [-0.38, 0.067]], 0.006, 0.004, covD);
    rubberBoot(p, bootM, bootT, soleM, -0.235, 0.058);
    // knotted sleeve lying down the front of the thigh
    const q = s > 0 ? -0.030 : 0.030;
    A(tube([V(0.080, 0.075, q*3.0), V(0.108, 0.03, q*2.2), V(0.110, -0.03, q*1.4)], 0.021, 12, 9), cov, 0, 0, 0, TH);
    const SL = new THREE.Group(); TH.add(SL); SL.position.set(0.110, -0.02, q*1.4); SL.rotation.set(0.06*s, 0, 0.075 - 0.13);
    A(capsule(0.20, 0.024, 0.031, 14, [[0.027,-0.08]]).scale(0.62, 1, 1.25), cov, 0, 0, 0, SL);
    A(new THREE.CylinderGeometry(0.0295, 0.0305, 0.03, 16).scale(0.66, 1, 1.27), tape, 0, -0.13, 0, SL);
    A(new THREE.CylinderGeometry(0.0315, 0.034, 0.034, 16).scale(0.68, 1, 1.25), covD, 0, -0.215, 0, SL);
  }

  // =====================================================================
  // ORE CART (world axes; group `load`, wheels on their own axles)
  // =====================================================================
  const L = J.load, X0 = 1.36;
  const st = paint(0x565b5e, {roughness:0.7}), stD = paint(0x34383b, {roughness:0.7}), rust = paint(0x84492a), wheelM = paint(0x43484b, {roughness:0.6}), bright = M(0xa9adae, {roughness:0.4});
  const YB = 0.33, YT = 0.89, hb = [0.43, 0.29], ht = [0.56, 0.41];
  const half = y => { const t = (y-YB)/(YT-YB); return [hb[0] + (ht[0]-hb[0])*t, hb[1] + (ht[1]-hb[1])*t]; };
  const rect = (y, o) => { const [a, b] = half(y), c = 0.05; return [[a+o-c,b+o],[a+o,b+o-c],[a+o,-b-o+c],[a+o-c,-b-o],[-a-o+c,-b-o],[-a-o,-b-o+c],[-a-o,b+o-c],[-a-o+c,b+o]].map(([x,z]) => [x+X0, z]); };
  const band = (y0, y1, o, mat) => frustum(rect(y0, o), rect(y1, o), y0, y1, mat, L);
  band(YB, YT, 0, st); band(YB-0.006, YB+0.05, 0.012, stD); band(0.58, 0.74, 0.007, team); band(0.560, 0.580, 0.012, stD); band(0.740, 0.760, 0.012, stD);
  // rim angle iron
  for(const s of [-1,1]){ const r1 = A(rbox(2*ht[0]+0.05, 0.05, 0.045, 0.01), stD, X0, YT, s*ht[1], L), r2 = A(rbox(0.045, 0.05, 2*ht[1]+0.05, 0.01), stD, X0 + s*ht[0], YT, 0, L); }
  const rivet = (x,y,z) => A(new THREE.SphereGeometry(0.011, 7, 5), bright, x, y, z, L);
  // ribs down the walls, riveted
  for(const s of [-1,1]){
    for(const k of [-0.72, 0, 0.72]){ const P = (y, o) => { const [a, b] = half(y); return V(X0 + a*k, y, s*(b+o)); };
      strap(L, P(YB+0.01, 0.012), P(YT-0.02, 0.012), 0.052, 0.024, stD, V(0, -0.2, s)); for(const y of [0.41, 0.52, 0.66, 0.80]){ const q = P(y, 0.026); rivet(q.x, q.y, q.z); } }
    for(const k of [-0.55, 0.55]){ const P = (y, o) => { const [a, b] = half(y); return V(X0 + s*(a+o), y, b*k); };
      strap(L, P(YB+0.01, 0.012), P(YT-0.02, 0.012), 0.048, 0.024, stD, V(s, -0.2, 0)); for(const y of [0.41, 0.52, 0.66, 0.80]){ const q = P(y, 0.026); rivet(q.x, q.y, q.z); } }
    for(let i=0;i<7;i++){ rivet(X0 - 0.48 + i*0.16, YT, s*(ht[1]+0.022)); if(i < 5) rivet(X0 + s*(ht[0]+0.022), YT, -0.3 + i*0.15); }
  }
  // underframe, bumpers, coupling
  for(const s of [-1,1]){ A(rbox(1.06, 0.07, 0.06, 0.012), stD, X0, 0.30, 0.17*s, L);
    A(rbox(0.06, 0.09, 0.52, 0.015), stD, X0 + 0.52*s, 0.30, 0, L); A(rbox(0.045, 0.10, 0.15, 0.015), rust, X0 + 0.565*s, 0.30, 0, L);
    for(const k of [-1,1]) A(C(0.014, 0.02, 6), bright, X0 + 0.555*s, 0.30, 0.2*k, L).rotation.z = Math.PI/2;
    A(rbox(0.05, 0.05, 0.46, 0.01), stD, X0 + 0.15*s, 0.30, 0, L); }
  A(new THREE.TorusGeometry(0.034, 0.010, 6, 14), bright, X0 + 0.61, 0.29, 0, L).rotation.x = Math.PI/2;
  A(new THREE.TorusGeometry(0.030, 0.009, 6, 14), bright, X0 + 0.628, 0.245, 0, L).rotation.y = Math.PI/2;
  A(new THREE.TorusGeometry(0.030, 0.009, 6, 14), bright, X0 + 0.628, 0.195, 0, L).rotation.y = 0.2;
  // push bar on two brackets
  rod(L, V(BAR.x, BAR.y, -0.36), V(BAR.x, BAR.y, 0.36), 0.0150, bright, 14);
  for(const s of [-1,1]){ const z = 0.325*s;
    A(ell(0.018, 0.018, 0.012, 10, 8), stD, BAR.x, BAR.y, 0.36*s, L);
    rod(L, V(BAR.x, BAR.y, z), V(X0-ht[0]+0.0, YT-0.02, z), 0.016, stD, 10); rod(L, V(BAR.x+0.05, BAR.y-0.034, z), V(X0-0.505, 0.65, z), 0.013, stD, 10);
    A(rbox(0.02, 0.10, 0.06, 0.005), stD, X0-ht[0]-0.012, YT-0.03, z, L); A(rbox(0.02, 0.06, 0.05, 0.005), stD, X0-0.512, 0.65, z, L); }
  // flanged iron wheels
  const RW = 0.17; let wn = 0;
  for(const wx of [0.29, -0.29]){
    rod(L, V(X0+wx, RW, -0.30), V(X0+wx, RW, 0.30), 0.022, bright, 12);
    for(const s of [-1,1]){
      A(rbox(0.11, 0.12, 0.05, 0.012), stD, X0+wx, 0.215, 0.17*s, L); A(rbox(0.17, 0.02, 0.055, 0.005), rust, X0+wx, 0.262, 0.17*s, L);
      const W = new THREE.Group(); W.name = 'wheel_' + (++wn); W.position.set(X0+wx, RW, 0.262*s); L.add(W);
      const disc = (r, h, m, z, n=28) => { const c = A(cyl(r, r, h, n), m, 0, 0, z*s, W); c.rotation.x = Math.PI/2; return c; };
      disc(RW, 0.018, wheelM, -0.028); disc(0.150, 0.06, wheelM, 0.0); A(new THREE.TorusGeometry(0.133, 0.014, 6, 26), bright, 0, 0, 0.027*s, W);
      disc(0.118, 0.008, blk, 0.029, 24); disc(0.044, 0.05, stD, 0.028, 14); disc(0.022, 0.018, bright, 0.056, 8);
      for(let i=0;i<6;i++){ const a = i*Math.PI/3, m = A(rbox(0.095, 0.026, 0.016, 0.005), wheelM, 0.082*Math.cos(a), 0.082*Math.sin(a), 0.034*s, W); m.rotation.z = a; }
    } }
  // ore heap: jittered boulders with bright ore in them
  let sd = 4711; const rnd = () => (sd = (sd*16807) % 2147483647)/2147483647;
  const rockM = [paint(0x6b655e), paint(0x57524d), paint(0x7d756a)], ore = new THREE.MeshStandardMaterial({color:K.lin(0xf0b02a), emissive:K.lin(0x5a3600), roughness:0.35, metalness:0.15, flatShading:true});
  function rock(r, mat, x, y, z){
    const g = new THREE.DodecahedronGeometry(r, 0), P = g.attributes.position, mm = {};
    for(let i=0;i<P.count;i++){ const k = [P.getX(i),P.getY(i),P.getZ(i)].map(v => v.toFixed(3)).join(); const f = mm[k] || (mm[k] = 0.8 + rnd()*0.4); P.setXYZ(i, P.getX(i)*f, P.getY(i)*f*0.88, P.getZ(i)*f); }
    g.computeVertexNormals(); const m = A(g, mat, x, y, z, L); m.rotation.set(rnd()*6, rnd()*6, rnd()*6); return m;
  }
  const top = (x, z) => YT - 0.035 + 0.27*(1 - Math.pow(Math.abs(x)/0.60, 2))*(1 - Math.pow(Math.abs(z)/0.46, 2));
  frustum(rect(YT-0.03, -0.03), rect(YT-0.03, -0.03).map(([x,z]) => [X0+(x-X0)*0.4, z*0.4]), YT-0.03, YT+0.13, rockM[1], L);
  for(let i=0;i<7;i++) for(let j=0;j<5;j++){ const x = -0.45 + i*0.15 + (rnd()-0.5)*0.05, z = -0.31 + j*0.155 + (rnd()-0.5)*0.05, e = i%6 && j%4 ? 1 : 0.8, r = (0.078 + rnd()*0.036)*e;
    rock(r, rockM[Math.floor(rnd()*3)], X0+x, top(x, z) - r*0.25, z); }
  for(const [x, z, r] of [[0.02,0.02,0.10],[-0.16,-0.08,0.09],[0.17,0.09,0.09]]) rock(r, rockM[2], X0+x, top(x,z)+0.045, z);
  for(let i=0;i<30;i++){ const x = (rnd()-0.5)*0.88, z = (rnd()-0.5)*0.62; rock(0.030 + rnd()*0.026, ore, X0+x, top(x, z) + 0.055, z); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
