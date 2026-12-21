// Naval dock: a modern US Navy pier with a moored patrol ship, portal crane, pier operations
// building, containers and a gated shore strip. +X = shore/street side, +Z = right, ship on +Z.
registerVehicle({ id:'dock', name:'Naval dock', nation:'United States', role:'Harbour that launches and supports ships', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const water   = M(0x1c3b3d, {roughness:0.35});
  const waterHi = M(0x2a5254, {roughness:0.3});
  const conc    = paint(0xa29f97);
  const concD   = paint(0x8f8c84);
  const concW   = paint(0x77746c);
  const asph    = paint(0x3d3f40);
  const yellow  = M(0xe2b524);
  const white   = M(0xeeeeea);
  const haze    = paint(0x8b9399);     // Navy haze grey (ship)
  const hazeD   = paint(0x6c7378);
  const deckG   = paint(0x55595c);     // non-skid deck
  const bldg    = paint(0xa4abb0);     // metal-clad pier building
  const bldgD   = paint(0x858c91);
  const trim    = paint(0x5f666b);
  const crane   = paint(0xd9d6cc);     // off-white crane
  const craneY  = paint(0xd8a51f);
  const cont1   = paint(0x8a3a2a), cont2 = paint(0x2f5d7a), cont3 = paint(0x6f7a3e), cont4 = paint(0x9a9a92);
  const wood    = paint(0x9b7a4c);
  const woodD   = paint(0x7a5e38);
  const navyG   = paint(0x7d858a);     // Navy grey utility truck
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const rope    = M(0xcfc3a0);
  const greenL  = M(0x3c8a3c), redL = M(0xb03020);
  const fenceM  = M(0x8e9396, {roughness:0.6});

  // ---------- small helpers ----------
  const B = (w,h,d,mat,x,y,z,p=K.root,bev=0.04) => add(box(w,h,d,bev), mat, x,y,z, p);
  const C = (r,h,mat,x,y,z,seg=10,p=K.root) => add(cyl(r,r,h,seg), mat, x,y,z, p);
  const UP = new THREE.Vector3(0,1,0);
  function rod(a,b,r,mat,seg=6,p=K.root){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  // box spanning two points (beam), w = width, h = height
  function beam(a,b,w,h,mat,p=K.root){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const m = add(box(w,L,h,0.03), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }

  // ---------- key dimensions ----------
  const WT = 0.12;                 // water surface
  const DK = 3.1;                  // pier deck top
  const PX0 = -15.8, PX1 = 11.0;   // pier extent in x
  const PZ0 = -8.2, PZ1 = 1.0;     // pier extent in z (berth face at PZ1)
  const SX = 11.0;                 // shore line
  const SZC = 5.2;                 // ship centreline z
  const SD = 2.75;                 // ship main deck

  // ================= WATER + SHORE =================
  add(new THREE.BoxGeometry(SX + 16, WT, 20), water, (SX - 16)/2, WT/2, 0);
  // a few slightly lighter ripple patches on the water
  [[-14,-9.2,2.2],[-6,-9.4,3],[3,9.3,2.6],[-12,9.3,1.8],[6,-9.5,1.6]].forEach(([x,z,l]) =>
    add(new THREE.BoxGeometry(l, 0.012, 0.28), waterHi, x, WT+0.006, z));
  // shore block (seawall + paved strip)
  B(4.95, DK, 19.9, conc, SX + 2.475, DK/2, 0, K.root, 0.03);
  for(let z = -9.6; z < 9.7; z += 0.6) B(0.06, DK - 0.4, 0.3, concW, 15.97, (DK - 0.4)/2 + 0.2, z, K.root, 0.02);   // street-side wall ribs
  B(5.0, 0.04, 20, asph, SX + 2.5, DK + 0.02, 0, K.root, 0.01);
  // seawall cap along the water edge and sheet-pile ribs on its face
  B(0.5, 0.25, 20, concD, SX + 0.25, DK + 0.12, 0);
  for(let z = -9.7; z <= 9.75; z += 0.6){
    if(z > PZ0 - 0.1 && z < PZ1 + 0.1) continue;      // hidden behind the pier
    B(0.12, DK - WT - 0.35, 0.3, concW, SX - 0.05, WT + (DK - WT - 0.35)/2, z, K.root, 0.02);
  }

  // ================= PIER =================
  const PL = PX1 - PX0, PW = PZ1 - PZ0, PCX = (PX0 + PX1)/2, PCZ = (PZ0 + PZ1)/2;
  B(PL, 0.55, PW, conc, PCX, DK - 0.275, PCZ, K.root, 0.05);
  // pile-cap beams and pilings
  const pileXs = []; for(let x = PX0 + 0.5; x < PX1 - 0.3; x += 2.2) pileXs.push(x);
  const pileZs = [-7.8, -5.65, -3.5, -1.35, 0.65];
  pileXs.forEach(x => {
    B(0.6, 0.45, PW - 0.2, concD, x, DK - 0.55 - 0.22, PCZ);
    pileZs.forEach(z => {
      B(0.42, DK - 0.98 - WT + 0.06, 0.42, concW, x, WT - 0.06 + (DK - 0.98 - WT + 0.06)/2, z, K.root, 0.03);
      // tide-line growth band on each piling
      B(0.46, 0.18, 0.46, paint(0x3f4a40), x, WT + 0.15, z, K.root, 0.02);
    });
  });
  // longitudinal edge beams under the deck
  [PZ0 + 0.25, PZ1 - 0.25].forEach(z => B(PL - 0.2, 0.45, 0.4, concD, PCX, DK - 0.77, z));

  // ---- deck surface detail ----
  // yellow striped safety edges (berth face, outboard side and seaward end)
  for(let x = PX0 + 0.6; x < PX1 - 0.4; x += 1.0){
    B(0.55, 0.02, 0.22, yellow, x, DK + 0.01, PZ1 - 0.2, K.root, 0.005);
    B(0.55, 0.02, 0.22, yellow, x, DK + 0.01, PZ0 + 0.2, K.root, 0.005);
  }
  for(let z = PZ0 + 0.7; z < PZ1 - 0.5; z += 1.0) B(0.22, 0.02, 0.55, yellow, PX0 + 0.2, DK + 0.01, z, K.root, 0.005);
  // curb along the seaward end
  B(0.25, 0.2, PW - 0.2, concD, PX0 + 0.12, DK + 0.1, PCZ);
  // painted lane lines and deck joints
  for(let x = PX0 + 1.0; x < PX1 - 0.5; x += 3.0) B(1.6, 0.015, 0.1, white, x, DK + 0.008, -2.6, K.root, 0.004);
  for(let x = PX0 + 4.4; x < PX1; x += 4.4) B(0.05, 0.012, PW - 0.6, concW, x, DK + 0.006, PCZ, K.root, 0.004);

  // ---- fender system on the berth face ----
  for(let i = 0; i < pileXs.length; i++){
    const x = pileXs[i] + 1.1;
    if(x > PX1 - 0.3) break;
    // vertical composite fender pile
    B(0.3, DK - 0.05, 0.3, paint(0x4a4038), x, (DK - 0.05)/2 + 0.03, PZ1 + 0.17, K.root, 0.03);
    // rubber D-fender block on top of each pile and a wale beam behind
    B(0.42, 0.6, 0.32, rubber, x, DK - 0.55, PZ1 + 0.47, K.root, 0.05);
    B(0.3, 0.1, 0.12, steel, x, DK - 0.2, PZ1 + 0.62, K.root, 0.02);
    B(0.3, 0.1, 0.12, steel, x, DK - 0.9, PZ1 + 0.62, K.root, 0.02);
  }
  B(PL - 0.4, 0.28, 0.24, paint(0x4a4038), PCX, DK - 0.35, PZ1 + 0.44);   // timber wale
  // floating pneumatic (Yokohama) fenders between pier and hull, on chains
  [-10.4, -3.8, 2.8].forEach(x => {
    const f = add(cyl(0.64, 0.64, 2.6, 14), rubber, x, 0.7, PZ1 + 0.95);
    f.rotation.z = Math.PI/2;
    [-1, 1].forEach(s => {
      const cap = add(cyl(0.42, 0.62, 0.3, 14), rubber, x + s*1.43, 0.7, PZ1 + 0.95); cap.rotation.z = -s*Math.PI/2;
      C(0.08, 0.16, steel, x + s*1.62, 0.7, PZ1 + 0.95, 8).rotation.z = Math.PI/2;
    });
    // tyre-net bands around the fender
    for(let k = -1; k <= 1; k++){ const t = add(new THREE.TorusGeometry(0.66, 0.05, 6, 14), dark, x + k*0.8, 0.7, PZ1 + 0.95); t.rotation.y = Math.PI/2; }
    rod([x - 1.62, 0.7, PZ1 + 0.95], [x - 1.6, DK - 0.5, PZ1 + 0.62], 0.03, steel);
    rod([x + 1.62, 0.7, PZ1 + 0.95], [x + 1.6, DK - 0.5, PZ1 + 0.62], 0.03, steel);
  });

  // ---- bollards and cleats along the berth ----
  const bollardXs = [-14.6, -11.0, -7.4, -3.2, 0.6, 4.6, 8.6];
  function bollard(x, z, y = DK, p = K.root, s = 1){
    B(0.55*s, 0.08*s, 0.55*s, steel, x, y + 0.04*s, z, p, 0.02);
    C(0.16*s, 0.38*s, dark, x, y + 0.27*s, z, 10, p);
    const hd = add(cyl(0.24*s, 0.18*s, 0.1*s, 10), dark, x, y + 0.5*s, z, p);
    return hd;
  }
  bollardXs.forEach(x => bollard(x, PZ1 - 0.5));
  [-13, -5, 3].forEach(x => {                       // cleats on the outboard side
    B(0.5, 0.06, 0.25, steel, x, DK + 0.03, PZ0 + 0.5);
    B(0.12, 0.18, 0.12, dark, x - 0.15, DK + 0.12, PZ0 + 0.5); B(0.12, 0.18, 0.12, dark, x + 0.15, DK + 0.12, PZ0 + 0.5);
    B(0.7, 0.08, 0.14, dark, x, DK + 0.24, PZ0 + 0.5);
  });

  // ================= SHIP (patrol vessel, bow to seaward) =================
  const sz = z => SZC + z;
  const deckOut = [[-15.3,0],[-12.2,-2.5],[-8.2,-3.3],[9.8,-3.3],[9.8,3.3],[-8.2,3.3],[-12.2,2.5]];
  const keelOut = [[-14.5,0],[-11.8,-1.8],[-7.9,-2.5],[9.4,-2.4],[9.4,2.4],[-7.9,2.5],[-11.8,1.8]];
  const P = (o, k=1) => o.map(([x,z]) => [x, sz(z*k)]);
  frustum(P(keelOut), P(deckOut), 0.04, SD, haze);
  // boot-top (black waterline band) – a slightly fatter frustum near the water
  const lerpO = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0]-p[0])*t, p[1] + (b[i][1]-p[1])*t]);
  frustum(P(lerpO(keelOut, deckOut, 0.0), 1.012), P(lerpO(keelOut, deckOut, 0.16), 1.012), 0.04, 0.04 + 0.16*(SD-0.04), dark);
  // deck plate (non-skid) and raised bow bulwark
  plate(P([[-15.1,0],[-12.1,-2.42],[-8.2,-3.22],[9.7,-3.22],[9.7,3.22],[-8.2,3.22],[-12.1,2.42]]), SD, SD + 0.04, deckG);
  // forecastle bulwark sides
  [-1, 1].forEach(s => {
    const a = [-15.25, sz(0)], b = [-12.2, sz(2.5*s)], c = [-8.2, sz(3.3*s)];
    beam([a[0], SD + 0.25, a[1]], [b[0], SD + 0.25, b[1]], 0.06, 0.5, haze).rotation.z += 0;
    beam([b[0], SD + 0.25, b[1]], [c[0], SD + 0.25, c[1]], 0.06, 0.5, haze);
  });
  // hull side detail: rub rail, team stripe, hull-number blanks, portholes
  // slope of the parallel-midbody side: top half-width 3.3, bottom 2.5 over 2.71 m
  const slope = (3.3 - 2.5) / (SD - 0.04), tilt = Math.atan(slope);
  const halfAt = y => 2.5 + slope * (y - 0.04);
  [-1, 1].forEach(s => {
    // rub rail just below the deck edge
    const rr = B(17.6, 0.12, 0.1, hazeD, 0.9, SD - 0.12, sz(s*(halfAt(SD - 0.12) + 0.03)));
    rr.rotation.x = s*tilt;
    // segmented team stripe on the midbody
    for(let i = 0; i < 6; i++){
      const x = -7.2 + i*2.75;
      const st = B(2.45, 0.32, 0.04, team, x, 1.95, sz(s*(halfAt(1.95) + 0.025)), K.root, 0.01);
      st.rotation.x = s*tilt;
    }
    // portholes
    for(let i = 0; i < 7; i++){
      const x = -6.6 + i*2.2;
      const ph = add(cyl(0.1, 0.1, 0.05, 10), glass, x, 1.35, sz(s*(halfAt(1.35) + 0.02)));
      ph.rotation.x = Math.PI/2; ph.rotation.z = 0; ph.rotateX(s*tilt);
      const rim = add(new THREE.TorusGeometry(0.11, 0.025, 5, 10), steel, x, 1.35, sz(s*(halfAt(1.35) + 0.03)));
      rim.rotation.x = s*tilt;
    }
    // blank hull-number panels near the bow (plain white, no numbers)
    const hn = B(1.9, 0.75, 0.04, white, -10.4, 1.8, sz(s*2.68), K.root, 0.01);
    hn.rotation.y = s*0.235; hn.rotateX(s*tilt*0.9);
    // anchor in its hawse pocket
    const hp = B(0.6, 0.5, 0.06, dark, -12.6, 2.05, sz(s*2.36), K.root, 0.02); hp.rotation.y = s*0.39;
    const an = B(0.18, 0.55, 0.1, steel, -12.6, 1.95, sz(s*2.40), K.root, 0.02); an.rotation.y = s*0.39;
    // ship's deck-edge stanchions and two rail lines (midbody and stern)
    for(let x = -7.6; x <= 9.5; x += 1.1){
      C(0.025, 0.95, steel, x, SD + 0.475, sz(s*3.18), 5);
    }
    rod([-7.6, SD + 0.92, sz(s*3.18)], [9.5, SD + 0.92, sz(s*3.18)], 0.025, steel, 5);
    rod([-7.6, SD + 0.5, sz(s*3.18)], [9.5, SD + 0.5, sz(s*3.18)], 0.02, steel, 5);
    // forward rails along the bulwark
    rod([-12.2, SD + 0.75, sz(s*2.45)], [-8.2, SD + 0.75, sz(s*3.2)], 0.025, steel, 5);
    for(let t = 0; t <= 1.001; t += 0.25) C(0.025, 0.3, steel, -12.2 + 4*t, SD + 0.6, sz(s*(2.45 + 0.75*t)), 5);
  });
  // transom with stern detail
  B(0.06, 2.2, 6.2, hazeD, 9.83, 1.55, sz(0));
  rod([9.5, SD + 0.92, sz(-3.18)], [9.5, SD + 0.92, sz(3.18)], 0.025, steel, 5);
  for(let z = -2.6; z <= 2.61; z += 1.3) C(0.025, 0.95, steel, 9.5, SD + 0.475, sz(z), 5);
  [-1.6, 1.6].forEach(z => { const ex = add(cyl(0.18, 0.18, 0.1, 10), dark, 9.88, 0.9, sz(z)); ex.rotation.z = Math.PI/2; });

  // ---- deckhouse / superstructure ----
  const DH = group(0, 0, 0);
  // main deckhouse (01 level)
  frustum(P([[-6.2,-2.5],[3.4,-2.5],[3.4,2.5],[-6.2,2.5]]), P([[-6.0,-2.35],[3.3,-2.35],[3.3,2.35],[-6.0,2.35]]), SD, 4.95, haze);
  B(9.5, 0.06, 4.9, deckG, -1.35, 4.98, sz(0), K.root, 0.01);
  // bridge (02 level) with raked front windows
  frustum(P([[-6.4,-2.1],[-2.2,-2.1],[-2.2,2.1],[-6.4,2.1]]), P([[-5.7,-1.95],[-2.3,-1.95],[-2.3,1.95],[-5.7,1.95]]), 5.0, 6.75, haze);
  B(3.6, 0.06, 4.0, hazeD, -4.0, 6.78, sz(0), K.root, 0.01);
  // bridge wings
  [-1, 1].forEach(s => {
    B(1.3, 0.12, 1.0, haze, -4.9, 5.9, sz(s*2.55));
    B(1.3, 0.55, 0.05, haze, -4.9, 6.2, sz(s*3.03), K.root, 0.01);
    B(0.05, 0.55, 1.0, haze, -5.53, 6.2, sz(s*2.55), K.root, 0.01);
    const br = add(box(0.1, 0.8, 0.1), hazeD, -4.9, 5.45, sz(s*2.5)); br.rotation.x = s*0.6;
  });
  // bridge windows: front (raked) and sides
  for(let i = 0; i < 6; i++){
    const z = -1.55 + i*0.62;
    const w = add(box(0.06, 0.62, 0.5, 0.01), glass, -6.03, 6.15, sz(z)); w.rotation.z = -0.38;
  }
  [-1, 1].forEach(s => {
    for(let i = 0; i < 4; i++) B(0.6, 0.5, 0.05, glass, -5.3 + i*0.78, 6.2, sz(s*2.03), K.root, 0.01);
    // 01-level doors and windows
    for(let i = 0; i < 3; i++) B(0.7, 1.4, 0.05, hazeD, -4.8 + i*3.2, SD + 0.75, sz(s*2.47), K.root, 0.01);
    for(let i = 0; i < 5; i++) B(0.45, 0.35, 0.04, glass, -3.4 + i*1.3, 4.2, sz(s*2.44), K.root, 0.01);
    // life-raft canisters in cradles on the 01 deck edge
    for(let i = 0; i < 3; i++){
      const x = -0.8 + i*1.2;
      B(0.9, 0.12, 0.6, steel, x, 5.07, sz(s*2.0));
      const lr = add(cyl(0.26, 0.26, 0.85, 10), white, x, 5.38, sz(s*2.0)); lr.rotation.z = Math.PI/2;
      const bd = add(cyl(0.27, 0.27, 0.06, 10), dark, x, 5.38, sz(s*2.0)); bd.rotation.z = Math.PI/2;
    }
    // 01-level rails
    const r0 = s < 0 ? -0.2 : -2.0;
    for(let x = r0; x <= 3.2; x += 0.85) C(0.02, 0.9, steel, x, 5.45, sz(s*2.32), 5);
    rod([r0, 5.88, sz(s*2.32)], [3.2, 5.88, sz(s*2.32)], 0.02, steel, 5);
  });
  // funnel / exhaust stack
  frustum(P([[0.4,-0.9],[2.6,-0.9],[2.6,0.9],[0.4,0.9]]), P([[0.9,-0.7],[2.5,-0.7],[2.5,0.7],[0.9,0.7]]), 5.0, 7.0, haze);
  B(1.7, 0.12, 1.5, dark, 1.7, 7.05, sz(0), K.root, 0.02);
  [-0.35, 0.35].forEach(z => C(0.18, 0.5, dark, 1.6, 7.3, sz(z), 10));
  B(0.6, 0.4, 0.05, hazeD, 1.5, 6.0, sz(0.92), K.root, 0.01); B(0.6, 0.4, 0.05, hazeD, 1.5, 6.0, sz(-0.92), K.root, 0.01);

  // ---- mast with radars ----
  const MX = -3.4;
  // tripod legs from the bridge roof
  rod([MX - 0.9, 6.8, sz(-0.9)], [MX, 10.2, sz(0)], 0.09, haze, 8);
  rod([MX - 0.9, 6.8, sz(0.9)], [MX, 10.2, sz(0)], 0.09, haze, 8);
  rod([MX + 0.6, 6.8, sz(0)], [MX, 10.2, sz(0)], 0.09, haze, 8);
  C(0.08, 3.2, haze, MX, 11.7, sz(0), 8);                   // pole mast top
  B(0.9, 0.08, 0.9, hazeD, MX, 9.0, sz(0), K.root, 0.02);   // radar platform
  for(const [dx, dz] of [[-0.4,-0.4],[0.4,-0.4],[-0.4,0.4],[0.4,0.4]]) C(0.015, 0.4, steel, MX + dx, 9.24, sz(dz), 4);
  // surveillance radar (rotating array) on the platform
  C(0.12, 0.3, dark, MX, 9.19, sz(0), 8);
  B(0.35, 0.65, 2.0, hazeD, MX, 9.68, sz(0), K.root, 0.03);
  B(0.06, 0.55, 1.9, dark, MX - 0.2, 9.68, sz(0), K.root, 0.01);
  // yardarm with signal halyards and antennas
  B(0.1, 0.1, 3.2, haze, MX, 10.6, sz(0));
  [-1.5, 1.5].forEach(z => { C(0.02, 0.8, dark, MX, 11.0, sz(z), 4); B(0.12, 0.08, 0.12, steel, MX, 10.62, sz(z)); });
  // navigation radar on a forward bracket
  B(0.5, 0.08, 0.5, hazeD, MX - 0.4, 10.2, sz(0));
  C(0.06, 0.15, dark, MX - 0.4, 10.3, sz(0), 6);
  B(0.12, 0.1, 1.4, dark, MX - 0.4, 10.42, sz(0), K.root, 0.02);
  // masthead lights and whip antenna
  C(0.06, 0.16, lamp, MX, 13.38, sz(0), 8);
  C(0.015, 1.0, dark, MX, 13.96, sz(0), 4);
  // satcom domes on the bridge roof
  [[-2.9, -1.3], [-2.9, 1.3]].forEach(([x, z]) => {
    C(0.12, 0.35, hazeD, x, 6.95, sz(z), 8);
    add(new THREE.SphereGeometry(0.38, 12, 8), white, x, 7.35, sz(z));
  });
  // searchlights and navigation lights on the bridge wings
  [-1, 1].forEach(s => {
    C(0.05, 0.3, steel, -4.5, 6.12, sz(s*2.75), 6);
    const sl = add(cyl(0.14, 0.12, 0.3, 10), dark, -4.5, 6.35, sz(s*2.75)); sl.rotation.z = Math.PI/2;
    B(0.12, 0.15, 0.08, s > 0 ? greenL : redL, -4.3, 6.55, sz(s*3.06), K.root, 0.01);
  });

  // ---- forward gun mount (57 mm style) ----
  const GX = -10.2;
  C(0.85, 0.3, hazeD, GX, SD + 0.15, sz(0), 16);
  frustum(P([[GX-1.0,-0.75],[GX+0.6,-0.95],[GX+1.1,-0.6],[GX+1.1,0.6],[GX+0.6,0.95],[GX-1.0,0.75]]),
          P([[GX-0.7,-0.45],[GX+0.5,-0.7],[GX+0.9,-0.45],[GX+0.9,0.45],[GX+0.5,0.7],[GX-0.7,0.45]]), SD + 0.3, SD + 1.35, haze);
  const bar = add(cyl(0.07, 0.1, 3.0, 10), steel, GX - 2.1, SD + 1.1, sz(0)); bar.rotation.z = Math.PI/2 - 0.12;
  const muz = add(cyl(0.1, 0.1, 0.35, 10), dark, GX - 3.5, SD + 1.27, sz(0)); muz.rotation.z = Math.PI/2 - 0.12;
  const mant = add(box(0.35, 0.45, 0.5), hazeD, GX - 0.75, SD + 0.95, sz(0));
  // breakwater ahead of the gun
  [-1, 1].forEach(s => { const bw = add(box(0.06, 0.5, 2.0), haze, -11.8, SD + 0.25, sz(s*0.9)); bw.rotation.y = s*0.55; });
  // twin remote 25 mm mounts aft on the 01 level
  [-1, 1].forEach(s => {
    C(0.3, 0.4, hazeD, 2.9, 5.2, sz(s*1.6), 10);
    B(0.6, 0.45, 0.5, haze, 2.9, 5.6, sz(s*1.6));
    const g = add(cyl(0.04, 0.05, 1.3, 8), steel, 2.25, 5.65, sz(s*1.6)); g.rotation.z = Math.PI/2;
    B(0.25, 0.25, 0.2, dark, 3.05, 5.95, sz(s*1.6), K.root, 0.02);
  });
  // ship deck fittings: bollards, chocks, anchor windlass, capstans
  [[-13.0, 0], [-7.2, -2.7], [-7.2, 2.7], [4.4, -2.7], [4.4, 2.7], [8.6, -2.7], [8.6, 2.7]].forEach(([x, z]) => {
    B(0.6, 0.06, 0.3, steel, x, SD + 0.07, sz(z), K.root, 0.02);
    C(0.09, 0.32, dark, x - 0.16, SD + 0.24, sz(z), 8); C(0.09, 0.32, dark, x + 0.16, SD + 0.24, sz(z), 8);
  });
  B(1.0, 0.4, 1.2, hazeD, -12.2, SD + 0.22, sz(0));                 // windlass
  [-0.45, 0.45].forEach(z => C(0.22, 0.3, dark, -12.2, SD + 0.55, sz(z), 10));
  [-0.45, 0.45].forEach(z => B(1.6, 0.05, 0.12, dark, -13.2, SD + 0.06, sz(z), K.root, 0.01));   // anchor chains
  // stern: RHIB on a davit cradle
  B(3.2, 0.25, 1.5, steel, 6.4, SD + 0.15, sz(-1.2));
  frustum(P([[4.9,-1.85],[7.5,-1.85],[8.1,-1.2],[7.5,-0.55],[4.9,-0.55]]), P([[4.8,-1.9],[7.6,-1.9],[8.25,-1.2],[7.6,-0.5],[4.8,-0.5]]), SD + 0.28, SD + 0.75, M(0x2f3436));
  B(2.4, 0.35, 1.0, M(0x55595a), 6.2, SD + 0.55, sz(-1.2), K.root, 0.03);
  B(0.6, 0.45, 0.6, M(0x505456), 5.8, SD + 0.95, sz(-1.2));
  // davit crane
  C(0.12, 1.6, haze, 6.6, SD + 0.8, sz(0.4), 8);
  rod([6.6, SD + 1.5, sz(0.4)], [6.4, SD + 2.4, sz(-1.0)], 0.07, haze, 6);
  rod([6.4, SD + 2.4, sz(-1.0)], [6.4, SD + 1.15, sz(-1.2)], 0.012, dark, 4);
  // stern lockers and reels
  [[8.9, 1.5], [8.9, -1.6]].forEach(([x, z]) => {
    B(0.8, 0.5, 0.9, haze, x, SD + 0.25, sz(z));
    const rl = add(cyl(0.3, 0.3, 0.5, 12), dark, x - 1.2, SD + 0.35, sz(z)); rl.rotation.x = Math.PI/2;
    B(0.1, 0.5, 0.6, steel, x - 1.2, SD + 0.25, sz(z));
  });
  // stern flag staff with a plain team banner
  C(0.03, 2.2, steel, 9.6, SD + 1.1, sz(0), 6);
  B(0.7, 0.45, 0.02, team, 9.25, SD + 1.95, sz(0), K.root, 0.005);
  // jack staff at the bow
  C(0.03, 1.4, steel, -14.8, SD + 0.75, sz(0), 6);

  // ---- mooring lines (ship to pier bollards) ----
  const lines = [
    [[-13.0, SD + 0.35, sz(-0.2)], -14.6],   // bow line
    [[-7.2, SD + 0.35, sz(-2.7)], -3.2],     // forward spring
    [[4.4, SD + 0.35, sz(-2.7)], 0.6],       // after spring
    [[8.6, SD + 0.35, sz(-2.7)], 8.6],       // stern breast
    [[8.6, SD + 0.35, sz(-2.6)], 4.6],       // stern spring
    [[-7.2, SD + 0.35, sz(-2.8)], -7.4],     // fwd breast
  ];
  lines.forEach(([a, bx]) => {
    const b = [bx, DK + 0.42, PZ1 - 0.5];
    // gentle sag: two segments meeting below the straight line
    const m = [(a[0]+b[0])/2, (a[1]+b[1])/2 - 0.25, (a[2]+b[2])/2];
    rod(a, m, 0.035, rope, 5); rod(m, b, 0.035, rope, 5);
    // rat guard disc on each line
    const rg = add(cyl(0.28, 0.28, 0.03, 10), steel, (m[0]+b[0])/2, (m[1]+b[1])/2, (m[2]+b[2])/2);
    rg.quaternion.setFromUnitVectors(UP, new THREE.Vector3(b[0]-m[0], b[1]-m[1], b[2]-m[2]).normalize());
  });

  K.__dims = {DK, PX0, PX1, PZ0, PZ1, SX, SZC, SD};
  K.__h = {B, C, rod, beam, bollard};
  K.__m = {conc, concD, concW, asph, yellow, white, haze, hazeD, deckG, bldg, bldgD, trim, crane, craneY, cont1, cont2, cont3, cont4, wood, woodD, navyG, rope, fenceM, greenL, redL};
  __navalDockPierTop(K);
}});

