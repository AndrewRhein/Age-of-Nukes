// Market — neighbourhood American grocery store with a small strip of shops (modern-day US).
// Lot ≈ 44 m (X, street at +X) × 32 m (Z). Supermarket roof ≈ 7 m, entrance tower ≈ 11 m.
// Layout (x): back service yard -22..-14 | building -14..1 | sidewalk 1..5 | parking 5..20.8 | street verge 20.8..22
// Layout (z): side drive -16..-10 | supermarket -10..5 | three shops 5..15.7
registerVehicle({ id:'market', name:'Market', nation:'United States', role:'Trades resources and sends out trade trucks', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const asphalt  = paint(0x47494b), asphaltP = paint(0x404244);
  const concrete = paint(0xb3ada1), kerbC = paint(0xc9c4b7), apron = paint(0xa29d91), joint = M(0x77736b);
  const lineW = M(0xe9e8df), lineY = M(0xd3ac34), lineB = M(0x2f5fa8);
  const grass = paint(0x5a7638), mulch = paint(0x5b4330);
  const wallTan = paint(0xc5b08c), wallTan2 = paint(0xb8a07a), eifs = paint(0xd9ccb0), trim = paint(0x7e6d55);
  const blockB = paint(0x7f624b), brick = paint(0x8f4e39), brickD = paint(0x6f3a2b), cream = paint(0xdcd2bb);
  const roofM = paint(0xc2c3be), coping = M(0x666a6e, {roughness:0.6}), metalRoof = paint(0x45584f);
  const frame = M(0x36322d, {roughness:0.6}), glass = M(0x2b566c, {roughness:0.25}), glassL = M(0x3f6e86, {roughness:0.25});
  const signW = M(0xf1eee5), steelL = M(0x8a8f94, {roughness:0.5}), steel = mats.steel, dark = mats.dark;
  const hvac = paint(0xc4c6c1), hvacD = paint(0x979b97), galv = M(0x9ea3a3, {roughness:0.5});
  const doorS = paint(0x75807f), lamp = mats.lamp, rubber = mats.rubber, trunkM = M(0x584331), red = mats.red;
  const leafs = [paint(0x4c6a32), paint(0x587a38), paint(0x45602f)], shrubM = paint(0x4f6e37), shrubM2 = paint(0x62803f);
  const yellowP = M(0xd8b02c), greenBox = paint(0x4c6450), dumpsterM = paint(0x2f5640), woodM = paint(0x9a7b52);
  const fenceMesh = M(0x8d9294, {transparent:true, opacity:0.4, side:THREE.DoubleSide});

  // ---------- helpers ----------
  const B  = (w,h,d,mat,x,y,z,bev=0.03,p) => add(box(w,h,d,bev), mat, x, y, z, p);          // centred box
  const Bb = (w,h,d,mat,x,y0,z,bev=0.03,p) => add(box(w,h,d,bev), mat, x, y0+h/2, z, p);    // bottom at y0
  const BX = (x0,x1,y0,y1,z0,z1,mat,bev=0.03,p) => add(box(x1-x0,y1-y0,z1-z0,bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, p);
  const C  = (r1,r2,h,mat,x,y0,z,seg=10,p) => add(cyl(r1,r2,h,seg), mat, x, y0+h/2, z, p);
  const Cx = (r,len,mat,x,y,z,seg=10,p) => { const m = add(cyl(r,r,len,seg), mat, x, y, z, p); m.rotation.z = Math.PI/2; return m; }; // along X
  const Cz = (r,len,mat,x,y,z,seg=10,p) => { const m = add(cyl(r,r,len,seg), mat, x, y, z, p); m.rotation.x = Math.PI/2; return m; }; // along Z
  const ico = (r,mat,x,y,z,det=0,p) => add(new THREE.IcosahedronGeometry(r,det), mat, x, y, z, p);
  const G = 0.15;   // asphalt top
  const S = 0.30;   // sidewalk / floor top
  const LT = 0.012; // paint thickness

  // ======================= LOT SURFACE =======================
  B(44, G, 32, asphalt, 0, G/2, 0, 0.02);
  // concrete dock apron in the service yard
  BX(-21.4, -14, G, G+0.03, -6.6, -2.4, apron, 0.01);

  // ======================= SIDEWALKS & KERBS =======================
  BX(1, 5, G, S, -10.9, 15.8, concrete, 0.02);              // front walk
  BX(-14, 1, G, S, -10.9, -10, concrete, 0.02);             // side strip along the supermarket
  BX(4.95, 5.1, G, S+0.02, -10.9, 15.8, kerbC, 0.02);       // front kerb
  BX(-14, 1, G, S+0.02, -11.0, -10.85, kerbC, 0.02);        // side kerb
  // fire-lane yellow paint on the kerb in front of the entrance
  BX(5.08, 5.11, G+0.02, S+0.02, -7.5, 2.5, lineY, 0);
  // sidewalk scoring joints
  for(let z=-9.4; z<15.6; z+=1.6) BX(1.1, 4.9, S, S+0.006, z-0.015, z+0.015, joint, 0);
  for(let x=-13; x<1; x+=1.6) BX(x-0.015, x+0.015, S, S+0.006, -10.85, -10.05, joint, 0);

  // ======================= SUPERMARKET (x -14..1, z -10..5) =======================
  BX(-14, 1, G, 7, -10, 5, wallTan, 0.05);
  // split-face block wainscot on the three exposed faces
  BX(-14.06, -13.98, G, 1.1, -10, 5, blockB, 0.01);        // back
  BX(-14, 1, S, 1.1, -10.06, -9.98, blockB, 0.01);          // side
  // horizontal reveal bands & cornice band
  for(const y of [1.12, 4.6]) { BX(-14.05, -13.97, y, y+0.1, -10, 5, trim, 0.01); BX(-14, 1, y, y+0.1, -10.05, -9.97, trim, 0.01); }
  BX(-14.1, -13.95, 6.55, 7.0, -10, 5, eifs, 0.02); BX(-14, 1.05, 6.55, 7.0, -10.1, -9.95, eifs, 0.02);
  BX(0.97, 1.08, 6.55, 7.0, -10, 5, eifs, 0.02);
  // pilasters on the side wall (z = -10)
  for(const x of [-13.7, -10.2, -6.7, -3.2, 0.4]) { BX(x-0.3, x+0.3, S, 6.55, -10.18, -9.98, wallTan2, 0.02); BX(x-0.36, x+0.36, 6.3, 6.55, -10.22, -9.98, trim, 0.02); }
  // pilasters on the back wall (x = -14)
  const backPil = [-9.7, -7.2, -1.6, 1.2, 4.7];
  for(const z of backPil) { BX(-14.18, -13.98, G, 6.55, z-0.3, z+0.3, wallTan2, 0.02); BX(-14.22, -13.98, 6.3, 6.55, z-0.36, z+0.36, trim, 0.02); }
  // team band segments along the back wall (long side)
  for(const [z0,z1] of [[-9.35,-7.55],[-6.85,-1.95],[-1.25,0.85],[1.55,4.35]]) BX(-14.06, -13.97, 5.55, 6.1, z0, z1, team, 0.01);
  // parapet + coping + roof membrane
  BX(-14, 1, 7, 7.75, -10, -9.7, wallTan, 0.02); BX(-14, 1, 7, 7.75, 4.7, 5, wallTan, 0.02);
  BX(-14, -13.7, 7, 7.75, -9.7, 4.7, wallTan, 0.02); BX(0.7, 1, 7, 7.75, -9.7, 4.7, wallTan, 0.02);
  BX(-14.08, 1.08, 7.75, 7.86, -10.08, -9.62, coping, 0.01); BX(-14.08, 1.08, 7.75, 7.86, 4.62, 5.08, coping, 0.01);
  BX(-14.08, -13.62, 7.75, 7.86, -9.62, 4.62, coping, 0.01); BX(0.62, 1.08, 7.75, 7.86, -9.62, 4.62, coping, 0.01);
  BX(-13.7, 0.7, 7, 7.04, -9.7, 4.7, roofM, 0.01);

  // ---------- storefront glass (front face x = 1) ----------
  function storefront(z0, z1, y0, y1, x, nV){
    BX(x-0.02, x+0.06, y0, y1, z0, z1, glass, 0.01);
    BX(x, x+0.1, y0-0.08, y0, z0-0.05, z1+0.05, frame, 0.01);       // sill
    BX(x, x+0.1, y1, y1+0.08, z0-0.05, z1+0.05, frame, 0.01);       // head
    for(let i=0;i<=nV;i++){ const z = z0 + (z1-z0)*i/nV; BX(x, x+0.11, y0, y1, z-0.04, z+0.04, frame, 0.005); }
    BX(x, x+0.1, y0+(y1-y0)*0.78, y0+(y1-y0)*0.78+0.06, z0, z1, frame, 0.005); // transom bar
  }
  for(const [z0,z1] of [[-9.6,-6.15],[1.15,4.6]]){
    BX(1.0, 1.1, S, 0.8, z0-0.1, z1+0.1, brickD, 0.01);    // bulkhead
    storefront(z0, z1, 0.88, 3.3, 1.0, 4);
  }
  // product shelving glimpsed through the glass (end caps)
  // (kept out: glass is opaque at RTS scale)

  // ---------- entrance tower (x -1..3.6, z -5.75..0.75) ----------
  const TZ0 = -5.75, TZ1 = 0.75, TZC = (TZ0+TZ1)/2;
  BX(-1, 3.6, 4.2, 10, TZ0, TZ1, wallTan2, 0.05);                 // upper mass
  BX(-1, 3.6, S, 4.2, TZ0, TZ0+0.75, wallTan2, 0.03);             // left pier
  BX(-1, 3.6, S, 4.2, TZ1-0.75, TZ1, wallTan2, 0.03);             // right pier
  BX(3.6, 3.68, S, 1.0, TZ0-0.04, TZ0+0.79, blockB, 0.01); BX(3.6, 3.68, S, 1.0, TZ1-0.79, TZ1+0.04, blockB, 0.01);
  BX(-1, 3.6, S, 1.0, TZ0-0.06, TZ0, blockB, 0.01); BX(-1, 3.6, S, 1.0, TZ1, TZ1+0.06, blockB, 0.01);
  // vestibule: glazed front with two automatic sliding door pairs
  BX(3.25, 3.3, S, 4.2, TZ0+0.75, TZ1-0.75, glassL, 0.005);       // inner glass line
  BX(3.3, 3.5, 3.6, 4.2, TZ0+0.75, TZ1-0.75, frame, 0.01);         // door header
  for(const zc of [TZC-1.25, TZC+1.25]){
    for(const s of [-1,1]){
      BX(3.33, 3.4, S, 3.55, zc+s*0.55-0.5, zc+s*0.55+0.5, glass, 0.005);   // sliding leaf
      BX(3.33, 3.43, S, 3.55, zc+s*1.05-0.04, zc+s*1.05+0.04, frame, 0.005); // leaf outer stile
      BX(3.33, 3.43, S, 3.55, zc+s*0.06-0.035, zc+s*0.06+0.035, frame, 0.005); // meeting stile
      BX(3.33, 3.43, S, S+0.12, zc+s*0.55-0.5, zc+s*0.55+0.5, frame, 0.005);   // bottom rail
    }
    BX(3.5, 3.62, 3.62, 3.78, zc-0.25, zc+0.25, dark, 0.01);          // motion sensor
    BX(3.4, 3.46, 1.4, 1.55, zc-0.9, zc+0.9, signW, 0);               // safety stripe decal
  }
  BX(3.3, 3.44, S, 3.6, TZC-0.08, TZC+0.08, frame, 0.005);            // centre mullion
  BX(3.25, 3.6, S, S+0.02, TZ0+0.75, TZ1-0.75, dark, 0);              // entry mat
  // sign panel (blank) on the tower front
  BX(3.6, 3.7, 5.4, 8.6, TZ0+0.6, TZ1-0.6, frame, 0.03);
  BX(3.7, 3.76, 5.55, 8.45, TZ0+0.75, TZ1-0.75, signW, 0.02);
  // tower bands, cornice and metal hip cap
  BX(-1.06, 3.66, 4.15, 4.35, TZ0-0.06, TZ1+0.06, trim, 0.02);
  BX(-1.05, 3.66, 9.05, 9.55, TZ0-0.05, TZ1+0.05, team, 0.02);        // team band, all four sides
  BX(-1.15, 3.75, 9.7, 10.0, TZ0-0.15, TZ1+0.15, eifs, 0.03);
  BX(-1.25, 3.85, 10.0, 10.18, TZ0-0.25, TZ1+0.25, trim, 0.03);
  frustum([[-1.2,TZ0-0.2],[3.8,TZ0-0.2],[3.8,TZ1+0.2],[-1.2,TZ1+0.2]], [[0.6,TZC-1.0],[2.0,TZC-1.0],[2.0,TZC+1.0],[0.6,TZC+1.0]], 10.18, 11.2, metalRoof);
  BX(0.5, 2.1, 11.2, 11.28, TZC-1.1, TZC+1.1, coping, 0.01);
  // standing seams on the cap (parallel, eave to ridge on all four slopes)
  { const seam = (xa,za,xb,zb) => { const d = new THREE.Vector3(xb-xa, 1.02, zb-za); const L = d.length(); const m = add(box(0.05,L,0.05,0), coping, (xa+xb)/2, 10.69, (za+zb)/2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); };
    for(let i=-2;i<=2;i++){ const z = TZC + i*0.45; seam(3.8, z, 2.0, z); seam(-1.2, z, 0.6, z); }
    for(const x of [0.8, 1.3, 1.8]){ seam(x, TZ0-0.2, x, TZC-1.0); seam(x, TZ1+0.2, x, TZC+1.0); } }
  // faux upper windows on the tower sides
  for(const zs of [TZ0-0.03, TZ1+0.03]) for(const x of [0.1, 2.5]){
    BX(x-0.45, x+0.45, 5.6, 8.2, zs-0.04, zs+0.04, frame, 0.01);
    BX(x-0.35, x+0.35, 5.7, 8.1, zs-0.06, zs+0.06, glass, 0.005);
    BX(x-0.5, x+0.5, 5.45, 5.6, zs-0.09, zs+0.09, trim, 0.01);
  }

  // ---------- covered walkway (canopy + columns) along the supermarket front ----------
  const canopy = [[-10, TZ0], [TZ1, 5]];
  const colZ = [-9.6, -7.6, TZ0-0.25, TZ1+0.25, 2.85, 4.6];
  for(const [z0,z1] of canopy){
    BX(1, 3.6, 3.62, 4.05, z0, z1, eifs, 0.02);                    // canopy slab
    BX(3.6, 3.72, 3.55, 4.25, z0, z1, cream, 0.02);                // fascia
    BX(3.72, 3.76, 3.72, 4.08, z0+0.25, z1-0.25, team, 0.01);      // team band on the fascia
    BX(1, 3.72, 4.25, 4.32, z0, z1, coping, 0.01);                 // fascia cap / gutter
    for(let z=z0+0.8; z<z1-0.4; z+=1.4) C(0.09, 0.09, 0.04, lamp, 2.3, 3.58, z, 8); // soffit downlights
  }
  for(const z of colZ){
    BX(3.0, 3.5, S, 1.0, z-0.25, z+0.25, brick, 0.03);
    BX(3.08, 3.42, 1.0, 3.45, z-0.17, z+0.17, cream, 0.02);
    BX(3.0, 3.5, 3.45, 3.62, z-0.25, z+0.25, trim, 0.02);
  }

  // ======================= SHOPS (x -14..1, z 5..15.7) =======================
  const SZ0 = 5, SZ1 = 15.7, SW = (SZ1-SZ0)/3;
  BX(-14, 1, G, 5.5, SZ0, SZ1, brick, 0.05);
  BX(-14, 1, 5.5, 5.53, SZ0+0.25, SZ1-0.25, roofM, 0.01);
  // parapets
  BX(-14, 0.7, 5.5, 6.0, SZ1-0.25, SZ1, brick, 0.02); BX(-14, -13.75, 5.5, 6.0, SZ0, SZ1, brick, 0.02);
  BX(-14.06, 0.7, 6.0, 6.08, SZ1-0.31, SZ1+0.06, coping, 0.01); BX(-14.06, -13.69, 6.0, 6.08, SZ0, SZ1, coping, 0.01);
  // raised front sign band
  BX(0.7, 1.2, 3.25, 6.5, SZ0, SZ1-0.03, cream, 0.03);
  BX(0.64, 1.3, 6.5, 6.62, SZ0-0.05, SZ1+0.06, coping, 0.01);
  BX(1.2, 1.28, 3.25, 3.4, SZ0, SZ1, trim, 0.01);
  // brick band courses on the end wall (z = 15.7) and back
  for(const y of [1.0, 3.0, 4.8]) BX(-14, 0.7, y, y+0.12, SZ1-0.02, SZ1+0.04, brickD, 0.01);
  for(const y of [1.0, 4.8]) BX(-14.04, -13.98, y, y+0.12, SZ0, SZ1, brickD, 0.01);
  // pilasters between the shops (front)
  for(let i=0;i<=3;i++){
    const z = SZ0 + i*SW + (i===0 ? 0.25 : i===3 ? -0.25 : 0);
    BX(1.0, 1.42, G+0.15, 6.7, z-0.25, z+0.25, brick, 0.03);
    BX(1.38, 1.5, 6.45, 6.8, z-0.3, z+0.3, coping, 0.01);
    BX(1.38, 1.46, S, 0.9, z-0.27, z+0.27, brickD, 0.01);
  }
  for(let i=0;i<3;i++){
    const zc = SZ0 + SW*(i+0.5);
    const g0 = zc - SW/2 + 0.35, g1 = zc + SW/2 - 0.35;
    BX(1.0, 1.08, S, 0.7, g0, g1, brickD, 0.01);                   // bulkhead
    // storefront with a door at one end
    const dz = i % 2 ? g1 - 0.55 : g0 + 0.55;                      // door centre
    const wz0 = i % 2 ? g0 : dz + 0.55, wz1 = i % 2 ? dz - 0.55 : g1;
    storefront(wz0, wz1, 0.78, 3.05, 1.0, 2);
    BX(1.0, 1.08, S, 3.05, dz-0.55, dz+0.55, frame, 0.01);         // door frame
    BX(1.06, 1.1, S+0.05, 2.5, dz-0.45, dz+0.45, glass, 0.005);    // door glass
    BX(1.08, 1.13, 2.55, 3.0, dz-0.45, dz+0.45, glassL, 0.005);    // transom
    BX(1.1, 1.16, 1.0, 1.6, dz-0.3, dz-0.26, steelL, 0);           // pull handle
    // blank sign panel
    BX(1.2, 1.28, 4.1, 5.5, zc-1.25, zc+1.25, frame, 0.02);
    BX(1.28, 1.32, 4.2, 5.4, zc-1.15, zc+1.15, signW, 0.01);
    for(const s of [-0.7, 0.7]){ BX(1.15, 1.6, 5.62, 5.68, zc+s-0.03, zc+s+0.03, steel, 0); BX(1.5, 1.62, 5.5, 5.62, zc+s-0.1, zc+s+0.1, dark, 0.005); } // gooseneck lights
    // awning (team colour), sloping out from the sign band
    extrude([[1.2,3.38],[2.35,2.75],[2.35,2.45],[2.28,2.45],[2.28,2.7],[1.2,3.24]], SW-0.75, team, zc, undefined, 0.02);
    BX(1.2, 2.35, 2.72, 2.78, zc-(SW-0.75)/2+0.02, zc-(SW-0.75)/2+0.06, frame, 0); // side frames
    BX(1.2, 2.35, 2.72, 2.78, zc+(SW-0.75)/2-0.06, zc+(SW-0.75)/2-0.02, frame, 0);
  }

  // ======================= ROOF EQUIPMENT =======================
  function rtu(x, z, y0, w=2.6, d=1.4, rot=0){
    const g = group(x, y0, z); g.rotation.y = rot;
    Bb(w+0.2, 0.3, d+0.2, hvacD, 0, 0, 0, 0.02, g);                     // curb
    Bb(w, 1.15, d, hvac, 0, 0.3, 0, 0.04, g);                           // cabinet
    Bb(w+0.04, 0.06, d+0.04, hvacD, 0, 1.45, 0, 0.01, g);               // top lip
    // condenser fans
    for(const fx of [-w*0.25, w*0.25]){ Bb(0.78, 0.12, 0.78, hvacD, fx, 1.48, 0, 0.02, g); add(cyl(0.34,0.34,0.05,14), dark, fx, 1.62, 0, g); add(cyl(0.06,0.06,0.07,8), steel, fx, 1.64, 0, g); }
    // coil louvres on both long sides
    for(const s of [-1,1]) for(let i=0;i<4;i++) Bb(w*0.42, 0.05, 0.03, hvacD, -w*0.22, 0.48+i*0.2, s*(d/2+0.01), 0, g);
    // access panels with handles
    for(const s of [-1,1]) { Bb(0.5, 0.9, 0.03, hvacD, w*0.28, 0.42, s*(d/2+0.01), 0.005, g); Bb(0.05, 0.12, 0.03, steel, w*0.28+0.18, 0.85, s*(d/2+0.035), 0, g); }
    Bb(0.3, 0.4, 0.15, steelL, w/2+0.08, 0.5, d*0.25, 0.01, g);         // disconnect box
    add(cyl(0.03,0.03,0.6,6), dark, w/2+0.08, 0.3, d*0.25, g);           // conduit
    Bb(0.06, 0.06, 0.4, lineY, w/2+0.05, 0.4, -d*0.25, 0, g);           // gas cock
    return g;
  }
  rtu(-10.5, -6.5, 7.04); rtu(-5.8, -6.8, 7.04, 2.6, 1.4, 0); rtu(-10.6, 1.6, 7.04, 2.2, 1.3); rtu(-4.2, 2.2, 7.04, 3.0, 1.5);
  rtu(-7.5, 8.2, 5.53, 1.8, 1.1, Math.PI/2); rtu(-9.3, 11.8, 5.53, 1.8, 1.1, Math.PI/2); rtu(-4.6, 14.0, 5.53, 1.6, 1.0);
  // exhaust fans and vent pipes
  for(const [x,z,y] of [[-2.0,-8.6,7.04],[-12.6,-8.8,7.04],[-12.6,3.4,7.04],[-1.6,3.6,7.04],[-11.6,7.0,5.53],[-11.6,10.5,5.53],[-11.6,14.0,5.53]]){
    Bb(0.7, 0.3, 0.7, hvacD, x, y, z, 0.02); C(0.12, 0.12, 0.25, galv, x, y+0.3, z, 8); C(0.42, 0.3, 0.22, galv, x, y+0.55, z, 12); C(0.1, 0.42, 0.08, galv, x, y+0.77, z, 12);
  }
  for(const [x,z,y] of [[-8.0,-9.0,7.04],[-8.2,-1.0,7.04],[-12.3,-5.2,7.04],[-2.6,-0.6,7.04],[-6.2,6.2,5.53],[-6.2,9.8,5.53],[-6.2,13.4,5.53],[-3.0,-3.8,7.04]]){
    C(0.06, 0.06, 0.55, galv, x, y, z, 8); C(0.09, 0.09, 0.06, dark, x, y+0.55, z, 8);
  }
  // skylights over the sales floor
  for(const x of [-12, -8, -4]) for(const z of [-3.6, 0]){ Bb(1.3, 0.25, 1.3, hvacD, x, 7.04, z+ (x===-4?-0.6:0), 0.02); frustum([[-0.6,-0.6],[0.6,-0.6],[0.6,0.6],[-0.6,0.6]].map(([a,b])=>[a+x,b+z+(x===-4?-0.6:0)]), [[-0.3,-0.3],[0.3,-0.3],[0.3,0.3],[-0.3,0.3]].map(([a,b])=>[a+x,b+z+(x===-4?-0.6:0)]), 7.29, 7.6, glassL); }
  // roof hatch
  Bb(1.0, 0.35, 1.0, hvacD, -2.0, 7.04, -5.6, 0.02); Bb(1.06, 0.06, 1.06, steelL, -2.0, 7.39, -5.6, 0.01);
  // gas line on sleeper blocks to the units
  Cx(0.04, 9.4, lineY, -8.3, 7.3, -8.2, 8);
  for(let x=-12.6; x<=-4; x+=1.4){ Bb(0.2, 0.22, 0.3, dark, x, 7.04, -8.2, 0.01); }
  Cz(0.04, 9.4, lineY, -12.9, 7.3, -3.5, 8);
  for(let z=-8; z<=1; z+=1.5){ Bb(0.3, 0.22, 0.2, dark, -12.9, 7.04, z, 0.01); }
  // walkway pads to the units
  for(const [x,z] of [[-8.3,-6.6],[-8.3,1.8],[-6.2,-4.8]]) BX(x-0.5, x+0.5, 7.04, 7.07, z-0.5, z+0.5, hvacD, 0);

  // ======================= BACK WALL & SERVICE YARD =======================
  // loading dock (door centre z -4.5)
  const DZ = -4.5;
  BX(-14.08, -14.0, 1.2, 4.3, DZ-1.55, DZ+1.55, frame, 0.01);       // door frame
  BX(-14.1, -14.04, 1.25, 4.25, DZ-1.5, DZ+1.5, doorS, 0.01);       // roll-up door
  for(let y=1.45; y<4.2; y+=0.3) BX(-14.13, -14.09, y, y+0.04, DZ-1.48, DZ+1.48, galv, 0);
  BX(-14.35, -14.0, 1.0, 4.6, DZ-1.85, DZ-1.55, rubber, 0.03);      // dock seal pads
  BX(-14.35, -14.0, 1.0, 4.6, DZ+1.55, DZ+1.85, rubber, 0.03);
  BX(-14.35, -14.0, 4.3, 4.75, DZ-1.85, DZ+1.85, rubber, 0.03);
  for(const s of [-1,1]) BX(-14.3, -14.0, 0.75, 1.15, DZ+s*1.2-0.15, DZ+s*1.2+0.15, rubber, 0.03); // bumpers
  BX(-14.6, -14.0, 1.15, 1.22, DZ-1.0, DZ+1.0, steel, 0.01);        // leveler lip
  BX(-14.25, -14.0, G, 1.2, DZ-1.55, DZ+1.55, concrete, 0.02);      // dock face
  // dock canopy + light
  BX(-15.2, -14.0, 5.0, 5.12, DZ-2.2, DZ+2.2, galv, 0.01);
  for(const s of [-1,1]) { const m = add(box(0.06, 1.45, 0.06, 0), steel, -14.6, 4.48, DZ+s*2.05); m.rotation.z = -0.7; }
  BX(-14.2, -14.0, 3.6, 3.7, DZ+2.05, DZ+2.15, steel, 0); BX(-14.8, -14.2, 3.6, 3.66, DZ+2.08, DZ+2.12, steel, 0); BX(-14.95, -14.7, 3.45, 3.62, DZ+2.0, DZ+2.2, dark, 0.01);
  // man doors with stoops, steps and rail
  function backDoor(z, withSteps){
    BX(-14.06, -14.0, G, 2.4, z-0.55, z+0.55, frame, 0.01);
    BX(-14.1, -14.05, G+0.05, 2.32, z-0.47, z+0.47, doorS, 0.01);
    BX(-14.14, -14.09, 1.0, 1.1, z+0.25, z+0.38, steel, 0);
    BX(-14.4, -14.0, 2.5, 2.62, z-0.25, z+0.25, dark, 0.01); BX(-14.42, -14.36, 2.42, 2.5, z-0.15, z+0.15, lamp, 0); // wall pack
    BX(-15.3, -14.0, G, 0.3, z-0.8, z+0.8, concrete, 0.02);
    if(withSteps){ }
  }
  backDoor(-0.4); backDoor(2.6);
  // shops' back doors
  for(let i=0;i<3;i++) backDoor(SZ0 + SW*(i+0.5));
  // downspouts with collector heads
  function downspout(x, z, ytop, face){ // face: 'x' (on back wall) or 'z' (on side wall)
    const off = 0.1;
    if(face==='x'){ BX(x-off-0.1, x-off+0.1, ytop-0.5, ytop, z-0.15, z+0.15, coping, 0.01); BX(x-off-0.06, x-off+0.06, G+0.2, ytop-0.5, z-0.06, z+0.06, coping, 0); BX(x-off-0.25, x-off+0.06, G, G+0.2, z-0.08, z+0.08, coping, 0); BX(x-off-0.65, x-off-0.25, G, G+0.04, z-0.2, z+0.2, concrete, 0); }
    else { BX(x-0.15, x+0.15, ytop-0.5, ytop, z-off-0.1, z-off+0.1, coping, 0.01); BX(x-0.06, x+0.06, S+0.2, ytop-0.5, z-off-0.06, z-off+0.06, coping, 0); BX(x-0.08, x+0.08, S, S+0.2, z-off-0.25, z-off+0.06, coping, 0); }
  }
  for(const z of [-6.6, 0.6, 3.7]) downspout(-14.0, z, 6.95, 'x');
  for(const z of [SZ0+SW, SZ0+2*SW, 15.3]) downspout(-14.0, z, 5.45, 'x');
  for(const x of [-12.0, -5.0]) downspout(x, -10.0, 6.95, 'z');
  // team band on the shops' back wall
  for(let i=0;i<3;i++){ const zc = SZ0 + SW*(i+0.5); BX(-14.06, -13.97, 3.6, 3.95, zc-1.4, zc+1.4, team, 0.01); }
  // wall packs on the supermarket side wall
  for(const x of [-8.5, -1.6]) { BX(x-0.2, x+0.2, 4.0, 4.25, -10.25, -10.0, dark, 0.01); BX(x-0.12, x+0.12, 3.95, 4.0, -10.22, -10.06, lamp, 0); }
  // electric meter bank + conduit on the shops' back wall
  BX(-14.22, -14.0, 1.0, 2.4, 14.55, 15.08, steelL, 0.02);
  for(const z of [14.7, 14.93]) { const m = add(cyl(0.11,0.11,0.12,10), glassL, -14.27, 1.9, z); m.rotation.z = Math.PI/2; }
  BX(-14.14, -14.04, 2.4, 5.4, 14.77, 14.86, dark, 0);
  // gas meter
  BX(-14.3, -14.0, G, 0.25, 7.75, 8.25, concrete, 0.01); C(0.05, 0.05, 0.9, lineY, -14.1, 0.25, 7.85, 8); BX(-14.35, -14.05, 0.75, 1.1, 7.85, 8.15, galv, 0.02);
  // roof access ladder on the shops' back wall (ground to parapet)
  { const lz = 11.4;
    for(const s of [-0.22, 0.22]) BX(-14.32, -14.26, G, 6.5, lz+s-0.03, lz+s+0.03, galv, 0);
    for(let y=0.5; y<6.3; y+=0.32) BX(-14.32, -14.26, y, y+0.035, lz-0.22, lz+0.22, galv, 0);
    for(const y of [1.2, 3.2, 5.0]) BX(-14.3, -14.0, y, y+0.05, lz-0.25, lz+0.25, steel, 0);
    for(const s of [-0.22, 0.22]) BX(-14.32, -13.8, 6.45, 6.5, lz+s-0.03, lz+s+0.03, galv, 0);
  }
  // trash compactor against the supermarket back wall
  BX(-17.6, -14.0, G, 1.6, -9.4, -7.6, greenBox, 0.05);
  BX(-15.0, -14.0, 1.6, 2.4, -9.2, -7.8, greenBox, 0.04);
  BX(-17.7, -17.55, 0.3, 1.4, -9.2, -7.8, steel, 0.02);
  BX(-16.5, -15.2, 1.6, 1.7, -9.3, -7.7, steel, 0.01);
  BX(-15.4, -15.0, 0.6, 1.4, -7.6, -7.4, steelL, 0.01);
  // pallets stacked near the dock
  for(let k=0;k<4;k++){ const y = G + k*0.15; BX(-17.0, -15.9, y, y+0.03, 0.4, 1.6, woodM, 0); for(const xx of [-16.9, -16.45, -16.0]) BX(xx-0.05, xx+0.05, y+0.03, y+0.12, 0.4, 1.6, woodM, 0); BX(-17.0, -15.9, y+0.12, y+0.15, 0.4, 1.6, woodM, 0); }
  // dumpster enclosure (masonry, steel gates) behind the shops
  { const x0 = -21.4, x1 = -17.2, z0 = 5.8, z1 = 10.0;   // gates on the z0 side face the yard
    BX(x0, x0+0.25, G, 1.9, z0, z1, blockB, 0.02); BX(x1-0.25, x1, G, 1.9, z0, z1, blockB, 0.02); BX(x0+0.25, x1-0.25, G, 1.9, z1-0.25, z1, blockB, 0.02);
    BX(x0-0.05, x0+0.3, 1.9, 1.98, z0-0.05, z1+0.05, coping, 0.01); BX(x1-0.3, x1+0.05, 1.9, 1.98, z0-0.05, z1+0.05, coping, 0.01); BX(x0+0.3, x1-0.3, 1.9, 1.98, z1-0.3, z1+0.05, coping, 0.01);
    BX(x0+0.25, x1-0.25, G, G+0.06, z0, z1-0.25, apron, 0);
    const xm = (x0+x1)/2;
    for(const [xx,s] of [[x0+0.25,1],[x1-0.25,-1]]){
      BX(xx-0.05, xx+0.05, G, 1.85, z0-0.06, z0+0.04, steel, 0);                             // hinge post
      BX(Math.min(xx, xm-s*0.03), Math.max(xx, xm-s*0.03), G+0.12, 1.78, z0-0.04, z0+0.02, galv, 0.01); // gate leaf
      for(const y of [0.4, 1.0, 1.6]) BX(Math.min(xx, xm-s*0.03), Math.max(xx, xm-s*0.03), y, y+0.05, z0-0.07, z0-0.03, steel, 0);
    }
    BX(xm-0.03, xm+0.03, G, 0.9, z0-0.1, z0-0.04, steel, 0);                                  // drop rod
    for(const xx of [x0+1.2, x1-1.2]){
      BX(xx-0.85, xx+0.85, G+0.18, 1.35, z1-2.3, z1-0.32, dumpsterM, 0.05);
      frustum([[xx-0.88,z1-2.35],[xx+0.88,z1-2.35],[xx+0.88,z1-0.28],[xx-0.88,z1-0.28]],[[xx-0.85,z1-2.15],[xx+0.85,z1-2.15],[xx+0.85,z1-0.32],[xx-0.85,z1-0.32]], 1.35, 1.5, rubber);
      for(const s of [-0.6, 0.6]) C(0.08, 0.08, 0.12, rubber, xx+s, G, z1-1.3, 8);
      for(const s of [-0.55, 0.55]) BX(xx+s-0.12, xx+s+0.12, 0.6, 0.8, z1-2.4, z1-2.3, steel, 0);   // fork pockets
    }
  }
  // pad-mounted transformer
  BX(-20.6, -18.6, G, G+0.12, 12.0, 14.0, concrete, 0.02); BX(-20.3, -18.9, G+0.12, 1.4, 12.3, 13.7, greenBox, 0.04); BX(-18.92, -18.86, 0.5, 1.2, 12.6, 13.4, greenBox, 0.01);
  // bollards protecting the meter bank and gas meter
  for(const [x,z] of [[-14.9,14.35],[-14.9,15.3],[-14.7,7.55],[-14.7,8.45]]){ C(0.1, 0.1, 1.0, yellowP, x, G, z, 10); C(0.1, 0.06, 0.08, yellowP, x, G+1.0, z, 10); }

  // chain-link fence along the back lot line
  { const fx = -21.85;
    for(let z=-9.8; z<=15.9; z+=2.57){ C(0.04, 0.04, 1.85, galv, fx, G, z, 8); C(0.06, 0.05, 0.06, galv, fx, G+1.85, z, 8); }
    Cz(0.025, 25.7, galv, fx, G+1.8, 3.05, 6); Cz(0.02, 25.7, galv, fx, G+0.12, 3.05, 6);
    // chain-link fabric as a diamond lattice of wires
    const fz0 = -9.8, fz1 = 15.9, fy0 = G+0.1, fy1 = G+1.8, fh = fy1-fy0;
    for(const dir of [1,-1]) for(let c = fz0 - fh; c < fz1; c += 0.42){
      // wire: z = c + (y-fy0)*dir  (dir=1) or z = c + (fy1-y)  (dir=-1), clipped to [fz0,fz1]
      let ya = fy0, yb = fy1, za = dir>0 ? c : c+fh, zb = dir>0 ? c+fh : c;
      const clip = (zl) => { if(za < zl){ ya += (zl-za)*(yb-ya)/(zb-za); za = zl; } if(zb < zl){ yb += (zl-zb)*(ya-yb)/(za-zb); zb = zl; } };
      const clip2 = (zh) => { if(za > zh){ ya += (zh-za)*(yb-ya)/(zb-za); za = zh; } if(zb > zh){ yb += (zh-zb)*(ya-yb)/(za-zb); zb = zh; } };
      clip(fz0); clip2(fz1);
      const L = Math.hypot(zb-za, yb-ya); if(L < 0.25) continue;
      const m = add(box(0.012, L, 0.012, 0), galv, fx, (ya+yb)/2, (za+zb)/2); m.rotation.x = Math.atan2(zb-za, yb-ya);
    }
  }

  // ======================= PARKING LOT =======================
  const ROWA = {x0:5.1, x1:10, z0:-9.0, w:2.6, n:9};
  const ROWB = {x0:15.8, x1:20.8, z0:-8.4, w:2.8, n:8};
  // stall lines + wheel stops
  for(const R of [ROWA, ROWB]){
    for(let k=0;k<=R.n;k++){ const z = R.z0 + k*R.w; BX(R.x0+0.2, R.x1, G, G+LT, z-0.05, z+0.05, lineW, 0); }
    BX(R.x1-0.1, R.x1, G, G+LT, R.z0, R.z0+R.n*R.w, lineW, 0);     // stall-end line
    for(let k=0;k<R.n;k++){ if(R===ROWA && k===2) continue; if(R===ROWB && k===2) continue;
      const z = R.z0 + (k+0.5)*R.w, x = R===ROWA ? 5.75 : 20.15;
      BX(x-0.08, x+0.08, G, G+0.12, z-0.8, z+0.8, kerbC, 0.02); }
  }
  // the outer line of row B runs along the verge kerb, so close row A's aisle end too
  // accessible stalls (row A k=1,3) outlined in blue + hatched access aisle (k=2)
  for(const k of [1,3]){ const z = ROWA.z0 + (k+0.5)*ROWA.w; BX(6.3, 7.7, G, G+LT, z-0.55, z+0.55, lineB, 0); BX(6.5, 7.5, G+LT, G+2*LT, z-0.35, z+0.35, lineW, 0); }
  { const z0 = ROWA.z0 + 2*ROWA.w, z1 = z0 + ROWA.w;
    for(let i=0;i<6;i++){ const x = 5.6 + i*0.75; const m = add(box(0.12, LT, 2.1, 0), lineW, x, G+LT/2, (z0+z1)/2); m.rotation.y = 0.6; }
  }
  // crosswalk from the entrance across the drive aisle
  for(let x=10.3; x<15.6; x+=0.7) BX(x, x+0.4, G, G+LT, TZC-1.3, TZC+1.3, lineW, 0);
  // stop bar + arrows in the aisle
  function arrow(x, z, dir){ const s = dir; BX(x-0.1, x+0.1, G, G+LT, Math.min(z-s*0.9, z+s*0.3), Math.max(z-s*0.9, z+s*0.3), lineW, 0);
    const pts = [[x-0.42, z+s*0.3],[x, z+s*1.0],[x+0.42, z+s*0.3]]; plate(s>0 ? pts.reverse() : pts, G, G+LT, lineW, undefined, 0); }
  arrow(12.9, 8.5, 1); arrow(12.9, -7.2, 1); arrow(12.9, 12.5, 1);
  BX(10.2, 15.6, G, G+LT, -9.6, -9.4, lineW, 0);
  // lane line through the side drive
  for(let x=-12; x<14; x+=2.2) BX(x, x+1.1, G, G+LT, -13.05, -12.95, lineY, 0);

  // landscaped islands with kerbs, trees and shrubs
  function tree(x, z, y0, h=4.2, s=1){
    C(0.12*s, 0.16*s, h*0.55, trunkM, x, y0, z, 7);
    const y = y0 + h*0.55;
    ico(1.15*s, leafs[0], x, y+0.6*s, z, 1);
    ico(0.85*s, leafs[1], x+0.5*s, y+1.2*s, z+0.3*s, 1);
    ico(0.8*s, leafs[2], x-0.45*s, y+1.0*s, z-0.35*s, 1);
    ico(0.7*s, leafs[1], x+0.1*s, y+1.75*s, z-0.1*s, 1);
    for(const a of [0.4, 2.5, 4.4]) { const m = add(box(0.07*s, 0.9*s, 0.07*s, 0), trunkM, x+Math.cos(a)*0.28*s, y+0.15, z+Math.sin(a)*0.28*s); m.rotation.set(Math.sin(a)*0.6, 0, -Math.cos(a)*0.6); }
  }
  function island(x0, x1, z0, z1){
    BX(x0, x1, G, G+0.17, z0, z0+0.15, kerbC, 0.02); BX(x0, x1, G, G+0.17, z1-0.15, z1, kerbC, 0.02);
    BX(x0, x0+0.15, G, G+0.17, z0+0.15, z1-0.15, kerbC, 0.02); BX(x1-0.15, x1, G, G+0.17, z0+0.15, z1-0.15, kerbC, 0.02);
    BX(x0+0.15, x1-0.15, G, G+0.14, z0+0.15, z1-0.15, mulch, 0.01);
    return G+0.14;
  }
  function shrubs(x0, x1, z, y0, n){ for(let i=0;i<n;i++){ const x = x0 + (x1-x0)*(i+0.5)/n; const m = add(new THREE.DodecahedronGeometry(0.38, 0), i%2?shrubM:shrubM2, x, y0+0.26, z + (i%2?0.12:-0.12)); m.scale.y = 0.75; } }
  const ISL = [];
  { const t = island(5.1, 10, -10.8, ROWA.z0); ISL.push([7.5,(-10.8+ROWA.z0)/2,t]); shrubs(5.6, 9.6, (-10.8+ROWA.z0)/2+0.45, t, 4); }
  { const z1 = ROWA.z0 + ROWA.n*ROWA.w; const t = island(5.1, 10, z1, 15.8); ISL.push([7.5,(z1+15.8)/2,t]); shrubs(5.6, 9.6, (z1+15.8)/2+0.4, t, 4); }
  { const t = island(15.8, 20.8, -10.0, ROWB.z0); ISL.push([18.3,(-10+ROWB.z0)/2,t]); shrubs(16.3, 20.3, (-10+ROWB.z0)/2+0.4, t, 4); }
  { const z1 = ROWB.z0 + ROWB.n*ROWB.w; const t = island(15.8, 20.8, z1, 15.8); ISL.push([18.3,(z1+15.8)/2,t]); shrubs(16.3, 20.3, (z1+15.8)/2+0.4, t, 4); }
  for(const [x,z,t] of ISL) tree(x - 1.2, z - 0.2, t, 4.0, 0.9);
  // street verge (grass) with kerb, trees
  BX(20.8, 22, G, G+0.13, -10, 16, grass, 0.02);
  BX(20.8, 20.95, G, G+0.17, -10, 16, kerbC, 0.02);
  BX(20.8, 22, G, G+0.17, -10.15, -10, kerbC, 0.02);
  for(const z of [-1.0, 6.0, 12.4]) tree(21.15, z, G+0.13, 4.4, 0.66);
  // side-drive verge along the lot's left edge (z = -16)
  BX(-22, 22, G, G+0.13, -16, -15.4, grass, 0.02); BX(-22, 22, G, G+0.17, -15.45, -15.3, kerbC, 0.02);
  // planters on the front walk
  for(const z of [-9.9, 5.4]){ BX(4.0, 4.8, S, S+0.55, z-0.4, z+0.4, blockB, 0.03); BX(4.08, 4.72, S+0.5, S+0.56, z-0.32, z+0.32, mulch, 0); const m = add(new THREE.DodecahedronGeometry(0.42,0), shrubM, 4.4, S+0.85, z); m.scale.y = 0.8; }

  // ---------- parking-lot light poles ----------
  function lightPole(x, z, y0, heads){
    C(0.28, 0.32, 0.8, concrete, x, y0, z, 10);
    C(0.085, 0.1, 7.4, steel, x, y0+0.8, z, 8);
    C(0.12, 0.12, 0.12, steel, x, y0+0.8, z, 8);
    for(const a of heads){
      const dx = Math.cos(a), dz = Math.sin(a);
      const arm = add(box(1.1, 0.08, 0.08, 0), steel, x+dx*0.55, y0+8.05, z+dz*0.55); arm.rotation.y = -a;
      const hd = add(box(0.75, 0.16, 0.45, 0.02), dark, x+dx*1.3, y0+8.05, z+dz*1.3); hd.rotation.y = -a;
      const ln = add(box(0.6, 0.03, 0.34, 0), lamp, x+dx*1.3, y0+7.955, z+dz*1.3); ln.rotation.y = -a;
    }
  }
  for(const [x,z,t] of ISL) lightPole(x + 1.4, z, t, [0, Math.PI]);
  lightPole(13.0, -15.62, G+0.13, [Math.PI/2]);

  // ---------- pylon sign at the street (blank panels, team bands) ----------
  { const px = 21.4, pz = -7.6, y0 = G+0.13;
    BX(px-0.55, px+0.55, y0, y0+1.1, pz-1.6, pz+1.6, brick, 0.04);
    BX(px-0.6, px+0.6, y0+1.1, y0+1.22, pz-1.65, pz+1.65, coping, 0.02);
    for(const s of [-1,1]) BX(px-0.3, px+0.3, y0+1.22, y0+7.6, pz+s*1.3-0.18, pz+s*1.3+0.18, eifs, 0.03);
    // stacked blank panels, both faces
    const panels = [[y0+5.1, y0+7.0], [y0+3.85, y0+4.85], [y0+2.6, y0+3.6], [y0+1.5, y0+2.4]];
    for(const [a,b] of panels){ BX(px-0.22, px+0.22, a, b, pz-1.12, pz+1.12, frame, 0.02); for(const s of [-1,1]) BX(px+s*0.22-0.02, px+s*0.22+0.02, a+0.08, b-0.08, pz-1.04, pz+1.04, signW, 0.005); }
    BX(px-0.4, px+0.4, y0+7.6, y0+7.95, pz-1.7, pz+1.7, eifs, 0.03);
    BX(px-0.46, px+0.46, y0+7.95, y0+8.1, pz-1.78, pz+1.78, trim, 0.02);
    for(const s of [-1,1]) BX(px+s*0.4-0.02, px+s*0.4+0.02, y0+7.65, y0+7.9, pz-1.6, pz+1.6, team, 0.005);   // team band on both faces
    for(const s of [-1,1]) BX(px-0.3, px+0.3, y0+7.65, y0+7.9, pz+s*1.7-0.02, pz+s*1.7+0.02, team, 0.005); // and both ends
    for(const s of [-1,1]) BX(px+s*0.32-0.02, px+s*0.32+0.02, y0+1.25, y0+1.45, pz-1.0, pz+1.0, team, 0.005);
    // ground flood lights
  }

  // ======================= VEHICLES =======================
  function car(x, z, dir, color, type){
    const g = group(x, G, z); g.rotation.y = dir > 0 ? 0 : Math.PI;
    const body = paint(color);
    const L = type==='pickup' ? 5.4 : type==='suv' ? 4.8 : 4.6, W = type==='sedan' ? 1.8 : 1.92;
    const bh = type==='sedan' ? 0.55 : 0.68, by = type==='sedan' ? 0.33 : 0.42, wr = type==='sedan' ? 0.33 : 0.38;
    // wheels + hubs
    for(const wx of [L/2-0.85, -L/2+0.9]) for(const s of [-1,1]){
      const w = add(cyl(wr, wr, 0.24, 12), rubber, wx, wr, s*(W/2-0.12), g); w.rotation.x = Math.PI/2;
      const h = add(cyl(wr*0.55, wr*0.55, 0.03, 10), steelL, wx, wr, s*(W/2+0.005), g); h.rotation.x = Math.PI/2;
    }
    Bb(L, bh, W, body, 0, by, 0, 0.12, g);
    let cab;
    if(type==='pickup'){
      cab = frustum([[-0.2,-W/2+0.04],[1.25,-W/2+0.04],[1.25,W/2-0.04],[-0.2,W/2-0.04]], [[-0.15,-W/2+0.16],[0.55,-W/2+0.16],[0.55,W/2-0.16],[-0.15,W/2-0.16]], by+bh, by+bh+0.6, glass, g);
      Bb(0.72, 0.06, W-0.34, body, 0.2, by+bh+0.57, 0, 0.02, g);
      // bed walls
      Bb(2.2, 0.45, 0.08, body, -1.55, by+bh, W/2-0.04, 0.02, g); Bb(2.2, 0.45, 0.08, body, -1.55, by+bh, -W/2+0.04, 0.02, g); Bb(0.08, 0.45, W, body, -L/2+0.04, by+bh, 0, 0.02, g);
      Bb(2.1, 0.02, W-0.16, dark, -1.55, by+bh, 0, 0, g);
    } else {
      const rear = type==='suv' ? -L/2+0.25 : -L/2+1.0, rt = type==='suv' ? -L/2+0.35 : -L/2+1.35, ch = type==='suv' ? 0.62 : 0.52;
      cab = frustum([[rear,-W/2+0.04],[0.85,-W/2+0.04],[0.85,W/2-0.04],[rear,W/2-0.04]], [[rt,-W/2+0.17],[0.15,-W/2+0.17],[0.15,W/2-0.17],[rt,W/2-0.17]], by+bh, by+bh+ch, glass, g);
      Bb(0.15-rt-0.04, 0.06, W-0.36, body, (0.15+rt)/2, by+bh+ch-0.03, 0, 0.02, g);
      if(type==='suv') for(const s of [-1,1]) Bb(0.15-rt-0.3, 0.04, 0.05, steel, (0.15+rt)/2, by+bh+ch+0.03, s*(W/2-0.3), 0, g); // roof rails
    }
    // pillars on the glasshouse
    { const chh = type==='pickup' ? 0.6 : type==='suv' ? 0.62 : 0.52, ins = type==='pickup' ? 0.12 : 0.13;
      for(const s of [-1,1]) { const m = add(box(0.1, chh*0.9, 0.04, 0), body, type==='pickup' ? 0.2 : -0.35, by+bh+chh*0.47, s*(W/2-0.04-ins*0.47), g); m.rotation.x = -s*Math.atan2(ins, chh); } }
    // lights, grille, bumpers, mirrors, handles, plate
    for(const s of [-1,1]){ Bb(0.04, 0.12, 0.32, lamp, L/2, by+bh-0.22, s*(W/2-0.3), 0, g); Bb(0.04, 0.12, 0.28, red, -L/2, by+bh-0.2, s*(W/2-0.25), 0, g);
      Bb(0.14, 0.1, 0.18, body, 0.75, by+bh+0.06, s*(W/2+0.06), 0.02, g); Bb(0.18, 0.03, 0.02, dark, 0.2, by+bh-0.12, s*(W/2+0.01), 0, g); Bb(0.18, 0.03, 0.02, dark, -0.75, by+bh-0.12, s*(W/2+0.01), 0, g); }
    Bb(0.04, 0.16, W*0.45, dark, L/2+0.005, by+bh-0.28, 0, 0, g);
    Bb(0.12, 0.16, W-0.05, dark, L/2-0.02, by-0.02, 0, 0.03, g); Bb(0.12, 0.16, W-0.05, dark, -L/2+0.02, by-0.02, 0, 0.03, g);
    Bb(0.02, 0.15, 0.32, signW, -L/2-0.045, by+0.18, 0, 0, g);
    // wheel-arch trims, rocker strips, cowl, exhaust, antenna
    for(const wx of [L/2-0.85, -L/2+0.9]) for(const s of [-1,1]) Bb(2*wr+0.25, 0.07, 0.03, dark, wx, 2*wr+0.01, s*(W/2+0.005), 0, g);
    for(const s of [-1,1]) Bb(L-2*(0.9+wr+0.15), 0.07, 0.03, dark, 0.0, by+0.02, s*(W/2+0.005), 0, g);
    Bb(0.08, 0.03, W-0.4, dark, type==='pickup' ? 1.25 : 0.85, by+bh, 0, 0, g);
    { const e = add(cyl(0.035,0.035,0.25,6), steel, -L/2-0.05, by+0.02, W/2-0.4, g); e.rotation.z = Math.PI/2; }
    add(cyl(0.008,0.012,0.45,5), dark, type==='pickup' ? 1.0 : 0.6, by+bh+0.22, -W/2+0.12, g);
    for(const s of [-1,1]) for(const dx of (type==='pickup' ? [0.55, -0.2] : [0.3, -0.75])) Bb(0.02, bh-0.12, 0.02, dark, dx, by+0.06, s*(W/2+0.005), 0, g); // door seams
    Bb(0.02, 0.13, 0.3, signW, L/2+0.05, by+0.02, 0, 0, g);   // front plate
    return g;
  }
  const carCols = [0xb8bcc0, 0x26292d, 0x7d1f1f, 0xe8e8e4, 0x2c4a6e, 0x5b6168, 0x8a8f86, 0x1f3b2e, 0xc9c2b2, 0x3d3f44, 0x9a9da0, 0x4a2a20, 0xd6d3c9];
  const typeOf = ['sedan','suv','sedan','pickup','suv','sedan','suv','sedan','pickup','suv','sedan','suv','sedan'];
  let ci = 0;
  for(const k of [0,1,4,5,7,8]){ const z = ROWA.z0 + (k+0.5)*ROWA.w; const t = typeOf[ci]; car(t==='pickup' ? 7.9 : 7.65, z, -1, carCols[ci], t); ci++; }
  for(const k of [0,1,3,4,6,7]){ const z = ROWB.z0 + (k+0.5)*ROWB.w; const t = typeOf[ci]; car(t==='pickup' ? 18.0 : 18.2, z, 1, carCols[ci], t); ci++; }
  // a car driving down the aisle
  car(12.0, 3.0, -1, 0x6a2d2d, 'sedan').rotation.y = Math.PI/2 + Math.PI;

  // ---------- box truck at the dock (rear at the dock bumpers, cab toward the back fence) ----------
  { const g = group(-17.95, G, DZ); // local +X = rear of truck (toward building)
    const bodyW = paint(0xe9e8e2), cabC = paint(0xd9d7ce);
    // wheels (front single, rear dual)
    for(const [wx, dual] of [[-2.55,false],[1.75,true]]) for(const s of [-1,1]){
      const zz = s*(dual ? 0.92 : 0.98);
      const w = add(cyl(0.48,0.48, dual?0.55:0.3, 14), rubber, wx, 0.48, zz, g); w.rotation.x = Math.PI/2;
      const h = add(cyl(0.24,0.24,0.04,10), steelL, wx, 0.48, s*(dual?1.2:1.14), g); h.rotation.x = Math.PI/2;
    }
    Bb(6.6, 0.25, 0.2, dark, -0.2, 0.7, 0.45, 0, g); Bb(6.6, 0.25, 0.2, dark, -0.2, 0.7, -0.45, 0, g);   // frame rails
    for(const x of [-2.55, 1.75]) Bb(0.18, 0.18, 1.9, steel, x, 0.4, 0, 0, g);                         // axles
    // cab
    extrude([[-3.5,0.75],[-1.35,0.75],[-1.35,2.85],[-2.35,2.85],[-2.75,1.85],[-3.5,1.72]], 2.3, cabC, 0, g, 0);
    for(const s of [-1,1]){ Bb(0.85, 0.7, 0.04, glass, -1.95, 1.95, s*1.155, 0.01, g); Bb(0.06, 0.06, 0.55, dark, -2.45, 2.25, s*1.3, 0, g); Bb(0.06, 0.5, 0.2, dark, -2.45, 1.95, s*1.55, 0.01, g);
      Bb(0.04, 0.1, 0.02, dark, -1.7, 1.5, s*1.16, 0, g); Bb(0.4, 0.06, 0.25, steel, -1.75, 0.68, s*1.0, 0, g);
      Bb(0.04, 0.16, 0.28, lamp, -3.52, 1.35, s*0.8, 0, g); Bb(0.5, 0.5, 0.25, frame, -2.55, 0.48, s*0.98, 0, g); } // fender liners
    // windshield (follows the slope)
    { const m = add(box(0.04, 0.98, 2.0, 0), glass, -2.565, 2.36, 0, g); m.rotation.z = -Math.atan2(0.4, 1.0); const f = add(box(0.03, 1.08, 2.2, 0), dark, -2.555, 2.355, 0, g); f.rotation.z = -Math.atan2(0.4, 1.0); }
    for(const s of [-1,1]) Bb(0.05, 0.03, 0.6, dark, -2.72, 1.9, s*0.4, 0, g);   // wipers
    Bb(0.06, 0.55, 1.2, dark, -3.52, 0.95, 0, 0, g);                                // grille
    Bb(0.22, 0.25, 2.3, steel, -3.55, 0.55, 0, 0.03, g);                            // bumper
    Bb(0.6, 0.35, 0.4, steelL, -0.9, 0.55, 0.75, 0.05, g);                          // fuel tank
    Bb(0.3, 1.6, 0.18, dark, -1.15, 1.2, -0.9, 0.02, g); C(0.06, 0.06, 1.6, steel, -1.15, 2.3, -1.05, 8, g); // exhaust stack
    // box body
    Bb(4.9, 2.6, 2.45, bodyW, 1.15, 1.15, 0, 0.06, g);
    for(const x of [-1.25, 3.55]) for(const s of [-1,1]) Bb(0.08, 2.6, 0.06, galv, x, 1.15, s*1.23, 0, g);      // corner posts
    for(const s of [-1,1]) { Bb(4.9, 0.08, 0.06, galv, 1.15, 3.7, s*1.23, 0, g); Bb(4.9, 0.12, 0.06, galv, 1.15, 1.15, s*1.23, 0, g);
      for(let x=-0.6; x<3.4; x+=0.8) Bb(0.05, 2.4, 0.03, galv, x, 1.25, s*1.235, 0, g);                          // side posts
      Bb(3.6, 0.45, 0.03, team, 1.3, 2.9, s*1.245, 0.005, g);                                                   // team band
      Bb(4.0, 0.35, 0.04, dark, 1.0, 0.75, s*1.15, 0, g);                                                       // side guard
      for(const x of [-0.6, 1.0, 2.6]) Bb(0.08, 0.06, 0.03, lineY, x, 3.55, s*1.24, 0, g); }                   // marker lights
    Bb(0.04, 2.3, 2.2, galv, 3.6, 1.3, 0, 0.01, g);                                 // roll-up rear door
    for(let y=1.55; y<3.5; y+=0.32) Bb(0.03, 0.03, 2.15, steel, 3.63, y, 0, 0, g);
    Bb(0.06, 0.12, 0.3, steel, 3.64, 1.45, 0, 0, g);                               // door handle
    for(const s of [-1,1]) Bb(0.05, 0.25, 0.12, red, 3.62, 1.1, s*1.05, 0, g);
    Bb(0.15, 0.12, 2.2, steel, 3.45, 0.45, 0, 0, g); for(const s of [-1,1]) Bb(0.1, 0.4, 0.1, steel, 3.45, 0.55, s*0.9, 0, g); // ICC bar
    Bb(0.06, 0.18, 2.3, frame, -1.28, 3.75, 0, 0, g);                               // cab-over fairing lip
    frustum([[-2.3,-1.1],[-1.35,-1.1],[-1.35,1.1],[-2.3,1.1]], [[-1.6,-1.12],[-1.35,-1.12],[-1.35,1.12],[-1.6,1.12]], 2.85, 3.65, cabC, g);
  }

  // ======================= SIDEWALK PROPS =======================
  // bollards in front of the vestibule
  for(const z of [TZ0+0.3, TZC-2.0, TZC, TZC+2.0, TZ1-0.3]){ C(0.12, 0.12, 0.95, yellowP, 4.55, S, z, 10); C(0.12, 0.06, 0.08, yellowP, 4.55, S+0.95, z, 10); }
  // benches
  function bench(x, z){ BX(x-0.22, x+0.22, S+0.42, S+0.47, z-0.8, z+0.8, woodM, 0.01); BX(x-0.26, x-0.21, S+0.5, S+0.85, z-0.8, z+0.8, woodM, 0.01);
    for(const s of [-0.65, 0.65]) { BX(x-0.2, x+0.2, S, S+0.42, z+s-0.03, z+s+0.03, steel, 0); BX(x-0.26, x-0.21, S+0.42, S+0.85, z+s-0.03, z+s+0.03, steel, 0); } }
  bench(2.6, 0.0); bench(2.6, 9.0);
  // trash and recycling receptacles
  for(const [z,m] of [[-6.6, frame],[2.0, frame],[6.9, lineB],[12.4, frame]]){ C(0.3, 0.28, 0.95, m, 4.3, S, z, 12); C(0.33, 0.33, 0.06, m, 4.3, S+0.95, z, 12); C(0.15, 0.15, 0.05, dark, 4.3, S+1.0, z, 10); }
  // ice merchandiser and propane exchange cage against the glass
  BX(1.12, 2.0, S, S+1.9, -9.5, -8.0, signW, 0.04); BX(1.98, 2.03, S+1.0, S+1.75, -9.4, -8.1, lineB, 0.005); BX(1.98, 2.03, S+0.2, S+0.9, -9.4, -8.85, frame, 0.005); BX(1.98, 2.03, S+0.2, S+0.9, -8.75, -8.1, frame, 0.005);
  { const x0 = 1.12, x1 = 1.95, z0 = -7.9, z1 = -6.3;
    BX(x0, x1, S, S+0.08, z0, z1, steel, 0.01); BX(x0, x1, S+1.6, S+1.68, z0, z1, steel, 0.01);
    for(const [xx,zz] of [[x1,z0],[x1,z1],[x0,z0],[x0,z1]]) BX(xx-0.03, xx+0.03, S, S+1.68, zz-0.03, zz+0.03, steel, 0);
    for(let z=z0+0.15; z<z1; z+=0.15) BX(x1-0.015, x1+0.015, S+0.08, S+1.6, z-0.01, z+0.01, steelL, 0);
    BX(x0+0.05, x1-0.05, S+0.82, S+0.86, z0+0.03, z1-0.03, steelL, 0);
    for(let i=0;i<3;i++) for(const y of [S+0.08, S+0.86]){ C(0.15, 0.15, 0.45, signW, 1.55, y, z0+0.3+i*0.5, 10); C(0.06, 0.06, 0.08, steelL, 1.55, y+0.45, z0+0.3+i*0.5, 6); }
    BX(x1, x1+0.03, S+1.2, S+1.5, z0+0.4, z1-0.4, team, 0.005);
  }
  // newspaper/coin-op boxes and a vending kiosk by the shops
  for(const [z,c] of [[TZ1+1.2, 0x2c4a6e],[TZ1+1.75, 0xa8322a]]){ const m = paint(c); BX(1.4, 1.9, S+0.35, S+1.2, z-0.22, z+0.22, m, 0.02); BX(1.55, 1.75, S, S+0.35, z-0.04, z+0.04, steel, 0); BX(1.88, 1.92, S+0.7, S+1.1, z-0.17, z+0.17, glassL, 0); }
  BX(1.15, 1.85, S, S+1.9, 2.9, 3.9, paint(0x5b2d6b), 0.04); BX(1.83, 1.88, S+0.9, S+1.6, 3.0, 3.8, glassL, 0.005); BX(1.84, 1.9, S+0.4, S+0.8, 3.1, 3.7, dark, 0.005);
  // cart storage rail by the entrance (nested carts)
  function cart(x, z, rot){
    const g = group(x, (x > 0.9 && x < 5.0) ? S : G, z); g.rotation.y = rot;
    // local: +X = front (nose), basket 0.85 long, 0.52 wide
    for(const [cx,cz] of [[0.32,0.2],[0.32,-0.2],[-0.36,0.22],[-0.36,-0.22]]){ add(cyl(0.05,0.05,0.04,8), rubber, cx, 0.05, cz, g).rotation.x = Math.PI/2; add(box(0.03,0.09,0.03,0), steel, cx, 0.12, cz, g); }
    add(box(0.75, 0.03, 0.03, 0), steelL, -0.02, 0.17, 0.21, g); add(box(0.75, 0.03, 0.03, 0), steelL, -0.02, 0.17, -0.21, g);
    add(box(0.65, 0.02, 0.4, 0), steelL, 0.0, 0.25, 0, g);                                             // lower tray
    // basket: tapered rims
    add(box(0.86, 0.025, 0.025, 0), steelL, 0, 0.95, 0.27, g); add(box(0.86, 0.025, 0.025, 0), steelL, 0, 0.95, -0.27, g);
    add(box(0.025, 0.025, 0.56, 0), steelL, 0.43, 0.95, 0, g); add(box(0.025, 0.025, 0.56, 0), steelL, -0.43, 0.95, 0, g);
    add(box(0.68, 0.025, 0.025, 0), steelL, 0.05, 0.55, 0.22, g); add(box(0.68, 0.025, 0.025, 0), steelL, 0.05, 0.55, -0.22, g);
    add(box(0.025, 0.025, 0.46, 0), steelL, 0.39, 0.55, 0, g);
    for(const s of [-1,1]){ add(box(0.86, 0.02, 0.02, 0), steelL, 0, 0.75, s*0.25, g); add(box(0.02, 0.42, 0.02, 0), steelL, 0.41, 0.75, s*0.25, g); add(box(0.02, 0.42, 0.02, 0), steelL, -0.42, 0.75, s*0.265, g);
      add(box(0.03, 0.42, 0.03, 0), steelL, -0.38, 0.35, s*0.22, g); }
    add(box(0.68, 0.32, 0.01, 0), galv, 0.02, 0.75, 0.24, g); add(box(0.68, 0.32, 0.01, 0), galv, 0.02, 0.75, -0.24, g);
    add(box(0.01, 0.32, 0.5, 0), galv, 0.41, 0.75, 0, g);
    add(box(0.05, 0.25, 0.48, 0), galv, -0.43, 0.82, 0, g);                                            // child-seat flap
    add(box(0.04, 0.04, 0.6, 0), red, -0.52, 1.02, 0, g);                                              // handle
    for(const s of [-1,1]) add(box(0.12, 0.03, 0.03, 0), steelL, -0.47, 1.0, s*0.27, g);
    return g;
  }
  // nested carts under the canopy beside the entrance
  BX(1.12, 2.95, S, S+0.03, 4.3, 4.95, steel, 0);
  BX(1.12, 2.95, S+0.85, S+0.9, 4.93, 4.97, steel, 0); for(const x of [1.2, 2.9]) BX(x-0.03, x+0.03, S, S+0.9, 4.92, 4.98, steel, 0);
  for(let i=0;i<4;i++) cart(2.45 - i*0.24, 4.62, 0);
  // cart corral in row B (stall k=2)
  { const z0 = ROWB.z0 + 2*ROWB.w + 0.5, z1 = z0 + ROWB.w - 1.0, x0 = 16.4, x1 = 20.4;
    for(const z of [z0, z1]){ C(0.04, 0.04, 1.0, steelL, x0, G, z, 8); C(0.04, 0.04, 1.0, steelL, x1, G, z, 8); Cx(0.035, x1-x0, steelL, (x0+x1)/2, G+1.0, z, 8); Cx(0.035, x1-x0, steelL, (x0+x1)/2, G+0.55, z, 8); Cx(0.03, x1-x0, steelL, (x0+x1)/2, G+0.04, z, 6); }
    Cz(0.035, z1-z0, steelL, x1, G+1.0, (z0+z1)/2, 8); Cz(0.035, z1-z0, steelL, x1, G+0.55, (z0+z1)/2, 8); C(0.04, 0.04, 1.0, steelL, x1, G, (z0+z1)/2, 8);
    Cz(0.03, 0.3, steelL, x0, G+1.0, z0+0.15, 6); Cz(0.03, 0.3, steelL, x0, G+1.0, z1-0.15, 6);
    BX(x1-0.03, x1+0.03, G+1.05, G+1.55, (z0+z1)/2-0.5, (z0+z1)/2+0.5, team, 0.01); C(0.03,0.03,0.5,steelL, x1, G+1.0, (z0+z1)/2-0.4, 6);
    for(let i=0;i<6;i++) cart(19.7 - i*0.26, (z0+z1)/2, 0);
  }
  // a few loose carts in the lot and by the entrance
  cart(9.0, 11.4, 0.6); cart(11.2, -4.0, 2.2); cart(4.0, -1.5, 1.4);

  // ======================= EXTRA DETAIL =======================
  // street-side utility poles with crossarms, insulators and wires
  { const ux = 21.3, uz = [2.7, 9.2, 15.5], top = G+0.13+10;
    for(const z of uz){
      C(0.13, 0.17, 10.0, trunkM, ux, G+0.13, z, 8);
      BX(ux-0.7, ux+0.7, top-0.75, top-0.62, z-0.06, z+0.06, trunkM, 0.01);
      for(const s of [-1,1]){ const b = add(box(0.04, 0.75, 0.04, 0), steel, ux+s*0.3, top-0.95, z+0.08); b.rotation.z = s*0.75; }
      for(const dx of [-0.6, 0.6]) C(0.04, 0.05, 0.16, glassL, ux+dx, top-0.62, z, 8);
      C(0.04, 0.05, 0.16, glassL, ux, top, z, 8);
      C(0.15, 0.13, 0.04, trunkM, ux, top-0.02, z, 8);
    }
    // pole-top transformer can
    C(0.28, 0.28, 0.8, galv, ux-0.32, top-2.1, uz[1], 10); BX(ux-0.12, ux-0.04, top-1.9, top-1.5, uz[1]-0.1, uz[1]+0.1, steel, 0);
    for(let i=0;i<uz.length-1;i++){
      const za = uz[i], zb = uz[i+1];
      for(const dx of [-0.6, 0.6]) Cz(0.015, zb-za, dark, ux+dx, top-0.47, (za+zb)/2, 4);
      Cz(0.015, zb-za, dark, ux, top+0.15, (za+zb)/2, 4);
    }
  }
  // hedge along the side-drive verge
  for(let x=-12.5; x<20.5; x+=1.25){ if(Math.abs(x-13) < 0.8) continue; const m = add(new THREE.DodecahedronGeometry(0.28, 0), (Math.round(x*4)%2) ? shrubM : shrubM2, x, G+0.13+0.18, -15.72); m.scale.y = 0.8; }
  // landscape strip along the supermarket side wall
  for(let x=-12.9; x<0.5; x+=2.3){ BX(x-0.6, x+0.6, S, S+0.04, -10.75, -10.25, mulch, 0); const m = add(new THREE.DodecahedronGeometry(0.3, 0), shrubM2, x, S+0.24, -10.5); m.scale.y = 0.85; }

  // supermarket front: blank department signs above the canopy, reveal band, window posters, sconces
  for(const [z0,z1] of [[-9.5,-6.25],[1.25,4.5]]){
    BX(1.0, 1.08, 4.75, 6.1, z0, z1, frame, 0.02); BX(1.08, 1.12, 4.85, 6.0, z0+0.1, z1-0.1, signW, 0.01);
    for(let z=z0+0.35; z<z1; z+=1.2) BX(1.1, 1.18, 1.9, 2.6, z-0.3, z+0.3, signW, 0);       // window posters
  }
  for(let z=-9.9; z<=4.9; z+=0.42){ if(z > TZ0-0.1 && z < TZ1+0.1) continue; BX(1.06, 1.14, 6.42, 6.52, z-0.08, z+0.08, trim, 0); } // dentils
  for(const zz of [TZ0+0.375, TZ1-0.375]){ BX(3.6, 3.72, 2.6, 3.0, zz-0.12, zz+0.12, dark, 0.01); BX(3.72, 3.78, 2.5, 2.68, zz-0.07, zz+0.07, lamp, 0); BX(3.6, 3.7, 3.0, 3.1, zz-0.16, zz+0.16, dark, 0.005); }
  for(const zz of [TZ0, TZ1]) for(const x of [1.5, 3.2]){ const sgn = zz===TZ0 ? -1 : 1; BX(x-0.12, x+0.12, 3.2, 3.55, zz+sgn*0.0, zz+sgn*0.14, dark, 0.01); BX(x-0.07, x+0.07, 3.1, 3.2, zz+sgn*0.02, zz+sgn*0.12, lamp, 0); }
  // canopy downspouts at the two outer columns
  for(const z of [-9.6, 4.6]) BX(3.42, 3.52, S, 3.62, z-0.05, z+0.05, coping, 0);

  // shops: dentil cornice under the coping, recessed panels and lights on the end wall
  for(let z=SZ0+0.2; z<SZ1-0.1; z+=0.36) BX(1.2, 1.27, 6.3, 6.42, z-0.07, z+0.07, trim, 0);
  for(const x of [-11.0, -6.5, -2.0]){
    BX(x-1.4, x+1.4, 1.5, 4.3, SZ1, SZ1+0.03, brickD, 0.005);
    BX(x-1.2, x+1.2, 1.7, 4.1, SZ1+0.02, SZ1+0.05, brick, 0.005);
    BX(x-0.04, x+0.04, 4.7, 4.76, SZ1, SZ1+0.24, steel, 0); BX(x-0.12, x+0.12, 4.58, 4.7, SZ1+0.14, SZ1+0.28, dark, 0.005);
  }
  // potted plants and A-frame signs at the shop doors
  for(let i=0;i<3;i++){ const zc = SZ0 + SW*(i+0.5); const dz = i % 2 ? zc + SW/2 - 0.35 - 0.55 : zc - SW/2 + 0.35 + 0.55; const pz = dz + (i % 2 ? -0.85 : 0.85);
    C(0.22, 0.17, 0.42, brickD, 1.65, S, pz, 10); const m = add(new THREE.DodecahedronGeometry(0.28,0), shrubM, 1.65, S+0.62, pz); m.scale.y = 1.15;
    const ax = 2.0, az = zc + (i % 2 ? -1.0 : 1.0); for(const s of [-1,1]){ const b = add(box(0.03, 0.85, 0.55, 0), i===1 ? frame : signW, ax+s*0.14, S+0.41, az); b.rotation.z = -s*0.33; }
    BX(ax-0.01, ax+0.01, S+0.78, S+0.83, az-0.25, az+0.25, steel, 0); }
  // bike rack
  BX(3.9, 4.7, S, S+0.03, 9.0, 10.6, steel, 0);
  for(const z of [9.25, 9.8, 10.35]){ for(const x of [4.05, 4.55]) C(0.025, 0.025, 0.75, steelL, x, S+0.03, z, 6); Cx(0.025, 0.55, steelL, 4.3, S+0.78, z, 6); }
  // seasonal flower display rack in front of the shops
  { const x0 = 2.55, x1 = 3.25, z0 = 12.9, z1 = 14.7;
    for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]]) BX(x-0.025, x+0.025, S, S+1.0, z-0.025, z+0.025, galv, 0);
    for(const [y,xa,xb] of [[S+0.35, x0, x1],[S+0.7, x0, (x0+x1)/2+0.05]]) { BX(xa, xb, y, y+0.04, z0, z1, galv, 0);
      for(let z=z0+0.22; z<z1; z+=0.36) { C(0.1, 0.08, 0.14, brickD, (xa+xb)/2, y+0.04, z, 8); ico(0.14, (Math.round(z*10)%3) ? red : leafs[1], (xa+xb)/2, y+0.26, z, 0); } }
  }
  // accessible-parking signs on the walk
  for(const k of [1,3]){ const z = ROWA.z0 + (k+0.5)*ROWA.w; C(0.03, 0.03, 2.0, steelL, 4.75, S, z, 6); BX(4.72, 4.78, S+1.5, S+2.0, z-0.2, z+0.2, lineB, 0.005); BX(4.7, 4.72, S+1.62, S+1.88, z-0.1, z+0.1, signW, 0); }
  // stop sign + stop bar where the side drive meets the parking aisle
  C(0.03, 0.03, 2.2, steelL, 5.4, G+0.13, -15.5, 6);
  { const o = add(cyl(0.32, 0.32, 0.03, 8), red, 5.4, G+2.1, -15.43); o.rotation.x = Math.PI/2; o.rotation.y = Math.PI/8; }
  BX(4.7, 5.2, G, G+LT, -15.2, -10.95, lineW, 0);
  // storm drains and patched asphalt
  for(const [x,z] of [[12.9,5.6],[12.9,-6.2],[-18.2,-11.0],[0.0,-13.0]]){ BX(x-0.45, x+0.45, G, G+0.015, z-0.3, z+0.3, steel, 0); for(let i=-3;i<=3;i++) BX(x+i*0.11-0.025, x+i*0.11+0.025, G+0.01, G+0.02, z-0.25, z+0.25, dark, 0); }
  BX(10.6, 13.2, G, G+0.006, 9.2, 11.8, asphaltP, 0); BX(-12.0, -8.5, G, G+0.006, -14.6, -12.0, asphaltP, 0); BX(-20.5, -17.5, G, G+0.006, 0.0, 3.2, asphaltP, 0);
  // supermarket side wall: exit door, fire-department connection, electrical gear
  { const zf = -10.0;
    BX(-5.55, -4.45, S, 2.5, zf-0.06, zf, frame, 0.01); BX(-5.47, -4.53, S+0.05, 2.42, zf-0.1, zf-0.05, doorS, 0.01); BX(-4.75, -4.62, 1.15, 1.25, zf-0.14, zf-0.09, steel, 0);
    BX(-5.25, -4.75, 2.62, 2.85, zf-0.3, zf, dark, 0.01); BX(-5.15, -4.85, 2.56, 2.62, zf-0.26, zf-0.05, lamp, 0);
    BX(-2.6, -2.0, 0.9, 1.4, zf-0.06, zf, brick, 0.005);
    for(const dx of [-0.15, 0.15]){ const f = add(cyl(0.07,0.07,0.16,10), lineY, -2.3+dx, 1.15, zf-0.12); f.rotation.x = Math.PI/2; const c = add(cyl(0.08,0.08,0.04,8), red, -2.3+dx, 1.15, zf-0.21); c.rotation.x = Math.PI/2; }
    BX(-12.0, -10.4, S, S+2.1, zf-0.55, zf, steelL, 0.03); BX(-11.95, -10.45, S+2.1, S+2.15, zf-0.6, zf, steel, 0.01);
    for(const x of [-11.6, -11.2, -10.8]) BX(x-0.05, x+0.05, S+2.15, 6.3, zf-0.15, zf-0.05, dark, 0);
    for(const x of [-11.6, -10.8]) BX(x-0.18, x+0.18, S+1.2, S+1.5, zf-0.6, zf-0.55, steel, 0);
    for(const x of [-12.3, -10.1]){ C(0.1, 0.1, 1.0, yellowP, x, S, zf-0.75, 10); C(0.1, 0.06, 0.08, yellowP, x, S+1.0, zf-0.75, 10); }
  }
  // roof: ladder from the shops' roof up to the supermarket roof, refrigeration condenser, satellite dish, roof drains
  { const lx = -12.5, zf = 5.0;
    for(const s of [-0.22, 0.22]) BX(lx+s-0.03, lx+s+0.03, 5.53, 8.2, zf+0.12, zf+0.18, galv, 0);
    for(let y=5.85; y<8.0; y+=0.3) BX(lx-0.22, lx+0.22, y, y+0.035, zf+0.12, zf+0.18, galv, 0);
    for(const y of [6.2, 7.4]) BX(lx-0.25, lx+0.25, y, y+0.05, zf, zf+0.15, steel, 0);
  }
  { const cx = -8.0, cz = 3.9, cy = 7.04;
    for(const dx of [-1.9, 1.9]) for(const dz of [-0.4, 0.4]) BX(cx+dx-0.05, cx+dx+0.05, cy, cy+0.6, cz+dz-0.05, cz+dz+0.05, steel, 0);
    BX(cx-2.0, cx+2.0, cy+0.6, cy+1.3, cz-0.5, cz+0.5, hvac, 0.03);
    for(let i=0;i<4;i++){ const fx = cx-1.5+i*1.0; Bb(0.8, 0.08, 0.8, hvacD, fx, cy+1.3, cz, 0.02); C(0.34, 0.34, 0.04, dark, fx, cy+1.38, cz, 14); C(0.05, 0.05, 0.06, steel, fx, cy+1.38, cz, 6); }
    for(const s of [-1,1]) for(let i=0;i<5;i++) BX(cx-1.9+i*0.8, cx-1.3+i*0.8, cy+0.7, cy+1.2, cz+s*0.5-0.01, cz+s*0.5+0.01, hvacD, 0);
    Cx(0.05, 3.5, galv, cx-0.25, cy+0.35, cz-0.4+0.0, 8); Cx(0.035, 3.5, galv, cx-0.25, cy+0.25, cz+0.4, 8);
  }
  { const dx = -0.6, dz = -7.6, y = 7.04;
    Bb(0.6, 0.1, 0.6, hvacD, dx, y, dz, 0.01); C(0.04, 0.04, 0.8, steel, dx, y+0.1, dz, 6);
    const d = add(new THREE.SphereGeometry(0.45, 12, 6, 0, Math.PI*2, 0, Math.PI*0.35), steelL, dx, y+1.15, dz); d.rotation.z = Math.PI*0.7;
    BX(dx+0.05, dx+0.45, y+0.82, y+0.86, dz-0.02, dz+0.02, steel, 0); }
  for(const [x,z,y] of [[-11.5,-2.0,7.04],[-6.0,-1.0,7.04],[-2.0,0.2,7.04],[-9.5,10.0,5.53],[-3.5,7.0,5.53]]){ C(0.18, 0.2, 0.06, dark, x, y, z, 10); C(0.12, 0.12, 0.08, dark, x, y+0.06, z, 8); }
  // box truck: mud flaps, roof marker lights, cab door handles, mirror heads already in place
  { const g = group(-17.95, G, DZ);
    for(const [x,s] of [[2.45,-1],[2.45,1],[-2.0,-1],[-2.0,1]]) Bb(0.04, 0.45, 0.5, rubber, x, 0.2, s*0.95, 0, g);
    for(const s of [-1,1]) Bb(0.05, 0.06, 0.55, steel, 2.45, 0.62, s*0.7, 0, g);
    for(const z of [-0.6, -0.3, 0, 0.3, 0.6]) Bb(0.06, 0.05, 0.12, lineY, -1.4, 2.85, z, 0, g);
    for(const s of [-1,1]) Bb(0.5, 0.05, 0.03, dark, -2.4, 1.05, s*1.16, 0, g);
  }
  // two more loose carts
  cart(14.6, 9.6, 1.0); cart(3.6, 8.1, 0.2);

  // employee parking in the service yard
  for(const z of [-13.15, -10.75]) BX(-21.5, -16.6, G, G+LT, z-0.05, z+0.05, lineW, 0);
  car(-19.1, -14.35, -1, 0x6e7378, 'sedan'); car(-19.0, -11.95, -1, 0x2b3f5c, 'suv');
  // second cart corral (row A, stall 6)
  { const z0 = ROWA.z0 + 6*ROWA.w + 0.4, z1 = z0 + ROWA.w - 0.8, x0 = 5.7, x1 = 9.6;
    for(const z of [z0, z1]){ C(0.04, 0.04, 1.0, steelL, x0, G, z, 8); C(0.04, 0.04, 1.0, steelL, x1, G, z, 8); Cx(0.035, x1-x0, steelL, (x0+x1)/2, G+1.0, z, 8); Cx(0.035, x1-x0, steelL, (x0+x1)/2, G+0.55, z, 8); Cx(0.03, x1-x0, steelL, (x0+x1)/2, G+0.04, z, 6); }
    Cz(0.035, z1-z0, steelL, x0, G+1.0, (z0+z1)/2, 8); Cz(0.035, z1-z0, steelL, x0, G+0.55, (z0+z1)/2, 8); C(0.04, 0.04, 1.0, steelL, x0, G, (z0+z1)/2, 8);
    BX(x0-0.03, x0+0.03, G+1.05, G+1.55, (z0+z1)/2-0.5, (z0+z1)/2+0.5, team, 0.01); C(0.03,0.03,0.5,steelL, x0, G+1.0, (z0+z1)/2+0.4, 6);
    for(let i=0;i<4;i++) cart(6.3 + i*0.26, (z0+z1)/2, Math.PI);
  }
  // bistro table with a team-colour umbrella in front of the first shop
  { const tx = 3.2, tz = 6.0;
    C(0.36, 0.36, 0.04, frame, tx, S+0.72, tz, 12); C(0.03, 0.03, 0.72, frame, tx, S, tz, 6); C(0.25, 0.25, 0.03, frame, tx, S, tz, 10);
    C(0.025, 0.025, 1.55, steelL, tx, S+0.76, tz, 6); add(new THREE.ConeGeometry(0.95, 0.38, 8), team, tx, S+2.45, tz); C(0.03, 0.03, 0.12, steelL, tx, S+2.62, tz, 6);
    for(const s of [-1,1]){ const cz = tz + s*0.62; BX(tx-0.2, tx+0.2, S+0.44, S+0.48, cz-0.2, cz+0.2, frame, 0); for(const [dx,dz] of [[-0.17,-0.17],[0.17,-0.17],[-0.17,0.17],[0.17,0.17]]) BX(tx+dx-0.015, tx+dx+0.015, S, S+0.44, cz+dz-0.015, cz+dz+0.015, frame, 0);
      BX(tx-0.2, tx+0.2, S+0.48, S+0.85, cz+s*0.18-0.015, cz+s*0.18+0.015, frame, 0); }
  }
  // tree in the back corner of the yard
  tree(-20.9, 15.0, G, 3.6, 0.6);
  // security cameras on the building corners
  for(const [x,z,dx,dz] of [[-14.0,-10.0,-1,-1],[-14.0,15.7,-1,1],[1.0,-10.0,1,-1],[1.0,15.7,1,1]]){
    const y = x > 0 ? 5.8 : 6.2; BX(x+dx*0.0-0.06, x+dx*0.0+0.06, y-0.1, y+0.1, z+dz*0.0-0.06, z+dz*0.0+0.06, steelL, 0);
    BX(Math.min(x, x+dx*0.3), Math.max(x, x+dx*0.3), y-0.03, y+0.03, z-0.03, z+0.03, steelL, 0);
    BX(x+dx*0.3-0.08, x+dx*0.3+0.08, y-0.12, y+0.02, z-0.08, z+0.08, signW, 0.01); }
  // grease bin behind the end shop and its kitchen upblast fan on the roof
  BX(-15.4, -14.6, G, G+1.0, 12.35, 13.05, paint(0x3f4a52), 0.04); BX(-15.45, -14.55, G+1.0, G+1.08, 12.3, 13.1, dark, 0.01);
  { const fx = -2.4, fz = 13.4, y = 5.53; Bb(1.0, 0.4, 1.0, hvacD, fx, y, fz, 0.02); Bb(0.8, 0.5, 0.8, galv, fx, y+0.4, fz, 0.02); C(0.3, 0.38, 0.35, galv, fx, y+0.9, fz, 12); C(0.32, 0.32, 0.03, dark, fx, y+1.25, fz, 12); }
  // tower: pilaster strips beside the sign, mullions in the faux windows
  for(const zz of [TZ0+0.4, TZ1-0.4]) { BX(3.6, 3.7, 4.35, 9.05, zz-0.12, zz+0.12, wallTan, 0.01); BX(3.6, 3.74, 4.35, 4.6, zz-0.16, zz+0.16, trim, 0.01); }
  for(const zs of [TZ0-0.03, TZ1+0.03]) for(const x of [0.1, 2.5]){ BX(x-0.03, x+0.03, 5.7, 8.1, zs-0.08, zs+0.08, frame, 0); BX(x-0.35, x+0.35, 6.9, 6.96, zs-0.08, zs+0.08, frame, 0); }
  // blade signs hanging under the canopy
  for(const z of [-8.6, -6.9, 2.0, 3.8]){ for(const x of [1.85, 2.75]) BX(x-0.015, x+0.015, 3.2, 3.62, z-0.015, z+0.015, steel, 0); BX(1.7, 2.9, 2.78, 3.2, z-0.025, z+0.025, signW, 0.005); BX(1.7, 2.9, 3.14, 3.2, z-0.03, z+0.03, team, 0); }

  // light bollards along the front-walk kerb and a fire hydrant on the verge
  for(const z of [-10.4, 6.3, 11.6, 15.3]){ C(0.11, 0.11, 0.9, frame, 4.65, S, z, 10); C(0.1, 0.1, 0.12, lamp, 4.65, S+0.9, z, 10); C(0.13, 0.13, 0.05, frame, 4.65, S+1.02, z, 10); }
  { const hx = 21.4, hz = 4.4, y = G+0.13; C(0.13, 0.15, 0.55, red, hx, y, hz, 10); C(0.1, 0.13, 0.12, red, hx, y+0.55, hz, 10); C(0.04, 0.04, 0.08, red, hx, y+0.67, hz, 6);
    for(const s of [-1,1]) Cz(0.05, 0.14, red, hx, y+0.4, hz+s*0.17, 8); Cx(0.07, 0.12, red, hx-0.18, y+0.35, hz, 8); }
  // speed hump across the side drive
  BX(-6.3, -5.7, G, G+0.07, -15.3, -10.95, asphaltP, 0.03);
  for(let z=-14.9; z<-11.2; z+=0.9) BX(-6.2, -5.8, G+0.07, G+0.075, z-0.18, z+0.18, lineY, 0);
}});
