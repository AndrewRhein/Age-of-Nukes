registerVehicle({ id:'hq-rts', name:'Headquarters (standalone)', nation:'United States', role:'Command centre and starting base', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats, team} = K;
  const PI = Math.PI;
  const root = K.root;

  // ---------- materials ----------
  const brick  = paint(0x8f4c39), brickD = paint(0x74402f), stone = paint(0xcdc5b0), conc = paint(0xb6b2a8),
        concD  = paint(0x9d998f), lineY = M(0xd8b23c),
        alu    = M(0x9aa0a6, {roughness:0.5}), bronze = M(0x3d4044, {roughness:0.6}), cglass = M(0x46697a, {roughness:0.25}),
        wglass = M(0x2e5266, {roughness:0.3}), roofm = paint(0xa8a7a1), hvac = paint(0xaeb0aa), metal = paint(0x878b8e),
        dark   = mats.dark, steel = mats.steel, lamp = mats.lamp, white = M(0xe8e8e4), red = M(0xb3261e),
        black  = M(0x1c1d1f), spandrel = M(0x2b3237, {roughness:0.4});

  const Bb = (x0,x1,y0,y1,z0,z1,mat,p=root,bev=0.03) => {
    if(x1<x0) [x0,x1]=[x1,x0]; if(y1<y0) [y0,y1]=[y1,y0]; if(z1<z0) [z0,z1]=[z1,z0];
    return add(box(x1-x0, y1-y0, z1-z0, bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, p);
  };
  const UP = new THREE.Vector3(0,1,0);
  function strut(a, b, r, mat, p=root, seg=6){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  const C = (r, h, mat, x, y0, z, p=root, seg=12) => add(cyl(r, r, h, seg), mat, x, y0 + h/2, z, p);

  // ---------- plan ----------
  // lot 44 x 30 (x -22..22, z -15..15). Brick block x[-20,10] z[-13.5,13.5], 5 storeys;
  // glass tower x[-10,14] z[-5.5,5.5] rising to ~34 m; portico x[14,19.7] z[-7.2,7.2].
  const P = 0.75;                          // plinth top
  const HT = 20.0, PT = 20.75;             // brick wall top / parapet top (above P)
  const TT = P + 33;                       // glass tower top
  const RT = P + HT + 0.1;                 // brick roof surface

  // ---------- plinth ----------
  Bb(-22, 22, 0, 0.2, -15, 15, concD, root, 0.03);                 // thin pad
  Bb(-21, 21, 0.2, P, -14.4, 14.4, stone, root, 0.04);              // building plinth
  for(const sd of [-1, 1]) Bb(-21.05, 21.05, P-0.12, P, sd*14.32, sd*14.45, concD, root, 0.01);   // plinth coping
  Bb(-21.12, -20.98, P-0.12, P, -14.4, 14.4, concD, root, 0.01);
  // front steps up to the portico
  for(let k=0;k<3;k++){ const y = 0.2 + (k+1)*(P-0.2)/3; Bb(21 - 0.0, 22 - k*0.33, 0.2, y, -6.5, 6.5, conc, root, 0.02);
    Bb(21.97 - k*0.33, 22.02 - k*0.33, y-0.03, y+0.005, -6.45, 6.45, lineY, root, 0.005); }
  for(const z of [-6.6, 6.6]) Bb(20.9, 22, 0.2, P+0.15, z-0.25, z+0.25, stone, root, 0.03);   // cheek walls
  for(const z of [-2.2, 2.2]){                                                               // handrails
    C(0.03, 0.95, alu, 21.85, 0.2+(P-0.2)/3, z, root, 6); C(0.03, 0.95, alu, 21.1, P, z, root, 6);
    strut([21.85, 0.2+(P-0.2)/3+0.95, z], [21.1, P+0.95, z], 0.03, alu);
  }

  // ---------- mass ----------
  Bb(-20, 10, P, P+HT, -13.5, 13.5, brickD, root, 0.02);
  Bb(-19.7, 9.7, P+HT, P+HT+0.1, -13.2, 13.2, roofm, root, 0.01);
  // parapets
  Bb(-20, 10, P+HT, P+PT, -13.5, -13.2, brickD); Bb(-20, 10, P+HT, P+PT, 13.2, 13.5, brickD);
  Bb(-20, -19.7, P+HT, P+PT, -13.2, 13.2, brickD);
  Bb(9.7, 10, P+HT, P+PT, -13.2, -5.5, brickD); Bb(9.7, 10, P+HT, P+PT, 5.5, 13.2, brickD);
  // glass tower
  Bb(-10, 14, P, TT, -5.5, 5.5, cglass, root, 0.01);

  // ---------- brick facades ----------
  function door(g, xc){
    Bb(xc-0.72, xc+0.72, 0, 2.5, 0, 0.1, bronze, g, 0.01);
    Bb(xc-0.62, xc-0.01, 0.02, 2.38, 0.05, 0.15, metal, g, 0.01);
    Bb(xc+0.01, xc+0.62, 0.02, 2.38, 0.05, 0.15, metal, g, 0.01);
    Bb(xc-0.4, xc-0.12, 1.55, 2.1, 0.12, 0.16, wglass, g, 0.005);
    Bb(xc+0.12, xc+0.4, 1.55, 2.1, 0.12, 0.16, wglass, g, 0.005);
    Bb(xc-0.5, xc-0.06, 0.98, 1.04, 0.15, 0.21, alu, g, 0.005);
    Bb(xc+0.06, xc+0.5, 0.98, 1.04, 0.15, 0.21, alu, g, 0.005);
    Bb(xc-1.0, xc+1.0, 2.72, 2.86, 0, 1.0, metal, g, 0.02);
    for(const s of [-0.9, 0.9]) strut([xc+s, 3.45, 0.02], [xc+s, 2.86, 0.95], 0.025, steel, g, 5);
    Bb(xc-0.14, xc+0.14, 2.52, 2.72, 0.3, 0.5, dark, g, 0.01);
    Bb(xc-0.12, xc+0.12, 2.5, 2.53, 0.33, 0.47, lamp, g, 0.005);
  }
  const FLOORS = 5;
  function facade(px, pz, rot, len, nb, opt={}){
    const g = group(px, P, pz); g.rotation.y = rot;
    const bw = len/nb, L2 = len/2, doors = opt.doors || [], pipes = opt.pipes || [];
    for(let f=1; f<FLOORS; f++){ const fy = f*4; Bb(-L2-0.1, L2+0.1, fy-0.15, fy+0.2, 0, 0.1, stone, g); }   // floor-line bands
    Bb(-L2-0.13, L2+0.13, PT, PT+0.17, -0.34, 0.13, stone, g);                                // parapet coping
    Bb(-L2-0.1, L2+0.1, PT-0.35, PT-0.12, 0, 0.18, stone, g, 0.02);                           // cornice
    for(let i=0;i<=nb;i++){                                                                  // brick piers
      const x = -L2 + i*bw, e = (i===0 || i===nb);
      Bb(e ? x-0.16 : x-0.22, e ? x+0.16 : x+0.22, 0, PT, 0, 0.16, brick, g, 0.02);
      Bb(e ? x-0.2 : x-0.26, e ? x+0.2 : x+0.26, 0, 0.9, 0, 0.2, stone, g, 0.02);
    }
    for(let i=0;i<nb;i++){
      const xc = -L2 + (i+0.5)*bw, w = bw - 0.8, x0 = xc - w/2, x1 = xc + w/2, a = xc - bw/2 + 0.22, b = xc + bw/2 - 0.22;
      Bb(a, b, HT-0.38, HT+0.18, 0, 0.12, team, g, 0.01);                                    // team fascia band (segmented)
      Bb(a, b, HT-0.5, HT-0.38, 0, 0.07, brick, g, 0.01);
      Bb(a, b, HT+0.18, HT+0.32, 0, 0.07, brick, g, 0.01);
      if(doors.includes(i)){ Bb(a, xc-0.72, 0, 0.9, 0, 0.12, stone, g); Bb(xc+0.72, b, 0, 0.9, 0, 0.12, stone, g); }
      else Bb(a, b, 0, 0.9, 0, 0.12, stone, g);
      for(let f=0; f<FLOORS; f++){
        if(f===0 && doors.includes(i)){ door(g, xc); continue; }
        const sy = f===0 ? 1.15 : f*4 + 1.0, h = 2.2;
        Bb(x0, x1, sy, sy+h, 0, 0.03, wglass, g, 0.005);
        Bb(x0-0.06, x1+0.06, sy+h, sy+h+0.08, 0, 0.07, bronze, g, 0.01);
        Bb(x0-0.06, x1+0.06, sy-0.05, sy+0.02, 0, 0.07, bronze, g, 0.01);
        Bb(x0-0.06, x0, sy, sy+h, 0, 0.07, bronze, g, 0.01);
        Bb(x1, x1+0.06, sy, sy+h, 0, 0.07, bronze, g, 0.01);
        Bb(xc-0.03, xc+0.03, sy, sy+h, 0, 0.06, bronze, g, 0.01);
        Bb(x0, x1, sy+1.55, sy+1.6, 0, 0.055, bronze, g, 0.01);
        Bb(x0-0.12, x1+0.12, sy-0.15, sy-0.05, 0, 0.2, stone, g, 0.02);
        Bb(x0-0.14, x1+0.14, sy+h+0.08, sy+h+0.3, 0, 0.06, stone, g, 0.01);
      }
    }
    for(const i of pipes){
      const x = -L2 + i*bw;
      C(0.08, HT+0.15, metal, x, 0, 0.27, g, 8);
      Bb(x-0.22, x+0.22, HT, HT+0.5, 0.16, 0.5, metal, g, 0.02);
      Bb(x-0.12, x+0.12, HT+0.5, HT+0.68, -0.1, 0.38, metal, g, 0.01);
      Bb(x-0.16, x+0.16, 0, 0.06, 0.1, 0.42, concD, g, 0.01);
      for(let y=2; y<HT; y+=3) Bb(x-0.12, x+0.12, y, y+0.08, 0.16, 0.38, steel, g, 0.005);   // pipe straps
    }
    for(const i of (opt.lights || [])){
      const x = -L2 + i*bw;
      Bb(x-0.16, x+0.16, 3.25, 3.55, 0.16, 0.36, dark, g, 0.02);
      Bb(x-0.12, x+0.12, 3.22, 3.26, 0.2, 0.34, lamp, g, 0.005);
    }
    for(const i of (opt.cams || [])){
      const x = -L2 + i*bw;
      Bb(x-0.06, x+0.06, 6.0, 6.2, 0.16, 0.55, steel, g, 0.01);
      Bb(x-0.1, x+0.1, 5.8, 6.02, 0.4, 0.75, white, g, 0.03);
      Bb(x-0.07, x+0.07, 5.83, 5.98, 0.75, 0.78, dark, g, 0.005);
    }
    return g;
  }
  facade(-5, 13.5, 0, 30, 12, {doors:[2], pipes:[4, 8], lights:[2, 3, 9], cams:[0, 12]});
  facade(-5, -13.5, PI, 30, 12, {doors:[9], pipes:[4, 8], lights:[3, 9, 10], cams:[0, 12]});
  facade(-20, 0, -PI/2, 27, 11, {doors:[5], pipes:[2, 9], lights:[5, 6], cams:[0, 11]});
  facade(10, -9.5, PI/2, 8, 3, {lights:[1, 2], cams:[3]});
  facade(10,  9.5, PI/2, 8, 3, {lights:[1, 2], cams:[0]});

  // stone quoins on the four building corners
  for(const [cx, cz] of [[10, 13.5], [10, -13.5], [-20, 13.5], [-20, -13.5]]){
    const sx = Math.sign(cx + 5), sz = Math.sign(cz);
    for(let k=0, y=P+0.95; y < P+HT-0.6; k++, y += 0.75){
      const long = k % 2 === 0, y1 = y + 0.6;
      // on the side face (z = cz) and on the end face (x = cx)
      Bb(cx - sx*(long ? 1.0 : 0.6), cx + sx*0.2, y, y1, cz, cz + sz*0.24, stone, root, 0.03);
      Bb(cx, cx + sx*0.24, y, y1, cz - sz*(long ? 0.6 : 1.0), cz + sz*0.2, stone, root, 0.03);
    }
  }

  // ---------- glass tower: curtain wall ----------
  const PTa = P + PT;                       // brick parapet top, absolute
  // front face x = 14
  for(let i=0;i<=8;i++){ const z = -5.5 + i*11/8; Bb(14, 14.12, P, TT, z-0.06, z+0.06, alu, root, 0.01); }
  for(let k=1;k<=8;k++){
    const y = P + 4*k;
    Bb(14, 14.05, y-0.1, y+0.5, -5.5, 5.5, spandrel, root, 0.005);
    Bb(14, 14.12, y-0.13, y-0.07, -5.5, 5.5, alu, root, 0.01);
    Bb(14, 14.12, y+0.47, y+0.53, -5.5, 5.5, alu, root, 0.01);
  }
  for(let k=3;k<8;k++) Bb(14, 14.09, P+4*k+2.6, P+4*k+2.66, -5.5, 5.5, alu, root, 0.01);   // transoms
  for(let i=1;i<8;i++){ const z = -5.5 + i*11/8; Bb(14.1, 14.6, P+10.6, TT-0.1, z-0.04, z+0.04, alu, root, 0.01); }  // sun fins
  // side faces z = ±5.5
  for(const sd of [-1, 1]){
    const z0 = sd*5.5, z1 = sd*5.62;
    for(let i=0;i<=18;i++){
      const x = 14 - i*24/18;
      Bb(x-0.06, x+0.06, x >= 9.9 ? P : PTa, TT, z0, z1, alu, root, 0.01);
    }
    for(let k=1;k<=8;k++){
      const y = P + 4*k, xa = y < PTa ? 10 : -10;
      Bb(xa, 14, y-0.1, y+0.5, z0, sd*5.55, spandrel, root, 0.005);
      Bb(xa, 14, y-0.13, y-0.07, z0, z1, alu, root, 0.01);
      Bb(xa, 14, y+0.47, y+0.53, z0, z1, alu, root, 0.01);
    }
    // vertical team stripe down the tower corner
    Bb(13.62, 14.14, P+11, TT-1.2, sd*5.5, sd*5.66, team, root, 0.01);
  }
  // rear face x = -10 above the brick roof
  for(let i=0;i<=8;i++){ const z = -5.5 + i*11/8; Bb(-10.12, -10, PTa, TT, z-0.06, z+0.06, alu, root, 0.01); }
  for(let k=6;k<=8;k++){
    const y = P + 4*k;
    Bb(-10.05, -10, y-0.1, y+0.5, -5.5, 5.5, spandrel, root, 0.005);
    Bb(-10.12, -10, y-0.13, y-0.07, -5.5, 5.5, alu, root, 0.01);
    Bb(-10.12, -10, y+0.47, y+0.53, -5.5, 5.5, alu, root, 0.01);
  }
  // window-washing davits on the crown
  // crown
  Bb(-10.35, 14.35, TT, TT+1.4, -5.85, 5.85, stone, root, 0.05);
  Bb(-10.45, 14.45, TT+1.4, TT+1.6, -5.95, 5.95, stone, root, 0.03);
  Bb(14.35, 14.43, TT+0.35, TT+1.05, -5.6, 5.6, team, root, 0.01);           // crown team bands, all four sides
  Bb(-10.43, -10.35, TT+0.35, TT+1.05, -5.6, 5.6, team, root, 0.01);
  for(const sd of [-1, 1]) Bb(-10.1, 14.1, TT+0.35, TT+1.05, sd*5.85, sd*5.93, team, root, 0.01);
  const TR = TT + 1.6;                                                       // tower roof deck
  Bb(-10.1, 14.1, TR, TR+0.06, -5.6, 5.6, roofm, root, 0.01);
  // crown parapet rails
  for(const sd of [-1, 1]) Bb(-10.45, 14.45, TR, TR+0.5, sd*5.75, sd*5.95, stone, root, 0.02);
  Bb(-10.45, -10.25, TR, TR+0.5, -5.75, 5.75, stone, root, 0.02);
  Bb(14.25, 14.45, TR, TR+0.5, -5.75, 5.75, stone, root, 0.02);

  // ---------- tower roof: helipad, mast, antennas ----------
  const HY = TR + 0.06;
  Bb(3.6, 13.4, HY, HY+0.12, -4.9, 4.9, M(0x45474b), root, 0.02);
  { const ring = add(new THREE.TorusGeometry(3.7, 0.16, 3, 40), lineY, 8.5, HY+0.13, 0); ring.rotation.x = PI/2; }
  for(const sd of [-1, 1]) Bb(7.0, 10.0, HY+0.12, HY+0.14, sd*1.0, sd*1.4, white, root, 0);
  Bb(8.3, 8.7, HY+0.12, HY+0.14, -1.0, 1.0, white, root, 0);
  for(let k=0;k<16;k++){ const a = k/16*2*PI; C(0.08, 0.14, M(0x3bbf5a), 8.5 + Math.cos(a)*4.4, HY+0.12, Math.sin(a)*4.4, root, 6); }
  // pad support pedestals
  for(const x of [4.2, 8.5, 12.8]) for(const z of [-4.3, 0, 4.3]) Bb(x-0.25, x+0.25, TR+0.06, HY, z-0.25, z+0.25, steel, root, 0.01);
  // stair from the deck up onto the pad
  for(let k=0;k<2;k++) Bb(2.9+k*0.35, 3.65, HY-0.05+k*0.0, HY+0.06*(k+1), -0.6, 0.6, steel, root, 0.01);
  // windsock
  C(0.05, 3.0, steel, 13.6, TR+0.1, 5.3, root, 6);
  { const sock = add(new THREE.ConeGeometry(0.26, 1.3, 10, 1, true), M(0xe8742a, {side:THREE.DoubleSide}), 13.6, TR+2.85, 5.97); sock.rotation.x = PI/2 + 0.2; }
  C(0.28, 0.05, steel, 13.6, TR+2.86, 5.3, root, 10);
  Bb(13.4, 13.8, TR+0.06, TR+0.18, 5.1, 5.5, steel, root, 0.01);

  // lattice communications mast
  function mast(cx, cz, y0, H){
    const g = group(cx, y0, cz);
    Bb(-1.6, 1.6, 0, 0.3, -1.6, 1.6, concD, g, 0.03);
    const R0 = 1.2, R1 = 0.36, lev = 12;
    const pt = (k, t) => { const r = R0 + (R1-R0)*t, a = k*2*PI/3 + PI/6; return [Math.cos(a)*r, 0.3 + t*H, Math.sin(a)*r]; };
    for(let k=0;k<3;k++){ strut(pt(k,0), pt(k,1), 0.08, steel, g, 6); const p = pt(k,0); Bb(p[0]-0.22, p[0]+0.22, 0.3, 0.38, p[2]-0.22, p[2]+0.22, steel, g, 0.01); }
    for(let l=0;l<lev;l++){
      const t0 = l/lev, t1 = (l+1)/lev;
      for(let k=0;k<3;k++){ const k2 = (k+1)%3; strut(pt(k,t1), pt(k2,t1), 0.035, steel, g, 4); strut(pt(k,t0), pt(k2,t1), 0.026, steel, g, 4); }
    }
    const tt = 0.3 + H;
    Bb(-0.6, 0.6, tt, tt+0.1, -0.6, 0.6, steel, g, 0.01);
    C(0.06, 3.6, steel, 0, tt+0.1, 0, g, 8);
    C(0.13, 0.24, red, 0, tt+3.7, 0, g, 10);
    Bb(-0.45, 0.45, tt+1.4, tt+1.7, -0.07, 0.07, team, g, 0.01);               // team flag plate on the mast
    for(const [dy, dx] of [[1.0, 0.4], [2.2, -0.35]]){ Bb(Math.min(0, dx)-0.03, Math.max(0, dx)+0.03, tt+dy, tt+dy+0.06, -0.03, 0.03, steel, g, 0); C(0.018, 1.3, dark, dx, tt+dy+0.06, 0, g, 5); }
    for(let k=0;k<3;k++){                                                                  // sector panels
      for(const tt0 of [0.9, 0.7]){
        const p = pt(k, tt0), a = k*2*PI/3 + PI/6, ox = Math.cos(a), oz = Math.sin(a);
        const pg = group(p[0]+ox*0.12, p[1], p[2]+oz*0.12, g); pg.rotation.y = -a;
        Bb(0.0, 0.18, -0.85, 0.85, -0.2, 0.2, white, pg, 0.03);
        Bb(-0.12, 0.02, 0.35, 0.43, -0.05, 0.05, steel, pg, 0.005); Bb(-0.12, 0.02, -0.43, -0.35, -0.05, 0.05, steel, pg, 0.005);
      }
    }
    for(const [k, t, rr] of [[0, 0.45, 0.55], [1, 0.55, 0.45], [2, 0.5, 0.4]]){            // microwave drums
      const p = pt(k, t), a = k*2*PI/3 + PI/6, ox = Math.cos(a), oz = Math.sin(a);
      const dg = group(p[0]+ox*0.18, p[1], p[2]+oz*0.18, g); dg.rotation.y = -a;
      const d = add(cyl(rr, rr, 0.34, 16), metal, 0.17, 0, 0, dg); d.rotation.z = PI/2;
      const f = add(cyl(rr*0.97, rr*0.97, 0.04, 16), white, 0.36, 0, 0, dg); f.rotation.z = PI/2;
      Bb(-0.15, 0.02, -0.04, 0.04, -0.04, 0.04, steel, dg, 0);
    }
    for(let k=0;k<16;k++){ const p = pt(0, (k+0.5)/16.5); Bb(p[0]-0.12, p[0]+0.02, p[1]-0.02, p[1]+0.02, p[2]-0.22, p[2]+0.22, dark, g, 0); }
    return g;
  }
  mast(-6.2, 0, TR+0.06, 12);
  // equipment shelter beside the mast
  Bb(-9.6, -8.2, TR+0.06, TR+2.0, -4.8, -2.4, hvac, root, 0.03);
  Bb(-9.7, -8.1, TR+2.0, TR+2.1, -4.9, -2.3, metal, root, 0.01);
  Bb(-8.22, -8.16, TR+0.2, TR+1.9, -4.2, -3.2, metal, root, 0.005);
  strut([-8.2, TR+1.6, -2.6], [-6.6, TR+1.4, -0.6], 0.06, dark);
  // whip antennas and aviation light posts on the crown corners
  for(const [x, z, h] of [[-9.8, 5.3, 3.2], [-9.8, -5.3, 2.6], [13.8, -5.3, 2.4], [2.6, 5.3, 2.0], [2.6, -5.3, 2.8]]){
    Bb(x-0.18, x+0.18, TR+0.06, TR+0.2, z-0.18, z+0.18, steel, root, 0.01);
    C(0.03, h, dark, x, TR+0.2, z, root, 6);
    C(0.06, 0.1, red, x, TR+0.2+h, z, root, 8);
  }
  // satellite dish
  const dishMat = M(0xe2e2dd, {side:THREE.DoubleSide});
  function dish(x, z, r, az, tilt, y0, post=1.2){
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
  dish(-2.0, -3.6, 1.0, -0.5, 0.65, TR+0.06, 1.0);
  dish(-2.0, 3.6, 0.8, 0.5, 0.7, TR+0.06, 0.9);
  // window-washing davits on the crown corners
  for(const [x, z, a] of [[13.6, 5.2, -PI/4], [-9.6, 5.2, PI/4 - PI/2]]){
    const g = group(x, TR+0.06, z); g.rotation.y = a;
    Bb(-0.35, 0.35, 0, 0.15, -0.35, 0.35, steel, g, 0.01);
    C(0.08, 1.8, lineY, 0, 0.15, 0, g, 8);
    strut([0, 1.9, 0], [1.1, 2.1, 0], 0.06, lineY, g, 6);
    C(0.025, 0.4, dark, 1.1, 1.7, 0, g, 5);
  }

  // ---------- portico ----------
  const CX = 19.0, CH = 8.6;                                                // column line, column height
  const colZ = [-6.2, -3.72, -1.24, 1.24, 3.72, 6.2];
  for(const z of colZ){
    Bb(CX-0.65, CX+0.65, P, P+0.45, z-0.65, z+0.65, stone, root, 0.04);       // plinth block
    C(0.55, 0.2, stone, CX, P+0.45, z, root, 16);                             // torus base
    add(cyl(0.42, 0.48, CH-1.05, 16), stone, CX, P+0.65+(CH-1.05)/2, z);      // shaft (slight entasis)
    for(let k=0;k<8;k++){ const a = k/8*2*PI + PI/8; Bb(CX+Math.cos(a)*0.43-0.03, CX+Math.cos(a)*0.43+0.03, P+0.9, P+CH-0.55, z+Math.sin(a)*0.43-0.03, z+Math.sin(a)*0.43+0.03, concD, root, 0); }  // fluting
    C(0.55, 0.2, stone, CX, P+CH-0.4, z, root, 16);                           // echinus
    Bb(CX-0.65, CX+0.65, P+CH-0.2, P+CH, z-0.65, z+0.65, stone, root, 0.03);  // abacus
    Bb(CX-0.3, CX+0.3, P+CH-0.78, P+CH-0.4, z-0.3, z+0.3, bronze, root, 0.02); // lantern bracket
  }
  // matching pilasters against the tower
  for(const z of [-6.2, 6.2]){
    Bb(14.12, 14.9, P, P+CH, z-0.45, z+0.45, stone, root, 0.03);
    Bb(14.12, 15.05, P+CH-0.3, P+CH, z-0.6, z+0.6, stone, root, 0.02);
  }
  // portico floor
  Bb(14.12, 19.9, P, P+0.08, -7.0, 7.0, conc, root, 0.01);
  for(let k=1;k<6;k++) Bb(14.12+k*0.96, 14.16+k*0.96, P+0.08, P+0.09, -7.0, 7.0, concD, root, 0);
  // entablature
  const EY = P + CH;
  Bb(14.12, 19.75, EY, EY+0.5, -7.1, 7.1, stone, root, 0.03);                // architrave
  Bb(14.12, 19.8, EY+0.5, EY+1.5, -7.2, 7.2, stone, root, 0.03);             // frieze
  Bb(19.8, 19.88, EY+0.68, EY+1.32, -6.9, 6.9, team, root, 0.01);            // team frieze band (front)
  for(const sd of [-1, 1]) Bb(14.4, 19.6, EY+0.68, EY+1.32, sd*7.2, sd*7.28, team, root, 0.01);
  for(let k=0;k<9;k++) Bb(19.86, 19.92, EY+0.82, EY+1.18, -3.6+k*0.9, -3.6+k*0.9+0.6, bronze, root, 0.005);  // letter blanks
  Bb(14.12, 20.05, EY+1.5, EY+1.8, -7.45, 7.45, stone, root, 0.03);          // cornice
  for(let k=0;k<15;k++){ const z = -7.0 + k*1.0; Bb(19.8, 20.0, EY+1.36, EY+1.5, z-0.12, z+0.12, stone, root, 0.01); }  // dentils
  // pediment
  const PY = EY + 1.8, PH = 2.6;
  frustum([[19.1,-7.3],[19.85,-7.3],[19.85,7.3],[19.1,7.3]], [[19.1,0],[19.85,0],[19.85,0],[19.1,0]], PY, PY+PH, stone);
  for(const sd of [-1, 1]){                                                  // raking cornices
    const L = Math.hypot(7.5, PH), m = add(box(0.95, 0.28, L, 0.03), stone, 19.55, PY + PH/2 + 0.12, sd*3.75);
    m.rotation.x = sd * Math.atan2(PH, 7.5);
  }
  { const d = add(cyl(0.85, 0.85, 0.1, 20), team, 19.88, PY+0.95, 0); d.rotation.z = PI/2; }   // team roundel
  { const d = add(cyl(1.0, 1.0, 0.06, 20), bronze, 19.85, PY+0.95, 0); d.rotation.z = PI/2; }
  add(new THREE.SphereGeometry(0.22, 10, 6), stone, 19.5, PY+PH+0.25, 0);      // acroterion
  // portico roof behind the pediment
  Bb(14.12, 19.1, PY, PY+0.15, -7.3, 7.3, roofm, root, 0.01);
  for(const sd of [-1, 1]) Bb(14.12, 19.1, PY, PY+0.55, sd*7.15, sd*7.45, stone, root, 0.02);
  // soffit lights
  for(const x of [15.4, 17.4]) for(const z of [-4.5, -1.5, 1.5, 4.5]) Bb(x-0.25, x+0.25, EY-0.04, EY, z-0.25, z+0.25, lamp, root, 0.005);
  // hanging lanterns
  for(const z of [-2.5, 2.5]){
    C(0.02, 1.4, dark, 16.6, EY-1.4, z, root, 4);
    Bb(16.4, 16.8, EY-2.0, EY-1.4, z-0.2, z+0.2, bronze, root, 0.03);
    Bb(16.44, 16.76, EY-1.9, EY-1.5, z-0.22, z+0.22, lamp, root, 0.005);
  }
  // glass vestibule
  Bb(14.12, 15.4, P, P+4.0, -3.0, 3.0, cglass, root, 0.01);
  Bb(14.12, 15.5, P+4.0, P+4.25, -3.1, 3.1, alu, root, 0.02);
  for(const z of [-3.0, -1.5, 0, 1.5, 3.0]) Bb(15.34, 15.46, P, P+4.0, z-0.05, z+0.05, alu, root, 0.01);
  for(const z of [-3.0, 3.0]) Bb(14.12, 15.4, P, P+4.0, z-0.05, z+0.05, alu, root, 0.01);
  Bb(15.34, 15.46, P+2.85, P+2.92, -3.0, 3.0, alu, root, 0.005);
  for(const z of [-0.75, 0.75]) Bb(15.4, 15.5, P+1.0, P+1.06, z-0.5, z+0.5, alu, root, 0.005);
  Bb(15.4, 16.4, P+0.08, P+0.1, -1.5, 1.5, black, root, 0.005);               // entry mat
  // security bollards along the portico edge (part of the plinth)
  for(const z of [-5.0, -2.5, 0, 2.5, 5.0]){ C(0.15, 0.9, steel, 20.5, P, z, root, 10); C(0.16, 0.12, team, 20.5, P+0.68, z, root, 10); }

  // ---------- flagpole on the portico roof ----------
  {
    const fx = 16.2, fz = -6.3, fy = PY + 0.15;
    Bb(fx-0.55, fx+0.55, fy, fy+0.45, fz-0.55, fz+0.55, stone, root, 0.03);
    Bb(fx-0.3, fx+0.3, fy+0.45, fy+0.7, fz-0.3, fz+0.3, bronze, root, 0.02);
    const PL = 17.0;
    add(cyl(0.1, 0.18, PL, 10), alu, fx, fy+0.7+PL/2, fz);
    add(new THREE.SphereGeometry(0.28, 10, 6), mats.brass, fx, fy+0.7+PL+0.18, fz);
    Bb(fx-0.14, fx+0.14, fy+0.7+PL-0.3, fy+0.7+PL, fz-0.14, fz+0.14, alu, root, 0.01);   // truck
    const bh = 3.2, seg = 1.5, by = fy + 0.7 + PL - 0.35 - bh/2;
    for(let k=0;k<4;k++){
      const b = add(box(0.06, bh - k*0.06, seg+0.04, 0.005), team, fx + (k%2 ? 0.1 : 0), by - k*0.03, fz - 0.16 - seg/2 - k*seg);
      b.rotation.y = k%2 ? -0.12 : 0.1;
    }
    Bb(fx-0.03, fx+0.03, by-bh/2, by+bh/2, fz-0.2, fz-0.1, white, root, 0.005);              // hoist sleeve
    strut([fx+0.14, fy+1.6, fz], [fx+0.14, by+bh/2, fz], 0.012, white, root, 4);              // halyard
    Bb(fx+0.1, fx+0.26, fy+1.5, fy+1.65, fz-0.05, fz+0.05, alu, root, 0.005);                 // cleat
  }

  // ---------- brick roof equipment ----------
  function rtu(x, z, rot, len=3.6, wid=1.7, h=1.4){
    const g = group(x, RT, z); g.rotation.y = rot;
    Bb(-len/2-0.1, len/2+0.1, 0, 0.3, -wid/2-0.1, wid/2+0.1, concD, g, 0.02);
    Bb(-len/2, len/2, 0.3, 0.3+h, -wid/2, wid/2, hvac, g, 0.04);
    const top = 0.3 + h;
    for(const fx of [len/2-0.55, len/2-1.4]){
      C(0.4, 0.06, dark, fx, top, 0, g, 16);
      C(0.07, 0.1, steel, fx, top, 0, g, 8);
      Bb(fx-0.42, fx+0.42, top+0.06, top+0.09, -0.025, 0.025, steel, g, 0);
      Bb(fx-0.025, fx+0.025, top+0.06, top+0.09, -0.42, 0.42, steel, g, 0);
    }
    for(const sd of [-1, 1]){
      Bb(len/2-1.9, len/2-0.12, 0.45, top-0.12, sd*wid/2, sd*(wid/2+0.03), dark, g, 0.005);
      for(let k=0;k<4;k++) Bb(len/2-1.9, len/2-0.12, 0.6+k*0.26, 0.64+k*0.26, sd*wid/2, sd*(wid/2+0.07), metal, g, 0.005);
      Bb(-len/2+0.2, -len/2+1.0, 0.45, top-0.15, sd*wid/2, sd*(wid/2+0.025), metal, g, 0.005);
      Bb(-len/2+1.1, -len/2+1.8, 0.45, top-0.15, sd*wid/2, sd*(wid/2+0.025), metal, g, 0.005);
      Bb(-len/2+0.85, -len/2+0.92, 0.9, 1.1, sd*(wid/2+0.02), sd*(wid/2+0.06), steel, g, 0.005);
    }
    Bb(-len/2-0.25, -len/2, 0.6, top-0.2, -wid/2+0.2, wid/2-0.2, metal, g, 0.02);
    for(let k=0;k<3;k++) Bb(-len/2-0.3, -len/2-0.22, 0.75+k*0.25, 0.8+k*0.25, -wid/2+0.25, wid/2-0.25, dark, g, 0.005);
    return g;
  }
  rtu(-15.5, 9.5, 0, 4.2, 2.0, 1.6); rtu(-15.5, -9.5, 0, 4.2, 2.0, 1.6);
  rtu(-3.5, 9.6, 0); rtu(3.5, 9.6, 0); rtu(-3.5, -9.6, 0);
  // ducts from units into the roof
  for(const [x, z] of [[-18.2, 9.5], [-18.2, -9.5], [-5.7, 9.6], [1.3, 9.6], [-5.7, -9.6]]) Bb(x-0.5, x+0.1, RT, RT+0.95, z-0.4, z+0.4, metal, root, 0.02);
  // elevator / stair penthouse behind the tower, with team band
  Bb(-15.0, -10.0, RT, RT+4.0, -3.4, 3.4, brick, root, 0.03);
  Bb(-15.15, -9.95, RT+4.0, RT+4.3, -3.55, 3.55, stone, root, 0.03);
  Bb(-15.08, -15.0, RT+3.0, RT+3.6, -3.2, 3.2, team, root, 0.01);
  for(const sd of [-1, 1]) Bb(-14.8, -10.2, RT+3.0, RT+3.6, sd*3.4, sd*3.48, team, root, 0.01);
  Bb(-15.06, -15.0, RT, RT+2.3, -0.5, 0.5, metal, root, 0.01);                 // roof door
  Bb(-15.4, -15.0, RT+2.4, RT+2.55, -0.8, 0.8, metal, root, 0.01);
  for(const z of [-2.2, 2.2]){ Bb(-15.06, -15.0, RT+1.4, RT+2.4, z-0.5, z+0.5, dark, root, 0.005); for(let k=0;k<4;k++) Bb(-15.1, -15.0, RT+1.5+k*0.22, RT+1.56+k*0.22, z-0.45, z+0.45, metal, root, 0.003); }  // louvres
  // stair bulkheads at the two rear corners
  for(const sd of [-1, 1]){
    Bb(-19.4, -16.6, RT, RT+3.2, sd*3.4, sd*6.2, brick, root, 0.03);
    Bb(-19.55, -16.45, RT+3.2, RT+3.45, sd*3.25, sd*6.35, stone, root, 0.03);
    Bb(-16.6, -16.54, RT, RT+2.3, sd*4.3, sd*5.3, metal, root, 0.01);
    Bb(-16.4, -16.6, RT+2.4, RT+2.55, sd*4.1, sd*5.5, metal, root, 0.01);
  }
  // exhaust fans
  for(const [x, z] of [[-18.5, -12.0], [-12.0, -12.0], [-7.0, -7.2], [6.5, -7.2], [6.5, 12.0], [-8.5, 12.1], [-18.5, 12.0], [0.0, -12.2], [8.0, -11.8]]){
    Bb(x-0.45, x+0.45, RT, RT+0.35, z-0.45, z+0.45, concD, root, 0.02);
    C(0.32, 0.45, metal, x, RT+0.35, z, root, 12);
    add(new THREE.ConeGeometry(0.48, 0.3, 12), metal, x, RT+0.95, z);
  }
  // plumbing vents and drains
  for(const [x, z] of [[-9, -11.8], [-13.2, -6.8], [-17.0, 7.0], [2.5, 7.0], [-17.2, -7.0], [8.5, 8.0], [5.0, -12.3]]){ C(0.06, 0.45, dark, x, RT, z, root, 8); C(0.09, 0.05, dark, x, RT+0.45, z, root, 8); }
  for(const [x, z] of [[-12, -9], [-12, 9], [5, -9], [5, 9], [-18, 0]]) C(0.18, 0.03, dark, x, RT, z, root, 10);
  // roof hatch with safety rails
  Bb(-12.8, -11.8, RT, RT+0.55, 7.0, 8.0, metal, root, 0.03);
  Bb(-12.86, -11.74, RT+0.55, RT+0.65, 6.94, 8.06, hvac, root, 0.02);
  for(const [x, z] of [[-12.95, 6.85], [-11.65, 6.85], [-12.95, 8.15], [-11.65, 8.15]]) C(0.025, 1.05, lineY, x, RT, z, root, 6);
  for(const z of [6.85, 8.15]) strut([-12.95, RT+1.05, z], [-11.65, RT+1.05, z], 0.025, lineY);
  strut([-12.95, RT+1.05, 6.85], [-12.95, RT+1.05, 8.15], 0.025, lineY);
  // walkway pads
  for(let k=0;k<10;k++) Bb(-9.2+k*1.0, -8.4+k*1.0, RT, RT+0.04, 7.0, 7.8, concD, root, 0.005);
  for(let k=0;k<10;k++) Bb(-9.2+k*1.0, -8.4+k*1.0, RT, RT+0.04, -7.8, -7.0, concD, root, 0.005);
  for(let k=0;k<5;k++) Bb(-18.0, -17.2, RT, RT+0.04, -2.0+k*0.95, -1.2+k*0.95, concD, root, 0.005);
  // gas line on supports along the right wing
  for(let k=0;k<9;k++){ const x = -18.6 + k*3.2; Bb(x-0.12, x+0.12, RT, RT+0.18, 12.25, 12.5, black, root, 0.01); }
  strut([-18.8, RT+0.25, 12.37], [7.0, RT+0.25, 12.37], 0.045, lineY, root, 6);
  for(const x of [-15.5, -3.5, 3.5]) strut([x, RT+0.25, 12.37], [x, RT+0.25, 10.4], 0.035, lineY, root, 6);
  strut([-18.8, RT+0.25, 12.37], [-18.8, P+PT+0.25, 13.3], 0.045, lineY, root, 6);
  // dishes on the wings
  dish(6.5, -10.2, 0.8, -0.4, 0.7, RT, 0.9);
  dish(-11.8, -10.2, 1.1, -0.6, 0.65, RT, 1.1);
  // radio whips on the brick parapet corners
  for(const [x, z] of [[9.5, 13.0], [9.5, -13.0], [-19.5, 13.0], [-19.5, -13.0]]){
    Bb(x-0.2, x+0.2, RT, RT+0.9, z-0.2, z+0.2, steel, root, 0.01);
    C(0.03, 3.0, dark, x, RT+0.9, z, root, 6);
    C(0.055, 0.1, red, x, RT+3.9, z, root, 8);
  }
  // ladder from the brick roof up the tower rear to the crown
  for(const z of [1.9, 2.5]){ Bb(-10.25, -10.13, RT+4.3, TR+1.0, z-0.03, z+0.03, steel, root, 0); }
  for(let y=RT+4.6; y<TR+0.9; y+=0.3) Bb(-10.22, -10.16, y, y+0.035, 1.9, 2.5, steel, root, 0);
  for(let y=RT+5.0; y<TR-0.4; y+=1.2) for(const z of [1.9, 2.5]) Bb(-10.14, -10.0, y, y+0.08, z-0.05, z+0.05, steel, root, 0);   // wall standoffs
  // cage hoops
  for(let y=RT+6.4; y<TR+0.6; y+=1.0){
    const h = add(new THREE.TorusGeometry(0.42, 0.025, 3, 12, PI), steel, -10.28, y, 2.2); h.rotation.y = PI/2; h.rotation.z = 0;
    h.rotation.set(PI/2, 0, PI/2);
  }
}});
