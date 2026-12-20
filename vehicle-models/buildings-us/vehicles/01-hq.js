registerVehicle({ id:'hq', name:'Headquarters', nation:'United States', role:'Command centre and starting base', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats, team} = K;
  const PI = Math.PI;

  // ---------- materials ----------
  const brick  = paint(0x8f4c39), brickD = paint(0x74402f), stone = paint(0xcdc5b0), conc = paint(0xb6b2a8),
        concD  = paint(0x9d998f), asphalt = M(0x36383c), lineW = M(0xe8e6dc), lineY = M(0xd8b23c),
        grass  = paint(0x5e7a3b), soil = M(0x4b3b2c), leaf = paint(0x4b6a33), leaf2 = paint(0x5a7b3a), bark = M(0x5a4636),
        alu    = M(0x9aa0a6, {roughness:0.5}), bronze = M(0x3d4044, {roughness:0.6}), cglass = M(0x46697a, {roughness:0.25}),
        wglass = M(0x2e5266, {roughness:0.3}), roofm = paint(0xa8a7a1), hvac = paint(0xaeb0aa), metal = paint(0x878b8e),
        dark   = mats.dark, steel = mats.steel, rubber = mats.rubber, lamp = mats.lamp, white = M(0xe8e8e4), red = M(0xb3261e),
        black  = M(0x1c1d1f), spandrel = M(0x2b3237, {roughness:0.4}), tgreen = paint(0x47603f);

  // box from extents
  const Bb = (x0,x1,y0,y1,z0,z1,mat,p=root,bev=0.03) => {
    if(x1<x0) [x0,x1]=[x1,x0]; if(y1<y0) [y0,y1]=[y1,y0]; if(z1<z0) [z0,z1]=[z1,z0];
    return add(box(x1-x0, y1-y0, z1-z0, bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, p);
  };
  const root = K.root;
  // cylinder between two points
  const UP = new THREE.Vector3(0,1,0);
  function strut(a, b, r, mat, p=root, seg=6){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  const C = (r, h, mat, x, y0, z, p=root, seg=12) => add(cyl(r, r, h, seg), mat, x, y0 + h/2, z, p);

  // ---------- STAGE 1: lot and mass ----------
  const G = 0.15, P = 0.75;           // lot surface, plinth (plaza) top
  Bb(-22, 22, 0, G, -15, 15, asphalt, root, 0.02);                  // asphalt lot
  Bb(-18.6, 1, G, P, -14, 14, conc, root, 0.04);                    // raised podium / plaza
  // main block (3 storeys, brick) x[-18,-6] z[-12,12]
  Bb(-18, -6, P, 12.75, -12, 12, brickD, root, 0.02);
  Bb(-17.7, -6.3, 12.75, 12.85, -11.7, 11.7, roofm, root, 0.01);    // membrane roof
  Bb(-18, -6, 12.75, 13.5, -12, -11.7, brickD); Bb(-18, -6, 12.75, 13.5, 11.7, 12, brickD);   // parapets
  Bb(-18, -17.7, 12.75, 13.5, -11.7, 11.7, brickD); Bb(-6.3, -6, 12.75, 13.5, -11.7, 4, brickD); Bb(-6.3, -6, 12.75, 13.5, -4, 11.7, brickD);
  // glass atrium tower x[-14,-3] z[-4,4]
  Bb(-14, -3, P, 17.3, -4, 4, cglass, root, 0.01);
  Bb(-14.3, -2.7, 17.3, 18.3, -4.3, 4.3, stone, root, 0.04);         // crown fascia
  // ---------- STAGE 2: facades ----------
  function door(g, xc){
    Bb(xc-0.72, xc+0.72, 0, 2.5, 0, 0.1, bronze, g, 0.01);                     // frame
    Bb(xc-0.62, xc-0.01, 0.02, 2.38, 0.05, 0.15, metal, g, 0.01);
    Bb(xc+0.01, xc+0.62, 0.02, 2.38, 0.05, 0.15, metal, g, 0.01);              // two steel leaves
    Bb(xc-0.4, xc-0.12, 1.55, 2.1, 0.12, 0.16, wglass, g, 0.005);              // vision panels
    Bb(xc+0.12, xc+0.4, 1.55, 2.1, 0.12, 0.16, wglass, g, 0.005);
    Bb(xc-0.5, xc-0.06, 0.98, 1.04, 0.15, 0.21, alu, g, 0.005);                // push bars
    Bb(xc+0.06, xc+0.5, 0.98, 1.04, 0.15, 0.21, alu, g, 0.005);
    Bb(xc-1.0, xc+1.0, 2.72, 2.86, 0, 1.0, metal, g, 0.02);                    // little canopy
    for(const s of [-0.9, 0.9]) strut([xc+s, 3.45, 0.02], [xc+s, 2.86, 0.95], 0.025, steel, g, 5);
    Bb(xc-0.14, xc+0.14, 2.52, 2.72, 0.3, 0.5, dark, g, 0.01);                  // light under canopy
    Bb(xc-0.12, xc+0.12, 2.5, 2.53, 0.33, 0.47, lamp, g, 0.005);
  }
  function facade(px, pz, rot, len, nb, opt={}){
    const g = group(px, P, pz); g.rotation.y = rot;
    const bw = len/nb, L2 = len/2, doors = opt.doors || [], pipes = opt.pipes || [];
    for(const fy of [4, 8]) Bb(-L2-0.1, L2+0.1, fy-0.15, fy+0.2, 0, 0.1, stone, g);     // floor-line bands
    Bb(-L2-0.13, L2+0.13, 12.75, 12.92, -0.34, 0.13, stone, g);                           // parapet coping
    for(let i=0;i<=nb;i++){                                                              // brick piers
      const x = -L2 + i*bw;
      Bb(i===0 ? x-0.16 : x-0.22, i===nb ? x+0.16 : x+0.22, 0, 12.75, 0, 0.16, brick, g, 0.02);
      Bb(i===0 ? x-0.2 : x-0.26, i===nb ? x+0.2 : x+0.26, 0, 0.9, 0, 0.2, stone, g, 0.02); // pier base
    }
    for(let i=0;i<nb;i++){
      const xc = -L2 + (i+0.5)*bw, w = bw - 0.8, x0 = xc - w/2, x1 = xc + w/2, a = xc - bw/2 + 0.22, b = xc + bw/2 - 0.22;
      Bb(a, b, 11.62, 12.18, 0, 0.12, team, g, 0.01);                                     // team fascia band (segmented)
      Bb(a, b, 11.5, 11.62, 0, 0.07, brick, g, 0.01);                                     // soldier course
      Bb(a, b, 12.18, 12.32, 0, 0.07, brick, g, 0.01);
      if(doors.includes(i)){ Bb(a, xc-0.72, 0, 0.9, 0, 0.12, stone, g); Bb(xc+0.72, b, 0, 0.9, 0, 0.12, stone, g); }
      else Bb(a, b, 0, 0.9, 0, 0.12, stone, g);                                            // precast base course
      for(let f=0; f<3; f++){
        if(f===0 && doors.includes(i)){ door(g, xc); continue; }
        const sy = f===0 ? 1.15 : f*4 + 1.0, h = 2.2;
        Bb(x0, x1, sy, sy+h, 0, 0.03, wglass, g, 0.005);
        Bb(x0-0.06, x1+0.06, sy+h, sy+h+0.08, 0, 0.07, bronze, g, 0.01);
        Bb(x0-0.06, x1+0.06, sy-0.05, sy+0.02, 0, 0.07, bronze, g, 0.01);
        Bb(x0-0.06, x0, sy, sy+h, 0, 0.07, bronze, g, 0.01);
        Bb(x1, x1+0.06, sy, sy+h, 0, 0.07, bronze, g, 0.01);
        Bb(xc-0.03, xc+0.03, sy, sy+h, 0, 0.06, bronze, g, 0.01);                          // mullion
        Bb(x0, x1, sy+1.55, sy+1.6, 0, 0.055, bronze, g, 0.01);                            // transom
        Bb(x0-0.12, x1+0.12, sy-0.15, sy-0.05, 0, 0.2, stone, g, 0.02);                    // precast sill
        Bb(x0-0.14, x1+0.14, sy+h+0.08, sy+h+0.3, 0, 0.06, stone, g, 0.01);                // lintel
      }
    }
    for(const i of pipes){                                                               // downpipes on piers
      const x = -L2 + i*bw;
      C(0.07, 12.15, metal, x, 0, 0.26, g, 8);
      Bb(x-0.2, x+0.2, 12.0, 12.45, 0.16, 0.48, metal, g, 0.02);                          // conductor head
      Bb(x-0.12, x+0.12, 12.5, 12.68, -0.1, 0.36, metal, g, 0.01);                        // scupper
      Bb(x-0.16, x+0.16, 0, 0.06, 0.1, 0.42, concD, g, 0.01);                             // splash block
    }
    for(const i of (opt.lights || [])){                                                  // wall packs on piers
      const x = -L2 + i*bw;
      Bb(x-0.16, x+0.16, 3.25, 3.55, 0.16, 0.36, dark, g, 0.02);
      Bb(x-0.12, x+0.12, 3.22, 3.26, 0.2, 0.34, lamp, g, 0.005);
    }
    for(const i of (opt.cams || [])){                                                    // security cameras
      const x = -L2 + i*bw, s = i===0 ? -1 : 1;
      Bb(x-0.06, x+0.06, 6.0, 6.2, 0.16, 0.55, steel, g, 0.01);
      Bb(x-0.1, x+0.1, 5.8, 6.02, 0.4, 0.75, white, g, 0.03);
      Bb(x-0.07, x+0.07, 5.83, 5.98, 0.75, 0.78, dark, g, 0.005);
    }
    return g;
  }
  facade(-6, -8, PI/2, 8, 4, {lights:[1,3], cams:[4]});
  facade(-6,  8, PI/2, 8, 4, {lights:[1,3], cams:[0]});
  facade(-18, 0, -PI/2, 24, 12, {doors:[5], pipes:[2,10], lights:[3,9], cams:[0,12]});
  facade(-12, 12, 0, 12, 6, {doors:[1], pipes:[3], lights:[2]});
  facade(-12, -12, PI, 12, 6, {doors:[4], pipes:[3], lights:[4]});

  // ---------- glass tower: curtain wall ----------
  const MW = 0.1;
  const vm = (x, z, y0, y1, ax) => ax === 'x' ? Bb(x-0.05, x+0.05, y0, y1, z-0.06, z+0.06, alu, root, 0.01) : Bb(x-0.06, x+0.06, y0, y1, z-0.05, z+0.05, alu, root, 0.01);
  // front face x=-3
  for(let k=0;k<=6;k++){ const z = -4 + k*8/6; Bb(-3.02, -2.9, P, 17.3, z-0.06, z+0.06, alu, root, 0.01); }
  for(const y of [4.5, 8.5, 12.5, 16.5]) { Bb(-3.02, -2.95, y, y+0.55, -4, 4, spandrel, root, 0.005); Bb(-3.02, -2.9, y-0.03, y+0.03, -4, 4, alu, root, 0.01); Bb(-3.02, -2.9, y+0.52, y+0.58, -4, 4, alu, root, 0.01); }
  for(const y of [6.6, 10.6, 14.6]) Bb(-3.02, -2.92, y-0.03, y+0.03, -4, 4, alu, root, 0.01);
  // side faces z=±4
  for(const sd of [-1, 1]){
    const z0 = sd*4, z1 = sd*4.1;
    for(const x of [-3, -4.5, -6]) Bb(x-0.06, x+0.06, P, 17.3, z0, z1, alu, root, 0.01);
    for(let k=1;k<=6;k++){ const x = -6 - k*8/6; Bb(x-0.06, x+0.06, 12.85, 17.3, z0, z1, alu, root, 0.01); }
    for(const y of [4.5, 8.5]) Bb(-6, -3, y, y+0.55, z0, sd*4.05, spandrel, root, 0.005);
    Bb(-6, -3, 12.5, 13.05, z0, sd*4.05, spandrel, root, 0.005);
    Bb(-14, -3, 16.5, 17.05, z0, sd*4.05, spandrel, root, 0.005);
    for(const y of [6.6, 10.6]) Bb(-6, -3, y-0.03, y+0.03, z0, z1, alu, root, 0.01);
    Bb(-14, -3, 14.6, 14.66, z0, z1, alu, root, 0.01);
  }
  // rear face x=-14 above the roof
  for(let k=0;k<=6;k++){ const z = -4 + k*8/6; Bb(-14.1, -14, 12.85, 17.3, z-0.06, z+0.06, alu, root, 0.01); }
  Bb(-14.05, -14, 16.5, 17.05, -4, 4, spandrel, root, 0.005); Bb(-14.1, -14, 14.6, 14.66, -4, 4, alu, root, 0.01);
  // crown team bands (each side of the tallest element) and tower roof
  Bb(-2.7, -2.62, 17.55, 18.05, -3.9, 3.9, team, root, 0.01);
  Bb(-14.38, -14.3, 17.55, 18.05, -3.9, 3.9, team, root, 0.01);
  for(const sd of [-1,1]) Bb(-13.9, -3.1, 17.55, 18.05, sd*4.3, sd*4.38, team, root, 0.01);
  Bb(-14.1, -2.9, 18.3, 18.36, -4.1, 4.1, roofm, root, 0.01);
  Bb(-14.35, -2.65, 18.3, 18.48, -4.35, -4.15, stone, root, 0.01); Bb(-14.35, -2.65, 18.3, 18.48, 4.15, 4.35, stone, root, 0.01);
  Bb(-14.35, -14.15, 18.3, 18.48, -4.15, 4.15, stone, root, 0.01); Bb(-2.85, -2.65, 18.3, 18.48, -4.15, 4.15, stone, root, 0.01);
  // aviation light mast + antennas on the tower roof
  Bb(-13.9, -13.1, 18.36, 18.5, -0.4, 0.4, steel, root, 0.01);
  C(0.07, 3.2, steel, -13.5, 18.5, 0, root, 8);
  C(0.13, 0.22, red, -13.5, 21.7, 0, root, 10);
  for(const [x, z, h] of [[-13.5, -3.0, 2.4], [-13.5, 3.0, 2.0], [-3.4, -3.2, 1.8]]){
    Bb(x-0.2, x+0.2, 18.36, 18.46, z-0.2, z+0.2, steel, root, 0.01);
    C(0.025, h, dark, x, 18.46, z, root, 6);
  }
  // weather station
  C(0.04, 1.6, steel, -3.4, 18.36, 3.2, root, 6);
  Bb(-3.9, -2.9, 19.9, 19.96, 3.17, 3.23, steel, root, 0); C(0.08, 0.12, white, -3.9, 19.96, 3.2, root, 8); C(0.08, 0.12, white, -2.9, 19.96, 3.2, root, 8);
  // rooftop helipad
  Bb(-12, -5, 18.36, 18.44, -3.5, 3.5, M(0x45474b), root, 0.02);
  { const ring = add(new THREE.TorusGeometry(2.7, 0.12, 3, 36), lineY, -8.5, 18.45, 0); ring.rotation.x = PI/2; }
  for(const sd of [-1, 1]) Bb(-9.7, -7.3, 18.44, 18.455, sd*0.8, sd*1.1, white, root, 0);
  Bb(-8.65, -8.35, 18.44, 18.455, -0.8, 0.8, white, root, 0);
  for(let k=0;k<12;k++){ const a = k/12*2*PI, x = -8.5 + Math.cos(a)*3.25, z = Math.sin(a)*3.25; C(0.07, 0.12, M(0x3bbf5a), x, 18.44, z, root, 6); }
  C(0.04, 2.2, steel, -13.5, 18.36, -1.8, root, 6);                                         // windsock
  { const sock = add(new THREE.ConeGeometry(0.22, 1.1, 10, 1, true), M(0xe8742a, {side:THREE.DoubleSide}), -13.5, 20.35, -1.24); sock.rotation.x = PI/2 + 0.2; }
  C(0.24, 0.04, steel, -13.5, 20.38, -1.8, root, 10);

  // ---------- entrance: vestibule, doors, canopy, sign ----------
  Bb(-3, -1.8, P, 3.7, -2.2, 2.2, cglass, root, 0.01);                       // glass vestibule
  Bb(-3, -1.72, 3.7, 3.9, -2.3, 2.3, alu, root, 0.02);
  for(const z of [-2.2, -1.25, 0, 1.25, 2.2]) Bb(-1.86, -1.74, P, 3.7, z-0.05, z+0.05, alu, root, 0.01);
  for(const z of [-2.2, 2.2]) Bb(-3, -1.8, P, 3.7, z-0.05, z+0.05, alu, root, 0.01);
  Bb(-1.86, -1.74, 2.85, 2.92, -2.2, 2.2, alu, root, 0.005);
  for(const z of [-0.62, 0.62]){                                            // push bars on the doors
    Bb(-1.74, -1.66, 1.6, 1.66, z-0.45, z+0.45, alu, root, 0.005);
  }
  Bb(-1.8, -1.0, P, P+0.02, -1.4, 1.4, black, root, 0.005);                 // entry mat
  // canopy
  Bb(-3, 0.6, 4.1, 4.45, -3.6, 3.6, metal, root, 0.03);
  Bb(0.6, 0.68, 4.12, 4.43, -3.6, 3.6, team, root, 0.01);
  for(const sd of [-1,1]) Bb(-2.9, 0.6, 4.12, 4.43, sd*3.6, sd*3.68, team, root, 0.01);
  for(const sd of [-1,1]){
    C(0.14, 4.1-P, steel, 0.15, P, sd*3.1, root, 12);
    Bb(-0.15, 0.45, P, P+0.08, sd*3.1-0.3, sd*3.1+0.3, steel, root, 0.01);
    strut([-2.9, 7.6, sd*3.0], [0.4, 4.45, sd*3.3], 0.035, steel, root, 6);
    Bb(-3.0, -2.84, 7.45, 7.75, sd*3.0-0.12, sd*3.0+0.12, steel, root, 0.01);
  }
  for(const x of [-2.0, -0.6]) for(const z of [-2.4, -0.8, 0.8, 2.4]) Bb(x-0.18, x+0.18, 4.05, 4.1, z-0.18, z+0.18, lamp, root, 0.005);
  // building sign on the tower
  Bb(-2.95, -2.78, 5.0, 6.5, -3.2, 3.2, stone, root, 0.03);
  Bb(-2.8, -2.74, 5.25, 6.25, -3.0, -2.0, team, root, 0.01);
  for(let k=0;k<7;k++) Bb(-2.8, -2.75, 5.55, 5.95, -1.6+k*0.62, -1.6+k*0.62+0.42, bronze, root, 0.005);
  // ---------- STAGE 3: roof equipment ----------
  const RT = 12.85;
  function rtu(x, z, rot, len=3.6, wid=1.7, h=1.4){
    const g = group(x, RT, z); g.rotation.y = rot;
    Bb(-len/2-0.1, len/2+0.1, 0, 0.3, -wid/2-0.1, wid/2+0.1, concD, g, 0.02);         // roof curb
    Bb(-len/2, len/2, 0.3, 0.3+h, -wid/2, wid/2, hvac, g, 0.04);                       // cabinet
    const top = 0.3 + h;
    for(const fx of [len/2-0.55, len/2-1.4]){                                          // condenser fans
      C(0.4, 0.06, dark, fx, top, 0, g, 16);
      C(0.07, 0.1, steel, fx, top, 0, g, 8);
      Bb(fx-0.42, fx+0.42, top+0.06, top+0.09, -0.025, 0.025, steel, g, 0);
      Bb(fx-0.025, fx+0.025, top+0.06, top+0.09, -0.42, 0.42, steel, g, 0);
    }
    for(const sd of [-1, 1]){
      Bb(len/2-1.9, len/2-0.12, 0.45, top-0.12, sd*wid/2, sd*(wid/2+0.03), dark, g, 0.005);   // coil
      for(let k=0;k<4;k++) Bb(len/2-1.9, len/2-0.12, 0.6+k*0.26, 0.64+k*0.26, sd*wid/2, sd*(wid/2+0.07), metal, g, 0.005);
      Bb(-len/2+0.2, -len/2+1.0, 0.45, top-0.15, sd*wid/2, sd*(wid/2+0.025), metal, g, 0.005); // access panels
      Bb(-len/2+1.1, -len/2+1.8, 0.45, top-0.15, sd*wid/2, sd*(wid/2+0.025), metal, g, 0.005);
      Bb(-len/2+0.85, -len/2+0.92, 0.9, 1.1, sd*(wid/2+0.02), sd*(wid/2+0.06), steel, g, 0.005);
    }
    Bb(-len/2-0.25, -len/2, 0.6, top-0.2, -wid/2+0.2, wid/2-0.2, metal, g, 0.02);       // economiser hood
    for(let k=0;k<3;k++) Bb(-len/2-0.3, -len/2-0.22, 0.75+k*0.25, 0.8+k*0.25, -wid/2+0.25, wid/2-0.25, dark, g, 0.005);
    return g;
  }
  rtu(-15.2, 8.2, 0); rtu(-9.6, 8.2, 0); rtu(-16.1, 0, PI/2, 3.2, 1.5, 1.3);
  // ductwork from the units into the roof
  for(const x of [-12.9, -7.3]){ Bb(x-0.5, x+0.1, RT, RT+0.9, 7.8, 8.6, metal, root, 0.02); }
  Bb(-16.6, -15.6, RT, RT+0.7, 2.1, 2.5, metal, root, 0.02);
  // exhaust fans
  for(const [x, z] of [[-16.5, -10.4], [-7.5, -5.2], [-7.6, 11.0], [-12.4, 10.9], [-17.0, 4.6], [-15.0, -4.8]]){
    Bb(x-0.45, x+0.45, RT, RT+0.35, z-0.45, z+0.45, concD, root, 0.02);
    C(0.32, 0.45, metal, x, RT+0.35, z, root, 12);
    add(new THREE.ConeGeometry(0.48, 0.3, 12), metal, x, RT+0.95, z);
  }
  // plumbing vents, drains
  for(const [x, z] of [[-9, -10.5], [-13.2, -10.8], [-16.8, 10.9], [-8.5, 4.9], [-17.2, -3.5]]){ C(0.06, 0.45, dark, x, RT, z, root, 8); C(0.09, 0.05, dark, x, RT+0.45, z, root, 8); }
  for(const [x, z] of [[-12, -6], [-12, 6], [-16, 0]]) C(0.18, 0.03, dark, x, RT, z, root, 10);
  // roof hatch with safety rails
  Bb(-17.0, -16.0, RT, RT+0.55, -8.3, -7.3, metal, root, 0.03);
  Bb(-17.06, -15.94, RT+0.55, RT+0.65, -8.36, -7.24, hvac, root, 0.02);
  for(const [x, z] of [[-17.15, -8.45], [-15.85, -8.45], [-17.15, -7.15], [-15.85, -7.15]]) C(0.025, 1.05, lineY, x, RT, z, root, 6);
  for(const z of [-8.45, -7.15]) strut([-17.15, RT+1.05, z], [-15.85, RT+1.05, z], 0.025, lineY);
  strut([-17.15, RT+1.05, -8.45], [-17.15, RT+1.05, -7.15], 0.025, lineY);
  // walkway pads
  for(let k=0;k<9;k++) Bb(-15.9+k*0.95, -15.1+k*0.95, RT, RT+0.04, -6.6, -5.8, concD, root, 0.005);
  for(let k=0;k<7;k++) Bb(-15.6, -14.8, RT, RT+0.04, -5.2+k*0.95, -4.4+k*0.95, concD, root, 0.005);
  for(let k=0;k<5;k++) Bb(-12.8+k*0.95, -12.0+k*0.95, RT, RT+0.04, 6.4, 7.2, concD, root, 0.005);

  // satellite dishes on non-penetrating sled mounts
  const dishMat = M(0xe2e2dd, {side:THREE.DoubleSide});
  function dish(x, z, r, az, tilt, y0=RT, post=1.2){
    const g = group(x, y0, z); g.rotation.y = az;
    Bb(-0.9, 0.9, 0, 0.1, -0.9, 0.9, steel, g, 0.01);
    for(const [a, b] of [[-0.9,-0.5],[0.5,0.9]]) for(const [c, d] of [[-0.9,-0.5],[0.5,0.9]]) Bb(a, b, 0.1, 0.3, c, d, concD, g, 0.02);
    C(0.07, post, steel, 0, 0.1, 0, g, 8);
    strut([0.6, 0.1, 0], [0, post*0.7, 0], 0.03, steel, g, 5);
    const dg = group(0, 0.1+post, 0, g); dg.rotation.z = -(PI/2 - tilt);
    const R = r/Math.sin(0.55);
    const cap = add(new THREE.SphereGeometry(R, 18, 5, 0, PI*2, 0, 0.55), dishMat, 0, R, 0, dg); cap.rotation.x = PI;
    C(0.12, 0.12, steel, 0, -0.05, 0, dg, 8);
    const rimY = R*(1-Math.cos(0.55)), fy = 0.42*R;
    for(let k=0;k<3;k++){ const a = k*2*PI/3; strut([Math.cos(a)*r*0.96, rimY*0.96, Math.sin(a)*r*0.96], [0, fy, 0], 0.02, steel, dg, 4); }
    Bb(-0.08, 0.08, fy-0.06, fy+0.14, -0.08, 0.08, dark, dg, 0.01);
    return g;
  }
  dish(-15.6, -10.2, 1.2, -0.5, 0.65);
  dish(-8.0, -10.0, 0.7, 0.4, 0.75, RT, 0.9);

  // lattice communications mast
  function mast(cx, cz, y0, H){
    const g = group(cx, y0, cz);
    Bb(-1.4, 1.4, 0, 0.25, -1.4, 1.4, concD, g, 0.03);
    const R0 = 1.0, R1 = 0.32, lev = 10;
    const pt = (k, t) => { const r = R0 + (R1-R0)*t, a = k*2*PI/3 + PI/6; return [Math.cos(a)*r, 0.25 + t*H, Math.sin(a)*r]; };
    for(let k=0;k<3;k++){ strut(pt(k,0), pt(k,1), 0.07, steel, g, 6); const p = pt(k,0); Bb(p[0]-0.2, p[0]+0.2, 0.25, 0.32, p[2]-0.2, p[2]+0.2, steel, g, 0.01); }
    for(let l=0;l<lev;l++){
      const t0 = l/lev, t1 = (l+1)/lev;
      for(let k=0;k<3;k++){ const k2 = (k+1)%3; strut(pt(k,t1), pt(k2,t1), 0.03, steel, g, 4); strut(pt(k,t0), pt(k2,t1), 0.022, steel, g, 4); }
    }
    const tt = 0.25 + H;
    Bb(-0.55, 0.55, tt, tt+0.08, -0.55, 0.55, steel, g, 0.01);
    C(0.05, 3.2, steel, 0, tt+0.08, 0, g, 8);
    C(0.11, 0.2, red, 0, tt+3.28, 0, g, 10);
    for(const [dy, dx] of [[1.0, 0.35], [2.0, -0.3]]){ Bb(Math.min(0, dx)-0.03, Math.max(0, dx)+0.03, tt+dy, tt+dy+0.05, -0.03, 0.03, steel, g, 0); C(0.015, 1.1, dark, dx, tt+dy+0.05, 0, g, 5); }  // whip yards
    for(let k=0;k<3;k++){                                                                 // sector panel antennas
      const p = pt(k, 0.9), a = k*2*PI/3 + PI/6, ox = Math.cos(a), oz = Math.sin(a);
      const pg = group(p[0]+ox*0.12, p[1], p[2]+oz*0.12, g); pg.rotation.y = -a;
      Bb(0.0, 0.16, -0.75, 0.75, -0.17, 0.17, white, pg, 0.03);
      Bb(-0.1, 0.02, 0.3, 0.38, -0.05, 0.05, steel, pg, 0.005); Bb(-0.1, 0.02, -0.38, -0.3, -0.05, 0.05, steel, pg, 0.005);
    }
    for(const [k, t, rr] of [[0, 0.5, 0.45], [1, 0.62, 0.38], [2, 0.74, 0.32]]){            // microwave drum dishes
      const p = pt(k, t), a = k*2*PI/3 + PI/6, ox = Math.cos(a), oz = Math.sin(a);
      const dg = group(p[0]+ox*0.18, p[1], p[2]+oz*0.18, g); dg.rotation.y = -a;
      const d = add(cyl(rr, rr, 0.3, 16), metal, 0.15, 0, 0, dg); d.rotation.z = PI/2;
      const f = add(cyl(rr*0.97, rr*0.97, 0.04, 16), white, 0.32, 0, 0, dg); f.rotation.z = PI/2;
      Bb(-0.15, 0.02, -0.04, 0.04, -0.04, 0.04, steel, dg, 0);
    }
    for(let k=0;k<12;k++){ const p = pt(0, (k+0.5)/12.5); Bb(p[0]-0.12, p[0]+0.02, p[1]-0.02, p[1]+0.02, p[2]-0.2, p[2]+0.2, dark, g, 0); } // cable ladder rungs
    return g;
  }
  mast(-10.6, -8.2, RT, 12.5);
  Bb(-12.6, -11.6, RT, RT+1.7, -10.9, -10.2, hvac, root, 0.03);                          // radio cabinets by the mast
  Bb(-12.6, -11.6, RT+1.7, RT+1.78, -10.95, -10.15, metal, root, 0.01);
  Bb(-11.6, -11.55, RT+0.7, RT+1.0, -10.6, -10.5, steel, root, 0.005);
  strut([-11.6, RT+1.5, -10.55], [-10.15, RT+1.4, -8.6], 0.05, dark);                     // cable bridge to the mast

  // ---------- plaza ----------
  // steps up to the plaza
  Bb(1.0, 2.05, G, G+0.2, -5, 5, conc, root, 0.02); Bb(1.0, 1.7, G, G+0.4, -5, 5, conc, root, 0.02); Bb(1.0, 1.35, G, P, -5, 5, conc, root, 0.02);
  for(const [x, y] of [[2.05, G+0.2], [1.7, G+0.4], [1.35, P]]) Bb(x-0.05, x+0.02, y-0.03, y+0.005, -4.95, 4.95, lineY, root, 0.005);   // step nosings
  for(const z of [-4.8, 0, 4.8]){                                                            // handrails
    for(const [x, y] of [[1.85, G+0.2], [1.15, P]]) C(0.03, 0.95, alu, x, y, z, root, 6);
    strut([2.05, G+1.15, z], [0.9, P+0.95, z], 0.03, alu);
  }
  // plaza scoring joints
  for(let k=1;k<7;k++) Bb(-6+k, -6+k+0.04, P, P+0.01, -12, 12, concD, root, 0);
  // security bollards
  for(let k=0;k<7;k++){ const z = -4.5 + k*1.5; C(0.13, 0.9, steel, 0.75, P, z, root, 10); C(0.14, 0.1, team, 0.75, P+0.7, z, root, 10); }
  // planters along the plaza edge
  function planter(x, z, lx, lz){
    Bb(x-lx/2, x+lx/2, P, P+0.6, z-lz/2, z+lz/2, conc, root, 0.04);
    Bb(x-lx/2+0.08, x+lx/2-0.08, P+0.6, P+0.64, z-lz/2+0.08, z+lz/2-0.08, soil, root, 0.01);
    const n = Math.max(1, Math.round(Math.max(lx, lz)/0.9));
    for(let k=0;k<n;k++){
      const t = (k+0.5)/n - 0.5, sx = lx > lz ? x + t*(lx-0.4) : x, sz = lz >= lx ? z + t*(lz-0.4) : z;
      const s = add(new THREE.IcosahedronGeometry(0.42, 0), k%2 ? leaf : leaf2, sx, P+0.85, sz); s.scale.set(1, 0.8, 1);
    }
  }
  for(const z of [-12.2, -7.0, 7.0, 12.2]) planter(0.2, z, 1.0, 2.6);
  for(const z of [-2.9, 2.9]) planter(-1.0, z, 0.7, 0.7);                                    // entry planters
  // foundation beds along the brick wings
  for(const sd of [-1, 1]){
    Bb(-5.84, -5.0, P, P+0.3, sd*4.3, sd*11.8, conc, root, 0.02);
    Bb(-5.78, -5.06, P+0.3, P+0.33, sd*4.36, sd*11.74, soil, root, 0.005);
    for(let k=0;k<6;k++){ const s = add(new THREE.IcosahedronGeometry(0.38, 0), k%2 ? leaf2 : leaf, -5.42, P+0.55, sd*(4.95+k*1.3)); s.scale.set(1, 0.85, 1); }
  }
  // trees in grates
  function tree(x, y0, z, h, r, seed=0){
    Bb(x-0.6, x+0.6, y0, y0+0.03, z-0.6, z+0.6, steel, root, 0.005);
    C(0.13, h*0.5, bark, x, y0, z, root, 7);
    const blobs = [[0, 0.55, 0, 1], [0.35, 0.72, 0.25, 0.75], [-0.3, 0.75, -0.2, 0.8], [0.05, 0.92, -0.1, 0.65]];
    blobs.forEach(([dx, dy, dz, s], i) => add(new THREE.IcosahedronGeometry(r*s, 0), (i+seed)%2 ? leaf : leaf2, x+dx*r, y0+h*dy, z+dz*r));
  }
  tree(-2.6, P, 6.4, 6.5, 1.4, 0); tree(-2.6, P, 11.0, 6.0, 1.3, 1); tree(-2.6, P, -12.2, 6.2, 1.35, 1);
  // flagpole flying a plain team-colour banner
  {
    const fx = -2.4, fz = -8.0;
    Bb(fx-0.6, fx+0.6, P, P+0.45, fz-0.6, fz+0.6, stone, root, 0.04);
    add(cyl(0.05, 0.09, 11.2, 10), alu, fx, P+0.45+5.6, fz);
    add(new THREE.SphereGeometry(0.13, 10, 6), mats.brass, fx, P+11.75, fz);
    Bb(fx-0.08, fx+0.08, P+11.4, P+11.6, fz-0.08, fz+0.08, alu, root, 0.01);
    const by = P+9.9, bh = 1.5, seg = 0.8;
    for(let k=0;k<3;k++){
      const b = add(box(0.04, bh, seg+0.02, 0.005), team, fx + (k===1 ? 0.06 : 0), by, fz - 0.08 - seg/2 - k*seg);
      b.rotation.y = k===1 ? -0.12 : 0.1;
    }
    strut([fx+0.06, P+1.4, fz], [fx+0.06, by+bh/2, fz], 0.008, white, root, 4);
    Bb(fx+0.04, fx+0.16, P+1.3, P+1.45, fz-0.05, fz+0.05, alu, root, 0.005);           // cleat
  }
  // benches, bins, light bollards
  function bench(x, z, rot){
    const g = group(x, P, z); g.rotation.y = rot;
    for(const sx of [-0.7, 0.7]) Bb(sx-0.05, sx+0.05, 0, 0.45, -0.25, 0.25, steel, g, 0.01);
    Bb(-0.9, 0.9, 0.45, 0.5, -0.27, 0.27, bark, g, 0.01);
    Bb(-0.9, 0.9, 0.55, 0.85, -0.32, -0.26, bark, g, 0.01);
    for(const sx of [-0.7, 0.7]) Bb(sx-0.04, sx+0.04, 0.45, 0.85, -0.3, -0.24, steel, g, 0.005);
  }
  bench(-4.0, 9.0, -PI/2); bench(-4.0, -10.6, -PI/2); bench(-1.6, 4.6, PI); bench(-1.6, -4.6, 0);
  for(const z of [-3.9, 3.9]){ C(0.26, 0.9, bronze, -2.4, P, z, root, 10); C(0.28, 0.06, dark, -2.4, P+0.9, z, root, 10); }
  for(const z of [-10, -6, 6, 10]){ C(0.1, 1.0, bronze, -0.6, P, z, root, 8); C(0.14, 0.12, lamp, -0.6, P+1.0, z, root, 8); C(0.16, 0.05, bronze, -0.6, P+1.12, z, root, 8); }
  // ---------- STAGE 4: parking lot ----------
  const LY = G + 0.006;
  const pline = (x0, x1, z0, z1, m=lineW) => Bb(x0, x1, G-0.004, LY, z0, z1, m, root, 0);
  // row A (head-in toward the plaza), walkway gap in the middle
  for(const sd of [-1, 1]) for(let k=0;k<5;k++){ const z = sd*(1.4 + k*2.75); pline(2.6, 8.1, z-0.05, z+0.05); }
  for(const sd of [-1, 1]) for(let k=0;k<4;k++){ const z = sd*(2.775 + k*2.75); Bb(2.75, 2.95, G, G+0.13, z-0.85, z+0.85, concD, root, 0.02); }
  // row B (toward the street)
  for(let k=0;k<=8;k++){ const z = -14.1 + k*2.7; pline(14.5, 20.0, z-0.05, z+0.05); }
  for(let k=0;k<8;k++){ const z = -12.75 + k*2.7; Bb(19.55, 19.75, G, G+0.13, z-0.85, z+0.85, concD, root, 0.02); }
  // crosswalk from the steps across the aisle
  for(let k=0;k<13;k++){ const x = 2.35 + k*0.95; pline(x, x+0.45, -1.25, 1.25); }
  // aisle arrows
  for(const [z, d] of [[-8, -1], [8, 1]]){
    pline(11.2, 11.4, z-1.0*d, z+0.3*d, lineW);
    const a = add(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 3), lineW, 11.3, LY-0.002, z+0.55*d);
    a.geometry = new THREE.CylinderGeometry(0.5, 0.5, 0.01, 3); a.rotation.y = d > 0 ? PI/2 : -PI/2;
  }
  // stop bar and fire-lane kerb paint
  pline(14.3, 14.5, 9.6, 14.6);
  // kerbs at the head of row A
  for(const sd of [-1, 1]) Bb(2.05, 2.3, G, G+0.15, sd*5, sd*13.8, concD, root, 0.02);
  for(const sd of [-1, 1]) Bb(1.0, 2.3, G, G+0.15, sd*13.8, sd*14.0, concD, root, 0.02);
  // street-side landscape strip with kerb
  Bb(20.0, 20.2, G, G+0.16, -15, 9.5, concD, root, 0.02);
  Bb(20.2, 22, G, G+0.12, -15, 9.5, grass, root, 0.01);
  // island with the gate booth
  Bb(14.6, 22, G, G+0.18, 7.6, 9.5, conc, root, 0.03);
  Bb(14.6, 14.75, G, G+0.19, 7.6, 9.5, lineY, root, 0.01);
  // entry lane edge on the right
  Bb(14.6, 22, G, G+0.16, 14.65, 15, concD, root, 0.02);
  // speed table
  Bb(16.2, 16.9, G, G+0.07, 9.6, 14.6, lineY, root, 0.03);
  for(let k=0;k<5;k++) Bb(16.3, 16.8, G+0.07, G+0.075, 9.8+k*1.0, 10.2+k*1.0, black, root, 0);

  // ---------- parked SUVs ----------
  function suv(x, z, rot, col){
    const g = group(x, G, z); g.rotation.y = rot;
    const body = paint(col), trim = M(0x202224);
    for(const wx of [1.6, -1.55]) for(const sd of [-1, 1]){
      const t = add(cyl(0.4, 0.4, 0.3, 14), rubber, wx, 0.4, sd*0.84, g); t.rotation.x = PI/2;
      const h = add(cyl(0.22, 0.22, 0.32, 10), alu, wx, 0.4, sd*0.84, g); h.rotation.x = PI/2;
      Bb(wx-0.55, wx+0.55, 0.62, 0.9, sd*0.93, sd*1.02, trim, g, 0.03);                 // wheel-arch flare
    }
    Bb(-2.55, 2.5, 0.45, 1.25, -0.95, 0.95, body, g, 0.12);                             // lower body
    frustum([[-2.45,-0.9],[1.05,-0.9],[1.05,0.9],[-2.45,0.9]], [[-2.38,-0.78],[0.25,-0.78],[0.25,0.78],[-2.38,0.78]], 1.24, 1.92, wglass, g);
    Bb(-2.42, 0.3, 1.9, 1.98, -0.8, 0.8, body, g, 0.03);                               // roof
    for(const px of [-0.55, -1.6]) Bb(px-0.07, px+0.07, 1.24, 1.92, -0.9, 0.9, body, g, 0.01);   // B, C pillars
    for(const sd of [-1, 1]) Bb(-2.5, -2.3, 1.24, 1.92, sd*0.66, sd*0.9, body, g, 0.01);   // D pillars
    Bb(-2.48, -2.32, 1.24, 1.36, -0.7, 0.7, body, g, 0.01);
    Bb(-0.2, 0.0, 1.98, 2.05, -0.05, 0.05, trim, g, 0); C(0.012, 0.5, dark, -0.1, 2.05, 0, g, 4);   // radio antenna
    Bb(1.0, 2.48, 1.24, 1.3, -0.82, 0.82, body, g, 0.03);                                // hood
    Bb(2.48, 2.56, 0.72, 1.15, -0.62, 0.62, trim, g, 0.02);                              // grille
    for(const sd of [-1, 1]){
      Bb(2.47, 2.55, 0.98, 1.14, sd*0.64, sd*0.88, lamp, g, 0.01);                       // headlights
      Bb(-2.6, -2.52, 0.95, 1.2, sd*0.66, sd*0.9, red, g, 0.01);                         // tail lights
      Bb(0.85, 1.0, 1.3, 1.45, sd*0.95, sd*1.15, body, g, 0.02);                          // mirrors
      Bb(-2.25, 0.1, 1.98, 2.05, sd*0.6, sd*0.68, trim, g, 0.005);                        // roof rails
      Bb(-1.15, 1.1, 0.4, 0.48, sd*0.92, sd*1.1, trim, g, 0.01);                          // running boards
      for(const dx of [-0.6, 0.6]) Bb(dx-0.02, dx+0.02, 0.6, 1.24, sd*0.95, sd*0.965, trim, g, 0);    // door seams
      for(const dx of [-0.35, 0.85]) Bb(dx-0.12, dx, 1.1, 1.14, sd*0.95, sd*0.98, alu, g, 0);         // handles
    }
    Bb(2.45, 2.62, 0.42, 0.68, -0.96, 0.96, trim, g, 0.03); Bb(-2.65, -2.5, 0.42, 0.68, -0.96, 0.96, trim, g, 0.03); // bumpers
    Bb(-2.6, -2.55, 0.75, 0.93, -0.25, 0.25, white, g, 0.005);                           // plate
    return g;
  }
  suv(5.4, -2.775, PI, 0x1b1d20); suv(5.4, -8.275, PI, 0x1b1d20); suv(5.4, 5.525, PI, 0xd9dad6);
  suv(17.2, -10.05, 0, 0x1b1d20); suv(17.2, 0.75, 0, 0x5b6066);

  // ---------- security gate booth and barrier ----------
  {
    const y0 = G + 0.18, x0 = 17.4, x1 = 19.4, z0 = 7.8, z1 = 9.3;
    Bb(x0, x1, y0, y0+1.0, z0, z1, brick, root, 0.02);
    Bb(x0+0.05, x1-0.05, y0+1.0, y0+2.35, z0+0.05, z1-0.05, wglass, root, 0.01);
    Bb(x0-0.03, x1+0.03, y0+0.95, y0+1.05, z0-0.03, z1+0.03, stone, root, 0.01);
    for(const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) Bb(x-0.06, x+0.06, y0+1.0, y0+2.35, z-0.06, z+0.06, alu, root, 0.01);
    for(const x of [(x0+x1)/2]) for(const z of [z0, z1]) Bb(x-0.04, x+0.04, y0+1.0, y0+2.35, z-0.05, z+0.05, alu, root, 0.01);
    Bb(x0-0.4, x1+0.4, y0+2.35, y0+2.6, z0-0.4, z1+0.4, metal, root, 0.03);
    Bb(x0-0.42, x1+0.42, y0+2.38, y0+2.57, z0-0.42, z0-0.4, team, root, 0.005); Bb(x0-0.42, x1+0.42, y0+2.38, y0+2.57, z1+0.4, z1+0.42, team, root, 0.005);
    Bb(x0-0.42, x0-0.4, y0+2.38, y0+2.57, z0-0.4, z1+0.4, team, root, 0.005); Bb(x1+0.4, x1+0.42, y0+2.38, y0+2.57, z0-0.4, z1+0.4, team, root, 0.005);
    Bb(x0-0.06, x0, y0, y0+2.2, 8.2, 9.0, metal, root, 0.01);                              // door on the lot side
    Bb(x0+0.6, x0+1.3, y0+2.6, y0+3.0, 8.2, 8.9, hvac, root, 0.02);                        // rooftop AC
    Bb(x1, x1+0.2, y0+2.0, y0+2.3, 8.45, 8.65, dark, root, 0.01);                         // light
    Bb(x1+0.2, x1+0.22, y0+2.02, y0+2.28, 8.47, 8.63, lamp, root, 0.005);
    // barrier arm across the entry lane
    Bb(18.9, 19.5, y0, y0+1.05, 9.3, 9.5, lineY, root, 0.02);
    Bb(19.1, 19.3, y0+0.75, y0+0.95, 9.5, 9.62, dark, root, 0.01);
    for(let k=0;k<6;k++) Bb(19.15, 19.25, y0+0.8, y0+0.9, 9.6+k*0.8, 10.42+k*0.8, k%2 ? white : red, root, 0.01);
    C(0.04, 0.86, steel, 19.2, G, 14.3, root, 6); Bb(19.1, 19.3, G+0.86, G+0.98, 14.22, 14.42, steel, root, 0.01);
    // card reader pedestal and stop sign
    C(0.06, 1.0, lineY, 20.4, y0, 9.35, root, 8); Bb(20.3, 20.5, y0+1.0, y0+1.35, 9.25, 9.5, dark, root, 0.02);
    C(0.035, 2.1, alu, 20.95, y0, 8.55, root, 6);
    const st = add(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 8), red, 20.98, y0+2.35, 8.55); st.rotation.z = PI/2; st.rotation.x = PI/8;
    // bollards protecting the booth
    for(const x of [16.0, 20.9]) for(const z of [8.0, 9.1]) { C(0.13, 0.95, lineY, x, y0, z, root, 10); }
  }

  // ---------- fences ----------
  const fabric = M(0x9aa2a8, {transparent:true, opacity:0.2, side:THREE.DoubleSide, depthWrite:false});
  function chainLink(a, b, out){
    const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx, dz), n = Math.ceil(L/3);
    const ox = out[0], oz = out[1];
    for(let k=0;k<=n;k++){
      const x = a[0] + dx*k/n, z = a[1] + dz*k/n;
      C(0.045, 2.35, alu, x, G, z, root, 6);
      strut([x, G+2.3, z], [x+ox*0.4, G+2.7, z+oz*0.4], 0.02, alu, root, 4);             // barbed-wire arm
    }
    strut([a[0], G+2.25, a[1]], [b[0], G+2.25, b[1]], 0.025, alu, root, 6);
    strut([a[0], G+0.1, a[1]], [b[0], G+0.1, b[1]], 0.01, alu, root, 4);
    for(const t of [0.13, 0.26, 0.39]) strut([a[0]+ox*t, G+2.3+t, a[1]+oz*t], [b[0]+ox*t, G+2.3+t, b[1]+oz*t], 0.008, steel, root, 3);
    const f = Bb(Math.min(a[0], b[0]), Math.max(a[0], b[0]), G+0.08, G+2.25, Math.min(a[1], b[1]), Math.max(a[1], b[1]), fabric, root, 0);
    f.castShadow = false;
    return f;
  }
  chainLink([-21.5, -14.5], [21.8, -14.5], [0, -1]);
  chainLink([-21.5, 14.5], [14.5, 14.5], [0, 1]);
  chainLink([-21.5, -14.5], [-21.5, 14.5], [-1, 0]);
  // ornamental steel picket fence on the street front
  function picket(z0, z1){
    const L = z1 - z0, np = Math.max(1, Math.round(L/2.4));
    for(let k=0;k<=np;k++) Bb(21.79, 21.91, G+0.12, G+1.95, z0+L*k/np-0.06, z0+L*k/np+0.06, black, root, 0.01);
    for(const y of [0.35, 1.7]) Bb(21.82, 21.88, G+y, G+y+0.05, z0, z1, black, root, 0.005);
    const n = Math.floor(L/0.24);
    for(let k=1;k<n;k++){ const z = z0 + L*k/n; Bb(21.835, 21.865, G+0.12, G+1.85, z-0.015, z+0.015, black, root, 0); }
  }
  picket(-14.9, 9.2);
  // brick gate pillars with lamps
  for(const z of [9.45, 14.95-0.3]){
    Bb(21.55, 22.0, G, G+2.2, z-0.25, z+0.25, brick, root, 0.02);
    Bb(21.5, 22.0, G+2.2, G+2.35, z-0.3, z+0.3, stone, root, 0.02);
    C(0.06, 0.25, black, 21.78, G+2.35, z, root, 6);
    Bb(21.66, 21.9, G+2.6, G+2.95, z-0.12, z+0.12, lamp, root, 0.02);
    Bb(21.62, 21.94, G+2.95, G+3.02, z-0.16, z+0.16, black, root, 0.01);
  }
  // ---------- STAGE 5: site detail ----------
  // more suvs
  suv(5.4, 11.025, PI, 0x6c7176); suv(17.2, 6.15, 0, 0x1b1d20); suv(17.2, -4.65, 0, 0x2a3442);
  // plaza cross joints
  for(let k=-5;k<=5;k++) Bb(-6, 1, P, P+0.01, k*2.2, k*2.2+0.04, concD, root, 0);
  // parking light poles
  function lightPole(x, z, dirs){
    C(0.3, 0.7, concD, x, G, z, root, 10);
    add(cyl(0.07, 0.11, 8.0, 8), alu, x, G+0.7+4.0, z);
    for(const [dx, dz] of dirs){
      const ex = x + dx*1.4, ez = z + dz*1.4, ty = G+8.5;
      strut([x, ty, z], [ex, ty+0.1, ez], 0.04, alu, root, 5);
      Bb(ex-0.35, ex+0.35, ty-0.12, ty+0.12, ez-0.25, ez+0.25, dark, root, 0.03);
      Bb(ex-0.3, ex+0.3, ty-0.14, ty-0.11, ez-0.2, ez+0.2, lamp, root, 0.005);
    }
  }
  lightPole(20.7, -11.5, [[-1, 0]]); lightPole(20.7, -2.0, [[-1, 0]]);
  lightPole(0.4, -9.6, [[1, 0], [-1, 0]]); lightPole(0.4, 9.6, [[1, 0], [-1, 0]]);
  // landscape strip: trees, shrubs, monument sign, hydrant, EV chargers
  tree(20.8, G+0.12, -13.5, 5.5, 1.0, 0); tree(20.8, G+0.12, -6.8, 6.0, 1.05, 1); tree(20.8, G+0.12, 2.0, 5.6, 1.0, 0);
  for(const z of [-9.5, -8.4, -4.6, -0.2, 0.9, 7.6, 8.6]){ const s = add(new THREE.IcosahedronGeometry(0.4, 0), z > 0 ? leaf : leaf2, 21.0, G+0.4, z); s.scale.set(1, 0.8, 1); }
  {
    Bb(20.55, 21.35, G+0.12, G+0.5, 3.6, 6.8, stone, root, 0.03);
    Bb(20.7, 21.2, G+0.5, G+1.75, 3.8, 6.6, brick, root, 0.02);
    Bb(20.62, 21.28, G+1.75, G+1.88, 3.7, 6.7, stone, root, 0.02);
    for(const sx of [-1, 1]){
      Bb(21.2, 21.26, G+0.85, G+1.55, 4.0, 6.4, stone, root, 0.01);
      Bb(sx > 0 ? 21.26 : 20.64, sx > 0 ? 21.3 : 20.7, G+1.0, G+1.4, 4.2, 5.0, team, root, 0.005);
      for(let k=0;k<4;k++) Bb(sx > 0 ? 21.26 : 20.64, sx > 0 ? 21.29 : 20.7, G+1.12, G+1.28, 5.15+k*0.3, 5.35+k*0.3, bronze, root, 0);
    }
    Bb(20.64, 20.7, G+0.85, G+1.55, 4.0, 6.4, stone, root, 0.01);
    for(const z of [3.9, 6.5]){ Bb(20.2, 20.4, G+0.12, G+0.3, z-0.12, z+0.12, dark, root, 0.02); }    // up-lights
  }
  function hydrant(x, y0, z){
    C(0.17, 0.08, red, x, y0, z, root, 10);
    C(0.12, 0.55, red, x, y0+0.08, z, root, 10);
    add(new THREE.SphereGeometry(0.13, 10, 5, 0, PI*2, 0, PI/2), red, x, y0+0.63, z);
    C(0.03, 0.08, red, x, y0+0.74, z, root, 6);
    for(const d of [-1, 1]){ const n = add(cyl(0.05, 0.05, 0.14, 8), white, x, y0+0.45, z+d*0.17); n.rotation.x = PI/2; }
    const n2 = add(cyl(0.07, 0.07, 0.14, 8), white, x-0.17, y0+0.42, z); n2.rotation.z = PI/2;
  }
  hydrant(20.9, G+0.12, -10.5); hydrant(-19.6, G, 12.6);
  for(const z of [-1.95, 0.75]){
    Bb(20.3, 20.9, G+0.12, G+0.2, z-0.35, z+0.35, conc, root, 0.01);
    Bb(20.45, 20.75, G+0.2, G+1.6, z-0.22, z+0.22, white, root, 0.04);
    Bb(20.42, 20.45, G+1.05, G+1.45, z-0.15, z+0.15, black, root, 0.005);
    Bb(20.41, 20.45, G+1.5, G+1.58, z-0.2, z+0.2, team, root, 0.005);
    Bb(20.38, 20.45, G+0.8, G+0.95, z+0.05, z+0.18, dark, root, 0.005);
    strut([20.4, G+0.85, z+0.12], [20.25, G+0.35, z+0.3], 0.025, black, root, 4);
    C(0.13, 0.9, lineY, 20.15, G+0.16, z-0.45, root, 8);
  }
  // reserved-parking signs at the head of row A
  for(const sd of [-1, 1]) for(let k=0;k<4;k++){
    const z = sd*(2.775 + k*2.75);
    const y0 = Math.abs(z) > 5 ? G+0.15 : G;
    C(0.03, G+1.65-y0, alu, 2.18, y0, z, root, 6);
    Bb(2.2, 2.24, G+1.2, G+1.6, z-0.22, z+0.22, white, root, 0.005);
    Bb(2.24, 2.25, G+1.45, G+1.55, z-0.18, z+0.18, team, root, 0);
  }
  // hairpin stall ends at the aisle
  for(const sd of [-1, 1]) for(let k=0;k<5;k++){ const z = sd*(1.4 + k*2.75); pline(8.0, 8.1, z-0.3, z+0.3); }
  for(let k=0;k<=8;k++){ const z = -14.1 + k*2.7; pline(14.5, 14.6, z-0.3, z+0.3); }
  // bike racks
  for(let k=0;k<4;k++){ const z = -5.3 - k*0.7, x = -4.4;
    strut([x-0.35, P, z], [x-0.35, P+0.75, z], 0.03, steel, root, 5); strut([x+0.35, P, z], [x+0.35, P+0.75, z], 0.03, steel, root, 5);
    strut([x-0.38, P+0.75, z], [x+0.38, P+0.75, z], 0.03, steel, root, 5);
  }
  // lawns and walks along the brick sides of the podium
  for(const sd of [-1, 1]){
    Bb(-18.4, -15.8, P, P+0.05, sd*12.25, sd*13.9, grass, root, 0.01);
    Bb(-14.2, -6.2, P, P+0.05, sd*12.25, sd*13.9, grass, root, 0.01);
    for(let k=0;k<7;k++){ const s = add(new THREE.IcosahedronGeometry(0.42, 0), k%2 ? leaf : leaf2, -13.6+k*1.2, P+0.35, sd*12.75); s.scale.set(1, 0.85, 1); }
    tree(-10.5, P+0.05, sd*13.3, 5.8, 1.2, 1); tree(-17.2, P+0.05, sd*13.2, 5.2, 1.1, 0);
  }
  // podium coping
  Bb(0.85, 1.05, P, P+0.06, -14, -5, stone, root, 0.01); Bb(0.85, 1.05, P, P+0.06, 5, 14, stone, root, 0.01);
  for(const sd of [-1, 1]) Bb(-18.6, 1.05, P, P+0.06, sd*13.85, sd*14.05, stone, root, 0.01);
  Bb(-18.75, -18.55, P, P+0.06, -14, 14, stone, root, 0.01);

  // ---------- rear service yard ----------
  Bb(-21.3, -18.6, G, G+0.1, -13.6, 11.8, conc, root, 0.01);
  // rear door steps and rail (door at z = -1)
  Bb(-19.6, -18.6, G+0.1, G+0.3, -2.0, 0.0, conc, root, 0.02); Bb(-19.25, -18.6, G+0.1, G+0.5, -2.0, 0.0, conc, root, 0.02);
  for(const z of [-2.05, 0.05]){ C(0.03, 0.95, alu, -19.4, G+0.3, z, root, 6); C(0.03, 0.95, alu, -18.75, P, z, root, 6); strut([-19.4, G+1.25, z], [-18.75, P+0.95, z], 0.03, alu); }
  // emergency generator
  {
    Bb(-21.2, -19.0, G+0.1, G+0.55, -11.6, -6.0, dark, root, 0.02);                   // sub-base fuel tank
    Bb(-21.1, -19.1, G+0.55, G+2.35, -11.4, -6.2, hvac, root, 0.04);
    Bb(-21.15, -19.05, G+2.35, G+2.45, -11.45, -6.15, metal, root, 0.02);
    for(let k=0;k<3;k++){ const z0 = -11.2 + k*1.7; Bb(-19.12, -19.06, G+0.7, G+2.2, z0, z0+1.5, metal, root, 0.01); Bb(-19.07, -19.02, G+1.35, G+1.55, z0+1.3, z0+1.38, steel, root, 0.005); }
    for(const z of [-11.4, -6.2]) for(let k=0;k<5;k++) Bb(-20.9, -19.3, G+0.9+k*0.25, G+0.98+k*0.25, z, z + (z < -8 ? -0.06 : 0.06), dark, root, 0.005);
    C(0.11, 1.2, steel, -20.6, G+2.45, -10.6, root, 8); C(0.15, 0.06, steel, -20.6, G+3.65, -10.6, root, 8);
    for(const z of [-12.0, -5.6]) for(const x of [-19.3, -20.8]) C(0.12, 0.95, lineY, x, G+0.1, z, root, 8);
  }
  // pad-mounted transformer
  Bb(-21.1, -19.3, G+0.1, G+0.25, -4.5, -2.5, concD, root, 0.02);
  Bb(-20.95, -19.45, G+0.25, G+1.6, -4.3, -2.7, tgreen, root, 0.03);
  for(let k=0;k<4;k++) Bb(-21.05, -20.95, G+0.4, G+1.4, -4.1+k*0.4, -4.0+k*0.4, tgreen, root, 0.005);
  Bb(-19.45, -19.42, G+1.2, G+1.4, -3.7, -3.3, white, root, 0);
  // utility pole with a drop to the building
  {
    const px = -20.9, pz = 10.8;
    add(cyl(0.13, 0.16, 10, 8), bark, px, G+5, pz);
    Bb(px-0.06, px+0.06, G+9.2, G+9.32, pz-1.0, pz+1.0, bark, root, 0.01);
    for(const dz of [-0.85, 0, 0.85]){ C(0.05, 0.22, white, px, G+9.32, pz+dz, root, 6); }
    C(0.28, 0.8, metal, px+0.35, G+7.6, pz, root, 10);
    Bb(px+0.05, px+0.12, G+7.9, G+8.2, pz-0.06, pz+0.06, steel, root, 0.005);
    strut([px+0.1, G+8.6, pz], [-18.1, 9.0, 9.6], 0.02, black, root, 4);
    Bb(-18.3, -18.0, 8.6, 9.2, 9.45, 9.75, metal, root, 0.01);                          // service head
    strut([-18.15, 8.6, 9.6], [-18.15, P+1.6, 9.6], 0.04, metal, root, 6);              // conduit down
    Bb(-18.35, -18.0, P+1.0, P+1.7, 9.3, 9.9, metal, root, 0.02);                       // meter
    C(0.06, 0.08, white, -18.38, P+1.35, 9.6, root, 8).rotation.z = PI/2;
  }
  // dumpster enclosure
  {
    Bb(-21.3, -21.1, G+0.1, G+1.8, 2.6, 7.8, brick, root, 0.02);
    for(const z of [2.6, 7.6]) Bb(-21.3, -19.2, G+0.1, G+1.8, z, z+0.2, brick, root, 0.02);
    for(const z of [2.6, 7.6]) Bb(-21.35, -19.15, G+1.8, G+1.9, z-0.03, z+0.23, stone, root, 0.01);
    Bb(-21.35, -21.05, G+1.8, G+1.9, 2.6, 7.8, stone, root, 0.01);
    for(const [z0, col] of [[3.0, 0x2f5134], [5.3, 0x2f5134]]){
      const dm = paint(col);
      frustum([[-21.0, z0], [-19.6, z0], [-19.6, z0+2.0], [-21.0, z0+2.0]], [[-21.05, z0-0.05], [-19.45, z0-0.05], [-19.45, z0+2.05], [-21.05, z0+2.05]], G+0.25, G+1.3, dm);
      for(const dz of [0.05, 1.05]) { const l = Bb(-21.05, -19.4, G+1.3, G+1.36, z0+dz-0.05, z0+dz+0.95, black, root, 0.01); l.rotation.z = 0.06; }
      for(const dz of [0.15, 1.85]) for(const dx of [-20.8, -19.8]) C(0.08, 0.1, dark, dx, G+0.1, z0+dz, root, 8);
      Bb(-19.48, -19.3, G+0.7, G+0.9, z0+0.2, z0+1.8, dark, root, 0.01);
    }
  }

  // ---------- solar carport over the left end of row B ----------
  {
    const z0 = -14.0, z1 = -3.4;
    for(const z of [-13.95, -8.7, -3.45]){
      C(0.14, 3.0, steel, 18.8, G, z, root, 10);
      Bb(18.6, 19.0, G, G+0.06, z-0.2, z+0.2, steel, root, 0.01);
      strut([18.8, G+3.0, z], [14.4, G+3.52, z], 0.09, steel, root, 6);                  // cantilever beam
      strut([18.8, G+3.0, z], [19.5, G+2.92, z], 0.09, steel, root, 6);
      strut([18.8, G+2.0, z], [16.8, G+3.24, z], 0.05, steel, root, 5);                   // brace
    }
    for(const x of [14.7, 16.4, 18.0, 19.3]){ const y = G+3.0 + (18.8-x)*0.118 + 0.08; strut([x, y, z0+0.3], [x, y, z1-0.3], 0.05, steel, root, 5); }
    const pm = M(0x1d2a3e, {roughness:0.35}), pf = M(0xb4b8bc, {roughness:0.5});
    for(let i=0;i<4;i++) for(let j=0;j<8;j++){
      const xa = 14.38 + i*1.28, xb = xa + 1.28, za = z0 + j*1.32, zb = za + 1.3;
      const xm = (xa+xb)/2, y = G+3.0 + (18.8-xm)*0.118 + 0.17;
      const pnl = Bb(xa, xb, y-0.035, y+0.035, za, zb, pm, root, 0.01); pnl.rotation.z = -Math.atan(0.118);
    }
    for(const x of [14.38, 19.5]){ const y = G+3.0 + (18.8-x)*0.118 + 0.17; const f = Bb(x-0.04, x+0.04, y-0.08, y+0.08, z0, z0+10.56, pf, root, 0.01); }
  }
  // ---------- STAGE 6: finishing detail ----------
  // sedans
  function sedan(x, z, rot, col){
    const g = group(x, G, z); g.rotation.y = rot;
    const body = paint(col), trim = M(0x202224);
    for(const wx of [1.4, -1.35]) for(const sd of [-1, 1]){
      const t = add(cyl(0.33, 0.33, 0.24, 14), rubber, wx, 0.33, sd*0.8, g); t.rotation.x = PI/2;
      const h = add(cyl(0.19, 0.19, 0.26, 10), alu, wx, 0.33, sd*0.8, g); h.rotation.x = PI/2;
    }
    Bb(-2.35, 2.35, 0.3, 0.92, -0.9, 0.9, body, g, 0.12);
    frustum([[-1.45,-0.84],[0.95,-0.84],[0.95,0.84],[-1.45,0.84]], [[-1.05,-0.7],[0.3,-0.7],[0.3,0.7],[-1.05,0.7]], 0.91, 1.42, wglass, g);
    Bb(-1.1, 0.35, 1.4, 1.46, -0.7, 0.7, body, g, 0.03);
    Bb(-0.42, -0.3, 0.91, 1.42, -0.82, 0.82, body, g, 0.01);
    Bb(-2.3, -1.35, 0.9, 0.98, -0.85, 0.85, body, g, 0.02);                                // boot lid
    Bb(0.9, 2.3, 0.9, 0.96, -0.85, 0.85, body, g, 0.02);                                   // bonnet
    for(const sd of [-1, 1]){
      Bb(2.32, 2.38, 0.65, 0.8, sd*0.55, sd*0.82, lamp, g, 0.01);
      Bb(-2.4, -2.33, 0.68, 0.82, sd*0.55, sd*0.85, red, g, 0.01);
      Bb(0.75, 0.9, 0.95, 1.07, sd*0.88, sd*1.05, body, g, 0.02);
      Bb(-0.33, -0.29, 0.4, 0.9, sd*0.89, sd*0.91, trim, g, 0);
    }
    Bb(2.3, 2.45, 0.3, 0.5, -0.9, 0.9, trim, g, 0.03); Bb(-2.45, -2.3, 0.3, 0.5, -0.9, 0.9, trim, g, 0.03);
    Bb(2.33, 2.4, 0.52, 0.64, -0.4, 0.4, trim, g, 0.01);
    return g;
  }
  sedan(5.4, 8.275, PI, 0x7d1f1c); sedan(17.2, -12.75, 0, 0xc9c9c4); sedan(17.2, -1.95, 0, 0xe4e4e0);
  // soldier course under the fascia band on every bay
  // (added through the facade groups' bays)
  // ladder up the tower to the helipad
  for(const z of [1.9, 2.4]){
    C(0.03, 19.5-RT, steel, -14.5, RT, z, root, 6);
    for(const y of [13.6, 15.4, 17.0]) Bb(-14.52, -14.0, y, y+0.05, z-0.03, z+0.03, steel, root, 0);
    Bb(-14.52, -14.2, 18.4, 18.46, z-0.03, z+0.03, steel, root, 0);
  }
  for(let y=13.15; y<19.3; y+=0.3) Bb(-14.53, -14.47, y, y+0.035, 1.9, 2.4, steel, root, 0);
  strut([-14.5, 19.5, 1.9], [-14.0, 19.5, 1.9], 0.03, steel, root, 5); strut([-14.5, 19.5, 2.4], [-14.0, 19.5, 2.4], 0.03, steel, root, 5);
  for(const z of [1.9, 2.4]) strut([-14.0, 19.5, z], [-14.0, 18.36, z], 0.03, steel, root, 5);
  // vertical sun fins on the tower front
  for(let k=1;k<6;k++){ const z = -4 + k*8/6; Bb(-2.9, -2.45, 6.6, 17.2, z-0.03, z+0.03, alu, root, 0.01); }
  // gas line on supports across the roof to the units
  for(let k=0;k<8;k++){ const x = -17.2 + k*1.3; Bb(x-0.12, x+0.12, RT, RT+0.18, 10.95, 11.2, black, root, 0.01); }
  strut([-17.3, RT+0.25, 11.07], [-8.0, RT+0.25, 11.07], 0.04, lineY, root, 6);
  for(const x of [-15.2, -9.6]) strut([x, RT+0.25, 11.07], [x, RT+0.25, 9.0], 0.035, lineY, root, 6);
  strut([-17.3, RT+0.25, 11.07], [-17.3, 13.6, 11.07], 0.04, lineY, root, 6);
  // second small dish on the right wing
  dish(-11.6, 6.0, 0.6, -2.4, 0.6, RT, 0.8);
  // CCTV poles at the lot corners
  for(const [x, z, a] of [[13.8, -14.0, 0.8], [-21.0, -14.0, -0.8], [13.8, 14.1, 2.4]]){
    C(0.25, 0.4, concD, x, G, z, root, 8); C(0.06, 5.0, alu, x, G+0.4, z, root, 8);
    const cg = group(x, G+5.2, z); cg.rotation.y = a;
    Bb(0, 0.5, 0, 0.06, -0.03, 0.03, alu, cg, 0);
    Bb(0.3, 0.75, -0.25, 0.02, -0.1, 0.1, white, cg, 0.03);
    add(new THREE.SphereGeometry(0.12, 8, 4), dark, 0.75, -0.14, 0, cg);
  }
  // split-system condensers beside the rear door
  for(const z of [1.2, 2.4]){
    Bb(-19.45, -18.65, G+0.1, G+0.22, z-0.5, z+0.5, concD, root, 0.01);
    Bb(-19.4, -18.7, G+0.22, G+1.05, z-0.45, z+0.45, hvac, root, 0.03);
    C(0.27, 0.04, dark, -19.05, G+1.05, z, root, 12);
    for(let k=0;k<3;k++) Bb(-19.42, -19.4, G+0.35+k*0.22, G+0.45+k*0.22, z-0.4, z+0.4, dark, root, 0);
    strut([-18.7, G+0.8, z], [-18.2, G+0.8, z], 0.025, metal, root, 5);
  }
  // fence finials, mid rails, storm drains, wedge barrier
  for(let k=0;k<=10;k++){ const z = -14.9 + 24.1*k/10; add(new THREE.ConeGeometry(0.08, 0.2, 4), black, 21.85, G+2.05, z); }
  chainLinkRail([-21.5, -14.5], [21.8, -14.5]); chainLinkRail([-21.5, 14.5], [14.5, 14.5]); chainLinkRail([-21.5, -14.5], [-21.5, 14.5]);
  function chainLinkRail(a, b){ strut([a[0], G+1.2, a[1]], [b[0], G+1.2, b[1]], 0.015, alu, root, 4); }
  for(const [x, z] of [[11.3, -12.5], [11.3, 12.5], [11.3, 0.0], [-20.0, -1.0]]) Bb(x-0.4, x+0.4, G-0.004, G+0.012, z-0.25, z+0.25, black, root, 0.005);
  Bb(20.5, 21.3, G, G+0.05, 9.8, 14.4, steel, root, 0.01);
  { const w = Bb(20.55, 20.95, G+0.05, G+0.35, 9.9, 14.3, lineY, root, 0.02); }
  for(let k=0;k<5;k++) Bb(20.55, 20.95, G+0.35, G+0.37, 10.1+k*0.9, 10.5+k*0.9, black, root, 0);
  // flag and sign spotlights
  for(const [x, z] of [[-1.6, -8.0], [-3.2, -8.0]]) { Bb(x-0.12, x+0.12, P, P+0.15, z-0.12, z+0.12, dark, root, 0.01); Bb(x-0.08, x+0.08, P+0.15, P+0.18, z-0.08, z+0.08, lamp, root, 0); }
  // shrubs around the island and the podium corners
  for(const [x, z] of [[15.2, 8.5], [16.4, 8.6], [21.4, 8.3], [0.3, 13.4], [0.3, -13.4], [-0.6, 13.4], [-0.6, -13.4]]){
    const y = x > 10 ? G+0.18 : P; const s = add(new THREE.IcosahedronGeometry(0.4, 0), leaf2, x, y+0.28, z); s.scale.set(1, 0.8, 1);
  }
  // trash and recycling by the benches
  for(const z of [10.4, -12.0]){ C(0.24, 0.85, bronze, -4.3, P, z, root, 10); C(0.26, 0.05, dark, -4.3, P+0.85, z, root, 10); }
  // walk lights and side walks on the podium lawns
  for(const sd of [-1, 1]){
    Bb(-15.8, -14.2, P, P+0.03, sd*12.2, sd*13.9, concD, root, 0.005);
    for(const x of [-16.1, -13.9]) for(const z of [sd*12.6, sd*13.6]){ C(0.08, 0.75, bronze, x, P, z, root, 8); C(0.1, 0.1, lamp, x, P+0.75, z, root, 8); C(0.12, 0.04, bronze, x, P+0.85, z, root, 8); }
  }
  // picnic table on the right lawn (staff break area)
  { const x = -8.2, z = 13.1;
    Bb(x-0.9, x+0.9, P+0.72, P+0.78, z-0.4, z+0.4, bark, root, 0.01);
    for(const d of [-1, 1]) Bb(x-0.9, x+0.9, P+0.42, P+0.47, z+d*0.6-0.15, z+d*0.6+0.15, bark, root, 0.01);
    for(const dx of [-0.6, 0.6]) Bb(x+dx-0.04, x+dx+0.04, P, P+0.72, z-0.75, z+0.75, steel, root, 0.01);
  }
  // direction sign by the entry and a light on the island
  C(0.04, 2.0, alu, 15.3, G+0.18, 8.0, root, 6); Bb(15.26, 15.34, G+1.6, G+2.2, 7.5, 8.5, white, root, 0.01); Bb(15.34, 15.36, G+1.95, G+2.1, 7.6, 8.4, team, root, 0);
  lightPole(16.8, 8.2, [[0, 1]]);
  // more shrubs along the street fence
  for(const z of [-14.3, -12.0, -11.2, -5.6, -3.2, 3.2, 4.5]){ const s = add(new THREE.IcosahedronGeometry(0.36, 0), leaf, 21.45, G+0.36, z); s.scale.set(1, 0.8, 1); }
  // booth radio antenna
  C(0.02, 1.4, dark, 19.2, G+0.18+2.6, 9.15, root, 5);
}});
