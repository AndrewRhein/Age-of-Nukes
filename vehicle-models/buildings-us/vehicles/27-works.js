registerVehicle({ id:'works', name:'Artillery factory', nation:'United States', role:'Builds artillery and rocket artillery', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI;
  const team = mats.team;

  // ---------- materials ----------
  const brick   = paint(0x8c4330), brickDk = paint(0x6a2e21), stone = paint(0xc9c0ae);
  const conc    = paint(0xb4afa4), concDk = paint(0x96928a), asph = M(0x3b3c3e), asphLt = M(0x4a4b4c);
  const clad    = paint(0x9aa3a6), cladDk = paint(0x7d8689), roof = paint(0x5c6266), roofDk = paint(0x4a5054);
  const frame   = M(0x2b343a, {roughness:0.6}), glass = mats.glass, steel = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const earth   = paint(0x6e5b3c), earthDk = paint(0x5a4a30), grass = paint(0x5e7a3b), gravel = paint(0x8c877b), ballast = paint(0x6f6a62);
  const yellow  = paint(0xd9a21c), white = M(0xe8e6df), od = paint(0x4b5535), odDk = paint(0x3c4429), tan = paint(0xb39a6c);
  const wood    = paint(0x8a6a3e), woodDk = paint(0x6b5130), galv = M(0x9ea4a6, {roughness:0.5}), red = mats.red, lamp = mats.lamp;
  const crateG  = paint(0x56603c), fence = M(0x8e9496, {roughness:0.5}), mesh = M(0x9aa0a2, {transparent:true, opacity:0.22, roughness:0.5, side:THREE.DoubleSide});
  const tie = paint(0x4a3a2a), rail = M(0x5a5450, {roughness:0.5}), brass = mats.brass;

  const G = 0.15;                       // lot surface level
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const B = (w,h,d,mat,x,y,z,bev=0.03,p) => add(box(w,h,d,bev), mat, x,y,z,p);
  const BG = (w,h,d,mat,x,z,y0=G,bev=0.03,p) => add(box(w,h,d,bev), mat, x,y0+h/2,z,p);
  const CY = (rt,rb,h,mat,x,y,z,seg=12,p) => add(cyl(rt,rb,h,seg), mat, x,y,z,p);
  const CX = (r,len,mat,x,y,z,seg=12,p,r2) => { const m = add(cyl(r2==null?r:r2,r,len,seg), mat, x,y,z,p); m.rotation.z = -PI/2; return m; };
  const CZ = (r,len,mat,x,y,z,seg=12,p) => { const m = add(cyl(r,r,len,seg), mat, x,y,z,p); m.rotation.x = PI/2; return m; };
  // box from point a to point b (cross-section w × h)
  function beam(a, b, w, h, mat, p){
    const d = b.clone().sub(a), L = d.length();
    const m = add(new THREE.BoxGeometry(L, h, w), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, p);
    m.quaternion.setFromUnitVectors(V(1,0,0), d.normalize());
    return m;
  }
  function rod(a, b, r, mat, p, seg=6){
    const d = b.clone().sub(a), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, p);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }

  // =====================================================================
  // LOT
  // =====================================================================
  const LX = 44, LZ = 34;
  B(LX, 0.12, LZ, asph, 0, 0.06, 0, 0.02);                              // base asphalt
  BG(LX-0.2, 0.03, 1.0, gravel, 0, -16.4, 0.12, 0.01);                   // ballast strip edge
  // concrete apron + crane yard + front yard
  BG(22.6, 0.03, 13.6, conc, 10.9, 4.3, 0.12, 0.01);                     // apron
  BG(12.4, 0.03, 12.8, concDk, -6.5, 4.4, 0.12, 0.01);                   // crane yard pad
  BG(15.0, 0.03, 11.6, conc, 14.6, -8.5, 0.12, 0.01);                    // front yard
  // gravel range strip
  BG(27.0, 0.03, 4.8, gravel, -0.5, 14.4, 0.12, 0.01);
  // grass verges
  BG(0.9, 0.02, 33.6, grass, 21.5, 0, 0.12, 0.01);

  // =====================================================================
  // MACHINE SHOP (brick + steel, sawtooth roof)
  // =====================================================================
  const SX0 = -21, SX1 = 7, SZ0 = -14, SZ1 = -3, SH = 10.5;           // walls
  const SCX = (SX0+SX1)/2, SCZ = (SZ0+SZ1)/2, SW = SX1-SX0, SD = SZ1-SZ0;
  BG(SW+0.3, 0.9, SD+0.3, concDk, SCX, SCZ, G, 0.03);                    // plinth
  BG(SW, SH-G, SD, brick, SCX, SCZ, G, 0.02);                           // brick mass
  B(SW+0.5, 0.35, SD+0.5, stone, SCX, SH+0.1, SCZ, 0.04);               // cornice
  B(SW+0.2, 0.25, SD+0.2, brickDk, SCX, SH-0.5, SCZ, 0.02);             // brick string course
  // bays on both long sides
  const bays = []; for(let i=0;i<7;i++) bays.push(SX0 + 2 + i*4);
  function archShape(w, hRect, inset=0){
    const s = new THREE.Shape(), r = w/2 - inset;
    s.moveTo(-r, inset); s.lineTo(r, inset); s.lineTo(r, hRect); s.absarc(0, hRect, r, 0, PI, false); s.lineTo(-r, inset);
    return s;
  }
  function archGeo(w, hRect, depth, ring=0){
    const s = archShape(w, hRect);
    if(ring){ const h = archShape(w-2*ring, hRect, 0); h.curves.forEach(()=>{}); const hp = new THREE.Path(); const r = w/2-ring;
      hp.moveTo(-r, ring); hp.lineTo(-r, hRect); hp.absarc(0, hRect, r, PI, 0, true); hp.lineTo(r, ring); hp.lineTo(-r, ring); s.holes.push(hp); }
    const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:false, curveSegments:10});
    g.translate(0,0,-depth/2);
    return g;
  }
  function shopSide(sgn){                                                // sgn=+1 → +Z wall, -1 → -Z wall
    const zf = sgn > 0 ? SZ1 : SZ0, rotY = sgn > 0 ? 0 : PI;
    // pilasters
    for(let i=0;i<=7;i++){
      const x = SX0 + i*4;
      const xx = i===0 ? x+0.4 : i===7 ? x-0.4 : x;
      BG(0.8, SH-0.2-G, 0.35, brick, xx, zf + sgn*0.17, G, 0.02);
      B(0.95, 0.3, 0.5, stone, xx, SH-0.3, zf + sgn*0.22, 0.03);           // pier cap
      B(0.95, 0.5, 0.45, stone, xx, G+0.65, zf + sgn*0.2, 0.03);           // pier base
    }
    bays.forEach((x, bi) => {
      const sill = 2.1, rect = 5.6, w = 2.4;
      // brick arch surround (voussoirs)
      const ar = add(archGeo(w+0.5, rect, 0.12, 0.28), brickDk, x, sill, zf + sgn*0.06); ar.rotation.y = rotY;
      // glass
      const gl = add(archGeo(w, rect, 0.04), glass, x, sill, zf + sgn*0.02); gl.rotation.y = rotY;
      // steel window frame ring
      const fr = add(archGeo(w, rect, 0.07, 0.09), frame, x, sill, zf + sgn*0.045); fr.rotation.y = rotY;
      // mullions + transoms
      for(const dx of [-0.4, 0.4]) B(0.06, rect+0.95, 0.07, frame, x+dx, sill+(rect+0.95)/2, zf + sgn*0.05, 0.005);
      for(let k=1;k<=5;k++) B(w-0.1, 0.06, 0.07, frame, x, sill + k*rect/5.2, zf + sgn*0.05, 0.005);
      // stone sill + keystone
      B(w+0.5, 0.18, 0.3, stone, x, sill-0.08, zf + sgn*0.12, 0.03);
      B(0.4, 0.5, 0.18, stone, x, sill+rect+w/2+0.12, zf + sgn*0.1, 0.02);
      // team fascia segment (between pilasters, below cornice)
      B(3.0, 0.5, 0.06, team, x, SH-1.15, zf + sgn*0.03, 0.01);
      B(3.0, 0.08, 0.1, stone, x, SH-0.86, zf + sgn*0.05, 0.01);
      B(3.0, 0.08, 0.1, stone, x, SH-1.44, zf + sgn*0.05, 0.01);
    });
  }
  shopSide(1); shopSide(-1);

  // sawtooth roof: 7 teeth, glazing faces the front (+X)
  const RT = 13.9;
  for(let i=0;i<7;i++){
    const x0 = SX0 + i*4, x1 = x0 + 4;
    extrude([[x0, SH+0.25],[x1, SH+0.25],[x1, RT],[x1-0.25, RT]], SD, roof, SCZ, undefined, 0.03);
    // north-light glazing on the vertical face
    B(0.05, RT-SH-0.85, SD-0.8, glass, x1+0.02, (SH+0.6+RT-0.25)/2, SCZ, 0.005);
    for(let k=0;k<=8;k++) B(0.07, RT-SH-0.75, 0.07, frame, x1+0.04, (SH+0.6+RT-0.15)/2, SZ0+0.4+k*(SD-0.8)/8, 0.005);
    B(0.08, 0.07, SD-0.8, frame, x1+0.04, (SH+RT)/2+0.2, SCZ, 0.005);
    // ridge cap + valley gutter
    B(0.45, 0.14, SD+0.3, roofDk, x1-0.12, RT+0.05, SCZ, 0.02);
    B(0.5, 0.18, SD+0.5, galv, x0+0.25, SH+0.32, SCZ, 0.02);
    // standing seams on the slope
    const sl = Math.atan2(RT-SH-0.25, 3.75), Ls = Math.hypot(RT-SH-0.25, 3.75);
    for(let k=0;k<6;k++){
      const z = SZ0 + 0.9 + k*(SD-1.8)/5;
      const sm = B(Ls, 0.05, 0.05, roofDk, (x0+x1-0.25)/2, (SH+0.25+RT)/2+0.02, z, 0.005); sm.rotation.z = sl;
    }
    // roof ventilator on every other tooth
    if(i%2===0){
      const vx = x0+1.6, vy = SH+0.25 + (RT-SH-0.25)*(1.6/3.75);
      CY(0.35, 0.35, 0.9, galv, vx, vy+0.3, SCZ+2.5, 10);
      CY(0.55, 0.4, 0.25, galv, vx, vy+0.85, SCZ+2.5, 10);
      CY(0.35, 0.35, 0.9, galv, vx, vy+0.3, SCZ-2.5, 10);
      CY(0.55, 0.4, 0.25, galv, vx, vy+0.85, SCZ-2.5, 10);
    }
  }
  // gable-end parapets over the teeth at both long sides (brick triangles)
  for(const sgn of [1,-1]){
    const zf = sgn > 0 ? SZ1 : SZ0;
    for(let i=0;i<7;i++){
      const x0 = SX0 + i*4, x1 = x0+4;
      extrude([[x0, SH+0.25],[x1, SH+0.25],[x1, RT+0.15],[x1-0.4, RT+0.15]], 0.3, brick, zf - sgn*0.05, undefined, 0.02);
      const cp = Math.atan2(RT-SH, 3.6), Lc = Math.hypot(RT-SH, 3.6);
      const c = B(Lc, 0.14, 0.42, stone, (x0+x1-0.4)/2, (SH+RT)/2+0.32, zf - sgn*0.05, 0.02); c.rotation.z = cp;
    }
  }

  // front gable (x = SX1): big vehicle door, sign, flanking windows
  {
    const xf = SX1;
    BG(0.2, 7.2, 7.4, concDk, xf+0.05, SCZ, G, 0.02);                    // door surround
    BG(0.12, 6.6, 6.4, galv, xf+0.15, SCZ, G, 0.01);                     // roller door
    for(let k=0;k<22;k++) B(0.06, 0.05, 6.4, cladDk, xf+0.22, G+0.2+k*0.3, SCZ, 0.005);
    B(0.5, 0.55, 6.8, steel, xf+0.28, G+6.85, SCZ, 0.03);                // door drum box
    for(const dz of [-3.35, 3.35]) BG(0.25, 1.0, 0.25, yellow, xf+0.35, SCZ+dz, G, 0.03); // door bollards
    B(0.12, 1.3, 6.0, team, xf+0.08, 8.35, SCZ, 0.02);                   // team sign panel
    B(0.16, 0.12, 6.2, stone, xf+0.1, 7.65, SCZ, 0.01);
    B(0.16, 0.12, 6.2, stone, xf+0.1, 9.05, SCZ, 0.01);
    B(0.1, 0.5, 4.0, white, xf+0.16, 8.35, SCZ, 0.01);                   // blank lettering band
    for(const dz of [-4.4, 4.4]){
      const z = SCZ + dz;
      const gl = add(archGeo(1.2, 4.0, 0.04), glass, xf+0.02, 2.6, z); gl.rotation.y = PI/2;
      const fr = add(archGeo(1.2, 4.0, 0.07, 0.08), frame, xf+0.045, 2.6, z); fr.rotation.y = PI/2;
      const ar = add(archGeo(1.6, 4.0, 0.1, 0.2), brickDk, xf+0.05, 2.6, z); ar.rotation.y = PI/2;
      B(0.07, 4.5, 0.06, frame, xf+0.05, 2.6+2.25, z, 0.005);
      for(let k=1;k<4;k++) B(0.07, 0.06, 1.1, frame, xf+0.05, 2.6+k, z, 0.005);
      B(0.3, 0.16, 1.6, stone, xf+0.12, 2.55, z, 0.02);
      // wall pack light
      B(0.3, 0.25, 0.4, dark, xf+0.15, 8.0, z, 0.03);
      B(0.05, 0.08, 0.3, lamp, xf+0.31, 7.92, z, 0.01);
    }
    // personnel door with canopy
    BG(0.1, 2.2, 1.0, team, xf+0.05, SZ0+1.4, G+0.9, 0.01);
    BG(0.6, 0.9, 1.6, conc, xf+0.3, SZ0+1.4, G, 0.03);                  // stoop
    B(1.0, 0.1, 1.5, steel, xf+0.5, G+3.35, SZ0+1.4, 0.02);
    rod(V(xf, G+4.2, SZ0+0.75), V(xf+0.95, G+3.4, SZ0+0.75), 0.03, steel);
    rod(V(xf, G+4.2, SZ0+2.05), V(xf+0.95, G+3.4, SZ0+2.05), 0.03, steel);
  }
  // rear end (x = SX0) – a plain door and louvres
  {
    const xr = SX0;
    BG(0.1, 2.2, 1.0, team, xr-0.05, SZ1-0.8, G+0.9, 0.01);
    for(const dz of [-2.8, 0, 2.8]){ B(0.12, 1.1, 1.6, cladDk, xr-0.06, 9.05, SCZ+dz, 0.02); for(let k=0;k<4;k++) B(0.06, 0.05, 1.5, dark, xr-0.13, 8.7+k*0.24, SCZ+dz, 0.005); }
  }
  // rail-side loading doors on the back wall (-Z) and a loading platform
  BG(20, 1.1, 1.3, conc, -8, SZ0-0.65, G, 0.03);                         // rail dock
  for(let i=0;i<10;i++) BG(0.15, 0.95, 0.1, dark, -17.5+i*2, SZ0-1.32, G, 0.01);  // rubber bumpers
  // downpipes on piers (+Z side)
  for(let i=1;i<7;i+=2){
    const x = SX0 + i*4;
    for(const sgn of [1,-1]){
      const zf = (sgn > 0 ? SZ1 : SZ0) + sgn*0.42;
      CY(0.08, 0.08, SH-G-0.2, galv, x+0.5, (SH+G)/2, zf, 8);
      B(0.3, 0.25, 0.3, galv, x+0.5, SH+0.0, zf, 0.02);
      B(0.4, 0.1, 0.3, conc, x+0.65, G+0.05, zf, 0.01);
    }
  }
  // wall-pack lights on piers
  for(let i=1;i<7;i++){
    for(const sgn of [1,-1]){
      const zf = (sgn > 0 ? SZ1 : SZ0) + sgn*0.35;
      B(0.35, 0.3, 0.3, dark, SX0+i*4-0.0, 7.5, zf + sgn*0.15, 0.03);
      B(0.28, 0.05, 0.2, lamp, SX0+i*4, 7.33, zf + sgn*0.2, 0.01);
    }
  }
  // personnel doors in two bays on +Z side
  for(const x of [bays[1], bays[5]]){
    BG(1.0, 2.1, 0.1, frame, x, SZ1+0.03, G+0.4, 0.01);
    BG(0.9, 2.0, 0.08, team, x, SZ1+0.08, G+0.45, 0.01);
    BG(1.6, 0.45, 1.2, conc, x, SZ1+0.6, G, 0.03);
    B(1.4, 0.08, 1.0, steel, x, G+2.95, SZ1+0.5, 0.01);
  }

  // =====================================================================
  // FORGE (barrel forging shop) + STACK
  // =====================================================================
  const FX0 = -21.2, FX1 = -13, FZ0 = 0, FZ1 = 9.6, FH = 8;
  const FCX = (FX0+FX1)/2, FCZ = (FZ0+FZ1)/2;
  BG(FX1-FX0+0.3, 0.5, FZ1-FZ0+0.3, concDk, FCX, FCZ, G, 0.02);
  BG(FX1-FX0, FH-G, FZ1-FZ0, clad, FCX, FCZ, G, 0.02);
  // gable roof along X
  {
    // build gable roof as plate in (z,y) profile extruded along x: use extrude in a rotated group
    const gR = group(FCX, 0, FCZ);
    gR.rotation.y = PI/2;
    const sh = [[-(FZ1-FZ0)/2-0.35, FH-0.05],[(FZ1-FZ0)/2+0.35, FH-0.05],[(FZ1-FZ0)/2+0.35, FH+0.1],[0, FH+2.3],[-(FZ1-FZ0)/2-0.35, FH+0.1]];
    extrude(sh, FX1-FX0+0.5, roof, 0, gR, 0.03);
    // roof monitor (raised ventilating ridge with louvres)
    BG(FX1-FX0-1.5, 1.3, 2.2, cladDk, FCX, FCZ, FH+1.8, 0.02);
    extrude([[-1.4, FH+3.05],[1.4, FH+3.05],[0, FH+3.75]], FX1-FX0-1.2, roofDk, 0, gR, 0.02);
    for(let k=0;k<12;k++){
      const x = FX0+1.2 + k*(FX1-FX0-2.4)/11;
      for(const s of [1,-1]) B(0.5, 0.06, 0.08, dark, x, FH+2.45, FCZ + s*1.13, 0.005);
      for(const s of [1,-1]) B(0.5, 0.06, 0.08, dark, x, FH+2.75, FCZ + s*1.13, 0.005);
    }
  }
  // corrugation ribs on the forge's visible walls
  for(let k=0;k<26;k++){
    const x = FX0+0.3 + k*(FX1-FX0-0.6)/25;
    B(0.08, FH-G-0.6, 0.06, cladDk, x, (FH+G)/2+0.25, FZ1+0.03, 0.005);
    B(0.08, FH-G-0.6, 0.06, cladDk, x, (FH+G)/2+0.25, FZ0-0.03, 0.005);
  }
  for(let k=0;k<28;k++){
    const z = FZ0+0.3 + k*(FZ1-FZ0-0.6)/27;
    if(Math.abs(z-FCZ) < 2.7) continue;                                  // door opening
    B(0.06, FH-G-0.6, 0.08, cladDk, FX1+0.03, (FH+G)/2+0.25, z, 0.005);
  }
  // team bands on both long sides + front gable band
  for(const s of [1,-1]) B(FX1-FX0-0.4, 0.55, 0.06, team, FCX, FH-0.6, (s>0?FZ1:FZ0)+s*0.08, 0.01);
  B(0.06, 0.55, FZ1-FZ0-0.4, team, FX1+0.08, FH-0.6, FCZ, 0.01);
  // forge door (open) showing the glowing furnace
  BG(0.12, 6.2, 5.4, dark, FX1+0.02, FCZ, G, 0.01);
  BG(0.05, 1.6, 2.0, M(0xff7a1a, {emissive:0xff5a00, emissiveIntensity:0.9}), FX1+0.07, FCZ-0.8, G+0.3, 0.005);
  BG(0.06, 2.2, 2.8, M(0x3a3a3a), FX1+0.06, FCZ-0.8, G+1.9, 0.01);   // furnace hood shadow
  BG(0.06, 1.0, 1.6, steel, FX1+0.07, FCZ+1.4, G, 0.01);              // press base
  BG(0.4, 0.3, 6.0, steel, FX1+0.3, FCZ, G+6.2, 0.02);                // door header
  // sliding door leaves parked beside the opening
  for(const s of [1,-1]){ BG(0.15, 6.4, 2.9, cladDk, FX1+0.2, FCZ + s*4.0, G, 0.02); B(0.1, 0.12, 5.6, steel, FX1+0.32, G+6.5, FCZ+s*3.3, 0.01); }
  // side intake units on forge +Z wall
  for(const x of [-19, -15.5]){
    BG(1.6, 1.6, 0.9, cladDk, x, FZ1+0.45, G, 0.03);
    B(1.4, 1.2, 0.05, dark, x, G+0.9, FZ1+0.92, 0.005);
    for(let k=0;k<5;k++) B(1.3, 0.05, 0.08, galv, x, G+0.45+k*0.22, FZ1+0.95, 0.005);
  }
  // door for staff on +Z wall
  BG(1.0, 2.1, 0.1, team, -17.3, FZ1+0.05, G+0.45, 0.01);
  BG(1.6, 0.45, 1.1, conc, -17.3, FZ1+0.55, G, 0.03);

  // stack
  const STX = -18, STZ = -1.55, STH = 25;
  BG(3.2, 1.6, 2.8, conc, STX, STZ, G, 0.05);
  CY(0.85, 1.2, STH-1.6-G, brick, STX, (STH+1.6+G)/2, STZ, 16);
  for(let k=1;k<7;k++){
    const y = 1.6 + k*3.1, r = 1.2 - (1.2-0.85)*(y-1.6)/(STH-1.6) + 0.04;
    CY(r, r, 0.18, steel, STX, y, STZ, 16);
  }
  { const y = 21.0, r = 1.2 - 0.35*(y-1.6)/(STH-1.6) + 0.05; CY(r, r+0.01, 1.3, team, STX, y, STZ, 16); }
  { const y = 18.2, r = 1.2 - 0.35*(y-1.6)/(STH-1.6) + 0.05; CY(r, r+0.01, 0.6, team, STX, y, STZ, 16); }
  CY(0.98, 0.98, 0.5, brickDk, STX, STH-0.25, STZ, 16);                // corbelled cap
  CY(0.8, 0.8, 0.12, dark, STX, STH+0.02, STZ, 16);                    // soot top
  // stack ladder with safety hoops (on the +X side)
  {
    const lad = [];
    for(let k=0;k<2;k++){
      const dz = k ? 0.25 : -0.25;
      rod(V(STX+1.32, 1.7, STZ+dz), V(STX+0.99, STH-0.6, STZ+dz), 0.025, steel);
    }
    for(let k=0;k<8;k++){
      const y = 3.5 + k*2.6, xx = STX + 1.32 - (0.33)*(y-1.7)/(STH-2.3);
      rod(V(xx, y, STZ-0.25), V(xx, y, STZ+0.25), 0.02, steel);
      const hp = add(new THREE.TorusGeometry(0.42, 0.025, 4, 10, PI), steel, xx-0.02, y+0.5, STZ);
      hp.rotation.x = -PI/2; hp.rotation.z = -PI/2; hp.position.x = xx;
    }
    // aircraft warning lights
    for(const a of [0, PI]){ B(0.18, 0.18, 0.18, red, STX + Math.cos(a)*1.0, STH-0.8, STZ + Math.sin(a)*1.0, 0.03); }
  }
  // flue duct from forge to stack
  B(1.0, 1.0, 1.4, cladDk, STX, 6.8, (STZ+FZ0)/2+0.45, 0.03);
  B(1.3, 0.2, 0.2, steel, STX, 6.2, FZ0-0.1, 0.02);

  // =====================================================================
  // CRANE YARD + BARREL RACKS
  // =====================================================================
  const CX0 = -12.4, CX1 = -0.8, CRZ0 = -1.6, CRZ1 = 10.5, CRH = 8.2;
  const colXs = [-12.2, -8.4, -4.6, -0.9];
  for(const z of [CRZ0, CRZ1]){
    for(const x of colXs){
      BG(0.7, 0.3, 0.7, concDk, x, z, G, 0.03);
      BG(0.38, CRH-G-0.3, 0.38, yellow, x, z, G+0.3, 0.02);
      // knee brace
      beam(V(x+ (x<-1?0.2:-0.2), CRH-1.6, z), V(x+(x<-1?1.0:-1.0), CRH-0.3, z), 0.14, 0.14, yellow);
    }
    B(CX1-CX0+0.6, 0.55, 0.42, yellow, (CX0+CX1)/2, CRH+0.27, z, 0.02);  // runway girder
    B(CX1-CX0+0.6, 0.08, 0.12, steel, (CX0+CX1)/2, CRH+0.58, z, 0.005);  // crane rail
  }
  // bridge girder with trolley and hook
  {
    const bx = -6.6, span = CRZ1 - CRZ0;
    for(const z of [CRZ0, CRZ1]){ B(2.2, 0.55, 0.55, yellow, bx, CRH+0.88, z, 0.03); for(const dx of [-0.75,0.75]) CZ(0.16, 0.2, dark, bx+dx, CRH+0.7, z+(z>3?-0.18:0.18), 10); }
    for(const dx of [-0.55, 0.55]) B(0.35, 0.85, span+0.2, yellow, bx+dx, CRH+1.25, (CRZ0+CRZ1)/2, 0.02);
    B(1.5, 0.08, span-0.4, yellow, bx, CRH+1.7, (CRZ0+CRZ1)/2, 0.01);    // walkway
    for(let k=0;k<=8;k++) rod(V(bx+0.75, CRH+1.7, CRZ0+0.3+k*(span-0.6)/8), V(bx+0.75, CRH+2.6, CRZ0+0.3+k*(span-0.6)/8), 0.025, yellow);
    beam(V(bx+0.75, CRH+2.6, CRZ0+0.3), V(bx+0.75, CRH+2.6, CRZ1-0.3), 0.05, 0.05, yellow);
    // control cab
    B(1.2, 1.0, 1.0, yellow, bx, CRH+0.4, CRZ1-1.0, 0.04);
    B(0.05, 0.5, 0.8, glass, bx+0.62, CRH+0.5, CRZ1-1.0, 0.005);
    // trolley
    const tz = 4.6;
    B(1.6, 0.6, 1.4, dark, bx, CRH+1.95, tz, 0.04);
    B(1.0, 0.5, 0.8, yellow, bx, CRH+2.5, tz, 0.04);
    CX(0.25, 0.9, steel, bx, CRH+1.55, tz, 10);
    // cables + hook block + spreader beam + barrel in slings
    const hy = 4.2;
    for(const dz of [-0.15, 0.15]) rod(V(bx, CRH+1.4, tz+dz), V(bx, hy+0.45, tz+dz), 0.02, dark);
    B(0.35, 0.6, 0.5, yellow, bx, hy+0.25, tz, 0.03);
    add(new THREE.TorusGeometry(0.15, 0.04, 6, 10, PI*1.4), steel, bx, hy-0.15, tz);
    B(3.6, 0.22, 0.22, yellow, bx, hy-0.5, tz, 0.02);
    rod(V(bx, hy-0.1, tz), V(bx, hy-0.4, tz), 0.04, steel);
    for(const dx of [-1.6, 1.6]) rod(V(bx+dx, hy-0.6, tz), V(bx+dx, 2.85, tz), 0.025, dark);
    // hanging barrel
    CX(0.2, 5.4, steel, bx, 2.65, tz, 12, undefined, 0.12);
    CX(0.3, 0.8, steel, bx-2.6, 2.65, tz, 12);
  }
  // barrel racks (cantilever) – two rows, barrels lie along X
  function barrel(x, y, z, len=5.2, mat=steel, p){
    CX(0.17, len, mat, x, y, z, 10, p, 0.11);                            // tapered tube
    CX(0.26, 0.5, dark, x - len/2 + 0.25, y, z, 10, p);                 // breech ring
    CX(0.14, 0.12, galv, x + len/2 + 0.04, y, z, 10, p);                // muzzle protector cap
  }
  for(const rz of [2.6, 7.4]){
    const posts = [-11.4, -8.2, -5.0];
    for(const x of posts){
      BG(0.9, 0.14, 2.2, steel, x, rz, G, 0.02);                         // base foot
      BG(0.3, 3.2, 0.3, M(0x3b5a7a, {roughness:0.6}), x, rz, G+0.14, 0.02); // upright (blue rack paint)
      for(const t of [0.9, 1.9, 2.9]){
        for(const s of [1,-1]){
          beam(V(x, G+t, rz), V(x, G+t, rz + s*1.0), 0.16, 0.12, M(0x3b5a7a, {roughness:0.6}));
          B(0.2, 0.12, 0.08, yellow, x, G+t+0.12, rz + s*0.95, 0.01);    // stop
        }
      }
    }
    for(const t of [0.9, 1.9, 2.9]){
      for(const s of [1,-1]){
        for(const k of [0.35, 0.72]){
          if(t===2.9 && k===0.72 && s>0) continue;
          barrel(-8.2, G+t+0.12+0.17, rz + s*k);
        }
      }
    }
  }
  // forklift-style barrel cradle carts and billets on the yard floor
  for(let k=0;k<3;k++){
    const x = -3.0 - k*0.0, z = 1.0 + k*1.4;
    BG(1.6, 0.25, 0.8, wood, x, z, G, 0.02);
    CX(0.32, 1.4, steel, x, G+0.25+0.32, z, 12);                         // forged billet
  }

  // =====================================================================
  // RAIL SPUR (along the back) + flatcar with barrels
  // =====================================================================
  const RZ = -15.6;
  BG(LX-0.4, 0.18, 2.8, ballast, 0, RZ, 0.12, 0.03);
  for(let i=0;i<70;i++) BG(0.22, 0.12, 2.5, tie, -21.6 + i*0.625, RZ, 0.3, 0.01);
  for(const dz of [-0.72, 0.72]){ BG(LX-0.5, 0.15, 0.08, rail, 0, RZ+dz, 0.42, 0.005); BG(LX-0.5, 0.03, 0.16, rail, 0, RZ+dz, 0.42, 0.005); }
  // flatcar
  {
    const fx = -6, fl = 14;
    for(const dx of [-fl/2+2.2, fl/2-2.2]){
      BG(2.6, 0.55, 2.2, dark, fx+dx, RZ, 0.57, 0.04);                   // bogie frame
      for(const ax of [-0.85, 0.85]) for(const dz of [-0.72, 0.72]) { const w = CZ(0.42, 0.12, steel, fx+dx+ax, 0.42+0.42, RZ+dz, 12); }
      for(const ax of [-0.85, 0.85]) CZ(0.07, 1.6, steel, fx+dx+ax, 0.84, RZ, 6);
    }
    BG(fl, 0.5, 2.9, M(0x5a3b2a), fx, RZ, 1.12, 0.03);                   // deck (boxcar red)
    BG(fl, 0.08, 2.7, wood, fx, RZ, 1.62, 0.01);
    for(let k=0;k<7;k++) for(const s of [1,-1]) BG(0.12, 0.35, 0.12, dark, fx-fl/2+1+k*2, RZ+s*1.4, 1.62, 0.01); // stake pockets/stakes
    for(const ex of [-fl/2, fl/2]){ CX(0.12, 0.4, dark, fx+ex+Math.sign(ex)*0.2, 1.3, RZ, 8); }
    // barrels on dunnage, chained
    for(const x of [fx-3.4, fx+3.4]) BG(0.25, 0.25, 2.6, woodDk, x, RZ, 1.7, 0.01);
    for(const x of [fx-1.0, fx+1.6]) BG(0.25, 0.25, 2.6, woodDk, x, RZ, 1.7, 0.01);
    for(const dz of [-0.9, -0.3, 0.3, 0.9]) barrel(fx, 1.95+0.17, RZ+dz, 6.5);
    for(const x of [fx-2.2, fx+2.2]) B(0.06, 0.06, 2.8, dark, x, 2.32, RZ, 0.005);
  }
  // bumper stop at the rear end of the spur
  BG(0.6, 1.0, 2.2, red, -21.4, RZ, 0.42, 0.04);

  // =====================================================================
  // PROOF RANGE: berm, target, proof howitzer, shelter, radar
  // =====================================================================
  // earth berm at the rear end of the range
  frustum([[-21.6,11.2],[-13.4,11.2],[-13.4,16.9],[-21.6,16.9]], [[-21.4,12.7],[-17.6,12.7],[-17.6,15.4],[-21.4,15.4]], G-0.02, 5.4, earth);
  // target board on posts
  for(const dz of [-1.1, 1.1]) BG(0.18, 3.2, 0.18, wood, -12.4, 14.05+dz, G, 0.01);
  BG(0.1, 2.0, 2.6, white, -12.3, 14.05, G+1.0, 0.01);
  BG(0.12, 0.8, 0.8, team, -12.22, 14.05, G+1.6, 0.01);
  // range distance markers along the strip edge
  for(let k=0;k<5;k++){ const x = -9 + k*4.2; BG(0.12, 0.9, 0.12, white, x, 16.6, G, 0.01); B(0.06, 0.25, 0.4, red, x, G+0.8, 16.6, 0.005); }
  // firing pad
  BG(6.0, 0.12, 4.2, conc, 10.0, 14.4, 0.12, 0.02);
  // sandbag walls flanking the pad
  for(const z of [12.4, 16.4]) for(let k=0;k<6;k++) for(let r=0;r<2;r++) BG(0.85, 0.32, 0.5, tan, 7.6 + k*0.9 + (r?0.45:0), z, G+r*0.32, 0.12);
  // red range flag
  BG(0.4, 0.2, 0.4, conc, 4.0, 16.6, G, 0.02);
  CY(0.04, 0.05, 5.0, galv, 4.0, G+2.7, 16.6, 6);
  B(0.02, 0.7, 1.1, red, 4.0, G+4.7, 16.05, 0.005);
  // muzzle velocity radar on a tripod
  {
    const rx = 5.8, rz = 13.2;
    for(const a of [0, 2.1, 4.2]) rod(V(rx, G+1.2, rz), V(rx+Math.cos(a)*0.5, G, rz+Math.sin(a)*0.5), 0.025, dark);
    B(0.4, 0.45, 0.35, od, rx, G+1.45, rz, 0.04);
    B(0.05, 0.35, 0.3, dark, rx-0.22, G+1.45, rz, 0.01);
  }
  // observation shelter (concrete, earth-banked)
  {
    const ox = 1.6, oz = 15.6;
    BG(3.4, 2.4, 2.4, conc, ox, oz, G, 0.05);
    BG(3.8, 0.25, 2.8, concDk, ox, oz, G+2.4, 0.04);
    B(2.2, 0.25, 0.05, dark, ox, G+1.65, oz-1.22, 0.005);              // vision slit
    BG(0.9, 1.9, 0.08, team, ox+1.71, oz, G, 0.01).rotation.y = PI/2;
    CY(0.03, 0.03, 1.5, steel, ox-1.2, G+3.4, oz, 6);
    B(0.3, 0.2, 0.3, dark, ox-1.2, G+2.75, oz, 0.02);
  }

  // =====================================================================
  // TOWED HOWITZER (M777-style) and HIMARS-style launcher
  // =====================================================================
  function howitzer(x, z, yaw, firing){
    const g = group(x, G, z); g.rotation.y = yaw;
    const elev = firing ? 0.12 : 0;
    const wr = 0.55;
    // wheels + axle stubs
    for(const s of [1,-1]){
      const w = CZ(wr, 0.32, rubber, 0, wr, s*1.12, 14, g);
      CZ(0.3, 0.36, odDk, 0, wr, s*1.12, 10, g);
      CZ(0.1, 0.42, steel, 0, wr, s*1.12, 8, g);
      for(let k=0;k<5;k++){ const a = k/5*PI*2; CZ(0.035, 0.4, dark, Math.cos(a)*0.2, wr+Math.sin(a)*0.2, s*1.12, 5, g); }
      B(0.6, 0.12, 0.5, od, 0, wr+0.6, s*1.0, 0.02, g);                 // mudguard
      beam(V(0, wr, s*0.95), V(0, wr+0.25, s*0.55), 0.2, 0.2, odDk, g);
    }
    // lower carriage / saddle
    B(1.5, 0.45, 1.25, od, 0.1, 0.85, 0, 0.05, g);
    B(1.0, 0.7, 0.9, od, 0.0, 1.35, 0, 0.05, g);
    B(0.5, 0.25, 0.9, odDk, 0.55, 0.85, 0, 0.03, g);
    // cradle group (elevates)
    const c = group(0.2, 1.75, 0, g); c.rotation.z = elev;
    B(2.2, 0.42, 0.5, od, 0.4, 0, 0, 0.04, c);                           // cradle
    CX(0.11, 4.6, steel, 3.4, 0.0, 0, 10, c, 0.13);                      // barrel
    CX(0.17, 0.5, steel, 1.4, 0, 0, 10, c);                              // barrel collar
    B(0.55, 0.36, 0.36, dark, 5.85, 0, 0, 0.03, c);                      // muzzle brake
    B(0.15, 0.42, 0.42, dark, 5.55, 0, 0, 0.02, c);
    B(0.7, 0.5, 0.5, dark, -0.95, 0.0, 0, 0.04, c);                      // breech
    CX(0.07, 0.4, steel, -1.4, -0.05, 0.1, 6, c);                        // breech handle
    for(const s of [1,-1]) CX(0.09, 1.9, odDk, 0.9, -0.3, s*0.17, 8, c); // recoil cylinders
    B(0.35, 0.3, 0.3, dark, 0.0, 0.25, -0.38, 0.03, c);                  // sight
    CX(0.06, 0.35, glass, 0.2, 0.3, -0.38, 6, c);
    // equilibrators
    for(const s of [1,-1]) rod(V(-0.3, 0.75, s*0.55), V(0.5, 1.95, s*0.32), 0.07, odDk, g);
    // trails
    const sp = firing ? 0.38 : 0.08;
    for(const s of [1,-1]){
      const a = V(-0.4, 0.9, s*0.35), b = V(-4.4, 0.25, s*(0.35 + 4.0*Math.sin(sp)));
      beam(a, b, 0.26, 0.3, od, g);
      const tb = beam(a.clone().lerp(b, 0.3).add(V(0,0.17,0)), a.clone().lerp(b, 0.7).add(V(0,0.12,0)), 0.27, 0.07, team, g); // team stripe on trail
      if(firing){ const sd = B(0.25, 0.6, 0.7, odDk, b.x-0.05, 0.12, b.z, 0.02, g); sd.rotation.y = -s*sp; }
      else B(0.3, 0.25, 0.3, odDk, b.x, 0.12, b.z, 0.02, g);
      B(0.4, 0.12, 0.35, dark, b.x-0.1, 0.3, b.z, 0.02, g);              // trail handle
    }
    if(!firing){ B(0.25, 0.22, 0.7, steel, -4.5, 0.32, 0, 0.02, g); add(new THREE.TorusGeometry(0.12, 0.03, 5, 10), dark, -4.75, 0.32, 0, g).rotation.x = PI/2; }
    if(firing){ CY(0.35, 0.4, 0.1, steel, 0.1, 0.05, 0, 12, g); CY(0.1, 0.1, 0.6, steel, 0.1, 0.4, 0, 8, g); }
    // stowage boxes on trails
    B(0.7, 0.3, 0.3, odDk, -1.5, 0.95, 0.6 + (firing?0.5:0), 0.03, g);
    // hand wheels (elevation / traverse), lifting eyes, data plate, lights
    const hw = add(new THREE.TorusGeometry(0.17, 0.025, 4, 10), dark, 0.2, 1.4, -0.66, g);
    CZ(0.03, 0.22, steel, 0.2, 1.4, -0.55, 5, g);
    const hw2 = add(new THREE.TorusGeometry(0.14, 0.025, 4, 10), dark, -0.3, 1.25, 0.66, g);
    CZ(0.03, 0.22, steel, -0.3, 1.25, 0.55, 5, g);
    for(const s of [1,-1]) add(new THREE.TorusGeometry(0.08, 0.02, 4, 8), steel, 0.1, 1.72, s*0.42, g);
    B(0.3, 0.2, 0.03, team, 0.6, 1.0, 0.64, 0.005, g);
    for(const s of [1,-1]) B(0.06, 0.1, 0.12, red, -0.85, 1.0, s*0.6, 0.005, g);
    if(firing) for(const s of [1,-1]) B(0.6, 0.06, 0.6, steel, 0.1, 0.03, s*0.6, 0.01, g);
    return g;
  }
  // proof howitzer on the pad, firing at the berm (-X)
  howitzer(9.6, 14.4, PI, true);
  // row of finished howitzers on the apron, facing the street
  for(const z of [2.6, 5.8, 9.0]) howitzer(8.6, z, 0, false);

  function himars(x, z, yaw){
    const g = group(x, G, z); g.rotation.y = yaw;
    const wr = 0.6;
    for(const ax of [2.4, -1.0, -2.45]) for(const s of [1,-1]){
      CZ(wr, 0.42, rubber, ax, wr, s*1.0, 14, g);
      CZ(0.33, 0.46, odDk, ax, wr, s*1.0, 10, g);
      CZ(0.12, 0.5, steel, ax, wr, s*1.0, 8, g);
    }
    for(const ax of [2.4, -1.0, -2.45]) CZ(0.09, 1.6, dark, ax, wr, 0, 6, g);
    B(6.6, 0.32, 1.0, dark, -0.3, 1.0, 0, 0.03, g);                      // frame rails
    // cab (armoured, sloped)
    B(1.9, 0.5, 2.3, od, 2.5, 1.35, 0, 0.04, g);                         // hood/engine
    frustum([[1.4,-1.18],[3.45,-1.18],[3.45,1.18],[1.4,1.18]], [[1.45,-1.08],[2.55,-1.08],[2.55,1.08],[1.45,1.08]], 1.6, 3.05, od, g);
    B(0.05, 0.55, 1.9, glass, 3.02, 2.42, 0, 0.005, g).rotation.z = 0.68; // windscreen
    for(const s of [1,-1]){
      B(0.75, 0.5, 0.04, glass, 2.05, 2.45, s*1.13, 0.005, g);             // door window
      B(0.9, 1.15, 0.05, odDk, 2.0, 1.95, s*1.17, 0.01, g);                // door
      B(0.4, 0.06, 0.06, dark, 2.1, 1.75, s*1.21, 0.005, g);               // handle
      beam(V(3.0, 2.3, s*1.15), V(3.2, 2.35, s*1.55), 0.05, 0.05, dark, g); // mirror arm
      B(0.08, 0.4, 0.25, dark, 3.2, 2.35, s*1.6, 0.01, g);
      B(0.7, 0.12, 0.65, od, 2.6, 1.35, s*1.15, 0.02, g);                  // fender
      B(0.5, 0.08, 0.3, dark, 1.8, 0.75, s*1.18, 0.01, g);                 // step
      B(0.06, 0.12, 0.25, lamp, 3.47, 1.4, s*0.85, 0.005, g);              // headlight
      B(0.35, 0.35, 0.3, odDk, 0.95, 1.44, s*0.98, 0.02, g);                 // battery/tool box
    }
    B(0.25, 0.3, 2.4, dark, 3.55, 0.9, 0, 0.03, g);                        // bumper
    for(let k=0;k<5;k++) B(0.05, 0.3, 0.08, dark, 3.46, 1.4, -0.5+k*0.25, 0.005, g); // grille slats
    CY(0.08, 0.08, 1.2, dark, 1.35, 2.5, 0.95, 8, g);                      // exhaust
    CY(0.02, 0.02, 2.2, dark, 1.6, 4.1, -0.9, 4, g); B(0.15, 0.1, 0.15, dark, 1.6, 3.05, -0.9, 0.01, g); // whip antenna
    B(0.8, 0.2, 2.2, odDk, 2.0, 3.12, 0, 0.03, g);                         // roof hatch ring
    // launcher: turntable + boom + pod container
    B(1.8, 0.35, 2.2, odDk, -1.6, 1.32, 0, 0.03, g);
    CY(0.9, 0.95, 0.25, dark, -1.6, 1.6, 0, 16, g);
    B(4.4, 1.15, 2.3, od, -1.7, 2.35, 0, 0.05, g);                         // pod
    for(const s of [1,-1]){
      B(3.6, 0.28, 0.04, team, -1.7, 2.45, s*1.17, 0.005, g);               // team stripe
      for(let k=0;k<4;k++) B(0.06, 1.0, 0.06, odDk, -3.6+k*1.3, 2.35, s*1.17, 0.005, g);
    }
    for(let r=0;r<2;r++) for(let k=0;k<3;k++){ CX(0.26, 0.06, odDk, -3.93, 2.08+r*0.55, -0.72+k*0.72, 10, g); }
    B(0.08, 1.15, 2.3, odDk, -3.9, 2.35, 0, 0.01, g);
    // rear bumper, lights
    B(0.2, 0.25, 2.2, dark, -3.25, 0.75, 0, 0.02, g);
    for(const s of [1,-1]) B(0.05, 0.15, 0.2, red, -3.36, 0.78, s*0.9, 0.005, g);
    // side deck between cab and launcher, jerrycans
    B(1.5, 0.1, 2.3, odDk, 0.7, 1.21, 0, 0.01, g);
    for(const s of [1,-1]) B(0.35, 0.45, 0.16, odDk, 0.4, 1.49, s*1.05, 0.02, g);
    return g;
  }
  himars(13.4, -8.5, 0);

  // =====================================================================
  // MUNITIONS BUNKER (earth-covered magazine)
  // =====================================================================
  {
    const bx = 18.6, bz0 = 11.3, bz1 = 16.8;
    // earth cover (mound)
    frustum([[15.6, bz0+0.6],[21.6, bz0+0.6],[21.6, bz1],[15.6, bz1]], [[17.3, bz0+1.0],[19.9, bz0+1.0],[19.9, bz1-1.8],[17.3, bz1-1.8]], G-0.02, 3.1, grass);
    // concrete headwall facing the apron (-Z)
    BG(6.0, 3.4, 0.5, conc, bx, bz0+0.35, G, 0.04);
    for(const s of [1,-1]){ const w = BG(0.5, 2.6, 1.6, conc, bx + s*3.2, bz0+0.9, G, 0.04); }
    // open steel blast doors + crates inside
    BG(2.6, 2.3, 0.05, dark, bx, bz0+0.08, G, 0.005);                    // dark opening
    for(const s of [1,-1]){ const d = BG(1.3, 2.3, 0.12, odDk, bx + s*2.0, bz0-0.3, G, 0.01); d.rotation.y = s*0.6; }
    BG(0.9, 0.6, 0.8, crateG, bx-0.55, bz0-0.25, G, 0.02);
    B(0.94, 0.1, 0.84, wood, bx-0.55, G+0.3, bz0-0.25, 0.005);
    B(0.5, 0.5, 0.55, team, bx+2.25, G+2.9, bz0+0.05, 0.01).scale.z = 0.2; // team placard
    // vent stacks on the mound
    for(const x of [17.8, 19.4]){ CY(0.15, 0.15, 1.6, galv, x, 3.0, bz1-2.8, 8); CY(0.3, 0.2, 0.2, galv, x, 3.85, bz1-2.8, 8); }
    // lightning protection mast
    CY(0.05, 0.08, 4.0, galv, 21.2, 4.0, 16.3, 6);
    BG(0.4, 0.3, 0.4, conc, 21.2, 16.3, G, 0.02);
    // wall light
    B(0.35, 0.3, 0.3, dark, bx, G+3.0, bz0+0.05, 0.03);
  }
  // crated munitions on pallets by the bunker
  function crateStack(x, z, nx, nz, layers){
    BG(nx*0.9+0.1, 0.14, nz*0.75+0.1, wood, x, z, G, 0.01);
    for(let l=0;l<layers;l++) for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){
      const cx = x - (nx-1)*0.45 + i*0.9, cz = z - (nz-1)*0.375 + j*0.75, y = G+0.14+l*0.42;
      BG(0.86, 0.4, 0.71, crateG, cx, cz, y, 0.02);
      B(0.88, 0.05, 0.08, dark, cx, y+0.2, cz, 0.005);                  // strap
    }
  }
  crateStack(14.2, 9.4, 2, 2, 3);
  crateStack(16.6, 8.6, 2, 2, 2);
  crateStack(20.0, 8.8, 2, 2, 3);

  // forklift by the crates
  {
    const g = group(17.0, G, 6.4); g.rotation.y = -0.3;
    for(const [x,s] of [[0.6,1],[0.6,-1],[-0.6,1],[-0.6,-1]]) CZ(0.3, 0.22, rubber, x, 0.3, s*0.55, 10, g);
    B(1.8, 0.6, 1.0, yellow, 0, 0.6, 0, 0.05, g);
    B(0.6, 0.5, 1.0, dark, -0.75, 0.9, 0, 0.04, g);                       // counterweight
    for(const s of [1,-1]) rod(V(0.4, 0.9, s*0.45), V(0.4, 2.3, s*0.45), 0.03, dark, g);
    for(const s of [1,-1]) rod(V(-0.5, 0.9, s*0.45), V(-0.5, 2.3, s*0.45), 0.03, dark, g);
    B(1.0, 0.06, 1.0, dark, -0.05, 2.32, 0, 0.01, g);                     // overhead guard
    B(0.55, 0.12, 0.5, dark, -0.2, 1.0, 0, 0.02, g);                      // seat
    for(const s of [1,-1]) B(0.1, 2.0, 0.1, steel, 1.0, 1.15, s*0.3, 0.01, g); // mast
    for(const s of [1,-1]) B(1.0, 0.06, 0.12, steel, 1.55, 0.22, s*0.3, 0.005, g); // forks
    B(0.08, 0.5, 0.8, steel, 1.05, 0.45, 0, 0.01, g);
  }

  // =====================================================================
  // FENCE, GATE, GUARD BOOTH, LIGHTS, FLAG, UTILITY POLE
  // =====================================================================
  const FH2 = 2.4;
  function fenceRun(a, b, gaps=[]){
    // a, b: [x,z] endpoints; gaps: [t0,t1] fractions with no fabric
    const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L/3));
    const inGap = t => gaps.some(([t0,t1]) => t > t0 && t < t1);
    for(let i=0;i<=n;i++){
      const t = i/n, x = a[0]+dx*t, z = a[1]+dz*t;
      if(inGap(t-0.001) && inGap(t+0.001)) continue;
      CY(0.04, 0.04, FH2+0.3, fence, x, G+(FH2+0.3)/2, z, 6);
      CY(0.055, 0.055, 0.08, fence, x, G+FH2+0.32, z, 6);
      // barbed-wire arm leaning outward
      const ox = -dz/L*0.35, oz = dx/L*0.35;
      rod(V(x, G+FH2+0.25, z), V(x - ox, G+FH2+0.6, z - oz), 0.02, fence);
      BG(0.25, 0.08, 0.25, concDk, x, z, G, 0.02);
    }
    for(let i=0;i<n;i++){
      const t0 = i/n, t1 = (i+1)/n;
      if(inGap((t0+t1)/2)) continue;
      const p0 = V(a[0]+dx*t0, 0, a[1]+dz*t0), p1 = V(a[0]+dx*t1, 0, a[1]+dz*t1);
      const ang = Math.atan2(-dz, dx);
      const mid = p0.clone().lerp(p1, 0.5);
      const f = add(new THREE.PlaneGeometry(L/n, FH2-0.1), mesh, mid.x, G+FH2/2+0.02, mid.z); f.rotation.y = ang;
      const tr = add(new THREE.BoxGeometry(L/n, 0.05, 0.05), fence, mid.x, G+FH2, mid.z); tr.rotation.y = ang;    // top rail
      const br = add(new THREE.BoxGeometry(L/n, 0.03, 0.03), fence, mid.x, G+0.08, mid.z); br.rotation.y = ang;   // tension wire
      const ox = -dz/L, oz = dx/L;
      for(const k of [0.12, 0.23, 0.34]){
        const w = add(new THREE.BoxGeometry(L/n, 0.018, 0.018), dark, mid.x - ox*k, G+FH2+0.27+k*0.95, mid.z - oz*k); w.rotation.y = ang;
      }
    }
  }
  const E = 21.85, Ez = 16.85;
  // front (+X) with road gate (z -2.8..2.4) and rail gate
  fenceRun([E, -Ez], [E, -14.0]);
  fenceRun([E, -14.0], [E, -3.0]);
  fenceRun([E, 2.6], [E, Ez]);
  fenceRun([E, Ez], [-E, Ez]);
  fenceRun([-E, Ez], [-E, -Ez]);
  fenceRun([-E, -Ez], [E, -Ez]);
  // sliding road gate (closed half + open)
  {
    for(const z of [-3.0, 2.6]){ CY(0.08, 0.08, FH2+0.5, fence, E, G+(FH2+0.5)/2, z, 8); CY(0.11, 0.11, 0.1, fence, E, G+FH2+0.55, z, 8); BG(0.4, 0.1, 0.4, concDk, E, z, G, 0.02); }
    // gate leaf slid open along the inside of the fence
    const gz0 = 2.75, gl = 4.2;
    BG(0.06, 0.06, gl, fence, E-0.25, gz0+gl/2, G+0.15, 0.005);
    BG(0.06, 0.06, gl, fence, E-0.25, gz0+gl/2, G+FH2-0.1, 0.005);
    for(let k=0;k<=4;k++) BG(0.05, FH2-0.25, 0.05, fence, E-0.25, gz0+k*gl/4, G+0.15, 0.005);
    const gf = add(new THREE.PlaneGeometry(gl, FH2-0.3), mesh, E-0.25, G+FH2/2+0.02, gz0+gl/2); gf.rotation.y = PI/2;
    for(const k of [0.6, 3.6]) CZ(0.08, 0.06, dark, E-0.25, G+0.08, gz0+k, 8);
    // drop-arm barrier
    BG(0.35, 1.0, 0.35, yellow, E-1.4, -2.6, G, 0.03);
    const arm = BG(0.08, 0.08, 4.6, white, E-1.4, -0.25, G+0.95, 0.01);
    for(let k=0;k<4;k++) B(0.1, 0.1, 0.5, red, E-1.4, G+0.99, 0.9-k*1.1, 0.005);
    // road gate sign panel (team)
    for(const z of [-5.4, -3.8]) BG(0.12, 2.6, 0.12, galv, E-0.4, z, G, 0.01);
    B(0.1, 0.9, 2.0, team, E-0.4, G+2.3, -4.6, 0.01);
    B(0.12, 0.3, 1.6, white, E-0.38, G+2.2, -4.6, 0.005);
  }
  // rail gate gap: posts each side
  for(const z of [-14.0, -17.0+0.15]) CY(0.08, 0.08, FH2+0.5, fence, E, G+(FH2+0.5)/2, z, 8);
  // guard booth
  {
    const gx = 19.6, gz = -4.4;
    BG(2.4, 0.2, 2.2, conc, gx, gz, G, 0.02);
    BG(2.2, 1.0, 2.0, white, gx, gz, G+0.2, 0.03);
    for(const s of [1,-1]) for(const t of [1,-1]) BG(0.1, 1.4, 0.1, frame, gx + s*1.05, gz + t*0.95, G+1.2, 0.01);
    B(2.0, 1.2, 0.04, glass, gx, G+1.85, gz+0.97, 0.005);
    B(2.0, 1.2, 0.04, glass, gx, G+1.85, gz-0.97, 0.005);
    B(0.04, 1.2, 1.8, glass, gx+1.07, G+1.85, gz, 0.005);
    B(0.04, 1.2, 1.8, glass, gx-1.07, G+1.85, gz, 0.005);
    BG(2.7, 0.25, 2.5, white, gx, gz, G+2.6, 0.04);
    BG(2.8, 0.12, 2.6, team, gx, gz, G+2.85, 0.02);
    B(0.6, 0.45, 0.4, galv, gx-0.5, G+3.2, gz, 0.03);                    // booth AC unit
    BG(0.25, 0.9, 0.25, yellow, gx+1.5, gz+1.3, G, 0.03);
    BG(0.25, 0.9, 0.25, yellow, gx+1.5, gz-1.3, G, 0.03);
  }
  // pole lights
  function poleLight(x, z, dir){
    BG(0.5, 0.5, 0.5, concDk, x, z, G, 0.03);
    CY(0.07, 0.1, 9.0, galv, x, G+0.5+4.5, z, 8);
    const ax = Math.cos(dir), az = Math.sin(dir);
    beam(V(x, G+9.2, z), V(x+ax*1.1, G+9.3, z+az*1.1), 0.08, 0.08, galv);
    B(0.7, 0.18, 0.45, dark, x+ax*1.3, G+9.25, z+az*1.3, 0.03).rotation.y = -dir;
    B(0.5, 0.04, 0.3, lamp, x+ax*1.3, G+9.14, z+az*1.3, 0.01).rotation.y = -dir;
  }
  poleLight(20.6, -12.5, PI);
  poleLight(20.6, 10.6, PI);
  poleLight(0.6, 11.2, PI*1.25);
  poleLight(-12.8, -0.4, 0);
  poleLight(12.4, -1.6, PI/2);
  // flagpole with a plain team banner by the shop front
  {
    BG(1.2, 0.3, 1.2, conc, 9.2, -1.8, G, 0.04);
    CY(0.05, 0.09, 10.0, galv, 9.2, G+0.3+5.0, -1.8, 8);
    CY(0.12, 0.12, 0.12, galv, 9.2, G+10.36, -1.8, 8);
    B(0.03, 1.2, 2.0, team, 9.2, G+9.5, -0.75, 0.005);
  }
  // utility pole + transformer at the front corner
  {
    const ux = 21.2, uz = -15.6;
    CY(0.14, 0.18, 11, woodDk, ux, G+5.5, uz, 8);
    B(0.12, 0.14, 2.6, woodDk, ux, G+10.3, uz, 0.01);
    for(const dz of [-1.1, 0, 1.1]) CY(0.06, 0.06, 0.25, white, ux, G+10.5, uz+dz, 6);
    CY(0.3, 0.3, 0.9, M(0x6a6f6c), ux-0.36, G+8.0, uz, 10);
    beam(V(ux-0.15, G+8.0, uz), V(ux-0.1, G+8.0, uz), 0.2, 0.2, steel);
  }

  // parking: stalls + pickups in the front yard
  for(let k=0;k<5;k++) BG(0.12, 0.012, 4.8, white, 9.0 + k*2.8, -13.6+2.4, 0.15, 0.002);
  function pickup(x, z, yaw, col){
    const g = group(x, G, z); g.rotation.y = yaw;
    const body = paint(col);
    for(const ax of [1.6, -1.5]) for(const s of [1,-1]){ CZ(0.4, 0.28, rubber, ax, 0.4, s*0.82, 12, g); CZ(0.22, 0.3, galv, ax, 0.4, s*0.82, 8, g); }
    B(5.6, 0.55, 1.9, body, 0, 0.82, 0, 0.08, g);
    B(2.2, 0.75, 1.8, body, 0.3, 1.45, 0, 0.1, g);
    B(0.05, 0.55, 1.6, glass, 1.38, 1.47, 0, 0.005, g).rotation.z = 0.45;
    for(const s of [1,-1]) B(1.8, 0.45, 0.04, glass, 0.3, 1.55, s*0.9, 0.005, g);
    B(2.1, 0.45, 0.06, body, -1.75, 1.32, 0.9, 0.01, g); B(2.1, 0.45, 0.06, body, -1.75, 1.32, -0.9, 0.01, g);
    B(0.06, 0.45, 1.8, body, -2.78, 1.32, 0, 0.01, g);
    B(0.15, 0.25, 1.9, galv, 2.85, 0.65, 0, 0.02, g);
    for(const s of [1,-1]){ B(0.04, 0.12, 0.3, lamp, 2.8, 0.95, s*0.7, 0.005, g); B(0.04, 0.2, 0.15, red, -2.8, 1.2, s*0.82, 0.005, g); }
    return g;
  }
  pickup(10.4, -12.6, PI/2, 0xe9e9e6);
  pickup(16.0, -12.6, PI/2, 0x2b3a52);
  // benches + bins near the shop door
  for(const [x,z] of [[8.6, -2.4]]){
    BG(1.6, 0.08, 0.45, wood, x+3, z-0.2, G+0.42, 0.01);
    for(const dx of [-0.6, 0.6]) BG(0.08, 0.42, 0.4, dark, x+3+dx, z-0.2, G, 0.005);
  }
  BG(0.6, 1.0, 0.6, M(0x2f4f2f), 10.6, -3.4, G, 0.05);
  // street trees on the grass verge
  function tree(x, z, s=1){
    CY(0.12*s, 0.16*s, 2.0*s, woodDk, x, G+1.0*s, z, 6);
    add(new THREE.IcosahedronGeometry(1.3*s, 0), paint(0x4f6e32), x, G+2.6*s, z);
    add(new THREE.IcosahedronGeometry(0.9*s, 0), paint(0x5d7d3a), x+0.3*s, G+3.4*s, z-0.2*s);
  }
  tree(20.8, -7.0, 0.75);

  // =====================================================================
  // DETAIL PASS
  // =====================================================================
  // shop rear end (x = SX0): two tall arched windows and a stone base band
  for(const dz of [-2.8, 2.8]){
    const z = SCZ + dz;
    const gl = add(archGeo(1.8, 4.6, 0.04), glass, SX0-0.02, 2.4, z); gl.rotation.y = -PI/2;
    const fr = add(archGeo(1.8, 4.6, 0.07, 0.09), frame, SX0-0.045, 2.4, z); fr.rotation.y = -PI/2;
    const ar = add(archGeo(2.3, 4.6, 0.1, 0.25), brickDk, SX0-0.05, 2.4, z); ar.rotation.y = -PI/2;
    B(0.07, 5.4, 0.06, frame, SX0-0.06, 2.4+2.7, z, 0.005);
    for(let k=1;k<5;k++) B(0.07, 0.06, 1.7, frame, SX0-0.06, 2.4+k*0.95, z, 0.005);
    B(0.3, 0.16, 2.3, stone, SX0-0.12, 2.32, z, 0.02);
  }
  // brick dentil course under the cornice on both long sides
  for(const sgn of [1,-1]){
    const zf = sgn > 0 ? SZ1 : SZ0;
    for(let k=0;k<56;k++){ const x = SX0+0.25+k*0.5; if(Math.abs(((x-SX0)%4+4)%4) < 0.45 || Math.abs(((x-SX0)%4+4)%4) > 3.55) continue; B(0.22, 0.2, 0.14, brickDk, x, SH-0.16, zf + sgn*0.06, 0.01); }
    // tie-rod star anchors on the piers
    for(let i=1;i<7;i++) for(const y of [4.2, 8.9]){
      const st = add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 6), dark, SX0+i*4, y, zf + sgn*0.37); st.rotation.x = PI/2;
    }
  }
  // roof access ladder on the front gable (x = SX1), near the +Z corner
  {
    const lz = SZ1 - 0.9;
    for(const dz of [-0.25, 0.25]) B(0.06, SH+0.6-1.2, 0.06, galv, SX1+0.35, (SH+0.6+1.2)/2, lz+dz, 0.005);
    for(let k=0;k<26;k++) B(0.04, 0.04, 0.5, galv, SX1+0.35, 1.5+k*0.36, lz, 0.005);
    for(const y of [3, 6, 9]) B(0.3, 0.05, 0.05, galv, SX1+0.17, y, lz-0.25, 0.005);
    for(const y of [3, 6, 9]) B(0.3, 0.05, 0.05, galv, SX1+0.17, y, lz+0.25, 0.005);
    for(let k=0;k<5;k++){ const hp = add(new THREE.TorusGeometry(0.36, 0.02, 4, 10, PI), galv, SX1+0.35, 4.5+k*1.3, lz); hp.rotation.x = -PI/2; hp.rotation.z = PI/2; }
  }
  // fire hydrants (US style), knox box, electrical meter
  function hydrant(x, z){
    CY(0.14, 0.16, 0.6, red, x, G+0.3, z, 8);
    CY(0.12, 0.08, 0.15, red, x, G+0.68, z, 8);
    CZ(0.07, 0.42, M(0xd9c21c), x, G+0.42, z, 6);
    CX(0.08, 0.36, M(0xd9c21c), x, G+0.42, z, 6);
  }
  hydrant(8.2, -3.6); hydrant(-0.4, 11.3); hydrant(18.0, -6.0); hydrant(-12.6, 10.9);
  // painted apron markings: yellow safety lanes + bays for the howitzers
  for(const z of [1.0, 4.2, 7.4, 10.6]) BG(9.6, 0.012, 0.12, yellow, 8.4, z, 0.15, 0.002);
  BG(0.12, 0.012, 9.7, yellow, 3.6, 5.8, 0.15, 0.002);
  BG(0.12, 0.012, 9.7, yellow, 13.2, 5.8, 0.15, 0.002);
  for(let k=0;k<8;k++) BG(0.9, 0.012, 0.18, white, 20.5 - k*1.9, -0.4, 0.15, 0.002);   // road centreline dashes
  for(let k=0;k<6;k++){ BG(0.5, 0.012, 3.6, white, 0.6+k*0.0, 0.6, 0.15, 0.002); break; }
  // wheel chocks for the parked howitzers
  for(const z of [2.6, 5.8, 9.0]) for(const s of [1,-1]){
    BG(0.25, 0.18, 0.28, yellow, 8.6+0.62, z+s*1.12, G, 0.02);
    BG(0.25, 0.18, 0.28, yellow, 8.6-0.62, z+s*1.12, G, 0.02);
  }
  // sidewalk with kerb along the shop's front gable and +Z side
  BG(1.6, 0.14, 12.0, conc, SX1+1.0, SCZ+0.6, G, 0.02);
  BG(0.15, 0.2, 12.0, stone, SX1+1.85, SCZ+0.6, G, 0.01);
  // shrubs by the shop front
  for(const z of [-12.4, -11.2, -5.8, -4.6]){ add(new THREE.IcosahedronGeometry(0.45, 0), paint(0x4c6a2f), SX1+1.0, G+0.14+0.38, z); }
  // parking: wheel stops and two more cars
  for(let k=0;k<4;k++) BG(1.6, 0.14, 0.2, conc, 10.4 + k*2.8, -15.3, G, 0.02);
  function car(x, z, yaw, col){
    const g = group(x, G, z); g.rotation.y = yaw;
    const body = paint(col);
    for(const ax of [1.35, -1.35]) for(const s of [1,-1]){ CZ(0.33, 0.22, rubber, ax, 0.33, s*0.78, 10, g); CZ(0.18, 0.24, galv, ax, 0.33, s*0.78, 8, g); }
    B(4.6, 0.6, 1.8, body, 0, 0.68, 0, 0.1, g);
    B(2.4, 0.55, 1.6, body, -0.2, 1.22, 0, 0.12, g);
    B(0.05, 0.45, 1.4, glass, 0.98, 1.22, 0, 0.005, g).rotation.z = 0.6;
    B(0.05, 0.45, 1.4, glass, -1.42, 1.22, 0, 0.005, g).rotation.z = -0.6;
    for(const s of [1,-1]) B(2.0, 0.38, 0.04, glass, -0.2, 1.25, s*0.81, 0.005, g);
    for(const s of [1,-1]){ B(0.04, 0.12, 0.35, lamp, 2.31, 0.8, s*0.6, 0.005, g); B(0.04, 0.12, 0.3, red, -2.31, 0.85, s*0.65, 0.005, g); }
    return g;
  }
  car(13.2, -12.7, PI/2, 0x8a1f1f);
  car(18.8, -12.7, PI/2, 0x9a9c9e);
  // pad-mounted transformer + switchgear for the forge (fenced)
  {
    const tx = -11.4, tz = -1.0;
    BG(2.4, 0.2, 1.6, conc, tx, tz, G, 0.02);
    BG(1.4, 1.3, 1.1, M(0x4f6b4a), tx-0.3, tz, G+0.2, 0.03);
    for(let k=0;k<6;k++) B(0.05, 1.0, 0.15, M(0x445e40), tx-0.95+k*0.26, G+0.85, tz+0.62, 0.005);
    BG(0.6, 1.5, 0.8, galv, tx+0.75, tz, G+0.2, 0.02);
    for(const b of [-0.3, 0, 0.3]) CY(0.06, 0.08, 0.35, white, tx-0.3+b, G+1.67, tz, 6);
    for(const [x,z] of [[tx-1.3,tz-0.9],[tx+1.3,tz-0.9],[tx-1.3,tz+0.9],[tx+1.3,tz+0.9]]) CY(0.03, 0.03, 1.8, fence, x, G+0.9, z, 5);
    for(const z of [tz-0.9, tz+0.9]){ B(2.6, 0.04, 0.04, fence, tx, G+1.75, z, 0.005); const f = add(new THREE.PlaneGeometry(2.6, 1.6), mesh, tx, G+0.9, z); }
    B(0.04, 0.04, 1.8, fence, tx+1.3, G+1.75, tz, 0.005); B(0.04, 0.04, 1.8, fence, tx-1.3, G+1.75, tz, 0.005);
  }
  // quench-oil tank and compressed-air receiver beside the forge (+X front corner)
  {
    const qx = -13.95, qz = 10.42;
    BG(1.7, 0.25, 1.5, conc, qx, qz, G, 0.02);
    CY(0.72, 0.72, 3.6, M(0x5d6a5e, {roughness:0.6}), qx, G+0.25+1.8, qz, 14);
    CY(0.74, 0.74, 0.1, dark, qx, G+0.25+3.6, qz, 14);
    CY(0.75, 0.75, 0.5, team, qx, G+0.25+2.9, qz, 14);
    for(const dz of [-0.2, 0.2]) B(0.05, 3.6, 0.05, steel, qx+0.77, G+2.1, qz+dz, 0.005);
    for(let k=0;k<9;k++) B(0.04, 0.04, 0.4, steel, qx+0.77, G+0.6+k*0.38, qz, 0.005);
    CZ(0.1, 0.5, steel, qx-0.3, G+2.6, FZ1+0.15, 8);     // pipe to forge
    // air receiver (vertical) on legs
    const ax = -12.45, az = 7.0;
    for(const a of [0.6, 2.7, 4.8]) rod(V(ax, G+0.7, az), V(ax+Math.cos(a)*0.45, G, az+Math.sin(a)*0.45), 0.03, steel);
    CY(0.45, 0.45, 2.4, M(0xcfcfc8), ax, G+0.6+1.2, az, 12);
    add(new THREE.SphereGeometry(0.45, 10, 6, 0, PI*2, 0, PI/2), M(0xcfcfc8), ax, G+3.0, az);
    add(new THREE.SphereGeometry(0.45, 10, 6, 0, PI*2, PI/2, PI/2), M(0xcfcfc8), ax, G+0.6, az);
    CZ(0.05, 1.6, steel, ax-0.5, G+2.2, az, 6).rotation.set(0, 0, PI/2);
    beam(V(ax-0.45, G+2.2, az), V(FX1, G+2.2, az), 0.08, 0.08, steel);
    CY(0.08, 0.08, 0.2, brass, ax, G+3.5, az, 6);
  }
  // gas line and meter along the forge front wall
  {
    const gz = FZ0+0.7;
    BG(0.4, 1.1, 0.8, M(0xd9c21c), FX1+0.25, gz+0.6, G, 0.02);
    CY(0.08, 0.08, 4.5, M(0xd9c21c), FX1+0.2, G+1.1+2.25, gz+0.3, 8);
    CX(0.08, 1.2, M(0xd9c21c), FX1+0.6, G+0.6, gz+0.6, 8);
  }
  // stack base: clean-out door + breeching
  B(0.08, 1.0, 0.8, dark, STX+1.62, G+0.8, STZ, 0.01);
  B(0.3, 0.12, 1.0, steel, STX+1.62, G+1.35, STZ, 0.01);

  // ---- boxcar on the rail spur (front part) ----
  {
    const bx = 12.5, bl = 13;
    for(const dx of [-bl/2+2.0, bl/2-2.0]){
      BG(2.6, 0.55, 2.2, dark, bx+dx, RZ, 0.57, 0.04);
      for(const ax of [-0.85, 0.85]) for(const dz of [-0.72, 0.72]) CZ(0.42, 0.12, steel, bx+dx+ax, 0.84, RZ+dz, 12);
      for(const ax of [-0.85, 0.85]) CZ(0.07, 1.6, steel, bx+dx+ax, 0.84, RZ, 6);
      for(const dz of [-0.95, 0.95]) B(0.7, 0.35, 0.12, steel, bx+dx, 0.85, RZ+dz*1.12, 0.02);
    }
    BG(bl, 0.35, 2.9, dark, bx, RZ, 1.12, 0.02);
    BG(bl-0.1, 3.0, 2.9, paint(0x6b3a26), bx, RZ, 1.47, 0.04);
    BG(bl+0.1, 0.12, 3.0, paint(0x5a2f20), bx, RZ, 4.47, 0.02);
    for(let k=0;k<15;k++) for(const s of [1,-1]) B(0.08, 2.9, 0.06, paint(0x5a2f20), bx-bl/2+0.45+k*0.865, 2.97, RZ+s*1.47, 0.005);
    for(const s of [1,-1]){
      B(3.0, 2.6, 0.08, paint(0x5d3222), bx+1.2, 2.85, RZ+s*1.5, 0.01);   // sliding door
      B(3.4, 0.1, 0.12, steel, bx+1.2, 4.25, RZ+s*1.52, 0.005);
      B(4.0, 0.6, 0.04, team, bx-3.6, 3.6, RZ+s*1.5, 0.005);              // team panel
      B(0.08, 0.6, 0.04, steel, bx-bl/2-0.0, 2.2, RZ+s*1.2, 0.005);
    }
    for(const ex of [-bl/2, bl/2]){ CX(0.12, 0.4, dark, bx+ex+Math.sign(ex)*0.2, 1.3, RZ, 8); for(let k=0;k<6;k++) B(0.05, 0.05, 0.5, steel, bx+ex+Math.sign(ex)*0.02, 1.8+k*0.4, RZ+1.1, 0.005); for(const dz of [0.85, 1.35]) B(0.05, 2.4, 0.05, steel, bx+ex+Math.sign(ex)*0.0, 2.8, RZ+dz, 0.005); }
    for(let k=0;k<6;k++) B(0.6, 0.05, 0.4, dark, bx-bl/2+1+k*2.2, 4.56, RZ, 0.005);   // roof walk
  }

  // ---- proof range props ----
  {
    // shell trolley + rounds + spent casings on the pad
    const sx = 12.2, sz = 12.9;
    BG(1.2, 0.08, 0.7, steel, sx, sz, G+0.4, 0.01);
    for(const [dx,dz] of [[-0.45,-0.25],[0.45,-0.25],[-0.45,0.25],[0.45,0.25]]) CZ(0.15, 0.08, rubber, sx+dx, G+0.15, sz+dz, 8);
    for(const [dx,dz] of [[-0.45,0],[0.45,0]]) B(0.08, 0.3, 0.6, steel, sx+dx, G+0.3, sz, 0.005);
    for(let k=0;k<4;k++){ CX(0.08, 0.7, M(0x6b7046), sx, G+0.56, sz-0.24+k*0.16, 8); CY(0.0, 0.08, 0.2, M(0x9a8a46), sx+0.45, G+0.56, sz-0.24+k*0.16, 8).rotation.z = -PI/2; }
    for(const [dx,dz,a] of [[-1.5,0.9,0.3],[-1.2,1.4,1.2],[-0.6,0.8,2.0],[-2.0,1.6,0.7]]){ const c = CX(0.08, 0.55, brass, sx+dx, G+0.09, sz+dz, 8); c.rotation.y = a; }
    // propellant crates
    crateStack(13.4, 16.0, 2, 1, 2);
    // gun crew shelter canopy
    for(const [x,z] of [[4.4,12.3],[6.6,12.3],[4.4,13.5],[6.6,13.5]]) CY(0.05, 0.05, 2.6, galv, x, G+1.3, z, 6);
    BG(2.6, 0.08, 1.6, M(0x6c6a4e), 5.5, 12.9, G+2.6, 0.01);
    B(1.5, 0.75, 0.6, steel, 5.5, G+0.38, 12.6, 0.02);                    // instrument bench
    B(0.5, 0.35, 0.05, glass, 5.5, G+0.95, 12.55, 0.005);
    B(0.06, 0.3, 0.06, dark, 5.5, G+0.85, 12.6, 0.005);
  }
  // stacked finished barrels on V-blocks by the shop door (waiting for assembly)
  for(let k=0;k<3;k++){
    const z = -1.4 + k*0.0;
    for(const x of [0.6, 4.2]) BG(0.4, 0.4, 2.4, M(0x3b5a7a, {roughness:0.6}), x, -1.4, G, 0.02);
    break;
  }
  for(const dz of [-0.8, 0, 0.8]) barrel(2.4, G+0.4+0.17, -1.4+dz, 5.0);
  barrel(2.4, G+0.4+0.48, -1.0, 5.0); barrel(2.4, G+0.4+0.48, -1.8+0.0, 5.0);
  // gas cylinder cage by the forge
  {
    const cx = -11.4, cz = 3.4;
    BG(1.6, 0.1, 0.8, conc, cx, cz, G, 0.01);
    for(let k=0;k<6;k++){ const col = k%2 ? M(0x2f5f2f) : M(0x6a6f72); CY(0.11, 0.11, 1.3, col, cx-0.6+k*0.24, G+0.1+0.65, cz, 8); CY(0.06, 0.1, 0.12, col, cx-0.6+k*0.24, G+1.4+0.06, cz, 8); }
    for(const x of [cx-0.78, cx+0.78]) for(const z of [cz-0.38, cz+0.38]) CY(0.025, 0.025, 1.5, fence, x, G+0.85, z, 5);
    B(1.6, 0.04, 0.8, fence, cx, G+1.6, cz, 0.005);
    B(1.6, 0.04, 0.04, steel, cx, G+0.9, cz+0.38, 0.005);
  }
  // jib crane by the shop's front door
  {
    const jx = SX1+1.3, jz = SZ1-1.9;
    BG(0.9, 0.2, 0.9, concDk, jx+0.5, jz, G, 0.02);
    CY(0.14, 0.18, 5.0, yellow, jx+0.5, G+0.2+2.5, jz, 10);
    B(3.6, 0.3, 0.2, yellow, jx+2.1, G+5.0, jz, 0.02);
    beam(V(jx+0.5, G+4.0, jz), V(jx+2.4, G+4.85, jz), 0.1, 0.1, yellow);
    B(0.4, 0.35, 0.35, dark, jx+3.2, G+4.7, jz, 0.03);
    rod(V(jx+3.2, G+4.5, jz), V(jx+3.2, G+3.2, jz), 0.015, dark);
    B(0.18, 0.25, 0.18, yellow, jx+3.2, G+3.1, jz, 0.02);
  }
  // range strip edge: concrete kerb + red/white bollards
  BG(27.0, 0.18, 0.18, stone, -0.5, 11.95, G, 0.02);
  for(let k=0;k<7;k++){ const x = -12 + k*3.8; CY(0.09, 0.09, 0.9, white, x, G+0.45, 11.7, 8); CY(0.095, 0.095, 0.15, red, x, G+0.7, 11.7, 8); }
  // berm cap of grass + erosion matting strips
  frustum([[-21.35,12.8],[-17.7,12.8],[-17.7,15.3],[-21.35,15.3]], [[-21.25,13.0],[-17.9,13.0],[-17.9,15.1],[-21.25,15.1]], 5.38, 5.55, grass);
  { const al = Math.atan2(5.27, 4.2), th = PI/2 - al; for(const z of [13.25, 14.05, 14.85]){ const m = B(0.08, 6.2, 0.55, earthDk, -15.5+Math.sin(al)*0.03, 2.77+Math.cos(al)*0.03, z, 0.01); m.rotation.z = th; } }
  // ---- detail pass 2 ----
  // ventilators on the remaining sawtooth teeth
  for(const i of [1,3,5]){
    const x0 = SX0 + i*4, vx = x0+1.6, vy = SH+0.25 + (RT-SH-0.25)*(1.6/3.75);
    for(const dz of [-2.5, 2.5]){ CY(0.35, 0.35, 0.9, galv, vx, vy+0.3, SCZ+dz, 10); CY(0.55, 0.4, 0.25, galv, vx, vy+0.85, SCZ+dz, 10); }
  }
  // forge gutters, downpipes, end-wall cladding ribs, roof vents
  for(const s of [1,-1]){
    const ze = s > 0 ? FZ1+0.4 : FZ0-0.4;
    B(FX1-FX0+0.4, 0.2, 0.2, galv, FCX, FH+0.02, ze, 0.02);
    for(const x of [FX0+0.5, FX1-0.5]) CY(0.07, 0.07, FH-G-0.2, galv, x, (FH+G)/2, ze, 8);
  }
  for(let k=0;k<20;k++){ const z = FZ0+0.4 + k*(FZ1-FZ0-0.8)/19; B(0.06, FH-G-0.6, 0.08, cladDk, FX0-0.03, (FH+G)/2+0.25, z, 0.005); }
  B(0.06, 0.55, FZ1-FZ0-0.4, team, FX0-0.08, FH-0.6, FCZ, 0.01);
  for(const dx of [-2.5, 2.5]) for(const s of [1,-1]){
    const vz = FCZ + s*3.2, vy = FH + 0.1 + 2.2*(1-3.2/5.15);
    CY(0.25, 0.25, 0.7, galv, FCX+dx, vy+0.3, vz, 8); CY(0.4, 0.3, 0.2, galv, FCX+dx, vy+0.7, vz, 8);
  }
  // HVAC condensers on pads along the shop's +Z side
  for(const x of [bays[2]-1.0, bays[3]+1.0, bays[4]-1.0]){
    BG(1.5, 0.12, 1.1, conc, x, SZ1+1.1, G, 0.02);
    BG(1.2, 0.9, 0.9, M(0xc8c8c0), x, SZ1+1.1, G+0.12, 0.03);
    CY(0.35, 0.35, 0.04, dark, x, G+1.04, SZ1+1.1, 10);
    for(let k=0;k<4;k++) B(1.1, 0.04, 0.03, dark, x, G+0.3+k*0.15, SZ1+1.56, 0.005);
    CX(0.04, 0.0+0.5, galv, x, G+0.6, SZ1+0.6, 6).rotation.set(PI/2, 0, 0);
  }
  // electrical panels + conduit on two piers
  for(const i of [2, 5]){
    const x = SX0+i*4;
    B(0.6, 0.9, 0.25, M(0x8d9598), x, 2.0, SZ1+0.47, 0.02);
    CY(0.04, 0.04, 6.0, galv, x+0.2, 5.4, SZ1+0.4, 6);
  }
  // security cameras on the shop corners
  for(const [x,z,a] of [[SX1-0.1, SZ1+0.4, 0.6],[SX1-0.1, SZ0-0.4, -0.6],[SX0+0.4, SZ1+0.4, 2.5]]){
    beam(V(x, 9.3, z), V(x+Math.cos(a)*0.5, 9.3, z+Math.sin(a)*0.5), 0.05, 0.05, dark);
    const c = B(0.35, 0.18, 0.18, white, x+Math.cos(a)*0.65, 9.2, z+Math.sin(a)*0.65, 0.03); c.rotation.y = -a;
  }
  // rail dock steps and railing
  for(let k=0;k<3;k++) BG(1.2, 0.3+k*0.3, 0.35, conc, 2.6, SZ0-1.3-0.35*(2-k)-0.18, G, 0.02);
  for(let k=0;k<7;k++) CY(0.03, 0.03, 1.0, yellow, -17.5+k*3, G+1.1+0.5, SZ0-1.22, 6);
  B(18.2, 0.05, 0.05, yellow, -8.5, G+2.05, SZ0-1.22, 0.005);
  // bollards along the front yard edge and by the shop door
  for(let k=0;k<6;k++){ const z = -13.4 + k*2.0; CY(0.13, 0.13, 1.0, yellow, SX1+2.2, G+0.5, z, 8); CY(0.14, 0.14, 0.06, dark, SX1+2.2, G+1.02, z, 8); }
  // storm-drain grates
  for(const [x,z] of [[4,-1.2],[12,4.2],[16,-8.5],[-6,10.8],[-6,-2.2],[19,10.8]]) BG(0.8, 0.02, 0.5, dark, x, z, 0.15, 0.005);
  // monument sign at the gate (brick base, team panel)
  {
    const mx = 20.4, mz = 4.2;
    BG(0.9, 0.7, 3.4, brick, mx, mz+3.0, G, 0.03);
    BG(0.5, 1.2, 3.0, team, mx, mz+3.0, G+0.7, 0.02);
    B(0.54, 0.35, 2.4, white, mx, G+1.3, mz+3.0, 0.01);
    BG(1.0, 0.12, 3.5, stone, mx, mz+3.0, G+1.9, 0.02);
    for(const dz of [-1.9, 1.9]) add(new THREE.IcosahedronGeometry(0.4, 0), paint(0x4c6a2f), mx, G+0.36, mz+3.0+dz);
    for(const dz of [-1.0, 1.0]){ B(0.25, 0.2, 0.2, dark, mx+0.6, G+0.1, mz+3.0+dz, 0.02); }
  }
  // extra pole lights in the crane yard and along the rail
  poleLight(-1.4, -2.6, PI);
  poleLight(-20.7, 10.7, 0);
  // dumpsters
  function dumpster(x, z, yaw, col){
    const g = group(x, G, z); g.rotation.y = yaw;
    for(const [dx,dz] of [[-0.8,-0.6],[0.8,-0.6],[-0.8,0.6],[0.8,0.6]]) CY(0.08, 0.08, 0.15, dark, dx, 0.08, dz, 6, g);
    frustum([[-0.95,-0.75],[0.95,-0.75],[0.95,0.75],[-0.95,0.75]], [[-1.0,-0.95],[1.0,-0.95],[1.0,0.8],[-1.0,0.8]], 0.15, 1.3, paint(col), g);
    B(2.05, 0.06, 1.8, dark, 0, 1.33, -0.07, 0.01, g);
    for(const s of [1,-1]) B(0.1, 0.1, 0.4, dark, s*1.02, 1.0, 0, 0.01, g);
    return g;
  }
  dumpster(-1.8, 10.6, 0, 0x2f5a3a);
  dumpster(SX1+1.4, SZ0-2.0+0.6, PI/2, 0x2c4a6a);
  // crane-yard tool cabinets and welding cart
  for(const z of [-0.6, 0.4]){ BG(0.6, 1.8, 0.9, M(0xa8332a), -2.0, z+9.4, G, 0.03); B(0.02, 1.5, 0.02, dark, -1.69, G+1.0, z+9.6, 0.005); }
  {
    const g = group(-3.2, G, 9.8); g.rotation.y = 0.4;
    for(const s of [1,-1]) CZ(0.18, 0.08, rubber, -0.3, 0.18, s*0.3, 8, g);
    B(0.9, 0.7, 0.55, M(0x2c5aa0), 0, 0.6, 0, 0.03, g);
    CY(0.12, 0.12, 0.9, M(0x2f5f2f), 0.3, 1.35, 0.12, 8, g);
    CY(0.12, 0.12, 0.9, M(0x6a6f72), 0.3, 1.35, -0.12, 8, g);
  }
  // more billets on skids
  for(let k=0;k<2;k++){ const z = 5.2 + k*1.4; BG(1.6, 0.25, 0.8, wood, -3.0, z, G, 0.02); CX(0.32, 1.4, steel, -3.0, G+0.25+0.32, z, 12); }
  // guard booth extras: door, camera pole, intercom pedestal
  BG(0.06, 1.9, 0.8, team, 19.6+1.09, -4.4+0.4, G+0.2, 0.005);
  BG(0.25, 1.1, 0.25, galv, 20.2, -1.9, G, 0.02);
  B(0.3, 0.4, 0.15, dark, 20.2, G+1.25, -1.9, 0.02);
  CY(0.06, 0.08, 4.5, galv, 18.0, G+2.25, -3.2, 8);
  beam(V(18.0, G+4.3, -3.2), V(18.5, G+4.3, -2.9), 0.05, 0.05, dark);
  B(0.35, 0.18, 0.18, white, 18.65, G+4.25, -2.82, 0.03);
  // stack lightning rods
  for(let k=0;k<4;k++){ const a = k*PI/2+PI/4; CY(0.02, 0.03, 1.2, galv, STX+Math.cos(a)*0.85, STH+0.55, STZ+Math.sin(a)*0.85, 4); }
  // extra crates outside the bunker + bunker approach slab
  BG(4.0, 0.06, 2.2, conc, 18.6, 10.2, 0.12, 0.01);
  crateStack(16.0, 10.4, 1, 2, 2);
  // ---- detail pass 3 ----
  // smoking shelter in the front yard
  {
    const px = 19.4, pz = -9.2;
    BG(2.6, 0.1, 1.8, conc, px, pz, G, 0.01);
    for(const [dx,dz] of [[-1.1,-0.7],[1.1,-0.7],[-1.1,0.7],[1.1,0.7]]) CY(0.04, 0.04, 2.3, galv, px+dx, G+0.1+1.15, pz+dz, 6);
    B(2.7, 0.08, 1.9, team, px, G+2.44, pz, 0.01);
    BG(1.8, 0.06, 0.4, wood, px, pz+0.45, G+0.55, 0.01);
    for(const dx of [-0.7, 0.7]) BG(0.06, 0.45, 0.35, dark, px+dx, pz+0.45, G+0.1, 0.005);
    CY(0.18, 0.18, 0.9, dark, px-1.5, G+0.45, pz-0.4, 8);
  }
  // stack service platform near the top
  {
    const py = 22.6, r = 1.2 - 0.35*(py-1.6)/(STH-1.6);
    const ring = add(new THREE.RingGeometry(r, r+0.75, 16, 1), M(0x3a3d3f, {side:THREE.DoubleSide}), STX, py, STZ); ring.rotation.x = -PI/2;
    CY(r+0.75, r+0.75, 0.08, steel, STX, py-0.04, STZ, 16).scale.set(1,1,1);
    const rail2 = add(new THREE.TorusGeometry(r+0.72, 0.03, 4, 18), steel, STX, py+1.0, STZ); rail2.rotation.x = PI/2;
    for(let k=0;k<8;k++){ const a = k/8*PI*2; CY(0.025, 0.025, 1.0, steel, STX+Math.cos(a)*(r+0.72), py+0.5, STZ+Math.sin(a)*(r+0.72), 4); }
    for(let k=0;k<4;k++){ const a = k/4*PI*2+PI/4; rod(V(STX+Math.cos(a)*r, py-1.0, STZ+Math.sin(a)*r), V(STX+Math.cos(a)*(r+0.7), py-0.05, STZ+Math.sin(a)*(r+0.7)), 0.03, steel); }
  }
  // HIMARS extras: mud flaps, tow hooks, spare tyre, grab rails
  {
    const hx = 13.4, hz = -8.5;
    for(const ax of [2.4-0.75, -2.45-0.75]) for(const s of [1,-1]) B(0.04, 0.5, 0.45, rubber, hx+ax, G+0.55, hz+s*1.0, 0.005);
    for(const s of [1,-1]) add(new THREE.TorusGeometry(0.1, 0.03, 4, 8), dark, hx+3.72, G+0.9, hz+s*0.7).rotation.y = PI/2;
    CZ(0.5, 0.3, rubber, hx-0.5, G+1.85, hz+0.2, 12).rotation.set(0, 0, 0);
    CY(0.25, 0.25, 0.32, odDk, hx-0.5, G+1.85, hz+0.2, 8).rotation.x = PI/2;
    for(const s of [1,-1]) rod(V(hx+1.5, G+1.7, hz+s*1.19), V(hx+1.5, G+2.7, hz+s*1.19), 0.025, dark);
  }
  // pickups: mirrors
  for(const px of [10.4, 16.0]) for(const s of [1,-1]) B(0.2, 0.15, 0.06, dark, px+s*0.95, G+1.55, -12.6-1.3, 0.01);
  // railroad crossbuck and derail sign at the rail gate
  {
    const cx = 20.6, cz = -13.6;
    CY(0.06, 0.06, 3.6, galv, cx, G+1.8, cz, 6);
    for(const a of [0.6, -0.6]){ const b = B(0.05, 0.25, 1.4, white, cx, G+3.2, cz, 0.005); b.rotation.x = a; }
    B(0.06, 0.3, 0.6, white, cx, G+2.5, cz, 0.005);
    BG(0.3, 0.3, 0.5, yellow, 18.6, -15.6+0.72+0.25, 0.57, 0.02);
    CY(0.04, 0.04, 1.4, galv, 18.6, G+0.7, -14.0, 6);
    B(0.05, 0.3, 0.5, yellow, 18.6, G+1.3, -14.0, 0.005);
  }
  // windsock on the range
  {
    CY(0.05, 0.06, 5.5, galv, -11.0, G+2.75, 16.3, 6);
    beam(V(-11.0, G+5.4, 16.3), V(-10.6, G+5.4, 16.3), 0.04, 0.04, galv);
    const sock = add(cyl(0.12, 0.28, 1.3, 8), M(0xe8762a), -10.0, G+5.35, 16.3); sock.rotation.z = PI/2 - 0.15;
  }
  // festoon cable trolleys along the crane runway
  for(let k=0;k<5;k++){ B(0.25, 0.25, 0.2, dark, -11.6+k*0.4, CRH-0.1, CRZ1-0.3, 0.02); }
  B(2.0, 0.06, 0.06, dark, -10.8, CRH+0.0, CRZ1-0.25, 0.005);
  // hot billets on a transfer cart at the forge door
  {
    const tx = -12.0, tz = FCZ+1.4;
    BG(1.6, 0.35, 1.0, steel, tx, tz, G, 0.02);
    for(const s of [1,-1]) CX(0.22, 1.3, M(0xff8a2a, {emissive:0xff4a00, emissiveIntensity:0.8}), tx, G+0.35+0.22, tz+s*0.25, 10);
  }
  // wall packs on the forge
  for(const x of [-19.8, -16.8, -14.2]) for(const s of [1,-1]){
    const z = (s>0?FZ1:FZ0)+s*0.15;
    B(0.35, 0.28, 0.3, dark, x, 6.4, z, 0.03);
    B(0.28, 0.05, 0.2, lamp, x, 6.24, z+s*0.05, 0.01);
  }
  // shrubs along the front-yard sidewalk
  for(const z of [-10.6, -9.6, -7.4, -6.4]) add(new THREE.IcosahedronGeometry(0.4, 0), paint(0x56763a), SX1+1.0, G+0.14+0.34, z);
  // ---- detail pass 4 ----
  // chronograph sky-screen frames down-range
  for(const x of [2.0, -3.0]){
    for(const dz of [-1.2, 1.2]) BG(0.12, 2.4, 0.12, M(0xe8762a), x, 14.4+dz, G, 0.01);
    B(0.12, 0.12, 2.6, M(0xe8762a), x, G+2.4, 14.4, 0.01);
    BG(0.5, 0.12, 0.5, conc, x, 14.4-1.2, G, 0.01); BG(0.5, 0.12, 0.5, conc, x, 14.4+1.2, G, 0.01);
  }
  // sandbags around the observation shelter's slit side
  for(let k=0;k<6;k++) BG(0.55, 0.3, 0.42, tan, 0.1+k*0.58, 13.85, G, 0.12);
  // jersey barriers between the range and the apron
  for(let k=0;k<4;k++){ const x = 13.8 + k*0.0; const z = 12.2 + k*1.15; if(k>1) break;
    frustum([[14.2-k*3.4-1.5, 11.75],[14.2-k*3.4+1.5, 11.75],[14.2-k*3.4+1.5, 12.35],[14.2-k*3.4-1.5, 12.35]], [[14.2-k*3.4-1.5, 11.98],[14.2-k*3.4+1.5, 11.98],[14.2-k*3.4+1.5, 12.12],[14.2-k*3.4-1.5, 12.12]], G, G+0.8, conc); }
  // trees in the back corner by the berm and forge
  tree(-1.8, 16.3, 0.7);
  tree(-14.6, 16.2, 0.75);
  // pole light at the range
  poleLight(-7.0, 16.4, -PI/2);
}});
