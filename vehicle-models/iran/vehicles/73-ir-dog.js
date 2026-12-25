// Iranian army working dog, Sarabi mastiff: heavy square head with loose lips and hanging ears, black mask, short tawny coat, thick neck,
// broad chest and strong legs, tan harness with a team-coloured top panel, chest strap and collar. Built on the game's dog skeleton: groups
// 'body', 'neck', 'head', 'tail', 'fl' 'fr' 'bl' 'br' and the lower legs 'fl2' ... at the same pivots, so the same clips drive it.
// +X front, +Y up, +Z his right ('fl' and 'bl' sit at +Z, as in the game's skeleton).
(function(){
const PIV = {body:[null, 0, 0.43, 0], neck:['body', 0.30, 0.06, 0], head:['neck', 0.12, 0.14, 0], tail:['body', -0.31, 0.06, 0],
  fl:['body', 0.22, -0.06, 0.07], fr:['body', 0.22, -0.06, -0.07], bl:['body', -0.23, -0.06, 0.07], br:['body', -0.23, -0.06, -0.07],
  fl2:['fl', 0, -0.19, 0], fr2:['fr', 0, -0.19, 0], bl2:['bl', 0, -0.19, 0], br2:['br', 0, -0.19, 0]};

registerVehicle({
  id:'ir-dog', name:'Sarabi mastiff', nation:'Iran', role:'Scout dog: tracks, warns and attacks (jointed, ready to animate)',
  build(K){
  const {THREE, add, cyl, paint, M, mats} = K, root = K.root, V = (x,y,z) => new THREE.Vector3(x,y,z), D = Math.PI/180;
  const J = {}; for(const n of Object.keys(PIV)){ const [p, x, y, z] = PIV[n], g = new THREE.Group(); g.name = n; g.position.set(x, y, z); (p ? J[p] : root).add(g); J[n] = g; }
  const sm = o => Object.assign({flatShading:false, roughness:0.9}, o || {});
  const tan = paint(0xb87f42, sm()), tanD = paint(0x91602f, sm()), pale = paint(0xcba46c, sm()), over = paint(0x9c6a35, sm()), blk = paint(0x231e1b, sm()), blkD = paint(0x1b1816, sm()), grey = paint(0x4a4038, sm());
  const nose = M(0x141313, sm({roughness:0.35})), eye = M(0x3a2210, sm({roughness:0.2})), pink = paint(0x5c4238, sm()), claw = M(0x1c1917, sm()), paw = paint(0xbd8c50, sm()), padM = M(0x211d1b, sm());
  const web = paint(0x6b5a3c, sm()), webD = paint(0x463a27, sm()), od = paint(0x7c6b4a, sm()), metal = M(0x6a6c68, sm({roughness:0.4})), plas = M(0x232422, sm()), team = mats.team;

  // ---------- geometry ----------
  // loft: rings [x, y centre, half height up, half height down, half width, squareness] swept along x; a0..a1 = part of the ring (0 = top, clockwise seen from the front, degrees)
  function loft(R, o){
    o = Object.assign({seg:22, a0:0, a1:360, k:0, sub:4, edge:null, cap:true}, o || {}); const cr = (a, b, c, d, t) => 0.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t*t*t);
    const S = []; for(let i=0;i<R.length-1;i++) for(let q=0;q<o.sub;q++){ const t = q/o.sub, g = j => R[Math.max(0, Math.min(R.length-1, j))]; S.push(R[i].map((_, c) => cr(g(i-1)[c], g(i)[c], g(i+1)[c], g(i+2)[c], t))); } S.push(R[R.length-1].slice());
    const pos = [], idx = [], n = o.seg, full = o.a1 - o.a0 >= 359.9;
    S.forEach((r, i) => { const [x, y, u, d, w] = r, u01 = i/(S.length-1), lo = o.edge ? o.edge(u01, -1) : o.a0, hi = o.edge ? o.edge(u01, 1) : o.a1;
      for(let j=0;j<=n;j++){ const a = (lo + (hi-lo)*j/n)*D, c = Math.cos(a), s = Math.sin(a), e = o.edge ? Math.sin(j/n*Math.PI) : 1, k = o.k*(o.edge ? Math.min(1, e*3) : 1);
        pos.push(x, y + (c >= 0 ? u + k : d + k)*c, (w + k)*s); } });
    for(let i=0;i<S.length-1;i++) for(let j=0;j<n;j++){ const a = i*(n+1)+j, b = a+1, c = a+n+1, d = c+1; idx.push(a, b, c, b, d, c); }
    if(o.cap && full) for(const [i, f] of [[0, 1], [S.length-1, 0]]){ const m = pos.length/3; pos.push(S[i][0], S[i][1], 0); for(let j=0;j<n;j++){ const a = i*(n+1)+j; f ? idx.push(m, a+1, a) : idx.push(m, a, a+1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.setIndex(idx); g.computeVertexNormals();
    if(full){ const N = g.attributes.normal; for(let i=0;i<S.length;i++){ const a = i*(n+1), b = a+n, v = V(N.getX(a)+N.getX(b), N.getY(a)+N.getY(b), N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
    return g;
  }
  const ell = (rx, ry, rz, ws=16, hs=10) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
  const put = (g, m, p, x=0, y=0, z=0, rx=0, ry=0, rz=0) => { const o = add(g, m, x, y, z, p); o.rotation.set(rx, ry, rz); return o; };
  // limb: loft stood on end. rings [y, x centre, front, back, half width]
  const limb = (R, m, p, o) => { const g = loft(R.map(([y, x, f, b, w]) => [-y, x, f*1.2, b*1.2, w*1.3]), Object.assign({seg:14}, o)); g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0,-1,0), V(1,0,0), V(0,0,1))); return add(g, m, 0, 0, 0, p); };
  function rbox(w, h, d, r=0.003){ r = Math.min(r, w*0.45, h*0.45, d*0.45); const a = w/2-r, b = h/2-r, s = new THREE.Shape(); s.moveTo(-a,-b); s.lineTo(a,-b); s.lineTo(a,b); s.lineTo(-a,b); s.lineTo(-a,-b);
    const t = Math.max(0.0004, d-2*r), g = new THREE.ExtrudeGeometry(s, {depth:t, bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:1}); g.translate(0, 0, -t/2); return g; }
  const tube = (pts, r, seg=16, rs=6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs, false);
  // fur: many short tapering tufts joined into one mesh. [root, direction, length, width]
  function fur(list, m, p){ const pos = []; for(const [q, dir, len, w] of list){ const X = dir.clone().normalize(), Y = Math.abs(X.y) > 0.9 ? V(1,0,0) : V(0,1,0); const Z = new THREE.Vector3().crossVectors(X, Y).normalize(), U = new THREE.Vector3().crossVectors(Z, X), tip = q.clone().addScaledVector(X, len);
      const r = [0,1,2].map(i => { const a = i*Math.PI*2/3; return q.clone().addScaledVector(Z, Math.cos(a)*w).addScaledVector(U, Math.sin(a)*w); }); for(let i=0;i<3;i++) for(const v of [r[i], r[(i+1)%3], tip]) pos.push(v.x, v.y, v.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.computeVertexNormals(); return add(g, m, 0, 0, 0, p); }
  let sd = 977; const rnd = () => (sd = (sd*16807) % 2147483647)/2147483647;

  // =====================================================================
  // TRUNK: deep chest, tucked belly, sloping croup; black saddle laid over it with a ragged edge
  // =====================================================================
  const B = J.body;
  const TR = [[-0.345, 0.045, 0.034, 0.05, 0.05], [-0.315, 0.05, 0.056, 0.095, 0.086], [-0.25, 0.054, 0.069, 0.112, 0.099], [-0.16, 0.05, 0.072, 0.104, 0.094], [-0.06, 0.045, 0.076, 0.117, 0.101],
    [0.05, 0.042, 0.084, 0.15, 0.114], [0.15, 0.042, 0.099, 0.177, 0.12], [0.23, 0.052, 0.104, 0.176, 0.115], [0.3, 0.06, 0.094, 0.142, 0.098], [0.345, 0.05, 0.068, 0.1, 0.073], [0.366, 0.045, 0.024, 0.035, 0.028]];
  add(loft(TR, {seg:26}), tan, 0, 0, 0, B);
  const rag = (u, s) => s*(58 + 9*Math.sin(u*9 + 0.5) + 6*Math.sin(u*31 + s) + (u > 0.8 ? -(u-0.8)*130 : 0) + (u < 0.3 ? (0.3-u)*45 : 0));
  add(loft(TR.slice(0, -2), {seg:18, k:0.0035, edge:rag, sub:6}), over, 0, 0, 0, B);
  add(loft(TR.slice(3, 9).map(r => [r[0], r[1], r[2], r[3], r[4]]), {seg:10, k:0.003, edge:(u, s) => 180 + s*(44 + 5*Math.sin(u*23))}), pale, 0, 0, 0, B);                           // pale belly
  // shoulders and haunches bulging under the coat
  for(const s of [-1,1]){ put(ell(0.074, 0.09, 0.04), tan, B, 0.2, -0.045, 0.086*s, 0.12*s, 0, 0.25); }
  put(ell(0.054, 0.097, 0.07, 16, 12), pale, B, 0.3, -0.035, 0, 0, 0, 0.3);                                                                          // full chest coat
  { const l = []; for(let i=0;i<15;i++){ const z = (i/14 - 0.5)*0.1; l.push([V(0.305 - Math.abs(z)*0.3, -0.075 - rnd()*0.02, z), V(0.12, -1, z*3), 0.02 + rnd()*0.008, 0.013]); } fur(l, pale, B); }

  // =====================================================================
  // NECK: thick ruff, dark above, with the collar
  // =====================================================================
  const N = J.neck, NA = Math.atan2(0.14, 0.12), NG = new THREE.Group(); N.add(NG); NG.rotation.z = NA;                                      // lofted along the line to the head
  const NK = [[-0.1, 0.0, 0.094, 0.13, 0.096], [-0.04, 0.0, 0.092, 0.122, 0.095], [0.03, 0.0, 0.085, 0.1, 0.085], [0.1, 0.002, 0.078, 0.083, 0.078], [0.165, 0.006, 0.069, 0.071, 0.071], [0.2, 0.01, 0.045, 0.052, 0.052]];
  add(loft(NK, {seg:20}), tan, 0, 0, 0, NG);
  add(loft(NK.slice(0, 5), {seg:14, k:0.0035, sub:5, edge:(u, s) => s*(66 + 7*Math.sin(u*14 + s))}), over, 0, 0, 0, NG);
  { const l = []; for(let i=0;i<34;i++){ const a = (i/34*360 + rnd()*8)*D, x = -0.02 + rnd()*0.06, c = Math.cos(a); l.push([V(x, c*(c > 0 ? 0.082 : 0.098), Math.sin(a)*0.083), V(-1, c*0.12, Math.sin(a)*0.12), 0.026 + rnd()*0.01, 0.014, c]); }
    fur(l.filter(q => q[4] > -0.2), over, NG); fur(l.filter(q => q[4] <= -0.2), tan, NG); }
  { const cg = new THREE.Group(); NG.add(cg); cg.position.x = 0.098; cg.rotation.z = -0.12; const ring = (x, w, k, m) => add(loft([[x-w/2, 0, 0.0795+k, 0.087+k, 0.0805+k], [x+w/2, 0, 0.078+k, 0.0845+k, 0.079+k]], {seg:24, sub:1}), m, 0, 0, 0, cg);
    ring(0, 0.034, 0.0095, team); for(const x of [-0.0185, 0.0185]) ring(x, 0.005, 0.0105, webD);                                                     // team collar with bound edges
    put(rbox(0.03, 0.034, 0.012), plas, cg, 0, -0.018, 0.094); put(new THREE.TorusGeometry(0.011, 0.0025, 6, 12), metal, cg, 0, -0.106, 0, 0, Math.PI/2); put(cyl(0.011, 0.011, 0.003, 12), metal, cg, 0.004, -0.122, 0, 0, 0, Math.PI/2); }

  // =====================================================================
  // HEAD: wedge skull, stop, long muzzle with a black mask, upright ears
  // =====================================================================
  const H = J.head, HG = new THREE.Group(); H.add(HG); HG.rotation.z = -0.1; HG.scale.set(1.06, 1.2, 1.28);
  const SK = [[-0.08, 0.0, 0.032, 0.04, 0.04], [-0.055, 0.004, 0.052, 0.06, 0.063], [-0.01, 0.008, 0.06, 0.064, 0.073], [0.035, 0.004, 0.056, 0.06, 0.067], [0.068, -0.008, 0.043, 0.053, 0.053], [0.09, -0.016, 0.036, 0.049, 0.048],
    [0.13, -0.02, 0.034, 0.046, 0.0455], [0.168, -0.0225, 0.032, 0.04, 0.041], [0.187, -0.024, 0.022, 0.026, 0.028]];
  add(loft(SK, {seg:20}), tan, 0, 0, 0, HG);
  add(loft(SK.slice(1, 4), {seg:12, k:0.0025, sub:5, edge:(u, s) => s*(44 + 5*Math.sin(u*17 + s))}), over, 0, 0, 0, HG);                              // dark crown
  add(loft(SK.slice(4), {seg:22, k:0.006, sub:6}), blkD, 0, 0, 0, HG);
  for(const s of [-1,1]) add(loft(SK.slice(1, 5), {seg:10, k:0.004, sub:6, edge:(u, t) => s*96 + t*(u < 0.34 ? 0.5 : 5 + 62*Math.pow((u - 0.34)/0.66, 0.8) + 3*Math.sin(u*31))}), blkD, 0, 0, 0, HG);                                             // mask
  for(const s of [-1,1]){ put(ell(0.04, 0.036, 0.019), tan, HG, 0.0, -0.026, 0.055*s, 0, 0.12*s, 0);              // cheeks
    put(ell(0.0105, 0.0088, 0.0075, 10, 8), eye, HG, 0.0765, 0.0085, 0.0445*s); put(ell(0.0135, 0.0045, 0.0085, 10, 6), blkD, HG, 0.0755, 0.0165, 0.044*s, 0.25*s, 0, -0.12); put(ell(0.004, 0.004, 0.003, 6, 5), metal, HG, 0.0835, 0.011, 0.0495*s);
    // ear: cupped triangle, black outside, dark pink inside
    const e = new THREE.Group(); HG.add(e); e.position.set(-0.012, 0.047, 0.058*s); e.rotation.set(2.62*s, -1.12*s, 0); e.scale.set(1.0, 0.86, 1.28);   // folded over and hanging
    put(ell(0.03, 0.014, 0.017, 12, 8), blk, HG, -0.014, 0.049, 0.051*s, 0.6*s, 0, 0);
    const out = [], pin = [], n = 6, rows = [[-0.014, 0.034, 0.02], [0.025, 0.034, 0.019], [0.06, 0.025, 0.014], [0.09, 0.013, 0.007], [0.112, 0.002, 0.001]];
    const pt = ([y, w, d], j, k) => { const a = (j/n - 0.5)*Math.PI*1.05; return V(-Math.cos(a)*d*k + 0.006 - y*0.05, y, Math.sin(a)*w*(k > 0.9 ? 1 : 0.86)); }, tri = (arr, ...p) => p.forEach(v => arr.push(v.x, v.y, v.z));
    for(let i=0;i<4;i++) for(let j=0;j<n;j++){ const a = pt(rows[i], j, 1), b = pt(rows[i], j+1, 1), c = pt(rows[i+1], j, 1), d = pt(rows[i+1], j+1, 1); tri(out, a, b, c, b, d, c); const f = v => V(v.x + 0.0055, v.y + 0.002, v.z*0.88); tri(pin, f(a), f(c), f(b), f(b), f(c), f(d)); }
    for(let i=0;i<4;i++) for(const j of [0, n]){ const a = pt(rows[i], j, 1), c = pt(rows[i+1], j, 1), f = v => V(v.x + 0.0055, v.y + 0.002, v.z*0.88), q = [a, c, f(a), c, f(c), f(a)]; tri(out, ...(j ? q : q.reverse())); }
    for(const [arr, m] of [[out, blk], [pin, pink]]){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(arr.length/3*2), 2)); g.computeVertexNormals(); add(g, m, 0, 0, 0, e); }
    const t = []; for(let i=0;i<4;i++) t.push([V(0.004, -0.004 + i*0.006, (0.01 - i*0.005)), V(0.35, 1, 0), 0.035, 0.007]); if(!s) fur(t, tanD, e);
    put(tube([V(0.186, -0.042, 0.018*s), V(0.15, -0.06, 0.041*s), V(0.11, -0.064, 0.045*s), V(0.08, -0.052, 0.047*s)], 0.0028, 12, 5), nose, HG);                       // lip line
    put(ell(0.05, 0.026, 0.013, 14, 8), blkD, HG, 0.128, -0.052, 0.037*s, 0.12*s, 0.1*s, -0.06);                                                     // loose upper lip
    put(ell(0.004, 0.0045, 0.003, 6, 5), blkD, HG, 0.1985, -0.0125, 0.009*s); }
  put(ell(0.0155, 0.0155, 0.021, 12, 8), nose, HG, 0.187, -0.008, 0); put(ell(0.0145, 0.03, 0.033, 14, 10), blkD, HG, 0.18, -0.029, 0); put(ell(0.054, 0.016, 0.03, 12, 8), blkD, HG, 0.122, -0.068, 0, 0, 0, 0.06);                          // nose, lower jaw

  // =====================================================================
  // TAIL: hangs in a low curve, thick brush, dark on top
  // =====================================================================
  const TL = J.tail, TP = new THREE.CatmullRomCurve3([V(0.03, -0.015, 0), V(-0.05, -0.035, 0), V(-0.105, -0.1, 0), V(-0.135, -0.18, 0), V(-0.175, -0.245, 0), V(-0.225, -0.27, 0)]);
  { const N2 = 22, seg = 12, rad = u => 0.02 + 0.009*Math.sin(Math.min(1, u*1.25 + 0.05)*Math.PI*0.72) - 0.02*Math.pow(Math.max(0, u - 0.62)/0.38, 2), mk = (a0, a1, k, m) => { const pos = [], idx = [];
      for(let i=0;i<=N2;i++){ const u = i/N2, p = TP.getPoint(u), T = TP.getTangent(u), U = V(-T.y, T.x, 0).multiplyScalar(-1), r = Math.max(0.003, rad(u)) + k; for(let j=0;j<=seg;j++){ const a = (a0 + (a1-a0)*j/seg)*D; const v = p.clone().addScaledVector(U, Math.cos(a)*r*1.1); pos.push(v.x, v.y, Math.sin(a)*r); } }
      for(let i=0;i<N2;i++) for(let j=0;j<seg;j++){ const a = i*(seg+1)+j, b = a+1, c = a+seg+1, d = c+1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, m, 0, 0, 0, TL); };
    mk(0, 360, 0, tan); mk(-70, 70, 0.003, over);
    const a = [], b = []; for(let i=0;i<54;i++){ const u = 0.12 + 0.86*i/54, p = TP.getPoint(u), T = TP.getTangent(u), U = V(T.y, -T.x, 0), an = rnd()*Math.PI*2, r = Math.max(0.004, rad(u))*0.8, o = U.clone().multiplyScalar(Math.cos(an)).add(V(0, 0, Math.sin(an)));
      (Math.cos(an) < 0 && u < 0.75 ? b : a).push([p.clone().addScaledVector(o, r), T.clone().addScaledVector(o, 0.28), 0.026 + rnd()*0.012, 0.011, u]); } fur(a.concat(b).filter(q => q[4] > 0.72), blkD, TL); fur(a.filter(q => q[4] <= 0.72), over, TL); fur(b.filter(q => q[4] <= 0.72), tan, TL); }

  // =====================================================================
  // LEGS: front pivots at the elbow line, knee joint = wrist; rear knee joint = hock
  // =====================================================================
  for(const n of ['fl', 'fr', 'bl', 'br']){ const U = J[n], L = J[n+'2'], s = n[1] === 'l' ? 1 : -1, F = n[0] === 'f';
    if(F){
      limb([[0.05, -0.02, 0.0432, 0.0468, 0.0306], [0.01, -0.012, 0.0414, 0.0450, 0.0324], [-0.045, -0.004, 0.0324, 0.0360, 0.0279], [-0.1, 0.0, 0.0234, 0.0243, 0.0216], [-0.155, 0.001, 0.0193, 0.0189, 0.0185], [-0.19, 0.001, 0.0203, 0.0198, 0.0193], [-0.212, 0.001, 0.0144, 0.0144, 0.0135]], tan, U);
      put(ell(0.022, 0.025, 0.019, 10, 8), tan, U, -0.038, -0.03, 0.014*s);                                                                        // elbow point
      put(ell(0.015, 0.05, 0.013, 10, 8), tan, U, -0.026, -0.085, 0, 0, 0, 0.1);                                                                     // feathering
      limb([[0.018, 0.001, 0.0193, 0.0189, 0.0185], [-0.01, 0.002, 0.0203, 0.0185, 0.0189], [-0.05, 0.003, 0.0166, 0.0166, 0.0171], [-0.095, 0.007, 0.0166, 0.0162, 0.0175], [-0.128, 0.012, 0.0180, 0.0180, 0.0198], [-0.145, 0.014, 0.0162, 0.0180, 0.0180]], tan, L);
      put(ell(0.009, 0.01, 0.008, 8, 6), padM, L, -0.02, -0.03, 0);                                                                                 // wrist pad
    } else {
      limb([[0.08, 0.0, 0.0405, 0.0450, 0.0144], [0.055, 0.004, 0.0594, 0.0612, 0.0216], [0.02, 0.012, 0.0720, 0.0702, 0.0324], [-0.03, 0.022, 0.0675, 0.0666, 0.0342], [-0.075, 0.03, 0.0495, 0.0504, 0.0279], [-0.12, 0.016, 0.0306, 0.0324, 0.0207], [-0.158, -0.004, 0.0198, 0.0216, 0.0166], [-0.19, -0.013, 0.0171, 0.0189, 0.0158], [-0.212, -0.014, 0.0126, 0.0144, 0.0117]], tan, U);
      put(ell(0.074, 0.074, 0.036), tan, U, 0.0, 0.0, 0.0165*s, 0.1*s, 0, 0.3);                      // thigh muscle
      put(ell(0.022, 0.026, 0.026, 10, 8), tan, U, 0.076, -0.068, 0.002*s);                                                                        // stifle
      put(ell(0.017, 0.02, 0.016, 10, 8), tan, U, -0.032, -0.176, 0);                                                                           // point of the hock
      put(ell(0.027, 0.066, 0.026), tan, U, -0.05, -0.022, 0, 0, 0, 0.28); fur(Array.from({length:8}, (_, i) => [V(-0.052 + i*0.0045, -0.03 - i*0.009, (i%2 - 0.5)*0.016), V(-0.35, -1, (i%2 - 0.5)*0.3), 0.018, 0.011]), tan, U);      // breeches
      limb([[0.018, -0.014, 0.0171, 0.0189, 0.0158], [-0.01, -0.013, 0.0166, 0.0175, 0.0158], [-0.05, -0.008, 0.0149, 0.0149, 0.0149], [-0.095, 0.0, 0.0158, 0.0153, 0.0162], [-0.128, 0.008, 0.0175, 0.0171, 0.0189], [-0.145, 0.011, 0.0162, 0.0171, 0.0171]], tan, L);
    }
    // paw: arched toes with claws and pads
    const px = F ? 0.028 : 0.024; put(ell(0.037, 0.022, 0.033, 12, 8), paw, L, px - 0.006, -0.156, 0); put(ell(0.034, 0.006, 0.031, 10, 6), padM, L, px, -0.1725, 0);
    for(const [k, x] of [[-1.5, 0.018], [-0.5, 0.0285], [0.5, 0.0285], [1.5, 0.018]]){ put(ell(0.0185, 0.0145, 0.0102, 10, 7), paw, L, px + x*1.12, -0.161, k*0.016, 0, -k*0.09, -0.12); put(new THREE.ConeGeometry(0.0032, 0.012, 5), claw, L, px + x*1.12 + 0.019, -0.168, k*0.017, 0, 0, -1.9); }
  }

  // =====================================================================
  // HARNESS: padded saddle piece with a team panel, chest and girth straps, grab handle, side pouches, plain patch
  // =====================================================================
  const at = x => { let i = 0; while(i < TR.length-2 && TR[i+1][0] < x) i++; const t = (x - TR[i][0])/(TR[i+1][0] - TR[i][0]); return TR[i].map((v, c) => v + (TR[i+1][c] - v)*t); };
  const wrap = (x0, x1, k, m, lo, hi, seg=22, p=B) => { const R = [0, 0.5, 1].map(t => at(x0 + (x1-x0)*t)); const g = loft(R, {seg, k, sub:2, edge:(u, s) => s < 0 ? lo : hi, cap:false}); return add(g, m, 0, 0, 0, p); };
  wrap(-0.035, 0.155, 0.015, web, -78, 78, 24); wrap(-0.03, 0.15, 0.0185, od, -72, 72, 24); wrap(0.008, 0.108, 0.0215, team, -34, 34, 14);                                                     // vest over the back and ribs
  for(const x of [-0.012, 0.125]) wrap(x - 0.013, x + 0.013, 0.0225, webD, -76, 76, 24);                                                          // edge tapes
  for(const x of [-0.005, 0.1]) wrap(x - 0.014, x + 0.014, 0.0135, web, 62, 298, 26);                                                              // girths under the belly
  for(const s of [-1,1]){ // chest strap across the front of the shoulders
    const pts = [V(0.13, 0.055, 0.124*s), V(0.2, 0.035, 0.131*s), V(0.275, 0.004, 0.115*s), V(0.33, -0.016, 0.083*s), V(0.362, -0.023, 0.046*s), V(0.372, -0.025, 0)], cv = new THREE.CatmullRomCurve3(pts), pos = [], idx = [];
    for(let i=0;i<=14;i++){ const p = cv.getPoint(i/14), T = cv.getTangent(i/14), o = V(0, 1, 0).cross(T).normalize().multiplyScalar(s > 0 ? 1 : -1), h = 0.015; if(o.z*s < 0 && i < 10) o.negate(); for(const [y, k] of [[h, 0], [h, 0.007], [-h, 0.007], [-h, 0], [h, 0]]) pos.push(p.x + o.x*k, p.y + y, p.z + o.z*k); }
    for(let i=0;i<14;i++) for(let j=0;j<4;j++){ const a = i*5+j, b = a+1, c = a+5, d = c+1; s > 0 ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, team, 0, 0, 0, B);
    put(rbox(0.03, 0.036, 0.012), plas, B, 0.15, 0.052, 0.13*s, 0, -0.1*s);
    // flat pouch on the ribs with a flap; plain patch above it
    const pg = new THREE.Group(); B.add(pg); pg.position.set(0.055, 0.018, 0.139*s); pg.rotation.set(-0.06*s, 0, 0); put(rbox(0.1, 0.075, 0.03, 0.008), od, pg, 0, -0.008, 0); put(rbox(0.104, 0.03, 0.034, 0.006), web, pg, 0, 0.02, 0.0005*s);
    for(const x of [-0.028, 0.028]) put(rbox(0.012, 0.02, 0.006, 0.002), plas, pg, x, 0.004, 0.018*s);
    const sp = new THREE.Group(); B.add(sp); const r = at(0.055), a = 57*D; sp.position.set(0.055, r[1] + (r[2]+0.0205)*Math.cos(a), (r[4]+0.0205)*Math.sin(a)*s); sp.rotation.x = -s*(Math.PI/2 - Math.atan2(Math.sin(a)/(r[4]), Math.cos(a)/(r[2])));
    put(rbox(0.05, 0.046, 0.005, 0.002), webD, sp, 0, 0, 0); put(rbox(0.036, 0.008, 0.003, 0.001), pale, sp, 0, 0.004, 0.003*s); }
  { const y = at(0.055)[1] + at(0.055)[2] + 0.018; put(tube([V(-0.005, y - 0.002, 0), V(0.01, y + 0.028, 0), V(0.055, y + 0.034, 0), V(0.1, y + 0.03, 0), V(0.117, y, 0)], 0.0075, 18, 7), webD, B);                                      // grab handle
    put(new THREE.TorusGeometry(0.013, 0.003, 6, 14), metal, B, -0.022, y + 0.006, 0, 0, 0.4, 0); put(rbox(0.034, 0.022, 0.03, 0.004), plas, B, 0.137, y + 0.012, 0); put(cyl(0.006, 0.006, 0.006, 8), mats.glass, B, 0.156, y + 0.014, 0, 0, 0, Math.PI/2);   // lead ring, small lamp
    put(rbox(0.028, 0.03, 0.01, 0.003), metal, B, 0.378, -0.0245, 0, 0, Math.PI/2); }

  root.userData.skeleton = Object.keys(PIV).map(n => { const p = new THREE.Vector3(); root.updateMatrixWorld(true); J[n].getWorldPosition(p); return {name:n, parent:PIV[n][0], pos:[p.x, p.y, p.z]}; });
  }
});
})();
