// Tor-M2 (9K332) short-range SAM system on the GM-355 tracked chassis.
registerVehicle({ id:'tor-m2', nation:'Russia', name:'Tor-M2', role:'Short-range surface-to-air missile system (tracked)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const {steel, dark, rubber, track, pad, glass, lamp, red, brass} = mats;

  // ---------- materials ----------
  const body = camo(['#55603a', '#a8935e', '#26241d'], {scale:0.55, seed:16});
  const bodyT = camo(['#55603a', '#a8935e', '#26241d'], {scale:0.55, seed:23});
  const green = paint(0x535d37);
  const greenD = paint(0x3f4729);
  const seam = M(0x2e3320);
  const wheelM = paint(0x4a5232);
  const cable = M(0x4b4a42);
  const white = M(0xe8e6dc);

  // phased-array / slotted-antenna face textures drawn on a canvas
  function gridTex(nx, ny, bg, fg, rim){
    const w = 256, h = Math.round(256*ny/nx), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0,0,w,h);
    const cw = w/nx, ch = h/ny;
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){
      g.fillStyle = fg; g.fillRect(i*cw+cw*0.18, j*ch+ch*0.18, cw*0.64, ch*0.64);
      g.fillStyle = rim; g.fillRect(i*cw+cw*0.18, j*ch+ch*0.18, cw*0.64, ch*0.12);
    }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  }
  const arrayM = M(0xffffff, {map:gridTex(14, 12, '#3a4128', '#2a2f1d', '#5d6646'), roughness:0.8});
  const searchM = M(0xffffff, {map:gridTex(24, 9, '#4b5434', '#323823', '#6b7452'), roughness:0.8});

  // cylinder between two points
  const up = new THREE.Vector3(0,1,0);
  function strut(a, b, r, mat, parent, seg=6){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = add(cyl(r, r, d.length(), seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    return m;
  }

  // ================= HULL (GM-355) =================
  // lower hull between the tracks
  extrude([[-3.55,0.45],[-3.72,0.7],[-3.72,1.25],[3.6,1.25],[3.72,1.12],[3.12,0.45]], 2.14, body, 0);
  // full-width upper hull over the tracks: tall box, flat roof, long sloped front plate
  const GX = 2.55, GY = 1.95, NX = 3.72, NY = 1.12;        // glacis top edge / nose
  const gTh = Math.atan((GY-NY)/(NX-GX));
  extrude([[-3.72,1.2],[-3.72,1.95],[GX,GY],[NX,NY],[NX,1.2]], 3.26, body, 0);
  const onG = x => GY - (x-GX)*Math.tan(gTh);               // height of glacis at x
  function glacis(geo, mat, x, z, lift=0){                  // lay a part flat on the glacis
    const m = add(geo, mat, x + Math.sin(gTh)*lift, onG(x) + Math.cos(gTh)*lift, z);
    m.rotation.z = -gTh; return m;
  }
  // nose beam and lower plate seam
  add(box(0.12,0.12,3.1), greenD, 3.7, 1.14, 0);
  add(box(0.03,0.04,1.9), seam, 3.42, 0.8, 0).rotation.z = 0.85;
  // glacis panel lines
  [[2.85,0.2],[3.3,0.2],[2.95,1.1],[3.35,1.1]].forEach(([x,z]) => glacis(box(0.36,0.02,0.05), seam, x, z, 0.01));

  // driver's station (front left): three windscreen ports with raised armour shutters, hatch, periscopes
  [-1.05,-0.72,-0.39].forEach((z,i) => {
    glacis(box(0.36,0.06,0.28), greenD, 2.83, z, 0.02);            // frame
    glacis(box(0.28,0.03,0.22), glass, 2.84, z, 0.06);             // window
    const sh = add(box(0.04,0.3,0.3), green, 2.68, 1.98 + 0.15, z); // shutter raised up on its hinge
    sh.rotation.z = -0.25;
    const hg = add(cyl(0.025,0.025,0.3,6), steel, 2.66, 1.98, z); hg.rotation.x = Math.PI/2;
  });
  add(cyl(0.3,0.32,0.1,10), green, 2.05, 2.0, -0.72);              // driver hatch
  add(cyl(0.22,0.22,0.04,10), greenD, 2.05, 2.07, -0.72);
  add(box(0.08,0.06,0.2), steel, 2.2, 2.08, -0.72);                // hatch handle
  [[2.4,-0.32],[2.4,-1.12]].forEach(([x,z]) => { add(box(0.16,0.12,0.12), green, x, 2.0, z); add(box(0.03,0.07,0.1), glass, x+0.08, 2.02, z); });
  // right-side crew hatch and roof vent
  add(cyl(0.26,0.28,0.09,10), green, 1.95, 1.99, 0.85);
  add(box(0.1,0.05,0.16), steel, 2.12, 2.05, 0.85);
  add(cyl(0.12,0.14,0.12,8), greenD, 1.55, 2.0, 0.25);

  // headlights in guards (on the glacis corners)
  [-1.38, 1.38].forEach(z => {
    const x = 3.25, y = onG(x);
    add(box(0.18,0.2,0.24), greenD, x, y+0.1, z);                    // lamp housing
    add(box(0.04,0.13,0.17), lamp, x+0.1, y+0.12, z);
    add(box(0.04,0.06,0.08), M(0xd9a441), x+0.1, y+0.12, z + Math.sign(z)*-0.18); // indicator
    [-0.15,0.15].forEach(dz => add(box(0.04,0.34,0.04), steel, x+0.18, y+0.12, z+dz)); // guard bars
    add(box(0.04,0.04,0.34), steel, x+0.18, y+0.28, z);
  });
  // tow hooks and shackles on the lower front plate
  [-0.75, 0.75].forEach(z => {
    add(box(0.2,0.16,0.18), steel, 3.5, 0.85, z);
    const sh = add(new THREE.TorusGeometry(0.08,0.022,4,8), dark, 3.6, 0.85, z); sh.rotation.y = Math.PI/2;
  });
  // front mudguards hanging under the nose of the upper hull
  [-1.33, 1.33].forEach(z => { const f = add(box(0.06,0.32,0.52), rubber, 3.62, 1.02, z); f.rotation.z = 0.35; });

  // rear plate: access door, hinges, handle, lights, tow hooks, mud flaps, jerrycans
  add(box(0.06,0.95,0.85), green, -3.74, 1.2, -0.15);                 // rear door
  add(box(0.02,0.04,0.7), seam, -3.78, 1.55, -0.15);
  [0.88,1.48].forEach(y => add(cyl(0.04,0.04,0.16,6), steel, -3.76, y, -0.6));
  add(box(0.05,0.05,0.22), steel, -3.79, 1.2, 0.18);                  // handle
  add(box(0.08,0.12,0.12), glass, -3.77, 1.45, -0.15);                // vision block
  [-1.35, 1.35].forEach(z => {
    add(box(0.08,0.16,0.26), greenD, -3.76, 1.78, z);
    add(box(0.03,0.08,0.09), red, -3.81, 1.78, z - 0.06);
    add(box(0.03,0.08,0.09), M(0xd9a441), -3.81, 1.78, z + 0.06);
    const f = add(box(0.05,0.42,0.5), rubber, -3.66, 0.98, z); f.rotation.z = -0.1; // mud flap
  });
  [-0.9, 0.75].forEach(z => {
    add(box(0.2,0.16,0.18), steel, -3.75, 0.72, z);
    const sh = add(new THREE.TorusGeometry(0.08,0.022,4,8), dark, -3.86, 0.72, z); sh.rotation.y = Math.PI/2;
  });
  [0.55, 0.88].forEach(z => {                                          // jerrycans in a rack
    add(box(0.16,0.44,0.3), mats.olive, -3.83, 1.3, z);
    add(box(0.06,0.06,0.1), dark, -3.83, 1.55, z+0.06);
  });
  add(box(0.06,0.06,0.72), steel, -3.78, 1.12, 0.715);                 // rack bar
  add(box(0.06,0.06,0.72), steel, -3.78, 1.46, 0.715);

  // rear engine deck: two grilles with slats, access panel, fuel caps, tools
  [-0.62, 0.62].forEach(z => {
    add(box(1.0,0.05,0.95), track, -3.05, 1.96, z);
    for(let i=0;i<5;i++) add(box(0.09,0.05,0.88), steel, -3.45 + i*0.2, 1.99, z);
  });
  add(box(0.04,0.02,2.6), seam, -2.45, 1.955, 0);
  [[-3.55,-1.35],[-3.55,1.35]].forEach(([x,z]) => add(cyl(0.09,0.09,0.06,8), brass, x, 1.98, z));
  add(box(1.1,0.05,0.12), M(0x6b5a3e), -3.0, 2.0, -1.4);              // shovel handle
  add(box(0.28,0.04,0.22), steel, -2.35, 2.0, -1.4);                    // shovel blade
  add(box(1.3,0.05,0.06), steel, -2.95, 2.0, 1.45);                     // crowbar
  [-3.4,-2.5].forEach(x => add(box(0.06,0.06,0.18), dark, x, 2.0, -1.4)); // tool clamps
  // generator/engine exhaust on the left rear side of the hull
  add(box(0.6,0.3,0.12), steel, -2.9, 1.6, -1.68);
  for(let i=0;i<4;i++) add(box(0.04,0.22,0.03), dark, -3.12 + i*0.14, 1.6, -1.75);

  // sponson sides: stowage boxes, tow cables, grab rails
  [-1, 1].forEach(sd => {
    const zs = sd*1.63;
    [[-1.9,0.8],[0.9,1.1]].forEach(([x,w]) => {
      if(sd < 0 && x < -1) return;                                  // exhaust takes that spot on the left
      add(box(w,0.42,0.16), green, x, 1.6, sd*1.7);
      add(box(w-0.06,0.03,0.02), seam, x, 1.73, sd*1.785);
      [-w/2+0.18, w/2-0.18].forEach(dx => add(box(0.08,0.1,0.03), steel, x+dx, 1.66, sd*1.79));
    });
    // tow cable along the upper sponson with eyes and clamps
    const c = add(cyl(0.035,0.035,3.4,6), cable, -0.6, 1.88, sd*1.66); c.rotation.z = Math.PI/2;
    [-2.4,1.2].forEach(x => add(new THREE.TorusGeometry(0.09,0.025,4,8), cable, x+(x<0?-0.1:0.1), 1.88, sd*1.66));
    [-1.6,0.3].forEach(x => add(box(0.08,0.1,0.1), steel, x, 1.88, sd*1.66));
    add(box(0.5,0.04,0.04), steel, 2.15, 1.98, sd*1.55);             // grab rail
    // side marker light
    add(box(0.1,0.08,0.06), M(0xd9a441), 3.1, 1.6, sd*1.64);
  });

  // ================= RUNNING GEAR =================
  const TZ = 1.33, TW = 0.5;
  const wheelX = [-2.55,-1.55,-0.55,0.45,1.45,2.45], WY = 0.39, WR = 0.31;
  const circles = [[-3.3,0.66,0.33],[3.3,0.62,0.29],[-2.55,WY,WR],[2.45,WY,WR],[-1.6,1.0,0.09],[1.6,1.0,0.09]];
  function hullPts(off){
    const pts = [];
    circles.forEach(([cx,cy,r]) => { for(let i=0;i<32;i++){ const a = i/32*Math.PI*2; pts.push([cx+Math.cos(a)*(r+off), cy+Math.sin(a)*(r+off)]); } });
    pts.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
    const cr = (o,a,b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
    const lo = [], hi = [];
    for(const p of pts){ while(lo.length>1 && cr(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); }
    for(const p of pts.slice().reverse()){ while(hi.length>1 && cr(hi[hi.length-2], hi[hi.length-1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0,-1).concat(hi.slice(0,-1));
  }
  const outer = new THREE.Shape(hullPts(0.08).map(p => new THREE.Vector2(p[0], p[1])));
  outer.holes.push(new THREE.Path(hullPts(0).reverse().map(p => new THREE.Vector2(p[0], p[1]))));
  const trackGeo = new THREE.ExtrudeGeometry(outer, {depth:TW, bevelEnabled:false});
  trackGeo.translate(0,0,-TW/2);

  [-1, 1].forEach(sd => {
    const z = sd*TZ;
    add(trackGeo, track, 0, 0, z).name = 'track';
    for(let i=0;i<19;i++) add(box(0.13,0.04,TW+0.04,0.01), pad, -3.0 + i*0.33, 0.02, z);   // ground-run grousers
    // road wheels: dual discs with rubber tyres, hubs and swing arms to the hull
    wheelX.forEach(x => {
      const w = add(cyl(WR,WR,0.42,12), rubber, x, WY, z); w.rotation.x = Math.PI/2;
      const d = add(cyl(WR-0.06,WR-0.06,0.44,12), wheelM, x, WY, z); d.rotation.x = Math.PI/2;
      const h = add(cyl(0.11,0.11,0.06,8), steel, x, WY, z + sd*0.24); h.rotation.x = Math.PI/2;
      const arm = add(box(0.45,0.12,0.14), steel, x+0.16, WY+0.14, sd*1.04); arm.rotation.z = -0.5;
    });
    // rear drive sprocket with teeth ring
    const sp = add(cyl(0.3,0.3,0.44,12), steel, -3.3, 0.66, z); sp.rotation.x = Math.PI/2;
    const st = add(cyl(0.33,0.33,0.12,12), dark, -3.3, 0.66, z); st.rotation.x = Math.PI/2;
    const sh = add(cyl(0.13,0.15,0.1,8), steel, -3.3, 0.66, z + sd*0.25); sh.rotation.x = Math.PI/2;
    add(box(0.3,0.22,0.24), greenD, -3.5, 0.72, sd*1.02);               // final drive housing
    // front idler on its crank
    const id = add(cyl(0.27,0.27,0.42,10), wheelM, 3.3, 0.62, z); id.rotation.x = Math.PI/2;
    const ih = add(cyl(0.1,0.1,0.06,8), steel, 3.3, 0.62, z + sd*0.23); ih.rotation.x = Math.PI/2;
    add(box(0.42,0.14,0.16), steel, 3.25, 0.7, sd*1.03).rotation.z = 0.3;
    // return rollers on brackets
    [-1.6, 0, 1.6].forEach(x => {
      const r = add(cyl(0.09,0.09,0.36,8), rubber, x, 1.0, z); r.rotation.x = Math.PI/2;
      add(box(0.1,0.14,0.2), steel, x, 1.0, sd*1.06);
    });
  });

  // side skirts hanging from the sponsons, segmented, team stripe band, bolts
  const skX = [-3.05,-1.95,-0.85,0.25,1.35,2.45], skW = 1.06;
  [-1, 1].forEach(sd => {
    const z = sd*1.63;
    skX.forEach((x,i) => {
      add(box(skW, 0.42, 0.05, 0.015), green, x, 1.0, z);
      add(box(skW-0.05, 0.14, 0.02, 0.005), team, x, 1.02, z + sd*0.035);
      [-0.4, 0.4].forEach(dx => add(box(0.06,0.06,0.03), seam, x+dx, 1.16, z + sd*0.035));
    });
    const fs = add(box(0.5,0.34,0.05,0.015), green, 3.2, 1.08, z); fs.rotation.z = -0.35;   // angled front skirt
    add(box(0.38, 0.1, 0.02, 0.005), team, 3.2, 1.09, z + sd*0.035).rotation.z = -0.35;
  });
  // team band also across the sponson faces above the stowage boxes front
  [-1, 1].forEach(sd => add(box(1.3, 0.12, 0.02), team, 2.2, 1.45, sd*1.64));

  // ================= COMBAT MODULE (turret) =================
  const T = group(-0.55, 1.95, 0);
  add(cyl(1.15,1.2,0.12,16), greenD, 0, 0.06, 0, T);                   // turret ring
  frustum(
    [[1.45,-1.0],[1.45,1.0],[1.3,1.22],[-1.75,1.22],[-1.9,1.05],[-1.9,-1.05],[-1.75,-1.22],[1.3,-1.22]],
    [[1.3,-0.92],[1.3,0.92],[1.15,1.12],[-1.65,1.12],[-1.8,0.97],[-1.8,-0.97],[-1.65,-1.12],[1.15,-1.12]],
    0.1, 2.0, bodyT, T);
  const sTh = Math.atan(0.1/1.9);                                        // side-wall lean
  const sideZ = y => 1.22 - (y-0.1)*0.1/1.9;
  const fTh = Math.atan(0.15/1.9);                                       // front-face lean

  // --- tracking radar (phased array) on the front face ---
  const RA = group(1.45 - (1.15-0.1)*0.15/1.9, 1.15, 0, T); RA.rotation.z = fTh;
  add(box(0.14,1.42,1.58), greenD, 0.04, 0, 0, RA);                      // frame
  add(box(0.05,1.26,1.42,0.01), arrayM, 0.13, 0, 0, RA);                 // array face
  [[0.62,0.7],[0.62,-0.7],[-0.62,0.7],[-0.62,-0.7],[0,0.74],[0,-0.74]].forEach(([y,z]) => add(box(0.05,0.06,0.06), steel, 0.12, y, z, RA)); // frame bolts
  add(box(0.12,0.26,0.8), green, 0.05, 0.86, 0, RA);                      // missile guidance antenna above
  add(box(0.04,0.18,0.7,0.01), arrayM, 0.12, 0.86, 0, RA);
  [-1, 1].forEach(sd => {                                                // missile capture antennas at the lower corners
    add(box(0.16,0.4,0.24), green, 0.04, -0.4, sd*0.93, RA);
    add(box(0.04,0.3,0.17,0.01), glass, 0.13, -0.4, sd*0.93, RA);
  });
  add(box(0.1,0.2,0.24), green, 0.04, -0.85, 0.0, RA);                   // lower beacon housing
  add(box(0.04,0.1,0.14), lamp, 0.1, -0.85, 0.0, RA);

  // --- optical / TV tracking sight on the roof, front left ---
  add(box(0.5,0.12,0.5), greenD, 0.95, 2.06, -0.72, T);                   // base ring/plinth
  add(box(0.58,0.42,0.46), green, 0.95, 2.32, -0.72, T);
  add(box(0.04,0.24,0.34), glass, 1.25, 2.33, -0.72, T);
  const shut = add(box(0.24,0.04,0.42), greenD, 1.22, 2.56, -0.72, T); shut.rotation.z = 0.35; // armour visor
  add(box(0.08,0.08,0.08), dark, 0.75, 2.56, -0.85, T);                   // laser rangefinder

  // --- commander's hatch, front right, with periscopes ---
  add(cyl(0.3,0.33,0.1,10), green, 0.7, 2.05, 0.55, T);
  add(cyl(0.22,0.22,0.05,10), greenD, 0.7, 2.12, 0.55, T);
  [0, 1, 2].forEach(i => { const a = -0.7 + i*0.7; const p = add(box(0.12,0.09,0.08), glass, 0.7 + Math.cos(a)*0.34, 2.06, 0.55 + Math.sin(a)*0.34, T); p.rotation.y = -a; });

  // --- vertical missile launch bays: two modules of four cells, hatches on top ---
  [-1, 1].forEach(sd => {
    add(box(1.72,0.1,0.82), greenD, -0.35, 2.04, sd*0.5, T);
    for(let i=0;i<4;i++){
      const x = -0.98 + i*0.42;
      add(box(0.38,0.05,0.74,0.015), green, x, 2.115, sd*0.5, T);
      add(box(0.32,0.02,0.04), seam, x, 2.15, sd*0.5, T);
      const hg = add(cyl(0.03,0.03,0.3,6), steel, x, 2.12, sd*0.9, T); hg.rotation.z = Math.PI/2;
    }
  });
  add(box(1.6,0.03,0.12), seam, -0.35, 2.01, 0, T);                       // walkway strip between bays
  [[-1.25,0],[0.45,0]].forEach(([x,z]) => add(box(0.06,0.06,0.22), steel, x, 2.06, z, T)); // grab handles

  // --- search radar on its folding support, raised ---
  const HX = -1.5, HY = 2.14, SRT = -0.3;
  [-1, 1].forEach(sd => {
    add(box(0.34,0.16,0.18), greenD, HX, 2.07, sd*0.72, T);               // pylon
    add(box(0.18,0.08,0.24), steel, HX+0.05, 2.03, sd*0.72, T);
  });
  const hs = add(cyl(0.065,0.065,1.62,8), steel, HX, HY, 0, T); hs.rotation.x = Math.PI/2;   // hinge shaft
  const SR = group(HX, HY, 0, T); SR.rotation.z = SRT;
  [-1, 1].forEach(sd => {
    add(box(0.12,1.0,0.14), greenD, 0.12, 0.45, sd*0.68, SR);             // support arms
    add(cyl(0.09,0.09,0.18,8), steel, 0.02, 0, sd*0.68, SR).rotation.x = Math.PI/2;   // arm knuckle
  });
  add(box(0.16,1.0,2.5,0.03), green, -0.02, 0.6, 0, SR);                 // antenna body
  add(box(0.03,0.86,2.36,0.005), searchM, -0.115, 0.6, 0, SR);           // slotted face (looks rearward/up)
  [0.25, 0.6, 0.95].forEach(y => add(box(0.08,0.06,2.3), greenD, 0.1, y, 0, SR));  // back stiffeners
  [-1, 1].forEach(sd => add(box(0.2,1.04,0.06), greenD, -0.02, 0.6, sd*1.26, SR)); // end caps
  [-0.7, 0.7].forEach(z => add(box(0.05,0.14,0.05), steel, -0.02, 1.15, z, SR));   // IFF posts
  add(box(0.08,0.07,2.0), dark, -0.02, 1.24, 0, SR);                     // IFF antenna bar
  // hydraulic rams from the roof to the support arms
  const R = (x,y) => [HX + x*Math.cos(SRT) - y*Math.sin(SRT), HY + x*Math.sin(SRT) + y*Math.cos(SRT)];
  [-1, 1].forEach(sd => {
    const [ax, ay] = R(0.18, 0.55);
    add(box(0.16,0.08,0.14), steel, -0.8, 2.04, sd*0.92, T);              // ram anchor
    strut([-0.8, 2.08, sd*0.92], [(ax-0.8)/2, (ay+2.08)/2, sd*0.8], 0.06, steel, T);
    strut([(ax-0.8)/2, (ay+2.08)/2, sd*0.8], [ax, ay, sd*0.68], 0.035, M(0xb0b0a8), T);
  });

  // --- turret rear: generator exhaust, stowage box, antennas ---
  add(box(0.3,0.9,1.8), green, -2.0, 1.0, 0, T);                          // rear equipment box
  add(box(0.02,0.04,1.6), seam, -2.16, 1.2, 0, T);
  [-0.55, 0.55].forEach(z => add(box(0.04,0.1,0.1), steel, -2.17, 0.9, z, T));
  add(box(0.36,0.3,0.36), steel, -1.98, 1.62, -0.62, T);                  // gas-turbine generator exhaust
  add(cyl(0.12,0.14,0.32,8), dark, -1.98, 1.92, -0.62, T);
  add(box(0.3,0.05,0.3), dark, -1.98, 2.08, -0.62, T);                    // rain cap
  [0.5, 0.9].forEach(z => {                                              // whip antennas on bases
    add(cyl(0.07,0.09,0.12,8), dark, -1.62, 2.06, z, T);
    add(cyl(0.012,0.02,1.0,5), dark, -1.62, 2.6, z, T);
  });

  // --- turret sides: team bands, stowage boxes, ladder steps, lifting eyes ---
  [-1, 1].forEach(sd => {
    const y = 1.32, z = sd*(sideZ(y)+0.012);
    const st = add(box(2.5,0.22,0.03,0.008), team, -0.3, y, z, T); st.rotation.x = -sd*sTh;
    const y2 = 0.62;
    add(box(1.2,0.42,0.14), green, -0.9, y2, sd*(sideZ(y2)+0.07), T);    // side stowage box
    add(box(1.1,0.03,0.02), seam, -0.9, y2+0.12, sd*(sideZ(y2)+0.145), T);
    [-0.4, 0.4].forEach(dx => add(box(0.08,0.1,0.03), steel, -0.9+dx, y2+0.04, sd*(sideZ(y2)+0.15), T));
    [0.5, 0.9].forEach(yy => add(box(0.3,0.04,0.12), steel, 0.75, yy, sd*(sideZ(yy)+0.06), T)); // steps
    const g = add(box(0.06,1.9,0.06), steel, 0.6, 1.05, sd*(sideZ(1.05)+0.04), T); g.rotation.x = -sd*sTh; // grab rail
    [0.9, -1.4].forEach(x => { const e = add(new THREE.TorusGeometry(0.06,0.02,4,6), steel, x, 2.05, sd*1.02, T); e.rotation.y = Math.PI/2; });
    // tactical number plate
    add(box(0.5,0.22,0.02,0.005), white, 0.35, 1.72, sd*(sideZ(1.72)+0.012), T).rotation.x = -sd*sTh;
  });
  // turret front lower: smoke/aerosol dischargers each side of the array
  [-1, 1].forEach(sd => {
    add(box(0.3,0.28,0.26), greenD, 1.3, 0.35, sd*0.95, T);
    for(let i=0;i<3;i++){ const t = add(cyl(0.045,0.045,0.24,6), steel, 1.47, 0.3 + i*0.07, sd*(0.88+i*0.05), T); t.rotation.z = -Math.PI/2.4; }
  });
}});
