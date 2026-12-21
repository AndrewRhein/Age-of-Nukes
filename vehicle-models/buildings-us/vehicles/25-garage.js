// Vehicle factory (garage): US defence plant for wheeled military vehicles.
// Lot 44 m (X, front = +X street side) x 34 m (Z). Lot surface top at y = G.
registerVehicle({ id:'garage', name:'Vehicle factory', nation:'United States', role:'Builds wheeled military vehicles', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const root = K.root;
  const G = 0.15;                       // top of the asphalt lot
  const PI = Math.PI;

  // ---------- materials ----------
  const asphalt  = paint(0x3d3f41);
  const asphaltD = M(0x333537);
  const concrete = paint(0xb8b3a8);
  const concD    = paint(0x9c978c);
  const clad     = paint(0xcac7be);      // hall metal cladding
  const rib      = paint(0xb3b0a6);
  const tilt     = paint(0xa7a299);      // tilt-up concrete base
  const roofM    = paint(0x8c9298);      // standing-seam roof
  const roofL    = paint(0xd6d4cf);      // membrane
  const trim     = paint(0x5d6166);
  const alu      = M(0x9aa0a6, {roughness:0.5});
  const spandrel = paint(0x3a4047);
  const precast  = paint(0xd6cdbb);
  const doorM    = paint(0xa7abae);
  const slat     = M(0x8b8f93);
  const white    = paint(0xe4e2dc);
  const tan      = paint(0xbfa476);
  const tanD     = M(0x8a7350);
  const dirt     = paint(0x9a8564);
  const grass    = paint(0x5d7a3a);
  const grassD   = paint(0x4b6630);
  const leaf     = paint(0x3f5f2e);
  const bark     = M(0x5a4632);
  const water    = M(0x3a6e86, {roughness:0.2});
  const yellow   = paint(0xd9b326);
  const lineW    = M(0xe8e6df);
  const lineY    = M(0xd8b52a);
  const fenceM   = M(0x9ea3a6, {roughness:0.6});
  const meshM    = M(0x8a9094, {transparent:true, opacity:0.22, roughness:0.6, side:THREE.DoubleSide});
  const rail     = M(0x5b5249, {roughness:0.6});
  const tie      = M(0x4a3b2e);
  const ballast  = paint(0x77736c);
  const rust     = paint(0x7a3a26);
  const contB    = paint(0x2f526e);
  const contG    = paint(0x5f6a3c);
  const contT    = paint(0xa59a7e);
  const rackO    = paint(0xd06a1e);
  const rackB    = paint(0x2d4f86);
  const wood     = paint(0x9c7a4c);
  const red      = mats.red, steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp, team = mats.team;
  const tyreM    = M(0x1c1c1c);
  const hubM     = paint(0x6f5c3e);
  const carCols  = [0x8e1f1f, 0xd9d9d6, 0x2b2f36, 0x3b5d86, 0x7d8085, 0x5a4a35];

  // ---------- small helpers ----------
  // box from y0 upward
  const B = (w,h,d,mat,x,y0,z,p=root,bev=0.04) => add(box(w,h,d,bev), mat, x, y0+h/2, z, p);
  const C = (r,h,mat,x,y0,z,p=root,seg=12) => add(cyl(r,r,h,seg), mat, x, y0+h/2, z, p);
  function ringPlate(outer, inner, y0, y1, mat){
    const s = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], -p[1])));
    inner.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))));
    const g = new THREE.ExtrudeGeometry(s, {depth:y1-y0, bevelEnabled:false, curveSegments:8});
    g.rotateX(-PI/2); g.translate(0, y0, 0);
    return add(g, mat);
  }
  const ovalPts = (cx, cz, L, r, n=14) => {
    const pts = [];
    for(let i=0;i<=n;i++){ const a = -PI/2 + PI*i/n; pts.push([cx+L+Math.cos(a)*r, cz+Math.sin(a)*r]); }
    for(let i=0;i<=n;i++){ const a = PI/2 + PI*i/n; pts.push([cx-L+Math.cos(a)*r, cz+Math.sin(a)*r]); }
    return pts;
  };

  // =====================================================================
  // 1. LOT
  // =====================================================================
  B(44, G, 34, asphalt, 0, 0, 0, root, 0.03);
  // concrete apron along the hall's door side and in front of the office
  B(30, 0.04, 6, concrete, -4, G-0.01, 4, root, 0.01);
  B(3.6, 0.04, 16, concrete, 10.8, G-0.01, -8, root, 0.01);       // office sidewalk
  // lawn strip along the street with kerb
  B(2.2, 0.12, 8.6, grass, 20.4, G-0.02, -12.1, root, 0.03);

  // =====================================================================
  // 2. ASSEMBLY HALL  x -19..3, z -13..1, walls 10 m, sawtooth roof to 13 m
  // =====================================================================
  const HX0 = -18, HX1 = 3, HZ0 = -13, HZ1 = 1, HW = 10;
  const hcx = (HX0+HX1)/2, hcz = (HZ0+HZ1)/2, hl = HX1-HX0, hw = HZ1-HZ0;
  B(hl, HW, hw, clad, hcx, G, hcz, root, 0.06);
  // tilt-up concrete base course
  B(hl+0.12, 1.3, hw+0.12, tilt, hcx, G, hcz, root, 0.03);
  // eave trim
  B(hl+0.24, 0.35, hw+0.24, trim, hcx, G+HW-0.2, hcz, root, 0.03);
  // sawtooth roof: 5 teeth, ridges run along Z, glazed vertical faces look toward +X
  const TW = hl/5, RT = G+HW+0.15, RH = 3.0;
  for(let i=0;i<5;i++){
    const x0 = HX0 + i*TW, x1 = x0 + TW;
    extrude([[x0,RT],[x1,RT],[x1,RT+RH],[x1-0.5,RT+RH],[x0+0.15,RT+0.12]], hw, roofM, hcz, root, 0.04);
  }
  const doorsZ1 = [-10.5, -5.5, -0.5];
  const inDoorZ1 = x => doorsZ1.some(c => Math.abs(x-c) < 2.55);
  // roof details per tooth: glazing, mullions, standing seams, ridge cap, fans, gable team bands
  const SA = Math.atan2(RH-0.12, TW-0.65), SL = Math.hypot(RH-0.12, TW-0.65);
  for(let i=0;i<5;i++){
    const x0 = HX0 + i*TW, x1 = x0 + TW;
    // north-light glazing on the vertical face
    B(0.06, RH-0.75, hw-0.8, glass, x1+0.03, RT+0.45, hcz, root, 0.01);
    for(let k=0;k<=9;k++) B(0.1, RH-0.65, 0.09, alu, x1+0.05, RT+0.4, HZ0+0.4+k*(hw-0.8)/9, root, 0.01);
    B(0.12, 0.08, hw-0.7, alu, x1+0.06, RT+RH-0.3, hcz, root, 0.01);
    B(0.12, 0.08, hw-0.7, alu, x1+0.06, RT+0.38, hcz, root, 0.01);
    // ridge cap
    B(0.7, 0.1, hw+0.1, trim, x1-0.25, RT+RH-0.02, hcz, root, 0.02);
    // standing seams down the slope
    const mx = (x0+0.15 + x1-0.5)/2, my = (RT+0.12 + RT+RH)/2;
    const nx = -Math.sin(SA)*0.03, ny = Math.cos(SA)*0.03;
    for(let k=0;k<12;k++){
      const s = add(box(SL-0.1, 0.05, 0.05, 0.01), steel, mx+nx, my+ny, HZ0+0.6+k*(hw-1.2)/11);
      s.rotation.z = SA;
    }
    // gable-end team bands following the slope, both long sides
    [HZ0-0.03, HZ1+0.03].forEach(z => {
      const t = add(box(SL*0.8, 0.32, 0.05, 0.01), team, mx+nx*4, my+ny*4-0.55, z); t.rotation.z = SA;
    });
    // roof exhaust fans on the slope
    [HZ0+3.5, HZ1-3.5].forEach((z,j) => {
      if((i+j)%2) return;
      const f = group(mx - Math.sin(SA)*0.0, my, z); f.rotation.z = SA;
      add(cyl(0.45,0.5,0.5,10), roofL, 0, 0.25, 0, f);
      add(cyl(0.6,0.45,0.18,10), trim, 0, 0.58, 0, f);
      add(cyl(0.12,0.12,0.12,6), steel, 0, 0.73, 0, f);
    });
  }
  // valley gutters with outlets at both gables
  for(let i=1;i<5;i++){
    const x = HX0 + i*TW + 0.12;
    B(0.24, 0.14, hw+0.3, trim, x, RT-0.02, hcz, root, 0.02);
    [HZ0-0.2, HZ1+0.2].forEach(z => {
      if(z > 0 && x < -12.5) return; // annex below
      if(!(z > 0 && inDoorZ1(x))) C(0.09, HW-1.0, trim, x, G+1.2, z, root, 8);
      B(0.14, 0.14, 0.35, trim, x, G+HW-0.1, z + (z>0?-0.12:0.12), root, 0.02);
      if(!(z > 0 && inDoorZ1(x))) B(0.32, 0.12, 0.22, trim, x, G+1.1, z + (z>0?0.06:-0.06), root, 0.02);
    });
  }
  // rear (-X) gable: closing panel on the last profile already; add roof access ladder
  for(let k=0;k<2;k++) B(0.06, HW+0.3, 0.06, steel, HX0-0.25, G+1.4, -5.7+k*0.6, root, 0.01);
  for(let k=0;k<14;k++) B(0.06, 0.05, 0.6, steel, HX0-0.25, G+1.8+k*0.65, -5.4, root, 0.01);
  for(let k=0;k<6;k++) [-5.7, -5.1].forEach(z => B(0.3, 0.05, 0.05, steel, HX0-0.15, G+2+k*1.6, z, root, 0.005));

  // ---------- wall cladding ribs, doors, team band ----------
  // doors on the yard side (+Z wall) and elsewhere: [face, centre along wall, width, height]
  function rollDoor(face, c, w, h, open=false){
    // face: 'z1' (+Z wall), 'z0' (-Z wall), 'x1' (+X wall)
    const g = group(0,0,0);
    const put = (bw,bh,bd,mat,u,y0,out) => {
      // u along wall, out = offset outward from wall surface
      if(face==='z1') return B(bw,bh,bd,mat,u,y0,HZ1+out,g,0.02);
      if(face==='z0') return B(bw,bh,bd,mat,u,y0,HZ0-out,g,0.02);
      return B(bd,bh,bw,mat,HX1+out,y0,u,g,0.02);
    };
    put(w, h, 0.06, open ? paint(0x2a2c2e) : doorM, c, G, 0.03);
    if(open){ put(w, 0.5, 0.08, doorM, c, G+h-0.5, 0.06); put(w-0.4, 0.06, 0.04, lamp, c, G+h-0.9, 0.07); }
    else for(let k=1;k<9;k++) put(w-0.1, 0.04, 0.04, slat, c, G+k*h/9, 0.07);
    put(0.25, h+0.35, 0.18, trim, c-w/2-0.12, G, 0.09);
    put(0.25, h+0.35, 0.18, trim, c+w/2+0.12, G, 0.09);
    put(w+0.5, 0.35, 0.18, trim, c, G+h, 0.09);
    put(w+0.3, 0.55, 0.45, doorM, c, G+h+0.35, 0.22);     // coil box
    if(!open){ put(0.9, 0.1, 0.06, glass, c-0.8, G+h*0.55, 0.07); put(0.9, 0.1, 0.06, glass, c+0.8, G+h*0.55, 0.07); }
    put(0.4, 0.25, 0.25, dark, c, G+h+1.1, 0.12);          // wall pack light
    put(0.3, 0.06, 0.2, lamp, c, G+h+1.05, 0.2);
    // yellow bollards each side
    [-1,1].forEach(sd => {
      const u = c + sd*(w/2+0.55);
      if(face==='x1') { C(0.12, 1.1, yellow, HX1+0.45, G+0.03, u, g, 8); C(0.13,0.1,dark,HX1+0.45,G+0.8,u,g,8); }
      else { const zz = face==='z1' ? HZ1+0.45 : HZ0-0.45; C(0.12, 1.1, yellow, u, G+0.03, zz, g, 8); C(0.13,0.1,dark,u,G+0.8,zz,g,8); }
    });
    return g;
  }
  doorsZ1.forEach(c => rollDoor('z1', c, 4.2, 6.0));
  rollDoor('z0', -8, 4.2, 5.2);
  rollDoor('x1', -1, 3.4, 5.6, true);
  // ribs on the long walls
  for(let x=HX0+0.55; x<HX1-0.3; x+=1.1){
    // +Z wall
    if(x > -12.9){
      if(inDoorZ1(x)) B(0.1, HW-7.2-0.3, 0.07, rib, x, G+7.25, HZ1+0.035, root, 0.01);
      else B(0.1, HW-1.6, 0.07, rib, x, G+1.3, HZ1+0.035, root, 0.01);
    } else B(0.1, HW-7.8, 0.07, rib, x, G+7.6, HZ1+0.035, root, 0.01);
    // -Z wall
    if(Math.abs(x+8) < 2.6) B(0.1, HW-6.3-0.3, 0.07, rib, x, G+6.35, HZ0-0.035, root, 0.01);
    else B(0.1, HW-1.6, 0.07, rib, x, G+1.3, HZ0-0.035, root, 0.01);
  }
  // ribs on the rear wall and the exposed part of the front wall
  for(let z=HZ0+0.55; z<HZ1-0.3; z+=1.1){
    if(Math.abs(z+5.4) > 0.5) B(0.07, HW-1.6, 0.1, rib, HX0-0.035, G+1.3, z, root, 0.01);
    if(z > -2.9 && Math.abs(z+1) > 1.95) B(0.07, HW-1.6, 0.1, rib, HX1+0.035, G+1.3, z, root, 0.01);
    if(z <= -2.9) B(0.07, HW-7.9-0.3, 0.1, rib, HX1+0.035, G+7.9, z, root, 0.01);
  }
  // segmented team band along both long walls, just under the eave
  for(let k=0;k<9;k++){
    const x = HX0 + 1.3 + k*2.4;
    B(2.1, 0.55, 0.06, team, x, G+8.75, HZ1+0.1, root, 0.01);
    B(2.1, 0.55, 0.06, team, x, G+8.75, HZ0-0.1, root, 0.01);
  }
  // ribbon of high windows on the rail side
  for(let k=0;k<6;k++){
    const x = HX0 + 2.0 + k*3.4; if(Math.abs(x+8) < 2.8) continue;
    B(2.2, 0.9, 0.08, glass, x, G+7.3, HZ0-0.08, root, 0.01);
    B(2.4, 0.08, 0.16, alu, x, G+7.22, HZ0-0.1, root, 0.01);
  }
  // personnel doors with canopies (hall rear and rail side)
  function manDoor(x, z, face){
    const g = group(x, 0, z);
    if(face==='x0'){
      B(0.08, 2.2, 1.0, paint(0x6b7076), -0.04, G, 0, g, 0.02);
      B(0.12, 0.08, 1.2, trim, -0.06, G+2.2, 0, g, 0.01);
      B(0.9, 0.08, 1.5, trim, -0.45, G+2.55, 0, g, 0.02);
      B(0.06, 0.06, 0.2, steel, -0.12, G+1.0, 0.3, g, 0.01);
      B(1.0, 0.15, 1.4, concrete, -0.5, G, 0, g, 0.02);
      B(0.25, 0.18, 0.2, lamp, -0.1, G+2.3, 0, g, 0.02);
    } else {
      const s = face==='z0' ? -1 : 1;
      B(1.0, 2.2, 0.08, paint(0x6b7076), 0, G, s*0.04, g, 0.02);
      B(1.2, 0.08, 0.12, trim, 0, G+2.2, s*0.06, g, 0.01);
      B(1.5, 0.08, 0.9, trim, 0, G+2.55, s*0.45, g, 0.02);
      B(0.2, 0.06, 0.06, steel, 0.3, G+1.0, s*0.12, g, 0.01);
      B(1.4, 0.15, 1.0, concrete, 0, G, s*0.5, g, 0.02);
      B(0.2, 0.18, 0.25, lamp, 0, G+2.3, s*0.1, g, 0.02);
    }
  }
  manDoor(HX0, -3.0, 'x0');
  manDoor(-15.5, HZ0, 'z0'); manDoor(-1.5, HZ0, 'z0');
  // wall louvres / exhaust fans on the rear wall
  [-11.5, -1.5].forEach(z => {
    B(0.2, 1.4, 1.4, trim, HX0-0.1, G+6.0, z, root, 0.02);
    for(let k=0;k<5;k++) B(0.12, 0.05, 1.3, steel, HX0-0.22, G+6.15+k*0.26, z, root, 0.01);
  });
  // big front sign panel on the hall gable above the office
  B(0.15, 1.8, 7.5, white, HX1+0.08, G+8.0, -8, root, 0.03);
  B(0.06, 0.45, 7.1, team, HX1+0.17, G+8.25, -8, root, 0.01);
  for(let k=0;k<5;k++) B(0.06, 0.32, 0.8+((k*7)%3)*0.3, trim, HX1+0.17, G+9.0, -10.6+k*1.3, root, 0.01);

  // =====================================================================
  // 3. OFFICE FRONT  x 3..9, z -13..-3, 2 storeys
  // =====================================================================
  const OX0 = 3, OX1 = 9, OZ0 = -13, OZ1 = -3, OH = 7.6;
  B(OX1-OX0, OH, OZ1-OZ0, precast, (OX0+OX1)/2, G, (OZ0+OZ1)/2, root, 0.05);
  B(OX1-OX0+0.2, 0.6, OZ1-OZ0+0.2, precast, (OX0+OX1)/2, G+OH, (OZ0+OZ1)/2, root, 0.04);  // parapet
  B(OX1-OX0+0.3, 0.1, OZ1-OZ0+0.3, trim, (OX0+OX1)/2, G+OH+0.6, (OZ0+OZ1)/2, root, 0.02);  // coping
  // glass curtain wall on the front
  B(0.08, 6.9, 8.8, glass, OX1+0.04, G+0.3, -8, root, 0.01);
  for(let k=0;k<=8;k++) B(0.14, 6.95, 0.1, alu, OX1+0.09, G+0.28, -12.4+k*1.1, root, 0.01);
  [0.3, 2.3, 4.6, 6.2, 7.15].forEach(y => B(0.14, 0.09, 8.9, alu, OX1+0.09, G+y, -8, root, 0.01));
  B(0.12, 0.75, 8.9, spandrel, OX1+0.08, G+3.6, -8, root, 0.01);
  // team fascia band on the parapet front and sides
  B(0.06, 0.4, 9.6, team, OX1+0.13, G+OH+0.1, -8, root, 0.01);
  // entrance canopy
  B(2.4, 0.3, 4.2, white, OX1+1.15, G+3.0, -8, root, 0.03);
  B(2.44, 0.08, 4.24, team, OX1+1.15, G+3.18, -8, root, 0.01);
  [-9.8, -6.2].forEach(z => C(0.12, 3.0, alu, OX1+2.1, G+0.03, z, root, 8));
  // entrance doors
  B(0.1, 2.4, 2.2, dark, OX1+0.1, G, -8, root, 0.01);
  B(0.12, 2.2, 0.9, glass, OX1+0.14, G, -8.5, root, 0.01);
  B(0.12, 2.2, 0.9, glass, OX1+0.14, G, -7.5, root, 0.01);
  B(0.06, 0.7, 0.05, alu, OX1+0.22, G+0.8, -8.1, root, 0.01);
  B(0.06, 0.7, 0.05, alu, OX1+0.22, G+0.8, -7.9, root, 0.01);
  // punched windows on both office side walls (2 rows x 4)
  [OZ0, OZ1].forEach(z => {
    const s = z < -8 ? -1 : 1;
    for(let r=0;r<2;r++) for(let k=0;k<4;k++){
      const x = OX0+0.9+k*1.4, y = G+1.0+r*3.8;
      B(1.0, 1.6, 0.06, glass, x, y, z+s*0.03, root, 0.01);
      B(1.2, 0.1, 0.2, precast, x, y-0.1, z+s*0.09, root, 0.01);   // sill
      B(1.15, 0.12, 0.1, trim, x, y+1.6, z+s*0.05, root, 0.01);     // head
      B(0.06, 1.6, 0.08, alu, x, y, z+s*0.06, root, 0.01);           // mullion
    }
    // horizontal reveal lines in the precast
    [3.3, 7.0].forEach(y => B(OX1-OX0-0.1, 0.06, 0.04, concD, (OX0+OX1)/2, G+y, z+s*0.02, root, 0.01));
  });
  // rooftop HVAC units with screens
  function hvac(x, z, p=root, y0=G+OH){
    B(2.2, 1.1, 1.4, paint(0xc5c7c3), x, y0, z, p, 0.04);
    [-0.5, 0.5].forEach(dx => { C(0.4, 0.1, dark, x+dx, y0+1.1, z, p, 10); add(cyl(0.05,0.05,0.12,6), steel, x+dx, y0+1.2, z, p); });
    for(let k=0;k<5;k++) B(0.04, 0.7, 0.05, trim, x-0.8+k*0.4, y0+0.2, z+0.72, p, 0.005);
    B(0.4, 0.4, 0.4, paint(0xb5b7b3), x-1.3, y0, z, p, 0.02);       // duct drop
  }
  hvac(5.4, -10.6); hvac(5.4, -6.0); hvac(7.6, -8.3);
  B(0.8, 0.3, 0.8, trim, 7.8, G+OH, -11.6, root, 0.02);            // roof hatch
  C(0.15, 1.0, steel, 4.0, G+OH, -4.0, root, 8);                    // vent
  add(cyl(0.22,0.15,0.18,8), steel, 4.0, G+OH+1.05, -4.0);
  // flagpole stub? -> separate flagpole on the lawn. Sidewalk planters & benches in front of office
  [-12, -4.2].forEach(z => {
    B(1.6, 0.6, 1.6, concD, 10.2, G+0.03, z, root, 0.04);
    add(new THREE.IcosahedronGeometry(0.75, 0), leaf, 10.2, G+1.2, z);
  });
  [-11.2, -4.9].forEach(z => {
    B(0.5, 0.08, 1.6, wood, 11.8, G+0.45, z, root, 0.02);
    B(0.1, 0.45, 1.6, wood, 12.0, G+0.5, z, root, 0.02);
    [-0.65, 0.65].forEach(dz => B(0.4, 0.45, 0.08, dark, 11.8, G+0.03, z+dz, root, 0.01));
  });
  C(0.28, 0.9, paint(0x3d4a3a), 11.9, G+0.03, -9.9, root, 10);      // trash can
  C(0.3, 0.08, dark, 11.9, G+0.93, -9.9, root, 10);
  for(let k=0;k<4;k++) C(0.12, 1.0, white, 12.2, G+0.03, -9.2+k*0.85, root, 8);  // bollards at door

  // =====================================================================
  // VEHICLE BUILDERS (local: +X forward, y=0 at the tyre contact patch)
  // =====================================================================
  function wheel(p, x, z, r, w, hubR=0.42){
    add(cyl(r, r, w, 14), tyreM, x, r, z, p).rotation.x = PI/2;
    add(cyl(r*hubR, r*hubR, w+0.04, 8), hubM, x, r, z, p).rotation.x = PI/2;
    add(cyl(r*0.15, r*0.15, w+0.1, 6), steel, x, r, z, p).rotation.x = PI/2;
  }
  // JLTV-style light tactical truck, ~6.2 m
  function jltv(x, y, z, rot, p=root, opts={}){
    const g = group(x, y, z, p); g.rotation.y = rot;
    if(opts.pitch) g.rotation.z = opts.pitch;
    [1.75, -1.75].forEach(wx => [-0.98, 0.98].forEach(wz => wheel(g, wx, wz, 0.5, 0.4)));
    frustum([[-2.4,-0.45],[2.3,-0.45],[2.3,0.45],[-2.4,0.45]], [[-2.9,-1.0],[2.8,-1.0],[2.8,1.0],[-2.9,1.0]], 0.42, 0.74, tan, g);
    B(6.0, 0.55, 2.3, tan, -0.05, 0.72, 0, g);
    // fender flares
    [1.75, -1.75].forEach(wx => [-1, 1].forEach(s => B(1.35, 0.14, 0.22, tanD, wx, 1.12, s*1.2, g, 0.03)));
    // hood
    frustum([[1.15,-1.1],[2.95,-1.05],[2.95,1.05],[1.15,1.1]], [[1.15,-0.98],[2.7,-0.88],[2.7,0.88],[1.15,0.98]], 1.27, 1.74, tan, g);
    B(0.06, 0.32, 1.4, dark, 2.93, 1.3, 0, g, 0.01);
    for(let k=0;k<4;k++) B(0.04, 0.03, 1.35, steel, 2.97, 1.34+k*0.07, 0, g, 0.005);
    // lights with guards, bumper, tow hooks
    [-0.85, 0.85].forEach(z2 => {
      B(0.06, 0.15, 0.26, lamp, 2.97, 0.92, z2, g, 0.01);
      B(0.14, 0.04, 0.32, steel, 3.0, 1.08, z2, g, 0.01);
      B(0.14, 0.14, 0.12, steel, 3.2, 0.62, z2*0.6, g, 0.02);
    });
    B(0.26, 0.22, 2.2, steel, 3.07, 0.72, 0, g, 0.03);
    // cab
    B(2.15, 1.12, 2.15, tan, 0.08, 1.27, 0, g, 0.06);
    B(2.0, 0.08, 1.95, tanD, 0.08, 2.39, 0, g, 0.02);
    [-0.5, 0.5].forEach(z2 => B(0.05, 0.55, 0.92, glass, 1.16, 1.75, z2, g, 0.01));
    [-1, 1].forEach(s => {
      [0.6, -0.4].forEach(wx => B(0.8, 0.48, 0.04, glass, wx, 1.78, s*1.08, g, 0.01));
      [0.1, -0.9].forEach(wx => B(0.03, 0.95, 0.03, dark, wx, 1.3, s*1.085, g, 0.005));  // door seams
      [0.35, -0.65].forEach(wx => B(0.16, 0.04, 0.04, steel, wx, 1.62, s*1.1, g, 0.005)); // handles
      B(1.95, 0.15, 0.03, team, 0.08, 1.38, s*1.09, g, 0.005);                           // team stripe
      B(0.05, 0.05, 0.3, steel, 1.0, 2.05, s*1.22, g, 0.01);                              // mirror arm
      B(0.06, 0.3, 0.18, dark, 1.0, 1.88, s*1.4, g, 0.01);                                // mirror
      B(0.55, 0.05, 0.24, steel, 0.2, 0.68, s*1.2, g, 0.01);                              // step
    });
    // ring mount and hatch
    C(0.52, 0.12, steel, -0.05, 2.47, 0, g, 12);
    B(0.08, 0.38, 0.9, tan, 0.42, 2.55, 0, g, 0.02);
    // cargo bed
    [-1, 1].forEach(s => B(2.05, 0.5, 0.1, tan, -2.025, 1.27, s*1.1, g, 0.02));
    B(0.1, 0.5, 2.3, tan, -3.0, 1.27, 0, g, 0.02);
    B(1.9, 0.42, 2.0, mats.canvas, -2.0, 1.27, 0, g, 0.04);
    [-0.9, 0.9].forEach(z2 => B(0.05, 0.14, 0.22, red, -3.07, 1.05, z2, g, 0.01));
    // antennas on the rear bed corners
    [-1, 1].forEach(s => { C(0.07, 0.12, steel, -2.8, 1.77, s*1.0, g, 6); C(0.015, 1.8, dark, -2.8, 1.89, s*1.0, g, 4); });
    // spare tyre on the tailgate
    add(cyl(0.42,0.42,0.3,12), tyreM, -3.2, 1.05, 0, g).rotation.z = PI/2;
    // jerrycans, mud flaps, light bar, wipers, roof rack, fuel cap
    [-1, 1].forEach(s => {
      B(0.32, 0.45, 0.16, mats.olive, -2.3, 1.3, s*1.23, g, 0.02);
      B(0.32, 0.45, 0.16, mats.olive, -1.9, 1.3, s*1.23, g, 0.02);
      B(0.04, 0.4, 0.35, rubber, -2.35, 0.45, s*0.98, g, 0.01);
      B(0.04, 0.03, 0.4, dark, 1.2, 2.04, s*0.5, g, 0.005);
    });
    B(0.12, 0.1, 1.6, dark, 1.0, 2.43, 0, g, 0.01);
    [-0.5, 0, 0.5].forEach(dz => B(0.06, 0.08, 0.2, lamp, 1.07, 2.45, dz, g, 0.005));
    [-0.6, 0.6].forEach(dz => B(1.6, 0.05, 0.05, steel, -2.0, 1.69, dz, g, 0.005));
    C(0.08, 0.05, dark, -0.6, 1.27, 1.17, g, 6).rotation.x = PI/2;
    return g;
  }
  // 4x4 MRAP (tall V-hull armoured truck), ~6.6 m
  function mrap(x, y, z, rot, p=root){
    const g = group(x, y, z, p); g.rotation.y = rot;
    [1.9, -1.9].forEach(wx => [-1.05, 1.05].forEach(wz => wheel(g, wx, wz, 0.6, 0.45)));
    frustum([[-2.8,-0.4],[2.5,-0.4],[2.5,0.4],[-2.8,0.4]], [[-3.3,-1.15],[2.9,-1.15],[2.9,1.15],[-3.3,1.15]], 0.5, 0.95, tan, g);
    B(6.2, 0.42, 2.4, tan, -0.2, 0.92, 0, g);
    [1.9, -1.9].forEach(wx => [-1, 1].forEach(s => B(1.5, 0.12, 0.26, tanD, wx, 1.3, s*1.3, g, 0.03)));
    // hood
    frustum([[1.6,-1.15],[3.05,-1.05],[3.05,1.05],[1.6,1.15]], [[1.6,-1.05],[2.85,-0.85],[2.85,0.85],[1.6,1.05]], 1.33, 2.02, tan, g);
    B(0.06, 0.4, 1.3, dark, 3.03, 1.38, 0, g, 0.01);
    for(let k=0;k<5;k++) B(0.04, 0.03, 1.25, steel, 3.07, 1.42+k*0.07, 0, g, 0.005);
    B(0.3, 0.26, 2.3, steel, 3.1, 0.95, 0, g, 0.03);
    [-0.85, 0.85].forEach(z2 => { B(0.06, 0.16, 0.26, lamp, 3.07, 1.25, z2, g, 0.01); B(0.16, 0.05, 0.32, steel, 3.1, 1.43, z2, g, 0.01); });
    // armoured body
    B(4.9, 1.78, 2.45, tan, -0.85, 1.33, 0, g, 0.07);
    frustum([[-3.3,-1.22],[1.6,-1.22],[1.6,1.22],[-3.3,1.22]], [[-3.15,-1.05],[1.4,-1.05],[1.4,1.05],[-3.15,1.05]], 3.11, 3.3, tan, g);
    [-0.55, 0.55].forEach(z2 => B(0.06, 0.6, 0.95, glass, 1.62, 2.3, z2, g, 0.01));
    [-1, 1].forEach(s => {
      [0.9, -0.2, -1.4, -2.5].forEach(wx => { B(0.55, 0.5, 0.05, glass, wx, 2.35, s*1.24, g, 0.01); B(0.65, 0.07, 0.08, tanD, wx, 2.87, s*1.25, g, 0.01); });
      B(4.6, 0.18, 0.04, team, -0.85, 1.55, s*1.235, g, 0.005);
      [0.35, -0.85].forEach(wx => B(0.04, 1.6, 0.03, dark, wx, 1.4, s*1.235, g, 0.005));
      B(0.9, 0.5, 0.35, tanD, -2.4, 1.0, s*1.35, g, 0.03);                              // stowage box
      B(0.05, 0.05, 0.35, steel, 1.45, 2.7, s*1.38, g, 0.01);
      B(0.06, 0.35, 0.2, dark, 1.45, 2.5, s*1.58, g, 0.01);
      B(0.6, 0.05, 0.3, steel, 0.4, 1.0, s*1.32, g, 0.01);
    });
    // roof gunner station
    C(0.6, 0.14, steel, -0.6, 3.3, 0, g, 12);
    [[0.0, 0, 0],[-0.35,-0.48,0.9],[-0.35,0.48,-0.9]].forEach(([dx,dz,ry]) => { const s = B(0.08, 0.55, 0.9, tan, -0.6+dx+0.6, 3.42, dz, g, 0.02); s.rotation.y = ry; });
    // rear door, step, lights, spare
    B(0.08, 1.5, 1.0, tanD, -3.33, 1.45, 0.4, g, 0.02);
    B(0.4, 0.06, 0.9, steel, -3.5, 0.75, 0.4, g, 0.01);
    [-0.95, 0.95].forEach(z2 => B(0.05, 0.14, 0.22, red, -3.35, 1.2, z2, g, 0.01));
    add(cyl(0.5,0.5,0.32,12), tyreM, -3.5, 2.2, -0.6, g).rotation.z = PI/2;
    [-1, 1].forEach(s => { C(0.07, 0.12, steel, -2.9, 3.3, s*0.9, g, 6); C(0.015, 1.8, dark, -2.9, 3.42, s*0.9, g, 4); });
    // smoke dischargers, grab rails, beacons, wipers, mud flaps, steps by the rear door
    [-1, 1].forEach(s => {
      B(0.3, 0.22, 0.3, tanD, 1.2, 3.11, s*0.95, g, 0.02);
      [-0.08, 0.08].forEach(dz => C(0.05, 0.18, dark, 1.3, 3.33, s*0.95+dz, g, 6));
      B(1.4, 0.05, 0.05, steel, -2.0, 3.05, s*1.25, g, 0.005);
      B(0.04, 0.03, 0.45, dark, 1.65, 2.32, s*0.55, g, 0.005);
      B(0.04, 0.45, 0.4, rubber, -2.5, 0.55, s*1.05, g, 0.01);
      C(0.07, 0.14, paint(0xe08a1e), -3.0, 3.3, s*0.5, g, 8);
    });
    B(0.5, 0.05, 0.9, steel, -3.55, 0.45, 0.4, g, 0.01);
    return g;
  }

  // =====================================================================
  // 4. PAINT BOOTH ANNEX  x -19..-13, z 1..6, with exhaust stacks
  // =====================================================================
  const AX0 = -18, AX1 = -13, AZ0 = 1, AZ1 = 6, AH = 7.5;
  B(AX1-AX0, AH, AZ1-AZ0, white, (AX0+AX1)/2, G, (AZ0+AZ1)/2, root, 0.05);
  B(AX1-AX0+0.1, 1.0, AZ1-AZ0+0.1, tilt, (AX0+AX1)/2, G, (AZ0+AZ1)/2, root, 0.03);
  B(AX1-AX0+0.2, 0.3, AZ1-AZ0+0.2, trim, (AX0+AX1)/2, G+AH-0.15, (AZ0+AZ1)/2, root, 0.02);
  for(let x=AX0+0.5; x<AX1; x+=0.9) B(0.08, AH-1.4, 0.06, rib, x, G+1.0, AZ1+0.03, root, 0.01);
  for(let z=AZ0+0.5; z<AZ1; z+=0.9){ B(0.06, AH-1.4, 0.08, rib, AX0-0.03, G+1.0, z, root, 0.01); if(Math.abs(z-3.5) > 1.9) B(0.06, AH-1.4, 0.08, rib, AX1+0.03, G+1.0, z, root, 0.01); }
  // team band on the annex fascia (both long sides)
  [AZ1+0.08].forEach(z => { for(let k=0;k<2;k++) B(2.6, 0.45, 0.05, team, AX0+1.5+k*3, G+6.3, z, root, 0.01); });
  // booth door facing the apron
  B(0.06, 4.5, 3.4, doorM, AX1+0.03, G, 3.5, root, 0.02);
  for(let k=1;k<7;k++) B(0.04, 0.04, 3.3, slat, AX1+0.07, G+k*0.64, 3.5, root, 0.005);
  B(0.4, 0.5, 3.7, doorM, AX1+0.2, G+4.5, 3.5, root, 0.03);
  [1.6, 5.4].forEach(z => B(0.18, 4.9, 0.22, trim, AX1+0.09, G, z, root, 0.02));
  // air make-up unit on the roof with duct
  B(3.0, 1.3, 1.6, paint(0xc9cbc7), -15.9, G+AH, 2.1, root, 0.04);
  for(let k=0;k<6;k++) B(0.05, 0.9, 0.06, trim, -17.1+k*0.5, G+AH+0.2, 1.27, root, 0.005);
  B(1.0, 0.8, 1.0, paint(0xb8bab6), -14.2, G+AH, 2.1, root, 0.03);
  // three exhaust stacks with team bands and rain caps
  [-17.1, -15.6, -14.1].forEach(x => {
    const z = 4.6, top = G+14.2;
    C(0.55, 0.5, paint(0xbfc1bd), x, G+AH, z, root, 12);               // curb
    C(0.38, top-(G+AH), paint(0xd2d3cf), x, G+AH, z, root, 12);
    [G+9.2, G+12.6].forEach(y => C(0.42, 0.12, steel, x, y, z, root, 12));
    C(0.4, 0.5, team, x, G+11.2, z, root, 12);
    C(0.4, 0.5, team, x, G+13.3, z, root, 12);
    for(let k=0;k<4;k++){ const a = k*PI/2; B(0.05, 0.35, 0.05, steel, x+Math.cos(a)*0.33, top, z+Math.sin(a)*0.33, root, 0.005); }
    add(new THREE.ConeGeometry(0.65, 0.35, 12), steel, x, top+0.45, z);
  });
  // stack brace frame
  B(3.2, 0.1, 0.1, steel, -15.6, G+10.8, 4.6, root, 0.01);

  // =====================================================================
  // 5. TEST TRACK  oval with ramp and fording trough
  // =====================================================================
  const TCX = -5.5, TCZ = 11.85, TL = 8, RO = 4.45, RI = 1.7, TM = (RO+RI)/2;
  ringPlate(ovalPts(TCX,TCZ,TL,RO), [ovalPts(TCX,TCZ,TL,RI).reverse()], G-0.01, G+0.04, dirt);
  plate(ovalPts(TCX,TCZ,TL,RI+0.05), G-0.01, G+0.03, grass, root, 0.01);
  // ramp on the far straight
  const RZ = TCZ + TM, RW = 2.7;
  extrude([[-5.8,G+0.04],[-1.6,G+1.65],[-0.7,G+1.65],[2.1,G+0.04]], RW, concrete, RZ, root, 0.03);
  for(let k=0;k<8;k++){ const t = (k+0.5)/8, xx = -5.8+t*4.2, yy = G+0.04+t*1.61; const r2 = add(box(0.08,0.05,RW-0.3,0.01), concD, xx, yy+0.03, RZ); r2.rotation.z = Math.atan2(1.61,4.2); }
  [-1, 1].forEach(s => {
    const zz = RZ + s*(RW/2+0.05);
    [-3.5, -1.15, 0.6].forEach(xx => { const hh = xx < -1.6 ? 0.04 + (xx+5.8)/4.2*1.61 : xx < -0.7 ? 1.65 : 0.04 + (2.1-xx)/2.8*1.61; C(0.05, hh+0.9, yellow, xx, G, zz, root, 6); });
    const r1 = add(box(4.6, 0.07, 0.07, 0.01), yellow, -3.7, G+0.95+0.8, zz); r1.rotation.z = Math.atan2(1.61,4.2);
    B(1.0, 0.07, 0.07, yellow, -1.15, G+2.55, zz, root, 0.01);
    const r3 = add(box(3.0, 0.07, 0.07, 0.01), yellow, 0.7, G+0.95+0.8, zz); r3.rotation.z = -Math.atan2(1.61,2.8);
  });
  // fording trough on the near straight
  const FZ = TCZ - TM;
  [-1, 1].forEach(s => B(5.4, 0.95, 0.25, concrete, -6.5, G, FZ + s*1.5, root, 0.03));
  B(4.95, 0.72, 2.75, water, -6.5, G, FZ, root, 0.01);
  extrude([[-11.3,G],[-9.2,G+0.95],[-9.2,G]], 3.25, concrete, FZ, root, 0.02);
  extrude([[-3.8,G],[-3.8,G+0.95],[-1.7,G]], 3.25, concrete, FZ, root, 0.02);
  [-8.2, -4.8].forEach(xx => { C(0.06, 1.6, white, xx, G, FZ+1.35, root, 6); [0.4, 0.8, 1.2].forEach(y => C(0.065, 0.12, red, xx, G+y, FZ+1.35, root, 6)); });
  // tyre barriers on the bends
  [[TCX-TL-RO-0.6, TCZ],[TCX+TL+RO+0.45, TCZ]].forEach(([cx, cz]) => {
    for(let k=-3;k<=3;k++){
      const a = k*0.3, xx = cx + (cx < TCX ? 1 : -1)*(1-Math.cos(a))*1.5, zz = cz + Math.sin(a)*3.2;
      for(let h=0;h<3;h++) C(0.36, 0.25, tyreM, xx, G+h*0.25, zz, root, 10);
      C(0.18, 0.76, dark, xx, G, zz, root, 6);
    }
  });
  // cones along the inner edge
  for(let k=0;k<7;k++){ const xx = TCX-TL+0.5+k*2.5; add(new THREE.ConeGeometry(0.14,0.45,8), paint(0xe0641c), xx, G+0.03+0.225, TCZ-RI-0.35); B(0.32,0.03,0.32,paint(0xe0641c),xx,G+0.03,TCZ-RI-0.35,root,0.005); }
  // observation stand in the infield
  {
    const sx = TCX + 2.0, sz = TCZ;
    [[-0.8,-0.8],[0.8,-0.8],[0.8,0.8],[-0.8,0.8]].forEach(([dx,dz]) => B(0.12, 2.8, 0.12, steel, sx+dx, G+0.03, sz+dz, root, 0.01));
    B(2.0, 0.15, 2.0, concD, sx, G+2.2, sz, root, 0.02);
    [-1,1].forEach(s => B(1.6, 0.06, 0.05, yellow, sx, G+3.15, sz+s*0.8, root, 0.01));
    B(2.2, 0.12, 2.2, roofM, sx, G+2.83+0.6, sz, root, 0.02);
    [[-0.8,-0.8],[0.8,-0.8],[0.8,0.8],[-0.8,0.8]].forEach(([dx,dz]) => B(0.06, 0.9, 0.06, steel, sx+dx, G+2.35+0.2, sz+dz, root, 0.01));
    // stairs
    for(let k=0;k<7;k++) B(0.3, 0.05, 0.7, steel, sx-1.2-k*0.3, G+2.1-k*0.3, sz, root, 0.005);
    [-1,1].forEach(s => { const st = add(box(2.9, 0.08, 0.05, 0.01), steel, sx-2.05, G+1.15, sz+s*0.38); st.rotation.z = -Math.atan2(2.1, 2.1); });
  }
  // vehicles on test: one JLTV in the trough, one MRAP on the bend
  jltv(-6.5, G, FZ, 0);
  mrap(TCX-TL-TM+0.2, G+0.04, TCZ, PI/2);
  jltv(-3.7, G+0.86, RZ, 0, root, {pitch: Math.atan2(1.61, 4.2)});

  // =====================================================================
  // 6. RAIL SPUR along the left edge with a flatcar
  // =====================================================================
  const RZc = -15.3, RX0 = -22, RX1 = 9.2;
  B(RX1-RX0, 0.25, 3.0, ballast, (RX0+RX1)/2, G-0.02, RZc, root, 0.05);
  for(let x=RX0+0.3; x<RX1; x+=0.62) B(0.22, 0.18, 2.5, tie, x, G+0.23, RZc, root, 0.02);
  [-0.72, 0.72].forEach(dz => { B(RX1-RX0, 0.16, 0.1, rail, (RX0+RX1)/2, G+0.41, RZc+dz, root, 0.01); B(RX1-RX0, 0.04, 0.2, rail, (RX0+RX1)/2, G+0.41, RZc+dz, root, 0.005); });
  const RTOP = G+0.57;
  // bumper stop
  B(0.6, 1.1, 2.4, paint(0x5a5d60), RX1-0.5, G+0.23, RZc, root, 0.04);
  B(0.15, 0.4, 2.0, yellow, RX1-0.85, G+0.85, RZc, root, 0.02);
  [-0.6, 0.6].forEach(dz => { C(0.15, 0.4, dark, RX1-1.1, G+0.85, RZc+dz, root, 8).rotation.z = PI/2; });
  // flatcar
  {
    const fx = -8.5, fl = 14.6, deck = RTOP + 0.95;
    [-5.2, 5.2].forEach(bx => {
      [-0.9, 0.9].forEach(ax => {
        [-0.72, 0.72].forEach(dz => add(cyl(0.42,0.42,0.12,12), steel, fx+bx+ax, RTOP+0.42, RZc+dz).rotation.x = PI/2);
        add(cyl(0.08,0.08,1.6,6), steel, fx+bx+ax, RTOP+0.42, RZc).rotation.x = PI/2;
      });
      [-0.85, 0.85].forEach(dz => B(2.6, 0.35, 0.16, dark, fx+bx, RTOP+0.3, RZc+dz, root, 0.03));
      B(0.5, 0.3, 2.2, dark, fx+bx, RTOP+0.62, RZc, root, 0.03);
    });
    B(fl, 0.3, 2.9, paint(0x6a3a28), fx, deck, RZc, root, 0.04);
    B(fl-1.0, 0.45, 0.5, paint(0x5b3022), fx, deck-0.45, RZc, root, 0.03);    // centre sill
    for(let k=0;k<12;k++) [-1,1].forEach(s => B(0.14, 0.18, 0.08, dark, fx-6.3+k*1.15, deck+0.06, RZc+s*1.48, root, 0.01));
    [-1,1].forEach(s => { B(0.3, 0.25, 0.4, dark, fx+s*(fl/2+0.15), deck-0.05, RZc, root, 0.03); B(0.3,0.08,2.4,yellow,fx+s*(fl/2-0.2),deck+0.3,RZc,root,0.01); });
    mrap(fx-3.1, deck+0.3, RZc, PI);
    jltv(fx+3.9, deck+0.3, RZc, PI);
    // tie-down chains
    [fx-5.4, fx+0.2, fx+1.2, fx+6.4].forEach(cx => [-1,1].forEach(s => { const ch = add(box(0.05,0.05,0.9,0.01), steel, cx, deck+0.6, RZc+s*1.05); ch.rotation.x = s*0.8; }));
  }

  // =====================================================================
  // 7. TRACTOR + FLATBED TRAILER on the apron with a JLTV aboard
  // =====================================================================
  const GA = G + 0.03;   // apron top
  function tractor(x, y, z, rot){
    const g = group(x, y, z); g.rotation.y = rot;
    const cab = paint(0xe8e6e0);
    wheel(g, 2.9, -1.0, 0.52, 0.32); wheel(g, 2.9, 1.0, 0.52, 0.32);
    [-1.2, -2.55].forEach(wx => [-1, 1].forEach(s => { wheel(g, wx, s*0.75, 0.52, 0.3); wheel(g, wx, s*1.08, 0.52, 0.3); }));
    [-0.45, 0.45].forEach(dz => B(6.6, 0.3, 0.16, dark, 0.3, 0.75, dz, g, 0.02));       // frame rails
    B(1.4, 0.18, 1.6, dark, -1.9, 1.05, 0, g, 0.03);                                     // fifth wheel
    // long hood, cab, sleeper-less day cab
    frustum([[1.7,-1.05],[4.1,-0.95],[4.1,0.95],[1.7,1.05]], [[1.7,-0.9],[3.95,-0.75],[3.95,0.75],[1.7,0.9]], 1.05, 2.15, cab, g);
    B(0.1, 0.9, 1.4, alu, 4.1, 1.15, 0, g, 0.02);                                         // grille
    B(0.35, 0.35, 2.5, alu, 4.2, 0.65, 0, g, 0.04);                                       // bumper
    [-0.95, 0.95].forEach(dz => { B(0.12, 0.18, 0.3, lamp, 4.0, 1.3, dz, g, 0.01); B(0.9, 0.1, 0.5, dark, 3.0, 1.45, dz*1.15, g, 0.02); });  // lights, fenders
    B(1.75, 1.9, 2.35, cab, 0.85, 1.05, 0, g, 0.06);
    B(0.06, 0.65, 2.1, glass, 1.74, 2.15, 0, g, 0.01);
    [-1, 1].forEach(s => {
      B(1.0, 0.6, 0.05, glass, 1.0, 2.15, s*1.18, g, 0.01);
      B(0.05, 0.05, 0.5, steel, 1.75, 2.4, s*1.35, g, 0.01);
      B(0.06, 0.45, 0.18, dark, 1.78, 2.25, s*1.62, g, 0.01);
      C(0.1, 2.6, alu, -0.15, 1.3, s*1.05, g, 8);                                           // stacks
      add(cyl(0.3,0.3,1.2,12), alu, 0.7, 0.85, s*1.0, g).rotation.z = PI/2;                  // fuel tanks
      B(0.6, 0.06, 0.3, steel, 1.5, 0.55, s*1.2, g, 0.01);                                   // step
      B(1.7, 0.16, 0.04, team, 0.85, 1.4, s*1.18, g, 0.005);
    });
    B(1.6, 0.12, 2.2, cab, 0.85, 2.95, 0, g, 0.03);
    [-0.6, -0.2, 0.2, 0.6].forEach(dz => B(0.1, 0.08, 0.12, paint(0xe08a1e), 1.65, 3.0, dz, g, 0.01));
    return g;
  }
  function trailer(x, y, z, rot){
    const g = group(x, y, z); g.rotation.y = rot;
    const deckM = paint(0x4d5257);
    B(12.4, 0.32, 2.6, deckM, -5.8, 1.22, 0, g, 0.04);
    [-0.5, 0.5].forEach(dz => B(11.6, 0.5, 0.18, dark, -6.0, 0.75, dz, g, 0.02));
    for(let k=0;k<11;k++) [-1, 1].forEach(s => B(0.1, 0.16, 0.06, steel, -0.6-k*1.1, 1.3, s*1.32, g, 0.01));
    [-9.8, -11.1].forEach(wx => {
      [-1, 1].forEach(s => { wheel(g, wx, s*0.72, 0.48, 0.3); wheel(g, wx, s*1.05, 0.48, 0.3); });
      add(cyl(0.07,0.07,2.4,6), steel, wx, 0.48, 0, g).rotation.x = PI/2;
    });
    [-1, 1].forEach(s => { B(0.12, 1.0, 0.12, steel, -2.6, 0.03, s*0.7, g, 0.01); B(0.3, 0.06, 0.3, steel, -2.6, 0.0, s*0.7, g, 0.01); });
    B(0.1, 0.1, 1.5, steel, -2.6, 0.6, 0, g, 0.01);
    [-0.8, 0.8].forEach(dz => B(0.06, 0.12, 0.25, red, -12.05, 1.15, dz, g, 0.01));
    B(0.1, 0.5, 2.4, dark, -12.0, 0.65, 0, g, 0.02);   // ICC bar
    [-1, 1].forEach(s => B(0.8, 0.5, 0.05, rubber, -11.9, 0.55, s*1.15, g, 0.01));  // mud flaps
    jltv(-6.3, 1.54, 0, 0, g);
    [-8.6, -4.0].forEach(cx => [-1,1].forEach(s => { const ch = add(box(0.05,0.05,0.8,0.01), steel, cx, 1.85, s*1.1, g); ch.rotation.x = s*0.7; }));
    return g;
  }
  tractor(3.2, GA, 4.4, 0);
  trailer(1.3, GA, 4.4, 0);

  // =====================================================================
  // 8. REAR YARD: containers, parts racks, forklift, transformer
  // =====================================================================
  function container(x, y0, z, rot, col){
    const g = group(x, y0, z); g.rotation.y = rot;
    B(6.06, 2.59, 2.44, col, 0, 0, 0, g, 0.03);
    for(let k=0;k<11;k++) [-1, 1].forEach(s => B(0.16, 2.3, 0.05, col, -2.6+k*0.52, 0.15, s*1.23, g, 0.01));
    [[-2.98,-1.17],[2.98,-1.17],[-2.98,1.17],[2.98,1.17]].forEach(([dx,dz]) => { B(0.18, 0.18, 0.18, dark, dx, 0, dz, g, 0.01); B(0.18, 0.18, 0.18, dark, dx, 2.41, dz, g, 0.01); });
    B(0.05, 2.4, 0.03, dark, 3.04, 0.1, 0, g, 0.005);
    [-0.85, -0.35, 0.35, 0.85].forEach(dz => B(0.06, 2.3, 0.05, steel, 3.05, 0.15, dz, g, 0.005));
    B(0.03, 0.4, 1.0, team, 3.04, 1.9, 0.5, g, 0.005);
    return g;
  }
  container(-19.9, G, -9.4, PI/2, rust);
  container(-19.9, G+2.59, -9.4, PI/2, contB);
  container(-20.3, G, 11.2, PI/2, contG);
  container(-20.3, G+2.59, 11.2, PI/2, contT);
  // pallet racks of parts behind the annex
  function rack(x, z, rot, col){
    const g = group(x, G, z); g.rotation.y = rot;
    const L = 2.7, D = 1.1, H = 4.2;
    [-L, 0, L].forEach(dx => [-D/2, D/2].forEach(dz => B(0.09, H, 0.09, col, dx, 0, dz, g, 0.01)));
    [-L, 0, L].forEach(dx => [0.6, 2.0, 3.4].forEach(y => { const br = add(box(0.04, 1.6, 0.04, 0.005), col, dx, y, 0, g); br.rotation.x = 0.7; }));
    [0.1, 1.5, 2.9].forEach((y,i) => {
      [-D/2, D/2].forEach(dz => B(2*L, 0.12, 0.08, paint(0xd8a21e), 0, y+0.12, dz, g, 0.01));
      [-L/2, L/2].forEach((dx,j) => {
        B(1.2, 0.13, 1.0, wood, dx, y+0.24, 0, g, 0.02);
        const kind = (i + j + Math.round(x)) % 3;
        if(kind === 0) [-0.3, 0.3].forEach(o => add(cyl(0.45,0.45,0.32,12), tyreM, dx+o, y+0.82, 0, g).rotation.x = PI/2);
        else if(kind === 1) { B(1.1, 0.8, 0.9, paint(0x6b6f48), dx, y+0.37, 0, g, 0.03); B(1.12, 0.06, 0.92, steel, dx, y+0.95, 0, g, 0.01); }
        else { B(1.0, 0.5, 0.8, wood, dx, y+0.37, 0, g, 0.03); B(0.9, 0.35, 0.6, paint(0x4e5a63), dx, y+0.87, 0, g, 0.02); }
      });
    });
    return g;
  }
  rack(-20.9, 3.4, PI/2, rackO);
  // pallets of crated parts on the apron by the office corner
  [[8.6,1.6],[9.9,1.6],[8.6,2.8]].forEach(([x,z],i) => {
    B(1.2, 0.14, 1.0, wood, x, GA, z, root, 0.02);
    B(1.1, 0.7, 0.9, i===1 ? paint(0x4e5a63) : wood, x, GA+0.14, z, root, 0.03);
    if(i!==2) B(1.0, 0.5, 0.8, wood, x, GA+0.84, z, root, 0.03);
  });
  // forklift
  {
    const g = group(-11.8, GA, 6.2); g.rotation.y = PI/2;
    const fk = paint(0xd9a21c);
    B(1.9, 0.8, 1.1, fk, 0, 0.25, 0, g, 0.05);
    B(0.6, 0.5, 1.0, dark, -0.8, 0.55, 0, g, 0.04);                    // counterweight
    [-0.45, 0.45].forEach(dz => { [-0.45, 0.6].forEach(dx => add(cyl(0.28,0.28,0.24,10), tyreM, dx, 0.28, dz*1.05, g).rotation.x = PI/2); });
    [[-0.5,-0.45],[-0.5,0.45],[0.55,-0.45],[0.55,0.45]].forEach(([dx,dz]) => B(0.06, 1.3, 0.06, dark, dx, 1.05, dz, g, 0.01));
    B(1.2, 0.06, 1.0, dark, 0.02, 2.35, 0, g, 0.01);
    B(0.4, 0.45, 0.5, dark, -0.15, 1.05, 0, g, 0.03);                  // seat
    [-0.3, 0.3].forEach(dz => B(0.08, 2.4, 0.08, steel, 1.0, 0.03, dz, g, 0.01));
    B(0.1, 0.5, 0.8, steel, 1.08, 0.2, 0, g, 0.01);
    [-0.25, 0.25].forEach(dz => B(1.1, 0.05, 0.1, steel, 1.6, 0.03, dz, g, 0.005));
    B(0.05, 0.7, 0.05, dark, 0.5, 1.0, 0, g, 0.005);
  }
  // pad-mounted transformer + utility pole by the rear corner
  B(1.8, 1.5, 1.4, paint(0x55704d), 11.0, G, -15.2, root, 0.04);
  B(2.2, 0.12, 1.8, concrete, 11.0, G-0.02, -15.2, root, 0.02);
  for(let k=0;k<6;k++) B(0.05, 0.9, 0.05, trim, 10.45+k*0.22, G+0.3, -14.47, root, 0.005);

  // =====================================================================
  // 9. FRONT YARD: finished-vehicle row, fuel island, staff parking
  // =====================================================================
  // row of five finished trucks, noses toward the drive
  const rowX = [8.5, 11.45, 14.4, 17.35, 20.3];
  rowX.forEach((x, i) => { if(i % 2) mrap(x, G, 12.7, PI/2); else jltv(x, G, 12.7, PI/2); });
  // stall lines and wheel stops
  [7.0, 9.95, 12.9, 15.85, 18.8].forEach(x => B(0.1, 0.012, 7.4, lineW, x, G, 12.6, root, 0));
  B(13.0, 0.012, 0.1, lineW, 13.4, G, 8.9, root, 0);
  rowX.forEach(x => B(1.6, 0.12, 0.25, concD, x, G, 16.2, root, 0.02));
  // fuel island with canopy and above-ground tank
  {
    const fx = 15.8, fz = 3.4;
    B(5.0, 0.18, 1.4, concrete, fx, G, fz, root, 0.04);
    [-1.6, 1.6].forEach(dx => {
      B(0.7, 1.6, 0.5, white, fx+dx, G+0.18, fz, root, 0.03);
      B(0.72, 0.25, 0.52, team, fx+dx, G+1.55, fz, root, 0.02);
      [-1, 1].forEach(s => { B(0.35, 0.25, 0.04, dark, fx+dx, G+1.1, fz+s*0.27, root, 0.005); add(new THREE.TorusGeometry(0.22, 0.03, 4, 10), dark, fx+dx+0.38, G+0.8, fz+s*0.1).rotation.y = PI/2; });
      [-1, 1].forEach(s => { C(0.1, 0.9, yellow, fx+dx+s*0.6, G+0.18, fz+0.55, root, 8); C(0.1, 0.9, yellow, fx+dx+s*0.6, G+0.18, fz-0.55, root, 8); });
    });
    [-2.0, 2.0].forEach(dx => B(0.3, 4.3, 0.3, white, fx+dx*0.0+dx*0.0+(dx<0?-0.2:0.2), G+0.18, fz, root, 0.03));
    B(6.0, 0.5, 4.0, white, fx, G+4.45, fz, root, 0.05);
    B(6.04, 0.25, 4.04, team, fx, G+4.6, fz, root, 0.02);
    for(let k=0;k<3;k++) B(1.2, 0.04, 0.4, lamp, fx-1.8+k*1.8, G+4.42, fz, root, 0.005);
    // diesel tank on saddles inside a containment curb
    const tx = 19.4, tz = 3.4;
    B(4.6, 0.5, 2.6, concD, tx, G, tz, root, 0.04);
    [-1.2, 1.2].forEach(dx => B(0.3, 0.5, 1.6, steel, tx+dx, G+0.5, tz, root, 0.02));
    add(cyl(0.85, 0.85, 3.8, 14), white, tx, G+1.6, tz).rotation.z = PI/2;
    [-1, 1].forEach(s => add(cyl(0.86,0.86,0.12,14), team, tx+s*1.6, G+1.6, tz).rotation.z = PI/2);
    C(0.06, 1.4, steel, tx+0.9, G+2.4, tz, root, 6); add(cyl(0.12,0.05,0.15,6), steel, tx+0.9, G+3.85, tz);
    B(0.4, 0.5, 0.4, steel, tx-0.6, G+2.4, tz, root, 0.02);
    B(0.25, 0.6, 0.6, red, tx+2.0, G+0.4, tz+1.0, root, 0.02);      // extinguisher cabinet on a post
    C(0.05, 0.45, steel, tx+2.0, G, tz+1.0, root, 6);
  }
  // staff parking in front of the office
  const stallZ = [-15.0, -12.25, -9.5, -6.75];
  [-16.4, -13.6, -10.9, -8.1, -5.4].forEach(z => B(5.0, 0.012, 0.1, lineW, 15.7, G, z, root, 0));
  stallZ.forEach(z => B(0.25, 0.12, 1.6, concD, 13.5, G, z, root, 0.02));
  function car(x, z, rot, col, kind){
    const g = group(x, G, z); g.rotation.y = rot;
    const body = paint(col);
    [1.35, -1.35].forEach(wx => [-0.78, 0.78].forEach(wz => wheel(g, wx, wz, 0.34, 0.24, 0.5)));
    if(kind === 'pickup'){
      B(5.6, 0.75, 1.95, body, 0, 0.4, 0, g, 0.06);
      B(2.1, 0.75, 1.85, body, 0.4, 1.15, 0, g, 0.08);
      B(0.05, 0.55, 1.6, glass, 1.47, 1.25, 0, g, 0.01);
      [-1,1].forEach(s => B(1.7, 0.45, 0.04, glass, 0.4, 1.32, s*0.93, g, 0.01));
      B(2.0, 0.08, 1.75, dark, -1.75, 1.15, 0, g, 0.01);
    } else if(kind === 'suv'){
      B(4.9, 0.8, 1.95, body, 0, 0.4, 0, g, 0.06);
      B(3.4, 0.75, 1.85, body, -0.45, 1.2, 0, g, 0.08);
      B(0.05, 0.55, 1.6, glass, 1.27, 1.3, 0, g, 0.01);
      [-1,1].forEach(s => B(3.0, 0.45, 0.04, glass, -0.45, 1.35, s*0.93, g, 0.01));
    } else {
      B(4.7, 0.62, 1.85, body, 0, 0.38, 0, g, 0.06);
      frustum([[-1.3,-0.88],[1.0,-0.88],[1.0,0.88],[-1.3,0.88]], [[-0.9,-0.75],[0.4,-0.75],[0.4,0.75],[-0.9,0.75]], 1.0, 1.5, body, g);
      B(0.4, 0.35, 1.5, glass, 0.72, 1.05, 0, g, 0.01);
      [-1,1].forEach(s => B(1.7, 0.32, 0.04, glass, -0.3, 1.1, s*0.86, g, 0.01));
    }
    [-0.65, 0.65].forEach(dz => { B(0.05, 0.12, 0.3, lamp, 2.38*(kind==='suv'?1.03:kind==='pickup'?1.18:1), 0.75, dz, g, 0.01); });
    [-0.7, 0.7].forEach(dz => B(0.05, 0.12, 0.25, red, -2.38*(kind==='suv'?1.03:kind==='pickup'?1.18:1), 0.8, dz, g, 0.01));
    return g;
  }
  car(15.8, -15.0, PI, carCols[0], 'pickup');
  car(15.9, -12.25, PI, carCols[1], 'sedan');
  car(15.8, -6.75, PI, carCols[3], 'suv');
  car(15.9, -9.5, PI, carCols[2], 'sedan');
  // accessible stall marking
  B(1.0, 0.012, 1.0, team, 17.8, G, -6.75, root, 0);

  // =====================================================================
  // 10. FENCE, GATE, GUARD BOOTH
  // =====================================================================
  const FX = 21.55, FZ0 = 16.55;
  function fenceRun(ax, az, bx, bz){
    const L = Math.hypot(bx-ax, bz-az), n = Math.max(1, Math.round(L/2.8)), alongX = Math.abs(bx-ax) > Math.abs(bz-az);
    const out = alongX ? [0, Math.sign(az)] : [Math.sign(ax), 0];
    for(let i=0;i<=n;i++){
      const x = ax + (bx-ax)*i/n, z = az + (bz-az)*i/n;
      C(0.05, 2.3, fenceM, x, G, z, root, 6);
      const arm = add(box(0.05, 0.5, 0.05, 0.005), fenceM, x+out[0]*0.15, G+2.45, z+out[1]*0.15); if(alongX) arm.rotation.x = out[1]*0.6; else arm.rotation.z = -out[0]*0.6;
      if(i === n) break;
      const mx = ax + (bx-ax)*(i+0.5)/n, mz = az + (bz-az)*(i+0.5)/n, sl = L/n;
      if(alongX){ B(sl, 2.1, 0.02, meshM, mx, G+0.05, mz, root, 0); add(box(sl, 0.06, 0.06, 0.005), fenceM, mx, G+2.2, mz); [2.4, 2.6].forEach(y => B(sl, 0.02, 0.02, steel, mx, G+y, mz+out[1]*(0.12+(y-2.4)*1.0), root, 0)); }
      else { B(0.02, 2.1, sl, meshM, mx, G+0.05, mz, root, 0); add(box(0.06, 0.06, sl, 0.005), fenceM, mx, G+2.2, mz); [2.4, 2.6].forEach(y => B(0.02, 0.02, sl, steel, mx+out[0]*(0.12+(y-2.4)*1.0), G+y, mz, root, 0)); }
    }
  }
  fenceRun(FX, -FZ0, FX, -5.0);        // front, left of gate
  fenceRun(FX, 1.8, FX, FZ0);          // front, right of gate
  fenceRun(FX, FZ0, -FX, FZ0);         // right side
  fenceRun(-FX, FZ0, -FX, -13.6);      // rear
  fenceRun(-FX, -FZ0, FX, -FZ0);       // left side (rail side)
  // gate posts and sliding gate leaf (open, parked behind the right fence)
  [-5.0, 1.8].forEach(z => { C(0.12, 2.6, fenceM, FX, G, z, root, 8); add(cyl(0.15,0.12,0.12,8), fenceM, FX, G+2.66, z); });
  {
    const gx = FX - 0.35, z0 = 2.2, z1 = 8.2;
    B(0.08, 0.08, z1-z0, fenceM, gx, G+0.25, (z0+z1)/2, root, 0.01);
    B(0.08, 0.08, z1-z0, fenceM, gx, G+2.0, (z0+z1)/2, root, 0.01);
    B(0.02, 1.7, z1-z0, meshM, gx, G+0.3, (z0+z1)/2, root, 0);
    for(let k=0;k<5;k++) B(0.06, 1.85, 0.06, fenceM, gx, G+0.25, z0+k*1.5, root, 0.01);
    [z0+0.5, z1-0.5].forEach(z => add(cyl(0.12,0.12,0.06,8), dark, gx, G+0.12, z).rotation.x = 0, 0);
    [z0+0.5, z1-0.5].forEach(z => C(0.12, 0.1, dark, gx, G, z, root, 8));
    B(0.3, 0.3, 0.4, dark, gx, G, 1.6+0.1, root, 0.02);   // gate operator
  }
  // rail gate in the rear fence (swung open along the fence)
  [-16.7, -13.9].forEach(z => C(0.1, 2.5, fenceM, -FX, G, z, root, 8));
  B(2.6, 0.06, 0.06, fenceM, -FX+1.3, G+2.0, -13.75, root, 0.01);
  B(2.6, 0.06, 0.06, fenceM, -FX+1.3, G+0.3, -13.75, root, 0.01);
  B(2.6, 1.7, 0.02, meshM, -FX+1.3, G+0.3, -13.75, root, 0);
  B(0.06, 1.8, 0.06, fenceM, -FX+2.55, G+0.25, -13.75, root, 0.01);
  // guard booth with boom barrier
  {
    const bx = 20.0, bz = -6.4;
    B(2.6, 0.18, 2.4, concrete, bx, G, bz, root, 0.04);
    B(1.8, 2.5, 1.8, white, bx, G+0.18, bz, root, 0.05);
    [-1, 1].forEach(s => B(1.4, 1.0, 0.05, glass, bx, G+1.25, bz+s*0.92, root, 0.01));
    B(0.05, 1.0, 1.4, glass, bx-0.92, G+1.25, bz, root, 0.01);
    B(0.05, 1.0, 1.4, glass, bx+0.92, G+1.25, bz, root, 0.01);
    B(2.3, 0.2, 2.3, trim, bx, G+2.68, bz, root, 0.03);
    B(2.34, 0.1, 2.34, team, bx, G+2.73, bz, root, 0.01);
    C(0.04, 1.0, dark, bx+0.5, G+2.88, bz+0.5, root, 4);
    // barrier
    B(0.4, 1.0, 0.4, yellow, bx-0.3, G+0.18, bz+1.5, root, 0.03);
    for(let k=0;k<6;k++) B(0.08, 0.1, 1.0, k%2 ? red : white, bx-0.3, G+1.05, bz+1.95+k*1.0, root, 0.01);
    C(0.05, 1.1, yellow, bx-0.3, G, bz+7.3, root, 6);
    // speed bump and stop bar
    B(0.5, 0.08, 6.4, yellow, 18.0, G, -1.6, root, 0.02);
    B(0.35, 0.012, 3.0, lineW, 19.0, G, -3.2, root, 0);
  }

  // =====================================================================
  // 11. SITE FURNITURE: light poles, trees, flagpole, sign, markings, utilities
  // =====================================================================
  function lightPole(x, z, h, dirs){
    C(0.3, 0.6, concD, x, G, z, root, 8);
    C(0.1, h, paint(0x7b8085), x, G+0.6, z, root, 8);
    dirs.forEach(a => {
      const dx = Math.cos(a), dz = Math.sin(a);
      const arm = add(box(1.2, 0.08, 0.08, 0.01), paint(0x7b8085), x+dx*0.6, G+0.6+h-0.15, z+dz*0.6); arm.rotation.y = -a;
      const hd = add(box(0.75, 0.14, 0.42, 0.02), dark, x+dx*1.2, G+0.6+h-0.24, z+dz*1.2); hd.rotation.y = -a;
      const lp = add(box(0.6, 0.03, 0.32, 0.005), lamp, x+dx*1.2, G+0.6+h-0.33, z+dz*1.2); lp.rotation.y = -a;
    });
  }
  lightPole(12.4, -4.6, 8.5, [0, PI]);
  lightPole(12.4, 7.4, 8.5, [0, PI/2, PI]);
  lightPole(-19.9, -13.4, 8.5, [0, -PI/2]);
  lightPole(-21.0, 6.6, 8.5, [0]);
  lightPole(7.6, 16.1, 8.5, [PI/2+PI, 0, PI]);
  lightPole(20.9, -16.0, 7.5, [PI, -PI/2+PI]);
  lightPole(-7.0, 7.1, 8.5, [PI/2, -PI/2]);
  // trees and shrubs on the street lawn and by the office
  function tree(x, z, s=1){
    C(0.14*s, 1.6*s, bark, x, G+0.08, z, root, 6);
    add(new THREE.IcosahedronGeometry(1.25*s, 0), leaf, x, G+2.4*s, z);
    add(new THREE.IcosahedronGeometry(0.95*s, 0), grassD, x+0.5*s, G+3.0*s, z-0.3*s);
    add(new THREE.IcosahedronGeometry(0.8*s, 0), leaf, x-0.4*s, G+3.3*s, z+0.35*s);
  }
  tree(20.4, -15.3, 1.0); tree(20.4, -11.4, 0.9);
  for(let k=0;k<7;k++) add(new THREE.IcosahedronGeometry(0.45, 0), k%2 ? leaf : grassD, 19.7 + (k%2)*1.2, G+0.45, -16.1+k*1.15);
  for(let k=0;k<6;k++) add(new THREE.IcosahedronGeometry(0.42, 0), k%2 ? leaf : grassD, 9.4, G+0.4, -12.6+k*0.75).scale.y = 0.8;
  // flagpole with a plain team banner
  {
    const fx = 19.2, fz = -9.0;
    C(0.5, 0.25, concrete, fx, G+0.08, fz, root, 10);
    add(cyl(0.05, 0.09, 10.0, 8), alu, fx, G+0.33+5.0, fz);
    add(new THREE.SphereGeometry(0.13, 8, 6), brassM(), fx, G+10.4, fz);
    B(0.04, 1.4, 2.3, team, fx, G+8.7, fz+1.18, root, 0.01);
    B(0.06, 0.06, 0.1, steel, fx, G+9.95, fz+0.06, root, 0.005);
  }
  function brassM(){ return mats.brass; }
  // monument sign at the entrance
  {
    const sx = 20.6, sz = -8.0+0.4;
    B(0.9, 0.5, 3.6, concD, sx, G+0.08, sz, root, 0.04);
    B(0.5, 1.6, 3.2, white, sx, G+0.58, sz, root, 0.04);
    B(0.06, 0.4, 3.0, team, sx+0.27, G+1.65, sz, root, 0.01);
    for(let k=0;k<4;k++) B(0.06, 0.28, 0.45+((k*5)%3)*0.15, trim, sx+0.27, G+1.05, sz-1.1+k*0.75, root, 0.01);
    B(0.06, 0.1, 2.4, trim, sx+0.27, G+0.85, sz, root, 0.01);
  }
  // utility pole feeding the transformer
  {
    const px = 12.9, pz = -15.3;
    C(0.16, 10.0, paint(0x6a5438), px, G, pz, root, 8);
    B(0.14, 0.14, 2.4, paint(0x6a5438), px, G+9.2, pz+0.7, root, 0.02).position.z = pz;
    [-1.0, 0, 1.0].forEach(dz => C(0.07, 0.25, paint(0x9bb0a8), px, G+9.34, pz+dz, root, 6));
    C(0.32, 0.9, paint(0x8a9094), px+0.3, G+7.4, pz, root, 10);
    B(0.12, 0.12, 0.4, steel, px+0.15, G+7.9, pz, root, 0.01).rotation.y = PI/2;
    C(0.05, 7.4, dark, px+0.22, G, pz+0.15, root, 6);  // conduit down to grade
  }
  // drive lane markings from the gate
  for(let k=0;k<6;k++) B(1.6, 0.012, 0.12, lineY, 20.0-k*2.6, G, -1.6, root, 0);
  [[15.5,-3.0],[15.5,-0.2]].forEach(([x,z],i) => { B(1.2, 0.012, 0.25, lineW, x, G, z, root, 0); const a = add(new THREE.ConeGeometry(0.35, 0.7, 3), lineW, x - (i?-0.9:0.9), G+0.006, z); a.rotation.z = i ? -PI/2 : PI/2; a.scale.z = 0.02; a.rotation.x = 0; });
  // yellow hatched safety zones in front of each yard door
  doorsZ1.forEach(c => {
    B(4.4, 0.012, 0.12, lineY, c, G+0.03, 2.6, root, 0);
    for(let k=0;k<5;k++){ const h = add(box(1.6, 0.012, 0.12, 0), lineY, c-1.7+k*0.85, G+0.036, 1.8); h.rotation.y = 0.8; }
  });
  // walkway lines along the apron
  [5.8, 6.6].forEach(z => B(21.5, 0.012, 0.1, lineY, -1.25, G+0.03, z, root, 0));
  for(let k=0;k<14;k++) B(0.4, 0.012, 0.7, lineW, -11.0+k*1.6, G+0.03, 6.2, root, 0);
  // start/finish line and marker boards on the track
  for(let k=0;k<6;k++) B(0.3, 0.012, 0.45, k%2 ? lineW : dark, -9.5, G+0.04, TCZ+RO-0.25-k*0.47, root, 0);
  [-1, 1].forEach(s => { C(0.05, 2.0, steel, -9.5, G, TCZ+(s>0?RO+0.2:RI-0.25), root, 6); B(0.05, 0.4, 0.6, team, -9.5, G+1.6, TCZ+(s>0?RO+0.2:RI-0.25), root, 0.01); });
  // dumpsters and an air compressor by the rear wall
  function dumpster(x, z, col){
    B(1.8, 1.2, 1.2, paint(col), x, G+0.12, z, root, 0.04);
    const lid = add(box(1.9, 0.08, 1.3, 0.01), dark, x, G+1.36, z); lid.rotation.x = 0.08;
    [[-0.7,-0.45],[0.7,-0.45],[-0.7,0.45],[0.7,0.45]].forEach(([dx,dz]) => C(0.08, 0.12, dark, x+dx, G, z+dz, root, 6));
    [-1,1].forEach(s => B(0.1, 0.08, 1.3, steel, x+s*0.95, G+0.9, z, root, 0.01));
  }
  dumpster(-19.8, -5.4, 0x2f5d3a);
  dumpster(-19.8, -1.0, 0x2c4f77);
  // picnic table for staff beside the office
  {
    const tx = 11.4, tz = -1.6+0.0;
    B(1.8, 0.06, 0.8, wood, tx, G+0.75, tz, root, 0.01);
    [-1, 1].forEach(s => { B(1.8, 0.05, 0.3, wood, tx, G+0.45, tz+s*0.62, root, 0.01); [-0.7, 0.7].forEach(dx => B(0.08, 0.75, 1.5, wood, tx+dx, G+0.03, tz, root, 0.01)); });
    C(0.9, 0.06, paint(0x2d6a8a), tx, G+2.1, tz, root, 10);
    C(0.04, 2.1, alu, tx, G+0.03, tz, root, 6);
  }
  // fire hydrants and a sprinkler connection
  [[12.6, 0.9],[-12.6, 7.0]].forEach(([x,z]) => { C(0.15, 0.6, red, x, G, z, root, 8); add(new THREE.SphereGeometry(0.16, 8, 4, 0, PI*2, 0, PI/2), red, x, G+0.6, z); add(cyl(0.06,0.06,0.42,6), red, x, G+0.4, z).rotation.x = PI/2; });
  B(0.3, 0.5, 0.2, red, HX1+0.1+0.0, G+0.7, 0.5, root, 0.02).position.x = HX1+0.1;
  // street signs on posts
  [[21.0, 2.2, white],[21.0, -4.6, red],[13.0, 8.4, team]].forEach(([x,z,m]) => { C(0.04, 2.4, alu, x, G, z, root, 6); B(0.05, 0.55, 0.55, m, x-0.05, G+1.8, z, root, 0.01); });
  // open bay: one vehicle rolling out of the front bay door
  jltv(HX1+1.4, GA, -1.0, 0);

  // wall-pack lights along the rail-side wall
  for(let k=0;k<5;k++){ const x = HX0+2.2+k*4.4; if(Math.abs(x+8) < 2.8) continue; B(0.4, 0.3, 0.25, dark, x, G+6.6, HZ0-0.12, root, 0.02); B(0.3, 0.05, 0.18, lamp, x, G+6.56, HZ0-0.2, root, 0.005); }
  // condensing units between the office and the rail
  [4.8, 6.6].forEach(x => {
    B(1.1, 0.9, 0.7, paint(0xc9cbc7), x, G, -13.42, root, 0.03);
    C(0.3, 0.06, dark, x, G+0.9, -13.42, root, 10);
    for(let k=0;k<3;k++) B(0.9, 0.04, 0.03, trim, x, G+0.2+k*0.22, -13.79, root, 0.005);
    C(0.04, 0.4, steel, x+0.4, G+0.9, -13.12, root, 6);
  });
  // electrical gear and conduit on the rear wall
  [-1.4, -0.4].forEach(z => { B(0.3, 1.2, 0.8, paint(0x8b9095), HX0-0.15, G+1.4, z, root, 0.02); C(0.04, HW-2.6, steel, HX0-0.1, G+2.6, z+0.25, root, 6); });
  B(0.25, 0.6, 0.5, paint(0xb2a330), HX0-0.13, G+0.5, -4.4, root, 0.02);     // gas meter
  C(0.04, 0.6, yellow, HX0-0.2, G, -4.4, root, 6);
  // bike rack by the office entrance
  for(let k=0;k<3;k++) add(new THREE.TorusGeometry(0.35, 0.03, 4, 10, PI), alu, 11.6, G+0.03, -12.6-k*0.55);

  // guard bollards around the diesel tank and jersey barriers lining the track's near side
  [[17.0,1.9],[17.0,4.9],[21.3,1.9],[21.3,4.9]].forEach(([x,z]) => { C(0.12, 1.0, yellow, x, G, z, root, 8); C(0.13, 0.08, dark, x, G+0.75, z, root, 8); });
  [-15.0, 0.6, 2.6].forEach(x => frustum([[x-0.9,6.95],[x+0.9,6.95],[x+0.9,7.33],[x-0.9,7.33]], [[x-0.9,7.08],[x+0.9,7.08],[x+0.9,7.2],[x-0.9,7.2]], G+0.03, G+0.8, concrete));
}});