// pier-top equipment, building, crane and shore strip (split out to keep the file readable)
function __navalDockPierTop(K){
  const {THREE, add, box, cyl, frustum, plate, group, paint, M, mats} = K;
  const {DK, PX0, PX1, PZ0, PZ1, SX, SZC, SD} = K.__dims;
  const {B, C, rod, beam, bollard} = K.__h;
  const m = K.__m, team = mats.team, steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const UP = new THREE.Vector3(0,1,0);

  // ================= PIER OPERATIONS BUILDING =================
  const BX0 = 2.6, BX1 = 10.2, BZ0 = -7.9, BZ1 = -3.4, H1 = 3.6, H2 = 3.2;
  const BL = BX1 - BX0, BW = BZ1 - BZ0, BCX = (BX0 + BX1)/2, BCZ = (BZ0 + BZ1)/2;
  const BT = DK + H1 + H2;                                   // roof level
  B(BL + 0.2, 0.45, BW + 0.2, m.concD, BCX, DK + 0.22, BCZ); // concrete plinth
  B(BL, H1 + H2 - 0.45, BW, m.bldg, BCX, DK + 0.45 + (H1 + H2 - 0.45)/2, BCZ, K.root, 0.03);
  B(BL + 0.12, 0.5, BW + 0.12, m.trim, BCX, BT + 0.25, BCZ, K.root, 0.03);   // parapet / fascia
  B(BL + 0.22, 0.08, BW + 0.22, m.bldgD, BCX, BT + 0.54, BCZ, K.root, 0.02); // coping
  B(BL - 0.1, 0.05, BW - 0.1, M(0x6f7477), BCX, BT + 0.47, BCZ, K.root, 0.01); // membrane roof
  B(BL + 0.08, 0.12, BW + 0.08, m.trim, BCX, DK + H1, BCZ, K.root, 0.02);  // floor-line band

  // openings per long face: [x0, x1, floor]  (floor 1 = ground, 2 = upper)
  const faces = [
    {z: BZ1, s: 1,  open: [[3.0, 3.95, 1], [5.0, 8.4, 1], [8.9, 9.9, 1], [3.0, 9.9, 2]]},
    {z: BZ0, s: -1, open: [[3.3, 5.2, 1], [6.6, 8.5, 1], [3.0, 9.9, 2]]},
  ];
  faces.forEach(f => {
    const zf = f.z + f.s*0.03;
    // vertical cladding ribs, skipping openings
    for(let x = BX0 + 0.2; x < BX1 - 0.1; x += 0.42){
      [[DK + 0.45, DK + H1 - 0.06, 1], [DK + H1 + 0.06, BT, 2]].forEach(([y0, y1, fl]) => {
        if(f.open.some(o => o[2] === fl && x > o[0] - 0.05 && x < o[1] + 0.05)) return;
        B(0.06, y1 - y0, 0.05, m.bldgD, x, (y0 + y1)/2, zf, K.root, 0.01);
      });
    }
    // team band: segmented fascia stripe along the whole long side
    for(let i = 0; i < 4; i++) B(1.72, 0.32, 0.05, team, BX0 + 0.98 + i*1.88, BT + 0.25, f.z + f.s*0.1, K.root, 0.01);
    // upper ribbon windows with mullions and sill
    B(6.95, 1.25, 0.05, glass, 6.45, DK + H1 + 1.55, zf, K.root, 0.01);
    for(let x = 3.0; x <= 9.91; x += 0.987) B(0.08, 1.35, 0.08, m.trim, x, DK + H1 + 1.55, f.z + f.s*0.06, K.root, 0.01);
    B(7.0, 0.07, 0.07, m.trim, 6.45, DK + H1 + 2.22, f.z + f.s*0.06, K.root, 0.01);
    B(7.1, 0.08, 0.18, m.bldgD, 6.45, DK + H1 + 0.88, f.z + f.s*0.1, K.root, 0.01);
  });
  // +Z face (lane side): roll-up door, personnel doors, window, canopy, lights, sign
  {
    const zf = BZ1 + 0.03;
    B(3.3, 3.0, 0.05, M(0x8d9398), 6.7, DK + 0.45 + 1.5, zf, K.root, 0.01);
    for(let y = DK + 0.65; y < DK + 3.4; y += 0.25) B(3.25, 0.03, 0.03, m.bldgD, 6.7, y, zf + 0.04, K.root, 0.005);
    B(3.6, 0.45, 0.4, m.trim, 6.7, DK + 3.7 - 0.3, BZ1 + 0.2, K.root, 0.03);     // coil housing
    [5.0, 8.4].forEach(x => { B(0.12, 3.1, 0.12, yellow(), x, DK + 0.45 + 1.55, BZ1 + 0.07, K.root, 0.01); });
    // personnel door + canopy
    B(0.95, 2.1, 0.06, M(0x52595e), 3.47, DK + 0.45 + 1.05, zf, K.root, 0.01);
    B(0.1, 0.04, 0.08, steel, 3.75, DK + 1.5, zf + 0.05, K.root, 0.005);
    B(1.5, 0.08, 1.0, m.trim, 3.47, DK + 2.8, BZ1 + 0.5, K.root, 0.02);
    [-1, 1].forEach(s => rod([3.47 + s*0.6, DK + 2.78, BZ1 + 0.95], [3.47 + s*0.6, DK + 3.4, BZ1 + 0.03], 0.02, steel, 4));
    // ground window
    B(0.95, 1.1, 0.05, glass, 9.4, DK + 2.0, zf, K.root, 0.01);
    B(1.05, 0.06, 0.14, m.bldgD, 9.4, DK + 1.42, BZ1 + 0.07, K.root, 0.01);
    // blank sign panel and wall-pack lights
    B(1.8, 0.55, 0.06, M(0x1f3550), 3.9, DK + H1 - 0.35, BZ1 + 0.06, K.root, 0.01);
    B(1.6, 0.08, 0.07, white(), 3.9, DK + H1 - 0.35, BZ1 + 0.1, K.root, 0.005);
    [4.6, 8.8].forEach(x => { B(0.3, 0.22, 0.18, dark, x, DK + 3.3, BZ1 + 0.09, K.root, 0.02); B(0.24, 0.04, 0.14, lamp, x, DK + 3.18, BZ1 + 0.12, K.root, 0.005); });
    // bollards protecting the door jambs
    [4.75, 8.65].forEach(x => { C(0.12, 1.0, yellow(), x, DK + 0.5, BZ1 + 0.45, 10); C(0.13, 0.05, M(0x222222), x, DK + 1.02, BZ1 + 0.45, 10); });
  }
  // -Z face: two windows, door, wall AC units
  {
    const zf = BZ0 - 0.03;
    [4.25, 7.55].forEach(x => { B(1.9, 1.1, 0.05, glass, x, DK + 2.0, zf, K.root, 0.01); B(2.0, 0.06, 0.14, m.bldgD, x, DK + 1.42, BZ0 - 0.07, K.root, 0.01); });
    B(0.95, 2.1, 0.06, M(0x52595e), 9.4, DK + 0.45 + 1.05, zf, K.root, 0.01);
    [5.9].forEach(x => { B(0.9, 0.6, 0.45, M(0xc9c9c2), x, DK + 1.2, BZ0 - 0.25, K.root, 0.03); B(0.5, 0.06, 0.5, steel, x, DK + 0.88, BZ0 - 0.25, K.root, 0.01); });
  }
  // end walls (x faces): windows, external steel stair on the seaward end
  {
    for(const [x, s] of [[BX0 - 0.03, -1], [BX1 + 0.03, 1]]){
      for(let z = BZ0 + 0.25; z < BZ1 - 0.1; z += 0.42) B(0.05, H1 - 0.6, 0.06, m.bldgD, x, DK + 0.45 + (H1 - 0.6)/2, z, K.root, 0.01);
      B(0.05, 1.1, 1.6, glass, x, DK + H1 + 1.55, BCZ + 0.9, K.root, 0.01);
      B(0.05, 1.1, 1.0, glass, x, DK + H1 + 1.55, BCZ - 1.1, K.root, 0.01);
      // team band on the end fascia as well
      B(0.05, 0.32, BW - 0.5, team, x + s*0.07, BT + 0.25, BCZ, K.root, 0.01);
    }
    // stair: landing at upper floor on the seaward end, flight running along -x face toward -z
    const sx = BX0 - 0.75;
    B(1.4, 0.1, 1.4, steel, sx, DK + H1 + 0.02, BZ1 - 0.8, K.root, 0.02);                  // landing
    B(0.95, 2.1, 0.06, M(0x52595e), BX0 - 0.03, DK + H1 + 1.1, BZ1 - 0.8, K.root, 0.01);  // upper door
    [[sx - 0.6, BZ1 - 1.45], [sx + 0.6, BZ1 - 1.45], [sx - 0.6, BZ1 - 0.15]].forEach(([x, z]) => C(0.05, H1, steel, x, DK + H1/2, z, 6));
    const n = 14, z0 = BZ1 - 1.5, z1 = BZ0 + 0.3;                                          // flight
    for(let i = 0; i < n; i++){
      const t = (i + 0.5)/n; B(1.0, 0.04, 0.26, steel, sx, DK + H1 - t*H1, z0 + (z1 - z0)*t, K.root, 0.01);
    }
    [-0.52, 0.52].forEach(dx => {
      beam([sx + dx, DK + H1, z0], [sx + dx, DK + 0.02, z1], 0.06, 0.2, steel);
      rod([sx + dx, DK + H1 + 0.95, z0], [sx + dx, DK + 0.95, z1], 0.025, yellow(), 5);
      for(let t = 0.1; t < 1; t += 0.2) rod([sx + dx, DK + H1 - t*H1, z0 + (z1 - z0)*t], [sx + dx, DK + H1 - t*H1 + 0.95, z0 + (z1 - z0)*t], 0.02, steel, 4);
    });
    // landing rails
    rod([sx - 0.68, DK + H1 + 1.0, BZ1 - 0.12], [sx + 0.0, DK + H1 + 1.0, BZ1 - 0.12], 0.025, yellow(), 5);
    rod([sx - 0.68, DK + H1 + 1.0, BZ1 - 1.48], [sx - 0.68, DK + H1 + 1.0, BZ1 - 0.12], 0.025, yellow(), 5);
    C(0.025, 1.0, steel, sx - 0.68, DK + H1 + 0.5, BZ1 - 0.12, 4);
  }
  // gutters and downpipes at the four corners
  [[BX0 + 0.12, BZ1 + 0.1], [BX1 - 0.12, BZ1 + 0.1], [BX0 + 0.12, BZ0 - 0.1], [BX1 - 0.12, BZ0 - 0.1]].forEach(([x, z]) => {
    C(0.06, BT - DK - 0.5, m.trim, x, DK + 0.25 + (BT - DK - 0.5)/2, z, 8);
    B(0.2, 0.12, 0.18, m.trim, x, DK + 0.12, z, K.root, 0.02);
    B(0.16, 0.3, 0.16, m.trim, x, BT - 0.1, z, K.root, 0.02);
  });
  // rooftop: mechanical penthouse with team bands, HVAC units, vents, mast
  {
    const ry = BT + 0.5;
    B(2.6, 1.6, 2.0, m.bldg, 4.4, ry + 0.8, BCZ - 0.4, K.root, 0.03);
    B(2.7, 0.12, 2.1, m.trim, 4.4, ry + 1.65, BCZ - 0.4, K.root, 0.02);
    [-1, 1].forEach(s => B(2.2, 0.3, 0.05, team, 4.4, ry + 1.25, BCZ - 0.4 + s*1.03, K.root, 0.01));
    B(0.9, 1.4, 0.05, M(0x52595e), 5.73, ry + 0.7, BCZ - 0.4, K.root, 0.01).rotation.y = Math.PI/2;
    for(let i = 0; i < 2; i++){
      const x = 7.0 + i*1.9;
      B(1.5, 0.12, 1.5, steel, x, ry + 0.06, BCZ, K.root, 0.02);
      B(1.4, 0.9, 1.3, M(0xbfc2bd), x, ry + 0.57, BCZ, K.root, 0.04);
      for(let k = -1; k <= 1; k += 2){ C(0.38, 0.06, dark, x + k*0.33, ry + 1.05, BCZ, 12); C(0.05, 0.08, steel, x + k*0.33, ry + 1.1, BCZ, 6); }
      for(let k = 0; k < 5; k++) B(0.02, 0.6, 1.1, M(0x9a9d98), x - 0.71, ry + 0.55, BCZ, K.root, 0.005).position.z = BCZ - 0.4 + k*0.2;
      // duct into roof
      B(0.4, 0.3, 0.5, M(0xbfc2bd), x, ry + 0.15, BCZ - 0.85, K.root, 0.02);
    }
    [[6.2, BZ0 + 0.6], [9.5, BZ0 + 0.6], [9.5, BZ1 - 0.5], [3.3, BZ1 - 0.5]].forEach(([x, z]) => {
      C(0.12, 0.45, steel, x, ry + 0.22, z, 8); add(cyl(0.2, 0.14, 0.12, 8), steel, x, ry + 0.5, z);
    });
    // comms mast on the penthouse
    C(0.05, 3.2, steel, 3.7, ry + 3.2, BCZ - 0.9, 6);
    B(0.3, 0.08, 0.3, steel, 3.7, ry + 1.75, BCZ - 0.9, K.root, 0.01);
    B(0.06, 0.6, 0.2, white(), 3.7, ry + 3.6, BCZ - 0.82, K.root, 0.01);
    C(0.015, 0.8, dark, 3.7, ry + 5.2, BCZ - 0.9, 4);
    // roof ladder down the -x end
    [-0.22, 0.22].forEach(dz => C(0.025, 1.4, steel, BX0 - 0.08, BT - 0.1, BCZ - 0.6 + dz, 4));
  }
  function yellow(){ return m.yellow; }
  function white(){ return m.white; }

  // ================= RAIL-MOUNTED PORTAL CRANE =================
  const CX = -11.0, RZ0 = -5.4, RZ1 = -0.2, CZ = (RZ0 + RZ1)/2;
  // crane rails along the pier with end stops
  [RZ0, RZ1].forEach(z => {
    B(10.8, 0.1, 0.16, steel, -10.3, DK + 0.05, z, K.root, 0.02);
    for(let x = -15.4; x < -5; x += 1.2) B(0.1, 0.02, 0.4, m.concW, x, DK + 0.01, z, K.root, 0.005);
    [-15.6, -4.95].forEach(x => { B(0.3, 0.45, 0.4, m.yellow, x, DK + 0.22, z, K.root, 0.03); B(0.06, 0.25, 0.3, rubber, x + (x < -10 ? 0.18 : -0.18), DK + 0.3, z, K.root, 0.01); });
  });
  const LY0 = DK + 0.95, LY1 = DK + 6.3;   // leg bottom/top
  const legs = [];
  [-1, 1].forEach(sx => [RZ0, RZ1].forEach(z => {
    const xb = CX + sx*2.1, xt = CX + sx*1.35;
    // bogie with two wheels on the rail
    B(1.3, 0.55, 0.55, m.crane, xb, DK + 0.62, z, K.root, 0.04);
    [-0.4, 0.4].forEach(dx => { const w = add(cyl(0.26, 0.26, 0.2, 12), dark, xb + dx, DK + 0.36, z); w.rotation.x = Math.PI/2; });
    B(0.3, 0.2, 0.3, m.yellow, xb + sx*0.75, DK + 0.4, z, K.root, 0.02);   // rail clamp / buffer
    const lg = beam([xb, LY0, z], [xt, LY1, z], 0.55, 0.55, m.crane);
    legs.push([xb, xt, z]);
  }));
  // sill beams along each rail and diagonal braces
  [RZ0, RZ1].forEach(z => {
    B(4.0, 0.4, 0.4, m.crane, CX, DK + 1.15, z, K.root, 0.03);
    rod([CX - 1.85, DK + 1.3, z], [CX + 0.0, DK + 4.6, z], 0.08, m.crane, 6);
    rod([CX + 1.85, DK + 1.3, z], [CX + 0.0, DK + 4.6, z], 0.08, m.crane, 6);
    rod([CX - 1.4, LY1 - 0.1, z], [CX + 0.0, DK + 4.6, z], 0.08, m.crane, 6);
    rod([CX + 1.4, LY1 - 0.1, z], [CX + 0.0, DK + 4.6, z], 0.08, m.crane, 6);
  });
  // portal girders spanning the rails, with team bands on both outer faces
  [-1, 1].forEach(sx => {
    B(0.7, 0.8, RZ1 - RZ0 + 0.6, m.crane, CX + sx*1.35, LY1 + 0.4, CZ, K.root, 0.04);
    B(0.05, 0.3, RZ1 - RZ0 - 0.6, team, CX + sx*1.72, LY1 + 0.4, CZ, K.root, 0.01);
  });
  [RZ0, RZ1].forEach(z => B(2.0, 0.6, 0.5, m.crane, CX, LY1 + 0.5, z, K.root, 0.03));
  const PT = LY1 + 0.8;                                   // portal top
  B(3.4, 0.08, RZ1 - RZ0 + 0.6, steel, CX, PT + 0.04, CZ, K.root, 0.01);   // walkway grating
  // portal handrails
  [[-1.65, null], [1.65, null]].forEach(([dx]) => {
    for(let z = RZ0 - 0.25; z <= RZ1 + 0.26; z += 1.1) C(0.02, 0.9, m.yellow, CX + dx, PT + 0.5, z, 4);
    rod([CX + dx, PT + 0.95, RZ0 - 0.25], [CX + dx, PT + 0.95, RZ1 + 0.25], 0.025, m.yellow, 4);
  });
  // access ladder up one leg with cage hoops
  {
    const x = CX + 2.2, z = RZ0 - 0.35;
    [-0.2, 0.2].forEach(dx => rod([x + dx, DK + 0.9, z], [x + dx - 0.7, PT, z], 0.025, steel, 4));
    for(let t = 0.08; t < 1; t += 0.08) rod([x - 0.2 - 0.7*t, DK + 0.9 + (PT - DK - 0.9)*t, z], [x + 0.2 - 0.7*t, DK + 0.9 + (PT - DK - 0.9)*t, z], 0.015, steel, 4);
    [[x - 0.05, RZ0 - 0.12]].forEach(() => {});
    rod([x - 0.2, DK + 1.6, z], [x - 0.2, DK + 1.6, RZ0 - 0.1], 0.02, steel, 4);
    rod([x - 0.6, DK + 4.8, z], [x - 0.6, DK + 4.8, RZ0 - 0.1], 0.02, steel, 4);
  }
  // power cable reel on the landside sill
  { const r = add(cyl(0.7, 0.7, 0.35, 14), m.craneY, CX, DK + 1.15, RZ0 - 0.45); r.rotation.x = Math.PI/2;
    const h = add(cyl(0.3, 0.3, 0.42, 10), dark, CX, DK + 1.15, RZ0 - 0.45); h.rotation.x = Math.PI/2;
    rod([CX, DK + 0.45, RZ0 - 0.45], [CX - 0.6, DK + 0.05, RZ0 - 0.6], 0.05, dark, 6);
    B(1.3, 0.05, 0.35, m.yellow, CX - 0.6, DK + 0.025, RZ0 - 0.65, K.root, 0.01);   // cable trench cover
  }
  // slewing turntable and machinery house
  const TY = PT + 0.08;
  C(1.25, 0.4, steel, CX, TY + 0.2, CZ, 18);
  C(1.4, 0.12, m.crane, CX, TY + 0.46, CZ, 18);
  const HY = TY + 0.52;
  B(3.0, 2.4, 3.8, m.crane, CX, HY + 1.2, CZ - 0.6, K.root, 0.05);
  B(3.1, 0.12, 3.9, m.trim, CX, HY + 2.46, CZ - 0.6, K.root, 0.02);
  B(2.8, 1.2, 1.0, m.craneY, CX, HY + 0.7, CZ - 3.0, K.root, 0.05);        // counterweight
  for(let i = 0; i < 4; i++) B(2.82, 0.04, 0.04, dark, CX, HY + 0.25 + i*0.3, CZ - 3.51, K.root, 0.005);
  [-1, 1].forEach(s => {
    // team bands on both sides of the house
    B(0.05, 0.38, 3.2, team, CX + s*1.53, HY + 1.75, CZ - 0.6, K.root, 0.01);
    // louvres and a door on the house sides
    for(let i = 0; i < 5; i++) B(0.04, 0.05, 0.9, dark, CX + s*1.52, HY + 0.6 + i*0.14, CZ - 1.7, K.root, 0.005);
    B(0.04, 1.6, 0.8, m.bldgD, CX + s*1.52, HY + 0.85, CZ + 0.4, K.root, 0.01);
  });
  // operator cab on the waterside front corner
  B(1.3, 1.6, 1.3, m.crane, CX + 1.0, HY + 1.0, CZ + 1.9, K.root, 0.05);
  B(1.15, 0.7, 0.05, glass, CX + 1.0, HY + 1.3, CZ + 2.56, K.root, 0.01);
  B(0.05, 0.7, 1.0, glass, CX + 1.66, HY + 1.3, CZ + 1.9, K.root, 0.01);
  B(0.05, 0.7, 1.0, glass, CX + 0.34, HY + 1.3, CZ + 1.9, K.root, 0.01);
  B(1.4, 0.08, 1.45, m.trim, CX + 1.0, HY + 1.84, CZ + 1.95, K.root, 0.02);
  const wp = add(box(0.03, 0.5, 0.03), dark, CX + 1.0, HY + 1.3, CZ + 2.6); wp.rotation.z = 0.5;
  // A-frame and boom
  const apex = [CX, HY + 4.6, CZ - 1.2];
  [-1, 1].forEach(s => {
    rod([CX + s*1.2, HY + 2.5, CZ - 2.2], apex, 0.1, m.crane, 8);
    rod([CX + s*1.2, HY + 2.5, CZ + 0.3], apex, 0.1, m.crane, 8);
  });
  C(0.2, 0.25, steel, apex[0], apex[1] + 0.05, apex[2], 10).rotation.z = Math.PI/2;
  const piv = [CX, HY + 0.9, CZ + 1.3];
  const tip = [CX, 16.6, SZC];
  const bd = new THREE.Vector3(tip[0]-piv[0], tip[1]-piv[1], tip[2]-piv[2]); const bL = bd.length(); bd.normalize();
  const pt = t => [piv[0] + bd.x*bL*t, piv[1] + bd.y*bL*t, piv[2] + bd.z*bL*t];
  // pivot lugs
  [-1, 1].forEach(s => B(0.12, 0.6, 0.6, steel, CX + s*0.5, piv[1], piv[2], K.root, 0.02));
  C(0.1, 1.2, dark, CX, piv[1], piv[2], 8).rotation.z = Math.PI/2;
  // twin box chords that taper toward the tip
  [-1, 1].forEach(s => {
    beam([CX + s*0.42, piv[1], piv[2]], [CX + s*0.18, tip[1], tip[2]], 0.18, 0.6, m.crane);
    // yellow tip/heel bands on each chord
    const a = pt(0.92), b = pt(0.98);
    beam([CX + s*(0.42 - 0.24*0.92), a[1], a[2]], [CX + s*(0.42 - 0.24*0.98), b[1], b[2]], 0.2, 0.62, m.craneY);
  });
  // cross ties and diagonals between the chords (lattice look)
  for(let i = 1; i < 10; i++){
    const t = i/10, p = pt(t), hw = 0.42 - 0.24*t;
    B(hw*2, 0.12, 0.12, m.crane, CX, p[1], p[2], K.root, 0.02).quaternion.setFromUnitVectors(UP, bd.clone().applyAxisAngle(new THREE.Vector3(1,0,0), 0));
    const q = pt(t + 0.1), hq = 0.42 - 0.24*(t + 0.1);
    if(i < 9) rod([CX - hw, p[1] + 0.25, p[2]], [CX + hq, q[1] + 0.25, q[2]], 0.035, m.crane, 4);
  }
  // tip sheave head
  B(0.5, 0.5, 0.6, m.craneY, tip[0], tip[1], tip[2], K.root, 0.04);
  const sh = add(cyl(0.3, 0.3, 0.2, 12), dark, tip[0], tip[1] - 0.1, tip[2] + 0.2); sh.rotation.z = Math.PI/2;
  // luffing pendants from the A-frame apex to the boom tip
  [-0.15, 0.15].forEach(dx => rod([apex[0] + dx, apex[1], apex[2]], [tip[0] + dx, tip[1] + 0.15, tip[2] - 0.2], 0.03, dark, 4));
  // hoist rope and hook block over the ship's foredeck
  const hookY = 8.2;
  [-0.08, 0.08].forEach(dx => rod([tip[0] + dx, tip[1] - 0.3, tip[2] + 0.2], [tip[0] + dx, hookY + 0.5, tip[2] + 0.2], 0.02, dark, 4));
  B(0.45, 0.7, 0.35, m.yellow, tip[0], hookY + 0.2, tip[2] + 0.2, K.root, 0.04);
  const hk = add(new THREE.TorusGeometry(0.18, 0.05, 6, 10, Math.PI*1.4), dark, tip[0], hookY - 0.3, tip[2] + 0.2); hk.rotation.y = Math.PI/2;
  C(0.05, 0.25, dark, tip[0], hookY - 0.08, tip[2] + 0.2, 6);
  // house roof details: exhaust, beacon, anemometer
  C(0.1, 0.5, dark, CX - 0.9, HY + 2.75, CZ - 1.8, 8);
  C(0.1, 0.12, M(0xd23a1a), CX + 0.9, HY + 2.58, CZ - 1.6, 8);
  C(0.02, 0.8, steel, CX - 0.9, HY + 2.9, CZ + 0.6, 4); B(0.3, 0.04, 0.04, steel, CX - 0.9, HY + 3.3, CZ + 0.6, K.root, 0.005);

  // ================= CONTAINERS, PALLETS, FORKLIFT =================
  const contMats = [m.cont1, m.cont2, m.cont3, m.cont4];
  function container(x, y, z, mat, len = 6.06){
    const w = 2.36, h = 2.55;
    B(len, h, w, mat, x, y + h/2, z, K.root, 0.04);
    // corrugation ribs on both long sides
    for(let k = -len/2 + 0.35; k < len/2 - 0.3; k += 0.36){
      B(0.12, h - 0.3, 0.04, mat, x + k, y + h/2, z + w/2 + 0.01, K.root, 0.01);
      B(0.12, h - 0.3, 0.04, mat, x + k, y + h/2, z - w/2 - 0.01, K.root, 0.01);
    }
    // corner castings, door end bars
    for(const dx of [-1, 1]) for(const dz of [-1, 1]) for(const yy of [y + 0.08, y + h - 0.08]) B(0.18, 0.16, 0.18, dark, x + dx*(len/2 - 0.08), yy, z + dz*(w/2 - 0.08), K.root, 0.01);
    for(const dz of [-0.75, -0.3, 0.3, 0.75]) B(0.05, h - 0.25, 0.05, steel, x + len/2 + 0.02, y + h/2, z + dz, K.root, 0.01);
  }
  container(-12.0, DK, -6.9, m.cont2);
  container(-12.0, DK + 2.55, -6.9, m.cont1);
  container(-5.85, DK, -6.9, m.cont4);
  // pallets with crates / boxes
  function pallet(x, z, load){
    const y = DK;
    for(const dz of [-0.45, 0, 0.45]) B(1.2, 0.1, 0.12, m.woodD, x, y + 0.05, z + dz, K.root, 0.01);
    for(let k = -0.5; k <= 0.51; k += 0.25) B(0.12, 0.03, 1.0, m.wood, x + k, y + 0.115, z, K.root, 0.005);
    if(load === 1){ B(1.1, 0.8, 0.95, M(0xb89a6a), x, y + 0.53, z, K.root, 0.03); B(1.12, 0.03, 0.04, dark, x, y + 0.6, z, K.root, 0.005); }
    if(load === 2){ for(const dx of [-0.3, 0.3]) for(const dz of [-0.25, 0.25]) C(0.27, 0.85, M(0x3f5c3a), x + dx, y + 0.555, z + dz, 12); }
    if(load === 3){ B(1.1, 0.5, 0.95, M(0x6f6a4c), x, y + 0.38, z, K.root, 0.03); B(1.1, 0.4, 0.95, M(0x6f6a4c), x, y + 0.83, z, K.root, 0.03); }
  }
  pallet(-1.6, -7.4, 1); pallet(-0.2, -7.4, 2); pallet(1.2, -7.4, 3); pallet(-1.6, -6.2, 2); pallet(1.2, -6.2, 1);
  // forklift (facing -x, forks carrying a pallet)
  {
    const fx = -0.6, fz = -4.3, y = DK;
    B(1.9, 0.6, 1.1, m.yellow, fx + 0.3, y + 0.55, fz, K.root, 0.05);                 // body
    B(0.6, 0.6, 1.0, M(0x3a3a3a), fx + 1.0, y + 0.85, fz, K.root, 0.05);              // counterweight
    B(0.9, 0.12, 1.0, dark, fx + 0.35, y + 0.9, fz, K.root, 0.02);                    // seat deck
    B(0.4, 0.5, 0.45, dark, fx + 0.5, y + 1.15, fz, K.root, 0.04);                    // seat
    // overhead guard
    [[-0.25, -0.5], [-0.25, 0.5], [0.95, -0.5], [0.95, 0.5]].forEach(([dx, dz]) => C(0.04, 1.35, dark, fx + dx, y + 1.5, fz + dz, 6));
    B(1.3, 0.06, 1.1, dark, fx + 0.35, y + 2.2, fz, K.root, 0.02);
    for(let k = 0; k < 4; k++) B(0.04, 0.04, 1.0, dark, fx - 0.15 + k*0.3, y + 2.25, fz, K.root, 0.005);
    // mast and forks
    [-0.35, 0.35].forEach(dz => B(0.1, 2.3, 0.12, dark, fx - 0.75, y + 1.2, fz + dz, K.root, 0.01));
    B(0.12, 0.6, 0.9, steel, fx - 0.83, y + 0.55, fz, K.root, 0.02);
    [-0.25, 0.25].forEach(dz => B(1.1, 0.05, 0.12, steel, fx - 1.4, y + 0.3, fz + dz, K.root, 0.01));
    // load on the forks
    for(const dz of [-0.35, 0, 0.35]) B(1.0, 0.1, 0.1, m.woodD, fx - 1.4, y + 0.38, fz + dz, K.root, 0.01);
    B(0.95, 0.7, 0.85, M(0x6f6a4c), fx - 1.4, y + 0.78, fz, K.root, 0.03);
    // wheels
    [[-0.4, 0.3], [0.9, 0.25]].forEach(([dx, r]) => [-1, 1].forEach(s => { const w = add(cyl(r, r, 0.22, 12), rubber, fx + dx, y + r, fz + s*0.55); w.rotation.x = Math.PI/2; }));
    C(0.15, 0.06, M(0xe06a10), fx + 0.35, y + 2.26, fz, 8);     // beacon
    rod([fx + 0.2, y + 1.0, fz], [fx - 0.05, y + 1.4, fz], 0.02, dark, 4);   // steering column
    add(new THREE.TorusGeometry(0.15, 0.02, 4, 10), dark, fx - 0.06, y + 1.42, fz).rotation.z = -0.9;
  }

  // ================= GANGWAY TOWER + BROW =================
  {
    const gx = -0.9, gz = -0.15, top = 5.05;
    [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]].forEach(([dx, dz]) => {
      B(0.4, 0.05, 0.4, steel, gx + dx, DK + 0.025, gz + dz, K.root, 0.01);
      C(0.07, top - DK, m.yellow, gx + dx, (top + DK)/2, gz + dz, 8);
    });
    for(const yy of [DK + 0.7, DK + 1.4]){ [-0.6, 0.6].forEach(dz => B(1.4, 0.06, 0.06, m.yellow, gx, yy, gz + dz, K.root, 0.01)); [-0.7, 0.7].forEach(dx => B(0.06, 0.06, 1.2, m.yellow, gx + dx, yy, gz, K.root, 0.01)); }
    B(1.6, 0.1, 1.5, steel, gx, top, gz, K.root, 0.02);                     // platform
    // platform rails (open on the ship side)
    [-0.78, 0.78].forEach(dx => rod([gx + dx, top + 1.0, gz - 0.7], [gx + dx, top + 1.0, gz + 0.7], 0.025, m.yellow, 4));
    rod([gx - 0.78, top + 1.0, gz - 0.7], [gx + 0.78, top + 1.0, gz - 0.7], 0.025, m.yellow, 4);
    [[-0.78, -0.7], [0.78, -0.7], [-0.78, 0.7], [0.78, 0.7]].forEach(([dx, dz]) => C(0.02, 1.0, m.yellow, gx + dx, top + 0.5, gz + dz, 4));
    // stair up the tower (zig flight along x)
    for(let i = 0; i < 9; i++){ const t = (i + 0.5)/9; B(0.26, 0.04, 0.8, steel, gx + 2.3 - t*1.55, DK + t*(top - DK), gz - 1.15, K.root, 0.01); }
    [-1.55, -0.75].forEach(dz => { beam([gx + 2.4, DK + 0.02, gz + dz], [gx + 0.75, top, gz + dz], 0.06, 0.18, steel); rod([gx + 2.4, DK + 1.0, gz + dz], [gx + 0.75, top + 1.0, gz + dz], 0.02, m.yellow, 4); });
    B(0.8, 0.08, 0.8, steel, gx + 0.35, top - 0.04, gz - 1.15, K.root, 0.01);
    // gangway to the ship's 01 level
    const gz1 = SZC - 2.25;
    B(0.9, 0.1, gz1 - (gz + 0.75), m.crane, gx, top + 0.02, (gz + 0.75 + gz1)/2, K.root, 0.02);
    [-0.45, 0.45].forEach(dx => {
      rod([gx + dx, top + 0.95, gz + 0.75], [gx + dx, top + 0.95, gz1], 0.025, m.yellow, 4);
      for(let z = gz + 0.75; z <= gz1 + 0.01; z += (gz1 - gz - 0.75)/3) C(0.02, 0.95, m.yellow, gx + dx, top + 0.5, z, 4);
    });
    // safety net under the gangway
    B(1.2, 0.02, gz1 - gz - 0.9, M(0x2b2b2b), gx, top - 0.45, (gz + 0.75 + gz1)/2, K.root, 0.005);
    [-0.6, 0.6].forEach(dx => [gz + 0.8, gz1 - 0.1].forEach(z => rod([gx + dx * 0.75, top - 0.03, z], [gx + dx, top - 0.45, z], 0.012, dark, 3)));
  }
  // aluminium brow from the pier deck down to the ship's main deck (aft)
  {
    const x = 6.15, z0 = PZ1 - 0.05, z1 = SZC - 2.9;
    beam([x, DK + 0.05, z0], [x, SD + 0.1, z1], 0.8, 0.08, m.crane);
    [-0.4, 0.4].forEach(dx => {
      rod([x + dx, DK + 1.0, z0], [x + dx, SD + 1.05, z1], 0.025, m.crane, 4);
      for(let t = 0; t <= 1.001; t += 0.5) C(0.02, 0.95, m.crane, x + dx, DK + 0.5 + (SD - DK + 0.05)*t, z0 + (z1 - z0)*t, 4);
    });
    // brow rollers / landing plate
    B(1.0, 0.08, 0.6, steel, x, DK + 0.04, z0 - 0.25, K.root, 0.01);
    // life ring stand at the brow head
    C(0.03, 1.3, steel, x + 0.9, DK + 0.65, z0 - 0.35, 4);
    add(new THREE.TorusGeometry(0.28, 0.08, 6, 12), M(0xe2601e), x + 0.9, DK + 1.05, z0 - 0.3);
  }

  // ================= SHORE POWER + UTILITIES =================
  // shore power cable tower: lattice frame that holds cables up to the ship
  {
    const tx = 2.6, tz = 0.1, h = 4.6;
    [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([dx, dz]) => C(0.05, h, M(0xc9b33a), tx + dx, DK + h/2, tz + dz, 6));
    for(let y = DK + 0.8; y < DK + h; y += 0.9){
      [-0.35, 0.35].forEach(dz => rod([tx - 0.35, y, tz + dz], [tx + 0.35, y + 0.45, tz + dz], 0.025, M(0xc9b33a), 4));
      [-0.35, 0.35].forEach(dz => B(0.7, 0.05, 0.05, M(0xc9b33a), tx, y, tz + dz, K.root, 0.005));
    }
    B(1.0, 0.1, 1.0, steel, tx, DK + h, tz, K.root, 0.02);
    // cable saddle arm reaching out toward the ship
    beam([tx, DK + h + 0.05, tz], [tx, DK + h + 0.05, tz + 1.6], 0.25, 0.15, M(0xc9b33a));
    const sad = add(cyl(0.25, 0.25, 0.4, 10, ), steel, tx, DK + h + 0.25, tz + 1.6); sad.rotation.z = Math.PI/2;
    // three heavy cables from the power cabinet, over the saddle, down to the ship deckhouse
    [-0.12, 0, 0.12].forEach(dx => {
      rod([tx + 0.9 + dx, DK + 1.2, tz - 0.6], [tx + dx, DK + h + 0.15, tz - 0.1], 0.045, dark, 5);
      rod([tx + dx, DK + h + 0.15, tz - 0.1], [tx + dx, DK + h + 0.45, tz + 1.6], 0.045, dark, 5);
      rod([tx + dx, DK + h + 0.45, tz + 1.6], [tx + dx, 4.0, SZC - 2.45], 0.045, dark, 5);
    });
    B(0.5, 0.5, 0.15, M(0x9aa0a2), tx, 4.0, SZC - 2.47, K.root, 0.02);   // ship-side receptacle box
  }
  // shore power cabinets ("power mounds") and utility boxes along the berth
  [[3.5, -0.55], [-6.2, -0.55], [9.2, -0.55]].forEach(([x, z]) => {
    B(1.5, 0.15, 0.8, m.concD, x, DK + 0.075, z, K.root, 0.02);
    B(1.3, 1.5, 0.65, M(0x8e9a8e), x, DK + 0.9, z, K.root, 0.04);
    B(1.4, 0.08, 0.75, M(0x737d73), x, DK + 1.69, z, K.root, 0.01);
    for(const dx of [-0.32, 0.32]){ B(0.55, 1.2, 0.03, M(0x7d887d), x + dx, DK + 0.88, z + 0.34, K.root, 0.005); B(0.04, 0.15, 0.04, steel, x + dx + 0.2, DK + 0.95, z + 0.37, K.root, 0.005); }
    B(0.25, 0.18, 0.03, m.yellow, x - 0.32, DK + 1.3, z + 0.36, K.root, 0.005);  // warning label
    for(let k = 0; k < 4; k++) C(0.07, 0.15, dark, x - 0.45 + k*0.3, DK + 0.25, z + 0.38, 8).rotation.x = Math.PI/2;
  });
  // fire hydrants / water risers and telecom pedestals
  [[-2.2, 0.1], [7.6, 0.1], [-13.0, -7.85]].forEach(([x, z]) => {
    C(0.13, 0.7, m.yellow, x, DK + 0.35, z, 10);
    add(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI*2, 0, Math.PI/2), m.yellow, x, DK + 0.7, z);
    [-1, 1].forEach(s => { const n = add(cyl(0.06, 0.06, 0.12, 8), m.yellow, x + s*0.16, DK + 0.5, z); n.rotation.z = Math.PI/2; });
  });
  [[1.0, -7.85], [-4.5, -0.5]].forEach(([x, z]) => {
    B(0.5, 0.9, 0.4, M(0x6f7a5e), x, DK + 0.45, z, K.root, 0.03);
    B(0.4, 0.05, 0.3, M(0x5a634c), x, DK + 0.92, z, K.root, 0.01);
  });

  // ================= LIGHT TOWERS =================
  function lightTower(x, z, h, face){
    B(0.7, 0.25, 0.7, m.concD, x, DK + 0.125, z, K.root, 0.03);
    add(cyl(0.09, 0.16, h, 10), M(0x9ea3a6), x, DK + 0.25 + h/2, z);
    const ty = DK + 0.25 + h;
    B(1.6, 0.1, 0.12, M(0x9ea3a6), x, ty, z, K.root, 0.01).rotation.y = face;
    [-0.6, -0.2, 0.2, 0.6].forEach(o => {
      const lx = x + Math.cos(face)*o, lz = z - Math.sin(face)*o;
      const hd = B(0.32, 0.12, 0.45, M(0x55595c), lx, ty + 0.12, lz, K.root, 0.02); hd.rotation.y = face;
      const ln = B(0.26, 0.03, 0.36, lamp, lx, ty + 0.05, lz, K.root, 0.005); ln.rotation.y = face;
    });
    B(0.3, 0.4, 0.2, M(0x7a7f82), x + 0.12, DK + 1.2, z, K.root, 0.02);   // handhole box
  }
  lightTower(-15.3, -7.85, 9.0, Math.PI/2);
  lightTower(1.4, -7.85, 9.0, 0.0);
  lightTower(10.6, -7.85, 9.0, 0.0);
  lightTower(-15.3, 0.45, 9.0, Math.PI/2);

  // ================= NAVY UTILITY TRUCK =================
  {
    const tx = 6.6, tz = -1.95, y = DK;
    // chassis and wheels
    B(5.6, 0.25, 0.9, dark, tx, y + 0.65, tz, K.root, 0.02);
    [[-1.9, 0], [1.4, 0]].forEach(([dx]) => [-1, 1].forEach(s => {
      const w = add(cyl(0.42, 0.42, 0.3, 14), rubber, tx + dx, y + 0.42, tz + s*0.88); w.rotation.x = Math.PI/2;
      const hb = add(cyl(0.2, 0.2, 0.32, 8), M(0x9a9a9a), tx + dx, y + 0.42, tz + s*0.88); hb.rotation.x = Math.PI/2;
    }));
    // cab (front toward +x)
    B(1.9, 1.15, 2.0, m.navyG, tx + 1.75, y + 1.4, tz, K.root, 0.08);
    B(1.0, 0.75, 2.0, m.navyG, tx + 2.95, y + 1.12, tz, K.root, 0.08);   // hood
    B(1.2, 0.6, 1.9, glass, tx + 1.9, y + 2.05, tz, K.root, 0.04);
    B(1.4, 0.1, 2.0, m.navyG, tx + 1.75, y + 2.4, tz, K.root, 0.03);
    const ws = add(box(0.05, 0.62, 1.8, 0.01), glass, tx + 2.5, y + 1.9, tz); ws.rotation.z = -0.35;
    B(0.08, 0.5, 1.9, M(0x2a2c2d), tx + 3.47, y + 1.05, tz, K.root, 0.02); // grille
    [-0.7, 0.7].forEach(dz => B(0.06, 0.15, 0.3, lamp, tx + 3.5, y + 1.2, tz + dz, K.root, 0.01));
    B(0.25, 0.25, 2.05, dark, tx + 3.48, y + 0.68, tz, K.root, 0.03);  // bumper
    [-1, 1].forEach(s => {
      rod([tx + 2.35, y + 1.7, tz + s*1.0], [tx + 2.5, y + 1.75, tz + s*1.25], 0.02, dark, 4);
      B(0.05, 0.25, 0.15, dark, tx + 2.5, y + 1.85, tz + s*1.28, K.root, 0.01);
      B(0.9, 0.04, 0.03, m.white, tx + 1.75, y + 1.15, tz + s*1.01, K.root, 0.005);   // door stripe
    });
    // utility body with compartment doors and a team-colour door panel
    B(3.3, 1.3, 2.1, m.navyG, tx - 1.0, y + 1.45, tz, K.root, 0.05);
    [-1, 1].forEach(s => {
      for(let i = 0; i < 3; i++) B(0.95, 1.0, 0.03, M(0x737b80), tx - 2.2 + i*1.1, y + 1.45, tz + s*1.06, K.root, 0.01);
      for(let i = 0; i < 3; i++) B(0.2, 0.05, 0.04, steel, tx - 2.2 + i*1.1, y + 1.6, tz + s*1.08, K.root, 0.005);
      B(0.95, 0.2, 0.03, team, tx - 1.1, y + 1.9, tz + s*1.08, K.root, 0.005);
    });
    // ladder rack and roof light bar
    [-0.7, 0.7].forEach(dz => rod([tx - 2.5, y + 2.4, tz + dz], [tx + 0.6, y + 2.4, tz + dz], 0.03, steel, 4));
    [-2.4, -0.9, 0.5].forEach(dx => [-0.7, 0.7].forEach(dz => C(0.025, 0.3, steel, tx + dx, y + 2.25, tz + dz, 4)));
    [-2.4, 0.5].forEach(dx => rod([tx + dx, y + 2.4, tz - 0.7], [tx + dx, y + 2.4, tz + 0.7], 0.03, steel, 4));
    [-0.2, 0.2].forEach(dz => B(2.8, 0.06, 0.06, M(0xb0b0aa), tx - 1.0, y + 2.46, tz + dz, K.root, 0.01));   // ladder
    for(let k = 0; k < 8; k++) B(0.04, 0.04, 0.4, M(0xb0b0aa), tx - 2.3 + k*0.37, y + 2.46, tz, K.root, 0.005);
    B(0.3, 0.1, 1.2, M(0xe08a1a), tx + 1.5, y + 2.5, tz, K.root, 0.02);
    // tail lights
    [-0.8, 0.8].forEach(dz => B(0.04, 0.2, 0.15, M(0xb02018), tx - 2.67, y + 1.0, tz + dz, K.root, 0.005));
  }

  // ================= SHORE STRIP: GATE, GUARD BOOTH, FENCE =================
  const SY = DK + 0.04;   // shore paving top
  const FX = 14.25;       // fence line
  // concrete sidewalk and kerb outside the fence (street side)
  B(0.9, 0.12, 20, m.conc, 15.55, SY + 0.06, 0, K.root, 0.02);
  B(0.15, 0.16, 20, m.concD, 15.05, SY + 0.08, 0, K.root, 0.02);
  for(let z = -9.5; z < 10; z += 1.2) B(0.9, 0.012, 0.03, m.concW, 15.55, SY + 0.125, z, K.root, 0.004);
  // lane markings: centre island, stop lines, arrows
  [-5.2, -1.3].forEach(z => B(0.3, 0.012, 2.4, m.white, FX - 1.0, SY + 0.006, z, K.root, 0.004));
  for(let x = SX + 0.4; x < FX - 1.5; x += 1.2) B(0.6, 0.012, 0.1, m.yellow, x, SY + 0.006, -3.25, K.root, 0.004);
  // speed bump
  B(0.35, 0.08, 2.4, m.yellow, FX - 2.4, SY + 0.04, -5.2, K.root, 0.03);
  B(0.35, 0.08, 2.4, m.yellow, FX - 2.4, SY + 0.04, -1.3, K.root, 0.03);
  // traffic island with guard booth
  const IZ = -3.25;
  B(2.6, 0.18, 1.3, m.conc, FX + 0.0, SY + 0.09, IZ, K.root, 0.03);
  B(2.7, 0.05, 1.4, m.yellow, FX + 0.0, SY + 0.2, IZ, K.root, 0.01);
  {
    const bx = FX + 0.1, by = SY + 0.22;
    B(1.8, 0.25, 1.1, m.concD, bx, by + 0.125, IZ, K.root, 0.02);
    // window band all round, solid panels below
    B(1.7, 1.0, 1.0, m.bldg, bx, by + 0.75, IZ, K.root, 0.03);
    B(1.72, 1.1, 1.02, glass, bx, by + 1.8, IZ, K.root, 0.02);
    [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]].forEach(([dx, dz]) => B(0.08, 1.15, 0.08, m.trim, bx + dx, by + 1.8, IZ + dz, K.root, 0.01));
    B(0.08, 1.15, 0.06, m.trim, bx, by + 1.8, IZ + 0.52, K.root, 0.01);
    B(0.08, 1.15, 0.06, m.trim, bx, by + 1.8, IZ - 0.52, K.root, 0.01);
    B(2.3, 0.22, 1.5, m.trim, bx, by + 2.48, IZ, K.root, 0.03);       // roof overhang
    [-1, 1].forEach(s => B(1.9, 0.14, 0.04, team, bx, by + 2.48, IZ + s*0.77, K.root, 0.005));   // team band
    B(0.5, 0.25, 0.4, M(0xc9c9c2), bx - 0.5, by + 2.7, IZ, K.root, 0.02);   // roof AC
    C(0.05, 0.12, M(0xd8381a), bx + 0.6, by + 2.65, IZ, 8);                // beacon
    // protective bollards at the island noses
    [[-1.2, 0], [1.2, 0]].forEach(([dx]) => { C(0.12, 1.0, m.yellow, FX + dx, SY + 0.68, IZ, 10); C(0.13, 0.04, dark, FX + dx, SY + 1.2, IZ, 10); });
  }
  // drop-arm barriers for the in and out lanes
  [[IZ - 0.75, -1], [IZ + 0.75, 1]].forEach(([z, s]) => {
    B(0.4, 1.0, 0.4, m.yellow, FX + 0.9, SY + 0.7, z, K.root, 0.03);
    B(0.12, 0.12, 2.6, m.white, FX + 0.9, SY + 1.05, z + s*1.5, K.root, 0.02);
    for(let k = 0; k < 4; k++) B(0.13, 0.13, 0.28, M(0xc8301e), FX + 0.9, SY + 1.05, z + s*(0.55 + k*0.62), K.root, 0.01);
    C(0.04, 0.95, m.white, FX + 0.9, SY + 0.5, z + s*2.65, 6);   // arm rest post
  });
  // chain-link fence with barbed-wire outriggers, open at the gate
  function fenceRun(z0, z1){
    const n = Math.max(1, Math.round(Math.abs(z1 - z0)/2.4)), dz = (z1 - z0)/n, h = 2.1;
    for(let i = 0; i <= n; i++){
      const z = z0 + i*dz;
      C(0.05, h + 0.3, m.fenceM, FX, SY + (h + 0.3)/2, z, 6);
      const arm = add(box(0.04, 0.5, 0.04), m.fenceM, FX + 0.12, SY + h + 0.45, z); arm.rotation.z = -0.55;
      if(i < n){
        const zc = z + dz/2, L = Math.abs(dz);
        // mesh panel shown as a fine grid of wires
        for(let k = 1; k < 8; k++) B(0.012, h - 0.15, 0.012, m.fenceM, FX, SY + h/2, z + dz*k/8, K.root, 0.003);
        for(const yy of [0.45, 0.9, 1.35, 1.75]) B(0.012, 0.012, L, m.fenceM, FX, SY + yy, zc, K.root, 0.003);
        B(0.04, 0.04, L, m.fenceM, FX, SY + h, zc, K.root, 0.01);        // top rail
        B(0.03, 0.03, L, m.fenceM, FX, SY + 0.06, zc, K.root, 0.008);    // bottom wire
        for(const t of [-0.1, 0.05, 0.2]) B(0.012, 0.012, L, dark, FX + 0.12 + 0.52*t, SY + h + 0.45 + 0.85*t, zc, K.root, 0.003);
      }
    }
  }
  fenceRun(-9.9, -6.6);
  fenceRun(0.1, 9.9);
  // sliding gate panel parked open beside the in lane
  {
    const z0 = 0.15, z1 = 3.6, gx = FX - 0.25;
    [z0, z1].forEach(z => C(0.05, 2.0, m.fenceM, gx, SY + 1.1, z, 6));
    B(0.05, 0.05, z1 - z0, m.fenceM, gx, SY + 2.05, (z0 + z1)/2, K.root, 0.01);
    B(0.05, 0.05, z1 - z0, m.fenceM, gx, SY + 0.2, (z0 + z1)/2, K.root, 0.01);
    for(let k = 1; k < 7; k++) B(0.012, 1.85, 0.012, m.fenceM, gx, SY + 1.12, z0 + (z1 - z0)*k/7, K.root, 0.003);
    rod([gx, SY + 0.2, z0], [gx, SY + 2.05, z1], 0.02, m.fenceM, 4);
    [z0 + 0.3, z1 - 0.3].forEach(z => { const w = add(cyl(0.1, 0.1, 0.06, 8), dark, gx, SY + 0.1, z); w.rotation.z = Math.PI/2; });
  }
  // jersey barriers lining the approach
  [[12.0, -6.9], [13.2, -6.9], [12.0, 0.4], [13.2, 0.4]].forEach(([x, z]) => {
    frustum([[x - 0.55, z - 0.3], [x + 0.55, z - 0.3], [x + 0.55, z + 0.3], [x - 0.55, z + 0.3]],
            [[x - 0.55, z - 0.1], [x + 0.55, z - 0.1], [x + 0.55, z + 0.1], [x - 0.55, z + 0.1]], SY, SY + 0.8, m.conc);
  });
  // gate signs on posts (blank panels)
  [[15.0, -7.2], [15.0, 0.7]].forEach(([x, z]) => {
    [-0.6, 0.6].forEach(dz => C(0.04, 1.8, m.fenceM, x, SY + 0.95, z + dz, 6));
    B(0.06, 0.9, 1.5, m.white, x, SY + 1.5, z, K.root, 0.01);
    B(0.07, 0.25, 1.4, M(0xb0281c), x, SY + 1.8, z, K.root, 0.005);
  });

  // shore power substation (transformer) inside its own fenced pad
  {
    const x0 = 11.8, x1 = 13.9, z0 = -9.8, z1 = -7.3, cx = (x0 + x1)/2, cz = (z0 + z1)/2;
    B(x1 - x0, 0.2, z1 - z0, m.concD, cx, SY + 0.1, cz, K.root, 0.02);
    B(1.4, 1.5, 1.2, M(0x5f7a5a), cx, SY + 0.95, cz, K.root, 0.04);
    for(let k = 0; k < 6; k++) B(0.06, 1.2, 0.2, M(0x546d50), cx - 0.6 + k*0.24, SY + 0.95, cz + 0.68, K.root, 0.01);
    for(let k = 0; k < 3; k++) C(0.07, 0.4, M(0xb8b8b0), cx - 0.4 + k*0.4, SY + 1.9, cz - 0.3, 8);
    B(0.4, 0.25, 0.02, m.yellow, cx, SY + 1.1, cz - 0.61, K.root, 0.005);
    // small fence around it
    [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x1 - 0.1, z1 - 0.1], [x0 + 0.1, z1 - 0.1]].forEach(([x, z]) => C(0.04, 1.8, m.fenceM, x, SY + 1.1, z, 6));
    for(const yy of [0.6, 1.2, 1.95]){
      B(x1 - x0 - 0.2, 0.025, 0.025, m.fenceM, cx, SY + yy, z1 - 0.1, K.root, 0.005);
      B(0.025, 0.025, z1 - z0 - 0.2, m.fenceM, x0 + 0.1, SY + yy, cz, K.root, 0.005);
      B(0.025, 0.025, z1 - z0 - 0.2, m.fenceM, x1 - 0.1, SY + yy, cz, K.root, 0.005);
    }
    // conduit to the pier
    B(0.3, 0.06, 1.0, M(0x777), cx - 0.6, SY + 0.03, z1 + 0.4, K.root, 0.01);
  }

  // shore parking with painted lines and parked cars
  for(const z of [1.3, 5.55, 9.8]) B(2.2, 0.012, 0.1, m.white, 12.6, SY + 0.006, z, K.root, 0.004);
  B(0.1, 0.012, 8.5, m.white, 13.7, SY + 0.006, 5.55, K.root, 0.004);
  function car(x, z, col){
    const y = SY;
    B(4.4, 0.6, 1.8, col, x, y + 0.6, z, K.root, 0.08);
    B(2.3, 0.55, 1.6, col, x - 0.2, y + 1.15, z, K.root, 0.1);
    B(2.2, 0.45, 1.62, glass, x - 0.2, y + 1.15, z, K.root, 0.05);
    [-1.4, 1.4].forEach(dx => [-1, 1].forEach(s => { const w = add(cyl(0.33, 0.33, 0.24, 12), rubber, x + dx, y + 0.33, z + s*0.8); w.rotation.x = Math.PI/2; }));
    [-0.6, 0.6].forEach(dz => { B(0.04, 0.12, 0.3, lamp, x + 2.21, y + 0.72, z + dz, K.root, 0.01); B(0.04, 0.12, 0.3, M(0xb02018), x - 2.21, y + 0.72, z + dz, K.root, 0.01); });
  }
  // cars parked nose-in toward the water (along x would not fit; park along z)
  {
    const y = SY;
    [[12.6, 3.42, M(0x2c3e5a)], [12.6, 7.68, M(0x6e1f1f)]].forEach(([x, z, col]) => {
      const g = group(x, 0, z);
      g.rotation.y = Math.PI/2;
      const gs = K.__h;
      add(box(4.2, 0.6, 1.8, 0.08), col, 0, y + 0.62, 0, g);
      add(box(2.2, 0.55, 1.6, 0.1), col, -0.2, y + 1.18, 0, g);
      add(box(2.1, 0.45, 1.62, 0.05), glass, -0.2, y + 1.18, 0, g);
      [-1.35, 1.35].forEach(dx => [-1, 1].forEach(s => { const w = add(cyl(0.32, 0.32, 0.24, 12), rubber, dx, y + 0.32, s*0.8, g); w.rotation.x = Math.PI/2; }));
      [-0.6, 0.6].forEach(dz => { add(box(0.04, 0.12, 0.3, 0.01), lamp, 2.11, y + 0.72, dz, g); add(box(0.04, 0.12, 0.3, 0.01), M(0xb02018), -2.11, y + 0.72, dz, g); });
    });
  }
  // wheel stops and a guardrail along the seawall edge
  [3.42, 7.68].forEach(z => B(0.2, 0.12, 1.6, m.concD, SX + 0.95, SY + 0.06, z, K.root, 0.02).rotation.y = Math.PI/2);
  function guardrail(z0, z1){
    for(let z = z0; z <= z1 + 0.01; z += 1.5){ B(0.12, 0.9, 0.12, steel, SX + 0.35, SY + 0.45, z, K.root, 0.01); }
    B(0.06, 0.3, z1 - z0, M(0xa5a9aa), SX + 0.43, SY + 0.7, (z0 + z1)/2, K.root, 0.01);
  }
  guardrail(1.6, 9.7);
  guardrail(-9.7, -8.6);
  // flagpole with a plain team banner by the gate
  C(0.07, 8.0, M(0xc8c8c8), 13.4, SY + 4.0, 9.3, 8);
  add(new THREE.SphereGeometry(0.1, 8, 6), m.yellow, 13.4, SY + 8.05, 9.3);
  B(0.03, 0.9, 1.5, team, 13.4, SY + 7.4, 8.55, K.root, 0.005);
  B(0.8, 0.2, 0.8, m.concD, 13.4, SY + 0.1, 9.3, K.root, 0.02);
  // utility pole on the sidewalk with a transformer can
  C(0.15, 9.0, M(0x6b5a44), 15.55, SY + 0.12 + 4.5, 5.5, 8);
  B(0.1, 0.1, 1.8, M(0x6b5a44), 15.55, SY + 8.4, 5.5, K.root, 0.01);
  [-0.8, 0, 0.8].forEach(dz => C(0.03, 0.15, white(), 15.55, SY + 8.52, 5.5 + dz, 6));
  C(0.25, 0.7, M(0x8a8f8f), 15.32, SY + 7.2, 5.5, 10);
  B(0.15, 0.1, 0.1, steel, 15.45, SY + 7.2, 5.5, K.root, 0.01);
  // bench and bin by the booth
  B(0.4, 0.06, 1.4, m.wood, 15.6, SY + 0.57, -8.5, K.root, 0.01);
  B(0.06, 0.4, 1.4, m.wood, 15.82, SY + 0.85, -8.5, K.root, 0.01);
  [-0.55, 0.55].forEach(dz => { B(0.4, 0.45, 0.06, dark, 15.6, SY + 0.35, -8.5 + dz, K.root, 0.01); B(0.06, 0.5, 0.06, dark, 15.82, SY + 0.8, -8.5 + dz, K.root, 0.01); });
  C(0.25, 0.9, M(0x3a4a3a), 15.55, SY + 0.57, -9.4, 10);
  __navalDockDetail(K);
}

