// Lumberyard (standalone) — one bold sawmill building for the RTS roster.
// Lot 44 m x 32 m (same as the original Lumberyard). +X = front, +Z = right, +Y up. Pad underside at y = 0.
// Plan: log deck (x -21.5..-12) | main mill shed + lean-to (x -12..10) | twin drying kiln (x 10..21.5),
// sawdust bin + cyclone tower in the -Z/+X corner, fed by an inclined conveyor gallery over the lean-to.
registerVehicle({ id:'lumber-rts', name:'Lumberyard (standalone)', nation:'United States', role:'Collects and processes wood', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const R = K.root, team = mats.team;
  let seed = 4127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const PI = Math.PI;

  // ---------------- materials ----------------
  const concrete = paint(0xb9b4aa), concreteD = paint(0x9e9a90), concreteL = paint(0xc9c5bb);
  const wallM = paint(0xd8d3c5), ribM = paint(0xc8c3b5);
  const trimM = paint(0x3e4448), trimL = paint(0x5a6165);
  const roofM = paint(0xa4a9a9), roofRib = paint(0x919696);
  const leanM = paint(0xcfcab9), leanRib = paint(0xbfbaa9);
  const kilnM = paint(0xb4babd), kilnRib = paint(0xa3a9ac), kilnRoof = paint(0x8b8f90), kilnDoor = paint(0xc5cacc);
  const barkA = M(0x5c4733), barkB = M(0x4c3b2b), barkC = M(0x66503a), logEnd = M(0xd3ad72), logEndD = M(0xb88f57);
  const yel = paint(0xe2a91f), yelD = paint(0xb8861a);
  const galv = M(0x9ba1a1, {roughness:0.6}), galvD = M(0x858b8b, {roughness:0.6}), chrome = M(0xc0c5c8, {roughness:0.35});
  const green = paint(0x2f6b3a), skyM = M(0xc9cfc0, {roughness:0.4});
  const steel = mats.steel, dark = mats.dark, glass = mats.glass, lamp = mats.lamp, red = mats.red, rubber = mats.rubber;
  const PT = 0.25; // pad top

  // ---------------- helpers ----------------
  const B = (w,h,d,mat,x,y,z,p=R,bev=0.03) => add(box(w,h,d,bev), mat, x,y,z, p);
  const BX = (x0,x1,y0,y1,z0,z1,mat,p=R,bev=0.03) => add(box(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),bev), mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);
  function CY(r,h,mat,x,y,z,axis='y',seg=12,p=R,r2){
    const m = add(cyl(r, r2===undefined?r:r2, h, seg), mat, x,y,z,p);
    if(axis==='x') m.rotation.z = PI/2; else if(axis==='z') m.rotation.x = PI/2;
    return m;
  }
  const Yv = new THREE.Vector3(0,1,0), Zv = new THREE.Vector3(0,0,1);
  function rod(a,b,r,mat,seg=8,p=R){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2, p);
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m;
  }
  function bar(a,b,w,h,mat,p=R){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(box(w,h,L,0.015), mat, (A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2, p);
    m.quaternion.setFromUnitVectors(Zv, d.normalize()); return m;
  }
  const barks = [barkA, barkB, barkC];
  function log(len, r, x,y,z, p=R){ // log lying along world z
    const g = group(x,y,z,p);
    const t = add(cyl(r*0.97, r*1.03, len, 9), barks[Math.floor(rnd()*3)], 0,0,0, g); t.rotation.x = PI/2; t.rotation.y = rnd()*PI;
    const e1 = add(cyl(r*0.86, r*0.86, 0.04, 9), rnd()<0.5?logEnd:logEndD, 0, 0, len/2+0.005, g); e1.rotation.x = PI/2;
    const e2 = add(cyl(r*0.88, r*0.88, 0.04, 9), rnd()<0.5?logEnd:logEndD, 0, 0, -len/2-0.005, g); e2.rotation.x = PI/2;
    return g;
  }
  // ladder against a wall; rails along y, rungs across `axis` ('x' or 'z'), standing off from the wall
  function ladder(x, z, y0, y1, axis, cage){
    const w = 0.45;
    const r1 = axis==='x' ? [x-w/2, z] : [x, z-w/2], r2 = axis==='x' ? [x+w/2, z] : [x, z+w/2];
    [r1, r2].forEach(([a,b]) => BX(a-0.035, a+0.035, y0, y1, b-0.035, b+0.035, yel, R, 0.008));
    for(let y = y0+0.3; y < y1-0.1; y += 0.3){
      if(axis==='x') BX(x-w/2, x+w/2, y-0.02, y+0.02, z-0.02, z+0.02, yelD, R, 0.004);
      else BX(x-0.02, x+0.02, y-0.02, y+0.02, z-w/2, z+w/2, yelD, R, 0.004);
    }
    return {r1, r2};
  }

  // ======================= PAD =======================
  BX(-22, 22, 0, PT, -14.8, 14.8, concrete, R, 0.03);
  BX(10.4, 15.6, 0, PT, -16, -14.7, concrete, R, 0.03);      // under the cyclone tower
  BX(-21.2, -14.4, 0, PT, 14.7, 15.6, concrete, R, 0.03);     // under the deck stair
  // kerb edge band
  BX(-22.02, 22.02, PT-0.06, PT, -14.82, -14.76, concreteD, R, 0.005);
  BX(-22.02, 22.02, PT-0.06, PT, 14.76, 14.82, concreteD, R, 0.005);

  // ======================= MAIN MILL SHED =======================
  const SX0 = -12, SX1 = 10, SZ0 = -10, SZ1 = 14, EH = 10.5, RH = 14.5, SCZ = 2, HW = 12;
  const slope = (RH-EH)/HW, ang = Math.atan(slope);
  const roofAt = z => RH - Math.abs(z-SCZ)*slope;
  const DT = 3.25; // log deck top
  // concrete stem wall + walls
  BX(SX0, SX1, PT, 0.9, SZ1-0.25, SZ1+0.05, concreteD, R, 0.02);
  BX(SX0, SX1, PT, EH, SZ1-0.2, SZ1, wallM);
  BX(SX0, SX1, PT, EH, SZ0, SZ0+0.2, wallM);
  BX(SX0, SX0+0.2, PT, EH, SZ0, SZ1, wallM);
  BX(SX1-0.2, SX1, PT, EH, SZ0, SZ1, wallM);
  [SX0+0.1, SX1-0.1].forEach(x => {
    const t = extrude([[-HW,EH],[HW,EH],[0,RH]], 0.2, wallM, 0, R, 0.02);
    t.rotation.y = PI/2; t.position.set(x, 0, SCZ);
  });
  // wainscot on the +Z long wall
  BX(SX0-0.02, SX1, 0.9, 2.0, SZ1, SZ1+0.07, trimM, R, 0.01);
  // ribs (corrugation) — +Z wall
  const ribSp = 0.4;
  const OD0 = -5.5, OD1 = -1.0, ODH = 5.6; // overhead door on +Z wall
  for(let x = SX0+0.3; x < SX1-0.15; x += ribSp){
    if(x > OD0-0.1 && x < OD1+0.1) B(0.07, EH-ODH-0.25, 0.05, ribM, x, (ODH+0.2+EH)/2, SZ1+0.025, R, 0.01);
    else B(0.07, EH-2.05, 0.05, ribM, x, (2.0+EH)/2, SZ1+0.025, R, 0.01);
  }
  // -X gable above the log deck, skipping the log infeed opening
  const IZ0 = -3, IZ1 = 3, IH = 7.4;
  for(let z = SZ0+0.3; z < SZ1-0.15; z += ribSp){
    const top = roofAt(z) - 0.15;
    if(z > IZ0-0.1 && z < IZ1+0.1) B(0.05, top-IH-0.2, 0.07, ribM, SX0-0.025, (IH+0.2+top)/2, z, R, 0.01);
    else B(0.05, top-DT, 0.07, ribM, SX0-0.025, (DT+top)/2, z, R, 0.01);
  }
  // +X gable triangle above the kiln
  for(let z = SZ0+0.6; z < SZ1-0.3; z += ribSp){
    const top = roofAt(z) - 0.15; if(top - 10.3 < 0.25) continue;
    B(0.05, top-10.3, 0.07, ribM, SX1+0.025, (10.3+top)/2, z, R, 0.01);
  }
  // corner trims
  [[SX0,SZ1],[SX1,SZ1]].forEach(([x,z]) => B(0.18, EH-PT, 0.18, trimM, x, (EH+PT)/2, z, R, 0.01));
  B(0.18, EH-DT, 0.18, trimM, SX0, (EH+DT)/2, SZ0, R, 0.01);
  B(0.18, EH-9.4, 0.18, trimM, SX1, (EH+9.4)/2, SZ0, R, 0.01);
  // eave/rake fascia trim along the +Z top
  BX(SX0-0.05, SX1, EH-0.35, EH, SZ1, SZ1+0.09, trimM, R, 0.01);

  // ---- roof ----
  const OH = 0.45, RL = (SX1 - SX0) + OH, RCX = SX0 - OH + RL/2;
  const RS = HW/Math.cos(ang) + 0.55;
  function roofSide(s){
    const g = group(RCX, RH, SCZ, R); g.rotation.x = s*ang;
    B(RL, 0.16, RS, roofM, 0, 0.08, s*RS/2, g, 0.02);
    for(let x = -RL/2+0.25; x < RL/2-0.1; x += 0.45) B(0.07, 0.08, RS-0.1, roofRib, x, 0.2, s*RS/2, g, 0.01);
    // segmented team band near the ridge
    for(let i=0;i<9;i++){ const x0 = -RL/2 + i*RL/9 + 0.25, x1 = -RL/2 + (i+1)*RL/9 - 0.25; BX(x0, x1, 0.24, 0.28, s*1.4, s*2.6, team, g, 0.005); }
    // skylights
    for(let i=0;i<5;i++){ const x = -RL/2 + 2.3 + i*4.4; BX(x-1.0, x+1.0, 0.24, 0.27, s*5.0, s*7.4, skyM, g, 0.005); BX(x-1.08, x+1.08, 0.16, 0.25, s*4.92, s*7.48, trimL, g, 0.005); }
    // eave fascia + rake trim
    B(RL, 0.34, 0.07, trimM, 0, -0.05, s*(RS+0.035), g, 0.01);
    B(0.09, 0.32, RS, trimM, -RL/2-0.045, 0.07, s*RS/2, g, 0.01);
    // snow guards / bolt rows
    for(let x = -RL/2+0.7; x < RL/2-0.3; x += 0.9) B(0.25, 0.06, 0.06, steel, x, 0.27, s*(RS-0.6), g, 0.005);
    return g;
  }
  roofSide(1); roofSide(-1);
  B(RL+0.1, 0.18, 0.8, trimM, RCX, RH+0.2, SCZ, R, 0.02);           // ridge cap
  // ridge ventilators
  for(let i=0;i<5;i++){
    const x = SX0 + 1.8 + i*4.5;
    BX(x-0.9, x+0.9, RH+0.25, RH+0.75, SCZ-0.6, SCZ+0.6, trimL, R, 0.02);
    BX(x-1.0, x+1.0, RH+0.75, RH+0.9, SCZ-0.8, SCZ+0.8, trimM, R, 0.02);
    for(let k=0;k<4;k++) BX(x-0.8+k*0.53, x-0.74+k*0.53, RH+0.3, RH+0.72, SCZ-0.66, SCZ+0.66, steel, R, 0.004);
  }
  // gutter + downspouts on the +Z side
  const eaveZ = RS*Math.cos(ang), eaveY = RH - RS*Math.sin(ang);
  B(RL, 0.22, 0.24, trimL, RCX, eaveY-0.13, SCZ+eaveZ+0.15, R, 0.02);
  [SX0+0.5, -6.5, 2.5, SX1-0.5].forEach(x => {
    const zw = SZ1+0.13, zg = SCZ+eaveZ+0.15;
    BX(x-0.09, x+0.09, PT, eaveY-0.1, zw-0.09, zw+0.09, trimL, R, 0.01);
    BX(x-0.09, x+0.09, eaveY-0.32, eaveY-0.1, zw-0.09, zg, trimL, R, 0.01);
    BX(x-0.16, x+0.16, PT, PT+0.12, zw-0.1, zw+0.35, trimL, R, 0.01);
    [2.6, 5.4, 8.2].forEach(yy => BX(x-0.11, x+0.11, yy, yy+0.05, SZ1, zw+0.1, steel, R, 0.005));
  });
  // segmented team fascia band on the +Z long wall
  for(let i=0;i<10;i++){ const x0 = SX0 + 0.4 + i*(SX1-SX0-0.8)/10 + 0.12, x1 = SX0 + 0.4 + (i+1)*(SX1-SX0-0.8)/10 - 0.12; BX(x0, x1, 8.7, 9.4, SZ1+0.05, SZ1+0.11, team, R, 0.01); }
  // team band on both gable triangles
  BX(SX0-0.11, SX0-0.05, 12.0, 12.6, SCZ-3.6, SCZ+3.6, team, R, 0.01);
  BX(SX1+0.05, SX1+0.11, 11.4, 12.0, SCZ-5.4, SCZ+5.4, team, R, 0.01);
  // gable louvres
  [[SX0-0.06, -1],[SX1+0.06, 1]].forEach(([x,s]) => {
    BX(x-0.06, x+0.06, 12.9, 13.9, SCZ-0.9, SCZ+0.9, trimM, R, 0.01);
    for(let k=0;k<4;k++) BX(x+s*0.05-0.04, x+s*0.05+0.04, 13.05+k*0.22, 13.13+k*0.22, SCZ-0.8, SCZ+0.8, trimL, R, 0.003);
  });

  // windows (two rows) on the +Z wall
  function winZ(x, y, z, s){
    BX(x-0.75, x+0.75, y-0.55, y+0.55, z, z+s*0.09, trimM, R, 0.01);
    BX(x-0.65, x+0.65, y-0.45, y+0.45, z+s*0.07, z+s*0.11, glass, R, 0.005);
    BX(x-0.03, x+0.03, y-0.45, y+0.45, z+s*0.07, z+s*0.13, trimM, R, 0.003);
    BX(x-0.85, x+0.85, y-0.66, y-0.55, z, z+s*0.18, trimL, R, 0.005);
  }
  [-10.2, -8.0, 1.0, 3.4, 5.8, 8.2].forEach(x => winZ(x, 3.6, SZ1+0.04, 1));
  [-10.2, -8.0, -5.8, -3.6, -1.4, 1.0, 3.4, 5.8, 8.2].forEach(x => winZ(x, 7.2, SZ1+0.04, 1));
  // overhead door on +Z wall (closed)
  BX(OD0, OD1, 0.9, ODH, SZ1+0.02, SZ1+0.1, trimL, R, 0.01);
  for(let y = 1.2; y < ODH-0.1; y += 0.32) BX(OD0+0.05, OD1-0.05, y-0.025, y+0.025, SZ1+0.1, SZ1+0.13, trimM, R, 0.004);
  BX(OD0-0.25, OD1+0.25, ODH, ODH+0.6, SZ1+0.02, SZ1+0.5, trimM, R, 0.02);
  BX(OD0-0.2, OD0, PT, ODH, SZ1+0.02, SZ1+0.22, trimM, R, 0.01); BX(OD1, OD1+0.2, PT, ODH, SZ1+0.02, SZ1+0.22, trimM, R, 0.01);
  BX(OD0, OD1, PT, 0.9, SZ1+0.02, SZ1+0.12, trimL, R, 0.01);
  [OD0-0.5, OD1+0.5].forEach(x => { CY(0.13, 1.1, yel, x, PT+0.55, SZ1+0.4, 'y', 10); CY(0.14, 0.08, dark, x, PT+1.14, SZ1+0.4, 'y', 10); });
  // man doors with canopies
  function manDoor(x, z, s, mat, y0=PT){
    BX(x-0.55, x+0.55, y0, y0+2.25, z, z+s*0.08, trimM, R, 0.01);
    BX(x-0.45, x+0.45, y0, y0+2.15, z+s*0.05, z+s*0.1, mat, R, 0.01);
    BX(x+0.25, x+0.33, y0+1.0, y0+1.08, z+s*0.1, z+s*0.15, chrome, R, 0.004);
    BX(x-0.8, x+0.8, y0+2.5, y0+2.58, z, z+s*0.9, trimL, R, 0.01);
    [-0.7, 0.7].forEach(dx => bar([x+dx, y0+2.5, z+s*0.85], [x+dx, y0+3.1, z+s*0.03], 0.04, 0.04, steel));
    BX(x-0.8, x+0.8, y0, y0+0.12, z, z+s*1.0, concreteL, R, 0.01);
  }
  manDoor(-0.3+0.0+0.6+0.7, SZ1+0.04, 1, team);
  manDoor(-9.1, SZ1+0.04, 1, trimL);
  function wallPackZ(x, y, z, s){
    BX(x-0.2, x+0.2, y-0.15, y+0.15, z, z+s*0.22, trimM, R, 0.01);
    BX(x-0.15, x+0.15, y-0.2, y-0.13, z+s*0.02, z+s*0.2, lamp, R, 0.005);
  }
  [-10.9, -6.9, -0.2, 4.6, 9.2].forEach(x => wallPackZ(x, 5.4, SZ1+0.06, 1));

  // ---- -X gable: log infeed opening at deck level ----
  BX(SX0-0.02, SX0+0.01, DT, IH, IZ0, IZ1, dark, R, 0.005);
  BX(SX0-0.18, SX0+0.02, DT, IH, IZ0-0.25, IZ0, trimM, R, 0.01);
  BX(SX0-0.18, SX0+0.02, DT, IH, IZ1, IZ1+0.25, trimM, R, 0.01);
  BX(SX0-0.18, SX0+0.02, IH, IH+0.3, IZ0-0.25, IZ1+0.25, trimM, R, 0.01);
  for(let z = IZ0+0.15; z < IZ1-0.05; z += 0.3) BX(SX0-0.08, SX0-0.03, DT+0.9, IH, z-0.12, z+0.12, rubber, R, 0.004); // strip curtain
  BX(SX0-0.7, SX0, IH+0.3, IH+0.45, IZ0-0.6, IZ1+0.6, trimL, R, 0.01); // hood
  [IZ0-0.5, IZ1+0.5].forEach(z => bar([SX0-0.65, IH+0.32, z], [SX0-0.02, IH+0.9, z], 0.05, 0.05, steel));
  [-7.5, 10.5].forEach(z => winZgable(z, 8.4));
  function winZgable(z, y){
    BX(SX0-0.09, SX0, y-0.55, y+0.55, z-0.75, z+0.75, trimM, R, 0.01);
    BX(SX0-0.11, SX0-0.07, y-0.45, y+0.45, z-0.65, z+0.65, glass, R, 0.005);
    BX(SX0-0.13, SX0-0.07, y-0.45, y+0.45, z-0.03, z+0.03, trimM, R, 0.003);
    BX(SX0-0.18, SX0, y-0.66, y-0.55, z-0.85, z+0.85, trimL, R, 0.005);
  }
  [-5.5, 7.5].forEach(z => { BX(SX0-0.22, SX0, 6.6, 6.9, z-0.2, z+0.2, trimM, R, 0.01); BX(SX0-0.2, SX0-0.02, 6.48, 6.6, z-0.15, z+0.15, lamp, R, 0.004); });

  // ======================= LEAN-TO (trim / planer shed) on the -Z side =======================
  const LZ0 = -14, LE = 7.5, LH = 9.5;
  const lroof = z => LE + (z - LZ0) / (SZ0 - LZ0) * (LH - LE);
  BX(SX0, SX1, PT, 0.9, LZ0-0.05, LZ0+0.25, concreteD, R, 0.02);
  BX(SX0, SX1, PT, LE, LZ0, LZ0+0.2, leanM);
  [SX0, SX1-0.2].forEach(x => {
    const t = extrude([[LZ0,PT],[SZ0,PT],[SZ0,LH],[LZ0,LE]], 0.2, leanM, 0, R, 0.02);
    t.rotation.y = -PI/2; t.position.set(x+0.1, 0, 0);
  });
  BX(SX0-0.02, SX1+0.02, 0.9, 2.0, LZ0-0.07, LZ0, trimM, R, 0.01);
  const LD0 = 2.0, LD1 = 5.6, LDH = 5.0;
  for(let x = SX0+0.3; x < SX1-0.15; x += ribSp){
    if(x > LD0-0.1 && x < LD1+0.1) B(0.07, LE-LDH-0.4, 0.05, leanRib, x, (LDH+0.2+LE-0.2)/2, LZ0-0.025, R, 0.01);
    else B(0.07, LE-2.25, 0.05, leanRib, x, (2.0+LE-0.2)/2, LZ0-0.025, R, 0.01);
  }
  // lean-to gable ribs at the +X end (faces the tower)
  for(let z = LZ0+0.3; z < SZ0-0.1; z += ribSp){ const top = lroof(z)-0.15; B(0.05, top-2.0, 0.07, leanRib, SX1+0.025, (2+top)/2, z, R, 0.01); }
  BX(SX1, SX1+0.07, 0.9, 2.0, LZ0, SZ0, trimM, R, 0.01);
  [[SX0,LZ0],[SX1,LZ0]].forEach(([x,z]) => B(0.18, LE-PT, 0.18, trimM, x, (LE+PT)/2, z, R, 0.01));
  // lean-to roof
  const lang = Math.atan((LH-LE)/(SZ0-LZ0)), LRS = (SZ0-LZ0)/Math.cos(lang) + 0.5;
  {
    const g = group(RCX, LH, SZ0, R); g.rotation.x = -lang; // local -z runs down to the eave
    B(RL, 0.14, LRS, roofM, 0, 0.07, -LRS/2, g, 0.02);
    for(let x = -RL/2+0.25; x < RL/2-0.1; x += 0.45) B(0.07, 0.07, LRS-0.1, roofRib, x, 0.17, -LRS/2, g, 0.01);
    B(RL, 0.3, 0.07, trimM, 0, -0.04, -LRS-0.035, g, 0.01);
    B(0.09, 0.3, LRS, trimM, -RL/2-0.045, 0.06, -LRS/2, g, 0.01);
    B(RL, 0.2, 0.25, trimM, 0, 0.1, -0.05, g, 0.01); // flashing against the main wall
  }
  // gutter + downspouts on the lean-to
  const leY = LH - LRS*Math.sin(lang), leZ = SZ0 - LRS*Math.cos(lang);
  B(RL, 0.2, 0.22, trimL, RCX, leY-0.12, leZ-0.13, R, 0.02);
  [SX0+0.5, -6.0, 0.6, SX1-0.5].forEach(x => {
    const zw = LZ0-0.13, zg = leZ-0.13;
    BX(x-0.09, x+0.09, PT, leY-0.1, zw-0.09, zw+0.09, trimL, R, 0.01);
    BX(x-0.09, x+0.09, leY-0.3, leY-0.1, Math.min(zg,zw)-0.09, Math.max(zg,zw)+0.09, trimL, R, 0.01);
    BX(x-0.16, x+0.16, PT, PT+0.12, zw-0.35, zw+0.1, trimL, R, 0.01);
    [2.6, 5.2].forEach(yy => BX(x-0.11, x+0.11, yy, yy+0.05, zw-0.1, LZ0, steel, R, 0.005));
  });
  // segmented team band on the lean-to (the -Z long side)
  for(let i=0;i<10;i++){ const x0 = SX0 + 0.4 + i*(SX1-SX0-0.8)/10 + 0.12, x1 = SX0 + 0.4 + (i+1)*(SX1-SX0-0.8)/10 - 0.12; BX(x0, x1, 5.9, 6.6, LZ0-0.11, LZ0-0.05, team, R, 0.01); }
  // and on the main wall clerestory above the lean-to roof
  for(let i=0;i<8;i++){ const x0 = SX0 + 0.5 + i*(SX1-SX0-1)/8 + 0.15, x1 = SX0 + 0.5 + (i+1)*(SX1-SX0-1)/8 - 0.15; BX(x0, x1, 9.75, 10.2, SZ0-0.1, SZ0-0.02, team, R, 0.01); }
  BX(SX0-0.05, SX1, EH-0.3, EH, SZ0-0.09, SZ0, trimM, R, 0.01);
  // lean-to windows, door, overhead door, lights
  function winNZ(x, y){ winZ(x, y, LZ0-0.04, -1); }
  [-10.2, -7.8, -3.0, -0.6, 7.8].forEach(x => winNZ(x, 3.6));
  BX(LD0, LD1, 0.9, LDH, LZ0-0.1, LZ0-0.02, trimL, R, 0.01);
  for(let y = 1.2; y < LDH-0.1; y += 0.32) BX(LD0+0.05, LD1-0.05, y-0.025, y+0.025, LZ0-0.13, LZ0-0.1, trimM, R, 0.004);
  BX(LD0-0.25, LD1+0.25, LDH, LDH+0.55, LZ0-0.48, LZ0-0.02, trimM, R, 0.02);
  BX(LD0-0.2, LD0, PT, LDH, LZ0-0.22, LZ0-0.02, trimM, R, 0.01); BX(LD1, LD1+0.2, PT, LDH, LZ0-0.22, LZ0-0.02, trimM, R, 0.01);
  BX(LD0, LD1, PT, 0.9, LZ0-0.12, LZ0-0.02, trimL, R, 0.01);
  manDoor(-5.4, LZ0-0.04, -1, team);
  [-11.0, -4.2, 0.9, 6.6, 9.3].forEach(x => wallPackZ(x, 5.0, LZ0-0.06, -1));
  // exhaust fans high on the lean-to wall
  [-9.0, 7.9].forEach(x => {
    BX(x-0.7, x+0.7, 4.35, 5.65, LZ0-0.14, LZ0, trimM, R, 0.02);
    for(let k=0;k<5;k++) BX(x-0.6, x+0.6, 4.48+k*0.24, 4.54+k*0.24, LZ0-0.22, LZ0-0.12, trimL, R, 0.004);
  });

  // ======================= LOG DECK against the -X gable =======================
  const DX0 = -21.5, DX1 = SX0, DZ0 = -14, DZ1 = 14;
  BX(DX0, DX1, PT, DT, DZ0, DZ1, concrete, R, 0.06);
  // outer-face pilasters and reveal lines
  for(let z = DZ0+0.4; z <= DZ1-0.3; z += 3.5) BX(DX0-0.25, DX0+0.05, PT, DT-0.05, z-0.35, z+0.35, concreteL, R, 0.03);
  [[DZ0, -1],[DZ1, 1]].forEach(([z,s]) => { for(let x = DX0+0.4; x < DX1-0.2; x += 3.0) BX(x-0.35, x+0.35, PT, DT-0.05, z+s*0.05-0.15, z+s*0.05+0.15, concreteL, R, 0.03); });
  [1.2, 2.2].forEach(y => {
    BX(DX0-0.03, DX0+0.01, y-0.03, y+0.03, DZ0+0.1, DZ1-0.1, concreteD, R, 0.004);
    [DZ0-0.01, DZ1+0.01].forEach(z => BX(DX0+0.1, DX1-0.1, y-0.03, y+0.03, z-0.02, z+0.02, concreteD, R, 0.004));
  });
  // steel edge angle along the deck top
  BX(DX0-0.06, DX1, DT-0.12, DT+0.04, DZ0-0.06, DZ0+0.06, steel, R, 0.01);
  BX(DX0-0.06, DX1, DT-0.12, DT+0.04, DZ1-0.06, DZ1+0.06, steel, R, 0.01);
  BX(DX0-0.06, DX0+0.06, DT-0.12, DT+0.04, DZ0, DZ1, steel, R, 0.01);
  // skids along X
  for(let z = DZ0+0.75; z < DZ1-0.5; z += 1.5) BX(DX0+0.3, DX1-1.9, DT, DT+0.2, z-0.12, z+0.12, steel, R, 0.015);
  // transfer chain deck in front of the infeed
  BX(DX1-1.9, DX1, DT, DT+0.08, DZ0+0.4, DZ1-0.4, trimL, R, 0.01);
  for(let z = IZ0+0.4; z < IZ1; z += 1.05){
    BX(DX1-3.2, DX1, DT+0.08, DT+0.22, z-0.1, z+0.1, dark, R, 0.01);
    for(let x = DX1-3.05; x < DX1-0.1; x += 0.35) BX(x-0.08, x+0.08, DT+0.22, DT+0.3, z-0.12, z+0.12, steel, R, 0.004);
  }
  [IZ0-0.3, IZ1+0.3].forEach(z => { BX(DX1-1.9, DX1, DT+0.08, DT+1.0, z-0.12, z+0.12, yel, R, 0.02); });
  log(5.6, 0.34, DX1-1.0, DT+0.3+0.34, 0);
  // stanchions (I-beams) along the outer edge
  const SH = 9.9, SXp = DX0+0.25;
  const stanZ = []; for(let z = DZ0+0.2; z <= DZ1-0.2+0.01; z += (DZ1-DZ0-0.4)/8) stanZ.push(z);
  stanZ.forEach((z, i) => {
    BX(SXp-0.06, SXp+0.06, DT, SH, z-0.2, z+0.2, yel, R, 0.01);           // web
    BX(SXp-0.22, SXp-0.06, DT, SH, z-0.22, z+0.22, yel, R, 0.01);         // flanges
    BX(SXp+0.06, SXp+0.22, DT, SH, z-0.22, z+0.22, yel, R, 0.01);
    BX(SXp-0.35, SXp+0.35, DT, DT+0.06, z-0.35, z+0.35, steel, R, 0.005); // base plate
    [[-0.27,-0.27],[0.27,-0.27],[-0.27,0.27],[0.27,0.27]].forEach(([dx,dz]) => CY(0.04, 0.1, galv, SXp+dx, DT+0.1, z+dz, 'y', 6));
    BX(SXp-0.25, SXp+0.25, SH, SH+0.06, z-0.25, z+0.25, steel, R, 0.005); // cap
    BX(SXp-0.25, SXp-0.21, SH-1.3, SH-0.6, z-0.24, z+0.24, team, R, 0.004);  // team bands
    BX(SXp+0.21, SXp+0.25, SH-1.3, SH-0.6, z-0.24, z+0.24, team, R, 0.004);
  });
  // waler rails tying the stanchion tops
  [SH-0.25, 6.4].forEach(y => BX(SXp-0.3, SXp-0.22, y-0.12, y+0.12, DZ0+0.0, DZ1-0.0, yelD, R, 0.01));
  // bay end stanchions at both ends + centre divider posts
  [DZ0+0.2, DZ1-0.2, 0].forEach(z => {
    [-18.6, -16.0].forEach(x => {
      BX(x-0.2, x+0.2, DT, 7.6, z-0.06, z+0.06, yel, R, 0.01);
      BX(x-0.22, x+0.22, DT, 7.6, z-0.2, z-0.06, yel, R, 0.01);
      BX(x-0.22, x+0.22, DT, 7.6, z+0.06, z+0.2, yel, R, 0.01);
      BX(x-0.32, x+0.32, DT, DT+0.06, z-0.32, z+0.32, steel, R, 0.005);
      BX(x-0.24, x+0.24, 7.6, 7.66, z-0.24, z+0.24, steel, R, 0.005);
    });
    if(z !== 0) [4.6, 6.8].forEach(y => BX(SXp, -16.0, y-0.1, y+0.1, z-0.08, z+0.08, yelD, R, 0.01));
  });
  // log stacks: two bays, logs lying along Z, piled against the stanchions
  const lr = 0.36, rows = [10,9,8,7,6,5,4,3,2];
  [[-7.15, DZ0+0.55, -0.35],[7.15, 0.35, DZ1-0.55]].forEach(([zc, za, zb]) => {
    const Lmax = zb - za;
    rows.forEach((n, j) => {
      const x0 = SXp + 0.24 + lr + (j%2)*lr, y = DT + 0.2 + lr + j*lr*2*0.866;
      for(let i=0;i<n;i++){
        const L = Lmax - rnd()*0.6, zz = zc + (rnd()-0.5)*0.25;
        log(L, lr*(0.95+rnd()*0.08), x0 + i*lr*2, y, zz);
      }
    });
  });
  // stair from the pad up to the deck (on the +Z end face)
  {
    const sz0 = DZ1+0.02, sz1 = DZ1+1.05, nSteps = 15, run = 0.28, x0 = -14.6;
    const rise = (DT - PT) / nSteps;
    for(let k=0;k<nSteps;k++){
      const x = x0 - k*run, y = PT + (k+1)*rise;
      BX(x-run, x+0.02, y-0.05, y, sz0+0.05, sz1-0.05, galv, R, 0.005);
    }
    const xa = x0, xb = x0 - nSteps*run;
    bar([xa, PT+0.05, sz1-0.03], [xb, DT, sz1-0.03], 0.06, 0.25, steel);
    bar([xa, PT+0.05, sz0+0.03], [xb, DT, sz0+0.03], 0.06, 0.25, steel);
    BX(xb-0.9, xb, DT-0.06, DT, sz0, sz1, galv, R, 0.005); // landing
    BX(xb-0.9, xb-0.75, PT, DT-0.06, sz1-0.15, sz1, steel, R, 0.005);
    for(let k=0;k<=5;k++){ const x = xa - k*(nSteps*run)/5, y = PT + (xa-x)/(nSteps*run)*(DT-PT); BX(x-0.03, x+0.03, y, y+1.05, sz1-0.05, sz1+0.01, yel, R, 0.005); }
    bar([xa, PT+1.05, sz1-0.02], [xb, DT+1.05, sz1-0.02], 0.05, 0.05, yel);
    bar([xa, PT+0.55, sz1-0.02], [xb, DT+0.55, sz1-0.02], 0.04, 0.04, yel);
    BX(xb-0.9, xb, DT+1.0, DT+1.06, sz1-0.05, sz1+0.01, yel, R, 0.005);
    BX(xb-0.93, xb-0.87, DT, DT+1.06, sz1-0.05, sz1+0.01, yel, R, 0.005);
  }

  // ======================= DRYING KILN (two chambers) at +X =======================
  const KX0 = SX1, KX1 = 21.5, KZ0 = -12, KZ1 = 14, KH = 10.2, KC = 1.0;
  BX(KX0, KX1, PT, KC, KZ0, KZ1, concreteD, R, 0.03);              // concrete curb
  BX(KX0, KX1-0.05, KC, KH, KZ0+0.05, KZ1-0.05, kilnM, R, 0.04);   // insulated shell
  BX(KX0, KX1+0.05, KH-0.05, KH+0.35, KZ0-0.05, KZ1+0.05, trimM, R, 0.02); // coping
  BX(KX0+0.15, KX1-0.1, KH+0.35, KH+0.4, KZ0+0.1, KZ1-0.1, kilnRoof, R, 0.01); // roof membrane
  BX(KX0, KX1+0.05, KC-0.12, KC+0.05, KZ0-0.05, KZ1+0.05, trimL, R, 0.01); // base flashing
  // panel seams
  for(let x = KX0+1.0; x < KX1-0.4; x += 0.9){
    BX(x-0.05, x+0.05, KC+0.05, KH-0.05, KZ1-0.07, KZ1+0.02, kilnRib, R, 0.006);
    BX(x-0.05, x+0.05, KC+0.05, KH-0.05, KZ0-0.02, KZ0+0.07, kilnRib, R, 0.006);
  }
  [4.0, 7.2].forEach(y => {
    BX(KX0+0.1, KX1-0.1, y-0.04, y+0.04, KZ1-0.05, KZ1+0.04, kilnRib, R, 0.004);
    BX(KX0+0.1, KX1-0.1, y-0.04, y+0.04, KZ0-0.04, KZ0+0.05, kilnRib, R, 0.004);
  });
  // corner posts
  [[KX1, KZ0],[KX1, KZ1],[KX0, KZ0]].forEach(([x,z]) => BX(x-0.14, x+0.14, KC, KH-0.05, z-0.14, z+0.14, trimM, R, 0.01));
  // front face: two big doors with a pilaster between
  const doors = [[-11.0, -0.4],[2.4, 13.0]];
  const DH = 8.4, FX = KX1-0.05;
  BX(FX-0.05, FX+0.25, KC, KH-0.05, -0.4+0.05, 2.4-0.05, trimL, R, 0.02); // centre pilaster
  [-11.9, 13.9].forEach(z => BX(FX-0.05, FX+0.2, KC, KH-0.05, z-0.3, z+0.3, trimL, R, 0.02));
  doors.forEach(([z0, z1], di) => {
    // frame
    BX(FX, FX+0.3, KC, DH+0.35, z0-0.3, z0, trimM, R, 0.01);
    BX(FX, FX+0.3, KC, DH+0.35, z1, z1+0.3, trimM, R, 0.01);
    BX(FX, FX+0.3, DH, DH+0.35, z0-0.3, z1+0.3, trimM, R, 0.01);
    // door leaf
    BX(FX+0.05, FX+0.4, KC+0.05, DH-0.05, z0+0.05, z1-0.05, kilnDoor, R, 0.03);
    for(let y = KC+0.5; y < DH-0.3; y += 0.62) BX(FX+0.4, FX+0.5, y-0.06, y+0.06, z0+0.2, z1-0.2, kilnRib, R, 0.01);
    for(let z = z0+0.9; z < z1-0.5; z += 1.75) BX(FX+0.4, FX+0.52, KC+0.2, DH-0.25, z-0.07, z+0.07, kilnRib, R, 0.01);
    // team stripe across the door
    BX(FX+0.5, FX+0.56, 6.2, 6.9, z0+0.25, z1-0.25, team, R, 0.006);
    BX(FX+0.5, FX+0.56, 1.8, 2.1, z0+0.25, z1-0.25, team, R, 0.006);
    // perimeter clamp dogs
    for(let y = KC+0.7; y < DH-0.3; y += 1.1){
      [z0+0.0, z1-0.0].forEach(z => { BX(FX+0.28, FX+0.55, y-0.1, y+0.1, z-0.14, z+0.14, steel, R, 0.01); CY(0.05, 0.25, chrome, FX+0.6, y, z, 'x', 6); });
    }
    for(let z = z0+0.8; z < z1-0.4; z += 1.4) BX(FX+0.28, FX+0.55, DH-0.12, DH+0.1, z-0.12, z+0.12, steel, R, 0.01);
    // door hanger track + trolleys
    BX(FX+0.3, FX+0.7, DH+0.55, DH+0.85, z0-0.6, z1+0.6, steel, R, 0.02);
    for(let z = z0-0.3; z <= z1+0.35; z += 2.0) BX(FX+0.3, FX+0.36, DH+0.35, DH+0.85, z-0.08, z+0.08, steel, R, 0.005);
    for(let z = z0+1.0; z < z1-0.5; z += 2.8){
      CY(0.18, 0.12, dark, FX+0.5, DH+0.55, z, 'z', 10);
      BX(FX+0.44, FX+0.56, DH-0.05, DH+0.55, z-0.06, z+0.06, steel, R, 0.005);
    }
    // light over the door and a control box beside it
    const zc = (z0+z1)/2;
    BX(FX+0.3, FX+0.6, DH+1.0, DH+1.2, zc-0.25, zc+0.25, trimM, R, 0.01);
    BX(FX+0.35, FX+0.58, DH+0.92, DH+1.0, zc-0.2, zc+0.2, lamp, R, 0.004);
    void di;
  });
  // control cabinets on the centre pilaster
  [[1.2, 3.2]].forEach(([y0, y1]) => {
    BX(FX+0.25, FX+0.6, y0+0.4, y1, 0.0, 2.0, trimL, R, 0.02);
    BX(FX+0.6, FX+0.64, y0+0.5, y1-0.1, 0.1, 0.95, kilnDoor, R, 0.005);
    BX(FX+0.6, FX+0.64, y0+0.5, y1-0.1, 1.05, 1.9, kilnDoor, R, 0.005);
    [0.4, 1.6].forEach(z => CY(0.05, 0.06, red, FX+0.66, y1-0.35, z, 'x', 8));
    [0.85, 1.15].forEach(z => BX(FX+0.62, FX+0.68, y0+1.2, y0+1.3, z-0.02, z+0.02, chrome, R, 0.003));
  });
  // steam header above the doors with brackets and drops
  const HY = 9.6, HXp = FX+0.7;
  rod([HXp, HY, KZ0+0.3], [HXp, HY, KZ1-0.3], 0.14, galvD, 10);
  for(let z = KZ0+0.8; z < KZ1-0.4; z += 1.6){ BX(FX-0.02, HXp+0.05, HY-0.2, HY-0.12, z-0.06, z+0.06, steel, R, 0.004); BX(HXp-0.02, HXp+0.02, HY-0.2, HY+0.18, z-0.05, z+0.05, steel, R, 0.004); }
  [0.2, 1.8].forEach(z => {
    rod([HXp, HY, z], [HXp, KC+0.2, z], 0.08, galvD, 8);
    CY(0.18, 0.04, red, HXp+0.12, 4.5, z, 'x', 10); CY(0.03, 0.14, steel, HXp+0.05, 4.5, z, 'x', 6);
    BX(FX, HXp, 6.0, 6.08, z-0.05, z+0.05, steel, R, 0.004);
  });
  // roof: vents (pairs with flaps), catwalk, guardrail
  [[-5.7],[7.7]].forEach(([zc]) => {
    for(let i=0;i<5;i++){
      const x = KX0+1.3 + i*2.1;
      [-1.2, 1.2].forEach(dz => {
        BX(x-0.45, x+0.45, KH+0.35, KH+0.9, zc+dz-0.45, zc+dz+0.45, kilnRib, R, 0.02);
        const lid = B(1.05, 0.08, 1.05, trimL, x, KH+0.98, zc+dz, R, 0.01); lid.rotation.x = dz>0 ? -0.18 : 0.18;
        BX(x-0.05, x+0.05, KH+0.85, KH+1.05, zc+dz-0.05, zc+dz+0.05, steel, R, 0.004);
      });
    }
    // fan-deck hump along each chamber
    BX(KX0+0.5, KX1-1.3, KH+0.35, KH+1.4, zc-0.45+0.0-3.9+0.0, zc-0.45+0.0-3.9+0.9, kilnM, R, 0.03);
    for(let x = KX0+1.0; x < KX1-1.5; x += 1.0) BX(x-0.04, x+0.04, KH+0.4, KH+1.45, zc-4.39, zc-3.4, kilnRib, R, 0.004);
    BX(KX0+0.5, KX1-1.3, KH+1.4, KH+1.5, zc-4.45, zc-3.3, trimM, R, 0.01);
    // grating walkway between the vent rows
    BX(KX0+0.6, KX1-1.0, KH+0.4, KH+0.5, zc-0.5, zc+0.5, galv, R, 0.005);
    for(let x = KX0+0.9; x < KX1-1.1; x += 0.5) BX(x-0.02, x+0.02, KH+0.5, KH+0.53, zc-0.5, zc+0.5, galvD, R, 0.002);
  });
  // perimeter guardrail on the kiln roof (+X, +Z and -Z edges)
  const GY0 = KH+0.35, GY1 = KH+1.45;
  for(let x = KX0+0.4; x <= KX1-0.2; x += 1.2){ [KZ0+0.15, KZ1-0.15].forEach(z => BX(x-0.04, x+0.04, GY0, GY1, z-0.04, z+0.04, yel, R, 0.004)); }
  for(let z = KZ0+0.15; z <= KZ1-0.15; z += 1.3) BX(KX1-0.19, KX1-0.11, GY0, GY1, z-0.04, z+0.04, yel, R, 0.004);
  [GY1, (GY0+GY1)/2].forEach(y => {
    BX(KX0+0.4, KX1-0.11, y-0.04, y+0.04, KZ0+0.11, KZ0+0.19, yel, R, 0.004);
    BX(KX0+0.4, KX1-0.11, y-0.04, y+0.04, KZ1-0.19, KZ1-0.11, yel, R, 0.004);
    BX(KX1-0.19, KX1-0.11, y-0.04, y+0.04, KZ0+0.15, KZ1-0.15, yel, R, 0.004);
  });
  // roof hatch
  BX(KX0+1.0, KX0+2.0, KH+0.35, KH+0.8, 12.0, 13.0, trimL, R, 0.02);
  BX(KX0+0.95, KX0+2.05, KH+0.8, KH+0.88, 11.95, 13.05, trimM, R, 0.01);
  // caged ladder up the +Z side of the kiln
  {
    const lx = 19.6, lz = KZ1+0.35;
    ladder(lx, lz, PT, KH+1.4, 'x');
    for(let y = 0.0; y < KH; y += 1.5) [lx-0.26, lx+0.26].forEach(x => BX(x-0.03, x+0.03, y+1.2, y+1.26, KZ1, lz, steel, R, 0.004));
    for(let y = 3.0; y < KH+1.2; y += 0.9){
      BX(lx-0.42, lx+0.42, y-0.03, y+0.03, lz+0.62, lz+0.68, yel, R, 0.004);
      BX(lx-0.45, lx+0.45, y-0.03, y+0.03, lz-0.03, lz+0.03, yel, R, 0.004);
      [-1,1].forEach(s => BX(lx+s*0.42-0.03, lx+s*0.42+0.03, y-0.03, y+0.03, lz, lz+0.68, yel, R, 0.004));
    }
    [-0.42, 0, 0.42].forEach(dx => BX(lx+dx-0.025, lx+dx+0.025, 3.0, KH+1.2, lz+(dx===0?0.62:0.3)-0.025+ (dx===0?0:0.32)*0, lz+(dx===0?0.68:0.36), yel, R, 0.004));
  }
  // man doors on kiln sides
  function manDoorX(x, z, s, mat){ // door on a wall facing ±z (same as manDoor)
    manDoor(x, z, s, mat, KC);
    BX(x-0.8, x+0.8, PT, KC, z+(s>0?0:-1.0), z+(s>0?1.0:0), concreteL, R, 0.01);
  }
  manDoorX(13.0, KZ1-0.05, 1, trimL);
  manDoorX(19.0, KZ0+0.05, -1, trimL);
  [12.3, 16.0].forEach(x => wallPackZ(x, 6.5, KZ1-0.05, 1));
  wallPackZ(19.9, 6.5, KZ0+0.05, -1);
  // louvred intake on the -Z kiln wall
  BX(16.0, 17.6, 3.0, 4.6, KZ0-0.12, KZ0, trimM, R, 0.02);
  for(let k=0;k<6;k++) BX(16.1, 17.5, 3.15+k*0.24, 3.21+k*0.24, KZ0-0.2, KZ0-0.1, trimL, R, 0.004);
  // conduit runs on the +Z kiln wall
  rod([11.0, 2.0, KZ1+0.09], [11.0, 9.6, KZ1+0.09], 0.05, steel, 6);
  rod([11.0, 9.6, KZ1+0.09], [18.8, 9.6, KZ1+0.09], 0.05, steel, 6);
  BX(10.6, 11.4, 1.6, 2.6, KZ1, KZ1+0.25, trimL, R, 0.01);

  // ======================= SAWDUST BIN + CYCLONE TOWER =======================
  const TCX = 13.0, TCZ = -13.9, BR = 1.8;
  const BIN0 = 6.2, BIN1 = 14.0;
  // legs
  const legs = [[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b]) => [TCX+a*1.25, TCZ+b*1.25]);
  legs.forEach(([x,z]) => {
    BX(x-0.18, x+0.18, PT, BIN0+1.0, z-0.18, z+0.18, galvD, R, 0.01);
    BX(x-0.35, x+0.35, PT, PT+0.3, z-0.35, z+0.35, concreteL, R, 0.02);
    BX(x-0.28, x+0.28, PT+0.3, PT+0.36, z-0.28, z+0.28, steel, R, 0.005);
  });
  // cross bracing on all four faces
  [[0,1],[2,3],[0,2],[1,3]].forEach(([a,b]) => {
    const A = legs[a], Bp = legs[b];
    bar([A[0], 0.8, A[1]], [Bp[0], BIN0-0.2, Bp[1]], 0.08, 0.08, galv);
    bar([Bp[0], 0.8, Bp[1]], [A[0], BIN0-0.2, A[1]], 0.08, 0.08, galv);
    bar([A[0], 3.0, A[1]], [Bp[0], 3.0, Bp[1]], 0.1, 0.1, galvD);
  });
  // ring beam + hopper + bin
  BX(TCX-1.5, TCX+1.5, BIN0-0.2, BIN0+0.1, TCZ-1.5, TCZ+1.5, galvD, R, 0.02);
  CY(BR, 2.2, galv, TCX, BIN0-1.1+0.1, TCZ, 'y', 20, R, 0.35);       // hopper cone
  CY(0.35, 0.8, galvD, TCX, BIN0-2.4, TCZ, 'y', 12);                  // spout
  BX(TCX-0.45, TCX+0.45, BIN0-2.9, BIN0-2.6, TCZ-0.45, TCZ+0.45, steel, R, 0.02); // slide gate
  CY(BR, BIN1-BIN0, galv, TCX, (BIN0+BIN1)/2, TCZ, 'y', 20);
  for(let y = BIN0+0.8; y < BIN1-0.2; y += 0.9) CY(BR+0.03, 0.08, galvD, TCX, y, TCZ, 'y', 20); // stiffener rings
  for(let a = 0; a < 16; a++){ const th = a/16*PI*2; BX(-0.04, 0.04, BIN0, BIN1, -0.04, 0.04, galvD, R, 0.004).position.set(TCX+Math.cos(th)*(BR+0.02), (BIN0+BIN1)/2, TCZ+Math.sin(th)*(BR+0.02)); }
  CY(BR+0.06, 0.9, team, TCX, BIN1-2.2, TCZ, 'y', 20);               // team band on the bin
  CY(BR+0.06, 0.35, team, TCX, BIN0+0.9, TCZ, 'y', 20);
  CY(0.45, 0.8, galvD, TCX, BIN1+0.4, TCZ, 'y', 20, R, BR+0.05);     // roof cone
  // platform at the bin top
  {
    const PY = BIN1-0.05, PH = 2.25;
    BX(TCX-PH, TCX+PH, PY-0.12, PY, TCZ-PH, TCZ-BR+0.15, galv, R, 0.01);
    BX(TCX-PH, TCX+PH, PY-0.12, PY, TCZ+BR-0.15, TCZ+PH, galv, R, 0.01);
    BX(TCX-PH, TCX-BR+0.15, PY-0.12, PY, TCZ-PH, TCZ+PH, galv, R, 0.01);
    BX(TCX+BR-0.15, TCX+PH, PY-0.12, PY, TCZ-PH, TCZ+PH, galv, R, 0.01);
    // knee braces to the bin
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b]) => bar([TCX+a*(BR-0.05), PY-1.6, TCZ+b*(BR-0.05)], [TCX+a*(PH-0.1), PY-0.12, TCZ+b*(PH-0.1)], 0.08, 0.08, galvD));
    // guardrail
    const rp = []; for(let t = -PH+0.05; t <= PH-0.04; t += (2*PH-0.1)/5) rp.push(t);
    rp.forEach(t => [[t, -PH+0.05],[t, PH-0.05],[-PH+0.05, t],[PH-0.05, t]].forEach(([dx,dz]) => BX(TCX+dx-0.035, TCX+dx+0.035, PY, PY+1.1, TCZ+dz-0.035, TCZ+dz+0.035, yel, R, 0.004)));
    [PY+1.1, PY+0.55].forEach(y => {
      BX(TCX-PH+0.02, TCX+PH-0.02, y-0.035, y+0.035, TCZ-PH+0.02, TCZ-PH+0.09, yel, R, 0.004);
      BX(TCX-PH+0.02, TCX+PH-0.02, y-0.035, y+0.035, TCZ+PH-0.09, TCZ+PH-0.02, yel, R, 0.004);
      BX(TCX-PH+0.02, TCX-PH+0.09, y-0.035, y+0.035, TCZ-PH+0.02, TCZ+PH-0.02, yel, R, 0.004);
      BX(TCX+PH-0.09, TCX+PH-0.02, y-0.035, y+0.035, TCZ-PH+0.02, TCZ+PH-0.02, yel, R, 0.004);
    });
    BX(TCX-PH+0.02, TCX+PH-0.02, PY, PY+0.12, TCZ-PH+0.02, TCZ-PH+0.06, yel, R, 0.004);
    BX(TCX-PH+0.02, TCX+PH-0.02, PY, PY+0.12, TCZ+PH-0.06, TCZ+PH-0.02, yel, R, 0.004);
    // ladder from the pad up the +X face of the bin, with a cage
    const lx = TCX+PH+0.25, lz = TCZ+0.6;
    ladder(lx, lz, PT, PY+1.1, 'z');
    for(let y = 2.6; y < PY; y += 1.6) BX(TCX+BR-0.1, lx, y-0.04, y+0.04, lz-0.05, lz+0.05, steel, R, 0.004);
    for(let y = 3.0; y < PY+1.0; y += 0.9){
      BX(lx+0.62, lx+0.68, y-0.03, y+0.03, lz-0.42, lz+0.42, yel, R, 0.004);
      BX(lx-0.03, lx+0.03, y-0.03, y+0.03, lz-0.45, lz+0.45, yel, R, 0.004);
      [-1,1].forEach(s => BX(lx, lx+0.68, y-0.03, y+0.03, lz+s*0.42-0.03, lz+s*0.42+0.03, yel, R, 0.004));
    }
    [-0.42, 0.42].forEach(dz => BX(lx+0.3, lx+0.36, 3.0, PY+1.0, lz+dz-0.03, lz+dz+0.03, yel, R, 0.004));
    BX(lx+0.62, lx+0.68, 3.0, PY+1.0, lz-0.03, lz+0.03, yel, R, 0.004);
  }
  // cyclone on the bin roof
  const CB = BIN1+0.6, CK = CB+3.6, CT = CK+3.4, CRr = 1.15;
  CY(CRr, CK-CB, galv, TCX, (CB+CK)/2, TCZ, 'y', 18, R, 0.3);         // cone
  CY(0.32, 0.5, galvD, TCX, CB, TCZ, 'y', 12);                         // airlock
  BX(TCX-0.35, TCX+0.35, CB-0.2, CB+0.2, TCZ-0.35, TCZ+0.35, green, R, 0.02);
  CY(CRr, CT-CK, galv, TCX, (CK+CT)/2, TCZ, 'y', 18);                  // barrel
  [CK, CT-0.05].forEach(y => CY(CRr+0.06, 0.12, galvD, TCX, y, TCZ, 'y', 18));
  CY(CRr+0.07, 0.6, team, TCX, CK+1.2, TCZ, 'y', 18);                  // team band on the cyclone
  CY(CRr+0.04, 0.15, galvD, TCX, CT+0.05, TCZ, 'y', 18, R, CRr+0.06);   // top plate
  CY(0.5, 1.5, galv, TCX, CT+0.8, TCZ, 'y', 14);                        // exhaust stack
  CY(0.56, 0.1, galvD, TCX, CT+1.0, TCZ, 'y', 14);
  CY(0.1, 0.5, steel, TCX, CT+1.8, TCZ, 'y', 6);
  CY(0.0, 0.25, galvD, TCX, CT+2.15, TCZ, 'y', 14, R, 0.75);            // rain cap
  CY(0.75, 0.06, galvD, TCX, CT+2.0, TCZ, 'y', 14);
  // struts from the platform to the cyclone barrel
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b]) => {
    bar([TCX+a*1.55, BIN1-0.05, TCZ+b*1.55], [TCX+a*0.78, CK+0.05, TCZ+b*0.78], 0.12, 0.12, galvD);
    BX(TCX+a*0.8-0.15, TCX+a*0.8+0.15, CK-0.1, CK+0.15, TCZ+b*0.8-0.15, TCZ+b*0.8+0.15, galvD, R, 0.01);
  });
  // tangential inlet box + duct from the mill roof
  const DY = CT-0.75, DZd = TCZ+0.8;
  BX(TCX-1.0, TCX+0.1, DY-0.45, DY+0.45, DZd-0.35, DZd+0.35, galvD, R, 0.02);
  const RX = 7.4, RZ = -7.8, RY0 = roofAt(RZ) - 0.1;
  rod([RX, RY0, RZ], [RX, DY, RZ], 0.38, galv, 12);
  rod([RX, DY, RZ], [RX, DY, DZd], 0.38, galv, 12);
  rod([RX, DY, DZd], [TCX-1.0, DY, DZd], 0.38, galv, 12);
  [[RX, DY, RZ],[RX, DY, DZd]].forEach(([x,y,z]) => add(new THREE.SphereGeometry(0.42, 10, 8), galvD, x, y, z));
  for(let y = RY0+1.5; y < DY-0.5; y += 1.8) CY(0.44, 0.1, galvD, RX, y, RZ, 'y', 12);
  BX(RX-0.7, RX+0.7, RY0-0.4, RY0+0.5, RZ-0.7, RZ+0.7, trimM, R, 0.02); // roof curb
  // guy struts from the riser down to the roof
  [[1,0],[-1,0],[0,1]].forEach(([a,b]) => bar([RX, RY0+3.5, RZ], [RX+a*2.0, roofAt(RZ+b*2.0)+0.1, RZ+b*2.0], 0.08, 0.08, steel));
  // brackets tying the bin legs to the kiln and lean-to walls
  [[legs[0], [legs[0][0], 5.0, KZ0]], [legs[2], [legs[2][0], 5.0, KZ0]]].forEach(([L, P]) => bar([L[0], 5.0, L[1]], P, 0.1, 0.1, galvD));
  bar([legs[3][0], 5.6, legs[3][1]], [SX1, 5.6, legs[3][1]], 0.1, 0.1, galvD);
  bar([legs[2][0], 5.6, legs[2][1]], [SX1, 5.6, legs[2][1]], 0.1, 0.1, galvD);

  // ======================= CONVEYOR GALLERY over the lean-to =======================
  const GZ = -13.0, GW = 1.8, GHt = 2.0;
  // head house on the lean-to roof
  const HX0 = -7.6, HX1 = -4.4;
  BX(HX0, HX1, lroof(-14)-0.2, 11.2, GZ-1.1, GZ+1.1, leanM, R, 0.03);
  BX(HX0-0.08, HX1+0.08, 11.2, 11.45, GZ-1.18, GZ+1.18, trimM, R, 0.02);
  for(let x = HX0+0.3; x < HX1-0.1; x += 0.4) BX(x-0.035, x+0.035, lroof(GZ-1.1)+0.1, 11.15, GZ-1.13, GZ-1.08, leanRib, R, 0.005);
  winZ(-6.0, 10.2, GZ-1.12, -1);
  // gallery body
  const gA = [HX1, 10.0], gB = [TCX-0.9, BIN1-0.6];
  const GL = Math.hypot(gB[0]-gA[0], gB[1]-gA[1]), gang = Math.atan2(gB[1]-gA[1], gB[0]-gA[0]);
  const gg = group(gA[0], gA[1], GZ, R); gg.rotation.z = gang; // local +x runs up the gallery
  B(GL, GHt, GW, leanM, GL/2, 0, 0, gg, 0.04);
  B(GL, 0.14, GW+0.2, trimM, GL/2, GHt/2+0.07, 0, gg, 0.02);
  B(GL, 0.3, GW+0.12, trimL, GL/2, -GHt/2-0.12, 0, gg, 0.02);
  for(let s = 0.35; s < GL-0.2; s += 0.4){
    [-1,1].forEach(side => B(0.07, GHt-0.2, 0.05, leanRib, s, 0, side*(GW/2+0.025), gg, 0.006));
  }
  for(let s = 1.5; s < GL-1.0; s += 3.0) [-1,1].forEach(side => {
    B(0.9, 0.45, 0.05, glass, s, 0.35, side*(GW/2+0.06), gg, 0.005);
    B(1.0, 0.55, 0.04, trimM, s, 0.35, side*(GW/2+0.04), gg, 0.005);
  });
  for(let i=0;i<6;i++){ const s0 = 0.8 + i*(GL-1.6)/6 + 0.2, s1 = 0.8 + (i+1)*(GL-1.6)/6 - 0.2; [-1,1].forEach(side => B(s1-s0, 0.35, 0.04, team, (s0+s1)/2, -0.55, side*(GW/2+0.07), gg, 0.004)); }
  // truss bents standing on the lean-to roof
  [1.6, 7.0].forEach(bx => {
    const by = gA[1] + (bx-gA[0])*Math.tan(gang) - GHt/2/Math.cos(gang) - 0.25;
    [GZ-GW/2+0.15, GZ+GW/2-0.15].forEach(z => { const y0 = lroof(z)-0.05; BX(bx-0.13, bx+0.13, y0, by, z-0.13, z+0.13, galvD, R, 0.01); BX(bx-0.3, bx+0.3, y0-0.05, y0+0.12, z-0.25, z+0.25, steel, R, 0.01); });
    BX(bx-0.18, bx+0.18, by-0.25, by+0.08, GZ-GW/2, GZ+GW/2, galvD, R, 0.01);
    bar([bx, lroof(GZ-GW/2+0.15)+0.2, GZ-GW/2+0.15], [bx, by-0.3, GZ+GW/2-0.15], 0.07, 0.07, galv);
  });
  // drive unit at the head end
  BX(HX1-0.1, HX1+0.8, 9.0, 9.9, GZ+0.9, GZ+1.5, trimL, R, 0.02);
  CY(0.25, 0.6, green, HX1+0.35, 9.45, GZ+1.75, 'z', 10);

  // ======================= small detail on the main roof =======================
  // rooftop exhaust stacks
  [[-8.6, 7.5],[-3.4, 9.8],[3.8, 8.4]].forEach(([x, z]) => {
    const y0 = roofAt(z);
    CY(0.28, 1.6, galv, x, y0+0.6, z, 'y', 10);
    CY(0.4, 0.12, galvD, x, y0+1.45, z, 'y', 10);
    CY(0.0, 0.25, galvD, x, y0+1.62, z, 'y', 10, R, 0.42);
    CY(0.06, 0.32, steel, x, y0+1.4, z, 'y', 6);
  });
  // second dust pickup from the lean-to roof into the head house
  rod([-9.5, lroof(-12.3)+0.1, -12.3], [-9.5, 10.6, -12.3], 0.22, galv, 10);
  rod([-9.5, 10.6, -12.3], [HX0, 10.6, -12.3], 0.22, galv, 10);
  add(new THREE.SphereGeometry(0.25, 8, 6), galvD, -9.5, 10.6, -12.3);
  // ======================= extra structure detail =======================
  // ribs on the main wall clerestory above the lean-to roof
  for(let x = SX0+0.3; x < SX1-0.15; x += ribSp) B(0.07, EH-LH-0.3, 0.05, ribM, x, (LH+0.15+EH-0.35)/2+0.05, SZ0-0.025, R, 0.01);
  // gutter hangers (main +Z gutter and lean-to gutter)
  for(let x = SX0-0.2; x < SX1-0.1; x += 0.6){
    BX(x-0.03, x+0.03, eaveY-0.02, eaveY+0.06, SZ1+0.05, SCZ+eaveZ+0.28, steel, R, 0.003);
    BX(x-0.03, x+0.03, leY-0.02, leY+0.06, leZ-0.26, leZ+0.02, steel, R, 0.003);
  }
  // lean-to roof snow guards + ridge cap straps on the main roof
  {
    const g = group(RCX, LH, SZ0, R); g.rotation.x = -lang;
    for(let x = -RL/2+0.7; x < RL/2-0.3; x += 0.9) B(0.25, 0.06, 0.06, steel, x, 0.24, -LRS+0.6, g, 0.005);
  }
  for(let x = SX0-0.2; x < SX1; x += 1.2) BX(x-0.04, x+0.04, RH+0.29, RH+0.33, SCZ-0.42, SCZ+0.42, steel, R, 0.003);
  // kiln: upper seams above the doors on the front face, coping joint straps, fastener rows
  for(let z = KZ0+0.5; z < KZ1-0.3; z += 0.8) BX(FX-0.02, FX+0.06, DH+0.9+0.35, KH-0.1, z-0.04, z+0.04, kilnRib, R, 0.004);
  for(let x = KX0+0.75; x < KX1; x += 1.5){
    BX(x-0.06, x+0.06, KH-0.07, KH+0.37, KZ1+0.04, KZ1+0.08, steel, R, 0.004);
    BX(x-0.06, x+0.06, KH-0.07, KH+0.37, KZ0-0.08, KZ0-0.04, steel, R, 0.004);
  }
  for(let z = KZ0+0.75; z < KZ1; z += 1.5) BX(KX1+0.04, KX1+0.08, KH-0.07, KH+0.37, z-0.06, z+0.06, steel, R, 0.004);
  [1.6, 9.6].forEach(y => {
    for(let x = KX0+0.55; x < KX1-0.3; x += 0.9){
      BX(x-0.03, x+0.03, y-0.03, y+0.03, KZ1-0.07, KZ1+0.0, steel, R, 0.002);
      BX(x-0.03, x+0.03, y-0.03, y+0.03, KZ0+0.0, KZ0+0.07, steel, R, 0.002);
    }
  });
  // log deck: form-tie dots on the concrete faces and log stop chocks
  [0.8, 1.7, 2.6].forEach(y => {
    for(let z = DZ0+1.0; z < DZ1-0.5; z += 1.2) CY(0.05, 0.06, concreteD, DX0-0.01, y, z, 'x', 6);
    for(let x = DX0+1.0; x < DX1-0.5; x += 1.2) [DZ0-0.01, DZ1+0.01].forEach(z => CY(0.05, 0.06, concreteD, x, y, z, 'z', 6));
  });
  for(let z = DZ0+0.75; z < DZ1-0.5; z += 1.5){
    if(Math.abs(z) < 0.6) continue;
    BX(DX1-2.25, DX1-1.9, DT+0.2, DT+0.55, z-0.14, z+0.14, yelD, R, 0.01);
  }
  // gallery roof seams + bottom truss verticals
  for(let s = 0.4; s < GL-0.2; s += 0.6){
    B(0.06, 0.05, GW+0.2, trimL, s, GHt/2+0.165, 0, gg, 0.004);
    [-1,1].forEach(side => B(0.08, 0.3, 0.04, galvD, s, -GHt/2-0.12, side*(GW/2+0.07), gg, 0.004));
  }
  // conduit tray along the lean-to wall
  BX(SX0+0.3, SX1-0.3, 7.0, 7.15, LZ0-0.35, LZ0, galvD, R, 0.01);
  for(let x = SX0+0.6; x < SX1-0.3; x += 1.5) BX(x-0.04, x+0.04, 6.85, 7.0, LZ0-0.33, LZ0, steel, R, 0.004);
  // bin: bolted roof sheet seams + cyclone barrel seams
  for(let a = 0; a < 12; a++){ const th = a/12*PI*2; const m = B(0.06, 0.06, BR-0.4, galvD, TCX+Math.cos(th)*(BR/2+0.25), BIN1+0.42, TCZ+Math.sin(th)*(BR/2+0.25), R, 0.003); m.rotation.y = -th + PI/2; m.rotation.x = 0.0; m.rotateX(0.38); }
  for(let a = 0; a < 10; a++){ const th = a/10*PI*2; BX(-0.035, 0.035, CK+0.1, CT-0.1, -0.035, 0.035, galvD, R, 0.003).position.set(TCX+Math.cos(th)*(CRr+0.02), (CK+CT)/2, TCZ+Math.sin(th)*(CRr+0.02)); }
  // stanchion splice plates with bolts on the outer flange
  stanZ.forEach(z => {
    [5.2, 7.9].forEach(y => {
      BX(SXp-0.27, SXp-0.22, y-0.3, y+0.3, z-0.2, z+0.2, yelD, R, 0.005);
      [[-0.2,-0.1],[-0.2,0.1],[0.2,-0.1],[0.2,0.1]].forEach(([dy,dz]) => CY(0.035, 0.05, steel, SXp-0.29, y+dy, z+dz, 'x', 6));
    });
  });
  // skylight glazing bars
  [1,-1].forEach(s => {
    const g = group(RCX, RH, SCZ, R); g.rotation.x = s*ang;
    for(let i=0;i<5;i++){ const x = -RL/2 + 2.3 + i*4.4; BX(x-0.03, x+0.03, 0.26, 0.3, s*5.0, s*7.4, trimL, g, 0.003); BX(x-1.0, x+1.0, 0.26, 0.3, s*6.17, s*6.23, trimL, g, 0.003); }
  });
}});
