// T-90M Proryv — main battle tank. Built from scratch for the RTS roster.
// Axes: +X front, +Y up, +Z right. Units ≈ metres.
registerVehicle({ id:'t90m', nation:'Russia', name:'T-90M Proryv', role:'Main battle tank — 125 mm smoothbore, Relikt ERA, remote 12.7 mm station', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;

  // ---------- materials ----------
  const G   = paint(0x525d36);          // Russian green
  const GD  = paint(0x434c2c);          // darker green (ERA covers, seams on raised parts)
  const SEAM = M(0x2f3520);              // engraved lines / bolt heads
  const ERA = paint(0x4c5733);          // ERA block lids
  const RUB = mats.rubber, ST = mats.steel, DK = mats.dark, GL = mats.glass, TEAM = mats.team;
  const WHEEL = paint(0x4a5430), HUB = M(0x2e3322);
  const CABLE = M(0x47463f, {roughness:0.6});
  const WOOD = M(0x6a5236);
  const CANV = paint(0x5f5b3d);

  const HALF = Math.PI/2;
  const rx = (m, a) => { m.rotation.x = a; return m; };
  const rz = (m, a) => { m.rotation.z = a; return m; };
  const ry = (m, a) => { m.rotation.y = a; return m; };

  // =====================================================================
  // HULL
  // =====================================================================
  // lower hull tub between the tracks
  extrude([[-3.38,0.5],[2.98,0.5],[3.42,0.95],[3.42,1.05],[-3.45,1.05],[-3.45,0.78]], 2.3, G, 0);
  // upper hull with the long glacis (full width over the tracks)
  extrude([[-3.45,1.0],[3.3,1.0],[3.46,0.94],[1.95,1.5],[-3.42,1.5],[-3.47,1.4]], 3.3, G, 0);
  // fender ledges that carry the skirts
  // (top edge follows the glacis line at the front)
  const ledgeBot = x => x <= 2.17 ? 1.42 : 1.42 - (x-2.17)*0.366;
  [-1, 1].forEach(sd => extrude([[-3.42,1.42],[2.17,1.42],[3.38,0.977],[3.46,0.94],[1.95,1.5],[-3.42,1.5]], 0.16, G, sd*1.7, undefined, 0.02));

  // lower front plate: self-entrenching dozer blade
  const blade = add(box(0.12, 0.4, 2.5, 0.03), GD, 3.28, 0.68, 0); blade.rotation.z = 0.78;
  for(let i=-2;i<=2;i++) rz(add(box(0.05,0.36,0.06,0.01), SEAM, 3.33, 0.7, i*0.48), 0.78);
  // tow hooks under the nose
  [-0.85, 0.85].forEach(z => {
    add(box(0.26,0.14,0.18), ST, 3.4, 0.98, z);
    rz(add(new THREE.TorusGeometry(0.07,0.025,5,8), ST, 3.52, 0.98, z), 0);
  });

  // ---------- glacis: Relikt ERA in wedge rows ----------
  const slope = Math.atan2(0.56, 1.51);
  const GLc = group(1.95, 1.5, 0); GLc.rotation.z = -slope;   // local +x runs down the slope, +y is the plate normal
  // base plate over the glacis (ERA sits on it)
  add(box(1.5, 0.04, 3.1, 0.015), GD, 0.82, 0.02, 0, GLc);
  const glRows = [0.2, 0.68, 1.16];
  const glCols = [-1.32,-0.88,-0.44, 0.44, 0.88, 1.32];
  glRows.forEach((u, r) => {
    glCols.forEach(z => {
      // wedge-shaped Relikt container: thicker at its upper edge
      extrude([[u-0.22,0.03],[u+0.22,0.03],[u+0.22,0.08],[u-0.22,0.17]], 0.4, ERA, z, GLc, 0.015);
    });
    // centre column (narrower), skipped on the top row where the driver's periscopes are
    if(r > 0) extrude([[u-0.22,0.03],[u+0.22,0.03],[u+0.22,0.08],[u-0.22,0.17]], 0.4, ERA, 0, GLc, 0.015);
  });
  // driver's periscope block at the top centre of the glacis
  add(box(0.34,0.14,0.5), GD, 0.16, 0.09, 0, GLc);
  add(box(0.05,0.08,0.38), GL, 0.33, 0.1, 0, GLc);
  add(box(0.14,0.1,0.18), GD, 0.06, 0.18, 0, GLc);
  // headlights on the glacis corners with wire guards
  [-1, 1].forEach(sd => {
    const z = sd*1.38;
    add(box(0.2,0.1,0.26), DK, 1.38, 0.08, z, GLc);
    const l1 = rz(add(cyl(0.07,0.07,0.1,8), mats.lamp, 1.45, 0.15, z-0.05*sd, GLc), HALF);
    const l2 = rz(add(cyl(0.045,0.045,0.08,8), mats.red, 1.44, 0.15, z+0.07*sd, GLc), HALF); l2.material = M(0xd9a43a);
    // guard: two bent bars over the lights
    [-0.11, 0.11].forEach(dz => {
      add(box(0.04,0.2,0.03,0.01), ST, 1.53, 0.12, z+dz, GLc);
      add(box(0.24,0.03,0.03,0.01), ST, 1.43, 0.22, z+dz, GLc);
    });
  });

  // ---------- hull roof ----------
  // driver's hatch just behind the glacis
  add(cyl(0.32,0.34,0.08,10), GD, 1.62, 1.54, 0);
  add(cyl(0.24,0.24,0.05,10), G, 1.62, 1.6, 0);
  add(box(0.16,0.05,0.06), ST, 1.62, 1.64, 0.12);
  // engine deck (rear): raised louvred grilles
  add(box(1.0, 0.06, 2.4), GD, -2.8, 1.53, 0);
  for(let i=0;i<7;i++) add(box(0.06,0.05,2.3,0.01), SEAM, -3.22 + i*0.14, 1.58, 0);
  add(box(0.7, 0.05, 1.0), GD, -1.95, 1.53, -0.7);
  add(box(0.7, 0.05, 1.0), GD, -1.95, 1.53, 0.7);
  for(let i=0;i<4;i++){ add(box(0.6,0.03,0.04,0.01), SEAM, -1.95, 1.565, -1.1+i*0.25); add(box(0.6,0.03,0.04,0.01), SEAM, -1.95, 1.565, 0.35+i*0.25); }
  // deck access hatches with handles
  [[-1.25,-0.85],[-1.25,0.85]].forEach(([x,z]) => {
    add(box(0.5,0.04,0.6), G, x, 1.52, z);
    add(box(0.05,0.05,0.22,0.01), ST, x+0.18, 1.56, z);
  });
  // fuel filler caps
  [[-0.95,1.4],[-2.3,-1.42],[0.9,1.35]].forEach(([x,z]) => add(cyl(0.08,0.09,0.05,8), mats.brass, x, 1.525, z));

  // ---------- exhaust louvre on the left side ----------
  add(box(0.55,0.22,0.08), DK, -2.05, 1.3, -1.67);
  for(let i=0;i<3;i++) add(box(0.5,0.03,0.04,0.01), ST, -2.05, 1.22+i*0.08, -1.72);

  // ---------- fender stowage ----------
  // right fender: external fuel tanks / boxes (T-72 family style), left: tool boxes
  [-1, 1].forEach(sd => {
    const z = sd*1.41;
    const xs = sd > 0 ? [0.55, -0.3, -1.15] : [0.6, -0.25, -1.4];
    xs.forEach((x,i) => {
      const L = (sd<0 && i===2) ? 0.95 : 0.78;
      add(box(L, 0.24, 0.3), sd>0 ? G : GD, x, 1.62, z);
      add(box(L-0.1, 0.03, 0.02,0.01), SEAM, x, 1.66, z+sd*0.15);
      add(box(0.04, 0.26, 0.34,0.01), ST, x - L/2 + 0.12, 1.62, z);       // straps
      add(box(0.04, 0.26, 0.34,0.01), ST, x + L/2 - 0.12, 1.62, z);
    });
  });
  // tow cables coiled along the fenders, outboard of the boxes
  [-1, 1].forEach(sd => {
    [1.555, 1.6].forEach((y,k) => rz(add(cyl(0.032,0.032,3.4,5), CABLE, -1.0 - k*0.15, y, sd*(1.6 + k*0.02)), HALF));
    // eyes at the cable ends + clamps
    [-2.75, 0.85].forEach(x => rx(add(new THREE.TorusGeometry(0.07,0.022,4,8), ST, x, 1.53, sd*1.62), HALF));
    [-1.6, -0.2].forEach(x => add(box(0.06,0.08,0.1,0.01), ST, x, 1.54, sd*1.62));
  });

  // ---------- rear: fuel drums, log, snorkel ----------
  // rear plate details: tail lights, tow hooks, plate seam
  add(box(0.04, 0.03, 3.0,0.01), SEAM, -3.46, 1.32, 0);
  [-1.45, 1.45].forEach(z => { add(box(0.08,0.12,0.18), DK, -3.47, 1.4, z); add(box(0.03,0.07,0.12), mats.red, -3.52, 1.4, z); });
  [-0.9, 0.9].forEach(z => { add(box(0.22,0.14,0.18), ST, -3.48, 0.85, z); rz(add(new THREE.TorusGeometry(0.07,0.025,5,8), ST, -3.6, 0.85, z), 0); });
  // two 200 l drums lying across the rear plate on cradles
  [-0.78, 0.78].forEach(z => {
    const dr = rx(add(cyl(0.29,0.29,0.86,12), G, -3.77, 1.12, z), HALF);
    [-0.25, 0.25].forEach(dz => rx(add(cyl(0.3,0.3,0.05,12), GD, -3.77, 1.12, z+dz), HALF));   // rolling hoops
    rx(add(cyl(0.05,0.05,0.04,6), mats.brass, -3.77, 1.2, z + Math.sign(z)*0.45), HALF);         // bung
    // cradle: shelf + two arms bolted to the rear plate
    add(box(0.42, 0.05, 0.8), ST, -3.68, 0.83, z);
    [-0.3, 0.3].forEach(dz => add(box(0.36, 0.1, 0.05,0.01), ST, -3.62, 0.86, z+dz));
    // retaining straps over the drum
    [-0.3, 0.3].forEach(dz => { const s = add(box(0.62,0.04,0.05,0.01), ST, -3.75, 1.38, z+dz); });
    [-0.3, 0.3].forEach(dz => add(box(0.04,0.5,0.05,0.01), ST, -3.48, 1.17, z+dz));
  });
  // unditching log across the rear, above the drums, on two brackets
  rx(add(cyl(0.13,0.13,3.0,8), WOOD, -3.6, 1.62, 0), HALF);
  [-1.25, 1.25].forEach(z => rx(add(cyl(0.135,0.135,0.03,8), DK, -3.6, 1.62, z), HALF));
  [-1.0, 0.0, 1.0].forEach(z => {
    add(box(0.25,0.08,0.06), ST, -3.5, 1.5, z);
    add(box(0.04,0.3,0.32,0.01), ST, -3.6, 1.62, z+0.15).visible = true;
  });
  // snorkel tube stowed along the left rear fender, on saddles
  rz(add(cyl(0.15,0.15,1.9,10), G, -2.4, 1.68, -1.42), HALF);
  rz(add(cyl(0.16,0.16,0.08,10), GD, -1.45, 1.68, -1.42), HALF);
  rz(add(cyl(0.16,0.16,0.08,10), GD, -3.35, 1.68, -1.42), HALF);
  [-3.0, -1.8].forEach(x => { add(box(0.1,0.12,0.36), ST, x, 1.56, -1.42); add(box(0.04,0.06,0.32,0.01), ST, x, 1.84, -1.42); add(box(0.04,0.32,0.04,0.01), ST, x, 1.7, -1.6); });

  // =====================================================================
  // RUNNING GEAR
  // =====================================================================
  const TZ = 1.42;                       // track centre line
  function trackShape(){
    const s = new THREE.Shape();
    s.moveTo(-2.55, 0); s.lineTo(2.55, 0);
    s.absarc(3.02, 0.55, 0.37, -1.2, HALF, false);
    s.lineTo(-3.0, 0.98);
    s.absarc(-3.0, 0.58, 0.40, HALF, Math.PI + 1.1, false);
    s.closePath();
    const h = new THREE.Path();
    h.moveTo(-2.5, 0.07); h.lineTo(2.5, 0.07);
    h.absarc(3.02, 0.55, 0.30, -1.2, HALF, false);
    h.lineTo(-3.0, 0.91);
    h.absarc(-3.0, 0.58, 0.33, HALF, Math.PI + 1.1, false);
    h.closePath();
    s.holes.push(h);
    return s;
  }
  const RX = [2.33, 1.5, 0.67, -0.17, -1.0, -1.88];      // road wheels
  const RRX = [1.9, 0.25, -1.45];                        // return rollers
  [-1, 1].forEach(sd => {
    const z = sd*TZ;
    const tg = new THREE.ExtrudeGeometry(trackShape(), {depth:0.58, bevelEnabled:false, curveSegments:8});
    tg.translate(0, 0, -0.29);
    add(tg, mats.track, 0, 0, z).name = 'track';
    // track shoes on the ground run
    for(let i=0;i<26;i++) add(box(0.12,0.05,0.6,0.012), mats.pad, -2.5 + i*0.2, 0.02, z);
    // guide horns along the inner centre of the upper run (visible from above between skirt & hull)
    // road wheels: paired discs with rubber tyres, hub cap, swing arm to the hull
    RX.forEach(x => {
      [-0.13, 0.13].forEach(dz => {
        rx(add(cyl(0.375,0.375,0.15,14), WHEEL, x, 0.445, z+dz), HALF);
        rx(add(cyl(0.39,0.39,0.1,14), RUB, x, 0.445, z+dz), HALF);
      });
      rx(add(cyl(0.13,0.15,0.08,8), HUB, x, 0.445, z+sd*0.24), HALF);
      add(box(0.42,0.12,0.18), DK, x+0.18, 0.5, sd*1.2);                   // torsion arm
    });
    // drive sprocket at the REAR
    const sp = rx(add(cyl(0.33,0.33,0.22,12), ST, -3.0, 0.58, z), HALF);
    rx(add(cyl(0.36,0.36,0.06,12), DK, -3.0, 0.58, z+sd*0.08), HALF);
    rx(add(cyl(0.36,0.36,0.06,12), DK, -3.0, 0.58, z-sd*0.08), HALF);
    for(let k=0;k<10;k++){ const a = k/10*Math.PI*2; add(box(0.07,0.07,0.24,0.01), DK, -3.0+Math.cos(a)*0.37, 0.58+Math.sin(a)*0.37, z); }
    rx(add(cyl(0.12,0.14,0.12,8), HUB, -3.0, 0.58, z+sd*0.16), HALF);
    add(box(0.3,0.22,0.3), DK, -3.1, 0.62, sd*1.12);                    // final drive housing
    // idler at the front
    rx(add(cyl(0.3,0.3,0.24,12), WHEEL, 3.02, 0.55, z), HALF);
    rx(add(cyl(0.11,0.13,0.1,8), HUB, 3.02, 0.55, z+sd*0.16), HALF);
    add(box(0.32,0.14,0.2), DK, 2.88, 0.58, sd*1.15);                   // idler crank
    // return rollers
    RRX.forEach(x => {
      rx(add(cyl(0.11,0.11,0.24,8), ST, x, 0.82, z), HALF);
      add(box(0.12,0.1,0.3), DK, x, 0.82, sd*1.18);
    });
    // shock absorbers on the first two & last stations
    [2.33, 1.5, -1.88].forEach(x => { const s = add(box(0.08,0.36,0.08), DK, x+0.32, 0.72, sd*1.17); s.rotation.z = -0.6; });
  });

  // ---------- side skirts ----------
  // tall panels hung from the fender lip: front three carry ERA boxes, the rest are rubber-fabric screens;
  // rubber flaps hang below all of them
  const SZ = 1.74;
  const skX = [2.72, 2.06, 1.4, 0.74, 0.08, -0.58, -1.24, -1.9, -2.56, -3.15];
  [-1, 1].forEach(sd => {
    const z = sd*SZ, o = sd;
    skX.forEach((x, i) => {
      const w = (i === skX.length-1) ? 0.5 : 0.64;
      const x0 = x - w/2 + 0.01, x1 = x + w/2 - 0.01;
      const yTop = v => Math.min(1.44, ledgeBot(v) + 0.02);
      const armour = i < 3;
      extrude([[x0,0.68],[x1,0.68],[x1,yTop(x1)],[x0,yTop(x0)]], 0.07, armour ? G : GD, z, undefined, 0.02);
      // rubber flap below
      add(box(w-0.02, 0.18, 0.04, 0.01), RUB, x, 0.6, z - o*0.005);
      // bolts along the top edge
      [-1, 1].forEach(k => { const bx = x + k*(w/2-0.1); add(box(0.05,0.05,0.04,0.01), SEAM, bx, yTop(bx) - 0.07, z + o*0.04); });
      if(armour){
        // two ERA boxes on each front skirt panel (shorter under the sloping nose)
        [-0.15, 0.15].forEach(dx => {
          const top = Math.min(1.33, yTop(x+dx+0.14) - 0.1), h = top - 0.74;
          add(box(0.28, h, 0.11, 0.02), ERA, x+dx, 0.74 + h/2, z + o*0.09);
          add(box(0.2, 0.03, 0.02, 0.01), SEAM, x+dx, top - 0.06, z + o*0.15);
          add(box(0.26, 0.1, 0.02, 0.01), TEAM, x+dx, 0.98, z + o*0.155);      // stripe continues on the box lids
        });
      } else {
        // engraved grooves + team stripe segment
        add(box(w-0.14, 0.03, 0.02, 0.01), SEAM, x, 0.8, z + o*0.04);
        add(box(w-0.14, 0.03, 0.02, 0.01), SEAM, x, 1.3, z + o*0.04);
        add(box(w-0.06, 0.16, 0.025, 0.01), TEAM, x, 0.98, z + o*0.045);
      }
    });
    // front mud guard flap under the nose
    add(box(0.05, 0.28, 0.56, 0.01), RUB, 3.4, 0.86, sd*1.45);
    // rear mud flap
    add(box(0.06, 0.45, 0.58, 0.01), RUB, -3.43, 0.82, sd*1.45);
  });

  // =====================================================================
  // TURRET
  // =====================================================================
  const T = group(0.3, 1.5, 0);
  add(cyl(1.08,1.12,0.1,16), DK, 0, 0.05, 0, T);                     // ring / race guard
  // main welded body: angular, slightly sloped sides
  frustum(
    [[1.15,-0.5],[1.15,0.5],[0.85,1.24],[-0.95,1.26],[-1.15,1.12],[-1.15,-1.12],[-0.95,-1.26],[0.85,-1.24]],
    [[0.98,-0.42],[0.98,0.42],[0.72,1.1],[-0.88,1.12],[-1.05,1.0],[-1.05,-1.0],[-0.88,-1.12],[0.72,-1.1]],
    0.08, 0.7, G, T);
  // rear bustle (ammunition compartment)
  frustum(
    [[-1.0,-1.08],[-1.0,1.08],[-1.95,1.0],[-2.12,0.82],[-2.12,-0.82],[-1.95,-1.0]],
    [[-1.0,-1.0],[-1.0,1.0],[-1.9,0.94],[-2.05,0.78],[-2.05,-0.78],[-1.9,-0.94]],
    0.16, 0.66, G, T);
  // front cheeks: big Relikt ERA wedges forming the arrowhead plan, two stacked layers with a seam between
  [-1, 1].forEach(sd => {
    const P = (pts) => pts.map(([x,z]) => [x, sd*z]);
    frustum(P([[1.2,0.46],[1.9,0.47],[1.96,0.62],[1.02,1.32],[0.84,1.3]]), P([[1.18,0.45],[1.85,0.46],[1.91,0.61],[0.99,1.29],[0.82,1.27]]), 0.08, 0.4, ERA, T);
    frustum(P([[1.17,0.45],[1.83,0.46],[1.89,0.61],[0.98,1.28],[0.81,1.26]]), P([[1.1,0.44],[1.7,0.45],[1.75,0.58],[0.93,1.18],[0.77,1.16]]), 0.43, 0.76, ERA, T);
    // lid plates on the cheek top, with bolt heads
    frustum(P([[1.12,0.45],[1.68,0.46],[1.73,0.58],[0.94,1.16],[0.79,1.14]]), P([[1.14,0.47],[1.63,0.48],[1.67,0.58],[0.95,1.12],[0.82,1.11]]), 0.76, 0.8, GD, T);
    [[1.35,0.6],[1.1,0.9],[0.95,1.05]].forEach(([x,zz]) => add(box(0.06,0.04,0.06,0.01), SEAM, x, 0.81, sd*zz, T));
    // lifting lug
    add(box(0.14,0.08,0.06,0.01), ST, 1.45, 0.82, sd*0.55, T);
    // ERA tiles proud of the outer cheek face (3 per layer)
    const nl = Math.hypot(0.82, 0.96), nx = 0.82/nl, nz = 0.96/nl;
    [[0.25,0.86],[0.43,0.81]].forEach(([y, sc]) => [0.2, 0.5, 0.8].forEach(t => {
      const px = 1.97 - t*0.96*sc - (1-sc)*0.1, pz = 0.5 + t*0.82*sc;
      const tl = add(box(0.3, 0.27, 0.05, 0.015), GD, px + nx*0.01, y === 0.25 ? 0.24 : 0.59, sd*(pz + nz*0.01), T);
      tl.rotation.y = sd*0.707;
    }));
  });
  // roof ERA: Relikt plates on the front roof either side of the gun
  [-1, 1].forEach(sd => {
    [[0.62,0.6],[0.62,0.95],[0.25,0.6],[0.25,0.95]].forEach(([x,zz]) => {
      add(box(0.34,0.08,0.32,0.02), ERA, x, 0.74, sd*zz, T);
      add(box(0.05,0.03,0.05,0.01), SEAM, x+0.1, 0.79, sd*zz, T);
    });
  });

  // ---------- gun ----------
  const GN = group(1.2, 0.38, 0, T);
  add(box(0.6, 0.64, 0.9, 0.05), GD, 0.12, -0.02, 0, GN);             // mantlet fills the slot between the cheeks
  add(box(0.46, 0.62, 0.84, 0.07), CANV, 0.46, 0, 0, GN);              // canvas dust cover
  [-0.2, 0.2].forEach(dz => add(box(0.44, 0.64, 0.03, 0.01), RUB, 0.46, 0, dz, GN));   // cover straps
  rz(add(cyl(0.17,0.19,0.3,12), G, 0.8, 0, 0, GN), HALF);            // collar
  // thermal sleeve: four segments with clamp bands
  const segs = [[0.95,1.65],[1.7,2.05],[2.65,3.35],[3.4,4.25]];
  segs.forEach(([a,b]) => {
    rz(add(cyl(0.12,0.12,b-a,12), G, (a+b)/2, 0, 0, GN), HALF);
    rz(add(cyl(0.135,0.135,0.05,12), GD, a+0.03, 0, 0, GN), HALF);
    rz(add(cyl(0.135,0.135,0.05,12), GD, b-0.03, 0, 0, GN), HALF);
  });
  // fume extractor (bore evacuator)
  rz(add(cyl(0.17,0.17,0.55,14), G, 2.35, 0, 0, GN), HALF);
  rz(add(cyl(0.13,0.17,0.08,14), G, 2.04, 0, 0, GN), HALF);
  rz(add(cyl(0.17,0.13,0.08,14), G, 2.66, 0, 0, GN), HALF);
  // bare barrel tip & muzzle
  rz(add(cyl(0.09,0.09,0.5,10), ST, 4.45, 0, 0, GN), HALF);
  rz(add(cyl(0.105,0.1,0.12,10), ST, 4.68, 0, 0, GN), HALF);
  // muzzle reference sensor on top near the muzzle
  add(box(0.14,0.08,0.1,0.015), DK, 4.3, 0.15, 0, GN);
  add(box(0.04,0.06,0.06,0.01), DK, 4.3, 0.1, 0, GN);
  // coaxial MG port
  rz(add(cyl(0.035,0.035,0.3,6), ST, 0.82, -0.18, 0.3, GN), HALF);
  add(box(0.14,0.12,0.12), GD, 0.7, -0.18, 0.3, GN);

  // ---------- gunner's sight (Sosna-U) on the left front roof ----------
  add(box(0.62, 0.36, 0.46), G, 0.45, 0.9, -0.6, T);
  add(box(0.08, 0.26, 0.38, 0.02), GD, 0.79, 0.92, -0.6, T);
  add(box(0.04, 0.18, 0.3, 0.01), GL, 0.84, 0.94, -0.6, T);
  add(box(0.3, 0.05, 0.5, 0.01), GD, 0.62, 1.1, -0.6, T);              // sun hood
  // gunner's hatch behind it
  add(cyl(0.3,0.32,0.08,10), G, -0.4, 0.74, -0.58, T);
  add(cyl(0.22,0.22,0.05,10), GD, -0.4, 0.8, -0.58, T);
  add(box(0.1,0.06,0.06), GL, -0.08, 0.76, -0.58, T);
  [-0.12, 0.12].forEach(dz => add(box(0.05,0.04,0.12,0.01), GL, -0.4+0.25, 0.78, -0.58+dz*2.6, T));

  // ---------- commander's station (right) with remote 12.7 mm MG ----------
  const C = group(-0.35, 0.7, 0.6, T);
  add(cyl(0.38,0.42,0.12,12), G, 0, 0.06, 0, C);                     // cupola ring
  add(cyl(0.3,0.3,0.06,10), GD, 0, 0.15, 0, C);                      // hatch
  for(let i=0;i<5;i++){ const a = Math.PI*0.35 + i*0.32; const v = add(box(0.1,0.07,0.06,0.01), GL, Math.cos(a)*0.4, 0.08, Math.sin(a)*0.4, C); v.rotation.y = -a; }
  // RWS: pedestal, cradle, ammo box, gun
  add(cyl(0.08,0.1,0.18,8), DK, -0.05, 0.26, -0.22, C);
  add(box(0.42,0.18,0.24), GD, 0.0, 0.42, -0.22, C);
  add(box(0.26,0.22,0.16), GD, -0.05, 0.42, -0.4, C);                 // ammo box
  add(box(0.18,0.14,0.1), DK, 0.02, 0.42, -0.04, C);                  // sight unit
  add(box(0.02,0.08,0.06), GL, 0.12, 0.44, -0.04, C);
  rz(add(cyl(0.035,0.035,1.3,6), ST, 0.85, 0.44, -0.22, C), HALF);   // barrel
  rz(add(cyl(0.05,0.05,0.16,6), ST, 1.45, 0.44, -0.22, C), HALF);    // flash hider
  rz(add(cyl(0.05,0.05,0.3,6), DK, 0.32, 0.44, -0.22, C), HALF);     // receiver/jacket
  // commander's panoramic sight on its mast (right front of the cupola)
  add(box(0.24,0.12,0.24), GD, 0.45, 0.06, 0.2, C);                  // base on roof
  add(cyl(0.07,0.08,0.42,8), DK, 0.45, 0.32, 0.2, C);                // mast
  add(box(0.34,0.32,0.32,0.04), G, 0.45, 0.68, 0.2, C);              // head
  add(box(0.04,0.18,0.22,0.01), GL, 0.63, 0.7, 0.2, C);
  add(box(0.36,0.04,0.34,0.01), GD, 0.45, 0.86, 0.2, C);             // cap

  // ---------- smoke grenade launchers (902A): a block of 2x4 tubes on each turret side ----------
  [-1, 1].forEach(sd => {
    const sg = group(0.3, 0.5, sd*1.2, T); sg.rotation.y = -sd * 0.12;
    add(box(0.62, 0.1, 0.16, 0.02), GD, 0, -0.02, sd*0.06, sg);        // mounting block, bolted to the side
    add(box(0.5, 0.06, 0.06, 0.01), SEAM, 0, -0.02, sd*0.15, sg);
    for(let r=0;r<2;r++) for(let i=0;i<4;i++){
      const t = add(cyl(0.045,0.045,0.24,6), DK, -0.21 + i*0.14, 0.1, sd*(0.03 + r*0.1), sg);
      t.rotation.z = -0.7; t.rotation.x = sd*0.25;
      add(cyl(0.05,0.05,0.03,6), ST, -0.21 + i*0.14 + 0.075, 0.2, sd*(0.06 + r*0.1), sg).rotation.copy(t.rotation);
    }
  });

  // ---------- team stripes on the turret sides (follow the sloped face) ----------
  [-1, 1].forEach(sd => {
    const lean = Math.atan2(0.14, 0.62);
    const st = add(box(1.5, 0.15, 0.03, 0.01), TEAM, -0.15, 0.36, sd*1.195, T);
    st.rotation.x = sd * -lean;
    // bustle side stripe continues behind the cage
    const sb = add(box(0.85, 0.15, 0.03, 0.01), TEAM, -1.5, 0.36, sd*1.06, T);
    sb.rotation.x = sd * -Math.atan2(0.06, 0.5);
  });

  // ---------- turret roof details ----------
  // lifting eyes
  [[0.55,0.05],[-0.85,-0.95],[-0.85,0.95],[-1.75,0]].forEach(([x,zz]) => ry(add(new THREE.TorusGeometry(0.06,0.02,4,8), ST, x, 0.72, zz, T), HALF));
  // vent dome
  add(cyl(0.12,0.15,0.1,8), GD, -0.85, 0.75, 0.0, T);
  // wind sensor mast on the rear roof
  add(cyl(0.05,0.06,0.06,6), DK, -1.55, 0.69, 0.55, T);
  add(cyl(0.015,0.015,0.5,5), ST, -1.55, 0.97, 0.55, T);
  add(box(0.08,0.12,0.08,0.01), DK, -1.55, 1.24, 0.55, T);
  // antennas on bases
  [[-1.65,-0.6],[-1.3,-0.85]].forEach(([x,zz], i) => {
    add(cyl(0.06,0.07,0.12,6), DK, x, 0.72, zz, T);
    add(cyl(0.01,0.014,i ? 1.6 : 2.3, 4), M(0x111111), x, 0.72 + (i ? 0.8 : 1.15), zz, T);
  });
  // laser warning sensors on the roof corners
  [[0.9,-0.95],[0.9,0.95]].forEach(([x,zz]) => add(box(0.12,0.08,0.12,0.015), DK, x-0.1, 0.74, zz*0.95, T));

  // ---------- bustle stowage box & slat armour cage ----------
  add(box(0.42, 0.4, 1.7), GD, -2.33, 0.42, 0, T);                       // rear stowage box
  add(box(0.03, 0.3, 1.5, 0.01), SEAM, -2.55, 0.42, 0, T);
  [-0.5, 0.5].forEach(zz => add(box(0.06,0.05,0.12,0.01), ST, -2.56, 0.55, zz, T));   // latches
  // stowage bags on top of the bustle
  add(box(0.6, 0.18, 0.7, 0.06), CANV, -1.65, 0.75, -0.35, T);
  add(box(0.5, 0.16, 0.5, 0.06), paint(0x4f5034), -1.6, 0.74, 0.4, T);
  [-0.15,-0.55].forEach(zz => add(box(0.62,0.2,0.03,0.01), RUB, -1.65, 0.76, zz, T));
  // slat cage: posts from the bustle with horizontal bars around sides and rear
  const cageY = [0.2, 0.42, 0.64];
  const cz = 1.32, cxR = -2.72, cxF = -1.0;
  // side posts and their standoff arms
  [-1, 1].forEach(sd => {
    [-1.1, -1.6, -2.1].forEach(x => {
      add(box(0.05, 0.6, 0.05, 0.01), ST, x, 0.42, sd*cz, T);
      add(box(0.05, 0.05, 0.34, 0.01), ST, x, 0.3, sd*(cz-0.16), T);
    });
    cageY.forEach(y => add(box(cxF - cxR + 0.05, 0.04, 0.03, 0.01), ST, (cxF+cxR)/2 - 0.1, y, sd*cz, T));
    // rear corner post
    add(box(0.05, 0.6, 0.05, 0.01), ST, cxR, 0.42, sd*cz, T);
  });
  // rear face of the cage
  cageY.forEach(y => add(box(0.03, 0.04, cz*2, 0.01), ST, cxR, y, 0, T));
  [-0.6, 0, 0.6].forEach(zz => { add(box(0.05,0.6,0.05,0.01), ST, cxR, 0.42, zz, T); add(box(0.2,0.05,0.05,0.01), ST, cxR+0.1, 0.3, zz, T); });
  // vertical slats on the cage sides
  [-1, 1].forEach(sd => { for(let i=0;i<9;i++) add(box(0.02, 0.48, 0.02, 0.005), ST, -1.2 - i*0.17, 0.42, sd*(cz+0.02), T); });
  for(let i=0;i<10;i++) add(box(0.02, 0.48, 0.02, 0.005), ST, cxR-0.02, 0.42, -1.2 + i*0.267, T);

  // ---------- tactical number plate on the bustle sides ----------
  [-1, 1].forEach(sd => {
    add(box(0.38, 0.16, 0.02, 0.005), M(0xe8e4d6), -2.33, 0.48, sd*0.86, T);
    add(box(0.3, 0.06, 0.01, 0.003), DK, -2.33, 0.48, sd*0.872, T);
  });
}});