// extra visible detail: deck fittings, ship outfit, pier faces, water craft, props
function __navalDockDetail(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const {DK, PX0, PX1, PZ0, PZ1, SX, SZC, SD} = K.__dims;
  const {B, C, rod, beam, bollard} = K.__h;
  const m = K.__m, team = mats.team, steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const sz = z => SZC + z;
  const slope = (3.3 - 2.5) / (SD - 0.04), tilt = Math.atan(slope), halfAt = y => 2.5 + slope * (y - 0.04);
  const orange = M(0xe2601e), haze = m.haze, hazeD = m.hazeD;
  const WT = 0.12;

  // ---------- pier: outboard face fenders, ladders, life rings ----------
  for(let x = PX0 + 1.6; x < PX1 - 0.5; x += 2.2){
    B(0.35, 0.5, 0.25, rubber, x, DK - 0.45, PZ0 - 0.12, K.root, 0.04);
    B(0.25, 0.25, 0.08, steel, x, DK - 0.45, PZ0 - 0.02, K.root, 0.01);
  }
  [-12.6, -4.0, 5.6].forEach(x => {
    [-0.22, 0.22].forEach(dx => {
      B(0.05, DK - WT + 0.2, 0.05, m.yellow, x + dx, WT + (DK - WT + 0.2)/2 - 0.05, PZ0 - 0.12, K.root, 0.01);
      B(0.05, 0.05, 0.14, m.yellow, x + dx, DK + 0.08, PZ0 - 0.06, K.root, 0.01);
    });
    for(let y = WT + 0.3; y < DK; y += 0.3) B(0.44, 0.03, 0.03, m.yellow, x, y, PZ0 - 0.12, K.root, 0.005);
    // grab-handle hoops at the top
    [-0.22, 0.22].forEach(dx => rod([x + dx, DK + 0.12, PZ0 - 0.1], [x + dx, DK + 0.9, PZ0 + 0.1], 0.02, m.yellow, 4));
  });
  [-8.0, -1.5, 9.5].forEach(x => {
    C(0.04, 1.4, m.white, x, DK + 0.7, PZ0 + 0.3, 6);
    B(0.5, 0.6, 0.12, M(0xc23a20), x, DK + 1.05, PZ0 + 0.36, K.root, 0.02);
    const lr = add(new THREE.TorusGeometry(0.22, 0.06, 6, 12), orange, x, DK + 1.05, PZ0 + 0.45);
  });
  // utility pipes hung under the deck, between the pile caps
  [-6.8, -2.4].forEach((z, i) => {
    C(0.12 + i*0.04, PL(), i ? M(0x6d7c86) : M(0x8a6a4a), (PX0 + PX1)/2, DK - 0.98, z, 8).rotation.z = Math.PI/2;
  });
  function PL(){ return PX1 - PX0 - 0.6; }
  for(let x = PX0 + 1.6; x < PX1 - 0.5; x += 2.2) [-6.8, -2.4].forEach(z => B(0.08, 0.3, 0.4, steel, x, DK - 0.85, z, K.root, 0.01));

  // ---------- pier deck fittings ----------
  // pad-eyes (tie-down rings) in rows
  for(let x = PX0 + 1.0; x < 1.5; x += 2.0) for(const z of [-7.5, -1.0]){
    if(x > -15.4 && x < -2.6 && z === -7.5) continue;     // under containers
    B(0.2, 0.04, 0.2, steel, x, DK + 0.02, z, K.root, 0.01);
    const r = add(new THREE.TorusGeometry(0.08, 0.02, 4, 8), dark, x, DK + 0.1, z); r.rotation.y = Math.PI/2;
  }
  // utility trench covers along the lane
  for(let x = -4.2; x < 10.6; x += 1.5){
    B(1.4, 0.03, 0.6, M(0x5e6062), x, DK + 0.015, -3.0, K.root, 0.005);
    B(0.3, 0.035, 0.05, dark, x, DK + 0.02, -3.0, K.root, 0.004);
  }
  // manhole covers
  [[-8.0, -1.8], [-1.6, -2.0], [1.8, -6.0], [-13.5, -3.0]].forEach(([x, z]) => C(0.35, 0.03, M(0x4a4c4e), x, DK + 0.015, z, 14));
  // traffic cones and wheel chocks
  [[-3.6, -4.5], [-3.6, -3.4], [1.9, -4.0], [10.6, -1.0], [-14.6, -1.6]].forEach(([x, z]) => {
    B(0.38, 0.04, 0.38, orange, x, DK + 0.02, z, K.root, 0.005);
    add(cyl(0.04, 0.15, 0.6, 10), orange, x, DK + 0.34, z);
    C(0.115, 0.1, m.white, x, DK + 0.38, z, 10);
  });
  // oil drums and a spill-kit locker next to the pallets
  [[2.0, -5.0], [2.0, -5.6], [2.0, -6.2], [1.4, -5.3]].forEach(([x, z], i) => {
    C(0.29, 0.88, i % 2 ? M(0x2e4a6a) : M(0x4a5a2a), x, DK + 0.44, z, 12);
    C(0.3, 0.04, dark, x, DK + 0.3, z, 12); C(0.3, 0.04, dark, x, DK + 0.6, z, 12);
    C(0.05, 0.03, dark, x + 0.12, DK + 0.895, z, 6);
  });
  B(0.9, 0.9, 0.6, m.yellow, -2.9, DK + 0.45, -7.6, K.root, 0.04);
  B(0.92, 0.06, 0.62, dark, -2.9, DK + 0.88, -7.6, K.root, 0.01);
  // hose reel stations at the berth
  [-9.2, 1.9].forEach(x => {
    B(0.7, 0.08, 0.5, steel, x, DK + 0.04, 0.05, K.root, 0.01);
    [-0.3, 0.3].forEach(dx => B(0.06, 0.8, 0.06, M(0xc23a20), x + dx, DK + 0.45, 0.05, K.root, 0.01));
    const rl = add(cyl(0.32, 0.32, 0.45, 12), M(0xc23a20), x, DK + 0.75, 0.05); rl.rotation.z = Math.PI/2;
    const hz = add(cyl(0.26, 0.26, 0.4, 12), M(0xb8b090), x, DK + 0.75, 0.05); hz.rotation.z = Math.PI/2;
  });
  // extra container on the cream box and a lashing bar rack
  (function container(x, y, z, mat, len = 6.06){
    const w = 2.36, h = 2.55;
    B(len, h, w, mat, x, y + h/2, z, K.root, 0.04);
    for(let k = -len/2 + 0.35; k < len/2 - 0.3; k += 0.36){
      B(0.12, h - 0.3, 0.04, mat, x + k, y + h/2, z + w/2 + 0.01, K.root, 0.01);
      B(0.12, h - 0.3, 0.04, mat, x + k, y + h/2, z - w/2 - 0.01, K.root, 0.01);
    }
    for(let k = -w/2 + 0.3; k < w/2 - 0.2; k += 0.36) B(0.04, h - 0.3, 0.12, mat, x - len/2 - 0.01, y + h/2, z + k, K.root, 0.01);
    for(const dx of [-1, 1]) for(const dz of [-1, 1]) for(const yy of [y + 0.08, y + h - 0.08]) B(0.18, 0.16, 0.18, dark, x + dx*(len/2 - 0.08), yy, z + dz*(w/2 - 0.08), K.root, 0.01);
    for(const dz of [-0.75, -0.3, 0.3, 0.75]) B(0.05, h - 0.25, 0.05, steel, x + len/2 + 0.02, y + h/2, z + dz, K.root, 0.01);
    for(const dz of [-0.55, 0.55]) for(const yy of [0.6, 1.95]) B(0.06, 0.12, 0.2, dark, x + len/2 + 0.04, y + yy, z + dz, K.root, 0.01);
  })(-5.85, DK + 2.55, -6.9, m.cont3);
  // end ribs on the lower containers' seaward ends
  [[-12.0, DK, m.cont2], [-12.0, DK + 2.55, m.cont1], [-5.85, DK, m.cont4]].forEach(([x, y, mat]) => {
    for(let k = -0.88; k < 0.98; k += 0.36) B(0.04, 2.25, 0.12, mat, x - 3.04, y + 1.275, -6.9 + k, K.root, 0.01);
    for(const dz of [-0.55, 0.55]) for(const yy of [0.6, 1.95]) B(0.06, 0.12, 0.2, dark, x + 3.07, y + yy, -6.9 + dz, K.root, 0.01);
  });

  // ---------- crane extra detail ----------
  {
    const CX = -11.0, RZ0 = -5.4, RZ1 = -0.2;
    // horizontal stiffener bands on each leg
    [-1, 1].forEach(sx => [RZ0, RZ1].forEach(z => {
      for(let t = 0.2; t < 0.95; t += 0.2){
        const x = CX + sx*(2.1 - 0.75*t), y = DK + 0.95 + t*(5.35);
        B(0.62, 0.08, 0.62, m.crane, x, y, z, K.root, 0.01);
      }
      // bolted leg foot flange
      B(0.75, 0.1, 0.7, steel, CX + sx*2.1, DK + 0.95, z, K.root, 0.01);
      // motor box on each bogie
      B(0.4, 0.35, 0.3, m.trim, CX + sx*2.1, DK + 0.62, z + (z > -3 ? 0.42 : -0.42), K.root, 0.02);
    }));
    // house roof rails
    const HY = DK + 6.3 + 0.8 + 0.08 + 0.52;
    for(let z = -4.4; z <= -0.6; z += 0.95) [-1.45, 1.45].forEach(dx => C(0.02, 0.8, m.yellow, CX + dx, HY + 2.92, CZ(z), 4));
    function CZ(z){ return z - 0.0; }
    [-1.45, 1.45].forEach(dx => rod([CX + dx, HY + 3.3, -4.4], [CX + dx, HY + 3.3, -0.6], 0.02, m.yellow, 4));
    // stair from the portal walkway to the house door
    for(let i = 0; i < 6; i++) B(0.6, 0.04, 0.22, steel, CX + 1.9, DK + 7.2 + i*0.17, -3.2 + i*0.2, K.root, 0.01);
    rod([CX + 2.2, DK + 7.2, -3.3], [CX + 2.2, DK + 8.1, -2.1], 0.04, steel, 4);
    rod([CX + 1.6, DK + 7.2, -3.3], [CX + 1.6, DK + 8.1, -2.1], 0.04, steel, 4);
    // floodlights under the portal
    [RZ0, RZ1].forEach(z => { B(0.3, 0.22, 0.3, dark, CX, DK + 6.3 + 0.1, z, K.root, 0.02); B(0.24, 0.03, 0.24, lamp, CX, DK + 6.3 - 0.02, z, K.root, 0.005); });
  }

  // ---------- ship outfit ----------
  // hull seam lines and draft marks
  [-1, 1].forEach(s => {
    for(let i = 0; i < 6; i++){
      const x = -7.0 + i*2.8;
      for(const y of [0.95, 2.4]){
        const sl = B(2.6, 0.03, 0.02, hazeD, x, y, sz(s*(halfAt(y) + 0.012)), K.root, 0.005); sl.rotation.x = s*tilt;
      }
    }
    for(let k = 0; k < 5; k++){
      for(const x of [-13.6, 9.6]){
        const dm = B(0.06, 0.1, 0.02, m.white, x, 0.3 + k*0.35, 0, K.root, 0.005);
        const hw = x < 0 ? 0.6 + 0.284*(0.3 + k*0.35 - 0.04) : halfAt(0.3 + k*0.35) - 0.1;
        dm.position.z = sz(s*(hw + 0.015));
        dm.rotation.y = x < 0 ? s*0.6 : 0;
        dm.rotateX(x < 0 ? 0 : s*tilt);
      }
    }
    // freeing ports / scuppers along the deck edge
    for(let x = -6.5; x < 9.3; x += 1.6){
      const sc = B(0.3, 0.12, 0.03, dark, x, SD - 0.32, sz(s*(halfAt(SD - 0.32) + 0.015)), K.root, 0.005); sc.rotation.x = s*tilt;
    }
    // mushroom vents and deck lockers on the main deck
    for(const x of [-6.8, 4.0, 6.0, 8.0]){
      const vz = sz(s*2.75);
      C(0.07, 0.4, haze, x, SD + 0.2, vz, 8);
      add(cyl(0.12, 0.16, 0.08, 10), haze, x, SD + 0.44, vz);
    }
    for(let i = 0; i < 3; i++) B(0.7, 0.6, 0.4, hazeD, -2.0 + i*1.6, SD + 0.3, sz(s*2.75), K.root, 0.03);
    // vertical ladder main deck -> 01 level at the deckhouse aft corners
    const lx = 3.42;
    [-0.2, 0.2].forEach(dz => B(0.04, 2.3, 0.04, steel, lx + 0.06, SD + 1.15, sz(s*1.9 + dz), K.root, 0.005));
    for(let y = SD + 0.3; y < 5.0; y += 0.3) B(0.04, 0.03, 0.4, steel, lx + 0.06, y, sz(s*1.9), K.root, 0.005);
    // whip antennas with bases on the 01-level edge
    for(const x of [-1.6, 2.6]){
      B(0.2, 0.15, 0.2, hazeD, x, 5.08, sz(s*2.15), K.root, 0.02);
      C(0.02, 3.2, m.white, x, 6.75, sz(s*2.15), 4);
    }
    // bridge roof (02) rails
    for(let x = -5.6; x <= -2.4; x += 0.8) C(0.02, 0.8, steel, x, 7.2, sz(s*1.9), 4);
    rod([-5.6, 7.58, sz(s*1.9)], [-2.4, 7.58, sz(s*1.9)], 0.02, steel, 4);
    // funnel louvres
    for(let k = 0; k < 5; k++){
      const lv = B(0.25, 0.04, 0.04, dark, 1.0 + k*0.3, 6.6, sz(s*0.83), K.root, 0.005);
      B(0.25, 0.04, 0.04, dark, 1.0 + k*0.3, 6.45, sz(s*0.85), K.root, 0.005);
    }
    // deck-edge chocks
    for(const x of [-10.5, -5.0, 2.0, 7.0]) {
      const hw = x < -8.2 ? 2.5 + (x + 12.2)/4*0.8 : 3.3;
      B(0.4, 0.18, 0.18, dark, x, SD + 0.12, sz(s*(hw - 0.2)), K.root, 0.02);
    }
    // bridge window frames (side)
    for(let i = 0; i < 5; i++) B(0.06, 0.55, 0.06, m.trim, -5.69 + i*0.78, 6.2, sz(s*2.05), K.root, 0.005);
    B(3.2, 0.06, 0.06, m.trim, -4.13, 6.48, sz(s*2.05), K.root, 0.005);
    // door handles / dogs on the 01-level doors
    for(let i = 0; i < 3; i++) B(0.06, 0.2, 0.05, steel, -4.55 + i*3.2, SD + 0.8, sz(s*2.5), K.root, 0.005);
    // fire station boxes
    B(0.4, 0.5, 0.15, M(0xc23a20), -0.8, SD + 0.9, sz(s*2.52), K.root, 0.02);
  });
  // front window frames on the raked bridge front
  for(let i = 0; i <= 6; i++){
    const w = add(box(0.07, 0.66, 0.06, 0.01), m.trim, -6.06, 6.15, sz(-1.86 + i*0.62)); w.rotation.z = -0.38;
  }
  // radar platform rails and ladder up the mast
  {
    const MX = -3.4;
    rod([MX - 0.4, 9.42, sz(-0.4)], [MX + 0.4, 9.42, sz(-0.4)], 0.015, steel, 4);
    rod([MX - 0.4, 9.42, sz(0.4)], [MX + 0.4, 9.42, sz(0.4)], 0.015, steel, 4);
    rod([MX + 0.4, 9.42, sz(-0.4)], [MX + 0.4, 9.42, sz(0.4)], 0.015, steel, 4);
    for(let t = 0.1; t < 0.95; t += 0.12){ const y = 6.8 + t*3.4; B(0.04, 0.03, 0.3, steel, MX + 0.6 - 0.6*t + 0.08, y, sz(0), K.root, 0.005); }
    // ESM / EW pods on the yardarm and a crow's-nest camera
    [-1.1, 1.1].forEach(z => { C(0.1, 0.25, m.white, MX, 10.45, sz(z), 8); });
    B(0.25, 0.2, 0.3, dark, MX + 0.12, 12.4, sz(0), K.root, 0.02);
    // signal halyards
    rod([MX, 10.62, sz(-1.5)], [-2.3, 6.85, sz(-1.5)], 0.008, dark, 3);
    rod([MX, 10.62, sz(1.5)], [-2.3, 6.85, sz(1.5)], 0.008, dark, 3);
  }
  // gun mount detail: sight, hatch, shell chute
  B(0.3, 0.2, 0.3, dark, -9.6, SD + 1.45, sz(0.35), K.root, 0.02);
  B(0.5, 0.04, 0.5, hazeD, -9.8, SD + 1.37, sz(-0.3), K.root, 0.01);
  B(0.3, 0.35, 0.2, hazeD, -9.4, SD + 0.48, sz(0.95), K.root, 0.02);
  // aft deck: towing bitts, capstan, ensign light
  C(0.25, 0.4, dark, 7.8, SD + 0.2, sz(0), 12);
  C(0.3, 0.06, dark, 7.8, SD + 0.43, sz(0), 12);
  // 01 deck: ready-service lockers and a CIWS-style electro-optic director
  B(0.8, 0.5, 0.5, hazeD, 0.2, 5.27, sz(0), K.root, 0.03);
  C(0.12, 0.6, hazeD, -1.6, 5.3, sz(0), 8);
  add(new THREE.SphereGeometry(0.28, 10, 8), hazeD, -1.6, 5.75, sz(0));
  B(0.2, 0.18, 0.3, glass, -1.85, 5.78, sz(0), K.root, 0.02);

  // ---------- water: floating oil boom and a harbour security boat ----------
  // containment boom running from the ship's stern to the shore
  {
    const pts = [[9.9, SZC + 2.6], [10.5, SZC + 3.6], [10.8, SZC + 4.4]];
    for(let i = 0; i < 5; i++){
      const z = SZC - 2.2 + i*1.25;
      const f = add(cyl(0.18, 0.18, 1.1, 8), m.yellow, 10.45, WT + 0.08, z); f.rotation.x = Math.PI/2;
      C(0.2, 0.12, orange, 10.45, WT + 0.1, z - 0.6, 8).rotation.x = Math.PI/2;
    }
    // ends tied to the shore wall and the ship's transom
    rod([10.45, WT + 0.08, SZC - 2.75], [9.86, 0.6, SZC - 2.6], 0.025, dark, 4);
    rod([10.45, WT + 0.08, SZC + 4.05], [10.95, 1.0, SZC + 4.4], 0.025, dark, 4);
  }
  // harbour security RHIB tied alongside the pier's outboard face, at the boarding ladder
  {
    const rx = -10.6, rz = PZ0 - 0.95, ry = WT;
    const tube = [[rx - 2.6, rz - 0.8], [rx + 2.0, rz - 0.8], [rx + 2.9, rz], [rx + 2.0, rz + 0.8], [rx - 2.6, rz + 0.8]];
    frustum(tube.map(([x, z]) => [x + (x > rx ? -0.1 : 0.05), rz + (z - rz)*0.8]), tube, ry - 0.06, ry + 0.45, M(0x2f3436));
    B(4.4, 0.06, 1.25, M(0x505456), rx, ry + 0.45, rz, K.root, 0.01);
    B(1.0, 0.9, 0.9, M(0x55595a), rx - 0.2, ry + 0.9, rz, K.root, 0.04);         // console
    B(0.05, 0.4, 0.8, glass, rx + 0.32, ry + 1.25, rz, K.root, 0.01);
    // radar arch
    [-0.5, 0.5].forEach(dz => rod([rx - 1.3, ry + 0.48, rz + dz], [rx - 1.1, ry + 2.0, rz + dz*0.8], 0.04, steel, 5));
    B(0.2, 0.06, 0.9, steel, rx - 1.1, ry + 2.0, rz, K.root, 0.01);
    B(0.5, 0.12, 0.5, m.white, rx - 1.1, ry + 2.1, rz, K.root, 0.03);
    C(0.06, 0.12, M(0x2050d0), rx - 0.95, ry + 2.22, rz + 0.25, 6);
    // twin outboards
    [-0.33, 0.33].forEach(dz => { B(0.35, 0.8, 0.3, dark, rx - 2.75, ry + 0.55, rz + dz, K.root, 0.03); B(0.12, 0.5, 0.1, dark, rx - 2.75, ry + 0.05, rz + dz, K.root, 0.01); });
    // team-colour band on the tubes and a gun pedestal at the bow
    [-1, 1].forEach(s => B(2.2, 0.12, 0.02, team, rx + 0.4, ry + 0.3, rz + s*0.81, K.root, 0.005));
    C(0.05, 0.6, steel, rx + 1.9, ry + 0.75, rz, 6);
    const mg = add(cyl(0.03, 0.04, 0.8, 6), dark, rx + 2.2, ry + 1.05, rz); mg.rotation.z = Math.PI/2;
    // bow and stern lines up to the pier cleats
    rod([rx + 2.3, ry + 0.45, rz + 0.3], [-5.0, DK + 0.24, PZ0 + 0.5], 0.02, m.rope, 4);
    rod([rx - 2.4, ry + 0.45, rz + 0.5], [-13.0, DK + 0.24, PZ0 + 0.5], 0.02, m.rope, 4);
  }

  // ---------- building extras ----------
  {
    const BX0 = 2.6, BX1 = 10.2, BZ0 = -7.9, BZ1 = -3.4;
    // dumpster on the outboard side
    const dx = 10.6, dz = -6.0;
    frustum([[dx - 0.55, dz - 0.9], [dx + 0.5, dz - 0.9], [dx + 0.5, dz + 0.9], [dx - 0.55, dz + 0.9]],
            [[dx - 0.6, dz - 0.95], [dx + 0.5, dz - 0.95], [dx + 0.5, dz + 0.95], [dx - 0.6, dz + 0.95]], DK + 0.15, DK + 1.2, M(0x2e5a3a));
    B(1.15, 0.06, 1.95, M(0x1e2a22), dx - 0.05, DK + 1.24, dz, K.root, 0.01);
    for(const z of [dz - 0.7, dz + 0.7]) for(const x of [dx - 0.4, dx + 0.35]) C(0.07, 0.15, rubber, x, DK + 0.075, z, 8).rotation.x = Math.PI/2;
    // security cameras on the building corners
    [[BX0 - 0.1, BZ1 + 0.1], [BX1 + 0.1, BZ1 + 0.1], [BX1 + 0.1, BZ0 - 0.1]].forEach(([x, z]) => {
      B(0.1, 0.3, 0.1, m.trim, x, DK + 6.0, z, K.root, 0.01);
      const cam = B(0.35, 0.15, 0.15, m.white, x + (x > 5 ? 0.15 : -0.15), DK + 5.85, z, K.root, 0.02);
    });
    // electrical conduit and meter boxes on the -x end
    B(0.5, 0.7, 0.2, M(0x9aa0a2), BX1 + 0.12, DK + 1.6, BZ1 - 0.8, K.root, 0.02);
    B(0.5, 0.7, 0.2, M(0x9aa0a2), BX1 + 0.12, DK + 1.6, BZ1 - 1.5, K.root, 0.02);
    [BZ1 - 0.8, BZ1 - 1.5].forEach(z => C(0.04, 1.25, steel, BX1 + 0.1, DK + 0.62, z, 6));
    // exit signs over the doors
    B(0.35, 0.15, 0.06, M(0xc02818), 3.47, DK + 2.7, BZ1 + 0.06, K.root, 0.005);
    B(0.35, 0.15, 0.06, M(0xc02818), 9.4, DK + 2.7, BZ0 - 0.06, K.root, 0.005);
    // bike rack and planters by the door
    for(let i = 0; i < 4; i++){ const h = add(new THREE.TorusGeometry(0.3, 0.03, 4, 10, Math.PI), steel, 4.6 + i*0.35, DK, BZ1 + 1.2); h.rotation.y = Math.PI/2; }
    B(1.4, 0.06, 0.1, steel, 5.12, DK + 0.03, BZ1 + 1.2, K.root, 0.005);
  }

  // ---------- shore extras: planters, shrubs, street lights, crosswalk ----------
  {
    const SY = DK + 0.04;
    const bush = M(0x3f6a34), bush2 = M(0x4c7a3c);
    [[15.55, -6.0], [15.55, -0.6], [15.55, 2.5], [15.55, 8.0]].forEach(([x, z], i) => {
      B(0.7, 0.45, 0.7, m.concD, x, SY + 0.35, z, K.root, 0.03);
      add(new THREE.SphereGeometry(0.38, 8, 6), i % 2 ? bush : bush2, x, SY + 0.85, z);
      add(new THREE.SphereGeometry(0.25, 8, 6), bush, x + 0.12, SY + 1.1, z + 0.1);
    });
    // street lights on the sidewalk
    [-4.5, 3.5].forEach(z => {
      C(0.08, 6.0, M(0x7a7f82), 15.75, SY + 3.12, z, 8);
      beam([15.75, SY + 6.0, z], [14.6, SY + 6.3, z], 0.08, 0.08, M(0x7a7f82));
      B(0.6, 0.12, 0.3, M(0x55595c), 14.5, SY + 6.25, z, K.root, 0.02);
      B(0.5, 0.03, 0.22, lamp, 14.5, SY + 6.18, z, K.root, 0.005);
      B(0.35, 0.3, 0.35, m.concD, 15.75, SY + 0.27, z, K.root, 0.02);
    });
    // crosswalk stripes across the gate lanes
    for(let z = -6.2; z < -0.1; z += 0.6) if(Math.abs(z + 3.25) > 0.8) B(0.9, 0.012, 0.35, m.white, 14.85, SY + 0.006, z, K.root, 0.004);
    // seawall sheet-pile ribs on the lot's side faces of the shore block
    for(const zf of [-9.97, 9.97]) for(let x = SX + 0.3; x < 16; x += 0.6) B(0.3, DK - 0.4, 0.06, m.concW, x, (DK - 0.4)/2 + 0.2, zf, K.root, 0.02);
    // pier-head approach slab joint and drain grates
    [[12.0, -3.25], [13.0, 4.5]].forEach(([x, z]) => { B(0.6, 0.02, 0.4, dark, x, SY + 0.01, z, K.root, 0.004); for(let k = 0; k < 4; k++) B(0.04, 0.025, 0.38, steel, x - 0.22 + k*0.15, SY + 0.012, z, K.root, 0.003); });
  }  __navalDockDetail2(K);
}

