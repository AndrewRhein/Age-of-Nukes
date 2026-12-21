registerVehicle({ id:'flak', name:'Anti-aircraft emplacement', nation:'United States', role:'Fixed anti-aircraft gun defence', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team, steel = mats.steel, dark = mats.dark, glass = mats.glass, lamp = mats.lamp;
  // ---------- materials ----------
  const CON  = paint(0xa29e91);   // cast concrete
  const CON2 = paint(0x8c897d);   // darker concrete (coping, seams, plinth)
  const CON3 = paint(0xb3afa2);   // light concrete (deck tiles)
  const SLAB = paint(0x64625b);   // ground pad
  const GRN  = paint(0x57613f);   // CARC green 383
  const GRN2 = paint(0x48513a);   // darker green
  const GRN3 = paint(0x66704b);   // lighter green panels
  const BAG  = paint(0xa8996a);   // sandbags
  const BAG2 = paint(0x968858);
  const BAG3 = paint(0xb4a679);
  const YEL  = M(0xd8b02a);       // safety yellow
  const BLK  = M(0x1d1d1d);
  const WHT  = M(0xe8e4d8);
  const DISH = M(0xc9c6bb, {side:THREE.DoubleSide, roughness:0.6});

  const Y = new THREE.Vector3(0,1,0);
  // rod between two points
  function rod(a, b, r, mat, parent, seg=8){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(Y, d.normalize());
    return m;
  }
  function oct(s, c){ return [[s,-s+c],[s,s-c],[s-c,s],[-s+c,s],[-s,s-c],[-s,-s+c],[-s+c,-s],[s-c,-s]]; }

  // ---------- ground pad ----------
  const Y0 = 0.22;                       // pad top
  plate(oct(9.95, 1.6), 0, Y0, SLAB, undefined, 0.05);

  // ---------- gun platform ----------
  const SB = 8.75, CB = 2.25, ST = 8.4, CT = 2.1, DECK = 3.45, H = DECK - Y0;
  const PB = oct(SB, CB), PT = oct(ST, CT);
  frustum(PB, PT, 0.1, DECK - 0.05, CON);
  plate(oct(ST + 0.02, CT + 0.01), DECK - 0.3, DECK, CON2, undefined, 0.05);   // deck cap

  // face frames: group whose local +X is the outward normal, local +Y runs up the battered face, local +Z along the face
  const faces = [];
  for (let i = 0; i < 8; i++){
    const a = PB[i], b = PB[(i+1)%8], at = PT[i], bt = PT[(i+1)%8];
    const mx = (a[0]+b[0])/2, mz = (a[1]+b[1])/2, tx = (at[0]+bt[0])/2, tz = (at[1]+bt[1])/2;
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]), LT = Math.hypot(bt[0]-at[0], bt[1]-at[1]);
    const nx = mx / Math.hypot(mx, mz), nz = mz / Math.hypot(mx, mz);
    const ang = Math.atan2(nz, nx), inset = Math.hypot(mx - tx, mz - tz);
    const G = group(mx, Y0, mz); G.rotation.y = -ang;
    const T = group(0, 0, 0, G); T.rotation.z = Math.atan2(inset, H);
    faces.push({ T, L, LT, ang, nx, nz, slant: Math.hypot(inset, H), inset });
  }
  // world position of a point on face i: u along face (local z), h height above pad, out offset
  // (helper for parts we want world-placed)

  // ---------- parapet ----------
  const PH = 1.05, PTk = 0.62, PAR = DECK + PH;
  const parSegs = [];
  for (let i = 0; i < 8; i++){
    const a = PT[i], b = PT[(i+1)%8];
    const f = faces[i];
    const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx, dz), ux = dx/L, uz = dz/L;
    const pieces = (i === 6) ? [[0, (6.3-2.15)], [(6.3-0.65), L]] : [[0, L]];   // stair gap on the -Z face
    for (const [s0, s1] of pieces){
      const c = (s0+s1)/2, len = s1 - s0;
      const cx = a[0] + ux*c - f.nx*PTk/2, cz = a[1] + uz*c - f.nz*PTk/2;
      const m = add(box(len, PH, PTk, 0.06), CON, cx, DECK - 0.02 + PH/2, cz);
      m.rotation.y = -Math.atan2(uz, ux);
      parSegs.push({ i, a, ux, uz, s0, s1, nx: f.nx, nz: f.nz });
    }
  }

  // ---------- turret ring ----------
  const RC = [-0.2, 0];                  // turret centre (x,z)
  const TS = 1.6;                        // RTS exaggeration of the whole gun mount
  add(cyl(4.75, 4.95, 0.5, 20), CON2, RC[0], DECK + 0.22, RC[1]);
  add(cyl(2.85*TS, 2.85*TS, 0.2, 28), steel, RC[0], DECK + 0.55, RC[1]);
  const TR = group(RC[0], DECK + 0.6, RC[1]);          // rotating turret
  TR.scale.setScalar(TS);
  add(cyl(2.55, 2.65, 0.55, 20), GRN2, 0, 0.27, 0, TR);
  const TB = 0.5, TT = 2.6;                          // turret body y range (local)
  const tBot = [[2.5,-1.25],[2.5,1.25],[1.7,1.8],[-2.6,1.8],[-2.6,-1.8],[1.7,-1.8]];
  const tTop = [[1.75,-1.0],[1.75,1.0],[1.2,1.52],[-2.35,1.52],[-2.35,-1.52],[1.2,-1.52]];
  frustum(tBot, tTop, TB, TT, GRN, TR);
  plate(tTop.map(([x,z]) => [x*0.985, z*0.985]), TT - 0.05, TT + 0.08, GRN2, TR, 0.03);  // roof plate

  // ---------- twin guns (outboard pods, Gepard-like) ----------
  const ELEV = 0.92, TRX = 0.55, TRY = 2.05;          // elevation (rad), trunnion position (local)
  const pods = [];
  for (const sd of [-1, 1]){
    rod([TRX, TRY, sd*1.45], [TRX, TRY, sd*2.05], 0.36, GRN2, TR, 14);   // trunnion stub
    const P = group(TRX, TRY, sd*2.42, TR); P.rotation.z = ELEV;
    add(box(3.1, 1.05, 0.95, 0.08), GRN, 0.1, 0, 0, P);                // gun pod (ammo feed housing)
    add(box(0.9, 0.75, 0.75, 0.06), GRN2, 2.0, -0.05, 0, P);           // cradle / receiver front
    // barrel
    const BL = 4.2;
    rod([2.3, -0.05, 0], [2.3 + BL, -0.05, 0], 0.11, steel, P, 10);
    rod([2.3, -0.05, 0], [3.7, -0.05, 0], 0.2, dark, P, 12);             // cooling jacket
    rod([2.3 + BL - 0.1, -0.05, 0], [2.3 + BL + 0.45, -0.05, 0], 0.19, dark, P, 10);  // muzzle brake
    pods.push({ P, sd });
  }

  // ---------- radar ----------
  // tracking radar dish on a pedestal at the turret back
  add(box(1.0, 0.6, 1.0, 0.05), GRN2, -1.35, TT + 0.35, 0, TR);
  const TRK = group(-1.35, TT + 1.35, 0, TR);
  rod([0, -0.75, 0], [0, 0.1, 0], 0.18, GRN2, TRK, 10);
  const dish = add(new THREE.SphereGeometry(1.5, 20, 6, 0, Math.PI*2, 0, 0.62), DISH, 1.6, 0, 0, TRK);
  dish.rotation.z = Math.PI/2;
  // search radar mast
  rod([-2.05, TT, 0], [-2.05, TT + 2.6, 0], 0.17, GRN2, TR, 10);
  const SR = group(-2.05, TT + 2.9, 0, TR);
  add(box(0.45, 1.1, 3.2, 0.04), GRN3, 0, 0, 0, SR);

  // =====================================================================
  //  DETAIL
  // =====================================================================
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fAdd = (i, geo, mat, out, h, u) => add(geo, mat, out, h, u, faces[i].T);
  const tie = cyl(0.045, 0.045, 0.05, 6);

  // ---- platform faces: base kick, cold joint, ribs, form ties, scuppers ----
  const ribsAt = { 0:[-4.6,-1.55,1.55,4.8], 1:[], 2:[-5.3,5.4], 3:[], 4:[-5.6,-3.2,3.2,5.6], 5:[], 6:[-5.8,-2.95,5.7], 7:[] };
  const busy = { 0:[[-4.3,-2.1],[-1.25,1.25],[2.1,4.3],[-6.1,-5.1]], 1:[[-0.75,0.75]], 2:[[-4.4,4.4]], 3:[[-0.75,0.75]], 4:[[-2.65,2.65]], 5:[[-0.75,0.75]], 6:[[-2.4,5.2],[-5.45,-3.3]], 7:[[-0.75,0.75]] };
  for (let i = 0; i < 8; i++){
    const f = faces[i], L = f.L, mid = (f.L + f.LT) / 2;
    fAdd(i, box(0.22, 0.34, L + 0.02, 0.05), CON2, 0.05, 0.12, 0);                 // base kicker
    fAdd(i, box(0.07, 0.09, mid - 0.25, 0.02), CON2, 0.02, 1.75, 0);              // cold joint
    for (const z of ribsAt[i]){
      fAdd(i, box(0.2, f.slant - 0.35, 0.36, 0.05), CON2, 0.07, (f.slant - 0.35)/2 + 0.2, z);  // pilaster
    }
    const ex = (busy[i] || []).concat(ribsAt[i].map(z => [z - 0.35, z + 0.35]));
    for (const h of [0.55, 1.05, 1.45, 2.15, 2.55, 2.95]){
      const half = (L - (L - f.LT) * h / f.slant) / 2 - 0.35;
      for (let z = -half; z <= half + 1e-6; z += (i % 2 ? 0.55 : 0.6)){
        if (ex.some(([a, b]) => z > a - 0.1 && z < b + 0.1)) continue;
        const t = fAdd(i, tie, dark, 0.0, h, z); t.rotation.z = Math.PI/2;
      }
    }
    if (i % 2 === 0){
      for (const z of [-(L/2) + 1.0, (L/2) - 1.0]){
        if (ex.some(([a, b]) => z > a - 0.2 && z < b + 0.2)) continue;
        fAdd(i, box(0.45, 0.16, 0.22, 0.03), CON2, 0.18, f.slant - 0.45, z);       // scupper
        fAdd(i, box(0.02, 1.2, 0.18, 0), M(0x6d6a60), 0.005, f.slant - 1.15, z);   // water stain
      }
    }
  }

  // ---- armoured door, face 0 (+X) ----
  {
    const i = 0;
    fAdd(i, box(0.2, 2.55, 0.22, 0.03), GRN2, 0.08, 1.3, -0.98);
    fAdd(i, box(0.2, 2.55, 0.22, 0.03), GRN2, 0.08, 1.3, 0.98);
    fAdd(i, box(0.2, 0.24, 2.18, 0.03), GRN2, 0.08, 2.58, 0);
    fAdd(i, box(0.12, 0.12, 2.0, 0.02), steel, 0.02, 0.05, 0);                      // threshold
    fAdd(i, box(0.16, 2.35, 1.72, 0.04), GRN, 0.06, 1.2, 0);                        // door leaf
    for (const h of [0.55, 1.2, 1.85]) fAdd(i, box(0.06, 0.1, 1.5, 0.02), GRN3, 0.16, h, 0);   // stiffeners
    for (const h of [0.4, 1.2, 2.0]){ const hg = fAdd(i, cyl(0.07, 0.07, 0.3, 8), steel, 0.16, h, -0.86); }
    const wh = fAdd(i, new THREE.TorusGeometry(0.22, 0.035, 6, 14), steel, 0.2, 1.25, 0.35); wh.rotation.y = Math.PI/2;
    const hub = fAdd(i, cyl(0.06, 0.06, 0.12, 8), steel, 0.17, 1.25, 0.35); hub.rotation.z = Math.PI/2;
    for (const k of [0, 1]){ const sp = fAdd(i, box(0.03, 0.42, 0.03, 0), steel, 0.2, 1.25, 0.35); sp.rotation.x = k * Math.PI/2; }
    fAdd(i, box(0.22, 0.18, 0.4, 0.03), GRN2, 0.11, 2.86, 0);                       // lamp housing
    fAdd(i, box(0.06, 0.1, 0.3, 0.01), M(0xd65c1e, {emissive:0x5a1a00}), 0.24, 2.86, 0);
    for (let k = 0; k < 6; k++){                                                     // hazard stripes on frame
      const st = fAdd(i, box(0.02, 0.14, 0.24, 0), k % 2 ? BLK : YEL, 0.19, 0.25 + k*0.36, -0.98);
      const st2 = fAdd(i, box(0.02, 0.14, 0.24, 0), k % 2 ? YEL : BLK, 0.19, 0.25 + k*0.36, 0.98);
    }
    fAdd(i, box(0.03, 0.35, 0.55, 0.01), WHT, 0.15, 2.1, 0);                        // door number plate
  }
  // ---- built-in ammunition lockers (faces 0 and 4) ----
  function lockerBank(i, z0, n, w){
    const tot = n * w;
    fAdd(i, box(0.16, 1.75, tot + 0.28, 0.04), CON2, 0.05, 1.12, z0);             // concrete surround
    for (let k = 0; k < n; k++){
      const z = z0 - tot/2 + w/2 + k*w;
      fAdd(i, box(0.12, 1.45, w - 0.08, 0.03), GRN, 0.14, 1.12, z);                // steel door
      fAdd(i, box(0.04, 0.05, w - 0.25, 0.01), GRN3, 0.21, 1.62, z);
      fAdd(i, box(0.04, 0.05, w - 0.25, 0.01), GRN3, 0.21, 0.62, z);
      for (let v = 0; v < 4; v++) fAdd(i, box(0.03, 0.04, w*0.5, 0), dark, 0.205, 1.32 - v*0.1, z);  // vent slots
      fAdd(i, box(0.08, 0.32, 0.06, 0.01), steel, 0.22, 1.0, z + w/2 - 0.16);        // latch handle
      for (const h of [0.6, 1.6]) fAdd(i, cyl(0.04, 0.04, 0.16, 6), steel, 0.2, h, z - w/2 + 0.08);
      fAdd(i, box(0.02, 0.12, 0.3, 0), YEL, 0.205, 0.82, z - 0.05);                  // stencil plate
    }
  }
  lockerBank(0, -3.2, 2, 1.0); lockerBank(0, 3.2, 2, 1.0); lockerBank(4, 0, 4, 1.15); lockerBank(6, -4.37, 2, 0.9);
  for (const i of [1, 3, 5, 7]) lockerBank(i, 0, 1, 1.05);
  // cable entry box on face 4
  fAdd(4, box(0.35, 0.6, 0.8, 0.04), GRN2, 0.2, 2.45, 0);
  for (const z of [-0.25, 0, 0.25]) rod([0.25, 2.75, z], [0.25, 3.15, z], 0.05, dark, faces[4].T, 6);

  // ---- emergency ladder on +X wall ----
  {
    const lz = -5.6, lx = 9.05, top = PAR + 0.85;
    for (const dz of [-0.28, 0.28]){
      rod([lx, Y0, lz + dz], [lx, top, lz + dz], 0.035, steel, undefined, 6);
      for (const h of [0.6, 1.8, 3.0]){
        const wx = 8.75 - (h - Y0) * (0.35 / H);
        rod([wx - 0.05, h, lz + dz], [lx, h, lz + dz], 0.03, steel, undefined, 6);
      }
      rod([8.4 - 0.02, DECK + 0.6, lz + dz], [lx, DECK + 0.6, lz + dz], 0.03, steel, undefined, 6);
    }
    for (let h = Y0 + 0.3; h < top - 0.1; h += 0.3) rod([lx, h, lz - 0.28], [lx, h, lz + 0.28], 0.022, steel, undefined, 6);
    // safety hoops above the deck line
    for (const h of [DECK + 0.3, DECK + 1.0]){
      const hp = add(new THREE.TorusGeometry(0.36, 0.025, 5, 12, Math.PI), steel, lx, h, lz);
      hp.rotation.set(Math.PI/2, 0, -Math.PI/2);
    }
  }

  // ---- stair up the -Z side ----
  {
    const n = 16, rise = H / n, run = 0.35, x0 = -0.65, xL = -2.15, z0 = -8.4, z1 = -9.7;
    const pts = [[xL, Y0 - 0.05], [xL, DECK], [x0, DECK]];
    let x = x0;
    for (let k = n - 1; k >= 1; k--){ pts.push([x, Y0 + k*rise]); x += run; pts.push([x, Y0 + k*rise]); }
    pts.push([x, Y0 - 0.05]);
    extrude(pts, z0 - z1, CON2, (z0 + z1)/2, undefined, 0.03);
    for (let k = 1; k < n; k++){
      const tx = x0 + (n - 1 - k)*run;
      add(box(0.06, 0.03, 1.22, 0), YEL, tx + 0.03, Y0 + k*rise + 0.01, (z0 + z1)/2);   // nosing
    }
    // outer railing
    const rz = z1 + 0.08, yTop = (xx) => xx <= x0 ? DECK : Y0 + (n - 1 - (xx - x0)/run) * rise;
    const posts = [xL + 0.1, x0 - 0.1, x0 + 1.2, x0 + 2.6, x0 + 4.0, x - 0.2];
    for (const px of posts){
      const y0 = yTop(px) ; rod([px, y0 - 0.02, rz], [px, y0 + 1.05, rz], 0.035, YEL, undefined, 6);
    }
    rod([xL + 0.1, DECK + 1.05, rz], [x0 - 0.1, DECK + 1.05, rz], 0.03, YEL, undefined, 6);
    rod([xL + 0.1, DECK + 0.55, rz], [x0 - 0.1, DECK + 0.55, rz], 0.025, YEL, undefined, 6);
    rod([x0 - 0.1, DECK + 1.05, rz], [x - 0.2, yTop(x - 0.2) + 1.05, rz], 0.03, YEL, undefined, 6);
    rod([x0 - 0.1, DECK + 0.55, rz], [x - 0.2, yTop(x - 0.2) + 0.55, rz], 0.025, YEL, undefined, 6);
    // landing end rail (west side)
    rod([xL + 0.1, DECK + 1.05, rz], [xL + 0.1, DECK + 1.05, z0 + 0.05], 0.03, YEL, undefined, 6);
    rod([xL + 0.1, DECK - 0.02, z0 + 0.1], [xL + 0.1, DECK + 1.05, z0 + 0.1], 0.035, YEL, undefined, 6);
  }

  // ---- generator housing on the +Z wall ----
  {
    const gx0 = -4.2, gx1 = 1.6, gz0 = 8.4, gz1 = 9.72, gy1 = 2.35, cx = (gx0 + gx1)/2, cz = (gz0 + gz1)/2, gw = gx1 - gx0;
    add(box(gw, gy1 - Y0, gz1 - gz0, 0.06), GRN, cx, (Y0 + gy1)/2, cz);
    add(box(gw + 0.2, 0.12, gz1 - gz0 + 0.12, 0.03), GRN2, cx, gy1 + 0.05, cz + 0.04);          // roof
    add(box(gw + 0.1, 0.18, gz1 - gz0 + 0.1, 0.03), CON2, cx, Y0 + 0.07, cz);                    // plinth
    // louvre panels on the outer face
    for (const lx of [gx0 + 1.1, gx0 + 2.9]){
      add(box(1.3, 1.3, 0.06, 0.02), GRN2, lx, 1.35, gz1 + 0.02);
      for (let k = 0; k < 9; k++){
        const sl = add(box(1.18, 0.05, 0.12, 0), GRN3, lx, 0.82 + k*0.13, gz1 + 0.07);
        sl.rotation.x = 0.5;
      }
    }
    // access door + handle
    add(box(1.0, 1.65, 0.06, 0.02), GRN3, gx1 - 0.85, 1.12, gz1 + 0.02);
    add(box(0.06, 0.28, 0.06, 0.01), steel, gx1 - 0.5, 1.15, gz1 + 0.08);
    for (const h of [0.55, 1.7]) add(cyl(0.035, 0.035, 0.16, 6), steel, gx1 - 1.33, h, gz1 + 0.06);
    add(box(0.5, 0.35, 0.04, 0.01), WHT, gx1 - 0.85, 1.75, gz1 + 0.06);                          // data plate
    // end grilles
    for (const ex of [gx0 - 0.02, gx1 + 0.02]){
      add(box(0.06, 1.2, 0.9, 0.02), GRN2, ex, 1.3, cz);
      for (let k = 0; k < 6; k++) add(box(0.04, 0.05, 0.8, 0), dark, ex + Math.sign(ex - cx)*0.03, 0.85 + k*0.18, cz);
    }
    // exhaust stack on the roof, braced to the wall
    rod([gx0 + 0.6, gy1, cz], [gx0 + 0.6, gy1 + 1.9, cz], 0.13, dark, undefined, 10);
    rod([gx0 + 0.6, gy1 + 1.9, cz], [gx0 + 0.6, gy1 + 2.05, cz + 0.25], 0.13, dark, undefined, 10);
    add(cyl(0.2, 0.2, 0.25, 10), steel, gx0 + 0.6, gy1 + 0.25, cz);                              // muffler collar
    rod([gx0 + 0.6, gy1 + 1.4, cz - 0.05], [gx0 + 0.6, gy1 + 1.4, 8.7 - (gy1 + 1.4 - Y0) * 0.35 / H - 0.3], 0.03, steel, undefined, 6);
    // roof vents
    for (const vx of [gx0 + 2.0, gx0 + 3.4]){ add(box(0.6, 0.2, 0.6, 0.03), GRN2, vx, gy1 + 0.2, cz); add(box(0.7, 0.05, 0.7, 0.02), GRN3, vx, gy1 + 0.32, cz); }
    // fuel tank on saddles
    const tx0 = 1.9, tx1 = 4.3, tr = 0.55;
    const tk = add(cyl(tr, tr, tx1 - tx0, 14), GRN3, (tx0 + tx1)/2, Y0 + 0.2 + tr, 9.1); tk.rotation.z = Math.PI/2;
    for (const ex of [tx0, tx1]){ const cap = add(cyl(tr*0.9, tr, 0.08, 14), GRN2, ex, Y0 + 0.2 + tr, 9.1); cap.rotation.z = Math.PI/2; }
    for (const sx of [tx0 + 0.4, tx1 - 0.4]) add(box(0.22, 0.5, 1.1, 0.03), CON2, sx, Y0 + 0.25, 9.1);
    for (const sx of [tx0 + 0.4, tx1 - 0.4]){ const strap = add(new THREE.TorusGeometry(tr + 0.02, 0.025, 4, 14, Math.PI), steel, sx, Y0 + 0.2 + tr, 9.1); strap.rotation.y = Math.PI/2; }
    add(cyl(0.12, 0.12, 0.15, 8), YEL, (tx0 + tx1)/2, Y0 + 0.25 + tr*2, 9.1);                   // filler cap
    rod([tx0, Y0 + 0.5, 9.1], [gx1, Y0 + 0.5, 9.1], 0.04, dark, undefined, 6);                     // fuel line
    // conduits up the wall to the deck
    for (const [k, dx] of [[0, -3.0], [1, -2.75], [2, -2.5]]){
      const ya = gy1 + 0.1, yb = DECK - 0.45;
      const za = 8.75 - (ya - Y0) * 0.35 / H + 0.08, zb = 8.75 - (yb - Y0) * 0.35 / H + 0.08;
      rod([dx, gy1 - 0.05, za], [dx, yb, zb], 0.05, dark, undefined, 6);
      for (const y of [ya + 0.25]) add(box(0.14, 0.06, 0.14, 0), steel, dx, y, za - 0.02);
    }
    add(box(1.1, 0.5, 0.3, 0.03), GRN2, -2.75, DECK - 0.4, 8.75 - (DECK - 0.4 - Y0) * 0.35 / H + 0.1);   // junction box
  }

  // ---- parapet: sandbag courses, team bands, seams, anchor bolts ----
  const bagG = [box(0.37, 0.22, 0.6, 0.085), box(0.35, 0.21, 0.58, 0.085), box(0.38, 0.23, 0.56, 0.085)];
  const bagM = [BAG, BAG2, BAG3];
  const bolt = cyl(0.035, 0.035, 0.05, 6);
  for (const g of parSegs){
    const P = (sv, off) => [g.a[0] + g.ux*sv - g.nx*off, g.a[1] + g.uz*sv - g.nz*off];
    const rotY = -Math.atan2(g.uz, g.ux), len = g.s1 - g.s0;
    // sandbags: three courses, staggered, the top course set back
    const nc = (g.i % 2) ? 5 : 3;                    // corner bastions carry two extra courses
    for (let c = 0; c < nc; c++){
      const step = 0.36, off0 = (c % 2) * step/2 + 0.2;
      const back = c >= 2 ? 0.05 + (c - 2)*0.04 : 0;
      for (let sv = g.s0 + off0; sv <= g.s1 - 0.2; sv += step){
        const [x, z] = P(sv, PTk/2 + back);
        const k = Math.floor(rnd()*3);
        const b = add(bagG[k], bagM[(k + c) % 3], x, PAR + 0.1 + c*0.205 - 0.02, z);
        b.rotation.y = rotY + (rnd() - 0.5) * 0.12; b.rotation.z = (rnd() - 0.5) * 0.06;
      }
    }
    // segmented team band on the parapet outer face
    const nb = Math.max(1, Math.round(len / 1.9));
    const bl = len / nb;
    for (let k = 0; k < nb; k++){
      const sv = g.s0 + bl*(k + 0.5); const [x, z] = P(sv, -0.02);
      const b = add(box(bl - 0.35, 0.3, 0.04, 0.01), team, x, DECK + 0.5, z); b.rotation.y = rotY;
    }
    // vertical joints + anchor bolts on outer face
    for (let sv = g.s0 + 1.6; sv < g.s1 - 0.5; sv += 3.2){
      const [x, z] = P(sv + 0.95, -0.01);
      const j = add(box(0.05, PH - 0.12, 0.04, 0), CON2, x, DECK + PH/2, z); j.rotation.y = rotY;
    }
    for (let sv = g.s0 + 0.3; sv < g.s1 - 0.2; sv += 0.6){
      for (const h of [DECK + 0.2, DECK + 0.82]){
        const [x, z] = P(sv, -0.01);
        const b = add(bolt, steel, x, h, z); b.rotation.set(Math.PI/2, rotY, 0, 'YXZ');
      }
    }
  }

  // ---- deck: paving, joints, safety ring, drains, tie-downs, hatch, lockers, lights ----
  {
    // concrete paving slabs on the deck (skip the turret plinth)
    const t = 1.3;
    for (let gx = -7.0; gx <= 7.0 + 1e-6; gx += t){
      for (let gz = -7.0; gz <= 7.0 + 1e-6; gz += t){
        const ax = Math.abs(gx), az = Math.abs(gz);
        if (ax + az > 2*ST - CT - 1.35) continue;                 // outside the chamfer
        if (Math.hypot(gx - RC[0], gz - RC[1]) < 5.0 + t*0.6) continue;  // under the turret plinth
        if (ax > 7.1 || az > 7.1) continue;
        add(box(t - 0.07, 0.04, t - 0.07, 0.015), (Math.round(gx*7 + gz*3) % 3) ? CON3 : CON, gx, DECK + 0.01, gz);
      }
    }
    const ring = add(new THREE.RingGeometry(5.0, 5.25, 40), YEL, RC[0], DECK + 0.035, RC[1]); ring.rotation.x = -Math.PI/2;
    for (let k = 0; k < 8; k++){
      const a = k / 8 * Math.PI * 2 + Math.PI/8, x = RC[0] + Math.cos(a)*5.6, z = RC[1] + Math.sin(a)*5.6;
      add(box(0.3, 0.04, 0.3, 0.01), steel, x, DECK + 0.05, z);
      const tr = add(new THREE.TorusGeometry(0.1, 0.025, 5, 10), steel, x, DECK + 0.13, z); tr.rotation.y = a;
    }
    for (const [x, z] of [[6.9, 3.6], [6.9, -3.6], [-6.9, 3.6], [-6.9, -3.6]]){
      add(box(0.5, 0.03, 0.5, 0.01), dark, x, DECK + 0.04, z);
      for (let k = -2; k <= 2; k++) add(box(0.04, 0.02, 0.44, 0), steel, x + k*0.09, DECK + 0.055, z);
    }
    // magazine hatch near the stair head
    add(box(1.3, 0.1, 1.3, 0.03), CON2, -1.4, DECK + 0.05, -6.5);
    add(box(1.05, 0.1, 1.05, 0.03), GRN, -1.4, DECK + 0.12, -6.5);
    for (const dz of [-0.3, 0.3]) add(cyl(0.05, 0.05, 0.22, 6), steel, -1.9, DECK + 0.14, -6.5 + dz).rotation.x = Math.PI/2;
    rod([-1.0, DECK + 0.17, -6.65], [-1.0, DECK + 0.17, -6.35], 0.03, steel);
    add(box(0.5, 0.02, 0.12, 0), YEL, -1.4, DECK + 0.18, -6.2);
    // cable tray from the generator junction to the turret ring
    add(box(0.5, 0.14, 3.5, 0.02), steel, -2.75, DECK + 0.07, 6.05);
    for (let k = 0; k < 4; k++) add(box(0.56, 0.04, 0.78, 0.01), GRN2, -2.75, DECK + 0.16, 4.6 + k*0.86);
    // fire extinguisher by the stair head
    add(box(0.3, 0.4, 0.1, 0.02), steel, -2.7, DECK + 0.55, -7.74);
    add(cyl(0.11, 0.11, 0.55, 10), M(0xb32418), -2.7, DECK + 0.55, -7.6);
    add(cyl(0.04, 0.05, 0.12, 6), dark, -2.7, DECK + 0.88, -7.6);
    // ready-ammunition lockers against the parapet inner face
    const lockAt = [[0, 3.5], [0, 9.1], [2, 3.0], [2, 6.0], [4, 3.5], [4, 9.1], [6, 9.5], [6, 11.4]];
    for (const [ei, sv] of lockAt){
      const a = PT[ei], b = PT[(ei+1)%8], L = Math.hypot(b[0]-a[0], b[1]-a[1]);
      const ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L, f = faces[ei];
      const rotY = -Math.atan2(uz, ux);
      const at = (s2, off, y, geo, mat) => { const m = add(geo, mat, a[0] + ux*s2 - f.nx*off, y, a[1] + uz*s2 - f.nz*off); m.rotation.y = rotY; return m; };
      at(sv, PTk + 0.36, DECK + 0.45, box(1.5, 0.85, 0.72, 0.05), GRN);
      at(sv, PTk + 0.36, DECK + 0.9, box(1.56, 0.08, 0.78, 0.02), GRN2);           // lid
      at(sv, PTk + 0.735, DECK + 0.6, box(1.3, 0.04, 0.03, 0), GRN3);              // lid seam
      for (const d of [-0.5, 0.5]){
        at(sv + d, PTk + 0.74, DECK + 0.68, box(0.18, 0.06, 0.06, 0.01), steel);   // latches
        at(sv + d, PTk + 0.74, DECK + 0.35, box(0.2, 0.05, 0.05, 0.01), steel);    // handles
      }
      at(sv, PTk + 0.725, DECK + 0.42, box(0.5, 0.18, 0.02, 0), YEL);              // stencil
      at(sv, PTk + 0.36, DECK + 0.02, box(1.6, 0.05, 0.8, 0.01), steel);           // skid
    }
    // floodlights on the four corner parapets, and a radio whip on one
    for (const ei of [1, 3, 5, 7]){
      const a = PT[ei], b = PT[(ei+1)%8], f = faces[ei];
      const mx = (a[0]+b[0])/2 - f.nx*(PTk + 0.18), mz = (a[1]+b[1])/2 - f.nz*(PTk + 0.18);
      add(box(0.35, 0.1, 0.35, 0.02), steel, mx, DECK + 0.05, mz);
      rod([mx, DECK, mz], [mx, PAR + 1.9, mz], 0.07, GRN2);
      rod([mx, PAR + 1.75, mz], [mx + f.nx*0.55, PAR + 1.75, mz + f.nz*0.55], 0.04, GRN2);
      const hd = add(box(0.35, 0.3, 0.55, 0.04), GRN2, mx + f.nx*0.6, PAR + 1.68, mz + f.nz*0.6); hd.rotation.y = -Math.atan2(f.nz, f.nx); hd.rotation.z = -0.4;
      const gl = add(box(0.04, 0.24, 0.45, 0), lamp, mx + f.nx*0.78, PAR + 1.6, mz + f.nz*0.78); gl.rotation.y = -Math.atan2(f.nz, f.nx); gl.rotation.z = -0.4;
      rod([mx, DECK + 0.8, mz], [mx - f.nx*0.25, DECK + 0.8, mz - f.nz*0.25], 0.03, dark);
      add(box(0.2, 0.3, 0.15, 0.02), GRN2, mx - f.nx*0.3, DECK + 0.8, mz - f.nz*0.3);  // switch box
      if (ei === 3){
        const wx = mx + 0.5, wz = mz + 0.0;
        add(box(0.3, 0.3, 0.3, 0.03), GRN2, wx, DECK + 0.15, wz);
        rod([wx, DECK + 0.3, wz], [wx, PAR + 4.2, wz], 0.025, dark, undefined, 5);
        add(cyl(0.07, 0.09, 0.25, 8), dark, wx, DECK + 0.42, wz);
      }
    }
    // deck expansion joints
    for (const x of [5.85, -6.25]) add(box(0.06, 0.02, 11.6, 0), dark, x, DECK + 0.035, 0);
    for (const z of [6.05, -6.05]) add(box(11.2, 0.02, 0.06, 0), dark, 0, DECK + 0.035, z);
  }

  // ---- pad kerb blocks ----
  {
    const pad = oct(9.95, 1.6);
    for (let i = 0; i < 8; i++){
      const a = pad[i], b = pad[(i+1)%8], L = Math.hypot(b[0]-a[0], b[1]-a[1]), ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L;
      const n = Math.max(1, Math.round(L / 1.25)), bl = L / n;
      const mx = (a[0]+b[0])/2, mz = (a[1]+b[1])/2, nl = Math.hypot(mx, mz), nx = mx/nl, nz = mz/nl;
      for (let k = 0; k < n; k++){
        const sv = bl*(k + 0.5);
        const kb = add(box(bl - 0.06, 0.12, 0.3, 0.03), CON2, a[0] + ux*sv - nx*0.17, Y0 + 0.04, a[1] + uz*sv - nz*0.17);
        kb.rotation.y = -Math.atan2(uz, ux);
      }
    }
  }

  // =====================================================================
  //  TURRET DETAIL (local, scaled with TR)
  // =====================================================================
  const tb = cyl(0.03, 0.03, 0.04, 6);
  // rotating base: bolt ring, access panels, lifting eyes
  for (let k = 0; k < 36; k++){ const a = k/36*Math.PI*2; add(tb, steel, Math.cos(a)*2.45, 0.56, Math.sin(a)*2.45, TR); }
  for (let k = 0; k < 10; k++){
    const a = k/10*Math.PI*2 + 0.3, pnl = add(box(0.06, 0.32, 0.8, 0.02), GRN3, Math.cos(a)*2.62, 0.27, Math.sin(a)*2.62, TR);
    pnl.rotation.y = -a;
  }
  add(cyl(2.9, 2.9, 0.06, 28), dark, 0, 0.02, 0, TR);                     // weather seal

  // side armour: applique panels with bolts + team bands, grab handles
  for (const sd of [-1, 1]){
    const SG = group(0, TB, sd*1.8, TR); SG.rotation.x = -sd*0.1325;
    for (const [px, py] of [[-2.05, 0.5], [-1.1, 0.5], [-2.0, 1.65], [-1.15, 1.65]]){
      add(box(0.88, 0.72, 0.08, 0.02), GRN3, px, py, sd*0.04, SG);
      for (const [bx, by] of [[-0.36, -0.28], [0.36, -0.28], [-0.36, 0.28], [0.36, 0.28]]){
        const b = add(tb, steel, px + bx, py + by, sd*0.09, SG); b.rotation.x = Math.PI/2;
      }
    }
    add(box(1.95, 0.3, 0.05, 0.01), team, -1.58, 1.08, sd*0.03, SG);      // turret side band
    add(box(0.95, 0.3, 0.05, 0.01), team, 1.0, 0.32, sd*0.03, SG);        // forward band segment under the trunnion
    for (const hx of [-2.3, -0.75]){                                       // grab handles
      rod([hx - 0.2, 2.0, sd*0.02], [hx - 0.2, 2.0, sd*0.14], 0.02, steel, SG, 5);
      rod([hx + 0.2, 2.0, sd*0.02], [hx + 0.2, 2.0, sd*0.14], 0.02, steel, SG, 5);
      rod([hx - 0.2, 2.0, sd*0.14], [hx + 0.2, 2.0, sd*0.14], 0.02, steel, SG, 5);
    }
    // ammunition feed chute from the turret to the gun pod (belt links)
    const A = new THREE.Vector3(-0.9, 1.0, sd*1.68), Bp = new THREE.Vector3(-0.15, 1.2, sd*2.15), Cc = new THREE.Vector3(-0.75, 1.15, sd*2.15);
    for (let k = 0; k <= 6; k++){
      const t = k/6, q = A.clone().multiplyScalar((1-t)*(1-t)).add(Cc.clone().multiplyScalar(2*t*(1-t))).add(Bp.clone().multiplyScalar(t*t));
      const lnk = add(box(0.2, 0.34, 0.22, 0.03), k % 2 ? GRN2 : dark, q.x, q.y, q.z, TR);
      lnk.rotation.y = -sd * t * 1.2;
    }
  }

  // rear face: stowage basket, vents, tail lights
  {
    const RG = group(-2.6, TB, 0, TR); RG.rotation.z = -0.1186;
    add(box(0.08, 0.7, 2.6, 0.02), GRN3, -0.03, 1.4, 0, RG);                // rear access panel
    for (let k = 0; k < 7; k++) add(box(0.04, 0.05, 2.3, 0), dark, -0.08, 1.15 + k*0.08, 0, RG);   // vent slats
    for (const z of [-1.3, -0.45, 0.45, 1.3]) rod([0, 0.35, z], [-0.5, 0.35, z], 0.025, steel, RG, 5);
    rod([-0.5, 0.35, -1.4], [-0.5, 0.35, 1.4], 0.025, steel, RG, 5);
    rod([-0.5, 0.75, -1.4], [-0.5, 0.75, 1.4], 0.025, steel, RG, 5);
    for (const z of [-1.4, 1.4, 0]) rod([-0.5, 0.33, z], [-0.5, 0.77, z], 0.025, steel, RG, 5);
    for (const [z, w, c] of [[-0.85, 0.75, mats.canvas], [0.05, 0.85, mats.olive], [0.9, 0.7, mats.canvas]]) add(box(0.36, 0.38, w, 0.08), c, -0.27, 0.56, z, RG);
    for (const z of [-1.55, 1.55]){ add(box(0.08, 0.14, 0.18, 0.02), GRN2, -0.05, 0.2, z, RG); add(box(0.03, 0.1, 0.14, 0), mats.red, -0.1, 0.2, z, RG); }
  }

  // front face: headlights, smoke dischargers, applique plate
  {
    const FG = group(2.5, TB, 0, TR); FG.rotation.z = 0.343;
    add(box(0.08, 0.9, 2.0, 0.03), GRN3, 0.03, 1.0, 0, FG);
    for (const [y, z] of [[0.65, -0.8], [0.65, 0.8], [1.35, -0.8], [1.35, 0.8], [0.65, 0], [1.35, 0]]){ const b = add(tb, steel, 0.08, y, z, FG); b.rotation.z = Math.PI/2; }
    for (const z of [-0.95, 0.95]){
      add(box(0.12, 0.2, 0.3, 0.02), GRN2, 0.05, 0.25, z, FG);
      add(box(0.03, 0.14, 0.22, 0), lamp, 0.12, 0.25, z, FG);
      rod([0.1, 0.38, z - 0.18], [0.1, 0.38, z + 0.18], 0.015, steel, FG, 4);
    }
    // smoke grenade launcher banks on the front corners
    for (const sd of [-1, 1]){
      const SM = group(1.95, 1.75, sd*1.55, TR); SM.rotation.y = sd*0.55;
      add(box(0.35, 0.22, 0.55, 0.03), GRN2, 0, 0, 0, SM);
      for (let k = 0; k < 4; k++){
        const tu = add(cyl(0.07, 0.07, 0.4, 8), GRN2, 0.15, 0.15, -0.2 + k*0.13, SM); tu.rotation.z = -0.9;
        const cp = add(cyl(0.075, 0.075, 0.04, 8), dark, 0.3, 0.26, -0.2 + k*0.13, SM); cp.rotation.z = -0.9;
      }
    }
  }

  // roof: bolts, hatches, periscopes, EO sight, antennas
  {
    const RY = TT + 0.08;
    // bolts around the roof plate edge
    for (let i = 0; i < 6; i++){
      const a = tTop[i], b = tTop[(i+1)%6], L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.round(L / 0.3);
      for (let k = 0; k < n; k++){ const t = (k + 0.5)/n; add(tb, steel, (a[0] + (b[0]-a[0])*t)*0.93, RY + 0.01, (a[1] + (b[1]-a[1])*t)*0.93, TR); }
    }
    for (const sd of [-1, 1]){
      const hz = sd*0.85, hx = 0.15;
      add(cyl(0.42, 0.44, 0.08, 14), GRN2, hx, RY + 0.03, hz, TR);
      add(cyl(0.36, 0.38, 0.08, 14), GRN, hx, RY + 0.1, hz, TR);
      add(box(0.18, 0.1, 0.3, 0.02), steel, hx - 0.4, RY + 0.08, hz, TR);
      rod([hx + 0.1, RY + 0.16, hz - 0.15], [hx + 0.1, RY + 0.16, hz + 0.15], 0.02, steel, TR, 5);
      for (let k = 0; k < 4; k++){
        const a = -0.9 + k*0.6, px = hx + Math.cos(a)*0.52, pz = hz + Math.sin(a)*0.52;
        add(box(0.14, 0.12, 0.18, 0.02), GRN2, px, RY + 0.06, pz, TR).rotation.y = -a;
        add(box(0.03, 0.06, 0.13, 0), glass, px + Math.cos(a)*0.07, RY + 0.08, pz + Math.sin(a)*0.07, TR).rotation.y = -a;
      }
    }
    // electro-optical sight (exaggerated)
    add(box(0.55, 0.35, 0.6, 0.04), GRN2, 1.05, RY + 0.17, 0, TR);
    add(cyl(0.22, 0.25, 0.15, 12), steel, 1.05, RY + 0.4, 0, TR);
    add(box(0.75, 0.6, 0.85, 0.06), GRN3, 1.1, RY + 0.75, 0, TR);
    add(box(0.85, 0.08, 0.95, 0.03), GRN2, 1.08, RY + 1.08, 0, TR);
    add(box(0.05, 0.3, 0.62, 0.01), glass, 1.49, RY + 0.72, -0.05, TR);
    add(box(0.05, 0.1, 0.62, 0.01), GRN2, 1.5, RY + 0.92, -0.05, TR);
    const lrf = add(cyl(0.07, 0.07, 0.15, 10), glass, 1.5, RY + 0.75, 0.33, TR); lrf.rotation.z = Math.PI/2;
    // whip antennas and a GPS dome
    for (const sd of [-1, 1]){
      add(cyl(0.09, 0.11, 0.2, 8), dark, -2.15, RY + 0.1, sd*1.2, TR);
      rod([-2.15, RY + 0.18, sd*1.2], [-2.3, RY + 2.6, sd*1.3], 0.016, dark, TR, 5);
    }
    add(cyl(0.18, 0.2, 0.06, 10), dark, -0.6, RY + 0.03, 0, TR);
    add(new THREE.SphereGeometry(0.16, 10, 5, 0, Math.PI*2, 0, Math.PI/2), WHT, -0.6, RY + 0.05, 0, TR);
    // grab rail along the roof spine
    for (const z of [-0.35, 0.35]){ rod([0.6, RY, z], [0.6, RY + 0.18, z], 0.018, steel, TR, 5); rod([-0.4, RY, z], [-0.4, RY + 0.18, z], 0.018, steel, TR, 5); rod([-0.4, RY + 0.18, z], [0.6, RY + 0.18, z], 0.018, steel, TR, 5); }
  }

  // gun pods: panels, bands, bolts, barrel details
  for (const {P, sd} of pods){
    add(box(2.6, 0.18, 0.04, 0.01), team, 0.05, 0.3, sd*0.49, P);                    // pod band
    for (const px of [-0.75, 0.6]){
      add(box(1.1, 0.48, 0.05, 0.02), GRN3, px, -0.15, sd*0.49, P);
      for (const [bx, by] of [[-0.47, -0.19], [0.47, -0.19], [-0.47, 0.19], [0.47, 0.19]]){ const b = add(tb, steel, px + bx, -0.15 + by, sd*0.52, P); b.rotation.x = Math.PI/2; }
    }
    add(box(1.6, 0.06, 0.6, 0.02), GRN3, -0.2, 0.545, 0, P);                           // feed cover
    for (const hx of [-0.85, 0.45]) add(cyl(0.04, 0.04, 0.2, 6), steel, hx, 0.58, -sd*0.3, P).rotation.x = Math.PI/2;
    for (let k = 0; k < 10; k++){ add(tb, steel, -1.3 + k*0.3, 0.535, sd*0.4, P); add(tb, steel, -1.3 + k*0.3, 0.535, -sd*0.4, P); }
    add(box(0.5, 0.35, 0.4, 0.03), GRN2, 0.4, -0.65, 0, P);                            // case ejection chute
    add(box(0.42, 0.06, 0.32, 0), dark, 0.4, -0.84, 0, P);
    // barrel: jacket rings, clamp, recoil buffers, muzzle brake, muzzle-velocity radar
    for (let k = 0; k < 5; k++) add(cyl(0.225, 0.225, 0.05, 12), steel, 2.5 + k*0.28, -0.05, 0, P).rotation.z = Math.PI/2;
    for (const dz of [-0.2, 0.2]) rod([2.3, 0.24, dz], [3.4, 0.24, dz], 0.06, steel, P, 8);
    add(box(0.15, 0.2, 0.6, 0.03), dark, 3.35, 0.15, 0, P);
    add(cyl(0.15, 0.15, 0.12, 10), dark, 4.6, -0.05, 0, P).rotation.z = Math.PI/2;      // mid clamp
    const BLx = 2.3 + 4.2;
    for (let k = 0; k < 3; k++) add(cyl(0.21, 0.21, 0.04, 10), steel, BLx + 0.0 + k*0.15, -0.05, 0, P).rotation.z = Math.PI/2;
    add(box(0.4, 0.2, 0.2, 0.03), GRN2, BLx - 0.45, 0.14, 0, P);
    add(box(0.12, 0.08, 0.14, 0.01), dark, BLx - 0.45, 0.04, 0, P);
  }

  // tracking radar detail
  {
    const rimX = 1.6 - 1.5*Math.cos(0.62), rimR = 1.5*Math.sin(0.62);
    const rim = add(new THREE.TorusGeometry(rimR, 0.035, 5, 24), steel, rimX, 0, 0, TRK); rim.rotation.y = Math.PI/2;
    const fx = rimX + 0.55;
    add(cyl(0.08, 0.12, 0.22, 8), dark, fx, 0, 0, TRK).rotation.z = Math.PI/2;
    for (let k = 0; k < 3; k++){ const a = k/3*Math.PI*2 + Math.PI/2; rod([rimX, Math.cos(a)*rimR, Math.sin(a)*rimR], [fx, 0, 0], 0.018, steel, TRK, 4); }
    add(box(0.35, 0.5, 0.55, 0.04), GRN2, -0.05, 0, 0, TRK);                            // drive housing
    add(box(0.3, 0.12, 1.45, 0.03), GRN2, 0.1, -0.45, 0, TRK);                           // yoke
    for (const sd of [-1, 1]){ add(box(0.12, 0.55, 0.1, 0.02), GRN2, 0.2, -0.2, sd*0.66, TRK); add(cyl(0.08, 0.08, 0.1, 8), steel, 0.22, 0, sd*0.7, TRK).rotation.x = Math.PI/2; }
  }
  // search radar detail
  {
    add(box(0.5, 0.15, 0.5, 0.03), GRN2, -2.05, TT + 0.07, 0, TR);                       // mast base
    add(cyl(0.24, 0.24, 0.12, 10), steel, -2.05, TT + 1.3, 0, TR);                        // clamp
    rod([-1.9, TT + 0.1, 0], [-1.9, TT + 2.4, 0], 0.04, dark, TR, 5);                     // cable
    add(cyl(0.32, 0.32, 0.18, 12), GRN2, 0, -0.62, 0, SR);                                 // turntable
    for (let k = 0; k < 6; k++) add(box(0.05, 0.05, 3.0, 0), dark, 0.235, -0.38 + k*0.13, 0, SR);   // radiators
    for (let k = 0; k < 9; k++) add(box(0.05, 0.75, 0.04, 0), GRN2, 0.24, -0.06, -1.4 + k*0.35, SR);
    for (const sx of [-1, 1]) add(box(0.04, 0.2, 3.0, 0.01), team, sx*0.235, 0.42, 0, SR);  // radar band, both faces
    for (const z of [-1.62, 1.62]) add(box(0.5, 1.15, 0.08, 0.02), GRN2, 0, 0, z, SR);
    for (const z of [-1.0, 0, 1.0]) add(box(0.06, 0.15, 0.06, 0), steel, 0, 0.62, z, SR);
    add(box(0.18, 0.16, 2.8, 0.02), GRN3, 0, 0.75, 0, SR);                                // IFF array
    for (const sd of [-1, 1]) rod([0, -0.6, 0], [-0.23, -0.1, sd*1.2], 0.035, GRN2, SR, 5);
  }

  // ---- armour facing on the parapet inner face (skipped behind lockers) ----
  {
    const lockS = { 0:[3.5, 9.1], 2:[3.0, 6.0], 4:[3.5, 9.1], 6:[9.5, 11.4] };
    for (const g of parSegs){
      const rotY = -Math.atan2(g.uz, g.ux), len = g.s1 - g.s0;
      const n = Math.max(1, Math.round(len / 1.3)), pw = len / n;
      for (let k = 0; k < n; k++){
        const sv = g.s0 + pw*(k + 0.5);
        if ((lockS[g.i] || []).some(c => Math.abs(c - sv) < 1.1)) continue;
        const off = PTk + 0.03, x = g.a[0] + g.ux*sv - g.nx*off, z = g.a[1] + g.uz*sv - g.nz*off;
        const pn = add(box(pw - 0.1, 0.78, 0.06, 0.015), GRN2, x, DECK + 0.5, z); pn.rotation.y = rotY;
        for (const [du, dh] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]){
          const o2 = off + 0.04, s2 = sv + du*(pw/2 - 0.15);
          const b = add(bolt, steel, g.a[0] + g.ux*s2 - g.nx*o2, DECK + 0.5 + dh*0.3, g.a[1] + g.uz*s2 - g.nz*o2);
          b.rotation.set(Math.PI/2, rotY, 0, 'YXZ');
        }
      }
    }
  }
  // ---- steel corner guards on the eight platform arrises ----
  for (let i = 0; i < 8; i++){
    const b0 = PB[i], t0 = PT[i];
    rod([b0[0], Y0 + 0.3, b0[1]], [t0[0], DECK - 0.15, t0[1]], 0.09, GRN2, undefined, 6);
    for (let k = 0; k < 5; k++){
      const t = (k + 0.5) / 5, x = b0[0] + (t0[0]-b0[0])*t, z = b0[1] + (t0[1]-b0[1])*t;
      add(box(0.16, 0.08, 0.16, 0.02), steel, x, Y0 + 0.3 + (DECK - 0.45 - Y0)*t, z);
    }
  }
  // ---- form ties on the stair's side face ----
  {
    const n = 16, rise = H / n, run = 0.35, x0 = -0.65;
    for (let x = -2.0; x < 4.6; x += 0.55){
      const top = x <= x0 ? DECK : Y0 + (n - 1 - Math.ceil((x - x0)/run)) * rise;
      for (let y = Y0 + 0.35; y < top - 0.2; y += 0.55){ const t = add(tie, dark, x, y, -9.7); t.rotation.x = Math.PI/2; }
    }
    add(box(6.6, 0.07, 0.04, 0), CON, 1.15, Y0 + 0.2, -9.71);
  }
  // ---- extra turret armour bolts ----
  for (const sd of [-1, 1]){
    const SG = group(0, TB, sd*1.8, TR); SG.rotation.x = -sd*0.1325;
    for (let x = -2.45; x < 1.6; x += 0.28){ const b = add(tb, steel, x, 0.1, sd*0.01, SG); b.rotation.x = Math.PI/2; }
    for (let x = -2.25; x < 1.1; x += 0.28){ const b = add(tb, steel, x, 2.0, sd*0.01, SG); b.rotation.x = Math.PI/2; }
  }
  {
    const RG = group(-2.6, TB, 0, TR); RG.rotation.z = -0.1186;
    for (let z = -1.6; z <= 1.6; z += 0.27){ add(tb, steel, -0.01, 0.1, z, RG).rotation.z = Math.PI/2; add(tb, steel, -0.01, 2.0, z, RG).rotation.z = Math.PI/2; }
    const FG = group(2.5, TB, 0, TR); FG.rotation.z = 0.343;
    for (let z = -1.1; z <= 1.1; z += 0.22){ add(tb, steel, 0.01, 0.1, z, FG).rotation.z = Math.PI/2; add(tb, steel, 0.01, 2.0, z*0.82, FG).rotation.z = Math.PI/2; }
  }
  for (const {P, sd} of pods){
    for (let k = 0; k < 10; k++){ for (const y of [-0.45, 0.45]){ const b = add(tb, steel, -1.3 + k*0.3, y, sd*0.48, P); b.rotation.x = Math.PI/2; } }
    for (let k = 0; k < 10; k++){ for (const y of [-0.45, 0.45]){ const b = add(tb, steel, -1.3 + k*0.3, y, -sd*0.48, P); b.rotation.x = Math.PI/2; } }
    add(box(0.06, 0.8, 0.8, 0.02), GRN2, -1.47, 0, 0, P);                              // pod rear cap
  }

  // ---- cornice blocks under the parapet, drain slots ----
  for (const g of parSegs){
    const rotY = -Math.atan2(g.uz, g.ux), len = g.s1 - g.s0, n = Math.max(1, Math.round(len / 1.05)), bl = len / n;
    for (let k = 0; k < n; k++){
      const sv = g.s0 + bl*(k + 0.5), x = g.a[0] + g.ux*sv + g.nx*0.06, z = g.a[1] + g.uz*sv + g.nz*0.06;
      const c = add(box(bl - 0.05, 0.2, 0.2, 0.03), CON2, x, DECK - 0.12, z); c.rotation.y = rotY;
    }
    for (let sv = g.s0 + 1.2; sv < g.s1 - 0.8; sv += 2.9){
      const x = g.a[0] + g.ux*sv + g.nx*0.0, z = g.a[1] + g.uz*sv + g.nz*0.0;
      const d = add(box(0.3, 0.1, 0.04, 0), dark, x, DECK + 0.1, z); d.rotation.y = rotY;
    }
  }
  // ---- lighting conduit along the parapet inner face, with clamps ----
  for (const g of parSegs){
    const rotY = -Math.atan2(g.uz, g.ux), off = PTk + 0.06;
    const A = [g.a[0] + g.ux*(g.s0 + 0.05) - g.nx*off, g.a[1] + g.uz*(g.s0 + 0.05) - g.nz*off];
    const B = [g.a[0] + g.ux*(g.s1 - 0.05) - g.nx*off, g.a[1] + g.uz*(g.s1 - 0.05) - g.nz*off];
    rod([A[0], DECK + 0.98, A[1]], [B[0], DECK + 0.98, B[1]], 0.03, dark, undefined, 5);
    for (let sv = g.s0 + 0.35; sv < g.s1 - 0.2; sv += 0.7){
      const c = add(box(0.06, 0.1, 0.1, 0), steel, g.a[0] + g.ux*sv - g.nx*(PTk + 0.04), DECK + 0.98, g.a[1] + g.uz*sv - g.nz*(PTk + 0.04)); c.rotation.y = rotY;
    }
  }
  // ---- wall formwork lines, bulkhead lights, downpipes ----
  for (let i = 0; i < 8; i++){
    const f = faces[i];
    for (const h of [0.95, 2.5]) fAdd(i, box(0.03, 0.03, (f.L + f.LT)/2 - 0.4, 0), CON2, 0.01, h, 0);
  }
  for (const [i, z] of [[0, -6.1], [0, 5.7], [2, -5.9], [2, 5.9], [4, -6.0], [4, 6.0], [6, -6.1]]){
    fAdd(i, box(0.1, 0.22, 0.32, 0.03), GRN2, 0.05, 2.75, z);
    fAdd(i, box(0.06, 0.15, 0.24, 0.01), lamp, 0.12, 2.75, z);
    fAdd(i, box(0.06, 0.03, 0.3, 0), steel, 0.15, 2.88, z);
    rod([0.04, 2.6, z], [0.04, 2.0, z], 0.025, dark, faces[i].T, 5);
  }
  for (const [i, z] of [[0, 6.0], [4, -6.2], [4, 6.2]]){
    rod([0.12, 0.1, z], [0.12, faces[i].slant - 0.3, z], 0.065, GRN2, faces[i].T, 8);
    for (const h of [0.6, 1.5, 2.4]) fAdd(i, box(0.14, 0.06, 0.2, 0.01), steel, 0.08, h, z);
    fAdd(i, box(0.4, 0.12, 0.18, 0.02), GRN2, 0.28, 0.12, z);
  }
  // ---- turret base skirt plates, mast rungs, radar dipoles ----
  for (let k = 0; k < 24; k++){
    const a = k/24*Math.PI*2, pl = add(box(0.04, 0.16, 0.6, 0.01), dark, Math.cos(a)*2.66, 0.08, Math.sin(a)*2.66, TR);
    pl.rotation.y = -a;
  }
  for (let k = 0; k < 7; k++) rod([-2.22, TT + 0.35 + k*0.3, -0.13], [-2.22, TT + 0.35 + k*0.3, 0.13], 0.015, steel, TR, 4);
  for (const sd of [-1, 1]) rod([-2.22, TT + 0.3, sd*0.13], [-2.22, TT + 2.2, sd*0.13], 0.018, steel, TR, 4);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) add(box(0.06, 0.06, 0.18, 0), GRN3, 0.27, -0.32 + r*0.13 + 0.065, -1.35 + c*0.3, SR);
  for (let k = 0; k < 5; k++) add(box(0.05, 0.9, 0.06, 0), GRN2, -0.24, -0.05, -1.2 + k*0.6, SR);
  // stair balusters
  {
    const n = 16, rise = H / n, run = 0.35, x0 = -0.65, rz = -9.62;
    for (let k = 1; k < n - 1; k += 1){
      const x = x0 + k*run + 0.17, y = Y0 + (n - 1 - k) * rise;
      if (x > 4.4) break;
      rod([x, y, rz], [x, y + 0.98 - 0.02, rz], 0.015, YEL, undefined, 4);
    }
  }

  // ---- ready-round racks on the deck (ammunition cans in steel racks) ----
  for (const [ei, sv] of [[4, 6.3], [0, 6.3]]){
    const a = PT[ei], b = PT[(ei+1)%8], L = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L, f = faces[ei], rotY = -Math.atan2(uz, ux);
    const at = (s2, off, y, geo, mat) => { const m = add(geo, mat, a[0] + ux*s2 - f.nx*off, y, a[1] + uz*s2 - f.nz*off); m.rotation.y = rotY; return m; };
    for (const d of [-0.85, 0.85]) at(sv + d, PTk + 0.3, DECK + 0.5, box(0.06, 1.0, 0.55, 0.01), steel);
    for (const y of [0.05, 0.5]) at(sv, PTk + 0.3, DECK + y + 0.02, box(1.76, 0.05, 0.55, 0.01), steel);
    for (const y of [0.07, 0.52]) for (let k = 0; k < 5; k++){
      at(sv - 0.66 + k*0.33, PTk + 0.3, DECK + y + 0.18, box(0.26, 0.3, 0.45, 0.03), k % 2 ? GRN2 : GRN);
      at(sv - 0.66 + k*0.33, PTk + 0.3, DECK + y + 0.35, box(0.12, 0.04, 0.06, 0), steel);
    }
  }
  // ---- dish back ribs, extra barrel rings ----
  for (let k = 0; k < 8; k++){
    const a = k/8*Math.PI*2, r0 = 0.25, r1 = 0.82;
    const xa = 1.6 - Math.sqrt(2.25 - r0*r0) - 0.03, xb = 1.6 - Math.sqrt(2.25 - r1*r1) - 0.03;
    rod([xa, Math.cos(a)*r0, Math.sin(a)*r0], [xb, Math.cos(a)*r1, Math.sin(a)*r1], 0.025, steel, TRK, 4);
  }
  for (const {P} of pods){
    for (let k = 0; k < 6; k++) add(cyl(0.135, 0.135, 0.05, 10), dark, 4.0 + k*0.38, -0.05, 0, P).rotation.z = Math.PI/2;
    for (let k = 0; k < 4; k++){ const sl = add(box(0.06, 0.03, 0.42, 0), BLK, 6.55 + k*0.1, -0.05, 0, P); }
  }
  // ---- inclined ammunition conveyor on the rear wall, from the lockers to the deck ----
  {
    const i = 4, T = faces[i].T;
    add(box(0.42, faces[i].slant - 0.4, 0.5, 0.04), GRN, 0.25, (faces[i].slant)/2 + 0.05, 3.85, T);
    for (let k = 0; k < 8; k++) add(box(0.48, 0.04, 0.56, 0), GRN2, 0.25, 0.45 + k*0.35, 3.85, T);
    add(box(0.5, 0.35, 0.6, 0.03), GRN2, 0.27, 0.25, 3.85, T);
    for (const h of [1.0, 2.2]) add(box(0.1, 0.08, 0.7, 0.01), steel, 0.05, h, 3.85, T);
  }

  // ---- finishing details ----
  // bolts around the armoured door frame
  for (let h = 0.15; h < 2.6; h += 0.3) for (const z of [-0.98, 0.98]){ const b = fAdd(0, bolt, steel, 0.19, h, z + (z > 0 ? 0.07 : -0.07)); b.rotation.z = Math.PI/2; }
  for (let z = -0.9; z <= 0.91; z += 0.3){ const b = fAdd(0, bolt, steel, 0.19, 2.62, z); b.rotation.z = Math.PI/2; }
  // generator housing: panel seams, rivets, lifting eyes, battery box, earth rod
  {
    const gx0 = -4.2, gx1 = 1.6, gz1 = 9.72, gy1 = 2.35;
    for (const sx of [gx0 + 0.25, gx0 + 2.0, gx0 + 3.8, gx1 - 0.2]){
      add(box(0.06, gy1 - Y0 - 0.3, 0.04, 0), GRN2, sx, (Y0 + gy1)/2 + 0.05, gz1 + 0.01);
      for (let y = Y0 + 0.35; y < gy1 - 0.1; y += 0.32) add(tb, steel, sx, y, gz1 + 0.035).rotation.x = Math.PI/2;
    }
    for (let x = gx0 + 0.3; x < gx1 - 0.1; x += 0.35) add(tb, steel, x, gy1 + 0.0, gz1 + 0.07).rotation.x = Math.PI/2;
    for (const [x, z] of [[gx0 + 0.3, 8.7], [gx1 - 0.3, 8.7], [gx0 + 0.3, 9.45], [gx1 - 0.3, 9.45]]){
      const e = add(new THREE.TorusGeometry(0.08, 0.02, 4, 8), steel, x, gy1 + 0.16, z); e.rotation.y = Math.PI/2;
    }
    add(box(0.7, 0.45, 0.5, 0.03), GRN2, gx0 - 0.45, Y0 + 0.23, 9.3);
    add(box(0.74, 0.05, 0.54, 0.01), GRN3, gx0 - 0.45, Y0 + 0.48, 9.3);
    rod([gx0 - 0.25, Y0 + 0.45, 9.3], [gx0, Y0 + 0.9, 9.3], 0.025, dark, undefined, 4);
    rod([gx0 - 0.85, Y0, 9.6], [gx0 - 0.85, Y0 + 0.5, 9.6], 0.02, M(0x9a6a3a), undefined, 4);
    rod([gx0 - 0.85, Y0 + 0.45, 9.6], [gx0 - 0.02, Y0 + 0.45, 9.6], 0.012, M(0x2f6a2f), undefined, 4);
  }
  // pad corner drain grates
  for (const [x, z] of [[9.0, 7.3], [-9.0, 7.3], [-9.0, -7.3], [9.0, 6.6]]){
    add(box(0.5, 0.03, 0.5, 0.01), dark, x, Y0 + 0.01, z);
    for (let k = -2; k <= 2; k++) add(box(0.04, 0.02, 0.44, 0), steel, x + k*0.09, Y0 + 0.03, z);
  }
  // turret: tow eyes, roof ventilators, blank tactical number plates
  for (const sd of [-1, 1]){
    const te = add(new THREE.TorusGeometry(0.12, 0.035, 5, 10), steel, 2.42, 0.75, sd*0.7, TR); te.rotation.y = Math.PI/2;
    add(cyl(0.1, 0.12, 0.12, 8), GRN2, -1.0, TT + 0.14, sd*0.95, TR);
    add(cyl(0.16, 0.16, 0.06, 8), GRN3, -1.0, TT + 0.23, sd*0.95, TR);
  }
  for (const z of [-0.6, 0.6]){ const pl = add(box(0.04, 0.22, 0.45, 0.01), WHT, -2.6 + 0.2*0.1186 - 0.03, TB + 0.2, z, TR); pl.rotation.z = -0.1186; }
  // locker-bank hinge bolts on the chamfer faces
  for (const i of [1, 3, 5, 7]) for (const h of [0.45, 1.8]) for (const z of [-0.55, 0.55]){ const b = fAdd(i, bolt, steel, 0.14, h, z); b.rotation.z = Math.PI/2; }
}});
