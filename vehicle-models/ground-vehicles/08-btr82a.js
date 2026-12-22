// BTR-82A — Russian 8x8 wheeled armoured personnel carrier
registerVehicle({ id:'btr82a', nation:'Russia', name:'BTR-82A', role:'Wheeled armoured personnel carrier (8×8)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const PI = Math.PI;

  // ---------- materials ----------
  const body  = camo(['#57613b', '#a39168', '#2f2a22'], {scale:1.1, seed:82});
  const bodyB = camo(['#57613b', '#a39168', '#2f2a22'], {scale:1.6, seed:17});
  const green = paint(0x535d37);
  const dkgrn = paint(0x3d4529);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const grille = M(0x1d1f1a);
  const white = M(0xe8e4d8, {roughness:0.7});

  // tyre with drawn tread
  const treadTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const g = cv.getContext('2d');
    g.fillStyle = '#1c1c1c'; g.fillRect(0,0,256,64);
    g.fillStyle = '#0b0b0b';
    for(let i=0;i<16;i++){
      const x = i*16;
      g.beginPath(); g.moveTo(x,20); g.lineTo(x+8,32); g.lineTo(x,44); g.lineTo(x+4,44); g.lineTo(x+12,32); g.lineTo(x+4,20); g.fill();
    }
    g.fillStyle = '#242424'; g.fillRect(0,0,256,12); g.fillRect(0,52,256,12);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2,1); t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const tyreMat = M(0xffffff, {map:treadTex, roughness:0.95});

  // ---------- hull geometry ----------
  // Ground: belly y=0.48, chine (widest) y=1.12, roof y=2.05.
  const Y_CH = 1.12, Y_MID = 1.60, Y_ROOF = 2.05;
  // lower hull (between the wheels, narrow boat bottom)
  frustum(
    [[-3.35,-0.80],[3.00,-0.80],[3.28,-0.50],[3.28,0.50],[3.00,0.80],[-3.35,0.80]],
    [[-3.78,-1.00],[2.75,-1.00],[3.82,-0.70],[3.82,0.70],[2.75,1.00],[-3.78,1.00]],
    0.48, Y_CH, bodyB);
  // upper hull: lower band (chine to mid) and upper band (mid to roof)
  const A_bot = [[-3.78,-1.40],[2.75,-1.47],[3.84,-0.72],[3.84,0.72],[2.75,1.47],[-3.78,1.40]];
  const A_top = [[-3.66,-1.18],[2.60,-1.23],[3.00,-0.80],[3.00,0.80],[2.60,1.23],[-3.66,1.18]];
  const B_top = [[-3.55,-0.98],[2.35,-1.00],[2.55,-0.80],[2.55,0.80],[2.35,1.00],[-3.55,0.98]];
  frustum(A_bot, A_top, Y_CH, Y_MID, body);
  frustum(A_top, B_top, Y_MID, Y_ROOF, body);
  // fender lip under the chine (overhangs wheels)
  frustum(
    [[-3.70,-1.38],[2.70,-1.44],[3.70,-0.74],[3.70,0.74],[2.70,1.44],[-3.70,1.38]],
    A_bot, 1.06, Y_CH, dkgrn);

  // side surface helpers
  const clamp = v => Math.max(0, Math.min(1, v));
  const zCh = x => 1.40 + 0.07*clamp((x+3.78)/6.53);
  const zRf = x => 0.98 + 0.02*clamp((x+3.55)/5.90);
  const sideZ = (x,y) => zCh(x) + (zRf(x)-zCh(x))*(y-Y_CH)/(Y_ROOF-Y_CH);
  const sideTh = x => Math.atan((zCh(x)-zRf(x))/(Y_ROOF-Y_CH));
  // frame on the sloped side: local x = along hull, local y = outward normal, local z = -sd*up-slope
  function sideG(x, y, sd){
    const g = group(x, y, sd*sideZ(x,y));
    g.rotation.x = sd*(PI/2 - sideTh(x));
    return g;
  }
  // frame on a front plate sloping up-back at angle a, local y = outward normal, local x = down-forward
  function frontG(x, y, a){ const g = group(x, y, 0); g.rotation.z = -a; return g; }
  const aA = Math.atan2(Y_MID-Y_CH, 3.84-3.00);   // nose glacis
  const aB = Math.atan2(Y_ROOF-Y_MID, 3.00-2.55); // windscreen plate
  const aR = Math.atan2(Y_ROOF-Y_CH, 3.78-3.55);  // rear plate (steep)

  // ---------- running gear ----------
  const AX = [2.22, 0.86, -0.82, -2.18];
  const WR = 0.55, WZ = 1.19;
  const tyreGeo = new THREE.LatheGeometry([
    [0.34,-0.170],[0.46,-0.176],[0.52,-0.158],[0.55,-0.115],[0.55,0.115],[0.52,0.158],[0.46,0.176],[0.34,0.170]
  ].map(p => new THREE.Vector2(p[0], p[1])), 22);
  AX.forEach((x, ai) => {
    [-1,1].forEach(sd => {
      const z = sd*WZ;
      const t = add(tyreGeo, tyreMat, x, WR, z); t.rotation.x = PI/2;
      const rim = add(cyl(0.35,0.35,0.30,14), steel, x, WR, z); rim.rotation.x = PI/2;
      const disc = add(cyl(0.30,0.33,0.06,14), green, x, WR, z + sd*0.15); disc.rotation.x = PI/2;
      const hub = add(cyl(0.13,0.16,0.09,10), dkgrn, x, WR, z + sd*0.20); hub.rotation.x = PI/2;
      // central tyre inflation: rotary joint + pipe to valve on rim
      const cti = add(cyl(0.05,0.05,0.06,8), steel, x, WR, z + sd*0.27); cti.rotation.x = PI/2;
      const pipe = add(box(0.03,0.22,0.03,0.005), steel, x, WR+0.12, z + sd*0.24);
      add(box(0.05,0.05,0.05,0.01), steel, x, WR+0.23, z + sd*0.22);
      // lug nuts (4 around the hub)
      for(let k=0;k<4;k++){ const a = k*PI/2 + PI/4;
        const n = add(cyl(0.025,0.025,0.04,6), dark, x + Math.cos(a)*0.11, WR + Math.sin(a)*0.11, z + sd*0.25); n.rotation.x = PI/2; }
      // axle / hub reduction housing reaching into the hull
      const ax = add(cyl(0.09,0.11,0.42,10), dark, x, WR, sd*0.86); ax.rotation.x = PI/2;
      // suspension lever arm + bump stop
      const arm = add(box(0.62,0.10,0.10,0.02), steel, x - 0.24, WR+0.08, sd*0.92); arm.rotation.z = 0.25;
      add(box(0.18,0.10,0.18,0.02), rubber, x, 1.02, sd*1.12);
    });
  });
  // under-hull: drive-line tunnel and differentials
  add(box(5.0,0.10,0.22,0.03), dark, -0.05, 0.47, 0);
  AX.forEach(x => add(box(0.38,0.16,0.36,0.04), steel, x, 0.50, 0));
  // wheel arch inner liners (dark recesses under fender)
  AX.forEach(x => [-1,1].forEach(sd => {
    add(box(1.10,0.05,0.50,0.02), dark, x, 1.07, sd*1.18);
  }));

  // ---------- nose ----------
  // folded trim vane lying on the nose glacis
  {
    const g = frontG(3.42, 1.36, aA);
    const lenA = Math.hypot(0.84, 0.48);
    add(box(lenA*0.78, 0.05, 1.30, 0.015), body, 0, 0.035, 0, g);
    for(let i=-2;i<=2;i++) add(box(lenA*0.74, 0.05, 0.04, 0.01), body, 0, 0.08, i*0.28, g);   // stiffening ribs
    add(box(0.08, 0.06, 1.34, 0.01), dkgrn, lenA*0.38, 0.06, 0, g);                            // folded edge
    [-1,1].forEach(sd => {                                                                    // hinge brackets
      add(box(0.12, 0.10, 0.08, 0.02), steel, -lenA*0.40, 0.06, sd*0.55, g);
      add(box(0.18, 0.08, 0.06, 0.02), steel, lenA*0.25, 0.06, sd*0.70, g);                   // stowage latch
    });
  }
  // tow hooks + nose bumper bar on lower front
  [-1,1].forEach(sd => {
    const h = add(new THREE.TorusGeometry(0.07,0.022,6,10), steel, 3.70, 0.95, sd*0.42); h.rotation.y = PI/2;
    add(box(0.12,0.10,0.10,0.02), steel, 3.70, 0.88, sd*0.42);
  });
  add(box(0.10,0.08,1.10,0.02), dkgrn, 3.55, 0.80, 0);
  // winch fairlead on the lower nose
  add(box(0.12,0.16,0.30,0.03), steel, 3.58, 0.98, 0);

  // ---------- windscreen plate: driver (left) and commander (right) ----------
  {
    const lenB = Math.hypot(0.45, 0.45);
    const g = frontG(2.775, 1.825, aB);
    [-1,1].forEach(sd => {
      const zc = sd*0.40;
      add(box(lenB*0.55, 0.04, 0.50, 0.01), mats.glass, 0, 0.01, zc, g);        // window recess
      add(box(lenB*0.62, 0.04, 0.07, 0.01), dkgrn, 0, 0.03, zc - 0.28, g);       // frame sides
      add(box(lenB*0.62, 0.04, 0.07, 0.01), dkgrn, 0, 0.03, zc + 0.28, g);
      // armoured shutter, hinged at the top edge and folded up/forward over the roof edge
      const hinge = add(cyl(0.035,0.035,0.56,8), steel, -lenB*0.33, 0.04, zc, g); hinge.rotation.x = PI/2;
      const sh = group(-lenB*0.33, 0.06, zc, g); sh.rotation.z = 1.75;
      add(box(lenB*0.62, 0.05, 0.56, 0.015), body, lenB*0.31, 0.0, 0, sh);
      add(box(0.06, 0.07, 0.40, 0.01), dkgrn, lenB*0.55, 0.04, 0, sh);
      // wiper
      add(box(0.24, 0.015, 0.02, 0.005), dark, 0.04, 0.05, zc + 0.05, g);
    });
    add(box(lenB*0.9, 0.05, 0.12, 0.01), dkgrn, 0, 0.03, 0, g);                // centre pillar
  }

  // ---------- roof ----------
  // driver & commander hatches and periscopes (front roof)
  [-1,1].forEach(sd => {
    add(cyl(0.29,0.31,0.06,14), dkgrn, 2.05, Y_ROOF+0.03, sd*0.45);
    add(cyl(0.25,0.27,0.07,14), body, 2.05, Y_ROOF+0.08, sd*0.45);
    add(box(0.12,0.05,0.10,0.01), steel, 1.83, Y_ROOF+0.10, sd*0.45);           // hinge
    add(box(0.05,0.04,0.30,0.01), steel, 2.05, Y_ROOF+0.13, sd*0.45);           // handle
    for(let k=-1;k<=1;k++){                                                     // periscope blocks
      add(box(0.12,0.10,0.16,0.02), dkgrn, 2.36, Y_ROOF+0.04, sd*0.45 + k*0.20);
      add(box(0.02,0.06,0.12,0.005), mats.glass, 2.43, Y_ROOF+0.06, sd*0.45 + k*0.20);
    }
  });
  // commander's IR searchlight on roof pedestal (right)
  add(cyl(0.04,0.05,0.18,8), steel, 2.30, Y_ROOF+0.12, 0.92);
  {
    const s = add(cyl(0.10,0.10,0.18,12), dark, 2.36, Y_ROOF+0.26, 0.92); s.rotation.z = PI/2;
    const l = add(cyl(0.085,0.085,0.02,12), mats.lamp, 2.46, Y_ROOF+0.26, 0.92); l.rotation.z = PI/2;
  }

  // troop compartment roof hatches (pair behind the turret)
  [-1,1].forEach(sd => {
    add(box(0.78,0.05,0.62,0.02), dkgrn, -0.75, Y_ROOF+0.02, sd*0.48);
    add(box(0.70,0.06,0.54,0.02), body, -0.75, Y_ROOF+0.06, sd*0.48);
    add(box(0.60,0.03,0.04,0.01), dkgrn, -0.75, Y_ROOF+0.10, sd*0.48);       // stiffener
    add(box(0.10,0.05,0.12,0.01), steel, -0.75, Y_ROOF+0.09, sd*0.20);       // hinges inboard
    add(box(0.10,0.05,0.12,0.01), steel, -0.95, Y_ROOF+0.09, sd*0.20);
    add(box(0.04,0.06,0.18,0.01), steel, -0.55, Y_ROOF+0.11, sd*0.65);       // handle
    // periscope pair forward of each hatch
    add(box(0.14,0.10,0.18,0.02), dkgrn, -0.25, Y_ROOF+0.04, sd*0.70);
    add(box(0.02,0.06,0.14,0.005), mats.glass, -0.17, Y_ROOF+0.06, sd*0.70);
  });

  // ---------- engine deck ----------
  add(box(1.90,0.05,1.70,0.02), dkgrn, -2.55, Y_ROOF+0.01, 0);
  // air intake grilles (left & right) with slats
  [-1,1].forEach(sd => {
    add(box(0.80,0.06,0.58,0.02), grille, -2.10, Y_ROOF+0.03, sd*0.48);
    for(let i=0;i<6;i++) add(box(0.06,0.05,0.56,0.01), steel, -2.42 + i*0.13, Y_ROOF+0.07, sd*0.48);
  });
  // centre access hatch
  add(box(0.70,0.06,0.34,0.02), body, -2.15, Y_ROOF+0.04, 0);
  add(box(0.04,0.05,0.20,0.01), steel, -1.95, Y_ROOF+0.08, 0);
  // exhaust louvre block at rear of deck
  add(box(0.60,0.10,1.50,0.03), dkgrn, -3.15, Y_ROOF+0.05, 0);
  for(let i=0;i<5;i++) add(box(0.08,0.05,1.40,0.01), grille, -3.38 + i*0.11, Y_ROOF+0.12, 0);
  // engine cover handles
  [-1,1].forEach(sd => add(box(0.04,0.06,0.20,0.01), steel, -2.70, Y_ROOF+0.06, sd*0.35));

  // ---------- rear ----------
  {
    const lenR = Math.hypot(0.23, Y_ROOF-Y_CH);
    // rear plate frame: x outward = +local y after rotation
    const g = group(-3.665, (Y_CH+Y_ROOF)/2, 0); g.rotation.z = PI/2 + (PI/2 - aR) ; // local y -> -x (outward) tilted
    // water-jet outlet with cover (low on the rear, lower hull)
    add(box(0.10,0.48,0.58,0.04), dkgrn, -3.70, 0.82, 0);
    add(box(0.06,0.38,0.46,0.03), body, -3.77, 0.84, 0);           // hinged cover
    add(box(0.05,0.06,0.50,0.01), steel, -3.77, 1.06, 0);          // cover hinge bar
    // rear lights clusters + guards
    [-1,1].forEach(sd => {
      add(box(0.08,0.12,0.22,0.02), dark, -3.80, 1.30, sd*1.05);
      add(box(0.02,0.05,0.08,0.005), mats.red, -3.85, 1.32, sd*0.99);
      add(box(0.02,0.05,0.08,0.005), mats.lamp, -3.85, 1.32, sd*1.10);
      add(box(0.12,0.02,0.30,0.01), steel, -3.82, 1.40, sd*1.05);   // guard top
      // tow hooks
      const h = add(new THREE.TorusGeometry(0.07,0.022,6,10), steel, -3.82, 0.98, sd*0.55); h.rotation.y = PI/2;
      add(box(0.12,0.10,0.10,0.02), steel, -3.78, 0.92, sd*0.55);
    });
    // jerrycans on rear plate in a bracket
    [-0.55, 0.55].forEach(z => {
      add(box(0.16,0.42,0.30,0.03), green, -3.74, 1.62, z);
      add(box(0.04,0.06,0.10,0.01), dkgrn, -3.74, 1.86, z + 0.06);
    });
    add(box(0.06,0.05,1.40,0.01), steel, -3.71, 1.50, 0);           // jerrycan rack bar
    add(box(0.08,0.06,0.20,0.02), steel, -3.66, 1.40, 0);           // rack support
    void lenR; void g;
  }

  // ---------- sides: doors, firing ports, stripes, stowage ----------
  [-1,1].forEach(sd => {
    // side door (two-piece) between axle 2 and 3
    {
      const g = sideG(0.02, 1.55, sd);
      add(box(0.86, 0.05, 0.84, 0.02), dkgrn, 0, 0.02, 0, g);                 // door frame
      add(box(0.76, 0.06, 0.42, 0.02), body, 0, 0.05, -sd*0.21, g); // upper leaf
      add(box(0.76, 0.06, 0.36, 0.02), body, 0, 0.05, sd*0.20, g);            // lower leaf (step leaf)
      [-0.30, 0.30].forEach(dx => add(box(0.10,0.06,0.06,0.01), steel, dx, 0.09, -sd*0.40, g)); // hinges
      add(box(0.05,0.07,0.14,0.01), steel, 0.30, 0.09, -sd*0.12, g);           // handle
      add(box(0.12,0.08,0.10,0.02), dark, 0, 0.10, -sd*0.15, g);               // firing port in door
    }
    // step below door, hung from the fender lip
    add(box(0.60,0.04,0.22,0.01), steel, 0.02, 0.92, sd*1.38);
    [-0.26,0.26].forEach(dx => add(box(0.04,0.18,0.04,0.005), steel, 0.02+dx, 1.00, sd*1.40));

    // firing ports with ball mounts along the upper side (B band)
    [1.70, -1.20, -1.80, 0.95].forEach((x, i) => {
      const g = sideG(x, 1.80, sd);
      add(box(0.24, 0.04, 0.24, 0.02), dkgrn, 0, 0.02, 0, g);
      const ball = add(new THREE.SphereGeometry(0.075, 8, 6), steel, 0, 0.06, 0, g);
      add(cyl(0.025,0.025,0.06,6), dark, 0, 0.12, 0, g);
      if(i === 3) ball.scale.set(1,1,1);
    });
    // small vision blocks above firing ports
    [1.70, 0.95, -1.20, -1.80].forEach(x => {
      const g = sideG(x, 1.97, sd);
      add(box(0.16, 0.05, 0.07, 0.01), mats.glass, 0, 0.02, 0, g);
    });

    // team stripe on the lower sloped band (segmented, skipping the door)
    [[2.10,1.2],[0.95,0.60],[-1.20,1.30],[-2.70,1.40]].forEach(([x,w]) => {
      const g = sideG(x, 1.37, sd);
      add(box(w, 0.025, 0.17, 0.008), team, 0, 0.015, 0, g);
    });

    // headlight guards at front corners (on nose band)
    {
      const x = 3.05, y = 1.52;
      const z = sd*1.03;
      add(box(0.18,0.18,0.20,0.03), dark, x, y, z);                      // lamp housing
      const lens = add(cyl(0.07,0.07,0.03,10), mats.lamp, x+0.10, y, z); lens.rotation.z = PI/2;
      add(box(0.06,0.04,0.16,0.01), mats.lamp, x+0.10, y-0.12, z);      // blackout/marker
      // wire guard: top bar + two uprights
      add(box(0.30,0.03,0.03,0.005), steel, x+0.08, y+0.14, z);
      [-0.11,0.11].forEach(dz => add(box(0.03,0.30,0.03,0.005), steel, x+0.20, y, z+dz));
      add(box(0.03,0.03,0.25,0.005), steel, x+0.20, y+0.14, z);
    }
    // front side marker / turn lights at chine
    add(box(0.08,0.06,0.10,0.01), M(0xd88a2a), 2.85, 1.18, sd*1.44);

    // mudflaps behind rear axle and in front of front axle
    add(box(0.04,0.40,0.36,0.01), rubber, -2.78, 0.86, sd*1.20);
    add(box(0.04,0.30,0.36,0.01), rubber, 2.85, 0.92, sd*1.20);

    // tow cable along the lower band (rear half), clamped at both ends
    {
      const g = sideG(-2.25, 1.18, sd);
      const c = add(cyl(0.028,0.028,1.60,6), dark, 0, 0.04, 0, g); c.rotation.z = PI/2;
      [-0.84, 0.84].forEach(dx => {
        const e = add(new THREE.TorusGeometry(0.07,0.02,5,8), dark, dx, 0.04, 0, g); e.rotation.x = PI/2;
        add(box(0.06,0.06,0.10,0.01), steel, dx*0.7, 0.03, 0, g);
      });
    }
    // pioneer tool (shovel) on front lower band
    {
      const g = sideG(1.50, 1.56, sd);
      add(box(0.80,0.03,0.04,0.008), M(0x6b5234), 0, 0.03, 0, g);
      add(box(0.22,0.02,0.18,0.008), steel, 0.48, 0.03, 0, g);
      [-0.25,0.25].forEach(dx => add(box(0.05,0.05,0.08,0.01), steel, dx, 0.03, 0, g));
    }
    // stowage box on rear upper side
    {
      const g = sideG(-2.80, 1.72, sd);
      add(box(0.85, 0.20, 0.40, 0.03), green, 0, 0.10, 0, g);
      add(box(0.87, 0.04, 0.06, 0.01), dkgrn, 0, 0.21, -sd*0.12, g);
      [-0.30,0.30].forEach(dx => add(box(0.05,0.06,0.04,0.01), steel, dx, 0.22, sd*0.10, g));
    }
    // grab handles on upper side
    [2.10, -0.70, -2.10].forEach(x => {
      const g = sideG(x, 1.98, sd);
      add(box(0.30,0.03,0.03,0.005), steel, 0, 0.07, 0, g);
      [-0.13,0.13].forEach(dx => add(box(0.03,0.07,0.03,0.005), steel, dx, 0.035, 0, g));
    });
  });

  // exhaust muffler on right rear side (BTR exhaust on hull side)
  {
    const g = sideG(-3.15, 1.45, 1);
    const m = add(cyl(0.09,0.09,0.55,10), dark, 0, 0.11, 0, g); m.rotation.z = PI/2;
    add(box(0.40,0.05,0.24,0.01), steel, 0, 0.04, 0, g);              // heat shield base
    const tip = add(cyl(0.05,0.05,0.12,8), steel, -0.33, 0.11, 0, g); tip.rotation.z = PI/2;
  }

  // antennas on bases (rear roof, both sides)
  [-1,1].forEach(sd => {
    add(cyl(0.07,0.09,0.10,10), dark, -1.80, Y_ROOF+0.06, sd*0.82);
    add(cyl(0.035,0.035,0.10,8), steel, -1.80, Y_ROOF+0.15, sd*0.82);
    add(cyl(0.008,0.014,1.6,5), dark, -1.80, Y_ROOF+1.0, sd*0.82);
  });

  // ---------- turret (BPPU one-man turret) ----------
  const TX = 0.70, TY = Y_ROOF;
  const T = group(TX, TY, 0);
  add(cyl(0.80,0.82,0.08,20), dkgrn, 0, 0.04, 0, T);          // ring collar
  const tb = [[-0.62,-0.42],[-0.30,-0.70],[0.45,-0.70],[0.78,-0.40],[0.78,0.40],[0.45,0.70],[-0.30,0.70],[-0.62,0.42]];
  const tt = [[-0.48,-0.30],[-0.22,-0.48],[0.32,-0.48],[0.52,-0.28],[0.52,0.28],[0.32,0.48],[-0.22,0.48],[-0.48,0.30]];
  frustum(tb, tt, 0.08, 0.58, body, T);
  // roof plate & hatch
  add(cyl(0.24,0.26,0.06,14), dkgrn, -0.12, 0.61, -0.10, T);
  add(cyl(0.21,0.22,0.06,14), body, -0.12, 0.66, -0.10, T);
  add(box(0.04,0.04,0.24,0.01), steel, -0.12, 0.70, -0.10, T);
  // gunner's day/night sight box (left front of roof)
  add(box(0.42,0.24,0.24,0.04), dkgrn, 0.12, 0.70, -0.30, T);
  add(box(0.16,0.20,0.26,0.03), body, 0.30, 0.68, -0.30, T);
  add(box(0.02,0.12,0.18,0.01), mats.glass, 0.39, 0.70, -0.30, T);
  add(box(0.18,0.04,0.30,0.01), steel, 0.36, 0.83, -0.30, T);       // sight hood
  // commander/gunner periscopes
  add(box(0.12,0.10,0.14,0.02), dkgrn, -0.32, 0.62, 0.20, T);
  add(box(0.12,0.10,0.14,0.02), dkgrn, -0.20, 0.62, -0.36, T);

  // gun mantlet + 2A72 30mm cannon + PKT
  add(box(0.22,0.36,0.62,0.04), dkgrn, 0.80, 0.34, 0, T);
  add(box(0.14,0.28,0.30,0.03), body, 0.94, 0.34, 0.02, T);
  {
    const G = group(1.00, 0.36, 0.04, T);
    const sleeve = add(cyl(0.075,0.085,0.40,10), dark, 0.20, 0, 0, G); sleeve.rotation.z = -PI/2;
    const barrel = add(cyl(0.035,0.045,2.40,10), dark, 1.60, 0, 0, G); barrel.rotation.z = -PI/2;
    const recoil = add(cyl(0.06,0.06,0.50,10), steel, 0.60, 0, 0, G); recoil.rotation.z = -PI/2;
    const mz = add(cyl(0.055,0.055,0.20,10), dark, 2.86, 0, 0, G); mz.rotation.z = -PI/2;
    for(let k=0;k<3;k++){ const r = add(cyl(0.06,0.06,0.03,10), steel, 2.78 + k*0.07, 0, 0, G); r.rotation.z = -PI/2; }
    // PKT coaxial MG (to the right)
    const pkt = add(cyl(0.022,0.026,0.70,8), dark, 0.30, -0.04, 0.22, G); pkt.rotation.z = -PI/2;
    add(box(0.16,0.10,0.10,0.02), dark, -0.04, -0.04, 0.22, G);
    // spent case chute below
    add(box(0.14,0.12,0.12,0.02), steel, -0.04, -0.15, 0.0, G);
  }
  // searchlight (OU-3GA2 type) on turret right, with bracket
  add(box(0.08,0.18,0.06,0.01), steel, 0.62, 0.50, 0.55, T);
  {
    const s = add(cyl(0.11,0.11,0.20,12), dark, 0.70, 0.62, 0.55, T); s.rotation.z = PI/2;
    const l = add(cyl(0.095,0.095,0.02,12), mats.glass, 0.81, 0.62, 0.55, T); l.rotation.z = PI/2;
  }
  // smoke grenade launchers: two banks of three on the turret rear sides
  [-1,1].forEach(sd => {
    const B = group(-0.42, 0.40, sd*0.52, T); B.rotation.y = -sd*0.55;
    add(box(0.18,0.08,0.42,0.02), dkgrn, 0, -0.10, 0, B);                       // mounting bracket
    for(let k=0;k<3;k++){
      const tube = add(cyl(0.05,0.05,0.30,8), green, 0.06, 0.02, (k-1)*0.13, B); tube.rotation.z = -1.0;
      const cap = add(cyl(0.045,0.045,0.02,8), dark, 0.19, 0.11, (k-1)*0.13, B); cap.rotation.z = -1.0;
    }
    // turret side team stripe (follows sloped face)
    const S = group(0.10, 0.30, sd*0.60, T); S.rotation.x = sd*(PI/2 - Math.atan(0.22/0.50)) ;
    add(box(0.82, 0.025, 0.14, 0.008), team, 0, 0.012, 0, S);
    // grab rail on turret side
    add(box(0.40,0.03,0.03,0.005), steel, 0.10, 0.50, sd*0.56, T);
  });
  // turret antenna & wind sensor mast at rear
  add(cyl(0.05,0.06,0.08,8), dark, -0.42, 0.62, 0.30, T);
  add(cyl(0.008,0.012,1.1,5), dark, -0.42, 1.19, 0.30, T);
  add(cyl(0.025,0.025,0.30,6), steel, -0.45, 0.72, -0.20, T);
  add(box(0.08,0.06,0.08,0.01), dark, -0.45, 0.89, -0.20, T);

  // tactical number plates (white) on the upper sides, forward
  [-1,1].forEach(sd => {
    const g = sideG(2.30, 1.75, sd);
    add(box(0.50, 0.02, 0.18, 0.005), white, 0, 0.012, 0, g);
  });
}});
