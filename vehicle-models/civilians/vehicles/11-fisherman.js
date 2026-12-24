// Fisherman, an old hand — a jointed figure (THREE.Group bones on the real joint centres) hauling a full net over his shoulder.
(function(){
const D = Math.PI / 180;
const LUA = 0.295, LFA = 0.26, LTH = 0.425, LSH = 0.40;      // upper arm, forearm, thigh, shin (m)
const HIPY = 0.90, SHZ = 0.212;                              // hip height in the stride, half shoulder width
function plant(o, p, x, z, up, yaw, kz){                     // foot on the ground, heel raised by `up` degrees
  const {V, J} = o, a = up*D, s = p === 'r_' ? 1 : -1;
  o.ik2(J[p+'thigh'], J[p+'shin'], V(x, 0.0275 + 0.145*Math.sin(a) + 0.068*Math.cos(a) + 0.0085*Math.sin(a), z), V(1, 0, kz*s), LTH, LSH, -1);
  o.setWQ(J[p+'foot'], o.qEuler(0, -yaw*s*D, -a, 'YZX')); J[p+'toes'].rotation.z = a; o.root.updateMatrixWorld(true);
}
// the rope runs from the net, over the right shoulder and down across the chest (points in chest coordinates)
const ROPE = {over:[0.0, 0.279, 0.120], front:[0.145, 0.240, 0.108], r:[0.262, 0.150, 0.080], l:[0.318, -0.015, -0.010], end:[0.310, -0.20, -0.045]};
function pose(o){
  const {V, J} = o; J.head.position.y = 0.088;
  J.hips.rotation.set(0, -4*D, -4*D); J.spine.rotation.set(0, 2*D, -8*D); J.chest.rotation.set(0, 4*D, -6*D);
  J.neck.rotation.set(0, 0, 3*D); J.head.rotation.set(0, -4*D, 11*D);
  plant(o, 'l_', 0.215, -0.125, 0, 9, 0.25); plant(o, 'r_', -0.34, 0.135, 24, 10, 0.25);
  const W = a => J.chest.localToWorld(V(...a)), ax = W(ROPE.r).sub(W(ROPE.l)).normalize();
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    o.fingers(p, {index:[70,82], middle:[74,86], ring:[76,88], pinky:[80,86]}, [70, 18, -55]);
    o.grip(p, W(s > 0 ? ROPE.r : ROPE.l), ax, s > 0 ? V(-0.35, -0.75, 1.0) : V(-0.25, -0.75, -1.0));
  }
  o.carry('load', 'r_clavicle', J.chest.matrixWorld.clone());   // net and rope hang on the right shoulder, drawn in chest axes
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
  id:'fisherman', name:'Fisherman', nation:'United States', role:'Hauls in the catch from the sea', skeleton:SKEL,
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
  const oil = paint(0xf4c414, sm({roughness:0.5})), oilD = paint(0xcf9a0c, sm({roughness:0.55})), oilIn = paint(0xa97c10, sm());
  oil.side = oilD.side = THREE.DoubleSide;
  const bib = paint(0xdb7c14, sm({roughness:0.5})), bibD = paint(0xa9590b, sm({roughness:0.55}));
  const skin = paint(0xd99a78, sm({roughness:0.78})), skinD = paint(0xb0694f, sm()), nose = paint(0xd08066, sm());
  const beard = paint(0xf4f2ec, sm()), beardD = paint(0xd6d3ca, sm()), lip = M(0xa8574a, sm());
  const bootM = paint(0x2c4238, sm()), bootT = paint(0x1c2b25, sm()), soleM = M(0xcdb98a, sm());
  const metal = M(0xb9b4a4, sm({roughness:0.4})), blk = M(0x2a2b2c, sm());
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;
  // open-fronted shell: a lathe with a gap of g degrees each side of the front
  const open = (pts, g, k, mat, parent, x=0, seg=30) => A(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, Math.PI/2 + g*D, Math.PI*2 - 2*g*D).scale(k, 1, 1), mat, x, 0, 0, parent);
  const thick = (pts, t) => [...pts, ...pts.slice().reverse().map(([r, y]) => [r - t, y]), pts[0]];
  const at = (pts, k, y, deg, out=0) => { let r = pts[0][0]; for(let i=0;i<pts.length-1;i++) if(y >= pts[i][1] && y <= pts[i+1][1]) r = pts[i][0] + (pts[i+1][0]-pts[i][0])*(y-pts[i][1])/(pts[i+1][1]-pts[i][1]);
    return V(k*(r+out)*Math.cos(deg*D), y, (r+out)*Math.sin(deg*D)); };                                // deg 0 = front, 90 = his right

  // ---------- bib trousers ----------
  A(ell(0.142, 0.115, 0.172, 24, 16), bib, -0.004, -0.03, 0, H);
  A(ell(0.09, 0.065, 0.10, 14, 10), bib, 0, -0.09, 0, H);
  A(lathe([[0.0004,-0.06],[0.180,-0.055],[0.188,0.0],[0.190,0.06],[0.186,0.12],[0.0004,0.125]], 28).scale(0.86, 1, 1), bib, 0.004, 0, 0, H);
  const belly = [[0.0004,-0.06],[0.180,-0.055],[0.185,-0.01],[0.185,0.05],[0.180,0.11],[0.172,0.17],[0.0004,0.18]];
  A(lathe(belly, 28).scale(0.90, 1, 1), bib, 0.012, 0, 0, SP);
  // ---------- jersey in the team colour, bib front, braces ----------
  const chP = [[0.0004,-0.06],[0.178,-0.055],[0.180,0.02],[0.183,0.09],[0.180,0.15],[0.165,0.20],[0.128,0.238],[0.088,0.262],[0.062,0.28],[0.0004,0.285]];
  A(lathe(chP, 28).scale(0.80, 1, 1), team, 0.004, 0, 0, CH);
  A(lathe([[0.0004,-0.075],[0.184,-0.07],[0.187,0.0],[0.189,0.075],[0.184,0.084],[0.0004,0.085]], 28).scale(0.82, 1, 1), bib, 0.005, 0, 0, CH);
  A(tube(Array.from({length:9}, (_, i) => { const q = at(chP, 0.82, 0.08, -32 + i*8, 0.008); q.x += 0.005; return q; }), 0.006, 20, 6), bibD, 0, 0, 0, CH);
  for(const s of [-1,1]){
    strapPath(CH, [0.055,0.09,0.13,0.165,0.195,0.218].map((y, i) => { const q = at(chP, 0.80, y, s*(24 + i*3.2), 0.009); q.x += 0.004; return q; }), 0.036, 0.007, bibD, V(0, 0.08, 0.06*s), 0.006);
    const b = at(chP, 0.80, 0.075, s*24, 0.020); A(rbox(0.010, 0.036, 0.044, 0.003), metal, b.x+0.004, b.y, b.z, CH).rotation.y = -0.45*s; }
  A(rbox(0.012, 0.075, 0.10, 0.005), bibD, 0.160, 0.0, 0, CH); A(rbox(0.014, 0.016, 0.106, 0.004), bib, 0.162, 0.036, 0, CH);  // chest pocket
  for(let i=0;i<3;i++) A(new THREE.TorusGeometry(0.071 - i*0.002, 0.0125, 8, 24).rotateX(Math.PI/2).scale(0.98, 1, 1.04), team, 0.006, 0.272 + i*0.017, 0, CH);     // rolled polo neck

  // ---------- oilskin jacket, worn open ----------
  const skirt = [[0.236,-0.195],[0.230,-0.14],[0.219,-0.06],[0.210,0.03],[0.206,0.11]], wst = [[0.200,-0.03],[0.200,0.04],[0.197,0.11],[0.190,0.15]], cj = [[0.211,-0.105],[0.208,-0.04],[0.205,0.02],[0.203,0.09],[0.200,0.15],[0.182,0.205],[0.145,0.245],[0.108,0.270],[0.095,0.282]];
  const SK = new THREE.Group(); SK.name = 'jacket_skirt'; H.add(SK);
  open(thick(skirt, 0.008), 17, 0.92, oil, SK); open(thick([[0.240,-0.199],[0.2395,-0.185],[0.236,-0.168]], 0.011), 17, 0.92, oilD, SK);
  open(thick(wst, 0.007), 19, 0.92, oil, SP, 0.004); open(thick(cj, 0.007), 21, 0.89, oil, CH, 0.002);
  // storm cape over the back and shoulders, turned-up collar
  open(thick([[0.216,0.075],[0.213,0.13],[0.196,0.195],[0.158,0.243],[0.114,0.274]], 0.008), 62, 0.905, oilD, CH, 0.0);
  open(thick([[0.098,0.268],[0.100,0.29],[0.107,0.325]], 0.009), 48, 0.98, oilD, CH, 0.002, 22);
  // rolled front edges and brass clasps
  const edge = (pts, k, g, x, par, mat) => { for(const s of [-1,1]) A(tube(pts.map(([r, y]) => V(k*(r-0.002)*Math.cos(g*D) + x, y, s*(r-0.002)*Math.sin(g*D))), 0.0075, 18, 6), mat, 0, 0, 0, par); };
  edge(skirt, 0.92, 17, 0, SK, oilD); edge(wst, 0.92, 19, 0.004, SP, oilD); edge(cj, 0.89, 21, 0.002, CH, oilD);
  const clasp = (par, pts, k, y, g) => { for(const s of [-1,1]){ const q = at(pts, k, y, s*(g+7), 0.006), e = new THREE.Group(); par.add(e); e.position.copy(q); e.rotation.y = -(g+7)*D*s;
    A(rbox(0.009, 0.020, 0.052, 0.003), blk, 0, 0, 0, e); A(rbox(0.013, 0.028, 0.014, 0.003), metal, 0.002, 0, -0.018*s, e); } };
  clasp(SK, skirt, 0.92, -0.12, 17); clasp(SK, skirt, 0.92, 0.0, 17); clasp(SP, wst, 0.92, 0.05, 19); clasp(CH, cj, 0.89, -0.02, 21);
  // skirt pockets with flaps, back seam, folds
  for(const s of [-1,1]){ const q = at(skirt, 0.92, -0.09, 62*s, 0.006), e = new THREE.Group(); SK.add(e); e.position.copy(q); e.rotation.y = -62*D*s;
    A(rbox(0.014, 0.11, 0.13, 0.005), oil, 0, -0.005, 0, e); A(rbox(0.018, 0.04, 0.138, 0.005), oilD, 0.004, 0.045, 0, e); A(C(0.007, 0.006, 10), metal, 0.014, 0.038, 0, e).rotation.z = Math.PI/2; }
  A(tube(skirt.map(([r, y]) => V(-0.92*(r+0.001), y, 0)), 0.005, 14, 5), oilD, 0, 0, 0, SK);
  for(const [a, l] of [[100,0.10],[140,0.13],[-105,0.12],[-150,0.10],[165,0.09],[-128,0.08]]) A(tube([at(skirt, 0.92, -0.17, a, 0.001), at(skirt, 0.92, -0.17+l*0.5, a+3, 0.003), at(skirt, 0.92, -0.17+l, a+1, -0.001)], 0.006, 10, 5), oil, 0, 0, 0, SK);
  { root.updateMatrixWorld(true); const inv = H.matrixWorld.clone().invert(), ms = []; SK.traverse(o => { if(o.isMesh) ms.push(o); });   // the hem swings out over the leading (left) thigh
    for(const m of ms){ const g = m.geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), P = g.attributes.position;
      for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = Math.min(1.1, Math.max(0, (0.07-y)/0.26)), f = Math.min(1, Math.max(0, (x+0.04)/0.16)), l = z < 0 ? 1 : 0.35 + 0.65*Math.max(0, 1 - z/0.06);
        P.setX(i, x + 0.088*Math.pow(t, 1.1)*f*l); P.setZ(i, z*(1 + 0.06*t*f)); }
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); m.position.set(0,0,0); m.rotation.set(0,0,0); m.scale.set(1,1,1); SK.add(m); } }

  // ---------- neck and head ----------
  A(lathe([[0.0004,-0.04],[0.070,-0.036],[0.064,0.0],[0.062,0.09],[0.0004,0.10]], 18), skin, 0, 0, 0, NK);
  face(HD, {skin, skinD, brow:beard, jaw:[0.073, 0.074, 0.067], iris:0x3b6f9c, lidTilt:0.12, browT:0.013, browTilt:0.10, nose:1.28, noseTip:nose});
  for(const s of [-1,1]){ A(ell(0.013, 0.007, 0.024, 10, 6), beard, 0.100, 0.103, 0.034*s, HD).rotation.set(0.12*s, -0.3*s, 0);         // bushy brows
    A(ell(0.010, 0.012, 0.018, 12, 8), nose, 0.0835, 0.046, 0.037*s, HD).rotation.y = -0.6*s;                              // weathered cheeks
    for(const k of [0,1]) A(rbox(0.004, 0.0025, 0.014, 0.001), skinD, 0.071, 0.070 + 0.010*k, 0.0575*s, HD).rotation.set((k ? -0.35 : 0.2)*s, -0.95*s, 0); }
  // full white beard: overlapping locks round the jaw, long in the middle, walrus moustache
  A(ell(0.066, 0.062, 0.070, 22, 16), beard, 0.042, -0.012, 0, HD);
  A(ell(0.046, 0.072, 0.050, 18, 14), beard, 0.074, -0.052, 0, HD).rotation.z = 0.22;
  for(const s of [-1,1]){
    A(ell(0.024, 0.050, 0.013, 14, 10), beard, 0.030, 0.042, 0.071*s, HD).rotation.z = -0.1;
    for(const [x,y,z,rx,ry,r] of [[0.050,0.004,0.056,0.024,0.036,0.1],[0.082,-0.018,0.040,0.022,0.042,0.2],[0.090,-0.062,0.026,0.020,0.046,0.25],[0.056,-0.046,0.048,0.022,0.042,0.1]]) A(ell(rx, ry, 0.021, 12, 9), beard, x, y, z*s, HD).rotation.set(-0.22*s, 0, r);
    A(tube([V(0.104,0.027,0.004*s), V(0.109,0.021,0.020*s), V(0.100,0.004,0.040*s), V(0.090,-0.012,0.050*s)], 0.0105, 14, 8), beardD, 0, 0, 0, HD); 
    for(const [a, b, c] of [[0.010,-0.03,0.118],[0.024,-0.045,0.112]]) A(tube([V(c-0.004,b+0.018,a*s), V(c,b-0.02,a*0.95*s), V(c-0.006,b-0.062,a*0.6*s)], 0.0035, 10, 5), beardD, 0, 0, 0, HD); }
  A(ell(0.020, 0.040, 0.016, 12, 9), beard, 0.098, -0.098, 0, HD).rotation.z = 0.2;
  A(ell(0.006, 0.0045, 0.016, 10, 6), lip, 0.1065, 0.006, 0, HD);
  A(new THREE.SphereGeometry(1, 20, 10, -Math.PI*0.5, Math.PI, 0.35*Math.PI, 0.36*Math.PI).scale(0.107, 0.119, 0.088), beard, 0.003, 0.082, 0, HD);
  A(ell(0.045, 0.045, 0.072, 14, 10), beard, -0.055, 0.032, 0, HD);

  // ---------- sou'wester: domed crown, short turned-up peak, long sloping back brim ----------
  const HT = new THREE.Group(); HT.name = 'hat'; HT.position.set(0.004, 0.122, 0); HT.rotation.z = 0.05; HD.add(HT);
  const crown = [[0.119,-0.010],[0.124,0.002],[0.121,0.045],[0.108,0.083],[0.080,0.112],[0.040,0.127],[0.0004,0.131]];
  A(lathe(crown, 30).scale(1, 1, 0.90), oil, 0, 0, 0, HT);
  { const nA = 48, nR = 7, pos = [], idx = [], R0 = 0.115;
    const pt = (a, t, lift) => { const c = Math.cos(a), sn = Math.sin(a), back = Math.pow(Math.max(0, -c), 1.3), fr = Math.pow(Math.max(0, c), 1.5);
      const w = 0.055 + 0.085*back + 0.012*fr, r = R0 + w*t, y = -0.030*t*(1-fr) - 0.075*back*Math.pow(t, 1.15) + 0.020*fr*t*t + lift; return [r*c, y, (R0*0.90 + w*0.95*t)*sn]; };
    for(const lift of [0.006, -0.004]) for(let i=0;i<=nR;i++) for(let j=0;j<nA;j++) pos.push(...pt(j/nA*Math.PI*2, i/nR, lift));
    const N = (nR+1)*nA, id = (l,i,j) => l*N + i*nA + (j%nA);
    for(let i=0;i<nR;i++) for(let j=0;j<nA;j++){ const a=id(0,i,j), b=id(0,i,j+1), c=id(0,i+1,j), d=id(0,i+1,j+1); idx.push(a,b,c, b,d,c); const e=id(1,i,j), f=id(1,i,j+1), g=id(1,i+1,j), h=id(1,i+1,j+1); idx.push(e,g,f, f,g,h); }
    for(let j=0;j<nA;j++){ const a=id(0,nR,j), b=id(0,nR,j+1), c=id(1,nR,j), d=id(1,nR,j+1); idx.push(a,b,c, b,d,c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.setIndex(idx); g.computeVertexNormals();
    A(g, oil, 0, 0, 0, HT);
    for(const [t, m, r] of [[1, oilD, 0.0062],[0.66, oilD, 0.003],[0.34, oilD, 0.003]]) A(tube(Array.from({length:40}, (_, j) => V(...pt(j/40*Math.PI*2, t, t === 1 ? 0.001 : 0.0065))), r, 60, 6, true), m, 0, 0, 0, HT); }
  A(lathe([[0.120,0.006],[0.1295,0.008],[0.1285,0.044],[0.118,0.047]], 30).scale(1, 1, 0.905), team, 0, 0, 0, HT);                 // hat band
  for(let i=0;i<6;i++){ const a = (30 + i*60)*D; A(tube([[0.1215,0.047],[0.1085,0.084],[0.0805,0.113],[0.0405,0.128],[0.003,0.132]].map(([r, y]) => V(r*Math.cos(a), y, r*0.90*Math.sin(a))), 0.0035, 16, 5), oilD, 0, 0, 0, HT); }
  A(ell(0.012, 0.007, 0.012, 10, 6), oilD, 0, 0.133, 0, HT);

  // ---------- arms ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', CL = J[p+'clavicle'], UA = J[p+'upperarm'], FA = J[p+'forearm'];
    A(ell(0.068, 0.058, 0.102, 18, 12), oil, -0.020, -0.014, 0.098*s, CL);
    A(ell(0.069, 0.066, 0.066, 18, 12), oil, 0, -0.022, 0, UA);
    A(capsule(LUA, 0.067, 0.057, 18, [[0.069,-0.09],[0.064,-0.19]]), oil, 0, 0, 0, UA);
    A(lathe([[0.060,-0.185],[0.0705,-0.182],[0.0725,-0.118],[0.062,-0.115]], 22), team, 0, 0, 0, UA);                          // armband
    for(const y of [-0.232, -0.258]) A(new THREE.TorusGeometry(0.059, 0.006, 6, 20).rotateX(Math.PI/2 + 0.12), oil, 0, y, 0, UA);
    A(capsule(LFA-0.06, 0.059, 0.052, 18, [[0.060,-0.06],[0.056,-0.13]]), oil, 0, 0, 0, FA);
    A(lathe([[0.034,-0.219],[0.055,-0.217],[0.059,-0.21],[0.059,-0.176],[0.050,-0.172]], 20), oilD, 0, 0, 0, FA);                      // cuff
    A(lathe([[0.0004,-0.245],[0.0375,-0.24],[0.0405,-0.215],[0.0004,-0.21]], 16), team, 0, 0, 0, FA);                              // jersey cuff
    A(capsule(LFA, 0.034, 0.030, 14), skin, 0, 0, 0, FA);
    hand(p, skin, skinD, 1.12);
  }

  // ---------- legs and sea boots ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'];
    A(capsule(LTH, 0.104, 0.076, 20, [[0.106,-0.09],[0.099,-0.22],[0.086,-0.33]]).scale(1, 1, 0.94), bib, 0, 0, 0, TH);
    A(capsule(0.17, 0.076, 0.076, 18, [[0.078,-0.08]]).scale(1, 1, 0.97), bib, 0, 0, 0, SH);
    A(lathe([[0.062,-0.215],[0.084,-0.212],[0.087,-0.195],[0.083,-0.165],[0.070,-0.155]], 22).scale(1.05, 1, 1), bibD, 0, 0, 0, SH);
    limbSeam(TH, s, 0, [[-0.05, 0.100], [-0.2, 0.095], [-0.40, 0.073]], 0.007, 0.004, bibD);
    A(new THREE.LatheGeometry([[0.070,-0.080],[0.0825,-0.076],[0.0845,-0.015],[0.0825,0.040],[0.070,0.044]].map(q => new THREE.Vector2(q[0], q[1])), 10, Math.PI/2 - 0.65, 1.3), bibD, 0, 0, 0, SH);
    for(const y of [-0.11, -0.135]) A(new THREE.TorusGeometry(0.0765, 0.005, 6, 20).rotateX(Math.PI/2 + 0.1), bib, 0, y, 0, SH);
    rubberBoot(p, bootM, bootT, soleM, -0.165, 0.066);
  }

  // =====================================================================
  // LOAD: rope over the shoulder and a bulging net of fish (group `load`, chest axes)
  // =====================================================================
  const L = J.load, P3 = a => V(...a);
  const ropeM = paint(0xc9a565, sm()), ropeD = paint(0x92733c, sm()), cord = M(0xe6d9b4, sm()), dark = M(0x1f3138, sm());
  const sil = [paint(0x9fb6c2, sm({roughness:0.35})), paint(0xb9c7cb, sm({roughness:0.35})), paint(0xe07a4e, sm({roughness:0.4}))], back = [paint(0x3f6478, sm()), paint(0x54707a, sm()), paint(0xa8431f, sm())], pale = M(0xe9eef0, sm({roughness:0.4})), eyeB = M(0x101416, sm());
  root.updateMatrixWorld(true);
  const inL = (x, y, z) => L.worldToLocal(V(x, y, z));
  const N0 = inL(-0.235, 1.395, 0.135), B0 = inL(-0.640, 0.585, 0.105);                         // neck and bottom of the bag (world)
  const rp = [N0, V(-0.150, 0.262, 0.128), P3(ROPE.over), P3(ROPE.front), P3(ROPE.r), P3(ROPE.l), P3(ROPE.end)];
  const rc = new THREE.CatmullRomCurve3(rp);
  A(new THREE.TubeGeometry(rc, 70, 0.0135, 10), ropeM, 0, 0, 0, L);
  for(let i=0;i<34;i++){ const t = 0.02 + i/34*0.97, q = rc.getPointAt(t), d = rc.getTangentAt(t), m = A(new THREE.TorusGeometry(0.0128, 0.0032, 4, 10), ropeD, q.x, q.y, q.z, L); m.quaternion.setFromUnitVectors(V(0,0,1), d); m.rotateX(0.55); }
  A(ell(0.024, 0.028, 0.024, 12, 9), ropeM, ROPE.end[0], ROPE.end[1], ROPE.end[2], L);
  for(const [a, b] of [[0.018,0.012],[-0.016,0.008],[0.002,-0.018]]) rod(L, P3(ROPE.end), P3(ROPE.end).add(V(a, -0.075, b)), 0.006, ropeM, 6, 0.008);
  A(rbox(0.13, 0.016, 0.075, 0.007), ropeD, 0.0, 0.256, 0.118, L);                               // shoulder pad under the rope
  // bag frame: local +Y runs from the bottom to the neck
  const G = new THREE.Group(); G.name = 'net'; L.add(G); G.position.copy(B0); G.quaternion.setFromUnitVectors(V(0,1,0), N0.clone().sub(B0).normalize()); 
  const HB = N0.distanceTo(B0), prof = [[0,0.0],[0.03,0.10],[0.10,0.19],[0.22,0.262],[0.36,0.285],[0.50,0.262],[0.64,0.205],[0.77,0.135],[0.88,0.072],[0.95,0.036],[1,0.026]];
  const rad = t => { for(let i=0;i<prof.length-1;i++){ const [a,ra]=prof[i], [b,rb]=prof[i+1]; if(t <= b) { const u=(t-a)/(b-a); return ra + (rb-ra)*u; } } return prof[prof.length-1][1]; };
  const bagPt = (t, a, o=0) => { const r = (rad(t) + o)*(1 + 0.045*Math.sin(3*a+1)*Math.sin(Math.PI*t)); return V(r*0.96*Math.cos(a), t*HB, r*1.06*Math.sin(a)); };
  A(lathe(prof.map(([t, r]) => [Math.max(0.0004, r*0.84), 0.012 + t*HB*0.97]), 22), dark, 0, 0, 0, G);
  // fish packed against the mesh
  function fish(t, a, roll, k, len){
    const F = new THREE.Group(); G.add(F); const p = bagPt(t, a, -0.026), e = 0.02;
    const n = bagPt(t, a+e).sub(bagPt(t, a-e)).cross(bagPt(Math.min(1, t+e), a).sub(bagPt(Math.max(0, t-e), a))).normalize(); if(n.dot(V(p.x, 0, p.z)) < 0) n.negate();
    const up = V(0,1,0).sub(n.clone().multiplyScalar(n.y)).normalize(), X = up.clone().applyAxisAngle(n, roll), Y = new THREE.Vector3().crossVectors(n, X);
    F.position.copy(p); F.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, n)); F.scale.setScalar(len);
    const b = lathe([[0.0004,-0.46],[0.045,-0.42],[0.115,-0.22],[0.155,0.02],[0.135,0.24],[0.075,0.41],[0.0004,0.5]], 14).rotateZ(-Math.PI/2).scale(1, 1.05, 0.62);
    A(b, sil[k], 0, 0, 0, F); A(ell(0.40, 0.085, 0.085, 14, 8), back[k], -0.02, 0.092, 0, F); A(ell(0.34, 0.07, 0.085, 14, 8), pale, 0.02, -0.075, 0, F);
    extrudeFin(F, [[-0.40,0.0],[-0.62,0.17],[-0.56,0.0],[-0.62,-0.17]], back[k]); extrudeFin(F, [[0.12,0.14],[-0.02,0.24],[-0.20,0.19],[-0.22,0.10]], back[k]);
    A(ell(0.032, 0.032, 0.02, 10, 6), pale, 0.33, 0.035, 0.066, F); A(ell(0.018, 0.018, 0.015, 8, 6), eyeB, 0.335, 0.035, 0.078, F);
    A(tube([V(0.21,0.10,0.060), V(0.185,0.0,0.090), V(0.21,-0.09,0.062)], 0.008, 8, 4), back[k], 0, 0, 0, F);
  }
  function extrudeFin(F, pts, mat){ const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, {depth:0.03, bevelEnabled:false}); g.translate(0, 0, -0.015); A(g, mat, 0, 0, 0, F); }
  let sd = 991; const rnd = () => (sd = (sd*16807) % 2147483647)/2147483647;
  for(const [t, n, l] of [[0.10,5,0.25],[0.25,7,0.29],[0.41,7,0.30],[0.56,6,0.28],[0.69,4,0.25]]) for(let i=0;i<n;i++)
    fish(t + (rnd()-0.5)*0.03, (i + 0.5*(Math.round(t*10)%2))/n*Math.PI*2, (rnd()-0.5)*1.5 + (rnd() < 0.5 ? 0.9 : -0.9) + (i%3 ? 0 : Math.PI), rnd() < 0.2 ? 2 : (rnd() < 0.5 ? 0 : 1), l*(0.92 + rnd()*0.16));
  // diamond mesh: cords spiralling both ways, bunched at the neck
  const NC = 13;
  for(const dir of [-1,1]) for(let i=0;i<NC;i++){ const pts = []; for(let j=0;j<=16;j++){ const t = 0.015 + j/16*0.965; pts.push(bagPt(t, i/NC*Math.PI*2 + dir*t*2.1, 0.010)); } A(tube(pts, 0.0048, 34, 5), cord, 0, 0, 0, G); }
  A(ell(0.05, 0.026, 0.05, 12, 8), ropeM, 0, 0.008, 0, G);
  for(let i=0;i<4;i++) A(new THREE.TorusGeometry(0.040 - i*0.001, 0.0085, 6, 18).rotateX(Math.PI/2), ropeM, 0, HB*(0.945 + i*0.016), 0, G);
  A(lathe([[0.0004,HB*0.92],[0.045,HB*0.925],[0.030,HB*0.97],[0.0135,HB*1.01],[0.0004,HB*1.012]], 14), ropeM, 0, 0, 0, G);
  // head rope with floats
  { const T = 0.735, ring = a => bagPt(T + 0.022*Math.sin(2*a+0.5), a, 0.020); A(tube(Array.from({length:24}, (_, i) => ring(i/24*Math.PI*2)), 0.0075, 48, 6, true), ropeM, 0, 0, 0, G);
    for(let i=0;i<9;i++){ const a = (i+0.25)/9*Math.PI*2, q = ring(a), d = ring(a+0.05).sub(ring(a-0.05)).normalize(), m = A(ell(0.030, 0.043, 0.030, 14, 10), team, q.x, q.y, q.z, G); m.quaternion.setFromUnitVectors(V(0,1,0), d); } }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
