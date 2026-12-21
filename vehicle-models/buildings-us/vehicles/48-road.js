// Road tile — one straight 20 m x 20 m section of a two-lane US highway.
// The road runs along Z from z = -10 to z = +10; both ends are flat cuts so identical tiles join.
// Every repeating feature (dashes, rumble strips, posts, splices, kerb joints) repeats on a
// spacing that divides 20 m, so the pattern carries straight across a join.
registerVehicle({ id:'road', name:'Road', nation:'United States', role:'Speeds up ground movement', build(K){
  const {THREE, add, box, cyl, extrude, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const earth    = paint(0x5f584d);   // sub-base under everything
  const asphalt  = paint(0x2f3134);   // travel lanes
  const shoulderM= paint(0x4b4d50);   // lighter shoulder asphalt
  const wearM    = M(0x26282a);       // darker tyre-path wear
  const patchM   = M(0x3b3d40);       // newer asphalt patch
  const sealM    = M(0x141516);       // crack sealant (tar snakes)
  const rumbleC  = M(0x1e1f21);       // milled centre-line rumble
  const rumbleS  = M(0x333538);       // milled shoulder rumble
  const yellow   = M(0xe2b021, {roughness:0.7});
  const white    = M(0xefeee6, {roughness:0.7});
  const concrete = paint(0xbab6ac);
  const gutterM  = paint(0xa9a59b);
  const gravelM  = paint(0x857c6e);
  const mowM     = paint(0xa7a399);
  const galv     = M(0xa3a9ac, {roughness:0.5});
  const galvDk   = M(0x868c8f, {roughness:0.55});
  const iron     = M(0x2a2927);
  const hole     = M(0x0d0d0d);
  const rpmBody  = M(0xd9d5c9);
  const amber    = M(0xf2a516, {roughness:0.4});
  const clear    = M(0xf7f6ef, {roughness:0.35});
  const redR     = M(0xb3261e, {roughness:0.4});
  const pebMats  = [0x8f8678, 0x9a9488, 0x6f685d, 0xa59d8e, 0x7b766c, 0x5d5a54].map(c => M(c));

  // seeded random so the tile is identical every build
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (a, b) => a + (b - a) * rnd();

  // box helper: w (x) h (y) d (z), centred at x,y,z
  const B = (w, h, d, mat, x, y, z, bev = 0) => add(box(w, h, d, bev), mat, x, y, z);

  // ---------- levels ----------
  const Y_BASE = 0.14;      // top of sub-base
  const Y_SH   = 0.25;      // shoulder top
  const Y_RD   = 0.26;      // travel lane top
  const Y_GUT  = 0.237;     // gutter top
  const Y_GRV  = 0.19;      // gravel verge top
  const Y_KERB = 0.40;      // kerb top
  const L = 20, HALF = 10;

  // ---------- cross-section layers (full length, flat cut ends) ----------
  B(20, Y_BASE, L, earth, 0, Y_BASE / 2, 0);                          // sub-base slab, underside y = 0
  B(13.6, Y_SH - Y_BASE, L, shoulderM, 0, (Y_SH + Y_BASE) / 2, 0);    // shoulders (x ±6.8)
  B(10.8, Y_RD - Y_BASE, L, asphalt, 0, (Y_RD + Y_BASE) / 2, 0);      // travel lanes (x ±5.4)

  // tyre-path wear, full length so it runs on across joins
  for (const x of [-3.9, -1.5, 1.5, 3.9]) B(0.75, 0.004, L, wearM, x, Y_RD + 0.002, 0);

  // ---------- paint ----------
  const P_T = 0.012, P_Y = Y_RD + P_T / 2;
  for (const s of [-1, 1]) {
    B(0.15, P_T, L, yellow, s * 0.25, P_Y, 0);                         // double yellow centre line
    B(0.2, P_T, L, white, s * 5.28, P_Y, 0);                           // white edge line
  }

  // ---------- centre-line rumble strip + raised pavement markers ----------
  const rpmZ = [];
  for (let i = 0; i < 8; i++) rpmZ.push(-8.75 + i * 2.5);              // every 2.5 m (repeats every 20 m)
  const step = 1 / 3;
  for (let i = 0; i < 60; i++) {
    const z = -HALF + step / 2 + i * step;
    if (rpmZ.some(q => Math.abs(q - z) < 0.3)) continue;
    B(0.28, 0.006, 0.17, rumbleC, 0, Y_RD + 0.003, z);
  }

  // raised pavement marker: low housing with sloped reflector faces toward each traffic direction
  function rpm(x, z, faceA, faceB, y0) {
    const w = 0.17, d = 0.17, h = 0.035, t = 0.05;
    const g = new THREE.Group(); g.position.set(x, y0, z); K.root.add(g);
    add(box(w + 0.03, 0.006, d + 0.03, 0), M(0x1a1a1a), 0, 0.003, 0, g);            // adhesive pad
    K.frustum([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],
              [[-w/2+0.01,-t/2],[w/2-0.01,-t/2],[w/2-0.01,t/2],[-w/2+0.01,t/2]], 0.006, 0.006 + h, rpmBody, g);
    const ang = Math.atan2(h, d/2 - t/2);
    for (const [sz, mat] of [[1, faceA], [-1, faceB]]) {
      const f = add(box(w - 0.04, 0.008, Math.hypot(h, d/2 - t/2) * 0.8, 0), mat, 0, 0.006 + h/2 + 0.003, sz * (d/2 + t/2) / 2, g);
      f.rotation.x = sz * ang;
    }
    add(box(w - 0.05, 0.004, t - 0.012, 0), M(0xc8c4b8), 0, 0.006 + h + 0.002, 0, g);     // top cap
  }
  for (const z of rpmZ) rpm(0, z, amber, amber, Y_RD);
  // white/red markers just inside each edge line (every 5 m)
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = -7.5 + i * 5;
    rpm(s * 4.95, z, s > 0 ? redR : clear, s > 0 ? clear : redR, Y_RD);
  }

  // ---------- asphalt patches and sealed cracks (kept inside the tile) ----------
  // patch with tar-sealed seams around it
  for (const [w, d, x, z] of [[1.6, 2.4, 2.6, -4.2], [1.2, 1.5, -3.0, 6.4]]) {
    B(w, 0.003, d, patchM, x, Y_RD + 0.0015, z);
    for (const sz of [-1, 1]) B(w + 0.06, 0.006, 0.05, sealM, x, Y_RD + 0.003, z + sz * d / 2);
    for (const sx of [-1, 1]) B(0.05, 0.006, d, sealM, x + sx * w / 2, Y_RD + 0.003, z);
  }
  function crack(x0, z0, segs, dir) {
    let x = x0, z = z0, a = dir;
    for (let i = 0; i < segs; i++) {
      const len = R(0.35, 0.8);
      a += R(-0.5, 0.5);
      const dx = Math.sin(a) * len, dz = Math.cos(a) * len;
      const nx = x + dx, nz = z + dz;
      if (Math.abs(nz) > 9.7 || Math.abs(nx) > 5.0 || (Math.abs(nx) < 0.5)) break;
      const m = B(0.045, 0.007, len + 0.04, sealM, (x + nx) / 2, Y_RD + 0.0035, (z + nz) / 2);
      m.rotation.y = a;
      x = nx; z = nz;
    }
  }
  crack(0.8, -8.5, 7, 0.15);          // along the centre joint
  crack(-0.8, 2.0, 6, -0.1);
  crack(1.0, 3.3, 5, Math.PI / 2);    // transverse thermal cracks
  crack(-4.8, -2.6, 6, Math.PI / 2 + 0.1);
  crack(4.6, 7.4, 4, -Math.PI / 2);
  crack(-2.2, -6.0, 4, 0.4);
  crack(3.0, -1.0, 5, 0.2);
  crack(-1.6, 8.2, 4, Math.PI / 2 + 0.3);
  crack(2.0, 8.8, 3, -Math.PI / 2 - 0.2);
  crack(-4.2, -9.0, 5, 0.05);
  crack(4.4, -7.0, 4, -0.2);

  // ---------- one side of the road (s = +1 right, -1 left) ----------
  function side(s) {
    const X = x => s * x;

    // shoulder rumble strips, every 1/3 m
    for (let i = 0; i < 60; i++) B(0.6, 0.006, 0.17, rumbleS, X(5.95), Y_SH + 0.003, -HALF + step / 2 + i * step);

    // drain position on this side
    const dz0 = s > 0 ? 2 : -3;       // drain occupies gutter/kerb module [dz0, dz0+1]

    // concrete gutter pan and kerb, 1 m modules with visible joints
    for (let i = 0; i < 20; i++) {
      const z = -HALF + 0.5 + i;
      const isDrain = Math.abs(z - (dz0 + 0.5)) < 0.01;
      B(0.7, Y_GUT - Y_BASE, 1.0, gutterM, X(7.15), (Y_GUT + Y_BASE) / 2, z, 0.025);
      if (!isDrain) B(0.35, Y_KERB - Y_BASE, 1.0, concrete, X(7.675), (Y_KERB + Y_BASE) / 2, z, 0.035);
    }

    // ---- storm drain: grate in the gutter + kerb inlet + inlet box lid behind ----
    {
      const zc = dz0 + 0.5, gx = X(7.15);
      const gy = Y_GUT;
      B(0.56, 0.004, 0.84, hole, gx, gy + 0.002, zc);                           // dark throat
      for (const sz of [-1, 1]) B(0.62, 0.014, 0.05, iron, gx, gy + 0.007, zc + sz * 0.445);   // frame ends
      for (const sx of [-1, 1]) B(0.05, 0.014, 0.94, iron, gx + sx * 0.285, gy + 0.007, zc);   // frame sides
      for (let k = 0; k < 9; k++) B(0.03, 0.012, 0.84, iron, gx - 0.24 + k * 0.06, gy + 0.006, zc); // bars along flow
      for (const sz of [-0.2, 0.2]) B(0.52, 0.01, 0.03, iron, gx, gy + 0.013, zc + sz);         // cross ties
      // kerb inlet: back wall, dark opening, heavy lintel above
      B(0.12, Y_KERB - Y_BASE, 1.0, concrete, X(7.79), (Y_KERB + Y_BASE) / 2, zc, 0.03);
      B(0.24, 0.09, 0.9, hole, X(7.62), Y_GUT + 0.045, zc);
      B(0.25, 0.012, 0.9, iron, X(7.615), Y_GUT + 0.096, zc);                    // steel nosing
      B(0.36, Y_KERB + 0.02 - (Y_GUT + 0.1), 1.0, concrete, X(7.675), (Y_KERB + 0.02 + Y_GUT + 0.1) / 2, zc, 0.035);
      for (const sz of [-0.5, 0.5]) B(0.35, Y_GUT + 0.1 - Y_BASE, 0.06, concrete, X(7.675), (Y_GUT + 0.1 + Y_BASE) / 2, zc + sz * 0.92);
      // inlet box top slab on the verge with a cast-iron lid
      const bx = X(8.15);
      B(0.6, 0.08, 1.3, concrete, bx, Y_GRV + 0.04, zc, 0.03);
      const lid = add(cyl(0.24, 0.24, 0.025, 20), iron, bx, Y_GRV + 0.0925, zc);
      for (let k = -2; k <= 2; k++) B(0.03, 0.01, Math.sqrt(0.2 * 0.2 - (k * 0.07) ** 2) * 2, galvDk, bx + k * 0.07, Y_GRV + 0.11, zc);
      add(cyl(0.05, 0.05, 0.012, 10), galvDk, bx, Y_GRV + 0.11, zc);
    }

    // ---- gravel verge ----
    B(2.15, Y_GRV - Y_BASE, L, gravelM, X(8.925), (Y_GRV + Y_BASE) / 2, 0);

    // concrete mow strip under the guardrail, 2 m panels
    for (let i = 0; i < 10; i++) B(0.9, 0.035, 2.0, mowM, X(9.0), Y_GRV + 0.0175, -HALF + 1 + i * 2, 0.02);
    const Y_MOW = Y_GRV + 0.035;

    // ---- steel W-beam guardrail ----
    const xp = 9.0;              // post centre
    const xr = 8.70;             // rail back plane (rides on blockouts)
    const yc = 0.82;             // rail centre height
    const prof = [[0.16, 0.03], [0.13, 0.10], [0.08, 0.10], [0.03, 0.02], [-0.03, 0.02], [-0.08, 0.10], [-0.13, 0.10], [-0.16, 0.03]];
    const railShape = (off) => {
      const front = prof.map(([y, d]) => [X(xr - d - off), yc + y]);
      const back = prof.slice().reverse().map(([y, d]) => [X(xr - d + 0.022 - off), yc + y]);
      return front.concat(back);
    };
    const splices = [-9, -5, -1, 3, 7];
    const edges = [-10, ...splices, 10];
    for (let i = 0; i < edges.length - 1; i++) {
      const z0 = edges[i], z1 = edges[i + 1];
      extrude(railShape(0), z1 - z0, galv, (z0 + z1) / 2, K.root, 0);
      // team-colour band on the upper crest, segmented per rail panel (continuous across tile joins)
      const a = z0 === -10 ? -10 : z0 + 0.3, b = z1 === 10 ? 10 : z1 - 0.3;
      B(0.008, 0.05, b - a, team, X(xr - 0.104), yc + 0.105, (a + b) / 2);
    }
    for (const zs of splices) {
      extrude(railShape(0.016), 0.34, galvDk, zs, K.root, 0);                  // lapped panel end
      // eight splice bolts in the valley
      for (const dzs of [-0.12, -0.04, 0.04, 0.12]) for (const y2 of [-0.016, 0.016]) {
        const hb = add(cyl(0.016, 0.016, 0.02, 8), galvDk, X(xr - 0.036 - 0.01), yc + y2, zs + dzs);
        hb.rotation.z = Math.PI / 2;
        const nt = add(cyl(0.017, 0.017, 0.018, 6), iron, X(xr + 0.006), yc + y2, zs + dzs);   // nut behind
        nt.rotation.z = Math.PI / 2;
      }
    }
    // posts every 2 m at odd z (posts sit under each splice)
    for (let i = 0; i < 10; i++) {
      const z = -9 + i * 2;
      const ph = 0.98 - Y_MOW, py = (0.98 + Y_MOW) / 2;
      // I-section post (flanges face the road)
      for (const f of [-1, 1]) B(0.02, ph, 0.15, galv, X(xp + f * 0.07), py, z);
      B(0.12, ph, 0.016, galv, X(xp), py, z);
      // rubber leave-out around post in the mow strip
      B(0.26, 0.01, 0.24, M(0x232323), X(xp), Y_MOW + 0.005, z);
      // blockout spacer (I-section) between post and rail
      const by0 = yc - 0.18, bh = 0.36;
      B(0.016, bh, 0.15, galvDk, X(xr + 0.008), by0 + bh / 2, z);
      B(0.205, bh, 0.014, galvDk, X(xr + 0.11), by0 + bh / 2, z);
      B(0.016, bh, 0.15, galvDk, X(xp - 0.07 - 0.018), by0 + bh / 2, z);
      // post bolt: button head on the rail valley, nut on the back flange
      B(0.006, 0.07, 0.07, galvDk, X(xr - 0.023), yc, z);                       // square washer
      const hb = add(cyl(0.026, 0.026, 0.02, 10), galvDk, X(xr - 0.026 - 0.01), yc, z); hb.rotation.z = Math.PI / 2;
      const nut = add(cyl(0.024, 0.024, 0.022, 6), iron, X(xp + 0.07 + 0.02), yc, z); nut.rotation.z = Math.PI / 2;
      // team-colour reflector plate on a bracket above each post
      B(0.04, 0.14, 0.012, galvDk, X(xr + 0.03), 0.98 + 0.07, z);
      B(0.03, 0.11, 0.16, team, X(xr + 0.005), 0.98 + 0.09, z);
      // post top cap
      B(0.17, 0.02, 0.17, galvDk, X(xp), 0.99, z);
    }

    // ---- loose gravel on the verge (kept clear of the mow strip and inside the tile) ----
    const zones = [[7.9, 8.5], [9.5, 9.97]];
    for (let k = 0; k < 320; k++) {
      const zn = zones[k % 3 === 0 ? 1 : 0];
      const r = R(0.04, 0.085);
      const x = R(zn[0] + r, zn[1] - r), z = R(-HALF + 0.12, HALF - 0.12);
      if (x > 7.75 && x < 8.5 && Math.abs(z - (dz0 + 0.5)) < 0.8) continue;   // inlet box
      const p = add(new THREE.DodecahedronGeometry(r, 0), pebMats[Math.floor(rnd() * pebMats.length)], X(x), Y_GRV + r * 0.25, z);
      p.scale.set(1, 0.5, R(0.8, 1.3)); p.rotation.y = R(0, Math.PI);
    }
  }
  side(1); side(-1);
}});
