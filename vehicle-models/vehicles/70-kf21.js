// KAI KF-21 Boramae — semi-stealth twin-engine multirole fighter (Republic of Korea Air Force)
// Built from scratch: faceted lofted fuselage with chines, caret intakes, trapezoidal wing,
// canted twin fins, all-moving tailplanes, round nozzles, bubble canopy, Meteor + IRIS-T load.
registerVehicle({ id:'kf21', name:'KAI KF-21 Boramae', nation:'South Korea', role:'Semi-stealth multirole fighter', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, camo, M, mats} = K;
  const team = mats.team;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------------- materials (ROKAF two-tone grey) ----------------
  const UP   = paint(0x6c7379);            // upper surfaces, darker grey
  const LO   = paint(0x949ba0);            // under surfaces, light grey
  const UPd  = paint(0x60676d);            // darker access panels on top
  const UPl  = paint(0x7a8187);            // lighter panels on top
  const LOd  = paint(0x868d92);            // panels underneath
  const RAM  = paint(0x575d62);            // radar-absorbent edge strips
  const SEAM = M(0x3d4246);                // panel seams / hinge lines
  const GEAR = M(0xd3d5d3, {roughness:0.6});   // gear legs + bays (gloss white)
  const BAY  = M(0xb9bcbb);
  const CHR  = M(0xb8bcc0, {roughness:0.3, metalness:0.6}); // oleo chrome
  const HOT  = M(0x46474a, {roughness:0.55, metalness:0.45}); // nozzle metal
  const BURN = M(0x4e5054, {roughness:0.6, metalness:0.35});
  const SOOT = M(0x1d1c1b);
  const GLASS= M(0x34444c, {roughness:0.18, metalness:0.45});
  const GOLD = M(0x464a44, {roughness:0.18, metalness:0.5});
  const MSL  = paint(0xc9ccc9);            // missile grey-white
  const MSLd = M(0x8e9290);
  const SEEK = M(0x2a2e33, {roughness:0.2, metalness:0.5});
  const LAMP = mats.lamp, RED = M(0xc23a2a, {roughness:0.4}), GRN = M(0x2f9a52, {roughness:0.4});
  const FORM = M(0xc8d86a, {roughness:0.5});  // formation light strips
  const RUB = mats.rubber, DARK = mats.dark, STEEL = mats.steel;
  const YEL = M(0xd8b02a);
  const FSTL = M(0x737a7f), FSTU = M(0x51585d);

  // ---------------- generic loft (convex sections, outward-facing tris) ----------------
  function loft(secs, matOf, capA, capB, parent){
    const groups = new Map();
    const cen = s => { const c = V3(0,0,0); s.forEach(p => c.add(V3(...p))); return c.multiplyScalar(1/s.length); };
    const tri = (mat, a, b, c, ref) => {
      const A = V3(...a), B = V3(...b), C = V3(...c);
      const n = new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A));
      const m = A.clone().add(B).add(C).multiplyScalar(1/3).sub(ref);
      if(!groups.has(mat)) groups.set(mat, []);
      const arr = groups.get(mat);
      if(n.dot(m) < 0) arr.push(...a, ...c, ...b); else arr.push(...a, ...b, ...c);
    };
    for(let s=0; s<secs.length-1; s++){
      const A = secs[s], B = secs[s+1], n = A.length;
      const ref = cen(A).add(cen(B)).multiplyScalar(0.5);
      for(let i=0;i<n;i++){ const j=(i+1)%n, mt = matOf(i); tri(mt, A[i],A[j],B[j], ref); tri(mt, A[i],B[j],B[i], ref); }
    }
    const cap = (S, O, mat) => { if(!mat) return; const c = cen(S), o = cen(O), cc = [c.x,c.y,c.z];
      for(let i=0;i<S.length;i++){ const j=(i+1)%S.length; tri(mat, cc, S[i], S[j], o); } };
    cap(secs[0], secs[1], capA); cap(secs[secs.length-1], secs[secs.length-2], capB);
    const out = [];
    groups.forEach((pos, mat) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      const p = g.attributes.position, uv = new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i)*0.5 + p.getZ(i)*0.35; uv[i*2+1] = p.getY(i)*0.5 + p.getZ(i)*0.35; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.push(add(g, mat, 0, 0, 0, parent || K.root));
    });
    return out;
  }
  // fuselage section: 8 points (top, R shoulder, R chine, R bottom, bottom, L bottom, L chine, L shoulder)
  const fsec = (x, yT, wt, yS, wc, yc, wb, yb) => [[x,yT,0],[x,yS,wt],[x,yc,wc],[x,yb,wb],[x,yb,0],[x,yb,-wb],[x,yc,-wc],[x,yS,-wt]];
  const upperEdge = i => (i<=1 || i>=6);
  // stations: [x, yT, wt, yS, wc, yc, wb, yb]
  const NOSE = [
    [8.45, 2.135, .01, 2.13, .02, 2.12, .01, 2.11],
    [7.85, 2.36, .10, 2.33, .27, 2.13, .12, 1.97],
    [7.05, 2.58, .19, 2.54, .45, 2.14, .22, 1.82],
    [6.15, 2.76, .27, 2.71, .60, 2.16, .30, 1.70],
    [5.35, 2.88, .34, 2.83, .72, 2.18, .38, 1.60],
    [4.50, 2.95, .41, 2.90, .82, 2.22, .45, 1.53],
    [3.60, 3.00, .46, 2.94, .90, 2.26, .50, 1.48],
    [2.60, 2.98, .50, 2.92, .95, 2.30, .55, 1.46],
    [1.00, 2.84, .45, 2.79, .90, 2.30, .50, 1.50],
  ];
  const BODY = [
    [4.35, 2.42, 0.95, 2.40, 1.52, 2.28, 1.22, 1.52],
    [3.20, 2.75, 1.00, 2.62, 1.60, 2.28, 1.25, 1.47],
    [2.00, 2.92, 1.02, 2.72, 1.68, 2.28, 1.25, 1.42],
    [0.50, 2.92, 1.05, 2.74, 1.72, 2.28, 1.25, 1.42],
    [-1.5, 2.86, 1.05, 2.72, 1.68, 2.28, 1.22, 1.45],
    [-3.5, 2.76, 1.05, 2.66, 1.55, 2.28, 1.15, 1.50],
    [-5.3, 2.62, 1.00, 2.54, 1.38, 2.22, 1.05, 1.56],
    [-6.6, 2.50, 0.92, 2.44, 1.18, 2.12, 0.95, 1.62],
  ];
  const fusMat = i => upperEdge(i) ? UP : LO;
  loft(NOSE.map(s => fsec(...s)), fusMat, null, UP);
  loft(BODY.map(s => fsec(...s)), fusMat, UP, UP);

  // ---- surface sampler on a station table: point/normal/tangent at (x, edge e, t along edge) ----
  function secAt(T, x){
    let k = 0; while(k < T.length-2 && x < T[k+1][0]) k++;
    const a = T[k], b = T[k+1], f = Math.max(0, Math.min(1, (a[0]-x)/(a[0]-b[0])));
    return fsec(...a.map((v,i) => v + (b[i]-v)*f));
  }
  function surf(T, x, e, t){
    const S = secAt(T, x), j = (e+1)%8;
    const P = V3(...S[e]).lerp(V3(...S[j]), t);
    const S0 = secAt(T, x+0.06), S1 = secAt(T, x-0.06);
    const tx = V3(...S0[e]).lerp(V3(...S0[j]), t).sub(V3(...S1[e]).lerp(V3(...S1[j]), t)).normalize();
    const ed = V3(...S[j]).sub(V3(...S[e])).normalize();
    const n = new THREE.Vector3().crossVectors(tx, ed).normalize();
    const c = V3(x, (S[0][1]+S[4][1])/2, 0);
    if(n.dot(P.clone().sub(c)) < 0) n.negate();
    return {P, n, tx, ed};
  }
  const mtx = new THREE.Matrix4();
  // place a geometry on the fuselage skin: local X along the fuselage, local Z along the outward normal
  function onSkin(T, geo, mat, x, e, t, lift=0, spin=0){
    const s = surf(T, x, e, t);
    const xa = s.tx.clone().sub(s.n.clone().multiplyScalar(s.tx.dot(s.n))).normalize();
    const ya = new THREE.Vector3().crossVectors(s.n, xa);
    const m = add(geo, mat, 0,0,0);
    mtx.makeBasis(xa, ya, s.n); m.quaternion.setFromRotationMatrix(mtx);
    if(spin) m.rotateZ(spin);
    m.position.copy(s.P).add(s.n.clone().multiplyScalar(lift));
    return m;
  }

  // ---------------- wings ----------------
  // hexagonal airfoil section at span station z (chord from xl to xt, centre height y, thickness t)
  const foil = (xl, xt, y, z, t) => { const c = xl - xt;
    return [[xl,y,z],[xl-0.22*c,y+t/2,z],[xl-0.72*c,y+t*0.42,z],[xt,y,z],[xl-0.72*c,y-t*0.42,z],[xl-0.22*c,y-t/2,z]]; };
  const W = { zr:1.35, zt:5.6, lr:1.75, lt:-1.92, tr:-3.70, tt:-3.25, yr:2.28, yt:2.13, thr:0.24, tht:0.07 };
  const wAt = z => { const f = (z - W.zr)/(W.zt - W.zr);
    return { le: W.lr + (W.lt-W.lr)*f, te: W.tr + (W.tt-W.tr)*f, y: W.yr + (W.yt-W.yr)*f, t: W.thr + (W.tht-W.thr)*f }; };
  const ANH = Math.atan2(W.yr - W.yt, W.zt - W.zr);
  [1,-1].forEach(sd => {
    const r = wAt(W.zr), tp = wAt(W.zt);
    // main box: LE flap and TE surfaces cut out as separate parts
    const secs = [W.zr, 3.4, W.zt].map(z => { const w = wAt(z), c = w.le - w.te;
      return foil(w.le - 0.13*c, w.te + 0.2*c, w.y, sd*z, w.t); });
    loft(secs, i => (i<3 ? UP : LO), UP, UP);
    // leading-edge flap (full span, two segments)
    [[1.55, 3.8],[3.8, 5.45]].forEach(([z0,z1]) => {
      const s = [z0, z1].map(z => { const w = wAt(z), c = w.le - w.te; return foil(w.le, w.le - 0.13*c - 0.04, w.y, sd*z, w.t*0.75); });
      loft(s, i => (i<3 ? UP : LO), UP, UP);
    });
    // flaperon (inboard) and aileron (outboard)
    [[1.9, 3.55],[3.62, 5.3]].forEach(([z0,z1]) => {
      const s = [z0, z1].map(z => { const w = wAt(z), c = w.le - w.te; return foil(w.te + 0.21*c, w.te, w.y, sd*z, w.t*0.42); });
      loft(s, i => (i<3 ? UP : LO), UP, UP);
    });
    // wing tip cap
    const tw = wAt(W.zt);
    const tipS = [W.zt-0.02, W.zt+0.03].map((z,k) => foil(tw.le - k*0.05, tw.te + k*0.05, tw.y, sd*z, tw.t*(k?0.5:1)));
    loft(tipS, i => (i<3 ? UP : LO), UP, UP);
  });

  // ---------------- all-moving tailplanes ----------------
  const HT = { zr:1.0, zt:3.12, lr:-5.25, lt:-7.15, tr:-7.80, tt:-8.45, y:2.12, thr:0.15, tht:0.05 };
  [1,-1].forEach(sd => {
    const secs = [HT.zr, 2.0, HT.zt].map(z => { const f = (z-HT.zr)/(HT.zt-HT.zr);
      const le = HT.lr + (HT.lt-HT.lr)*f, te = HT.tr + (HT.tt-HT.tr)*f;
      return foil(le, te, HT.y - 0.03*f, sd*z, HT.thr + (HT.tht-HT.thr)*f); });
    loft(secs, i => (i<3 ? UP : LO), UP, UP);
  });

  // ---------------- canted twin fins ----------------
  const FIN = { lr:-3.85, lt:-6.05, tr:-6.95, tt:-7.15, h:2.32, thr:0.16, tht:0.05, cant:0.42, z:1.0, y:2.52 };
  const fins = [];
  [1,-1].forEach(sd => {
    const g = group(0, FIN.y, sd*FIN.z); g.rotation.x = sd*FIN.cant;
    // fin profile: sections stacked along local y (use foil with y as span axis by swapping)
    const fs = [-0.18, 1.2, FIN.h].map(h => { const f = Math.max(0,h)/FIN.h;
      const le = FIN.lr + (FIN.lt-FIN.lr)*f, te = FIN.tr + (FIN.tt-FIN.tr)*f, t = FIN.thr + (FIN.tht-FIN.thr)*f;
      return foil(le, te, 0, 0, t).map(([x,yy]) => [x, h, yy]); });
    loft(fs, i => UP, UP, UP, g);
    fins.push({g, sd});
  });
  const finAt = h => { const f = h/FIN.h; return { le: FIN.lr + (FIN.lt-FIN.lr)*f, te: FIN.tr + (FIN.tt-FIN.tr)*f, t: FIN.thr + (FIN.tht-FIN.thr)*f }; };

  // ---------------- caret intakes (raked lips, dark ducts) ----------------
  function shapeOf(pts){ return new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); }
  function xSlab(shape, depth, mat, x, shear, holes){
    if(holes) holes.forEach(h => shape.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))));
    const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:false});
    g.rotateY(-Math.PI/2);
    const p = g.attributes.position;
    for(let i=0;i<p.count;i++) p.setX(i, p.getX(i) + shear(p.getY(i), p.getZ(i)));
    g.computeVertexNormals();
    return add(g, mat, x, 0, 0);
  }
  const rake = (y) => (y - 1.6)*0.34;
  [1,-1].forEach(sd => {
    const mouth = [[0.88,2.31],[1.45,2.26],[1.25,1.61],[0.86,1.61]].map(([z,y]) => [sd*z, y]);
    const lipO  = [[0.80,2.40],[1.56,2.33],[1.32,1.53],[0.79,1.53]].map(([z,y]) => [sd*z, y]);
    const ord = sd > 0 ? (a => a) : (a => a.slice().reverse());
    xSlab(shapeOf(ord(lipO)), 0.5, UP, 4.62, (y) => rake(y), [ord(mouth)]);
    // dark duct face set back inside the lip
    xSlab(shapeOf(ord(mouth)), 0.08, SOOT, 4.5, (y) => rake(y));
    // inner lip highlight (RAM-coated edge)
    xSlab(shapeOf(ord(lipO)), 0.03, RAM, 4.635, (y) => rake(y), [ord(mouth.map(([z,y]) => [z*0.995 + sd*0.004, y]))]);
  });

  // ---------------- nozzles ----------------
  const nozzles = [];
  [0.62, -0.62].forEach(z => {
    const g = group(-6.4, 2.02, z);       // local +x = forward, nozzle runs toward -x
    const cas = add(cyl(0.56, 0.58, 0.95, 28), HOT, -0.45, 0, 0, g); cas.rotation.z = Math.PI/2;
    const ring = add(cyl(0.585, 0.585, 0.08, 28), STEEL, -0.9, 0, 0, g); ring.rotation.z = Math.PI/2;
    // inner duct, flame holder, cone
    const duct = add(cyl(0.44, 0.44, 0.7, 22), SOOT, -1.2, 0, 0, g); duct.rotation.z = Math.PI/2;
    const back = add(cyl(0.40, 0.40, 0.02, 20), DARK, -1.36, 0, 0, g); back.rotation.z = Math.PI/2;
    [0.33, 0.2].forEach((r,i) => { const t = add(new THREE.TorusGeometry(r, 0.022, 6, 22), STEEL, -1.38 - i*0.01, 0, 0, g); t.rotation.y = Math.PI/2; });
    const cone = add(cyl(0.0, 0.12, 0.3, 14), STEEL, -1.48, 0, 0, g); cone.rotation.z = Math.PI/2;
    for(let k=0;k<4;k++){ const sp = add(box(0.03, 0.66, 0.03, 0), STEEL, -1.4, 0, 0, g); sp.rotation.x = k*Math.PI/4; }
    // convergent-divergent petals and seals
    const NP = 16, L = 0.62, phi = Math.atan2(0.09, L);
    for(let k=0;k<NP;k++){
      const a = (k/NP)*Math.PI*2;
      const pr = add(box(L, 0.025, 0.2, 0.008), BURN, 0, 0, 0, g);
      pr.rotation.set(a, 0, phi); pr.position.set(-0.92 - L/2, 0.52*Math.cos(a), 0.52*Math.sin(a));
      const se = add(box(L*0.96, 0.02, 0.1, 0.006), HOT, 0, 0, 0, g);
      const b2 = a + Math.PI/NP;
      se.rotation.set(b2, 0, phi); se.position.set(-0.93 - L/2, 0.505*Math.cos(b2), 0.505*Math.sin(b2));
    }
    // petal actuators
    for(let k=0;k<6;k++){ const a = (k/6)*Math.PI*2 + 0.26;
      const ac = add(cyl(0.025, 0.025, 0.42, 6), STEEL, -0.75, 0.59*Math.cos(a), 0.59*Math.sin(a), g); ac.rotation.z = Math.PI/2; }
    nozzles.push(g);
  });
  // centre tail cone between the engines
  loft([fsec(-6.5, 2.42, .2, 2.38, .3, 2.1, .2, 1.8), fsec(-7.45, 2.22, .1, 2.2, .14, 2.08, .1, 1.95)], i => upperEdge(i)?UP:LO, null, UP);
  // tail "booms" carrying the tailplane pivots, beside each nozzle
  [1,-1].forEach(sd => {
    loft([fsec(-5.0, 2.3, .14, 2.28, .2, 2.12, .14, 1.92).map(([x,y,z]) => [x,y,z+sd*1.12]),
          fsec(-6.9, 2.24, .08, 2.22, .14, 2.1, .1, 1.98).map(([x,y,z]) => [x,y,z+sd*1.16]),
          fsec(-7.6, 2.16, .03, 2.15, .06, 2.1, .04, 2.05).map(([x,y,z]) => [x,y,z+sd*1.18])], i => upperEdge(i)?UP:LO, null, UP);
    const pv = add(cyl(0.09, 0.09, 0.22, 10), UPd, -6.25, 2.12, sd*1.25); pv.rotation.x = Math.PI/2;
  });

  // ---------------- canopy ----------------
  const can = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI*2, 0, Math.PI/2);
  const cm = add(can, GOLD, 3.95, 2.86, 0); cm.scale.set(1.55, 0.66, 0.47);
  const canAt = x => { const f = Math.sqrt(Math.max(0, 1 - ((x-3.95)/1.55)**2)); return {h:0.66*f, w:0.47*f}; };
  function arch(x, r=0.028, mat=SEAM){
    const c = canAt(x), pts = [];
    for(let i=0;i<=14;i++){ const a = Math.PI*i/14; pts.push(V3(x, 2.86 + Math.sin(a)*c.h*1.01, Math.cos(a)*c.w*1.01)); }
    return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, r, 6), mat);
  }
  arch(4.82, 0.035); arch(4.80, 0.02, UPd);     // windscreen bow
  arch(2.78, 0.04);                              // rear canopy frame
  [1,-1].forEach(sd => {                         // sill rails
    const rl = add(box(2.95, 0.07, 0.06, 0.02), SEAM, 3.92, 2.87, sd*0.455); rl.rotation.y = 0;
  });
  // windscreen (lighter tint) as a separate front section
  const ws = add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI*2, 0, Math.PI/2), GLASS, 5.05, 2.861, 0);
  ws.scale.set(0.42, 0.42, 0.36);
  // canopy aft fairing blending into the dorsal spine
  loft([fsec(2.95, 3.2, .3, 3.0, .45, 2.88, .45, 2.86), fsec(1.6, 3.0, .35, 2.92, .5, 2.82, .5, 2.8)], i => UP, null, UP);

  // ---------------- landing gear ----------------
  function tyre(x, y, z, r, w, g){
    const t = add(cyl(r, r, w, 24), RUB, x, y, z, g); t.rotation.x = Math.PI/2;
    [-1,1].forEach(s => { const sw = add(new THREE.TorusGeometry(r*0.86, w*0.2, 6, 22), RUB, x, y, z + s*w*0.36, g); });
    const h = add(cyl(r*0.56, r*0.56, w+0.03, 16), GEAR, x, y, z, g); h.rotation.x = Math.PI/2;
    const hc = add(cyl(r*0.2, r*0.24, w+0.07, 10), STEEL, x, y, z, g); hc.rotation.x = Math.PI/2;
    for(let k=0;k<8;k++){ const a = k*Math.PI/4;
      add(cyl(0.018, 0.018, w+0.05, 6), STEEL, x + Math.cos(a)*r*0.38, y + Math.sin(a)*r*0.38, z, g).rotation.x = Math.PI/2; }
    // circumferential tread grooves
    [-0.22, 0.22].forEach(f => { add(new THREE.TorusGeometry(r*1.0, 0.012, 4, 26), DARK, x, y, z + f*w, g); });
    return t;
  }
  // nose gear: single wheel, oleo, fork, torque link, drag brace, taxi lights
  {
    const x = 5.3;
    tyre(5.22, 0.28, 0, 0.28, 0.2);
    add(cyl(0.07, 0.07, 0.86, 10), GEAR, x, 1.17, 0);
    add(cyl(0.05, 0.05, 0.36, 10), CHR, x, 0.62, 0);
    add(box(0.16, 0.1, 0.32, 0.02), GEAR, x - 0.02, 0.46, 0);
    [1,-1].forEach(s => { const f = add(box(0.07, 0.3, 0.035, 0.01), GEAR, 5.25, 0.33, s*0.145); f.rotation.z = 0.25; });
    add(cyl(0.025,0.025,0.32,6), STEEL, 5.22, 0.28, 0).rotation.x = Math.PI/2;
    const tl1 = add(box(0.2, 0.035, 0.05, 0.01), STEEL, x + 0.1, 0.72, 0); tl1.rotation.z = 0.6;
    const tl2 = add(box(0.2, 0.035, 0.05, 0.01), STEEL, x + 0.1, 0.56, 0); tl2.rotation.z = -0.6;
    const db = add(cyl(0.035, 0.035, 0.95, 8), GEAR, x - 0.38, 1.2, 0); db.rotation.z = -0.95;
    const lb = add(box(0.12, 0.16, 0.24, 0.02), GEAR, x + 0.05, 0.98, 0);
    [-0.07, 0.07].forEach(z => { const l = add(cyl(0.05, 0.05, 0.04, 10), LAMP, x + 0.12, 0.98, z); l.rotation.z = Math.PI/2; });
    add(box(0.05, 0.05, 0.05, 0.01), STEEL, x + 0.04, 1.5, 0);
    // bay + doors
    add(box(1.6, 0.04, 0.38, 0.01), BAY, 5.3, 1.6, 0);
    [1,-1].forEach(s => {
      add(box(1.55, 0.5, 0.03, 0.01), LO, 5.35, 1.36, s*0.21);
      // serrated (saw-tooth) door edge teeth
      for(let k=0;k<5;k++){ const tt = add(box(0.1, 0.1, 0.03, 0.005), LO, 4.65 + k*0.3, 1.11, s*0.21); tt.rotation.z = Math.PI/4; }
      add(box(1.5, 0.03, 0.04, 0.005), SEAM, 5.35, 1.6, s*0.21);
      [4.8, 5.85].forEach(xx => add(cyl(0.012,0.012,0.12,5), STEEL, xx, 1.62, s*0.16).rotation.x = Math.PI/2);
    });
  }
  // main gear
  [1,-1].forEach(sd => {
    const x = -0.88, zs = sd*1.26, zw = sd*1.46;
    tyre(-0.92, 0.38, zw, 0.38, 0.26);
    add(cyl(0.085, 0.085, 0.78, 12), GEAR, x, 1.12, zs);
    add(cyl(0.065, 0.065, 0.34, 12), CHR, x, 0.62, zs);
    add(box(0.26, 0.14, 0.16, 0.02), GEAR, x - 0.02, 0.43, zs);
    const ax = add(cyl(0.055,0.055,0.26,8), STEEL, -0.92, 0.38, sd*1.34); ax.rotation.x = Math.PI/2;
    const t1 = add(box(0.22, 0.04, 0.06, 0.01), STEEL, x - 0.11, 0.78, zs); t1.rotation.z = -0.6;
    const t2 = add(box(0.22, 0.04, 0.06, 0.01), STEEL, x - 0.11, 0.6, zs); t2.rotation.z = 0.6;
    // drag brace forward + side brace inboard
    const db = add(cyl(0.04, 0.04, 0.9, 8), GEAR, x + 0.36, 1.25, zs); db.rotation.z = 0.9;
    const sb = add(cyl(0.035, 0.035, 0.62, 8), GEAR, x, 1.28, sd*1.05); sb.rotation.x = sd*-0.95;
    const act = add(cyl(0.05, 0.05, 0.5, 8), CHR, x - 0.3, 1.3, zs); act.rotation.z = -0.8;
    add(box(0.12, 0.1, 0.12, 0.02), GEAR, x, 1.48, zs);
    add(cyl(0.03,0.03,0.25,6), RED, x - 0.1, 1.0, zs + sd*0.07).rotation.z = 0.1;   // brake line
    // bay (white) + doors: outer door hangs vertical, inner door
    add(box(2.0, 0.04, 0.42, 0.01), BAY, -0.75, 1.425, sd*1.0);
    const od = add(box(1.9, 0.62, 0.03, 0.01), LO, -0.75, 1.13, sd*0.77);
    for(let k=0;k<6;k++){ const tt = add(box(0.11, 0.11, 0.03, 0.005), LO, -1.6 + k*0.32, 0.82, sd*0.77); tt.rotation.z = Math.PI/4; }
    add(box(1.85, 0.03, 0.04, 0.005), SEAM, -0.75, 1.42, sd*0.77);
    [-1.5, 0.0].forEach(xx => { const hl = add(box(0.06,0.12,0.06,0.01), STEEL, xx, 1.38, sd*0.79); });
    const da = add(cyl(0.02,0.02,0.3,6), CHR, -0.3, 1.3, sd*0.86); da.rotation.x = sd*0.9;
  });

  // ---------------- stores ----------------
  function meteor(x, y, z, sd){       // semi-recessed, body axis at y
    const g = group(x, y, z);
    add(cyl(0.089, 0.089, 2.9, 14), MSL, 0, 0, 0, g).rotation.z = Math.PI/2;
    add(cyl(0.0, 0.089, 0.6, 14), MSL, 1.75, 0, 0, g).rotation.z = -Math.PI/2;
    add(cyl(0.0, 0.03, 0.08, 8), SEEK, 2.04, 0, 0, g).rotation.z = -Math.PI/2;
    [0.6, -0.4].forEach(xx => add(cyl(0.092, 0.092, 0.03, 14), MSLd, xx, 0, 0, g).rotation.z = Math.PI/2);
    // ducted rocket intakes on the lower quarters
    [1,-1].forEach(s => {
      const a = s*0.75;
      const ib = add(box(0.62, 0.075, 0.09, 0.015), MSL, -0.55, -Math.cos(a)*0.1, Math.sin(a)*0.1, g); ib.rotation.x = -a;
      const io = add(box(0.03, 0.05, 0.065, 0.005), SOOT, -0.25, -Math.cos(a)*0.11, Math.sin(a)*0.11, g); io.rotation.x = -a;
      const ir = add(box(0.3, 0.02, 0.06, 0.005), MSLd, -0.08, -Math.cos(a)*0.105, Math.sin(a)*0.105, g); ir.rotation.x = -a; ir.rotation.z = 0.12;
    });
    // lower tail fins (upper pair sits in the fuselage slot)
    [1,-1].forEach(s => { const a = s*Math.PI/4;
      const fn = add(box(0.3, 0.17, 0.012, 0.004), MSL, -1.3, -Math.cos(a)*0.16, Math.sin(a)*0.16, g); fn.rotation.x = -a; });
    add(cyl(0.07, 0.085, 0.06, 12), SOOT, -1.47, 0, 0, g).rotation.z = Math.PI/2;
    add(box(0.25, 0.02, 0.03, 0.005), YEL, 1.0, -0.065, 0.04*sd, g).rotation.x = 0.6*sd;   // live band
    return g;
  }
  [[1.35, 0.5],[-2.45, 0.5]].forEach(([x, z]) => [1,-1].forEach(sd => meteor(x, 1.44, sd*z, sd)));

  function irisT(g){                  // along local x, axis at origin
    add(cyl(0.0635, 0.0635, 2.55, 12), MSL, -0.05, 0, 0, g).rotation.z = Math.PI/2;
    add(cyl(0.03, 0.0635, 0.3, 12), MSL, 1.38, 0, 0, g).rotation.z = -Math.PI/2;
    const dome = add(new THREE.SphereGeometry(0.032, 10, 6), SEEK, 1.53, 0, 0, g);
    add(cyl(0.066, 0.066, 0.03, 12), YEL, 0.95, 0, 0, g).rotation.z = Math.PI/2;
    add(cyl(0.066, 0.066, 0.025, 12), MSLd, 0.2, 0, 0, g).rotation.z = Math.PI/2;
    for(let k=0;k<4;k++){ const a = Math.PI/4 + k*Math.PI/2;
      const fn = add(box(0.26, 0.2, 0.01, 0.003), MSL, -1.22, Math.cos(a)*0.15, Math.sin(a)*0.15, g); fn.rotation.x = a;
      const st = add(box(0.7, 0.04, 0.008, 0.002), MSL, -0.2, Math.cos(a)*0.08, Math.sin(a)*0.08, g); st.rotation.x = a; }
    add(cyl(0.05, 0.06, 0.05, 10), SOOT, -1.35, 0, 0, g).rotation.z = Math.PI/2;
  }
  // wing pylons with launch rails and IRIS-T
  const pylons = [];
  [1,-1].forEach(sd => {
    [[2.9, 0.15, -1.9],[4.3, -0.85, -2.55]].forEach(([z, x0, x1]) => {
      const w = wAt(z), yl = w.y - w.t*0.44 + 0.03;
      const pg = group(0, 0, sd*z); pg.rotation.x = sd*ANH;
      extrude([[x0, yl+0.05],[x0-0.3, yl-0.27],[x1+0.2, yl-0.27],[x1, yl-0.05],[x1, yl+0.05]], 0.1, LOd, 0, pg, 0.02);
      add(box(1.4, 0.06, 0.08, 0.015), STEEL, (x0+x1)/2, yl-0.3, 0, pg);
      add(box(1.6, 0.03, 0.05, 0.01), DARK, (x0+x1)/2 + 0.05, yl-0.345, 0, pg);
      [x0-0.5, x1+0.4].forEach(xx => add(box(0.06, 0.06, 0.12, 0.01), STEEL, xx, yl-0.25, 0, pg));
      const mg = group((x0+x1)/2 + 0.15, yl - 0.36 - 0.0635, 0, pg);
      irisT(mg);
      pylons.push(pg);
    });
  });
  // ======================= DETAIL & MARKINGS =======================
  const FG = cyl(0.017, 0.017, 0.02, 6); FG.rotateX(Math.PI/2);       // flush fastener head (axis = local Z)
  const edgeLen = (T, x, e) => { const S = secAt(T, x); return V3(...S[e]).distanceTo(V3(...S[(e+1)%8])); };
  // access panel on the skin: raised plate + fastener heads around its edge
  function skinPanel(T, x, e, t, w, hf, mat, nf=8){
    const h = hf*edgeLen(T, x, e);
    const pl = onSkin(T, box(w, h, 0.018, 0.006), mat, x, e, t, 0.002);
    const fx = w/2 - 0.04, fy = h/2 - 0.04;
    const pts = [[fx,fy],[-fx,fy],[fx,-fy],[-fx,-fy],[0,fy],[0,-fy],[fx,0],[-fx,0]].slice(0, nf);
    const fm = (mat===LO||mat===LOd) ? FSTL : FSTU;
    pts.forEach(([a,b]) => add(FG, fm, a, b, 0.009, pl));
    return pl;
  }
  // seam strip across one facet
  const seam = (T, x, e, len=0.9) => onSkin(T, box(0.025, len*edgeLen(T,x,e), 0.012, 0), SEAM, x, e, 0.5, 0.0);
  const L = e => (e===0 ? 7 : e===1 ? 6 : e===2 ? 5 : e===3 ? 4 : e);   // mirror edge index
  const mt = (e, t) => (e===0||e===1||e===2||e===3) ? 1 - t : t;      // mirrored t (edges run around the section)

  // ---- team-colour band, segmented, along both fuselage sides (upper side facet) ----
  for(let x = 3.25; x > -5.3; x -= 0.86){
    [1, 6].forEach(e => { const t = e===1 ? 0.4 : 0.6;
      onSkin(BODY, box(0.74, 0.19, 0.022, 0.006), team, x - 0.37, e, t, 0.004); });
  }
  [[6.1, 0.62],[5.3, 0.62]].forEach(([x, w]) => [1, 6].forEach(e => {
    onSkin(NOSE, box(w, 0.13, 0.02, 0.005), team, x, e, e===1 ? 0.55 : 0.45, 0.004); }));
  // ---- team-colour bands on both faces of each fin (3 segments) ----
  fins.forEach(({g}) => {
    const h = 1.45, f = finAt(h), c = f.le - f.te;
    [-1,1].forEach(face => {
      for(let k=0;k<3;k++){
        const x0 = f.le - 0.26*c - k*0.16*c;
        const b = add(box(0.15*c, 0.26, 0.02, 0.005), team, x0 - 0.075*c, h, face*(f.t*0.47 + 0.004), g);
      }
    });
  });
  // wingtip team bands (upper surface)
  [1,-1].forEach(sd => {
    const z = 5.15, w = wAt(z), c = w.le - w.te;
    const b = add(box(0.42*c, 0.018, 0.22, 0.005), team, w.le - 0.47*c, w.y + w.t*0.47, sd*z); b.rotation.x = sd*ANH;
  });

  // ---- access panels over the fuselage ----
  const panelMats = [UPd, UPl], lowMats = [LOd, LO];
  let pi = 0;
  for(let x = 3.5; x > -6.1; x -= 0.62){
    [2, 5].forEach(e => {                                 // lower sides, two rows
      [0.3, 0.68].forEach(t => skinPanel(BODY, x, e, t, 0.46, 0.28, lowMats[(pi++)%2]));
    });
    if(x < 2.3) [0, 7].forEach(e => {                     // spine
      skinPanel(BODY, x, e, e===0 ? 0.42 : 0.58, 0.46, 0.32, panelMats[(pi++)%2]);
    });
    if(x > 3.2 || x < -4.4) [3, 4].forEach(e => skinPanel(BODY, x, e, 0.5, 0.42, 0.3, lowMats[(pi++)%2]));
  }
  for(let x = 7.35; x > 4.5; x -= 0.56){
    [1, 6, 2, 5].forEach(e => skinPanel(NOSE, x, e, 0.5, 0.36, 0.34, (e===1||e===6) ? panelMats[(pi++)%2] : lowMats[(pi++)%2], x > 6.4 ? 4 : 8));
    if(x > 6.2) [3, 4].forEach(e => skinPanel(NOSE, x, e, 0.5, 0.34, 0.36, lowMats[(pi++)%2], 4));
  }
  // radome seam + fuselage frame seams
  for(let e=0;e<8;e++) seam(NOSE, 6.45, e, 0.95);
  [2.95, 0.2, -2.6, -5.55].forEach(x => [0,7,2,5,3,4].forEach(e => seam(BODY, x, e, 0.85)));
  // radar-absorbent strips along the nose chines
  for(let x = 7.6; x > 4.7; x -= 0.6) [1, 6].forEach(e => onSkin(NOSE, box(0.55, 0.05, 0.014, 0.004), RAM, x, e, e===1 ? 0.97 : 0.03, 0.002));

  // ---- serrated maintenance doors (saw-tooth edges) on the lower fuselage sides ----
  [[-4.2, 0.55],[2.6, 0.55]].forEach(([x, t]) => [2, 5].forEach(e => {
    const d = onSkin(BODY, box(0.9, 0.36, 0.02, 0.006), lowMats[0], x, e, e===2 ? t : 1-t, 0.003);
    for(let k=0;k<4;k++) [-1,1].forEach(s => { const tt = add(box(0.11, 0.11, 0.02, 0.003), lowMats[0], s*0.45, -0.135 + k*0.09, 0, d); tt.rotation.z = Math.PI/4; });
  }));

  // ---- spine: refuelling receptacle, antennas, lights, heat-exchanger grilles ----
  {
    const rd = onSkin(BODY, box(0.7, 0.34, 0.02, 0.006), UPd, 1.05, 0, 0.02, 0.003);
    add(box(0.38, 0.12, 0.02, 0.004), SOOT, 0.05, 0, 0.01, rd);
    [-0.13, 0.13].forEach(yy => add(box(0.04, 0.04, 0.02, 0.005), LAMP, 0.3, yy, 0.012, rd));
    add(box(0.6, 0.012, 0.015, 0), SEAM, 0, 0.17, 0.01, rd); add(box(0.6, 0.012, 0.015, 0), SEAM, 0, -0.17, 0.01, rd);
  }
  function blade(T, x, e, t, len, hgt, mat){
    const s = new THREE.Shape([[len*0.5,0],[len*0.15,hgt],[-len*0.35,hgt],[-len*0.5,0]].map(p => new THREE.Vector2(p[0],p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.025, bevelEnabled:false}); g.translate(0,0,-0.0125); g.rotateX(Math.PI/2);
    const base = onSkin(T, box(len*1.1, 0.07, 0.025, 0.006), mat, x, e, t, 0.004);
    add(g, mat, 0, 0, 0.008, base);
    return base;
  }
  blade(BODY, -0.9, 0, 0.03, 0.42, 0.24, UPd);
  blade(BODY, -2.0, 7, 0.97, 0.3, 0.14, UPd);
  blade(BODY, 3.0, 3, 0.95, 0.4, 0.22, LOd);
  blade(BODY, -4.9, 4, 0.05, 0.36, 0.2, LOd);
  blade(NOSE, 6.9, 3, 0.95, 0.22, 0.1, LOd);
  // GPS / SATCOM dome and anti-collision beacons
  { const d = onSkin(BODY, cyl(0.12, 0.14, 0.04, 14).rotateX(Math.PI/2), UPl, -1.6, 0, 0.05, 0.01); }
  [[BODY, -3.2, 0, 0.03],[BODY, 0.0, 4, 0.03]].forEach(([T, x, e, t]) => {
    const b = onSkin(T, cyl(0.06, 0.07, 0.03, 10).rotateX(Math.PI/2), STEEL, x, e, t, 0.01);
    const l = add(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI*2, 0, Math.PI/2).rotateX(Math.PI/2), RED, 0, 0, 0.012, b);
  });
  // heat-exchanger / bay vent grilles between the fins and beside the spine
  function grille(T, x, e, t, w, hf, n){
    const g = onSkin(T, box(w, hf*edgeLen(T,x,e), 0.02, 0.004), SOOT, x, e, t, 0.002);
    const h = hf*edgeLen(T,x,e);
    for(let k=0;k<n;k++){ const sl = add(box(0.03, h*0.9, 0.035, 0), UPd, -w/2 + (k+0.5)*w/n, 0, 0.01, g); sl.rotation.y = 0.5; }
    return g;
  }
  [-3.3, -4.4].forEach(x => [0, 7].forEach(e => grille(BODY, x, e, e===0 ? 0.62 : 0.38, 0.5, 0.18, 7)));
  [1.6, -0.4].forEach(x => [1, 6].forEach(e => grille(BODY, x, e, e===1 ? 0.12 : 0.88, 0.36, 0.12, 5)));
  // flush NACA-type inlets on the upper intake trunks
  [3.7].forEach(x => [1, 6].forEach(e => { const n = onSkin(BODY, box(0.32, 0.1, 0.02, 0.004), SOOT, x, e, 0.5, 0.002); add(box(0.36, 0.13, 0.008, 0.002), UPd, 0, 0, -0.004, n); }));

  // ---- internal gun (left side, above the intake) ----
  {
    const gp = onSkin(BODY, box(0.9, 0.2, 0.02, 0.006), UPd, 3.1, 6, 0.55, 0.003);
    add(box(0.14, 0.09, 0.02, 0.004), SOOT, 0.38, 0, 0.012, gp);
    for(let k=0;k<5;k++) add(box(0.05, 0.12, 0.02, 0), SOOT, 0.12 - k*0.1, 0, 0.012, gp);
  }

  // ---- nose: IRST, pitot probes, AoA vanes ----
  {
    const ib = onSkin(NOSE, box(0.3, 0.16, 0.06, 0.02), UPd, 5.85, 0, 0.32, 0.02);
    add(new THREE.SphereGeometry(0.075, 12, 8), GLASS, 0.05, 0, 0.06, ib);
    add(box(0.12, 0.13, 0.05, 0.01), UPd, -0.08, 0, 0.05, ib);
    [1, 6].forEach(e => {
      const pb = onSkin(NOSE, box(0.1, 0.06, 0.03, 0.01), STEEL, 6.85, e, e===1 ? 0.8 : 0.2, 0.01);
      const tb = add(cyl(0.011, 0.011, 0.38, 6), STEEL, 0.18, 0, 0.04, pb); tb.rotation.z = Math.PI/2;
      add(cyl(0.006, 0.011, 0.08, 6), CHR, 0.4, 0, 0.04, pb).rotation.z = -Math.PI/2;
      add(cyl(0.012, 0.025, 0.05, 6), STEEL, 0.02, 0, 0.03, pb).rotation.z = Math.PI/2;
    });
    [2, 5].forEach(e => {
      const vb = onSkin(NOSE, cyl(0.03, 0.03, 0.02, 8).rotateX(Math.PI/2), STEEL, 6.2, e, e===2 ? 0.25 : 0.75, 0.005);
      const vn = add(box(0.09, 0.012, 0.06, 0.003), STEEL, -0.03, 0, 0.035, vb);
    });
  }
  // formation-light strips
  [[NOSE, 5.75, 0.25],[BODY, -5.9, 0.2]].forEach(([T, x, t]) => [1, 6].forEach(e =>
    onSkin(T, box(0.32, 0.05, 0.015, 0.004), FORM, x, e, e===1 ? t : 1-t, 0.004)));

  // ---- chaff / flare dispensers under the rear fuselage ----
  [3, 4].forEach(e => {
    const d = onSkin(BODY, box(0.55, 0.28, 0.02, 0.005), LOd, -5.75, e, 0.55, 0.003);
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) add(box(0.1, 0.07, 0.014, 0), SOOT, -0.2 + i*0.133, -0.08 + j*0.08, 0.01, d);
  });

  // ---- wing details ----
  const wTop = (z, f) => { const w = wAt(z), c = w.le - w.te; return { x: w.le - f*c, y: w.y + w.t*(0.5 - 0.24*Math.max(0, f-0.28)), c, w }; };
  const wBot = (z, f) => { const w = wAt(z), c = w.le - w.te; return { x: w.le - f*c, y: w.y - w.t*(0.5 - 0.24*Math.max(0, f-0.28)), c, w }; };
  function wingPanel(sd, z, f, len, wid, top, mat, nf=8){
    const P = top ? wTop(z, f) : wBot(z, f);
    const pl = add(box(len, 0.016, wid, 0.005), mat, P.x, P.y + (top ? 0.004 : -0.004), sd*z);
    pl.rotation.x = sd*ANH;
    const fx = len/2 - 0.04, fz = wid/2 - 0.04, yy = top ? 0.009 : -0.009;
    const FGy = FGv;
    const fm = (mat===LO||mat===LOd) ? FSTL : FSTU;
    [[fx,fz],[-fx,fz],[fx,-fz],[-fx,-fz],[0,fz],[0,-fz],[fx,0],[-fx,0]].slice(0,nf).forEach(([a,b]) => add(FGy, fm, a, yy, b, pl));
    return pl;
  }
  const FGv = cyl(0.017, 0.017, 0.02, 6);
  [1,-1].forEach(sd => {
    // upper / lower access panels
    [[2.0,0.36],[2.0,0.56],[2.75,0.33],[2.75,0.53],[3.5,0.36],[3.5,0.56],[4.25,0.4],[4.9,0.42]].forEach(([z,f], k) => {
      wingPanel(sd, z, f, z > 4 ? 0.4 : 0.55, 0.4, true, k%2 ? UPd : UPl, z > 4 ? 4 : 8);
    });
    [[2.1,0.35],[2.1,0.55],[3.3,0.34],[3.3,0.55],[3.9,0.45],[4.7,0.45],[1.75,0.45],[2.6,0.62]].forEach(([z,f], k) => {
      wingPanel(sd, z, f, 0.5, 0.38, false, k%2 ? LOd : LO, z > 4 ? 4 : 8);
    });
    // hinge lines (flaperon/aileron, LE flap) on top
    [[1.9, 3.55],[3.62, 5.3]].forEach(([z0,z1]) => {
      const zm = (z0+z1)/2, a = wTop(z0, 0.79), b = wTop(z1, 0.79);
      const hl = add(box(0.03, 0.012, z1 - z0, 0), SEAM, (a.x+b.x)/2, (a.y+b.y)/2 + 0.002, sd*zm);
      hl.rotation.order = 'YXZ'; hl.rotation.y = sd*Math.atan2(b.x - a.x, -(z1 - z0)) * -1; hl.rotation.x = sd*ANH;
      // static dischargers on the trailing edge
      for(let k=0;k<3;k++){ const z = z0 + (k+0.5)*(z1-z0)/3, w = wAt(z);
        const sdc = add(cyl(0.008, 0.008, 0.16, 5), STEEL, w.te - 0.06, w.y, sd*z); sdc.rotation.z = Math.PI/2; }
    });
    [[1.6, 3.8],[3.8, 5.45]].forEach(([z0,z1]) => {
      const zm = (z0+z1)/2, a = wTop(z0, 0.13), b = wTop(z1, 0.13);
      const hl = add(box(0.03, 0.012, z1 - z0, 0), SEAM, (a.x+b.x)/2, (a.y+b.y)/2 + 0.002, sd*zm);
      hl.rotation.order = 'YXZ'; hl.rotation.y = -sd*Math.atan2(b.x - a.x, -(z1 - z0)); hl.rotation.x = sd*ANH;
    });
    // wingtip: nav light, formation strip, dischargers, RAM edge
    const tw = wAt(W.zt - 0.02);
    const nl = add(box(0.16, 0.05, 0.05, 0.015), sd > 0 ? GRN : RED, tw.le - 0.12, tw.y, sd*(W.zt + 0.015));
    add(box(0.3, 0.02, 0.045, 0.006), FORM, tw.le - 0.55, tw.y + tw.t*0.3, sd*(W.zt + 0.012));
    [0, 1].forEach(k => { const sdc = add(cyl(0.008, 0.008, 0.16, 5), STEEL, tw.te - 0.05, tw.y, sd*(W.zt - 0.08 - k*0.25)); sdc.rotation.z = Math.PI/2; });
    // fuel vent + small underwing probe
    const fv = wBot(4.95, 0.75); add(cyl(0.012, 0.012, 0.1, 6), STEEL, fv.x, fv.y - 0.04, sd*4.95);
  });

  // ---- tailplane details ----
  [1,-1].forEach(sd => {
    for(let k=0;k<3;k++){
      const z = 1.6 + k*0.55, f = (z-HT.zr)/(HT.zt-HT.zr), te = HT.tr + (HT.tt-HT.tr)*f, le = HT.lr + (HT.lt-HT.lr)*f, c = le - te;
      const th = HT.thr + (HT.tht-HT.thr)*f, y = HT.y - 0.03*f;
      const sdc = add(cyl(0.008, 0.008, 0.15, 5), STEEL, te - 0.05, y, sd*z); sdc.rotation.z = Math.PI/2;
      const p = add(box(0.42, 0.014, 0.32, 0.004), k%2 ? UPd : UPl, le - 0.45*c, y + th*0.46, sd*z);
      [[0.17,0.12],[-0.17,0.12],[0.17,-0.12],[-0.17,-0.12]].forEach(([a,b]) => add(FGv, SEAM, a, 0.008, b, p));
      const q = add(box(0.42, 0.014, 0.32, 0.004), LOd, le - 0.45*c, y - th*0.46, sd*z);
      [[0.17,0.12],[-0.17,0.12],[0.17,-0.12],[-0.17,-0.12]].forEach(([a,b]) => add(FGv, SEAM, a, -0.008, b, q));
    }
    const tipz = HT.zt, tte = HT.tt;
    add(box(0.25, 0.03, 0.04, 0.008), FORM, HT.lt - 0.5, HT.y - 0.03 + 0.02, sd*(tipz - 0.04));
    // pivot fairing on the boom
    const pf = add(box(0.7, 0.18, 0.14, 0.04), UP, -6.25, 2.16, sd*1.2);
  });

  // ---- fin details: rudder hinge lines, dischargers, tip light, ECM fairing, panels ----
  fins.forEach(({g, sd}) => {
    [-1,1].forEach(face => {
      for(let k=0;k<4;k++){                               // rudder hinge seam (segmented following the taper)
        const h0 = 0.08 + k*0.38, f = finAt(h0 + 0.19), c = f.le - f.te;
        add(box(0.025, 0.38, 0.012, 0), SEAM, f.te + 0.26*c, h0 + 0.19, face*(f.t*0.42*0.95 + 0.003), g);
      }
      const fr = finAt(1.62), cr = fr.le - fr.te;
      add(box(0.27*cr, 0.022, 0.012, 0), SEAM, fr.te + 0.135*cr, 1.62, face*(fr.t*0.3 + 0.004), g);
      [0.6, 2.0].forEach((h, k) => {                       // access panels
        const f = finAt(h), c = f.le - f.te;
        const p = add(box(0.38, 0.26, 0.016, 0.004), k ? UPd : UPl, f.le - 0.42*c, h, face*(f.t*0.47 + 0.003), g);
        [[0.15,0.09],[-0.15,0.09],[0.15,-0.09],[-0.15,-0.09],[0,0.09],[0,-0.09]].forEach(([a,b]) => add(FG, SEAM, a, b, face*0.009, p));
      });
      add(box(0.3, 0.05, 0.014, 0.004), FORM, finAt(2.15).le - 0.55, 2.15, face*(finAt(2.15).t*0.47 + 0.004), g);
    });
    for(let k=0;k<3;k++){ const h = 0.5 + k*0.6, f = finAt(h);
      const sdc = add(cyl(0.008, 0.008, 0.16, 5), STEEL, f.te - 0.05, h, 0, g); sdc.rotation.z = Math.PI/2; }
    const tip = finAt(FIN.h);
    add(box(0.45, 0.07, tip.t*0.9, 0.015), RAM, tip.le - 0.3, FIN.h + 0.01, 0, g);          // tip cap
    add(box(0.14, 0.05, 0.05, 0.012), LAMP, tip.te + 0.12, FIN.h - 0.05, 0, g);             // tail light
    add(cyl(0.05, 0.05, 0.42, 8), RAM, tip.te + 0.05, FIN.h - 0.25, 0, g).rotation.z = Math.PI/2;  // ECM / RWR fairing
    // fin root fairing
    const rf = finAt(0), cr = rf.le - rf.te;
    add(box(cr*0.95, 0.08, rf.t*1.3, 0.03), UP, rf.le - cr*0.5, -0.02, 0, g);
  });

  // ---- fastener rows along the body chines and the wing-root junction ----
  for(let x = 3.9; x > -6.2; x -= 0.24) [1, 6].forEach(e => onSkin(BODY, FG, FSTU, x, e, e===1 ? 0.93 : 0.07, 0.006));
  for(let x = 3.9; x > -6.2; x -= 0.3) [2, 5].forEach(e => onSkin(BODY, FG, FSTL, x, e, e===2 ? 0.95 : 0.05, 0.006));
  for(let x = 7.2; x > 4.7; x -= 0.24) [2, 5].forEach(e => onSkin(NOSE, FG, FSTL, x, e, e===2 ? 0.06 : 0.94, 0.006));
  // fastener rows behind the leading-edge flaps
  [1,-1].forEach(sd => {
    for(let z = 1.85; z < 5.4; z += 0.2){ const P = wTop(z, 0.16);
      const f = add(FGv, FSTU, P.x, P.y + 0.006, sd*z); f.rotation.x = sd*ANH; }
  });
  // intake bypass / auxiliary doors on the outer trunk faces
  [1,-1].forEach(sd => [3.55, 3.05].forEach(x => {
    const e = sd > 0 ? 2 : 5;
    const d = onSkin(BODY, box(0.34, 0.2, 0.02, 0.005), LOd, x, e, sd > 0 ? 0.2 : 0.8, 0.003);
    add(box(0.26, 0.04, 0.02, 0), SOOT, 0, 0.05, 0.01, d); add(box(0.26, 0.04, 0.02, 0), SOOT, 0, -0.03, 0.01, d);
  }));
  // kick-in boarding step + hand hold below the cockpit (left side)
  { const st = onSkin(NOSE, box(0.22, 0.14, 0.02, 0.005), SOOT, 3.9, 5, 0.5, 0.001);
    add(box(0.18, 0.025, 0.03, 0), STEEL, 0, 0.04, 0.012, st);
    const hh = onSkin(NOSE, box(0.18, 0.08, 0.02, 0.005), SOOT, 3.3, 6, 0.6, 0.001); }
  // canopy external release handle (yellow/black) and canopy hinge fairing
  { const ch = onSkin(NOSE, box(0.16, 0.08, 0.02, 0.004), YEL, 5.15, 6, 0.4, 0.003); add(box(0.1, 0.03, 0.015, 0), SOOT, 0, 0, 0.01, ch); }
  add(box(0.25, 0.12, 0.3, 0.03), UPd, 2.85, 2.92, 0);
  // fairing strips either side of each semi-recessed Meteor
  [[1.35],[-2.45]].forEach(([x]) => [1,-1].forEach(sd => [-1,1].forEach(o => {
    add(box(3.0, 0.03, 0.04, 0.008), LOd, x, 1.42, sd*0.5 + o*0.12);
  })));
  // ejector release units at the Meteor stations
  [[1.35],[-2.45]].forEach(([x]) => [1,-1].forEach(sd => [-0.6, 0.6].forEach(o => add(box(0.12, 0.05, 0.08, 0.01), STEEL, x + o, 1.43, sd*0.5))));
  // pylon detail: access plates, sway-brace pads, umbilical
  pylons.forEach(pg => {
    const kids = pg.children.slice();
    const rail = kids[1];
    add(box(0.3, 0.04, 0.11, 0.008), STEEL, rail.position.x + 0.45, rail.position.y + 0.04, 0, pg);
    add(cyl(0.015, 0.015, 0.2, 6), DARK, rail.position.x - 0.3, rail.position.y + 0.02, 0.055, pg).rotation.z = Math.PI/2;
    [-0.3, 0.2].forEach(dx => add(box(0.22, 0.12, 0.012, 0.003), LO, rail.position.x + dx, rail.position.y + 0.15, 0.052, pg));
    [-0.3, 0.2].forEach(dx => add(box(0.22, 0.12, 0.012, 0.003), LO, rail.position.x + dx, rail.position.y + 0.15, -0.052, pg));
  });
  // underside engine access doors with saw-tooth edges
  [-3.4].forEach(x => [3, 4].forEach(e => {
    const d = onSkin(BODY, box(0.7, 0.34, 0.02, 0.006), LOd, x, e, e===3 ? 0.2 : 0.8, 0.003);
    for(let k=0;k<3;k++) [-1,1].forEach(s => { const tt = add(box(0.1, 0.1, 0.02, 0.003), LOd, s*0.35, -0.1 + k*0.1, 0, d); tt.rotation.z = Math.PI/4; });
  }));
  // ---- ground equipment: wheel chocks with rope ----
  [[5.22, 0, 0.28],[-0.92, 1.46, 0.38],[-0.92, -1.46, 0.38]].forEach(([x, z, r]) => {
    [-1,1].forEach(s => { const c = add(box(0.18, 0.14, 0.32, 0.03), YEL, x + s*(r*0.72 + 0.06), 0.07, z); c.rotation.z = -s*0.35; });
    const rope = add(box(r*1.6 + 0.3, 0.025, 0.03, 0), M(0xd9d2b8), x, 0.0125, z + (z >= 0 ? 0.17 : -0.17));
  });
  // remove-before-flight streamers on the gear pins
  [[5.32, 1.25, 0.08],[-0.88, 1.2, 1.36],[-0.88, 1.2, -1.36]].forEach(([x,y,z]) => {
    add(box(0.03, 0.03, 0.06, 0), STEEL, x, y, z);
    add(box(0.02, 0.32, 0.06, 0), RED, x + 0.02, y - 0.17, z);
  });
  K.__kf = {loft, fsec, surf, onSkin, NOSE, BODY, wAt, W, HT, FIN, fins, finAt, foil, ANH};
}});
