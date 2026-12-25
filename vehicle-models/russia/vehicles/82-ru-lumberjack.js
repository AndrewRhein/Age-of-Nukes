// Russian lumberjack: big bearded man in a fur ushanka (team-colour crown, ear flaps down), quilted grey-green padded
// jacket (telogreika) under a team-colour carrying harness, canvas mittens, felt boots in rubber galoshes; felling axe
// cocked over the right shoulder. Same skeleton and stance as civilians/05-lumberjack. +X front, +Y up, +Z his right.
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
const SHZ = 0.222, LACED = false;                              // broad shoulders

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
  J.hips.position.y = 0.925;
  J.hips.rotation.set(0, -10*D, 0);                           // wound up to his right, weight on the back leg
  J.spine.rotation.set(0, -9*D, 1*D);
  J.chest.rotation.set(0, -11*D, 0);
  J.neck.rotation.set(0, 14*D, -3*D);
  J.head.rotation.set(0, 14*D, -3*D);
  J.l_clavicle.rotation.set(0, -12*D, 0);
  J.r_clavicle.rotation.set(-8*D, 0, 0);
  ik2(J.l_thigh, J.l_shin, V(0.17, 0.095, -0.17), V(1, 0, -0.2), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.13, 0.095, 0.20), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 8*D, 0)); setWQ(J.r_foot, qEuler(0, -32*D, 0));
  // axe: butt in the left hand in front of the breastbone, head high behind the right shoulder
  const TOOL = {at:V(0.35, 1.33, 0.115), u:V(-0.42, 0.85, 0.34), edge:V(1, 0.25, -0.35), l:0.07, r:0.275,
    poleL:V(0.35, -1, -0.75), poleR:V(-0.1, -0.7, 1.2)};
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
  id:'ru-lumberjack', name:'Russian Lumberjack', nation:'Russia',
  role:'Fells trees for timber',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);
  const sm = o => Object.assign({flatShading:false}, o || {});
  const team = mats.team;
  const quil = paint(0x70755d, sm()), quilD = paint(0x4b4f3c, sm());      // telogreika cloth
  const fur = paint(0x8b765e, {}), furD = paint(0x6b5743, {});            // ushanka fur, flat shaded so the tufts catch light
  // quilting: n padded channels round the part, sewn down between them
  const quilt = (g, n, d) => { const P = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox, ex = b.max.x-b.min.x || 1, ez = b.max.z-b.min.z || 1;
    for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z/ez, x/ex), k = 1 - d*Math.pow(1 - Math.abs(Math.sin(a*n/2)), 2.2); P.setX(i, x*k); P.setZ(i, z*k); }
    P.needsUpdate = true; g.computeVertexNormals(); return g; };
  // fur: push every point in or out by a tuft-sized amount (same place, same push, so seams stay shut)
  const tuft = (g, amp) => { const P = g.attributes.position, h = (x,y,z) => { const q = Math.sin(Math.round(x*900)*12.9898 + Math.round(y*900)*78.233 + Math.round(z*900)*37.719)*43758.5453; return q - Math.floor(q) - 0.5; };
    for(let i=0;i<P.count;i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x + amp*h(x,y,z), y + amp*h(y,z,x), z + amp*h(z,x,y)); } P.needsUpdate = true; g.computeVertexNormals(); return g; };
  const pants = paint(0x46463f, sm()), pantsD = paint(0x36362f, sm());
  const skin = paint(0xd9a07c, sm({roughness:0.78})), skinD = paint(0xb87a5a, sm()), hair = paint(0x5a3d26, {}), hairD = paint(0x45301e, {});
  const loopM = pantsD, eyelet = M(0xc7a24a, sm({roughness:0.4, metalness:0.3})), eyeW = M(0xf1ece2, sm({roughness:0.4})), blue = M(0x3f6f8c, sm()), pupil = M(0x161311, sm({roughness:0.3})), lip = paint(0x9c4f41, sm());
  const glove = paint(0xa39168, sm()), gloveD = paint(0x7c6c4a, sm());
  const bootM = paint(0x7d766c, sm()), feltD = paint(0x655f56, sm()), bootD = paint(0x222120, sm()), toeM = bootD, sole = M(0x191817, sm()), lace = sole, button = paint(0x2f2a24, sm());
  const leather = paint(0x4a2d1a, sm()), brassM = M(0xc7a24a, sm({roughness:0.4, metalness:0.3}));
  const wood = paint(0xc99a5b, sm()), woodD = paint(0x9f7340, sm()), steel = M(0x5d6367, sm({roughness:0.45, metalness:0.2})), steelF = M(0x5d6367, {roughness:0.45, metalness:0.2}), edgeM = M(0xe3e8ea, {roughness:0.25, metalness:0.2});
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
  // ---------- jeans, belt ----------
  A(ell(0.116, 0.108, 0.158, 22, 14), pants, -0.016, -0.016, 0, H);
  A(ell(0.092, 0.07, 0.12, 18, 12), pants, -0.004, -0.07, 0, H);
  A(lathe([[0,-0.10],[0.11,-0.094],[0.15,-0.074],[0.168,-0.045],[0.172,-0.01],[0.172,0.02],[0.168,0.066],[0,0.067]], 28).scale(0.72, 1, 1), pants, -0.004, 0, 0, H);
  // skirt of the padded jacket below the belt
  A(quilt(new THREE.LatheGeometry([[0.172,-0.02],[0.178,-0.112],[0.186,-0.116],[0.190,-0.108],[0.187,-0.04],[0.182,0.02],[0.175,0.05],[0.168,0.07]].map(q => new THREE.Vector2(...q)), 132).scale(0.75, 1, 1), 22, 0.035), quil, -0.004, 0, 0, H);
  A(lathe([[0.166,0.032],[0.1815,0.035],[0.1815,0.071],[0.166,0.074]], 28).scale(0.755, 1, 1), leather, -0.004, 0, 0, H);
  A(rbox(0.012, 0.046, 0.058, 0.005), brassM, 0.134, 0.053, 0, H); A(rbox(0.008, 0.026, 0.036, 0.003), leather, 0.138, 0.053, 0, H);

  // ---------- padded jacket: belly + chest, stand-up collar ----------
  const pSP = [[0,-0.06],[0.160,-0.055],[0.172,-0.01],[0.174,0.06],[0.170,0.13],[0.168,0.2],[0,0.205]];
  const pCH = [[0,-0.10],[0.142,-0.095],[0.163,-0.055],[0.170,-0.02],[0.176,0.07],[0.178,0.14],[0.170,0.19],[0.15,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]];
  const belly = A(quilt(lathe(pSP, 132).scale(0.76, 1, 1.02), 22, 0.036), quil, 0, 0, 0, SP);
  const chest = A(quilt(lathe(pCH, 132).scale(0.71, 1, 1.02), 22, 0.036), quil, 0, 0, 0, CH);
  A(quilt(lathe([[0.066,0.250],[0.084,0.257],[0.088,0.30],[0.082,0.314],[0.070,0.312]], 84), 14, 0.05), quilD, -0.008, 0, 0, CH);
  // ---------- head ----------
  const F = head({jaw:[0.076, 0.074, 0.071], noseH:0.027, noseW:0.0165, iris:blue, browH:0.013, browTilt:-0.16});
  // hair at the back and sides, below the beanie
  A(ell(0.086, 0.08, 0.081, 16, 10), hair, -0.016, 0.068, 0, HD);
  for(let i=0;i<9;i++){ const a = (112 + i*17)*D; const c = A(new THREE.ConeGeometry(0.02, 0.06, 6), i%2 ? hair : hairD, -0.014 + 0.066*Math.cos(a), 0.012, 0.066*Math.sin(a), HD); c.rotation.set(Math.PI, -a, 0); }   // shaggy nape
  // big full beard: jaw mass, sideburns, hanging locks, moustache
  A(ell(0.074, 0.068, 0.079, 16, 10), hair, 0.036, -0.004, 0, HD);
  A(ell(0.05, 0.062, 0.062, 14, 9), hair, 0.07, -0.035, 0, HD);
  for(const s of [-1,1]) A(ell(0.03, 0.066, 0.012, 12, 8), hair, 0.018, 0.055, 0.073*s, HD);
  for(const [x, y, z, l, r] of [[0.085,-0.05,0,0.10,0.03],[0.082,-0.045,0.026,0.09,0.026],[0.082,-0.045,-0.026,0.09,0.026],[0.066,-0.035,0.048,0.075,0.025],[0.066,-0.035,-0.048,0.075,0.025],[0.105,-0.03,0.013,0.09,0.02],[0.105,-0.03,-0.013,0.09,0.02],[0.043,-0.025,0.062,0.055,0.02],[0.043,-0.025,-0.062,0.055,0.02]]){
    const c = A(new THREE.ConeGeometry(r, l, 7), r > 0.024 ? hair : hairD, x, y - l*0.3, z, HD); c.rotation.set(Math.PI + z*4, 0, 0.12); }
  A(ell(0.007, 0.006, 0.021, 12, 8), lip, 0.110, 0.009, 0, HD);
  for(const s of [-1,1]){ const m = A(ell(0.014, 0.0125, 0.03, 12, 8), hairD, 0.107, 0.024, 0.021*s, HD); m.rotation.set(0.32*s, -0.45*s, 0);
    A(new THREE.ConeGeometry(0.009, 0.036, 7), hairD, 0.092, 0.008, 0.049*s, HD).rotation.set(Math.PI - 0.35*s, 0, 0); }
  // ---------- ushanka: team-colour cloth crown, fur front flap, neck flap and ear flaps let down ----------
  const BN = new THREE.Group(); BN.name = 'hat'; HD.add(BN); BN.position.set(0.0, 0.112, 0); BN.rotation.z = 0.10;
  const bp = [[0.094,0.0],[0.101,0.03],[0.104,0.07],[0.101,0.095],[0.088,0.116],[0.055,0.128],[0.02,0.131],[0,0.131]], BZ = 0.93, BX = 1.14;
  A(lathe(bp, 28).scale(BX, 1, BZ), team, 0, 0, 0, BN);
  for(const t of [0, 90]) A(tube([...bp.slice(1,7).map(([r,y]) => V((r+0.001)*BX*Math.cos(t*D), y, (r+0.001)*BZ*Math.sin(t*D))), ...bp.slice(1,7).reverse().map(([r,y]) => V(-(r+0.001)*BX*Math.cos(t*D), y, -(r+0.001)*BZ*Math.sin(t*D)))], 0.0036, 30, 5), team, 0, 0, 0, BN);
  const furBand = (t0, t1, ys, r0, r1, mat, seg) => { const m = (ys[0]+ys[1])/2, h = (ys[1]-ys[0])/2, c = [];
    for(let i=0;i<=8;i++){ const a = -Math.PI/2 + i/8*Math.PI; c.push(new THREE.Vector2(r0 + (r1-r0)*Math.cos(a), m + h*Math.sin(a))); } c.push(new THREE.Vector2(r0-0.006, ys[1]-0.01), new THREE.Vector2(r0-0.006, ys[0]+0.01), c[0].clone());
    return A(tuft(new THREE.LatheGeometry(c, seg, (90+t0)*D, (t1-t0)*D).scale(BX, 1, BZ), 0.0085), mat, 0, 0, 0, BN); };
  furBand(50, 310, [-0.030, 0.040], 0.098, 0.128, fur, 40);                                        // sides and back
  furBand(-58, 58, [-0.012, 0.082], 0.100, 0.136, fur, 24);                                        // turned-up front flap
  A(tuft(ell(0.028, 0.062, 0.076, 14, 10), 0.010), furD, -0.098, -0.060, 0, BN).rotation.z = -0.16; // neck flap
  for(const s of [-1,1]){
    const f = new THREE.Group(); f.position.set(-0.012, -0.012, 0.099*s); f.rotation.set(-0.42*s, 0, 0.05); BN.add(f);   // ear flap, swung a little outward
    A(tuft(rbox(0.088, 0.135, 0.020, 0.009), 0.0), fur, 0, -0.062, 0.002*s, f);
    A(tuft(ell(0.047, 0.076, 0.017, 16, 12), 0.010), furD, 0, -0.066, 0.004*s, f);
    A(tuft(ell(0.034, 0.026, 0.015, 12, 8), 0.008), fur, 0.004, -0.136, 0.002*s, f);
    rod(f, V(0.006,-0.15,0), V(0.012,-0.215,0.004*s), 0.0036, button, 6); A(ell(0.0055,0.008,0.0055,8,6), button, 0.0125, -0.218, 0.004*s, f);  // tie string
  }
  // ---------- quilted sleeves to the wrist ----------
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_', CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'];
    A(quilt(ell(0.055, 0.040, 0.088, 16, 10), 6, 0.03), quil, -0.012, -0.002, 0.095*s, CL);
    A(quilt(capsule(LUA, 0.062, 0.053, 60, [[0.066,-0.05],[0.064,-0.11],[0.058,-0.2]]), 10, 0.07), quil, 0, 0, 0, UA);
    A(new THREE.TorusGeometry(0.060, 0.0035, 5, 24).rotateX(Math.PI/2), quilD, 0, -0.03, 0, UA).rotation.x = 0.5*s;             // armhole seam
    A(quilt(capsule(LFA-0.05, 0.053, 0.043, 60, [[0.055,-0.06],[0.050,-0.14]]), 10, 0.07), quil, 0, 0, 0, FAr);
    A(lathe([[0.034,-0.232],[0.0455,-0.229],[0.047,-0.205],[0.042,-0.198]], 20), quilD, 0, 0, 0, FAr);                          // cuff
    onLimb(A(ell(0.008, 0.042, 0.034, 12, 8), quilD, 0, 0, 0, FAr), s, -90, -0.01, 0.050);                                       // elbow patch
  }
  // =====================================================================
  // ARMS and LEGS: big canvas mittens, felt boots in galoshes
  // =====================================================================
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_', HA = J[p+'hand'];
    A(ell(0.041, 0.038, 0.036, 16, 12), glove, 0, -0.004, 0, HA);                                              // wrist
    A(lathe([[0.030,-0.268],[0.040,-0.262],[0.045,-0.235],[0.052,-0.192],[0.044,-0.190]], 20), glove, 0, 0, 0, J[p+'forearm']);   // gauntlet, on the forearm
    A(lathe([[0.046,-0.203],[0.0520,-0.201],[0.0535,-0.190],[0.046,-0.188]], 20), gloveD, 0, 0, 0, J[p+'forearm']);
    A(rbox(0.082, 0.090, 0.034, 0.015), glove, 0.001, -0.05, -0.001*s, HA); A(ell(0.048, 0.056, 0.024, 16, 10), glove, 0.001, -0.05, 0.003*s, HA);
    A(rbox(0.076, 0.005, 0.006, 0.0018), gloveD, 0.001, -0.03, 0.0225*s, HA);   // seam across the back of the mitten
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);
    for(const f of Object.keys(FING)){ const [, , l1, l2, r] = FING[f];
      if(f === 'middle') for(const [j, l, a, b] of [[p+f, l1, 0.0185, 0.019], [p+f+'2', l2, 0.019, 0.0165]]) A(capsule(l, a, b, 16).scale(2.35, 1, 1), glove, -0.0085, 0, 0, J[j]); }   // four fingers in one mitten
    A(capsule(0.04, 0.0165, 0.0155, 10), glove, 0, 0, 0, J[p+'thumb']); A(capsule(0.032, 0.0152, 0.013, 10), glove, 0, 0, 0, J[p+'thumb2']);

    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.062, 20, [[0.09,-0.09],[0.083,-0.22],[0.072,-0.33]]).scale(1, 1, 0.95), pants, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.05, 0.0875], [-0.2, 0.0825], [-0.38, 0.0655]], 0.006, 0.005, loopM);
    plate(crescent(0.054, 0.052, 0.0675, 0.0635, -44, 44, 10), -0.105, 0.004, pantsD, SH, 0.004);                                       // knee patch
    A(ell(0.04, 0.085, 0.046, 14, 10), pants, -0.02, -0.115, 0, SH);
    // boot: shaft, laced tongue, sole, instep, toe box
    A(lathe([[0.0004,-0.41],[0.048,-0.405],[0.056,-0.37],[0.058,-0.31],[0.062,-0.24],[0.068,-0.17],[0.071,-0.125],[0.069,-0.112],[0.060,-0.108],[0.0004,-0.112]], 22).scale(1.14, 1, 1), bootM, 0, 0, 0, SH);
    for(const [y,r,t] of [[-0.355,0.0572,0.14],[-0.325,0.0578,-0.10]]) A(new THREE.TorusGeometry(r, 0.0045, 6, 20).rotateX(Math.PI/2).scale(1.14, 1, 1), feltD, 0, y, 0, SH).rotation.z = t;   // creases in the felt
    A(lathe([[0.066,-0.128],[0.0725,-0.126],[0.0722,-0.112],[0.066,-0.107]], 22).scale(1.14, 1, 1), feltD, 0, 0, 0, SH);
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.06, 0.04), -0.095, -0.079, sole, FT, 0.003);
    plate(grow(fo, 1.03, 0.04), -0.084, -0.075, bootD, FT, 0.002);
    plate(grow(fo, 1.05, 0.04), -0.084, -0.042, bootD, FT, 0.008);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.020, 0.036, 0.043, 14, 8), bootD, -0.062, -0.050, 0, FT); A(ell(0.074, 0.056, 0.055, 18, 12), bootM, -0.004, -0.006, 0, FT); A(ell(0.075, 0.034, 0.050, 16, 10), bootM, 0.075, -0.030, 0, FT);
    for(let i=0;i<5;i++){ const x = -0.058 + i*0.05; A(rbox(0.016, 0.006, 0.1, 0.002), sole, x, -0.092, 0, FT); }
    for(const k of [-1,1]) for(let i=0;i<7;i++){ const x = -0.045 + i*0.03; A(rbox(0.011, 0.014, 0.008, 0.002), sole, x, -0.087, (x < 0 ? 0.0475 + 0.05*Math.max(-0.035, x) : 0.0485 + 0.035*x)*k, FT); }   // welt lugs
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.06, 0.0), -0.027, -0.011, sole, TO, 0.003);
    plate(grow(to, 1.03, 0.0), -0.016, -0.007, bootD, TO, 0.002);
    plate(grow(to, 1.03, 0.0), -0.016, 0.003, bootD, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootD, TO);
    A(ell(0.036, 0.021, 0.046, 14, 8), toeM, 0.072, 0.002, 0, TO);
  }
  for(const s of [-1,1]){ const SH = J[(s > 0 ? 'r_' : 'l_')+'shin'];
    A(capsule(0.20, 0.0625, 0.054, 18, [[0.063,-0.08],[0.058,-0.17]]).scale(1, 1, 0.95), pants, 0, 0, 0, SH);
    A(lathe([[0.060,-0.138],[0.0735,-0.132],[0.0755,-0.116],[0.070,-0.09],[0.060,-0.06]], 20).scale(1.06, 1, 1), pants, 0, 0, 0, SH);   // trousers bloused over the felt
  }

  // BULK: thicken each bone's meshes round its own axis (joints stay put). A big, barrel-chested man.
  const BULK = {hips:[1.30,1.22], spine:[1.36,1.22], chest:[1.36,1.20], neck:[1.16,1.18], clavicle:[1.3,1.4],
    upperarm:[1.36,1.36], forearm:[1.34,1.34], thigh:[1.28,1.25], shin:[1.24,1.22], foot:[1.12,1.18], toes:[1.12,1.18]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.24*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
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

  // ---------- carrying harness (team colour), laid on the finished jacket ----------
  const torso = [belly, chest];
  for(const s of [-1,1]){
    torso.push(J[(s > 0 ? 'r_' : 'l_')+'clavicle'].children.find(o => o.isMesh));
  }
  const ray = (a, z0, z1) => { const d = V(Math.cos(a*D), Math.sin(a*D), 0); return hit(CH, V(d.x*0.8, 0.05 + d.y*0.8, z0), V(-d.x, -d.y, (z1-z0)), torso); };
  for(const s of [-1,1]){
    const hs = [];
    for(let i=0;i<=44;i++){ const a = -57 + i/44*292, k = i/44;                // up the front, over the shoulder, down the back
      const z = a < 90 ? 0.088 + 0.034*Math.min(1, (a+57)/147) : 0.122 - 0.082*Math.pow(Math.min(1, (a-90)/100), 1.3) + (a > 190 ? 0.03*(a-190)/45 : 0);
      hs.push(ray(a, z*s, z*s)); }
    ribbon(hs, 0.052, 0.013, team, CH);
    for(const a of [-46, 226]){ const h = ray(a, (a < 0 ? 0.09 : 0.064)*s, (a < 0 ? 0.09 : 0.064)*s); if(h) seat(A(rbox(0.014, 0.05, 0.05, 0.005), leather, 0, 0, 0, CH), h, 0.008); }
    const ad = ray(14, 0.105*s, 0.105*s); if(ad) seat(A(rbox(0.01, 0.026, 0.056, 0.003), brassM, 0, 0, 0, CH), ad, 0.009);
    // slanted side pocket
    const out = hit(CH, V(0.8, -0.05, 0.135*s), V(-1, 0, 0), torso); if(out) seat(A(rbox(0.012, 0.085, 0.016, 0.004), quilD, 0, 0, 0, CH), out, 0.002, -0.35*s);
  }
  const bk = ray(188, 0, 0); if(bk) seat(A(rbox(0.012, 0.06, 0.075, 0.006), leather, 0, 0, 0, CH), bk, 0.012);
  // button placket
  const pl = []; for(let i=0;i<=14;i++) pl.push(hit(CH, V(0.8, 0.215 - i*0.0275, 0), V(-1, 0, 0), torso));
  ribbon(pl, 0.040, 0.007, quilD, CH);
  for(let i=1;i<14;i+=3) if(pl[i]) seat(A(ell(0.005, 0.0095, 0.0095, 10, 6), button, 0, 0, 0, CH), pl[i], 0.009);

  // =====================================================================
  // FELLING AXE (own group 'tool' in the right hand; Y up the handle, X = cutting edge side)
  // =====================================================================
  const T = J.tool;
  A(lathe([[0,0.0],[0.017,0.004],[0.0175,0.05],[0.0165,0.2],[0.0165,0.45],[0.018,0.7],[0.02,0.9],[0.019,0.955],[0,0.957]], 14).scale(1.05, 1, 0.9), wood, 0, 0, 0, T);
  A(ell(0.027, 0.03, 0.019, 14, 10), wood, -0.006, 0.002, 0, T);                 // swell knob
  A(new THREE.CylinderGeometry(0.0205, 0.019, 0.1, 14), woodD, 0, 0.80, 0, T);     // overstrike collar
  const hy = 0.90;
  extrude([[-0.085,-0.042],[-0.078,-0.05],[-0.02,-0.05],[0,-0.058],[0.035,-0.048],[0.035,0.043],[0,0.048],[-0.02,0.042],[-0.078,0.042],[-0.085,0.034]].map(([x,y]) => [x, y+hy]), 0.06, steelF, 0, T, 0.006);
  const wedge = (x0, a0, b0, t0, x1, a1, b1, t1, mat) => { const m = frustum([[-a0,-t0],[-a0,t0],[-b0,t0],[-b0,-t0]].map(([a,z]) => [a, z]), [[-a1,-t1],[-a1,t1],[-b1,t1],[-b1,-t1]], x0, x1, mat, T); m.rotation.z = -Math.PI/2; m.position.y = hy; return m; };
  wedge(0.03, 0.044, -0.05, 0.029, 0.115, 0.062, -0.082, 0.014, steelF);
  wedge(0.114, 0.062, -0.082, 0.014, 0.158, 0.085, -0.115, 0.0075, steelF);
  wedge(0.157, 0.085, -0.115, 0.0075, 0.188, 0.088, -0.12, 0.001, edgeM);
  A(rbox(0.03, 0.012, 0.01, 0.002), steel, 0, 0.955, 0, T);                      // eye wedge
  root.updateMatrixWorld(true);
  root.userData.skeleton = describe(THREE, J);
  }
});
})();
