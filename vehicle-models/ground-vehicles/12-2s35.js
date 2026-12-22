// 2S35 Koalitsiya-SV — 152 mm self-propelled howitzer with an unmanned, heavily faceted turret.
// Built from scratch. Axes: +X front, +Y up, +Z right. Engine and crew capsule at the front, sprocket at the front.
registerVehicle({ id:'2s35', nation:'Russia', name:'2S35 Koalitsiya-SV', role:'152 mm self-propelled howitzer (automated turret)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI;

  // ---------- angular "splinter" camouflage (green / sand / dark brown), drawn on a canvas ----------
  function splinterTex(){
    let s = 4111; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
    const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d');
    g.fillStyle = '#56613a'; g.fillRect(0, 0, n, n);
    const shard = (col, count, len0, len1, w0, w1) => {
      g.fillStyle = col;
      for(let k=0;k<count;k++){
        const cx = r()*n, cy = r()*n, a = -0.55 + (r()-0.5)*0.9;     // mostly diagonal shards
        const L = len0 + r()*(len1-len0), W = w0 + r()*(w1-w0);
        const ca = Math.cos(a), sa = Math.sin(a);
        // 5–6 vertex angular polygon along the shard axis
        const local = [[-L/2, -W*0.2], [-L*0.15, -W*(0.5+r()*0.4)], [L*0.3, -W*(0.3+r()*0.4)], [L/2, W*(r()-0.5)*0.4],
                       [L*0.2, W*(0.4+r()*0.5)], [-L*0.3, W*(0.3+r()*0.4)]];
        for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){
          g.beginPath();
          local.forEach(([u,v],i) => { const x = cx+ox+u*ca-v*sa, y = cy+oy+u*sa+v*ca; i ? g.lineTo(x,y) : g.moveTo(x,y); });
          g.closePath(); g.fill();
        }
      }
    };
    shard('#a4936a', 15, 120, 230, 40, 80);   // sand
    shard('#3f3326', 17, 90, 190, 26, 58);    // dark brown
    shard('#56613a', 7, 60, 120, 18, 34);     // green cuts back into the other two
    const img = g.getImageData(0,0,n,n);
    for(let i=0;i<img.data.length;i+=4){ const v = 0.93 + r()*0.07; img.data[i]*=v; img.data[i+1]*=v; img.data[i+2]*=v; }
    g.putImageData(img,0,0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.repeat.set(0.21, 0.21);
    return t;
  }
  const CAMO = M(0xffffff, {map:splinterTex(), vertexColors:true}); CAMO.userData.ao = true;
  const GREEN  = paint(0x535e37);                // plain green for wheels, small parts
  const GREEN2 = paint(0x48522f);                // slightly darker green
  const SEAM   = M(0x2e3322);                    // engraved grooves / panel seams
  const BOLT   = M(0x3a4128);
  const TRK    = mats.track, PAD = mats.pad, STEEL = mats.steel, DARK = mats.dark, RUB = mats.rubber;
  const TEAM = mats.team, GLASS = mats.glass, LAMP = mats.lamp;
  const WHITE = M(0xe8e4d8);

  // geometry helpers
  const cylX = (r1, r2, len, seg=12) => { const g = cyl(r1, r2, len, seg); g.rotateZ(-PI/2); return g; };   // axis along +X (r1 at +X end)
  const cylZ = (r1, r2, len, seg=12) => { const g = cyl(r1, r2, len, seg); g.rotateX(PI/2); return g; };    // axis along Z
  const rot = (m, x=0, y=0, z=0) => { m.rotation.set(x, y, z); return m; };

  // ======================================================================
  // HULL
  // ======================================================================
  // lower hull between the tracks
  extrude([[-3.9,0.42],[3.3,0.42],[4.0,1.12],[4.0,1.25],[-3.96,1.25],[-3.98,0.62]], 2.2, CAMO, 0);
  // upper hull / fender superstructure spanning the tracks (sloped glacis at the front)
  extrude([[-3.96,1.15],[3.98,1.15],[4.04,1.25],[2.95,1.86],[-3.86,1.86],[-3.98,1.72]], 3.5, CAMO, 0);
  // glacis helpers
  const GA = Math.atan2(0.61, 1.09);                                   // glacis slope angle
  const gy = x => 1.25 + (4.04 - x) * (0.61/1.09);
  const onGlacis = (geo, mat, x, z, h) => rot(add(geo, mat, x + Math.sin(GA)*h, gy(x) + Math.cos(GA)*h, z), 0, 0, -GA);
  // glacis add-on armour plates (two halves, a split seam between)
  [-0.82, 0.82].forEach(z => onGlacis(box(0.95, 0.05, 1.5, 0.02), CAMO, 3.55, z, 0.03));
  onGlacis(box(0.95, 0.02, 0.08), SEAM, 3.55, 0, 0.01);
  // lower glacis bolt row + tow hooks
  for(let i=0;i<6;i++) rot(add(box(0.08,0.08,0.06), BOLT, 3.67, 0.78, -1.0 + i*0.4), 0, 0, -0.78);
  [-0.75, 0.75].forEach(z => {
    add(box(0.18, 0.22, 0.16), STEEL, 3.62, 0.62, z);
    rot(add(new THREE.TorusGeometry(0.1, 0.03, 5, 10, PI), STEEL, 3.74, 0.56, z), PI/2, 0, -PI/2);
  });
  // splash board ridge across the glacis
  onGlacis(box(0.08, 0.1, 3.0), CAMO, 3.12, 0, 0.05);
  // front tactical number plate (white) + team plate
  onGlacis(box(0.26, 0.02, 0.5), WHITE, 3.92, -0.55, 0.06);
  onGlacis(box(0.26, 0.02, 0.36), TEAM, 3.92, 0.55, 0.06);
  // spare track links on the glacis (four, on brackets)
  [-1.35, -1.05, 1.05, 1.35].forEach(z => {
    onGlacis(box(0.62, 0.06, 0.26, 0.02), TRK, 3.5, z, 0.08);
    onGlacis(box(0.66, 0.035, 0.04, 0.01), STEEL, 3.5, z, 0.12);
  });

  // headlights in wire guards on the glacis corners
  [-1.48, 1.48].forEach(z => {
    const s = Math.sign(z);
    onGlacis(box(0.16, 0.06, 0.34), STEEL, 3.92, z, 0.05);                     // base plate
    const hx = 3.9, hy = gy(3.9) + 0.14;
    add(box(0.16, 0.16, 0.16), DARK, hx, hy, z - s*0.07);                         // head lamp
    add(box(0.02, 0.11, 0.11), LAMP, hx + 0.085, hy, z - s*0.07);
    add(box(0.1, 0.1, 0.1), DARK, hx - 0.02, hy - 0.02, z + s*0.09);              // convoy / marker light
    add(box(0.02, 0.06, 0.06), mats.red, hx + 0.035, hy - 0.02, z + s*0.09);
    // guard cage: two hoops + a top bar
    [z - s*0.17, z + s*0.15].forEach(zz => rot(add(new THREE.TorusGeometry(0.13, 0.014, 4, 8, PI), STEEL, hx - 0.03, hy - 0.08, zz), 0, 0, -0.35));
    add(box(0.025, 0.025, 0.36), STEEL, hx + 0.02, hy + 0.1, z - s*0.01);
  });

  // ----- crew capsule at the front: three hatches with periscopes -----
  [[-0.9, 'cmd'], [0, 'drv'], [0.9, 'gnr']].forEach(([z, who]) => {
    const hx = 2.42;
    add(cyl(0.36, 0.38, 0.07, 10), GREEN2, hx, 1.89, z);                     // hatch ring
    add(cyl(0.31, 0.32, 0.06, 10), CAMO, hx, 1.95, z);                       // hatch lid
    add(box(0.05, 0.05, 0.26), STEEL, hx - 0.12, 2.0, z);                    // grab handle
    add(box(0.12, 0.06, 0.1), STEEL, hx - 0.33, 1.95, z);                   // hinge
    // periscopes in front of each hatch
    const np = who === 'drv' ? 3 : 2;
    for(let i=0;i<np;i++){
      const pz = z + (i - (np-1)/2) * 0.26;
      add(box(0.16, 0.14, 0.2), DARK, 2.86, 1.9, pz);
      rot(add(box(0.02, 0.07, 0.15), GLASS, 2.94, 1.92, pz), 0, 0, -0.5);
    }
  });
  // crew roof panel seams
  add(box(0.03, 0.02, 3.2), SEAM, 2.02, 1.865, 0);
  add(box(0.03, 0.02, 3.2), SEAM, 2.88, 1.865, 0);

  // ----- engine deck grilles behind the capsule (engine is in front) -----
  [-1.0, 1.0].forEach(z => {
    add(box(0.46, 0.05, 0.8), GREEN2, 1.76, 1.88, z);
    for(let i=0;i<3;i++) add(box(0.04, 0.04, 0.72), DARK, 1.62 + i*0.14, 1.92, z);
  });
  // exhaust louvre box on the left front fender (engine at front-left)
  add(box(0.7, 0.32, 0.22), GREEN2, 2.25, 1.68, -1.84);
  for(let i=0;i<4;i++) add(box(0.6, 0.03, 0.05), DARK, 2.25, 1.57 + i*0.075, -1.96);
  add(box(0.74, 0.04, 0.26), STEEL, 2.25, 1.86, -1.84);

  // ----- hull side roof strip: tow cables, tools, stowage -----
  [-1, 1].forEach(s => {
    const z = s * 1.6;
    // tow cable along the roof edge, with eyes and clamps
    add(cylX(0.035, 0.035, 3.6, 6), STEEL, -1.4, 1.9, z);
    [0.4, -3.2].forEach((x, i) => rot(add(new THREE.TorusGeometry(0.08, 0.025, 4, 8), STEEL, x + (i ? -0.1 : 0.1), 1.9, z), PI/2, 0, 0));
    [-0.4, -1.4, -2.4].forEach(x => add(box(0.06, 0.08, 0.12), GREEN2, x, 1.9, z));
    // second cable on the side face
    add(cylX(0.03, 0.03, 2.4, 6), STEEL, 0.4, 1.5, s * 1.77);
    [1.4, 0.4, -0.6].forEach(x => add(box(0.06, 0.1, 0.06), STEEL, x, 1.5, s * 1.755));
  });
  // tools on the right roof strip: shovel, crowbar
  add(box(1.0, 0.04, 0.06), mats.brass, 0.7, 1.89, 1.42);                  // shovel handle
  add(box(0.3, 0.03, 0.22), STEEL, 1.3, 1.89, 1.42);                       // shovel blade
  add(box(1.5, 0.04, 0.05), STEEL, -2.9, 1.89, 1.42);                      // crowbar
  [-2.4, -3.4].forEach(x => add(box(0.05, 0.06, 0.1), DARK, x, 1.9, 1.42));
  // axe + sledgehammer on the left
  add(box(0.8, 0.04, 0.05), mats.brass, 0.7, 1.89, -1.42);
  add(box(0.12, 0.05, 0.2), STEEL, 1.12, 1.89, -1.42);
  add(box(0.9, 0.04, 0.05), mats.brass, -3.0, 1.89, -1.42);
  add(box(0.16, 0.1, 0.1), STEEL, -2.52, 1.9, -1.42);

  // fender stowage boxes on the side faces (rear quarter)
  [-1, 1].forEach(s => {
    [-2.0, -3.0].forEach(x => {
      add(box(0.85, 0.42, 0.14), GREEN, x, 1.5, s * 1.81);
      add(box(0.7, 0.03, 0.02), SEAM, x, 1.62, s * 1.885);
      add(box(0.06, 0.1, 0.04), STEEL, x, 1.5, s * 1.885);
    });
  });

  // ======================================================================
  // RUNNING GEAR (7 road wheels per side, sprocket FRONT, idler REAR)
  // ======================================================================
  const TZ = 1.45, TW = 0.56;
  const wheelX = [2.62, 1.72, 0.82, -0.08, -0.98, -1.88, -2.78];
  const seg = (a, b, z) => {
    const dx = b[0]-a[0], dy = b[1]-a[1], L = Math.hypot(dx, dy);
    return rot(add(box(L + 0.04, 0.08, TW, 0.02), TRK, (a[0]+b[0])/2, (a[1]+b[1])/2, z), 0, 0, Math.atan2(dy, dx));
  };
  const SP = [3.55, 0.62], ID = [-3.62, 0.6];
  [-1, 1].forEach(s => {
    const z = s * TZ, out = s * (TZ + TW/2);
    // track runs
    seg([-3.0, 0.04], [2.92, 0.04], z);
    seg([2.92, 0.04], [3.86, 0.42], z);
    seg([3.55, 1.0], [-3.62, 0.97], z);
    seg([-3.0, 0.04], [-3.93, 0.44], z);
    add(cylZ(0.41, 0.41, TW, 14), TRK, SP[0], SP[1], z);                      // wrap round sprocket
    add(cylZ(0.39, 0.39, TW, 14), TRK, ID[0], ID[1], z);                      // wrap round idler
    // track end-connectors along the visible outer edge
    for(let x = -2.9; x <= 2.85; x += 0.24) add(box(0.06, 0.07, 0.04), PAD, x, 0.045, out);
    for(let k=1;k<4;k++){ const t = k/4; add(box(0.06, 0.07, 0.04), PAD, 2.92 + 0.94*t, 0.04 + 0.38*t, out); add(box(0.06, 0.07, 0.04), PAD, -3.0 - 0.93*t, 0.04 + 0.4*t, out); }
    // road wheels: axle, tyre, disc, hub
    wheelX.forEach(x => {
      add(cylZ(0.08, 0.08, 0.3, 8), STEEL, x, 0.44, s * 1.17);
      add(cylZ(0.36, 0.36, 0.52, 14), RUB, x, 0.44, z);
      add(cylZ(0.29, 0.29, 0.54, 14), GREEN, x, 0.44, z);
      add(cylZ(0.1, 0.12, 0.08, 8), STEEL, x, 0.44, s * (TZ + 0.29));
    });
    // drive sprocket (front): toothed disc + hub
    add(cylZ(0.34, 0.34, 0.08, 14), GREEN2, SP[0], SP[1], s * (TZ + 0.3));
    for(let i=0;i<10;i++){
      const a = i/10*PI*2;
      rot(add(box(0.08, 0.1, 0.07), STEEL, SP[0] + Math.cos(a)*0.4, SP[1] + Math.sin(a)*0.4, s * (TZ + 0.3)), 0, 0, a);
    }
    add(cylZ(0.13, 0.15, 0.14, 8), STEEL, SP[0], SP[1], s * (TZ + 0.36));
    add(cylZ(0.12, 0.12, 0.34, 8), STEEL, SP[0], SP[1], s * 1.2);              // final drive housing to hull
    // idler (rear) + tensioner crank
    add(cylZ(0.31, 0.31, 0.58, 14), GREEN, ID[0], ID[1], z);
    add(cylZ(0.1, 0.12, 0.1, 8), STEEL, ID[0], ID[1], s * (TZ + 0.32));
    rot(add(box(0.42, 0.12, 0.1), STEEL, ID[0] + 0.2, ID[1] + 0.05, s * 1.14), 0, 0, 0.25);
    // return rollers
    [2.15, 0.35, -1.45].forEach(x => {
      add(cylZ(0.09, 0.09, 0.3, 10), RUB, x, 0.85, z);
      add(cylZ(0.04, 0.04, 0.3, 6), STEEL, x, 0.85, s * 1.2);
    });
  });

  // ======================================================================
  // SIDE SKIRTS with team stripes
  // ======================================================================
  const SKZ = 1.77, panels = 7, x0 = -3.88, x1 = 3.4, pw = (x1 - x0) / panels;
  [-1, 1].forEach(s => {
    const z = s * SKZ, f = s * 0.04;
    for(let i=0;i<panels;i++){
      const cx = x0 + pw * (i + 0.5);
      add(box(pw - 0.03, 0.6, 0.06, 0.02), CAMO, cx, 0.9, z);
      add(box(pw - 0.24, 0.03, 0.02), SEAM, cx, 0.68, z + f);                 // groove
      add(box(pw - 0.1, 0.17, 0.02), TEAM, cx, 0.98, z + f);                  // team stripe segment
      add(box(0.06, 0.06, 0.03), BOLT, cx - pw/2 + 0.1, 1.15, z + f);
      add(box(0.06, 0.06, 0.03), BOLT, cx + pw/2 - 0.1, 1.15, z + f);
    }
    // rubber flap strip below the panels
    add(box(x1 - x0, 0.12, 0.03), RUB, (x0 + x1)/2, 0.56, z);
    // angled front skirt section over the sprocket + mudguard
    rot(add(box(0.62, 0.5, 0.06, 0.02), CAMO, 3.66, 0.96, z), 0, 0, -0.45);
    rot(add(box(0.5, 0.15, 0.02), TEAM, 3.66, 1.0, z + f), 0, 0, -0.45);
    rot(add(box(0.6, 0.05, 0.6), CAMO, 4.12, 1.12, s * 1.46), 0, 0, -0.35);     // front mudguard over sprocket
    // rear mudflap
    add(box(0.05, 0.5, 0.58), RUB, -3.93, 0.9, s * 1.46);
    add(box(0.08, 0.05, 0.6), STEEL, -3.93, 1.17, s * 1.46);
  });

  // ======================================================================
  // HULL REAR: slat armour cage
  // ======================================================================
  add(box(0.08, 1.1, 3.0), GREEN2, -3.98, 1.15, 0);                           // rear plate doubler
  [[-1.55, 0.7], [-0.52, 0.7], [0.52, 0.7], [1.55, 0.7], [-1.55, 1.5], [-0.52, 1.5], [0.52, 1.5], [1.55, 1.5]]
    .forEach(([z, y]) => add(box(0.36, 0.05, 0.05), STEEL, -4.18, y, z));     // brackets
  [-1.55, -0.52, 0.52, 1.55].forEach(z => add(box(0.05, 1.2, 0.06), STEEL, -4.36, 1.12, z));   // posts
  for(let i=0;i<8;i++) add(box(0.04, 0.035, 3.3), GREEN2, -4.39, 0.58 + i*0.155, 0);           // slats
  // rear lights (on brackets beside the cage)
  [-1, 1].forEach(s => {
    add(box(0.2, 0.08, 0.08), STEEL, -4.05, 1.6, s * 1.68);
    add(box(0.06, 0.1, 0.16), DARK, -4.16, 1.6, s * 1.68);
    add(box(0.02, 0.06, 0.06), mats.red, -4.2, 1.6, s * 1.72);
  });

  // ======================================================================
  // TURRET (large, unmanned, faceted)
  // ======================================================================
  const T = group(0, 0, 0);
  const lowBot = [[1.42,-0.95],[0.75,-1.42],[-3.85,-1.42],[-4.05,-1.18],[-4.05,1.18],[-3.85,1.42],[0.75,1.42],[1.42,0.95]];
  const lowTop = [[1.55,-0.95],[0.6,-1.6],[-3.95,-1.6],[-4.2,-1.3],[-4.2,1.3],[-3.95,1.6],[0.6,1.6],[1.55,0.95]];
  const upBot  = [[1.45,-0.9],[0.55,-1.52],[-3.88,-1.52],[-4.12,-1.24],[-4.12,1.24],[-3.88,1.52],[0.55,1.52],[1.45,0.9]];
  const upTop  = [[0.75,-0.72],[0.1,-1.28],[-3.7,-1.28],[-3.95,-1.02],[-3.95,1.02],[-3.7,1.28],[0.1,1.28],[0.75,0.72]];
  add(cyl(1.25, 1.3, 0.1, 16), GREEN2, -1.3, 1.9, 0, T);                     // turret ring collar
  frustum(lowBot, lowTop, 1.9, 2.6, CAMO, T);
  frustum(upBot, upTop, 2.6, 3.3, CAMO, T);
  // raised roof armour plate, chamfered
  frustum([[0.6,-0.65],[0.05,-1.18],[-3.6,-1.18],[-3.85,-0.95],[-3.85,0.95],[-3.6,1.18],[0.05,1.18],[0.6,0.65]],
          [[0.5,-0.6],[0.0,-1.1],[-3.55,-1.1],[-3.78,-0.9],[-3.78,0.9],[-3.55,1.1],[0.0,1.1],[0.5,0.6]], 3.29, 3.36, CAMO, T);
  const ROOF = 3.36;

  // side-face helpers
  const A1 = Math.atan2(0.18, 0.7), A2 = Math.atan2(0.24, 0.7);
  const zl = y => 1.42 + 0.18 * (y - 1.9) / 0.7;          // lower face (flares out)
  const zu = y => 1.52 - 0.24 * (y - 2.6) / 0.7;          // upper face (slopes in)
  const onLow = (geo, mat, x, y, s, d) => rot(add(geo, mat, x, y, s * (zl(y) + d), T), s * A1, 0, 0);
  const onUp  = (geo, mat, x, y, s, d) => rot(add(geo, mat, x, y, s * (zu(y) + d), T), -s * A2, 0, 0);

  [-1, 1].forEach(s => {
    // ---- long team bands on the upper sloped side faces (3 segments) ----
    [[-2.95, 1.4], [-1.45, 1.4], [-0.15, 0.95]].forEach(([x, L]) => onUp(box(L, 0.2, 0.03), TEAM, x, 2.86, s, 0.0));
    // horizontal seam line between lower and upper facets
    onLow(box(4.3, 0.03, 0.03), SEAM, -1.7, 2.56, s, 0.0);
    // ---- side access hatch on the lower face ----
    onLow(box(0.75, 0.5, 0.04, 0.02), GREEN2, 0.0, 2.25, s, 0.0);
    onLow(box(0.62, 0.38, 0.04, 0.02), CAMO, 0.0, 2.25, s, 0.03);
    onLow(box(0.22, 0.04, 0.05), STEEL, 0.0, 2.18, s, 0.06);                  // handle
    [-0.27, 0.27].forEach(dx => onLow(box(0.1, 0.07, 0.07), STEEL, dx, 2.47, s, 0.03));   // hinges
    // ---- stowage boxes on the lower faces ----
    [-1.05, -2.05, -3.15].forEach((x, i) => {
      const L = i === 2 ? 0.95 : 0.85;
      onLow(box(L, 0.5, 0.3), GREEN, x, 2.22, s, 0.12);
      onLow(box(L - 0.1, 0.03, 0.02), SEAM, x, 2.38, s, 0.28);
      onLow(box(0.06, 0.09, 0.04), STEEL, x - L*0.28, 2.27, s, 0.28);
      onLow(box(0.06, 0.09, 0.04), STEEL, x + L*0.28, 2.27, s, 0.28);
    });
    // ---- grab handles on the upper face ----
    [0.0, -1.0, -2.2, -3.3].forEach(x => onUp(new THREE.TorusGeometry(0.1, 0.018, 4, 8, PI), STEEL, x, 3.12, s, 0.0));
    // ---- smoke grenade launcher banks on the front chamfer facets ----
    const bank = group(0.97, 2.74, s * 1.2, T); bank.rotation.y = -s * Math.atan2(0.95, 0.65);
    add(box(0.2, 0.34, 0.66), STEEL, 0, -0.02, 0, bank);   // mounting block on the facet
    for(let r=0;r<2;r++) for(let c=0;c<3;c++){
      const tube = add(cylX(0.055, 0.055, 0.32, 8), DARK, 0.18, -0.1 + r*0.16, -0.2 + c*0.2, bank);
      tube.rotation.z = 0.35;
      add(cylX(0.045, 0.045, 0.02, 8), BOLT, 0.33, -0.05 + r*0.16, -0.2 + c*0.2, bank).rotation.z = 0.35;
    }
  });

  // front facet bolts + applique edges
  [-1, 1].forEach(s => {
    for(let i=0;i<3;i++){
      const t = (i + 0.5) / 3;
      add(box(0.07, 0.07, 0.07), BOLT, 1.467 - 0.74*t, 2.06, s * (0.975 + 0.51*t), T);
    }
  });

  // ---- rear bustle stowage rack ----
  add(box(0.6, 0.05, 2.4), STEEL, -4.36, 2.1, 0, T);
  add(box(0.05, 0.05, 2.4), STEEL, -4.64, 2.75, 0, T);
  [-1.15, -0.4, 0.4, 1.15].forEach(z => add(box(0.05, 0.68, 0.05), STEEL, -4.64, 2.43, z, T));
  [-1.17, 1.17].forEach(z => add(box(0.5, 0.05, 0.05), STEEL, -4.4, 2.75, z, T));
  add(cylZ(0.18, 0.18, 2.1, 10), mats.canvas, -4.4, 2.31, 0, T);                // rolled tarp
  [-0.6, 0.6].forEach(z => add(new THREE.TorusGeometry(0.19, 0.015, 4, 10), DARK, -4.4, 2.31, z, T));
  add(box(0.25, 0.22, 0.4), mats.olive, -4.36, 2.24, 0.95, T);                // small box in rack
  // ammunition loading door on the rear face
  add(box(0.05, 0.42, 0.7), GREEN2, -4.13, 2.38, -0.55, T).rotation.z = -0.21;
  add(box(0.04, 0.04, 0.3), STEEL, -4.18, 2.38, -0.55, T);

  // ---- roof equipment ----
  // remote weapon station with 12.7 mm MG (left, behind the front facet)
  const R = group(-0.55, ROOF, -0.6, T);
  add(cyl(0.3, 0.32, 0.08, 10), STEEL, 0, 0.04, 0, R);
  add(box(0.5, 0.3, 0.42), GREEN2, 0, 0.23, 0, R);
  add(box(0.28, 0.24, 0.22), DARK, 0.05, 0.5, 0.16, R);                        // optic block
  add(box(0.02, 0.12, 0.14), GLASS, 0.2, 0.52, 0.16, R);
  add(box(0.9, 0.14, 0.14), STEEL, 0.25, 0.44, -0.13, R);                      // MG receiver
  add(cylX(0.025, 0.03, 1.1, 6), DARK, 1.2, 0.46, -0.13, R);                   // barrel
  add(cylX(0.04, 0.04, 0.12, 6), DARK, 1.7, 0.46, -0.13, R);                   // flash hider
  add(box(0.26, 0.22, 0.18), mats.olive, -0.12, 0.36, -0.34, R);               // ammo box
  add(box(0.3, 0.04, 0.04), STEEL, -0.32, 0.3, 0, R);
  // commander's panoramic sight (right rear of roof)
  const C = group(-0.85, ROOF, 0.72, T);
  add(cyl(0.22, 0.25, 0.1, 10), STEEL, 0, 0.05, 0, C);
  add(cyl(0.12, 0.14, 0.35, 8), DARK, 0, 0.27, 0, C);
  add(box(0.4, 0.3, 0.34), GREEN2, 0, 0.57, 0, C);
  add(box(0.02, 0.18, 0.26), GLASS, 0.21, 0.58, 0, C);
  add(box(0.42, 0.05, 0.38), DARK, 0.02, 0.74, 0, C);                          // hood
  // gunner's sight block at the front of the roof
  const G = group(0.22, ROOF, 0.42, T);
  add(box(0.42, 0.32, 0.38), GREEN2, 0, 0.16, 0, G);
  add(box(0.02, 0.18, 0.22), GLASS, 0.22, 0.17, 0, G);
  [-0.15, 0.15].forEach(z => add(box(0.06, 0.24, 0.05), DARK, 0.23, 0.17, z, G));   // armoured doors
  // ballistic computer / meteo sensor mast
  add(cyl(0.06, 0.08, 0.06, 8), STEEL, -3.2, ROOF + 0.03, -0.6, T);
  add(cyl(0.02, 0.02, 0.6, 6), STEEL, -3.2, ROOF + 0.33, -0.6, T);
  add(box(0.14, 0.1, 0.14), WHITE, -3.2, ROOF + 0.66, -0.6, T);
  // GPS / GLONASS dome
  add(cyl(0.1, 0.12, 0.05, 10), STEEL, -3.0, ROOF + 0.025, 0.1, T);
  add(new THREE.SphereGeometry(0.1, 10, 6, 0, PI*2, 0, PI/2), WHITE, -3.0, ROOF + 0.05, 0.1, T);
  // antennas on bases at the rear corners
  [-1, 1].forEach(s => {
    add(cyl(0.07, 0.09, 0.1, 8), STEEL, -3.45, ROOF + 0.05, s * 0.9, T);
    add(cyl(0.035, 0.035, 0.12, 6), DARK, -3.45, ROOF + 0.16, s * 0.9, T);
    add(cyl(0.008, 0.014, 2.2, 4), DARK, -3.45, ROOF + 1.3, s * 0.9, T);
  });
  // maintenance hatches + vents
  [-1, 1].forEach(s => {
    add(box(0.75, 0.05, 0.6), CAMO, -1.9, ROOF + 0.025, s * 0.55, T);
    add(box(0.2, 0.05, 0.04), STEEL, -1.75, ROOF + 0.07, s * 0.55, T);
    add(box(0.1, 0.06, 0.12), STEEL, -2.25, ROOF + 0.05, s * 0.55, T);
    add(cyl(0.14, 0.18, 0.12, 8), GREEN2, -2.75, ROOF + 0.06, s * 0.5, T);     // vent dome
    add(cyl(0.16, 0.16, 0.03, 8), DARK, -2.75, ROOF + 0.13, s * 0.5, T);
  });
  // roof panel seams
  [-1.25, -2.4].forEach(x => add(box(0.03, 0.015, 2.1), SEAM, x, ROOF + 0.005, 0, T));
  // laser warning receivers on the roof corners
  [[0.35, -0.82], [0.35, 0.82], [-3.55, -1.0], [-3.55, 1.0]].forEach(([x, z]) => {
    add(box(0.14, 0.1, 0.14), DARK, x, ROOF + 0.05, z, T);
    add(box(0.1, 0.02, 0.1), GLASS, x, ROOF + 0.11, z, T);
  });

  // ======================================================================
  // 152 mm 2A88 GUN (resting in the travel lock)
  // ======================================================================
  const GP = [1.35, 2.62], GD = 0.085;                       // pivot + depression
  const gun = group(GP[0], GP[1], 0, T); gun.rotation.z = -GD;
  add(box(0.6, 0.78, 1.05, 0.06), GREEN2, 0.05, 0, 0, gun);                 // mantlet
  [-0.6, 0.6].forEach(z => add(box(0.45, 0.6, 0.18), CAMO, -0.02, 0, z, gun));   // mantlet cheeks
  add(cylX(0.24, 0.32, 0.4, 10), mats.canvas, 0.5, 0, 0, gun);              // dust boot
  add(cylX(0.2, 0.2, 1.0, 10), GREEN, 1.2, 0, 0, gun);                       // cradle sleeve
  [-0.13, 0.13].forEach(z => add(cylX(0.06, 0.06, 0.9, 8), STEEL, 1.1, 0.2, z, gun));   // recoil cylinders
  add(cylX(0.13, 0.15, 2.2, 12), GREEN, 2.8, 0, 0, gun);                     // barrel, rear section
  add(cylX(0.17, 0.17, 0.75, 12), GREEN2, 4.15, 0, 0, gun);                  // fume evacuator
  add(cylX(0.115, 0.13, 1.65, 12), GREEN, 5.33, 0, 0, gun);                    // barrel, front section
  [2.2, 3.4, 4.9].forEach(x => add(cylX(0.165, 0.165, 0.06, 12), DARK, x, 0, 0, gun));   // thermal sleeve clamps
  add(box(0.12, 0.1, 0.1), DARK, 6.05, 0.15, 0, gun);                         // muzzle reference sensor
  add(cylX(0.12, 0.12, 0.2, 10), GREEN2, 6.2, 0, 0, gun);
  // large multi-baffle muzzle brake
  add(box(0.9, 0.36, 0.38, 0.05), GREEN2, 6.7, 0, 0, gun);
  for(let i=0;i<5;i++){
    add(box(0.05, 0.44, 0.46, 0.015), DARK, 6.35 + i*0.17, 0, 0, gun);       // baffle ribs
    if(i<4) [-1, 1].forEach(s => add(box(0.1, 0.24, 0.02), PAD, 6.435 + i*0.17, 0, s*0.19, gun));   // side ports
  }
  add(cylX(0.13, 0.13, 0.06, 10), DARK, 7.17, 0, 0, gun);

  // ---- travel lock on the glacis front ----
  const TLX = 3.82, bore = GP[1] - (TLX - GP[0]) * Math.tan(GD);            // barrel height at the lock
  const ty = gy(TLX);
  onGlacis(box(0.4, 0.06, 0.7), STEEL, TLX, 0, 0.03);                        // base plate
  const legH = bore - 0.14 - ty;
  [-0.22, 0.22].forEach(z => rot(add(box(0.08, legH, 0.08), GREEN2, TLX, ty + legH/2, z), z > 0 ? -0.12 : 0.12, 0, 0));
  add(box(0.18, 0.1, 0.5), STEEL, TLX, bore - 0.15, 0);                     // cradle saddle
  rot(add(new THREE.TorusGeometry(0.15, 0.03, 4, 10, PI), STEEL, TLX, bore, 0), 0, PI/2, 0);   // clamp over barrel
  rot(add(cylX(0.035, 0.035, legH * 0.9, 6), STEEL, TLX - 0.28, ty + legH*0.45, 0), 0, 0, PI/2 + 0.45);   // hydraulic ram
  [-0.17, 0.17].forEach(z => add(box(0.08, 0.08, 0.04), DARK, TLX, bore - 0.06, z));   // locking pins
}});
