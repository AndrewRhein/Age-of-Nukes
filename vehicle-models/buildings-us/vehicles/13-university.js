registerVehicle({ id:'university', name:'University', nation:'United States', role:'Researches technology', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const PI = Math.PI;

  // ---------------- materials ----------------
  const brick  = paint(0x93412d), brickD = paint(0x7b3324);
  const stone  = paint(0xe8e2d2), stoneD = paint(0xcbc3b0);
  const sash   = M(0xf4f2ec);
  const slate  = paint(0x50555c), slateD = paint(0x41454b);
  const grass  = paint(0x5a8239), grassD = paint(0x4b7030);
  const conc   = paint(0xcdc7b9), concD = paint(0xaaa498);
  const asph   = paint(0x34363a), lineW = M(0xe6e3d6), lineB = M(0x2f62b8);
  const glassH = M(0x22404f, {roughness:0.3});
  const glassW = M(0x4c7f99, {roughness:0.22, metalness:0.15});
  const glassD = M(0x1c2d38, {roughness:0.3});
  const alum   = paint(0xaab0b5), alumL = paint(0xc9cdd0), mull = M(0x3a3f44, {roughness:0.6});
  const panelM = paint(0xc0c3c1), membrane = paint(0xd6d6d0);
  const verd   = paint(0x6f9d89), gold = M(0xc9a646, {roughness:0.4, metalness:0.3});
  const black  = M(0x1f2123, {roughness:0.6}), iron = M(0x2a2d30, {roughness:0.55});
  const wood   = M(0x7a5434), trunkM = M(0x4c3828);
  const leaf   = [paint(0x3f6d2c), paint(0x4e7d33), paint(0x5a8a3c), paint(0x467530)];
  const hedgeM = paint(0x365f28), soil = paint(0x4a3a2b);
  const flowerR = M(0xc0392b), flowerY = M(0xe0b530), flowerW = M(0xf0ece0);
  const green  = paint(0x3f5e45);
  const lampM  = mats.lamp, red = mats.red, rubber = mats.rubber, steel = mats.steel, brass = mats.brass;

  // ---------------- helpers ----------------
  const B  = (w,h,d,mat,x,y,z,bev=0.03,par) => add(box(w,h,d,bev), mat, x,y,z,par);          // centred
  const BY = (w,h,d,mat,x,y0,z,bev=0.03,par) => add(box(w,h,d,bev), mat, x,y0+h/2,z,par);    // y0 = bottom
  const CY = (rt,rb,h,seg,mat,x,y0,z,par) => add(cyl(rt,rb,h,seg), mat, x,y0+h/2,z,par);    // y0 = bottom
  // box spanning x0..x1, y0..y1, z0..z1
  const BX = (x0,x1,y0,y1,z0,z1,mat,bev=0.03) => add(box(x1-x0,y1-y0,z1-z0,bev), mat, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  // prism with profile (z,y) extruded along X from x0 to x1
  function extrudeX(pts, x0, x1, mat, bev=0.03){
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
    const d = x1-x0, b = Math.min(bev, d*0.2);
    const g = new THREE.ExtrudeGeometry(s, {depth:d-2*b, bevelEnabled:b>0, bevelThickness:b, bevelSize:b, bevelSegments:1});
    g.translate(0,0,b); g.rotateY(PI/2);
    return add(g, mat, x0, 0, 0);
  }
  // a group on a wall: local x along the wall, local y up, local +z out of the wall
  function faceGroup(f, u, y=0){
    if(f.ax === 'x'){ const g = group(f.p, y, u); g.rotation.y = f.s > 0 ? PI/2 : -PI/2; return g; }
    const g = group(u, y, f.p); g.rotation.y = f.s > 0 ? 0 : PI; return g;
  }
  // box in a face group: out = distance of its back from the wall plane
  const LB = (g,w,h,d,mat,x,y,out,bev=0.02) => add(box(w,h,d,bev), mat, x, y, out + d/2, g);
  function slab(x0,z0,x1,z1,w,mat,y0=0.2,h=0.06){ // straight path strip between two plan points
    const dx = x1-x0, dz = z1-z0, L = Math.hypot(dx,dz);
    const m = add(box(L,h,w,0.01), mat, (x0+x1)/2, y0+h/2, (z0+z1)/2);
    m.rotation.y = Math.atan2(-dz, dx); return m;
  }

  // ---------------- lot ----------------
  const G = 0.2;  // top of lot slab
  B(44, G, 34, grass, 0, G/2, 0, 0.02);

  // ======================================================================
  // MAIN HALL: red brick Georgian revival, x -10..2 (front at x=2), z -16..6
  // ======================================================================
  const HX0 = -10, HX1 = 2, HZ0 = -16, HZ1 = 6, ZC = -5;
  const EAVE = 10.8, RIDGE = 14.4, RX0 = -10.45, RX1 = 2.45, XC = -4;
  const slopeK = (RIDGE-EAVE)/(RX1-XC);
  const FACES = {
    front:{ax:'x', s:1, p:HX1}, back:{ax:'x', s:-1, p:HX0},
    left:{ax:'z', s:-1, p:HZ0}, right:{ax:'z', s:1, p:HZ1},
  };
  BX(HX0, HX1, G, EAVE, HZ0, HZ1, brick, 0.04);                          // brick body
  BX(HX0-0.13, HX1+0.13, G, 1.4, HZ0-0.13, HZ1+0.13, stoneD, 0.04);      // raised stone base
  BX(HX0-0.18, HX1+0.18, 1.32, 1.5, HZ0-0.18, HZ1+0.18, stone, 0.03);    // water table
  BX(HX0-0.1, HX1+0.1, 5.0, 5.3, HZ0-0.1, HZ1+0.1, stone, 0.03);         // belt course
  // cornice all round
  BX(HX1-0.05, HX1+0.55, 10.45, EAVE, HZ0-0.55, HZ1+0.55, stone, 0.04);
  BX(HX0-0.55, HX0+0.05, 10.45, EAVE, HZ0-0.55, HZ1+0.55, stone, 0.04);
  BX(HX0-0.55, HX1+0.55, 10.45, EAVE, HZ0-0.55, HZ0+0.05, stone, 0.04);
  BX(HX0-0.55, HX1+0.55, 10.45, EAVE, HZ1-0.05, HZ1+0.55, stone, 0.04);
  // slate roof (gable along Z, parapet gables at both ends)
  extrude([[RX0,EAVE],[RX1,EAVE],[XC,RIDGE]], HZ1-HZ0-0.8, slate, (HZ0+HZ1)/2, undefined, 0.04);
  B(0.36, 0.22, HZ1-HZ0-0.8, slateD, XC, RIDGE-0.02, (HZ0+HZ1)/2, 0.03);   // ridge cap
  // parapet gables, coping, kneelers, chimneys, oculus windows
  for(const zc of [HZ0+0.25, HZ1-0.25]){
    extrude([[RX0-0.05,EAVE],[RX1+0.05,EAVE],[RX1+0.05,EAVE+0.55],[XC,RIDGE+0.55],[RX0-0.05,EAVE+0.55]], 0.5, brick, zc, undefined, 0.03);
    const L = Math.hypot(RX1-XC+0.05, RIDGE-EAVE), a = Math.atan2(RIDGE-EAVE, RX1-XC+0.05);
    const c1 = B(L+0.2, 0.16, 0.7, stone, (RX1+XC)/2, (EAVE+RIDGE)/2+0.6, zc, 0.03); c1.rotation.z = -a;
    const c2 = B(L+0.2, 0.16, 0.7, stone, (RX0+XC)/2, (EAVE+RIDGE)/2+0.6, zc, 0.03); c2.rotation.z = a;
    B(0.8, 0.5, 0.72, stone, RX1-0.2, EAVE+0.5, zc, 0.03);   // kneelers
    B(0.8, 0.5, 0.72, stone, RX0+0.2, EAVE+0.5, zc, 0.03);
    // end chimney
    const out = zc < ZC ? -1 : 1;
    BY(2.4, 2.8, 0.95, brick, XC, 13.6, zc + out*0.05, 0.04);
    BY(2.7, 0.22, 1.2, stone, XC, 16.4, zc + out*0.05, 0.03);
    for(const dx of [-0.6, 0, 0.6]) CY(0.16, 0.19, 0.5, 8, paint(0x9c5a3c), XC+dx, 16.62, zc+out*0.05);
    // oculus window in the gable
    const zf = out < 0 ? HZ0 : HZ1;
    const ring = add(new THREE.TorusGeometry(0.62, 0.11, 6, 16), stone, XC, 12.15, zf + out*0.06); ring.rotation.y = 0;
    const gl = add(cyl(0.55,0.55,0.06,16), glassH, XC, 12.15, zf + out*0.02); gl.rotation.x = PI/2;
    B(0.06, 1.1, 0.04, sash, XC, 12.15, zf + out*0.06, 0.01);
    B(1.1, 0.06, 0.04, sash, XC, 12.15, zf + out*0.06, 0.01);
  }

  // ---- windows ----
  function win(f, u, y0, h, w, rows=2){
    const g = faceGroup(f, u), yc = y0 + h/2;
    LB(g, w, h, 0.06, glassH, 0, yc, -0.03);
    LB(g, 0.16, h+0.04, 0.14, stone, -w/2-0.08, yc, -0.02);
    LB(g, 0.16, h+0.04, 0.14, stone,  w/2+0.08, yc, -0.02);
    LB(g, w+0.5, 0.24, 0.15, stone, 0, y0+h+0.12, -0.02);         // flat-arch lintel
    LB(g, 0.3, 0.32, 0.19, stone, 0, y0+h+0.14, -0.02);           // keystone
    LB(g, w+0.44, 0.12, 0.22, stone, 0, y0-0.06, -0.02);          // sill
    for(const k of [-1,1]) LB(g, 0.045, h, 0.04, sash, k*w/6, yc, 0.02, 0.01);   // muntins
    LB(g, w, 0.08, 0.05, sash, 0, yc, 0.02, 0.01);                 // meeting rail
    for(const k of [-1,1]) LB(g, w, 0.04, 0.04, sash, 0, yc + k*h/4, 0.02, 0.01);
    for(const k of [-1,1]){ LB(g, 0.07, h, 0.05, sash, k*(w/2-0.035), yc, 0.0, 0.01); LB(g, w, 0.07, 0.05, sash, 0, yc + k*(h/2-0.035), 0.0, 0.01); }
    if(y0 === F2[0]) LB(g, w+0.1, 0.3, 0.06, stone, 0, y0-0.3, -0.02);
    return g;
  }
  function basementWin(f, u){
    const g = faceGroup(f, u);
    LB(g, 0.9, 0.5, 0.06, glassD, 0, 0.8, 0.1);
    LB(g, 1.1, 0.08, 0.1, stone, 0, 0.5, 0.1);
  }
  const F1 = [2.0, 2.4], F2 = [5.8, 2.3], F3 = [8.55, 1.2], WW = 1.2;
  const bays = []; for(let k=-4;k<=4;k++) bays.push(ZC + k*2.3);
  // front: centre ground-floor bay is the main door
  bays.forEach((z,i) => {
    if(i !== 4) win(FACES.front, z, ...F1, WW);
    win(FACES.front, z, ...F2, WW);
    win(FACES.front, z, ...F3, WW, 1);
    if(i < 2 || i > 6) basementWin(FACES.front, z);
    if(i !== 4) win(FACES.back, z, ...F1, WW);
    win(FACES.back, z, ...F2, WW);
    win(FACES.back, z, ...F3, WW, 1);
    if(i !== 4) basementWin(FACES.back, z);
  });
  for(const x of [-7, -4, -1]){
    win(FACES.left, x, ...F1, WW); win(FACES.left, x, ...F2, WW); win(FACES.left, x, ...F3, WW, 1);
    basementWin(FACES.left, x);
  }
  for(const x of [-7.9, -0.4]){
    win(FACES.right, x, ...F1, WW); win(FACES.right, x, ...F2, WW); win(FACES.right, x, ...F3, WW, 1);
    basementWin(FACES.right, x);
  }
  // quoins at the four corners
  for(const [cx, cz, sx, sz] of [[HX1,HZ0,1,-1],[HX1,HZ1,1,1],[HX0,HZ0,-1,-1],[HX0,HZ1,-1,1]]){
    for(let k=0;k<15;k++){
      const a = k%2 ? 0.45 : 0.8, b = k%2 ? 0.8 : 0.45, y = 1.6 + k*0.56 + 0.22;
      B(a, 0.44, b, stone, cx - sx*a/2 + sx*0.06, y, cz - sz*b/2 + sz*0.06, 0.02);
    }
  }
  // team-colour frieze band (segmented) + dentils under the cornice
  const teamSeg = (f, u, len) => { const g = faceGroup(f, u); LB(g, len, 0.3, 0.06, team, 0, 10.1, 0, 0.01); };
  bays.forEach((z,i) => {
    teamSeg(FACES.back, z, 1.9);
    if(i < 2 || i > 6) teamSeg(FACES.front, z, 1.9);
  });
  for(const x of [-7, -4, -1]) teamSeg(FACES.left, x, 2.5);
  for(const x of [-7.9, -0.4, -4.1]) teamSeg(FACES.right, x, x === -4.1 ? 2.2 : 2.5);
  for(let z = HZ0-0.2; z <= HZ1+0.2; z += 0.46){
    BY(0.16, 0.14, 0.2, stone, HX0-0.08, 10.31, z, 0.01);
    if(z < -11.75 || z > 1.75) BY(0.16, 0.14, 0.2, stone, HX1+0.08, 10.31, z, 0.01);
  }
  for(let x = HX0+0.2; x <= HX1-0.2; x += 0.46){
    BY(0.2, 0.14, 0.16, stone, x, 10.31, HZ0-0.08, 0.01);
    BY(0.2, 0.14, 0.16, stone, x, 10.31, HZ1+0.08, 0.01);
  }

  // ---- dormers ----
  function dormer(s, z){
    const mx = x => s > 0 ? x : 2*XC - x;
    const xf = mx(0.9), xb = mx(-2.7), xbb = mx(-1.8);
    const w = 1.6;
    BX(Math.min(xf,xbb), Math.max(xf,xbb), 11.2, 12.9, z-w/2, z+w/2, slateD, 0.03);
    extrudeX([[z-w/2-0.1,12.85],[z+w/2+0.1,12.85],[z,13.65]], Math.min(xf,xb), Math.max(xf,xb), slate, 0.03);
    extrudeX([[z-w/2-0.16,12.8],[z+w/2+0.16,12.8],[z,13.72]], s>0 ? xf-0.02 : xf-0.12, s>0 ? xf+0.12 : xf+0.02, stone, 0.02);
    BX(s>0?xf-0.02:xf-0.05, s>0?xf+0.05:xf+0.02, 11.55, 12.82, z-w/2-0.05, z+w/2+0.05, stone, 0.02);
    BX(s>0?xf+0.03:xf-0.08, s>0?xf+0.08:xf-0.03, 11.75, 12.65, z-0.5, z+0.5, glassH, 0.01);
    BX(s>0?xf+0.05:xf-0.1, s>0?xf+0.1:xf-0.05, 11.75, 12.65, z-0.025, z+0.025, sash, 0.005);
    BX(s>0?xf+0.05:xf-0.1, s>0?xf+0.1:xf-0.05, 12.17, 12.23, z-0.5, z+0.5, sash, 0.005);
  }
  for(const z of [-14.2, 4.0]) dormer(1, z);
  for(const z of [-14.2, -10.6, 0.6, 4.2]) dormer(-1, z);

  // gutters + downpipes at the corners
  for(const x of [HX1+0.45, HX0-0.45]) BX(x-0.12, x+0.12, 10.62, 10.82, HZ0-0.4, HZ1+0.4, alum, 0.02);
  for(const [x, z] of [[HX1+0.12, HZ0+1.0],[HX1+0.12, HZ1-1.0],[HX0-0.12, HZ0+1.0],[HX0-0.12, HZ1-1.0]]){
    CY(0.08, 0.08, 10.3, 8, alum, x, G, z);
    for(const y of [3, 6.5, 9.5]) BY(0.2, 0.08, 0.2, alum, x - Math.sign(x+4)*0.04, y, z, 0.01);
  }

  // ---- portico ----
  const PZ0 = -11.6, PZ1 = 1.6, PX = 6.9;
  BX(HX1, PX, G, 1.4, PZ0, PZ1, stoneD, 0.04);                         // podium
  BX(HX1, PX+0.05, 1.32, 1.45, PZ0-0.05, PZ1+0.05, stone, 0.02);
  for(let k=1;k<=3;k++) BX(PX, PX+0.42*k, G, 1.4-0.3*k, PZ0+0.2, PZ1-0.2, stone, 0.02); // steps
  for(const z of [PZ0-0.1, PZ1+0.1]){                                  // cheek walls + lanterns
    BX(PX-0.2, PX+1.75, G, 1.65, z-0.4, z+0.4, stoneD, 0.03);
    BX(PX-0.25, PX+1.8, 1.65, 1.8, z-0.45, z+0.45, stone, 0.02);
    CY(0.12, 0.16, 0.25, 8, iron, PX+1.3, 1.8, z);
    CY(0.05, 0.05, 0.7, 6, iron, PX+1.3, 2.05, z);
    CY(0.2, 0.15, 0.5, 6, lampM, PX+1.3, 2.75, z);
    CY(0.05, 0.26, 0.22, 6, iron, PX+1.3, 3.25, z);
  }
  // handrails down the steps
  for(const z of [-6.0, -4.0]){
    for(const [x, y] of [[PX-0.1, 1.4],[PX+1.6, G]]) CY(0.035, 0.035, 0.95, 6, iron, x, y, z);
    const L = Math.hypot(1.7, 1.2), r = add(cyl(0.04,0.04,L+0.2,6), iron, PX+0.75, 1.4+0.95-0.6, z);
    r.rotation.z = PI/2 - Math.atan2(1.2, 1.7);
  }
  // six columns
  const colZ = [-10.9, -8.6, -6.2, -3.8, -1.4, 0.9], colX = 6.05;
  for(const z of colZ){
    BY(1.0, 0.3, 1.0, stone, colX, 1.45, z, 0.03);
    const bt = add(new THREE.TorusGeometry(0.42, 0.09, 6, 14), stone, colX, 1.82, z); bt.rotation.x = PI/2;
    CY(0.33, 0.4, 7.8, 16, sash, colX, 1.75, z);
    const nk = add(new THREE.TorusGeometry(0.34, 0.06, 6, 14), stone, colX, 9.45, z); nk.rotation.x = PI/2;
    CY(0.52, 0.36, 0.28, 16, stone, colX, 9.52, z);
    BY(1.0, 0.2, 1.0, stone, colX, 9.8, z, 0.02);
    // ionic-ish volutes
    for(const dz of [-0.42, 0.42]){ const v = add(cyl(0.14,0.14,0.9,10), stone, colX, 9.62, z+dz); v.rotation.z = PI/2; }
  }
  // entablature with team frieze
  BX(HX1-0.1, 6.55, 10.0, 10.4, PZ0+0.2, PZ1-0.2, stone, 0.03);
  BX(HX1-0.1, 6.45, 10.4, 10.8, PZ0+0.3, PZ1-0.3, stone, 0.03);
  BX(HX1-0.1, 6.75, 10.8, 11.1, PZ0, PZ1, stone, 0.03);
  for(let k=0;k<5;k++){ const z = PZ0+0.3 + (k+0.5)*(PZ1-PZ0-0.6)/5; BX(6.44, 6.5, 10.45, 10.75, z-1.1, z+1.1, team, 0.01); }
  for(const z of [PZ0+0.27, PZ1-0.27]) BX(HX1+0.6, 6.2, 10.45, 10.75, z-0.03, z+0.03, team, 0.01);
  for(let z = PZ0+0.25; z <= PZ1-0.25; z += 0.46) BY(0.16, 0.14, 0.2, stone, 6.5, 10.66, z, 0.01);
  // pediment
  const PT = 13.2;
  extrudeX([[PZ0,11.1],[PZ1,11.1],[ZC,PT]], -1.8, 6.35, slate, 0.03);
  extrudeX([[PZ0+0.5,11.12],[PZ1-0.5,11.12],[ZC,PT-0.25]], 6.3, 6.5, stone, 0.02);
  {
    const L = Math.hypot(ZC-PZ0, PT-11.1)+0.35, a = Math.atan2(PT-11.1, ZC-PZ0);
    const r1 = B(0.6, 0.3, L, stone, 6.48, (11.1+PT)/2+0.12, (PZ0+ZC)/2, 0.03); r1.rotation.x = -a;
    const r2 = B(0.6, 0.3, L, stone, 6.48, (11.1+PT)/2+0.12, (PZ1+ZC)/2, 0.03); r2.rotation.x = a;
    const ocu = add(new THREE.TorusGeometry(0.42, 0.08, 6, 14), stone, 6.52, 11.95, ZC); ocu.rotation.y = PI/2;
    const ocg = add(cyl(0.38,0.38,0.05,14), team, 6.5, 11.95, ZC); ocg.rotation.z = PI/2;
  }
  // main door with fanlight, surround and team-colour leaves
  {
    const g = faceGroup(FACES.front, ZC);
    LB(g, 2.2, 2.6, 0.06, glassD, 0, 1.4+1.3, -0.03);
    for(const k of [-1,1]){
      LB(g, 1.02, 2.5, 0.06, team, k*0.53, 1.4+1.25, 0.0);
      LB(g, 0.7, 0.9, 0.03, team, k*0.53, 2.2, 0.05, 0.01);
      LB(g, 0.7, 0.9, 0.03, team, k*0.53, 3.3, 0.05, 0.01);
      LB(g, 0.06, 0.25, 0.06, brass, k*0.12, 2.75, 0.06, 0.01);
      LB(g, 0.38, 3.7, 0.24, stone, k*1.32, 1.4+1.85, -0.02);   // pilasters
      LB(g, 0.5, 0.3, 0.3, stone, k*1.32, 1.55, -0.02);
    }
    const fan = add(new THREE.CylinderGeometry(1.1,1.1,0.06,16,1,false,-PI/2,PI), glassH, 0, 4.0, 0.0, g); fan.rotation.x = -PI/2;
    const arch = add(new THREE.TorusGeometry(1.18, 0.14, 6, 16, PI), stone, 0, 4.0, 0.06, g);
    for(const a of [-0.6, 0, 0.6]){ const sp = LB(g, 0.04, 1.05, 0.03, sash, 0, 4.0, 0.03, 0.005); sp.position.y = 4.0 + 0.52*Math.cos(a); sp.position.x = 0.52*Math.sin(a); sp.rotation.z = -a; }
    LB(g, 2.4, 0.14, 0.14, stone, 0, 4.0, -0.02);
    LB(g, 0.34, 0.4, 0.22, stone, 0, 5.12, -0.02);   // keystone into belt course
    // hanging lantern under the portico ceiling
    CY(0.03, 0.03, 1.3, 6, iron, 4.2, 8.7, ZC);
    CY(0.22, 0.18, 0.6, 6, lampM, 4.2, 8.1, ZC);
    CY(0.05, 0.28, 0.2, 6, iron, 4.2, 8.7, ZC);
  }
  // rear door, stoop and steps
  {
    const g = faceGroup(FACES.back, ZC);
    LB(g, 1.9, 2.5, 0.06, glassD, 0, 1.4+1.25, -0.03);
    LB(g, 1.7, 2.4, 0.06, team, 0, 1.4+1.2, 0.0);
    for(const k of [-1,1]) LB(g, 0.3, 3.0, 0.2, stone, k*1.1, 1.4+1.5, -0.02);
    LB(g, 2.6, 0.35, 0.3, stone, 0, 4.55, -0.02);
    LB(g, 3.0, 0.15, 1.2, steel, 0, 4.25, 0.0);      // small canopy
    for(const k of [-1,1]){ const b = LB(g, 0.05, 0.05, 1.2, steel, k*1.3, 4.5, 0.0, 0.005); b.rotation.x = -0.5; b.position.y = 4.55; }
    BX(-11.6, HX0, G, 1.4, -6.6, -3.4, stoneD, 0.03);
    for(let k=1;k<=3;k++) BX(-11.6-0.32*k, -11.6, G, 1.4-0.33*k, -6.4, -3.6, stone, 0.02);
    for(const z of [-6.5, -3.5]){ CY(0.03,0.03,1.0,6,iron,-11.55,1.4,z); CY(0.03,0.03,1.0,6,iron,-10.15,1.4,z); BX(-11.6,-10.1,2.36,2.44,z-0.03,z+0.03,iron,0.01); }
  }

  // ---- clock tower ----
  const TX = XC, TZ = ZC, TW = 4.2;
  BY(TW, 17.0-12.8, TW, brick, TX, 12.8, TZ, 0.04);
  for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    for(let k=0;k<4;k++){
      const a = k%2 ? 0.4 : 0.7, b = k%2 ? 0.7 : 0.4;
      B(a, 0.4, b, stone, TX + sx*(TW/2 - a/2 + 0.05), 14.25 + k*0.48, TZ + sz*(TW/2 - b/2 + 0.05), 0.02);
    }
  }
  B(TW+0.16, 0.36, TW+0.16, team, TX, 16.28, TZ, 0.02);        // team band around the tower
  B(TW+0.3, 0.4, TW+0.3, stone, TX, 16.75, TZ, 0.03);
  const tFaces = [{ax:'x',s:1,p:TX+TW/2},{ax:'x',s:-1,p:TX-TW/2},{ax:'z',s:1,p:TZ+TW/2},{ax:'z',s:-1,p:TZ-TW/2}];
  for(const f of tFaces){
    const u = f.ax === 'x' ? TZ : TX, g = faceGroup(f, u);
    LB(g, 1.0, 1.3, 0.06, glassD, 0, 15.3, -0.03);
    for(const k of [-1,1]) LB(g, 0.16, 1.35, 0.14, stone, k*0.58, 15.3, -0.02);
    const ar = add(new THREE.TorusGeometry(0.58, 0.09, 5, 12, PI), stone, 0, 15.95, 0.05, g);
    const ag = add(new THREE.CylinderGeometry(0.5,0.5,0.05,12,1,false,-PI/2,PI), glassD, 0, 15.95, 0.0, g); ag.rotation.x = -PI/2;
    LB(g, 1.3, 0.12, 0.2, stone, 0, 14.6, -0.02);
    for(let k=0;k<4;k++){ const s = LB(g, 0.98, 0.06, 0.12, stoneD, 0, 14.85 + k*0.3, 0.0, 0.005); s.rotation.x = 0.5; }
  }
  // clock stage
  const CS = 3.8;
  BY(CS, 3.0, CS, stone, TX, 17.0, TZ, 0.04);
  for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]) BY(0.45, 3.0, 0.45, stoneD, TX+sx*(CS/2-0.12), 17.0, TZ+sz*(CS/2-0.12), 0.02);
  for(const th of [PI/2, -PI/2, 0, PI]){
    const g = group(TX + Math.sin(th)*CS/2, 18.5, TZ + Math.cos(th)*CS/2); g.rotation.y = th;
    const d = add(cyl(1.15,1.15,0.08,24), sash, 0, 0, 0.04, g); d.rotation.x = PI/2;
    const rim = add(new THREE.TorusGeometry(1.15, 0.08, 6, 24), black, 0, 0, 0.06, g);
    for(let h=0; h<12; h++){
      const a = h/12*PI*2, t = add(box(0.07, h%3 ? 0.16 : 0.26, 0.03, 0.005), black, Math.sin(a)*0.92, Math.cos(a)*0.92, 0.09, g);
      t.rotation.z = -a;
    }
    const hh = add(box(0.09, 0.55, 0.03, 0.005), black, 0, 0, 0.11, g); hh.rotation.z = -1.0; hh.position.set(Math.sin(1.0)*0.25, Math.cos(1.0)*0.25, 0.11);
    const mh = add(box(0.06, 0.85, 0.03, 0.005), black, 0, 0, 0.13, g); mh.rotation.z = 0.35; mh.position.set(-Math.sin(0.35)*0.4, Math.cos(0.35)*0.4, 0.13);
    const hub = add(cyl(0.08,0.08,0.06,8), gold, 0, 0, 0.14, g); hub.rotation.x = PI/2;
  }
  BY(CS+0.8, 0.38, CS+0.8, stone, TX, 20.0, TZ, 0.04);
  for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    BY(0.4, 0.35, 0.4, stone, TX+sx*(CS/2+0.2), 20.38, TZ+sz*(CS/2+0.2), 0.02);
    add(new THREE.SphereGeometry(0.2, 8, 6), stone, TX+sx*(CS/2+0.2), 20.9, TZ+sz*(CS/2+0.2));
  }
  // belfry cupola
  CY(1.95, 2.05, 0.3, 8, stone, TX, 20.38, TZ);
  for(let k=0;k<8;k++){ const a = (k+0.5)/8*PI*2; CY(0.12, 0.14, 1.75, 8, sash, TX+Math.sin(a)*1.62, 20.68, TZ+Math.cos(a)*1.62); }
  CY(1.5, 1.55, 0.12, 8, slateD, TX, 20.66, TZ);
  CY(0.04, 0.04, 0.6, 6, iron, TX, 21.8, TZ);
  add(new THREE.LatheGeometry([[0,0],[0.62,0],[0.56,0.12],[0.36,0.45],[0.3,0.7],[0.18,0.8],[0,0.82]].map(p => new THREE.Vector2(p[0],p[1])), 12), brass, TX, 21.05, TZ);
  CY(2.0, 1.95, 0.36, 8, stone, TX, 22.42, TZ);
  { const d = add(new THREE.SphereGeometry(1.55, 16, 8, 0, PI*2, 0, PI/2), verd, TX, 22.78, TZ); d.scale.y = 0.78; }
  CY(0.16, 0.24, 0.4, 8, verd, TX, 23.85, TZ);
  add(new THREE.SphereGeometry(0.17, 8, 6), gold, TX, 24.38, TZ);
  CY(0.0, 0.05, 0.6, 6, gold, TX, 24.5, TZ);

  // foundation hedges and shrubs
  for(const [z0, z1] of [[HZ0+0.2, PZ0-0.3],[PZ1+0.3, HZ1-0.2]]) BX(HX1+0.25, HX1+1.15, G, 1.05, z0, z1, hedgeM, 0.15);
  for(const [x0, x1, z0, z1] of [[HX0-0.95, HX0-0.2, HZ0+0.6, -7.4],[HX0-0.95, HX0-0.2, -2.6, HZ1-0.6]]) BX(x0, x1, G, 0.95, z0, z1, hedgeM, 0.15);

  // ======================================================================
  // SCIENCE WING: glass and metal, x -20.6..-2.3, z 8.4..16
  // ======================================================================
  const WX0 = -17.0, WX1 = -2.3, WZ0 = 8.5, WZ1 = 16.0, WH = 12.6;
  BX(WX0, WX1, G, WH, WZ0, WZ1, glassW, 0.03);                          // curtain wall volume
  for(const y of [G, 4.2, 8.4]) BX(WX0, WX1+0.15, y, y+0.5, WZ0-0.15, WZ1+0.15, alum, 0.03);   // floor bands
  // parapet (four walls) and roof membrane
  BX(WX0, WX1+0.15, 12.3, 13.3, WZ0-0.15, WZ0+0.15, alum, 0.03);
  BX(WX0, WX1+0.15, 12.3, 13.3, WZ1-0.15, WZ1+0.15, alum, 0.03);
  BX(WX1-0.15, WX1+0.15, 12.3, 13.3, WZ0-0.15, WZ1+0.15, alum, 0.03);
  BX(WX0+0.05, WX1-0.1, WH-0.05, WH+0.05, WZ0+0.1, WZ1-0.1, membrane, 0.01);
  for(const z of [WZ0-0.17, WZ1+0.17]) for(let k=0;k<5;k++){ const x = WX0+0.5 + (k+0.5)*(WX1-WX0-0.8)/5; BX(x-1.25, x+1.25, 12.6, 12.95, z-0.02, z+0.02, team, 0.01); }
  // vertical mullions
  for(let x = WX0+1.2; x < WX1-0.3; x += 1.225){
    BX(x-0.05, x+0.05, G+0.5, 12.3, WZ1, WZ1+0.18, mull, 0.01);
    BX(x-0.05, x+0.05, G+0.5, 12.3, WZ0-0.18, WZ0, mull, 0.01);
  }
  for(let z = WZ0+0.9; z < WZ1-0.3; z += 1.2) BX(WX1, WX1+0.45, G+0.5, 12.3, z-0.05, z+0.05, mull, 0.01);
  // horizontal transoms
  for(const y of [2.7, 6.9, 11.1]){
    BX(WX0+0.1, WX1, y, y+0.08, WZ1, WZ1+0.1, mull, 0.01);
    BX(WX0+0.1, WX1, y, y+0.08, WZ0-0.1, WZ0, mull, 0.01);
    BX(WX1, WX1+0.12, y, y+0.08, WZ0, WZ1, mull, 0.01);
  }
  // sun-shade blades on the long glass side with outriggers
  for(const y of [3.85, 8.05, 12.0]){
    BX(WX0+0.2, WX1-0.3, y, y+0.07, WZ1+0.2, WZ1+0.85, alumL, 0.01);
    for(let x = WX0+1.2; x < WX1-0.3; x += 2.45){ const o = BX(x-0.04, x+0.04, y-0.25, y+0.02, WZ1+0.15, WZ1+0.8, mull, 0.01); }
  }
  // metal-panel stair tower at the west end
  const SX0 = -20.6;
  BX(SX0, WX0, G, 14.4, WZ0-0.3, WZ1+0.2, panelM, 0.04);
  BX(SX0-0.05, WX0+0.05, 14.4, 14.7, WZ0-0.35, WZ1+0.25, alum, 0.03);
  for(let y = 1.6; y < 14.2; y += 1.4){
    BX(SX0-0.03, SX0+0.02, y, y+0.05, WZ0-0.3, WZ1+0.2, mull, 0.005);
    BX(SX0, WX0, y, y+0.05, WZ1+0.2, WZ1+0.24, mull, 0.005);
  }
  BX(-19.4, -18.2, 1.0, 13.8, WZ1+0.2, WZ1+0.28, glassW, 0.01);    // tall slot window
  BX(-19.55, -18.05, 0.85, 1.0, WZ1+0.2, WZ1+0.34, alum, 0.01);
  for(let k=0;k<8;k++) BX(-19.5, -18.1, 2.4+k*1.4, 2.46+k*1.4, WZ1+0.24, WZ1+0.32, mull, 0.005);
  BX(SX0-0.02, SX0+0.02, 0.2, 2.6, 12.0, 13.2, team, 0.01);         // service door
  BX(SX0-0.4, SX0, 2.7, 2.85, 11.8, 13.4, alum, 0.01);
  // front entrance vestibule and canopy
  BX(WX1, -0.95, G, 3.5, 10.7, 13.9, glassW, 0.02);
  BX(WX1, -0.85, 3.5, 3.8, 10.6, 14.0, alum, 0.02);
  for(const z of [10.72, 12.3, 13.88]) BX(-1.0, -0.88, G, 3.5, z-0.06, z+0.06, mull, 0.01);
  for(const z of [11.5, 13.1]) BX(-0.95, -0.9, G, 2.6, z-0.55, z+0.55, glassD, 0.01);
  BX(WX1, 0.7, 3.8, 4.1, 9.9, 14.7, alum, 0.03);
  BX(0.68, 0.74, 3.82, 4.08, 10.2, 14.4, team, 0.01);
  for(const z of [10.1, 14.5]) CY(0.08, 0.08, 3.6, 8, mull, 0.45, G, z);
  // rooftop mechanical penthouse with louvres
  BX(-14.5, -9.0, WH, 15.6, 9.6, 14.6, panelM, 0.04);
  BX(-14.6, -8.9, 15.6, 15.8, 9.5, 14.7, alum, 0.03);
  for(let k=0;k<6;k++){
    BX(-13.8, -9.7, 13.3+k*0.32, 13.38+k*0.32, 14.6, 14.72, mull, 0.005);
    BX(-9.0, -8.88, 13.3+k*0.32, 13.38+k*0.32, 10.4, 13.8, mull, 0.005);
  }
  BX(-13.9, -9.6, 13.15, 15.25, 14.58, 14.62, alum, 0.005);
  BX(-9.02, -8.98, 13.15, 15.25, 10.3, 13.9, alum, 0.005);
  // lab exhaust fans and stacks
  BX(-7.6, -3.4, WH, 13.5, 10.6, 13.8, alum, 0.04);
  BX(-9.0, -7.6, 13.0, 13.8, 11.8, 12.6, alum, 0.02);
  for(const x of [-6.7, -5.5, -4.3]){
    CY(0.55, 0.6, 1.1, 12, alumL, x, 13.5, 12.2);
    CY(0.3, 0.42, 3.6, 12, alum, x, 14.6, 12.2);
    CY(0.36, 0.33, 0.35, 12, mull, x, 18.1, 12.2);
    BY(0.5, 0.45, 0.5, mull, x, 13.9, 12.2+0.75);
  }
  // rooftop HVAC units
  for(const z of [9.4, 13.2]){
    BX(-16.6, -14.9, WH, 13.9, z, z+2.0, alumL, 0.04);
    for(const dz of [0.5, 1.5]){ CY(0.36, 0.36, 0.08, 12, mull, -15.75, 13.9, z+dz); CY(0.06, 0.06, 0.1, 6, steel, -15.75, 13.98, z+dz); }
  }
  // roof hatch and vents
  BX(-8.3, -7.6, WH, 13.1, 14.6, 15.4, alumL, 0.03);
  for(const [x, z] of [[-3.5, 9.4],[-3.5, 15.0],[-11.5, 15.3],[-12.5, 9.2]]){ CY(0.12, 0.12, 0.5, 8, steel, x, WH, z); CY(0.2, 0.2, 0.12, 8, steel, x, WH+0.5, z); }

  // glass link between the hall and the wing
  BX(-6.2, -2.4, G, 8.4, HZ1, WZ0, glassW, 0.02);
  BX(-6.35, -2.25, 8.4, 8.85, HZ1, WZ0, alum, 0.03);
  BX(-6.3, -2.3, 4.2, 4.6, HZ1, WZ0, alum, 0.02);
  for(const z of [HZ1+0.15, 7.25, WZ0-0.15]){ BX(-2.4, -2.3, G, 8.4, z-0.05, z+0.05, mull, 0.01); BX(-6.3, -6.2, G, 8.4, z-0.05, z+0.05, mull, 0.01); }

  // ======================================================================
  // QUAD: paths, plaza, flagpole, trees, benches, lamps, bikes, sign
  // ======================================================================
  BX(19.8, 21.4, G, G+0.07, -17, 17, conc, 0.01);           // public sidewalk
  BX(21.4, 22.0, G, 0.38, -17, 17, concD, 0.02);             // kerb
  BX(8.25, 19.8, G, G+0.06, -6.5, -3.5, conc, 0.01);         // main axis walk
  BX(8.4, 10.4, G, G+0.06, -16.9, 16.9, conc, 0.01);         // college walk along the front
  BX(-0.95, 8.4, G, G+0.06, 11.4, 13.2, conc, 0.01);         // walk to the science wing
  BX(10.4, 19.8, G, G+0.06, 11.4, 13.0, conc, 0.01);
  BX(-12.9, HX0, G, G+0.06, HZ0-0.9, HZ1-0.5, conc, 0.01);   // rear walk
  BX(-12.9, 8.4, G, G+0.06, -16.95, -16.15, conc, 0.01);     // side walk
  const PCX = 14.4, PCZ = -5;
  CY(3.2, 3.2, 0.09, 28, concD, PCX, G, PCZ);                 // plaza
  for(const [ex, ez] of [[9.4, 6.4],[9.4,-16.4],[20.6,6.4],[20.6,-16.4]]) slab(PCX, PCZ, ex, ez, 1.8, conc);
  // planter and flagpole with team banner
  CY(1.6, 1.65, 0.45, 16, stone, PCX, G+0.08, PCZ);
  CY(1.45, 1.45, 0.42, 16, soil, PCX, G+0.13, PCZ);
  for(let k=0;k<10;k++){ const a = k/10*PI*2; add(new THREE.IcosahedronGeometry(0.22, 0), [flowerR, flowerY, flowerW][k%3], PCX+Math.sin(a)*1.05, G+0.62, PCZ+Math.cos(a)*1.05); }
  CY(0.35, 0.45, 0.5, 8, stone, PCX, G+0.5, PCZ);
  CY(0.05, 0.09, 11.5, 8, alumL, PCX, G+0.95, PCZ);
  add(new THREE.SphereGeometry(0.13, 8, 6), gold, PCX, 12.75, PCZ);
  BX(PCX-0.015, PCX+0.015, 10.6, 12.0, PCZ+0.06, PCZ+2.3, team, 0.005);
  // trees
  function tree(x, z, s=1, v=0){
    CY(0.17*s, 0.26*s, 3.2*s, 7, trunkM, x, G, z);
    const L = leaf[v%4], L2 = leaf[(v+1)%4];
    add(new THREE.IcosahedronGeometry(2.0*s, 0), L, x, G+4.6*s, z);
    add(new THREE.IcosahedronGeometry(1.45*s, 0), L2, x+0.9*s, G+4.0*s, z+0.6*s);
    add(new THREE.IcosahedronGeometry(1.35*s, 0), L, x-0.8*s, G+4.2*s, z-0.7*s);
    add(new THREE.IcosahedronGeometry(1.2*s, 0), L2, x+0.1*s, G+5.9*s, z-0.2*s);
    const br = add(cyl(0.06*s, 0.09*s, 1.4*s, 5), trunkM, x+0.35*s, G+3.0*s, z+0.2*s); br.rotation.z = -0.6;
  }
  [[14.9,3.5,1,0],[13.0,9.0,0.9,1],[17.2,9.4,0.95,2],[12.6,14.6,1,3],[17.6,14.6,0.95,0],[14.9,-13.2,1.05,1],
   [18.2,-9.6,0.85,2],[5.0,14.5,1,3],[4.6,9.0,0.9,0],[5.4,-14.4,1,1],[-11.8,6.6,0.75,2]].forEach(t => tree(...t));
  // benches
  function bench(x, z, rot){
    const g = group(x, G, z); g.rotation.y = rot;
    for(const dz of [-0.12, 0.1]) add(box(1.8, 0.05, 0.18, 0.01), wood, 0, 0.47, dz, g);
    for(const y of [0.65, 0.82]) { const b = add(box(1.8, 0.12, 0.04, 0.01), wood, 0, y, -0.26, g); b.rotation.x = -0.15; }
    for(const dx of [-0.75, 0.75]){ add(box(0.06, 0.45, 0.5, 0.01), iron, dx, 0.23, -0.02, g); add(box(0.06, 0.48, 0.06, 0.01), iron, dx, 0.68, -0.26, g); }
  }
  [[10.95,-9.0,-PI/2],[10.95,-1.5,-PI/2],[10.95,7.8,-PI/2],[15.2,13.6,PI],[3.0,10.85,0],[11.3,-15.6,-PI/2]].forEach(b => bench(...b));
  for(const a of [0.536, -0.536, 2.57, -2.57]) bench(PCX + 3.7*Math.cos(a), PCZ + 3.7*Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a)));
  // trash cans
  for(const [x, z] of [[14.6,-7.3],[14.6,-2.7],[10.85,-10.3],[10.85,-0.5],[1.6,10.8]]){ CY(0.28, 0.25, 0.85, 10, green, x, G, z); CY(0.31, 0.31, 0.1, 10, iron, x, G+0.85, z); }
  // campus lamp posts
  function lamp(x, z){
    CY(0.18, 0.24, 0.5, 8, black, x, G, z);
    CY(0.06, 0.08, 3.4, 8, black, x, G+0.5, z);
    CY(0.12, 0.1, 0.18, 8, black, x, G+3.9, z);
    CY(0.22, 0.14, 0.55, 8, lampM, x, G+4.08, z);
    CY(0.04, 0.3, 0.25, 8, black, x, G+4.63, z);
    const g = group(x, G, z); g.rotation.y = PI/2;
    add(box(0.62, 0.05, 0.05, 0.005), black, 0.3, 3.3, 0, g);
    add(box(0.62, 0.05, 0.05, 0.005), black, 0.3, 2.1, 0, g);
    add(box(0.48, 1.12, 0.03, 0.005), team, 0.36, 2.7, 0, g);
  }
  [[11.0,-7.0],[18.0,-7.0],[11.0,-3.0],[17.6,-3.0],[8.1,-12.8],[8.1,3.0],[6.6,13.7],[15.2,11.1],[14.4,-9.6],[19.5,8.5],[21.0,-15.5],[21.0,-9.0],[21.0,3.5],[21.0,10.0],[21.0,16.5]]
    .forEach(l => lamp(...l));
  // bollards at the street end of the main walk
  for(let z = -6.6; z <= -3.4; z += 0.8){ CY(0.11, 0.12, 0.85, 8, black, 19.55, G, z); CY(0.13, 0.13, 0.08, 8, black, 19.55, G+0.85, z); }
  // bike racks with bikes
  function bikeRack(x0, z0, n, bikes){
    BX(x0-0.9, x0+0.9, G, G+0.08, z0-0.3, z0+0.35+n*0.9, conc, 0.01);
    for(let k=0;k<n;k++){
      const z = z0 + 0.4 + k*0.9;
      const hoop = add(new THREE.TorusGeometry(0.32, 0.03, 5, 10, PI), steel, x0, G+0.62, z); hoop.rotation.y = 0;
      for(const dx of [-0.32, 0.32]) CY(0.03, 0.03, 0.55, 6, steel, x0+dx, G+0.08, z);
    }
    for(const [k, col] of bikes){
      const z = z0 + 0.4 + k*0.9 + 0.08;
      const bc = M(col);
      for(const dx of [-0.52, 0.52]) add(new THREE.TorusGeometry(0.31, 0.035, 5, 12), rubber, x0+dx, G+0.08+0.34, z);
      const f1 = add(box(0.9, 0.05, 0.05, 0.005), bc, x0, G+0.72, z); f1.rotation.z = 0.1;
      const f2 = add(box(0.62, 0.05, 0.05, 0.005), bc, x0-0.16, G+0.55, z); f2.rotation.z = -0.9;
      const f3 = add(box(0.55, 0.05, 0.05, 0.005), bc, x0+0.28, G+0.58, z); f3.rotation.z = 1.0;
      add(box(0.22, 0.05, 0.1, 0.005), black, x0-0.33, G+0.98, z);
      CY(0.02, 0.02, 0.3, 5, steel, x0-0.33, G+0.7, z);
      add(box(0.05, 0.05, 0.5, 0.005), black, x0+0.45, G+1.02, z);
      CY(0.02, 0.02, 0.4, 5, steel, x0+0.45, G+0.65, z);
    }
  }
  bikeRack(2.4, 13.5, 3, [[0,0x2b6cb0],[1,0xb03a2e],[2,0x2f2f2f]]);
  bikeRack(7.3, -16.6, 3, [[0,0xd0d0c8],[1,0x3c8c4a],[2,0x8a3a8a]]);
  // campus sign on a brick base (blank panel)
  {
    const sx = 18.8, sz = -1.2;
    BX(sx-0.5, sx+0.5, G, 0.32, sz-2.2, sz+2.2, conc, 0.02);
    BX(sx-0.35, sx+0.35, 0.32, 1.25, sz-1.6, sz+1.6, brick, 0.03);
    BX(sx-0.45, sx+0.45, 1.25, 1.42, sz-1.65, sz+1.65, stone, 0.02);
    for(const dz of [-1.85, 1.85]){
      BX(sx-0.45, sx+0.45, 0.32, 2.1, sz+dz-0.4, sz+dz+0.4, brick, 0.03);
      BX(sx-0.55, sx+0.55, 2.1, 2.3, sz+dz-0.5, sz+dz+0.5, stone, 0.02);
      add(new THREE.SphereGeometry(0.22, 8, 6), stone, sx, 2.48, sz+dz);
    }
    BX(sx+0.33, sx+0.45, 0.45, 1.15, sz-1.35, sz+1.35, paint(0x2d3a35), 0.01);
    BX(sx+0.44, sx+0.5, 0.95, 1.08, sz-1.25, sz+1.25, team, 0.005);
    BX(sx+0.44, sx+0.48, 0.55, 0.85, sz-1.25, sz+1.25, stone, 0.005);
    for(const dz of [-0.9, 0, 0.9]) add(new THREE.IcosahedronGeometry(0.35, 0), hedgeM, sx+0.8, G+0.25, sz+dz);
  }
  // emergency call tower (campus blue light)
  CY(0.25, 0.25, 0.15, 8, conc, 11.0, G, 10.4);
  BY(0.3, 2.6, 0.3, paint(0x2a5aa8), 11.0, G+0.15, 10.4, 0.03);
  CY(0.1, 0.12, 0.3, 8, M(0x5aa0ff), 11.0, G+2.75, 10.4);
  BY(0.06, 0.4, 0.25, steel, 10.83, G+1.3, 10.4, 0.01);
  // ======================================================================
  // REAR SERVICE LOT: asphalt, stalls, cars, dumpsters, utilities
  // ======================================================================
  BX(-21.7, -12.9, G, G+0.05, -16.95, 8.3, asph, 0.01);
  BX(-20.6, -12.9, G, G+0.05, 8.3, 8.45, asph, 0.01);
  const stallZ = []; for(let k=0;k<=7;k++) stallZ.push(-14.0 + k*2.75);
  for(const z of stallZ) BX(-21.6, -16.5, G+0.05, G+0.065, z-0.06, z+0.06, lineW, 0.005);
  for(let k=0;k<7;k++) BX(-21.4, -21.0, G+0.05, G+0.2, stallZ[k]+0.5, stallZ[k+1]-0.5, concD, 0.02);   // wheel stops
  BX(-20.5, -17.5, G+0.05, G+0.066, stallZ[6]+0.5, stallZ[6]+0.56, lineB, 0.005);
  BX(-20.0, -18.0, G+0.05, G+0.066, stallZ[6]+1.0, stallZ[6]+1.75, lineB, 0.005);
  CY(0.04, 0.04, 2.2, 6, steel, -21.85, G, stallZ[6]+1.37);
  BX(-21.88, -21.82, 1.9, 2.4, stallZ[6]+1.1, stallZ[6]+1.65, lineB, 0.005);
  // cars
  function car(x, z, rot, col, kind=0){
    const g = group(x, G+0.05, z); g.rotation.y = rot;
    const bc = paint(col), H = kind === 1 ? 0.2 : 0;
    for(const [dx, dz] of [[1.4,0.8],[1.4,-0.8],[-1.4,0.8],[-1.4,-0.8]]){ const w = add(cyl(0.34,0.34,0.24,12), rubber, dx, 0.34, dz, g); w.rotation.x = PI/2; }
    add(box(4.5, 0.62+H, 1.8, 0.08), bc, 0, 0.38+(0.62+H)/2, 0, g);
    if(kind === 2){
      frustum([[-0.2,-0.86],[1.0,-0.86],[1.0,0.86],[-0.2,0.86]], [[0.05,-0.76],[0.7,-0.76],[0.7,0.76],[0.05,0.76]], 1.0, 1.6, glassD, g);
      add(box(0.7, 0.06, 1.52, 0.02), bc, 0.38, 1.62, 0, g);
      add(box(2.0, 0.35, 0.08, 0.02), bc, -1.2, 1.17, 0.86, g); add(box(2.0, 0.35, 0.08, 0.02), bc, -1.2, 1.17, -0.86, g);
      add(box(0.08, 0.35, 1.8, 0.02), bc, -2.2, 1.17, 0, g);
    } else {
      const y0 = 1.0+H;
      frustum([[-1.3,-0.86],[1.1,-0.86],[1.1,0.86],[-1.3,0.86]], [[-1.0,-0.72],[0.55,-0.72],[0.55,0.72],[-1.0,0.72]], y0, y0+0.55, glassD, g);
      add(box(1.5, 0.06, 1.42, 0.02), bc, -0.22, y0+0.57, 0, g);
    }
    for(const dz of [-0.6, 0.6]){ add(box(0.06, 0.14, 0.32, 0.01), lampM, 2.25, 0.82+H, dz, g); add(box(0.06, 0.14, 0.3, 0.01), red, -2.25, 0.82+H, dz, g); }
    add(box(0.12, 0.16, 1.82, 0.02), black, 2.27, 0.5, 0, g); add(box(0.12, 0.16, 1.82, 0.02), black, -2.27, 0.5, 0, g);
    for(const [dx, dz] of [[1.4,0.8],[1.4,-0.8],[-1.4,0.8],[-1.4,-0.8]]){ const hc = add(cyl(0.19,0.19,0.27,10), steel, dx, 0.34, dz, g); hc.rotation.x = PI/2; }
    for(const dz of [-0.95, 0.95]) add(box(0.12, 0.1, 0.14, 0.01), bc, 0.95, 1.02+H, dz, g);
    for(const dx of [-2.33, 2.33]) add(box(0.03, 0.16, 0.32, 0.005), flowerW, dx, 0.6, 0, g);
  }
  car(-18.8, stallZ[0]+1.37, PI, 0x9aa3ab, 0);
  car(-18.8, stallZ[1]+1.37, PI, 0x7a1f1f, 1);
  car(-18.8, stallZ[3]+1.37, PI, 0x2c3e5c, 2);
  car(-18.8, stallZ[2]+1.37, PI, 0x41604a, 0);
  car(-18.8, stallZ[4]+1.37, PI, 0xe8e8e4, 0);
  car(-18.8, stallZ[5]+1.37, PI, 0x3a3d40, 1);
  // dumpster enclosure
  {
    const x0 = -21.6, x1 = -18.2, z0 = -16.8, z1 = -14.4;
    BX(x0, x1, G, 1.9, z0, z0+0.25, paint(0xa79f92), 0.02);
    BX(x0, x0+0.25, G, 1.9, z0, z1, paint(0xa79f92), 0.02);
    BX(x0, x1, G, 1.9, z1-0.25, z1, paint(0xa79f92), 0.02);
    for(const [a, b] of [[z0+0.3, -15.6],[-15.6, z1-0.3]]) BX(x1-0.1, x1, G+0.1, 1.8, a, b, green, 0.01);
    for(const z of [-16.0, -15.1]){ BX(-21.2, -19.4, G+0.05, 1.3, z-0.4, z+0.4, paint(0x2f5d3a), 0.03); const l = BX(-21.25, -19.35, 1.3, 1.38, z-0.45, z+0.45, black, 0.01); }
  }
  // parking light pole
  CY(0.25, 0.3, 0.6, 8, conc, -21.75, G, -1.0);
  CY(0.08, 0.1, 6.8, 8, steel, -21.75, G+0.6, -1.0);
  BX(-21.8, -20.4, 7.45, 7.55, -1.05, -0.95, steel, 0.01);
  BX(-20.9, -20.2, 7.3, 7.5, -1.3, -0.7, steel, 0.02);
  BX(-20.85, -20.25, 7.26, 7.3, -1.25, -0.75, lampM, 0.005);
  // transformer and condensers behind the wing
  BX(-21.9, -20.7, G, G+0.1, 9.0, 15.8, conc, 0.01);
  BY(0.9, 1.3, 1.4, paint(0x3e6b4a), -21.3, G+0.1, 9.9, 0.04);
  for(const z of [12.0, 13.5, 15.0]){
    BY(0.9, 0.9, 0.9, alumL, -21.3, G+0.1, z, 0.04);
    CY(0.34, 0.34, 0.05, 12, mull, -21.3, G+1.0, z);
    BX(-20.85, -20.6, 0.6, 0.72, z-0.04, z+0.04, steel, 0.01);
  }
  // condensers beside the hall's rear walk
  for(const z of [2.4, 3.8]){ BY(1.0, 0.95, 1.0, alumL, -12.2, G+0.06, z, 0.04); CY(0.36, 0.36, 0.05, 12, mull, -12.2, G+1.01, z); }

  // ---------------- extra detail ----------------
  // Adirondack chairs in team colour on the lawn
  function adk(x, z, rot){
    const g = group(x, G, z); g.rotation.y = rot;
    for(const dx of [-0.32, 0.32]){ add(box(0.06, 0.42, 0.75, 0.01), team, dx, 0.21, 0, g); add(box(0.12, 0.04, 0.7, 0.01), team, dx, 0.6, 0.02, g); add(box(0.05, 0.2, 0.05, 0.005), team, dx, 0.5, 0.3, g); }
    const st = add(box(0.6, 0.05, 0.6, 0.01), team, 0, 0.4, 0.02, g); st.rotation.x = -0.12;
    const bk = add(box(0.62, 0.85, 0.05, 0.01), team, 0, 0.75, -0.38, g); bk.rotation.x = -0.35;
  }
  [[13.4,1.2,PI],[14.6,0.7,PI],[15.8,1.2,PI],[14.0,-10.9,0.2],[15.6,-10.9,-0.2],[12.0,7.6,2.6],[13.5,7.3,3.4]].forEach(c => adk(...c));
  // picnic tables on the lawn by the science wing
  function picnic(x, z, rot){
    const g = group(x, G, z); g.rotation.y = rot;
    add(box(1.8, 0.06, 0.75, 0.01), wood, 0, 0.75, 0, g);
    for(const dz of [-0.62, 0.62]) add(box(1.8, 0.05, 0.28, 0.01), wood, 0, 0.45, dz, g);
    for(const dx of [-0.7, 0.7]){ add(box(0.07, 0.75, 1.5, 0.01), iron, dx, 0.37, 0, g); }
  }
  picnic(7.3, 7.9, 0); picnic(7.3, 10.1, 0);
  // flowering shrub beds in front of the hall hedges, shrubs at the wing front
  for(const [z0, z1] of [[-15.6, -12.1],[2.1, 5.6]]){
    BX(HX1+1.15, HX1+1.95, G, G+0.07, z0, z1, soil, 0.01);
    for(let k=0;k<5;k++) add(new THREE.IcosahedronGeometry(0.33, 0), [flowerR, hedgeM, flowerW, hedgeM, flowerY][k], HX1+1.55, G+0.3, z0+0.35+k*(z1-z0-0.7)/4);
  }
  for(const z of [8.9, 9.9, 14.6, 15.5]) add(new THREE.IcosahedronGeometry(0.42, 0), hedgeM, -1.6, G+0.3, z);
  // solar panels on the stair tower roof
  for(const x of [-19.55, -18.05]) for(const z of [9.3, 11.1, 12.9, 14.7]){
    const pnl = add(box(1.3, 0.05, 1.6, 0.01), glassD, x, 15.1, z); pnl.rotation.x = -0.25;
    CY(0.03, 0.03, 0.25, 5, steel, x, 14.7, z+0.6);
    CY(0.03, 0.03, 0.62, 5, steel, x, 14.7, z-0.6);
  }
  // guard rail round the exhaust fans
  for(const [x, z] of [[-7.9,10.2],[-5.5,10.2],[-3.1,10.2],[-3.1,12.2],[-3.1,14.2],[-5.5,14.2],[-7.9,14.2]]) CY(0.03, 0.03, 1.07, 5, alumL, x, WH+0.05, z);
  for(const y of [WH+0.6, WH+1.1]){
    BX(-7.95, -3.05, y-0.025, y+0.025, 10.17, 10.23, alumL, 0.005);
    BX(-7.95, -3.05, y-0.025, y+0.025, 14.17, 14.23, alumL, 0.005);
    BX(-3.13, -3.07, y-0.025, y+0.025, 10.2, 14.2, alumL, 0.005);
  }
  // slot windows on the stair tower's back face
  for(const z of [10.6, 14.0]){
    BX(SX0-0.08, SX0+0.02, 1.0, 13.8, z-0.4, z+0.4, glassW, 0.01);
    for(let k=0;k<8;k++) BX(SX0-0.12, SX0-0.06, 2.4+k*1.4, 2.46+k*1.4, z-0.42, z+0.42, mull, 0.005);
  }
  // wall-pack lights
  for(const z of [9.4, 15.4]){ BX(SX0-0.3, SX0, 3.0, 3.25, z-0.15, z+0.15, mull, 0.01); BX(SX0-0.28, SX0-0.02, 2.97, 3.0, z-0.12, z+0.12, lampM, 0.005); }
  for(const x of [-10.6, -14.2]){ BX(x-0.15, x+0.15, 3.9, 4.2, WZ0-0.42, WZ0-0.15, mull, 0.01); BX(x-0.12, x+0.12, 3.87, 3.9, WZ0-0.4, WZ0-0.17, lampM, 0.005); }
  // fire department connection and a hydrant
  { const p = add(cyl(0.07,0.07,0.4,8), brass, -1.95, 0.95, 10.0); p.rotation.z = PI/2;
    for(const dz of [-0.14, 0.14]){ const c = add(cyl(0.08,0.08,0.12,8), brass, -1.72, 0.95, 10.0+dz); c.rotation.z = PI/2; }
    BX(-2.1, -1.8, 0.85, 1.05, 9.82, 10.18, brass, 0.01); }
  CY(0.16, 0.18, 0.12, 8, M(0xc8a12a), 20.2, G+0.07, 7.4);
  CY(0.13, 0.13, 0.55, 8, M(0xc8a12a), 20.2, G+0.19, 7.4);
  CY(0.05, 0.16, 0.14, 8, M(0xc8a12a), 20.2, G+0.74, 7.4);
  { const n = add(cyl(0.06,0.06,0.42,6), M(0xc8a12a), 20.2, G+0.5, 7.4); n.rotation.x = PI/2; }
  // plumbing vents on the back slope of the slate roof
  for(const [x, z] of [[-7.4,-12.4],[-7.4,-8.6],[-7.4,2.4],[-8.2,-1.6]]){ const y = EAVE + (x - RX0)*slopeK; CY(0.07, 0.07, 0.7, 6, slateD, x, y-0.2, z); CY(0.1, 0.1, 0.06, 6, slateD, x, y+0.5, z); }
  // balustrade round the belfry on top of the clock stage
  for(const [ax, sgn] of [['x',1],['x',-1],['z',1],['z',-1]]){
    for(let k=-3;k<=3;k++){
      const px = ax === 'x' ? TX + sgn*2.1 : TX + k*0.5, pz = ax === 'x' ? TZ + k*0.5 : TZ + sgn*2.1;
      CY(0.05, 0.07, 0.42, 6, stone, px, 20.38, pz);
    }
    if(ax === 'x') BX(TX+sgn*2.1-0.07, TX+sgn*2.1+0.07, 20.8, 20.88, TZ-1.9, TZ+1.9, stone, 0.01);
    else BX(TX-1.9, TX+1.9, 20.8, 20.88, TZ+sgn*2.1-0.07, TZ+sgn*2.1+0.07, stone, 0.01);
  }
  // operable vent panes in the curtain wall
  for(const y of [3.25, 7.45, 11.55]){
    for(let x = WX0+1.81; x < WX1-0.6; x += 2.45) BX(x-0.5, x+0.5, y, y+0.55, WZ1, WZ1+0.04, glassD, 0.005);
    for(let z = WZ0+1.5; z < WZ1-0.6; z += 2.4) BX(WX1, WX1+0.04, y, y+0.55, z-0.5, z+0.5, glassD, 0.005);
  }
  // expansion joints in the sidewalks and walks
  for(let z = -16.2; z < 17; z += 1.5) BX(19.85, 21.35, G+0.06, G+0.075, z-0.02, z+0.02, concD, 0.003);
  for(let z = -16.2; z < 17; z += 1.5) if(z < -6.6 || z > -3.4) BX(8.45, 10.35, G+0.055, G+0.07, z-0.02, z+0.02, concD, 0.003);
  for(let x = 0.3; x < 8.4; x += 1.5) BX(x-0.02, x+0.02, G+0.055, G+0.07, 11.45, 13.15, concD, 0.003);
  for(const x of [10.6, 18.3, 19.1]) BX(x-0.02, x+0.02, G+0.055, G+0.07, -6.45, -3.55, concD, 0.003);
  for(let x = -12.2; x < 8.4; x += 1.5) BX(x-0.02, x+0.02, G+0.055, G+0.07, -16.9, -16.2, concD, 0.003);
  // campus utility cart in the service area
  { const g = group(-14.6, G+0.05, 7.0); g.rotation.y = 0.15; const cw = paint(0xe9e6dc);
    for(const [dx, dz] of [[0.85,0.5],[0.85,-0.5],[-0.85,0.5],[-0.85,-0.5]]){ const w = add(cyl(0.22,0.22,0.16,10), rubber, dx, 0.22, dz, g); w.rotation.x = PI/2; }
    add(box(2.4, 0.4, 1.15, 0.05), cw, 0, 0.5, 0, g);
    add(box(0.5, 0.35, 1.0, 0.04), black, 0.15, 0.85, 0, g);
    add(box(0.12, 0.5, 1.0, 0.03), black, -0.15, 1.15, 0, g);
    add(box(0.9, 0.35, 1.1, 0.03), alum, -0.75, 0.88, 0, g);
    for(const [dx, dz] of [[0.75,0.5],[0.75,-0.5],[-0.1,0.5],[-0.1,-0.5]]) add(cyl(0.025,0.025,1.15,5), black, dx, 1.27, dz, g);
    add(box(1.1, 0.06, 1.2, 0.02), cw, 0.33, 1.87, 0, g);
    add(box(0.05, 0.4, 1.0, 0.01), glassW, 0.78, 1.45, 0, g);
  }

  // low iron fence with pickets along the street edge of the quad
  for(const [z0, z1] of [[-14.6, -7.0],[1.3, 3.6],[8.9, 11.2],[13.3, 16.8]]){
    const n = Math.max(1, Math.round((z1-z0)/1.25));
    for(let k=0;k<=n;k++){ const z = z0 + k*(z1-z0)/n; CY(0.05, 0.05, 1.05, 6, black, 19.65, G, z); add(new THREE.SphereGeometry(0.07, 6, 4), black, 19.65, G+1.1, z); }
    for(const y of [0.45, 0.95]) BX(19.62, 19.68, G+y-0.025, G+y+0.025, z0, z1, black, 0.005);
    for(let z = z0+0.3; z < z1-0.15; z += 0.42) BX(19.635, 19.665, G+0.1, G+0.98, z-0.015, z+0.015, black, 0.004);
  }
  // slate courses on the main roof and the portico roof
  {
    const Ls = Math.hypot(RX1-XC, RIDGE-EAVE), a = Math.atan2(RIDGE-EAVE, RX1-XC);
    for(let t = 0.09; t < 0.95; t += 0.085){
      for(const sgn of [1, -1]){
        const x = sgn > 0 ? RX1 - t*(RX1-XC) : RX0 + t*(XC-RX0), y = EAVE + t*(RIDGE-EAVE);
        const c = add(box(0.08, 0.03, HZ1-HZ0-0.85, 0.005), slateD, x, y+0.035, (HZ0+HZ1)/2); c.rotation.z = sgn > 0 ? a : -a;
      }
    }
    const ap = Math.atan2(PT-11.1, ZC-PZ0);
    for(let t = 0.12; t < 0.92; t += 0.11){
      for(const sgn of [-1, 1]){
        const z = sgn < 0 ? PZ0 + t*(ZC-PZ0) : PZ1 - t*(PZ1-ZC), y = 11.1 + t*(PT-11.1);
        const c = add(box(6.4, 0.03, 0.08, 0.005), slateD, 3.0, y+0.04, z); c.rotation.x = sgn < 0 ? -ap : ap;
      }
    }
  }
  // shuttle bus shelter on the front sidewalk
  {
    const x0 = 20.0, x1 = 21.2, z0 = 13.4, z1 = 15.6;
    for(const [x, z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1]]) BX(x-0.05, x+0.05, G+0.07, 2.6, z-0.05, z+0.05, black, 0.01);
    BX(x0-0.15, x1+0.15, 2.6, 2.72, z0-0.15, z1+0.15, black, 0.02);
    BX(x0-0.02, x0+0.02, 0.4, 2.5, z0+0.05, z1-0.05, glassW, 0.005);
    for(const z of [z0, z1]) BX(x0+0.05, x1-0.05, 0.4, 2.5, z-0.02, z+0.02, glassW, 0.005);
    BX(x0+0.1, x0+0.45, 0.62, 0.68, z0+0.2, z1-0.2, wood, 0.01);
    for(const z of [z0+0.4, z1-0.4]) BX(x0+0.2, x0+0.35, G+0.07, 0.62, z-0.03, z+0.03, black, 0.005);
    BX(x0+0.03, x0+0.07, 1.2, 2.2, z0+0.4, z0+1.3, team, 0.005);
  }
  // sill-line transoms, entrance planters and a name panel on the science wing
  for(const y of [1.2, 5.4, 9.6]){ BX(WX0+0.1, WX1, y, y+0.06, WZ1, WZ1+0.08, mull, 0.005); BX(WX1, WX1+0.1, y, y+0.06, WZ0, WZ1, mull, 0.005); }
  for(const z of [9.35, 15.25]){ BX(-0.1, 0.8, G, 0.75, z-0.45, z+0.45, concD, 0.03); add(new THREE.IcosahedronGeometry(0.42, 0), hedgeM, 0.35, 1.05, z); }
  BX(WX1+0.45, WX1+0.55, 4.3, 5.1, 10.9, 13.7, stone, 0.01);
  BX(WX1+0.54, WX1+0.58, 4.55, 4.85, 11.1, 13.5, team, 0.005);
  // drinking fountain, campus map kiosk, recycling bins
  BX(7.7, 8.1, G, 1.0, 4.0, 4.4, alum, 0.02); BX(7.65, 8.25, 0.95, 1.05, 3.95, 4.45, alum, 0.01);
  CY(0.06, 0.06, 0.1, 6, steel, 7.95, 1.05, 4.2);
  for(const z of [15.1, 16.3]) BX(10.8, 10.95, G, 1.9, z-0.07, z+0.07, green, 0.01);
  BX(10.78, 10.97, 1.9, 2.0, 14.95, 16.45, green, 0.01);
  BX(10.8, 10.95, 1.0, 1.8, 15.17, 16.23, flowerW, 0.004);
  BX(10.79, 10.96, 1.62, 1.72, 15.17, 16.23, team, 0.003);
  for(const [z, c] of [[-16.3, 0x2f62b8],[-15.6, 0x3c7d47]]){ BY(0.55, 0.95, 0.55, paint(c), -17.85, G+0.05, z, 0.04); BY(0.6, 0.06, 0.6, black, -17.85, G+1.0, z, 0.01); }
  // light bollards along the walk to the science wing
  for(const x of [0.6, 4.6, 7.6, 12.4, 17.4]) for(const z of [11.2, 13.4]){
    if(x === 7.6 && z === 13.4) continue;
    CY(0.09, 0.1, 0.8, 8, black, x, G, z); CY(0.1, 0.1, 0.12, 8, lampM, x, G+0.8, z);
  }
  // downpipes on the science wing
  for(const x of [-6.8, WX0+0.6]){ CY(0.07, 0.07, 12.2, 8, alum, x, G, WZ0-0.35); BX(x-0.08, x+0.08, 12.3, 12.45, WZ0-0.42, WZ0-0.15, alum, 0.01); }

  // dentils under the pediment's raking cornices
  for(const sgn of [-1, 1]){
    const ze = sgn < 0 ? PZ0 : PZ1;
    for(let t = 0.07; t < 0.95; t += 0.065){
      const z = ze + t*(ZC-ze), y = 11.1 + t*(PT-11.1) - 0.1;
      BY(0.16, 0.14, 0.2, stone, 6.55, y-0.07, z, 0.01);
    }
  }
  // more lamps along the rear walk
  lamp(-12.7, -12.5); lamp(-12.7, -1.0);
  bikeRack(-12.0, -10.6, 3, [[0,0x2f2f2f],[2,0xc8c0a8]]);
  // utility meters
  BX(HX0-0.4, HX0-0.13, 0.5, 1.1, 0.2, 0.7, paint(0x8c9094), 0.02);
  { const gp = add(cyl(0.04,0.04,0.55,6), steel, HX0-0.3, 0.45, 0.85); gp.rotation.x = PI/2; }
  BX(SX0-0.3, SX0, 1.2, 1.9, 11.0, 11.5, paint(0x8c9094), 0.02);
  { const dial = add(cyl(0.12,0.12,0.06,10), glassW, SX0-0.32, 1.6, 11.25); dial.rotation.z = PI/2; }
  BX(SX0-0.12, SX0, 0.2, 1.2, 11.2, 11.3, steel, 0.005);
  BX(HX0-0.25, HX0-0.13, 0.2, 0.5, 0.4, 0.5, steel, 0.005);
  // lot signage, speed bump and painted arrows
  CY(0.04, 0.04, 2.3, 6, steel, -13.2, G+0.05, -16.6);
  { const st = add(cyl(0.32,0.32,0.03,8), red, -13.2, 2.25, -16.62); st.rotation.x = PI/2; st.rotation.y = PI/8;
    const sb = add(cyl(0.26,0.26,0.035,8), flowerW, -13.2, 2.25, -16.6); sb.rotation.x = PI/2; }
  BX(-16.35, -12.95, G+0.05, G+0.11, -12.4, -12.1, flowerY, 0.02);
  for(const z of [-7.5, 0.5]){
    BX(-14.75, -14.55, G+0.05, G+0.062, z-0.8, z+0.4, lineW, 0.003);
    CY(0.38, 0.38, 0.012, 3, lineW, -14.65, G+0.05, z+0.65);
  }
  // cable tray between the rooftop units and the penthouse
  BX(-14.9, -14.5, 13.1, 13.2, 11.1, 13.4, steel, 0.01);
  BX(-14.85, -14.55, WH, 13.1, 12.2, 12.3, steel, 0.005);
  // trash cans at the side entrances
  for(const [x, z] of [[-0.5, 9.9],[-12.4, -7.6]]){ CY(0.28, 0.25, 0.85, 10, green, x, G, z); CY(0.31, 0.31, 0.1, 10, iron, x, G+0.85, z); }
  // downlights under the wing canopy
  for(const x of [-0.4, 0.3]) for(const z of [11.0, 13.6]) BX(x-0.12, x+0.12, 3.77, 3.8, z-0.12, z+0.12, lampM, 0.004);
  // team-colour umbrellas over the picnic tables
  for(const z of [7.9, 10.1]){ CY(0.03, 0.03, 2.1, 6, steel, 7.3, G+0.75, z); CY(0.02, 1.05, 0.38, 8, team, 7.3, 1.95, z); }
  // granite seat blocks at the plaza edge
  for(const a of [1.53, -1.53]){ const b = BY(1.2, 0.45, 0.5, stoneD, PCX + 3.65*Math.cos(a), G, PCZ + 3.65*Math.sin(a), 0.04); b.rotation.y = -a + PI/2; }
}});
