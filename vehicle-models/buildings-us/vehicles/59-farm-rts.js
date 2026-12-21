// Barn (standalone RTS copy) — a big, tall red gambrel barn with a lean-to on its right side and two
// tall concrete stave silos joined to it by a low feed room. No yard, vehicles, animals or props.
// Axes: +X front (big sliding doors), +Y up, +Z right. Lot 34 m x 24 m, thin pad underside at y = 0.
registerVehicle({ id:'farm-rts', name:'Barn (standalone)', nation:'United States', role:'Farmstead that produces food', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const P = Math.PI, team = mats.team;
  const C = {
    conc: paint(0xaaa69c), concDk: paint(0x8f8b82), concLt: paint(0xc4c0b6),
    red: paint(0x9c2b21), redDk: paint(0x84231b), white: paint(0xece8dc),
    roof: paint(0x3e4346), roofRib: paint(0x4c5256), darkIn: M(0x1a1714),
    silo: paint(0xc9c4b6), siloDk: paint(0xb3aea0),
    galv: paint(0xb5babd), galvDk: paint(0x9ba0a4), galvLt: paint(0xc9cdcf),
    woodDk: paint(0x5d4530), woodLt: paint(0x8d6d4a),
    steel: mats.steel, dark: mats.dark, glass: mats.glass, lamp: mats.lamp, brass: mats.brass,
  };
  const GT = 0.2; // pad top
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
  // profile prism: pts in (z,y), extruded along X from x0 to x1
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
  // vertical strips on a wall with rectangular holes [u0,u1,y0,y1]: returns [u, y0, y1]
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
    const f = 0.1;
    bx(w+2*f, f, 0.08, frameM, 0,  h/2+f/2, 0.03, gr, 0.01);
    bx(w+2*f, f, 0.08, frameM, 0, -h/2-f/2, 0.03, gr, 0.01);
    bx(f, h, 0.08, frameM, -w/2-f/2, 0, 0.03, gr, 0.01);
    bx(f, h, 0.08, frameM,  w/2+f/2, 0, 0.03, gr, 0.01);
    bx(0.05, h, 0.05, frameM, 0, 0, 0.03, gr, 0.005);
    bx(w, 0.05, 0.05, frameM, 0, 0, 0.03, gr, 0.005);
    bx(w+0.36, 0.08, 0.18, frameM, 0, -h/2-f-0.03, 0.08, gr, 0.01);
    bx(w+0.32, 0.12, 0.12, frameM, 0, h/2+f+0.06, 0.06, gr, 0.01);
  }
  // barn-style door: panel + white frame + X braces (two stacked X if tall)
  function xDoor(gr, w, h, panelM=C.red, trimM=C.white, z0=0.05){
    bx(w, h, 0.1, panelM, 0, 0, z0, gr, 0.02);
    const t = Math.min(0.2, 0.06*w + 0.04), zt = z0+0.07;
    bx(w, t, 0.05, trimM, 0,  h/2-t/2, zt, gr, 0.01);
    bx(w, t, 0.05, trimM, 0, -h/2+t/2, zt, gr, 0.01);
    bx(t, h, 0.05, trimM, -w/2+t/2, 0, zt, gr, 0.01);
    bx(t, h, 0.05, trimM,  w/2-t/2, 0, zt, gr, 0.01);
    const parts = h > w*1.15 ? 2 : 1, ph = (h - t)/parts;
    if(parts === 2) bx(w, t, 0.05, trimM, 0, 0, zt, gr, 0.01);
    for(let k = 0; k < parts; k++){
      const cy = parts === 2 ? (k ? ph/2 : -ph/2) : 0, iw = w - 2*t, ih = ph - t;
      const L = Math.hypot(iw, ih), a = Math.atan2(ih, iw);
      for(const sg of [1,-1]){ const d = bx(L, t*0.8, 0.04, trimM, 0, cy, zt, gr, 0.01); d.rotation.z = sg*a; }
    }
    // board lines on the panel
    for(let u = -w/2 + t + 0.3; u < w/2 - t - 0.1; u += 0.3) bx(0.03, h - 2*t, 0.03, C.redDk, u, 0, z0+0.055, gr, 0.005);
  }
  function gooseneck(gr, y, reach=0.55){ // wall lamp, local frame of a face group
    rod([0,y,0.0],[0,y+0.25,0.06],0.035,C.dark,6,gr);
    rod([0,y+0.25,0.06],[0,y+0.3,reach],0.035,C.dark,6,gr);
    add(cyl(0.07,0.28,0.18,12), C.dark, 0, y+0.22, reach, gr);
    add(cyl(0.08,0.08,0.05,8), C.lamp, 0, y+0.12, reach, gr);
    bx(0.16,0.2,0.05, C.dark, 0, y+0.1, 0.02, gr, 0.01);
  }
  // sliding door track hood with hanger brackets + rollers
  function track(gr, w, y, hangers){
    bx(w, 0.3, 0.26, C.dark, 0, y, 0.13, gr, 0.02);
    bx(w, 0.06, 0.32, C.galvDk, 0, y+0.17, 0.16, gr, 0.01);
    for(const hx of hangers){ bx(0.14, 0.42, 0.06, C.dark, hx, y-0.3, 0.3, gr, 0.01); add(cyl(0.09,0.09,0.06,10), C.steel, hx, y-0.08, 0.3, gr).rotation.x = P/2; }
    for(const ex of [-w/2+0.06, w/2-0.06]) bx(0.12, 0.42, 0.3, C.dark, ex, y-0.05, 0.15, gr, 0.01);
  }

  // ================= PAD =================
  bx(33.2, GT, 24, C.conc, 0.1, GT/2, 0, undefined, 0.02);
  for(let x = -16.0; x <= 16.3; x += 4.15) bx(0.05, 0.012, 24, C.concDk, x, GT+0.004, 0, undefined, 0.003); // saw cuts
  bx(1.8, 0.1, 9.2, C.concLt, 15.3, GT+0.05, -3.75, undefined, 0.02);   // apron at the big doors
  bx(1.4, 0.1, 4.4, C.concLt, 15.1, GT+0.05, 7.5, undefined, 0.02);    // apron at the lean-to door

  // ================= RED GAMBREL BARN =================
  const X0 = -15.4, X1 = 14.4, XM = (X0+X1)/2, ZC = -3.75, HW = 7.55, FY = 0.8, EH = 8.4, KZ = 5.0, KY = 14.0, RY = 17.4, RT = 0.16;
  const XL = X1 - X0 + 0.8; // roof length incl. gable overhangs
  bx(X1-X0+0.3, FY-GT+0.02, 2*HW+0.3, C.conc, XM, (FY+GT)/2, ZC, undefined, 0.03);
  prismX([[ZC-HW,FY],[ZC+HW,FY],[ZC+HW,EH],[ZC+KZ,KY],[ZC,RY],[ZC-KZ,KY],[ZC-HW,EH]], X0, X1, C.red);
  const bh = dz => { const d = Math.abs(dz); if(d >= HW) return EH; if(d > KZ) return EH + (HW-d)/(HW-KZ)*(KY-EH); return KY + (KZ-d)/KZ*(RY-KY); };
  const BAND = 7.0; // centre of the white band board on the long walls
  for(const s of [-1, 1]){
    const lo = slope(ZC+s*HW, EH, ZC+s*KZ, KY, XM), up = slope(ZC+s*KZ, KY, ZC, RY, XM);
    const L1 = lo.userData.L, L2 = up.userData.L;
    const zlo = s*0.3, llo = L1 + 0.6;          // lower plane: 0.6 eave overhang
    const zup = -s*0.04, lup = L2 + 0.08;       // upper plane: small ridge extension
    bx(XL, RT, llo, C.roof, 0, RT/2, zlo, lo, 0.02);
    bx(XL, RT, lup, C.roof, 0, RT/2, zup, up, 0.02);
    for(let x = -XL/2+0.2; x <= XL/2-0.19; x += 0.38){
      bx(0.06, 0.06, llo-0.04, C.roofRib, x, RT+0.03, zlo, lo, 0.01);
      bx(0.06, 0.06, lup-0.04, C.roofRib, x, RT+0.03, zup, up, 0.01);
    }
    for(const xe of [-XL/2+0.04, XL/2-0.04]){
      bx(0.1, 0.4, llo, C.white, xe, RT/2-0.06, zlo, lo, 0.01);
      bx(0.1, 0.4, lup, C.white, xe, RT/2-0.06, zup, up, 0.01);
    }
    bx(XL, 0.36, 0.08, C.white, 0, RT/2-0.08, s*(L1/2+0.6), lo, 0.01); // eave fascia
    // team band (segmented) along the steep lower roof, both sides
    const nSeg = 8, gap = 0.34, segW = (XL - 1.2 - (nSeg-1)*gap)/nSeg;
    for(let i = 0; i < nSeg; i++){
      const x = -XL/2 + 0.6 + segW/2 + i*(segW+gap);
      bx(segW, 0.04, 1.3, team, x, RT+0.075, s*(L1/2 - 0.9), lo, 0.01);
    }
    for(let x = -XL/2+0.4; x <= XL/2-0.3; x += 0.76) bx(0.16, 0.1, 0.08, C.galvLt, x, RT+0.1, s*(L1/2+0.2), lo, 0.01); // snow guards
    bx(XL, 0.24, 0.24, C.roofRib, XM, KY+0.09, ZC+s*(KZ+0.09), undefined, 0.02); // knuckle cap
    // gutter
    const zg = ZC + s*(HW+0.38), yg = EH - 0.68;
    bx(X1-X0+0.5, 0.2, 0.2, C.white, XM, yg, zg, undefined, 0.02);
    for(let x = X0; x <= X1; x += 2.5) bx(0.06, 0.12, 0.34, C.white, x, yg+0.04, zg - s*0.12, undefined, 0.01); // hangers
    // white backing board + segmented team band along the long wall
    const zw = ZC + s*HW;
    bx(X1-X0-0.1, 0.9, 0.06, C.white, XM, BAND, zw + s*0.03, undefined, 0.01);
    for(let i = 0; i < 10; i++) bx(2.5, 0.6, 0.04, team, X0+0.25+1.25+i*2.92, BAND, zw + s*0.075, undefined, 0.01);
    // battens between the band and the eave
    { const fdu = face(0, 0, zw, s<0?'nz':'pz'); for(let u = X0+0.25; u <= X1-0.24; u += 0.4) bx(0.09, EH-BAND-0.5, 0.05, C.redDk, s<0?-u:u, (EH+BAND+0.46)/2-0.02, 0.025, fdu, 0.01); }
    // corner boards
    for(const xc of [X0, X1]) bx(0.26, EH-FY+0.05, 0.26, C.white, xc + (xc===X0?0.07:-0.07), (EH+FY)/2, zw - s*0.07, undefined, 0.01);
    // rafter tails under the eave overhang
    for(let x = -XL/2+0.5; x <= XL/2-0.4; x += 0.76) bx(0.1, 0.18, 0.62, C.white, x, -0.09, s*(L1/2+0.28), lo, 0.01);
  }
  // split-stone foundation joints
  for(const s of [-1, 1]) for(let x = X0+0.45; x < X1-0.2; x += 0.9){
    if(s > 0 && !(x < -13.6 || (x > -2.4 && x < -1.0))) continue;
    bx(0.05, FY-GT-0.12, 0.04, C.concDk, x, (FY+GT)/2, ZC+s*(HW+0.16), undefined, 0.005);
  }
  for(const xe of [X0-0.16, X1+0.16]) for(let z = ZC-HW+0.45; z < ZC+HW-0.2; z += 0.9) bx(0.04, FY-GT-0.12, 0.05, C.concDk, xe, (FY+GT)/2, z, undefined, 0.005);
  // ---- left long wall (-Z): two rows of windows, big sliding door, man door, downpipes ----
  {
    const s = -1, zw = ZC - HW, fd = face(0, 0, zw, 'nz'), lx = x => -x;
    const lowWins = [-13, -10, -7, -4.3, 3.3, 6.3, 12.6], upWins = [-13, -10, -7, -4.3, 3.3, 6.3, 9.6, 12.6];
    for(const wx of lowWins) windowAt(face(lx(wx), 3.4, 0, 'pz', fd), 1.0, 1.3);
    for(const wx of upWins) windowAt(face(lx(wx), 5.7, 0, 'pz', fd), 1.0, 1.1);
    const holes = lowWins.map(wx => [wx-0.7, wx+0.7, 2.5, 4.35]).concat(upWins.map(wx => [wx-0.7, wx+0.7, 4.9, 6.55]));
    const SD = -0.5;                                   // sliding door centre
    holes.push([SD-2.25, SD+2.25, 0, 6.15], [9.0, 10.2, 0, 3.55]);
    for(const [u, y0, y1] of strips(X0+0.25, X1-0.25, 0.4, FY+0.02, () => BAND-0.47, holes))
      bx(0.09, y1-y0, 0.05, C.redDk, lx(u), (y0+y1)/2, 0.025, fd, 0.01);
    // sliding double door (closed) with track
    for(const c of [-1.05, 1.05]) xDoor(face(lx(SD+c), FY+2.5, 0.08, 'pz', fd), 2.1, 5.0);
    const tg = face(lx(SD), 0, 0, 'pz', fd);
    track(face(0, 5.9, 0, 'pz', tg), 4.7, 0, [-1.7, -0.4, 0.4, 1.7]);
    gooseneck(face(0, 0, 0, 'pz', tg), 6.1, 0.4);
    bx(4.4, 0.1, 0.5, C.concLt, lx(SD), GT+0.05, 0.25, fd, 0.01); // threshold ramp
    // man door with gable hood and stoop
    const md = face(lx(9.6), 0, 0, 'pz', fd);
    xDoor(face(0, FY+1.1, 0, 'pz', md), 1.05, 2.2);
    bx(1.4, 0.12, 0.12, C.white, 0, FY+2.3, 0.06, md, 0.01);
    const aw = bx(1.7, 0.08, 0.62, C.roof, 0, FY+2.58, 0.3, md, 0.01); aw.rotation.x = 0.32;
    bx(1.7, 0.16, 0.06, C.white, 0, FY+2.46, 0.6, md, 0.01);
    for(const sg of [-1,1]) beam([sg*0.75,FY+2.2,0.02],[sg*0.75,FY+2.45,0.52],0.07,0.07,C.white,md);
    bx(1.6, FY-GT+0.02, 0.48, C.conc, 0, (FY+GT)/2, 0.24, md, 0.02);
    gooseneck(face(0.95, 0, 0, 'pz', md), FY+1.95, 0.4);
    add(new THREE.SphereGeometry(0.05, 6, 4), C.brass, 0.36, FY+1.05, 0.15, md);
    // downpipes
    for(const xg of [X0+0.3, XM - 4.2, X1-0.3]){
      const zg = zw - 0.38, zp = zw - 0.12;
      rod([xg,EH-0.74,zg],[xg,EH-1.1,zp],0.065,C.white,8);
      rod([xg,EH-1.08,zp],[xg,FY+0.08,zp],0.065,C.white,8);
      rod([xg,FY+0.1,zp],[xg,GT+0.12,zw-0.3],0.065,C.white,8);
      for(const yb of [2.0, 4.0, 6.0]) bx(0.18, 0.07, 0.14, C.white, xg, yb, zw-0.06, undefined, 0.01);
      bx(0.5, 0.07, 0.36, C.concDk, xg, GT+0.035, zw-0.3, undefined, 0.01);
    }
  }
  // ---- right long wall (+Z): mostly covered by the lean-to and feed room; battens where it shows ----
  {
    const zw = ZC + HW, fd = face(0, 0, zw, 'pz');
    const holes = [[-13.6, -2.4, 0, 5.95], [-1.0, X1, 0, 6.45]];
    for(const [u, y0, y1] of strips(X0+0.25, X1-0.25, 0.4, FY+0.02, () => BAND-0.47, holes))
      bx(0.09, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.025, fd, 0.01);
    windowAt(face(-14.4, 3.4, 0, 'pz', fd), 0.8, 1.2);
  }
  bx(XL, 0.22, 0.6, C.roofRib, XM, RY+0.24, ZC, undefined, 0.03); // ridge cap
  for(let x = X0+1; x <= X1-1; x += 2.4) bx(0.12, 0.05, 0.64, C.roof, x, RY+0.36, ZC, undefined, 0.01); // ridge cap joints

  // ---------- front gable (x = X1, faces +X) ----------
  {
    const fg = face(X1, 0, ZC, 'px'); // local x = -dz
    // big sliding doors (closed) with track hood
    for(const c of [-1.8, 1.8]) xDoor(face(c, FY+2.85, 0.08, 'pz', fg), 3.6, 5.7);
    bx(0.12, 5.6, 0.08, C.white, 0, FY+2.85, 0.27, fg, 0.01); // meeting stile
    for(const sg of [-1,1]) bx(0.08, 0.5, 0.12, C.dark, sg*0.25, FY+2.6, 0.3, fg, 0.01); // latch
    track(face(0, FY+6.05, 0, 'pz', fg), 12.6, 0, [-3.0, -0.6, 0.6, 3.0]);
    for(const sg of [-1,1]) bx(0.14, 0.5, 0.14, C.dark, sg*6.6, FY+0.25, 0.12, fg, 0.01); // door stops
    for(const sg of [-1,1]) windowAt(face(sg*5.7, 3.6, 0, 'pz', fg), 1.0, 1.4);
    for(const sg of [-1,1]) gooseneck(face(sg*4.2, 0, 0, 'pz', fg), FY+6.4, 0.55);
    // loft level: windows + big hay loft door under the hay hood
    for(const sg of [-1,1]) windowAt(face(sg*4.5, 9.3, 0, 'pz', fg), 1.0, 1.2);
    for(const sg of [-1,1]) windowAt(face(sg*2.6, 9.3, 0, 'pz', fg), 0.8, 1.2);
    for(const c of [-0.6, 0.6]) xDoor(face(c, 12.0, 0, 'pz', fg), 1.2, 3.0, C.red, C.white, 0.05);
    bx(2.7, 0.16, 0.18, C.white, 0, 13.62, 0.09, fg, 0.01);
    bx(2.7, 0.12, 0.3, C.white, 0, 10.42, 0.15, fg, 0.01);
    for(const sg of [-1,1]) for(const yh of [10.9, 13.1]) bx(0.5, 0.08, 0.05, C.dark, sg*1.0, yh, 0.2, fg, 0.005); // strap hinges
    // battens on the gable
    const holes = [[-5.4, 5.4, 0, FY+6.45], [-6.38, -5.02, 2.7, 4.55], [5.02, 6.38, 2.7, 4.55],
      [-5.18,-3.82,8.45,10.15],[3.82,5.18,8.45,10.15],[-3.18,-2.02,8.45,10.15],[2.02,3.18,8.45,10.15],[-1.35,1.35,10.35,13.75]];
    for(const [u,y0,y1] of strips(-7.3, 7.3, 0.4, FY+0.02, u => bh(u)-0.18, holes)) bx(0.09, y1-y0, 0.05, C.redDk, -u, (y0+y1)/2, 0.025, fg, 0.01);
    // white horizontal trim at the eave line
    for(const sg of [-1,1]) bx(1.9, 0.18, 0.1, C.white, sg*6.6, EH-0.09, 0.05, fg, 0.01);
  }
  // hay hood at the apex with trolley beam, pulley and hook
  const HB = 14.75, HT = 16.45, HZ = 1.35;
  prismX([[ZC-HZ,HB],[ZC+HZ,HB],[ZC,HT]], X1-0.05, X1+1.8, C.red);
  for(const s of [-1,1]){
    const g = slope(ZC+s*HZ, HB, ZC, HT, X1+0.9);
    bx(2.0, 0.12, g.userData.L+0.3, C.roof, 0, 0.06, s*0.13, g, 0.01);
    bx(0.08, 0.28, g.userData.L+0.3, C.white, 0.98, 0.0, s*0.13, g, 0.01);
    for(let x = -0.85; x <= 0.86; x += 0.34) bx(0.05, 0.05, g.userData.L+0.26, C.roofRib, x, 0.14, s*0.13, g, 0.01);
  }
  bx(2.3, 0.16, 0.14, C.woodDk, X1+1.05, HB-0.1, ZC, undefined, 0.01);
  bx(0.18, 0.24, 0.18, C.dark, X1+2.05, HB-0.28, ZC, undefined, 0.01);
  add(cyl(0.12,0.12,0.06,12), C.steel, X1+2.05, HB-0.45, ZC).rotation.x = P/2;
  rod([X1+2.05,HB-0.5,ZC],[X1+2.05,13.0,ZC],0.02,C.woodLt,4);
  add(new THREE.TorusGeometry(0.09,0.022,4,10,P*1.3), C.dark, X1+2.05, 12.92, ZC);

  // ---------- rear gable (x = X0, faces -X) ----------
  {
    const rg = face(X0, 0, ZC, 'nx'); // local x = +dz
    for(const c of [-1.15, 1.15]) xDoor(face(c, FY+2.1, 0.07, 'pz', rg), 2.3, 4.2);
    track(face(0, FY+4.45, 0, 'pz', rg), 9.4, 0, [-2.0, -0.5, 0.5, 2.0]);
    for(const sg of [-1,1]) windowAt(face(sg*5.2, 3.6, 0, 'pz', rg), 1.0, 1.4);
    for(const sg of [-1,1]) windowAt(face(sg*4.2, 9.3, 0, 'pz', rg), 1.0, 1.2);
    windowAt(face(0, 9.6, 0, 'pz', rg), 1.6, 1.4);
    // barn quilt (team colour)
    const q = group(0, 12.4, 0.085, rg); q.rotation.z = P/4;
    bx(1.7, 1.7, 0.06, C.white, 0, 0, 0, q, 0.01);
    const pat = [team, C.white, team, C.white, C.redDk, C.white, team, C.white, team];
    for(let i = 0; i < 9; i++){ const cx = (i%3-1)*0.5, cy = (Math.floor(i/3)-1)*0.5; bx(0.46, 0.46, 0.05, pat[i], cx, cy, 0.05, q, 0.005); }
    for(const sg of [-1,1]){ bx(0.18, 0.18, 0.05, team, sg*0.5, 0, 0.09, q, 0.005); bx(0.18, 0.18, 0.05, team, 0, sg*0.5, 0.09, q, 0.005); }
    // louvred vent near the apex
    bx(1.2, 1.1, 0.08, C.white, 0, 15.2, 0.04, rg, 0.01);
    for(let i = 0; i < 5; i++){ const l = bx(1.0, 0.06, 0.14, C.dark, 0, 14.8+i*0.2, 0.1, rg, 0.005); l.rotation.x = 0.5; }
    const holes = [[-2.6,2.6,0,FY+4.9],[-5.88,-4.52,2.7,4.55],[4.52,5.88,2.7,4.55],[-4.88,-3.52,8.45,10.15],[3.52,4.88,8.45,10.15],
      [-1.15,1.15,8.65,10.55],[-0.68,0.68,14.55,15.85]];
    for(const [u,y0,y1] of strips(-7.3, 7.3, 0.4, FY+0.02, u => bh(u)-0.18, holes)) bx(0.09, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.025, rg, 0.01);
    for(const sg of [-1,1]) bx(1.9, 0.18, 0.1, C.white, sg*6.6, EH-0.09, 0.05, rg, 0.01);
    gooseneck(face(0, 0, 0, 'pz', rg), FY+4.9, 0.5);
  }
  // cupolas with louvres; weathervane on the front one; lightning rods on the ridge
  for(const cx of [XM-7.2, XM+7.2]){
    const cb = 16.35;
    bx(2.0, 1.8, 2.0, C.red, cx, cb+0.9, ZC, undefined, 0.02);
    for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) bx(0.16, 1.82, 0.16, C.white, cx+dx*0.97, cb+0.9, ZC+dz*0.97, undefined, 0.01);
    bx(2.2, 0.14, 2.2, C.white, cx, cb+1.85, ZC, undefined, 0.01);
    bx(1.5, 1.0, 1.5, C.white, cx, cb+2.4, ZC, undefined, 0.02);
    for(const [dx,dz,dir] of [[1,0,'px'],[-1,0,'nx'],[0,1,'pz'],[0,-1,'nz']]){
      const f = face(cx+dx*0.75, cb+2.4, ZC+dz*0.75, dir);
      for(let i = 0; i < 6; i++){ const l = bx(1.1, 0.06, 0.14, C.dark, 0, -0.36+i*0.145, 0.03, f, 0.005); l.rotation.x = 0.55; }
    }
    frustum([[cx-1.25,ZC-1.25],[cx+1.25,ZC-1.25],[cx+1.25,ZC+1.25],[cx-1.25,ZC+1.25]],
            [[cx-0.1,ZC-0.1],[cx+0.1,ZC-0.1],[cx+0.1,ZC+0.1],[cx-0.1,ZC+0.1]], cb+2.92, cb+3.85, C.roof);
    bx(2.6, 0.08, 2.6, C.white, cx, cb+2.94, ZC, undefined, 0.01);
    add(cyl(0.07,0.1,0.28,8), C.dark, cx, cb+3.95, ZC);
    add(new THREE.SphereGeometry(0.12, 8, 6), C.brass, cx, cb+4.14, ZC);
  }
  { // weathervane on the front cupola
    const cx = XM+7.2, y0 = 20.6;
    rod([cx,y0-0.1,ZC],[cx,y0+1.5,ZC],0.035,C.dark,6);
    for(const a of [0, P/2]){ const r = bx(1.0, 0.035, 0.035, C.dark, cx, y0+0.4, ZC, undefined, 0.005); r.rotation.y = a; }
    for(const [dx,dz] of [[0.5,0],[-0.5,0],[0,0.5],[0,-0.5]]) bx(0.12,0.15,0.03,C.dark,cx+dx,y0+0.4,ZC+dz,undefined,0.005).rotation.y = dz?P/2:0;
    const ar = group(cx, y0+1.0, ZC); ar.rotation.y = 0.6;
    bx(1.6, 0.06, 0.04, C.dark, 0, 0, 0, ar, 0.005);
    const sh = new THREE.Shape([new THREE.Vector2(0.8,0.17), new THREE.Vector2(1.12,0), new THREE.Vector2(0.8,-0.17)]);
    add(new THREE.ExtrudeGeometry(sh, {depth:0.03, bevelEnabled:false}), C.dark, 0, 0, -0.015, ar);
    const tl = new THREE.Shape([new THREE.Vector2(-0.8,0.3), new THREE.Vector2(-0.4,0.03), new THREE.Vector2(-0.4,-0.03), new THREE.Vector2(-0.8,-0.2)]);
    add(new THREE.ExtrudeGeometry(tl, {depth:0.03, bevelEnabled:false}), C.dark, 0, 0, -0.015, ar);
    // rooster silhouette on top of the arrow
    const ro = new THREE.Shape([new THREE.Vector2(-0.3,0.02), new THREE.Vector2(0.25,0.02), new THREE.Vector2(0.32,0.3), new THREE.Vector2(0.2,0.42),
      new THREE.Vector2(0.12,0.3), new THREE.Vector2(-0.05,0.22), new THREE.Vector2(-0.25,0.5), new THREE.Vector2(-0.38,0.3)]);
    add(new THREE.ExtrudeGeometry(ro, {depth:0.03, bevelEnabled:false}), C.dark, 0, 0, -0.015, ar);
    add(new THREE.SphereGeometry(0.09, 8, 6), C.brass, cx, y0+0.7, ZC);
  }
  for(const lx of [X0+1.0, XM-10.8, XM-3.6, XM+3.6, XM+10.8, X1-1.0]){ rod([lx,RY+0.3,ZC],[lx,RY+1.4,ZC],0.03,C.dark,6); add(new THREE.SphereGeometry(0.1,8,6), C.galvLt, lx, RY+1.44, ZC); bx(0.18,0.08,0.18,C.dark,lx,RY+0.36,ZC,undefined,0.01); }
  rod([X0-0.3,RY+0.42,ZC],[X1+0.3,RY+0.42,ZC],0.02,C.dark,4);
  for(const xr of [X0+0.5, X1-0.5]){ // lightning rod cable down the gable corners
    rod([xr,RY+0.42,ZC],[xr,RY+0.36,ZC],0.02,C.dark,4);
  }

  // ================= LEAN-TO (right side, front half) =================
  const LX0 = -1.0, LX1 = X1, LZ0 = ZC+HW-0.1, LZ1 = 10.6, LB = 0.5, LTOP = 6.35, LLOW = 5.0;
  const ly = z => LTOP - (z - (ZC+HW))*(LTOP-LLOW)/(LZ1-(ZC+HW));
  bx(LX1-LX0+0.2, LB-GT+0.02, LZ1-LZ0+0.2, C.conc, (LX0+LX1)/2, (LB+GT)/2, (LZ0+LZ1)/2, undefined, 0.02);
  prismX([[LZ0,LB],[LZ1,LB],[LZ1,LLOW],[LZ0,ly(LZ0)]], LX0, LX1, C.red);
  {
    const g = slope(ZC+HW, LTOP, LZ1, LLOW, (LX0+LX1)/2 + 0.08), L = g.userData.L, LL = LX1-LX0+0.45;
    bx(LL, RT, L+0.55, C.roof, 0, RT/2, 0.27, g, 0.02);
    for(let x = -LL/2+0.2; x <= LL/2-0.19; x += 0.38) bx(0.06, 0.06, L+0.5, C.roofRib, x, RT+0.03, 0.27, g, 0.01);
    for(const xe of [-LL/2+0.04, LL/2-0.04]) bx(0.1, 0.36, L+0.55, C.white, xe, RT/2-0.06, 0.27, g, 0.01);
    bx(LL, 0.34, 0.08, C.white, 0, RT/2-0.08, L/2+0.55, g, 0.01);
    bx(LL, 0.2, 0.24, C.roofRib, 0, RT+0.02, -L/2+0.05, g, 0.01); // flashing against the barn wall
    for(let x = -LL/2+0.4; x <= LL/2-0.3; x += 0.76) bx(0.16, 0.1, 0.08, C.galvLt, x, RT+0.1, L/2+0.15, g, 0.01);
    for(let x = -LL/2+0.5; x <= LL/2-0.4; x += 0.76) bx(0.1, 0.16, 0.5, C.white, x, -0.08, L/2+0.2, g, 0.01); // rafter tails
    for(const vx of [-4.5, 4.5]){ // roof vents
      add(cyl(0.22,0.26,0.4,10), C.galvDk, vx, RT+0.2, 0.5, g);
      add(cyl(0.38,0.3,0.18,10), C.galvLt, vx, RT+0.48, 0.5, g);
    }
  }
  // gutter + downpipes on the lean-to eave
  {
    const zg = LZ1 + 0.42, yg = LLOW - 0.28;
    bx(LX1-LX0+0.6, 0.18, 0.18, C.white, (LX0+LX1)/2, yg, zg, undefined, 0.02);
    for(let x = LX0+0.5; x <= LX1; x += 2.5) bx(0.06, 0.12, 0.34, C.white, x, yg+0.04, zg-0.12, undefined, 0.01);
    for(const xg of [LX0+0.3, LX1-0.3]){
      rod([xg,yg-0.05,zg],[xg,yg-0.35,LZ1+0.12],0.06,C.white,8);
      rod([xg,yg-0.33,LZ1+0.12],[xg,LB+0.08,LZ1+0.12],0.06,C.white,8);
      rod([xg,LB+0.1,LZ1+0.12],[xg,GT+0.12,LZ1+0.4],0.06,C.white,8);
      for(const yb of [1.6, 3.2]) bx(0.16, 0.07, 0.14, C.white, xg, yb, LZ1+0.05, undefined, 0.01);
      bx(0.5, 0.07, 0.4, C.concDk, xg, GT+0.035, LZ1+0.5, undefined, 0.01);
    }
  }
  for(let x = LX0+0.45; x < LX1-0.2; x += 0.9) bx(0.05, LB-GT-0.08, 0.04, C.concDk, x, (LB+GT)/2, LZ1+0.11, undefined, 0.005);
  for(let z = LZ0+0.6; z < LZ1-0.2; z += 0.9) bx(0.04, LB-GT-0.08, 0.05, C.concDk, LX1+0.11, (LB+GT)/2, z, undefined, 0.005);
  // lean-to outer wall (+Z)
  {
    const fd = face(0, 0, LZ1, 'pz');
    const wins = [0.8, 3.6, 9.6, 12.6], DX = 6.6, LBAND = 4.3;
    for(const wx of wins) windowAt(face(wx, 2.6, 0, 'pz', fd), 1.0, 1.2);
    for(const c of [-0.6, 0.6]) xDoor(face(DX+c, LB+1.5, 0.06, 'pz', fd), 1.2, 3.0);
    for(const c of [-1, 1]) for(const yh of [LB+0.5, LB+1.5, LB+2.5]) bx(0.42, 0.07, 0.05, C.dark, DX+c*1.0, yh, 0.2, fd, 0.005); // strap hinges
    bx(2.6, 0.14, 0.14, C.white, DX, LB+3.08, 0.07, fd, 0.01);
    gooseneck(face(DX, 0, 0, 'pz', fd), LB+3.25, 0.45);
    bx(2.8, 0.1, 1.0, C.concLt, DX, GT+0.05, 0.5, fd, 0.01);
    bx(LX1-LX0-0.1, 0.72, 0.06, C.white, (LX0+LX1)/2, LBAND, 0.03, fd, 0.01);
    for(let i = 0; i < 6; i++) bx(2.05, 0.46, 0.04, team, LX0+0.3+1.025+i*2.52, LBAND, 0.075, fd, 0.01);
    const holes = wins.map(wx => [wx-0.7, wx+0.7, 1.75, 3.45]).concat([[DX-1.35, DX+1.35, 0, 3.2]]);
    for(const [u,y0,y1] of strips(LX0+0.25, LX1-0.25, 0.4, LB+0.02, () => LBAND-0.37, holes)) bx(0.09, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.025, fd, 0.01);
    for(let u = LX0+0.25; u <= LX1-0.24; u += 0.4) bx(0.09, LLOW-LBAND-0.38, 0.05, C.redDk, u, (LLOW+LBAND+0.36)/2-0.02, 0.025, fd, 0.01);
    for(const xc of [LX0, LX1]) bx(0.24, LLOW-LB, 0.24, C.white, xc + (xc===LX0?0.06:-0.06), (LLOW+LB)/2, -0.06, fd, 0.01);
  }
  // lean-to front (+X): sliding door + window
  {
    const fg = face(LX1, 0, 0, 'px'); // local x = -z
    const DZ = 7.5, DW = 3.6, DH = 4.0;
    xDoor(face(-DZ, LB+DH/2, 0.08, 'pz', fg), DW, DH);
    track(face(-DZ, LB+DH+0.3, 0, 'pz', fg), 5.6, 0, [-1.2, 1.2]);
    windowAt(face(-4.75, 3.0, 0, 'pz', fg), 0.9, 1.3);
    bx(0.24, LLOW-LB, 0.24, C.white, -LZ1+0.06, (LLOW+LB)/2, -0.06, fg, 0.01);
    gooseneck(face(-4.75, 0, 0, 'pz', fg), 4.6, 0.45);
    const holes = [[-DZ-DW/2-0.1, -DZ+DW/2+0.1, 0, LB+DH+0.6], [-5.4, -4.1, 2.1, 3.95]];
    for(const [u,y0,y1] of strips(-LZ1+0.25, -(ZC+HW)-0.2, 0.4, LB+0.02, u => ly(-u)-0.2, holes)) bx(0.09, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.025, fg, 0.01);
  }
  // lean-to rear end (-X)
  {
    const rg = face(LX0, 0, 0, 'nx'); // local x = +z
    windowAt(face(8.6, 2.6, 0, 'pz', rg), 0.9, 1.2);
    const holes = [[7.95, 9.25, 1.75, 3.45]];
    for(const [u,y0,y1] of strips(ZC+HW+0.25, LZ1-0.25, 0.4, LB+0.02, u => ly(u)-0.2, holes)) bx(0.09, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.025, rg, 0.01);
  }

  // ================= FEED ROOM between the barn and the silos =================
  const FX0 = -13.6, FX1 = -2.4, FZ0 = ZC+HW-0.1, FZ1 = 5.6, FTOP = 5.85, FLOW = 5.25;
  bx(FX1-FX0+0.2, LB-GT+0.02, FZ1-FZ0+0.2, C.conc, (FX0+FX1)/2, (LB+GT)/2, (FZ0+FZ1)/2, undefined, 0.02);
  prismX([[FZ0,LB],[FZ1,LB],[FZ1,FLOW],[FZ0,FTOP]], FX0, FX1, C.red);
  for(const xe of [FX0-0.11, FX1+0.11]) for(let z = FZ0+0.5; z < FZ1-0.1; z += 0.6) bx(0.04, LB-GT-0.08, 0.05, C.concDk, xe, (LB+GT)/2, z, undefined, 0.005);
  {
    const g = slope(ZC+HW, FTOP, FZ1, FLOW, (FX0+FX1)/2), L = g.userData.L, LL = FX1-FX0+0.5;
    bx(LL, RT, L+0.4, C.roof, 0, RT/2, 0.2, g, 0.02);
    for(let x = -LL/2+0.2; x <= LL/2-0.19; x += 0.38) bx(0.06, 0.06, L+0.35, C.roofRib, x, RT+0.03, 0.2, g, 0.01);
    for(const xe of [-LL/2+0.04, LL/2-0.04]) bx(0.1, 0.32, L+0.4, C.white, xe, RT/2-0.06, 0.2, g, 0.01);
  }
  for(const [xe, dir] of [[FX1, 'px'], [FX0, 'nx']]){
    const fg = face(xe, 0, 0, dir), sx = dir === 'px' ? -1 : 1; // local x = sx*z
    const uc = sx*4.65;
    if(dir === 'px'){ xDoor(face(uc, LB+1.15, 0.06, 'pz', fg), 1.1, 2.3); bx(1.4,0.12,0.12,C.white,uc,LB+2.4,0.06,fg,0.01); gooseneck(face(uc,0,0,'pz',fg), LB+2.6, 0.4); bx(1.4, 0.1, 0.9, C.concLt, uc, GT+0.05, 0.45, fg, 0.01); }
    else windowAt(face(uc, 2.8, 0, 'pz', fg), 0.8, 1.1);
    const hole = dir === 'px' ? [uc-0.7, uc+0.7, 0, LB+2.55] : [uc-0.62, uc+0.62, 2.05, 3.55];
    const u0 = Math.min(sx*(FZ0+0.25), sx*(FZ1-0.25)), u1 = Math.max(sx*(FZ0+0.25), sx*(FZ1-0.25));
    for(const [u,y0,y1] of strips(u0, u1, 0.4, LB+0.02, u => FTOP - (sx*u - (ZC+HW))*(FTOP-FLOW)/(FZ1-(ZC+HW)) - 0.18, [hole])) bx(0.09, y1-y0, 0.05, C.redDk, u, (y0+y1)/2, 0.025, fg, 0.01);
  }
  // outer (+Z) wall of the feed room: battens + white band in the gap between the silos
  {
    const fd = face(0, 0, FZ1, 'pz');
    for(let u = -9.2; u <= -6.8; u += 0.4) bx(0.09, FLOW-LB-0.1, 0.05, C.redDk, u, (FLOW+LB)/2-0.04, 0.025, fd, 0.01);
    bx(2.8, 0.5, 0.06, C.white, -8.0, 4.4, 0.06, fd, 0.01);
    bx(2.2, 0.32, 0.04, team, -8.0, 4.4, 0.1, fd, 0.01);
  }

  // ================= TWO CONCRETE STAVE SILOS =================
  const SR = 3.4, SZ = 7.75, SH = 26.0, DOME = 0.75;
  for(const [cx, side] of [[-11.5, -1], [-4.6, 1]]){
    const cz = SZ;
    add(cyl(SR+0.25, SR+0.35, 0.5, 32), C.conc, cx, GT+0.25, cz);           // footing ring
    for(let i = 0; i < 14; i++){ const a = i/14*P*2 + 0.2; const ab = bx(0.16, 0.36, 0.14, C.steel, cx+Math.sin(a)*(SR+0.06), GT+0.62, cz+Math.cos(a)*(SR+0.06), undefined, 0.01); ab.rotation.y = a; } // hold-down lugs
    add(cyl(SR, SR, SH-0.4, 32), C.silo, cx, 0.4 + (SH-0.4)/2, cz);        // stave shell
    // steel hoops
    for(let y = 1.1; y < SH-0.3; y += 0.52){
      if(y > 22.9 && y < 25.0) continue;
      const t = add(new THREE.TorusGeometry(SR+0.02, 0.045, 4, 40), C.steel, cx, y, cz); t.rotation.x = P/2;
    }
    // vertical hoop lugs (the bolted joints of the hoops) in two columns
    for(const a of [side*0.9 + P, side*0.9 + P*0.35]){
      for(let y = 1.1; y < SH-0.3; y += 0.52){
        if(y > 22.9 && y < 25.0) continue;
        const lg = add(box(0.12, 0.14, 0.12, 0.01), C.steel, cx + Math.sin(a)*(SR+0.06), y, cz + Math.cos(a)*(SR+0.06)); lg.rotation.y = a;
      }
    }
    // vertical stave joints
    for(let i = 0; i < 28; i++){ const a = i/28*P*2 + 0.06; const sj = bx(0.05, SH-1.2, 0.03, C.siloDk, cx+Math.sin(a)*(SR+0.005), 0.4+(SH-1.2)/2+0.1, cz+Math.cos(a)*(SR+0.005), undefined, 0.005); sj.rotation.y = a; }
    // segmented team band near the top with white trim rings
    for(let i = 0; i < 12; i++){
      const th = i/12*P*2 + 0.05;
      add(new THREE.CylinderGeometry(SR+0.04, SR+0.04, 1.3, 4, 1, true, th, P*2/12 - 0.1), team, cx, 23.95, cz);
    }
    add(new THREE.CylinderGeometry(SR+0.02, SR+0.02, 1.9, 32, 1, true), C.white, cx, 23.95, cz);
    for(const yr of [23.0, 24.9]){ const t = add(new THREE.TorusGeometry(SR+0.05, 0.09, 4, 40), C.white, cx, yr, cz); t.rotation.x = P/2; }
    // eave ring + dome with ribs + vent cap
    add(cyl(SR+0.18, SR+0.12, 0.36, 32), C.galvDk, cx, SH, cz);
    const dm = add(new THREE.SphereGeometry(SR+0.1, 32, 8, 0, P*2, 0, P/2), C.galv, cx, SH+0.15, cz); dm.scale.y = DOME;
    for(let i = 0; i < 24; i++){
      const rb = add(new THREE.TorusGeometry(SR+0.12, 0.05, 4, 10, P/2), C.galvLt, cx, SH+0.15, cz);
      rb.rotation.y = i/24*P*2; rb.scale.y = DOME;
    }
    const ytop = SH + 0.15 + (SR+0.1)*DOME;
    add(cyl(0.6, 0.75, 0.3, 16), C.galvDk, cx, ytop-0.05, cz);
    add(cyl(0.45, 0.45, 0.5, 12), C.galvLt, cx, ytop+0.3, cz);
    add(new THREE.ConeGeometry(0.75, 0.5, 12), C.galvDk, cx, ytop+0.8, cz);
    for(const a of [0, P/2, P, P*1.5]) bx(0.08, 0.35, 0.08, C.dark, cx+Math.sin(a)*0.5, ytop+0.48, cz+Math.cos(a)*0.5, undefined, 0.01);
    // roof hatch on the dome
    { const hz = cz - 2.0, hy = SH + 0.15 + DOME*Math.sqrt((SR+0.1)**2 - 4.0); const h = bx(0.8, 0.3, 0.8, C.galvDk, cx, hy, hz, undefined, 0.02); h.rotation.x = -0.45; }

    // ---- chute on the outer (+Z) side with stacked door panels and straps ----
    const CW = 1.1, cz0 = cz + SR - 0.4, cz1 = cz + SR + 0.35, CT = SH + 1.0;
    bx(CW, CT-GT, cz1-cz0, C.red, cx, (CT+GT)/2, (cz0+cz1)/2, undefined, 0.02);
    for(let y = 0.75; y < CT - 0.5; y += 0.8){
      bx(CW-0.24, 0.64, 0.06, C.redDk, cx, y+0.36, cz1+0.03, undefined, 0.01);
      bx(CW+0.06, 0.1, 0.06, C.white, cx, y, cz1+0.04, undefined, 0.01);
    }
    for(const sx of [-1,1]) bx(0.08, CT-GT-0.2, 0.08, C.white, cx+sx*(CW/2-0.02), (CT+GT)/2, cz1+0.02, undefined, 0.01);
    // chute hood: a little gable roof that runs back into the dome
    {
      const hx0 = cz0 - 0.5, hx1 = cz1 + 0.15, hb = CT - 0.05, hpk = CT + 0.75;
      const hd = group(cx, 0, 0); // build the hood along z with a prism rotated about y
      const s = new THREE.Shape([new THREE.Vector2(-0.75, hb), new THREE.Vector2(0.75, hb), new THREE.Vector2(0, hpk)]);
      const gg = new THREE.ExtrudeGeometry(s, {depth:hx1-hx0, bevelEnabled:false});
      add(gg, C.red, 0, 0, hx0, hd);
      for(const sg of [-1,1]){
        const r = bx(1.0, 0.08, hx1-hx0+0.2, C.roof, sg*0.38, (hb+hpk)/2+0.06, (hx0+hx1)/2, hd, 0.01);
        r.rotation.z = -sg*Math.atan2(hpk-hb, 0.75);
      }
      bx(1.66, 0.12, 0.08, C.white, 0, hb+0.02, hx1+0.02, hd, 0.01);
    }
    // ---- caged ladder beside the chute ----
    const lxp = cx + side*0.92, zl0 = cz + SR - 0.05, zl1 = cz + SR + 0.4, zlm = (zl0+zl1)/2;
    for(const zr of [zl0, zl1]) bx(0.07, CT+0.4-0.5, 0.05, C.galvDk, lxp, (CT+0.4+0.5)/2, zr, undefined, 0.005);
    for(let y = 0.8; y < CT+0.3; y += 0.3) rod([lxp, y, zl0], [lxp, y, zl1], 0.022, C.galvLt, 5);
    for(let y = 1.5; y < CT; y += 2.4) for(const zr of [zl0, zl1]) bx(0.42, 0.07, 0.05, C.galvDk, lxp - side*0.2, y, zr, undefined, 0.005); // standoffs into the chute side
    const cr = 0.38;
    for(let y = 3.0; y <= CT+0.3; y += 1.0){
      const t = add(new THREE.TorusGeometry(cr, 0.025, 4, 12, P), C.galvDk, lxp, y, zlm);
      t.rotation.set(P/2, 0, side > 0 ? -P/2 : P/2);
    }
    for(const [dx, dz] of [[cr, 0], [cr*0.7, cr*0.7], [cr*0.7, -cr*0.7]]) bx(0.04, CT+0.3-3.0, 0.04, C.galvDk, lxp + side*dx, (CT+0.3+3.0)/2, zlm + dz, undefined, 0.005);
    // top landing at the eave with a little rail
    bx(1.0, 0.08, 0.9, C.galvDk, lxp + side*0.3, CT+0.4, zlm, undefined, 0.01);
    for(const dz of [-0.4, 0.4]) bx(0.04, 0.9, 0.04, C.galvLt, lxp + side*0.75, CT+0.85, zlm+dz, undefined, 0.005);
    bx(0.04, 0.04, 0.84, C.galvLt, lxp + side*0.75, CT+1.28, zlm, undefined, 0.005);

    // ---- silage blower pipe up the side, into the dome ----
    const phi = side * 0.9, pr = SR + 0.32, px = cx + Math.sin(phi)*pr, pz = cz + Math.cos(phi)*pr;
    rod([px, 1.15, pz], [px, SH+0.9, pz], 0.14, C.galvLt, 12);
    for(let y = 1.8; y < SH+0.5; y += 2.6){
      add(new THREE.TorusGeometry(0.16, 0.04, 4, 12), C.galvDk, px, y, pz).rotation.x = P/2;
      const br = group(cx, y, cz); br.rotation.y = phi; bx(0.08, 0.1, 0.36, C.galvDk, 0, 0, SR+0.12, br, 0.005);
    }
    const di = SR*0.45, ex = cx + Math.sin(phi)*di, ez = cz + Math.cos(phi)*di;
    const ey = SH + 0.15 + DOME*Math.sqrt((SR+0.1)**2 - di*di) - 0.1;
    rod([px, SH+0.85, pz], [px, SH+1.6, pz], 0.14, C.galvLt, 12);
    add(new THREE.SphereGeometry(0.15, 10, 6), C.galvLt, px, SH+1.6, pz);
    rod([px, SH+1.6, pz], [ex, ey+0.5, ez], 0.14, C.galvLt, 12);
    add(new THREE.SphereGeometry(0.15, 10, 6), C.galvLt, ex, ey+0.5, ez);
    rod([ex, ey+0.5, ez], [ex, ey-0.1, ez], 0.14, C.galvLt, 12);
    // foot: elbow into a blower inlet hopper bolted to the footing
    const fx = cx + Math.sin(phi)*(pr+0.45), fz = cz + Math.cos(phi)*(pr+0.45);
    rod([px, 1.2, pz], [fx, 0.95, fz], 0.14, C.galvLt, 12);
    const hp = group(fx, 0, fz); hp.rotation.y = phi;
    bx(0.7, 0.75, 0.7, C.galvDk, 0, GT+0.375, 0.1, hp, 0.02);
    frustum([[-0.35,-0.25],[0.35,-0.25],[0.35,0.45],[-0.35,0.45]], [[-0.55,-0.45],[0.55,-0.45],[0.55,0.65],[-0.55,0.65]], GT+0.75, GT+1.05, C.galv, hp);
    // nameplate on the shell
    { const ng = group(cx, 2.6, cz); ng.rotation.y = side*0.35; bx(1.2, 0.5, 0.06, C.galvLt, 0, 0, SR+0.02, ng, 0.01); bx(1.0, 0.12, 0.03, team, 0, 0.05, SR+0.06, ng, 0.005); }
  }
}});