// second detail pass
function __navalDockDetail2(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const {DK, PX0, PX1, PZ0, PZ1, SX, SZC, SD} = K.__dims;
  const {B, C, rod, beam, bollard} = K.__h;
  const m = K.__m, team = mats.team, steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const sz = z => SZC + z, WT = 0.12, SY = DK + 0.04;
  const orange = M(0xe2601e);

  // pile jackets (white HDPE wraps) on every piling
  const pileXs = []; for(let x = PX0 + 0.5; x < PX1 - 0.3; x += 2.2) pileXs.push(x);
  pileXs.forEach(x => [-7.8, -5.65, -3.5, -1.35, 0.65].forEach(z => B(0.47, 0.5, 0.47, M(0xd8d6cc), x, 1.0, z, K.root, 0.02)));
  // chains holding each rubber D-fender
  for(let i = 0; i < pileXs.length; i++){
    const x = pileXs[i] + 1.1; if(x > PX1 - 0.3) break;
    [-0.15, 0.15].forEach(dx => rod([x + dx, DK - 0.27, PZ1 + 0.55], [x + dx, DK - 0.05, PZ1 + 0.05], 0.015, steel, 3));
  }
  // safety chain posts along the seaward end of the pier
  for(let z = PZ0 + 0.5; z < PZ1 - 0.3; z += 1.1){
    C(0.04, 0.9, m.yellow, PX0 + 0.12, DK + 0.65, z, 6);
    if(z + 1.1 < PZ1 - 0.3) rod([PX0 + 0.12, DK + 0.95, z], [PX0 + 0.12, DK + 0.95, z + 1.1], 0.015, dark, 3);
  }
  // berth marker plates beside the bollards, and line wraps on the used bollards
  [-14.6, -11.0, -7.4, -3.2, 0.6, 4.6, 8.6].forEach((x, i) => {
    B(0.35, 0.25, 0.04, m.white, x + 0.55, DK + 0.14, PZ1 - 0.25, K.root, 0.005).rotation.x = -0.5;
    B(0.08, 0.15, 0.08, steel, x + 0.55, DK + 0.075, PZ1 - 0.3, K.root, 0.005);
    if(i !== 1) add(new THREE.TorusGeometry(0.2, 0.04, 4, 10), m.rope, x, DK + 0.4, PZ1 - 0.5).rotation.x = Math.PI/2;
  });
  // container roof corrugation and twist-locks between stacked boxes
  [[-12.0, DK + 2.55*2, paint(0x77322a)], [-5.85, DK + 2.55*2, paint(0x5f6a33)]].forEach(([x, y, rm]) => {
    for(let k = -2.7; k < 2.8; k += 0.4) B(0.2, 0.03, 2.2, rm, x + k, y + 0.015, -6.9, K.root, 0.004);
  });
  [-12.0, -5.85].forEach(x => [-1, 1].forEach(dx => [-1, 1].forEach(dz => B(0.12, 0.08, 0.12, dark, x + dx*2.95, DK + 2.55, -6.9 + dz*1.1, K.root, 0.005))));
  // stack of empty pallets beside the building door
  for(let i = 0; i < 5; i++){
    const y = DK + i*0.15, x = 1.9, z = -3.9;
    for(const dz of [-0.45, 0, 0.45]) B(1.2, 0.08, 0.12, m.woodD, x, y + 0.04, z + dz, K.root, 0.01);
    for(let k = -0.45; k <= 0.46; k += 0.3) B(0.12, 0.05, 1.0, m.wood, x + k, y + 0.105, z, K.root, 0.005);
  }
  // shore-power cables laid along the deck from the cabinets to the ship side
  [[-6.2, -0.55], [9.2, -0.55]].forEach(([x, z]) => {
    [-0.2, 0.2].forEach(dx => {
      rod([x + dx, DK + 0.25, z + 0.38], [x + dx + 0.3, DK + 0.05, z + 0.9], 0.04, dark, 5);
      rod([x + dx + 0.3, DK + 0.05, z + 0.9], [x + dx + 0.5, DK - 0.1, PZ1 + 0.1], 0.04, dark, 5);
    });
  });
  // light-tower climbing ladders
  [[-15.3, -7.85], [1.4, -7.85], [10.6, -7.85], [-15.3, 0.45]].forEach(([x, z]) => {
    const lz = z + (z < 0 ? 0.2 : -0.2);
    [-0.15, 0.15].forEach(dx => B(0.03, 7.0, 0.03, steel, x + dx, DK + 1.0 + 3.5, lz, K.root, 0.005));
    for(let y = DK + 1.3; y < DK + 8.0; y += 0.6) B(0.3, 0.025, 0.025, steel, x, y, lz, K.root, 0.004);
    B(0.32, 0.04, 0.12, steel, x, DK + 1.0, z + (z < 0 ? 0.12 : -0.12), K.root, 0.005);
  });
  // crane boom side lattice
  {
    const CX = -11.0, piv = [CX, DK + 7.2 + 0.52 + 0.9, -2.8 + 1.3], tip = [CX, 16.6, SZC];
    const lerp = t => [piv[0], piv[1] + (tip[1] - piv[1])*t, piv[2] + (tip[2] - piv[2])*t];
    [-1, 1].forEach(s => {
      for(let i = 0; i < 9; i++){
        const t0 = (i + 0.5)/10, t1 = (i + 1.5)/10, a = lerp(t0), b = lerp(t1);
        const hw0 = 0.42 - 0.24*t0, hw1 = 0.42 - 0.24*t1;
        rod([CX + s*(hw0 + 0.1), a[1] - 0.22, a[2]], [CX + s*(hw1 + 0.1), b[1] + 0.22, b[2]], 0.03, m.crane, 4);
      }
    });
  }
  // gangway tower diagonal bracing
  {
    const gx = -0.9, gz = -0.15;
    [-0.6, 0.6].forEach(dz => { rod([gx - 0.7, DK + 0.1, gz + dz], [gx + 0.7, DK + 1.4, gz + dz], 0.03, m.yellow, 4); rod([gx - 0.7, DK + 1.4, gz + dz], [gx + 0.7, 5.0, gz + dz], 0.03, m.yellow, 4); });
    [-0.7, 0.7].forEach(dx => { rod([gx + dx, DK + 0.1, gz - 0.6], [gx + dx, DK + 1.4, gz + 0.6], 0.03, m.yellow, 4); rod([gx + dx, DK + 1.4, gz - 0.6], [gx + dx, 5.0, gz + 0.6], 0.03, m.yellow, 4); });
  }
  // truck extras: steps, mud flaps, fuel tank, exhaust, mirrors brackets
  {
    const tx = 6.6, tz = -1.95, y = DK;
    [-1, 1].forEach(s => {
      B(0.5, 0.06, 0.25, steel, tx + 2.0, y + 0.55, tz + s*1.1, K.root, 0.01);
      B(0.05, 0.4, 0.45, rubber, tx - 2.33, y + 0.38, tz + s*0.88, K.root, 0.01);
      B(0.05, 0.4, 0.45, rubber, tx + 0.96, y + 0.38, tz + s*0.88, K.root, 0.01);
    });
    const ft = add(cyl(0.22, 0.22, 0.8, 10), M(0x9a9a9a), tx + 0.3, y + 0.62, tz - 0.75); ft.rotation.z = Math.PI/2;
    C(0.05, 1.2, dark, tx + 0.75, y + 1.4, tz + 0.95, 6);
  }
  // pier building roof: walkway pads, drains, lightning rods, conduit
  {
    const BX0 = 2.6, BX1 = 10.2, BZ0 = -7.9, BZ1 = -3.4, ry = DK + 6.8 + 0.5;
    for(let i = 0; i < 5; i++) B(0.6, 0.03, 0.6, M(0x8b8f90), 5.8 + i*0.8, ry + 0.015, BZ1 - 0.6, K.root, 0.005);
    [[3.2, BZ0 + 0.4], [9.7, BZ0 + 0.4], [9.7, BZ1 - 0.4]].forEach(([x, z]) => C(0.12, 0.04, dark, x, ry + 0.02, z, 8));
    for(let x = BX0 + 0.3; x < BX1; x += 1.8) [BZ0 + 0.05, BZ1 - 0.05].forEach(z => C(0.015, 0.5, steel, x, ry + 0.3, z, 4));
    B(3.0, 0.08, 0.08, steel, 7.6, ry + 0.06, BZ0 + 1.3, K.root, 0.01);
    // end-wall ribs on the upper storey and window mullions
    for(const x of [BX0 - 0.03, BX1 + 0.03]){
      for(let z = BZ0 + 0.25; z < BZ1 - 0.1; z += 0.42){
        if((z > -5.65 + 0.9 - 0.85 && z < -5.65 + 0.9 + 0.85) || (z > -5.65 - 1.1 - 0.55 && z < -5.65 - 1.1 + 0.55)) continue;
        B(0.05, 3.0, 0.06, m.bldgD, x, DK + 3.6 + 1.6, z, K.root, 0.01);
      }
      [-5.65 + 0.9, -5.65 - 1.1].forEach(z => B(0.08, 1.2, 0.07, m.trim, x, DK + 3.6 + 1.55, z, K.root, 0.005));
    }
  }
  // guard booth extras: door, intercom and card-reader pedestals
  {
    const FX = 14.25, IZ = -3.25;
    B(0.05, 1.9, 0.6, M(0x52595e), FX + 1.0, SY + 1.22 + 0.05, IZ, K.root, 0.01);
    [[FX - 0.6, IZ - 1.0], [FX - 0.6, IZ + 1.0]].forEach(([x, z]) => {
      C(0.05, 1.1, steel, x, SY + 0.55, z, 6);
      B(0.25, 0.35, 0.18, M(0x3a3e40), x, SY + 1.25, z, K.root, 0.02);
      B(0.12, 0.1, 0.02, M(0x30a030), x, SY + 1.3, z + (z < IZ ? -0.1 : 0.1), K.root, 0.004);
    });
  }
  // warning signs on posts along the pier
  [[-2.4, -7.9], [10.6, -3.2], [-15.1, -3.0]].forEach(([x, z]) => {
    C(0.035, 1.6, steel, x, DK + 0.8, z, 6);
    B(0.04, 0.5, 0.7, m.white, x + 0.04, DK + 1.4, z, K.root, 0.005);
    B(0.045, 0.14, 0.62, M(0xb0281c), x + 0.04, DK + 1.55, z, K.root, 0.004);
  });
  // ship: extra life rafts, forward portholes, 01-deck front rails, transom plate, walkway lines
  [-1, 1].forEach(s => {
    for(let i = 0; i < 2; i++){
      const x = -5.4 + i*1.0;
      B(0.8, 0.1, 0.55, steel, x, 5.06, sz(s*2.05), K.root, 0.01);
      const lr = add(cyl(0.24, 0.24, 0.75, 10), m.white, x, 5.35, sz(s*2.05)); lr.rotation.z = Math.PI/2;
    }
    for(let i = 0; i < 3; i++){
      const x = -11.0 + i*1.0, hw = 2.5 + (x + 12.2)/4*0.8 - 0.35;
      const ph = add(cyl(0.09, 0.09, 0.05, 8), glass, x, 1.9, sz(s*(hw + 0.02)));
      ph.rotation.x = Math.PI/2; ph.rotation.y = s*0.2;
    }
    B(8.5, 0.012, 0.08, m.yellow, 0.0, SD + 0.045, sz(s*2.85), K.root, 0.003);
  });
  for(let z = -2.2; z <= 2.21; z += 0.55) C(0.02, 0.9, steel, -6.05, 5.45, sz(z), 4);
  rod([-6.05, 5.88, sz(-2.2)], [-6.05, 5.88, sz(2.2)], 0.02, steel, 4);
  B(0.04, 0.4, 1.8, m.white, 9.87, 2.1, sz(0), K.root, 0.005);
  C(0.06, 0.12, lamp, 9.6, SD + 2.25, sz(0), 6);
  // trees on the street strip
  [[15.35, 9.0], [15.35, -2.0]].forEach(([x, z]) => {
    B(0.9, 0.05, 0.9, dark, x, SY + 0.145, z, K.root, 0.005);
    C(0.1, 2.4, M(0x5a4632), x, SY + 1.32, z, 6);
    [[0, 3.0, 0, 0.6], [0.2, 2.6, 0.15, 0.42], [-0.2, 2.7, -0.15, 0.42], [0.0, 3.45, -0.05, 0.4]].forEach(([dx, y, dz, r]) => add(new THREE.SphereGeometry(r, 8, 6), M(0x3f6a34), x + dx, SY + y, z + dz));
  });
  // utility pole: drop line to the guard booth and a ground wire
  rod([15.55, SY + 8.0, 5.5], [14.35, SY + 2.75, -3.25], 0.012, dark, 3);
  rod([15.55, SY + 8.4, 4.7], [15.55, SY + 8.4, -9.95], 0.012, dark, 3);
  rod([15.55, SY + 8.4, 6.3], [15.55, SY + 8.4, 9.95], 0.012, dark, 3);
  // people for scale: sailors in blue working uniform, pier hands in hard hats, a gate guard
  function person(x, y, z, rot, body, hat, pose = 0){
    const g = group(x, y, z); g.rotation.y = rot;
    [-0.1, 0.1].forEach(dz => add(box(0.15, 0.82, 0.16, 0.03), M(0x1f2a40), 0, 0.41, dz, g));
    [-0.1, 0.1].forEach(dz => add(box(0.24, 0.08, 0.14, 0.02), dark, 0.04, 0.04, dz, g));
    add(box(0.26, 0.62, 0.42, 0.05), body, 0, 1.12, 0, g);
    add(new THREE.SphereGeometry(0.11, 8, 6), M(0xc29a78), 0, 1.56, 0, g);
    add(cyl(0.12, 0.12, 0.08, 8), hat, 0, 1.66, 0, g);
    add(box(0.08, 0.02, 0.16, 0.005), hat, 0.1, 1.63, 0, g);
    [-1, 1].forEach(s => { const a = add(box(0.1, 0.6, 0.11, 0.03), body, 0, 1.12, s*0.27, g); a.rotation.x = s*0.08; if(pose && s > 0){ a.rotation.z = 1.2; a.position.set(0.2, 1.25, 0.27); } });
  }
  const navy = M(0x2b3d63), hiVis = M(0xd8e030), whiteH = m.white, tanU = M(0x8a7a5a), cover = M(0x1e2a44);
  person(-8.0, DK, 0.2, 0.3, navy, cover);                 // line handler at a bollard
  person(-13.6, DK, 0.1, -0.4, navy, cover, 1);            // line handler signalling
  person(5.6, DK, 0.55, -1.6, navy, cover);                // at the brow head
  person(-0.3, 5.1, -0.3, -1.5, navy, cover);              // on the gangway platform
  person(0.4, DK, -5.2, 2.6, hiVis, m.yellow);             // pier hand by the pallets
  person(-9.5, DK, -1.6, 2.0, hiVis, whiteH, 1);           // crane signaller
  person(12.9, SY, -2.2, 0.0, tanU, cover);          // gate guard
  person(-8.5, SD + 0.04, sz(-1.0), 0.8, navy, cover);     // sailors on the foredeck
  person(5.0, SD + 0.04, sz(2.4), 2.5, navy, cover);
  person(-4.9, 5.96, sz(-2.55), 1.4, navy, cover);         // lookout on the bridge wing
  // load slung from the crane hook: pallet of stores with four slings
  {
    const hx = -11.0, hz = SZC + 0.2, hy = 8.2 - 0.45;
    const ly = hy - 1.9;
    for(const dz of [-0.45, 0, 0.45]) B(1.2, 0.1, 0.12, m.woodD, hx, ly + 0.05, hz + dz, K.root, 0.01);
    for(let k = -0.5; k <= 0.51; k += 0.25) B(0.12, 0.03, 1.0, m.wood, hx + k, ly + 0.115, hz, K.root, 0.005);
    B(1.05, 0.7, 0.9, M(0x6f6a4c), hx, ly + 0.48, hz, K.root, 0.03);
    B(1.07, 0.04, 0.92, dark, hx, ly + 0.6, hz, K.root, 0.005);
    [[-0.5, -0.45], [0.5, -0.45], [-0.5, 0.45], [0.5, 0.45]].forEach(([dx, dz]) => rod([hx + dx, ly + 0.1, hz + dz], [hx, hy - 0.02, hz], 0.015, dark, 3));
    // tag lines
    rod([hx + 0.5, ly + 0.1, hz - 0.45], [hx + 1.4, SD + 1.25, sz(-1.0) + 0.15], 0.01, m.rope, 3);
  }
  // hazard stripes along each crane rail
  [-5.4, -0.2].forEach(z => [-0.35, 0.35].forEach(dz => { for(let x = -15.2; x < -5.2; x += 0.9) B(0.45, 0.012, 0.07, m.yellow, x, DK + 0.006, z + dz, K.root, 0.003); }));
  // low bollard lights along the berth
  [-12.8, -9.2, -5.3, -1.2, 2.6, 6.8, 10.6].forEach(x => { C(0.08, 0.6, M(0x55595c), x, DK + 0.3, PZ1 - 0.9, 8); C(0.085, 0.12, lamp, x, DK + 0.5, PZ1 - 0.9, 8); C(0.1, 0.04, dark, x, DK + 0.62, PZ1 - 0.9, 8); });
  // red channel buoy moored off the pier corner
  C(0.3, 0.5, M(0xb02a1c), -15.3, WT + 0.25, 9.4, 10);
  add(cyl(0.05, 0.3, 0.6, 10), M(0xb02a1c), -15.3, WT + 0.8, 9.4);
  C(0.07, 0.1, lamp, -15.3, WT + 1.15, 9.4, 6);
  B(0.5, 0.05, 0.5, M(0x7a1e14), -15.3, WT + 0.52, 9.4, K.root, 0.01);
  // bow-thruster warning marks near the bow
  [-1, 1].forEach(s => {
    const e = new THREE.Euler(s*0.29, -s*0.2, 0, 'YXZ');
    const bt = add(new THREE.TorusGeometry(0.25, 0.035, 4, 12), m.white, -11.4, 1.0, sz(s*2.17)); bt.rotation.copy(e);
    [0.785, -0.785].forEach(r => { const xb = B(0.46, 0.05, 0.03, m.white, -11.4, 1.0, sz(s*2.17), K.root, 0.004); xb.rotation.copy(e); xb.rotateZ(r); });
  });
  // pallet loads beside the container stacks
  [[-9.0, -4.7], [-7.8, -4.7]].forEach(([x, z], i) => {
    for(const dz of [-0.45, 0, 0.45]) B(1.2, 0.1, 0.12, m.woodD, x, DK + 0.05, z + dz, K.root, 0.01);
    for(let k = -0.5; k <= 0.51; k += 0.25) B(0.12, 0.03, 1.0, m.wood, x + k, DK + 0.115, z, K.root, 0.005);
    for(const dx of [-0.28, 0.28]) for(const dz of [-0.24, 0.24]) B(0.5, 0.45, 0.44, i ? M(0xb89a6a) : M(0x5a6a4a), x + dx, DK + 0.355, z + dz, K.root, 0.02);
  });
  // longitudinal beams under the deck along every pile row
  [-5.65, -3.5, -1.35].forEach(z => B(PX1 - PX0 - 0.4, 0.35, 0.35, m.concD, (PX0 + PX1)/2, DK - 0.72, z, K.root, 0.03));
  // extra water ripples
  [[-13, 9.6, 1.4], [-2, 9.5, 2.2], [7, 9.6, 1.2], [-9, -9.6, 1.8], [-1, -9.7, 1.3], [8, -9.4, 2.0], [-15.2, 1.6, 0.8], [-15.4, -9.0, 0.6]].forEach(([x, z, l]) =>
    add(new THREE.BoxGeometry(l, 0.012, 0.22), M(0x2a5254, {roughness:0.3}), x, WT + 0.006, z));
}
