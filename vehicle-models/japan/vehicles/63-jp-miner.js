// Japanese miner: grey overalls with reflective tape, white helmet with cap lamp, towel in the collar, dust respirator hanging
// on the chest, self-rescuer and lamp battery on the belt, canvas gaiters over rubber boots, pickaxe raised overhead.
// Same joints and pose as the counterpart. Axes: +X front, +Y up, +Z his right.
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
const SHZ = 0.196, LACED = false;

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
  // hand wrapped round a bar: u = bar direction (thumb side), wd = direction from the knuckles to the wrist
  function handOnBar(gc, u, wd, s){
    const X = u.clone().normalize(), Y = wd.clone().sub(X.clone().multiplyScalar(wd.dot(X))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    m.setPosition(gc.clone().sub(V(0.004, -0.073, -0.031*s).applyMatrix4(m))); return m;
  }
  J.hips.position.y = 0.935;
  J.hips.rotation.set(0, 4*D, 0);
  J.spine.rotation.set(0, 0, 5*D);                            // arched back at the top of the swing
  J.chest.rotation.set(0, -2*D, 5*D);
  J.neck.rotation.set(0, 0, -9*D);
  J.head.rotation.set(0, -2*D, -7*D);
  J.l_clavicle.rotation.set(27*D, 0, 0);                      // shoulders lifted with the arms
  J.r_clavicle.rotation.set(-29*D, 0, 0);
  ik2(J.l_thigh, J.l_shin, V(0.19, 0.095, -0.13), V(1, 0, -0.1), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.14, 0.095, 0.14), V(1, 0, 0.35), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -24*D, 0));
  const TOOL = {at:V(0.215, 1.80, -0.015), u:V(-0.52, 0.85, 0.05), edge:V(1, 0.4, 0), l:0.05, r:0.195,
    poleL:V(0.25, -0.35, -1.2), poleR:V(0.25, -0.35, 1.2)};
  root.updateMatrixWorld(true);
  for(const s of [-1, 1]){                                    // fingers closed round the handle
    const p = s > 0 ? 'r_' : 'l_', curl = {index:[72, 82], middle:[76, 88], ring:[80, 88], pinky:[84, 86]};
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*curl[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*curl[f][1]*D, 0, 0); }
    J[p+'thumb'].position.set(0.032, -0.034, -0.021*s);
    J[p+'thumb'].rotation.set(s*84*D, 0, 26*D, 'ZXY'); J[p+'thumb2'].rotation.set(-s*82*D, 0, 0);   // thumb folded over the bar
  }
  // tool frame in the world: Y runs up the handle to the head, X is the cutting side
  const TY = TOOL.u.clone().normalize(), TX = TOOL.edge.clone().sub(TY.clone().multiplyScalar(TOOL.edge.dot(TY))).normalize();
  const TW = new THREE.Matrix4().makeBasis(TX, TY, new THREE.Vector3().crossVectors(TX, TY)); TW.setPosition(TOOL.at);
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion(), sc = new THREE.Vector3();
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_', gc = V(0, s > 0 ? TOOL.r : TOOL.l, 0).applyMatrix4(TW);
    let wd = V(-1, -0.3, 0.3*s);
    for(let k=0;k<6;k++){                                     // settle the wrist in line with the forearm
      handOnBar(gc, TY, wd, s).decompose(rp, rq, sc);
      ik2(J[p+'upperarm'], J[p+'forearm'], rp, s > 0 ? TOOL.poleR : TOOL.poleL, LUA, LFA, 1);
      const e = new THREE.Vector3(); J[p+'forearm'].getWorldPosition(e); wd = e.sub(rp).normalize();
    }
    setWQ(J[p+'hand'], rq); root.updateMatrixWorld(true);
  }
  const tool = joint('tool', 'r_hand', 0, 0, 0);
  new THREE.Matrix4().copy(J.r_hand.matrixWorld).invert().multiply(TW).decompose(tool.position, tool.quaternion, sc);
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
  id:'jp-miner', name:'Miner', nation:'Japan',
  role:'Digs ore and coal',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const sm = o => Object.assign({flatShading:false}, o || {});
  const team = mats.team;
  const suit = paint(0x7d8287, sm()), suitD = paint(0x565b60, sm()), pants = suit, pantsD = paint(0x5c5f61, sm());   // knees greyed with dust
  const skin = paint(0xeed6be, sm({roughness:0.85})), skinD = paint(0xc09f86, sm()), hair = paint(0x282421, sm());
  const loopM = suitD, eyelet = M(0x9aa0a3, sm({roughness:0.4})), eyeW = M(0xf6f2ea, sm({roughness:0.4})), brown = M(0x3a2416, sm()), pupil = M(0x120e0c, sm({roughness:0.3})), lip = paint(0x6d3d2e, sm());
  const glove = paint(0x9d978a, sm()), gloveD = paint(0x5a574f, sm());
  const bootM = paint(0x2f3030, sm()), bootD = paint(0x232424, sm()), toeM = paint(0x35312d, sm()), sole = M(0x1a1a1a, sm()), lace = sole;
  const lime = M(0xd0641f, sm({roughness:0.6})), silver = M(0xe9eef0, sm({roughness:0.3}));
  const yel = paint(0xf0eee4, sm({roughness:0.55})), yelD = paint(0xd2cfc2, sm()), det = paint(0xb98614, sm()), gait = paint(0x6b6a55, sm()), gaitD = paint(0x4c4c3d, sm()), filt = M(0xb86a86, sm()), blk = M(0x232425, sm({roughness:0.6})), rub = M(0x3b3f42, sm()), metal = M(0x9aa0a3, sm({roughness:0.4}));
  const towel = paint(0xc9c4b6, sm()), towelD = paint(0x8f9aa6, sm()), can = M(0xaeb3b5, sm({roughness:0.35, metalness:0.35})), canO = paint(0xc9581f, sm()), web = paint(0x2c2d2e, sm()), battM = paint(0x33363a, sm());
  const glow = M(0xfffbe0, sm({emissive:0xfff2a8, emissiveIntensity:1.25})), halo = M(0xfff2a0, sm({emissive:0xffe680, emissiveIntensity:0.9, transparent:true, opacity:0.28, depthWrite:false}));
  const wood = paint(0xc08e52, sm()), woodD = paint(0x8f6535, sm()), iron = M(0x4c5256, {roughness:0.5, metalness:0.2}), tipM = M(0xdfe5e8, {roughness:0.25, metalness:0.2});
  function cuv(g, sc=2.3){
    const p = g.attributes.position; if(!g.attributes.normal) g.computeVertexNormals();
    const nn = g.attributes.normal, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ax=Math.abs(nn.getX(i)), ay=Math.abs(nn.getY(i)), az=Math.abs(nn.getZ(i));
      let u, v; if(ay>=ax && ay>=az){ u=x; v=z; } else if(ax>=az){ u=z; v=y; } else { u=x; v=y; }
      uv[i*2] = u*sc + 0.37; uv[i*2+1] = v*sc + 0.11; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  const A = (geo, mat, x, y, z, parent) => add(geo, mat, x, y, z, parent);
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

  const rnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647)(4711);
  const H = J.hips, SP = J.spine, CH = J.chest, NK = J.neck, HD = J.head;
  // torso profile layers: a band of the same profile, slightly larger
  const rAt = (prof, y) => { for(let i=0;i<prof.length-1;i++) if(y <= prof[i+1][1]){ const [r0,y0] = prof[i], [r1,y1] = prof[i+1]; return r0 + (r1-r0)*(y-y0)/Math.max(1e-6, y1-y0); } return prof[prof.length-1][0]; };
  function band(prof, y0, y1, e, sx, mat, parent, n=6){
    const pts = [[rAt(prof,y0)-0.004, y0]]; for(let i=0;i<=n;i++){ const y = y0+(y1-y0)*i/n; pts.push([rAt(prof,y)+e, y]); } pts.push([rAt(prof,y1)-0.004, y1]);
    return A(lathe(pts, 30).scale(sx, 1, 1), mat, 0, 0, 0, parent);
  }
  // surface probe: ray in obj's own frame against the listed meshes, gives point + normal in that frame
  const RC = new THREE.Raycaster();
  function hit(obj, o, d, targets){
    root.updateMatrixWorld(true);
    const O = obj.localToWorld(o.clone()), T = obj.localToWorld(o.clone().add(d)); RC.set(O, T.sub(O).normalize());
    const h = RC.intersectObjects(targets, false)[0]; if(!h) return null;
    const p = obj.worldToLocal(h.point.clone()), q = obj.worldToLocal(h.point.clone().add(h.face.normal.clone().transformDirection(h.object.matrixWorld)));
    return {p, n:q.sub(p).normalize()};
  }
  function seat(mesh, h, out=0, roll=0){
    const X = h.n, Z = new THREE.Vector3().crossVectors(X, Math.abs(X.y) > 0.95 ? V(-1,0,0) : V(0,1,0)).normalize(), Y = new THREE.Vector3().crossVectors(Z, X);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); mesh.rotateX(roll);
    mesh.position.copy(h.p).addScaledVector(X, out); return mesh;
  }
  // flat webbing swept along probed surface points
  function ribbon(hs, w, t, mat, parent, sink=0.006){
    hs = hs.filter(Boolean);
    for(let k=0;k<3;k++) hs = hs.map((h, i) => { const a = hs[Math.max(0,i-1)], b = hs[Math.min(hs.length-1,i+1)]; if(a === h || b === h) return h;   // iron out steps between body parts
      return {p:h.p.clone().multiplyScalar(2).add(a.p).add(b.p).multiplyScalar(0.25), n:h.n.clone().multiplyScalar(2).add(a.n).add(b.n).normalize()}; });
    const n = hs.length, S = [];
    for(let i=0;i<n;i++){ const T = hs[Math.min(n-1,i+1)].p.clone().sub(hs[Math.max(0,i-1)].p).normalize(), W = new THREE.Vector3().crossVectors(T, hs[i].n).normalize(), N = hs[i].n;
      const c = (a, b) => hs[i].p.clone().addScaledVector(W, a*w/2).addScaledVector(N, b); S.push([c(-1,-sink), c(-1,t), c(1,t), c(1,-sink)]); }
    const pos = [], q = (a,b,c,d) => { for(const v of [a,b,c,a,c,d]) pos.push(v.x, v.y, v.z); };
    for(let i=0;i<n-1;i++) for(let k=0;k<4;k++) q(S[i][k], S[i][(k+1)%4], S[i+1][(k+1)%4], S[i+1][k]);
    q(S[0][3], S[0][2], S[0][1], S[0][0]); q(S[n-1][0], S[n-1][1], S[n-1][2], S[n-1][3]);
    const k = 6*1, a = V(pos[k*3],pos[k*3+1],pos[k*3+2]), b = V(pos[k*3+3],pos[k*3+4],pos[k*3+5]), c = V(pos[k*3+6],pos[k*3+7],pos[k*3+8]);
    if(b.sub(a).cross(c.sub(a)).dot(hs[0].n) < 0) for(let i=0;i<pos.length;i+=9) for(let j=0;j<3;j++){ const z = pos[i+3+j]; pos[i+3+j] = pos[i+6+j]; pos[i+6+j] = z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.computeVertexNormals();
    return A(g, mat, 0, 0, 0, parent);
  }
  // ---------- head shared by all civilians: smooth skull, flat cheeks, simple eyes ----------
  function head(F){
    A(lathe([[0,-0.04],[0.064,-0.035],[0.061,0.02],[0.057,0.06],[0.05,0.10],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
    const skull = [A(ell(0.098, 0.112, 0.079, 28, 18), skin, 0.008, 0.088, 0, HD), A(ell(...F.jaw, 24, 16), skin, 0.026, 0.034, 0, HD), A(ell(0.026, 0.021, 0.032, 14, 8), skin, 0.076, -0.012, 0, HD)];
    const at = (y, z) => hit(HD, V(0.4, y, z), V(-1, 0, 0), skull);
    A(ell(0.017, F.noseH, 0.0115, 12, 8), skin, 0.102, 0.062, 0, HD).rotation.z = 0.28;
    A(ell(0.014, 0.012, F.noseW, 12, 8), skin, 0.113, 0.044, 0, HD);
    for(const s of [-1, 1]){
      A(ell(0.009, 0.008, 0.008, 8, 6), skin, 0.106, 0.041, F.noseW*0.85*s, HD);                          // nostril wings
      A(ell(0.016, 0.03, 0.009, 12, 8), skin, -0.004, 0.066, 0.08*s, HD); A(ell(0.009, 0.019, 0.004, 8, 6), skinD, 0.0, 0.067, 0.0872*s, HD);
      const e = at(0.084, 0.032*s);
      seat(A(ell(0.0055, 0.0105, 0.0165, 14, 10), skinD, 0, 0, 0, HD), e, 0.0005);                         // socket line
      seat(A(ell(0.006, 0.0082, 0.0142, 14, 10), eyeW, 0, 0, 0, HD), e, 0.0018);
      const ir = at(0.0835, 0.031*s); seat(A(ell(0.003, 0.0066, 0.0066, 12, 8), F.iris, 0, 0, 0, HD), ir, 0.0065); seat(A(ell(0.002, 0.0034, 0.0034, 8, 6), pupil, 0, 0, 0, HD), ir, 0.0086);
      const lid = at(0.0905, 0.032*s); seat(A(ell(0.0075, 0.005, 0.0175, 12, 8), skin, 0, 0, 0, HD), lid, 0.0032, 0.1*s);
      const b = at(0.106, 0.033*s); seat(A(rbox(0.009, F.browH, 0.04, 0.003), hair, 0, 0, 0, HD), b, 0.003, F.browTilt*s);
    }
    return {skull, at};
  }
  // ---------- coverall seat, belt with cap-lamp battery ----------
  A(ell(0.112, 0.108, 0.155, 22, 14), suit, -0.014, -0.018, 0, H);
  A(ell(0.088, 0.07, 0.115, 18, 12), suit, -0.004, -0.07, 0, H);
  A(lathe([[0,-0.10],[0.108,-0.094],[0.146,-0.074],[0.163,-0.045],[0.167,-0.01],[0.166,0.02],[0.158,0.09],[0,0.092]], 28).scale(0.72, 1, 1), suit, -0.004, 0, 0, H);
  A(lathe([[0.15,0.034],[0.171,0.036],[0.171,0.074],[0.15,0.076]], 28).scale(0.74, 1, 1), web, -0.004, 0, 0, H);
  A(rbox(0.012, 0.044, 0.056, 0.005), metal, 0.124, 0.055, 0, H); A(rbox(0.006, 0.024, 0.034, 0.002), web, 0.13, 0.055, 0, H);
  A(rbox(0.055, 0.1, 0.09, 0.01), battM, -0.145, 0.05, 0.06, H); A(rbox(0.058, 0.022, 0.094, 0.005), blk, -0.145, 0.098, 0.06, H);
  for(const y of [0.02, 0.045]) A(rbox(0.006, 0.008, 0.07, 0.002), blk, -0.173, y, 0.06, H);
  for(const z of [0.03, 0.09]) A(ell(0.005, 0.005, 0.005, 8, 6), metal, -0.173, 0.098, z, H);
  for(const k of [-1,1]) plate(crescent(0.108, 0.155, 0.130, 0.176, 180 + k*9, 180 + k*36, 6), -0.055, 0.025, suitD, H, 0.004);
  // isolated self-rescuer: steel canister in an orange carrier, slung from the belt at the back left
  { const R = new THREE.Group(); R.name = 'self_rescuer'; H.add(R); R.position.set(-0.112, -0.022, -0.152); R.rotation.y = -0.95;
    A(new THREE.CylinderGeometry(0.052, 0.052, 0.15, 20).scale(1.12, 1, 0.8), can, 0, 0, 0, R); A(new THREE.CylinderGeometry(0.049, 0.053, 0.014, 20).scale(1.12, 1, 0.8), can, 0, 0.081, 0, R);
    A(new THREE.CylinderGeometry(0.0545, 0.0545, 0.05, 20).scale(1.12, 1, 0.8), canO, 0, -0.045, 0, R); A(new THREE.CylinderGeometry(0.054, 0.054, 0.012, 20).scale(1.12, 1, 0.8), blk, 0, 0.044, 0, R);
    A(new THREE.CylinderGeometry(0.0535, 0.0535, 0.006, 20).scale(1.12, 1, 0.8), metal, 0, 0.066, 0, R); A(rbox(0.036, 0.034, 0.006, 0.002), silver, -0.004, 0.012, -0.0415, R);
    A(rbox(0.014, 0.024, 0.014, 0.003), metal, 0, 0.066, -0.046, R); for(const x of [-0.032, 0.032]) A(rbox(0.016, 0.15, 0.008, 0.003), web, x, 0.012, 0.037, R); }
  // gas detector on the front of the belt
  A(rbox(0.032, 0.078, 0.05, 0.006), det, 0.112, 0.032, 0.098, H); A(rbox(0.004, 0.026, 0.034, 0.001), blk, 0.129, 0.046, 0.098, H); for(const z of [-0.011, 0.011]) A(ell(0.004, 0.005, 0.005, 8, 6), metal, 0.128, 0.015, 0.098 + z, H);

  // ---------- coverall torso, team-colour yoke, hi-vis tape ----------
  const pSP = [[0,-0.10],[0.150,-0.095],[0.153,-0.03],[0.153,0.05],[0.157,0.11],[0.150,0.16],[0.12,0.2],[0,0.205]];
  const pCH = [[0,-0.10],[0.128,-0.095],[0.150,-0.055],[0.160,-0.015],[0.169,0.07],[0.172,0.14],[0.166,0.19],[0.146,0.232],[0.108,0.262],[0.07,0.28],[0,0.286]];
  const belly = A(lathe(pSP, 30).scale(0.70, 1, 1), suit, 0, 0, 0, SP);
  const chest = A(lathe(pCH, 30).scale(0.68, 1, 1), suit, 0, 0, 0, CH);
  const yoke = band(pCH, 0.160, 0.272, 0.005, 0.69, team, CH, 10);
  band(pCH, 0.02, 0.092, 0.004, 0.69, lime, CH); band(pCH, 0.037, 0.075, 0.007, 0.695, silver, CH);
  band(pSP, -0.015, 0.05, 0.004, 0.71, lime, SP); band(pSP, 0.0, 0.035, 0.007, 0.715, silver, SP);
  A(lathe([[0.062,0.255],[0.074,0.262],[0.079,0.296],[0.075,0.304],[0.064,0.301]], 22), suitD, -0.008, 0, 0, CH);
  // ---------- head: lean, clean shaven, short black hair ----------
  const F = head({jaw:[0.070, 0.074, 0.062], noseH:0.025, noseW:0.0172, iris:brown, browH:0.0085, browTilt:0.03});
  A(ell(0.082, 0.072, 0.0805, 16, 10), hair, -0.016, 0.078, 0, HD);
  for(const s of [-1,1]){ A(ell(0.014, 0.034, 0.008, 10, 8), hair, 0.022, 0.062, 0.0725*s, HD);
    const e = hit(HD, V(0.35, 0.052, 0.21*s), V(-0.35, 0, -0.17*s), F.skull); if(e) seat(A(rbox(0.004, 0.004, 0.03, 0.0015), skinD, 0, 0, 0, HD), e, 0.0, 0.8*s); }  // cheek crease
  A(ell(0.0055, 0.0045, 0.021, 12, 8), lip, 0.0935, 0.010, 0, HD); A(rbox(0.004, 0.0022, 0.038, 0.0008), skinD, 0.0975, 0.0122, 0, HD);
  // ---------- hard hat with headlamp ----------
  const HT = new THREE.Group(); HT.name = 'helmet'; HD.add(HT); HT.position.set(0.004, 0.118, 0); HT.rotation.z = 0.05;
  A(lathe([[0.1,-0.004],[0.112,-0.002],[0.114,0.03],[0.108,0.062],[0.092,0.092],[0.066,0.112],[0.034,0.122],[0,0.125]], 30).scale(1.14, 1, 1), yel, 0, 0, 0, HT);
  A(lathe([[0.1,-0.01],[0.142,-0.016],[0.146,-0.011],[0.142,-0.005],[0.11,0.006],[0.1,0.004]], 30).scale(1.14, 1, 1), yelD, 0, 0, 0, HT);
  A(rbox(0.055, 0.008, 0.13, 0.003), yelD, 0.155, -0.012, 0, HT).rotation.z = -0.12;
  for(const s of [-1,1]){ for(const a of [62, 118]){ const c = Math.cos(a*D), n = Math.sin(a*D);                     // side slots, rivets, reflective stickers
      const m = A(rbox(0.006, 0.026, 0.034, 0.002), silver, 0.111*1.14*c, 0.047, 0.1115*n*s, HT); m.rotation.set(0, Math.atan2(-n*s, c*1.14), 0.2); }
    for(const a of [40, 90, 140]) A(ell(0.0045,0.0045,0.0045,8,6), metal, 0.1165*1.14*Math.cos(a*D), 0.018, 0.1165*Math.sin(a*D)*s, HT); }
  const HP = [[0.114,0.03],[0.108,0.062],[0.092,0.092],[0.066,0.112],[0.034,0.122]];
  const arc = (z, r, mat, off=0) => { const f = HP.map(([q, y]) => V((Math.sqrt(q*q - z*z) + off*0.6)*1.14, y + off - z*z*0.5, z));   // follows the shell
    return A(tube([...f, V(0, 0.125 + off - z*z*4, z), ...f.slice().reverse().map(v => V(-v.x, v.y, z))], r, 40, 6), mat, 0, 0, 0, HT); };
  arc(0, 0.012, team, 0.002); arc(0.034, 0.006, yel); arc(-0.034, 0.006, yel);
  A(lathe([[0.108,0.008],[0.1165,0.009],[0.1165,0.027],[0.108,0.028]], 30).scale(1.14, 1, 1), blk, 0, 0, 0, HT);   // lamp strap
  A(rbox(0.022, 0.05, 0.05, 0.005), blk, 0.133, 0.038, 0, HT);
  const LG = new THREE.Group(); LG.name = 'headlamp'; HT.add(LG); LG.position.set(0.142, 0.042, 0); LG.rotation.z = -Math.PI/2 - 0.12;
  A(lathe([[0,-0.004],[0.024,0.0],[0.033,0.018],[0.036,0.036],[0.036,0.044],[0.03,0.045]], 20), blk, 0, 0, 0, LG);
  A(new THREE.TorusGeometry(0.034, 0.0045, 6, 20), metal, 0, 0.044, 0, LG).rotation.x = Math.PI/2;
  A(ell(0.031, 0.013, 0.031, 18, 10), glow, 0, 0.043, 0, LG);
  { const h = A(ell(0.056, 0.03, 0.056, 18, 10), halo, 0, 0.055, 0, LG); h.castShadow = h.receiveShadow = false; }
  for(const s of [-1,1]){ const p = V(0.03, 0.105, 0.088*s), q = V(0.03, 0.03, 0.072*s), r = V(0.062, -0.022, 0.036*s);     // chin strap
    strap(HD, p, q, 0.01, 0.004, blk, V(0.1, 0, s), 0.004); strap(HD, q, r, 0.01, 0.004, blk, V(0.3, -0.5, s), 0.004); A(rbox(0.014, 0.018, 0.007, 0.002), metal, q.x, q.y, q.z + 0.002*s, HD); }
  A(ell(0.02, 0.008, 0.04, 12, 8), blk, 0.07, -0.03, 0, HD);
  // ---------- sleeves ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'];
    A(ell(0.052, 0.036, 0.08, 16, 10), team, -0.01, -0.002, 0.09*s, CL);
    A(lathe([[0.05,-0.098],[0.0585,-0.096],[0.061,-0.05],[0.0605,-0.015],[0.054,0.018],[0.04,0.042],[0.02,0.055],[0,0.058]], 20), team, 0, 0, 0, UA);
    A(capsule(LUA, 0.051, 0.043, 18, [[0.054,-0.11],[0.049,-0.2]]), suit, 0, 0, 0, UA);
    A(lathe([[0.045,-0.215],[0.0545,-0.213],[0.0575,-0.15],[0.05,-0.148]], 20), lime, 0, 0, 0, UA);
    A(lathe([[0.045,-0.2],[0.0575,-0.198],[0.0595,-0.165],[0.05,-0.163]], 20), silver, 0, 0, 0, UA);
    A(capsule(LFA, 0.044, 0.024, 18, [[0.047,-0.06],[0.042,-0.14],[0.037,-0.205]]).scale(1, 1, 0.96), suit, 0, 0, 0, FAr);
    A(lathe([[0.038,-0.172],[0.0465,-0.17],[0.0485,-0.115],[0.042,-0.113]], 20), lime, 0, 0, 0, FAr);
    A(lathe([[0.038,-0.158],[0.049,-0.156],[0.0505,-0.128],[0.042,-0.126]], 20), silver, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.043, 0.043, 0.036, 18), suitD, 0, -0.21, 0, FAr);
    for(let i=0;i<4;i++) onLimb(A(rbox(0.004, 0.006, 0.013, 0.0015), suitD, 0, 0, 0, FAr), s, -114 + i*16, -0.052 - (i%3 ? 0.004 : 0), 0.0475);   // elbow patch stitching
    onLimb(A(ell(0.008, 0.035, 0.03, 12, 8), suitD, 0, 0, 0, FAr), s, -90, -0.02, 0.042);
  }
  // belt loops and seat pocket stitching
  for(const a of [28, 62, 100, 145, 180, 215, 260, 298, 332]){ const l = A(rbox(0.01, 0.054, 0.014, 0.003), loopM, -0.004 + 0.1735*0.73*Math.cos(a*D), 0.053, 0.1735*Math.sin(a*D), H); l.rotation.y = Math.atan2(-Math.sin(a*D)*0.735, Math.cos(a*D)); }
  // =====================================================================
  // ARMS and LEGS: hands (gloved), boots
  // =====================================================================
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_', HA = J[p+'hand'];
    A(ell(0.041, 0.038, 0.036, 16, 12), glove, 0, -0.004, 0, HA);                                              // wrist
    A(lathe([[0.028,-0.264],[0.0335,-0.26],[0.036,-0.235],[0.0395,-0.198],[0.03,-0.196]], 20), glove, 0, 0, 0, J[p+'forearm']);   // gauntlet, on the forearm
    A(lathe([[0.03,-0.208],[0.0412,-0.206],[0.0415,-0.194],[0.03,-0.192]], 20), gloveD, 0, 0, 0, J[p+'forearm']);
    A(rbox(0.074, 0.086, 0.026, 0.012), glove, 0.001, -0.05, -0.001*s, HA); A(ell(0.0415, 0.052, 0.0185, 16, 10), glove, 0.001, -0.05, 0.003*s, HA);
    for(const x of [-0.018, 0.001, 0.02]) A(rbox(0.004, 0.046, 0.006, 0.0018), gloveD, x, -0.047, 0.0195*s, HA);   // back-of-hand seams
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r*1.05, r, 10), glove, 0, 0, 0, J[p+f]); A(capsule(l2, r, r*0.9, 10), glove, 0, 0, 0, J[p+f+'2']);
      A(rbox(r*1.7, l1*0.5, 0.005, 0.002), gloveD, 0, -l1*0.5, r*0.9*s, J[p+f]); A(rbox(r*1.6, l2*0.45, 0.005, 0.002), gloveD, 0, -l2*0.45, r*0.85*s, J[p+f+'2']); }
    A(capsule(0.04, 0.0125, 0.012, 10), glove, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.0115, 0.01, 10), glove, 0, 0, 0, J[p+'thumb2']);

    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.062, 20, [[0.09,-0.09],[0.083,-0.22],[0.072,-0.33]]).scale(1, 1, 0.95), pants, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.05, 0.0875], [-0.2, 0.0825], [-0.38, 0.0655]], 0.006, 0.005, loopM);
    plate(crescent(0.054, 0.052, 0.0675, 0.0635, -44, 44, 10), -0.105, 0.004, pantsD, SH, 0.004);                                       // knee patch
    A(ell(0.04, 0.085, 0.046, 14, 10), pants, -0.02, -0.115, 0, SH);
    // boot: shaft, laced tongue, sole, instep, toe box
    A(lathe([[0.0004,-0.41],[0.036,-0.405],[0.048,-0.375],[0.05,-0.31],[0.053,-0.275],[0.0004,-0.27]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.06, 0.04), -0.095, -0.079, sole, FT, 0.003);
    plate(grow(fo, 1.03, 0.04), -0.084, -0.075, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.017, 0.034, 0.04, 14, 8), bootD, -0.065, -0.055, 0, FT); A(ell(0.066, 0.05, 0.05, 16, 10), bootM, -0.004, -0.004, 0, FT);
    const sn = V(0.573, 0.819, 0), sd = Math.atan2(-0.07, 0.1);
    A(rbox(0.115, 0.006, 0.034, 0.002), bootD, 0.1 + sn.x*0.002, -0.015 + sn.y*0.002, 0, FT).rotation.z = sd;
    if(LACED) for(const t of [0.12, 0.38, 0.64, 0.88]){ const x = 0.05 + 0.1*t + sn.x*0.006, y = 0.02 - 0.07*t + sn.y*0.006;
      for(const k of [-1,1]) A(rbox(0.006, 0.005, 0.046, 0.0015), lace, x, y, 0, FT).rotation.set(k*0.5, 0, sd, 'ZYX');
      for(const k of [-1,1]) A(ell(0.004, 0.004, 0.004, 8, 6), eyelet, x - sn.x*0.002, y - sn.y*0.002, 0.024*k, FT); }
    for(let i=0;i<5;i++){ const x = -0.058 + i*0.05; A(rbox(0.016, 0.006, 0.1, 0.002), sole, x, -0.092, 0, FT); }
    for(const k of [-1,1]) for(let i=0;i<7;i++){ const x = -0.045 + i*0.03; A(rbox(0.011, 0.014, 0.008, 0.002), sole, x, -0.087, (x < 0 ? 0.0475 + 0.05*Math.max(-0.035, x) : 0.0485 + 0.035*x)*k, FT); }   // welt lugs
    A(rbox(0.06, 0.005, 0.004, 0.0015), bootD, -0.012, -0.03, 0.0415, FT); A(rbox(0.06, 0.005, 0.004, 0.0015), bootD, -0.012, -0.03, -0.0415, FT);
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.06, 0.0), -0.027, -0.011, sole, TO, 0.003);
    plate(grow(to, 1.03, 0.0), -0.016, -0.007, bootD, TO, 0.002);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.036, 0.021, 0.046, 14, 8), toeM, 0.072, 0.002, 0, TO);
  }
  for(const s of [-1,1]){ const p = s > 0 ? 'r_' : 'l_', SH = J[p+'shin'], TH = J[p+'thigh'];
    A(capsule(0.25, 0.0625, 0.056, 18, [[0.063,-0.08],[0.059,-0.17]]).scale(1, 1, 0.95), suit, 0, 0, 0, SH);
    A(lathe([[0.05,-0.275],[0.064,-0.273],[0.066,-0.25],[0.062,-0.22],[0.052,-0.218]], 20).scale(1.06, 1, 1), suitD, 0, 0, 0, SH);   // hem over the boot
    A(lathe([[0.055,-0.205],[0.0665,-0.203],[0.0685,-0.14],[0.056,-0.138]], 20).scale(1.06, 1, 1), lime, 0, 0, 0, SH);
    A(lathe([[0.055,-0.19],[0.069,-0.188],[0.0705,-0.155],[0.056,-0.153]], 20).scale(1.06, 1, 1), silver, 0, 0, 0, SH);
    A(lathe([[0.052,-0.362],[0.0585,-0.360],[0.0600,-0.33],[0.0630,-0.29],[0.0665,-0.245],[0.0665,-0.222],[0.056,-0.218]], 20).scale(1.12, 1, 1), gait, 0, 0, 0, SH);   // gaiter
    for(const y of [-0.350,-0.300,-0.236]) A(lathe([[0.058,y-0.006],[0.0635+(y+0.35)*0.05,y-0.005],[0.0635+(y+0.35)*0.05,y+0.005],[0.058,y+0.006]], 20).scale(1.12, 1, 1), gaitD, 0, 0, 0, SH);
    for(let i=0;i<5;i++) onLimb(A(rbox(0.006, 0.010, 0.018, 0.002), metal, 0, 0, 0, SH), s, -20, -0.34 + i*0.024, 0.0665 + i*0.0008);
    onLimb(A(rbox(0.026, 0.125, 0.105, 0.012), blk, 0, 0, 0, SH), s, 90, -0.008, 0.066); onLimb(A(rbox(0.012, 0.070, 0.070, 0.005), gaitD, 0, 0, 0, SH), s, 90, -0.006, 0.081);      // knee pad
    for(const y of [0.034,-0.050]) A(lathe([[0.055,y-0.006],[0.0705,y-0.005],[0.0705,y+0.005],[0.055,y+0.006]], 20), blk, 0, 0, 0, SH);
    for(const y of [-0.30, -0.318, -0.372]) A(lathe([[0.046,y-0.005],[0.0525,y-0.003],[0.0525,y+0.003],[0.046,y+0.005]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH);
    for(let i=0;i<4;i++) A(rbox(0.004, 0.005, 0.07 - i*0.006, 0.0015), bootD, 0.075 + i*0.018, 0.012 - i*0.0125, 0, J[p+'foot']).rotation.z = -0.6;
    onLimb(A(rbox(0.018, 0.13, 0.09, 0.007), suitD, 0, 0, 0, TH), s, 12, -0.235, 0.084); onLimb(A(rbox(0.014, 0.036, 0.096, 0.005), suit, 0, 0, 0, TH), s, 12, -0.165, 0.093);
    for(const a of [-7, 31]) onLimb(A(ell(0.004, 0.006, 0.006, 8, 6), metal, 0, 0, 0, TH), s, a, -0.172, 0.1035);
  }

  // BULK: thicken each bone's meshes round its own axis (joints stay put). A lean, wiry man.
  const BULK = {hips:[1.16,1.08], spine:[1.18,1.08], chest:[1.22,1.10], neck:[1.1,1.1], clavicle:[1.15,1.15],
    upperarm:[1.18,1.18], forearm:[1.18,1.18], thigh:[1.12,1.12], shin:[1.12,1.12], foot:[1.08,1.12], toes:[1.08,1.12]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.09*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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

  // ---------- coal dust worked into the skin: soft smudge texture projected on the front of the face ----------
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  { const g = fc.getContext('2d'); g.fillStyle = '#cfb8a2'; g.fillRect(0,0,256,256);
    const at = (z, y) => [(z+0.1)/0.2*256, 256 - (y+0.05)/0.26*256];
    const sm1 = (z, y, r, a, sx=1) => { const [cx, cy] = at(z, y), R = r/0.2*256; g.save(); g.translate(cx, cy); g.scale(sx, 1); const q = g.createRadialGradient(0,0,R*0.15,0,0,R); q.addColorStop(0, `rgba(34,27,24,${a*0.42})`); q.addColorStop(0.6, `rgba(34,27,24,${a*0.25})`); q.addColorStop(1, 'rgba(34,27,24,0)'); g.fillStyle = q; g.fillRect(-R,-R,2*R,2*R); g.restore(); };
    for(const [z,y,r,a,x] of [[0.055,0.05,0.034,0.85,1],[0.035,0.058,0.02,0.6,1.5],[-0.05,0.045,0.036,0.8,1],[-0.06,0.075,0.02,0.6,1],[0.0,0.125,0.02,0.75,2.6],[-0.03,0.118,0.016,0.6,1.5],[0.01,-0.015,0.03,0.7,1.5],[-0.03,0.0,0.022,0.6,1],[0.003,0.058,0.013,0.8,0.8],[0.045,0.005,0.022,0.6,1]]) sm1(z, y, r, a, x);
    for(let i=0;i<150;i++) sm1((rnd()-0.5)*0.16, -0.03 + rnd()*0.17, 0.002 + rnd()*0.004, 0.4); }
  const ft = new THREE.CanvasTexture(fc); ft.encoding = THREE.sRGBEncoding;
  const dusty = M(0xffffff, {map:ft, vertexColors:true, flatShading:false, roughness:0.9}); dusty.userData.ao = true;
  for(const o of HD.children) if(o.isMesh && o.material === skin){ o.updateMatrix(); const P = o.geometry.attributes.position, U = o.geometry.attributes.uv, v = V(0,0,0);
    for(let i=0;i<P.count;i++){ v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); U.setXY(i, (v.z+0.1)/0.2, (v.y+0.05)/0.26); } o.material = dusty; }
  // ---------- zip, chest pockets, lamp cable ----------
  const torso = [belly, chest, yoke];
  const fr = (y, z) => hit(CH, V(0.8, y, z), V(-1, 0, 0), torso);
  const zp = []; for(let i=0;i<=12;i++) zp.push(fr(0.13 - i*0.028, 0));
  ribbon(zp, 0.028, 0.0095, suitD, CH); ribbon(zp, 0.008, 0.012, metal, CH);
  // vertical hi-vis braces from the waist band to the yoke, front and back
  for(const s of [-1,1]) for(const f of [1,-1]){ const v = []; for(let i=0;i<=6;i++) v.push(hit(CH, V(0.8*f, 0.026 - i*0.0275, 0.082*s), V(-f, 0, 0), torso));
    ribbon(v, 0.042, 0.0045, lime, CH); ribbon(v, 0.023, 0.0075, silver, CH); }
  for(let i=1;i<6;i++){ const h = fr(0.2 - i*0.05, 0.0); if(h) seat(A(rbox(0.006, 0.006, 0.02, 0.0015), metal, 0, 0, 0, CH), h, 0.0125); }
  for(const s of [-1,1]){ const h = fr(0.112, 0.093*s); if(h){ seat(A(rbox(0.014, 0.034, 0.08, 0.004), suitD, 0, 0, 0, CH), h, 0.004); } }
  // ---------- cotton towel round the neck, ends tucked into the collar ----------
  { const T1 = new THREE.TorusGeometry(0.088, 0.019, 8, 28).rotateX(Math.PI/2).scale(1.0, 1.05, 1.06); A(T1, towel, -0.002, 0.284, 0, CH).rotation.z = -0.24;
    for(let i=0;i<14;i++){ const a = (i+0.5)/14*Math.PI*2, m = A(rbox(0.004, 0.026, 0.006, 0.0015), towelD, 0.107*Math.cos(a), 0.286 - 0.026*Math.cos(a), 0.111*Math.sin(a), CH); m.rotation.set(0.5, -a, 0, 'YXZ'); }
    for(const s of [-1,1]){ const v = [0.262, 0.245, 0.225, 0.20, 0.175, 0.15 - 0.02*s].map((y, i) => fr(y, (0.056 - i*0.004)*s));
      const g0 = v.filter(Boolean); ribbon(g0, 0.046, 0.013, towel, CH); const e = g0[g0.length-1], e2 = g0[g0.length-2];
      seat(A(rbox(0.006, 0.006, 0.046, 0.0015), towelD, 0, 0, 0, CH), e, 0.0125); seat(A(rbox(0.006, 0.004, 0.046, 0.0015), towelD, 0, 0, 0, CH), {p:e.p.clone().lerp(e2.p, 0.4), n:e.n}, 0.0125); } }
  // half-mask dust respirator with twin filters, hanging on its strap below the towel; blank name tape
  { const h = fr(0.135, 0); if(h){ const R = new THREE.Group(); R.name = 'respirator'; CH.add(R); R.position.set(h.p.x + 0.030, 0.128, 0); R.rotation.z = -0.25;
      A(ell(0.034, 0.044, 0.040, 18, 12), blk, 0, 0, 0, R); A(new THREE.CylinderGeometry(0.017, 0.020, 0.020, 16).rotateZ(-Math.PI/2), rub, 0.032, -0.008, 0, R);
      for(const s of [-1,1]){ const g = new THREE.Group(); g.position.set(0.012, -0.004, 0.044*s); g.rotation.y = -0.55*s; R.add(g);
        A(new THREE.CylinderGeometry(0.031, 0.031, 0.020, 20).rotateX(Math.PI/2), rub, 0, 0, 0, g); A(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 20).rotateX(Math.PI/2), filt, 0, 0, 0.011*s, g); }
      for(const s of [-1,1]) ribbon([0.150,0.180,0.205,0.225,0.245,0.260].map((y, i) => fr(y, (0.034 + i*0.010)*s)), 0.012, 0.016, web, CH); }
    const t = fr(0.118, 0.112); if(t) seat(A(rbox(0.004, 0.022, 0.060, 0.001), towel, 0, 0, 0, CH), t, 0.012); }
  // lamp cable: back of the hat, down the spine to the belt battery
  root.updateMatrixWorld(true);
  const w = (o, x, y, z) => CH.worldToLocal(o.localToWorld(V(x, y, z)));
  A(tube([w(HT,-0.13,0.018,0), w(HT,-0.165,-0.03,0.005), w(HT,-0.14,-0.1,0.015), V(-0.135,0.24,0.02), V(-0.158,0.12,0.03), V(-0.152,0,0.04), w(H,-0.165,0.13,0.055), w(H,-0.15,0.1,0.06)], 0.0055, 44, 6), blk, 0, 0, 0, CH);

  // =====================================================================
  // PICKAXE (own group 'tool' in the right hand; Y up the handle, X = point side)
  // =====================================================================
  const T = J.tool;
  A(lathe([[0,0.0],[0.0185,0.003],[0.0185,0.03],[0.0165,0.07],[0.0165,0.4],[0.019,0.6],[0.024,0.74],[0.026,0.79],[0,0.792]], 14), wood, 0, 0, 0, T);
  A(new THREE.CylinderGeometry(0.0215, 0.019, 0.05, 14), woodD, 0, 0.665, 0, T);
  for(let i=0;i<11;i++) A(new THREE.TorusGeometry(0.0168, 0.0022, 5, 16), blk, 0, 0.012 + i*0.024, 0, T).rotation.x = Math.PI/2;   // grip tape
  const hy = 0.745;
  A(rbox(0.09, 0.07, 0.07, 0.01), iron, 0, hy, 0, T); A(rbox(0.05, 0.018, 0.085, 0.004), iron, 0, hy, 0, T);
  // curved arms: tapered square sections; x>0 pick point, x<0 chisel blade
  const yc = x => hy + 0.012 - 0.95*x*x;
  function arm(sg, stations, mat){ for(let i=0;i<stations.length-1;i++){ const [x0,h0,t0] = stations[i], [x1,h1,t1] = stations[i+1];
      const a = V(sg*x0, yc(x0), 0), b = V(sg*x1, yc(x1), 0), L = a.distanceTo(b), last = i === stations.length-2;
      const m = frustum([[-h0,-t0],[-h0,t0],[h0,t0],[h0,-t0]], [[-h1,-t1],[-h1,t1],[h1,t1],[h1,-t1]], 0, L*1.01, last ? tipM : mat, T);
      m.position.copy(a); m.quaternion.setFromUnitVectors(V(0,1,0), b.sub(a).normalize()); } }
  arm(1, [[0.035,0.03,0.028],[0.12,0.026,0.024],[0.2,0.021,0.019],[0.28,0.015,0.013],[0.35,0.003,0.003]], iron);
  arm(-1, [[0.035,0.03,0.028],[0.11,0.023,0.027],[0.18,0.018,0.032],[0.25,0.012,0.038],[0.305,0.002,0.044]], iron);
  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
