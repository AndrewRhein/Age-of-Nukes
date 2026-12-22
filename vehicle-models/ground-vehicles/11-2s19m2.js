registerVehicle({ id:'2s19m2', nation:'Russia', name:'2S19M2 Msta-S', role:'152 mm self-propelled howitzer', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const PI = Math.PI;
  const body  = paint(0x586237);
  const bodyD = paint(0x4b5430);          // rubber skirts / darker panels
  const seam  = M(0x353b22);
  const wheel = M(0x434a2c);
  const hubM  = M(0x2f3420);
  const cable = M(0x4a4a44);
  const wood  = M(0x6b5338);
  const white = M(0xd8d8d0);
  const S = [-1, 1];

  // ================= HULL (T-80 type) =================
  // profile: rear plate, flat roof, long upper glacis, short lower nose
  const glY = x => 1.62 - (x - 2.0) * 0.451;               // upper glacis surface height
  const GA = Math.atan(0.451);                              // glacis angle
  extrude([[-3.4,0.48],[-3.48,0.95],[-3.48,1.5],[-3.4,1.62],[2.0,1.62],[3.42,0.98],[3.42,0.86],[2.95,0.48]], 2.3, body, 0);
  // sponsons over the tracks
  S.forEach(sd => extrude([[-3.48,1.0],[-3.48,1.5],[-3.4,1.62],[2.0,1.62],[3.3,1.034],[3.3,1.0]], 0.66, body, sd*1.47, undefined, 0.03));
  // hull roof seam + rear deck lines (visible round the turret ring)
  add(box(0.04,0.02,2.2), seam, 1.95, 1.625, 0);
  // rear plate: tow hooks, lights, towing shackles, hull rear stowage box
  S.forEach(sd => {
    const h = add(box(0.16,0.14,0.14), mats.steel, -3.52, 0.78, sd*0.8);
    add(cyl(0.05,0.05,0.16,6), mats.steel, -3.6, 0.78, sd*0.8).rotation.x = PI/2;
    add(box(0.06,0.12,0.18), mats.red, -3.5, 1.38, sd*1.5);
    add(box(0.1,0.18,0.26), body, -3.52, 1.38, sd*1.5 - sd*0.24);   // light guard
  });
  add(box(0.3,0.32,1.0), body, -3.62, 1.2, 0);                       // rear hull stowage box
  add(box(0.02,0.04,0.9), seam, -3.78, 1.32, 0);
  [-0.3, 0.3].forEach(z => add(box(0.05,0.08,0.06), mats.steel, -3.78, 1.24, z));
  // unditching beam on rear brackets
  const beam = add(box(0.2,0.2,2.6), wood, -3.62, 0.92, 0);
  S.forEach(sd => add(box(0.24,0.26,0.07), mats.steel, -3.6, 0.92, sd*1.05));

  // driver's hatch & periscopes at the head of the glacis (under the gun)
  add(cyl(0.27,0.29,0.09,10), body, 1.72, 1.66, 0);
  add(box(0.18,0.04,0.05), mats.steel, 1.72, 1.72, 0.12);
  const peri = add(box(0.14,0.1,0.32), mats.glass, 2.08, glY(2.08)+0.04, 0); peri.rotation.z = -GA;
  add(box(0.1,0.14,0.36), body, 2.0, glY(2.0)+0.06, 0).rotation.z = -GA;
  // V splash board on the glacis
  S.forEach(sd => { const v = add(box(0.06,0.12,0.75), body, 2.42, glY(2.42)+0.06, sd*0.36); v.rotation.set(0, sd*0.5, -GA); });
  // glacis panel lines
  [[2.6,-0.85],[2.6,0.85],[3.05,-0.6],[3.05,0.6]].forEach(([x,z]) => { const l = add(box(0.36,0.02,0.04), seam, x, glY(x)+0.01, z); l.rotation.z = -GA; });
  // spare track links on the glacis (bolted on)
  [-0.95, -0.7, 0.7, 0.95].forEach((z,i) => {
    const x = 2.75; const l = add(box(0.24,0.06,0.24), mats.track, x, glY(x)+0.03, z); l.rotation.z = -GA;
    if(i%2===0){ const b = add(box(0.05,0.07,0.5), mats.steel, x, glY(x)+0.05, z + 0.12); b.rotation.z = -GA; }
  });
  // headlights in guards on the front of the sponsons
  S.forEach(sd => {
    const x = 2.95, z = sd*1.45, y = glY(x);
    add(box(0.22,0.16,0.2), body, x, y+0.08, z);
    add(box(0.04,0.1,0.14), mats.lamp, x+0.12, y+0.11, z);
    add(box(0.05,0.06,0.1), mats.lamp, x+0.12, y+0.1, z - sd*0.18);      // infrared / sidelight
    add(box(0.04,0.04,0.42), mats.steel, x+0.2, y+0.24, z - sd*0.06);    // guard rails
    S.forEach(k => add(box(0.24,0.04,0.04), mats.steel, x+0.08, y+0.22, z - sd*0.06 + k*0.19));
    add(box(0.04,0.22,0.04), mats.steel, x+0.2, y+0.12, z - sd*0.06 + 0.19*sd);
  });
  // front tow hooks
  S.forEach(sd => { add(box(0.16,0.16,0.18), mats.steel, 3.46, 0.92, sd*0.75); add(cyl(0.05,0.05,0.22,6), mats.steel, 3.54, 0.92, sd*0.75).rotation.x = PI/2; });

  // self-entrenching dozer blade under the nose
  const blade = add(box(0.1,0.5,2.3), body, 3.5, 0.66, 0); blade.rotation.z = 0.25;
  add(box(0.12,0.06,2.3), mats.steel, 3.58, 0.42, 0);                     // cutting edge
  add(box(0.08,0.08,2.3), body, 3.43, 0.92, 0);                           // top lip
  [-0.95, -0.35, 0.35, 0.95].forEach(z => add(box(0.08,0.4,0.06), seam, 3.53, 0.66, z).rotation.z = 0.25);   // ribs
  S.forEach(sd => {
    const arm = add(box(0.62,0.1,0.12), body, 3.15, 0.56, sd*0.85); arm.rotation.z = 0.35;
    const ram = add(cyl(0.04,0.04,0.42,6), mats.steel, 3.3, 0.8, sd*0.55); ram.rotation.z = PI/2 - 0.5;
  });

  // ================= RUNNING GEAR =================
  const wheelXs = [2.25, 1.37, 0.49, -0.39, -1.27, -2.15];
  function trackSide(sd){
    const z = sd*1.45;
    const s = new THREE.Shape();
    s.moveTo(-2.6, 0.0);
    s.lineTo(2.6, 0.0);
    s.absarc(2.93, 0.55, 0.38, -PI/2.6, PI/2, false);
    s.lineTo(-3.03, 0.99);
    s.absarc(-3.03, 0.6, 0.39, PI/2, PI*1.42, false);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth:0.58, bevelEnabled:false, curveSegments:6});
    g.translate(0,0,-0.29);
    add(g, mats.track, 0, 0, z);
    for(let i=0;i<23;i++) add(box(0.13,0.05,0.6), mats.pad, -2.6 + i*0.236, 0.02, z);      // ground pads
    for(let i=0;i<10;i++) add(box(0.12,0.04,0.6), mats.pad, -2.6 + i*0.55, 0.995, z);       // top-run links
    wheelXs.forEach(x => {
      const w = add(cyl(0.34,0.34,0.24,12), wheel, x, 0.36, z + sd*0.2); w.rotation.x = PI/2;
      const t = add(cyl(0.345,0.345,0.06,12), mats.rubber, x, 0.36, z + sd*0.33); t.rotation.x = PI/2;   // rubber tyre rim
      const h = add(cyl(0.13,0.13,0.08,8), hubM, x, 0.36, z + sd*0.36); h.rotation.x = PI/2;
      const arm = add(box(0.42,0.1,0.1), mats.steel, x + 0.18, 0.46, sd*1.17); arm.rotation.z = -0.35;  // torsion arm
    });
    // 5 return rollers (on stub axles out of the hull)
    [1.8, 0.95, 0.05, -0.85, -1.75].forEach(x => {
      const r = add(cyl(0.11,0.11,0.2,8), wheel, x, 0.88, z + sd*0.08); r.rotation.x = PI/2;
      add(box(0.08,0.08,0.3), mats.steel, x, 0.88, sd*1.18);
    });
    // drive sprocket at the rear
    const sp = add(cyl(0.38,0.38,0.14,12), mats.steel, -3.03, 0.6, z + sd*0.16); sp.rotation.x = PI/2;
    const sp2 = add(cyl(0.38,0.38,0.14,12), mats.steel, -3.03, 0.6, z - sd*0.12); sp2.rotation.x = PI/2;
    const sh = add(cyl(0.16,0.16,0.62,8), hubM, -3.03, 0.6, z + sd*0.02); sh.rotation.x = PI/2;
    for(let i=0;i<6;i++){ const a = i/6*PI*2; add(box(0.07,0.07,0.06), hubM, -3.03 + Math.cos(a)*0.25, 0.6 + Math.sin(a)*0.25, z + sd*0.24); }
    // idler at the front
    const id = add(cyl(0.3,0.3,0.24,12), wheel, 2.93, 0.55, z + sd*0.18); id.rotation.x = PI/2;
    const ih = add(cyl(0.12,0.12,0.6,8), hubM, 2.93, 0.55, z); ih.rotation.x = PI/2;
    add(box(0.4,0.14,0.14), mats.steel, 3.0, 0.6, sd*1.18);   // idler crank to hull
  }
  S.forEach(trackSide);

  // ================= SKIRTS (rubber, segmented) & MUDGUARDS =================
  const panelXs = [2.25, 1.35, 0.45, -0.45, -1.35, -2.25, -3.05];
  S.forEach(sd => {
    const z = sd*1.79;
    add(box(6.3,0.07,0.1), bodyD, -0.2, 1.6, z - sd*0.02);       // skirt rail
    panelXs.forEach((x,i) => {
      const w = i===6 ? 0.7 : 0.86;
      add(box(w, 0.92, 0.07), bodyD, x, 1.13, z, undefined, 0.02);
      add(box(w-0.2, 0.03, 0.02), seam, x, 0.75, z + sd*0.04);             // groove
      add(box(0.06,0.06,0.04), mats.steel, x - w/2 + 0.1, 1.5, z + sd*0.04);  // bolts
      add(box(0.06,0.06,0.04), mats.steel, x + w/2 - 0.1, 1.5, z + sd*0.04);
      add(box(w-0.04, 0.17, 0.025), team, x, 1.22, z + sd*0.045);            // team stripe
    });
    // armoured front skirt plate and front mudguard following the glacis
    const f = add(box(0.62,0.62,0.09), body, 2.98, 1.12, z); f.rotation.z = -0.45;
    add(box(0.1,0.1,0.05), mats.steel, 2.98, 1.12, z + sd*0.05);
    const mg = add(box(0.6,0.05,0.66), body, 3.22, glY(3.22)-0.03, sd*1.47); mg.rotation.z = -GA;
    // rear mudflap
    add(box(0.06,0.5,0.62), mats.rubber, -3.5, 0.85, sd*1.47);
    add(box(0.1,0.06,0.66), body, -3.48, 1.04, sd*1.47);
  });
  // exhaust outlet on the left sponson (V-84 diesel)
  add(box(0.6,0.26,0.16), mats.steel, -2.4, 1.48, -1.86);
  for(let i=0;i<4;i++) add(box(0.04,0.2,0.04), mats.dark, -2.6 + i*0.13, 1.48, -1.95);

  // ================= TURRET =================
  const T = group(0, 0, 0);
  add(cyl(1.15,1.2,0.2,16), seam, -0.7, 1.7, 0, T);         // turret ring / race
  const TB = 1.78, TT = 3.0, TW = 1.58;
  frustum(
    [[1.6,-1.0],[1.6,1.0],[1.2,TW],[-3.2,TW],[-3.36,1.42],[-3.36,-1.42],[-3.2,-TW],[1.2,-TW]],
    [[0.95,-0.9],[0.95,0.9],[0.65,TW],[-3.2,TW],[-3.36,1.42],[-3.36,-1.42],[-3.2,-TW],[0.65,-TW]],
    TB, TT, body, T);
  // roof plate edge lip and panel seams
  [-1.0, -2.2].forEach(x => add(box(0.04,0.02,3.0), seam, x, TT+0.005, 0, T));
  add(box(3.8,0.02,0.04), seam, -1.25, TT+0.005, -0.3, T);
  // side faces: welded seam lines
  S.forEach(sd => add(box(4.3,0.03,0.02), seam, -1.0, TB+0.12, sd*(TW+0.005), T));

  // ---- large side access doors, hatch, hinges, handles ----
  S.forEach(sd => {
    const zf = sd*(TW + 0.015);
    // big rear side door
    add(box(1.05,0.86,0.03), body, -2.05, 2.36, zf, T, 0.015);
    [2.06, 2.62].forEach(y => add(cyl(0.035,0.035,0.16,6), mats.steel, -1.5, y, sd*(TW+0.04), T));   // hinges
    add(box(0.05,0.18,0.05), mats.steel, -2.48, 2.2, sd*(TW+0.045), T);                              // handle
    add(box(0.18,0.08,0.04), mats.glass, -2.05, 2.72, sd*(TW+0.035), T);                              // vision port
    // forward crew door
    add(box(0.7,0.78,0.03), body, -0.6, 2.32, zf, T, 0.015);
    [2.06, 2.56].forEach(y => add(cyl(0.035,0.035,0.14,6), mats.steel, -0.23, y, sd*(TW+0.04), T));
    add(box(0.05,0.16,0.05), mats.steel, -0.88, 2.25, sd*(TW+0.045), T);
    // small service hatch near the rear
    add(box(0.4,0.34,0.03), body, -2.95, 2.0, zf, T, 0.012);
    add(box(0.12,0.04,0.04), mats.steel, -2.95, 2.13, sd*(TW+0.04), T);
    // team band along the flat turret side (above the doors' mid line)
    add(box(3.4,0.22,0.03), team, -0.9, 2.86 - 0.24, sd*(TW+0.035), T, 0.01);
    // grab rails along the upper side
    add(box(1.8,0.04,0.04), mats.steel, -1.6, 2.9, sd*(TW+0.07), T);
    [-2.45,-0.75].forEach(x => add(box(0.04,0.04,0.08), mats.steel, x, 2.9, sd*(TW+0.03), T));
    // tow cable along the lower turret side on clips, with eye loops
    const c = add(cyl(0.035,0.035,3.4,6), cable, -1.3, 1.92, sd*(TW+0.07), T); c.rotation.z = PI/2;
    [-2.7,-1.3,0.1].forEach(x => add(box(0.06,0.1,0.08), mats.steel, x, 1.92, sd*(TW+0.04), T));
    [-3.05, 0.45].forEach(x => { const e = add(new THREE.TorusGeometry(0.08,0.025,4,8), cable, x, 1.92, sd*(TW+0.07), T); });
  });
  // left side tools: shovel + crowbar on brackets
  {
    const z = -(TW+0.06);
    const sh = add(cyl(0.025,0.025,0.8,6), wood, 0.5, 2.12, z, T); sh.rotation.z = PI/2;
    add(box(0.28,0.22,0.03), mats.steel, -0.05, 2.12, z, T);
    const cb = add(cyl(0.02,0.02,1.0,6), mats.steel, 0.35, 2.4, z, T); cb.rotation.z = PI/2;
    [0.7, 0.15].forEach(x => add(box(0.05,0.36,0.05), mats.steel, x, 2.26, -(TW+0.03), T));
  }
  // right side: spare track links on a rack
  [0.2, 0.42].forEach(x => {
    add(box(0.2,0.5,0.05), mats.track, x, 2.25, TW+0.04, T);
    add(box(0.04,0.04,0.06), mats.steel, x, 2.25, TW+0.07, T);
  });

  // ---- gun mantlet, 2A64 152 mm gun ----
  extrude([[1.2,1.9],[1.88,1.9],[1.95,2.02],[1.95,2.52],[1.62,2.84],[0.92,2.84]], 1.0, body, 0, T, 0.04);
  [-0.5,0.5].forEach(z => extrude([[1.3,1.95],[1.82,1.95],[1.82,2.5],[1.4,2.75]], 0.06, seam, z, T, 0.01));  // mantlet cheek edges
  const G = group(1.9, 2.36, 0, T);
  G.rotation.z = -0.045;
  const gx = (x0, x1) => [(x0 + x1)/2, x1 - x0];
  const gun = (r0, r1, x0, x1, mat=mats.steel, seg=12, y=0, z=0) => { const [c,l] = gx(x0,x1); const m = add(cyl(r1, r0, l, seg), mat, c, y, z, G); m.rotation.z = -PI/2; return m; };
  gun(0.26, 0.26, -0.1, 0.25, body);              // armoured collar
  gun(0.21, 0.2, 0.2, 0.8, body);                 // cradle sleeve
  gun(0.17, 0.16, 0.7, 1.05, mats.steel);
  gun(0.15, 0.14, 1.0, 2.6);                    // barrel
  gun(0.19, 0.19, 2.55, 3.45, mats.steel, 14);    // fume extractor
  gun(0.2, 0.17, 2.5, 2.6, mats.steel, 14);
  gun(0.17, 0.2, 3.4, 3.5, mats.steel, 14);
  gun(0.14, 0.125, 3.45, 5.3);
  // double-baffle muzzle brake
  gun(0.13, 0.13, 5.25, 5.95, mats.dark, 10);
  [5.38, 5.75].forEach(x => {
    add(box(0.2,0.42,0.52), mats.steel, x, 0, 0, G);
    S.forEach(sd => add(box(0.13,0.3,0.04), mats.dark, x + 0.12, 0, sd*0.25, G));   // side ports
  });
  add(box(0.1,0.34,0.44), mats.steel, 5.95, 0, 0, G);
  gun(0.13, 0.13, 5.93, 6.0, mats.dark, 10);
  // recuperator / recoil cylinders above the gun
  S.forEach(sd => gun(0.07, 0.07, 0.0, 0.95, body, 8, 0.25, sd*0.13));
  add(box(0.3,0.1,0.42), body, 0.85, 0.25, 0, G);
  // gun's coaxial-ish fixings: lifting eye and clamp bands
  [1.6, 4.3].forEach(x => gun(0.145, 0.145, x, x+0.06, mats.dark, 12));

  // direct-fire sight aperture in the left front cheek, bolts on the mantlet
  { const w = add(box(0.06,0.2,0.26), mats.glass, 1.22, 2.5, -0.72, T); w.rotation.z = -0.49; }
  S.forEach(sd => [2.0,2.4].forEach(y => add(box(0.04,0.06,0.06), mats.steel, 1.96, y, sd*0.4, T)));
  // ---- gun travel lock on the glacis (gun rests in it) ----
  {
    const lx = 3.05, ly = glY(lx);
    // barrel underside height at lx
    const by = 2.36 - (lx - 1.9) * Math.tan(0.045) - 0.13;
    S.forEach(sd => {
      add(box(0.28,0.14,0.2), mats.steel, lx - 0.1, ly + 0.05, sd*0.32);        // hinge base on glacis
      const h = by - ly;
      const leg = add(box(0.1, h + 0.1, 0.1), body, lx, ly + h/2, sd*0.24); leg.rotation.x = -sd*0.12;
      add(cyl(0.06,0.06,0.18,8), mats.steel, lx - 0.1, ly + 0.1, sd*0.32).rotation.x = PI/2;
    });
    add(box(0.12,0.08,0.5), body, lx, ly + 0.35, 0);                             // cross brace
    add(box(0.22,0.1,0.42), mats.steel, lx, by - 0.04, 0);                       // cradle base
    S.forEach(sd => add(box(0.2,0.24,0.05), mats.steel, lx, by + 0.08, sd*0.17));  // cradle cheeks
    add(box(0.06,0.04,0.38), mats.steel, lx, by + 0.2, 0);                       // clamp strap over barrel
  }

  // ---- smoke grenade banks on the front corners (902V) ----
  S.forEach(sd => {
    const g = group(1.06, 2.4, sd*1.27, T); g.rotation.y = -sd*0.53;
    add(box(0.34,0.36,0.5), body, -0.02, 0, 0, g);
    for(let i=0;i<6;i++){
      const t = add(cyl(0.05,0.05,0.26,8), mats.steel, 0.2, -0.1 + (i%2)*0.2, -0.16 + Math.floor(i/2)*0.16, g);
      t.rotation.z = -PI/2 + 0.3;
      add(cyl(0.035,0.035,0.02,8), mats.dark, 0.33, -0.06 + (i%2)*0.2, -0.16 + Math.floor(i/2)*0.16, g).rotation.z = -PI/2 + 0.3;
    }
  });

  // ---- roof ----
  // commander's cupola (right) with remote 12.7 mm MG
  {
    const cx = -0.15, cz = 0.85, y = TT;
    add(cyl(0.48,0.52,0.14,12), body, cx, y + 0.07, cz, T);
    add(cyl(0.42,0.42,0.06,12), seam, cx, y + 0.16, cz, T);
    add(cyl(0.36,0.38,0.06,10), body, cx - 0.05, y + 0.21, cz + 0.05, T);         // hatch lid
    add(box(0.12,0.04,0.04), mats.steel, cx - 0.05, y + 0.26, cz + 0.05, T);
    for(let i=0;i<6;i++){ const a = i/6*PI*2 + 0.3; const v = add(box(0.12,0.08,0.06), mats.glass, cx + Math.cos(a)*0.47, y + 0.12, cz + Math.sin(a)*0.47, T); v.rotation.y = -a; }
    // MG mount on the cupola
    const mg = group(cx + 0.25, y + 0.2, cz - 0.3, T);
    add(box(0.18,0.14,0.16), mats.steel, 0, 0, 0, mg);
    add(box(0.12,0.12,0.12), mats.steel, 0, 0.12, 0, mg);
    add(box(0.5,0.12,0.12), mats.dark, 0.15, 0.22, 0, mg);                 // receiver
    const bl = add(cyl(0.025,0.025,0.85,6), mats.dark, 0.82, 0.22, 0, mg); bl.rotation.z = PI/2;
    const fh = add(cyl(0.035,0.035,0.1,6), mats.dark, 1.25, 0.22, 0, mg); fh.rotation.z = PI/2;
    add(box(0.18,0.16,0.12), body, 0.1, 0.18, 0.13, mg);                   // ammo box
    add(box(0.12,0.1,0.1), mats.dark, 0.05, 0.31, -0.09, mg);              // sight / camera
    add(box(0.02,0.06,0.07), mats.glass, 0.115, 0.31, -0.09, mg);
  }
  // gunner's hatch (left) and sight heads
  add(cyl(0.34,0.36,0.08,10), body, -0.55, TT + 0.04, -0.85, T);
  add(box(0.08,0.06,0.4), mats.steel, -0.82, TT + 0.1, -0.85, T);
  add(box(0.04,0.06,0.24), mats.steel, -0.38, TT + 0.11, -0.85, T);
  // 1P22 direct-fire sight head (front left)
  add(box(0.5,0.18,0.42), body, 0.55, TT + 0.06, -0.95, T);
  add(box(0.36,0.3,0.3), body, 0.6, TT + 0.3, -0.95, T);
  add(box(0.03,0.16,0.22), mats.glass, 0.79, TT + 0.32, -0.95, T);
  add(box(0.12,0.04,0.34), body, 0.76, TT + 0.46, -0.95, T);             // rain hood
  // 1P23 panoramic sight dome
  add(cyl(0.16,0.2,0.16,10), body, 0.1, TT + 0.08, -0.3, T);
  add(new THREE.SphereGeometry(0.15,10,6,0,PI*2,0,PI/2), body, 0.1, TT + 0.16, -0.3, T);
  add(box(0.06,0.08,0.16), mats.glass, 0.23, TT + 0.2, -0.3, T);
  // wide ventilator dome (centre rear)
  {
    const vx = -1.75, vz = -0.15;
    add(cyl(0.5,0.55,0.08,14), body, vx, TT + 0.04, vz, T);
    add(cyl(0.42,0.46,0.14,14), mats.dark, vx, TT + 0.15, vz, T);
    add(new THREE.SphereGeometry(0.6,14,5,0,PI*2,0,PI/3.2), body, vx, TT - 0.15, vz, T).scale.set(1,0.9,1);
    add(cyl(0.12,0.12,0.06,8), body, vx, TT + 0.36, vz, T);
    for(let i=0;i<8;i++){ const a = i/8*PI*2; const r = add(box(0.06,0.14,0.04), mats.steel, vx + Math.cos(a)*0.46, TT + 0.15, vz + Math.sin(a)*0.46, T); r.rotation.y = -a; }
  }
  // loader's hatch (right rear)
  add(cyl(0.32,0.34,0.08,10), body, -1.55, TT + 0.04, 0.95, T);
  add(box(0.06,0.06,0.36), mats.steel, -1.82, TT + 0.1, 0.95, T);
  add(box(0.24,0.05,0.04), mats.steel, -1.4, TT + 0.11, 0.95, T);
  // rear roof: fan housings with slats, NBC filter box
  S.forEach(sd => {
    add(box(0.55,0.1,0.55), body, -2.85, TT + 0.05, sd*0.95, T);
    for(let i=0;i<4;i++) add(box(0.46,0.04,0.05), mats.dark, -2.85, TT + 0.11, sd*0.95 - 0.18 + i*0.12, T);
  });
  add(box(0.6,0.22,0.5), body, -2.75, TT + 0.11, 0, T);
  add(box(0.04,0.12,0.36), seam, -2.44, TT + 0.11, 0, T);
  // antennas on bases (rear corners)
  S.forEach(sd => {
    add(cyl(0.09,0.11,0.1,8), body, -3.15, TT + 0.05, sd*1.38, T);
    add(cyl(0.05,0.05,0.18,6), mats.dark, -3.15, TT + 0.19, sd*1.38, T);
    add(cyl(0.012,0.018,2.4,4), mats.dark, -3.15, TT + 1.48, sd*1.38, T);
  });
  // GLONASS antenna puck, meteo sensor mast
  add(cyl(0.12,0.12,0.06,10), white, -1.0, TT + 0.03, -0.9, T);
  add(cyl(0.03,0.03,0.4,6), mats.steel, -2.25, TT + 0.2, 1.3, T);
  add(box(0.16,0.08,0.08), mats.dark, -2.25, TT + 0.42, 1.3, T);
  // grab handles round the roof edge
  [[0.3,1.45],[-1.0,1.45],[-2.3,-1.45],[-1.0,-1.45],[0.3,-1.45]].forEach(([x,z]) => add(box(0.32,0.05,0.04), mats.steel, x, TT + 0.04, z, T));
  // tactical number plate on turret front corner (white)
  S.forEach(sd => add(box(0.42,0.18,0.02), white, -0.55, 2.02, sd*(TW+0.035), T, 0.005));

  // ---- turret rear: door, ammunition hatch + conveyor, stowage ----
  {
    const rx = -3.36;
    add(box(0.03,0.85,0.85), body, rx - 0.015, 2.4, -0.1, T, 0.012);                  // rear door
    [-0.5].forEach(z => [2.12, 2.68].forEach(y => add(cyl(0.035,0.035,0.16,6), mats.steel, rx - 0.04, y, z - 0.07, T)));
    add(box(0.05,0.05,0.18), mats.steel, rx - 0.05, 2.4, 0.22, T);
    add(box(0.03,0.08,0.18), mats.glass, rx - 0.035, 2.7, -0.1, T);
    // ammunition loading hatch (lower right)
    add(box(0.03,0.42,0.48), body, rx - 0.015, 2.05, 0.85, T, 0.012);
    add(box(0.05,0.04,0.3), mats.steel, rx - 0.045, 2.22, 0.85, T);
    // folded ammunition conveyor in front of the hatch
    const cv = group(rx - 0.24, 2.3, 0.85, T);
    S.forEach(k => add(box(0.08,1.05,0.06), mats.steel, 0, 0, k*0.24, cv));           // rails
    add(box(0.03,0.98,0.42), mats.dark, 0.02, 0, 0, cv);                              // belt
    for(let i=0;i<5;i++) add(box(0.06,0.03,0.48), mats.steel, -0.02, -0.4 + i*0.2, 0, cv);
    S.forEach(k => add(box(0.22,0.08,0.08), mats.steel, 0.11, 0.42, k*0.24, cv));     // mounting brackets
    add(box(0.22,0.1,0.1), mats.steel, 0.11, -0.45, 0, cv);
    add(cyl(0.05,0.05,0.56,8), mats.dark, 0, -0.55, 0, cv).rotation.x = PI/2;      // end roller
    // stowage boxes (left rear)
    add(box(0.4,0.5,0.75), body, rx - 0.2, 2.35, -1.05, T);
    add(box(0.02,0.03,0.6), seam, rx - 0.41, 2.5, -1.05, T);
    [-1.3,-0.8].forEach(z => add(box(0.06,0.08,0.06), mats.steel, rx - 0.42, 2.35, z, T));
    add(box(0.32,0.3,0.55), mats.canvas, rx - 0.17, 2.82, -1.0, T);                   // tarp roll box
    // rear lights / rail
    add(box(0.06,0.04,2.4), mats.steel, rx - 0.06, 2.92, 0, T);
    S.forEach(sd => add(box(0.06,0.08,0.04), mats.steel, rx - 0.03, 2.92, sd*1.15, T));
  }
  // side stowage boxes behind the doors (on brackets on the lower turret overhang)
  S.forEach(sd => {
    add(box(0.0001+0.6,0.4,0.3), body, -2.95, 2.55, sd*(TW+0.15), T);
    add(box(0.5,0.03,0.02), seam, -2.95, 2.7, sd*(TW+0.31), T);
    add(box(0.06,0.08,0.04), mats.steel, -2.95, 2.55, sd*(TW+0.31), T);
  });
}});
