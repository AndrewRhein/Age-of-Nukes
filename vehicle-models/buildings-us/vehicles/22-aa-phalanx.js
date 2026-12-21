// Gatling AA tower — land-based close-in weapon system site (US, C-RAM style) on a 20 m × 20 m gravel lot.
// +X = front (gate / street side), +Y up, +Z right. Units metres.
registerVehicle({ id:'aa-phalanx', name:'Gatling AA tower', nation:'United States', role:'Fixed rapid-fire close-in air defence', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3;
  const PI = Math.PI;

  // ---------- materials ----------
  const gravel   = paint(0x8a877e);
  const gravelLt = paint(0xa29d90);
  const concrete = paint(0xaba79e);
  const towerM   = paint(0x8c8a7b);
  const galv     = M(0x9a9d99, {roughness:0.6});
  const mountG   = paint(0x99a0a3);
  const mountD   = M(0x6b7174, {roughness:0.7});
  const white    = paint(0xebe9e3);
  const hesFill  = paint(0xb8a47b);
  const soil     = paint(0x7d6c52);
  const wire     = M(0x5f625f, {roughness:0.6});
  const fenceM   = M(0x8f9395, {roughness:0.55});
  const haze     = M(0x8f9395, {transparent:true, opacity:0.18, side:THREE.DoubleSide, depthWrite:false});
  const shelterM = paint(0xc4b38d);
  const shelterD = paint(0xa8987a);
  const oliveM   = paint(0x59623a);
  const oliveD   = paint(0x464d2e);
  const tanM     = paint(0xb7a47e);
  const yellow   = M(0xd9b02c, {roughness:0.6});
  const black    = mats.dark;
  const steel    = mats.steel;
  const rubber   = mats.rubber;
  const glass    = mats.glass;
  const lamp     = M(0xf6f2df, {emissive:new THREE.Color(0x777060)});
  const bagM     = paint(0xa99b73);
  const bagM2    = paint(0x9c8e68);
  const wood     = paint(0x9a7a52);
  const cableM   = M(0x1e1e1e);
  const ocp      = paint(0x8f876a);
  const coyote   = paint(0x7c6b4d);
  const skin     = M(0xb48a68);
  const red      = mats.red;

  const G0 = 0.12;                       // gravel top
  // ---------- small helpers ----------
  const rz = m => (m.rotation.z = PI/2, m);   // cylinder axis along X
  const rx = m => (m.rotation.x = PI/2, m);   // cylinder axis along Z
  // straight member between two local points (box section t×t, or round)
  function bar(a, b, t, mat, parent, round, seg){
    const d = new V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const geo = round ? cyl(t, t, L, seg||6) : new THREE.BoxGeometry(t, L, t);
    const m = add(geo, mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  // flat cable lying on the gravel along a polyline (x,z)
  function cable(pts, r, mat){
    for(let i=0;i<pts.length-1;i++){
      const a = pts[i], b = pts[i+1];
      bar([a[0], a.length>2?a[2]:G0+r, a[1]], [b[0], b.length>2?b[2]:G0+r, b[1]], r, mat||cableM, undefined, true, 5);
    }
  }
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

  // ================= LOT =================
  add(box(20, G0, 20, 0.02), gravel, 0, G0/2, 0);
  // compacted lighter path from gate to the barrier opening
  add(new THREE.BoxGeometry(5.9, 0.02, 2.3), gravelLt, 6.75, G0+0.004, 0);

  // ================= TOWER =================
  const TX = -1, TZ = 0, TH = 1.4, DECK = 8.0, DT = DECK + 0.25;   // DT = deck top
  add(box(3.9, 0.14, 3.9, 0.03), concrete, TX, G0+0.07, TZ);        // foundation slab (top 0.26)
  const LEGB = 0.48;
  [-1,1].forEach(sx => [-1,1].forEach(sz => {
    const x = TX + sx*TH, z = TZ + sz*TH;
    add(box(0.7, 0.18, 0.7, 0.03), concrete, x, 0.35, z);           // pier cap
    add(new THREE.BoxGeometry(0.52, 0.04, 0.52), steel, x, 0.46, z); // base plate
    [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b]) => {
      add(cyl(0.025,0.025,0.1,6), steel, x+a*0.2, 0.51, z+b*0.2);   // anchor bolt
      add(box(0.06,0.03,0.06,0.01), steel, x+a*0.2, 0.495, z+b*0.2); // nut
    });
    add(box(0.3, DECK-LEGB, 0.3, 0.03), towerM, x, (LEGB+DECK)/2, z); // box-girder leg
    // stiffener gussets at the foot
    add(new THREE.BoxGeometry(0.03, 0.3, 0.42), towerM, x, 0.63, z);
    add(new THREE.BoxGeometry(0.42, 0.3, 0.03), towerM, x, 0.63, z);
    add(new THREE.BoxGeometry(0.4, 0.04, 0.4), steel, x, DECK-0.02, z); // leg cap plate
  }));
  // horizontal girts and X bracing on all four faces
  const LV = [0.75, 2.6, 4.4, 6.2, 7.85];
  LV.slice(1).forEach(y => {
    [-1,1].forEach(s => {
      add(box(2*TH, 0.18, 0.12, 0.02), towerM, TX, y, TZ + s*TH);
      add(box(0.12, 0.18, 2*TH, 0.02), towerM, TX + s*TH, y, TZ);
    });
  });
  for(let i=0;i<LV.length-1;i++){
    const y0 = LV[i] + 0.12, y1 = LV[i+1] - 0.12, ym = (y0+y1)/2;
    [-1,1].forEach(s => {
      const z = TZ + s*TH, x = TX + s*TH;
      bar([TX-TH+0.12, y0, z], [TX+TH-0.12, y1, z], 0.08, towerM);
      bar([TX+TH-0.12, y0, z], [TX-TH+0.12, y1, z], 0.08, towerM);
      bar([x, y0, TZ-TH+0.12], [x, y1, TZ+TH-0.12], 0.08, towerM);
      bar([x, y0, TZ+TH-0.12], [x, y1, TZ-TH+0.12], 0.08, towerM);
      add(new THREE.BoxGeometry(0.26, 0.26, 0.03), towerM, TX, ym, z + s*0.04);   // crossing gusset
      add(new THREE.BoxGeometry(0.03, 0.26, 0.26), towerM, x + s*0.04, ym, TZ);
      add(cyl(0.03,0.03,0.05,6), steel, TX, ym, z + s*0.07).rotation.x = PI/2;     // gusset bolt
      add(cyl(0.03,0.03,0.05,6), steel, x + s*0.07, ym, TZ).rotation.z = PI/2;
    });
  }
  // gusset plates where girts meet legs
  LV.slice(1).forEach(y => [-1,1].forEach(sx => [-1,1].forEach(sz => {
    const x = TX + sx*TH, z = TZ + sz*TH;
    add(new THREE.BoxGeometry(0.42, 0.32, 0.025), towerM, x - sx*0.12, y, z + sz*0.165);
    add(new THREE.BoxGeometry(0.025, 0.32, 0.42), towerM, x + sx*0.165, y, z - sz*0.12);
  })));

  // ---------- platform ----------
  const PH = 2.2;   // platform half size
  // edge channels and cross beams
  [-1,1].forEach(s => {
    add(box(2*PH, 0.2, 0.1, 0.02), towerM, TX, DECK+0.1, TZ + s*(PH-0.05));
    add(box(0.1, 0.2, 2*PH, 0.02), towerM, TX + s*(PH-0.05), DECK+0.1, TZ);
    add(box(2*PH, 0.2, 0.16, 0.02), towerM, TX, DECK+0.1, TZ + s*TH);
    add(box(0.16, 0.2, 2*PH, 0.02), towerM, TX + s*TH, DECK+0.1, TZ);
  });
  add(new THREE.BoxGeometry(2*PH, 0.05, 2*PH), steel, TX, DT-0.025, TZ);             // deck plate
  for(let i=0;i<15;i++) add(new THREE.BoxGeometry(2*PH-0.1, 0.02, 0.04), galv, TX, DT+0.005, TZ - PH + 0.15 + i*0.293); // grating bars
  // knee braces under the overhang
  [-1,1].forEach(sx => [-1,1].forEach(sz => {
    const x = TX + sx*TH, z = TZ + sz*TH;
    bar([x + sx*0.15, DECK-1.0, z], [x + sx*(PH-TH), DECK-0.02, z], 0.08, towerM);
    bar([x, DECK-1.0, z + sz*0.15], [x, DECK-0.02, z + sz*(PH-TH)], 0.08, towerM);
  }));
  // railing: posts every ~1.1 m, gap on the ladder (−X) side
  const RH = 1.07;
  const postsAlong = [-PH+0.05, -1.1, 0, 1.1, PH-0.05];
  const railSides = [
    {axis:'x', fix:TZ+PH-0.04}, {axis:'x', fix:TZ-PH+0.04},
    {axis:'z', fix:TX+PH-0.04}, {axis:'z', fix:TX-PH+0.04, gap:true}
  ];
  railSides.forEach(sd => {
    const P = sd.gap ? [-PH+0.05, -1.2, -0.42, 0.42, 1.2, PH-0.05] : postsAlong;
    P.forEach(u => {
      const x = sd.axis==='x' ? TX+u : sd.fix, z = sd.axis==='x' ? sd.fix : TZ+u;
      add(new THREE.BoxGeometry(0.05, RH, 0.05), yellow, x, DT+RH/2, z);
    });
    const spans = sd.gap ? [[-PH+0.05,-0.42],[0.42,PH-0.05]] : [[-PH+0.05,PH-0.05]];
    spans.forEach(([u0,u1]) => {
      const um = (u0+u1)/2, L = u1-u0;
      [RH, RH*0.52].forEach(h => {
        const g = sd.axis==='x' ? new THREE.BoxGeometry(L, 0.05, 0.05) : new THREE.BoxGeometry(0.05, 0.05, L);
        add(g, yellow, sd.axis==='x'?TX+um:sd.fix, DT+h-0.02, sd.axis==='x'?sd.fix:TZ+um);
      });
      const tg = sd.axis==='x' ? new THREE.BoxGeometry(L, 0.12, 0.02) : new THREE.BoxGeometry(0.02, 0.12, L);
      add(tg, towerM, sd.axis==='x'?TX+um:sd.fix, DT+0.06, sd.axis==='x'?sd.fix:TZ+um);   // toe board
    });
  });
  // self-closing safety gate across the ladder opening
  add(new THREE.BoxGeometry(0.04, 0.04, 0.8), yellow, TX-PH+0.04, DT+0.56, TZ);
  add(new THREE.BoxGeometry(0.04, 0.04, 0.8), yellow, TX-PH+0.04, DT+1.02, TZ);
  add(new THREE.BoxGeometry(0.04, 0.5, 0.04), yellow, TX-PH+0.04, DT+0.79, TZ+0.38);
  add(cyl(0.035,0.035,0.12,6), steel, TX-PH+0.04, DT+0.79, TZ-0.42);                 // spring hinge
  // team bands on both side fascias of the platform (segmented)
  [-1,1].forEach(s => {
    for(let i=0;i<4;i++) add(new THREE.BoxGeometry(0.98, 0.15, 0.03), team, TX - PH + 0.58 + i*1.08, DECK+0.1, TZ + s*(PH+0.01));
  });

  // ---------- ladder with safety cage (−X face) ----------
  const LX = TX - PH - 0.2;
  [-0.25, 0.25].forEach(z => {
    add(new THREE.BoxGeometry(0.06, DT+1.1-G0, 0.08), galv, LX, (G0 + DT+1.1)/2, z);
    add(new THREE.BoxGeometry(0.2, 0.04, 0.2), galv, LX, G0+0.02, z);                  // foot plate
    LV.slice(1,4).forEach(y => add(new THREE.BoxGeometry((TX-TH-0.06) - LX, 0.08, 0.06), galv, ((TX-TH-0.06)+LX)/2, y, z)); // standoff brackets
    add(new THREE.BoxGeometry(0.26, 0.08, 0.06), galv, LX + 0.12, DECK+0.1, z);        // deck bracket
  });
  for(let y = 0.42; y < DT-0.05; y += 0.3) rx(add(cyl(0.018,0.018,0.5,6), galv, LX, y, 0));
  add(new THREE.BoxGeometry(0.24, 0.04, 0.62), steel, LX + 0.1, DT-0.02, 0);          // landing step
  // cage hoops
  const CR = 0.38, CY0 = 2.5;
  const hoopGeo = new THREE.TorusGeometry(CR, 0.022, 4, 10, PI); hoopGeo.rotateX(PI/2); hoopGeo.rotateY(-PI/2);
  for(let y = CY0; y <= DT+1.05; y += 0.6){
    const h = add(hoopGeo, galv, LX, y, 0); h.scale.x = 1.8;
    [-1,1].forEach(s => add(new THREE.BoxGeometry(0.04,0.04,0.16), galv, LX, y, s*0.31));
  }
  [0.35, 0.95, 1.57, 2.2, 2.8].forEach(a => {
    const x = LX - Math.sin(a)*CR*1.8, z = Math.cos(a)*CR;
    add(new THREE.BoxGeometry(0.035, DT+1.05-CY0, 0.035), galv, x, (CY0 + DT+1.05)/2 - 0.15, z);
  });

  // ================= GATLING MOUNT =================
  const CAB = 0.8;
  add(box(1.95, 0.08, 1.95, 0.02), mountD, TX, DT+0.04, TZ);                           // plinth
  add(box(1.8, CAB-0.08, 1.8, 0.04), mountG, TX, DT+0.08+(CAB-0.08)/2, TZ);           // electronics cabinet
  // cabinet doors, handles, louvres
  [-1,1].forEach(s => {
    [-0.42, 0.42].forEach(u => {
      add(new THREE.BoxGeometry(0.02, 0.56, 0.74), mountD, TX + s*0.905, DT+0.45, TZ+u);
      add(new THREE.BoxGeometry(0.03, 0.12, 0.03), steel, TX + s*0.92, DT+0.45, TZ+u - s*0.28);
    });
    [-0.42, 0.42].forEach(u => add(new THREE.BoxGeometry(0.74, 0.56, 0.02), mountD, TX+u, DT+0.38, TZ + s*0.905));
    add(new THREE.BoxGeometry(1.5, 0.12, 0.03), team, TX, DT+0.72, TZ + s*0.91);      // team band on mount base
  });
  for(let i=0;i<5;i++) add(new THREE.BoxGeometry(0.03, 0.03, 0.6), steel, TX-0.925, DT+0.28+i*0.07, TZ+0.42); // louvre slats

  const TR = group(TX, DT+CAB, TZ); TR.rotation.y = -0.32;          // training (yaw)
  add(cyl(0.92,0.92,0.07,24), mountD, 0, 0.035, 0, TR);               // bearing ring
  for(let i=0;i<16;i++){ const a = i/16*2*PI; add(cyl(0.025,0.025,0.04,6), steel, Math.cos(a)*0.885, 0.09, Math.sin(a)*0.885, TR); }
  add(cyl(0.84,0.87,0.28,24), mountG, 0, 0.21, 0, TR);                // turntable
  // yoke arms
  const EY = 1.38;
  [-1,1].forEach(s => {
    add(box(0.64, 1.2, 0.14, 0.03), mountG, 0, 0.35+0.6, s*0.64, TR);
    add(box(0.12, 0.9, 0.1, 0.02), mountG, -0.2, 0.8, s*0.75, TR);      // outer rib
    add(box(0.12, 0.9, 0.1, 0.02), mountG, 0.2, 0.8, s*0.75, TR);
    rx(add(cyl(0.17,0.17,0.12,12), mountD, 0, EY, s*0.77, TR));           // trunnion cap
    rx(add(cyl(0.08,0.08,0.06,8), steel, 0, EY, s*0.86, TR));
  });
  add(box(0.4, 0.34, 0.16, 0.03), mountD, -0.15, 0.95, 0.8, TR);         // elevation drive
  add(box(0.45, 0.3, 0.32, 0.03), mountD, 0.15, 0.5, -0.88, TR);         // training drive
  rx(add(cyl(0.08,0.08,0.12,8), steel, 0.15, 0.5, -1.07, TR));

  const E = group(0, EY, 0, TR); E.rotation.z = 0.3;                     // elevating mass
  rx(add(cyl(0.08,0.08,1.42,8), steel, 0, 0, 0, E));                      // trunnion shaft
  // ammunition drum and feed
  rz(add(cyl(0.36,0.36,1.5,16), mountG, -0.2, -0.2, 0, E));
  [-0.8, -0.2, 0.4].forEach(x => rz(add(cyl(0.38,0.38,0.05,16), mountD, x, -0.2, 0, E)));
  rz(add(cyl(0.3,0.3,0.06,14), mountD, 0.58, -0.2, 0, E));
  rz(add(cyl(0.2,0.34,0.14,14), mountG, -1.0, -0.2, 0, E));
  add(box(1.3, 0.22, 0.64, 0.03), mountD, -0.05, 0.27, 0, E);            // equipment frame / cradle
  // 20 mm six-barrel rotary cannon
  rz(add(cyl(0.17,0.17,0.62,12), mountG, 0.76, 0.3, 0, E));               // rotor housing
  rz(add(cyl(0.08,0.08,0.3,8), mountD, 0.58, 0.3, 0.22, E));              // gun drive motor
  rz(add(cyl(0.14,0.14,0.06,12), mountD, 1.08, 0.3, 0, E));
  for(let k=0;k<6;k++){ const a = k/6*2*PI; rz(add(cyl(0.028,0.028,1.95,6), steel, 1.98, 0.3+Math.cos(a)*0.095, Math.sin(a)*0.095, E)); }
  rz(add(cyl(0.135,0.135,0.06,12), mountD, 2.0, 0.3, 0, E));              // mid clamp
  rz(add(cyl(0.15,0.15,0.14,12), mountD, 2.84, 0.3, 0, E));               // muzzle clamp
  // feed and return chutes
  [-1,1].forEach(s => {
    bar([0.1, 0.0, s*0.3], [0.45, 0.16, s*0.26], 0.1, mountD, E);
    bar([0.45, 0.16, s*0.26], [0.62, 0.3, s*0.15], 0.1, mountD, E);
  });
  // radar housing ("R2-D2" dome)
  add(cyl(0.58,0.58,0.06,20), mountD, -0.05, 0.41, 0, E);
  add(cyl(0.55,0.55,0.95,20), white, -0.05, 0.38+0.475, 0, E);
  add(new THREE.SphereGeometry(0.55, 20, 8, 0, 2*PI, 0, PI/2), white, -0.05, 1.33, 0, E);
  add(cyl(0.3,0.3,0.72,14), white, 0.36, 0.8, 0, E);                       // tracking radar bulge
  [0.86, 1.33].forEach(y => add(cyl(0.556,0.556,0.025,20), mountD, -0.05, y, 0, E));
  add(box(0.5, 0.5, 0.5, 0.04), mountG, -0.68, 0.62, 0, E);               // servo electronics pack
  // EO/FLIR sensor on the left side
  add(box(0.2, 0.1, 0.3, 0.02), mountD, 0.2, 0.62, -0.62, E);
  add(box(0.42, 0.32, 0.3, 0.03), mountG, 0.25, 0.62, -0.86, E);
  rz(add(cyl(0.09,0.09,0.04,10), glass, 0.47, 0.62, -0.86, E));
  add(new THREE.BoxGeometry(0.12, 0.03, 0.32), mountD, 0.48, 0.79, -0.86, E);

  // ================= HESCO BARRIER RING =================
  const U = 1.06, HH = 1.25, RX0 = TX - 4.5*U, RX1 = TX + 4.5*U;   // outer x
  const RZ1 = 3*U + U;                                            // outer |z|
  function hesco(x, z, along){   // along: 'x' wall runs along x (mesh on ±z faces), 'z' runs along z
    const y = G0 + HH/2;
    add(new THREE.BoxGeometry(U-0.05, HH-0.03, U-0.05), hesFill, x, y-0.015, z);
    add(new THREE.BoxGeometry(U-0.16, 0.03, U-0.16), soil, x, G0+HH-0.035, z);
    [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b]) => add(new THREE.BoxGeometry(0.035, HH, 0.035), wire, x+a*(U/2-0.02), y, z+b*(U/2-0.02)));
    [-1,1].forEach(s => {
      add(new THREE.BoxGeometry(U, 0.03, 0.03), wire, x, G0+HH-0.015, z+s*(U/2-0.02));
      add(new THREE.BoxGeometry(0.03, 0.03, U), wire, x+s*(U/2-0.02), G0+HH-0.015, z);
      if(along==='x'){
        [0.42, 0.84].forEach(h => add(new THREE.BoxGeometry(U-0.04, 0.02, 0.02), wire, x, G0+h, z+s*(U/2-0.015)));
        add(new THREE.BoxGeometry(0.02, HH-0.06, 0.02), wire, x, y, z+s*(U/2-0.015));
      } else {
        [0.42, 0.84].forEach(h => add(new THREE.BoxGeometry(0.02, 0.02, U-0.04), wire, x+s*(U/2-0.015), G0+h, z));
        add(new THREE.BoxGeometry(0.02, HH-0.06, 0.02), wire, x+s*(U/2-0.015), y, z);
      }
    });
  }
  for(let i=0;i<9;i++){
    const x = RX0 + U/2 + i*U;
    [-1,1].forEach(s => {
      hesco(x, s*(RZ1-U/2), 'x');
      add(new THREE.BoxGeometry(U-0.22, 0.2, 0.025), team, x, G0+0.95, s*(RZ1+0.002));   // team band (outer face)
    });
  }
  for(let j=0;j<6;j++){
    const z = -3*U + U/2 + j*U;
    hesco(RX0 + U/2, z, 'z');
    if(j<2 || j>3) hesco(RX1 - U/2, z, 'z');
  }
  // ================= OPERATOR SHELTER (prefab ISO shelter) =================
  const SX0 = 5.4, SX1 = 7.9, SZ0 = 3.3, SZ1 = 8.8, SB = 0.45, ST = 2.75;
  const SXc = (SX0+SX1)/2, SZc = (SZ0+SZ1)/2;
  [[SX0+0.15,SZ0+0.15],[SX0+0.15,SZ1-0.15],[SX1-0.15,SZ0+0.15],[SX1-0.15,SZ1-0.15],[SX0+0.15,SZc],[SX1-0.15,SZc]].forEach(([x,z]) => {
    add(box(0.3, 0.2, 0.3, 0.02), concrete, x, G0+0.1, z);                 // cribbing block
    add(cyl(0.05,0.05,SB-G0-0.2,8), steel, x, G0+0.2+(SB-G0-0.2)/2, z);    // levelling jack
    add(new THREE.BoxGeometry(0.2, 0.03, 0.2), steel, x, SB-0.015, z);
  });
  add(box(SX1-SX0, ST-SB, SZ1-SZ0, 0.05), shelterM, SXc, (SB+ST)/2, SZc);
  add(box(SX1-SX0+0.08, 0.07, SZ1-SZ0+0.08, 0.02), shelterD, SXc, ST+0.03, SZc);   // roof cap
  [[SX0,SZ0],[SX0,SZ1],[SX1,SZ0],[SX1,SZ1]].forEach(([x,z]) => [SB+0.09, ST-0.09].forEach(y =>
    add(box(0.2, 0.18, 0.2, 0.02), shelterD, x + (x<SXc?0.08:-0.08), y, z + (z<SZc?0.08:-0.08))));  // corner castings
  // vertical panel seams on both long faces
  [SX0-0.012, SX1+0.012].forEach(x => { for(let z = SZ0+0.92; z < SZ1-0.3; z += 0.92) add(new THREE.BoxGeometry(0.02, ST-SB-0.3, 0.04), shelterD, x, (SB+ST)/2, z); });
  // door, frame, handle, window, light, steps (−X face)
  const DZ = 4.3;
  add(new THREE.BoxGeometry(0.05, 2.06, 1.06), shelterD, SX0-0.02, SB+1.05, DZ);
  add(new THREE.BoxGeometry(0.06, 1.95, 0.92), tanM, SX0-0.04, SB+1.0, DZ);
  add(new THREE.BoxGeometry(0.04, 0.3, 0.32), glass, SX0-0.07, SB+1.55, DZ);
  add(new THREE.BoxGeometry(0.06, 0.04, 0.16), steel, SX0-0.09, SB+0.98, DZ-0.32);
  add(new THREE.BoxGeometry(0.06, 0.04, 0.04), steel, SX0-0.08, SB+0.98, DZ-0.26);
  add(new THREE.BoxGeometry(0.3, 0.06, 1.2), shelterD, SX0-0.15, SB+2.12, DZ);      // rain hood
  add(new THREE.BoxGeometry(0.12, 0.1, 0.2), steel, SX0-0.06, SB+2.28, DZ+0.62);   // door light
  add(new THREE.BoxGeometry(0.03, 0.07, 0.16), lamp, SX0-0.13, SB+2.27, DZ+0.62);
  // steps
  [-0.42, 0.42].forEach(dz => bar([SX0-0.55, G0, DZ+dz], [SX0-0.03, SB-0.02, DZ+dz], 0.06, steel));
  [0.12, 0.24].forEach((h,i) => add(new THREE.BoxGeometry(0.22, 0.03, 0.82), galv, SX0-0.36+i*0.18, G0+h+0.05, DZ));
  add(new THREE.BoxGeometry(0.4, 0.03, 0.9), galv, SX0-0.06, SB-0.03, DZ);
  [-0.44, 0.44].forEach(dz => {
    add(new THREE.BoxGeometry(0.04, 0.9, 0.04), galv, SX0-0.5, G0+0.45+0.05, DZ+dz);
    bar([SX0-0.5, G0+0.95, DZ+dz], [SX0-0.06, SB+0.9, DZ+dz], 0.04, galv);
    add(new THREE.BoxGeometry(0.06, 0.04, 0.04), galv, SX0-0.04, SB+0.9, DZ+dz);
  });
  // windows
  [[SX0, 7.3], [SX1, 5.2], [SX1, 7.3]].forEach(([x,z]) => {
    const o = x < SXc ? -1 : 1;
    add(new THREE.BoxGeometry(0.04, 0.62, 0.92), shelterD, x + o*0.02, SB+1.45, z);
    add(new THREE.BoxGeometry(0.04, 0.5, 0.8), glass, x + o*0.04, SB+1.45, z);
    add(new THREE.BoxGeometry(0.03, 0.5, 0.03), shelterD, x + o*0.06, SB+1.45, z);
    add(new THREE.BoxGeometry(0.12, 0.04, 0.96), shelterD, x + o*0.06, SB+1.13, z);   // sill
  });
  // team bands along both long faces
  [SX0-0.015, SX1+0.015].forEach(x => { for(let i=0;i<5;i++) add(new THREE.BoxGeometry(0.03, 0.2, 0.96), team, x, ST-0.2, SZ0+0.6+i*1.075); });
  // end-wall louvre and cable entry panel (−Z end)
  add(new THREE.BoxGeometry(0.8, 0.5, 0.04), shelterD, SXc+0.4, SB+1.6, SZ0-0.02);
  for(let i=0;i<5;i++) add(new THREE.BoxGeometry(0.74, 0.03, 0.05), steel, SXc+0.4, SB+1.4+i*0.1, SZ0-0.04);
  add(box(0.5, 0.4, 0.14, 0.02), shelterD, SXc-0.6, SB+0.5, SZ0-0.07);
  [-0.15, 0, 0.15].forEach(dx => rx(add(cyl(0.035,0.035,0.08,6), black, SXc-0.6+dx, SB+0.38, SZ0-0.16)));
  // air conditioner on the +Z end
  add(new THREE.BoxGeometry(1.0, 0.06, 0.6), steel, SXc, SB+0.95, SZ1+0.3);           // support shelf
  [-0.42, 0.42].forEach(dx => bar([SXc+dx, SB+0.4, SZ1+0.01], [SXc+dx, SB+0.93, SZ1+0.56], 0.05, steel));
  add(box(1.3, 0.85, 0.6, 0.04), shelterM, SXc, SB+1.405, SZ1+0.3);
  for(let i=0;i<6;i++) add(new THREE.BoxGeometry(0.04, 0.62, 0.03), shelterD, SXc-0.58+i*0.08, SB+1.4, SZ1+0.61);
  rx(add(cyl(0.26,0.26,0.03,16), black, SXc+0.25, SB+1.4, SZ1+0.61));
  rx(add(cyl(0.27,0.27,0.02,16), steel, SXc+0.25, SB+1.4, SZ1+0.63));
  add(new THREE.BoxGeometry(0.03, 0.5, 0.03), steel, SXc+0.25, SB+1.4, SZ1+0.645);
  add(new THREE.BoxGeometry(0.5, 0.03, 0.03), steel, SXc+0.25, SB+1.4, SZ1+0.645);
  bar([SXc-0.55, SB+0.97, SZ1+0.5], [SXc-0.55, G0, SZ1+0.5], 0.02, black, undefined, true);  // condensate pipe
  // roof: antenna, GPS puck, vents
  add(cyl(0.1,0.12,0.12,8), steel, SXc-0.5, ST+0.13, SZ1-0.6);
  add(cyl(0.015,0.025,2.6,6), black, SXc-0.5, ST+0.19+1.3, SZ1-0.6);
  add(cyl(0.08,0.08,0.05,10), white, SXc+0.6, ST+0.09, SZ1-0.6);
  [[SXc, SZ0+1.2],[SXc, SZ0+3.0]].forEach(([x,z]) => { add(box(0.4,0.2,0.4,0.03), shelterD, x, ST+0.16, z); add(new THREE.BoxGeometry(0.5,0.04,0.5), shelterD, x, ST+0.28, z); });
  // fire extinguisher by the door
  add(new THREE.BoxGeometry(0.04, 0.12, 0.12), steel, SX0-0.02, SB+0.95, DZ+0.75);
  add(cyl(0.07,0.07,0.42,8), red, SX0-0.1, SB+0.95, DZ+0.75);
  add(cyl(0.03,0.03,0.06,6), black, SX0-0.1, SB+1.19, DZ+0.75);

  // sandbag blast wall along the −Z end of the shelter
  function bag(x, y, z, ry, alt){ const b = add(box(0.58, 0.16, 0.34, 0.06), alt?bagM2:bagM, x, y, z); b.rotation.y = ry || 0; return b; }
  for(let c=0;c<4;c++) for(let i=0;i<5;i++){
    const off = (c%2)*0.29;
    const x = SX0 + 0.05 + off + i*0.58;
    if(x > SX1 + 0.1) continue;
    bag(x, G0+0.08+c*0.155, SZ0-0.55, 0, (i+c)%3===0);
  }

  // ================= GENERATOR TRAILER =================
  const GN = group(-7.35, 0, 6.9);
  const TY = G0 + 0.38;
  [-1,1].forEach(s => {
    rx(add(cyl(0.38,0.38,0.24,14), rubber, -0.2, TY, s*0.82, GN));
    rx(add(cyl(0.2,0.2,0.26,10), oliveD, -0.2, TY, s*0.82, GN));
    rx(add(cyl(0.07,0.07,0.3,8), steel, -0.2, TY, s*0.82, GN));
    for(let k=0;k<5;k++){ const a = k/5*2*PI; rx(add(cyl(0.02,0.02,0.3,5), steel, -0.2+Math.cos(a)*0.12, TY+Math.sin(a)*0.12, s*0.82, GN)); }
    add(box(1.0, 0.05, 0.34, 0.02), oliveM, -0.2, TY+0.48, s*0.82, GN);       // fender
    add(new THREE.BoxGeometry(0.05, 0.22, 0.05), oliveD, -0.6, TY+0.36, s*0.7, GN);
    add(new THREE.BoxGeometry(0.05, 0.22, 0.05), oliveD, 0.2, TY+0.36, s*0.7, GN);
    add(box(0.7, 0.08, 0.1, 0.02), steel, -0.2, TY+0.08, s*0.55, GN);          // spring pack
    add(new THREE.BoxGeometry(3.0, 0.12, 0.1), oliveD, 0, TY+0.18, s*0.55, GN); // frame rail
    add(new THREE.BoxGeometry(0.06, 0.06, 0.12), red, -1.52, TY+0.22, s*0.5, GN); // tail light
  });
  rx(add(cyl(0.05,0.05,1.5,8), steel, -0.2, TY, 0, GN));                      // axle
  [-1.4, 0.4, 1.45].forEach(x => add(new THREE.BoxGeometry(0.1, 0.1, 1.1), oliveD, x, TY+0.18, 0, GN));
  [-1,1].forEach(s => bar([1.45, TY+0.18, s*0.5], [2.6, TY+0.18, 0], 0.09, oliveD, GN));   // drawbar
  rz(add(new THREE.TorusGeometry(0.09, 0.025, 5, 10), steel, 2.68, TY+0.18, 0, GN));       // lunette
  add(cyl(0.035,0.035,TY+0.18-G0-0.05,6), steel, 2.25, (TY+0.18+G0+0.05)/2, 0, GN);         // jack
  add(cyl(0.1,0.1,0.04,8), steel, 2.25, G0+0.02, 0, GN);
  add(new THREE.BoxGeometry(0.08, 0.14, 0.06), steel, 2.25, TY+0.1, 0.06, GN);
  [-1,1].forEach(s => { add(cyl(0.03,0.03,TY+0.12-G0,6), steel, -1.4, (TY+0.12+G0)/2, s*0.5, GN); add(new THREE.BoxGeometry(0.12,0.03,0.12), steel, -1.4, G0+0.015, s*0.5, GN); });
  const GB = TY + 0.24;
  add(new THREE.BoxGeometry(2.2, 0.1, 1.1), oliveD, 0, GB+0.05, 0, GN);       // skid
  add(box(2.1, 1.12, 1.02, 0.05), oliveM, 0, GB+0.1+0.56, 0, GN);              // genset housing
  [-1,1].forEach(s => {
    for(let i=0;i<7;i++) add(new THREE.BoxGeometry(0.05, 0.5, 0.03), oliveD, -0.85+i*0.1, GB+0.75, s*0.52, GN);  // louvres
    add(new THREE.BoxGeometry(0.75, 0.75, 0.02), oliveD, 0.45, GB+0.62, s*0.515, GN);       // access door
    add(new THREE.BoxGeometry(0.03, 0.12, 0.04), steel, 0.75, GB+0.62, s*0.535, GN);
  });
  add(new THREE.BoxGeometry(0.03, 0.6, 0.7), oliveD, 1.06, GB+0.7, 0, GN);      // control panel door
  add(new THREE.BoxGeometry(0.03, 0.25, 0.35), black, 1.07, GB+0.8, 0, GN);
  add(box(0.18, 0.3, 0.3, 0.02), oliveD, 1.12, GB+0.32, 0.2, GN);               // output box
  add(cyl(0.065,0.065,0.55,8), black, -0.6, GB+1.22+0.27, 0.25, GN);           // exhaust stack
  add(new THREE.BoxGeometry(0.16, 0.03, 0.16), black, -0.6, GB+1.78, 0.25, GN);
  [[-0.95,-0.42],[-0.95,0.42],[0.95,-0.42],[0.95,0.42]].forEach(([x,z]) => add(new THREE.TorusGeometry(0.05,0.015,4,8), steel, x, GB+1.27, z, GN));
  add(cyl(0.05,0.05,0.06,8), black, 0.3, GB+1.25, -0.3, GN);                  // fuel cap
  add(box(0.36, 0.48, 0.16, 0.03), oliveM, 2.0, TY+0.48, 0.25, GN);           // jerrycan on tongue
  add(new THREE.BoxGeometry(0.06, 0.06, 0.2), oliveD, 2.0, TY+0.75, 0.25, GN);
  add(new THREE.BoxGeometry(0.1, 0.06, 0.5), steel, 2.0, TY+0.23, 0.25, GN);  // can bracket
  // ground rod and strap
  add(cyl(0.012,0.012,0.6,5), M(0xb87333), -1.1, G0+0.3, 1.25, GN);
  bar([-1.1, G0+0.5, 1.25], [-0.9, GB+0.2, 0.51], 0.012, M(0x3f8a3a), GN, true, 4);

  // ================= FLOODLIGHT MAST =================
  const FX = 7.6, FZ = -7.6;
  add(box(0.8, 0.5, 0.8, 0.04), concrete, FX, G0+0.25, FZ);
  add(new THREE.BoxGeometry(0.4, 0.03, 0.4), steel, FX, G0+0.515, FZ);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b]) => add(cyl(0.02,0.02,0.07,6), steel, FX+a*0.15, G0+0.55, FZ+b*0.15));
  add(cyl(0.075,0.11,7.0,8), galv, FX, G0+0.53+3.5, FZ);
  const FL = group(FX, G0+7.4, FZ); FL.rotation.y = Math.atan2(TZ-FZ, FX-TX);  // arm faces the tower
  add(new THREE.BoxGeometry(0.12, 0.1, 1.6), galv, 0, 0, 0, FL);
  [-0.6, 0, 0.6].forEach(z => {
    add(new THREE.BoxGeometry(0.06, 0.22, 0.05), galv, -0.07, -0.1, z, FL);
    const hd = add(box(0.18, 0.34, 0.42, 0.03), steel, -0.18, -0.22, z, FL); hd.rotation.z = 0.5;
    const ln = add(new THREE.BoxGeometry(0.03, 0.28, 0.36), lamp, -0.27, -0.27, z, FL); ln.rotation.z = 0.5;
  });
  add(box(0.25, 0.35, 0.16, 0.02), steel, FX, G0+1.3, FZ+0.16);                  // junction box
  for(let i=0;i<6;i++) rz(add(cyl(0.015,0.015,0.24,5), steel, FX, G0+2.2+i*0.45, FZ + (i%2?0.08:-0.08)));  // step bolts

  // ================= AMMO STORE =================
  function pallet(x, z, ry){
    const P = group(x, G0, z); P.rotation.y = ry || 0;
    [-0.45, 0, 0.45].forEach(zz => add(new THREE.BoxGeometry(1.2, 0.1, 0.08), wood, 0, 0.05, zz, P));
    for(let i=0;i<6;i++) add(new THREE.BoxGeometry(1.2, 0.025, 0.14), wood, 0, 0.1125, -0.42+i*0.168, P);
    return P;
  }
  function crate(P, x, y, z){
    add(box(0.56, 0.3, 0.46, 0.02), oliveM, x, y+0.15, z, P);
    add(new THREE.BoxGeometry(0.58, 0.03, 0.48), oliveD, x, y+0.25, z, P);
    [-1,1].forEach(s => add(new THREE.BoxGeometry(0.12, 0.04, 0.03), black, x, y+0.17, z+s*0.245, P));
    add(new THREE.BoxGeometry(0.2, 0.08, 0.01), M(0xe8e0c0), x+0.12, y+0.13, z+0.235, P);  // stencil plate
  }
  const P1 = pallet(-7.6, -7.4, 0.1), P2 = pallet(-7.4, -5.9, -0.05);
  [[P1],[P2]].forEach(([P]) => {
    [[-0.29,-0.24],[0.29,-0.24],[-0.29,0.24],[0.29,0.24]].forEach(([x,z]) => crate(P, x, 0.125, z));
    [[-0.29,-0.24],[0.29,0.24]].forEach(([x,z]) => crate(P, x, 0.425, z));
  });
  // stacked 20 mm ammo cans
  for(let r=0;r<3;r++) for(let i=0;i<3-r;i++){
    const x = -8.9 + i*0.32 + r*0.16, y = G0 + r*0.2, z = -7.0;
    add(box(0.3, 0.2, 0.17, 0.02), oliveM, x, y+0.1, z);
    add(new THREE.BoxGeometry(0.31, 0.03, 0.18), oliveD, x, y+0.185, z);
    add(new THREE.BoxGeometry(0.12, 0.02, 0.03), black, x, y+0.205, z);
  }
  // half-height ammunition container (quadcon)
  const QX = -8.2, QZ = -3.9;
  add(box(1.45, 1.6, 2.0, 0.04), tanM, QX, G0+0.8, QZ);
  [[QX-0.66,QZ-0.94],[QX-0.66,QZ+0.94],[QX+0.66,QZ-0.94],[QX+0.66,QZ+0.94]].forEach(([x,z]) => [G0+0.08, G0+1.52].forEach(y => add(box(0.16,0.16,0.16,0.02), shelterD, x, y, z)));
  for(let i=0;i<6;i++) add(new THREE.BoxGeometry(0.03, 1.4, 0.06), shelterD, QX-0.735, G0+0.8, QZ-0.75+i*0.3);   // corrugation ribs (−X side)
  add(new THREE.BoxGeometry(1.3, 1.45, 0.03), shelterD, QX, G0+0.8, QZ+1.005);   // doors
  [-0.3, 0.3].forEach(dx => add(cyl(0.02,0.02,1.4,6), steel, QX+dx, G0+0.8, QZ+1.04));
  [-0.3, 0.3].forEach(dx => add(new THREE.BoxGeometry(0.05, 0.14, 0.04), steel, QX+dx+0.06, G0+0.8, QZ+1.06));
  add(new THREE.BoxGeometry(0.35, 0.22, 0.02), M(0xd8792a), QX+0.3, G0+1.25, QZ+1.025);   // hazard placard

  // ================= PORTABLE TOILET =================
  const PX = -8.6, PZ = 1.2;
  add(box(1.12, 2.2, 1.12, 0.04), M(0x3d6a8a), PX, G0+1.1, PZ);
  add(box(1.2, 0.1, 1.2, 0.03), M(0xd8d8d2), PX, G0+2.25, PZ);
  add(new THREE.BoxGeometry(0.03, 1.9, 0.8), M(0x335a76), PX+0.57, G0+1.05, PZ);
  add(new THREE.BoxGeometry(0.04, 0.1, 0.1), steel, PX+0.6, G0+1.05, PZ-0.28);
  add(cyl(0.05,0.05,0.4,6), M(0xd8d8d2), PX-0.35, G0+2.5, PZ-0.35);

  // ================= CABLES ON THE GROUND =================
  cable([[-6.2, 7.35, G0+0.4], [-6.2, 7.35], [-4.2, 6.2], [3.8, 6.3], [4.9, 7.6], [SX0, 7.6, SB+0.3]], 0.035);       // generator → shelter
  cable([[-6.2, 7.2, G0+0.4], [-6.15, 7.2], [-4.2, 5.9], [3.4, 5.9], [4.7, 7.4], [SX0, 7.4, SB+0.3]], 0.03);         // second feeder
  cable([[SXc-0.6, SZ0-0.16, SB+0.38], [SXc-0.6, SZ0-0.16], [5.6, 2.2], [4.2, 0.75], [2.5, 0.75], [0.9, 1.75], [0.62, 1.75]], 0.035); // power to tower
  cable([[SXc-0.45, SZ0-0.16, SB+0.38], [SXc-0.45, SZ0-0.16], [5.8, 2.1], [4.25, 0.6], [2.45, 0.6], [0.9, 1.6], [0.62, 1.6]], 0.03);  // data to tower
  cable([[FX, FZ+0.24, G0+1.15], [FX, FZ+0.24], [6.4, -5.0], [6.4, 1.2], [6.9, SZ0-0.9]], 0.03);                       // floodlight feed
  add(box(0.5, 0.07, 2.5, 0.02), yellow, 6.4, G0+0.035, 0);                                                            // cable protector over the path
  for(let i=0;i<5;i++) add(new THREE.BoxGeometry(0.52, 0.02, 0.18), black, 6.4, G0+0.075, -1.0+i*0.5);
  // conduits up the front-right leg to the mount
  const CLX = TX + TH, CLZ = TZ + TH + 0.2;
  add(box(0.4, 0.5, 0.22, 0.02), steel, CLX+0.1, G0+0.55, CLZ+0.02);                // junction box at the foot
  [-0.06, 0.08].forEach(dx => add(cyl(0.04,0.04,DECK-G0-0.8,8), M(0x40433f), CLX+dx, (G0+0.8+DECK)/2, CLZ));
  for(let y = 1.4; y < DECK-0.3; y += 1.1) add(new THREE.BoxGeometry(0.3, 0.05, 0.2), steel, CLX, y, CLZ-0.07);
  bar([CLX, DECK-0.2, CLZ], [CLX, DT+0.2, CLZ-0.5], 0.05, M(0x40433f), undefined, true);
  bar([CLX, DT+0.2, CLZ-0.5], [TX+0.6, DT+0.2, TZ+0.92], 0.05, M(0x40433f), undefined, true);

  // ================= PERIMETER: CHAIN-LINK + CONCERTINA =================
  const FN = 9.55, FH = 2.1, FB = G0 + 0.05, FT = G0 + FH;
  const coilGeo = new THREE.TorusGeometry(0.3, 0.012, 3, 12);
  function fenceRun(axis, fix, u0, u1, n){
    const P = (u,y,o) => axis==='x' ? [u, y, fix + (o||0)] : [fix + (o||0), y, u];
    const step = (u1-u0)/n;
    for(let i=0;i<=n;i++){
      const u = u0 + i*step, p = P(u, 0);
      add(cyl(0.045,0.045,FH+0.12,6), fenceM, p[0], G0+(FH+0.12)/2, p[2]);           // post
      add(cyl(0.12,0.14,0.08,6), concrete, p[0], G0+0.04, p[2]);                      // post footing
      add(cyl(0.055,0.055,0.05,6), fenceM, p[0], G0+FH+0.14, p[2]);                   // cap
      // Y-arm carrying the concertina
      const a1 = P(u, FT+0.1, -0.22), a2 = P(u, FT+0.1, 0.22), a0 = P(u, FT+0.12, 0);
      bar(a0, [a1[0], FT+0.42, a1[2]], 0.025, fenceM);
      bar(a0, [a2[0], FT+0.42, a2[2]], 0.025, fenceM);
    }
    for(let i=0;i<n;i++){
      const s0 = u0 + i*step, s1 = s0 + step, um = (s0+s1)/2, L = step;
      const g = (w,h,d,y,o) => { const geo = axis==='x' ? new THREE.BoxGeometry(L, h, d) : new THREE.BoxGeometry(d, h, L); const p = P(um, y, o); return add(geo, fenceM, p[0], p[1], p[2]); };
      g(L, 0.05, 0.05, FT);                    // top rail
      g(L, 0.02, 0.02, FB+0.02);               // bottom tension wire
      const hz = axis==='x' ? new THREE.BoxGeometry(L, FH-0.05, 0.01) : new THREE.BoxGeometry(0.01, FH-0.05, L);
      { const p = P(um, (FB+FT)/2); add(hz, haze, p[0], p[1], p[2]); }   // fabric haze (see-through)
      // diamond mesh wires (two diagonal families)
      const h = FT - FB, d = 0.42;
      for(let c = s0 - h + d/2; c < s1; c += d){
        const t0 = Math.max(0, s0 - c), t1 = Math.min(h, s1 - c);
        if(t1 - t0 > 0.08) bar(P(c+t0, FB+t0), P(c+t1, FB+t1), 0.018, wire);
      }
      for(let c = s0 + d/2; c < s1 + h; c += d){
        const t0 = Math.max(0, c - s1), t1 = Math.min(h, c - s0);
        if(t1 - t0 > 0.08) bar(P(c-t0, FB+t0), P(c-t1, FB+t1), 0.018, wire);
      }
      // barbed strands on the arms
      [-0.2, 0.2].forEach(o => { const geo = axis==='x' ? new THREE.BoxGeometry(L, 0.012, 0.012) : new THREE.BoxGeometry(0.012, 0.012, L); const p = P(um, FT+0.4, o); add(geo, wire, p[0], p[1], p[2]); });
      // concertina coils sitting on the rail between the arms
      const nc = Math.round(L/0.27);
      for(let k=0;k<nc;k++){
        const u = s0 + (k+0.5)*L/nc, p = P(u, FT+0.31);
        const c = add(coilGeo, wire, p[0], p[1], p[2]);
        c.rotation.y = axis==='x' ? PI/2 + (k%2?0.35:-0.35) : (k%2?0.35:-0.35);
      }
    }
  }
  fenceRun('x', -FN, -FN, FN, 8);
  fenceRun('x',  FN, -FN, FN, 8);
  fenceRun('z', -FN, -FN, FN, 8);
  fenceRun('z',  FN, -FN, -2.25, 3);
  fenceRun('z',  FN,  2.25, FN, 3);
  // double swing gate
  [-1,1].forEach(s => {
    const gz0 = s*2.25, gz1 = s*0.03;
    add(cyl(0.07,0.07,FH+0.5,8), fenceM, FN, G0+(FH+0.5)/2, gz0);                    // heavy gate post
    add(cyl(0.16,0.18,0.1,8), concrete, FN, G0+0.05, gz0);
    const zc = (gz0 + gz1)/2 + s*0.04, L = Math.abs(gz0 - gz1) - 0.12;
    [G0+0.15, G0+FH-0.05, G0+1.1].forEach(y => add(new THREE.BoxGeometry(0.05, 0.05, L), fenceM, FN, y, zc));
    add(new THREE.BoxGeometry(0.05, FH-0.2, 0.05), fenceM, FN, G0+FH/2+0.05, gz1 + s*0.05);
    add(new THREE.BoxGeometry(0.05, FH-0.2, 0.05), fenceM, FN, G0+FH/2+0.05, gz0 - s*0.12);
    bar([FN, G0+0.17, gz0 - s*0.12], [FN, G0+FH-0.07, gz1 + s*0.05], 0.04, fenceM);
    add(new THREE.BoxGeometry(0.01, FH-0.3, L), haze, FN, G0+FH/2+0.05, zc);
    for(let k=0;k<6;k++) add(new THREE.BoxGeometry(0.014, FH-0.3, 0.014), wire, FN, G0+FH/2+0.05, gz1 + s*(0.3 + k*0.32));
    [G0+0.5, G0+FH-0.4].forEach(y => rx(add(cyl(0.04,0.04,0.14,6), steel, FN, y, gz0 - s*0.08)));   // hinges
    // barbed extension on the gate
    add(new THREE.BoxGeometry(0.03, 0.4, 0.03), fenceM, FN, G0+FH+0.15, gz1 + s*0.05);
    add(new THREE.BoxGeometry(0.03, 0.4, 0.03), fenceM, FN, G0+FH+0.15, gz0 - s*0.12);
    [0.12, 0.26].forEach(h => add(new THREE.BoxGeometry(0.012, 0.012, L), wire, FN, G0+FH+h, zc));
  });
  add(new THREE.BoxGeometry(0.06, 0.08, 0.2), steel, FN, G0+1.1, 0);                 // latch
  add(box(0.05, 0.08, 0.14, 0.01), black, FN+0.05, G0+1.1, 0.05);                    // padlock
  // blank warning signs on the gate posts
  [-1,1].forEach(s => {
    add(new THREE.BoxGeometry(0.03, 0.45, 0.6), M(0xf2f0e8), FN+0.06, G0+1.5, s*2.25 - s*0.0 + s*0.38);
    add(new THREE.BoxGeometry(0.035, 0.12, 0.6), red, FN+0.065, G0+1.66, s*2.63);
  });

  // ================= SANDBAG GUARD POST by the gate =================
  const GX = 7.7, GZ = -3.9, GR = 0.95;
  for(let c=0;c<4;c++){
    const n = 11;
    for(let i=0;i<n;i++){
      const a = (i + (c%2)*0.5)/n*2*PI;
      if(Math.cos(a) > 0.82 && c < 4) continue;                                       // entry toward the gate
      bag(GX + Math.cos(a)*GR, G0+0.08+c*0.155, GZ + Math.sin(a)*GR, -a + PI/2, (i+c)%4===0);
    }
  }

  // ================= SOLDIERS =================
  function soldier(x, z, ry, y0){
    const S = group(x, y0===undefined?G0:y0, z); S.rotation.y = ry;
    [-1,1].forEach(s => {
      add(box(0.28, 0.12, 0.13, 0.02), coyote, 0.04, 0.06, s*0.1, S);          // boot
      add(box(0.16, 0.8, 0.15, 0.02), ocp, 0, 0.52, s*0.1, S);                  // leg
      add(box(0.13, 0.32, 0.12, 0.02), ocp, 0, 1.36, s*0.27, S);                // upper arm
      const fa = add(box(0.32, 0.1, 0.1, 0.02), ocp, 0.13, 1.16, s*0.2, S); fa.rotation.y = s*0.25;
      add(box(0.09, 0.09, 0.09, 0.02), coyote, 0.29, 1.15, s*0.13, S);          // glove
    });
    add(box(0.24, 0.12, 0.36, 0.02), coyote, 0, 0.96, 0, S);                     // belt
    add(box(0.26, 0.56, 0.4, 0.03), ocp, 0, 1.28, 0, S);                         // torso
    add(box(0.34, 0.42, 0.44, 0.03), coyote, 0, 1.3, 0, S);                      // plate carrier
    [-0.13, 0, 0.13].forEach(dz => add(box(0.08, 0.14, 0.11, 0.02), coyote, 0.2, 1.2, dz, S));   // mag pouches
    add(box(0.12, 0.3, 0.3, 0.02), coyote, -0.22, 1.32, 0, S);                   // hydration pack
    add(box(0.17, 0.2, 0.17, 0.03), skin, 0.01, 1.62, 0, S);                     // head
    add(new THREE.SphereGeometry(0.15, 10, 5, 0, 2*PI, 0, PI/2), coyote, 0, 1.68, 0, S);   // helmet
    add(new THREE.BoxGeometry(0.05, 0.05, 0.06), black, 0.15, 1.73, 0, S);        // NVG mount
    // M4 carbine held across the chest
    const R = group(0.32, 1.17, 0, S); R.rotation.y = 0.5; R.rotation.z = 0.25;
    add(new THREE.BoxGeometry(0.42, 0.07, 0.05), black, 0, 0, 0, R);
    add(new THREE.BoxGeometry(0.22, 0.08, 0.05), black, -0.3, -0.02, 0, R);      // stock
    rz(add(cyl(0.012,0.012,0.3,5), black, 0.36, 0.01, 0, R));                    // barrel
    add(new THREE.BoxGeometry(0.06, 0.16, 0.04), black, 0.02, -0.1, 0, R);        // magazine
    add(new THREE.BoxGeometry(0.1, 0.05, 0.04), black, 0.02, 0.06, 0, R);         // optic
  }
  soldier(GX - 0.1, GZ + 0.05, -0.4);                 // guard watching the gate
  soldier(SX0 - 0.95, DZ - 0.9, 0.6);                 // operator by the shelter steps
  soldier(TX + 1.3, TZ - 1.5, -2.4, DT);              // maintainer on the platform

  // ================= GROUND SCATTER =================
  const keep = [[0.0,3.4,7.3,9.6],[-4.6,-2.4,7.8,9.6],[1.0,2.8,-3.3,-1.5],[6.8,8.4,-8.4,-6.8],[0.4,6.4,-8.5,-1.1],[-6.0,4.1,-4.4,4.4],[3.5,9.6,-1.4,1.4],[5.0,8.4,2.5,9.6],[-9.4,-5.4,5.6,8.3],[6.6,8.8,-8.6,-2.7],[-9.4,-6.6,-8.2,1.9],[-9.4,9.4,-9.4,9.4]];
  let placed = 0, guard = 0;
  while(placed < 70 && guard++ < 2000){
    const x = -9.2 + rnd()*18.4, z = -9.2 + rnd()*18.4;
    if(keep.slice(0,-1).some(([a,b,c,d]) => x>a && x<b && z>c && z<d)) continue;
    const sz = 0.08 + rnd()*0.14;
    const st = add(box(sz, sz*0.5, sz*0.8, 0.02), rnd()<0.5 ? M(0x6f6b63) : M(0x9b968a), x, G0+sz*0.2, z);
    st.rotation.y = rnd()*PI;
    placed++;
  }
  // weeds along the fence line
  for(let i=0;i<24;i++){
    const t = -9.0 + i*0.78, side = i%4;
    const x = side===0 ? t : side===1 ? t : side===2 ? -9.25 : 9.25;
    const z = side===0 ? -9.25 : side===1 ? 9.25 : t;
    if(side===3 && Math.abs(z) < 2.6) continue;
    add(new THREE.ConeGeometry(0.14, 0.3, 5), M(0x6d7341), x, G0+0.15, z);
  }

  // ================= PARKED UTILITY TRUCK (armoured 4x4) =================
  const hmTan = paint(0xb6a179), hmD = paint(0x9b8862);
  const HV = group(3.25, 0, -6.75); HV.rotation.y = 0.06;
  const WR = 0.44, WY = G0 + WR;
  [[1.65,1],[1.65,-1],[-1.65,1],[-1.65,-1]].forEach(([x,s]) => {
    rx(add(cyl(WR,WR,0.34,14), rubber, x, WY, s*0.93, HV));
    rx(add(cyl(0.24,0.24,0.36,10), hmD, x, WY, s*0.93, HV));
    rx(add(cyl(0.09,0.09,0.4,8), steel, x, WY, s*0.93, HV));
    add(new THREE.BoxGeometry(0.2, 0.3, 0.3), steel, x, WY+0.2, s*0.62, HV);              // hub reduction / suspension
  });
  add(box(4.55, 0.5, 2.08, 0.05), hmTan, 0, G0+0.62+0.25, 0, HV);                         // lower body
  add(box(1.5, 0.14, 2.0, 0.04), hmTan, 1.45, G0+1.18, 0, HV).rotation.z = -0.06;          // hood
  add(box(0.12, 0.42, 1.8, 0.02), hmD, 2.3, G0+0.95, 0, HV);                              // grille
  for(let i=0;i<7;i++) add(new THREE.BoxGeometry(0.03, 0.32, 0.05), black, 2.365, G0+0.96, -0.6+i*0.2, HV);
  add(box(0.18, 0.16, 2.2, 0.03), hmD, 2.38, G0+0.6, 0, HV);                              // bumper
  [-0.75, 0.75].forEach(z => { add(new THREE.BoxGeometry(0.06, 0.12, 0.18), lamp, 2.37, G0+1.06, z, HV); add(new THREE.BoxGeometry(0.06, 0.08, 0.12), red, -2.29, G0+1.0, z, HV); });
  add(box(1.95, 0.78, 2.04, 0.04), hmTan, -0.3, G0+1.12+0.39, 0, HV);                      // armoured cab
  add(box(0.1, 0.6, 1.9, 0.02), glass, 0.7, G0+1.5, 0, HV).rotation.z = -0.15;            // windscreen
  add(new THREE.BoxGeometry(0.12, 0.62, 0.08), hmTan, 0.71, G0+1.5, 0, HV).rotation.z = -0.15;
  [-1,1].forEach(s => {
    [0.25, -0.75].forEach(x => {
      add(new THREE.BoxGeometry(0.62, 0.38, 0.03), glass, x, G0+1.62, s*1.03, HV);       // door glass
      add(new THREE.BoxGeometry(0.85, 0.85, 0.03), hmD, x, G0+0.98, s*1.045, HV);         // armoured door
      add(new THREE.BoxGeometry(0.14, 0.04, 0.04), steel, x+0.25, G0+1.1, s*1.07, HV);    // handle
    });
    add(new THREE.BoxGeometry(0.05, 0.05, 0.2), black, 0.72, G0+1.6, s*1.12, HV);          // mirror arm
    add(new THREE.BoxGeometry(0.04, 0.2, 0.14), black, 0.74, G0+1.6, s*1.24, HV);          // mirror
    add(box(0.9, 0.08, 0.3, 0.02), hmD, 1.65, G0+1.0, s*1.0, HV);                          // front fender
  });
  add(box(1.3, 0.55, 2.0, 0.04), hmTan, -1.65, G0+1.12+0.27, 0, HV);                      // rear cargo shell
  add(new THREE.BoxGeometry(0.03, 0.4, 1.4), hmD, -2.31, G0+1.4, 0, HV);                  // rear hatch
  // gunner's ring and shield
  add(cyl(0.6,0.6,0.1,16), hmD, -0.35, G0+1.96, 0, HV);
  add(box(0.08, 0.5, 1.2, 0.02), hmTan, 0.2, G0+2.26, 0, HV);
  [-1,1].forEach(s => { const w = add(box(0.6, 0.45, 0.08, 0.02), hmTan, -0.05, G0+2.24, s*0.62, HV); w.rotation.y = s*0.35; });
  add(new THREE.BoxGeometry(0.06, 0.18, 0.24), glass, 0.2, G0+2.4, 0, HV);
  add(cyl(0.02,0.04,2.2,5), black, -2.15, G0+1.67+1.1, 0.85, HV);                          // whip antenna
  add(cyl(0.06,0.06,0.08,6), black, -2.15, G0+1.69, 0.85, HV);

  // ================= PLATFORM KIT =================
  // aviation obstruction light and lightning rod on railing corners
  add(new THREE.BoxGeometry(0.05, 1.2, 0.05), yellow, TX+PH-0.04, DT+RH+0.6, TZ+PH-0.04);
  add(cyl(0.07,0.07,0.06,8), steel, TX+PH-0.04, DT+RH+1.23, TZ+PH-0.04);
  add(new THREE.SphereGeometry(0.08, 8, 5), M(0xd0261c, {emissive:new THREE.Color(0x601010)}), TX+PH-0.04, DT+RH+1.3, TZ+PH-0.04);
  add(cyl(0.012,0.02,1.6,5), M(0xb87333), TX-PH+0.04, DT+RH+0.8, TZ-PH+0.04);
  add(cyl(0.03,0.03,0.1,6), steel, TX-PH+0.04, DT+RH+0.02, TZ-PH+0.04);
  // down-conductor along the rear leg
  add(new THREE.BoxGeometry(0.03, DECK-0.5, 0.015), M(0xb87333), TX-TH-0.16, (0.5+DECK)/2, TZ-TH-0.05);
  // junction box where the conduit reaches the deck, fire extinguisher, tool locker
  add(box(0.5, 0.6, 0.3, 0.03), steel, TX+0.95, DT+0.3, TZ+1.7);
  add(new THREE.BoxGeometry(0.06, 0.4, 0.4), mountD, TX+0.95, DT+0.35, TZ+1.53);
  add(cyl(0.07,0.07,0.42,8), red, TX-PH+0.12, DT+0.5, TZ-1.4);
  add(new THREE.BoxGeometry(0.06, 0.1, 0.1), steel, TX-PH+0.06, DT+0.6, TZ-1.4);
  add(box(0.8, 0.45, 0.4, 0.03), mountD, TX-1.4, DT+0.225, TZ+1.6);
  add(new THREE.BoxGeometry(0.3, 0.04, 0.04), steel, TX-1.4, DT+0.3, TZ+1.39);
  // platform work lights under the deck edge
  [-1,1].forEach(s => { add(new THREE.BoxGeometry(0.12, 0.16, 0.2), steel, TX+s*1.2, DECK-0.02, TZ+PH-0.12); add(new THREE.BoxGeometry(0.1, 0.03, 0.16), lamp, TX+s*1.2, DECK-0.11, TZ+PH-0.12); });
  // dome detail: lifting lugs, access panel, warning stripe on the drum
  [-1,1].forEach(s => add(new THREE.TorusGeometry(0.05, 0.015, 4, 8), mountD, -0.05, 1.82, s*0.12, E));
  add(new THREE.BoxGeometry(0.4, 0.5, 0.02), M(0xdedcd5), -0.1, 0.95, 0.555, E);
  rz(add(cyl(0.365,0.365,0.12,16), yellow, -0.55, -0.2, 0, E));
  [[0.2,0.62],[0.0,0.62]].forEach(([x,y]) => rz(add(cyl(0.02,0.02,0.4,5), black, x-0.3, y-0.1, 0.5, E)));   // cable loom
  // bolts on the leg-girt gussets (outer faces)
  LV.slice(1).forEach(y => [-1,1].forEach(sx => [-1,1].forEach(sz => {
    const x = TX + sx*TH, z = TZ + sz*TH;
    [-0.08, 0.08].forEach(dy => {
      add(new THREE.BoxGeometry(0.04, 0.04, 0.03), steel, x - sx*0.25, y+dy, z + sz*0.185);
      add(new THREE.BoxGeometry(0.03, 0.04, 0.04), steel, x + sx*0.185, y+dy, z - sz*0.25);
    });
  })));

  // ================= YARD ODDS AND ENDS =================
  // picnic table (break area)
  const PT = group(2.6, G0, 8.4); PT.rotation.y = 0.1;
  add(box(1.8, 0.05, 0.75, 0.01), wood, 0, 0.74, 0, PT);
  [-1,1].forEach(s => {
    add(box(1.8, 0.04, 0.26, 0.01), wood, 0, 0.44, s*0.62, PT);
    [-0.7, 0.7].forEach(x => {
      bar([x, 0, s*0.7], [x, 0.72, s*0.05], 0.05, wood, PT);
      add(new THREE.BoxGeometry(0.06, 0.06, 1.5), wood, x, 0.4, 0, PT);
    });
  });
  add(cyl(0.2,0.2,0.6,10), M(0x4a5a3a), 1.5, 0.3, 0.2, PT);                       // butt can / bin
  add(cyl(0.21,0.21,0.04,10), black, 1.5, 0.62, 0.2, PT);
  // pallet of bottled water
  const WP = pallet(0.9, 8.6, 0.0);
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++) add(box(0.38, 0.26, 0.46, 0.02), M(0x8fb4c8), -0.38+i*0.38, 0.125+0.13+k*0.26, -0.23+j*0.46, WP);
  add(new THREE.BoxGeometry(1.16, 0.02, 0.94), M(0xd8e4ea, {roughness:0.4}), 0, 0.665, 0, WP);   // shrink-wrap top
  // dumpster
  const DX = -3.5, DZ2 = 8.7;
  add(box(1.9, 1.15, 1.2, 0.04), M(0x3f5a3f), DX, G0+0.13+0.575, DZ2);
  add(new THREE.BoxGeometry(1.95, 0.06, 1.26), M(0x2e2e2e), DX, G0+1.31, DZ2);
  [-1,1].forEach(s => [-1,1].forEach(t => { add(cyl(0.06,0.06,0.13,8), black, DX+s*0.8, G0+0.065, DZ2+t*0.45); }));
  [-1,1].forEach(s => add(new THREE.BoxGeometry(0.1, 0.1, 1.26), M(0x334a33), DX+s*0.98, G0+0.9, DZ2));
  // 20 mm linkless ammo canisters staged inside the barrier, on a pallet
  const AP = pallet(1.9, -2.4, PI/2);
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) rz(add(cyl(0.18,0.18,1.05,10), oliveM, 0, 0.125+0.18+j*0.36, -0.36+i*0.36, AP));
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) rz(add(cyl(0.12,0.12,1.08,8), oliveD, 0, 0.125+0.18+j*0.36, -0.36+i*0.36, AP));   // end caps
  [-0.3, 0.3].forEach(x => add(new THREE.BoxGeometry(0.05, 0.75, 1.15), black, x, 0.47, 0, AP));    // banding straps
  // cable reel by the generator
  const CRL = group(-5.3, G0, 8.6);
  [-0.25, 0.25].forEach(z => rx(add(cyl(0.45,0.45,0.05,14), wood, 0, 0.45, z, CRL)));
  rx(add(cyl(0.3,0.3,0.45,12), cableM, 0, 0.45, 0, CRL));
  rx(add(cyl(0.05,0.05,0.7,6), steel, 0, 0.45, 0, CRL));
  [-0.3, 0.3].forEach(z => { bar([0.3, 0, z], [0, 0.45, z], 0.05, steel, CRL); bar([-0.3, 0, z], [0, 0.45, z], 0.05, steel, CRL); });
  // sandbags round the floodlight base
  for(let i=0;i<10;i++){ const a = i/10*2*PI; bag(FX + Math.cos(a)*0.7, G0+0.08, FZ + Math.sin(a)*0.7, -a + PI/2, i%3===0); }
  // compacted drive and parking pad for the truck
  add(new THREE.BoxGeometry(1.5, 0.02, 4.1), gravelLt, 5.55, G0+0.004, -3.2);
  add(new THREE.BoxGeometry(5.8, 0.02, 3.4), gravelLt, 3.3, G0+0.004, -6.75);
  // traffic cones at the gate
  [[8.9,-2.75],[8.9,2.75],[9.78,-1.5],[9.78,1.5]].forEach(([x,z]) => {
    add(new THREE.BoxGeometry(0.3, 0.03, 0.3), black, x, G0+0.015, z);
    add(new THREE.ConeGeometry(0.11, 0.42, 8), M(0xe0661e), x, G0+0.24, z);
    add(cyl(0.075,0.09,0.06,8), M(0xf0f0ea), x, G0+0.26, z);
  });
  // fire point at the barrier opening
  add(new THREE.BoxGeometry(0.06, 1.2, 0.06), red, 2.4, G0+0.6, -1.55);
  add(new THREE.BoxGeometry(0.45, 0.3, 0.06), M(0xf0eee6), 2.4, G0+1.25, -1.55);
  add(cyl(0.08,0.08,0.45,8), red, 2.4, G0+0.55, -1.45);
  add(new THREE.BoxGeometry(0.12, 0.08, 0.1), steel, 2.4, G0+0.72, -1.5);
  add(new THREE.BoxGeometry(0.3, 0.03, 0.3), concrete, 2.4, G0+0.015, -1.55);
  // lamps on the barrier either side of the opening
  [-1,1].forEach(sz => {
    const z = sz*(U+U/2);
    add(new THREE.BoxGeometry(0.05, 0.7, 0.05), galv, RX1-U/2, G0+HH+0.35, z);
    add(new THREE.BoxGeometry(0.3, 0.05, 0.05), galv, RX1-U/2+0.15, G0+HH+0.7, z);
    add(box(0.16, 0.12, 0.2, 0.02), steel, RX1-U/2+0.3, G0+HH+0.66, z);
    add(new THREE.BoxGeometry(0.12, 0.02, 0.16), lamp, RX1-U/2+0.3, G0+HH+0.595, z);
  });
  // shelter gutter and downpipes
  add(new THREE.BoxGeometry(0.1, 0.08, SZ1-SZ0), shelterD, SX1+0.06, ST-0.02, SZc);
  [SZ0+0.15, SZ1-0.15].forEach(z => add(cyl(0.035,0.035,ST-SB-0.05,6), shelterD, SX1+0.08, (SB+ST)/2-0.04, z));
  // jerrycans beside the generator
  for(let i=0;i<3;i++){
    add(box(0.17, 0.46, 0.34, 0.02), oliveM, -5.75+i*0.2, G0+0.23, 5.55);
    add(new THREE.BoxGeometry(0.17, 0.05, 0.12), oliveD, -5.75+i*0.2, G0+0.485, 5.48);
    add(cyl(0.025,0.025,0.05,6), black, -5.75+i*0.2, G0+0.48, 5.66);
  }
  // spare wheel on the truck's tailgate
  rz(add(cyl(0.38,0.38,0.28,12), rubber, -2.45, G0+1.3, -0.4, HV));
  rz(add(cyl(0.2,0.2,0.3,8), hmD, -2.45, G0+1.3, -0.4, HV));
  add(new THREE.BoxGeometry(0.1, 0.1, 0.1), steel, -2.33, G0+1.3, -0.4, HV);

  // ================= FINISHING DETAIL =================
  // gun muzzle bores and dome handholds
  for(let k=0;k<6;k++){ const a = k/6*2*PI; rz(add(cyl(0.018,0.018,0.02,6), black, 2.955, 0.3+Math.cos(a)*0.095, Math.sin(a)*0.095, E)); }
  [0.5, 0.74].forEach(y => add(new THREE.BoxGeometry(0.04, 0.04, 0.3), steel, -0.945, y, 0, E));   // handholds on the servo pack
  [-1,1].forEach(s => add(new THREE.BoxGeometry(0.3, 0.04, 0.04), steel, -0.68, 0.62, s*0.265, E));
  // turntable access panels and yoke bolts
  for(let i=0;i<4;i++){ const a = PI/4 + i*PI/2; const p = add(new THREE.BoxGeometry(0.02, 0.16, 0.3), mountD, Math.cos(a)*0.86, 0.21, Math.sin(a)*0.86, TR); p.rotation.y = -a; }
  [-1,1].forEach(s => [[-0.22,0.45],[0.22,0.45],[-0.22,1.2],[0.22,1.2]].forEach(([x,y]) => rx(add(cyl(0.025,0.025,0.04,6), steel, x, y, s*0.72, TR))));
  // team-colour unit sign beside the gate
  add(new THREE.BoxGeometry(0.06, 0.06, 0.06), steel, FN+0.06, G0+1.75, -4.6);
  add(new THREE.BoxGeometry(0.04, 0.5, 0.9), team, FN+0.08, G0+1.75, -4.75);
  // wire mesh on the exposed ends of the barrier opening
  [-1,1].forEach(sz => {
    const z = sz*(U + 0.003);
    [0.42, 0.84].forEach(h => add(new THREE.BoxGeometry(U-0.04, 0.02, 0.02), wire, RX1-U/2, G0+h, z));
    add(new THREE.BoxGeometry(0.02, HH-0.06, 0.02), wire, RX1-U/2, G0+HH/2, z);
  });

}});
