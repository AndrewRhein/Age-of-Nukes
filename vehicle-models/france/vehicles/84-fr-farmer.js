// French farmer: heavy-set older man in a tweed flat cap, striped cream shirt with rolled sleeves, dark wool waistcoat with a watch
// chain, brown corduroy trousers and olive rubber boots, team-colour neckerchief and cuffs; pitchfork of hay ('tool').
// Same skeleton and stance as russia/84-ru-farmer. +X front, +Y up, +Z his right.
(function(){
const D = Math.PI / 180;
const LUA = 0.30, LFA = 0.26, LTH = 0.425, LSH = 0.40, HIPY = 0.950, SHZ = 0.208;
function pose({THREE, V, J, root, ik2, grip, fingers, carry, setWQ, qEuler}){
  // slight stoop, wide steady stance
  J.hips.rotation.set(0, -4*D, 0);
  J.spine.rotation.set(0, 2*D, -4*D);
  J.chest.rotation.set(0, 4*D, -5*D);
  J.neck.rotation.set(0, 2*D, -2*D);
  J.head.rotation.set(0, 2*D, 9*D);
  ik2(J.l_thigh, J.l_shin, V(0.09, 0.095, -0.17), V(1, 0, -0.25), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.06, 0.095, 0.17), V(1, 0, 0.35), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 12*D, 0)); setWQ(J.r_foot, qEuler(0, -20*D, 0));
  root.updateMatrixWorld(true);
  // pitchfork: right hand low by the hip, left hand forward, tines high at the front left
  const PR = V(0.30, 1.00, 0.25), PL = V(0.47, 1.24, -0.12), dir = PL.clone().sub(PR).normalize();
  grip('r_', PR, dir, V(-0.35, -0.35, 1.0));
  grip('l_', PL, dir, V(-0.1, -0.55, -1.2));
  const C = {index:[70,80], middle:[76,88], ring:[80,88], pinky:[84,86]};
  fingers('r_', C, [62,34,34]); fingers('l_', C, [62,34,34]);
  const Y = V(0,1,0); Y.sub(dir.clone().multiplyScalar(Y.dot(dir))).normalize();
  carry('tool', 'r_hand', new THREE.Matrix4().makeBasis(dir, Y, new THREE.Vector3().crossVectors(dir, Y)).setPosition(PR));   // origin = right-hand grip, +X to the tines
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
  id:'fr-farmer', name:'French Farmer', nation:'France',
  role:'Farmer with a pitchfork of hay (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, cyl, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const sm = o => Object.assign({flatShading:false}, o || {}), two = o => sm(Object.assign({side:THREE.DoubleSide}, o || {}));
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
  const skin = paint(0xd19a78, sm({roughness:0.8})), skinD = paint(0xb0765a, sm()), ruddy = paint(0xc9826a, sm());
  const grey = paint(0x9a9083, sm()), greyD = paint(0x7b7266, sm());
  const plaid = fabric((g, n) => { g.fillStyle = '#d6ccb2'; g.fillRect(0,0,n,n);                       // cream shirt with fine brown stripes
    g.fillStyle = 'rgba(112,84,58,0.75)'; for(const x of [0.10, 0.60]) g.fillRect(n*x,0,4,n); g.fillStyle = 'rgba(150,132,104,0.5)'; for(const x of [0.35, 0.85]) g.fillRect(n*x,0,2,n); });
  const cord = (a, b) => fabric((g, n) => { g.fillStyle = a; g.fillRect(0,0,n,n); g.fillStyle = b; for(let i=0;i<4;i++) g.fillRect(i*n/4,0,n/10,n); });
  const denim = cord('#83603c', '#6d4e30'), denimD = paint(0x5a4028, sm()), stitch = paint(0x8f6d48, sm());       // corduroy trousers
  const hide = paint(0x574c3e, two()), hideD = paint(0x342e27, two()), fleece = hideD, horn = paint(0xb39a6a, sm());  // wool waistcoat, bound edges, horn buttons
  const tweed = paint(0x6f5a42, sm()), tweedD = paint(0x4d3d2c, sm()), leather = paint(0x3d2a1c, sm());
  const brass = M(0xc9a24a, sm({roughness:0.4, metalness:0.2}));
  const boot = paint(0x5d6643, sm({roughness:0.7})), bootT = paint(0x363c28, sm()), sole = M(0x171717, sm());
    const hayA = paint(0xe0bd52, sm()), hayB = paint(0xc79c37, sm()), hayC = paint(0xf0d982, sm());
  const wood = paint(0x9a6b3c, sm()), woodD = paint(0x77502b, sm()), steel = M(0x5e6467, sm({roughness:0.4, metalness:0.25}));

  // ---------- pelvis: overall seat, pockets ----------
  const H = J.hips;
  A(ell(0.118, 0.115, 0.164, 20, 14), denim, -0.012, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), denim, 0, -0.085, 0, H);
  A(lathe([[0.150,-0.075],[0.168,-0.04],[0.172,0.0],[0.170,0.05],[0.166,0.10],[0.0004,0.101]], 24).scale(0.74, 1, 1), denim, 0, 0, 0, H);
  A(lathe([[0.166,-0.018],[0.1785,-0.015],[0.1785,0.014],[0.166,0.017]], 26).scale(0.76, 1, 1), leather, 0, 0, 0, H);      // belt
  A(rbox(0.010, 0.036, 0.046, 0.004), brass, 0.136, 0.000, 0, H); A(rbox(0.006, 0.020, 0.028, 0.002), leather, 0.140, 0.000, 0, H);
  for(const s of [-1,1]){
    onEll(A(rbox(0.012, 0.09, 0.085, 0.005), denimD, 0, 0, 0, H), 0.124, 0.168, 180 - 32*s, -0.02, 0.002);        // back pocket
    onEll(A(rbox(0.004, 0.006, 0.078, 0.0015), stitch, 0, 0, 0, H), 0.124, 0.168, 180 - 32*s, 0.012, 0.009);
    onEll(A(rbox(0.004, 0.006, 0.05, 0.0015), stitch, 0, 0, 0, H), 0.124, 0.168, 180 - 32*s, -0.045, 0.009);
    onEll(A(rbox(0.006, 0.008, 0.075, 0.002), stitch, 0, 0, 0, H), 0.127, 0.172, 42*s, -0.005, 0.001).rotateX(0.5*s); // slanted front pocket
  }
  // work rag in the back pocket (team colour)
  onEll(A(rbox(0.012, 0.09, 0.055, 0.004), team, 0, 0, 0, H), 0.124, 0.168, 148, -0.035, 0.014).rotateX(0.12);
  onEll(A(rbox(0.016, 0.03, 0.062, 0.005), team, 0, 0, 0, H), 0.124, 0.168, 148, 0.022, 0.010);

  // ---------- belly, chest and shirt ----------
  const SP = J.spine, CH = J.chest;
  A(lathe([[0,-0.09],[0.140,-0.085],[0.158,-0.02],[0.162,0.04],[0.154,0.09],[0,0.092]], 24).scale(0.72, 1, 1), plaid, 0, 0, 0, SP);
  A(ell(0.092, 0.135, 0.135, 22, 16), hide, 0.040, 0.03, 0, SP);                      // paunch, buttoned into the vest
  const prof = [[0,-0.12],[0.155,-0.115],[0.164,-0.02],[0.170,0.07],[0.172,0.14],[0.166,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], KX = 0.68;
  A(lathe(prof, 26).scale(KX, 1, 1), plaid, 0, 0, 0, CH);
  // wool waistcoat with bound edges, buttoned low, V open at the neck
  { const rP = y => { for(let i=1;i<prof.length-1;i++) if(y <= prof[i+1][1]){ const [r0,y0] = prof[i], [r1,y1] = prof[i+1]; return r0 + (r1-r0)*(y-y0)/(y1-y0); } return 0.07; };
    const open = y => 2.2 + 36*Math.pow(Math.max(0, (y-0.055)/0.195), 1.15), ys = [-0.135,-0.09,-0.04,0.01,0.055,0.09,0.12,0.15,0.18,0.205,0.228,0.25], N = 40, pos = [], idx = [], X = KX + 0.012;
    const at = (y, a, o) => { const r = rP(Math.max(-0.115, y)) + o + 0.020*Math.pow(Math.min(1, Math.max(0, (0.0-y)/0.13)), 1.3); return V(X*r*Math.cos(a), y, r*Math.sin(a)); };
    ys.forEach(y => { const g = open(y)*D; for(let j=0;j<=N;j++){ const q = at(y, g + (2*Math.PI - 2*g)*j/N, 0.013); pos.push(q.x, q.y, q.z); } });
    for(let i=0;i<ys.length-1;i++) for(let j=0;j<N;j++){ const a = i*(N+1)+j, b = a+1, c = a+N+1, d = c+1; idx.push(a,c,b, b,c,d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.setIndex(idx); g.computeVertexNormals(); A(g, hide, 0, 0, 0, CH);
    for(const s of [-1,1]) A(tube([0.05,0.09,0.13,0.17,0.205,0.23,0.252].map(y => at(y, open(y)*D*s, 0.015)), 0.0052, 22, 6), fleece, 0, 0, 0, CH);      // bound edge of the V
    A(tube([-0.13,-0.09,-0.04,0.01,0.05].map(y => at(y, -0.03, 0.0145)), 0.0055, 14, 5), hideD, 0, 0, 0, CH);                                         // button edge
    for(const y of [-0.10,-0.03,0.035]) A(ell(0.006, 0.011, 0.011, 12, 8), horn, X*(rP(y)+0.019), y, 0.012, CH);
    A(tube([-60,-36,-12,12,36,60].map(a => at(0.252, (180+a)*D, 0.014)), 0.0055, 24, 6), fleece, 0, 0, 0, CH);
    for(const s of [-1,1]){ const side = f => [[0.075,0.150],[0.11,0.150],[0.15,0.146],[0.185,0.138],[0.212,0.126],[0.234,0.112]].map(([y,z]) => { const r = rP(y)+0.015; return V(f*X*Math.sqrt(Math.max(0.0002, r*r - z*z)), y, z*s); });
      A(tube([...side(1), V(0, 0.268, 0.102*s), ...side(-1).reverse(), V(0, 0.050, 0.168*s)], 0.0055, 44, 6, true), fleece, 0, 0, 0, CH);           // armhole
      const pk = [0,1,2,3].map(i => at(-0.045, (24 + i*9)*D*s, 0.0165)); A(tube(pk, 0.0055, 10, 5), hideD, 0, 0, 0, CH); } }                             // slit pocket
  A(lathe([[0.150,-0.070],[0.176,-0.068],[0.179,-0.02],[0.176,0.03],[0.160,0.075],[0.140,0.08]], 28).scale(0.77, 1, 1), hide, 0, 0, 0, SP);
  A(new THREE.TorusGeometry(0.1765, 0.0055, 6, 32).rotateX(Math.PI/2).scale(0.77, 1, 1), fleece, 0, -0.066, 0, SP);
  A(tube([V(0.140, -0.022, 0.014), V(0.137, -0.050, 0.045), V(0.128, -0.048, 0.080), V(0.119, -0.018, 0.104)], 0.0034, 20, 5), brass, 0, 0, 0, SP); A(ell(0.006, 0.012, 0.012, 12, 8), brass, 0.120, -0.018, 0.104, SP);      // watch chain
  A(ell(0.006, 0.011, 0.011, 12, 8), horn, 0.1385, -0.025, 0.012, SP);
  for(const s of [-1,1]){
    // shirt collar points
    const c = A(rbox(0.008, 0.05, 0.05, 0.004), plaid, 0.075, 0.256, 0.040*s, CH); c.rotation.set(0.25*s, -0.55*s, 0.75);
  }
  A(lathe([[0.064,0.255],[0.074,0.262],[0.076,0.296],[0.066,0.302]], 20).scale(0.95, 1, 1.05), plaid, -0.004, 0, 0, CH);
  for(const y of [0.145, 0.185, 0.222]){ const q = surf(prof, KX, y, 0, 1, 0.004); A(C(0.0065, 0.005, 10), M(0xefe6d2, sm()), q.x, y, 0, CH).rotation.z = Math.PI/2 - 0.15; }
  // neckerchief (team colour): roll, knot, two tails, triangle on the back
  A(new THREE.TorusGeometry(0.076, 0.017, 8, 22).rotateX(Math.PI/2), team, 0.0, 0.286, 0, CH).rotation.z = -0.22;
  A(ell(0.018, 0.017, 0.02, 10, 8), team, 0.088, 0.262, 0, CH);
  for(const s of [-1,1]){ const t = A(rbox(0.010, 0.062, 0.030, 0.004), team, 0.102, 0.226, 0.018*s, CH); t.rotation.set(0.35*s, 0, 0.42); }
  drape(CH, prof, KX, [[0.279,0.05],[0.262,0.100],[0.235,0.108],[0.205,0.080],[0.175,0.050],[0.140,0.012],[0.132,0.002]], -1, 0.034, team, 10);

  // ---------- neck, head, moustache ----------
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18), skin, 0, 0, 0, J.neck);
  const HD = J.head;
  face(HD, {skin, skinD, brow:grey, jaw:[0.074,0.074,0.066], iris:0x4a7391, lidTilt:-0.10, browT:0.011, browTilt:-0.10, nose:1.18, noseTip:ruddy});
  A(new THREE.SphereGeometry(1, 18, 10, -Math.PI/2 - 0.15, Math.PI + 0.3, 0.3*Math.PI, 0.42*Math.PI).scale(0.103, 0.117, 0.085), grey, 0.006, 0.088, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.010, 0.034, 0.008, 10, 8), grey, 0.014, 0.075, 0.078*s, HD);                    // sideburn
    const mo = A(ell(0.0145, 0.0135, 0.029, 12, 8), grey, 0.1035, 0.0225, 0.019*s, HD); mo.rotation.set(0.42*s, -0.38*s, 0);
    A(ell(0.010, 0.017, 0.011, 10, 8), greyD, 0.090, 0.007, 0.043*s, HD).rotation.set(0.35*s, 0, 0);                    // drooping ends
    for(let i=0;i<2;i++) A(rbox(0.004, 0.0025, 0.014, 0.001), skinD, 0.066, 0.078 - i*0.011, 0.063*s, HD).rotation.y = -0.95*s; // crow's feet
  }
  A(ell(0.005, 0.0045, 0.018, 10, 6), paint(0xa65c4e, sm()), 0.1005, 0.0085, 0, HD);          // lower lip
  // flat cap: low crown pulled forward and stitched down onto a short stiff peak, slim team-colour band
  { const G = new THREE.Group(); G.name = 'hat'; G.position.set(0.004, 0.122, 0); G.rotation.z = 5*D; HD.add(G); const kz = 0.90;
    A(lathe([[0.100,-0.006],[0.1165,-0.004],[0.1200,0.004],[0.1200,0.020],[0.112,0.026]], 32).scale(1, 1, kz), team, 0, 0, 0, G);
    const cr = [[0.108,0.016],[0.122,0.020],[0.133,0.034],[0.133,0.050],[0.120,0.066],[0.090,0.078],[0.045,0.0845],[0,0.0855]];
    const soft = v => { const f = Math.max(0, v.x/0.133), b = Math.max(0, -v.x/0.133), h = Math.max(0, (v.y - 0.016)/0.07); return V(v.x + 0.040*f*(0.5 + 0.5*Math.min(1, h*1.6)), v.y - 0.040*f*f*Math.min(1, h) + 0.012*b*h, v.z*kz*(1 - 0.08*f)); };
    { const g = lathe(cr, 48), P = g.attributes.position, v = V(0,0,0);
      for(let i=0;i<P.count;i++){ v.fromBufferAttribute(P, i); const q = soft(v); P.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); A(g, tweed, 0, 0, 0, G); }
    for(const z of [-0.055, 0.055]) A(tube([-0.11,-0.06,0,0.06,0.115].map(x => { const r = Math.hypot(x, z); let i = cr.length-2; while(i > 0 && cr[i][0] < r) i--; const [r0,y0] = cr[i], [r1,y1] = cr[i+1], t = (r0-r)/Math.max(1e-6, r0-r1); return soft(V(x, y0 + (y1-y0)*Math.max(0, Math.min(1, t)) + 0.0012, z)); }), 0.0026, 24, 5), tweedD, 0, 0, 0, G);     // seams
    const pk = plate(crescent(0.106, 0.096, 0.186, 0.116, -60, 60, 14), 0.0, 0.009, tweed, G, 0.003); pk.rotation.z = -0.20; pk.position.y += 0.010;
    A(tube([-58,-40,-20,0,20,40,58].map(a => V(0.186*Math.cos(a*D), 0.0045, 0.116*Math.sin(a*D))), 0.0052, 26, 5), tweedD, 0, 0.010, 0, G).rotation.z = -0.20; }

  // ---------- arms: plaid sleeves rolled above the elbow, bare forearms ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', UA = J[p+'upperarm'], FA = J[p+'forearm'];
    A(ell(0.062, 0.050, 0.105, 18, 12), plaid, -0.014, -0.012, 0.095*s, J[p+'clavicle']);
    A(ell(0.060, 0.070, 0.057, 18, 12), plaid, 0, -0.03, 0, UA);
    A(lathe([[0.0004,-0.232],[0.052,-0.23],[0.054,-0.17],[0.056,-0.10],[0.056,-0.03],[0.0004,-0.02]], 18), plaid, 0, 0, 0, UA);
    A(lathe([[0.050,-0.258],[0.060,-0.254],[0.062,-0.236],[0.061,-0.216],[0.051,-0.210]], 18), team, 0, 0, 0, UA);  // rolled cuff, team lining
    A(new THREE.TorusGeometry(0.0605, 0.0035, 5, 18).rotateX(Math.PI/2), team, 0, -0.226, 0, UA);
    limbSeam(UA, s, -60, [[-0.06, 0.0565], [-0.20, 0.054]], 0.005, 0.003, plaid);
    A(lathe([[0.0004,-LUA-0.041],[0.024,-LUA-0.034],[0.037,-LUA-0.018],[0.041,-LUA],[0.043,-0.24],[0.0004,-0.236]]), skin, 0, 0, 0, UA);
    A(capsule(LFA, 0.042, 0.029, 16, [[0.045,-0.055],[0.041,-0.13]]), skin, 0, 0, 0, FA);
    onLimb(A(ell(0.008, 0.018, 0.016, 10, 8), skinD, 0, 0, 0, UA), s, -90, -LUA, 0.038);
    hand(p, skin, skinD, 1.08);
  }

  // ---------- legs and rubber boots ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'];
    A(capsule(LTH, 0.090, 0.066, 18, [[0.093,-0.09],[0.086,-0.22],[0.076,-0.33]]).scale(1, 1, 0.95), denim, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.06, 0.087], [-0.2, 0.084], [-0.39, 0.067]], 0.007, 0.004, stitch);
    onLimb(A(rbox(0.010, 0.095, 0.085, 0.004), denimD, 0, 0, 0, TH), s, 80, -LTH+0.035, 0.069);   // knee patch
    for(const dy of [-0.042, 0.042]) onLimb(A(rbox(0.004, 0.004, 0.076, 0.001), stitch, 0, 0, 0, TH), s, 80, -LTH+0.035+dy, 0.0745);
    onLimb(A(rbox(0.010, 0.05, 0.022, 0.003), denimD, 0, 0, 0, TH), s, -12, -0.22, 0.086);         // tool loop
    A(lathe([[0.0004,-0.20],[0.062,-0.195],[0.072,-0.165],[0.071,-0.13],[0.066,-0.06],[0.066,0.0],[0.0004,0.03]], 18), denim, 0, 0, 0, SH);
    rubberBoot(p, boot, bootT, sole, -0.150, 0.075);
  }

  // ---------- pitchfork ('tool': +X to the tines, origin at the right-hand grip) ----------
  const T = J.tool;
  rod(T, V(-0.40, 0, 0), V(0.98, 0, 0), 0.0165, wood, 12);
  A(ell(0.020, 0.020, 0.020, 12, 8), woodD, -0.40, 0, 0, T);
  for(const x of [-0.30, 0.80]) rod(T, V(x, 0, 0), V(x+0.02, 0, 0), 0.0178, woodD, 12);
  rod(T, V(0.86, 0, 0), V(1.03, 0, 0), 0.0215, steel, 12, 0.017);                    // ferrule
  A(ell(0.026, 0.022, 0.030, 12, 8), steel, 1.035, 0, 0, T);
  for(const x of [0.885, 0.93]) rod(T, V(x, 0, -0.024), V(x, 0, 0.024), 0.005, steel, 8);
  for(const z of [-0.12, -0.04, 0.04, 0.12]){
    const k = Math.abs(z) > 0.1 ? 1 : 0.35;
    A(tube([V(1.03, 0, z*0.12), V(1.055, -0.006, z*0.75), V(1.10, -0.022, z), V(1.22, -0.035, z*1.03), V(1.34, -0.022, z*1.02), V(1.44, 0.012, z)], 0.0085, 26, 7), steel, 0, 0, 0, T);
    const tip = V(1.44, 0.012, z); rod(T, tip, V(1.475, 0.026, z), 0.0085, steel, 7, 0.001);
  }
  // hay: overlapping clumps sitting on the tines, with loose stalks poking out
  let sd = 77; const r = () => (sd = (sd*16807) % 2147483647) / 2147483647;
  const lump = (rx, ry, rz) => { const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k = 1 + 0.09*Math.sin(9*x+4*z) + 0.08*Math.sin(11*y-6*z); P.setXYZ(i, x*k*rx, y*k*ry, z*k*rz); }
    g.computeVertexNormals(); return g; };
  A(lump(0.150, 0.080, 0.185), hayB, 1.235, 0.030, 0, T);
  A(lump(0.125, 0.085, 0.120), hayA, 1.225, 0.085, 0.045, T);
  A(lump(0.115, 0.075, 0.110), hayA, 1.260, 0.080, -0.070, T);
  A(lump(0.080, 0.060, 0.080), hayC, 1.215, 0.150, -0.005, T);
  for(let i=0;i<84;i++){
    const u = r()*Math.PI*2, v = -0.25 + r()*1.15, n = V(Math.cos(u)*Math.cos(v), Math.sin(v), Math.sin(u)*Math.cos(v));
    const a = V(1.235 + n.x*0.115, 0.055 + n.y*0.085, n.z*0.135), t = V(r()-0.5, r()-0.65, r()-0.5).multiplyScalar(1.5);
    const d = n.clone().add(t).normalize(); if(d.dot(n) < 0.1) d.add(n).normalize();
    rod(T, a, a.clone().addScaledVector(d, 0.10 + r()*0.09), 0.0042, [hayA, hayB, hayC][i%3], 4, 0.002);
  }
  for(let i=0;i<110;i++){                                                          // stalks lying over the clump
    const u = r()*Math.PI*2, v = -0.5 + r()*1.75, n = V(Math.cos(u)*Math.cos(v), Math.sin(v), Math.sin(u)*Math.cos(v));
    const p0 = V(1.235 + n.x*0.150, 0.062 + n.y*(n.y > 0 ? 0.135 : 0.105), n.z*0.182), t = V(r()-0.5, r()-0.5, r()-0.5).cross(n).normalize().multiplyScalar(0.07 + r()*0.05);
    rod(T, p0.clone().sub(t), p0.clone().add(t).addScaledVector(n, -0.012), 0.0055, [hayC, hayA, hayC, hayB][i%4], 4, 0.003);
  }

  const BULK = {hips:[1.20,1.14], spine:[1.28,1.14], chest:[1.22,1.10], neck:[1.12,1.12], clavicle:[1.2,1.1],
    upperarm:[1.14,1.14], forearm:[1.12,1.12], thigh:[1.13,1.12], shin:[1.12,1.12], foot:[1.08,1.10], toes:[1.08,1.10]};
  const shoulderK = (sstep, y) => 1 + 0.10*sstep(0.08, 0.235, y) - 0.05*sstep(0.27, 0.30, y);
  // =====================================================================
  // BULK: per-bone build of the body (x = front/back, z = side to side); joints stay put
  // =====================================================================
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  {
    root.updateMatrixWorld(true);
    const isJoint = o => o && o.name && J[o.name] === o;
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push(o); });
    const inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), S = new THREE.Matrix4();
    for(const m of meshes){
      let b = m.parent; while(b && !isJoint(b)) b = b.parent;
      if(!b || !bulkOf(b.name)) continue;
      const [kx, kz] = bulkOf(b.name);
      inv.copy(b.matrixWorld).invert(); rel.multiplyMatrices(inv, m.matrixWorld); S.makeScale(kx, 1, kz);
      const g = m.geometry.clone(); g.applyMatrix4(rel); g.applyMatrix4(S);
      if(b === J.chest){ const P = g.attributes.position; for(let i=0;i<P.count;i++) P.setZ(i, P.getZ(i)*shoulderK(sstep, P.getY(i))); P.needsUpdate = true; g.computeVertexNormals(); }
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
