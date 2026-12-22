// Pantsir-S1 — combat module on KamAZ-6560 8x8. Axes: +X front, +Y up, +Z right side.
registerVehicle({ id:'pantsir-s1', nation:'Russia', name:'Pantsir-S1', role:'Self-propelled gun and missile air-defence system', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const G   = paint(0x515d36);            // Russian green
  const G2  = paint(0x48532f);            // slightly darker panels
  const seam = M(0x2f3720);               // engraved lines / shadows
  const steel = mats.steel, dark = mats.dark, rub = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const amber = M(0xd9922a, {roughness:0.5});
  const hubM = M(0x3d4628);
  const PI = Math.PI, H = PI/2;
  const rx = (m,a) => (m.rotation.x = a, m), rz = (m,a) => (m.rotation.z = a, m), ry = (m,a) => (m.rotation.y = a, m);
  const sides = [-1, 1];

  // ======================= CHASSIS FRAME =======================
  sides.forEach(s => {
    add(box(12.2, 0.3, 0.16, 0.02), dark, 0.4, 1.0, s*0.52);           // frame rail
  });
  for (const x of [6.3, 4.1, 2.2, 0.2, -2.45, -4.4, -5.45]) add(box(0.16, 0.16, 1.2, 0.02), dark, x, 1.0, 0);   // cross members
  add(box(11.8, 0.2, 1.9, 0.02), dark, 0.25, 1.25, 0);                 // sub-frame under the bodies

  // ======================= RUNNING GEAR =======================
  const R = 0.63, TW = 0.44, WZ = 1.25;
  const axles = [4.95, 3.05, -1.7, -3.25];
  function wheel(x, s){
    const z = s*WZ;
    rx(add(cyl(R, R, TW, 18), rub, x, R, z), H);
    // sidewall bead ring
    rx(add(new THREE.TorusGeometry(0.5, 0.035, 4, 18), M(0x232323), x, R, z + s*TW/2), 0);
    // tread blocks, alternating halves (directional pattern)
    for (let i = 0; i < 16; i++){
      const a = i/16*PI*2, off = (i%2 ? 0.1 : -0.1);
      const t = add(box(0.15, 0.07, 0.21, 0.015), mats.pad, x + Math.cos(a)*(R+0.012), R + Math.sin(a)*(R+0.012), z + off);
      t.rotation.z = a + H;
    }
    rx(add(cyl(0.34, 0.36, 0.06, 12), hubM, x, R, z + s*(TW/2 - 0.01)), H);   // rim disc
    rx(add(cyl(0.16, 0.19, 0.12, 10), steel, x, R, z + s*(TW/2 + 0.04)), H);  // hub
    rx(add(cyl(0.07, 0.07, 0.06, 8), dark, x, R, z + s*(TW/2 + 0.12)), H);    // hub cap / CTIS valve
    for (let k = 0; k < 6; k++){
      const a = k/6*PI*2;
      rx(add(cyl(0.025, 0.025, 0.05, 6), dark, x + Math.cos(a)*0.25, R + Math.sin(a)*0.25, z + s*(TW/2 + 0.035)), H);
    }
  }
  axles.forEach((x, i) => {
    sides.forEach(s => wheel(x, s));
    rx(add(cyl(0.09, 0.09, 2.1, 8), dark, x, R, 0), H);                 // axle beam
    add(box(0.42, 0.36, 0.42, 0.05), dark, x, R, 0.12);                  // differential
    sides.forEach(s => add(box(1.1, 0.12, 0.12, 0.02), steel, x, 0.8, s*0.52));   // leaf spring pack
    sides.forEach(s => add(box(0.12, 0.2, 0.12, 0.02), dark, x, 0.84, s*0.52));   // spring hanger
    if (i < 2){ // steering tie rods on the two front axles
      rx(add(cyl(0.035, 0.035, 2.0, 6), steel, x + 0.28, R - 0.08, 0), H);
      add(box(0.3, 0.08, 0.08, 0.01), steel, x + 0.15, R - 0.08, -0.95);
    }
  });
  // drag link between the two steering axles + propshafts
  rz(add(cyl(0.035, 0.035, 1.9, 6), steel, 4.0, 0.62, -0.75), H);
  for (const [a, b] of [[4.95,3.05],[3.05,-1.7],[-1.7,-3.25]]){ const p = add(cyl(0.055,0.055,a-b,6), steel, (a+b)/2, 0.66, 0.12); p.rotation.z = H; }

  // mudguards over every wheel (flat-topped KamAZ style)
  function fender(x, s, front){
    const pts = [[-0.78,0.05],[-0.78,0.22],[-0.55,0.72],[0.55,0.72],[0.78,0.22],[0.78,0.05],[0.72,0.05],[0.72,0.2],[0.51,0.66],[-0.51,0.66],[-0.72,0.2],[-0.72,0.05]]
      .map(([a,b]) => [x + a, R + b]);
    extrude(pts, 0.52, front ? G : G2, s*1.24, undefined, 0.015);
    add(box(0.06, 0.24, 0.3, 0.01), dark, x - 0.3, 1.25, s*1.0);         // fender stay
    add(box(0.06, 0.24, 0.3, 0.01), dark, x + 0.3, 1.25, s*1.0);
  }
  axles.forEach((x, i) => sides.forEach(s => fender(x, s, i < 2)));
  // rear mud flaps
  sides.forEach(s => add(box(0.04, 0.55, 0.5, 0.01), rub, -3.95, 0.82, s*1.24));

  // ======================= CAB (KamAZ-6560) =======================
  const CX0 = 4.05, CX1 = 6.6, CY0 = 1.35, CY1 = 3.15, CW = 2.5;
  extrude([[CX0,CY0],[CX1,CY0],[CX1,2.1],[6.47,2.98],[6.32,CY1],[CX0,CY1]], CW, G, 0, undefined, 0.06);
  // windscreen (two panes, sloped)
  const ws = Math.atan2(0.13, 0.88);
  sides.forEach(s => {
    const g = add(box(0.04, 0.76, 1.02, 0.01), glass, 6.61, 2.55, s*0.57); g.rotation.z = ws;
  });
  { const p = add(box(0.06, 0.82, 0.08, 0.01), G2, 6.62, 2.55, 0); p.rotation.z = ws; }   // centre post
  // wipers
  sides.forEach(s => { const w = add(box(0.03, 0.03, 0.75, 0.005), dark, 6.66, 2.22, s*0.5); w.rotation.x = -0.35*s; });
  // sun visor on struts
  add(box(0.36, 0.05, 2.2, 0.015), G2, 6.5, 3.2, 0).rotation.z = -0.15;
  sides.forEach(s => add(box(0.24, 0.04, 0.05, 0.01), dark, 6.4, 3.16, s*0.9));
  // grille with bars + KamAZ badge plate
  add(box(0.05, 0.5, 1.5, 0.01), dark, 6.675, 1.82, 0);
  for (let i = 0; i < 5; i++) add(box(0.04, 0.04, 1.44, 0.005), steel, 6.7, 1.62 + i*0.1, 0);
  add(box(0.03, 0.1, 0.36, 0.01), steel, 6.7, 2.12, 0);
  // front marker lamps on cab corners
  sides.forEach(s => { add(box(0.06, 0.1, 0.16, 0.01), amber, 6.68, 2.0, s*1.02); });
  // roof: three amber clearance lights, roof hatch, antenna base + whip
  [-0.5, 0, 0.5].forEach(z => add(box(0.1, 0.08, 0.14, 0.01), amber, 6.28, 3.19, z));
  add(box(0.7, 0.08, 0.7, 0.02), G2, 5.25, 3.19, 0);
  add(box(0.08, 0.05, 0.3, 0.01), steel, 5.25, 3.25, 0);
  add(cyl(0.06, 0.08, 0.12, 8), dark, 4.5, 3.21, -0.95);
  add(cyl(0.012, 0.012, 1.4, 4), dark, 4.5, 3.95, -0.95);
  // cab sides: doors, windows, handles, mirrors, steps
  sides.forEach(s => {
    const z = s*CW/2;
    add(box(0.9, 0.62, 0.04, 0.01), glass, 5.75, 2.64, z);             // door window
    add(box(0.34, 0.44, 0.04, 0.01), glass, 4.45, 2.7, z);             // rear quarter window
    add(box(1.24, 0.03, 0.03, 0.005), seam, 5.68, 1.42, z + s*0.01);   // door shut lines
    add(box(1.24, 0.03, 0.03, 0.005), seam, 5.68, 3.04, z + s*0.01);
    add(box(0.03, 1.62, 0.03, 0.005), seam, 5.06, 2.23, z + s*0.01);
    add(box(0.03, 1.62, 0.03, 0.005), seam, 6.3, 2.23, z + s*0.01);
    add(box(0.18, 0.05, 0.05, 0.01), steel, 5.2, 2.2, z + s*0.03);      // door handle
    add(box(0.04, 0.4, 0.04, 0.01), steel, 4.15, 2.3, z + s*0.03);      // grab handle
    add(box(0.08, 0.08, 0.04, 0.01), steel, 4.15, 2.48, z + s*0.02);
    add(box(0.08, 0.08, 0.04, 0.01), steel, 4.15, 2.12, z + s*0.02);
    // hinges
    add(box(0.06, 0.12, 0.05, 0.01), dark, 6.25, 2.7, z + s*0.025);
    add(box(0.06, 0.12, 0.05, 0.01), dark, 6.25, 1.8, z + s*0.025);
    // mirror on tubular arm
    const arm = add(cyl(0.025, 0.025, 0.42, 6), dark, 6.42, 2.75, z + s*0.13); arm.rotation.x = H;
    add(box(0.05, 0.05, 0.05, 0.01), dark, 6.42, 2.75, z + s*0.26);
    add(box(0.12, 0.42, 0.22, 0.02), dark, 6.42, 2.88, z + s*0.3);
    add(box(0.02, 0.36, 0.2, 0.005), glass, 6.355, 2.88, z + s*0.3);
    // tactical number plate on door
    // steps + step hanger behind front wheel
    add(box(0.08, 0.9, 0.08, 0.01), dark, 3.85, 0.95, s*1.33);
    add(box(0.08, 0.9, 0.08, 0.01), dark, 4.25, 0.95, s*1.33);
    [0.6, 0.98].forEach(y => add(box(0.48, 0.05, 0.28, 0.01), steel, 4.05, y, s*1.33));
    add(box(0.5, 0.1, 0.1, 0.01), dark, 4.05, 1.38, s*1.29);
  });
  // number plates on the doors (canvas texture)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const cg = cv.getContext('2d'); cg.fillStyle = '#e8e6dc'; cg.fillRect(0,0,128,64);
  cg.fillStyle = '#16180f'; cg.font = 'bold 50px sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText('215', 64, 34);
  const numTex = new THREE.CanvasTexture(cv); numTex.encoding = THREE.sRGBEncoding;
  const numM = new THREE.MeshStandardMaterial({map:numTex, roughness:0.8});
  sides.forEach(s => { const p = add(new THREE.PlaneGeometry(0.62, 0.3), numM, 5.7, 1.95, s*(CW/2 + 0.022)); if (s < 0) p.rotation.y = PI; });
  // cab team stripe below the windows
  sides.forEach(s => add(box(2.3, 0.16, 0.03, 0.005), team, 5.3, 2.22, s*(CW/2 + 0.012)));

  // bumper, headlights, tow hooks, licence bracket
  add(box(0.26, 0.36, 2.48, 0.04), G2, 6.72, 1.02, 0);
  sides.forEach(s => {
    add(box(0.12, 0.2, 0.36, 0.02), dark, 6.86, 1.06, s*0.92);         // headlight housing
    add(box(0.03, 0.15, 0.3, 0.01), lamp, 6.925, 1.06, s*0.92);
    add(box(0.1, 0.12, 0.14, 0.01), dark, 6.85, 1.06, s*0.55);         // fog lamp
    add(box(0.03, 0.08, 0.1, 0.005), amber, 6.905, 1.06, s*0.55);
    add(box(0.22, 0.12, 0.12, 0.02), steel, 6.88, 0.82, s*0.35);       // tow hook
    rx(add(cyl(0.05, 0.05, 0.14, 6), steel, 6.98, 0.82, s*0.35), H);
    add(box(0.3, 0.06, 0.06, 0.01), dark, 6.72, 1.22, s*1.15);         // grab step on bumper
  });
  add(box(0.12, 0.3, 0.24, 0.02), dark, 6.75, 0.72, 0);                // winch fairlead
  // cab mounts
  sides.forEach(s => [4.3, 6.2].forEach(x => add(box(0.2, 0.12, 0.2, 0.02), dark, x, 1.3, s*0.52)));

  // ======================= EQUIPMENT (OPERATOR) CABIN =======================
  const EX0 = 0.0, EX1 = 4.05, EY0 = 1.35, EY1 = 3.1, EW = 2.9;
  add(box(EX1-EX0, EY1-EY0, EW, 0.07), G, (EX0+EX1)/2, (EY0+EY1)/2, 0);
  // roof cap
  add(box(EX1-EX0-0.1, 0.08, EW-0.12, 0.03), G2, (EX0+EX1)/2, EY1+0.03, 0);
  // side panels with grooves, bolts and team stripe
  sides.forEach(s => {
    const z = s*EW/2;
    const panels = [0.5, 1.5, 2.5, 3.5];
    panels.forEach((x, i) => {
      add(box(0.94, 1.46, 0.04, 0.01), G2, x, 2.2, z + s*0.01);
      add(box(0.94, 0.16, 0.03, 0.005), team, x, 2.62, z + s*0.04);
      add(box(0.7, 0.03, 0.03, 0.005), seam, x, 1.6, z + s*0.035);
      [-0.38, 0.38].forEach(dx => [1.55, 2.86].forEach(y => add(box(0.05, 0.05, 0.03, 0.005), seam, x+dx, y, z + s*0.035)));
    });
    // ventilation louvres
    add(box(0.6, 0.38, 0.05, 0.01), dark, 1.0, 2.15, z + s*0.04);
    for (let i = 0; i < 4; i++) add(box(0.56, 0.04, 0.05, 0.005), steel, 1.0, 2.01 + i*0.09, z + s*0.06);
    // small window
    add(box(0.42, 0.3, 0.04, 0.01), glass, 3.0, 2.87, z + s*0.04);
    // lower rub strip
    add(box(EX1-EX0, 0.08, 0.06, 0.01), dark, (EX0+EX1)/2, 1.4, z + s*0.02);
  });
  // right side access door with handle and hinges
  add(box(0.8, 1.38, 0.04, 0.01), G, 2.0, 2.17, EW/2 + 0.045);
  add(box(0.04, 0.2, 0.05, 0.01), steel, 1.68, 2.15, EW/2 + 0.075);
  [1.7, 2.55].forEach(y => add(box(0.06, 0.14, 0.05, 0.01), dark, 2.38, y, EW/2 + 0.07));
  // roof equipment: air conditioners, GPS dome, antennas, ladder rails
  add(box(0.9, 0.36, 1.0, 0.05), G2, 3.3, 3.31, -0.6);
  for (let i = 0; i < 4; i++) add(box(0.04, 0.3, 0.9, 0.005), dark, 2.92 + i*0.25, 3.32, -0.6 + 0.0).position.x = 2.95 + i*0.24;
  add(box(0.9, 0.36, 1.0, 0.05), G2, 3.3, 3.31, 0.65);
  rx(add(cyl(0.3, 0.3, 0.08, 12), dark, 3.3, 3.5, 0.65), 0);
  add(new THREE.SphereGeometry(0.16, 10, 6, 0, PI*2, 0, H), M(0xd8d6c8), 1.8, 3.13, 0.9);
  add(cyl(0.18, 0.2, 0.05, 10), dark, 1.8, 3.14, 0.9);
  [[0.25,-0.95],[0.25,0.95],[2.3,-0.85]].forEach(([x,z]) => {
    add(cyl(0.07, 0.09, 0.14, 8), dark, x, 3.18, z);
    add(cyl(0.015, 0.012, 1.5, 4), dark, x, 3.95, z);
  });
  // roof rails
  sides.forEach(s => {
    add(box(3.4, 0.05, 0.05, 0.01), steel, 2.1, 3.3, s*1.12);
    [0.5, 1.6, 2.7, 3.75].forEach(x => add(box(0.05, 0.2, 0.05, 0.01), steel, x, 3.2, s*1.12));
  });
  // roof hatch
  add(box(0.7, 0.07, 0.7, 0.02), G, 1.1, 3.17, -0.3);
  add(box(0.3, 0.04, 0.05, 0.01), steel, 1.1, 3.22, -0.3);
  // ladder at the cabin's left-rear corner up to the roof
  sides.slice(0,1).forEach(s => {
    [0.05, 0.45].forEach(x => add(box(0.05, 2.1, 0.05, 0.01), steel, x, 2.25, s*(EW/2 + 0.12)));
    for (let i = 0; i < 6; i++) add(box(0.4, 0.04, 0.04, 0.005), steel, 0.25, 1.4 + i*0.36, s*(EW/2 + 0.12));
    [1.8, 2.9].forEach(y => add(box(0.05, 0.05, 0.12, 0.005), steel, 0.25, y, s*(EW/2 + 0.06)));
  });

  // ======================= REAR HULL / COMBAT MODULE PLATFORM =======================
  const RX0 = -5.6, RX1 = 0.0, RY0 = 1.35, RY1 = 2.75, RW = 2.9;
  add(box(RX1-RX0, RY1-RY0, RW, 0.07), G, (RX0+RX1)/2, (RY0+RY1)/2, 0);
  add(box(RX1-RX0-0.1, 0.06, RW-0.1, 0.02), G2, (RX0+RX1)/2, RY1+0.02, 0);   // deck plate
  // anti-slip deck strips
  [-1.2, -0.85, -0.5].forEach(x => add(box(0.24, 0.025, 2.2, 0.005), seam, x, RY1+0.06, 0));
  sides.forEach(s => {
    const z = s*RW/2;
    [-5.0, -3.9, -2.8, -1.7, -0.6].forEach((x, i) => {
      add(box(1.02, 1.2, 0.04, 0.01), G2, x, 2.03, z + s*0.01);
      add(box(1.0, 0.16, 0.03, 0.005), team, x, 2.4, z + s*0.04);
      add(box(0.76, 0.03, 0.03, 0.005), seam, x, 1.6, z + s*0.035);
      [-0.42, 0.42].forEach(dx => add(box(0.05, 0.05, 0.03, 0.005), seam, x+dx, 2.56, z + s*0.035));
    });
    add(box(RX1-RX0, 0.08, 0.06, 0.01), dark, (RX0+RX1)/2, 1.4, z + s*0.02);
    // equipment bay doors with handles and hinges
    [-3.35, -1.15].forEach(x => {
      add(box(0.9, 0.62, 0.03, 0.01), G, x, 1.88, z + s*0.045);
      add(box(0.16, 0.04, 0.04, 0.005), steel, x + 0.25, 1.88, z + s*0.07);
      [-0.38, 0.38].forEach(dx => add(box(0.1, 0.05, 0.04, 0.005), dark, x + dx, 2.18, z + s*0.065));
    });
    // cooling louvre for the power unit
    add(box(0.7, 0.5, 0.04, 0.01), dark, -4.75, 1.88, z + s*0.045);
    for (let i = 0; i < 5; i++) add(box(0.66, 0.04, 0.05, 0.005), steel, -4.75, 1.7 + i*0.09, z + s*0.065);
    // cable reel / extinguisher on the side
    add(box(0.14, 0.42, 0.14, 0.02), mats.red, -2.25, 1.85, z + s*0.1);
    add(box(0.2, 0.06, 0.06, 0.01), dark, -2.25, 1.62, z + s*0.06);
    // handrail along the deck edge
    add(box(4.4, 0.04, 0.04, 0.005), steel, -2.9, 3.0, s*1.38);
    [-5.0, -3.9, -1.9, -0.8].forEach(x => add(box(0.04, 0.24, 0.04, 0.005), steel, x, 2.88, s*1.38));
  });
  // generator housing (gas-turbine power unit) at the rear deck
  add(box(1.3, 0.42, 2.4, 0.05), G, -4.95, 2.97, 0);
  for (let i = 0; i < 7; i++) sides.forEach(s => add(box(0.12, 0.3, 0.04, 0.005), dark, -5.45 + i*0.16, 2.97, s*1.215));
  add(box(1.1, 0.04, 2.2, 0.01), G2, -4.95, 3.2, 0);
  rx(add(cyl(0.14, 0.14, 0.3, 8), steel, -5.25, 3.3, 0.75), 0);        // exhaust stack
  add(cyl(0.16, 0.16, 0.05, 8), dark, -5.25, 3.47, 0.75);
  add(box(0.5, 0.06, 0.6, 0.01), dark, -4.7, 3.2, -0.6);               // intake grille
  for (let i = 0; i < 4; i++) add(box(0.46, 0.03, 0.05, 0.005), steel, -4.7, 3.24, -0.82 + i*0.15);

  // rear face: lights, ladder, hitch, reflectors
  add(box(0.05, 1.15, 2.7, 0.01), G2, RX0 - 0.02, 2.05, 0);
  sides.forEach(s => {
    add(box(0.08, 0.16, 0.36, 0.01), dark, RX0 - 0.06, 1.55, s*1.05);
    add(box(0.03, 0.1, 0.12, 0.005), mats.red, RX0 - 0.1, 1.55, s*1.17);
    add(box(0.03, 0.1, 0.1, 0.005), amber, RX0 - 0.1, 1.55, s*1.03);
    add(box(0.03, 0.1, 0.1, 0.005), lamp, RX0 - 0.1, 1.55, s*0.91);
  });
  // rear ladder up to the platform
  [-0.25, 0.25].forEach(z => add(box(0.05, 2.0, 0.05, 0.01), steel, RX0 - 0.1, 1.8, z));
  for (let i = 0; i < 6; i++) add(box(0.04, 0.04, 0.5, 0.005), steel, RX0 - 0.1, 0.95 + i*0.36, 0);
  add(box(0.24, 0.2, 0.26, 0.02), steel, RX0 - 0.1, 0.95, 0.6).position.z = 0.7;       // pintle hitch
  // tool boxes / batteries / fuel tanks between the axles
  sides.forEach(s => {
    rz(add(cyl(0.3, 0.3, 1.35, 12), G2, 1.15, 0.95, s*1.12), H);          // fuel tank
    rz(add(cyl(0.11, 0.11, 0.08, 8), steel, 1.85, 0.95, s*1.12), H).position.x = 1.84;
    [0.7, 1.6].forEach(x => {
      add(box(0.06, 0.66, 0.66, 0.005), dark, x, 0.95, s*1.12);           // strap
      add(box(0.08, 0.3, 0.1, 0.005), dark, x, 1.3, s*1.12);              // hanger
    });
    add(cyl(0.05, 0.05, 0.07, 6), mats.brass, 1.1, 1.27, s*1.12);              // filler cap
  });
  // battery box (left) and tool box (right)
  add(box(0.9, 0.5, 0.5, 0.03), G2, -0.35, 1.08, -1.15);
  add(box(0.86, 0.05, 0.46, 0.01), dark, -0.35, 1.35, -1.15);
  add(box(0.06, 0.05, 0.05, 0.01), steel, -0.35, 1.0, -1.42);
  add(box(0.9, 0.5, 0.5, 0.03), G2, -0.35, 1.08, 1.15);
  add(box(0.14, 0.05, 0.05, 0.01), steel, -0.35, 1.18, 1.42);
  [-0.68, -0.02].forEach(x => add(box(0.06, 0.08, 0.05, 0.005), dark, x, 1.25, 1.42));
  // spare-wheel style tool chest + jerrycan rack on the rear overhang
  sides.forEach(s => {
    add(box(0.75, 0.5, 0.5, 0.03), G2, -4.6, 1.08, s*1.15);
    add(box(0.12, 0.05, 0.05, 0.01), steel, -4.6, 1.2, s*1.42);
  });

  // hydraulic stabiliser jacks (stowed, mounted on brackets)
  function jack(x, s){
    const z = s*1.2;
    add(box(0.42, 0.12, 0.42, 0.03), dark, x, 1.29, z);                 // mounting flange under hull
    add(box(0.08, 0.5, 0.36, 0.01), dark, x, 1.05, z);                  // gusset
    add(cyl(0.13, 0.13, 0.62, 10), steel, x, 0.98, z);                  // cylinder housing
    add(cyl(0.08, 0.08, 0.2, 8), M(0x9a9c98, {roughness:0.4}), x, 0.6, z);   // ram (retracted)
    add(cyl(0.22, 0.24, 0.08, 10), dark, x, 0.5, z);                    // foot pad
    add(cyl(0.03, 0.03, 0.45, 6), rub, x + 0.15, 1.05, z);              // hydraulic hose
  }
  sides.forEach(s => { jack(-5.25, s); jack(2.12, s); });

  // ======================= COMBAT MODULE =======================
  const T = group(-2.35, RY1 + 0.04, 0); T.scale.setScalar(1.12);
  add(cyl(1.0, 1.06, 0.16, 16), dark, 0, 0.08, 0, T);                   // turret ring / bearing
  add(cyl(0.94, 0.94, 0.12, 16), G2, 0, 0.2, 0, T);
  frustum(
    [[1.1,-0.42],[1.1,0.42],[0.85,0.6],[-1.05,0.6],[-1.25,0.42],[-1.25,-0.42],[-1.05,-0.6],[0.85,-0.6]],
    [[0.92,-0.36],[0.92,0.36],[0.72,0.52],[-0.95,0.52],[-1.12,0.36],[-1.12,-0.36],[-0.95,-0.52],[0.72,-0.52]],
    0.24, 1.05, G, T);
  // roof plate, hatch
  add(box(1.6, 0.05, 0.86, 0.02), G2, -0.15, 1.07, 0, T);
  add(cyl(0.22, 0.24, 0.07, 10), G, 0.35, 1.12, -0.22, T);
  add(box(0.2, 0.04, 0.05, 0.005), steel, 0.35, 1.17, -0.22, T);
  // turret side band (follows the sloped side) and panel seam
  const sl = Math.atan2(0.08, 0.81);
  sides.forEach(s => {
    const p = add(box(1.6, 0.15, 0.03, 0.005), team, -0.2, 0.5, s*0.57, T); p.rotation.x = s*sl;
    const q = add(box(1.4, 0.03, 0.03, 0.005), seam, -0.2, 0.34, s*0.585, T); q.rotation.x = s*sl;
  });
  // rear electronics / cooling box
  add(box(0.5, 0.62, 1.0, 0.04), G2, -1.38, 0.62, 0, T);
  for (let i = 0; i < 4; i++) add(box(0.04, 0.08, 0.86, 0.005), dark, -1.64, 0.42 + i*0.14, 0, T);

  // ---- tracking radar (phased array) on the turret front ----
  add(box(0.3, 0.5, 0.5, 0.04), G2, 1.05, 0.68, 0, T);                  // mount block
  const trk = rz(add(cyl(0.46, 0.46, 0.14, 8), G, 1.24, 0.68, 0, T), H); trk.rotation.y = PI/8;
  rz(add(cyl(0.39, 0.39, 0.03, 8), dark, 1.32, 0.68, 0, T), H).rotation.y = PI/8;   // array face
  for (let i = -2; i <= 2; i++) add(box(0.02, 0.7 - Math.abs(i)*0.12, 0.02, 0.003), seam, 1.34, 0.68, i*0.13, T);
  rz(add(cyl(0.07, 0.07, 0.1, 8), steel, 1.37, 0.68, 0, T), H);         // centre feed
  // electro-optical sight under the radar
  add(box(0.42, 0.26, 0.4, 0.04), G2, 1.12, 0.27, 0, T);
  add(box(0.03, 0.12, 0.11, 0.005), glass, 1.33, 0.29, -0.09, T);
  add(box(0.03, 0.12, 0.11, 0.005), glass, 1.33, 0.29, 0.09, T);

  // ---- search radar on a short mast at the top rear ----
  add(cyl(0.2, 0.26, 0.12, 10), dark, -0.75, 1.14, 0, T);               // rotary joint base
  add(cyl(0.11, 0.11, 0.1, 10), steel, -0.75, 1.22, 0, T);             // mast
  add(cyl(0.2, 0.2, 0.1, 10), dark, -0.75, 1.3, 0, T);                 // rotator drum
  add(box(0.3, 0.12, 1.3, 0.03), dark, -0.75, 1.4, 0, T);              // yoke beam
  add(box(0.2, 0.14, 0.24, 0.02), G2, -0.75, 1.32, 0.3, T);            // IFF unit on the drum
  sides.forEach(s => add(box(0.16, 0.3, 0.08, 0.02), dark, -0.75, 1.52, s*0.62, T));
  const SR = group(-0.75, 1.64, 0, T); SR.rotation.z = 0.3;
  add(box(0.16, 0.76, 2.0, 0.04), G, 0, 0, 0, SR);
  add(box(0.03, 0.68, 1.88, 0.01), M(0x4a5233), 0.09, 0, 0, SR);       // radiating face
  for (let i = 1; i < 6; i++) add(box(0.02, 0.66, 0.02, 0.003), seam, 0.11, 0, -0.94 + i*0.313, SR);
  [-0.17, 0.17].forEach(y => add(box(0.02, 0.02, 1.85, 0.003), seam, 0.11, y, 0, SR));
  for (let i = 0; i < 3; i++) add(box(0.1, 0.66, 0.06, 0.01), dark, -0.11, 0, -0.66 + i*0.66, SR);   // back ribs
  add(box(0.06, 0.05, 1.9, 0.01), dark, -0.11, 0.28, 0, SR);
  // small aerials on the turret roof
  [[-0.15, 0.4], [-0.35, -0.4]].forEach(([x,z]) => { add(cyl(0.05, 0.06, 0.1, 6), dark, x, 1.13, z, T); add(cyl(0.01, 0.01, 0.8, 4), dark, x, 1.55, z, T); });

  // ---- weapon arms: trunnion each side carrying a 6-missile pack and a 2A38M twin cannon ----
  sides.forEach(s => {
    // trunnion housing on turret side + axle through to the pack cradle
    add(box(0.5, 0.48, 0.12, 0.03), G2, 0.0, 0.72, s*0.6, T);
    rx(add(cyl(0.12, 0.12, 0.26, 10), steel, 0.0, 0.72, s*0.72, T), H);
    const P = group(0.0, 0.72, s*0.82, T);
    P.rotation.z = 0.12;                                                  // slight elevation
    // cradle side plate the tubes are strapped to
    add(box(1.1, 0.78, 0.08, 0.02), G2, -0.05, 0.0, 0, P);
    rx(add(cyl(0.16, 0.16, 0.1, 10), dark, 0, 0, -s*0.02, P), H);        // trunnion hub
    // 6 containers: 2 across (z) x 3 high (y)
    const tz = [s*0.13, s*0.31], ty = [-0.2, 0.0, 0.2];
    tz.forEach(z => ty.forEach(y => {
      rz(add(cyl(0.09, 0.09, 3.0, 10), G, -0.15, y, z, P), H);
      rz(add(cyl(0.095, 0.095, 0.05, 10), M(0x6a7046), 1.36, y, z, P), H);  // front cover
      rz(add(cyl(0.08, 0.08, 0.05, 10), dark, -1.66, y, z, P), H);        // rear cap
    }));
    // clamp bands around the pack
    [-1.35, -0.4, 0.55, 1.2].forEach(x => {
      add(box(0.1, 0.66, 0.44, 0.015), G2, x, 0, s*0.22, P);
      add(box(0.06, 0.06, 0.05, 0.005), seam, x, 0.35, s*0.22, P);
    });
    // stripe on the outer face of the pack
    add(box(1.5, 0.12, 0.03, 0.005), team, -0.4, 0.1, s*0.44, P);
    // gun cradle below the pack and the twin 30 mm 2A38M
    add(box(0.6, 0.14, 0.38, 0.02), dark, 0.1, -0.4, s*0.22, P);
    const gz = s*0.42;
    add(box(1.0, 0.32, 0.2, 0.03), steel, -0.05, -0.5, gz, P);           // receiver
    add(box(0.5, 0.16, 0.14, 0.02), dark, -0.25, -0.5, s*0.26, P);       // ammo feed chute
    [-0.58, -0.42].forEach(y => {
      rz(add(cyl(0.07, 0.07, 0.5, 8), steel, 0.7, y, gz, P), H);         // barrel jacket
      rz(add(cyl(0.038, 0.038, 2.0, 6), dark, 1.9, y, gz, P), H);         // barrel
      rz(add(cyl(0.058, 0.058, 0.18, 8), dark, 2.95, y, gz, P), H);       // muzzle brake
    });
    add(box(0.08, 0.28, 0.11, 0.01), steel, 1.6, -0.5, gz, P);           // barrel clamps
    add(box(0.08, 0.28, 0.11, 0.01), steel, 2.5, -0.5, gz, P);
    add(cyl(0.045, 0.045, 0.22, 6), dark, -0.2, -0.75, gz, P);           // case ejector
  });
}});
