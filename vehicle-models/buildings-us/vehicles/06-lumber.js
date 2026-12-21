// Lumberyard — modern US sawmill and lumber yard (economy building).
// Lot 44 m x 32 m, +X = street/front gate, +Z = right, +Y up. Ground slab underside at y = 0.
registerVehicle({ id:'lumber', name:'Lumberyard', nation:'United States', role:'Collects and processes wood', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  const R = K.root, team = mats.team;
  let seed = 911; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const PI = Math.PI;

  // ---------------- materials ----------------
  const gravel  = paint(0x8d877b), gravelD = paint(0x7a7469);
  const asphalt = M(0x3b3c3e), stripe = M(0xe9e4d6), yellowLine = M(0xd9b52c);
  const concrete= paint(0xb7b2a8), concreteD = paint(0x9d998f);
  const wallM   = paint(0xd6d1c3), ribM = paint(0xc6c1b3);
  const trimM   = paint(0x3e4448), trimL = paint(0x585f63);
  const roofM   = paint(0xa2a7a7), roofRib = paint(0x8f9494);
  const barkA = M(0x5c4733), barkB = M(0x4c3b2b), barkC = M(0x66503a), logEnd = M(0xd3ad72), logEndD = M(0xb88f57);
  const lumber = paint(0xd9bd88), lumberD = M(0xa98953), dunn = paint(0x8f7650);
  const sawdust = paint(0xc79a5e), sawdustD = paint(0xb08655);
  const yel = paint(0xe2a91f), yelD = paint(0xb8861a), orange = paint(0xcf6a1f);
  const white = paint(0xe7e4dd), offWhite = paint(0xd9d5ca);
  const chrome = M(0xc0c5c8, {roughness:0.35}), galv = M(0x9ba1a1, {roughness:0.6});
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp, red = mats.red;
  const amberM = M(0xe09a2a), safety = paint(0x2f6b3a), wood = paint(0x9c7b52), woodD = paint(0x7e6343);
  const fenceM = M(0x9aa0a0, {roughness:0.6, side:THREE.DoubleSide});
  const truckM = paint(0xe6e3dc), truckD = paint(0x2b2d30), pickupM = paint(0x5b6670);
  const skyM = M(0xc9cfc0, {roughness:0.4}), skin = M(0xc99a78), hiVis = M(0xc6dc2e), hiVisO = M(0xe8792a), denim = M(0x3a4659);
  const sideM = paint(0xe2ddcf), sideD = paint(0x56606a);
  const greenT = paint(0x3d5a3a), greenT2 = paint(0x4b6b44), trunk = M(0x5a4530);
  const G = 0.1; // gravel top

  // ---------------- helpers ----------------
  const B = (w,h,d,mat,x,y,z,p=R,bev=0.03) => add(box(w,h,d,bev), mat, x,y,z, p);
  const BX = (x0,x1,y0,y1,z0,z1,mat,p=R,bev=0.03) => add(box(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),bev), mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);
  function CY(r,h,mat,x,y,z,axis='y',seg=12,p=R,r2){
    const m = add(cyl(r, r2===undefined?r:r2, h, seg), mat, x,y,z,p);
    if(axis==='x') m.rotation.z = PI/2; else if(axis==='z') m.rotation.x = PI/2;
    return m;
  }
  const Y = new THREE.Vector3(0,1,0), Zv = new THREE.Vector3(0,0,1);
  function rod(a,b,r,mat,seg=8,p=R){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2, p);
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m;
  }
  function bar(a,b,w,h,mat,p=R){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(box(w,h,L,0.015), mat, (A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2, p);
    m.quaternion.setFromUnitVectors(Zv, d.normalize()); return m;
  }
  const barks = [barkA, barkB, barkC];
  // a log lying along local x of parent p, centred at (x,y,z)
  function log(len, r, x,y,z, p=R, axis='x'){
    const g = group(x,y,z,p);
    if(axis==='z') g.rotation.y = PI/2;
    const t = add(cyl(r*0.96, r*1.04, len, 9), barks[Math.floor(rnd()*3)], 0,0,0, g); t.rotation.z = PI/2; t.rotation.x = rnd()*PI;
    const e1 = add(cyl(r*0.86, r*0.86, 0.04, 9), rnd()<0.5?logEnd:logEndD, len/2+0.005, 0, 0, g); e1.rotation.z = PI/2;
    const e2 = add(cyl(r*0.9, r*0.9, 0.04, 9), rnd()<0.5?logEnd:logEndD, -len/2-0.005, 0, 0, g); e2.rotation.z = PI/2;
    return g;
  }
  // pyramid pile of logs lying along local x; base y = y0
  function logPile(cx, y0, cz, len, r, rows, p=R, axis='x'){
    const g = group(cx, y0, cz, p); if(axis==='z') g.rotation.y = PI/2;
    const sp = 2*r*0.93;
    rows.forEach((n, ri) => {
      for(let i=0;i<n;i++){
        const zz = (i - (n-1)/2) * sp;
        const yy = r + ri * sp * 0.87;
        const L = len * (0.9 + rnd()*0.12);
        log(L, r*(0.94+rnd()*0.1), (rnd()-0.5)*0.5, yy, zz, g);
      }
    });
    return g;
  }
  // banded lumber pack; length along local x; bottom at y
  function pack(x,y,z, L,W,H, rotY=0, wrap=false, p=R){
    const g = group(x,y,z,p); g.rotation.y = rotY;
    [-L/2+0.45, 0, L/2-0.45].forEach(bx => B(0.1,0.1,W+0.08, dunn, bx, 0.05, 0, g, 0.01));
    const y0 = 0.1;
    B(L, H, W, lumber, 0, y0+H/2, 0, g, 0.02);
    if(wrap) B(L-0.6, H+0.04, W+0.04, team, 0.15, y0+H/2+0.01, 0, g, 0.01);
    const bw = wrap ? W+0.07 : W+0.03;
    [-L/2+0.6, L/2-0.6].forEach(bx => B(0.05, H+0.05, bw, steel, bx, y0+H/2, 0, g, 0.005));
    // board-end grid on both ends
    [-1,1].forEach(s => {
      for(let k=1;k<4;k++) B(0.02, 0.025, W-0.08, lumberD, s*(L/2+0.002), y0 + H*k/4, 0, g, 0.004);
      for(let k=1;k<4;k++) B(0.02, H-0.06, 0.025, lumberD, s*(L/2+0.002), y0+H/2, -W/2 + W*k/4, g, 0.004);
    });
    return g;
  }
  function wheel(r, w, x,y,z, p=R, hubM=steel, axis='z'){
    const t = CY(r, w, rubber, x,y,z, axis, 14, p);
    const s = axis==='z' ? [0,0,1] : [1,0,0];
    CY(r*0.55, w+0.04, hubM, x,y,z, axis, 10, p);
    CY(r*0.18, w+0.1, steel, x,y,z, axis, 8, p);
    return t;
  }

  // ======================= LOT =======================
  BX(-22, 22, 0, G, -16, 16, gravel, R, 0.02);
  // gravel tone patches / wheel ruts
  BX(-2, 22, G, G+0.012, -2.9, 0.9, gravelD, R, 0.004);
  BX(-12, -1, G, G+0.012, 1.5, 8.5, gravelD, R, 0.004);
  BX(0, 14, G, G+0.012, 3.0, 9.0, gravelD, R, 0.004);
  // asphalt apron at the gate
  BX(15.5, 22, G, G+0.03, -6.5, 4.5, asphalt, R, 0.005);
  for(let i=0;i<5;i++) BX(16.5+i*1.1, 16.5+i*1.1+0.6, G+0.03, G+0.036, -1.05, -0.95, yellowLine, R, 0.002);
  BX(21.0, 21.25, G+0.03, G+0.036, -6.3, 4.3, stripe, R, 0.002);

  // ======================= SAWMILL SHED =======================
  const SX0 = -14, SX1 = 12, SZ0 = -15, SZ1 = -5, EH = 7, RH = 9, SCZ = -10, HW = 5;
  const SL = SX1 - SX0, SCX = (SX0+SX1)/2;
  const slope = (RH-EH)/HW, ang = Math.atan(slope);
  BX(SX0-0.3, SX1+0.3, G, 0.25, SZ0-0.3, SZ1+0.3, concrete, R, 0.02);
  const FL = 0.25;
  const OPX0 = -11.5, OPX1 = -6, OPH = 5.5;      // side bay opening (log infeed)
  const FZ0 = -12.6, FZ1 = -7.4, FH = 5.2;       // front bay opening (lumber outfeed)
  // long walls
  BX(SX0, SX1, FL, EH, SZ0, SZ0+0.2, wallM);
  BX(SX0, OPX0, FL, EH, SZ1-0.2, SZ1, wallM);
  BX(OPX1, SX1, FL, EH, SZ1-0.2, SZ1, wallM);
  BX(OPX0, OPX1, OPH, EH, SZ1-0.2, SZ1, wallM);
  // gable walls
  BX(SX0, SX0+0.2, FL, EH, SZ0, SZ1, wallM);
  BX(SX1-0.2, SX1, FL, EH, SZ0, FZ0, wallM);
  BX(SX1-0.2, SX1, FL, EH, FZ1, SZ1, wallM);
  BX(SX1-0.2, SX1, FH, EH, FZ0, FZ1, wallM);
  [SX0+0.1, SX1-0.1].forEach(x => {
    const t = extrude([[-HW,EH],[HW,EH],[0,RH]], 0.2, wallM, 0, R, 0.02);
    t.rotation.y = PI/2; t.position.set(x, 0, SCZ);
  });
  // wainscot (dark lower band) with cap trim, proud of wall
  const wsH = 1.5;
  const wains = (x0,x1,z0,z1) => { BX(x0,x1,FL,wsH,z0,z1,trimM, R, 0.01); };
  wains(SX0-0.02, SX1+0.02, SZ0-0.06, SZ0);
  wains(SX0-0.02, OPX0, SZ1, SZ1+0.06); wains(OPX1, SX1+0.02, SZ1, SZ1+0.06);
  wains(SX0-0.06, SX0, SZ0, SZ1);
  wains(SX1, SX1+0.06, SZ0, FZ0); wains(SX1, SX1+0.06, FZ1, SZ1);
  // vertical wall ribs (corrugation)
  const ribSp = 0.5;
  for(let x = SX0+0.35; x < SX1-0.2; x += ribSp){
    B(0.07, EH-wsH-0.05, 0.05, ribM, x, (wsH+EH)/2, SZ0-0.025, R, 0.01);
    if(x > OPX0-0.05 && x < OPX1+0.05) B(0.07, EH-OPH-0.05, 0.05, ribM, x, (OPH+EH)/2, SZ1+0.025, R, 0.01);
    else B(0.07, EH-wsH-0.05, 0.05, ribM, x, (wsH+EH)/2, SZ1+0.025, R, 0.01);
  }
  for(let z = SZ0+0.35; z < SZ1-0.2; z += ribSp){
    const top = RH - Math.abs(z-SCZ)*slope - 0.12;
    B(0.05, top-wsH, 0.07, ribM, SX0-0.025, (wsH+top)/2, z, R, 0.01);
    if(z > FZ0-0.05 && z < FZ1+0.05) B(0.05, top-FH, 0.07, ribM, SX1+0.025, (FH+top)/2, z, R, 0.01);
    else B(0.05, top-wsH, 0.07, ribM, SX1+0.025, (wsH+top)/2, z, R, 0.01);
  }
  // corner trims
  [[SX0,SZ0],[SX0,SZ1],[SX1,SZ0],[SX1,SZ1]].forEach(([x,z]) => B(0.16, EH-FL, 0.16, trimM, x, (EH+FL)/2, z, R, 0.01));
  // opening frames
  BX(OPX0-0.15, OPX0, FL, OPH, SZ1-0.05, SZ1+0.08, trimM); BX(OPX1, OPX1+0.15, FL, OPH, SZ1-0.05, SZ1+0.08, trimM);
  BX(OPX0-0.15, OPX1+0.15, OPH-0.15, OPH, SZ1-0.05, SZ1+0.08, trimM);
  BX(SX1-0.05, SX1+0.08, FL, FH, FZ0-0.15, FZ0, trimM); BX(SX1-0.05, SX1+0.08, FL, FH, FZ1, FZ1+0.15, trimM);
  BX(SX1-0.05, SX1+0.08, FH-0.15, FH, FZ0-0.15, FZ1+0.15, trimM);
  // dark interior floor and back bulkhead to read the inside
  BX(SX0+0.2, SX1-0.2, FL, FL+0.01, SZ0+0.2, SZ1-0.2, concreteD, R, 0.002);

  // roof (two slopes) built in tilted groups: local z runs down the slope from the ridge, local y = roof normal
  const RS = HW/Math.cos(ang) + 0.55, OH = 0.4;
  function roofSide(s){
    const g = group(SCX, RH, SCZ, R); g.rotation.x = s*ang;
    B(SL+2*OH, 0.14, RS, roofM, 0, 0.07, s*RS/2, g, 0.02);
    for(let x = -SL/2-OH+0.3; x < SL/2+OH-0.2; x += 0.6) B(0.08, 0.07, RS, roofRib, x, 0.175, s*RS/2, g, 0.01);
    // team band along the slope near the ridge, segmented
    for(let i=0;i<8;i++){ const x0 = -SL/2 + i*SL/8 + 0.25, x1 = -SL/2 + (i+1)*SL/8 - 0.25; BX(x0, x1, 0.21, 0.24, s*1.1, s*1.9, team, g, 0.005); }
    for(let i=0;i<5;i++){ const x = -SL/2 + 2.6 + i*5.2; BX(x-0.9, x+0.9, 0.21, 0.235, s*3.0, s*4.6, skyM, g, 0.005); }
    // eave fascia
    B(SL+2*OH, 0.32, 0.06, trimM, 0, -0.05, s*(RS+0.03), g, 0.01);
    // gable rake trims
    [-1,1].forEach(e => B(0.08, 0.3, RS, trimM, e*(SL/2+OH+0.04), 0.06, s*RS/2, g, 0.01));
    return g;
  }
  roofSide(1); roofSide(-1);
  B(SL+2*OH+0.1, 0.16, 0.7, trimM, SCX, RH+0.17, SCZ, R, 0.02);           // ridge cap
  // ridge vents (turbines)
  for(let i=0;i<5;i++){
    const x = SX0 + 2.6 + i*5.2;
    CY(0.22, 0.35, galv, x, RH+0.4, SCZ, 'y', 10);
    CY(0.34, 0.45, galv, x, RH+0.78, SCZ, 'y', 12, R, 0.3);
    CY(0.12, 0.12, galv, x, RH+1.06, SCZ, 'y', 8);
  }
  // gutters + downspouts on both long sides
  const eaveZ = RS*Math.cos(ang), eaveY = RH - RS*Math.sin(ang);
  [-1,1].forEach(s => {
    const zg = SCZ + s*(eaveZ+0.14);
    B(SL+2*OH, 0.2, 0.22, trimL, SCX, eaveY-0.12, zg, R, 0.02);
    const zw = s > 0 ? SZ1+0.12 : SZ0-0.12;
    [SX0+0.6, SX0+9.2, 4.3, SX1-0.6].forEach(x => {
      if(s>0 && x > OPX0-0.3 && x < OPX1+0.3) return;
      BX(x-0.08, x+0.08, FL, eaveY-0.1, zw-0.08, zw+0.08, trimL, R, 0.01);
      BX(x-0.08, x+0.08, eaveY-0.3, eaveY-0.1, Math.min(zw,zg), Math.max(zw,zg), trimL, R, 0.01);
      BX(x-0.14, x+0.14, FL, FL+0.12, zw-0.1, zw+0.3*s+0.0, trimL, R, 0.01);
      [2.2, 4.6].forEach(yy => BX(x-0.1, x+0.1, yy, yy+0.05, Math.min(zw, s>0?SZ1:SZ0), Math.max(zw, s>0?SZ1:SZ0), steel, R, 0.005));
    });
  });
  // fascia team band on both long walls (segmented)
  [[SZ1+0.05, SZ1+0.1],[SZ0-0.1, SZ0-0.05]].forEach(([z0,z1]) => {
    for(let i=0;i<9;i++){ const x0 = SX0 + 0.5 + i*(SL-1)/9 + 0.15, x1 = SX0 + 0.5 + (i+1)*(SL-1)/9 - 0.15; BX(x0, x1, 6.1, 6.55, z0, z1, team, R, 0.01); }
  });
  // front gable: team band above the bay
  BX(SX1+0.05, SX1+0.1, 7.3, 7.7, -11.3, -8.7, team, R, 0.01);

  // side windows (yard side and back side)
  function winX(x, y, z, s){ // window on a wall facing ±z
    BX(x-0.75, x+0.75, y-0.5, y+0.5, z, z+s*0.08, trimM, R, 0.01);
    BX(x-0.65, x+0.65, y-0.4, y+0.4, z+s*0.06, z+s*0.1, glass, R, 0.005);
    BX(x-0.03, x+0.03, y-0.4, y+0.4, z+s*0.06, z+s*0.12, trimM, R, 0.003);
    BX(x-0.8, x+0.8, y-0.6, y-0.5, z, z+s*0.16, trimL, R, 0.005);
  }
  [-2, 1.5].forEach(x => winX(x, 3.0, SZ1+0.03, 1));
  [-10, -5, 0, 5].forEach(x => winX(x, 3.0, SZ0-0.03, -1));
  // man doors with canopies + wall-pack lights
  function manDoor(x, z, s, mat){
    BX(x-0.55, x+0.55, FL, 2.45, z, z+s*0.08, trimM, R, 0.01);
    BX(x-0.45, x+0.45, FL, 2.35, z+s*0.05, z+s*0.1, mat, R, 0.01);
    BX(x+0.25, x+0.33, 1.2, 1.28, z+s*0.1, z+s*0.15, chrome, R, 0.004);
    BX(x-0.8, x+0.8, 2.7, 2.78, z, z+s*0.9, trimL, R, 0.01);
    [-0.7, 0.7].forEach(dx => bar([x+dx, 2.7, z+s*0.85], [x+dx, 3.3, z+s*0.03], 0.04, 0.04, steel));
    BX(x-0.8, x+0.8, FL-0.15, FL, z, z+s*1.0, concrete, R, 0.01);
  }
  manDoor(8.4, SZ1+0.04, 1, team);
  manDoor(-12.8, SZ1+0.04, 1, trimL);
  manDoor(8, SZ0-0.04, -1, trimL);
  function wallPack(x, y, z, s){
    BX(x-0.18, x+0.18, y-0.14, y+0.14, z, z+s*0.2, trimM, R, 0.01);
    BX(x-0.14, x+0.14, y-0.18, y-0.12, z+s*0.02, z+s*0.18, lamp, R, 0.005);
  }
  [-9.5, -3.5, 3.0, 9.0].forEach(x => wallPack(x, 5.8, SZ1+0.06, 1));
  [-11, -3, 5].forEach(x => wallPack(x, 5.8, SZ0-0.06, -1));
  // roll-up overhead door on yard side (closed)
  BX(3.6, 6.6, FL, 4.3, SZ1+0.02, SZ1+0.1, trimL, R, 0.01);
  for(let y = FL+0.3; y < 4.2; y += 0.3) BX(3.65, 6.55, y-0.02, y+0.02, SZ1+0.1, SZ1+0.13, trimM, R, 0.004);
  BX(3.4, 6.8, 4.3, 4.85, SZ1+0.02, SZ1+0.45, trimM, R, 0.02);
  BX(3.45, 3.6, FL, 4.3, SZ1+0.02, SZ1+0.2, trimM, R, 0.01); BX(6.6, 6.75, FL, 4.3, SZ1+0.02, SZ1+0.2, trimM, R, 0.01);
  [3.2, 7.0].forEach(x => { CY(0.12, 1.15, yel, x, G+0.57, SZ1+0.55, 'y', 10); CY(0.13, 0.08, dark, x, G+1.18, SZ1+0.55, 'y', 10); });
  // exhaust fans high on the back wall
  [-8, 2].forEach(x => {
    BX(x-0.7, x+0.7, 4.5, 5.9, SZ0-0.12, SZ0, trimM, R, 0.02);
    for(let k=0;k<5;k++) BX(x-0.6, x+0.6, 4.65+k*0.26, 4.71+k*0.26, SZ0-0.2, SZ0-0.1, trimL, R, 0.005);
  });
  // electrical panel + conduit on the front gable
  BX(SX1, SX1+0.25, 1.4, 2.5, -6.6, -5.6, trimL, R, 0.01);
  BX(SX1+0.25, SX1+0.3, 1.5, 2.4, -6.5, -5.7, steel, R, 0.005);
  rod([SX1+0.15, 2.5, -6.1], [SX1+0.15, 7.4, -6.1], 0.05, steel);
  BX(SX1, SX1+0.2, 7.3, 7.6, -6.3, -5.9, trimL, R, 0.01);

  // ---- machinery visible through the bays ----
  // outfeed roller table running out the front bay
  const OZ = -10, OY = 0.95;
  [-0.55, 0.55].forEach(dz => BX(1, 16.6, OY-0.12, OY+0.05, OZ+dz-0.06, OZ+dz+0.06, yelD, R, 0.01));
  for(let x = 1.3; x < 16.5; x += 0.55) CY(0.08, 1.06, steel, x, OY, OZ, 'z', 8);
  for(let x = 1.5; x <= 16.3; x += 2.45) [-0.55, 0.55].forEach(dz => BX(x-0.06, x+0.06, (x>SX1?G:FL), OY-0.12, OZ+dz-0.06, OZ+dz+0.06, yelD, R, 0.01));
  // boards travelling on the outfeed
  [[13.2, 4.2],[6.2, 4.8]].forEach(([x,L]) => { for(let k=0;k<4;k++) BX(x-L/2, x+L/2, OY+0.08, OY+0.15, OZ-0.45+k*0.3, OZ-0.45+k*0.3+0.24, lumber, R, 0.01); });
  BX(16.6, 16.8, G, OY+0.2, OZ-0.65, OZ+0.65, yelD, R, 0.01);  // end stop
  // band-saw headrig inside
  const HX = -2.5, HZ = -10.6;
  BX(HX-1.2, HX+1.2, FL, 1.0, HZ-1.3, HZ+1.3, trimM, R, 0.02);
  BX(HX-0.5, HX+0.5, 1.0, 5.2, HZ-1.0, HZ-0.4, yel, R, 0.03);
  [1.8, 4.6].forEach(y => { CY(1.0, 0.35, yelD, HX, y, HZ-0.1, 'z', 16); CY(0.25, 0.5, steel, HX, y, HZ-0.1, 'z', 8); });
  BX(HX-0.05, HX+0.05, 1.8, 4.6, HZ-0.1, HZ+0.1, chrome, R, 0.005);
  // log carriage track
  [-0.6, 0.6].forEach(dz => BX(-9, 5, FL, FL+0.15, HZ+1.6+dz-0.08, HZ+1.6+dz+0.08, steel, R, 0.01));
  BX(-6.5, -3.0, FL+0.15, 1.0, HZ+0.9, HZ+2.3, trimL, R, 0.02);
  [-6.0, -4.7, -3.4].forEach(x => BX(x-0.15, x+0.15, 1.0, 1.9, HZ+0.9, HZ+1.2, yel, R, 0.01));
  log(4.2, 0.38, -4.8, 1.4, HZ+1.65);
  // debarker drum where the infeed lands
  CY(0.85, 2.4, trimM, -8.75, 2.2, -7.8, 'z', 14); CY(0.95, 0.3, yel, -8.75, 2.2, -6.75, 'z', 14);
  BX(-9.6, -7.9, FL, 1.4, -9.0, -6.6, trimL, R, 0.02);
  // control booth inside by the front
  BX(6.5, 9.0, FL, 3.0, -14.6, -12.8, offWhite, R, 0.03);
  BX(6.6, 8.9, 1.5, 2.6, -12.82, -12.75, glass, R, 0.005);
  BX(6.4, 9.1, 3.0, 3.12, -14.7, -12.7, trimM, R, 0.01);

  // ======================= LOG INFEED CONVEYOR =======================
  const CX = -8.75, Cz0 = 6.6, Cy0 = 0.75, Cz1 = -7.2, Cy1 = 3.25;
  const CL = Math.hypot(Cz0-Cz1, Cy1-Cy0), cang = Math.atan2(Cy1-Cy0, Cz0-Cz1);
  const cg = group(CX, Cy0, Cz0, R); cg.rotation.x = cang; // local -z runs up into the shed
  [-0.75, 0.75].forEach(dx => B(0.14, 0.55, CL, yel, dx, 0.1, -CL/2, cg, 0.02));
  B(1.36, 0.1, CL, trimM, 0, -0.1, -CL/2, cg, 0.01);
  for(let s = 0.3; s < CL-0.2; s += 0.45) B(1.36, 0.06, 0.12, steel, 0, -0.02, -s, cg, 0.01);
  [-0.3, 0.3].forEach(dx => B(0.06, 0.06, CL, dark, dx, 0.02, -CL/2, cg, 0.005));
  // logs riding up the haul
  [[3.5, 3.6, 0.3],[9.2, 4.0, 0.34]].forEach(([s, L, r]) => { const lg = log(L, r, 0, r-0.0, -s, cg); lg.rotation.y = PI/2; });
  // catwalk along the haul with handrail
  B(0.7, 0.06, CL-0.6, galv, 1.25, 0.0, -CL/2-0.3, cg, 0.01);
  for(let s = 0.6; s < CL-0.4; s += 1.6){
    B(0.05, 1.05, 0.05, yel, 1.58, 0.55, -s, cg, 0.005);
    B(0.4, 0.05, 0.05, steel, 0.97, -0.02, -s, cg, 0.005);
  }
  B(0.06, 0.06, CL-0.8, yel, 1.58, 1.08, -CL/2-0.2, cg, 0.005);
  B(0.05, 0.05, CL-0.8, yel, 1.58, 0.6, -CL/2-0.2, cg, 0.005);
  // tail drum + drive at the top
  CY(0.3, 1.5, steel, 0, 0.0, -0.05, 'x', 10, cg);
  B(0.6, 0.6, 0.8, trimM, -1.15, 0.2, -CL+1.6, cg, 0.02); CY(0.22, 0.6, safety, -1.15, 0.35, -CL+1.0, 'z', 10, cg);
  // trestle legs (world vertical)
  for(let s = 1.6; s < CL-2.0; s += 2.4){
    const zw = Cz0 - s*Math.cos(cang), yw = Cy0 + s*Math.sin(cang) - 0.18;
    [-0.75, 0.75].forEach(dx => BX(CX+dx-0.08, CX+dx+0.08, G, yw, zw-0.08, zw+0.08, yelD, R, 0.01));
    BX(CX-0.8, CX+0.8, yw-0.14, yw, zw-0.07, zw+0.07, yelD, R, 0.01);
    bar([CX-0.75, G+0.3, zw], [CX+0.75, yw-0.2, zw], 0.06, 0.06, yelD);
    BX(CX-0.25, CX+0.25, G, G+0.06, zw-0.3, zw+0.3, concrete, R, 0.01);
  }
  // log deck hopper at the foot of the haul
  const LDz = 8.0;
  BX(CX-2.6, CX+2.6, G, 0.45, LDz-1.5, LDz+1.5, concrete, R, 0.02);
  [-1, 1].forEach(s => { const p = B(0.15, 1.6, 3.0, yel, CX+s*1.6, 1.2, LDz, R, 0.02); p.rotation.z = -s*0.55; });
  B(3.6, 1.3, 0.15, yel, CX, 1.1, LDz+1.45, R, 0.02);
  for(let k=0;k<3;k++) log(2.4+rnd()*0.3, 0.3, CX + (k-1)*0.55, 0.75 + (k===1?0.45:0), LDz-0.2, R, 'z');

  // ======================= LOG DECK PILES =======================
  logPile(-15.2, G, 12.4, 10.5, 0.32, [9,8,7,6,4]);
  logPile(-19.4, G, 2.2, 8.6, 0.29, [6,5,4,3,2], R, 'z');
  logPile(-14.2, G, 4.3, 5.0, 0.27, [4,3,2], R, 'x');
  // concrete push-wall (jersey barriers) behind the main pile
  for(let i=0;i<4;i++){ const x = -20.4 + i*2.7; add(box(2.5, 0.8, 0.6, 0.06), concreteD, x, G+0.4, 15.35); B(2.1, 0.08, 0.35, concrete, x, G+0.84, 15.35, R, 0.02); }
  // scattered offcut logs
  log(2.1, 0.22, -11.8, G+0.22, 7.6, R, 'z'); log(1.6, 0.2, -12.6, G+0.2, 6.2, R, 'x');
  logPile(-4.6, G, 13.2, 5.6, 0.28, [6,5,4,3,1]);

  // ======================= LOG LOADER (tracked knuckle-boom) =======================
  const LX = -3.6, LZ = 5.0;
  const under = group(LX, G, LZ, R);
  [-1.2, 1.2].forEach(s => {
    B(3.8, 0.75, 0.6, trimM, 0, 0.42, s, under, 0.08);
    for(let k=0;k<5;k++) CY(0.22, 0.64, steel, -1.5+k*0.75, 0.32, s, 'z', 10, under);
    CY(0.36, 0.64, dark, -1.75, 0.42, s, 'z', 10, under); CY(0.36, 0.64, dark, 1.75, 0.42, s, 'z', 10, under);
    for(let k=0;k<14;k++){ B(0.22, 0.07, 0.66, mats.track, -1.75+k*0.27, 0.035, s, under, 0.01); B(0.22, 0.07, 0.66, mats.track, -1.75+k*0.27, 0.82, s, under, 0.01); }
    B(0.07, 0.6, 0.66, mats.track, -2.1, 0.42, s, under, 0.01); B(0.07, 0.6, 0.66, mats.track, 2.1, 0.42, s, under, 0.01);
  });
  B(1.6, 0.45, 1.9, trimM, 0, 0.6, 0, under, 0.05);
  CY(0.85, 0.25, steel, 0, 0.95, 0, 'y', 16, under);
  const lyaw = Math.atan2(-(LDz - LZ - 0.2), (CX - LX));
  const up = group(LX, G+1.08, LZ, R); up.rotation.y = lyaw;
  B(3.4, 1.3, 2.3, yel, -0.6, 0.65, 0, up, 0.08);
  B(1.0, 1.35, 2.4, yelD, -2.4, 0.7, 0, up, 0.1);                        // counterweight
  for(let k=0;k<4;k++) B(0.06, 0.6, 0.02, dark, -1.6+k*0.25, 0.85, 1.16, up, 0.005);   // engine grille
  CY(0.07, 0.9, dark, -1.4, 1.75, -0.6, 'y', 8, up); CY(0.09, 0.15, dark, -1.4, 2.25, -0.6, 'y', 8, up);
  B(1.0, 0.35, 0.7, steel, -1.0, 1.45, 0.4, up, 0.04);                    // air cleaner
  // elevated cab on riser
  B(0.9, 1.2, 0.9, yelD, 0.3, 1.9, -0.75, up, 0.04);
  const cab = group(0.35, 2.5, -0.75, up);
  B(1.5, 1.7, 1.1, yel, 0, 0.85, 0, cab, 0.06);
  B(1.52, 1.0, 0.9, glass, 0.02, 1.1, 0, cab, 0.01);
  B(1.3, 1.0, 1.12, glass, 0, 1.1, 0, cab, 0.01);
  B(1.7, 0.12, 1.3, yelD, 0, 1.76, 0, cab, 0.03);                         // roof guard
  for(let k=0;k<4;k++) B(0.03, 0.9, 0.03, dark, 0.77, 1.1, -0.4+k*0.27, cab, 0.005);   // window guard bars
  CY(0.06, 0.1, amberM, 0.4, 1.87, 0.4, 'y', 8, cab);
  [-0.5, 0.5].forEach(dz => { B(0.12, 0.1, 0.12, dark, 0.7, 1.86, dz, cab, 0.01); B(0.04, 0.08, 0.08, lamp, 0.77, 1.86, dz, cab, 0.005); });
  // ladder & handrail
  for(let k=0;k<5;k++) B(0.4, 0.04, 0.04, steel, 0.4, 0.3+k*0.4, -1.2, up, 0.005);
  [0.2, 0.6].forEach(x => B(0.04, 2.0, 0.04, steel, x, 1.2, -1.2, up, 0.005));
  // boom: pivot at front of house, main boom up, stick down to grapple over the hopper
  const reach = Math.hypot(CX-LX, LDz-LZ-0.2);
  const pv = [1.0, 1.5], bt = [3.0, 6.3], gt = [reach, 3.4];
  const boomG = group(0, 0, 0.5, up);
  B(0.6, 1.4, 0.9, yelD, 1.0, 1.0, 0.5, up, 0.05);                    // boom foot
  bar([pv[0], pv[1], 0], [bt[0], bt[1], 0], 0.55, 0.6, yel, boomG);
  bar([bt[0], bt[1], 0], [gt[0]+0.1, gt[1]+0.6, 0], 0.42, 0.48, yel, boomG);
  CY(0.25, 0.75, steel, pv[0], pv[1], 0, 'z', 10, boomG); CY(0.25, 0.6, steel, bt[0], bt[1], 0, 'z', 10, boomG);
  // hydraulic rams (barrel + chrome rod)
  bar([0.9, 0.6, 0.25], [1.6, 3.3, 0.25], 0.2, 0.2, steel, boomG); bar([1.6, 3.3, 0.25], [2.0, 4.5, 0.25], 0.09, 0.09, chrome, boomG);
  bar([0.9, 0.6, -0.25], [1.6, 3.3, -0.25], 0.2, 0.2, steel, boomG); bar([1.6, 3.3, -0.25], [2.0, 4.5, -0.25], 0.09, 0.09, chrome, boomG);
  bar([1.8, 4.1, 0], [2.7, 6.65, 0], 0.18, 0.18, steel, boomG); bar([2.7, 6.65, 0], [3.4, 6.85, 0], 0.08, 0.08, chrome, boomG);
  B(0.3, 0.3, 0.3, yelD, 3.45, 6.75, 0, boomG, 0.02);
  rod([2.0, 4.3, 0.3], [2.9, 6.2, 0.3], 0.03, dark, 6, boomG); rod([2.9, 6.2, 0.3], [reach-0.2, 4.2, 0.25], 0.03, dark, 6, boomG);
  // rotator + grapple
  CY(0.18, 0.5, dark, gt[0]+0.1, gt[1]+0.25, 0, 'y', 10, boomG);
  B(0.5, 0.3, 0.7, yelD, gt[0]+0.1, gt[1]-0.05, 0, boomG, 0.03);
  const glog = log(4.2, 0.33, gt[0]+0.1, gt[1]-0.75, 0, boomG, 'z');
  [-1, 1].forEach(s => [-0.25, 0.25].forEach(dz => {
    bar([gt[0]+0.1, gt[1]-0.1, dz], [gt[0]+0.1+s*0.55, gt[1]-0.65, dz], 0.1, 0.14, yelD, boomG);
    bar([gt[0]+0.1+s*0.55, gt[1]-0.65, dz], [gt[0]+0.1+s*0.3, gt[1]-1.15, dz], 0.09, 0.12, yelD, boomG);
  }));

  // ======================= LEAN-TO LUMBER SHED =======================
  const LT0 = 0, LT1 = 13.2, LZf = 9.6, LZb = 15.3, LHf = 4.3, LHb = 5.4;
  const lsl = (LHb-LHf)/(LZb-LZf), lang = Math.atan(lsl);
  const posts = [0.15, 3.4, 6.6, 9.8, 13.05];
  posts.forEach(x => {
    [[LZf+0.12, LHf],[LZb-0.12, LHb]].forEach(([z,h]) => {
      BX(x-0.12, x+0.12, G, h, z-0.12, z+0.12, trimM, R, 0.02);
      BX(x-0.25, x+0.25, G, G+0.12, z-0.25, z+0.25, concrete, R, 0.02);
    });
    bar([x, LHf-0.1, LZf+0.12], [x, LHb-0.1, LZb-0.12], 0.14, 0.3, trimM);              // rafter
    bar([x, LHf-1.0, LZf+0.12], [x, LHf-0.2, LZf+1.0], 0.08, 0.08, trimL);               // knee brace
  });
  BX(LT0, LT1, LHf-0.3, LHf, LZf, LZf+0.24, trimM, R, 0.02);   // front header
  BX(LT0, LT1, LHb-0.3, LHb, LZb-0.24, LZb, trimM, R, 0.02);
  const lg = group((LT0+LT1)/2, LHf+0.05, LZf-0.35, R); lg.rotation.x = -lang;
  const LRL = (LZb-LZf+0.6)/Math.cos(lang);
  B(LT1-LT0+0.6, 0.12, LRL, roofM, 0, 0.06, LRL/2, lg, 0.02);
  for(let x = -(LT1-LT0)/2; x <= (LT1-LT0)/2+0.1; x += 0.6) B(0.07, 0.07, LRL, roofRib, x, 0.155, LRL/2, lg, 0.01);
  B(LT1-LT0+0.6, 0.35, 0.06, trimM, 0, -0.05, 0.0, lg, 0.01);
  for(let i=0;i<4;i++) B((LT1-LT0)/4-0.35, 0.3, 0.04, team, -(LT1-LT0)/2 + (i+0.5)*(LT1-LT0)/4, -0.05, -0.05, lg, 0.005); // front fascia team band
  [-1,1].forEach(s => { for(let i=0;i<3;i++) BX(s*(LT1-LT0)/2 + s*0.33 - 0.02, s*(LT1-LT0)/2 + s*0.33 + 0.02, -0.15, 0.15, 0.8 + i*1.9, 2.3 + i*1.9, team, lg, 0.005); });
  // back wall sheathing
  BX(LT0, LT1, LHb-1.5, LHb-0.3, LZb-0.05, LZb+0.02, wallM, R, 0.01);
  for(let x = LT0+0.3; x < LT1; x += 0.5) BX(x-0.035, x+0.035, LHb-1.5, LHb-0.32, LZb+0.02, LZb+0.06, ribM, R, 0.005);
  BX(LT0, LT1, LHb-1.6, LHb-1.5, LZb-0.05, LZb+0.08, trimM, R, 0.005);
  BX(LT0, LT1, 2.2, 2.32, LZb-0.2, LZb-0.06, trimL, R, 0.005);   // girt
  BX(LT0, LT1, G, G+0.3, LZb-0.08, LZb+0.04, concreteD, R, 0.01);
  // lumber packs under the lean-to (length along z, stacked 2-3 high)
  let pi = 0;
  for(let x = 0.95; x < 12.6; x += 1.38){
    const n = 2 + ((pi*7)%3===0 ? 1 : 0) - (pi===5 ? 1 : 0);
    let y = G;
    for(let k=0;k<n;k++){
      const H = 0.62 + ((pi+k)%2)*0.18, L = 4.9 - ((pi+k)%3)*0.6;
      pack(x, y, 12.55, L, 1.15, H, PI/2, ((pi*3+k)%4===1));
      y += 0.1 + H;
    }
    pi++;
  }
  // open-air packs in the yard (stickered drying stacks)
  pack(9.5, G, 6.8, 4.9, 1.15, 0.8, 0, true); pack(9.5, G+0.9, 6.8, 4.3, 1.15, 0.7, 0, false);
  pack(15.3, G, -12.0, 4.3, 1.15, 0.75, 0, false); pack(15.3, G, -13.6, 3.7, 1.15, 0.9, 0, true);
  pack(15.3, G+0.85, -12.0, 3.7, 1.15, 0.6, 0, true);

  // ======================= FORKLIFT carrying a pack =======================
  const fk = group(5.0, G, 5.6, R); fk.rotation.y = -PI/2;  // local +x faces world +z
  [[0.8,-0.55],[0.8,0.55]].forEach(([x,z]) => wheel(0.38, 0.28, x, 0.38, z, fk, steel));
  [[-0.85,-0.5],[-0.85,0.5]].forEach(([x,z]) => wheel(0.32, 0.22, x, 0.32, z, fk, steel));
  B(2.0, 0.55, 1.05, orange, -0.05, 0.6, 0, fk, 0.05);
  [-1,1].forEach(s => B(0.75, 0.12, 0.25, orange, 0.8, 0.82, s*0.55, fk, 0.03));
  B(0.6, 0.95, 1.1, truckD, -0.95, 0.75, 0, fk, 0.08);                       // counterweight
  B(0.5, 0.3, 0.5, dark, -0.3, 1.05, 0, fk, 0.05); B(0.12, 0.45, 0.45, dark, -0.5, 1.3, 0, fk, 0.03); // seat
  rod([0.35, 0.9, 0], [0.15, 1.35, 0], 0.03, dark, 6, fk); add(new THREE.TorusGeometry(0.15, 0.025, 6, 12), dark, 0.13, 1.37, 0, fk).rotation.x = PI/2;
  [[0.55,-0.48],[0.55,0.48],[-0.6,-0.48],[-0.6,0.48]].forEach(([x,z]) => B(0.06, 1.35, 0.06, dark, x, 1.55, z, fk, 0.01));
  B(1.3, 0.06, 1.05, dark, 0, 2.23, 0, fk, 0.01);
  for(let k=0;k<4;k++) B(1.2, 0.04, 0.04, dark, 0, 2.28, -0.36+k*0.24, fk, 0.004);
  CY(0.17, 0.75, galv, -1.0, 1.42, 0, 'z', 10, fk);                          // LP tank
  CY(0.06, 0.08, amberM, -0.6, 2.32, 0.35, 'y', 8, fk);
  // mast + carriage + forks
  [-0.35, 0.35].forEach(z => { B(0.12, 2.6, 0.12, trimM, 1.1, 1.4, z, fk, 0.01); B(0.1, 2.5, 0.1, trimM, 1.22, 1.45, z*0.8, fk, 0.01); });
  B(0.1, 0.1, 0.84, trimM, 1.12, 2.65, 0, fk, 0.01);
  rod([1.0, 0.65, 0], [1.0, 1.6, 0], 0.05, chrome, 8, fk);
  B(0.12, 0.65, 1.0, trimM, 1.34, 0.75, 0, fk, 0.01);
  [-0.3, 0.3].forEach(z => B(1.15, 0.05, 0.12, steel, 1.95, 0.5, z, fk, 0.005));
  pack(2.0, 0.42, 0, 3.7, 1.1, 0.6, PI/2, true, fk);
  B(0.1, 0.12, 0.1, lamp, 1.1, 2.0, 0.45, fk, 0.005); B(0.1, 0.12, 0.1, lamp, 1.1, 2.0, -0.45, fk, 0.005);

  // ======================= LOG TRUCK + POLE TRAILER =======================
  const TZ = -1.0;
  const tk = group(0, G, TZ, R);
  const tw = (x, duals) => {
    [-1, 1].forEach(s => {
      if(duals){ wheel(0.52, 0.3, x, 0.52, s*0.74, tk, chrome); wheel(0.52, 0.3, x, 0.52, s*1.08, tk, chrome); }
      else wheel(0.52, 0.3, x, 0.52, s*1.0, tk, chrome);
    });
    CY(0.08, 1.9, steel, x, 0.52, 0, 'z', 8, tk);
  };
  tw(17.0, false); tw(11.4, true); tw(10.05, true);
  [-0.45, 0.45].forEach(z => B(10.6, 0.3, 0.14, dark, 13.4, 0.98, z, tk, 0.02));       // frame rails
  B(0.3, 0.38, 2.45, chrome, 18.65, 0.9, 0, tk, 0.04);                                  // bumper
  // hood (sloped nose) + grille + fenders
  frustum([[15.6,-1.0],[18.45,-1.0],[18.45,1.0],[15.6,1.0]], [[15.6,-0.95],[18.25,-0.85],[18.25,0.85],[15.6,0.95]], 1.15, 2.4, truckM, tk);
  B(0.12, 1.05, 1.15, chrome, 18.47, 1.72, 0, tk, 0.02);
  for(let k=0;k<6;k++) B(0.04, 0.95, 0.03, dark, 18.55, 1.72, -0.45+k*0.18, tk, 0.004);
  [-1,1].forEach(s => {
    const f = B(1.5, 0.12, 0.5, truckM, 17.0, 1.25, s*1.08, tk, 0.03);
    B(0.5, 0.35, 0.5, truckM, 16.15, 1.05, s*1.08, tk, 0.03); B(0.4, 0.3, 0.5, truckM, 17.85, 1.08, s*1.08, tk, 0.03);
    B(0.06, 0.2, 0.32, lamp, 18.5, 1.35, s*0.75, tk, 0.01);                               // headlight
    B(0.06, 0.08, 0.12, amberM, 18.4, 1.62, s*0.95, tk, 0.01);
    CY(0.08, 0.5, chrome, 16.0, 2.35, s*0.75, 'y', 8, tk); CY(0.13, 0.35, chrome, 16.0, 2.7, s*0.75, 'y', 10, tk); // air cleaners
  });
  // cab
  B(2.3, 2.0, 2.4, truckM, 14.45, 2.35, 0, tk, 0.08);
  B(0.06, 0.75, 2.1, glass, 15.62, 2.95, 0, tk, 0.01);                                  // windshield
  B(0.3, 0.06, 2.2, truckM, 15.65, 3.38, 0, tk, 0.02);                                   // visor
  [-1,1].forEach(s => {
    B(1.0, 0.7, 0.06, glass, 14.8, 2.85, s*1.2, tk, 0.01);                              // door windows
    B(1.2, 0.04, 0.04, dark, 14.6, 2.0, s*1.22, tk, 0.004);
    B(0.06, 0.06, 0.06, chrome, 15.1, 2.4, s*1.22, tk, 0.004);
    bar([15.5, 2.85, s*1.2], [15.75, 2.85, s*1.6], 0.04, 0.04, chrome, tk);                 // mirror arm
    B(0.08, 0.6, 0.25, dark, 15.75, 2.7, s*1.62, tk, 0.01);
    B(0.7, 0.08, 0.3, chrome, 14.4, 1.05, s*1.2, tk, 0.01); B(0.7, 0.08, 0.3, chrome, 14.4, 1.45, s*1.2, tk, 0.01); // steps
    B(0.06, 0.55, 0.3, chrome, 14.03, 1.27, s*1.2, tk, 0.01); B(0.06, 0.55, 0.3, chrome, 14.77, 1.27, s*1.2, tk, 0.01);
    CY(0.32, 1.3, chrome, 13.3, 0.95, s*1.0, 'x', 12, tk);                               // fuel tank
    [-0.5, 0.5].forEach(dx => B(0.06, 0.7, 0.66, dark, 13.3+dx, 0.95, s*1.0, tk, 0.01));
    CY(0.1, 2.9, chrome, 13.15, 3.0, s*1.2, 'y', 10, tk);                                // exhaust stack
    BX(13.1, 13.2, 1.5, 1.6, s*1.06, s*1.2, chrome, tk, 0.004);
    BX(13.1, 13.2, 2.6, 2.7, s*1.06, s*1.2, chrome, tk, 0.004);
    B(0.06, 0.12, 0.1, amberM, 15.58, 3.42, s*0.9, tk, 0.005);
  });
  [-0.3, 0, 0.3].forEach(dz => B(0.08, 0.06, 0.12, amberM, 15.58, 3.42, dz, tk, 0.005));
  // headache rack + tractor bunk + stakes
  [-1.05, 1.05].forEach(z => B(0.14, 2.7, 0.14, steel, 12.6, 2.4, z, tk, 0.02));
  for(let k=0;k<5;k++) B(0.1, 0.08, 2.2, steel, 12.6, 1.3+k*0.55, 0, tk, 0.01);
  B(0.18, 0.12, 2.25, steel, 12.6, 3.75, 0, tk, 0.02);
  const bunk = (x, p) => {
    B(0.4, 0.28, 2.6, steel, x, 1.45, 0, p, 0.03);
    [-1.25, 1.25].forEach(z => B(0.16, 1.9, 0.16, steel, x, 2.45, z, p, 0.02));
    B(0.6, 0.35, 0.7, dark, x, 1.15, 0, p, 0.03);
  };
  bunk(10.7, tk);
  // reach pole to the trailer
  B(9.4, 0.22, 0.22, steel, 5.9, 1.05, 0, tk, 0.02);
  // trailer: bunk, frame, tandem axle
  B(2.8, 0.3, 0.9, dark, 1.85, 1.05, 0, tk, 0.03);
  bunk(1.85, tk);
  tw(2.5, true); tw(1.2, true);
  [-1,1].forEach(s => {
    B(2.8, 0.08, 0.95, dark, 1.85, 1.1, s*0.85, tk, 0.02);                              // fender deck over the tandem
    B(0.04, 0.55, 0.5, rubber, 0.47, 0.8, s*0.92, tk, 0.01);
    B(0.06, 0.1, 0.2, red, 0.44, 1.05, s*1.12, tk, 0.005);
  });
  // load of logs spanning both bunks
  const ly = 1.6;
  [[7,0.24],[6,0.24],[5,0.24],[3,0.24]].forEach(([n,r], ri) => {
    for(let i=0;i<n;i++){ const z = (i-(n-1)/2)*2*r*0.95; log(11.2 + rnd()*0.8, r*(0.95+rnd()*0.1), 6.4 + (rnd()-0.5)*0.6, ly + r + ri*2*r*0.82, z, tk); }
  });
  // wrapper straps over the load
  [3.5, 6.4, 9.2].forEach(x => {
    bar([x, ly+0.2, -1.25], [x, ly+1.55, -0.6], 0.05, 0.03, steel, tk);
    bar([x, ly+1.55, -0.6], [x, ly+1.55, 0.6], 0.05, 0.03, steel, tk);
    bar([x, ly+1.55, 0.6], [x, ly+0.2, 1.25], 0.05, 0.03, steel, tk);
  });
  B(0.08, 0.12, 2.0, steel, 1.85, 1.62, 0, tk, 0.01);

  // ======================= SITE OFFICE TRAILER =======================
  const OX0 = 13.6, OX1 = 21.2, OZ0 = 11.0, OZ1 = 14.6, OFY = 0.85, OTY = 3.6;
  for(let x = OX0+0.6; x < OX1; x += 1.8) [OZ0+0.4, OZ1-0.4].forEach(z => B(0.4, OFY-G, 0.4, concreteD, x, (OFY+G)/2, z, R, 0.02));
  BX(OX0+0.05, OX1-0.05, G, OFY, OZ0+0.05, OZ1-0.05, sideD, R, 0.01);                   // skirting
  BX(OX0, OX1, OFY, OTY, OZ0, OZ1, sideM, R, 0.04);
  for(let x = OX0+0.25; x < OX1; x += 0.35) BX(x-0.015, x+0.015, OFY+0.05, OTY-0.25, OZ0-0.02, OZ0, offWhite, R, 0.003);
  BX(OX0-0.08, OX1+0.08, OTY, OTY+0.18, OZ0-0.08, OZ1+0.08, trimM, R, 0.02);
  BX(OX0-0.03, OX1+0.03, OTY-0.45, OTY-0.15, OZ0-0.05, OZ0, team, R, 0.01);             // team band under the roof edge
  [[14.6],[18.2],[20.2]].forEach(([x]) => {
    BX(x-0.55, x+0.55, 1.75, 2.75, OZ0-0.06, OZ0, trimM, R, 0.01);
    BX(x-0.47, x+0.47, 1.83, 2.67, OZ0-0.09, OZ0-0.05, glass, R, 0.005);
    BX(x-0.6, x+0.6, 1.68, 1.75, OZ0-0.12, OZ0, trimM, R, 0.005);
  });
  for(let x = OX0+0.25; x < OX1; x += 0.35) BX(x-0.015, x+0.015, OFY+0.05, OTY-0.25, OZ1, OZ1+0.02, offWhite, R, 0.003);
  BX(OX0-0.03, OX1+0.03, OTY-0.45, OTY-0.15, OZ1, OZ1+0.05, team, R, 0.01);
  [14.8, 17.4, 19.9].forEach(x => {
    BX(x-0.55, x+0.55, 1.75, 2.75, OZ1, OZ1+0.06, trimM, R, 0.01);
    BX(x-0.47, x+0.47, 1.83, 2.67, OZ1+0.05, OZ1+0.09, glass, R, 0.005);
    BX(x-0.6, x+0.6, 1.68, 1.75, OZ1, OZ1+0.12, trimM, R, 0.005);
  });
  BX(OX0-0.06, OX0, 1.75, 2.75, 12.3, 13.3, trimM, R, 0.01); BX(OX0-0.09, OX0-0.05, 1.83, 2.67, 12.38, 13.22, glass, R, 0.005);
  BX(16.0, 16.95, OFY, 2.95, OZ0-0.08, OZ0, team, R, 0.01);                                // door
  BX(16.75, 16.85, 1.85, 1.95, OZ0-0.12, OZ0-0.08, chrome, R, 0.004);
  BX(16.1, 16.85, 2.4, 2.8, OZ0-0.1, OZ0-0.07, glass, R, 0.004);
  // wooden landing + steps + railings
  BX(15.4, 17.6, OFY-0.12, OFY-0.02, OZ0-1.6, OZ0, wood, R, 0.01);
  [[15.45,OZ0-1.55],[17.55,OZ0-1.55],[15.45,OZ0-0.05],[17.55,OZ0-0.05]].forEach(([x,z]) => BX(x-0.06, x+0.06, G, OFY+0.95, z-0.06, z+0.06, woodD, R, 0.01));
  BX(15.4, 15.5, OFY+0.85, OFY+0.95, OZ0-1.6, OZ0, woodD, R, 0.005);
  BX(15.4, 16.1, OFY+0.85, OFY+0.95, OZ0-1.6, OZ0-1.5, woodD, R, 0.005);
  BX(17.5, 17.6, OFY+0.85, OFY+0.95, OZ0-1.6, OZ0, woodD, R, 0.005);
  for(let k=0;k<3;k++){ const yy = OFY - 0.24*(k+1); BX(16.1, 17.5, yy-0.05, yy+0.02, OZ0-1.6-0.3*(k+1), OZ0-1.6-0.3*k, wood, R, 0.01); }
  [16.15, 17.45].forEach(x => bar([x, OFY-0.1, OZ0-1.6], [x, G+0.05, OZ0-2.5], 0.06, 0.2, woodD));
  [16.15, 17.45].forEach(x => { BX(x-0.05, x+0.05, G, OFY-0.15, OZ0-2.5, OZ0-2.4, woodD, R, 0.005); bar([x, OFY+0.9, OZ0-1.6], [x, G+0.9, OZ0-2.45], 0.07, 0.07, woodD); BX(x-0.05, x+0.05, G, G+0.95, OZ0-2.5, OZ0-2.4, woodD, R, 0.005); });
  // wall AC unit, sign, light, roof vent
  BX(OX1, OX1+0.55, 1.6, 2.4, 12.3, 13.3, offWhite, R, 0.03); for(let k=0;k<4;k++) BX(OX1+0.55, OX1+0.58, 1.7+k*0.17, 1.76+k*0.17, 12.4, 13.2, trimM, R, 0.003);
  BX(15.0, 18.2, OTY+0.18, OTY+0.95, OZ0+0.15, OZ0+0.25, white, R, 0.02);
  BX(15.1, 18.1, OTY+0.33, OTY+0.43, OZ0+0.1, OZ0+0.15, team, R, 0.005); BX(15.4, 17.8, OTY+0.6, OTY+0.75, OZ0+0.1, OZ0+0.15, trimM, R, 0.005);
  [15.3, 17.9].forEach(x => BX(x-0.05, x+0.05, OTY+0.1, OTY+0.6, OZ0+0.25, OZ0+0.6, trimM, R, 0.005));
  wallPack(16.5, 3.25, OZ0-0.02, -1);
  CY(0.12, 0.35, galv, 19.5, OTY+0.35, 13.2, 'y', 8); CY(0.2, 0.08, galv, 19.5, OTY+0.56, 13.2, 'y', 8);
  // shrubs by the steps
  [[14.3, 10.3],[18.4, 10.3],[19.4, 10.4]].forEach(([x,z]) => { add(new THREE.SphereGeometry(0.45, 8, 6), greenT2, x, G+0.32, z).scale.y = 0.8; });

  // ======================= PICKUP TRUCK =======================
  const pk = group(17.2, G, 7.5, R);
  [[1.65,-0.82],[1.65,0.82],[-1.65,-0.82],[-1.65,0.82]].forEach(([x,z]) => wheel(0.4, 0.28, x, 0.4, z, pk, galv));
  B(5.6, 0.62, 1.95, pickupM, 0, 0.82, 0, pk, 0.08);
  B(2.6, 0.75, 1.85, pickupM, 0.35, 1.5, 0, pk, 0.1);
  B(1.4, 0.6, 1.86, glass, 0.6, 1.5, 0, pk, 0.01); B(0.06, 0.55, 1.6, glass, 1.62, 1.48, 0, pk, 0.01);
  B(2.4, 0.5, 0.08, pickupM, -1.55, 1.36, -0.93, pk, 0.02); B(2.4, 0.5, 0.08, pickupM, -1.55, 1.36, 0.93, pk, 0.02);
  B(0.08, 0.5, 1.9, pickupM, -2.75, 1.36, 0, pk, 0.02);
  B(0.12, 0.25, 1.95, galv, 2.82, 0.65, 0, pk, 0.03); B(0.12, 0.25, 1.95, galv, -2.82, 0.65, 0, pk, 0.03);
  B(0.06, 0.35, 1.2, dark, 2.8, 0.95, 0, pk, 0.01);
  [-0.75, 0.75].forEach(z => { B(0.05, 0.15, 0.3, lamp, 2.8, 1.0, z, pk, 0.005); B(0.05, 0.3, 0.15, red, -2.8, 1.2, z, pk, 0.005); });
  [-1,1].forEach(s => B(0.12, 0.18, 0.12, dark, 1.4, 1.55, s*1.0, pk, 0.01));
  for(let k=0;k<3;k++) B(1.6, 0.1, 0.5, lumber, -1.5, 1.2+k*0.1, -0.5+k*0.45, pk, 0.01);

  // ======================= SAWDUST PILE + BLOWER PIPE =======================
  const SDX = -18.0, SDZ = -11.0;
  const prof = [[3.7,0],[3.4,0.5],[2.8,1.3],[1.9,2.2],[0.9,2.9],[0.25,3.15],[0,3.2]].map(([r,y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(prof, 14), sawdust, SDX, G-0.02, SDZ);
  const prof2 = [[1.9,0],[1.6,0.5],[0.9,1.1],[0,1.3]].map(([r,y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(prof2, 10), sawdustD, SDX+0.8, G-0.02, SDZ+3.0);
  // blower unit on the back gable
  BX(SX0-1.0, SX0, FL, 1.0, -9.6, -8.2, concreteD, R, 0.02);
  CY(0.55, 0.45, safety, SX0-0.5, 1.55, -8.9, 'x', 14);
  BX(SX0-0.9, SX0-0.2, 1.0, 1.35, -9.4, -8.4, safety, R, 0.02);
  CY(0.25, 0.5, dark, SX0-0.5, 1.55, -9.55, 'z', 10);
  const PR = 0.22;
  rod([SX0-0.5, 1.6, -8.4], [SX0-0.5, 7.6, -8.4], PR, galv, 10);
  rod([SX0-0.5, 7.6, -8.4], [SX0-1.1, 8.0, -8.4], PR, galv, 10);
  CY(PR+0.02, PR*2.2, galv, SX0-0.5, 7.6, -8.4, 'y', 10).scale.set(1,1,1);
  rod([SX0-1.1, 8.0, -8.4], [SDX+0.3, 8.0, -8.4], PR, galv, 10);
  rod([SDX+0.3, 8.0, -8.4], [SDX, 7.3, SDZ+0.6], PR, galv, 10);
  rod([SDX, 7.3, SDZ+0.6], [SDX-0.1, 6.0, SDZ+0.3], PR, galv, 10);
  CY(0.3, 0.4, galv, SDX-0.1, 5.85, SDZ+0.3, 'y', 10, R, 0.24);
  [3.2, 5.6].forEach(y => BX(SX0-0.6, SX0, y-0.06, y+0.06, -8.5, -8.3, steel, R, 0.005));
  // pipe support tower with team bands
  const TX = -16.4, TZ2 = -8.4;
  [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]].forEach(([dx,dz]) => BX(TX+dx-0.07, TX+dx+0.07, G, 7.8, TZ2+dz-0.07, TZ2+dz+0.07, steel, R, 0.01));
  [1.5, 3.5, 5.5].forEach(y => { [-0.5,0.5].forEach(d => { BX(TX-0.55, TX+0.55, y-0.04, y+0.04, TZ2+d-0.04, TZ2+d+0.04, steel, R, 0.005); BX(TX+d-0.04, TX+d+0.04, y-0.04, y+0.04, TZ2-0.55, TZ2+0.55, steel, R, 0.005); }); });
  [[0.5,2.5],[2.5,4.5],[4.5,6.5]].forEach(([a,b]) => { bar([TX-0.5, a, TZ2-0.52], [TX+0.5, b, TZ2-0.52], 0.04, 0.04, steel); bar([TX-0.5, a, TZ2+0.52], [TX+0.5, b, TZ2+0.52], 0.04, 0.04, steel); });
  BX(TX-0.7, TX+0.7, 7.75, 7.8, TZ2-0.7, TZ2+0.7, steel, R, 0.01);
  [[6.7, 7.2]].forEach(([a,b]) => { BX(TX-0.6, TX+0.6, a, b, TZ2-0.58, TZ2-0.54, team, R, 0.005); BX(TX-0.6, TX+0.6, a, b, TZ2+0.54, TZ2+0.58, team, R, 0.005); BX(TX-0.58, TX-0.54, a, b, TZ2-0.6, TZ2+0.6, team, R, 0.005); BX(TX+0.54, TX+0.58, a, b, TZ2-0.6, TZ2+0.6, team, R, 0.005); });
  [-0.5, 0.5].forEach(d => BX(TX+d-0.2, TX+d+0.2, G, G+0.15, TZ2-0.7, TZ2+0.7, concrete, R, 0.01));

  // ======================= FENCE =======================
  const FX0 = -21.8, FX1 = 21.8, FZa = -15.8, FZb = 15.8, FHt = 2.1, GZ0 = -6.2, GZ1 = 4.6;
  const chainCache = {};
  function chainGeo(L, H, s=0.2, w=0.022){
    const key = L.toFixed(2)+'_'+H.toFixed(2); if(chainCache[key]) return chainCache[key];
    const pos = [];
    const strip = (x0,y0,x1,y1) => { const dx=x1-x0, dy=y1-y0, l=Math.hypot(dx,dy), nx=-dy/l*w/2, ny=dx/l*w/2;
      pos.push(x0+nx,y0+ny,0, x1+nx,y1+ny,0, x1-nx,y1-ny,0,  x0+nx,y0+ny,0, x1-nx,y1-ny,0, x0-nx,y0-ny,0); };
    for(let k=-H; k<L; k+=s){ const x0 = Math.max(k,0), x1 = Math.min(k+H, L); if(x1>x0+0.01) strip(x0, x0-k, x1, x1-k); }
    for(let k=s; k<L+H; k+=s){ const x0 = Math.max(k-H,0), x1 = Math.min(k, L); if(x1>x0+0.01) strip(x0, k-x0, x1, k-x1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); g.translate(-L/2, 0, 0);
    return chainCache[key] = g;
  }
  function fenceRun(a, b, outward){ // a,b = [x,z]; outward = unit [x,z] for barbed-wire arms
    const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx,dz), n = Math.max(1, Math.round(L/3.0)), seg = L/n, rot = -Math.atan2(dz, dx);
    for(let i=0;i<=n;i++){
      const x = a[0]+dx*i/n, z = a[1]+dz*i/n, endP = (i===0||i===n);
      CY(endP?0.07:0.05, FHt+0.05, galv, x, G+(FHt+0.05)/2, z, 'y', 8);
      CY(endP?0.09:0.07, 0.06, galv, x, G+FHt+0.08, z, 'y', 8);
      CY(0.16, 0.1, concrete, x, G+0.05, z, 'y', 8);
      const arm = bar([x, G+FHt+0.05, z], [x+outward[0]*0.35, G+FHt+0.42, z+outward[1]*0.35], 0.04, 0.04, galv);
      if(i<n){
        const mx = a[0]+dx*(i+0.5)/n, mz = a[1]+dz*(i+0.5)/n;
        const p = add(chainGeo(seg-0.1, FHt-0.12), fenceM, mx, G+0.06, mz); p.rotation.y = rot;
        const tr = add(box(seg, 0.05, 0.05, 0.01), galv, mx, G+FHt-0.03, mz); tr.rotation.y = rot;
        const bw = add(box(seg, 0.02, 0.02, 0.004), galv, mx, G+0.12, mz); bw.rotation.y = rot;
        [0.14, 0.26, 0.38].forEach(o => { const w = add(box(seg, 0.018, 0.018, 0.003), steel, mx+outward[0]*o*0.85, G+FHt+0.05+o, mz+outward[1]*o*0.85); w.rotation.y = rot; });
      }
    }
  }
  fenceRun([FX0, FZa], [FX1, FZa], [0,-1]);
  fenceRun([FX0, FZb], [FX1, FZb], [0, 1]);
  fenceRun([FX0, FZa], [FX0, FZb], [-1,0]);
  fenceRun([FX1, FZa], [FX1, GZ0], [1, 0]);
  fenceRun([FX1, GZ1], [FX1, FZb], [1, 0]);
  // slide gate parked open behind the fence
  const gg = group(FX1-0.35, G, (GZ1+0.3+FZb-2)/2, R);
  const GL = FZb-2-GZ1-0.3;
  [-GL/2, GL/2].forEach(z => B(0.08, FHt-0.1, 0.08, galv, 0, (FHt-0.1)/2+0.15, z, gg, 0.01));
  [0.2, FHt-0.05].forEach(y => B(0.08, 0.08, GL, galv, 0, y, 0, gg, 0.01));
  B(0.06, 0.06, GL, galv, 0, FHt/2, 0, gg, 0.01);
  const gp = add(chainGeo(GL-0.1, FHt-0.35), fenceM, 0, 0.22, 0, gg); gp.rotation.y = -PI/2;
  [-GL/2+0.6, GL/2-0.6].forEach(z => { CY(0.13, 0.06, dark, 0.0, 0.13, z, 'x', 10, gg); B(0.1, 0.12, 0.1, galv, 0, 0.2, z, gg, 0.01); });
  // gate stop posts
  [GZ0, GZ1].forEach(z => BX(FX1-0.1, FX1+0.1, G, G+0.2, z-0.1, z+0.1, concrete, R, 0.01));

  // ======================= SITE FURNITURE =======================
  // entrance sign
  [-10.8, -8.0].forEach(z => BX(20.3, 20.5, G, 2.6, z-0.1, z+0.1, trimM, R, 0.01));
  BX(20.3, 20.42, 1.2, 2.6, -11.2, -7.6, white, R, 0.03);
  BX(20.42, 20.46, 2.15, 2.45, -11.0, -7.8, team, R, 0.005);
  [1.45, 1.7, 1.95].forEach((y,k) => BX(20.42, 20.45, y-0.06, y+0.04, -10.8, -8.0 - k*0.4, trimM, R, 0.004));
  BX(20.0, 20.8, G, G+0.15, -11.4, -7.4, concrete, R, 0.02);
  // utility pole with transformer and service drop to the shed
  const UPX = 20.4, UPZ = -14.6;
  CY(0.16, 10.5, woodD, UPX, G+5.25, UPZ, 'y', 10, R, 0.2);
  B(0.12, 0.12, 2.4, woodD, UPX, G+9.8, UPZ, R, 0.01);
  [-1.0, 0, 1.0].forEach(dz => CY(0.06, 0.22, M(0x6b7a6a), UPX, G+10.0, UPZ+dz, 'y', 8));
  CY(0.35, 1.0, galv, UPX-0.45, G+8.2, UPZ, 'y', 12); BX(UPX-0.2, UPX, G+8.1, G+8.3, UPZ-0.08, UPZ+0.08, steel, R, 0.005);
  CY(0.04, 0.2, dark, UPX-0.45, G+8.8, UPZ+0.15, 'y', 6);
  rod([UPX, G+9.85, UPZ+1.0], [SX1+0.05, 7.4, -6.1], 0.025, dark, 5);
  rod([UPX-0.1, 0.4, UPZ], [UPX-0.1, 7.9, UPZ], 0.04, galv, 6);
  // yard light poles
  function lightPole(x, z, yaw){
    CY(0.12, 0.5, concrete, x, G+0.25, z, 'y', 10);
    CY(0.08, 8.0, galv, x, G+4.4, z, 'y', 8, R, 0.11);
    const g = group(x, G+8.3, z, R); g.rotation.y = yaw;
    B(0.9, 0.08, 0.08, galv, 0.4, 0, 0, g, 0.01);
    B(0.6, 0.18, 0.45, trimM, 0.95, -0.05, 0, g, 0.02); B(0.5, 0.03, 0.38, lamp, 0.95, -0.15, 0, g, 0.005);
  }
  lightPole(14.5, -3.6, PI); lightPole(-1.2, 8.6, PI/2); lightPole(-13.0, 6.6, -PI/2);
  // diesel tank in containment by the shed
  BX(0.6, 4.2, G, G+0.5, -4.4, -2.7, concrete, R, 0.02);
  BX(0.75, 4.05, G+0.5, G+0.52, -4.25, -2.85, concreteD, R, 0.003);
  [1.3, 3.5].forEach(x => BX(x-0.15, x+0.15, G+0.5, G+0.95, -3.9, -3.2, steel, R, 0.01));
  CY(0.55, 2.8, safety, 2.4, G+1.4, -3.55, 'x', 14);
  CY(0.1, 0.4, steel, 2.0, G+2.1, -3.55, 'y', 8); CY(0.08, 0.3, steel, 3.0, G+2.05, -3.55, 'y', 8);
  BX(0.25, 0.6, G+0.5, G+1.6, -3.2, -2.85, dark, R, 0.02); rod([0.42, G+1.4, -3.0], [0.42, G+0.9, -2.75], 0.03, dark, 6);
  // 55-gal drums on a spill pallet
  BX(5.6, 6.9, G, G+0.2, -3.95, -2.75, yel, R, 0.02);
  [[5.9,-3.65],[6.55,-3.65],[5.9,-3.05],[6.55,-3.05]].forEach(([x,z],k) => { CY(0.29, 0.88, k%2?safety:sideD, x, G+0.64, z, 'y', 12); CY(0.3, 0.04, steel, x, G+0.8, z, 'y', 12); });
  // pallet stack + roll-off dumpster
  for(let k=0;k<5;k++){ BX(-0.9, 0.3, G+k*0.15, G+k*0.15+0.04, 2.2, 3.2, wood, R, 0.005); [-0.85, -0.3, 0.25].forEach(x => BX(x-0.05, x+0.05, G+k*0.15+0.04, G+k*0.15+0.15, 2.2, 3.2, woodD, R, 0.005)); }
  BX(17.2, 21.0, G+0.15, G+1.5, -15.3, -13.2, safety, R, 0.05);
  [17.3, 18.6, 19.9, 20.9].forEach(x => BX(x-0.05, x+0.05, G+0.2, G+1.5, -15.35, -13.15, M(0x2a4a30), R, 0.005));
  [-15.0, -13.5].forEach(z => BX(17.0, 21.2, G, G+0.15, z-0.1, z+0.1, steel, R, 0.01));
  // bollards around the electrical panel / tank

  // ======================= EXTRA SITE DETAIL =======================
  // shipping container used as saw-filing / parts store
  const CX0 = -21.2, CX1 = -15.2, CZ0 = -6.85, CZ1 = -4.45, CHt = 2.6;
  [CX0+0.4, CX1-0.4].forEach(x => [CZ0+0.3, CZ1-0.3].forEach(z => BX(x-0.3, x+0.3, G, G+0.12, z-0.25, z+0.25, woodD, R, 0.01)));
  const cont = paint(0x7d3a2c), contD = paint(0x5f2c22);
  BX(CX0, CX1, G+0.12, G+0.12+CHt, CZ0, CZ1, cont, R, 0.04);
  for(let x = CX0+0.25; x < CX1-0.1; x += 0.28){ BX(x-0.06, x+0.06, G+0.3, G+CHt-0.05, CZ0-0.04, CZ0, contD, R, 0.005); BX(x-0.06, x+0.06, G+0.3, G+CHt-0.05, CZ1, CZ1+0.04, contD, R, 0.005); }
  [[CX0,CZ0],[CX0,CZ1],[CX1,CZ0],[CX1,CZ1]].forEach(([x,z]) => [G+0.2, G+CHt+0.04].forEach(y => BX(x-0.12, x+0.12, y-0.09, y+0.09, z-0.12, z+0.12, contD, R, 0.01)));
  BX(CX1, CX1+0.04, G+0.2, G+CHt+0.05, CZ0+0.08, CZ1-0.08, contD, R, 0.005);
  BX(CX1+0.04, CX1+0.07, G+0.2, G+CHt+0.05, (CZ0+CZ1)/2-0.02, (CZ0+CZ1)/2+0.02, dark, R, 0.003);
  [CZ0+0.35, CZ0+0.85, CZ1-0.85, CZ1-0.35].forEach(z => { BX(CX1+0.06, CX1+0.11, G+0.25, G+CHt, z-0.03, z+0.03, steel, R, 0.004); BX(CX1+0.06, CX1+0.14, G+1.2, G+1.35, z-0.05, z+0.05, steel, R, 0.004); });
  // portable toilet
  BX(-0.8, 0.4, G, G+0.1, 13.9, 15.1, dark, R, 0.01);
  BX(-0.75, 0.35, G+0.1, G+2.2, 13.95, 15.05, M(0x3e6e9e), R, 0.05);
  CY(0.62, 0.12, offWhite, -0.2, G+2.26, 14.5, 'y', 12);
  BX(-0.78, -0.74, G+0.2, G+2.0, 14.1, 14.9, M(0x2f5a85), R, 0.005); BX(-0.82, -0.76, G+1.1, G+1.2, 14.2, 14.35, steel, R, 0.004);
  // picnic table by the office
  { const px = 19.5, pz = 9.6; BX(px-0.9, px+0.9, G+0.72, G+0.78, pz-0.38, pz+0.38, wood, R, 0.01);
    [-0.65, 0.65].forEach(dz => BX(px-0.9, px+0.9, G+0.42, G+0.47, pz+dz-0.14, pz+dz+0.14, wood, R, 0.01));
    [-0.7, 0.7].forEach(dx => { bar([px+dx, G, pz-0.75], [px+dx, G+0.75, pz+0.1], 0.06, 0.08, woodD); bar([px+dx, G, pz+0.75], [px+dx, G+0.75, pz-0.1], 0.06, 0.08, woodD); }); }
  // fire hydrant + trash can
  CY(0.12, 0.65, red, 13.8, G+0.33, -4.2, 'y', 10); CY(0.15, 0.08, red, 13.8, G+0.68, -4.2, 'y', 10); CY(0.08, 0.12, red, 13.8, G+0.78, -4.2, 'y', 8); CY(0.05, 0.36, red, 13.8, G+0.45, -4.2, 'x', 6);
  CY(0.28, 0.9, safety, 18.4, G+0.45, 10.0, 'y', 12); CY(0.3, 0.06, dark, 18.4, G+0.92, 10.0, 'y', 12);
  // propane cage for forklift cylinders
  BX(10.0, 11.4, G, G+0.06, -3.9, -3.1, concrete, R, 0.01);
  [[10.05,-3.85],[11.35,-3.85],[10.05,-3.15],[11.35,-3.15]].forEach(([x,z]) => BX(x-0.03, x+0.03, G+0.06, G+1.4, z-0.03, z+0.03, galv, R, 0.004));
  BX(10.0, 11.4, G+1.38, G+1.44, -3.9, -3.1, galv, R, 0.005);
  [0.5, 0.95].forEach(y => { BX(10.0, 11.4, G+y-0.02, G+y+0.02, -3.88, -3.84, galv, R, 0.003); BX(10.0, 11.4, G+y-0.02, G+y+0.02, -3.16, -3.12, galv, R, 0.003); });
  [10.35, 10.7, 11.05].forEach(x => CY(0.15, 0.75, galv, x, G+0.44, -3.5, 'y', 10));
  // traffic cones around the gate
  [[18.2,-5.6],[18.2,3.6],[16.8,-5.6],[16.8,3.6]].forEach(([x,z]) => { BX(x-0.18, x+0.18, G+0.03, G+0.06, z-0.18, z+0.18, dark, R, 0.005); CY(0.03, 0.55, hiVisO, x, G+0.33, z, 'y', 10, R, 0.13); CY(0.09, 0.08, white, x, G+0.38, z, 'y', 10); });
  // workers in hard hats and hi-vis vests
  function worker(x, z, yaw, vest, hat, pose){
    const w = group(x, G, z, R); w.rotation.y = yaw;
    [-0.11, 0.11].forEach((dz,i) => { const l = B(0.15, 0.82, 0.15, denim, (pose&&i)?0.06:0, 0.47, dz, w, 0.02); B(0.26, 0.1, 0.16, dark, 0.04+((pose&&i)?0.06:0), 0.05, dz, w, 0.02); });
    B(0.26, 0.6, 0.42, vest, 0, 1.18, 0, w, 0.04);
    B(0.27, 0.06, 0.43, lamp, 0, 1.1, 0, w, 0.005);
    [-0.27, 0.27].forEach(dz => { const a = B(0.12, 0.58, 0.12, vest, pose?0.12:0, 1.12, dz, w, 0.02); if(pose) a.rotation.z = 0.5; });
    B(0.1, 0.08, 0.1, skin, 0, 1.52, 0, w, 0.01);
    B(0.22, 0.24, 0.2, skin, 0, 1.68, 0, w, 0.04);
    CY(0.14, 0.12, hat, 0, 1.83, 0, 'y', 10, w, 0.15); CY(0.17, 0.02, hat, 0.03, 1.78, 0, 'y', 10, w);
  }
  worker(14.2, -8.6, -0.6, hiVis, white, 1); worker(10.8, 3.8, 2.2, hiVisO, yel, 0); worker(-6.6, 9.8, 0.8, hiVis, white, 1);
  worker(16.6, 9.0, -1.4, hiVis, white, 0); worker(-11.0, 4.0, 3.0, hiVisO, yel, 0); worker(1.8, 7.0, 1.2, hiVis, M(0x1f5ef0, {roughness:0.6}), 1);
  // tractor extras: deck plate, air tanks, battery box, marker lights
  BX(12.3, 13.3, 1.15, 1.22, -0.95, 0.95, steel, tk, 0.01);
  [-1,1].forEach(s => { CY(0.18, 0.9, galv, 12.0, 0.95, s*0.75, 'x', 10, tk); BX(15.7, 16.0, 0.85, 1.15, s*0.65, s*1.0, dark, tk, 0.01);
    [15.3, 14.4, 13.6].forEach(x => BX(x-0.05, x+0.05, 3.32, 3.38, s*1.15, s*1.22, amberM, tk, 0.004)); });
  for(let k=0;k<3;k++) BX(10.52+k*0.15, 10.6+k*0.15, 0.95, 1.45, 1.28, 1.34, steel, tk, 0.004);   // chain binders hanging off bunk

  // dust cyclone on a stand astride the ridge (tallest element, team bands)
  { const cx = -9.0, cz = SCZ, d = 0.65;
    [[-d,-d],[d,-d],[-d,d],[d,d]].forEach(([dx,dz]) => BX(cx+dx-0.06, cx+dx+0.06, RH-0.1, 10.0, cz+dz-0.06, cz+dz+0.06, steel, R, 0.01));
    BX(cx-0.85, cx+0.85, 9.95, 10.05, cz-0.85, cz+0.85, steel, R, 0.01);
    [[-d,-1],[d,-1]].forEach(([dx]) => { bar([cx+dx, RH+0.1, cz-d], [cx+dx, 9.9, cz+d], 0.04, 0.04, steel); });
    CY(0.18, 0.5, galv, cx, 9.85, cz, 'y', 10);
    CY(0.72, 1.0, galv, cx, 10.55, cz, 'y', 14, R, 0.2);
    CY(0.72, 1.3, galv, cx, 11.7, cz, 'y', 14);
    CY(0.76, 0.28, team, cx, 11.35, cz, 'y', 14); CY(0.76, 0.28, team, cx, 12.05, cz, 'y', 14);
    CY(0.3, 0.6, galv, cx, 12.6, cz, 'y', 10); CY(0.4, 0.06, galv, cx, 12.93, cz, 'y', 10);
    rod([cx+0.6, 11.9, cz+0.35], [cx+2.2, 11.9, cz+0.35], 0.22, galv, 10);
    rod([cx+2.2, 11.9, cz+0.35], [cx+2.2, RH-0.3, cz+0.35], 0.22, galv, 10);
    BX(cx+1.9, cx+2.5, RH-0.05, RH+0.25, cz+0.05, cz+0.65, trimM, R, 0.01);
    // access ladder from the roof
    [-0.2, 0.2].forEach(dz => BX(cx-0.92, cx-0.88, RH+0.1, 11.0, cz+dz-0.02, cz+dz+0.02, steel, R, 0.003));
    for(let y = RH+0.35; y < 10.9; y += 0.3) BX(cx-0.92, cx-0.88, y-0.015, y+0.015, cz-0.2, cz+0.2, steel, R, 0.003); }
  // gable louvers
  [[SX0-0.04, -1],[SX1+0.04, 1]].forEach(([x,s]) => {
    BX(Math.min(x, x+s*0.08), Math.max(x, x+s*0.08), 7.7, 8.4, SCZ-0.6, SCZ+0.6, trimM, R, 0.01);
    for(let k=0;k<4;k++) BX(Math.min(x, x+s*0.14), Math.max(x, x+s*0.14), 7.8+k*0.15, 7.85+k*0.15, SCZ-0.52, SCZ+0.52, trimL, R, 0.004);
  });
  // bark pile + short bark conveyor out of the side bay
  add(new THREE.LatheGeometry([[1.8,0],[1.5,0.4],[0.9,0.9],[0.3,1.2],[0,1.25]].map(([r,y]) => new THREE.Vector2(r,y)), 12), paint(0x4d3a2a), -12.4, G-0.02, -1.9);
  { const bg = group(-11.2, 3.2, -5.4, R); bg.rotation.x = 0.42;
    [-0.35, 0.35].forEach(dx => B(0.08, 0.25, 3.6, yel, dx, 0, 1.6, bg, 0.01)); B(0.62, 0.06, 3.6, dark, 0, 0.05, 1.6, bg, 0.005);
    CY(0.12, 0.7, steel, 0, 0, 3.4, 'x', 8, bg);
    [1.2, 2.6].forEach(zz => { const wz = -5.4 + zz*Math.cos(0.42), wy = 3.2 - zz*Math.sin(0.42) - 0.12; [-0.35, 0.35].forEach(dx => BX(-11.2+dx-0.05, -11.2+dx+0.05, G, wy, wz-0.05, wz+0.05, yelD, R, 0.005)); }); }
  // stop sign at the gate exit
  BX(19.9, 20.0, G, G+2.3, 4.85, 4.95, galv, R, 0.005);
  { const st = CY(0.38, 0.04, red, 20.0, G+2.35, 4.9, 'x', 8); st.rotation.x = PI/8; CY(0.3, 0.05, white, 20.0, G+2.35, 4.9, 'x', 8).rotation.x = PI/8; }
  // concrete wheel stops by the office parking
  [6.2, 8.8].forEach(z => BX(20.1, 20.35, G, G+0.15, z-0.9, z+0.9, concrete, R, 0.02));
  // lean-to lights
  [3.4, 9.8].forEach(x => { BX(x-0.25, x+0.25, LHf-0.55, LHf-0.35, LZf+0.6, LZf+1.0, trimM, R, 0.01); BX(x-0.2, x+0.2, LHf-0.6, LHf-0.55, LZf+0.65, LZf+0.95, lamp, R, 0.004); bar([x, LHf-0.35, LZf+0.8], [x, LHf+0.05, LZf+0.8], 0.04, 0.04, steel); });
  // trailer rear bumper + light bar
  BX(0.25, 0.4, 0.55, 0.7, TZ-1.1, TZ+1.1, steel, R, 0.01);
  [-0.7, 0.7].forEach(dz => BX(0.22, 0.26, 0.58, 0.68, TZ+dz-0.12, TZ+dz+0.12, red, R, 0.004));
  // more packs at the outfeed end, stacked by the forklift
  pack(18.8, G, -9.8, 3.7, 1.15, 0.75, PI/2, false); pack(18.8, G+0.85, -9.8, 3.1, 1.15, 0.65, PI/2, true);
  worker(-15.5, -3.6, 1.2, hiVisO, white, 1);

  // stickered air-drying stack (board layers separated by sticks)
  { const sx = -2.2, sz = -3.55, L = 3.6, W = 1.2;
    [-1.4, 0, 1.4].forEach(dx => BX(sx+dx-0.06, sx+dx+0.06, G, G+0.12, sz-W/2-0.05, sz+W/2+0.05, dunn, R, 0.01));
    for(let k=0;k<6;k++){
      const y = G + 0.12 + k*0.11;
      BX(sx-L/2, sx+L/2, y, y+0.07, sz-W/2, sz+W/2, k%2?lumber:paint(0xd2b47c), R, 0.008);
      if(k<5) [-1.5, -0.5, 0.5, 1.5].forEach(dx => BX(sx+dx-0.03, sx+dx+0.03, y+0.07, y+0.11, sz-W/2-0.02, sz+W/2+0.02, woodD, R, 0.004));
    }
    BX(sx-L/2-0.05, sx+L/2+0.05, G+0.74, G+0.78, sz-W/2-0.05, sz+W/2+0.05, roofM, R, 0.005); }
  [[13.0,-6.9],[13.0,-5.4],[4.5,-2.3],[0.3,-2.3]].forEach(([x,z]) => { CY(0.11, 1.1, yel, x, G+0.55, z, 'y', 10); CY(0.12, 0.08, dark, x, G+1.12, z, 'y', 10); });
}});
