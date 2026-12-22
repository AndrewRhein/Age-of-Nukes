// BMP-3 amphibious infantry fighting vehicle — built from scratch for the RTS roster.
// Axes: +X front, +Y up, +Z vehicle's right. Units ≈ metres.
registerVehicle({ id:'bmp3', nation:'Russia', name:'BMP-3', role:'Amphibious infantry fighting vehicle', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;

  // ---------- materials ----------
  const C   = camo(['#55603a', '#9e8a5a', '#55603a', '#2e2b22'], {scale:0.85, seed:5});   // 3-tone camo hull
  const CT  = camo(['#55603a', '#9e8a5a', '#55603a', '#2e2b22'], {scale:1.1, seed:11});   // turret pattern (different blotches)
  const GRN = paint(0x4f5a34);                 // plain green for small parts
  const GRN2 = paint(0x434c2c);                // darker green fittings
  const seam = M(0x2f3324);                    // engraved lines / panel gaps
  const wheelM = paint(0x4a5431);
  const hubM = M(0x343a25);
  const cable = M(0x4a4a44);
  const white = M(0xe8e6dc);
  const {steel, dark, rubber, track, pad, glass, lamp, red, brass, canvas} = mats;

  const L = 3.37, R = -3.36;                   // hull front / rear x
  const DECK = 1.64;                            // hull roof height
  const GX0 = 1.35, GY0 = DECK, GY1 = 1.0;      // upper glacis from (GX0,DECK) down to (L,GY1)
  const k = (GY0 - GY1) / (L - GX0), ga = Math.atan(k);
  const glacisY = x => GY0 - (x - GX0) * k;
  // place a part lying on the glacis (h = part thickness normal to the plate)
  function onGlacis(geo, mat, x, z, h, parent){
    const m = add(geo, mat, x + Math.sin(ga) * h / 2, glacisY(x) + Math.cos(ga) * h / 2, z, parent);
    m.rotation.z = -ga; return m;
  }
  const rotX = m => (m.rotation.x = Math.PI / 2, m);
  const rotZ = m => (m.rotation.z = Math.PI / 2, m);

  // ---------- hull ----------
  // lower hull (boat-shaped belly between the tracks, steep lower glacis)
  extrude([[R + 0.06, 0.45], [2.88, 0.45], [L, 0.93], [L, 1.16], [R, 1.16], [R, 0.56]], 2.24, C, 0);
  // upper hull: full width over the tracks, long flat glacis
  extrude([[R, 1.12], [2.3, 1.12], [3.05, 0.9], [L, 0.92], [L, GY1], [GX0, DECK], [R + 0.05, DECK], [R, DECK - 0.05]], 3.1, C, 0);
  // raised roof over the rear troop corridor (troops exit through it to the rear doors)
  plate([[-1.68, -0.74], [-1.68, 0.74], [R + 0.02, 0.74], [R + 0.02, -0.74]], DECK - 0.02, 1.87, C);
  // sloped front of the raised section
  extrude([[-1.68, DECK - 0.02], [-1.55, DECK - 0.02], [-1.68, 1.87]], 1.48, C, 0, undefined, 0.02);

  // hull bottom keel line & lower glacis seam
  add(box(0.03, 0.03, 2.1), seam, 2.88, 0.46, 0);
  // seam where upper glacis meets the deck
  onGlacis(box(0.04, 0.02, 2.9), seam, GX0 + 0.06, 0, 0.02);

  // ---------- trim vane (wave-breaker), folded flat on the glacis ----------
  const vaneLen = 1.5, vx = L - 0.08 - vaneLen / 2 * Math.cos(ga);
  onGlacis(box(vaneLen, 0.05, 2.3), GRN, vx, 0, 0.1);
  // stiffening ribs on the vane
  [-0.9, -0.3, 0.3, 0.9].forEach(z => onGlacis(box(vaneLen - 0.1, 0.06, 0.05), GRN2, vx, z, 0.2));
  onGlacis(box(0.06, 0.06, 2.2), GRN2, vx - 0.55, 0, 0.2);
  // hinges at the nose
  [-0.95, -0.35, 0.35, 0.95].forEach(z => rotX(add(cyl(0.05, 0.05, 0.22, 8), steel, L - 0.06, GY1 + 0.04, z)));
  // folding struts from the vane to brackets near the bow
  [-1.18, 1.18].forEach(z => {
    onGlacis(box(0.9, 0.06, 0.06), steel, vx + 0.05, z, 0.12);
    onGlacis(box(0.14, 0.12, 0.1), GRN2, vx - 0.42, z, 0.12);
  });

  // ---------- bow: machine-gun ports, headlights, tow hooks ----------
  [-1, 1].forEach(sd => {
    const z = sd * 1.25;
    const bx = 2.62;
    // armoured blister on the glacis corner + ball mount + MG barrel
    onGlacis(box(0.42, 0.18, 0.44), C, bx, z, 0.18);
    const ball = add(new THREE.SphereGeometry(0.11, 10, 8), GRN2, bx + 0.22, glacisY(bx) + 0.13, z);
    const mg = rotZ(add(cyl(0.022, 0.022, 0.45, 6), steel, bx + 0.48, glacisY(bx) + 0.13, z));
    rotZ(add(cyl(0.035, 0.035, 0.1, 6), steel, bx + 0.68, glacisY(bx) + 0.13, z));   // flash hider
    // headlight cluster with guard cage
    const hx = 1.95;
    onGlacis(box(0.2, 0.16, 0.26), GRN2, hx, sd * 1.3, 0.16);
    const lens = add(box(0.03, 0.12, 0.2), lamp, hx + 0.12, glacisY(hx) + 0.11, sd * 1.3);
    add(box(0.03, 0.08, 0.08), red, hx + 0.12, glacisY(hx) + 0.12, sd * 1.47);        // side marker
    onGlacis(box(0.26, 0.2, 0.03), steel, hx + 0.02, sd * 1.15, 0.26);              // guard bars
    onGlacis(box(0.26, 0.2, 0.03), steel, hx + 0.02, sd * 1.45, 0.26);
    onGlacis(box(0.03, 0.03, 0.33), steel, hx + 0.14, sd * 1.3, 0.38);
    // tow hooks on the lower glacis
    add(box(0.16, 0.14, 0.14), steel, L + 0.02, 0.85, sd * 0.75);
    add(new THREE.TorusGeometry(0.07, 0.025, 5, 8), steel, L + 0.08, 0.76, sd * 0.75).rotation.y = Math.PI / 2;
    // front fender corner / mudguard
    add(box(0.5, 0.04, 0.36), rubber, 3.05, 0.92, sd * 1.33).rotation.z = -0.28;
  });
  // spare track links stowed on the lower glacis
  for(let i = 0; i < 3; i++){
    const l = add(box(0.16, 0.05, 0.42), track, 3.0 + i * 0.13, 0.58 + i * 0.14, 0);
    l.rotation.z = Math.atan2(0.48, 0.47);
  }

  // ---------- front deck: driver + two bow gunners' hatches ----------
  [[-0.92, 0.96], [0, 1.0], [0.92, 0.96]].forEach(([z, x], i) => {
    add(cyl(0.28, 0.3, 0.07, 10), C, x, DECK + 0.035, z);
    add(cyl(0.22, 0.22, 0.04, 10), GRN2, x, DECK + 0.09, z);
    add(box(0.1, 0.06, 0.06), steel, x - 0.18, DECK + 0.1, z);                     // hinge
    add(box(0.05, 0.05, 0.22), steel, x + 0.06, DECK + 0.12, z);                   // handle
    // periscope blocks in front of each hatch
    const nP = i === 1 ? 3 : 2;
    for(let j = 0; j < nP; j++){
      const pz = z + (j - (nP - 1) / 2) * 0.18;
      add(box(0.14, 0.12, 0.13), GRN2, x + 0.34, DECK + 0.06, pz);
      add(box(0.02, 0.06, 0.1), glass, x + 0.415, DECK + 0.08, pz);
    }
  });
  // grab handles on the front deck
  [[0.55, -1.3], [0.55, 1.3]].forEach(([x, z]) => add(box(0.3, 0.05, 0.04), steel, x, DECK + 0.03, z));

  // ---------- hull sides: firing ports, vision blocks, tow cables, tools ----------
  [-1, 1].forEach(sd => {
    const zs = sd * 1.55;
    // firing ports with armoured balls and vision blocks over the troop compartment
    [-0.95, -1.75].forEach(x => {
      add(box(0.22, 0.2, 0.06), GRN2, x, 1.46, zs + sd * 0.02);
      rotX(add(cyl(0.05, 0.05, 0.06, 8), rubber, x, 1.46, zs + sd * 0.06));
      add(box(0.2, 0.1, 0.1), GRN2, x, DECK + 0.05, sd * 1.47);
      add(box(0.16, 0.05, 0.02), glass, x, DECK + 0.06, sd * 1.525);
    });
    // tow cable running along the side wall with eye ends and clamps
    rotZ(add(cyl(0.035, 0.035, 3.0, 6), cable, -1.0, 1.24, zs + sd * 0.04));
    [-2.5, 0.5].forEach(x => add(new THREE.TorusGeometry(0.07, 0.022, 5, 8), cable, x, 1.24, zs + sd * 0.04));
    [-2.0, -1.0, 0.0].forEach(x => add(box(0.06, 0.1, 0.08), steel, x, 1.24, zs + sd * 0.03));
    // fender edge strip
    add(box(5.6, 0.04, 0.05), GRN2, -0.5, 1.13, zs);
    // stowage bin on the front of the side wall
    add(box(0.7, 0.32, 0.12), C, 1.0, 1.36, zs + sd * 0.06);
    add(box(0.66, 0.03, 0.02), seam, 1.0, 1.42, zs + sd * 0.125);
    [0.8, 1.2].forEach(x => add(box(0.05, 0.08, 0.03), steel, x, 1.48, zs + sd * 0.12));
  });
  // exhaust outlet on the left rear side
  add(box(0.5, 0.3, 0.1), GRN2, -2.75, 1.42, -1.6);
  for(let i = 0; i < 4; i++) add(box(0.44, 0.03, 0.03), dark, -2.75, 1.32 + i * 0.065, -1.66);
  // shovel and crowbar on the right side deck edge
  add(box(0.9, 0.04, 0.08), M(0x6b5534), 0.1, DECK + 0.02, 1.4);
  add(box(0.24, 0.03, 0.18), steel, 0.62, DECK + 0.02, 1.4);
  add(box(1.1, 0.04, 0.04), steel, 0.1, DECK + 0.02, 1.27);

  // ---------- rear engine deck: louvres either side of the corridor ----------
  [-1, 1].forEach(sd => {
    const zc = sd * 1.13;
    add(box(1.45, 0.04, 0.6), dark, -2.45, DECK + 0.02, zc);
    for(let i = 0; i < 7; i++) add(box(0.08, 0.05, 0.56), steel, -3.05 + i * 0.2, DECK + 0.045, zc);
    add(box(1.5, 0.05, 0.04), GRN2, -2.45, DECK + 0.03, zc + sd * 0.32);       // frame
    add(cyl(0.09, 0.09, 0.05, 8), brass, -1.85, DECK + 0.03, sd * 1.35);        // fuel filler
  });
  // roof hatches over the troop corridor (hinged outward, as on the real vehicle)
  [-1, 1].forEach(sd => {
    add(box(1.25, 0.04, 0.62), C, -2.55, 1.885, sd * 0.37);
    add(box(1.15, 0.02, 0.02), seam, -2.55, 1.9, sd * 0.06);
    [-2.95, -2.15].forEach(x => add(cyl(0.04, 0.04, 0.14, 6), steel, x, 1.9, sd * 0.7).rotation.x = Math.PI / 2);
    add(box(0.25, 0.04, 0.04), steel, -2.55, 1.92, sd * 0.25);                 // handle
    // periscope at the front of the corridor
    add(box(0.12, 0.12, 0.14), GRN2, -1.85, 1.93, sd * 0.4);
    add(box(0.02, 0.06, 0.1), glass, -1.78, 1.95, sd * 0.4);
  });
  // stowed air-intake / snorkel pipe along the left side of the corridor, in clamps
  rotZ(add(cyl(0.1, 0.1, 1.6, 10), GRN, -2.5, DECK + 0.13, -0.85));
  add(cyl(0.12, 0.12, 0.1, 10), GRN2, -1.66, DECK + 0.13, -0.85).rotation.z = Math.PI / 2;
  [-3.0, -2.0].forEach(x => {
    add(box(0.08, 0.14, 0.26), steel, x, DECK + 0.07, -0.85);
    add(new THREE.TorusGeometry(0.11, 0.02, 4, 10), steel, x, DECK + 0.13, -0.85).rotation.y = Math.PI / 2;
  });
  // jerrycans in a rack on the right rear deck
  [-3.05, -2.7].forEach(x => {
    add(box(0.3, 0.34, 0.16), paint(0x56603a), x, DECK + 0.17, 0.92).rotation.y = Math.PI / 2;
    add(box(0.06, 0.05, 0.05), steel, x, DECK + 0.36, 0.92);
  });
  add(box(0.7, 0.04, 0.04), steel, -2.87, DECK + 0.1, 1.02);

  // ---------- rear: troop doors, water-jet outlets, lights ----------
  [-1, 1].forEach(sd => {
    const z = sd * 0.37;
    add(box(0.06, 0.82, 0.64), C, R - 0.03, 1.43, z);                              // door
    add(box(0.02, 0.76, 0.02), seam, R - 0.065, 1.43, sd * 0.05);
    add(box(0.03, 0.08, 0.16), glass, R - 0.07, 1.62, z);                          // vision block
    rotX(add(cyl(0.04, 0.04, 0.05, 8), rubber, R - 0.07, 1.36, z + sd * 0.1));     // firing port
    add(box(0.05, 0.04, 0.24), steel, R - 0.08, 1.28, z - sd * 0.1);               // handle
    [1.2, 1.7].forEach(y => add(cyl(0.035, 0.035, 0.12, 6), steel, R - 0.05, y, sd * 0.69));   // hinges
    // boarding step under each door
    add(box(0.22, 0.05, 0.5), steel, R - 0.1, 0.98, z);
    add(box(0.05, 0.14, 0.05), steel, R - 0.06, 1.04, z + 0.22);
    add(box(0.05, 0.14, 0.05), steel, R - 0.06, 1.04, z - 0.22);
    // water-jet outlet with hinged cover at the lower rear corners
    const wz = sd * 0.82;
    add(box(0.14, 0.42, 0.46), GRN2, R - 0.05, 0.72, wz);
    rotZ(add(cyl(0.17, 0.17, 0.06, 12), dark, R - 0.13, 0.72, wz));
    add(box(0.05, 0.38, 0.4), C, R - 0.18, 0.72, wz).rotation.y = sd * 0.25;     // flap cover, partly open
    add(cyl(0.025, 0.025, 0.44, 6), steel, R - 0.14, 0.72, wz + sd * 0.21);        // flap hinge pin
    // tail lights with guards and rear tow hooks
    add(box(0.06, 0.1, 0.22), red, R - 0.04, 1.75, sd * 1.25);
    add(box(0.1, 0.16, 0.04), steel, R - 0.07, 1.75, sd * 1.38);
    add(box(0.15, 0.14, 0.14), steel, R - 0.07, 0.62, sd * 1.3 * 0.42);
    add(new THREE.TorusGeometry(0.07, 0.025, 5, 8), steel, R - 0.14, 0.54, sd * 1.3 * 0.42).rotation.y = Math.PI / 2;
    // rear stowage box on the corner
    add(box(0.26, 0.34, 0.55), C, R - 0.13, 1.4, sd * 1.22);
    add(box(0.04, 0.03, 0.5), steel, R - 0.27, 1.5, sd * 1.22);
    // rubber mudflaps
    add(box(0.05, 0.4, 0.38), rubber, R + 0.05, 0.9, sd * 1.33);
  });
  // tactical number plate on the rear raised section
  add(box(0.03, 0.12, 0.5), white, R - 0.01, 1.78, 0);

  // ---------- running gear (6 road wheels, front idler, rear sprocket, 3 return rollers) ----------
  const TZ = 1.33, TW = 0.36;
  const SP = [-3.0, 0.6, 0.34], ID = [2.85, 0.57, 0.3];      // [x, y, r]
  function beltPath(t, inset){
    const pts = [];
    const yb = inset;
    pts.push([-2.55 + inset, yb], [2.45 - inset, yb]);
    for(let i = 0; i <= 8; i++){ const a = -Math.PI / 3 + i / 8 * (Math.PI / 2 + Math.PI / 3); pts.push([ID[0] + Math.cos(a) * (ID[2] + t), ID[1] + Math.sin(a) * (ID[2] + t)]); }
    for(let i = 0; i <= 8; i++){ const a = Math.PI / 2 + i / 8 * (Math.PI * 0.85); pts.push([SP[0] + Math.cos(a) * (SP[2] + t), SP[1] + Math.sin(a) * (SP[2] + t)]); }
    return pts;
  }
  [-1, 1].forEach(sd => {
    const z = sd * TZ;
    // track belt (ring)
    const outer = beltPath(0.06, 0), inner = beltPath(0.0, 0.06);
    const sh = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], p[1])));
    sh.holes.push(new THREE.Path(inner.map(p => new THREE.Vector2(p[0], p[1]))));
    const tg = new THREE.ExtrudeGeometry(sh, {depth: TW, bevelEnabled: false});
    tg.translate(0, 0, -TW / 2);
    add(tg, track, 0, 0, z);
    // track shoes on the ground run and the top run
    for(let i = 0; i < 20; i++) add(box(0.11, 0.035, TW + 0.02), pad, -2.5 + i * 0.25, 0.017, z);
    for(let i = 0; i < 22; i++){
      const x = -2.95 + i * 0.27, y = 0.92 + (x - SP[0]) / (ID[0] - SP[0]) * ((ID[1] + ID[2]) - (SP[1] + SP[2]) + 0.0) + 0.02;
      if(x > 2.8) break;
      add(box(0.09, 0.03, TW + 0.02), pad, x, y + 0.03 + 0.012, z);
    }
    // road wheels: rubber tyre, painted disc, hub cap, swing arm to the hull
    for(let i = 0; i < 6; i++){
      const x = 2.2 - i * 0.9;
      rotX(add(cyl(0.3, 0.3, 0.3, 14), rubber, x, 0.36, z));
      rotX(add(cyl(0.24, 0.24, 0.32, 14), wheelM, x, 0.36, z));
      rotX(add(cyl(0.1, 0.12, 0.36, 8), hubM, x, 0.36, z));
      const arm = add(box(0.38, 0.1, 0.12), GRN2, x - 0.17, 0.45, sd * 1.1);
      arm.rotation.z = 0.35;
    }
    // drive sprocket (rear) with teeth ring
    rotX(add(cyl(SP[2], SP[2], 0.3, 14), steel, SP[0], SP[1], z));
    rotX(add(cyl(0.2, 0.2, 0.34, 10), hubM, SP[0], SP[1], z));
    const ring = add(new THREE.TorusGeometry(SP[2] - 0.02, 0.035, 4, 14), dark, SP[0], SP[1], z + sd * 0.16);
    rotX(add(cyl(0.12, 0.12, 0.3, 8), GRN2, SP[0], SP[1], sd * 1.08));            // final drive housing
    // front idler
    rotX(add(cyl(ID[2], ID[2], 0.28, 14), wheelM, ID[0], ID[1], z));
    rotX(add(cyl(0.11, 0.11, 0.32, 8), hubM, ID[0], ID[1], z));
    rotX(add(cyl(0.08, 0.08, 0.3, 8), GRN2, ID[0], ID[1], sd * 1.08));            // idler axle mount
    // return rollers on stub axles
    [1.3, 0.0, -1.3].forEach(x => {
      rotX(add(cyl(0.08, 0.08, 0.14, 8), rubber, x, 0.8, z - sd * 0.06));
      rotX(add(cyl(0.03, 0.03, 0.2, 6), steel, x, 0.8, sd * 1.15));
    });
    // shock absorbers on the first and last wheel stations
    [2.2, -2.3].forEach(x => { const s = add(cyl(0.04, 0.04, 0.45, 6), steel, x + 0.1, 0.8, sd * 1.08); s.rotation.z = 0.5; });
  });

  // ---------- thin side skirts with team stripe ----------
  [-1, 1].forEach(sd => {
    const z = sd * 1.565;
    const xs = [2.0, 1.05, 0.1, -0.85, -1.8, -2.75];
    xs.forEach((x, i) => {
      const w = 0.92;
      add(box(w, 0.36, 0.035), GRN, x, 0.95, z);
      add(box(w - 0.06, 0.12, 0.02), team, x, 0.98, z + sd * 0.025);            // team stripe segment
      add(box(0.04, 0.04, 0.03), steel, x - w / 2 + 0.08, 1.08, z + sd * 0.02);  // bolts
      add(box(0.04, 0.04, 0.03), steel, x + w / 2 - 0.08, 1.08, z + sd * 0.02);
    });
    // short sloped front skirt by the idler
    const f = add(box(0.38, 0.3, 0.035), GRN, 2.6, 0.95, z); f.rotation.z = -0.3;
  });

  // ---------- turret ----------
  const T = group(-0.35, DECK, 0);
  add(cyl(1.02, 1.05, 0.08, 16), GRN2, 0, 0.04, 0, T);                         // ring collar
  frustum(
    [[0.95, -0.6], [0.95, 0.6], [0.55, 1.06], [-0.9, 1.06], [-1.15, 0.75], [-1.15, -0.75], [-0.9, -1.06], [0.55, -1.06]],
    [[0.72, -0.48], [0.72, 0.48], [0.36, 0.86], [-0.8, 0.86], [-1.0, 0.62], [-1.0, -0.62], [-0.8, -0.86], [0.36, -0.86]],
    0.07, 0.58, CT, T);
  // roof plate seam
  add(box(1.3, 0.02, 0.02), seam, -0.2, 0.59, 0, T);

  // gun mantlet (wide, carries the 100 mm, the 30 mm and the coaxial MG)
  const G = group(0.95, 0.33, 0, T);
  add(box(0.36, 0.38, 1.05), CT, 0.05, 0, 0, G);
  add(box(0.24, 0.3, 0.42), GRN, 0.28, 0, 0, G);                                // 100 mm cradle
  // 2A70 100 mm gun-launcher
  rotZ(add(cyl(0.11, 0.11, 0.5, 10), steel, 0.6, 0, 0, G));
  rotZ(add(cyl(0.08, 0.085, 2.5, 10), steel, 2.05, 0, 0, G));
  [1.2, 1.9, 2.6].forEach(x => rotZ(add(cyl(0.092, 0.092, 0.07, 10), dark, x, 0, 0, G)));   // sleeve bands
  rotZ(add(cyl(0.095, 0.09, 0.18, 10), steel, 3.33, 0, 0, G));                  // muzzle
  // 2A72 30 mm coaxial cannon on the right
  add(box(0.3, 0.16, 0.18), GRN, 0.35, 0.02, 0.33, G);
  rotZ(add(cyl(0.055, 0.055, 0.7, 8), steel, 0.85, 0.02, 0.33, G));             // recoil jacket
  rotZ(add(cyl(0.03, 0.03, 1.75, 8), steel, 2.05, 0.02, 0.33, G));
  rotZ(add(cyl(0.045, 0.045, 0.14, 8), steel, 2.95, 0.02, 0.33, G));            // muzzle brake
  add(box(0.12, 0.05, 0.04), steel, 0.8, 0.09, 0.33, G);                        // jacket clamp
  // 7.62 mm PKT coaxial MG on the left
  add(box(0.22, 0.12, 0.12), GRN, 0.3, -0.04, -0.34, G);
  rotZ(add(cyl(0.022, 0.022, 0.5, 6), steel, 0.65, -0.04, -0.34, G));
  // mantlet seam / dust cover lines
  add(box(0.02, 0.32, 1.0), seam, 0.235, 0, 0, G);

  // gunner's sight (left) — armoured box with doors
  add(box(0.48, 0.3, 0.36), CT, 0.18, 0.72, -0.45, T);
  add(box(0.03, 0.18, 0.26), glass, 0.43, 0.74, -0.45, T);
  add(box(0.04, 0.22, 0.06), GRN2, 0.44, 0.74, -0.62, T);                       // door
  add(box(0.04, 0.22, 0.06), GRN2, 0.44, 0.74, -0.28, T);
  add(box(0.5, 0.03, 0.38), GRN2, 0.18, 0.88, -0.45, T);                        // cap
  // commander's panoramic sight (right) on a pedestal
  add(cyl(0.16, 0.2, 0.18, 8), GRN2, -0.15, 0.67, 0.42, T);
  add(box(0.3, 0.24, 0.3), CT, -0.15, 0.88, 0.42, T);
  add(box(0.03, 0.14, 0.2), glass, 0.01, 0.9, 0.42, T);
  add(box(0.32, 0.03, 0.32), GRN2, -0.15, 1.01, 0.42, T);
  // OU-5 IR searchlight next to the commander's sight
  add(box(0.08, 0.14, 0.08), steel, 0.25, 0.65, 0.68, T);
  rotZ(add(cyl(0.11, 0.11, 0.2, 10), GRN2, 0.27, 0.8, 0.68, T));
  rotZ(add(cyl(0.085, 0.085, 0.02, 10), glass, 0.38, 0.8, 0.68, T));
  // crew hatches with periscopes
  [[-0.55, -0.45], [-0.6, 0.38]].forEach(([x, z]) => {
    add(cyl(0.28, 0.3, 0.07, 10), CT, x, 0.615, z, T);
    add(cyl(0.21, 0.21, 0.04, 10), GRN2, x, 0.665, z, T);
    add(box(0.08, 0.05, 0.12), steel, x - 0.22, 0.67, z, T);
    add(box(0.05, 0.04, 0.2), steel, x + 0.05, 0.69, z, T);
  });
  [[-0.2, -0.78], [-0.42, -0.78], [-0.35, 0.78]].forEach(([x, z]) => {
    add(box(0.14, 0.1, 0.12), GRN2, x, 0.63, z * 0.95, T);
    add(box(0.12, 0.05, 0.02), glass, x, 0.645, z * 1.02, T);
  });
  // 902V smoke grenade launchers: three tubes per side on the turret front cheeks
  [-1, 1].forEach(sd => {
    const g = group(0.6, 0.35, sd * 0.86, T); g.rotation.y = -sd * 0.65;
    add(box(0.22, 0.12, 0.4), GRN2, 0, -0.1, 0, g);                             // bracket
    for(let i = 0; i < 3; i++){
      const t = add(cyl(0.05, 0.05, 0.26, 8), steel, 0.05, 0.02, -0.13 + i * 0.13, g);
      t.rotation.z = -Math.PI / 2.8;
      add(cyl(0.055, 0.055, 0.03, 8), dark, 0.05 + 0.12 * Math.sin(Math.PI / 2.8), 0.02 + 0.12 * Math.cos(Math.PI / 2.8), -0.13 + i * 0.13, g).rotation.z = -Math.PI / 2.8;
    }
  });
  // team stripes on the sloped turret sides
  [-1, 1].forEach(sd => {
    const st = add(box(1.2, 0.13, 0.03), team, -0.25, 0.3, sd * 0.975, T);
    st.rotation.x = -sd * Math.atan(0.2 / 0.51);
  });
  // tactical number plates beside the stripe (rear cheek)
  [-1, 1].forEach(sd => { const p = add(box(0.3, 0.12, 0.02), white, -0.25, 0.46, sd * 0.915, T); p.rotation.x = -sd * Math.atan(0.2 / 0.51); });
  // rear bustle stowage box and antennas
  add(box(0.32, 0.32, 1.1), CT, -1.18, 0.34, 0, T);
  add(box(0.03, 0.26, 1.0), seam, -1.35, 0.34, 0, T);
  [-0.35, 0.35].forEach(z => add(box(0.05, 0.04, 0.08), steel, -1.36, 0.4, z, T));
  [[-0.95, -0.55], [-0.95, 0.55]].forEach(([x, z]) => {
    add(cyl(0.07, 0.09, 0.1, 8), GRN2, x, 0.63, z, T);
    add(cyl(0.035, 0.035, 0.12, 6), dark, x, 0.73, z, T);
    add(cyl(0.012, 0.018, 1.4, 5), dark, x, 1.48, z, T);
  });
  // wind sensor mast
  add(cyl(0.02, 0.02, 0.35, 5), steel, -0.75, 0.75, 0, T);
  add(box(0.12, 0.05, 0.05), steel, -0.75, 0.94, 0, T);
  // lifting eyes
  [[0.45, -0.7], [0.45, 0.7], [-0.85, -0.6], [-0.85, 0.6]].forEach(([x, z]) => {
    const e = add(new THREE.TorusGeometry(0.05, 0.018, 4, 6), steel, x, 0.61, z, T); e.rotation.y = Math.PI / 2;
  });
  // turret roof ventilator
  add(cyl(0.11, 0.13, 0.08, 8), GRN2, -0.3, 0.62, -0.05, T);
}});
