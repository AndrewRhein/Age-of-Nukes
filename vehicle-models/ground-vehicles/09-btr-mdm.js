registerVehicle({ id:'btr-mdm', nation:'Russia', name:'BTR-MDM Rakushka', role:'Airborne armoured personnel carrier', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  // Axes: +X front, +Y up, +Z right. Units ~ metres.
  const hullP = paint(0x4a5636);          // slightly bluish dark Russian green
  const seam  = M(0x2f3624);              // engraved lines / shadowed recesses
  const wheelP = paint(0x434e31);
  const metal = M(0x4b4d48, {roughness:0.75});
  const cable = M(0x3e3d37);
  const team = mats.team, steel = mats.steel, rubber = mats.rubber;

  const ROOF = 1.78;                      // roof surface (profile top 1.75 + bevel)
  const HZ = 1.45;                        // upper hull half-width
  const GX0 = 1.75, GX1 = 3.05, GY0 = 1.75, GY1 = 1.08;   // upper glacis line
  const gs = (GY0-GY1)/(GX1-GX0), gang = Math.atan(gs);
  const gy = x => GY0 - (x-GX0)*gs + 0.03; // glacis surface height
  const onGlacis = (x, z) => { const g = group(x, gy(x), z); g.rotation.z = -gang; return g; };

  // ================= HULL =================
  // lower hull between the tracks (wedge nose)
  extrude([[-2.95,0.44],[2.3,0.44],[3.0,0.98],[-2.95,0.98]], 2.1, hullP, 0, undefined, 0.04);
  // upper hull: full-width box over the tracks, short sloped glacis, big flat roof
  extrude([[-3.0,0.95],[3.0,0.95],[GX1,GY1],[GX0,GY0],[-3.0,GY0]], HZ*2, hullP, 0, undefined, 0.03);
  // belly plate seam on the lower glacis
  { const l = add(box(0.04,0.03,2.0), seam, 2.62, 0.68, 0); l.rotation.z = -0.65; }

  // thin fenders along the hull sides and front mudflaps
  [-1, 1].forEach(sd => {
    add(box(5.9, 0.04, 0.12, 0.015), hullP, 0.0, 0.96, sd*(HZ+0.05));
    const mf = add(box(0.05, 0.3, 0.38), rubber, 2.98, 0.82, sd*1.25); mf.rotation.z = -0.35;
    add(box(0.05, 0.32, 0.38), rubber, -3.0, 0.8, sd*1.25);
  });

  // ---- side panels: grooves, team stripes, bolts, tow cables, tools, lashing rings ----
  [-1, 1].forEach(sd => {
    const z = sd*HZ;
    // horizontal weld seam
    add(box(5.6, 0.025, 0.02), seam, -0.15, 1.42, z + sd*0.008);
    // segmented team stripe (4 panels)
    [-2.15, -0.95, 0.25, 1.45].forEach((x, i) => {
      add(box(1.08, 0.17, 0.025), team, x, 1.18, z + sd*0.012);
    });
    // tow cable with end eyes and clamps
    const c = add(cyl(0.032, 0.032, 3.9, 6), cable, -0.6, 1.56, z + sd*0.04); c.rotation.z = Math.PI/2;
    [-2.55, 1.35].forEach(x => {
      const e = add(new THREE.TorusGeometry(0.06, 0.02, 4, 8), cable, x + Math.sign(x)*0.07, 1.56, z + sd*0.04);
    });
    [-1.6, 0.4].forEach(x => add(box(0.08, 0.1, 0.06), steel, x, 1.56, z + sd*0.03));
    // side lashing / parachute rings at hull corners
    [-2.85, 2.6].forEach(x => {
      add(box(0.12, 0.07, 0.04), steel, x, 1.62, z + sd*0.02);
      const r = add(new THREE.TorusGeometry(0.06, 0.016, 4, 8), steel, x, 1.54, z + sd*0.04);
    });
  });
  // left side: exhaust louvre near the rear
  add(box(0.5, 0.22, 0.08), seam, -2.25, 1.27, -HZ - 0.03);
  for(let i=0;i<3;i++) add(box(0.46, 0.035, 0.06), steel, -2.25, 1.2 + i*0.07, -HZ - 0.06);
  // right side: pioneer tools (shovel + crowbar) in brackets
  add(box(0.8, 0.06, 0.04), M(0x6b5536), -1.4, 1.03 + 0.25, HZ + 0.03).rotation.z = 0;
  add(box(0.22, 0.14, 0.04), metal, -0.92, 1.28, HZ + 0.035);
  add(cyl(0.02, 0.02, 1.2, 5), steel, 0.75, 1.3, HZ + 0.04).rotation.z = Math.PI/2;
  [-1.6, -1.2, 0.35, 1.15].forEach(x => add(box(0.05, 0.1, 0.05), steel, x, 1.3, HZ + 0.025));

  // ================= GLACIS / FRONT =================
  // weld seam where glacis meets roof
  add(box(0.04, 0.02, HZ*2 - 0.1), seam, GX0 + 0.02, ROOF, 0).rotation.z = -gang/2;
  // folded trim vane lying on the glacis, hinged at the nose
  {
    const g = onGlacis(2.55, 0);
    add(box(0.82, 0.05, 1.7), hullP, 0, 0.04, 0, g);
    [-0.6, 0, 0.6].forEach(z => add(box(0.76, 0.05, 0.05), hullP, 0, 0.09, z, g));     // stiffening ribs
    add(box(0.05, 0.05, 1.5), seam, -0.3, 0.075, 0, g);
    [-0.65, 0.65].forEach(z => { const h = add(cyl(0.045, 0.045, 0.22, 6), steel, 0.43, 0.03, z, g); h.rotation.x = Math.PI/2; });
    // hydraulic ram that raises the vane
    [-0.85, 0.85].forEach(z => { const r = add(cyl(0.03, 0.03, 0.55, 6), steel, 0.05, 0.05, z, g); r.rotation.z = Math.PI/2; });
  }
  // ball-mounted PKTM machine guns in the front corners
  [-1, 1].forEach(sd => {
    const g = onGlacis(2.25, sd*1.0);
    add(cyl(0.22, 0.26, 0.08, 10), seam, 0, 0.02, 0, g);                    // collar
    const ball = add(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI*2, 0, Math.PI/2), hullP, 0, 0.04, 0, g);
    const mg = group(0.05, 0.12, 0, g); mg.rotation.z = gang + 0.03;          // gun level with the ground
    add(cyl(0.065, 0.065, 0.18, 8), steel, 0.12, 0, 0, mg).rotation.z = Math.PI/2;   // armoured sleeve
    add(cyl(0.022, 0.022, 0.55, 6), mats.dark, 0.45, 0, 0, mg).rotation.z = Math.PI/2; // barrel
    add(cyl(0.032, 0.032, 0.07, 6), mats.dark, 0.72, 0, 0, mg).rotation.z = Math.PI/2; // flash hider
  });
  // headlights in cage guards on the glacis edges
  [-1, 1].forEach(sd => {
    const g = onGlacis(2.0, sd*1.3);
    add(box(0.22, 0.1, 0.22), hullP, 0, 0.05, 0, g);
    const L = add(box(0.06, 0.13, 0.14), mats.lamp, 0.1, 0.14, 0, g); L.rotation.z = gang;
    add(box(0.1, 0.12, 0.13), seam, 0.02, 0.15, 0, g).rotation.z = gang;
    add(box(0.04, 0.22, 0.03), steel, 0.17, 0.15, -0.11, g);
    add(box(0.04, 0.22, 0.03), steel, 0.17, 0.15, 0.11, g);
    add(box(0.04, 0.03, 0.25), steel, 0.17, 0.26, 0, g);
  });
  // convoy / blackout light centre front
  { const g = onGlacis(2.92, 0.0); add(box(0.08, 0.08, 0.16), seam, 0, 0.04, 0, g); add(box(0.03, 0.05, 0.12), mats.lamp, 0.05, 0.05, 0, g); }
  // tow hooks on the nose
  [-0.7, 0.7].forEach(z => {
    add(box(0.16, 0.14, 0.16), steel, 3.04, 0.98, z);
    add(new THREE.TorusGeometry(0.07, 0.025, 4, 8), steel, 3.12, 0.9, z).rotation.y = Math.PI/2;
  });
  // spare track links stowed on the glacis
  { const g = onGlacis(2.0, -0.55); for(let i=0;i<2;i++) add(box(0.14, 0.05, 0.36), mats.track, -0.12 + i*0.18, 0.025, 0, g); }
  { const g = onGlacis(2.0, 0.55); add(box(0.3, 0.04, 0.12), steel, 0, 0.02, 0, g); }  // grab bar

  // ================= ROOF: CREW STATIONS =================
  // driver (centre) — hatch, three periscopes on a raised sill
  add(box(0.6, 0.06, 0.62), hullP, 1.38, ROOF + 0.03, 0);
  add(cyl(0.27, 0.28, 0.07, 10), hullP, 1.32, ROOF + 0.09, 0);
  add(box(0.08, 0.04, 0.2), steel, 1.32, ROOF + 0.14, 0);                   // hatch handle
  [-0.17, 0, 0.17].forEach((z, i) => {
    const p = add(box(0.1, 0.1, 0.12), mats.glass, 1.66, ROOF + 0.08, z); p.rotation.y = -z*0.8;
    add(box(0.12, 0.03, 0.14), seam, 1.66, ROOF + 0.14, z).rotation.y = -z*0.8;
  });
  // two flanking machine-gunner positions
  [-1, 1].forEach(sd => {
    const z = sd*0.88;
    add(cyl(0.26, 0.28, 0.06, 10), hullP, 1.2, ROOF + 0.03, z);
    add(cyl(0.22, 0.22, 0.06, 10), hullP, 1.2, ROOF + 0.09, z);
    add(cyl(0.1, 0.1, 0.03, 8), seam, 1.2, ROOF + 0.13, z);
    // forward periscopes
    [-0.12, 0.12].forEach(dz => add(box(0.1, 0.1, 0.11), mats.glass, 1.55, ROOF + 0.05, z + dz));
    add(box(0.12, 0.03, 0.36), seam, 1.55, ROOF + 0.11, z);
    // hinge
    add(cyl(0.035, 0.035, 0.3, 6), steel, 0.93, ROOF + 0.04, z).rotation.x = Math.PI/2;
  });
  // team-colour band around the front crew section (roof edges + front edge)
  [-1, 1].forEach(sd => {
    add(box(1.7, 0.03, 0.16), team, 0.95, ROOF + 0.005, sd*(HZ - 0.1));
    add(box(1.7, 0.16, 0.025), team, 0.95, ROOF - 0.12, sd*(HZ + 0.012));       // wraps down the side
  });
  { const b = add(box(0.16, 0.03, HZ*2 - 0.36), team, GX0 - 0.1, ROOF + 0.005, 0); }
  // tactical number plate on the glacis
  { const g = onGlacis(1.9, 0.0); add(box(0.2, 0.02, 0.36), M(0xe8e4d6), 0, 0.012, 0, g); }

  // smoke grenade launchers (902V, 3 tubes) on the front roof corners
  [-1, 1].forEach(sd => {
    const g = group(1.62, ROOF, sd*1.27); g.rotation.y = sd*-0.45;
    add(box(0.32, 0.08, 0.34), hullP, 0, 0.04, 0, g);
    add(box(0.08, 0.2, 0.3), hullP, -0.1, 0.16, 0, g);
    for(let i=0;i<3;i++){ const t = add(cyl(0.045, 0.045, 0.26, 8), steel, 0.04, 0.17, -0.1 + i*0.1, g); t.rotation.z = -1.0; }
  });

  // ================= ROOF: TROOP COMPARTMENT =================
  // roof panel seams
  [0.75, -1.55].forEach(x => add(box(0.03, 0.02, HZ*2 - 0.3), seam, x, ROOF, 0));
  add(box(2.2, 0.02, 0.03), seam, -0.4, ROOF, 0);
  // four rectangular troop hatches with hinges and periscopes
  [[0.15,-1],[0.15,1],[-0.9,-1],[-0.9,1]].forEach(([x, sd]) => {
    const z = sd*0.55;
    add(box(0.72, 0.05, 0.56), hullP, x, ROOF + 0.025, z);
    add(box(0.6, 0.03, 0.44), hullP, x, ROOF + 0.06, z);
    add(box(0.2, 0.03, 0.04), steel, x, ROOF + 0.09, z - sd*0.12);              // handle
    [-0.2, 0.2].forEach(dx => add(cyl(0.03, 0.03, 0.12, 6), steel, x + dx, ROOF + 0.04, z + sd*0.3).rotation.x = Math.PI/2);
    add(box(0.12, 0.09, 0.1), mats.glass, x + 0.42, ROOF + 0.045, z);           // periscope ahead of each hatch
  });
  // long stowage boxes along the roof edges with latches
  [-1, 1].forEach(sd => {
    const z = sd*1.2;
    add(box(1.9, 0.26, 0.4), hullP, -0.45, ROOF + 0.13, z);
    add(box(1.8, 0.03, 0.42), seam, -0.45, ROOF + 0.2, z);
    [-1.1, -0.45, 0.2].forEach(x => add(box(0.06, 0.08, 0.03), steel, x, ROOF + 0.16, z + sd*0.21));
    // jerrycan beside the box
    add(box(0.32, 0.36, 0.16), mats.olive, 0.82, ROOF + 0.18, sd*1.3);
    add(box(0.06, 0.06, 0.06), steel, 0.82, ROOF + 0.39, sd*1.3);
  });
  // tarp roll strapped across the roof ahead of the rear hump
  {
    const r = add(cyl(0.13, 0.13, 1.2, 8), mats.canvas, -1.72, ROOF + 0.13, 0); r.rotation.x = Math.PI/2;
    [-0.4, 0.4].forEach(z => {
      const s = add(new THREE.TorusGeometry(0.14, 0.018, 4, 10), M(0x2c2a22), -1.72, ROOF + 0.13, z);
    });
    [-0.4, 0.4].forEach(z => add(box(0.32, 0.03, 0.05), M(0x2c2a22), -1.72, ROOF + 0.01, z));
  }
  // grab handles and fuel filler caps
  [[-0.35,-0.2],[-0.35,0.2],[0.6,-0.55],[0.6,0.55]].forEach(([x,z]) => add(box(0.26, 0.04, 0.04), steel, x, ROOF + 0.03, z));
  [[-2.75,-0.9],[-2.75,0.9]].forEach(([x,z]) => add(cyl(0.09, 0.09, 0.05, 8), mats.brass, x, ROOF + 0.025, z));
  // roof corner lashing / parachute rings
  [[2.0,-1.3],[2.0,1.3],[-2.9,-1.3],[-2.9,1.3]].forEach(([x,z]) => {
    add(box(0.1, 0.05, 0.1), steel, x, ROOF + 0.025, z);
    const r = add(new THREE.TorusGeometry(0.07, 0.018, 4, 8), steel, x, ROOF + 0.07, z); r.rotation.y = Math.PI/2;
  });

  // ================= REAR: ENGINE DECK + TROOP EXIT HUMP =================
  // raised armoured hump over the rear exit passage
  frustum(
    [[-3.0,-0.62],[-3.0,0.62],[-1.9,0.62],[-1.9,-0.62]],
    [[-3.0,-0.54],[-3.0,0.54],[-2.05,0.54],[-2.05,-0.54]],
    ROOF - 0.02, ROOF + 0.27, hullP);
  // roof hatch on the hump (opens with the rear door)
  add(box(0.8, 0.04, 0.9), hullP, -2.55, ROOF + 0.29, 0);
  add(box(0.03, 0.03, 0.9), seam, -2.18, ROOF + 0.315, 0);
  [-0.3, 0.3].forEach(z => add(cyl(0.035, 0.035, 0.2, 6), steel, -2.15, ROOF + 0.29, z).rotation.x = Math.PI/2);
  add(box(0.12, 0.08, 0.14), mats.glass, -2.1, ROOF + 0.22, 0.0);                 // rear-facing periscope
  // large rear door
  add(box(0.06, 0.95, 1.0), hullP, -3.03, ROOF - 0.33, 0);
  add(box(0.02, 0.85, 0.9), seam, -3.06, ROOF - 0.33, 0);
  add(box(0.04, 0.78, 0.82), hullP, -3.07, ROOF - 0.33, 0);
  [-0.45, 0.45].forEach(z => add(cyl(0.04, 0.04, 0.2, 6), steel, -3.06, ROOF - 0.1 + (z>0?0:-0.4), 0.52*Math.sign(z)));
  add(box(0.05, 0.05, 0.3), steel, -3.11, ROOF - 0.42, -0.25);                    // door handle
  add(box(0.05, 0.12, 0.18), mats.glass, -3.1, ROOF - 0.12, 0.15);                // vision block
  // engine deck grilles either side of the hump
  [-1, 1].forEach(sd => {
    add(box(0.9, 0.03, 0.62), mats.dark, -2.48, ROOF + 0.005, sd*1.0);
    for(let i=0;i<5;i++) add(box(0.06, 0.04, 0.58), steel, -2.84 + i*0.18, ROOF + 0.025, sd*1.0);
  });
  // antennas on armoured bases at the rear corners
  [-1, 1].forEach(sd => {
    add(cyl(0.07, 0.09, 0.12, 8), steel, -1.82, ROOF + 0.06, sd*1.28);
    add(cyl(0.012, 0.016, 2.0, 4), M(0x111111), -1.82, ROOF + 1.1, sd*1.28);
  });
  // rear plate: water-jet outlets with flaps, tail lights, convoy light, tow hooks, jerrycans
  [-1, 1].forEach(sd => {
    const d = add(cyl(0.2, 0.2, 0.14, 12), seam, -3.06, 0.72, sd*0.75); d.rotation.z = Math.PI/2;
    const i = add(cyl(0.15, 0.15, 0.04, 12), mats.dark, -3.13, 0.72, sd*0.75); i.rotation.z = Math.PI/2;
    const f = add(box(0.04, 0.36, 0.42), hullP, -3.16, 0.8, sd*0.75); f.rotation.z = -0.3;    // half-open flap
    add(cyl(0.03, 0.03, 0.4, 6), steel, -3.1, 0.97, sd*0.75).rotation.x = Math.PI/2;           // flap hinge
    add(box(0.05, 0.1, 0.16), mats.red, -3.03, 1.55, sd*1.25);
    add(box(0.07, 0.16, 0.22), seam, -3.01, 1.55, sd*1.25);
    add(box(0.16, 0.14, 0.16), steel, -3.02, 0.5, sd*0.35);
    add(new THREE.TorusGeometry(0.06, 0.022, 4, 8), steel, -3.1, 0.42, sd*0.35).rotation.y = Math.PI/2;
    add(box(0.16, 0.38, 0.3), mats.olive, -3.1, 1.25, sd*1.05);
    add(box(0.06, 0.4, 0.04), steel, -3.04, 1.25, sd*1.22);
  });
  add(box(0.05, 0.06, 0.14), mats.lamp, -3.06, 1.68, -0.75);

  // ================= RUNNING GEAR =================
  const TZ = 1.24, TW = 0.38;
  const IDX = 2.6, SPX = -2.62, WY = 0.32, WR = 0.3;
  function trackSide(sd){
    const z = sd*TZ;
    // track belt as a ring (outer outline with inner hole)
    const o = new THREE.Shape();
    o.moveTo(-2.35, 0); o.lineTo(2.25, 0);
    o.absarc(IDX, 0.52, 0.36, -Math.PI*0.72 + Math.PI*0.0 - 0.2, Math.PI/2, false);
    o.lineTo(SPX, 0.88);
    o.absarc(SPX, 0.52, 0.36, Math.PI/2, Math.PI*1.7, false);
    o.closePath();
    const h = new THREE.Path();
    h.moveTo(-2.3, 0.07); h.lineTo(2.22, 0.07);
    h.absarc(IDX, 0.52, 0.29, -Math.PI*0.72 - 0.2, Math.PI/2, false);
    h.lineTo(SPX, 0.81);
    h.absarc(SPX, 0.52, 0.29, Math.PI/2, Math.PI*1.7, false);
    h.closePath();
    o.holes.push(h);
    const g = new THREE.ExtrudeGeometry(o, {depth:TW, bevelEnabled:false, curveSegments:6});
    g.translate(0, 0, -TW/2);
    add(g, mats.track, 0, 0, z);
    // grousers on the ground run
    for(let i=0;i<15;i++) add(box(0.12, 0.04, TW + 0.02, 0.01), mats.pad, -2.2 + i*0.315, 0.015, z);
    // six road wheels on trailing arms (hydropneumatic suspension)
    for(let i=0;i<6;i++){
      const x = -1.95 + i*0.78;
      const t = add(cyl(WR, WR, 0.28, 12), rubber, x, WY, z); t.rotation.x = Math.PI/2;
      const d = add(cyl(WR-0.06, WR-0.06, 0.04, 12), wheelP, x, WY, z + sd*0.14); d.rotation.x = Math.PI/2;
      const hb = add(cyl(0.08, 0.09, 0.05, 8), steel, x, WY, z + sd*0.17); hb.rotation.x = Math.PI/2;
    }
    // return rollers
    [-1.6, -0.4, 0.8, 1.9].forEach(x => {
      const r = add(cyl(0.08, 0.08, 0.16, 8), wheelP, x, 0.73, z); r.rotation.x = Math.PI/2;
    });
    // drive sprocket (rear) and idler (front)
    const sp = add(cyl(0.3, 0.3, 0.2, 12), steel, SPX, 0.52, z); sp.rotation.x = Math.PI/2;
    const st = add(cyl(0.34, 0.34, 0.06, 12), mats.dark, SPX, 0.52, z + sd*0.06); st.rotation.x = Math.PI/2; st.rotation.y = Math.PI/12;
    const sh = add(cyl(0.12, 0.12, 0.08, 8), wheelP, SPX, 0.52, z + sd*0.13); sh.rotation.x = Math.PI/2;
    const id = add(cyl(0.27, 0.27, 0.26, 12), wheelP, IDX, 0.52, z); id.rotation.x = Math.PI/2;
    const ih = add(cyl(0.09, 0.09, 0.06, 8), steel, IDX, 0.52, z + sd*0.15); ih.rotation.x = Math.PI/2;
    add(box(0.3, 0.12, 0.12), metal, IDX - 0.14, 0.6, sd*1.06);                  // idler tensioner arm
  }
  trackSide(-1); trackSide(1);
}});
