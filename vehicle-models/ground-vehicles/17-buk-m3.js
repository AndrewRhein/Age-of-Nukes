registerVehicle({ id:'buk-m3', nation:'Russia', name:'Buk-M3 TELAR', role:'Medium-range surface-to-air missile launcher (tracked)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const G = paint(0x56633a);          // body green
  const GD = paint(0x46512f);         // darker green panels
  const seam = M(0x2f3622);           // engraved seams / panel lines
  const sand = paint(0xb39f6e);       // canvas covers
  const sandD = M(0x8d7c52);
  const wheelM = M(0x3d4530), hubM = M(0x2b2f25);
  const cable = M(0x4a4a44);
  const {steel, dark, rubber, track, pad, glass, lamp, red, brass} = mats;
  const H = Math.PI/2;
  const R = (m, x=0, y=0, z=0) => { m.rotation.set(x, y, z); return m; };

  // =================== HULL (GM-569) ===================
  const HW = 2.62, HT = 1.78;          // hull body width, roof height
  // side profile: flat rear, lower glacis, sloped upper front
  extrude([[-3.9,0.48],[-3.95,HT],[3.05,HT],[3.6,1.42],[3.72,1.06],[3.3,0.48]], HW, G, 0);
  // belly plate
  add(box(6.9,0.1,HW-0.3), GD, -0.3, 0.46, 0);
  // fenders running full length (thin), with front/rear mudguards
  [-1, 1].forEach(sd => {
    const z = sd*1.36;
    add(box(7.5,0.05,0.56,0.015), G, -0.18, 1.1, z);
    add(box(7.5,0.12,0.04,0.01), G, -0.18, 1.07, sd*1.635);                 // fender lip
    const fm = add(box(0.5,0.05,0.56,0.015), G, 3.72, 0.98, z); fm.rotation.z = -0.5;  // front mudguard
    add(box(0.05,0.42,0.54), rubber, -3.97, 0.88, z);                            // rear rubber mud flap
    add(box(0.12,0.12,0.56), G, -3.9, 1.12, z);                                 // rear fender end bracket
    // fender support brackets
    [-3.0,-1.6,-0.2,1.2,2.6].forEach(x => add(box(0.08,0.14,0.36,0.01), GD, x, 1.02, sd*1.34));
  });

  // ---- side hull detail + team stripe (segmented band on the side plates) ----
  [-1, 1].forEach(sd => {
    const zf = sd*(HW/2 + 0.012);
    [-3.2,-1.95,-0.7,0.55,1.8].forEach(x => {
      add(box(1.1,0.16,0.03,0.005), team, x, 1.45, zf);
      add(box(0.07,0.07,0.04), seam, x-0.48, 1.66, zf);       // bolt heads
      add(box(0.07,0.07,0.04), seam, x+0.48, 1.66, zf);
    });
    add(box(7.0,0.025,0.02), seam, -0.6, 1.26, zf);           // side plate seam
    // tow cable run along the side above the fender
    for(let i=0;i<5;i++) R(add(cyl(0.035,0.035,0.44,5), cable, -3.3 + i*0.44, 1.2, sd*1.36), 0, 0, H);
    [-3.55, -1.35].forEach(x => add(box(0.12,0.12,0.12), steel, x, 1.2, sd*1.36));    // cable clamps / eyes
    // side stowage boxes on the fenders (middle), one with sand canvas cover
    [[-0.95, G],[0.15, sand]].forEach(([x, m], k) => {
      add(box(0.85,0.24,0.3), m, x, 1.25, sd*1.47);
      add(box(0.8,0.03,0.34), k ? sandD : seam, x, 1.38, sd*1.47);
      if(!k) [x-0.25, x+0.25].forEach(xx => add(box(0.05,0.08,0.04), steel, xx, 1.28, sd*1.63));
      else [x-0.28, x+0.28].forEach(xx => add(box(0.05,0.26,0.33), sandD, xx, 1.25, sd*1.47));   // straps
    });
  });

  // ---- front: driver cab, windscreen ports with armour shutters, lights ----
  // raised cab block at the front of the roof
  frustum([[3.06,-1.25],[3.06,1.25],[2.1,1.25],[2.1,-1.25]], [[2.92,-1.18],[2.92,1.18],[2.15,1.18],[2.15,-1.18]], HT-0.02, HT+0.2, G);
  // three windscreen ports on the sloped upper front, each with shutter hinged above
  const upSlope = Math.atan2(HT-1.42, 3.6-3.05);
  [-0.75, 0, 0.75].forEach((z, i) => {
    const px = 3.3, py = 1.62;
    const fr = add(box(0.06,0.3,0.6,0.01), GD, px, py, z); fr.rotation.z = -(H - upSlope);
    fr.position.x -= 0.01;
    const gl = add(box(0.03,0.2,0.48,0.005), glass, px+0.035, py, z); gl.rotation.z = -(H - upSlope);
    // armour shutter folded up/forward on hinge
    const sh = add(box(0.04,0.34,0.62,0.01), G, px-0.16, py+0.22, z); sh.rotation.z = -(H - upSlope) - 0.6;
    R(add(cyl(0.03,0.03,0.6,6), steel, px-0.07, py+0.17, z), H, 0, 0);
  });
  // cab hatches with periscopes
  [-0.6, 0.6].forEach(z => {
    add(cyl(0.3,0.32,0.1,10), G, 2.5, HT+0.25, z);
    add(cyl(0.24,0.24,0.04,10), seam, 2.5, HT+0.31, z);
    add(box(0.08,0.06,0.3), steel, 2.32, HT+0.33, z);          // hatch hinge
    add(box(0.16,0.12,0.22), glass, 2.88, HT+0.25, z);         // forward periscope
    add(box(0.18,0.06,0.26), GD, 2.88, HT+0.33, z);            // periscope cap
  });
  // grab handles on cab
  [-1.05, 1.05].forEach(z => add(box(0.36,0.05,0.04), steel, 2.55, HT+0.24, z));
  // headlights in guards on the upper front corners
  [-1, 1].forEach(sd => {
    const z = sd*1.05;
    add(box(0.22,0.2,0.3), GD, 3.62, 1.55, z);
    add(box(0.05,0.12,0.18), lamp, 3.74, 1.56, z);
    add(box(0.05,0.07,0.12), M(0xd8a040), 3.74, 1.42, z*1.12);           // indicator
    // wire guard: three bars + side frames
    [1.47,1.56,1.65].forEach(y => add(box(0.03,0.025,0.34), steel, 3.82, y, z));
    [-0.17, 0.17].forEach(dz => add(box(0.18,0.24,0.03), steel, 3.74, 1.56, z+dz));
  });
  // lower glacis: tow hooks, spare track links, seam
  [-0.85, 0.85].forEach(z => {
    add(box(0.2,0.14,0.18), steel, 3.6, 0.86, z);
    R(add(cyl(0.05,0.05,0.24,6), steel, 3.7, 0.86, z), H, 0, 0);
  });
  const loSlope = Math.atan2(1.06-0.48, 3.72-3.3);
  for(let i=0;i<4;i++){ const l = add(box(0.24,0.05,0.5), track, 3.52, 0.78, -0.2 + i*0.13 - 0.2); l.rotation.z = -(H - loSlope) + H - loSlope; l.position.x = 3.55; l.position.y = 0.72 + 0.0; }
  add(box(0.03,0.03,2.3), seam, 3.66, 1.0, 0);
  // splash board on glacis
  const sb = add(box(0.06,0.18,2.2), G, 3.62, 1.3, 0); sb.rotation.z = -0.35;
  // tactical number plate on cab front side
  [-1, 1].forEach(sd => {
    add(box(0.5,0.22,0.02), M(0xe8e6dc), 2.6, HT+0.08, sd*1.256);
    add(box(0.12,0.12,0.025), team, 2.28, HT+0.08, sd*1.258);
  });

  // ---- roof between cab and turret: engine grilles, hatches ----
  add(box(1.3,0.05,1.0), track, 1.35, HT+0.02, 0.6);
  for(let i=0;i<7;i++) add(box(1.22,0.05,0.07), steel, 1.35, HT+0.06, 0.18 + i*0.14);
  add(box(1.3,0.05,0.7), track, 1.35, HT+0.02, -0.75);
  for(let i=0;i<5;i++) add(box(0.07,0.05,0.62), steel, 0.8 + i*0.27, HT+0.06, -0.75);
  add(box(0.7,0.06,0.5), GD, 1.35, HT+0.03, -0.1);                           // access hatch
  [1.12,1.58].forEach(x => add(box(0.05,0.05,0.3), steel, x, HT+0.08, -0.1));
  // exhaust outlet on the right side with louvre cover
  add(box(0.6,0.22,0.25), GD, 1.3, 1.62, 1.38);
  for(let i=0;i<4;i++) add(box(0.04,0.18,0.26), dark, 1.08 + i*0.15, 1.62, 1.4);
  // fuel/filler caps and deck seams
  [[0.55,-1.05],[0.55,1.05]].forEach(([x,z]) => add(cyl(0.1,0.1,0.05,8), brass, x, HT+0.02, z));
  add(box(0.03,0.02,2.5), seam, 2.12, HT+0.005, 0);
  add(box(0.03,0.02,2.5), seam, 0.55-0.2, HT+0.005, 0);

  // ---- rear deck: generator (gas turbine) housing, rear plate details ----
  const gx = -3.45;
  add(box(0.8,0.5,1.7), G, gx, HT+0.25, -0.35);
  add(box(0.84,0.04,1.74), GD, gx, HT+0.52, -0.35);
  for(let i=0;i<6;i++) add(box(0.6,0.04,0.06), dark, gx, HT+0.55, -1.0 + i*0.26);
  add(cyl(0.11,0.11,0.12,8), dark, gx-0.15, HT+0.6, 0.35);         // generator exhaust stack
  add(cyl(0.13,0.13,0.04,8), steel, gx-0.15, HT+0.67, 0.35);
  add(box(0.4,0.4,0.5), G, gx, HT+0.2, 0.85);                                // electrics cabinet
  add(box(0.02,0.3,0.4), seam, gx+0.21, HT+0.2, 0.85);
  add(box(0.04,0.06,0.2), steel, gx+0.23, HT+0.24, 0.85);
  // rear plate: door, tail lights, hitch, lockers
  add(box(0.04,0.8,0.9), GD, -3.94, 1.15, -0.55);
  add(box(0.05,0.05,0.3), steel, -3.97, 1.2, -0.3);
  [-1.22, 1.22].forEach(z => {
    add(box(0.06,0.14,0.22), red, -3.97, 1.62, z);
    add(box(0.06,0.08,0.1), M(0xd8a040), -3.97, 1.47, z);
    add(box(0.1,0.24,0.14), GD, -3.93, 1.58, z);
  });
  add(box(0.24,0.16,0.26), steel, -4.0, 0.72, 0.2);
  R(add(cyl(0.05,0.05,0.3,6), steel, -4.1, 0.72, 0.2), 0, 0, 0);
  [-0.55, 0.55].forEach(z => add(box(0.18,0.14,0.18), steel, -3.98, 0.62, z));
  // stowed levelling jacks on the rear plate corners (vertical legs in brackets)
  [-1, 1].forEach(sd => {
    const z = sd*0.98;
    add(box(0.16,0.7,0.34), GD, -4.0, 1.2, z);                              // mounting bracket
    add(cyl(0.09,0.09,1.0,8), steel, -4.15, 1.15, z);                      // jack barrel
    add(cyl(0.06,0.06,0.3,8), M(0x8a8f8a), -4.15, 0.55, z);                // chromed piston
    add(box(0.3,0.05,0.3), steel, -4.15, 0.4, z);                           // foot pad
    [0.85, 1.5].forEach(y => add(box(0.14,0.08,0.24), steel, -4.08, y, z));  // clamps
    add(box(0.1,0.14,0.08), steel, -4.15, 1.68, z);                         // top cap / lug
  });
  // jerrycans on rear plate
  [0.3, 0.6].forEach(z => {
    add(box(0.18,0.44,0.3), mats.olive, -4.05, 1.28, z);
    add(box(0.04,0.06,0.08), steel, -4.05, 1.53, z);
  });
  add(box(0.06,0.06,0.62), steel, -3.98, 1.0, 0.45);                          // jerrycan rack bar
  // sand canvas tarp roll strapped across rear deck
  R(add(cyl(0.16,0.16,2.2,10), sand, -3.87, HT+0.16, 0), H, 0, 0);
  [-0.8, 0, 0.8].forEach(z => add(box(0.36,0.36,0.05), sandD, -3.87, HT+0.16, z));

  // =================== RUNNING GEAR ===================
  function trackSide(sd){
    const z = sd*1.2, out = sd;
    const s = new THREE.Shape();
    s.moveTo(-3.3, 0.02); s.lineTo(2.95, 0.02);
    s.absarc(3.25, 0.6, 0.36, -Math.PI/2.6, Math.PI/2, false);
    s.lineTo(-3.45, 0.99);
    s.absarc(-3.45, 0.64, 0.35, Math.PI/2, Math.PI*1.4, false);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth:0.5, bevelEnabled:false, curveSegments:6});
    g.translate(0,0,-0.25);
    add(g, track, 0, 0, z);
    for(let i=0;i<28;i++) add(box(0.12,0.05,0.52), pad, -3.25 + i*0.225, 0.015, z);     // ground pads
    for(let i=0;i<26;i++) add(box(0.1,0.04,0.52), pad, -3.3 + i*0.25, 1.0, z);         // top run links
    for(let i=0;i<6;i++){
      const x = -2.6 + i*1.02;
      R(add(cyl(0.33,0.33,0.2,10), wheelM, x, 0.36, z + out*0.27), H, Math.PI/10, 0);
      R(add(cyl(0.3,0.3,0.12,10), rubber, x, 0.36, z + out*0.27), H, Math.PI/10, 0);    // tyre band
      R(add(cyl(0.26,0.26,0.04,10), wheelM, x, 0.36, z + out*0.385), H, Math.PI/10, 0); // wheel disc face
      R(add(cyl(0.12,0.12,0.07,8), hubM, x, 0.36, z + out*0.41), H, Math.PI/8, 0);
      // torsion arm into hull
      add(box(0.36,0.1,0.12), steel, x+0.15, 0.48, z - out*0.32);
    }
    // return rollers
    [-1.9, 0, 1.9].forEach(x => {
      R(add(cyl(0.11,0.11,0.16,8), wheelM, x, 0.88, z + out*0.3), H, 0, 0);
      R(add(cyl(0.05,0.05,0.12,6), steel, x, 0.88, z + out*0.4), H, 0, 0);
    });
    // drive sprocket at REAR with teeth, idler at FRONT
    R(add(cyl(0.34,0.34,0.22,12), steel, -3.45, 0.64, z + out*0.25), H, 0, 0);
    for(let i=0;i<10;i++){ const a = i/10*Math.PI*2; const t = add(box(0.1,0.1,0.24), dark, -3.45 + Math.cos(a)*0.35, 0.64 + Math.sin(a)*0.35, z + out*0.25); t.rotation.z = a; }
    R(add(cyl(0.15,0.15,0.08,8), hubM, -3.45, 0.64, z + out*0.38), H, 0, 0);
    R(add(cyl(0.3,0.3,0.2,10), wheelM, 3.25, 0.6, z + out*0.26), H, 0, 0);
    R(add(cyl(0.12,0.12,0.08,8), hubM, 3.25, 0.6, z + out*0.39), H, 0, 0);
    add(box(0.35,0.16,0.14), steel, 3.05, 0.62, z - out*0.3);            // idler tensioner arm
    add(box(0.4,0.3,0.2), steel, -3.35, 0.66, z - out*0.3);              // final drive housing
  }
  trackSide(-1); trackSide(1);

  // =================== TURNTABLE / LAUNCHER (rear roof) ===================
  const T = group(-1.55, HT, 0);
  add(cyl(1.3,1.36,0.14,16), seam, 0, 0.07, 0, T);                       // turntable ring
  add(cyl(1.25,1.25,0.04,16), steel, 0, 0.15, 0, T);
  // turret base housing (equipment compartment)
  frustum(
    [[1.85,-1.2],[1.85,1.2],[1.45,1.3],[-1.55,1.3],[-1.75,1.1],[-1.75,-1.1],[-1.55,-1.3],[1.45,-1.3]],
    [[1.65,-1.05],[1.65,1.05],[1.3,1.18],[-1.45,1.18],[-1.6,1.0],[-1.6,-1.0],[-1.45,-1.18],[1.3,-1.18]],
    0.14, 0.7, G, T);
  add(box(3.0,0.04,2.2), GD, -0.05, 0.72, 0, T);                          // roof plate
  // team band around the turret sides (sloped face)
  [-1, 1].forEach(sd => {
    const st = add(box(2.4,0.14,0.03,0.005), team, -0.1, 0.4, sd*1.245, T); st.rotation.x = sd*-0.17;
    // side access doors and handles
    const d = add(box(0.7,0.32,0.03,0.005), GD, -0.9, 0.42, sd*1.255, T); d.rotation.x = sd*-0.17;
    add(box(0.18,0.04,0.05), steel, -0.65, 0.42, sd*1.27, T);
    // cooling louvres on rear sides
    for(let i=0;i<4;i++){ const lv = add(box(0.05,0.3,0.04), dark, 0.45 + i*0.12, 0.42, sd*1.25, T); lv.rotation.x = sd*-0.17; }
  });
  // rear face of turret: cabinet doors, ladder
  add(box(0.04,0.42,1.4), GD, -1.76, 0.42, 0, T);
  [-0.35, 0.35].forEach(z => add(box(0.05,0.05,0.18), steel, -1.8, 0.45, z, T));
  // hatch on turret front-left roof (operator), with periscope
  add(cyl(0.28,0.3,0.1,10), G, 1.0, 0.77, -0.75, T);
  add(box(0.14,0.12,0.2), glass, 1.3, 0.77, -0.75, T);

  // ---- fire-control radar: flat phased-array panel on the turntable front ----
  const RD = group(2.85, 0.35, 0, T);
  add(box(1.1,0.22,0.5), GD, 2.3, 0.38, 0, T);                               // cantilever arm from turret front
  [-0.3, 0.3].forEach(z => add(box(0.9,0.06,0.06), steel, 2.3, 0.52, z, T));    // arm cable runs
  add(box(0.4,0.5,1.0), G, -0.05, 0.0, 0, RD);                             // radar pedestal/mount block
  R(add(cyl(0.1,0.1,1.5,10), steel, 0.15, 0.1, 0, RD), H, 0, 0);          // tilt axle
  [-0.68, 0.68].forEach(z => add(box(0.3,0.4,0.12), GD, 0.12, 0.1, z, RD)); // axle bearing brackets
  const panel = group(0.3, 0.3, 0, RD); panel.rotation.z = 0.12;
  add(box(0.22,1.1,2.0,0.03), G, 0, 0.1, 0, panel);                      // antenna back frame
  add(box(0.05,0.98,1.86,0.01), M(0x2c3324), 0.12, 0.1, 0, panel);       // radome face
  for(let i=0;i<5;i++) add(box(0.02,0.02,1.82), seam, 0.15, -0.3 + i*0.2, 0, panel);   // array grid
  for(let i=0;i<7;i++) add(box(0.02,0.94,0.02), seam, 0.15, 0.1, -0.75 + i*0.25, panel);
  add(box(0.3,0.16,0.4), GD, -0.05, 0.72, 0.6, panel);                      // IFF/TV-optical unit on top
  add(box(0.03,0.1,0.24), glass, 0.11, 0.72, 0.6, panel);
  [-1, 1].forEach(sd => {
    R(add(cyl(0.05,0.05,0.6,6), steel, -0.25, -0.3, sd*0.85, panel), 0, 0, 0.9);  // tilt strut
  });
  // small cable conduit from turret to radar
  add(box(0.4,0.08,0.12), dark, 1.7, 0.66, 0.55, T);

  // ---- launcher cradle: trunnion posts at rear, front support saddles, elevation rams ----
  const BOXY0 = 0.95;                                                     // box bottom relative to T
  [-1, 1].forEach(sd => {
    const z = sd*0.95;
    add(box(0.5,0.24,0.22), GD, -1.2, 0.82, z, T);                       // trunnion post
    R(add(cyl(0.14,0.14,0.3,10), steel, -1.2, 0.9, sd*1.18, T), H, 0, 0);  // trunnion hub
    R(add(cyl(0.08,0.08,0.06,8), dark, -1.2, 0.9, sd*1.34, T), H, 0, 0);
    add(box(0.3,0.16,0.2), GD, 1.2, 0.8, z, T);                         // front rest saddle
    add(box(0.32,0.05,0.24), rubber, 1.2, 0.9, z, T);
    // hydraulic elevation rams (lower end on turret roof bracket, upper end at box underside)
    add(box(0.26,0.16,0.18), steel, 0.05, 0.8, sd*0.45, T);
    const ram = add(cyl(0.08,0.08,0.95,8), steel, 0.5, 0.85, sd*0.45, T); ram.rotation.z = -1.42;
    const rod = add(cyl(0.045,0.045,0.6,8), M(0x8a8f8a), 0.95, 0.88, sd*0.45, T); rod.rotation.z = -1.42;
    add(box(0.18,0.1,0.16), steel, 1.15, 0.9, sd*0.45, T);
  });
  add(box(2.8,0.1,0.25), GD, 0, 0.9, 0, T);                             // cradle spine under box

  // ---- launcher box: six TLCs in two rows of three, ribbed sides, front hatches ----
  const L = group(-0.75, BOXY0, 0, T);   // origin at box bottom-centre
  const BL = 6.6, BWd = 2.2, BH = 1.05;
  add(box(BL,BH,BWd,0.06), G, 0, BH/2, 0, L);
  add(box(BL-0.1,0.05,BWd-0.12), GD, 0, BH+0.02, 0, L);                  // roof panel
  // roof seams + lifting eyes
  [-2.2, -1.1, 0, 1.1, 2.2].forEach(x => add(box(0.03,0.02,BWd-0.2), seam, x, BH+0.05, 0, L));
  [[-3.0,-0.9],[-3.0,0.9],[3.0,-0.9],[3.0,0.9]].forEach(([x,z]) => add(box(0.12,0.08,0.06), steel, x, BH+0.07, z, L));
  // roof stiffener rails, non-slip walkway, cable conduit, team ID band
  [-0.75, 0.75].forEach(z => add(box(BL-0.4,0.05,0.08), GD, 0, BH+0.07, z, L));
  add(box(2.0,0.03,0.5), M(0x3e4630), -1.6, BH+0.06, 0, L);
  for(let i=0;i<6;i++) add(box(0.04,0.02,0.46), seam, -2.45 + i*0.34, BH+0.08, 0, L);
  add(box(BL-0.8,0.07,0.1), dark, 0.1, BH+0.07, -0.4, L);
  [-2.4, 0, 2.4].forEach(x => add(box(0.12,0.09,0.16), steel, x, BH+0.09, -0.4, L));
  add(box(0.5,0.02,BWd-0.24), team, 2.55, BH+0.06, 0, L);
  [[1.4, 0.4],[0.6, 0.4]].forEach(([x,z]) => { add(box(0.45,0.04,0.35), GD, x, BH+0.06, z, L); add(box(0.04,0.05,0.2), steel, x-0.15, BH+0.09, z, L); });
  // sides: vertical ribs, longitudinal seam, team stripe
  [-1, 1].forEach(sd => {
    const zf = sd*(BWd/2 + 0.02);
    for(let i=0;i<11;i++){ const x = -3.0 + i*0.6; add(box(0.06,BH-0.08,0.05,0.01), GD, x, BH/2, zf, L); }
    add(box(BL-0.2,0.06,0.05,0.01), GD, 0, 0.12, zf, L);                  // bottom rail
    add(box(BL-0.2,0.06,0.05,0.01), GD, 0, BH-0.1, zf, L);                // top rail
    // segmented team band between ribs
    for(let i=0;i<10;i++) add(box(0.5,0.18,0.03,0.005), team, -2.7 + i*0.6, BH*0.58, sd*(BWd/2 + 0.012), L);
    // stencil plates and grab handles
    add(box(0.4,0.14,0.02), M(0xe8e6dc), -2.4, BH*0.3, sd*(BWd/2+0.012), L);
    [1.5, -0.9].forEach(x => add(box(0.25,0.04,0.06), steel, x, BH*0.3, sd*(BWd/2+0.04), L));
  });
  // front face: 6 container hatches (2 rows x 3) with hinges
  add(box(0.06,BH-0.04,BWd-0.04), GD, BL/2+0.01, BH/2, 0, L);
  [0.28, 0.77].forEach(y => [-0.7, 0, 0.7].forEach(z => {
    add(box(0.05,0.42,0.62,0.01), G, BL/2+0.05, y, z, L);
    add(cyl(0.2,0.2,0.03,10), seam, BL/2+0.075, y, z, L).rotation.z = H;    // frangible cap ring
    add(box(0.04,0.06,0.3), steel, BL/2+0.08, y+0.19, z, L);                // hinge
  }));
  // rear face: TLC aft caps and blast deflector frame
  add(box(0.06,BH-0.04,BWd-0.04), GD, -BL/2-0.01, BH/2, 0, L);
  [0.28, 0.77].forEach(y => [-0.7, 0, 0.7].forEach(z => {
    R(add(cyl(0.21,0.21,0.08,10), dark, -BL/2-0.05, y, z, L), 0, 0, H);
    R(add(cyl(0.12,0.12,0.04,8), steel, -BL/2-0.1, y, z, L), 0, 0, H);
  }));
  // underside rails tying box to the cradle
  [-0.55, 0.55].forEach(z => add(box(BL-0.6,0.08,0.12), steel, -0.1, -0.03, z, L));
  // trunnion lugs on the box underside at the rear
  [-1, 1].forEach(sd => add(box(0.4,0.3,0.12), GD, -0.45, 0.0, sd*1.06, L));

  // ---- turret roof extras: antennas on bases, box stowage ----
  [[-3.75, 1.24],[-3.75,-1.24]].forEach(([x,z], k) => {
    add(box(0.2,0.12,0.16), GD, x, HT+0.06, z);
    add(cyl(0.07,0.09,0.1,8), dark, x, HT+0.17, z);
    const a = add(cyl(0.012,0.018,1.5,5), dark, x, HT+0.95, z);
    a.rotation.x = (z>0?1:-1)*0.18;
  });
  // GLONASS puck on cab roof + cab whip antenna
  add(cyl(0.1,0.1,0.06,10), M(0xd8d6ca), 2.25, HT+0.23, 1.0);
  add(cyl(0.07,0.09,0.1,8), dark, 2.3, HT+0.25, -1.05);
  add(cyl(0.012,0.018,1.5,5), dark, 2.3, HT+1.05, -1.05).rotation.z = 0.35;
  // tool stowage on hull roof sides beside turntable: shovel & crowbar
  [-1, 1].forEach(sd => {
    add(box(1.2,0.05,0.14), M(0x6b5a3a), -2.2, HT+0.03, sd*1.18);       // wooden handle
    add(box(0.3,0.04,0.22), steel, -1.5, HT+0.03, sd*1.18);
    add(box(0.06,0.08,0.18), steel, -2.6, HT+0.04, sd*1.18);
  });
  // sand-covered stowage bundle on right hull roof forward of turret
  add(box(0.6,0.26,0.5), sand, 0.35, HT+0.13, 1.0);
  add(box(0.06,0.28,0.52), sandD, 0.2, HT+0.13, 1.0);
  add(box(0.06,0.28,0.52), sandD, 0.5, HT+0.13, 1.0);
}});
