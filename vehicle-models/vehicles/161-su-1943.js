// Soviet rifleman, 1943 — built on the jointed base figure. Quilted telogreika, fur ushanka, rolled greatcoat over the
// left shoulder, tall boots; advancing with a PPSh-41 at the shoulder. Axes: +X front, +Y up, +Z his right.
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
  // body attitude: advancing, left side leading, leaning into the weapon
  J.hips.position.y = 0.905;
  J.hips.rotation.set(0, -16*D, -3*D);
  J.spine.rotation.set(0, -8*D, -6*D);
  J.chest.rotation.set(0, -10*D, -6*D);
  J.neck.rotation.set(0, 12*D, -4*D);
  J.head.rotation.set(9*D, 18*D, 9*D);
  J.l_clavicle.rotation.set(0, -20*D, 0);
  J.r_clavicle.rotation.set(-6*D, 6*D, 0);
  root.updateMatrixWorld(true);
  plant(-1, 0.42, -0.13, 4, 0, V(1, 0, -0.15));
  plant(1, -0.20, 0.15, -22, 34, V(1, 0, 0.35), 0.005);
  curlHand(1, {index:[8, 6, 40], middle:[74, 84], ring:[78, 86], pinky:[80, 84]}, [58, 30], 34);
  curlHand(-1, {index:[34, 46], middle:[36, 48], ring:[36, 48], pinky:[34, 44]}, [30, 44], 20);
  const RHinR = handInRifle(V(0.02, -0.046, 0), V(0.62, 0.78, 0), -6*D, V(-0.004, -0.070, -0.031));
  const n = V(0, -Math.cos(58*D), -Math.sin(58*D));                                   // left hand cups the drum from below left
  const LHinR = handOn(V(0.255, -0.106, 0).addScaledVector(n, 0.083), n.clone().negate(), V(0.30, -0.62, 0.66), -1, V(0, -0.055, 0.016));
  const qR = qEuler(0, 7*D, -4*D, 'YZX');
  const butt = J.chest.localToWorld(V(0.150, 0.185, 0.150));
  holdWeapon(butt.sub(V(-0.300, -0.062, 0).applyQuaternion(qR)), qR, RHinR, LHinR, V(-0.25, -0.9, 0.95), V(0.05, -1, -0.55));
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
  id:'su-1943', nation:'Soviet Union', name:'Soviet Rifleman, 1943',
  role:'WWII assault infantryman with PPSh-41 submachine gun',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function tex(n, draw, o){ const cv = document.createElement('canvas'); cv.width = cv.height = n; let s = 4711; draw(cv.getContext('2d'), n, () => (s = (s*16807) % 2147483647)/2147483647);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, Object.assign({map:t, vertexColors:true, flatShading:false}, o || {})); m.userData.ao = true; return m; }
  const speck = (g, n, r, cols, k) => { for(let i=0;i<k;i++){ g.fillStyle = cols[Math.floor(r()*cols.length)]; g.globalAlpha = 0.35; g.fillRect(r()*n, r()*n, 1+r()*2, 1+r()*3); } g.globalAlpha = 1; };
  // one texture repeat = one quilted channel: cloth with a dark sewn valley at each edge
  const quiltM = tex(64, (g, n, r) => { g.fillStyle = '#8b7c50'; g.fillRect(0,0,n,n); speck(g, n, r, ['#6f623e','#a08f60','#7c7048'], 420);
    const gr = g.createLinearGradient(0,0,n,0); [[0,0.6],[0.07,0.45],[0.2,0.08],[0.5,0],[0.8,0.08],[0.93,0.45],[1,0.6]].forEach(([p,a]) => gr.addColorStop(p, `rgba(48,40,22,${a})`)); g.fillStyle = gr; g.fillRect(0,0,n,n); });
  const uni = tex(64, (g, n, r) => { g.fillStyle = '#656a42'; g.fillRect(0,0,n,n); speck(g, n, r, ['#53573a','#757a50','#5b6040'], 600); }); uni.userData.cloth = true;
  const jack = paint(0x7f7148, sm()), jackD = paint(0x685c3a, sm()), patch = paint(0x596040, sm());
  const coat = paint(0x857663, sm()), coatD = paint(0x655847, sm());
  const fur = tex(64, (g, n, r) => { g.fillStyle = '#857b6e'; g.fillRect(0,0,n,n); speck(g, n, r, ['#5f564c','#a89d8f','#746a5e','#97897a'], 1500); }, {flatShading:true});
  const web = paint(0x8f8461, sm()), webD = paint(0x716849, sm()), leath = paint(0x5a4029, sm()), leathD = paint(0x41301f, sm());
  const skin = paint(0xb98667, sm({roughness:0.8})), skinD = paint(0x94604a, sm()), brow = M(0x5a4a3a, sm()), stub = paint(0x9d7a62, sm());
  const eyeW = M(0xe6e0d4, sm()), irisM = M(0x3f5a6b, sm()), mouthM = M(0x4a1f1b, sm());
  const bootM = paint(0x433a31, sm({roughness:0.6})), bootD = paint(0x332c26, sm()), sole = M(0x241f1b, sm());
  const wood = paint(0x80532f, sm({roughness:0.65})), woodD = paint(0x5c3a20, sm());
  const gun = M(0x3b3e40, sm({roughness:0.45})), gunD = M(0x222425, sm({roughness:0.6})), metal = M(0x73777a, sm({roughness:0.4})), hole = M(0x0d0e0e, sm());
  const brass = mats.brass, team = mats.team;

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
  // padded garment section sewn in vertical channels: prof = [radius, y] from bottom to top
  function quilt(prof, n, d, sx=1, sz=1, mat=quiltM, x=0, y=0, z=0, parent=root){
    const per = 6, N = n*per, pos = [], uv = [], idx = [];
    prof.forEach(([r, yy]) => { for(let j=0;j<=N;j++){ const a = j/N*Math.PI*2 + 0.06, f = (j%per)/per, rr = r > 0.02 ? r - d + d*Math.sqrt(Math.max(0, 1 - Math.pow(2*f-1, 2))) : r;
      pos.push(rr*Math.cos(a)*sx, yy, rr*Math.sin(a)*sz); uv.push(j/per, yy*5); } });
    for(let i=0;i<prof.length-1;i++) for(let j=0;j<N;j++){ const a = i*(N+1)+j, b = a+1, c = a+N+1; idx.push(a, c, b, b, c, c+1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return add(g, mat, x, y, z, parent);
  }
  // =====================================================================
  // TORSO: trousers seat, quilted jacket in three sections (skirt, waist, chest)
  // =====================================================================
  const H = J.hips, SP = J.spine, CH = J.chest;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0, -0.085, 0, H);
  overThigh(quilt([[0,-0.14],[0.196,-0.142],[0.206,-0.135],[0.203,-0.07],[0.194,0.0],[0.178,0.06],[0.165,0.09],[0,0.092]], 26, 0.008, 0.83, 1, quiltM, 0.012, 0, 0, H), 0.026, 0.0, -0.13);
  overThigh(A(lathe([[0.197,-0.147],[0.209,-0.144],[0.209,-0.130],[0.200,-0.128]], 40).scale(0.83, 1, 1), jackD, 0.012, 0, 0, H), 0.026, 0.0, -0.13);           // bound hem
  quilt([[0,-0.10],[0.172,-0.09],[0.176,-0.05],[0.163,-0.015],[0.163,0.015],[0.177,0.05],[0.176,0.09],[0.162,0.15],[0.14,0.2],[0,0.205]], 26, 0.008, 0.7, 1, quiltM, 0, 0, 0, SP);
  quilt([[0,-0.105],[0.150,-0.10],[0.174,-0.065],[0.181,-0.01],[0.184,0.07],[0.183,0.14],[0.175,0.19],[0.155,0.232],[0.116,0.262],[0.075,0.28],[0,0.286]], 26, 0.008, 0.67, 1, quiltM, 0, 0, 0, CH);
  // front closure with buttons and loops
  A(rbox(0.010, 0.13, 0.036, 0.004), jackD, 0.176, -0.065, 0, H).rotation.z = 0.10;
  A(rbox(0.010, 0.14, 0.036, 0.004), jackD, 0.121, 0.10, 0, SP);
  A(rbox(0.010, 0.25, 0.036, 0.004), jackD, 0.121, 0.075, 0, CH);
  for(const [par, x, y] of [[H,0.183,-0.07],[H,0.176,-0.005],[SP,0.128,0.075],[CH,0.128,-0.01],[CH,0.128,0.075],[CH,0.127,0.16]]){
    const b = add(C(0.0095, 0.006, 12), leathD, x, y, -0.004, par); b.rotation.z = Math.PI/2;
    A(rbox(0.004, 0.004, 0.026, 0.0015), web, x, y, 0.012, par); }
  // stand collar with a scarf inside
  quilt([[0.068,0.248],[0.077,0.252],[0.082,0.278],[0.081,0.302],[0.074,0.309],[0.067,0.304],[0.062,0.25]], 14, 0.004, 0.96, 1.06, quiltM, 0, 0, 0, CH);
  A(rbox(0.006, 0.05, 0.03, 0.003), jackD, 0.082, 0.278, 0.004, CH).rotation.z = 0.08;
  add(C(0.007, 0.005, 10), leathD, 0.087, 0.284, 0.002, CH).rotation.z = Math.PI/2;
  // hip pockets with flaps
  for(const s of [-1,1]){ const th = 48*s, ax = 0.175, az = 0.2;
    onEll(A(rbox(0.010, 0.10, 0.10, 0.004), jack, 0, 0, 0, H), ax, az, th, -0.075, s < 0 ? 0.014 : 0.003);
    onEll(A(rbox(0.013, 0.030, 0.106, 0.004), jackD, 0, 0, 0, H), ax, az, th, -0.028, s < 0 ? 0.008 : 0.004); }
  // leather waist belt, plain roller buckle, keeper
  A(lathe([[0.160,-0.022],[0.171,-0.021],[0.171,0.021],[0.160,0.022]], 40).scale(0.7, 1, 1), leath, 0, 0, 0, SP);
  for(const y of [-0.015, 0.015]) A(lathe([[0.170,y-0.0015],[0.1722,y],[0.170,y+0.0015]], 40).scale(0.7, 1, 1), leathD, 0, 0, 0, SP);
  A(rbox(0.007, 0.052, 0.007, 0.002), metal, 0.121, 0, -0.026, SP); A(rbox(0.007, 0.052, 0.007, 0.002), metal, 0.121, 0, 0.020, SP);
  for(const y of [-0.023, 0.023]) A(rbox(0.007, 0.006, 0.05, 0.002), metal, 0.121, y, -0.003, SP);
  A(rbox(0.005, 0.005, 0.04, 0.0015), metal, 0.124, 0, -0.005, SP);
  A(rbox(0.008, 0.050, 0.014, 0.003), leathD, 0.119, 0, 0.055, SP);

  // =====================================================================
  // HEAD: weathered face with a moustache, fur ushanka with the flaps tied up
  // =====================================================================
  const HD = J.head;
  face({jaw:[0.073, 0.073, 0.068], iris:irisM, drop:0.006});
  for(const s of [-1,1]){
    A(ell(0.009, 0.0075, 0.017, 12, 8), brow, 0.101, 0.0275, 0.013*s, HD).rotation.x = 0.28*s;          // moustache
    A(ell(0.007, 0.006, 0.010, 10, 6), brow, 0.094, 0.0215, 0.030*s, HD).rotation.x = 0.75*s;
    A(ell(0.040, 0.026, 0.022, 16, 12), stub, 0.034, 0.010, 0.0405*s, HD);                               // stubble on the jaw
    strap(HD, V(0.091, 0.048, 0.022*s), V(0.090, 0.026, 0.035*s), 0.003, 0.002, skinD, V(1, 0, 0.3*s));  // laugh line
  }
  function furWall(prof, t0, t1, seg, amp=0.006){ // closed fur panel following the oval of the head: prof = closed outline [radius, y]
    const pos = [], idx = [], uv = [], m = prof.length;
    for(let j=0;j<=seg;j++){ const a = (t0 + (t1-t0)*j/seg)*D; prof.forEach(([r,y], k) => { pos.push(r*Math.cos(a), y, r*0.90*Math.sin(a)); uv.push(j*0.35, k*0.3); }); }
    for(let j=0;j<seg;j++) for(let k=0;k<m;k++){ const a = j*m+k, b = j*m+(k+1)%m, c = a+m, d = b+m; idx.push(a, b, c, b, d, c); }
    if(t1 - t0 < 359) for(let k=1;k<m-1;k++){ idx.push(0, k+1, k); const o = seg*m; idx.push(o, o+k, o+k+1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return rough(g, amp); }
  const HT = new THREE.Group(); HD.add(HT); HT.position.set(0.004, 0.0, 0); HT.rotation.set(0.05, 0, 0.03);
  A(lathe([[0.112,0.125],[0.120,0.15],[0.121,0.19],[0.110,0.222],[0.080,0.240],[0.03,0.247],[0,0.248]], 28).scale(1, 1, 0.9), jack, 0, 0, 0, HT);  // cloth crown
  for(const a of [0, 90]){ const pts = []; for(let i=0;i<=10;i++){ const t = -1 + i/5, r = 0.112*t; pts.push(V(Math.cos(a*D)*r, 0.250 - 0.030*Math.pow(Math.abs(t), 3), Math.sin(a*D)*r*0.9)); } A(tube(pts, 0.003, 20, 5), jackD, 0, 0, 0, HT); }
  add(furWall([[0.104,0.118],[0.126,0.112],[0.133,0.125],[0.134,0.150],[0.130,0.168],[0.112,0.172]], 0, 360, 60, 0.004), fur, 0, 0, 0, HT);  // turned-up band
  add(furWall([[0.122,0.146],[0.141,0.146],[0.147,0.165],[0.146,0.195],[0.137,0.217],[0.122,0.214]], -40, 40, 16), fur, 0, 0, 0, HT);      // front flap
  for(const s of [-1,1]){
    add(furWall([[0.120,0.146],[0.139,0.146],[0.146,0.168],[0.142,0.200],[0.122,0.235],[0.106,0.240],[0.112,0.205]], s > 0 ? 47 : -152, s > 0 ? 152 : -47, 20), fur, 0, 0, 0, HT); // ear flap, up
    A(tube([V(0.0, 0.228, 0.104*s), V(0.0, 0.252, 0.074*s), V(0.0, 0.260, 0.035*s), V(0, 0.258, 0)], 0.0035, 14, 5), web, 0, 0, 0, HT);        // ear-flap tie
    const lp = add(new THREE.TorusGeometry(0.015, 0.003, 5, 12), web, 0.014*s, 0.262, 0.008*s, HT); lp.rotation.set(Math.PI/2 - 0.2, 0, 0); lp.scale.set(1.3, 0.7, 1);
    strap(HT, V(0, 0.258, 0), V(0.028*s, 0.252, 0.030), 0.006, 0.003, web, V(0, 1, 0)); }
  add(furWall([[0.122,0.146],[0.139,0.146],[0.145,0.165],[0.140,0.196],[0.122,0.205]], 158, 202, 10), fur, 0, 0, 0, HT);                   // neck flap, up
  A(ell(0.008, 0.007, 0.010, 8, 6), web, 0, 0.260, 0, HT);
  // team band round the turned-up fur
  add(lathe([[0.128,0.119],[0.1385,0.120],[0.1395,0.129],[0.1385,0.139],[0.128,0.140]], 40).scale(1, 1, 0.9), team, 0, 0, 0, HT);

  // =====================================================================
  // ARMS and HANDS: quilted sleeves, plain cuffs, bare hands
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'];
    A(ell(0.052, 0.037, 0.085, 14, 10), jack, -0.012, 0, 0.08*s, CL);
    quilt([[0,-0.345],[0.026,-0.338],[0.044,-0.318],[0.0505,-0.29],[0.053,-0.24],[0.056,-0.18],[0.060,-0.10],[0.062,-0.05],[0.060,-0.005],[0.050,0.022],[0.030,0.040],[0,0.045]], 11, 0.0045, 1.02, 1.0, quiltM, 0, 0, 0, UA);
    A(new THREE.TorusGeometry(0.0580, 0.0045, 6, 24), jackD, 0, -0.030, 0, UA).rotation.set(Math.PI/2 - 0.15*s, 0, 0);            // armhole seam
    A(new THREE.CylinderGeometry(0.0600, 0.0585, 0.040, 22), team, 0, -0.185, 0, UA);
    for(const y of [-0.166, -0.204]) A(new THREE.TorusGeometry(0.0585, 0.002, 4, 22), jackD, 0, y, 0, UA).rotation.x = Math.PI/2;
    onLimb(A(rbox(0.010, 0.075, 0.066, 0.004), jackD, 0, 0, 0, UA), s, -90, -0.272, 0.049);                                    // elbow patch
    quilt([[0,-0.242],[0.043,-0.240],[0.047,-0.225],[0.046,-0.17],[0.050,-0.11],[0.052,-0.05],[0.050,0.0],[0.042,0.030],[0.024,0.046],[0,0.050]], 11, 0.004, 1, 0.96, quiltM, 0, 0, 0, FAr);
    A(lathe([[0.036,-0.248],[0.0475,-0.246],[0.0485,-0.215],[0.045,-0.212]], 20), jackD, 0, 0, 0, FAr);                          // cuff
    onLimb(A(rbox(0.006, 0.020, 0.034, 0.002), jack, 0, 0, 0, FAr), s, -40, -0.23, 0.048);
    onLimb(add(C(0.006, 0.005, 8), leathD, 0, 0, 0, FAr), s, -30, -0.23, 0.052).rotation.z = Math.PI/2;
    bareHand(s, p, skin, skinD);
  }

  // =====================================================================
  // LEGS: loose breeches with diamond knee patches, tall pull-on boots
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.063, 18, [[0.094,-0.09],[0.096,-0.18],[0.090,-0.26],[0.077,-0.34]]).scale(1, 1, 0.94), uni, 0, 0, 0, TH);
    limbSeam(TH, s, 5, [[-0.05, 0.088], [-0.17, 0.090], [-0.28, 0.084], [-0.40, 0.064]], 0.006, 0.004);
    for(const [y, r, t] of [[-0.335, 0.072, 0.25], [-0.372, 0.063, -0.2]]) A(new THREE.TorusGeometry(r, 0.013, 8, 22).scale(1, 0.92, 1), uni, -0.003, y, 0, TH).rotation.set(Math.PI/2, t*0.4, 0); // folds
    A(ell(0.044, 0.056, 0.044, 18, 12), patch, 0.034, -0.026, 0, SH);   // diamond knee patch
    A(capsule(0.12, 0.065, 0.060, 16, [[0.069,-0.06]]).scale(1, 1, 0.95), uni, 0, 0, 0, SH);
    A(lathe([[0.058,-0.150],[0.070,-0.140],[0.074,-0.120],[0.069,-0.100],[0.060,-0.090]], 20), uni, 0, 0, 0, SH);    // cloth bagging over the boot top
    // boot shaft with creases, top binding, pull straps and back seam
    A(lathe([[0.0004,-0.41],[0.046,-0.405],[0.047,-0.37],[0.049,-0.33],[0.055,-0.25],[0.061,-0.19],[0.063,-0.14],[0.058,-0.135],[0.0004,-0.134]], 20).scale(1.12, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.060,-0.152],[0.0655,-0.150],[0.0655,-0.136],[0.060,-0.133]], 20).scale(1.12, 1, 1), bootD, 0, 0, 0, SH);
    for(const [y, r, t] of [[-0.335, 0.0495, 0.22], [-0.355, 0.0485, -0.18], [-0.375, 0.048, 0.15], [-0.28, 0.0525, -0.12]]) A(new THREE.TorusGeometry(r, 0.0045, 5, 20).scale(1.12, 1, 1), bootM, 0, y, 0, SH).rotation.set(Math.PI/2, t, 0);
    for(const k of [-1,1]) A(rbox(0.026, 0.055, 0.004, 0.0015), webD, 0, -0.150, 0.0655*k, SH);
    strap(SH, V(-0.070, -0.145, 0), V(-0.053, -0.37, 0), 0.010, 0.005, bootD, V(-1, 0, 0));
    // foot (plain vamp, stacked heel)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.086, -0.075, sole, FT, 0.003);
    plate([[-0.080,0],[-0.072,0.031],[-0.05,0.044],[0.01,0.047],[0.01,-0.047],[-0.05,-0.044],[-0.072,-0.031]], -0.095, -0.080, sole, FT, 0.002);   // heel
    plate([[0.055,0.050],[0.152,0.055],[0.152,-0.055],[0.055,-0.050]], -0.095, -0.080, sole, FT, 0.002);                                 // half sole
    plate(fo, -0.080, -0.044, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.055, 0.032, 0.036, 14, 10), bootM, 0.075, -0.030, 0, FT).rotation.z = -0.55;
    A(ell(0.016, 0.032, 0.042, 12, 8), bootD, -0.066, -0.052, 0, FT);
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.05, 0), -0.027, -0.010, sole, TO, 0.003);
    plate(to, -0.014, 0.003, bootM, TO, 0.008);
    A(ell(0.062, 0.030, 0.050, 16, 10), bootM, 0.038, 0.002, 0, TO);
    A(new THREE.TorusGeometry(0.046, 0.0025, 4, 14, Math.PI).scale(1, 0.62, 1), bootD, 0.004, 0.004, 0, TO).rotation.y = Math.PI/2;            // vamp crease
  }

  // =====================================================================
  // PPSh-41 (origin at the wrist of the stock, x along the bore)
  // =====================================================================
  const R = J.rifle;
  // one-piece wooden stock
  extrude([[0.212,-0.014],[0.212,-0.040],[0.150,-0.046],[0.060,-0.050],[0.040,-0.072],[0.010,-0.080],[-0.020,-0.068],[-0.060,-0.066],[-0.294,-0.128],[-0.300,-0.120],[-0.300,-0.010],[-0.290,-0.004],[-0.070,-0.014],[-0.020,-0.012]], 0.036, wood, 0, R, 0.008);
  A(rbox(0.008, 0.122, 0.042, 0.003), gun, -0.302, -0.065, 0, R);                                               // steel butt plate
  A(rbox(0.040, 0.004, 0.030, 0.001), gun, -0.285, -0.004, 0, R);
  for(const y of [-0.03, -0.10]) add(C(0.004, 0.003, 8), metal, -0.307, y, 0, R).rotation.z = Math.PI/2;
  for(const s of [-1,1]) for(const [x0,y0,x1,y1] of [[-0.27,-0.045,-0.09,-0.032],[-0.26,-0.085,-0.10,-0.046]]) strap(R, V(x0, y0, 0.0255*s), V(x1, y1, 0.0255*s), 0.002, 0.0012, woodD, V(0, 0, s)); // grain
  A(rbox(0.030, 0.016, 0.004, 0.002), gun, -0.235, -0.060, -0.027, R);                                           // sling slot plate
  // receiver
  extrude([[-0.030,-0.012],[-0.030,0.006],[-0.020,0.016],[0.300,0.016],[0.300,-0.012]], 0.028, gun, 0, R, 0.005);
  add(C(0.0165, 0.315, 14), gun, 0.140, 0.006, 0, R).rotation.z = Math.PI/2;
  add(new THREE.SphereGeometry(0.0165, 12, 8), gun, -0.018, 0.006, 0, R);
  A(rbox(0.014, 0.012, 0.024, 0.003), gunD, -0.034, 0.008, 0, R);                                                // cover latch
  A(rbox(0.120, 0.024, 0.030, 0.003), gun, 0.150, -0.022, 0, R);
  A(rbox(0.105, 0.0075, 0.003, 0.001), hole, 0.145, 0.004, 0.0165, R);                                            // cocking-handle slot
  rod(R, V(0.185, 0.004, 0.012), V(0.185, 0.004, 0.040), 0.0045, metal, 8); add(new THREE.SphereGeometry(0.0075, 10, 8), gunD, 0.185, 0.004, 0.042, R);
  A(rbox(0.045, 0.004, 0.016, 0.001), hole, 0.250, 0.0235, 0.002, R);                                            // ejection port on top
  // trigger guard, trigger, selector
  A(tube([V(0.052,-0.050,0), V(0.056,-0.076,0), V(0.085,-0.085,0), V(0.120,-0.082,0), V(0.132,-0.062,0), V(0.134,-0.044,0)], 0.0032, 20, 6), gun, 0, 0, 0, R);
  A(tube([V(0.086,-0.042,0), V(0.092,-0.058,0), V(0.088,-0.074,0)], 0.0032, 10, 6), metal, 0, 0, 0, R);
  A(rbox(0.006, 0.014, 0.006, 0.002), metal, 0.118, -0.054, 0, R);
  // rear sight, front sight
  A(rbox(0.034, 0.008, 0.022, 0.002), gunD, 0.215, 0.025, 0, R); A(rbox(0.004, 0.018, 0.018, 0.001), gunD, 0.208, 0.034, 0, R);
  for(const s of [-1,1]) A(rbox(0.024, 0.014, 0.003, 0.001), gun, 0.215, 0.030, 0.0115*s, R);
  A(rbox(0.026, 0.008, 0.016, 0.002), gun, 0.500, 0.022, 0, R); rod(R, V(0.502, 0.022, 0), V(0.502, 0.042, 0), 0.0018, gunD, 6);
  add(new THREE.TorusGeometry(0.010, 0.0022, 6, 16), gun, 0.502, 0.035, 0, R).rotation.y = Math.PI/2;
  // perforated barrel jacket with a slanted muzzle, barrel inside
  extrude([[0.295,-0.018],[0.295,0.018],[0.515,0.018],[0.543,-0.018]], 0.026, gun, 0, R, 0.006);
  for(const s of [-1,1]) for(let i=0;i<4;i++){ const x = 0.325 + i*0.052;
    A(rbox(0.036, 0.014, 0.003, 0.0014), hole, x, 0.0, 0.0188*s, R);
    A(rbox(0.036, 0.0015, 0.0035, 0.0006), metal, x, -0.008, 0.0186*s, R); }
  for(let i=0;i<3;i++){ A(rbox(0.032, 0.003, 0.010, 0.001), hole, 0.332 + i*0.055, 0.0235, 0, R); A(rbox(0.032, 0.003, 0.010, 0.001), hole, 0.332 + i*0.055, -0.0235, 0, R); }
  add(C(0.0075, 0.03, 10), gunD, 0.532, 0.0, 0, R).rotation.z = Math.PI/2; add(C(0.0045, 0.002, 8), hole, 0.5475, 0, 0, R).rotation.z = Math.PI/2;
  A(rbox(0.012, 0.012, 0.012, 0.002), gun, 0.300, 0.0, -0.022, R); A(new THREE.TorusGeometry(0.010, 0.0025, 5, 12), metal, 0.300, -0.006, -0.032, R);  // sling loop
  // 71-round drum: axis along the bore, ribbed face, winding cap, feed tower
  const dc = V(0.262, -0.106, 0);
  add(lathe([[0,-0.031],[0.074,-0.031],[0.080,-0.026],[0.082,0.0],[0.080,0.026],[0.074,0.031],[0,0.031]], 32), gun, dc.x, dc.y, 0, R).rotation.z = Math.PI/2;
  for(const x of [-0.022, 0.022]) add(new THREE.TorusGeometry(0.0805, 0.0025, 5, 32), gunD, dc.x + x, dc.y, 0, R).rotation.y = Math.PI/2;
  for(const k of [-1,1]){ add(new THREE.TorusGeometry(0.058, 0.0035, 5, 28), metal, dc.x + 0.031*k, dc.y, 0, R).rotation.y = Math.PI/2; add(C(0.022, 0.008, 16), gunD, dc.x + 0.034*k, dc.y, 0, R).rotation.z = Math.PI/2; }
  for(let i=0;i<8;i++){ const a = i*Math.PI/4 + 0.2, u = V(0, Math.sin(a), Math.cos(a)); rod(R, V(dc.x + 0.0315, dc.y, 0).addScaledVector(u, 0.026), V(dc.x + 0.0315, dc.y, 0).addScaledVector(u, 0.054), 0.0025, metal, 5); }
  A(rbox(0.006, 0.010, 0.034, 0.002), metal, dc.x + 0.040, dc.y, 0, R);
  A(rbox(0.044, 0.040, 0.030, 0.004), gun, 0.262, -0.026, 0, R);
  A(rbox(0.010, 0.026, 0.024, 0.002), gunD, 0.232, -0.034, 0, R);                                                // magazine catch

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
  // KIT worn over the bulked body (true sizes): rolled greatcoat, belt items, sling
  // =====================================================================
  const rollPts = [V(0.062,-0.290,0.250), V(0.090,-0.18,0.222), V(0.180,-0.06,0.120), V(0.206,0.06,0.015), V(0.196,0.18,-0.075), V(0.135,0.275,-0.118), V(0.0,0.325,-0.130), V(-0.130,0.275,-0.115), V(-0.198,0.17,-0.065), V(-0.212,0.05,0.02), V(-0.185,-0.07,0.125), V(-0.095,-0.18,0.222), V(-0.034,-0.300,0.252)];
  const rc = new THREE.CatmullRomCurve3(rollPts), RR = 0.047;
  A(rough(new THREE.TubeGeometry(rc, 64, RR, 12, false), 0.006), coat, 0, 0, 0, CH);
  for(const t of [0, 1]){ const e = rc.getPointAt(t); A(ell(RR, RR*0.55, RR, 12, 8), coat, e.x, e.y, e.z, CH);                      // rolled ends
    for(const r of [0.014, 0.028]) A(new THREE.TorusGeometry(r, 0.003, 4, 14), coatD, e.x, e.y - RR*0.50 + r*0.25, e.z, CH).rotation.x = Math.PI/2; }
  const ring = (t, r, w, mat) => { const p = rc.getPointAt(t), d = rc.getTangentAt(t); const m = A(new THREE.CylinderGeometry(r, r, w, 16), mat, p.x, p.y, p.z, CH); m.quaternion.setFromUnitVectors(V(0,1,0), d); return m; };
  for(const t of [0.17, 0.33, 0.67, 0.83]){ ring(t, RR + 0.0035, 0.016, leath); }
  for(const t of [0.17, 0.33]){ const p = rc.getPointAt(t); A(rbox(0.008, 0.022, 0.026, 0.002), metal, p.x + RR + 0.003, p.y, p.z, CH); }
  { const seam = []; for(let i=0;i<=30;i++){ const t = 0.03 + i/30*0.94, p = rc.getPointAt(t), o = p.clone().sub(V(0,0.05,0)); o.sub(rc.getTangentAt(t).multiplyScalar(o.dot(rc.getTangentAt(t)))).normalize(); seam.push(p.addScaledVector(o, RR*0.98)); } A(tube(seam, 0.004, 60, 5), coatD, 0, 0, 0, CH); }
  // the two ends lashed together at the right hip
  { const a = rc.getPointAt(0.03), b = rc.getPointAt(0.97), m = a.clone().add(b).multiplyScalar(0.5);
    for(const dy of [-0.012, 0.012]){ const pts = []; for(let i=0;i<20;i++){ const u = i/20*Math.PI*2; const c = Math.cos(u); pts.push(V(m.x + Math.sign(c)*Math.min(1, Math.abs(c)*3)*0.5*Math.abs(a.x-b.x) + (RR + 0.001)*c, m.y + dy, m.z + (RR + 0.003)*Math.sin(u))); } A(tube(pts, 0.006, 40, 6, true), leath, 0, 0, 0, CH); }
    A(rbox(0.026, 0.040, 0.010, 0.003), metal, m.x, m.y, m.z + RR + 0.010, CH); }
  // round canvas drum pouch on the left hip
  { const g = onWaist(-112, 0.015, 0.040);
    const c = A(lathe([[0,-0.034],[0.080,-0.034],[0.086,-0.028],[0.086,0.028],[0.080,0.034],[0,0.034]], 26), web, 0, 0, 0, g); c.rotation.z = Math.PI/2;
    for(const x of [-0.026, 0.026]) A(new THREE.TorusGeometry(0.0865, 0.0025, 4, 26), webD, x, 0, 0, g).rotation.y = Math.PI/2;
    A(new THREE.CylinderGeometry(0.0895, 0.0895, 0.074, 20, 1, false, Math.PI*0.10, Math.PI*0.80), webD, 0, 0, 0, g).rotation.set(0, 0, Math.PI/2);
    A(rbox(0.006, 0.070, 0.022, 0.002), leath, 0.037, 0.035, 0, g); A(rbox(0.006, 0.012, 0.012, 0.002), metal, 0.041, 0.005, 0, g);
    for(const z of [-0.04, 0.04]) A(rbox(0.010, 0.085, 0.020, 0.002), webD, -0.030, 0.070, z, g); }
  // canteen in a cloth cover, back left
  { const g = onWaist(-158, 0.0, 0.040);
    A(ell(0.036, 0.078, 0.056, 16, 12), patch, 0, 0, 0, g); add(C(0.013, 0.03, 12), metal, 0, 0.083, 0, g); add(C(0.016, 0.016, 12), leathD, 0, 0.102, 0, g);
    A(rbox(0.010, 0.10, 0.024, 0.002), webD, -0.028, 0.050, 0, g); A(rbox(0.004, 0.004, 0.100, 0.001), webD, 0.034, 0.03, 0, g); }
  // small spade in its canvas cover, back right (handle down)
  { const g = onWaist(160, 0.0, 0.026);
    A(rbox(0.022, 0.150, 0.130, 0.006), web, 0, 0.005, 0, g); A(rbox(0.026, 0.035, 0.134, 0.004), webD, 0, 0.066, 0, g);
    A(rbox(0.006, 0.09, 0.016, 0.002), leath, 0.013, 0.035, 0, g); A(rbox(0.007, 0.012, 0.018, 0.002), metal, 0.015, 0.0, 0, g);
    rod(g, V(0.002, -0.06, 0), V(0.012, -0.225, 0), 0.0125, wood, 10); add(new THREE.SphereGeometry(0.018, 12, 8), wood, 0.012, -0.232, 0, g); rod(g, V(0.001, -0.072, 0), V(0.0035, -0.100, 0), 0.016, metal, 10);
    A(rbox(0.012, 0.05, 0.05, 0.002), webD, -0.012, 0.085, 0, g); }
  // grenade pouch and a sheath knife on the left front
  { const g = onWaist(-62, 0.025, 0.030); A(rbox(0.050, 0.095, 0.105, 0.008), web, 0, 0, 0, g); A(rbox(0.056, 0.036, 0.110, 0.006), webD, 0, 0.034, 0, g);
    for(const z of [-0.026, 0.026]){ A(rbox(0.005, 0.036, 0.012, 0.0015), leath, 0.028, 0.012, z, g); add(C(0.004, 0.004, 8), metal, 0.031, 0.0, z, g).rotation.z = Math.PI/2; }
    const k = onWaist(-28, 0.03, 0.020); k.rotation.x = 0.35; A(rbox(0.016, 0.150, 0.034, 0.005), leathD, 0, -0.045, 0, k); A(rbox(0.018, 0.012, 0.038, 0.002), metal, 0, 0.026, 0, k); rod(k, V(0,0.030,0), V(0,0.120,0), 0.011, woodD, 10); A(rbox(0.010, 0.006, 0.05, 0.002), metal, 0, 0.034, 0, k); }
  // wear and stitching: hobnails, belt holes, darned patches, spoon in the boot, drum rivets
  for(const p of ['l_','r_']){ const FT = J[p+'foot'], TO = J[p+'toes'];
    for(const [x,z] of [[-0.062,0],[-0.045,0.028],[-0.045,-0.028],[-0.015,0.03],[-0.015,-0.03],[0.075,0.032],[0.075,-0.032],[0.075,0],[0.115,0.034],[0.115,-0.034],[0.115,0]]) add(C(0.0042, 0.003, 6), metal, x, -0.0945, z, FT);
    for(const [x,z] of [[0.02,0.034],[0.02,-0.034],[0.02,0],[0.055,0.028],[0.055,-0.028],[0.082,0]]) add(C(0.0042, 0.003, 6), metal, x, -0.0262, z, TO); }
  { const SH = J.l_shin; rod(SH, V(0.020, -0.155, -0.066), V(0.024, -0.075, -0.082), 0.0035, metal, 6); A(ell(0.013, 0.019, 0.004, 12, 8), metal, 0.026, -0.060, -0.085, SH).rotation.x = 0.2; }
  for(let i=0;i<4;i++) add(C(0.0028, 0.003, 6), hole, 0.1612 - i*i*0.0016, 0, 0.062 + i*0.022, SP).rotation.z = Math.PI/2;
  for(const [par, x, y, z, ry, w, h] of [[J.l_forearm, 0.018, -0.09, -0.058, Math.PI/2 - 0.3, 0.050, 0.055],[J.r_upperarm, 0.036, -0.10, 0.066, -1.05, 0.055, 0.060]]){ const g = new THREE.Group(); par.add(g); g.position.set(x, y, z); g.rotation.y = ry;
    A(rbox(0.010, h, w, 0.004), patch, 0, 0, 0, g); for(const k of [-1,1]) for(let i=0;i<4;i++){ A(rbox(0.012, 0.009, 0.0025, 0.0008), leathD, 0, (i-1.5)*h/4, k*w*0.46, g); A(rbox(0.012, 0.0025, 0.009, 0.0008), leathD, 0, k*h*0.46, (i-1.5)*w/4, g); } }
  for(let i=0;i<10;i++){ const a = i/10*Math.PI*2; add(C(0.0032, 0.004, 6), metal, 0.2945, -0.106 + 0.069*Math.sin(a), 0.069*Math.cos(a), R).rotation.z = Math.PI/2; }
  // canvas sling hanging in a curve under the weapon's left side
  A(tube([V(0.300,-0.014,-0.036), V(0.20,-0.055,-0.050), V(0.06,-0.125,-0.040), V(-0.10,-0.140,-0.034), V(-0.235,-0.062,-0.030)], 0.0055, 30, 6).scale(1, 1, 1), web, 0, 0, 0, R);

  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
