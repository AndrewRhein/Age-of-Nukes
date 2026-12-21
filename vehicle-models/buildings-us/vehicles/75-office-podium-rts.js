// Podium office tower (standalone RTS copy) — the same American mid-rise office tower as 'office-podium':
// a five-level open-deck parking podium with a street retail strip, a sky-lobby on the podium roof and an
// elliptical tower of ribbon windows between white precast bands, topped by a louvred mechanical crown with
// cooling towers. Standalone: the podium now fills most of the 36 m x 36 m lot and stands on a thin granite
// plinth with entrance steps; no street, trees, cars, benches or other dressing. +X = street front, +Z = right.
registerVehicle({ id:'office-podium-rts', name:'Podium office tower (standalone)', nation:'United States', role:'Large office building', build(K){
  const {THREE, paint, M, mats, root} = K;
  const team = mats.team;

  // ---------------- materials ----------------
  const precast  = paint(0xe6e2d8);   // white precast concrete bands
  const garage   = paint(0xb9b5ab);   // cast-in-place garage concrete
  const garageDk = paint(0x8f8c85);   // slab soffits / interior
  const curbC    = paint(0xa9a59c);
  const asphalt  = paint(0x3d3e40);
  const paver    = paint(0xc8b89a);   // terrace pavers
  const granite  = paint(0x3a3936);
  const graniteL = paint(0x5a5853);
  const membrane = M(0x6d6f70);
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
  const red = mats.red, lamp = mats.lamp, dark = mats.dark, steel = mats.steel;
  const awnC     = [paint(0x2f5a3c), paint(0x7a2f2c), paint(0x2c3e5c), paint(0x8a7a5c)];
  const signC    = [M(0xf0ece0), M(0x22262a), M(0xd8d2c0), M(0x30343a)];

  // ---------------- plinth (world) + building group ----------------
  // The plinth is 0.45 m high; the building group sits 0.3 m up so its local y = 0.15 is the plinth top.
  const PL = 0.45, OFF = PL - 0.15;
  const B = new THREE.Group(); B.position.y = OFF; root.add(B);
  const K0 = K;
  const add = (g, m, x=0, y=0, z=0, p=B) => K0.add(g, m, x, y, z, p);
  const box = K0.box, cyl = K0.cyl;
  const extrude = (pts, d, m, z=0, p=B, bev) => K0.extrude(pts, d, m, z, p, bev);
  const frustum = (b, t, y0, y1, m, p=B) => K0.frustum(b, t, y0, y1, m, p);

  // ---------------- key dimensions ----------------
  const PX0 = -16.6, PX1 = 15.8, PZ = 16.8;               // podium footprint (32.4 x 33.6 = 84% of the lot)
  const LV = [0.15, 5.15, 8.15, 11.15, 14.15, 17.15];     // floor tops: ground, L2..L5, roof terrace (local)
  const SLAB = 0.35, SP_UP = 1.05;
  const FRONT_Z = [-16.8, -10.5, -3.5, 3.5, 10.5, 16.8];  // column lines on front / rear faces
  const SIDE_X  = [-16.6, -8.8, -0.8, 7.2, 15.8];         // column lines on side faces
  const CX = -2, CZ = 0, EA = 8.5, EB = 12.5;             // tower ellipse
  const T0 = LV[5], LOBBY_TOP = T0 + 8, FLR = 4.0, NF = 23, BAND = 1.3, BO = 0.35;
  const ROOF = LOBBY_TOP + NF*FLR;

  function ell(a, b, y0, y1, mat, seg=64, open=false, cx=CX, cz=CZ){
    const m = add(new THREE.CylinderGeometry(1, 1, y1-y0, seg, 1, open), mat, cx, (y0+y1)/2, cz);
    m.scale.set(a, 1, b); return m;
  }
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

  // ================= PLINTH =================
  {
    const P0X = -17.4, P1X = 17.0, PZL = 17.4;
    const pl = K0.add(box(P1X-P0X, PL, 2*PZL, 0.05), granite, (P0X+P1X)/2, PL/2, 0); pl.name = 'plinth';
    // light granite coping band round the top edge
    K0.add(box(0.3, 0.08, 2*PZL, 0.02), graniteL, P1X-0.15, PL+0.02, 0);
    K0.add(box(0.3, 0.08, 2*PZL, 0.02), graniteL, P0X+0.15, PL+0.02, 0);
    for(const s of [-1,1]) K0.add(box(P1X-P0X-0.6, 0.08, 0.3, 0.02), graniteL, (P0X+P1X)/2, PL+0.02, s*(PZL-0.15));
    // plinth joint lines on the faces
    for(let z=-15; z<=15.1; z+=3){ K0.add(box(0.04, PL-0.1, 0.05, 0), graniteL, P1X+0.005, PL/2, z); K0.add(box(0.04, PL-0.1, 0.05, 0), graniteL, P0X-0.005, PL/2, z); }
    for(let x=-15; x<=15.1; x+=3) for(const s of [-1,1]){ if(s===1 && x>-9 && x<1) continue; K0.add(box(0.05, PL-0.1, 0.04, 0), graniteL, x, PL/2, s*(PZL+0.005)); }
    // broad entrance steps in front of the lobby and at each shop door, 3 treads to the ground
    const steps = (zc, w) => { for(let j=0;j<3;j++){ const d = 1.0 - j*0.33; K0.add(box(d, PL-j*0.15, w, 0.02), graniteL, P1X + d/2 - 0.02, (PL-j*0.15)/2, zc).name = j ? 'step' : 'entrance-steps'; } };
    steps(0, 8.2);
    // garage entry ramp (right side) and rear service steps
    const ramp = K0.add(new THREE.BoxGeometry(7.0, 0.12, Math.hypot(0.62, PL)), asphalt, -4.8, PL/2, PZL + 0.29);
    ramp.rotation.x = Math.atan2(PL, 0.62); ramp.name = 'garage-ramp';
    for(const s of [-1,1]){ const kb = K0.add(new THREE.BoxGeometry(0.25, 0.2, Math.hypot(0.62, PL)), curbC, -4.8 + s*3.6, PL/2+0.06, PZL + 0.29); kb.rotation.x = ramp.rotation.x; }
    for(const s of [-1,1]) for(let j=0;j<2;j++){ const d = 0.6 - j*0.3; K0.add(box(d, PL-(j+1)*0.15, 1.6, 0.02), graniteL, P0X - d/2 + 0.02, (PL-(j+1)*0.15)/2, s*14.0); }
    // shop door steps
    [-13.65, -7.0, 7.0, 13.65].forEach(z => { for(let j=0;j<3;j++){ const d = 1.0 - j*0.33; K0.add(box(d, PL-j*0.15, 1.8, 0.02), graniteL, P1X + d/2 - 0.02, (PL-j*0.15)/2, z); } });
  }

  // ================= PODIUM STRUCTURE =================
  const HX0 = -14, HX1 = 2, HZ0 = -3, HZ1 = 2;
  for(let k=1;k<=5;k++){
    const y = LV[k] - SLAB/2;
    if(k < 5){
      add(box(PX1-PX0, SLAB, PZ+HZ0, 0.02), garageDk, (PX0+PX1)/2, y, (-PZ+HZ0)/2);
      add(box(PX1-PX0, SLAB, PZ-HZ1, 0.02), garageDk, (PX0+PX1)/2, y, (PZ+HZ1)/2);
      add(box(HX0-PX0, SLAB, HZ1-HZ0, 0.02), garageDk, (PX0+HX0)/2, y, (HZ0+HZ1)/2);
      add(box(PX1-HX1, SLAB, HZ1-HZ0, 0.02), garageDk, (HX1+PX1)/2, y, (HZ0+HZ1)/2);
    } else add(box(PX1-PX0, SLAB, 2*PZ, 0.02), garageDk, (PX0+PX1)/2, y, 0).name = 'podium-roof';
  }
  // ground floor slab of the garage (concrete over the plinth)
  add(box(PX1-PX0-0.2, 0.04, 2*PZ-0.2, 0.01), garage, (PX0+PX1)/2, 0.17, 0).name = 'ground-floor';
  // ramps between levels
  for(let k=1;k<=4;k++){
    const dy = LV[k]-LV[k-1], run = HX1-HX0, len = Math.hypot(run, dy), up = (k % 2) ? -1 : 1;
    const r = add(box(len, 0.3, HZ1-HZ0-0.4, 0.02), garage, (HX0+HX1)/2, (LV[k]+LV[k-1])/2 - 0.15, (HZ0+HZ1)/2);
    r.rotation.z = up * Math.atan2(dy, run);
    for(const s of [-1,1]) { const c = add(box(len, 0.25, 0.2, 0.02), garage, (HX0+HX1)/2, (LV[k]+LV[k-1])/2 + 0.1, (HZ0+HZ1)/2 + s*((HZ1-HZ0)/2-0.3)); c.rotation.z = r.rotation.z; }
  }
  // perimeter + interior columns
  const colH = (k) => [LV[k], LV[k+1]-SLAB];
  const perimCols = [];
  FRONT_Z.forEach(z => { const zz = z===PZ? z-0.3 : z===-PZ? z+0.3 : z; perimCols.push([PX1-0.3, zz]); perimCols.push([PX0+0.3, zz]); });
  SIDE_X.slice(1,-1).forEach(x => { perimCols.push([x, PZ-0.3]); perimCols.push([x, -PZ+0.3]); });
  for(let k=0;k<5;k++){
    const [y0, y1] = colH(k);
    perimCols.forEach(([x,z]) => add(box(0.6, y1-y0, 0.6, 0.03), garage, x, (y0+y1)/2, z));
    for(const x of [-8.8, -0.8, 7.2]) for(const z of [-10.5, -3.5, 3.5, 10.5]){
      if(k === 0 && x === 7.2) continue;   // retail zone at grade
      add(box(0.6, y1-y0, 0.6, 0.03), garage, x, (y0+y1)/2, z);
      // column guard paint band
      add(box(0.64, 0.5, 0.64, 0.01), yellow, x, y0+0.3, z);
    }
  }
  // parking stall lines, wheel stops and deck lights on every level (painted on the decks)
  for(let k=0;k<5;k++){
    const y = LV[k] + (k === 0 ? 0.035 : 0.006);
    for(const s of [-1,1]){
      for(let x = -13.8; x <= (k === 0 ? 5.6 : 13.4); x += 2.6){
        if(k === 0 && s === 1 && x > -9.4 && x < 0) continue;     // entry lanes
        add(box(0.1, 0.012, 5.0, 0), white, x, y, s*(PZ-2.9));
        if(x + 1.3 < (k === 0 ? 5.6 : 13.4)) add(box(1.5, 0.12, 0.18, 0.02), curbC, x + 1.3, y + 0.06, s*(PZ-1.0));
      }
    }
    if(k > 0) for(let z = -11.7; z <= 11.71; z += 2.6){ add(box(5.0, 0.012, 0.1, 0), white, PX1-2.9, y, z); if(Math.abs(z) < 11) add(box(5.0, 0.012, 0.1, 0), white, PX0+2.9, y, z); }
    // drive-aisle arrows
    for(const x of [-10, -2, 6]) add(box(1.4, 0.012, 0.22, 0), white, x, y, -7.0);
    if(k < 5){
      const soff = LV[k+1]-SLAB-0.04;
      for(let z = -11.7; z <= 11.71; z += 5.2) add(box(1.6, 0.06, 0.4, 0), lamp, PX1-2.0, soff, z);
      for(let x = -11.5; x <= 13; x += 5.2) for(const s of [-1,1]) add(box(0.4, 0.06, 1.6, 0), lamp, x, soff, s*(PZ-2.0));
    }
  }

  // ---- precast spandrels (segmented per bay) ----
  function spandrelRow(k, face){
    const y0 = LV[k]-SLAB, y1 = LV[k] + (k === 5 ? 1.2 : SP_UP), yc = (y0+y1)/2, h = y1-y0;
    if(face === 'F' || face === 'R'){
      const x = face === 'F' ? PX1+0.125 : PX0-0.125, sx = face === 'F' ? 1 : -1;
      for(let i=0;i<FRONT_Z.length-1;i++){
        const z0 = FRONT_Z[i], z1 = FRONT_Z[i+1], w = z1-z0 - 0.08 + (i===0||i===FRONT_Z.length-2 ? 0.25 : 0);
        const zc = (z0+z1)/2 + (i===0 ? -0.125 : i===FRONT_Z.length-2 ? 0.125 : 0);
        add(box(0.25, h, w, 0.04), precast, x, yc, zc);
        add(box(0.42, 0.1, w, 0.02), precast, x - sx*0.08, y1+0.05, zc);
        // reveal groove along the panel
        add(box(0.04, 0.06, w-0.4, 0), garage, x + sx*0.13, yc - 0.15, zc);
        // team band across the two upper parking levels on the rear face too
        if(k === 3 || k === 4) add(box(0.05, 0.55, w-0.7, 0.01), team, x + sx*0.15, yc+0.05, zc).name = 'team-band';
      }
    } else {
      const s = face === 'Rt' ? 1 : -1, z = s*(PZ+0.125);
      for(let i=0;i<SIDE_X.length-1;i++){
        const x0 = SIDE_X[i], x1 = SIDE_X[i+1], w = x1-x0 - 0.08, xc = (x0+x1)/2;
        add(box(w, h, 0.25, 0.04), precast, xc, yc, z);
        add(box(w, 0.1, 0.42, 0.02), precast, xc, y1+0.05, z - s*0.08);
        add(box(w-0.4, 0.06, 0.04, 0), garage, xc, yc - 0.2, z + s*0.13);
        if(k === 3 || k === 4) add(box(w-0.7, 0.55, 0.05, 0.01), team, xc, yc+0.05, z + s*0.15).name = 'team-band';
      }
    }
  }
  for(let k=1;k<=5;k++){ spandrelRow(k,'F'); spandrelRow(k,'R'); spandrelRow(k,'L'); spandrelRow(k,'Rt'); }
  // open-deck cable barrier rails between the spandrels (on the open levels)
  for(let k=1;k<5;k++){
    const yb = LV[k] + SP_UP + 0.1 + 0.25;
    for(const s of [-1,1]) add(box(PX1-PX0-0.8, 0.04, 0.04, 0), steel, (PX0+PX1)/2, yb, s*(PZ+0.02));
    add(box(0.04, 0.04, 2*PZ-0.8, 0), steel, PX0-0.02, yb, 0);
  }

  // ---- stair / elevator cores at the two rear corners ----
  for(const s of [-1,1]){
    const zc = s*(PZ-1.6), xc = PX0+1.5, top = LV[5] + 3.6;
    add(box(3.8, top-0.15, 4.0, 0.06), precast, xc, (top+0.15)/2, zc).name = 'stair-core';
    add(box(4.0, 0.25, 4.2, 0.04), precast, xc, top+0.12, zc);
    add(box(0.08, top-2.2, 1.1, 0.02), glassD, xc-1.93, (top+1.2)/2+0.4, zc);
    add(box(1.1, top-2.2, 0.08, 0.02), glassD, xc+0.2, (top+1.2)/2+0.4, zc + s*2.03);
    for(let k=1;k<=5;k++){
      add(box(0.18, 0.18, 1.3, 0.02), precast, xc-1.95, LV[k]+0.6, zc);
      add(box(1.3, 0.18, 0.18, 0.02), precast, xc+0.2, LV[k]+0.6, zc + s*2.05);
    }
    // team band round the top of each core
    add(box(0.06, 0.6, 3.2, 0.01), team, xc-1.93, top-0.8, zc).name = 'core-team-band';
    add(box(3.2, 0.6, 0.06, 0.01), team, xc, top-0.8, zc + s*2.03);
    // rear steel door, terrace door + light, overrun, roof vent, downpipe
    add(box(0.08, 2.2, 1.0, 0.01), alumDk, xc-1.93, 1.25, zc - s*1.2);
    add(box(0.25, 0.15, 0.2, 0.02), lamp, xc-2.0, 2.65, zc - s*1.2);
    add(box(1.0, 2.2, 0.08, 0.01), alumDk, xc+0.8, LV[5]+1.25, zc - s*2.03);
    add(box(0.25, 0.15, 0.2, 0.02), lamp, xc+0.8, LV[5]+2.6, zc - s*2.1);
    add(box(2.0, 1.4, 2.2, 0.04), precast, xc-0.5, top+0.95, zc);
    add(box(0.5, 0.4, 0.5, 0.03), mech, xc+0.9, top+0.45, zc + s*0.8);
    add(cyl(0.1, 0.1, top-0.2, 6), alumDk, xc-1.98, top/2+0.1, zc + s*1.6);
    add(box(0.3, 0.2, 0.3, 0.02), alumDk, xc-1.98, top-0.05, zc + s*1.6);
  }

  // ================= GROUND LEVEL: RETAIL STRIP (front) =================
  const RX = 7.8;                                  // retail back wall line
  const shops = [[-16.8,-10.5],[-10.5,-3.5],[3.5,10.5],[10.5,16.8]];
  shops.forEach(([z0,z1], i) => {
    const zc = (z0+z1)/2, w = z1-z0-0.6, xf = PX1-0.35;
    add(box(0.3, 0.5, w, 0.02), granite, xf, 0.4, zc);
    add(box(0.12, 3.25, w, 0.01), glassL, xf, 0.65+1.625, zc);
    add(box(0.18, 0.12, w, 0.01), alumDk, xf+0.02, 3.95, zc);
    add(box(0.12, 0.85, w, 0.01), glassD, xf, 4.4, zc);
    add(box(0.35, 0.95, w+0.1, 0.03), garage, PX1-0.17, 4.33, zc);
    add(box(0.12, 0.6, w*0.62, 0.02), signC[i], PX1+0.06, 4.35, zc);
    add(box(0.06, 0.4, w*0.5, 0.01), signC[(i+1)%4], PX1+0.13, 4.35, zc);
    const nm = 4;
    for(let m=1;m<nm;m++) add(box(0.16, 3.3, 0.1, 0), alumDk, xf+0.03, 0.65+1.65, z0+0.3 + m*w/nm);
    const dz = [-13.65, -7.0, 7.0, 13.65][i];
    add(box(0.16, 2.45, 1.3, 0.01), alumDk, xf+0.05, 0.15+1.225, dz);
    add(box(0.17, 2.3, 1.1, 0.01), glassD, xf+0.06, 0.15+1.17, dz);
    add(box(0.06, 0.5, 0.05, 0), alum, xf+0.17, 1.2, dz-0.4);
    // awning (sloped fabric with valance) on brackets
    const aw = extrude([[0,0],[1.2,-0.5],[1.2,-0.8],[1.12,-0.8],[1.12,-0.55],[0,-0.1]], w-0.3, awnC[i], zc, B, 0.02);
    aw.position.set(PX1+0.01, 3.85, zc);
    for(const s of [-1,1]) { const b = add(box(1.2, 0.06, 0.06, 0), alumDk, PX1+0.58, 3.6, zc + s*(w/2-0.4)); b.rotation.z = -0.38; }
    // gooseneck sign lights
    for(const s of [-1,1]){
      add(box(0.45, 0.05, 0.05, 0), alumDk, PX1+0.25, 4.95, zc + s*w*0.25);
      add(box(0.18, 0.1, 0.22, 0.02), lamp, PX1+0.45, 4.9, zc + s*w*0.25);
    }
  });
  // corner shops wrap round the sides with glass
  for(const s of [-1,1]){
    const z = s*(PZ-0.35), cx = 11.7, w = 7.4;
    add(box(w, 0.5, 0.3, 0.02), granite, cx, 0.4, z);
    add(box(w, 3.25, 0.12, 0.01), glassL, cx, 2.275, z);
    add(box(w, 0.12, 0.18, 0.01), alumDk, cx, 3.95, z + s*0.02);
    add(box(w, 0.85, 0.12, 0.01), glassD, cx, 4.4, z);
    add(box(w+0.1, 0.95, 0.35, 0.03), garage, cx, 4.33, s*(PZ-0.17));
    add(box(w*0.5, 0.5, 0.1, 0.02), signC[s>0?2:1], cx, 4.35, s*(PZ+0.05));
    for(let m=1;m<5;m++) add(box(0.1, 3.3, 0.16, 0), alumDk, cx - w/2 + m*w/5, 2.3, z + s*0.03);
    // back-of-house wall with louvre and service door in the next bay
    add(box(8.3, 4.6, 0.3, 0.03), garage, 3.65, 2.45, s*(PZ-0.2));
    add(box(1.0, 2.2, 0.08, 0.01), alumDk, 6.0, 1.25, s*(PZ-0.02));
    add(box(0.25, 0.15, 0.2, 0.02), lamp, 6.0, 2.65, s*(PZ+0.05));
    add(box(2.2, 1.0, 0.08, 0.01), louvre, 1.5, 3.4, s*(PZ-0.02));
    for(let j=0;j<4;j++) add(box(2.1, 0.06, 0.06, 0), alumDk, 1.5, 3.05 + j*0.24, s*(PZ+0.02));
    // utility meter panel and conduit
    add(box(1.2, 1.0, 0.18, 0.02), mechLt, 3.6, 1.4, s*(PZ+0.04));
    add(cyl(0.05, 0.05, 2.6, 6), alumDk, 3.2, 3.2, s*(PZ+0.04));
  }
  add(box(0.3, 4.65, 2*PZ-0.6, 0.03), garage, RX, 2.45, 0);

  // ---- tower street lobby in the centre bay ----
  {
    const zc = 0, w = 6.4, xf = PX1-0.4;
    add(box(0.12, 4.4, w, 0.01), glassL, xf, 0.15+2.2, zc);
    for(let m=-3;m<=3;m++) add(box(0.18, 4.4, 0.12, 0), alumDk, xf+0.04, 2.35, zc + m*w/7);
    add(box(0.3, 0.3, w+0.2, 0.02), alumDk, xf+0.05, 4.62, zc);
    add(cyl(1.25, 1.25, 2.6, 16), glassD, xf-0.9, 1.45, zc).name = 'revolving-door';
    add(cyl(1.32, 1.32, 0.25, 16), alumDk, xf-0.9, 2.85, zc);
    for(const s of [-1,1]) add(box(0.16, 2.4, 1.0, 0.01), alumDk, xf+0.06, 1.35, zc + s*2.3);
    // cantilevered entrance canopy with tie-rods to the spandrel
    add(box(1.9, 0.2, 7.6, 0.04), alumDk, PX1+0.95, 4.55, zc).name = 'lobby-canopy';
    add(box(1.8, 0.04, 7.4, 0.01), glassL, PX1+0.95, 4.67, zc);
    for(const s of [-1,1]){ const r = add(box(2.3, 0.06, 0.06, 0), steel, PX1+0.9, 5.2, zc + s*3.4); r.rotation.z = -0.5; }
    for(let j=0;j<4;j++) add(box(0.06, 0.04, 7.4, 0), steel, PX1+0.25 + j*0.5, 4.71, zc);
    add(box(0.1, 0.6, 3.2, 0.01), dark, PX1+0.1, 6.4, zc).name = 'address-panel';
    for(let d=0;d<4;d++) add(box(0.04, 0.4, 0.3, 0), white, PX1+0.17, 6.4, zc - 0.9 + d*0.6);
  }

  // ================= GROUND LEVEL: SIDES / GARAGE =================
  for(const s of [-1,1]){
    for(const [x0,x1] of [[-16.6,-8.8],[-8.8,-0.8]]){
      if(s === 1 && x0 === -8.8) continue;               // vehicle entrance
      add(box(x1-x0-0.6, 1.0, 0.25, 0.03), garage, (x0+x1)/2, 0.65, s*(PZ-0.12));
    }
  }
  for(const [z0,z1] of [[-10.5,-3.5],[-3.5,3.5],[3.5,10.5]]) add(box(0.25, 1.0, z1-z0-0.6, 0.03), garage, PX0+0.12, 0.65, (z0+z1)/2);
  // wall-pack lights on the outer columns at grade
  perimCols.forEach(([x,z]) => { if(x > RX) return; add(box(0.3, 0.22, 0.3, 0.02), lamp, x, 3.6, z + (Math.abs(z) > PZ-1 ? Math.sign(z)*0.38 : 0) ); });

  // ---- vehicle entrance (right side, middle bay) ----
  {
    const zf = PZ, xe = -4.8;
    add(box(7.0, 0.03, 6.0, 0.01), asphalt, xe, 0.2, 13.8);
    add(box(0.9, 0.18, 4.6, 0.04), curbC, xe, 0.28, 13.6);
    add(box(0.5, 1.4, 0.45, 0.04), mechLt, xe, 1.07, 15.0).name = 'ticket-machine';
    add(box(0.12, 0.3, 0.3, 0.02), dark, xe+0.3, 1.33, 15.0);
    add(box(0.6, 0.08, 0.55, 0.01), alumDk, xe, 1.81, 15.0);
    for(const s of [-1,1]){
      const gx = xe + s*0.25;
      add(box(0.35, 1.05, 0.35, 0.03), yellow, gx, 0.89, 13.8);
      add(box(3.0, 0.08, 0.08, 0), white, gx + s*1.65, 1.2, 13.8).name = 'barrier-arm';
      for(let j=0;j<3;j++) add(box(0.3, 0.09, 0.09, 0), red, gx + s*(0.6 + j*0.9), 1.2, 13.8);
      add(box(1.6, 0.012, 0.2, 0), white, xe + s*1.8, 0.222, 15.8);
    }
    add(box(4.0, 0.9, 0.12, 0.02), M(0x1f4a8a), xe, 6.1, zf + 0.33).name = 'parking-sign';
    add(box(0.2, 0.62, 0.04, 0), white, xe-1.0, 6.1, zf+0.41);
    add(box(0.45, 0.12, 0.04, 0), white, xe-0.8, 6.35, zf+0.41);
    add(box(0.45, 0.12, 0.04, 0), white, xe-0.8, 6.05, zf+0.41);
    add(box(0.12, 0.3, 0.04, 0), white, xe-0.55, 6.2, zf+0.41);
    for(let j=0;j<5;j++) add(box(0.4, 0.14, 0.04, 0), white, xe+0.1 + j*0.48, 6.1, zf+0.41);
    add(box(6.4, 0.22, 0.22, 0.02), yellow, xe, 4.3, zf-0.3).name = 'clearance-bar';
    for(let j=0;j<6;j++) add(box(0.4, 0.23, 0.23, 0), dark, xe-2.7 + j*1.08, 4.3, zf-0.3);
    for(const s of [-1,1]) add(cyl(0.03, 0.03, 0.55, 6), steel, xe + s*2.8, 4.63, zf-0.3);
  }

  // ================= PODIUM ROOF: SKY-LOBBY TERRACE (built-in features only) =================
  const TY = LV[5];
  add(box(PX1-PX0-0.4, 0.1, 2*PZ-0.4, 0.01), paver, (PX0+PX1)/2, TY+0.05, 0).name = 'terrace-pavers';
  const TT = TY + 0.1;
  for(let x=8; x<=14.5; x+=1.5) add(box(0.04, 0.01, 30, 0), garage, x, TT+0.005, 0);
  for(let z=-14; z<=14.1; z+=2) add(box(7.6, 0.01, 0.04, 0), garage, 11.0, TT+0.005, z);
  // long ridge skylights over the retail strip, framed in aluminium
  for(const s of [-1,1]){
    const zc = s*9.5;
    add(box(5.2, 0.4, 6.6, 0.04), precast, 11.6, TT+0.2, zc);
    frustum([[9.1,zc-3.2],[14.1,zc-3.2],[14.1,zc+3.2],[9.1,zc+3.2]], [[11.5,zc-3.2],[11.7,zc-3.2],[11.7,zc+3.2],[11.5,zc+3.2]], TT+0.4, TT+1.5, glassL).name = 'skylight';
    for(let j=0;j<=6;j++){
      const z = zc - 3.15 + j*1.05;
      for(const sx of [-1,1]){ const r = add(box(2.75, 0.06, 0.06, 0), alum, 11.6 + sx*1.25, TT+0.95, z); r.rotation.z = sx * -Math.atan2(1.1, 2.45); }
    }
    add(box(0.3, 0.1, 6.5, 0), alum, 11.6, TT+1.52, zc);
  }
  // rooftop units (garage + retail HVAC) along the rear of the terrace
  function rtu(x, z, rot){
    const g = new THREE.Group(); g.position.set(x, TT, z); g.rotation.y = rot; B.add(g);
    add(box(2.6, 0.2, 1.6, 0.02), steel, 0, 0.1, 0, g);
    add(box(2.4, 1.2, 1.4, 0.05), mechLt, 0, 0.8, 0, g).name = 'rtu';
    for(let j=0;j<4;j++) add(box(0.05, 0.9, 1.3, 0), alumDk, -1.21, 0.75, 0, g), add(box(0.3, 0.9, 0.03, 0), alumDk, -0.9 + j*0.6, 0.75, 0.71, g);
    for(const sx of [-0.55, 0.55]){ add(cyl(0.45, 0.45, 0.12, 12), dark, sx, 1.46, 0, g); add(cyl(0.1, 0.1, 0.06, 8), steel, sx, 1.54, 0, g); }
    add(box(0.5, 0.5, 0.5, 0.02), mech, 1.0, 0.45, -0.95, g);
    return g;
  }
  rtu(-13.6, -4.2, 0); rtu(-13.6, 4.2, 0); rtu(-13.6, 0, 0);
  for(const s of [-1,1]) rtu(3.2, s*14.3, Math.PI/2);
  // garage exhaust shafts with louvred heads
  for(const s of [-1,1]){
    const x = -8.5, z = s*14.6;
    add(box(1.6, 2.2, 1.6, 0.05), precast, x, TT+1.1, z).name = 'exhaust-shaft';
    add(box(1.8, 0.15, 1.8, 0.03), precast, x, TT+2.27, z);
    for(let j=0;j<4;j++) for(const sx of [-1,1]) add(box(0.05, 0.08, 1.4, 0), alumDk, x + sx*0.82, TT+0.9 + j*0.3, z);
  }
  // terrace wall lights on the spandrel cap (inside face)
  for(let z=-14; z<=14.1; z+=4) add(box(0.2, 0.18, 0.3, 0.02), lamp, PX1-0.05, TY+1.0, z);
  // guard rail on top of the roof parapet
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
  const LA = EA - 1.3, LB = EB - 1.3;
  ell(LA, LB, TT, LOBBY_TOP, glassL, 64).name = 'sky-lobby-glass';
  ell(LA+0.2, LB+0.2, TT, TT+0.3, granite, 64);
  ellPts(LA+0.1, LB+0.1, 40, 0.5).forEach(p => {
    if(Math.abs(p.x - CX) < 2.2 && Math.abs(p.z) > 9) return;
    const m = add(box(0.12, LOBBY_TOP-TT-0.4, 0.3, 0), alumDk, p.x, (TT+LOBBY_TOP)/2, p.z); m.rotation.y = p.rot;
  });
  ellPts(EA, EB, 14, 0.5).forEach(p => {
    if(Math.abs(p.x - CX) < 2.2) return;
    add(cyl(0.45, 0.45, LOBBY_TOP-TT, 12), precast, p.x, (TT+LOBBY_TOP)/2, p.z).name = 'lobby-column';
    add(cyl(0.6, 0.6, 0.3, 12), precast, p.x, TT+0.15, p.z);
  });
  ell(LA+0.05, LB+0.05, TT+4.3, TT+4.7, alumDk, 64);
  {
    const x = CX + LA;
    add(box(4.6, 0.25, 6.0, 0.05), precast, x + 1.8, TT+3.6, 0).name = 'sky-lobby-canopy';
    for(const s of [-1,1]) add(cyl(0.12, 0.12, 3.5, 8), alumDk, x + 3.8, TT+1.75, s*2.6);
    for(const s of [-1,1]) add(box(0.18, 2.6, 1.0, 0.01), glassD, x + 0.12, TT+1.3, s*0.6);
    add(box(4.4, 0.08, 0.3, 0), team, x + 1.8, TT+3.6, 3.0).name = 'canopy-team-band';
    add(box(4.4, 0.08, 0.3, 0), team, x + 1.8, TT+3.6, -3.0);
  }
  ell(EA, EB, LOBBY_TOP, ROOF, glassT, 64).name = 'tower-glass';
  const mullPts = ellPts(EA+0.06, EB+0.06, 56, 0.5).filter(p => Math.abs(p.x - CX) > 1.9);
  for(let i=0;i<NF;i++){
    const y = LOBBY_TOP + i*FLR;
    ell(EA+BO, EB+BO, y, y+BAND, precast, 64).name = 'precast-band';
    const gh = FLR - BAND, gy = y + BAND + gh/2;
    mullPts.forEach(p => { const m = add(box(0.12, gh, 0.22, 0), alum, p.x, gy, p.z); m.rotation.y = p.rot; });
    ell(EA+0.18, EB+0.18, y+BAND, y+BAND+0.08, alumDk, 64);
    ell(EA+BO+0.1, EB+BO+0.1, y+BAND-0.14, y+BAND, precast, 64).name = 'band-nose';
    ell(EA+0.1, EB+0.1, y+BAND+0.78, y+BAND+0.84, alumDk, 64).name = 'transom';
  }
  const RB = ROOF + 1.5;
  ell(EA+BO, EB+BO, ROOF, RB, precast, 64).name = 'roof-band';
  const parapet = ell(EA+BO, EB+BO, RB, RB+1.1, new THREE.MeshStandardMaterial({color:precast.color, roughness:0.92, flatShading:true, side:THREE.DoubleSide}), 64, true);
  parapet.name = 'roof-parapet';
  ell(EA+0.1, EB+0.1, RB, RB+0.06, membrane, 64);
  for(const s of [-1,1]){
    const z0 = s*(EB - 0.9), z1 = s*(EB + BO + 0.75), zc = (z0+z1)/2, d = Math.abs(z1-z0);
    add(box(3.4, RB+2.6-TT, d, 0.08), precast, CX, (TT + RB + 2.6)/2, zc).name = 'spine';
    add(box(3.8, 0.4, d+0.3, 0.05), precast, CX, RB+2.8, zc);
    for(let i=0;i<NF;i++){
      const y = LOBBY_TOP + i*FLR + 2.4;
      add(box(0.9, 2.2, 0.08, 0.01), glassD, CX, y, z1 + s*0.03);
      add(box(1.1, 0.1, 0.2, 0.01), precast, CX, y - 1.15, z1 + s*0.08);
    }
    // team band down the outer face at the top of each spine
    add(box(2.6, 1.0, 0.06, 0.01), team, CX, RB+1.2, z1 + s*0.03).name = 'spine-team-band';
    add(cyl(0.15, 0.15, 0.4, 8), red, CX, RB+3.2, zc);
  }
  ellPts(EA+BO-0.3, EB+BO-0.3, 22, 0.25).forEach(p => {
    if(Math.abs(p.x - CX) < 2.4) return;
    add(cyl(0.1, 0.1, 1.5, 6), alum, p.x, RB+0.75, p.z);
  });
  {
    const bx = CX + 6.2, by = RB + 0.06;
    for(const s of [-1,1]) add(box(0.2, 0.15, 5.0, 0), steel, bx, by+0.075, s*0.8);
    add(box(1.6, 0.9, 2.2, 0.05), yellow, bx, by+0.6, 0).name = 'bmu';
    add(box(0.5, 2.6, 0.5, 0.04), yellow, bx, by+2.35, 0);
    add(box(4.2, 0.3, 0.3, 0.03), yellow, bx + 1.4, by+3.6, 0);
    add(cyl(0.03, 0.03, 1.4, 4), steel, bx + 3.4, by+2.8, 0);
    add(box(0.5, 0.5, 2.0, 0.03), alum, bx + 3.4, by+1.95, 0);
  }

  // aviation obstruction lights on the tower parapet, roof hatches
  ellPts(EA+BO-0.05, EB+BO-0.05, 10, 0.1).forEach(p => {
    if(Math.abs(p.x - CX) < 2.6 || p.x > CX + 4.5) return;
    add(box(0.3, 0.15, 0.3, 0.02), alumDk, p.x, RB+1.17, p.z);
    add(cyl(0.11, 0.11, 0.22, 8), red, p.x, RB+1.35, p.z).name = 'obstruction-light';
  });
  for(const s of [-1,1]){
    add(box(1.0, 0.5, 1.0, 0.03), mech, CX - 4.6, RB+0.31, s*5.0).name = 'roof-hatch';
    add(box(1.15, 0.08, 1.15, 0.02), mechLt, CX - 4.6, RB+0.6, s*5.0);
  }
  // precast piers on the podium parapet at the column lines
  {
    const py = TY + 1.3 + 0.18;
    FRONT_Z.forEach(z => { const zz = Math.max(-PZ+0.2, Math.min(PZ-0.2, z)); add(box(0.75, 0.36, 0.75, 0.04), precast, PX1+0.05, py, zz).name = 'parapet-pier'; if(Math.abs(z) < PZ) add(box(0.75, 0.36, 0.75, 0.04), precast, PX0-0.05, py, zz); });
    SIDE_X.slice(1,-1).forEach(x => { for(const s of [-1,1]) add(box(0.75, 0.36, 0.75, 0.04), precast, x, py, s*(PZ+0.05)); });
  }
  // rainwater leaders down the two front corners of the podium
  for(const s of [-1,1]){
    const x = PX1+0.15, z = s*(PZ+0.36);
    add(cyl(0.11, 0.11, TY+1.0, 8), alumDk, x, (TY+1.0)/2 + 0.15, z).name = 'downpipe';
    add(box(0.35, 0.3, 0.35, 0.02), alumDk, x, TY+1.1, z);
    for(let k=1;k<=5;k++) add(box(0.3, 0.08, 0.3, 0), steel, x, LV[k]-0.5, z);
  }

  // ================= MECHANICAL CROWN =================
  const PA = 5.5, PB = 8.0, P0 = RB, P1 = RB + 8.0;
  ell(PA-0.1, PB-0.1, P0, P1, mech, 64).name = 'penthouse';
  for(let y = P0 + 0.5; y < P1 - 0.2; y += 0.5) ell(PA, PB, y, y + 0.18, louvre, 64, false);
  ell(PA+0.25, PB+0.25, P1, P1+0.9, precast, 64).name = 'crown-cap';
  ell(PA+0.05, PB+0.05, P0, P0+0.4, precast, 64);
  for(const s of [-1,1]){
    for(let j=0;j<5;j++){
      const th0 = (s === 1 ? 0 : Math.PI) - 0.66 + j*0.268;
      const seg = add(new THREE.CylinderGeometry(1, 1, 2.4, 6, 1, true, th0, 0.24), team, CX, P0 + 5.0, 0);
      seg.scale.set(PA+0.08, 1, PB+0.08); seg.name = 'crown-team-band';
    }
  }
  add(box(0.1, 2.4, 1.8, 0.01), alumDk, CX + PA + 0.02, P0 + 1.6, 0);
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
    add(cyl(0.18, 0.18, 2.0, 8), steel, CX + 2.4, CT+1.0, zc + s*0.8);
    add(box(0.6, 0.25, 0.25, 0.02), steel, CX + 2.15, CT+2.0, zc + s*0.8);
  }
  for(const z of [-0.3, 0.3]) add(box(0.06, P1-P0, 0.06, 0), alum, CX - PA - 0.15, (P0+P1)/2, z);
  for(let y = P0 + 0.4; y < P1; y += 0.45) add(box(0.05, 0.05, 0.6, 0), alum, CX - PA - 0.15, y, 0);
  ellPts(PA, PB, 12, 0.5).forEach(p => { add(cyl(0.035, 0.05, 1.3, 5), steel, p.x, CT+0.65, p.z).name = 'lightning-rod'; add(box(0.18, 0.08, 0.18, 0), steel, p.x, CT+0.04, p.z); });
  add(cyl(0.3, 0.4, 0.6, 10), mech, CX, CT+0.3, 0);
  add(cyl(0.12, 0.18, 7.5, 8), steel, CX, CT+4.35, 0).name = 'mast';
  for(const y of [3.2, 5.4]) add(box(1.4, 0.06, 0.06, 0), steel, CX, CT+y, 0);
  for(const y of [3.2, 5.4]) for(const s of [-1,1]) add(box(0.08, 0.7, 0.08, 0), alum, CX + s*0.68, CT+y+0.35, 0);
  add(cyl(0.16, 0.16, 0.3, 8), red, CX, CT+8.25, 0);
}});
