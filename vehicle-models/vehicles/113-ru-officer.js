// Russian field commander — same jointed body as the marine rifleman, standing feet apart with field glasses raised
// in both hands. Peaked cap, fur-collared field coat, belt with flap holster, map case, tall boots. No body armour.
// Axes: +X front, +Y up, +Z his right. The binoculars are the 'rifle' joint, held in the right hand.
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
  // body attitude: upright, weight even, chest open, looking level through the glasses
  J.hips.rotation.set(0, -5*D, 0);
  J.spine.rotation.set(0, -2*D, 1*D);
  J.chest.rotation.set(0, -3*D, 1*D);
  J.neck.rotation.set(0, 5*D, -3*D);
  J.head.rotation.set(0, 11*D, 3*D);
  J.l_clavicle.rotation.set(0, 12*D, 0);
  J.r_clavicle.rotation.set(0, -10*D, 0);
  // legs: feet planted wide, toes out (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.05, 0.095, -0.175), V(1, 0, -0.3), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.05, 0.095, 0.175), V(1, 0, 0.4), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 14*D, 0)); setWQ(J.r_foot, qEuler(0, -22*D, 0));
  root.updateMatrixWorld(true);
  // fingers laid over the top of the barrels, thumbs underneath
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: [50, 46], middle: [56, 50], ring: [58, 54], pinky: [60, 60]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*78*D, 0, 20*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*30*D, 0, 0);
  }
  // hand pose expressed in the binoculars' frame (x along the view, y up, z right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.022, 0, 0.046), V(-0.96, 0.28, 0), 16*D, 1, V(-0.004, -0.076, -0.045));
  const LHinR = handInRifle(V(0.022, 0, -0.046), V(-0.96, 0.28, 0), -16*D, -1, V(-0.004, -0.076, 0.045));
  // binoculars: eyepieces just in front of the eyes, aligned with the head
  const RW = J.head.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0.196, 0.077, 0));
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RW.clone().multiply(RHinR).decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(0, -1, 0.85), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  RHinR.clone().invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  rifle.matrixWorld.clone().multiply(LHinR).decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0, -1, -0.85), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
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
  id:'ru-officer', name:'Russian Field Commander', nation:'Russia',
  role:'Field commander: binoculars, map case, holstered pistol',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function pixels(seed, base, cols, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, ex = size*(0.6+r()), ey = size*(0.4+r()*0.8);
        for(let j=0;j<ex*ey*0.8;j++){ const px = Math.floor(cx+(r()+r()-1)*ex), py = Math.floor(cy+(r()+r()-1)*ey);
          const bw = 1+Math.floor(r()*2), bh = 1+Math.floor(r()*2);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(px+ox, py+oy, bw, bh); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = pixels(11, '#6c7650', [['#48573a', 40, 9], ['#8d8a63', 22, 6], ['#33372a', 24, 4], ['#5a4f38', 12, 5]], '#5c6646'), cover = uni;
  const skin = paint(0xcf9f82, sm({roughness:0.78})), skinN = paint(0xb58670, sm()), skinD = paint(0xad7763, sm()), brow = M(0x85827c, sm()), hair = paint(0x9a9791, sm());
  const fur = paint(0x6b5a48, sm({roughness:1})), furD = paint(0x54463a, sm({roughness:1}));
  const lea = paint(0x7a4a2a, sm({roughness:0.6})), leaD = paint(0x5a3520, sm({roughness:0.6}));
  const glove = paint(0x6a4a33, sm({roughness:0.65})), gloveD = paint(0x4c3425, sm());
  const bootM = paint(0x3f3730, sm({roughness:0.78})), bootD = paint(0x2e2824, sm({roughness:0.8})), sole = M(0x1f1c1a, sm());
  const capM = paint(0x6a7048, sm()), capD = paint(0x555b3a, sm()), blk = M(0x2a2b2c, sm({roughness:0.5})), gun = M(0x36393b, sm({roughness:0.5})), gunD = M(0x242627, sm({roughness:0.6}));
  const rub = M(0x1f1f1f, sm()), metal = M(0x7d8082, sm({roughness:0.4})), brass = M(0xb8954a, sm({roughness:0.4}));
  const bino = paint(0x59623f, sm()), binoD = paint(0x434a31, sm()), glassM = M(0x4a6f86, sm({roughness:0.12})), amber = M(0x8a5a2c, sm({roughness:0.15}));
  const web = paint(0x77765a, sm()), clear = M(0x9fb0ac, sm({roughness:0.45})), team = mats.team;
  // printed map: paper, woods, contour lines, a river, roads and a grid
  const mapM = (() => { const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
    g.fillStyle = '#e4dcc0'; g.fillRect(0,0,n,n); g.fillStyle = '#a9bf8a'; for(const [x,y,r] of [[28,34,22],[92,90,28],[100,20,14]]){ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
    g.strokeStyle = '#b08a5a'; g.lineWidth = 1.5; for(let r=8;r<44;r+=8){ g.beginPath(); g.ellipse(48,82,r*1.2,r*0.8,0.5,0,7); g.stroke(); }
    g.strokeStyle = '#4f86b5'; g.lineWidth = 5; g.beginPath(); g.moveTo(0,60); g.bezierCurveTo(40,40,70,80,128,46); g.stroke();
    g.strokeStyle = '#a8412e'; g.lineWidth = 3; g.beginPath(); g.moveTo(20,128); g.lineTo(60,60); g.lineTo(118,0); g.stroke();
    g.strokeStyle = 'rgba(60,60,60,0.45)'; g.lineWidth = 1; for(let k=16;k<n;k+=32){ g.beginPath(); g.moveTo(k,0); g.lineTo(k,n); g.moveTo(0,k); g.lineTo(n,k); g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return M(0xffffff, {map:t, flatShading:false}); })();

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

  // =====================================================================
  // PELVIS / COAT SKIRT
  // =====================================================================
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
  // skirt of the field coat to mid-thigh, hem, front placket with buttons, slanted side pockets, back vent
  A(lathe([[0.15,-0.2],[0.2,-0.262],[0.212,-0.268],[0.214,-0.255],[0.206,-0.19],[0.195,-0.09],[0.182,-0.01],[0.171,0.04],[0.168,0.075],[0.16,0.1],[0.0004,0.102]], 28).scale(0.74, 1, 1), uni, -0.004, 0, 0, H);
  A(lathe([[0.2135,-0.255],[0.217,-0.252],[0.216,-0.24],[0.2115,-0.237]], 28).scale(0.74, 1, 1), uni, -0.004, 0, 0, H);
  const skX = y => -0.004 + 0.74*(y < -0.19 ? 0.206 + (-0.19-y)*0.12 : y < -0.09 ? 0.195 + (-0.09-y)*0.11 : 0.182 + (-0.01-y)*0.1625);
  strap(H, V(skX(-0.25)+0.002, -0.25, 0.008), V(skX(-0.02)+0.002, -0.02, 0.008), 0.044, 0.008, uni, V(1, 0.1, 0));
  for(const y of [-0.2, -0.12, -0.045]) { const b = add(C(0.0085, 0.006, 12), brass, skX(y) + 0.008, y, 0.008, H); b.rotation.z = Math.PI/2 - 0.1; }
  strap(H, V(-0.008 - skX(-0.25) - 0.002, -0.25, 0), V(-0.008 - skX(-0.06) - 0.002, -0.06, 0), 0.008, 0.005, furD, V(-1, 0.1, 0));
  for(const s of [-1,1]){ const g = onEll(A(rbox(0.012, 0.05, 0.12, 0.004), uni, 0, 0, 0, H), 0.147, 0.199, s*40, -0.10, 0.003); g.rotation.order = 'YXZ'; g.rotation.x = s*0.25;
    const b = onEll(add(C(0.007, 0.006, 10), brass, 0, 0, 0, H), 0.147, 0.199, s*40, -0.112, 0.012); b.rotation.order = 'YXZ'; b.rotation.z = Math.PI/2; }
  // leather belt, frame buckle, keeper loops, belt pouch at the back
  A(lathe([[0.166,0.022],[0.181,0.026],[0.181,0.068],[0.166,0.072]], 28).scale(0.74, 1, 1), lea, -0.004, 0, 0, H);
  for(const y of [0.029, 0.065]) A(new THREE.TorusGeometry(0.1815, 0.0018, 4, 32), leaD, -0.004, y, 0, H).geometry.rotateX(Math.PI/2).scale(0.74, 1, 1);
  A(rbox(0.008, 0.052, 0.062, 0.003), brass, 0.133, 0.047, 0.008, H); A(rbox(0.006, 0.03, 0.038, 0.002), leaD, 0.1365, 0.047, 0.008, H); A(rbox(0.006, 0.006, 0.05, 0.002), brass, 0.139, 0.047, 0.008, H);
  for(const a of [-35, 35, 150, 210]) onEll(A(rbox(0.008, 0.054, 0.016, 0.003), leaD, 0, 0, 0, H), 0.134, 0.181, a, 0.047, 0.002);
  onEll(A(rbox(0.04, 0.08, 0.1, 0.01), lea, 0, 0, 0, H), 0.134, 0.181, 180, 0.03, 0.02); onEll(A(rbox(0.044, 0.034, 0.104, 0.007), leaD, 0, 0, 0, H), 0.134, 0.181, 180, 0.062, 0.021); onEll(add(C(0.006, 0.006, 8), brass, 0, 0, 0, H), 0.134, 0.181, 180, 0.05, 0.044).rotation.z = Math.PI/2;
  // =====================================================================
  // SPINE and CHEST (field coat, no armour)
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.162,-0.13],[0.166,-0.06],[0.1665,0.05],[0.1655,0.075],[0.155,0.13],[0.150,0.2],[0,0.205]], 28).scale(0.697, 1, 1), uni, 0, 0, 0, SP);
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.158,-0.099],[0.169,-0.075],[0.174,-0.02],[0.180,0.07],[0.182,0.14],[0.175,0.19],[0.153,0.232],[0.113,0.262],[0.07,0.28],[0,0.286]], 28).scale(0.695, 1, 1), uni, 0, 0, 0, CH);
  // coat front: placket, buttons, breast pockets with flaps, seams across the quilted lining
  strap(SP, V(0.119, -0.02, 0.008), V(0.117, 0.07, 0.008), 0.044, 0.009, uni, V(1, 0, 0), 0.05);
  strap(CH, V(0.115, -0.09, 0.008), V(0.1235, 0.08, 0.008), 0.044, 0.009, uni, V(1, 0, 0), 0.02); strap(CH, V(0.1235, 0.07, 0.008), V(0.121, 0.19, 0.008), 0.044, 0.009, uni, V(1, 0, 0), 0.01);
  for(const y of [0.0]) add(C(0.0085, 0.006, 12), brass, 0.1245, y, 0.008, SP).rotation.z = Math.PI/2;
  for(const [y,x] of [[-0.08,0.1235],[0.0,0.1265],[0.085,0.1305],[0.165,0.1285]]) add(C(0.0085, 0.006, 12), brass, x, y, 0.008, CH).rotation.z = Math.PI/2;
  for(const s of [-1,1]){
    onEll(A(rbox(0.014, 0.105, 0.105, 0.006), uni, 0, 0, 0, CH), 0.121, 0.178, s*40, 0.035, 0.002); onEll(A(rbox(0.02, 0.034, 0.11, 0.006), uni, 0, 0, 0, CH), 0.123, 0.181, s*40, 0.088, 0.003);
    onEll(add(C(0.007, 0.006, 10), brass, 0, 0, 0, CH), 0.123, 0.181, s*40, 0.082, 0.014).rotation.z = Math.PI/2;
    onEll(A(rbox(0.004, 0.09, 0.004, 0.0015), uni, 0, 0, 0, CH), 0.121, 0.178, s*40, 0.03, 0.0105);
  }
  for(const y of [-0.05, 0.04, 0.13]) plate(crescent(0.119, 0.176, 0.1255, 0.1845, 120, 240, 14), y, y+0.005, uni, CH, 0.0015);        // back quilting seams
  plate(crescent(0.119, 0.176, 0.126, 0.185, 176, 184, 3), -0.09, 0.2, uni, CH, 0.0015);
  // deep fur collar lying open on the shoulders: rolled ring of tufts plus two front lapels
  A(lathe([[0.066,0.252],[0.092,0.252],[0.102,0.268],[0.099,0.29],[0.086,0.312],[0.072,0.316],[0.064,0.30]], 22).scale(0.95, 1, 1.0), fur, -0.008, 0, 0, CH);
  for(let i=0;i<17;i++){ const a = (52 + i*16)*D; const e = A(ell(0.022, 0.024, 0.02, 9, 6), i%2 ? fur : furD, -0.008 + 0.09*Math.cos(a), 0.277 + 0.008*(i%3), 0.095*Math.sin(a), CH); e.rotation.set(i*0.9, a, 0.4*i); }
  for(const s of [-1,1]) for(let i=0;i<3;i++) A(ell(0.017, 0.026, 0.025, 10, 7), i%2 ? furD : fur, 0.094 + i*0.012, 0.262 - i*0.024, (0.056 - i*0.007)*s, CH).rotation.x = 0.3*s;
  A(lathe([[0.058,0.25],[0.064,0.262],[0.066,0.305],[0.060,0.312]], 20).scale(0.95, 1, 1.05), capD, -0.004, 0, 0, CH);     // tunic collar inside
  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skinN, 0, 0, 0, NK);
  const HD = J.head;
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), skin, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), skin, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.006, 0.03, 0.002), brow, 0.099, 0.104, 0.03*s, HD).rotation.x = -0.15*s;  // eyebrows
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), skin, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), skin, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), skin, 0.111, 0.044, 0, HD);                     // nose tip
  for(const s of [-1,1]){                                                             // eyes: white, iris, lid
    A(ell(0.011, 0.0085, 0.0135, 12, 8), M(0xe6e0d6, sm()), 0.093, 0.079, 0.031*s, HD);
    A(ell(0.004, 0.0058, 0.0058, 10, 6), M(0x4d6472, sm({roughness:0.3})), 0.1025, 0.079, 0.031*s, HD);
    A(ell(0.012, 0.0045, 0.0155, 12, 6), skinD, 0.094, 0.0865, 0.031*s, HD);
  }
  A(new THREE.SphereGeometry(1, 20, 12, -Math.PI*0.60, Math.PI*1.2, 0.25*Math.PI, 0.40*Math.PI).scale(0.1005, 0.114, 0.0815), hair, 0.006, 0.09, 0, HD);     // grey hair, cut close
  for(const s of [-1,1]){ A(ell(0.011, 0.0085, 0.024, 12, 7), hair, 0.0995, 0.0285, 0.017*s, HD).rotation.x = 0.28*s;     // moustache
    A(ell(0.013, 0.007, 0.02, 10, 6), brow, 0.103, 0.107, 0.032*s, HD).rotation.x = -0.15*s;                            // bushy eyebrows
    A(ell(0.026, 0.022, 0.012, 12, 8), skin, 0.044, 0.014, 0.048*s, HD); A(rbox(0.012, 0.03, 0.005, 0.002), hair, 0.016, 0.072, 0.0765*s, HD); }   // jowls, sideburns
  A(rbox(0.007, 0.006, 0.03, 0.002), skinD, 0.0935, 0.013, 0, HD);
  // ---------- peaked field cap ----------
  const cap = new THREE.Group(); HD.add(cap); cap.position.set(0.004, 0.126, 0); cap.rotation.z = 7*D;
  const ov = (g, kx=1.08, kz=0.93) => g.scale(kx, 1, kz);
  A(ov(lathe([[0.098,0],[0.1035,0.001],[0.1045,0.044],[0.098,0.046]], 32)), capD, 0, 0, 0, cap);
  A(ov(lathe([[0.1035,0.007],[0.1075,0.008],[0.108,0.036],[0.104,0.037]], 32)), team, 0, 0, 0, cap);                       // team-colour cap band
  const crown = ov(lathe([[0.1,0.042],[0.112,0.046],[0.132,0.062],[0.1375,0.071],[0.136,0.078],[0.12,0.087],[0.07,0.093],[0.0004,0.094]], 36));
  const lift = g => { const P = g.attributes.position; for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i); P.setY(i, y + Math.max(0, y-0.045)*(x*4.2 + 0.1)); } g.computeVertexNormals(); return g; };
  A(lift(crown), capM, 0, 0, 0, cap);
  for(const [r, y, m] of [[0.1385, 0.0715, capD], [0.1055, 0.044, capD]]) A(lift(ov(new THREE.TorusGeometry(r, 0.0022, 5, 44).rotateX(Math.PI/2))), m, 0, y - 0*r, 0, cap);
  { const g = new THREE.Group(); cap.add(g); g.position.set(0.075, 0.006, 0); g.rotation.z = -15*D;                        // peak
    const pk = crescent(0.104, 0.095, 0.174, 0.111, -64, 64, 18).map(([x,z]) => [x - 0.075, z]); plate(pk, -0.003, 0.003, blk, g, 0.0015);
    const ed = []; for(let i=0;i<=18;i++){ const q = ellPt(0.174, 0.111, -64 + i*128/18); ed.push(V(q[0]-0.075, 0, q[1])); } A(tube(ed, 0.0036, 30, 6), gunD, 0, 0, 0, g); }
  { const cd = []; for(let i=0;i<=14;i++){ const q = ellPt(0.118, 0.1025, -68 + i*136/14); cd.push(V(q[0], 0.0085, q[1])); } A(tube(cd, 0.0032, 28, 6), brass, 0, 0, 0, cap); }
  for(const s of [-1,1]) { const q = ellPt(0.118, 0.1025, 70*s); add(new THREE.SphereGeometry(0.0065, 10, 8), brass, q[0], 0.0095, q[1], cap); }
  { const e = A(ell(0.005, 0.016, 0.012, 14, 10), brass, 0.1185, 0.027, 0, cap); const e2 = A(ell(0.004, 0.009, 0.0065, 12, 8), capD, 0.1215, 0.027, 0, cap); }   // plain oval cap badge
  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
    // shoulder board: stiff strap with button and two plain brass studs
    const sb = A(rbox(0.05, 0.007, 0.082, 0.003), capD, -0.008, 0.0365, 0.085*s, CL); sb.rotation.x = 0.16*s;
    for(const dx of [-0.022, 0.022]) A(rbox(0.004, 0.003, 0.08, 0.001), brass, -0.008 + dx, 0.0405, 0.085*s, CL).rotation.x = 0.16*s;
    for(const z of [0.075, 0.098]) add(new THREE.SphereGeometry(0.0055, 10, 6), brass, -0.008, 0.0425 - (z-0.085)*0.16, z*s, CL); 
    // upper arm
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);
    const pk = onLimb(A(rbox(0.012, 0.1, 0.07, 0.004), uni, 0, 0, 0, UA), s, 40, -0.12, 0.054);
    onLimb(A(rbox(0.016, 0.03, 0.076, 0.005), uni, 0, 0, 0, UA), s, 40, -0.065, 0.057);       // flap
    onLimb(A(rbox(0.006, 0.02, 0.014, 0.002), blk, 0, 0, 0, UA), s, 40, -0.07, 0.066);       // flap tab
    onLimb(A(new THREE.CylinderGeometry(0.0575, 0.0575, 0.034, 18, 1, false), team, 0, 0, 0, UA), s, 0, -0.205, 0).scale.set(1, 1, 0.96); // armband
    onLimb(A(ell(0.01, 0.06, 0.035, 12, 8), uni, 0, 0, 0, UA), s, -90, -0.262, 0.04);       // elbow patch
    limbSeam(UA, s, -60, [[-0.04, 0.052], [-0.12, 0.054], [-0.26, 0.045]]);                  // seam
    // forearm
    A(capsule(LFA, 0.044, 0.035, 16, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), uni, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.04, 0.041, 0.032, 16), uni, 0, -0.238, 0, FAr);      // cuff
    onLimb(A(rbox(0.006, 0.026, 0.02, 0.002), uni, 0, 0, 0, FAr), s, -30, -0.238, 0.041);   // cuff tab
    onLimb(add(C(0.0045, 0.004, 8), blk, 0, 0, 0, FAr), s, -30, -0.238, 0.046).rotation.z = Math.PI/2;
    limbSeam(FAr, s, -70, [[-0.03, 0.045], [-0.08, 0.046], [-0.21, 0.039]]);
    // gloved hand
    A(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14).scale(1, 1, 0.8), glove, 0, 0.004, 0, HA); // gauntlet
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

  // =====================================================================
  // LEGS and TALL BOOTS
  // =====================================================================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    // cargo pocket with bellows, flap and buttons
    onLimb(A(rbox(0.02, 0.085, 0.09, 0.007), uni, 0, 0, 0, TH), s, 18, -0.315, 0.070);
    onLimb(A(rbox(0.016, 0.03, 0.095, 0.006), uni, 0, 0, 0, TH), s, 18, -0.272, 0.080);
    for(const dz of [-0.03, 0.03]){ const b = onLimb(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), s, 18 + dz*600, -0.274, 0.089); b.rotation.z = Math.PI/2; }
    limbSeam(TH, s, -40, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.063]], 0.006, 0.004);   // outseam
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    // trousers bloused over the boot top, knee patch
    A(lathe([[0.052,-0.128],[0.067,-0.122],[0.070,-0.105],[0.066,-0.08],[0.058,-0.055]], 18).scale(1.05, 1, 1), uni, -0.003, 0, 0, SH);
    onLimb(A(rbox(0.01, 0.10, 0.07, 0.004), uni, 0, 0, 0, SH), s, 90, -0.02, 0.058);
    // tall leather boot shaft: ankle creases, shin seam, top binding, pull straps
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.049,-0.37],[0.0515,-0.33],[0.057,-0.24],[0.0605,-0.17],[0.0615,-0.118],[0.055,-0.114]], 20).scale(1.12, 1, 1), bootM, -0.003, 0, 0, SH);
    A(lathe([[0.0605,-0.138],[0.0645,-0.135],[0.0645,-0.118],[0.0605,-0.115]], 20).scale(1.12, 1, 1), bootD, -0.003, 0, 0, SH);
    for(const y of [-0.385, -0.365, -0.342]) A(new THREE.TorusGeometry(0.0495, 0.0035, 6, 20).rotateX(Math.PI/2).scale(1.12, 1, 1), bootD, -0.003, y, 0, SH).rotation.z = (y+0.365)*5;
    for(const k of [-1,1]) A(rbox(0.02, 0.05, 0.005, 0.002), leaD, -0.005, -0.142, 0.0635*k, SH);
    strap(SH, V(-0.068, -0.15, 0), V(-0.055, -0.36, 0), 0.008, 0.005, bootD, V(-1, 0, 0));
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    A(ell(0.05, 0.022, 0.04, 14, 8), bootM, 0.062, -0.012, 0, FT).rotation.z = -0.6;            // smooth instep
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
  // BINOCULARS ('rifle' joint: x along the view, origin midway between the barrels)
  // =====================================================================
  const R = J.rifle, xc = (r, h, x, y, z, mat, r2) => { const m = add(C(r, h, 18, r2), mat, x, y, z, R); m.rotation.z = Math.PI/2; return m; };   // r = back radius, r2 = front
  for(const s of [-1,1]){
    xc(0.0185, 0.03, -0.062, 0, 0.0315*s, rub); xc(0.0145, 0.003, -0.0775, 0, 0.0315*s, glassM); xc(0.016, 0.024, -0.038, 0, 0.0315*s, blk);   // rubber eyecup, ocular
    A(rbox(0.052, 0.046, 0.058, 0.01), bino, -0.004, 0, 0.040*s, R); A(rbox(0.006, 0.05, 0.062, 0.003), binoD, -0.029, 0, 0.040*s, R);    // prism housing
    xc(0.0245, 0.075, 0.056, 0, 0.048*s, bino, 0.0275); xc(0.0295, 0.014, 0.097, 0, 0.048*s, rub); xc(0.0245, 0.004, 0.1035, 0, 0.048*s, amber);   // objective barrel, bumper, glass
    for(let i=0;i<4;i++) xc(0.0262 + i*0.0006, 0.004, 0.032 + i*0.016, 0, 0.048*s, binoD);
    for(const y of [-1,1]) add(C(0.0028, 0.004, 6), metal, -0.018, 0.022*y, 0.058*s, R);
    A(new THREE.TorusGeometry(0.0065, 0.002, 5, 10), metal, -0.012, -0.004, 0.072*s, R);                                          // strap lug
  }
  xc(0.008, 0.07, 0.012, 0.004, 0, blk); xc(0.0125, 0.018, -0.026, 0.004, 0, gunD); for(const x of [0.0, 0.035]) A(rbox(0.012, 0.012, 0.05, 0.003), binoD, x, 0.002, 0, R);  // hinge, focus wheel, bridges
  xc(0.0135, 0.004, 0.047, 0.004, 0, metal);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grips and the skeleton are unchanged). x = front/back, z = side to side, per bone.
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
  // CARRIED KIT (built on the finished body, real metres)
  // =====================================================================
  // coat surface in chest coordinates: [front/back radius, side radius] at height y
  const lerpT = (T, y) => { for(let i=0;i<T.length-1;i++) if(y <= T[i+1][0]){ const t = Math.max(0, (y-T[i][0])/(T[i+1][0]-T[i][0])); return T[i][1] + (T[i+1][1]-T[i][1])*t; } return T[T.length-1][1]; };
  const coatR = [[-0.30,0.196],[-0.22,0.181],[-0.17,0.170],[-0.10,0.170],[-0.02,0.173],[0.07,0.180],[0.14,0.182],[0.19,0.175],[0.232,0.153],[0.262,0.113]];
  const onCoat = (th, y, out=0.004) => { const r = lerpT(coatR, y); return V((r*0.92 + out)*Math.cos(th*D), y, (r*1.24*shoulderK(y) + out)*Math.sin(th*D)); };
  // map-case strap: right shoulder, across the chest to the left hip, and up across the back
  const SX = [[52,0.236],[40,0.19],[24,0.14],[8,0.09],[-9,0.04],[-27,-0.01],[-46,-0.06],[-64,-0.11],[-80,-0.17],[-88,-0.235]].map(([t,y]) => onCoat(t, y, y < -0.1 ? 0.014 : 0.011));
  const SY = [[-95,-0.235],[-104,-0.17],[-118,-0.10],[-135,-0.04],[-152,0.02],[-170,0.08],[-189,0.13],[-208,0.18],[-228,0.236]].map(([t,y]) => onCoat(t, y, 0.011));
  const top = [onCoat(-228, 0.236, 0.011), V(-0.07, 0.292, 0.165), V(0.0, 0.306, 0.17), V(0.07, 0.292, 0.165), SX[0]];
  strapPath(CH, SX, 0.028, 0.005, lea, V(0, 0.05, 0)); strapPath(CH, SY, 0.028, 0.005, lea, V(0, 0.05, 0)); strapPath(CH, top, 0.028, 0.005, lea, V(0, 0.15, 0.13));
  { const q = SX[3].clone().lerp(SX[4], 0.5), d = SX[4].clone().sub(SX[3]).normalize(); strap(CH, q.clone().addScaledVector(d, -0.018).add(V(0.004,0,0)), q.clone().addScaledVector(d, 0.018).add(V(0.004,0,0)), 0.038, 0.005, brass, V(1,0,0.1)); strap(CH, q.clone().addScaledVector(d, -0.01).add(V(0.007,0,0)), q.clone().addScaledVector(d, 0.01).add(V(0.007,0,0)), 0.024, 0.004, leaD, V(1,0,0.1)); }
  root.updateMatrixWorld(true);
  // map case at the left hip: leather case, clear window with folded map, flap, pencils, buckled straps
  { const g = new THREE.Group(); g.name = 'mapcase'; H.add(g); g.position.set(0.02, -0.115, -0.272); g.rotation.set(0.10, 0.10, 0.04);
    A(rbox(0.27, 0.225, 0.034, 0.008), lea, 0, 0, 0, g); A(rbox(0.232, 0.15, 0.004, 0.0015), mapM, 0, -0.022, -0.0175, g).geometry = cuv(rbox(0.232, 0.15, 0.004, 0.0015), 4.2);
    for(const y of [-0.1, 0.055]) A(rbox(0.262, 0.014, 0.007, 0.002), leaD, 0, y, -0.0185, g); for(const x of [-0.123, 0.123, 0]) A(rbox(x ? 0.014 : 0.005, 0.16, 0.007, 0.002), leaD, x, -0.022, -0.0185, g);
    A(rbox(0.276, 0.055, 0.042, 0.007), leaD, 0, 0.094, 0, g); for(const x of [-0.07, 0.07]){ A(rbox(0.02, 0.07, 0.006, 0.002), lea, x, 0.075, -0.0225, g); A(rbox(0.026, 0.018, 0.006, 0.002), brass, x, 0.05, -0.0235, g); }
    A(rbox(0.17, 0.045, 0.012, 0.002), mapM, -0.03, 0.132, 0.004, g).rotation.z = 0.05;                                      // folded sheet sticking out of the top
    [[0.075, mats.red], [0.09, team], [0.105, brass]].forEach(([x, m]) => { rod(g, V(x, 0.09, 0.0), V(x + 0.003, 0.142, 0.0), 0.0042, m, 6); add(cyl(0.001, 0.0042, 0.01, 6), clear, x + 0.0033, 0.146, 0, g); });
    for(const x of [-0.11, 0.11]){ add(new THREE.TorusGeometry(0.012, 0.003, 6, 12), brass, x, 0.124, 0.006, g);
      g.updateMatrixWorld(true); const w = toL(g, CH.localToWorld((x < 0 ? SY[0] : SX[SX.length-1]).clone())); strap(g, V(x, 0.13, 0.006), w, 0.026, 0.005, lea, V(0, 0, -1), 0.012); }
  }
  // flap holster on the right hip with pistol butt showing, spare magazine pocket, lanyard to the belt
  { const g = new THREE.Group(); H.add(g); g.position.set(0.035, -0.055, 0.262); g.rotation.set(-0.14, -0.10, 0.10);
    extrude([[-0.045,0.055],[0.05,0.055],[0.055,0.0],[0.035,-0.115],[0.012,-0.13],[-0.015,-0.12],[-0.035,-0.03]], 0.042, lea, 0, g, 0.007);
    extrude([[-0.05,0.075],[0.05,0.078],[0.06,0.045],[0.045,0.005],[0.01,-0.012],[-0.03,0.01]], 0.052, leaD, 0.001, g, 0.006);
    extrude([[-0.035,0.062],[-0.055,0.12],[-0.088,0.112],[-0.066,0.045]], 0.026, gunD, 0.002, g, 0.005); A(rbox(0.02, 0.05, 0.03, 0.003), lea, -0.066, 0.083, 0.002, g).rotation.z = 0.35;
    A(rbox(0.018, 0.05, 0.006, 0.002), lea, 0.012, -0.012, 0.029, g); add(C(0.0065, 0.006, 10), brass, 0.012, -0.022, 0.033, g).rotation.x = Math.PI/2;
    A(rbox(0.024, 0.085, 0.022, 0.005), lea, 0.055, -0.03, 0.004, g); A(rbox(0.026, 0.02, 0.026, 0.004), leaD, 0.055, 0.012, 0.004, g);
    for(const x of [-0.022, 0.03]) A(rbox(0.022, 0.07, 0.03, 0.003), lea, x, 0.09, -0.018, g);
    A(tube([V(-0.07, 0.118, 0.004), V(-0.10, 0.09, 0.014), V(-0.095, 0.03, 0.008), V(-0.06, 0.06, 0.0), V(-0.04, 0.1, -0.02)], 0.0032, 20, 5), team, 0, 0, 0, g);
  }
  // handheld radio in the left breast pocket with stub antenna and a cord; whistle chain on the right
  { const p = onCoat(-42, 0.115, 0.022), g = new THREE.Group(); CH.add(g); g.position.copy(p); g.rotation.y = 42*D;
    A(rbox(0.034, 0.10, 0.058, 0.006), gun, 0, 0, 0, g); A(rbox(0.004, 0.022, 0.036, 0.001), clear, 0.018, 0.026, 0, g); for(let i=0;i<3;i++) A(rbox(0.004, 0.004, 0.036, 0.001), gunD, 0.018, -0.002 - i*0.009, 0, g);
    add(C(0.0065, 0.014, 8), blk, 0, 0.056, 0.012, g); rod(g, V(0, 0.048, -0.016), V(0, 0.068, -0.016), 0.008, blk, 10); rod(g, V(0, 0.066, -0.016), V(-0.006, 0.18, -0.02), 0.0055, rub, 8, 0.004); A(rbox(0.04, 0.012, 0.066, 0.003), lea, 0, -0.02, 0, g); }
  { const pts = [onCoat(38, 0.095, 0.022), onCoat(32, 0.06, 0.02), onCoat(20, 0.055, 0.016), onCoat(6, 0.09, 0.016)]; A(tube(pts, 0.0026, 18, 5), metal, 0, 0, 0, CH); }
  // binocular neck strap: from the lugs down past the chin and round the collar
  root.updateMatrixWorld(true);
  for(const s of [-1,1]){ const a = toL(CH, R.localToWorld(V(-0.012, -0.010, 0.072*s))); 
    A(tube([a, a.clone().lerp(V(0.15, 0.27, 0.085*s), 0.55).add(V(0.02, -0.03, 0)), V(0.135, 0.268, 0.088*s), V(0.06, 0.300, 0.118*s), V(-0.05, 0.315, 0.10*s), V(-0.115, 0.318, 0.045*s), V(-0.128, 0.318, 0)], 0.0045, 30, 6), leaD, 0, 0, 0, CH); }
  // compass on the left forearm, wristwatch-style, over the sleeve
  { const s = -1, FA2 = J.l_forearm; const d = onLimb(add(C(0.021, 0.012, 16), brass, 0, 0, 0, FA2), s, 0, -0.17, 0.053); d.rotation.set(0, Math.atan2(1, 0), Math.PI/2); 
    const f = onLimb(add(C(0.017, 0.004, 16), clear, 0, 0, 0, FA2), s, 0, -0.17, 0.060); f.rotation.copy(d.rotation); A(new THREE.CylinderGeometry(0.0535, 0.0525, 0.018, 18), leaD, 0, -0.17, 0, FA2); }
  root.updateMatrixWorld(true);
  // small details: belt holes and stitching, second row of collar tufts, water flask, angle torch, case and holster stitching
  for(let i=0;i<7;i++) for(const y of [0.038, 0.057]) for(const s of [-1,1]){ const [x,z] = ellPt(0.1715, 0.2245, s*(20 + i*2.6) + 2); add(new THREE.SphereGeometry(0.0032, 6, 5), i < 5 ? leaD : brass, x*1.0, y, z, H); }
  for(let i=0;i<13;i++){ const a = (62 + i*19.6)*D; A(ell(0.026, 0.017, 0.024, 8, 6), i%2 ? furD : fur, -0.012 + 0.137*Math.cos(a), 0.262 + 0.006*(i%2), 0.135*Math.sin(a), CH).rotation.set(i*0.7, a, 0.3); }
  { const [x,z] = ellPt(0.172, 0.226, 136), g = new THREE.Group(); H.add(g); g.position.set(x - 0.045, -0.045, z + 0.03); g.rotation.y = ellRot(0.172, 0.226, 136);
    A(ell(0.036, 0.075, 0.055, 16, 12), capM, 0, 0, 0, g); add(C(0.017, 0.03, 12), metal, 0, 0.082, 0, g); add(C(0.02, 0.018, 12), blk, 0, 0.1, 0, g); A(rbox(0.078, 0.014, 0.112, 0.004), lea, 0, 0.012, 0, g); A(rbox(0.012, 0.13, 0.02, 0.003), lea, -0.034, 0.045, 0, g); A(rbox(0.076, 0.012, 0.018, 0.003), lea, 0, 0.068, 0.0, g); add(C(0.005, 0.005, 8), brass, 0.04, 0.012, 0, g).rotation.z = Math.PI/2; }
  { const p = onCoat(27, 0.135, 0.018), g = new THREE.Group(); CH.add(g); g.position.copy(p); g.rotation.y = -27*D;
    A(rbox(0.03, 0.085, 0.036, 0.007), capD, 0, 0, 0, g); rod(g, V(0.0, 0.03, 0), V(0.032, 0.03, 0), 0.02, capD, 14); rod(g, V(0.03, 0.03, 0), V(0.036, 0.03, 0), 0.0215, blk, 14); rod(g, V(0.0355, 0.03, 0), V(0.0375, 0.03, 0), 0.018, clear, 14); A(rbox(0.006, 0.014, 0.01, 0.002), blk, 0.016, -0.005, 0, g); A(rbox(0.034, 0.008, 0.04, 0.002), blk, 0, -0.036, 0, g); }
  for(let i=0;i<12;i++) A(rbox(0.012, 0.0025, 0.0025, 0.0008), brass, -0.11 + i*0.02, 0.071, -0.0215, J.hips.getObjectByName('mapcase'));
  for(let i=0;i<9;i++) for(const x of [-0.123, 0.123]) A(rbox(0.0025, 0.01, 0.0025, 0.0008), brass, x, -0.09 + i*0.017, -0.0222, J.hips.getObjectByName('mapcase'));
  for(let i=0;i<10;i++) xc(0.0024, 0.016, -0.026, 0.004 + 0.0125*Math.cos(i*36*D), 0.0125*Math.sin(i*36*D), blk);      // focus-wheel ribs
  for(let i=0;i<5;i++) for(const s of [-1,1]) A(rbox(0.03, 0.003, 0.004, 0.001), binoD, -0.004, -0.014 + i*0.007, 0.0695*s, R);   // prism housing grip ribs
  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
