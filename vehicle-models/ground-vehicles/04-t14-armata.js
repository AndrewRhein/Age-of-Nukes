// T-14 Armata — next-generation MBT on the Armata universal chassis.
// Built from scratch: long 7-wheel hull with rear sprocket, tall stepped ERA skirts,
// flat faceted unmanned turret with Afganit APS, front crew capsule, rear slat armour.
registerVehicle({ id:'t14-armata', nation:'Russia', name:'T-14 Armata', role:'Next-generation main battle tank', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, M, mats} = K;
  const team = mats.team, steel = mats.steel, dark = mats.dark, glass = mats.glass;
  const PI = Math.PI;

  // ---------- angular "digital" 3-tone camouflage ----------
  function digiCamo(seed, rep){
    const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d');
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#57613a'; g.fillRect(0, 0, n, n);
    const q = 12, snap = v => Math.round(v / q) * q;
    const layer = (col, count, rmin, rmax) => {
      g.fillStyle = col;
      for(let k = 0; k < count; k++){
        const cx = r()*n, cy = r()*n, rad = rmin + r()*(rmax-rmin), np = 5 + Math.floor(r()*3), a0 = r()*6.28, st = 1.3 + r()*0.9;
        const pts = [];
        for(let i = 0; i < np; i++){ const a = a0 + i/np*PI*2 + (r()-0.5)*0.5, rr = rad*(0.6 + r()*0.6); pts.push([snap(cx + Math.cos(a)*rr*st), snap(cy + Math.sin(a)*rr)]); }
        const px = []; for(let i = 0; i < 12; i++){ const p = pts[Math.floor(r()*np)]; px.push([snap(p[0] + (r()-0.5)*rad*0.7), snap(p[1] + (r()-0.5)*rad*0.7), r() < 0.5 ? 2 : 1]); }
        for(const ox of [-n, 0, n]) for(const oy of [-n, 0, n]){
          g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0]+ox, p[1]+oy) : g.moveTo(p[0]+ox, p[1]+oy)); g.closePath(); g.fill();
          px.forEach(p => g.fillRect(p[0]+ox, p[1]+oy, q*p[2], q));
        }
      }
    };
    layer('#9a8a5e', 7, 30, 58);
    layer('#3b3327', 9, 26, 52);
    layer('#57613a', 4, 16, 30);
    const img = g.getImageData(0, 0, n, n);
    for(let i = 0; i < img.data.length; i += 4){ const v = 0.93 + r()*0.07; img.data[i] *= v; img.data[i+1] *= v; img.data[i+2] *= v; }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(rep, rep);
    return t;
  }
  const camoMat = (seed, rep) => { const m = M(0xffffff, {map: digiCamo(seed, rep), vertexColors: true}); m.userData.ao = true; return m; };
  const C  = camoMat(4711, 0.17);       // main body
  const CS = C;                         // world-projected below, so one material covers all parts
  const green = K.paint(0x4f5934);      // plain green (wheels, fittings)
  const seam = M(0x2b3021);             // engraved panel lines
  const cable = M(0x4a4a44);
  const rubber = mats.rubber, lamp = mats.lamp, red = mats.red;

  const rotX = (m, a) => (m.rotation.x = a, m), rotY = (m, a) => (m.rotation.y = a, m), rotZ = (m, a) => (m.rotation.z = a, m);
  const cylX = (r, l, mat, x, y, z, seg=10, p) => rotZ(add(cyl(r, r, l, seg), mat, x, y, z, p), PI/2);
  const cylZ = (r, l, mat, x, y, z, seg=10, p) => rotX(add(cyl(r, r, l, seg), mat, x, y, z, p), PI/2);

  // ======================= HULL =======================
  const HF = 4.35, HR = -4.35, ROOF = 1.85;
  const glacisY = x => ROOF - (x - 2.35) * 0.325;          // upper glacis surface
  const GLA = Math.atan(0.325);
  // lower hull tub between the tracks
  extrude([[-4.25,0.5],[-4.25,1.2],[4.3,1.2],[3.9,0.44],[-4.0,0.42]], 1.9, C, 0);
  // upper hull spanning over the tracks, long shallow glacis
  extrude([[HR,1.15],[HR,ROOF],[2.35,ROOF],[HF,1.2],[HF,1.15]], 3.3, C, 0);
  // belly plate
  add(box(7.6, 0.06, 1.7), dark, 0.0, 0.44, 0);

  // ---- crew capsule (front): raised armoured roof, three hatches, periscopes ----
  add(box(0.95, 0.06, 2.5), C, 1.95, ROOF + 0.02, 0);
  add(box(0.04, 0.02, 2.45), seam, 1.47, ROOF + 0.055, 0);
  [-0.8, 0, 0.8].forEach((z, i) => {
    add(cyl(0.31, 0.33, 0.07, 10), CS, 1.98, ROOF + 0.085, z);                 // hatch ring
    add(cyl(0.26, 0.27, 0.06, 10), CS, 1.96, ROOF + 0.145, z);                 // lid
    add(box(0.12, 0.06, 0.3), steel, 1.69, ROOF + 0.13, z);                    // hinge
    add(box(0.05, 0.05, 0.22), steel, 2.11, ROOF + 0.19, z);                   // grab handle
    // periscopes on the glacis break, ahead of each hatch (driver centre gets a wide block)
    const zs = i === 1 ? [-0.22, 0, 0.22] : [-0.14, 0.14];
    zs.forEach(dz => {
      const x = 2.4;
      add(box(0.2, 0.14, 0.16), CS, x, ROOF + 0.06, z + dz);
      add(box(0.03, 0.08, 0.12), glass, x + 0.105, ROOF + 0.07, z + dz);
    });
  });
  // periscope splash guard ridge across the glacis
  { const g = add(box(0.1, 0.1, 2.6), C, 2.62, glacisY(2.62) + 0.04, 0); g.rotation.z = -GLA; }

  // ---- glacis details: panel seams, lights in guards, tow hooks, mudguards ----
  [[3.2,-0.55,1.0],[3.2,0.55,1.0],[3.8,0,2.2]].forEach(([x,z,l]) => { const s = add(box(0.03, 0.02, l), seam, x, glacisY(x) + 0.012, z); s.rotation.z = -GLA; });
  [-1, 1].forEach(sd => {
    const x = 3.95, y = glacisY(x);
    add(box(0.3, 0.16, 0.42), C, x, y + 0.06, sd*1.38);                       // lamp housing
    add(box(0.04, 0.1, 0.16), lamp, x + 0.16, y + 0.08, sd*1.3);
    add(box(0.04, 0.08, 0.1), M(0xd9a53a), x + 0.16, y + 0.08, sd*1.5);         // indicator
    // guard hoops
    add(box(0.05, 0.24, 0.05), steel, x + 0.22, y + 0.12, sd*1.18);
    add(box(0.05, 0.24, 0.05), steel, x + 0.22, y + 0.12, sd*1.6);
    add(box(0.05, 0.05, 0.47), steel, x + 0.22, y + 0.25, sd*1.39);
    // tow hooks on the nose
    add(box(0.2, 0.16, 0.14), steel, 4.33, 1.02, sd*0.55);
    add(new THREE.TorusGeometry(0.08, 0.025, 5, 8), steel, 4.43, 1.0, sd*0.55);
    // front rubber mudflaps under the fender tip
    add(box(0.04, 0.22, 0.56), rubber, 4.33, 1.06, sd*1.33);
  });
  // bolted add-on armour plates on the upper glacis, with bolt rows
  [-0.62, 0.62].forEach(z => {
    const x = 3.35, pl = add(box(1.2, 0.05, 1.05, 0.02), C, x, glacisY(x) + 0.03, z); pl.rotation.z = -GLA;
    [-0.42, 0, 0.42].forEach(dz => [-0.5, 0.5].forEach(dx => {
      const bx = x + dx*Math.cos(GLA), b = add(cyl(0.035, 0.035, 0.04, 6), steel, bx, glacisY(bx) + 0.065, z + dz); b.rotation.z = -GLA;
    }));
  });
  // driver's forward thermal/day cameras on the glacis corners
  [-1, 1].forEach(sd => {
    const x = 2.75, y = glacisY(x);
    add(box(0.2, 0.14, 0.16), C, x, y + 0.07, sd*1.15);
    add(box(0.03, 0.08, 0.1), glass, x + 0.11, y + 0.08, sd*1.15);
  });
  // spare-tool / bracket bar under the nose
  add(box(0.08, 0.06, 1.6), steel, 4.18, 0.82, 0).rotation.z = 0.0;

  // ---- engine deck (behind the turret) ----
  const deckX = -3.65;
  [-0.62, 0.62].forEach(z => {
    add(box(1.0, 0.04, 0.9), dark, deckX, ROOF + 0.01, z);
    for(let i = 0; i < 7; i++) add(box(0.06, 0.05, 0.86), steel, deckX - 0.42 + i*0.14, ROOF + 0.04, z);
  });
  add(box(0.5, 0.05, 0.3), C, deckX, ROOF + 0.025, 0);                         // access plate
  [[-3.0,-1.3],[-3.0,1.3]].forEach(([x,z]) => add(cyl(0.1, 0.1, 0.05, 8), mats.brass, x, ROOF + 0.025, z));
  add(box(0.03, 0.02, 3.1), seam, -3.05, ROOF + 0.01, 0);
  // stowage boxes on the rear fenders
  [-1, 1].forEach(sd => {
    add(box(0.75, 0.32, 0.36), CS, -3.35, ROOF + 0.16, sd*1.42);
    add(box(0.05, 0.05, 0.3), steel, -2.97, ROOF + 0.18, sd*1.42);
    add(box(0.78, 0.03, 0.04), steel, -3.35, ROOF + 0.33, sd*1.42);
  });
  // exhaust louvre on the left rear hull side
  add(box(0.8, 0.22, 0.06), dark, -3.7, 1.72, -1.66);
  for(let i = 0; i < 5; i++) add(box(0.05, 0.2, 0.05), steel, -4.0 + i*0.15, 1.72, -1.7);

  // ---- rear: external fuel drums on brackets ----
  [-0.78, 0.78].forEach(z => {
    add(box(0.5, 0.12, 0.08), steel, -4.1, ROOF + 0.06, z - 0.42);
    add(box(0.5, 0.12, 0.08), steel, -4.1, ROOF + 0.06, z + 0.42);
    cylZ(0.27, 1.05, green, -4.12, ROOF + 0.36, z, 12);
    cylZ(0.285, 0.05, steel, -4.12, ROOF + 0.36, z - 0.3, 12);                  // straps
    cylZ(0.285, 0.05, steel, -4.12, ROOF + 0.36, z + 0.3, 12);
    cylZ(0.08, 0.06, steel, -4.12, ROOF + 0.36, z + Math.sign(z)*0.55, 8);      // filler cap
  });
  // rear lights, tow hooks, mudflaps
  [-1, 1].forEach(sd => {
    add(box(0.06, 0.12, 0.22), red, HR - 0.03, 1.72, sd*1.42);
    add(box(0.06, 0.12, 0.12), lamp, HR - 0.03, 1.72, sd*1.2);
    add(box(0.22, 0.16, 0.14), steel, -4.32, 0.68, sd*0.6);
    add(new THREE.TorusGeometry(0.08, 0.025, 5, 8), steel, -4.44, 0.66, sd*0.6);
    add(box(0.05, 0.5, 0.56), rubber, -4.2, 0.92, sd*1.33);
  });
  // ---- slat (bar) armour across the hull rear ----
  {
    const sx = -4.62;
    [-1.05, 0, 1.05].forEach(z => { add(box(0.36, 0.08, 0.08), steel, -4.45, 1.55, z); add(box(0.42, 0.08, 0.08), steel, -4.45, 0.75, z); });
    add(box(0.06, 0.07, 3.2), steel, sx, 1.6, 0);     // top rail
    add(box(0.06, 0.07, 3.2), steel, sx, 0.6, 0);     // bottom rail
    [-1.58, 1.58].forEach(z => add(box(0.06, 1.07, 0.07), steel, sx, 1.1, z));
    for(let i = 0; i < 13; i++) add(box(0.04, 0.95, 0.035), steel, sx, 1.1, -1.38 + i*0.23);
    add(box(0.05, 0.05, 3.15), steel, sx, 1.1, 0);    // mid stiffener
  }

  // ---- tow cables along the upper hull sides ----
  [-1, 1].forEach(sd => {
    const z = sd*1.68;
    cylX(0.035, 4.5, cable, -1.0, 1.74, z, 6);
    cylX(0.035, 4.5, cable, -1.0, 1.66, z, 6);
    [-3.0, -1.0, 1.0].forEach(x => add(box(0.08, 0.16, 0.05), steel, x, 1.7, z + sd*0.02));
    add(new THREE.TorusGeometry(0.07, 0.022, 5, 8), steel, 1.3, 1.7, z);
    add(new THREE.TorusGeometry(0.07, 0.022, 5, 8), steel, -3.3, 1.7, z);
    // grab rails on the hull roof edge
    add(box(0.5, 0.05, 0.04), steel, 1.0, ROOF + 0.04, sd*1.55);
  });

  // ======================= RUNNING GEAR =======================
  function trackLoop(P, off){
    const ri = 0.42 - off, rs = 0.45 - off;
    P.moveTo(-3.3, off); P.lineTo(3.25, off);
    P.absarc(3.85, 0.62, ri, -PI*0.62, PI/2, false);
    P.lineTo(-3.8, 0.62 + rs);
    P.absarc(-3.8, 0.62, rs, PI/2, PI*1.38, false);
    P.closePath();
    return P;
  }
  const wheelXs = [0,1,2,3,4,5,6].map(i => 2.95 - i*0.965);
  function runningGear(sd){
    const z0 = sd*1.3;
    const sh = trackLoop(new THREE.Shape(), 0); sh.holes.push(trackLoop(new THREE.Path(), 0.08));
    const tg = new THREE.ExtrudeGeometry(sh, {depth: 0.58, bevelEnabled: false, curveSegments: 8});
    tg.translate(0, 0, -0.29);
    add(tg, mats.track, 0, 0, z0).name = 'track';
    for(let i = 0; i < 24; i++) add(box(0.12, 0.04, 0.6), mats.pad, -3.2 + i*0.278, 0.015, z0);       // grousers
    for(let i = 0; i < 4; i++){ const a = -PI*0.58 + i*0.28; const p = add(box(0.12, 0.04, 0.6), mats.pad, 3.85 + Math.cos(a)*0.43, 0.62 + Math.sin(a)*0.43, z0); p.rotation.z = a + PI/2; }
    for(let i = 0; i < 4; i++){ const a = PI*1.36 - i*0.28; const p = add(box(0.12, 0.04, 0.6), mats.pad, -3.8 + Math.cos(a)*0.46, 0.62 + Math.sin(a)*0.46, z0); p.rotation.z = a + PI/2; }
    // road wheels: dual rubber-tyred discs, painted faces, hubs, trailing torsion arms
    wheelXs.forEach(x => {
      cylZ(0.36, 0.21, rubber, x, 0.44, z0 - sd*0.14, 12);
      cylZ(0.36, 0.21, rubber, x, 0.44, z0 + sd*0.14, 12);
      cylZ(0.29, 0.03, green, x, 0.44, z0 + sd*0.26, 10);
      cylZ(0.12, 0.08, steel, x, 0.44, z0 + sd*0.29, 8);
      const arm = add(box(0.55, 0.1, 0.14), dark, x + 0.22, 0.52, sd*1.0); arm.rotation.z = -0.3;
    });
    // front idler on a crank bracket
    cylZ(0.33, 0.5, dark, 3.85, 0.62, z0, 12);
    cylZ(0.27, 0.03, green, 3.85, 0.62, z0 + sd*0.26, 10);
    cylZ(0.1, 0.62, steel, 3.85, 0.62, z0 - sd*0.06, 8);
    add(box(0.32, 0.22, 0.2), dark, 3.75, 0.7, sd*0.98);
    // rear drive sprocket: toothed rings + hub + final-drive housing
    const gs = new THREE.Shape();
    for(let i = 0; i < 26; i++){ const a = i/26*PI*2, rr = i % 2 ? 0.37 : 0.43; const px = Math.cos(a)*rr, py = Math.sin(a)*rr; i ? gs.lineTo(px, py) : gs.moveTo(px, py); }
    const gg = new THREE.ExtrudeGeometry(gs, {depth: 0.09, bevelEnabled: false}); gg.translate(0, 0, -0.045);
    add(gg, steel, -3.8, 0.62, z0 - sd*0.18);
    add(gg, steel, -3.8, 0.62, z0 + sd*0.18);
    cylZ(0.3, 0.32, green, -3.8, 0.62, z0, 12);
    cylZ(0.16, 0.1, steel, -3.8, 0.62, z0 + sd*0.22, 8);
    cylZ(0.24, 0.3, dark, -3.8, 0.66, sd*0.98, 10);
    // return rollers on stub axles
    [1.6, -0.35, -2.25].forEach(x => {
      cylZ(0.1, 0.44, rubber, x, 0.89, z0, 8);
      add(box(0.12, 0.12, 0.2), dark, x, 0.89, sd*1.0);
    });
  }
  runningGear(-1); runningGear(1);

  // ---- tall side skirts with Malachit-style ERA modules and stepped lower edge ----
  [-1, 1].forEach(sd => {
    const zb = sd*1.68;
    extrude([[-4.15,1.6],[3.72,1.6],[4.12,1.0],[3.88,0.46],[-0.5,0.46],[-0.5,0.6],[-2.45,0.6],[-2.45,0.73],[-4.15,0.73]], 0.06, C, zb, undefined, 0.02).name = 'skirt';
    // front 5 ERA modules: two angular blocks each, bolt heads, team stripe
    for(let i = 0; i < 5; i++){
      const x = 3.25 - i*0.86, w = 0.82;
      const top = add(box(w, 0.56, 0.1, 0.04), C, x, 1.3, sd*1.755);
      const bot = add(box(w, 0.48, 0.09, 0.04), C, x, 0.74, sd*1.75);
      bot.rotation.x = sd*0.06;
      add(box(w - 0.06, 0.15, 0.02), team, x, 1.27, sd*1.815).name = 'stripe';
      add(box(0.06, 0.06, 0.03), seam, x - w/2 + 0.09, 1.52, sd*1.81);
      add(box(0.06, 0.06, 0.03), seam, x + w/2 - 0.09, 1.52, sd*1.81);
      add(box(w - 0.22, 0.03, 0.02), seam, x, 0.6, sd*1.8);
    }
    // dark joint lines between the ERA modules
    for(let i = 0; i < 6; i++) add(box(0.035, 1.02, 0.02), seam, 3.25 + 0.43 - i*0.86, 1.05, sd*1.79);
    // rear plain armour plates, lower edge stepping up toward the sprocket
    [[-0.98, 0.6], [-1.96, 0.6], [-2.9, 0.73], [-3.7, 0.73]].forEach(([x, yb], i) => {
      const w = i < 2 ? 0.92 : (i === 2 ? 0.88 : 0.86), h = 1.58 - yb;
      add(box(w, h, 0.05, 0.02), C, x, yb + h/2 + 0.01, sd*1.735);
      add(box(w - 0.06, 0.15, 0.02), team, x, 1.27, sd*1.77).name = 'stripe';
      add(box(w - 0.24, 0.03, 0.02), seam, x, yb + 0.14, sd*1.765);
      add(box(0.06, 0.06, 0.03), seam, x - w/2 + 0.1, 1.5, sd*1.765);
      add(box(0.06, 0.06, 0.03), seam, x + w/2 - 0.1, 1.5, sd*1.765);
    });
    // angled nose piece of the skirt over the idler
    const f = add(box(0.42, 0.42, 0.09, 0.03), C, 3.88, 1.08, sd*1.74); f.rotation.z = -0.95;
    add(box(0.06, 0.5, 0.2), rubber, -4.18, 0.95, sd*1.68);              // rear skirt flap
  });

  // ======================= TURRET (unmanned) =======================
  const T = group(-0.75, ROOF, 0);
  add(cyl(1.25, 1.28, 0.12, 16), dark, 0, 0.06, 0, T);                        // turret ring
  // flat, wide faceted body
  frustum(
    [[2.2,-0.6],[2.2,0.6],[1.6,1.45],[-2.0,1.5],[-2.2,1.3],[-2.2,-1.3],[-2.0,-1.5],[1.6,-1.45]],
    [[1.7,-0.5],[1.7,0.5],[1.2,1.35],[-1.9,1.42],[-2.1,1.22],[-2.1,-1.22],[-1.9,-1.42],[1.2,-1.35]],
    0.1, 0.78, C, T).name = 'turret';
  // roof plate with access panels
  plate([[1.55,-0.45],[1.55,0.45],[1.1,1.25],[-1.8,1.32],[-2.0,1.15],[-2.0,-1.15],[-1.8,-1.32],[1.1,-1.25]], 0.77, 0.81, C, T, 0.02);
  [[0.3,0],[-1.2,0]].forEach(([x]) => add(box(0.03, 0.02, 2.3), seam, x, 0.815, 0, T));
  add(box(0.9, 0.02, 0.03), seam, -0.45, 0.815, -0.95, T);
  // cheek armour boxes either side of the gun slot
  [-1, 1].forEach(sd => {
    frustum(
      [[2.38,sd*0.3],[2.38,sd*0.98],[1.6,sd*1.43],[1.6,sd*0.3]],
      [[1.98,sd*0.3],[1.98,sd*0.92],[1.35,sd*1.3],[1.35,sd*0.3]],
      0.12, 0.72, C, T);
    // armour plate seam lines on cheek faces
    const s = add(box(0.03, 0.02, 0.6), seam, 2.2, 0.42, sd*0.62, T); s.rotation.z = 0.62;
  });
  // gun slot recess and mantlet
  add(box(0.5, 0.36, 0.56), dark, 1.95, 0.42, 0, T);
  add(box(0.22, 0.24, 0.36), steel, 2.25, 0.42, 0, T);
  add(box(0.1, 0.06, 0.6), C, 2.1, 0.66, 0, T);                                // slot brow

  // ---- 125 mm 2A82 gun with thermal sleeve ----
  cylX(0.12, 0.5, steel, 2.5, 0.42, 0, 12, T);
  cylX(0.105, 4.65, green, 4.9, 0.42, 0, 12, T);                               // sleeve
  [3.2, 4.4, 5.6, 6.7].forEach(x => cylX(0.122, 0.07, steel, x, 0.42, 0, 12, T));   // clamps
  cylX(0.08, 0.3, steel, 7.15, 0.42, 0, 10, T);                                // muzzle
  cylX(0.095, 0.06, steel, 7.28, 0.42, 0, 10, T);
  add(box(0.14, 0.08, 0.08), steel, 7.02, 0.535, 0, T);                        // muzzle reference sensor
  add(box(0.14, 0.1, 0.06), dark, 2.42, 0.6, 0.2, T);                          // coax port

  // ---- Afganit APS: hard-kill launcher rows along the turret base ----
  [-1, 1].forEach(sd => {
    add(box(1.7, 0.2, 0.18), C, 0.2, 0.22, sd*1.55, T);                        // cradle
    add(box(1.7, 0.04, 0.22), steel, 0.2, 0.33, sd*1.57, T);
    for(let i = 0; i < 5; i++){
      const t = add(cyl(0.075, 0.075, 0.42, 10), dark, -0.45 + i*0.32, 0.42, sd*1.62, T);
      t.rotation.order = 'YXZ'; t.rotation.y = sd*0.35; t.rotation.x = sd*(PI/2 - 0.25);
      t.position.y = 0.43;
    }
    // second row: smaller tubes in a box behind
    add(box(1.1, 0.24, 0.16), C, -1.25, 0.24, sd*1.57, T);
    for(let i = 0; i < 6; i++){
      const t = add(cyl(0.05, 0.05, 0.22, 8), dark, -1.68 + i*0.17, 0.25, sd*1.66, T);
      t.rotation.x = sd*PI/2;
    }
    // AESA radar panels at the four turret corners
    const fp = add(box(0.08, 0.42, 0.5, 0.02), C, 1.42, 0.48, sd*1.46, T); fp.rotation.y = -sd*PI/4;
    const ff = add(box(0.03, 0.32, 0.4), dark, 1.47, 0.48, sd*1.51, T); ff.rotation.y = -sd*PI/4;
    const rp = add(box(0.08, 0.42, 0.5, 0.02), C, -2.1, 0.48, sd*1.42, T); rp.rotation.y = -sd*3*PI/4;
    const rf = add(box(0.03, 0.32, 0.4), dark, -2.15, 0.48, sd*1.47, T); rf.rotation.y = -sd*3*PI/4;
    // UV/laser warning sensor domes beside the radars
    add(cyl(0.06, 0.08, 0.08, 8), steel, 1.0, 0.85, sd*1.18, T);
    add(cyl(0.06, 0.08, 0.08, 8), steel, -1.7, 0.85, sd*1.18, T);
    // team stripe following the sloped turret side
    const st = add(box(2.5, 0.16, 0.03), team, -0.45, 0.6, sd*1.455, T); st.rotation.x = -sd*0.117; st.name = 'stripe';
    // soft-kill smoke launcher clusters on the roof rear corners
    const gL = group(-1.45, 0.81, sd*0.95, T); gL.rotation.y = sd*0.35;
    add(cyl(0.22, 0.24, 0.08, 10), dark, 0, 0.04, 0, gL);
    add(box(0.36, 0.18, 0.4), C, 0, 0.16, 0, gL);
    for(let i = 0; i < 6; i++){
      const t = add(cyl(0.045, 0.045, 0.26, 8), dark, -0.1 + (i % 3)*0.1, 0.3, -0.1 + Math.floor(i/3)*0.2, gL);
      t.rotation.z = 0.45; t.rotation.x = sd*0.4;
    }
    // lifting eyes
    [1.0, -1.6].forEach(x => { const e = add(new THREE.TorusGeometry(0.05, 0.018, 4, 6), steel, x, 0.85, sd*0.7, T); e.rotation.y = PI/2; });
    // side stowage bins on the turret rear sides
    add(box(0.7, 0.3, 0.1), C, -1.3, 0.62, sd*1.4, T).rotation.x = -sd*0.117;
  });

  // ---- gunner's sight (right front roof) in an armoured box with doors ----
  add(box(0.6, 0.38, 0.46), C, 1.0, 1.0, 0.62, T);
  add(box(0.04, 0.22, 0.32), glass, 1.31, 1.0, 0.62, T);
  add(box(0.3, 0.04, 0.5), C, 1.2, 1.21, 0.62, T);                             // hood
  const d1 = add(box(0.05, 0.28, 0.12), C, 1.33, 1.0, 0.39, T); d1.rotation.y = 0.6;  // open doors
  const d2 = add(box(0.05, 0.28, 0.12), C, 1.33, 1.0, 0.85, T); d2.rotation.y = -0.6;

  // ---- commander's panoramic sight (left) on a pedestal ----
  add(box(0.5, 0.22, 0.5), C, 0.45, 0.92, -0.6, T);
  add(cyl(0.2, 0.22, 0.2, 10), dark, 0.45, 1.12, -0.6, T);
  add(box(0.46, 0.36, 0.44), C, 0.45, 1.39, -0.6, T);
  add(box(0.04, 0.2, 0.3), glass, 0.69, 1.4, -0.6, T);
  add(box(0.04, 0.14, 0.2), glass, 0.21, 1.4, -0.6, T);
  add(box(0.38, 0.05, 0.38), steel, 0.45, 1.59, -0.6, T);

  // ---- remote weapon station with 12.7 mm Kord ----
  add(cyl(0.3, 0.32, 0.1, 12), dark, -0.75, 0.86, 0.2, T);
  add(box(0.55, 0.32, 0.44), C, -0.75, 1.07, 0.2, T);
  add(box(0.3, 0.22, 0.12), C, -0.65, 1.12, 0.48, T);                          // gun cradle
  cylX(0.03, 1.1, steel, -0.05, 1.14, 0.48, 6, T);                             // barrel
  cylX(0.045, 0.12, steel, 0.52, 1.14, 0.48, 6, T);                            // flash hider
  add(box(0.32, 0.2, 0.16), green, -0.82, 1.06, 0.6, T);                       // ammo box
  add(box(0.2, 0.16, 0.18), C, -0.6, 1.31, 0.12, T);                           // sight head
  add(box(0.03, 0.1, 0.14), glass, -0.49, 1.31, 0.12, T);

  // ---- antennas, meteo mast, bustle ----
  [[-1.85,-0.55],[-1.85,0.55]].forEach(([x,z]) => {
    add(cyl(0.07, 0.08, 0.12, 8), steel, x, 0.87, z, T);
    add(cyl(0.012, 0.016, 1.5, 4), M(0x111111), x, 1.68, z, T);
  });
  add(cyl(0.02, 0.025, 0.42, 5), steel, -1.65, 1.02, 0, T);
  add(box(0.14, 0.07, 0.07), steel, -1.65, 1.24, 0, T);
  // rear bustle stowage basket
  add(box(0.42, 0.42, 2.1), C, -2.35, 0.42, 0, T);
  [-0.6, 0.6].forEach(z => add(box(0.05, 0.36, 0.05), steel, -2.58, 0.42, z, T));
  add(box(0.05, 0.05, 2.1), steel, -2.58, 0.62, 0, T);
  add(box(0.34, 0.2, 0.7), K.mats.canvas, -2.36, 0.72, 0.42, T);
  add(box(0.3, 0.17, 0.55), M(0x6b5a3c), -2.36, 0.7, -0.45, T);
  [0.2, 0.62, -0.25, -0.65].forEach(z => add(box(0.36, 0.24, 0.03), rubber, -2.36, 0.72, z, T));
  // tactical number plate on the bustle rear (team colour)
  add(box(0.03, 0.2, 0.55), team, -2.575, 0.42, 0, T);

  // ---- project the camo in world space so the pattern flows continuously across parts ----
  K.root.updateMatrixWorld(true);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  K.root.traverse(o => {
    if(!o.isMesh || o.material !== C) return;
    if(o.geometry.index) o.geometry = o.geometry.toNonIndexed();
    const g = o.geometry, p = g.attributes.position, uv = new Float32Array(p.count*2), W = [a, b, c];
    for(let f = 0; f < p.count; f += 3){
      for(let k = 0; k < 3; k++) W[k].fromBufferAttribute(p, f+k).applyMatrix4(o.matrixWorld);
      e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2);
      const ax = Math.abs(e1.x), ay = Math.abs(e1.y), az = Math.abs(e1.z);
      for(let k = 0; k < 3; k++){
        const w = W[k]; let u, v;
        if(ay >= ax && ay >= az){ u = w.x; v = w.z; }
        else if(ax >= az){ u = w.z; v = w.y; }
        else { u = w.x; v = w.y; }
        uv[(f+k)*2] = u; uv[(f+k)*2+1] = v;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  });
}});
