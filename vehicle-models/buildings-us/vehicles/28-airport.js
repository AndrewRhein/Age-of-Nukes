// Airfield — US Air Force flight-line corner: arched hangar, hardened aircraft shelter,
// control tower, radome, apron with markings, ground support vehicles and a security fence.
registerVehicle({ id:'airport', name:'Airfield', nation:'United States', role:'Builds and rearms fixed-wing aircraft', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const PI = Math.PI;
  const Y0 = 0.2;                      // top of the apron slab

  // ---------- materials ----------
  const concrete = paint(0xa4a6a5), concreteDk = paint(0x8d8f8e), joint = M(0x6f6c66);
  const asphalt = paint(0x3e4043);
  const yellow = M(0xe3b520, {roughness:0.7}), blackLine = M(0x1e1e1e), white = M(0xf0efe8, {roughness:0.7});
  const red = M(0xb3281e, {roughness:0.6}), orange = M(0xe8691c, {roughness:0.7});
  const siding = paint(0xcbbd9a), sidingDk = paint(0xb7a985), trim = paint(0x6e5640), roofMetal = paint(0xa7acae);
  const roofRib = paint(0x8f9497), interior = paint(0x5d6063), floorIn = paint(0x7d8084);
  const hasConc = paint(0xa9a59b), hasDoor = paint(0x7f8378), steelP = paint(0x6c7173);
  const towerWall = paint(0xd2c6a6), towerTrim = paint(0x5e4a37), frameM = M(0x2b2d2f, {roughness:0.6});
  const glass = mats.glass, glassLt = M(0x8fb3c4, {roughness:0.3}), lamp = mats.lamp;
  const galv = M(0x8d9294, {roughness:0.55}), galvDk = M(0x6a6f71, {roughness:0.6});
  const fenceFab = M(0x8f9495, {roughness:0.6, transparent:true, opacity:0.42, side:THREE.DoubleSide});
  const olive = paint(0x4b5337), oliveDk = paint(0x3a4129), tug = paint(0xd6a41a), lime = paint(0xc3cb2c);
  const rubber = mats.rubber, dark = mats.dark, steel = mats.steel, team = mats.team;
  const bombG = paint(0x535a3c), radome = paint(0xeeeeea), greenL = M(0x2fbf4a, {emissive:new THREE.Color(0x0a3a12)});
  const blueL = M(0x2c56d8, {emissive:new THREE.Color(0x0a1850)}), redL = M(0xd8261c, {emissive:new THREE.Color(0x400808)});

  // ---------- helpers ----------
  const B = (m, x0,x1, y0,y1, z0,z1, bev=0.03, p) => add(box(x1-x0, y1-y0, z1-z0, bev), m, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, p);
  const CY = (m, r, y0,y1, x,z, seg=12, p, rt) => add(cyl(rt===undefined?r:rt, r, y1-y0, seg), m, x, (y0+y1)/2, z, p);
  const CX = (m, r, x0,x1, y,z, seg=12, p) => { const o = add(cyl(r,r,x1-x0,seg), m, (x0+x1)/2, y, z, p); o.rotation.z = PI/2; return o; };
  const CZ = (m, r, z0,z1, x,y, seg=12, p) => { const o = add(cyl(r,r,z1-z0,seg), m, x, y, (z0+z1)/2, p); o.rotation.x = PI/2; return o; };
  // flat strip on the ground between two plan points
  const strip = (m, ax,az, bx,bz, w, y0, y1, p) => { const dx=bx-ax, dz=bz-az, L=Math.hypot(dx,dz);
    const o = add(new THREE.BoxGeometry(L, y1-y0, w), m, (ax+bx)/2, (y0+y1)/2, (az+bz)/2, p); o.rotation.y = -Math.atan2(dz,dx); return o; };
  // round rod between two 3D points
  const UP = new THREE.Vector3(0,1,0);
  const rod = (m, a, b, r, seg=6, p) => { const v = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = v.length();
    const o = add(cyl(r, r, L, seg), m, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p); o.quaternion.setFromUnitVectors(UP, v.normalize()); return o; };
  // square bar between two 3D points
  const bar = (m, a, b, t, p) => { const v = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = v.length();
    const o = add(new THREE.BoxGeometry(t, L, t), m, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p); o.quaternion.setFromUnitVectors(UP, v.normalize()); return o; };
  const shapeMesh = (pts, depth, m, p, holes) => { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1])));
    (holes||[]).forEach(h => s.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(q[0], q[1])))));
    return add(new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:false, curveSegments:1}), m, 0,0,0, p); };
  const keepOut = [];   // rectangles where ground props must not go
  const free = (x,z) => !keepOut.some(r => x>r[0] && x<r[1] && z>r[2] && z<r[3]);

  // =====================================================================
  // LOT: concrete apron slab with joints, asphalt shoulder at the front
  // =====================================================================
  const slab = B(concrete, -25,25, 0,Y0, -20,20, 0.05); slab.name = 'apron slab';
  B(asphalt, 23.2,25, Y0,Y0+0.01, -19.4,19.4, 0.004);           // asphalt shoulder strip
  for(let x=-5; x<=20; x+=5) strip(joint, x,-19.5, x,19.5, 0.07, Y0, Y0+0.012);
  for(let z=-15; z<=15; z+=5) strip(joint, -6.2,z, 23.1,z, 0.07, Y0, Y0+0.012);

  // =====================================================================
  // HANGAR: arched (barrel) roof on low walls, big sliding doors facing +X
  // =====================================================================
  const HX0 = -23, HLEN = 16.6, HZ = -7.5, HR = 11, HWALL = 5.0, HT = 0.35;
  const HX1 = HX0 + HLEN;                       // front face x = -6.4
  const HG = group(HX0, Y0, HZ); HG.rotation.y = PI/2;   // local z → world +x, local x(u) → world -z
  const arc = (r, n, a0=PI, a1=0) => { const o=[]; for(let i=0;i<=n;i++){ const a = a0+(a1-a0)*i/n; o.push([r*Math.cos(a), HWALL + r*Math.sin(a)]); } return o; };
  // roof shell (half annulus)
  const shellPts = arc(HR, 32).concat(arc(HR-HT, 32, 0, PI));
  const roof = shapeMesh(shellPts, HLEN, roofMetal, HG); roof.name = 'hangar roof';
  // side walls
  B(siding, HX0, HX1, Y0, Y0+HWALL+0.05, HZ+HR-HT, HZ+HR, 0.02);   // world z = HZ+u ... both sides
  B(siding, HX0, HX1, Y0, Y0+HWALL+0.05, HZ-HR, HZ-HR+HT, 0.02);
  // back gable (solid profile)
  const fullProf = [[-HR,0]].concat(arc(HR, 32)).concat([[HR,0]]);
  const back = shapeMesh(fullProf, HT, siding, HG); back.name = 'hangar back wall';
  // front gable with the door notch
  const DW = 9, DH = 10;                            // door half-width, height
  const frontProf = [[-HR,0]].concat(arc(HR, 32)).concat([[HR,0],[DW,0],[DW,DH],[-DW,DH],[-DW,0]]);
  const front = shapeMesh(frontProf, HT, siding, HG); front.position.z = HLEN-HT;

  // =====================================================================
  // HARDENED AIRCRAFT SHELTER: concrete arch, flat headwall, blast doors
  // =====================================================================
  const SX0 = -23, SX1 = -8.0, SZ = 12.25, SA = 6.25, SB = 7.2, ST = 0.7;
  const SG = group(SX0, Y0, SZ); SG.rotation.y = PI/2;
  const ell = (a, b, n, a0=PI, a1=0) => { const o=[]; for(let i=0;i<=n;i++){ const t = a0+(a1-a0)*i/n; o.push([a*Math.cos(t), b*Math.sin(t)]); } return o; };
  const sShell = shapeMesh(ell(SA, SB, 28).concat(ell(SA-ST, SB-ST, 28, 0, PI)), SX1-SX0, hasConc, SG); sShell.name = 'shelter arch';
  shapeMesh([[-SA,0]].concat(ell(SA,SB,28)).concat([[SA,0]]), 0.8, hasConc, SG);          // rear wall
  // headwall (flat front face) with door opening
  B(hasConc, SX1-0.4, SX1+0.6, Y0, Y0+7.9, SZ-6.8, SZ-5.25, 0.05);
  B(hasConc, SX1-0.4, SX1+0.6, Y0, Y0+7.9, SZ+5.25, SZ+6.8, 0.05);
  B(hasConc, SX1-0.4, SX1+0.6, Y0+6.2, Y0+7.9, SZ-5.3, SZ+5.3, 0.05);

  // =====================================================================
  // CONTROL TOWER
  // =====================================================================
  const TX = 17.5, TZ = 15;
  B(towerWall, 14, 21, Y0, Y0+4.0, 11.5, 18.5, 0.05);                       // base building
  B(towerWall, TX-1.8, TX+1.8, Y0+4.0, Y0+12.8, TZ-1.8, TZ+1.8, 0.04);      // shaft
  B(concreteDk, TX-3.3, TX+3.3, Y0+12.6, Y0+13.0, TZ-3.3, TZ+3.3, 0.04);    // catwalk slab
  const sq = (h) => [[TX-h,TZ-h],[TX+h,TZ-h],[TX+h,TZ+h],[TX-h,TZ+h]];
  K.frustum(sq(2.3), sq(2.45), Y0+13.0, Y0+13.6, team);                    // team band sill
  K.frustum(sq(2.45), sq(2.95), Y0+13.6, Y0+15.8, glass);                   // sloped glass cab
  B(white, TX-3.2, TX+3.2, Y0+15.8, Y0+16.25, TZ-3.2, TZ+3.2, 0.05);        // cab roof

  // =====================================================================
  // RADAR DOME on a lattice tower
  // =====================================================================
  const RX = 19.5, RZ = -15.5, RH = 6.0;
  for(const sx of [-1,1]) for(const sz of [-1,1]) bar(galv, [RX+sx*1.8, Y0, RZ+sz*1.8], [RX+sx*1.4, Y0+RH, RZ+sz*1.4], 0.14);
  B(galvDk, RX-1.9, RX+1.9, Y0+RH, Y0+RH+0.25, RZ-1.9, RZ+1.9, 0.03);
  CY(galvDk, 1.0, Y0+RH+0.25, Y0+RH+0.75, RX, RZ, 16);
  add(new THREE.SphereGeometry(2.1, 20, 14), radome, RX, Y0+RH+2.6, RZ);
  // ---------- hangar detail ----------
  const archY = u => Y0 + HWALL + Math.sqrt(Math.max(0, HR*HR - u*u));     // outer roof height at offset u
  // corrugation ribs on both long walls
  for(let x = HX0+0.4; x < HX1-0.2; x += 0.6) for(const sd of [-1,1]){
    const zf = HZ + sd*(HR+0.02);
    B(sidingDk, x-0.05, x+0.05, Y0+0.35, Y0+HWALL-0.05, zf-0.03, zf+0.03, 0.005);
  }
  // concrete plinth along the walls
  for(const sd of [-1,1]) B(concreteDk, HX0-0.05, HX1, Y0, Y0+0.35, HZ+sd*HR-0.12, HZ+sd*HR+0.12, 0.02);
  B(concreteDk, HX0-0.12, HX0+0.05, Y0, Y0+0.35, HZ-HR-0.1, HZ+HR+0.1, 0.02);
  // standing-seam ribs over the arch
  for(let k=0; k<=16; k++){
    const t = new THREE.Mesh(new THREE.TorusGeometry(HR+0.02, 0.06, 4, 32, PI), roofRib);
    t.position.set(0, HWALL, Math.min(HLEN-0.08, 0.08 + k*(HLEN-0.16)/16)); t.castShadow = t.receiveShadow = true; HG.add(t);
  }
  // roof band (team colour, segmented) and skylight strips, both sides
  const roofBox = (ang, r, w, th, z0, z1, m) => { const o = add(new THREE.BoxGeometry(w, th, z1-z0), m, r*Math.cos(ang), HWALL + r*Math.sin(ang), (z0+z1)/2, HG); o.rotation.z = ang - PI/2; return o; };
  for(const ang of [0.62, PI-0.62]) for(let z=0.6; z<HLEN-0.6; z+=2.6) roofBox(ang, HR+0.1, 1.3, 0.06, z, Math.min(z+2.1, HLEN-0.4), team);
  for(const ang of [1.08, PI-1.08]) for(let z=1.1; z<HLEN-1.2; z+=3.0) roofBox(ang, HR+0.07, 0.9, 0.05, z, z+2.2, glassLt);
  // ridge cap along the crown + turbine vents + lightning rods
  roofBox(PI/2, HR+0.1, 0.7, 0.14, 0.3, HLEN-0.3, roofRib);
  for(let x = HX0+2.5; x < HX1-1; x += 3.2){
    CY(galvDk, 0.32, Y0+HWALL+HR+0.1, Y0+HWALL+HR+0.45, x, HZ, 12);
    CY(galv, 0.42, Y0+HWALL+HR+0.45, Y0+HWALL+HR+0.95, x, HZ, 10);
    add(new THREE.SphereGeometry(0.42, 10, 5, 0, PI*2, 0, PI/2), galv, x, Y0+HWALL+HR+0.95, HZ);
  }
  for(const x of [HX0+0.9, HX0+HLEN/2, HX1-0.9]) { CY(steel, 0.025, Y0+HWALL+HR+0.15, Y0+HWALL+HR+1.3, x, HZ, 5); add(new THREE.SphereGeometry(0.05, 6, 4), steel, x, Y0+HWALL+HR+1.32, HZ); }
  // gutters and downpipes
  for(const sd of [-1,1]){
    const zg = HZ + sd*(HR+0.12);
    B(trim, HX0-0.05, HX1+0.05, Y0+HWALL-0.12, Y0+HWALL+0.08, zg-0.12, zg+0.12, 0.02);
    for(const x of [HX0+0.35, HX0+HLEN/2, HX1-0.35]) { CY(trim, 0.07, Y0+0.3, Y0+HWALL-0.1, x, zg, 8); B(trim, x-0.12, x+0.12, Y0+0.2, Y0+0.32, zg-0.1, zg+0.25, 0.02); }
  }
  // team fascia band under the eaves, segmented, both long sides
  for(const sd of [-1,1]) for(let x = HX0+0.5; x < HX1-0.6; x += 2.4)
    B(team, x, Math.min(x+2.0, HX1-0.4), Y0+HWALL-0.75, Y0+HWALL-0.25, HZ+sd*(HR+0.03)-0.04, HZ+sd*(HR+0.03)+0.04, 0.01);
  // side windows with frames and sills
  for(const sd of [-1,1]) for(const x of [HX0+2.2, HX0+5.4, HX0+11.2, HX0+14.4]){
    const zf = HZ + sd*(HR+0.06);
    B(glass, x-0.8, x+0.8, Y0+2.5, Y0+3.5, zf-0.03, zf+0.03, 0.005);
    B(frameM, x-0.9, x+0.9, Y0+3.5, Y0+3.6, zf-0.06, zf+0.06, 0.005);
    B(frameM, x-0.9, x-0.8, Y0+2.5, Y0+3.5, zf-0.06, zf+0.06, 0.005);
    B(frameM, x+0.8, x+0.9, Y0+2.5, Y0+3.5, zf-0.06, zf+0.06, 0.005);
    B(frameM, x-0.03, x+0.03, Y0+2.5, Y0+3.5, zf-0.06, zf+0.06, 0.005);
    B(concreteDk, x-0.95, x+0.95, Y0+2.38, Y0+2.5, zf-0.06+sd*0.06, zf+0.06+sd*0.06, 0.01);
  }
  // personnel doors with canopies and wall lights on the long walls
  for(const sd of [-1,1]){
    const zf = HZ + sd*(HR+0.03), x = HX0+8.3;
    B(trim, x-0.6, x+0.6, Y0, Y0+2.25, zf-0.05, zf+0.05, 0.01);
    B(steelP, x-0.5, x+0.5, Y0, Y0+2.15, zf-0.07, zf+0.07, 0.01);
    B(galv, x+0.28, x+0.4, Y0+1.0, Y0+1.06, zf-0.12, zf+0.12, 0.005);
    B(trim, x-0.85, x+0.85, Y0+2.45, Y0+2.6, zf - (sd<0?1.1:0), zf + (sd>0?1.1:0), 0.02);
    for(const xx of [x-0.75, x+0.75]) bar(steel, [xx, Y0+2.47, zf + sd*1.0], [xx, Y0+3.4, zf + sd*0.02], 0.04);
    B(dark, x-0.12, x+0.12, Y0+2.8, Y0+3.05, zf-0.1, zf+0.1, 0.01); B(lamp, x-0.1, x+0.1, Y0+2.76, Y0+2.8, zf - 0.09, zf + 0.09, 0.005);
    B(concreteDk, x-0.8, x+0.8, Y0, Y0+0.15, zf - (sd<0?1.0:0), zf + (sd>0?1.0:0), 0.02);   // stoop
  }
  // back wall: door, louvres, condenser units
  B(steelP, HX0-0.07, HX0, Y0, Y0+2.15, HZ+3.2, HZ+4.2, 0.01);
  B(trim, HX0-0.05, HX0+0.02, Y0, Y0+2.25, HZ+3.1, HZ+4.3, 0.01);
  for(const z of [HZ-6, HZ-3]) { B(galvDk, HX0-0.08, HX0, Y0+6.5, Y0+7.7, z-0.7, z+0.7, 0.01);
    for(let y=Y0+6.62; y<Y0+7.62; y+=0.18) B(galv, HX0-0.14, HX0-0.06, y, y+0.06, z-0.65, z+0.65, 0.005); }
  for(const z of [HZ-5.0, HZ-2.5]){
    B(concreteDk, HX0-1.45, HX0-0.25, Y0, Y0+0.12, z-0.7, z+0.7, 0.02);
    B(galv, HX0-1.35, HX0-0.35, Y0+0.12, Y0+1.0, z-0.6, z+0.6, 0.03);
    CX(dark, 0.42, HX0-1.37, HX0-1.33, Y0+0.58, z, 14);
    B(galvDk, HX0-1.36, HX0-0.34, Y0+1.0, Y0+1.06, z-0.61, z+0.61, 0.01);
    CX(trim, 0.04, HX0-0.35, HX0+0.01, Y0+0.8, z+0.35, 6);
  }
  // front gable: corrugation ribs above and beside the door
  const GXF = HX1 + 0.02;
  for(let u = -HR+0.4; u < HR-0.3; u += 0.8){
    const top = archY(u) - 0.25, bot = Math.abs(u) < DW+0.3 ? Y0+DH+1.05 : Y0+0.35;
    if(top - bot > 0.3) B(sidingDk, GXF-0.03, GXF+0.04, bot, top, HZ+u-0.05, HZ+u+0.05, 0.005);
  }
  // door header beam with track and the hangar number board
  B(steelP, HX1, HX1+1.25, Y0+DH, Y0+DH+1.0, HZ-HR+0.1, HZ+HR-0.1, 0.04);
  B(dark, HX1+1.25, HX1+1.3, Y0+DH+0.1, Y0+DH+0.25, HZ-HR+0.2, HZ+HR-0.2, 0.005);
  B(white, HX1+0.02, HX1+0.12, Y0+DH+1.6, Y0+DH+2.9, HZ-2.2, HZ+2.2, 0.02);
  B(team, HX1+0.1, HX1+0.15, Y0+DH+1.7, Y0+DH+1.95, HZ-2.1, HZ+2.1, 0.005);
  for(const dz of [-1.2, -0.4, 0.4, 1.2]) B(blackLine, HX1+0.1, HX1+0.15, Y0+DH+2.1, Y0+DH+2.75, HZ+dz-0.28, HZ+dz+0.28, 0.005);
  // wall-pack floodlights over the door and a red obstruction light at the crown
  for(const dz of [-7, 0, 7]) { B(dark, HX1, HX1+0.45, Y0+DH+3.2, Y0+DH+3.5, HZ+dz-0.3, HZ+dz+0.3, 0.02); B(lamp, HX1+0.3, HX1+0.45, Y0+DH+3.15, Y0+DH+3.2, HZ+dz-0.25, HZ+dz+0.25, 0.005); }
  B(dark, HX1-0.1, HX1+0.25, Y0+HWALL+HR-0.35, Y0+HWALL+HR-0.15, HZ-0.12, HZ+0.12, 0.01);
  CY(redL, 0.1, Y0+HWALL+HR-0.15, Y0+HWALL+HR+0.05, HX1+0.12, HZ, 8);
  // sliding door leaves: three tracks, stacked to each side, partly open
  for(let k=0; k<3; k++) B(steel, HX1, HX1+1.25, Y0, Y0+0.03, HZ-HR+0.3, HZ+HR-0.3, 0.003);   // floor guide plate
  const leaves = [[0,-16.8,-13.2],[1,-15.4,-12.0],[2,-14.2,-10.8],[0,-1.8,1.8],[1,-3.0,0.4],[2,-4.2,-0.8]];
  for(const [k, z0, z1] of leaves){
    const x0 = HX1 + 0.08 + 0.38*k, x1 = x0 + 0.3, xf = x1;
    B(sidingDk, x0, x1, Y0+0.06, Y0+DH+0.25, z0, z1, 0.03);
    B(rubber, x0+0.02, x1-0.02, Y0+0.01, Y0+0.07, z0+0.05, z1-0.05, 0.005);
    for(let y = Y0+1.2; y < Y0+DH-0.2; y += 1.15) if(y < Y0+6.3 || y > Y0+7.6) B(sidingDk, xf-0.01, xf+0.035, y, y+0.07, z0+0.08, z1-0.08, 0.005);
    B(trim, xf-0.01, xf+0.04, Y0+0.06, Y0+DH+0.2, z0, z0+0.12, 0.005);
    B(trim, xf-0.01, xf+0.04, Y0+0.06, Y0+DH+0.2, z1-0.12, z1, 0.005);
    B(team, xf-0.01, xf+0.045, Y0+2.0, Y0+2.7, z0+0.12, z1-0.12, 0.005);
    const n = 3, w = (z1-z0-0.4)/n;
    for(let i=0;i<n;i++) { const za = z0+0.2+i*w; B(glass, xf-0.01, xf+0.04, Y0+6.5, Y0+7.4, za+0.06, za+w-0.06, 0.005); B(frameM, xf-0.01, xf+0.05, Y0+6.42, Y0+6.5, za, za+w, 0.005); }
    B(frameM, xf-0.01, xf+0.05, Y0+7.4, Y0+7.48, z0+0.2, z1-0.2, 0.005);
    for(const zz of [z0+0.5, z1-0.5]) B(galv, x0+0.05, x1-0.05, Y0+DH+0.2, Y0+DH+0.45, zz-0.1, zz+0.1, 0.005);   // hangers into track
  }
  // hangar interior (seen through the open doors)
  B(floorIn, HX0+HT, HX1-HT, Y0, Y0+0.02, HZ-HR+HT, HZ+HR-HT, 0.002);
  const inner = shapeMesh([[-(HR-HT),0]].concat(arc(HR-HT, 32)).concat([[HR-HT,0]]), 0.03, interior, HG); inner.position.z = HT;
  for(const x of [HX1-1.5, HX0+3]) strip(yellow, x, HZ-HR+1, x, HZ+HR-1, 0.12, Y0+0.02, Y0+0.03);
  strip(yellow, HX0+3, HZ-4, HX1-1.5, HZ-4, 0.12, Y0+0.02, Y0+0.03); strip(yellow, HX0+3, HZ+4, HX1-1.5, HZ+4, 0.12, Y0+0.02, Y0+0.03);
  for(const x of [HX0+4, HX0+8.5, HX0+13]) for(const dz of [-3.5, 0, 3.5]){
    const yr = Y0 + HWALL + Math.sqrt((HR-HT)**2 - dz*dz);
    CY(steel, 0.02, Y0+9.0, yr+0.05, x, HZ+dz, 4);
    B(dark, x-0.5, x+0.5, Y0+8.85, Y0+9.0, HZ+dz-0.2, HZ+dz+0.2, 0.01); B(lamp, x-0.45, x+0.45, Y0+8.82, Y0+8.85, HZ+dz-0.15, HZ+dz+0.15, 0.003);
  }
  // workbench and tool chests along the back wall
  B(steelP, HX0+HT+0.03, HX0+HT+0.8, Y0, Y0+0.95, HZ-4, HZ+1, 0.02);
  for(const z of [HZ-6.0, HZ-5.2, HZ+2.0, HZ+2.8]) { B(red, HX0+HT+0.05, HX0+HT+0.7, Y0+0.02, Y0+1.1, z-0.35, z+0.35, 0.03); for(let y=Y0+0.3; y<Y0+1.05; y+=0.2) B(galv, HX0+HT+0.7, HX0+HT+0.73, y, y+0.03, z-0.25, z+0.25, 0.003); }
  for(const z of [HZ-HR+HT+0.6, HZ+HR-HT-0.6]) for(let x = HX0+2; x < HX1-2; x += 3.5) B(steelP, x-0.15, x+0.15, Y0, Y0+HWALL-0.1, z-0.15, z+0.15, 0.01);   // wall columns

  // ---------- hardened aircraft shelter detail ----------
  for(let k=1; k<=9; k++){
    const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.022, 4, 28, PI), concreteDk);
    t.scale.set(SA+0.02, SB+0.02, 1); t.position.set(0, 0, k*(SX1-SX0)/10); t.castShadow = t.receiveShadow = true; SG.add(t);
  }
  for(const sd of [-1,1]) B(concreteDk, SX0, SX1, Y0, Y0+0.45, SZ+sd*SA-0.35, SZ+sd*SA+0.35, 0.04);   // footings
  B(concreteDk, SX0-0.35, SX0+0.05, Y0, Y0+0.45, SZ-SA-0.3, SZ+SA+0.3, 0.04);
  // rear exhaust port with deflector
  B(dark, SX0-0.03, SX0+0.02, Y0+1.0, Y0+3.4, SZ-1.6, SZ+1.6, 0.01);
  for(let z = SZ-1.4; z <= SZ+1.45; z += 0.4) B(steel, SX0-0.12, SX0-0.02, Y0+1.0, Y0+3.4, z-0.04, z+0.04, 0.005);
  for(const sd of [-1,1]) B(hasConc, SX0-1.45, SX0, Y0, Y0+3.9, SZ+sd*1.9-0.2, SZ+sd*1.9+0.2, 0.03);
  B(hasConc, SX0-1.45, SX0, Y0+3.6, Y0+3.95, SZ-2.1, SZ+2.1, 0.03);
  // floor inside and dark interior behind the doors
  B(floorIn, SX0+0.8, SX1-0.4, Y0, Y0+0.02, SZ-SA+ST, SZ+SA-ST, 0.002);
  shapeMesh([[-(SA-ST),0]].concat(ell(SA-ST,SB-ST,28)).concat([[SA-ST,0]]), 0.03, interior, SG).position.z = 0.8;
  // headwall extras: number board, team band, light, lightning rods
  B(white, SX1+0.6, SX1+0.68, Y0+6.65, Y0+7.55, SZ-1.4, SZ+1.4, 0.01);
  for(const dz of [-0.6, 0.6]) B(blackLine, SX1+0.66, SX1+0.7, Y0+6.8, Y0+7.4, SZ+dz-0.35, SZ+dz+0.35, 0.004);
  for(const [z0,z1] of [[SZ-6.6,SZ-4.6],[SZ-4.3,SZ-1.8],[SZ+1.8,SZ+4.3],[SZ+4.6,SZ+6.6]]) B(team, SX1+0.6, SX1+0.66, Y0+6.75, Y0+7.3, z0, z1, 0.005);
  for(const sd of [-1,1]) { B(dark, SX1+0.6, SX1+0.95, Y0+5.6, Y0+5.85, SZ+sd*6.0-0.25, SZ+sd*6.0+0.25, 0.01); B(lamp, SX1+0.8, SX1+0.95, Y0+5.56, Y0+5.6, SZ+sd*6.0-0.2, SZ+sd*6.0+0.2, 0.004); }
  for(const x of [SX0+3, SX0+9]) { CY(steel, 0.03, Y0+SB-0.05, Y0+SB+1.0, x, SZ, 5); add(new THREE.SphereGeometry(0.06, 6, 4), steel, x, Y0+SB+1.02, SZ); }
  // blast doors (two leaves, slightly ajar) on ground rails
  for(const dx of [0.75, 1.25]) B(steel, SX1+dx-0.04, SX1+dx+0.04, Y0, Y0+0.05, SZ-6.6, SZ+6.6, 0.005);
  for(const [z0,z1] of [[SZ-6.5,SZ-0.7],[SZ+0.7,SZ+6.5]]){
    const x0 = SX1+0.62, x1 = SX1+1.42;
    B(hasDoor, x0, x1, Y0+0.25, Y0+7.0, z0, z1, 0.04);
    for(let y = Y0+0.9; y < Y0+6.9; y += 1.1) B(steelP, x1-0.02, x1+0.08, y, y+0.16, z0+0.1, z1-0.1, 0.01);
    for(const zz of [z0+0.15, (z0+z1)/2, z1-0.15]) B(steelP, x1-0.02, x1+0.1, Y0+0.3, Y0+6.95, zz-0.1, zz+0.1, 0.01);
    for(const zz of [z0+1.0, z1-1.0]) { B(dark, x0+0.05, x1-0.05, Y0+0.05, Y0+0.3, zz-0.5, zz+0.5, 0.02); for(const dz of [-0.3, 0.3]) CX(steel, 0.17, x0+0.06, x1-0.06, Y0+0.19, zz+dz, 10); }
    B(team, x1+0.08, x1+0.12, Y0+3.1, Y0+3.7, z0+0.25, z1-0.25, 0.005);
    for(const zz of [z0+0.6, z1-0.6]) B(yellow, x1+0.08, x1+0.12, Y0+0.35, Y0+0.85, zz-0.35, zz+0.35, 0.005);
  }
  // personnel door and lamp on the shelter's side headwall
  B(steelP, SX1+0.6, SX1+0.66, Y0, Y0+2.1, SZ+5.6, SZ+6.4, 0.005);

  // ---------- control tower detail ----------
  // base building: windows, entrance, parapet, rooftop units
  B(roofMetal, 14.1, 20.9, Y0+3.95, Y0+4.05, 11.6, 18.4, 0.01);
  for(const [a,b,c,d] of [[13.95,21.05,11.45,11.7],[13.95,21.05,18.3,18.55],[13.95,14.2,11.45,18.55],[20.8,21.05,11.45,18.55]]) B(towerTrim, a,b, Y0+3.85, Y0+4.3, c,d, 0.02);
  for(const z of [12.4, 13.7, 16.3, 17.6]) { B(glass, 20.99, 21.04, Y0+1.3, Y0+2.6, z-0.45, z+0.45, 0.005); B(towerTrim, 21.0, 21.1, Y0+1.2, Y0+1.3, z-0.55, z+0.55, 0.005); B(towerTrim, 21.0, 21.07, Y0+2.6, Y0+2.68, z-0.5, z+0.5, 0.005); }
  for(const x of [15.0, 16.4, 18.6, 20.0]) for(const zf of [11.46, 18.54]) { B(glass, x-0.45, x+0.45, Y0+1.3, Y0+2.6, zf-0.03, zf+0.03, 0.005); B(towerTrim, x-0.55, x+0.55, Y0+1.2, Y0+1.3, zf-0.06, zf+0.06, 0.005); }
  B(team, 20.98, 21.06, Y0, Y0+2.3, TZ-0.6, TZ+0.6, 0.01);                                  // entrance door
  B(glass, 21.0, 21.07, Y0+1.5, Y0+2.1, TZ-0.15, TZ+0.15, 0.003);
  B(towerTrim, 21.0, 22.3, Y0+2.6, Y0+2.78, TZ-1.1, TZ+1.1, 0.02);                            // canopy
  for(const dz of [-1.0, 1.0]) CY(galv, 0.05, Y0, Y0+2.6, 22.2, TZ+dz, 6);
  B(concreteDk, 21.0, 22.4, Y0, Y0+0.12, TZ-1.2, TZ+1.2, 0.02);
  for(const [x,z] of [[15.2,12.6],[15.2,17.2]]) { B(galv, x-0.6, x+0.6, Y0+4.03, Y0+5.0, z-0.5, z+0.5, 0.03); CY(dark, 0.32, Y0+5.0, Y0+5.04, x, z, 12); }
  B(galvDk, 19.6, 20.3, Y0+4.03, Y0+4.5, 12.2, 12.9, 0.02);
  for(const z of [11.7, 18.3]) CY(towerTrim, 0.07, Y0+0.1, Y0+3.85, 21.1, z, 6);
  // shaft: window strips, conduit
  for(let y = Y0+5.2; y < Y0+12.2; y += 1.6) { B(glass, TX+1.79, TX+1.84, y, y+0.9, TZ-0.35, TZ+0.35, 0.004); B(towerTrim, TX+1.8, TX+1.88, y-0.08, y, TZ-0.45, TZ+0.45, 0.004);
    B(glass, TX-0.35, TX+0.35, y, y+0.9, TZ+1.79, TZ+1.84, 0.004); B(towerTrim, TX-0.45, TX+0.45, y-0.08, y, TZ+1.8, TZ+1.88, 0.004); }
  CY(galvDk, 0.06, Y0+4.15, Y0+12.6, TX-1.5, TZ-1.86, 6);
  // catwalk railing
  const rail = (ax,az,bx,bz,y0,h,n) => { for(let i=0;i<=n;i++){ const t=i/n; CY(galv, 0.03, y0, y0+h, ax+(bx-ax)*t, az+(bz-az)*t, 5); }
    strip(galv, ax,az,bx,bz, 0.05, y0+h-0.05, y0+h); strip(galv, ax,az,bx,bz, 0.035, y0+h*0.5-0.02, y0+h*0.5+0.02); };
  const cw = 3.22;
  rail(TX-cw,TZ-cw, TX+cw,TZ-cw, Y0+13.0, 1.05, 6); rail(TX+cw,TZ-cw, TX+cw,TZ+cw, Y0+13.0, 1.05, 6);
  rail(TX+cw,TZ+cw, TX-cw,TZ+cw, Y0+13.0, 1.05, 6); rail(TX-cw,TZ+cw, TX-cw,TZ-cw, Y0+13.0, 1.05, 6);
  // cab mullions and frames
  const cb = 2.47, ct = 2.93, yb = Y0+13.6, yt = Y0+15.8;
  for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) rod(frameM, [TX+sx*cb, yb, TZ+sz*cb], [TX+sx*ct, yt, TZ+sz*ct], 0.07, 6);
  for(let i=1;i<=3;i++){ const f = -1 + i*0.5;
    for(const [ax, az] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const pb = ax ? [TX+ax*(cb+0.02), yb, TZ+f*cb] : [TX+f*cb, yb, TZ+az*(cb+0.02)];
      const pt = ax ? [TX+ax*(ct+0.02), yt, TZ+f*ct] : [TX+f*ct, yt, TZ+az*(ct+0.02)];
      rod(frameM, pb, pt, 0.04, 5);
    } }
  K.frustum(sq(2.46), sq(2.5), Y0+13.55, Y0+13.7, frameM); K.frustum(sq(2.9), sq(2.97), Y0+15.68, Y0+15.82, frameM);
  // roof: parapet rail, antenna mast, beacon, anemometer
  for(const [a,b,c,d] of [[-3.2,3.2,-3.2,-3.0],[-3.2,3.2,3.0,3.2],[-3.2,-3.0,-3.2,3.2],[3.0,3.2,-3.2,3.2]]) B(towerTrim, TX+a,TX+b, Y0+16.2, Y0+16.5, TZ+c,TZ+d, 0.02);
  B(roofMetal, TX-3.0, TX+3.0, Y0+16.2, Y0+16.4, TZ-3.0, TZ+3.0, 0.01);
  B(team, TX-3.22, TX+3.22, Y0+15.9, Y0+16.12, TZ-3.22, TZ+3.22, 0.01);
  B(galvDk, TX-1.3, TX-0.3, Y0+16.4, Y0+16.9, TZ-1.3, TZ-0.5, 0.02);
  CY(galv, 0.07, Y0+16.4, Y0+20.4, TX+1.6, TZ-1.6, 8);
  for(const y of [Y0+18.2, Y0+19.6]) { B(galv, TX+1.0, TX+2.2, y, y+0.06, TZ-1.63, TZ-1.57, 0.005); for(const dx of [-0.55, 0.55]) CY(steel, 0.015, y, y+1.0, TX+1.6+dx, TZ-1.6, 4); }
  add(new THREE.SphereGeometry(0.08, 6, 4), redL, TX+1.6, Y0+20.45, TZ-1.6);
  const dish = add(new THREE.CylinderGeometry(0.45, 0.12, 0.2, 12), white, TX+1.6, Y0+17.4, TZ-1.45); dish.rotation.x = PI/2;
  CY(galvDk, 0.12, Y0+16.4, Y0+16.9, TX-1.6, TZ+1.6, 8);                   // beacon pedestal
  CY(galv, 0.22, Y0+16.9, Y0+17.0, TX-1.6, TZ+1.6, 10);
  const bcn = add(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 12, 1, false, 0, PI), greenL, TX-1.6, Y0+17.18, TZ+1.6);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 12, 1, false, PI, PI), white, TX-1.6, Y0+17.18, TZ+1.6);
  CY(galvDk, 0.22, Y0+17.36, Y0+17.44, TX-1.6, TZ+1.6, 10);
  CY(galv, 0.03, Y0+16.4, Y0+18.6, TX+1.6, TZ+1.8, 5);
  for(let i=0;i<3;i++){ const a = i*2*PI/3; rod(galv, [TX+1.6, Y0+18.6, TZ+1.8], [TX+1.6+0.3*Math.cos(a), Y0+18.6, TZ+1.8+0.3*Math.sin(a)], 0.012, 4);
    add(new THREE.SphereGeometry(0.07, 6, 4), galvDk, TX+1.6+0.3*Math.cos(a), Y0+18.6, TZ+1.8+0.3*Math.sin(a)); }
  B(galv, TX+1.2, TX+1.6, Y0+18.3, Y0+18.36, TZ+1.77, TZ+1.83, 0.003);
  // ladder up the shaft from the base roof to the catwalk
  for(const dz of [-0.25, 0.25]) CY(galv, 0.025, Y0+4.15, Y0+13.0, TX-1.92, TZ+dz, 5);
  for(let y = Y0+4.5; y < Y0+12.7; y += 0.45) CZ(galv, 0.015, TZ-0.25, TZ+0.25, TX-1.92, y, 4);
  for(let y = Y0+4.6; y < Y0+12.6; y += 1.2) B(galv, TX-1.92, TX-1.8, y, y+0.05, TZ-0.03, TZ+0.03, 0.003);

  // ---------- radar detail ----------
  const legP = (sx,sz,y) => { const f = (y-Y0)/RH, h = 1.8 - 0.4*f; return [RX+sx*h, y, RZ+sz*h]; };
  const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
  for(const y of [Y0+2.0, Y0+4.0]) for(let i=0;i<4;i++){ const [a,b] = [corners[i], corners[(i+1)%4]]; bar(galv, legP(a[0],a[1],y), legP(b[0],b[1],y), 0.08); }
  for(const [y0,y1] of [[Y0,Y0+2],[Y0+2,Y0+4],[Y0+4,Y0+RH]]) for(let i=0;i<4;i++){ const [a,b] = [corners[i], corners[(i+1)%4]];
    bar(galvDk, legP(a[0],a[1],y0), legP(b[0],b[1],y1), 0.05); bar(galvDk, legP(b[0],b[1],y0), legP(a[0],a[1],y1), 0.05); }
  for(const [sx,sz] of corners) { B(concreteDk, RX+sx*1.8-0.35, RX+sx*1.8+0.35, Y0, Y0+0.25, RZ+sz*1.8-0.35, RZ+sz*1.8+0.35, 0.03); }
  rail(RX-1.85,RZ-1.85, RX+1.85,RZ-1.85, Y0+RH+0.25, 1.0, 4); rail(RX+1.85,RZ-1.85, RX+1.85,RZ+1.85, Y0+RH+0.25, 1.0, 4);
  rail(RX+1.85,RZ+1.85, RX-1.85,RZ+1.85, Y0+RH+0.25, 1.0, 4); rail(RX-1.85,RZ+1.85, RX-1.85,RZ-1.85, Y0+RH+0.25, 1.0, 4);
  for(const dz of [-0.22, 0.22]) bar(galv, [RX+1.95, Y0, RZ+dz], [RX+1.95, Y0+RH+0.1, RZ+dz], 0.05);
  for(let y = Y0+0.4; y < Y0+RH; y += 0.4) CZ(galv, 0.015, RZ-0.22, RZ+0.22, RX+1.95, y, 4);
  B(galv, RX+1.4, RX+1.97, Y0+3.0, Y0+3.05, RZ-0.03, RZ+0.03, 0.003);
  B(galv, RX+1.4, RX+1.97, Y0+5.6, Y0+5.65, RZ-0.03, RZ+0.03, 0.003);
  for(const y of [-0.9, 0, 0.9]) { const r = Math.sqrt(2.1*2.1 - y*y)+0.01; const t = add(new THREE.TorusGeometry(r, 0.025, 4, 28), radome, RX, Y0+RH+2.6+y, RZ); t.rotation.x = PI/2; }
  for(const a of [0, PI/2]) { const t = add(new THREE.TorusGeometry(2.11, 0.025, 4, 28, PI), radome, RX, Y0+RH+2.6, RZ); t.rotation.y = a; }
  CY(galvDk, 0.03, Y0+RH+4.65, Y0+RH+5.1, RX, RZ, 5); add(new THREE.SphereGeometry(0.08, 6, 4), redL, RX, Y0+RH+5.15, RZ);
  // equipment shelter with AC unit and cable bridge
  B(towerWall, 21.9, 24.3, Y0, Y0+2.6, -18.9, -15.9, 0.04);
  B(towerTrim, 21.85, 24.35, Y0+2.6, Y0+2.75, -18.95, -15.85, 0.02);
  B(steelP, 21.86, 21.9, Y0, Y0+2.1, -17.8, -17.0, 0.005);
  B(galv, 24.3, 24.85, Y0+0.5, Y0+1.9, -17.9, -16.9, 0.03); for(let y=Y0+0.65; y<Y0+1.8; y+=0.15) B(galvDk, 24.84, 24.88, y, y+0.05, -17.85, -16.95, 0.003);
  B(galvDk, 20.6, 21.95, Y0+2.2, Y0+2.32, -16.7, -16.3, 0.01);
  for(const x of [20.9]) CY(galvDk, 0.04, Y0, Y0+2.2, x, -16.5, 5);
  B(team, 21.86, 21.9, Y0+1.5, Y0+1.9, -18.6, -18.0, 0.003);

  // =====================================================================
  // APRON MARKINGS: taxi lines with black borders, parking spot, safety zones
  // =====================================================================
  const YL = Y0+0.012;
  const taxi = (pts) => { for(let i=0;i<pts.length-1;i++){ const [a,b] = [pts[i], pts[i+1]];
      strip(blackLine, a[0],a[1], b[0],b[1], 0.42, Y0, YL); strip(yellow, a[0],a[1], b[0],b[1], 0.2, Y0, YL+0.004); }
    for(let i=1;i<pts.length-1;i++) CY(yellow, 0.1, Y0, YL+0.004, pts[i][0], pts[i][1], 10); };
  const arcPts = (cx, cz, r, a0, a1, n) => { const o=[]; for(let i=0;i<=n;i++){ const a = a0+(a1-a0)*i/n; o.push([cx+r*Math.cos(a), cz+r*Math.sin(a)]); } return o; };
  taxi([[HX1+1.4, HZ], [23.0, HZ]]);                                                    // hangar centreline
  taxi([[SX1+1.6, SZ], [7.0, SZ]].concat(arcPts(7.0, SZ-4, 4, PI/2, 0, 6)).concat([[11.0, HZ+4]]).concat(arcPts(15.0, HZ+4, 4, PI, 1.5*PI, 6))); // shelter lead-in to the centreline
  // parking spot: stop bar, nose-wheel T, spot number blank, wingtip clearance marks
  const PX = 6.0;
  strip(blackLine, PX+2.0, HZ-2.0, PX+2.0, HZ+2.0, 0.55, Y0, YL); strip(yellow, PX+2.0, HZ-1.9, PX+2.0, HZ+1.9, 0.32, Y0, YL+0.004);
  B(white, PX+2.6, PX+3.8, Y0, YL+0.004, HZ+0.9, HZ+1.9, 0.003);
  for(const dz of [1.15, 1.6]) B(blackLine, PX+2.8, PX+3.6, Y0, YL+0.008, HZ+dz-0.15, HZ+dz+0.15, 0.002);
  for(const sd of [-1,1]) { for(let x = PX-7; x < PX+2; x += 1.5) strip(red, x, HZ+sd*7.2, x+0.9, HZ+sd*7.2, 0.18, Y0, YL+0.004); }
  // hatched safety zone in front of the hangar doors
  for(let z = HZ-9; z < HZ+9; z += 1.2) strip(yellow, HX1+1.45, z, HX1+2.45, z+0.8, 0.16, Y0, YL+0.002);
  strip(yellow, HX1+1.4, HZ-9.2, HX1+1.4, HZ+9.2, 0.16, Y0, YL+0.002); strip(yellow, HX1+2.5, HZ-9.2, HX1+2.5, HZ+9.2, 0.16, Y0, YL+0.002);
  keepOut.push([HX1, HX1+3, -19, 4]);
  // shelter apron: red no-step line along door rails
  strip(red, SX1+1.75, SZ-6.4, SX1+1.75, SZ+6.4, 0.14, Y0, YL+0.002);
  // blue taxiway edge lights along the front edge
  for(let z = -13; z <= 11; z += 4) { CY(yellow, 0.05, Y0, Y0+0.32, 24.2, z, 6); add(new THREE.SphereGeometry(0.11, 8, 6), blueL, 24.2, Y0+0.4, z); CY(concreteDk, 0.16, Y0, Y0+0.06, 24.2, z, 8); }
  keepOut.push([23, 25, -20, 20]);

  // =====================================================================
  // SECURITY FENCE: chain-link with barbed-wire outriggers, sliding gate
  // =====================================================================
  const FH = 2.2;
  const fence = (ax, az, bx, bz, outX, outZ, gaps=[]) => {
    const L = Math.hypot(bx-ax, bz-az), n = Math.ceil(L/3.0);
    const P = t => [ax+(bx-ax)*t, az+(bz-az)*t];
    const inGap = t => gaps.some(g => t > g[0] && t < g[1]);
    for(let i=0;i<=n;i++){ const t = i/n, [x,z] = P(t);
      CY(galv, 0.045, Y0, Y0+FH+0.05, x, z, 6);
      CY(concreteDk, 0.12, Y0, Y0+0.08, x, z, 8);
      bar(galv, [x, Y0+FH, z], [x+outX*0.45, Y0+FH+0.45, z+outZ*0.45], 0.04);
      if(i<n && !inGap(t+0.5/n)){ const [x2,z2] = P((i+1)/n);
        const pnl = strip(fenceFab, x,z, x2,z2, 0.02, Y0+0.05, Y0+FH-0.02); }
    }
    const segs = [[0,1]]; gaps.forEach(g => { const last = segs.pop(); segs.push([last[0], g[0]], [g[1], last[1]]); });
    for(const [t0,t1] of segs){ const [x0,z0] = P(t0), [x1,z1] = P(t1);
      strip(galv, x0,z0, x1,z1, 0.06, Y0+FH-0.06, Y0+FH);
      strip(galvDk, x0,z0, x1,z1, 0.02, Y0+0.06, Y0+0.09);
      for(const k of [0.15, 0.3, 0.42]) strip(galvDk, x0+outX*k,z0+outZ*k, x1+outX*k,z1+outZ*k, 0.018, Y0+FH+k-0.01, Y0+FH+k+0.01);
    }
  };
  const FE = 24.5;
  fence(-FE, -19.5, -FE, 19.5, -1, 0);
  fence(-FE, -19.5, FE, -19.5, 0, -1);
  fence(-FE, 19.5, FE, 19.5, 0, 1, [[0.445, 0.6]]);
  // sliding gate in the north fence (x ≈ -2.7 … 5)
  { const g0 = -24.5 + 0.445*49, g1 = -24.5 + 0.6*49, zz = 19.25;
    for(const x of [g0+0.3, g1-0.3]) { CY(galv, 0.08, Y0, Y0+FH+0.2, x, 19.5, 8); }
    B(galv, g0+0.6, g1-0.6, Y0+0.25, Y0+0.31, zz-0.03, zz+0.03, 0.005); B(galv, g0+0.6, g1-0.6, Y0+FH-0.06, Y0+FH, zz-0.03, zz+0.03, 0.005);
    for(const x of [g0+0.6, (g0+g1)/2, g1-0.6]) B(galv, x-0.03, x+0.03, Y0+0.25, Y0+FH, zz-0.03, zz+0.03, 0.005);
    strip(fenceFab, g0+0.6, zz, g1-0.6, zz, 0.02, Y0+0.31, Y0+FH-0.06);
    for(const x of [g0+1.2, g1-1.2]) { CX(rubber, 0.13, x-0.04, x+0.04, Y0+0.13, zz, 10); }
    B(yellow, g0+0.6, g1-0.6, Y0, Y0+0.01, zz-0.6, zz+0.2, 0.002);
    for(let x = g0+1.0; x < g1-0.8; x += 0.9) strip(blackLine, x, zz-0.55, x+0.5, zz+0.15, 0.12, Y0+0.01, Y0+0.016);
  }
  keepOut.push([-25, 25, 18.6, 20], [-25, 25, -20, -18.6], [-25, -23.2, -20, 20]);

  // =====================================================================
  // GROUND EQUIPMENT HELPERS
  // =====================================================================
  const wheel = (g, x, z, r, w, hubM=steel, seg=14) => { CZ(rubber, r, z-w/2, z+w/2, x, r, seg, g); CZ(hubM, r*0.55, z-w/2-0.02, z+w/2+0.02, x, r, 10, g); };
  const veh = (x, z, rot) => { const g = group(x, Y0, z); g.rotation.y = rot; return g; };
  const lightBar = (g, x0, x1, y, z0, z1) => { B(dark, x0, x1, y, y+0.1, z0, z1, 0.02, g); const n = 4, w = (z1-z0)/n;
    for(let i=0;i<n;i++) B(i%2 ? redL : white, x0+0.02, x1-0.02, y+0.1, y+0.2, z0+i*w+0.02, z0+(i+1)*w-0.02, 0.02, g); };
  const mirror = (g, x, y, z, sd) => { bar(dark, [x, y, z], [x, y, z+sd*0.35], 0.04, g); B(dark, x-0.06, x+0.06, y-0.35, y+0.05, z+sd*0.35, z+sd*0.43, 0.01, g); };

  // =====================================================================
  // FUEL TRUCK (R-11 style refueler)
  // =====================================================================
  { const g = veh(18.0, 2.4, 0);
    const cab = paint(0xe6e4dc);
    for(const sd of [-1,1]) B(dark, -5.0, 4.7, 0.62, 0.88, sd*0.45-0.1, sd*0.45+0.1, 0.02, g);
    for(const x of [3.6, -2.6, -3.9]) CZ(dark, 0.08, -0.95, 0.95, x, 0.52, 8, g);
    wheel(g, 3.6, 1.02, 0.52, 0.34); wheel(g, 3.6, -1.02, 0.52, 0.34);
    for(const x of [-2.6, -3.9]) for(const sd of [-1,1]) wheel(g, x, sd*0.98, 0.52, 0.5);
    for(const x of [3.6, -3.25]) for(const sd of [-1,1]) B(dark, x-(x>0?0.65:1.4), x+(x>0?0.65:1.4), 1.08, 1.16, sd*1.0-0.28, sd*1.0+0.28, 0.02, g);
    // cab
    B(cab, 2.9, 5.15, 0.85, 3.15, -1.24, 1.24, 0.12, g);
    B(glass, 5.13, 5.18, 2.05, 2.95, -1.08, 1.08, 0.01, g);
    for(const sd of [-1,1]) { B(glass, 3.9, 4.95, 2.05, 2.9, sd*1.23-0.03, sd*1.23+0.03, 0.01, g); B(dark, 3.0, 3.85, 1.9, 1.95, sd*1.24-0.02, sd*1.24+0.02, 0.003, g);
      mirror(g, 5.0, 2.6, sd*1.24, sd); B(dark, 3.3, 3.75, 0.45, 0.52, sd*1.2-0.2, sd*1.2+0.05, 0.01, g); B(galv, 4.3, 4.5, 1.6, 1.65, sd*1.25-0.02, sd*1.25+0.02, 0.003, g); }
    B(dark, 5.12, 5.2, 1.0, 1.75, -0.75, 0.75, 0.01, g);
    for(let y=1.1; y<1.7; y+=0.12) B(galv, 5.18, 5.22, y, y+0.05, -0.7, 0.7, 0.003, g);
    for(const sd of [-1,1]) { B(lamp, 5.15, 5.22, 1.25, 1.5, sd*0.95-0.15, sd*0.95+0.15, 0.01, g); B(M(0xe69a1c), 5.15, 5.22, 1.55, 1.65, sd*0.95-0.12, sd*0.95+0.12, 0.005, g); }
    B(dark, 5.1, 5.4, 0.55, 0.85, -1.2, 1.2, 0.03, g);
    B(dark, 5.0, 5.25, 3.0, 3.06, -1.15, 1.15, 0.01, g);
    CY(M(0xe69a1c), 0.1, 3.15, 3.3, 3.5, 0, 10, g);
    B(red, 3.1, 4.6, 1.2, 1.5, 1.24, 1.27, 0.003, g); B(red, 3.1, 4.6, 1.2, 1.5, -1.27, -1.24, 0.003, g);
    // tank (elliptical) on saddles
    for(const x of [-3.8, -1.2, 1.6]) B(dark, x-0.15, x+0.15, 0.85, 1.3, -0.8, 0.8, 0.02, g);
    const tank = CX(olive, 1.0, -4.85, 2.75, 2.2, 0, 20, g); tank.scale.set(1, 1, 1.2);
    for(const x of [-4.86, 2.76]) { const e = CX(oliveDk, 1.02, x-0.04, x+0.04, 2.2, 0, 20, g); e.scale.set(1, 1, 1.2); }
    for(const x of [-3.0, -0.8, 1.4]) { const r = CX(oliveDk, 1.03, x-0.05, x+0.05, 2.2, 0, 20, g); r.scale.set(1, 1, 1.2); }
    for(const sd of [-1,1]) { for(const [x0,x1] of [[-4.6,-3.15],[-2.85,-0.95],[-0.65,1.25],[1.55,2.6]]) B(team, x0, x1, 2.05, 2.4, sd*1.2-0.04, sd*1.2+0.04, 0.01, g);
      B(white, -0.6, 0.2, 2.6, 2.9, sd*1.12-0.03, sd*1.12+0.03, 0.005, g); B(red, 0.35, 0.75, 2.6, 2.9, sd*1.12-0.03, sd*1.12+0.03, 0.005, g); }
    // top walkway, manholes, hand rails
    B(galvDk, -4.2, 2.3, 3.15, 3.22, -0.42, 0.42, 0.01, g);
    for(const x of [-2.0, 0.6]) { CY(galv, 0.32, 3.22, 3.34, x, 0, 12, g); CY(galvDk, 0.08, 3.34, 3.55, x+0.25, 0.15, 6, g); }
    for(const sd of [-1,1]) { for(const x of [-4.0, -2.6, -1.2, 0.2, 1.6]) CY(galv, 0.025, 3.2, 3.85, x, sd*0.4, 5, g); B(galv, -4.05, 1.65, 3.82, 3.87, sd*0.4-0.025, sd*0.4+0.025, 0.004, g); }
    // rear pump cabinet, hose reel, ladder, lights
    B(olive, -5.15, -4.35, 0.8, 2.5, -1.2, 1.2, 0.06, g);
    for(const sd of [-1,1]) B(oliveDk, -5.05, -4.45, 0.95, 2.35, sd*1.2-0.03, sd*1.2+0.03, 0.01, g);
    CZ(dark, 0.42, -0.6, 0.6, -5.15, 1.6, 14, g); CZ(galvDk, 0.46, -0.66, -0.6, -5.15, 1.6, 14, g); CZ(galvDk, 0.46, 0.6, 0.66, -5.15, 1.6, 14, g);
    B(dark, -5.6, -5.15, 1.6, 1.68, -0.55, -0.45, 0.01, g); B(steel, -5.62, -5.5, 1.3, 1.62, -0.56, -0.44, 0.01, g);
    for(const dz of [0.75, 1.05]) bar(galv, [-5.2, 0.55, dz], [-5.2, 3.2, dz], 0.04, g);
    for(let y=0.8; y<3.1; y+=0.3) CZ(galv, 0.015, 0.75, 1.05, -5.2, y, 4, g);
    B(dark, -5.3, -5.0, 0.45, 0.7, -1.2, 1.2, 0.02, g);
    for(const sd of [-1,1]) { B(redL, -5.32, -5.28, 0.75, 0.95, sd*1.0-0.12, sd*1.0+0.12, 0.005, g); B(rubber, -4.66, -4.61, 0.15, 1.1, sd*1.0-0.25, sd*1.0+0.25, 0.005, g); }
    // side equipment lockers between axles
    for(const sd of [-1,1]) { B(oliveDk, -1.9, 2.75, 0.55, 1.15, sd*1.0-0.22, sd*1.0+0.22, 0.03, g); for(const x of [-1.2, 0.0, 1.2, 2.2]) B(galv, x-0.04, x+0.04, 0.75, 0.95, sd*1.22-0.02, sd*1.22+0.02, 0.003, g); }
    keepOut.push([12, 24, 0.5, 4.5]);
  }

  // =====================================================================
  // TOW TRACTOR with tow bar
  // =====================================================================
  { const g = veh(-1.2, -2.2, PI*0.08);
    B(tug, -1.9, 1.9, 0.32, 0.95, -0.72, 0.72, 0.08, g);
    K.frustum([[0.7,-0.72],[1.9,-0.72],[1.9,0.72],[0.7,0.72]], [[0.7,-0.65],[1.6,-0.65],[1.6,0.65],[0.7,0.65]], 0.95, 1.25, tug, g);
    for(const x of [-1.25, 1.25]) { CZ(dark, 0.06, -0.95, 0.95, x, 0.4, 8, g); for(const sd of [-1,1]) { wheel(g, x, sd*0.92, 0.4, 0.34); B(tug, x-0.5, x+0.5, 0.88, 0.95, sd*0.92-0.22, sd*0.92+0.22, 0.02, g); } }
    B(dark, -1.0, -0.2, 0.95, 1.05, -0.4, 0.4, 0.02, g); B(dark, -1.05, -0.9, 1.05, 1.65, -0.4, 0.4, 0.02, g);     // seat
    rod(dark, [0.1, 0.95, 0], [-0.25, 1.5, 0], 0.03, 5, g);
    const sw = add(new THREE.TorusGeometry(0.2, 0.025, 4, 14), dark, -0.27, 1.53, 0, g); sw.rotation.y = PI/2; sw.rotation.x = 0.5;
    for(const [x,z] of [[-1.7,-0.62],[-1.7,0.62],[0.55,-0.62],[0.55,0.62]]) CY(dark, 0.04, 0.95, 2.25, x, z, 6, g);
    B(dark, -1.78, 0.63, 2.22, 2.3, -0.7, 0.7, 0.02, g);
    CY(M(0xe69a1c), 0.09, 2.3, 2.45, -0.6, 0, 10, g);
    for(const sd of [-1,1]) B(lamp, 1.88, 1.94, 0.7, 0.85, sd*0.5-0.1, sd*0.5+0.1, 0.01, g);
    B(dark, 1.9, 2.2, 0.35, 0.55, -0.15, 0.15, 0.02, g); B(dark, -2.2, -1.9, 0.35, 0.55, -0.15, 0.15, 0.02, g);
    CY(dark, 0.05, 1.25, 1.9, 1.3, -0.5, 6, g);
    B(team, -1.92, 1.92, 0.6, 0.72, -0.74, -0.72, 0.005, g); B(team, -1.92, 1.92, 0.6, 0.72, 0.72, 0.74, 0.005, g);
    B(dark, -1.92, -1.88, 0.4, 0.9, -0.6, 0.6, 0.01, g);
    // tow bar lying out toward the parking spot, on its own small wheels
    const bg = group(2.2, 0, 0, g);
    B(tug, 0, 3.6, 0.38, 0.5, -0.06, 0.06, 0.02, bg);
    B(tug, 0.5, 0.65, 0.18, 0.5, -0.45, 0.45, 0.02, bg);
    for(const sd of [-1,1]) wheel(bg, 0.58, sd*0.5, 0.18, 0.1, steel, 10);
    B(dark, 3.5, 3.9, 0.3, 0.55, -0.15, 0.15, 0.02, bg);
    B(dark, -0.05, 0.12, 0.38, 0.5, -0.09, 0.09, 0.01, bg);
    keepOut.push([-3.8, 6.5, -4, -0.5]);
  }

  // =====================================================================
  // MUNITIONS: MJ-1 style loader and two bomb trailers
  // =====================================================================
  const bomb = (p, x, y, z) => {
    CX(bombG, 0.14, x-0.85, x+0.75, y, z, 12, p);
    const n = add(new THREE.ConeGeometry(0.14, 0.45, 12), bombG, x+0.97, y, z, p); n.rotation.z = -PI/2;
    CX(yellow, 0.145, x+0.45, x+0.55, y, z, 12, p);
    CX(steel, 0.04, x+1.18, x+1.26, y, z, 6, p);
    const t = add(new THREE.CylinderGeometry(0.14, 0.09, 0.45, 12), bombG, x-1.07, y, z, p); t.rotation.z = PI/2;
    for(const a of [PI/4, 3*PI/4]) { const f = add(new THREE.BoxGeometry(0.4, 0.02, 0.5), bombG, x-1.15, y, z, p); f.rotation.x = a; }
    B(steel, x-0.15, x+0.15, y+0.12, y+0.18, z-0.03, z+0.03, 0.005, p);
  };
  const trailer = (x, z, rot) => {
    const g = veh(x, z, rot);
    for(const sd of [-1,1]) B(galvDk, -1.8, 1.8, 0.42, 0.55, sd*0.45-0.06, sd*0.45+0.06, 0.02, g);
    for(const xx of [-1.2, 1.2]) { CZ(dark, 0.05, -0.75, 0.75, xx, 0.25, 6, g); for(const sd of [-1,1]) wheel(g, xx, sd*0.7, 0.25, 0.16, steel, 12); }
    for(const xx of [-1.6, -0.6, 0.4, 1.4]) B(galvDk, xx-0.06, xx+0.06, 0.55, 0.62, -0.62, 0.62, 0.01, g);
    for(const xx of [-0.6, 0.4]) for(const dz of [-0.42, 0, 0.42]) B(rubber, xx-0.07, xx+0.07, 0.62, 0.72, dz-0.11, dz+0.11, 0.01, g);
    bar(galvDk, [1.8, 0.5, -0.4], [2.7, 0.4, 0], 0.07, g); bar(galvDk, [1.8, 0.5, 0.4], [2.7, 0.4, 0], 0.07, g);
    CY(steel, 0.08, 0.36, 0.44, 2.75, 0, 8, g);
    for(const dz of [-0.42, 0, 0.42]) bomb(g, -0.1, 0.86, dz);
    B(red, -1.85, -1.8, 0.42, 0.55, -0.45, 0.45, 0.005, g);
  };
  trailer(3.5, 8.0, 0.0); trailer(-1.8, 7.6, 0.25);
  { const g = veh(8.4, 8.6, PI*0.92);   // loader facing the first trailer
    B(tug, -1.4, 0.9, 0.3, 0.95, -0.7, 0.7, 0.08, g);
    for(const x of [-0.95, 0.5]) { CZ(dark, 0.05, -0.9, 0.9, x, 0.3, 6, g); for(const sd of [-1,1]) wheel(g, x, sd*0.82, 0.3, 0.24); }
    B(dark, -1.25, -0.55, 0.95, 1.05, -0.35, 0.35, 0.02, g); B(dark, -1.3, -1.18, 1.05, 1.55, -0.35, 0.35, 0.02, g);
    rod(dark, [-0.2, 0.95, 0], [-0.45, 1.4, 0], 0.03, 5, g);
    const sw = add(new THREE.TorusGeometry(0.17, 0.022, 4, 12), dark, -0.47, 1.43, 0, g); sw.rotation.y = PI/2; sw.rotation.x = 0.5;
    for(const sd of [-1,1]) { bar(tug, [0.6, 0.85, sd*0.35], [2.2, 0.75, sd*0.35], 0.16, g); rod(steel, [0.3, 0.7, sd*0.35], [1.4, 0.95, sd*0.35], 0.05, 6, g); }
    B(galvDk, 2.1, 2.35, 0.55, 0.95, -0.55, 0.55, 0.02, g);
    for(const sd of [-1,1]) B(galv, 2.3, 3.4, 0.62, 0.7, sd*0.38-0.05, sd*0.38+0.05, 0.01, g);
    B(team, -1.42, 0.92, 0.55, 0.65, -0.72, -0.7, 0.004, g); B(team, -1.42, 0.92, 0.55, 0.65, 0.7, 0.72, 0.004, g);
    CY(M(0xe69a1c), 0.07, 0.95, 1.06, 0.6, 0.45, 8, g);
  }
  keepOut.push([-4.5, 11.5, 6.0, 10.5]);

  // =====================================================================
  // CRASH FIRE TRUCK (ARFF, 6x6)
  // =====================================================================
  { const g = veh(5.2, 16.6, 0);
    const roofW = paint(0xecebe4);
    for(const sd of [-1,1]) B(dark, -4.8, 4.6, 0.7, 1.0, sd*0.55-0.12, sd*0.55+0.12, 0.02, g);
    for(const x of [3.3, -1.9, -3.5]) { CZ(dark, 0.09, -1.1, 1.1, x, 0.62, 8, g); for(const sd of [-1,1]) wheel(g, x, sd*1.12, 0.62, 0.46, galv, 16); }
    // body with compartments
    B(lime, -5.2, 2.6, 1.0, 3.0, -1.3, 1.3, 0.1, g);
    for(const sd of [-1,1]) { B(dark, -5.0, 2.4, 0.95, 1.05, sd*1.3-0.05, sd*1.3+0.05, 0.01, g);
      for(const [x0,x1] of [[-4.9,-4.2],[-2.75,-2.4],[-1.4,-0.3],[0.1,1.0],[1.3,2.4]]) { B(paint(0xb1b927), x0, x1, 1.15, 2.7, sd*1.3-0.03, sd*1.3+0.03, 0.01, g); B(galv, x1-0.25, x1-0.1, 1.85, 1.9, sd*1.33-0.01, sd*1.33+0.01, 0.003, g); }
      B(team, -5.1, 2.5, 2.75, 2.9, sd*1.3-0.04, sd*1.3+0.04, 0.005, g); }
    for(const x of [3.3]) for(const sd of [-1,1]) B(lime, x-0.75, x+0.75, 1.32, 1.42, sd*1.12-0.3, sd*1.12+0.3, 0.02, g);
    for(const sd of [-1,1]) B(lime, -4.25, -1.15, 1.32, 1.42, sd*1.12-0.3, sd*1.12+0.3, 0.02, g);
    B(roofW, -5.15, 2.55, 3.0, 3.12, -1.25, 1.25, 0.04, g);
    // cab with big sloped windscreen
    K.extrude([[2.6,1.0],[5.1,1.0],[5.3,1.6],[5.3,2.1],[4.9,3.25],[2.6,3.25]], 2.6, lime, 0, g, 0.06);
    const ws = K.extrude([[5.29,2.15],[4.93,3.15],[4.99,3.17],[5.35,2.17]], 2.2, glass, 0, g, 0.01);
    for(const sd of [-1,1]) { B(glass, 3.6, 4.7, 2.15, 3.0, sd*1.3-0.03, sd*1.3+0.03, 0.005, g); mirror(g, 4.9, 2.7, sd*1.3, sd); }
    B(roofW, 2.6, 4.95, 3.25, 3.32, -1.25, 1.25, 0.02, g);
    lightBar(g, 3.6, 3.95, 3.32, -1.0, 1.0);
    B(dark, 5.2, 5.5, 0.6, 1.0, -1.25, 1.25, 0.03, g);
    for(const sd of [-1,1]) B(lamp, 5.28, 5.33, 1.3, 1.5, sd*0.9-0.15, sd*0.9+0.15, 0.005, g);
    // bumper turret and roof turret
    CY(steel, 0.12, 1.0, 1.25, 5.4, 0, 8, g); rod(galv, [5.4, 1.2, 0], [6.0, 1.3, 0], 0.06, 8, g);
    CY(steel, 0.25, 3.32, 3.5, 3.0, 0, 10, g); CY(galvDk, 0.12, 3.5, 3.9, 3.0, 0, 8, g); rod(galv, [3.0, 3.8, 0], [4.3, 3.65, 0], 0.08, 8, g);
    // roof hand rails, ladder at the back, beacons
    for(const sd of [-1,1]) { for(const x of [-4.8, -3.0, -1.2, 0.6, 2.2]) CY(galv, 0.025, 3.12, 3.55, x, sd*1.15, 5, g); B(galv, -4.85, 2.25, 3.52, 3.57, sd*1.15-0.025, sd*1.15+0.025, 0.004, g); }
    for(const dz of [0.5, 0.85]) bar(galv, [-5.25, 0.5, dz], [-5.25, 3.12, dz], 0.04, g);
    for(let y=0.8; y<3.0; y+=0.3) CZ(galv, 0.015, 0.5, 0.85, -5.25, y, 4, g);
    for(const sd of [-1,1]) { CY(redL, 0.09, 3.12, 3.3, -5.0, sd*1.05, 8, g); B(redL, -5.25, -5.2, 2.4, 2.7, sd*1.0-0.12, sd*1.0+0.12, 0.005, g); }
    for(let i=0;i<6;i++) B(i%2 ? red : white, -5.24, -5.2, 1.1, 1.4, -1.2+i*0.4, -0.84+i*0.4, 0.003, g);
    keepOut.push([-1, 12, 14.5, 18.6]);
  }

  // =====================================================================
  // AGE CARTS, FIRE BOTTLES, MAINTENANCE STAND, CHOCKS, CONES, FOD CANS
  // =====================================================================
  const cart = (x, z, rot, m, h, louvre) => { const g = veh(x, z, rot);
    for(const xx of [-0.75, 0.75]) { CZ(dark, 0.04, -0.6, 0.6, xx, 0.22, 6, g); for(const sd of [-1,1]) wheel(g, xx, sd*0.55, 0.22, 0.14, steel, 10); }
    B(galvDk, -1.0, 1.0, 0.3, 0.42, -0.45, 0.45, 0.02, g);
    B(m, -0.95, 0.95, 0.42, 0.42+h, -0.45, 0.45, 0.06, g);
    if(louvre) for(let x = -0.75; x < 0.6; x += 0.18) for(const sd of [-1,1]) B(dark, x, x+0.1, 0.6, 0.3+h, sd*0.45-0.02, sd*0.45+0.02, 0.003, g);
    bar(galvDk, [1.0, 0.36, 0], [1.9, 0.3, 0], 0.06, g); CY(steel, 0.06, 0.26, 0.34, 1.92, 0, 6, g);
    B(team, -0.97, 0.97, 0.42+h-0.18, 0.42+h-0.08, -0.47, 0.47, 0.005, g);
    return g; };
  { const g = cart(1.6, -14.8, 0.1, tug, 0.85, true); CZ(dark, 0.25, 0.45, 0.6, -0.5, 0.95, 12, g); CZ(galvDk, 0.28, 0.6, 0.64, -0.5, 0.95, 12, g); B(dark, 0.6, 0.9, 1.27, 1.35, -0.1, 0.1, 0.01, g); CY(dark, 0.05, 1.27, 1.6, 0.75, 0, 6, g); }
  { const g = cart(-2.4, -13.0, -0.3, tug, 0.6, true); CZ(galvDk, 0.22, -0.65, -0.45, 0.3, 0.75, 10, g); }
  keepOut.push([-4, 4, -16.5, -11.5]);
  const bottle = (x, z, rot) => { const g = veh(x, z, rot);
    CZ(dark, 0.03, -0.32, 0.32, 0, 0.18, 6, g); for(const sd of [-1,1]) wheel(g, 0, sd*0.3, 0.18, 0.08, steel, 10);
    CY(red, 0.17, 0.2, 1.05, 0.05, 0, 12, g); add(new THREE.SphereGeometry(0.17, 12, 6, 0, PI*2, 0, PI/2), red, 0.05, 1.05, 0, g);
    CY(steel, 0.04, 1.18, 1.28, 0.05, 0, 6, g);
    bar(galvDk, [-0.15, 0.2, 0], [-0.25, 1.2, 0], 0.035, g); CZ(galvDk, 0.025, -0.15, 0.15, -0.25, 1.2, 5, g);
    const h = add(new THREE.TorusGeometry(0.1, 0.02, 4, 10), dark, 0.25, 0.7, 0, g); h.rotation.y = PI/2;
    B(galvDk, 0.12, 0.24, 0.6, 0.66, -0.03, 0.03, 0.003, g); };
  bottle(9.6, -12.6, 0.4); bottle(9.4, -2.6, -0.3);
  // B-4 maintenance stand: wheeled base, steps, railed platform
  { const g = veh(-3.3, -16.6, 0.0);
    for(const [x,z] of [[-0.9,-0.55],[-0.9,0.55],[0.9,-0.55],[0.9,0.55]]) { CY(rubber, 0.09, 0, 0.18, x, z, 8, g); CY(galvDk, 0.04, 0.18, 0.3, x, z, 5, g); }
    B(tug, -1.0, 1.0, 0.3, 0.42, -0.6, 0.6, 0.02, g);
    for(const [x,z] of [[-0.85,-0.5],[-0.85,0.5],[0.1,-0.5],[0.1,0.5]]) CY(tug, 0.04, 0.42, 1.8, x, z, 6, g);
    B(galvDk, -0.95, 0.2, 1.8, 1.88, -0.58, 0.58, 0.01, g);
    for(const sd of [-1,1]) bar(tug, [0.15, 1.85, sd*0.5], [1.0, 0.42, sd*0.5], 0.06, g);
    for(let i=1;i<5;i++){ const x = 1.0 - i*0.18, y = 0.42 + i*0.29; B(galvDk, x-0.12, x+0.12, y-0.03, y+0.02, -0.48, 0.48, 0.005, g); }
    for(const [x,z] of [[-0.9,-0.55],[-0.9,0.55],[0.15,-0.55],[0.15,0.55]]) CY(tug, 0.025, 1.88, 2.85, x, z, 5, g);
    for(const sd of [-1,1]) { B(tug, -0.92, 0.17, 2.82, 2.88, sd*0.55-0.025, sd*0.55+0.025, 0.004, g); bar(tug, [0.15, 2.85, sd*0.55], [0.95, 1.2, sd*0.55], 0.04, g); }
    B(tug, -0.93, -0.87, 2.82, 2.88, -0.57, 0.57, 0.004, g);
  }
  const chockPair = (x, z, rot) => { const g = veh(x, z, rot);
    for(const sd of [-1,1]) { K.extrude([[-0.2,0],[0.2,0],[0.12,0.14],[-0.12,0.18]], 0.5, yellow, sd*0.45, g, 0.015);
      B(blackLine, -0.14, 0.14, 0.1, 0.15, sd*0.45-0.26, sd*0.45+0.26, 0.004, g); }
    B(rubber, -0.03, 0.03, 0.02, 0.05, -0.22, 0.22, 0.003, g); };
  chockPair(PX+2.9, HZ-3.2, PI/2); chockPair(PX+3.6, HZ-3.2, PI/2); chockPair(PX+2.9, HZ+3.3, PI/2+0.2);
  chockPair(18.0+3.6, 2.4+1.55, 0.0);
  const cone = (x, z) => { B(rubber, x-0.2, x+0.2, Y0, Y0+0.04, z-0.2, z+0.2, 0.01);
    add(new THREE.ConeGeometry(0.15, 0.55, 10), orange, x, Y0+0.31, z); CY(white, 0.1, Y0+0.3, Y0+0.38, x, z, 10, undefined, 0.085); };
  for(const [x,z] of [[PX-6.5,HZ-6.6],[PX-6.5,HZ+6.6],[PX+1.5,HZ-6.6],[PX+1.5,HZ+6.6],[-3.4,2.2],[22.4,-4.0]]) cone(x, z);
  const fod = (x, z) => { CY(tug, 0.3, Y0, Y0+0.85, x, z, 14); CY(dark, 0.32, Y0+0.85, Y0+0.93, x, z, 14); CY(dark, 0.05, Y0+0.93, Y0+1.0, x, z, 6);
    CY(blackLine, 0.305, Y0+0.5, Y0+0.6, x, z, 14); };
  fod(-4.6, 0.8); fod(-4.6, -14.8); fod(12.8, 5.6);
  keepOut.push([-5.5, -3.5, -1, 6]);

  // =====================================================================
  // MORE FLIGHT-LINE KIT: pickup, security SUV, light tower, containers
  // =====================================================================
  const car = (x, z, rot, body, len, cabTo, roofH, bedH, w=1.0) => { const g = veh(x, z, rot);
    const L = len/2;
    for(const xx of [L-0.85, -L+0.85]) { CZ(dark, 0.05, -w-0.05, w+0.05, xx, 0.38, 6, g); for(const sd of [-1,1]) wheel(g, xx, sd*(w-0.08), 0.38, 0.26, galv, 14); }
    B(body, -L, L, 0.42, 1.12, -w, w, 0.1, g);                           // lower body
    B(body, cabTo-1.9, cabTo, 1.12, roofH, -w+0.05, w-0.05, 0.1, g);      // cabin
    B(glass, cabTo-0.02, cabTo+0.04, 1.2, roofH-0.1, -w+0.15, w-0.15, 0.01, g);
    for(const sd of [-1,1]) { B(glass, cabTo-1.75, cabTo-0.15, 1.2, roofH-0.12, sd*(w-0.05)-0.03, sd*(w-0.05)+0.03, 0.005, g);
      B(body, cabTo-0.97, cabTo-0.88, 1.2, roofH-0.1, sd*(w-0.04)-0.03, sd*(w-0.04)+0.03, 0.003, g);
      mirror(g, cabTo-0.1, 1.3, sd*w, sd); B(lamp, L-0.03, L+0.02, 0.85, 1.0, sd*(w-0.25)-0.15, sd*(w-0.25)+0.12, 0.005, g); B(redL, -L-0.02, -L+0.03, 0.85, 1.05, sd*(w-0.15)-0.1, sd*(w-0.15)+0.1, 0.005, g);
      B(dark, L-1.4, L-0.3, 0.42, 0.5, sd*w-0.03, sd*w+0.03, 0.003, g); }
    B(dark, L-0.05, L+0.08, 0.45, 0.7, -w+0.05, w-0.05, 0.02, g); B(dark, -L-0.08, -L+0.05, 0.45, 0.65, -w+0.05, w-0.05, 0.02, g);
    B(dark, L-0.03, L+0.03, 0.75, 0.95, -0.45, 0.45, 0.01, g);
    if(bedH) { for(const sd of [-1,1]) B(body, -L, cabTo-1.95, 1.12, bedH, sd*w-0.07, sd*w, 0.02, g); B(body, -L, -L+0.07, 1.12, bedH, -w, w, 0.02, g); B(dark, -L+0.07, cabTo-1.95, 1.1, 1.14, -w+0.07, w-0.07, 0.005, g); }
    return g; };
  { const g = car(15.3, -10.6, PI, paint(0xe9e8e2), 5.9, 1.0, 1.95, 1.45); B(team, -2.95, 2.95, 0.95, 1.05, -1.02, -1.0, 0.003, g); B(team, -2.95, 2.95, 0.95, 1.05, 1.0, 1.02, 0.003, g);
    CY(M(0xe69a1c), 0.1, 1.95, 2.08, 0.1, 0, 10, g); B(dark, -1.5, -0.6, 1.14, 1.4, -0.8, 0.8, 0.02, g); }
  { const suv = paint(0x2f3f5c); const g = car(-0.2, 4.0, 0, suv, 5.1, 1.4, 1.95, 0); B(suv, -2.55, -0.55, 1.12, 1.95, -0.95, 0.95, 0.1, g);
    for(const sd of [-1,1]) B(glass, -2.3, -0.6, 1.25, 1.83, sd*0.95-0.03, sd*0.95+0.03, 0.005, g);
    B(white, -1.0, 0.6, 0.6, 1.0, -1.02, -1.0, 0.003, g); B(white, -1.0, 0.6, 0.6, 1.0, 1.0, 1.02, 0.003, g);
    lightBar(g, 0.1, 0.4, 1.95, -0.7, 0.7); }
  keepOut.push([12, 18.5, -12, -9.2], [-3, 3, 2.8, 5.2]);
  // portable light tower trailer
  { const g = veh(8.0, -17.5, 0); keepOut.push([6.5, 10.5, -19.5, -15.8]);
    CZ(dark, 0.04, -0.8, 0.8, 0, 0.3, 6, g); for(const sd of [-1,1]) wheel(g, 0, sd*0.75, 0.3, 0.2, steel, 12);
    B(tug, -1.2, 1.2, 0.4, 1.4, -0.6, 0.6, 0.06, g);
    for(let x=-0.9; x<0.9; x+=0.2) for(const sd of [-1,1]) B(dark, x, x+0.1, 0.6, 1.2, sd*0.6-0.02, sd*0.6+0.02, 0.003, g);
    bar(galvDk, [1.2, 0.5, 0], [2.1, 0.35, 0], 0.07, g); CY(steel, 0.05, 0.05, 0.4, 2.05, 0, 6, g);
    for(const [x,z] of [[-1.0,-0.9],[-1.0,0.9],[1.0,-0.9],[1.0,0.9]]) { bar(galvDk, [x, 0.6, z*0.6], [x, 0.6, z*1.5], 0.06, g); CY(galvDk, 0.03, 0, 0.6, x, z*1.5, 5, g); CY(steel, 0.08, 0, 0.03, x, z*1.5, 6, g); }
    CY(galv, 0.09, 1.4, 6.5, -0.8, 0, 8, g); CY(galv, 0.06, 6.5, 8.0, -0.8, 0, 8, g);
    B(galvDk, -0.9, -0.7, 7.9, 8.05, -1.0, 1.0, 0.01, g);
    for(const dz of [-0.75, -0.25, 0.25, 0.75]) { const h = B(dark, -0.68, -0.48, 7.85, 8.25, dz-0.2, dz+0.2, 0.02, g); B(lamp, -0.5, -0.46, 7.9, 8.2, dz-0.16, dz+0.16, 0.003, g); }
  }
  // shipping containers with corrugated sides
  const conex = (x0, x1, z0, z1, m, dk) => {
    B(m, x0, x1, Y0, Y0+2.6, z0, z1, 0.04);
    for(let x = x0+0.25; x < x1-0.2; x += 0.3) for(const zf of [z0, z1]) B(dk, x-0.06, x+0.06, Y0+0.15, Y0+2.45, zf-0.03, zf+0.03, 0.004);
    for(const xf of [x0, x1]) { for(const dz of [-0.35, 0.35]) B(galv, xf-0.03, xf+0.03, Y0+0.2, Y0+2.4, (z0+z1)/2+dz-0.03, (z0+z1)/2+dz+0.03, 0.003); }
    B(dk, x0, x1, Y0+2.55, Y0+2.62, z0+0.05, z1-0.05, 0.01);
    for(const xf of [x0+0.1, x1-0.1]) for(const zf of [z0+0.1, z1-0.1]) B(dark, xf-0.12, xf+0.12, Y0, Y0+0.15, zf-0.12, zf+0.12, 0.01);
    B(team, x1-0.03, x1+0.02, Y0+1.9, Y0+2.2, z0+0.2, z1-0.2, 0.003);
  };
  conex(13.0, 19.06, 6.3, 8.74, paint(0x6d7356), paint(0x5a5f46));
  conex(13.4, 16.4, 9.0, 10.4, paint(0x8a6a4a), paint(0x735638));
  keepOut.push([12.5, 19.5, 5.8, 10.8]);
  // pallet of crates beside the containers
  B(paint(0x8b6d47), 19.4, 20.6, Y0, Y0+0.15, 6.4, 7.6, 0.01);
  for(const [x,z,h] of [[19.7,6.7,0.6],[20.3,6.7,0.6],[19.7,7.3,0.6],[20.3,7.3,0.9]]) B(olive, x-0.28, x+0.28, Y0+0.15, Y0+0.15+h, z-0.28, z+0.28, 0.03);
  keepOut.push([19, 21, 6, 8]);

  // =====================================================================
  // FLOODLIGHT POLES, WINDSOCK, JERSEY BARRIERS
  // =====================================================================
  const flood = (x, z, aimX, aimZ) => {
    CY(concreteDk, 0.45, Y0, Y0+0.6, x, z, 10);
    CY(galv, 0.14, Y0+0.6, Y0+13.0, x, z, 10, undefined, 0.09);
    B(galvDk, x-0.15, x+0.15, Y0+1.0, Y0+1.5, z-0.2, z+0.02, 0.01);
    const g = group(x, Y0+13.0, z); g.rotation.y = Math.atan2(-(aimZ-z), aimX-x);
    B(galvDk, -0.15, 0.15, -0.05, 0.1, -1.1, 1.1, 0.01, g);
    for(const dz of [-0.85, -0.3, 0.3, 0.85]) { CY(galvDk, 0.03, 0.1, 0.35, 0, dz, 5, g);
      const h = add(box(0.18, 0.4, 0.45, 0.02), dark, 0.12, 0.45, dz, g); h.rotation.z = -0.5;
      const l = add(box(0.03, 0.32, 0.38, 0.005), lamp, 0.22, 0.4, dz, g); l.rotation.z = -0.5; }
    for(let y = Y0+2.5; y < Y0+12.5; y += 0.5) { bar(galv, [x+0.13, y, z-0.15], [x+0.13, y, z+0.15], 0.02); }
    CY(galv, 0.018, Y0+2.5, Y0+12.5, x+0.13, z-0.15, 4); CY(galv, 0.018, Y0+2.5, Y0+12.5, x+0.13, z+0.15, 4);
    for(const [dx,dz] of [[-0.6,0],[0.6,0],[0,-0.6],[0,0.6]]) { CY(yellow, 0.08, Y0, Y0+1.1, x+dx, z+dz, 8); }
  };
  flood(-4.2, -18.4, 5, -7); flood(-4.6, 4.5, 5, -2); flood(11.6, -18.4, 6, -7); flood(11.8, 18.4, 4, 10);
  keepOut.push([-5.5, -3, -19.5, -17], [-5.5, -3.5, 3.5, 5.5], [10.6, 12.8, -19.5, -17], [10.8, 13, 17, 19.5]);
  // windsock on a hinged pole with a lit ring frame
  { const x = 23.2, z = 8.0;
    CY(concreteDk, 0.7, Y0, Y0+0.12, x, z, 14); CY(white, 0.72, Y0+0.02, Y0+0.1, x, z, 14);
    CY(galvDk, 0.12, Y0+0.12, Y0+1.0, x, z, 8);
    B(galv, x-0.1, x+0.1, Y0+0.9, Y0+1.25, z-0.18, z+0.18, 0.01); CZ(steel, 0.05, z-0.22, z+0.22, x, Y0+1.1, 6);
    CY(galv, 0.07, Y0+1.1, Y0+6.0, x, z, 8, undefined, 0.05);
    CY(galvDk, 0.08, Y0+5.9, Y0+6.15, x, z, 8);
    rod(galv, [x, Y0+6.05, z], [x, Y0+6.05, z-0.55], 0.03, 5);
    const sg = group(x, Y0+6.05-0.45, z-1.0); sg.rotation.x = -0.12;   // sock streams toward -z
    const ring = add(new THREE.TorusGeometry(0.45, 0.035, 5, 16), galv, 0, 0, 0.45, sg);
    const rs = [0.44, 0.39, 0.34, 0.29, 0.24, 0.2]; const sockO = M(0xe8691c, {side:THREE.DoubleSide}), sockW = M(0xf0efe8, {side:THREE.DoubleSide});
    for(let i=0;i<5;i++){ const c = add(new THREE.CylinderGeometry(rs[i+1], rs[i], 0.72, 14, 1, true), i%2 ? sockW : sockO, 0, 0, 0.45 - 0.36 - i*0.72, sg); c.rotation.x = -PI/2; }
    add(new THREE.SphereGeometry(0.07, 6, 4), redL, x, Y0+6.22, z);
    keepOut.push([22, 24.5, 6.5, 9.5]);
  }
  // jersey barriers
  const jersey = (x, z, rot) => { const g = veh(x, z, rot);
    const prof = [[-0.3,0],[0.3,0],[0.3,0.08],[0.17,0.26],[0.08,0.81],[-0.08,0.81],[-0.17,0.26],[-0.3,0.08]];
    const j = K.extrude(prof, 3.0, concreteDk, 0, g, 0.02); j.rotation.y = PI/2;
    for(const dx of [-1.0, 1.0]) { const lp = add(new THREE.TorusGeometry(0.08, 0.02, 4, 8, PI), steel, dx, 0.81, 0, g); }
    B(yellow, 1.3, 1.45, 0.55, 0.7, -0.14, 0.14, 0.004, g);
    return g; };
  for(const [x,z,r] of [[16.0,10.9,0],[19.1,10.9,0],[22.2,13.5,PI/2],[22.2,16.6,PI/2],[16.4,-18.0,PI/2],[16.4,-14.9,PI/2],[18.6,-12.4,0],[21.7,-12.4,0]]) jersey(x, z, r);
  keepOut.push([14, 23, 10.3, 19], [15.5, 25, -19.5, -11.8]);

  // =====================================================================
  // APRON FITTINGS: tie-down rings, grounding points, trench drain, hydrant pits
  // =====================================================================
  for(let x = -2.5; x <= 22.5; x += 2.5) for(let z = -17.5; z <= 17.5; z += 2.5){
    if(Math.abs(z - HZ) < 0.5 || Math.abs(z - SZ) < 0.5 || Math.abs(x % 5) < 0.1 && Math.abs(z % 5) < 0.1) continue;
    if(!free(x, z) || !free(x+0.4, z+0.4) || !free(x-0.4, z-0.4)) continue;
    CY(dark, 0.2, Y0, Y0+0.015, x, z, 10);
    const t = add(new THREE.TorusGeometry(0.13, 0.03, 4, 10), galvDk, x, Y0+0.03, z); t.rotation.x = PI/2;
  }
  for(const [x,z] of [[PX-3, HZ-4.2],[PX-3, HZ+4.2],[PX+4.6, HZ-1.8],[1.0, -10.6],[1.0, 12.9],[13.4, 12.6]]) {
    if(!free(x,z)) continue; CY(steel, 0.04, Y0, Y0+0.18, x, z, 6); CY(red, 0.06, Y0+0.18, Y0+0.24, x, z, 8); B(white, x-0.3, x+0.3, Y0, Y0+0.014, z-0.3, z+0.3, 0.002); CY(dark, 0.15, Y0, Y0+0.02, x, z, 8);
  }
  for(let z = HZ-8.6; z < HZ+8.6; z += 1.0) B(dark, HX1+3.05, HX1+3.35, Y0, Y0+0.016, z, z+0.9, 0.002);
  for(const [x,z] of [[PX-4, HZ+5.4],[12.6, -3.6]]) { B(galvDk, x-0.5, x+0.5, Y0, Y0+0.02, z-0.5, z+0.5, 0.004); for(let k=-0.35;k<0.4;k+=0.14) B(dark, x+k-0.03, x+k+0.03, Y0+0.02, Y0+0.03, z-0.45, z+0.45, 0.002); }

  // =====================================================================
  // CONCERTINA WIRE along the top of the fence
  // =====================================================================
  const coils = (ax, az, bx, bz, ox, oz) => { const L = Math.hypot(bx-ax, bz-az), n = Math.floor(L/0.5), ang = Math.atan2(bz-az, bx-ax);
    for(let i=0;i<=n;i++){ const t = i/n, x = ax+(bx-ax)*t + ox*0.2, z = az+(bz-az)*t + oz*0.2;
      const c = add(new THREE.TorusGeometry(0.24, 0.012, 3, 10), galv, x, Y0+FH+0.3, z);
      c.rotation.y = -ang + PI/2 + (i%2 ? 0.3 : -0.3); } };
  coils(-FE, -19.2, -FE, 19.2, -1, 0);
  coils(-FE+0.3, -19.5, FE-0.2, -19.5, 0, -1);
  coils(-FE+0.3, 19.5, -24.5+0.445*49-0.2, 19.5, 0, 1); coils(-24.5+0.6*49+0.2, 19.5, FE-0.2, 19.5, 0, 1);

  // =====================================================================
  // UTILITY STRIP between hangar and shelter: transformer, air receiver, pipes
  // =====================================================================
  { B(concreteDk, -21.5, -17.5, Y0, Y0+0.15, 3.7, 5.4, 0.02);
    B(paint(0x4d6b4e), -21.2, -18.9, Y0+0.15, Y0+1.7, 3.9, 5.2, 0.04);
    for(let x = -21.0; x < -19.0; x += 0.25) B(paint(0x3f5a40), x, x+0.08, Y0+0.3, Y0+1.5, 5.18, 5.32, 0.005);
    for(const dx of [-20.6, -20.0, -19.4]) { CY(dark, 0.06, Y0+1.7, Y0+2.1, dx, 4.3, 8); CY(white, 0.08, Y0+2.1, Y0+2.18, dx, 4.3, 8); }
    B(yellow, -21.22, -18.88, Y0+1.25, Y0+1.45, 3.88, 3.9, 0.002);
    for(const x of [-18.6, -17.7]) B(dark, x-0.12, x+0.12, Y0+0.15, Y0+0.55, 4.2, 4.9, 0.01);
    const tank = CX(galv, 0.5, -18.9, -17.4, Y0+0.95, 4.55, 14);
    for(const x of [-18.9, -17.4]) add(new THREE.SphereGeometry(0.5, 12, 6), galv, x, Y0+0.95, 4.55).scale.set(0.35, 1, 1);
    CY(steel, 0.03, Y0+1.45, Y0+1.75, -18.1, 4.55, 6); CY(red, 0.06, Y0+1.75, Y0+1.82, -18.1, 4.55, 8);
    for(const y of [Y0+2.6, Y0+3.0]) { CX(galvDk, 0.06, -22.8, -6.9, y, 3.62, 8); }
    for(let x = -22; x < -7; x += 2.5) B(galvDk, x-0.04, x+0.04, Y0+2.5, Y0+3.1, 3.5, 3.72, 0.003);
    B(steelP, -16.5, -15.7, Y0, Y0+1.6, 3.5, 3.85, 0.02); B(red, -16.45, -15.75, Y0+1.0, Y0+1.5, 3.85, 3.88, 0.003);
    B(steelP, -13.5, -12.3, Y0+0.6, Y0+1.9, 3.5, 3.75, 0.02); CY(galvDk, 0.05, Y0+1.9, Y0+2.55, -12.9, 3.62, 6);
  }
  // wall packs along both hangar walls and the shelter footings
  for(const sd of [-1,1]) for(const x of [HX0+3.8, HX0+12.8]) { const zf = HZ+sd*(HR+0.03); B(dark, x-0.18, x+0.18, Y0+4.0, Y0+4.3, zf-(sd<0?0.25:0), zf+(sd>0?0.25:0), 0.01); B(lamp, x-0.15, x+0.15, Y0+3.97, Y0+4.0, zf-(sd<0?0.22:0)+(sd<0?0:0.02), zf+(sd>0?0.22:0)-(sd>0?0:0.02), 0.003); }
  // inner arches in the hangar (seen through the doors)
  for(let k=1; k<=4; k++){ const t = new THREE.Mesh(new THREE.TorusGeometry(HR-HT-0.12, 0.13, 4, 24, PI), steelP); t.position.set(0, HWALL, k*HLEN/5); t.castShadow = t.receiveShadow = true; HG.add(t); }
  // a spare tug parked inside the hangar
  { const g = group(HX1-4.5, Y0+0.02, HZ-1.5); g.rotation.y = 0.4;
    B(tug, -1.5, 1.5, 0.3, 0.9, -0.7, 0.7, 0.08, g);
    for(const x of [-1.0, 1.0]) { CZ(dark, 0.05, -0.9, 0.9, x, 0.35, 6, g); for(const sd of [-1,1]) wheel(g, x, sd*0.85, 0.35, 0.28); }
    B(dark, -0.9, -0.3, 0.9, 1.0, -0.35, 0.35, 0.02, g); B(dark, -0.95, -0.85, 1.0, 1.5, -0.35, 0.35, 0.02, g); }

  // =====================================================================
  // STEP VAN (flight-line expediter truck)
  // =====================================================================
  { const g = veh(16.5, -4.4, PI); const body = paint(0xe9e8e2);
    for(const xx of [2.0, -1.7]) { CZ(dark, 0.06, -1.1, 1.1, xx, 0.42, 6, g); for(const sd of [-1,1]) wheel(g, xx, sd*1.0, 0.42, 0.3, galv, 14); }
    B(body, -3.1, 2.4, 0.5, 3.0, -1.15, 1.15, 0.1, g);
    K.frustum([[2.4,-1.12],[3.1,-1.12],[3.1,1.12],[2.4,1.12]], [[2.4,-1.1],[2.75,-1.1],[2.75,1.1],[2.4,1.1]], 0.5, 1.4, body, g);
    B(body, 2.38, 2.8, 1.4, 2.7, -1.1, 1.1, 0.06, g);
    B(glass, 2.78, 2.84, 1.6, 2.5, -1.0, 1.0, 0.01, g);
    for(const sd of [-1,1]) { B(glass, 1.5, 2.3, 1.6, 2.4, sd*1.15-0.03, sd*1.15+0.03, 0.005, g); mirror(g, 2.7, 2.2, sd*1.12, sd);
      B(team, -3.05, 2.3, 2.6, 2.75, sd*1.16-0.02, sd*1.16+0.02, 0.003, g);
      for(const x of [-2.6, -1.0, 0.6]) B(galv, x, x+0.08, 1.2, 1.4, sd*1.16-0.02, sd*1.16+0.02, 0.003, g); }
    B(dark, -0.6, 0.6, 0.55, 2.6, 1.13, 1.18, 0.005, g);
    B(dark, -3.18, -3.08, 0.5, 2.8, -0.9, 0.9, 0.01, g); B(dark, -3.4, -3.08, 0.4, 0.55, -1.1, 1.1, 0.02, g);
    for(const sd of [-1,1]) { B(redL, -3.2, -3.15, 1.2, 1.5, sd*0.95-0.1, sd*0.95+0.1, 0.005, g); B(lamp, 3.08, 3.13, 0.8, 1.0, sd*0.85-0.15, sd*0.85+0.15, 0.005, g); }
    B(dark, 3.05, 3.25, 0.4, 0.6, -1.1, 1.1, 0.02, g);
    CY(M(0xe69a1c), 0.09, 3.0, 3.14, 1.0, 0, 10, g); B(galvDk, -2.5, 0.5, 3.0, 3.08, -0.9, 0.9, 0.01, g);
    keepOut.push([13, 20, -5.8, -3]);
  }

  // =====================================================================
  // AIR CART + NITROGEN CART by the shelter, spare tug at the shelter doors
  // =====================================================================
  { const g = cart(-3.2, 15.6, PI/2+0.2, tug, 0.7, true); CY(dark, 0.08, 1.12, 1.4, -0.6, 0.2, 8, g); }
  { const g = veh(-4.0, 9.9, -PI/2+0.3);
    for(const xx of [-0.6, 0.6]) { CZ(dark, 0.04, -0.55, 0.55, xx, 0.2, 6, g); for(const sd of [-1,1]) wheel(g, xx, sd*0.5, 0.2, 0.12, steel, 10); }
    B(galvDk, -0.85, 0.85, 0.28, 0.4, -0.42, 0.42, 0.02, g);
    for(const dz of [-0.2, 0.2]) { CX(paint(0x4a5a6e), 0.18, -0.8, 0.7, 0.62, dz, 12, g); CX(steel, 0.05, 0.7, 0.82, 0.62, dz, 6, g); }
    bar(galvDk, [0.85, 0.34, 0], [1.6, 0.28, 0], 0.05, g); CY(steel, 0.05, 0.24, 0.32, 1.62, 0, 6, g);
    for(const x of [-0.85, 0.85]) bar(galvDk, [x, 0.4, -0.42], [x, 0.9, 0], 0.04, g);
  }
  keepOut.push([-5.5, -1.5, 8.5, 17.5]);

  // =====================================================================
  // TOWER AND RADAR EXTRAS
  // =====================================================================
  // satellite dish and HVAC units on the base roof, planters with shrubs at the door
  { const d = add(new THREE.CylinderGeometry(0.55, 0.1, 0.18, 14), white, 19.9, Y0+5.0, 17.3); d.rotation.z = 0.9; d.rotation.y = 0.6;
    CY(galvDk, 0.05, Y0+4.03, Y0+4.85, 19.8, 17.4, 6); B(galvDk, 19.3, 20.3, Y0+4.03, Y0+4.12, 16.9, 17.9, 0.01); }
  for(const z of [TZ-1.7, TZ+1.7]) { B(concreteDk, 21.1, 21.8, Y0, Y0+0.5, z-0.45, z+0.45, 0.03);
    add(new THREE.IcosahedronGeometry(0.42, 0), paint(0x4e6b34), 21.45, Y0+0.82, z); add(new THREE.IcosahedronGeometry(0.3, 0), paint(0x5d7a3c), 21.45, Y0+1.15, z+0.12); }
  for(const z of [TZ-2.7, TZ+2.7]) { CY(yellow, 0.1, Y0, Y0+1.0, 22.1, z, 8); CY(dark, 0.1, Y0+0.75, Y0+0.82, 22.1, z, 8); }
  B(galv, TX-0.6, TX+0.6, Y0+16.4, Y0+17.0, TZ+0.4, TZ+1.3, 0.03); CY(dark, 0.3, Y0+17.0, Y0+17.04, TX, TZ+0.85, 12);
  for(const [x,z] of [[TX-2.4,TZ-2.4],[TX+2.4,TZ+2.4]]) { CY(galv, 0.025, Y0+16.4, Y0+18.4, x, z, 5); CY(galvDk, 0.05, Y0+16.4, Y0+16.6, x, z, 6); }
  // radar standby generator and fuel tank
  { B(concreteDk, 21.9, 24.4, Y0, Y0+0.12, -15.4, -13.6, 0.02);
    B(paint(0x6d7356), 22.0, 24.0, Y0+0.12, Y0+1.5, -15.2, -13.8, 0.05);
    for(let x = 22.2; x < 23.8; x += 0.2) B(paint(0x5a5f46), x, x+0.1, Y0+0.4, Y0+1.3, -13.82, -13.76, 0.003);
    CY(dark, 0.06, Y0+1.5, Y0+2.1, 23.6, -14.2, 6); CY(dark, 0.08, Y0+2.1, Y0+2.18, 23.6, -14.2, 6);
    B(team, 23.98, 24.02, Y0+1.0, Y0+1.3, -15.0, -14.0, 0.003);
    CX(galvDk, 0.05, 21.5, 22.0, Y0+0.6, -14.5, 6);
  }
  keepOut.push([21.5, 24.6, -15.6, -13.4]);
  // fire hydrants and warning signs
  for(const [x,z] of [[12.6, -15.6],[-5.4, -11.0],[12.6, 12.0]]) { CY(red, 0.14, Y0, Y0+0.75, x, z, 10); add(new THREE.SphereGeometry(0.14, 10, 5, 0, PI*2, 0, PI/2), red, x, Y0+0.75, z); CX(red, 0.06, x-0.24, x+0.24, Y0+0.5, z, 8); CY(white, 0.17, Y0+0.6, Y0+0.66, x, z, 10); CY(steel, 0.04, Y0+0.89, Y0+0.97, x, z, 6); }
  const sign = (x, z, rot, faceM) => { const g = veh(x, z, rot);
    for(const dz of [-0.5, 0.5]) CY(galv, 0.04, 0, 2.0, 0, dz, 6, g);
    B(faceM, 0.04, 0.09, 1.2, 2.0, -0.75, 0.75, 0.01, g); B(white, 0.09, 0.11, 1.35, 1.85, -0.6, 0.6, 0.003, g); B(galvDk, -0.01, 0.04, 1.2, 2.0, -0.75, 0.75, 0.003, g); };
  sign(-4.8, -18.0, 0, red); sign(-4.9, 2.4, 0, red); sign(-1.0, 18.3, -PI/2, red); sign(12.8, 9.0, 0, team); sign(12.6, -12.6, 0, yellow);
  // painted boxes around the AGE and vehicle parking positions
  const box4 = (x0, x1, z0, z1, m) => { strip(m, x0,z0, x1,z0, 0.12, Y0, YL); strip(m, x0,z1, x1,z1, 0.12, Y0, YL); strip(m, x0,z0, x0,z1, 0.12, Y0, YL); strip(m, x1,z0, x1,z1, 0.12, Y0, YL); };
  box4(-0.3, 3.8, -16.0, -13.6, white); box4(-4.2, -0.6, -14.3, -11.7, white); box4(-4.6, -1.9, -17.6, -15.6, white);
  box4(11.9, 18.8, -12.0, -9.2, white); box4(12.7, 24.3, 0.6, 4.2, white); box4(12.8, 20.2, -5.8, -3.0, white);
  box4(-0.8, 11.4, 15.0, 18.2, red);

  // =====================================================================
  // FINISHING DETAIL
  // =====================================================================
  // back gable corrugation ribs and an emergency lamp
  for(let u = -HR+0.4; u < HR-0.3; u += 0.8){
    const top = archY(u) - 0.25, bot = Y0+0.35;
    const zc = HZ+u; if(Math.abs(zc-(HZ+3.7)) < 0.75 || Math.abs(zc-(HZ-6)) < 0.85 || Math.abs(zc-(HZ-3)) < 0.85) { B(sidingDk, HX0-0.04, HX0+0.03, Y0+7.85, top, zc-0.05, zc+0.05, 0.005); continue; }
    B(sidingDk, HX0-0.04, HX0+0.03, bot, top, zc-0.05, zc+0.05, 0.005);
  }
  B(dark, HX0-0.3, HX0-0.03, Y0+2.5, Y0+2.75, HZ+3.5, HZ+3.9, 0.01); B(lamp, HX0-0.32, HX0-0.28, Y0+2.47, Y0+2.52, HZ+3.55, HZ+3.85, 0.003);
  B(steelP, HX0-0.25, HX0-0.03, Y0+0.8, Y0+2.0, HZ+6.0, HZ+7.0, 0.02); CY(galvDk, 0.04, Y0+2.0, Y0+HWALL, HX0-0.12, HZ+6.5, 6);
  // headwall vertical joints on the shelter
  for(const z of [SZ-6.0, SZ+6.0]) B(concreteDk, SX1+0.6, SX1+0.63, Y0+0.3, Y0+7.8, z-0.03, z+0.03, 0.003);
  for(const z of [SZ-4.2, SZ-2.1, SZ, SZ+2.1, SZ+4.2]) B(concreteDk, SX1+0.6, SX1+0.63, Y0+6.25, Y0+6.65, z-0.03, z+0.03, 0.003);
  // door-jamb guards at the hangar door edges (yellow/black)
  for(const z of [HZ-DW-0.35, HZ+DW+0.35]) for(let i=0;i<6;i++) B(i%2 ? blackLine : yellow, HX1, HX1+0.25, Y0+i*0.25, Y0+(i+1)*0.25, z-0.2, z+0.2, 0.01);
  // green centreline lights along the hangar taxi line
  for(let x = 0; x <= 21; x += 7) { CY(dark, 0.14, Y0, Y0+0.03, x+0.5, HZ+0.35, 8); add(new THREE.SphereGeometry(0.07, 8, 4, 0, PI*2, 0, PI/2), greenL, x+0.5, Y0+0.03, HZ+0.35); }
  // rolling tool chests by the parking spot
  for(const [x,z,r] of [[PX-5.2, HZ-5.6, 0.3],[PX-3.6, HZ+6.6, -0.2]]) { const g = veh(x, z, r);
    for(const [dx,dz] of [[-0.35,-0.25],[-0.35,0.25],[0.35,-0.25],[0.35,0.25]]) CY(rubber, 0.06, 0, 0.12, dx, dz, 8, g);
    B(red, -0.45, 0.45, 0.12, 1.0, -0.3, 0.3, 0.03, g);
    for(let y = 0.3; y < 0.95; y += 0.16) B(galv, 0.45, 0.48, y, y+0.03, -0.22, 0.22, 0.003, g);
    B(dark, -0.45, 0.45, 1.0, 1.04, -0.3, 0.3, 0.01, g); bar(galv, [-0.45, 0.9, -0.25], [-0.62, 0.9, -0.25], 0.03, g); bar(galv, [-0.45, 0.9, 0.25], [-0.62, 0.9, 0.25], 0.03, g); CZ(galv, 0.02, -0.27, 0.27, -0.62, 0.9, 5, g); }
  // spill pallet with oil drums beside the hangar
  { B(yellow, -9.0, -7.6, Y0, Y0+0.3, 4.0, 5.3, 0.02);
    for(const [x,z] of [[-8.65,4.32],[-7.95,4.32],[-8.65,4.98],[-7.95,4.98]]) { CY(paint(0x2f5b8a), 0.29, Y0+0.3, Y0+1.18, x, z, 12); CY(dark, 0.3, Y0+0.62, Y0+0.66, x, z, 12); CY(dark, 0.3, Y0+0.92, Y0+0.96, x, z, 12); } }
  // dumpster and picnic table by the tower
  { B(paint(0x2f5d3a), 12.9, 13.9, Y0+0.15, Y0+1.3, 13.0, 14.9, 0.04); B(dark, 12.85, 13.95, Y0+1.3, Y0+1.36, 12.95, 14.95, 0.01);
    for(const [x,z] of [[13.0,13.1],[13.0,14.8],[13.8,13.1],[13.8,14.8]]) CY(rubber, 0.07, Y0, Y0+0.15, x, z, 8);
    for(const z of [13.5, 14.4]) B(galv, 13.88, 13.95, Y0+0.7, Y0+0.78, z-0.3, z+0.3, 0.003); }
  keepOut.push([12.4, 14.2, 12.6, 15.3]);
  // spare tug at the shelter doors
  { const g = veh(-2.4, 12.25, PI);
    B(tug, -1.6, 1.6, 0.3, 0.9, -0.7, 0.7, 0.08, g);
    for(const x of [-1.05, 1.05]) { CZ(dark, 0.05, -0.92, 0.92, x, 0.36, 6, g); for(const sd of [-1,1]) { wheel(g, x, sd*0.86, 0.36, 0.3); B(tug, x-0.45, x+0.45, 0.82, 0.9, sd*0.86-0.2, sd*0.86+0.2, 0.02, g); } }
    B(dark, -0.9, -0.2, 0.9, 1.0, -0.35, 0.35, 0.02, g); B(dark, -0.95, -0.82, 1.0, 1.55, -0.35, 0.35, 0.02, g);
    rod(dark, [0.2, 0.9, 0], [-0.15, 1.4, 0], 0.03, 5, g);
    for(const [x,z] of [[-1.5,-0.6],[-1.5,0.6],[0.4,-0.6],[0.4,0.6]]) CY(dark, 0.035, 0.9, 2.1, x, z, 6, g);
    B(dark, -1.58, 0.48, 2.08, 2.15, -0.66, 0.66, 0.02, g); CY(M(0xe69a1c), 0.08, 2.15, 2.28, -0.5, 0, 8, g);
    B(team, -1.62, 1.62, 0.55, 0.65, -0.72, -0.7, 0.004, g); B(team, -1.62, 1.62, 0.55, 0.65, 0.7, 0.72, 0.004, g);
    for(const sd of [-1,1]) B(lamp, 1.58, 1.64, 0.65, 0.8, sd*0.45-0.1, sd*0.45+0.1, 0.005, g);
    B(dark, 1.6, 1.9, 0.35, 0.5, -0.12, 0.12, 0.01, g);
  }
  // chocks under the parked trucks
  for(const [x,z,r] of [[5.2+3.3+0.75, 16.6-1.12, 0], [5.2+3.3+0.75, 16.6+1.12, 0], [15.3-2.1-0.5, -10.6-0.92, 0], [16.5+1.7-0.45, -4.4+1.0, 0]]) { const g = veh(x, z, r); K.extrude([[-0.16,0],[0.16,0],[0.1,0.12],[-0.1,0.15]], 0.3, yellow, 0, g, 0.01); }

  // flagpole with a plain team-colour banner by the tower
  { const x = 13.3, z = 16.7;
    CY(concreteDk, 0.35, Y0, Y0+0.25, x, z, 10); CY(galv, 0.07, Y0+0.25, Y0+9.5, x, z, 8, undefined, 0.045);
    add(new THREE.SphereGeometry(0.09, 8, 6), M(0xc8a64a), x, Y0+9.55, z);
    CY(galv, 0.012, Y0+1.2, Y0+9.3, x+0.07, z, 4);
    B(team, x-0.01, x+0.01, Y0+8.1, Y0+9.3, z+0.04, z+1.9, 0.004); B(white, x-0.012, x+0.012, Y0+8.6, Y0+8.8, z+0.04, z+1.9, 0.003);
    B(galvDk, x+0.04, x+0.12, Y0+1.15, Y0+1.25, z-0.04, z+0.04, 0.005); }
  keepOut.push([12.8, 13.8, 16.2, 18.8]);
  // bollards along the tower base and the shelter corner
  for(const z of [12.2, 13.9, 16.1, 17.8]) { CY(yellow, 0.11, Y0, Y0+1.0, 13.55, z, 8); CY(dark, 0.115, Y0+0.75, Y0+0.82, 13.55, z, 8); }
  for(const z of [SZ-6.6, SZ+6.6]) { CY(yellow, 0.12, Y0, Y0+1.0, SX1+1.9, z, 8); CY(dark, 0.125, Y0+0.75, Y0+0.82, SX1+1.9, z, 8); }
  // restricted-area plates on the fence
  for(let x = -20; x <= 20; x += 8) for(const zf of [-19.47, 19.47]) { if(zf > 0 && x > -3 && x < 6) continue; B(white, x-0.4, x+0.4, Y0+1.2, Y0+1.7, zf-0.02, zf+0.02, 0.003); B(red, x-0.4, x+0.4, Y0+1.55, Y0+1.7, zf-0.025, zf+0.025, 0.002); }
  // more radome panel seams
  for(const a of [PI/4, 3*PI/4]) { const t = add(new THREE.TorusGeometry(2.11, 0.025, 4, 28, PI), radome, RX, Y0+RH+2.6, RZ); t.rotation.y = a; }
  // shelter rear wall louvres
  for(const sd of [-1,1]) { B(galvDk, SX0-0.06, SX0, Y0+4.3, Y0+5.2, SZ+sd*3.3-0.6, SZ+sd*3.3+0.6, 0.01); for(let y = Y0+4.4; y < Y0+5.15; y += 0.15) B(galv, SX0-0.12, SX0-0.04, y, y+0.05, SZ+sd*3.3-0.55, SZ+sd*3.3+0.55, 0.003); }
  // fire extinguisher cabinets on the hangar front wall
  for(const z of [HZ-DW-1.0, HZ+DW+1.0]) { B(red, HX1+0.0, HX1+0.18, Y0+1.0, Y0+1.8, z-0.25, z+0.25, 0.02); B(white, HX1+0.18, HX1+0.2, Y0+1.5, Y0+1.7, z-0.15, z+0.15, 0.003); B(glass, HX1+0.18, HX1+0.2, Y0+1.1, Y0+1.45, z-0.18, z+0.18, 0.003); }
  // hold-short bars across the hangar taxi line
  { const xh = 20.0;
    for(const dx of [0, 0.45]) { strip(blackLine, xh+dx, HZ-2.3, xh+dx, HZ+2.3, 0.36, Y0, YL); strip(yellow, xh+dx, HZ-2.2, xh+dx, HZ+2.2, 0.16, Y0, YL+0.004); }
    for(const dx of [1.1, 1.55]) for(let z = HZ-2.2; z < HZ+2.2; z += 0.9) { strip(blackLine, xh+dx, z, xh+dx, z+0.6, 0.36, Y0, YL); strip(yellow, xh+dx, z+0.05, xh+dx, z+0.55, 0.16, Y0, YL+0.004); } }
  // cones at the shelter door gap
  for(const z of [SZ-1.2, SZ+1.2]) cone(SX1+2.4, z);

}});
