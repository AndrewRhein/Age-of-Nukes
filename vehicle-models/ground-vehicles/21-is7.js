// IS-7 (Object 260) — Soviet super-heavy tank prototype, 1948.
// Built from scratch: pike-nose hull with bent sponson sides, 7 big internally sprung road wheels,
// rear sprocket, long flattened cast dome turret, 130 mm S-70 with multi-baffle brake, twin KPVT.
registerVehicle({ id:'is7', nation:'Soviet Union', name:'IS-7', role:'Soviet super-heavy tank prototype (68 t, 1948)', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const V3 = THREE.Vector3;

  // ---------- materials ----------
  const green  = paint(0x4f5a33);
  const greenD = paint(0x434c2b);          // road wheels, shadowed castings
  const seam   = M(0x363d22);              // weld beads, panel seams
  const steel  = mats.steel, dark = mats.dark, team = mats.team;
  const cable  = M(0x4a4a42);
  const wood   = M(0x6b5536);
  const trackM = mats.track, padM = mats.pad;

  // ---------- small helpers ----------
  // cylinder (rod) between two points
  function rod(p, q, r, mat, seg=6, parent){
    const a = new V3(...p), b = new V3(...q), d = b.clone().sub(a), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, 0, 0, 0, parent);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  // local frame on a plane through a,b,c (X along a→b, Y = outward normal)
  function face(a, b, c, hint){
    const A = new V3(...a), B = new V3(...b), C = new V3(...c);
    const ab = B.clone().sub(A), ac = C.clone().sub(A);
    const u = ab.clone().normalize();
    const n = ab.clone().cross(ac).normalize(); if(n.dot(new V3(...hint)) < 0) n.negate();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, n, u.clone().cross(n)));
    return {
      put(mesh, s, t, lift){ mesh.position.copy(A).addScaledVector(ab, s).addScaledVector(ac, t).addScaledVector(n, lift); mesh.quaternion.copy(q); return mesh; },
      n, q
    };
  }
  const rotX = (m, a) => (m.rotation.x = a, m);
  const rotZ = (m, a) => (m.rotation.z = a, m);

  // =====================================================================
  // HULL  (x: -3.7 … +3.7, z: ±1.72, roof y = 1.72)
  // =====================================================================
  const ROOF = 1.72;
  // lower hull tub between the tracks — single sloped lower front plate
  frustum([[2.72,-0.95],[2.72,0.95],[-3.45,0.95],[-3.45,-0.95]],
          [[3.28,-0.95],[3.28,0.95],[-3.68,0.95],[-3.68,-0.95]], 0.40, 0.95, green);
  // sponson band A (bent lower side plates flare outward over the tracks) — pike nose
  const bandA0 = [[3.72,0],[2.95,1.55],[-3.70,1.55],[-3.70,-1.55],[2.95,-1.55]];
  const bandA1 = [[3.46,0],[2.60,1.72],[-3.70,1.72],[-3.70,-1.72],[2.60,-1.72]];
  frustum(bandA0, bandA1, 0.95, 1.25, green);
  // upper band B (side plates lean inward, two upper glacis plates meet in a ridge)
  const bandB1 = [[2.40,0],[1.55,1.42],[-3.60,1.42],[-3.60,-1.42],[1.55,-1.42]];
  frustum(bandA1, bandB1, 1.25, ROOF, green);
  // nose underside fill so the beak reads solid from low angles
  frustum([[3.28,-0.9],[3.28,0.9],[3.0,0]].map(p=>p), [[3.62,-0.3],[3.62,0.3],[3.0,0]], 0.86, 0.95, greenD);

  // weld beads along the pike ridge and the sponson bend
  rod([3.72,0.95,0],[3.46,1.25,0], 0.025, seam);
  rod([3.46,1.25,0],[2.40,ROOF,0], 0.025, seam);
  [-1,1].forEach(sd => {
    rod([3.46,1.25,0],[2.60,1.25,sd*1.72], 0.022, seam);
    rod([2.60,1.25,sd*1.72],[-3.70,1.25,sd*1.72], 0.022, seam);
  });
  // transverse roof seam behind the driver
  add(box(0.05,0.02,2.6,0.01), seam, 1.45, ROOF+0.005, 0);

  // ---- glacis furniture: spare track links on both upper plates ----
  [-1,1].forEach(sd => {
    const f = face([3.46,1.25,0],[2.60,1.25,sd*1.72],[2.40,ROOF,0],[1,0.6,sd]);
    [0.22,0.42,0.62].forEach((t,i) => {
      const l = f.put(add(box(0.62,0.06,0.2,0.02), trackM), 0.48 + i*0.03, t, 0.035);
      f.put(add(box(0.08,0.07,0.22,0.01), padM), 0.32 + i*0.03, t, 0.045);
    });
    // link retaining bar
    const bar = f.put(add(box(0.05,0.05,0.62,0.01), steel), 0.66, 0.42, 0.06);
  });

  // ---- driver's hatch and periscopes on the roof nose ----
  add(cyl(0.3,0.32,0.08,12), green, 1.85, ROOF+0.04, 0);
  add(cyl(0.22,0.22,0.05,10), greenD, 1.85, ROOF+0.1, 0);
  add(box(0.12,0.05,0.12,0.01), steel, 1.85, ROOF+0.14, 0.12);               // hatch handle
  [-0.22,0,0.22].forEach(z => {
    add(box(0.12,0.1,0.16,0.02), dark, 2.15, ROOF+0.04, z);
    add(box(0.03,0.05,0.12,0.005), mats.glass, 2.22, ROOF+0.06, z);
  });

  // ---- front mudguards with headlights in guards ----
  [-1,1].forEach(sd => {
    plate([[2.85,sd*1.30],[3.68,sd*1.10],[3.68,sd*1.70],[2.85,sd*1.72]], 0.91, 0.96, green);
    const flap = add(box(0.06,0.32,0.62,0.02), green, 3.73, 0.80, sd*1.40); flap.rotation.z = -0.35;
    // headlight: lamp in a cage
    add(box(0.18,0.06,0.26,0.02), steel, 3.38, 0.99, sd*1.48);
    const lamp = add(cyl(0.09,0.1,0.14,10), dark, 3.40, 1.1, sd*1.48); lamp.rotation.z = Math.PI/2;
    add(cyl(0.075,0.075,0.02,10), mats.lamp, 3.48, 1.1, sd*1.48).rotation.z = Math.PI/2;
    [-0.13,0.13].forEach(dz => rod([3.32,0.98,sd*1.48+dz],[3.52,1.22,sd*1.48+dz], 0.015, steel, 4));
    rod([3.52,1.22,sd*1.48-0.13],[3.52,1.22,sd*1.48+0.13], 0.015, steel, 4);
    // tow hooks on the lower plate
    add(box(0.16,0.16,0.14,0.03), steel, 3.12, 0.70, sd*0.62);
    add(new THREE.TorusGeometry(0.08,0.025,5,8), steel, 3.22, 0.66, sd*0.62).rotation.y = Math.PI/2;
  });
  // horn / small lamp on the ridge
  add(box(0.14,0.1,0.12,0.02), dark, 3.08, 1.42, 0.32);

  // ---- sponson side furniture ----
  const sideZ = y => 1.72 - (y - 1.25) * (0.30 / 0.47);   // band-B side face z at height y
  [-1,1].forEach(sd => {
    // rear fender shelves carrying the big external fuel tanks
    plate([[-3.72,sd*1.50],[-2.05,sd*1.50],[-2.05,sd*1.86],[-3.72,sd*1.86]], 1.23, 1.28, green);
    [-3.62,-2.15].forEach(x => add(box(0.08,0.22,0.36,0.02), green, x, 1.15, sd*1.68));   // shelf gussets
    const tz = sd*1.68, ty = 1.52;
    const tank = add(cyl(0.24,0.24,1.42,14), green, -2.9, ty, tz); tank.rotation.z = Math.PI/2;
    [-3.62,-2.18].forEach(x => { const c = add(cyl(0.2,0.24,0.06,14), greenD, x, ty, tz); c.rotation.z = Math.PI/2 * (x < -3 ? -1 : 1); });
    [-3.3,-2.5].forEach(x => { const s = add(cyl(0.255,0.255,0.06,14), steel, x, ty, tz); s.rotation.z = Math.PI/2; });
    add(cyl(0.05,0.05,0.08,8), steel, -2.9, ty+0.26, tz);                 // filler cap
    rod([-3.0,ty+0.24,tz],[-3.0,ty+0.2,sd*1.5], 0.02, steel, 4);          // feed line into hull

    // fender stowage box ahead of the tank
    add(box(0.42,0.34,0.32), green, -1.82, 1.44, sd*1.69);
    add(box(0.44,0.04,0.34,0.01), greenD, -1.82, 1.62, sd*1.69);
    add(box(0.06,0.08,0.03,0.01), steel, -1.82, 1.5, sd*1.86);
    plate([[-2.05,sd*1.50],[-1.58,sd*1.50],[-1.58,sd*1.86],[-2.05,sd*1.86]], 1.23, 1.28, green);

    // tow cable along the lower edge of the side plate
    const cz = sd*(sideZ(1.31)+0.05);
    rod([-1.5,1.31,cz],[2.0,1.31,cz], 0.035, cable, 6);
    [-1.6,2.1].forEach(x => { const e = add(new THREE.TorusGeometry(0.08,0.028,5,8), cable, x, 1.31, cz); });
    [-0.6,0.6,1.5].forEach(x => add(box(0.08,0.1,0.06,0.01), steel, x, 1.31, cz));

    // grab handles on the upper side plate
    [-0.9,0.3,1.1].forEach(x => {
      const zz = sd*(sideZ(1.66)+0.04);
      rod([x-0.14,1.66,zz],[x+0.14,1.66,zz], 0.016, steel, 4);
      [-0.14,0.14].forEach(dx => rod([x+dx,1.66,zz],[x+dx,1.66,sd*sideZ(1.66)], 0.016, steel, 4));
    });
    // shovel and crowbar on the side plate above the cable
    const sh = add(box(0.9,0.04,0.06,0.01), wood, -0.95, 1.38, sd*(sideZ(1.38)+0.05));
    add(box(0.28,0.04,0.22,0.01), steel, -0.35, 1.38, sd*(sideZ(1.38)+0.04)).rotation.x = sd*0.56;
    rod([0.4,1.37,sd*(sideZ(1.37)+0.05)],[1.4,1.37,sd*(sideZ(1.37)+0.05)], 0.025, steel, 5);

    // team-colour stripe: segmented band following the inward-leaning side plate
    [[-1.42,-0.62],[-0.54,0.26],[0.34,1.14],[1.22,1.80]].forEach(([xa,xb]) => {
      const f = face([xa,1.25,sd*1.72],[xb,1.25,sd*1.72],[xa,ROOF,sd*1.42],[0,0.5,sd]);
      f.put(add(box(xb-xa,0.026,0.2,0.008), team), 0.5, 0.532, 0.012);
    });
  });

  // ---- engine deck: louvred grilles, fan covers, access hatch ----
  [-0.68,0.68].forEach(z => {
    add(box(1.25,0.05,0.95,0.01), dark, -2.85, ROOF+0.02, z);
    for(let i=0;i<6;i++) add(box(1.18,0.05,0.07,0.01), steel, -2.85, ROOF+0.06, z - 0.38 + i*0.152);
    add(box(1.31,0.05,0.05,0.01), green, -2.85, ROOF+0.04, z+0.5);
    add(box(1.31,0.05,0.05,0.01), green, -2.85, ROOF+0.04, z-0.5);
  });
  add(box(1.0,0.06,0.3,0.02), greenD, -2.9, ROOF+0.03, 0);             // central access panel
  [-3.25,-2.55].forEach(x => add(cyl(0.05,0.05,0.04,8), steel, x, ROOF+0.07, 0));
  [-0.75,0.75].forEach(z => add(cyl(0.2,0.24,0.08,12), greenD, -3.45, ROOF+0.04, z*0.0 + z));  // fan covers
  [-1.1,1.1].forEach(z => add(cyl(0.09,0.09,0.05,10), mats.brass, -2.2, ROOF+0.025, z*1.1));   // fuel fillers

  // ---- rear plate: exhausts, tail lights, unditching log, tow gear ----
  [-0.78,0.78].forEach(z => {
    add(box(0.18,0.3,0.42), greenD, -3.78, 1.08, z);                    // exhaust cowl
    const p = add(cyl(0.11,0.11,0.22,10), dark, -3.9, 1.08, z); p.rotation.z = Math.PI/2;
    add(cyl(0.07,0.07,0.04,10), M(0x111111), -4.01, 1.08, z).rotation.z = Math.PI/2;
  });
  [-1.35,1.35].forEach(z => {
    add(box(0.06,0.1,0.16,0.01), mats.red, -3.72, 1.14, z);
    add(box(0.1,0.16,0.24,0.02), steel, -3.7, 1.14, z*1.0 + (z>0?0.02:-0.02)*0);
  });
  // unditching log on brackets across the upper rear
  const log = add(cyl(0.14,0.14,2.7,10), wood, -3.78, 1.6, 0); log.rotation.x = Math.PI/2;
  [-1.0,1.0].forEach(z => {
    add(box(0.26,0.08,0.1,0.01), steel, -3.68, 1.6, z);
    add(new THREE.TorusGeometry(0.155,0.02,4,12), steel, -3.78, 1.6, z).rotation.y = Math.PI/2;
  });
  [-1.38,1.38].forEach(z => add(cyl(0.145,0.145,0.04,10), M(0x4a3a24), -3.78, 1.6, z).rotation.x = Math.PI/2);
  // rear tow hooks + pintle
  [-0.65,0.65].forEach(z => {
    add(box(0.16,0.16,0.14,0.03), steel, -3.6, 0.68, z);
    add(new THREE.TorusGeometry(0.08,0.025,5,8), steel, -3.7, 0.64, z).rotation.y = Math.PI/2;
  });
  add(box(0.22,0.14,0.2,0.03), steel, -3.62, 0.86, 0);
  // rear mud flaps
  [-1.35,1.35].forEach(z => add(box(0.05,0.38,0.6,0.01), M(0x1d1d1d), -3.74, 0.77, z));
  // rear plate hinge strips
  [-0.35,0.35].forEach(z => add(box(0.05,0.36,0.08,0.01), steel, -3.71, 0.85+0.1, z*3.2));

  // =====================================================================
  // RUNNING GEAR — 7 big internally-sprung road wheels, rear sprocket, front idler, no return rollers
  // =====================================================================
  const TZ = 1.33, TW = 0.70, WR = 0.36, WY = 0.44;
  const IDX = 3.25, IDY = 0.52, IDR = 0.30;     // front idler
  const SPX = -3.30, SPY = 0.54, SPR = 0.32;    // rear sprocket
  const T = 0.08;                               // track thickness
  function trackPath(o){                        // o = 0 outer, T inner
    const pts = [];
    pts.push([-2.75, o], [2.75, o]);
    const ri = IDR + T - o, rs = SPR + T - o;
    for(let a=-110; a<=90; a+=20) pts.push([IDX + ri*Math.cos(a*Math.PI/180), IDY + ri*Math.sin(a*Math.PI/180)]);
    for(let a=90; a<=250; a+=20) pts.push([SPX + rs*Math.cos(a*Math.PI/180), SPY + rs*Math.sin(a*Math.PI/180)]);
    return pts;
  }
  const wheelXs = [-2.55,-1.7,-0.85,0,0.85,1.7,2.55];
  [-1,1].forEach(sd => {
    const z = sd*TZ;
    // track band (annulus, so the wheels show between the runs)
    const sh = new THREE.Shape(trackPath(0).map(p => new THREE.Vector2(p[0], p[1])));
    sh.holes.push(new THREE.Path(trackPath(T).reverse().map(p => new THREE.Vector2(p[0], p[1]))));
    const tg = new THREE.ExtrudeGeometry(sh, {depth:TW, bevelEnabled:false});
    tg.translate(0, 0, -TW/2);
    add(tg, trackM, 0, 0, z);
    // grouser bars: ground run, top run, around idler and sprocket
    for(let x=-2.6; x<=2.65; x+=0.48) add(box(0.16,0.05,TW+0.05,0.012), padM, x, 0.025, z);
    for(let x=-3.05; x<=3.0; x+=0.5){
      const y = 0.94 + (x - SPX)/(IDX - SPX) * (0.90 - 0.94);
      add(box(0.16,0.05,TW+0.05,0.012), padM, x, y - 0.005, z);
    }
    [-60,-20,20].forEach(a => { const r = IDR + T, ar = a*Math.PI/180;
      rotZ(add(box(0.05,0.16,TW+0.05,0.012), padM, IDX + r*Math.cos(ar), IDY + r*Math.sin(ar), z), ar); });
    [160,200,235].forEach(a => { const r = SPR + T, ar = a*Math.PI/180;
      rotZ(add(box(0.05,0.16,TW+0.05,0.012), padM, SPX + r*Math.cos(ar), SPY + r*Math.sin(ar), z), ar); });

    // road wheels: twin discs with internal shock absorption (big hub plates), suspension arms
    wheelXs.forEach(x => {
      add(box(0.3,0.14,0.2,0.03), steel, x + 0.1, WY + 0.05, sd*1.01);                     // torsion arm boss
      rotX(add(cyl(WR,WR,0.14,14), greenD, x, WY, sd*(TZ-0.2)), Math.PI/2);                  // inner disc
      rotX(add(cyl(WR,WR,0.14,14), greenD, x, WY, sd*(TZ+0.2)), Math.PI/2);                  // outer disc
      rotX(add(cyl(0.25,0.27,0.05,14), green, x, WY, sd*(TZ+0.29)), Math.PI/2);               // shock-absorber cover
      rotX(add(cyl(0.09,0.11,0.07,8), steel, x, WY, sd*(TZ+0.335)), Math.PI/2);               // hub cap
    });
    // front idler
    rotX(add(cyl(IDR,IDR,0.14,12), greenD, IDX, IDY, sd*(TZ-0.2)), Math.PI/2);
    rotX(add(cyl(IDR,IDR,0.14,12), greenD, IDX, IDY, sd*(TZ+0.2)), Math.PI/2);
    rotX(add(cyl(0.1,0.12,0.12,8), steel, IDX, IDY, sd*(TZ+0.3)), Math.PI/2);
    add(box(0.5,0.18,0.2,0.03), steel, IDX - 0.25, IDY + 0.04, sd*1.02);                      // idler crank
    // rear drive sprocket: toothed rings + final drive housing
    rotX(add(cyl(SPR+0.04,SPR+0.04,0.08,14), steel, SPX, SPY, sd*(TZ-0.16)), Math.PI/2);
    rotX(add(cyl(SPR+0.04,SPR+0.04,0.08,14), steel, SPX, SPY, sd*(TZ+0.16)), Math.PI/2);
    rotX(add(cyl(SPR-0.04,SPR-0.04,0.26,10), greenD, SPX, SPY, sd*TZ), Math.PI/2);
    rotX(add(cyl(0.13,0.15,0.14,10), steel, SPX, SPY, sd*(TZ+0.27)), Math.PI/2);
    rotX(add(cyl(0.24,0.28,0.2,10), greenD, SPX + 0.05, SPY + 0.02, sd*1.02), Math.PI/2);    // final drive
    for(let k=0;k<6;k++){ const a = k/6*Math.PI*2;
      add(box(0.05,0.05,0.03,0.01), steel, SPX + Math.cos(a)*0.08, SPY + Math.sin(a)*0.08, sd*(TZ+0.35)); }
  });

  // =====================================================================
  // TURRET — long, low, flattened cast dome (stacked faceted frustums), set well back
  // =====================================================================
  const TG = group(-0.25, ROOF, 0);
  const N = 16;
  const outline = s => Array.from({length:N}, (_,i) => {
    const th = i/N*Math.PI*2, c = Math.cos(th), sn = Math.sin(th);
    const ax = c >= 0 ? 1.55 : 1.85, az = 1.45 - 0.22*Math.max(0, -c);
    return [c*ax*s, sn*az*s];
  });
  const LAY = [[0,0.90],[0.18,1.0],[0.42,0.94],[0.62,0.78],[0.75,0.56],[0.82,0.36]];
  add(cyl(1.22,1.28,0.1,16), seam, 0, 0.04, 0, TG);                                  // turret ring collar
  for(let i=0;i<LAY.length-1;i++) frustum(outline(LAY[i][1]), outline(LAY[i+1][1]), LAY[i][0], LAY[i+1][0], green, TG);
  // dome surface height
  function domeY(x, z){
    const ax = x >= 0 ? 1.55 : 1.85, th = Math.atan2(z/1.4, x/ax), az = 1.45 - 0.22*Math.max(0, -Math.cos(th));
    const r = Math.hypot(x/ax, z/az);
    if(r <= LAY[5][1]) return LAY[5][0];
    for(let i=5;i>1;i--){ const [y1,s1] = LAY[i], [y0,s0] = LAY[i-1];
      if(r <= s0) return y1 + (y0 - y1)*(r - s1)/(s0 - s1); }
    return LAY[1][0];
  }
  // casting seam around the dome
  // team-colour bands on both turret flanks, following the facets
  [[2,3,4,5],[10,11,12,13]].forEach(list => list.forEach(i => {
    const o1 = outline(1.0), o2 = outline(0.94), j = (i+1)%N;
    const f = face([o1[i][0],0.18,o1[i][1]],[o1[j][0],0.18,o1[j][1]],[o2[i][0],0.42,o2[i][1]],[o1[i][0]+o1[j][0],0,o1[i][1]+o1[j][1]]);
    const chord = Math.hypot(o1[j][0]-o1[i][0], o1[j][1]-o1[i][1]) * 0.97;
    f.put(add(box(chord*0.9,0.026,0.17,0.008), team, 0,0,0, TG), 0.5, 0.5, 0.012);
  }));

  // ---- mantlet and 130 mm S-70 gun ----
  const GY = 0.42;
  rotX(add(cyl(0.4,0.4,1.0,14), green, 1.38, GY, 0, TG), Math.PI/2);                     // cast mantlet barrel
  frustum([[1.45,-0.42],[1.45,0.42],[1.92,0.3],[1.92,-0.3]], [[1.45,-0.38],[1.45,0.38],[1.88,0.26],[1.88,-0.26]], GY-0.3, GY+0.3, green, TG);
  [-1,1].forEach(sd => rotX(add(cyl(0.42,0.42,0.06,14), greenD, 1.38, GY, sd*0.5, TG), Math.PI/2));  // mantlet end caps
  const gx = (a, b, r0, r1, mat, seg=12) => { const m = add(cyl(r1, r0, b-a, seg), mat, (a+b)/2, GY, 0, TG); m.rotation.z = -Math.PI/2; return m; };
  gx(1.9, 2.5, 0.2, 0.19, green);          // gun sleeve / armoured collar
  gx(2.5, 4.4, 0.145, 0.135, green);        // barrel, rear tube
  gx(4.2, 4.5, 0.16, 0.16, greenD);         // tube joint collar
  gx(4.4, 7.0, 0.13, 0.115, green);         // barrel, front tube
  // multi-baffle muzzle brake
  gx(6.95, 7.55, 0.14, 0.14, steel, 10);
  for(let k=0;k<6;k++) gx(7.0 + k*0.1, 7.04 + k*0.1, 0.2, 0.2, steel, 10);
  [-1,1].forEach(sd => add(box(0.56,0.24,0.04,0.01), dark, 7.25, GY, sd*0.16, TG));     // side slots plates
  // coaxial guns in the mantlet: 14.5 mm right, two 7.62 mm left
  [[0.24,0.035,0.7],[-0.22,0.022,0.45],[-0.3,0.022,0.45]].forEach(([z,r,L]) => {
    const m = add(cyl(r, r, L, 6), steel, 1.86 + L/2, GY - 0.12, z, TG); m.rotation.z = Math.PI/2;
    rotZ(add(cyl(r*2.2, r*2.2, 0.06, 6), dark, 1.88, GY - 0.12, z, TG), Math.PI/2);
  });

  // ---- commander's cupola (left rear) with vision blocks ----
  const cx = -0.35, cz = -0.62, cy = domeY(cx, cz);
  add(cyl(0.34,0.38,0.26,12), green, cx, cy + 0.04, cz, TG);
  add(cyl(0.27,0.3,0.08,12), greenD, cx, cy + 0.21, cz, TG);
  add(box(0.22,0.06,0.12,0.02), steel, cx - 0.05, cy + 0.27, cz, TG);
  for(let k=0;k<7;k++){ const a = k/7*Math.PI*2;
    const v = add(box(0.12,0.08,0.06,0.01), mats.glass, cx + Math.cos(a)*0.35, cy + 0.11, cz + Math.sin(a)*0.35, TG); v.rotation.y = -a; }
  // loader's hatch (right) and periscopes
  const lx = -0.25, lz = 0.6, ly = domeY(lx, lz);
  add(cyl(0.3,0.32,0.08,12), green, lx, ly + 0.02, lz, TG);
  add(box(0.08,0.06,0.5,0.01), steel, lx - 0.26, ly + 0.05, lz, TG);                    // hinge
  add(box(0.2,0.04,0.04,0.01), steel, lx + 0.12, ly + 0.08, lz, TG);                    // handle
  [[0.35,0.62],[0.55,-0.55],[0.1,0.05]].forEach(([x,z]) => {
    const y = domeY(x, z);
    add(box(0.16,0.14,0.14,0.02), dark, x, y + 0.03, z, TG);
    add(box(0.03,0.06,0.1,0.005), mats.glass, x + 0.08, y + 0.06, z, TG);
  });
  // gunner's sight hood (front left)
  { const x = 0.85, z = -0.5, y = domeY(x, z);
    add(box(0.42,0.22,0.26), green, x, y + 0.05, z, TG);
    add(box(0.04,0.1,0.18,0.01), mats.glass, x + 0.22, y + 0.08, z, TG); }
  // ventilator dome and lifting hooks
  { const y = domeY(0.45, 0.2); add(cyl(0.14,0.18,0.1,10), greenD, 0.45, y + 0.03, 0.2, TG); }
  [[0.9,0.85],[0.9,-0.95],[-1.2,0.75],[-1.2,-0.75]].forEach(([x,z]) => {
    const y = domeY(x, z);
    add(new THREE.TorusGeometry(0.07,0.022,4,8), steel, x, y + 0.04, z, TG).rotation.y = Math.atan2(z, x);
  });
  // grab rails along the turret flanks
  [-1,1].forEach(sd => {
    const pts = [[-1.2,0.5],[-0.4,0.6],[0.4,0.6]].map(([x,yy]) => { const o = outline(1); return [x, yy]; });
    const z0 = sd*1.27, ya = 0.5;
    rod([-1.05,ya,sd*1.18],[0.35,ya,sd*1.34], 0.018, steel, 4, TG);
    [[-1.05,1.18],[0.35,1.34]].forEach(([x,z]) => rod([x,ya,sd*z],[x*0.95,ya-0.02,sd*(z-0.1)], 0.018, steel, 4, TG));
  });
  // radio antenna on the left rear
  { const x = -1.1, z = -0.6, y = domeY(x, z);
    add(cyl(0.07,0.09,0.1,8), dark, x, y + 0.03, z, TG);
    add(cyl(0.012,0.018,1.5,5), dark, x, y + 0.8, z, TG); }

  // ---- twin 14.5 mm KPVT on a ring mount at the turret roof rear ----
  { const x = -0.95, z = 0.05, y = domeY(x, z);
    const MG = group(x, y, z, TG);
    add(cyl(0.38,0.4,0.08,16), greenD, 0, 0.02, 0, MG);                             // base ring
    add(new THREE.TorusGeometry(0.36,0.035,5,16), steel, 0, 0.1, 0, MG).rotation.x = Math.PI/2;
    add(cyl(0.08,0.1,0.32,8), steel, 0, 0.22, 0, MG);                               // pintle post
    add(box(0.5,0.12,0.42), green, 0.02, 0.4, 0, MG);                               // cradle
    [-1,1].forEach(sd => add(box(0.12,0.22,0.06,0.02), green, 0.05, 0.36, sd*0.24, MG));   // trunnion cheeks
    [-0.12,0.12].forEach(zz => {
      add(box(0.7,0.14,0.12,0.02), dark, 0.05, 0.53, zz, MG);                       // receiver
      const b = add(cyl(0.028,0.028,1.25,6), steel, 1.0, 0.54, zz, MG); b.rotation.z = Math.PI/2;
      const jk = add(cyl(0.05,0.05,0.5,6), dark, 0.62, 0.54, zz, MG); jk.rotation.z = Math.PI/2;   // barrel jacket
      const fh = add(cyl(0.045,0.04,0.12,6), dark, 1.66, 0.54, zz, MG); fh.rotation.z = Math.PI/2;
    });
    [-1,1].forEach(sd => add(box(0.3,0.22,0.12), M(0x5a6334), -0.05, 0.42, sd*0.33, MG));   // ammo boxes
    rod([-0.28,0.52,0],[-0.5,0.5,0], 0.02, steel, 4, MG);                           // spade grips
    add(box(0.05,0.12,0.24,0.01), steel, -0.52, 0.5, 0, MG);
  }
}});
