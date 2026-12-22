// US aircraft carrier deck crew director — jointed figure on the shared marine skeleton. Team-colour jersey, cranial
// helmet with goggles and ear cups, flotation vest; right wand raised ('rifle' joint), left wand pointing the way ('wand' joint).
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
  // hand on a tool: grip centre (world), thumb-ward grip axis, direction from fingers to wrist, elbow pole
  function handOn(p, s, grip, axis, toWrist, off, pole){
    const X = axis.clone().normalize(), Y = toWrist.clone(); Y.sub(X.clone().multiplyScalar(Y.dot(X))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    ik2(J[p+'upperarm'], J[p+'forearm'], grip.clone().sub(off.clone().applyQuaternion(q)), pole, LUA, LFA, 1);
    setWQ(J[p+'hand'], q); root.updateMatrixWorld(true);
  }
  function fingers(p, s, c, th){
    for(const f of Object.keys(FING)){ J[p+f].rotation.set(s*c[f][0]*D, 0, 0); J[p+f+'2'].rotation.set(s*c[f][1]*D, 0, 0); }
    J[p+'thumb'].rotation.set(s*th[0]*D, 0, th[1]*D, 'ZXY'); J[p+'thumb2'].rotation.set(s*th[2]*D, 0, 0);
  }
  const GRIP = {index:[68,84], middle:[72,88], ring:[74,88], pinky:[78,86]};
  // body attitude: wide braced stance, left knee bent, leaning into the signal; eyes on the aircraft ahead
  J.hips.position.set(0, 0.875, -0.03);
  J.hips.rotation.set(-3*D, -6*D, 0);
  J.spine.rotation.set(-3*D, 2*D, -4*D);
  J.chest.rotation.set(-3*D, 3*D, -3*D);
  J.neck.rotation.set(3*D, 2*D, 4*D);
  J.head.rotation.set(3*D, 8*D, 1*D);
  J.r_clavicle.rotation.set(-16*D, 0, 0);
  J.l_clavicle.rotation.set(5*D, 0, 0);
  ik2(J.l_thigh, J.l_shin, V(0.12, 0.095, -0.33), V(1, 0, -0.55), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.09, 0.095, 0.31), V(1, 0, 0.5), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 34*D, 0)); setWQ(J.r_foot, qEuler(0, -30*D, 0));
  root.updateMatrixWorld(true);
  const GR = {index:[66,84], middle:[70,88], ring:[72,88], pinky:[76,86]};
  fingers('r_', 1, GR, [62, 34, 34]); fingers('l_', -1, GR, [62, 34, 34]);
  const P = new THREE.Vector3();
  // right arm up and out, palm forward, wand near vertical
  J.r_upperarm.getWorldPosition(P);
  handOn('r_', 1, P.clone().add(V(0.10, 0.47, 0.27)), V(0.10, 0.84, -0.54), V(-0.12, -0.56, -0.82), V(-0.004, -0.072, -0.031), V(-0.2, -0.45, 1));
  // left arm straight out to the side, wand pointing on
  J.l_upperarm.getWorldPosition(P);
  handOn('l_', -1, P.clone().add(V(0.16, -0.03, -0.58)), V(0.16, 0.72, -0.68), V(0.0, 0.68, 0.73), V(-0.004, -0.072, 0.031), V(-0.35, -0.9, 0));
  const t = 17*D;                                                        // wands tip slightly along the fingers
  joint('rifle', 'r_hand', -0.004, -0.072, -0.031).rotation.z = -t;
  joint('wand', 'l_hand', -0.004, -0.072, 0.031).rotation.z = -t;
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
  id:'us-deckcrew', name:'US Deck Crew Director', nation:'United States',
  role:'Support crew: directs aircraft on the carrier deck',
  skeleton: SKEL,
  build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, paint, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  // ---------- materials ----------
  const sm = o => Object.assign({flatShading:false}, o || {});
  // plain cloth with a weave, faint creases and optional stains [u, v, radius, colour, alpha]
  function cloth(seed, base, crease, stains, preview){
    let s = seed*7919 + 13; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,n,n);
    for(let i=0;i<5000;i++){ g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(Math.floor(r()*n), Math.floor(r()*n), 2, 1); }
    g.strokeStyle = crease; g.lineWidth = 2.5;
    for(let i=0;i<16;i++){ const x = r()*n, y = r()*n, a = (r()-0.5)*1.2, L = 14+r()*26; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.cos(a)*L*0.5, y+Math.sin(a)*L*0.5+4, x+Math.cos(a)*L, y+Math.sin(a)*L); g.stroke(); }
    for(const [u, v, rad, col, al] of stains){ g.fillStyle = col;
      for(let k=0;k<9;k++){ g.globalAlpha = al*(0.35+r()*0.5); const a = r()*6.28, d = rad*n*r()*0.75, q = rad*n*(0.35+r()*0.5);
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ g.beginPath(); g.ellipse(u*n+Math.cos(a)*d+ox, (1-v)*n+Math.sin(a)*d+oy, q, q*(0.5+r()*0.5), a, 0, 6.3); g.fill(); } }
      g.globalAlpha = 1; }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    const m = M(0xffffff, {map:t, vertexColors:true, flatShading:false}); m.userData.ao = true; m.userData.preview = [preview]; return m;
  }
  const uni = cloth(11, '#a08f69', 'rgba(80,66,40,0.16)', [[0.3,0.4,0.06,'#4a4030',0.22]], '#96865f');
  const vestM = cloth(6, '#5d6650', 'rgba(26,30,20,0.32)', [], '#5a634e');
  const CLOTHS = [uni, vestM];
  const uniD = paint(0x7d6e4d, sm()), vestD = paint(0x434b39, sm()), web = paint(0x343a30, sm());
  const tape = M(0xdfe3e2, sm({roughness:0.35})), white = M(0xe9e7de, sm());
  const skin = paint(0xd3a07c, sm({roughness:0.78})), skinD = paint(0xaa7558, sm()), hair = M(0x6b4426, sm());
  const eyeW = M(0xece8df, sm({roughness:0.5})), iris = M(0x3b4a52, sm({roughness:0.3})), lipM = paint(0xb3735c, sm());
  const glove = paint(0xb39a6c, sm()), gloveD = paint(0x7d6846, sm());
  const bootM = paint(0x46403a, sm()), bootD = paint(0x34302c, sm()), sole = M(0x26231f, sm()), lace = M(0x8b8474, sm());
  const blk = M(0x2a2c2d, sm({roughness:0.6})), rub = M(0x222222, sm()), metal = M(0x8d9396, sm({roughness:0.4}));
  const goggle = M(0x45606a, sm({roughness:0.12, side:THREE.DoubleSide})), shine = M(0xb9d3da, sm({roughness:0.2}));
  const glow = M(0xff8a1e, sm({emissive:0xff6a00, emissiveIntensity:0.75, roughness:0.4})), glowT = M(0xffc26a, sm({emissive:0xff9a30, emissiveIntensity:0.9}));
  const redM = M(0xb5321f, sm()), yel = M(0xe0b32a, sm());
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
  const isCamo = m => CLOTHS.includes(m);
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

  // bare face: one smooth surface, simple eyes, brows, nose, lips, ears
  function face(HD, o){
    // skull, cheeks and jaw as one smooth surface: rows of [y, front x, back x, half width]
    const rows = [[-0.030,0.050,0.010,0.012],[-0.027,0.074,-0.012,0.026],[-0.020,0.087,-0.030,0.037],[-0.008,0.0925,-0.045,0.046],[0.010,0.0925,-0.062,0.054],[0.030,0.0945,-0.078,0.062],
      [0.050,0.0975,-0.087,0.0685],[0.070,0.0985,-0.090,0.0735],[0.085,0.098,-0.0915,0.0765],[0.105,0.102,-0.092,0.079],[0.130,0.097,-0.089,0.078],[0.155,0.084,-0.076,0.068],[0.178,0.061,-0.053,0.050],[0.193,0.034,-0.024,0.027],[0.200,0.006,0.002,0.002]];
    const n = 32, pos = [], idx = [];
    rows.forEach(([y, f, b, w]) => { const k = y < 0.06 ? 1 - o.slim*Math.min(1, (0.06-y)/0.05) : 1;
      for(let j=0;j<=n;j++){ const a = j/n*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a), cx = ca > 0 ? 0.006 : 0.006; pos.push(cx + (ca > 0 ? f - cx : cx - b)*Math.sign(ca)*Math.pow(Math.abs(ca), 0.92), y, w*k*Math.sign(sa)*Math.pow(Math.abs(sa), 0.92)); } });
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n;j++){ const a = i*(n+1)+j, b = a+n+1; idx.push(a, b, a+1, a+1, b, b+1); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
    { const N = hg.attributes.normal; for(let i=0;i<rows.length;i++){ const a = i*(n+1), b = a+n, v = V(N.getX(a)+N.getX(b), N.getY(a)+N.getY(b), N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); A(hg, skin, 0, 0, 0, HD);
    A(ell(0.02, 0.012, 0.055, 14, 8), skin, 0.085, 0.104, 0, HD);                   // brow
    for(const s of [-1,1]){
      A(ell(0.016, 0.028, 0.009, 10, 8), skin, -0.006, 0.072, 0.08*s, HD);
      A(ell(0.009, 0.017, 0.004, 8, 6), skinD, -0.003, 0.072, 0.087*s, HD);
      A(ell(0.008, 0.0075, 0.0135, 12, 8), eyeW, 0.094, 0.083, 0.031*s, HD);
      A(ell(0.004, 0.0062, 0.0058, 10, 8), iris, 0.1005, 0.083, 0.030*s, HD);
      const lid = A(rbox(0.008, 0.0035, 0.03, 0.0015), o.lid, 0.099, 0.0912, 0.031*s, HD); lid.rotation.set(0.1*s, 0.18*s, 0);
      const b = A(rbox(0.007, o.brow, 0.032, 0.002), hair, 0.102, 0.105, 0.031*s, HD); b.rotation.set(0.12*s, 0.2*s, 0);
    }
    A(ell(0.015, 0.026, 0.0095, 10, 8), skin, 0.1, 0.064, 0, HD).rotation.z = -0.3;
    A(ell(0.011, 0.0095, 0.0135, 10, 8), skin, 0.109, 0.047, 0, HD);
    A(ell(0.007, 0.0045, 0.018, 12, 6), o.lip, 0.094, 0.022, 0, HD); A(ell(0.007, 0.005, 0.015, 12, 6), o.lip, 0.0925, 0.0155, 0, HD);
    A(rbox(0.003, 0.0018, 0.032, 0.0008), skinD, 0.1005, 0.0187, 0, HD);
  }

  // PELVIS: khaki flight-deck trousers, web belt
  const H = J.hips;
  A(ell(0.114, 0.108, 0.158, 20, 14), uni, -0.014, -0.018, 0, H);
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0, -0.085, 0, H);
  A(lathe([[0.150,-0.06],[0.160,-0.03],[0.162,0.02],[0.162,0.05],[0.160,0.058],[0.0004,0.06]], 24).scale(0.72, 1, 1), uni, 0, 0, 0, H);
  A(lathe([[0.158,0.012],[0.165,0.013],[0.164,0.046],[0.156,0.047]], 28).scale(0.72, 1, 1), web, 0, 0, 0, H);
  A(rbox(0.007, 0.034, 0.046, 0.002), metal, 0.120, 0.03, 0, H);
  A(rbox(0.006, 0.09, 0.012, 0.002), uniD, 0.118, -0.03, 0.004, H).rotation.z = 0.05;
  for(const th of [28, -28, 90, -90, 150, 210]) onEll(A(rbox(0.005, 0.05, 0.013, 0.002), uniD, 0, 0, 0, H), 0.119, 0.165, th, 0.03, 0.001);

  // SPINE and CHEST: team jersey (long sleeves, mock neck)
  const SP = J.spine, CH = J.chest;
  A(lathe([[0,-0.066],[0.143,-0.064],[0.149,-0.042],[0.153,-0.01],[0.152,0.06],[0.153,0.14],[0.156,0.2],[0,0.205]], 28).scale(0.72, 1, 1), team, 0, 0, 0, SP);
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 28).scale(0.66, 1, 1), team, 0, 0, 0, CH);
  A(lathe([[0.058,0.255],[0.066,0.262],[0.063,0.312],[0.057,0.316],[0.052,0.31]], 20), team, 0.0, 0, 0, CH);

  // FLOTATION VEST: two zipped fronts, back panel, padded collar, reflective tape, pouches
  const FI = [0.116, 0.172], FO = [0.140, 0.188];
  const pan = (a, b, y0, y1, m, k=0, bev=0.008) => { const q = plate(crescent(FI[0], FI[1], FO[0]+k, FO[1]+k, a, b, 14), y0, y1, m, CH, bev); if(isCamo(m)) cuv(q.geometry); return q; };
  for(const s of [-1,1]){
    const seg = (a, b) => s > 0 ? [a, b] : [-b, -a];
    pan(...seg(2.5, 58), -0.175, 0.125, vestM); pan(...seg(2.5, 40), 0.12, 0.185, vestM, -0.003);
    pan(...seg(122, 179.6), -0.175, 0.14, vestM); pan(...seg(140, 179.6), 0.135, 0.205, vestM, -0.003);
    pan(...seg(54, 126), -0.165, 0.01, vestD, -0.009);                                                    // side mesh
    for(const y of [-0.135, -0.045]){ pan(...seg(56, 124), y, y+0.026, web, -0.006, 0.003); onEll(A(rbox(0.012, 0.034, 0.04, 0.004), blk, 0, 0, 0, CH), FO[0], FO[1], 88*s, y+0.013, -0.004); }
    const st = A(new THREE.TorusGeometry(0.122, 0.012, 8, 22, Math.PI), vestM, 0, 0.155, 0.098*s, CH); st.scale.set(1.02, 1.03, 2.5); cuv(st.geometry);
    // reflective tape: two bands round the body, one over each shoulder
    for(const y of [-0.112, 0.045]){ pan(...seg(5, 57), y, y+0.03, tape, 0.0105, 0.002); pan(...seg(123, 178), y, y+0.03, tape, 0.0105, 0.002); }
    const ts = A(new THREE.TorusGeometry(0.1375, 0.0024, 5, 22, Math.PI), tape, 0, 0.157, 0.100*s, CH); ts.scale.set(1.0, 1.03, 5);
    // team panel on each shoulder blade and pocket flap
    onEll(A(rbox(0.006, 0.04, 0.07, 0.002), team, 0, 0, 0, CH), FO[0], FO[1], 180 + 22*s, 0.106, 0.009);
    // low front pockets
    onEll(A(rbox(0.034, 0.075, 0.075, 0.01), vestM, 0, 0, 0, CH), FO[0], FO[1], 33*s, -0.03, 0.012);
    onEll(A(rbox(0.038, 0.026, 0.079, 0.006), vestD, 0, 0, 0, CH), FO[0], FO[1], 33*s, 0.005, 0.014);
    onEll(A(rbox(0.005, 0.03, 0.014, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], 33*s, -0.008, 0.033);
    // padded float collar down each side of the neck opening
    A(tube([V(-0.105,0.245,0.012*s), V(-0.078,0.278,0.062*s), V(0.0,0.297,0.092*s), V(0.07,0.268,0.084*s), V(0.112,0.21,0.062*s), V(0.133,0.14,0.045*s), V(0.142,0.085,0.036*s)], 0.021, 30, 9), vestD, 0, 0, 0, CH);
    A(ell(0.02, 0.022, 0.021, 10, 8), vestD, 0.142, 0.083, 0.036*s, CH); A(tube([V(0.09,0.262,0.086*s), V(0.133,0.21,0.066*s), V(0.153,0.14,0.05*s), V(0.161,0.09,0.042*s)], 0.003, 18, 5), tape, 0, 0, 0, CH);
  }
  A(rbox(0.012, 0.35, 0.012, 0.003), blk, 0.146, 0.0, 0, CH); for(let i=0;i<9;i++) A(rbox(0.004, 0.008, 0.016, 0.001), metal, 0.152, -0.16 + i*0.026, 0, CH);  // zip
  for(const y of [-0.075, 0.005]){ A(rbox(0.012, 0.03, 0.05, 0.004), blk, 0.155, y, 0, CH); for(const k of [-1,1]) A(rbox(0.008, 0.022, 0.05, 0.002), web, 0.151, y, 0.045*k, CH).rotation.y = -0.16*k; }                // buckles
  // inflator: cylinder, red pull tab and lanyard (left); strobe and whistle (right)
  onEll(A(C(0.0125, 0.075, 12), metal, 0, 0, 0, CH), FO[0], FO[1], -56, -0.075, 0.012); onEll(A(rbox(0.026, 0.028, 0.03, 0.004), blk, 0, 0, 0, CH), FO[0], FO[1], -56, -0.03, 0.012);
  onEll(A(rbox(0.006, 0.05, 0.007, 0.002), blk, 0, 0, 0, CH), FO[0], FO[1], -56, -0.055, 0.027); onEll(A(ell(0.009, 0.017, 0.012, 10, 8), redM, 0, 0, 0, CH), FO[0], FO[1], -56, -0.088, 0.027);
  onEll(A(rbox(0.026, 0.06, 0.034, 0.005), yel, 0, 0, 0, CH), FO[0], FO[1], 58, -0.07, 0.01); onEll(A(lathe([[0,-0.03],[0.013,-0.03],[0.013,0],[0.009,0.012],[0,0.015]], 12), shine, 0, 0, 0, CH), FO[0], FO[1], 58, -0.012, 0.01);
  onEll(A(rbox(0.012, 0.03, 0.012, 0.003), yel, 0, 0, 0, CH), FO[0], FO[1], 24, 0.095, 0.004); onEll(A(C(0.008, 0.012, 10), yel, 0, 0, 0, CH), FO[0], FO[1], 24, 0.083, 0.008);
  A(tube([V(0.128,0.105,0.082), V(0.134,0.128,0.09), V(0.12,0.165,0.082)], 0.0018, 12, 4), white, 0, 0, 0, CH);
  // radio on the back with the headset lead
  onEll(A(rbox(0.042, 0.115, 0.075, 0.008), vestD, 0, 0, 0, CH), FO[0], FO[1], 180, -0.02, 0.018); onEll(A(rbox(0.034, 0.04, 0.062, 0.005), blk, 0, 0, 0, CH), FO[0], FO[1], 180, 0.045, 0.018); onEll(A(rbox(0.005, 0.02, 0.08, 0.002), web, 0, 0, 0, CH), FO[0], FO[1], 180, 0.0, 0.039);
  for(const z of [-0.018, 0.014]) A(C(0.007, 0.014, 10), blk, -0.158, 0.071, z, CH);
  A(C(0.0045, 0.13, 8), blk, -0.158, 0.13, -0.0, CH);
  A(tube([V(-0.158,0.074,-0.018), V(-0.176,0.14,-0.04), V(-0.15,0.225,-0.058), V(-0.095,0.285,-0.066)], 0.0035, 24, 5), blk, 0, 0, 0, CH);
  A(new THREE.TorusGeometry(0.026, 0.005, 6, 14, Math.PI).rotateY(Math.PI/2), web, -0.139, 0.205, 0, CH);

  // NECK and HEAD
  const NK = J.neck;
  A(lathe([[0,-0.04],[0.06,-0.035],[0.058,0.02],[0.056,0.07],[0.057,0.11],[0,0.125]], 18).scale(0.95, 1, 1), skin, 0, 0, 0, NK);
  const HD = J.head;
  face(HD, {slim:-0.04, lip:lipM, lid:skinD, brow:0.007});
  for(const s of [-1,1]) A(ell(0.007, 0.006, 0.019, 10, 6), hair, 0.098, 0.032, 0.013*s, HD).rotation.x = 0.28*s;                          // moustache
  // cranial: cloth liner, hard front and rear shells in team colour, reflective tape
  const hc = V(0.004, 0.1, 0);
  const sph = (k, p0, p1, t0, t1, ws=22, hs=12) => new THREE.SphereGeometry(1, ws, hs, p0*D, (p1-p0)*D, t0*D, (t1-t0)*D).scale(0.119*k, 0.121*k, 0.101*k);
  A(sph(0.965, 0, 360, 0, 77, 30, 12), web, hc.x, hc.y, hc.z, HD);                                                                          // liner crown
  A(sph(0.965, -82, 82, 70, 128), web, hc.x, hc.y, hc.z, HD);                                                                                // liner, nape and sides
  const put = (g, m) => { m.side = m === team ? m.side : THREE.DoubleSide; return add(g, m, hc.x, hc.y, hc.z, HD); };
  // hard shells: closed slabs (outer skin, inner skin, rim) following the head
  const hpt = (ph, th, k) => V(0.119*k*Math.sin(th*D)*Math.cos(ph*D), 0.121*k*Math.cos(th*D), 0.101*k*Math.sin(th*D)*Math.sin(ph*D));
  function slab(uv, k0, k1, nu, nv, mat){ // uv(u,v) -> [phi, theta]
    const pos = [], idx = [], id = (l,i,j) => l*(nu+1)*(nv+1) + i*(nv+1) + j;
    for(let l=0;l<2;l++) for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const [a,b] = uv(i/nu, j/nv), p = hpt(a, b, l ? k0 : k1); pos.push(p.x, p.y, p.z); }
    const q = (a,b,c,d) => idx.push(a,b,c,a,c,d);
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ q(id(0,i,j), id(0,i+1,j), id(0,i+1,j+1), id(0,i,j+1)); q(id(1,i,j), id(1,i,j+1), id(1,i+1,j+1), id(1,i+1,j)); }
    for(let i=0;i<nu;i++){ q(id(0,i,0), id(1,i,0), id(1,i+1,0), id(0,i+1,0)); q(id(0,i,nv), id(0,i+1,nv), id(1,i+1,nv), id(1,i,nv)); }
    for(let j=0;j<nv;j++){ q(id(0,0,j), id(0,0,j+1), id(1,0,j+1), id(1,0,j)); q(id(0,nu,j), id(1,nu,j), id(1,nu,j+1), id(0,nu,j+1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // make sure the outer skin faces outward
    const P = g.attributes.position, a = idx[0], b = idx[1], c = idx[2], A0 = V(P.getX(a),P.getY(a),P.getZ(a)), n = V(P.getX(b),P.getY(b),P.getZ(b)).sub(A0).cross(V(P.getX(c),P.getY(c),P.getZ(c)).sub(A0));
    if(n.dot(A0) < 0){ for(let i=0;i<idx.length;i+=3){ const t = idx[i+1]; idx[i+1] = idx[i+2]; idx[i+2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.count*2), 2));
    return add(g, mat, hc.x, hc.y, hc.z, HD); }
  slab((u,v) => [-76 + 152*u, 9 + (69 - 9)*v], 0.95, 1.05, 24, 8, team);
  slab((u,v) => [104 + 152*u, 9 + (104 - 9)*v], 0.95, 1.05, 24, 10, team);
  slab((u,v) => [-13 + 26*u, 24 + 30*v], 1.0, 1.066, 6, 5, tape); slab((u,v) => [166 + 28*u, 34 + 40*v], 1.0, 1.066, 6, 5, tape);
  for(const s of [-1,1]){ slab((u,v) => [s*(40 + 24*u), 38 + 22*v], 1.0, 1.066, 5, 4, tape); slab((u,v) => [s*(120 + 24*u), 38 + 22*v], 1.0, 1.066, 5, 4, tape);
    for(const [ph, th] of [[68,20],[68,62],[112,20],[112,62],[20,62],[160,95],[125,95]]){ const p = hpt(s*ph, th, 1.055), b = add(C(0.0045, 0.005, 8), metal, hc.x+p.x, hc.y+p.y, hc.z+p.z, HD); b.quaternion.setFromUnitVectors(V(0,1,0), p.clone().normalize()); } }
  // big ear cups, headband arm, chin strap
  for(const s of [-1,1]){
    const g = new THREE.Group(); HD.add(g); g.position.set(-0.004, 0.066, 0.084*s); g.rotation.x = s*Math.PI/2;
    A(lathe([[0,0],[0.038,0.0],[0.043,0.006],[0.043,0.014],[0.038,0.019]], 20).scale(1, 1, 1.18), rub, 0, 0, 0, g);
    A(lathe([[0.03,0.014],[0.041,0.017],[0.041,0.034],[0.033,0.045],[0,0.047]], 20).scale(1, 1, 1.18), web, 0, 0, 0, g);
    A(lathe([[0,0.044],[0.021,0.045],[0.021,0.05],[0,0.051]], 16).scale(1, 1, 1.18), team, 0, 0, 0, g);
    strap(HD, V(-0.004, 0.10, 0.123*s), V(-0.004, 0.168, 0.088*s), 0.014, 0.005, metal, V(0, 0.4, s));
    strap(HD, V(0.018, 0.03, 0.098*s), V(0.062, -0.022, 0.05*s), 0.016, 0.004, web, V(0.4, -0.4, s), 0.012);
  }
  A(ell(0.026, 0.012, 0.05, 14, 8), web, 0.066, -0.027, 0, HD);
  // boom microphone from the left cup
  A(tube([V(0.012,0.045,-0.118), V(0.06,0.018,-0.104), V(0.105,0.012,-0.06), V(0.118,0.014,-0.026)], 0.003, 24, 5), blk, 0, 0, 0, HD); A(ell(0.0085, 0.0085, 0.012, 10, 8), rub, 0.118, 0.014, -0.02, HD);
  // goggles over the eyes with strap round the helmet
  { const arc = (k, t0, t1, y, n=18) => { const o = []; for(let i=0;i<=n;i++){ const a = (t0 + (t1-t0)*i/n)*D; o.push(V(0.012 + 0.112*k*Math.cos(a), y - (Math.abs(a) < 0.26 ? 0.0 : 0), 0.088*k*Math.sin(a))); } return o; };
    const lensG = new THREE.CylinderGeometry(1, 1, 0.044, 28, 1, true, Math.PI/2 - 62*D, 124*D).scale(0.112, 1, 0.088); add(lensG, goggle, 0.012, 0.083, 0, HD);
    for(const y of [0.107, 0.059]) A(tube(arc(1.0, -64, 64, y), 0.0062, 36, 7), blk, 0, 0, 0, HD);
    for(const s of [-1,1]){ const x = 0.012 + 0.112*Math.cos(63*D), z = 0.088*Math.sin(63*D)*s; rod(HD, V(x, 0.055, z), V(x, 0.111, z), 0.0068, blk, 8); A(rbox(0.018, 0.03, 0.012, 0.003), blk, x-0.004, 0.084, z + 0.008*s, HD);
      strap(HD, V(x-0.004, 0.09, z+0.009*s), V(0.03, 0.112, 0.105*s), 0.022, 0.004, tape, V(0.4, 0, s), 0.006); }
    A(ell(0.012, 0.012, 0.013, 10, 8), blk, 0.119, 0.062, 0, HD);
    const sp = []; for(let i=0;i<=20;i++){ const a = (78 + 204*i/20)*D; sp.push(V(0.004 + 0.1285*Math.cos(a), 0.112 + 0.012*Math.sin((i/20)*Math.PI), 0.1095*Math.sin(a))); }
    for(let i=0;i<20;i++) strap(HD, sp[i], sp[i+1], 0.022, 0.004, tape, sp[i].clone().add(sp[i+1]).multiplyScalar(0.5).sub(V(0.004, 0.118, 0)), 0.004); }

  // ARMS: team jersey sleeves with taped armbands, work gloves
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 16, 10), team, -0.012, 0, 0.08*s, CL);
    A(ell(0.057, 0.07, 0.055, 18, 12), team, 0, -0.03, 0.006*s, UA);
    A(capsule(LUA, 0.052, 0.043, 18, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), team, 0, 0, 0, UA);
    for(const y of [-0.150, -0.222]) A(new THREE.CylinderGeometry(0.0555 + (y+0.15)*0.05, 0.0545 + (y+0.15)*0.05, 0.016, 20).scale(1, 1, 0.96), tape, 0, y, 0, UA);
    A(new THREE.CylinderGeometry(0.0575, 0.0555, 0.05, 20).scale(1, 1, 0.96), team, 0, -0.186, 0, UA);
    A(capsule(LFA-0.03, 0.044, 0.033, 18, [[0.047,-0.06],[0.042,-0.14]]).scale(1, 1, 0.94), team, 0, 0, 0, FAr);
    A(new THREE.CylinderGeometry(0.0425, 0.041, 0.02, 18), tape, 0, -0.165, 0, FAr);
    A(lathe([[0.034,-0.252],[0.039,-0.25],[0.040,-0.222],[0.036,-0.218]], 18), team, 0, 0, 0, FAr);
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


  // LEGS: straight trousers over black deck boots
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);
    limbSeam(TH, s, 0, [[-0.04, 0.084], [-0.2, 0.08], [-0.37, 0.062]], 0.006, 0.004, uniD);
    const onTh = (m, a, y, r) => { onLimb(m, s, a, y, r - 0.005); m.rotation.order = 'YXZ'; m.rotation.z = -0.15; return m; };
    onTh(A(rbox(0.03, 0.14, 0.105, 0.009), uni, 0, 0, 0, TH), 10, -0.235, 0.075); onTh(A(rbox(0.018, 0.042, 0.111, 0.006), uni, 0, 0, 0, TH), 10, -0.165, 0.087);
    for(const dz of [-18, 18]) onTh(add(C(0.006, 0.005, 8), blk, 0, 0, 0, TH), 10 + dz, -0.175, 0.095).rotation.z = Math.PI/2;
    onTh(A(rbox(0.005, 0.10, 0.005, 0.002), uniD, 0, 0, 0, TH), 10, -0.25, 0.089);
    if(s > 0){ onTh(A(C(0.011, 0.1, 10), blk, 0, 0, 0, TH), -22, -0.17, 0.082); onTh(A(C(0.0125, 0.02, 10), yel, 0, 0, 0, TH), -22, -0.115, 0.088); }
    onLimb(A(rbox(0.010, 0.08, 0.05, 0.005), uni, 0, 0, 0, TH), s, 72, -0.05, 0.083);
    A(lathe([[0.0004,-0.33],[0.064,-0.328],[0.068,-0.31],[0.065,-0.22],[0.064,-0.1],[0.062,-0.03],[0.05,0.03],[0.0004,0.05]], 18).scale(1.04, 1, 0.96), uni, 0, 0, 0, SH);
    A(ell(0.04, 0.085, 0.044, 14, 10), uni, -0.022, -0.115, 0, SH);
    A(lathe([[0.066,-0.332],[0.0695,-0.33],[0.0695,-0.306],[0.067,-0.304]], 18).scale(1.04, 1, 0.96), uniD, 0, 0, 0, SH);
    A(lathe([[0.065,-0.262],[0.0685,-0.261],[0.0675,-0.232],[0.064,-0.231]], 18).scale(1.04, 1, 0.96), tape, 0, 0, 0, SH);          // reflective ankle band
    // boot shaft (moves with the shin), laces, speed hooks, pull loop
    A(lathe([[0.0004,-0.41],[0.049,-0.405],[0.05,-0.37],[0.05,-0.31],[0.052,-0.245],[0.053,-0.232],[0.0004,-0.231]], 18).scale(1.16, 1, 1), bootM, 0, 0, 0, SH);
    A(lathe([[0.054,-0.25],[0.0565,-0.245],[0.0565,-0.232],[0.054,-0.228]], 18).scale(1.16, 1, 1), bootD, 0, 0, 0, SH); // padded collar
    A(rbox(0.01, 0.15, 0.032, 0.004), bootD, 0.057, -0.315, 0, SH);                  // tongue / lace panel
    for(let i=0;i<5;i++){ const y = -0.375 + i*0.027;
      for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.04, 0.0012), lace, 0.063, y, 0, SH); l.rotation.x = k*0.5; }
      for(const k of [-1,1]) add(C(0.0035, 0.008, 6), metal, 0.058, y, 0.021*k, SH).rotation.x = Math.PI/2; }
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


  // SIGNAL WANDS: torch body in the fist, glowing cone beyond the thumb
  for(const R of [J.rifle, J.wand]){
    A(lathe([[0,-0.082],[0.014,-0.081],[0.0165,-0.076],[0.0165,-0.06],[0.0145,-0.055],[0.0145,0.045],[0.0165,0.05],[0.022,0.066],[0.024,0.07],[0.024,0.088],[0,0.089]], 16).rotateZ(-Math.PI/2), blk, 0, 0, 0, R);
    for(let i=0;i<5;i++) A(new THREE.TorusGeometry(0.0149, 0.0012, 4, 16).rotateY(Math.PI/2), rub, -0.036 + i*0.018, 0, 0, R);
    A(rbox(0.018, 0.006, 0.008, 0.002), yel, 0.054, 0.019, 0, R);
    A(lathe([[0.0,0.084],[0.0225,0.085],[0.0225,0.10],[0.0205,0.11],[0.0205,0.36],[0.0185,0.385],[0.0,0.386]], 16).rotateZ(-Math.PI/2), glow, 0, 0, 0, R);
    for(const x of [0.16, 0.225, 0.29]) A(new THREE.TorusGeometry(0.0205, 0.0016, 5, 18).rotateY(Math.PI/2), glowT, x, 0, 0, R);
    A(lathe([[0,0.38],[0.0205,0.38],[0.0205,0.392],[0.012,0.402],[0,0.403]], 16).rotateZ(-Math.PI/2), blk, 0, 0, 0, R);
    add(new THREE.TorusGeometry(0.012, 0.002, 5, 14), web, -0.092, 0, 0, R);
  }

  // BULK: thicken each bone's parts around its own axis (joints stay put)
  const BULK = {hips:[1.26,1.22], spine:[1.3,1.2], chest:[1.3,1.2], neck:[1.12,1.12], clavicle:[1.25,1.5],
    upperarm:[1.22,1.22], forearm:[1.2,1.2], thigh:[1.24,1.22], shin:[1.14,1.14], foot:[1.06,1.08], toes:[1.06,1.08]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  const chestK = BULK.chest;
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.32*sstep(0.08, 0.235, y) - 0.14*sstep(0.26, 0.30, y);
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


  root.userData.skeleton = describe(THREE, J);
  }
});
})();
