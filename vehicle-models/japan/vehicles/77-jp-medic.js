// JGSDF combat medic: kneeling on the right knee over an open aid bag, both hands on a pressure dressing, Type 20
// rifle slung muzzle-down across the back. Skeleton, pose and grip are those of the US combat medic.
// Axes: +X front, +Y up, +Z the medic's right. The slung rifle hangs from the chest through the 'rifle' joint.
(function(){
const D = Math.PI / 180;
const LUA = 0.30, LFA = 0.26, LTH = 0.425, LSH = 0.40;       // upper arm, forearm, thigh, shin (m)
// finger: [x on hand, knuckle y, proximal length, distal length, radius]
const KNEE_Y = 0.1035, ANK_Y = 0.187;                       // kneeling leg: knee and ankle joint heights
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
  // attitude: right knee down, left foot planted, back bent over the work, eyes on the hands
  J.hips.position.set(0, 0.565, 0);
  J.hips.rotation.set(0, 0, -7*D);
  J.spine.rotation.set(0, 2*D, -8*D);
  J.chest.rotation.set(0, 2*D, -7*D);
  J.neck.rotation.set(0, 0, -8*D);
  J.head.rotation.set(0, 6*D, -13*D);
  J.l_clavicle.rotation.set(0, -10*D, 0);
  J.r_clavicle.rotation.set(0, 10*D, 0);
  // left leg: sole flat; right leg: knee pad on the ground, toes tucked under
  ik2(J.l_thigh, J.l_shin, V(0.37, 0.098, -0.165), V(0.4, 1, -0.16), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 9*D, 0));
  const hipR = new THREE.Vector3(); J.r_thigh.getWorldPosition(hipR);
  const KN = V(0, KNEE_Y, 0.165); KN.x = hipR.x + Math.sqrt(LTH*LTH - Math.pow(hipR.y-KN.y, 2) - Math.pow(hipR.z-KN.z, 2));
  const AY = ANK_Y, back = Math.sqrt(LSH*LSH - (AY-KN.y)*(AY-KN.y)), yaw = 6*D;
  ik2(J.r_thigh, J.r_shin, V(KN.x - back*Math.cos(yaw), AY, KN.z + back*Math.sin(yaw)), KN.clone().sub(hipR), LTH, LSH, -1);
  setWQ(J.r_foot, qEuler(0, yaw, -58*D, 'YZX')); J.r_toes.rotation.set(0, 0, 58*D);
  root.updateMatrixWorld(true);
  // the dressing: a frame both hands hang from (x along the pad's face normal, y up, z to her right)
  const PQ = qEuler(0, 0, -34*D), PC = V(0.475, 0.80, 0.02);
  const pad = joint('dressing', 'r_hand', 0, 0, 0);
  const PW = new THREE.Matrix4().compose(PC, PQ, V(1,1,1));
  // fingers run forward past the ends of the pad and hook over its far face, thumbs across the near face
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [70, 26], middle: [74, 24], ring: [76, 26], pinky: [80, 24]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*58*D, 0, 20*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*22*D, 0, 0);
    // hand frame in pad coordinates: hand X = pad up, hand Y = back towards her, wrist behind the pad
    const m = new THREE.Matrix4().makeBasis(V(0,1,0), V(-1,0,0), V(0,0,1));
    m.multiply(new THREE.Matrix4().makeRotationX(-s*14*D));
    m.setPosition(V(-0.066, 0.0, s*0.088));
    const W = PW.clone().multiply(m); W.decompose(rp, rq, sc);
    ik2(J[p+'upperarm'], J[p+'forearm'], rp, V(-0.35, -0.75, 1.0*s), LUA, LFA, 1);   // elbows out, clear of the ribs
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true);
  }
  const loc = J.r_hand.matrixWorld.clone().invert().multiply(PW);
  loc.decompose(pad.position, pad.quaternion, sc);
  // carbine: flat across the back, butt behind the right shoulder, muzzle down at the left hip
  const rifle = joint('rifle', 'chest', 0, 0, 0);
  const X = V(0.0, -0.80, -0.60).normalize(), Z = V(1, 0, 0), Y = new THREE.Vector3().crossVectors(Z, X);
  rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  rifle.position.copy(V(-0.243, 0.045, 0.0)).addScaledVector(X, -0.10);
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
  id:'jp-medic', name:'JGSDF Combat Medic', nation:'Japan',
  role:'Combat medic: treats casualties from an open aid bag, Howa Type 20 slung',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const LOOK = {skin:0xdcb591, skinD:0xb68868, glasses:false, gaiter:false};

  // ######################################################################################
  // ##  JGSDF SHARED KIT  --  copy this whole block (down to "END OF JGSDF SHARED KIT") into ##
  // ##  every JGSDF soldier. Needs from above: K destructured, J = rig(), LOOK = {...}.    ##
  // ##  Call: plaUniform(); plaVest(); plaHead(); plaHelmet(); plaArms(); plaLegsBoots();  ##
  // ##  plaBelt(); plaCanteen(); are extra. Names stay pla* so a Chinese role file runs.   ##
  // ##  then role gear + weapon, then plaBulk(BULK), plaSling(...), plaGround().           ##
  // ######################################################################################

  // ---------- JGSDF materials: Type 3 "jietai" flecked cloth, vest cloth, webbing, boots, gloves ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // small soft-shaped flecks thrown in clusters on a green ground; drawn nine times so the tile has no seam
  function jietai(seed, pal, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    g.fillStyle = pal[0]; g.fillRect(0, 0, n, n);
    const fleck = (x, y, a, b, t) => { for(const ox of [-n, 0, n]) for(const oy of [-n, 0, n]){ if(x+ox < -14 || x+ox > n+14 || y+oy < -14 || y+oy > n+14) continue;
      g.beginPath(); g.ellipse(x+ox, y+oy, a, b, t, 0, 6.2832); g.fill(); } };
    //                    colour, clusters, flecks each, spread, fleck size
    for(const [c, cl, per, sp, sz] of [[1, 46, 12, 17, 6.4], [2, 34, 9, 14, 5.6], [1, 26, 5, 14, 4], [4, 30, 5, 12, 3.6], [3, 25, 6, 11, 4.4], [0, 22, 4, 12, 3.2]]){
      g.fillStyle = pal[c];
      for(let i=0;i<cl;i++){ const x = r()*n, y = r()*n, lean = r()*3.14;
        for(let j=0;j<per;j++){ const a = r()*6.283, d = Math.sqrt(r())*sp, q = sz*(0.45 + 0.75*r());
          fleck(x + Math.cos(a)*d*1.35, y + Math.sin(a)*d*0.85, q, q*(0.5 + 0.4*r()), lean + (r()-0.5)*1.6); } } }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding;
    const mt = M(0xffffff, {map:t, vertexColors:true, flatShading:false, roughness:0.97, metalness:0}); mt.userData.ao = true; mt.userData.preview = [preview]; return mt;
  }
  //                       mid green  dark green  red-brown  black     light green
  const uni   = jietai(5,  ['#87936c', '#56674c', '#735f48', '#30322b', '#a8ae8a'], '#6d7a55');
  const cover = jietai(9,  ['#838f69', '#53644a', '#6f5b45', '#2e3029', '#a4aa86'], '#69764f');
  const coy   = jietai(14, ['#77835f', '#4c5b42', '#66533f', '#2a2c26', '#949a78'], '#5f6b48');     // vest and pouch cloth, a shade darker
  const coyD = paint(0x596346, sm({roughness:0.95})), web = paint(0x535d3f, sm({roughness:0.95})), od = paint(0x566044, sm({roughness:0.95}));
  const tanM = paint(0x8f9070, sm()), fde = paint(0x53564c, sm());
  const skin = paint(LOOK.skin || 0xcf9f78, sm({roughness:0.78})), skinD = paint(LOOK.skinD || 0xa67655, sm()), brow = M(0x1b1613, sm()), lip = paint(0xb0705a, sm());
  skin.color.copy(K.raw(LOOK.skin || 0xd9ae88)); skinD.color.copy(K.raw(LOOK.skinD || 0xb07f5e)); lip.color.copy(K.raw(0xb0745f));   // true skin tone: the viewer's paint grading turns it too dark
  const eyeW = M(0xd8d0c2, sm({roughness:0.45})), eyeB = M(0x1d1612, sm({roughness:0.3}));
  const glove = paint(0x3b3e37, sm()), gloveD = paint(0x282a26, sm());
  const bootM = paint(0x3c3028, sm({roughness:0.8})), bootD = paint(0x2d2520, sm({roughness:0.8})), sole = M(0x201d1a, sm()), lace = M(0x2a2520, sm());
  const blk = M(0x2a2b2c, sm({roughness:0.6})), gun = M(0x383b3d, sm({roughness:0.5})), gunD = M(0x242628, sm({roughness:0.6}));
  const rub = M(0x1d1d1d, sm()), metal = M(0x5a5d5f, sm({roughness:0.4})), glassM = M(0x3a5e6c, sm({roughness:0.15})), lensM = M(0x2b3439, {roughness:0.15, side:THREE.DoubleSide, flatShading:false});
  const team = mats.team;
  const isCamo = m => m === uni || m === cover || m === coy;

  // ---------- geometry helpers ----------
  // block-project the cloth pattern triangle by triangle, so the squares never smear on curved cloth
  function cuv(g, sc=2.8){
    if(!g.attributes.normal) g.computeVertexNormals(); if(g.index) g = g.toNonIndexed();
    const p = g.attributes.position, uv = new Float32Array(p.count*2), a = V(0,0,0), b = V(0,0,0), c = V(0,0,0);
    for(let i=0;i<p.count;i+=3){ a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i+1).sub(a); c.fromBufferAttribute(p, i+2).sub(a); b.cross(c);
      const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z);
      for(let k=i;k<i+3;k++){ const x = p.getX(k), y = p.getY(k), z = p.getZ(k), top = ay >= ax && ay >= az;
        uv[k*2] = (top || ax < az ? x : z)*sc + 0.37; uv[k*2+1] = (top ? z : y)*sc + 0.11; } }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const A = (geo, mat, x, y, z, parent) => { if(isCamo(mat)) geo = cuv(geo); return add(geo, mat, x, y, z, parent); };
  const plateC = (pts, y0, y1, mat, parent, bev) => { const m = plate(pts, y0, y1, mat, parent, bev); if(isCamo(mat)) m.geometry = cuv(m.geometry); return m; };   // plate() with the cloth pattern at true size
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
  // soft cloth fold: a low ridge wrapped part of the way round a limb. ang as in onLimb, tilt lifts one end
  function fold(parent, s, ang, y, r, sweep, tilt, mat=uni, t=0.0055){ const pts = [];
    for(let i=0;i<=8;i++){ const u = i/4 - 1, a = (ang + u*sweep)*D, k = r - 0.004*u*u; pts.push(V(Math.sin(a)*k, y + tilt*u, s*Math.cos(a)*k*0.95)); }
    return A(tube(pts, t, 14, 5), mat, 0, 0, 0, parent); }

  // =====================================================================
  // JGSDF UNIFORM: trunk (trousers seat, blouse, stand collar)
  // =====================================================================
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;
  function plaUniform(){
    A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
    A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
    A(lathe([[0.168,-0.078],[0.184,-0.07],[0.186,-0.05],[0.178,0.0],[0.168,0.05],[0.162,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // blouse skirt
    A(lathe([[0.18,-0.082],[0.19,-0.078],[0.19,-0.064],[0.186,-0.06]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // hem
    // front placket + buttons, side vents
    A(rbox(0.008, 0.13, 0.03, 0.003), uni, 0.128, -0.01, 0.006, H).rotation.y = 0;
    for(const y of [-0.05, 0.01]) add(C(0.006, 0.004, 10), blk, 0.133, y, 0.006, H).rotation.z = Math.PI/2;
    for(const s of [-1,1]) A(rbox(0.05, 0.004, 0.004, 0.0015), uni, -0.005, -0.06, 0.182*s, H);

    A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
    A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
    add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
    A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
    // collar (stand-up, open at front)
    A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
    // blouse creases at the waist and lower back
    for(const [th, y, w, tl] of [[40, 0.03, 24, 0.012], [-46, 0.022, 22, -0.012], [128, 0.036, 26, -0.01], [-122, 0.02, 26, 0.012], [176, 0.05, 20, 0.006]]){ const pts = [];
      for(let i=0;i<=8;i++){ const u = i/4 - 1, [x, z] = ellPt(0.119, 0.171, th + u*w); pts.push(V(x - 0.004, y + tl*u, z)); } A(tube(pts, 0.0055, 14, 5), uni, 0, 0, 0, H); }
    // trouser belt just showing, small radio cable clip
    A(lathe([[0.166,0.062],[0.176,0.066],[0.176,0.094],[0.166,0.098]], 24).scale(0.7, 1, 1), od, -0.004, -0.004, 0, H);
    A(rbox(0.01, 0.036, 0.05, 0.003), blk, 0.122, 0.076, 0, H);
  }

  // =====================================================================
  // JGSDF VEST: full-cut camouflaged body armour with overlapping front flap, low collar and shoulder pads
  // =====================================================================
  const FA = [0.116, 0.176], FO = [0.148, 0.189], BA = [0.116, 0.176], BO = [0.144, 0.187], SD0 = [0.126, 0.188];   // inner/outer ellipses: front, back, side
  function plaVest(){
    plateC(crescent(FA[0], FA[1], FO[0], FO[1], -56, 56, 16), -0.135, 0.12, coy, CH, 0.009);
    plateC(crescent(FA[0], FA[1], FO[0]-0.004, FO[1]-0.002, -42, 42, 12), 0.112, 0.172, coy, CH, 0.009);
    plateC(crescent(FA[0]-0.01, FA[1]-0.01, FO[0]-0.012, FO[1]-0.012, -34, 34, 12), 0.166, 0.21, coy, CH, 0.009);
    plateC(crescent(BA[0], BA[1], BO[0], BO[1], 122, 238, 16), -0.135, 0.165, coy, CH, 0.009);
    plateC(crescent(BA[0]-0.008, BA[1], BO[0]-0.008, BO[1]-0.004, 140, 220, 12), 0.158, 0.222, coy, CH, 0.009);
    plateC(crescent(FO[0]-0.004, FO[1], FO[0]+0.0045, FO[1]+0.004, -2, 22, 6), -0.128, 0.165, coy, CH, 0.002);      // overlapping front flap
    plateC(crescent(FO[0]-0.003, FO[1], FO[0]+0.0055, FO[1]+0.005, -4, -2, 2), -0.126, 0.163, coyD, CH, 0.0005);    // its bound edge
    for(const [e, t0, t1] of [[FO, -54, 54], [BO, 124, 236]]) plateC(crescent(e[0]-0.004, e[1], e[0]+0.003, e[1]+0.003, t0, t1, 14), -0.137, -0.129, coyD, CH, 0.001);   // hem binding
    for(const s of [-1,1]){
      const t0 = s > 0 ? 50 : -130, t1 = s > 0 ? 130 : -50;
      plateC(crescent(0.112, 0.172, SD0[0], SD0[1], t0, t1, 14), -0.13, 0.052, coy, CH, 0.007);                   // side wrap
      plateC(crescent(0.124, 0.186, 0.1285, 0.1905, t0-4, t1+4, 14), -0.022, 0.008, web, CH, 0.002);              // side strap
      onEll(A(rbox(0.008, 0.038, 0.026, 0.003), blk, 0, 0, 0, CH), SD0[0], SD0[1], s*58, -0.007, 0.006);         // its ladder buckle
      const st = A(new THREE.TorusGeometry(0.125, 0.012, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.03, 1, 2.5);
      const sp = A(ell(0.082, 0.017, 0.044, 16, 10), coy, -0.006, 0.279, 0.108*s, CH); sp.rotation.x = 0.2*s;     // broad shoulder pad
      A(rbox(0.014, 0.034, 0.05, 0.004), coyD, 0.124, 0.206, 0.1*s, CH).rotation.z = 0.4;                          // cloth strap tabs, no hard buckles
      A(rbox(0.014, 0.03, 0.05, 0.004), coyD, -0.124, 0.206, 0.1*s, CH).rotation.z = -0.4;
    }
    // low padded collar round the back and sides of the neck
    A(new THREE.LatheGeometry([[0.082,0.262],[0.1,0.262],[0.104,0.275],[0.103,0.3],[0.098,0.311],[0.09,0.313],[0.084,0.306],[0.082,0.262]].map(p => new THREE.Vector2(p[0], p[1])), 20, -218*D, 256*D).scale(0.98, 1, 1.02), coy, -0.006, 0, 0, CH);
    for(const y of [-0.108, -0.076, -0.044, 0.045, 0.077]) plateC(crescent(FO[0]-0.004, FO[1], FO[0]+0.0015, FO[1]+0.002, -50, -5, 10), y, y+0.013, coyD, CH, 0.0012);
    for(const y of [-0.108, -0.076, -0.044, 0.045, 0.077]) plateC(crescent(FO[0]-0.004, FO[1], FO[0]+0.0055, FO[1]+0.005, -1, 50, 10), y, y+0.013, coyD, CH, 0.0012);
    for(const y of [-0.108, -0.074, -0.04, 0.05, 0.084]) plateC(crescent(BO[0]-0.004, BO[1], BO[0]+0.0015, BO[1]+0.002, 128, 232, 16), y, y+0.013, coyD, CH, 0.0012);
    const dh = A(new THREE.TorusGeometry(0.03, 0.005, 6, 14, Math.PI), web, -0.142, 0.212, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.1, 1.3);
    onEll(A(rbox(0.004, 0.022, 0.06, 0.002), tanM, 0, 0, 0, CH), FO[0], FO[1], -24, 0.128, 0.0);                    // blank name tape field
  }
  // closed cloth pouch: rounded body, deep camouflaged flap with bound edge, two press studs. e = [ax, az]
  function plaPouch(P, e, th, y, h, w, d, mat=coy){
    onEll(A(rbox(d, h, w, 0.012), mat, 0, 0, 0, P), e[0], e[1], th, y, d*0.42);
    onEll(A(rbox(d+0.007, h*0.44, w+0.006, 0.01), cover, 0, 0, 0, P), e[0], e[1], th, y + h*0.31, d*0.42 + 0.002);
    onEll(A(rbox(d*0.6, 0.006, w+0.007, 0.002), coyD, 0, 0, 0, P), e[0], e[1], th, y + h*0.1, d*0.66 + 0.002);
    for(const k of [-1,1]){ const q = onEll(add(C(0.0052, 0.004, 8), blk, 0, 0, 0, P), e[0], e[1], th, y + h*0.17, d*0.92 + 0.0055);
      q.position.addScaledVector(V(0,0,1).applyAxisAngle(V(0,1,0), q.rotation.y), k*w*0.27); q.rotation.set(0, q.rotation.y, Math.PI/2, 'YXZ'); }
  }
  // double rifle magazine pouch: magazine tops just showing beside a narrow retaining flap
  function plaMagPouch(th, y, magM){
    onEll(A(rbox(0.044, 0.112, 0.076, 0.011), coy, 0, 0, 0, CH), FO[0], FO[1], th, y, 0.02);
    for(const o of [0.01, 0.031]) onEll(A(rbox(0.017, 0.03, 0.06, 0.004), magM, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.06, o);
    onEll(A(rbox(0.052, 0.012, 0.044, 0.004), cover, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.077, 0.021);
    onEll(A(rbox(0.007, 0.062, 0.044, 0.003), cover, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.048, 0.046);
    onEll(A(rbox(0.004, 0.01, 0.045, 0.0015), coyD, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.02, 0.0485);
    onEll(add(C(0.0052, 0.004, 8), blk, 0, 0, 0, CH), FO[0], FO[1], th, y + 0.032, 0.0505).rotateZ(Math.PI/2);
  }
  // equipment belt worn below the armour (JGSDF habit): padded belt, buckle, keepers. HB = its pouch ellipse on the hips
  const HB = [0.138, 0.194];
  function plaBelt(){
    A(lathe([[0.176,0.004],[0.19,0.009],[0.1925,0.03],[0.19,0.05],[0.176,0.055]], 24).scale(0.73, 1, 1), od, -0.004, 0, 0, H);
    A(rbox(0.014, 0.038, 0.058, 0.004), blk, 0.139, 0.03, 0, H); A(rbox(0.008, 0.022, 0.03, 0.003), gunD, 0.147, 0.03, 0, H);
    for(const th of [32, -32, 122, -122, 160, -160]) onEll(A(rbox(0.008, 0.056, 0.014, 0.002), web, 0, 0, 0, H), 0.137, 0.1935, th, 0.03, 0.002);
  }
  // one-litre canteen in a camouflaged cover on the belt
  function plaCanteen(th=150, y=-0.03){
    const c = onEll(A(rbox(0.066, 0.15, 0.11, 0.028), coy, 0, 0, 0, H), HB[0], HB[1], th, y, 0.03);
    onEll(add(C(0.017, 0.02, 14), blk, 0, 0, 0, H), HB[0], HB[1], th, y + 0.083, 0.03); onEll(add(C(0.021, 0.018, 14), od, 0, 0, 0, H), HB[0], HB[1], th, y + 0.096, 0.03);
    onEll(A(rbox(0.07, 0.012, 0.114, 0.005), coyD, 0, 0, 0, H), HB[0], HB[1], th, y + 0.034, 0.03); onEll(A(rbox(0.004, 0.06, 0.018, 0.0015), web, 0, 0, 0, H), HB[0], HB[1], th, y + 0.04, 0.0645);
    return c;
  }
  // squad radio in a cloth pouch high on the back of the armour, bent whip aerial, cable to a hand switch on the left strap
  function plaRadio(th=-136){
    const rd = onEll(A(rbox(0.044, 0.13, 0.07, 0.01), coy, 0, 0, 0, CH), SD0[0], SD0[1], th, 0.0, 0.026);
    const rg = new THREE.Group(); CH.add(rg); rg.position.copy(rd.position); rg.rotation.copy(rd.rotation);
    A(rbox(0.049, 0.02, 0.034, 0.005), cover, 0, 0.062, -0.01, rg); A(rbox(0.032, 0.03, 0.056, 0.005), gunD, 0, 0.07, 0, rg); add(C(0.007, 0.016, 10), blk, 0, 0.091, 0.017, rg);
    add(C(0.0068, 0.024, 8), blk, 0, 0.093, -0.017, rg); rod(rg, V(0, 0.102, -0.017), V(0.004, 0.2, -0.022), 0.0042, blk, 6, 0.0032); rod(rg, V(0.004, 0.199, -0.022), V(-0.03, 0.31, -0.036), 0.0032, blk, 6, 0.002);
    A(tube([V(-0.115, 0.09, -0.14), V(-0.11, 0.2, -0.118), V(-0.02, 0.297, -0.118), V(0.1, 0.25, -0.11), V(0.136, 0.17, -0.1)], 0.0035, 24, 5), blk, 0, 0, 0, CH);
    A(rbox(0.018, 0.05, 0.03, 0.006), blk, 0.147, 0.15, -0.1, CH); add(C(0.008, 0.005, 10), gunD, 0.157, 0.152, -0.1, CH).rotation.z = Math.PI/2;
  }

  // =====================================================================
  // JGSDF HEAD: neck, face. LOOK.glasses / LOOK.gaiter / LOOK.paint switch details
  // =====================================================================
  function plaHead(){
    A(lathe([[0,-0.04],[0.062,-0.035],[0.058,0.02],[0.056,0.07],[0.056,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
    if(LOOK.gaiter) A(lathe([[0.062,0.0],[0.071,0.008],[0.073,0.028],[0.067,0.04],[0.071,0.052],[0.069,0.068],[0.066,0.084],[0.055,0.09]], 20), od, 0.001, 0, 0, NK);
    // skull, jaw and chin ellipsoids blended into one skin, then nose, sockets, brow, cheeks and mouth pushed out of it
    const EL = [[0.006,0.088,0.096,0.112,0.0765], [0.022,0.036,0.071,0.073,0.0635], [0.066,0.0,0.028,0.021,0.03]], K1 = 170;
    const G = (y, z, y0, z0, sy, sz) => Math.exp(-Math.pow((y-y0)/sy, 2) - Math.pow((z-z0)/sz, 2)), st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
    const relief = (y, z) => { const q = Math.abs(z), t = st(0.092, 0.05, y), nose = (0.002 + 0.0165*t)*st(0.036, 0.0465, y)*st(0.108, 0.088, y)*Math.exp(-Math.pow(z/(0.0072 + 0.0045*t), 2));
      return nose + 0.0065*G(y, q, 0.0455, 0.0125, 0.0055, 0.0058) - 0.0085*G(y, q, 0.0785, 0.0315, 0.0095, 0.014) + 0.003*G(y, q, 0.099, 0.03, 0.008, 0.02) + 0.0035*G(y, q, 0.058, 0.043, 0.014, 0.015)
        + 0.0055*G(y, z, 0.018, 0, 0.014, 0.022) - 0.002*G(y, z, 0.0055, 0, 0.004, 0.016) - 0.0016*G(y, q, 0.036, 0.027, 0.012, 0.006); };
    const o = V(0.012, 0.055, 0), g = new THREE.SphereGeometry(1, 56, 52), P = g.attributes.position;
    for(let i=0;i<=52;i++) for(let j=0;j<=56;j++){                              // rows and columns crowd towards the face
      const v = 1 - i/26, u = j/28 - 1, e = Math.sign(v)*Math.pow(Math.abs(v), 1.45)*Math.PI/2, a = Math.sign(u)*Math.pow(Math.abs(u), 1.6)*Math.PI;
      const d = [Math.cos(e)*Math.cos(a), Math.sin(e), -Math.cos(e)*Math.sin(a)*-1]; let sum = 0;
      for(const [cx, cy, rx, ry, rz] of EL){ const p = [(o.x-cx)/rx, (o.y-cy)/ry, 0], q = [d[0]/rx, d[1]/ry, d[2]/rz], aa = q[0]*q[0]+q[1]*q[1]+q[2]*q[2], bb = p[0]*q[0]+p[1]*q[1], cc = p[0]*p[0]+p[1]*p[1]-1, ds = bb*bb - aa*cc; if(ds > 0){ const r = (-bb + Math.sqrt(ds))/aa; if(r > 0) sum += Math.exp(K1*r); } }
      const r = Math.log(sum)/K1, x = o.x + d[0]*r, y = o.y + d[1]*r, z = o.z + d[2]*r; P.setXYZ(i*57 + j, x + relief(y, z)*st(0.03, 0.065, x), y, z); }
    { const ix = g.index.array, A0 = V(0,0,0).fromBufferAttribute(P, 26*57 + 28), B0 = V(0,0,0).fromBufferAttribute(P, 26*57 + 29), C0 = V(0,0,0).fromBufferAttribute(P, 27*57 + 28);
      const out = new THREE.Vector3().crossVectors(C0.sub(A0), B0.sub(A0)).x > 0; if(!out) for(let i=0;i<ix.length;i+=3){ const t = ix[i+1]; ix[i+1] = ix[i+2]; ix[i+2] = t; } }
    g.computeVertexNormals(); A(g, skin, 0, 0, 0, HD);
    const fx = (y, z) => { let m = 0; for(const [cx, cy, rx, ry, rz] of EL){ const k = 1 - Math.pow((y-cy)/ry, 2) - Math.pow(z/rz, 2); if(k > 0) m = Math.max(m, cx + rx*Math.sqrt(k)); } return m + relief(y, z); };   // face surface
    A(ell(0.0042, 0.0036, 0.019, 12, 8), lip, fx(0.0235, 0) - 0.0014, 0.0235, 0, HD); A(ell(0.005, 0.0044, 0.0165, 12, 8), lip, fx(0.0155, 0) - 0.0018, 0.0155, 0, HD);
    A(ell(0.0022, 0.0011, 0.0195, 10, 6), skinD, fx(0.0195, 0) + 0.0005, 0.0195, 0, HD);
    A(new THREE.SphereGeometry(1, 20, 12, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.099, 0.114, 0.079), brow, 0.004, 0.088, 0, HD);   // cropped black hair
    for(const s of [-1,1]){
      A(ell(0.016, 0.029, 0.0085, 10, 8), skin, -0.006, 0.072, 0.078*s, HD);           // ears
      A(ell(0.0085, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.085*s, HD);
      const ex = fx(0.0785, 0.0315); for(const [dx, dy, a, b, c, m] of [[-0.0035, 0, 0.0068, 0.0052, 0.0125, eyeW], [0.0005, 0, 0.0036, 0.0049, 0.0052, eyeB], [-0.002, 0.0052, 0.0072, 0.0036, 0.015, skin], [-0.0024, -0.0056, 0.0066, 0.003, 0.0138, skin], [0.0022, 0.0031, 0.003, 0.0011, 0.0128, brow]]){
        const q = A(ell(a, b, c, 12, 8), m, ex + dx, 0.0785 + dy, 0.0315*s, HD); q.rotation.set(-0.06*s, 0.28*s*-1, 0); }      // eye white, iris, lids, lash line
      const bp = []; for(let i=0;i<=6;i++){ const u = i/6, z = 0.0135 + 0.034*u, y = 0.0965 + 0.0042*Math.sin(u*2.5); bp.push(V(fx(y, z) + 0.0002, y, z*s)); } A(tube(bp, 0.0023, 12, 5), brow, 0, 0, 0, HD);
      if(LOOK.paint) for(const [y, w, m] of [[0.056, 0.0045, od], [0.034, 0.0036, gloveD]]){ const pts = []; for(let i=0;i<=5;i++){ const z = 0.02 + 0.032*i/5, yy = y - 0.006*i/5; pts.push(V(fx(yy, z) - w*0.6, yy, z*s)); } A(tube(pts, w, 10, 6), m, 0, 0, 0, HD); }
    }
    if(LOOK.glasses){
      for(const t0 of [34, 95]) add(new THREE.CylinderGeometry(0.111, 0.111, 0.032, 12, 1, true, t0*D, 51*D), lensM, 0.0, 0.08, 0, HD);
      add(new THREE.CylinderGeometry(0.1125, 0.1125, 0.005, 20, 1, true, Math.PI/2 - 58*D, 116*D), M(0x222222, {side:THREE.DoubleSide}), 0.0, 0.096, 0, HD);
      A(rbox(0.007, 0.012, 0.014, 0.003), blk, 0.111, 0.09, 0, HD);
      for(const s of [-1,1]) strap(HD, V(0.112*Math.cos(57*D), 0.093, 0.112*Math.sin(57*D)*s), V(-0.012, 0.09, 0.083*s), 0.006, 0.003, blk, V(0, 0, s));
    }
  }

  // =====================================================================
  // JGSDF HELMET: Type 88 kai: deep one-piece shell, short brow, step down over bulged ears, cloth cover, rails, TEAM BAND
  // =====================================================================
  const hc = V(0.004, 0.108, 0), ha = 0.136, hb = 0.127, hcz = 0.114;
  const hst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const hAng = ph => Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph)));
  const thMax = ph => { const a = hAng(ph); return 1.47 + 0.47*hst(0.72, 1.32, a) - 0.13*hst(1.95, 2.7, a); };       // rim line: high brow, deep over the ears, slightly up at the nape
  function hpt(ph, th, k=1){ const a = hAng(ph), low = hst(1.0, 1.85, th), S = th < Math.PI/2 ? Math.sin(th) : 1 - 0.25*(1 - Math.sin(th));
    const ear = 0.085*Math.exp(-Math.pow((a-1.6)/0.42, 2))*low, brim = 0.075*hst(0.75, 0.1, a)*hst(1.2, 1.47, th), nape = 0.05*hst(2.2, 2.9, a)*low, q = S*(k + ear + brim + nape);
    return V(hc.x + ha*q*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*q*Math.sin(ph)); }
  const TB = ph => 1.06 + 0.05*Math.cos(ph);                                             // team band height round the helmet
  function plaHelmet(o={}){
    function shell(k, dth){
      const nP = 48, nT = 18, pos = [], idx = [];
      for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, p = hpt(ph, Math.max(i/nT*(thMax(ph)-dth), 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
      for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    add(shell(1, 0), M(0x4c5340, {side:THREE.DoubleSide, flatShading:false, roughness:0.85}), hc.x, hc.y, hc.z, HD);
    const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
    add(cuv(shell(1.014, 0.02)), cvM, hc.x, hc.y, hc.z, HD);
    const rim = []; for(let j=0;j<60;j++){ const ph = j/60*Math.PI*2; rim.push(hpt(ph, thMax(ph), 1.004)); }
    add(tube(rim, 0.0042, 84, 6, true), M(0x353a2c, sm()), 0, 0, 0, HD);
    const hem = []; for(let j=0;j<60;j++){ const ph = j/60*Math.PI*2; hem.push(hpt(ph, thMax(ph) - 0.12, 1.016)); }
    A(tube(hem, 0.0024, 84, 5, true), od, 0, 0, 0, HD);                                  // drawstring hem of the cover
    // TEAM BAND: flat cloth band round the helmet, open at the front mount
    const bp = [], n = 28; for(let j=0;j<=n;j++){ const ph = (20 + j*320/n)*D; bp.push(hpt(ph, TB(ph), 1.028)); }
    for(let j=0;j<n;j++) strap(HD, bp[j], bp[j+1], 0.025, 0.005, team, bp[j].clone().add(bp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    // cover: cross seams over the crown and short foliage loops
    for(const p0 of [0.62, -0.62]){ const a0 = []; for(let i=0;i<=14;i++){ const u = i/14*2 - 1; a0.push(hpt(u < 0 ? p0 : p0 + Math.PI, Math.max(Math.abs(u)*1.4, 0.001), 1.015)); } A(tube(a0, 0.0019, 28, 4), od, 0, 0, 0, HD); }
    for(const [ph, th] of [[0.6, 0.72], [-0.6, 0.72], [1.7, 0.7], [-1.7, 0.7], [2.6, 0.72], [-2.6, 0.72]]){ const a = hpt(ph - 0.11, th, 1.02), b = hpt(ph + 0.11, th, 1.02); strap(HD, a, b, 0.012, 0.004, coyD, a.clone().sub(hc)); }
    // narrow side rails with bolts, on top of the cover
    for(const s of [-1,1]){
      const rh = 1.36, rp = []; for(let j=0;j<=8;j++) rp.push(hpt(s*(58 + j*8)*D, rh, 1.032));
      for(let j=0;j<8;j++) strap(HD, rp[j], rp[j+1], 0.015, 0.008, blk, rp[j].clone().add(rp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
      for(const j of [1, 7]){ const p = hpt(s*(58 + j*8)*D, rh, 1.066), b = add(C(0.0042, 0.004, 8), metal, p.x, p.y, p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().sub(hc).normalize()); }
    }
    // small three-bolt night-vision bracket on the brow
    const sp = hpt(0, 1.13, 1.03), sg = new THREE.Group(); HD.add(sg); sg.position.copy(sp); sg.quaternion.setFromUnitVectors(V(1,0,0), sp.clone().sub(hc).normalize());
    A(rbox(0.009, 0.03, 0.036, 0.004), gunD, 0, 0, 0, sg); A(rbox(0.008, 0.012, 0.018, 0.002), blk, 0.006, -0.004, 0, sg); for(const z of [-0.012, 0.012]) add(C(0.0026, 0.004, 6), metal, 0.006, 0.009, z, sg).rotation.z = Math.PI/2;
    // four-point chin harness with cup
    for(const s of [-1,1]){
      const fr = hpt(s*66*D, thMax(s*66*D) - 0.03, 0.93), bk = hpt(s*126*D, thMax(s*126*D) - 0.03, 0.95), jn = V(0.022, 0.022, 0.072*s), ch = V(0.062, -0.022, 0.034*s);
      strap(HD, fr, jn, 0.012, 0.003, od, V(0.2, 0, s)); strap(HD, bk, jn, 0.012, 0.003, od, V(-0.2, 0, s)); strap(HD, jn, ch, 0.012, 0.003, od, V(0.3, -0.6, s));
      A(rbox(0.012, 0.016, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
    }
    A(ell(0.022, 0.011, 0.032, 12, 8), od, 0.071, -0.021, 0, HD);
    // earpiece under the ear bulge, thin boom microphone on the left
    if(!o.noHeadset){
      add(ell(0.02, 0.024, 0.011, 12, 8), blk, -0.002, 0.05, -0.086, HD);
      A(tube([V(0.012, 0.04, -0.09), V(0.05, 0.018, -0.082), V(0.092, 0.01, -0.044)], 0.0024, 14, 5), blk, 0, 0, 0, HD); add(ell(0.0075, 0.006, 0.0095, 8, 6), blk, 0.094, 0.01, -0.04, HD);
    }
  }
  // dust goggles pushed up on the helmet brow (optional)
  function plaGoggles(){ const gp = [], up = [], dn = []; for(let j=0;j<=8;j++){ const ph = (-44 + j*11)*D; gp.push(hpt(ph, 1.3, 1.07)); up.push(hpt(ph, 1.15, 1.06)); dn.push(hpt(ph, 1.45, 1.07)); }
    for(let j=0;j<8;j++) strap(HD, gp[j], gp[j+1], 0.036, 0.016, lensM, gp[j].clone().add(gp[j+1]).multiplyScalar(0.5).sub(hc), 0.004);
    add(tube(up, 0.0065, 20, 6), rub, 0, 0, 0, HD); add(tube(dn, 0.0065, 20, 6), rub, 0, 0, 0, HD);
    for(const s of [-1,1]){ const e = hpt(s*46*D, 1.3, 1.055); add(ell(0.012, 0.025, 0.011, 10, 8), rub, e.x, e.y, e.z, HD); } }

  // =====================================================================
  // JGSDF ARMS: sleeves, TEAM ARM BANDS, dark gloves
  // =====================================================================
  function plaArms(){
    for(const s of [-1,1]){
      const p = s > 0 ? 'r_' : 'l_';
      const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
      A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
      // upper arm
      A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
      A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
      const pk = onLimb(A(rbox(0.012, 0.1, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
      onLimb(A(rbox(0.016, 0.03, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.065, 0.057);       // flap
      onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.07, 0.066);       // flap tab
      for(const a of [24, 32]) onLimb(A(rbox(0.008, 0.05, 0.012, 0.003), uni, 0, 0, 0, UA), s, a, -0.135, 0.063); // pen slots
      onLimb(A(new THREE.CylinderGeometry(0.0580, 0.0575, 0.046, 20, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
      onLimb(A(ell(0.014, 0.062, 0.038, 12, 8), coyD, 0, 0, 0, UA), s, -90, -0.262, 0.041);   // padded elbow patch
      limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
      fold(UA, s, 95, -0.262, 0.0475, 62, 0.008); fold(UA, s, 100, -0.238, 0.0495, 55, -0.007); fold(UA, s, 20, -0.075, 0.0575, 60, 0.012);   // sleeve creases
      // forearm
      fold(FAr, s, 95, -0.03, 0.0465, 60, -0.008); fold(FAr, s, 30, -0.205, 0.041, 90, 0.006);
      A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
      A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), uni, 0, -0.238, 0, FAr);      // cuff
      onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.238, 0.041);   // cuff tab
      onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.238, 0.046).rotation.z = Math.PI/2;
      limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
      // gloved hand
      A(new THREE.CylinderGeometry(0.037, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA); // gauntlet
      A(rbox(0.024, 0.02, 0.008, 0.003), gloveD, 0, 0.012, 0.028*s, HA);               // velcro strap
      A(rbox(0.082, 0.095, 0.03, 0.012), glove, 0, -0.052, 0, HA);                       // palm
      A(rbox(0.066, 0.058, 0.008, 0.003), gloveD, 0, -0.05, 0.016*s, HA);               // back padding
      A(rbox(0.08, 0.018, 0.012, 0.004), gloveD, 0, -0.088, 0.016*s, HA);               // knuckle guard
      A(rbox(0.06, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.016*s, HA);          // palm patch
      A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
      for(const f of Object.keys(FING)){
        const [, , l1, l2, r] = FING[f];
        A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
        A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
        A(rbox(r*1.6, l1*0.55, 0.004, 0.0015), gloveD, 0, -l1*0.5, r*0.85*s, J[p+f]);
      }
      A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
      A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);
      A(rbox(0.004, 0.018, 0.016, 0.0015), gloveD, 0, -0.016, 0.0105*s, J[p+'thumb2']);
    }
  }

  // =====================================================================
  // JGSDF LEGS and BOOTS: trousers, knee pads, black-brown boots
  // =====================================================================
  function plaLegsBoots(){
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
      // knee-pad upper strap (rides on the thigh) with buckle
      A(new THREE.CylinderGeometry(0.066, 0.064, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
      onLimb(A(rbox(0.008, 0.026, 0.02, 0.003), blk, 0, 0, 0, TH), s, 0, -0.375, 0.066);
      fold(TH, s, 100, -0.05, 0.0875, 50, 0.022); fold(TH, s, 85, -0.105, 0.0885, 55, 0.018); fold(TH, s, -90, -0.355, 0.066, 60, 0.008); fold(TH, s, -90, -0.325, 0.0705, 55, -0.008);   // trouser creases
      // shin with calf
      fold(SH, s, -90, -0.185, 0.0575, 80, 0.008); fold(SH, s, 60, -0.205, 0.0555, 80, -0.008);
      A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
      A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
      A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
      // knee pad
      A(ell(0.026, 0.078, 0.052, 14, 10), coyD, 0.05, -0.034, 0, SH);
      A(ell(0.02, 0.052, 0.038, 14, 10), blk, 0.063, -0.034, 0, SH);
      for(const y of [-0.056, -0.034, -0.012]) A(rbox(0.006, 0.006, 0.05, 0.002), gloveD, 0.0815 - Math.abs(y + 0.034)*0.12, y, 0, SH);
      A(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 16).scale(1, 1, 0.95), web, 0, -0.088, 0, SH);
      onLimb(A(rbox(0.008, 0.024, 0.02, 0.003), blk, 0, 0, 0, SH), s, 0, -0.088, 0.062);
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
      const insN = V(0.573, 0.819, 0), sd = Math.atan2(-0.07, 0.1);
      const tg = A(rbox(0.115, 0.006, 0.03, 0.002), bootD, 0.1 + insN.x*0.002, -0.015 + insN.y*0.002, 0, FT); tg.rotation.z = sd;   // tongue
      for(const t of [0.12, 0.38, 0.64, 0.88]){ const x = 0.05 + 0.1*t + insN.x*0.006, y = 0.02 - 0.07*t + insN.y*0.006;
        for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.042, 0.0012), lace, x, y, 0, FT); l.rotation.set(k*0.5, 0, sd, 'ZYX'); }
        for(const k of [-1,1]) add(C(0.0032, 0.006, 6), metal, x - insN.x*0.002, y - insN.y*0.002, 0.021*k, FT).rotation.x = Math.PI/2; }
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
  }

  // =====================================================================
  // JGSDF BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the grip
  // and skeleton are unchanged). Same step as the reference soldiers.
  // =====================================================================
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.36*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
  function plaBulk(BULK){
    const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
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
      if(b === J.chest){ const P = g.attributes.position; for(let i=0;i<P.count;i++) P.setZ(i, P.getZ(i)*shoulderK(P.getY(i))); P.needsUpdate = true; if(g.index) g.computeVertexNormals(); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.quaternion.identity(); m.scale.set(1,1,1);
      b.add(m);
    }
    root.updateMatrixWorld(true);
  }
  // =====================================================================
  // JGSDF SLING: body loop over left shoulder / under right arm (chest), short straps to the weapon at front and rear
  // =====================================================================
  function plaSling(sl0, chestK, R, front, rear){
    const sl = sl0.map(v => V(v.x*chestK[0], v.y, v.z*chestK[1]*shoulderK(v.y)));   // follow the bulked chest
    strapPath(CH, new THREE.CatmullRomCurve3(sl).getPoints(20), 0.028, 0.004, od, V(0, 0.12, 0));
    const ld = A(rbox(0.012, 0.03, 0.036, 0.003), blk, 0, 0, 0, CH); ld.position.copy(sl[0]).add(V(0.006, 0, 0)); ld.rotation.set(-0.45, 0, -0.55);
    root.updateMatrixWorld(true);
    const fL = toL(R, CH.localToWorld(sl[0].clone())), rL = toL(R, CH.localToWorld(sl[sl.length-1].clone()));
    for(const [p, q] of [[front, fL], [rear, rL]]){ strap(R, p, q, 0.026, 0.004, od, V(0, 0, -1), 0.012); A(rbox(0.02, 0.014, 0.014, 0.003), metal, p.x, p.y, p.z, R); }
  }
  // press anything that dips under the ground (knee, toes, sole edges) flat on to y = 0. Call last
  function plaGround(){ root.updateMatrixWorld(true); const bb = new THREE.Box3(), low = [];
    root.traverse(o => { if(o.isMesh){ o.geometry.computeBoundingBox(); if(bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).min.y < 0) low.push(o); } });
    for(const o of low){ const g = o.geometry.clone().applyMatrix4(o.matrixWorld), a = g.attributes.position;      // world-aligned copy, still a child of its bone
      for(let i=0;i<a.count;i++) if(a.getY(i) < 0) a.setY(i, 0);
      g.computeBoundingBox(); g.computeBoundingSphere(); o.geometry = g;
      new THREE.Matrix4().copy(o.parent.matrixWorld).invert().decompose(o.position, o.quaternion, o.scale); }
    root.updateMatrixWorld(true); }
  // ################################ END OF JGSDF SHARED KIT ################################

  plaUniform(); plaVest(); plaHead(); plaHelmet({noHeadset:true}); plaArms(); plaLegsBoots(); plaBelt();

  // =====================================================================
  // MEDIC GEAR: medical pouches with red pull tabs, tourniquet, shears, holster, flat plate on the back
  // =====================================================================
  const HZ = Math.PI/2, white = paint(0xd8d5c8, sm()), gauze = paint(0xcac4ae, sm()), orange = M(0xa8623a, sm()), redM = mats.red, foil = M(0x8d9490, sm({roughness:0.45}));
  const bagM = paint(0x5d6846, sm({roughness:0.95})), bagD = paint(0x4b5539, sm({roughness:0.95})), inner = paint(0x9a9678, sm()), greenP = paint(0x587052, sm());
  plaMagPouch(-30, -0.07, fde); plaPouch(CH, FO, -8, -0.066, 0.1, 0.066, 0.04);
  plaPouch(CH, FO, 21, -0.062, 0.12, 0.125, 0.05); onEll(A(rbox(0.007, 0.04, 0.018, 0.002), redM, 0, 0, 0, CH), FO[0], FO[1], 30, -0.045, 0.05);
  onEll(A(rbox(0.017, 0.03, 0.11, 0.005), blk, 0, 0, 0, CH), FO[0], FO[1], 16, 0.1, 0.011); onEll(add(C(0.0045, 0.07, 8), metal, 0, 0, 0, CH), FO[0], FO[1], 14, 0.1, 0.022).rotation.x = HZ;   // tourniquet
  onEll(A(rbox(0.013, 0.075, 0.03, 0.004), blk, 0, 0, 0, CH), FO[0], FO[1], -20, 0.075, 0.009); for(const k of [-1,1]) onEll(A(new THREE.TorusGeometry(0.0115, 0.0033, 6, 14), od, 0, 0, 0, CH), FO[0], FO[1], -20 + k*3.6, 0.122, 0.012).rotation.y += HZ;   // shears
  for(const th of [-64, 64]){ plaPouch(CH, SD0, th, -0.07, 0.105, 0.085, 0.046); onEll(A(rbox(0.006, 0.05, 0.018, 0.002), redM, 0, 0, 0, CH), SD0[0], SD0[1], th + 5, -0.08, 0.044); }
  onEll(A(rbox(0.02, 0.24, 0.21, 0.01), coy, 0, 0, 0, CH), BO[0], BO[1], 180, 0.02, 0.007); onEll(A(rbox(0.026, 0.07, 0.216, 0.008), cover, 0, 0, 0, CH), BO[0], BO[1], 180, 0.108, 0.008); for(const y of [-0.02, 0.035]) onEll(A(rbox(0.004, 0.018, 0.2, 0.0015), web, 0, 0, 0, CH), BO[0], BO[1], 180, y, 0.0175);
  plaRadio(-134); plaCanteen(150);
  for(const s of [-1,1]){ plaPouch(H, HB, s*104, -0.028, 0.14, 0.13, 0.058); onEll(A(rbox(0.006, 0.05, 0.018, 0.002), redM, 0, 0, 0, H), HB[0], HB[1], s*112, -0.045, 0.056); }
  { const TR = J.r_thigh;                                                                    // drop holster with SFP9 pistol
    onLimb(A(rbox(0.034, 0.15, 0.068, 0.01), gunD, 0, 0, 0, TR), 1, -14, -0.165, 0.102); onLimb(A(rbox(0.028, 0.065, 0.036, 0.006), blk, 0, 0, 0, TR), 1, -14, -0.065, 0.106).rotation.z = 0.12;
    onLimb(A(rbox(0.012, 0.028, 0.048, 0.004), coyD, 0, 0, 0, TR), 1, -14, -0.105, 0.123); for(const y of [-0.13, -0.215]) A(new THREE.CylinderGeometry(0.0925, 0.0895, 0.02, 16).scale(1, 1, 0.95), web, 0, y, 0, TR); }

  // =====================================================================
  // HOWA TYPE 20, slung (hangs from the chest through the 'rifle' joint; x along the bore)
  // =====================================================================
  function type20(R){
    const rec = M(0x4a4d4a, sm({roughness:0.6})), poly = M(0x343634, sm({roughness:0.8}));
    const tx = (r, x0, x1, mat, y=0, z=0, n=14, r1) => { const m = add(cyl(r1 === undefined ? r : r1, r, x1-x0, n), mat, (x0+x1)/2, y, z, R); m.rotation.z = -HZ; return m; };
    extrude([[-0.034,-0.02],[-0.034,0.018],[-0.022,0.027],[0.395,0.027],[0.402,0.02],[0.402,-0.006],[0.21,-0.012],[0.205,-0.02]], 0.036, rec, 0, R, 0.004);      // one-piece upper
    extrude([[-0.034,-0.016],[0.196,-0.018],[0.196,-0.034],[0.186,-0.072],[0.108,-0.072],[0.102,-0.052],[0.0,-0.052],[-0.03,-0.04]], 0.029, poly, 0, R, 0.004);    // lower
    extrude([[0.102,-0.058],[0.19,-0.058],[0.186,-0.076],[0.104,-0.076]], 0.035, poly, 0, R, 0.003);
    extrude([[0.208,-0.006],[0.398,-0.004],[0.398,-0.02],[0.386,-0.03],[0.208,-0.031]], 0.04, poly, 0, R, 0.006);                                             // lower fore-end
    extrude([[0.116,-0.066],[0.174,-0.066],[0.179,-0.112],[0.19,-0.155],[0.207,-0.196],[0.152,-0.216],[0.134,-0.166],[0.121,-0.115]], 0.023, blk, 0, R, 0.004);    // magazine
    A(rbox(0.064, 0.014, 0.03, 0.004), poly, 0.181, -0.208, 0, R).rotation.z = 0.35;
    extrude([[0.018,-0.048],[0.068,-0.048],[0.06,-0.076],[0.05,-0.118],[0.042,-0.158],[0.0,-0.163],[0.003,-0.125],[0.01,-0.08]], 0.03, poly, 0, R, 0.007);           // pistol grip
    A(rbox(0.05, 0.005, 0.012, 0.002), rec, 0.086, -0.088, 0, R); A(rbox(0.005, 0.028, 0.012, 0.002), rec, 0.109, -0.075, 0, R); A(rbox(0.005, 0.024, 0.006, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
    for(const s of [-1,1]){ add(C(0.0075, 0.006, 10), gunD, 0.03, -0.034, 0.016*s, R).rotation.x = HZ; A(rbox(0.12, 0.0055, 0.003, 0.001), blk, 0.125, 0.0135, 0.0185*s, R);
      for(let i=0;i<3;i++) A(rbox(0.036, 0.0085, 0.003, 0.003), blk, 0.24 + i*0.055, 0.009, 0.0182*s, R); }
    A(rbox(0.058, 0.017, 0.003, 0.001), gunD, 0.118, 0.0, 0.0185, R); A(rbox(0.012, 0.01, 0.024, 0.003), gunD, 0.176, 0.0135, -0.028, R);
    A(rbox(0.425, 0.007, 0.021, 0.002), rec, 0.186, 0.03, 0, R); for(let i=0;i<6;i++) A(rbox(0.03, 0.004, 0.022, 0.001), gunD, -0.003 + i*0.076, 0.0345, 0, R);        // full-length rail
    A(rbox(0.1, 0.03, 0.022, 0.004), gunD, -0.075, 0.003, 0, R);
    extrude([[-0.088,0.014],[-0.236,0.014],[-0.246,0.004],[-0.246,-0.112],[-0.226,-0.116],[-0.2,-0.074],[-0.168,-0.036],[-0.088,-0.022]], 0.034, poly, 0, R, 0.006);   // sliding stock
    extrude([[-0.1,0.012],[-0.112,0.03],[-0.206,0.03],[-0.214,0.012]], 0.036, blk, 0, R, 0.006); A(rbox(0.013, 0.13, 0.038, 0.006), rub, -0.2525, -0.05, 0, R);
    tx(0.0092, 0.395, 0.54, gun); A(rbox(0.024, 0.036, 0.02, 0.004), gunD, 0.436, 0.008, 0, R); tx(0.0118, 0.528, 0.54, gunD); tx(0.0108, 0.538, 0.586, gunD, 0, 0, 14, 0.0118);
    A(rbox(0.024, 0.01, 0.018, 0.002), gunD, 0.378, 0.038, 0, R); A(rbox(0.024, 0.01, 0.018, 0.002), gunD, 0.0, 0.038, 0, R);                                    // folded iron sights
    A(rbox(0.06, 0.014, 0.03, 0.003), gunD, 0.1, 0.041, 0, R); A(rbox(0.056, 0.034, 0.036, 0.007), blk, 0.1, 0.063, 0, R); tx(0.0145, 0.126, 0.1295, glassM, 0.064); tx(0.0135, 0.0705, 0.074, glassM, 0.064);   // small red-dot sight
  }
  const R = J.rifle; type20(R);

  plaBulk({hips:[1.24,1.2], spine:[1.24,1.14], chest:[1.28,1.18], neck:[1.08,1.08], clavicle:[1.24,1.45],
    upperarm:[1.18,1.18], forearm:[1.14,1.14], thigh:[1.24,1.24], shin:[1.17,1.17], foot:[1.04,1.08], toes:[1.04,1.08]});
  // sling: over the right shoulder, across the chest, under the left arm to the handguard
  plaSling([V(-0.05, -0.015, -0.2), V(0.06, -0.012, -0.2), V(0.145, 0.0, -0.15), V(0.188, 0.045, -0.07), V(0.192, 0.105, 0.0), V(0.172, 0.17, 0.055), V(0.1, 0.275, 0.09), V(0.0, 0.312, 0.1), V(-0.1, 0.285, 0.108), V(-0.155, 0.215, 0.115)],
    [1.28, 1.18], R, V(0.34, 0.0, 0.026), V(-0.22, -0.01, 0.022));

  // =====================================================================
  // PRESSURE DRESSING held in both hands (x = far face, y up, z the medic's right)
  // =====================================================================
  const P = J.dressing;
  A(rbox(0.026, 0.115, 0.165, 0.009), gauze, 0.012, 0, 0, P);                        // elastic wrap, folded
  A(rbox(0.012, 0.095, 0.104, 0.005), white, 0.03, 0, 0, P);                         // sterile pad face
  for(const y of [-0.036, -0.012, 0.012, 0.036]) A(rbox(0.004, 0.003, 0.16, 0.001), inner, -0.0015, y, 0, P);  // weave lines on the near side
  A(rbox(0.012, 0.03, 0.036, 0.004), M(0xbfc6c4, sm()), -0.004, 0.0, 0, P);           // pressure bar
  // loose tail falling from the lower edge to the roll
  const tail = [V(0.01, -0.05, 0), V(0.0, -0.085, 0.002), V(-0.03, -0.12, 0.004), V(-0.075, -0.15, 0.006)];
  for(let i=0;i<3;i++) strap(P, tail[i], tail[i+1], 0.085, 0.004, gauze, V(1, 0.5, 0), 0.006);
  const roll = A(C(0.024, 0.088, 18), gauze, -0.09, -0.163, 0.006, P); roll.rotation.x = Math.PI/2;
  for(const k of [-1,1]) for(const q of [0.008, 0.016]) A(new THREE.TorusGeometry(q, 0.0018, 4, 14), inner, -0.09, -0.163, 0.006 + 0.0445*k, P);

  // =====================================================================
  // AID BAG on the ground, hinged open, near wall against the right knee pad
  // =====================================================================
  const kp = V(0,0,0); J.r_shin.getWorldPosition(kp);
  const BG = new THREE.Group(); BG.name = 'aidbag'; root.add(BG);
  const BL = 0.30, BW = 0.44, BH = 0.15;                                            // depth (x), width (z), height
  BG.position.set(kp.x + 0.085, 0, kp.z + 0.135); BG.rotation.y = -8*D;             // origin: middle of the near bottom edge
  const wall = (w,h,d,x,y,z,m) => A(rbox(w, h, d, 0.008), m || bagM, x, y, z, BG);
  wall(BL, 0.022, BW, BL/2, 0.011, 0);                                              // floor
  wall(0.022, BH, BW, 0.011, BH/2, 0); wall(0.022, BH, BW, BL-0.011, BH/2, 0);      // near and far walls
  for(const s of [-1,1]) wall(BL, BH, 0.022, BL/2, BH/2, s*(BW/2-0.011));
  A(rbox(BL-0.03, 0.012, BW-0.03, 0.003), inner, BL/2, 0.026, 0, BG);
  for(const z of [-0.075, 0.075]) A(rbox(BL-0.03, BH-0.035, 0.008, 0.003), inner, BL/2, BH/2, z, BG);   // dividers
  A(rbox(0.008, BH-0.035, 0.145, 0.003), inner, BL*0.55, BH/2, 0, BG);
  // zip tape round the lip, handles, side pockets, webbing, feet
  for(const x of [0.011, BL-0.011]) A(rbox(0.026, 0.006, BW+0.004, 0.002), blk, x, BH, 0, BG);
  for(const s of [-1,1]) A(rbox(BL, 0.006, 0.026, 0.002), blk, BL/2, BH, s*(BW/2-0.011), BG);
  for(const s of [-1,1]){
    wall(BL*0.66, 0.095, 0.034, BL/2, 0.06, s*(BW/2+0.014), bagD); A(rbox(BL*0.68, 0.026, 0.038, 0.005), bagM, BL/2, 0.105, s*(BW/2+0.015), BG);
    A(rbox(0.02, 0.03, 0.006, 0.002), blk, BL/2, 0.092, s*(BW/2+0.036), BG);
    A(rbox(0.022, BH*0.86, 0.006, 0.002), web, 0.05, BH*0.45, s*(BW/2+0.002), BG); A(rbox(0.022, BH*0.86, 0.006, 0.002), web, BL-0.05, BH*0.45, s*(BW/2+0.002), BG);
    A(rbox(0.006, BH*0.9, 0.024, 0.002), web, -0.002, BH*0.48, s*0.13, BG);
  }
  A(tube([V(0.0, 0.11, -0.06), V(-0.014, 0.135, -0.04), V(-0.016, 0.14, 0), V(-0.014, 0.135, 0.04), V(0.0, 0.11, 0.06)], 0.006, 16, 6), web, 0, 0, 0, BG);
  for(const y of [0.035, 0.07]) A(rbox(0.005, 0.016, BW-0.06, 0.0015), web, -0.001, y, 0, BG);
  // contents: rolled gauze, dressings, saline bag, tourniquets, chest seals, tape
  const rollB = (x, y, z, r, h, m, ax) => { const g = add(C(r, h, 14), m, x, y, z, BG); if(ax) g.rotation.x = Math.PI/2; const c = add(C(r*0.35, h+0.002, 8), inner, x, y, z, BG); if(ax) c.rotation.x = Math.PI/2; return g; };
  for(let i=0;i<2;i++) for(let j=0;j<3;j++) rollB(0.062 + j*0.082, 0.068, -0.108 - i*0.066, 0.031, 0.11, (i+j)%2 ? white : gauze);
  for(let j=0;j<3;j++){ const p1 = A(rbox(0.018, 0.105, 0.125, 0.005), j === 1 ? foil : greenP, 0.046 + j*0.036, 0.09, 0, BG); p1.rotation.z = 0.12; A(rbox(0.004, 0.03, 0.05, 0.001), white, 0.034 + j*0.036, 0.115, 0, BG).rotation.z = 0.12; }
  const sal = A(rbox(0.095, 0.05, 0.125, 0.018), M(0xa9c9d0, sm({roughness:0.25})), 0.228, 0.112, 0, BG); sal.rotation.z = 0.1;
  A(rbox(0.05, 0.003, 0.08, 0.001), white, 0.226, 0.138, 0, BG).rotation.z = 0.1; A(rbox(0.09, 0.075, 0.12, 0.008), inner, 0.226, 0.06, 0, BG);
  add(C(0.006, 0.03, 8), mats.lamp, 0.228, 0.115, 0.07, BG).rotation.x = Math.PI/2;
  for(let j=0;j<3;j++){ A(rbox(0.03, 0.11, 0.04, 0.005), blk, 0.05 + j*0.048, 0.09, 0.112, BG); A(rbox(0.032, 0.022, 0.042, 0.003), orange, 0.05 + j*0.048, 0.14, 0.112, BG); add(C(0.005, 0.05, 8), metal, 0.05 + j*0.048, 0.118, 0.135, BG).rotation.x = Math.PI/2; }
  A(rbox(0.13, 0.11, 0.045, 0.004), foil, 0.09, 0.08, 0.172, BG); A(rbox(0.09, 0.004, 0.03, 0.001), redM, 0.09, 0.136, 0.172, BG);
  rollB(0.232, 0.085, 0.142, 0.042, 0.115, orange); A(new THREE.TorusGeometry(0.0425, 0.002, 4, 18), blk, 0.232, 0.13, 0.142, BG).rotation.x = Math.PI/2;   // splint roll
  // lid: hinged on the far wall, laid back at an angle with its rim on the ground
  const LD = new THREE.Group(); BG.add(LD); LD.position.set(BL-0.004, BH-0.004, 0);
  const LL = 0.31, la = Math.asin((BH-0.004-0.0195)/LL); LD.rotation.z = -la;            // x runs out along the lid, y = its inside face
  A(rbox(LL, 0.02, BW, 0.007), bagM, LL/2, 0, 0, LD);
  A(rbox(LL-0.03, 0.008, BW-0.03, 0.003), inner, LL/2, 0.012, 0, LD);
  A(rbox(0.016, 0.034, BW, 0.006), bagM, LL-0.006, 0.008, 0, LD); for(const s of [-1,1]) A(rbox(LL, 0.034, 0.016, 0.006), bagM, LL/2, 0.008, s*(BW/2-0.006), LD);
  A(rbox(0.018, 0.005, BW+0.002, 0.002), blk, LL-0.006, 0.026, 0, LD); for(const s of [-1,1]) A(rbox(LL, 0.005, 0.018, 0.002), blk, LL/2, 0.026, s*(BW/2-0.006), LD);
  const clear = M(0xb9c4b4, sm({roughness:0.25}));
  for(const x of [0.085, 0.205]) for(const z of [-0.132, 0, 0.132]){
    A(rbox(0.1, 0.012, 0.118, 0.005), clear, x, 0.02, z, LD); A(rbox(0.012, 0.006, 0.122, 0.002), (x+z > 0.2) ? redM : od, x-0.046, 0.026, z, LD); }
  A(rbox(0.06, 0.012, 0.07, 0.004), white, 0.09, 0.028, -0.132, LD); A(rbox(0.05, 0.016, 0.08, 0.004), greenP, 0.09, 0.03, 0, LD);
  for(let i=0;i<4;i++) add(C(0.007, 0.075, 8), i%2 ? white : glassM, 0.09, 0.03, 0.095 + i*0.025, LD).rotation.z = Math.PI/2;       // syringes / vials
  for(let i=0;i<3;i++){ const t = A(new THREE.TorusGeometry(0.017, 0.007, 8, 16), i === 1 ? orange : white, 0.21, 0.032, -0.165 + i*0.036, LD); t.rotation.x = Math.PI/2; }
  A(rbox(0.05, 0.01, 0.09, 0.003), foil, 0.21, 0.029, 0, LD); A(rbox(0.055, 0.014, 0.08, 0.004), gauze, 0.21, 0.03, 0.132, LD);
  // shoulder straps folded under the lid's hinge, dragged out on the ground
  for(const s of [-1,1]) A(rbox(0.012, 0.03, 0.05, 0.003), web, BL+0.002, BH*0.55, s*0.12, BG);

  // folded litter strapped along the outer side of the bag
  { const LT = new THREE.Group(); BG.add(LT); LT.position.set(BL/2 - 0.02, 0, BW/2 + 0.093);
    A(C(0.058, 0.52, 18), od, 0, 0.0575, 0, LT).rotation.z = HZ; for(const s of [-1,1]) for(const [y, z] of [[0.03, 0.05], [0.085, 0.05]]) if(s > 0) rod(LT, V(-0.31, y, z), V(0.31, y, z), 0.0125, gun, 10);
    for(const x of [-0.16, 0.16]) A(new THREE.TorusGeometry(0.0585, 0.004, 5, 22).scale(1, 1, 3.5), web, x, 0.0575, 0, LT).rotation.y = HZ; for(const x of [-0.3, 0.3]) for(const y of [0.03, 0.085]) add(C(0.0155, 0.09, 10), blk, x, y, 0.05, LT).rotation.z = HZ;
    for(const s of [-1,1]) A(new THREE.TorusGeometry(0.03, 0.003, 5, 18), coyD, 0.2605*s, 0.0575, 0, LT).rotation.y = HZ; }
  plaGround();
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
