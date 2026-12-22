// Pakistan Army high-altitude trooper — same jointed base body as the US Marine, in a quilted down parka with
// a fur-edged hood, snow goggles, oxygen set, crampons and a G3 rifle carried across the chest. +X front, +Y up, +Z right.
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
const HGX = 0.375;                                           // where the left hand holds the G3 handguard

// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.905, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.012, 0.112, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, 0.212*s);   // set outboard so the bulked torso never swallows the arm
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
  // body attitude: climbing step, leaning into the slope, head up
  J.hips.rotation.set(0, 5*D, -5*D);
  J.spine.rotation.set(0, -3*D, -5*D);
  J.chest.rotation.set(0, -4*D, -3*D);
  J.neck.rotation.set(0, 2*D, 4*D);
  J.head.rotation.set(0, 4*D, 6*D);
  J.l_clavicle.rotation.set(0, -8*D, 0);
  J.r_clavicle.rotation.set(0, -4*D, 0);
  // legs: left foot flat in front, right foot pushing off its toes (crampon points 0.113 m below the ankle)
  ik2(J.l_thigh, J.l_shin, V(0.235, 0.113, -0.125), V(1, 0, -0.14), LTH, LSH, -1);
  const P = 22*D;
  ik2(J.r_thigh, J.r_shin, V(-0.27, 0.045 + 0.145*Math.sin(P) + 0.068*Math.cos(P), 0.135), V(1, 0, 0.28), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -14*D, -P, 'YZX')); root.updateMatrixWorld(true);
  setWQ(J.r_toes, qEuler(0, -14*D, 0));
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    const curl = s > 0 ? {index:[6,4], middle:[76,88], ring:[80,88], pinky:[84,86]} : {index:[62,48], middle:[66,50], ring:[68,52], pinky:[70,54]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    if(s > 0) J.r_index.rotation.z = 38*D;
    J[p+'thumb'].rotation.set(s*(s > 0 ? 62 : 74)*D, 0, (s > 0 ? 34 : 12)*D, 'ZXY');
    J[p+'thumb2'].rotation.set(s*(s > 0 ? 34 : 14)*D, 0, 0);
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
  const RHinR = handInRifle(V(0.028, -0.108, 0), V(0.25, 0.97, 0), -30*D, 1, V(-0.004, -0.072, -0.031));
  // left hand cups the handguard from below: palm up, fingers up the right side, thumb up the left
  const LHinR = new THREE.Matrix4().makeBasis(V(1,0,0), V(0,0,-1), V(0,1,0)); LHinR.setPosition(HGX, -0.056, -0.066);
  // rifle across the chest, muzzle up and to his left
  const qR = qEuler(0, 86*D, 40*D, 'YZX');
  const org = J.chest.localToWorld(V(0.345, -0.10, 0.07)).sub(V(0.028, -0.108, 0).applyQuaternion(qR));
  const RW = new THREE.Matrix4().compose(org, qR, V(1,1,1));
  const RH = RW.clone().multiply(RHinR), rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  RH.decompose(rp, rq, sc);
  ik2(J.r_upperarm, J.r_forearm, rp, V(-0.7, -0.45, 1.1), LUA, LFA, 1);
  setWQ(J.r_hand, rq); root.updateMatrixWorld(true);
  const rifle = joint('rifle', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(RHinR).invert().decompose(rifle.position, rifle.quaternion, sc);
  root.updateMatrixWorld(true);
  const LH = rifle.matrixWorld.clone().multiply(LHinR); LH.decompose(rp, rq, sc);
  ik2(J.l_upperarm, J.l_forearm, rp, V(-0.05, -0.75, -1.2), LUA, LFA, 1);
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
  id:'pk-mountain', nation:'Pakistan', name:'Pakistan High-Altitude Trooper',
  role:'High-altitude infantry with oxygen set and G3 rifle (jointed)',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // snow pattern: soft slabs of cold grey and rock brown broken over off-white
  function snowCamo(seed, base, cols){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    cols.forEach(([c, count, size]) => { g.fillStyle = c;
      for(let k=0;k<count;k++){ const cx = r()*n, cy = r()*n, a0 = (r()-0.5)*0.9, pts = [];
        for(let i=0;i<9;i++){ const a = i/9*Math.PI*2, q = size*(0.5+r()*0.7), u = Math.cos(a)*q*1.9, v = Math.sin(a)*q*0.7; pts.push([u*Math.cos(a0)-v*Math.sin(a0), u*Math.sin(a0)+v*Math.cos(a0)]); }
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); pts.forEach((p,i) => g[i?'lineTo':'moveTo'](cx+p[0]+ox, cy+p[1]+oy)); g.fill(); } } });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [base]; return m;
  }
  const uni = snowCamo(4, '#cfd0c8', [['#9aa09c', 13, 17], ['#7d7461', 8, 11], ['#e4e4de', 9, 12]]);
  const cover = uni;
  const parka = paint(0xd9d6c8, sm()), parkaD = paint(0xaaa797, sm()), stitch = M(0x8d8a7c, sm()), lining = paint(0x9a5a2a, sm({side:THREE.DoubleSide}));
  const fur = paint(0x8a6f50, sm()), furD = paint(0x66503a, sm()), wool = paint(0x5b6048, sm());
  const web = paint(0x5c5a42, sm()), od = paint(0x5d6446, sm()), odD = paint(0x474d36, sm()), tanM = paint(0x9c8763, sm());
  const skin = paint(0xb07a55, sm({roughness:0.78}));
  const glove = paint(0x5a523f, sm()), gloveD = paint(0x37332a, sm());
  const bootM = paint(0x7a6a50, sm()), bootD = paint(0x4c4538, sm()), sole = M(0x2a2826, sm()), lace = M(0xb8532a, sm());
  const blk = M(0x262728, sm({roughness:0.6})), gun = M(0x36393a, sm({roughness:0.5})), gunD = M(0x202223, sm({roughness:0.6}));
  const furn = paint(0x4f5a38, sm()), furnD = paint(0x3c452b, sm()), rub = M(0x232425, sm()), metal = M(0x80858a, sm({roughness:0.4}));
  const o2 = paint(0x2f8277, sm({roughness:0.5})), white = paint(0xe8e6dc, sm()), brass = mats.brass, rope = paint(0xc4562a, sm()), ropeD = paint(0xe0c070, sm());
  const lensO = M(0xd9791f, sm({roughness:0.12, metalness:0.35}));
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

  // down baffles: seams = [[radius, y]...] from bottom to top, each cell swells by bulge between two seams
  function quilt(seams, bulge){ const pts = [[0, seams[0][1]]];
    for(let i=0;i<seams.length-1;i++) for(let k=0;k<5;k++){ const t = k/5; pts.push([seams[i][0] + (seams[i+1][0]-seams[i][0])*t + bulge*Math.pow(Math.sin(Math.PI*t), 0.6), seams[i][1] + (seams[i+1][1]-seams[i][1])*t]); }
    pts.push(seams[seams.length-1], [0, seams[seams.length-1][1] + 0.001]); return pts; }
  function quilted(parent, seams, bulge, mat, sx, sz, x=0, seg=24, lines=true){
    const m = A(lathe(quilt(seams, bulge), seg).scale(sx, 1, sz), mat, x, 0, 0, parent);
    if(lines) for(let i=1;i<seams.length-1;i++) A(lathe([[seams[i][0]-0.004, seams[i][1]-0.003],[seams[i][0]+0.0022, seams[i][1]],[seams[i][0]-0.004, seams[i][1]+0.003]], seg).scale(sx, 1, sz), stitch, x, 0, 0, parent);
    return m; }

  // ===================== PARKA: skirt, waist, chest, collar =====================
  const H = J.hips, SP = J.spine, CH = J.chest;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.03, 0, H);
  A(ell(0.08, 0.07, 0.10, 14, 10), uni, 0.0, -0.09, 0, H);
  const skirt = quilted(H, [[0.196,-0.17],[0.197,-0.11],[0.19,-0.05],[0.18,0.01],[0.172,0.07]], 0.009, parka, 0.8, 1);
  A(lathe([[0.18,-0.18],[0.2,-0.178],[0.203,-0.168],[0.198,-0.16]], 24).scale(0.8, 1, 1), parkaD, 0, 0, 0, H);   // hem
  H.children.forEach(m => { if(!m.isMesh || m.material === uni) return; const P = m.geometry.attributes.position;       // front of the hem swings clear of the striding thigh
    for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i); if(x > 0 && y < 0.02) P.setX(i, x + 0.05*Math.min(1, x/0.08)*Math.min(1, (0.02-y)/0.15)); } P.needsUpdate = true; m.geometry.computeVertexNormals(); });
  const waist = quilted(SP, [[0.17,-0.13],[0.172,-0.07],[0.172,-0.01],[0.172,0.05],[0.172,0.11],[0.172,0.17]], 0.009, parka, 0.72, 1);
  const torso = quilted(CH, [[0.172,-0.10],[0.176,-0.045],[0.181,0.012],[0.184,0.07],[0.183,0.128],[0.172,0.182],[0.146,0.228],[0.10,0.264],[0.062,0.285]], 0.0095, parka, 0.72, 1);
  const collar = quilted(CH, [[0.088,0.235],[0.096,0.27],[0.096,0.305],[0.088,0.335]], 0.008, parka, 1.02, 0.9);

  // ===================== NECK, HEAD, HOOD, GOGGLES, OXYGEN MASK =====================
  const NK = J.neck, HD = J.head;
  A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.058,0.07],[0.058,0.11],[0,0.125]], 18).scale(0.95, 1, 1), wool, 0, 0, 0, NK);
  A(ell(0.098, 0.112, 0.079, 24, 16), skin, 0.008, 0.088, 0, HD);
  A(ell(0.072, 0.074, 0.065, 20, 14), skin, 0.024, 0.036, 0, HD);
  A(ell(0.03, 0.03, 0.05, 12, 8), skin, 0.066, 0.05, 0, HD);
  A(ell(0.018, 0.026, 0.012, 10, 8), skin, 0.1, 0.062, 0, HD).rotation.z = -0.3;
  // wool cap under the hood
  A(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI*2, 0, 1.25).scale(0.107, 0.118, 0.089), wool, 0.007, 0.092, 0, HD);
  for(let i=0;i<9;i++){ const z = (i-4)*0.016; A(rbox(0.006, 0.03, 0.007, 0.002), wool, 0.007 + 0.105*Math.sqrt(1-Math.pow(z/0.1,2)), 0.137, z, HD); }
  // hood: ellipsoid open to the front (pole on +X)
  const hc = V(-0.012, 0.094, 0), hr = [0.137, 0.146, 0.126], open = 50*D;
  const hp = (th, ph, k=1) => V(hc.x + hr[0]*k*Math.cos(th), hc.y + hr[1]*k*Math.sin(th)*Math.cos(ph), hc.z + hr[2]*k*Math.sin(th)*Math.sin(ph));
  { const nP = 32, nT = 25, pos = [], idx = [];       // seven baffles from face to back
    for(let i=0;i<=nT;i++) for(let j=0;j<=nP;j++){ const p = hp(open + (Math.PI-open)*i/nT, j/nP*Math.PI*2, 1 + 0.045*Math.pow(Math.abs(Math.sin(Math.PI*i/5)), 0.6)*(1-0.6*i/nT)); pos.push(p.x, p.y, p.z); }
    for(let i=0;i<nT;i++) for(let j=0;j<nP;j++){ const a = i*(nP+1)+j, q = a+1, c = a+nP+1, d = c+1; idx.push(a, c, q, q, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cuv(g);
    const pm = parka.clone(); pm.side = THREE.DoubleSide; pm.userData = parka.userData; add(g, pm, 0, 0, 0, HD); }
  const ring = (th, k, n=36) => { const a = []; for(let j=0;j<n;j++) a.push(hp(th, j/n*Math.PI*2, k)); return a; };
  for(let i=1;i<4;i++) add(tube(ring(open + (Math.PI-open)*i/5, 1.004, 28), 0.0022, 56, 4, true), stitch, 0, 0, 0, HD);
  // fur ruff: soft roll with tufts
  add(tube(ring(open, 1.0), 0.019, 60, 8, true), fur, 0, 0, 0, HD);
  for(let j=0;j<78;j++){ const ph = j/78*Math.PI*2, p = hp(open, ph), out = V([0.9, 0.35, -0.25][j%3], Math.cos(ph), Math.sin(ph)).normalize();
    const c = add(cyl(0.004, 0.0125, 0.024, 5), j%4 ? fur : furD, p.x + out.x*0.021, p.y + out.y*0.021, p.z + out.z*0.021, HD); c.quaternion.setFromUnitVectors(V(0,1,0), out); }
  // goggles: curved frame, foam, wide amber lens, strap (team colour) round the outside of the hood
  const arc = (pts, half, mat) => { const m = A(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 22, Math.PI/2 - half*D, 2*half*D), mat, 0.002, 0, 0, HD); m.material.side = THREE.DoubleSide; return m; };
  arc([[0.094,0.062],[0.104,0.062],[0.104,0.128],[0.094,0.128],[0.094,0.062]], 60, rub);
  arc([[0.1,0.063],[0.12,0.066],[0.122,0.074],[0.122,0.118],[0.119,0.126],[0.1,0.127],[0.1,0.063]], 56, M(0xe4e2d6, sm()));
  arc([[0.1235,0.075],[0.127,0.084],[0.128,0.096],[0.127,0.108],[0.1235,0.117]], 48, lensO);
  arc([[0.1275,0.105],[0.1292,0.107],[0.1275,0.1095]], 26, M(0xffd9a0, sm({roughness:0.2})));
  for(const s of [-1,1]) A(rbox(0.02, 0.05, 0.014, 0.004), rub, 0.064, 0.095, 0.103*s, HD).rotation.y = 0.5*s;
  { const g = []; for(let j=0;j<=28;j++){ const a = (52 + 256*j/28)*D; g.push({p:V(hc.x + hr[0]*1.055*Math.cos(a), 0.1, hr[2]*1.055*Math.sin(a)), n:V(Math.cos(a), 0, Math.sin(a))}); }
    for(let i=0;i<28;i++) strap(HD, g[i].p, g[i+1].p, 0.034, 0.007, team, g[i].n.clone().add(g[i+1].n), 0.004);
    A(rbox(0.012, 0.042, 0.03, 0.004), blk, hc.x - hr[0]*1.06, 0.1, 0, HD); }
  // oxygen mask: rubber cup, valve housings, inlet, straps to the hood
  { const mk = A(lathe([[0,0],[0.046,0],[0.05,0.01],[0.046,0.026],[0.034,0.044],[0.026,0.05],[0,0.051]], 18).scale(0.95, 1, 0.95), rub, 0.079, 0.018, 0, HD); mk.rotation.z = -Math.PI/2 - 0.12;
    const v = A(lathe([[0,0],[0.022,0],[0.022,0.012],[0.017,0.016],[0,0.016]], 16), metal, 0.127, 0.012, 0, HD); v.rotation.z = -Math.PI/2 - 0.12;
    for(const s of [-1,1]){ const e = A(C(0.014, 0.018, 12), blk, 0.108, 0.012, 0.04*s, HD); e.rotation.x = Math.PI/2; A(C(0.01, 0.006, 12), metal, 0.108, 0.012, 0.051*s, HD).rotation.x = Math.PI/2;
      strap(HD, V(0.098, 0.03, 0.036*s), V(0.062, 0.05, 0.1*s), 0.012, 0.004, blk, V(0.6, 0, s), 0.01); }
    rod(HD, V(0.116, 0.0, 0), V(0.118, -0.034, 0), 0.012, rub, 12); }

  // ===================== ARMS (puffy sleeves) and insulated gloves =====================
  const sleeves = [];
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.056, 0.042, 0.09, 14, 10), parka, -0.012, -0.002, 0.085*s, CL);
    quilted(UA, [[0.047,-0.31],[0.056,-0.25],[0.059,-0.19],[0.061,-0.13],[0.063,-0.07],[0.058,-0.01],[0.03,0.036]], 0.0065, parka, 1, 1, 0, 18);
    onLimb(A(new THREE.CylinderGeometry(0.0675, 0.0675, 0.04, 18), team, 0, 0, 0, UA), s, 0, -0.16, 0);
    onLimb(A(rbox(0.008, 0.07, 0.06, 0.004), parkaD, 0, 0, 0, UA), s, 20, -0.09, 0.066);      // sleeve pocket + flap
    onLimb(A(rbox(0.008, 0.02, 0.064, 0.003), od, 0, 0, 0, UA), s, 20, -0.062, 0.069);
    quilted(FAr, [[0.044,-0.225],[0.048,-0.17],[0.052,-0.11],[0.054,-0.05],[0.05,0.005],[0.03,0.038]], 0.006, parka, 1, 1, 0, 18);
    A(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 16), parkaD, 0, -0.218, 0, FAr);
    // glove with long knitted-lined cuff pulled over the sleeve
    A(lathe([[0,-0.035],[0.033,-0.03],[0.036,0.0],[0.044,0.03],[0.049,0.055],[0.043,0.058],[0,0.057]], 16).scale(1, 1, 0.92), glove, 0, 0, 0, HA);
    A(new THREE.CylinderGeometry(0.0515, 0.0505, 0.012, 16).scale(1, 1, 0.92), fur, 0, 0.056, 0, HA);
    A(rbox(0.03, 0.016, 0.008, 0.003), web, 0, 0.012, 0.035*s, HA);
    A(rbox(0.088, 0.098, 0.034, 0.013), glove, 0, -0.052, 0, HA);
    A(rbox(0.074, 0.07, 0.01, 0.004), gloveD, 0, -0.05, 0.017*s, HA);
    for(const y of [-0.036, -0.062]) A(rbox(0.076, 0.004, 0.012, 0.0015), glove, 0, y, 0.0175*s, HA);
    A(rbox(0.066, 0.05, 0.004, 0.0015), gloveD, -0.004, -0.06, -0.017*s, HA);
    A(ell(0.021, 0.031, 0.017, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r*1.14, r*1.1, 10), glove, 0, 0, 0, J[p+f]); A(capsule(l2, r*1.1, r*0.98, 10), glove, 0, 0, 0, J[p+f+'2']); }
    A(capsule(0.04, 0.0135, 0.013, 10), glove, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.0125, 0.011, 10), glove, 0, 0, 0, J[p+'thumb2']);
  }

  // ===================== LEGS: padded over-trousers, gaiters, mountain boots, crampons =====================
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.064, 18, [[0.092,-0.09],[0.086,-0.22],[0.075,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    onLimb(A(rbox(0.022, 0.13, 0.1, 0.008), uni, 0, 0, 0, TH), s, 12, -0.25, 0.084);
    onLimb(A(rbox(0.014, 0.036, 0.106, 0.005), parkaD, 0, 0, 0, TH), s, 12, -0.18, 0.092);
    onLimb(A(rbox(0.006, 0.024, 0.02, 0.002), blk, 0, 0, 0, TH), s, 12, -0.196, 0.1);
    limbSeam(TH, s, -35, [[-0.1, 0.087], [-0.22, 0.082], [-0.37, 0.067]], 0.012, 0.005, parkaD);  // side zip
    A(new THREE.CylinderGeometry(0.0895, 0.0875, 0.026, 18).scale(1, 1, 0.94), web, 0, -0.145, 0, TH);   // climbing harness leg loop
    onLimb(A(rbox(0.01, 0.034, 0.03, 0.003), metal, 0, 0, 0, TH), s, 62, -0.145, 0.089);
    // shin, knee pad patch
    A(capsule(0.245, 0.064, 0.052, 16, [[0.066,-0.08],[0.06,-0.17]]).scale(1, 1, 0.95), uni, 0, 0, 0, SH);
    A(ell(0.026, 0.075, 0.052, 14, 10), parkaD, 0.046, -0.02, 0, SH);
    for(const y of [-0.05, -0.018, 0.014]) A(rbox(0.006, 0.005, 0.06, 0.002), stitch, 0.071 - Math.abs(y+0.02)*0.08, y, 0, SH);
    // gaiter: tall, olive, laced at the front, strapped at top and ankle
    A(lathe([[0,-0.40],[0.06,-0.398],[0.063,-0.37],[0.058,-0.31],[0.064,-0.23],[0.069,-0.17],[0.069,-0.135],[0.06,-0.13],[0,-0.129]], 18).scale(1.1, 1, 1), od, 0, 0, 0, SH);
    A(new THREE.CylinderGeometry(0.0705, 0.0705, 0.016, 18).scale(1.1, 1, 1), odD, 0, -0.146, 0, SH);
    A(new THREE.CylinderGeometry(0.0615, 0.063, 0.014, 18).scale(1.1, 1, 1), odD, 0, -0.325, 0, SH);
    onLimb(A(rbox(0.008, 0.024, 0.022, 0.003), metal, 0, 0, 0, SH), s, 0, -0.146, 0.071);
    A(rbox(0.008, 0.235, 0.03, 0.003), odD, 0.071, -0.265, 0, SH).rotation.z = -0.03;
    for(let i=0;i<5;i++) A(rbox(0.005, 0.006, 0.036, 0.002), metal, 0.075 - Math.abs(i-2)*0.0005, -0.18 - i*0.042, 0, SH);
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    // gaiter foot flap, lace and two crampon straps with buckles
    const ga = A(rbox(0.085, 0.01, 0.075, 0.004), od, 0.072, 0.0, 0, FT); ga.rotation.z = Math.atan2(-0.07, 0.1);
    for(const t of [0.62, 0.86]){ const l = A(rbox(0.005, 0.005, 0.06, 0.002), lace, 0.054 + 0.1*t, 0.026 - 0.07*t, 0, FT); l.rotation.z = -0.6; }
    for(const k of [-1,1]){ strap(FT, V(0.03, -0.075, 0.05*k), V(0.05, 0.012, 0.036*k), 0.014, 0.004, blk, V(0, 0.3, k), 0.012);
      strap(FT, V(-0.045, -0.075, 0.042*k), V(-0.03, 0.01, 0.043*k), 0.014, 0.004, blk, V(0, 0.1, k), 0.012); }
    strap(FT, V(0.05, 0.014, -0.038), V(0.05, 0.014, 0.038), 0.014, 0.004, blk, V(0.4, 1, 0), 0.01);
    A(rbox(0.016, 0.01, 0.014, 0.002), metal, 0.044, -0.01, 0.048*s, FT);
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
      // crampon: side rails, cross bars and points (points reach 0.113 m below the ankle), two front points
    for(const k of [-1,1]){ A(rbox(0.19, 0.007, 0.012, 0.002), metal, 0.035, -0.094, 0.042*k, FT);
      A(rbox(0.09, 0.007, 0.012, 0.002), metal, 0.035, -0.026, 0.038*k, TO);
      for(const x of [-0.05, 0.02, 0.095]){ const c = add(cyl(0.0075, 0.0015, 0.019, 5), metal, x, -0.1035, 0.043*k, FT); c.name = 'spike'; }
      add(cyl(0.0075, 0.0015, 0.019, 5), metal, 0.045, -0.0355, 0.038*k, TO);
      const f = add(cyl(0.0015, 0.0075, 0.045, 5), metal, 0.112, -0.026, 0.018*k, TO); f.rotation.z = -Math.PI/2 - 0.3; }
    for(const x of [-0.045, 0.1]) A(rbox(0.014, 0.007, 0.092, 0.002), metal, x, -0.0945, 0, FT);
    A(rbox(0.014, 0.007, 0.08, 0.002), metal, 0.07, -0.0265, 0, TO);
  }

  // ===================== G3 RIFLE (green furniture), on the 'rifle' joint =====================
  const R = J.rifle, AX = Math.PI/2;
  const xrod = (x0, x1, y, z, r, mat, n=12, r2) => rod(R, V(x0, y, z), V(x1, y, z), r, mat, n, r2);
  extrude([[-0.03,-0.022],[0.272,-0.022],[0.272,0.03],[0.262,0.042],[-0.02,0.042],[-0.03,0.034]], 0.03, gun, 0, R, 0.006);      // stamped receiver
  for(const s of [-1,1]){ A(rbox(0.23, 0.009, 0.004, 0.0018), gunD, 0.125, 0.012, 0.0165*s, R);                                 // pressed ribs
    A(rbox(0.09, 0.006, 0.004, 0.0018), gunD, 0.215, -0.008, 0.0165*s, R); }
  A(rbox(0.066, 0.03, 0.003, 0.001), gunD, 0.155, 0.014, 0.0175, R);                                                             // ejection port
  extrude([[-0.022,-0.02],[0.13,-0.02],[0.13,-0.052],[0.02,-0.056],[-0.012,-0.046]], 0.03, furn, 0, R, 0.004);                    // trigger housing
  extrude([[0.018,-0.05],[0.062,-0.052],[0.054,-0.08],[0.038,-0.165],[-0.006,-0.165],[0.002,-0.12],[0.008,-0.08]], 0.032, furn, 0, R, 0.006);
  for(const s of [-1,1]) for(const y of [-0.095, -0.115, -0.135]) A(rbox(0.026, 0.004, 0.003, 0.001), furnD, 0.024 + (y+0.115)*0.22, y, 0.017*s, R);
  A(rbox(0.066, 0.005, 0.014, 0.002), gun, 0.092, -0.088, 0, R); A(rbox(0.005, 0.036, 0.014, 0.002), gun, 0.124, -0.071, 0, R);
  A(rbox(0.005, 0.026, 0.007, 0.0015), gunD, 0.078, -0.066, 0, R).rotation.z = 0.2;
  A(C(0.008, 0.006, 10), gunD, 0.04, -0.034, -0.018, R).rotation.x = AX; A(rbox(0.026, 0.006, 0.004, 0.0015), gunD, 0.05, -0.036, -0.021, R).rotation.z = -0.3;
  for(const x of [0.0, 0.118]) A(C(0.004, 0.034, 8), metal, x, -0.032, 0, R).rotation.x = AX;
  extrude([[0.136,-0.02],[0.216,-0.02],[0.216,-0.05],[0.136,-0.05]], 0.032, gun, 0, R, 0.004);                                    // magazine well
  extrude([[0.14,-0.045],[0.212,-0.045],[0.218,-0.10],[0.222,-0.152],[0.15,-0.158],[0.145,-0.10]], 0.025, gunD, 0, R, 0.004);     // 20-round magazine
  for(const s of [-1,1]) for(const x of [0.162, 0.196]) A(rbox(0.006, 0.075, 0.003, 0.0012), gun, x+0.003, -0.1, 0.0132*s, R).rotation.z = 0.07;
  A(rbox(0.08, 0.008, 0.03, 0.003), gun, 0.187, -0.156, 0, R).rotation.z = 0.08;
  // fixed stock
  extrude([[-0.028,0.036],[-0.1,0.03],[-0.29,0.012],[-0.302,0.0],[-0.302,-0.112],[-0.288,-0.12],[-0.16,-0.066],[-0.028,-0.03]], 0.036, furn, 0, R, 0.008);
  A(rbox(0.014, 0.128, 0.04, 0.005), rub, -0.306, -0.052, 0, R);
  A(rbox(0.016, 0.066, 0.036, 0.004), gun, -0.03, 0.004, 0, R);
  for(const s of [-1,1]) A(rbox(0.12, 0.006, 0.004, 0.0015), furnD, -0.17, -0.022, 0.0185*s, R).rotation.z = 0.12;
  A(rbox(0.03, 0.006, 0.008, 0.002), metal, -0.235, -0.1, 0, R).rotation.z = -0.4;
  // handguard: wide ribbed forend under the cocking tube
  extrude([[0.27,-0.034],[0.29,-0.038],[0.47,-0.03],[0.48,-0.022],[0.48,0.014],[0.27,0.016]], 0.048, furn, 0, R, 0.009);
  for(const s of [-1,1]) for(let i=0;i<3;i++) A(rbox(0.17, 0.005, 0.004, 0.0015), furnD, 0.375, -0.018 + i*0.012, 0.0245*s, R);
  xrod(0.26, 0.525, 0.028, 0, 0.0125, gun); xrod(0.525, 0.536, 0.028, 0, 0.0135, gunD);
  { const h = rod(R, V(0.40, 0.03, -0.008), V(0.405, 0.045, -0.046), 0.005, gunD, 8); A(ell(0.008, 0.008, 0.01, 8, 6), blk, 0.405, 0.046, -0.048, R); } // cocking handle
  xrod(0.47, 0.64, 0, 0, 0.009, gun, 12);
  xrod(0.625, 0.722, 0, 0, 0.0115, gunD, 12); for(let i=0;i<4;i++) xrod(0.65 + i*0.017, 0.654 + i*0.017, 0, 0, 0.0128, gun, 12);
  // sights: front hood on its block, rear drum
  A(rbox(0.026, 0.04, 0.018, 0.003), gun, 0.512, 0.024, 0, R); A(new THREE.TorusGeometry(0.0115, 0.0028, 6, 16), gun, 0.512, 0.056, 0, R).rotation.y = AX;
  A(rbox(0.003, 0.018, 0.003, 0.001), gunD, 0.512, 0.052, 0, R);
  A(rbox(0.036, 0.012, 0.022, 0.003), gun, 0.012, 0.045, 0, R); { const d = A(C(0.013, 0.02, 14), gunD, 0.012, 0.057, 0, R); d.rotation.z = 0.3; }
  A(new THREE.TorusGeometry(0.009, 0.0025, 6, 10), metal, 0.5, -0.006, -0.014, R);
  // strip of white tape on stock and forend (snow concealment)
  A(rbox(0.05, 0.062, 0.0405, 0.004), white, -0.085, 0.0, 0, R); A(rbox(0.022, 0.05, 0.0505, 0.004), white, 0.455, -0.009, 0, R);

  // =====================================================================
  // BULK: thicken body, uniform and armour around each bone's own axis (joints stay put, so the
  // grip on the rifle and the skeleton are unchanged). x = front/back, z = side to side, per bone.
  // =====================================================================
  const BULK = {hips:[1.24,1.2], spine:[1.26,1.18], chest:[1.26,1.17], neck:[1.2,1.2], clavicle:[1.25,1.5],
    upperarm:[1.2,1.2], forearm:[1.18,1.18], thigh:[1.24,1.24], shin:[1.2,1.2], foot:[1.16,1.24], toes:[1.12,1.24]};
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

  // ---------- helpers that work on the finished (bulked) body: ray-cast on to the surface ----------
  const rc = new THREE.Raycaster();
  // hit the listed meshes along dir (parent space) towards centre c; returns {p, n} in parent space
  function surf(parent, targets, c, dir){
    const o = parent.localToWorld(c.clone().addScaledVector(dir, 1)), e = parent.localToWorld(c.clone());
    rc.set(o, e.sub(o).normalize()); const h = rc.intersectObjects(targets, false)[0];
    if(!h) return {p:c.clone().addScaledVector(dir, 0.15), n:dir.clone()};
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), q = new THREE.Quaternion(); parent.getWorldQuaternion(q);
    return {p:parent.worldToLocal(h.point.clone()), n:n.applyQuaternion(q.invert())};
  }
  // put a part flat on the surface at angle th (0 = front, 90 = his right) and height y; local X = outward
  function stick(parent, targets, geo, mat, th, y, out, roll=0){
    const dir = V(Math.cos(th*D), 0, Math.sin(th*D)), s = surf(parent, targets, V(0, y, 0), dir);
    const X = s.n.clone().lerp(dir, 0.3).normalize(), Z = new THREE.Vector3().crossVectors(X, V(0,1,0)).normalize(), Y = new THREE.Vector3().crossVectors(Z, X);
    const m = A(geo, mat, 0, 0, 0, parent); m.position.copy(s.p).addScaledVector(X, out);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0), roll)); return m;
  }
  // smooth path through guide points, pulled on to the surface; returns [{p, n}]
  function hug(parent, targets, guide, n, out, axisY){
    return new THREE.CatmullRomCurve3(guide).getPoints(n).map(g => { const c = V(0, axisY === undefined ? g.y : axisY, 0);
      const s = surf(parent, targets, c, g.clone().sub(c).normalize()); s.p.addScaledVector(g.clone().sub(c).normalize(), out); return s; });
  }
  function ribbon(parent, path, w, t, mat){ for(let i=0;i<path.length-1;i++) strap(parent, path[i].p, path[i+1].p, w, t, mat, path[i].n.clone().add(path[i+1].n), w*0.12); }

  // ===================== KIT ON THE FINISHED BODY =====================
  const bodyT = [torso, collar]; J.l_clavicle.children.concat(J.r_clavicle.children).forEach(m => { if(m.isMesh) bodyT.push(m); });
  const midT = [waist, skirt], hipT = [skirt];
  // storm flap, big toggles, chest pockets
  for(let i=0;i<8;i++) stick(CH, bodyT, rbox(0.01, 0.046, 0.05, 0.004), parkaD, 0, -0.085 + i*0.041, 0.003);
  for(let i=0;i<3;i++) stick(SP, midT, rbox(0.01, 0.05, 0.05, 0.004), parkaD, 0, -0.045 + i*0.046, 0.003);
  for(let i=0;i<4;i++) stick(H, hipT, rbox(0.01, 0.05, 0.05, 0.004), parkaD, 0, -0.15 + i*0.046, 0.003);
  for(const y of [-0.06, 0.02, 0.1]) { const t = stick(CH, bodyT, C(0.006, 0.042, 8), furD, 0, y, 0.02); t.rotateX(Math.PI/2); }
  for(const s of [-1,1]){ stick(H, hipT, rbox(0.022, 0.1, 0.11, 0.008), parka, 52*s, -0.095, 0.006); stick(H, hipT, rbox(0.012, 0.034, 0.118, 0.005), parkaD, 52*s, -0.052, 0.018); }
  // climbing harness belt with G3 magazine pouches, carabiners and ice screws
  { const p = []; for(let i=0;i<=26;i++){ const a = i/26*Math.PI*2, d = V(Math.cos(a), 0, Math.sin(a)), q = surf(SP, midT, V(0, -0.042, 0), d); q.p.addScaledVector(d, 0.004); p.push(q); }
    ribbon(SP, p, 0.042, 0.007, web);
    stick(SP, midT, rbox(0.014, 0.05, 0.06, 0.005), metal, 0, -0.042, 0.012);
    for(const th of [-62, -40, 40, 62]){ stick(SP, midT, rbox(0.05, 0.13, 0.075, 0.009), od, th, -0.052, 0.03); stick(SP, midT, rbox(0.056, 0.04, 0.08, 0.006), odD, th, -0.002, 0.032); stick(SP, midT, rbox(0.006, 0.034, 0.016, 0.002), web, th, -0.026, 0.061); }
    for(const th of [84, 97]){ const k = stick(SP, midT, new THREE.TorusGeometry(0.022, 0.0035, 6, 14).scale(0.65, 1.2, 1), th > 90 ? rope : metal, th, -0.082, 0.014); k.rotateY(Math.PI/2); }
    for(const th of [-84, -96]){ const c = stick(SP, midT, C(0.009, 0.15, 8), metal, th, -0.1, 0.018); stick(SP, midT, rbox(0.012, 0.012, 0.04, 0.003), rope, th, -0.026, 0.018); } }

  // rucksack with lid, bed roll, side straps
  const PX = -0.262, pk = new THREE.Group(); CH.add(pk); pk.position.set(PX, 0.03, -0.045);
  A(rbox(0.17, 0.42, 0.27, 0.035), od, 0, 0, 0, pk); A(rbox(0.19, 0.075, 0.285, 0.03), odD, -0.002, 0.225, 0, pk);
  A(rbox(0.06, 0.18, 0.2, 0.02), od, -0.1, -0.07, 0, pk); A(rbox(0.066, 0.05, 0.206, 0.012), odD, -0.1, 0.01, 0, pk);
  for(const z of [-0.075, 0.075]){ A(rbox(0.008, 0.4, 0.022, 0.003), web, -0.088, 0.0, z, pk); A(rbox(0.012, 0.022, 0.03, 0.003), blk, -0.092, 0.15, z, pk); A(rbox(0.01, 0.034, 0.018, 0.003), web, -0.134, -0.002, z, pk); }
  { const r = A(C(0.062, 0.34, 16), tanM, -0.02, -0.262, 0, pk); r.rotation.x = Math.PI/2;                                       // sleeping mat roll
    for(const z of [-0.172, 0.172]){ const e = A(new THREE.TorusGeometry(0.036, 0.007, 6, 18), furD, -0.02, -0.262, z, pk); }
    for(const z of [-0.09, 0.09]) A(new THREE.CylinderGeometry(0.0645, 0.0645, 0.02, 16), web, -0.02, -0.262, z, pk).rotation.x = Math.PI/2; }
  // rope coil on the left of the pack
  for(let i=0;i<5;i++){ const t = A(new THREE.TorusGeometry(0.088 - (i%2)*0.012, 0.0085, 6, 26).scale(0.85, 1.35, 1), i === 2 ? ropeD : rope, -0.01 + (i%3)*0.006, 0.02 + (i%2)*0.008, -0.139 - i*0.0085, pk); t.rotation.z = 0.12*(i-2); }
  A(rbox(0.05, 0.036, 0.06, 0.005), web, -0.01, 0.128, -0.158, pk);
  // ice axe down the back of the pack: shaft, adze, pick, spike, held by two loops
  { const a = new THREE.Group(); pk.add(a); a.position.set(-0.147, -0.03, 0.02); a.rotation.x = 0.16;
    rod(a, V(0,-0.3,0), V(0,0.27,0), 0.0105, rope, 10); rod(a, V(0,-0.36,0), V(0,-0.3,0), 0.002, metal, 8, 0.0095); A(C(0.0125, 0.05, 10), blk, 0, -0.27, 0, a);
    const h = extrude([[-0.17,-0.035],[-0.1,0.004],[-0.02,0.016],[0.02,0.016],[0.085,0.004],[0.085,-0.006],[0.02,-0.006],[-0.02,-0.008],[-0.1,-0.014],[-0.165,-0.046]], 0.009, metal, 0, a, 0.002); h.position.y += 0.272; h.rotation.y = Math.PI/2;
    A(rbox(0.05, 0.006, 0.05, 0.002), metal, 0, 0.276, -0.085, a);
    for(const y of [0.01, 0.16]) A(rbox(0.03 + (y > 0 ? 0.03 : 0), 0.02, 0.034, 0.004), blk, y > 0 ? 0.018 : 0.006, y, 0, a); }
  // oxygen bottle on the right of the pack in a cradle, regulator, gauge, valve
  const bx = -0.262, bz = 0.158, bt = new THREE.Group(); CH.add(bt); bt.position.set(bx, 0, bz);
  A(lathe([[0,-0.2],[0.05,-0.198],[0.062,-0.182],[0.064,-0.16],[0.064,0.2],[0,0.201]], 22), o2, 0, 0, 0, bt);
  A(lathe([[0.0,0.199],[0.064,0.2],[0.061,0.225],[0.046,0.252],[0.024,0.268],[0.02,0.284],[0,0.285]], 22), white, 0, 0, 0, bt);
  A(new THREE.CylinderGeometry(0.0655, 0.0655, 0.03, 22), white, 0, 0.1, 0, bt);
  for(const y of [-0.12, 0.03, 0.165]){ A(new THREE.CylinderGeometry(0.067, 0.067, 0.022, 22), web, 0, y, 0, bt); A(rbox(0.05, 0.022, 0.06, 0.004), web, 0.0, y, -0.075, bt); A(rbox(0.03, 0.03, 0.012, 0.003), metal, 0, y, 0.067, bt); }
  A(C(0.018, 0.03, 12), brass, 0, 0.296, 0, bt); A(rbox(0.034, 0.026, 0.034, 0.004), brass, 0, 0.318, 0, bt);
  rod(bt, V(0,0.318,0), V(-0.045,0.318,0), 0.009, brass, 10); { const w = A(new THREE.TorusGeometry(0.018, 0.005, 6, 14), mats.red, -0.05, 0.318, 0, bt); w.rotation.y = Math.PI/2; A(rbox(0.008, 0.034, 0.008, 0.002), mats.red, -0.05, 0.318, 0, bt); }
  rod(bt, V(0,0.318,0), V(0,0.33,0.04), 0.006, brass, 8); { const g = A(C(0.018, 0.012, 14), blk, 0, 0.334, 0.046, bt); g.rotation.x = Math.PI/2; A(C(0.0145, 0.002, 14), white, 0, 0.334, 0.053, bt).rotation.x = Math.PI/2; }
  // shoulder straps, chest strap, hose over the right shoulder to the mask
  for(const s of [-1,1]){
    const g = [V(-0.15,0.12,0.1*s), V(-0.1,0.23,0.115*s), V(0,0.3,0.125*s), V(0.12,0.2,0.12*s), V(0.17,0.08,0.13*s), V(0.13,-0.02,0.17*s), V(0.0,-0.07,0.21*s), V(-0.14,-0.08,0.13*s)];
    const p = hug(CH, bodyT, g, 22, 0.006, 0.05); ribbon(CH, p, 0.044, 0.01, odD);
    const q = p[9]; strap(CH, q.p.clone().addScaledVector(q.n, 0.006), p[11].p.clone().addScaledVector(p[11].n, 0.006), 0.026, 0.005, web, q.n);
    const bk = p[12]; const m = A(rbox(0.026, 0.012, 0.05, 0.003), blk, 0, 0, 0, CH); m.position.copy(bk.p).addScaledVector(bk.n, 0.005); m.quaternion.setFromUnitVectors(V(0,1,0), bk.n);
  }
  { const p = []; for(let i=0;i<=8;i++){ const a = (-38 + 76*i/8)*D, d = V(Math.cos(a),0,Math.sin(a)), q = surf(CH, bodyT, V(0,0.135,0), d); q.p.addScaledVector(d, 0.014); p.push(q); } ribbon(CH, p, 0.02, 0.005, web);
    A(rbox(0.012, 0.026, 0.034, 0.004), blk, p[4].p.x + 0.004, p[4].p.y, 0, CH); }
  root.updateMatrixWorld(true);
  { const m0 = toL(CH, HD.localToWorld(V(0.117, -0.024, 0))), m1 = toL(CH, HD.localToWorld(V(0.122, -0.07, 0.006)));
    const mid = hug(CH, bodyT, [V(0.17,0.2,0.05), V(0.1,0.26,0.1), V(0,0.3,0.12), V(-0.1,0.25,0.13)], 4, 0.022, 0.08).map(q => q.p);
    const hs = [m0, m1].concat(mid.slice(0, 4)).concat([V(-0.17, 0.32, 0.15), V(bx+0.012, 0.32, bz)]), cur = new THREE.CatmullRomCurve3(hs);
    A(new THREE.TubeGeometry(cur, 60, 0.0105, 8), rub, 0, 0, 0, CH);
    for(let i=1;i<26;i++){ const u = i/26, q = cur.getPointAt(u), t = A(new THREE.TorusGeometry(0.0108, 0.0024, 5, 10), blk, q.x, q.y, q.z, CH); t.quaternion.setFromUnitVectors(V(0,0,1), cur.getTangentAt(u)); } }
  // radio on the left shoulder strap
  stick(CH, bodyT, rbox(0.03, 0.095, 0.05, 0.006), blk, -36, 0.075, 0.03); { const a = stick(CH, bodyT, cyl(0.003, 0.004, 0.13, 6), blk, -39, 0.18, 0.02); }
  // rifle sling: from forend round the back of the neck strap to the stock
  strap(R, V(0.5, -0.012, -0.018), V(0.47, -0.045, -0.018), 0.022, 0.004, web, V(0,0,-1), 0.012);
  { const a = [V(0.47,-0.045,-0.018), V(0.33,-0.115,-0.012), V(0.24,-0.18,-0.008), V(0.1,-0.215,0), V(-0.08,-0.2,0), V(-0.235,-0.1,0)]; const c = new THREE.CatmullRomCurve3(a).getPoints(16);
    for(let i=0;i<16;i++) strap(R, c[i], c[i+1], 0.026, 0.004, web, V(0.3,-1,0), 0.004); }

  root.userData.skeleton = describe(THREE, J);
  }
});
})();
