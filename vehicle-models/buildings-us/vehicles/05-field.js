registerVehicle({ id:'field', name:'Agricultural field', nation:'United States', role:'Crop field worked from a barn', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats} = K;
  const team = mats.team;
  const DS = THREE.DoubleSide;

  // ---------- seeded random ----------
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();

  // ---------- materials ----------
  const grass   = paint(0x6f7c3c);
  const soil    = paint(0x5b4430);
  const ridgeM  = paint(0x4b3826);
  const rutM    = M(0x463525);
  const gravel  = paint(0x9b9384);
  const gravRut = M(0x7b7366);
  const cornM   = M(0x4d7a2a, {side:DS});
  const cornM2  = M(0x5a8530, {side:DS});
  const tasselM = M(0xb7a26a, {side:DS});
  const earM    = M(0x9aa955);
  const soyM    = paint(0x5f8a33);
  const soyM2   = paint(0x52792c);
  const galv    = M(0xa8adab, {roughness:0.55, metalness:0.2});
  const galvD   = M(0x7f8584, {roughness:0.6, metalness:0.2});
  const wood    = paint(0x6e5a43);
  const woodD   = paint(0x5a4836);
  const wire    = M(0x8d8d88, {roughness:0.5, metalness:0.3});
  const concrete= paint(0xa9a59b);
  const wallM   = paint(0xd3cdbc);
  const wainM   = paint(0x5f5a52);
  const trimM   = paint(0xecebe6);
  const roofM   = paint(0x9ca1a4);
  const tyre    = mats.rubber;
  const hubM    = M(0x9c9f9a, {roughness:0.6});
  const boxM    = paint(0xb9bdb8);
  const hoseM   = M(0x2b2b2b);
  const signW   = paint(0xf0efe8);
  const tankM   = paint(0xc23a2a);
  const yelM    = paint(0xd9b23a);

  // ---------- small helpers ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  // cylinder between two points
  function rod(a, b, r, mat, seg = 6, parent){
    const d = V(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // flat box between two points (long axis a->b), w across horizontally, h vertical
  function beam(a, b, w, h, mat, parent, bev = 0.01){
    const d = V(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
    const m = add(box(L, h, w, bev), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
    m.rotation.order = 'YZX';
    m.rotation.y = Math.atan2(-d.z, d.x);
    m.rotation.z = Math.atan2(d.y, Math.hypot(d.x, d.z));
    return m;
  }
  // geometry from a flat list of triangles [[x,y,z]x3 ...]
  function triGeo(tris){
    const pos = [];
    for (const t of tris) for (const p of t) pos.push(p[0], p[1], p[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.computeVertexNormals();
    return g;
  }

  // ---------- heights ----------
  const G0 = 0.12;   // lot slab top (grass)
  const S0 = 0.20;   // soil top
  const FX = 19.4;   // fence line

  // =====================================================================
  // LOT: grass slab, tilled soil, headlands
  // =====================================================================
  const slab = add(box(40, G0, 40, 0.02), grass, 0, G0 / 2, 0); slab.name = 'lot';
  // crop soil (corn + soybeans)
  add(box(36.8, S0 - G0 + 0.01, 30.6, 0.03), soil, 0, (G0 + S0) / 2 - 0.005, 3.1);

  // ---------- layout ----------
  const CORN = {x0:-17.8, x1:12.6, z0:-11.6, z1:18.0};
  const SOY  = {x0:13.4, x1:18.0, z0:-11.6, z1:18.0};
  const PC = V(-11.5, 0, 4.5);                 // pivot centre
  const ang = 0.27, DIR = V(Math.cos(ang), 0, Math.sin(ang)), TAN = V(-Math.sin(ang), 0, Math.cos(ang));
  const R1 = 13, R2 = 26, ROVER = 3.6;
  const distC = (x, z) => Math.hypot(x - PC.x, z - PC.z);
  const nearRut = (x, z, pad) => { const d = distC(x, z); return Math.abs(d - R1) < pad || Math.abs(d - R2) < pad || d < 3.2; };

  // =====================================================================
  // CORN
  // =====================================================================
  function cornVariant(){
    const leaves = [], tas = [], ear = [];
    const n = 3;
    for (let s = 0; s < n; s++){
      const sx = (s - 1) * 0.36 + rr(-0.06, 0.06), sz = rr(-0.08, 0.08);
      const h = rr(2.05, 2.45);
      // stalk: triangular prism
      const r0 = 0.03, r1 = 0.016;
      for (let k = 0; k < 3; k++){
        const a0 = k / 3 * Math.PI * 2, a1 = (k + 1) / 3 * Math.PI * 2;
        const b0 = [sx + Math.cos(a0) * r0, 0, sz + Math.sin(a0) * r0], b1 = [sx + Math.cos(a1) * r0, 0, sz + Math.sin(a1) * r0];
        const t0 = [sx + Math.cos(a0) * r1, h, sz + Math.sin(a0) * r1], t1 = [sx + Math.cos(a1) * r1, h, sz + Math.sin(a1) * r1];
        leaves.push([b0, b1, t1], [b0, t1, t0]);
      }
      // leaves
      const nl = 7; let dir = rnd() * Math.PI * 2;
      for (let i = 0; i < nl; i++){
        const y = 0.35 + i * (h - 0.75) / (nl - 1) + rr(-0.05, 0.05);
        dir += Math.PI + rr(-0.6, 0.6);
        const L = (i < 2 ? 0.55 : i > 5 ? 0.5 : 0.8) * rr(0.85, 1.15);
        const dx = Math.cos(dir), dz = Math.sin(dir);
        const lx = -dz, lz = dx;
        const w0 = 0.035, w1 = 0.07;
        const p0 = [sx, y, sz];
        const p1 = [sx + dx * L * 0.45, y + 0.2, sz + dz * L * 0.45];
        const p2 = [sx + dx * L, y + rr(-0.15, 0.02), sz + dz * L];
        const A = (p, w) => [p[0] + lx * w, p[1] + w * 0.6, p[2] + lz * w];
        const B = (p, w) => [p[0] - lx * w, p[1] - w * 0.6, p[2] - lz * w];
        leaves.push([A(p0, w0), B(p0, w0), B(p1, w1)], [A(p0, w0), B(p1, w1), A(p1, w1)], [A(p1, w1), B(p1, w1), p2]);
      }
      // tassel: spike + branches
      const top = [sx, h + 0.36, sz];
      tas.push([[sx - 0.014, h - 0.02, sz], [sx + 0.014, h - 0.02, sz], top], [[sx, h - 0.02, sz - 0.014], [sx, h - 0.02, sz + 0.014], top]);
      for (let b = 0; b < 5; b++){
        const a = b / 5 * Math.PI * 2 + rnd(), yb = h + 0.07 + b * 0.025;
        const mid = [sx + Math.cos(a) * 0.08, yb + 0.06, sz + Math.sin(a) * 0.08];
        const tip = [sx + Math.cos(a) * 0.15, yb - 0.02, sz + Math.sin(a) * 0.15];
        tas.push([[sx, yb, sz], [sx, yb + 0.03, sz], mid], [[mid[0], mid[1] - 0.012, mid[2]], [mid[0], mid[1] + 0.012, mid[2]], tip]);
      }
      // ear on the middle stalk
      if (s === 1){
        const a = rnd() * Math.PI * 2, ey = h * 0.48;
        const c = [sx + Math.cos(a) * 0.07, ey, sz + Math.sin(a) * 0.07];
        const t = [sx + Math.cos(a) * 0.16, ey + 0.26, sz + Math.sin(a) * 0.16];
        const b0 = [sx, ey - 0.08, sz];
        const ring = [];
        for (let k = 0; k < 4; k++){ const q = k / 4 * Math.PI * 2; ring.push([c[0] + Math.cos(q) * 0.045, c[1], c[2] + Math.sin(q) * 0.045]); }
        for (let k = 0; k < 4; k++){ const j = (k + 1) % 4; ear.push([ring[k], ring[j], t], [ring[j], ring[k], b0]); }
      }
    }
    return {leaves:triGeo(leaves), tas:triGeo(tas), ear:triGeo(ear)};
  }
  const CV = []; for (let i = 0; i < 8; i++) CV.push(cornVariant());

  const cornG = group(0, S0, 0);
  const ROW = 0.95, STEP = 1.05;
  for (let z = CORN.z0 + 0.3; z <= CORN.z1 - 0.2; z += ROW){
    // planted ridge under each row
    add(box(CORN.x1 - CORN.x0, 0.06, 0.32, 0.02), ridgeM, (CORN.x0 + CORN.x1) / 2, 0.02, z, cornG);
    for (let x = CORN.x0 + 0.5; x <= CORN.x1 - 0.4; x += STEP){
      const xx = x + rr(-0.12, 0.12);
      if (nearRut(xx, z, 0.72)) continue;
      const v = CV[Math.floor(rnd() * CV.length)];
      const g = group(xx, 0, z, cornG);
      g.rotation.y = rnd() < 0.5 ? 0 : Math.PI;
      g.scale.y = rr(0.92, 1.06);
      add(v.leaves, rnd() < 0.3 ? cornM2 : cornM, 0, 0, 0, g);
      add(v.tas, tasselM, 0, 0, 0, g);
      if (rnd() < 0.55) add(v.ear, earM, 0, 0, 0, g);
    }
  }
  // wheel ruts of the pivot towers (two tyre tracks per circle), bare soil
  const inCrop = (x, z) => x > CORN.x0 + 0.2 && x < SOY.x1 - 0.2 && z > CORN.z0 + 0.2 && z < CORN.z1 - 0.2;
  for (const R of [R1, R2]){
    for (const off of [-0.32, 0.32]){
      const N = 360, ok = [];
      for (let i = 0; i < N; i++){ const t = (i + 0.5) / N * Math.PI * 2; ok.push(inCrop(PC.x + Math.cos(t) * R, PC.z - Math.sin(t) * R)); }
      let i = 0;
      while (i < N){
        if (!ok[i]){ i++; continue; }
        let j = i; while (j < N && ok[j]) j++;
        const ring = new THREE.RingGeometry(R + off - 0.15, R + off + 0.15, Math.max(2, j - i), 1, i / N * Math.PI * 2, (j - i) / N * Math.PI * 2);
        const m = add(ring, rutM, PC.x, S0 + 0.012, PC.z);
        m.rotation.x = -Math.PI / 2;
        i = j;
      }
    }
  }

  // =====================================================================
  // SOYBEANS (edge strip)
  // =====================================================================
  // one row segment = a lumpy hedge of overlapping leaf clusters (built along local z)
  function soyGeo(len){
    const tris = [];
    const n = Math.round(len / 0.32);
    for (let i = 0; i < n; i++){
      const g0 = new THREE.IcosahedronGeometry(rr(0.2, 0.27), 0), g = g0.index ? g0.toNonIndexed() : g0;
      g.scale(rr(1.0, 1.4), rr(0.9, 1.25), rr(1.0, 1.3));
      g.translate(rr(-0.08, 0.08), rr(0.3, 0.42), -len / 2 + (i + 0.5) * len / n);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k += 3) tris.push([0, 1, 2].map(j => [p.getX(k + j), Math.max(0.02, p.getY(k + j)), p.getZ(k + j)]));
    }
    return triGeo(tris);
  }
  const soyGeos = []; for (let i = 0; i < 5; i++) soyGeos.push(soyGeo(1.9));
  for (let x = SOY.x0 + 0.3; x <= SOY.x1 - 0.2; x += 0.76){
    add(box(0.34, 0.06, SOY.z1 - SOY.z0, 0.02), ridgeM, x, S0 + 0.02, (SOY.z0 + SOY.z1) / 2);
    for (let z = SOY.z0 + 1.0; z <= SOY.z1 - 0.9; z += 1.85){
      if (nearRut(x, z, 1.1)) continue;
      const m = add(soyGeos[Math.floor(rnd() * soyGeos.length)], rnd() < 0.4 ? soyM2 : soyM, x, S0, z);
      if (rnd() < 0.5) m.rotation.y = Math.PI;
    }
  }

  // =====================================================================
  // GRAVEL ACCESS TRACK + shed apron
  // =====================================================================
  const TZ = -15.7, TW = 3.8;
  add(box(30.2, 0.05, TW, 0.02), gravel, 4.9, G0 + 0.02, TZ);
  add(box(4.2, 0.05, 6.4, 0.02), gravel, -8.0, G0 + 0.02, -15.8);
  for (const o of [-0.85, 0.85]) add(box(30.0, 0.02, 0.42, 0.005), gravRut, 4.9, G0 + 0.05, TZ + o);

  // =====================================================================
  // FENCE: wooden posts + barbed wire, team top board on the two side lines
  // =====================================================================
  const POSTH = 1.35;
  const GATE = {z0:-17.75, z1:-13.65};
  function post(x, z, big){
    const r = big ? 0.1 : 0.065;
    const p = add(cyl(r * 0.9, r, POSTH + (big ? 0.15 : 0), 7), big ? woodD : wood, x, G0 + (POSTH + (big ? 0.15 : 0)) / 2, z);
    add(cyl(r * 0.6, r * 0.9, 0.04, 7), woodD, x, G0 + POSTH + (big ? 0.15 : 0) + 0.02, z); // weathered top
    return p;
  }
  // a line of fence from a to b (in x,z), along one axis
  function fenceLine(a, b, teamBoard, skip){
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.round(L / 2.5), dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n;
    const nx = -dz / (L / n), nz = dx / (L / n); // normal (inward for our winding)
    for (let i = 0; i <= n; i++){
      const x = a[0] + dx * i, z = a[1] + dz * i;
      if (skip && skip(x, z, false)) continue;
      post(x, z, i === 0 || i === n);
      if (i === n) break;
      const x2 = x + dx, z2 = z + dz;
      if (skip && skip((x + x2) / 2, (z + z2) / 2, true)) continue;
      for (const h of [0.5, 0.82, 1.14]){
        beam(V(x, G0 + h, z), V(x2, G0 + h, z2), 0.02, 0.02, wire, undefined, 0);
      }
      if (teamBoard){
        const sx = dx / (L / n), sz = dz / (L / n);
        const bd = beam(V(x + sx * 0.12 + nx * 0.09, G0 + POSTH - 0.12, z + sz * 0.12 + nz * 0.09),
                        V(x2 - sx * 0.12 + nx * 0.09, G0 + POSTH - 0.12, z2 - sz * 0.12 + nz * 0.09), 0.04, 0.2, team, undefined, 0.01);
        bd.name = 'team-rail';
      }
    }
  }
  const E = FX;
  fenceLine([-E, -E], [E, -E], true);            // left side (-Z)
  fenceLine([E, E], [-E, E], true);              // right side (+Z)
  fenceLine([-E, E], [-E, -E], false);           // back (-X)
  fenceLine([E, -E], [E, GATE.z0 - 0.15], false);   // front, either side of the gate
  fenceLine([E, GATE.z1 + 0.15], [E, E], false);
  // corner H-braces
  for (const [cx, cz, sx, sz] of [[-E, -E, 1, 0], [-E, -E, 0, 1], [E, -E, -1, 0], [-E, E, 1, 0], [-E, E, 0, -1], [E, E, -1, 0], [E, E, 0, -1]]){
    const bx = cx + sx * 2.5, bz = cz + sz * 2.5;
    rod(V(cx + sx * 0.08, G0 + 1.0, cz + sz * 0.08), V(bx - sx * 0.06, G0 + 1.0, bz - sz * 0.06), 0.05, wood);
    rod(V(cx + sx * 0.06, G0 + 1.05, cz + sz * 0.06), V(bx - sx * 0.05, G0 + 0.12, bz - sz * 0.05), 0.02, wire, 4);
  }

  // ---------- farm gate (galvanised tube) ----------
  {
    const gx = E;
    const za = GATE.z0, zb = GATE.z1 - 0.05, y0 = G0 + 0.22, y1 = G0 + 1.25;
    rod(V(gx - 0.12, y0, za), V(gx - 0.12, y1, za), 0.03, galv);           // hinge stile
    rod(V(gx - 0.12, y0, zb), V(gx - 0.12, y1, zb), 0.03, galv);           // latch stile
    for (let i = 0; i < 5; i++){
      const y = y0 + i * (y1 - y0) / 4;
      rod(V(gx - 0.12, y, za), V(gx - 0.12, y, zb), 0.024, galv);
    }
    rod(V(gx - 0.12, y0, za + 0.05), V(gx - 0.12, y1, za + 1.6), 0.018, galv);
    rod(V(gx - 0.12, y1, za + 0.05), V(gx - 0.12, y0, za + 1.6), 0.018, galv);
    for (const y of [y0 + 0.15, y1 - 0.15]) add(box(0.12, 0.06, 0.06, 0.01), galvD, gx - 0.06, y, GATE.z0 - 0.08); // hinges
    // chain + latch
    add(box(0.1, 0.18, 0.1, 0.01), galvD, gx - 0.07, G0 + 1.0, GATE.z1 + 0.05);
    // blank sign on the gate
    add(box(0.02, 0.32, 0.5, 0.005), signW, gx - 0.15, G0 + 0.98, za + 2.6);
  }

  // =====================================================================
  // CENTRE-PIVOT IRRIGATION
  // =====================================================================
  const Y = S0;  // pivot stands on soil
  const at = (r, t, y) => V(PC.x + DIR.x * r + TAN.x * t, y, PC.z + DIR.z * r + TAN.z * t);
  const PIPE_H = 3.95;
  // ---- pivot point (centre tower) ----
  {
    const pad = add(box(2.8, 0.25, 2.8, 0.03), concrete, PC.x, Y + 0.12, PC.z);
    pad.rotation.y = -ang;
    const top = Y + PIPE_H + 0.35, legs = [];
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){
      const bot = at(a * 1.15, b * 1.15, Y + 0.25), tp = at(a * 0.22, b * 0.22, top);
      legs.push([bot, tp]);
      rod(bot, tp, 0.06, galv);
      const foot = add(box(0.3, 0.06, 0.3, 0.01), galvD, bot.x, Y + 0.28, bot.z); foot.rotation.y = -ang;
    }
    const lerp = (p, q, t) => V(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t);
    // horizontal braces + diagonals
    const order = [0, 1, 3, 2];
    for (let i = 0; i < 4; i++){
      const A = legs[order[i]], B = legs[order[(i + 1) % 4]];
      for (const t of [0.3, 0.65]) rod(lerp(A[0], A[1], t), lerp(B[0], B[1], t), 0.03, galv);
      rod(lerp(A[0], A[1], 0.05), lerp(B[0], B[1], 0.3), 0.022, galv);
      rod(lerp(A[0], A[1], 0.3), lerp(B[0], B[1], 0.65), 0.022, galv);
    }
    // riser pipe, elbow, swivel
    rod(V(PC.x, Y + 0.25, PC.z), V(PC.x, top + 0.2, PC.z), 0.11, galv, 10);
    add(cyl(0.2, 0.2, 0.18, 10), galvD, PC.x, Y + 0.45, PC.z);            // flange
    add(cyl(0.17, 0.17, 0.25, 10), galvD, PC.x, top - 0.1, PC.z);          // swivel
    add(new THREE.SphereGeometry(0.16, 10, 6), galv, PC.x, top + 0.2, PC.z); // elbow
    rod(V(PC.x, top + 0.2, PC.z), at(1.2, 0, top + 0.05), 0.1, galv, 10);
    // collector ring box on top
    add(box(0.32, 0.45, 0.32, 0.02), boxM, PC.x, top + 0.55, PC.z);
    add(cyl(0.02, 0.02, 0.5, 5), galvD, PC.x, top + 1.0, PC.z);
    // control panel on its own stand
    const cp = at(-0.4, -1.55, 0);
    rod(V(cp.x, Y + 0.25, cp.z), V(cp.x, Y + 1.9, cp.z), 0.045, galvD);
    const panel = add(box(0.35, 0.75, 0.6, 0.02), boxM, cp.x, Y + 1.45, cp.z); panel.rotation.y = -ang;
    const lid = add(box(0.45, 0.04, 0.7, 0.01), galvD, cp.x, Y + 1.85, cp.z); lid.rotation.y = -ang;
    const conduit = rod(V(cp.x, Y + 0.25, cp.z), V(cp.x, Y + 1.1, cp.z), 0.03, hoseM);
    conduit.position.add(TAN.clone().multiplyScalar(0.06));
    // team bands across the two side faces of the tower
    const tilt = Math.atan2(0.93, 4.05);
    for (const s of [1, -1]){
      const hy = 2.25, k = (hy - 0.25) / (PIPE_H + 0.1), hw = 1.15 - 0.93 * k;
      const p = at(0, s * (hw + 0.07), Y + hy);
      const bg = group(p.x, p.y, p.z); bg.rotation.y = -ang;
      const b1 = add(box(2 * hw + 0.1, 0.36, 0.04, 0.01), team, 0, 0, 0, bg); b1.rotation.x = -s * tilt; b1.name = 'team-band';
      for (const e of [-1, 1]) add(box(0.06, 0.06, 0.06, 0.01), galvD, e * (hw - 0.1), 0, -s * 0.03, bg); // clamps
    }
  }

  // ---- drive tower ----
  function tower(r){
    const yb = Y + 0.95;
    // base beam along the wheel track (tangent)
    beam(at(r, -2.05, yb), at(r, 2.05, yb), 0.18, 0.2, galv, undefined, 0.02);
    for (const s of [-1, 1]){
      // wheel + gearbox
      const wc = at(r + 0.42, s * 2.0, Y + 0.6);
      const wg = group(wc.x, wc.y, wc.z); wg.rotation.y = -ang;   // local x = span dir, z = track dir
      add(cyl(0.56, 0.56, 0.36, 14), tyre, 0, 0, 0, wg).rotation.z = Math.PI / 2;
      // tread lugs (chevrons)
      for (let k = 0; k < 14; k++){
        const a = k / 14 * Math.PI * 2;
        for (const e of [-1, 1]){
          const lug = add(box(0.2, 0.06, 0.09, 0.01), tyre, e * 0.09, Math.sin(a) * 0.57, Math.cos(a) * 0.57, wg);
          lug.rotation.x = -a; lug.rotation.y = e * 0.5;
        }
      }
      add(cyl(0.3, 0.3, 0.4, 10), hubM, 0, 0, 0, wg).rotation.z = Math.PI / 2;
      for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2; add(cyl(0.025, 0.025, 0.44, 5), galvD, 0, Math.sin(a) * 0.2, Math.cos(a) * 0.2, wg).rotation.z = Math.PI / 2; }
      const gb = at(r + 0.16, s * 2.0, Y + 0.72);
      const gbx = add(box(0.24, 0.34, 0.3, 0.02), galvD, gb.x, gb.y, gb.z); gbx.rotation.y = -ang;
      rod(at(r, s * 2.0, yb), gb, 0.05, galvD);
      // legs up to the span joint
      for (const f of [-1, 1]){
        rod(at(r, s * 1.9, yb + 0.05), at(r + f * 0.35, s * 0.18, Y + PIPE_H - 0.1), 0.05, galv);
      }
      // drive shaft from centre motor
      rod(at(r, s * 0.25, yb + 0.22), at(r + 0.12, s * 1.9, Y + 0.72), 0.025, galvD);
    }
    // cross braces
    for (const t of [0.35, 0.65]){
      const y = yb + 0.05 + (Y + PIPE_H - 0.1 - yb - 0.05) * t, w = 1.9 - (1.9 - 0.18) * t;
      rod(at(r - 0.35 * t, -w, y), at(r - 0.35 * t, w, y), 0.025, galv);
      rod(at(r + 0.35 * t, -w, y), at(r + 0.35 * t, w, y), 0.025, galv);
    }
    // centre drive motor + tower box
    const mc = at(r, 0, yb + 0.25), mot = add(box(0.4, 0.32, 0.42, 0.03), galvD, mc.x, mc.y, mc.z); mot.rotation.y = -ang;
    add(cyl(0.12, 0.12, 0.3, 8), boxM, mc.x, mc.y + 0.25, mc.z);
    const tb = at(r - 0.22, -1.05, Y + 1.95);
    const tbx = add(box(0.18, 0.42, 0.34, 0.02), boxM, tb.x, tb.y, tb.z); tbx.rotation.y = -ang;
    rod(at(r - 0.12, -1.05, Y + 1.7), at(r - 0.04, -0.98, Y + 1.7), 0.02, galvD);
    // joint at the top
    const jt = at(r, 0, Y + PIPE_H);
    add(new THREE.SphereGeometry(0.17, 10, 6), galvD, jt.x, jt.y, jt.z);
    beam(at(r - 0.4, 0, Y + PIPE_H - 0.12), at(r + 0.4, 0, Y + PIPE_H - 0.12), 0.5, 0.08, galv);
  }

  // ---- span between radii ra and rb ----
  function span(ra, rb, ha, hb, overhang){
    const L = rb - ra;
    const py = u => ha + (hb - ha) * u + (overhang ? 0 : 0.45 * Math.sin(Math.PI * u));
    const N = 8;
    for (let i = 0; i < N; i++){
      const u0 = i / N, u1 = (i + 1) / N;
      rod(at(ra + L * u0, 0, Y + py(u0)), at(ra + L * u1, 0, Y + py(u1)), overhang ? 0.08 : 0.1, galv, 8);
    }
    // couplers
    for (let i = 1; i < N; i += 2){
      const u = i / N, c = at(ra + L * u, 0, Y + py(u));
      const m = add(cyl(0.13, 0.13, 0.14, 8), galvD, c.x, c.y, c.z); m.rotation.order = 'YXZ'; m.rotation.y = -ang; m.rotation.z = Math.PI / 2;
    }
    if (!overhang){
      // underslung truss: two chords
      const depth = u => u <= 0 || u >= 1 ? 0 : Math.min(1, Math.sin(Math.PI * u) * 1.6) * 1.55;
      const us = [0, 0.15, 0.32, 0.5, 0.68, 0.85, 1];
      for (const s of [-1, 1]){
        const pt = u => at(ra + L * u, (depth(u) > 0 ? s * 0.55 : 0), Y + py(u) - depth(u));
        for (let k = 0; k < us.length - 1; k++) rod(pt(us[k]), pt(us[k + 1]), 0.028, galv, 5);
        // diagonals (V pattern) pipe <-> chord
        for (let k = 1; k < us.length - 1; k++){
          const uc = us[k];
          rod(at(ra + L * (uc - 0.08), 0, Y + py(uc - 0.08)), pt(uc), 0.02, galv, 4);
          rod(at(ra + L * (uc + 0.08), 0, Y + py(uc + 0.08)), pt(uc), 0.02, galv, 4);
        }
      }
      // ties across chords
      for (let k = 1; k < us.length - 1; k++){
        const uc = us[k];
        rod(at(ra + L * uc, -0.55, Y + py(uc) - depth(uc)), at(ra + L * uc, 0.55, Y + py(uc) - depth(uc)), 0.02, galv, 4);
      }
    }
    // drop hoses with goosenecks and nozzles
    const step = 1.5;
    for (let d = ra + 1.0; d < rb - 0.5; d += step){
      const u = (d - ra) / L, y = Y + py(u);
      const g = at(d, 0, y + 0.08);
      const gn = add(new THREE.TorusGeometry(0.11, 0.018, 4, 8, Math.PI), hoseM, g.x, g.y, g.z);
      gn.rotation.order = 'YXZ'; gn.rotation.y = -ang;
      const h0 = at(d, 0.11, y + 0.08), h1 = at(d, 0.11, Y + 1.25);
      rod(h0, h1, 0.016, hoseM, 4);
      add(cyl(0.035, 0.035, 0.16, 6), galvD, h1.x, h1.y - 0.06, h1.z);              // weight
      add(cyl(0.09, 0.03, 0.04, 8), mats.dark, h1.x, h1.y - 0.15, h1.z);           // nozzle pad
    }
  }

  tower(R1); tower(R2);
  span(1.2, R1, PIPE_H + 0.4, PIPE_H, false);
  span(R1, R2, PIPE_H, PIPE_H, false);
  // overhang with cable stays and end gun
  {
    span(R2, R2 + ROVER, PIPE_H, PIPE_H + 0.15, true);
    const m0 = at(R2 - 0.2, 0, Y + PIPE_H), m1 = at(R2 - 0.2, 0, Y + PIPE_H + 1.3);
    rod(m0, m1, 0.05, galv);
    rod(m1, at(R2 + ROVER - 0.1, 0, Y + PIPE_H + 0.15), 0.015, galvD, 4);
    rod(m1, at(R2 - 2.6, 0, Y + PIPE_H + 0.3), 0.015, galvD, 4);
    const eg = at(R2 + ROVER, 0, Y + PIPE_H + 0.2);
    add(new THREE.SphereGeometry(0.12, 8, 6), galvD, eg.x, eg.y, eg.z);
    rod(eg, at(R2 + ROVER + 0.55, 0, Y + PIPE_H + 0.55), 0.05, galvD, 6);       // end gun barrel
    add(box(0.18, 0.18, 0.18, 0.02), boxM, eg.x, eg.y - 0.22, eg.z);             // booster valve
  }

  // =====================================================================
  // EQUIPMENT SHED (steel pole building) — corner -X/-Z
  // =====================================================================
  {
    const x0 = -19.0, x1 = -10.0, z0 = -19.0, z1 = -12.6;
    const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const EAVE = 3.7, RISE = D / 2 * 0.33;
    add(box(W + 0.3, 0.15, D + 0.3, 0.02), concrete, cx, G0 + 0.075, cz);
    const yb = G0 + 0.15;
    // walls
    add(box(W, EAVE, D, 0.02), wallM, cx, yb + EAVE / 2, cz).name = 'shed';
    // gable triangles
    for (const sx of [x0, x1]){
      const s = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, RISE)]);
      const g = new THREE.ExtrudeGeometry(s, {depth:0.12, bevelEnabled:false});
      const m = add(g, wallM, sx + (sx < cx ? 0.0 : -0.12), yb + EAVE, cz);
      m.position.x = sx < cx ? sx + 0.12 : sx;
      m.rotation.y = -Math.PI / 2;
    }
    // roof planes
    const slope = Math.atan2(RISE, D / 2), rl = Math.hypot(RISE, D / 2) + 0.45;
    for (const s of [-1, 1]){
      const r = add(box(W + 0.6, 0.08, rl, 0.01), roofM, cx, yb + EAVE + RISE + 0.06 - (rl / 2) * Math.sin(slope), cz + s * (rl / 2) * Math.cos(slope));
      r.rotation.x = s * slope;
      const nrm = V(0, Math.cos(slope), s * Math.sin(slope));
      // roof ribs
      for (let k = 0; k < 24; k++){
        const xx = x0 - 0.2 + (k + 0.5) * (W + 0.4) / 24;
        const rib = add(box(0.05, 0.05, rl, 0), roofM, xx, 0, 0);
        rib.position.copy(r.position); rib.position.x = xx;
        rib.position.addScaledVector(nrm, 0.06);
        rib.rotation.x = s * slope;
      }
      // eave trim + gutter
      const ez = cz + s * (D / 2 + 0.3);
      add(box(W + 0.6, 0.12, 0.14, 0.02), trimM, cx, yb + EAVE - 0.02, ez);
      // team fascia band (segmented) on each long wall
      for (let k = 0; k < 5; k++){
        const bx = x0 + 0.5 + k * (W - 1.0) / 5 + 0.08;
        const t = add(box((W - 1.0) / 5 - 0.16, 0.45, 0.05, 0.01), team, bx + ((W - 1.0) / 5 - 0.16) / 2, yb + EAVE - 0.45, cz + s * (D / 2 + 0.03));
        t.name = 'team-band';
      }
      // downspouts
      for (const dx of [x0 + 0.25, x1 - 0.25]){
        add(box(0.1, EAVE - 0.05, 0.1, 0.01), trimM, dx, yb + (EAVE - 0.05) / 2, cz + s * (D / 2 + 0.2));
        add(box(0.1, 0.1, 0.25, 0.01), trimM, dx, yb + EAVE - 0.1, cz + s * (D / 2 + 0.1));
        add(box(0.12, 0.06, 0.3, 0.01), trimM, dx, yb + 0.06, cz + s * (D / 2 + 0.32));
      }
    }
    // ridge cap + ridge vents
    add(box(W + 0.6, 0.12, 0.45, 0.02), trimM, cx, yb + EAVE + RISE + 0.1, cz);
    for (const vx of [cx - 2.5, cx + 2.5]){
      add(box(1.2, 0.25, 0.6, 0.03), roofM, vx, yb + EAVE + RISE + 0.28, cz);
      add(box(1.3, 0.06, 0.8, 0.01), trimM, vx, yb + EAVE + RISE + 0.43, cz);
    }
    // wall ribs (vertical) + wainscot
    for (const s of [-1, 1]){
      add(box(W + 0.02, 0.9, 0.06, 0.01), wainM, cx, yb + 0.45, cz + s * (D / 2 + 0.01));
      for (let k = 0; k < 26; k++){
        const xx = x0 + (k + 0.5) * W / 26;
        add(box(0.04, EAVE - 0.95, 0.05, 0), wallM, xx, yb + 0.9 + (EAVE - 0.95) / 2 - 0.02, cz + s * (D / 2 + 0.025));
      }
    }
    for (const sx of [x0, x1]){
      const o = sx < cx ? -1 : 1;
      add(box(0.06, 0.9, D + 0.02, 0.01), wainM, sx + o * 0.01, yb + 0.45, cz);
      // corner trims
      for (const s of [-1, 1]) add(box(0.14, EAVE, 0.14, 0.01), trimM, sx, yb + EAVE / 2, cz + s * D / 2);
    }
    // gable-end ribs + rake trim
    for (const sx of [x0, x1]){
      const o = sx < cx ? -1 : 1;
      for (let k = 0; k < 20; k++){
        const zz = z0 + (k + 0.5) * D / 20;
        const top = EAVE + RISE * (1 - Math.abs(zz - cz) / (D / 2)) - 0.08;
        let lo = 0.9;
        if (o > 0 && Math.abs(zz - cz) < 2.5) lo = 3.4;
        if (top - lo < 0.1) continue;
        add(box(0.05, top - lo, 0.04, 0), wallM, sx + o * 0.025, yb + (lo + top) / 2, zz);
      }
      for (const s of [-1, 1]){
        const rk = add(box(0.1, 0.14, Math.hypot(D / 2 + 0.3, RISE + 0.1), 0.01), trimM, sx + o * 0.32, yb + EAVE + RISE / 2 + 0.05, cz + s * (D / 4 + 0.15));
        rk.rotation.x = s * Math.atan2(RISE, D / 2);
      }
      // gable louvre vent
      add(box(0.06, 0.5, 0.7, 0.01), trimM, sx + o * 0.05, yb + EAVE + RISE * 0.45, cz);
      for (let k = 0; k < 4; k++) add(box(0.05, 0.04, 0.6, 0), wainM, sx + o * 0.09, yb + EAVE + RISE * 0.45 - 0.18 + k * 0.12, cz);
    }
    // big sliding doors on the front gable (+X)
    const dW = 2.4;
    for (const s of [-1, 1]){
      const dz = cz + s * (dW / 2 + 0.02);
      add(box(0.08, 3.1, dW, 0.01), wallM, x1 + 0.06, yb + 1.55, dz);
      // trim frame + X brace
      const fx = x1 + 0.11;
      add(box(0.04, 0.1, dW, 0), trimM, fx, yb + 3.05, dz);
      add(box(0.04, 0.1, dW, 0), trimM, fx, yb + 0.08, dz);
      add(box(0.04, 3.1, 0.1, 0), trimM, fx, yb + 1.55, dz - dW / 2 + 0.05);
      add(box(0.04, 3.1, 0.1, 0), trimM, fx, yb + 1.55, dz + dW / 2 - 0.05);
      add(box(0.04, 0.1, dW, 0), trimM, fx, yb + 1.55, dz);
      for (const sg of [-1, 1]){
        const xb = add(box(0.04, 0.09, Math.hypot(dW - 0.15, 1.45), 0), trimM, fx, yb + 0.8, dz);
        xb.rotation.x = sg * Math.atan2(1.45, dW - 0.15);
        const xb2 = add(box(0.04, 0.09, Math.hypot(dW - 0.15, 1.45), 0), trimM, fx, yb + 2.3, dz);
        xb2.rotation.x = sg * Math.atan2(1.45, dW - 0.15);
      }
      add(box(0.12, 0.08, 0.2, 0.01), galvD, fx + 0.03, yb + 1.4, dz - s * (dW / 2 - 0.25)); // handle
      // rollers
      for (const rz of [dz - dW / 3, dz + dW / 3]) add(cyl(0.07, 0.07, 0.06, 8), galvD, x1 + 0.12, yb + 3.15, rz).rotation.z = Math.PI / 2;
    }
    add(box(0.14, 0.14, dW * 2 + 1.0, 0.01), galvD, x1 + 0.1, yb + 3.25, cz);   // door track
    // walk door + light on the +Z side
    add(box(0.95, 2.1, 0.06, 0.01), trimM, x1 - 1.4, yb + 1.05, z1 + 0.04);
    add(box(0.08, 0.08, 0.1, 0.01), galvD, x1 - 1.05, yb + 1.0, z1 + 0.09);
    add(box(0.3, 0.18, 0.25, 0.02), galvD, x1 - 1.4, yb + 2.5, z1 + 0.15);
    add(box(0.22, 0.06, 0.18, 0.01), mats.lamp, x1 - 1.4, yb + 2.39, z1 + 0.18);
    // windows on the +Z side
    for (const wx of [x0 + 2.0, x0 + 4.4]){
      add(box(1.2, 0.8, 0.05, 0.01), trimM, wx, yb + 2.2, z1 + 0.04);
      add(box(1.05, 0.65, 0.04, 0.01), mats.glass, wx, yb + 2.2, z1 + 0.07);
      add(box(0.04, 0.65, 0.05, 0), trimM, wx, yb + 2.2, z1 + 0.08);
      add(box(1.3, 0.06, 0.12, 0.01), trimM, wx, yb + 1.78, z1 + 0.08);
    }
  }

  // ---------- overhead farm fuel tank on stand ----------
  {
    const tx = -7.2, tz = -18.55, ty = G0 + 1.75;
    for (const [lx, lz] of [[-0.8, -0.38], [-0.8, 0.38], [0.8, -0.38], [0.8, 0.38]]){
      rod(V(tx + lx * 1.1, G0, tz + lz * 1.3), V(tx + lx * 0.85, ty - 0.45, tz + lz), 0.04, galvD);
      add(box(0.2, 0.04, 0.2, 0.01), galvD, tx + lx * 1.1, G0 + 0.02, tz + lz * 1.3);
    }
    beam(V(tx - 0.95, ty - 0.45, tz), V(tx + 0.95, ty - 0.45, tz), 0.9, 0.08, galvD);
    const tk = add(cyl(0.55, 0.55, 2.2, 14), tankM, tx, ty + 0.1, tz); tk.rotation.z = Math.PI / 2;
    for (const e of [-1.12, 1.12]) add(cyl(0.5, 0.5, 0.06, 14), tankM, tx + e, ty + 0.1, tz).rotation.z = Math.PI / 2;
    add(cyl(0.1, 0.1, 0.18, 8), galvD, tx - 0.4, ty + 0.72, tz);                 // fill cap
    add(cyl(0.04, 0.04, 0.35, 6), galvD, tx + 0.5, ty + 0.8, tz);                // vent
    rod(V(tx + 0.9, ty - 0.35, tz), V(tx + 0.9, G0 + 1.0, tz + 0.2), 0.03, hoseM); // hose
    add(box(0.12, 0.25, 0.08, 0.01), galvD, tx + 0.9, G0 + 0.92, tz + 0.22);     // nozzle
  }

  // ---------- yard light pole by the shed ----------
  {
    const px = -9.3, pz = -12.9;
    add(cyl(0.11, 0.14, 7.5, 8), wood, px, G0 + 3.75, pz);
    rod(V(px, G0 + 6.9, pz), V(px + 1.1, G0 + 7.15, pz - 0.6), 0.035, galvD);
    add(box(0.45, 0.16, 0.3, 0.03), galvD, px + 1.2, G0 + 7.05, pz - 0.65);
    add(box(0.35, 0.05, 0.22, 0.01), mats.lamp, px + 1.2, G0 + 6.95, pz - 0.65);
    add(cyl(0.25, 0.25, 0.7, 10), galvD, px - 0.3, G0 + 6.3, pz);              // transformer can
    add(box(0.1, 0.3, 0.1, 0.01), galvD, px - 0.15, G0 + 6.3, pz);
    add(box(1.4, 0.1, 0.12, 0.01), woodD, px, G0 + 7.3, pz);                   // crossarm
    for (const o of [-0.6, 0, 0.6]) add(cyl(0.04, 0.05, 0.14, 6), mats.lamp, px + o, G0 + 7.42, pz);
  }

  // ---------- seed-plot signs along the track (blank) ----------
  for (const sx of [-2, 4, 10]){
    const sz = -13.1;
    for (const o of [-0.5, 0.5]) add(box(0.06, 1.3, 0.06, 0.01), galvD, sx + o, G0 + 0.65, sz);
    add(box(1.3, 0.55, 0.04, 0.01), signW, sx, G0 + 1.05, sz - 0.05);
    add(box(1.3, 0.12, 0.045, 0.005), yelM, sx, G0 + 1.22, sz - 0.055);
    add(box(0.9, 0.06, 0.05, 0.005), mats.dark, sx, G0 + 1.0, sz - 0.07);
    add(box(0.6, 0.05, 0.05, 0.005), mats.dark, sx - 0.15, G0 + 0.9, sz - 0.07);
  }

  // ---------- full-size pickup parked on the shed apron ----------
  {
    const T = group(-5.8, G0 + 0.07, -13.95);         // faces +X
    const bodyM = paint(0xe9e9e4), blk = M(0x202224), chrome = M(0xb9bcbc, {roughness:0.4});
    const WR = 0.4, wy = WR - 0.07;
    for (const wx of [-1.75, 1.75]) for (const s of [-1, 1]){
      add(cyl(WR, WR, 0.3, 14), tyre, wx, wy, s * 0.83, T).rotation.x = Math.PI / 2;
      add(cyl(0.24, 0.24, 0.32, 10), chrome, wx, wy, s * 0.83, T).rotation.x = Math.PI / 2;
      add(cyl(0.07, 0.07, 0.34, 6), blk, wx, wy, s * 0.83, T).rotation.x = Math.PI / 2;
    }
    add(box(5.2, 0.22, 1.25, 0.03), blk, 0, 0.42, 0, T);                       // frame
    for (const wx of [-1.75, 1.75]) add(cyl(0.06, 0.06, 1.5, 6), blk, wx, wy, 0, T).rotation.x = Math.PI / 2; // axles
    // cab + hood
    add(box(1.7, 0.75, 1.95, 0.06), bodyM, 2.15, 0.95, 0, T);                  // hood / front end
    add(box(2.6, 0.75, 1.95, 0.06), bodyM, 0.0, 0.95, 0, T);                   // cab lower
    K.frustum([[-1.25, -0.95], [1.25, -0.95], [1.25, 0.95], [-1.25, 0.95]],
              [[-1.15, -0.82], [0.75, -0.82], [0.75, 0.82], [-1.15, 0.82]], 1.32, 1.98, bodyM, T);
    // glass
    const wsh = add(box(0.06, 0.55, 1.6, 0.01), mats.glass, 1.06, 1.63, 0, T); wsh.rotation.z = 0.68;
    add(box(0.05, 0.5, 1.6, 0.01), mats.glass, -1.21, 1.65, 0, T);
    for (const s of [-1, 1]) for (const gx of [-0.65, 0.45]){
      const g = add(box(0.95, 0.48, 0.04, 0.01), mats.glass, gx, 1.64, s * 0.9, T); g.rotation.x = s * 0.07;
    }
    // bed
    add(box(2.1, 0.12, 1.9, 0.02), blk, -2.45, 0.6, 0, T);
    for (const s of [-1, 1]) add(box(2.1, 0.62, 0.08, 0.02), bodyM, -2.45, 0.95, s * 0.93, T);
    add(box(0.08, 0.62, 1.9, 0.02), bodyM, -3.47, 0.95, 0, T);                // tailgate
    for (const s of [-1, 1]) add(box(2.1, 0.05, 0.12, 0.01), blk, -2.45, 1.27, s * 0.93, T); // bed rails
    // bumpers, grille, lights
    add(box(0.22, 0.25, 2.0, 0.04), chrome, 3.05, 0.6, 0, T);
    add(box(0.2, 0.22, 1.95, 0.04), chrome, -3.55, 0.6, 0, T);
    add(box(0.06, 0.45, 1.2, 0.02), blk, 3.02, 0.98, 0, T);
    for (let k = 0; k < 3; k++) add(box(0.03, 0.04, 1.15, 0), chrome, 3.06, 0.84 + k * 0.14, 0, T);
    for (const s of [-1, 1]){
      add(box(0.06, 0.2, 0.3, 0.02), mats.lamp, 3.02, 1.05, s * 0.78, T);
      add(box(0.06, 0.35, 0.18, 0.02), mats.red, -3.5, 1.0, s * 0.85, T);
      // mirrors
      add(box(0.12, 0.06, 0.25, 0.01), blk, 1.0, 1.35, s * 1.05, T);
      add(box(0.08, 0.28, 0.08, 0.01), blk, 0.95, 1.45, s * 1.17, T);
      // wheel arches + door lines + handles + steps
      for (const wx of [-1.75, 1.75]) add(box(1.0, 0.12, 0.08, 0.02), blk, wx, 0.82, s * 0.98, T);
      add(box(0.03, 0.62, 0.02, 0), blk, 0.1, 1.0, s * 0.985, T);
      add(box(0.03, 0.62, 0.02, 0), blk, 1.2, 1.0, s * 0.985, T);
      for (const hx of [0.0, 1.05]) add(box(0.16, 0.04, 0.03, 0), chrome, hx, 1.18, s * 0.99, T);
      add(box(2.2, 0.06, 0.16, 0.01), blk, 0.3, 0.52, s * 1.0, T);
    }
  }

  // ---------- fence-row weeds (tall grass tufts along the fence lines) ----------
  {
    const tuft = [];
    for (let v = 0; v < 4; v++){
      const tris = [];
      for (let k = 0; k < 7; k++){
        const a = rnd() * Math.PI * 2, h = rr(0.35, 0.7), lean = rr(0.05, 0.2);
        const bx = Math.cos(a) * 0.1, bz = Math.sin(a) * 0.1, w = 0.04;
        tris.push([[bx - Math.sin(a) * w, 0, bz + Math.cos(a) * w], [bx + Math.sin(a) * w, 0, bz - Math.cos(a) * w], [bx + Math.cos(a) * lean * 2, h, bz + Math.sin(a) * lean * 2]]);
      }
      tuft.push(triGeo(tris));
    }
    const weedMat = M(0x7c8a43, {side:DS}), weedMat2 = M(0x948e55, {side:DS});
    const spots = [];
    for (let t = -18.8; t < 18.8; t += 0.9){
      spots.push([t, FX - 0.35], [-FX + 0.35, t]);
      if (t > -9.5) spots.push([t, -FX + 0.35]);           // left side, clear of shed
      if (t < GATE.z0 - 0.6 || t > GATE.z1 + 0.6) spots.push([FX - 0.35, t]);
    }
    for (const [x, z] of spots){
      if (rnd() < 0.35) continue;
      if (x < -9.5 && z < -12) continue;                   // shed corner
      const m = add(tuft[Math.floor(rnd() * 4)], rnd() < 0.5 ? weedMat : weedMat2, x + rr(-0.2, 0.2), G0, z + rr(-0.2, 0.2));
      m.rotation.y = rnd() * 6.28; m.scale.setScalar(rr(0.8, 1.3));
    }
  }
}});
