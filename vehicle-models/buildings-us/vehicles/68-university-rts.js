registerVehicle({ id:'university-rts', name:'University (standalone)', nation:'United States', role:'Researches technology', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const PI = Math.PI;

  // ---------------- materials ----------------
  const brick  = paint(0x93412d), brickD = paint(0x7b3324), brickL = paint(0xa04a33);
  const stone  = paint(0xe8e2d2), stoneD = paint(0xcbc3b0), stoneG = paint(0xb8b09d);
  const sash   = M(0xf4f2ec);
  const slate  = paint(0x50555c), slateD = paint(0x41454b);
  const pave   = paint(0xc9c2b2), paveD = paint(0xb0a998);
  const glassH = M(0x22404f, {roughness:0.3});
  const glassD = M(0x1c2d38, {roughness:0.3});
  const verd   = paint(0x6f9d89), verdD = paint(0x5d8a76), gold = M(0xc9a646, {roughness:0.4, metalness:0.3});
  const black  = M(0x1f2123, {roughness:0.6}), iron = M(0x2a2d30, {roughness:0.55});
  const alum   = paint(0xaab0b5), copper = paint(0x9c5a3c), louv = M(0x3b3530);
  const lampM  = mats.lamp, brass = mats.brass;

  // ---------------- helpers ----------------
  const B  = (w,h,d,mat,x,y,z,bev=0.03,par) => add(box(w,h,d,bev), mat, x,y,z,par);
  const BY = (w,h,d,mat,x,y0,z,bev=0.03,par) => add(box(w,h,d,bev), mat, x,y0+h/2,z,par);
  const CY = (rt,rb,h,seg,mat,x,y0,z,par) => add(cyl(rt,rb,h,seg), mat, x,y0+h/2,z,par);
  const BX = (x0,x1,y0,y1,z0,z1,mat,bev=0.03) => add(box(x1-x0,y1-y0,z1-z0,bev), mat, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  function extrudeX(pts, x0, x1, mat, bev=0.03){   // profile (z,y) extruded along X
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
    const d = x1-x0, b = Math.min(bev, d*0.2);
    const g = new THREE.ExtrudeGeometry(s, {depth:d-2*b, bevelEnabled:b>0, bevelThickness:b, bevelSize:b, bevelSegments:1});
    g.translate(0,0,b); g.rotateY(PI/2);
    return add(g, mat, x0, 0, 0);
  }
  // group on a wall: local x along the wall, y up, +z out of the wall
  function faceGroup(f, u, y=0){
    if(f.ax === 'x'){ const g = group(f.p, y, u); g.rotation.y = f.s > 0 ? PI/2 : -PI/2; return g; }
    const g = group(u, y, f.p); g.rotation.y = f.s > 0 ? 0 : PI; return g;
  }
  const LB = (g,w,h,d,mat,x,y,out,bev=0.02) => add(box(w,h,d,bev), mat, x, y, out + d/2, g);
  // hipped roof via frustum: rectangle x0..x1, z0..z1 at y0, ridge at y1 (along the longer side)
  function hipRoof(x0,x1,z0,z1,y0,y1,mat){
    const w = x1-x0, d = z1-z0;
    let top;
    if(w >= d){ const zc=(z0+z1)/2, i=d/2; top=[[x0+i,zc],[x1-i,zc],[x1-i,zc],[x0+i,zc]]; }
    else { const xc=(x0+x1)/2, i=w/2; top=[[xc,z0+i],[xc,z0+i],[xc,z1-i],[xc,z1-i]]; }
    return frustum([[x0,z0],[x1,z0],[x1,z1],[x0,z1]], top, y0, y1, mat);
  }

  // ---------------- windows ----------------
  function rectWin(f, u, y0, h, w, lintel=true){
    const g = faceGroup(f, u), yc = y0 + h/2;
    LB(g, w, h, 0.06, glassH, 0, yc, -0.03);
    for(const k of [-1,1]) LB(g, 0.16, h+0.04, 0.14, stone, k*(w/2+0.08), yc, -0.02);
    if(lintel){
      LB(g, w+0.5, 0.26, 0.15, stone, 0, y0+h+0.13, -0.02);
      LB(g, 0.3, 0.34, 0.2, stone, 0, y0+h+0.15, -0.02);
    }
    LB(g, w+0.44, 0.12, 0.22, stone, 0, y0-0.06, -0.02);
    for(const k of [-1,1]){ LB(g, 0.07, h, 0.05, sash, k*(w/2-0.035), yc, 0.0, 0.01); LB(g, w, 0.07, 0.05, sash, 0, yc + k*(h/2-0.035), 0.0, 0.01); }
    LB(g, 0.05, h, 0.04, sash, 0, yc, 0.02, 0.01);
    LB(g, w, 0.08, 0.05, sash, 0, yc, 0.02, 0.01);
    if(h > 1.8) for(const k of [-1,1]) LB(g, w, 0.04, 0.04, sash, 0, yc + k*h/4, 0.02, 0.01);
    return g;
  }
  function archWin(f, u, y0, h, w){
    const g = faceGroup(f, u), r = w/2, ys = y0 + h, yc = y0 + h/2;
    LB(g, w, h, 0.06, glassH, 0, yc, -0.03);
    const fan = add(new THREE.CylinderGeometry(r,r,0.06,16,1,false,-PI/2,PI), glassH, 0, ys, 0.0, g); fan.rotation.x = -PI/2;
    add(new THREE.TorusGeometry(r+0.1, 0.13, 6, 16, PI), stone, 0, ys, 0.04, g);
    LB(g, 0.34, 0.42, 0.22, stone, 0, ys + r + 0.12, -0.02);                 // keystone
    for(const k of [-1,1]){
      LB(g, 0.18, h+0.02, 0.14, stone, k*(r+0.1), yc, -0.02);               // jambs
      LB(g, 0.34, 0.18, 0.2, stone, k*(r+0.1), ys, -0.02);                  // imposts
      LB(g, 0.07, h, 0.05, sash, k*(r-0.035), yc, 0.0, 0.01);
    }
    LB(g, w+0.5, 0.14, 0.24, stone, 0, y0-0.07, -0.02);                     // sill
    LB(g, 0.06, h + r - 0.05, 0.04, sash, 0, y0 + (h+r)/2, 0.02, 0.01);
    for(const t of [0.25, 0.5, 0.75]) LB(g, w, 0.05, 0.04, sash, 0, y0 + h*t, 0.02, 0.01);
    LB(g, w, 0.08, 0.05, sash, 0, ys, 0.02, 0.01);
    for(const a of [-0.85, 0.85]){ const sp = LB(g, 0.045, r, 0.03, sash, 0, 0, 0.03, 0.005); sp.position.set(Math.sin(a)*r/2, ys + Math.cos(a)*r/2, 0.04); sp.rotation.z = -a; }
    return g;
  }
  // stone quoins up a corner (cx,cz corner point; sx,sz outward signs)
  function quoins(cx, cz, sx, sz, y0, y1){
    for(let k=0, y=y0; y + 0.5 < y1; k++, y += 0.62){
      const a = k%2 ? 0.5 : 0.9, b = k%2 ? 0.9 : 0.5;
      B(a, 0.5, b, stone, cx - sx*a/2 + sx*0.07, y+0.25, cz - sz*b/2 + sz*0.07, 0.02);
    }
  }

  // ======================================================================
  // LAYOUT (lot 44 x 34): centre block + two long wings, portico on +X
  // ======================================================================
  const G = 0.3;
  const CX0 = -21, CX1 = 12, CZ = 7, CE = 20;           // centre block
  const WX0 = -19.5, WX1 = 14.5, WZ0 = 7, WZ1 = 16.3, WE = 15.6;   // wings
  const BASE = 1.8;

  // ---- plinth (thin paved slab) ----
  BX(-22, 22, 0, G, -17, 17, pave, 0.03);
  for(const z of [-16.85, 16.85]) BX(-22, 22, G-0.02, G+0.05, z-0.15, z+0.15, paveD, 0.01);
  for(const x of [-21.85, 21.85]) BX(x-0.15, x+0.15, G-0.02, G+0.05, -16.7, 16.7, paveD, 0.01);

  // ---- raised stone base under every block ----
  BX(CX0-0.3, CX1+0.3, G, BASE, -CZ-0.3, CZ+0.3, stoneD, 0.04);
  for(const s of [-1,1]){
    const z0 = s>0 ? WZ0 : -WZ1-0.3, z1 = s>0 ? WZ1+0.3 : -WZ0;
    BX(WX0-0.3, WX1+0.3, G, BASE, z0, z1, stoneD, 0.04);
  }
  // water table + rustication grooves
  BX(CX0-0.38, CX1+0.38, BASE-0.12, BASE+0.06, -CZ-0.38, CZ+0.38, stone, 0.03);
  for(const s of [-1,1]){
    const z0 = s>0 ? WZ0 : -WZ1-0.38, z1 = s>0 ? WZ1+0.38 : -WZ0;
    BX(WX0-0.38, WX1+0.38, BASE-0.12, BASE+0.06, z0, z1, stone, 0.03);
    for(const y of [0.8, 1.25]){
      BX(WX0-0.34, WX1+0.34, y-0.03, y+0.03, s>0 ? WZ1+0.26 : -WZ1-0.34, s>0 ? WZ1+0.34 : -WZ1-0.26, stoneG, 0.005);
      BX(WX1+0.26, WX1+0.34, y-0.03, y+0.03, s>0 ? WZ0 : -WZ1-0.3, s>0 ? WZ1+0.3 : -WZ0, stoneG, 0.005);
      BX(WX0-0.34, WX0-0.26, y-0.03, y+0.03, s>0 ? WZ0 : -WZ1-0.3, s>0 ? WZ1+0.3 : -WZ0, stoneG, 0.005);
    }
  }
  for(const y of [0.8, 1.25]) BX(CX0-0.34, CX0-0.26, y-0.03, y+0.03, -CZ-0.3, CZ+0.3, stoneG, 0.005);

  // ---- brick bodies ----
  BX(CX0, CX1, BASE, CE, -CZ, CZ, brick, 0.04);
  for(const s of [-1,1]){
    const z0 = s>0 ? WZ0-0.1 : -WZ1, z1 = s>0 ? WZ1 : -WZ0+0.1;
    BX(WX0, WX1, BASE, WE, z0, z1, brick, 0.04);
  }

  // faces
  const F = {
    cFront:{ax:'x', s:1, p:CX1}, cBack:{ax:'x', s:-1, p:CX0},
    cL:{ax:'z', s:-1, p:-CZ}, cR:{ax:'z', s:1, p:CZ},
    wFront:{ax:'x', s:1, p:WX1}, wBack:{ax:'x', s:-1, p:WX0},
    wL:{ax:'z', s:-1, p:-WZ1}, wR:{ax:'z', s:1, p:WZ1},
  };

  // ---- belt courses ----
  for(const [y0, y1] of [[5.4, 5.75], [12.55, 12.85]]){
    BX(CX0-0.1, CX0+0.5, y0, y1, -CZ-0.1, CZ+0.1, stone, 0.02);
    BX(CX1-0.5, CX1+0.1, y0, y1, -CZ-0.1, CZ+0.1, stone, 0.02);
    for(const s of [-1,1]){
      const zz0 = s>0 ? WZ0 : -WZ1-0.1, zz1 = s>0 ? WZ1+0.1 : -WZ0;
      BX(WX0-0.1, WX1+0.1, y0, y1, s>0 ? WZ1-0.5 : -WZ1-0.1, s>0 ? WZ1+0.1 : -WZ1+0.5, stone, 0.02);
      BX(WX1-0.5, WX1+0.1, y0, y1, zz0, zz1, stone, 0.02);
      BX(WX0-0.1, WX0+0.5, y0, y1, zz0, zz1, stone, 0.02);
    }
  }
  // centre block belt above the wing roofs
  BX(CX0-0.1, CX1+0.1, 15.75, 16.0, -CZ-0.1, CZ+0.1, stone, 0.02);

  // ---- wing cornices + team frieze ----
  for(const s of [-1,1]){
    const zo = s*WZ1, zi = s*WZ0;
    const zz0 = Math.min(zo, zi), zz1 = Math.max(zo, zi);
    BX(WX0-0.6, WX1+0.6, WE-0.5, WE, s>0 ? WZ1-0.1 : -WZ1-0.6, s>0 ? WZ1+0.6 : -WZ1+0.1, stone, 0.04);
    BX(WX1-0.1, WX1+0.6, WE-0.5, WE, zz0-0.6*(s<0), zz1+0.6*(s>0), stone, 0.04);
    BX(WX0-0.6, WX0+0.1, WE-0.5, WE, zz0-0.6*(s<0), zz1+0.6*(s>0), stone, 0.04);
    BX(WX0-0.25, WX1+0.25, WE-0.75, WE-0.5, s>0 ? WZ1-0.1 : -WZ1-0.25, s>0 ? WZ1+0.25 : -WZ1+0.1, stone, 0.02);
    // dentils
    for(let x = WX0; x <= WX1+0.01; x += 0.5) BY(0.2, 0.16, 0.18, stone, x, WE-0.92, s*(WZ1+0.07), 0.01);
    for(let z = WZ0+0.3; z <= WZ1; z += 0.5){
      BY(0.18, 0.16, 0.2, stone, WX1+0.07, WE-0.92, s*z, 0.01);
      BY(0.18, 0.16, 0.2, stone, WX0-0.07, WE-0.92, s*z, 0.01);
    }
  }

  // ---- centre cornice + frieze ----
  BX(CX0-0.6, CX1+0.6, CE-0.55, CE, -CZ-0.6, CZ+0.6, stone, 0.04);
  BX(CX0-0.25, CX1+0.25, CE-0.8, CE-0.55, -CZ-0.25, CZ+0.25, stone, 0.02);
  for(let x = CX0; x <= CX1+0.01; x += 0.5) for(const s of [-1,1]) BY(0.2, 0.16, 0.18, stone, x, CE-0.97, s*(CZ+0.07), 0.01);
  for(let z = -CZ+0.25; z <= CZ; z += 0.5) BY(0.18, 0.16, 0.2, stone, CX0-0.07, CE-0.97, z, 0.01);

  // ======================================================================
  // WINDOWS
  // ======================================================================
  const W1 = [2.4, 2.5], W3 = [13.1, 1.4];                // wing ground / top
  const WA = [6.5, 4.6];                                    // wing tall arched (rect part)
  const NWB = 11, WSP = (WX1-WX0-3)/(NWB-1); const wingBays = []; for(let k=0;k<NWB;k++) wingBays.push(WX0 + 1.5 + k*WSP);
  const wingEndBays = [9.0, 11.65, 14.3];
  for(const s of [-1,1]){
    const fo = s>0 ? F.wR : F.wL;
    wingBays.forEach(x => {
      rectWin(fo, x, ...W1, 1.3);
      archWin(fo, x, ...WA, 1.5);
      rectWin(fo, x, ...W3, 1.3, false);
    });
    // brick pilasters between bays (outer face)
    for(let k=0;k<=NWB;k++){
      const x = WX0 + 1.5 - WSP/2 + k*WSP;
      const xx = Math.min(Math.max(x, WX0+0.35), WX1-0.35);
      BX(xx-0.3, xx+0.3, 5.75, 12.55, s>0 ? WZ1-0.05 : -WZ1-0.18, s>0 ? WZ1+0.18 : -WZ1+0.05, brickL, 0.03);
      BX(xx-0.38, xx+0.38, 12.0, 12.55, s>0 ? WZ1-0.05 : -WZ1-0.25, s>0 ? WZ1+0.25 : -WZ1+0.05, stone, 0.02);
    }
    for(const z of wingEndBays){
      for(const ff of [F.wFront, F.wBack]){
        rectWin(ff, s*z, ...W1, 1.3);
        archWin(ff, s*z, ...WA, 1.5);
        rectWin(ff, s*z, ...W3, 1.3, false);
      }
    }
    // quoins at the outer corners
    quoins(WX1, s*WZ1, 1, s, BASE+0.05, WE-0.8);
    quoins(WX0, s*WZ1, -1, s, BASE+0.05, WE-0.8);
    // downpipes
    for(const x of [WX0+0.9, WX1-0.9]){
      CY(0.09, 0.09, WE-0.6-G, 8, alum, x, G, s*(WZ1+0.14));
      for(const y of [3, 7, 11, 14.2]) BY(0.24, 0.08, 0.14, alum, x, y, s*(WZ1+0.05), 0.01);
    }
    // gutter
    BX(WX0-0.5, WX1+0.5, WE-0.12, WE+0.08, s>0 ? WZ1+0.45 : -WZ1-0.7, s>0 ? WZ1+0.7 : -WZ1-0.45, alum, 0.02);
  }
  // team frieze segments on the wings (between bays)
  for(const s of [-1,1]){
    wingBays.forEach(x => BX(x-WSP/2+0.32, x+WSP/2-0.32, 14.65, 14.95, s>0 ? WZ1-0.02 : -WZ1-0.06, s>0 ? WZ1+0.06 : -WZ1+0.02, team, 0.01));
    for(const z of wingEndBays){
      BX(WX1-0.02, WX1+0.06, 14.65, 14.95, s*z-1.0, s*z+1.0, team, 0.01);
      BX(WX0-0.06, WX0+0.02, 14.65, 14.95, s*z-1.0, s*z+1.0, team, 0.01);
    }
  }

  // centre block windows
  const C1 = [2.4, 2.5], C2 = [6.5, 2.8], C3 = [9.7, 2.5], C4 = [13.1, 1.6], C5 = [16.5, 1.7];
  const cBays = [-5.2, -2.6, 0, 2.6, 5.2];
  cBays.forEach(z => {
    for(const f of [F.cFront, F.cBack]){
      if(z !== 0) rectWin(f, z, ...C1, 1.3);
      if(z === 0) archWin(f, z, C2[0], C2[1]+0.6, 1.7); else rectWin(f, z, ...C2, 1.3);
      rectWin(f, z, ...C3, 1.3);
      rectWin(f, z, ...C4, 1.3, false);
      rectWin(f, z, ...C5, 1.3, false);
    }
  });
  // clerestory windows on the centre block sides (above the wing roofs)
  const NSB = 11, SSP = (CX1-CX0-3.2)/(NSB-1); const sideBays = []; for(let k=0;k<NSB;k++) sideBays.push(CX0 + 1.6 + k*SSP);
  for(const s of [-1,1]){
    const f = s>0 ? F.cR : F.cL;
    sideBays.forEach(x => rectWin(f, x, ...C5, 1.2, false));
    sideBays.forEach(x => BX(x-1.1, x+1.1, 19.0, 19.3, s>0 ? CZ-0.02 : -CZ-0.06, s>0 ? CZ+0.06 : -CZ+0.02, team, 0.01));
  }
  for(const z of [-5.2, -2.6, 2.6, 5.2]) BX(CX0-0.06, CX0+0.02, 19.0, 19.3, z-1.0, z+1.0, team, 0.01);
  // short inner faces of the wings beside the portico
  for(const s of [-1,1]){
    const f = {ax:'z', s:-s, p:s*WZ0};
    rectWin(f, (CX1+WX1)/2, ...W1, 1.0);
    rectWin(f, (CX1+WX1)/2, 6.5, 4.6, 1.0);
    rectWin(f, (CX1+WX1)/2, ...W3, 1.0, false);
  }
  quoins(CX0, -CZ, -1, -1, BASE+0.05, CE-0.8);
  quoins(CX0, CZ, -1, 1, BASE+0.05, CE-0.8);
  quoins(CX1, -CZ, 1, -1, WE+0.4, CE-0.8);
  quoins(CX1, CZ, 1, 1, WE+0.4, CE-0.8);
  // pilasters on the front wall behind the portico
  for(const z of [-6.4, -3.9, -1.3, 1.3, 3.9, 6.4]){
    BX(CX1-0.05, CX1+0.22, BASE, 15.4, z-0.32, z+0.32, stone, 0.03);
    BX(CX1-0.05, CX1+0.3, 14.9, 15.4, z-0.42, z+0.42, stone, 0.02);
  }

  // ======================================================================
  // ROOFS
  // ======================================================================
  const pitchW = 0.75;
  for(const s of [-1,1]){
    const rz0 = s>0 ? WZ0-0.1 : -WZ1-0.55, rz1 = s>0 ? WZ1+0.55 : -WZ0+0.1;
    const rx0 = WX0-0.55, rx1 = WX1+0.55, hd = (rz1-rz0)/2, ry = WE + hd*pitchW;
    hipRoof(rx0, rx1, rz0, rz1, WE, ry, slate);
    const zc = (rz0+rz1)/2;
    BX(rx0+hd, rx1-hd, ry-0.12, ry+0.12, zc-0.18, zc+0.18, slateD, 0.03);       // ridge cap
    // chimneys through the roof (outer half)
    for(const x of [-14.5, 8.5]){
      const zz = s*13.6;
      BY(1.6, 7.0, 1.1, brick, x, WE+0.5, zz, 0.04);
      BY(1.9, 0.25, 1.4, stone, x, WE+7.5, zz, 0.03);
      BY(1.7, 0.2, 1.2, stone, x, WE+5.6, zz, 0.02);
      for(const dx of [-0.45, 0.45]) CY(0.17, 0.2, 0.55, 8, copper, x+dx, WE+7.75, zz);
    }
    // dormers on the outer slope
    for(const x of [-10.8, -6.5, -0.5, 3.8, 12.2]){
      const zf = s*15.55, zb = s*13.4;                   // front face, back embed
      const za = Math.min(zf, zb), zbb = Math.max(zf, zb);
      BX(x-0.8, x+0.8, 16.0, 17.7, za, zbb, slateD, 0.03);
      add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.95,0), new THREE.Vector2(0.95,0), new THREE.Vector2(0,0.85)]), {depth:2.3, bevelEnabled:false}), slate, x, 17.65, s>0 ? 13.35 : -15.65);
      // pediment face
      const g = faceGroup(s>0 ? F.wR : F.wL, x);
      g.position.z = s*15.55;
      LB(g, 1.75, 0.14, 0.12, stone, 0, 17.72, -0.04);
      LB(g, 1.6, 0.12, 0.12, stone, 0, 16.0, -0.04);
      for(const k of [-1,1]) LB(g, 0.14, 1.7, 0.12, stone, k*0.73, 16.85, -0.04);
      LB(g, 0.95, 1.2, 0.05, glassH, 0, 16.8, -0.02);
      LB(g, 0.05, 1.2, 0.04, sash, 0, 16.8, 0.02, 0.005);
      LB(g, 0.95, 0.06, 0.04, sash, 0, 16.8, 0.02, 0.005);
    }
    // roof vents
    for(const x of [-17.0, -3.0, 12.2]) { const zz = s*9.6; CY(0.22, 0.22, 1.0, 8, slateD, x, WE+2.4, zz); CY(0.32, 0.26, 0.15, 8, slateD, x, WE+3.4, zz); }
  }
  // centre hipped roof
  const pitchC = 0.62;
  const crx0 = CX0-0.6, crx1 = CX1+0.6, crz = CZ+0.6, CR = CE + crz*pitchC;
  hipRoof(crx0, crx1, -crz, crz, CE, CR, slate);
  BX(crx0+crz, crx1-crz, CR-0.14, CR+0.14, -0.2, 0.2, slateD, 0.03);
  for(const z of [-CZ-0.45, CZ+0.45]) BX(crx0+0.1, crx1-0.1, CE-0.1, CE+0.08, z-0.12, z+0.12, alum, 0.02);
  // centre roof dormers (front and back hips) – small oculi
  for(const [x, sx] of [[crx1-1.6, 1], [crx0+1.6, -1]]){
    const yb = CE + 1.0*pitchC;
    BX(Math.min(x, x-sx*2.2), Math.max(x, x-sx*2.2), CE+0.2, CE+2.4, -1.0, 1.0, slateD, 0.03);
    const ring = add(new THREE.TorusGeometry(0.62, 0.12, 6, 16), stone, x+sx*0.02, CE+1.3, 0); ring.rotation.y = PI/2;
    const gl = add(cyl(0.55,0.55,0.06,16), glassH, x-sx*0.02, CE+1.3, 0); gl.rotation.z = PI/2;
    BX(Math.min(x, x-sx*2.4), Math.max(x, x-sx*2.4)+0.0, CE+2.35, CE+2.55, -1.15, 1.15, slate, 0.03);
  }

  // ======================================================================
  // PORTICO
  // ======================================================================
  const PX0 = CX1, PX1 = 18.5, PZ = 6.6, COLX = 17.5;
  BX(PX0, PX1, G, BASE, -PZ, PZ, stoneD, 0.04);
  BX(PX0, PX1+0.08, BASE-0.12, BASE+0.05, -PZ-0.08, PZ+0.08, stone, 0.02);
  // steps
  const NST = 9, RISE = (BASE-G)/NST, TREAD = 0.37;
  for(let k=1;k<=NST;k++) BX(PX1-0.05, PX1+TREAD*k, G, BASE - RISE*k, -PZ+0.6, PZ-0.6, k%2 ? stone : stoneD, 0.015);
  // cheek walls + lanterns
  for(const s of [-1,1]){
    const z = s*(PZ-0.25);
    extrude([[PX1-0.2, G],[PX1+3.4, G],[PX1+3.4, 0.9],[PX1-0.2, BASE+0.5]], 0.9, stoneD, z, undefined, 0.03);
    BY(1.0, 0.25, 1.05, stone, PX1+2.95, 0.9, z, 0.02);
    CY(0.14, 0.18, 0.3, 8, iron, PX1+2.95, 1.15, z);
    CY(0.06, 0.06, 1.2, 6, iron, PX1+2.95, 1.45, z);
    CY(0.24, 0.18, 0.62, 6, lampM, PX1+2.95, 2.65, z);
    CY(0.05, 0.3, 0.25, 6, iron, PX1+2.95, 3.27, z);
    add(new THREE.SphereGeometry(0.08, 6, 4), iron, PX1+2.95, 3.55, z);
  }
  // handrails down the middle of the steps
  for(const z of [-1.4, 1.4]){
    CY(0.04, 0.04, 1.0, 6, iron, PX1+0.1, BASE-RISE, z);
    CY(0.04, 0.04, 1.0, 6, iron, PX1+3.4, G, z);
    const L = Math.hypot(3.3, BASE-RISE-G), r = add(cyl(0.045,0.045,L+0.1,6), iron, PX1+1.75, (BASE-RISE+G)/2+0.98, z);
    r.rotation.z = PI/2 - Math.atan2(BASE-RISE-G, 3.3);
  }
  // giant-order columns
  const COLZ = [-5.5, -3.3, -1.1, 1.1, 3.3, 5.5], CT = 15.0;
  for(const z of COLZ){
    BY(1.5, 0.45, 1.5, stone, COLX, BASE, z, 0.04);
    const bt = add(new THREE.TorusGeometry(0.6, 0.12, 6, 16), stone, COLX, BASE+0.55, z); bt.rotation.x = PI/2;
    CY(0.52, 0.64, CT-BASE-0.5, 18, sash, COLX, BASE+0.5, z);
    for(let k=0;k<6;k++){ const a = k/6*PI*2; CY(0.05, 0.05, CT-BASE-1.6, 4, stoneD, COLX+Math.cos(a)*0.56, BASE+1.0, z+Math.sin(a)*0.56); }  // flute lines
    const nk = add(new THREE.TorusGeometry(0.5, 0.08, 6, 16), stone, COLX, CT-0.1, z); nk.rotation.x = PI/2;
    CY(0.78, 0.52, 0.4, 18, stone, COLX, CT-0.05, z);
    BY(1.5, 0.3, 1.5, stone, COLX, CT+0.35, z, 0.03);
    for(const dz of [-0.62, 0.62]){ const v = add(cyl(0.2,0.2,1.3,10), stone, COLX, CT+0.2, z+dz); v.rotation.z = PI/2; }
  }
  // entablature
  const E0 = CT+0.65;
  BX(PX0-0.1, 18.35, E0, E0+0.7, -PZ, PZ, stone, 0.03);           // architrave + ceiling
  BX(PX0-0.1, 18.25, E0+0.7, E0+1.6, -PZ+0.1, PZ-0.1, stone, 0.03); // frieze
  BX(PX0-0.1, 18.65, E0+1.6, E0+2.1, -PZ-0.4, PZ+0.4, stone, 0.03); // cornice
  for(let k=0;k<5;k++){ const z = -PZ+0.4 + (k+0.5)*(2*PZ-0.8)/5; BX(18.23, 18.3, E0+0.85, E0+1.45, z-1.05, z+1.05, team, 0.01); }
  for(const s of [-1,1]) BX(PX0+0.5, 18.0, E0+0.85, E0+1.45, s*(PZ-0.1)-0.04, s*(PZ-0.1)+0.04, team, 0.01);
  for(let z = -PZ; z <= PZ+0.01; z += 0.5) BY(0.18, 0.16, 0.2, stone, 18.4, E0+1.42, z, 0.01);
  // pediment
  const P0 = E0+2.1, PT = P0 + (PZ+0.4)*0.6;
  extrudeX([[-PZ-0.5, P0],[PZ+0.5, P0],[0, PT+0.1]], 6.5, 18.1, slate, 0.03);
  extrudeX([[-PZ-0.2, P0],[PZ+0.2, P0],[0, PT-0.05]], 17.9, 18.35, stone, 0.02);
  {
    const L = Math.hypot(PZ+0.4, PT-P0)+0.4, a = Math.atan2(PT-P0, PZ+0.4);
    const r1 = B(0.75, 0.35, L, stone, 18.45, (P0+PT)/2+0.15, -(PZ+0.4)/2, 0.03); r1.rotation.x = -a;
    const r2 = B(0.75, 0.35, L, stone, 18.45, (P0+PT)/2+0.15, (PZ+0.4)/2, 0.03); r2.rotation.x = a;
    const ocu = add(new THREE.TorusGeometry(0.85, 0.13, 6, 18), stone, 18.42, P0+1.5, 0); ocu.rotation.y = PI/2;
    const ocg = add(cyl(0.78,0.78,0.06,18), team, 18.38, P0+1.5, 0); ocg.rotation.z = PI/2;
    // acroteria
    BY(0.7, 0.6, 0.7, stone, 18.5, PT-0.2, 0, 0.03);
    for(const s of [-1,1]) BY(0.7, 0.5, 0.7, stone, 18.5, P0-0.05, s*(PZ+0.1), 0.03);
  }
  // main door
  {
    const g = faceGroup(F.cFront, 0);
    LB(g, 2.6, 3.2, 0.06, glassD, 0, BASE+1.6, -0.03);
    for(const k of [-1,1]){
      LB(g, 1.22, 3.1, 0.06, team, k*0.63, BASE+1.55, 0.0);
      LB(g, 0.85, 1.1, 0.03, team, k*0.63, BASE+1.0, 0.05, 0.01);
      LB(g, 0.85, 1.3, 0.03, team, k*0.63, BASE+2.35, 0.05, 0.01);
      LB(g, 0.07, 0.3, 0.07, brass, k*0.14, BASE+1.6, 0.06, 0.01);
      LB(g, 0.45, 4.6, 0.26, stone, k*1.55, BASE+2.3, 0.2);
    }
    const fan = add(new THREE.CylinderGeometry(1.3,1.3,0.06,16,1,false,-PI/2,PI), glassH, 0, BASE+3.2, 0.0, g); fan.rotation.x = -PI/2;
    add(new THREE.TorusGeometry(1.4, 0.16, 6, 16, PI), stone, 0, BASE+3.2, 0.06, g);
    for(const a of [-0.7, 0, 0.7]){ const sp = LB(g, 0.05, 1.25, 0.03, sash, 0, 0, 0.03, 0.005); sp.position.set(Math.sin(a)*0.62, BASE+3.2 + Math.cos(a)*0.62, 0.03); sp.rotation.z = -a; }
    LB(g, 2.8, 0.16, 0.16, stone, 0, BASE+3.2, -0.02);
    LB(g, 3.7, 0.4, 0.5, stone, 0, BASE+4.85, 0.2);   // door cornice
  }
  // hanging lantern under the portico ceiling
  CY(0.04, 0.04, 3.0, 6, iron, 15.0, E0-3.0, 0);
  CY(0.3, 0.24, 0.8, 6, lampM, 15.0, E0-3.8, 0);
  CY(0.06, 0.36, 0.25, 6, iron, 15.0, E0-3.05, 0);

  // ---- rear entrance (centre back) ----
  {
    const g = faceGroup(F.cBack, 0);
    LB(g, 2.2, 2.9, 0.06, glassD, 0, BASE+1.45, -0.03);
    for(const k of [-1,1]){ LB(g, 1.02, 2.8, 0.06, team, k*0.53, BASE+1.4, 0.0); LB(g, 0.4, 3.5, 0.24, stone, k*1.35, BASE+1.75, -0.02); }
    LB(g, 3.3, 0.45, 0.4, stone, 0, BASE+3.7, -0.02);
    // stoop with side steps
    BX(CX0-0.95, CX0, G, BASE, -1.7, 1.7, stoneD, 0.03);
    for(const s of [-1,1]) for(let k=1;k<=5;k++){
      const zi = s*1.7, zo = s*(1.7+0.36*k);
      BX(CX0-0.95, CX0, G, BASE-0.3*k, Math.min(zi,zo), Math.max(zi,zo), stone, 0.015);
    }
    for(const s of [-1,1]){
      CY(0.035, 0.035, 1.0, 6, iron, CX0-0.85, BASE, s*1.6);
    }
    BX(CX0-0.89, CX0-0.81, BASE+0.95, BASE+1.03, -1.65, 1.65, iron, 0.01);
  }

  // ======================================================================
  // CLOCK TOWER on the centre block
  // ======================================================================
  const TX = -5, TW = 7.0, T0 = CE - 1.0, T1 = 31.0;
  BX(TX-TW/2, TX+TW/2, T0, T1-0.3, -TW/2, TW/2, brick, 0.05);
  for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]) quoins(TX + sx*TW/2, sz*TW/2, sx, sz, CR-0.6, T1-0.9);
  BX(TX-TW/2-0.12, TX+TW/2+0.12, CR-0.2, CR+0.25, -TW/2-0.12, TW/2+0.12, stone, 0.02);   // base band
  // team band all round the tower
  BX(TX-TW/2-0.08, TX+TW/2+0.08, T1-1.15, T1-0.6, -TW/2-0.08, TW/2+0.08, team, 0.02);
  BX(TX-TW/2-0.45, TX+TW/2+0.45, T1-0.6, T1, -TW/2-0.45, TW/2+0.45, stone, 0.04);
  const tFaces = [{ax:'x',s:1,p:TX+TW/2},{ax:'x',s:-1,p:TX-TW/2},{ax:'z',s:1,p:TW/2},{ax:'z',s:-1,p:-TW/2}];
  for(const f of tFaces){
    const u = f.ax === 'x' ? 0 : TX, g = faceGroup(f, u);
    // tall arched louvred opening
    const y0 = 25.2, h = 3.4, w = 1.9, r = w/2;
    LB(g, w, h, 0.06, glassD, 0, y0+h/2, -0.03);
    const ag = add(new THREE.CylinderGeometry(r,r,0.06,14,1,false,-PI/2,PI), glassD, 0, y0+h, 0.0, g); ag.rotation.x = -PI/2;
    add(new THREE.TorusGeometry(r+0.12, 0.14, 6, 14, PI), stone, 0, y0+h, 0.05, g);
    LB(g, 0.36, 0.45, 0.24, stone, 0, y0+h+r+0.15, -0.02);
    for(const k of [-1,1]) LB(g, 0.2, h, 0.16, stone, k*(r+0.12), y0+h/2, -0.02);
    LB(g, w+0.6, 0.16, 0.26, stone, 0, y0-0.08, -0.02);
    for(let k=0;k<9;k++){ const s = LB(g, w-0.06, 0.07, 0.16, louv, 0, y0+0.25+k*0.37, 0.0, 0.005); s.rotation.x = 0.55; }
    // small round window below
    const rr = add(new THREE.TorusGeometry(0.5, 0.11, 6, 14), stone, 0, 23.4, 0.05, g);
    const rg = add(cyl(0.44,0.44,0.05,14), glassH, 0, 23.4, 0.0, g); rg.rotation.x = PI/2;
    // recessed panel lines
    for(const k of [-1,1]) LB(g, 0.3, 7.0, 0.1, brickD, k*2.4, 25.6, -0.02);
  }
  // clock stage
  const CS = 6.2, CS0 = T1, CS1 = 35.8;
  BX(TX-CS/2, TX+CS/2, CS0, CS1, -CS/2, CS/2, stone, 0.05);
  for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]) BY(0.7, CS1-CS0, 0.7, stoneD, TX+sx*(CS/2-0.2), CS0, sz*(CS/2-0.2), 0.03);
  for(const th of [PI/2, -PI/2, 0, PI]){
    const g = group(TX + Math.sin(th)*CS/2, 33.4, Math.cos(th)*CS/2); g.rotation.y = th;
    const d = add(cyl(1.9,1.9,0.1,28), sash, 0, 0, 0.04, g); d.rotation.x = PI/2;
    add(new THREE.TorusGeometry(1.9, 0.13, 6, 28), black, 0, 0, 0.08, g);
    add(new THREE.TorusGeometry(2.15, 0.12, 6, 28), stoneD, 0, 0, 0.04, g);
    for(let hh=0; hh<12; hh++){
      const a = hh/12*PI*2, t = add(box(0.11, hh%3 ? 0.26 : 0.42, 0.04, 0.005), black, Math.sin(a)*1.55, Math.cos(a)*1.55, 0.11, g);
      t.rotation.z = -a;
    }
    const hhd = add(box(0.15, 0.9, 0.04, 0.005), black, 0, 0, 0.14, g); hhd.rotation.z = -1.0; hhd.position.set(Math.sin(1.0)*0.42, Math.cos(1.0)*0.42, 0.14);
    const mh = add(box(0.1, 1.4, 0.04, 0.005), black, 0, 0, 0.16, g); mh.rotation.z = 0.35; mh.position.set(-Math.sin(0.35)*0.65, Math.cos(0.35)*0.65, 0.16);
    const hub = add(cyl(0.13,0.13,0.08,8), gold, 0, 0, 0.18, g); hub.rotation.x = PI/2;
  }
  // cornice + balustrade
  BX(TX-CS/2-0.5, TX+CS/2+0.5, CS1, CS1+0.5, -CS/2-0.5, CS/2+0.5, stone, 0.04);
  const BA = CS1+0.5, BH = 1.1, bw = CS/2+0.3;
  for(const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    BY(0.5, BH, 0.5, stone, TX+sx*bw, BA, sz*bw, 0.02);
    const u = add(new THREE.SphereGeometry(0.28, 8, 6), stone, TX+sx*bw, BA+BH+0.25, sz*bw);
    CY(0.12, 0.2, 0.15, 8, stone, TX+sx*bw, BA+BH, sz*bw);
  }
  for(const s of [-1,1]){
    BX(TX-bw, TX+bw, BA+BH-0.16, BA+BH, s*bw-0.2, s*bw+0.2, stone, 0.02);
    BX(TX+s*bw-0.2, TX+s*bw+0.2, BA+BH-0.16, BA+BH, -bw, bw, stone, 0.02);
    for(let k=1;k<=10;k++){
      const t = -bw + k*(2*bw)/11;
      CY(0.08, 0.11, BH-0.16, 6, stone, TX+t, BA, s*bw);
      CY(0.08, 0.11, BH-0.16, 6, stone, TX+s*bw, BA, t);
    }
  }
  // belfry (octagonal, open columns) + bell
  const BF0 = BA, BR = 2.5;
  CY(BR+0.25, BR+0.35, 0.45, 8, stone, TX, BF0, 0);
  for(let k=0;k<8;k++){
    const a = (k+0.5)/8*PI*2;
    CY(0.2, 0.24, 3.4, 10, sash, TX+Math.sin(a)*BR, BF0+0.45, Math.cos(a)*BR);
    BY(0.5, 0.2, 0.5, stone, TX+Math.sin(a)*BR, BF0+0.45, Math.cos(a)*BR, 0.02);
    BY(0.55, 0.22, 0.55, stone, TX+Math.sin(a)*BR, BF0+3.65, Math.cos(a)*BR, 0.02);
  }
  CY(0.6, 0.7, 0.25, 8, stoneD, TX, BF0+0.45, 0);
  CY(0.07, 0.07, 2.6, 6, iron, TX, BF0+0.7, 0);
  add(new THREE.LatheGeometry([[0,0],[0.9,0],[0.82,0.15],[0.55,0.6],[0.45,0.95],[0.25,1.08],[0,1.1]].map(p => new THREE.Vector2(p[0],p[1])), 14), brass, TX, BF0+1.75, 0);
  CY(BR+0.4, BR+0.3, 0.55, 8, stone, TX, BF0+3.85, 0);
  for(let k=0;k<8;k++){ const a = k/8*PI*2; BY(0.3, 0.3, 0.3, team, TX+Math.sin(a)*(BR+0.35), BF0+3.98, Math.cos(a)*(BR+0.35), 0.01); }
  // dome
  const D0 = BF0+4.4;
  CY(BR+0.1, BR+0.2, 0.3, 16, stone, TX, D0, 0);
  { const d = add(new THREE.SphereGeometry(BR+0.05, 18, 9, 0, PI*2, 0, PI/2), verd, TX, D0+0.3, 0); d.scale.y = 1.05; }
  for(let k=0;k<8;k++){ const a = k/8*PI*2; const rib = add(new THREE.TorusGeometry(BR+0.1, 0.07, 4, 12, PI/2), verdD, TX, D0+0.3, 0); rib.scale.y = 1.05; rib.rotation.y = a; rib.rotation.order = 'YXZ'; }
  // lantern
  const L0 = D0 + 0.3 + (BR+0.05)*1.05 - 0.15;
  CY(0.75, 0.8, 0.2, 8, stone, TX, L0, 0);
  for(let k=0;k<6;k++){ const a = k/6*PI*2; CY(0.07, 0.07, 1.0, 6, sash, TX+Math.sin(a)*0.6, L0+0.2, Math.cos(a)*0.6); }
  CY(0.35, 0.35, 1.0, 8, glassD, TX, L0+0.2, 0);
  CY(0.8, 0.75, 0.2, 8, stone, TX, L0+1.2, 0);
  CY(0.1, 0.7, 0.9, 8, verd, TX, L0+1.4, 0);
  add(new THREE.SphereGeometry(0.22, 8, 6), gold, TX, L0+2.4, 0);
  CY(0.0, 0.07, 1.4, 6, gold, TX, L0+2.55, 0);
  // weathervane arms
  B(1.2, 0.05, 0.05, gold, TX, L0+3.05, 0, 0.005);
  B(0.05, 0.05, 1.2, gold, TX, L0+3.05, 0, 0.005);
}});
