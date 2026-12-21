registerVehicle({ id:'gate', name:'Gate', nation:'United States', role:'Wall gate that lets friendly units through', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  // Tiling: runs along Z from -10 to +10 (ends flush), faces +X, x within -4..4, underside y = 0.

  // ---------- materials ----------
  const conc   = paint(0xa7a291);   // cast concrete
  const concD  = paint(0x8e8a7b);   // plinth / cornice concrete
  const slabM  = paint(0x86837a);   // ground slab
  const seam   = M(0x6c695f);       // concrete panel joints
  const armour = paint(0x77704f);   // bolted armour plates (tan-olive)
  const armD   = paint(0x5f5a40);
  const gateM  = paint(0x535a3c);   // OD steel gate
  const gateD  = paint(0x434830);
  const bagM   = paint(0xa48f66);   // sandbags
  const bagD   = paint(0x927e58);
  const yel    = M(0xe0ad1c, {roughness:0.6});
  const blk    = M(0x1d1d1d);
  const slitM  = M(0x0e0f10);
  const amber  = M(0xffb21e, {emissive:new THREE.Color(0x6a3a00), roughness:0.4});
  const redL   = M(0xe0301c, {emissive:new THREE.Color(0x5a0800), roughness:0.4});
  const grnL   = M(0x37d04a, {emissive:new THREE.Color(0x0a4a10), roughness:0.4});
  const netM = K.camo(['#5d6443', '#7b7452', '#3d402c'], {scale:2, seed:5});
  const dishM = M(0xd9d8cf, {side:THREE.DoubleSide});
  const steel = mats.steel, dark = mats.dark, glass = mats.glass, lamp = mats.lamp, olive = mats.olive;

  const B = (w,h,d,mat,x,y,z,bev=0.04,parent) => add(box(w,h,d,bev), mat, x,y,z, parent);
  const C = (r,h,mat,x,y,z,axis='y',parent,seg=10) => {
    const m = add(cyl(r,r,h,seg), mat, x,y,z, parent);
    if(axis==='x') m.rotation.z = Math.PI/2; else if(axis==='z') m.rotation.x = Math.PI/2;
    return m;
  };
  // face group: local +x = outward normal, y up, local z runs along the face
  function face(nx, nz, x, z){
    const g = group(x, 0, z);
    g.rotation.y = nx > 0 ? 0 : nx < 0 ? Math.PI : nz > 0 ? -Math.PI/2 : Math.PI/2;
    return g;
  }
  // bolt sticking out of a face along local x
  const boltL = (g, x, y, z, r=0.045, mat=steel) => C(r, 0.06, mat, x, y, z, 'x', g, 6);
  // flat polygon (u = along face, v = y) extruded outward along local x
  function decal(g, pts, x0, depth, mat){
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(-p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:false});
    const m = add(geo, mat, x0, 0, 0, g);
    m.rotation.y = Math.PI/2;
    return m;
  }
  // yellow/black diagonal warning stripes on a face, band from u0..u1, v0..v1
  function hazard(g, u0, u1, v0, v1, x0, step=0.5){
    B(0.03, v1-v0, u1-u0, yel, x0+0.015, (v0+v1)/2, (u0+u1)/2, 0.01, g);
    const h = v1 - v0, w = step*0.5;
    for(let u = u0 + 0.06; u + w + h <= u1 - 0.04; u += step)
      decal(g, [[u, v0+0.02],[u+w, v0+0.02],[u+w+h-0.04, v1-0.02],[u+h-0.04, v1-0.02]], x0+0.03, 0.015, blk);
  }

  // ---------- ground slab (underside y = 0) ----------
  const SLAB = 0.25;
  B(8, SLAB, 20, slabM, 0, SLAB/2, 0, 0.05);
  for(const z of [-2.6, 2.6]) B(7.0, 0.02, 0.06, dark, 0.3, SLAB+0.005, z, 0);   // expansion joints

  // ======================= GATEHOUSE TOWERS =======================
  const ZI = 4.8, ZE = 10, ZC = (ZI+ZE)/2, WZ = ZE-ZI;
  const HX = 3.0;                               // tower half-depth (6 m)
  const Y0 = SLAB, YG = 1.7, YT = 8.1, YC = 8.5, YP = 9.4;
  const BAND0 = 6.85, BAND1 = 7.35;

  // reusable face details (all in face-local coordinates)
  function seamV(g, z, y0, y1){ B(0.03, y1-y0, 0.07, seam, 0.012, (y0+y1)/2, z, 0, g); }
  function seamH(g, y, z0, z1){ B(0.03, 0.07, z1-z0, seam, 0.012, y, (z0+z1)/2, 0, g); }
  function armourPlate(g, zc, yc, w, h, t=0.12){
    B(t, h, w, armour, t/2, yc, zc, 0.04, g);
    const nz = Math.max(2, Math.round(w/0.48)), ny = Math.max(2, Math.round(h/0.5));
    for(let i=0;i<=nz;i++){ const z = zc - w/2 + 0.12 + (w-0.24)*i/nz;
      boltL(g, t+0.02, yc + h/2 - 0.12, z); boltL(g, t+0.02, yc - h/2 + 0.12, z); }
    for(let j=1;j<ny;j++){ const y = yc - h/2 + 0.12 + (h-0.24)*j/ny;
      boltL(g, t+0.02, y, zc - w/2 + 0.12); boltL(g, t+0.02, y, zc + w/2 - 0.12); }
  }
  function slit(g, zc, yc, len, x0=0){
    B(0.1, 0.62, len+0.5, armD, x0+0.05, yc, zc, 0.03, g);
    B(0.07, 0.15, len, slitM, x0+0.12, yc, zc, 0.01, g);
    const v = B(0.26, 0.06, len+0.24, armD, x0+0.19, yc+0.16, zc, 0.02, g); v.rotation.z = -0.42;
    B(0.18, 0.05, len+0.1, armD, x0+0.15, yc-0.12, zc, 0.02, g);
    for(const dz of [-1,1]) for(const dy of [-1,1]) boltL(g, x0+0.11, yc+dy*0.22, zc+dz*(len/2+0.17), 0.04);
  }
  function windowBand(g, zc, yc, w, h){
    B(0.14, h+0.22, w+0.22, steel, 0.07, yc, zc, 0.03, g);
    B(0.05, h, w, glass, 0.15, yc, zc, 0.01, g);
    const n = Math.round(w/0.75);
    for(let i=1;i<n;i++) B(0.07, h, 0.07, steel, 0.18, yc, zc - w/2 + w*i/n, 0.01, g);
    for(let i=0;i<=n*2;i++) B(0.04, h, 0.035, dark, 0.22, yc, zc - w/2 + 0.04 + (w-0.08)*i/(n*2), 0.005, g); // grille bars
    B(0.05, 0.05, w, steel, 0.22, yc, zc, 0.01, g);                       // grille rail
    const hood = B(0.55, 0.08, w+0.5, armD, 0.27, yc+h/2+0.2, zc, 0.03, g); hood.rotation.z = -0.3;
    for(const dz of [-1,1]) B(0.42, 0.22, 0.06, armD, 0.21, yc+h/2+0.08, zc+dz*(w/2+0.15), 0.01, g);
    B(0.32, 0.08, w+0.32, concD, 0.16, yc-h/2-0.15, zc, 0.03, g);
  }
  function teamBand(g, z0, z1, segs){
    const w = (z1-z0 - 0.06*(segs-1))/segs;
    for(let i=0;i<segs;i++) B(0.06, BAND1-BAND0, w, team, 0.03, (BAND0+BAND1)/2, z0 + w/2 + i*(w+0.06), 0.015, g);
    B(0.05, 0.05, z1-z0+0.06, steel, 0.025, BAND1+0.04, (z0+z1)/2, 0.01, g);
    B(0.05, 0.05, z1-z0+0.06, steel, 0.025, BAND0-0.04, (z0+z1)/2, 0.01, g);
  }
  function flood(g, z, y, tilt=-0.5){
    B(0.12, 0.3, 0.3, steel, 0.06, y, z, 0.02, g);           // wall plate
    B(0.55, 0.08, 0.08, steel, 0.3, y, z, 0.01, g);          // arm
    const h = group(0.62, y-0.06, z, g); h.rotation.z = tilt;
    B(0.26, 0.24, 0.42, dark, 0, 0, 0, 0.03, h);
    B(0.03, 0.18, 0.34, lamp, 0.135, 0, 0, 0.005, h);
    B(0.2, 0.03, 0.46, dark, 0.05, 0.135, 0, 0.005, h);      // hood
    for(let i=-1;i<=1;i++) B(0.22, 0.04, 0.03, steel, -0.02, 0.0, i*0.13, 0.005, h); // fins
  }
  function conduit(g, z, y0, y1, x=0.08){
    C(0.045, y1-y0, steel, x, (y0+y1)/2, z, 'y', g, 8);
    for(let y = y0+0.4; y < y1-0.2; y += 1.1) B(x+0.06, 0.06, 0.14, steel, (x+0.06)/2, y, z, 0.005, g);
  }
  function signal(g, z, y){
    B(0.08, 1.15, 0.52, dark, 0.04, y, z, 0.02, g);
    B(0.28, 0.9, 0.34, dark, 0.22, y, z, 0.03, g);
    [[redL, 0.22], [grnL, -0.22]].forEach(([m, dy]) => {
      C(0.11, 0.04, m, 0.38, y+dy, z, 'x', g, 12);
      B(0.2, 0.03, 0.27, dark, 0.46, y+dy+0.14, z, 0.005, g);
      for(const dz of [-1,1]) B(0.2, 0.14, 0.02, dark, 0.46, y+dy+0.07, z+dz*0.125, 0.004, g);
    });
  }
  function vent(g, z, y, w=0.9, h=0.7){
    B(0.12, h, w, steel, 0.06, y, z, 0.02, g);
    const n = Math.round(h/0.12);
    for(let i=0;i<n;i++){ const s = B(0.14, 0.03, w-0.1, dark, 0.13, y - h/2 + 0.08 + (h-0.16)*i/(n-1), z, 0.005, g); s.rotation.z = 0.5; }
  }
  function wallLamp(g, z, y){
    B(0.08, 0.2, 0.32, dark, 0.04, y, z, 0.01, g);
    const l = B(0.2, 0.14, 0.26, dark, 0.14, y-0.02, z, 0.02, g);
    B(0.03, 0.08, 0.2, lamp, 0.25, y-0.04, z, 0.005, g);
    B(0.24, 0.025, 0.3, dark, 0.15, y+0.06, z, 0.005, g);
  }

  // sandbag course along a line (cx,cz direction), centred
  function bagRow(x0, z0, x1, z1, y, offset=false, mat=bagM){
    const L = Math.hypot(x1-x0, z1-z0), n = Math.floor(L/0.64), dx = (x1-x0)/L, dz = (z1-z0)/L;
    const ang = Math.atan2(-dz, dx);
    const start = (L - n*0.64)/2 + 0.32 + (offset ? 0.32 : 0);
    const cnt = offset ? n-1 : n;
    for(let i=0;i<cnt;i++){
      const t = start + i*0.64;
      const m = B(0.62, 0.24, 0.36, (i%3===1) ? bagD : mat, x0+dx*t, y+0.12, z0+dz*t, 0.09);
      m.rotation.y = ang;
    }
  }

  function tower(s){
    const zi = ZI*s, ze = ZE*s, zc = ZC*s;
    // --- massing ---
    frustum([[-3.45, 4.6*s], [3.45, 4.6*s], [3.45, ze], [-3.45, ze]],
            [[-HX, zi], [HX, zi], [HX, ze], [-HX, ze]], Y0, YG, concD);
    B(HX*2, YT-YG, WZ, conc, 0, (YG+YT)/2, zc, 0.06);
    const zcIn = 4.5*s;
    B(6.6, YC-YT, Math.abs(ze-zcIn), concD, 0, (YT+YC)/2, (ze+zcIn)/2, 0.06);
    B(6.9, 0.16, Math.abs(ze-zcIn)-0.3, concD, 0, YT-0.02, (ze+zcIn)/2 - s*0.15, 0.03);   // drip moulding
    const PT = 0.38, pw = Math.abs(ze-zcIn), pc = (ze+zcIn)/2;
    B(PT, YP-YC, pw, conc,  3.3-PT/2, (YC+YP)/2, pc, 0.05);
    B(PT, YP-YC, pw, conc, -3.3+PT/2, (YC+YP)/2, pc, 0.05);
    B(6.6-2*PT, YP-YC, PT, conc, 0, (YC+YP)/2, zcIn + s*PT/2, 0.05);
    B(6.6-2*PT, YP-YC, PT, conc, 0, (YC+YP)/2, ze - s*PT/2, 0.05);
    // parapet coping caps
    B(PT+0.06, 0.06, pw, concD,  3.3-PT/2, YP-0.03, pc, 0.01);
    B(PT+0.06, 0.06, pw, concD, -3.3+PT/2, YP-0.03, pc, 0.01);

    // --- FRONT face (+X) ---
    const F = face(1, 0, HX, zc);
    armourPlate(F, -1.2, 2.98, 2.2, 2.25);
    armourPlate(F,  1.2, 2.98, 2.2, 2.25);
    slit(F, -1.2, 3.05, 1.0, 0.12);
    slit(F,  1.2, 3.05, 1.0, 0.12);
    seamH(F, 4.4, -2.55, 2.55);
    seamV(F, -2.0, 4.45, 6.75); seamV(F, 2.0, 4.45, 6.75); seamV(F, 0, 6.1, 6.75);
    windowBand(F, 0, 5.45, 3.2, 0.8);
    teamBand(F, -2.55, 2.55, 4);
    flood(F, s*2.2, 6.4);
    conduit(F, s*2.2, 4.15, 6.3);
    signal(F, -s*2.0, 4.85);
    for(const z of [-1.6, 1.6]){ B(0.42, 0.12, 0.2, concD, 0.51, YC+0.12, z, 0.02, F); }   // scuppers
    B(0.25, 0.25, 0.25, steel, 0.42, 7.85, 0, 0.02, F);                    // CCTV mount
    { const cam = group(0.62, 7.75, 0, F); cam.rotation.z = -0.35;
      B(0.42, 0.16, 0.16, lamp, 0, 0, 0, 0.03, cam); B(0.04, 0.1, 0.1, glass, 0.22, 0, 0, 0.005, cam); B(0.46, 0.03, 0.22, dark, 0.0, 0.1, 0, 0.005, cam); }

    // --- INNER face (toward the opening) ---
    const I = face(0, -s, 0, zi);
    // gate guide channel
    B(0.06, 5.65, 0.86, steel, 0.03, Y0+5.65/2, 0, 0.01, I);
    for(const dz of [-1,1]){
      B(0.45, 5.65, 0.12, steel, 0.25, Y0+5.65/2, dz*0.37, 0.02, I);
      for(let y = 0.7; y < 5.8; y += 0.62){ const b = C(0.04, 0.06, steel, 0.3, y, dz*0.445, 'z', I, 6); }
      B(0.5, 0.25, 0.14, yel, 0.25, 0.55, dz*0.37, 0.01, I);            // painted foot
    }
    for(const zz of [-1.75, 1.75]){ armourPlate(I, zz, 3.1, 1.8, 2.5); slit(I, zz, 3.2, 0.75, 0.12); }
    seamH(I, 4.55, -2.95, -0.6); seamH(I, 4.55, 0.6, 2.95);
    teamBand(I, -2.95, -1.75, 2); teamBand(I, 1.75, 2.95, 2);
    wallLamp(I, -0.95, 5.45); wallLamp(I, 0.95, 5.45);
    // door onto the bridge
    B(0.1, 1.62, 1.2, steel, 0.05, 6.6+0.81, 0, 0.02, I);
    B(0.06, 1.45, 0.95, armD, 0.12, 6.6+0.73, 0, 0.02, I);
    B(0.06, 0.06, 0.18, steel, 0.17, 7.3, 0.32, 0.005, I);
    for(const y of [6.9, 7.7]) B(0.06, 0.14, 0.06, steel, 0.16, y, -0.46, 0.005, I);
    // hazard striping on the inner corners next to the gate
    // cable conduits from the wall lamps down to the guide channel
    for(const dz of [-1,1]) conduit(I, dz*0.72, 1.0, 5.35, 0.06);

    // --- BACK face (-X) ---
    const Bk = face(-1, 0, -HX, zc);
    // door vestibule
    const dz = s*1.15;
    B(0.75, 2.75, 1.8, concD, 0.375, Y0+1.375, dz, 0.05, Bk);
    B(0.09, 2.15, 1.15, steel, 0.79, Y0+1.08, dz, 0.02, Bk);
    B(0.06, 2.0, 0.95, armD, 0.85, Y0+1.05, dz, 0.02, Bk);
    B(0.06, 0.06, 0.2, steel, 0.9, Y0+1.05, dz - 0.3, 0.005, Bk);
    for(const y of [0.6, 1.3, 2.0]) B(0.06, 0.16, 0.07, steel, 0.88, Y0+y, dz + 0.48, 0.005, Bk);
    B(0.06, 0.35, 0.93, steel, 0.89, Y0+0.25, dz, 0.005, Bk);              // kick plate
    B(0.24, 0.1, 0.06, lamp, 0.84, Y0+2.42, dz, 0.01, Bk);                 // door light
    B(0.22, 0.05, 1.6, concD, 0.82, Y0+2.6, dz, 0.01, Bk);                   // canopy lip
    B(0.18, 0.12, 1.5, concD, 0.9, Y0+0.06, dz, 0.02, Bk);                 // step
    // ladder to the roof (outer side)
    const lz = -s*1.25, LX = 0.42;
    for(const o of [-0.25, 0.25]) C(0.035, YP+0.75-2.2, steel, LX, (2.2+YP+0.75)/2, lz+o, 'y', Bk, 6);
    for(let y = 2.45; y < YP+0.5; y += 0.3) C(0.025, 0.5, steel, LX, y, lz, 'z', Bk, 6);
    for(const y of [2.4, 4.0, 5.6, 7.2]) for(const o of [-0.25, 0.25]) B(LX, 0.05, 0.05, steel, LX/2, y, lz+o, 0.005, Bk);
    for(const o of [-0.25, 0.25]) B(LX+0.5, 0.05, 0.05, steel, LX/2 - 0.2, YP+0.72, lz+o, 0.005, Bk); // goosenecks
    for(const y of [4.4, 5.7, 7.0, 8.3, 9.6]){
      for(const o of [-0.27, 0.27]) B(0.5, 0.04, 0.04, steel, LX+0.25, y, lz+o, 0.005, Bk);
      B(0.04, 0.04, 0.58, steel, LX+0.5, y, lz, 0.005, Bk);
    }
    for(const o of [-0.27, 0, 0.27]) B(0.03, 9.6-4.4, 0.03, steel, o===0 ? LX+0.5 : LX+0.25, 7.0, lz+o, 0.005, Bk);
    slit(Bk, s*0.1, 5.3, 0.9); slit(Bk, s*1.6, 5.3, 0.9);
    vent(Bk, s*1.15, 3.8, 1.1, 0.7);
    seamH(Bk, 4.55, -2.55, 2.55); seamV(Bk, 0.55*s, 1.75, 4.5); seamV(Bk, s*0.85, 4.6, 6.75);
    teamBand(Bk, -2.55, 2.55, 4);
    // electrical box + conduit
    B(0.25, 0.8, 0.5, olive, 0.125, 2.6, -s*0.72, 0.03, Bk);
    B(0.04, 0.6, 0.02, dark, 0.26, 2.6, -s*0.72, 0.005, Bk);
    conduit(Bk, -s*0.72, 3.0, 6.3);
    flood(Bk, -s*0.72, 6.4, -0.6);

    // --- steel corner guards on all four vertical corners (striped at the bottom) ---
    for(const fx of [1,-1]) for(const fz of [1,-1]){
      const cx = fx*HX, cz = fz > 0 ? ze : zi;
      if(fz > 0) continue;                       // end face stays flat for the neighbouring wall
      const gF = face(fx, 0, cx, zc), gI = face(0, -s, 0, zi);
      const uF = (fx > 0 ? -s : s)*2.47;          // edge position along the front/back face (inner edge)
      const uI = (s > 0 ? fx : -fx)*2.87;         // edge position along the inner face
      [[gF, uF], [gI, uI]].forEach(([g, u]) => {
        const sg = Math.sign(u), uu = u + sg*0.0;
        for(let k=0;k<5;k++) B(0.05, 0.3, 0.26, k%2 ? blk : yel, 0.025, YG+0.15+k*0.3, uu, 0.005, g);
        B(0.05, 6.75-3.2, 0.26, steel, 0.025, (3.2+6.75)/2, uu, 0.01, g);
        for(let y = 3.5; y < 6.7; y += 0.7) boltL(g, 0.06, y, uu, 0.035);
      });
    }
    // outer corners (towards the end face) get plain steel angles that stop short of the end
    for(const fx of [1,-1]){
      const g = face(fx, 0, fx*HX, zc), u = (fx > 0 ? s : -s)*2.47;
      B(0.05, 6.75-1.8, 0.2, steel, 0.025, (1.8+6.75)/2, u, 0.01, g);
      for(let y = 2.1; y < 6.7; y += 0.7) boltL(g, 0.06, y, u, 0.035);
    }

    // --- tie-rod anchors along the drip moulding ---
    for(let u = -2.9; u <= 2.91; u += 0.48){ C(0.05, 0.06, steel, 3.45, YT-0.02, zc - s*0.3 + u*0.84, 'x', undefined, 6); C(0.05, 0.06, steel, -3.45, YT-0.02, zc - s*0.3 + u*0.84, 'x', undefined, 6); }
    for(let x = -2.9; x <= 2.91; x += 0.48) C(0.05, 0.06, steel, x, YT-0.02, s*4.47, 'z', undefined, 6);
    // --- sign blank on the front ---
    B(0.05, 0.62, 1.25, lamp, 0.025, 4.6, s*0.85, 0.01, F);
    for(const dy of [-0.24, 0.24]) B(0.06, 0.09, 1.15, redL, 0.03, 4.6+dy, s*0.85, 0.005, F);
    B(0.06, 0.08, 0.8, blk, 0.03, 4.6, s*0.85, 0.005, F);
    // --- amber beacons and cameras above the gate channel ---
    for(const dz of [-1,1]){
      B(0.3, 0.12, 0.2, steel, 0.15, 5.62, dz*0.62, 0.01, I);
      C(0.08, 0.16, amber, 0.2, 5.76, dz*0.62, 'y', I, 10);
      C(0.09, 0.03, dark, 0.2, 5.85, dz*0.62, 'y', I, 10);
    }
    { const cam = group(0.35, 4.9, 1.2, I); cam.rotation.z = -0.4;
      B(0.3, 0.2, 0.2, steel, -0.2, 0, 0, 0.02, cam);
      B(0.4, 0.15, 0.15, lamp, 0.1, -0.05, 0, 0.03, cam); B(0.03, 0.09, 0.09, glass, 0.31, -0.05, 0, 0.004, cam); }

    // --- bolted kick plates on the sloped base ---
    const tF = Math.atan2(0.45, YG-Y0), tI = Math.atan2(0.2, YG-Y0), slopeL = Math.hypot(0.45, YG-Y0);
    const kick = (g, t, x0, u, w) => {
      const k = group(x0 + Math.cos(t)*0.04, (Y0+YG)/2 + Math.sin(t)*0.04, u, g); k.rotation.z = t;
      B(0.08, slopeL-0.3, w, armour, 0, 0, 0, 0.03, k);
      for(const dz of [-1, 0, 1]) for(const dy of [-1, 1]) boltL(k, 0.05, dy*(slopeL/2-0.3), dz*(w/2-0.15), 0.04);
    };
    for(const u of [-1.6, 0, 1.6]) kick(F, tF, 0.225, u, 1.45);
    kick(Bk, tF, 0.225, -s*1.6, 1.45);
    for(const u of [-1.7, 1.7]) kick(I, tI, 0.1, u, 1.9);
    // --- parapet embrasures + joints ---
    const PF = face(1, 0, 3.3, zc), PB = face(-1, 0, -3.3, zc), PI = face(0, -s, 0, zcIn);
    const emb = (g, u) => {
      B(0.05, 0.2, 0.75, slitM, 0.02, 9.0, u, 0.005, g);
      B(0.1, 0.05, 0.9, steel, 0.04, 9.13, u, 0.005, g);
      B(0.12, 0.05, 0.9, steel, 0.05, 8.87, u, 0.005, g);
    };
    [-1.6, 0, 1.6].forEach(u => emb(PF, u));
    [-1.8, 0, 1.8].forEach(u => emb(PI, u));
    [s*0.4, s*1.8].forEach(u => emb(PB, u));
    for(const u of [-0.8, 0.8, 2.3, -2.3]) seamV(PF, u, YC+0.05, YP-0.08);
    for(const u of [-0.9, 0.9]) seamV(PI, u, YC+0.05, YP-0.08);
    for(const u of [-2.6, 2.6]) B(0.42, 0.12, 0.2, concD, 0.21, YC+0.12, u, 0.02, PI);   // scuppers
    // --- downpipe from a roof scupper on the back face ---
    { const u = -s*2.1;
      B(0.42, 0.14, 0.2, concD, 0.51, YC+0.15, u, 0.02, Bk);
      C(0.07, 0.5, steel, 0.66, YC-0.05, u, 'y', Bk, 8);
      C(0.07, YC-0.3-YG-0.1, steel, 0.66, (YC-0.3+YG+0.1)/2, u, 'y', Bk, 8);
      for(let y = 2.4; y < YC-0.4; y += 1.4) B(0.66, 0.06, 0.06, steel, 0.33, y, u, 0.005, Bk);
      const sh = C(0.07, 0.35, steel, 0.74, YG+0.02, u, 'y', Bk, 8); sh.rotation.z = -0.6;
    }
    // --- camouflage net over the front firing step ---
    { const x0 = 0.35, x1 = 2.85, za = s*5.0, zb = s*7.9, yE = YP+0.95, yR = YP+1.2;
      for(const x of [x0, x1]) for(const z of [za, zb]) C(0.05, yE - YC, steel, x, (YC+yE)/2, z, 'y', undefined, 6);
      const half = (x1-x0)/2, len = Math.abs(zb-za)+0.5, ang = Math.atan2(yR-yE, half), pl = Math.hypot(half, yR-yE);
      for(const side of [-1,1]){
        const n = B(pl+0.1, 0.04, len, netM, (x0+x1)/2 + side*half/2, (yE+yR)/2, (za+zb)/2, 0.01);
        n.rotation.z = -side*ang;
        for(let i=0;i<5;i++){
          const z = za + (zb-za)*(i+0.5)/5;
          B(0.03, 0.35, 0.36, netM, side>0 ? x1+0.03 : x0-0.03, yE-0.15, z, 0.005);
        }
      }
      C(0.04, len, steel, (x0+x1)/2, yR-0.04, (za+zb)/2, 'z', undefined, 6);
      for(const z of [za, zb]) C(0.04, yR-yE, steel, (x0+x1)/2, (yR+yE)/2 - 0.04, z, 'y', undefined, 6);
      for(const z of [za, zb]) B(x1-x0, 0.04, 0.04, steel, (x0+x1)/2, yE-0.02, z, 0.005);
    }

    // --- ROOF ---
    // sandbags on all four parapets + second course on front and opening side
    const yb = YP;
    bagRow(3.3-PT/2, zcIn + s*0.05, 3.3-PT/2, ze - s*0.05, yb);
    bagRow(-3.3+PT/2, zcIn + s*0.05, -3.3+PT/2, ze - s*0.05, yb);
    bagRow(-3.05, zcIn + s*PT/2, 3.05, zcIn + s*PT/2, yb);
    bagRow(-3.05, ze - s*0.19, 3.05, ze - s*0.19, yb);
    bagRow(3.3-PT/2, zcIn + s*0.05, 3.3-PT/2, ze - s*0.05, yb+0.24, true, bagD);
    bagRow(-2.4, zcIn + s*PT/2, 2.6, zcIn + s*PT/2, yb+0.24, true, bagD);
    bagRow(-3.3+PT/2, zcIn + s*0.05, -3.3+PT/2, ze - s*0.05, yb+0.24, true, bagD);
    bagRow(-3.05, ze - s*0.19, 3.05, ze - s*0.19, yb+0.24, true, bagD);
    bagRow(3.3-PT/2, zcIn + s*1.0, 3.3-PT/2, zcIn + s*3.6, yb+0.48, false, bagM);   // raised firing step
    // searchlight on the front outer corner
    const sx = 2.35, sz = s*8.9;
    B(0.6, 0.12, 0.6, steel, sx, YC+0.06, sz, 0.02);
    C(0.13, 1.25, steel, sx, YC+0.12+0.625, sz);
    C(0.22, 0.1, dark, sx, YC+1.42, sz, 'y', undefined, 12);
    for(const o of [-1,1]) B(0.08, 0.5, 0.08, dark, sx, YC+1.7, sz + o*0.4, 0.01);
    B(0.1, 0.08, 0.88, dark, sx, YC+1.46, sz, 0.01);
    { const sl = group(sx, YC+1.82, sz); sl.rotation.z = -0.25;
      C(0.34, 0.7, dark, 0, 0, 0, 'x', sl, 14);
      C(0.29, 0.03, lamp, 0.36, 0, 0, 'x', sl, 14);
      C(0.36, 0.06, steel, 0.33, 0, 0, 'x', sl, 14);
      C(0.22, 0.12, dark, -0.41, 0, 0, 'x', sl, 10);
      B(0.3, 0.05, 0.05, steel, -0.25, 0.37, 0, 0.005, sl);
      for(const o of [-1,1]) C(0.06, 0.08, steel, 0, 0, o*0.37, 'z', sl, 8);
    }
    // roof hatch, vents
    B(0.95, 0.25, 0.95, concD, -1.2, YC+0.125, zc, 0.03);
    B(0.85, 0.08, 0.85, armD, -1.2, YC+0.29, zc, 0.02);
    B(0.06, 0.06, 0.35, steel, -0.85, YC+0.36, zc, 0.005);
    for(const vz of [zc - s*1.2, zc + s*0.9]){
      C(0.09, 0.55, steel, 0.4, YC+0.275, vz, 'y', undefined, 8);
      C(0.22, 0.12, steel, 0.4, YC+0.6, vz, 'y', undefined, 10);
    }
    // HVAC unit for the guard room
    B(1.2, 0.7, 0.9, M(0xb8b6ad), -1.4, YC+0.35, zc + s*1.6, 0.04);
    C(0.3, 0.05, dark, -1.4, YC+0.72, zc + s*1.6, 'y', undefined, 12);
    for(let i=0;i<4;i++) B(0.02, 0.5, 0.7, dark, -2.0, YC+0.35, zc + s*1.6 + (i-1.5)*0.16, 0.003);
  }
  tower(1); tower(-1);

  // radio mast on the right tower
  { const ax = -2.5, az = 6.0;
    B(0.4, 0.3, 0.4, steel, ax, YC+0.15, az, 0.02);
    C(0.06, 1.2, steel, ax, YC+0.9, az);
    C(0.025, 2.4, dark, ax, YC+1.5+1.2, az, 'y', undefined, 6);
    C(0.06, 0.12, redL, ax, YC+3.95, az, 'y', undefined, 8);
    for(const o of [-1,1]) { const st = B(0.03, 1.3, 0.03, steel, ax, YC+0.75, az+o*0.35, 0.003); st.rotation.x = o*0.5; }
  }

  // satellite terminal on the right tower
  { const dx = -2.55, dz = 7.95;
    B(0.6, 0.14, 0.6, steel, dx, YC+0.07, dz, 0.02);
    C(0.08, 0.9, steel, dx, YC+0.59, dz);
    B(0.2, 0.2, 0.2, dark, dx, YC+1.1, dz, 0.02);
    const d = group(dx+0.12, YC+1.25, dz); d.rotation.z = -1.0;
    const pts = [[0.02,0],[0.25,0.02],[0.45,0.08],[0.62,0.17]].map(p => new THREE.Vector2(p[0], p[1]));
    add(new THREE.LatheGeometry(pts, 18), dishM, 0, 0, 0, d);
    C(0.06, 0.08, dark, 0, -0.02, 0, 'y', d, 8);
    C(0.018, 0.62, steel, 0, 0.3, 0, 'y', d, 5);
    B(0.09, 0.12, 0.09, dark, 0, 0.63, 0, 0.01, d);
  }
  // radio boxes on the left tower's inner parapet
  for(const z of [-8.4, -7.7]){
    B(0.3, 0.5, 0.55, olive, -2.96, YC+0.6, z, 0.03);
    B(0.06, 0.06, 0.4, dark, -2.79, YC+0.78, z, 0.005);
    C(0.012, 0.9, dark, -2.9, YC+1.3, z+0.18, 'y', undefined, 4);
  }

  // flagpole with a plain team-colour banner on the left tower
  { const fx = -2.5, fz = -6.0;
    B(0.45, 0.2, 0.45, steel, fx, YC+0.1, fz, 0.02);
    C(0.05, 4.2, lamp, fx, YC+0.2+2.1, fz, 'y', undefined, 8);
    C(0.08, 0.1, mats.brass, fx, YC+4.35, fz, 'y', undefined, 8);
    const ban = B(0.04, 1.0, 1.7, team, fx, YC+3.65, fz + 0.9, 0.01);
    B(0.05, 1.02, 0.05, steel, fx, YC+3.65, fz + 0.05, 0.003);
  }

  // ======================= SLIDING BLAST GATE =======================
  const GY0 = 0.5, GY1 = 5.3, GZ = 4.95, GT = 0.5, GX = GT/2;
  B(GT, GY1-GY0, GZ*2, gateM, 0, (GY0+GY1)/2, 0, 0.05);
  // rail track in the ground + rollers
  B(0.12, 0.12, 10.4, steel, 0, SLAB+0.06, 0, 0.01);
  for(const x of [-0.3, 0.3]) B(0.12, 0.02, 9.6, dark, x, SLAB+0.01, 0, 0);
  for(let z = -4.4; z <= 4.41; z += 0.8){
    B(0.6, 0.025, 0.12, steel, 0, SLAB+0.012, z, 0);
    for(const x of [-0.24, 0.24]) C(0.03, 0.03, steel, x, SLAB+0.035, z, 'y', undefined, 6);
  }
  for(const z of [-3.9, -1.95, 0, 1.95, 3.9]){
    C(0.16, 0.22, dark, 0, 0.53, z, 'x', undefined, 12);
    for(const x of [-0.17, 0.17]) B(0.08, 0.3, 0.44, gateD, x, 0.55, z, 0.01);
    C(0.05, 0.42, steel, 0, 0.53, z, 'x', undefined, 6);
  }
  // both faces: frame, ribs, beams
  for(const side of [1, -1]){
    const G = face(side, 0, side*GX, 0);
    B(0.16, 0.35, 9.9, gateD, 0.08, GY0+0.175, 0, 0.03, G);           // bottom beam
    B(0.16, 0.25, 9.9, gateD, 0.08, GY1-0.125, 0, 0.03, G);           // top beam
    B(0.16, 0.2, 9.9, gateD, 0.08, 1.6, 0, 0.03, G);                  // lower beam
    B(0.14, 0.2, 9.9, gateD, 0.07, 3.45, 0, 0.03, G);                 // middle beam
    for(const z of [-4.55, 4.55]) B(0.18, GY1-GY0, 0.3, gateD, 0.09, (GY0+GY1)/2, z, 0.03, G); // end stiles
    const ribs = [-3.4, -2.27, -1.13, 0, 1.13, 2.27, 3.4];
    ribs.forEach(z => B(0.2, GY1-0.25-1.7, 0.16, gateD, 0.1, (1.7+GY1-0.25)/2, z, 0.03, G));
    if(side > 0){
      hazard(G, -4.4, 4.4, 0.85, 1.5, 0.0, 0.55);
      // raised panels, team band segments, bolts
      const edges = [-4.4, ...ribs, 4.4];
      for(let i=0;i<edges.length-1;i++){
        const z0 = edges[i] + 0.08 + (i===0 ? 0.07 : 0), z1 = edges[i+1] - 0.08 - (i===edges.length-2 ? 0.07 : 0), zc = (z0+z1)/2, w = z1-z0;
        B(0.04, 1.45, w-0.12, gateM, 0.02, 2.5, zc, 0.02, G);
        B(0.04, 0.4, w, team, 0.02, 4.55, zc, 0.01, G);
        B(0.04, 0.7, w-0.12, gateM, 0.02, 3.95, zc, 0.02, G);
        // diagonal brace in the lower bay
        const br = B(0.06, Math.hypot(w-0.2, 1.4), 0.08, gateD, 0.05, 2.5, zc, 0.01, G);
        br.rotation.x = (i%2 ? 1 : -1) * Math.atan2(w-0.2, 1.4);
      }
      ribs.forEach(z => { for(const y of [1.6, 3.45, GY1-0.125]) for(const o of [-0.05, 0.05]) boltL(G, 0.2, y + o*1.2, z + o, 0.035); });
      for(let z = -4.3; z <= 4.31; z += 0.43) boltL(G, 0.17, GY0+0.25, z, 0.035);
      ribs.forEach(z => { for(let y = 1.95; y < 5.0; y += 0.5) if(Math.abs(y-3.45) > 0.2) boltL(G, 0.21, y, z, 0.03); });
    } else {
      const edges = [-4.4, ...ribs, 4.4];
      for(let i=0;i<edges.length-1;i++){
        const z0 = edges[i] + 0.08 + (i===0 ? 0.07 : 0), z1 = edges[i+1] - 0.08 - (i===edges.length-2 ? 0.07 : 0), zc = (z0+z1)/2, w = z1-z0;
        B(0.04, 1.45, w-0.12, gateM, 0.02, 2.5, zc, 0.02, G);
        B(0.04, 1.25, w-0.12, gateM, 0.02, 4.3, zc, 0.02, G);
        B(0.04, 0.55, w-0.12, gateM, 0.02, 1.15, zc, 0.02, G);
        B(0.04, 0.3, w, team, 0.02, 4.55, zc, 0.01, G);
        const br = B(0.06, Math.hypot(w-0.2, 1.4), 0.08, gateD, 0.05, 2.5, zc, 0.01, G);
        br.rotation.x = (i%2 ? -1 : 1) * Math.atan2(w-0.2, 1.4);
      }
      ribs.forEach(z => { for(const y of [1.6, 3.45, GY1-0.125]) boltL(G, 0.2, y, z, 0.035); });
    }
  }
  for(const z of [-4.0, -1.7, 1.7, 4.0]){
    B(0.12, 0.22, 0.3, gateD, 0, GY1+0.11, z, 0.02);
    C(0.05, 0.36, steel, 0, GY1+0.14, z, 'x', undefined, 8);
  }
  // top guide rollers
  for(const z of [-3.5, -1.2, 1.2, 3.5]) for(const x of [-0.2, 0.2]) C(0.06, 0.25, steel, x, GY1+0.12, z, 'y', undefined, 8);

  // ======================= GANTRY BRIDGE =======================
  const DY0 = 5.9, DY1 = 6.6, DX = 1.7;
  B(DX*2, DY1-DY0, 2*ZI+0.3, concD, 0, (DY0+DY1)/2, 0, 0.05);
  B(DX*2-0.1, 0.04, 2*ZI, steel, 0, DY1+0.02, 0, 0.01);                // deck grating
  for(let z = -4.3; z <= 4.31; z += 0.6) B(DX*2-0.3, 0.02, 0.05, dark, 0, DY1+0.045, z, 0);
  // underside beams + guide beam
  for(let z = -4.2; z <= 4.21; z += 1.4) B(3.2, 0.15, 0.14, steel, 0, DY0-0.075, z, 0.01);
  B(0.08, 0.45, 9.6, steel, 0, DY0-0.225, 0, 0.005);
  B(0.32, 0.06, 9.6, steel, 0, GY1+0.25+0.03, 0, 0.005);
  for(const x of [-1.2, 1.2]) for(const z of [-2.6, 2.6]){
    B(0.32, 0.1, 0.5, dark, x, DY0-0.05, z, 0.01); B(0.26, 0.02, 0.42, lamp, x, DY0-0.105, z, 0);
  }
  // fascia team bands + bolts
  for(const side of [1,-1]){
    const G = face(side, 0, side*DX, 0);
    for(let i=0;i<5;i++) B(0.05, 0.36, 1.66, team, 0.025, 6.25, -3.72 + i*1.86, 0.01, G);
    for(let z = -4.6; z <= 4.61; z += 0.46){ boltL(G, 0.02, 6.5, z, 0.035); boltL(G, 0.02, 6.0, z, 0.035); }
  }
  // railings
  for(const x of [-1.6, 1.6]){
    for(let z = -4.2; z <= 4.21; z += 1.2) C(0.04, 1.05, steel, x, DY1+0.04+0.525, z, 'y', undefined, 6);
    C(0.045, 9.6, steel, x, DY1+1.06, 0, 'z', undefined, 8);
    C(0.03, 9.6, steel, x, DY1+0.58, 0, 'z', undefined, 6);
    B(0.03, 0.15, 9.6, steel, x, DY1+0.115, 0, 0.005);
  }
  for(let i=0;i<7;i++){
    const z0 = -4.2 + i*1.2, zc = z0 + 0.6;
    if(Math.abs(zc) < 1.3) continue;
    B(0.04, 0.62, 1.1, armour, 1.65, DY1+0.55, zc, 0.01);
    for(const dz of [-0.45, 0.45]) for(const y of [DY1+0.33, DY1+0.77]) C(0.03, 0.04, steel, 1.68, y, zc+dz, 'x', undefined, 6);
  }
  for(let z = -4.65; z <= 4.66; z += 0.15) if(Math.abs(((z+4.2)/1.2) - Math.round((z+4.2)/1.2)) > 0.1)
    C(0.015, 0.9, steel, -1.6, DY1+0.62, z, 'y', undefined, 4);
  for(const z of [-3.0, 3.0]){
    C(0.035, 0.6, steel, -1.6, DY1+1.36, z, 'y', undefined, 6);
    B(0.32, 0.05, 0.05, steel, -1.48, DY1+1.66, z, 0.005);
    B(0.16, 0.12, 0.22, dark, -1.3, DY1+1.62, z, 0.01);
    B(0.12, 0.02, 0.18, lamp, -1.3, DY1+1.555, z, 0.002);
  }
  // cable tray under the bridge
  B(0.4, 0.08, 9.6, steel, -1.0, DY0-0.19, 0, 0.005);
  for(const x of [-1.18, -0.82]) B(0.03, 0.12, 9.6, steel, x, DY0-0.16, 0, 0.003);
  for(const x of [-1.08, -1.0, -0.92]) C(0.03, 9.6, dark, x, DY0-0.12, 0, 'z', undefined, 6);
  // armoured MG position at the front centre
  B(0.06, 1.0, 2.2, armour, 1.66, DY1+0.54, 0, 0.02);
  for(const z of [-0.95, -0.3, 0.3, 0.95]) for(const y of [DY1+0.2, DY1+0.9]) C(0.035, 0.05, steel, 1.7, y, z, 'x', undefined, 6);
  bagRow(1.3, -0.9, 1.3, 0.9, DY1+0.04, false);
  bagRow(1.3, -0.9, 1.3, 0.9, DY1+0.28, true, bagD);
  // M2 machine gun on a pedestal
  B(0.4, 0.04, 0.4, steel, 0.75, DY1+0.06, 0, 0.01);
  C(0.06, 1.0, steel, 0.75, DY1+0.58, 0);
  B(0.22, 0.12, 0.2, dark, 0.8, DY1+1.12, 0, 0.01);
  { const mg = group(0.95, DY1+1.25, 0); mg.rotation.z = -0.06;
    B(0.78, 0.2, 0.2, dark, 0, 0, 0, 0.02, mg);                  // receiver
    B(0.5, 0.06, 0.18, dark, 0.05, 0.12, 0, 0.01, mg);           // feed cover
    C(0.06, 0.38, dark, 0.57, 0, 0, 'x', mg, 10);                // barrel jacket
    for(let i=0;i<4;i++) C(0.065, 0.03, steel, 0.43 + i*0.08, 0, 0, 'x', mg, 10);
    C(0.03, 1.1, dark, 1.3, 0, 0, 'x', mg, 8);                   // barrel
    C(0.045, 0.12, dark, 1.88, 0, 0, 'x', mg, 8);                // flash hider
    C(0.03, 0.2, steel, 1.35, 0, 0.0, 'z', mg, 6);               // carry handle pin
    B(0.18, 0.04, 0.03, steel, 1.35, 0.06, 0.1, 0.005, mg);
    for(const o of [-1,1]) B(0.06, 0.18, 0.04, dark, -0.45, -0.02, o*0.07, 0.005, mg); // spade grips
    B(0.03, 0.04, 0.18, dark, -0.42, -0.07, 0, 0.003, mg);
    B(0.1, 0.06, 0.12, dark, -0.34, 0.08, 0, 0.005, mg);          // sight
    B(0.32, 0.22, 0.14, olive, 0.05, -0.05, -0.2, 0.02, mg);     // ammo can
    B(0.2, 0.03, 0.06, steel, 0.05, 0.075, -0.2, 0.004, mg);
    B(0.04, 0.5, 0.62, armour, 0.32, 0.1, 0, 0.01, mg);          // gun shield
    B(0.04, 0.12, 0.14, slitM, 0.34, 0.12, -0.15, 0.003, mg);
  }

  // ======================= WEDGE BARRIER =======================
  const WX0 = 1.45, WX1 = 3.82, WH = SLAB+1.05, WZ2 = 4.3;
  // steel pit frame flush with the slab
  B(WX1-WX0+0.3, 0.03, 0.12, steel, (WX0+WX1)/2, SLAB+0.015, WZ2+0.08, 0);
  B(WX1-WX0+0.3, 0.03, 0.12, steel, (WX0+WX1)/2, SLAB+0.015, -WZ2-0.08, 0);
  B(0.12, 0.03, 2*WZ2+0.28, steel, WX0-0.12, SLAB+0.015, 0, 0);
  B(WX1-WX0+0.2, 0.012, 2*WZ2, dark, (WX0+WX1)/2, SLAB+0.006, 0, 0);
  extrude([[WX0, SLAB],[WX1-0.2, WH],[WX1, WH],[WX1, SLAB]], 2*WZ2, gateD, 0, undefined, 0.04);
  // anti-skid ribs on the slope
  const slope = Math.atan2(WH-SLAB, WX1-0.2-WX0);
  for(let i=1;i<=6;i++){
    const t = i/7.2, x = WX0 + (WX1-0.2-WX0)*t, y = SLAB + (WH-SLAB)*t;
    const r = B(0.08, 0.05, 2*WZ2-0.2, steel, x - Math.sin(slope)*0.02, y + Math.cos(slope)*0.02, 0, 0.005); r.rotation.z = slope;
  }
  // end guards + hydraulic housings
  for(const o of [-1,1]){
    B(1.0, 0.5, 0.18, gateD, WX1-0.55, SLAB+0.25, o*(WZ2+0.08), 0.02);
    C(0.07, 0.8, steel, WX1-0.75, SLAB+0.55, o*(WZ2-0.02), 'y', undefined, 8).rotation.z = -0.6;
  }
  // warning stripes on the attack face
  const WF = face(1, 0, WX1, 0);
  hazard(WF, -WZ2+0.05, WZ2-0.05, SLAB+0.1, WH-0.1, 0.04, 0.6);
  for(let z = -WZ2+0.25; z <= WZ2-0.2; z += 0.6){ boltL(WF, 0.1, WH-0.05, z, 0.035); boltL(WF, 0.1, SLAB+0.05, z, 0.035); }
  // top edge lip + amber beacons
  B(0.24, 0.06, 2*WZ2, steel, WX1-0.12, WH+0.03, 0, 0.01);
  for(const o of [-1,1]){
    B(0.22, 0.12, 0.22, dark, WX1-0.15, WH+0.12, o*(WZ2-0.2), 0.01);
    C(0.08, 0.14, amber, WX1-0.15, WH+0.25, o*(WZ2-0.2), 'y', undefined, 10);
  }

  // bollards protecting the tower corners
  for(const s of [1,-1]) for(const [bx, bz] of [[3.74, 5.0], [3.74, 6.3], [-3.74, 5.0]]){
    C(0.16, 1.0, yel, bx, SLAB+0.5, s*bz, 'y', undefined, 10);
    C(0.165, 0.14, blk, bx, SLAB+0.65, s*bz, 'y', undefined, 10);
    C(0.12, 0.06, yel, bx, SLAB+1.03, s*bz, 'y', undefined, 10);
  }
}});
