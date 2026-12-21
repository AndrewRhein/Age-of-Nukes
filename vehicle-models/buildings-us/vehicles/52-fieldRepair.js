// Field repair station: a big open-ended steel portal-frame maintenance shelter with a curved roof,
// a yellow overhead travelling crane, a raised inspection ramp with a pit, built-in workshop walls and a mezzanine gallery.
// Tall for the RTS camera: roof crown 14 m, eave ~10.6 m.
// Lot 20 m x 20 m. +X = front (drive-through), +Z = right side, +Y up.
registerVehicle({ id:'fieldRepair', name:'Field repair station', nation:'United States', role:'Repairs nearby vehicles in the field', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------- materials ----------
  const frameM  = paint(0x4d5243);   // heavy steel frame, dark olive grey
  const cladM   = paint(0x6b6c46);   // olive drab wall cladding
  const cladD   = paint(0x5a5b3b);   // darker rib / trim
  const roofM   = paint(0xab935f);   // tan roof sheet
  const roofR   = paint(0x9c8552);   // roof ribs
  const conc    = paint(0x9d9a90);   // concrete slab
  const concD   = paint(0x86837a);
  const yellow  = paint(0xe0b21a);   // crane / safety yellow
  const black   = M(0x1d1d1d);
  const white   = M(0xe6e3da);
  const steel   = mats.steel, dark = mats.dark, lamp = mats.lamp;
  const rampM   = paint(0x585c55);   // steel inspection ramp
  const grate   = M(0x3a3d3b, {roughness:0.6});
  const peg     = paint(0x857a62);   // pegboard
  const rackO   = paint(0xc2612a);   // pallet-rack orange
  const benchTop= paint(0x9a7a4e);
  const cabRed  = paint(0x8f2a22);
  const greyBox = paint(0x7d817c);
  const skyM    = M(0xa9bcbc, {roughness:0.4});

  // ---------- basic helpers ----------
  const bx = (w,h,d,mat,x,y,z,bev=0.03) => add(box(w,h,d,bev), mat, x,y,z);
  const cy = (rt,rb,h,mat,x,y,z,seg=12) => add(cyl(rt,rb,h,seg), mat, x,y,z);
  const UX = V3(1,0,0), UY = V3(0,1,0);
  // square beam between two points
  function beam(a, b, t1, t2, mat, bev=0.015){
    const d = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = d.length();
    const m = add(box(L, t1, t2, bev), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UX, d.normalize()); return m;
  }
  // round bar between two points
  function bar(a, b, r, mat, seg=8){
    const d = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UY, d.normalize()); return m;
  }

  // ---------- key dimensions ----------
  const FL = 0.3;                      // floor top
  const CROWN = 14.0, EZ = 9.4, RISE = 3.4;   // roof arc: crown 14 m, eave ~10.6 m (tall for the RTS camera)
  const R = (EZ*EZ + RISE*RISE)/(2*RISE), YC = CROWN - R;
  const WT = 6.9;                      // top of the clad side walls
  const A = Math.asin(EZ / R);
  const ry = (z, r=R) => YC + Math.sqrt(r*r - z*z);
  const FX = [-9.3, -4.65, 0, 4.65, 9.3];   // portal frame lines
  const CZ = 8.9;                      // column centre |z|
  const RX0 = -9.8, RX1 = 9.8;         // roof length
  // closed arch band (z,y) between radii r0<r1 over angle a0..a1
  function archPts(r0, r1, a0, a1, n=28){
    const p = [];
    for(let i=0;i<=n;i++){ const a = a0 + (a1-a0)*i/n; p.push([r1*Math.sin(a), YC + r1*Math.cos(a)]); }
    for(let i=n;i>=0;i--){ const a = a0 + (a1-a0)*i/n; p.push([r0*Math.sin(a), YC + r0*Math.cos(a)]); }
    return p;
  }
  // extrude a (z,y) profile along X from x0 to x1
  function xEx(pts, x0, x1, mat, bev=0.02){
    const m = extrude(pts, x1-x0, mat, 0, K.root, bev);
    m.rotation.y = -Math.PI/2; m.position.x = (x0+x1)/2; return m;
  }
  // box lying on the roof arc (radius r) at (x,z); off = offset of its centre along the normal
  function onArc(Lx, W, t, x, z, off, mat, yaw=0, r=R, bev=0.02){
    const a = Math.asin(z / r), sy = YC + r*Math.cos(a);
    const m = add(box(Lx, t, W, bev), mat, x, sy + Math.cos(a)*off, z + Math.sin(a)*off);
    m.rotation.set(a, yaw, 0); return m;
  }
  const roofTop = 0.07;               // ribs stand this far proud of the sheet

  // =====================================================================
  // 1. SLAB
  // =====================================================================
  frustum([[-10,-10],[10,-10],[10,10],[-10,10]], [[-9.8,-9.8],[9.8,-9.8],[9.8,9.8],[-9.8,9.8]], 0, FL, conc);
  // control joints in the floor
  for(const x of [-4.65, 0, 4.65]) bx(0.05, 0.012, 19.4, concD, x, FL+0.004, 0, 0);
  for(const z of [-5.2, 5.2]) bx(19.4, 0.012, 0.05, concD, 0, FL+0.004, z, 0);

  // =====================================================================
  // 2. PORTAL FRAMES
  // =====================================================================
  const colTop = ry(9.25, R-0.15) - 0.03;
  const HY = colTop - 1.9;             // haunch foot
  FX.forEach((xf, fi) => {
    for(const s of [-1, 1]){
      const zc = s*CZ, h = colTop - FL, yc = FL + h/2;
      bx(0.56, h, 0.08, frameM, xf, yc, s*9.21, 0.02);        // outer flange
      bx(0.56, h, 0.08, frameM, xf, yc, s*8.59, 0.02);        // inner flange
      bx(0.1, h, 0.56, frameM, xf, yc, zc, 0.01);             // web
      // base plate + anchor bolts
      bx(0.86, 0.06, 0.96, steel, xf, FL+0.03, zc, 0.01);
      for(const dx of [-0.33, 0.33]) for(const dz of [-0.38, 0.38]){
        cy(0.035, 0.035, 0.12, dark, xf+dx, FL+0.1, zc+dz, 6);
        cy(0.055, 0.055, 0.04, steel, xf+dx, FL+0.08, zc+dz, 6);
      }
      // web stiffeners
      for(let y = FL+1.2; y < colTop-0.5; y += 1.4) for(const sx of [-1,1]) bx(0.22, 0.05, 0.5, frameM, xf+sx*0.15, y, zc, 0.005);
      // haunch plate tying column to rafter
      const hp = [[s*8.55, HY], [s*8.55, colTop-0.1], [s*6.6, ry(6.6, R-1.0)+0.1]];
      xEx(hp, xf-0.06, xf+0.06, frameM, 0.01);
      beam([xf, HY, s*8.55], [xf, ry(6.6, R-1.0)+0.02, s*6.6], 0.08, 0.4, frameM);
    }
    // curved rafter: web + bottom flange + top flange
    xEx(archPts(R-0.95, R-0.16, -A, A), xf-0.06, xf+0.06, frameM, 0.01);
    xEx(archPts(R-1.03, R-0.93, -A, A), xf-0.24, xf+0.24, frameM, 0.01);
    xEx(archPts(R-0.24, R-0.15, -A, A), xf-0.24, xf+0.24, frameM, 0.01);
    // rafter web stiffeners
    for(let z = -7.5; z <= 7.6; z += 2.5){ const a = Math.asin(z/(R-0.6)); const m = bx(0.4, 0.75, 0.05, frameM, xf, YC+(R-0.59)*Math.cos(a), (R-0.59)*Math.sin(a), 0.005); m.rotation.x = a; }
  });
  // eave struts and wall girts tying the frames together
  for(const s of [-1, 1]){
    bx(19.1, 0.4, 0.36, frameM, 0, colTop-0.25, s*8.9, 0.02);
    bx(19.1, 0.18, 0.3, frameM, 0, WT+0.1, s*8.95, 0.02);
  }

  // =====================================================================
  // 3. ROOF (curved sheet with standing ribs)
  // =====================================================================
  xEx(archPts(R-0.15, R, -A, A, 40), RX0, RX1, roofM, 0.02);
  for(let x = RX0+0.12; x <= RX1-0.1; x += 0.36) xEx(archPts(R-0.02, R+roofTop, -A, A, 40), x-0.045, x+0.045, roofR, 0.01);
  // edge trims along the gable ends
  for(const x of [RX0+0.06, RX1-0.06]) xEx(archPts(R-0.2, R+0.12, -A, A, 40), x-0.06, x+0.06, cladD, 0.01);

  // =====================================================================
  // 4. SIDE WALLS (concrete upstand + olive cladding, open band above)
  // =====================================================================
  for(const s of [-1, 1]){
    for(let i=0;i<4;i++){
      const xa = FX[i]+0.28, xb = FX[i+1]-0.28, L = xb-xa, xm = (xa+xb)/2;
      bx(L+0.02, 1.05-FL, 0.45, conc, xm, (FL+1.05)/2, s*9.08, 0.03);       // upstand
      bx(L+0.1, WT-1.05, 0.1, cladM, xm, (1.05+WT)/2, s*9.0, 0.01);       // cladding sheet
      bx(L-0.1, 0.62, 0.04, skyM, xm, 4.75, s*9.06, 0.005);                 // translucent daylight strip
      for(let x = xa+0.15; x < xb-0.05; x += 0.3) bx(0.08, WT-0.02-1.06, 0.06, cladD, x, (1.06+WT-0.02)/2, s*9.08, 0.01);
      bx(L+0.02, 0.08, 0.06, cladD, xm, 4.4, s*9.1, 0.01);                  // sheet lap trims
      bx(L+0.02, 0.08, 0.06, cladD, xm, 5.1, s*9.1, 0.01);
      // segmented team band along the wall
      bx(L-0.16, 0.5, 0.06, team, xm, WT-0.57, s*9.135, 0.01);
    }
  }

  // =====================================================================
  // 5. END GABLES: hazard header over the open bay + clad gable
  // =====================================================================
  const HY0 = 8.9, HY1 = 9.6;
  for(const e of [-1, 1]){
    const xf = e*9.3;
    bx(0.5, HY1-HY0, 17.1, yellow, xf, (HY0+HY1)/2, 0, 0.02);
    // gable infill above the header
    const zg = 8.6, rg = R-0.16, ag = Math.asin(zg/rg);
    const gp = [[-zg, HY1-0.02], [zg, HY1-0.02]];
    for(let i=0;i<=24;i++){ const a = ag - 2*ag*i/24; gp.push([rg*Math.sin(a), YC + rg*Math.cos(a)]); }
    xEx(gp, xf + e*0.2 - 0.05, xf + e*0.2 + 0.05, cladM, 0.01);
  }

  // =====================================================================
  // 6. RAISED INSPECTION RAMP + PIT
  // =====================================================================
  const RT = FL + 1.1, PX0 = -6.5, PX1 = 6.8;     // runway top, flat section
  const rampProf = [[-9.0, FL], [9.2, FL], [PX1, RT], [PX0, RT]];
  for(const s of [-1, 1]) extrude(rampProf, 1.1, rampM, s*1.4, K.root, 0.03);

  // =====================================================================
  // 7. OVERHEAD TRAVELLING CRANE
  // =====================================================================
  const CRZ = 7.9, RAIL = HY - 0.25, CX = 6.6;
  for(const s of [-1, 1]){
    // corbels on every column + runway beam + rail
    FX.forEach(xf => { bx(0.4, 0.3, 1.0, frameM, xf, RAIL-0.55, s*8.05, 0.02); beam([xf, RAIL-1.6, s*8.55], [xf, RAIL-0.66, s*7.75], 0.12, 0.22, frameM); });
    bx(18.8, 0.06, 0.42, frameM, 0, RAIL-0.37, s*CRZ, 0.01);
    bx(18.8, 0.5, 0.08, frameM, 0, RAIL-0.11, s*CRZ, 0.01);
    bx(18.8, 0.06, 0.42, frameM, 0, RAIL+0.15-0.03-0.0, s*CRZ, 0.01);
    bx(18.8, 0.08, 0.1, steel, 0, RAIL+0.16, s*CRZ, 0.005);
  }
  const RTOP = RAIL+0.2;                // rail top
  for(const s of [-1, 1]){
    bx(2.7, 0.6, 0.5, yellow, CX, RTOP+0.45, s*CRZ, 0.04);        // end truck
  }
  const GY0 = RTOP+0.25, GY1 = RTOP+1.2;
  for(const gx of [CX-0.6, CX+0.6]) bx(0.46, GY1-GY0, 2*CRZ+0.1, yellow, gx, (GY0+GY1)/2, 0, 0.03);
  // ---- crane: end trucks, wheels, buffers, drives ----
  for(const s of [-1, 1]){
    const z = s*CRZ;
    for(const dx of [-0.95, 0.95]){
      const w = add(cyl(0.22, 0.22, 0.2, 14), dark, CX+dx, RTOP+0.22, z); w.rotation.x = Math.PI/2;
      const h = add(cyl(0.09, 0.09, 0.56, 8), steel, CX+dx, RTOP+0.22, z); h.rotation.x = Math.PI/2;
    }
    for(const e of [-1, 1]){
      const b = add(cyl(0.12, 0.12, 0.24, 10), black, CX+e*1.44, RTOP+0.45, z); b.rotation.z = Math.PI/2;
      bx(0.05, 0.5, 0.52, black, CX+e*1.36, RTOP+0.45, z, 0.01);           // black end plate
      bx(0.12, 0.25, 0.12, steel, 0, RTOP+0.12, 0, 0).position.set(e*9.25, RTOP+0.1, z);   // rail end stop
    }
    // drive motor + gearbox on the outer side of the truck
    bx(0.5, 0.36, 0.22, yellow, CX-0.5, RTOP+0.5, s*(CRZ+0.34), 0.02);
    const mo = add(cyl(0.15, 0.15, 0.55, 12), greyBox, CX-0.05, RTOP+0.5, s*(CRZ+0.36)); mo.rotation.z = Math.PI/2;
    for(let k=0;k<4;k++){ const f = add(cyl(0.165, 0.165, 0.03, 12), greyBox, CX+0.05+k*0.1, RTOP+0.5, s*(CRZ+0.36)); f.rotation.z = Math.PI/2; }
    // girder-to-truck connection plates
    for(const gx of [CX-0.6, CX+0.6]) bx(0.6, 0.7, 0.06, yellow, gx, RTOP+0.6, s*(CRZ-0.27), 0.01);
  }
  // girder stiffeners, rails, hazard ends, capacity plates
  for(const [gx, sx] of [[CX-0.6, -1], [CX+0.6, 1]]){
    const fx = gx + sx*0.245;
    for(let z = -7.2; z <= 7.25; z += 0.8) bx(0.035, GY1-GY0-0.06, 0.07, yellow, fx, (GY0+GY1)/2, z, 0.005);
    bx(0.09, 0.06, 2*CRZ, steel, gx, GY1+0.03, 0, 0.005);
    for(const e of [-1, 1]) for(let k=0;k<4;k++){
      const st = bx(0.03, 0.62, 0.16, black, gx + sx*0.25, (GY0+GY1)/2, e*(7.55 - k*0.42), 0.005); st.rotation.x = Math.PI/4;
    }
    for(const zc of [-3.6, 3.6]){
      bx(0.03, 0.52, 1.9, white, gx + sx*0.255, (GY0+GY1)/2, zc, 0.005);
      for(let k=0;k<3;k++) bx(0.02, 0.07, 1.4 - k*0.35, black, gx + sx*0.27, (GY0+GY1)/2 + 0.14 - k*0.14, zc, 0);
    }
  }
  // trolley with hoist
  const TY = GY1 + 0.06;
  for(const dx of [-0.6, 0.6]) for(const dz of [-0.55, 0.55]){ const w = add(cyl(0.14, 0.14, 0.14, 12), dark, CX+dx, TY+0.14, dz); w.rotation.z = Math.PI/2; }
  bx(1.75, 0.18, 0.16, yellow, CX, TY+0.22, -0.72, 0.02);
  bx(1.75, 0.18, 0.16, yellow, CX, TY+0.22, 0.72, 0.02);
  for(const dx of [-0.6, 0.6]) bx(0.2, 0.22, 1.6, yellow, CX+dx, TY+0.22, 0, 0.02);
  bx(1.4, 0.06, 1.3, yellow, CX, TY+0.34, 0, 0.01);
  for(const dz of [-0.55, 0.55]) bx(0.9, 0.7, 0.08, yellow, CX, TY+0.7, dz, 0.02);    // drum end frames
  const drum = add(cyl(0.3, 0.3, 1.02, 18), greyBox, CX, TY+0.75, 0); drum.rotation.x = Math.PI/2;
  for(let k=0;k<7;k++){ const g = add(cyl(0.315, 0.315, 0.03, 18), steel, CX, TY+0.75, -0.42 + k*0.14); g.rotation.x = Math.PI/2; }
  const hm = add(cyl(0.22, 0.22, 0.6, 14), greyBox, CX, TY+0.75, -0.92); hm.rotation.x = Math.PI/2;
  const hmc = add(cyl(0.16, 0.2, 0.12, 14), dark, CX, TY+0.75, -1.27); hmc.rotation.x = Math.PI/2;
  bx(0.55, 0.55, 0.3, yellow, CX, TY+0.68, 0.74, 0.03);                                 // gearbox
  bx(0.5, 0.35, 0.3, greyBox, CX+0.55, TY+0.55, -0.2, 0.03);                            // control box
  bx(0.06, 0.1, 0.02, lamp, CX+0.82, TY+0.62, -0.2, 0);
  // two load chains down to the hook block
  const HB = 4.6;
  for(const dx of [-0.16, 0.16]){
    let i = 0;
    for(let y = TY+0.3; y > HB + 0.02; y -= 0.13, i++){
      const l = add(new THREE.TorusGeometry(0.07, 0.022, 5, 10), steel, CX+dx, y, 0);
      l.rotation.set(0, i%2 ? Math.PI/2 : 0, 0);
      l.scale.set(0.7, 1.15, 1);
    }
  }
  bx(0.62, 0.62, 0.34, yellow, CX, HB-0.25, 0, 0.04);                                   // hook block
  for(const dz of [-0.18, 0.18]) bx(0.5, 0.5, 0.03, black, CX, HB-0.25, dz, 0.01);
  for(const dz of [-0.2, 0.2]){ const a = add(cyl(0.07, 0.07, 0.05, 10), steel, CX, HB-0.2, dz); a.rotation.x = Math.PI/2; }
  for(const e of [-1, 1]) bx(0.03, 0.12, 0.36, black, CX + e*0.32, HB-0.25, 0, 0.005);
  cy(0.07, 0.07, 0.3, steel, CX, HB-0.66, 0, 10);
  cy(0.12, 0.12, 0.08, steel, CX, HB-0.58, 0, 10);
  const hook = add(new THREE.TorusGeometry(0.22, 0.065, 8, 14, Math.PI*1.45), steel, CX, HB-1.0, 0);
  hook.rotation.set(0, 0, Math.PI*0.5);
  bx(0.05, 0.3, 0.04, steel, CX-0.12, HB-0.9, 0, 0).rotation.z = -0.5;
  // pendant controller on its cable
  bar([CX+0.25, TY+0.36, 0.45], [CX+0.25, 2.25, 0.45], 0.015, black, 6);
  bx(0.2, 0.42, 0.16, yellow, CX+0.25, 2.05, 0.45, 0.03);
  for(let k=0;k<4;k++) bx(0.07, 0.05, 0.02, k ? black : mats.red, CX+0.25, 2.18 - k*0.08, 0.53, 0);

  // ---- external frame caps over the roof (reads as a heavy portal frame from above) ----
  const AE = Math.asin(3.0/R);
  FX.forEach(xf => {
    if(xf === 0){ xEx(archPts(R-0.02, R+0.2, -A, -AE, 30), -0.22, 0.22, frameM, 0.02); xEx(archPts(R-0.02, R+0.2, AE, A, 30), -0.22, 0.22, frameM, 0.02); }
    else xEx(archPts(R-0.02, R+0.2, -A, A, 40), xf-0.22, xf+0.22, frameM, 0.02);
  });
  const CAP = 0.2;

  // ---- roof team bands, both slopes, segmented between the frame caps ----
  for(const s of [-1, 1]) for(let i=0;i<4;i++){
    const xa = FX[i]+0.3, xb = FX[i+1]-0.3;
    onArc(xb-xa, 1.15, 0.05, (xa+xb)/2, s*7.0, roofTop+0.03, team);
  }
  // overhang bands past the end caps
  for(const s of [-1, 1]) for(const e of [-1, 1]) onArc(0.32, 1.15, 0.05, e*9.62, s*7.0, roofTop+0.03, team);

  // ---- emblem: crossed wrenches on a team-colour panel ----
  // parts in panel space (u,v): {t:'b', u,v,len,wid,ang} boxes / {t:'d', u,v,r} disks, plus notches in team colour
  function wrenchParts(S){
    const P = [];
    for(const ang of [Math.PI/4, -Math.PI/4]){
      const c = Math.cos(ang), sn = Math.sin(ang);
      for(let k=-1;k<=1;k++) P.push({t:'b', u:c*k*0.62*S, v:sn*k*0.62*S, len:0.66*S, wid:0.26*S, ang, m:white, lift:0});
      for(const e of [-1, 1]){
        P.push({t:'d', u:c*e*1.0*S, v:sn*e*1.0*S, r:0.34*S, m:white, lift:0});
        P.push({t:'b', u:c*e*1.17*S, v:sn*e*1.17*S, len:0.36*S, wid:0.22*S, ang, m:team, lift:0.012});
      }
    }
    P.push({t:'d', u:0, v:0, r:0.24*S, m:white, lift:0.012});
    P.push({t:'d', u:0, v:0, r:0.1*S, m:team, lift:0.024});
    return P;
  }
  // roof emblem
  const EL = roofTop + 0.02;
  for(const zc of [-2.25, -0.75, 0.75, 2.25]) onArc(6.0, 1.53, 0.05, 0, zc, EL, team);
  for(const zc of [-2.25, -0.75, 0.75, 2.25]) for(const xe of [-2.8, 2.8]) onArc(0.16, 1.53, 0.05, xe, zc, EL+0.03, white);
  for(const ze of [-2.8, 2.8]) onArc(5.44, 0.16, 0.05, 0, ze, EL+0.03, white);
  for(const p of wrenchParts(2.0)){
    if(p.t === 'b') onArc(p.len, p.wid, 0.05, p.u, p.v, EL+0.05+p.lift, p.m, -p.ang);
    else { const a = Math.asin(p.v/R), o = EL+0.05+p.lift, sy = YC + R*Math.cos(a);
      const m = add(cyl(p.r, p.r, 0.05, 20), p.m, p.u, sy + Math.cos(a)*o, p.v + Math.sin(a)*o); m.rotation.x = a; }
  }

  // ---- gable decoration: hazard stripes, ribs, emblem plate, sign blank ----
  for(const e of [-1, 1]){
    const xo = e*9.3;
    for(let z = -8.1; z <= 8.15; z += 0.55){ const st = bx(0.03, 0.6, 0.2, black, xo + e*0.255, (HY0+HY1)/2, z, 0.005); st.rotation.x = Math.PI/4; }
    for(let z = -8.3; z <= 8.35; z += 0.42){
      const top = ry(z, R-0.17) - 0.02, h = top - HY1;
      bx(0.05, h, 0.07, cladD, xo + e*0.275, HY1 + h/2, z, 0.005);
    }
    // team band across the gable
    bx(0.04, 0.32, 16.6, team, xo + e*0.31, HY1 + 0.25, 0, 0.005);
    if(e > 0){
      bx(0.05, 2.4, 2.4, team, xo + e*0.33, 11.9, 0, 0.01);
      for(const p of wrenchParts(0.8)){
        if(p.t === 'b'){ const m = bx(0.03, p.wid, p.len, p.m, xo + e*(0.37 + p.lift), 11.9 + p.v, p.u, 0.005); m.rotation.x = -p.ang; }
        else { const m = add(cyl(p.r, p.r, 0.03, 18), p.m, xo + e*(0.37 + p.lift), 11.9 + p.v, p.u); m.rotation.z = Math.PI/2; }
      }
    } else {
      bx(0.05, 2.4, 2.4, team, xo + e*0.33, 11.9, 0, 0.01);
      bx(0.05, 0.75, 3.4, white, xo + e*0.33, 10.3, 0, 0.01);
      for(let k=0;k<3;k++) bx(0.03, 0.14, 2.6 - k*0.6, black, xo + e*0.37, 10.52 - k*0.22, 0, 0);
      for(const p of wrenchParts(0.8)){
        if(p.t === 'b'){ const m = bx(0.03, p.wid, p.len, p.m, xo + e*(0.37 + p.lift), 11.9 + p.v, p.u, 0.005); m.rotation.x = -p.ang; }
        else { const m = add(cyl(p.r, p.r, 0.03, 18), p.m, xo + e*(0.37 + p.lift), 11.9 + p.v, p.u); m.rotation.z = Math.PI/2; }
      }
    }
    // bay number plate + floodlights over the opening
    for(const s of [-1, 1]){
      const fz = s*7.2;
      bx(0.3, 0.12, 0.12, steel, xo + e*0.37, HY0 - 0.02, fz, 0.01);
      const hs = bx(0.34, 0.26, 0.6, dark, xo + e*0.42, HY0 - 0.18, fz, 0.03); hs.rotation.z = e*0.5;
      const ln = bx(0.03, 0.2, 0.52, lamp, xo + e*0.5, HY0 - 0.3, fz, 0); ln.rotation.z = e*0.5;
    }
  }

  // ---- inspection ramp details ----
  for(const s of [-1, 1]){
    const zi = s*0.92, zo = s*1.88;
    // chequered hazard curbs along the flat top
    for(const zc of [zi, zo]){
      let k = 0;
      for(let x = PX0 + 0.25; x < PX1 - 0.2; x += 0.5, k++) bx(0.5, 0.14, 0.12, k%2 ? black : yellow, x, RT + 0.07, zc, 0.01);
    }
    // curbs and anti-slip cleats on the two ramps
    for(const [xa, xb] of [[PX1, 9.2], [PX0, -9.0]]){
      const dx = xb - xa, dy = FL - RT, L = Math.hypot(dx, dy), nx = -dy/L*Math.sign(dx), ny = Math.abs(dx)/L;
      for(const zc of [zi, zo]) beam([xa + nx*0.07, RT + ny*0.07, zc], [xb + nx*0.07 - Math.sign(dx)*0.1, FL + ny*0.07 + 0.02, zc], 0.14, 0.12, yellow, 0.01);
      for(let t = 0.1; t < 0.92; t += 0.1){
        const px = xa + dx*t + nx*0.04, py = RT + dy*t + ny*0.04;
        const c = bx(0.08, 0.05, 0.86, steel, px, py, s*1.4, 0.005); c.rotation.z = Math.atan2(dy, dx) + (dx < 0 ? Math.PI : 0);
      }
    }
    // stiffener ribs on the runway sides, pit wall lining and pit lights
    for(let x = PX0 + 0.4; x < PX1 - 0.2; x += 1.0){
      bx(0.09, 1.08, 0.05, rampM, x, FL + 0.55, s*1.99, 0.005);
      bx(0.09, 1.08, 0.05, rampM, x, FL + 0.55, s*0.81, 0.005);
    }
    bx(PX1 - PX0 - 0.1, 0.12, 0.05, yellow, (PX0+PX1)/2, RT - 0.08, s*2.0, 0.005);
    for(let x = PX0 + 1.0; x < PX1 - 0.5; x += 2.2){
      bx(0.42, 0.2, 0.08, dark, x, FL + 0.6, s*0.79, 0.02);
      bx(0.34, 0.12, 0.03, lamp, x, FL + 0.6, s*0.745, 0);
    }
    // steel stairs up onto the runway, outer side
    const sz0 = s*1.98, sz1 = s*2.86, szc = (sz0+sz1)/2;
    for(let i=0;i<6;i++){
      const y = FL + (i+1)*(RT-FL)/6, x = -1.15 - i*0.4;
      bx(0.42, 0.05, 0.86, grate, x, y - 0.025, szc, 0.005);
      bx(0.04, 0.06, 0.86, yellow, x + 0.19, y - 0.02, szc, 0.004);
    }
    beam([-0.85, FL, sz1], [-3.45, RT, sz1], 0.22, 0.06, frameM);
    beam([-0.85, FL, s*2.0], [-3.45, RT, s*2.0], 0.22, 0.06, frameM);
    for(const [x, y] of [[-0.95, FL], [-2.2, FL + 0.55], [-3.45, RT]]) bar([x, y, s*2.92], [x, y + 1.0, s*2.92], 0.03, yellow, 6);
    beam([-0.95, FL + 1.0, s*2.92], [-3.45, RT + 1.0, s*2.92], 0.05, 0.05, yellow);
    beam([-0.95, FL + 0.55, s*2.92], [-3.45, RT + 0.55, s*2.92], 0.04, 0.04, yellow);
    bar([-3.45, RT + 1.0, s*2.92], [-4.4, RT + 1.0, s*2.92], 0.03, yellow, 6);
    bar([-4.4, RT, s*2.0], [-4.4, RT + 1.0, s*2.0], 0.03, yellow, 6);
    beam([-3.45, RT + 1.0, s*2.92], [-4.4, RT + 1.0, s*2.0], 0.05, 0.05, yellow);
  }
  // pit floor grating
  for(let i=0;i<5;i++){
    const L = (PX1 - PX0)/5, x0 = PX0 + i*L, xm = x0 + L/2;
    for(const zc of [-0.78, 0.78]) bx(L - 0.04, 0.06, 0.05, grate, xm, FL + 0.03, zc, 0.005);
    for(const xe of [x0 + 0.04, x0 + L - 0.04]) bx(0.05, 0.06, 1.6, grate, xe, FL + 0.03, 0, 0.005);
    for(let x = x0 + 0.2; x < x0 + L - 0.1; x += 0.18) bx(0.03, 0.045, 1.55, grate, x, FL + 0.025, 0, 0);
    bx(L - 0.1, 0.04, 0.03, grate, xm, FL + 0.03, 0, 0);
  }
  // grating walkway bridging the pit at the back end
  for(const xe of [-6.25, -5.65]) bx(0.05, 0.06, 1.9, grate, xe, RT + 0.03, 0, 0.005);
  for(let z = -0.8; z <= 0.81; z += 0.2) bx(0.62, 0.045, 0.03, grate, -5.95, RT + 0.025, z, 0);

  // ---- floor lane markings ----
  for(const s of [-1, 1]) for(let x = -9.0; x < 9.1; x += 1.5) bx(1.0, 0.012, 0.12, yellow, x + 0.5, FL + 0.006, s*3.4, 0);
  for(const e of [-1, 1]) for(let z = -7.5; z <= 7.6; z += 1.0){ const st = bx(0.5, 0.012, 0.16, k2(z) ? yellow : black, e*9.45, FL + 0.006, z, 0); st.rotation.y = 0.7; }
  function k2(z){ return Math.round(z) % 2 === 0; }

  // ---- side walls: X bracing in the open band, gutters, downpipes, column guards ----
  for(const s of [-1, 1]){
    for(let i=0;i<4;i++){
      const xa = FX[i]+0.3, xb = FX[i+1]-0.3, y0 = WT + 0.22, y1 = colTop - 0.45;
      beam([xa, y0, s*8.95], [xb, y1, s*8.95], 0.07, 0.07, frameM);
      beam([xa, y1, s*8.95], [xb, y0, s*8.95], 0.07, 0.07, frameM);
      const cp = add(cyl(0.13, 0.13, 0.04, 10), frameM, (xa+xb)/2, (y0+y1)/2, s*8.95); cp.rotation.x = Math.PI/2;
    }
    const EV = ry(EZ), GY = EV - 0.105;
    bx(19.6, 0.22, 0.3, cladD, 0, GY, s*9.52, 0.02);                                // gutter
    for(let x = -9.6; x <= 9.6; x += 1.2) bx(0.04, 0.12, 0.34, steel, x, EV + 0.035, s*9.47, 0);
    for(const xd of [-8.85, -4.2, 0.45, 5.1, 8.85]){
      const top = GY - 0.1, bot = 0.425;
      cy(0.07, 0.07, top - bot, cladD, xd, (top + bot)/2, s*9.42, 8);
      const sh = add(cyl(0.07, 0.07, 0.3, 8), cladD, xd + 0.12, FL + 0.12, s*9.42); sh.rotation.z = 1.1;
      for(const y of [1.6, 3.4, 5.6]) bx(0.05, 0.06, 0.2, steel, xd, y, s*9.33, 0);
      bx(0.05, 0.06, 0.5, steel, xd, WT + 0.1, s*9.25, 0);                        // stays back to the girt and eave strut
      bx(0.05, 0.06, 0.5, steel, xd, colTop - 0.25, s*9.25, 0);
    }
    // black and yellow guards round every column base
    FX.forEach(xf => { for(let k=0;k<4;k++) bx(0.6, 0.3, 0.06, k%2 ? black : yellow, xf, FL + 0.25 + k*0.3, s*8.53, 0.005); });
    // pipe bollards guarding the corner columns at the openings
    for(const e of [-1, 1]){
      cy(0.13, 0.13, 1.2, yellow, e*9.0, FL + 0.6, s*8.25, 12);
      cy(0.14, 0.14, 0.06, black, e*9.0, FL + 1.21, s*8.25, 12);
      for(const y of [0.5, 0.9]) cy(0.14, 0.14, 0.08, black, e*9.0, FL + y, s*8.25, 12);
    }
  }

  // ---- purlins under the roof sheet ----
  for(let i=0;i<4;i++){
    const xa = FX[i]+0.25, xb = FX[i+1]-0.25;
    for(const z of [-8.3, -6.6, -4.9, -3.2, -1.5, 0, 1.5, 3.2, 4.9, 6.6, 8.3]) onArc(xb-xa, 0.12, 0.2, (xa+xb)/2, z, -0.25, frameM, 0, R-0.15, 0.01);
  }
  // high-bay lights hanging from the rafters
  for(const xf of [-4.65, 0, 4.65]) for(const z of [-6.0, -2.8, 2.8, 6.0]){
    const yb = ry(z, R-1.03);
    cy(0.025, 0.025, 0.7, dark, xf, yb - 0.33, z, 6);
    cy(0.2, 0.2, 0.2, greyBox, xf, yb - 0.75, z, 12);
    cy(0.24, 0.42, 0.24, greyBox, xf, yb - 0.96, z, 14);
    cy(0.4, 0.4, 0.03, lamp, xf, yb - 1.09, z, 14);
  }

  // ---- roof equipment: ridge vents, skylights, turbines, antenna, access ladder ----
  for(const e of [-1, 1]){
    const xc = e*6.6, L = 5.2;
    onArc(L, 0.9, 0.14, xc, 0, roofTop + 0.06, cladD);
    onArc(L, 0.6, 0.32, xc, 0, 0.36, cladM);
    onArc(L + 0.1, 1.0, 0.06, xc, 0, 0.55, cladD);
    for(const s of [-1, 1]) for(let x = xc - L/2 + 0.25; x < xc + L/2 - 0.1; x += 0.4){
      const lv = bx(0.06, 0.24, 0.12, cladD, x, CROWN + 0.36, s*0.33, 0.005); lv.rotation.x = s*0.5;
    }
  }
  for(const s of [-1, 1]) for(let i=0;i<4;i++){
    const xm = (FX[i] + FX[i+1])/2, zc = s*4.4;
    onArc(3.0, 1.5, 0.06, xm, zc, roofTop + 0.03, skyM);
    for(const xe of [-1.5, 1.5]) onArc(0.08, 1.58, 0.1, xm + xe, zc, roofTop + 0.05, cladD);
    for(const ze of [-0.76, 0.76]) onArc(3.08, 0.08, 0.1, xm, zc + ze, roofTop + 0.05, cladD);
    onArc(0.05, 1.5, 0.08, xm, zc, roofTop + 0.06, cladD);
  }
  for(const [xt, zt] of [[-7.0, -2.0], [-7.0, 2.0], [7.0, -2.0], [7.0, 2.0], [-2.3, -5.9], [2.3, 5.9]]){
    const yb = ry(zt) + roofTop;
    onArc(0.7, 0.7, 0.06, xt, zt, roofTop + 0.03, cladD);
    cy(0.17, 0.2, 0.7, steel, xt, yb + 0.13, zt, 12);
    cy(0.3, 0.2, 0.18, steel, xt, yb + 0.55, zt, 14);
    cy(0.32, 0.32, 0.22, greyBox, xt, yb + 0.74, zt, 14);
    for(let k=0;k<8;k++){ const fn = bx(0.03, 0.22, 0.22, steel, xt + Math.cos(k*0.785)*0.29, yb + 0.74, zt + Math.sin(k*0.785)*0.29, 0); fn.rotation.y = -k*0.785 + 0.4; }
    const dm = add(new THREE.SphereGeometry(0.33, 12, 6, 0, Math.PI*2, 0, Math.PI/2), greyBox, xt, yb + 0.85, zt);
    cy(0.04, 0.04, 0.12, steel, xt, yb + 1.2, zt, 6);
  }
  { // radio antenna mast on the rear-left slope
    const xa = -8.4, za = -5.4, yb = ry(za) + roofTop;
    onArc(0.6, 0.6, 0.08, xa, za, roofTop + 0.04, steel);
    cy(0.08, 0.1, 0.7, frameM, xa, yb + 0.2, za, 8);
    cy(0.05, 0.05, 1.8, steel, xa, yb + 1.4, za, 8);
    cy(0.012, 0.02, 1.4, black, xa, yb + 2.9, za, 6);
    for(let k=0;k<3;k++){ const ar = bx(0.6, 0.03, 0.03, steel, xa + 0.3*Math.cos(k*2.09), yb + 2.2, za + 0.3*Math.sin(k*2.09), 0); ar.rotation.y = -k*2.09; }
    bx(0.25, 0.35, 0.15, frameM, xa, yb + 1.1, za + 0.1, 0.02);
  }
  { // access ladder up the right side wall to the eave, rear bay
    const zl = 9.86, xl0 = -8.25, xl1 = -7.75, ytop = ry(8.95) + 0.75;
    for(const x of [xl0, xl1]){
      bx(0.08, ytop - FL, 0.06, yellow, x, (ytop + FL)/2, zl, 0.01);
      beam([x, ytop, zl], [x, ry(8.95) + 0.05, 8.95], 0.06, 0.06, yellow);
      for(const y of [1.3, 3.0, 4.7, 6.3, WT + 0.1, colTop - 0.25]) beam([x, y, zl], [x, y, 9.09], 0.06, 0.06, frameM);
    }
    for(let y = FL + 0.35; y < ytop - 0.1; y += 0.3) bar([xl0, y, zl], [xl1, y, zl], 0.02, yellow, 6);
  }

  // =====================================================================
  // 9. EXTRA STRUCTURAL DETAIL
  // =====================================================================
  // bolt rows along the external frame caps
  FX.forEach(xf => {
    for(let a = -A + 0.04; a <= A - 0.03; a += 0.07){
      const z = (R + 0.2)*Math.sin(a);
      if(xf === 0 && Math.abs(z) < 3.05) continue;
      for(const dx of [-0.14, 0.14]){
        const b = add(cyl(0.035, 0.035, 0.05, 6), steel, xf + dx, YC + (R + 0.215)*Math.cos(a), (R + 0.215)*Math.sin(a));
        b.rotation.x = a;
      }
    }
  });
  // column splice plates (outer flange) and haunch bolts
  FX.forEach(xf => {
    for(const s of [-1, 1]){
      for(const ys of [3.4, 7.4]){
        bx(0.62, 0.55, 0.04, frameM, xf, ys, s*9.27, 0.01);
        for(const dx of [-0.2, 0, 0.2]) for(const dy of [-0.15, 0.15]){ const b = add(cyl(0.035, 0.035, 0.05, 6), steel, xf + dx, ys + dy, s*9.3); b.rotation.x = Math.PI/2; }
      }
      for(const [z, y] of [[8.25, HY + 0.6], [8.25, HY + 1.15], [7.6, HY + 1.45]]) for(const e of [-1, 1]){
        const b = add(cyl(0.04, 0.04, 0.05, 6), steel, xf + e*0.085, y, s*z); b.rotation.z = Math.PI/2;
      }
      // power outlet on the inside of every column
      bx(0.22, 0.3, 0.1, greyBox, xf, 1.35, s*8.5, 0.01);
      bx(0.12, 0.08, 0.02, dark, xf, 1.38, s*8.44, 0);
    }
  });
  // festoon cable track feeding the crane (right runway)
  const FY = RAIL + 1.25;
  FX.forEach(xf => bx(0.08, 0.08, 0.36, frameM, xf, FY, 8.38, 0.005));
  bx(18.7, 0.1, 0.1, steel, 0, FY - 0.08, 8.3, 0.01);
  for(let k=0;k<9;k++){
    const xc = 0.0 + k*0.62;
    bx(0.14, 0.1, 0.14, dark, xc, FY - 0.16, 8.3, 0.01);
    if(k < 8){ const lp = add(new THREE.TorusGeometry(0.31, 0.03, 5, 12, Math.PI), black, xc + 0.31, FY - 0.18, 8.3); lp.rotation.z = Math.PI; }
  }
  bar([4.96, FY - 0.18, 8.3], [CX - 1.3, RTOP + 0.6, CRZ + 0.2], 0.03, black, 6);
  // floodlights on the outside of the side columns
  for(const s of [-1, 1]) for(const xf of [-4.65, 0, 4.65]){
    bx(0.12, 0.12, 0.3, frameM, xf, 8.4, s*9.38, 0.005);
    const hs = bx(0.5, 0.3, 0.28, dark, xf, 8.32, s*9.58, 0.03); hs.rotation.x = s*0.5;
    const ln = bx(0.42, 0.03, 0.22, lamp, xf, 8.18, s*9.63, 0); ln.rotation.x = s*0.5;
  }
  // more high-bay lights from the purlins, mid-bay
  for(const xm of [-6.975, -2.325, 2.325, 6.975]) for(const z of [-4.9, 4.9]){
    const yb = ry(z, R - 0.5);
    cy(0.025, 0.025, 0.6, dark, xm, yb - 0.28, z, 6);
    cy(0.2, 0.2, 0.2, greyBox, xm, yb - 0.65, z, 12);
    cy(0.24, 0.42, 0.24, greyBox, xm, yb - 0.86, z, 14);
    cy(0.4, 0.4, 0.03, lamp, xm, yb - 0.99, z, 14);
  }
  // roof sheet end laps
  for(const z of [-8.25, -5.65, 5.65, 8.25]) for(let i=0;i<4;i++){
    const xa = FX[i] + 0.25, xb = FX[i+1] - 0.25;
    onArc(xb - xa, 0.12, 0.05, (xa+xb)/2, z, roofTop + 0.02, roofR);
  }
  // louvred vents in both gables
  for(const e of [-1, 1]) for(const zc of [-4.6, 4.6]){
    const xo = e*9.3 + e*0.33, yc = 11.0;
    bx(0.05, 0.9, 1.3, cladD, xo, yc, zc, 0.01);
    for(const dz of [-0.62, 0.62]) bx(0.08, 0.95, 0.06, frameM, xo + e*0.02, yc, zc + dz, 0.005);
    for(const dy of [-0.45, 0.45]) bx(0.08, 0.06, 1.3, frameM, xo + e*0.02, yc + dy, zc, 0.005);
    for(let k=0;k<6;k++){ const sl = bx(0.12, 0.04, 1.18, dark, xo + e*0.05, yc - 0.32 + k*0.13, zc, 0); sl.rotation.z = e*0.6; }
  }
  // =====================================================================
  // 8. WORKSHOP WALLS (built against the inside of both side walls)
  // =====================================================================
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const WB = 8.88, WH = 8.97;          // inner faces: upstand (floor items) / cladding (wall-hung items)
  const zf = (s, back, d) => s*(back - d/2);
  const toolCols = [mats.red, yellow, black, steel, steel, greyBox];

  function toolBoard(xa, xb, s, y0, y1){
    const L = xb - xa, xm = (xa+xb)/2, h = y1 - y0, ym = (y0+y1)/2;
    bx(L, h, 0.04, peg, xm, ym, zf(s, WH, 0.04), 0.01);
    for(const y of [y0, y1]) bx(L + 0.06, 0.06, 0.07, cladD, xm, y, zf(s, WH, 0.07), 0.01);
    for(const x of [xa, xb]) bx(0.06, h, 0.07, cladD, x, ym, zf(s, WH, 0.07), 0.01);
    const zt = zf(s, WH - 0.04, 0.03);
    // row of wrenches, short to long
    const n = Math.floor((L - 0.3) / 0.14);
    for(let i=0;i<n;i++){
      const len = 0.16 + 0.26*i/n, x = xa + 0.2 + i*0.14, yt = y1 - 0.12;
      bx(0.04, len, 0.03, steel, x, yt - len/2, zt, 0.005);
      bx(0.09, 0.05, 0.03, steel, x, yt - 0.02, zt, 0.005);
    }
    // hammers, screwdrivers and pliers in the middle row
    const yr = ym - 0.05;
    let x = xa + 0.25;
    while(x < xb - 0.3){
      const k = Math.floor(rnd()*3);
      if(k === 0){ bx(0.05, 0.36, 0.03, benchTop, x, yr - 0.05, zt, 0.005); bx(0.2, 0.07, 0.035, dark, x, yr + 0.14, zt, 0.005); x += 0.3; }
      else if(k === 1){ for(let j=0;j<3;j++){ bx(0.045, 0.12, 0.035, toolCols[(j+Math.floor(rnd()*3))%6], x + j*0.09, yr + 0.08, zt, 0.005); bx(0.015, 0.2, 0.025, steel, x + j*0.09, yr - 0.08, zt, 0); } x += 0.36; }
      else { for(const sg of [-1, 1]){ const p = bx(0.035, 0.3, 0.03, mats.red, x + sg*0.03, yr, zt, 0.005); p.rotation.z = sg*0.12; } x += 0.22; }
    }
    // bottom row: saw, spanner bar and socket rail
    const yb = y0 + 0.22;
    bx(0.55, 0.14, 0.025, steel, xa + 0.5, yb, zt, 0.005);
    bx(0.14, 0.16, 0.035, yellow, xa + 0.85, yb, zt, 0.01);
    bx(L*0.45, 0.04, 0.03, dark, xm + 0.3, yb - 0.06, zt, 0.005);
    for(let i=0;i<9;i++) cy(0.025 + i*0.002, 0.025 + i*0.002, 0.06, steel, xm - 0.3 + 0.95*L*0.45*i/9 + 0.08, yb, zt - s*0.02, 8).rotation.x = Math.PI/2;
  }

  function workbench(xa, xb, s){
    const L = xb - xa, xm = (xa+xb)/2, D = 0.85, zc = zf(s, WB, D), y = FL + 0.95;
    bx(L, 0.07, D, benchTop, xm, y - 0.035, zc, 0.01);
    for(const x of [xa + 0.06, xb - 0.06]) for(const dz of [-1, 1]) bx(0.07, 0.88, 0.07, frameM, x, FL + 0.44, zc + dz*(D/2 - 0.05), 0.01);
    bx(L - 0.1, 0.04, D - 0.12, frameM, xm, FL + 0.18, zc, 0.01);
    bx(L, 0.3, 0.04, frameM, xm, y + 0.15, zf(s, WH, 0.04) , 0.005);
    // drawer pedestal
    const px = xa + 0.45;
    bx(0.7, 0.72, D - 0.08, cabRed, px, FL + 0.52, zc, 0.02);
    for(let k=0;k<4;k++){
      const dy = FL + 0.8 - k*0.17, zfront = zc - s*(D/2 - 0.03);
      bx(0.64, 0.14, 0.02, cabRed, px, dy, zfront, 0.005);
      bx(0.3, 0.025, 0.03, steel, px, dy + 0.03, zfront - s*0.02, 0);
    }
    // bench vice
    const vx = xb - 0.4, vz = zc - s*(D/2 - 0.1);
    bx(0.24, 0.1, 0.2, steel, vx, y + 0.05, vz, 0.01);
    bx(0.26, 0.16, 0.06, frameM, vx, y + 0.17, vz - s*0.05, 0.01);
    bx(0.26, 0.16, 0.06, frameM, vx, y + 0.17, vz + s*0.06, 0.01);
    bar([vx, y + 0.12, vz - s*0.08], [vx, y + 0.12, vz - s*0.3], 0.02, steel, 6);
    bar([vx - 0.14, y + 0.12, vz - s*0.3], [vx + 0.14, y + 0.12, vz - s*0.3], 0.015, steel, 6);
    // bench grinder
    const gx = xm + 0.3, gz = zc + s*0.15;
    bx(0.18, 0.1, 0.18, greyBox, gx, y + 0.05, gz, 0.01);
    const gm = add(cyl(0.09, 0.09, 0.26, 12), greyBox, gx, y + 0.18, gz); gm.rotation.z = Math.PI/2;
    for(const e of [-1, 1]){ const w = add(cyl(0.1, 0.1, 0.04, 14), dark, gx + e*0.16, y + 0.18, gz); w.rotation.z = Math.PI/2; }
    // strip light over the bench
    bx(L - 0.6, 0.06, 0.18, greyBox, xm, FL + 3.05, zf(s, WH, 0.18), 0.01);
    bx(L - 0.7, 0.02, 0.12, lamp, xm, FL + 3.01, zf(s, WH, 0.16), 0);
  }

  function partsRack(xa, xb, s){
    const L = xb - xa, D = 0.9, H = 3.7, zb = s*(WB - 0.06), zfr = s*(WB - D + 0.04);
    const posts = [xa + 0.05, (xa+xb)/2, xb - 0.05];
    for(const x of posts) for(const z of [zb, zfr]) bx(0.08, H, 0.08, rackO, x, FL + H/2, z, 0.01);
    for(const x of posts){
      for(let k=0;k<4;k++) beam([x, FL + 0.2 + k*0.85, zb], [x, FL + 0.95 + k*0.85, zfr], 0.04, 0.04, rackO);
    }
    const levels = [0.15, 1.05, 1.95, 2.85, 3.62];
    for(const lv of levels){
      for(const z of [zb, zfr]) bx(L, 0.1, 0.06, rackO, (xa+xb)/2, FL + lv, z, 0.01);
      bx(L - 0.06, 0.03, D - 0.1, steel, (xa+xb)/2, FL + lv + 0.06, s*(WB - D/2), 0.005);
    }
    // bins and spares on the shelves
    for(const lv of levels.slice(0, 4)){
      let x = xa + 0.15;
      while(x < xb - 0.5){
        const w = 0.36 + rnd()*0.2, hb = 0.25 + rnd()*0.15, c = rnd() < 0.35 ? yellow : (rnd() < 0.5 ? mats.red : greyBox);
        bx(w, hb, 0.6, c, x + w/2, FL + lv + 0.075 + hb/2, s*(WB - D/2), 0.02);
        bx(w*0.6, 0.07, 0.02, white, x + w/2, FL + lv + 0.075 + hb*0.6, s*(WB - 0.76), 0);
        x += w + 0.06;
      }
    }
    // road wheels on the top deck
    for(let k=0;k<3;k++){
      const tx = xa + 0.6 + k*1.3, ty = FL + 3.62 + 0.08 + 0.1;
      const t = add(new THREE.TorusGeometry(0.3, 0.1, 6, 14), mats.rubber, tx, ty, s*(WB - D/2)); t.rotation.x = Math.PI/2;
      cy(0.22, 0.22, 0.2, greyBox, tx, ty, s*(WB - D/2), 12);
    }
  }

  function compressor(xa, xb, s){
    const xm = (xa+xb)/2, D = 0.95, zc = zf(s, WH, D), y = FL + 1.55;
    bx(xb - xa - 0.4, 0.08, D, frameM, xm, y, zc, 0.01);                               // wall shelf
    for(const x of [xa + 0.4, xb - 0.4]){
      beam([x, y - 0.9, s*(WH - 0.03)], [x, y - 0.04, s*(WH - D + 0.08)], 0.08, 0.08, frameM);
      bx(0.1, 0.9, 0.06, frameM, x, y - 0.45, zf(s, WH, 0.06), 0.01);
    }
    const tank = add(cyl(0.42, 0.42, 2.2, 16), greyBox, xm - 0.2, y + 0.55, zc); tank.rotation.z = Math.PI/2;
    for(const e of [-1, 1]){ const d = add(new THREE.SphereGeometry(0.42, 14, 8), greyBox, xm - 0.2 + e*1.1, y + 0.55, zc); d.scale.set(0.35, 1, 1); }
    for(const e of [-1, 1]) bx(0.12, 0.2, 0.6, frameM, xm - 0.2 + e*0.7, y + 0.13, zc, 0.01);
    // motor, pump with cooling fins, belt guard
    const mo = add(cyl(0.2, 0.2, 0.5, 12), mats.red, xm + 0.35, y + 1.15, zc + s*0.15); mo.rotation.z = Math.PI/2;
    bx(0.34, 0.25, 0.3, dark, xm - 0.45, y + 1.08, zc + s*0.15, 0.02);
    for(let k=0;k<5;k++) bx(0.4, 0.03, 0.36, dark, xm - 0.45, y + 1.23 + k*0.05, zc + s*0.15, 0);
    bx(1.0, 0.36, 0.08, mats.red, xm - 0.05, y + 1.15, zc - s*0.1, 0.02);
    bx(0.5, 0.1, 0.4, frameM, xm, y + 0.97, zc + s*0.1, 0.01);
    // gauge, pressure switch, outlet up to the wall air main
    bx(0.16, 0.2, 0.1, greyBox, xm + 0.75, y + 0.95, zc - s*0.25, 0.01);
    const gg = add(cyl(0.07, 0.07, 0.04, 12), white, xm + 0.6, y + 0.98, zc - s*0.42); gg.rotation.x = Math.PI/2;
    bar([xm + 0.6, y + 0.98, zc - s*0.38], [xm + 0.6, y + 0.88, zc - s*0.3], 0.02, steel, 6);
    bar([xm + 0.9, y + 0.55, zc], [xm + 0.9, 3.5, zc], 0.04, steel, 8);
    bar([xm + 0.9, 3.5, zc], [xm + 0.9, 3.5, s*(WH - 0.08)], 0.04, steel, 8);
    bar([xm - 0.2, y + 0.13, zc], [xm - 0.2, y - 0.25, zc], 0.02, steel, 6);
  }

  function hoseReel(x, y, s, mat){
    bx(0.5, 0.6, 0.05, frameM, x, y, zf(s, WH, 0.05), 0.01);
    const hub = add(cyl(0.12, 0.12, 0.32, 12), steel, x, y, zf(s, WH - 0.04, 0.32)); hub.rotation.x = Math.PI/2;
    const c = add(new THREE.TorusGeometry(0.24, 0.08, 6, 16), mat, x, y, zf(s, WH - 0.04, 0.32)); c.scale.set(1, 1, 1.6);
    for(const dz of [0.04, 0.3]){ const d = add(cyl(0.34, 0.34, 0.025, 16), mats.red, x, y, s*(WH - 0.04 - dz)); d.rotation.x = Math.PI/2; }
    bar([x + 0.3, y - 0.05, s*(WH - 0.2)], [x + 0.3, y - 0.75, s*(WH - 0.2)], 0.03, mat, 6);
    bar([x + 0.22, y - 0.02, s*(WH - 0.2)], [x + 0.32, y - 0.06, s*(WH - 0.2)], 0.03, mat, 6);
    cy(0.035, 0.02, 0.18, steel, x + 0.3, y - 0.84, s*(WH - 0.2), 8);
  }

  function welding(xa, xb, s){
    const x0 = xa + 0.6, D = 0.7, zc = zf(s, WB, D);
    bx(0.8, 1.0, D, greyBox, x0, FL + 0.5, zc, 0.03);
    bx(0.6, 0.35, 0.5, yellow, x0, FL + 1.18, zc + s*0.05, 0.03);
    const zfr = zc - s*(D/2 + 0.01);
    bx(0.6, 0.4, 0.02, dark, x0, FL + 0.7, zfr, 0.005);
    for(let k=0;k<3;k++){ const kn = add(cyl(0.04, 0.04, 0.05, 10), black, x0 - 0.2 + k*0.2, FL + 0.75, zfr - s*0.02); kn.rotation.x = Math.PI/2; }
    bx(0.12, 0.08, 0.02, lamp, x0 + 0.2, FL + 0.82, zfr - s*0.01, 0);
    for(let k=0;k<4;k++) bx(0.7, 0.02, 0.02, dark, x0, FL + 0.2 + k*0.05, zfr - s*0.005, 0);
    // gas cylinders chained to the wall
    const gasC = [paint(0x3b6a3c), greyBox, paint(0x2f2f2f)];
    for(let k=0;k<3;k++){
      const gx = x0 + 0.8 + k*0.34, gz = zf(s, WB, 0.3);
      cy(0.14, 0.14, 1.35, gasC[k], gx, FL + 0.675, gz, 12);
      add(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI*2, 0, Math.PI/2), gasC[k], gx, FL + 1.35, gz);
      cy(0.06, 0.07, 0.14, steel, gx, FL + 1.5, gz, 8);
    }
    bx(1.15, 0.05, 0.04, steel, x0 + 1.14, FL + 1.1, zf(s, WB, 0.3) - s*0.16, 0);
    for(const e of [-1, 1]) beam([x0 + 1.14 + e*0.57, FL + 1.1, zf(s, WB, 0.3) - s*0.16], [x0 + 1.14 + e*0.57, FL + 1.1, s*(WH - 0.02)], 0.04, 0.04, steel);
    // cable coils on wall hooks
    for(let k=0;k<2;k++){
      const hx = xa + 0.4 + k*0.6;
      bx(0.06, 0.06, 0.2, steel, hx, FL + 2.3, zf(s, WH, 0.2), 0);
      const co = add(new THREE.TorusGeometry(0.22, 0.04, 6, 14), black, hx, FL + 2.08, zf(s, WH - 0.12, 0.08)); co.scale.set(1, 1.2, 1);
    }
    // fume extraction arm
    const fx = xb - 0.6;
    bx(0.35, 0.35, 0.12, frameM, fx, 3.2, zf(s, WH, 0.12), 0.02);
    bar([fx, 3.2, s*(WH - 0.1)], [fx, 3.45, s*(WH - 0.9)], 0.09, greyBox, 10);
    const j = add(new THREE.SphereGeometry(0.12, 10, 8), dark, fx, 3.45, s*(WH - 0.9));
    bar([fx, 3.45, s*(WH - 0.9)], [fx - 0.2, 2.6, s*(WH - 1.4)], 0.08, greyBox, 10);
    cy(0.1, 0.26, 0.28, yellow, fx - 0.22, 2.45, s*(WH - 1.42), 12);
    // fire extinguisher
    bx(0.2, 0.3, 0.05, frameM, xa + 1.9, FL + 1.25, zf(s, WH, 0.05), 0.01);
    cy(0.1, 0.1, 0.55, mats.red, xa + 1.9, FL + 1.25, zf(s, WH - 0.05, 0.2), 12);
    cy(0.04, 0.05, 0.1, black, xa + 1.9, FL + 1.57, zf(s, WH - 0.05, 0.2), 8);
  }

  function toolCabinets(xa, xb, s){
    const D = 0.62, zc = zf(s, WB, D), n = 3, w = (xb - xa - 0.2)/n;
    for(let i=0;i<n;i++){
      const x = xa + 0.1 + w*(i + 0.5), col = i === 1 ? greyBox : cabRed;
      bx(w - 0.04, 1.0, D, col, x, FL + 0.55, zc, 0.02);
      bx(w - 0.08, 0.38, D - 0.08, col, x, FL + 1.25, zc + s*0.03, 0.02);
      for(const e of [-1, 1]){ const c = add(cyl(0.05, 0.05, 0.04, 8), black, x + e*(w/2 - 0.12), FL + 0.05, zc - s*0.2); c.rotation.x = Math.PI/2; }
      const zfr = zc - s*(D/2 + 0.005);
      for(let k=0;k<6;k++){
        const dy = FL + 0.95 - k*0.14;
        bx(w - 0.14, 0.11, 0.02, col, x, dy, zfr, 0.005);
        bx((w - 0.14)*0.7, 0.02, 0.025, steel, x, dy + 0.035, zfr - s*0.015, 0);
      }
      for(let k=0;k<2;k++) bx((w - 0.2)*0.7, 0.02, 0.025, steel, x, FL + 1.18 + k*0.12, zc - s*0.255, 0);
    }
  }

  function electrical(xa, xb, s){
    const ex = xa + 0.7;
    bx(0.9, 1.3, 0.25, greyBox, ex, 2.25, zf(s, WH, 0.25), 0.02);
    bx(0.82, 1.2, 0.02, greyBox, ex, 2.25, zf(s, WH - 0.25, 0.02), 0.005);
    bx(0.04, 0.2, 0.04, black, ex + 0.33, 2.25, zf(s, WH - 0.27, 0.04), 0);
    bx(0.3, 0.12, 0.01, white, ex - 0.1, 2.65, zf(s, WH - 0.27, 0.01), 0);
    bx(0.12, 0.12, 0.01, yellow, ex - 0.1, 2.45, zf(s, WH - 0.27, 0.01), 0);
    for(const dx of [-0.3, -0.1, 0.1, 0.3]) bar([ex + dx, 2.9, zf(s, WH, 0.12)], [ex + dx, 4.25, zf(s, WH, 0.12)], 0.03, steel, 6);
    // disconnect switch
    bx(0.35, 0.5, 0.2, greyBox, ex + 0.85, 2.4, zf(s, WH, 0.2), 0.02);
    bx(0.06, 0.25, 0.06, mats.red, ex + 1.05, 2.45, zf(s, WH - 0.12, 0.06), 0.005);
    // lube reels over a three-drum bunded stand
    const lx = xb - 1.2;
    bx(2.1, 0.12, 0.08, frameM, lx, 2.9, zf(s, WH, 0.08), 0.01);
    for(let k=0;k<3;k++){
      const rx = lx - 0.65 + k*0.65;
      bx(0.06, 0.4, 0.3, frameM, rx, 2.75, zf(s, WH - 0.08, 0.3), 0.005);
      const r = add(cyl(0.22, 0.22, 0.25, 14), [mats.red, yellow, black][k], rx, 2.55, zf(s, WH - 0.12, 0.25)); r.rotation.x = Math.PI/2;
      bar([rx, 2.4, zf(s, WH - 0.12, 0.25)], [rx, 1.1 + k*0.1, zf(s, WH - 0.12, 0.25) - s*0.05], 0.025, black, 6);
    }
    const D = 0.75, zc = zf(s, WB, D);
    bx(2.2, 0.2, D, yellow, lx, FL + 0.1, zc, 0.02);
    for(let k=0;k<3;k++){
      const dx = lx - 0.7 + k*0.7;
      cy(0.3, 0.3, 0.9, [paint(0x2f4f6a), paint(0x3b5a2f), paint(0x6a2a22)][k], dx, FL + 0.65, zc, 14);
      for(const y of [0.42, 0.88]) cy(0.31, 0.31, 0.03, dark, dx, FL + y, zc, 14);
      cy(0.05, 0.05, 0.25, steel, dx + 0.12, FL + 1.2, zc, 6);
    }
  }

  // air main and cable tray along both walls
  for(const s of [-1, 1]){
    bar([-9.1, 3.5, s*(WH - 0.08)], [9.1, 3.5, s*(WH - 0.08)], 0.045, steel, 8);
    for(let x = -8.0; x <= 8.1; x += 2.3) bx(0.06, 0.12, 0.1, steel, x, 3.5, zf(s, WH, 0.1), 0);
    for(const x of [0.6, 4.1]){ bar([x, 3.5, s*(WH - 0.08)], [x, 1.4, s*(WH - 0.08)], 0.03, steel, 6); bx(0.12, 0.12, 0.08, yellow, x, 1.35, s*(WH - 0.1), 0.01); }
    bx(18.3, 0.1, 0.32, greyBox, 0, 4.35, zf(s, WH, 0.32), 0.01);
    for(let x = -8.5; x <= 8.6; x += 1.7) bx(0.05, 0.25, 0.34, frameM, x, 4.42, zf(s, WH, 0.34), 0);
  }
  // fit-out, bay by bay (bay 0 = rear)
  const bayX = i => [FX[i] + 0.32, FX[i+1] - 0.32];
  { const [a, b] = bayX(3); compressor(a, b, 1); hoseReel(b - 0.45, 3.0, 1, yellow); }
  { const [a, b] = bayX(2); workbench(a, b, 1); toolBoard(a + 0.1, b - 0.1, 1, FL + 1.3, FL + 2.75); }
  { const [a, b] = bayX(1); partsRack(a, b, 1); }
  { const [a, b] = bayX(0); welding(a, b, 1); hoseReel(a + 2.6, 3.0, 1, mats.red); }
  { const [a, b] = bayX(3); partsRack(a, b, -1); }
  { const [a, b] = bayX(2); workbench(a, b, -1); toolBoard(a + 0.1, b - 0.1, -1, FL + 1.3, FL + 2.75); }
  { const [a, b] = bayX(1); toolCabinets(a, b, -1); toolBoard(a + 0.1, b - 0.1, -1, FL + 1.75, FL + 3.0); }
  { const [a, b] = bayX(0); electrical(a, b, -1); hoseReel(b - 0.6, 3.55, -1, yellow); }

  // =====================================================================
  // 10. MEZZANINE GALLERY along the left wall (bays 1-3) with a steel stair in bay 0
  // =====================================================================
  {
    const DY = 5.0, ZB = -8.5, ZF = -6.88, XA = -4.75, XB = 9.22, DT = 0.06;
    const zm = (ZB + ZF)/2, DW = ZF - ZB;
    // deck: grating panels on joists, channel edge beams
    bx(XB - XA, DT, DW, grate, (XA+XB)/2, DY - DT/2, zm, 0.005);
    for(let x = XA + 0.35; x < XB - 0.2; x += 0.7) bx(0.04, 0.012, DW - 0.08, rampM, x, DY + 0.006, zm, 0);
    for(const z of [ZB + 0.06, ZF - 0.06]) bx(XB - XA, 0.26, 0.12, frameM, (XA+XB)/2, DY - DT - 0.13, z, 0.01);
    for(let x = XA + 1.15; x < XB - 0.4; x += 1.16) bx(0.08, 0.18, DW - 0.24, frameM, x, DY - DT - 0.09, zm, 0.005);
    // main cross beams bolted to the column flanges, posts under the front edge
    for(const xf of [XA + 0.1, 0, 4.65, XB - 0.08]){
      bx(0.16, 0.3, DW + 0.06, frameM, xf, DY - DT - 0.15, zm, 0.01);
      if(xf !== XA + 0.1 && xf !== XB - 0.08){
        bx(0.5, 0.6, 0.04, frameM, xf, DY - 0.5, -8.57, 0.01);                       // fin plate on the column
        for(const dx of [-0.15, 0.15]) for(const dy of [-0.15, 0.15]){ const bo = add(cyl(0.03, 0.03, 0.05, 6), steel, xf + dx, DY - 0.5 + dy, -8.53); bo.rotation.x = Math.PI/2; }
      }
      const ph = DY - DT - 0.3 - FL;
      bx(0.2, ph, 0.2, frameM, xf, FL + ph/2, ZF - 0.1, 0.01);
      bx(0.42, 0.04, 0.42, steel, xf, FL + 0.02, ZF - 0.1, 0.005);
      for(let k=0;k<4;k++) bx(0.22, 0.3, 0.22, k%2 ? black : yellow, xf, FL + 0.2 + k*0.3, ZF - 0.1, 0.005);   // post guard
      bx(0.06, 0.06, 0.9, frameM, xf, DY - 0.75, ZF - 0.5, 0).rotation.x = -0.6;  // knee brace
    }
    // back edge ledger tied into the wall cladding
    bx(XB - XA, 0.14, 0.38, frameM, (XA+XB)/2, DY - DT - 0.07, -8.73, 0.01);
    // railings: front edge, open front end, and the short back return at the stair head
    const rail = (pts) => {
      for(let i=0;i<pts.length-1;i++){
        const [x0, z0] = pts[i], [x1, z1] = pts[i+1];
        beam([x0, DY + 1.1, z0], [x1, DY + 1.1, z1], 0.06, 0.06, yellow);
        beam([x0, DY + 0.55, z0], [x1, DY + 0.55, z1], 0.04, 0.04, yellow);
        beam([x0, DY + 0.06, z0], [x1, DY + 0.06, z1], 0.12, 0.02, yellow);           // toe board
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.15));
        for(let k=0;k<=n;k++){ if(i > 0 && k === 0) continue; const t = k/n; bar([x0 + (x1-x0)*t, DY, z0 + (z1-z0)*t], [x0 + (x1-x0)*t, DY + 1.12, z0 + (z1-z0)*t], 0.03, yellow, 6); }
      }
    };
    rail([[XA + 0.04, ZF - 0.04], [XB - 0.04, ZF - 0.04], [XB - 0.04, ZB + 0.04]]);
    rail([[XA + 0.04, ZB + 0.04], [XA + 0.04, -7.84]]);
    // team-colour kick panels on the gallery front
    for(let i=0;i<3;i++){ const xa = FX[i+1] + 0.3, xb = (i < 2 ? FX[i+2] : XB) - 0.3; bx(xb - xa, 0.42, 0.04, team, (xa+xb)/2, DY - DT - 0.13, ZF + 0.02, 0.005); }
    // lights under the gallery
    for(const xm of [-2.325, 2.325, 6.975]){
      bx(1.6, 0.06, 0.18, greyBox, xm, DY - DT - 0.21, zm, 0.01);
      bx(1.5, 0.02, 0.12, lamp, xm, DY - DT - 0.25, zm, 0);
    }
    // storage lockers and a parts shelf up on the gallery, against the wall
    for(let i=0;i<6;i++){
      const x = 0.6 + i*0.62;
      bx(0.58, 1.9, 0.5, i%3 === 1 ? greyBox : cladD, x, DY + 0.95, -8.68, 0.02);
      for(const dy of [0.5, 1.4]) bx(0.3, 0.04, 0.02, dark, x, DY + dy, -8.42, 0);
      bx(0.04, 0.16, 0.03, steel, x + 0.2, DY + 1.0, -8.42, 0);
    }
    for(const xs of [5.3, 7.9]){
      for(const x of [xs - 1.0, xs + 1.0]) for(const z of [-8.85, -8.45]) bx(0.06, 2.2, 0.06, rackO, x, DY + 1.1, z, 0.005);
      for(const lv of [0.1, 0.8, 1.5, 2.15]) bx(2.06, 0.05, 0.46, steel, xs, DY + lv, -8.65, 0.005);
      for(const lv of [0.1, 0.8, 1.5]){
        let x = xs - 0.9;
        while(x < xs + 0.7){ const w = 0.3 + rnd()*0.15, hb = 0.25 + rnd()*0.2; bx(w, hb, 0.38, rnd() < 0.4 ? yellow : greyBox, x + w/2, DY + lv + 0.025 + hb/2, -8.65, 0.02); x += w + 0.05; }
      }
    }
    // steel stair up from the rear opening, 22 risers
    const N = 22, rise = (DY - FL)/N, go = 0.2, z0 = -7.84, z1 = ZF, zc = (z0 + z1)/2, xTop = XA;
    for(let i=1;i<N;i++){
      const y = FL + i*rise, x = xTop - (N - i)*go + go/2;
      bx(go + 0.02, 0.04, z1 - z0 - 0.12, grate, x, y - 0.02, zc, 0.004);
      bx(0.04, 0.05, z1 - z0 - 0.12, yellow, x + go/2 - 0.02, y - 0.015, zc, 0.004);
    }
    const xBot = xTop - N*go;
    for(const z of [z0 + 0.03, z1 - 0.03]){
      beam([xBot, FL + 0.12, z], [xTop + 0.02, DY - 0.12, z], 0.26, 0.06, frameM);
      bx(0.36, 0.03, 0.2, steel, xBot + 0.12, FL + 0.015, z, 0.005);
      bar([xBot + 0.06, FL + 0.06, z], [xBot + 0.06, FL + 1.0, z], 0.03, yellow, 6);
      beam([xBot + 0.06, FL + 1.0, z], [xTop + 0.04, DY + 1.1, z], 0.05, 0.05, yellow);
      beam([xBot + 0.06, FL + 0.5, z], [xTop + 0.04, DY + 0.55, z], 0.04, 0.04, yellow);
      for(const t of [0.25, 0.5, 0.75]){
        const px = xBot + 0.06 + (xTop - xBot)*t, py = FL + (DY - FL)*t;
        bar([px, py - 0.05, z], [px, py + 1.02, z], 0.025, yellow, 6);
      }
    }
  }
}});
