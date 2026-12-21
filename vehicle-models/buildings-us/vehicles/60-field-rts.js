registerVehicle({ id:'field-rts', name:'Agricultural field (standalone)', nation:'United States', role:'Crop field worked from a barn', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const DS = THREE.DoubleSide;

  // ---------- seeded random ----------
  let seed = 6061;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();

  // ---------- materials ----------
  const slabM   = paint(0x6a5a3e);
  const bermM   = paint(0x6b5438);
  const grassM  = paint(0x6f7c3c);
  const grassM2 = M(0x7c8a43, {side:DS});
  const grassM3 = M(0x948e55, {side:DS});
  const soil    = paint(0x5b4430);
  const ridgeM  = paint(0x4a3725);
  const rutM    = M(0x41301f);
  const cornM   = M(0x4a7d27, {side:DS});
  const cornM2  = M(0x5b8a2e, {side:DS});
  const cornM3  = M(0x41701f, {side:DS});
  const tasselM = M(0xd2b768, {side:DS});
  const earM    = M(0xa3b05a);
  const galv    = M(0xb3b8b6, {roughness:0.55, metalness:0.2});
  const galvD   = M(0x7f8584, {roughness:0.6, metalness:0.2});
  const concrete= paint(0xa9a59b);
  const tyre    = mats.rubber;
  const hubM    = M(0x9c9f9a, {roughness:0.6});
  const boxM    = paint(0xc4c8c3);
  const hoseM   = M(0x2b2b2b);

  // ---------- small helpers ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  function rod(a, b, r, mat, seg = 6, parent){
    const d = V(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  function beam(a, b, w, h, mat, parent, bev = 0.01){
    const d = V(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
    const m = add(box(L, h, w, bev), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
    m.rotation.order = 'YZX';
    m.rotation.y = Math.atan2(-d.z, d.x);
    m.rotation.z = Math.atan2(d.y, Math.hypot(d.x, d.z));
    return m;
  }
  function triGeo(tris){
    const pos = [];
    for (const t of tris) for (const p of t) pos.push(p[0], p[1], p[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.computeVertexNormals();
    return g;
  }

  // ---------- heights / layout ----------
  const HALF = 19.95;       // lot half size (40 m lot)
  const G0 = 0.15;          // slab top
  const BW = 1.9;           // berm base width
  const BT = 0.55;          // berm top inset from outer edge (each side of top)
  const BH = 0.8;           // berm height
  const IN = HALF - BW;     // inner foot of berm (18.05)
  const S0 = G0 + 0.12;     // soil top

  // =====================================================================
  // LOT SLAB + BERM
  // =====================================================================
  add(box(HALF * 2, G0, HALF * 2, 0.03), slabM, 0, G0 / 2, 0).name = 'lot';
  add(box(IN * 2 + 0.3, S0 - G0 + 0.01, IN * 2 + 0.3, 0.03), soil, 0, (G0 + S0) / 2 - 0.005, 0);

  // four mitred berm sides; rot maps the +Z side onto each side
  const sides = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const rotP = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  const OT = HALF - BT, IT = HALF - BW + BT;   // outer / inner top edge
  for (const a of sides){
    const bot = [[-HALF, HALF], [HALF, HALF], [IN, IN], [-IN, IN]].map(p => rotP(p[0], p[1], a));
    const top = [[-OT, OT], [OT, OT], [IT, IT], [-IT, IT]].map(p => rotP(p[0], p[1], a));
    frustum(bot, top, G0 - 0.02, G0 + BH, bermM).name = 'berm';
    // grass cap on the berm crown
    const cb = [[-OT, OT], [OT, OT], [IT, IT], [-IT, IT]].map(p => rotP(p[0], p[1], a));
    const ct = [[-OT + 0.06, OT - 0.06], [OT - 0.06, OT - 0.06], [IT + 0.06, IT + 0.06], [-IT - 0.06, IT + 0.06]].map(p => rotP(p[0], p[1], a));
    frustum(cb, ct, G0 + BH - 0.01, G0 + BH + 0.08, grassM);
  }

  // team-colour segmented band on the outer face of every berm side
    const oAng = Math.atan2(BH, BT);               // outer slope rises BH over BT
  for (const a of sides){
    const g = group(0, 0, 0); g.rotation.y = a;
    const N = 9, segL = (2 * HALF - 4.0) / N;
    for (let k = 0; k < N; k++){
      const x = -HALF + 2.0 + (k + 0.5) * segL;
      const zc = HALF - BT * 0.5 + 0.03, yc = G0 + BH * 0.5;
      const t = add(box(segL - 0.5, Math.hypot(BH, BT) * 0.62, 0.06, 0.01), team, x, yc, zc, g);
      t.rotation.x = -(Math.PI / 2 - oAng);
      t.name = 'team-band';
      // bolts at each end of a segment
      for (const e of [-1, 1]){
        const b = add(box(0.12, 0.12, 0.06, 0.01), galvD, x + e * (segL - 0.5) / 2, yc, zc + 0.02, g);
        b.rotation.x = -(Math.PI / 2 - oAng);
      }
    }
  }

  // field corner marker posts on the berm crown (team-colour caps)
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){
    const c = HALF - BW / 2;
    add(cyl(0.09, 0.11, 1.6, 8), galvD, sx * c, G0 + BH + 0.8, sz * c);
    const cap = add(box(0.3, 0.45, 0.3, 0.02), team, sx * c, G0 + BH + 1.45, sz * c); cap.name = 'team-post';
    add(box(0.34, 0.05, 0.34, 0.01), galvD, sx * c, G0 + BH + 1.7, sz * c);
  }

  // grass tufts along the berm crown
  {
    const tuft = [];
    for (let v = 0; v < 4; v++){
      const tris = [];
      for (let k = 0; k < 8; k++){
        const aa = rnd() * Math.PI * 2, h = rr(0.35, 0.7), lean = rr(0.05, 0.2);
        const bx = Math.cos(aa) * 0.1, bz = Math.sin(aa) * 0.1, w = 0.05;
        tris.push([[bx - Math.sin(aa) * w, 0, bz + Math.cos(aa) * w], [bx + Math.sin(aa) * w, 0, bz - Math.cos(aa) * w], [bx + Math.cos(aa) * lean * 2, h, bz + Math.sin(aa) * lean * 2]]);
      }
      tuft.push(triGeo(tris));
    }
    const crown = HALF - BW / 2;
    for (const a of sides){
      const g = group(0, 0, 0); g.rotation.y = a;
      for (let x = -crown + 0.6; x < crown - 0.6; x += 1.0){
        if (rnd() < 0.3) continue;
        const m = add(tuft[Math.floor(rnd() * 4)], rnd() < 0.5 ? grassM2 : grassM3, x + rr(-0.3, 0.3), G0 + BH + 0.06, crown + rr(-0.2, 0.2), g);
        m.rotation.y = rnd() * 6.28; m.scale.setScalar(rr(0.9, 1.4));
      }
    }
  }

  // =====================================================================
  // CENTRE-PIVOT LAYOUT (needed to clear corn)
  // =====================================================================
  const PC = V(0, 0, 0);
  const ang = -0.72, DIR = V(Math.cos(ang), 0, Math.sin(ang)), TAN = V(-Math.sin(ang), 0, Math.cos(ang));
  const R1 = 8.6, R2 = 16.6, ROVER = 3.8;
  const rutR = r => Math.hypot(r + 0.42, 2.0);
  const RR = [rutR(R1), rutR(R2)];
  const distC = (x, z) => Math.hypot(x - PC.x, z - PC.z);
  const clear = (x, z, pad) => { const d = distC(x, z); return Math.abs(d - RR[0]) < pad || Math.abs(d - RR[1]) < pad || d < 2.6; };

  // =====================================================================
  // CORN (exaggerated height, rows run front-to-back with soil gaps)
  // =====================================================================
  function cornVariant(){
    const leaves = [], tas = [], ear = [];
    const n = 2;
    for (let s = 0; s < n; s++){
      const sx = (s - 0.5) * 0.36 + rr(-0.05, 0.05), sz = rr(-0.05, 0.05);
      const h = rr(3.0, 3.4);
      const r0 = 0.045, r1 = 0.02;
      for (let k = 0; k < 3; k++){
        const a0 = k / 3 * Math.PI * 2, a1 = (k + 1) / 3 * Math.PI * 2;
        const b0 = [sx + Math.cos(a0) * r0, 0, sz + Math.sin(a0) * r0], b1 = [sx + Math.cos(a1) * r0, 0, sz + Math.sin(a1) * r0];
        const t0 = [sx + Math.cos(a0) * r1, h, sz + Math.sin(a0) * r1], t1 = [sx + Math.cos(a1) * r1, h, sz + Math.sin(a1) * r1];
        leaves.push([b0, b1, t1], [b0, t1, t0]);
      }
      // broad leaves, mostly along the row (x) so the gaps between rows stay open
      const nl = 9;
      for (let i = 0; i < nl; i++){
        const y = 0.45 + i * (h - 0.9) / (nl - 1) + rr(-0.05, 0.05);
        const dir = (i % 2 ? 0 : Math.PI) + rr(-0.75, 0.75);
        const L = (i < 2 ? 0.7 : i > 6 ? 0.6 : 1.0) * rr(0.85, 1.15);
        const dx = Math.cos(dir), dz = Math.sin(dir) * 0.55;
        const lx = -dz, lz = dx;
        const w0 = 0.045, w1 = 0.1;
        const p0 = [sx, y, sz];
        const p1 = [sx + dx * L * 0.45, y + 0.24, sz + dz * L * 0.45];
        const p2 = [sx + dx * L, y + rr(-0.2, 0.0), sz + dz * L];
        const A = (p, w) => [p[0] + lx * w, p[1] + w * 0.6, p[2] + lz * w];
        const B = (p, w) => [p[0] - lx * w, p[1] - w * 0.6, p[2] - lz * w];
        leaves.push([A(p0, w0), B(p0, w0), B(p1, w1)], [A(p0, w0), B(p1, w1), A(p1, w1)], [A(p1, w1), B(p1, w1), p2]);
      }
      // tassel: spike + branches (bold, readable from the RTS camera)
      const top = [sx, h + 0.48, sz];
      tas.push([[sx - 0.022, h - 0.03, sz], [sx + 0.022, h - 0.03, sz], top], [[sx, h - 0.03, sz - 0.022], [sx, h - 0.03, sz + 0.022], top]);
      for (let b = 0; b < 6; b++){
        const a = b / 6 * Math.PI * 2 + rnd(), yb = h + 0.08 + b * 0.03;
        const mid = [sx + Math.cos(a) * 0.1, yb + 0.07, sz + Math.sin(a) * 0.1];
        const tip = [sx + Math.cos(a) * 0.2, yb - 0.03, sz + Math.sin(a) * 0.2];
        tas.push([[sx, yb, sz], [sx, yb + 0.04, sz], mid], [[mid[0], mid[1] - 0.018, mid[2]], [mid[0], mid[1] + 0.018, mid[2]], tip]);
      }
      // one ear per cluster
      if (s === 0){
        const a = (rnd() < 0.5 ? 0.5 : -0.5) * Math.PI + rr(-0.6, 0.6), ey = h * 0.45;
        const c = [sx + Math.cos(a) * 0.09, ey, sz + Math.sin(a) * 0.09];
        const t = [sx + Math.cos(a) * 0.2, ey + 0.34, sz + Math.sin(a) * 0.2];
        const b0 = [sx, ey - 0.1, sz];
        const ring = [];
        for (let k = 0; k < 5; k++){ const q = k / 5 * Math.PI * 2; ring.push([c[0] + Math.cos(q) * 0.06, c[1], c[2] + Math.sin(q) * 0.06]); }
        for (let k = 0; k < 5; k++){ const j = (k + 1) % 5; ear.push([ring[k], ring[j], t], [ring[j], ring[k], b0]); }
      }
    }
    return {leaves:triGeo(leaves), tas:triGeo(tas), ear:triGeo(ear)};
  }
  const CV = []; for (let i = 0; i < 10; i++) CV.push(cornVariant());

  const cornG = group(0, S0, 0);
  const ROW = 1.6, STEP = 0.66;
  const X0 = -IN + 0.55, X1 = IN - 0.55;
  let rowIdx = 0;
  for (let z = -IN + 0.75; z <= IN - 0.7; z += ROW, rowIdx++){
    // planted hill under each row
    add(box(X1 - X0 + 0.6, 0.1, 0.5, 0.03), ridgeM, 0, 0.04, z, cornG);
    for (let x = X0; x <= X1; x += STEP){
      const xx = x + rr(-0.08, 0.08);
      if (clear(xx, z, 0.82)) continue;
      const v = CV[Math.floor(rnd() * CV.length)];
      const g = group(xx, 0.08, z, cornG);
      g.rotation.y = rnd() < 0.5 ? 0 : Math.PI;
      g.scale.y = rr(0.94, 1.06);
      const pick = rnd();
      add(v.leaves, pick < 0.25 ? cornM2 : pick < 0.4 ? cornM3 : cornM, 0, 0, 0, g);
      add(v.tas, tasselM, 0, 0, 0, g);
      if (rnd() < 0.5) add(v.ear, earM, 0, 0, 0, g);
    }
  }
  // wheel ruts of the pivot towers + bare circle round the pivot pad
  for (const R of RR){
    for (const off of [-0.3, 0.3]){
      const m = add(new THREE.RingGeometry(R + off - 0.17, R + off + 0.17, 160, 1), rutM, PC.x, S0 + 0.012, PC.z);
      m.rotation.x = -Math.PI / 2;
    }
  }

  // =====================================================================
  // CENTRE-PIVOT IRRIGATION (tall signature feature)
  // =====================================================================
  const Y = S0;
  const at = (r, t, y) => V(PC.x + DIR.x * r + TAN.x * t, y, PC.z + DIR.z * r + TAN.z * t);
  const PIPE_H = 6.2;
  const FOOT = 1.5, TOPW = 0.26;
  // ---- pivot point (centre tower) ----
  {
    const pad = add(box(3.6, 0.3, 3.6, 0.04), concrete, PC.x, Y + 0.15, PC.z);
    pad.rotation.y = -ang;
    const top = Y + PIPE_H + 0.35, legs = [];
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){
      const bot = at(a * FOOT, b * FOOT, Y + 0.3), tp = at(a * TOPW, b * TOPW, top);
      legs.push([bot, tp]);
      rod(bot, tp, 0.13, galv, 8);
      const foot = add(box(0.38, 0.08, 0.38, 0.01), galvD, bot.x, Y + 0.34, bot.z); foot.rotation.y = -ang;
      for (const e of [-1, 1]){ // anchor bolts
        const bb = at(a * FOOT + e * 0.12, b * FOOT, Y + 0.42);
        add(cyl(0.03, 0.03, 0.1, 6), galvD, bb.x, bb.y, bb.z);
      }
    }
    const lerp = (p, q, t) => V(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t);
    const order = [0, 1, 3, 2];
    const levels = [0.2, 0.42, 0.64, 0.84];
    for (let i = 0; i < 4; i++){
      const A = legs[order[i]], B = legs[order[(i + 1) % 4]];
      for (const t of levels) rod(lerp(A[0], A[1], t), lerp(B[0], B[1], t), 0.055, galv);
      rod(lerp(A[0], A[1], 0.03), lerp(B[0], B[1], 0.2), 0.04, galv);
      for (let l = 0; l < levels.length - 1; l++) rod(lerp(A[0], A[1], levels[l]), lerp(B[0], B[1], levels[l + 1]), 0.04, galv);
    }
    // riser pipe, elbow, swivel
    rod(V(PC.x, Y + 0.3, PC.z), V(PC.x, top + 0.2, PC.z), 0.2, galv, 10);
    add(cyl(0.3, 0.3, 0.2, 10), galvD, PC.x, Y + 0.5, PC.z);
    add(cyl(0.27, 0.27, 0.3, 10), galvD, PC.x, top - 0.12, PC.z);
    add(new THREE.SphereGeometry(0.26, 10, 6), galv, PC.x, top + 0.2, PC.z);
    rod(V(PC.x, top + 0.2, PC.z), at(1.2, 0, top + 0.05), 0.2, galv, 10);
    // collector ring + lightning rod
    add(box(0.4, 0.55, 0.4, 0.02), boxM, PC.x, top + 0.62, PC.z);
    add(cyl(0.025, 0.025, 0.9, 5), galvD, PC.x, top + 1.32, PC.z);
    add(new THREE.SphereGeometry(0.05, 6, 4), galvD, PC.x, top + 1.78, PC.z);
    // service ladder up one leg face
    {
      const A = legs[0], B = legs[1];
      for (const t0 of [0]) {}
      const railA = [lerp(A[0], B[0], 0.38), lerp(A[1], B[1], 0.38)];
      const railB = [lerp(A[0], B[0], 0.62), lerp(A[1], B[1], 0.62)];
      // pull the ladder slightly outside the face
      const out = DIR.clone().multiplyScalar(0.12);
      for (const R of [railA, railB]) rod(R[0].clone().add(out), R[1].clone().add(out).setY(R[1].y - 0.4), 0.025, galvD);
      const nR = 18;
      for (let k = 1; k < nR; k++){
        const t = k / nR * 0.92;
        rod(lerp(railA[0], railA[1].clone().setY(railA[1].y - 0.4), t).add(out), lerp(railB[0], railB[1].clone().setY(railB[1].y - 0.4), t).add(out), 0.016, galvD, 4);
      }
      // ladder stand-offs to the legs
      for (const t of [0.15, 0.5, 0.85]){
        rod(lerp(railA[0], railA[1], t).add(out), lerp(A[0], A[1], t), 0.018, galvD, 4);
        rod(lerp(railB[0], railB[1], t).add(out), lerp(B[0], B[1], t), 0.018, galvD, 4);
      }
    }
    // control panel on its own stand on the pad
    const cp = at(-0.6, -1.3, 0);
    rod(V(cp.x, Y + 0.3, cp.z), V(cp.x, Y + 2.0, cp.z), 0.05, galvD);
    const panel = add(box(0.38, 0.85, 0.7, 0.02), boxM, cp.x, Y + 1.5, cp.z); panel.rotation.y = -ang;
    const lid = add(box(0.5, 0.05, 0.8, 0.01), galvD, cp.x, Y + 1.96, cp.z); lid.rotation.y = -ang;
    const lamp = at(-0.6, -1.3, 0);
    add(cyl(0.07, 0.07, 0.16, 8), mats.red, lamp.x, Y + 2.07, lamp.z);
    const conduit = rod(V(cp.x, Y + 0.3, cp.z), V(cp.x, Y + 1.1, cp.z), 0.035, hoseM);
    conduit.position.add(TAN.clone().multiplyScalar(0.07));
    // team bands across the two side faces of the tower (two rows)
    const run = PIPE_H + 0.05, tilt = Math.atan2(FOOT - TOPW, run);
    for (const s of [1, -1]){
      for (const hy of [2.2, 4.0]){
        const k = (hy - 0.3) / run, hw = FOOT - (FOOT - TOPW) * k;
        const p = at(0, s * (hw + 0.09), Y + hy);
        const bg = group(p.x, p.y, p.z); bg.rotation.y = -ang;
        const b1 = add(box(2 * hw + 0.14, 0.5, 0.05, 0.01), team, 0, 0, 0, bg); b1.rotation.x = -s * tilt; b1.name = 'team-band';
        for (const e of [-1, 1]) add(box(0.08, 0.08, 0.08, 0.01), galvD, e * (hw - 0.1), 0, -s * 0.04, bg);
      }
    }
  }

  // ---- drive tower ----
  function tower(r){
    const yb = Y + 0.95;
    beam(at(r, -2.1, yb), at(r, 2.1, yb), 0.2, 0.22, galv, undefined, 0.02);
    for (const s of [-1, 1]){
      const wc = at(r + 0.42, s * 2.0, Y + 0.6);
      const wg = group(wc.x, wc.y, wc.z); wg.rotation.y = -ang;
      add(cyl(0.56, 0.56, 0.38, 14), tyre, 0, 0, 0, wg).rotation.z = Math.PI / 2;
      for (let k = 0; k < 14; k++){
        const a = k / 14 * Math.PI * 2;
        for (const e of [-1, 1]){
          const lug = add(box(0.2, 0.06, 0.09, 0.01), tyre, e * 0.09, Math.sin(a) * 0.57, Math.cos(a) * 0.57, wg);
          lug.rotation.x = -a; lug.rotation.y = e * 0.5;
        }
      }
      add(cyl(0.3, 0.3, 0.42, 10), hubM, 0, 0, 0, wg).rotation.z = Math.PI / 2;
      for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2; add(cyl(0.025, 0.025, 0.46, 5), galvD, 0, Math.sin(a) * 0.2, Math.cos(a) * 0.2, wg).rotation.z = Math.PI / 2; }
      const gb = at(r + 0.16, s * 2.0, Y + 0.72);
      const gbx = add(box(0.26, 0.36, 0.32, 0.02), galvD, gb.x, gb.y, gb.z); gbx.rotation.y = -ang;
      rod(at(r, s * 2.0, yb), gb, 0.05, galvD);
      for (const f of [-1, 1]){
        rod(at(r, s * 1.95, yb + 0.05), at(r + f * 0.4, s * 0.2, Y + PIPE_H - 0.1), 0.1, galv);
      }
      rod(at(r, s * 0.25, yb + 0.22), at(r + 0.12, s * 1.9, Y + 0.72), 0.025, galvD);
    }
    for (const t of [0.25, 0.5, 0.75]){
      const y = yb + 0.05 + (Y + PIPE_H - 0.1 - yb - 0.05) * t, w = 1.95 - (1.95 - 0.2) * t;
      rod(at(r - 0.4 * t, -w, y), at(r - 0.4 * t, w, y), 0.045, galv);
      rod(at(r + 0.4 * t, -w, y), at(r + 0.4 * t, w, y), 0.045, galv);
    }
    // X braces in each leg plane
    for (const f of [-1, 1]){
      const p = t => [at(r + f * 0.4 * t, -(1.95 - 1.75 * t), yb + 0.05 + (Y + PIPE_H - 0.15 - yb) * t), at(r + f * 0.4 * t, (1.95 - 1.75 * t), yb + 0.05 + (Y + PIPE_H - 0.15 - yb) * t)];
      rod(p(0.25)[0], p(0.5)[1], 0.035, galv, 4);
      rod(p(0.25)[1], p(0.5)[0], 0.035, galv, 4);
    }
    const mc = at(r, 0, yb + 0.25), mot = add(box(0.44, 0.34, 0.46, 0.03), galvD, mc.x, mc.y, mc.z); mot.rotation.y = -ang;
    add(cyl(0.13, 0.13, 0.32, 8), boxM, mc.x, mc.y + 0.27, mc.z);
    // tower control box with team-colour door
    const tb = at(r - 0.27, -1.1, Y + 2.1);
    const tbx = add(box(0.2, 0.5, 0.4, 0.02), boxM, tb.x, tb.y, tb.z); tbx.rotation.y = -ang;
    const td = at(r - 0.38, -1.1, Y + 2.1);
    const tdr = add(box(0.03, 0.42, 0.32, 0.005), team, td.x, td.y, td.z); tdr.rotation.y = -ang; tdr.name = 'team-door';
    rod(at(r - 0.17, -1.1, Y + 2.1), at(r - 0.02, -1.0, Y + 2.1), 0.025, galvD);
    const jt = at(r, 0, Y + PIPE_H);
    add(new THREE.SphereGeometry(0.28, 10, 6), galvD, jt.x, jt.y, jt.z);
    beam(at(r - 0.45, 0, Y + PIPE_H - 0.14), at(r + 0.45, 0, Y + PIPE_H - 0.14), 0.55, 0.09, galv);
    // safety beacon on top of the tower joint
    add(cyl(0.03, 0.03, 0.5, 5), galvD, jt.x, jt.y + 0.4, jt.z);
    add(cyl(0.08, 0.08, 0.14, 8), mats.lamp, jt.x, jt.y + 0.7, jt.z);
  }

  // ---- span between radii ra and rb ----
  function span(ra, rb, ha, hb, overhang){
    const L = rb - ra;
    const py = u => ha + (hb - ha) * u + (overhang ? 0 : 0.45 * Math.sin(Math.PI * u));
    const N = 8;
    for (let i = 0; i < N; i++){
      const u0 = i / N, u1 = (i + 1) / N;
      rod(at(ra + L * u0, 0, Y + py(u0)), at(ra + L * u1, 0, Y + py(u1)), overhang ? 0.15 : 0.2, galv, 8);
    }
    for (let i = 1; i < N; i += 2){
      const u = i / N, c = at(ra + L * u, 0, Y + py(u));
      const m = add(cyl(0.27, 0.27, 0.18, 8), galvD, c.x, c.y, c.z); m.rotation.order = 'YXZ'; m.rotation.y = -ang; m.rotation.z = Math.PI / 2;
    }
    if (!overhang){
      const depth = u => u <= 0 || u >= 1 ? 0 : Math.min(1, Math.sin(Math.PI * u) * 1.6) * 1.6;
      const us = [0, 0.13, 0.28, 0.42, 0.58, 0.72, 0.87, 1];
      for (const s of [-1, 1]){
        const pt = u => at(ra + L * u, (depth(u) > 0 ? s * 0.6 : 0), Y + py(u) - depth(u));
        for (let k = 0; k < us.length - 1; k++) rod(pt(us[k]), pt(us[k + 1]), 0.055, galv, 5);
        for (let k = 1; k < us.length - 1; k++){
          const uc = us[k];
          rod(at(ra + L * (uc - 0.06), 0, Y + py(uc - 0.06)), pt(uc), 0.035, galv, 4);
          rod(at(ra + L * (uc + 0.06), 0, Y + py(uc + 0.06)), pt(uc), 0.035, galv, 4);
        }
      }
      for (let k = 1; k < us.length - 1; k++){
        const uc = us[k];
        rod(at(ra + L * uc, -0.6, Y + py(uc) - depth(uc)), at(ra + L * uc, 0.6, Y + py(uc) - depth(uc)), 0.035, galv, 4);
      }
    }
    // drop hoses with goosenecks and nozzles
    const step = 1.3;
    for (let d = ra + 0.9; d < rb - 0.4; d += step){
      const u = (d - ra) / L, y = Y + py(u);
      const g = at(d, 0, y + 0.18);
      const gn = add(new THREE.TorusGeometry(0.2, 0.03, 4, 8, Math.PI), hoseM, g.x, g.y, g.z);
      gn.rotation.order = 'YXZ'; gn.rotation.y = -ang;
      const h0 = at(d, 0.2, y + 0.18), h1 = at(d, 0.2, Y + 2.4);
      rod(h0, h1, 0.02, hoseM, 4);
      add(cyl(0.04, 0.04, 0.18, 6), galvD, h1.x, h1.y - 0.07, h1.z);
      add(cyl(0.11, 0.035, 0.05, 8), mats.dark, h1.x, h1.y - 0.17, h1.z);
    }
  }

  tower(R1); tower(R2);
  span(1.2, R1, PIPE_H + 0.4, PIPE_H, false);
  span(R1, R2, PIPE_H, PIPE_H, false);
  {
    span(R2, R2 + ROVER, PIPE_H, PIPE_H + 0.15, true);
    const m0 = at(R2 - 0.2, 0, Y + PIPE_H), m1 = at(R2 - 0.2, 0, Y + PIPE_H + 1.5);
    rod(m0, m1, 0.06, galv);
    rod(m1, at(R2 + ROVER - 0.1, 0, Y + PIPE_H + 0.15), 0.018, galvD, 4);
    rod(m1, at(R2 - 2.8, 0, Y + PIPE_H + 0.35), 0.018, galvD, 4);
    const eg = at(R2 + ROVER, 0, Y + PIPE_H + 0.2);
    add(new THREE.SphereGeometry(0.15, 8, 6), galvD, eg.x, eg.y, eg.z);
    rod(eg, at(R2 + ROVER + 0.65, 0, Y + PIPE_H + 0.65), 0.06, galvD, 6);
    add(box(0.22, 0.22, 0.22, 0.02), boxM, eg.x, eg.y - 0.26, eg.z);
    // team pennant plate on the end mast
    const pm = at(R2 - 0.2, 0.0, Y + PIPE_H + 1.1);
    const pg = group(pm.x, pm.y, pm.z); pg.rotation.y = -ang;
    add(box(0.7, 0.4, 0.04, 0.01), team, 0.36, 0, 0, pg).name = 'team-flag';
  }
}});
