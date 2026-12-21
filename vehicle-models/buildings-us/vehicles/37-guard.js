// Guard tower: a tall, armed US military defensive tower that fills its 20 m x 20 m lot.
// Concrete footing, stepped HESCO-clad lower tier, an 8-storey tapered concrete shaft with slit
// windows and storey bands, armoured fighting cab (roof at ~40 m) with firing slits, two shielded
// M2 .50 cal guns (front and right), searchlight, camo netting, a switchback steel stair tower up
// the rear face, heavy steel door. +X = front, +Z = right, +Y = up.
registerVehicle({ id:'guard', name:'Guard tower', nation:'United States', role:'Armed defensive tower', build(K){
  const {THREE, box, cyl, paint, camo, M, mats} = K;
  const team = mats.team;
  // everything defaults into TGT, so the cab can be built in its own raised group
  let TGT = K.root;
  const add = (geo, mat, x=0, y=0, z=0, parent) => K.add(geo, mat, x, y, z, parent || TGT);
  const frustum = (b, t, y0, y1, mat, parent) => K.frustum(b, t, y0, y1, mat, parent || TGT);
  const plate = (pts, y0, y1, mat, parent, bev) => K.plate(pts, y0, y1, mat, parent || TGT, bev);
  const group = (x=0, y=0, z=0, parent) => K.group(x, y, z, parent || TGT);

  // ---------- materials ----------
  const conc   = paint(0x827f77);   // cast concrete
  const concP  = paint(0x7a776f);   // alternate pour (storeys)
  const concD  = paint(0x706d65);   // darker pours / trims
  const concL  = paint(0x8b887f);   // lighter caps
  const hescoF = paint(0xa38f66);   // HESCO geotextile + fill
  const hescoW = M(0x5d605b, {roughness:0.6}); // HESCO wire mesh
  const bagA   = paint(0x8c7d55), bagB = paint(0x7f7350), bagC = paint(0x988a62);
  const bags   = [bagA, bagB, bagC];
  const armour = paint(0x6f6b55);   // armour plate (tan-olive)
  const steelP = paint(0x55584f);   // painted steel (stairs, rails)
  const shieldM= paint(0x4d4b3b);   // gun shield armour
  const gunM   = M(0x2b2d2b, {roughness:0.55});
  const gunD   = M(0x1c1d1c, {roughness:0.5});
  const voidM  = M(0x111111);       // dark interior seen through slits
  const net    = camo(['#5d5f3c', '#3e4229', '#7c7150', '#2f2e22'], {scale:1.6, seed:5, side:THREE.DoubleSide});
  const netRope= M(0x3b3a2c);
  const steel = mats.steel, dark = mats.dark;

  // ---------- side helpers: local (n = outward, u = along face) -> world (x,z) ----------
  const SIDES = [0, Math.PI/2, Math.PI, -Math.PI/2];      // +X, +Z, -X, -Z
  const W = (a, n, u) => [n*Math.cos(a) - u*Math.sin(a), n*Math.sin(a) + u*Math.cos(a)];
  function put(geo, mat, a, n, u, y, parent){
    const [x, z] = W(a, n, u);
    const m = add(geo, mat, x, y, z, parent);
    m.rotation.y = -a;
    return m;
  }
  const chamferSq = (h, c) => [[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
  const rnd = (sd => () => (sd = (sd * 16807) % 2147483647) / 2147483647)(11);
  const bag = (a, n, u, y, len, depth, h) => {
    const b = put(box(depth, h, len, 0.09), bags[Math.floor(rnd()*3)], a, n, u, y);
    b.rotation.y += (rnd() - 0.5) * 0.08; b.name = 'sandbag';
    return b;
  };

  // =====================================================================
  // BASE: pad, footing, HESCO tier, ledge, door, ground stair
  // =====================================================================
  add(box(20, 0.3, 20, 0.06), concD, 0, 0.15, 0).name = 'pad';
  frustum(chamferSq(8.85, 0.5), chamferSq(8.2, 0.45), 0.3, 1.3, conc).name = 'footing';

  const HROWS = [{y0:1.3, hw:8.1}, {y0:2.7, hw:7.7}, {y0:4.1, hw:7.3}];
  const HH = 1.4, HD = 1.35;
  add(box(13.8, 4.25, 13.8, 0.05), conc, 0, 1.3 + 4.25/2, 0).name = 'hesco core';
  HROWS.forEach((r) => {
    SIDES.forEach((a, si) => {
      const full = (si % 2 === 0);
      const len = full ? 2*r.hw : 2*(r.hw - HD);
      const n = Math.max(1, Math.round(len / 1.38));
      const bw = len / n;
      for(let i=0;i<n;i++){
        const u = -len/2 + bw*(i+0.5);
        const nc = r.hw - HD/2, yc = r.y0 + HH/2;
        put(box(HD-0.04, HH-0.04, bw-0.05, 0.05), hescoF, a, nc, u, yc).name = 'hesco';
        for(const fu of [-0.25, 0, 0.25]) put(box(0.04, HH-0.02, 0.035, 0), hescoW, a, r.hw, u + fu*bw, yc);
        for(const fy of [-0.47, 0, 0.47]) put(box(0.04, 0.035, bw-0.02, 0), hescoW, a, r.hw, u, yc + fy*HH);
        put(cyl(0.045, 0.045, HH, 6), hescoW, a, r.hw - 0.02, u - bw/2, yc);
        put(box(HD-0.1, 0.035, 0.035, 0), hescoW, a, nc, u + bw*0.25, r.y0 + HH - 0.01);
      }
    });
  });
  plate(chamferSq(7.45, 0.4), 5.5, 5.8, concL).name = 'ledge deck';

  // ---------- heavy steel door at the base (+X) ----------
  add(box(1.9, 4.1, 4.2, 0.08), concD, 8.5, 0.3 + 2.05, 0).name = 'door portal';
  add(box(2.2, 0.35, 4.6, 0.06), concL, 8.55, 4.55, 0).name = 'portal cap';
  add(box(0.55, 0.25, 2.8, 0.03), concL, 9.67, 0.42, 0).name = 'door step';
  add(box(0.12, 2.75, 1.9, 0.03), steelP, 9.5, 0.55 + 1.375, 0).name = 'steel door';
  add(box(0.16, 3.0, 0.16, 0.02), steel, 9.5, 0.55 + 1.5, -1.03);
  add(box(0.16, 3.0, 0.16, 0.02), steel, 9.5, 0.55 + 1.5, 1.03);
  add(box(0.16, 0.16, 2.22, 0.02), steel, 9.5, 3.38, 0);
  for(const y of [0.95, 1.9, 2.85]) add(cyl(0.07, 0.07, 0.3, 8), steel, 9.6, y, -1.0);
  for(const y of [1.25, 2.5]) add(box(0.08, 0.12, 1.75, 0.02), steel, 9.6, y, 0);
  add(box(0.1, 0.5, 0.12, 0.02), dark, 9.62, 1.9, 0.68);
  add(box(0.18, 0.08, 0.08, 0.01), dark, 9.68, 2.12, 0.68);
  for(let i=0;i<3;i++) for(let j=0;j<5;j++){ const r = add(cyl(0.035,0.035,0.05,6), steel, 9.57, 0.8 + j*0.55, -0.55 + i*0.55); r.rotation.z = Math.PI/2; }
  add(box(0.1, 0.42, 2.4, 0.02), team, 9.47, 3.85, 0).name = 'team door band';
  add(box(0.4, 0.14, 0.5, 0.03), steel, 9.6, 4.05, 1.5);
  add(box(0.12, 0.12, 0.3, 0.02), mats.lamp, 9.75, 3.94, 1.5);
  for(const s2 of [-1, 1]){
    const ww = add(box(1.2, 3.2, 0.45, 0.06), concD, 9.15, 0.3 + 1.6, s2*2.3); ww.rotation.y = -s2*0.35; ww.name = 'portal wing';
    add(box(1.3, 0.2, 0.55, 0.04), concL, 9.15, 3.6, s2*2.3).rotation.y = -s2*0.35;
  }

  // ---------- external steel stair up the rear (-X) from the pad to the ledge ----------
  const SX0 = -8.95, SX1 = -9.85, Z0 = 6.2, Z1 = -4.6, YA = 0.3, YB = 5.8;
  const run = Z0 - Z1, rise = YB - YA, L = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  const sAt = t => [Z0 - run*t, YA + rise*t];
  for(const x of [SX0, SX1]){
    const [zm, ym] = sAt(0.5);
    const st = add(box(0.12, 0.32, L, 0.02), steelP, x, ym, zm); st.rotation.x = ang; st.name = 'stringer';
    const hr = add(box(0.07, 0.07, L, 0.01), steelP, x, ym + 1.0, zm); hr.rotation.x = ang;
    const mr = add(box(0.05, 0.05, L, 0.01), steelP, x, ym + 0.55, zm); mr.rotation.x = ang;
    for(let k=0;k<=6;k++){ const [z, y] = sAt(k/6); add(box(0.07, 1.0, 0.07, 0.01), steelP, x, y + 0.5, z); }
  }
  for(let k=1;k<36;k++){ const [z, y] = sAt(k/36); add(box(0.84, 0.05, 0.26, 0.01), steel, (SX0+SX1)/2, y + 0.04, z).name = 'tread'; }
  for(const t of [0.3, 0.62]){ const [z, y] = sAt(t); for(const x of [SX0, SX1]) add(box(0.14, y - 0.3 - 0.1, 0.14, 0.02), steelP, x, 0.3 + (y-0.4)/2, z); }
  add(box(2.55, 0.2, 2.2, 0.02), steel, -8.62, 5.7, -5.7).name = 'landing';
  for(const [x, z] of [[-9.85,-4.7], [-9.85,-6.7], [-8.95,-6.7], [-8.95,-4.7]]){
    add(box(0.14, 5.3, 0.14, 0.02), steelP, x, 0.3 + 2.65, z);
    add(box(0.28, 0.04, 0.28, 0.01), steel, x, 0.32, z);
  }
  add(box(0.07, 0.07, 2.2, 0.01), steelP, -9.85, 6.8, -5.7);
  add(box(2.5, 0.07, 0.07, 0.01), steelP, -8.62, 6.8, -6.75);
  add(box(0.07, 1.0, 0.07, 0.01), steelP, -7.45, 6.3, -6.75);
  add(box(0.07, 1.0, 0.07, 0.01), steelP, -9.85, 6.3, -6.75);
  add(box(0.07, 1.0, 0.07, 0.01), steelP, -9.85, 6.3, -5.7);
  for(const x of [SX0, SX1]) for(const t of [0.3, 0.62]){ const z = Z0 - run*t; add(box(0.28, 0.04, 0.28, 0.01), steel, x, 0.32, z); }

  // ---------- ledge railing (open where the stairs meet the ledge on -X) ----------
  SIDES.forEach((a, si) => {
    const segs = (si === 2) ? [[-7.1, -5.05], [6.85, 7.1]] : [[-7.1, 7.1]];
    segs.forEach(([u0, u1]) => {
      if(u1 - u0 < 0.3) return;
      put(box(0.06, 0.06, u1-u0, 0.01), steelP, a, 7.25, (u0+u1)/2, 6.85);
      put(box(0.05, 0.05, u1-u0, 0.01), steelP, a, 7.25, (u0+u1)/2, 6.35);
      const n = Math.max(1, Math.round((u1-u0)/1.5));
      for(let k=0;k<=n;k++) put(box(0.07, 1.05, 0.07, 0.01), steelP, a, 7.25, u0 + (u1-u0)*k/n, 6.32);
    });
  });

  // ---------- concertina wire on the first HESCO step ----------
  SIDES.forEach((a, si) => {
    const ulen = 7.75;
    for(let u = -ulen; u <= ulen; u += 0.32){
      if(si === 0 && Math.abs(u) < 2.35) continue;
      const r = put(new THREE.TorusGeometry(0.3, 0.022, 4, 10), steel, a, 7.92, u, 3.0);
      r.rotation.order = 'YXZ'; r.rotation.x = 0.35; r.name = 'concertina';
    }
    for(const dy of [0.04, 0.56]) put(box(0.025, 0.025, 2*ulen, 0), steel, a, 7.92, 0, 2.7 + dy);
  });

  // ---------- sandbags: ledge corners, portal roof, ledge edges, second HESCO step ----------
  for(const [cx, cz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    for(let c=0;c<3;c++) for(let k=0;k<4;k++){
      const off = (c % 2) ? 0.3 : 0;
      if(!(cx < 0 && cz < 0)) add(box(0.6, 0.28, 0.45, 0.08), bags[(k + c) % 3], cx*6.75, 5.94 + c*0.27, cz*(6.6 - 0.62*k - off - 0.3));
      add(box(0.45, 0.28, 0.6, 0.08), bags[(k + c + 1) % 3], cx*(6.6 - 0.62*k - off - 0.3), 5.94 + c*0.27, cz*6.75).name = 'sandbag';
    }
  }
  for(let c=0;c<2;c++) for(let k=0;k<6;k++){
    const off = c ? 0.33 : 0;
    add(box(1.0, 0.28, 0.66, 0.08), bags[(k + c) % 3], 8.9, 4.86 + c*0.27, -1.85 + off + k*0.66).name = 'sandbag';
  }
  SIDES.forEach((a) => {
    for(let c=0;c<2;c++){
      const off = c ? 0.31 : 0;
      for(let k=0;k<11;k++){ const u = -3.41 + off + k*0.62; if(u > 3.5) continue; bag(a, 6.85, u, 5.94 + c*0.27, 0.6, 0.45, 0.28); }
    }
  });
  SIDES.forEach((a, si) => {
    for(let u = -7.5 + 0.31; u < 7.3; u += 0.62){
      if(si === 0 && Math.abs(u) < 2.5) continue;
      bag(a, 7.5, u, 4.24, 0.6, 0.38, 0.28);
    }
  });

  // ---------- pad saw-cut joints, footing scuppers ----------
  for(const s2 of [-1, 1]){
    add(box(1.0, 0.02, 0.06, 0), dark, s2*9.45, 0.305, 4.5);
    add(box(1.0, 0.02, 0.06, 0), dark, s2*9.45, 0.305, -4.5);
    add(box(0.06, 0.02, 1.0, 0), dark, 4.5, 0.305, s2*9.45);
    add(box(0.06, 0.02, 1.0, 0), dark, -4.5, 0.305, s2*9.45);
  }
  SIDES.forEach((a, si) => {
    for(const u of [-6, -3, 3, 6]){
      if(si === 0 && Math.abs(u) < 3) continue;
      put(box(0.45, 0.22, 0.5, 0.03), dark, a, 8.55, u, 0.55).name = 'scupper';
    }
  });

  // =====================================================================
  // SHAFT: 8 storeys, tapering from 13 m to 10.4 m wide
  // =====================================================================
  const SY0 = 5.8, SY1 = 34.4, SH0 = 6.5, SH1 = 5.2, NST = 8, SST = (SY1 - SY0) / NST;
  const hwS = y => SH0 - (SH0 - SH1) * (y - SY0) / (SY1 - SY0);
  const chS = y => 0.55 - 0.1 * (y - SY0) / (SY1 - SY0);
  const sc  = y => hwS(y) / SH0;
  for(let s=0;s<NST;s++){
    const y0 = SY0 + s*SST, y1 = y0 + SST;
    frustum(chamferSq(hwS(y0), chS(y0)), chamferSq(hwS(y1), chS(y1)), y0, y1, s % 2 ? concP : conc).name = 'shaft storey';
  }
  // a slab hugging the sloped face; with scaled=true its centre u follows the taper
  function faceSlab(a, u, w, y0, y1, t, mat, scaled){
    const pts = (y) => {
      const h = hwS(y) - 0.05, uc = scaled ? u * sc(y) : u;
      return [[h, uc-w/2], [h+t, uc-w/2], [h+t, uc+w/2], [h, uc+w/2]].map(([n, uu]) => W(a, n, uu));
    };
    return frustum(pts(y0), pts(y1), y0, y1, mat);
  }
  // storey bands wrapping all four faces
  for(let s=1;s<NST;s++){
    const yb = SY0 + s*SST, y0 = yb - 0.16, y1 = yb + 0.16;
    frustum(chamferSq(hwS(y0) + 0.12, chS(y0) + 0.05), chamferSq(hwS(y1) + 0.12, chS(y1) + 0.05), y0, y1, concD).name = 'storey band';
  }
  // plinth band at the foot of the shaft
  frustum(chamferSq(SH0 + 0.16, 0.6), chamferSq(hwS(6.45) + 0.16, 0.6), SY0, 6.45, concD).name = 'shaft plinth';

  SIDES.forEach((a, si) => {
    for(const u of [-3.4, 3.4]) faceSlab(a, u, 0.6, SY0, SY1, 0.24, concD, true).name = 'rib';
    for(let s=0;s<NST;s++){
      const yb = SY0 + s*SST, ym = yb + SST/2;
      // slit windows: 2 or 3 per face, alternating by storey
      const us = (s % 2) ? [-2.0, 0, 2.0] : [-1.5, 1.5];
      const ys0 = yb + 0.75, ys1 = yb + 2.15;
      for(const u0 of us){
        const u = u0 * sc(ym);
        faceSlab(a, u, 0.34, ys0, ys1, 0.1, voidM).name = 'shaft slit';
        faceSlab(a, u - 0.27, 0.22, ys0 - 0.15, ys1 + 0.15, 0.15, concD);
        faceSlab(a, u + 0.27, 0.22, ys0 - 0.15, ys1 + 0.15, 0.15, concD);
        faceSlab(a, u, 0.76, ys1, ys1 + 0.18, 0.19, concD).name = 'slit lintel';
        faceSlab(a, u, 0.76, ys0 - 0.18, ys0, 0.23, concD).name = 'slit sill';
        const sh = put(box(0.05, 0.5, 0.44, 0.01), steelP, a, hwS(ys1 + 0.3) + 0.25, u, ys1 + 0.36);
        sh.rotation.order = 'YXZ'; sh.rotation.z = 0.6; sh.name = 'slit shutter';
      }
      // tie holes, one row per storey
      const yt = yb + 0.42;
      for(const u0 of [-4.6, -2.4, -1.2, 0, 1.2, 2.4, 4.6]){
        if(si === 1 && u0 === 4.6) continue;           // conduit runs here
        const h = put(cyl(0.05, 0.05, 0.06, 6), dark, a, hwS(yt), u0 * sc(yt), yt);
        h.rotation.order = 'YXZ'; h.rotation.z = Math.PI/2; h.name = 'tie hole';
      }
    }
    // team bands between the ribs: one high, one mid-height
    for(const s of [3, 7]){
      const y0 = SY0 + s*SST + 2.5, y1 = y0 + 0.7, ym = (y0 + y1)/2;
      const r = 3.4 * sc(ym), hf = hwS(ym) - chS(ym) - 0.12;
      const segs = [[0, 2*(r - 0.38)], [-(r + 0.38 + hf)/2, hf - r - 0.38], [(r + 0.38 + hf)/2, hf - r - 0.38]];
      for(const [u, w] of segs) faceSlab(a, u, w, y0, y1, 0.08, team).name = 'team band';
    }
  });
  // corner junction boxes + floodlights at two heights
  for(const y of [20.4, 33.3]) for(const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){
    const h = hwS(y) - 0.25;
    const bx = add(box(0.45, 0.3, 0.45, 0.04), steel, cx*(h + 0.05), y, cz*(h + 0.05)); bx.rotation.y = Math.PI/4;
    const lp = add(box(0.5, 0.32, 0.32, 0.04), steel, cx*(h + 0.3), y - 0.25, cz*(h + 0.3));
    lp.rotation.order = 'YXZ'; lp.rotation.y = -Math.atan2(cz, cx); lp.rotation.z = -0.4;
    const ln = add(box(0.06, 0.24, 0.24, 0.01), mats.lamp, cx*(h + 0.52), y - 0.33, cz*(h + 0.52)); ln.rotation.y = -Math.atan2(cz, cx);
  }
  // power conduit up the +Z face with clamps and junction boxes
  {
    const a = SIDES[1], u = 4.1;
    faceSlab(a, u, 0.14, 6.45, 33.9, 0.17, steel, true).name = 'conduit';
    for(let s=0;s<NST;s++){
      const y = SY0 + s*SST + 1.4;
      put(box(0.2, 0.1, 0.3, 0.01), steel, a, hwS(y) + 0.06, u * sc(y), y).name = 'conduit clamp';
    }
    for(const y of [7.0, 20.4, 33.3]) put(box(0.3, 0.5, 0.5, 0.04), steelP, a, hwS(y) + 0.1, u * sc(y), y).name = 'junction box';
  }

  // ---------- switchback stair tower up the rear (-X) face, ledge to cab door ----------
  const XI = -7.45, XO = -8.45, XC = (XI + XO)/2;       // inner / outer stringer lines
  const YTOP = 36.4, NFL = 8, HF = (YTOP - 5.8) / NFL;  // 8 flights, one per storey
  const ZE = 3.6, ZL = 4.85;                            // flight ends / landing ends
  // corner posts
  const PZ = [-4.78, -3.62, 3.62, 4.78];
  for(const z of PZ){
    const ytop = z < 0 ? YTOP - 0.08 : 5.8 + (NFL-1)*HF + 1.05;
    add(box(0.18, ytop - 5.8, 0.18, 0.02), steelP, -7.38, (5.8 + ytop)/2, z).name = 'stair post';
    add(box(0.18, ytop - 0.3, 0.18, 0.02), steelP, -8.52, (0.3 + ytop)/2, z).name = 'stair post';
    add(box(0.32, 0.04, 0.32, 0.01), steel, -8.52, 0.32, z);
    add(box(0.3, 0.04, 0.3, 0.01), steel, -7.38, 5.82, z);
  }
  // foot landing on the ledge where both stairs meet
  add(box(1.2, 0.2, 1.3, 0.02), steel, XC, 5.7, -4.2).name = 'stair landing';
  for(let k=0;k<NFL;k++){
    const y0 = 5.8 + k*HF, y1 = y0 + HF;
    const zs = (k % 2) ? ZE : -ZE, ze = (k === NFL-1) ? -2.2 : -zs;
    const dz = ze - zs, Lf = Math.hypot(dz, HF), rx = -Math.atan(HF / dz);
    const at = t => [zs + dz*t, y0 + HF*t];
    const [zm, ym] = at(0.5);
    for(const x of [XI, XO]){
      const st = add(box(0.12, 0.32, Lf, 0.02), steelP, x, ym, zm); st.rotation.x = rx; st.name = 'stringer';
      const hr = add(box(0.07, 0.07, Lf, 0.01), steelP, x, ym + 1.0, zm); hr.rotation.x = rx; hr.name = 'handrail';
      const mr = add(box(0.05, 0.05, Lf, 0.01), steelP, x, ym + 0.55, zm); mr.rotation.x = rx;
      for(let j=1;j<=4;j++){ const [z, y] = at(j/5); add(box(0.07, 1.0, 0.07, 0.01), steelP, x, y + 0.5, z); }
    }
    const NT = Math.round(HF / 0.2);
    for(let j=1;j<NT;j++){ const [z, y] = at(j/NT); add(box(0.84, 0.05, 0.26, 0.01), steel, XC, y + 0.04, z).name = 'tread'; }
    // landing at the end of each flight (the last one ends on the cab door platform)
    if(k < NFL-1){
      const zc = Math.sign(ze) * (ZE + ZL)/2, zo = Math.sign(ze) * ZL, zl = ZL - ZE + 0.1;
      add(box(1.2, 0.18, zl, 0.02), steel, XC, y1 - 0.09, zc).name = 'stair landing';
      add(box(0.07, 0.07, zl, 0.01), steelP, XO - 0.05, y1 + 1.0, zc);
      add(box(0.05, 0.05, zl, 0.01), steelP, XO - 0.05, y1 + 0.55, zc);
      add(box(1.2, 0.07, 0.07, 0.01), steelP, XC, y1 + 1.0, zo);
      add(box(1.2, 0.05, 0.05, 0.01), steelP, XC, y1 + 0.55, zo);
      add(box(1.2, 0.12, 0.08, 0.01), steelP, XC, y1 - 0.12, zo);          // toe plate
    }
    // tie beams from the stair posts back into the shaft at each landing level
    for(const zb of [-4.2, 4.2]){
      const yb = y1 - 0.3, xf = -hwS(yb) + 0.05, len = Math.abs(XI + 0.05 - xf);
      if(yb > SY1) continue;
      add(box(len, 0.22, 0.16, 0.02), steelP, (XI + 0.05 + xf)/2, yb, zb).name = 'tie beam';
      put(box(0.06, 0.45, 0.45, 0.01), steel, Math.PI, hwS(yb) + 0.0, -zb, yb).name = 'wall plate';
    }
  }

  // ---------- corbel under the cab ----------
  const DY = 21.4;                           // cab built in its original frame, lifted by DY
  frustum(chamferSq(SH1, 0.45), chamferSq(5.6, 0.45), SY1, 35.0, concD).name = 'corbel collar';
  frustum(chamferSq(5.6, 0.45), chamferSq(7.3, 0.3), 35.0, 15.0 + DY, concD).name = 'corbel';

  // =====================================================================
  // CAB (local frame: cab floor y = 15.0, roof top y = 18.6; world = local + DY)
  // =====================================================================
  const TOP = K.group(0, DY, 0); TGT = TOP;
  const CY0 = 15.0, CY1 = 18.0, CW = 7.2, CT = 0.6;
  add(box(2*(CW-CT)+0.1, CY1-CY0, 2*(CW-CT)+0.1, 0.02), voidM, 0, (CY0+CY1)/2, 0).name = 'cab interior';
  add(box(2*CW - 0.2, 0.3, 2*CW - 0.2, 0.02), concD, 0, CY0 + 0.15, 0).name = 'cab floor';
  const SL0 = 16.2, SL1 = 16.95;
  const GUN_SIDES = [0, 1];
  const side_open = [];
  SIDES.forEach((a, si) => {
    const full = (si % 2 === 0);
    const ulen = full ? CW : CW - CT;
    const nc = CW - CT/2;
    put(box(CT, SL0-CY0, 2*ulen, 0.05), conc, a, nc, 0, (CY0+SL0)/2).name = 'cab wall low';
    put(box(CT, CY1-SL1, 2*ulen, 0.05), conc, a, nc, 0, (SL1+CY1)/2).name = 'cab wall high';
    let open;
    if(GUN_SIDES.includes(si)) open = [[-5.2,1.0],[-2.7,1.0],[0,2.6],[2.7,1.0],[5.2,1.0]];
    else if(si === 2) open = [[-5.2,1.0],[-2.6,1.0],[0,1.0],[5.4,1.0]];
    else open = [[-5.2,1.0],[-2.6,1.0],[0,1.0],[2.6,1.0],[5.2,1.0]];
    let cur = -ulen;
    open.forEach(([c, w]) => {
      const e = c - w/2;
      if(e - cur > 0.05) put(box(CT, SL1-SL0+0.04, e-cur, 0.03), conc, a, nc, (cur+e)/2, (SL0+SL1)/2).name = 'pier';
      cur = c + w/2;
    });
    if(ulen - cur > 0.05) put(box(CT, SL1-SL0+0.04, ulen-cur, 0.03), conc, a, nc, (cur+ulen)/2, (SL0+SL1)/2).name = 'pier';
    side_open[si] = open;
  });
  const RH = 8.2, RY0 = CY1, RY1 = CY1 + 0.6;
  add(box(2*RH, RY1-RY0, 2*RH, 0.08), concL, 0, (RY0+RY1)/2, 0).name = 'roof';

  // ---------- M2 .50 cal behind a gun shield (scaled 1.7x to read at RTS zoom) ----------
  function m2(a){
    const [gx, gz] = W(a, 6.75, 0);
    const G = group(gx, SL0, gz); G.rotation.y = -a; G.scale.setScalar(1.7);
    const A = (geo, mat, x, y, z) => add(geo, mat, x, y, z, G);
    const X = (geo, mat, x, y, z) => { const m = A(geo, mat, x, y, z); m.rotation.z = Math.PI/2; return m; };
    const yG = 0.3;
    A(box(0.4, 0.12, 0.34, 0.02), steel, -0.1, 0.06, 0).name = 'cradle';
    A(box(0.12, 0.08, 0.12, 0.01), steel, -0.1, 0.15, 0);
    A(box(1.15, 0.28, 0.26, 0.03), gunM, -0.15, yG, 0).name = 'm2 receiver';
    A(box(0.42, 0.05, 0.22, 0.01), gunD, 0.0, yG + 0.16, 0);
    A(box(0.08, 0.07, 0.06, 0.01), gunD, 0.25, yG + 0.21, 0);
    X(cyl(0.11, 0.11, 0.36, 10), gunD, 0.6, yG, 0).name = 'barrel jacket';
    for(let k=0;k<3;k++) X(cyl(0.12, 0.12, 0.03, 10), gunM, 0.47 + k*0.13, yG, 0);
    X(cyl(0.065, 0.065, 0.94, 8), gunD, 1.24, yG, 0).name = 'm2 barrel';
    X(cyl(0.085, 0.085, 0.14, 8), gunM, 1.77, yG, 0);
    A(box(0.04, 0.1, 0.035, 0.005), gunD, 1.64, yG + 0.08, 0);
    A(box(0.22, 0.035, 0.04, 0.005), gunD, 1.0, yG + 0.09, 0);
    A(box(0.035, 0.06, 0.04, 0.005), gunD, 0.92, yG + 0.06, 0);
    A(box(0.035, 0.06, 0.04, 0.005), gunD, 1.08, yG + 0.06, 0);
    for(const s of [-1, 1]) A(cyl(0.03, 0.03, 0.2, 6), gunD, -0.78, yG, s*0.1);
    A(box(0.06, 0.04, 0.26, 0.005), gunD, -0.76, yG + 0.09, 0);
    A(box(0.06, 0.04, 0.26, 0.005), gunD, -0.76, yG - 0.09, 0);
    A(box(0.05, 0.07, 0.04, 0.005), gunD, -0.78, yG, 0);
    A(box(0.26, 0.24, 0.15, 0.02), mats.olive, -0.1, yG - 0.06, -0.22).name = 'ammo can';
    A(box(0.08, 0.04, 0.09, 0.005), dark, -0.1, yG + 0.08, -0.22);
    A(box(0.12, 0.045, 0.1, 0.005), mats.brass, -0.05, yG + 0.08, -0.14);
    A(box(0.05, 0.05, 0.62, 0.005), steel, -0.38, 0.06, 0);
    A(box(0.07, 0.95, 1.65, 0.02), shieldM, 0.75, 0.42, 0).name = 'gun shield';
    const lip = A(box(0.07, 0.24, 1.65, 0.02), shieldM, 0.7, 0.95, 0); lip.rotation.z = 0.5;
    for(const s of [-1, 1]){
      const wing = A(box(0.56, 0.95, 0.06, 0.02), shieldM, 0.51, 0.42, s*0.94); wing.rotation.y = s*0.47; wing.name = 'shield wing';
      A(box(0.5, 0.05, 0.05, 0.005), steel, 0.5, -0.02, s*0.6);
      for(const by of [0.05, 0.42, 0.78]){ const b = A(cyl(0.025, 0.025, 0.04, 6), steel, 0.79, by, s*0.68); b.rotation.z = Math.PI/2; }
    }
    A(box(0.08, 0.2, 0.4, 0.01), voidM, 0.77, yG, 0);
    A(box(0.08, 0.16, 0.06, 0.005), dark, 0.77, 0.68, -0.4);
    A(box(0.02, 0.1, 0.05, 0.005), mats.glass, 0.8, 0.68, -0.4);
  }
  GUN_SIDES.forEach(si => m2(SIDES[si]));

  // ---------- platform at the cab's rear door (top of the stair tower) ----------
  add(box(1.5, 0.15, 2.8, 0.02), steel, -7.95, 14.93, -3.6).name = 'door platform';
  {
    // diagonal braces from the platform's outer edge down into the corbel
    const xo = -8.6, yo = 14.85, yl = 14.0, xi = -(5.6 + (7.3 - 5.6) * (yl + DY - 35.0) / (15.0 + DY - 35.0)) + 0.15;
    const dx = xo - xi, dy = yo - yl, len = Math.hypot(dx, dy), an = Math.atan2(dy, -dx);
    for(const z of [-2.3, -4.9]){ const b = add(box(len, 0.12, 0.12, 0.01), steelP, (xo + xi)/2, (yo + yl)/2, z); b.rotation.z = -an; b.name = 'platform brace'; }
  }
  add(box(0.07, 0.07, 2.8, 0.01), steelP, -8.65, 16.0, -3.6);
  add(box(0.05, 0.05, 2.8, 0.01), steelP, -8.65, 15.5, -3.6);
  add(box(1.45, 0.07, 0.07, 0.01), steelP, -7.95, 16.0, -4.95);
  for(const z of [-4.95, -3.6]) add(box(0.07, 1.05, 0.07, 0.01), steelP, -8.65, 15.5, z);
  add(box(0.07, 1.05, 0.07, 0.01), steelP, -7.3, 15.5, -4.95);
  add(box(0.12, 2.2, 1.3, 0.03), steelP, -7.27, 15.0 + 1.1, -3.65).name = 'cab door';
  for(const y of [15.4, 16.1, 16.8]) add(cyl(0.06, 0.06, 0.25, 8), steel, -7.36, y, -3.0);
  add(box(0.08, 0.4, 0.1, 0.02), dark, -7.37, 16.0, -4.15);
  for(const y of [15.3, 15.8, 16.4, 16.9]) for(const z of [-3.15, -4.15]){ const r = add(cyl(0.035, 0.035, 0.05, 6), steel, -7.35, y, z); r.rotation.z = Math.PI/2; }
  add(box(0.4, 0.14, 0.5, 0.03), steel, -7.4, 17.4, -3.65);              // door lamp
  add(box(0.12, 0.12, 0.3, 0.02), mats.lamp, -7.55, 17.29, -3.65);

  // ---------- cab: bolted armour plates, slit hardware, corner angles, lights, downpipes ----------
  SIDES.forEach((a, si) => {
    const ulen = CW;
    const NP = 10, pw = 2*ulen / NP;
    for(let k=0;k<NP;k++){
      const u = -ulen + pw*(k + 0.5);
      if(si === 2 && u > 2.4 && u < 4.9) continue;          // rear door
      put(box(0.08, 1.05, pw - 0.08, 0.02), armour, a, CW + 0.04, u, 15.62).name = 'armour plate';
      for(const du of [-0.42, 0.42]) for(const dy of [-0.4, 0.4]){
        const b = put(cyl(0.04, 0.04, 0.05, 6), steel, a, CW + 0.09, u + du*pw, 15.62 + dy); b.rotation.order='YXZ'; b.rotation.z = Math.PI/2;
      }
    }
    put(box(0.12, 0.14, 2*ulen, 0.01), steel, a, CW + 0.06, 0, 17.88);
    for(let k=0;k<14;k++){ const b = put(cyl(0.045, 0.045, 0.06, 6), steel, a, CW + 0.03, -6.5 + k*1.0, 17.45); b.rotation.order='YXZ'; b.rotation.z = Math.PI/2; }
    side_open[si].forEach(([c, w]) => {
      if(w > 2) return;
      put(box(0.14, 0.08, w + 0.2, 0.01), steel, a, CW + 0.05, c, SL1 + 0.02);
      put(box(0.2, 0.07, w + 0.2, 0.01), steel, a, CW + 0.06, c, SL0 + 0.02);
      const f = put(box(0.06, 0.55, w + 0.1, 0.01), steelP, a, CW + 0.26, c, SL1 + 0.22); f.rotation.order='YXZ'; f.rotation.z = 0.75; f.name = 'slit shutter';
    });
  });
  for(const [cx, cz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    add(box(0.25, CY1 - CY0, 0.25, 0.02), steel, cx*(CW + 0.02), (CY0 + CY1)/2, cz*(CW + 0.02)).name = 'corner angle';
    const ang2 = -Math.atan2(cz, cx);
    const br = add(box(0.9, 0.12, 0.12, 0.01), steel, cx*(CW + 0.4), 17.7, cz*(CW + 0.4)); br.rotation.y = ang2;
    const fl = add(box(0.45, 0.32, 0.5, 0.04), steel, cx*(CW + 0.75), 17.5, cz*(CW + 0.75)); fl.rotation.order='YXZ'; fl.rotation.y = ang2; fl.rotation.z = -0.5;
    const fg = add(box(0.06, 0.26, 0.42, 0.01), mats.lamp, cx*(CW + 0.94), 17.38, cz*(CW + 0.94)); fg.rotation.order='YXZ'; fg.rotation.y = ang2; fg.rotation.z = -0.5;
  }
  for(const [cx, cz] of [[1, -1], [-1, 1]]){
    add(cyl(0.1, 0.1, CY1 - CY0 + 0.3, 8), steelP, cx*(CW + 0.12), (CY0 + CY1)/2 - 0.1, cz*(CW - 0.9)).name = 'downpipe';
    add(box(0.3, 0.25, 0.3, 0.02), steelP, cx*(CW + 0.12), CY1 - 0.1, cz*(CW - 0.9));
    add(box(0.3, 0.15, 0.3, 0.02), steelP, cx*(CW + 0.2), CY0 - 0.25, cz*(CW - 0.9));
    for(const y of [15.6, 16.8]) add(box(0.2, 0.06, 0.26, 0.01), steel, cx*(CW + 0.06), y, cz*(CW - 0.9));
  }

  // ---------- roof: sandbag parapet, searchlight, antennas, hatch, ECU, vents ----------
  const RT = RY1;
  SIDES.forEach((a, si) => {
    const full = (si % 2 === 0);
    const ulen = full ? 7.95 : 7.45;
    for(let c=0;c<4;c++){
      const L0 = 0.66, off = (c % 2) ? L0/2 : 0;
      const n = Math.floor((2*ulen - off) / L0);
      for(let k=0;k<n;k++) bag(a, 7.7, -ulen + off + L0*(k + 0.5), RT + 0.15 + c*0.28, L0 - 0.03, 0.5, 0.3);
    }
  });
  {
    const sx = 6.2, sz = 6.2;
    add(box(1.0, 0.25, 1.0, 0.04), steel, sx, RT + 0.125, sz).name = 'searchlight base';
    add(cyl(0.16, 0.2, 0.8, 10), steel, sx, RT + 0.65, sz);
    const Y = group(sx, RT + 1.05, sz); Y.rotation.y = -Math.PI/4;
    add(box(0.25, 0.1, 1.5, 0.02), steel, 0, 0.05, 0, Y);
    for(const s of [-1, 1]) add(box(0.18, 0.75, 0.1, 0.02), steel, 0, 0.42, s*0.7, Y);
    const D = group(0, 0.65, 0, Y); D.rotation.z = -0.15;
    const drum = add(cyl(0.58, 0.5, 1.0, 14), gunM, 0, 0, 0, D); drum.rotation.z = Math.PI/2; drum.name = 'searchlight drum';
    const lens = add(cyl(0.52, 0.52, 0.06, 14), mats.lamp, 0.52, 0, 0, D); lens.rotation.z = Math.PI/2;
    const rim = add(new THREE.TorusGeometry(0.55, 0.05, 5, 16), steel, 0.52, 0, 0, D); rim.rotation.y = Math.PI/2;
    for(let k=0;k<3;k++){ const f = add(cyl(0.54, 0.54, 0.04, 14), steel, -0.25 + k*0.14, 0, 0, D); f.rotation.z = Math.PI/2; }
    const cap = add(cyl(0.3, 0.45, 0.2, 12), gunD, -0.58, 0, 0, D); cap.rotation.z = Math.PI/2;
    add(box(0.5, 0.06, 0.06, 0.01), steel, 0, 0.62, 0, D);
    add(box(0.06, 0.12, 0.06, 0.01), steel, -0.2, 0.55, 0, D);
    add(box(0.06, 0.12, 0.06, 0.01), steel, 0.2, 0.55, 0, D);
    add(box(0.5, 0.05, 0.05, 0.01), steel, -0.55, -0.1, -0.35, D);
    for(const s of [-1, 1]){ const t = add(cyl(0.09, 0.09, 0.14, 8), steel, 0, 0, s*0.6, D); t.rotation.x = Math.PI/2; }
    for(let c=0;c<2;c++) for(let k=0;k<10;k++){
      const th = (k + (c ? 0.5 : 0)) / 10 * Math.PI*2, r = 1.05;
      const b = add(box(0.55, 0.28, 0.4, 0.08), bags[(k + c) % 3], sx + Math.cos(th)*r, RT + 0.14 + c*0.27, sz + Math.sin(th)*r);
      b.rotation.y = -th; b.name = 'sandbag';
    }
  }
  for(const [ax, az, h] of [[-6.4, 5.6, 2.8], [-5.5, 6.4, 2.2]]){
    add(box(0.5, 0.2, 0.5, 0.03), steel, ax, RT + 0.1, az).name = 'antenna base';
    add(cyl(0.09, 0.11, 0.4, 8), dark, ax, RT + 0.4, az);
    add(cyl(0.05, 0.05, 0.3, 6), steel, ax, RT + 0.7, az);
    add(cyl(0.018, 0.035, h, 6), dark, ax, RT + 0.85 + h/2, az).name = 'whip antenna';
    add(cyl(0.05, 0.05, 0.12, 6), dark, ax, RT + 0.9, az);
  }
  {
    const mx = 5.6, mz = -6.0;
    add(box(0.6, 0.2, 0.6, 0.03), steel, mx, RT + 0.1, mz);
    add(cyl(0.08, 0.1, 2.2, 8), steelP, mx, RT + 1.3, mz).name = 'sensor mast';
    add(box(0.5, 0.08, 0.5, 0.02), steel, mx, RT + 2.42, mz);
    add(box(0.55, 0.35, 0.35, 0.05), dark, mx + 0.05, RT + 2.65, mz).name = 'camera';
    add(cyl(0.12, 0.12, 0.08, 10), mats.glass, mx + 0.35, RT + 2.65, mz).rotation.z = Math.PI/2;
    add(box(0.65, 0.04, 0.45, 0.01), dark, mx + 0.05, RT + 2.85, mz);
    for(const s of [-1, 1]){ const st = add(box(0.06, 1.2, 0.06, 0.01), steel, mx + s*0.5, RT + 0.6, mz); st.rotation.z = -s*0.45; }
  }
  add(box(1.3, 0.35, 1.3, 0.04), steel, 2.0, RT + 0.175, 2.0).name = 'hatch coaming';
  add(box(1.0, 0.05, 1.0, 0.01), voidM, 2.0, RT + 0.36, 2.0);
  { const lid = add(box(1.2, 0.08, 1.2, 0.02), steelP, 1.35, RT + 0.85, 2.0); lid.rotation.z = 1.25; }
  add(cyl(0.06, 0.06, 0.4, 6), steel, 1.38, RT + 0.38, 2.0).rotation.x = Math.PI/2;
  {
    const ex = -1.8, ez = 4.6;
    for(const dz of [-0.55, 0.55]) add(box(2.4, 0.12, 0.15, 0.01), steel, ex, RT + 0.06, ez + dz);
    add(box(2.2, 0.95, 1.3, 0.06), mats.olive, ex, RT + 0.12 + 0.475, ez).name = 'ECU';
    for(const s of [-0.5, 0.5]) add(cyl(0.38, 0.38, 0.06, 14), dark, ex + s, RT + 1.1, ez);
    for(let k=0;k<6;k++) add(box(0.05, 0.6, 1.0, 0), dark, ex + 1.11, RT + 0.6, ez - 0.5 + k*0.2);
    add(cyl(0.12, 0.12, 1.2, 8), dark, ex - 0.4, RT + 0.32, ez - 1.25).rotation.x = Math.PI/2;
    add(cyl(0.12, 0.12, 1.2, 8), dark, ex + 0.2, RT + 0.32, ez - 1.25).rotation.x = Math.PI/2;
  }
  for(const [vx, vz] of [[3.6, -2.5], [-4.2, -0.6], [0.5, -4.0]]){
    add(cyl(0.16, 0.16, 0.7, 8), steel, vx, RT + 0.35, vz).name = 'vent';
    add(cyl(0.26, 0.2, 0.12, 8), steel, vx, RT + 0.76, vz);
  }
  add(box(0.5, 0.05, 0.5, 0.01), dark, 7.0, RT + 0.03, -6.3);
  add(box(0.5, 0.05, 0.5, 0.01), dark, -7.0, RT + 0.03, 6.3);
  add(cyl(0.03, 0.03, 1.6, 6), steel, -7.7, RT + 2.1, -7.7).name = 'lightning rod';
  add(box(0.2, 0.2, 0.2, 0.02), steel, -7.7, RT + 1.22, -7.7);
  for(const t of [-4, 0, 4]){
    add(box(0.08, 0.02, 14.8, 0), concD, t, RT + 0.005, 0).name = 'roof joint';
    add(box(14.8, 0.02, 0.08, 0), concD, 0, RT + 0.005, t).name = 'roof joint';
  }
  {
    const tx = 2.2, tz = -5.6;
    for(const [dx, dz] of [[-0.55,-0.55],[0.55,-0.55],[-0.55,0.55],[0.55,0.55]]){
      add(box(0.1, 0.9, 0.1, 0.01), steelP, tx + dx, RT + 0.45, tz + dz);
      add(box(0.25, 0.04, 0.25, 0.01), steel, tx + dx, RT + 0.02, tz + dz);
    }
    add(box(1.3, 0.1, 1.3, 0.02), steelP, tx, RT + 0.92, tz);
    add(cyl(0.7, 0.7, 1.3, 14), mats.olive, tx, RT + 1.62, tz).name = 'water tank';
    for(const y of [1.25, 1.95]) add(cyl(0.72, 0.72, 0.06, 14), steel, tx, RT + y, tz);
    add(cyl(0.2, 0.2, 0.12, 8), steel, tx, RT + 2.32, tz);
    add(cyl(0.05, 0.05, 1.0, 6), steel, tx + 0.75, RT + 0.6, tz).name = 'tank pipe';
    add(box(0.2, 0.06, 0.08, 0.01), steel, tx + 0.7, RT + 1.1, tz);
  }

  // ---------- camouflage netting fixed to the cab ----------
  function netSheet(pts, mat){
    const g = new THREE.BufferGeometry(); const pos = [];
    const R = pts.length, C = pts[0].length;
    for(let i=0;i<R-1;i++) for(let j=0;j<C-1;j++){
      const A0 = pts[i][j], B = pts[i][j+1], Cc = pts[i+1][j+1], D = pts[i+1][j];
      pos.push(...A0, ...B, ...Cc, ...A0, ...Cc, ...D);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const uv = new Float32Array(pos.length/3*2);
    for(let k=0;k<pos.length/3;k++){ uv[k*2] = pos[k*3] + pos[k*3+2]; uv[k*2+1] = pos[k*3+1]; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = add(g, mat, 0, 0, 0); m.name = 'camo net';
    return m;
  }
  function drape(a, u0, u1){
    const C = 18, R = 6, rows = [];
    for(let i=0;i<=R;i++){
      const row = [];
      for(let j=0;j<=C;j++){
        const s2 = j/C, u = u0 + (u1 - u0)*s2;
        const drop = 2.4 + 0.5*Math.sin(s2*9.3 + a) + 0.25*Math.sin(s2*23.1);
        const t = i/R;
        const y = 17.95 - t*drop;
        const n = (RH - 0.08) - t*(RH - CW - 0.12) + 0.28*Math.sin(Math.PI*t) + 0.08*Math.sin(j*1.7 + i*2.3);
        const [x, z] = W(a, n, u);
        row.push([x, y, z]);
      }
      rows.push(row);
    }
    netSheet(rows, net);
    for(let k=0;k<=6;k++){ const u = u0 + (u1 - u0)*k/6; put(box(0.1, 0.25, 0.06, 0.01), netRope, a, RH - 0.1, u, 17.9); }
    for(let k=0;k<5;k++){ const u = u0 + (u1-u0)*(k+0.5)/5; put(box(0.35, 0.35, 0.3, 0.05), net, a, RH - 0.25, u, 17.0 - 0.3*(k%2)); }
  }
  drape(-Math.PI/2, -6.6, 5.2);
  drape(Math.PI, -6.8, -0.6);
  {
    const x0 = -7.3, x1 = -1.2, z0 = -7.3, z1 = -1.2, poles = [[-5.4, -5.4], [-2.8, -5.0], [-5.0, -2.6], [-2.6, -2.6]];
    const rows = [];
    for(let i=0;i<=10;i++){
      const row = [];
      for(let j=0;j<=10;j++){
        const x = x0 + (x1 - x0)*i/10, z = z0 + (z1 - z0)*j/10;
        let y = RT + 0.95;
        for(const [px, pz] of poles){ const d = Math.hypot(x - px, z - pz); y = Math.max(y, RT + 1.75 - d*0.45); }
        y += 0.06*Math.sin(i*2.1 + j*1.3);
        row.push([x, y, z]);
      }
      rows.push(row);
    }
    netSheet(rows, net);
    for(const [px, pz] of poles){
      add(cyl(0.05, 0.06, 1.75, 6), steelP, px, RT + 0.875, pz).name = 'net pole';
      add(box(0.3, 0.06, 0.3, 0.01), steel, px, RT + 0.03, pz);
      add(cyl(0.16, 0.16, 0.05, 8), steel, px, RT + 1.75, pz);
    }
  }

  // ---------- team-colour fascia band on all four roof edges ----------
  SIDES.forEach((a) => {
    for(let i=0;i<6;i++){ const u = -6.25 + i*2.5; put(box(0.05, 0.32, 2.2, 0.01), team, a, RH + 0.01, u, (RY0+RY1)/2).name = 'team fascia'; }
  });
  TGT = K.root;
}});
