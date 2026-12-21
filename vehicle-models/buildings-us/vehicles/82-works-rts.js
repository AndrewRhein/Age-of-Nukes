registerVehicle({ id:'works-rts', name:'Artillery factory (standalone)', nation:'United States', role:'Builds artillery and rocket artillery', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  const PI = Math.PI;
  const team = mats.team;

  // ---------- materials ----------
  const brick = paint(0x8c4330), brickDk = paint(0x6a2e21), stone = paint(0xc9c0ae);
  const conc = paint(0xb4afa4), concDk = paint(0x96928a), concLt = paint(0xc2bdb2);
  const clad = paint(0x9aa3a6), cladDk = paint(0x7d8689), roof = paint(0x5c6266), roofDk = paint(0x4a5054);
  const frame = M(0x2b343a, {roughness:0.6}), glass = mats.glass, steel = mats.steel, dark = mats.dark;
  const yellow = paint(0xd9a21c), white = M(0xe8e6df), galv = M(0x9ea4a6, {roughness:0.5}), red = mats.red, lamp = mats.lamp;

  const G = 0.3;                                   // pad top
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const B = (w,h,d,mat,x,y,z,bev=0.03,p) => add(box(w,h,d,bev), mat, x,y,z,p);
  const BG = (w,h,d,mat,x,z,y0=G,bev=0.03,p) => add(box(w,h,d,bev), mat, x,y0+h/2,z,p);
  const CY = (rt,rb,h,mat,x,y,z,seg=12,p) => add(cyl(rt,rb,h,seg), mat, x,y,z,p);
  function rod(a, b, r, mat, seg=6){
    const d = b.clone().sub(a), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }
  // (z,y) profile extruded along X, centred on cx
  function prX(pts, len, cx, mat, bev=0.03){
    const g = group(cx, 0, 0); g.rotation.y = PI/2;
    return extrude(pts.map(([z,y]) => [-z, y]), len, mat, 0, g, bev);
  }
  // wall-face helpers. f = {ax:'x'|'z', s:+1|-1, c: plane coordinate}; u runs along the wall
  function FB(f, u, y, w, h, d, off, mat, bev=0.02){
    const n = f.c + f.s*off;
    return f.ax === 'x' ? B(d, h, w, mat, n, y, u, bev) : B(w, h, d, mat, u, y, n, bev);
  }
  const rotFor = f => f.ax === 'z' ? (f.s > 0 ? 0 : PI) : (f.s > 0 ? PI/2 : -PI/2);
  function FA(f, geo, u, y, off, mat){
    const n = f.c + f.s*off;
    const m = f.ax === 'x' ? add(geo, mat, n, y, u) : add(geo, mat, u, y, n);
    m.rotation.y = rotFor(f); return m;
  }
  function archShape(w, hRect){
    const s = new THREE.Shape(), r = w/2;
    s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, hRect); s.absarc(0, hRect, r, 0, PI, false); s.lineTo(-r, 0);
    return s;
  }
  function archGeo(w, hRect, depth, ring=0){
    const s = archShape(w, hRect);
    if(ring){ const hp = new THREE.Path(), r = w/2-ring;
      hp.moveTo(-r, ring); hp.lineTo(-r, hRect); hp.absarc(0, hRect, r, PI, 0, true); hp.lineTo(r, ring); hp.lineTo(-r, ring); s.holes.push(hp); }
    const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:false, curveSegments:10});
    g.translate(0, 0, -depth/2);
    return g;
  }
  function archWin(f, u, sill, w, rect, nT=2, ring=brickDk){
    FA(f, archGeo(w+0.5, rect, 0.12, 0.28), u, sill, 0.06, ring);
    FA(f, archGeo(w, rect, 0.04), u, sill, 0.02, glass);
    FA(f, archGeo(w, rect, 0.08, 0.09), u, sill, 0.05, frame);
    FB(f, u, sill + (rect + w/2)/2, 0.06, rect + w/2 - 0.05, 0.07, 0.05, frame, 0.005);
    for(let k=1;k<=nT;k++) FB(f, u, sill + k*rect/(nT+1), w-0.1, 0.06, 0.07, 0.05, frame, 0.005);
    FB(f, u, sill-0.08, w+0.5, 0.18, 0.3, 0.13, stone, 0.02);
    FB(f, u, sill+rect+w/2+0.12, 0.4, 0.5, 0.18, 0.1, stone, 0.02);
  }
  function rectWin(f, u, sill, w, h, nT=1, lint=stone){
    FB(f, u, sill+h/2, w, h, 0.04, 0.02, glass, 0.005);
    FB(f, u, sill+h+0.05, w+0.2, 0.1, 0.1, 0.05, frame, 0.01);
    for(const d of [-1,1]) FB(f, u+d*(w/2+0.05), sill+h/2, 0.1, h+0.2, 0.1, 0.05, frame, 0.01);
    FB(f, u, sill+h/2, 0.06, h, 0.07, 0.05, frame, 0.005);
    for(let k=1;k<=nT;k++) FB(f, u, sill+k*h/(nT+1), w, 0.06, 0.07, 0.05, frame, 0.005);
    FB(f, u, sill-0.1, w+0.4, 0.18, 0.3, 0.13, stone, 0.02);
    FB(f, u, sill+h+0.3, w+0.5, 0.35, 0.16, 0.08, lint, 0.02);
  }
  function wallLight(f, u, y){
    FB(f, u, y, 0.4, 0.32, 0.3, 0.15, dark, 0.03);
    FB(f, u, y-0.17, 0.3, 0.05, 0.22, 0.2, lamp, 0.01);
  }

  // =====================================================================
  // PAD (lot 44 x 34, thin slab right under the building)
  // =====================================================================
  const LX = 44, LZ = 34;
  B(LX, G, LZ, concDk, 0, G/2, 0, 0.03);
  // kerb edge band
  for(const s of [1,-1]){ B(LX, 0.06, 0.3, concLt, 0, G+0.01, s*(LZ/2-0.15), 0.01); B(0.3, 0.06, LZ-0.6, concLt, s*(LX/2-0.15), G+0.01, 0, 0.01); }

  // =====================================================================
  // MACHINING HALL: tall brick nave with monitor roof + lower side aisles
  // =====================================================================
  const HX0 = -9, HX1 = 21, HCX = (HX0+HX1)/2, HL = HX1-HX0;
  const NZ = 6.5, AZ = 14, AH = 11.5, AT = 13.0, NH = 17;
  const yA = az => AH+0.25 + (AZ+0.5-az)*(AT+0.4-AH-0.25)/(AZ+0.5-NZ);   // aisle roof top at |z|
  const aA = Math.atan2(AT+0.4-AH-0.25, AZ+0.5-NZ);
  BG(HL+0.4, 1.0, 2*AZ+0.4, concDk, HCX, 0, G, 0.03);                       // plinth
  for(const s of [1,-1]) prX([[s*AZ,G],[s*AZ,AH],[s*NZ,AT],[s*NZ,G]], HL, HCX, brick, 0.02);   // aisle masses
  BG(HL, NH-G, 2*NZ, brick, HCX, 0, G, 0.02);                                // nave
  // aisle roofs
  for(const s of [1,-1]) prX([[s*(AZ+0.5),AH-0.12],[s*(AZ+0.5),AH+0.25],[s*NZ,AT+0.4],[s*NZ,AT+0.02]], HL+0.5, HCX, roof, 0.02);
  // nave roof + monitor
  prX([[-NZ-0.4,NH-0.1],[NZ+0.4,NH-0.1],[NZ+0.4,NH+0.2],[3,NH+1.0],[-3,NH+1.0],[-NZ-0.4,NH+0.2]], HL+0.3, HCX, roof, 0.02);
  const MX0 = HX0+1.5, MX1 = HX1-1.5, MCX = (MX0+MX1)/2, ML = MX1-MX0, MY0 = NH+0.9, MY1 = NH+3.3;
  BG(ML, MY1-MY0, 6, clad, MCX, 0, MY0, 0.02);
  prX([[-3.6,MY1-0.1],[3.6,MY1-0.1],[3.6,MY1+0.15],[0,MY1+1.2],[-3.6,MY1+0.15]], ML+0.6, MCX, roofDk, 0.02);
  B(ML+0.7, 0.16, 0.4, roofDk, MCX, MY1+1.22, 0, 0.02);                     // monitor ridge cap
  // monitor louvres + team band, both sides
  for(const s of [1,-1]){
    const z = s*3;
    const nL = 18;
    for(let k=0;k<=nL;k++) B(0.12, MY1-MY0-0.2, 0.12, cladDk, MX0+0.3+k*(ML-0.6)/nL, (MY0+MY1)/2-0.1, z+s*0.06, 0.01);
    for(let k=0;k<nL;k++){
      const x = MX0+0.3+(k+0.5)*(ML-0.6)/nL;
      for(let j=0;j<3;j++) B((ML-0.6)/nL-0.16, 0.08, 0.1, dark, x, MY0+0.35+j*0.38, z+s*0.06, 0.005);
    }
    B(ML, 0.45, 0.06, team, MCX, MY1-0.35, z+s*0.03, 0.01);
    B(ML+0.2, 0.12, 0.6, galv, MCX, NH+1.0, s*3.3, 0.01);                   // flashing at monitor foot
  }
  // monitor roof seams
  { const sl = Math.atan2(1.05, 3.6), L = Math.hypot(1.05, 3.6);
    for(let k=0;k<17;k++){ const x = MX0+0.6+k*(ML-1.2)/16;
      for(const s of [1,-1]){ const m = B(0.05, 0.05, L, roofDk, x, MY1+0.72, s*1.8, 0.005); m.rotation.x = s*sl; } } }

  // nave roof seams (the strips between monitor and eaves)
  { const sl = Math.atan2(0.8, 3.9), L = Math.hypot(0.8, 3.9);
    for(let k=0;k<20;k++){ const x = HX0+0.6+k*(HL-1.2)/19;
      for(const s of [1,-1]){ const m = B(0.05, 0.05, L, roofDk, x, NH+0.65, s*4.95, 0.005); m.rotation.x = s*sl; } } }

  // ---- long sides (aisle walls, z = ±AZ) ----
  const piers = []; for(let i=0;i<=8;i++) piers.push(HX0 + i*HL/8);
  const bays = []; for(let i=0;i<8;i++) bays.push(HX0 + (i+0.5)*HL/8);
  const stackX = [bays[2], bays[5]];
  for(const s of [1,-1]){
    const f = {ax:'z', s, c:s*AZ};
    piers.forEach((x, i) => {
      const xx = i===0 ? x+0.4 : i===8 ? x-0.4 : x;
      FB(f, xx, (AH-0.2+G)/2, 0.8, AH-0.2-G, 0.35, 0.17, brick, 0.02);
      FB(f, xx, AH-0.55, 0.95, 0.3, 0.5, 0.22, stone, 0.03);
      FB(f, xx, G+1.35, 0.95, 0.6, 0.45, 0.2, stone, 0.03);
      FB(f, xx, 5.5, 0.95, 0.22, 0.45, 0.2, stone, 0.02);
      if(i>0 && i<8) wallLight(f, xx, 4.6);
    });
    FB(f, HCX, 5.5, HL, 0.2, 0.22, 0.1, stone, 0.02);                       // string course
    bays.forEach((x, bi) => {
      const behindStack = s < 0 && stackX.includes(x);
      if(bi === 2 || bi === 5){
        if(!behindStack){
          // personnel door + stoop + canopy
          FB(f, x, 1.3+1.15, 1.25, 2.3, 0.1, 0.05, frame, 0.01);
          FB(f, x, 1.3+1.1, 1.05, 2.2, 0.08, 0.1, team, 0.01);
          FB(f, x+0.35, 2.4, 0.08, 0.1, 0.1, 0.17, steel, 0.01);
          FB(f, x, G+0.5, 1.9, 1.0, 1.2, 0.6, conc, 0.03);
          FB(f, x, 3.95, 1.7, 0.1, 1.1, 0.55, steel, 0.02);
          for(const d of [-0.75, 0.75]) rod(V(x+d, 4.6, f.c), V(x+d, 3.98, f.c+s*1.05), 0.03, steel);
          rectWin(f, x, 4.25, 1.6, 0.6, 0);
        }
      } else if(!behindStack) rectWin(f, x, 1.9, 2.0, 2.9, 2);
      archWin(f, x, 6.2, 2.0, 2.2, 1);
      // team fascia segment
      FB(f, x, 10.3, HL/8-0.9, 0.6, 0.06, 0.03, team, 0.01);
      FB(f, x, 10.68, HL/8-0.9, 0.08, 0.1, 0.05, stone, 0.01);
      FB(f, x, 9.92, HL/8-0.9, 0.08, 0.1, 0.05, stone, 0.01);
    });
    FB(f, HCX, AH-0.15, HL+0.4, 0.35, 0.55, 0.15, stone, 0.03);              // cornice
    for(let k=0;k<58;k++) FB(f, HX0+0.5+k*(HL-1)/57, AH-0.5, 0.22, 0.25, 0.22, 0.11, brickDk, 0.01);   // dentils
    // gutter + downpipes
    B(HL+0.5, 0.22, 0.3, galv, HCX, AH+0.05, s*(AZ+0.62), 0.02);
    for(const i of [1,3,5,7]){
      const x = piers[i] + 0.62;
      CY(0.09, 0.09, AH-G, galv, x, (AH+G)/2, s*(AZ+0.12), 8);
      B(0.22, 0.2, 0.62, galv, x, AH-0.05, s*(AZ+0.42), 0.02);
      B(0.4, 0.1, 0.3, conc, x+0.1, G+0.05, s*(AZ+0.25), 0.01);
      for(const y of [3, 6.5, 9.5]) B(0.25, 0.08, 0.2, steel, x, y, s*(AZ+0.06), 0.005);
    }
    // aisle roof standing seams
    const L = Math.hypot(AT+0.4-AH-0.25, AZ+0.5-NZ);
    for(let k=0;k<40;k++){
      const x = HX0+0.3+k*(HL-0.6)/39;
      const m = B(0.05, 0.06, L, roofDk, x, (AH+0.25+AT+0.4)/2+0.03, s*(AZ+0.5+NZ)/2, 0.005); m.rotation.x = s*aA;
    }
    // clerestory on the nave wall (z = ±NZ) above the aisle roof
    const fc = {ax:'z', s, c:s*NZ};
    piers.forEach((x, i) => {
      const xx = i===0 ? x+0.4 : i===8 ? x-0.4 : x;
      FB(fc, xx, (AT+0.4+NH)/2, 0.7, NH-AT-0.4, 0.3, 0.15, brick, 0.02);
    });
    bays.forEach(x => { for(const d of [-0.85, 0.85]) rectWin(fc, x+d, AT+0.95, 1.05, 2.0, 1); });
    FB(fc, HCX, NH-0.25, HL+0.3, 0.3, 0.45, 0.12, stone, 0.02);
    B(HL+0.4, 0.2, 0.28, galv, HCX, NH+0.05, s*(NZ+0.52), 0.02);
  }
  // skylights + ventilators on the +Z aisle roof, HVAC on the -Z aisle roof
  bays.forEach((x, bi) => {
    const zc = 10.6, y = yA(zc);
    const c = B(1.8, 0.3, 3.0, roofDk, x, y+0.05, zc, 0.03); c.rotation.x = aA;
    const g = B(1.6, 0.1, 2.8, glass, x, y+0.22, zc, 0.01); g.rotation.x = aA;
    for(let k=-1;k<=1;k++){ const r = B(1.62, 0.06, 0.06, frame, x, y+0.28 + -k*0.9*Math.sin(aA), zc+k*0.9*Math.cos(aA), 0.005); r.rotation.x = aA; }
    if(bi % 2 === 0){
      const vz = 7.7, vy = yA(vz);
      CY(0.32, 0.32, 1.0, galv, x+1.2, vy+0.4, vz, 10);
      CY(0.55, 0.36, 0.28, galv, x+1.2, vy+1.0, vz, 10);
    }
    // -Z side
    if(bi % 2 === 1){
      const zc2 = -9.6, y2 = yA(-zc2);
      BG(2.6, 1.0, 2.2, roofDk, x, zc2, y2-0.6, 0.03);                      // level curb
      BG(2.3, 1.2, 1.9, galv, x, zc2, y2+0.4, 0.04);                        // unit
      for(const d of [-0.55, 0.55]){ CY(0.45, 0.45, 0.08, dark, x+d, y2+1.64, zc2, 14); CY(0.08, 0.08, 0.1, steel, x+d, y2+1.7, zc2, 6); }
      for(let k=0;k<5;k++) B(2.31, 0.05, 0.05, cladDk, x, y2+0.6+k*0.18, zc2+0.96, 0.005);
      B(0.2, 0.2, 2.0, steel, x-1.0, y2+0.5, zc2-1.8, 0.02);                // duct stub
    } else {
      CY(0.3, 0.3, 1.0, galv, x, yA(10.5)+0.4, -10.5, 10);
      CY(0.5, 0.34, 0.25, galv, x, yA(10.5)+0.98, -10.5, 10);
    }
  });
  // mushroom vents on the nave roof strips
  for(let k=0;k<6;k++){ const x = HX0+2.5+k*5; for(const s of [1,-1]){ CY(0.22,0.22,0.6,galv,x,NH+0.75,s*5.0,8); CY(0.38,0.26,0.18,galv,x,NH+1.1,s*5.0,8); } }

  // ---- stepped gable parapets at both ends of the nave ----
  const stepPts = [[-6.9,NH-0.2],[6.9,NH-0.2],[6.9,NH+1.2],[4.6,NH+1.2],[4.6,NH+2.6],[2.4,NH+2.6],[2.4,NH+4.0],[-2.4,NH+4.0],[-2.4,NH+2.6],[-4.6,NH+2.6],[-4.6,NH+1.2],[-6.9,NH+1.2]];
  for(const [cx, s] of [[HX1-0.2, 1], [HX0+0.2, -1]]){
    prX(stepPts, 0.5, cx, brick, 0.02);
    for(const [z0, z1, y] of [[-6.95,-4.55,NH+1.2],[4.55,6.95,NH+1.2],[-4.65,-2.35,NH+2.6],[2.35,4.65,NH+2.6],[-2.45,2.45,NH+4.0]])
      B(0.7, 0.2, z1-z0+0.1, stone, cx, y+0.1, (z0+z1)/2, 0.02);
    B(0.08, 0.9, 4.2, team, cx+s*0.27, NH+3.1, 0, 0.01);                   // team panel in the top step
    B(0.1, 0.12, 4.4, stone, cx+s*0.3, NH+3.63, 0, 0.01);
    B(0.1, 0.12, 4.4, stone, cx+s*0.3, NH+2.57, 0, 0.01);
  }

  // ---- front gable (x = HX1) ----
  {
    const f = {ax:'x', s:1, c:HX1};
    // corner piers
    for(const z of [-NZ, NZ]) FB(f, z, (NH+G)/2, 0.9, NH-G, 0.4, 0.2, brick, 0.02);
    for(const z of [-AZ+0.45, AZ-0.45]) FB(f, z, (AH+G)/2, 0.9, AH-G, 0.4, 0.2, brick, 0.02);
    for(const z of [-NZ, NZ, -AZ+0.45, AZ-0.45]){ FB(f, z, G+1.35, 1.05, 0.6, 0.5, 0.22, stone, 0.03); FB(f, z, 5.5, 1.05, 0.22, 0.5, 0.22, stone, 0.02); }
    // big gun-carriage door
    FB(f, 0, G+4.6, 8.4, 9.2, 0.2, 0.1, concDk, 0.02);
    FB(f, 0, G+4.3, 7.4, 8.6, 0.12, 0.2, galv, 0.01);
    for(let k=0;k<28;k++) FB(f, 0, G+0.25+k*0.3, 7.4, 0.05, 0.06, 0.27, cladDk, 0.005);
    FB(f, 0, G+8.95, 7.9, 0.6, 0.55, 0.3, steel, 0.03);                    // drum box
    for(const d of [-1,1]){ FB(f, d*3.85, G+4.3, 0.22, 8.6, 0.25, 0.22, steel, 0.01); FB(f, d*4.25, G+0.6, 0.35, 1.2, 0.35, 0.3, yellow, 0.03); }
    for(let k=0;k<4;k++) FB(f, -1.8+k*1.2, G+5.6, 0.8, 0.35, 0.04, 0.28, glass, 0.005);   // vision panels
    // team sign
    FB(f, 0, 10.5, 9.0, 1.4, 0.12, 0.08, team, 0.02);
    FB(f, 0, 11.27, 9.2, 0.12, 0.16, 0.1, stone, 0.01);
    FB(f, 0, 9.73, 9.2, 0.12, 0.16, 0.1, stone, 0.01);
    FB(f, 0, 10.5, 6.0, 0.5, 0.1, 0.16, white, 0.01);
    for(const d of [-4.8, 4.8]) wallLight(f, d, 9.4);
    // lunette window
    FA(f, archGeo(5.6, 1.2, 0.14, 0.32), 0, 11.9, 0.07, stone);
    FA(f, archGeo(5.0, 1.2, 0.04), 0, 11.9, 0.02, glass);
    FA(f, archGeo(5.0, 1.2, 0.08, 0.1), 0, 11.9, 0.05, frame);
    for(let k=0;k<5;k++){ const a = PI*(k+1)/6; rod(V(HX1+0.05, 13.1, 0), V(HX1+0.05, 13.1+Math.sin(a)*2.45, -Math.cos(a)*2.45), 0.04, frame); }
    FB(f, 0, 12.5, 4.9, 0.07, 0.08, 0.05, frame, 0.005);
    FB(f, 0, 11.82, 5.6, 0.18, 0.3, 0.13, stone, 0.02);
    FB(f, 0, 13.1+2.75, 0.5, 0.6, 0.2, 0.1, stone, 0.02);
    // nave cornice
    FB(f, 0, NH-0.25, 13.8, 0.3, 0.5, 0.15, stone, 0.02);
    // aisle ends: two columns of windows, two rows
    for(const s of [1,-1]){
      for(const zc of [s*8.6, s*11.75]){ rectWin(f, zc, 1.9, 1.6, 2.9, 2); archWin(f, zc, 6.2, 1.6, 2.2, 1); }
      FB(f, s*10.25, 5.5, 7.0, 0.2, 0.22, 0.1, stone, 0.02);
      FB(f, s*10.25, 10.3, 6.4, 0.6, 0.06, 0.03, team, 0.01);
      FB(f, s*10.25, AH-0.3, 7.6, 0.3, 0.5, 0.15, stone, 0.02);
    }
  }
  // ---- rear gable above the bunker (x = HX0) ----
  {
    const f = {ax:'x', s:-1, c:HX0};
    for(const z of [0.4, 4.0]) rectWin(f, z, 12.2, 1.4, 2.8, 1);
    FB(f, 2.0, NH-0.25, 9.0, 0.3, 0.5, 0.15, stone, 0.02);
  }

  // =====================================================================
  // BARREL-FORGING TOWER with hoist housing
  // =====================================================================
  const TX0 = -21.2, TX1 = HX0, TZ0 = -15.6, TZ1 = -2.4, TCX = (TX0+TX1)/2, TCZ = (TZ0+TZ1)/2, TW = TX1-TX0, TD = TZ1-TZ0;
  const TB = 38.3;                                   // top of brick shaft
  BG(TW+0.4, 1.4, TD+0.4, stone, TCX, TCZ, G, 0.03);
  BG(TW, TB-G, TD, brick, TCX, TCZ, G, 0.02);
  // corner piers + quoins
  const corners = [[TX0,TZ0,-1,-1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1],[TX1,TZ1,1,1]];
  const minVis = (cx, cz) => (cx === TX1 && cz === TZ1) ? 22 : (cx === TX1 || cz === TZ1) ? 11 : 1.6;
  for(const [cx, cz, sx, sz] of corners){
    const px = cx - sx*0.5, pz = cz - sz*0.5;
    BG(1.4, TB-G-0.2, 1.4, brick, px, pz, G, 0.02);
    for(let k=0, y=G+2.2; y < TB-1.0; k++, y+=1.5){
      if(y < minVis(cx, cz)) continue;
      B(k%2 ? 1.75 : 1.5, 0.7, k%2 ? 1.5 : 1.75, stone, px + sx*(k%2?0.17:0.05), y, pz + sz*(k%2?0.05:0.17), 0.03);
    }
  }
  const sills = [3.2, 8.0, 12.8, 17.6, 22.4, 27.2, 32.0];
  const faces = [
    {f:{ax:'x', s:-1, c:TX0}, u0:TZ0, u1:TZ1, cols:[TZ0+2.4, TZ1-2.4], door:TCZ, min:0},
    {f:{ax:'z', s:-1, c:TZ0}, u0:TX0, u1:TX1, cols:[TCX-3.7, TCX, TCX+3.7], door:null, min:0},
    {f:{ax:'x', s:1, c:TX1}, u0:TZ0, u1:TZ1, cols:[TZ0+2.4, TCZ, TZ1-2.4], door:null, min:22},
    {f:{ax:'z', s:1, c:TZ1}, u0:TX0, u1:TX1, cols:[TX0+1.9, TX1-1.9], door:TCX, min:11.2},
  ];
  for(const F of faces){
    const f = F.f, uc = (F.u0+F.u1)/2, uw = F.u1-F.u0-1.6;
    sills.forEach((sl, ri) => {
      if(sl < F.min) return;
      F.cols.forEach(u => archWin(f, u, sl, 1.5, 2.6, 2));
      FB(f, uc, sl-0.6, uw, 0.22, 0.2, 0.1, stone, 0.02);                   // string course per storey
    });
    // team band near the top on every face + stone edges
    FB(f, uc, 36.9, uw, 1.0, 0.08, 0.04, team, 0.01);
    FB(f, uc, 37.48, uw+0.2, 0.14, 0.16, 0.08, stone, 0.01);
    FB(f, uc, 36.32, uw+0.2, 0.14, 0.16, 0.08, stone, 0.01);
    // corbels under the cornice
    const nC = Math.round(uw/0.9);
    for(let k=0;k<=nC;k++) FB(f, F.u0+0.8+k*uw/nC, 37.9, 0.35, 0.5, 0.45, 0.22, stone, 0.02);
    // tall barrel-loading door
    if(F.door != null){
      const y0 = F.min > 0 ? 11.0 : G+1.4, y1 = 35.6, h = y1-y0, dw = 3.4;
      FB(f, F.door, (y0+y1)/2, dw+0.9, h+0.4, 0.14, 0.07, stone, 0.02);
      FB(f, F.door, (y0+y1)/2, dw, h, 0.1, 0.15, dark, 0.01);
      const nP = Math.round(h/2.0);
      for(let k=0;k<nP;k++){
        const y = y0 + (k+0.5)*h/nP;
        FB(f, F.door, y, dw-0.25, h/nP-0.12, 0.12, 0.24, cladDk, 0.02);
        for(const d of [-0.9, 0, 0.9]) FB(f, F.door+d, y, 0.08, h/nP-0.3, 0.06, 0.32, clad, 0.005);
      }
      for(const d of [-1,1]) FB(f, F.door+d*(dw/2+0.12), (y0+y1)/2, 0.22, h+0.2, 0.3, 0.2, steel, 0.01);
      FB(f, F.door, y1+0.35, dw+0.6, 0.45, 0.45, 0.25, steel, 0.02);
    }
  }
  // cornice, deck, parapet
  B(TW+1.3, 0.5, TD+1.3, stone, TCX, TB+0.25, TCZ, 0.04);
  B(TW-0.2, 0.25, TD-0.2, roofDk, TCX, TB+0.6, TCZ, 0.02);
  const PY0 = TB+0.5, PY1 = TB+2.0;
  for(const s of [1,-1]){
    BG(TW+0.9, PY1-PY0, 0.5, brick, TCX, TCZ+s*(TD/2+0.2), PY0, 0.02);
    BG(0.5, PY1-PY0, TD+0.9, brick, TCX+s*(TW/2+0.2), TCZ, PY0, 0.02);
    B(TW+1.1, 0.18, 0.7, stone, TCX, PY1+0.09, TCZ+s*(TD/2+0.2), 0.02);
    B(0.7, 0.18, TD+1.1, stone, TCX+s*(TW/2+0.2), PY1+0.09, TCZ, 0.02);
  }
  for(const [cx, cz, sx, sz] of corners){ B(0.2, 0.2, 0.2, red, cx+sx*0.2, PY1+0.28, cz+sz*0.2, 0.03); }
  // hoist housing (steel-clad, gable along Z)
  const HHX0 = TCX-3.5, HHX1 = TCX+3.5, HHZ0 = TZ0+1.4, HHZ1 = TZ1-2.2, HHCZ = (HHZ0+HHZ1)/2, HY0 = TB+0.7, HY1 = HY0+5.6;
  BG(HHX1-HHX0, HY1-HY0, HHZ1-HHZ0, clad, TCX, HHCZ, HY0, 0.03);
  extrude([[HHX0-0.4,HY1-0.1],[HHX1+0.4,HY1-0.1],[HHX1+0.4,HY1+0.2],[TCX,HY1+2.1],[HHX0-0.4,HY1+0.2]], HHZ1-HHZ0+0.6, roofDk, HHCZ, undefined, 0.03);
  B(0.4, 0.16, HHZ1-HHZ0+0.7, roof, TCX, HY1+2.12, HHCZ, 0.02);
  { const sl = Math.atan2(1.9, 3.9), L = Math.hypot(1.9, 3.9);
    for(let k=0;k<10;k++){ const z = HHZ0+0.3+k*(HHZ1-HHZ0-0.6)/9; for(const s of [1,-1]){ const m = B(L, 0.05, 0.05, roof, TCX+s*1.95, HY1+1.08, z, 0.005); m.rotation.z = -s*sl; } } }
  // corrugation ribs
  for(const s of [1,-1]){
    for(let k=0;k<18;k++) B(0.06, HY1-HY0-0.3, 0.08, cladDk, TCX+s*3.53, (HY0+HY1)/2, HHZ0+0.3+k*(HHZ1-HHZ0-0.6)/17, 0.005);
    for(let k=0;k<13;k++){ const x = HHX0+0.3+k*6.4/12; if(s>0 && Math.abs(x-TCX)<1.2) continue; B(0.08, HY1-HY0-0.3, 0.06, cladDk, x, (HY0+HY1)/2, (s>0?HHZ1:HHZ0)+s*0.03, 0.005); }
    B(HHX1-HHX0+0.1, 0.4, 0.06, team, TCX, HY1-0.6, (s>0?HHZ1:HHZ0)+s*0.06, 0.01);
    B(0.06, 0.4, HHZ1-HHZ0+0.1, team, TCX+s*3.56, HY1-0.6, HHCZ, 0.01);
    // strip windows on the long sides
    for(let k=0;k<4;k++){ B(0.06, 0.8, 1.4, glass, TCX+s*3.53, HY0+3.3, HHZ0+1.4+k*2.2, 0.005); B(0.1, 0.12, 1.6, frame, TCX+s*3.55, HY0+2.85, HHZ0+1.4+k*2.2, 0.005); }
  }
  // door + louvre on the housing
  B(1.1, 2.2, 0.08, team, TCX-2.0, HY0+1.1, HHZ1+0.05, 0.01);
  B(1.6, 1.2, 0.1, cladDk, TCX+2.0, HY0+3.3, HHZ1+0.06, 0.02);
  for(let k=0;k<5;k++) B(1.5, 0.05, 0.08, dark, TCX+2.0, HY0+2.85+k*0.22, HHZ1+0.13, 0.005);
  // gable opening for the hoist beam
  B(1.6, 1.8, 0.06, dark, TCX, HY1-1.0, HHZ1+0.04, 0.005);
  // roof ventilator + motor box
  CY(0.35, 0.35, 0.9, galv, TCX, HY1+2.4, HHCZ-2, 10); CY(0.6, 0.4, 0.25, galv, TCX, HY1+2.95, HHCZ-2, 10);
  // hoist beam (I-section) cantilevered out over the bunker side
  const BY = HY1-1.0, BZ0h = HHZ0+0.4, BZ1h = TZ1+4.2, BL = BZ1h-BZ0h, BCZ = (BZ0h+BZ1h)/2;
  B(0.14, 0.7, BL, yellow, TCX, BY, BCZ, 0.01);
  for(const dy of [-0.37, 0.37]) B(0.55, 0.1, BL, yellow, TCX, BY+dy, BCZ, 0.01);
  B(0.6, 0.9, 0.12, yellow, TCX, BY, BZ1h-0.06, 0.01);                       // end stop
  for(let k=0;k<8;k++){ const z = HHZ1+0.5+k*(BZ1h-HHZ1-0.8)/7; for(const s of [1,-1]) B(0.05, 0.6, 0.12, yellow, TCX+s*0.1, BY, z, 0.005); }  // stiffeners
  for(const s of [1,-1]) rod(V(TCX+s*0.25, HY1+1.6, HHZ1+0.1), V(TCX+s*0.25, BY+0.42, BZ1h-0.3), 0.05, steel);   // tie rods
  // trolley, hoist, rope, hook block
  const TRZ = BZ1h-1.6, HOOKY = 30.0;
  B(0.9, 0.5, 1.3, yellow, TCX, BY-0.65, TRZ, 0.03);
  for(const s of [1,-1]) for(const d of [-0.4,0.4]){ const w = CY(0.12,0.12,0.1,dark,TCX+s*0.32,BY-0.4,TRZ+d,8); w.rotation.z = PI/2; }
  B(0.8, 0.8, 1.0, cladDk, TCX, BY-1.3, TRZ, 0.03);
  { const dr = CY(0.32, 0.32, 0.9, steel, TCX, BY-1.35, TRZ+0.05, 12); dr.rotation.z = PI/2; }
  for(const d of [-0.15, 0.15]) rod(V(TCX+d, BY-1.7, TRZ), V(TCX+d, HOOKY+0.6, TRZ), 0.03, dark);
  B(0.6, 0.8, 0.5, yellow, TCX, HOOKY+0.3, TRZ, 0.03);
  { const sh = CY(0.3, 0.3, 0.55, steel, TCX, HOOKY+0.45, TRZ, 12); sh.rotation.x = PI/2; }
  CY(0.08, 0.08, 0.4, steel, TCX, HOOKY-0.25, TRZ, 6);
  { const hk = add(new THREE.TorusGeometry(0.25, 0.07, 6, 10, PI*1.4), steel, TCX, HOOKY-0.65, TRZ); hk.rotation.z = PI*0.8; }

  // caged ladder up the tower's +Z face (from the bunker roof to the parapet)
  {
    const LXc = TX1-3.9, zr = TZ1+0.3, y0 = 10.9, y1 = PY1+0.9;
    for(const d of [-0.25, 0.25]) B(0.06, y1-y0, 0.06, steel, LXc+d, (y0+y1)/2, zr, 0.005);
    for(let y=y0+0.3; y<y1-0.1; y+=0.3) B(0.5, 0.035, 0.035, steel, LXc, y, zr, 0.003);
    for(let y=12.5; y<TB-0.5; y+=3) for(const d of [-0.25,0.25]) B(0.06, 0.06, 0.32, steel, LXc+d, y, TZ1+0.15, 0.003);
    for(let y=13.5; y<y1-0.4; y+=1.2){ const h = add(new THREE.TorusGeometry(0.3, 0.025, 4, 10, PI), steel, LXc, y, zr); h.rotation.x = PI/2; }
    for(const a of [PI*0.25, PI*0.5, PI*0.75]) B(0.04, y1-13.5, 0.04, steel, LXc+Math.cos(a)*0.3, (13.5+y1-0.4)/2, zr+Math.sin(a)*0.3, 0.003);
  }
  // lightning-rod finials
  for(const [cx, cz, sx, sz] of corners){ CY(0.03, 0.03, 1.4, steel, cx+sx*0.2, PY1+0.38+0.68, cz+sz*0.2, 4); }

  // =====================================================================
  // PROOF-FIRING BUNKER (battered concrete block at the tower's foot)
  // =====================================================================
  const BX0 = -21.2, BX1 = HX0, BZ0 = TZ1, BZ1 = 15.6, BT = 9.6, BAT = 0.8;
  const aB = Math.atan2(BAT, BT-G);
  const zB = y => BZ1 - BAT*(y-G)/(BT-G);
  const xB = y => BX0 + BAT*(y-G)/(BT-G);
  frustum([[BX0,BZ0],[BX1,BZ0],[BX1,BZ1],[BX0,BZ1]], [[BX0+BAT,BZ0],[BX1,BZ0],[BX1,BZ1-BAT],[BX0+BAT,BZ1-BAT]], G, BT, conc);
  const onZ = (w,h,d,mat,x,y,off=0,bev=0.01) => { const m = B(w,h,d,mat,x,y,zB(y)+off,bev); m.rotation.x = -aB; return m; };
  const onX = (w,h,d,mat,z,y,off=0,bev=0.01) => { const m = B(d,h,w,mat,xB(y)-off,y,z,bev); m.rotation.z = -aB; return m; };
  BG(BX1-BX0+0.3, 0.6, BZ1-BZ0+0.3, concDk, (BX0+BX1)/2-0.15, (BZ0+BZ1)/2+0.15, G, 0.03);   // footing
  // roof slab + burster layer
  B(BX1-(BX0+0.4), 1.2, BZ1-0.4-BZ0, concDk, (BX0+0.4+BX1)/2, BT+0.6, (BZ0+BZ1-0.4)/2, 0.06);
  B(BX1-BX0-2.6, 0.6, BZ1-BZ0-2.6, conc, (BX0+BX1)/2-0.2, BT+1.5, (BZ0+BZ1)/2-0.2, 0.08);
  // formwork lines + tie holes on the two outer faces
  for(let y=1.5; y<BT-0.3; y+=1.2){
    onZ(BX1-BX0-BAT-0.3, 0.06, 0.05, concDk, (BX0+BAT+BX1)/2, y, 0.02);
    onX(BZ1-BZ0-BAT-0.3, 0.06, 0.05, concDk, (BZ0+BZ1-BAT)/2, y, 0.02);
  }
  for(let x=BX0+2.0; x<BX1-0.5; x+=2.4) if(Math.abs(x+15) > 3.2) onZ(0.05, BT-G-1.0, 0.05, concDk, x, (BT+G)/2, 0.02);
  for(let z=BZ0+2.4; z<BZ1-1.0; z+=2.4) onX(0.05, BT-G-1.0, 0.05, concDk, z, (BT+G)/2, 0.02);
  for(let y=2.1; y<BT-0.6; y+=1.2){
    for(let x=BX0+2.0+1.2; x<BX1-0.5; x+=2.4) if(Math.abs(x+15) > 3.4) onZ(0.1, 0.1, 0.04, dark, x, y, 0.01, 0.005);
    for(let z=BZ0+1.2; z<BZ1-1.0; z+=2.4) if(Math.abs(z-6.6) > 1.8) onX(0.1, 0.1, 0.04, dark, z, y, 0.01, 0.005);
  }
  // team band near the top of both outer faces
  onZ(BX1-BX0-BAT-0.2, 0.7, 0.06, team, (BX0+BAT+BX1)/2, BT-0.8, 0.03);
  onX(BZ1-BZ0-BAT-0.2, 0.7, 0.06, team, (BZ0+BZ1-BAT)/2, BT-0.8, 0.03);
  // gun embrasure on the +Z face
  {
    const ex = -15.0, ey0 = 1.6, ey1 = 7.2, ez1 = 16.6, ez0 = 14.2;
    BG(5.6, ey1-ey0, ez1-ez0, concLt, ex, (ez0+ez1)/2, ey0, 0.06);
    BG(5.6, ey0-G, ez1-ez0-0.1, concDk, ex, (ez0+ez1)/2-0.05, G, 0.04);
    // stepped reveal
    for(const [w, h, off, mat] of [[4.4, 3.8, 0.04, conc], [3.6, 3.0, 0.08, concDk], [2.8, 2.2, 0.12, steel]]){
      const yc = (ey0+ey1)/2, t = 0.25;
      B(w, t, 0.08, mat, ex, yc+h/2-t/2, ez1+off, 0.01); B(w, t, 0.08, mat, ex, yc-h/2+t/2, ez1+off, 0.01);
      B(t, h, 0.08, mat, ex-w/2+t/2, yc, ez1+off, 0.01); B(t, h, 0.08, mat, ex+w/2-t/2, yc, ez1+off, 0.01);
    }
    B(2.3, 1.7, 0.06, dark, ex, (ey0+ey1)/2, ez1+0.03, 0.005);
    // armoured shutters swung open, with hinges and bolts
    for(const s of [1,-1]){
      const sx = ex + s*2.3;
      B(1.0, 3.0, 0.2, steel, sx, (ey0+ey1)/2, ez1+0.12, 0.03);
      for(let k=0;k<3;k++){ CY(0.08,0.08,0.5,dark, ex+s*1.75, ey0+1.4+k*1.25, ez1+0.12, 8); }
      for(let i=0;i<2;i++) for(let j=0;j<5;j++) CY(0.05,0.05,0.06,dark, sx-0.25+i*0.5, (ey0+ey1)/2-1.2+j*0.6, ez1+0.24, 6).rotation.x = PI/2;
    }
    // blast visor + side fins
    const vz = (ez0+ez1)/2;
    B(6.6, 0.6, 3.0, concDk, ex, ey1+0.3, vz, 0.06);
    B(6.8, 0.12, 0.2, steel, ex, ey1+0.66, vz+1.5, 0.01);
    for(const s of [1,-1]){ BG(0.7, ey1-G+0.6, 3.0, conc, ex+s*3.15, vz, G, 0.05); }
    // range lamps
    for(const s of [1,-1]){ B(0.3, 0.4, 0.3, red, ex+s*3.15, ey1+0.6+0.2, vz+1.0, 0.03); }
  }
  // rear (-X) face: blast door, louvres, ladder
  {
    const dz = 6.6;
    onX(3.4, 4.0, 0.2, concLt, dz, G+2.2, 0.08);
    onX(2.6, 3.4, 0.16, steel, dz, G+1.9, 0.2);
    onX(0.1, 3.4, 0.08, dark, dz, G+1.9, 0.3);
    for(let i=0;i<2;i++) for(let j=0;j<4;j++) onX(0.1, 0.1, 0.06, dark, dz-0.8+i*1.6, G+0.6+j*0.85, 0.3, 0.005);
    for(const s of [1,-1]) onX(0.25, 0.5, 0.12, steel, dz+s*1.15, G+2.6, 0.3);
    onX(3.0, 0.4, 0.5, concDk, dz, G+4.4, 0.25);                              // door hood
    for(const lz of [1.6, 12.0]){
      onX(1.6, 1.2, 0.2, cladDk, lz, 6.4, 0.1);
      for(let k=0;k<5;k++) onX(1.5, 0.06, 0.1, dark, lz, 5.95+k*0.22, 0.22);
    }
    // ladder up the battered face onto the roof
    const lz = 10.0, y0 = G, y1 = BT+1.2;
    for(const d of [-0.25, 0.25]) rod(V(xB(y0)-0.25, y0, lz+d), V(xB(BT)-0.25, BT, lz+d), 0.03, steel);
    for(let y=y0+0.3; y<BT-0.1; y+=0.3) B(0.035, 0.035, 0.5, steel, xB(y)-0.25, y, lz, 0.003);
    for(const d of [-0.25, 0.25]){ rod(V(xB(BT)-0.25, BT, lz+d), V(xB(BT)-0.25, y1+1.0, lz+d), 0.03, steel); rod(V(xB(BT)-0.25, y1+1.0, lz+d), V(xB(BT)+0.5, y1, lz+d), 0.03, steel); }
    for(let y=1.2; y<BT; y+=2.4) for(const d of [-0.25,0.25]) B(0.3, 0.05, 0.05, steel, xB(y)-0.12, y, lz+d, 0.003);
  }
  // roof furniture: cupola, periscopes, vents, hatch, railing
  {
    const ry = BT+1.8, cx = -13.0, cz = 4.0;
    CY(1.1, 1.2, 1.4, steel, cx, ry+0.7, cz, 14);
    { const d = add(new THREE.SphereGeometry(1.1, 14, 6, 0, PI*2, 0, PI/2), steel, cx, ry+1.4, cz); }
    for(let k=0;k<6;k++){ const a = k*PI/3; const sl = B(0.5, 0.12, 0.1, dark, cx+Math.cos(a)*1.12, ry+1.1, cz+Math.sin(a)*1.12, 0.01); sl.rotation.y = -a+PI/2; }
    CY(0.12, 0.12, 0.6, dark, cx, ry+2.7, cz, 6);
    for(const [px, pz] of [[-17.5, 1.0], [-17.5, 9.5], [-12.5, 11.5]]){ B(0.3, 0.9, 0.3, steel, px, ry+0.45, pz, 0.03); B(0.4, 0.25, 0.25, dark, px, ry+0.95, pz+0.1, 0.02); }
    for(const [vx, vz] of [[-19.0, 4.5], [-19.0, 8.5], [-15.5, 12.5], [-11.0, 12.5], [-15.5, 0.5]]){ CY(0.25,0.25,0.8,galv,vx,ry+0.4,vz,8); CY(0.45,0.3,0.2,galv,vx,ry+0.9,vz,8); }
    BG(1.4, 0.3, 1.4, steel, -12.0, 8.5, ry, 0.03); B(1.2, 0.08, 1.2, cladDk, -12.0, ry+0.33, 8.5, 0.01);
    // railing along the outer roof edges
    const yr = BT+1.2, xr = BX0+0.7, zr = BZ1-0.7;
    for(let z=BZ0+0.6; z<=zr+0.01; z+=1.5) B(0.06, 1.1, 0.06, yellow, xr, yr+0.55, z, 0.005);
    for(let x=xr; x<=BX1-0.3; x+=1.5) B(0.06, 1.1, 0.06, yellow, x, yr+0.55, zr, 0.005);
    for(const h of [0.55, 1.05]){
      B(0.06, 0.06, zr-BZ0-0.6, yellow, xr, yr+h, (BZ0+0.6+zr)/2, 0.005);
      B(BX1-0.3-xr, 0.06, 0.06, yellow, (xr+BX1-0.3)/2, yr+h, zr, 0.005);
    }
  }

  // =====================================================================
  // TWO STACKS against the hall's -Z wall
  // =====================================================================
  const STH = 36, SZc = -15.6;
  stackX.forEach(sx => {
    BG(3.0, 3.6, 2.8, concDk, sx, SZc+0.2, G, 0.05);
    for(const d of [-1,1]) B(3.1, 0.2, 0.2, stone, sx, G+3.5, SZc+0.2+d*1.35, 0.01);
    const y0 = G+3.6, r0 = 1.15, r1 = 0.82;
    const rAt = y => r0 - (r0-r1)*(y-y0)/(STH-y0);
    CY(r1, r0, STH-y0, brick, sx, (STH+y0)/2, SZc, 16);
    for(let k=1;k<9;k++){ const y = y0 + k*3.4; CY(rAt(y)+0.04, rAt(y)+0.04, 0.18, steel, sx, y, SZc, 16); }
    for(const [y, h] of [[STH-5.0, 1.4], [STH-7.6, 0.6]]) CY(rAt(y)+0.05, rAt(y)+0.06, h, team, sx, y, SZc, 16);
    CY(r1+0.14, r1+0.14, 0.6, brickDk, sx, STH-0.3, SZc, 16);
    CY(r1-0.02, r1-0.02, 0.1, dark, sx, STH+0.03, SZc, 16);
    for(const a of [0, PI]) B(0.18, 0.18, 0.18, red, sx + Math.cos(a)*(r1+0.15), STH-1.0, SZc + Math.sin(a)*(r1+0.15), 0.03);
    // ladder on the +X side with hoops
    const xa = y => sx + rAt(y) + 0.18;
    for(const d of [-0.22, 0.22]) rod(V(xa(y0), y0, SZc+d), V(xa(STH-0.8), STH-0.8, SZc+d), 0.025, steel);
    for(let y=y0+0.3; y<STH-1.0; y+=0.6) rod(V(xa(y), y, SZc-0.22), V(xa(y), y, SZc+0.22), 0.018, steel, 4);
    for(let y=y0+2.5; y<STH-1.4; y+=2.0){ const h = add(new THREE.TorusGeometry(0.3, 0.022, 4, 10, PI), steel, xa(y), y, SZc); h.rotation.x = PI/2; h.rotation.z = -PI/2; }
    // flue duct into the hall wall
    B(1.2, 1.3, 1.9, cladDk, sx, 8.6, -AZ-0.85, 0.04);
    for(const d of [-0.6, 0.6]) B(1.35, 1.45, 0.12, steel, sx, 8.6, -AZ-0.85+d, 0.01);
  });
  // =====================================================================
  // EXTRA STRUCTURE DETAIL: tower downpipes, parapet floodlights, wall-tie anchor plates
  // =====================================================================
  // downpipes on the tower's -Z and -X faces, from under the cornice to the plinth
  for(const [ax, s, c, u] of [['z',-1,TZ0,TCX-1.85],['z',-1,TZ0,TCX+1.85],['x',-1,TX0,-11.7],['x',-1,TX0,-6.3]]){
    const f = {ax, s, c}, y0 = G+1.4, y1 = TB-0.1;
    const P = (w,h,d,mat,y,off) => FB(f, u, y, w, h, d, off, mat, 0.01);
    const pipe = f.ax === 'x' ? CY(0.11, 0.11, y1-y0, galv, c+s*0.38, (y0+y1)/2, u, 8) : CY(0.11, 0.11, y1-y0, galv, u, (y0+y1)/2, c+s*0.38, 8);
    P(0.42, 0.5, 0.5, galv, y1-0.1, 0.3);                       // hopper head
    P(0.3, 0.3, 0.5, galv, y0+0.1, 0.3);                        // shoe
    for(let y=y0+2.5; y<y1-1; y+=4.2) P(0.32, 0.1, 0.45, steel, y, 0.22);   // brackets
  }
  // floodlights on the tower parapet, one per side
  for(const [px, pz, rx, rz] of [[TX0+0.05, TCZ, -1, 0], [TX1+0.2, TCZ, 1, 0], [TCX, TZ0-0.2, 0, -1], [TCX, TZ1+0.2, 0, 1]]){
    B(0.14, 1.2, 0.14, steel, px, PY1+0.18+0.6, pz, 0.01);
    B(0.12+Math.abs(rx)*0.4, 0.1, 0.12+Math.abs(rz)*0.4, steel, px+rx*0.2, PY1+1.15, pz+rz*0.2, 0.01);
    const hd = B(0.5+Math.abs(rz)*0.2, 0.4, 0.5+Math.abs(rx)*0.2, dark, px+rx*0.45, PY1+1.0, pz+rz*0.45, 0.03);
    B(0.06+Math.abs(rz)*0.5, 0.3, 0.06+Math.abs(rx)*0.5, lamp, px+rx*0.72, PY1+0.98, pz+rz*0.72, 0.01);
  }
  // star anchor plates (wall ties) on the hall piers and clerestory piers
  for(const s of [1,-1]){
    const f = {ax:'z', s, c:s*AZ}, fc = {ax:'z', s, c:s*NZ};
    piers.forEach((x, i) => {
      const xx = i===0 ? x+0.4 : i===8 ? x-0.4 : x;
      FA(f, cyl(0.26, 0.26, 0.06, 8).rotateX(PI/2), xx, 8.6, 0.38, dark);
      FB(f, xx, 8.6, 0.08, 0.7, 0.05, 0.42, dark, 0.005);
      FA(fc, cyl(0.24, 0.24, 0.06, 8).rotateX(PI/2), xx, (AT+0.4+NH)/2+0.6, 0.33, dark);
    });
  }
}});
