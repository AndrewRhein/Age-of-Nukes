registerVehicle({ id:'lab', name:'Radar station', nation:'United States', role:'Long-range air and ground detection', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const padM   = paint(0x8c8a82);
  const wallM  = paint(0xa7a291);
  const wallD  = paint(0x8d897a);
  const tM     = paint(0xb6b1a1);
  const roofM  = M(0x5b5e5b);
  const towerM = paint(0xc9c5b6);
  const domeM  = paint(0xf1f1ec);
  const seamD  = M(0xcfd2d2);
  const rail   = M(0x8e9497, {roughness:0.6});
  const steel  = mats.steel, dark = mats.dark;
  const pipeM  = M(0x7f8481, {roughness:0.7});

  // ---------- helpers ----------
  const UP = new THREE.Vector3(0,1,0);
  // round bar between two points
  function bar(a, b, r, mat, seg=6, parent){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // square beam between two points
  function beam(a, b, w, mat, parent){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(w, L, w), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }

  // ---------- dimensions ----------
  const PAD = 24, PADH = 0.3;
  const WB = 10.6, WT = 10.25;       // half-width of the block at foot and at roof
  const RY = 9.0;                    // roof level (two storeys above the blast walls)
  const CH = 1.2;                    // corner chamfer
  const octo = (h, c) => [[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
  const wallX = y => WB + (WT-WB) * (y-PADH)/(RY-PADH);   // wall face position at height y
  const batter = Math.atan((WB-WT)/(RY-PADH));

  // ---------- pad ----------
  add(box(PAD, PADH, PAD, 0.06), padM, 0, PADH/2, 0).name = 'pad';

  // ---------- hardened operations block ----------
  frustum(octo(WB, CH), octo(WT, CH*0.95), PADH, RY, wallM).name = 'block';
  // plinth course at the foot of the walls
  plate(octo(WB+0.15, CH+0.06), PADH, PADH+0.45, wallD);
  // roof membrane
  plate(octo(WT-0.35, CH*0.8), RY-0.05, RY+0.05, roofM, undefined, 0.02);
  // parapet: four straight runs + chamfer pieces
  const PH = 0.85, PT = 0.45;
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(([sx,sz]) => {
    const L = 2*(WT - CH*0.95);
    const p = add(box(sx ? PT : L, PH, sx ? L : PT, 0.05), wallM, sx*(WT-PT/2), RY+PH/2, sz*(WT-PT/2));
    add(box(sx ? PT+0.12 : L+0.1, 0.12, sx ? L+0.1 : PT+0.12, 0.03), wallD, sx*(WT-PT/2), RY+PH+0.06, sz*(WT-PT/2));
  });
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz]) => {
    const c = CH*0.95, L = Math.hypot(c, c);
    const g = group(sx*(WT-c/2-0.16), RY, sz*(WT-c/2-0.16));
    g.rotation.y = -Math.atan2(sz, sx) + Math.PI/2;
    add(box(L+0.3, PH, PT, 0.05), wallM, 0, PH/2, 0, g);
    add(box(L+0.4, 0.12, PT+0.12, 0.03), wallD, 0, PH+0.06, 0, g);
  });

  // ---------- central tower ----------
  const TR = 4.2, TY0 = RY, TY1 = 22.8;   // tall radome tower
  add(cyl(TR+0.9, TR+1.1, 0.7, 12), wallD, 0, RY+0.35, 0).name = 'tower plinth';
  const tower = add(cyl(TR, TR, TY1-TY0, 12), towerM, 0, (TY0+TY1)/2, 0);
  tower.name = 'tower';
  // collar ring the radome sits on
  add(cyl(4.95, 4.95, 0.6, 24), towerM, 0, TY1+0.05, 0).name = 'collar';

  // ---------- geodesic radome ----------
  const R = 6.6, CUT = TY1 + 0.15, YC = CUT + 4.4;
  {
    let g = new THREE.IcosahedronGeometry(R, 2);
    if(g.index) g = g.toNonIndexed();
    g.rotateZ(-0.5536);
    const p = g.attributes.position, white = [], tband = [], edges = new Map(), nodes = new Map();
    const cutY = CUT - YC;
    const key = v => v.map(x => Math.round(x*100)).join(',');
    for(let i=0;i<p.count;i+=3){
      const V = [0,1,2].map(k => [p.getX(i+k), p.getY(i+k), p.getZ(i+k)]);
      if(V.every(v => v[1] < cutY - 0.4)) continue;
      const C = V.map(v => [v[0], Math.max(v[1], cutY), v[2]]);
      const cy = (V[0][1]+V[1][1]+V[2][1])/3;
      ((cy > -2.3 && cy < -0.6) ? tband : white).push(...C[0], ...C[1], ...C[2]);
      for(let k=0;k<3;k++){
        const a = V[k], b = V[(k+1)%3];
        if(a[1] < cutY && b[1] < cutY) continue;
        const ka = key(a), kb = key(b), ke = ka < kb ? ka+'|'+kb : kb+'|'+ka;
        if(!edges.has(ke)) edges.set(ke, [a, b]);
        [a, b].forEach(v => { if(v[1] >= cutY) nodes.set(key(v), v); });
      }
    }
    const mk = arr => { const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); bg.computeVertexNormals(); return bg; };
    add(mk(white), domeM, 0, YC, 0).name = 'radome';
    add(mk(tband), team, 0, YC, 0).name = 'radome band';
    // panel seams along every geodesic strut, and a hub at every node
    edges.forEach(([a, b]) => {
      const f = 1.004, A = [a[0]*f, Math.max(a[1], cutY)*f + YC, a[2]*f], B = [b[0]*f, Math.max(b[1], cutY)*f + YC, b[2]*f];
      bar(A, B, 0.055, seamD, 5);
    });
    nodes.forEach(v => {
      const n = new THREE.Vector3(...v).normalize();
      const h = add(cyl(0.16, 0.16, 0.09, 6), seamD, v[0]*1.006, v[1]*1.006 + YC, v[2]*1.006);
      h.quaternion.setFromUnitVectors(UP, n);
    });
    // lightning rod + obstruction light on the crown
    const top = YC + R*0.995;
    add(cyl(0.35, 0.45, 0.25, 8), steel, 0, top + 0.05, 0);
    add(cyl(0.05, 0.07, 1.6, 6), steel, 0, top + 0.95, 0);
    add(cyl(0.16, 0.16, 0.22, 8), steel, 0, top + 1.8, 0);
    add(new THREE.SphereGeometry(0.17, 8, 6), mats.red, 0, top + 1.98, 0);
  }

  // =====================================================================
  // TOWER DETAIL
  // =====================================================================
  tower.rotation.y = Math.PI/12;                 // a flat face looks straight down +X
  const AP = TR * Math.cos(Math.PI/12);          // apothem of the 12-sided tower
  const faceW = 2 * TR * Math.sin(Math.PI/12);
  const faceGroup = th => { const g = group(0, 0, 0); g.rotation.y = th; return g; };   // local +Z = face normal
  for(let i=0;i<12;i++){
    const th = i * Math.PI/6;                    // face centres
    const g = faceGroup(th);
    // corner rib
    const rg = faceGroup(th + Math.PI/12);
    add(box(0.32, TY1-RY-0.75, 0.3, 0.04), towerM, 0, (RY+0.7+TY1)/2 - 0.02, TR - 0.05, rg);
    // team bands on every face: one under the catwalk, one above the mid gallery
    add(box(faceW - 0.32, 0.6, 0.08, 0.02), team, 0, TY1 - 1.15, AP + 0.03, g);
    add(box(faceW - 0.32, 0.45, 0.08, 0.02), team, 0, RY + 8.3, AP + 0.03, g);
    // horizontal panel reveals (one per equipment floor)
    [RY + 3.5, RY + 5.7, RY + 10.9, TY1 - 0.45].forEach(y => add(box(faceW - 0.36, 0.06, 0.05), wallD, 0, y, AP + 0.01, g));
    // louvred vents on the side faces
    if(i === 2 || i === 4 || i === 9 || i === 10){
      add(box(1.1, 0.95, 0.1, 0.02), wallD, 0, RY + 1.45, AP + 0.04, g);
      for(let k=0;k<5;k++){ const s = add(box(1.0, 0.07, 0.12, 0.01), dark, 0, RY + 1.1 + k*0.18, AP + 0.1, g); s.rotation.x = 0.5; }
    }
    // equipment-floor windows: armoured slits with frames, sills and hoods
    const winRows = [];
    if([0, 1, 2, 4, 6, 9, 10].includes(i)) winRows.push(RY + 4.6);
    if([0, 1, 2, 3, 4, 6, 10].includes(i)) winRows.push(RY + 9.6);
    winRows.forEach(y => {
      add(box(0.95, 1.25, 0.1, 0.02), steel, 0, y, AP + 0.04, g);
      add(box(0.7, 1.0, 0.06, 0.01), mats.glass, 0, y, AP + 0.09, g);
      add(box(0.06, 1.0, 0.07, 0.005), steel, 0, y, AP + 0.11, g);
      add(box(1.05, 0.08, 0.22, 0.01), wallD, 0, y - 0.68, AP + 0.1, g);
      add(box(1.15, 0.08, 0.36, 0.02), steel, 0, y + 0.7, AP + 0.17, g);
    });
  }
  // tower door on the front face
  {
    const g = faceGroup(Math.PI/2);
    add(box(1.55, 2.35, 0.14, 0.03), steel, 0, RY + 0.7 + 1.17, AP + 0.05, g);
    add(box(1.2, 2.1, 0.12, 0.03), M(0x4d5446), 0, RY + 0.7 + 1.05, AP + 0.12, g);
    add(box(1.0, 0.16, 0.06), team, 0, RY + 0.7 + 1.5, AP + 0.19, g);
    add(box(0.08, 0.3, 0.08), steel, 0.45, RY + 0.7 + 1.0, AP + 0.2, g);
    add(box(2.0, 0.14, 0.7, 0.03), towerM, 0, RY + 0.7 + 2.45, AP + 0.35, g);   // hood
    add(box(0.32, 0.16, 0.18, 0.02), steel, 0, RY + 0.7 + 2.3, AP + 0.55, g);   // lamp housing
    add(box(0.24, 0.05, 0.12), mats.lamp, 0, RY + 0.7 + 2.2, AP + 0.55, g);
    add(box(1.7, 0.18, 0.7, 0.03), wallD, 0, RY + 0.75, AP + 0.55, g);          // step landing
  }
  // catwalk ring under the radome, with brackets and railing
  const CWY = TY1 - 0.4, CWR = 6.2;
  add(cyl(CWR, CWR, 0.18, 36), steel, 0, CWY, 0).name = 'catwalk';
  add(cyl(CWR + 0.03, CWR + 0.03, 0.26, 36), M(0x6c7173), 0, CWY + 0.04, 0);
  for(let i=0;i<12;i++){
    const th = i*Math.PI/6 + Math.PI/12, s = Math.sin(th), c = Math.cos(th);
    beam([s*(AP-0.05), CWY - 1.6, c*(AP-0.05)], [s*(CWR-0.3), CWY - 0.08, c*(CWR-0.3)], 0.14, steel);
  }
  for(let i=0;i<30;i++){
    const th = i * Math.PI*2/30, s = Math.sin(th), c = Math.cos(th);
    add(cyl(0.04, 0.04, 1.08, 5), rail, s*(CWR-0.1), CWY + 0.62, c*(CWR-0.1));
  }
  [CWY + 1.15, CWY + 0.65].forEach(y => { const t = add(new THREE.TorusGeometry(CWR-0.1, 0.045, 5, 60), rail, 0, y, 0); t.rotation.x = Math.PI/2; });
  // bolt ring on the collar
  for(let i=0;i<24;i++){ const th = i*Math.PI/12; add(box(0.12, 0.12, 0.12, 0.02), steel, Math.sin(th)*4.97, TY1 + 0.05, Math.cos(th)*4.97).rotation.y = th; }

  // caged ladder up the tower (rear-left face)
  function cagedLadder(g, zOff, y0, y1, cageFrom, bracketYs, bracketDepth){
    // rails and rungs
    [-0.24, 0.24].forEach(x => add(box(0.07, y1 - y0, 0.07, 0.01), rail, x, (y0 + y1)/2, zOff, g));
    for(let y = y0 + 0.3; y < y1 - 0.05; y += 0.3) add(cyl(0.025, 0.025, 0.48, 5), rail, 0, y, zOff, g).rotation.z = Math.PI/2;
    // cage hoops and bars
    const hoops = [];
    for(let y = cageFrom; y <= y1 + 0.01; y += 0.7) hoops.push(y);
    hoops.forEach(y => { const t = add(new THREE.TorusGeometry(0.38, 0.03, 4, 12, Math.PI), rail, 0, y, zOff + 0.05, g); t.rotation.x = Math.PI/2; });
    [-0.36, -0.2, 0, 0.2, 0.36].forEach(x => {
      const zz = zOff + 0.05 + Math.sqrt(Math.max(0, 0.38*0.38 - x*x));
      add(box(0.04, y1 - cageFrom, 0.04, 0.005), rail, x, (cageFrom + y1)/2, zz, g);
    });
    // stand-off brackets back to the wall
    bracketYs.forEach((y, i) => [-0.24, 0.24].forEach(x => add(box(0.06, 0.06, bracketDepth[i], 0.005), rail, x, y, zOff - bracketDepth[i]/2, g)));
  }
  const GY = RY + 6.6, GR = 5.6;            // mid-height gallery
  {
    const br = (a, b) => { const r = []; for(let y = a; y < b - 0.3; y += 1.5) r.push(y); return r; };
    const b1 = br(RY + 1.4, GY), b2 = br(GY + 1.0, CWY);
    cagedLadder(faceGroup(Math.PI*4/3), AP + 0.32, RY + 0.7, GY + 0.1, RY + 2.6, b1, b1.map(() => 0.34));
    cagedLadder(faceGroup(Math.PI*3/2), AP + 0.32, GY + 0.05, CWY + 0.1, GY + 2.2, b2, b2.map(() => 0.34));
  }
  // mid gallery ring with brackets, railing and grating joints
  add(cyl(GR, GR, 0.16, 36), steel, 0, GY, 0).name = 'gallery';
  add(cyl(GR + 0.03, GR + 0.03, 0.24, 36), M(0x6c7173), 0, GY + 0.04, 0);
  for(let i=0;i<12;i++){
    const th = i*Math.PI/6 + Math.PI/12, s = Math.sin(th), c = Math.cos(th);
    beam([s*(AP-0.05), GY - 1.3, c*(AP-0.05)], [s*(GR-0.3), GY - 0.07, c*(GR-0.3)], 0.13, steel);
  }
  for(let i=0;i<28;i++){
    const th = i * Math.PI*2/28, s = Math.sin(th), c = Math.cos(th);
    add(cyl(0.04, 0.04, 1.08, 5), rail, s*(GR-0.1), GY + 0.6, c*(GR-0.1));
  }
  [GY + 1.13, GY + 0.63].forEach(y => { const t = add(new THREE.TorusGeometry(GR-0.1, 0.045, 5, 56), rail, 0, y, 0); t.rotation.x = Math.PI/2; });
  for(let i=0;i<24;i++){ const g = faceGroup(i*Math.PI/12 + Math.PI/24); add(box(0.04, 0.02, GR - AP - 0.1, 0.005), dark, 0, GY + 0.09, (GR + AP)/2, g); }
  // gallery floodlights
  [Math.PI/4, Math.PI*3/4, Math.PI*5/4, Math.PI*7/4].forEach(th => {
    const g = faceGroup(th);
    add(box(0.12, 0.5, 0.12, 0.01), steel, 0, GY + 1.2, GR - 0.1, g);
    const h = add(box(0.34, 0.24, 0.3, 0.02), steel, 0, GY + 1.5, GR, g); h.rotation.x = -0.4;
    add(box(0.24, 0.14, 0.04), mats.lamp, 0, GY + 1.45, GR + 0.16, g).rotation.x = -0.4;
  });
  // cable trays climbing the tower
  function tray(g, z0, y0, y1, w){
    [-w/2, w/2].forEach(x => add(box(0.05, y1 - y0, 0.14, 0.01), steel, x, (y0 + y1)/2, z0, g));
    for(let y = y0 + 0.15; y < y1; y += 0.32) add(box(w, 0.05, 0.05, 0.01), steel, 0, y, z0 - 0.02, g);
    // cable bundle
    add(box(w*0.6, y1 - y0 - 0.1, 0.1, 0.02), dark, 0, (y0 + y1)/2, z0 + 0.0, g);
  }
  tray(faceGroup(Math.PI*11/6), AP + 0.1, RY + 0.7, CWY - 0.15, 0.62);
  tray(faceGroup(Math.PI*5/6), AP + 0.1, RY + 0.7, CWY - 0.15, 0.62);
  tray(faceGroup(Math.PI*7/6), AP + 0.1, RY + 0.7, CWY - 0.15, 0.45);

  // roof cable tray running out from the tower plinth (local +Z = run direction)
  function roofTray(th, r0, r1){
    const g = faceGroup(th), y = RY + 0.75, w = 0.5;
    [-w/2, w/2].forEach(x => add(box(0.05, 0.14, r1 - r0, 0.01), steel, x, y, (r0 + r1)/2, g));
    for(let z = r0 + 0.2; z < r1; z += 0.4) add(box(w, 0.04, 0.05, 0.01), steel, 0, y - 0.05, z, g);
    add(box(w*0.6, 0.08, r1 - r0 - 0.1, 0.02), dark, 0, y, (r0 + r1)/2, g);
    for(let z = r0 + 0.6; z < r1; z += 1.5){
      add(box(0.06, 0.4, 0.06, 0.005), steel, -w/2 + 0.05, RY + 0.45, z, g);
      add(box(0.06, 0.4, 0.06, 0.005), steel,  w/2 - 0.05, RY + 0.45, z, g);
      add(box(w + 0.2, 0.06, 0.3, 0.01), roofM, 0, RY + 0.08, z, g);
    }
  }
  roofTray(-Math.PI/4, 5.1, 8.0);          // to the rotating radar (rear-right)
  roofTray(Math.PI*3/4, 5.1, 8.2);         // to the mast (front-left)

  // =====================================================================
  // WALLS: blast-wall panels, fascia band, windows, vents, lights
  // =====================================================================
  const sideGroup = phi => { const g = group(0, 0, 0); g.rotation.y = phi; return g; };   // local +X = outward
  function tWall(g, z, x0){
    const fx = x0 + 0.62;
    add(box(1.25, 0.45, 1.45, 0.05), tM, fx, PADH + 0.225, z, g);
    frustum([[x0+0.02,z-0.72],[x0+0.44,z-0.72],[x0+0.44,z+0.72],[x0+0.02,z+0.72]],
            [[x0+0.04,z-0.7],[x0+0.3,z-0.7],[x0+0.3,z+0.7],[x0+0.04,z+0.7]], PADH + 0.4, 4.15, tM, g);
    // lifting loops and a stencilled number plate
    [-0.35, 0.35].forEach(dz => { const t = add(new THREE.TorusGeometry(0.1, 0.025, 4, 8, Math.PI), steel, x0 + 0.17, 4.13, z + dz, g); t.rotation.y = Math.PI/2; });
    add(box(0.03, 0.22, 0.5, 0.005), M(0xd9d6cc), x0 + 0.43, 2.9, z, g);
    add(box(0.03, 2.2, 0.06, 0.005), wallD, x0 + 0.4, 2.0, z - 0.45, g).rotation.z = 0.04;
    add(box(0.03, 2.2, 0.06, 0.005), wallD, x0 + 0.4, 2.0, z + 0.45, g).rotation.z = 0.04;
    add(box(0.05, 0.12, 0.12, 0.01), wallD, fx + 0.45, PADH + 0.48, z - 0.45, g);
    add(box(0.05, 0.12, 0.12, 0.01), wallD, fx + 0.45, PADH + 0.48, z + 0.45, g);
  }
  const wallItem = (g, geo, mat, y, z, out=0.0) => {
    const m = add(geo, mat, wallX(y) + out, y, z, g); m.rotation.z = batter; return m;
  };
  const panelZ = []; for(let i=0;i<12;i++) panelZ.push(-8.36 + i*1.52);
  const sides = [
    {phi: 0,          skip: z => Math.abs(z) < 2.6, front: true},
    {phi: Math.PI,    skip: z => Math.abs(z - 3.04) < 1.0},
    {phi: -Math.PI/2, skip: z => Math.abs(z - 2.28) < 0.1},
    {phi: Math.PI/2,  skip: () => false},
  ];
  sides.forEach(S => {
    const g = sideGroup(S.phi);
    panelZ.forEach(z => { if(!S.skip(z)) tWall(g, z, WB + 0.02); });
    // fascia team bands, segmented: one over the blast walls, one under the parapet
    panelZ.forEach(z => wallItem(g, box(0.06, 0.42, 1.3, 0.015), team, 4.8, z, 0.02));
    panelZ.forEach(z => wallItem(g, box(0.06, 0.32, 1.3, 0.015), team, RY - 0.45, z, 0.02));
    // reveals (under the band and at the floor line) and vertical panel joints
    wallItem(g, box(0.05, 0.07, 2*(WB - CH) - 0.4, 0.01), wallD, 4.4, 0, 0.0);
    wallItem(g, box(0.05, 0.07, 2*(WB - CH) - 0.4, 0.01), wallD, 6.9, 0, 0.0);
    [-7.6, -4.56, -1.52, 1.52, 4.56, 7.6].forEach(z => wallItem(g, box(0.05, RY - 5.1, 0.07, 0.01), wallD, (RY + 5.0)/2, z, 0.0));
    // narrow armoured windows with hoods, two storeys
    [5.9, 7.75].forEach(wy => [-6.08, 0, 6.08].forEach(z => {
      wallItem(g, box(0.1, 0.62, 1.15, 0.02), steel, wy, z, 0.02);
      wallItem(g, box(0.06, 0.4, 0.92, 0.01), mats.glass, wy - 0.02, z, 0.06);
      wallItem(g, box(0.4, 0.08, 1.3, 0.02), steel, wy + 0.38, z, 0.12);
      wallItem(g, box(0.18, 0.06, 1.2, 0.01), wallD, wy - 0.35, z, 0.06);
      [-0.6, 0.6].forEach(dz => wallItem(g, box(0.12, 0.7, 0.08, 0.01), steel, wy, z + dz, 0.04));
    }));
    // louvred vents, two storeys
    [5.9, 7.75].forEach(wy => [-3.04, 3.04].forEach(z => {
      wallItem(g, box(0.1, 0.7, 0.9, 0.02), wallD, wy, z, 0.02);
      for(let k=0;k<4;k++){ const s = wallItem(g, box(0.1, 0.06, 0.8, 0.005), dark, wy - 0.25 + k*0.16, z, 0.07); s.rotation.z = batter + 0.6; }
    }));
    // wall-pack lights
    [-7.6, 7.6, -1.52, 1.52].forEach(z => {
      wallItem(g, box(0.22, 0.22, 0.3, 0.02), steel, 6.5, z, 0.1);
      wallItem(g, box(0.06, 0.1, 0.22, 0.01), mats.lamp, 6.44, z, 0.22);
    });
    // scuppers and downpipes (down to the top of the blast walls)
    [-4.56, 4.56].forEach(z => {
      wallItem(g, box(0.45, 0.22, 0.32, 0.02), pipeM, RY - 0.2, z, 0.15);
      const pl = RY - 0.25 - 4.2, py = 4.2 + pl/2;
      add(cyl(0.08, 0.08, pl, 6), pipeM, wallX(py) + 0.12, py, z, g);
      [5.5, 7.2, RY - 0.6].forEach(y => add(box(0.06, 0.06, 0.24, 0.01), steel, wallX(y) + 0.04, y, z, g));
      add(box(0.06, 0.06, 0.24, 0.01), steel, wallX(4.6) + 0.06, 4.6, z, g).rotation.y = Math.PI/2;
    });
  });
  // corner blast walls on the chamfers
  [-Math.PI/4, Math.PI/4, Math.PI*3/4, -Math.PI*3/4].forEach(phi => {
    const g = sideGroup(phi);
    const d = (WB - CH/2) * Math.SQRT2;     // chamfer face distance along the diagonal
    tWall(g, 0, d + 0.02);
    const dTop = (2*WT - 0.95*CH)/Math.SQRT2, fr = (4.8 - PADH)/(RY - PADH);
    const m = add(box(0.06, 0.42, 1.2, 0.015), team, d + (dTop - d)*fr + 0.03, 4.8, 0, g); m.rotation.z = Math.atan((d - dTop)/(RY - PADH));
    const fr2 = (RY - 0.45 - PADH)/(RY - PADH);
    const m2 = add(box(0.06, 0.32, 1.2, 0.015), team, d + (dTop - d)*fr2 + 0.03, RY - 0.45, 0, g); m2.rotation.z = Math.atan((d - dTop)/(RY - PADH));
    // slit window between the bands on each chamfer
    const fr3 = (6.9 - PADH)/(RY - PADH), xw = d + (dTop - d)*fr3;
    [add(box(0.1, 0.62, 0.8, 0.02), steel, xw + 0.02, 6.9, 0, g), add(box(0.06, 0.4, 0.6, 0.01), mats.glass, xw + 0.06, 6.88, 0, g),
     add(box(0.4, 0.08, 0.95, 0.02), steel, xw + 0.14, 7.28, 0, g)].forEach(q => q.rotation.z = m.rotation.z);
  });

  // =====================================================================
  // FRONT ENTRANCE: armoured door in a concrete vestibule with a canopy
  // =====================================================================
  {
    const VX0 = 10.2, VX1 = 11.6, VW = 4.4, VH = 4.1;
    add(box(VX1 - VX0, VH - PADH, VW, 0.06), wallM, (VX0 + VX1)/2, (PADH + VH)/2, 0).name = 'vestibule';
    add(box(VX1 - VX0 + 0.1, 0.14, VW + 0.1, 0.03), wallD, (VX0 + VX1)/2, VH + 0.07, 0);
    add(box(0.12, 0.5, VW - 0.2, 0.02), team, VX1 + 0.03, 3.65, 0);           // sign band over the door
    // door frame, leaves and bolts
    add(box(0.12, 2.6, 1.9, 0.03), steel, VX1 + 0.02, PADH + 1.3, 0);
    add(box(0.1, 2.4, 1.6, 0.03), M(0x4b5244), VX1 + 0.08, PADH + 1.22, 0);
    add(box(0.04, 2.3, 0.04, 0.005), dark, VX1 + 0.14, PADH + 1.22, 0);
    for(let k=0;k<5;k++) [-0.68, -0.12, 0.12, 0.68].forEach(z => add(box(0.05, 0.07, 0.07, 0.01), steel, VX1 + 0.14, PADH + 0.35 + k*0.45, z));
    [-0.35, 0.35].forEach(z => add(box(0.1, 0.06, 0.24, 0.01), steel, VX1 + 0.17, PADH + 1.1, z));
    [0.4, 1.2, 2.0].forEach(y => [-0.82, 0.82].forEach(z => add(box(0.1, 0.2, 0.08, 0.01), dark, VX1 + 0.1, PADH + y, z)));
    // card reader and intercom
    add(box(0.08, 0.3, 0.2, 0.01), dark, VX1 + 0.05, PADH + 1.25, 1.3);
    add(box(0.04, 0.1, 0.12, 0.005), mats.red, VX1 + 0.1, PADH + 1.35, 1.3);
    // canopy on steel brackets
    add(box(0.8, 0.22, 3.0, 0.04), wallD, 11.58, 3.05, 0).name = 'canopy';
    [-1.3, 1.3].forEach(z => beam([VX1, 2.35, z], [11.92, 2.96, z], 0.1, steel));
    add(box(0.28, 0.08, 0.5, 0.02), steel, 11.6, 2.9, 0);
    add(box(0.22, 0.03, 0.42), mats.lamp, 11.6, 2.85, 0);
    // stub walls flanking the door (blast baffles)
  }
  // rear door
  {
    const g = sideGroup(Math.PI);
    const z = 3.04;
    add(box(0.12, 2.5, 2.0, 0.03), steel, wallX(1.5) + 0.04, PADH + 1.25, z, g);
    add(box(0.1, 2.3, 0.85, 0.02), M(0x4b5244), wallX(1.4) + 0.1, PADH + 1.15, z - 0.44, g);
    add(box(0.1, 2.3, 0.85, 0.02), M(0x4b5244), wallX(1.4) + 0.1, PADH + 1.15, z + 0.44, g);
    [-0.2, 0.2].forEach(dz => add(box(0.08, 0.28, 0.06, 0.01), steel, wallX(1.4) + 0.18, PADH + 1.1, z + dz, g));
    for(let k=0;k<4;k++) [-0.8, 0.8].forEach(dz => add(box(0.05, 0.07, 0.07, 0.01), steel, wallX(1.4) + 0.17, PADH + 0.4 + k*0.55, z + dz, g));
    add(box(0.9, 0.18, 2.4, 0.03), wallD, wallX(2.9) + 0.45, 2.95, z, g);
    [-0.9, 0.9].forEach(dz => beam([wallX(2.3), 2.3, z + dz], [wallX(2.3) + 0.8, 2.88, z + dz], 0.08, steel, g));
    add(box(0.22, 0.06, 0.4, 0.01), mats.lamp, wallX(2.9) + 0.5, 2.84, z, g);
    add(box(0.12, 0.42, 2.0, 0.02), team, wallX(3.4) + 0.04, 3.4, z, g).rotation.z = batter;
  }
  // caged ladder up the right-hand wall to the roof
  {
    const g = sideGroup(-Math.PI/2);
    const g2 = group(0, 0, 0, g); g2.rotation.y = Math.PI/2;      // local +Z = outward from the wall
    g2.position.set(WB + 0.0, 0, 2.28);
    // shift so the ladder stands 0.45 off the wall foot
    const off = 0.5, y1 = RY + PH + 1.2;
    const bys = [1.2, 2.6, 4.0, 5.6, 7.2, 8.6];
    const depths = bys.map(y => off + (WB - wallX(y)));
    // rails/rungs/cage
    cagedLadder(g2, off, PADH, y1, 2.6, bys, depths.map(d => d + 0.02));
    add(box(0.9, 0.08, 0.6, 0.01), steel, 0, PADH + 0.04, off, g2);   // base plate
  }

  // =====================================================================
  // ROOF RAILING on the parapet
  // =====================================================================
  {
    const ry = RY + PH + 0.12, L = 2*(WT - CH*0.95), pc = WT - PT/2;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([sx,sz]) => {
      for(let i=0;i<=16;i++){
        const t = -L/2 + 0.2 + i*(L - 0.4)/16;
        add(cyl(0.04, 0.04, 1.06, 5), rail, sx ? sx*pc : t, ry + 0.53, sz ? sz*pc : t);
      }
      [ry + 1.04, ry + 0.55].forEach(y => add(box(sx ? 0.06 : L - 0.3, 0.06, sx ? L - 0.3 : 0.06, 0.01), rail, sx*pc, y, sz*pc));
    });
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz]) => {
      const a = [sx*pc, sz*(L/2 - 0.15)], b = [sx*(L/2 - 0.15), sz*pc];
      [ry + 1.04, ry + 0.55].forEach(y => beam([a[0], y, a[1]], [b[0], y, b[1]], 0.06, rail));
      add(cyl(0.04, 0.04, 1.06, 5), rail, (a[0]+b[0])/2, ry + 0.53, (a[1]+b[1])/2);
    });
  }

  // =====================================================================
  // ROTATING LONG-RANGE RADAR (rear-right roof corner)
  // =====================================================================
  {
    const P = [-6.5, 6.5];
    add(box(3.4, 0.6, 3.4, 0.06), wallD, P[0], RY + 0.3, P[1]).name = 'radar plinth';
    [[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]].forEach(([dx,dz]) => add(cyl(0.12, 0.12, 0.12, 6), steel, P[0]+dx, RY + 0.66, P[1]+dz));
    add(box(2.0, 0.35, 2.0, 0.04), steel, P[0], RY + 0.78, P[1]);
    const PH2 = 3.5;                                   // extra pedestal height
    add(cyl(0.92, 1.05, 1.4 + PH2, 10), paint(0xb9bcb6), P[0], RY + 1.65 + PH2/2, P[1]).name = 'pedestal';
    add(cyl(0.96, 0.96, 0.36, 10), team, P[0], RY + 1.9 + PH2, P[1]);
    add(cyl(0.99, 0.99, 0.12, 10), steel, P[0], RY + 2.0, P[1]);
    add(cyl(0.97, 0.97, 0.12, 10), steel, P[0], RY + 3.8, P[1]);
    add(cyl(1.25, 1.25, 0.3, 18), steel, P[0], RY + 2.5 + PH2, P[1]);
    // bearing-ring gussets under the turntable
    for(let k=0;k<8;k++){ const a = k*Math.PI/4 + Math.PI/8, gg = group(P[0], RY + 2.1 + PH2, P[1]); gg.rotation.y = a; add(box(0.06, 0.5, 0.32, 0.01), steel, 0, 0, 1.02, gg); }
    // access hatch on the pedestal
    { const hg = group(P[0], 0, P[1]); hg.rotation.y = -0.45;
      add(box(0.08, 1.9, 0.55, 0.01), steel, 0.99, RY + 1.9, 0, hg);
      add(box(0.06, 0.3, 0.06, 0.01), dark, 1.05, RY + 1.9, -0.18, hg); }
    // vertical ladder up the pedestal on stand-off brackets
    {
      const lx = P[0] + 1.25, lz = P[1] - 0.5, ya = RY + 0.95, yb = RY + 2.6 + PH2;
      [-0.22, 0.22].forEach(dz => {
        add(box(0.06, yb - ya, 0.06, 0.01), rail, lx, (ya + yb)/2, lz + dz);
        [ya + 0.6, (ya + yb)/2, yb - 0.4].forEach(y => add(box(0.5, 0.05, 0.05, 0.005), rail, lx - 0.25, y, lz + dz));
      });
      for(let y = ya + 0.3; y < yb - 0.05; y += 0.3) add(cyl(0.022, 0.022, 0.44, 5), rail, lx, y, lz).rotation.x = Math.PI/2;
    }
    const G = group(P[0], RY + 2.65 + PH2, P[1]);
    G.rotation.y = -Math.PI*3/4 + 0.4;
    // rotating housing
    add(box(1.9, 0.9, 1.7, 0.06), paint(0xc4c7c1), -0.35, 0.45, 0, G);
    add(box(0.06, 0.5, 1.3, 0.01), dark, -1.33, 0.45, 0, G);
    add(box(1.5, 0.07, 1.75, 0.01), team, -0.35, 0.72, 0, G);
    [-0.5, 0.5].forEach(z => add(box(0.5, 0.06, 0.06, 0.01), steel, 0.2, 0.92, z, G));
    // reflector geometry: concave toward local +X, lateral along Z
    const f = 3.4, HW = 4.9, base = 1.05, VH = 3.6;
    const S = (u, v) => [u*u/(4*f) - 0.3*v + (v - VH/2)*(v - VH/2)/24 - 0.13, base + v, u];
    const NU = 24, NV = 14;
    const uAt = i => -HW + 2*HW*i/NU, vAt = j => VH*j/NV;
    // horizontal reflector tubes
    for(let j=0;j<=NV;j++) for(let i=0;i<NU;i++) beam(S(uAt(i), vAt(j)), S(uAt(i+1), vAt(j)), 0.09, M(0xd2d5d3), G);
    // fine wire mesh behind the tubes
    {
      const pos = [];
      for(let j=0;j<NV;j++) for(let i=0;i<NU;i++){
        const q = [S(uAt(i),vAt(j)), S(uAt(i+1),vAt(j)), S(uAt(i+1),vAt(j+1)), S(uAt(i),vAt(j+1))].map(p => [p[0]-0.05, p[1], p[2]]);
        pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
      }
      const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.computeVertexNormals();
      add(mg, M(0x7c8284, {transparent:true, opacity:0.6, side:THREE.DoubleSide}), 0, 0, 0, G).name = 'reflector mesh';
    }
    // vertical ribs (slightly behind)
    for(let i=0;i<=NU;i+=2) for(let j=0;j<NV;j+=2){
      const a = S(uAt(i), vAt(j)), b = S(uAt(i), vAt(j+2)); a[0] -= 0.12; b[0] -= 0.12;
      beam(a, b, 0.09, steel, G);
    }
    // back truss: straight back beams and struts to the ribs
    [0.5, VH/2, VH - 0.5].forEach(v => {
      add(box(0.16, 0.16, 2*HW - 1.2, 0.02), steel, -0.75 - 0.3*v + 0.3, base + v, 0, G);
      for(let i=1;i<NU;i+=2){
        const p = S(uAt(i), v); p[0] -= 0.12;
        beam(p, [-0.75 - 0.3*v + 0.3, base + v, uAt(i)*0.86], 0.07, steel, G);
      }
    });
    beam([-0.6, base - 0.2, 0], [-0.6 - 0.3*VH, base + VH - 0.1, 0], 0.24, steel, G);
    // diagonal bracing between the back beams
    for(let i=0;i<6;i++){
      const u0 = -HW + 1.1 + i*(2*HW - 2.2)/6, u1 = u0 + (2*HW - 2.2)/6, va = i%2 ? 0.5 : VH/2, vb = i%2 ? VH/2 : 0.5;
      beam([-0.45 - 0.3*va, base + va, u0*0.86], [-0.45 - 0.3*vb, base + vb, u1*0.86], 0.06, steel, G);
      beam([-0.45 - 0.3*(VH-0.5), base + VH - 0.5, u0*0.86], [-0.45 - 0.3*(VH/2), base + VH/2, u1*0.86], 0.06, steel, G);
    }
    beam([-0.35, 0.85, 0], [-0.68, base + 0.2, 0], 0.22, steel, G);
    beam([-0.35, 0.85, -0.6], [-0.4, base + 0.4, -1.4], 0.12, steel, G);
    beam([-0.35, 0.85, 0.6], [-0.4, base + 0.4, 1.4], 0.12, steel, G);
    // feed horn on its boom
    const F = [f - 0.6, base + 1.25, 0];
    beam(S(0, 0), [F[0] - 0.25, F[1] - 0.15, 0], 0.13, steel, G);
    beam(S(-HW*0.8, 0.05), [F[0] - 0.2, F[1] - 0.05, -0.15], 0.06, steel, G);
    beam(S(HW*0.8, 0.05), [F[0] - 0.2, F[1] - 0.05, 0.15], 0.06, steel, G);
    frustum([[F[0]-0.35,-0.25],[F[0]-0.35,0.25],[F[0]+0.05,0.25],[F[0]+0.05,-0.25]].map(([x,z]) => [x,z]),
            [[F[0]-0.25,-0.45],[F[0]-0.25,0.45],[F[0]+0.05,0.45],[F[0]+0.05,-0.45]], F[1] - 0.35, F[1] + 0.35, paint(0xc9cbc6), G);
    add(box(0.3, 0.3, 0.6, 0.03), steel, F[0] - 0.45, F[1], 0, G);
    // IFF bar antenna along the top edge
    for(let i=2;i<NU-2;i+=2){ const a = S(uAt(i), VH), c = S(uAt(i+2), VH); a[1] += 0.16; c[1] += 0.16; beam(a, c, 0.24, paint(0xc9cbc6), G); }
    for(let i=2;i<=NU-2;i+=4){ const a = S(uAt(i), VH); add(box(0.1, 0.22, 0.1, 0.01), steel, a[0], a[1] + 0.02, a[2], G); }
  }

  // =====================================================================
  // LATTICE MAST (front-left roof corner)
  // =====================================================================
  const MQ = [6.6, -6.6], MY0 = RY + 0.5, MY1 = 30.5, MRB = 1.2, MRT = 0.45;
  const mLeg = (k, y) => { const r = MRB - (MRB - MRT)*(y - MY0)/(MY1 - MY0), a = k*Math.PI*2/3 + Math.PI/6; return [MQ[0] + Math.cos(a)*r, y, MQ[1] + Math.sin(a)*r]; };
  const mH = y => MY0 + (y - 6.8)*(MY1 - MY0)/11.6;       // old mast heights -> new
  const DISHES = [[mH(13.2), 0], [mH(15.6), 1], [mH(11.0), 2]];
  {
    const Q = MQ, y0 = MY0, y1 = MY1, NL = 18;
    add(box(2.8, 0.5, 2.8, 0.05), wallD, Q[0], RY + 0.25, Q[1]).name = 'mast plinth';
    const orange = paint(0xd6582a), whiteP = paint(0xe9e7df);
    const leg = mLeg;
    for(let l=0;l<NL;l++){
      const ya = y0 + (y1 - y0)*l/NL, yb = y0 + (y1 - y0)*(l+1)/NL, m = Math.floor(l/2) % 2 ? whiteP : orange;
      for(let k=0;k<3;k++){
        bar(leg(k, ya), leg(k, yb), 0.08, m, 6);
        bar(leg(k, yb), leg((k+1)%3, yb), 0.035, m, 4);
        bar(leg(k, ya), leg((k+1)%3, yb), 0.03, m, 4);
      }
    }
    for(let k=0;k<3;k++){ const p = leg(k, y0); add(box(0.4, 0.08, 0.4, 0.02), steel, p[0], y0 - 0.02, p[2]); }
    // top platform, whips, beacon
    add(cyl(0.75, 0.75, 0.12, 8), steel, Q[0], y1 + 0.06, Q[1]);
    add(cyl(0.18, 0.22, 1.6, 8), steel, Q[0], y1 + 0.9, Q[1]);
    add(cyl(0.22, 0.22, 0.2, 8), steel, Q[0], y1 + 1.8, Q[1]);
    add(cyl(0.2, 0.2, 0.35, 8), mats.red, Q[0], y1 + 2.05, Q[1]).name = 'warning light';
    add(cyl(0.12, 0.2, 0.1, 8), steel, Q[0], y1 + 2.27, Q[1]);
    [[0.55, 0], [-0.3, 0.45], [-0.3, -0.45]].forEach(([dx, dz]) => {
      add(cyl(0.06, 0.08, 0.2, 6), steel, Q[0]+dx, y1 + 0.22, Q[1]+dz);
      add(cyl(0.02, 0.03, 2.6, 4), dark, Q[0]+dx, y1 + 1.6, Q[1]+dz);
    });
    // mid-level obstruction lights
    [0.36, 0.68].forEach(fr => [0, 1, 2].forEach(k => { const p = leg(k, y0 + (y1-y0)*fr); add(box(0.14, 0.14, 0.14, 0.02), steel, p[0], p[1] + 0.12, p[2]); add(new THREE.SphereGeometry(0.1, 6, 4), mats.red, p[0], p[1] + 0.25, p[2]); }));
    // microwave drum dishes on arms
    DISHES.forEach(([y, k]) => {
      const a = k*Math.PI*2/3 + Math.PI/6, dx = Math.cos(a), dz = Math.sin(a);
      const arm0 = leg(k, y), arm1 = [arm0[0] + dx*0.7, y, arm0[2] + dz*0.7];
      beam(arm0, arm1, 0.1, steel);
      beam(leg(k, y - 0.6), arm1, 0.06, steel);
      const d = add(cyl(0.6, 0.6, 0.45, 14), paint(0xdedfd9), arm1[0] + dx*0.3, y, arm1[2] + dz*0.3);
      d.rotation.set(0, -a, Math.PI/2, 'YXZ');
      const fc = add(cyl(0.56, 0.56, 0.06, 14), M(0x9b9e9c), arm1[0] + dx*0.55, y, arm1[2] + dz*0.55);
      fc.rotation.set(0, -a, Math.PI/2, 'YXZ');
    });
    // yagi on a side arm
    {
      const y = mH(16.9), a = 2*Math.PI*2/3 + Math.PI/6 + 0.0, dx = Math.cos(a), dz = Math.sin(a);
      const p0 = leg(2, y), p1 = [p0[0] + dx*1.2, y, p0[2] + dz*1.2];
      beam(p0, p1, 0.07, steel);
      beam([p1[0] - dz*1.0, y, p1[2] + dx*1.0], [p1[0] + dz*1.0, y, p1[2] - dx*1.0], 0.06, steel);
      for(let i=0;i<6;i++){ const t = -0.9 + i*0.36; add(box(0.03, 0.7 - i*0.05, 0.03), steel, p1[0] - dz*t, y, p1[2] + dx*t); }
    }
  }

  // =====================================================================
  // ROOFTOP COOLING UNITS, SATCOM DOMES, VENTS, HATCH, WALKWAYS
  // =====================================================================
  const hvacM = paint(0xc3c6c0);
  function chiller(x, z, alongX){
    const g = group(x, RY, z); if(!alongX) g.rotation.y = Math.PI/2;
    const L = 3.6, W = 1.7, H = 1.35;
    add(box(L + 0.2, 0.25, W + 0.2, 0.03), wallD, 0, 0.12, 0, g);
    add(box(L, H, W, 0.05), hvacM, 0, 0.25 + H/2, 0, g);
    // condenser coil louvres on both long sides
    [-1, 1].forEach(sd => {
      for(let k=0;k<11;k++) add(box(0.22, H - 0.4, 0.05, 0.01), M(0x8b8f8b), -L/2 + 0.3 + k*0.3, 0.25 + H/2, sd*(W/2 + 0.02), g);
    });
    // fans
    [-0.9, 0.9].forEach(fx => {
      add(cyl(0.68, 0.68, 0.24, 14), hvacM, fx, 0.25 + H + 0.12, 0, g);
      add(cyl(0.6, 0.6, 0.04, 14), dark, fx, 0.25 + H + 0.24, 0, g);
      for(let k=0;k<3;k++){ const b = add(box(1.2, 0.04, 0.05, 0.005), steel, fx, 0.25 + H + 0.27, 0, g); b.rotation.y = k*Math.PI/3; }
      add(cyl(0.12, 0.12, 0.06, 8), steel, fx, 0.25 + H + 0.29, 0, g);
    });
    // control box and pipe stubs
    add(box(0.12, 0.6, 0.5, 0.02), M(0x9fa39f), L/2 + 0.06, 0.25 + 0.6, 0, g);
    [-0.3, 0.3].forEach(dz => {
      add(cyl(0.07, 0.07, 0.5, 6), steel, -L/2 - 0.12, 0.45, dz, g).rotation.z = Math.PI/2;
      add(cyl(0.07, 0.07, 0.3, 6), steel, -L/2 - 0.35, 0.3, dz, g);
    });
  }
  chiller(7.7, 4.6, false);
  chiller(4.6, 7.9, true);
  chiller(-7.7, -4.6, false);
  chiller(-4.6, -7.9, true);

  function satDome(x, z){
    add(box(1.4, 0.3, 1.4, 0.04), wallD, x, RY + 0.15, z);
    [[-0.5,-0.5],[0.5,-0.5],[0.5,0.5],[-0.5,0.5]].forEach(([dx,dz]) => bar([x+dx, RY + 0.3, z+dz], [x+dx*0.4, RY + 1.2, z+dz*0.4], 0.05, steel, 5));
    add(cyl(0.45, 0.45, 0.15, 10), steel, x, RY + 1.25, z);
    add(new THREE.SphereGeometry(0.75, 10, 8, 0, Math.PI*2, 0, Math.PI*0.62), domeM, x, RY + 1.3, z);
    add(cyl(0.77, 0.77, 0.12, 12), team, x, RY + 1.3, z);
  }
  satDome(1.5, -8.2);
  satDome(-8.2, 1.5);

  // mushroom vents and generator exhaust stacks
  [[-2.5, 8.4], [-1.5, -8.4], [8.3, -2.4], [-8.3, 3.8], [8.3, 1.2]].forEach(([x, z]) => {
    add(cyl(0.22, 0.25, 0.6, 8), hvacM, x, RY + 0.3, z);
    add(cyl(0.42, 0.3, 0.2, 8), hvacM, x, RY + 0.68, z);
  });
  [[-8.4, -1.0], [-8.4, -2.1]].forEach(([x, z]) => {
    add(box(0.9, 0.4, 0.9, 0.04), wallD, x, RY + 0.2, z);
    add(cyl(0.2, 0.2, 2.6, 8), steel, x, RY + 1.6, z);
    add(cyl(0.24, 0.24, 0.3, 8), dark, x, RY + 2.6, z);
    const c = add(box(0.5, 0.05, 0.5, 0.01), dark, x - 0.1, RY + 2.95, z); c.rotation.z = 0.35;
    add(box(0.06, 0.5, 0.06), steel, x + 0.22, RY + 2.8, z);
  });
  // roof hatch
  add(box(1.3, 0.45, 1.3, 0.04), wallD, 3.2, RY + 0.22, -5.8);
  add(box(1.1, 0.1, 1.1, 0.03), steel, 3.2, RY + 0.5, -5.8);
  add(box(0.5, 0.06, 0.06), steel, 3.2, RY + 0.58, -5.4);
  // walkway pads
  for(let i=0;i<6;i++) add(box(0.9, 0.06, 0.9, 0.01), M(0x3e403e), 2.0 - i*1.0, RY + 0.08, -5.8);
  for(let i=0;i<6;i++) add(box(0.9, 0.06, 0.9, 0.01), M(0x3e403e), 5.6, RY + 0.08, -4.6 + i*1.0);

  // =====================================================================
  // EXTRA STRUCTURE DETAIL
  // =====================================================================
  // formwork tie-holes on the upper walls and coping joints on the parapet
  sides.forEach(S => {
    const g = sideGroup(S.phi);
    for(let i=0;i<24;i++){
      const z = -8.7 + i*0.757;
      if(Math.abs(((z + 9.12) % 3.04)) < 0.25) continue;
      if([-6.08, 0, 6.08].some(w => Math.abs(z - w) < 0.8) || [-3.04, 3.04].some(w => Math.abs(z - w) < 0.6)) continue;
      [5.3, 6.7, 8.2].forEach(y => wallItem(g, box(0.03, 0.06, 0.06, 0.005), wallD, y, z, 0.0));
    }
    for(let i=0;i<12;i++){
      const z = -8.36 + i*1.52 + 0.76;
      if(i < 11) add(box(PT + 0.14, 0.13, 0.04, 0.005), wallD, WT - PT/2, RY + PH + 0.065, z, g);
    }
    // lightning air terminals along the parapet
    for(let i=0;i<6;i++){
      const z = -7.6 + i*3.04;
      add(box(0.14, 0.06, 0.14, 0.01), steel, WT - 0.12, RY + PH + 0.15, z, g);
      add(cyl(0.015, 0.02, 0.55, 4), steel, WT - 0.12, RY + PH + 0.45, z, g);
    }
    // conductor down the parapet face
    add(box(0.03, 0.03, 2*(WT - CH) - 0.6, 0.005), steel, WT - 0.03, RY + PH + 0.15, 0, g);
    // weep holes in each blast-wall foot (already) + apron expansion joints
    for(let i=0;i<8;i++){
      const z = -10.5 + i*3.0;
      add(box(1.1, 0.02, 0.05, 0.005), M(0x6f6d66), 11.45, PADH + 0.005, z, g);
    }
  });
  // apron kerb edge
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(([sx,sz]) => add(box(sx ? 0.25 : PAD, 0.06, sx ? PAD : 0.25, 0.02), M(0x7b7972), sx*(PAD/2 - 0.125), PADH + 0.03, sz*(PAD/2 - 0.125)));

  // roof membrane laps
  for(let i=0;i<11;i++){ const z = -8.6 + i*1.72; add(box(2*(WT - 0.6), 0.02, 0.05, 0.005), M(0x4f524f), 0, RY + 0.058, z); }

  // floodlights on the parapet corners
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz]) => {
    const c = (WT - CH*0.95/2 - 0.35), x = sx*c, z = sz*c, y = RY + PH + 0.12;
    add(box(0.3, 0.08, 0.3, 0.01), steel, x, y + 0.04, z);
    add(cyl(0.05, 0.06, 1.9, 6), steel, x, y + 1.0, z);
    add(box(0.7, 0.06, 0.08, 0.01), steel, x, y + 1.95, z).rotation.y = Math.atan2(sx, sz);
    [-0.3, 0.3].forEach(o => {
      const ox = o * Math.cos(Math.atan2(sx, sz)), oz = -o * Math.sin(Math.atan2(sx, sz));
      const h = add(box(0.3, 0.22, 0.26, 0.02), steel, x + ox + sx*0.08, y + 2.05, z + oz + sz*0.08);
      h.rotation.y = Math.atan2(sx, sz);
      add(box(0.2, 0.14, 0.04), mats.lamp, x + ox + sx*0.2, y + 2.03, z + oz + sz*0.2).rotation.y = Math.atan2(sx, sz);
    });
  });

  // insulated chilled-water pipes from the cooling units to the tower plinth, on sleepers
  [[1, 1], [-1, -1]].forEach(([sx, sz]) => {
    const g = faceGroup(Math.atan2(sx, sz));           // run outward along the diagonal
    [-0.25, 0.25].forEach(o => {
      add(cyl(0.11, 0.11, 2.6, 8), M(0xbfc1bb), o, RY + 0.45, 6.4, g).rotation.x = Math.PI/2;
    });
    for(let k=0;k<3;k++){
      const z = 5.4 + k*1.0;
      add(box(0.85, 0.3, 0.2, 0.02), steel, 0, RY + 0.2, z, g);
      [-0.25, 0.25].forEach(o => add(new THREE.TorusGeometry(0.13, 0.02, 4, 8, Math.PI), steel, o, RY + 0.45, z, g));
    }
    // circulating pump skid
    add(box(1.1, 0.25, 1.0, 0.02), wallD, 0, RY + 0.12, 7.75, g);
    add(box(0.9, 0.7, 0.8, 0.03), M(0x6f7d86), 0, RY + 0.6, 7.75, g);
    add(cyl(0.18, 0.18, 0.5, 8), dark, 0, RY + 1.05, 7.75, g);
  });

  // catwalk grating joints, floodlights and small antennas on the catwalk rail
  for(let i=0;i<36;i++){
    const th = i*Math.PI/18 + Math.PI/36, g = faceGroup(th);
    add(box(0.04, 0.02, CWR - AP - 0.1, 0.005), dark, 0, CWY + 0.1, (CWR + AP)/2, g);
  }
  [0, Math.PI/2, Math.PI, Math.PI*1.5].forEach((th, i) => {
    const g = faceGroup(th + Math.PI/30*3);
    add(box(0.12, 0.5, 0.12, 0.01), steel, 0, CWY + 1.2, CWR - 0.1, g);
    const h = add(box(0.34, 0.24, 0.3, 0.02), steel, 0, CWY + 1.5, CWR, g); h.rotation.x = -0.4;
    add(box(0.24, 0.14, 0.04), mats.lamp, 0, CWY + 1.45, CWR + 0.16, g).rotation.x = -0.4;
  });
  [Math.PI/5, Math.PI*0.7, Math.PI*1.3, Math.PI*1.8, Math.PI*0.42, Math.PI*1.05, Math.PI*1.55, Math.PI*1.95].forEach(th => {
    const g = faceGroup(th);
    add(box(0.08, 0.3, 0.2, 0.01), steel, 0, CWY + 1.1, CWR - 0.02, g);
    add(cyl(0.02, 0.03, 1.8, 4), dark, 0, CWY + 2.05, CWR + 0.06, g);
    add(cyl(0.05, 0.05, 0.08, 6), steel, 0, CWY + 1.2, CWR + 0.06, g);
  });
  // junction boxes beside the tower trays
  [Math.PI*11/6 + 0.16, Math.PI*5/6 + 0.16, Math.PI*7/6 - 0.2].forEach(th => {
    const g = faceGroup(th);
    [RY + 1.3, RY + 2.7].forEach(y => { add(box(0.5, 0.6, 0.2, 0.02), M(0x8c918d), 0.55, y, AP + 0.05, g); add(box(0.08, 0.08, 0.06), dark, 0.55, y - 0.36, AP + 0.05, g); });
  });

  // climbing ladder up the mast leg and feeder cables
  {
    const Q = MQ, y0 = MY0, y1 = MY1, leg = mLeg;
    for(let y = y0 + 0.4; y < y1 - 0.1; y += 0.42){
      const a = leg(0, y), b = leg(1, y);
      const m = [(a[0]*0.6 + b[0]*0.4), y, (a[2]*0.6 + b[2]*0.4)], n = [(a[0]*0.4 + b[0]*0.6), y, (a[2]*0.4 + b[2]*0.6)];
      bar(m, n, 0.018, rail, 4);
    }
    [0.4, 0.6].forEach(t => bar(
      [leg(0, y0)[0]*(1-t) + leg(1, y0)[0]*t, y0, leg(0, y0)[2]*(1-t) + leg(1, y0)[2]*t],
      [leg(0, y1)[0]*(1-t) + leg(1, y1)[0]*t, y1, leg(0, y1)[2]*(1-t) + leg(1, y1)[2]*t], 0.03, rail, 4));
    DISHES.forEach(([y, k]) => { const p = leg(k, y), q = leg(k, y0), w = (v, t) => [v[0] + (Q[0]-v[0])*t, v[1], v[2] + (Q[1]-v[2])*t]; bar(w([p[0], y - 0.1, p[2]], 0.18), w([q[0], y0 + 0.1, q[2]], 0.12), 0.04, dark, 4); });
  }

  // bolts down the tower ribs
  for(let i=0;i<12;i++){
    const rg = faceGroup(i*Math.PI/6 + Math.PI/12);
    for(let y = RY + 1.3; y < TY1 - 0.5; y += 1.3) add(box(0.1, 0.1, 0.06, 0.01), steel, 0, y, TR + 0.12, rg);
  }
  // rungs up the radar pedestal
    // mid-height rest platform on the mast
  [mH(9.0), mH(12.4)].forEach(y => {
    const pg = group(MQ[0], y, MQ[1]);
    const pr = MRB - (MRB - MRT)*(y - MY0)/(MY1 - MY0) + 0.5;
    add(cyl(pr, pr, 0.1, 6), steel, 0, 0, 0, pg);
    for(let k=0;k<12;k++){ const a = k*Math.PI/6; add(cyl(0.025, 0.025, 0.95, 4), rail, Math.cos(a)*(pr-0.07), 0.5, Math.sin(a)*(pr-0.07), pg); }
    const t = add(new THREE.TorusGeometry(pr-0.07, 0.03, 4, 18), rail, 0, 0.97, 0, pg); t.rotation.x = Math.PI/2;
    const t2 = add(new THREE.TorusGeometry(pr-0.07, 0.025, 4, 18), rail, 0, 0.5, 0, pg); t2.rotation.x = Math.PI/2;
  });
  // security cameras on the wall corners
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz]) => {
    const g = sideGroup(-Math.atan2(sz, sx));
    const d = (WB - CH/2)*Math.SQRT2, dTop = (2*WT - 0.95*CH)/Math.SQRT2, y = 5.6, xw = d + (dTop - d)*(y - PADH)/(RY - PADH);
    add(box(0.25, 0.25, 0.12, 0.02), steel, xw + 0.06, y, 0, g);
    add(box(0.35, 0.08, 0.08, 0.01), steel, xw + 0.3, y, 0, g);
    const c = add(box(0.42, 0.2, 0.2, 0.03), M(0xdcdcd6), xw + 0.55, y - 0.12, 0, g); c.rotation.z = -0.35;
  });
  // roof stair bulkhead with its own door
  {
    const bx = 0.5, bz = 7.6;
    add(box(3.0, 2.6, 2.2, 0.06), wallM, bx, RY + 1.3, bz).name = 'stair bulkhead';
    add(box(3.2, 0.16, 2.4, 0.03), wallD, bx, RY + 2.68, bz);
    add(box(0.1, 2.0, 1.1, 0.02), steel, bx + 1.52, RY + 1.0, bz);
    add(box(0.08, 1.85, 0.9, 0.02), M(0x4b5244), bx + 1.56, RY + 0.95, bz);
    add(box(0.08, 0.14, 0.7, 0.01), team, bx + 1.6, RY + 1.5, bz);
    add(box(0.5, 0.1, 1.4, 0.02), wallD, bx + 1.75, RY + 2.15, bz);
    add(box(0.2, 0.14, 0.24, 0.02), steel, bx + 1.6, RY + 2.3, bz + 0.85);
    add(box(0.9, 0.5, 0.1, 0.02), wallD, bx - 0.4, RY + 1.9, bz - 1.12);
    for(let k=0;k<3;k++) add(box(0.8, 0.05, 0.1, 0.005), dark, bx - 0.4, RY + 1.75 + k*0.13, bz - 1.17).rotation.x = -0.5;
  }
  // GPS pucks on the parapet coping
  [[9.95, 4.0], [9.95, -4.0], [-9.95, 4.0], [-9.95, -5.0]].forEach(([x, z]) => {
    add(cyl(0.05, 0.05, 0.4, 5), steel, x, RY + PH + 0.32, z);
    add(cyl(0.16, 0.16, 0.1, 8), M(0xe2e2dc), x, RY + PH + 0.55, z);
  });

  // conduit along each wall under the windows, with clips and junction boxes
  sides.forEach(S => {
    const g = sideGroup(S.phi), y = 5.12;
    wallItem(g, box(0.1, 0.1, 2*(WB - CH) - 1.4, 0.01), pipeM, y, 0, 0.06);
    for(let i=0;i<8;i++) wallItem(g, box(0.06, 0.16, 0.08, 0.01), steel, y, -7.9 + i*2.26, 0.09);
    wallItem(g, box(0.16, 0.36, 0.32, 0.02), M(0x8c918d), y + 0.05, -8.6, 0.1);
    wallItem(g, box(0.16, 0.36, 0.32, 0.02), M(0x8c918d), y + 0.05, 8.6, 0.1);
  });
  // disconnect switches on posts beside each cooling unit
  [[6.35, 3.1], [3.1, 6.6], [-6.35, -3.1], [-3.1, -6.6]].forEach(([x, z]) => {
    add(box(0.25, 0.06, 0.25, 0.01), steel, x, RY + 0.08, z);
    add(box(0.08, 1.1, 0.08, 0.01), steel, x, RY + 0.6, z);
    add(box(0.3, 0.4, 0.18, 0.02), M(0x8c918d), x, RY + 1.0, z + 0.12);
  });
  // more walkway pads to the cooling units and the radar pedestal
  for(let i=0;i<5;i++) add(box(0.9, 0.06, 0.9, 0.01), M(0x3e403e), -5.6 + i*0.0, RY + 0.08, -1.0 - i*1.0);
  for(let i=0;i<4;i++) add(box(0.9, 0.06, 0.9, 0.01), M(0x3e403e), -3.6 - i*0.7, RY + 0.08, 4.0 + i*0.7);
  // conduits down from the tower junction boxes
  [Math.PI*11/6 + 0.16, Math.PI*5/6 + 0.16, Math.PI*7/6 - 0.2].forEach(th => {
    const g = faceGroup(th);
    add(box(0.07, 1.0, 0.07, 0.005), pipeM, 0.55, RY + 1.8, AP + 0.05, g);
    add(box(0.07, 0.6, 0.07, 0.005), pipeM, 0.55, RY + 0.7, AP + 0.05, g);
  });
  // vestibule pilasters and anchor bolts
  [-2.0, 2.0].forEach(z => {
    add(box(0.3, 3.7, 0.4, 0.04), wallD, 11.6, PADH + 1.85, z);
    [0.8, 2.0, 3.2].forEach(y => add(box(0.06, 0.1, 0.1, 0.01), steel, 11.76, PADH + y, z));
  });
  // apron trench drains
  [[11.4, 6.0], [11.4, -6.0], [-11.4, 6.0], [-11.4, -6.0]].forEach(([x, z]) => add(box(0.7, 0.03, 1.4, 0.005), dark, x, PADH + 0.01, z));
}});
