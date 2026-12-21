registerVehicle({ id:'academy', name:'Military academy', nation:'United States', role:'Trains elite and specialist infantry', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI;

  // ---------- materials ----------
  const granite  = paint(0x8f918e), graniteD = paint(0x6e706e), lime = paint(0xc6c0b1), quoin = paint(0xa8a9a4);
  const slate    = paint(0x3c4247), slateD = paint(0x2e3337);
  const precast  = paint(0xd2cec4), precastD = paint(0xb4b0a6), panelM = paint(0x7d838a);
  const glassC   = M(0x3c6d88, {roughness:0.22, metalness:0.35});
  const glassD   = M(0x22394a, {roughness:0.3});
  const mull     = M(0x30353a, {roughness:0.6});
  const grass    = paint(0x5b7d3d), fieldG = paint(0x5e8b3f), grassD = paint(0x4e6f35);
  const asphalt  = paint(0x3a3b3e), concrete = paint(0xb1aea6), kerbM = paint(0xc4c1b9);
  const white    = M(0xebe9e2), yellow = M(0xd9b02c);
  const tilt     = paint(0xbdb6a6), tiltD = paint(0x9c9586), seam = paint(0x6f767c);
  const leaf     = paint(0x3d6a2e), leaf2 = paint(0x4b7b33), leaf3 = paint(0x35592a), bark = paint(0x5b4532);
  const chainM   = M(0xa4aaad, {transparent:true, opacity:0.22, side:THREE.DoubleSide, roughness:0.5});
  const fenceM   = M(0x8f9599, {roughness:0.5, metalness:0.4});
  const iron     = M(0x232628, {roughness:0.6});
  const bronze   = M(0x6a5634, {roughness:0.5, metalness:0.4});
  const gunM     = paint(0x4f5737), gunD = paint(0x3d4430);
  const dark     = mats.dark, rubber = mats.rubber, steel = mats.steel, lamp = mats.lamp, red = mats.red;

  // ---------- helpers ----------
  const G0 = 0.12;                                   // ground slab top
  const BX = (w,h,d,mat,x,y0,z,p=K.root,bev=0.04) => add(box(w,h,d,bev), mat, x, y0+h/2, z, p);
  const F  = (x,z,ry,y=0) => { const g = group(x,y,z); g.rotation.y = ry; return g; };   // wall frame: local x along, z out
  const CY = (rt,rb,h,seg,mat,x,y0,z,p=K.root) => add(cyl(rt,rb,h,seg), mat, x, y0+h/2, z, p);
  // pointed (two-centred) arch outline, base at y=0, width w, total height h, extruded d along +z
  function archGeo(w, h, d){
    const k = Math.min(h*0.55, w*0.8), y0 = h - k;
    const r = (w*w/4 + k*k)/w, cx = w/2 - r;           // right arc centre (cx,y0)
    const aMax = Math.acos(-cx/r);
    const s = new THREE.Shape(); s.moveTo(-w/2, 0); s.lineTo(w/2, 0); s.lineTo(w/2, y0);
    for(let i=1;i<=6;i++){ const a = aMax*i/6; s.lineTo(cx + r*Math.cos(a), y0 + r*Math.sin(a)); }
    for(let i=5;i>=0;i--){ const a = aMax*i/6; s.lineTo(-(cx + r*Math.cos(a)), y0 + r*Math.sin(a)); }
    return new THREE.ExtrudeGeometry(s, {depth:d, bevelEnabled:false});
  }
  const AR = (w,h,d,mat,u,y0,p,z=0) => add(archGeo(w,h,d), mat, u, y0, z, p);
  // windows on a wall frame p (local z=0 is the wall face)
  function gothicWin(p, u, y0, w, h){
    AR(w+0.4, h+0.25, 0.14, lime, u, y0-0.12, p);
    AR(w, h, 0.19, glassD, u, y0, p);
    BX(0.09, h*0.8, 0.06, lime, u, y0, 0.2, p, 0.01);
    BX(w, 0.08, 0.06, lime, u, y0+h*0.34, 0.2, p, 0.01);
    BX(w, 0.08, 0.06, lime, u, y0+h*0.62, 0.2, p, 0.01);
    BX(w+0.6, 0.14, 0.32, lime, u, y0-0.2, 0.12, p, 0.02);
    add(new THREE.TorusGeometry(w*0.2, 0.045, 4, 12), lime, u, y0+h*0.8, 0.21, p);
  }
  function lancet(p, u, y0, w, h){
    AR(w+0.3, h+0.18, 0.12, lime, u, y0-0.09, p);
    AR(w, h, 0.17, glassD, u, y0, p);
    BX(w+0.4, 0.12, 0.26, lime, u, y0-0.16, 0.1, p, 0.02);
    BX(0.06, h*0.7, 0.05, lime, u, y0, 0.18, p, 0.005);
    BX(w, 0.06, 0.05, lime, u, y0+h*0.45, 0.18, p, 0.005);
  }
  function rectWin(p, u, y0, w, h, fr=lime, gl=glassD){
    BX(w+0.3, h+0.3, 0.12, fr, u, y0-0.15, 0.06, p, 0.02);
    BX(w, h, 0.06, gl, u, y0, 0.14, p, 0.005);
    BX(0.07, h, 0.05, fr, u, y0, 0.18, p, 0.005);
    BX(w+0.5, 0.13, 0.3, fr, u, y0-0.24, 0.12, p, 0.02);
    BX(w, 0.06, 0.05, fr, u, y0+h*0.62, 0.18, p, 0.005);
    BX(w+0.6, 0.18, 0.18, fr, u, y0+h+0.15, 0.1, p, 0.02);
  }
  // crenellation along a straight edge (x0,z0)->(x1,z1); merlons sit at height y, nudged toward the outside normal (nx,nz)
  function crenel(x0,z0,x1,z1,y,nx,nz,mat=granite,mh=0.75){
    const L = Math.hypot(x1-x0, z1-z0), n = Math.max(2, Math.round(L/1.15)), ux=(x1-x0)/L, uz=(z1-z0)/L;
    for(let i=0;i<n;i++){
      const t = (i+0.5)/n*L, x = x0+ux*t - nx*0.22, z = z0+uz*t - nz*0.22;
      const m = BX(Math.abs(ux)>0.5?0.6:0.45, mh, Math.abs(ux)>0.5?0.45:0.6, mat, x, y, z, K.root, 0.03);
    }
    // coping band
    const cx=(x0+x1)/2 - nx*0.24, cz=(z0+z1)/2 - nz*0.24;
    BX(Math.abs(ux)>0.5?L:0.56, 0.16, Math.abs(ux)>0.5?0.56:L, lime, cx, y-0.12, cz, K.root, 0.02);
  }
  // quoins up a vertical corner at (cx,cz); (ix,iz) = unit inward directions along x and z (±1)
  function quoins(cx, cz, ix, iz, y0, y1, step=0.42){
    let k = 0;
    for(let y=y0; y+step<=y1; y+=step, k++){
      const a = (k%2) ? 0.95 : 0.6, b = (k%2) ? 0.6 : 0.95;
      BX(a, step-0.06, b, quoin, cx + ix*(a/2-0.06), y, cz + iz*(b/2-0.06), K.root, 0.02);
    }
  }

  // ======================= LOT =======================
  BX(44, G0, 34, grass, 0, 0, 0, K.root, 0.02);
  // forecourt + main east-west walk in front of the hall
  BX(28.2, 0.06, 1.4, concrete, -5, 0.1, -5.8, K.root, 0.01);
  BX(35.8, 0.06, 1.8, concrete, 3.85, 0.1, -4.3, K.root, 0.01);
  // drill field
  BX(20, 0.04, 12, fieldG, -2, 0.1, 2.6, K.root, 0.01);
  // walks round the field and in front of the wing
  BX(2.2, 0.06, 19.6, concrete, -13.1, 0.1, 6.4, K.root, 0.01);
  BX(1.6, 0.06, 13.0, concrete, 8.8, 0.1, 3.1, K.root, 0.01);
  BX(21.6, 0.06, 1.1, concrete, -2.0, 0.1, 9.15, K.root, 0.01);
  // range pad
  BX(18.5, 0.06, 4.9, concrete, -3.25, 0.1, 14.15, K.root, 0.01);
  // parking: back row and bus bay + entry aisle
  BX(15.9, 0.06, 4.75, asphalt, 13.95, 0.1, 13.975, K.root, 0.01);
  BX(12.3, 0.06, 5.6, asphalt, 15.75, 0.1, 8.8, K.root, 0.01);

  // ======================= MAIN HALL (collegiate gothic) =======================
  const HZ0 = -15.6, HZ1 = -6.5, HX0 = -19, HX1 = 9, HTOP = 12.5;
  BX(28.3, 1.0, 9.4, graniteD, -5, G0, (HZ0+HZ1)/2, K.root, 0.03);
  BX(28, HTOP-G0, 9.1, granite, -5, G0, (HZ0+HZ1)/2, K.root, 0.05);
  // slate roof between the parapets
  frustum([[-18.7,-15.3],[8.7,-15.3],[8.7,-6.8],[-18.7,-6.8]], [[-18.7,-11.05],[8.7,-11.05],[8.7,-11.05],[-18.7,-11.05]], HTOP, 16.6, slate);
  BX(27.4, 0.18, 0.3, slateD, -5, 16.5, -11.05, K.root, 0.02);              // ridge
  // gable walls at both ends
  for(const gx of [HX0+0.2, HX1-0.2]){
    frustum([[gx-0.22,-15.6],[gx+0.22,-15.6],[gx+0.22,-6.5],[gx-0.22,-6.5]], [[gx-0.22,-11.05],[gx+0.22,-11.05],[gx+0.22,-11.05],[gx-0.22,-11.05]], HTOP-0.05, 16.9, granite);
  }
  // parapets with merlons (front segments between towers / gatehouse, full rear)
  crenel(-13, HZ1, -8, HZ1, HTOP, 0, 1);
  crenel(-2, HZ1, 3, HZ1, HTOP, 0, 1);
  crenel(HX0, HZ0, HX1, HZ0, HTOP, 0, -1);

  // ---- corner towers ----
  const TOP_T = 21.3;
  function tower(cx){
    const cz = -9, x0 = cx-3, x1 = cx+3, z0 = -12, z1 = -6;
    BX(6.3, 1.2, 6.3, graniteD, cx, G0, cz, K.root, 0.03);
    BX(6, TOP_T-G0, 6, granite, cx, G0, cz, K.root, 0.05);
    crenel(x0, z1, x1, z1, TOP_T, 0, 1); crenel(x0, z0, x1, z0, TOP_T, 0, -1);
    crenel(x1, z0, x1, z1, TOP_T, 1, 0); crenel(x0, z0, x0, z1, TOP_T, -1, 0);
    // corner buttresses (two stages) + pinnacles
    for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const bx = cx + sx*2.95, bz = cz + sz*2.95;
      BX(0.95, 14, 0.95, granite, bx, G0, bz, K.root, 0.04);
      BX(0.75, 6.4, 0.75, granite, bx, G0+14, bz, K.root, 0.04);
      BX(0.95, 0.2, 0.95, lime, bx, G0+14, bz, K.root, 0.02);
      BX(0.8, 1.6, 0.8, granite, bx, TOP_T-0.2, bz, K.root, 0.03);
      CY(0, 0.42, 1.6, 4, lime, bx, TOP_T+1.4, bz).rotation.y = PI/4;
    }
    // string courses
    for(const y of [4.6, 10.6, 15.9]) BX(6.2, 0.2, 6.2, lime, cx, y, cz, K.root, 0.02);
    // team bands on all four faces just under the battlements
    BX(4.4, 0.55, 0.08, team, cx, 19.6, z1+0.03, K.root, 0.01);
    BX(4.4, 0.55, 0.08, team, cx, 19.6, z0-0.03, K.root, 0.01);
    BX(0.08, 0.55, 4.4, team, x1+0.03, 19.6, cz, K.root, 0.01);
    BX(0.08, 0.55, 4.4, team, x0-0.03, 19.6, cz, K.root, 0.01);
    // belfry lancets on all faces, lower lancets on outward faces
    const faces = [[cx, z1, 0, true], [cx, z0, PI, false], [x1, cz, PI/2, cx>0], [x0, cz, -PI/2, cx<0]];
    for(const [fx,fz,ry,outer] of faces){
      const p = F(fx, fz, ry);
      lancet(p, -0.75, 16.6, 0.9, 2.5); lancet(p, 0.75, 16.6, 0.9, 2.5);
      if(outer){ if(!(cx > 0 && ry === PI/2)) lancet(p, 0, 1.9, 1.0, 2.4); lancet(p, 0, 6.6, 1.1, 3.2); lancet(p, -0.7, 11.6, 0.8, 3.0); lancet(p, 0.7, 11.6, 0.8, 3.0); }
    }
  }
  tower(-16); tower(6);

  // ---- central gatehouse ----
  const GX = -5, GTOP = 17.4;
  BX(6.3, 1.2, 9.3, graniteD, GX, G0, -9.5, K.root, 0.03);
  BX(6, GTOP-G0, 9, granite, GX, G0, -9.5, K.root, 0.05);
  crenel(-8, -5, -2, -5, GTOP, 0, 1); crenel(-8, -14, -2, -14, GTOP, 0, -1);
  crenel(-2, -14, -2, -5, GTOP, 1, 0); crenel(-8, -14, -8, -5, GTOP, -1, 0);
  for(const tx of [-8.05, -1.95]){            // octagonal stair turrets
    CY(0.85, 0.85, 18.6, 8, granite, tx, G0, -5.1);
    CY(1.0, 1.0, 0.25, 8, lime, tx, 18.6, -5.1);
    CY(1.0, 1.0, 0.7, 8, granite, tx, 18.85, -5.1);
    CY(0, 0.9, 1.8, 8, slate, tx, 19.55, -5.1);
    for(const y of [4.6, 10.6]) CY(0.95, 0.95, 0.2, 8, lime, tx, y, -5.1);
  }
  {
    const p = F(GX, -5, 0);
    AR(4.6, 7.4, 0.16, lime, 0, G0, p);
    AR(3.6, 6.6, 0.22, dark, 0, G0, p);
    for(let i=0;i<7;i++) BX(0.07, 4.2, 0.06, iron, -1.35+i*0.45, G0, 0.25, p, 0.005);
    BX(2.9, 0.1, 0.06, iron, 0, 2.3, 0.25, p, 0.005);
    BX(2.9, 0.1, 0.06, iron, 0, 4.2, 0.25, p, 0.005);
    gothicWin(p, 0, 8.6, 2.2, 3.8);
    // clock
    const ck = add(cyl(1.05, 1.05, 0.16, 20), lime, 0, 14.4, 0.08, p); ck.rotation.x = PI/2;
    const cf = add(cyl(0.88, 0.88, 0.1, 20), white, 0, 14.4, 0.18, p); cf.rotation.x = PI/2;
    BX(0.07, 0.62, 0.04, iron, 0, 14.4, 0.25, p, 0.005);
    const hh = BX(0.08, 0.45, 0.04, iron, 0.17, 14.25, 0.26, p, 0.005); hh.rotation.z = -1.1;
    BX(4.6, 0.55, 0.08, team, 0, 16.1, 0.04, p, 0.01);
    BX(6.2, 0.2, 0.2, lime, 0, 12.4, 0.05, p, 0.02);
  }
  // gatehouse side & rear team bands and windows
  { const p = F(GX, -14, PI); gothicWin(p, 0, 8.6, 1.8, 3.6); BX(4.6, 0.55, 0.08, team, 0, 16.1, 0.04, p, 0.01); lancet(p, 0, 13.5, 1.0, 2.2); }
  for(const [fx,ry] of [[-2,PI/2],[-8,-PI/2]]){
    const p = F(fx, -9.5, ry);
    BX(7.6, 0.55, 0.08, team, 0, 16.1, 0.04, p, 0.01);
    lancet(p, -1.4, 13.4, 0.9, 2.4); lancet(p, 1.4, 13.4, 0.9, 2.4);
  }

  // ---- hall facades ----
  // front (+Z) bays
  {
    const p = F(0, HZ1, 0);
    for(const u of [-11.75, -9.25, -0.75, 1.75]){ rectWin(p, u, 1.7, 1.2, 2.0); gothicWin(p, u, 4.9, 1.45, 5.3); }
    for(const [a,b] of [[-13,-8],[-2,3]]){
      BX(b-a, 0.22, 0.2, lime, (a+b)/2, 4.25, 0.08, p, 0.02);
      for(let s=0;s<3;s++){ const u0 = a + 0.25 + s*(b-a-0.5)/3; BX((b-a-0.5)/3-0.3, 0.42, 0.08, team, u0+((b-a-0.5)/3)/2, 11.05, 0.04, p, 0.01); }
      BX(b-a, 0.18, 0.22, lime, (a+b)/2, 11.75, 0.08, p, 0.02);
      BX(0.7, 9.8, 0.55, granite, (a+b)/2, G0, 0.25, p, 0.04);   // buttress between windows
      BX(0.75, 0.25, 0.6, lime, (a+b)/2, G0+9.8, 0.25, p, 0.02);
    }
    // entrance door to the right bay
  }
  // rear (-Z)
  {
    const p = F(0, HZ0, PI);          // local u = -world x
    for(let i=0;i<10;i++){ const u = -( -17.6 + i*2.8 ); if(i !== 4) rectWin(p, u, 1.7, 1.2, 2.0); gothicWin(p, u, 4.9, 1.45, 5.3); }
    for(let i=0;i<9;i++){ const u = -( -16.2 + i*2.8 ); BX(0.7, 9.8, 0.55, granite, u, G0, 0.25, p, 0.04); BX(0.75, 0.25, 0.6, lime, u, G0+9.8, 0.25, p, 0.02); }
    BX(28, 0.22, 0.2, lime, -( -5 ), 4.25, 0.08, p, 0.02);
    BX(28, 0.18, 0.22, lime, 5, 11.75, 0.08, p, 0.02);
    for(let i=0;i<10;i++){ const u = -( -17.6 + i*2.8 ); BX(2.0, 0.42, 0.08, team, u, 11.05, 0.04, p, 0.01); }
  }
  // ends
  for(const [fx,ry] of [[HX0,-PI/2],[HX1,PI/2]]){
    const p = F(fx, -13.8, ry);
    rectWin(p, 0, 1.7, 1.2, 2.0); gothicWin(p, 0, 4.9, 1.45, 5.3);
    lancet(p, 0, 13.4, 0.8, 2.0);
  }
  // quoins on tower and gatehouse corners
  for(const cx of [-16, 6]){
    quoins(cx+3, -6, -1, -1, 1.35, 13.9); quoins(cx-3, -6, 1, -1, 1.35, 13.9);
  }
  quoins(-2, -5, -1, -1, 1.35, 4.4); quoins(-8, -5, 1, -1, 1.35, 4.4);
  quoins(HX0, HZ0, 1, 1, 1.15, 12.2); quoins(HX1, HZ0, -1, 1, 1.15, 12.2);

  // ======================= MODERN SIMULATION / CLASSROOM WING =======================
  const WX0 = -21.2, WX1 = -14, WZ0 = -3.5, WZ1 = 15.8, WTOP = 10.4;
  BX(WX1-WX0, WTOP-G0, WZ1-WZ0, precast, (WX0+WX1)/2, G0, (WZ0+WZ1)/2, K.root, 0.05);
  // curtain wall on the front (+X)
  BX(0.14, 9.3, 15.4, glassC, WX1+0.05, G0+0.15, 6.15, K.root, 0.01);
  for(let i=0;i<=11;i++) BX(0.12, 9.3, 0.1, mull, WX1+0.14, G0+0.15, -1.55 + i*15.4/11, K.root, 0.01);
  for(const y of [3.4, 6.7]) BX(0.16, 0.5, 15.4, panelM, WX1+0.1, y, 6.15, K.root, 0.01);
  BX(0.2, 0.3, 15.6, mull, WX1+0.08, G0+9.35, 6.15, K.root, 0.01);
  // roof
  BX(6.9, 0.05, 19.0, paint(0x8d9093), (WX0+WX1)/2, WTOP, (WZ0+WZ1)/2, K.root, 0.01);
  BX(7.4, 0.5, 0.25, precastD, (WX0+WX1)/2, WTOP, WZ0+0.12, K.root, 0.02);
  BX(7.4, 0.5, 0.25, precastD, (WX0+WX1)/2, WTOP, WZ1-0.12, K.root, 0.02);
  BX(0.25, 0.5, 19.3, precastD, WX0+0.12, WTOP, (WZ0+WZ1)/2, K.root, 0.02);
  BX(0.25, 0.5, 19.3, precastD, WX1-0.12, WTOP, (WZ0+WZ1)/2, K.root, 0.02);
  // team fascia bands, segmented, front and rear
  for(let i=0;i<6;i++){
    const z = WZ0 + 1.2 + i*3.05;
    BX(0.08, 0.45, 2.6, team, WX1+0.05, 9.75, z+1.3, K.root, 0.01);
    BX(0.08, 0.45, 2.6, team, WX0-0.04, 9.75, z+1.3, K.root, 0.01);
  }
  // glass link to the main hall
  BX(3, 4, 2.7, glassC, -17.5, G0, -4.85, K.root, 0.02);
  BX(3.3, 0.3, 2.8, precastD, -17.5, G0+4, -4.85, K.root, 0.02);

  // ---------- more helpers ----------
  function beam(A, B, t, mat, p=K.root, round=false){
    const d = new THREE.Vector3(B[0]-A[0], B[1]-A[1], B[2]-A[2]), L = d.length();
    const m = add(round ? cyl(t, t, L, 8) : new THREE.BoxGeometry(L, t, t), mat, (A[0]+B[0])/2, (A[1]+B[1])/2, (A[2]+B[2])/2, p);
    m.quaternion.setFromUnitVectors(round ? new THREE.Vector3(0,1,0) : new THREE.Vector3(1,0,0), d.normalize());
    return m;
  }
  const ico = (r, mat, x, y, z, p=K.root, sy=1) => { const m = add(new THREE.IcosahedronGeometry(r, 0), mat, x, y, z, p); m.scale.y = sy; return m; };
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  function tree(x, z, s=1, base=G0){
    CY(0.11*s, 0.17*s, 2.3*s, 6, bark, x, base, z);
    const L = [leaf, leaf2, leaf3][Math.floor(rnd()*3)];
    ico(1.45*s, L, x, base+3.0*s, z, K.root, 1.1);
    ico(1.0*s, L, x+0.7*s, base+2.6*s, z+0.4*s);
    ico(0.95*s, L, x-0.6*s, base+3.5*s, z-0.5*s);
    ico(0.8*s, L, x+0.1*s, base+4.1*s, z+0.3*s);
    beam([x, base+1.6*s, z], [x+0.5*s, base+2.4*s, z+0.3*s], 0.07*s, bark);
  }
  function shrub(x, z, r=0.5, base=G0){ ico(r, [leaf2, leaf3][Math.floor(rnd()*2)], x, base+r*0.6, z, K.root, 0.75); }
  function lampPost(x, z, ry=0, base=G0, h=4.6){
    const g = F(x, z, ry, base);
    CY(0.16, 0.2, 0.45, 8, concrete, 0, 0, 0, g);
    CY(0.06, 0.085, h, 8, iron, 0, 0.45, 0, g);
    BX(0.95, 0.08, 0.08, iron, 0.42, h+0.25, 0, g, 0.01);
    BX(0.55, 0.16, 0.32, dark, 0.85, h+0.1, 0, g, 0.02);
    BX(0.44, 0.03, 0.24, lamp, 0.85, h+0.07, 0, g, 0.005);
  }
  function bench(x, z, ry, base=G0){
    const g = F(x, z, ry, base), wood = paint(0x6b4f33);
    for(const u of [-0.65, 0.65]) BX(0.08, 0.45, 0.5, iron, u, 0, 0, g, 0.01);
    BX(1.7, 0.06, 0.5, wood, 0, 0.45, 0, g, 0.01);
    BX(1.7, 0.36, 0.05, wood, 0, 0.55, -0.24, g, 0.01);
  }
  function bin(x, z, base=G0){ CY(0.24, 0.22, 0.85, 10, paint(0x2f4a33), x, base, z); CY(0.27, 0.27, 0.08, 10, dark, x, base+0.85, z); }
  function bollard(x, z, base=G0, mat=concrete){ CY(0.13, 0.13, 0.9, 8, mat, x, base, z); CY(0.14, 0.14, 0.1, 8, yellow, x, base+0.65, z); }
  function car(x, z, ry, hex){
    const g = F(x, z, ry, 0.16), body = paint(hex);
    for(const [wx,wz] of [[1.4,0.8],[1.4,-0.8],[-1.4,0.8],[-1.4,-0.8]]){
      const w = add(cyl(0.33, 0.33, 0.24, 10), rubber, wx, 0.33, wz, g); w.rotation.x = PI/2;
    }
    BX(4.5, 0.72, 1.78, body, 0, 0.3, 0, g, 0.08);
    frustum([[-1.35,-0.84],[1.05,-0.84],[1.05,0.84],[-1.35,0.84]], [[-0.95,-0.7],[0.45,-0.7],[0.45,0.7],[-0.95,0.7]], 1.02, 1.5, glassD, g);
    BX(1.36, 0.07, 1.36, body, -0.25, 1.47, 0, g, 0.02);
    for(const sz of [-0.62, 0.62]){
      BX(0.06, 0.13, 0.34, lamp, 2.24, 0.78, sz, g, 0.01);
      BX(0.06, 0.13, 0.34, red, -2.24, 0.8, sz, g, 0.01);
      BX(0.14, 0.1, 0.16, body, 0.7, 1.02, sz*1.55, g, 0.01);
    }
    BX(0.16, 0.2, 1.82, dark, 2.27, 0.33, 0, g, 0.02);
    BX(0.16, 0.2, 1.82, dark, -2.27, 0.33, 0, g, 0.02);
    BX(0.04, 0.17, 0.8, dark, 2.27, 0.6, 0, g, 0.005);
    return g;
  }
  function cadet(x, z, ry, base, coat=paint(0x4e535b), skin=paint(0xc89a74)){
    const g = F(x, z, ry, base);
    BX(0.32, 0.86, 0.22, paint(0x262a30), 0, 0, 0, g, 0.03);
    BX(0.46, 0.6, 0.27, coat, 0, 0.84, 0, g, 0.05);
    BX(0.2, 0.24, 0.22, skin, 0, 1.43, 0, g, 0.04);
    CY(0.15, 0.13, 0.08, 8, white, 0, 1.64, 0, g);
  }

  // ======================= HALL EXTRAS =======================
  // chimneys and roof dormers
  for(const cx of [-11.2, 0.6]){
    BX(1.0, 3.4, 1.7, granite, cx, 13.6, -13.4, K.root, 0.04);
    BX(1.2, 0.18, 1.9, lime, cx, 17.0, -13.4, K.root, 0.02);
    for(const dz of [-0.4, 0.4]) CY(0.16, 0.16, 0.5, 8, paint(0x8a5a40), cx, 17.18, -13.4+dz);
  }
  for(const dx of [-16.2, -11.2, 0.6, 5.4]){   // rear slope louvred dormers
    BX(1.2, 1.3, 1.4, slate, dx, 13.0, -14.2, K.root, 0.03);
    frustum([[dx-0.75,-14.95],[dx+0.75,-14.95],[dx+0.75,-13.4],[dx-0.75,-13.4]], [[dx,-14.95],[dx,-14.95],[dx,-13.4],[dx,-13.4]], 14.3, 15.0, slateD);
    BX(0.8, 0.8, 0.06, dark, dx, 13.25, -14.93, K.root, 0.01);
    for(let k=0;k<3;k++) BX(0.82, 0.05, 0.1, lime, dx, 13.4+k*0.25, -14.97, K.root, 0.005);
  }
  // downpipes on the rear facade with hoppers
  for(let i=0;i<9;i++) beam([-16.2+i*2.8+0.55, 12.2, HZ0+0.1], [-16.2+i*2.8+0.55, 12.0, HZ0-0.75], 0.16, granite);   // rain spouts
  // entrance steps under the gate arch, lanterns, hanging banners, gargoyles
  for(let i=0;i<3;i++) BX(4.8-i*0.4, 0.15*(i+1)+0.02, 0.5, granite, GX, 0.14, -4.6-0.4*(2-i)+0.4, K.root, 0.02);
  for(const sx of [-1, 1]){
    const lx = GX + sx*2.55;
    BX(0.08, 0.08, 0.45, iron, lx, 4.3, -4.8, K.root, 0.01);
    BX(0.28, 0.42, 0.28, dark, lx, 3.95, -4.55, K.root, 0.02);
    BX(0.2, 0.3, 0.2, lamp, lx, 4.0, -4.55, K.root, 0.01);
    // vertical team banners on iron rods
    BX(0.08, 0.08, 0.5, iron, GX + sx*2.25, 10.6, -4.78, K.root, 0.01);
    BX(1.2, 0.06, 0.06, iron, GX + sx*2.25, 10.55, -4.55, K.root, 0.01);
    BX(1.0, 3.6, 0.05, team, GX + sx*2.25, 6.95, -4.55, K.root, 0.01);
    BX(1.0, 0.25, 0.06, white, GX + sx*2.25, 7.2, -4.55, K.root, 0.01);
    for(const gz of [-5, -14]) beam([GX+sx*3, 17.0, gz], [GX+sx*3.6, 16.8, gz+(gz>-6?0.6:-0.6)], 0.28, granite);
  }
  // door in the east tower
  {
    const p = F(9, -9, PI/2);
    AR(2.0, 3.3, 0.14, lime, 0, G0+0.3, p);
    AR(1.5, 2.9, 0.2, team, 0, G0+0.3, p);
    for(let i=0;i<2;i++) BX(2.6-i*0.4, 0.15*(i+1), 0.9-i*0.3, granite, 0, G0, 0.45-i*0.15, p, 0.02);
    BX(0.06, 0.06, 0.06, brassM(), 0.4, 1.6, 0.22, p, 0.01);
  }
  function brassM(){ return mats.brass; }
  // shrubs along the rear of the hall
  for(let i=0;i<11;i++) shrub(-18 + i*2.65, -16.15, 0.4 + rnd()*0.1);

  // ======================= WING EXTRAS =======================
  // entrance canopy, doors, sign
  BX(1.95, 0.32, 5.2, precastD, WX1+0.98, 3.35, 6.15, K.root, 0.03);
  for(const z of [3.9, 8.4]) CY(0.12, 0.12, 3.2, 10, steel, WX1+1.7, 0.16, z);
  BX(0.06, 0.42, 3.4, team, WX1+1.97, 3.3, 6.15, K.root, 0.01);
  BX(0.08, 2.5, 2.0, glassD, WX1+0.15, 0.16, 6.15, K.root, 0.005);
  for(const z of [5.15, 6.15, 7.15]) BX(0.1, 2.5, 0.08, mull, WX1+0.2, 0.16, z, K.root, 0.005);
  BX(0.1, 0.1, 2.1, mull, WX1+0.2, 2.62, 6.15, K.root, 0.005);
  // rear ribbon windows
  for(const y of [1.2, 4.5, 7.8]){
    BX(0.08, 1.5, 17.2, glassD, WX0-0.03, y, 6.15, K.root, 0.005);
    for(let i=0;i<=10;i++) BX(0.1, 1.5, 0.08, mull, WX0-0.06, y, -2.45 + i*17.2/10, K.root, 0.005);
    BX(0.18, 0.12, 17.4, precastD, WX0-0.08, y-0.12, 6.15, K.root, 0.01);
  }
  // end walls: punched windows + panel joints
  for(const [fz,ry] of [[WZ1, 0], [WZ0, PI]]){
    const p = F((WX0+WX1)/2, fz, ry);
    for(const y of (fz>0 ? [1.3, 4.6, 7.9] : [4.6, 7.9])) for(const u of [-2.2, 0, 2.2]) rectWin(p, u, y, 1.4, 1.6, precastD, glassC);
    for(const u of [-3.3, -1.1, 1.1, 3.3]) BX(0.05, 10.2, 0.04, precastD, u, G0, 0.02, p, 0.005);
  }
  // roof: HVAC units, satellite dishes, mast, hatch, vents
  const RY = WTOP + 0.05;
  for(const z of [0.5, 5.5]){
    BX(2.4, 0.15, 1.7, concrete, -18.6, RY, z, K.root, 0.02);
    BX(2.2, 1.1, 1.5, paint(0xb9bdc0), -18.6, RY+0.15, z, K.root, 0.04);
    for(const dx of [-0.55, 0.55]){ CY(0.42, 0.42, 0.08, 14, dark, -18.6+dx, RY+1.25, z); CY(0.1, 0.1, 0.12, 8, steel, -18.6+dx, RY+1.3, z); }
    BX(0.05, 0.6, 1.2, mull, -18.6+1.11, RY+0.35, z, K.root, 0.005);
  }
  function dish(x, z, r, aimY, tilt){
    BX(1.0, 0.15, 1.0, concrete, x, RY, z, K.root, 0.02);
    CY(0.1, 0.13, 1.1, 8, steel, x, RY+0.15, z);
    const g = group(x, RY+1.25, z); g.rotation.y = aimY;
    const h = group(0, 0, 0, g); h.rotation.z = tilt;
    BX(0.3, 0.3, 0.3, steel, 0, -0.15, 0, h, 0.03);
    const d = add(cyl(r, r*0.18, r*0.4, 18), white, 0.2+r*0.2, 0.05, 0, h); d.rotation.z = -PI/2;
    beam([0.32+r*0.4, 0.05+r*0.7, 0], [0.4+r*1.0, 0.05, 0], 0.035, steel, h);
    beam([0.32+r*0.4, 0.05-r*0.7, 0], [0.4+r*1.0, 0.05, 0], 0.035, steel, h);
    BX(0.18, 0.14, 0.14, dark, 0.45+r*1.0, 0.05, 0, h, 0.02);
  }
  dish(-16.0, 10.5, 1.3, -0.4, 0.75); dish(-16.2, 13.8, 0.9, -0.2, 0.7); dish(-19.2, 12.6, 0.8, 0.3, 0.8);
  // comms mast
  CY(0.09, 0.12, 6.0, 8, steel, -20.0, RY, 8.6);
  BX(0.8, 0.15, 0.8, concrete, -20.0, RY, 8.6, K.root, 0.02);
  for(const y of [3.0, 4.6]) BX(1.4, 0.06, 0.06, steel, -20.0, RY+y, 8.6, K.root, 0.005);
  for(const dx of [-0.65, 0.65]) CY(0.02, 0.02, 1.6, 4, dark, -20.0+dx, RY+4.6, 8.6);
  CY(0.05, 0.05, 0.3, 6, red, -20.0, RY+6.0, 8.6);
  BX(1.0, 0.5, 1.0, panelM, -15.6, RY, 2.8, K.root, 0.03);
  for(const [vx,vz] of [[-17.2,-1.8],[-15.3,-0.6],[-17.4,15.0],[-15.2,7.4]]) CY(0.08, 0.08, 0.5, 6, dark, vx, RY, vz);
  // bike rack, transformer, bollards by the entrance
  for(let i=0;i<4;i++){ const b = add(new THREE.TorusGeometry(0.35, 0.03, 4, 10, PI), steel, -12.5, 0.16, 10.0+i*0.55); b.rotation.y = PI/2; }
  BX(0.06, 0.06, 2.0, steel, -12.5, 0.16, 10.8, K.root, 0.005);
  BX(1.6, 0.15, 1.3, concrete, -12.9, G0, -2.6, K.root, 0.02);
  BX(1.3, 1.1, 1.0, paint(0x4f6a4a), -12.9, G0+0.15, -2.6, K.root, 0.03);
  for(const z of [3.6, 4.6, 7.7, 8.7]) bollard(-12.2, z, 0.16);
  // link mullions
  for(const z of [-5.9, -4.85, -3.8]) for(const x of [-16.02, -18.98]) BX(0.08, 4, 0.08, mull, x, G0, z, K.root, 0.005);

  // ======================= INDOOR RANGE =======================
  const RX0 = -9, RX1 = 5, RZ0 = 12.6, RZ1 = 16.2;
  BX(RX1-RX0, 4.1, RZ1-RZ0, tilt, (RX0+RX1)/2, G0, (RZ0+RZ1)/2, K.root, 0.04);
  BX(14.3, 0.25, 3.9, seam, (RX0+RX1)/2, G0+4.1, (RZ0+RZ1)/2, K.root, 0.03);
  for(let i=1;i<5;i++){ BX(0.05, 4.0, 0.04, tiltD, RX0+i*2.8, G0, RZ0-0.02, K.root, 0.005); BX(0.05, 4.0, 0.04, tiltD, RX0+i*2.8, G0, RZ1+0.02, K.root, 0.005); }
  BX(14.1, 0.3, 0.06, team, (RX0+RX1)/2, 3.5, RZ0-0.04, K.root, 0.01);
  BX(14.1, 0.3, 0.06, team, (RX0+RX1)/2, 3.5, RZ1+0.04, K.root, 0.01);
  for(let i=0;i<5;i++){                       // roof extract units
    const x = RX0 + 1.6 + i*2.7;
    BX(1.1, 0.7, 1.1, panelM, x, G0+4.35, 14.4, K.root, 0.03);
    BX(1.3, 0.12, 1.3, seam, x, G0+5.05, 14.4, K.root, 0.02);
  }
  for(const x of [-6.2, 1.2]){                 // steel doors with canopies & lights
    BX(1.0, 2.2, 0.06, paint(0x5d6267), x, 0.16, RZ0-0.03, K.root, 0.005);
    BX(1.3, 0.08, 0.7, seam, x, 2.6, RZ0-0.35, K.root, 0.01);
    BX(0.25, 0.18, 0.15, lamp, x, 2.9, RZ0-0.08, K.root, 0.01);
  }
  BX(0.06, 3.0, 3.0, paint(0x7b8187), RX1+0.03, 0.16, 14.4, K.root, 0.005);   // roll-up door
  for(let k=0;k<6;k++) BX(0.08, 0.04, 3.0, seam, RX1+0.07, 0.6+k*0.45, 14.4, K.root, 0.005);
  BX(0.06, 0.7, 1.6, team, RX1+0.04, 3.25, 14.4, K.root, 0.01);
  for(const z of [RZ0+0.1, RZ1-0.1]) CY(0.06, 0.06, 4.1, 6, seam, RX1+0.08, G0, z);
  // red range flag on the roof
  CY(0.04, 0.04, 3.2, 6, steel, RX1-0.6, G0+4.35, 13.0);
  BX(0.9, 0.55, 0.03, red, RX1-0.13, G0+6.85, 13.0, K.root, 0.005);
  // condensers beside the range
  for(const x of [-7.5, -5.9]){ BX(1.1, 0.12, 0.9, concrete, x, 0.16, 12.05, K.root, 0.01); BX(0.9, 0.9, 0.8, paint(0xbdbfbe), x, 0.28, 12.05, K.root, 0.03); CY(0.32, 0.32, 0.05, 12, dark, x, 1.18, 12.05); }
  // earth berm at the downrange end
  frustum([[-12.6,12.3],[RX0+0.05,12.3],[RX0+0.05,16.5],[-12.6,16.5]], [[-10.5,13.1],[RX0+0.05,13.1],[RX0+0.05,15.7],[-10.5,15.7]], G0, 4.9, grassD);
  shrub(-11.6, 12.6, 0.4); shrub(-11.9, 16.0, 0.45);

  // ======================= REVIEWING STAND =======================
  const SX = -2, SZ = 10.1, ST = G0+0.9;
  BX(8, 0.9, 2.2, concrete, SX, G0, SZ, K.root, 0.03);
  for(let i=0;i<2;i++) BX(2.4, 0.3*(i+1), 0.36, concrete, SX, G0, 8.47+i*0.36, K.root, 0.02);
  BX(8, 1.3, 0.25, granite, SX, ST, 11.08, K.root, 0.03);
  for(let i=0;i<6;i++) BX(1.15, 0.5, 0.06, team, SX-3.4+i*1.36, ST+0.6, 11.23, K.root, 0.01);
  for(const x of [-5.75, 1.75]) for(const z of [9.25, 10.85]) CY(0.07, 0.07, 2.85, 8, steel, x, ST, z);
  BX(8.8, 0.22, 2.9, panelM, SX, ST+2.85, SZ, K.root, 0.03);
  for(let i=0;i<6;i++) BX(1.3, 0.45, 0.05, team, SX-3.6+i*1.44, ST+2.45, 8.68, K.root, 0.01);
  // railing (gap at the steps)
  for(const x of [-5.85,-5.0,-4.15,-3.3,-0.7,0.15,1.0,1.85]) CY(0.035, 0.035, 1.0, 6, steel, x, ST, 9.07);
  BX(2.7, 0.05, 0.05, steel, -4.57, ST+1.0, 9.07, K.root, 0.005);
  BX(2.7, 0.05, 0.05, steel, 0.57, ST+1.0, 9.07, K.root, 0.005);
  BX(2.7, 0.04, 0.04, steel, -4.57, ST+0.55, 9.07, K.root, 0.005);
  BX(2.7, 0.04, 0.04, steel, 0.57, ST+0.55, 9.07, K.root, 0.005);
  // chairs, lectern, officers on the stand
  for(let i=0;i<7;i++){ const x = SX-3+i; BX(0.45, 0.45, 0.45, dark, x, ST, 10.45, K.root, 0.02); BX(0.45, 0.5, 0.06, dark, x, ST+0.45, 10.68, K.root, 0.01); }
  BX(0.6, 1.1, 0.45, paint(0x5a4330), SX, ST, 9.45, K.root, 0.03);
  const lt = BX(0.7, 0.06, 0.55, paint(0x5a4330), SX, ST+1.12, 9.45, K.root, 0.01); lt.rotation.x = -0.25;
  for(const x of [SX-1.2, SX+1.0, SX+1.8]) cadet(x, 9.75, PI, ST, paint(0x2b3e2e));

  // ======================= DRILL FIELD =======================
  const FY = 0.135, L = (w,d,x,z) => BX(w, 0.022, d, white, x, FY, z, K.root, 0.005);
  L(19.0, 0.12, -2, -2.85); L(19.0, 0.12, -2, 8.05); L(0.12, 10.9, -11.45, 2.6); L(0.12, 10.9, 7.45, 2.6);
  L(0.12, 10.9, -2, 2.6);
  for(let i=1;i<8;i++){ const x = -11.45 + i*18.9/8; if(Math.abs(x+2) < 0.1) continue; L(0.12, 0.9, x, -2.3); L(0.12, 0.9, x, 7.5); }
  { const r = add(new THREE.TorusGeometry(2.0, 0.07, 3, 28), white, -2, FY+0.01, 2.6); r.rotation.x = PI/2; r.scale.z = 0.3; }
  for(const [x,z] of [[-11.45,-2.85],[7.45,-2.85],[-11.45,8.05],[7.45,8.05]]){   // corner pennants
    CY(0.03, 0.03, 1.6, 6, white, x, FY, z);
    BX(0.5, 0.32, 0.02, team, x+0.27, FY+1.25, z, K.root, 0.005);
  }
  // a platoon of cadets in formation facing the reviewing stand, plus the drill leader
  const coat = paint(0x50555d), skins = [paint(0xc89a74), paint(0x8d5d3e), paint(0xe0b896), paint(0x6b4430)];
  for(const [px,nc] of [[-10.3,8],[-0.6,8]]) for(let r=0;r<4;r++) for(let c=0;c<nc;c++){
    const cx = px + c*1.0, cz = 1.4 + r*1.05;
    cadet(cx, cz, 0, FY, coat, skins[(r*3+c*7)%4]);
    beam([cx+0.26, FY+0.95, cz+0.05], [cx+0.26, FY+1.75, cz-0.08], 0.05, dark);   // rifle at shoulder arms
  }
  CY(0.025, 0.025, 2.4, 6, steel, 7.0, FY, 1.4);
  BX(0.55, 0.4, 0.02, team, 7.3, FY+2.0, 1.4, K.root, 0.005);
  cadet(-1.5, 6.3, PI, FY, paint(0x2b3e2e), skins[0]);
  CY(0.025, 0.025, 2.4, 6, steel, -11.0, FY, 1.4);                  // guidon
  BX(0.55, 0.4, 0.02, team, -10.7, FY+2.0, 1.4, K.root, 0.005);

  // bleachers on the east side of the field
  {
    const bx = 9.5, bz0 = -1.8, bz1 = 6.2, len = bz1-bz0, alu = M(0xb7bcc0, {roughness:0.4, metalness:0.5});
    for(let t=0;t<4;t++){
      BX(0.32, 0.05, len, alu, bx + t*0.6, 0.16+0.42+t*0.38, (bz0+bz1)/2, K.root, 0.01);
      BX(0.3, 0.05, len, alu, bx + t*0.6+0.3, 0.16+0.2+t*0.38, (bz0+bz1)/2, K.root, 0.01);
    }
    for(let k=0;k<=4;k++){
      const z = bz0 + k*len/4;
      beam([bx-0.15, 0.16, z], [bx+2.2, 1.9, z], 0.07, alu);
      CY(0.04, 0.04, 1.85, 6, alu, bx+2.2, 0.16, z);
      CY(0.04, 0.04, 0.55, 6, alu, bx, 0.16, z);
    }
    BX(0.05, 0.05, len, alu, bx+2.2, 2.0, (bz0+bz1)/2, K.root, 0.005);
  }

  // ======================= PARKING =======================
  const PY = 0.155;
  for(let k=0;k<6;k++) BX(0.12, 0.02, 4.4, white, 6.4+k*2.75, PY, 13.95, K.root, 0.005);
  for(let k=0;k<5;k++) BX(1.6, 0.12, 0.22, concrete, 7.775+k*2.75, PY, 15.85, K.root, 0.01);
  // bus bay outline
  BX(10.4, 0.02, 0.12, yellow, 14.95, PY, 6.35, K.root, 0.005);
  BX(10.4, 0.02, 0.12, yellow, 14.95, PY, 9.15, K.root, 0.005);
  BX(0.12, 0.02, 2.9, yellow, 9.8, PY, 7.75, K.root, 0.005);
  // kerbs
  BX(15.5, 0.18, 0.2, kerbM, 13.75, 0.1, 16.45, K.root, 0.02);
  BX(0.2, 0.18, 4.75, kerbM, 5.95, 0.1, 13.975, K.root, 0.02);
  BX(12.3, 0.18, 0.2, kerbM, 15.75, 0.1, 5.95, K.root, 0.02);
  BX(0.2, 0.18, 5.6, kerbM, 9.55, 0.1, 8.8, K.root, 0.02);
  // staff cars
  car(7.775, 13.6, -PI/2, 0x1d1f23);
  car(10.525, 13.6, -PI/2, 0xe6e6e2);
  car(16.025, 13.7, -PI/2, 0x37432f);
  car(18.775, 13.55, -PI/2, 0x9fa4a8);
  car(13.275, 13.65, -PI/2, 0x6b2424);
  // bus
  {
    const g = F(14.45, 7.75, 0, 0.16), bp = paint(0xe4e2da);
    for(const wx of [3.3, -2.2, -3.3]) for(const wz of [-1.05, 1.05]){ const w = add(cyl(0.5, 0.5, 0.3, 12), rubber, wx, 0.5, wz, g); w.rotation.x = PI/2; const h = add(cyl(0.22, 0.22, 0.32, 8), steel, wx, 0.5, wz, g); h.rotation.x = PI/2; }
    BX(9.6, 2.5, 2.5, bp, 0, 0.45, 0, g, 0.1);
    BX(9.3, 0.18, 2.2, precastD, 0, 2.95, 0, g, 0.04);
    BX(7.8, 0.85, 2.52, glassD, -0.7, 1.9, 0, g, 0.01);
    for(let i=0;i<8;i++) BX(0.12, 0.85, 2.55, bp, -4.5+i*1.1, 1.9, 0, g, 0.01);
    BX(0.06, 1.25, 2.2, glassD, 4.8, 1.55, 0, g, 0.01);
    BX(9.62, 0.28, 2.54, team, 0, 1.3, 0, g, 0.01);
    BX(0.9, 1.95, 0.05, glassD, 3.95, 0.55, 1.27, g, 0.005);
    BX(0.05, 0.25, 1.4, lamp, 4.81, 2.68, 0, g, 0.005);
    for(const sz of [-0.9, 0.9]){
      BX(0.06, 0.2, 0.35, lamp, 4.81, 0.85, sz, g, 0.01);
      BX(0.06, 0.25, 0.3, red, -4.81, 0.95, sz, g, 0.01);
      beam([4.6, 2.2, sz*1.38], [5.1, 2.2, sz*1.5], 0.05, dark, g);
      BX(0.08, 0.35, 0.18, dark, 5.1, 1.95, sz*1.5, g, 0.01);
    }
    BX(0.18, 0.3, 2.5, dark, 4.85, 0.45, 0, g, 0.02);
    BX(0.18, 0.3, 2.5, dark, -4.85, 0.45, 0, g, 0.02);
    BX(0.06, 1.1, 2.0, glassD, -4.81, 1.75, 0, g, 0.01);
  }
  // guard booth and barrier at the vehicle gate
  BX(1.9, 0.15, 2.6, kerbM, 20.5, 0.1, 7.9, K.root, 0.02);
  BX(1.4, 2.5, 1.6, precast, 20.5, 0.25, 7.9, K.root, 0.04);
  BX(1.45, 0.9, 1.65, glassC, 20.5, 1.35, 7.9, K.root, 0.01);
  BX(1.8, 0.18, 2.0, panelM, 20.5, 2.75, 7.9, K.root, 0.03);
  BX(1.45, 0.2, 1.65, team, 20.5, 2.55, 7.9, K.root, 0.01);
  BX(0.35, 1.0, 0.35, paint(0xd8d6cf), 20.5, 0.25, 9.35, K.root, 0.03);
  for(let k=0;k<6;k++) BX(0.1, 0.1, 0.52, k%2 ? white : team, 20.5, 1.0, 9.8+k*0.5, K.root, 0.01);

  // ======================= FRONT LAWN: ARTILLERY, FLAGPOLE, SIGN =======================
  {
    const ax = 15.5, az = -10.5;
    BX(6.2, 0.35, 3.8, concrete, ax, G0, az, K.root, 0.03);
    BX(5.4, 0.95, 3.0, granite, ax, G0+0.35, az, K.root, 0.04);
    BX(5.6, 0.12, 3.2, lime, ax, G0+1.3, az, K.root, 0.02);
    BX(0.05, 0.5, 1.0, bronze, ax+2.72, G0+0.55, az, K.root, 0.01);
    for(const [px,pz] of [[-3.6,-2.4],[0,-2.4],[3.6,-2.4],[3.6,2.4],[0,2.4],[-3.6,2.4]]) CY(0.07, 0.08, 0.7, 6, iron, ax+px, G0, az+pz);
    for(const [a,b] of [[[-3.6,-2.4],[0,-2.4]],[[0,-2.4],[3.6,-2.4]],[[3.6,-2.4],[3.6,2.4]],[[3.6,2.4],[0,2.4]],[[0,2.4],[-3.6,2.4]],[[-3.6,2.4],[-3.6,-2.4]]])
      beam([ax+a[0], G0+0.6, az+a[1]], [ax+b[0], G0+0.6, az+b[1]], 0.03, iron);
    // towed 105 mm howitzer
    const g = F(ax+0.4, az, 0.35, G0+1.42);
    for(const wz of [-0.95, 0.95]){
      const w = add(cyl(0.55, 0.55, 0.26, 14), rubber, 0, 0.55, wz, g); w.rotation.x = PI/2;
      const h = add(cyl(0.25, 0.25, 0.3, 8), gunD, 0, 0.55, wz, g); h.rotation.x = PI/2;
    }
    const ax1 = add(cyl(0.07, 0.07, 1.9, 8), gunD, 0, 0.55, 0, g); ax1.rotation.x = PI/2;
    BX(1.4, 0.45, 0.7, gunM, 0.1, 0.55, 0, g, 0.05);
    const sh = BX(0.06, 1.1, 2.1, gunM, 0.62, 0.55, 0, g, 0.01); sh.rotation.z = -0.12;
    for(const sz of [-1, 1]){
      beam([-0.3, 0.75, sz*0.25], [-3.0, 0.12, sz*0.95], 0.18, gunM, g);
      BX(0.12, 0.45, 0.5, gunD, -3.05, 0.0, sz*0.97, g, 0.01);
      beam([-0.2, 1.0, sz*0.3], [0.9, 1.45, sz*0.3], 0.08, gunD, g, true);
    }
    BX(0.9, 0.42, 0.5, gunD, 0.0, 1.0, 0, g, 0.04);
    beam([-0.5, 1.2, 0], [3.0, 1.95, 0], 0.075, gunM, g, true);
    beam([-0.2, 1.06, 0], [1.6, 1.44, 0], 0.09, gunD, g, true);
    beam([2.9, 1.93, 0], [3.25, 2.0, 0], 0.11, gunD, g, true);
    BX(0.45, 0.38, 0.4, gunD, -0.65, 1.0, 0, g, 0.04);
  }
  {
    const fx = 15.5, fz = 1.5;
    BX(2.8, 0.3, 2.8, granite, fx, G0, fz, K.root, 0.03);
    BX(1.4, 0.35, 1.4, lime, fx, G0+0.3, fz, K.root, 0.03);
    CY(0.06, 0.1, 13.0, 10, M(0xdcdcd6, {roughness:0.4, metalness:0.3}), fx, G0+0.65, fz);
    add(new THREE.SphereGeometry(0.17, 10, 8), mats.brass, fx, G0+13.8, fz);
    BX(2.9, 1.75, 0.04, team, fx+1.5, G0+11.75, fz, K.root, 0.005);
    BX(0.2, 0.08, 0.06, iron, fx+0.1, G0+1.6, fz, K.root, 0.005);
    for(const [dx,dz] of [[1.1,1.1],[-1.1,-1.1]]){ const sp = BX(0.25, 0.2, 0.25, dark, fx+dx, G0+0.3, fz+dz, K.root, 0.02); sp.rotation.y = PI/4; }
    for(const [dx,dz] of [[1.5,-1.5],[-1.5,1.5],[1.5,1.5],[-1.5,-1.5]]) shrub(fx+dx, fz+dz, 0.4);
  }
  {
    const sx = 19.9, sz = 4.4;
    BX(1.0, 0.45, 3.8, granite, sx, G0, sz, K.root, 0.03);
    BX(0.45, 1.5, 3.3, granite, sx, G0+0.45, sz, K.root, 0.04);
    BX(0.06, 0.85, 2.7, team, sx+0.24, G0+0.75, sz, K.root, 0.01);
    BX(0.6, 0.14, 3.5, lime, sx, G0+1.95, sz, K.root, 0.02);
    shrub(sx, sz-2.3, 0.45); shrub(sx, sz+2.3, 0.45);
  }

  // ======================= LAMPS, BENCHES, BINS, TREES =======================
  for(const x of [-9.2, -0.8]) lampPost(x, -4.55, PI/2, 0.16, 3.4);
  for(const x of [4.5, 11, 17]) lampPost(x, -3.25, PI/2, 0.16);
  for(const z of [0.0, 6.0]) lampPost(9.45, z, PI, 0.16);
  for(const z of [-1.0, 12.5]) lampPost(-12.15, z, 0, 0.16);
  for(const x of [9.15, 17.4]) lampPost(x, 16.05, PI/2, 0.16);
  lampPost(-7.5, 9.5, -PI/2, 0.16); lampPost(4.0, 9.5, -PI/2, 0.16);
  for(const x of [-10.5, 1.5, 6.5, 13.5]) bench(x, -5.3, PI, 0.16);
  for(const z of [1.5, 4.5]) bench(-12.4, z, PI/2, 0.16);
  bench(12.0, -3.0, 0, 0.16);
  for(const [x,z] of [[-9.8,-5.5],[3.0,-5.5],[-12.3,9.0],[9.0,9.4],[19.0,-3.0]]) bin(x, z, 0.16);
  for(const [x,z,s] of [[11.4,-14.6,1.1],[13.8,-15.5,0.9],[19.6,-15.0,1.15],[17.4,-15.6,0.8],
                         [11.3,0.6,1.0],[11.6,4.6,0.9],[19.3,-1.4,1.0],[20.6,0.4,0.85],[3.6,10.7,0.75],[6.9,10.7,0.8],
                         [13.0,-6.8,0.75],[-13.2,15.6,0.6],[8.5,-15.8,0.8]]) tree(x, z, s);

  // ======================= PERIMETER FENCE =======================
  const FX = 21.55, FZ = 16.6, FH = 2.2;
  function fenceRun(x0, z0, x1, z1, ox, oz){
    const Lr = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(Lr/2.5)), ux = (x1-x0)/Lr, uz = (z1-z0)/Lr;
    for(let i=0;i<=n;i++){
      const px = x0+ux*Lr*i/n, pz = z0+uz*Lr*i/n;
      CY(0.05, 0.05, FH, 6, fenceM, px, G0-0.02, pz);
      CY(0.07, 0.06, 0.08, 6, fenceM, px, G0+FH-0.02, pz);
      beam([px, G0+FH-0.05, pz], [px+ox*0.38, G0+FH+0.38, pz+oz*0.38], 0.03, fenceM);
    }
    for(const k of [0.16, 0.3]) beam([x0+ox*k, G0+FH+0.05+k, z0+oz*k], [x1+ox*k, G0+FH+0.05+k, z1+oz*k], 0.012, iron, K.root, true);
    for(let i=0;i<n;i++){
      const cx = x0 + ux*Lr*(i+0.5)/n, cz = z0 + uz*Lr*(i+0.5)/n, bl = Lr/n - 0.1;
      BX(Math.abs(ux) > 0.5 ? bl : 0.02, FH-0.3, Math.abs(ux) > 0.5 ? 0.02 : bl, chainM, cx, G0+0.12, cz, K.root, 0);
    }
    beam([x0, G0+FH-0.06, z0], [x1, G0+FH-0.06, z1], 0.035, fenceM, K.root, true);
    beam([x0, G0+0.2, z0], [x1, G0+0.2, z1], 0.02, fenceM, K.root, true);
  }
  fenceRun(-FX, -FZ, FX, -FZ, 0, -1);
  fenceRun(-FX, FZ, FX, FZ, 0, 1);
  fenceRun(-FX, -FZ, -FX, FZ, -1, 0);
  fenceRun(FX, -FZ, FX, -5.35, 1, 0);
  fenceRun(FX, -3.25, FX, 9.4, 1, 0);
  fenceRun(FX, 12.6, FX, FZ, 1, 0);
  // granite gate pillars with lamps
  for(const z of [-5.55, -3.05, 9.2, 12.8]){
    BX(0.6, 2.6, 0.6, granite, FX, G0, z, K.root, 0.03);
    BX(0.75, 0.15, 0.75, lime, FX, G0+2.6, z, K.root, 0.02);
    BX(0.28, 0.4, 0.28, dark, FX, G0+2.75, z, K.root, 0.02);
    BX(0.2, 0.3, 0.2, lamp, FX, G0+2.8, z, K.root, 0.01);
  }
  // pedestrian gate: iron leaf standing open against the fence line
  for(let i=0;i<5;i++) BX(0.04, 1.7, 0.04, iron, FX-0.35-i*0.22, G0+0.15, -5.2, K.root, 0.005);
  BX(1.15, 0.06, 0.05, iron, FX-0.78, G0+1.8, -5.2, K.root, 0.005);
  BX(1.15, 0.06, 0.05, iron, FX-0.78, G0+0.2, -5.2, K.root, 0.005);
  // ======================= EXTRA DETAIL =======================
  const concreteJ = paint(0x8e8b84);
  // sidewalk control joints
  for(let x=-13; x<21.4; x+=1.8) BX(0.05, 0.012, 1.8, concreteJ, x, 0.16, -4.3, K.root, 0);
  for(let z=-2.6; z<16; z+=1.8) BX(2.2, 0.012, 0.05, concreteJ, -13.1, 0.16, z, K.root, 0);
  for(let z=-2.6; z<9.5; z+=1.8) BX(1.6, 0.012, 0.05, concreteJ, 8.8, 0.16, z, K.root, 0);
  for(let x=-11.2; x<8.6; x+=1.8) BX(0.05, 0.012, 1.1, concreteJ, x, 0.16, 9.15, K.root, 0);
  // foundation beds with shrubs in the hall's front bays
  for(const [a,b] of [[-12.8,-8.2],[-1.8,2.8]]){
    BX(b-a, 0.1, 0.55, paint(0x4a3a2a), (a+b)/2, 0.15, -6.2, K.root, 0.01);
    for(const u of [a+0.6, (a+b)/2-1.0, (a+b)/2+1.0, b-0.6]) shrub(u, -6.2, 0.33, 0.2);
  }
  // basement windows in the rear plinth
  for(let i=0;i<10;i++){ if(i === 4) continue; const x = -17.6 + i*2.8; BX(1.0, 0.5, 0.05, glassD, x, 0.38, HZ0-0.17, K.root, 0.005); BX(1.2, 0.1, 0.1, lime, x, 0.28, HZ0-0.18, K.root, 0.01); }
  // upper buttress stages with pinnacles above the parapet (rear + front)
  const pin = (x, z) => {
    BX(0.5, 2.5, 0.42, granite, x, G0+10.05, z, K.root, 0.03);
    BX(0.55, 1.05, 0.55, granite, x, HTOP+0.05, z, K.root, 0.03);
    CY(0, 0.32, 1.1, 4, lime, x, HTOP+1.1, z).rotation.y = PI/4;
  };
  for(let i=0;i<9;i++) pin(-16.2 + i*2.8, HZ0-0.3);
  pin(-10.5, HZ1+0.3); pin(0.5, HZ1+0.3);
  // gatehouse string courses
  for(const y of [4.6, 10.6]) BX(6.2, 0.2, 9.2, lime, GX, y, -9.5, K.root, 0.02);
  // lightning rods on tower pinnacles, weathervanes on the turret caps
  for(const cx of [-16, 6]) for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) CY(0.015, 0.015, 0.9, 4, iron, cx+sx*2.95, TOP_T+2.9, -9+sz*2.95);
  for(const tx of [-8.05, -1.95]){ CY(0.02, 0.02, 1.0, 4, iron, tx, 21.25, -5.1); BX(0.6, 0.12, 0.03, iron, tx+0.1, 21.85, -5.1, K.root, 0.005); }
  // ceremonial cannons flanking the gate steps
  for(const sx of [-1, 1]){
    const cx = GX + sx*3.4, cz = -4.6, g = F(cx, cz, PI/2 - sx*0.2, 0.16);
    BX(1.2, 0.35, 0.5, paint(0x3b2f24), 0, 0.3, 0, g, 0.03);
    for(const wz of [-0.32, 0.32]){ const w = add(cyl(0.38, 0.38, 0.08, 12), paint(0x3b2f24), 0.15, 0.38, wz, g); w.rotation.x = PI/2; }
    beam([-0.7, 0.62, 0], [1.0, 0.74, 0], 0.13, iron, g, true);
    add(new THREE.SphereGeometry(0.17, 8, 6), iron, -0.75, 0.62, 0, g);
  }
  // wing: sunshade blades on the curtain wall, fins at the end windows, penthouse, scuppers
  for(const y of [6.45, 9.0]){
    BX(0.6, 0.06, 15.4, panelM, WX1+0.42, y, 6.15, K.root, 0.01);
    for(let i=0;i<=10;i++) BX(0.6, 0.18, 0.05, mull, WX1+0.42, y-0.12, -1.55+i*1.54, K.root, 0.005);
  }
  for(const [fz,sgn,ys] of [[WZ1, 1, [1.3,4.6,7.9]], [WZ0, -1, [4.6,7.9]]]) for(const y of ys) for(const x of [-19.8, -17.6, -15.4]){
    for(const dx of [-0.95, 0.95]) BX(0.08, 2.0, 0.45, precastD, x+dx*sgn, y-0.25, fz+sgn*0.22, K.root, 0.01);
  }
  BX(3.0, 2.2, 2.6, precastD, -18.6, RY, 3.0, K.root, 0.04);
  for(let k=0;k<4;k++) BX(0.05, 0.08, 2.0, mull, -17.08, RY+0.5+k*0.35, 3.0, K.root, 0.005);
  BX(3.2, 0.15, 2.8, precast, -18.6, RY+2.2, 3.0, K.root, 0.02);
  BX(0.9, 1.9, 0.05, paint(0x5d6267), -19.2, RY, 1.68, K.root, 0.005);
  for(const z of [-1.5, 6.15, 13.8]){ BX(0.3, 0.2, 0.25, precastD, WX0-0.12, 9.9, z, K.root, 0.02); CY(0.06, 0.06, 9.8, 6, panelM, WX0-0.12, G0, z); }
  for(const z of [0.5, 11.5]) BX(0.15, 0.2, 0.35, lamp, WX0-0.08, 3.0, z, K.root, 0.01);
  // utility pole with transformer by the wing's north end
  {
    const ux = -13.4, uz = 16.25;
    CY(0.13, 0.16, 9.0, 8, bark, ux, G0, uz);
    BX(2.2, 0.14, 0.14, bark, ux, G0+8.4, uz, K.root, 0.01);
    for(const dx of [-0.95, 0, 0.95]) CY(0.05, 0.06, 0.25, 6, white, ux+dx, G0+8.54, uz);
    BX(0.12, 0.6, 0.12, steel, ux, G0+6.5, uz-0.2, K.root, 0.01);
    CY(0.3, 0.3, 0.9, 10, paint(0x7e8488), ux, G0+6.4, uz-0.48);
  }
  // signs, hydrants, crosswalk, speed bump
  const signPost = (x, z, ry, plate, w=0.6, h=0.45, ht=2.2) => { const g = F(x, z, ry, 0.16); CY(0.035, 0.035, ht, 6, steel, 0, 0, 0, g); BX(w, h, 0.04, plate, 0, ht-h, 0.05, g, 0.005); };
  for(const x of [7.775, 10.525, 13.275, 16.025]) signPost(x, 16.2, PI, paint(0x2a4f8a), 0.45, 0.6, 1.9);
  signPost(21.0, 13.4, PI/2, red, 0.62, 0.62, 2.1);
  signPost(9.2, -5.6, 0, paint(0x2f5a36), 1.2, 0.5, 2.0); signPost(-12.2, -3.0, PI/2, paint(0x2f5a36), 1.2, 0.5, 2.0);
  signPost(5.8, 9.9, 0, paint(0x2f5a36), 1.2, 0.5, 2.0);
  const hyd = (x, z) => { CY(0.13, 0.15, 0.6, 8, red, x, G0, z); CY(0.15, 0.12, 0.12, 8, red, x, G0+0.6, z); const n = add(cyl(0.06, 0.06, 0.45, 6), red, x, G0+0.42, z); n.rotation.x = PI/2; };
  hyd(12.4, -5.6); hyd(-12.1, 11.6); hyd(10.0, 5.6);
  for(let k=0;k<6;k++) BX(0.4, 0.02, 2.0, white, 10.0+k*0.75, PY, 10.5, K.root, 0.005);
  BX(0.4, 0.07, 3.0, yellow, 18.4, 0.14, 10.5, K.root, 0.02);
  // picnic tables on the lawn
  const picnic = (x, z) => {
    const g = F(x, z, 0.3, G0), wood = paint(0x7a5a3a);
    BX(1.8, 0.06, 0.75, wood, 0, 0.72, 0, g, 0.01);
    for(const s of [-0.62, 0.62]) BX(1.8, 0.05, 0.3, wood, 0, 0.42, s, g, 0.01);
    for(const u of [-0.7, 0.7]) BX(0.08, 0.72, 1.5, wood, u, 0, 0, g, 0.01);
  };
  picnic(13.2, -1.0); picnic(13.4, 4.0);
  // spectators on the bleachers
  for(let t=0;t<3;t++) for(let k=0;k<4;k++){
    const x = 9.6 + t*0.6, z = -1.0 + k*1.8 + t*0.4, y = 0.16+0.47+t*0.38, g = F(x, z, -PI/2, y);
    BX(0.36, 0.55, 0.3, [paint(0x7a3b2e), paint(0x3d5a80), paint(0xc9b48a), paint(0x4e6b3a)][(t+k)%4], 0, 0, -0.06, g, 0.04);
    BX(0.2, 0.24, 0.22, skins[(t*2+k)%4], 0, 0.55, -0.06, g, 0.04);
    BX(0.32, 0.18, 0.42, paint(0x30343a), 0, -0.02, 0.25, g, 0.03);
  }
  // cadets on the walks and sentries at the gate
  for(const [x,z,ry] of [[3.0,-4.6,PI/2],[3.0,-4.0,PI/2],[14.5,-4.3,-PI/2],[-13.4,3.0,0],[-12.8,3.2,0],[-13.2,12.0,PI],
                          [8.7,2.0,PI],[-6.0,-4.3,PI/2],[18.0,-4.0,-PI/2],[-4.0,-3.9,0]]) cadet(x, z, ry, 0.16, paint(0x2e3a4c), skins[Math.floor(rnd()*4)]);
  for(const z of [10.2, 12.0]) cadet(20.2, z, PI/2, 0.16, paint(0x3e4a33), skins[1]);
  // range extras
  BX(1.6, 0.6, 0.05, paint(0x2f5a36), -2.0, 2.6, RZ0-0.04, K.root, 0.005);
  for(const x of [-8.2, 4.2]) BX(0.25, 0.18, 0.15, lamp, x, 3.0, RZ1+0.08, K.root, 0.01);
  // ======================= EXTRA DETAIL 2 =======================
  // slate course lines on both roof slopes
  {
    const ang = Math.atan2(4.1, 4.25);
    for(let k=1;k<=7;k++){
      const t = k/8, y = HTOP + 4.1*t + 0.03;
      const a = BX(27.3, 0.04, 0.14, slateD, -5, y-0.02, -6.8-4.25*t+0.02, K.root, 0); a.rotation.x = -ang;
      const b = BX(27.3, 0.04, 0.14, slateD, -5, y-0.02, -15.3+4.25*t-0.02, K.root, 0); b.rotation.x = ang;
    }
  }
  // front-slope dormers
  for(const dx of [-10.6, 0.6]){
    BX(1.2, 1.3, 1.4, slate, dx, 13.0, -7.9, K.root, 0.03);
    frustum([[dx-0.75,-8.65],[dx+0.75,-8.65],[dx+0.75,-7.15],[dx-0.75,-7.15]], [[dx,-8.65],[dx,-8.65],[dx,-7.15],[dx,-7.15]], 14.3, 15.0, slateD);
    BX(0.8, 0.8, 0.06, dark, dx, 13.25, -7.17, K.root, 0.01);
    for(let k=0;k<3;k++) BX(0.82, 0.05, 0.1, lime, dx, 13.4+k*0.25, -7.13, K.root, 0.005);
  }
  // arrow slits in the tower merlons
  for(const cx of [-16, 6]){
    for(const z of [-6, -12]) for(let i=0;i<5;i++){ const x = cx-3 + (i+0.5)*6/5; BX(0.1, 0.45, 0.05, dark, x, TOP_T+0.1, z + (z>-9 ? -0.01 : 0.01), K.root, 0.005); }
    for(const x of [cx-3, cx+3]) for(let i=0;i<5;i++){ const z = -12 + (i+0.5)*6/5; BX(0.05, 0.45, 0.1, dark, x + (x>cx ? -0.01 : 0.01), TOP_T+0.1, z, K.root, 0.005); }
  }
  // rear service door with canopy and steps
  BX(1.2, 2.3, 0.06, team, -6.4, 0.95, HZ0-0.2, K.root, 0.005);
  BX(1.6, 2.6, 0.08, lime, -6.4, 0.9, HZ0-0.15, K.root, 0.01);
  BX(1.7, 0.12, 0.9, slateD, -6.4, 3.5, HZ0-0.45, K.root, 0.01);
  for(const dx of [-0.7, 0.7]) beam([-6.4+dx, 3.0, HZ0-0.05], [-6.4+dx, 3.5, HZ0-0.85], 0.06, iron);
  for(let i=0;i<3;i++) BX(1.5, 0.28*(i+1), 0.3, granite, -6.4, G0, HZ0-1.0+i*0.28, K.root, 0.02);
  // standing-seam ribs on the range roof
  for(let x=RX0+0.2; x<RX1; x+=0.62) BX(0.05, 0.06, 3.9, seam, x, G0+4.35, (RZ0+RZ1)/2, K.root, 0.005);
  // team banners on the main walk lamp posts
  for(const x of [4.5, 11, 17]){
    for(const y of [2.4, 3.9]) BX(0.05, 0.05, 0.5, iron, x, y, -3.0, K.root, 0.005);
    BX(0.04, 1.5, 0.45, team, x, 2.4, -2.93, K.root, 0.005);
  }
  for(const x of [-9.2, -0.8]){
    for(const y of [1.6, 3.0]) BX(0.5, 0.05, 0.05, iron, x+0.25, y, -4.55, K.root, 0.005);
    BX(0.45, 1.4, 0.04, team, x+0.32, 1.6, -4.55-0.04, K.root, 0.005);
  }
  // hedges inside the front fence
  for(const [z0,z1] of [[-15.5,-12.0],[-9.0,-6.2],[-2.6,0.6],[2.6,5.6]]){
    BX(0.9, 0.9, z1-z0, leaf3, 20.8, G0, (z0+z1)/2, K.root, 0.2);
    ico(0.5, leaf2, 20.8, G0+0.95, (z0+z1)/2, K.root, 0.6);
  }
  // vehicle gate leaf rolled back along the fence line
  {
    const gx = FX - 0.25, z0 = 12.95, len = 3.0;
    BX(0.06, 0.06, len, iron, gx, G0+1.8, z0+len/2, K.root, 0.005);
    BX(0.06, 0.06, len, iron, gx, G0+0.25, z0+len/2, K.root, 0.005);
    for(let i=0;i<=8;i++) BX(0.04, 1.6, 0.04, iron, gx, G0+0.23, z0+i*len/8, K.root, 0.005);
    BX(0.05, 0.5, len, team, gx-0.03, G0+1.2, z0+len/2, K.root, 0.005);
    for(const z of [z0+0.3, z0+len-0.3]) CY(0.07, 0.07, 0.12, 8, rubber, gx, G0, z);
  }
  // planters at the wing entrance, roof walk pads
  for(const z of [3.2, 9.1]){ BX(0.8, 0.6, 0.8, precastD, -12.6, 0.16, z, K.root, 0.03); shrub(-12.6, z, 0.38, 0.76); }
  for(let k=0;k<6;k++) BX(0.7, 0.04, 0.7, concrete, -16.6, RY, -1.0+k*1.0, K.root, 0.005);
  // memorial wall near the flagpole
  BX(3.4, 0.25, 0.9, concrete, 16.7, G0, 4.6, K.root, 0.02);
  BX(3.0, 1.1, 0.35, graniteD, 16.7, G0+0.25, 4.6, K.root, 0.03);
  BX(3.2, 0.1, 0.45, lime, 16.7, G0+1.35, 4.6, K.root, 0.01);
  for(const dx of [-1.9, 1.9]){ CY(0.22, 0.16, 0.6, 8, bronze, 16.7+dx, G0+0.25, 4.6); }
  BX(2.2, 0.5, 0.04, bronze, 16.7, G0+0.55, 4.6-0.19, K.root, 0.005);
  // bollards at the pedestrian gate, more bins, officers seated on the stand
  for(const z of [-4.9, -4.3, -3.7]) bollard(20.9, z, 0.16);
  for(const [x,z] of [[-12.4,6.2],[4.8,9.6],[13.0,-5.6]]) bin(x, z, 0.16);
  for(const x of [SX-3, SX-2, SX+2, SX+3]){
    const g = F(x, 10.4, PI, ST+0.45);
    BX(0.4, 0.55, 0.3, paint(0x2b3e2e), 0, 0, -0.1, g, 0.04);
    BX(0.2, 0.24, 0.22, skins[Math.floor(rnd()*4)], 0, 0.55, -0.1, g, 0.04);
    BX(0.34, 0.16, 0.4, paint(0x262a30), 0, 0, 0.22, g, 0.03);
  }
  // cadets heading to the simulation wing and on the lawn
  for(const [x,z,ry] of [[-12.6,5.6,-PI/2],[-12.9,6.6,-PI/2],[12.6,1.8,0.3],[13.2,2.4,0.3],[10.4,-6.4,PI],[16.8,-4.5,-PI/2]])
    cadet(x, z, ry, (x > 9.6 && (z < -5.2 || z > -3.4)) ? G0 : 0.16, paint(0x2e3a4c), skins[Math.floor(rnd()*4)]);
  // extra trees
  for(const [x,z,s] of [[20.0,-11.0,0.8],[16.5,-14.6,0.7]]) tree(x, z, s);
  // ======================= EXTRA DETAIL 3 =======================
  // ridge finials along the slate roof
  for(let x=-17.6; x<8; x+=2.2){ if(x > -8.4 && x < -1.6) continue; BX(0.16, 0.4, 0.16, slateD, x, 16.62, -11.05, K.root, 0.02); CY(0, 0.1, 0.3, 4, slateD, x, 17.02, -11.05); }
  // colour guard on the north walk: two team banners carried between four cadets
  for(let k=0;k<4;k++){
    const x = -9.6 + k*1.0;
    cadet(x, 9.15, PI/2, 0.16, paint(0x2b3e2e), skins[k%4]);
    if(k === 1 || k === 2){
      CY(0.025, 0.025, 3.0, 6, iron, x+0.18, 0.5, 9.15);
      BX(0.03, 0.75, 1.0, team, x+0.18, 2.7, 9.15+0.52, K.root, 0.005);
      add(new THREE.SphereGeometry(0.06, 6, 4), mats.brass, x+0.18, 3.52, 9.15);
    }
  }
  // more spectators on the top row
  for(let k=0;k<4;k++){
    const t = 3, x = 9.6 + t*0.6, z = -0.4 + k*1.7, y = 0.16+0.47+t*0.38, g = F(x, z, -PI/2, y);
    BX(0.36, 0.55, 0.3, [paint(0x5a2e5e), paint(0x2e5e5a), paint(0x9a8f7a), paint(0x6e2e2e)][k], 0, 0, -0.06, g, 0.04);
    BX(0.2, 0.24, 0.22, skins[(k+1)%4], 0, 0.55, -0.06, g, 0.04);
    BX(0.32, 0.18, 0.42, paint(0x30343a), 0, -0.02, 0.25, g, 0.03);
  }
  // shrubs round the artillery plinth and at the wing link
  for(const [x,z] of [[12.6,-12.0],[12.6,-9.0],[18.4,-12.0],[18.4,-9.0],[-19.6,-3.3],[-15.6,-3.3]]) shrub(x, z, 0.42);
  // team banners on the east-walk lamps
  for(const z of [0.0, 6.0]){
    for(const y of [2.4, 3.9]) BX(0.5, 0.05, 0.05, iron, 9.45+0.25, y, z, K.root, 0.005);
    BX(0.45, 1.5, 0.04, team, 9.45+0.32, 2.4, z+0.04, K.root, 0.005);
  }
  // a few more benches, bins and shrubs
  bench(-12.4, 13.5, PI/2, 0.16); bench(9.0, -1.0, -PI/2, 0.16);
  bin(-12.3, 14.6, 0.16); bin(8.9, 7.4, 0.16);
  for(const [x,z] of [[19.6,6.2],[21.0,6.1],[19.5,-5.9],[11.0,-5.9]]) shrub(x, z, 0.4);
  picnic(11.0, 2.4);
  // path from the east tower door to the main walk
  BX(2.0, 0.06, 1.3, concrete, 10.1, 0.1, -9.0, K.root, 0.01);
  BX(1.0, 0.06, 4.4, concrete, 10.8, 0.1, -7.45, K.root, 0.01);
  for(const z of [-8.3, -7.0, -5.8]) BX(1.0, 0.012, 0.05, concreteJ, 10.8, 0.16, z, K.root, 0);
  BX(0.05, 0.012, 1.3, concreteJ, 10.4, 0.16, -9.0, K.root, 0);
  lampPost(11.65, -6.6, PI, G0, 3.8);
  shrub(9.6, -10.4, 0.42); shrub(9.6, -7.6, 0.42); shrub(10.8, -10.1, 0.35);
  shrub(-6.4+1.2, -16.2, 0.35); shrub(-6.4-1.2, -16.2, 0.35);
}});
