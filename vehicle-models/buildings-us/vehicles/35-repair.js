registerVehicle({ id:'repair', name:'Repair depot', nation:'United States', role:'Repairs damaged vehicles', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const root = K.root, PI = Math.PI;

  // ---------- small helpers ----------
  const B = (w,h,d,m,x,y,z,p=root,bv=0.04) => add(box(w,h,d,bv), m, x, y, z, p);
  const CY = (r,h,m,x,y,z,p=root,seg=12,ax='y',rt) => {
    const g = add(cyl(rt===undefined?r:rt, r, h, seg), m, x, y, z, p);
    if(ax==='x') g.rotation.z = PI/2; else if(ax==='z') g.rotation.x = PI/2;
    return g;
  };
  const UP = new THREE.Vector3(0,1,0);
  // square or round bar from point a to point b (local coords of parent)
  function beam(a, b, t, m, p=root, round=false, seg=6, w){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const g = round ? cyl(t, t, L, seg) : box(t, L, w===undefined?t:w, Math.min(0.03, t*0.2));
    const me = add(g, m, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    me.quaternion.setFromUnitVectors(UP, d.normalize());
    return me;
  }

  // ---------- materials ----------
  const gravel   = paint(0x7e796c);
  const concrete = paint(0xaeaaa0);
  const conc2    = paint(0xa9a59a);
  const asphalt  = paint(0x3f4142);
  const white    = M(0xe9e7de);
  const yellow   = M(0xd8b22a);
  const wallM    = paint(0xcdbb93);     // Army tan steel siding
  const wallRib  = paint(0xbfad86);
  const brown    = paint(0x6a4a35);     // trim, wainscot
  const roofM    = paint(0x6f4c37);     // standing-seam roof
  const roofRib  = paint(0x5e3f2d);
  const doorM    = paint(0xddd6c3);
  const groove   = M(0x8f8a7c);
  const steelF   = M(0x5d6266, {roughness:0.6});   // structural steel
  const crane    = paint(0xd2a024);     // crane yellow
  const tanV     = paint(0xb9a274);     // CARC tan
  const greenV   = paint(0x4f5634);     // CARC green
  const engineM  = M(0x3f4440, {roughness:0.6});
  const alu      = M(0x9aa0a2, {roughness:0.5});
  const wood     = paint(0x9a7a50);
  const redTool  = M(0xa3291f, {roughness:0.5});
  const orange   = M(0xc8702a);
  const tankW    = paint(0xd8d5cb);     // white fuel tank
  const water    = M(0x4c5a60, {roughness:0.2});
  const fabric   = new THREE.MeshStandardMaterial({color:K.lin(0x9aa0a2), transparent:true, opacity:0.22, depthWrite:false, side:THREE.DoubleSide, roughness:0.8});
  const {steel, dark, rubber, track, glass, lamp, red} = mats;
  const G = 0.12;   // gravel surface

  // ---------- lot surfaces ----------
  B(44, G, 34, gravel, 0, G/2, 0, root, 0.02);
  B(33.5, 0.05, 7.2, concrete, -3.25, G+0.025, -0.6, root, 0.01);           // apron in front of the shop
  B(26.4, 0.1, 12.4, concrete, -6, G+0.05, -10.2, root, 0.01);             // shop slab
  B(8.4, 0.04, 13.8, asphalt, 17.7, G+0.02, 2.7, root, 0.01);              // asphalt drive from the gate
  B(13.9, 0.04, 12.3, paint(0x8e897c), 14.95, G+0.02, -10.35, root, 0.01);  // packed-gravel hardstand
  const A = G+0.04;  // asphalt top
  // parking lines and wheel stops
  for(const x of [8.7, 11.7, 14.7, 17.7, 20.7]) B(0.12, 0.012, 6.0, white, x, A+0.006, -12.3, root, 0);
  B(12.1, 0.012, 0.12, white, 14.7, A+0.006, -15.3, root, 0);
  for(const x of [10.2, 13.2, 16.2, 19.2]) B(0.3, 0.14, 1.8, concrete, x, A+0.07, -14.8, root, 0.03);
  // drive centre line + stop bar at the gate
  for(let i=0;i<4;i++) B(2.0, 0.012, 0.12, yellow, 14.5+i*1.9, A+0.006, -1.2, root, 0);
  B(0.4, 0.012, 7.6, white, 21.0, A+0.006, 4.75, root, 0);
  // concrete walkway along the street gable
  B(1.6, 0.06, 12.4, concrete, 7.8, G+0.03, -10.2, root, 0.01);

  // ---------- chain-link fence with barbed outriggers ----------
  const FH = 2.4;
  function fenceRun(x0, z0, x1, z1, ox, oz){
    const dx = x1-x0, dz = z1-z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L/2.5));
    for(let i=0;i<=n;i++){
      const x = x0+dx*i/n, z = z0+dz*i/n, end = (i===0||i===n);
      CY(end?0.06:0.045, FH, steel, x, G+FH/2, z, root, 8);
      CY(end?0.09:0.07, 0.12, conc2, x, G+0.06, z, root, 8);
      beam([x, G+FH-0.05, z], [x+ox*0.32, G+FH+0.32, z+oz*0.32], 0.025, steel);
    }
    beam([x0, G+FH-0.06, z0], [x1, G+FH-0.06, z1], 0.035, steel, root, true);   // top rail
    beam([x0, G+0.12, z0], [x1, G+0.12, z1], 0.012, steel, root, true);         // bottom tension wire
    for(let k=1;k<=3;k++){ const t = 0.1*k; beam([x0+ox*t, G+FH-0.05+t, z0+oz*t], [x1+ox*t, G+FH-0.05+t, z1+oz*t], 0.01, steel, root, true, 4); }
    const f = add(new THREE.BoxGeometry(Math.abs(dx)>0.01?L:0.02, FH-0.1, Math.abs(dz)>0.01?L:0.02), fabric, (x0+x1)/2, G+FH/2, (z0+z1)/2);
    f.castShadow = false;
  }
  const FX = 21.85, FZ = 16.85;
  fenceRun(-FX, -FZ, FX, -FZ, 0, -1);
  fenceRun(-FX, FZ, FX, FZ, 0, 1);
  fenceRun(-FX, -FZ, -FX, FZ, -1, 0);
  fenceRun(FX, -FZ, FX, 0.5, 1, 0);
  fenceRun(FX, 9.0, FX, FZ, 1, 0);
  // gate: two swing leaves standing open inward
  for(const [hz, sgn] of [[0.5, 1], [9.0, -1]]){
    CY(0.09, FH+0.4, steel, FX, G+(FH+0.4)/2, hz, root, 10);
    const lf = group(FX, G, hz); lf.rotation.y = sgn*(PI/2 - 1.35);
    // leaf frame runs along local +x toward -X world after rotation
    const Lw = 4.1;
    const g2 = group(0,0,0,lf); g2.rotation.y = PI;
    beam([0.12,0.15,0],[Lw,0.15,0],0.03,steel,g2,true);
    beam([0.12,FH-0.1,0],[Lw,FH-0.1,0],0.03,steel,g2,true);
    beam([Lw,0.15,0],[Lw,FH-0.1,0],0.03,steel,g2,true);
    beam([0.12,0.15,0],[0.12,FH-0.1,0],0.03,steel,g2,true);
    beam([0.12,0.15,0],[Lw,FH-0.1,0],0.02,steel,g2,true);
    beam([0.12,FH*0.5,0],[Lw,FH*0.5,0],0.02,steel,g2,true);
    for(const y of [0.4, FH-0.4]) B(0.18, 0.08, 0.1, dark, 0.06, y, 0, g2, 0.01);  // hinges
    CY(0.05, 0.3, rubber, Lw, 0.13, 0, g2, 8);   // gate wheel / drop rod
    const ff = add(new THREE.BoxGeometry(Lw-0.15, FH-0.3, 0.02), fabric, Lw/2+0.06, FH/2-0.02, 0, g2); ff.castShadow=false;
  }
  // gate sign panel (team colour) on the gate post
  B(0.06, 0.6, 1.0, team, FX+0.1, G+1.8, 9.6, root, 0.01);
  B(0.04, 0.7, 1.1, white, FX+0.07, G+1.8, 9.6, root, 0.01);

  // ---------- light poles ----------
  function lightPole(x, z, arms){
    CY(0.3, 0.7, conc2, x, G+0.35, z, root, 10);
    CY(0.08, 8.6, steelF, x, G+0.7+4.3, z, root, 8, 'y', 0.06);
    for(const a of arms){
      const ax = Math.cos(a), az = Math.sin(a);
      beam([x, G+9.0, z], [x+ax*1.1, G+9.2, z+az*1.1], 0.05, steelF);
      const h = B(0.7, 0.14, 0.4, dark, x+ax*1.35, G+9.18, z+az*1.35); h.rotation.y = -a;
      const l = B(0.55, 0.03, 0.3, lamp, x+ax*1.35, G+9.1, z+az*1.35, root, 0.005); l.rotation.y = -a;
    }
    B(0.25, 0.35, 0.16, dark, x, G+1.6, z+0.1, root, 0.02);   // hand-hole box
  }
  lightPole(21.2, -4.8, [PI, PI/2]);
  lightPole(-21.2, 5.6, [0]);
  lightPole(11.4, 16.2, [-PI/2, PI]);
  lightPole(-9.2, 16.2, [-PI/2]);
  lightPole(7.8, -16.2, [PI/2, 0]);

  // ---------- flagpole with team banner ----------
  CY(0.35, 0.25, concrete, 20.3, G+0.125, -2.6, root, 10);
  CY(0.05, 9.0, alu, 20.3, G+0.25+4.5, -2.6, root, 8, 'y', 0.035);
  CY(0.08, 0.12, alu, 20.3, G+9.3, -2.6, root, 8);
  B(0.04, 1.2, 2.0, team, 20.3, G+8.4, -1.58, root, 0.01);

  // =====================================================================
  // MAIN MAINTENANCE SHOP (pre-engineered steel building, 5 bays)
  // =====================================================================
  const S = {x0:-19, x1:7, z0:-16.2, z1:-4.2, E:8.0, R:9.0, F:G+0.1};
  const SZC = (S.z0+S.z1)/2, SL = S.x1-S.x0, SXC = (S.x0+S.x1)/2, HALF = (S.z1-S.z0)/2;
  const PITCH = (S.R-S.E)/HALF;
  const bayX = i => S.x0 + 2.6 + 5.2*i;
  const DW = 4.3, DH = 5.8, openBays = [true, true, false, true, false];
  // back wall + wainscot
  B(SL, S.E-S.F, 0.2, wallM, SXC, (S.F+S.E)/2, S.z0+0.1, root, 0.02);
  B(SL+0.06, 1.0, 0.26, brown, SXC, S.F+0.5, S.z0+0.1, root, 0.02);
  // front (door) wall: pillars + header + wainscot on pillars
  const pillars = [];
  pillars.push([S.x0+0.225, 0.45]); for(let k=1;k<5;k++) pillars.push([S.x0+5.2*k, 0.9]); pillars.push([S.x1-0.225, 0.45]);
  for(const [px, pw] of pillars){
    B(pw, DH+0.02, 0.2, wallM, px, S.F+DH/2, S.z1-0.1, root, 0.02);
    B(pw+0.04, 1.0, 0.26, brown, px, S.F+0.5, S.z1-0.1, root, 0.02);
  }
  B(SL, S.E-(S.F+DH), 0.2, wallM, SXC, (S.F+DH+S.E)/2, S.z1-0.1, root, 0.02);
  // gable walls
  function gable(x){
    const g = group(x, 0, 0); g.rotation.y = PI/2;
    const pts = [[-S.z1, S.F], [-S.z0, S.F], [-S.z0, S.E], [-SZC, S.R], [-S.z1, S.E]];
    extrude(pts, 0.2, wallM, 0, g, 0.02);
    B(0.26, 1.0, S.z1-S.z0+0.06, brown, x, S.F+0.5, SZC, root, 0.02);
    // vertical siding ribs on the outside face
    const sx = x < 0 ? -1 : 1;
    for(let z = S.z0+0.45; z < S.z1-0.3; z += 0.9){
      const top = S.E + (HALF - Math.abs(z-SZC))*PITCH - 0.05;
      B(0.05, top-(S.F+1.0), 0.08, wallRib, x+sx*0.12, (top+S.F+1.0)/2, z, root, 0.01);
    }
    return sx;
  }
  gable(S.x0+0.1); gable(S.x1-0.1);
  // ribs on back wall (outside) and on the header + pillars of the door wall
  for(let x = S.x0+0.45; x < S.x1-0.3; x += 0.9) B(0.08, S.E-(S.F+1.0)-0.05, 0.05, wallRib, x, (S.E+S.F+1.0)/2, S.z0-0.02, root, 0.01);
  for(let x = S.x0+0.45; x < S.x1-0.3; x += 0.9) B(0.08, S.E-(S.F+DH)-0.05, 0.05, wallRib, x, (S.E+S.F+DH)/2, S.z1+0.02, root, 0.01);

  // roof: two sloped panels with standing seams
  const OV = 0.4, run = HALF+OV, ang = Math.atan(PITCH), Ls = run/Math.cos(ang);
  for(const s of [1, -1]){
    const zc = SZC + s*run/2, yc = S.R - (run/2 - OV*0)*PITCH + 0.08 - (OV*PITCH)*0;
    const p = B(SL+0.8, 0.14, Ls, roofM, SXC, S.R - (run/2)*PITCH + 0.09, zc, root, 0.02);
    p.rotation.x = s*ang;
    for(let x = -SL/2-0.2; x <= SL/2+0.2; x += 0.6) B(0.05, 0.06, Ls-0.04, roofRib, x, 0.09, 0, p, 0.01);
    // team bands painted on each roof slope (segmented per bay)
    for(let i=0;i<5;i++) B(4.2, 0.02, 0.9, team, bayX(i)-SXC, 0.13, s*(Ls/2-1.6), p, 0);
    // eave gutter
    const gz = SZC + s*(HALF+OV-0.05), gy = S.E - OV*PITCH - 0.02;
    B(SL+0.8, 0.18, 0.2, brown, SXC, gy, gz, root, 0.02);
  }
  B(SL+0.9, 0.16, 0.7, brown, SXC, S.R+0.17, SZC, root, 0.03);   // ridge cap
  // ridge vents
  for(let i=0;i<5;i++){ B(1.4, 0.35, 0.9, roofRib, bayX(i), S.R+0.4, SZC, root, 0.04); B(1.5, 0.06, 1.1, brown, bayX(i), S.R+0.6, SZC, root, 0.02); }
  // rake trim on gables
  for(const x of [S.x0-0.02, S.x1+0.02]) for(const s of [1,-1]){
    const a = [x, S.E-0.0 - OV*PITCH + 0.12, SZC + s*(HALF+OV)], b = [x, S.R+0.16, SZC];
    beam(a, b, 0.18, brown, root, false, 6, 0.12);
  }
  // downspouts
  for(const x of [S.x0+0.25, S.x0+10.4, S.x1-0.25]){
    for(const s of [1,-1]){
      const z = SZC + s*(HALF+0.12);
      B(0.14, S.E-S.F-0.3, 0.12, brown, x, (S.E+S.F-0.3)/2+0.05, z, root, 0.02);
      beam([x, S.E-0.2, z], [x, S.E-OV*PITCH-0.08, z + s*(OV-0.15)], 0.1, brown);
      B(0.3, 0.06, 0.4, conc2, x, G+0.12, z + s*0.15, root, 0.01);   // splash block
    }
  }

  // bay doors, team fascia band, placards, wall packs, bollards
  for(let i=0;i<5;i++){
    const cx = bayX(i);
    B(DW+0.2, 0.12, 0.26, brown, cx, S.F+DH+0.06, S.z1-0.1, root, 0.02);   // door head trim
    for(const s of [-1,1]) B(0.1, DH, 0.24, brown, cx+s*(DW/2+0.05), S.F+DH/2, S.z1-0.1, root, 0.02);  // jamb trim
    B(4.6, 0.45, 0.05, team, cx, 7.15, S.z1+0.055, root, 0.01);            // team fascia segment (front)
    B(4.6, 0.45, 0.05, team, cx, 7.15, S.z0-0.055, root, 0.01);            // team fascia segment (back)
    B(0.8, 0.5, 0.04, white, cx-1.4, S.F+DH+0.45, S.z1+0.04, root, 0.01);  // bay number placard
    B(0.08, 0.36, 0.045, dark, cx-1.5, S.F+DH+0.45, S.z1+0.05, root, 0);
    B(0.2, 0.36, 0.045, dark, cx-1.3, S.F+DH+0.45, S.z1+0.05, root, 0);
    // wall pack light
    B(0.4, 0.28, 0.28, dark, cx+1.4, S.F+DH+0.5, S.z1+0.14, root, 0.03);
    B(0.3, 0.03, 0.2, lamp, cx+1.4, S.F+DH+0.35, S.z1+0.16, root, 0);
    // yellow guard bollards each side of the opening
    for(const s of [-1,1]){
      CY(0.11, 1.2, yellow, cx+s*(DW/2+0.3), G+0.6, S.z1+0.35, root, 10);
      CY(0.12, 0.06, yellow, cx+s*(DW/2+0.3), G+1.22, S.z1+0.35, root, 10);
    }
    if(openBays[i]){
      // raised sectional door showing at the top of the opening
      B(DW, 0.55, 0.08, doorM, cx, S.F+DH-0.3, S.z1-0.3, root, 0.02);
      B(DW, 0.03, 0.09, groove, cx, S.F+DH-0.55, S.z1-0.3, root, 0);
      for(const s of [-1,1]) B(0.08, DH-0.1, 0.12, steelF, cx+s*(DW/2-0.05), S.F+DH/2, S.z1-0.32, root, 0.01);  // door tracks
      B(DW, 0.04, 0.2, dark, cx, S.F+0.02, S.z1-0.05, root, 0);   // threshold
    } else {
      const d = B(DW, DH, 0.1, doorM, cx, S.F+DH/2, S.z1-0.12, root, 0.02);
      for(let k=1;k<8;k++) B(DW, 0.03, 0.03, groove, cx, S.F+k*DH/8, S.z1-0.05, root, 0);
      for(let k=0;k<4;k++) B(0.85, 0.42, 0.03, glass, cx-1.5+k*1.0, S.F+DH*0.68, S.z1-0.05, root, 0.01);
      B(DW, 0.08, 0.06, rubber, cx, S.F+0.04, S.z1-0.05, root, 0);
      B(0.3, 0.06, 0.06, dark, cx+1.6, S.F+0.9, S.z1-0.04, root, 0.01);   // lift handle
    }
  }
  // street gable details: man door, windows, sign (team), canopy, exhaust fans
  {
    const x = S.x1+0.02;
    B(0.1, 2.2, 1.1, doorM, x+0.03, S.F+1.1, -7.5, root, 0.02);
    B(0.06, 2.35, 1.3, brown, x, S.F+1.17, -7.5, root, 0.01);
    B(0.05, 0.04, 0.12, dark, x+0.1, S.F+1.05, -7.1, root, 0.005);
    B(1.0, 0.08, 1.8, brown, x+0.5, S.F+2.55, -7.5, root, 0.02);
    for(const s of [-1,1]) beam([x, S.F+2.95, -7.5+s*0.8], [x+0.95, S.F+2.6, -7.5+s*0.8], 0.04, steel);
    for(const z of [-10.6, -13.4]){
      B(0.06, 1.3, 1.7, brown, x, S.F+2.0, z, root, 0.01);
      B(0.05, 1.1, 1.5, glass, x+0.02, S.F+2.0, z, root, 0.01);
      B(0.05, 1.1, 0.05, brown, x+0.04, S.F+2.0, z, root, 0);
      B(0.14, 0.06, 1.8, brown, x+0.06, S.F+1.33, z, root, 0.01);
    }
    B(0.08, 1.3, 5.2, team, x+0.03, 6.6, SZC, root, 0.02);         // depot sign panel
    B(0.05, 1.5, 5.4, white, x+0.0, 6.6, SZC, root, 0.01);
    for(let k=0;k<4;k++) B(0.04, 0.3, 0.7, white, x+0.08, 6.6, SZC-1.8+k*1.2, root, 0.005);
    B(0.12, 0.3, 0.4, dark, x+0.05, S.F+2.9, -7.5, root, 0.02);     // door light
  }
  // far gable: man door, exhaust fans, air compressor, louvre
  {
    const x = S.x0-0.02;
    B(0.1, 2.2, 1.1, doorM, x-0.03, S.F+1.1, -12.8, root, 0.02);
    B(0.06, 2.35, 1.3, brown, x, S.F+1.17, -12.8, root, 0.01);
    B(1.0, 0.08, 1.8, brown, x-0.5, S.F+2.55, -12.8, root, 0.02);
    for(const s of [-1,1]) beam([x, S.F+2.95, -12.8+s*0.8], [x-0.95, S.F+2.6, -12.8+s*0.8], 0.04, steel);
    for(const z of [-7.2, -9.8]){ B(0.3, 1.1, 1.1, steelF, x-0.15, 5.6, z, root, 0.03); for(let k=0;k<4;k++) B(0.05, 0.04, 1.0, dark, x-0.31, 5.2+k*0.25, z, root, 0); }
  }
  // interior structure: columns, rafters, crane runway, bridge crane
  for(let k=0;k<=5;k++){
    const x = Math.min(S.x1-0.4, Math.max(S.x0+0.4, S.x0+5.2*k));
    for(const z of [S.z1-0.4, S.z0+0.4]){
      B(0.35, S.E-S.F-0.05, 0.35, steelF, x, (S.E+S.F)/2, z, root, 0.02);
      B(0.5, 0.3, 0.55, steelF, x, 6.25, z, root, 0.02);   // crane corbel
    }
    beam([x, S.E-0.1, S.z1-0.4], [x, S.R-0.12, SZC], 0.35, steelF);
    beam([x, S.E-0.1, S.z0+0.4], [x, S.R-0.12, SZC], 0.35, steelF);
  }
  for(const z of [S.z1-0.55, S.z0+0.55]) B(SL-0.8, 0.45, 0.3, crane, SXC, 6.62, z, root, 0.02);
  {
    const cx = bayX(1);
    B(0.55, 0.65, S.z1-S.z0-1.1, crane, cx, 7.18, SZC, root, 0.03);
    for(const z of [S.z1-0.55, S.z0+0.55]) B(1.8, 0.45, 0.4, crane, cx, 7.07, z, root, 0.03);
    const hz = -8.4;
    B(1.0, 0.45, 1.0, crane, cx, 7.73, hz, root, 0.03);       // trolley
    B(0.8, 0.6, 0.7, dark, cx, 6.6, hz, root, 0.03);          // hoist body
    CY(0.25, 0.85, dark, cx, 6.55, hz, root, 10, 'z');        // hoist drum
    CY(0.02, 3.0, steel, cx-0.1, 4.8, hz, root, 4); CY(0.02, 3.0, steel, cx+0.1, 4.8, hz, root, 4);
    B(0.35, 0.4, 0.2, crane, cx, 3.15, hz, root, 0.03);       // hook block
    const hk = add(new THREE.TorusGeometry(0.12, 0.035, 5, 10, PI*1.4), steel, cx, 2.85, hz); hk.rotation.z = PI*0.8;
    for(const s of [-1,1]) beam([cx, 2.78, hz], [cx+s*0.5, 2.05, hz+s*0.2], 0.012, steel, root, true, 4);
    // engine on the hook
    B(1.2, 0.75, 0.8, engineM, cx, 1.65, hz, root, 0.04);
    B(1.0, 0.25, 0.9, engineM, cx, 2.12, hz, root, 0.03);
    CY(0.22, 0.2, steel, cx+0.7, 1.55, hz, root, 10, 'x');
    B(0.5, 0.5, 0.6, alu, cx-0.82, 1.6, hz, root, 0.04);
    // engine stand below
    B(1.4, 0.08, 0.9, redTool, cx, G+0.6, hz, root, 0.02);
    for(const sx of [-1,1]) for(const sz of [-1,1]){ CY(0.04, 0.5, redTool, cx+sx*0.6, G+0.33, hz+sz*0.38, root, 6); CY(0.06, 0.08, rubber, cx+sx*0.6, G+0.14, hz+sz*0.38, root, 8, 'z'); }
    // high-bay lights hanging from the ridge
    for(let i=0;i<5;i++){ CY(0.02, 1.2, steel, bayX(i), S.R-0.65, SZC, root, 4); CY(0.35, 0.3, dark, bayX(i), S.R-1.35, SZC, root, 10, 'y', 0.15); CY(0.3, 0.02, lamp, bayX(i), S.R-1.51, SZC, root, 10); }
  }
  // two-post lift with a Humvee up on it (bay 0)
  {
    const cx = bayX(0), lz = -9.6;
    for(const s of [-1,1]){
      B(0.4, 3.6, 0.4, crane, cx+s*1.65, S.F+1.8, lz, root, 0.03);
      B(0.7, 0.05, 0.7, steelF, cx+s*1.65, S.F+0.03, lz, root, 0.01);
      B(0.5, 0.25, 0.5, crane, cx+s*1.55, S.F+1.42, lz, root, 0.02);
      for(const t of [-1,1]) beam([cx+s*1.55, S.F+1.42, lz], [cx+s*0.65, S.F+1.42, lz+t*1.3], 0.12, crane);
    }
    B(3.7, 0.2, 0.25, crane, cx, S.F+3.7, lz, root, 0.02);   // overhead tie
    hmmwv(cx, S.F+1.05, lz+0.3, PI/2, greenV, {inside:true});
  }
  // bay 3: Humvee on the floor with its hood up, tool chest
  hmmwv(bayX(3), S.F, -9.4, PI/2, tanV, {hood:true});
  // workbenches, tool chests and pegboards along the back wall
  for(let i=0;i<5;i++){
    const cx = bayX(i);
    B(2.4, 0.08, 0.8, wood, cx-0.8, S.F+0.9, S.z0+0.65, root, 0.02);
    for(const s of [-1,1]) B(0.08, 0.86, 0.7, steelF, cx-0.8+s*1.1, S.F+0.45, S.z0+0.65, root, 0.01);
    B(2.0, 1.0, 0.04, dark, cx-0.8, S.F+1.9, S.z0+0.22, root, 0.01);
    B(0.9, 1.1, 0.6, redTool, cx+1.4, S.F+0.55, S.z0+0.65, root, 0.03);
    for(let k=0;k<4;k++) B(0.8, 0.02, 0.02, alu, cx+1.4, S.F+0.3+k*0.22, S.z0+0.96, root, 0);
  }

  // =====================================================================
  // PARTS WAREHOUSE (open roll-up door showing pallet racking)
  // =====================================================================
  const W = {x0:-21, x1:-11, z0:6.6, z1:16.2, E:5.0, R:5.8, F:G+0.08};
  const WZC = (W.z0+W.z1)/2, WL = W.x1-W.x0, WXC = (W.x0+W.x1)/2, WH = (W.z1-W.z0)/2;
  const wall2 = paint(0xc8b896);
  B(WL+0.4, 0.08, W.z1-W.z0+0.4, concrete, WXC, G+0.04, WZC, root, 0.01);
  for(const z of [W.z0+0.1, W.z1-0.1]){
    B(WL, W.E-W.F, 0.2, wall2, WXC, (W.E+W.F)/2, z, root, 0.02);
    B(WL+0.06, 0.9, 0.26, brown, WXC, W.F+0.45, z, root, 0.02);
    const s = z < WZC ? -1 : 1;
    for(let x = W.x0+0.45; x < W.x1-0.3; x += 0.9) B(0.08, W.E-W.F-0.95, 0.05, wallRib, x, (W.E+W.F+0.9)/2, z+s*0.12, root, 0.01);
    for(let k=0;k<3;k++) B(2.6, 0.35, 0.05, team, W.x0+1.8+k*3.2, W.E-0.5, z+s*0.135, root, 0.01);   // team band
  }
  // back gable (solid) and front gable with door opening
  {
    const g = group(W.x0+0.1, 0, 0); g.rotation.y = PI/2;
    extrude([[-W.z1, W.F], [-W.z0, W.F], [-W.z0, W.E], [-WZC, W.R], [-W.z1, W.E]], 0.2, wall2, 0, g, 0.02);
    const DZ0 = 10.0, DZ1 = 13.6, DHh = 4.0;
    const fx = W.x1-0.1;
    B(0.2, W.E-W.F, DZ0-W.z0, wall2, fx, (W.E+W.F)/2, (W.z0+DZ0)/2, root, 0.02);
    B(0.2, W.E-W.F, W.z1-DZ1, wall2, fx, (W.E+W.F)/2, (W.z1+DZ1)/2, root, 0.02);
    B(0.2, W.E-(W.F+DHh), DZ1-DZ0, wall2, fx, (W.E+W.F+DHh)/2, (DZ0+DZ1)/2, root, 0.02);
    const g2 = group(fx, 0, 0); g2.rotation.y = PI/2;
    extrude([[-W.z1, W.E-0.01], [-W.z0, W.E-0.01], [-WZC, W.R]], 0.2, wall2, 0, g2, 0.02);
    B(0.26, 0.9, DZ0-W.z0+0.03, brown, fx, W.F+0.45, (W.z0+DZ0)/2, root, 0.02);
    B(0.26, 0.9, W.z1-DZ1+0.03, brown, fx, W.F+0.45, (W.z1+DZ1)/2, root, 0.02);
    B(0.1, 0.5, DZ1-DZ0, doorM, fx-0.15, W.F+DHh-0.28, (DZ0+DZ1)/2, root, 0.02);   // raised door
    for(const z of [DZ0-0.06, DZ1+0.06]) B(0.24, DHh+0.1, 0.1, brown, fx, W.F+DHh/2, z, root, 0.01);
    B(0.24, 0.12, DZ1-DZ0+0.2, brown, fx, W.F+DHh+0.06, (DZ0+DZ1)/2, root, 0.01);
    for(const z of [DZ0-0.35, DZ1+0.35]){ CY(0.11, 1.2, yellow, fx+0.35, G+0.6, z, root, 10); CY(0.12, 0.06, yellow, fx+0.35, G+1.22, z, root, 10); }
    // office window + man door on the yard face
    B(0.06, 1.2, 1.6, brown, fx+0.11, W.F+1.9, 8.2, root, 0.01);
    B(0.05, 1.0, 1.4, glass, fx+0.13, W.F+1.9, 8.2, root, 0.01);
    B(0.1, 2.1, 1.0, doorM, fx+0.12, W.F+1.05, 15.0, root, 0.02);
    B(0.06, 2.25, 1.2, brown, fx+0.1, W.F+1.12, 15.0, root, 0.01);
    B(0.9, 0.08, 1.5, brown, fx+0.5, W.F+2.45, 15.0, root, 0.02);
    for(const s of [-1,1]) beam([fx+0.1, W.F+2.85, 15.0+s*0.65], [fx+0.9, W.F+2.5, 15.0+s*0.65], 0.04, steel);
    B(0.06, 0.8, 2.4, white, fx+0.12, W.E-0.9, (DZ0+DZ1)/2, root, 0.01);   // sign blank over door
    B(0.04, 0.6, 2.2, team, fx+0.15, W.E-0.9, (DZ0+DZ1)/2, root, 0.01);
    // pallet racking just inside, facing the door
    const rx = W.x1-2.6;
    for(const z of [7.4, 10.0, 12.6, 15.2]){ for(const dx of [-0.5, 0.5]) B(0.08, 4.0, 0.08, orange, rx+dx, W.F+2.0, z, root, 0.01); }
    for(let lv=0; lv<3; lv++){
      const y = W.F+0.15+lv*1.35;
      for(const dx of [-0.5,0.5]) B(0.08, 0.12, 7.9, steelF, rx+dx, y, 11.3, root, 0.01);
      for(let bay=0; bay<3; bay++){
        const zc = 8.7+bay*2.6;
        B(1.0, 0.12, 2.3, wood, rx, y+0.1, zc, root, 0.01);
        const n = 2 + ((bay+lv)%2);
        for(let k=0;k<n;k++){ const h = 0.45+((k+bay+lv)%3)*0.15; B(0.85, h, 2.2/n-0.08, k%2? paint(0x8c7a55):paint(0xa48f63), rx, y+0.16+h/2, zc-1.1+(k+0.5)*2.2/n, root, 0.02); }
      }
    }
    // roof
    const run2 = WH+0.3, a2 = Math.atan((W.R-W.E)/WH), L2 = run2/Math.cos(a2), P2 = (W.R-W.E)/WH;
    for(const s of [1,-1]){
      const p = B(WL+0.6, 0.12, L2, roofM, WXC, W.R-(run2/2)*P2+0.08, WZC+s*run2/2, root, 0.02);
      p.rotation.x = s*a2;
      for(let x = -WL/2-0.1; x <= WL/2+0.1; x += 0.6) B(0.05, 0.05, L2-0.04, roofRib, x, 0.08, 0, p, 0.01);
      B(WL+0.6, 0.16, 0.18, brown, WXC, W.E-0.3*P2-0.02, WZC+s*(WH+0.25), root, 0.02);
      for(const x of [W.x0+0.25, W.x1-0.25]) B(0.12, W.E-W.F-0.2, 0.1, brown, x, (W.E+W.F)/2-0.1, WZC+s*(WH+0.1), root, 0.02);
    }
    B(WL+0.7, 0.14, 0.5, brown, WXC, W.R+0.14, WZC, root, 0.02);
    for(const x of [W.x0+2.5, W.x0+5, W.x0+7.5]){ CY(0.25, 0.3, alu, x, W.R+0.35, WZC, root, 10); CY(0.3, 0.12, alu, x, W.R+0.55, WZC, root, 10, 'y', 0.12); }
    // pallets of parts outside the door
    for(const [x,z] of [[-9.6, 8.0], [-9.6, 15.2]]){
      pallet(x, G, z);
      B(1.0, 0.7, 1.0, paint(0x9a8660), x, G+0.5, z, root, 0.03);
      B(0.5, 0.35, 0.5, paint(0x7f6e4e), x+0.2, G+1.02, z-0.15, root, 0.02);
    }
  }

  // =====================================================================
  // YARD: tank under repair + M88 recovery vehicle pulling its power pack
  // =====================================================================
  const AP = G+0.05;   // apron top
  tankM1(8.0, AP, 0);
  m88(-1.5, AP, 0);
  hemtt(14.6, G+0.02, 5.5);
  // Humvees awaiting repair in the hardstand stalls (nose out toward the drive lane)
  hmmwv(10.2, A, -12.2, -PI/2, tanV, {});
  hmmwv(13.2, A, -12.2, -PI/2, greenV, {});
  hmmwv(19.2, A, -12.2, -PI/2, tanV, {hood:true});
  // drip pans + traffic cone in the empty stall
  B(0.9, 0.05, 0.6, dark, 19.2, A+0.025, -10.4, root, 0.01);

  function trackRun(T, s, xs, n, rw, idl, spr, topY, m, skirtN, skirtX0, skirtX1, skirtY0, skirtY1){
    const zt = s*1.5;
    for(let i=0;i<n;i++){ const x = xs[0] + i*(xs[1]-xs[0])/(n-1); CY(rw, 0.56, rubber, x, rw+0.09, zt, T, 12, 'z'); CY(rw*0.72, 0.6, m, x, rw+0.09, zt, T, 10, 'z'); CY(rw*0.25, 0.64, steel, x, rw+0.09, zt, T, 8, 'z'); }
    CY(idl[2], 0.5, m, idl[0], idl[1], zt, T, 10, 'z'); CY(idl[2]*0.4, 0.58, steel, idl[0], idl[1], zt, T, 8, 'z');
    CY(spr[2], 0.5, dark, spr[0], spr[1], zt, T, 11, 'z'); CY(spr[2]*0.45, 0.58, steel, spr[0], spr[1], zt, T, 8, 'z');
    const x0 = xs[0]-0.45, x1 = xs[1]+0.45;
    B(x1-x0, 0.1, 0.64, track, (x0+x1)/2, 0.05, zt, T, 0.02);
    B(idl[0]-spr[0], 0.08, 0.64, track, (idl[0]+spr[0])/2, topY, zt, T, 0.02);
    beam([x1, 0.05, zt], [idl[0]+idl[2]*0.75, idl[1]-idl[2]*0.5, zt], 0.1, track, T, false, 6, 0.64);
    beam([idl[0]+idl[2]*0.75, idl[1]-idl[2]*0.5, zt], [idl[0]+idl[2]*0.4, topY, zt], 0.1, track, T, false, 6, 0.64);
    beam([x0, 0.05, zt], [spr[0]-spr[2]*0.75, spr[1]-spr[2]*0.5, zt], 0.1, track, T, false, 6, 0.64);
    beam([spr[0]-spr[2]*0.75, spr[1]-spr[2]*0.5, zt], [spr[0]-spr[2]*0.4, topY, zt], 0.1, track, T, false, 6, 0.64);
    for(let x = x0+0.1; x < x1; x += 0.3) B(0.08, 0.04, 0.66, steel, x, 0.11, zt, T, 0);   // track shoe cleats (visible run)
    const sw = (skirtX1-skirtX0)/skirtN;
    for(let i=0;i<skirtN;i++){
      const x = skirtX0 + sw*(i+0.5);
      B(sw-0.03, skirtY1-skirtY0, 0.07, m, x, (skirtY0+skirtY1)/2, s*1.87, T, 0.02);
      B(sw-0.16, 0.15, 0.02, team, x, skirtY1-0.22, s*1.91, T, 0);
      for(const dx of [-1,1]) CY(0.025, 0.03, steel, x+dx*(sw/2-0.1), skirtY1-0.07, s*1.91, T, 6, 'z');
    }
  }

  function tankM1(px, py, pz){
    const T = group(px, py, pz), m = tanV;
    for(const s of [-1,1]) trackRun(T, s, [-2.64, 2.64], 7, 0.32, [3.35, 0.56, 0.3], [-3.42, 0.64, 0.34], 0.98, m, 7, -3.6, 3.3, 0.56, 1.18);
    B(7.3, 0.7, 2.5, m, 0, 0.82, 0, T, 0.04);
    extrude([[-3.95,1.0],[3.05,1.0],[3.95,1.3],[3.95,1.42],[2.4,1.72],[-3.8,1.72],[-3.95,1.55]], 3.66, m, 0, T, 0.04);
    // front: lights, tow hooks, fenders, driver hatch
    for(const s of [-1,1]){
      B(0.18, 0.16, 0.3, dark, 3.9, 1.48, s*1.45, T, 0.02); B(0.04, 0.1, 0.22, lamp, 4.0, 1.48, s*1.45, T, 0.01);
      beam([3.85, 1.4, s*1.25], [4.05, 1.62, s*1.3], 0.03, steel, T); beam([3.85, 1.4, s*1.65], [4.05, 1.62, s*1.6], 0.03, steel, T);
      add(new THREE.TorusGeometry(0.09, 0.03, 5, 8), steel, 3.99, 1.15, s*0.7, T).rotation.y = PI/2;
      B(0.5, 0.05, 0.66, m, 3.65, 1.05, s*1.5, T, 0.01);
    }
    B(0.75, 0.07, 0.75, m, 2.0, 1.75, 0, T, 0.02);
    for(const dz of [-0.25, 0, 0.25]) B(0.08, 0.1, 0.16, glass, 2.4, 1.78, dz, T, 0.01);
    // rear deck: grille doors open, engine bay empty
    B(2.1, 0.03, 2.5, dark, -2.65, 1.735, 0, T, 0);
    for(const s of [-1,1]){
      const th = s>0 ? -1.22 : -(PI-1.22);
      const d = new THREE.Vector3(0, Math.sin(-th), Math.cos(th));   // panel direction from hinge
      const hz = s*1.2, len = 1.0;
      const pnl = B(2.0, 0.06, len, m, -2.65, 1.75+d.y*len/2, hz+d.z*len/2, T, 0.02); pnl.rotation.x = th;
      for(let k=0;k<6;k++) B(0.08, 0.03, len-0.1, dark, -0.8+k*0.32, 0.04, 0, pnl, 0);
      for(const dx of [-0.7, 0.7]) B(0.2, 0.1, 0.12, steel, -2.65+dx, 1.76, hz, T, 0.01);   // hinges
    }
    for(const dx of [-0.6, 0.6]) beam([-2.65+dx, 1.73, -0.9], [-2.65+dx, 1.3, -0.9], 0.04, steel, T);
    B(0.06, 0.45, 2.6, dark, -3.98, 1.28, 0, T, 0.01);
    for(let k=0;k<5;k++) B(0.04, 0.04, 2.5, steel, -4.02, 1.1+k*0.09, 0, T, 0);
    for(const s of [-1,1]){ B(0.06, 0.12, 0.2, red, -3.98, 1.6, s*1.5, T, 0.01); B(0.25, 0.15, 0.4, m, -3.9, 1.68, s*1.5, T, 0.02); }
    B(0.2, 0.2, 0.3, dark, -4.05, 0.9, 0, T, 0.02);
    // turret, traversed over the right side to clear the engine deck
    const Tu = group(0.3, 1.72, 0, T); Tu.rotation.y = -PI/2;
    CY(1.15, 0.08, dark, -0.3, 0.02, 0, Tu, 16);
    frustum([[2.3,-0.55],[2.3,0.55],[1.2,1.75],[-2.55,1.75],[-2.85,1.4],[-2.85,-1.4],[-2.55,-1.75],[1.2,-1.75]],
            [[2.0,-0.5],[2.0,0.5],[1.0,1.6],[-2.45,1.62],[-2.75,1.3],[-2.75,-1.3],[-2.45,-1.62],[1.0,-1.6]], 0.02, 0.74, m, Tu);
    B(0.55, 0.48, 0.95, m, 2.35, 0.38, 0, Tu, 0.04);
    CY(0.085, 5.2, steel, 5.1, 0.38, 0, Tu, 10, 'x');
    for(const [x,l] of [[3.2,1.0],[4.4,1.0],[5.6,1.0]]) CY(0.105, l, m, x, 0.38, 0, Tu, 10, 'x');
    CY(0.1, 0.22, dark, 7.6, 0.38, 0, Tu, 10, 'x');
    B(0.14, 0.08, 0.1, dark, 7.4, 0.5, 0, Tu, 0.01);
    CY(0.08, 0.25, dark, 2.7, 0.6, 0.28, Tu, 8, 'x');   // coax
    for(const s of [-1,1]){
      const st = B(3.2, 0.16, 0.03, team, -0.7, 0.4, s*1.69, Tu, 0); st.rotation.x = -s*0.19;
      const g = group(0.6, 0.45, s*1.62, Tu);
      B(0.35, 0.25, 0.25, m, 0, 0, s*0.12, g, 0.03);
      for(let k=0;k<6;k++){ const t = CY(0.045, 0.28, dark, 0.06+(k%3)*0.08-0.08, 0.1+Math.floor(k/3)*0.1, s*0.32, g, 6); t.rotation.x = s*0.9; }
      CY(0.05, 0.12, dark, -2.4, 0.8, s*1.1, Tu, 6);
      CY(0.008, 2.2, dark, -2.4, 1.9, s*1.1, Tu, 4);
    }
    // commander cupola + remote weapon station
    CY(0.45, 0.16, m, -0.6, 0.82, 0.75, Tu, 12);
    B(0.55, 0.35, 0.4, m, -0.55, 1.05, 0.75, Tu, 0.03);
    B(0.25, 0.25, 0.25, dark, -0.4, 1.36, 0.95, Tu, 0.02);
    CY(0.03, 1.0, dark, 0.15, 1.08, 0.75, Tu, 6, 'x');
    // loader hatch + M240 with shield
    CY(0.4, 0.1, m, -0.6, 0.79, -0.75, Tu, 12);
    B(0.06, 0.4, 0.7, m, -0.15, 1.0, -0.75, Tu, 0.02);
    beam([-0.6, 0.82, -0.75], [-0.3, 1.05, -0.75], 0.04, dark, Tu);
    CY(0.025, 0.8, dark, 0.05, 1.05, -0.75, Tu, 6, 'x');
    // gunner's sight box + CITV
    B(0.6, 0.38, 0.5, m, 1.1, 0.9, 0.95, Tu, 0.03); B(0.05, 0.25, 0.4, glass, 1.41, 0.92, 0.95, Tu, 0.01);
    CY(0.22, 0.35, m, 0.6, 0.9, -1.05, Tu, 10); B(0.3, 0.25, 0.3, dark, 0.65, 1.18, -1.05, Tu, 0.02);
    // bustle rack with stowage
    B(1.0, 0.05, 3.0, steel, -3.3, 0.24, 0, Tu, 0.01);
    for(const z of [-1.45, -0.5, 0.5, 1.45]){ beam([-2.85, 0.24, z], [-3.8, 0.24, z], 0.04, steel, Tu); beam([-3.8, 0.24, z], [-3.8, 0.8, z], 0.04, steel, Tu); }
    beam([-3.8, 0.8, -1.45], [-3.8, 0.8, 1.45], 0.04, steel, Tu, true);
    beam([-3.8, 0.55, -1.45], [-3.8, 0.55, 1.45], 0.03, steel, Tu, true);
    for(const [z,w,h,mm] of [[-1.0,0.8,0.45,mats.canvas],[-0.1,0.7,0.35,mats.olive],[0.8,0.9,0.5,mats.canvas]]) B(0.8, h, w, mm, -3.35, 0.27+h/2, z, Tu, 0.05);
    CY(0.03, 0.5, dark, -2.6, 0.99, 0, Tu, 6);
    B(0.12, 0.08, 0.3, dark, -2.6, 1.26, 0, Tu, 0.01);
    return T;
  }

  function m88(px, py, pz){
    const T = group(px, py, pz), m = tanV;
    for(const s of [-1,1]) trackRun(T, s, [-2.9, 2.9], 6, 0.34, [3.6, 0.62, 0.32], [-3.62, 0.72, 0.36], 1.02, m, 5, -3.95, 3.5, 0.6, 1.22);
    B(7.8, 0.8, 2.5, m, 0, 0.85, 0, T, 0.04);
    extrude([[-4.3,1.0],[3.7,1.0],[4.3,1.5],[4.3,1.75],[3.3,2.55],[-0.3,2.55],[-0.5,2.15],[-4.3,2.15]], 3.6, m, 0, T, 0.04);
    for(const s of [-1,1]){
      B(3.2, 0.2, 0.03, team, 1.5, 2.25, s*1.815, T, 0);
      // vision blocks on the superstructure
      for(const x of [0.8, 1.6, 2.4]) B(0.22, 0.12, 0.04, glass, x, 2.4, s*1.81, T, 0.01);
      // headlight cluster + guard
      B(0.2, 0.16, 0.3, dark, 4.25, 1.85, s*1.4, T, 0.02); B(0.04, 0.1, 0.22, lamp, 4.36, 1.85, s*1.4, T, 0.01);
      beam([4.2, 1.75, s*1.2], [4.42, 2.0, s*1.25], 0.03, steel, T);
      add(new THREE.TorusGeometry(0.1, 0.035, 5, 8), steel, 4.33, 1.3, s*1.0, T).rotation.y = PI/2;
      // spade arms and rams
      beam([3.9, 1.2, s*1.25], [4.55, 0.85, s*1.25], 0.24, m, T);
      beam([3.95, 1.55, s*0.6], [4.5, 0.9, s*0.6], 0.09, steel, T, true, 8);
      // boom foot brackets and legs
      B(0.45, 0.4, 0.3, m, 3.85, 2.05, s*1.5, T, 0.03);
      CY(0.1, 0.45, steel, 3.85, 2.12, s*1.5, T, 8, 'z');
      beam([3.85, 2.12, s*1.5], [6.7, 6.13, s*0.45], 0.26, m, T);
      beam([5.2, 4.1, s*0.98], [4.5, 2.05, s*1.0], 0.07, steel, T, true, 8);   // boom ram
      // boom support cables to the hoist fairleads
      beam([6.7, 6.13, s*0.45], [0.2, 2.65, s*1.1], 0.02, steel, T, true, 4);
      B(0.4, 0.2, 0.35, dark, 0.2, 2.62, s*1.1, T, 0.02);
      // rear deck stowage
      B(1.3, 0.45, 0.6, m, -2.6, 2.38, s*1.45, T, 0.03);
      B(0.9, 0.25, 0.55, mats.canvas, -1.3, 2.28, s*1.45, T, 0.05);
      // exhaust grille on the side, tail lights
      B(1.0, 0.35, 0.03, dark, -2.2, 1.75, s*1.81, T, 0.01);
      B(0.06, 0.12, 0.2, red, -4.32, 1.85, s*1.5, T, 0.01);
      CY(0.05, 0.1, dark, -3.9, 2.2, s*1.5, T, 6); CY(0.008, 2.4, dark, -3.9, 3.4, s*1.5, T, 4);
    }
    // lowered spade blade
    B(0.3, 1.1, 3.6, m, 4.6, 0.56, 0, T, 0.04);
    B(0.36, 0.1, 3.62, steel, 4.62, 0.05, 0, T, 0.01);
    for(const z of [-1.2, -0.4, 0.4, 1.2]) B(0.08, 0.9, 0.05, m, 4.42, 0.6, z, T, 0.01);
    // boom head
    CY(0.13, 1.25, m, 6.7, 6.13, 0, T, 10, 'z');
    for(const s of [-1,1]) CY(0.22, 0.08, dark, 6.7, 5.95, s*0.2, T, 12, 'z');
    for(const s of [-1,1]) CY(0.022, 1.6, steel, 6.7, 4.95, s*0.2, T, 4);
    B(0.32, 0.5, 0.5, crane, 6.7, 3.98, 0, T, 0.03);
    const hk = add(new THREE.TorusGeometry(0.13, 0.04, 5, 10, PI*1.4), steel, 6.7, 3.62, 0, T); hk.rotation.z = PI*0.8;
    // power pack hanging from the boom on four slings
    const PB = 2.55 - py;
    B(1.5, 0.95, 1.5, engineM, 6.7, PB+0.475, -0.35, T, 0.05);
    B(1.1, 0.8, 0.95, engineM, 6.7, PB+0.42, 0.85, T, 0.05);
    B(1.3, 0.2, 1.3, dark, 6.7, PB+1.02, -0.35, T, 0.03);
    for(const dz of [-0.7, 0.0]) CY(0.28, 0.12, steel, 6.7, PB+1.15, dz, T, 12);
    CY(0.16, 0.9, alu, 6.0, PB+0.55, -0.35, T, 10, 'z');
    B(0.4, 0.5, 0.4, alu, 7.5, PB+0.55, 0.0, T, 0.03);
    CY(0.25, 0.2, steel, 6.7, PB+0.42, 1.38, T, 10, 'z');
    for(const dx of [-0.6, 0.6]) for(const z of [-1.0, 1.2]){ beam([6.7, 3.55, 0], [6.7+dx, PB+1.0, z], 0.014, steel, T, true, 4); B(0.1, 0.12, 0.1, steel, 6.7+dx, PB+0.97, z, T, 0.01); }
    B(0.12, 0.1, 2.0, crane, 6.7, PB+1.55, 0.1, T, 0.02);   // spreader
    // commander cupola with M2
    CY(0.45, 0.3, m, 1.2, 2.7, -0.9, T, 12);
    CY(0.4, 0.06, m, 1.0, 2.88, -0.9, T, 12);
    B(0.5, 0.18, 0.16, dark, 1.6, 2.95, -0.9, T, 0.02);
    CY(0.03, 1.0, dark, 2.3, 2.95, -0.9, T, 6, 'x');
    B(0.7, 0.06, 0.7, m, 1.0, 2.58, 0.8, T, 0.02);   // driver hatch
    // rear deck grilles
    for(let k=0;k<4;k++) B(0.5, 0.03, 2.4, dark, -3.8+k*0.6, 2.16, 0, T, 0);
    B(0.25, 0.25, 0.35, dark, -4.4, 0.95, 0, T, 0.02);
    return T;
  }

  function hemtt(px, py, pz){
    const T = group(px, py, pz), m = tanV;
    for(const x of [4.05, 2.55, -2.0, -3.5]){
      for(const s of [-1,1]){ tyre(0.6, 0.45, x, 0.6, s*0.97, T, 'z', 14); CY(0.14, 0.1, dark, x, 0.6, s*1.22, T, 8, 'z'); }
      CY(0.12, 1.6, dark, x, 0.6, 0, T, 6, 'z');
    }
    B(9.8, 0.35, 1.1, dark, 0, 0.88, 0, T, 0.03);
    // cab
    B(2.1, 1.7, 2.44, m, 3.95, 2.05, 0, T, 0.05);
    for(const s of [-1,1]){
      B(0.05, 0.75, 1.0, glass, 5.0, 2.45, s*0.56, T, 0.01);
      B(0.9, 0.6, 0.04, glass, 4.2, 2.45, s*1.22, T, 0.01);
      B(0.06, 1.3, 0.04, dark, 3.55, 1.9, s*1.225, T, 0);
      B(0.4, 0.4, 0.03, team, 4.2, 1.75, s*1.225, T, 0);
      beam([4.95, 2.2, s*1.2], [5.1, 2.4, s*1.55], 0.04, dark, T);
      B(0.05, 0.42, 0.25, dark, 5.1, 2.6, s*1.58, T, 0.01);
      B(0.35, 0.06, 0.4, dark, 3.95, 1.05, s*1.05, T, 0.01);   // steps
      B(0.35, 0.06, 0.4, dark, 3.95, 0.72, s*1.05, T, 0.01);
      B(1.9, 0.08, 0.55, m, 3.3, 1.28, s*0.97, T, 0.02);       // front fenders
      B(0.06, 0.18, 0.3, lamp, 5.13, 1.15, s*0.85, T, 0.01);
      B(0.15, 0.15, 0.15, orange, 4.6, 2.98, s*0.9, T, 0.02);  // beacons
    }
    B(0.06, 0.6, 1.5, dark, 5.02, 1.55, 0, T, 0.01);
    for(let k=0;k<5;k++) B(0.04, 0.04, 1.4, steel, 5.06, 1.32+k*0.12, 0, T, 0);
    B(0.3, 0.3, 2.44, m, 5.1, 0.95, 0, T, 0.03);
    CY(0.12, 1.5, dark, 3.0, 2.9, 1.1, T, 8);    // snorkel
    CY(0.08, 1.3, steel, 3.0, 3.0, -1.1, T, 8);  // exhaust stack
    // engine housing + bed
    B(1.0, 1.35, 2.3, m, 2.4, 1.75, 0, T, 0.04);
    for(let k=0;k<5;k++) B(0.6, 0.04, 0.03, dark, 2.4, 1.5+k*0.15, 1.16, T, 0);
    B(6.9, 0.25, 2.44, m, -1.55, 1.2, 0, T, 0.03);
    for(const s of [-1,1]){
      B(2.8, 0.6, 0.35, m, 0.25, 0.82, s*1.0, T, 0.03);           // toolboxes
      for(const dx of [-0.7, 0.7]) B(0.12, 0.05, 0.03, steel, 0.25+dx, 1.0, s*1.18, T, 0);
      B(1.6, 0.08, 0.55, m, -2.75, 1.28, s*0.97, T, 0.02);        // rear fenders
      B(0.3, 0.5, 0.3, m, -4.3, 1.6, s*1.0, T, 0.03);             // stowed outrigger
      B(0.05, 0.12, 0.25, red, -5.03, 1.1, s*1.0, T, 0.01);
    }
    // crane: turret, boom laid back on its rest, ram
    CY(0.65, 0.4, m, 0.9, 1.52, 0, T, 14);
    B(0.9, 1.0, 0.9, m, 0.9, 2.2, 0, T, 0.05);
    const bm = beam([1.2, 2.5, 0], [-4.6, 2.35, 0], 0.5, m, T, false, 6, 0.55);
    B(0.4, 0.75, 0.4, steel, -4.3, 1.7, 0, T, 0.03);   // boom rest
    beam([0.6, 1.9, 0.32], [-1.2, 2.3, 0.32], 0.09, steel, T, true, 8);
    CY(0.25, 0.5, dark, -4.65, 2.35, 0, T, 10, 'z');   // sheave
    CY(0.02, 0.6, steel, -4.9, 2.0, 0, T, 4);
    const hk = add(new THREE.TorusGeometry(0.1, 0.03, 5, 10, PI*1.4), steel, -4.9, 1.66, 0, T); hk.rotation.z = PI*0.8;
    CY(0.28, 1.4, dark, -4.6, 1.62, 0, T, 12, 'z');    // recovery winch
    // underlift folded at the rear
    for(const s of [-1,1]) B(0.2, 1.0, 0.2, m, -5.05, 1.05, s*0.45, T, 0.02);
    B(0.25, 0.22, 1.5, m, -5.05, 0.6, 0, T, 0.02);
    for(const s of [-1,1]) B(0.6, 0.12, 0.15, dark, -5.3, 0.55, s*0.6, T, 0.02);
    return T;
  }

  // =====================================================================
  // WASH RACK
  // =====================================================================
  {
    const x0 = -7.5, x1 = 3.0, z0 = 7.0, z1 = 16.2, cx = (x0+x1)/2, cz = (z0+z1)/2;
    B(x1-x0, 0.1, z1-z0, conc2, cx, G+0.05, cz, root, 0.01);
    const T0 = G+0.1;
    B(x1-x0, 0.3, 0.25, concrete, cx, T0+0.15, z1-0.125, root, 0.03);
    for(const x of [x0+0.125, x1-0.125]) B(0.25, 0.3, z1-z0-0.25, concrete, x, T0+0.15, cz-0.125, root, 0.03);
    B(x1-x0-0.5, 0.06, 0.8, conc2, cx, T0-0.02, z0+0.1, root, 0.02);   // entry ramp lip
    // trench drain with grates
    B(x1-x0-0.6, 0.02, 0.6, dark, cx, T0+0.005, cz, root, 0);
    for(let i=0;i<9;i++){
      const gx = x0+0.75+i*1.1;
      B(1.0, 0.02, 0.5, steel, gx, T0+0.02, cz, root, 0);
      for(let k=0;k<4;k++) B(0.03, 0.025, 0.46, dark, gx-0.36+k*0.24, T0+0.03, cz, root, 0);
    }
    for(const z of [cz-2.6, cz+2.6]) B(x1-x0-1.0, 0.012, 0.08, groove, cx, T0+0.006, z, root, 0);   // slope lines
    // wet patches
    for(const [x,z,w,d] of [[-4.2,9.0,1.8,1.2],[0.6,13.8,2.2,1.4],[-1.5,11.0,3.0,1.0]]) B(w, 0.008, d, water, x, T0+0.004, z, root, 0);
    // pressure-wash stands with booms and hoses
    for(const [x,z,s] of [[-5.6,8.2,1],[0.9,8.2,1],[-5.6,15.6,-1],[0.9,15.6,-1]]){
      B(0.6, 0.12, 0.6, concrete, x, T0+0.06, z, root, 0.02);
      CY(0.08, 2.6, steelF, x, T0+1.42, z, root, 8);
      B(0.4, 0.5, 0.25, paint(0x2f5f8a), x, T0+1.3, z+s*0.15, root, 0.03);       // control box
      CY(0.22, 0.18, yellow, x+0.25, T0+0.95, z, root, 12, 'x');                // hose reel
      beam([x, T0+2.6, z], [x+1.4, T0+2.9, z+s*1.4], 0.05, steelF);
      CY(0.012, 1.6, rubber, x+1.4, T0+2.1, z+s*1.4, root, 4);
      CY(0.02, 0.5, dark, x+1.4, T0+1.35, z+s*1.4, root, 6, 'x');
      B(0.08, 0.08, 0.08, dark, x+1.4, T0+2.92, z+s*1.4, root, 0.01);
    }
    // oil/water separator lid + pump house beside the pad
    CY(0.5, 0.08, steel, 4.0, G+0.04, 7.6, root, 12);
    B(1.4, 1.6, 1.2, wallM, 3.9, G+0.8, 15.4, root, 0.04);
    B(1.6, 0.1, 1.4, brown, 3.9, G+1.65, 15.4, root, 0.02);
    B(0.04, 1.1, 0.7, doorM, 3.18, G+0.6, 15.4, root, 0.01);
    beam([3.2, G+1.2, 14.9], [2.9, G+1.2, 14.9], 0.05, steel, root, true);
    hmmwv(-1.8, T0, 11.6, -PI/2+0.08, tanV, {});
  }

  // =====================================================================
  // WELDING SHELTER (open-sided, shed roof)
  // =====================================================================
  {
    const x0 = 4.8, x1 = 10.4, z0 = 10.4, z1 = 16.1, cx = (x0+x1)/2, cz = (z0+z1)/2;
    B(x1-x0+0.4, 0.06, z1-z0+0.4, concrete, cx, G+0.03, cz, root, 0.01);
    const F2 = G+0.06, hF = 3.3, hB = 2.8;
    for(const x of [x0, cx, x1]) for(const [z,h] of [[z0,hF],[z1,hB]]){ B(0.15, h, 0.15, steelF, x, F2+h/2, z, root, 0.02); B(0.3, 0.02, 0.3, steel, x, F2+0.01, z, root, 0); }
    for(const z of [z0, z1]) B(x1-x0+0.15, 0.2, 0.12, steelF, cx, F2+(z===z0?hF:hB)-0.1, z, root, 0.02);
    const ra = Math.atan((hF-hB)/(z1-z0)), rl = (z1-z0+0.6)/Math.cos(ra);
    const rf = B(x1-x0+0.6, 0.08, rl, paint(0x8c9294), cx, F2+(hF+hB)/2+0.06, cz, root, 0.02); rf.rotation.x = ra;
    for(let x = -2.9; x <= 2.9; x += 0.45) B(0.04, 0.05, rl-0.05, M(0x7a8082), x, 0.06, 0, rf, 0.005);
    for(const x of [x0+0.2, x1-0.2]) B(0.25, 0.04, rl+0.02, team, x-cx, 0.07, 0, rf, 0);   // team edge bands
    B(x1-x0, 2.2, 0.06, paint(0x9aa0a2), cx, F2+1.1, z1-0.05, root, 0.01);  // back sheet
    for(let x = x0+0.3; x < x1; x += 0.6) B(0.05, 2.15, 0.04, M(0x868c8e), x, F2+1.1, z1-0.1, root, 0.005);
    // welding curtain partition
    beam([cx, F2+2.4, z0], [cx, F2+2.4, z1], 0.03, steel, root, true);
    B(0.03, 2.0, 2.6, orange, cx, F2+1.35, z1-1.6, root, 0.005);
    // welder on cart, gas cylinders, bench, vise, grinder
    B(0.6, 0.6, 0.9, paint(0x2f5f8a), x0+1.2, F2+0.55, cz+0.6, root, 0.04);
    B(0.65, 0.05, 1.0, dark, x0+1.2, F2+0.23, cz+0.6, root, 0.01);
    for(const s of [-1,1]) CY(0.12, 0.08, rubber, x0+1.2+s*0.25, F2+0.12, cz+1.0, root, 10, 'x');
    for(const [k,c] of [[0,0x2c5e3a],[1,0x9a2e1c],[2,0x2c5e3a]]){ CY(0.12, 1.45, M(c,{roughness:0.5}), x0+0.5+k*0.32, F2+0.73, z1-0.45, root, 10); CY(0.06, 0.12, steel, x0+0.5+k*0.32, F2+1.52, z1-0.45, root, 8); }
    beam([x0+0.3, F2+1.1, z1-0.3], [x0+1.3, F2+1.1, z1-0.3], 0.015, steel, root, true, 4);  // chain
    B(2.0, 0.08, 0.8, steelF, x1-1.4, F2+0.9, z1-0.7, root, 0.02);
    for(const dx of [-0.9, 0.9]) for(const dz of [-0.3, 0.3]) B(0.06, 0.86, 0.06, steelF, x1-1.4+dx, F2+0.45, z1-0.7+dz, root, 0.01);
    B(0.25, 0.2, 0.2, steel, x1-0.7, F2+1.04, z1-0.5, root, 0.02);
    CY(0.06, 0.95, dark, x1-0.4, F2+0.47, z0+1.0, root, 8);
    B(0.3, 0.2, 0.25, paint(0x2f5f8a), x1-0.4, F2+1.04, z0+1.0, root, 0.02);
    for(const s of [-1,1]) CY(0.1, 0.03, steel, x1-0.4+s*0.2, F2+1.04, z0+1.0, root, 10, 'x');
    // steel stock rack
    for(const dx of [0, 1.2]) B(0.08, 1.4, 0.5, steelF, x0+2.4+dx, F2+0.7, z0+0.5, root, 0.01);
    for(let k=0;k<3;k++) B(1.8, 0.06, 0.12, steel, x0+3.0, F2+0.5+k*0.4, z0+0.5, root, 0.01);
  }

  // =====================================================================
  // POL POINT: fuel tank in a spill berm, dispenser, drum racks
  // =====================================================================
  {
    const x0 = 12.6, x1 = 18.6, z0 = 10.6, z1 = 16.2, cx = (x0+x1)/2, cz = (z0+z1)/2;
    B(x1-x0, 0.1, z1-z0, conc2, cx, G+0.05, cz, root, 0.01);
    const T0 = G+0.1, bh = 0.7;
    for(const z of [z0+0.1, z1-0.1]) B(x1-x0, bh, 0.2, concrete, cx, T0+bh/2, z, root, 0.03);
    for(const x of [x0+0.1, x1-0.1]) B(0.2, bh, z1-z0-0.4, concrete, x, T0+bh/2, cz, root, 0.03);
    // horizontal tank on saddles
    const tz = cz+0.1, ty = T0+1.55;
    for(const x of [cx-1.5, cx+1.5]) B(0.4, 0.5, 2.0, concrete, x, T0+0.25, tz, root, 0.03);
    CY(1.25, 4.6, tankW, cx, ty, tz, root, 18, 'x');
    for(const s of [-1,1]) CY(1.2, 0.1, tankW, cx+s*2.34, ty, tz, root, 18, 'x', 1.0);
    for(const x of [cx-1.5, cx+1.5]) B(0.25, 0.25, 2.6, steelF, x, T0+0.6, tz, root, 0.02);
    // team band around the tank
    CY(1.27, 0.35, team, cx-0.8, ty, tz, root, 18, 'x');
    CY(1.27, 0.35, team, cx+0.8, ty, tz, root, 18, 'x');
    // fittings on top
    CY(0.3, 0.15, steel, cx, ty+1.28, tz, root, 12);
    for(const dx of [-1.6, 1.4]){ CY(0.05, 0.8, steel, cx+dx, ty+1.6, tz, root, 6); CY(0.1, 0.12, dark, cx+dx, ty+2.02, tz, root, 8); }
    B(0.15, 0.3, 0.15, dark, cx+0.6, ty+1.38, tz, root, 0.02);
    // catwalk + ladder
    B(1.2, 0.06, 0.8, steel, cx-0.4, ty+1.24, tz-1.2, root, 0.01);
    for(const s of [-1,1]) beam([cx-0.4+s*0.6, ty+1.24, tz-1.6], [cx-0.4+s*0.6, ty+2.2, tz-1.6], 0.025, yellow, root, true, 6);
    beam([cx-1.0, ty+2.2, tz-1.6], [cx+0.2, ty+2.2, tz-1.6], 0.025, yellow, root, true, 6);
    for(const s of [-1,1]) beam([cx-0.4+s*0.25, T0+0.7, tz-2.15], [cx-0.4+s*0.25, ty+1.24, tz-1.6], 0.03, yellow, root, false);
    for(let k=1;k<6;k++){ const t = k/6; B(0.5, 0.03, 0.03, yellow, cx-0.4, T0+0.7+t*(ty+0.54-T0), tz-2.15+t*0.55, root, 0); }
    // pipe from tank over the berm to the dispenser
    beam([cx+2.3, ty-0.6, tz], [cx+2.3, ty-0.6, z0+0.5], 0.06, steel, root, true, 8);
    beam([cx+2.3, ty-0.6, z0+0.5], [x1+0.4, ty-0.6, z0+0.5], 0.06, steel, root, true, 8);
    beam([x1+0.4, ty-0.6, z0+0.5], [x1+0.4, G+0.9, z0+0.5], 0.06, steel, root, true, 8);
    B(0.2, 0.2, 0.2, red, cx+2.3, ty-0.6, z0+1.2, root, 0.02);   // valve
    // dispenser island
    B(1.6, 0.15, 1.0, concrete, x1+1.2, G+0.075, z0+0.4, root, 0.03);
    B(0.6, 1.5, 0.5, paint(0xd9d6cc), x1+1.2, G+0.9, z0+0.4, root, 0.04);
    B(0.62, 0.3, 0.52, team, x1+1.2, G+1.5, z0+0.4, root, 0.02);
    B(0.04, 0.3, 0.3, dark, x1+0.88, G+1.1, z0+0.4, root, 0.01);
    beam([x1+0.88, G+0.9, z0+0.2], [x1+0.7, G+0.3, z0+0.0], 0.02, rubber, root, true, 4);
    for(const dz of [-0.6, 1.4]){ CY(0.11, 1.1, yellow, x1+0.4, G+0.55, z0+0.4+dz, root, 10); CY(0.11, 1.1, yellow, x1+2.0, G+0.55, z0+0.4+dz, root, 10); }
    // drum rack (drums lying in two tiers)
    const rx = 20.2, rz0 = 12.6;
    for(const dz of [0, 1.1, 2.2, 3.3]){ B(0.08, 1.9, 0.08, steelF, rx-0.45, G+0.95, rz0+dz, root, 0.01); B(0.08, 1.9, 0.08, steelF, rx+0.45, G+0.95, rz0+dz, root, 0.01); }
    for(const y of [0.25, 1.15]) for(const dx of [-0.45, 0.45]) B(0.08, 0.08, 3.4, steelF, rx+dx, G+y, rz0+1.65, root, 0.01);
    for(let t=0;t<2;t++) for(let k=0;k<3;k++){
      const dm = CY(0.29, 0.88, k===1? paint(0x2f5f8a) : paint(0x4a5a2e), rx, G+0.58+t*0.9, rz0+0.55+k*1.1, root, 12, 'x');
      CY(0.3, 0.04, dark, rx-0.3, G+0.58+t*0.9, rz0+0.55+k*1.1, root, 12, 'x');
      CY(0.3, 0.04, dark, rx+0.3, G+0.58+t*0.9, rz0+0.55+k*1.1, root, 12, 'x');
    }
    // spill pallet with standing drums
    B(1.3, 0.3, 1.3, yellow, 20.3, G+0.15, 10.8, root, 0.03);
    for(const [dx,dz] of [[-0.3,-0.3],[0.3,-0.3],[-0.3,0.3],[0.3,0.3]]){ CY(0.28, 0.88, paint(0x4a5a2e), 20.3+dx, G+0.74, 10.8+dz, root, 12); CY(0.29, 0.03, dark, 20.3+dx, G+1.0, 10.8+dz, root, 12); }
    // sign + extinguisher
    for(const dz of [-0.6, 0.6]) CY(0.04, 2.0, steel, x0-0.4, G+1.0, cz+dz, root, 6);
    B(0.05, 0.8, 1.4, white, x0-0.42, G+1.6, cz, root, 0.01);
    B(0.06, 0.18, 1.3, red, x0-0.44, G+1.85, cz, root, 0);
    CY(0.03, 1.1, red, x0-0.4, G+0.55, z0+0.3, root, 6);
    CY(0.09, 0.45, red, x0-0.4, G+0.78, z0+0.42, root, 10);
    B(0.04, 0.3, 0.3, white, x0-0.43, G+1.3, z0+0.3, root, 0.01);
  }

  // =====================================================================
  // OPEN STORAGE: conex, tyre stacks, engine pallets, forklift
  // =====================================================================
  {
    // 20 ft shipping container
    const cx = -18.2, cz = -2.3, L = 6.06, Wd = 2.44, H = 2.59, y0 = G;
    const cm = paint(0x6a6f4a);
    B(L, H, Wd, cm, cx, y0+H/2, cz, root, 0.04);
    for(let x = cx-L/2+0.25; x < cx+L/2-0.2; x += 0.32) for(const s of [-1,1]) B(0.12, H-0.3, 0.04, cm, x, y0+H/2, cz+s*(Wd/2+0.01), root, 0.005);
    for(const s of [-1,1]) for(const y of [0.08, H-0.08]) B(L, 0.12, 0.08, cm, cx, y0+y, cz+s*(Wd/2+0.02), root, 0.01);
    B(0.05, H-0.2, Wd-0.15, cm, cx+L/2+0.02, y0+H/2, cz, root, 0.01);
    for(const dz of [-0.75, -0.35, 0.35, 0.75]) CY(0.025, H-0.2, steel, cx+L/2+0.08, y0+H/2, cz+dz, root, 6);
    for(const dz of [-0.6, 0.6]) B(0.06, 0.12, 0.2, dark, cx+L/2+0.08, y0+1.1, cz+dz, root, 0.01);
    for(const sx of [-1,1]) for(const sz of [-1,1]) B(0.18, 0.12, 0.18, dark, cx+sx*(L/2-0.09), y0+H-0.06, cz+sz*(Wd/2-0.09), root, 0.01);
    B(1.4, 0.04, 0.8, team, cx, y0+H+0.02, cz, root, 0.01);
    // tyre stacks
    const tg = new THREE.TorusGeometry(0.42, 0.2, 6, 14);
    for(const [x,z,n] of [[-14.0, 1.6, 4], [-12.6, 1.6, 5], [-14.0, 3.0, 3], [-12.6, 3.0, 4], [-11.2, 1.6, 2]]){
      for(let k=0;k<n;k++){ const t = add(tg, rubber, x, G+0.2+k*0.4, z); t.rotation.x = PI/2; }
      CY(0.24, 0.4*n, dark, x, G+0.2*n, z, root, 8);
    }
    for(const [x,z,a] of [[-15.2, 2.2, 0.25], [-15.2, 3.2, 0.2]]){ const t = add(tg, rubber, x, G+0.62, z); t.rotation.y = PI/2; t.rotation.x = a; }
    // engines and transmissions on pallets
    for(const [x,z,big] of [[-10.0, 4.6, 1], [-11.6, 4.6, 0], [-13.2, 4.6, 1]]){
      pallet(x, G, z);
      const y = G+0.13;
      if(big){
        B(1.0, 0.6, 0.7, engineM, x, y+0.3, z, root, 0.04);
        for(const s of [-1,1]) B(0.9, 0.22, 0.25, engineM, x, y+0.68, z+s*0.2, root, 0.03);
        CY(0.18, 0.12, steel, x+0.55, y+0.35, z, root, 10, 'x');
        B(0.3, 0.3, 0.3, alu, x-0.45, y+0.75, z, root, 0.03);
      } else {
        B(0.9, 0.55, 0.6, alu, x, y+0.28, z, root, 0.05);
        CY(0.28, 0.3, alu, x+0.55, y+0.3, z, root, 12, 'x');
        B(0.2, 0.15, 0.3, dark, x, y+0.62, z, root, 0.02);
      }
      for(const s of [-1,1]) beam([x+s*0.55, y+0.02, z-0.6], [x+s*0.55, y+0.02, z+0.6], 0.01, M(0xc9a227), root, true, 4);  // straps
    }
    // rough-terrain forklift
    const f = group(-8.6, G, 4.3); f.rotation.y = PI*0.85;
    for(const [x,r] of [[0.7,0.42],[-0.8,0.38]]) for(const s of [-1,1]) tyre(r, 0.35, x, r, s*0.72, f, 'z', 12);
    B(2.2, 0.55, 1.2, yellow, 0, 0.75, 0, f, 0.05);
    B(0.8, 0.5, 1.15, yellow, -0.8, 1.25, 0, f, 0.05);
    B(0.5, 0.5, 0.8, dark, 0.05, 1.25, 0, f, 0.04);
    for(const [dx,dz] of [[0.45,-0.5],[0.45,0.5],[-0.45,-0.5],[-0.45,0.5]]) B(0.06, 1.15, 0.06, dark, 0.05+dx, 1.6, dz, f, 0.01);
    B(1.0, 0.06, 1.1, dark, 0.05, 2.2, 0, f, 0.01);
    for(const s of [-1,1]) B(0.12, 2.6, 0.12, steelF, 1.2, 1.3, s*0.35, f, 0.02);
    B(0.1, 0.5, 0.9, steelF, 1.3, 0.5, 0, f, 0.02);
    for(const s of [-1,1]) B(1.1, 0.05, 0.12, steelF, 1.85, 0.12, s*0.3, f, 0.01);
    B(0.06, 0.06, 0.06, orange, -0.4, 2.26, 0, f, 0.01);
    // dumpster
    B(1.8, 1.2, 1.2, paint(0x3e5a3c), -21.0+1.1, G+0.65, -6.0, root, 0.05);
    B(1.9, 0.08, 1.3, paint(0x34503a), -21.0+1.1, G+1.29, -6.0, root, 0.02);
    for(const dx of [-0.7, 0.7]) CY(0.07, 0.08, rubber, -19.9+dx, G+0.07, -5.5, root, 8, 'z');
  }

  // =====================================================================
  // DETAIL PASS
  // =====================================================================
  {
    // roof skylights and exhaust stacks on the shop
    for(const s of [1,-1]){
      for(let i=0;i<5;i++) for(const dz of [0.25, 0.6]){
        const z = SZC + s*HALF*dz, y = S.R - HALF*dz*PITCH + 0.17;
        const sk = B(1.2, 0.04, 1.6, M(0xdfe6e4, {roughness:0.4}), bayX(i)+1.4, y, z, root, 0.01); sk.rotation.x = s*ang;
      }
    }
    for(let i=0;i<5;i++){
      const z = SZC - HALF*0.45, y = S.R - HALF*0.45*PITCH;
      CY(0.18, 1.6, steel, bayX(i)-1.6, y+0.8, z, root, 10);
      CY(0.32, 0.08, steel, bayX(i)-1.6, y+1.7, z, root, 10, 'y', 0.1);
      for(const s of [-1,1]) beam([bayX(i)-1.6, y+1.66, z], [bayX(i)-1.6+s*0.22, y+1.66, z], 0.02, steel);
    }
    // fire extinguisher cabinets and air-hose reels on the door pillars
    for(let k=1;k<5;k++){
      const x = S.x0+5.2*k;
      B(0.35, 0.6, 0.15, red, x, S.F+1.5, S.z1+0.07, root, 0.02);
      B(0.25, 0.2, 0.02, white, x, S.F+1.6, S.z1+0.15, root, 0);
      CY(0.22, 0.14, yellow, x, S.F+3.0, S.z1+0.1, root, 12, 'z');
      CY(0.06, 0.18, dark, x, S.F+3.0, S.z1+0.1, root, 8, 'z');
      B(0.12, 0.12, 0.12, dark, x, S.F+0.55, S.z1+0.07, root, 0.01);   // outlet box
    }
    // yellow safety stop bars and walk lines on the apron in front of each bay
    for(let i=0;i<5;i++){
      B(DW, 0.012, 0.15, yellow, bayX(i), AP+0.006, S.z1+1.0, root, 0);
      for(const s of [-1,1]) B(0.12, 0.012, 1.8, yellow, bayX(i)+s*(DW/2+0.2), AP+0.006, S.z1+1.9, root, 0);
      // spill kit drum beside each door
      CY(0.28, 0.85, yellow, bayX(i)+DW/2+0.75, AP+0.43, S.z1+0.45, root, 12);
      CY(0.3, 0.06, dark, bayX(i)+DW/2+0.75, AP+0.88, S.z1+0.45, root, 12);
    }
    B(1.0, 0.03, 1.6, dark, 4.9, AP+0.015, 1.1, root, 0.005);   // drip pan under the tank's engine bay
    // louvres + electrical on the back wall
    for(let i=0;i<5;i++){
      B(1.0, 0.8, 0.08, steelF, bayX(i), 5.4, S.z0-0.08, root, 0.02);
      for(let k=0;k<4;k++) B(0.92, 0.04, 0.06, dark, bayX(i), 5.1+k*0.18, S.z0-0.13, root, 0);
    }
    B(1.2, 1.4, 0.2, paint(0x8d918e), S.x1-2.0, S.F+1.6, S.z0-0.12, root, 0.03);   // service panel
    B(0.5, 0.8, 0.22, paint(0x8d918e), S.x1-3.0, S.F+1.6, S.z0-0.12, root, 0.03);
    beam([S.x1-2.0, S.F+2.3, S.z0-0.08], [S.x1-2.0, S.E-0.3, S.z0-0.08], 0.05, steel, root, true);
    // shop interior extras: tyre changer, parts cart, drums
    {
      const x = bayX(3)+1.6, z = -12.6;
      B(0.8, 0.9, 0.8, redTool, x, S.F+0.45, z, root, 0.03);
      CY(0.35, 0.08, dark, x, S.F+0.94, z, root, 12);
      CY(0.04, 0.8, dark, x-0.3, S.F+1.3, z, root, 6);
      B(1.0, 0.06, 0.6, paint(0x2f5f8a), bayX(0)+2.2, S.F+0.8, -6.2, root, 0.01);
      B(1.0, 0.06, 0.6, paint(0x2f5f8a), bayX(0)+2.2, S.F+0.4, -6.2, root, 0.01);
      for(const dx of [-0.45,0.45]) for(const dz of [-0.25,0.25]) CY(0.02, 0.8, steel, bayX(0)+2.2+dx, S.F+0.45, -6.2+dz, root, 4);
      for(const dz of [0, 0.62]) { CY(0.29, 0.88, paint(0x4a5a2e), bayX(1)+2.0, S.F+0.44, -14.8+dz, root, 12); CY(0.3, 0.03, dark, bayX(1)+2.0, S.F+0.9, -14.8+dz, root, 12); }
    }

    // warehouse: back-gable door + louvre, HVAC on a pad, gutter downspouts
    B(0.1, 2.1, 1.0, doorM, W.x0-0.05, W.F+1.05, 9.0, root, 0.02);
    B(0.06, 2.25, 1.2, brown, W.x0-0.02, W.F+1.12, 9.0, root, 0.01);
    B(0.12, 0.9, 1.2, steelF, W.x0-0.06, W.E-0.8, WZC, root, 0.02);
    for(let k=0;k<4;k++) B(0.06, 0.04, 1.1, dark, W.x0-0.12, W.E-1.1+k*0.2, WZC, root, 0);
    {
      const hx = -17.0, hz = 5.9;
      B(1.6, 0.1, 1.0, concrete, hx, G+0.05, hz, root, 0.01);
      B(1.3, 1.0, 0.8, paint(0xc9c6bc), hx, G+0.6, hz, root, 0.04);
      CY(0.32, 0.05, dark, hx, G+1.12, hz, root, 12);
      for(let k=0;k<5;k++) B(1.2, 0.04, 0.02, dark, hx, G+0.3+k*0.12, hz-0.41, root, 0);
      beam([hx, G+0.9, hz+0.4], [hx, G+0.9, W.z0], 0.05, steel, root, true);
    }

    for(const gx of [W.x0-0.02, W.x1+0.02]) for(let z = W.z0+0.45; z < W.z1-0.3; z += 0.9){
      if(gx > WXC && z > 9.8 && z < 13.8) continue;
      const top = W.E + (WH - Math.abs(z-WZC))*((W.R-W.E)/WH) - 0.05;
      B(0.05, top-(W.F+0.9), 0.08, wallRib, gx, (top+W.F+0.9)/2, z, root, 0.01);
    }
    for(const gx of [W.x0-0.04, W.x1+0.04]) for(const s2 of [1,-1]) beam([gx, W.E-0.05, WZC+s2*(WH+0.3)], [gx, W.R+0.14, WZC], 0.16, brown, root, false, 6, 0.1);
    // trench drain grates across each bay entrance
    for(let i=0;i<5;i++){
      B(DW-0.2, 0.015, 0.35, steel, bayX(i), AP+0.008, S.z1+0.6, root, 0);
      for(let k=0;k<5;k++) B(0.04, 0.02, 0.3, dark, bayX(i)-1.6+k*0.8, AP+0.012, S.z1+0.6, root, 0);
    }
    // generator trailer + water buffalo trailer parked by the shop gable end
    function trailer(px, pz, rot, len, wid){
      const g = group(px, G, pz); g.rotation.y = rot;
      for(const s of [-1,1]) tyre(0.38, 0.28, 0, 0.38, s*(wid/2+0.05), g, 'z', 12);
      CY(0.05, wid+0.1, dark, 0, 0.38, 0, g, 6, 'z');
      B(len, 0.15, wid*0.7, dark, 0, 0.6, 0, g, 0.02);
      beam([len/2, 0.6, -0.4], [len/2+1.1, 0.5, 0], 0.08, dark, g);
      beam([len/2, 0.6, 0.4], [len/2+1.1, 0.5, 0], 0.08, dark, g);
      CY(0.04, 0.45, dark, len/2+1.05, 0.25, 0, g, 6);   // jack stand
      B(0.15, 0.04, 0.15, dark, len/2+1.05, 0.02, 0, g, 0.01);
      for(const s of [-1,1]) B(0.6, 0.06, 0.4, tanV, 0, 0.82, s*(wid/2+0.05), g, 0.01);   // fenders
      B(0.05, 0.1, 0.18, red, -len/2-0.02, 0.62, wid*0.3, g, 0.01);
      return g;
    }
    {
      const g = trailer(1.2, 4.9, 0, 2.6, 1.8);
      B(2.4, 1.2, 1.5, tanV, 0, 1.28, 0, g, 0.05);
      for(let k=0;k<5;k++) B(0.03, 0.8, 0.05, dark, -0.8+k*0.25, 1.3, 0.77, g, 0);
      B(0.5, 0.5, 0.03, dark, 0.8, 1.35, 0.77, g, 0.01);
      CY(0.06, 0.4, steel, -0.9, 2.05, 0.4, g, 8);
      B(0.4, 0.05, 0.3, team, 0.6, 1.9, 0, g, 0.01);
      for(const s of [-1,1]) B(0.1, 0.08, 0.06, steel, s*0.9, 1.9, 0.6, g, 0);
    }
    {
      const g = trailer(-3.0, 4.9, 0, 2.6, 1.8);
      CY(0.72, 2.4, tanV, 0, 1.4, 0, g, 16, 'x');
      for(const s of [-1,1]) CY(0.74, 0.08, dark, s*0.9, 1.4, 0, g, 16, 'x');
      CY(0.2, 0.15, dark, 0, 2.15, 0, g, 10);
      for(let k=0;k<4;k++) CY(0.04, 0.12, steel, -0.9+k*0.35, 1.0, 0.72, g, 6, 'z');
      B(2.3, 0.25, 0.5, tanV, 0, 0.8, 0, g, 0.02);
    }

    // break area: shade shelter, picnic table, bench, butt can
    {
      const bx = -18.6, bz = 2.8;
      B(4.2, 0.1, 3.4, concrete, bx, G+0.05, bz, root, 0.01);
      for(const dx of [-1.8, 1.8]) for(const dz of [-1.4, 1.4]) CY(0.06, 2.7, steelF, bx+dx, G+0.1+1.35, bz+dz, root, 8);
      const rf = B(4.4, 0.08, 3.6, paint(0x6f4c37), bx, G+2.85, bz, root, 0.02); rf.rotation.z = 0.05;
      for(let x=-2.0; x<=2.0; x+=0.5) B(0.04, 0.05, 3.55, roofRib, x, 0.06, 0, rf, 0.005);
      B(1.8, 0.06, 0.8, wood, bx, G+0.85, bz, root, 0.01);
      for(const s of [-1,1]){ B(1.8, 0.05, 0.3, wood, bx, G+0.5, bz+s*0.65, root, 0.01); beam([bx-0.7, G+0.1, bz+s*0.8], [bx-0.7, G+0.82, bz-s*0.1], 0.05, steelF); beam([bx+0.7, G+0.1, bz+s*0.8], [bx+0.7, G+0.82, bz-s*0.1], 0.05, steelF); }
      CY(0.2, 0.9, paint(0x5a5e3c), bx+1.5, G+0.55, bz-1.0, root, 10);
      CY(0.22, 0.06, dark, bx+1.5, G+1.02, bz-1.0, root, 10);
    }

    // utility pole + service drop to the shop gable
    {
      const ux = -20.9, uz = -7.0;
      CY(0.14, 10.0, wood, ux, G+5.0, uz, root, 8, 'y', 0.11);
      B(0.12, 0.12, 2.0, wood, ux, G+9.4, uz, root, 0.01);
      for(const dz of [-0.85, 0, 0.85]) CY(0.05, 0.16, white, ux, G+9.55, uz+dz, root, 6);
      CY(0.3, 1.0, paint(0x8d918e), ux+0.35, G+8.0, uz, root, 10);
      B(0.2, 0.3, 0.2, dark, ux+0.12, G+8.0, uz, root, 0.01);
      beam([ux+0.3, G+8.6, uz], [S.x0-0.1, S.E-1.0, uz], 0.02, dark, root, true, 4);
      B(0.2, 0.2, 0.12, dark, S.x0-0.12, S.E-1.0, uz, root, 0.01);
      CY(0.025, 1.6, steel, ux, G+0.8, uz+0.16, root, 4);   // ground wire guard
    }

    // jersey barriers shielding the POL point from the drive
    for(let k=0;k<3;k++){
      const x = 13.4+k*1.9, z = 9.9;
      frustum([[x-0.92,z-0.3],[x+0.92,z-0.3],[x+0.92,z+0.3],[x-0.92,z+0.3]], [[x-0.92,z-0.08],[x+0.92,z-0.08],[x+0.92,z+0.08],[x-0.92,z+0.08]], G, G+0.8, concrete);
    }
    // speed limit + stop signs inside the gate
    for(const [x,z,c] of [[20.6, -0.2, white],[20.6, 9.9, red]]){
      CY(0.03, 2.2, steel, x, G+1.1, z, root, 6);
      B(0.04, 0.6, 0.5, c, x+0.03, G+1.95, z, root, 0.01);
      B(0.045, 0.1, 0.4, c===red?white:dark, x+0.05, G+1.95, z, root, 0);
    }
    // wheel chocks behind the parked Humvees
    for(const x of [10.2, 13.2, 19.2]) for(const s of [-1,1]) frustum([[x+s*0.82-0.12,-14.55],[x+s*0.82+0.12,-14.55],[x+s*0.82+0.12,-14.25],[x+s*0.82-0.12,-14.25]], [[x+s*0.82-0.12,-14.3],[x+s*0.82+0.12,-14.3],[x+s*0.82+0.12,-14.25],[x+s*0.82-0.12,-14.25]], A, A+0.2, yellow);
  }

  // =====================================================================
  // DETAIL PASS 2
  // =====================================================================
  {
    // LMTV cargo truck waiting for bay 1
    const g = group(-10.6, AP, -2.2); const m = greenV;
    for(const x of [2.3, -1.9]) for(const s of [-1,1]){ tyre(0.55, 0.42, x, 0.55, s*0.95, g, 'z', 14); CY(0.14, 0.1, dark, x, 0.55, s*1.18, g, 8, 'z'); }
    for(const x of [2.3, -1.9]) CY(0.1, 1.5, dark, x, 0.55, 0, g, 6, 'z');
    B(6.6, 0.3, 1.0, dark, 0, 0.85, 0, g, 0.03);
    B(1.4, 1.0, 2.2, m, 2.75, 1.45, 0, g, 0.05);                        // hood/engine
    B(0.06, 0.6, 1.3, dark, 3.47, 1.4, 0, g, 0.01);
    for(let k=0;k<6;k++) B(0.04, 0.5, 0.05, steel, 3.51, 1.4, -0.55+k*0.22, g, 0);
    for(const s of [-1,1]){ B(0.06, 0.2, 0.25, lamp, 3.49, 1.75, s*0.8, g, 0.01); B(1.4, 0.08, 0.5, m, 2.6, 1.15, s*1.0, g, 0.02); }
    B(0.3, 0.25, 2.3, dark, 3.55, 0.85, 0, g, 0.02);
    B(1.5, 1.4, 2.3, m, 1.35, 2.05, 0, g, 0.05);                        // cab
    B(0.05, 0.7, 2.0, glass, 2.11, 2.4, 0, g, 0.01);
    for(const s of [-1,1]){
      B(0.8, 0.55, 0.04, glass, 1.4, 2.4, s*1.16, g, 0.01);
      beam([2.05, 2.1, s*1.12], [2.25, 2.3, s*1.42], 0.035, dark, g);
      B(0.05, 0.38, 0.22, dark, 2.25, 2.5, s*1.45, g, 0.01);
      B(0.35, 0.06, 0.35, dark, 1.35, 1.32, s*1.1, g, 0.01);
      B(0.35, 0.4, 0.03, team, 1.35, 1.8, s*1.16, g, 0);
    }
    CY(0.07, 1.0, steel, 0.55, 2.5, -1.05, g, 8);
    // cargo bed with bows and canvas
    B(4.1, 0.15, 2.4, m, -1.5, 1.08, 0, g, 0.02);
    for(const s of [-1,1]) B(4.1, 0.55, 0.06, m, -1.5, 1.42, s*1.17, g, 0.01);
    B(0.06, 0.55, 2.4, m, -3.52, 1.42, 0, g, 0.01);
    B(4.0, 1.0, 2.36, mats.canvas, -1.5, 2.2, 0, g, 0.06);
    for(let k=0;k<5;k++) B(0.06, 1.04, 2.4, paint(0x55523a), -3.3+k*0.9, 2.2, 0, g, 0.005);
    for(const s of [-1,1]){ B(0.05, 0.12, 0.2, red, -3.56, 1.25, s*0.95, g, 0.01); B(0.9, 0.08, 0.5, m, -1.9, 1.15, s*1.0, g, 0.02); }
    B(0.4, 0.12, 0.12, dark, -3.6, 0.9, 0, g, 0.01);

    // tank: tow cables, fuel caps, lift eyes
    const tx = 8.0, ty = AP;
    for(const s of [-1,1]){
      beam([tx-1.2, ty+1.75, s*1.55], [tx+2.0, ty+1.75, s*1.55], 0.03, dark, root, true, 6);
      add(new THREE.TorusGeometry(0.07, 0.02, 4, 8), dark, tx+2.05, ty+1.76, s*1.55).rotation.x = PI/2;
      CY(0.1, 0.05, dark, tx-1.0, ty+1.74, s*1.3, root, 10);
      add(new THREE.TorusGeometry(0.06, 0.02, 4, 8), steel, tx+3.3, ty+1.6, s*1.5);
      B(0.08, 0.35, 0.5, rubber, tx-3.98, ty+0.88, s*1.5, root, 0.01);   // rear mud flaps
    }
    // M88: spare track blocks on the glacis, tow bar, jerry cans, tools
    for(const s of [-1,1]){
      for(let k=0;k<3;k++){ const tb = B(0.18, 0.08, 0.55, dark, -1.5+3.95-k*0.22, AP+2.12+k*0.17, s*0.9, root, 0.01); tb.rotation.z = 0.68; }
      for(let k=0;k<2;k++){ B(0.15, 0.42, 0.3, mats.olive, -1.5-3.6+k*0.18, AP+2.36, s*0.2, root, 0.02); }
    }
    beam([-1.5-3.9, AP+1.75, 1.83], [-1.5-0.8, AP+1.75, 1.83], 0.1, dark);    // tow bar on the side
    for(const x of [-1.5-3.0, -1.5-1.5]) B(0.08, 0.14, 0.08, steel, x, AP+1.75, 1.82, root, 0.01);
    beam([-1.5-2.8, AP+1.55, -1.82], [-1.5-1.3, AP+1.55, -1.82], 0.04, wood);  // pry bar / sledge handle
    B(0.12, 0.1, 0.2, steel, -1.5-1.3, AP+1.55, -1.84, root, 0.01);

    // HEMTT extras: fuel tank, air tanks, light guard, grab handles
    {
      const hx = 14.6, hy = G+0.02, hz = 5.5;
      CY(0.3, 1.3, alu, hx+1.2, hy+0.85, hz-1.05, root, 12, 'x');
      for(const dx of [0.8, 1.6]) B(0.06, 0.66, 0.06, dark, hx+dx, hy+0.85, hz-1.05, root, 0.01);
      CY(0.18, 1.0, tanV, hx-0.9, hy+0.75, hz+1.05, root, 10, 'x');
      for(const s of [-1,1]) { beam([hx+3.2, hy+1.4, hz+s*1.22], [hx+3.2, hy+2.6, hz+s*1.22], 0.025, dark, root, true, 6); }
      for(const s of [-1,1]) B(0.25, 0.25, 0.08, team, hx-5.08, hy+1.4, hz+s*0.75, root, 0.01);
      B(0.5, 0.02, 2.3, dark, hx+2.4, hy+2.43, hz, root, 0);
      CY(0.06, 0.15, orange, hx+4.6, hy+3.0, hz, root, 8);
    }

    // street-side bollards and bench along the shop walkway
    for(let k=0;k<6;k++){ const z = -15.4+k*2.2; CY(0.1, 0.9, yellow, 8.55, G+0.51, z, root, 10); CY(0.11, 0.05, yellow, 8.55, G+0.98, z, root, 10); }
    B(0.45, 0.05, 1.6, wood, 7.75, G+0.5, -5.6, root, 0.01);
    B(0.05, 0.4, 1.6, wood, 7.55, G+0.75, -5.6, root, 0.01);
    for(const dz of [-0.65, 0.65]) B(0.45, 0.44, 0.06, dark, 7.75, G+0.28, -5.6+dz, root, 0.01);
    // oil stains and puddles on the gravel/apron
    for(const [x,z,w,d] of [[-6.0,1.8,1.2,0.8],[0.8,-3.0,0.8,0.6],[11.5,2.5,1.0,0.7],[-13.0,-0.6,1.4,0.9],[3.2,5.2,0.9,0.5],[-3.0,5.5,1.6,0.8]]) B(w, 0.006, d, M(0x4a4b48), x, (x>-20&&x<13.5&&z<3&&z>-4.2)?AP+0.003:G+0.003, z, root, 0);
    // interior girts + purlins in the shop
    for(const s of [1,-1]) for(const f of [0.25, 0.55, 0.85]){
      const z = SZC + s*HALF*f, y = S.R - HALF*f*PITCH - 0.32;
      B(SL-0.4, 0.2, 0.12, steelF, SXC, y, z, root, 0.01);
    }
    for(const y of [2.6, 4.6]) B(SL-0.4, 0.16, 0.1, steelF, SXC, y, S.z0+0.25, root, 0.01);
    // more boxed parts outside the warehouse
    for(const [x,z] of [[-9.6, 9.5], [-9.6, 13.7]]){
      pallet(x, G, z);
      for(const [dx,dz,h] of [[-0.28,-0.28,0.5],[0.28,-0.28,0.6],[-0.28,0.28,0.4],[0.28,0.28,0.55]]) B(0.5, h, 0.5, paint(0x9a8660), x+dx, G+0.13+h/2, z+dz, root, 0.02);
      beam([x-0.6, G+0.4, z], [x+0.6, G+0.4, z], 0.01, M(0xc9a227), root, true, 4);
    }
  }

  // =====================================================================
  // DETAIL PASS 3
  // =====================================================================
  {
    // M-ATV waiting in the open stall
    const g = group(16.2, A, -12.0); g.rotation.y = -PI/2; const m = tanV;
    for(const x of [1.75, -1.6]) for(const s of [-1,1]){ tyre(0.55, 0.42, x, 0.55, s*0.98, g, 'z', 14); CY(0.15, 0.1, dark, x, 0.55, s*1.22, g, 8, 'z'); }
    for(const x of [1.75, -1.6]) CY(0.1, 1.6, dark, x, 0.55, 0, g, 6, 'z');
    frustum([[-2.4,-1.0],[2.55,-1.0],[2.55,1.0],[-2.4,1.0]], [[-2.4,-1.25],[2.4,-1.25],[2.4,1.25],[-2.4,1.25]], 0.75, 1.3, m, g);  // V-hull belly to body line
    frustum([[2.4,-1.2],[2.4,1.2],[1.0,1.2],[1.0,-1.2]], [[2.3,-1.05],[2.3,1.05],[1.0,1.1],[1.0,-1.1]], 1.3, 1.75, m, g);
    frustum([[1.0,-1.2],[1.0,1.2],[-2.4,1.2],[-2.4,-1.2]], [[0.55,-1.08],[0.55,1.08],[-2.3,1.08],[-2.3,-1.08]], 1.3, 2.55, m, g);
    B(0.08, 0.4, 1.6, dark, 2.45, 1.45, 0, g, 0.01);
    for(const s of [-1,1]){
      const ws = B(0.04, 0.55, 0.9, glass, 0.86, 2.05, s*0.5, g, 0.01); ws.rotation.z = Math.atan(0.45/1.25);
      for(const dx of [0.2, -0.8]) B(0.55, 0.45, 0.03, glass, dx, 2.05, s*1.17, g, 0.01);
      B(0.06, 0.18, 0.2, lamp, 2.48, 1.6, s*0.85, g, 0.01);
      B(1.2, 0.4, 0.03, team, -1.4, 1.6, s*1.27, g, 0);
      B(0.5, 0.06, 0.3, dark, 0.1, 0.95, s*1.2, g, 0.01);
      beam([0.9, 1.9, s*1.15], [1.0, 2.05, s*1.45], 0.035, dark, g);
      B(0.05, 0.3, 0.2, dark, 1.0, 2.2, s*1.48, g, 0.01);
    }
    CY(0.55, 0.15, m, -0.6, 2.62, 0, g, 12);
    B(0.07, 0.5, 1.0, m, -0.1, 2.95, 0, g, 0.02);
    CY(0.03, 0.9, dark, 0.4, 2.85, 0, g, 6, 'x');
    CY(0.4, 0.3, dark, -2.4, 1.6, 0, g, 12, 'x');   // spare tyre on the back
    B(0.2, 0.2, 2.2, dark, 2.6, 0.85, 0, g, 0.02);

    // traffic cones moved to the drive lane beside the tank
    for(const [x,z] of [[13.0,-3.4],[13.0,2.4]]){ CY(0.02, 0.6, orange, x, A+0.33, z, root, 8, 'y', 0.16); B(0.36, 0.04, 0.36, orange, x, A+0.02, z, root, 0.005); }
    // corner trim on the shop
    for(const x of [S.x0-0.03, S.x1+0.03]) for(const z of [S.z0-0.03, S.z1+0.03]) B(0.16, S.E-S.F-0.1, 0.16, brown, x, (S.E+S.F)/2, z, root, 0.02);
    for(const x of [W.x0-0.03, W.x1+0.03]) for(const z of [W.z0-0.03, W.z1+0.03]) B(0.14, W.E-W.F-0.1, 0.14, brown, x, (W.E+W.F)/2, z, root, 0.02);
    // ribs on the brown wainscot (back wall + warehouse long walls)
    for(let x = S.x0+0.45; x < S.x1-0.3; x += 0.9) B(0.08, 0.95, 0.04, roofRib, x, S.F+0.5, S.z0-0.05, root, 0.005);
    for(const z of [W.z0-0.05, W.z1+0.05]) for(let x = W.x0+0.45; x < W.x1-0.3; x += 0.9) B(0.08, 0.85, 0.04, roofRib, x, W.F+0.45, z, root, 0.005);
    // concrete kerb along the hardstand edge
    for(let k=0;k<4;k++) B(2.9, 0.15, 0.2, concrete, 9.6+k*3.0, A+0.075, -16.35, root, 0.03);
    for(let k=0;k<4;k++) B(0.2, 0.15, 2.9, concrete, 21.65, A+0.075, -15.0+k*3.0, root, 0.03);
    // stacked spare road wheels + track sections on pallets beside the M88
    {
      const px = -4.4, pz = 2.9;
      pallet(px, AP, pz);
      for(let k=0;k<3;k++){ CY(0.32, 0.18, rubber, px-0.25, AP+0.22+k*0.19, pz, root, 12); CY(0.24, 0.19, tanV, px-0.25, AP+0.22+k*0.19, pz, root, 10); }
      for(let k=0;k<2;k++) CY(0.32, 0.18, rubber, px+0.35, AP+0.22+k*0.19, pz-0.2, root, 12);
      pallet(px-1.5, AP, pz);
      for(let k=0;k<4;k++) for(let j=0;j<2;j++) B(0.24, 0.1, 0.6, dark, px-1.5-0.4+k*0.27, AP+0.18+j*0.11, pz-0.25+j*0.1, root, 0.01);
    }
    // jerry can rack near the POL point
    {
      const jx = 11.6, jz = 13.5;
      B(0.5, 0.06, 1.6, steelF, jx, G+0.05, jz, root, 0.01);
      for(const dz of [-0.75, 0.75]) B(0.06, 1.0, 0.06, steelF, jx-0.2, G+0.55, jz+dz, root, 0.01);
      B(0.06, 0.06, 1.6, steelF, jx-0.2, G+1.02, jz, root, 0.01);
      for(let k=0;k<5;k++){ B(0.35, 0.47, 0.17, k%2?paint(0x4a5a2e):red, jx, G+0.32, jz-0.6+k*0.3, root, 0.02); B(0.06, 0.06, 0.06, dark, jx+0.1, G+0.58, jz-0.6+k*0.3, root, 0.01); }
    }
  }

  // ---------- helpers used above (function declarations are hoisted) ----------
  function pallet(x, y, z, p=root){
    for(const dz of [-0.5, 0, 0.5]) B(1.2, 0.1, 0.12, wood, x, y+0.05, z+dz, p, 0.01);
    for(const dx of [-0.45, -0.15, 0.15, 0.45]) B(0.2, 0.03, 1.2, wood, x+dx, y+0.115, z, p, 0.005);
  }
  function tyre(r, w, x, y, z, p, axis='z', seg=14){
    CY(r, w, rubber, x, y, z, p, seg, axis);
    const hub = CY(r*0.55, w+0.03, steel, x, y, z, p, 10, axis);
    return hub;
  }

  // ---------- HMMWV (M1151-style) ----------
  function hmmwv(px, py, pz, rot, mat, o={}){
    const g = group(px, py, pz); g.rotation.y = rot;
    for(const sx of [1.65, -1.65]) for(const sz of [-0.82, 0.82]){ tyre(0.45, 0.36, sx, 0.45, sz, g); CY(0.12, 0.08, steel, sx, 0.45, sz*1.25, g, 8, 'z'); }
    B(4.0, 0.3, 1.3, dark, 0, 0.62, 0, g, 0.03);                     // frame
    for(const sx of [1.65,-1.65]) CY(0.07, 1.5, dark, sx, 0.45, 0, g, 6, 'z');  // axles
    B(4.7, 0.28, 2.18, mat, 0, 0.93, 0, g, 0.04);                      // body tub / fenders
    if(!o.hood) frustum([[2.45,-1.05],[2.45,1.05],[0.75,1.08],[0.75,-1.08]], [[2.35,-0.9],[2.35,0.9],[0.75,0.98],[0.75,-0.98]], 1.07, 1.32, mat, g);
    else {
      B(1.6, 0.25, 1.4, engineM, 1.55, 1.2, 0, g, 0.03);
      B(0.5, 0.3, 0.5, alu, 1.2, 1.38, 0.3, g, 0.03);
      const hd = B(1.7, 0.08, 2.0, mat, 0, 0, 0, g, 0.02); hd.position.set(2.45+0.85*Math.cos(1.4), 1.3+0.85*Math.sin(1.4), 0); hd.rotation.z = 1.4;
      for(const s of [-1,1]) B(0.12, 0.12, 0.1, dark, 2.45, 1.3, s*0.8, g, 0.01);   // hood hinges
      for(const s of [-1,1]) B(1.75, 0.22, 0.12, mat, 1.6, 1.2, s*1.02, g, 0.02);
    }
    B(0.08, 0.42, 1.4, dark, 2.46, 0.96, 0, g, 0.01);                  // grille
    for(let k=-2;k<=2;k++) B(0.04, 0.36, 0.06, steel, 2.5, 0.96, k*0.26, g, 0);
    for(const s of [-1,1]){ B(0.06, 0.16, 0.16, lamp, 2.49, 1.1, s*0.82, g, 0.01); B(0.1, 0.22, 0.24, dark, 2.47, 1.1, s*0.82, g, 0.01); }
    B(0.18, 0.18, 2.1, dark, 2.5, 0.68, 0, g, 0.02);                   // bumper
    for(const s of [-1,1]) B(0.12, 0.12, 0.06, steel, 2.62, 0.68, s*0.5, g, 0.01);
    // cab
    frustum([[0.75,-1.06],[0.75,1.06],[-1.3,1.06],[-1.3,-1.06]], [[0.45,-1.0],[0.45,1.0],[-1.25,1.0],[-1.25,-1.0]], 1.07, 1.92, mat, g);
    const tilt = Math.atan(0.3/0.85);
    for(const s of [-1,1]){
      const ws = B(0.04, 0.6, 0.86, glass, 0.62, 1.5, s*0.47, g, 0.01); ws.rotation.z = tilt;
      for(const dx of [0.15, -0.75]) B(0.66, 0.45, 0.03, glass, dx, 1.55, s*1.045, g, 0.01);
      for(const dx of [0.15, -0.75]) B(0.12, 0.04, 0.05, steel, dx-0.2, 1.22, s*1.07, g, 0.005);
      beam([0.7, 1.35, s*1.02], [0.75, 1.45, s*1.3], 0.03, dark, g);
      B(0.04, 0.24, 0.15, dark, 0.75, 1.55, s*1.33, g, 0.01);
    }
    // cargo bed with canvas cover
    B(1.15, 0.45, 2.1, mat, -1.88, 1.28, 0, g, 0.03);
    B(1.1, 0.4, 2.0, mats.canvas, -1.86, 1.7, 0, g, 0.04);
    for(const s of [-1,1]){ B(0.05, 0.22, 0.2, red, -2.46, 1.1, s*0.85, g, 0.01); }
    B(0.15, 0.16, 2.0, dark, -2.42, 0.7, 0, g, 0.02);
    // gunner turret ring + shield + M2
    if(!o.inside){
      CY(0.5, 0.12, mat, -0.35, 1.98, 0, g, 12);
      B(0.07, 0.55, 1.0, mat, 0.15, 2.3, 0, g, 0.02);
      for(const s of [-1,1]){ const w = B(0.07, 0.5, 0.55, mat, -0.05, 2.28, s*0.68, g, 0.02); w.rotation.y = s*0.7; }
      B(0.6, 0.18, 0.18, dark, -0.1, 2.25, 0, g, 0.02);
      CY(0.03, 0.9, dark, 0.55, 2.25, 0, g, 6, 'x');
    }
    CY(0.06, 0.1, dark, -2.3, 1.95, -0.85, g, 6);
    CY(0.01, 2.0, dark, -2.3, 2.95, -0.85, g, 4);
    for(const s of [-1,1]) B(0.6, 0.05, 0.1, dark, 1.6, 1.08, s*1.08, g, 0.01);   // fender lips
    for(const s of [-1,1]){
      for(const dx of [0.65, -0.3, -1.25]) B(0.03, 0.8, 0.02, dark, dx, 1.48, s*1.065, g, 0);   // door seams
      B(0.9, 0.05, 0.25, dark, -0.3, 0.76, s*1.1, g, 0.01);                                    // side step
      B(0.04, 0.06, 0.06, M(0xd08a2a), 2.47, 0.82, s*1.0, g, 0);                                // marker light
      beam([2.6, 0.75, s*0.75], [2.6, 1.15, s*0.6], 0.04, dark, g);                             // brush guard
    }
    beam([2.6, 1.15, -0.6], [2.6, 1.15, 0.6], 0.04, dark, g, true);
    B(0.17, 0.45, 0.33, mats.olive, -2.52, 1.35, 0.55, g, 0.02);   // jerry can on the tailgate
    B(0.05, 0.5, 0.4, dark, -2.46, 1.35, 0.55, g, 0.01);
    return g;
  }
}});
