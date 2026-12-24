// Farmer, woman: on the approved jointed figure. Wide sun hat, long braid, work shirt with rolled sleeves,
// jeans tucked into wellies, wicker basket of corn and vegetables on her hip. Axes: +X front, +Y up, +Z her right.
(function(){
const D = Math.PI / 180;
const LUA = 0.28, LFA = 0.245, LTH = 0.405, LSH = 0.385, HIPY = 0.925, SHZ = 0.165;
function pose({THREE, V, J, root, ik2, grip, fingers, carry, setWQ, qEuler}){
  // weight on the left leg, hip pushed out under the basket, shoulders countering it
  J.hips.position.z = -0.02;
  J.hips.rotation.set(-4*D, 4*D, 0);
  J.spine.rotation.set(6*D, -2*D, 1*D);
  J.chest.rotation.set(2*D, -2*D, -2*D);
  J.neck.rotation.set(-2*D, -4*D, -2*D);
  J.head.rotation.set(-3*D, -8*D, 6*D);
  ik2(J.l_thigh, J.l_shin, V(-0.02, 0.095, -0.105), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(0.09, 0.095, 0.150), V(1, 0, 0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -20*D, 0));
  root.updateMatrixWorld(true);
  // basket on the left hip; left arm over it, hand on the handle at the front outer rim
  const B = new THREE.Matrix4().compose(V(0.095, 0.888, -0.328), qEuler(-4*D, 0, 0), V(1,1,1));
  const PL = V(...HANDLE).applyMatrix4(B), ax = V(...HANDLE_AXIS).transformDirection(B);
  grip('l_', PL, ax, V(-0.95, -0.05, -0.75));
  fingers('l_', {index:[70,80], middle:[76,88], ring:[80,88], pinky:[84,86]}, [62,34,34]);
  carry('load', 'l_hand', B);                                 // origin = centre of the basket floor, axes as the body
  // right arm hangs loose, slightly bent
  ik2(J.r_upperarm, J.r_forearm, V(0.10, 0.905, 0.335), V(-1, 0, 0.55), LUA, LFA, 1);
  J.r_hand.rotation.set(0.06, 0.25, 0.05);
  fingers('r_', {index:[14,18], middle:[20,24], ring:[26,28], pinky:[30,30]}, [16,22,14]);
  root.updateMatrixWorld(true);
}
// basket: rim half sizes, height, and the handle on the front outer rim (basket coordinates)
const BRX = 0.245, BRZ = 0.172, BH = 0.205, HA0 = 46*D;
const HANDLE = [(BRX+0.012)*Math.cos(HA0), BH+0.052, -(BRZ+0.012)*Math.sin(HA0)];
const HANDLE_AXIS = [BRX*Math.sin(HA0), 0, BRZ*Math.cos(HA0)];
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
  id:'farmer-f', name:'Farmer (Woman)', nation:'United States',
  role:'Farmer with a harvest basket (jointed, ready to animate)',
  skeleton: SKEL,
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
  // stitched straw hat: closed crown + shaped brim, rings and spokes of the weave. shape(ang, t) lifts the brim (t 0..1)
  function strawHat(HD, o){
    const G = new THREE.Group(); G.name = 'hat'; G.position.set(o.x, o.y, 0); G.rotation.z = o.tilt; HD.add(G);
    const kz = 0.86, bend = g => { const p = g.attributes.position;
      for(let i=0;i<p.count;i++){ const x=p.getX(i), z=p.getZ(i), r=Math.hypot(x,z), t=Math.max(0,(r-o.r0)/(o.R-o.r0)); if(t > 0) p.setY(i, p.getY(i) + o.shape(Math.atan2(z,x), Math.min(1,t))); }
      g.scale(1, 1, kz + (o.kz2 || 0)); g.computeVertexNormals(); return g; };
    const br = [], N = 7; for(let i=0;i<=N;i++) br.push([o.r0-0.004 + (o.R-o.r0+0.004)*i/N, -0.004]);
    for(let i=N;i>=0;i--) br.push([o.r0-0.004 + (o.R-o.r0+0.004)*i/N, 0.004]);
    A(bend(lathe(br, 40)), o.straw, 0, 0, 0, G);
    A(lathe(o.crown, 28).scale(1, 1, kz + (o.kz2 || 0)), o.straw, 0, 0, 0, G);
    const ring = (r, y, t, mat) => { const pts = []; for(let i=0;i<32;i++){ const a = i/32*Math.PI*2; pts.push(V(r*Math.cos(a), y + (r > o.r0 ? o.shape(a, (r-o.r0)/(o.R-o.r0)) : 0), r*Math.sin(a)*(kz + (o.kz2 || 0)))); }
      return A(tube(pts, t, 48, 5, true), mat, 0, 0, 0, G); };
    ring(o.R, 0, 0.007, o.strawD);
    for(let i=1;i<=o.rings;i++) ring(o.r0 + (o.R-o.r0)*i/(o.rings+1), 0.0035, 0.0028, o.strawD);
    for(const [r, y] of o.crownRings) ring(r, y, 0.0026, o.strawD);
    for(let i=0;i<o.spokes;i++){ const a = (i+0.5)/o.spokes*Math.PI*2, r0 = o.r0+0.012, r1 = o.R-0.004, P = r => V(r*Math.cos(a), 0.004 + o.shape(a, (r-o.r0)/(o.R-o.r0)), r*Math.sin(a)*(kz + (o.kz2 || 0)));
      rod(G, P(r0), P((r0+r1)/2), 0.0022, o.strawD, 5); rod(G, P((r0+r1)/2), P(r1), 0.0022, o.strawD, 5); }
    A(lathe(o.band, 28).scale(1, 1, kz + (o.kz2 || 0)), team, 0, 0, 0, G);
    return G;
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
  const skin = paint(0xa86f4b, sm({roughness:0.8})), skinD = paint(0x86543a, sm()), lip = paint(0x9c4a42, sm());
  const hair = paint(0x3a2419, sm({roughness:0.75})), hairD = paint(0x2a1810, sm());
  const shirt = fabric((g, n) => { g.fillStyle = '#efe4c8'; g.fillRect(0,0,n,n); g.fillStyle = 'rgba(150,120,80,0.45)'; g.fillRect(0,0,5,n); g.fillRect(n/2,0,5,n); g.fillRect(0,0,n,5); g.fillRect(0,n/2,n,5); });
  const shirtD = paint(0xd6c7a2, sm()), button = M(0x7a5836, sm());
  const denim = paint(0x36557f, sm()), denimD = paint(0x274063, sm()), stitch = M(0xc99548, sm());
  const belt = paint(0x6b4527, sm()), brass = M(0xc9a24a, sm({roughness:0.4, metalness:0.2}));
  const boot = paint(0x2f6a48, sm({roughness:0.8})), bootT = paint(0xe6dcc0, sm()), sole = M(0x29312a, sm());
  const straw = paint(0xeed9a0, sm()), strawD = paint(0xcaa665, sm());
  const wick = paint(0xb57f42, sm()), wickD = paint(0x8a5a2a, sm()), wickL = paint(0xcf9d5c, sm());
  const cornM = paint(0xf5c92e, sm()), cornD = paint(0xdda11c, sm()), husk = paint(0x86a844, sm()), huskD = paint(0x5f8433, sm());
  const tom = paint(0xd1301f, sm({roughness:0.5})), leaf = paint(0x3f7a33, sm()), leafL = paint(0x84b552, sm()), car = paint(0xe8761e, sm()), egg = paint(0x54305e, sm({roughness:0.5}));

  // ---------- pelvis: jeans, belt, pockets ----------
  const H = J.hips;
  A(ell(0.118, 0.110, 0.162, 22, 14), denim, -0.018, -0.025, 0, H);
  A(ell(0.072, 0.062, 0.095, 14, 10), denim, 0, -0.085, 0, H);
  A(lathe([[0.150,-0.07],[0.164,-0.04],[0.160,0.0],[0.146,0.045],[0.138,0.075],[0.0004,0.076]], 24).scale(0.74, 1, 1), denim, -0.004, 0, 0, H);
  A(lathe([[0.138,0.046],[0.1475,0.049],[0.1435,0.077],[0.134,0.080]], 26).scale(0.76, 1, 1), belt, -0.002, 0, 0, H);
  A(rbox(0.010, 0.036, 0.046, 0.004), brass, 0.112, 0.063, 0, H); A(rbox(0.012, 0.022, 0.030, 0.003), belt, 0.1125, 0.063, 0, H); A(rbox(0.014, 0.005, 0.03, 0.002), brass, 0.1125, 0.063, 0.004, H);
  A(rbox(0.006, 0.085, 0.006, 0.002), stitch, 0.1155, -0.005, 0.010, H);
  for(const s of [-1,1]){
    for(const th of [38, 90, 150]) onEll(A(rbox(0.007, 0.042, 0.012, 0.002), denimD, 0, 0, 0, H), 0.109, 0.1425, th*s, 0.062, 0.003);
    onEll(A(rbox(0.012, 0.080, 0.078, 0.005), denimD, 0, 0, 0, H), 0.130, 0.160, 180 - 33*s, -0.025, 0.002);
    onEll(A(rbox(0.004, 0.005, 0.070, 0.0015), stitch, 0, 0, 0, H), 0.130, 0.160, 180 - 33*s, 0.004, 0.0085);
    for(const k of [-1,1]) onEll(A(rbox(0.004, 0.004, 0.036, 0.0015), stitch, 0, 0, 0, H), 0.130, 0.160, 180 - 33*s, -0.032, 0.0085).rotateX(0.35*k).translateZ(0.016*k);
    onEll(A(rbox(0.006, 0.007, 0.066, 0.002), stitch, 0, 0, 0, H), 0.116, 0.155, 44*s, 0.018, 0.002).rotateX(0.6*s);
  }

  // ---------- waist, chest and shirt ----------
  const SP = J.spine, CH = J.chest;
  A(lathe([[0,-0.06],[0.140,-0.055],[0.141,-0.03],[0.132,0.02],[0.119,0.055],[0.116,0.10],[0,0.105]], 24).scale(0.74, 1, 1), shirt, 0, 0, 0, SP);
  const prof = [[0,-0.137],[0.135,-0.135],[0.134,-0.09],[0.138,-0.02],[0.150,0.05],[0.156,0.11],[0.155,0.16],[0.147,0.20],[0.130,0.232],[0.100,0.258],[0.068,0.276],[0,0.284]], KX = 0.70;
  A(lathe(prof, 26).scale(KX, 1, 1), shirt, 0, 0, 0, CH);
  A(ell(0.056, 0.092, 0.118, 24, 16), shirt, 0.070, 0.082, 0, CH);
  // placket, buttons, collar, chest pockets, yoke seam
  const front = [[-0.11,0.092],[-0.05,0.098],[0.01,0.110],[0.05,0.121],[0.09,0.1255],[0.13,0.122],[0.17,0.108],[0.205,0.099]].map(([y,x]) => V(x, y, 0));
  strapPath(CH, front, 0.026, 0.006, shirtD, V(0, 0.08, 0), 0.004);
  for(const [y,x] of [[-0.09,0.099],[-0.03,0.107],[0.03,0.121],[0.09,0.131],[0.15,0.121]]) A(C(0.0062, 0.006, 10), button, x, y, 0, CH).rotation.z = Math.PI/2;
  for(const s of [-1,1]){
    A(rbox(0.008, 0.048, 0.052, 0.003), shirtD, 0.127, 0.112, 0.066*s, CH).rotation.set(0, -0.12*s, 0.22, 'YXZ');
    A(rbox(0.008, 0.016, 0.056, 0.003), shirt, 0.126, 0.135, 0.066*s, CH).rotation.set(0, -0.12*s, 0.42, 'YXZ');
    A(C(0.004, 0.006, 8), button, 0.1305, 0.130, 0.066*s, CH).rotation.z = Math.PI/2;
    const c = A(rbox(0.008, 0.045, 0.048, 0.004), shirtD, 0.070, 0.252, 0.042*s, CH); c.rotation.set(0.25*s, -0.55*s, 0.8);
  }
  { const yk = []; for(let i=0;i<=8;i++) yk.push(surf(prof, KX, 0.19, -0.135 + i*0.03375, -1, 0.001)); strapPath(CH, yk, 0.006, 0.004, shirtD, V(0, 0.19, 0), 0.003); }
  A(lathe([[0.058,0.250],[0.069,0.256],[0.069,0.286],[0.060,0.292]], 20), shirtD, -0.002, 0, 0, CH);
  // neck scarf (team colour): roll, side knot, tails, triangle down the back
  A(new THREE.TorusGeometry(0.068, 0.016, 8, 22).rotateX(Math.PI/2), team, 0.0, 0.277, 0, CH).rotation.z = -0.24;
  drape(CH, prof, KX, [[0.275,0.045],[0.258,0.092],[0.232,0.105],[0.205,0.082],[0.175,0.052],[0.140,0.014],[0.132,0.002]], -1, 0.022, team, 10);
  A(ell(0.017, 0.017, 0.019, 10, 8), team, 0.078, 0.248, -0.020, CH);
  for(const s of [-1,1]){ const t = A(rbox(0.009, 0.066, 0.030, 0.004), team, 0.097, 0.212, -0.020 + 0.020*s, CH); t.rotation.set(0.35*s, 0, 0.40); }

  // ---------- neck, head, hair ----------
  A(lathe([[0,-0.04],[0.056,-0.035],[0.051,0.01],[0.048,0.06],[0.049,0.11],[0,0.125]], 18), skin, 0, 0, 0, J.neck);
  const HD = J.head;
  face(HD, {skin, skinD, brow:hairD, jaw:[0.068,0.070,0.059], iris:0x5a3a1e, lid:hairD, lidTilt:-0.05, browT:0.0065, browTilt:-0.03, nose:0.86});
  A(ell(0.0065, 0.0048, 0.021, 12, 8), lip, 0.0965, 0.0165, 0, HD);
  A(ell(0.0070, 0.0056, 0.0175, 12, 8), lip, 0.0955, 0.0085, 0, HD);
  for(const s of [-1,1]) A(ell(0.0045, 0.0036, 0.0085, 10, 6), lip, 0.0925, 0.0175, 0.021*s, HD).rotation.set(-0.45*s, -0.4*s, 0);   // smile
  // hair: cap swept back from the forehead, framing locks, gathered at the nape
  A(new THREE.SphereGeometry(1, 24, 12, -Math.PI/2 - 0.45, Math.PI + 0.9, 0, 0.74*Math.PI).scale(0.108, 0.123, 0.089), hair, 0.003, 0.088, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.032, 0.022, 0.044, 14, 10), hair, 0.074, 0.146, 0.036*s, HD).rotation.set(0.5*s, 0, -0.3);
    A(ell(0.014, 0.050, 0.011, 12, 10), hair, 0.048, 0.090, 0.073*s, HD).rotation.z = 0.12;
    A(new THREE.SphereGeometry(0.006, 8, 6), brass, 0.002, 0.036, 0.086*s, HD);         // ear studs
  }
  A(ell(0.052, 0.050, 0.060, 16, 12), hair, -0.062, 0.018, 0, HD);
  // long braid: from the nape round the right side and down the front
  { const bp = new THREE.CatmullRomCurve3([V(-0.085,0.355,0.020), V(-0.088,0.315,0.060), V(-0.050,0.292,0.098), V(0.015,0.283,0.112), V(0.075,0.245,0.108), V(0.118,0.185,0.094), V(0.146,0.115,0.082), V(0.142,0.045,0.078), V(0.122,-0.020,0.076), V(0.114,-0.070,0.075)]);
    const N = 21, up = V(0,0,1);
    for(let i=0;i<N;i++){ const t = i/(N-1), P = bp.getPointAt(t), T = bp.getTangentAt(t), w = 0.0235*(1 - 0.35*t);
      const S = new THREE.Vector3().crossVectors(T, V(P.x > -0.02 ? 1 : -1, 0.4, 0.2)).normalize(), k = i%2 ? 1 : -1;
      const m = A(ell(w*0.80, w*1.25, w*0.85, 12, 8), i%3 ? hair : hairD, P.x + S.x*w*0.42*k, P.y + S.y*w*0.42*k, P.z + S.z*w*0.42*k, CH);
      m.quaternion.setFromUnitVectors(V(0,1,0), T.clone().addScaledVector(S, -0.55*k).normalize()); }
    A(C(0.0165, 0.018, 12), team, 0.113, -0.080, 0.075, CH);
    A(ell(0.017, 0.034, 0.016, 12, 8), hair, 0.111, -0.112, 0.075, CH); }
  // wide sun hat: soft dipping brim, broad ribbon with a bow at the back
  const G = strawHat(HD, {x:-0.004, y:0.128, tilt:10*D, r0:0.116, R:0.285, rings:6, spokes:24, straw, strawD,
    shape:(a, t) => -0.040*t*t + 0.012*Math.sin(3*a + 0.6)*t*t,
    crown:[[0.114,-0.004],[0.118,0.004],[0.115,0.05],[0.104,0.085],[0.080,0.108],[0.045,0.119],[0.0004,0.122]],
    crownRings:[[0.1085,0.074],[0.094,0.097],[0.070,0.112],[0.040,0.1205]],
    band:[[0.114,0.003],[0.1255,0.005],[0.1235,0.046],[0.112,0.060]]});
  A(ell(0.014, 0.016, 0.018, 10, 8), team, -0.128, 0.026, 0, G);
  for(const s of [-1,1]){ A(ell(0.010, 0.022, 0.036, 12, 8), team, -0.131, 0.034, 0.036*s, G).rotation.x = -0.35*s;
    const t = A(rbox(0.110, 0.006, 0.036, 0.002), team, -0.182, -0.001, 0.026*s, G); t.rotation.set(0, 0.22*s, 0.12); }

  // ---------- arms: sleeves rolled to the elbow, bare forearms ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', UA = J[p+'upperarm'], FA = J[p+'forearm'];
    A(ell(0.054, 0.044, 0.088, 18, 12), shirt, -0.014, -0.012, 0.080*s, J[p+'clavicle']);
    A(ell(0.050, 0.060, 0.048, 18, 12), shirt, 0, -0.026, 0, UA);
    A(lathe([[0.0004,-0.212],[0.045,-0.21],[0.045,-0.16],[0.046,-0.09],[0.047,-0.03],[0.0004,-0.02]], 18), shirt, 0, 0, 0, UA);
    A(lathe([[0.042,-0.240],[0.052,-0.236],[0.054,-0.218],[0.053,-0.196],[0.043,-0.190]], 18), team, 0, 0, 0, UA);   // rolled cuff, team lining
    A(new THREE.TorusGeometry(0.0525, 0.003, 5, 18).rotateX(Math.PI/2), team, 0, -0.207, 0, UA);
    limbSeam(UA, s, -60, [[-0.06, 0.047], [-0.18, 0.046]], 0.005, 0.003, shirtD);
    A(lathe([[0.0004,-LUA-0.034],[0.020,-LUA-0.028],[0.031,-LUA-0.015],[0.0345,-LUA],[0.036,-0.225],[0.0004,-0.22]]), skin, 0, 0, 0, UA);
    A(capsule(LFA, 0.035, 0.024, 16, [[0.0365,-0.05],[0.033,-0.12]]), skin, 0, 0, 0, FA);
    hand(p, skin, skinD, 0.86);
  }

  // ---------- legs and wellies ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', TH = J[p+'thigh'], SH = J[p+'shin'];
    A(capsule(LTH, 0.090, 0.058, 18, [[0.092,-0.08],[0.083,-0.20],[0.069,-0.31]]).scale(1, 1, 0.95), denim, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.06, 0.086], [-0.2, 0.080], [-0.37, 0.060]], 0.006, 0.004, stitch);
    onLimb(A(rbox(0.006, 0.004, 0.07, 0.001), denimD, 0, 0, 0, TH), s, 88, -LTH+0.025, 0.060);
    onLimb(A(rbox(0.006, 0.004, 0.06, 0.001), denimD, 0, 0, 0, TH), s, 88, -LTH+0.005, 0.058);
    A(lathe([[0.0004,-0.17],[0.052,-0.165],[0.062,-0.125],[0.061,-0.09],[0.057,-0.05],[0.058,0.0],[0.0004,0.03]], 18), denim, 0, 0, 0, SH);
    rubberBoot(p, boot, bootT, sole, -0.105, 0.066);
  }

  // ---------- basket ('load': origin at the middle of its floor, +Y up) ----------
  const L = J.load, kz = BRZ/BRX, rAt = y => 0.178 + (BRX-0.178)*Math.pow(Math.max(0, y)/BH, 0.75);
  A(lathe([[0.0004,0],[rAt(0),0],[rAt(0.05)-0.004,0.05],[rAt(0.12)-0.004,0.12],[rAt(BH)-0.004,BH],[rAt(BH)-0.022,BH],[rAt(0.15)-0.026,0.15],[0.0004,0.149]], 32).scale(1, 1, kz), wickD, 0, 0, 0, L);
  const hoop = (y, r, t, mat) => { const pts = []; for(let i=0;i<28;i++){ const a = i/28*Math.PI*2; pts.push(V(r*Math.cos(a), y, r*kz*Math.sin(a))); } return A(tube(pts, t, 48, 6, true), mat, 0, 0, 0, L); };
  for(let i=0;i<9;i++) hoop(0.012 + i*0.0215, rAt(0.012 + i*0.0215), 0.0085, i%2 ? wickL : wick);
  for(let i=0;i<26;i++){ const a = i/26*Math.PI*2, P = (y, o) => V((rAt(y)+o)*Math.cos(a), y, (rAt(y)+o)*kz*Math.sin(a)); rod(L, P(0.004, 0.007), P(0.10, 0.008), 0.006, wickD, 6); rod(L, P(0.10, 0.008), P(BH, 0.007), 0.006, wickD, 6); }
  hoop(BH, BRX, 0.013, wick);
  for(let i=0;i<30;i++){ const a = i/30*Math.PI*2, m = A(new THREE.TorusGeometry(0.0135, 0.0045, 5, 10), i%2 ? wickL : wickD, BRX*Math.cos(a), BH, BRX*kz*Math.sin(a), L); m.rotation.set(0, Math.atan2(BRX*Math.sin(a), BRZ*Math.cos(a)) + 0.5, 0); }
  // handle on the front outer rim (held by the left hand)
  { const c = V(...HANDLE), ax = V(...HANDLE_AXIS).normalize(), at = (u, dy) => c.clone().addScaledVector(ax, u).add(V(0, dy, 0));
    const f0 = at(-0.085, -0.052), f1 = at(0.085, -0.052); for(const q of [f0, f1]){ q.x *= 0.955; q.z *= 0.955; }
    A(tube([f0, at(-0.070, -0.018), at(-0.045, 0), at(0, 0), at(0.045, 0), at(0.070, -0.018), f1], 0.0125, 28, 8), wickL, 0, 0, 0, L); }

  // harvest: corn, tomatoes, carrots, lettuce, aubergine
  const dirOf = (m, d) => { m.quaternion.setFromUnitVectors(V(0,1,0), d.clone().normalize()); return m; };
  function corn(x, y, z, d, len=0.17, r=0.026){
    const g = new THREE.Group(); g.position.set(x, y, z); dirOf(g, d); L.add(g);
    A(lathe([[0.0004,-0.02],[r*0.95,-0.01],[r,len*0.3],[r*0.9,len*0.65],[r*0.6,len*0.9],[0.0004,len]], 12), cornD, 0, 0, 0, g);
    for(let i=0;i<8;i++){ const y0 = 0.034 + i*(len-0.05)/8, t = y0/len, rr = r*(t < 0.3 ? 1 : t < 0.65 ? 1 - (t-0.3)*0.29 : 0.9 - (t-0.65)*1.2);
      A(new THREE.TorusGeometry(rr*0.93, 0.0068, 6, 12).rotateX(Math.PI/2), cornM, 0, y0, 0, g); }
    for(let i=0;i<4;i++){ const a = i*Math.PI/2 + 0.4, h = A(ell(0.007, 0.062, 0.024, 10, 8), i%2 ? husk : huskD, Math.cos(a)*(r+0.006), 0.024, Math.sin(a)*(r+0.006), g); h.rotation.set(0, -a, -0.24, 'YXZ'); }
  }
  A(ell(0.200, 0.030, 0.128, 22, 10), leaf, 0, 0.160, 0, L);                       // greens lining the basket
  corn(-0.150, 0.165, 0.055, V(-0.45, 1, 0.10)); corn(-0.095, 0.17, 0.085, V(-0.22, 1, 0.12), 0.18); corn(-0.040, 0.17, 0.080, V(0.05, 1, 0.05), 0.18);
  corn(-0.115, 0.165, 0.015, V(-0.42, 1, -0.15), 0.15); corn(0.150, 0.170, 0.070, V(0.62, 1, 0.10), 0.16);
  for(const [x,y,z,r] of [[0.085,0.205,-0.030,0.042],[0.150,0.200,-0.010,0.038],[0.110,0.198,-0.085,0.036]]){
    A(ell(r, r*0.86, r, 16, 12), tom, x, y, z, L); for(let i=0;i<5;i++){ const a = i*1.257; A(ell(0.013, 0.003, 0.0055, 8, 6), leaf, x+Math.cos(a)*0.011, y+r*0.85, z+Math.sin(a)*0.011, L).rotation.y = -a; }
    rod(L, V(x, y+r*0.8, z), V(x+0.004, y+r+0.012, z), 0.003, huskD, 6); }
  { const c = V(0.055, 0.225, 0.075); A(ell(0.052, 0.050, 0.052, 16, 12), leafL, c.x, c.y, c.z, L);     // lettuce
    for(let i=0;i<8;i++){ const a = i*Math.PI/4, m = A(ell(0.010, 0.046, 0.034, 12, 8), i%2 ? leafL : leaf, c.x+Math.cos(a)*0.050, c.y-0.002, c.z+Math.sin(a)*0.050, L); m.rotation.set(0, -a, -0.35, 'YXZ'); } }
  for(const [x,z,dx] of [[-0.02,-0.105,-1],[-0.055,-0.080,-1],[0.030,-0.110,-1]]){   // carrots lying along the outer side
    const g = new THREE.Group(); g.position.set(x, 0.198, z); dirOf(g, V(dx, 0.02, 0.10)); L.add(g);
    A(lathe([[0.0004,-0.085],[0.018,-0.078],[0.020,-0.06],[0.014,0.02],[0.006,0.075],[0.0004,0.088]], 12), car, 0, 0, 0, g);
    for(let i=0;i<4;i++) A(ell(0.006, 0.040, 0.010, 8, 6), leaf, 0.008*Math.cos(i*1.57), -0.110, 0.008*Math.sin(i*1.57), g).rotation.set(0.25*Math.sin(i*1.57), 0, -0.25*Math.cos(i*1.57));
    for(const y of [-0.045, -0.015, 0.02]) A(new THREE.TorusGeometry(y > 0 ? 0.0135 : 0.0175, 0.0012, 4, 10).rotateX(Math.PI/2), paint(0xc45c12, sm()), 0, y, 0, g); }
  { const g = new THREE.Group(); g.position.set(0.020, 0.195, 0.005); dirOf(g, V(0.5, 0.35, 0.3)); L.add(g);
    A(lathe([[0.0004,-0.055],[0.030,-0.045],[0.040,-0.015],[0.034,0.025],[0.022,0.055],[0.0004,0.066]], 14), egg, 0, 0, 0, g); A(ell(0.022, 0.012, 0.022, 10, 6), leaf, 0, 0.062, 0, g); rod(g, V(0,0.06,0), V(0.004,0.092,0), 0.005, huskD, 6); }

  const BULK = {hips:[1.14,1.06], spine:[1.10,1.03], chest:[1.08,1.03], neck:[1.0,1.0], clavicle:[1.0,1.0],
    upperarm:[1.02,1.02], forearm:[1.02,1.02], thigh:[1.05,1.04], shin:[1.04,1.04], foot:[1.0,1.0], toes:[1.0,1.0]};
  const shoulderK = (sstep, y) => 1 + 0.05*sstep(0.10, 0.235, y);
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
