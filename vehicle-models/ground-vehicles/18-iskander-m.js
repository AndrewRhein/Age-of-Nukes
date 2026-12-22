// 9K720 Iskander-M — 9P78-1 TEL on the MZKT-7930 8x8 chassis. Built from scratch.
registerVehicle({ id:'iskander-m', nation:'Russia', name:'9K720 Iskander-M', role:'Tactical ballistic missile launcher (MZKT 8×8)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const {steel, dark, rubber, glass, lamp, red, brass} = mats;

  // ---------- materials ----------
  const CAMO = camo(['#55603a', '#9c8c5e', '#2e2a20'], {scale:0.55, seed:18});
  const CAMO2 = camo(['#55603a', '#9c8c5e', '#2e2a20'], {scale:0.55, seed:41});
  const green = paint(0x4f5934);
  const greenD = paint(0x3d4529);
  const seam = M(0x262a1c);
  const grille = M(0x1e211a);
  const hubM = M(0x3c4430, {roughness:0.8});
  const missileM = paint(0x8f9580);
  const missileN = paint(0x7c836a);
  const amber = M(0xd9902a, {roughness:0.5});
  const white = M(0xd8d6cc);
  const mirrorM = M(0x8fa3ad, {roughness:0.25, metalness:0.3});

  // cross-section (z,y) extruded along X from x0 to x1
  function xsec(pts, x0, x1, mat, parent = K.root, bev = 0.03){
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
    const d = x1 - x0, b = Math.min(bev, d*0.2);
    const g = new THREE.ExtrudeGeometry(s, {depth:d-2*b, bevelEnabled:b>0, bevelThickness:b, bevelSize:b, bevelSegments:1});
    g.translate(0, 0, b);
    g.rotateY(Math.PI/2);
    return add(g, mat, x0, 0, 0, parent);
  }
  const rotZ = (m, a) => (m.rotation.z = a, m);
  const rotX = (m, a) => (m.rotation.x = a, m);

  // ---------- key dimensions ----------
  const AX = [4.6, 2.4, -1.1, -3.3];        // axle stations (2200 / 3500 / 2200)
  const WR = 0.76, WZ = 1.2, TW = 0.56;      // tyre radius, track half-width, tyre width
  const BW = 1.45;                           // body half-width
  const DECK0 = 1.6, DECK1 = 1.78;           // launcher deck
  const HX0 = -5.55, HX1 = 2.3;              // launcher cover extent

  // ---------- chassis frame ----------
  [-0.5, 0.5].forEach(z => {
    add(box(12.6, 0.36, 0.22, 0.03), greenD, -0.05, 1.05, z);            // main rails
    add(box(8.8, 0.38, 0.24, 0.03), greenD, -1.95, 1.41, z);             // sub-frame under launcher deck
  });
  [5.9, 3.5, 0.6, -2.2, -4.6, -6.1].forEach(x => add(box(0.18, 0.24, 1.0, 0.02), greenD, x, 1.0, 0));   // cross-members

  // ---------- running gear ----------
  function wheel(x, sd, parent = K.root, y = WR, zc = WZ){
    const z = sd*zc;
    const t = add(cyl(WR, WR, TW, 22), rubber, x, y, z, parent); t.rotation.x = Math.PI/2;
    // sidewall bead ring
    const ring = add(new THREE.TorusGeometry(WR*0.78, 0.045, 5, 18), dark, x, y, z + sd*TW/2, parent);
    // tread blocks, staggered for a directional cross-country pattern
    for(let i=0;i<12;i++){
      const a = i/12*Math.PI*2 + (sd>0?0:0.13);
      const off = (i%2 ? 0.12 : -0.12);
      const tb = add(box(0.17, 0.07, 0.28, 0.015), mats.pad, x + Math.cos(a)*(WR+0.01), y + Math.sin(a)*(WR+0.01), z + off, parent);
      tb.rotation.z = a + Math.PI/2;
    }
    // rim, hub and wheel nuts
    const rim = add(cyl(0.42, 0.42, 0.06, 12), hubM, x, y, z + sd*(TW/2 + 0.0), parent); rim.rotation.x = Math.PI/2;
    const hub = add(cyl(0.2, 0.24, 0.14, 10), hubM, x, y, z + sd*(TW/2 + 0.07), parent); hub.rotation.x = Math.PI/2;
    for(let i=0;i<6;i++){
      const a = i/6*Math.PI*2;
      const n = add(cyl(0.035, 0.035, 0.05, 6), steel, x + Math.cos(a)*0.31, y + Math.sin(a)*0.31, z + sd*(TW/2 + 0.04), parent); n.rotation.x = Math.PI/2;
    }
    // central tyre-inflation fitting: rotary joint + air line to the rim
    const cap = add(cyl(0.07, 0.07, 0.1, 8), brass, x, y, z + sd*(TW/2 + 0.18), parent); cap.rotation.x = Math.PI/2;
    const line = add(cyl(0.02, 0.02, 0.3, 5), steel, x + 0.14, y + 0.08, z + sd*(TW/2 + 0.12), parent); line.rotation.z = Math.PI/2 - 0.5;
  }
  AX.forEach((x, ai) => {
    [-1, 1].forEach(sd => wheel(x, sd));
    const a = add(cyl(0.12, 0.12, 1.9, 8), steel, x, WR, 0); a.rotation.x = Math.PI/2;                // axle beam
    add(new THREE.SphereGeometry(0.26, 8, 6), steel, x, WR, 0);                                         // differential
    [-1, 1].forEach(sd => {
      add(box(0.9, 0.12, 0.16, 0.02), dark, x, 0.93, sd*0.5);                                           // suspension arm to rail
      const sh = add(cyl(0.06, 0.06, 0.42, 6), M(0x5a5f4c), x + 0.28, 1.0, sd*0.68);                     // shock absorber
      sh.rotation.z = 0.35;
      add(box(0.14, 0.14, 0.2, 0.02), dark, x + 0.36, 1.22, sd*0.66);
    });
  });
  // drive shafts between axles
  [[4.6, 2.4], [2.4, -1.1], [-1.1, -3.3]].forEach(([a, b]) => { const s = add(cyl(0.06, 0.06, a - b, 6), dark, (a + b)/2, 0.82, 0); s.rotation.z = Math.PI/2; });

  // mudguards over each axle pair, with angled ends and rubber flaps
  function mudguard(x0, x1, sd){
    const z = sd*WZ;
    add(box(x1 - x0, 0.05, 0.72, 0.015), greenD, (x0 + x1)/2, 1.6, z);
    [x0, x1].forEach((xe, k) => {
      const dir = k ? 1 : -1;
      const p = add(box(0.42, 0.05, 0.72, 0.015), greenD, xe + dir*0.18, 1.48, z); p.rotation.z = dir*0.6;
      add(box(0.04, 0.42, 0.62, 0.01), rubber, xe + dir*0.36, 1.15, z);                                // mud flap
    });
    add(box(x1 - x0, 0.08, 0.04, 0.01), seam, (x0 + x1)/2, 1.63, sd*(WZ + 0.36));                     // edge lip
  }
  [-1, 1].forEach(sd => {
    mudguard(AX[3] - 0.78, AX[2] + 0.78, sd);
    mudguard(AX[1] - 0.78, AX[1] + 0.7, sd);
  });

  // ---------- cab (full-width 4-door crew cab) ----------
  const CX0 = 3.9, CX1 = 6.5;
  // upper cab body, near-vertical windscreen
  extrude([[CX0, 1.62], [CX1, 1.62], [CX1, 1.98], [6.38, 2.84], [6.24, 2.96], [CX0, 2.96]], BW*2, CAMO, 0, K.root, 0.06);
  // front block ahead of the first wheels
  add(box(CX1 - 5.44, 0.7, BW*2, 0.05), CAMO, (CX1 + 5.44)/2, 1.28, 0);
  // narrow lower cab between the wheels
  add(box(5.44 - CX0, 0.66, 1.7, 0.04), greenD, (5.44 + CX0)/2, 1.3, 0);
  // wheel arch trim over axle 1
  [-1, 1].forEach(sd => {
    add(box(1.7, 0.06, 0.62, 0.015), greenD, AX[0], 1.61, sd*WZ);
    rotZ(add(box(0.3, 0.06, 0.62, 0.015), greenD, AX[0] + 0.95, 1.5, sd*WZ), 0.7);
    add(box(0.04, 0.38, 0.58, 0.01), rubber, AX[0] - 0.85, 1.38, sd*WZ);
  });
  // windscreen (two panes), centre pillar, wipers, sun visor
  const wsA = Math.atan(0.12/0.86);
  [-1, 1].forEach(sd => {
    rotZ(add(box(0.05, 0.8, 1.16, 0.01), glass, 6.49, 2.4, sd*0.66), wsA);
    rotZ(add(box(0.04, 0.88, 1.26, 0.01), seam, 6.475, 2.4, sd*0.66), wsA);
    const wp = rotZ(add(box(0.03, 0.5, 0.03, 0.005), dark, 6.53, 2.2, sd*0.5), wsA); wp.rotation.x = sd*0.5;
  });
  rotZ(add(box(0.06, 0.88, 0.12, 0.01), greenD, 6.5, 2.4, 0), wsA);
  add(box(0.36, 0.05, 2.7, 0.015), greenD, 6.36, 2.95, 0);
  [-1.1, 0, 1.1].forEach(z => add(box(0.3, 0.1, 0.05, 0.01), greenD, 6.32, 2.9, z));
  // front face: grille, headlights, bumper, tow hooks, plate
  add(box(0.04, 0.42, 1.3, 0.01), grille, 6.52, 1.45, 0);
  for(let i=0;i<5;i++) add(box(0.04, 0.035, 1.34, 0.005), greenD, 6.545, 1.28 + i*0.085, 0);
  add(box(0.1, 0.3, BW*2 + 0.04, 0.03), greenD, 6.58, 1.0, 0);                                         // bumper
  [-1, 1].forEach(sd => {
    add(box(0.08, 0.2, 0.36, 0.02), dark, 6.56, 1.48, sd*1.08);                                       // headlight housing
    add(box(0.03, 0.14, 0.13, 0.005), lamp, 6.6, 1.48, sd*1.17);
    add(box(0.03, 0.14, 0.13, 0.005), lamp, 6.6, 1.48, sd*0.99);
    add(box(0.03, 0.07, 0.12, 0.005), amber, 6.645, 1.04, sd*1.25);                                     // indicators
    add(box(0.12, 0.1, 0.1, 0.01), dark, 6.64, 0.97, sd*0.72);                                         // tow hook
    const hk = add(new THREE.TorusGeometry(0.06, 0.02, 4, 8, Math.PI*1.4), steel, 6.72, 0.9, sd*0.72); hk.rotation.y = Math.PI/2;
    add(box(0.06, 0.1, 0.12, 0.01), white, 6.53, 2.88, sd*1.3);                                       // upper marker lights
    // mirrors on tubular arms
    const arm = add(cyl(0.025, 0.025, 0.42, 5), steel, 6.25, 2.55, sd*1.62); arm.rotation.x = Math.PI/2;
    add(box(0.06, 0.06, 0.08, 0.01), steel, 6.25, 2.55, sd*1.43);
    const arm2 = add(cyl(0.02, 0.02, 0.5, 5), steel, 6.25, 2.3, sd*1.57); arm2.rotation.x = sd*0.9;
    add(box(0.05, 0.38, 0.22, 0.015), dark, 6.25, 2.45, sd*1.82);
    add(box(0.02, 0.32, 0.17, 0.005), mirrorM, 6.28, 2.45, sd*1.82);
  });
  add(box(0.03, 0.14, 0.5, 0.005), white, 6.65, 1.0, 0.0);                                             // plate
  add(box(0.02, 0.08, 0.36, 0.005), seam, 6.665, 1.0, 0.0);
  // cab sides: doors, windows, handles, steps, grab rails, team stripe
  [-1, 1].forEach(sd => {
    const z = sd*(BW + 0.005);
    [[5.25, 6.2], [4.05, 5.05]].forEach(([d0, d1], k) => {
      add(box(0.62*(d1 - d0) + 0.2, 0.64, 0.03, 0.005), glass, d0 + (d1 - d0)*0.52, 2.46, z);          // side window
      add(box(d1 - d0, 0.025, 0.025, 0.005), seam, (d0 + d1)/2, 2.86, z);                             // door outline
      add(box(0.025, 1.22, 0.025, 0.005), seam, d0, 2.24, z);
      add(box(0.025, 1.22, 0.025, 0.005), seam, d1, 2.24, z);
      add(box(0.16, 0.04, 0.05, 0.01), steel, d1 - 0.18, 2.08, sd*(BW + 0.02));                        // handle
    });
    // team stripe band across both doors (segmented by the door gaps)
    add(box(0.9, 0.16, 0.03, 0.005), team, 5.72, 1.88, sd*(BW + 0.012));
    add(box(0.94, 0.16, 0.03, 0.005), team, 4.55, 1.88, sd*(BW + 0.012));
    add(box(0.28, 0.16, 0.03, 0.005), team, 6.37, 1.88, sd*(BW + 0.012));
    // steps ahead of the first wheel + vertical grab rail
    [1.12, 0.8].forEach(y => add(box(0.42, 0.05, 0.26, 0.01), steel, 5.75, y, sd*(BW - 0.1)));
    add(box(0.05, 0.6, 0.05, 0.01), steel, 5.75, 0.96, sd*(BW - 0.0));
    add(cyl(0.022, 0.022, 0.7, 5), steel, 6.32, 2.35, sd*(BW + 0.05));
    [2.0, 2.7].forEach(y => add(box(0.05, 0.04, 0.08, 0.005), steel, 6.32, y, sd*(BW + 0.02)));
  });
  // cab roof: hatch, beacon, antenna bases, roof AC unit
  add(box(0.7, 0.08, 0.7, 0.02), greenD, 5.2, 3.0, -0.55);
  add(box(0.12, 0.05, 0.3, 0.01), steel, 5.2, 3.06, -0.2);
  add(cyl(0.09, 0.11, 0.06, 8), dark, 5.9, 2.99, 0.55);
  add(cyl(0.07, 0.07, 0.12, 8), M(0x3b6db0, {roughness:0.4}), 5.9, 3.08, 0.55);                        // convoy beacon
  add(box(1.0, 0.32, 1.1, 0.04), green, 4.4, 3.12, 0.45);                                              // cab air-conditioner
  for(let i=0;i<4;i++) add(box(0.03, 0.04, 0.9, 0.005), grille, 3.895, 3.02 + i*0.065, 0.45);
  [-1, 1].forEach(k => add(cyl(0.16, 0.16, 0.04, 10), grille, 4.4 + k*0.25, 3.29, 0.45));
  [[4.2, -1.2], [4.2, -0.8]].forEach(([x, z], i) => {
    add(cyl(0.07, 0.09, 0.1, 8), dark, x, 3.01, z);
    add(cyl(0.012, 0.016, i ? 0.9 : 1.3, 4), dark, x, 3.06 + (i ? 0.45 : 0.65), z);
  });

  // ---------- engine compartment behind the cab ----------
  const EX0 = HX1, EX1 = CX0;
  extrude([[EX0, 1.62], [EX1, 1.62], [EX1, 2.72], [EX0 + 0.25, 2.72], [EX0, 2.5]], 2.8, CAMO2, 0, K.root, 0.05);
  [-1, 1].forEach(sd => {
    // side intake louvres
    add(box(0.9, 0.62, 0.03, 0.01), grille, 3.15, 2.12, sd*1.405);
    for(let i=0;i<6;i++) add(box(0.94, 0.04, 0.05, 0.005), greenD, 3.15, 1.86 + i*0.105, sd*1.42);
    add(box(0.12, 0.12, 0.08, 0.01), steel, 2.6, 1.8, sd*1.42);                                       // access latch
    // fuel tanks below the engine bay, ahead of axle 2? (between axle 1 and 2 under the cab rear)
  });
  // spare wheel lying flat on the engine deck in a cradle
  add(box(1.3, 0.12, 1.3, 0.02), dark, 3.15, 2.78, 0.35);
  wheelFlat(3.15, 3.1, 0.35);
  function wheelFlat(x, y, z){
    add(cyl(WR*0.82, WR*0.82, TW*0.9, 20), rubber, x, y, z);
    add(cyl(0.38, 0.38, TW*0.9 + 0.04, 12), hubM, x, y, z);
    for(let i=0;i<10;i++){ const a = i/10*Math.PI*2; const tb = add(box(0.15, 0.4, 0.06, 0.01), mats.pad, x + Math.cos(a)*WR*0.82, y, z + Math.sin(a)*WR*0.82); tb.rotation.y = -a; }
    add(box(0.08, 0.6, 1.4, 0.01), steel, x, y, z);                                                     // retaining strap
  }
  // exhaust stack, air-intake pre-cleaner
  add(cyl(0.1, 0.1, 1.1, 8), M(0x3a3630), 3.75, 2.95, -1.25);
  add(cyl(0.13, 0.11, 0.12, 8), dark, 3.75, 3.52, -1.25);
  add(box(0.2, 0.3, 0.2, 0.02), steel, 3.75, 2.5, -1.36);
  add(cyl(0.18, 0.18, 0.5, 10), green, 2.75, 2.97, -0.9);
  add(cyl(0.2, 0.2, 0.06, 10), dark, 2.75, 3.24, -0.9);
  // engine deck grilles
  add(box(0.5, 0.03, 0.9, 0.01), grille, 2.85, 2.735, -0.1);
  for(let i=0;i<4;i++) add(box(0.04, 0.04, 0.9, 0.005), greenD, 2.67 + i*0.12, 2.75, -0.1);

  // ---------- launcher deck & side equipment ----------
  add(box(HX1 - (-6.5) + 0.05, DECK1 - DECK0, BW*2, 0.03), greenD, (HX1 - 6.5)/2, (DECK0 + DECK1)/2, 0);
  [-1, 1].forEach(sd => add(box(HX1 + 6.5, 0.1, 0.05, 0.01), seam, (HX1 - 6.5)/2, 1.66, sd*(BW + 0.02)));   // deck rub strip

  function locker(x, w, sd, h = 0.8, mat = green){
    const z = sd*(BW - 0.28);
    add(box(w, h, 0.56, 0.03), mat, x, DECK0 - h/2, z);
    add(box(w - 0.08, h - 0.08, 0.02, 0.005), seam, x, DECK0 - h/2, sd*(BW - 0.0));
    add(box(w - 0.14, h - 0.14, 0.02, 0.005), mat, x, DECK0 - h/2, sd*(BW + 0.01));
    add(box(0.12, 0.05, 0.04, 0.01), steel, x + w*0.3, DECK0 - h*0.35, sd*(BW + 0.03));                 // latch
    add(box(0.12, 0.05, 0.04, 0.01), steel, x - w*0.3, DECK0 - h*0.35, sd*(BW + 0.03));
    [-1, 1].forEach(k => add(box(0.05, 0.12, 0.04, 0.01), dark, x + k*(w/2 - 0.1), DECK0 - 0.1, sd*(BW + 0.03)));  // hinges
  }
  function jack(x, sd){
    const z = sd*(BW - 0.22);
    add(box(0.5, 0.36, 0.5, 0.03), greenD, x, DECK0 - 0.18, z);                                       // mounting box
    add(cyl(0.17, 0.17, 0.85, 10), green, x, DECK0 - 0.6, z);                                         // jack barrel
    add(cyl(0.11, 0.11, 0.3, 8), M(0x8d8f86, {roughness:0.4, metalness:0.4}), x, 0.66, z);            // ram rod (stowed)
    add(cyl(0.3, 0.32, 0.08, 10), dark, x, 0.48, z);                                                  // foot pad
    [-1, 1].forEach(k => add(box(0.05, 0.6, 0.05, 0.01), steel, x + k*0.2, DECK0 - 0.6, z + sd*0.18));  // guide rails
    add(cyl(0.025, 0.025, 0.7, 5), M(0x2a2a2a), x - 0.24, DECK0 - 0.5, z - sd*0.1);                    // hydraulic hose
  }
  // between axle 2 and axle 3
  [-1, 1].forEach(sd => jack(-0.05, sd));
  // left: fuel tank on straps + battery locker
  add(box(1.1, 0.56, 0.6, 0.12), M(0x4b5432), 0.95, 1.15, -(BW - 0.32));
  [0.6, 1.3].forEach(x => add(box(0.06, 0.62, 0.64, 0.01), steel, x, 1.15, -(BW - 0.32)));
  add(cyl(0.08, 0.08, 0.06, 8), brass, 1.2, 1.46, -(BW - 0.15));
  add(box(1.0, 0.06, 0.4, 0.01), steel, 0.95, 0.85, -(BW - 0.32));
  // right: equipment lockers
  locker(1.0, 0.9, 1, 0.78);
  // step ladder on right, to climb onto deck
  [0.4].forEach(x => {
    [-1, 1].forEach(k => add(box(0.04, 1.0, 0.05, 0.01), steel, x + k*0.18, 1.1, BW + 0.04));
    for(let i=0;i<3;i++) add(box(0.4, 0.04, 0.08, 0.01), steel, x, 0.75 + i*0.3, BW + 0.06);
  });
  // rear overhang (behind axle 4)
  locker(-4.75, 1.1, -1, 0.82);
  locker(-5.55, 0.5, -1, 0.82, greenD);
  [-1, 1].forEach(sd => jack(-6.1, sd));
  // generator / air-conditioning unit on the right rear overhang
  add(box(1.45, 0.9, 0.7, 0.05), green, -4.95, 1.15, BW - 0.32);
  add(box(0.6, 0.6, 0.03, 0.01), grille, -4.65, 1.15, BW + 0.04);
  add(new THREE.TorusGeometry(0.24, 0.025, 4, 14), steel, -4.65, 1.15, BW + 0.06);
  add(cyl(0.06, 0.06, 0.04, 6), steel, -4.65, 1.15, BW + 0.06).rotation.x = Math.PI/2;
  [0, 1, 2].forEach(i => rotX(add(box(0.04, 0.44, 0.02, 0.005), steel, -4.65, 1.15, BW + 0.06), i*Math.PI/3));
  for(let i=0;i<5;i++) add(box(0.5, 0.03, 0.03, 0.005), seam, -5.3, 0.85 + i*0.12, BW + 0.035);         // louvres
  add(box(0.18, 0.12, 0.06, 0.01), red, -5.62, 1.4, BW + 0.04);                                       // power socket cover
  add(cyl(0.05, 0.05, 0.3, 6), M(0x3a3630), -5.3, 0.62, BW - 0.3);                                     // generator exhaust
  // side protection rails under the deck edge (rear overhang gaps)
  // rear end: bumper, lights, ladder, tow pintle
  add(box(0.18, 0.3, BW*2, 0.03), greenD, -6.47, 1.0, 0);
  [-1, 1].forEach(sd => {
    add(box(0.06, 0.2, 0.42, 0.02), dark, -6.58, 1.0, sd*1.0);
    add(box(0.03, 0.12, 0.11, 0.005), red, -6.62, 1.0, sd*1.14);
    add(box(0.03, 0.12, 0.11, 0.005), amber, -6.62, 1.0, sd*1.0);
    add(box(0.03, 0.12, 0.11, 0.005), lamp, -6.62, 1.0, sd*0.86);
    add(box(0.04, 0.16, 0.24, 0.005), white, -6.545, 1.69, sd*1.25);                                    // tactical marker plates
    add(box(0.045, 0.1, 0.12, 0.005), team, -6.55, 1.69, sd*1.25);
  });
  add(box(0.2, 0.18, 0.24, 0.02), steel, -6.62, 0.82, 0);
  add(new THREE.TorusGeometry(0.08, 0.025, 5, 8), steel, -6.75, 0.82, 0).rotation.x = Math.PI/2;
  // rear ladder up to the deck
  [-1, 1].forEach(k => add(box(0.05, 0.9, 0.05, 0.01), steel, -6.6, 1.3, -0.55 + k*0.2));
  for(let i=0;i<3;i++) add(box(0.06, 0.04, 0.42, 0.01), steel, -6.62, 1.0 + i*0.25, -0.55);

  // ---------- launcher: base, pivot, erector rams ----------
  // launcher base pedestal at the rear of the deck
  add(box(0.8, 0.42, 2.2, 0.05), green, -6.05, DECK1 + 0.21, 0);
  [-1, 1].forEach(sd => {
    add(box(0.5, 0.55, 0.3, 0.04), greenD, -6.0, DECK1 + 0.45, sd*0.95);                              // pivot trunnion blocks
    const pv = add(cyl(0.16, 0.16, 0.42, 10), steel, -6.0, DECK1 + 0.62, sd*0.95); pv.rotation.x = Math.PI/2;
    add(cyl(0.2, 0.2, 0.05, 10), dark, -6.0, DECK1 + 0.62, sd*1.17).rotation.x = Math.PI/2;
  });
  const pivot = add(cyl(0.11, 0.11, 1.7, 10), steel, -6.0, DECK1 + 0.62, 0); pivot.rotation.x = Math.PI/2;
  // two big erector rams from the base to the launcher's rear bulkhead
  [-0.45, 0.45].forEach(z => {
    const g = group(-6.15, DECK1 + 0.22, z);
    g.rotation.z = -0.9; g.scale.set(1, 0.75, 1);
    add(box(0.26, 0.2, 0.22, 0.02), dark, 0, 0, 0, g);                                                 // lower clevis
    const c = add(cyl(0.13, 0.13, 0.62, 10), green, 0, 0.36, 0, g);                                    // cylinder
    add(cyl(0.15, 0.15, 0.06, 10), dark, 0, 0.66, 0, g);                                               // gland
    add(cyl(0.07, 0.07, 0.28, 8), M(0x9a9c94, {roughness:0.35, metalness:0.5}), 0, 0.8, 0, g);       // chrome rod
    add(box(0.18, 0.16, 0.18, 0.02), dark, 0, 0.95, 0, g);                                             // upper eye
  });

  // ---------- launcher cover (armoured hood) ----------
  const L = group(0, 0, 0);
  const WALL_T = 0.1, WY1 = 2.56;
  const roofHalf = sd => [[0, 3.3], [sd*0.9, 3.28], [sd*1.3, 3.12], [sd*BW, WY1], [sd*(BW - WALL_T), WY1], [sd*(1.2), 3.03], [sd*0.86, 3.19], [0, 3.21]];
  // fixed side walls
  [-1, 1].forEach(sd => {
    xsec([[sd*(BW - WALL_T), DECK1], [sd*BW, DECK1], [sd*BW, WY1], [sd*(BW - WALL_T), WY1]], HX0, HX1 - 0.2, CAMO, L, 0.02);
  });
  // front bulkhead, sloped, and rear bulkhead
  extrude([[HX1 - 0.25, DECK1], [HX1, DECK1], [HX1, 2.5], [HX1 - 0.25, 3.2], [HX1 - 0.35, 3.2]], BW*2, CAMO, 0, L, 0.03);
  add(box(0.14, WY1 - DECK1, BW*2, 0.03), CAMO, HX0 + 0.07, (DECK1 + WY1)/2, 0, L);
  frustum([[HX0, -BW], [HX0 + 0.14, -BW], [HX0 + 0.14, BW], [HX0, BW]], [[HX0, -0.9], [HX0 + 0.14, -0.9], [HX0 + 0.14, 0.9], [HX0, 0.9]], WY1, 3.29, CAMO, L);
  // dark interior (visible through the opened panel)
  add(box(HX1 - HX0 - 0.4, 0.04, BW*2 - 0.25, 0.01), grille, (HX0 + HX1)/2, DECK1 + 0.02, 0, L);
  add(box(HX1 - HX0 - 0.6, 0.25, 0.1, 0.01), dark, (HX0 + HX1)/2 - 0.1, DECK1 + 0.12, 0, L);           // centre spine
  add(box(0.06, 1.25, BW*2 - 0.25, 0.01), grille, HX1 - 0.32, 2.45, 0, L);
  // erector frame rails under the missiles
  [-0.66, 0.66].forEach(z => add(box(7.4, 0.12, 0.3, 0.02), dark, -1.7, DECK1 + 0.06, z, L));

  // missiles 9M723 (noses forward) on cradles
  [-0.66, 0.66].forEach(z => {
    const y = 2.34, x0 = -4.95, x1 = 1.0;
    const b = add(cyl(0.46, 0.46, x1 - x0, 16), missileM, (x0 + x1)/2, y, z, L); b.rotation.z = Math.PI/2;
    const pts = []; for(let i=0;i<=8;i++){ const t = i/8; pts.push(new THREE.Vector2(0.46*Math.sqrt(1 - t*t*0.98), t*1.25)); }
    const nose = add(new THREE.LatheGeometry(pts, 16), missileN, x1, y, z, L); nose.rotation.z = -Math.PI/2;
    add(cyl(0.465, 0.465, 0.04, 16), seam, x1 - 0.6, y, z, L).rotation.z = Math.PI/2;                // section joints
    add(cyl(0.465, 0.465, 0.04, 16), seam, x1 - 2.4, y, z, L).rotation.z = Math.PI/2;
    add(box(0.3, 0.06, 0.05, 0.01), seam, x1 - 0.2, y + 0.42, z, L);                                   // umbilical fairing
    [-4.2, -2.0, 0.3].forEach(cx => add(box(0.22, 0.3, 0.7, 0.03), steel, cx, DECK1 + 0.22, z, L));    // cradles
  });

  // roof halves split into 4 segments per side; right front segment raised to show the missile nose
  const segs = [HX0 + 0.14, -3.45, -1.45, 0.45, HX1 - 0.35];
  [-1, 1].forEach(sd => {
    for(let i=0;i<4;i++){
      const x0 = segs[i] + 0.015, x1 = segs[i+1] - 0.015;
      const open = sd < 0 && i === 3;
      let P = L;
      if(open){
        P = group(0, WY1, sd*BW, L);
        P.rotation.x = sd*1.25;
        P = group(0, -WY1, -sd*BW, P);
      }
      xsec(roofHalf(sd), x0, x1, sd > 0 ? CAMO : CAMO2, P, 0.03);
      // stiffener ribs on the outer slope
      add(box(0.06, 0.08, 0.36, 0.01), greenD, x0 + 0.12, 3.18, sd*1.12, P).rotation.x = sd*0.38;
      add(box(0.06, 0.08, 0.36, 0.01), greenD, x1 - 0.12, 3.18, sd*1.12, P).rotation.x = sd*0.38;
      // lift handles and latches
      add(box(0.3, 0.05, 0.05, 0.01), steel, (x0 + x1)/2, 3.31, sd*0.45, P);
      add(box(0.12, 0.06, 0.1, 0.01), dark, (x0 + x1)/2, 3.31, sd*0.06, P);
      // hinge knuckles along the outer edge (shared with the wall)
      [x0 + 0.25, x1 - 0.25].forEach(hx => {
        const k = add(cyl(0.06, 0.06, 0.26, 8), steel, hx, WY1, sd*(BW + 0.02), L); k.rotation.z = Math.PI/2;
        add(box(0.22, 0.16, 0.04, 0.01), dark, hx, WY1 - 0.06, sd*(BW + 0.02), L);
      });
      if(open){
        // opening actuators on the outside of the wall, up to the raised panel
        [x0 + 0.3, x1 - 0.3].forEach(ax => {
          const st = add(cyl(0.045, 0.045, 0.95, 8), M(0x8d8f86, {roughness:0.4, metalness:0.4}), ax, 2.655, sd*1.62, L);
          st.rotation.x = sd*0.217;
          add(cyl(0.07, 0.07, 0.4, 8), green, ax, 2.38, sd*1.56, L).rotation.x = sd*0.217;
          add(box(0.14, 0.16, 0.14, 0.01), dark, ax, 2.2, sd*1.5, L);
          add(box(0.14, 0.12, 0.12, 0.01), dark, ax, 3.1, sd*1.68, L);
        });
      }
    }
    // ridge seam cap
  });
  add(box(segs[4] - segs[0], 0.04, 0.08, 0.01), seam, (segs[0] + segs[4])/2, 3.31, -0.02, L);
  // side walls: panel seams, bolts, team stripe band (segmented per roof section), wall stowage
  [-1, 1].forEach(sd => {
    const z = sd*(BW + 0.005);
    for(let i=0;i<4;i++){
      const x0 = segs[i], x1 = segs[i+1], xm = (x0 + x1)/2, w = x1 - x0;
      add(box(0.03, 0.66, 0.02, 0.005), seam, x1, 2.17, z);
      add(box(w - 0.16, 0.17, 0.03, 0.005), team, xm, 2.3, sd*(BW + 0.014));                            // team stripe
      add(box(w - 0.3, 0.03, 0.02, 0.005), seam, xm, 1.96, z);                                          // groove
      [x0 + 0.15, x1 - 0.15].forEach(bx => add(box(0.06, 0.06, 0.035, 0.005), seam, bx, 2.48, sd*(BW + 0.015)));
    }
    // front step rungs on the wall
    for(let i=0;i<2;i++) add(box(0.36, 0.04, 0.08, 0.01), steel, 1.85, 2.0 + i*0.3, sd*(BW + 0.05));
    // fire extinguisher & tool rack
    add(cyl(0.08, 0.08, 0.42, 8), red, -5.0, 2.15, sd*(BW + 0.09));
    add(box(0.2, 0.05, 0.12, 0.01), steel, -5.0, 2.32, sd*(BW + 0.05));
    add(box(0.2, 0.05, 0.12, 0.01), steel, -5.0, 1.98, sd*(BW + 0.05));
  });
  // left wall: crowbar + shovel (clamped)
  rotZ(add(cyl(0.025, 0.025, 1.6, 5), M(0x4a3a28), -2.5, 2.0, -(BW + 0.05)), Math.PI/2);
  add(box(0.3, 0.2, 0.03, 0.01), steel, -1.55, 2.0, -(BW + 0.05));
  rotZ(add(cyl(0.025, 0.025, 1.4, 5), steel, -2.4, 2.12, -(BW + 0.05)), Math.PI/2);
  [-3.0, -1.9].forEach(x => add(box(0.06, 0.28, 0.06, 0.01), dark, x, 2.06, -(BW + 0.04)));
  // right wall: tow cable coil
  add(new THREE.TorusGeometry(0.2, 0.035, 5, 12), M(0x4a4a44), -2.6, 2.1, BW + 0.05);
  add(box(0.06, 0.12, 0.06, 0.01), dark, -2.6, 2.32, BW + 0.04);
  // roof antennas and GLONASS dome on the cover front
  add(cyl(0.12, 0.14, 0.08, 8), dark, 1.5, 3.25, 0.5, L);
  add(new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI*2, 0, Math.PI/2), white, 1.5, 3.29, 0.5, L);
  // rear bulkhead details: access door, hinges, lights
  add(box(0.04, 0.55, 0.9, 0.01), seam, HX0 - 0.01, 2.2, 0.55, L);
  add(box(0.05, 0.5, 0.84, 0.01), green, HX0 - 0.03, 2.2, 0.55, L);
  add(box(0.06, 0.05, 0.2, 0.01), steel, HX0 - 0.06, 2.2, 0.25, L);
  [-1, 1].forEach(sd => add(box(0.05, 0.1, 0.16, 0.01), red, HX0 - 0.03, 2.48, sd*1.25, L));
  add(box(0.04, 0.3, 0.4, 0.005), white, HX0 - 0.03, 2.2, -0.75, L);
  add(box(0.045, 0.14, 0.24, 0.005), team, HX0 - 0.035, 2.2, -0.75, L);
}});
