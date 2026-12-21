// Barn (farm) — modern US farmstead: red gambrel barn, steel pole building, grain bins, auger,
// fuel tank, tractor, hay wagon, gravel yard, post-and-rail fence and a yard light pole.
// Axes: +X front (street / driveway side), +Y up, +Z right. Lot 34 m x 24 m, ground slab underside at y = 0.
registerVehicle({ id:'farm', name:'Barn', nation:'United States', role:'Farmstead that produces food', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const P = Math.PI, team = mats.team;
  const C = {
    grass: paint(0x5e7639), grassDk: paint(0x4d6530), gravel: paint(0x958d7d), gravelDk: paint(0x7b7466),
    conc: paint(0xaaa69c), concDk: paint(0x8f8b82),
    red: paint(0x9c2b21), redDk: paint(0x84231b), white: paint(0xece8dc),
    roof: paint(0x3e4346), roofRib: paint(0x4c5256), darkIn: M(0x1a1714),
    siding: paint(0xd3ceba), sidingRib: paint(0xc3bea9), trim: paint(0x3b4044), skylite: M(0xe8ecdf, {roughness:0.5}),
    galv: paint(0xb5babd), galvDk: paint(0x9ba0a4), galvLt: paint(0xc9cdcf),
    wood: paint(0x76593c), woodLt: paint(0x8d6d4a), woodDk: paint(0x5d4530),
    green: paint(0x3b7a2c), greenDk: paint(0x2a5a20), yellow: paint(0xd9ad2b),
    hay: paint(0xc7a45c), hayEnd: paint(0xb38d45), net: paint(0xe4dcc4),
    tank: paint(0xdcdcd4), leaf: paint(0x4a6e2c), leafDk: paint(0x3c5c24), bark: paint(0x5a4632),
    steel: mats.steel, dark: mats.dark, rubber: mats.rubber, glass: mats.glass, lamp: mats.lamp, signRed: paint(0xb3352a),
  };
  const GT = 0.12; // lot surface (gravel top)
  // ---------- helpers ----------
  const bx = (w,h,d,m,x,y,z,par,bev) => add(box(w,h,d,bev===undefined?0.03:bev), m, x,y,z, par);
  const V = (x,y,z) => new THREE.Vector3(x,y,z), UP = V(0,1,0);
  function orient(mesh, a, b){ mesh.quaternion.setFromUnitVectors(UP, V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()); return mesh; }
  function rod(a,b,r,m,seg=8,par){
    const L = Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    return orient(add(cyl(r,r,L,seg), m, (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2, par), a, b);
  }
  function beam(a,b,w,d,m,par){
    const L = Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    return orient(add(box(w,L,d,0.01), m, (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2, par), a, b);
  }
  // gable-profile prism: pts in (z,y), extruded along X from x0 to x1
  function prismX(pts, x0, x1, m, par, bev=0.02){
    const s = new THREE.Shape(pts.map(([z,y]) => new THREE.Vector2(-z, y)));
    const L = x1-x0, b = Math.min(bev, L*0.2);
    const g = new THREE.ExtrudeGeometry(s, {depth:L-2*b, bevelEnabled:b>0, bevelThickness:b, bevelSize:b, bevelSegments:1});
    g.translate(0,0,-(L-2*b)/2);
    const me = add(g, m, (x0+x1)/2, 0, 0, par); me.rotation.y = P/2; return me;
  }
  // a group whose local +z runs along a slope between (z1,y1) and (z2,y2) (sorted by z), local +y = outward normal
  function slope(z1,y1,z2,y2,x,par){
    if(z1 > z2){ [z1,z2] = [z2,z1]; [y1,y2] = [y2,y1]; }
    const dz = z2-z1, dy = y2-y1, g = group(x,(y1+y2)/2,(z1+z2)/2,par);
    g.rotation.x = Math.atan2(-dy, dz); g.userData.L = Math.hypot(dz,dy); return g;
  }
  // wall-face group: local x along the wall, y up, +z out of the wall
  const ROT = {px:P/2, nx:-P/2, pz:0, nz:P};
  function face(x,y,z,dir,par){ const g = group(x,y,z,par); g.rotation.y = ROT[dir]; return g; }
  // vertical strips on a wall with rectangular holes: list of [u, y0, y1]
  function strips(u0, u1, step, yb, ytop, holes){
    const out = [];
    for(let u = u0; u <= u1+1e-6; u += step){
      let segs = [[yb, ytop(u)]];
      for(const [a,b,c,d] of holes){ if(u > a && u < b){ const n = []; for(const [s,e] of segs){ if(e <= c || s >= d) n.push([s,e]); else { if(c > s) n.push([s,c]); if(d < e) n.push([d,e]); } } segs = n; } }
      for(const [s,e] of segs) if(e - s > 0.25) out.push([u, s, e]);
    }
    return out;
  }
  function windowAt(gr, w, h, frameM=C.white){
    bx(w, h, 0.05, C.glass, 0, 0, 0.0, gr, 0.01);
    const f = 0.09;
    bx(w+2*f, f, 0.08, frameM, 0,  h/2+f/2, 0.03, gr, 0.01);
    bx(w+2*f, f, 0.08, frameM, 0, -h/2-f/2, 0.03, gr, 0.01);
    bx(f, h, 0.08, frameM, -w/2-f/2, 0, 0.03, gr, 0.01);
    bx(f, h, 0.08, frameM,  w/2+f/2, 0, 0.03, gr, 0.01);
    bx(0.04, h, 0.05, frameM, 0, 0, 0.03, gr, 0.005);
    bx(w, 0.04, 0.05, frameM, 0, 0, 0.03, gr, 0.005);
    bx(w+0.34, 0.07, 0.16, frameM, 0, -h/2-f-0.03, 0.07, gr, 0.01);
    bx(w+0.3, 0.1, 0.1, frameM, 0, h/2+f+0.05, 0.05, gr, 0.01);
  }
  // barn-style door: panel + white frame + X braces (two stacked X if tall)
  function xDoor(gr, w, h, panelM=C.red, trimM=C.white, z0=0.05){
    bx(w, h, 0.1, panelM, 0, 0, z0, gr, 0.02);
    const t = 0.16, zt = z0+0.07;
    bx(w, t, 0.05, trimM, 0,  h/2-t/2, zt, gr, 0.01);
    bx(w, t, 0.05, trimM, 0, -h/2+t/2, zt, gr, 0.01);
    bx(t, h, 0.05, trimM, -w/2+t/2, 0, zt, gr, 0.01);
    bx(t, h, 0.05, trimM,  w/2-t/2, 0, zt, gr, 0.01);
    const parts = h > w*1.15 ? 2 : 1, ph = (h - t)/parts;
    if(parts === 2) bx(w, t, 0.05, trimM, 0, 0, zt, gr, 0.01);
    for(let k = 0; k < parts; k++){
      const cy = parts === 2 ? (k ? ph/2 : -ph/2) : 0, iw = w - 2*t, ih = ph - t;
      const L = Math.hypot(iw, ih), a = Math.atan2(ih, iw);
      for(const sg of [1,-1]){ const d = bx(L, 0.13, 0.04, trimM, 0, cy, zt, gr, 0.01); d.rotation.z = sg*a; }
    }
  }
  function gooseneck(gr, y, reach=0.55){ // wall lamp, local frame of a face group
    rod([0,y,0.0],[0,y+0.25,0.06],0.03,C.dark,6,gr);
    rod([0,y+0.25,0.06],[0,y+0.3,reach],0.03,C.dark,6,gr);
    add(cyl(0.06,0.24,0.16,12), C.dark, 0, y+0.22, reach, gr);
    add(cyl(0.07,0.07,0.05,8), C.lamp, 0, y+0.13, reach, gr);
    bx(0.14,0.18,0.04, C.dark, 0, y+0.1, 0.02, gr, 0.01);
  }

  // ================= LOT =================
  bx(34, 0.08, 24, C.grass, 0, 0.04, 0, undefined, 0.01);
  plate([[-12,-1.6],[-1.4,-1.6],[-1.4,0.0],[12.6,0.0],[12.6,-11.95],[16.95,-11.95],[16.95,11.95],[-2.6,11.95],[-2.6,4.2],[-12,4.2]], 0.08, GT, C.gravel);
  // tyre ruts in the gravel
  for(const [x0,x1,z] of [[-2.4,16.9,3.35],[-2.4,16.9,5.05],[12.8,16.9,-4.2],[12.8,16.9,-2.5]]){
    bx(x1-x0, 0.02, 0.42, C.gravelDk, (x0+x1)/2, GT+0.005, z, undefined, 0.005);
  }
  for(const [x,z] of [[12.9,-3.35],[11.2,0.6],[9.6,1.0]]) bx(0.42,0.02,1.5, C.gravelDk, x, GT+0.005, z+0.3, undefined, 0.005);

  // ================= RED GAMBREL BARN =================
  const X0 = -1, X1 = 13, XM = 6, ZC = -5.8, HW = 5.5, FY = 0.62, EH = 4.8, KZ = 3.6, KY = 8.4, RY = 10.75, RT = 0.14;
  const XL = X1 - X0 + 0.6; // roof length incl. gable overhangs
  bx(X1-X0+0.3, 0.62, 2*HW+0.3, C.conc, XM, 0.39, ZC, undefined, 0.03);
  prismX([[ZC-HW,FY],[ZC+HW,FY],[ZC+HW,EH],[ZC+KZ,KY],[ZC,RY],[ZC-KZ,KY],[ZC-HW,EH]], X0, X1, C.red);
  const bh = dz => { const d = Math.abs(dz); if(d >= HW) return EH; if(d > KZ) return EH + (HW-d)/(HW-KZ)*(KY-EH); return KY + (KZ-d)/KZ*(RY-KY); };
  // roof: 4 planes with standing seams, gable rake trims, eave fascia, team band on the lower slopes
  for(const s of [-1, 1]){
    const lo = slope(ZC+s*HW, EH, ZC+s*KZ, KY, XM), up = slope(ZC+s*KZ, KY, ZC, RY, XM);
    const L1 = lo.userData.L, L2 = up.userData.L;
    const zlo = s*0.22 - s*0.02, llo = L1 + 0.46;           // lower plane: 0.45 eave overhang
    const zup = -s*0.04, lup = L2 + 0.08;                    // upper plane: small ridge extension
    bx(XL, RT, llo, C.roof, 0, RT/2, zlo, lo, 0.02);
    bx(XL, RT, lup, C.roof, 0, RT/2, zup, up, 0.02);
    for(let x = -XL/2+0.2; x <= XL/2-0.19; x += 0.36){
      bx(0.05, 0.05, llo-0.04, C.roofRib, x, RT+0.025, zlo, lo, 0.01);
      bx(0.05, 0.05, lup-0.04, C.roofRib, x, RT+0.025, zup, up, 0.01);
    }
    for(const xe of [-XL/2+0.03, XL/2-0.03]){
      bx(0.08, 0.32, llo, C.white, xe, RT/2-0.04, zlo, lo, 0.01);
      bx(0.08, 0.32, lup, C.white, xe, RT/2-0.04, zup, up, 0.01);
    }
    bx(XL, 0.3, 0.07, C.white, 0, RT/2-0.06, s*(L1/2+0.45), lo, 0.01); // eave fascia
    for(let i = 0; i < 5; i++){ // team band (segmented) on the steep lower roof
      const segW = 2.55, x = -XL/2 + 0.55 + segW/2 + i*(segW+0.29);
      bx(segW, 0.035, 0.8, team, x, RT+0.065, s*(L1/2 - 0.75), lo, 0.01);
    }
    for(let x = -XL/2+0.38; x <= XL/2-0.3; x += 0.72) bx(0.14, 0.09, 0.07, C.galvLt, x, RT+0.09, s*(L1/2+0.12), lo, 0.01); // snow guards
    bx(XL, 0.2, 0.2, C.roofRib, XM, KY+0.07, ZC+s*(KZ+0.07), undefined, 0.02); // knuckle cap
    // gutters + downpipes
    bx(X1-X0+0.4, 0.16, 0.17, C.white, XM, 4.3, ZC+s*5.86, undefined, 0.02);
    for(const xg of [X0+0.25, X1-0.25]){
      rod([xg,4.25,ZC+s*5.86],[xg,3.9,ZC+s*5.6],0.055,C.white,8);
      rod([xg,3.92,ZC+s*5.6],[xg,0.72,ZC+s*5.6],0.055,C.white,8);
      rod([xg,0.74,ZC+s*5.6],[xg,0.66,ZC+s*5.85],0.055,C.white,8);
      bx(0.5,0.06,0.34, C.conc, xg, GT+0.03, ZC+s*5.92, undefined, 0.01); // splash block
    }
    // white backing board + segmented team band along the long wall
    const zw = ZC + s*HW;
    bx(X1-X0-0.1, 0.8, 0.05, C.white, XM, 3.7, zw + s*0.025, undefined, 0.01);
    for(let i = 0; i < 6; i++) bx(2.05, 0.52, 0.04, team, X0+0.2+1.025+i*2.3, 3.7, zw + s*0.06, undefined, 0.01);
    // corner boards
    for(const xc of [X0, X1]) bx(0.22, EH-FY+0.05, 0.22, C.white, xc + (xc===X0?0.06:-0.06), (EH+FY)/2, zw - s*0.06, undefined, 0.01);
    // windows + board-and-batten on the long walls
    const wins = s < 0 ? [0.6,3.3,6.0,8.7,11.4] : [0.6,3.3,6.0,8.7];
    const fd = face(0, 0, zw, s<0?'nz':'pz');
    // face local x: for pz local x = world x; for nz (rot pi) local x = -world x
    const lx = x => s<0 ? -x : x;
    for(const wx of wins) windowAt(face(lx(wx), 2.45, 0.0, 'pz', fd), 0.9, 1.1);
    const holes = wins.map(wx => [wx-0.62, wx+0.62, 1.72, 3.2]);
    if(s > 0) holes.push([10.75, 12.05, 0.6, 3.25]);
    for(const [u, y0, y1] of strips(X0+0.2, X1-0.2, 0.4, FY+0.02, () => 3.28, holes))
      bx(0.08, y1-y0, 0.05, C.redDk, lx(u), (y0+y1)/2, 0.02, fd, 0.01);
    // short battens between band and eave
    for(let u = X0+0.2; u <= X1-0.2+1e-6; u += 0.4) bx(0.08, 0.58, 0.05, C.redDk, lx(u), 4.43, 0.02, fd, 0.01);
  }
  bx(XL, 0.18, 0.52, C.roofRib, XM, RY+0.21, ZC, undefined, 0.03); // ridge cap
  // man door on the right side with a little gable hood and stoop
  {
    const fd = face(11.4, 0, ZC+HW, 'pz');
    xDoor(face(0, 0.65+1.06, 0, 'pz', fd), 1.05, 2.12);
    bx(1.4, 0.12, 0.12, C.white, 0, 2.86, 0.06, fd, 0.01);
    const aw = bx(1.6, 0.07, 0.78, C.roof, 0, 3.12, 0.36, fd, 0.01); aw.rotation.x = 0.32;   // shed-roof awning
    bx(1.6, 0.14, 0.05, C.white, 0, 2.98, 0.75, fd, 0.01);
    for(const sg of [-1,1]) beam([sg*0.7,2.75,0.02],[sg*0.7,3.05,0.66],0.06,0.06,C.white,fd);
    bx(1.5, 0.22, 0.9, C.conc, 0, GT+0.11, 0.45, fd, 0.02);
    gooseneck(face(0.85, 0, 0, 'pz', fd), 2.6, 0.4);
    add(cyl(0.035,0.035,0.08,8), C.brass||mats.brass, 0.38, 1.7, 0.16, fd).rotation.x = P/2;
  }

  // ---------- front gable (x = X1, faces +X) ----------
  {
    const fg = face(X1, 0, ZC, 'px'); // local x = -dz
    const LX = dz => -dz;
    // sliding doors: left leaf closed, right leaf slid open showing the dark interior
    bx(10.8, 0.26, 0.22, C.dark, 0, 4.5, 0.11, fg, 0.02);       // track hood
    bx(1.38, 3.7, 0.03, C.darkIn, LX(0.73), 0.62+1.85, 0.01, fg, 0.005); // open doorway
    bx(1.38, 0.08, 0.6, C.concDk, LX(0.73), GT+0.04, 0.3, fg, 0.01);    // threshold
    for(const [c, w] of [[-1.475, 3.05], [2.925, 3.05]]){
      xDoor(face(LX(c), 0.62+1.86, 0.08, 'pz', fg), w, 3.72);
      for(const hx of [-w/2+0.4, w/2-0.4]) bx(0.12, 0.3, 0.06, C.dark, LX(c)+hx, 4.33, 0.26, fg, 0.01);
    }
    bx(0.1, 0.4, 0.1, C.dark, LX(-5.2), 0.75, 0.12, fg, 0.01); // door stop
    bx(0.1, 0.4, 0.1, C.dark, LX(5.2), 0.75, 0.12, fg, 0.01);
    // hayloft door, gable windows, barn quilt
    xDoor(face(0, 6.5, 0, 'pz', fg), 2.2, 2.2);
    bx(2.7, 0.12, 0.14, C.white, 0, 7.68, 0.07, fg, 0.01);
    for(const sg of [-1,1]) windowAt(face(sg*3.4, 5.9, 0, 'pz', fg), 0.9, 1.0);
    const q = group(0, 8.62, 0.03, fg); q.rotation.z = P/4;
    bx(1.12, 1.12, 0.05, C.white, 0, 0, 0, q, 0.01);
    const pat = [team, C.white, team, C.white, team, C.white, team, C.white, team];
    for(let i = 0; i < 9; i++){ const cx = (i%3-1)*0.33, cy = (Math.floor(i/3)-1)*0.33; bx(0.3, 0.3, 0.04, i===4?C.redDk:pat[i], cx, cy, 0.04, q, 0.005); }
    for(const sg of [-1,1]) bx(0.12, 0.12, 0.05, team, sg*0.33, 0, 0.065, q, 0.005);
    // battens on the gable
    const holes = [[-5.4,-3.0,0.5,4.66],[1.35,4.6,0.5,4.66],[-3.0,1.35,0.5,4.66],[-1.32,1.32,5.25,7.8],
      [-4.0,-2.8,5.25,6.55],[2.8,4.0,5.25,6.55],[-0.85,0.85,7.8,9.45],[-1.15,1.15,9.65,12]];
    for(const [u,y0,y1] of strips(-5.2, 5.2, 0.4, FY+0.02, u => bh(u)-0.14, holes)) bx(0.08, y1-y0, 0.05, C.redDk, LX(u), (y0+y1)/2, 0.02, fg, 0.01);
    for(const sg of [-1,1]) gooseneck(face(LX(sg*2.05), 0, 0, 'pz', fg), 4.72, 0.5);
  }
  // hay hood at the apex with trolley beam
  prismX([[ZC-1.05,9.72],[ZC+1.05,9.72],[ZC,10.72]], X1-0.05, X1+1.35, C.red);
  for(const s of [-1,1]){
    const g = slope(ZC+s*1.05, 9.72, ZC, 10.72, X1+0.68);
    bx(1.5, 0.1, g.userData.L+0.28, C.roof, 0, 0.05, s*0.12, g, 0.01);
    bx(0.07, 0.24, g.userData.L+0.28, C.white, 0.72, 0.0, s*0.12, g, 0.01);
  }
  bx(1.7, 0.14, 0.12, C.woodDk, X1+0.8, 9.62, ZC, undefined, 0.01);
  bx(0.14, 0.2, 0.14, C.dark, X1+1.45, 9.45, ZC, undefined, 0.01);
  rod([X1+1.45,9.36,ZC],[X1+1.45,8.35,ZC],0.015,C.woodLt,4);
  add(new THREE.TorusGeometry(0.07,0.018,4,10,P*1.3), C.dark, X1+1.45, 8.3, ZC);

  // ---------- rear gable (x = X0, faces -X) ----------
  {
    const rg = face(X0, 0, ZC, 'nx'); // local x = +dz
    bx(8.0, 0.24, 0.2, C.dark, 0, 4.12, 0.1, rg, 0.02);
    for(const c of [-0.96, 0.96]){ xDoor(face(c, 0.62+1.62, 0.07, 'pz', rg), 1.92, 3.24); bx(0.12,0.28,0.06,C.dark,c,3.98,0.24,rg,0.01); }
    for(const sg of [-1,1]) windowAt(face(sg*3.8, 2.45, 0, 'pz', rg), 0.9, 1.1);
    windowAt(face(0, 6.7, 0, 'pz', rg), 1.2, 1.0);
    // louvred vent near the apex
    bx(0.9, 0.8, 0.06, C.white, 0, 9.1, 0.03, rg, 0.01);
    for(let i = 0; i < 4; i++){ const l = bx(0.74, 0.05, 0.12, C.dark, 0, 8.85+i*0.17, 0.08, rg, 0.005); l.rotation.x = 0.5; }
    const holes = [[-2.05,2.05,0.5,4.3],[-4.42,-3.18,1.72,3.2],[3.18,4.42,1.72,3.2],[-0.82,0.82,6.05,7.35],[-0.55,0.55,8.62,9.58]];
    for(const [u,y0,y1] of strips(-5.2, 5.2, 0.4, FY+0.02, u => bh(u)-0.14, holes)) bx(0.08, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.02, rg, 0.01);
    gooseneck(face(0, 0, 0, 'pz', rg), 4.35, 0.45);
  }
  // cupolas with louvres; weathervane on the front one; lightning rods on the ridge
  for(const cx of [2.6, 9.4]){
    bx(1.2, 1.0, 1.2, C.red, cx, 10.75, ZC, undefined, 0.02);
    for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) bx(0.1, 1.02, 0.1, C.white, cx+dx*0.58, 10.75, ZC+dz*0.58, undefined, 0.01);
    bx(1.3, 0.1, 1.3, C.white, cx, 11.27, ZC, undefined, 0.01);
    bx(0.9, 0.62, 0.9, C.white, cx, 11.62, ZC, undefined, 0.02);
    for(const [dx,dz,ry] of [[1,0,P/2],[-1,0,-P/2],[0,1,0],[0,-1,P]]){
      const f = face(cx+dx*0.45, 11.62, ZC+dz*0.45, ry===P/2?'px':ry===-P/2?'nx':ry===0?'pz':'nz');
      for(let i = 0; i < 4; i++){ const l = bx(0.64, 0.045, 0.1, C.dark, 0, -0.2+i*0.13, 0.03, f, 0.005); l.rotation.x = 0.55; }
    }
    frustum([[cx-0.78,ZC-0.78],[cx+0.78,ZC-0.78],[cx+0.78,ZC+0.78],[cx-0.78,ZC+0.78]],
            [[cx-0.07,ZC-0.07],[cx+0.07,ZC-0.07],[cx+0.07,ZC+0.07],[cx-0.07,ZC+0.07]], 11.92, 12.5, C.roof);
    bx(1.6, 0.06, 1.6, C.white, cx, 11.94, ZC, undefined, 0.01);
    add(cyl(0.05,0.07,0.2,8), C.dark, cx, 12.56, ZC);
    add(new THREE.SphereGeometry(0.08, 8, 6), C.brass||mats.brass, cx, 12.7, ZC);
  }
  { // weathervane on the front cupola
    const cx = 9.4;
    rod([cx,12.72,ZC],[cx,13.75,ZC],0.025,C.dark,6);
    for(const a of [0, P/2]){ const r = bx(0.7, 0.025, 0.025, C.dark, cx, 13.05, ZC, undefined, 0.005); r.rotation.y = a; }
    for(const [dx,dz] of [[0.35,0],[-0.35,0],[0,0.35],[0,-0.35]]) bx(0.08,0.1,0.02,C.dark,cx+dx,13.05,ZC+dz,undefined,0.005).rotation.y = dz?P/2:0;
    const ar = group(cx, 13.45, ZC); ar.rotation.y = 0.6;
    bx(1.1, 0.04, 0.03, C.dark, 0, 0, 0, ar, 0.005);
    extrude_tri(ar);
    add(new THREE.SphereGeometry(0.06, 8, 6), C.brass||mats.brass, cx, 13.25, ZC);
  }
  function extrude_tri(ar){
    const s = new THREE.Shape([new THREE.Vector2(0.55,0.12), new THREE.Vector2(0.78,0), new THREE.Vector2(0.55,-0.12)]);
    add(new THREE.ExtrudeGeometry(s, {depth:0.02, bevelEnabled:false}), C.dark, 0, 0, -0.01, ar);
    const t = new THREE.Shape([new THREE.Vector2(-0.55,0.2), new THREE.Vector2(-0.28,0.02), new THREE.Vector2(-0.28,-0.02), new THREE.Vector2(-0.55,-0.14)]);
    add(new THREE.ExtrudeGeometry(t, {depth:0.02, bevelEnabled:false}), C.dark, 0, 0, -0.01, ar);
  }
  for(const lx of [0.0, 6.0, 12.2]){ rod([lx,10.98,ZC],[lx,11.75,ZC],0.02,C.dark,6); add(new THREE.SphereGeometry(0.07,8,6), C.galvLt, lx, 11.78, ZC); bx(0.12,0.06,0.12,C.dark,lx,11.0,ZC,undefined,0.01); }
  rod([X0-0.2,11.0,ZC],[X1+0.2,11.0,ZC],0.015,C.dark,4);

  // ================= STEEL POLE BUILDING =================
  const PX0 = -16, PX1 = -3, PZC = 8, PHW = 3.5, PB = 0.2, PEH = 4.6, PRY = 5.75;
  bx(PX1-PX0+0.5, 0.14, 2*PHW+0.5, C.conc, (PX0+PX1)/2, 0.13, PZC, undefined, 0.02);
  bx(2.6, 0.1, 5.6, C.conc, PX1+1.25, 0.13, PZC, undefined, 0.02); // apron
  prismX([[PZC-PHW,PB],[PZC+PHW,PB],[PZC+PHW,PEH],[PZC,PRY],[PZC-PHW,PEH]], PX0, PX1, C.siding);
  const ph = dz => { const d = Math.abs(dz); return d >= PHW ? PEH : PEH + (PHW-d)/PHW*(PRY-PEH); };
  const PXM = (PX0+PX1)/2, PXL = PX1-PX0+0.6;
  for(const s of [-1,1]){
    const g = slope(PZC+s*PHW, PEH, PZC, PRY, PXM), L = g.userData.L, zc = s*0.15, ll = L+0.34;
    bx(PXL, 0.1, ll, C.galv, 0, 0.05, zc, g, 0.02);
    for(let x = -PXL/2+0.15; x <= PXL/2-0.14; x += 0.25) bx(0.06, 0.05, ll-0.02, C.galvDk, x, 0.12, zc, g, 0.01);
    for(const sx of [-4.2, 0, 4.2]) bx(1.0, 0.03, 2.2, C.skylite, sx, 0.16, zc, g, 0.005);
    for(const xe of [-PXL/2+0.03, PXL/2-0.03]) bx(0.07, 0.24, ll, C.trim, xe, 0.02, zc, g, 0.01);
    bx(PXL, 0.22, 0.06, C.trim, 0, 0.0, s*(L/2+0.33), g, 0.01);
    const zw = PZC + s*PHW, fd = face(0, 0, zw, s<0?'nz':'pz'), lx = x => s<0 ? -x : x;
    // wainscot + ribbed siding
    const door = s < 0 ? [[-5.98,-5.02]] : [];
    let segs = [[PX0, PX1]];
    for(const [a,b] of door){ segs = [[PX0, a], [b, PX1]]; }
    for(const [a,b] of segs) bx(b-a, 0.9, 0.06, C.trim, lx((a+b)/2), PB+0.45, 0.03, fd, 0.01);
    for(const [a,b] of segs) for(let u = a+0.1; u < b-0.05; u += 0.2) bx(0.05, 0.86, 0.04, C.trim, lx(u), PB+0.45, 0.07, fd, 0.005);
    const wins = [-9.5, -13.0];
    const holes = wins.map(w => [w-0.75, w+0.75, 2.5, 3.6]).concat(s<0 ? [[-6.1,-4.9,0,2.5]] : []);
    for(const [u,y0,y1] of strips(PX0+0.1, PX1-0.1, 0.2, PB+0.9, () => PEH-0.05, holes)) bx(0.06, y1-y0, 0.05, C.sidingRib, lx(u), (y0+y1)/2, 0.025, fd, 0.005);
    for(const w of wins) windowAt(face(lx(w), 3.05, 0, 'pz', fd), 1.2, 0.8, C.trim);
    for(const xc of [PX0, PX1]) bx(0.16, PEH-PB, 0.16, C.trim, lx(xc + (xc===PX0?0.05:-0.05)), (PEH+PB)/2, -0.05, fd, 0.01);
    if(s < 0){ // team-colour walk door
      const dg = face(lx(-5.5), 0, 0, 'pz', fd);
      bx(0.95, 2.1, 0.06, team, 0, PB+1.05, 0.03, dg, 0.01);
      for(const [w,h,x,y] of [[1.15,0.1,0,PB+2.15],[0.1,2.1,-0.52,PB+1.05],[0.1,2.1,0.52,PB+1.05]]) bx(w,h,0.08,C.trim,x,y,0.04,dg,0.01);
      add(new THREE.SphereGeometry(0.04,6,4), C.galvLt, 0.33, PB+1.0, 0.08, dg);
      bx(1.3, 0.16, 0.7, C.conc, 0, 0.14, 0.35, dg, 0.02);
      gooseneck(face(0, 0, 0, 'pz', dg), 2.55, 0.35);
    }
  }
  bx(PXL, 0.14, 0.5, C.trim, PXM, PRY+0.16, PZC, undefined, 0.02); // ridge cap
  for(const s of [-1,1]){
    bx(PX1-PX0+0.3, 0.14, 0.15, C.trim, PXM, 4.42, PZC+s*3.86, undefined, 0.02);
    for(const xg of [PX0+0.3, PX1-0.3]){
      rod([xg,4.38,PZC+s*3.86],[xg,4.05,PZC+s*3.66],0.05,C.trim,6);
      rod([xg,4.07,PZC+s*3.66],[xg,0.32,PZC+s*3.66],0.05,C.trim,6);
      rod([xg,0.34,PZC+s*3.66],[xg,0.26,PZC+s*3.9],0.05,C.trim,6);
    }
  }
  for(const vx of [-13.5, -9.5, -5.5]){
    add(cyl(0.16,0.2,0.3,10), C.galvDk, vx, PRY+0.32, PZC);
    add(new THREE.SphereGeometry(0.3,10,6), C.galvLt, vx, PRY+0.68, PZC).scale.y = 0.8;
    add(cyl(0.05,0.05,0.08,6), C.galvDk, vx, PRY+0.95, PZC);
  }
  for(const [xg, dir] of [[PX1, 'px'], [PX0, 'nx']]){
    const fg = face(xg, 0, PZC, dir), sx = dir === 'px' ? -1 : 1; // local x = sx*dz
    const isFront = dir === 'px';
    const holes = isFront ? [[-2.5,2.5,0,4.45]] : [[-0.7,0.7,2.7,3.6]];
    if(isFront){
      for(const [a,b] of [[-PHW,-2.45],[2.45,PHW]]) bx(b-a, 0.9, 0.06, C.trim, (a+b)/2, PB+0.45, 0.03, fg, 0.01);
      for(const [a,b] of [[-PHW,-2.45],[2.45,PHW]]) for(let u = a+0.1; u < b-0.05; u += 0.2) bx(0.05, 0.86, 0.04, C.trim, u, PB+0.45, 0.07, fg, 0.005);
      // overhead sectional door
      bx(4.6, 4.05, 0.08, C.white, 0, PB+2.025, 0.04, fg, 0.01);
      for(let i = 1; i < 5; i++) bx(4.5, 0.04, 0.03, C.galvDk, 0, PB+i*0.81, 0.09, fg, 0.005);
      for(let i = 0; i < 4; i++) bx(0.85, 0.36, 0.03, C.glass, -1.65+i*1.1, PB+3.0, 0.09, fg, 0.005);
      for(const [w,h,x,y] of [[5.0,0.18,0,PB+4.12],[0.18,4.1,-2.39,PB+2.05],[0.18,4.1,2.39,PB+2.05]]) bx(w,h,0.1,C.trim,x,y,0.05,fg,0.01);
      bx(0.3, 0.05, 0.08, C.dark, 0, PB+0.4, 0.1, fg, 0.005);
      gooseneck(face(0, 0, 0, 'pz', fg), 4.55, 0.5);
    } else {
      bx(2*PHW, 0.9, 0.06, C.trim, 0, PB+0.45, 0.03, fg, 0.01);
      for(let u = -PHW+0.1; u < PHW-0.05; u += 0.2) bx(0.05, 0.86, 0.04, C.trim, u, PB+0.45, 0.07, fg, 0.005);
      windowAt(face(0, 3.15, 0, 'pz', fg), 1.2, 0.7, C.trim);
    }
    for(const [u,y0,y1] of strips(-PHW+0.1, PHW-0.1, 0.2, PB+0.9, u => ph(u)-0.06, holes)) bx(0.06, y1-y0, 0.05, C.sidingRib, sx*u, (y0+y1)/2, 0.025, fg, 0.005);
  }

  // ================= GRAIN BINS =================
  bx(13, 0.22, 8.2, C.conc, -10.4, 0.19, -7, undefined, 0.03);
  function bin(cx, cz, r, top, ladA, fanA, bandY){
    const base = 0.3, R2 = r + 0.25, rise = R2*Math.tan(P/6), cap = 0.5;
    add(cyl(r, r, top-base, 36), C.galv, cx, (top+base)/2, cz);
    for(let y = base+0.45; y < top-0.2; y += 0.88){ const ring = add(new THREE.CylinderGeometry(r+0.035, r+0.035, 0.07, 36, 1, true), C.galvDk, cx, y, cz); ring.material = C.galvDk; }
    const nst = Math.round(r*10);
    for(let y = base+0.25; y < top-0.1; y += 0.22) add(new THREE.CylinderGeometry(r+0.016, r+0.016, 0.05, 36, 1, true), C.galvLt, cx, y, cz);
    for(let i = 0; i < nst; i++){
      const a = i/nst*P*2 + 0.07;
      const st = bx(0.07, top-base-0.1, 0.1, C.galvLt, cx+(r+0.03)*Math.cos(a), (top+base)/2-0.05, cz+(r+0.03)*Math.sin(a), undefined, 0.01);
      st.rotation.y = -a;
      bx(0.12, 0.18, 0.16, C.galvDk, cx+(r+0.05)*Math.cos(a), base+0.12, cz+(r+0.05)*Math.sin(a), undefined, 0.01).rotation.y = -a; // anchor
    }
    // team band (segmented ring) just under the eave
    for(let k = 0; k < 10; k++) add(new THREE.CylinderGeometry(r+0.08, r+0.08, 0.75, 8, 1, true, k*P/5+0.03, P/5-0.06), team, cx, bandY, cz);
    add(cyl(R2, R2, 0.14, 36), C.galvDk, cx, top+0.03, cz);
    add(cyl(cap, R2, rise, 36), C.galv, cx, top+0.1+rise/2, cz);
    const nr = Math.round(r*10);
    for(let i = 0; i < nr; i++){
      const g = group(cx, top+0.1, cz); g.rotation.y = -(i/nr*P*2);
      const len = Math.hypot(R2-cap, rise), rb = bx(len, 0.06, 0.07, C.galvLt, (R2+cap)/2, rise/2+0.035, 0, g, 0.01);
      rb.rotation.z = -Math.atan2(rise, R2-cap);
    }
    const capY = top+0.1+rise;
    add(cyl(cap, cap, 0.3, 16), C.galvDk, cx, capY+0.12, cz);
    for(let i = 0; i < 4; i++){ const a = i*P/2+P/4; bx(0.06,0.25,0.06,C.dark,cx+0.4*Math.cos(a),capY+0.38,cz+0.4*Math.sin(a),undefined,0.01); }
    add(cyl(0.06, 0.72, 0.28, 16), C.galvLt, cx, capY+0.62, cz);
    // roof vents
    for(let i = 0; i < 4; i++){
      const a = i*P/2 + ladA + P/4, rr = R2*0.6, hy = top+0.1+rise*(R2-rr)/(R2-cap);
      add(cyl(0.3, 0.3, 0.45, 12), C.galvDk, cx+rr*Math.cos(a), hy+0.12, cz+rr*Math.sin(a));
      add(cyl(0.05, 0.4, 0.2, 12), C.galvLt, cx+rr*Math.cos(a), hy+0.43, cz+rr*Math.sin(a));
    }
    // wall ladder with safety cage + roof ladder
    const lg = group(cx, 0, cz); lg.rotation.y = -ladA;
    const rx = r + 0.28, ly0 = 0.9, ly1 = top + 0.35;
    for(const zz of [-0.25, 0.25]){
      bx(0.06, ly1-ly0, 0.06, C.galvDk, rx, (ly0+ly1)/2, zz, lg, 0.01);
      for(let y = ly0+0.6; y < ly1; y += 2.2) bx(0.3, 0.06, 0.05, C.galvDk, r+0.13, y, zz, lg, 0.01);
    }
    for(let y = ly0+0.3; y < ly1-0.1; y += 0.3) bx(0.04, 0.04, 0.5, C.galvDk, rx, y, 0, lg, 0.005);
    const hoopG = new THREE.TorusGeometry(0.27, 0.025, 4, 12, P); hoopG.rotateZ(-P/2); hoopG.rotateX(P/2); hoopG.scale(2.4, 1, 1);
    const cy0 = 2.4;
    for(let y = cy0; y <= ly1-0.2; y += 0.95) add(hoopG, C.galvDk, rx, y, 0, lg);
    for(const t of [P/4, P/2, 3*P/4]) bx(0.04, ly1-0.2-cy0, 0.04, C.galvDk, rx+0.65*Math.sin(t), (cy0+ly1-0.2)/2, -0.27*Math.cos(t), lg, 0.005);
    bx(0.8, 0.06, 0.9, C.galvDk, r+0.15, top+0.32, 0, lg, 0.01); // landing
    for(const zz of [-0.45, 0.45]) rod([rx+0.1,top+0.35,zz],[rx+0.1,top+1.2,zz],0.025,C.galvDk,6,lg);
    rod([rx+0.1,top+1.2,-0.45],[rx+0.1,top+1.2,0.45],0.025,C.galvDk,6,lg);
    const rl = group(0, top+0.1, 0, lg), ang = Math.atan2(rise, R2-cap), lenR = Math.hypot(R2-cap, rise);
    for(const zz of [-0.22, 0.22]){ const rr = bx(lenR, 0.05, 0.05, C.galvDk, (R2+cap)/2, rise/2+0.16, zz, rl, 0.01); rr.rotation.z = -ang; }
    for(let k = 1; k < 9; k++){
      const t = k/9, x = R2 - t*(R2-cap), y = t*rise + 0.16;
      bx(0.04, 0.04, 0.44, C.galvDk, x, y, 0, rl, 0.005);
      if(k%3===1) for(const zz of [-0.22,0.22]) bx(0.04, 0.16, 0.04, C.galvDk, x, y-0.08, zz, rl, 0.005);
    }
    // access door near the base + aeration fan
    const dg = group(cx, 0, cz); dg.rotation.y = -(ladA - 0.9);
    bx(0.12, 0.9, 0.8, C.galvLt, r+0.04, base+0.75, 0, dg, 0.02);
    for(const yy of [base+0.45, base+1.05]) bx(0.08, 0.08, 0.12, C.dark, r+0.12, yy, 0.32, dg, 0.01);
    bx(0.5, 0.2, 0.9, C.conc, r+0.35, base+0.1, 0, dg, 0.02);
    const fg = group(cx, 0, cz); fg.rotation.y = -fanA;
    bx(0.9, 0.8, 0.9, C.galvDk, r+0.35, base+0.6, 0, fg, 0.03);
    const fan = add(cyl(0.48, 0.48, 0.7, 16), C.steel, r+1.1, base+0.65, 0, fg); fan.rotation.z = P/2;
    const grill = add(cyl(0.42, 0.42, 0.04, 16), C.dark, r+1.47, base+0.65, 0, fg); grill.rotation.z = P/2;
    bx(0.35, 0.3, 0.3, C.dark, r+1.1, base+0.65, 0.5, fg, 0.02);
    bx(1.4, 0.12, 1.0, C.galvDk, r+0.9, base+0.06, 0, fg, 0.01);
    return capY;
  }
  const B1 = {x:-8, z:-6.5}, B2 = {x:-14.2, z:-8.4};
  const cap1 = bin(B1.x, B1.z, 3.2, 10.85, P/2, P*0.8, 10.2);
  bin(B2.x, B2.z, 2.4, 7.9, P*0.45, P*0.62, 7.3);
  // catwalk-ish brace pipe between bins (fill pipe from the bin-1 cap to bin 2)
  {
    const a = [B1.x-0.3, cap1+0.4, B1.z-0.1], b = [B2.x+0.2, 7.9+0.1+2.65*Math.tan(P/6)+0.4, B2.z+0.05];
    rod(a, b, 0.09, C.galvLt, 8);
    rod([b[0],b[1],b[2]],[b[0],b[1]-0.4,b[2]], 0.09, C.galvLt, 8);
  }

  // ================= PORTABLE GRAIN AUGER =================
  {
    const A = [0.5, 0.8, 3.5], E = [-7.4, 13.9, -5.6], D = [E[0]-A[0], E[1]-A[1], E[2]-A[2]];
    const at = t => [A[0]+D[0]*t, A[1]+D[1]*t, A[2]+D[2]*t];
    rod(A, E, 0.13, C.galvLt, 10);
    for(let t = 0.05; t < 1; t += 0.1) add(new THREE.CylinderGeometry(0.16,0.16,0.08,10), C.galvDk, ...at(t)).quaternion.setFromUnitVectors(UP, V(...D).normalize()); // flange bands
    rod(E, [cap1 ? B1.x+0.25 : 0, cap1+0.75, B1.z+0.25], 0.11, C.galvLt, 8); // spout down to the bin cap
    add(new THREE.SphereGeometry(0.17, 8, 6), C.galvDk, ...E);
    // lower intake hopper + drive
    frustum([[-0.35,-0.35],[0.35,-0.35],[0.35,0.35],[-0.35,0.35]].map(([x,z]) => [x+1.2, z+4.3]),
            [[-0.6,-0.6],[0.6,-0.6],[0.6,0.6],[-0.6,0.6]].map(([x,z]) => [x+1.2, z+4.3]), GT, 0.7, C.galvDk);
    bx(1.3, 0.06, 1.3, C.galvLt, 1.2, 0.72, 4.3, undefined, 0.01);
    rod([1.2,0.6,4.3], A, 0.13, C.galvLt, 10);
    bx(0.5, 0.42, 0.42, C.green, 0.05, 1.25, 3.1, undefined, 0.03);   // gearbox / motor
    rod([0.05,1.05,3.1], at(0.03), 0.06, C.dark, 6);
    add(cyl(0.2,0.2,0.4,12), C.dark, 0.05, 1.25, 2.75).rotation.x = P/2;
    // undercarriage: axle + wheels + A-frame struts
    const S = at(0.3), hd = V(D[0],0,D[2]).normalize(), pr = [-hd.z, hd.x];
    const W = [S[0], 0.52, S[2]];
    const w1 = [W[0]+pr[0]*0.82, 0.52, W[2]+pr[1]*0.82], w2 = [W[0]-pr[0]*0.82, 0.52, W[2]-pr[1]*0.82];
    rod(w1, w2, 0.05, C.dark, 6);
    for(const w of [w1, w2]){
      const ay = Math.atan2(pr[0], pr[1]);
      const tg = add(cyl(0.4,0.4,0.22,16).rotateX(P/2), C.rubber, ...w); tg.rotation.y = ay;
      const hb = add(cyl(0.2,0.2,0.24,10).rotateX(P/2), C.galvLt, ...w); hb.rotation.y = ay;
      rod([w[0],0.55,w[2]], at(0.26), 0.05, C.galvDk, 6);
      rod([w[0],0.55,w[2]], at(0.36), 0.05, C.galvDk, 6);
    }
    rod([(w1[0]+S[0])/2, 2.5, (w1[2]+S[2])/2], [(w2[0]+S[0])/2, 2.5, (w2[2]+S[2])/2], 0.035, C.galvDk, 6);
    // truss under the upper tube
    const tr = [0.42, 0.56, 0.7, 0.84], low = tr.map(t => { const p = at(t); return [p[0], p[1]-0.45, p[2]]; });
    tr.forEach((t,i) => rod(at(t), low[i], 0.025, C.galvDk, 4));
    rod(at(0.32), low[0], 0.015, C.dark, 4); for(let i = 0; i < 3; i++) rod(low[i], low[i+1], 0.015, C.dark, 4); rod(low[3], at(0.95), 0.015, C.dark, 4);
  }

  // ================= YARD LIGHT / UTILITY POLE + SERVICE DROP =================
  {
    const px = 4, pz = 1.8;
    add(cyl(0.12, 0.16, 9.4, 10), C.woodDk, px, 0.06+4.7, pz);
    bx(0.12, 0.12, 2.2, C.woodDk, px, 9.0, pz, undefined, 0.01);
    for(const zz of [-0.9, 0, 0.9]){ add(cyl(0.05,0.07,0.22,8), C.galvLt, px, 9.17+(zz===0?0.06:0), pz+zz); }
    beam([px,8.75,pz-0.75],[px,8.6,pz],0.05,0.05,C.dark); beam([px,8.75,pz+0.75],[px,8.6,pz],0.05,0.05,C.dark);
    bx(0.12, 0.5, 0.12, C.dark, px+0.18, 7.95, pz, undefined, 0.01);
    add(cyl(0.28, 0.28, 0.8, 12), C.galv, px+0.45, 7.9, pz);
    add(cyl(0.3, 0.3, 0.06, 12), C.galvDk, px+0.45, 8.32, pz);
    for(const zz of [-0.12, 0.12]) add(cyl(0.035,0.05,0.18,6), C.dark, px+0.45, 8.42, pz+zz);
    rod([px+0.45,8.5,pz-0.12],[px,9.2,pz-0.9],0.012,C.dark,4);
    // dusk-to-dawn yard light on an arm
    beam([px+0.1,7.0,pz],[px+1.6,7.4,pz+0.4],0.07,0.07,C.galvDk);
    bx(0.5, 0.16, 0.3, C.galvDk, px+1.75, 7.38, pz+0.44, undefined, 0.03).rotation.y = -0.25;
    add(new THREE.SphereGeometry(0.17, 10, 6, 0, P*2, P/2, P/2), C.lamp, px+1.78, 7.3, pz+0.45);
    // service drop to the barn wall: insulator, mast, meter
    const wz = ZC+HW;
    rod([px,7.4,pz],[px,4.35,wz+0.28],0.018,C.dark,4);
    bx(0.12,0.12,0.3, C.dark, px, 4.35, wz+0.15, undefined, 0.01);
    rod([px+0.15,4.3,wz+0.08],[px+0.15,1.95,wz+0.08],0.04,C.galvLt,6);
    bx(0.32, 0.45, 0.16, C.galvLt, px+0.15, 1.7, wz+0.08, undefined, 0.02);
    add(cyl(0.09,0.09,0.06,10), C.glass, px+0.15, 1.72, wz+0.18).rotation.x = P/2;
    rod([px+0.15,1.45,wz+0.08],[px+0.15,0.7,wz+0.08],0.035,C.galvLt,6);
    // guy wire with yellow guard
    rod([px,8.4,pz],[px-0.2,GT,pz+3.6],0.012,C.dark,4);
    rod([px-0.17,GT+0.1,pz+3.05],[px-0.2,GT+2.3,pz+1.1],0.045,C.yellow,6);
    bx(0.25,0.1,0.25,C.dark,px-0.2,GT+0.03,pz+3.6,undefined,0.01);
    // yard hydrant
    rod([2.6,0.05,0.4],[2.6,0.95,0.4],0.05,C.green,8);
    rod([2.6,0.95,0.4],[2.85,0.95,0.4],0.04,C.green,6);
    beam([2.6,1.0,0.4],[2.45,1.5,0.4],0.03,0.03,C.green);
    bx(0.4,0.05,0.4,C.conc,2.6,GT+0.02,0.4,undefined,0.01);
  }

  // ================= FUEL TANK ON STAND =================
  {
    const tx = 13.6, tz = 10.2, ty = 2.45, tr = 0.6, tl = 2.6;
    bx(3.0, 0.1, 2.0, C.conc, tx, 0.13, tz, undefined, 0.02);
    const t = add(cyl(tr, tr, tl, 20), C.tank, tx, ty, tz); t.rotation.z = P/2;
    for(const sg of [-1,1]){ const e = add(new THREE.SphereGeometry(tr, 16, 8, 0, P*2, 0, P/2), C.tank, tx+sg*tl/2, ty, tz); e.scale.y = 0.35; e.rotation.z = -sg*P/2; }
    add(new THREE.CylinderGeometry(tr+0.02, tr+0.02, 0.5, 20, 1, true), team, tx, ty, tz).rotation.z = P/2;
    bx(0.5, 0.36, 0.02, C.signRed, tx-0.75, ty, tz+tr+0.0, undefined, 0.005);
    bx(0.5, 0.36, 0.02, C.signRed, tx-0.75, ty, tz-tr-0.0, undefined, 0.005);
    for(const sx of [-0.85, 0.85]){
      bx(0.18, 0.28, 1.3, C.dark, tx+sx, ty-tr+0.02, tz, undefined, 0.02);
      for(const sz of [-0.55, 0.55]) beam([tx+sx*1.25, GT, tz+sz*1.35], [tx+sx, ty-tr-0.1, tz+sz], 0.08, 0.08, C.dark);
      beam([tx+sx*1.18, 0.5, tz-0.7], [tx+sx*1.05, 1.5, tz+0.62], 0.04, 0.04, C.dark);
      beam([tx+sx*1.18, 0.5, tz+0.7], [tx+sx*1.05, 1.5, tz-0.62], 0.04, 0.04, C.dark);
    }
    for(const sz of [-0.62, 0.62]) beam([tx-1.15, 0.9, tz+sz*1.25], [tx+1.15, 0.9, tz+sz*1.25], 0.05, 0.05, C.dark);
    for(const [sx,sz] of [[-1.25,-0.75],[1.25,-0.75],[1.25,0.75],[-1.25,0.75]]) bx(0.25,0.04,0.25,C.dark,tx+sx,GT+0.02,tz+sz*1.0,undefined,0.01);
    add(cyl(0.12,0.12,0.12,10), C.dark, tx+0.6, ty+tr, tz);
    rod([tx-0.5,ty+tr-0.05,tz],[tx-0.5,ty+tr+0.55,tz],0.035,C.dark,6);
    add(cyl(0.03,0.08,0.08,8), C.dark, tx-0.5, ty+tr+0.6, tz);
    bx(0.14,0.14,0.08,C.galvLt,tx+0.2,ty+tr-0.05,tz+0.25,undefined,0.01);
    // gravity outlet, hose and nozzle hanging on the stand
    rod([tx+tl/2-0.1,ty-tr+0.1,tz],[tx+tl/2-0.1,ty-tr-0.25,tz],0.05,C.dark,6);
    bx(0.12,0.12,0.12,C.signRed,tx+tl/2-0.1,ty-tr-0.3,tz,undefined,0.01);
    const hp = [[tx+tl/2-0.1,ty-tr-0.35,tz],[tx+1.35,1.1,tz+0.1],[tx+1.3,0.6,tz+0.3],[tx+1.15,0.9,tz+0.55],[tx+1.08,1.3,tz+0.66]];
    for(let i = 0; i < hp.length-1; i++) rod(hp[i], hp[i+1], 0.035, C.rubber, 6);
    bx(0.08,0.3,0.1,C.dark,tx+1.07,1.45,tz+0.7,undefined,0.01);
    bx(0.12,0.08,0.12,C.dark,tx+1.07,1.3,tz+0.64,undefined,0.01);
  }

  // ================= PROPANE TANK =================
  {
    const x = -8.4, z = 1.6, y = 1.05, r = 0.5, l = 2.2;
    for(const sx of [-0.65, 0.65]) bx(0.3, 0.55, 0.8, C.conc, x+sx, GT+0.27, z, undefined, 0.02);
    add(cyl(r, r, l, 18), C.white, x, y, z).rotation.z = P/2;
    for(const sg of [-1,1]){ const e = add(new THREE.SphereGeometry(r, 14, 8, 0, P*2, 0, P/2), C.white, x+sg*l/2, y, z); e.rotation.z = -sg*P/2; }
    add(cyl(0.22, 0.25, 0.22, 12), C.white, x, y+r+0.05, z);
    add(cyl(0.05, 0.22, 0.12, 12), C.white, x, y+r+0.21, z);
    bx(0.18,0.12,0.1,C.galvDk,x+0.4,y+r-0.02,z+0.2,undefined,0.01);
    rod([x+0.4,y+r-0.05,z+0.25],[x+0.4,0.2,z+0.55],0.02,C.galvDk,4);
  }

  // ================= TRACTOR =================
  {
    const T = group(9.0, GT, 2.4); T.rotation.y = 0.32;
    // rear wheels
    function wheel(x, zc, R, W, nl, rimR){
      const tw = add(cyl(R-0.05, R-0.05, W, 22), C.rubber, x, R, zc, T); tw.rotation.x = P/2;
      for(const sd of [-1,1]){
        const rim = add(cyl(rimR, rimR, 0.04, 16), C.yellow, x, R, zc+sd*(W/2-0.0), T); rim.rotation.x = P/2;
        const hub = add(cyl(0.16, 0.2, 0.08, 10), C.dark, x, R, zc+sd*(W/2+0.03), T); hub.rotation.x = P/2;
      }
      for(let i = 0; i < nl; i++){
        const a = i/nl*P*2;
        for(const sd of [-1,1]){
          const l = bx(0.09, R*0.22, W*0.5, C.rubber, x+(R-0.03)*Math.cos(a+sd*0.06), R+(R-0.03)*Math.sin(a+sd*0.06), zc+sd*W*0.24, T, 0.01);
          l.rotation.z = a; l.rotation.y = sd*0.5;
        }
      }
    }
    const rR = 0.95, fR = 0.62;
    for(const sd of [-1,1]) wheel(0, sd*1.05, rR, 0.6, 22, 0.55);
    for(const sd of [-1,1]) wheel(2.85, sd*0.98, fR, 0.42, 16, 0.36);
    bx(0.3, 0.3, 1.6, C.dark, 0, rR, 0, T, 0.03);             // rear axle housing
    bx(0.25, 0.2, 1.6, C.dark, 2.85, fR, 0, T, 0.03);          // front axle
    bx(3.9, 0.55, 0.9, C.dark, 1.4, 0.95, 0, T, 0.04);         // chassis / transmission
    frustum([[0.95,-0.5],[3.75,-0.46],[3.75,0.46],[0.95,0.5]], [[0.95,-0.43],[3.65,-0.36],[3.65,0.36],[0.95,0.43]], 1.15, 2.05, C.green, T);
    bx(0.08, 0.75, 0.72, C.dark, 3.76, 1.6, 0, T, 0.01);       // grille
    for(let i = 0; i < 5; i++) bx(0.03, 0.04, 0.66, C.steel, 3.81, 1.32+i*0.14, 0, T, 0.005);
    for(const sd of [-1,1]){
      bx(0.12, 0.12, 0.05, C.lamp, 3.6, 1.88, sd*0.38, T, 0.01);
      for(let i = 0; i < 4; i++) bx(0.5, 0.04, 0.03, C.dark, 2.0+i*0.04, 1.45+i*0.12, sd*0.47, T, 0.005); // side vents
    }
    // front suitcase weights
    bx(0.3, 0.3, 0.9, C.dark, 3.9, 0.95, 0, T, 0.02);
    for(let i = 0; i < 8; i++) bx(0.5, 0.42, 0.09, C.dark, 4.25, 0.95, -0.42+i*0.12, T, 0.02);
    // cab
    bx(1.9, 0.35, 1.25, C.green, -0.05, 1.75, 0, T, 0.03);
    for(const [cx,cz] of [[-0.85,-0.78],[0.9,-0.78],[0.9,0.78],[-0.85,0.78]]) bx(0.08, 1.1, 0.08, C.dark, cx, 2.48, cz, T, 0.01);
    bx(0.04, 1.0, 1.48, C.glass, 0.92, 2.47, 0, T, 0.005);
    bx(0.04, 1.0, 1.48, C.glass, -0.87, 2.47, 0, T, 0.005);
    for(const sd of [-1,1]) bx(1.7, 1.0, 0.04, C.glass, 0.02, 2.47, sd*0.79, T, 0.005);
    bx(0.5, 0.25, 0.5, C.dark, -0.4, 2.05, 0, T, 0.02); bx(0.12, 0.55, 0.5, C.dark, -0.6, 2.4, 0, T, 0.02); // seat
    rod([0.55,1.92,0],[0.38,2.45,0],0.03,C.dark,6,T);
    add(new THREE.TorusGeometry(0.18,0.025,4,12).rotateY(P/2), C.dark, 0.38, 2.48, 0, T).rotation.z = -0.5;
    bx(2.15, 0.18, 1.8, C.green, 0.02, 3.1, 0, T, 0.04);
    bx(1.95, 0.08, 1.6, C.white, 0.02, 3.22, 0, T, 0.02);
    for(const sd of [-1,1]){ bx(0.08, 0.1, 0.16, C.lamp, 1.1, 3.08, sd*0.55, T, 0.01); bx(0.08, 0.1, 0.16, C.lamp, 1.1, 3.08, sd*0.25, T, 0.01); bx(0.08, 0.1, 0.16, C.signRed, -1.08, 3.08, sd*0.7, T, 0.01); }
    add(cyl(0.08,0.08,0.1,8), C.yellow||C.signRed, -0.6, 3.31, 0, T);
    for(const sd of [-1,1]){ // mirrors
      rod([0.9,2.9,sd*0.82],[1.05,2.85,sd*1.35],0.02,C.dark,4,T);
      bx(0.05, 0.32, 0.2, C.dark, 1.05, 2.75, sd*1.4, T, 0.01);
    }
    // fenders over the rear wheels + lights
    for(const sd of [-1,1]){
      const f = add(new THREE.CylinderGeometry(rR+0.1, rR+0.1, 0.72, 16, 1, true, -P*0.3, P*0.62), C.green, 0, rR, sd*1.05, T);
      f.rotation.x = P/2; f.material.side = THREE.DoubleSide;
      bx(0.5, 0.06, 0.36, C.green, 0.05, rR+0.92, sd*0.72, T, 0.01); // fender to cab bracket
      bx(0.1, 0.12, 0.1, C.signRed, -0.75, rR+0.65, sd*1.38, T, 0.01);
    }
    // steps + handrail on the left
    for(let i = 0; i < 3; i++) bx(0.35, 0.04, 0.22, C.dark, 0.55, 0.55+i*0.38, -0.78, T, 0.005);
    beam([0.55,0.5,-0.68],[0.55,1.6,-0.68],0.04,0.04,C.dark,T);
    beam([0.75,1.3,-0.84],[0.75,2.4,-0.84],0.03,0.03,C.galvLt,T);
    // exhaust stack + air intake on the right
    add(cyl(0.09,0.09,1.2,8), C.dark, 1.2, 2.6, 0.3, T);
    add(cyl(0.07,0.07,0.06,8), C.dark, 1.2, 3.22, 0.3, T);
    add(cyl(0.12,0.12,0.5,10), C.green, 1.2, 2.3, 0.3, T);
    add(cyl(0.1,0.1,0.35,8), C.dark, 1.2, 2.25, -0.3, T);
    add(cyl(0.13,0.13,0.15,8), C.green, 1.2, 2.48, -0.3, T);
    // fuel tank + battery box
    bx(0.7, 0.45, 0.25, C.green, 1.4, 1.0, -0.58, T, 0.03);
    bx(0.5, 0.35, 0.25, C.dark, 1.6, 0.95, 0.58, T, 0.03);
    // rear hitch: lower links, top link, drawbar, PTO
    for(const sd of [-1,1]) beam([-0.3,0.6,sd*0.35],[-1.25,0.5,sd*0.42],0.08,0.08,C.dark,T);
    beam([-0.5,1.3,0],[-1.2,1.1,0],0.08,0.08,C.dark,T);
    bx(0.9, 0.08, 0.2, C.dark, -0.75, 0.45, 0, T, 0.01);
    add(cyl(0.05,0.05,0.25,8), C.steel, -0.45, 0.72, 0, T).rotation.z = P/2;
    for(const sd of [-1,1]) beam([-0.25,0.85,sd*0.4],[-1.05,0.6,sd*0.42],0.05,0.05,C.dark,T);
  }

  // ================= HAY WAGON WITH ROUND BALES =================
  {
    const Wg = group(5.0, GT, 7.9);
    const deckY = 1.05;
    for(const ax of [-2.2, 2.2]){
      bx(0.14, 0.14, 2.0, C.dark, ax, 0.42, 0, Wg, 0.02);
      for(const sd of [-1,1]){
        const t = add(cyl(0.4,0.4,0.24,16), C.rubber, ax, 0.4, sd*0.95, Wg); t.rotation.x = P/2;
        const h = add(cyl(0.2,0.2,0.26,10), C.galvLt, ax, 0.4, sd*0.95, Wg); h.rotation.x = P/2;
      }
      bx(0.5, 0.42, 1.6, C.dark, ax, 0.72, 0, Wg, 0.03);   // bolster
    }
    for(const sd of [-1,1]) bx(6.4, 0.2, 0.14, C.dark, 0, 0.95, sd*0.95, Wg, 0.02);
    for(let i = 0; i < 6; i++) bx(0.12, 0.14, 2.3, C.dark, -3.0+i*1.2, 0.92, 0, Wg, 0.02);
    for(let i = 0; i < 10; i++) bx(6.5, 0.07, 0.22, i%2 ? C.woodLt : C.wood, 0, deckY, -1.1+i*0.245, Wg, 0.01);
    // front ladder headboard
    for(const sd of [-1,0,1]) bx(0.1, 1.6, 0.1, C.dark, 3.15, deckY+0.8, sd*1.05, Wg, 0.01);
    for(let i = 0; i < 3; i++) bx(0.08, 0.08, 2.2, C.dark, 3.15, deckY+0.5+i*0.5, 0, Wg, 0.01);
    // tongue
    beam([2.4,0.5,-0.8],[5.0,0.5,0],0.1,0.1,C.dark,Wg);
    beam([2.4,0.5,0.8],[5.0,0.5,0],0.1,0.1,C.dark,Wg);
    add(new THREE.TorusGeometry(0.09,0.03,4,10), C.dark, 5.12, 0.5, 0, Wg).rotation.x = P/2;
    bx(0.08, 0.38, 0.08, C.dark, 4.6, 0.31, 0, Wg, 0.01); // tongue jack
    bx(0.3, 0.05, 0.3, C.dark, 4.6, 0.025, 0, Wg, 0.01);
    // round bales: 4 on the deck, 3 nested on top
    function bale(x, y){
      const b = add(cyl(0.78, 0.78, 1.5, 18), C.hay, x, y, 0, Wg); b.rotation.x = P/2;
      for(const sd of [-1,1]){ const e = add(cyl(0.7,0.7,0.04,18), C.hayEnd, x, y, sd*0.75, Wg); e.rotation.x = P/2; add(cyl(0.25,0.25,0.05,10), C.hay, x, y, sd*0.76, Wg).rotation.x = P/2; }
      for(const zz of [-0.45, 0, 0.45]){ const n = add(new THREE.CylinderGeometry(0.8,0.8,0.12,18,1,true), C.net, x, y, zz, Wg); n.rotation.x = P/2; }
    }
    const by = deckY + 0.035 + 0.78;
    for(const x of [-2.37, -0.79, 0.79, 2.37]) bale(x, by);
    for(const x of [-1.58, 0, 1.58]) bale(x, by + 1.56*Math.sin(P/3));
  }

  // ================= FENCES, GATE, MAILBOX =================
  function fence(ax, az, bxp, bzp, n){
    const posts = [];
    for(let i = 0; i <= n; i++){ const t = i/n; posts.push([ax+(bxp-ax)*t, az+(bzp-az)*t]); }
    const along = Math.abs(bxp-ax) > Math.abs(bzp-az); // runs along X?
    for(const [x,z] of posts){ bx(0.16, 1.4, 0.16, C.woodDk, x, 0.05+0.7, z, undefined, 0.02); add(cyl(0.02,0.09,0.06,4), C.woodDk, x, 1.48, z).rotation.y = P/4; }
    for(let i = 0; i < n; i++){
      const [x0,z0] = posts[i], [x1,z1] = posts[i+1], L = Math.hypot(x1-x0, z1-z0) + 0.14;
      for(const y of [0.45, 0.85, 1.25]){
        if(along) bx(L, 0.15, 0.04, C.woodLt, (x0+x1)/2, y, z0 + 0.1, undefined, 0.01);
        else bx(0.04, 0.15, L, C.woodLt, x0 + 0.1, y, (z0+z1)/2, undefined, 0.01);
      }
    }
  }
  fence(16.75, -11.85, 16.75, 0.9, 5);
  fence(16.75, 7.0, 16.75, 11.8, 2);
  fence(-2.8, 11.8, 16.75, 11.8, 8);
  fence(13.4, -11.85, 16.75, -11.85, 1);
  fence(-16.85, -2.6, -16.85, 4.1, 3);
  // tube farm gate, swung open into the yard, on a heavy hinge post
  {
    const hx = 16.75, hz = 7.0;
    bx(0.24, 1.6, 0.24, C.woodDk, hx, 0.85, hz, undefined, 0.02);
    const gx0 = hx-0.2, gx1 = hx-4.4, gz = hz-0.22;
    for(const y of [0.35, 0.6, 0.85, 1.1, 1.35]) rod([gx0,y,gz],[gx1,y,gz],0.025,C.galvLt,6);
    for(const x of [gx0, gx1]) rod([x,0.3,gz],[x,1.4,gz],0.03,C.galvLt,6);
    rod([gx0,1.35,gz],[gx0-2.1,0.35,gz],0.022,C.galvLt,6);
    rod([gx0-2.1,0.35,gz],[gx0-2.1,1.35,gz],0.022,C.galvLt,6);
    for(const y of [0.5, 1.2]) bx(0.24,0.06,0.2,C.dark,hx-0.12,y,hz-0.12,undefined,0.01);
    bx(0.24,1.6,0.24,C.woodDk, 16.75, 0.85, 0.9, undefined, 0.02); // latch post (stronger)
  }
  { // rural mailbox on a post by the driveway
    bx(0.12, 1.15, 0.12, C.woodDk, 16.75, 0.62, 1.45, undefined, 0.01);
    bx(0.5, 0.06, 0.24, C.woodDk, 16.75, 1.2, 1.45, undefined, 0.01);
    bx(0.48, 0.16, 0.2, C.galvLt, 16.75, 1.3, 1.45, undefined, 0.01);
    const mb = add(new THREE.CylinderGeometry(0.1,0.1,0.48,12,1,false,0,P), C.galvLt, 16.75, 1.38, 1.45); mb.rotation.z = P/2; mb.rotation.y = 0; mb.rotation.x = -P/2;
    bx(0.03, 0.2, 0.05, C.signRed, 16.68, 1.5, 1.57, undefined, 0.005);
  }


  // ================= HOPPER-BOTTOM FEED BIN (behind the barn) =================
  {
    const fx = -3.0, fz = -10.35, r = 1.1, h0 = 2.4, h1 = 6.2;
    bx(3.0, 0.2, 2.7, C.conc, fx, 0.18, fz, undefined, 0.02);
    const lp = [];
    for(let i = 0; i < 4; i++){ const a = i*P/2 + P/4; lp.push([fx+1.0*Math.cos(a), fz+1.0*Math.sin(a), a]); }
    for(const [x,z,a] of lp){
      beam([x,0.28,z],[fx+(r-0.04)*Math.cos(a),h0+0.35,fz+(r-0.04)*Math.sin(a)],0.12,0.12,C.galvDk);
      bx(0.3,0.04,0.3,C.galvDk,x,0.3,z,undefined,0.01);
    }
    for(let i = 0; i < 4; i++){ const [x0,z0] = lp[i], [x1,z1] = lp[(i+1)%4]; beam([x0*0.98+fx*0.02,1.1,z0*0.98+fz*0.02],[x1*0.98+fx*0.02,1.1,z1*0.98+fz*0.02],0.06,0.06,C.galvDk); }
    add(cyl(r, 0.18, 1.5, 24), C.galv, fx, h0-0.75, fz);
    add(cyl(0.16, 0.16, 0.45, 10), C.galvDk, fx, h0-1.65, fz);
    bx(0.5, 0.1, 0.36, C.dark, fx, h0-1.75, fz, undefined, 0.01);
    add(cyl(r, r, h1-h0, 24), C.galv, fx, (h0+h1)/2, fz);
    for(let y = h0+0.15; y < h1-0.05; y += 0.22) add(new THREE.CylinderGeometry(r+0.014, r+0.014, 0.05, 24, 1, true), C.galvLt, fx, y, fz);
    for(const y of [h0+0.02, h1-0.02]) add(cyl(r+0.04, r+0.04, 0.08, 24), C.galvDk, fx, y, fz);
    for(let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(r+0.05, r+0.05, 0.42, 6, 1, true, k*P/3+0.04, P/3-0.08), team, fx, h1-0.45, fz);
    add(cyl(0.22, r+0.1, 0.62, 24), C.galv, fx, h1+0.31, fz);
    add(cyl(0.26, 0.26, 0.14, 12), C.galvDk, fx, h1+0.66, fz);
    const lg = group(fx, 0, fz); lg.rotation.y = -0.35*P;
    for(const zz of [-0.2, 0.2]){ bx(0.05, h1-0.6, 0.05, C.galvDk, r+0.2, (h1+1.2)/2, zz, lg, 0.01); for(const y of [1.6, 3.6, 5.6]) bx(0.24, 0.05, 0.05, C.galvDk, r+0.08, y, zz, lg, 0.01); }
    for(let y = 1.0; y < h1+0.2; y += 0.3) bx(0.04, 0.04, 0.4, C.galvDk, r+0.2, y, 0, lg, 0.005);
  }

  // ================= TANDEM DISC HARROW (parked in the back lane) =================
  {
    const H = group(-5.0, GT, 0.6); H.rotation.y = P;
    const fr = C.signRed;
    bx(0.14, 0.14, 4.3, fr, 0.6, 0.78, 0, H, 0.02);
    bx(0.14, 0.14, 4.3, fr, -0.95, 0.78, 0, H, 0.02);
    for(const zz of [-2.1, 0, 2.1]) bx(1.7, 0.14, 0.14, fr, -0.17, 0.78, zz, H, 0.02);
    for(const [gx, sg] of [[0.2, 1], [-1.3, -1]]){
      for(const side of [-1, 1]){
        const g = group(gx, 0.27, side*1.05, H); g.rotation.y = side*sg*0.28;
        rod([0,0,-0.95],[0,0,0.95],0.03,C.dark,6,g);
        bx(0.1, 0.1, 1.9, fr, 0, 0.36, 0, g, 0.02);
        for(let i = 0; i < 8; i++){ const d = add(cyl(0.27, 0.27, 0.03, 14).rotateX(P/2), C.galvLt, 0, 0, -0.84+i*0.24, g); d.rotation.x = 0; }
        for(const zz of [-0.7, 0.7]){ bx(0.08, 0.5, 0.08, fr, 0, 0.18, zz, g, 0.01); }
        // hanger standards up to the main frame
        for(const zz of [-0.6, 0.6]) bx(0.08, 0.2, 0.08, fr, 0, 0.5, zz, g, 0.01);
      }
    }
    // transport wheels on a lift arm + hydraulic cylinder
    for(const zz of [-0.55, 0.55]){
      const t = add(cyl(0.33,0.33,0.22,14).rotateX(P/2), C.rubber, -0.35, 0.33, zz, H);
      add(cyl(0.16,0.16,0.24,8).rotateX(P/2), C.galvLt, -0.35, 0.33, zz, H);
      beam([-0.35,0.33,zz*0.6],[-0.05,0.8,zz*0.6],0.08,0.08,fr,H);
    }
    rod([-0.35,0.33,-0.55],[-0.35,0.33,0.55],0.04,C.dark,6,H);
    rod([0.55,0.9,0.1],[-0.15,0.5,0.1],0.05,C.galvLt,6,H);
    // tongue + jack
    beam([0.6,0.78,-0.9],[2.85,0.6,0],0.1,0.12,fr,H);
    beam([0.6,0.78,0.9],[2.85,0.6,0],0.1,0.12,fr,H);
    bx(0.3, 0.08, 0.16, C.dark, 2.95, 0.6, 0, H, 0.01);
    bx(0.08, 0.5, 0.08, C.dark, 2.55, 0.42, 0.16, H, 0.01);
    bx(0.24, 0.04, 0.24, C.dark, 2.55, 0.17, 0.16, H, 0.01);
  }

  // ================= PICKUP TRUCK =================
  {
    const T = group(8.3, GT, 10.6), body = paint(0x8a9298);
    for(const x of [-1.8, 1.75]) for(const sd of [-1,1]){
      add(cyl(0.42,0.42,0.3,16).rotateX(P/2), C.rubber, x, 0.42, sd*0.84, T);
      add(cyl(0.26,0.26,0.32,12).rotateX(P/2), C.galvLt, x, 0.42, sd*0.84, T);
      add(cyl(0.08,0.08,0.34,8).rotateX(P/2), C.dark, x, 0.42, sd*0.84, T);
      bx(1.05, 0.12, 0.14, C.dark, x, 0.9, sd*0.95, T, 0.03); // arch flare
    }
    bx(5.9, 0.62, 1.96, body, 0, 0.86, 0, T, 0.08);
    bx(1.35, 0.14, 1.9, body, 2.2, 1.22, 0, T, 0.05);                         // hood
    frustum([[-0.6,-0.96],[1.55,-0.96],[1.55,0.96],[-0.6,0.96]], [[-0.5,-0.84],[0.75,-0.84],[0.75,0.84],[-0.5,0.84]], 1.17, 1.95, body, T);
    beam([1.55,1.2,0],[0.77,1.93,0],0.04,1.6,C.glass,T).rotation.x = 0;     // windshield
    for(const sd of [-1,1]){
      bx(1.15, 0.5, 0.04, C.glass, 0.12, 1.58, sd*0.93, T, 0.01);
      bx(0.05, 0.62, 0.06, C.dark, -0.05, 1.56, sd*0.92, T, 0.01);          // B pillar
      bx(0.04, 0.5, 0.04, C.dark, -0.62, 0.95, sd*0.99, T, 0.005);          // door seams
      bx(0.04, 0.5, 0.04, C.dark, 0.55, 0.95, sd*0.99, T, 0.005);
      bx(0.04, 0.5, 0.04, C.dark, 1.55, 0.95, sd*0.99, T, 0.005);
      for(const hx of [0.35, -0.3]) bx(0.16, 0.04, 0.04, C.dark, hx, 1.06, sd*1.0, T, 0.005);
      bx(2.2, 0.06, 0.18, C.dark, 0.45, 0.48, sd*1.02, T, 0.01);            // running board
      rod([1.45,1.45,sd*0.9],[1.5,1.45,sd*1.12],0.02,C.dark,4,T);
      bx(0.06, 0.28, 0.18, C.dark, 1.5, 1.5, sd*1.2, T, 0.01);              // mirror
      bx(2.3, 0.4, 0.06, body, -1.75, 1.36, sd*0.95, T, 0.01);              // bed sides
      bx(2.3, 0.05, 0.1, C.dark, -1.75, 1.58, sd*0.95, T, 0.005);           // bed rail cap
      bx(0.06, 0.14, 0.04, C.signRed, -2.94, 1.25, sd*0.82, T, 0.005);      // tail light
      bx(0.06, 0.12, 0.3, C.lamp, 2.94, 1.08, sd*0.72, T, 0.01);            // headlight
    }
    bx(0.04, 0.42, 1.36, C.glass, -0.58, 1.6, 0, T, 0.01);                   // rear cab glass
    bx(2.3, 0.05, 1.84, C.dark, -1.75, 1.18, 0, T, 0.01);                    // bed floor
    bx(0.06, 0.42, 1.9, body, -2.92, 1.36, 0, T, 0.01);                      // tailgate
    bx(0.06, 0.42, 1.9, body, -0.62, 1.36, 0, T, 0.01);                      // bed front
    bx(0.5, 0.36, 1.8, C.galvLt, -0.9, 1.4, 0, T, 0.02);                     // crossover toolbox
    bx(0.06, 0.4, 1.3, C.dark, 2.96, 0.98, 0, T, 0.02);                      // grille
    for(let i = 0; i < 4; i++) bx(0.03, 0.04, 1.22, C.galvLt, 3.0, 0.84+i*0.1, 0, T, 0.005);
    bx(0.16, 0.2, 2.0, C.dark, 3.0, 0.62, 0, T, 0.03);                       // front bumper
    bx(0.16, 0.18, 2.0, C.galvLt, -3.0, 0.62, 0, T, 0.03);                   // rear bumper
    bx(0.3, 0.07, 0.07, C.dark, -3.2, 0.55, 0, T, 0.005);                    // hitch receiver
    add(new THREE.SphereGeometry(0.05,8,6), C.galvLt, -3.33, 0.62, 0, T);
    rod([1.0,1.94,0.6],[1.0,2.6,0.6],0.008,C.dark,4,T);                     // antenna
    bx(0.03, 0.16, 0.32, C.white, 3.09, 0.62, 0, T, 0.005); bx(0.03, 0.16, 0.32, C.white, -2.97, 0.9, 0, T, 0.005); // plates
    for(const sd of [-1,1]){ bx(0.1, 0.06, 0.06, C.signRed, 3.1, 0.55, sd*0.6, T, 0.005); bx(0.04, 0.08, 0.14, C.lamp, 3.09, 0.66, sd*0.82, T, 0.005); }
  }

  // ================= ROUND-BALE STACK, SQUARE BALES, DRUMS, STOCK TANK =================
  function upBale(x, y, z){
    add(cyl(0.78,0.78,1.5,18), C.hay, x, y+0.75, z);
    add(cyl(0.7,0.7,0.04,18), C.hayEnd, x, y+1.5, z);
    for(const yy of [0.4, 1.1]) add(new THREE.CylinderGeometry(0.8,0.8,0.12,18,1,true), C.net, x, y+yy, z);
  }
  for(const x of [-15.75, -14.15, -12.55, -10.95]) upBale(x, 0.08, 2.75);
  for(const x of [-15.75, -14.15]) upBale(x, 1.54, 2.75);
  {
    const sx0 = 14.45, sz0 = -11.3;
    const layers = [[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3],[0,1]];
    layers.forEach((ids, ly) => ids.forEach(id => {
      const ix = id % 2, iz = Math.floor(id/2), x = sx0 + ix*0.92 + (ly%2)*0.1, z = sz0 + iz*0.47, y = GT + 0.18 + ly*0.37;
      bx(0.9, 0.36, 0.45, C.hay, x, y, z, undefined, 0.03);
      for(const tx of [-0.22, 0.22]) bx(0.02, 0.37, 0.46, C.hayEnd, x+tx, y, z, undefined, 0.005);
    }));
  }
  for(const [x, z, m] of [[-2.35, 11.2, team], [-1.75, 11.25, C.greenDk], [-2.05, 10.65, C.signRed]]){
    add(cyl(0.29,0.29,0.88,14), m, x, GT+0.44, z);
    for(const y of [0.3, 0.6]) add(cyl(0.3,0.3,0.03,14), C.dark, x, GT+y, z);
    add(cyl(0.27,0.27,0.02,14), C.dark, x, GT+0.89, z);
    add(cyl(0.03,0.03,0.03,6), C.galvLt, x+0.15, GT+0.9, z);
  }
  {
    const x = 15.6, z = -1.3;
    add(new THREE.CylinderGeometry(0.85,0.85,0.6,22,1,true), C.galv, x, GT+0.3, z).material.side = THREE.DoubleSide;
    add(cyl(0.83,0.83,0.03,22), C.dark, x, GT+0.02, z);
    add(cyl(0.83,0.83,0.02,22), M(0x2f4a52, {roughness:0.3}), x, GT+0.5, z);
    add(new THREE.TorusGeometry(0.86,0.035,4,22).rotateX(P/2), C.galvDk, x, GT+0.6, z);
    for(let i = 0; i < 6; i++){ const a = i*P/3; bx(0.04,0.58,0.06,C.galvDk,x+0.87*Math.cos(a),GT+0.3,z+0.87*Math.sin(a),undefined,0.005).rotation.y = -a; }
    rod([x-0.6,GT+0.05,z-0.6],[x-0.6,GT+0.7,z-0.6],0.03,C.galvDk,6);
    rod([x-0.6,GT+0.7,z-0.6],[x-0.4,GT+0.7,z-0.4],0.03,C.galvDk,6);
  }
  fence(-16.85, -11.85, -4.7, -11.85, 5);
  fence(-16.85, 4.1, -16.85, 11.8, 3);
  // grass tufts along walls and around the tree
  {
    let sd = 11; const rn = () => (sd = (sd*16807)%2147483647)/2147483647;
    const spots = [];
    for(let x = 0.2; x < 12.4; x += 0.75) spots.push([x+rn()*0.3, -11.78]);
    for(let x = -15.6; x < -3.4; x += 0.8) spots.push([x+rn()*0.3, 11.66]);
    for(let i = 0; i < 12; i++) spots.push([-16.4+rn()*3.8, -2.5+rn()*3.6]);
    for(const [x,z] of spots){
      const th = 0.26+rn()*0.18, t = add(cyl(0.0, 0.1+rn()*0.05, th, 5), rn()<0.5?C.grassDk:C.leaf, x, 0.06+th/2, z);
      t.rotation.y = rn()*3;
    }
  }


  { // street pole at the lot corner feeding the yard pole
    const sx = 16.35, sz = 10.8;
    add(cyl(0.12, 0.16, 9.6, 10), C.woodDk, sx, 0.05+4.8, sz);
    bx(0.12, 0.12, 2.2, C.woodDk, sx, 9.1, sz, undefined, 0.01);
    for(const zz of [-0.9, 0, 0.9]){
      add(cyl(0.05,0.07,0.22,8), C.galvLt, sx, 9.27, sz+zz);
      rod([sx,9.36,sz+zz],[4,9.27,1.8+zz],0.012,C.dark,4);
    }
    beam([sx,8.85,sz-0.75],[sx,8.7,sz],0.05,0.05,C.dark); beam([sx,8.85,sz+0.75],[sx,8.7,sz],0.05,0.05,C.dark);
    rod([sx,8.6,sz],[sx-2.6,GT,sz+0.75],0.012,C.dark,4);
    rod([sx-2.2,GT+0.1,sz+0.63],[sx-1.15,GT+2.0,sz+0.33],0.045,C.yellow,6);
    bx(0.25,0.1,0.25,C.dark,sx-2.6,GT+0.03,sz+0.75,undefined,0.01);
    bx(0.25,0.35,0.05,C.white,sx,1.8,sz-0.16,undefined,0.005); // pole tag
  }
  {
    let sd = 29; const rn = () => (sd = (sd*16807)%2147483647)/2147483647;
    const spots = [];
    for(let z = -11.5; z < 0.6; z += 1.25) spots.push([16.55, z+rn()*0.4]);
    for(let z = 7.4; z < 11.4; z += 1.3) spots.push([16.55, z+rn()*0.3]);
    for(let x = -2.4; x < 16.3; x += 1.3) spots.push([x+rn()*0.4, 11.66]);
    for(const [x,z] of spots){
      const th = 0.22+rn()*0.2, t = add(cyl(0.0, 0.1+rn()*0.05, th, 5), rn()<0.5?C.grassDk:C.leaf, x, 0.1+th/2, z);
      t.rotation.y = rn()*3;
    }
  }


  { // farm entrance sign over the driveway (team-colour blank board)
    const ex = 16.45;
    for(const z of [0.55, 7.35]){ bx(0.26, 5.0, 0.26, C.woodDk, ex, 0.05+2.5, z, undefined, 0.03); add(cyl(0.03,0.16,0.1,4), C.woodDk, ex, 5.1, z).rotation.y = P/4; }
    bx(0.22, 0.24, 7.5, C.woodDk, ex, 4.72, 3.95, undefined, 0.03);
    for(const z of [0.85, 7.05]) beam([ex,4.6,z],[ex,3.85,z+(z<4?0.75:-0.75)],0.1,0.1,C.woodDk);
    for(const z of [2.55, 5.35]) rod([ex,4.6,z],[ex,4.12,z],0.015,C.dark,4);
    bx(0.08, 0.86, 3.3, C.white, ex, 3.7, 3.95, undefined, 0.02);
    bx(0.06, 0.64, 3.06, team, ex+0.05, 3.7, 3.95, undefined, 0.01);
    bx(0.06, 0.64, 3.06, team, ex-0.05, 3.7, 3.95, undefined, 0.01);
  }
  { // pallet stack by the machine shed
    for(let k = 0; k < 2; k++){
      const y = GT + k*0.15;
      for(const z of [-0.5, 0, 0.5]) bx(1.2, 0.09, 0.09, C.woodLt, -2.0, y+0.045, 4.85+z, undefined, 0.01);
      for(let i = 0; i < 7; i++) bx(0.12, 0.03, 1.1, i%2?C.wood:C.woodLt, -2.54+i*0.18, y+0.105, 4.85, undefined, 0.005);
    }
  }

  // ================= TREES, SHRUBS =================
  function tree(x, z, h, r, seed){
    add(cyl(0.16, 0.26, h*0.55, 8), C.bark, x, 0.05+h*0.275, z);
    for(const [dx,dy,dz,a] of [[0.5,0.48,0.3,0.4],[-0.5,0.52,-0.2,-0.5]]){ const br = add(cyl(0.07,0.1,h*0.25,6), C.bark, x+dx*0.5, h*dy, z+dz*0.5); br.rotation.z = -a*Math.sign(dx); }
    const blobs = [[0,0.72,0,1],[0.55,0.62,0.3,0.75],[-0.5,0.64,-0.35,0.78],[0.2,0.88,-0.45,0.7],[-0.3,0.85,0.45,0.68],[0.45,0.8,-0.2,0.6]];
    blobs.forEach(([dx,dy,dz,k],i) => { const b = add(new THREE.IcosahedronGeometry(r*k, 1), (i+seed)%2?C.leaf:C.leafDk, x+dx*r, h*dy, z+dz*r); b.rotation.y = i*0.7; });
  }
  tree(-14.5, -0.3, 7.6, 1.6, 0);
  for(const [x,z] of [[12.3,0.25],[10.3,0.2]]) add(new THREE.IcosahedronGeometry(0.42, 0), C.leafDk, x, 0.35, z).scale.set(1.3,0.8,1.0);
}});
