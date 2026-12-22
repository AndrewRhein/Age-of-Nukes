// Object 279 — Soviet four-track heavy tank prototype (1959).
// Elongated cast "saucer" hull with flared skirt shell, four tracks underneath,
// flattened hemispherical turret with the 130 mm M-65 gun.
registerVehicle({ id:'object-279', nation:'Soviet Union', name:'Object 279', role:'Soviet four-track heavy tank prototype (60 t, 1959)', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const green  = paint(0x4a5734);
  const greenD = paint(0x3d4a2b);          // slightly darker cast parts
  const seam   = M(0x2b3320);              // engraved seams / panel lines
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, track = mats.track;
  const PI = Math.PI;

  // ======================= SHELL GEOMETRY =======================
  // plan superellipse rings stacked in Y: {y, aF (front half-length), aB (rear), b (half-width)}
  const RINGS = [
    {y:0.50, aF:3.52, aB:3.46, b:1.66},
    {y:0.57, aF:3.62, aB:3.55, b:1.71},   // skirt flare (widest)
    {y:0.70, aF:3.60, aB:3.55, b:1.70},
    {y:0.98, aF:3.50, aB:3.48, b:1.63},
    {y:1.26, aF:3.28, aB:3.33, b:1.50},
    {y:1.52, aF:2.95, aB:3.12, b:1.32},
    {y:1.72, aF:2.55, aB:2.88, b:1.12},
    {y:1.84, aF:2.20, aB:2.68, b:0.98},
    {y:1.88, aF:2.00, aB:2.55, b:0.92},
  ];
  const NEXP = 2.5, SEG = 56;
  const profile = y => {
    if(y <= RINGS[0].y) return RINGS[0];
    for(let i=1;i<RINGS.length;i++){
      const A = RINGS[i-1], B = RINGS[i];
      if(y <= B.y){ const t = (y-A.y)/(B.y-A.y); return {y, aF:A.aF+(B.aF-A.aF)*t, aB:A.aB+(B.aB-A.aB)*t, b:A.b+(B.b-A.b)*t}; }
    }
    return RINGS[RINGS.length-1];
  };
  const se = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), 2/e);
  const ringPt = (r, th) => { const c = Math.cos(th), s = Math.sin(th); return [se(c,NEXP)*(c>0?r.aF:r.aB), se(s,NEXP)*r.b]; };
  // point on the shell at angle th, height y, pushed out along the plan normal by off
  function surf(th, y, off=0){
    const r = profile(y), p = ringPt(r, th);
    const e = 0.004, p1 = ringPt(r, th-e), p2 = ringPt(r, th+e);
    let nx = p2[1]-p1[1], nz = -(p2[0]-p1[0]); const L = Math.hypot(nx, nz); nx/=L; nz/=L;
    // slope: how fast the shell moves inward with height
    const ra = profile(y-0.03), rb = profile(y+0.03);
    const pa = ringPt(ra, th), pb = ringPt(rb, th);
    const dr = ((pb[0]-pa[0])*nx + (pb[1]-pa[1])*nz), dy = 0.06;
    const tilt = Math.atan2(-dr, dy);
    return {x:p[0]+nx*off, z:p[1]+nz*off, y, nx, nz, tilt};
  }
  // a group sitting on the shell: local +X = outward normal, +Y = up along surface, +Z = tangent
  function onShell(th, y, off=0, parent=K.root){
    const s = surf(th, y, off), g = group(s.x, s.y, s.z, parent);
    g.rotation.order = 'YZX'; g.rotation.y = Math.atan2(-s.nz, s.nx); g.rotation.z = s.tilt;
    return g;
  }
  function setUV(g){
    const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i) + p.getZ(i)*0.7; uv[i*2+1] = p.getY(i) + p.getZ(i)*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  // lofted surface patch between heights over an angle range; closed=true builds a full solid with caps
  function loft(ys, th0, th1, n, off, mat, caps){
    const pos = [], rows = ys.map(y => { const r = []; for(let i=0;i<=n;i++){ const s = surf(th0 + (th1-th0)*i/n, y, off); r.push([s.x, y, s.z]); } return r; });
    const quad = (a,b,c,d) => pos.push(...a,...b,...c, ...a,...c,...d);
    for(let k=0;k<rows.length-1;k++) for(let i=0;i<n;i++) quad(rows[k][i], rows[k+1][i], rows[k+1][i+1], rows[k][i+1]);
    if(caps){
      const top = rows[rows.length-1], bot = rows[0];
      const ct = [0, ys[ys.length-1], 0], cb = [0, ys[0], 0];
      for(let i=0;i<n;i++){ pos.push(...ct, ...top[i+1], ...top[i]); pos.push(...cb, ...bot[i], ...bot[i+1]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals(); setUV(g);
    return add(g, mat, 0, 0, 0);
  }
  // check winding: th increasing goes +X -> +Z; quad(a(bottom i), b(top i), c(top i+1), d(bottom i+1)) faces outward

  // ---- main cast shell (one smooth faceted dome) ----
  const shell = loft(RINGS.map(r => r.y), 0, 2*PI, SEG, 0, green, true); shell.name = 'shell';
  // skirt upper edge — a raised lip where the sheet skirts meet the cast hull
  loft([0.93, 1.0], 0, 2*PI, SEG, 0.03, greenD, false).name = 'skirtLip';
  loft([0.50, 0.56], 0, 2*PI, SEG, 0.02, greenD, false).name = 'skirtHem';
  // turret race collar on the deck
  // =========================================================

  // ======================= RUNNING GEAR (4 tracks) =======================
  // two continuous track units per side, side by side, tucked under the skirt
  const TW = 0.48, BT = 0.07;                        // track width, belt thickness
  const UNITS = [-1.2, -0.5, 0.5, 1.2];
  const LIFT = 0.04, cF = [2.42, 0.36+LIFT], rF = 0.36, cR = [-2.42, 0.40+LIFT], rR = 0.40;
  // closed loop path (CCW in x-y): front idler arc, top run, rear sprocket arc, ground run
  const loopPts = d => {
    const pts = [];
    for(let i=0;i<=12;i++){ const a = -PI/2 + PI*i/12; pts.push([cF[0]+Math.cos(a)*(rF+d), cF[1]+Math.sin(a)*(rF+d)]); }
    for(let i=0;i<=12;i++){ const a = PI/2 + PI*i/12; pts.push([cR[0]+Math.cos(a)*(rR+d), cR[1]+Math.sin(a)*(rR+d)]); }
    return pts;
  };
  // merge many transformed geometries into one mesh geometry
  function merge(list){
    const pos = [];
    list.forEach(g => { const n = g.index ? g.toNonIndexed() : g; const a = n.attributes.position.array; for(let i=0;i<a.length;i++) pos.push(a[i]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); setUV(g); return g;
  }
  const beltGeo = (() => {
    const o = loopPts(0), inn = loopPts(-BT).reverse();
    const s = new THREE.Shape(o.map(p => new THREE.Vector2(p[0], p[1])));
    s.holes.push(new THREE.Path(inn.map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:TW-0.02, bevelEnabled:true, bevelThickness:0.01, bevelSize:0.01, bevelSegments:1, curveSegments:4});
    g.translate(0, 0, -(TW-0.02)/2); return g;
  })();
  // grousers / shoes placed evenly round the outside of the whole loop
  const shoeGeo = (() => {
    const P = loopPts(0), segs = []; let tot = 0;
    for(let i=0;i<P.length;i++){ const a = P[i], b = P[(i+1)%P.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]); segs.push({a, b, l, s:tot}); tot += l; }
    const n = Math.round(tot/0.2), list = [];
    for(let k=0;k<n;k++){
      const d = k*tot/n, sg = segs.find(q => d >= q.s && d < q.s + q.l) || segs[segs.length-1];
      const t = (d - sg.s)/sg.l, tx = (sg.b[0]-sg.a[0])/sg.l, ty = (sg.b[1]-sg.a[1])/sg.l;
      const x = sg.a[0] + (sg.b[0]-sg.a[0])*t + ty*0.02, y = sg.a[1] + (sg.b[1]-sg.a[1])*t - tx*0.02;
      const g = new THREE.BoxGeometry(0.075, 0.04, TW + 0.04);
      g.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(ty, tx)).setPosition(x, y, 0));
      list.push(g);
    }
    return merge(list);
  })();
  const toothGeo = (r, n) => { const list = []; for(let i=0;i<n;i++){ const a = i/n*2*PI, g = new THREE.BoxGeometry(0.07, 0.07, 0.1); g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a).setPosition(Math.cos(a)*r, Math.sin(a)*r, 0)); list.push(g); } return merge(list); };
  const wheelX = [1.75, 1.05, 0.35, -0.35, -1.05, -1.75], WR = 0.28;
  const wheelY = LIFT + BT + WR;
  const axle = m => { m.rotation.x = PI/2; return m; };
  UNITS.forEach(z => {
    const out = Math.sign(z);
    add(beltGeo, track, 0, 0, z).name = 'track';
    add(shoeGeo, dark, 0, 0, z).name = 'trackShoes';
    // road wheels inside the loop, riding on the ground run
    wheelX.forEach(x => {
      axle(add(cyl(WR, WR, TW-0.12, 16), rubber, x, wheelY, z));
      axle(add(cyl(0.2, 0.2, TW-0.08, 12), greenD, x, wheelY, z));
      axle(add(cyl(0.07, 0.08, TW-0.02, 8), steel, x, wheelY, z));
    });
    // rear drive sprocket (inside the rear wrap) with teeth engaging the belt
    axle(add(cyl(0.27, 0.27, TW-0.14, 14), greenD, cR[0], cR[1], z));
    add(toothGeo(0.29, 12), steel, cR[0], cR[1], z + out*0.12);
    add(toothGeo(0.29, 12), steel, cR[0], cR[1], z - out*0.12);
    axle(add(cyl(0.1, 0.12, TW-0.02, 8), steel, cR[0], cR[1], z));
    // front idler (inside the front wrap)
    axle(add(cyl(0.27, 0.27, TW-0.12, 14), greenD, cF[0], cF[1], z));
    axle(add(cyl(0.09, 0.1, TW-0.02, 8), steel, cF[0], cF[1], z));
    // two return rollers under the top run
    [0.7, -0.7].forEach(x => axle(add(cyl(0.07, 0.07, TW-0.16, 8), steel, x, 0.70 + (x<0?0.01:0), z)));
  });
  // belly plate between the track units, tying them to the hull
  add(box(5.0, 0.12, 3.0, 0.03), greenD, 0, 0.86, 0).name = 'belly';
  // =========================================================
  // ======================= SKIRT DETAIL =======================
  // vertical sheet-panel seams on the skirt, bolts along the hem
  for(let i=0;i<24;i++){
    const th = (i+0.5)/24*2*PI;
    const g = onShell(th, 0.72, 0.005);
    add(box(0.02, 0.4, 0.03, 0.005), seam, 0, 0, 0, g);
  }
  for(let i=0;i<36;i++){
    const th = i/36*2*PI;
    if(Math.abs(Math.cos(th)) > 0.97) continue;          // leave nose & tail clean for hooks
    const g = onShell(th, 0.6, 0.0);
    const b = add(cyl(0.028, 0.028, 0.04, 6), steel, 0.01, 0, 0, g); b.rotation.z = PI/2;
  }
  // team-colour stripe: segmented band following the curved shell, both sides
  [1, -1].forEach(sd => {
    const segs = [[0.6, 0.93], [0.98, 1.31], [1.36, 1.69], [1.74, 2.07], [2.12, 2.42]];
    segs.forEach(([a,b]) => loft([1.06, 1.24], sd>0 ? a : -b, sd>0 ? b : -a, 5, 0.018, team, false).name = 'stripe');
  });
  // =========================================================

  // ======================= HULL DECK =======================
  const DECK = 1.88;
  const TX = 0.25;                       // turret centre x
  // engine deck plate (rear) with louvres
  add(box(1.3, 0.05, 1.3, 0.02), greenD, -1.95, DECK + 0.01, 0);
  add(box(1.1, 0.03, 1.1, 0.01), dark, -1.95, DECK + 0.045, 0);
  for(let i=0;i<9;i++) add(box(0.09, 0.05, 1.06, 0.01), steel, -2.44 + i*0.12, DECK + 0.07, 0);
  // louvre frame bars
  [-0.58, 0.58].forEach(z => add(box(1.15, 0.06, 0.05, 0.01), greenD, -1.95, DECK + 0.07, z));
  // sloped rear louvres on the shell, either side of the tail
  [-1, 1].forEach(sd => {
    for(let i=0;i<5;i++){
      const g = onShell(PI + sd*(0.28 + i*0.07), 1.62, 0.005);
      add(box(0.03, 0.28, 0.06, 0.005), dark, 0, 0, 0, g);
    }
  });
  // exhaust outlets on the rear slope
  [-0.45, 0.45].forEach(z => {
    const th = PI - z*0.42;
    const g = onShell(th, 1.32, 0.0);
    add(box(0.12, 0.2, 0.36, 0.02), greenD, 0.03, 0, 0, g);
    add(box(0.04, 0.12, 0.28, 0.01), dark, 0.1, 0, 0, g);
  });
  // driver's hatch & periscopes (front deck)
  add(cyl(0.3, 0.32, 0.08, 12), greenD, 1.6, DECK + 0.03, 0);
  add(cyl(0.24, 0.24, 0.05, 12), green, 1.6, DECK + 0.09, 0);
  add(box(0.12, 0.05, 0.08, 0.01), steel, 1.38, DECK + 0.1, 0);           // hatch hinge
  [-0.28, 0, 0.28].forEach(z => {
    add(box(0.14, 0.1, 0.16, 0.02), greenD, 1.98, DECK + 0.03, z);
    const gl = add(box(0.03, 0.06, 0.12, 0.005), mats.glass, 2.055, DECK + 0.05, z);
  });
  // deck panel seams
  add(box(0.03, 0.015, 1.6, 0.005), seam, -1.18, DECK + 0.005, 0);
  add(box(0.03, 0.015, 1.4, 0.005), seam, 2.12, DECK - 0.012, 0);
  // fuel filler caps
  [[-1.45, 0.75], [-1.45, -0.75], [1.4, 0.72]].forEach(([x,z]) => add(cyl(0.08, 0.08, 0.04, 8), mats.brass, x, DECK + 0.015, z));
  // lifting eyes on the deck
  [[2.0, 0.78], [2.0, -0.78], [-2.6, 0.72], [-2.6, -0.72]].forEach(([x,z]) => {
    add(box(0.1, 0.05, 0.1, 0.01), greenD, x, DECK + 0.01, z);
    const e = add(new THREE.TorusGeometry(0.05, 0.016, 5, 8), steel, x, DECK + 0.07, z); e.rotation.y = PI/2;
  });
  // =========================================================

  // ======================= FRONT / REAR FITTINGS =======================
  // headlights in recesses with guards
  [-1, 1].forEach(sd => {
    const th = sd*0.42;
    const g = onShell(th, 1.2, 0);
    add(box(0.08, 0.22, 0.26, 0.02), dark, -0.02, 0, 0, g);                   // recess
    const l = add(cyl(0.085, 0.085, 0.06, 10), mats.lamp, 0.02, 0, 0, g); l.rotation.z = PI/2;
    const rim = add(new THREE.TorusGeometry(0.095, 0.015, 5, 12), steel, 0.04, 0, 0, g); rim.rotation.y = PI/2;
    // guard cage: hoop + 3 bars
    const hoop = add(new THREE.TorusGeometry(0.16, 0.018, 4, 10, PI), steel, 0.04, 0, 0, g); hoop.rotation.y = PI/2; hoop.rotation.order = 'YXZ';
    [-0.1, 0, 0.1].forEach(dz => add(box(0.2, 0.02, 0.02, 0.005), steel, 0.12, 0.02, dz, g));
    add(box(0.02, 0.18, 0.3, 0.005), steel, 0.22, 0.02, 0, g);
  });
  // small convoy / marker lights high on the nose
  [-1, 1].forEach(sd => { const g = onShell(sd*0.7, 1.45, 0); add(box(0.06, 0.07, 0.1, 0.01), mats.lamp, 0.01, 0, 0, g); add(box(0.05, 0.03, 0.14, 0.005), steel, 0.04, 0.05, 0, g); });
  // tow hooks front & rear
  [[0.1, 1], [-0.1, 1], [PI+0.12, -1], [PI-0.12, -1]].forEach(([th]) => {
    const g = onShell(th, 0.66, 0);
    add(box(0.14, 0.16, 0.14, 0.02), steel, 0.04, 0, 0, g);
    const h = add(new THREE.TorusGeometry(0.075, 0.025, 5, 8, PI*1.3), steel, 0.14, -0.02, 0, g); h.rotation.y = PI/2;
  });
  // tail lights
  [-1, 1].forEach(sd => { const g = onShell(PI + sd*0.62, 1.15, 0); add(box(0.05, 0.08, 0.14, 0.01), mats.red, 0.01, 0, 0, g); add(box(0.04, 0.12, 0.18, 0.01), steel, -0.005, 0, 0, g); });
  // spare track links on the nose slope
  [-0.55, 0.55].forEach(z => {
    const th = Math.atan2(z, 3.0)*1.4;
    [1.32, 1.5].forEach(y => { const g = onShell(th, y, 0); add(box(0.05, 0.16, 0.42, 0.01), track, 0.02, 0, 0, g); });
  });
  // grab rails on the shell sides
  [-1, 1].forEach(sd => {
    [0.95, 1.55, 2.2].forEach(a => {
      const g = onShell(sd*a, 1.42, 0);
      [-0.15, 0.15].forEach(dz => add(box(0.1, 0.03, 0.03, 0.005), steel, 0.04, 0, dz, g));
      add(box(0.025, 0.03, 0.34, 0.005), steel, 0.09, 0, 0, g);
    });
  });
  // tow cables lying along both upper flanks (one continuous tube each) with clamps
  [-1, 1].forEach(sd => {
    const pts = []; for(let i=0;i<=16;i++){ const s = surf(sd*(0.62 + i*0.12), 1.62, 0.035); pts.push(new THREE.Vector3(s.x, s.y, s.z)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035, 6, false), M(0x4a4a44), 0, 0, 0);
    [0.7, 1.3, 1.9, 2.5].forEach(a => { const g = onShell(sd*a, 1.62, 0.0); add(box(0.08, 0.08, 0.07, 0.01), steel, 0.03, 0, 0, g); });
    // looped eye ends
    [0.62, 2.54].forEach(a => { const g = onShell(sd*a, 1.62, 0.04); const e = add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), M(0x4a4a44), 0, 0, 0, g); e.rotation.y = PI/2; });
  });
  // external fuel tanks on the rear flanks, on brackets with straps
  [-1, 1].forEach(sd => {
    const g = onShell(sd*2.62, 1.42, 0);
    add(box(0.14, 0.12, 0.1, 0.02), steel, 0.04, 0, -0.32, g);
    add(box(0.14, 0.12, 0.1, 0.02), steel, 0.04, 0, 0.32, g);
    const t = add(cyl(0.2, 0.2, 0.95, 12), greenD, 0.26, 0.02, 0, g); t.rotation.x = PI/2;
    [-0.28, 0.28].forEach(dz => { const s = add(cyl(0.21, 0.21, 0.04, 12), steel, 0.26, 0.02, dz, g); s.rotation.x = PI/2; });
    const cap = add(cyl(0.06, 0.06, 0.05, 8), mats.brass, 0.26, 0.02, sd>0 ? -0.49 : 0.49, g); cap.rotation.x = PI/2;
  });
  // rear stowage box on the tail
  {
    const g = onShell(PI, 1.4, 0);
    add(box(0.32, 0.36, 0.9, 0.03), greenD, 0.12, 0, 0, g);
    add(box(0.02, 0.04, 0.8, 0.005), seam, 0.29, 0.12, 0, g);
    [-0.3, 0.3].forEach(dz => add(box(0.04, 0.06, 0.06, 0.01), steel, 0.29, 0.06, dz, g));
  }
  // unditching tools: shovel & crowbar on the right flank
  {
    const g = onShell(1.9, 1.2, 0);
    add(box(0.03, 0.04, 0.9, 0.01), M(0x6b5536), 0.05, 0, 0, g);
    add(box(0.03, 0.18, 0.22, 0.01), steel, 0.05, 0, 0.5, g);
    [-0.25, 0.25].forEach(dz => add(box(0.06, 0.06, 0.04, 0.01), steel, 0.02, 0, dz, g));
    const g2 = onShell(-1.9, 1.2, 0);
    add(box(0.03, 0.04, 1.1, 0.01), steel, 0.05, 0, 0, g2);
    [-0.35, 0.35].forEach(dz => add(box(0.06, 0.06, 0.04, 0.01), steel, 0.02, 0, dz, g2));
  }
  // tactical number plate on both flanks (above the stripe)
  [-1, 1].forEach(sd => { const g = onShell(sd*1.05, 0.8, 0.012); add(box(0.02, 0.14, 0.34, 0.005), M(0xe8e4d8), 0, 0, 0, g); });
  // =========================================================

  // ======================= TURRET =======================
  const T = group(TX, DECK, 0);
  const TR = 1.2, TSX = 1.08, TSY = 0.52;
  const domeY = (x, z) => TSY * Math.sqrt(Math.max(0, TR*TR - (x/TSX)*(x/TSX) - z*z));
  add(cyl(1.18, 1.22, 0.08, 28), greenD, 0, 0.02, 0, T).name = 'turretRing';
  const dome = add(new THREE.SphereGeometry(TR, 30, 10, 0, 2*PI, 0, PI/2), green, 0, 0.04, 0, T);
  dome.scale.set(TSX, TSY, 1); dome.name = 'turret';
  // cast seam ring around the dome
  const sr = add(new THREE.TorusGeometry(TR*0.97, 0.018, 4, 30), greenD, 0, 0.04 + TSY*TR*0.24, 0, T);
  sr.rotation.x = PI/2; sr.scale.set(TSX, 1, 1);
  // team stripes on both turret sides (curved band on the dome)
  [PI/2, 3*PI/2].forEach(ph => {
    const s = add(new THREE.SphereGeometry(TR+0.02, 10, 2, ph - 0.62, 1.24, 1.0, 0.26), team, 0, 0.04, 0, T);
    s.scale.set(TSX, TSY, 1);
  });

  // ---- 130 mm M-65 gun ----
  const GY = 0.24;                          // trunnion height above deck
  const G = group(1.1, GY, 0, T);
  add(box(0.5, 0.5, 0.82, 0.08), greenD, 0.05, 0, 0, G).name = 'mantlet';
  add(box(0.3, 0.38, 0.6, 0.06), green, 0.32, 0, 0, G);
  // barrel: tapered sections along +X
  const bar = (r0, r1, len, x0, mat=green, seg=12) => { const m = add(cyl(r1, r0, len, seg), mat, x0 + len/2, 0, 0, G); m.rotation.z = -PI/2; return m; };
  bar(0.13, 0.12, 0.35, 0.45, greenD);     // barrel collar
  bar(0.11, 0.1, 1.5, 0.8);
  bar(0.15, 0.15, 0.75, 2.25, greenD, 14); // fume extractor
  bar(0.14, 0.1, 0.08, 3.0, greenD);       // extractor taper
  bar(0.095, 0.085, 1.4, 3.05);
  bar(0.1, 0.1, 0.06, 4.45, steel);        // muzzle band
  // muzzle brake: body with side ports
  bar(0.14, 0.14, 0.42, 4.5, greenD, 10);
  [-1, 1].forEach(sd => [0, 1, 2].forEach(i => add(box(0.07, 0.12, 0.04, 0.01), dark, 4.58 + i*0.12, 0, sd*0.13, G)));
  // coaxial 14.5 mm KPVT, right of the gun
  add(box(0.3, 0.12, 0.12, 0.02), steel, 0.38, 0.06, 0.3, G);
  const mg = add(cyl(0.03, 0.03, 0.55, 6), dark, 0.75, 0.06, 0.3, G); mg.rotation.z = -PI/2;
  const mgj = add(cyl(0.045, 0.045, 0.18, 6), steel, 0.62, 0.06, 0.3, G); mgj.rotation.z = -PI/2;

  // ---- roof equipment ----
  const roofY = (x, z) => 0.04 + domeY(x, z);
  // commander's cupola (left rear)
  {
    const cx = -0.25, cz = -0.48, y0 = roofY(cx, cz);
    add(cyl(0.34, 0.37, 0.14, 14), greenD, cx, y0 - 0.02, cz, T);
    add(cyl(0.3, 0.3, 0.05, 14), green, cx, y0 + 0.07, cz, T);            // hatch
    add(box(0.1, 0.05, 0.1, 0.01), steel, cx - 0.28, y0 + 0.08, cz, T);   // hinge
    for(let i=0;i<6;i++){
      const a = i/6*2*PI + 0.3;
      const vb = add(box(0.07, 0.08, 0.1, 0.01), mats.glass, cx + Math.cos(a)*0.34, y0 + 0.01, cz + Math.sin(a)*0.34, T);
      vb.rotation.y = -a;
    }
    // commander's TKN sight box at front of cupola
    add(box(0.18, 0.14, 0.16, 0.02), greenD, cx + 0.3, y0 + 0.08, cz, T);
    add(box(0.03, 0.08, 0.12, 0.005), mats.glass, cx + 0.39, y0 + 0.1, cz, T);
  }
  // loader's hatch (right)
  {
    const cx = -0.2, cz = 0.5, y0 = roofY(cx, cz);
    add(cyl(0.27, 0.29, 0.07, 12), greenD, cx, y0, cz, T);
    add(box(0.1, 0.04, 0.12, 0.01), steel, cx - 0.24, y0 + 0.05, cz, T);
    add(box(0.18, 0.03, 0.03, 0.005), steel, cx + 0.05, y0 + 0.06, cz, T);   // handle
    add(box(0.12, 0.1, 0.12, 0.02), greenD, cx + 0.32, y0 - 0.02, cz + 0.05, T); // periscope
    add(box(0.025, 0.05, 0.09, 0.005), mats.glass, cx + 0.39, y0 - 0.01, cz + 0.05, T);
  }
  // stereoscopic rangefinder bar across the roof with armoured end heads
  {
    const rx = 0.42, yb = roofY(rx, 0) + 0.06;
    [-1, 1].forEach(sd => {
      const ez = sd*0.82, ey = roofY(rx, ez);
      add(box(0.32, (yb - ey) + 0.2, 0.22, 0.04), greenD, rx, (yb + ey)/2 + 0.0, ez, T);
      add(box(0.05, 0.1, 0.14, 0.01), mats.glass, rx + 0.165, yb - 0.02, ez, T);
      const hood = add(box(0.1, 0.03, 0.2, 0.01), steel, rx + 0.17, yb + 0.05, ez, T);
    });
    const tube = add(cyl(0.07, 0.07, 1.5, 10), greenD, rx, yb, 0, T); tube.rotation.x = PI/2;
    [-0.4, 0, 0.4].forEach(z => add(box(0.14, roofY(rx, z) > yb - 0.1 ? 0.08 : yb - roofY(rx, z) + 0.06, 0.08, 0.01), steel, rx, (yb + roofY(rx, z))/2, z, T));
  }
  // gunner's sight housing (left front)
  {
    const cx = 0.72, cz = -0.48, y0 = roofY(cx, cz);
    add(box(0.26, 0.2, 0.22, 0.04), greenD, cx, y0 + 0.02, cz, T);
    add(box(0.03, 0.09, 0.16, 0.005), mats.glass, cx + 0.135, y0 + 0.06, cz, T);
    add(box(0.1, 0.025, 0.24, 0.005), steel, cx + 0.12, y0 + 0.13, cz, T);
  }
  // ventilator dome, antenna, signal port
  {
    const vx = -0.62, vz = 0.05, y0 = roofY(vx, vz);
    add(cyl(0.12, 0.16, 0.1, 10), greenD, vx, y0 + 0.02, vz, T);
    add(new THREE.SphereGeometry(0.12, 10, 4, 0, 2*PI, 0, PI/2), green, vx, y0 + 0.07, vz, T);
    const ax = -0.75, az = 0.62, ay = roofY(ax, az);
    add(cyl(0.07, 0.09, 0.1, 8), steel, ax, ay, az, T);
    add(cyl(0.03, 0.03, 0.06, 6), dark, ax, ay + 0.08, az, T);
    add(cyl(0.008, 0.012, 1.4, 4), dark, ax, ay + 0.8, az, T);
    add(cyl(0.08, 0.08, 0.04, 8), greenD, -0.4, roofY(-0.4, -0.05), -0.05, T);  // signal port
  }
  // grab rails around the turret (posts + bar)
  [[-1, 0.0], [1, 0.0], [-1, -0.75], [1, -0.75]].forEach(([sd, x]) => {
    const z0 = sd*0.98, xa = x - 0.22, xb = x + 0.22;
    const ya = roofY(xa, z0), yb = roofY(xb, z0);
    add(box(0.03, 0.1, 0.03, 0.005), steel, xa, ya + 0.03, z0 + sd*0.02, T);
    add(box(0.03, 0.1, 0.03, 0.005), steel, xb, yb + 0.03, z0 + sd*0.02, T);
    const r = add(box(0.5, 0.025, 0.025, 0.005), steel, x, (ya + yb)/2 + 0.08, z0 + sd*0.02, T);
    r.rotation.z = Math.atan2(yb - ya, xb - xa);
  });
  // lifting eyes on the dome
  [[0.35, 0.95], [0.35, -0.95], [-0.95, 0.5], [-0.95, -0.5]].forEach(([x,z]) => {
    const y = roofY(x, z);
    const e = add(new THREE.TorusGeometry(0.05, 0.016, 5, 8), steel, x, y + 0.03, z, T); e.rotation.y = Math.atan2(z, x) + PI/2;
  });
  // stowage bin on the turret rear
  {
    const bx = -1.18, y0 = 0.16;
    add(box(0.26, 0.26, 0.9, 0.03), greenD, bx, y0, 0, T);
    add(box(0.02, 0.04, 0.8, 0.005), seam, bx - 0.13, y0 + 0.06, 0, T);
    [-0.32, 0.32].forEach(z => add(box(0.08, 0.06, 0.04, 0.01), steel, bx + 0.12, y0 + 0.06, z, T));
  }
}});
