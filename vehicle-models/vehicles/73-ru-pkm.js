// Russian motor-rifle PKM machine gunner — built on the shared jointed base figure (chain of THREE.Group bones,
// origin of each on the real joint centre). Lying prone behind a PKM on its bipod, 100-round box clipped under
// the receiver feeding a belt into the gun. Digital-style camo, 6B47-style helmet with headset, balaclava,
// olive plate carrier with PKM box pouches, knee pads, small assault pack. Axes: +X front, +Y up, +Z his right.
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
const BORE = 0.285;                                          // bore height above the ground on the bipod (m)
const POCKET = [0.06, 0.2, 0.14];                          // butt contact point in chest space (bulked shoulder pocket)
const BUTT = [-0.385, -0.035, 0];                            // butt-plate contact point in gun coordinates
const BIPOD = 0.57;
const SP = [8, 18, -2, 0];                                   // spine pitch, chest pitch, chest roll, chest yaw (deg)
const NK = [10, 0, -20, 30, 10, 82];                            // neck roll, yaw, pitch; head roll, yaw, pitch (deg)
const LEG = [-0.07];                                         // leg slope towards the ground
const LHS = [-0.235, -0.104, -0.05];                         // left wrist position under the buttstock (gun coords)                                          // bipod hinge station on the gun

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
  // prone: body laid along +X, belly down, chest propped up on the elbows, head raised to look along the gun
  J.hips.position.set(-0.55, 0.18, 0);
  J.hips.rotation.set(0, 0, -90*D);
  J.spine.rotation.set(0, 0, SP[0]*D);
  J.chest.rotation.set(SP[2]*D, SP[3]*D, SP[1]*D);
  J.neck.rotation.set(NK[0]*D, NK[1]*D, NK[2]*D, 'YXZ');
  J.head.rotation.set(NK[3]*D, NK[4]*D, NK[5]*D, 'YXZ');
  J.l_clavicle.rotation.set(0, 0, 0);
  J.r_clavicle.rotation.set(0, 0, 0);
  // legs: spread behind, left leg straight, right knee drawn slightly out; insteps on the ground, toes pointed back
  root.updateMatrixWorld(true);
  const tp = new THREE.Vector3();
  J.l_thigh.getWorldPosition(tp); ik2(J.l_thigh, J.l_shin, tp.clone().addScaledVector(V(-1, LEG[0], -0.2).normalize(), 0.822), V(0, -1, -0.1), LTH, LSH, -1);
  J.r_thigh.getWorldPosition(tp); ik2(J.r_thigh, J.r_shin, tp.clone().addScaledVector(V(-1, LEG[0], 0.42).normalize(), 0.79), V(0.1, -0.15, 1), LTH, LSH, -1);
  // feet turned out (heels in), inner edge of each boot towards the ground, toes pointing back and out
  const footQ = s => { const X = V(-0.62, -0.12, 0.78*s).normalize(), Y = new THREE.Vector3().crossVectors(V(0, s, 0), X).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
  setWQ(J.l_foot, footQ(-1)); setWQ(J.r_foot, footQ(1));
  root.updateMatrixWorld(true);
  // fingers: right index on the trigger, the rest wrapped round the grip / stock
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [30, 40] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 30*D;
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // gun frames: hand pose expressed in gun coordinates (x along bore, y up, z gun's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.112, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  // left hand cupped under the buttstock: palm up, thumb forward, fingers wrapping round the right side
  const LHinR = new THREE.Matrix4().makeBasis(V(1,0,0), V(0,0,-1), V(0,1,0)).setPosition(V(LHS[0], LHS[1], LHS[2]));
  // gun pose: level at bore height, butt-plate in the right shoulder pocket
  root.updateMatrixWorld(true);
  const pk = J.chest.localToWorld(V(...POCKET));
  const qR = new THREE.Quaternion();
  const org = pk.clone().sub(V(...BUTT));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.2, -1, 0.7), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const gunJ = joint('weapon', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(gunJ.position, gunJ.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = gunJ.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.2, -1, -0.7), LUA, LFA, 1);
  setWQ(J.l_hand, rq); root.updateMatrixWorld(true);
  const w = new THREE.Vector3(), f = k => { J[k].getWorldPosition(w); return w.toArray().map(v => +v.toFixed(3)); };
  const eyeW = J.head.localToWorld(V(0.088, 0.074, 0.032)), eyeG = gunJ.worldToLocal(eyeW.clone());
  J._dbg = {eyeInGun: eyeG.toArray().map(v=>+v.toFixed(3)), bore: +org.y.toFixed(3), pocket: pk.toArray().map(v=>+v.toFixed(3)), butt: gunJ.localToWorld(V(...BUTT)).toArray().map(v=>+v.toFixed(3)),
    lElbow: f('l_forearm'), rElbow: f('r_forearm'), lHand: f('l_hand'), rHand: f('r_hand'), rSh: f('r_upperarm'), head: f('head'), lTh: f('l_thigh'), lSh: f('l_shin'), rTh: f('r_thigh'), rShin: f('r_shin'), lFoot: f('l_foot'), rFoot: f('r_foot')};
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
  id:'ru-pkm', name:'Russian PKM Machine Gunner', nation:'Russia',
  role:'General-purpose machine gunner (PKM)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.userData.dbg = J._dbg;
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  function marpat(seed, base, cols, preview){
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
  // Russian-style digital camouflage: square pixel clusters on a grey-green base (own pattern, darker green)
  function digi(seed, base, cols, preview){
    let s = seed*7919 + 29; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 128, c = 2, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([col, count, len]) => { g.fillStyle = col;
      for(let k=0;k<count;k++){ let cx = Math.floor(r()*n/c), cy = Math.floor(r()*n/c);
        for(let j=0;j<len;j++){ const w = 1 + Math.floor(r()*3), h = 1 + Math.floor(r()*2);
          for(const ox of [-n,0,n]) for(const oy of [-n,0,n]) g.fillRect(cx*c+ox, cy*c+oy, w*c, h*c);
          cx += Math.floor(r()*3) - 1 + (r() < 0.35 ? 1 : 0); cy += Math.floor(r()*3) - 1; } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview];
    return m;
  }
  const uni = digi(17, '#58613f', [['#35422a', 48, 28], ['#413b2a', 34, 16], ['#6d7053', 20, 10], ['#1b1d16', 32, 7]], '#4a5337');
  const cover = digi(23, '#525c3c', [['#34412a', 44, 28], ['#3e3828', 32, 18], ['#686b4f', 18, 10], ['#1b1d16', 28, 8]], '#475034');
  const coy = paint(0x4a5134, sm());                                                    // olive plate carrier (plain, not camo)
  const coyD = paint(0x3a402a, sm()), web = paint(0x3f4530, sm());
  const tanM = paint(0x5a5f45, sm()), od = paint(0x4a5034, sm());
  const skin = paint(0xd09a78, sm({roughness:0.78})), skinD = paint(0xa87458, sm()), brow = M(0x5a4430, sm());
  const glove = paint(0x8a7a5a, sm()), gloveD = paint(0x5e5442, sm());
  const bootM = paint(0x272624, sm()), bootD = paint(0x1c1b1a, sm()), sole = M(0x161514, sm()), lace = M(0x2e2c28, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x2d2f30, sm({roughness:0.5})), gunD = M(0x1c1d1e, sm({roughness:0.6}));
  const fde = paint(0x8f7d5d, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x55585a, sm({roughness:0.4}));
  const lens = M(0x2b3439, sm({roughness:0.15})), glassM = M(0x3a5e6c, sm({roughness:0.15}));
  const team = mats.team;

  // ---------- geometry helpers ----------
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const isCamo = m => m === uni || m === cover || m === coy;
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
  // PELVIS / HIPS
  // =====================================================================
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
  A(lathe([[0.168,-0.078],[0.184,-0.07],[0.186,-0.05],[0.178,0.0],[0.168,0.05],[0.162,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // blouse skirt
  A(lathe([[0.18,-0.082],[0.19,-0.078],[0.19,-0.064],[0.186,-0.06]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // hem
  // front placket + buttons, side vents
  A(rbox(0.008, 0.13, 0.03, 0.003), uni, 0.128, -0.01, 0.006, H).rotation.y = 0;
  for(const y of [-0.05, 0.01]) add(C(0.006, 0.004, 10), blk, 0.133, y, 0.006, H).rotation.z = Math.PI/2;
  for(const s of [-1,1]) A(rbox(0.05, 0.004, 0.004, 0.0015), uni, -0.005, -0.06, 0.182*s, H);

  // =====================================================================
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  // collar (stand-up, open at front) + collar points
  A(lathe([[0.064,0.255],[0.07,0.262],[0.074,0.298],[0.071,0.309],[0.063,0.306]], 20).scale(0.95, 1, 1.05), uni, -0.004, 0, 0, CH);
  for(const s of [-1,1]){ const c = A(rbox(0.006, 0.03, 0.035, 0.003), uni, 0.068, 0.27, 0.035*s, CH); c.rotation.set(0, -0.5*s, -0.35); }

  const P = (...a) => { const m = plate(...a); if(isCamo(m.material)) cuv(m.geometry); return m; };
  // ---------- plate carrier ----------
  const FA = [0.116, 0.176], FO = [0.158, 0.192];                // front panel inner/outer ellipse (x,z)
  const BA = [0.116, 0.176], BO = [0.150, 0.190];
  const pc1 = P(crescent(FA[0], FA[1], FO[0], FO[1], -50, 50, 14), -0.118, 0.155, coy, CH, 0.008);
  P(crescent(FA[0], FA[1], FO[0]-0.002, FO[1], -34, 34, 10), 0.15, 0.205, coy, CH, 0.008);
  P(crescent(BA[0], BA[1], BO[0], BO[1], 130, 230, 14), -0.118, 0.17, coy, CH, 0.008);
  P(crescent(BA[0], BA[1], BO[0]-0.002, BO[1], 146, 214, 10), 0.165, 0.215, coy, CH, 0.008);
  for(const s of [-1,1]){ // cummerbund
    const t0 = s > 0 ? 44 : -136, t1 = s > 0 ? 136 : -44;
    P(crescent(0.112, 0.172, 0.128, 0.19, t0, t1, 14), -0.12, 0.06, coyD, CH, 0.005);
    for(const y of [-0.098, -0.06]) P(crescent(0.126, 0.188, 0.131, 0.194, t0+4, t1-4, 14), y, y+0.022, web, CH, 0.002); // MOLLE rows
    // team-colour segments along the side
    for(const tc of [66, 90, 114]){ const tt = s*tc; P(crescent(0.127, 0.189, 0.133, 0.196, tt-9, tt+9, 5), -0.012, 0.03, team, CH, 0.002); }
    // shoulder strap over each shoulder, pad and buckle
    const st = A(new THREE.TorusGeometry(0.128, 0.011, 8, 22, Math.PI), coy, 0.0, 0.158, 0.1*s, CH); st.scale.set(1.04, 1, 2.5);
    A(ell(0.07, 0.016, 0.034, 14, 8), coyD, -0.01, 0.282, 0.102*s, CH);
    A(rbox(0.024, 0.03, 0.05, 0.004), web, 0.132, 0.205, 0.1*s, CH).rotation.z = -0.6;
    A(rbox(0.02, 0.03, 0.05, 0.004), web, -0.13, 0.208, 0.1*s, CH).rotation.z = 0.6;
  }
  // front MOLLE rows (visible above/between pouches)
  for(const y of [0.012, 0.046, 0.08, 0.114]) P(crescent(FO[0]-0.004, FO[1], FO[0]+0.003, FO[1]+0.004, -44, 44, 12), y, y+0.022, web, CH, 0.002);
  // back MOLLE rows + drag handle
  for(const y of [-0.10, -0.066]) P(crescent(BO[0]-0.004, BO[1], BO[0]+0.003, BO[1]+0.004, 138, 222, 12), y, y+0.022, web, CH, 0.002);
  const dh = A(new THREE.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), web, -0.15, 0.205, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.2, 1.4);
  //__FRONT__
  // grenade pouches on right cummerbund, IFAK on left front, dump/utility pouch on left
  // spare 100-round PKM box pouch on the right cummerbund (front-right), flap with buckles
  onEll(A(rbox(0.075, 0.13, 0.13, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 62, -0.06, 0.036);
  onEll(A(rbox(0.08, 0.034, 0.136, 0.008), coyD, 0, 0, 0, CH), 0.128, 0.19, 62, 0.012, 0.038);
  for(const dz of [-0.035, 0.035]){ const b = onEll(A(rbox(0.008, 0.05, 0.018, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, 62, -0.01, 0.076); b.position.addScaledVector(V(-Math.sin(b.rotation.y), 0, -Math.cos(b.rotation.y)), dz);
    const k = onEll(A(rbox(0.01, 0.014, 0.022, 0.003), blk, 0, 0, 0, CH), 0.128, 0.19, 62, -0.035, 0.078); k.position.addScaledVector(V(-Math.sin(k.rotation.y), 0, -Math.cos(k.rotation.y)), dz); }
  onEll(A(rbox(0.055, 0.11, 0.08, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.026);
  onEll(A(rbox(0.008, 0.07, 0.03, 0.003), web, 0, 0, 0, CH), 0.128, 0.19, -58, -0.06, 0.054);    // pull tab
  onEll(A(rbox(0.004, 0.014, 0.06, 0.002), web, 0, 0, 0, CH), 0.128, 0.19, -58, 0.0, 0.054);
  // IFAK on back right with handle
  onEll(A(rbox(0.06, 0.12, 0.11, 0.012), coy, 0, 0, 0, CH), 0.128, 0.19, 140, -0.055, 0.03);
  onEll(A(rbox(0.012, 0.03, 0.04, 0.004), red(), 0, 0, 0, CH), 0.128, 0.19, 140, 0.004, 0.03);
  function red(){ return mats.red; }
  // radio pouch + AN/PRC-152-style radio on back left
  const radio = onEll(A(rbox(0.055, 0.12, 0.075, 0.01), coy, 0, 0, 0, CH), 0.128, 0.19, -142, -0.045, 0.03);
  const rg = new THREE.Group(); CH.add(rg); rg.position.copy(radio.position); rg.rotation.copy(radio.rotation);
  A(rbox(0.042, 0.06, 0.062, 0.006), gunD, 0.004, 0.07, 0, rg);
  add(C(0.009, 0.018, 10), blk, 0.004, 0.106, 0.016, rg); add(C(0.007, 0.016, 10), blk, 0.004, 0.106, -0.012, rg);
  add(C(0.007, 0.02, 8), blk, 0.004, 0.11, 0.0, rg);
  rod(rg, V(0.004, 0.118, 0), V(-0.02, 0.45, 0.02), 0.0028, blk, 6, 0.0018);
  add(new THREE.SphereGeometry(0.004, 8, 6), blk, -0.02, 0.45, 0.02, rg);
  // PTT cable from radio to left shoulder strap and the PTT button
  A(tube([V(-0.12, 0.08, -0.15), V(-0.11, 0.2, -0.12), V(-0.02, 0.29, -0.115), V(0.1, 0.25, -0.11), V(0.14, 0.17, -0.1)], 0.004, 24, 5), blk, 0, 0, 0, CH);
  A(rbox(0.016, 0.03, 0.03, 0.005), blk, 0.143, 0.165, -0.1, CH).rotation.z = -0.5;
  // 6Kh5-style bayonet in its sheath on the left cummerbund, handle up
  { const bg = new THREE.Group(); CH.add(bg); onEll(bg, 0.128, 0.19, -100, -0.06, 0.03);
    A(rbox(0.016, 0.17, 0.042, 0.006), M(0x2a2b27, sm()), 0, -0.03, 0, bg);                    // sheath
    A(rbox(0.02, 0.03, 0.05, 0.006), web, 0.004, 0.0, 0, bg);                                   // retention strap
    A(rbox(0.014, 0.016, 0.06, 0.004), blk, 0.0, 0.064, 0, bg);                                 // cross guard
    A(rbox(0.022, 0.1, 0.03, 0.009), M(0x3d3a33, sm()), 0.0, 0.122, 0, bg);                     // grip
    A(rbox(0.024, 0.014, 0.032, 0.004), metal, 0.0, 0.176, 0, bg); }                           // pommel
  // canteen pouch on the left rear cummerbund
  onEll(A(rbox(0.07, 0.14, 0.1, 0.02), coy, 0, 0, 0, CH), 0.128, 0.19, -118, -0.05, 0.03);
  onEll(A(rbox(0.074, 0.03, 0.104, 0.008), coyD, 0, 0, 0, CH), 0.128, 0.19, -118, 0.02, 0.032);
  onEll(A(rbox(0.008, 0.035, 0.02, 0.003), web, 0, 0, 0, CH), 0.128, 0.19, -118, 0.0, 0.07);
  // tourniquet on right shoulder strap front
  A(rbox(0.02, 0.07, 0.03, 0.006), blk, 0.135, 0.18, 0.118, CH).rotation.z = -0.55;

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const gaiter = paint(0x3f4433, sm({roughness:0.95}));                            // knit neck gaiter pulled down round the neck
  A(lathe([[0.066,-0.03],[0.068,0.0],[0.066,0.04],[0.064,0.08],[0.063,0.11],[0.06,0.128],[0.054,0.134]], 18).scale(0.98, 1, 1.02), gaiter, 0.002, 0, 0, NK);
  for(const y of [0.0, 0.05]) A(new THREE.TorusGeometry(0.066, 0.004, 4, 18), gaiter, 0.002, y, 0, NK).rotation.x = Math.PI/2;
  const HD = J.head;
  const bala = paint(0x2a2c26, sm({roughness:0.95})), balaD = paint(0x1f201c, sm());   // knit balaclava, only the eye slot open
  A(ell(0.098, 0.112, 0.079, 24, 16), bala, 0.008, 0.088, 0, HD);                  // cranium
  A(ell(0.072, 0.074, 0.065, 20, 14), bala, 0.024, 0.036, 0, HD);                   // jaw / lower face
  A(ell(0.026, 0.021, 0.03, 12, 8), bala, 0.08, -0.004, 0, HD);                     // chin
  for(const s of [-1,1]){
    A(ell(0.02, 0.016, 0.024, 10, 8), bala, 0.072, 0.056, 0.045*s, HD);             // cheekbones
    A(ell(0.017, 0.03, 0.009, 10, 8), bala, -0.006, 0.072, 0.08*s, HD);            // ears
    A(ell(0.009, 0.018, 0.004, 8, 6), balaD, -0.003, 0.072, 0.087*s, HD);
  }
  A(ell(0.028, 0.016, 0.066, 14, 8), bala, 0.086, 0.098, 0, HD);                   // brow ridge
  A(ell(0.018, 0.026, 0.011, 10, 8), bala, 0.1, 0.06, 0, HD).rotation.z = -0.3;     // nose bridge
  A(ell(0.012, 0.011, 0.014, 10, 8), bala, 0.111, 0.044, 0, HD);                     // nose tip
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.42*Math.PI).scale(0.1, 0.114, 0.081), balaD, 0.008, 0.088, 0, HD); // cropped hair at the back
  A(rbox(0.008, 0.007, 0.034, 0.003), balaD, 0.092, 0.017, 0, HD);                  // mouth
  // eyes, stubble along the jaw, moustache
  for(const s of [-1,1]){ A(ell(0.008, 0.006, 0.011, 8, 6), M(0xe8e2d6, sm()), 0.094, 0.079, 0.032*s, HD);
    A(new THREE.SphereGeometry(0.0045, 8, 6), M(0x4a3626, sm()), 0.101, 0.079, 0.032*s, HD); }
  A(ell(0.03, 0.022, 0.07, 16, 10), skin, 0.086, 0.081, 0, HD);                         // skin showing in the eye slot
  A(rbox(0.012, 0.006, 0.12, 0.003), balaD, 0.098, 0.096, 0, HD);                        // slot upper hem
  A(rbox(0.012, 0.006, 0.12, 0.003), balaD, 0.1, 0.063, 0, HD);                          // slot lower hem
  for(const y of [0.0, 0.03]) A(rbox(0.006, 0.004, 0.06, 0.002), balaD, 0.085 + y*0.4, 0.0 + y, 0, HD);   // knit ribs over the mouth
  // ---------- helmet (6B47-style with digital cover) ----------
  const hc = V(0.006, 0.106, 0), ha = 0.135, hb = 0.13, hcz = 0.12;
  const thMax = ph => 1.69 - 0.15*Math.cos(ph) - 0.07*Math.pow(Math.sin(ph), 2);
  const hpt = (ph, th, k=1) => V(hc.x + ha*k*Math.sin(th)*Math.cos(ph), hc.y + hb*k*Math.cos(th), hc.z + hcz*k*Math.sin(th)*Math.sin(ph));
  function shell(k, dth){
    const nP = 40, nT = 14, pos = [], idx = [];
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const ph = j/nP*Math.PI*2, th = i/nT*(thMax(ph)-dth);
      const p = hpt(ph, Math.max(th, 0.0001), k); pos.push(p.x - hc.x, p.y - hc.y, p.z - hc.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const hm = new THREE.MeshStandardMaterial({color:KIT.lin(0x4a4a3c), roughness:0.8, side:THREE.DoubleSide});
  add(shell(1, 0), hm, hc.x, hc.y, hc.z, HD);
  const cvM = cover.clone(); cvM.side = THREE.DoubleSide; cvM.userData = cover.userData;
  add(cuv(shell(1.012, 0.035)), cvM, hc.x, hc.y, hc.z, HD);
  const rimPts = []; for(let j=0;j<48;j++){ const ph = j/48*Math.PI*2; rimPts.push(hpt(ph, thMax(ph), 1.003)); }
  add(tube(rimPts, 0.0045, 72, 6, true), M(0x333229, sm()), 0, 0, 0, HD);
  // elastic band all round, with a team-colour band on each side
  const band = (p0, p1, k, mat, r) => { const pts = []; for(let j=0;j<=16;j++){ const ph = p0 + (p1-p0)*j/16; pts.push(hpt(ph, 1.2, k)); } return add(tube(pts, r, 24, 5), mat, 0, 0, 0, HD); };
  band(0, Math.PI*2, 1.02, od, 0.005);
  for(const s of [-1,1]) band(s*58*D, s*122*D, 1.035, team, 0.0075);
  // centre seam over the top
  const seam = []; for(let i=0;i<=12;i++){ const th = -thMax(0)+0.06 + i/12*(thMax(0)+thMax(Math.PI)-0.12); seam.push(hpt(th < 0 ? 0 : Math.PI, Math.abs(th), 1.016)); }
  A(tube(seam, 0.0028, 24, 4), cover, 0, 0, 0, HD);
  // GSSh-01-style active headset: ear cups under the helmet rim, headband, mic boom on the left
  for(const k of [-1,1]){
    const eg = new THREE.Group(); HD.add(eg); eg.position.set(-0.008, 0.064, 0.086*k);
    A(ell(0.045, 0.052, 0.03, 16, 10), M(0x2f3129, sm()), 0, 0, 0.016*k, eg);               // cup
    A(ell(0.034, 0.042, 0.012, 14, 8), M(0x23241f, sm()), 0, 0, 0.042*k, eg);               // cover plate
    add(C(0.006, 0.01, 8), M(0x55585a, sm()), 0.02, 0.025, 0.044*k, eg).rotation.x = Math.PI/2;   // volume knob
    A(rbox(0.016, 0.06, 0.008, 0.003), M(0x23241f, sm()), 0, 0.05, 0.02*k, eg);              // yoke to the headband
  }
  { const hbp = []; for(let j=0;j<=12;j++){ const a = (-1 + j/6)*Math.PI/2; hbp.push(V(-0.01, 0.12 + 0.03*Math.cos(a), 0.092*Math.sin(a))); }
    add(tube(hbp, 0.006, 20, 5), M(0x23241f, sm()), 0, 0, 0, HD); }                      // headband under the helmet
  rod(HD, V(0.0, 0.05, -0.122), V(0.08, 0.02, -0.075), 0.003, blk, 6);                  // mic boom
  add(new THREE.SphereGeometry(0.008, 8, 6), M(0x1b1b1b, sm()), 0.083, 0.019, -0.072, HD);
  // cover details: rear flap with bungee loops, cover drawstring toggle
  const cp = hpt(Math.PI, 1.3, 1.02), cg = new THREE.Group(); HD.add(cg); cg.position.copy(cp);
  cg.quaternion.setFromUnitVectors(V(1,0,0), cp.clone().sub(hc).normalize());
  A(rbox(0.01, 0.05, 0.11, 0.004), cover, 0.004, 0, 0, cg);
  for(const z of [-0.035, 0.035]) A(rbox(0.008, 0.012, 0.02, 0.003), od, 0.01, 0.018, z, cg);
  A(rbox(0.012, 0.02, 0.014, 0.004), blk, 0.012, -0.02, 0, cg);
  // blank velcro patch on top front
  const vp = hpt(0, 0.55, 1.02), vg = A(rbox(0.006, 0.04, 0.05, 0.003), tanM, vp.x, vp.y, vp.z, HD); vg.quaternion.setFromUnitVectors(V(1,0,0), vp.clone().sub(hc).normalize());
  // chinstrap (H-harness) + chin cup
  for(const s of [-1,1]){
    const fr = hpt(s*62*D, thMax(s*62*D) - 0.02, 0.97), bk = hpt(s*128*D, thMax(s*128*D) - 0.02, 0.97), jn = V(0.022, 0.03, 0.072*s), ch = V(0.064, -0.03, 0.036*s);
    strap(HD, fr, jn, 0.012, 0.003, web, V(0.2, 0, s));
    strap(HD, bk, jn, 0.012, 0.003, web, V(-0.2, 0, s));
    strap(HD, jn, ch, 0.012, 0.003, web, V(0.3, -0.6, s));
    A(rbox(0.016, 0.022, 0.006, 0.002), blk, jn.x, jn.y, jn.z + 0.003*s, HD);
  }
  A(ell(0.026, 0.014, 0.036, 12, 8), web, 0.075, -0.03, 0, HD);

  // =====================================================================
  // ARMS and HANDS
  // =====================================================================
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
  // LEGS and BOOTS
  // =====================================================================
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
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    A(lathe([[0.05,-0.258],[0.059,-0.252],[0.061,-0.236],[0.058,-0.218],[0.053,-0.2]], 18).scale(1.12, 1, 1), uni, 0, 0, 0, SH); // bloused hem
    // knee pad
    A(rbox(0.026, 0.14, 0.1, 0.012), coyD, 0.054, -0.035, 0, SH);                  // pad body
    A(ell(0.03, 0.075, 0.052, 16, 10), M(0x1e1f1c, sm({roughness:0.5})), 0.068, -0.035, 0, SH);   // hard cap
    A(rbox(0.006, 0.024, 0.06, 0.002), M(0x33342f, sm()), 0.097, -0.035, 0, SH);   // cap ridge
    for(const k of [-1,1]) A(rbox(0.01, 0.02, 0.012, 0.003), blk, 0.07, -0.035, 0.05*k, SH);   // strap anchors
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

  const R = J.weapon;
  // =====================================================================
  // PKM (parented to the right hand through 'weapon'): x along the bore, origin at the pistol grip station.
  // 1.19 m overall, butt-plate at x=-0.385, muzzle at x=+0.805
  // =====================================================================
  const along = m => { m.rotation.z = -Math.PI/2; return m; };
  const steel = M(0x2c2e2f, sm({roughness:0.45})), steelD = M(0x1d1e1f, sm({roughness:0.55})), poly = M(0x2a2420, sm({roughness:0.7}));
  const brass = M(0xb08a45, sm({roughness:0.35, metalness:0.4})), bullet = M(0x9a6a3c, sm({roughness:0.4, metalness:0.3})), linkM = M(0x3a3b38, sm({roughness:0.4}));
  // receiver: stamped body with ribs, rear trunnion, feed tray cover and latch
  A(rbox(0.36, 0.07, 0.05, 0.005), steel, 0.1, -0.012, 0, R);
  for(const s of [-1,1]){ A(rbox(0.3, 0.012, 0.004, 0.0015), steelD, 0.11, -0.02, 0.026*s, R);
    for(const x of [-0.04, 0.03, 0.24]) add(C(0.005, 0.054, 8), M(0x55585a, sm()), x, -0.03, 0, R).rotation.x = Math.PI/2; }
  A(rbox(0.04, 0.08, 0.054, 0.006), steelD, -0.08, -0.015, 0, R);                       // rear trunnion
  A(rbox(0.21, 0.022, 0.054, 0.004), steel, 0.155, 0.034, 0, R);                          // feed cover
  for(let i=0;i<4;i++) A(rbox(0.004, 0.004, 0.056, 0.001), steelD, 0.08 + i*0.04, 0.045, 0, R);   // cover ribs
  A(rbox(0.022, 0.014, 0.03, 0.004), steelD, 0.04, 0.05, 0, R);                           // cover latch
  A(rbox(0.06, 0.012, 0.03, 0.003), steelD, 0.005, 0.03, 0, R);                           // rear sight base
  A(rbox(0.05, 0.006, 0.02, 0.002), steelD, 0.01, 0.04, 0, R).rotation.z = 0.08;          // sight leaf
  A(rbox(0.07, 0.04, 0.012, 0.003), steelD, 0.17, -0.005, 0.03, R);                       // feed port (right)
  A(rbox(0.05, 0.03, 0.01, 0.003), steelD, 0.17, -0.01, -0.03, R);                        // link ejection port (left)
  A(rbox(0.026, 0.016, 0.03, 0.004), steelD, 0.07, -0.03, 0.04, R);                       // charging handle (right)
  A(rbox(0.05, 0.016, 0.06, 0.004), steelD, 0.0, -0.05, 0, R);                            // grip frame
  // pistol grip, trigger guard, trigger, safety
  extrude([[0.022,-0.052],[0.066,-0.052],[0.056,-0.08],[0.038,-0.17],[-0.006,-0.17],[0.004,-0.125],[0.012,-0.08]], 0.03, poly, 0, R, 0.005);
  for(let i=0;i<5;i++) A(rbox(0.004, 0.003, 0.032, 0.001), steelD, 0.014 + i*0.004, -0.095 - i*0.015, 0, R).rotation.z = -0.25;
  A(rbox(0.07, 0.006, 0.012, 0.002), steel, 0.085, -0.088, 0, R);
  A(rbox(0.006, 0.036, 0.01, 0.002), steel, 0.118, -0.07, 0, R);
  A(rbox(0.004, 0.024, 0.006, 0.0015), steelD, 0.08, -0.066, 0, R).rotation.z = 0.2;
  A(rbox(0.03, 0.008, 0.004, 0.002), steelD, 0.03, -0.045, 0.028, R);                     // safety lever
  // skeleton buttstock with a cut-out, rubber butt-plate
  { const sh = new THREE.Shape(); sh.moveTo(-0.06, 0.018); sh.lineTo(-0.37, 0.022); sh.lineTo(-0.38, 0.012); sh.lineTo(-0.38, -0.11); sh.lineTo(-0.36, -0.118); sh.lineTo(-0.3, -0.1); sh.lineTo(-0.06, -0.04); sh.lineTo(-0.06, 0.018);
    const ho = new THREE.Path(); ho.moveTo(-0.13, -0.005); ho.lineTo(-0.335, -0.002); ho.lineTo(-0.345, -0.012); ho.lineTo(-0.345, -0.075); ho.lineTo(-0.33, -0.085); ho.lineTo(-0.15, -0.04); ho.lineTo(-0.13, -0.005); sh.holes.push(ho);
    const g = new THREE.ExtrudeGeometry(sh, {depth:0.034, bevelEnabled:true, bevelThickness:0.004, bevelSize:0.004, bevelSegments:1}); g.translate(0, 0, -0.017);
    add(g, poly, 0, 0, 0, R); }
  A(rbox(0.012, 0.14, 0.044, 0.005), rub, -0.388, -0.046, 0, R);                          // butt-plate
  A(rbox(0.05, 0.012, 0.038, 0.004), poly, -0.27, 0.026, 0, R);                           // cheek rest
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), M(0x55585a, sm()), -0.3, -0.09, -0.02, R).rotation.y = Math.PI/2;   // rear sling swivel
  // barrel with carrying handle, gas cylinder, gas block, front sight, slotted flash hider
  along(add(C(0.0125, 0.53, 14), steel, 0.545, 0, 0, R));
  along(add(C(0.016, 0.05, 14), steelD, 0.3, 0, 0, R));                                  // barrel trunnion / lock
  along(add(C(0.011, 0.38, 12), steel, 0.39, -0.03, 0, R));                               // gas cylinder
  A(rbox(0.03, 0.05, 0.03, 0.005), steelD, 0.585, -0.016, 0, R);                          // gas block
  add(C(0.006, 0.026, 8), steelD, 0.585, -0.022, -0.022, R).rotation.x = Math.PI/2;       // gas regulator
  A(rbox(0.024, 0.02, 0.022, 0.004), steelD, 0.72, 0.016, 0, R);                          // front sight base
  A(rbox(0.006, 0.034, 0.016, 0.002), steelD, 0.72, 0.04, 0, R);                          // front sight post / ears
  along(add(C(0.0145, 0.07, 14), steelD, 0.77, 0, 0, R));
  for(let i=0;i<4;i++){ const sl = A(rbox(0.05, 0.004, 0.0302, 0.001), M(0x111111, sm()), 0.775, 0, 0, R); sl.rotation.x = i*Math.PI/4; }
  // carrying handle on the barrel
  A(rbox(0.03, 0.02, 0.03, 0.004), steelD, 0.37, 0.014, 0, R);
  { const hg = add(new THREE.TorusGeometry(0.045, 0.008, 6, 14, Math.PI), M(0x5a3a26, sm({roughness:0.7})), 0.37, 0.03, 0.0, R); hg.rotation.set(Math.PI/2, 0, 0); hg.position.z = 0.0; hg.rotation.y = 0; hg.rotation.x = -Math.PI/2; }
  // front sling swivel (left of the gas block) and a slack sling looping down to the stock swivel
  A(new THREE.TorusGeometry(0.01, 0.0028, 6, 10), M(0x55585a, sm()), 0.55, -0.036, -0.022, R).rotation.y = 0.2;
  A(tube([V(0.55, -0.044, -0.026), V(0.47, -0.14, -0.045), V(0.36, -0.17, -0.055), V(0.26, -0.1, -0.045), V(0.22, -0.035, -0.031)], 0.006, 30, 4), od, 0, 0, 0, R);   // sling, rear end rolled and clipped to the receiver
  A(rbox(0.018, 0.024, 0.01, 0.003), blk, 0.54, -0.05, -0.026, R);
  A(rbox(0.03, 0.03, 0.016, 0.004), od, 0.22, -0.035, -0.032, R); A(rbox(0.012, 0.034, 0.02, 0.003), blk, 0.22, -0.035, -0.036, R);
  // bipod hinge block under the gas block (legs added after BULK so their feet meet the ground)
  A(rbox(0.04, 0.02, 0.04, 0.005), steelD, BIPOD, -0.048, 0, R);
  add(C(0.006, 0.07, 8), M(0x55585a, sm()), BIPOD, -0.052, 0, R).rotation.x = Math.PI/2;
  // 100-round box clipped under the right side of the receiver, belt rising into the feed port
  const bx = new THREE.Group(); R.add(bx); bx.position.set(0.16, -0.075, 0.042);
  A(rbox(0.2, 0.012, 0.03, 0.003), steelD, 0, 0.034, -0.012, bx);                        // mounting bracket
  A(rbox(0.19, 0.13, 0.068, 0.006), M(0x3f4430, sm({roughness:0.6})), 0, -0.04, 0.03, bx);   // box
  A(rbox(0.19, 0.006, 0.07, 0.002), M(0x333827, sm()), 0, 0.022, 0.03, bx);              // lid
  for(const x of [-0.07, 0.07]) A(rbox(0.012, 0.13, 0.07, 0.003), M(0x333827, sm()), x, -0.04, 0.031, bx);   // stiffening ribs
  A(rbox(0.06, 0.012, 0.012, 0.003), steelD, 0, 0.02, 0.066, bx);                        // lid latch
  A(new THREE.TorusGeometry(0.018, 0.003, 6, 10, Math.PI), steelD, 0, 0.03, 0.03, bx).rotation.y = 0;   // carry loop
  // belt: rounds lying across the belt, in links, on a curve from the box mouth to the feed port
  { const path = new THREE.CatmullRomCurve3([V(0.17, -0.05, 0.085), V(0.17, -0.03, 0.118), V(0.17, 0.0, 0.11), V(0.17, 0.012, 0.075), V(0.17, 0.006, 0.038)]);
    const n = 8;
    for(let i=0;i<n;i++){ const t = (i + 0.5)/n, p = path.getPoint(t);
      const c = along(add(C(0.0062, 0.05, 10, 0.007), brass, p.x - 0.012, p.y, p.z, R));          // case
      along(add(C(0.0072, 0.003, 10), brass, p.x - 0.038, p.y, p.z, R));                         // rim
      along(add(C(0.0039, 0.026, 8, 0.0012), bullet, p.x + 0.026, p.y, p.z, R));                 // bullet
      along(add(C(0.0074, 0.012, 10), linkM, p.x - 0.0, p.y, p.z, R));                           // link
    }
    A(tube([path.getPoint(0), path.getPoint(0.25), path.getPoint(0.5), path.getPoint(0.75), path.getPoint(1)], 0.0028, 20, 4), linkM, -0.012, 0, 0, R);   // link spine
  }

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
  // PKM bipod: legs from the hinge block down to the lowest point of the body (the ground)
  // =====================================================================
  {
    root.updateMatrixWorld(true);
    let gmin = Infinity; root.traverse(o => { if(o.isMesh){ let b = o.parent; while(b && b !== R && b !== root) b = b.parent; if(b !== R) gmin = Math.min(gmin, new THREE.Box3().setFromObject(o).min.y); } });
    const LL = 0.31;
    for(const k of [-1,1]){
      const hL = V(BIPOD, -0.056, 0.022*k), hW = R.localToWorld(hL.clone());
      const dy = hW.y - (gmin + 0.012), dz = 0.13, dx = Math.sqrt(Math.max(0.001, LL*LL - dy*dy - dz*dz));
      const fW = V(hW.x + dx, gmin + 0.012, hW.z + dz*k), fL = R.worldToLocal(fW.clone());
      rod(R, hL, fL, 0.0075, steel, 8);                                                           // leg
      const mid = hL.clone().lerp(fL, 0.55); rod(R, hL.clone().lerp(fL, 0.3), mid, 0.0095, steelD, 8);   // telescoping sleeve
      add(C(0.011, 0.012, 8), steelD, mid.x, mid.y, mid.z, R);                                    // leg lock collar
      const ft = A(rbox(0.04, 0.012, 0.022, 0.003), steelD, fL.x + 0.008, fL.y - 0.004, fL.z, R); ft.rotation.y = -0.4*k;   // spade foot
      add(new THREE.SphereGeometry(0.009, 8, 6), steelD, hL.x, hL.y, hL.z, R);                     // hinge knuckle
    }
  }
  // =====================================================================
  // small assault pack on the vest back with compression straps (added after BULK, in bulked chest space)
  // =====================================================================
  {
    const bp = new THREE.Group(); CH.add(bp); bp.position.set(-0.205, 0.05, 0); bp.rotation.y = Math.PI;   // local +X = backwards
    A(rbox(0.1, 0.32, 0.25, 0.03), uni, 0.05, 0, 0, bp);                                     // body
    A(rbox(0.04, 0.14, 0.2, 0.015), uni, 0.112, -0.06, 0, bp);                              // front pocket
    A(rbox(0.006, 0.005, 0.18, 0.002), blk, 0.133, 0.012, 0, bp);                            // pocket zip
    A(rbox(0.06, 0.04, 0.22, 0.014), uni, 0.05, 0.17, 0, bp);                               // lid
    for(const z of [-0.07, 0.07]){ A(rbox(0.11, 0.012, 0.022, 0.003), web, 0.06, 0.08, z, bp);   // compression straps
      A(rbox(0.012, 0.022, 0.026, 0.003), blk, 0.112, 0.08, z, bp);
      A(rbox(0.02, 0.3, 0.03, 0.004), web, 0.004, 0, z*1.4, bp); }                          // shoulder-strap bases
    const hd = A(new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI), web, 0.04, 0.2, 0, bp); hd.rotation.y = Math.PI/2;
    for(const z of [-0.1, 0.1]) strap(CH, V(-0.21, 0.19, z), V(-0.08, 0.31, z*1.6), 0.03, 0.005, web, V(-0.6, 1, 0));
    // MOLLE webbing rows on the pocket
    for(const y of [-0.1, -0.06]) A(rbox(0.004, 0.012, 0.2, 0.002), web, 0.133, y, 0, bp);
  }
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
