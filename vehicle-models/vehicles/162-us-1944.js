// US infantryman, 1944 — built on the jointed base figure. M1 helmet with net, field jacket, wool trousers, laced canvas
// leggings; charging with a bayonet on his M1 rifle. Axes: +X front, +Y up, +Z his right.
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
  // plant a foot: flat (pitch 0) or up on the ball of the foot (pitch = heel lift in degrees, toes stay flat)
  function plant(s, bx, z, yaw, pitch, knee, lift=0){
    const p = s > 0 ? 'r_' : 'l_', q = qEuler(0, yaw*D, -pitch*D, 'YZX');
    const an = V(bx, 0.027 + lift, z).sub(V(0.145, -0.068, 0).applyQuaternion(q));      // ankle from ball-of-foot position
    ik2(J[p+'thigh'], J[p+'shin'], an, knee, LTH, LSH, -1);
    setWQ(J[p+'foot'], q); setWQ(J[p+'toes'], qEuler(0, yaw*D, 0)); root.updateMatrixWorld(true);
  }
  // hand laid on a surface: contact point, direction the palm faces, direction the fingers point (rifle coordinates)
  function handOn(c, palm, fing, s, off){
    const Z = palm.clone().normalize().multiplyScalar(-s), Y = fing.clone().negate();
    Y.sub(Z.clone().multiplyScalar(Y.dot(Z))).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(c.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  function handInRifle(gc, up, beta, off){
    const X = up.clone().normalize(), Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const m = new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z);
    m.setPosition(gc.clone().sub(off.clone().applyMatrix4(m))); return m;
  }
  function curlHand(s, curl, th, th2){
    const p = s > 0 ? 'r_' : 'l_';
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, (curl[f][2]||0)*D); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*th[0]*D, 0, th[1]*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*th2*D, 0, 0);
  }
  // weapon: origin and attitude given in the world, right hand on the grip carries the weapon joint, left hand follows it
  function holdWeapon(org, qR, RHinR, LHinR, poleR, poleL){
    const RH = new THREE.Matrix4().compose(org, qR, V(1,1,1)).multiply(RHinR);
    const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
    RH.decompose(rp, rq, sc); ik2(J.r_upperarm, J.r_forearm, rp, poleR, LUA, LFA, 1); setWQ(J.r_hand, rq);
    const rifle = joint('rifle', 'r_hand', 0, 0, 0);
    new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc); root.updateMatrixWorld(true);
    rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
    ik2(J.l_upperarm, J.l_forearm, rp, poleL, LUA, LFA, 1); setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  }
  // body attitude: full-stride charge, trunk pitched forward, left shoulder driving in
  J.hips.position.y = 0.845;
  J.hips.rotation.set(0, -14*D, -10*D);
  J.spine.rotation.set(0, -8*D, -10*D);
  J.chest.rotation.set(0, -12*D, -8*D);
  J.neck.rotation.set(0, 14*D, 6*D);
  J.head.rotation.set(0, 18*D, 16*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 12*D, 0);
  root.updateMatrixWorld(true);
  plant(-1, 0.52, -0.11, 3, 0, V(1, 0, -0.10));
  plant(1, -0.42, 0.12, -10, 58, V(1, 0, 0.20), 0.0097);
  curlHand(1, {index:[8, 6, 40], middle:[72, 84], ring:[76, 86], pinky:[78, 84]}, [58, 30], 34);
  curlHand(-1, {index:[52, 58], middle:[54, 62], ring:[54, 62], pinky:[52, 58]}, [44, 44], 22);
  const RHinR = handInRifle(V(0.015, -0.040, 0), V(0.70, 0.71, 0), -6*D, V(-0.004, -0.070, -0.029));
  const LHinR = handOn(V(0.385, -0.047, -0.004), V(0, 0.93, 0.36), V(0.45, 0.10, 0.88), -1, V(0, -0.058, 0.016));
  const qR = qEuler(0, 17*D, 5*D, 'YZX');
  holdWeapon(V(0.255, 1.045, 0.245), qR, RHinR, LHinR, V(-0.9, -0.1, 0.75), V(-0.1, -1, -0.75));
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
  id:'us-1944', nation:'United States', name:'US Infantryman, 1944',
  role:'WWII GI charging with M1 Garand and bayonet',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function tex(n, draw, o){ const cv = document.createElement('canvas'); cv.width = cv.height = n; let s = 9173; draw(cv.getContext('2d'), n, () => (s = (s*16807) % 2147483647)/2147483647);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, Object.assign({map:t, vertexColors:true, flatShading:false}, o || {})); m.userData.ao = true; return m; }
  const speck = (g, n, r, cols, k) => { for(let i=0;i<k;i++){ g.fillStyle = cols[Math.floor(r()*cols.length)]; g.globalAlpha = 0.3; g.fillRect(r()*n, r()*n, 1+r()*3, 1+r()*2); } g.globalAlpha = 1; };
  const cloth = (base, cols) => { const m = tex(64, (g, n, r) => { g.fillStyle = base; g.fillRect(0,0,n,n); speck(g, n, r, cols, 600); }); m.userData.cloth = true; return m; };
  const uni = cloth('#7f7a54', ['#6f6a48','#8d8760','#777250']);                // field jacket: light olive drab
  const wool = cloth('#63543a', ['#53462f','#716045','#5a4c34']);               // brown wool trousers
  const jackD = paint(0x676242, sm()), knit = paint(0x5d5138, sm()), woolD = paint(0x4c402b, sm());
  const web = paint(0xa3976a, sm()), webD = paint(0x857a52, sm()), legg = paint(0xa89c74, sm()), leggD = paint(0x837850, sm()), lace = M(0x5e5538, sm());
  const pack = paint(0x9a8d61, sm()), packD = paint(0x7c7049, sm()), od = paint(0x50563a, sm()), blanket = paint(0x5c5a3c, sm());
  const skin = paint(0xd09c7a, sm({roughness:0.8})), skinD = paint(0xa9684f, sm()), brow = M(0x4a3422, sm());
  const eyeW = M(0xeee9de, sm()), irisM = M(0x4a3a24, sm()), mouthM = M(0x4a1d1a, sm());
  const bootM = paint(0x63422a, sm({roughness:0.65})), bootD = paint(0x48301e, sm()), sole = M(0x2a211a, sm());
  const wood = paint(0x6f4529, sm({roughness:0.6})), woodD = paint(0x5c3419, sm());
  const gun = M(0x43474a, sm({roughness:0.45})), gunD = M(0x26282a, sm({roughness:0.6})), metal = M(0x767b7d, sm({roughness:0.4})), blade = M(0xb4babd, sm({roughness:0.25})), hole = M(0x0d0e0e, sm());
  const team = mats.team;
  // helmet: dark olive steel under a string net (drawn as a diagonal mesh)
  const netM = tex(64, (g, n, r) => { g.fillStyle = '#474d31'; g.fillRect(0,0,n,n); speck(g, n, r, ['#3b4129','#545b3b'], 300); g.strokeStyle = '#8c845b'; g.lineWidth = 7;
    for(const k of [-1,1]) for(const o of [-n,0,n]){ g.beginPath(); g.moveTo(o, k > 0 ? 0 : n); g.lineTo(o+n, k > 0 ? n : 0); g.stroke(); } g.fillStyle = '#9d9468'; for(const [x,y] of [[0,0],[n,0],[0,n],[n,n],[n/2,n/2]]) g.fillRect(x-6, y-6, 12, 12); }, {side:THREE.DoubleSide});

  // ---------- geometry helpers ----------
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const isCamo = m => m.userData.cloth === true;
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

  const hash = (x,y,z) => { const h = Math.sin(x*812.7 + y*1271.1 + z*2697.3)*43758.55; return h - Math.floor(h); };
  function rough(g, amp){ const p = g.attributes.position;       // ragged surface (fur, crumpled cloth); shared vertices move together
    for(let i=0;i<p.count;i++){ const k = v => Math.round(v*1e4)/1e4, x = k(p.getX(i)), y = k(p.getY(i)), z = k(p.getZ(i));
      p.setXYZ(i, x + (hash(x,y,z)-0.5)*amp, y + (hash(y,z,x)-0.5)*amp, z + (hash(z,x,y)-0.5)*amp); }
    g.computeVertexNormals(); return g; }
  // front of the jacket skirt pushed out over the leading (left) thigh so the leg never breaks through the hem
  function overThigh(m, push, y0, y1){ const p = m.geometry.attributes.position, st = t => { t = Math.min(1, Math.max(0, t)); return t*t*(3-2*t); };
    for(let i=0;i<p.count;i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setX(i, x + push*st((y0-y)/(y0-y1))*st((x-0.02)/0.06)*st((-0.020-z)/0.055)); }
    m.geometry.computeVertexNormals(); return m; }
  // bare hand: palm, heel of the thumb, knuckles, jointed fingers
  function bareHand(s, p, sk, skD){
    const HA = J[p+'hand'];
    A(capsule(0.05, 0.029, 0.03, 14).scale(1, 1, 0.8), sk, 0, 0.022, 0, HA);
    A(rbox(0.08, 0.088, 0.029, 0.012), sk, 0, -0.053, 0, HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), sk, 0.026, -0.036, -0.009*s, HA);
    A(ell(0.017, 0.032, 0.012, 10, 8), sk, -0.026, -0.046, -0.01*s, HA);
    for(const f of Object.keys(FING)){ const [fx, fy, l1, l2, r] = FING[f];
      A(ell(r*0.95, 0.011, 0.007, 8, 6), sk, fx, fy + 0.004, 0.012*s, HA);
      A(capsule(l1, r, r*0.96, 10), sk, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), sk, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.1, 0.011, 0.003, 0.001), skD, 0, -l2 - 0.001, r*0.8*s, J[p+f+'2']); }   // nail
    A(capsule(0.04, 0.012, 0.0115, 10), sk, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.03, 0.011, 0.0095, 10), sk, 0, 0, 0, J[p+'thumb2']);
    A(rbox(0.012, 0.012, 0.003, 0.001), skD, 0, -0.031, 0.0085*s, J[p+'thumb2']);
  }
  // bare face with simple eyes. o: jaw [x,y,z], iris colour, brow drop, open mouth
  function face(o){
    const HD = J.head, NK = J.neck;
    A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
    for(const s of [-1,1]) rod(NK, V(-0.012, 0.085, 0.052*s), V(0.052, -0.015, 0.016*s), 0.009, skin, 8);   // neck tendons
    A(ell(0.013, 0.014, 0.012, 8, 6), skin, 0.056, 0.035, 0, NK);
    A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
    A(ell(o.jaw[0], o.jaw[1], o.jaw[2], 20, 14), skin, 0.022, 0.036 + (0.074 - o.jaw[1]), 0, HD);
    A(ell(0.024, 0.019, 0.029, 12, 8), skin, 0.077, 0.036 - o.jaw[1]*0.62 + 0.004, 0, HD);              // chin
    for(const s of [-1,1]){
      A(ell(0.034, 0.030, 0.022, 16, 12), skin, 0.047, 0.055, 0.0405*s, HD);                               // flat cheek
      A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
      A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
      A(ell(0.008, 0.0075, 0.0135, 12, 8), eyeW, 0.0955, 0.084, 0.031*s, HD);
      A(ell(0.003, 0.0058, 0.0055, 10, 8), o.iris, 0.1025, 0.0835, 0.030*s, HD);
      A(ell(0.0095, 0.0045, 0.0155, 12, 6), skin, 0.096, 0.0915, 0.031*s, HD).rotation.x = 0.12*s;       // upper lid
      A(ell(0.008, 0.003, 0.014, 10, 6), skinD, 0.095, 0.0762, 0.031*s, HD);                             // lower lid
      const b = A(rbox(0.01, 0.007, 0.034, 0.002), brow, 0.1015, 0.1035 - o.drop*0.5, 0.032*s, HD); b.rotation.set(o.drop*-28*s, 0.32*s, 0);
      A(ell(0.006, 0.006, 0.006, 8, 6), skin, 0.106, 0.043, 0.0105*s, HD);                              // nostril
    }
    A(ell(0.024, 0.012, 0.06, 14, 8), skin, 0.082, 0.101, 0, HD);
    A(ell(0.015, 0.027, 0.0095, 10, 8), skin, 0.103, 0.062, 0, HD).rotation.z = 0.3;
    A(ell(0.0115, 0.0105, 0.0125, 10, 8), skin, 0.113, 0.0465, 0, HD);
    if(o.open){
      A(ell(0.012, 0.015, 0.019, 14, 10), mouthM, 0.0875, 0.0135, 0, HD);
      A(rbox(0.006, 0.0055, 0.026, 0.002), eyeW, 0.096, 0.0225, 0, HD);
      A(tube(Array.from({length:12}, (_,i) => { const a = i/12*Math.PI*2; return V(0.0955 - 0.004*Math.abs(Math.cos(a)), 0.0135 + 0.0155*Math.sin(a), 0.0205*Math.cos(a)); }), 0.0036, 24, 6, true), skinD, 0, 0, 0, HD);
    } else {
      A(ell(0.006, 0.0045, 0.021, 12, 6), skinD, 0.0935, 0.0185, 0, HD); A(ell(0.007, 0.0045, 0.018, 12, 6), skinD, 0.0925, 0.0115, 0, HD);
    }
    A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), brow, 0.008, 0.088, 0, HD);   // cropped hair
    for(const s of [-1,1]) A(rbox(0.018, 0.034, 0.006, 0.002), brow, 0.018, 0.088, 0.0775*s, HD);         // sideburn
  }
  // item on the waist: angle th from the front towards his right, height y (hips joint), distance out
  function onWaist(th, y, out, ax=0.156, az=0.212){ const g = new THREE.Group(); J.hips.add(g);
    const [x,z] = ellPt(ax, az, th), rot = ellRot(ax, az, th); g.position.set(x + Math.cos(rot)*out, y, z - Math.sin(rot)*out); g.rotation.y = rot; return g; }
  // =====================================================================
  // TORSO: wool seat, short field jacket with zip fly and button front
  // =====================================================================
  const H = J.hips, SP = J.spine, CH = J.chest;
  A(ell(0.116, 0.112, 0.166, 20, 14), wool, -0.012, -0.022, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), wool, 0, -0.085, 0, H);
  overThigh(A(lathe([[0,-0.075],[0.176,-0.076],[0.183,-0.068],[0.181,-0.02],[0.174,0.04],[0.163,0.085],[0,0.09]], 28).scale(0.80, 1, 1), uni, 0.009, 0, 0, H), 0.034, 0.03, -0.07);
  overThigh(A(lathe([[0.176,-0.080],[0.186,-0.077],[0.186,-0.058],[0.180,-0.056]], 28).scale(0.80, 1, 1), jackD, 0.009, 0, 0, H), 0.034, 0.03, -0.07);
  A(lathe([[0,-0.135],[0.156,-0.13],[0.162,-0.06],[0.157,0.03],[0.163,0.08],[0.150,0.14],[0.135,0.2],[0,0.205]], 28).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(lathe([[0,-0.125],[0.142,-0.115],[0.161,-0.075],[0.169,-0.01],[0.175,0.07],[0.177,0.14],[0.170,0.19],[0.149,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 28).scale(0.67, 1, 1), uni, 0, 0, 0, CH);
  for(const [par, x, y, h] of [[H, 0.153, -0.01, 0.125],[SP, 0.112, 0.06, 0.20],[CH, 0.119, 0.07, 0.25]]) A(rbox(0.009, h, 0.036, 0.003), jackD, x, y, 0, par);   // storm fly
  for(const [par, x, y] of [[H,0.159,-0.045],[SP,0.118,0.09],[CH,0.125,0.0],[CH,0.125,0.075],[CH,0.124,0.15]]) add(C(0.0085, 0.005, 12), woolD, x, y, -0.004, par).rotation.z = Math.PI/2;
  for(const s of [-1,1]){
    onEll(A(rbox(0.008, 0.018, 0.10, 0.003), jackD, 0, 0, 0, H), 0.149, 0.178, 48*s, -0.012, s < 0 ? 0.013 : 0.002).rotation.x = 0.35*s;                                   // slash pocket welt
    const lp = A(rbox(0.009, 0.066, 0.042, 0.004), jackD, 0.084, 0.246, 0.038*s, CH); lp.rotation.set(0.45*s, -0.35*s, 0.75);                                // open lapel
    const co = A(rbox(0.010, 0.046, 0.050, 0.004), jackD, 0.074, 0.285, 0.048*s, CH); co.rotation.set(0.2*s, -0.6*s, 0.4);
    A(rbox(0.050, 0.008, 0.062, 0.003), jackD, -0.010, 0.2545, 0.112*s, CH).rotation.x = 0.62*s;                                                              // shoulder strap
    add(C(0.007, 0.004, 10), woolD, -0.008, 0.2705, 0.097*s, CH);
  }
  A(lathe([[0.062,0.250],[0.072,0.256],[0.077,0.290],[0.074,0.304],[0.066,0.300],[0.062,0.25]], 20).scale(0.95, 1, 1.05), uni, -0.006, 0, 0, CH);
  A(lathe([[0.055,0.258],[0.064,0.262],[0.0655,0.300],[0.060,0.314],[0.054,0.31]], 20).scale(0.95, 1, 1.02), knit, 0.004, 0, 0, CH);              // wool shirt collar
  for(let i=0;i<7;i++) onEll(A(rbox(0.004, 0.16, 0.004, 0.0015), jackD, 0, 0, 0, CH), 0.1165, 0.176, 180 + (i-3)*13, 0.04, 0.001);                          // back pleats (mostly under the pack)

  // =====================================================================
  // HEAD: young, mid-shout; M1 helmet with net
  // =====================================================================
  const HD = J.head;
  face({jaw:[0.070, 0.079, 0.061], iris:irisM, drop:0.010, open:true});
  const hc = V(0.006, 0.106, 0), ha = 0.146, hb = 0.134, hcz = 0.128;
  const thMax = ph => 1.66 - 0.17*Math.cos(ph) + 0.02*Math.pow(Math.sin(ph), 2);
  const flare = (ph, u) => 1 + Math.pow(Math.max(0, (u-0.80)/0.20), 2)*(0.035 + 0.075*Math.pow(Math.max(0, Math.cos(ph)), 2));    // visor lip in front, slight flare round the sides
  const hpt = (ph, th, k=1) => { const f = k*flare(ph, th/thMax(ph)); return V(hc.x + ha*f*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*f*Math.sin(th)*Math.sin(ph)); };
  function shell(k, dth, um){ const nP = 48, nT = 18, pos = [], uv = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = Math.max(1e-4, i/nT*(thMax(ph)-dth)), p = hpt(ph, th, k); pos.push(p.x-hc.x, p.y-hc.y, p.z-hc.z);
      const q = th*0.13*um; uv.push(q*Math.cos(ph), q*Math.sin(ph)); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1; idx.push(a, c, b, b, c, c+1); }   
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  add(shell(0.985, 0, 1), new THREE.MeshStandardMaterial({color:KIT.lin(0x3a3c2a), roughness:0.8, side:THREE.DoubleSide}), hc.x, hc.y, hc.z, HD);
  add(shell(1, 0.015, 38), netM, hc.x, hc.y, hc.z, HD);
  const rimP = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimP.push(hpt(ph, thMax(ph), 1.0)); }
  add(tube(rimP, 0.004, 72, 6, true), od, 0, 0, 0, HD);
  { const pts = []; for(let j=0;j<40;j++) pts.push(hpt(j/40*Math.PI*2, 1.22, 1.008)); add(tube(pts, 0.0035, 60, 5, true), gunD, 0, -0.011, 0, HD);
  }
  { // team band: flat strip round the shell
    const pos = [], idx = [], N = 48; for(let j=0;j<=N;j++){ const ph = j/N*Math.PI*2; for(const [t, k] of [[1.10,1.0],[1.10,1.022],[1.27,1.022],[1.27,1.0]]){ const p = hpt(ph, t, k); pos.push(p.x, p.y, p.z); } }
    for(let j=0;j<N;j++) for(let k=0;k<3;k++){ const a = j*4+k, c = a+4; idx.push(a, c, a+1, a+1, c, c+1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, team, 0, 0, 0, HD); }
  // net strings standing proud, a few knots
  for(let i=0;i<8;i++){ const ph0 = i/8*Math.PI*2, pts = []; for(let j=0;j<=10;j++){ const t = j/10; pts.push(hpt(ph0 + t*0.9, 0.16 + t*0.92, 1.008)); } add(tube(pts, 0.0022, 16, 4), webD, 0, 0, 0, HD);
    const q = []; for(let j=0;j<=10;j++){ const t = j/10; q.push(hpt(ph0 - t*0.9, 0.16 + t*0.92, 1.008)); } add(tube(q, 0.0022, 16, 4), webD, 0, 0, 0, HD); }
  // web chinstrap with buckle, liner strap over the front lip
  for(const s of [-1,1]){ const fr = hpt(s*88*D, thMax(s*88*D) - 0.03, 0.95), mid = V(0.030, 0.012, 0.072*s), ch = V(0.066, -0.0385, 0.028*s);
    strap(HD, fr, mid, 0.015, 0.0035, web, V(0.1, 0, s), 0.004); strap(HD, mid, ch, 0.015, 0.0035, web, V(0.3, -0.5, s), 0.006); }
  A(ell(0.022, 0.006, 0.034, 12, 6), web, 0.068, -0.041, 0, HD);
  A(rbox(0.018, 0.022, 0.006, 0.002), metal, 0.036, 0.002, -0.071, HD);
  { const pts = []; for(let j=0;j<=8;j++){ const ph = (-34 + j*8.5)*D; pts.push(hpt(ph, 1.36, 1.012)); } add(tube(pts, 0.004, 16, 5), bootD, 0, 0, 0, HD); }

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, 0, 0.08*s, CL);
    A(capsule(LUA, 0.057, 0.044, 18, [[0.0585,-0.04],[0.0565,-0.11],[0.051,-0.2]]).scale(1, 1, 0.96), uni, 0, 0, 0, UA);
    A(new THREE.TorusGeometry(0.0560, 0.0035, 6, 24), jackD, 0, -0.028, 0, UA).rotation.set(Math.PI/2 - 0.15*s, 0, 0);
    A(new THREE.CylinderGeometry(0.0575, 0.0565, 0.040, 20).scale(1, 1, 0.97), team, 0, -0.185, 0, UA);
    for(const y of [-0.165, -0.205]) A(new THREE.TorusGeometry(0.0555, 0.0018, 4, 20), jackD, 0, y, 0, UA).rotation.x = Math.PI/2;
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.046]], 0.005, 0.004, jackD);
    for(const [y, r, t] of [[-0.255, 0.047, 0.3], [-0.278, 0.0455, -0.25]]) A(new THREE.TorusGeometry(r, 0.005, 5, 18), uni, 0, y, 0, UA).rotation.set(Math.PI/2, t, 0);   // elbow folds
    A(capsule(LFA, 0.045, 0.036, 16, [[0.048,-0.06],[0.044,-0.14]]).scale(1, 1, 0.95), uni, 0, 0, 0, FAr);
    A(new THREE.TorusGeometry(0.0455, 0.005, 5, 18), uni, 0, -0.045, 0, FAr).rotation.set(Math.PI/2, 0.3, 0);
    A(lathe([[0.034,-0.246],[0.0425,-0.244],[0.0435,-0.205],[0.040,-0.202]], 18), jackD, 0, 0, 0, FAr);
    onLimb(add(C(0.006, 0.005, 8), woolD, 0, 0, 0, FAr), s, -40, -0.225, 0.044).rotation.z = Math.PI/2;
    A(lathe([[0.031,-0.256],[0.036,-0.254],[0.037,-0.240],[0.032,-0.238]], 16), knit, 0, 0, 0, FAr);                 // shirt cuff
    limbSeam(FAr, s, -70, [[-0.03, 0.046], [-0.08, 0.047], [-0.20, 0.041]], 0.005, 0.004, jackD);
    bareHand(s, p, skin, skinD);
  }
  // wristwatch on the left arm
  A(new THREE.CylinderGeometry(0.033, 0.033, 0.013, 16).scale(1, 1, 0.84), bootD, 0, 0.006, 0, J.l_hand);
  { const w = add(C(0.014, 0.008, 14), metal, 0, 0.006, -0.030, J.l_hand); w.rotation.x = Math.PI/2; const f = add(C(0.011, 0.002, 14), eyeW, 0, 0.006, -0.0345, J.l_hand); f.rotation.x = Math.PI/2; }

  // =====================================================================
  // LEGS: wool trousers bloused into canvas leggings, russet boots
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.060, 18, [[0.090,-0.09],[0.083,-0.22],[0.071,-0.33]]).scale(1, 1, 0.94), wool, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.05, 0.084], [-0.2, 0.079], [-0.39, 0.060]], 0.006, 0.004, woolD);
    onLimb(A(rbox(0.006, 0.10, 0.006, 0.002), woolD, 0, 0, 0, TH), s, 24, -0.05, 0.086);
    for(const [y, r, t] of [[-0.345, 0.0585, 0.22], [-0.382, 0.0535, -0.2]]) A(new THREE.TorusGeometry(r, 0.013, 8, 22).scale(1, 0.94, 1), wool, 0, y, 0, TH).rotation.set(Math.PI/2, t, 0);
    A(capsule(0.12, 0.062, 0.058, 16, [[0.064,-0.06]]).scale(1, 1, 0.95), wool, 0, 0, 0, SH);
    A(lathe([[0.056,-0.150],[0.068,-0.142],[0.072,-0.122],[0.067,-0.102],[0.058,-0.092]], 20), wool, 0, 0, 0, SH);      // blousing over the legging
    // legging: tapered canvas tube, bindings, lacing up the outside with hooks, underfoot strap
    const lg = [[0.0004,-0.405],[0.062,-0.402],[0.063,-0.380],[0.053,-0.330],[0.055,-0.25],[0.061,-0.18],[0.060,-0.140],[0.055,-0.136],[0.0004,-0.135]];
    A(lathe(lg, 22).scale(1.10, 1, 1), legg, 0, 0, 0, SH);
    A(lathe([[0.058,-0.156],[0.0635,-0.154],[0.0635,-0.138],[0.058,-0.135]], 22).scale(1.10, 1, 1), leggD, 0, 0, 0, SH);
    A(lathe([[0.060,-0.408],[0.0655,-0.405],[0.0655,-0.390],[0.061,-0.388]], 22).scale(1.10, 1, 1), leggD, 0, 0, 0, SH);
    A(ell(0.055, 0.020, 0.052, 14, 8), legg, 0.032, -0.388, 0, SH).rotation.z = -0.35;                              // spat over the instep
    const rAt = y => { for(let i=1;i<lg.length-2;i++) if(y >= lg[i][1] && y <= lg[i+1][1]){ const t = (y-lg[i][1])/(lg[i+1][1]-lg[i][1]); return lg[i][0] + t*(lg[i+1][0]-lg[i][0]); } return 0.06; };
    { const pts = [-0.16,-0.20,-0.25,-0.33,-0.385].map(y => [y, rAt(y) + 0.002]); limbSeam(SH, s, 0, pts, 0.026, 0.004, leggD); }
    for(let i=0;i<8;i++){ const y = -0.172 - i*0.0275, r = rAt(y) + 0.0055;
      const l = onLimb(A(rbox(0.004, 0.004, 0.032, 0.0012), lace, 0, 0, 0, SH), s, 0, y, r); l.rotateX(i%2 ? 0.42 : -0.42);
      for(const k of [-9,9]) onLimb(add(C(0.0036, 0.006, 6), gun, 0, 0, 0, SH), s, k, y, r - 0.001).rotation.z = Math.PI/2; }
    A(rbox(0.018, 0.008, 0.104, 0.002), leggD, 0.022, -0.080, 0, FT);                                               // strap under the arch
    for(const k of [-1,1]) A(rbox(0.018, 0.055, 0.005, 0.0015), leggD, 0.022, -0.055, 0.0485*k, FT);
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
  // M1 GARAND with bayonet (origin at the wrist of the stock, x along the bore, muzzle at 0.86)
  // =====================================================================
  const R = J.rifle;
  // stock: butt, semi-pistol wrist, magazine well, fore-end
  extrude([[0.470,-0.012],[0.470,-0.034],[0.300,-0.044],[0.225,-0.054],[0.130,-0.054],[0.070,-0.042],[0.040,-0.058],[0.000,-0.075],[-0.024,-0.066],[-0.060,-0.062],[-0.236,-0.122],[-0.242,-0.115],[-0.242,-0.012],[-0.232,-0.006],[-0.090,-0.006],[-0.030,-0.018],[0.035,-0.008]], 0.032, wood, 0, R, 0.008);
  A(rbox(0.007, 0.116, 0.042, 0.003), gun, -0.245, -0.064, 0, R); add(C(0.006, 0.003, 10), metal, -0.249, -0.045, 0, R).rotation.z = Math.PI/2;
  for(const s of [-1,1]) for(const [x0,y0,x1,y1] of [[-0.22,-0.040,-0.06,-0.030],[-0.21,-0.080,-0.07,-0.047],[0.24,-0.034,0.44,-0.024]]) strap(R, V(x0,y0,0.0235*s), V(x1,y1,0.0235*s), 0.002, 0.0012, woodD, V(0,0,s));
  // receiver, op rod, bolt
  extrude([[-0.012,-0.012],[-0.018,0.010],[-0.004,0.024],[0.030,0.026],[0.036,0.016],[0.185,0.016],[0.195,0.022],[0.225,0.020],[0.225,-0.012]], 0.026, gun, 0, R, 0.004);
  A(rbox(0.085, 0.010, 0.017, 0.003), gunD, 0.110, 0.019, 0, R); add(C(0.0085, 0.10, 12), metal, 0.118, 0.016, 0.001, R).rotation.z = Math.PI/2;
  A(rbox(0.170, 0.012, 0.006, 0.002), gun, 0.170, 0.008, 0.0195, R); rod(R, V(0.095, 0.010, 0.018), V(0.090, 0.016, 0.040), 0.0055, gun, 8);                     // op rod and its handle
  rod(R, V(0.250, -0.006, 0.019), V(0.470, -0.018, 0.010), 0.005, gun, 8);
  A(rbox(0.018, 0.020, 0.022, 0.002), gunD, 0.012, 0.031, 0, R); A(new THREE.TorusGeometry(0.0055, 0.002, 5, 12), gunD, 0.006, 0.043, 0, R).rotation.y = Math.PI/2;       // aperture sight
  for(const s of [-1,1]){ add(C(0.0085, 0.008, 12), gunD, 0.012, 0.028, 0.017*s, R).rotation.x = Math.PI/2; A(rbox(0.020, 0.018, 0.003, 0.001), gun, 0.010, 0.040, 0.0105*s, R); }
  // trigger group
  A(rbox(0.120, 0.006, 0.020, 0.002), gun, 0.130, -0.061, 0, R);
  A(tube([V(0.060,-0.052,0), V(0.062,-0.078,0), V(0.085,-0.088,0), V(0.112,-0.084,0), V(0.124,-0.062,0)], 0.0034, 18, 6), gun, 0, 0, 0, R);
  A(tube([V(0.086,-0.050,0), V(0.092,-0.064,0), V(0.087,-0.079,0)], 0.0030, 10, 6), metal, 0, 0, 0, R); A(rbox(0.004, 0.016, 0.008, 0.001), metal, 0.120, -0.070, 0, R);
  // rear and front handguards, bands, gas cylinder, barrel
  for(const [x, l, r0, r1] of [[0.345, 0.235, 0.0190, 0.0175],[0.555, 0.165, 0.0175, 0.0165]]) add(cyl(r1, r0, l, 14), wood, x, 0.001, 0, R).rotation.z = -Math.PI/2;
  A(rbox(0.012, 0.036, 0.038, 0.004), gun, 0.470, -0.006, 0, R); A(rbox(0.014, 0.030, 0.036, 0.005), gun, 0.640, -0.002, 0, R);
  A(rbox(0.026, 0.010, 0.012, 0.003), gun, 0.476, -0.030, 0, R); A(new THREE.TorusGeometry(0.0145, 0.0028, 5, 14).scale(0.8, 1, 1), gun, 0.480, -0.046, 0, R).rotation.y = Math.PI/2;       // front sling swivel
  add(C(0.0085, 0.24, 12), gun, 0.745, 0.002, 0, R).rotation.z = Math.PI/2; add(C(0.0098, 0.150, 12), gun, 0.722, -0.019, 0, R).rotation.z = Math.PI/2; add(C(0.0112, 0.014, 12), gunD, 0.802, -0.019, 0, R).rotation.z = Math.PI/2;
  for(const x of [0.655, 0.790]) A(rbox(0.018, 0.034, 0.018, 0.003), gun, x, -0.008, 0, R);
  A(tube([V(0.665,-0.026,0.010), V(0.690,-0.031,0.020), V(0.735,-0.031,0.020), V(0.758,-0.026,0.008)], 0.0025, 14, 5), gun, 0, 0, 0, R);                                    // stacking swivel
  add(C(0.0045, 0.002, 8), hole, 0.8655, 0.002, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.026, 0.012, 0.013, 0.003), gun, 0.800, 0.014, 0, R); A(rbox(0.012, 0.018, 0.003, 0.001), gunD, 0.802, 0.026, 0, R); for(const s of [-1,1]) A(rbox(0.014, 0.020, 0.0025, 0.001), gun, 0.802, 0.026, 0.0068*s, R).rotation.x = 0.3*s;
  // M1 bayonet: grip under the gas cylinder, guard ring round the muzzle, fullered blade
  A(rbox(0.105, 0.028, 0.021, 0.006), gunD, 0.770, -0.043, 0, R); for(let i=0;i<6;i++) A(rbox(0.004, 0.026, 0.023, 0.001), hole, 0.733 + i*0.014, -0.043, 0, R);
  A(rbox(0.018, 0.026, 0.020, 0.003), gun, 0.713, -0.041, 0, R);
  A(rbox(0.007, 0.056, 0.022, 0.002), gun, 0.826, -0.034, 0, R); add(new THREE.TorusGeometry(0.0125, 0.0035, 6, 16), gun, 0.826, 0.002, 0, R).rotation.y = Math.PI/2;
  { const o = [[0.828,-0.031],[1.055,-0.031],[1.090,-0.045],[1.050,-0.055],[0.828,-0.055]]; extrude(o, 0.0025, blade, 0, R, 0.0015); for(const s of [-1,1]) A(rbox(0.175, 0.006, 0.0015, 0.0006), metal, 0.925, -0.040, 0.0030*s, R); }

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
  // KIT worn over the bulked body (true sizes): cartridge belt, haversack and straps, canteen, spade
  // =====================================================================
  { const WX = 0.186, WZ = 0.219, yb = 0.075, n = 40, pts = [];
    plate(crescent(WX-0.022, WZ-0.022, WX, WZ, 0, 360, 48), yb-0.026, yb+0.026, web, H, 0.002);
    for(const s of [-1,1]) for(let i=0;i<5;i++){ const th = s*(23 + i*24), g = onWaist(th, yb - 0.006, 0.013, WX, WZ);
      A(rbox(0.030, 0.082, 0.070, 0.007), web, 0, 0, 0, g); A(rbox(0.036, 0.034, 0.074, 0.005), webD, 0.001, 0.027, 0, g);
      add(C(0.0055, 0.004, 8), gunD, 0.0205, 0.018, 0, g).rotation.z = Math.PI/2; A(rbox(0.004, 0.030, 0.006, 0.001), webD, 0.0155, -0.018, 0, g);
      for(const z of [-0.018, 0.018]) add(C(0.003, 0.004, 6), gunD, 0.014, -0.034, z, g).rotation.z = Math.PI/2; }
    const b = onWaist(0, yb, 0.004, WX, WZ); A(rbox(0.007, 0.046, 0.034, 0.003), metal, 0, 0, 0, b); A(rbox(0.010, 0.030, 0.010, 0.002), gunD, 0.001, 0, 0, b); }
  // canteen in its cover (back right), first-aid pouch (back left)
  { const g = onWaist(152, -0.030, 0.048, 0.174, 0.212); A(rbox(0.066, 0.135, 0.112, 0.026), web, 0, 0, 0, g); A(rbox(0.072, 0.040, 0.116, 0.014), webD, 0, 0.050, 0, g);
    add(C(0.014, 0.022, 12), gunD, 0, 0.078, 0, g); for(const z of [-0.028,0.028]) add(C(0.0055, 0.005, 8), gunD, 0.037, 0.036, z, g).rotation.z = Math.PI/2; A(rbox(0.012, 0.09, 0.040, 0.002), webD, -0.030, 0.060, 0, g);
    const f = onWaist(-152, 0.0, 0.026, 0.186, 0.219); A(rbox(0.036, 0.075, 0.100, 0.008), web, 0, 0, 0, f); A(rbox(0.041, 0.036, 0.104, 0.006), webD, 0, 0.022, 0, f); add(C(0.0055, 0.005, 8), gunD, 0.022, 0.012, 0, f).rotation.z = Math.PI/2; A(rbox(0.010, 0.05, 0.05, 0.002), webD, -0.014, 0.045, 0, f); }
  // haversack on the back with a rolled blanket over the top, straps and buckles
  const PX = -0.212;
  A(rbox(0.105, 0.300, 0.235, 0.022), pack, PX, 0.055, 0, CH);
  A(rbox(0.112, 0.110, 0.242, 0.018), packD, PX - 0.004, 0.160, 0, CH);                       // top flap
  A(rbox(0.050, 0.110, 0.150, 0.014), pack, PX - 0.066, 0.110, 0, CH); A(rbox(0.054, 0.045, 0.156, 0.010), packD, PX - 0.068, 0.150, 0, CH);        // meat-can pouch
  add(C(0.006, 0.005, 8), gunD, PX - 0.097, 0.138, 0, CH).rotation.z = Math.PI/2;
  for(const z of [-0.075, 0.075]){ A(rbox(0.006, 0.170, 0.020, 0.002), web, PX - 0.0545, -0.010, z, CH); A(rbox(0.009, 0.020, 0.028, 0.002), gunD, PX - 0.056, 0.030, z, CH); A(rbox(0.012, 0.012, 0.022, 0.003), web, PX - 0.056, -0.092, z, CH); }
  for(const y of [-0.055, 0.020]) for(const s of [-1,1]) A(rbox(0.070, 0.016, 0.005, 0.0015), web, PX, y, 0.119*s, CH);
  { const m = A(rough(capsule(0.27, 0.050, 0.050, 16, [[0.050,-0.07],[0.051,-0.135],[0.050,-0.20]]), 0.005), blanket, PX - 0.004, 0.250, -0.135, CH); m.rotation.x = -Math.PI/2;
    for(const z of [-0.075, 0.075]) A(new THREE.CylinderGeometry(0.0535, 0.0535, 0.018, 18), web, PX - 0.004, 0.250, z, CH).rotation.x = Math.PI/2;
    for(const s of [-1,1]) for(const r of [0.016, 0.031]) A(new THREE.TorusGeometry(r, 0.0028, 4, 14), od, PX - 0.004, 0.250, (0.182 - r*0.35)*s, CH); }
  // folding spade hung on the pack: blade cover, handle
  { const g = new THREE.Group(); CH.add(g); g.position.set(PX - 0.070, -0.010, 0.0); g.rotation.x = 0.0;
    plate([[-0.012,-0.070],[0.012,-0.070],[0.012,0.070],[-0.012,0.070]], -0.075, 0.060, webD, g, 0.006); A(rbox(0.030, 0.030, 0.148, 0.004), web, 0, 0.045, 0, g);
    rod(g, V(0,-0.07,0), V(-0.004,-0.290,0), 0.0135, wood, 10); add(new THREE.SphereGeometry(0.0145, 10, 8), wood, -0.004, -0.290, 0, g); rod(g, V(0,-0.072,0), V(-0.001,-0.110,0), 0.018, gun, 10); A(rbox(0.034, 0.012, 0.04, 0.003), gun, 0, -0.074, 0, g); }
  // empty bayonet scabbard on the left of the pack
  A(rbox(0.030, 0.270, 0.016, 0.005), od, PX + 0.010, -0.010, -0.1285, CH); A(rbox(0.034, 0.030, 0.020, 0.003), gun, PX + 0.010, 0.120, -0.1285, CH);
  // shoulder straps: pack top, over the shoulders, down to the belt front
  { const sc = V(0, 0.08, 0);
    for(const s of [-1,1]){ const P = [V(-0.165,0.200,0.105*s), V(-0.120,0.270,0.112*s), V(-0.045,0.312,0.114*s), V(0.045,0.303,0.114*s), V(0.118,0.243,0.112*s), V(0.149,0.160,0.110*s), V(0.156,0.060,0.108*s), V(0.155,-0.050,0.104*s), V(0.156,-0.165,0.100*s)];
      strapPath(CH, P, 0.034, 0.005, web, sc); const q = P[6]; A(rbox(0.008, 0.030, 0.042, 0.002), gunD, q.x + 0.003, q.y, q.z, CH); A(rbox(0.007, 0.012, 0.038, 0.002), webD, 0.158, -0.02, 0.105*s, CH); } }
  // two fragmentation grenades hooked to the straps
  for(const [y, z] of [[0.130, -0.110], [0.120, 0.112]]){ const g = new THREE.Group(); CH.add(g); g.position.set(0.176, y - 0.012, z);
    A(ell(0.027, 0.036, 0.027, 14, 10), od, 0, 0, 0, g); for(const k of [-0.016, 0, 0.016]) A(new THREE.TorusGeometry(0.0265 - Math.abs(k)*0.18, 0.0018, 4, 16), gunD, 0, k, 0, g).rotation.x = Math.PI/2;
    add(C(0.010, 0.022, 10), metal, 0, 0.042, 0, g); A(rbox(0.006, 0.060, 0.012, 0.002), gun, 0.018, 0.024, 0, g).rotation.z = 0.32; add(new THREE.TorusGeometry(0.010, 0.0018, 4, 14), metal, 0, 0.050, 0.016, g); }
  // web sling pulled tight along the underside of the rifle
  strap(R, V(0.478,-0.060,0), V(0.200,-0.068,0), 0.028, 0.004, web, V(0,-1,0)); strap(R, V(0.200,-0.068,0), V(0.055,-0.094,0), 0.028, 0.004, web, V(0,-1,0)); strap(R, V(0.055,-0.094,0), V(-0.175,-0.112,0), 0.028, 0.004, web, V(0,-1,0));
  A(rbox(0.026, 0.008, 0.034, 0.002), gunD, 0.190, -0.071, 0, R); A(rbox(0.022, 0.018, 0.020, 0.003), gun, -0.170, -0.104, 0, R);

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
