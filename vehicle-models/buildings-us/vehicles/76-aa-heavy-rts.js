registerVehicle({ id:'aa-heavy-rts', name:'Heavy AA encampment (standalone)', nation:'United States', role:'Fixed 120 mm anti-aircraft gun position', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const V3 = THREE.Vector3, PI = Math.PI, R2 = Math.SQRT2;
  let seed = 9127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const jit = a => (rnd() - 0.5) * 2 * a;

  // ---------------- materials ----------------
  const padM   = paint(0x7d7a73);
  const conc   = paint(0x9f9b91);
  const concL  = paint(0xaeaa9f);
  const concD  = paint(0x8a867e);
  const seamM  = M(0x77736b);
  const deckM  = paint(0x8e8b83);
  const od     = paint(0x4b5534), odD = paint(0x3a4229), odL = paint(0x5e6843);
  const doorM  = paint(0x535b40);
  const bagA = paint(0x9c8d62), bagB = paint(0x8f8358), bagC = paint(0xa59870);
  const radome = M(0xc9ccc3, {side:THREE.DoubleSide});
  const dishM  = paint(0xb9bcb2, {side:THREE.DoubleSide});
  const rail   = M(0x5a5f57, {roughness:0.6, metalness:0.2});
  const black = mats.dark, steel = mats.steel, brass = mats.brass;

  // ---------------- helpers ----------------
  function beam(a, b, r, mat, seg = 6, parent){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  function bar(a, b, w, h, mat, parent){       // box spanning a..b (long axis = X of the box)
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(L, h, w), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(1,0,0), d.normalize());
    return m;
  }
  const rx = (m, a) => (m.rotation.x = a, m), ry = (m, a) => (m.rotation.y = a, m), rz = (m, a) => (m.rotation.z = a, m);
  const bagMats = [bagA, bagB, bagC];
  function bag(x, y, z, a, parent){
    const m = add(box(0.54 + jit(0.03), 0.16, 0.32 + jit(0.02), 0.06), bagMats[(rnd()*3)|0], x, y + 0.08, z, parent);
    m.rotation.y = a + jit(0.05); m.rotation.z = jit(0.03);
    return m;
  }
  // octagon (plan) with half-width w and corner chamfer c; offset() grows/shrinks it evenly
  const oct = (w, c) => [[w,-w+c],[w,w-c],[w-c,w],[-w+c,w],[-w,w-c],[-w,-w+c],[-w+c,-w],[w-c,-w]];
  const offC = (c, t) => c - t*(2 - R2);       // chamfer of an octagon shrunk by t
  function faces(w, c){
    const P = oct(w, c);
    return P.map((a, i) => {
      const b = P[(i+1) % 8], dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx, dz);
      let nx = dz/len, nz = -dx/len; const cx = (a[0]+b[0])/2, cz = (a[1]+b[1])/2;
      if(nx*cx + nz*cz < 0){ nx = -nx; nz = -nz; }
      return {a, b, cx, cz, len, nx, nz, flat: Math.abs(nx) > 0.99 || Math.abs(nz) > 0.99};
    });
  }
  // group on a face: local +X = outward normal (or inward if inv), local Z runs along the face
  function onFace(f, off, y, inv){
    const nx = inv ? -f.nx : f.nx, nz = inv ? -f.nz : f.nz;
    const g = group(f.cx + f.nx*off, y, f.cz + f.nz*off); g.rotation.y = -Math.atan2(nz, nx);
    return g;
  }
  // ring of trapezoid segments between two concentric octagons (mitred corners); skip(i) returns [t0,t1] gaps
  function ring(wo, co, t, y0, y1, mat, gap){
    const O = oct(wo, co), I = oct(wo - t, offC(co, t));
    const L = (p, q, s) => [p[0] + (q[0]-p[0])*s, p[1] + (q[1]-p[1])*s];
    for(let i = 0; i < 8; i++){
      const j = (i+1) % 8;
      const spans = (gap && gap.face === i) ? [[0, gap.s0], [gap.s1, 1]] : [[0, 1]];
      spans.forEach(([s0, s1]) => {
        plate([L(O[i], O[j], s0), L(O[i], O[j], s1), L(I[i], I[j], s1), L(I[i], I[j], s0)], y0, y1, mat, undefined, 0.03);
      });
    }
  }

  // ---------------- dimensions ----------------
  const W = 8.0, CH = 2.4, PIL = 2.8, BAY = 4.2;          // main block half-width and corner chamfer
  const D = 8.4, MID = 4.9;          // gun deck level, string course
  const PW = W + 0.12, PT = 0.6, PH = 1.3;   // parapet outer half-width, thickness, height
  const FB = faces(W, CH);          // block faces
  // stair gap in the parapet on the -X face (face index 4 runs from (-W, W-c) to (-W, -W+c))
  const gz0 = -0.15, gz1 = 1.15;
  const gapS = z => (PW - CH*1 - z) / (2*(PW - CH));   // param along face 4 of the parapet octagon

  // ---------------- pad and plinth ----------------
  // octagonal slab whose OUTER faces land exactly on half-width w (plate() bevels grow the outline)
  const oplate = (w, c, y0, y1, mat, bev = 0.05) => plate(oct(w - bev, c - bev*(2 - R2)), y0, y1, mat, undefined, bev);
  const grow = t => CH + t*(2 - R2);
  add(box(20, 0.15, 20, 0.04), padM, 0, 0.075, 0).name = 'pad';
  [-1, 1].forEach(s => { add(new THREE.BoxGeometry(19.6, 0.012, 0.05), seamM, 0, 0.152, s*9.3); add(new THREE.BoxGeometry(0.05, 0.012, 19.6), seamM, s*9.3, 0.152, 0); });
  oplate(W + 0.6, grow(0.6), 0.15, 0.6, concD);
  oplate(W + 0.3, grow(0.3), 0.6, 1.05, concD);
  faces(W + 0.3, grow(0.3)).forEach(f => { const n = Math.max(1, Math.round(f.len / 2.5)); for(let i = 1; i < n; i++) add(new THREE.BoxGeometry(0.03, 0.4, 0.05), seamM, 0.0, 0.83, -f.len/2 + i*f.len/n, onFace(f, 0, 0)); });
  faces(W + 0.6, grow(0.6)).forEach(f => { const n = Math.max(1, Math.round(f.len / 2.5)); for(let i = 1; i < n; i++) add(new THREE.BoxGeometry(0.03, 0.4, 0.05), seamM, 0.0, 0.38, -f.len/2 + i*f.len/n + 0.6, onFace(f, 0, 0)); });
  oplate(W, CH, 0.15, D - 0.6, conc, 0.06);
  // string course half-way up
  oplate(W + 0.12, grow(0.12), MID - 0.15, MID + 0.15, concL, 0.04);
  // cornice under the parapet and the deck slab
  oplate(W + 0.26, grow(0.26), D - 0.62, D - 0.05, concL);
  oplate(W + 0.05, grow(0.05), D - 0.62, D, conc, 0.04);
  oplate(W - 0.45, grow(-0.45), D - 0.05, D + 0.03, deckM, 0.02);
  // drainage channel round the plinth foot, with grates
  ring(W + 0.95, grow(0.95), 0.32, 0.15, 0.19, seamM);
  // parapet with coping, open over the stair head
  const pc = grow(0.12);
  const gp = {face: 4, s0: (PW - pc - gz1) / (2*(PW - pc)), s1: (PW - pc - gz0) / (2*(PW - pc))};
  ring(PW, pc, PT, D, D + PH, conc, gp);
  ring(PW + 0.08, pc + 0.08*(2-R2), PT + 0.16, D + PH, D + PH + 0.12, concL, gp);
  // drain grates in the plinth channel
  faces(W + 0.79, grow(0.79)).forEach(f => {
    const n = Math.max(1, Math.floor(f.len / 1.6));
    for(let i = 0; i < n; i++){ const g = onFace(f, 0, 0.19);
      const z = -((n-1)*1.6)/2 + i*1.6;
      add(new THREE.BoxGeometry(0.26, 0.02, 0.5), steel, 0, 0.0, z, g);
      [-0.15, 0, 0.15].forEach(dz => add(new THREE.BoxGeometry(0.22, 0.012, 0.03), black, 0, 0.012, z + dz, g)); }
  });
  // parapet outer face: expansion joints and weep holes
  faces(PW + 0.03, pc + 0.03*(2-R2)).forEach((f, fi) => {
    if(f.flat) [-PIL, PIL].forEach(z => { add(new THREE.BoxGeometry(0.03, PH - 0.12, 0.05), seamM, 0.0, D + PH/2, z, onFace(f, 0, 0)); });
    const n = Math.max(2, Math.floor(f.len / 1.25));
    for(let i = 0; i < n; i++){ const z = -((n-1)*1.25)/2 + i*1.25;
      if(fi === 4 && z > -1.5 && z < 0.4) continue;
      rz(add(cyl(0.05, 0.05, 0.06, 6), black, 0.0, D + 0.22, z, onFace(f, 0, 0)), PI/2); }
    const m = Math.max(2, Math.floor((f.len - 0.6) / 0.95));
    for(let i = 0; i < m; i++){ const z = -((m-1)*0.95)/2 + i*0.95;
      if(fi === 4 && z > -1.5 && z < 0.4) continue; if(f.flat && Math.abs(Math.abs(z) - PIL) < 0.2) continue;
      rz(add(cyl(0.045, 0.045, 0.04, 6), seamM, -0.01, D + 0.8, z, onFace(f, 0, 0)), PI/2); }
  });

  // ---------------- block faces ----------------
  const LIFTS = [], TIES = [];
  for(let y = 1.85; y < D - 0.9; y += 1.2) if(Math.abs(y - MID) > 0.3) LIFTS.push(y);
  for(let y = 1.45; y < D - 0.9; y += 0.6) if(Math.abs(y - MID) > 0.35) TIES.push(y);
  const EMB = [4.0, 6.5];                     // embrasure rows
  FB.forEach((f, fi) => {
    LIFTS.forEach(y => add(new THREE.BoxGeometry(0.03, 0.05, f.len - 0.12), seamM, 0.005, 0, 0, onFace(f, 0, y)));
    // form-tie holes
    const nTie = Math.max(2, Math.floor((f.len - 0.6) / 0.95));
    TIES.forEach(y => {
      for(let i = 0; i < nTie; i++){
        const z = -((nTie-1)*0.95)/2 + i*0.95;
        if(f.flat && Math.abs(Math.abs(z) - PIL) < 0.45) continue;                          // pilasters
        if(fi === 0 && Math.abs(z) < 1.9 && y < 4.9) continue;                                // armoured door
        if((fi === 2 || fi === 6) && y < 3.2) continue;                                        // wall lockers
        if(f.flat && EMB.some(e => Math.abs(y - e) < 0.6) && (Math.abs(z) > PIL + 0.4 || Math.abs(z) < 1.0)) continue;
        if(f.flat && fi !== 2 && fi !== 6 && Math.abs(y - 2.35) < 0.5 && Math.abs(z) > PIL + 0.4) continue;  // louvres
        if(!f.flat && (Math.abs(z - 1.1) < 0.3 || ((Math.abs(y - 4.0) < 0.6 || Math.abs(y - 6.5) < 0.6) && z < 0.4))) continue;          // downpipe, slit
        rz(add(cyl(0.045, 0.045, 0.04, 6), seamM, 0.005, 0, z, onFace(f, 0, y)), PI/2);
      }
    });
    if(f.flat){
      // pilasters split each flat face into three bays
      [-PIL, PIL].forEach(z => {
        const g = onFace(f, 0, 0);
        add(box(0.5, D - 0.62 - 1.05, 0.55, 0.04), concL, 0.18, 1.05 + (D - 0.62 - 1.05)/2, z, g);
        add(box(0.62, 0.22, 0.67, 0.03), concL, 0.22, 1.16, z, g);
        add(box(0.6, 0.18, 0.65, 0.03), concL, 0.22, D - 0.72, z, g);
        for(let y = 1.9; y < D - 1.0; y += 0.9) if(Math.abs(y - MID) > 0.3) add(new THREE.BoxGeometry(0.02, 0.04, 0.5), seamM, 0.435, y, z, g);
      });
      // embrasures with raised steel shutters: two rows, upper row in every bay
      EMB.forEach((ey, row) => (row ? [-BAY, 0, BAY] : [-BAY, BAY]).forEach(z => {
        if(fi === 0 && row === 0 && z === 0) return;
        const g = onFace(f, 0, ey);
        add(box(0.16, 0.9, 1.5, 0.03), concL, 0.06, 0, z, g);                 // surround
        add(new THREE.BoxGeometry(0.04, 0.42, 1.0), black, 0.14, 0, z, g);    // slit
        add(box(0.06, 0.1, 1.2, 0.01), steel, 0.17, 0.27, z, g);             // shutter rail
        add(box(0.08, 0.2, 1.24, 0.02), doorM, 0.18, 0.4, z, g);              // raised shutter
        for(let k = 0; k < 5; k++) add(new THREE.BoxGeometry(0.03, 0.04, 0.04), steel, 0.225, 0.4, z - 0.5 + k*0.25, g);
        [-0.5, 0.5].forEach(dz => add(cyl(0.025, 0.025, 0.06, 6), steel, 0.24, 0.27, z + dz, g).rotation.z = PI/2);
        add(box(0.3, 0.08, 1.7, 0.02), concL, 0.14, -0.49, z, g);            // sill
        [-0.23, 0.23].forEach(y => add(new THREE.BoxGeometry(0.03, 0.05, 1.1), steel, 0.16, y, z, g));
        [-0.53, 0.53].forEach(dz => add(new THREE.BoxGeometry(0.03, 0.5, 0.05), steel, 0.16, 0, z + dz, g));
      }));
      // vent louvres low in the outer bays (not on the locker faces)
      if(fi !== 2 && fi !== 6) [-BAY, BAY].forEach(z => {
        const g = onFace(f, 0, 2.35);
        add(box(0.08, 0.7, 1.0, 0.02), steel, 0.04, 0, z, g);
        for(let i = 0; i < 5; i++) rz(add(new THREE.BoxGeometry(0.1, 0.03, 0.9), black, 0.09, -0.24 + i*0.12, z, g), 0.5);
      });
      // team band on the cornice: one segment per bay
      [-BAY - 0.15, 0, BAY + 0.15].forEach(z => add(new THREE.BoxGeometry(0.04, 0.32, z ? 2.2 : 4.9), team, 0.27, 0, z, onFace(f, 0, D - 0.33)));
      // wall lights under the cornice
      [-1.3, 1.3].forEach(z => { const g = onFace(f, 0, D - 1.05);
        add(box(0.14, 0.18, 0.18, 0.02), steel, 0.07, 0, z, g);
        add(box(0.3, 0.12, 0.34, 0.02), odD, 0.25, -0.06, z, g);
        add(new THREE.BoxGeometry(0.22, 0.02, 0.26), mats.lamp, 0.27, -0.125, z, g); });
    } else {
      // diagonal faces: drain scupper + downpipe off-centre, team band, slit
      const g = onFace(f, 0, 0), pz = 1.1;
      { const gl = onFace(f, 0, D - 1.05);
        add(box(0.14, 0.18, 0.18, 0.02), steel, 0.07, 0, -0.6, gl);
        add(box(0.3, 0.12, 0.34, 0.02), odD, 0.25, -0.06, -0.6, gl);
        add(new THREE.BoxGeometry(0.22, 0.02, 0.26), mats.lamp, 0.27, -0.125, -0.6, gl); }
      add(new THREE.BoxGeometry(0.04, 0.32, f.len - 0.5), team, 0.27, D - 0.33, 0, g);
      add(box(0.5, 0.14, 0.3, 0.02), concL, 0.4, D + 0.12, pz, g);             // scupper spout over the cornice
      add(box(0.24, 0.3, 0.24, 0.02), steel, 0.52, D - 0.06, pz, g);           // hopper
      add(cyl(0.09, 0.09, D - 1.25, 8), steel, 0.52, 1.05 + (D - 1.25)/2 - 0.05, pz, g);   // downpipe
      for(let y = 1.6; y < D - 0.8; y += 1.3) add(new THREE.BoxGeometry(0.42, 0.06, 0.12), steel, 0.32, y, pz, g);
      add(box(0.36, 0.1, 0.36, 0.02), steel, 0.55, 1.1, pz, g);               // shoe on the plinth
      [4.0, 6.5].forEach(ey => {
        add(box(0.16, 0.9, 1.2, 0.03), concL, 0.06, ey, -0.45, g);
        add(new THREE.BoxGeometry(0.04, 0.42, 0.8), black, 0.14, ey, -0.45, g);
        add(box(0.08, 0.2, 1.0, 0.02), doorM, 0.18, ey + 0.4, -0.45, g);
        add(box(0.3, 0.08, 1.4, 0.02), concL, 0.14, ey - 0.49, -0.45, g);
      });
    }
  });
  // quoins up every corner of the block
  oct(W, CH).forEach((p, i) => {
    const fa = FB[(i + 7) % 8], fb = FB[i];
    const bx = fa.nx + fb.nx, bz = fa.nz + fb.nz, a = -Math.atan2(bz, bx);
    let k = 0;
    for(let y = 1.35; y < D - 0.9; y += 0.6, k++){
      if(Math.abs(y - MID) < 0.3) continue;
      const q = add(box(k % 2 ? 0.34 : 0.5, 0.5, k % 2 ? 0.34 : 0.5, 0.03), concL, p[0], y, p[1]); q.rotation.y = a + PI/4 * (0);
    }
  });

  // ---------------- armoured door (front, +X) ----------------
  { const g = onFace(FB[0], 0, 0);
    add(box(0.5, 3.3, 3.2, 0.05), concL, 0.25, 1.05 + 1.65, 0, g);           // projecting door surround
    add(box(1.3, 0.3, 3.6, 0.05), concL, 0.55, 4.4, 0, g);                   // blast hood
    [-1, 1].forEach(s => add(box(1.0, 0.7, 0.25, 0.03), concL, 0.65, 4.05, s*1.6, g));  // hood cheeks
    add(new THREE.BoxGeometry(0.06, 2.5, 1.9), black, 0.48, 1.05 + 1.25, 0, g);           // opening
    add(box(0.12, 2.35, 1.7, 0.02), doorM, 0.54, 1.05 + 1.2, 0, g);                       // steel door leaf
    for(let r = 0; r < 4; r++) for(let k = 0; k < 6; k++)                                  // rivet rows
      add(new THREE.BoxGeometry(0.03, 0.05, 0.05), steel, 0.61, 1.25 + k*0.39, -0.72 + r*0.48, g);
    [0.55, 1.6, 2.65].forEach(y => add(box(0.1, 0.2, 0.14, 0.02), steel, 0.6, 1.05 + y - 0.1 + 0.1, -0.88, g));   // hinges
    [0.9, 2.0].forEach(y => add(box(0.05, 0.08, 1.5, 0.01), steel, 0.62, 1.05 + y, 0, g));     // straps
    add(new THREE.TorusGeometry(0.17, 0.03, 4, 10), steel, 0.66, 2.2, 0.45, g).rotation.y = PI/2;  // handwheel
    add(cyl(0.04, 0.04, 0.1, 6), steel, 0.63, 2.2, 0.45, g).rotation.z = PI/2;
    [0, PI/2].forEach(t => add(new THREE.BoxGeometry(0.03, 0.3, 0.03), steel, 0.66, 2.2, 0.45, g).rotation.x = t);
    add(new THREE.BoxGeometry(0.03, 0.06, 0.4), black, 0.61, 2.95, 0, g);                 // vision slot
    add(box(0.9, 0.12, 2.4, 0.02), concL, 0.65, 1.11, 0, g);                              // threshold step
    add(box(0.16, 0.16, 0.2, 0.02), mats.lamp, 0.9, 4.18, 0, g);                          // door lamp
    [-1.3, 1.3].forEach(z => add(box(0.12, 0.7, 0.2, 0.02), steel, 0.55, 3.9, z, g));    // hood brackets
  }

  // ---------------- ammunition lockers built into the side walls (±Z) ----------------
  [2, 6].forEach(fi => {
    const f = FB[fi];
    [-BAY, 0, BAY].forEach(z => {
      const g = onFace(f, 0, 1.05);
      add(box(0.24, 1.9, 1.9, 0.04), concL, 0.1, 0.95, z, g);              // surround
      add(new THREE.BoxGeometry(0.04, 1.6, 1.6), black, 0.2, 0.92, z, g);   // recess
      [-1, 1].forEach(s => {
        add(box(0.07, 1.5, 0.74, 0.015), doorM, 0.24, 0.92, z + s*0.39, g);
        [0.4, 1.4].forEach(y => add(box(0.06, 0.12, 0.08, 0.01), steel, 0.27, y, z + s*0.74, g));   // hinges
        add(new THREE.BoxGeometry(0.04, 0.18, 0.04), steel, 0.3, 0.95, z + s*0.06, g);              // handle
        for(let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.03, 0.04, 0.04), steel, 0.28, 0.32 + k*0.4, z + s*0.7, g);
        add(new THREE.BoxGeometry(0.03, 0.04, 0.6), steel, 0.28, 0.25, z + s*0.39, g);
        add(new THREE.BoxGeometry(0.03, 0.04, 0.6), steel, 0.28, 1.6, z + s*0.39, g);
      });
      add(new THREE.BoxGeometry(0.03, 0.18, 0.2), mats.red, 0.28, 1.45, z, g);                       // hazard tag
      [-1, 1].forEach(s2 => { for(let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.03, 0.03, 0.45), black, 0.28, 1.0 + i*0.08, z + s2*0.39, g); });
      for(let i = 0; i < 4; i++){ add(new THREE.BoxGeometry(0.03, 0.05, 0.05), steel, 0.23, 0.12 + i*0.55, z - 0.88, g); add(new THREE.BoxGeometry(0.03, 0.05, 0.05), steel, 0.23, 0.12 + i*0.55, z + 0.88, g); }
      for(let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.03, 0.03, 0.5), black, 0.28, 0.6 + i*0.12, z + (i%2 ? 0.39 : -0.39), g); // vents
    });
    // rung ladder up the side between lockers is not needed; add conduit along the wall instead
    const g = onFace(f, 0, 0);
    add(box(0.12, 0.12, 10.4, 0.02), steel, 0.08, 3.35, 0, g);
    [-4.4, -1.9, 1.9, 4.4].forEach(z => add(new THREE.BoxGeometry(0.1, 0.2, 0.06), steel, 0.05, 3.35, z, g));
  });

  // ---------------- external stair with landings (rear, -X) ----------------
  const XI = -W - 0.52, XO = -W - 1.42, LW = 0.9;        // inner and outer lane centres
  const Y0 = 0.15, Y1 = Y0 + (D - Y0)/3, Y2 = Y0 + 2*(D - Y0)/3;
  const ZA = 1.15, ZB = 4.25;                   // flights run between these
  function flight(x, zs, ys, ze, ye){
    const n = 14;
    for(let i = 1; i < n; i++){
      const t = i / n, z = zs + (ze - zs)*t, y = ys + (ye - ys)*t;
      add(box(LW - 0.08, 0.05, 0.3, 0.01), steel, x, y - 0.025, z);
      add(new THREE.BoxGeometry(LW - 0.1, 0.02, 0.05), mats.brass, x, y + 0.005, z + Math.sign(ze - zs)*0.12);  // nosing
    }
    [-1, 1].forEach(s => bar([x + s*LW/2, ys - 0.12, zs], [x + s*LW/2, ye - 0.12, ze], 0.06, 0.26, odD));
  }
  function landing(x0, x1, z0, z1, y){
    add(box(x1 - x0, 0.12, z1 - z0, 0.02), steel, (x0+x1)/2, y - 0.06, (z0+z1)/2);
    add(box(x1 - x0, 0.16, 0.08, 0.02), odD, (x0+x1)/2, y - 0.16, z0 + 0.04);
    add(box(x1 - x0, 0.16, 0.08, 0.02), odD, (x0+x1)/2, y - 0.16, z1 - 0.04);
    for(let i = 1; i < 6; i++) add(new THREE.BoxGeometry(0.02, 0.012, z1 - z0 - 0.1), black, x0 + (x1 - x0)*i/6, y + 0.002, (z0+z1)/2);
  }
  const XE = XO - LW/2, XW = -W;                // outer edge and wall face
  flight(XO, ZB, Y0, ZA, Y1);
  flight(XI, ZA, Y1, ZB, Y2);
  flight(XO, ZB, Y2, ZA, D);
  landing(XE, XW, ZA - 1.3, ZA, Y1);
  landing(XE, XW, ZB, ZB + 1.3, Y2);
  landing(XE, XW + 0.02, ZA - 1.3, ZA, D);
  add(box(0.5, 0.12, ZB + 0.15 - (ZB - 0.15), 0.01), steel, XO, Y0 + 0.02, ZB + 0.15);   // foot plate
  // columns down to the pad
  [[XE + 0.06, ZA - 1.24], [XE + 0.06, ZA - 0.06], [XE + 0.06, ZB + 0.06], [XE + 0.06, ZB + 1.24]].forEach(([x, z]) => {
    const top = (z < ZA + 0.5) ? D - 0.1 : Y2 - 0.1;
    add(box(0.14, top - 0.15, 0.14, 0.02), odD, x, 0.15 + (top - 0.15)/2, z);
    add(box(0.32, 0.06, 0.32, 0.01), steel, x, 0.18, z);
  });
  // wall brackets carrying the landings
  [[ZA - 1.24, Y1], [ZA - 0.06, Y1], [ZB + 0.06, Y2], [ZB + 1.24, Y2], [ZA - 1.24, D], [ZA - 0.06, D]].forEach(([z, y]) => {
    add(box(0.5, 0.3, 0.12, 0.02), steel, XW - 0.25, y - 0.3, z);
    beam([XW + 0.02, y - 1.1, z], [XW - 0.62, y - 0.2, z], 0.035, steel, 5);
    add(box(0.06, 0.3, 0.2, 0.01), steel, XW - 0.01, y - 1.1, z);
  });
  // handrails
  const postH = 1.0;
  function railRun(pts){        // pts: [x, yFloor, z]; posts at each point, top + mid rails between
    pts.forEach(([x, y, z]) => add(cyl(0.025, 0.025, postH, 5), rail, x, y + postH/2, z));
    for(let i = 0; i + 1 < pts.length; i++){
      const [a, b] = [pts[i], pts[i+1]];
      [postH, postH*0.5].forEach(h => beam([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.02, rail, 5));
    }
  }
  const fl = (zs, ys, ze, ye, k) => Array.from({length: k + 1}, (_, i) => [zs + (ze - zs)*i/k, ys + (ye - ys)*i/k]);
  const xr = XE + 0.05;
  railRun(fl(ZB, Y0, ZA, Y1, 5).map(([z, y]) => [xr, y, z]));
  railRun([[xr, Y1, ZA], [xr, Y1, ZA - 1.25], [XW - 0.1, Y1, ZA - 1.25]]);
  railRun(fl(ZA, Y1, ZB, Y2, 5).map(([z, y]) => [XO + LW/2, y, z]));
  railRun([[xr, Y2, ZB], [xr, Y2, ZB + 1.25], [XW - 0.1, Y2, ZB + 1.25]]);
  railRun(fl(ZB, Y2, ZA, D, 5).map(([z, y]) => [xr, y, z]));
  railRun([[xr, D, ZA], [xr, D, ZA - 1.25], [XW - 0.1, D, ZA - 1.25]]);
  railRun(fl(ZA, Y1, ZB, Y2, 5).map(([z, y]) => [XW - 0.06, y, z]));        // wall-side rail of flight 2
  // steel gate leaves folded back against the parapet at the stair head
  [gz0 - 0.02, gz1 + 0.02].forEach((z, i) => {
    const s = i ? 1 : -1;
    add(box(0.9, 1.1, 0.06, 0.01), doorM, -W + 0.1 + 0.45, D + 0.6, z + s*0.03);
    [0.3, 0.9].forEach(y => add(new THREE.BoxGeometry(0.1, 0.12, 0.12), steel, -W + 0.12, D + y, z + s*0.06));
  });

  // ---------------- parapet: inner face lockers, sandbag capping, lights ----------------
  const FP = faces(PW - PT, offC(pc, PT));
  FP.forEach((f, fi) => {
    const zs = f.flat ? [-3.4, -1.15, 1.15, 3.4] : [0];
    zs.forEach(z => {
      if(fi === 4 && Math.abs(z - 0.5) < 1.1) return;     // stair head opening
      if(fi === 5) return;                                 // radar pedestal corner
      const g = onFace(f, 0, D, true);
      add(box(0.12, 1.0, 1.5, 0.02), concL, 0.03, 0.55, z, g);
      add(new THREE.BoxGeometry(0.03, 0.82, 1.3), black, 0.08, 0.55, z, g);
      [-1, 1].forEach(s => {
        add(box(0.05, 0.76, 0.62, 0.01), od, 0.1, 0.55, z + s*0.33, g);
        add(new THREE.BoxGeometry(0.03, 0.12, 0.03), steel, 0.13, 0.55, z + s*0.06, g);
        [0.3, 0.8].forEach(y => add(new THREE.BoxGeometry(0.04, 0.08, 0.05), steel, 0.12, y, z + s*0.62, g));
        [0.25, 0.55, 0.85].forEach(y => add(new THREE.BoxGeometry(0.03, 0.035, 0.035), steel, 0.125, y, z + s*0.12, g));
        add(new THREE.BoxGeometry(0.03, 0.03, 0.5), steel, 0.125, 0.3, z + s*0.36, g);
      });
      add(new THREE.BoxGeometry(0.02, 0.06, 0.5), mats.lamp, 0.13, 0.85, z - 0.33, g);
    });
    // cable tray along the inner face near the top, on brackets
    { const g = onFace(f, 0, D, true), tl = f.len - 0.9;
      if(!(fi === 4)) {
        add(box(0.16, 0.08, tl, 0.01), steel, 0.12, 1.12, 0, g);
        for(let i = 0; i < Math.max(2, Math.round(tl/1.4)); i++) add(new THREE.BoxGeometry(0.2, 0.06, 0.05), steel, 0.08, 1.05, -tl/2 + 0.2 + i*(tl - 0.4)/Math.max(1, Math.round(tl/1.4) - 1), g);
      } }
    // deck-level drain slot at each face
    add(new THREE.BoxGeometry(0.06, 0.12, 0.5), black, 0.02, 0.1, 0, onFace(f, 0, D, true));
  });
  // sandbag capping on the coping, two courses, laid along each face
  const FC = faces(PW - PT/2, offC(pc, PT/2));
  FC.forEach((f, fi) => {
    const n = Math.max(2, Math.round(f.len / 0.56));
    for(let c = 0; c < 4; c++){
      const cnt = n - (c % 2);
      for(let i = 0; i < cnt; i++){
        const t = (i + 0.5 + (c % 2)*0.5) / n;
        const x = f.a[0] + (f.b[0] - f.a[0])*t, z = f.a[1] + (f.b[1] - f.a[1])*t;
        if(fi === 4 && z > gz0 - 0.3 && z < gz1 + 0.3) continue;
        bag(x, D + PH + 0.12 + c*0.15, z, -Math.atan2(f.b[1] - f.a[1], f.b[0] - f.a[0]));
      }
    }
  });
  // floodlights on the diagonal parapet corners (not the radar corner)
  [1, 3, 7].forEach(fi => {
    const f = faces(PW, pc)[fi], g = onFace(f, 0, D + PH);
    add(box(0.3, 0.12, 0.3, 0.02), steel, -0.3, 0.06, 0, g);
    add(cyl(0.05, 0.05, 1.4, 6), steel, -0.3, 0.8, 0, g);
    add(box(0.12, 0.1, 0.9, 0.02), steel, -0.3, 1.5, 0, g);
    [-0.3, 0.3].forEach(z => {
      add(box(0.24, 0.3, 0.3, 0.02), odD, -0.2, 1.55, z, g).rotation.z = -0.3;
      add(new THREE.BoxGeometry(0.02, 0.22, 0.22), mats.lamp, -0.07, 1.59, z, g).rotation.z = -0.3;
    });
  });

  // ---------------- deck: gun ring, hatches, cable ducts ----------------
  add(cyl(4.5, 4.6, 0.22, 32), concL, 0, D + 0.11, 0);
  add(cyl(4.62, 4.62, 0.06, 32), seamM, 0, D + 0.03, 0);
  add(new THREE.TorusGeometry(3.6, 0.06, 4, 40), steel, 0, D + 0.23, 0).rotation.x = PI/2;   // traverse rail
  for(let i = 0; i < 24; i++){ const a = i/24*2*PI; add(cyl(0.05, 0.05, 0.08, 6), steel, Math.cos(a)*4.25, D + 0.26, Math.sin(a)*4.25); }
  for(let i = 0; i < 8; i++){ const a = (i + 0.5)/8*2*PI; const s = add(new THREE.BoxGeometry(1.5, 0.012, 0.05), seamM, Math.cos(a)*5.9, D + 0.035, Math.sin(a)*5.9); s.rotation.y = -a; }
  // ammunition hoist hatches beside the gun ring
  [[-5.4, 2.6], [-3.0, 5.3], [6.2, -0.6]].forEach(([x, z]) => {
    const g = group(x, D + 0.03, z); g.rotation.y = Math.atan2(-z, x);
    add(box(1.3, 0.1, 1.0, 0.02), concL, 0, 0.05, 0, g);
    add(box(1.1, 0.08, 0.8, 0.02), od, 0, 0.12, 0, g);
    [-0.25, 0.25].forEach(z2 => add(new THREE.BoxGeometry(0.12, 0.06, 0.14), steel, -0.55, 0.16, z2, g));
    add(new THREE.TorusGeometry(0.08, 0.02, 4, 8), steel, 0.4, 0.17, 0, g).rotation.x = PI/2;
    add(new THREE.BoxGeometry(0.02, 0.02, 0.6), black, 0, 0.165, 0, g);
    for(let k = 0; k < 4; k++) [-0.36, 0.36].forEach(z2 => add(new THREE.BoxGeometry(0.04, 0.02, 0.04), steel, -0.45 + k*0.3, 0.165, z2, g));
  });
  // tie-down rings round the gun ring and drain grates on the deck
  for(let i = 0; i < 16; i++){ const a = (i + 0.25)/16*2*PI;
    add(box(0.16, 0.04, 0.16, 0.01), steel, Math.cos(a)*4.9, D + 0.045, Math.sin(a)*4.9);
    add(new THREE.TorusGeometry(0.07, 0.018, 4, 8), steel, Math.cos(a)*4.9, D + 0.08, Math.sin(a)*4.9).rotation.y = -a; }
  for(let i = 0; i < 8; i++){ const a = i/8*2*PI + PI/8, x = Math.cos(a)*6.5, z = Math.sin(a)*6.5;
    const gr = add(box(0.6, 0.03, 0.4, 0.01), black, x, D + 0.045, z); gr.rotation.y = -a;
    for(let k = 0; k < 4; k++){ const b = add(new THREE.BoxGeometry(0.03, 0.02, 0.36), steel, x + Math.cos(a)*(-0.21 + k*0.14), D + 0.06, z + Math.sin(a)*(-0.21 + k*0.14)); b.rotation.y = -a; } }
  // crew stair kiosk on the deck (+X +Z corner): concrete hood with an armoured door
  { const g = group(4.6, D, 4.6); g.rotation.y = -PI/4 + PI;
    add(box(1.9, 2.3, 2.2, 0.05), conc, 0, 1.15, 0, g);
    add(box(2.1, 0.18, 2.4, 0.04), concL, 0, 2.39, 0, g);
    add(new THREE.BoxGeometry(0.04, 1.85, 1.0), black, 0.96, 0.95, 0, g);
    add(box(0.08, 1.75, 0.9, 0.01), doorM, 0.99, 0.92, 0, g);
    for(let r = 0; r < 2; r++) for(let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.03, 0.04, 0.04), steel, 1.04, 0.3 + k*0.45, -0.3 + r*0.6, g);
    [0.4, 1.4].forEach(y => add(new THREE.BoxGeometry(0.08, 0.14, 0.1), steel, 1.03, y, -0.47, g));
    add(new THREE.BoxGeometry(0.06, 0.18, 0.06), steel, 1.05, 0.95, 0.32, g);
    add(box(0.5, 0.08, 1.3, 0.02), concL, 1.1, 2.0, 0, g);
    add(box(0.16, 0.12, 0.2, 0.02), mats.lamp, 1.02, 2.1, 0, g);
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(1.2, 0.26, 0.04), team, -0.2, 1.75, s*1.11, g));
    add(cyl(0.12, 0.12, 0.5, 8), steel, -0.5, 2.7, 0.5, g); add(cyl(0.18, 0.18, 0.06, 8), steel, -0.5, 2.97, 0.5, g);
    add(cyl(0.12, 0.12, 0.5, 8), steel, -0.5, 2.7, -0.5, g); add(cyl(0.18, 0.18, 0.06, 8), steel, -0.5, 2.97, -0.5, g);
  }
  // cable duct from the gun ring to the radar
  bar([-3.2, D + 0.06, -3.2], [-5.1, D + 0.06, -5.1], 0.3, 0.1, steel);

  // ---------------- fire-control radar on its pedestal (rear-left corner) ----------------
  { const cx = -5.65, cz = -5.65;
    add(cyl(1.05, 1.2, 2.3, 8), conc, cx, D + 1.15, cz).rotation.y = PI/8;
    bar([cx, D + 1.15, cz], [-6.4, D + 1.15, -6.4], 1.4, 2.3, conc);           // tied into the parapet corner
    add(cyl(1.15, 1.15, 0.12, 8), concL, cx, D + 2.36, cz).rotation.y = PI/8;
    for(let i = 0; i < 16; i++){ const a = i/16*2*PI; add(cyl(0.035, 0.035, 0.08, 6), steel, cx + Math.cos(a)*0.95, D + 2.44, cz + Math.sin(a)*0.95); }
    // electronics cabin
    const cab = group(cx, D + 2.42, cz); cab.rotation.y = PI/4;
    add(box(2.0, 1.45, 1.7, 0.04), od, 0, 0.725, 0, cab);
    add(box(2.08, 0.1, 1.78, 0.02), odD, 0, 1.5, 0, cab);
    [-1, 1].forEach(s => {
      add(new THREE.BoxGeometry(1.4, 0.26, 0.03), team, 0, 1.15, s*0.86, cab);       // team band
      add(box(0.05, 0.4, 0.6, 0.01), odL, s*1.01, 0.7, 0, cab);                         // louvre panel
      for(let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.03, 0.03, 0.5), black, s*1.04, 0.57 + i*0.09, 0, cab);
    });
    add(box(0.6, 1.1, 0.04, 0.01), odL, -0.35, 0.62, -0.86, cab);                       // door
    add(new THREE.BoxGeometry(0.04, 0.16, 0.04), steel, -0.12, 0.62, -0.9, cab);
    add(box(0.4, 0.3, 0.35, 0.02), odD, 0.6, 0.3, -0.95, cab);                          // cooling unit
    for(let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.36, 0.02, 0.02), black, 0.6, 0.2 + i*0.1, -1.13, cab);
    // whip antennas on the cabin roof
    [[-0.8, 0.6], [0.8, -0.6]].forEach(([x, z]) => { add(cyl(0.06, 0.07, 0.1, 6), black, x, 1.6, z, cab); add(cyl(0.01, 0.015, 2.0, 4), black, x, 2.6, z, cab); });
    // lattice mast on the cabin roof
    const LH = 3.2, LB = 0.75, LT = 0.42, ly0 = 1.55;
    const lp = (sx, sz, y) => { const r = LB + (LT - LB)*(y - ly0)/LH; return [sx*r, y, sz*r]; };
    const corners = [[1,1],[1,-1],[-1,-1],[-1,1]];
    corners.forEach(([sx, sz]) => { beam(lp(sx, sz, ly0), lp(sx, sz, ly0 + LH), 0.05, od, 6, cab); add(box(0.24, 0.06, 0.24, 0.01), steel, ...lp(sx, sz, ly0 + 0.03), cab); });
    const lv = [0, 0.8, 1.6, 2.4, 3.2].map(t => ly0 + t);
    for(let i = 0; i < 4; i++){
      const [ax, az] = corners[i], [bx, bz] = corners[(i+1)%4];
      lv.forEach((y, k) => {
        if(k) beam(lp(ax, az, y), lp(bx, bz, y), 0.025, odD, 5, cab);
        if(k < lv.length - 1){
          beam(lp(ax, az, y), lp(bx, bz, lv[k+1]), 0.02, odD, 4, cab);
          beam(lp(bx, bz, y), lp(ax, az, lv[k+1]), 0.02, odD, 4, cab);
        }
      });
    }
    // top platform with railing
    const PY = ly0 + LH;
    add(box(1.7, 0.1, 1.7, 0.02), steel, 0, PY + 0.05, 0, cab);
    [[0.8,0.8],[0.8,-0.8],[-0.8,-0.8],[-0.8,0.8]].forEach(([x, z], i, A) => {
      add(cyl(0.02, 0.02, 0.9, 5), rail, x, PY + 0.55, z, cab);
      const [x2, z2] = A[(i+1)%4];
      beam([x, PY + 1.0, z], [x2, PY + 1.0, z2], 0.02, rail, 5, cab);
      beam([x, PY + 0.55, z], [x2, PY + 0.55, z2], 0.018, rail, 5, cab);
    });
    // ladder up the mast
    [-0.2, 0.2].forEach(z => beam([LB + 0.12, ly0, z], [LT + 0.12, PY, z], 0.025, steel, 5, cab));
    for(let i = 1; i < 11; i++){ const t = i/11, x = LB + 0.12 + (LT - LB)*t; add(new THREE.BoxGeometry(0.03, 0.03, 0.42), steel, x, ly0 + LH*t, 0, cab); }
    // team band panels on the mast head
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(1.0, 0.3, 0.03), team, 0, PY - 0.3, s*(LT + 0.04), cab));
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.03, 0.3, 1.0), team, s*(LT + 0.04), PY - 0.3, 0, cab));
    add(box(LT*2 + 0.06, 0.4, LT*2 + 0.06, 0.02), od, 0, PY - 0.3, 0, cab);
    // turntable, yoke and dish
    add(cyl(0.55, 0.65, 0.35, 12), odD, 0, PY + 0.27, 0, cab);
    add(cyl(0.6, 0.6, 0.06, 12), steel, 0, PY + 0.47, 0, cab);
    const T = group(0, PY + 0.5, 0, cab); T.rotation.y = -0.9;
    add(cyl(0.3, 0.38, 0.5, 10), odL, 0, 0.25, 0, T);
    add(box(0.5, 0.18, 2.6, 0.03), od, 0, 0.55, 0, T);
    [-1, 1].forEach(s => {
      add(box(0.3, 1.9, 0.16, 0.03), od, 0, 1.5, s*1.2, T);
      rx(add(cyl(0.16, 0.16, 0.08, 10), steel, 0, 2.3, s*1.3, T), PI/2);
    });
    const Dsh = group(0, 2.3, 0, T); Dsh.rotation.z = 0.55;      // dish tilted up
    rx(add(cyl(0.09, 0.09, 2.5, 8), steel, 0, 0, 0, Dsh), PI/2);   // elevation axle
    add(box(0.5, 0.7, 0.7, 0.03), odD, -0.1, 0, 0, Dsh);           // receiver box
    const RD = 2.7, TH = 0.74;
    const dg = new THREE.SphereGeometry(RD, 22, 6, 0, 2*PI, 0, TH); dg.translate(0, -RD, 0);
    const dish = add(dg, dishM, 0.15, 0, 0, Dsh); dish.quaternion.setFromUnitVectors(new V3(0,-1,0), new V3(1,0,0)); dish.position.x = 0.15;
    const rimR = RD*Math.sin(TH), depth = RD*(1 - Math.cos(TH));
    const rim = add(new THREE.TorusGeometry(rimR, 0.05, 4, 24), steel, 0.15 + depth, 0, 0, Dsh); rim.rotation.y = PI/2;
    // back bracing ribs
    for(let i = 0; i < 6; i++){ const a = i/6*2*PI; bar([0.2, 0, 0], [0.15 + depth*0.6, Math.cos(a)*rimR*0.75, Math.sin(a)*rimR*0.75], 0.05, 0.05, steel, Dsh); }
    // feed horn on three struts
    const fx = 0.15 + depth + 1.1;
    add(box(0.28, 0.28, 0.28, 0.03), radome, fx, 0, 0, Dsh);
    [0, 2*PI/3, 4*PI/3].forEach(a => bar([0.15 + depth*0.98, Math.cos(a)*rimR*0.95, Math.sin(a)*rimR*0.95], [fx, Math.cos(a)*0.1, Math.sin(a)*0.1], 0.04, 0.04, steel, Dsh));
    // IFF bar on top of the yoke
    add(box(0.12, 0.12, 2.6, 0.02), odL, -0.55, 3.0, 0, T);
    beam([-0.1, 0.64, 0], [-0.55, 2.95, 0], 0.04, steel, 6, T);
    for(let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.04, 0.16, 0.06), black, -0.62, 3.0, -1.1 + i*0.44, T);
    // ladder up the pedestal to the cabin
    const lg = group(cx, D, cz); lg.rotation.y = -PI/4 - PI/2;
    [-0.22, 0.22].forEach(z => add(new THREE.BoxGeometry(0.05, 2.45, 0.05), steel, 1.12, 1.2, z, lg));
    for(let i = 0; i < 7; i++) add(new THREE.BoxGeometry(0.04, 0.04, 0.44), steel, 1.12, 0.3 + i*0.3, 0, lg);
    [0.5, 1.9].forEach(y => add(new THREE.BoxGeometry(0.12, 0.04, 0.04), steel, 1.06, y, 0.22, lg));
  }

  // ---------------- 120 mm gun on its mount, centred on the deck ----------------
  const G = group(0, D + 0.22, 0); G.scale.setScalar(1.25);
  const Lc = group(0, 0, 0, G);
  add(cyl(1.05, 1.25, 0.62, 8), od, 0, 0.31, 0, Lc);
  add(cyl(1.3, 1.3, 0.08, 16), steel, 0, 0.62, 0, Lc);
  add(box(0.6, 0.45, 0.5), odD, 0.85, 0.33, 0.75, Lc);
  add(box(0.4, 0.3, 0.35), odD, -0.9, 0.3, -0.7, Lc);
  for(let k = 0; k < 4; k++){
    const lg = group(0, -0.16, 0, Lc); lg.rotation.y = k * PI/2 + PI/4;
    extrude([[0.8,0.2],[3.0,0.24],[3.0,0.46],[0.8,0.72]], 0.34, od, 0, lg, 0.03);
    [1.6, 2.3].forEach(x => [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.06, 0.2, 0.02), odD, x, 0.43 - (x-1.6)*0.05, s*0.18, lg)));
    rx(add(cyl(0.09, 0.09, 0.46, 8), steel, 1.15, 0.47, 0, lg), PI/2);
    add(cyl(0.12, 0.12, 0.26, 8), odD, 2.85, 0.42, 0, lg);
    add(cyl(0.065, 0.065, 0.42, 6), steel, 2.85, 0.37, 0, lg);
    add(box(0.32, 0.04, 0.04), steel, 2.85, 0.58, 0, lg);
    add(cyl(0.3, 0.34, 0.08, 10), steel, 2.85, 0.2, 0, lg);
    [0, 2.1, 4.2].forEach(t => add(cyl(0.03, 0.03, 0.08, 5), black, 2.85 + Math.cos(t)*0.38, 0.2, Math.sin(t)*0.38, lg));
  }
  const U = group(0, 0.66, 0, Lc); U.rotation.y = 0.75;
  ry(add(cyl(2.3, 2.3, 0.12, 8), odD, 0, 0.06, 0, U), PI/8);
  for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.03, 0.01, 3.6), black, -1.6 + i*0.8, 0.125, 0, U);
  for(let i = 0; i < 4; i++) for(let k = 0; k < 9; k++){ const x = -1.2 + i*0.8, z = -1.6 + k*0.4; if(Math.hypot(x, z) < 1.9 && !(x < -0.9 && z < -0.5) && Math.abs(z) > 0.95) add(new THREE.BoxGeometry(0.1, 0.012, 0.03), odL, x, 0.126, z, U); }
  [-1, 1].forEach(s => {
    extrude([[-1.1,0.12],[1.35,0.12],[0.95,2.7],[0.65,3.2],[-0.05,3.2],[-0.35,2.7],[-0.95,1.0]], 0.18, od, s*0.68, U, 0.03);
    [[-0.5,0.95],[0.3,1.6],[0.9,0.7]].forEach(([x,h]) => add(new THREE.BoxGeometry(0.08, h, 0.05), odD, x, 0.12 + h/2, s*0.79, U));
    rx(add(cyl(0.23, 0.23, 0.06, 10), steel, 0.3, 2.9, s*0.8, U), PI/2);
    beam([1.05, 0.6, s*0.86], [0.45, 2.45, s*0.86], 0.09, odL, 8, U);
    beam([0.55, 2.1, s*0.86], [0.38, 2.65, s*0.86], 0.04, steel, 6, U);
    add(box(0.22, 0.22, 0.12), odD, 0.0, 1.5, s*0.83, U);
    rx(add(cyl(0.03, 0.03, 0.22, 6), steel, 0.0, 1.5, s*0.98, U), PI/2);
    add(new THREE.TorusGeometry(0.18, 0.025, 4, 12), steel, 0.0, 1.5, s*1.07, U);
    [0, PI/3, 2*PI/3].forEach(t => rz(add(new THREE.BoxGeometry(0.34, 0.02, 0.02), steel, 0, 1.5, s*1.07, U), t));
    add(cyl(0.02, 0.02, 0.1, 5), black, 0.16, 1.5, s*1.12, U).rotation.x = PI/2;
    add(cyl(0.035, 0.035, 0.55, 6), steel, -0.45, 0.39, s*1.1, U);
    add(box(0.36, 0.06, 0.34), black, -0.45, 0.68, s*1.1, U);
    add(box(0.05, 0.4, 0.3), black, -0.62, 0.88, s*1.1, U);
  });
  rx(add(cyl(0.16, 0.16, 1.75, 10), steel, 0.3, 2.9, 0, U), PI/2);
  add(box(0.4, 0.22, 0.18), odD, 0.25, 2.4, -0.88, U);
  rz(add(cyl(0.05, 0.05, 0.18, 8), black, 0.0, 2.4, -0.88, U), PI/2);
  add(box(0.05, 0.14, 0.14), mats.glass, 0.47, 2.42, -0.88, U);
  add(box(0.26, 0.26, 0.25), odD, 0.52, 1.67, 0.46, U);
  // armoured shield
  extrude([[1.6,0.12],[1.74,0.12],[1.4,2.5],[1.26,2.5]], 3.0, od, 0, U, 0.03);
  [-1, 1].forEach(s => {
    extrude([[-0.7,0.12],[1.66,0.12],[1.34,2.5],[-0.7,1.85]], 0.1, od, s*1.45, U, 0.02);
    [[-0.15, 1.66], [0.86, 1.98]].forEach(([x, y]) => rz(add(new THREE.BoxGeometry(0.98, 0.24, 0.02), team, x, y, s*1.51, U), 0.31));
    for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.06, 0.06, 0.03), odD, -0.55 + i*0.5, 0.35, s*1.51, U);
  });
  for(let i = 0; i < 8; i++){
    const z = -1.3 + i*0.37;
    add(new THREE.BoxGeometry(0.03, 0.06, 0.06), odD, 1.6, 1.12, z, U); add(new THREE.BoxGeometry(0.03, 0.06, 0.06), odD, 1.51, 1.8, z, U);
    add(new THREE.BoxGeometry(0.03, 0.06, 0.06), odD, 1.72, 0.4, z, U);
    add(new THREE.BoxGeometry(0.03, 0.06, 0.06), odD, 1.44, 2.32, z, U);
  }
  [-0.6, 0.6].forEach(z => rz(add(new THREE.BoxGeometry(0.04, 0.08, 0.4), black, 1.48, 1.95, z, U), 0.136));
  add(box(0.06, 0.08, 3.0), odD, 1.33, 2.52, 0, U);
  // fire-control computer + fuse setter
  add(box(0.45, 0.6, 0.38), odL, 1.05, 0.42, 1.0, U);
  add(box(0.02, 0.24, 0.26), black, 1.05, 0.55, 0.8, U);
  add(cyl(0.06, 0.08, 0.75, 8), steel, -1.65, 0.5, 0.1, U);
  add(box(0.42, 0.42, 0.42), odL, -1.65, 1.05, 0.1, U);
  rz(add(cyl(0.1, 0.1, 0.1, 10), black, -1.42, 1.05, 0.1, U), PI/2);
  add(box(0.04, 0.14, 0.24), mats.lamp, -1.88, 1.12, 0.1, U);
  beam([-1.65, 0.85, 0.1], [-0.2, 0.3, 0.6], 0.02, black, 4, U);
  // ready rack on the gun deck
  add(box(0.3, 0.06, 0.8), steel, -1.3, 0.15, -1.15, U);
  [-0.38, 0.38].forEach(dz => add(box(0.06, 1.0, 0.06), steel, -1.42, 0.65, -1.15 + dz, U));
  add(box(0.06, 0.06, 0.82), steel, -1.42, 1.0, -1.15, U);
  [-0.25, 0, 0.25].forEach(dz => {
    const z = -1.15 + dz;
    add(cyl(0.075, 0.075, 0.7, 10), brass, -1.3, 0.53, z, U);
    add(cyl(0.06, 0.06, 0.25, 10), odL, -1.3, 1.0, z, U);
    add(cyl(0.012, 0.06, 0.22, 10), odL, -1.3, 1.235, z, U);
  });
  // safety railing at the rear of the gun deck
  const rp = [110, 135, 158, 202, 225, 250].map(d => [Math.cos(d*PI/180)*2.05, Math.sin(d*PI/180)*2.05]);
  rp.forEach(([x, z]) => add(cyl(0.025, 0.025, 1.0, 5), steel, x, 0.62, z, U));
  for(let i = 0; i + 1 < rp.length; i++){ if(i === 2) continue;
    [1.1, 0.65].forEach(y => beam([rp[i][0], y, rp[i][1]], [rp[i+1][0], y, rp[i+1][1]], 0.022, steel, 5, U)); }
  [-1, 1].forEach(s => beam([-2.05, 0.06, s*0.38], [-2.6, -0.66, s*0.38], 0.03, steel, 5, U));
  [0.33, 0.66].forEach(t => add(box(0.28, 0.04, 0.8), odD, -2.05 - 0.55*t, 0.06 - 0.72*t, 0, U));
  // elevated mass
  const E = group(0.3, 2.9, 0, U); E.rotation.z = PI/3;
  add(box(2.7, 0.5, 0.9), od, -0.15, 0, 0, E);
  [-0.3, 0.3].forEach(z => add(box(2.5, 0.08, 0.16), odD, -0.15, 0.27, z, E));
  add(box(0.7, 0.72, 0.72), steel, -1.55, 0, 0, E);
  add(box(0.26, 0.5, 0.5), black, -1.97, 0, 0, E);
  rz(add(box(0.6, 0.06, 0.06), steel, -1.55, -0.2, 0.4, E), 0.4);
  add(box(0.18, 0.18, 0.1), odD, -1.35, 0.25, 0.4, E);
  rz(add(cyl(0.105, 0.15, 7.65, 12), steel, 2.575, 0, 0, E), -PI/2);
  rz(add(cyl(0.175, 0.175, 1.6, 12), steel, 2.0, 0, 0, E), -PI/2);
  [3.4, 4.3].forEach(x => rz(add(cyl(0.155, 0.155, 0.09, 12), black, x, 0, 0, E), -PI/2));
  rz(add(cyl(0.155, 0.14, 0.7, 12), steel, 5.1, 0, 0, E), -PI/2);
  add(box(0.65, 0.32, 0.32, 0.03), steel, 6.6, 0, 0, E);
  [6.4, 6.6, 6.8].forEach(x => [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.11, 0.2, 0.02), black, x, 0, s*0.165, E)));
  rz(add(cyl(0.12, 0.12, 0.06, 12), black, 6.94, 0, 0, E), -PI/2);
  [-0.24, 0.24].forEach(z => {
    rz(add(cyl(0.085, 0.085, 3.4, 10), odL, 0.2, 0.38, z, E), -PI/2);
    rz(add(cyl(0.095, 0.095, 0.07, 10), black, 1.9, 0.38, z, E), -PI/2);
  });
  rz(add(cyl(0.1, 0.1, 3.2, 10), odL, 0.1, -0.36, 0, E), -PI/2);
  add(box(0.14, 0.96, 0.62), odD, 2.0, 0, 0, E);
  const arc = add(new THREE.TorusGeometry(1.15, 0.06, 4, 14, PI/3), odD, 0, 0, 0.36, E); arc.rotation.z = -5*PI/6;
  beam([0, -0.24, 0.36], [0, -1.15, 0.36], 0.05, odD, 6, E);
  beam([-0.8, -0.24, 0.36], [-0.99, -0.57, 0.36], 0.05, odD, 6, E);
  beam([0.85, 0.7, 0.62], [0.35, 2.55, 0.55], 0.025, black, 4, U);
  beam([0.85, 0.7, -0.62], [0.35, 2.55, -0.55], 0.025, black, 4, U);
  add(box(0.22, 0.2, 0.3, 0.02), odL, 1.33, 2.66, 0.9, U);
  add(box(0.02, 0.15, 0.24, 0.005), radome, 1.45, 2.66, 0.9, U);
  for(let i = 0; i < 6; i++) [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.05, 0.05, 0.03), odD, -0.8 + i*0.35, 0.3, s*0.785, U));
}});
