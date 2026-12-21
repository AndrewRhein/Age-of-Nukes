// Vehicle factory (standalone RTS copy): one big US defence plant building that fills its lot.
// Lot 44 m (X, front = +X) x 34 m (Z). Thin concrete pad, top at y = G.
// Sawtooth assembly hall + tall paint shop with exhaust stacks + output/finishing bay with
// big roll-up doors + three-storey office front. Heights about 1.5x real.
registerVehicle({ id:'garage-rts', name:'Vehicle factory (standalone)', nation:'United States', role:'Builds wheeled military vehicles', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const root = K.root;
  const PI = Math.PI;
  const G = 0.3;                         // top of the pad

  // ---------- materials ----------
  const concrete = paint(0xb8b3a8);
  const concD    = paint(0x9c978c);
  const clad     = paint(0xcac7be);      // hall metal cladding
  const rib      = paint(0xb3b0a6);
  const tilt     = paint(0xa7a299);      // tilt-up concrete base course
  const roofM    = paint(0x8c9298);      // standing-seam roof
  const roofL    = paint(0xd6d4cf);      // membrane / light metal
  const trim     = paint(0x5d6166);
  const alu      = M(0x9aa0a6, {roughness:0.5});
  const spandrel = paint(0x3a4047);
  const precast  = paint(0xd6cdbb);
  const doorM    = paint(0xa7abae);
  const slat     = M(0x8b8f93);
  const white    = paint(0xe4e2dc);
  const psWall   = paint(0xdcdad3);      // paint shop insulated panels
  const psRib    = paint(0xc4c2bb);
  const stackM   = paint(0xb9bcbf);
  const ductM    = paint(0xa9adb1);
  const hvacM    = paint(0xc5c7c3);
  const yellow   = paint(0xd9b326);
  const manDoorM = paint(0x6b7076);
  const {steel, dark, glass, lamp, team, red} = mats;

  // ---------- small helpers ----------
  const B = (w,h,d,mat,x,y0,z,p=root,bev=0.04) => add(box(w,h,d,bev), mat, x, y0+h/2, z, p);
  const C = (r,h,mat,x,y0,z,p=root,seg=12) => add(cyl(r,r,h,seg), mat, x, y0+h/2, z, p);
  // a wall face: plane axis ('x' = wall at x = pos, runs along z; 'z' = wall at z = pos, runs along x), outward n = +-1
  const WALL = (axis, pos, n) => ({axis, pos, n});
  // box on a wall face: u along the wall, y0 bottom, w along wall, h tall, d out from wall, off = gap from the surface
  function put(wl, u, y0, w, h, d, mat, off=0, bev=0.02){
    const o = wl.pos + wl.n*(off + d/2 - 0.01);
    return wl.axis === 'x' ? B(d, h, w, mat, o, y0, u, root, bev) : B(w, h, d, mat, u, y0, o, root, bev);
  }
  // vertical pipe on a wall face
  function pipe(wl, u, y0, len, r, mat, off=0, seg=8){
    const o = wl.pos + wl.n*(off + r - 0.01);
    return wl.axis === 'x' ? C(r, len, mat, o, y0, u, root, seg) : C(r, len, mat, u, y0, o, root, seg);
  }
  // cladding ribs; holes = [[u0,u1,yTop]] where the rib only runs above yTop (over a door)
  function ribs(wl, u0, u1, step, y0, y1, mat, holes=[]){
    for(let u=u0+step/2; u<u1-0.05; u+=step){
      const h = holes.find(o => u > o[0] && u < o[1]);
      const yb = h ? h[2] : y0;
      if(y1 - yb > 0.3) put(wl, u, yb, 0.11, y1-yb, 0.08, mat, 0, 0.01);
    }
  }
  // big sectional roll-up door with frame, coil box, light, jamb guards
  function rollDoor(wl, c, w, h, coilTeam=true, bollards=true){
    put(wl, c, G, w, h, 0.08, doorM, 0);
    for(let k=1;k<10;k++) put(wl, c, G+k*h/10-0.03, w-0.12, 0.06, 0.05, slat, 0.06, 0.005);
    [-1,1].forEach(s => {
      put(wl, c-s*0.0+s*(w/2+0.14), G, 0.28, h+0.4, 0.2, trim, 0);            // jambs
      put(wl, c+s*(w/2+0.42), G, 0.22, 1.2, 0.26, yellow, 0, 0.03);           // jamb guard
      put(wl, c+s*(w/2+0.42), G+1.2, 0.24, 0.08, 0.28, dark, 0, 0.01);
      put(wl, c+s*0.9, G+h*0.55, 1.0, 0.16, 0.05, glass, 0.06, 0.005);       // vision panel
    });
    put(wl, c, G+h, w+0.56, 0.4, 0.2, trim, 0);                                // header
    put(wl, c, G+h+0.4, w+0.4, 0.7, 0.55, doorM, 0, 0.03);                     // coil box
    if(coilTeam) put(wl, c, G+h+0.62, w+0.2, 0.26, 0.05, team, 0.54, 0.005);
    put(wl, c, G+h+1.35, 0.45, 0.3, 0.3, dark, 0);                             // wall-pack light
    put(wl, c, G+h+1.3, 0.34, 0.07, 0.24, lamp, 0.06, 0.005);
    put(wl, c+w/2+0.75, G+1.1, 0.22, 0.32, 0.12, dark, 0, 0.01);              // push-button box
    put(wl, c+w/2+0.75, G+1.25, 0.08, 0.08, 0.04, red, 0.11, 0.005);
    // rain hood over the coil box on two brackets
    put(wl, c, G+h+1.1, w+0.7, 0.12, 0.7, trim, 0, 0.02);
    [-1,1].forEach(s => put(wl, c+s*(w/2+0.2), G+h+0.75, 0.1, 0.36, 0.66, steel, 0, 0.005));
    // yellow pipe bollards guarding the jambs
    if(bollards) [-1,1].forEach(s => {
      pipe(wl, c+s*(w/2+0.98), G-0.05, 1.3, 0.14, yellow, 0.35, 10);
      pipe(wl, c+s*(w/2+0.98), G+1.25, 0.06, 0.15, dark, 0.34, 10);
    });
  }
  // personnel door with canopy and light
  function manDoor(wl, u){
    put(wl, u, G, 1.0, 2.2, 0.08, manDoorM, 0);
    put(wl, u, G, 1.24, 2.34, 0.05, trim, 0, 0.01);
    put(wl, u+0.32, G+1.0, 0.16, 0.05, 0.12, steel, 0.06, 0.005);
    put(wl, u, G+2.6, 1.6, 0.1, 1.0, trim, 0, 0.02);
    [-0.7, 0.7].forEach(d => { const s = put(wl, u+d, G+2.25, 0.06, 0.06, 0.9, steel, 0, 0.005); });
    put(wl, u, G+2.38, 0.24, 0.18, 0.16, lamp, 0, 0.01);
    put(wl, u, G-0.04, 1.5, 0.16, 1.0, concD, 0, 0.02);
  }
  // punched window with frame, sill and mullion
  function win(wl, u, y0, w, h, sillMat=precast){
    put(wl, u, y0, w, h, 0.1, glass, 0, 0.01);
    put(wl, u, y0-0.12, w+0.2, 0.12, 0.2, sillMat, 0, 0.01);
    put(wl, u, y0+h, w+0.15, 0.12, 0.11, trim, 0, 0.01);
    put(wl, u, y0, 0.07, h, 0.13, alu, 0, 0.005);
    put(wl, u-w/2-0.03, y0, 0.07, h, 0.13, alu, 0, 0.005);
    put(wl, u+w/2+0.03, y0, 0.07, h, 0.13, alu, 0, 0.005);
  }
  // fixed ladder with stand-off brackets and an optional safety cage
  function ladder(wl, u, y0, y1, cage=true){
    const off = 0.18;
    [-0.25, 0.25].forEach(d => put(wl, u+d, y0, 0.06, y1-y0+1.0, 0.06, steel, off, 0.005));
    for(let y=y0+0.3; y<y1+0.8; y+=0.3) put(wl, u, y, 0.5, 0.04, 0.04, steel, off+0.01, 0.005);
    for(let y=y0+0.6; y<y1; y+=2.0) [-0.25, 0.25].forEach(d => put(wl, u+d, y, 0.05, 0.05, off+0.03, steel, 0, 0.005));
    if(cage){
      for(let y=y0+2.4; y<y1+0.8; y+=1.0){
        put(wl, u, y, 0.8, 0.05, 0.05, steel, off+0.75, 0.005);
        [-0.4, 0.4].forEach(d => put(wl, u+d, y, 0.05, 0.05, 0.8, steel, off, 0.005));
      }
      [-0.4, 0, 0.4].forEach(d => put(wl, u+d, y0+2.4, 0.04, y1-y0-1.6, 0.04, steel, d === 0 ? off+0.76 : off+0.4, 0.005));
    }
  }
  // tilt-up base course panel joints with anchor bolts, skipping door openings [[u0,u1]]
  function joints(wl, u0, u1, step, skips=[]){
    for(let u=u0+step; u<u1-1; u+=step){
      if(skips.some(([a,b]) => u > a-0.4 && u < b+0.4)) continue;
      put(wl, u, G, 0.06, 2.0, 0.1, concD, 0, 0.005);
      [0.5, 1.5].forEach(y => [-0.25, 0.25].forEach(d => put(wl, u+d, G+y, 0.08, 0.08, 0.1, steel, 0, 0.005)));
    }
  }
  // hollow parapet: four walls around an outer rectangle, with coping strips on top
  function parapet(cx, cz, L, W, y0, h, t, mat, cop=trim){
    B(L, h, t, mat, cx, y0, cz-W/2+t/2, root, 0.02); B(L, h, t, mat, cx, y0, cz+W/2-t/2, root, 0.02);
    B(t, h, W-2*t+0.02, mat, cx-L/2+t/2, y0, cz, root, 0.02); B(t, h, W-2*t+0.02, mat, cx+L/2-t/2, y0, cz, root, 0.02);
    const c = t+0.12;
    B(L+0.12, 0.13, c, cop, cx, y0+h, cz-W/2+t/2-0.0, root, 0.02); B(L+0.12, 0.13, c, cop, cx, y0+h, cz+W/2-t/2, root, 0.02);
    B(c, 0.13, W-2*c+0.14, cop, cx-L/2+t/2, y0+h, cz, root, 0.02); B(c, 0.13, W-2*c+0.14, cop, cx+L/2-t/2, y0+h, cz, root, 0.02);
  }
  // straight guard rail with posts (y0 = deck top)
  function railing(x0, z0, x1, z1, y0, h=1.1, mat=yellow){
    const L = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(L/1.5));
    const ang = Math.atan2(z1-z0, x1-x0);
    for(let i=0;i<=n;i++){ const t = i/n; B(0.06, h, 0.06, mat, x0+(x1-x0)*t, y0, z0+(z1-z0)*t, root, 0.005); }
    [h-0.04, h*0.5].forEach(yy => { const r = B(L, 0.05, 0.05, mat, (x0+x1)/2, y0+yy, (z0+z1)/2, root, 0.005); r.rotation.y = -ang; });
  }
  // rooftop packaged HVAC unit (y0 = roof top), long side along X
  function hvac(x, z, y0, rot=0){
    const g = group(x, y0, z); g.rotation.y = rot;
    B(2.6, 0.2, 1.6, steel, 0, 0, 0, g, 0.02);                    // curb
    B(2.4, 1.25, 1.4, hvacM, 0, 0.2, 0, g, 0.04);
    [-0.55, 0.55].forEach(dx => { C(0.44, 0.12, dark, dx, 1.45, 0, g, 12); C(0.06, 0.16, steel, dx, 1.5, 0, g, 6); });
    for(let k=0;k<6;k++) B(0.04, 0.85, 0.05, trim, -1.0+k*0.4, 0.38, 0.71, g, 0.005);
    for(let k=0;k<6;k++) B(0.04, 0.85, 0.05, trim, -1.0+k*0.4, 0.38, -0.71, g, 0.005);
    B(0.5, 0.5, 0.5, paint(0xb5b7b3), -1.4, 0, 0, g, 0.02);       // duct drop
    B(0.06, 0.5, 0.36, dark, 1.21, 0.5, 0, g, 0.01);              // access panel
  }
  // mushroom / gravity roof vent (y0 = roof top)
  function roofVent(x, z, y0, r=0.35){
    C(r*0.9, 0.12, steel, x, y0, z, root, 10);
    C(r*0.6, 0.6, roofL, x, y0+0.1, z, root, 10);
    add(cyl(r*1.15, r*0.7, 0.22, 10), trim, x, y0+0.8, z);
  }

  // =====================================================================
  // 1. PAD (thin slab right under the building)
  // =====================================================================
  B(44, G, 34, concrete, 0, 0, 0, root, 0.04);
  B(44.04, 0.08, 34.04, concD, 0, 0, 0, root, 0.02);               // edge kerb line at the base
  // door aprons with yellow safety lines at the output doors
  B(6.6, 0.03, 0.18, yellow, 15.0+0.0, G-0.01, -1.0+0.1, root, 0.005);

  // =====================================================================
  // 2. ASSEMBLY HALL  x -21..14, z -16..5, walls 15 m, sawtooth roof to ~20 m
  // =====================================================================
  const HX0 = -20.5, HX1 = 14, HZ0 = -16, HZ1 = 5, HW = 15;
  const hcx = (HX0+HX1)/2, hcz = (HZ0+HZ1)/2, hl = HX1-HX0, hw = HZ1-HZ0;
  B(hl, HW, hw, clad, hcx, G, hcz, root, 0.06);
  B(hl+0.14, 2.0, hw+0.14, tilt, hcx, G, hcz, root, 0.03);       // tilt-up base course
  B(hl+0.26, 0.4, hw+0.26, trim, hcx, G+HW-0.25, hcz, root, 0.03); // eave trim
  B(hl+0.2, 0.14, hw+0.2, trim, hcx, G+2.0, hcz, root, 0.02);     // base course cap
  const hS = WALL('z', HZ0, -1), hN = WALL('z', HZ1, 1), hW = WALL('x', HX0, -1), hE = WALL('x', HX1, 1);

  // ---- sawtooth roof: 7 teeth, ridges along Z, glazed vertical faces look toward +X ----
  const NT = 7, TW = hl/NT, RT = G+HW+0.15, RH = 4.6;
  const SA = Math.atan2(RH-0.12, TW-0.65), SL = Math.hypot(RH-0.12, TW-0.65);
  for(let i=0;i<NT;i++){
    const x0 = HX0 + i*TW, x1 = x0 + TW;
    extrude([[x0,RT],[x1,RT],[x1,RT+RH],[x1-0.5,RT+RH],[x0+0.15,RT+0.12]], hw, roofM, hcz, root, 0.04);
    // north-light glazing on the vertical face
    B(0.06, RH-0.9, hw-0.8, glass, x1+0.03, RT+0.5, hcz, root, 0.01);
    for(let k=0;k<=18;k++) B(0.1, RH-0.75, 0.09, alu, x1+0.05, RT+0.42, HZ0+0.4+k*(hw-0.8)/18, root, 0.01);
    [RT+0.42, RT+RH*0.3, RT+RH/2, RT+RH*0.7, RT+RH-0.36].forEach(y => B(0.12, 0.08, hw-0.7, alu, x1+0.06, y, hcz, root, 0.01));
    B(0.7, 0.12, hw+0.12, trim, x1-0.25, RT+RH-0.03, hcz, root, 0.02);    // ridge cap
    // standing seams down the slope
    const mx = (x0+0.15 + x1-0.5)/2, my = (RT+0.12 + RT+RH)/2;
    const nx = -Math.sin(SA), ny = Math.cos(SA);
    for(let k=0;k<22;k++){
      const s = add(box(SL-0.1, 0.06, 0.06, 0.01), steel, mx+nx*0.03, my+ny*0.03, HZ0+0.6+k*(hw-1.2)/21);
      s.rotation.z = SA;
    }
    // gable-end team bands following the slope, both ends of the hall
    [HZ0-0.03, HZ1+0.03].forEach(z => {
      const t = add(box(SL*0.78, 0.45, 0.06, 0.01), team, mx+nx*0.3, my+ny*0.3-0.75, z); t.rotation.z = SA;
      const e = add(box(SL, 0.12, 0.08, 0.01), trim, mx+nx*0.06, my+ny*0.06, z); e.rotation.z = SA;   // rake trim
    });
    // roof exhaust fans on the slope
    [HZ0+4, hcz, HZ1-4].forEach((z,j) => {
      const f = group(mx, my, z); f.rotation.z = SA;
      add(cyl(0.55,0.6,0.6,12), roofL, 0, 0.3, 0, f);
      add(cyl(0.75,0.55,0.22,12), trim, 0, 0.7, 0, f);
      add(cyl(0.14,0.14,0.14,6), steel, 0, 0.88, 0, f);
    });
  }
  // valley gutters with outlets and downpipes on both gable ends
  const sDoorsA = [[-12, 5.0, 7.0], [3, 5.0, 7.0]];
  for(let i=1;i<NT;i++){
    const x = HX0 + i*TW + 0.12;
    B(0.26, 0.16, hw+0.36, trim, x, RT-0.03, hcz, root, 0.02);
    // -Z gable downpipes (free wall), +Z side only above the low annexes
    // a downpipe that would cross a roll-up door jogs sideways above the coil box
    const d = sDoorsA.find(([c,w]) => Math.abs(x-c) < w/2+1.0);
    const xs = d ? d[0] + d[1]/2 + 1.05 : x, yj = G+8.55;
    put(hS, x, G+HW-0.3, 0.2, 0.2, 0.4, trim, 0, 0.02);
    if(d){
      pipe(hS, x, yj, G+HW-0.3-yj, 0.11, trim);
      pipe(hS, xs, G+2.0, yj+0.2-G-2.0, 0.11, trim);
      put(hS, (x+xs)/2, yj, Math.abs(xs-x)+0.22, 0.22, 0.22, trim, 0, 0.02);
    } else pipe(hS, x, G+2.0, HW-1.7, 0.11, trim);
    put(hS, xs, G+1.7, 0.36, 0.3, 0.26, trim, 0, 0.02);
    for(let y=G+4; y<G+HW-1; y+=3.5) put(hS, (d && y < yj) ? xs : x, y, 0.3, 0.06, 0.24, steel, 0, 0.005);
  }

  // ---- -Z long wall (rear side): ribs, ribbon windows, doors, team band ----
  const sDoors = sDoorsA;
  const sMan = [-17.5, -6.5, 8.5, 11.5];
  ribs(hS, HX0, HX1, 1.0, G+2.15, G+HW-0.3, rib,
    sDoors.map(([c,w,h]) => [c-w/2-0.45, c+w/2+0.45, G+h+1.2]).concat(sMan.map(c => [c-0.7, c+0.7, G+2.7])));
  sDoors.forEach(([c,w,h]) => rollDoor(hS, c, w, h));
  sMan.forEach(c => manDoor(hS, c));
  // two ribbons of high windows
  for(let k=0;k<11;k++){
    const x = HX0 + 1.6 + k*3.15;
    [9.3, 11.6].forEach(y => {
      put(hS, x, G+y, 2.3, 1.1, 0.12, glass, 0, 0.01);
      put(hS, x, G+y-0.1, 2.5, 0.1, 0.22, alu, 0, 0.01);
      put(hS, x, G+y+1.1, 2.5, 0.08, 0.16, alu, 0, 0.01);
      put(hS, x, G+y, 0.07, 1.1, 0.16, alu, 0, 0.005);
    });
  }
  // segmented team band just under the eave
  for(let k=0;k<13;k++) put(hS, HX0+1.4+k*2.66, G+13.2, 2.3, 0.8, 0.14, team, 0, 0.01);
  // base course panel joints and anchor bolts
  joints(hS, HX0, HX1, 3, sDoors.map(([c,w]) => [c-w/2-0.6, c+w/2+0.9]).concat(sMan.map(c => [c-0.8, c+0.8])));
  // wall-pack lights along the wall
  [-15, -9, -3, 6, 12].forEach(x => { put(hS, x, G+5.2, 0.45, 0.32, 0.32, dark, 0); put(hS, x, G+5.15, 0.34, 0.07, 0.26, lamp, 0.06, 0.005); });

  // ---- -X rear gable: ribs, caged ladder to the roof, louvres, door ----
  ribs(hW, HZ0, HZ1, 1.0, G+2.15, G+HW-0.3, rib, [[-9.2, -7.8, G+2.7], [-2.9, 0.9, G+HW]]);
  manDoor(hW, -8.5);
  ladder(hW, -1.0, G+0.4, G+HW+0.2);
  [-13.5, -4.5, 2.6].forEach(z => {
    put(hW, z, G+8.5, 1.9, 1.9, 0.22, trim, 0, 0.02);
    for(let k=0;k<6;k++) put(hW, z, G+8.65+k*0.28, 1.75, 0.06, 0.14, steel, 0.2, 0.005);
  });
  for(let k=0;k<6;k++) put(hW, HZ0+2+k*3.4, G+12.6, 2.6, 0.8, 0.14, team, 0, 0.01);
  for(let z=HZ0+3; z<HZ1-1; z+=3) put(hW, z, G, 0.06, 2.0, 0.1, concD, 0, 0.005);

  // ---- +X front end of the hall between office and finishing bay: main output door ----
  ribs(hE, -1, HZ1, 1.0, G+2.15, G+HW-0.3, rib, [[-0.2, 4.6, G+8.6]]);
  rollDoor(hE, 2.2, 5.0, 7.2, true, false);
  // sign panel high on the hall end above the office
  put(hE, -8.5, G+12.95, 13.6, 2.0, 0.16, white, 0, 0.03);
  put(hE, -8.5, G+13.25, 13.0, 0.5, 0.06, team, 0.15, 0.01);
  for(let k=0;k<7;k++) put(hE, -14.2+k*1.9, G+13.95, 0.9+((k*5)%3)*0.35, 0.4, 0.06, trim, 0.15, 0.01);

  // ---- exposed strip of the +Z wall above the finishing bay ----
  ribs(hN, -7, HX1, 1.0, G+12.4, G+HW-0.3, rib);
  for(let k=0;k<7;k++) put(hN, -5.4+k*2.85, G+13.3, 2.4, 0.7, 0.14, team, 0, 0.01);

  // =====================================================================
  // 3. PAINT SHOP  x -21..-7, z 5..16.5, 23 m tall, exhaust stacks to ~33 m
  // =====================================================================
  const PX0 = -20.5, PX1 = -7, PZ0 = HZ1, PZ1 = 15.6, PH = 23;
  const pcx = (PX0+PX1)/2, pcz = (PZ0+PZ1)/2, PT = G+PH;
  B(PX1-PX0, PH, PZ1-PZ0, psWall, pcx, G, pcz, root, 0.06);
  B(PX1-PX0+0.14, 2.0, PZ1-PZ0+0.14, tilt, pcx, G, pcz, root, 0.03);
  parapet(pcx, pcz, PX1-PX0+0.24, PZ1-PZ0+0.24, PT-0.05, 0.95, 0.34, psWall);
  const pN = WALL('z', PZ1, 1), pW = WALL('x', PX0, -1), pE = WALL('x', PX1, 1);
  // insulated panel ribs and belt bands
  ribs(pN, PX0, PX1, 0.9, G+2.15, PT, psRib, [[-19.6, -17.4, G+2.7], [-13.6, -9.0, G+7.4]]);
  ribs(pW, PZ0, PZ1, 0.9, G+2.15, PT, psRib, [[8.4, 13.2, G+PH]]);
  ribs(pE, PZ0, PZ1, 0.9, G+12.45, PT, psRib);
  [8.0, 16.0].forEach(y => {
    put(pN, pcx, G+y, PX1-PX0+0.1, 0.3, 0.16, trim, 0, 0.02);
    put(pW, pcz, G+y, PZ1-PZ0+0.1, 0.3, 0.16, trim, 0, 0.02);
    if(y > 12) put(pE, pcz, G+y, PZ1-PZ0+0.1, 0.3, 0.16, trim, 0, 0.02);
  });
  // team bands near the top, all three exposed faces
  for(let k=0;k<5;k++) put(pN, PX0+1.5+k*2.75, G+20.2, 2.4, 1.1, 0.16, team, 0, 0.01);
  for(let k=0;k<4;k++) put(pW, PZ0+1.5+k*2.85, G+20.2, 2.4, 1.1, 0.16, team, 0, 0.01);
  for(let k=0;k<4;k++) put(pE, PZ0+1.5+k*2.85, G+20.2, 2.4, 1.1, 0.16, team, 0, 0.01);
  // booth entry door, man door, small high windows
  rollDoor(pN, -11.3, 3.8, 5.0, false);
  manDoor(pN, -18.5);
  [-17.6, -15.0, -12.4, -9.8].forEach(x => [11.5, 14.5, 17.5].forEach(y => win(pN, x, G+y, 1.3, 1.0)));
  // external supply-air ducts down the +Z face into the wall, with brackets
  [-19.8, -8.4].forEach(x => {
    put(pN, x, G+9.0, 1.2, PH-8.6, 1.2, ductM, 0.1, 0.03);
    for(let y=G+10; y<PT-0.5; y+=2.4){
      put(pN, x, y, 1.34, 0.12, 1.34, trim, 0.03, 0.01);
      put(pN, x, y-0.4, 0.12, 0.35, 0.16, steel, 0, 0.005);
    }
    put(pN, x, G+8.4, 1.5, 0.7, 1.4, ductM, 0.0, 0.03);        // boot into the wall
    put(pN, x, PT+0.8, 1.2, 1.15, 1.2, ductM, 0.1, 0.03);      // up to the parapet
    B(1.2, 1.0, 1.7, ductM, x, PT+0.95, PZ1+0.45, root, 0.03);    // and over it into the roof
    B(1.34, 1.14, 0.12, trim, x, PT+0.88, PZ1-0.4, root, 0.01);
  });
  // caged ladder up the -X face
  ladder(pW, 15.0, G+0.4, PT+0.6);
  // stair tower (exterior) on the -X face: landing platforms with railings
  {
    const wl = pW;
    for(let y=G+4; y<PT; y+=4.6){
      put(wl, 10.8, y, 4.6, 0.18, 1.5, steel, 0, 0.01);                       // landing
      for(let k=0;k<5;k++) put(wl, 8.6+k*1.1, y+0.18, 0.06, 1.1, 0.06, yellow, 1.42, 0.005);
      put(wl, 10.8, y+1.24, 4.6, 0.05, 0.05, yellow, 1.42, 0.005);
      put(wl, 10.8, y+0.7, 4.6, 0.05, 0.05, yellow, 1.42, 0.005);
      [8.55, 13.05].forEach(z => put(wl, z, y-0.9, 0.12, 0.9, 0.12, steel, 0.4, 0.01));   // knee brace
      [8.55, 13.05].forEach(z => put(wl, z, y-0.6, 0.12, 0.12, 1.2, steel, 0.0, 0.01));
      if(y+4.6 < PT){
        // stair flight between landings
        const st = group(wl.pos - 0.8, y + 2.39, 10.8);
        [-0.58, 0.58].forEach(dx => { const s = add(box(0.08, 0.25, 5.4, 0.01), steel, dx, 0, 0, st); s.rotation.x = -Math.atan2(4.4, 4.2); });
        for(let k=0;k<14;k++){ const t = add(box(1.1, 0.05, 0.3, 0.005), steel, 0, 0, 0, st); t.position.set(0, -2.1+k*0.31, -2.0+k*0.3); }
        put(wl, 10.8, y+0.18, 0.08, 4.42, 0.08, steel, 1.32, 0.005);              // stair post
      }
    }
    put(wl, 8.9, G-0.02, 2.2, 0.2, 1.5, concD, 0, 0.02);
    { // first flight from the ground up to the lowest landing
      const st = group(wl.pos - 0.8, G + 2.3, 10.8);
      [-0.58, 0.58].forEach(dx => { const s = add(box(0.08, 0.25, 5.4, 0.01), steel, dx, -0.02, -0.07, st); s.rotation.x = -Math.atan2(4.4, 4.2); });
      for(let k=0;k<13;k++){ const t = add(box(1.1, 0.05, 0.3, 0.005), steel, 0, 0, 0, st); t.position.set(0, -2.1+k*0.31, -2.0+k*0.3); }
    }
    [8.55, 13.05].forEach(z => put(wl, z, G, 0.14, PH-0.6, 0.14, steel, 1.35, 0.01));   // tower columns
  }
  // ---- paint shop roof: air houses, ducts, exhaust stacks, catwalk ----
  B(PX1-PX0-0.4, 0.06, PZ1-PZ0-0.4, roofL, pcx, PT-0.02, pcz, root, 0.01);
  const RF = PT + 0.04;
  // two air make-up / filter houses
  [[-17.6, 9.0], [-10.6, 9.0]].forEach(([x,z]) => {
    B(5.2, 0.3, 3.2, steel, x, RF, z, root, 0.02);
    B(5.0, 3.0, 3.0, hvacM, x, RF+0.3, z, root, 0.05);
    B(5.2, 0.16, 3.2, trim, x, RF+3.3, z, root, 0.02);
    for(let k=0;k<9;k++) B(4.6, 0.06, 0.08, steel, x, RF+0.6+k*0.28, z-1.53, root, 0.005);   // louvres
    B(4.8, 0.1, 0.12, trim, x, RF+0.5, z-1.54, root, 0.01);
    [-1.6, 1.6].forEach(dx => B(0.06, 2.0, 0.9, dark, x+dx, RF+0.7, z+1.52, root, 0.01));   // access doors
    [-1.2, 1.2].forEach(dx => { C(0.6, 0.14, dark, x+dx, RF+3.42, z, root, 12); C(0.08, 0.2, steel, x+dx, RF+3.5, z, root, 6); });
    B(1.0, 1.0, 1.4, ductM, x, RF+1.0, z+2.1, root, 0.03);                 // duct to the stacks
  });
  // three exhaust stacks in a row along the +Z edge
  const SR = 0.85, SH = 10.5;
  const stackX = [-18.8, -14.0, -9.2], stackZ = 13.6;
  stackX.forEach((x,i) => {
    C(1.3, 0.5, steel, x, RF, stackZ, root, 14);                           // base flange
    C(1.05, 1.6, stackM, x, RF+0.5, stackZ, root, 14);                     // transition
    C(SR, SH, stackM, x, RF+2.0, stackZ, root, 14);
    for(let k=0;k<5;k++) C(SR+0.07, 0.16, trim, x, RF+3.2+k*1.9, stackZ, root, 14);   // stiffener rings
    C(SR+0.09, 0.9, team, x, RF+SH-0.4, stackZ, root, 14);                 // team ring near the top
    add(cyl(SR+0.18, SR+0.02, 0.35, 14), trim, x, RF+2.0+SH+0.17, stackZ); // lip
    C(SR*0.55, 0.3, dark, x, RF+2.0+SH+0.3, stackZ, root, 12);             // soot opening
    // guy brackets
    [-1, 1].forEach(s => { const g = B(0.12, 0.12, 1.2, steel, x, RF+0.5, stackZ+s*1.3, root, 0.01); });
    // ducts from the air houses into each stack
    B(0.9, 0.9, stackZ - 10.6 - SR*0.6, ductM, x, RF+1.0, (10.6+stackZ-SR*0.6)/2+0.5, root, 0.03);
    // sample port platform
    C(SR+0.65, 0.12, steel, x, RF+7.0, stackZ, root, 14);
    for(let k=0;k<8;k++){ const a = k/8*2*PI; B(0.05, 1.0, 0.05, yellow, x+Math.cos(a)*(SR+0.6), RF+7.12, stackZ+Math.sin(a)*(SR+0.6), root, 0.005); }
    add(new THREE.TorusGeometry(SR+0.6, 0.035, 4, 16), yellow, x, RF+8.1, stackZ).rotation.x = PI/2;
    // ladder up the stack's -Z side
    [-0.22, 0.22].forEach(d => B(0.05, 7.1, 0.05, steel, x+d, RF+0.5, stackZ-SR-0.18, root, 0.005));
    for(let y=RF+0.8; y<RF+7.4; y+=0.32) B(0.44, 0.04, 0.04, steel, x, y, stackZ-SR-0.18, root, 0.005);
    [2.5, 5.0].forEach(y => B(0.05, 0.05, 0.2, steel, x, RF+y, stackZ-SR-0.08, root, 0.005));
    // aircraft warning light on the lip
    C(0.08, 0.18, red, x+SR+0.1, RF+2.0+SH+0.35, stackZ, root, 6);
  });
  // roof edge guard rail along the -X and +X sides of the paint shop roof
  railing(PX0+0.05, PZ0+0.3, PX0+0.05, PZ1-0.3, PT+1.03, 1.0);
  railing(PX1-0.05, PZ0+0.3, PX1-0.05, PZ1-0.3, PT+1.03, 1.0);
  roofVent(-13.9, 6.0, RF); roofVent(-20.0, 6.2, RF); roofVent(-8.0, 6.2, RF);
  B(1.0, 0.4, 1.0, trim, -14.0, RF, 10.2, root, 0.02);                       // roof hatch
  // =====================================================================
  // 4. FINISHING / OUTPUT BAY  x -7..17, z 5..16.5, 12 m, roll-up doors on +Z and +X
  // =====================================================================
  const FX0 = PX1, FX1 = 20.5, FZ0 = HZ1, FZ1 = 15.6, FH = 12;
  const fcx = (FX0+FX1)/2, fcz = (FZ0+FZ1)/2, FT = G+FH;
  B(FX1-FX0, FH, FZ1-FZ0, clad, fcx, G, fcz, root, 0.06);
  B(FX1-FX0+0.14, 2.0, FZ1-FZ0+0.14, tilt, fcx, G, fcz, root, 0.03);
  B(FX1-FX0+0.12, 0.14, FZ1-FZ0+0.2, trim, fcx, G+2.0, fcz, root, 0.02);
  parapet(fcx, fcz, FX1-FX0+0.2, FZ1-FZ0+0.2, FT-0.05, 0.75, 0.3, clad);
  const fN = WALL('z', FZ1, 1), fE = WALL('x', FX1, 1), fS = WALL('z', FZ0, -1);
  const nDoors = [-1.5, 5.0, 11.5];
  ribs(fN, FX0, FX1, 1.0, G+2.15, FT, rib, nDoors.map(c => [c-3.0, c+3.0, G+8.8]).concat([[17.1, 18.5, G+2.7]]));
  manDoor(fN, 17.8);
  nDoors.forEach(c => rollDoor(fN, c, 5.0, 7.2));
  const eDoors = [7.75, 12.6];
  ribs(fE, FZ0, FZ1, 1.0, G+2.15, FT, rib, eDoors.map(c => [c-2.75, c+2.75, G+8.8]));
  eDoors.forEach(c => rollDoor(fE, c, 4.2, 7.2));
  // team band segments under the parapet on +Z and +X
  for(let k=0;k<9;k++) put(fN, FX0+1.5+k*3.0, G+10.3, 2.6, 0.8, 0.14, team, 0, 0.01);
  for(let k=0;k<4;k++) put(fE, FZ0+1.4+k*2.65, G+10.3, 2.4, 0.8, 0.14, team, 0, 0.01);
  // base course joints, downpipes, lights
  joints(fN, FX0, FX1, 3, nDoors.map(c => [c-3.1, c+3.1]).concat([[17.0, 18.6]]));
  joints(fE, FZ0, FZ1, 2.4, eDoors.map(c => [c-2.8, c+2.8]));
  [-5.4, 8.25, 15.6, 19.9].forEach(x => {
    pipe(fN, x, G+0.3, FH-0.2, 0.11, trim);
    put(fN, x, FT-0.3, 0.3, 0.3, 0.45, trim, 0, 0.02);
    for(let y=G+3; y<FT-1; y+=3) put(fN, x, y, 0.3, 0.06, 0.26, steel, 0, 0.005);
  });
  // short exposed strip of the bay's -Z wall in front of the hall (x 14..17)
  ribs(fS, HX1, FX1, 1.0, G+2.15, FT, rib);
  // roof: membrane, skylights, HVAC, vents, ladder
  B(FX1-FX0-0.3, 0.06, FZ1-FZ0-0.3, roofL, fcx, FT-0.02, fcz, root, 0.01);
  const FR = FT + 0.04;
  for(let i=0;i<6;i++) [8.0, 13.2].forEach(z => {
    const x = -3.4 + i*4.4;
    B(2.2, 0.35, 1.4, trim, x, FR, z, root, 0.03);
    B(2.0, 0.25, 1.2, glass, x, FR+0.35, z, root, 0.08);
  });
  hvac(-0.8+0.0, 10.75, FR); hvac(7.8, 10.75, FR); hvac(18.4, 7.9, FR, PI/2);
  roofVent(3.6, 10.75, FR); roofVent(12.0, 10.75, FR); roofVent(16.6, 10.75, FR); roofVent(19.4, 14.2, FR);
  // electrical conduit / gas line running along the roof
  B(FX1-FX0-2, 0.14, 0.14, yellow, fcx, FR+0.3, 14.95, root, 0.01);
  for(let x=FX0+1.5; x<FX1-1; x+=2.5) B(0.2, 0.3, 0.3, steel, x, FR, 14.95, root, 0.01);
  ladder(fE, 6.5-1.0+0.0, G+9.0, FT, false);

  // =====================================================================
  // 5. OFFICE FRONT  x 14..21, z -16..-1, 3 storeys, 12 m
  // =====================================================================
  const OX0 = HX1, OX1 = 20.5, OZ0 = HZ0, OZ1 = -1, OH = 12;
  const ocx = (OX0+OX1)/2, ocz = (OZ0+OZ1)/2, OT = G+OH;
  B(OX1-OX0, OH, OZ1-OZ0, precast, ocx, G, ocz, root, 0.05);
  parapet(ocx, ocz, OX1-OX0+0.2, OZ1-OZ0+0.2, OT-0.05, 0.85, 0.3, precast);
  const oE = WALL('x', OX1, 1), oS = WALL('z', OZ0, -1), oN = WALL('z', OZ1, 1);
  // glass curtain wall on the front, three storeys
  put(oE, ocz, G+0.3, 13.2, 11.0, 0.08, glass, 0);
  for(let k=0;k<=12;k++) put(oE, OZ0+0.9+k*1.1, G+0.28, 0.1, 11.05, 0.14, alu, 0, 0.005);
  [0.3, 2.4, 3.9, 6.4, 7.9, 10.4, 11.25].forEach(y => put(oE, ocz, G+y, 13.3, 0.09, 0.14, alu, 0, 0.005));
  [3.95, 7.95].forEach(y => put(oE, ocz, G+y, 13.3, 0.9, 0.12, spandrel, 0, 0.01));
  put(oE, ocz, OT+0.15, 14.6, 0.5, 0.06, team, 0.1, 0.01);                  // team fascia band
  put(oS, ocx, OT+0.15, 6.6, 0.5, 0.06, team, 0.1, 0.01);
  put(oN, ocx, OT+0.15, 6.6, 0.5, 0.06, team, 0.1, 0.01);
  // entrance canopy and doors
  put(oE, -8.5, G+3.2, 4.4, 0.32, 1.45, white, 0, 0.03);
  put(oE, -8.5, G+3.32, 4.44, 0.14, 0.06, team, 1.43, 0.01);
  [-10.4, -6.6].forEach(z => { put(oE, z, G+3.52, 0.1, 0.1, 1.3, steel, 0, 0.005); put(oE, z, G+3.6, 0.08, 1.0, 0.08, steel, 1.2, 0.005); });
  put(oE, -8.5, G, 2.4, 2.5, 0.1, dark, 0.02);
  [-9.0, -8.0].forEach(z => put(oE, z, G, 0.9, 2.25, 0.06, glass, 0.1, 0.01));
  [-8.6, -8.4].forEach(z => put(oE, z, G+0.8, 0.05, 0.7, 0.06, alu, 0.15, 0.005));
  put(oE, -8.5, G-0.04, 3.4, 0.16, 1.4, concD, 0, 0.02);
  // punched windows on both side walls, three rows of four
  [oS, oN].forEach(wl => {
    for(let r=0;r<3;r++) for(let k=0;k<4;k++) win(wl, OX0+1.0+k*1.65, G+1.0+r*3.9, 1.1, 1.7);
    [3.6, 7.5].forEach(y => put(wl, ocx, G+y, OX1-OX0-0.1, 0.07, 0.05, concD, 0, 0.005));
  });
  // rooftop: HVAC with screen, hatch, vents, antenna mast
  const OR = OT + 0.02;
  hvac(16.4, -12.6, OR); hvac(16.4, -8.3, OR); hvac(18.6, -4.6, OR, PI/2);
  B(OX1-OX0-0.3, 0.06, OZ1-OZ0-0.3, roofL, ocx, OT-0.02, ocz, root, 0.01);
  for(let k=0;k<7;k++) B(0.08, 1.4, 0.08, trim, 18.6, OR, -14.4+k*1.0, root, 0.005);   // screen posts
  [OR+0.4, OR+1.2].forEach(y => B(0.06, 0.12, 6.1, trim, 18.6, y, -11.4, root, 0.005));
  B(0.9, 0.35, 0.9, trim, 18.4, OR, -2.3, root, 0.02);
  roofVent(15.3, -2.3, OR, 0.25); roofVent(19.6, -15.0, OR, 0.25);
  // antenna mast on the office roof
  B(0.8, 0.2, 0.8, steel, 15.2, OR, -15.0, root, 0.02);
  C(0.08, 6.0, steel, 15.2, OR+0.2, -15.0, root, 6);
  [1.8, 3.6, 5.2].forEach(y => B(0.7, 0.05, 0.05, steel, 15.2, OR+y, -15.0, root, 0.005));
  C(0.2, 0.3, white, 15.2, OR+6.2, -15.0, root, 8);
  C(0.05, 0.12, red, 15.2, OR+6.5, -15.0, root, 6);
  // flagpole on the office roof corner with a plain team banner
  C(0.07, 5.0, alu, 19.9, OR+0.3, -1.6, root, 6);
  B(0.4, 0.3, 0.4, steel, 19.9, OR, -1.6, root, 0.02);
  B(0.02, 1.0, 1.6, team, 19.9, OR+4.0, -2.42, root, 0.005);
  C(0.1, 0.1, alu, 19.9, OR+5.3, -1.6, root, 6);

  // =====================================================================
  // 6. EXTRA DETAIL ON THE BUILDING
  // =====================================================================
  // hall ribbon windows: extra mullions
  for(let k=0;k<11;k++){
    const x = HX0 + 1.6 + k*3.15;
    [9.3, 11.6].forEach(y => [-0.77, 0.77].forEach(d => put(hS, x+d, G+y, 0.05, 1.1, 0.15, alu, 0, 0.005)));
  }
  // hall rear gable: a row of windows at mezzanine height
  [-14, -11, -5.5, 3.0].forEach(z => {
    put(hW, z, G+5.2, 2.0, 1.1, 0.12, glass, 0, 0.01);
    put(hW, z, G+5.1, 2.2, 0.1, 0.22, alu, 0, 0.01);
    put(hW, z, G+6.3, 2.2, 0.08, 0.16, alu, 0, 0.01);
    [-0.5, 0.5].forEach(d => put(hW, z+d, G+5.2, 0.06, 1.1, 0.16, alu, 0, 0.005));
  });
  // lightning rods along every sawtooth ridge
  for(let i=0;i<NT;i++){
    const xr = HX0 + (i+1)*TW - 0.25;
    for(let k=0;k<5;k++){
      const z = HZ0 + 1.5 + k*(hw-3)/4;
      B(0.18, 0.08, 0.18, steel, xr, RT+RH+0.08, z, root, 0.01);
      C(0.03, 1.1, steel, xr, RT+RH+0.15, z, root, 5);
    }
    B(0.05, 0.05, hw-2.8, steel, xr, RT+RH+0.1, hcz, root, 0.005);   // down conductor along the cap
  }
  // paint shop: base course joints, windows on the exposed +X face and the -X face
  joints(pN, PX0, PX1, 3, [[-13.6, -9.0], [-19.2, -17.8]]);
  joints(pW, PZ0, PZ1, 2.6, [[8.0, 13.6], [14.4, 15.6]]);
  for(let k=0;k<4;k++) [14.4, 17.6].forEach(y => win(pE, PZ0+1.6+k*2.65, G+y, 1.3, 1.0));
  [11.5, 17.5].forEach(y => win(pW, 6.6, G+y, 1.3, 1.0));
  // corner trims on the paint shop block
  [[PX0, PZ1], [PX1, PZ1]].forEach(([x,z]) => B(0.3, PH-2.0, 0.3, trim, x+(x<pcx?-0.0:0.0), G+2.0, z, root, 0.02));
  // stack base flange bolts
  stackX.forEach(x => { for(let k=0;k<10;k++){ const a = k/10*2*PI; B(0.12, 0.12, 0.12, dark, x+Math.cos(a)*1.15, RF+0.48, stackZ+Math.sin(a)*1.15, root, 0.01); } });
  // more paint shop roof vents
  roofVent(-15.6, 14.9, RF, 0.28); roofVent(-11.6, 14.9, RF, 0.28); roofVent(-20.0, 11.6, RF, 0.28);
  // electrical cabinets with conduits on the hall's -Z wall
  [-19.4, -3.3, 13.2].forEach(x => {
    put(hS, x, G, 1.0, 0.16, 0.6, concD, 0, 0.01);                // plinth
    put(hS, x, G+0.16, 0.9, 1.7, 0.5, paint(0x8d9496), 0, 0.03);  // cabinet
    put(hS, x, G+0.3, 0.03, 1.4, 0.04, trim, 0.5, 0.005);          // door split
    [-0.1, 0.1].forEach(d => put(hS, x+d, G+1.0, 0.04, 0.18, 0.05, steel, 0.5, 0.005));
    put(hS, x, G+1.55, 0.3, 0.2, 0.03, yellow, 0.5, 0.005);        // warning plate
    pipe(hS, x+0.25, G+1.86, 2.8, 0.06, steel, 0, 6);               // conduit up the wall
    pipe(hS, x-0.25, G+1.86, 2.8, 0.06, steel, 0, 6);
    [3.0, 4.2].forEach(y => put(hS, x, G+y, 0.7, 0.08, 0.16, steel, 0, 0.005));
  });
  // office curtain wall: horizontal sunshades on brackets at each storey head
  [3.86, 7.86, 11.18].forEach(y => {
    put(oE, ocz, G+y, 13.3, 0.08, 0.75, alu, 0, 0.01);
    for(let k=0;k<7;k++) put(oE, OZ0+0.9+k*2.2, G+y-0.18, 0.06, 0.22, 0.7, steel, 0, 0.005);
  });
  // office downpipes on both side walls
  [oS, oN].forEach(wl => {
    pipe(wl, OX1-0.45, G+0.1, OH-0.2, 0.1, trim);
    put(wl, OX1-0.45, OT-0.3, 0.26, 0.26, 0.4, trim, 0, 0.02);
    for(let y=G+2.5; y<OT-1; y+=3.5) put(wl, OX1-0.45, y, 0.26, 0.06, 0.24, steel, 0, 0.005);
  });
  // side door from the office into the output court
  manDoor(oN, 15.6);
  // office rooftop mechanical penthouse with louvres
  B(2.6, 2.4, 2.4, precast, 15.6, OR, -5.0, root, 0.04);
  B(2.8, 0.14, 2.6, trim, 15.6, OR+2.4, -5.0, root, 0.02);
  for(let k=0;k<6;k++) B(0.08, 0.06, 1.8, steel, 16.92, OR+0.6+k*0.26, -5.0, root, 0.005);
  B(0.06, 1.9, 0.9, manDoorM, 15.6-0.0, OR+0.1, -6.22, root, 0.01).rotation.y = PI/2;
  B(0.5, 0.5, 0.5, ductM, 15.2, OR+2.54, -5.0, root, 0.02);
  B(0.7, 0.14, 0.7, trim, 15.2, OR+3.04, -5.0, root, 0.02);
  // ladders: finishing bay roof to the hall eave, office roof to the hall eave
  ladder(hN, 13.3, FT+0.04, G+HW+0.1, false);
  ladder(hE, -1.35, OT+0.02, G+HW+0.1, false);
  // two more packaged units on the finishing bay roof
  hvac(3.2, 12.85, FR, PI/2); hvac(12.0, 12.85, FR, PI/2);
  // parapet scuppers with collector heads on the bay's +Z wall
  [1.75, 15.0].forEach(x => {
    put(fN, x, FT+0.05, 0.4, 0.25, 0.5, trim, 0, 0.02);
    put(fN, x, FT-0.4, 0.5, 0.45, 0.45, trim, 0, 0.02);
  });
  // painted hatching on the apron of the output court
  for(let k=0;k<6;k++){ const t = B(0.25, 0.02, 3.4, yellow, 15.2+k*1.0, G-0.005, 2.0, root, 0.003); t.rotation.y = PI/4; }
  B(6.2, 0.02, 0.15, yellow, 17.25, G-0.005, -0.6, root, 0.003);
  // sawtooth roof walkways (with cleats) up two lines of every slope
  for(let i=0;i<NT;i++){
    const x0 = HX0 + i*TW, x1 = x0 + TW;
    const mx = (x0+0.15 + x1-0.5)/2, my = (RT+0.12 + RT+RH)/2, nx = -Math.sin(SA), ny = Math.cos(SA);
    [-8.75, -2.25].forEach(z => {
      const w = add(box(SL-0.6, 0.05, 0.8, 0.01), concD, mx+nx*0.08, my+ny*0.08, z); w.rotation.z = SA;
      for(let k=0;k<6;k++){
        const t = (k-2.5)/6*(SL-0.9);
        const c = add(box(0.06, 0.05, 0.8, 0.005), dark, mx+nx*0.12+Math.cos(SA)*t, my+ny*0.12+Math.sin(SA)*t, z); c.rotation.z = SA;
      }
    });
    B(0.14, 0.1, hw-0.6, trim, x1+0.02, RT+0.32, hcz, root, 0.01);       // sill flashing under the glazing
  }
  // low louvred intake panels on the hall's -Z wall
  [[-4.6, 1.5], [-1.9, 1.3], [10.05, 1.2]].forEach(([x,w]) => {
    put(hS, x, G+2.4, w, 1.3, 0.12, trim, 0, 0.01);
    for(let k=0;k<6;k++) put(hS, x, G+2.5+k*0.2, w-0.12, 0.05, 0.12, steel, 0.1, 0.005);
  });
  // one more louvre on the rear gable
  put(hW, -11.2, G+8.5, 1.9, 1.9, 0.22, trim, 0, 0.02);
  for(let k=0;k<6;k++) put(hW, -11.2, G+8.65+k*0.28, 1.75, 0.06, 0.14, steel, 0.2, 0.005);
  // service pipe rack across the finishing bay roof
  for(let x=-6.0; x<20; x+=2.6){
    B(0.12, 0.9, 0.12, steel, x, FR, 5.9, root, 0.01);
    B(0.3, 0.06, 0.3, steel, x, FR, 5.9, root, 0.005);
    B(0.1, 0.1, 0.9, steel, x, FR+0.9, 5.9, root, 0.005);
  }
  [5.65, 6.15].forEach(z => add(cyl(0.12, 0.12, 25.6, 8), z < 6 ? yellow : ductM, 6.95, FR+1.12, z).rotation.z = PI/2);
  // roof walkway pads to the bay's HVAC units
  [-0.8, 7.8].forEach(x => [9.0, 12.5].forEach(z => B(1.0, 0.04, 0.9, concD, x+1.9, FR, z, root, 0.01)));
  // satellite dish on the office roof
  B(0.9, 0.2, 0.9, steel, 19.2, OR, -10.6, root, 0.02);
  C(0.08, 1.2, steel, 19.2, OR+0.2, -10.6, root, 6);
  { const g = group(19.2, OR+1.32, -10.6); g.rotation.z = -0.65;
    add(cyl(0.8, 0.22, 0.26, 14), white, 0, 0.16, 0, g);
    add(cyl(0.14, 0.14, 0.16, 8), dark, 0, 0.34, 0, g);
    add(cyl(0.03, 0.03, 0.95, 5), steel, 0, 0.75, 0, g);
    add(box(0.16, 0.2, 0.16, 0.01), dark, 0, 1.25, 0, g); }
  // roof drains in the membrane roofs
  [[-4.6, 10.6], [1.2, 6.6], [7.4, 6.6], [10.0, 10.6], [14.6, 6.6], [16.4, 13.0], [-1.2, 14.6], [8.2, 14.4]].forEach(([x,z]) => {
    C(0.3, 0.04, trim, x, FR-0.01, z, root, 10); C(0.16, 0.08, dark, x, FR, z, root, 8);
  });
  [[15.4, -14.6], [17.6, -10.5], [16.6, -1.9]].forEach(([x,z]) => { C(0.26, 0.04, trim, x, OR-0.01, z, root, 10); C(0.14, 0.08, dark, x, OR, z, root, 8); });
  // wall-pack lights over the rear gable windows
  [-14, 3.0].forEach(z => { put(hW, z, G+7.0, 0.45, 0.32, 0.32, dark, 0); put(hW, z, G+6.95, 0.34, 0.07, 0.26, lamp, 0.06, 0.005); });
}});
