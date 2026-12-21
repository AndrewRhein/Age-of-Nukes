// Podium office tower — a modern American mid-rise office tower (Houston / Dallas / Atlanta / Denver type):
// a five-level open-deck parking podium with a street retail strip, a landscaped sky-lobby terrace on the
// podium roof, and an elliptical tower of ribbon windows between white precast bands, topped by a louvred
// mechanical crown with cooling towers. Lot is exactly 36 m x 36 m. +X = street front, +Z = right side.
registerVehicle({ id:'office-podium', name:'Podium office tower', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, root} = K;
  const team = mats.team;

  // ---------------- materials ----------------
  const precast  = paint(0xe6e2d8);   // white precast concrete bands
  const garage   = paint(0xb9b5ab);   // cast-in-place garage concrete
  const garageDk = paint(0x8f8c85);   // slab soffits / interior
  const walk     = paint(0xc9c4b8);   // sidewalk
  const curbC    = paint(0xa9a59c);
  const asphalt  = paint(0x3d3e40);
  const paver    = paint(0xc8b89a);   // terrace pavers
  const lawn     = paint(0x5f8a3e);
  const leaf     = paint(0x4f7b36), leaf2 = paint(0x3f6a2e), leaf3 = paint(0x6b8f3f);
  const bark     = M(0x5a4632);
  const soil     = M(0x4a3a2a);
  const granite  = paint(0x3a3936);
  const glassT   = M(0x2f5468, {roughness:0.3});   // tower ribbon glass
  const glassL   = M(0x3d6377, {roughness:0.3});   // lobby / storefront glass
  const glassD   = M(0x24323a, {roughness:0.35});  // dark interior glass
  const alum     = M(0xa9adb0, {roughness:0.5});   // mullions, rails
  const alumDk   = M(0x55595c, {roughness:0.6});
  const louvre   = M(0x9da2a4, {roughness:0.6});
  const mech     = paint(0x7d8286);
  const mechLt   = paint(0xb8bcbd);
  const white    = M(0xf2f2ee);
  const yellow   = M(0xe0b520);
  const red      = mats.red, lamp = mats.lamp, dark = mats.dark, rubber = mats.rubber, steel = mats.steel;
  const water    = M(0x4f8fb0, {roughness:0.2});
  const wood     = paint(0x8a6a48);
  const awnC     = [paint(0x2f5a3c), paint(0x7a2f2c), paint(0x2c3e5c), paint(0x8a7a5c)];
  const signC    = [M(0xf0ece0), M(0x22262a), M(0xd8d2c0), M(0x30343a)];
  const carC     = [0xb8bcc0, 0x22252a, 0xe8e8e6, 0x6e1f1f, 0x2b3f5e, 0x8c8f92, 0x4a4f46, 0xd0c8b0, 0x1f3a2f, 0x9a2a20].map(c => paint(c));

  // ---------------- key dimensions ----------------
  const LOT = 18;                         // lot is -18..18 in x and z
  const PX0 = -15, PX1 = 13, PZ = 15.5;   // podium footprint
  const LV = [0.15, 5.15, 8.15, 11.15, 14.15, 17.15];  // floor tops: ground, L2..L5, roof terrace
  const SLAB = 0.35, SP_UP = 1.05;        // slab depth, spandrel height above floor
  const FRONT_Z = [-15.5, -9.5, -3.5, 3.5, 9.5, 15.5];  // column lines on front / rear faces
  const SIDE_X  = [-15, -8, -1, 6, 13];                 // column lines on side faces
  const CX = -3, CZ = 0, EA = 8.5, EB = 12.5;           // tower ellipse (centre, semi-axes x/z)
  const T0 = LV[5], LOBBY_TOP = T0 + 8, FLR = 4.0, NF = 23, BAND = 1.3, BO = 0.35;
  const ROOF = LOBBY_TOP + NF*FLR;        // top of last glass floor
  const rnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647)(11);

  // elliptical prism helper (scaled cylinder)
  function ell(a, b, y0, y1, mat, seg=64, open=false, cx=CX, cz=CZ){
    const m = add(new THREE.CylinderGeometry(1, 1, y1-y0, seg, 1, open), mat, cx, (y0+y1)/2, cz);
    m.scale.set(a, 1, b); return m;
  }
  // points evenly spaced by arc length on an ellipse; returns [{x,z,rot,t}]
  function ellPts(a, b, n, phase=0, cx=CX, cz=CZ){
    const N = 720, acc = [0];
    for(let i=1;i<=N;i++){ const t0=(i-1)/N*Math.PI*2, t1=i/N*Math.PI*2;
      acc.push(acc[i-1] + Math.hypot(a*(Math.cos(t1)-Math.cos(t0)), b*(Math.sin(t1)-Math.sin(t0)))); }
    const L = acc[N], out = [];
    for(let k=0;k<n;k++){
      const s = ((k + phase) / n) * L; let i = 1; while(i < N && acc[i] < s) i++;
      const t = (i-1 + (s-acc[i-1])/(acc[i]-acc[i-1]))/N*Math.PI*2;
      const nx = Math.cos(t)/a, nz = Math.sin(t)/b;
      out.push({x: cx + a*Math.cos(t), z: cz + b*Math.sin(t), rot: Math.atan2(nx, nz), t});
    }
    return out;
  }
  const ellPt = (a, b, t, cx=CX, cz=CZ) => ({x: cx + a*Math.cos(t), z: cz + b*Math.sin(t), rot: Math.atan2(Math.cos(t)/a, Math.sin(t)/b)});

  // ================= LOT =================
  add(box(36, 0.15, 36, 0.02), walk, 0, 0.075, 0).name = 'lot-slab';
  // street kerb along the front and the two sides
  add(box(0.3, 0.06, 36, 0.01), curbC, 17.85, 0.18, 0);
  add(box(35.7, 0.06, 0.3, 0.01), curbC, -0.15, 0.18, 17.85);
  add(box(35.7, 0.06, 0.3, 0.01), curbC, -0.15, 0.18, -17.85);
  // rear service alley (asphalt)
  add(box(2.75, 0.03, 35.4, 0.01), asphalt, -16.625, 0.165, -0.3);
  // sidewalk scoring joints on the front walk
  for(let z=-16.5; z<=16.5; z+=3) add(box(4.4, 0.012, 0.05, 0), curbC, 15.4, 0.156, z);

  // ================= PODIUM STRUCTURE =================
  // floor slabs L2..roof, with a ramp opening in L2..L5
  const HX0 = -13, HX1 = 1, HZ0 = -3, HZ1 = 2;
  for(let k=1;k<=5;k++){
    const y = LV[k] - SLAB/2;
    if(k < 5){
      add(box(PX1-PX0, SLAB, PZ+HZ0, 0.02), garageDk, (PX0+PX1)/2, y, (-PZ+HZ0)/2);
      add(box(PX1-PX0, SLAB, PZ-HZ1, 0.02), garageDk, (PX0+PX1)/2, y, (PZ+HZ1)/2);
      add(box(HX0-PX0, SLAB, HZ1-HZ0, 0.02), garageDk, (PX0+HX0)/2, y, (HZ0+HZ1)/2);
      add(box(PX1-HX1, SLAB, HZ1-HZ0, 0.02), garageDk, (HX1+PX1)/2, y, (HZ0+HZ1)/2);
    } else add(box(PX1-PX0, SLAB, 2*PZ, 0.02), garageDk, (PX0+PX1)/2, y, 0).name = 'podium-roof';
  }
  // ramps between levels (inside the opening)
  for(let k=1;k<=4;k++){
    const dy = LV[k]-LV[k-1], run = HX1-HX0, len = Math.hypot(run, dy), up = (k % 2) ? -1 : 1;
    const r = add(box(len, 0.3, HZ1-HZ0-0.4, 0.02), garage, (HX0+HX1)/2, (LV[k]+LV[k-1])/2 - 0.15, (HZ0+HZ1)/2);
    r.rotation.z = up * Math.atan2(dy, run);
    // ramp kerbs
    for(const s of [-1,1]){ const c = add(box(len, 0.25, 0.2, 0.02), garage, (HX0+HX1)/2, (LV[k]+LV[k-1])/2 + 0.1, (HZ0+HZ1)/2 + s*((HZ1-HZ0)/2-0.3)); c.rotation.z = r.rotation.z; }
  }
  // perimeter columns per level (visible piers between spandrels)
  const colH = (k) => [LV[k], LV[k+1]-SLAB];
  const perimCols = [];
  FRONT_Z.forEach(z => { perimCols.push([PX1-0.3, z===PZ? z-0.3 : z===-PZ? z+0.3 : z]); perimCols.push([PX0+0.3, z===PZ? z-0.3 : z===-PZ? z+0.3 : z]); });
  SIDE_X.slice(1,-1).forEach(x => { perimCols.push([x, PZ-0.3]); perimCols.push([x, -PZ+0.3]); });
  for(let k=0;k<5;k++){
    const [y0, y1] = colH(k);
    perimCols.forEach(([x,z]) => add(box(0.6, y1-y0, 0.6, 0.03), garage, x, (y0+y1)/2, z));
  }
  // interior columns
  for(let k=0;k<5;k++){
    const [y0, y1] = colH(k);
    for(const x of [-8, -1, 6]) for(const z of [-9.5, -3.5, 3.5, 9.5]){
      if(k === 0 && x === 6) continue;   // retail zone at grade
      add(box(0.6, y1-y0, 0.6, 0.03), garage, x, (y0+y1)/2, z);
    }
  }
  // ---- precast spandrels (segmented per bay) ----
  // front / rear faces
  function spandrelRow(k, face){   // face: 'F','R','L','Rt'
    const y0 = LV[k]-SLAB, y1 = LV[k] + (k === 5 ? 1.2 : SP_UP), yc = (y0+y1)/2, h = y1-y0;
    const panels = [];
    if(face === 'F' || face === 'R'){
      const x = face === 'F' ? PX1+0.125 : PX0-0.125;
      for(let i=0;i<FRONT_Z.length-1;i++){
        const z0 = FRONT_Z[i], z1 = FRONT_Z[i+1], w = z1-z0 - 0.08 + (i===0||i===FRONT_Z.length-2 ? 0.25 : 0);
        const zc = (z0+z1)/2 + (i===0 ? -0.125 : i===FRONT_Z.length-2 ? 0.125 : 0);
        panels.push(add(box(0.25, h, w, 0.04), precast, x, yc, zc));
        // coping cap
        add(box(0.42, 0.1, w, 0.02), precast, x - (face==='F' ? 0.08 : -0.08), y1+0.05, zc);
      }
    } else {
      const s = face === 'Rt' ? 1 : -1, z = s*(PZ+0.125);
      for(let i=0;i<SIDE_X.length-1;i++){
        const x0 = SIDE_X[i], x1 = SIDE_X[i+1], w = x1-x0 - 0.08, xc = (x0+x1)/2;
        panels.push(add(box(w, h, 0.25, 0.04), precast, xc, yc, z));
        add(box(w, 0.1, 0.42, 0.02), precast, xc, y1+0.05, z - s*0.08);
        // team band on the two upper parking levels, both side faces
        if(k === 3 || k === 4) add(box(w-0.7, 0.55, 0.05, 0.01), team, xc, yc+0.05, z + s*0.15).name = 'team-band';
      }
    }
    return panels;
  }
  for(let k=1;k<=5;k++){ spandrelRow(k,'F'); spandrelRow(k,'R'); spandrelRow(k,'L'); spandrelRow(k,'Rt'); }

  // ---- stair / elevator cores at the two rear corners ----
  for(const s of [-1,1]){
    const zc = s*13.9, xc = -13.5, top = LV[5] + 3.6;
    add(box(3.8, top-0.15, 4.0, 0.06), precast, xc, (top+0.15)/2, zc).name = 'stair-core';
    add(box(4.0, 0.25, 4.2, 0.04), precast, xc, top+0.12, zc);                    // roof cap
    // glazed stair slots on the rear and side faces
    add(box(0.08, top-2.2, 1.1, 0.02), glassD, xc-1.93, (top+1.2)/2+0.4, zc);
    add(box(1.1, top-2.2, 0.08, 0.02), glassD, xc+0.2, (top+1.2)/2+0.4, zc + s*2.03);
    // floor-line fins on the glazed slots
    for(let k=1;k<=5;k++){
      add(box(0.18, 0.18, 1.3, 0.02), precast, xc-1.95, LV[k]+0.6, zc);
      add(box(1.3, 0.18, 0.18, 0.02), precast, xc+0.2, LV[k]+0.6, zc + s*2.05);
    }
    // ground-level steel door on the rear face
    add(box(0.08, 2.2, 1.0, 0.01), alumDk, xc-1.93, 1.25, zc - s*1.2);
    // terrace door + light on the roof stair head
    add(box(1.0, 2.2, 0.08, 0.01), alumDk, xc+0.8, LV[5]+1.25, zc - s*2.03);
    add(box(0.25, 0.15, 0.2, 0.02), lamp, xc+0.8, LV[5]+2.6, zc - s*2.1);
    // elevator overrun
    add(box(2.0, 1.4, 2.2, 0.04), precast, xc-0.5, top+0.95, zc);
    add(box(0.5, 0.4, 0.5, 0.03), mech, xc+0.9, top+0.45, zc + s*0.8);
  }

  // ================= GROUND LEVEL: RETAIL STRIP (front) =================
  const shops = [[-15.5,-9.5],[-9.5,-3.5],[3.5,9.5],[9.5,15.5]];
  shops.forEach(([z0,z1], i) => {
    const zc = (z0+z1)/2, w = z1-z0-0.6, xf = PX1-0.35;
    add(box(0.3, 0.5, w, 0.02), granite, xf, 0.4, zc);                         // stone bulkhead
    add(box(0.12, 3.25, w, 0.01), glassL, xf, 0.65+1.625, zc);                 // storefront glass
    add(box(0.18, 0.12, w, 0.01), alumDk, xf+0.02, 3.95, zc);                  // head
    add(box(0.12, 0.85, w, 0.01), glassD, xf, 4.4, zc);                        // transom / fascia glass
    add(box(0.35, 0.95, w+0.1, 0.03), garage, PX1-0.17, 4.33, zc);             // sign fascia
    add(box(0.12, 0.6, w*0.62, 0.02), signC[i], PX1+0.06, 4.35, zc);           // blank tenant sign
    add(box(0.06, 0.4, w*0.5, 0.01), signC[(i+1)%4], PX1+0.13, 4.35, zc);
    // mullions
    const nm = 4;
    for(let m=1;m<nm;m++) add(box(0.16, 3.3, 0.1, 0), alumDk, xf+0.03, 0.65+1.65, z0+0.3 + m*w/nm);
    // entry door with frame and handle
    const dz = zc + (i%2 ? -1 : 1)*(w/2 - 1.2);
    add(box(0.16, 2.45, 1.3, 0.01), alumDk, xf+0.05, 0.15+1.225, dz);
    add(box(0.17, 2.3, 1.1, 0.01), glassD, xf+0.06, 0.15+1.17, dz);
    add(box(0.06, 0.5, 0.05, 0), alum, xf+0.17, 1.2, dz-0.4);
    // awning (sloped fabric with valance), on brackets
    const aw = extrude([[0,0],[1.7,-0.65],[1.7,-0.95],[1.62,-0.95],[1.62,-0.7],[0,-0.12]], w-0.3, awnC[i], zc, root, 0.02);
    aw.position.set(PX1, 3.85, zc);
    for(const s of [-1,1]) { const b = add(box(1.6, 0.06, 0.06, 0), alumDk, PX1+0.8, 3.45, zc + s*(w/2-0.4)); b.rotation.z = -0.36; }
    // gooseneck sign lights
    for(const s of [-1,1]){
      add(box(0.45, 0.05, 0.05, 0), alumDk, PX1+0.25, 4.95, zc + s*w*0.25);
      add(box(0.18, 0.1, 0.22, 0.02), lamp, PX1+0.45, 4.9, zc + s*w*0.25);
    }
  });
  // corner shops wrap round the sides with glass
  for(const s of [-1,1]){
    const z = s*(PZ-0.35);
    add(box(6.2, 0.5, 0.3, 0.02), granite, 9.5, 0.4, z);
    add(box(6.2, 3.25, 0.12, 0.01), glassL, 9.5, 2.275, z);
    add(box(6.2, 0.12, 0.18, 0.01), alumDk, 9.5, 3.95, z + s*0.02);
    add(box(6.2, 0.85, 0.12, 0.01), glassD, 9.5, 4.4, z);
    add(box(6.3, 0.95, 0.35, 0.03), garage, 9.5, 4.33, s*(PZ-0.17));
    for(let m=1;m<4;m++) add(box(0.1, 3.3, 0.16, 0), alumDk, 6.4 + m*1.55, 2.3, z + s*0.03);
    // back-of-house wall with louvre and service door in the next bay
    add(box(6.4, 4.6, 0.3, 0.03), garage, 2.5, 2.45, s*(PZ-0.2));
    add(box(1.0, 2.2, 0.08, 0.01), alumDk, 4.4, 1.25, s*(PZ-0.02));
    add(box(2.2, 1.0, 0.08, 0.01), louvre, 1.0, 3.4, s*(PZ-0.02));
    for(let j=0;j<4;j++) add(box(2.1, 0.06, 0.06, 0), alumDk, 1.0, 3.05 + j*0.24, s*(PZ+0.02));
  }
  // retail back wall (closes the shops from the garage)
  add(box(0.3, 4.65, 2*PZ-0.6, 0.03), garage, 5.6, 2.45, 0);

  // ---- tower street lobby in the centre bay ----
  {
    const zc = 0, w = 6.4, xf = PX1-0.4;
    add(box(0.12, 4.4, w, 0.01), glassL, xf, 0.15+2.2, zc);
    for(let m=-3;m<=3;m++) add(box(0.18, 4.4, 0.12, 0), alumDk, xf+0.04, 2.35, zc + m*w/7);
    add(box(0.3, 0.3, w+0.2, 0.02), alumDk, xf+0.05, 4.62, zc);
    // revolving door drum
    add(cyl(1.25, 1.25, 2.6, 16), glassD, xf+0.4, 1.45, zc).name = 'revolving-door';
    add(cyl(1.32, 1.32, 0.25, 16), alumDk, xf+0.4, 2.85, zc);
    // side swing doors
    for(const s of [-1,1]) add(box(0.16, 2.4, 1.0, 0.01), alumDk, xf+0.06, 1.35, zc + s*2.3);
    // cantilevered entrance canopy with tie-rods to the spandrel
    add(box(3.4, 0.2, 7.6, 0.04), alumDk, PX1+1.7, 4.55, zc).name = 'lobby-canopy';
    add(box(3.3, 0.04, 7.4, 0.01), glassL, PX1+1.7, 4.67, zc);
    for(const s of [-1,1]){ const r = add(box(3.9, 0.06, 0.06, 0), steel, PX1+1.6, 5.35, zc + s*3.4); r.rotation.z = -0.42; }
    // address panel
    add(box(0.1, 0.6, 3.2, 0.01), dark, PX1+0.1, 6.4, zc).name = 'address-panel';
    for(let d=0;d<4;d++) add(box(0.04, 0.4, 0.3, 0), white, PX1+0.17, 6.4, zc - 0.9 + d*0.6);
    // planters flanking the entrance
    for(const s of [-1,1]){
      add(box(1.2, 0.6, 1.2, 0.05), garage, 14.2, 0.45, s*4.4);
      add(box(1.0, 0.06, 1.0, 0.01), soil, 14.2, 0.78, s*4.4);
      add(new THREE.IcosahedronGeometry(0.55, 0), leaf2, 14.2, 1.15, s*4.4);
    }
  }

  // ================= GROUND LEVEL: SIDES / GARAGE =================
  // low kerb walls in the open garage bays
  for(const s of [-1,1]){
    for(const [x0,x1] of [[-15,-8],[-8,-1]]){
      if(s === 1 && x0 === -8) continue;               // vehicle entrance
      add(box(x1-x0-0.6, 1.0, 0.25, 0.03), garage, (x0+x1)/2, 0.65, s*(PZ-0.12));
    }
  }
  for(const [z0,z1] of [[-9.5,-3.5],[-3.5,3.5],[3.5,9.5]]) add(box(0.25, 1.0, z1-z0-0.6, 0.03), garage, PX0+0.12, 0.65, (z0+z1)/2);

  // ---- vehicle entrance (right side, rear bay) ----
  {
    const zf = PZ;
    add(box(7.0, 0.03, 2.5, 0.01), asphalt, -4.5, 0.165, 16.75);        // driveway apron
    add(box(7.0, 0.03, 6.0, 0.01), asphalt, -4.5, 0.165, 12.5);         // entry lanes inside
    for(const s of [-1,1]) add(box(0.25, 0.08, 2.5, 0.01), curbC, -4.5 + s*3.6, 0.19, 16.75);   // flared kerbs
    // centre island with ticket machine and gate cabinets
    add(box(0.9, 0.18, 4.6, 0.04), curbC, -4.5, 0.25, 14.4);
    add(box(0.5, 1.4, 0.45, 0.04), mechLt, -4.5, 1.04, 15.8).name = 'ticket-machine';
    add(box(0.12, 0.3, 0.3, 0.02), dark, -4.2, 1.3, 15.8);
    add(box(0.6, 0.08, 0.55, 0.01), alumDk, -4.5, 1.78, 15.8);
    for(const s of [-1,1]){
      const gx = -4.5 + s*0.25;
      add(box(0.35, 1.05, 0.35, 0.03), yellow, gx, 0.86, 14.6);                           // barrier cabinet
      const arm = add(box(3.0, 0.08, 0.08, 0), white, gx + s*1.65, 1.2, 14.6); arm.name = 'barrier-arm';
      for(let j=0;j<3;j++) add(box(0.3, 0.09, 0.09, 0), red, gx + s*(0.6 + j*0.9), 1.2, 14.6);
      // lane arrows
      add(box(1.6, 0.012, 0.2, 0), white, -4.5 + s*1.8, 0.185, 16.6);
      // bollards guarding the island
    }
    for(const z of [16.4, 12.4]) { add(cyl(0.12, 0.12, 0.9, 8), yellow, -4.5, 0.79, z); }
    // overhead sign and clearance bar
    add(box(4.0, 0.9, 0.12, 0.02), M(0x1f4a8a), -4.5, 6.1, zf + 0.33).name = 'parking-sign';
    add(box(0.2, 0.62, 0.04, 0), white, -5.5, 6.1, zf+0.41);
    add(box(0.45, 0.12, 0.04, 0), white, -5.3, 6.35, zf+0.41);
    add(box(0.45, 0.12, 0.04, 0), white, -5.3, 6.05, zf+0.41);
    add(box(0.12, 0.3, 0.04, 0), white, -5.05, 6.2, zf+0.41);
    for(let j=0;j<5;j++) add(box(0.4, 0.14, 0.04, 0), white, -4.4 + j*0.48, 6.1, zf+0.41);
    const bar = add(box(6.4, 0.22, 0.22, 0.02), yellow, -4.5, 4.3, zf-0.3); bar.name = 'clearance-bar';
    for(let j=0;j<6;j++) add(box(0.4, 0.23, 0.23, 0), dark, -7.2 + j*1.08, 4.3, zf-0.3);
    for(const s of [-1,1]) add(cyl(0.03, 0.03, 0.55, 6), steel, -4.5 + s*2.8, 4.63, zf-0.3);
    // lane lights under the soffit
    for(const x of [-6.5, -2.5]) add(box(1.2, 0.08, 0.25, 0.01), lamp, x, LV[1]-SLAB-0.04, 12.5);
  }

  // ================= PARKED CARS =================
  function car(x, y, z, rot, mat){
    const g = group(x, y, z); g.rotation.y = rot;
    add(box(4.5, 0.72, 1.8, 0.12), mat, 0, 0.66, 0, g);
    frustum([[-1.3,-0.82],[0.9,-0.82],[0.9,0.82],[-1.3,0.82]], [[-1.0,-0.68],[0.35,-0.68],[0.35,0.68],[-1.0,0.68]], 1.0, 1.42, glassD, g);
    add(box(1.4, 0.07, 1.38, 0.02), mat, -0.32, 1.44, 0, g);
    for(const sx of [-1.45, 1.45]) for(const sz of [-0.8, 0.8]){
      const w = add(cyl(0.33, 0.33, 0.22, 10), rubber, sx, 0.33, sz, g); w.rotation.x = Math.PI/2;
    }
    for(const sz of [-0.6, 0.6]) add(box(0.06, 0.12, 0.35, 0), lamp, 2.25, 0.82, sz, g);
    add(box(0.06, 0.1, 1.5, 0), red, -2.25, 0.85, 0, g);
    return g;
  }
  let ci = 0;
  const pickC = () => carC[(ci++ * 7 + 3) % carC.length];
  for(let k=0;k<5;k++){
    const y = LV[k];
    // rows along both side faces, noses to the spandrel
    for(let x = -9.5; x <= (k === 0 ? 3.5 : 11.2); x += 2.6){
      for(const s of [-1,1]){
        if(k === 0 && s === 1 && x > -9 && x < 0) continue;     // entrance lanes
        if(rnd() < 0.38) continue;
        car(x, y, s*(PZ-3.0), s*Math.PI/2, pickC());
      }
    }
    // rows along the front and rear faces on the upper levels
    if(k > 0){
      for(let z = -11.7; z <= 11.7; z += 2.6){
        if(rnd() > 0.45) car(PX1-3.0, y, z, 0, pickC());
        if(Math.abs(z) < 10 && rnd() > 0.5) car(PX0+3.0, y, z, Math.PI, pickC());
      }
    }
  }
  // a car waiting at the entry barrier
  car(-6.3, 0.18, 11.6, -Math.PI/2, carC[4]);
  // wheel stops + deck lights on the upper decks (front rows)
  for(let k=1;k<5;k++){
    for(let z = -11.7; z <= 11.7; z += 5.2) add(box(1.6, 0.06, 0.4, 0), lamp, PX1-2.0, LV[k+1]-SLAB-0.04, z);
    for(let x = -9.5; x <= 11; x += 5.2) for(const s of [-1,1]) add(box(0.4, 0.06, 1.6, 0), lamp, x, LV[k+1]-SLAB-0.04, s*(PZ-2.0));
  }

  // ================= STREETSCAPE =================
  function tree(x, y, z, sc=1){
    add(cyl(0.12*sc, 0.17*sc, 2.4*sc, 6), bark, x, y + 1.2*sc, z);
    add(new THREE.IcosahedronGeometry(1.35*sc, 0), leaf, x, y + 3.0*sc, z);
    add(new THREE.IcosahedronGeometry(0.95*sc, 0), [leaf2, leaf3][Math.floor(rnd()*2)], x + 0.5*sc, y + 3.8*sc, z - 0.3*sc);
    add(new THREE.IcosahedronGeometry(0.8*sc, 0), leaf2, x - 0.55*sc, y + 2.6*sc, z + 0.45*sc);
  }
  function lampPost(x, z, dir){   // dir: arm direction in x (+1/-1)
    add(box(0.5, 0.3, 0.5, 0.04), garage, x, 0.3, z);
    add(cyl(0.08, 0.11, 6.5, 8), alumDk, x, 3.6, z);
    add(box(1.2, 0.08, 0.1, 0), alumDk, x + dir*0.55, 6.75, z);
    add(box(0.6, 0.16, 0.32, 0.03), alumDk, x + dir*1.15, 6.68, z);
    add(box(0.5, 0.03, 0.26, 0), lamp, x + dir*1.15, 6.59, z);
  }
  function bench(x, y, z, rot){
    const g = group(x, y, z); g.rotation.y = rot;
    for(const s of [-0.8, 0.8]) add(box(0.08, 0.45, 0.5, 0.01), alumDk, s, 0.225, 0, g);
    add(box(1.9, 0.07, 0.48, 0.02), wood, 0, 0.47, 0, g);
    add(box(1.9, 0.38, 0.06, 0.02), wood, 0, 0.75, -0.24, g);
    return g;
  }
  // street trees in grates
  for(const z of [-13, -8, 8, 13]){
    add(box(1.4, 0.03, 1.4, 0), alumDk, 16.4, 0.165, z);
    tree(16.4, 0.15, z, 1.05);
  }
  for(const z of [-16, -1.2, 16]) lampPost(17.4, z === -1.2 ? -5.6 : z, -1);
  // bollards in front of the lobby
  for(let z=-3; z<=3; z+=1.5) add(cyl(0.13, 0.13, 0.9, 8), garage, 17.2, 0.6, z);
  // benches, bins, bike rack, hydrant, newspaper boxes
  bench(16.6, 0.15, -10.5, -Math.PI/2); bench(16.6, 0.15, 10.5, -Math.PI/2);
  for(const z of [-6, 6]){ add(cyl(0.3, 0.28, 0.95, 10), alumDk, 16.9, 0.63, z); add(cyl(0.32, 0.32, 0.08, 10), dark, 16.9, 1.14, z); }
  for(let j=0;j<4;j++){ const r = add(new THREE.TorusGeometry(0.4, 0.04, 6, 12, Math.PI), alumDk, 15.2, 0.15, 14.0 + j*0.6); r.rotation.y = Math.PI/2; }
  add(cyl(0.15, 0.17, 0.7, 8), red, 17.3, 0.5, 15.0).name = 'hydrant';
  add(cyl(0.2, 0.2, 0.12, 8), red, 17.3, 0.9, 15.0);
  add(box(0.42, 0.08, 0.08, 0), red, 17.3, 0.6, 15.0);
  for(let j=0;j<3;j++) add(box(0.45, 1.05, 0.45, 0.03), [M(0x2c5aa0), M(0xb03030), M(0xd8d8d0)][j], 17.2, 0.68, -14.3 + j*0.5);
  // side sidewalks: trees + lamps
  for(const s of [-1,1]){
    tree(10.0, 0.15, s*16.9, 0.85);
    tree(2.5, 0.15, s*16.9, 0.85);
    if(s === -1) tree(-8.5, 0.15, s*16.9, 0.85);
    lampPost(-12.0, s*17.4, 1);
  }
  // rear alley: dumpsters, transformer, utility pole with lines
  for(const z of [-6, -3.4]){
    add(box(1.7, 1.25, 2.2, 0.05), M(0x2f5a3a), -16.6, 0.8, z);
    const lid = add(box(1.8, 0.08, 2.3, 0.02), dark, -16.75, 1.47, z); lid.rotation.z = 0.12;
    for(const s of [-1,1]) for(const t of [-1,1]) add(cyl(0.08,0.08,0.18,6), rubber, -16.6 + t*0.6, 0.18, z + s*0.9);
  }
  add(box(1.8, 1.6, 2.0, 0.05), M(0x4d6b4a), -16.7, 0.95, 4.5).name = 'transformer';
  for(let j=0;j<4;j++) add(box(0.05, 1.2, 0.06, 0), dark, -15.77, 0.95, 3.8 + j*0.45);
  for(const z of [-16.8, 8.5]){
    add(cyl(0.16, 0.2, 10.5, 8), M(0x6a5038), -17.5, 5.4, z).name = 'utility-pole';
    add(box(0.95, 0.12, 0.12, 0.01), M(0x6a5038), -17.5, 10.0, z);
    for(const s of [-1,1]) add(cyl(0.05, 0.05, 0.22, 6), white, -17.5 + s*0.38, 10.17, z);
  }
  add(cyl(0.35, 0.35, 1.0, 10), M(0x8a8e8c), -17.2, 8.6, 8.5);     // pole transformer can
  add(box(0.2, 0.12, 0.12, 0), steel, -17.36, 8.9, 8.5);
  for(const s of [-1,1]) add(box(0.03, 0.03, 25.3, 0), dark, -17.5 + s*0.38, 10.28, -4.15);

  // ================= PODIUM ROOF: SKY-LOBBY GARDEN TERRACE =================
  const TY = LV[5];
  add(box(PX1-PX0-0.4, 0.1, 2*PZ-0.4, 0.01), paver, (PX0+PX1)/2, TY+0.05, 0).name = 'terrace-pavers';
  const TT = TY + 0.1;
  // paver joint grid (front plaza)
  for(let x=7; x<=12.5; x+=1.5) add(box(0.04, 0.01, 28, 0), garage, x, TT+0.005, 0);
  // central fountain basin facing the lobby doors
  add(box(3.2, 0.45, 7.0, 0.06), precast, 9.6, TT+0.225, 0).name = 'fountain';
  add(box(2.8, 0.05, 6.6, 0), water, 9.6, TT+0.43, 0);
  for(const z of [-2, 0, 2]) { add(cyl(0.12, 0.16, 0.5, 8), precast, 9.6, TT+0.6, z); add(cyl(0.03, 0.06, 0.9, 6), M(0xbfe0ee), 9.6, TT+1.25, z); }
  // lawns with trees on both sides of the plaza
  for(const s of [-1,1]){
    add(box(4.5, 0.45, 5.5, 0.05), precast, 9.6, TT+0.225, s*7.0);
    add(box(4.2, 0.08, 5.2, 0.01), lawn, 9.6, TT+0.45, s*7.0);
    tree(8.6, TT+0.45, s*6.0, 1.0); tree(10.8, TT+0.45, s*8.2, 0.85);
    for(const x of [8.1, 11.1]) add(new THREE.IcosahedronGeometry(0.45, 0), leaf3, x, TT+0.75, s*8.9);
    // benches facing the fountain
    bench(9.6, TT, s*3.0, s === 1 ? Math.PI : 0);
    bench(12.0, TT, s*11.8, -Math.PI/2);
  }
  // pergola over the front-right corner seating
  {
    const x0 = 6.5, x1 = 12.3, z0 = 11.0, z1 = 14.6;
    for(const x of [x0, x1]) for(const z of [z0, z1]) add(box(0.25, 2.8, 0.25, 0.03), precast, x, TT+1.4, z);
    for(const z of [z0, z1]) add(box(x1-x0+0.6, 0.3, 0.3, 0.03), precast, (x0+x1)/2, TT+2.9, z);
    for(let x=x0; x<=x1+0.01; x+=0.58) add(box(0.12, 0.2, z1-z0+0.6, 0.01), wood, x, TT+3.15, (z0+z1)/2);
  }
  // cafe tables with umbrellas (front-left corner)
  for(const [x,z] of [[7.5,-11.5],[10.0,-12.5],[12.0,-10.8],[7.6,-14.0]]){
    add(cyl(0.45, 0.45, 0.05, 10), white, x, TT+0.75, z);
    add(cyl(0.04, 0.04, 2.4, 6), alumDk, x, TT+1.2, z);
    add(cyl(0.25, 0.3, 0.06, 8), alumDk, x, TT+0.03, z);
    add(new THREE.ConeGeometry(1.4, 0.5, 8), M(0xe8e2d2), x, TT+2.5, z);
    for(const s of [-1,1]) add(box(0.4, 0.45, 0.4, 0.03), alumDk, x + s*0.7, TT+0.23, z);
  }
  // planters along the side edges and rear with trees and shrubs
  for(const s of [-1,1]){
    for(const x of [-9.5, -5.5, -1.5, 2.5]){
      add(box(2.6, 0.7, 1.6, 0.06), precast, x, TT+0.35, s*14.4);
      add(box(2.4, 0.06, 1.4, 0.01), soil, x, TT+0.7, s*14.4);
      if(x === -5.5 || x === 2.5) tree(x, TT+0.7, s*14.4, 0.7);
      else for(const d of [-0.7, 0, 0.7]) add(new THREE.IcosahedronGeometry(0.5, 0), d ? leaf2 : leaf3, x + d, TT+1.0, s*14.4);
    }
    // corner trees in the gaps beside the ellipse
    tree(4.8, TT, s*11.6, 0.9);
    tree(-12.6, TT, s*9.0, 0.8);
  }
  for(const z of [-6, -2, 2, 6]){
    add(box(1.4, 0.7, 2.6, 0.06), precast, -13.9, TT+0.35, z);
    add(box(1.2, 0.06, 2.4, 0.01), soil, -13.9, TT+0.7, z);
    for(const d of [-0.7, 0.7]) add(new THREE.IcosahedronGeometry(0.5, 0), leaf2, -13.9, TT+1.0, z + d);
  }
  // terrace bollard lights
  for(const [x,z] of [[6.4,-4],[6.4,4],[12.6,-4.5],[12.6,4.5],[5.0,-8.5],[5.0,8.5],[-12.8,-12],[-12.8,12]]){
    add(cyl(0.1, 0.1, 0.9, 8), alumDk, x, TT+0.45, z);
    add(cyl(0.12, 0.12, 0.15, 8), lamp, x, TT+0.95, z);
  }
  // guard rail on top of the roof parapet (posts + top rail)
  {
    const ry = TY + 1.2 + 0.1;
    for(const s of [-1,1]){
      add(box(PX1-PX0, 0.06, 0.06, 0), alum, (PX0+PX1)/2, ry+0.42, s*(PZ+0.04));
      for(let x=PX0+0.5; x<PX1; x+=2.0) add(box(0.05, 0.42, 0.05, 0), alum, x, ry+0.21, s*(PZ+0.04));
    }
    for(const x of [PX1+0.04, PX0-0.04]){
      add(box(0.06, 0.06, 2*PZ, 0), alum, x, ry+0.42, 0);
      for(let z=-PZ+0.5; z<PZ; z+=2.0) add(box(0.05, 0.42, 0.05, 0), alum, x, ry+0.21, z);
    }
  }

  // ================= TOWER =================
  // sky lobby: recessed glass ellipse with a colonnade at the tower line
  const LA = EA - 1.3, LB = EB - 1.3;
  ell(LA, LB, TT, LOBBY_TOP, glassL, 64).name = 'sky-lobby-glass';
  ell(LA+0.2, LB+0.2, TT, TT+0.3, granite, 64);
  ellPts(LA+0.1, LB+0.1, 40, 0.5).forEach(p => {
    if(Math.abs(p.x - CX) < 2.2 && Math.abs(p.z) > 9) return;
    const m = add(box(0.12, LOBBY_TOP-TT-0.4, 0.3, 0), alumDk, p.x, (TT+LOBBY_TOP)/2, p.z); m.rotation.y = p.rot;
  });
  ellPts(EA, EB, 14, 0.5).forEach(p => {
    if(Math.abs(p.x - CX) < 2.2) return;    // the spines stand there
    add(cyl(0.45, 0.45, LOBBY_TOP-TT, 12), precast, p.x, (TT+LOBBY_TOP)/2, p.z).name = 'lobby-column';
  });
  ell(LA+0.05, LB+0.05, TT+4.3, TT+4.7, alumDk, 64);           // mezzanine line
  // lobby entrance canopy facing the fountain
  {
    const x = CX + LA;
    add(box(4.6, 0.25, 6.0, 0.05), precast, x + 1.8, TT+3.6, 0).name = 'sky-lobby-canopy';
    for(const s of [-1,1]) add(cyl(0.12, 0.12, 3.5, 8), alumDk, x + 3.8, TT+1.75, s*2.6);
    for(const s of [-1,1]) add(box(0.18, 2.6, 1.0, 0.01), glassD, x + 0.12, TT+1.3, s*0.6);
  }
  // office floors: white precast band + recessed ribbon window + mullions
  ell(EA, EB, LOBBY_TOP, ROOF, glassT, 64).name = 'tower-glass';
  const mullPts = ellPts(EA+0.06, EB+0.06, 56, 0.5).filter(p => Math.abs(p.x - CX) > 1.9);
  for(let i=0;i<NF;i++){
    const y = LOBBY_TOP + i*FLR;
    ell(EA+BO, EB+BO, y, y+BAND, precast, 64).name = 'precast-band';
    const gh = FLR - BAND, gy = y + BAND + gh/2;
    mullPts.forEach(p => { const m = add(box(0.12, gh, 0.22, 0), alum, p.x, gy, p.z); m.rotation.y = p.rot; });
    // sill ledge under the glass on every floor
    ell(EA+0.18, EB+0.18, y+BAND, y+BAND+0.08, alumDk, 64);
  }
  // roof band + parapet
  const RB = ROOF + 1.5;
  ell(EA+BO, EB+BO, ROOF, RB, precast, 64).name = 'roof-band';
  const parapet = ell(EA+BO, EB+BO, RB, RB+1.1, new THREE.MeshStandardMaterial({color:precast.color, roughness:0.92, flatShading:true, side:THREE.DoubleSide}), 64, true);
  parapet.name = 'roof-parapet';
  ell(EA+0.1, EB+0.1, RB, RB+0.06, M(0x6d6f70), 64);   // roofing membrane
  // vertical precast spines at both narrow ends, full height
  for(const s of [-1,1]){
    const z0 = s*(EB - 0.9), z1 = s*(EB + BO + 0.75), zc = (z0+z1)/2, d = Math.abs(z1-z0);
    add(box(3.4, RB+2.6-TT, d, 0.08), precast, CX, (TT + RB + 2.6)/2, zc).name = 'spine';
    add(box(3.8, 0.4, d+0.3, 0.05), precast, CX, RB+2.8, zc);
    // stacked stair windows in the spine
    for(let i=0;i<NF;i++){
      const y = LOBBY_TOP + i*FLR + 2.4;
      add(box(0.9, 2.2, 0.08, 0.01), glassD, CX, y, z1 + s*0.03);
      add(box(1.1, 0.1, 0.2, 0.01), precast, CX, y - 1.15, z1 + s*0.08);
    }
    // aviation light on the spine top
    add(cyl(0.15, 0.15, 0.4, 8), red, CX, RB+3.2, zc);
  }
  // window-washing davit sockets around the roof edge
  ellPts(EA+BO-0.3, EB+BO-0.3, 22, 0.25).forEach(p => {
    if(Math.abs(p.x - CX) < 2.4) return;
    add(cyl(0.1, 0.1, 1.5, 6), alum, p.x, RB+0.75, p.z);
  });
  // building maintenance unit (gondola crane) on a track on the front roof
  {
    const bx = CX + 6.2, by = RB + 0.06;
    for(const s of [-1,1]) add(box(0.2, 0.15, 5.0, 0), steel, bx, by+0.075, s*0.8);
    add(box(1.6, 0.9, 2.2, 0.05), yellow, bx, by+0.6, 0).name = 'bmu';
    add(box(0.5, 2.6, 0.5, 0.04), yellow, bx, by+2.35, 0);
    add(box(4.2, 0.3, 0.3, 0.03), yellow, bx + 1.4, by+3.6, 0);
    add(cyl(0.03, 0.03, 1.4, 4), steel, bx + 3.4, by+2.8, 0);
    add(box(0.5, 0.5, 2.0, 0.03), alum, bx + 3.4, by+1.95, 0);
  }

  // ================= MECHANICAL CROWN =================
  const PA = 5.5, PB = 8.0, P0 = RB, P1 = RB + 8.0;
  ell(PA-0.1, PB-0.1, P0, P1, mech, 64).name = 'penthouse';
  for(let y = P0 + 0.5; y < P1 - 0.2; y += 0.5) ell(PA, PB, y, y + 0.18, louvre, 64, false);
  ell(PA+0.25, PB+0.25, P1, P1+0.9, precast, 64).name = 'crown-cap';
  ell(PA+0.05, PB+0.05, P0, P0+0.4, precast, 64);
  // team bands wrapping the two narrow ends of the crown
  for(const s of [-1,1]){
    for(let j=0;j<5;j++){
      const th0 = (s === 1 ? 0 : Math.PI) - 0.66 + j*0.268;
      const seg = add(new THREE.CylinderGeometry(1, 1, 2.4, 6, 1, true, th0, 0.24), team, CX, P0 + 5.0, 0);
      seg.scale.set(PA+0.08, 1, PB+0.08); seg.name = 'crown-team-band';
    }
  }
  // louvre doors on the front of the penthouse
  add(box(0.1, 2.4, 1.8, 0.01), alumDk, CX + PA + 0.02, P0 + 1.6, 0);
  // cooling towers on the crown roof
  const CT = P1 + 0.9;
  for(const s of [-1,1]){
    const zc = s*3.5;
    for(const x of [-1.6, 1.6]) for(const z of [-1.2, 1.2]) add(box(0.25, 0.5, 0.25, 0.02), steel, CX + x, CT+0.25, zc + z);
    add(box(4.4, 2.4, 3.0, 0.06), mechLt, CX, CT+1.7, zc).name = 'cooling-tower';
    for(let j=0;j<5;j++) for(const sx of [-1,1]) add(box(0.06, 0.12, 2.8, 0), alumDk, CX + sx*2.22, CT+0.9 + j*0.35, zc);
    add(box(4.5, 0.15, 3.1, 0.02), mech, CX, CT+2.95, zc);
    for(const x of [-1.05, 1.05]){
      add(cyl(0.95, 0.95, 0.9, 14), mechLt, CX + x, CT+3.45, zc).name = 'fan-stack';
      add(cyl(0.9, 0.9, 0.05, 14), dark, CX + x, CT+3.92, zc);
      for(let b=0;b<3;b++){ const bl = add(box(1.7, 0.03, 0.18, 0), steel, CX + x, CT+3.96, zc); bl.rotation.y = b*Math.PI/3; }
    }
    // condenser water pipes down to the roof
    add(cyl(0.18, 0.18, 2.0, 8), steel, CX + 2.4, CT+1.0, zc + s*0.8);
    add(box(0.6, 0.25, 0.25, 0.02), steel, CX + 2.15, CT+2.0, zc + s*0.8);
  }
  // service ladder + railing on crown roof edge
  for(const z of [-0.3, 0.3]) add(box(0.06, P1-P0, 0.06, 0), alum, CX - PA - 0.15, (P0+P1)/2, z);
  for(let y = P0 + 0.4; y < P1; y += 0.45) add(box(0.05, 0.05, 0.6, 0), alum, CX - PA - 0.15, y, 0);
  // communications mast with aviation light
  add(cyl(0.3, 0.4, 0.6, 10), mech, CX, CT+0.3, 0);
  add(cyl(0.12, 0.18, 7.5, 8), steel, CX, CT+4.35, 0).name = 'mast';
  for(const y of [3.2, 5.4]) add(box(1.4, 0.06, 0.06, 0), steel, CX, CT+y, 0);
  for(const y of [3.2, 5.4]) for(const s of [-1,1]) add(box(0.08, 0.7, 0.08, 0), alum, CX + s*0.68, CT+y+0.35, 0);
  add(cyl(0.16, 0.16, 0.3, 8), red, CX, CT+8.25, 0);
}});
