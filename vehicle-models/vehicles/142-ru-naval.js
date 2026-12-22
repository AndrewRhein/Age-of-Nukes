// Russian naval infantry rifleman — lean young marine coming ashore: long low stride, AK-12 up at the shoulder,
// black beret, striped undershirt at the neck, orange foam life vest over digital-camo fatigues, tall sea boots.
// Same jointed skeleton as the base marine. Axes: +X front, +Y up, +Z his right.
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
const VFGX = 0.33;                                           // vertical foregrip position on the rifle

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
  // body attitude: long stride, knees bent, weight forward, left side leading, head over the sights
  J.hips.position.set(0, 0.815, 0);
  J.hips.rotation.set(0, -18*D, -7*D);
  J.spine.rotation.set(0, -7*D, -8*D);
  J.chest.rotation.set(0, -7*D, -6*D);
  J.neck.rotation.set(3*D, 13*D, 2*D);
  J.head.rotation.set(3*D, 17*D, 13*D);
  J.l_clavicle.rotation.set(0, -18*D, 0);
  J.r_clavicle.rotation.set(0, 4*D, 0);
  // left foot flat in front, right foot trailing on its toes
  ik2(J.l_thigh, J.l_shin, V(0.30, 0.095, -0.125), V(1, 0, -0.10), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.40, 0.165, 0.14), V(1, 0, 0.30), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 5*D, 0)); setWQ(J.r_foot, qEuler(0, -14*D, -30*D, 'YZX')); J.r_toes.rotation.set(0, 0, 30*D);
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = {index: s > 0 ? [6, 4] : [70, 80], middle: [76, 88], ring: [80, 88], pinky: [84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*62*D, 0, 34*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*34*D, 0, 0);
  }
  // rifle frames: hand pose expressed in rifle coordinates (x along bore, y up, z rifle's right)
  function handInRifle(gc, up, beta, s, off){
    const X = up.clone().normalize();
    const Z = V(0,0,1); Z.sub(X.clone().multiplyScalar(Z.dot(X))).normalize(); Z.applyAxisAngle(X, beta);
    const Y = new THREE.Vector3().crossVectors(Z, X);
    const m = new THREE.Matrix4().makeBasis(X, Y, Z);
    const w = gc.clone().sub(off.clone().applyMatrix4(m));
    m.setPosition(w); return m;
  }
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -6*D, 1, V(-0.004, -0.072, -0.031));
  const LHinR = handInRifle(V(VFGX, -0.090, 0), V(0.0, 1, 0), -38*D, -1, V(0.006, -0.073, 0.031));
  // rifle level at the shoulder, pointing where he is going
  const B = J.chest.localToWorld(V(0.196, 0.185, 0.118));
  const qR = qEuler(4*D, 5*D, -3*D, 'YZX');
  const org = B.clone().sub(V(-0.262, -0.04, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.1, -0.9, 0.95), LUA, LFA, 1);   // elbow flared out from the ribs
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(0.1, -1, -0.75), LUA, LFA, 1);   // elbow flared out from the ribs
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
  id:'ru-naval', nation:'Russia', name:'Naval Infantry Rifleman',
  role:'Amphibious assault rifleman, AK-12 and life vest (jointed, ready to animate)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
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
  // green digital fatigues
  const uni = marpat(17, '#55633f', [['#36442a', 40, 8], ['#6f6a45', 26, 6], ['#20251c', 26, 4], ['#7d8058', 14, 3]], '#4a5737');
  const cover = uni;
  const org = paint(0xc9622a, sm()), orgD = paint(0xa94c1f, sm()), orgL = paint(0xd97a3a, sm()), refl = M(0xc9ccc6, sm({roughness:0.3}));
  const coy = paint(0x4b5138, sm()), coyD = paint(0x3c412e, sm()), web = paint(0x34362f, sm());
  const skin = paint(0xd3a184, sm({roughness:0.78})), skinD = paint(0xb27a62, sm()), brow = M(0x5a4030, sm()), hair = paint(0x6b4d36, sm());
  const mudG = paint(0x5f6a48, sm());
  const glove = paint(0x55584f, sm()), gloveD = paint(0x3a3d38, sm());
  const bootM = paint(0x4a4742, sm()), bootD = paint(0x37342f, sm()), sole = M(0x25231f, sm()), lace = M(0x77705f, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x3a3d3f, sm({roughness:0.5})), gunD = M(0x25282a, sm({roughness:0.6}));
  const poly = paint(0x43463f, sm()), rub = M(0x1d1d1d, sm()), metal = M(0x6a6d6f, sm({roughness:0.4}));
  const glassM = M(0x3a5e6c, sm({roughness:0.15})), felt = paint(0x2b2c30, sm()), leather = M(0x17181a, sm({roughness:0.45}));
  const rope = paint(0xb7a57c, sm()), sheath = paint(0x46483f, sm());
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

  const DS = m => { const c = m.clone(); c.side = THREE.DoubleSide; c.userData = m.userData; return c; };
  // ring surface: rings listed bottom to top, P(ph, ring) -> point
  function surf(rings, P, nP=40){ const pos = [], idx = [];
    rings.forEach(r => { for(let j=0;j<=nP;j++){ const p = P(j/nP*Math.PI*2, r); pos.push(p.x, p.y, p.z); } });
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, b = a+1, c = a+nP+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // soft beret: leather band, crown pulled down to one side (side = +1 his right), badge and team band
  function beret(HD, side, felt, edge, o){
    const P = (ph, r) => { const k = r[0], h = r[1], f = Math.min(1, h/0.06), w = Math.max(0, side*Math.sin(ph))*Math.min(1, k);
      const lift = o.lift*f*Math.min(1, k)*Math.pow(Math.max(0, Math.cos(ph + side*0.5)), 2);
      return V(0.004 + 0.106*k*Math.cos(ph) - 0.012*f*k*(Math.cos(ph) < 0 ? 1 : 0), 0.119 + 0.010*Math.cos(ph)*Math.min(1, k) + h*1.07 + lift - o.drop*w*f, 0.0885*k*Math.sin(ph) + side*o.flop*w*f); };
    A(surf([[0.97,-0.002],[1.02,0.02],[1.12,0.03],[1.24,0.044],[1.25,0.056],[1.16,0.069],[0.92,0.08],[0.6,0.086],[0.3,0.088],[0.0,0.0885]], P), DS(felt), 0, 0, 0, HD);
    A(surf([[1.0,-0.004],[1.045,-0.003],[1.05,0.004],[1.0,0.005]], P), DS(edge), 0, 0, 0, HD);
    A(surf([[1.0,0.004],[1.052,0.005],[1.062,0.012],[1.05,0.021],[1.0,0.022]], P), DS(team), 0, 0, 0, HD);
    // soft creases running into the drape
    for(const a of [0.55, 1.15, 1.75]){ const pts = []; for(const r of [[1.2,0.064],[1.0,0.0785],[0.75,0.084],[0.45,0.0885]]) pts.push(P(side*a, r)); A(tube(pts, 0.0035, 12, 5), felt, 0, 0, 0, HD); }
    const bp = P(-side*0.42, [1.17, 0.043]), bg = new THREE.Group(); HD.add(bg); bg.position.copy(bp).add(V(0.005, 0.004, 0)); bg.rotation.set(0, side*0.42, 0.12);
    A(ell(0.007, 0.021, 0.0165, 14, 8), mats.brass, 0.0, 0, 0, bg); A(ell(0.006, 0.011, 0.0085, 10, 6), edge, 0.004, 0, 0, bg);
    for(const z of [-0.006, 0.006]){ const t = A(rbox(0.002, 0.04, 0.007, 0.001), edge, -0.115*1.02, 0.09, z, HD); t.rotation.set(z*30, 0, 0.12); }   // ribbon tails
  }
  function eyes(HD, iris, lid, squint){ for(const s of [-1,1]){
    A(ell(0.009, 0.0085, 0.0145, 14, 10), M(0xe9e4da, sm({roughness:0.4})), 0.0965, 0.078, 0.031*s, HD);
    A(ell(0.004, 0.0058, 0.0058, 10, 8), iris, 0.1035, 0.078, 0.030*s, HD); A(ell(0.0025, 0.0028, 0.0028, 8, 6), blk, 0.1063, 0.078, 0.030*s, HD);
    A(ell(0.011, 0.006, 0.0165, 12, 8), lid, 0.0968, 0.0868 - squint, 0.031*s, HD); A(ell(0.0095, 0.0035, 0.015, 12, 6), lid, 0.0965, 0.0695 + squint*0.5, 0.031*s, HD); } }
  // curved AK magazine: arc of slabs from (x0,y0), bending forward
  function akMag(R, x0, y0, n, len, a0, da, w, d, mat, rib){
    const g = new THREE.Group(); R.add(g); const c = [[x0, y0]]; let a = a0;
    for(let i=0;i<n;i++){ c.push([c[i][0] + Math.sin(a)*len/n, c[i][1] - Math.cos(a)*len/n]); a += da/n; }
    const f = [], b = []; c.forEach((p, i) => { const t = a0 + da*i/n; f.push([p[0] + Math.cos(t)*w/2, p[1] + Math.sin(t)*w/2]); b.push([p[0] - Math.cos(t)*w/2, p[1] - Math.sin(t)*w/2]); });
    extrude(f.concat(b.reverse()), d, mat, 0, g, 0.003);
    for(let i=1;i<n;i++){ const t = a0 + da*i/n; A(rbox(w*0.86, 0.005, d+0.006, 0.0015), rib, c[i][0], c[i][1], 0, g).rotation.z = t; }
    const e = c[n]; A(rbox(w+0.012, 0.012, d+0.008, 0.003), rib, e[0], e[1], 0, g).rotation.z = a0 + da; return g; }
  const hx = (r, h, mat, x, y, z, p, n=12) => { const m = add(C(r, h, n), mat, x, y, z, p); m.rotation.z = Math.PI/2; return m; };   // cylinder along x
  const hz = (r, h, mat, x, y, z, p, n=10) => { const m = add(C(r, h, n), mat, x, y, z, p); m.rotation.x = Math.PI/2; return m; };   // cylinder along z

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
  // belt with plain buckle, AK magazine pouches on the hips, dump pouch behind, coiled landing rope on the left
  plate(crescent(0.100, 0.150, 0.137, 0.193, 0, 359.9, 40), 0.028, 0.072, web, H, 0.003);
  A(rbox(0.012, 0.05, 0.062, 0.004), metal, 0.138, 0.05, 0, H); A(rbox(0.008, 0.026, 0.04, 0.003), blk, 0.144, 0.05, 0, H);
  const hp = (geo, mat, th, y, out) => { const m = onEll(A(geo, mat, 0, 0, 0, H), 0.137, 0.193, th, y, out); m.position.x -= 0.004; return m; };
  for(const th of [-62, 58, 84]){
    hp(rbox(0.045, 0.125, 0.064, 0.008), coy, th, 0.012, 0.018); hp(rbox(0.051, 0.036, 0.069, 0.006), coyD, th, 0.066, 0.020);
    hp(rbox(0.006, 0.05, 0.018, 0.002), web, th, 0.044, 0.046); hp(rbox(0.006, 0.012, 0.022, 0.002), blk, th, 0.022, 0.046); }
  hp(rbox(0.07, 0.13, 0.13, 0.018), coy, 165, 0.0, 0.03); hp(rbox(0.074, 0.035, 0.134, 0.01), coyD, 165, 0.058, 0.031); hp(rbox(0.006, 0.05, 0.02, 0.002), web, 165, 0.035, 0.068);
  for(let i=0;i<4;i++){ const t = hp(new THREE.TorusGeometry(0.066 - i*0.003, 0.0085, 6, 20), rope, -112, -0.028 - i*0.004, 0.012 + i*0.011); t.rotation.y += Math.PI/2; t.scale.set(0.85, 1.15, 1); }
  hp(rbox(0.056, 0.03, 0.022, 0.005), web, -112, 0.05, 0.022);

  // =====================================================================
  // SPINE (abdomen) and CHEST
  // =====================================================================
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  A(rbox(0.008, 0.11, 0.03, 0.003), uni, 0.108, -0.045, 0.006, SP);
  add(C(0.006, 0.004, 10), blk, 0.113, -0.06, 0.006, SP).rotation.z = Math.PI/2;
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);
  A(lathe([[0.060,0.262],[0.069,0.266],[0.073,0.284],[0.070,0.292],[0.062,0.288]], 20).scale(0.92, 1, 1.05), uni, -0.006, 0, 0, CH);   // opened collar
  // striped undershirt: stripes follow the slope of the shoulders
  function stripes(col, n, frac){ const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#e6e4da'; g.fillRect(0,0,8,256); g.fillStyle = col; for(let i=0;i<n;i++) g.fillRect(0, i*256/n, 8, 256/n*frac);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false, side:THREE.DoubleSide}); m.userData.ao = true; m.userData.preview = [col]; return m; }
  function telUV(g){ const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x = p.getX(i), z = p.getZ(i); uv[i*2] = 0.5; uv[i*2+1] = (p.getY(i) + Math.max(0, 0.17 - Math.hypot(x/0.66, z)))*2.3; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
  // V of undershirt laid over the chest form: half angle grows with height
  const chestR = [[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.076,0.279]];
  const chR = y => { for(let i=0;i<chestR.length-1;i++){ const a = chestR[i], b = chestR[i+1]; if(y <= b[1]) return a[0] + (b[0]-a[0])*Math.max(0, (y-a[1])/(b[1]-a[1])); } return 0.076; };
  const chP = (y, th, off) => V((chR(y)+off)*0.66*Math.cos(th*D) + off*0.3, y, (chR(y)+off)*Math.sin(th*D));
  function telV(y0, y1, half, mat, off=0.003){ const n = 14, m = 10, pos = [], idx = [];
    for(let i=0;i<=n;i++){ const y = y0 + (y1-y0)*i/n; for(let j=0;j<=m;j++){ const p = chP(y, half(y)*(j/m*2-1), off); pos.push(p.x, p.y, p.z); } }
    for(let i=0;i<n;i++) for(let j=0;j<m;j++){ const a = i*(m+1)+j, b = a+1, c = a+m+1, d = c+1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(telUV(g), mat, 0, 0, 0, CH); }
  const tel = stripes('#1d2838', 15, 0.5);
  const vh = y => 6 + (y-0.165)*330;
  telV(0.165, 0.279, vh, tel, 0.004);
  for(const s of [-1,1]) strapPath(CH, [0.163,0.19,0.215,0.24,0.262,0.276].map(y => chP(y, s*vh(y), 0.006)), 0.02, 0.006, uni, V(0,0.12,0));   // open jacket edges
  // ---------- life vest: stitched foam blocks, front and back, with a head pillow ----------
  const rows = [[-0.128,-0.05,44],[-0.046,0.03,44],[0.034,0.108,42],[0.112,0.178,36]];
  for(const s of [-1,1]) for(const [y0,y1,t] of rows){
    const inn = y1 > 0.15 ? 16 : 6.5, a = s > 0 ? inn : -t, b = s > 0 ? t : -inn;
    plate(crescent(0.112, 0.172, 0.158, 0.196, a, b, 9), y0, y1, org, CH, 0.012); }
  for(const [y0,y1,t] of [[-0.128,-0.05,46],[-0.046,0.03,46],[0.034,0.108,44],[0.112,0.19,38]])
    for(const s of [-1,1]) plate(crescent(0.112, 0.172, 0.152, 0.194, s > 0 ? 180 - t : 181.5, s > 0 ? 178.5 : 180 + t, 9), y0, y1, org, CH, 0.012);
  plate(crescent(0.11, 0.17, 0.142, 0.186, -43, 43, 12), -0.124, 0.115, orgD, CH, 0.004);                 // backing fabric in the seams
  plate(crescent(0.11, 0.17, 0.138, 0.184, 137, 223, 12), -0.124, 0.18, orgD, CH, 0.004);
  A(rbox(0.03, 0.225, 0.012, 0.003), blk, 0.150, -0.008, 0, CH); A(rbox(0.012, 0.024, 0.01, 0.003), metal, 0.166, 0.095, 0, CH);   // zip and puller
  for(const s of [-1,1]){
    plate(crescent(0.114, 0.174, 0.126, 0.188, s > 0 ? 45 : -135, s > 0 ? 135 : -45, 12), -0.118, 0.035, orgD, CH, 0.004);          // side panel
    for(const tc of [66, 90, 114]) plate(crescent(0.125, 0.187, 0.132, 0.195, s*tc-9, s*tc+9, 5), -0.028, 0.012, team, CH, 0.002);
    const st = A(new THREE.TorusGeometry(0.128, 0.013, 8, 22, Math.PI), org, 0.0, 0.158, 0.108*s, CH); st.scale.set(1.04, 0.93, 2.3);   // shoulder yoke
    A(rbox(0.026, 0.03, 0.055, 0.005), web, 0.134, 0.206, 0.108*s, CH).rotation.z = -0.6;
    const rf = A(rbox(0.008, 0.024, 0.062, 0.002), refl, 0, 0, 0, CH); onEll(rf, 0.158, 0.196, 26*s, 0.146, 0.013);
    const rb = A(rbox(0.008, 0.024, 0.075, 0.002), refl, 0, 0, 0, CH); onEll(rb, 0.152, 0.194, 180 + 20*s, 0.15, 0.013);
  }
  // waist and chest webbing all round, quick-release buckles over the zip
  for(const y of [-0.09, 0.068]){
    plate(crescent(0.160, 0.2, 0.175, 0.212, -47, 47, 14), y-0.013, y+0.013, web, CH, 0.002);
    plate(crescent(0.154, 0.198, 0.169, 0.210, 133, 227, 14), y-0.013, y+0.013, web, CH, 0.002);
    for(const s of [-1,1]) plate(crescent(0.122, 0.184, 0.136, 0.208, s > 0 ? 44 : -136, s > 0 ? 136 : -44, 12), y-0.013, y+0.013, web, CH, 0.002);
    A(rbox(0.016, 0.036, 0.055, 0.005), blk, 0.176, y, 0, CH); A(rbox(0.01, 0.016, 0.03, 0.003), metal, 0.185, y, 0, CH);
    A(rbox(0.006, 0.055, 0.018, 0.002), web, 0.178, y-0.032, 0.032, CH); }
  // head pillow: horseshoe roll behind the neck, in three stitched lengths
  for(let k=0;k<5;k++){ const a0 = 78 + k*41, pts = []; for(let i=0;i<=5;i++){ const a = (a0 + i*7.6)*D; pts.push(V(-0.012 + 0.098*Math.cos(a), 0.292 - 0.018*Math.cos(a), 0.108*Math.sin(a))); }
    A(tube(pts, 0.026, 8, 10), k % 2 ? org : orgL, 0, 0, 0, CH); for(const e of [0, 5]) A(new THREE.SphereGeometry(0.0255, 10, 8), k % 2 ? org : orgL, pts[e].x, pts[e].y, pts[e].z, CH); }
  // rescue light on his left breast, whistle on a cord on the right, lifting loop behind
  A(rbox(0.024, 0.05, 0.026, 0.006), blk, 0.152, 0.15, -0.098, CH).rotation.y = 0.5; add(C(0.011, 0.022, 12), M(0xe9e2c4, sm({roughness:0.3})), 0.152, 0.184, -0.098, CH);
  A(tube([V(0.142, 0.19, 0.075), V(0.166, 0.14, 0.07), V(0.168, 0.105, 0.062)], 0.0025, 12, 5), refl, 0, 0, 0, CH); A(rbox(0.014, 0.034, 0.014, 0.004), orgL, 0.168, 0.095, 0.061, CH);
  const dh = A(new THREE.TorusGeometry(0.03, 0.0065, 6, 14, Math.PI), web, -0.146, 0.186, 0, CH); dh.rotation.set(0, Math.PI/2, 0); dh.scale.set(1, 1.1, 1.3);

  // =====================================================================
  // NECK and HEAD
  // =====================================================================
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.062,-0.035],[0.057,0.02],[0.053,0.07],[0.054,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  add(telUV(lathe([[0.070,-0.045],[0.0665,-0.02],[0.064,0.004],[0.0625,0.018],[0.058,0.02]], 20)), tel, 0, 0, 0, NK);          // undershirt neckband
  const HD = J.head;
  A(ell(0.098, 0.112, 0.077, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.07, 0.074, 0.058, 20, 14), skin, 0.026, 0.034, 0, HD);
  A(ell(0.02, 0.016, 0.027, 12, 8), skin, 0.072, -0.007, 0, HD);
  for(const s of [-1,1]){
    A(ell(0.017, 0.03, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD); A(ell(0.009, 0.018, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
    A(rbox(0.01, 0.0065, 0.032, 0.002), brow, 0.1045, 0.1, 0.031*s, HD).rotation.set(-0.2*s, -0.3*s, 0);
    A(ell(0.03, 0.007, 0.012, 10, 6), mudG, 0.069, 0.048, 0.047*s, HD).rotation.set(0, 0.75*s, -0.25);                         // face paint
    A(ell(0.026, 0.006, 0.01, 10, 6), mudG, 0.071, 0.026, 0.040*s, HD).rotation.set(0, 0.75*s, -0.25);
    A(rbox(0.03, 0.045, 0.006, 0.002), hair, 0.012, 0.098, 0.077*s, HD); }
  A(ell(0.022, 0.012, 0.058, 14, 8), skin, 0.084, 0.1, 0, HD);
  A(ell(0.017, 0.026, 0.0095, 10, 8), skin, 0.101, 0.062, 0, HD).rotation.z = -0.3; A(ell(0.011, 0.009, 0.0125, 10, 8), skin, 0.113, 0.045, 0, HD);
  A(new THREE.SphereGeometry(1, 16, 10, -Math.PI/2, Math.PI, 0.3*Math.PI, 0.36*Math.PI).scale(0.101, 0.115, 0.08), hair, 0.008, 0.088, 0, HD);
  A(rbox(0.007, 0.006, 0.03, 0.002), skinD, 0.0945, 0.016, 0, HD); A(ell(0.006, 0.004, 0.014, 8, 6), skinD, 0.092, 0.011, 0, HD);
  eyes(HD, M(0x4d7286, sm()), skin, -0.001);
  beret(HD, 1, felt, leather, {drop:0.052, flop:0.034, lift:0.026});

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
    if(s > 0) onLimb(A(rbox(0.004, 0.03, 0.05, 0.001), coy, 0, 0, 0, UA), s, 40, -0.13, 0.0625);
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
  // wrist compass on the left forearm
  { const w = J.l_forearm; A(new THREE.CylinderGeometry(0.0425, 0.0425, 0.018, 16), blk, 0, -0.195, 0, w); const c = onLimb(add(C(0.018, 0.012, 14), gunD, 0, 0, 0, w), -1, 0, -0.195, 0.046); c.rotation.x = Math.PI/2; const g = onLimb(add(C(0.014, 0.003, 14), glassM, 0, 0, 0, w), -1, 0, -0.195, 0.0525); g.rotation.x = Math.PI/2; }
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
    A(new THREE.CylinderGeometry(0.0715, 0.069, 0.022, 16).scale(1, 1, 0.95), web, 0, -0.375, 0, TH);
    onLimb(A(rbox(0.008, 0.026, 0.02, 0.003), blk, 0, 0, 0, TH), s, 0, -0.375, 0.066);
    // shin with calf
    A(capsule(0.245, 0.06, 0.05, 16, [[0.061,-0.08],[0.056,-0.17]]).scale(1, 1, 0.94), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);                  // calf
    // (trousers tucked into the boots)
    // knee pad
    A(rbox(0.02, 0.115, 0.088, 0.01), coy, 0.052, -0.035, 0, SH);
    A(ell(0.022, 0.06, 0.042, 14, 10), blk, 0.064, -0.035, 0, SH);
    A(rbox(0.006, 0.02, 0.05, 0.002), blk, 0.084, -0.035, 0, SH);
    A(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 16).scale(1, 1, 0.95), web, 0, -0.088, 0, SH);
    onLimb(A(rbox(0.008, 0.024, 0.02, 0.003), blk, 0, 0, 0, SH), s, 0, -0.088, 0.062);
    A(lathe([[0.054,-0.31],[0.0615,-0.30],[0.064,-0.25],[0.0645,-0.21],[0.066,-0.165],[0.069,-0.158],[0.069,-0.146],[0.06,-0.143]], 18).scale(1.12, 1, 1), bootM, -0.004, 0, 0, SH);   // tall sea-boot top
    A(new THREE.CylinderGeometry(0.0685, 0.0675, 0.014, 18).scale(1.12, 1, 1), bootD, -0.004, -0.172, 0, SH); onLimb(A(rbox(0.008, 0.022, 0.02, 0.003), metal, 0, 0, 0, SH), s, 10, -0.172, 0.071);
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
  // drop-leg holster on the right thigh
  { const TH = J.r_thigh;
    for(const y of [-0.13, -0.2]) A(new THREE.CylinderGeometry(0.0945, 0.0915, 0.02, 18).scale(1, 1, 0.95), web, 0, y, 0, TH);
    onLimb(A(rbox(0.016, 0.14, 0.085, 0.006), web, 0, 0, 0, TH), 1, -6, -0.15, 0.094); onLimb(A(rbox(0.036, 0.13, 0.05, 0.01), sheath, 0, 0, 0, TH), 1, -6, -0.165, 0.112);
    onLimb(A(rbox(0.028, 0.05, 0.036, 0.006), blk, 0, 0, 0, TH), 1, -6, -0.088, 0.112).rotation.x = 0.25; onLimb(A(rbox(0.012, 0.12, 0.024, 0.003), web, 0, 0, 0, TH), 1, -6, -0.05, 0.1); }
  // =====================================================================
  // WEAPON
  // =====================================================================
  // AK-12: boxy railed handguard, full-length top rail, adjustable stock, large muzzle brake, red-dot sight
  const R = J.rifle;
  extrude([[-0.012,-0.05],[0.115,-0.05],[0.122,-0.056],[0.175,-0.056],[0.198,-0.034],[0.198,0.012],[-0.012,0.012]], 0.028, gun, 0, R, 0.003);  // receiver
  extrude([[-0.008,0.008],[0.2,0.008],[0.2,0.028],[0.012,0.028],[-0.008,0.018]], 0.026, gunD, 0, R, 0.004);                                       // dust cover
  A(rbox(0.21, 0.008, 0.021, 0.002), gun, 0.1, 0.032, 0, R); for(let i=0;i<13;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.006 + i*0.0155, 0.037, 0, R);
  A(rbox(0.075, 0.014, 0.003, 0.001), metal, 0.125, 0.004, 0.0145, R); hz(0.004, 0.026, metal, 0.155, 0.006, 0.026, R);                            // bolt and charging handle
  A(rbox(0.085, 0.013, 0.004, 0.0015), gunD, 0.066, -0.006, 0.0158, R).rotation.z = -0.1; hz(0.006, 0.005, metal, 0.028, -0.004, 0.0165, R);      // selector lever
  for(const x of [0.03, 0.075, 0.18]) hz(0.003, 0.031, metal, x, -0.03, 0, R, 6);
  extrude([[0.022,-0.046],[0.064,-0.046],[0.056,-0.078],[0.036,-0.166],[-0.008,-0.16],[0.004,-0.115],[0.012,-0.078]], 0.03, poly, 0, R, 0.005);
  for(let i=0;i<4;i++) A(rbox(0.036, 0.004, 0.032, 0.001), gunD, 0.03 - i*0.0045, -0.095 - i*0.016, 0, R).rotation.z = -0.2;
  A(rbox(0.062, 0.006, 0.012, 0.002), gun, 0.086, -0.086, 0, R); A(rbox(0.006, 0.034, 0.012, 0.002), gun, 0.116, -0.07, 0, R); A(rbox(0.004, 0.026, 0.006, 0.0015), gunD, 0.08, -0.064, 0, R).rotation.z = 0.2;
  A(rbox(0.012, 0.03, 0.014, 0.002), gunD, 0.124, -0.068, 0, R);                                                                                  // magazine catch
  akMag(R, 0.152, -0.046, 7, 0.195, 0.10, 0.52, 0.052, 0.025, poly, gunD);
  // stock: tube, body with cut-out, cheek rest, butt pad
  hx(0.0145, 0.13, gun, -0.07, -0.008, 0, R); A(rbox(0.026, 0.044, 0.03, 0.004), gunD, -0.018, -0.012, 0, R);
  extrude([[-0.075,0.012],[-0.235,0.018],[-0.252,0.012],[-0.252,-0.115],[-0.234,-0.12],[-0.205,-0.075],[-0.13,-0.042],[-0.08,-0.034]], 0.034, poly, 0, R, 0.005);
  A(rbox(0.12, 0.01, 0.038, 0.004), gunD, -0.16, 0.02, 0, R); A(rbox(0.014, 0.137, 0.04, 0.005), rub, -0.257, -0.05, 0, R); A(rbox(0.03, 0.012, 0.012, 0.003), gunD, -0.115, -0.048, 0, R);
  for(let i=0;i<4;i++) A(rbox(0.005, 0.02, 0.037, 0.001), gunD, -0.13 - i*0.02, -0.012, 0, R);
  // handguard with top rail, side slots and lower rail
  extrude([[0.2,-0.034],[0.46,-0.026],[0.468,-0.018],[0.468,0.026],[0.2,0.03]], 0.042, poly, 0, R, 0.005);
  A(rbox(0.265, 0.008, 0.021, 0.002), gun, 0.334, 0.032, 0, R); for(let i=0;i<17;i++) A(rbox(0.006, 0.004, 0.022, 0.001), gunD, 0.21 + i*0.0155, 0.037, 0, R);
  for(const s of [-1,1]) for(let i=0;i<4;i++) A(rbox(0.034, 0.013, 0.004, 0.0015), gunD, 0.245 + i*0.05, 0.004, 0.0265*s, R);
  A(rbox(0.2, 0.008, 0.021, 0.002), gun, 0.35, -0.037, 0, R).rotation.z = 0.03;
  // vertical foregrip
  A(rbox(0.046, 0.016, 0.028, 0.003), blk, VFGX, -0.042, 0, R);
  A(lathe([[0,-0.145],[0.0145,-0.144],[0.0175,-0.136],[0.0155,-0.1],[0.0165,-0.06],[0.0165,-0.046],[0,-0.045]], 14), blk, VFGX, 0, 0, R);
  // gas block with folding front sight, barrel, brake
  hx(0.0085, 0.2, gunD, 0.55, 0, 0, R); extrude([[0.468,-0.014],[0.515,-0.014],[0.515,0.012],[0.5,0.034],[0.468,0.034]], 0.022, gun, 0, R, 0.003);
  A(rbox(0.012, 0.03, 0.006, 0.002), gunD, 0.496, 0.044, 0, R); for(const z of [-0.009, 0.009]) A(rbox(0.014, 0.024, 0.003, 0.001), gun, 0.496, 0.046, z, R);
  A(rbox(0.022, 0.012, 0.018, 0.003), gun, 0.012, 0.042, 0, R);
  hx(0.0135, 0.09, gun, 0.665, 0, 0, R, 14); hx(0.0155, 0.014, gunD, 0.625, 0, 0, R, 14); hx(0.0155, 0.012, gunD, 0.706, 0, 0, R, 14);
  for(const x of [0.65, 0.672]) A(rbox(0.01, 0.012, 0.029, 0.002), gunD, x, 0.002, 0, R);
  hx(0.003, 0.17, metal, 0.545, -0.0155, 0, R, 6);                                                                                                 // cleaning rod
  // red-dot sight on a riser
  A(rbox(0.075, 0.018, 0.03, 0.003), gunD, 0.1, 0.045, 0, R); hz(0.007, 0.014, metal, 0.1, 0.045, 0.02, R);
  A(rbox(0.09, 0.012, 0.04, 0.003), gun, 0.1, 0.058, 0, R); for(const s of [-1,1]) A(rbox(0.05, 0.045, 0.005, 0.002), gun, 0.115, 0.083, 0.0185*s, R);
  A(rbox(0.054, 0.006, 0.042, 0.002), gun, 0.115, 0.107, 0, R); A(rbox(0.003, 0.04, 0.034, 0.001), glassM, 0.137, 0.084, 0, R); A(rbox(0.003, 0.04, 0.034, 0.001), glassM, 0.093, 0.084, 0, R);
  A(rbox(0.03, 0.02, 0.026, 0.004), gunD, 0.07, 0.073, 0, R);
  // weapon light on the right of the handguard, wrapped in tape
  A(rbox(0.05, 0.02, 0.022, 0.003), gunD, 0.42, 0.004, 0.031, R); hx(0.012, 0.085, blk, 0.425, 0.004, 0.0425, R); hx(0.0155, 0.022, blk, 0.472, 0.004, 0.0425, R, 14); hx(0.0135, 0.002, M(0xe8e4d0, {roughness:0.3}), 0.484, 0.004, 0.0425, R, 14);
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.21, -0.02, -0.028, R);
  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.18,1.10], spine:[1.18,1.10], chest:[1.24,1.17], neck:[1.1,1.1], clavicle:[1.2,1.5],
    upperarm:[1.16,1.16], forearm:[1.14,1.14], thigh:[1.14,1.14], shin:[1.1,1.1], foot:[1.05,1.08], toes:[1.05,1.08]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.30*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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

  // short sling from the stock to the right shoulder yoke
  { const a = toL(R, CH.localToWorld(V(0.17, 0.2, 0.108*chestK[1]*shoulderK(0.2))));
    const pts = [V(-0.2, -0.05, -0.02), V(-0.17, -0.09, -0.04), a.clone().add(V(0.02, -0.02, 0)), a];
    A(tube(pts, 0.0055, 16, 6), web, 0, 0, 0, R); hz(0.007, 0.012, metal, -0.2, -0.05, -0.02, R); }


  root.userData.skeleton = describe(THREE, J);
  }
});
})();

