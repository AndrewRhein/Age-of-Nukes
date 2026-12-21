registerVehicle({ id:'bunker', name:'Machine gun bunker', nation:'United States', role:'Fortified anti-infantry position', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;

  // ---------- seeded random ----------
  let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const jit = a => (rnd() - 0.5) * 2 * a;

  // ---------- materials ----------
  const conc   = paint(0x6f6d66), concSlab = paint(0x7a786f), concDark = paint(0x5f5d57);
  const seamM  = M(0x87837a), holeM = M(0x34332f);
  const earth  = paint(0x6f6248), earthDk = paint(0x5c513d), wood = paint(0x6b5236);
  const bagM   = [paint(0x8e7f5b), paint(0x857754), paint(0x7b7450), paint(0x938563)];
  const hescoM = paint(0xb3a27c), hescoFill = paint(0x6c5a40), wireM = M(0x56564f), coilM = M(0x47473f);
  const odSteel = paint(0x4b5233), gunM = M(0x242424, {roughness:0.6}), gunM2 = M(0x303030, {roughness:0.6});
  const netM = K.camo(['#6a6744', '#4b4f31', '#887a55'], {scale:2.2, seed:5});
  netM.side = THREE.DoubleSide;
  const garnM = [paint(0x5c5f3a), paint(0x7d7150), paint(0x454a2e)];
  const team = mats.team;

  // ---------- plan geometry ----------
  const yb = 0.5;            // pad top
  const hW = 4.6;            // wall height
  const dIn = 1.5;           // wall inset at top (sloped walls)
  const slabT = 1.2;         // roof slab thickness
  const RT = yb + hW + slabT; // roof top (outer ledge)
  const tierH = 1.7;         // raised second roof tier (sloped sides + cap)
  const RT2 = RT + tierH;    // top of the concrete mass (~8 m)
  const tanA = dIn / hW, A = Math.atan(tanA), cA = Math.cos(A), sA = Math.sin(A);
  const base = [[8.5,-3.6],[8.5,3.6],[3.6,8.8],[-4.7,8.8],[-7.5,6.0],[-7.5,-6.0],[-4.7,-8.8],[3.6,-8.8]];

  function offsetPoly(P, dd){
    const n = P.length; let ar = 0;
    for(let i=0;i<n;i++){ const j=(i+1)%n; ar += P[i][0]*P[j][1] - P[j][0]*P[i][1]; }
    const s = ar > 0 ? 1 : -1;
    const L = P.map((p,i) => { const q = P[(i+1)%n], dx = q[0]-p[0], dz = q[1]-p[1], l = Math.hypot(dx,dz);
      const nx = s*dz/l, nz = -s*dx/l; return {px:p[0]+nx*dd, pz:p[1]+nz*dd, dx, dz}; });
    return P.map((_,i) => { const a = L[(i-1+n)%n], b = L[i];
      const den = a.dx*b.dz - a.dz*b.dx; const t = ((b.px-a.px)*b.dz - (b.pz-a.pz)*b.dx)/den;
      return [a.px + a.dx*t, a.pz + a.dz*t]; });
  }
  // faces of the sloped wall
  const faces = (() => { const n = base.length; let ar = 0;
    for(let i=0;i<n;i++){ const j=(i+1)%n; ar += base[i][0]*base[j][1] - base[j][0]*base[i][1]; }
    const s = ar > 0 ? 1 : -1;
    return base.map((p,i) => { const q = base[(i+1)%n], dx = q[0]-p[0], dz = q[1]-p[1], l = Math.hypot(dx,dz);
      const nx = s*dz/l, nz = -s*dx/l;
      const X = new THREE.Vector3(nx*cA, sA, nz*cA), Y = new THREE.Vector3(-nx*sA, cA, -nz*sA), Z = new THREE.Vector3().crossVectors(X, Y);
      return {i, mx:(p[0]+q[0])/2, mz:(p[1]+q[1])/2, nx, nz, tx:-nz, tz:nx, len:l, X, Y, Z}; });
  })();
  // world point on face f: s along face, h height above pad, out = horizontal outward offset from wall surface
  const facePt = (f, s, h, out=0) => [f.mx + f.tx*s + f.nx*(out - h*tanA), yb + h, f.mz + f.tz*s + f.nz*(out - h*tanA)];
  const faceRY = f => Math.atan2(-f.tz, f.tx); // rotation.y that lays a box's X along the face
  const faceLen = (f, h) => f.len - 2*0.4142*h*tanA;
  // tilted frame lying in the wall: local x = outward normal, y = up the slope, z = along the face
  function faceGroup(f){
    const g = group(f.mx, yb, f.mz);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.X, f.Y, f.Z));
    return g;
  }
  const fG = faces.map(faceGroup);
  const ly = h => h / cA; // height above pad -> local y in a face frame

  // ---------- STAGE 1: mass ----------
  // thin earth pad with the entrance trench cut into the rear
  const padPts = [[-9.94,-9.94],[9.94,-9.94],[9.94,9.94],[-9.94,9.94],[-9.94,0.95],[-8.4,0.95],[-8.4,-0.95],[-9.94,-0.95]];
  plate(padPts, 0, yb, earth, undefined, 0.06).name = 'pad';
  // concrete footing ring
  plate(offsetPoly(base, 0.35), yb - 0.02, yb + 0.35, concDark, undefined, 0.06).name = 'footing';
  // sloped wall mass
  frustum(base, offsetPoly(base, -dIn), yb, yb + hW, conc).name = 'walls';
  // heavy overhanging roof slab
  const slabOut = offsetPoly(base, -0.25);
  plate(slabOut, yb + hW - 0.02, RT, concSlab, undefined, 0.1).name = 'roof slab';
  const tierPts = offsetPoly(base, -1.3), tierTop = offsetPoly(base, -1.62), capPts = offsetPoly(base, -1.5);
  frustum(tierPts, tierTop, RT - 0.02, RT2 - 0.3, conc).name = 'roof tier';
  plate(capPts, RT2 - 0.32, RT2, concSlab, undefined, 0.06).name = 'roof tier cap';
  // rear entrance portal
  const portH = 4.4, capTop = portH + 0.375;
  add(box(2.6, portH, 4.4, 0.06), conc, -7.1, portH/2, 0).name = 'portal';
  add(box(2.9, 0.45, 4.9, 0.06), concSlab, -7.25, portH + 0.15, 0).name = 'portal cap';
  // trench floor
  add(box(1.6, 0.06, 1.9, 0.01), earthDk, -9.2, 0.03, 0).name = 'trench floor';

  // ---------- STAGE 2: main features ----------
  const Yax = new THREE.Vector3(0,1,0);
  const bag = (x, y, z, ry, l=0.7, h=0.25, w=0.42, parent) => {
    const m = add(box(l*(1+jit(0.05)), h*(1+jit(0.06)), w*(1+jit(0.05)), 0.08), bagM[Math.floor(rnd()*bagM.length)], x, y, z, parent);
    m.rotation.y = ry + jit(0.05); m.name = 'sandbag'; return m;
  };
  // sandbag row between two world points (x,z) at height y
  function bagRow(ax, az, bx, bz, y, offset=0, l=0.7, h=0.25, w=0.42){
    const dx = bx-ax, dz = bz-az, L = Math.hypot(dx,dz), n = Math.max(1, Math.round(L / l));
    const step = L / n, ry = Math.atan2(-dz, dx);
    for(let k=0;k<n + (offset?1:0);k++){
      let t = (k + 0.5 - (offset?0.5:0)) * step; t = Math.max(step*0.25, Math.min(L - step*0.25, t));
      const len = offset && (k===0 || k===n) ? step*0.5 : step*0.98;
      bag(ax + dx*t/L, y, az + dz*t/L, ry, len, h, w);
    }
  }

  // --- firing embrasures on the three forward faces (0 = front, 1 and 7 = front corners) ---
  const hEmb = 2.9, slotH = 1.0, slotW = 3.3;
  const embFaces = [0, 1, 7];
  embFaces.forEach((fi, k) => {
    const f = faces[fi], g = fG[fi], yc = ly(hEmb);
    add(box(0.5, slotH, slotW, 0.02), mats.pad, 0.1, yc, 0, g).name = 'embrasure slot';
    add(box(1.0, 0.45, slotW + 1.0, 0.08), concSlab, 0.45, yc + slotH/2 + 0.225, 0, g).name = 'embrasure hood';
    add(box(0.85, 0.36, slotW + 1.0, 0.08), concSlab, 0.38, yc - slotH/2 - 0.18, 0, g).name = 'embrasure sill';
    for(const sd of [-1,1]) add(box(0.85, slotH + 0.02, 0.5, 0.06), concSlab, 0.38, yc, sd*(slotW/2 + 0.25), g).name = 'embrasure cheek';
    // armoured gun mantlet in the slot
    add(box(0.14, 0.78, 1.1, 0.03), odSteel, 0.38, yc, 0, g).name = 'mantlet';
    add(new THREE.SphereGeometry(0.24, 10, 8), gunM2, 0.46, yc, 0, g).name = 'ball mount';
    // the gun itself, level, pointing straight out of the face
    g.updateMatrixWorld(true); K.root.updateMatrixWorld(true);
    const bp = new THREE.Vector3(0.46, yc, 0).applyMatrix4(g.matrix);
    const gg = group(bp.x, bp.y, bp.z);
    gg.quaternion.setFromUnitVectors(Yax, new THREE.Vector3(f.nx, 0, f.nz));
    if(k === 0){ // M2 .50 cal
      add(cyl(0.15, 0.15, 0.45, 10), gunM, 0, 0.25, 0, gg).name = 'M2 barrel jacket';
      add(cyl(0.09, 0.09, 1.2, 10), gunM2, 0, 0.97, 0, gg).name = 'M2 barrel';
      add(cyl(0.125, 0.125, 0.22, 10), gunM, 0, 1.6, 0, gg).name = 'M2 flash hider';
      add(box(0.32, 0.9, 0.26, 0.03), gunM, 0, -0.35, 0, gg).name = 'M2 receiver';
    } else { // M240
      add(cyl(0.12, 0.12, 0.75, 10), gunM, 0, 0.45, 0, gg).name = 'M240 heat shield';
      add(cyl(0.07, 0.07, 1.3, 10), gunM2, 0, 1.0, 0, gg).name = 'M240 barrel';
      add(cyl(0.105, 0.085, 0.2, 10), gunM, 0, 1.68, 0, gg).name = 'M240 flash suppressor';
      add(cyl(0.04, 0.04, 0.9, 6), gunM2, 0, 0.75, -0.17, gg).name = 'M240 gas tube';
      add(box(0.28, 0.75, 0.22, 0.03), gunM, 0, -0.3, 0, gg).name = 'M240 receiver';
    }
  });

  // --- sandbag courses against the forward faces, up to the embrasure sills ---
  embFaces.forEach(fi => {
    const f = faces[fi];
    for(let c=0;c<8;c++){
      const h = c*0.25 + 0.125, Lh = faceLen(f, h) - 0.5;
      const rows = c < 3 ? [0.21, 0.63, 1.05] : c < 5 ? [0.21, 0.63] : [0.21];
      rows.forEach(o => {
        const a = facePt(f, -Lh/2, h - 0.0, o), b = facePt(f, Lh/2, h, o);
        bagRow(a[0], a[2], b[0], b[2], yb + h, (c % 2));
      });
    }
  });

  // --- HESCO blast barriers on the sides and rear ---
  // place a HESCO unit given face, s, outward centre, base height
  function hescoUnit(f, s, out, h0, w=1.1, hgt=1.4, cap=false){
    const p = facePt(f, s, 0, out + h0*tanA*0); // horizontal placement measured from wall base line
    const g = group(p[0], yb + h0, p[2]); g.rotation.y = faceRY(f);
    // in g: local x along face, local z = perpendicular; find which local z sign is outward
    const zOut = (Math.round(-Math.sin(g.rotation.y)*1000)/1000); // local z axis in world = (sin ry, 0, cos ry)
    const lzX = Math.sin(g.rotation.y), lzZ = Math.cos(g.rotation.y);
    const sgn = (lzX*f.nx + lzZ*f.nz) > 0 ? 1 : -1;
    const D = 1.05;
    add(box(w - 0.05, hgt, D, 0.07), hescoM, 0, hgt/2, 0, g).name = 'HESCO';
    add(box(w - 0.2, 0.05, D - 0.15, 0.01), hescoFill, 0, hgt + 0.005, 0, g).name = 'HESCO fill';
    // wire mesh on the outer face
    for(const fx of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) add(box(0.035, hgt + 0.02, 0.035, 0), wireM, fx*(w-0.1), hgt/2, sgn*(D/2 + 0.01), g).name = 'mesh';
    for(const fy of [0.2, 0.4, 0.6, 0.8]) add(box(w - 0.08, 0.035, 0.035, 0), wireM, 0, fy*hgt, sgn*(D/2 + 0.01), g).name = 'mesh';
    for(const fx of [-0.5, 0, 0.5]) add(box(0.035, 0.035, D, 0), wireM, fx*(w-0.1), hgt + 0.01, 0, g).name = 'mesh top';
    for(const ex of [-1, 1]){ // mesh on the two end faces
      for(const fz of [-0.25, 0, 0.25]) add(box(0.035, hgt + 0.02, 0.035, 0), wireM, ex*(w/2 - 0.015), hgt/2, fz*D, g).name = 'mesh end';
      for(const fy of [0.33, 0.66]) add(box(0.035, 0.035, D - 0.06, 0), wireM, ex*(w/2 - 0.015), fy*hgt, 0, g).name = 'mesh end';
    }
    for(const fx of [-1, 1]) add(cyl(0.045, 0.045, hgt, 6), coilM, fx*(w/2 - 0.03), hgt/2, sgn*(D/2 - 0.02), g).name = 'HESCO coil';
    add(box(0.2, 0.08, 0.02, 0), M(0xb9b5a6), 0.2*(w-0.1), hgt*0.7, sgn*(D/2 + 0.03), g).name = 'stencil';
    if(cap){ // sandbag cap on the top tier
      for(const zz of [-0.22, 0.22]) bag(0, hgt + 0.125, zz, 0, w - 0.08, 0.25, 0.42, g);
    }
    return g;
  }
  for(const fi of [2, 6]){
    const f = faces[fi], n = 7, span = 1.12;
    for(let k=0;k<n;k++) hescoUnit(f, (k - (n-1)/2)*span, 0.48, 0);
    for(let k=0;k<5;k++) hescoUnit(f, (k - 2)*span, 0.03, 1.4, 1.1, 1.0, k === 0 || k === 4);
    for(let k=0;k<3;k++) hescoUnit(f, (k - 1)*span, -0.25, 2.4, 1.1, 1.0, true);
  }
  for(const fi of [3, 5]){
    const f = faces[fi];
    for(let k=0;k<3;k++) hescoUnit(f, (k - 1)*1.12, 0.48, 0);
  }
  { const f = faces[4];
    for(const sd of [-1, 1]) for(let k=0;k<3;k++) hescoUnit(f, sd*(2.95 + k*1.12), 0.48, 0);
  }

  // --- armoured rear entrance ---
  const dx0 = -8.4; // portal front face
  add(box(0.1, 2.55, 1.85, 0.02), mats.pad, dx0 - 0.02, 0.06 + 1.27, 0).name = 'door recess';
  add(box(0.12, 2.3, 1.5, 0.03), odSteel, dx0 - 0.08, 0.06 + 1.15, 0).name = 'steel door';
  add(box(0.16, 0.16, 1.95, 0.02), mats.steel, dx0 - 0.08, 2.6, 0).name = 'door frame top';
  for(const sd of [-1,1]) add(box(0.16, 2.56, 0.16, 0.02), mats.steel, dx0 - 0.08, 1.33, sd*0.93).name = 'door frame side';
  // stepped trench into the door
  const steps = [[-9.75, 0.375], [-9.35, 0.25], [-8.95, 0.125]];
  steps.forEach(([sx, top]) => add(box(0.42, top, 1.86, 0.02), conc, sx, top/2, 0).name = 'trench step');
  for(const sd of [-1,1]){
    for(let c=0;c<3;c++) bagRow(-9.9, sd*1.16, -8.45, sd*1.16, yb + 0.125 + c*0.25, c%2, 0.55, 0.25, 0.42);
  }

  // --- camouflage net draped over the rear-left of the roof ---
  const edges = slabOut.map((p,i) => { const q = slabOut[(i+1)%slabOut.length]; return faces[i]; });
  const slabDist = (x, z) => { let m = -1e9; faces.forEach((f, i) => { const p = slabOut[i];
    m = Math.max(m, (x - p[0])*f.nx + (z - p[1])*f.nz); }); return m; };
  const poles = [[-5.0,-5.2],[-2.0,-6.4],[-4.8,-2.0],[-1.4,-3.0],[-5.6,-3.4]];
  const NX0 = -8.15, NX1 = 0.6, NZ0 = -9.55, NZ1 = -0.8;
  const tierDist = (x, z) => { let m = -1e9; faces.forEach((f, i) => { const p = capPts[i];
    m = Math.max(m, (x - p[0])*f.nx + (z - p[1])*f.nz); }); return m; };
  const netY = (x, z) => {
    let b = 0; poles.forEach(([px,pz]) => { const r2 = (x-px)**2 + (z-pz)**2; b = Math.max(b, Math.exp(-r2/1.3)); });
    const dd = slabDist(x, z) + 0.1; // >0 beyond the slab edge (+ edge bevel)
    const td = tierDist(x, z);       // >0 beyond the tier cap edge
    let y = RT2 + 0.14 + 0.8*b;
    // drapes down the side of the roof tier onto the ledge parapet
    if(td > -0.45) y = Math.max(RT + 0.58, RT2 + 0.14 - (td + 0.45)*3.2);
    if(dd > 0) y = Math.max(RT - 0.6, RT + 0.58 - dd*5.5);
    // inner (roof-side) edges are pegged down to the roof
    const e = Math.min(NX1 - x, NZ1 - z);
    if(e < 0.5 && td < -0.45) y = RT2 + 0.06 + (y - RT2 - 0.06) * Math.max(0, e/0.5);
    return y;
  };
  { const x0 = NX0, x1 = NX1, z0 = NZ0, z1 = NZ1, nx = 34, nz = 34;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    g.rotateX(-Math.PI/2); g.translate((x0+x1)/2, 0, (z0+z1)/2);
    const P = g.attributes.position;
    for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i);
      // ragged edges on the roof side
      let y = netY(x, z);
      P.setY(i, y + jit(0.05));
      // pull far-out vertices back so the skirt hangs straight down just off the slab edge
      let dd = -1e9, fn = null; faces.forEach((f, j) => { const v = (x - slabOut[j][0])*f.nx + (z - slabOut[j][1])*f.nz; if(v > dd){ dd = v; fn = f; } });
      if(dd > 0.3){ P.setX(i, x - fn.nx*(dd - 0.3)); P.setZ(i, z - fn.nz*(dd - 0.3)); }
    }
    g.computeVertexNormals();
    add(g, netM).name = 'camo net';
    poles.forEach(([px,pz]) => {
      const top = netY(px, pz);
      add(cyl(0.04, 0.05, top - RT2, 6), wood, px, RT2 + (top-RT2)/2, pz).name = 'net pole';
      add(cyl(0.22, 0.22, 0.04, 8), wireM, px, top - 0.04, pz).name = 'net spreader';
    });
    // garnish strips woven into the net
    for(let k=0;k<860;k++){
      const x = NX0 + 0.25 + rnd()*(NX1 - NX0 - 0.5), z = NZ0 + 0.25 + rnd()*(NZ1 - NZ0 - 0.5);
      if(slabDist(x, z) > -0.2) continue;
      const tdg = tierDist(x, z); if(tdg > -0.55 && tdg < 0.0) continue; // skip the steep drape
      const y = netY(x, z);
      const m = add(box(0.3 + rnd()*0.3, 0.035, 0.16 + rnd()*0.14, 0.01), garnM[k%3], x, y + 0.02, z);
      m.rotation.set(jit(0.25), rnd()*Math.PI, jit(0.25)); m.name = 'garnish';
    }
  }

  // ---------- STAGE 3: detail and markings ----------
  const along = (P, Q, t) => [P[0] + (Q[0]-P[0])*t, P[1] + (Q[1]-P[1])*t];
  // sandbag parapet around the roof edge (two courses)
  const ring = offsetPoly(base, -0.5);
  for(let c=0;c<2;c++) ring.forEach((P, i) => {
    const Q = ring[(i+1)%ring.length], L = Math.hypot(Q[0]-P[0], Q[1]-P[1]), e = 0.24/L;
    const a = along(P, Q, e), b = along(P, Q, 1-e);
    bagRow(a[0], a[1], b[0], b[1], RT + 0.125 + c*0.25, c%2, 0.62);
  });
  // team-colour band, segmented, along every face of the roof slab fascia
  const fasciaOff = 0.1 + 0.022; // slab side = outline + bevel
  faces.forEach((f, i) => {
    const P = slabOut[i], Q = slabOut[(i+1)%slabOut.length], L = Math.hypot(Q[0]-P[0], Q[1]-P[1]);
    const nseg = Math.max(2, Math.round((L - 0.8) / 1.5)), sl = (L - 0.8) / nseg;
    for(let k=0;k<nseg;k++){
      const t = (0.4 + sl*(k + 0.5)) / L, q = along(P, Q, t);
      const m = add(box(sl - 0.22, 0.3, 0.05, 0.01), team, q[0] + f.nx*fasciaOff, yb + hW + 0.42, q[1] + f.nz*fasciaOff);
      m.rotation.y = faceRY(f); m.name = 'team band';
    }
    // drip strip and form-tie holes along the fascia
    const ds = add(box(L - 0.3, 0.07, 0.06, 0.01), seamM, (P[0]+Q[0])/2 + f.nx*fasciaOff, yb + hW + 0.1, (P[1]+Q[1])/2 + f.nz*fasciaOff);
    ds.rotation.y = faceRY(f); ds.name = 'drip strip';
    const nh = Math.floor((L - 0.6) / 0.9);
    for(let k=0;k<nh;k++){ const q = along(P, Q, (0.3 + 0.45 + k*0.9) / L);
      const h = add(cyl(0.045, 0.045, 0.05, 6), holeM, q[0] + f.nx*(fasciaOff - 0.01), yb + hW + 0.85, q[1] + f.nz*(fasciaOff - 0.01));
      h.quaternion.setFromUnitVectors(Yax, new THREE.Vector3(f.nx, 0, f.nz)); h.name = 'tie hole'; }
    // drainage scuppers
    for(const t of [0.3, 0.7]){ const q = along(P, Q, t);
      const sc = add(cyl(0.07, 0.07, 0.4, 8), mats.steel, q[0] + f.nx*(fasciaOff + 0.1), RT - 0.18, q[1] + f.nz*(fasciaOff + 0.1));
      sc.quaternion.setFromUnitVectors(Yax, new THREE.Vector3(f.nx, 0, f.nz)); sc.name = 'scupper'; }
  });

  // concrete pour seams, construction joints and form-tie holes on the walls
  faces.forEach((f, i) => {
    const g = fG[i], emb = embFaces.includes(i);
    for(const h of [1.55, 2.75, 3.95]){
      if(emb && h > 1.8) { // seam broken by the embrasure frame
        const Lh = faceLen(f, h), w = (Lh - (slotW + 1.1)) / 2 - 0.1;
        for(const sd of [-1,1]) add(box(0.04, 0.06, w, 0), seamM, 0.005, ly(h), sd*((slotW + 1.1)/2 + w/2 + 0.02), g).name = 'pour seam';
      } else add(box(0.04, 0.06, faceLen(f, h) - 0.12, 0), seamM, 0.005, ly(h), 0, g).name = 'pour seam';
    }
    const nj = Math.max(1, Math.round(f.len / 2.6));
    for(let k=1;k<nj;k++){ const sz = (k/nj - 0.5) * (f.len - 0.6);
      if(emb && Math.abs(sz) < (slotW + 1.2)/2) continue;
      add(box(0.04, ly(hW) - 0.1, 0.06, 0), seamM, 0.005, ly(hW)/2, sz, g).name = 'joint'; }
    for(const h of [1.95, 3.15, 4.3]){
      const Lh = faceLen(f, h) - 0.6, n = Math.floor(Lh / 0.75);
      for(let k=0;k<=n;k++){ const sz = (k/n - 0.5) * Lh;
        if(emb && Math.abs(sz) < (slotW + 1.2)/2) continue;
        const m = add(cyl(0.045, 0.045, 0.05, 6), holeM, 0.0, ly(h), sz, g); m.rotation.z = Math.PI/2; m.name = 'tie hole'; }
    }
  });
  // anchor bolts around the footing
  { const F = offsetPoly(base, 0.35 + 0.06);
    F.forEach((P, i) => { const Q = F[(i+1)%F.length], L = Math.hypot(Q[0]-P[0], Q[1]-P[1]), n = Math.floor(L/0.7);
      for(let k=1;k<n;k++){ const q = along(P, Q, k/n);
        add(cyl(0.05, 0.05, 0.06, 6), mats.steel, q[0] - faces[i].nx*0.18, yb + 0.37, q[1] - faces[i].nz*0.18).name = 'anchor bolt'; } });
  }

  // embrasure armour: lintel angle, bolts, hinged steel shutters propped open
  embFaces.forEach(fi => {
    const g = fG[fi], yc = ly(hEmb), yHood = yc + slotH/2 + 0.225;
    add(box(0.08, 0.14, slotW + 0.8, 0.01), mats.steel, 0.97, yHood - 0.15, 0, g).name = 'lintel angle';
    for(let k=0;k<7;k++) { const m = add(cyl(0.04, 0.04, 0.05, 6), mats.steel, 1.0, yHood - 0.15, (k/6 - 0.5)*(slotW + 0.4), g); m.rotation.z = Math.PI/2; m.name = 'bolt'; }
    add(box(0.06, 0.06, slotW + 0.8, 0.01), mats.steel, 0.82, yc - slotH/2 - 0.02, 0, g).name = 'sill plate';
    for(const sd of [-1,1]){
      const sh = add(box(0.06, 0.55, slotW/2 - 0.15, 0.02), odSteel, 1.12, yHood + 0.08, sd*(slotW/4 + 0.05), g); sh.rotation.z = 0.55; sh.name = 'shutter';
      add(box(0.24, 0.05, 0.05, 0), mats.steel, 0.98, yHood + 0.28, sd*(slotW/4 + 0.05), g).name = 'shutter hinge';
      for(const sz of [0.35, -0.35]) add(cyl(0.025, 0.025, 0.4, 5), mats.steel, 1.08, yHood - 0.1, sd*(slotW/4 + 0.05) + sz, g).name = 'shutter prop';
    }
    // bullet splash steps inside the cheeks
    for(const sd of [-1,1]) for(let k=0;k<3;k++)
      add(box(0.16, slotH - 0.1, 0.08, 0.01), concDark, 0.55 + k*0.13, yc, sd*(slotW/2 - 0.04 - k*0.0), g).name = 'splash baffle';
    // range-card plate on the mantlet and rivets
    for(const zz of [-0.45, 0.45]) for(const yy of [-0.3, 0.3]) { const m = add(cyl(0.035, 0.035, 0.04, 6), mats.steel, 0.46, yc + yy, zz, g); m.rotation.z = Math.PI/2; m.name='rivet'; }
  });

  // rooftop: armoured periscope cupola with team bands
  { const cx = 4.3, cz = 0;
    const CU = 0.45; // raised cupola: taller concrete collar
    add(cyl(1.0, 1.1, 0.3 + CU, 10), concSlab, cx, RT2 + (0.3 + CU)/2, cz).name = 'cupola collar';
    add(cyl(1.12, 1.12, 0.08, 10), seamM, cx, RT2 + 0.3, cz).name = 'collar seam';
    const oct = r => Array.from({length:8}, (_, k) => [cx + r*Math.cos(k*Math.PI/4 + Math.PI/8), cz + r*Math.sin(k*Math.PI/4 + Math.PI/8)]);
    frustum(oct(0.82), oct(0.62), RT2 + 0.3 + CU, RT2 + 1.25 + CU, odSteel).name = 'cupola';
    add(cyl(0.63, 0.63, 0.08, 8), mats.steel, cx, RT2 + 1.28 + CU, cz).name = 'cupola roof';
    for(const sd of [-1,1]){ const b = add(box(0.9, 0.24, 0.05, 0.01), team, cx, RT2 + 0.78 + CU, cz + sd*0.735); b.rotation.x = -sd*0.21; b.name = 'team band'; }
    for(const sd of [-1,1]){ const b = add(box(0.05, 0.24, 0.9, 0.01), team, cx + sd*0.735, RT2 + 0.78 + CU, cz); b.rotation.z = sd*0.21; b.name = 'team band'; }
    add(cyl(0.11, 0.11, 0.55, 8), mats.steel, cx - 0.1, RT2 + 1.55 + CU, cz).name = 'periscope tube';
    add(box(0.5, 0.42, 0.42, 0.04), odSteel, cx - 0.05, RT2 + 1.92 + CU, cz).name = 'periscope head';
    add(box(0.05, 0.16, 0.32, 0.01), mats.glass, cx + 0.22, RT2 + 1.96 + CU, cz).name = 'periscope glass';
    add(box(0.22, 0.04, 0.46, 0.01), odSteel, cx + 0.22, RT2 + 2.16 + CU, cz).name = 'periscope visor';
    for(const sd of [-1,1]) add(box(0.3, 0.12, 0.03, 0.01), team, cx - 0.05, RT2 + 1.9 + CU, cz + sd*0.225).name = 'team band';
    for(let k=0;k<8;k++){ const a = k*Math.PI/4; add(box(0.05, 0.12, 0.12, 0.01), mats.steel, cx + Math.cos(a)*0.66, RT2 + 1.3 + CU, cz + Math.sin(a)*0.66).name = 'vision block'; }
    for(let k=0;k<8;k++){ const a = k*Math.PI/4 + Math.PI/8; add(box(0.05, 0.14, 0.3, 0.01), mats.glass, cx + Math.cos(a)*0.78, RT2 + 0.5 + CU, cz + Math.sin(a)*0.78).rotation.y = -a; }
    // low sandbag ring around the cupola
    for(let c=0;c<2;c++) for(let k=0;k<12;k++){ const a = (k + (c%2)*0.5)/12*Math.PI*2;
      bag(cx + Math.cos(a)*1.35, RT2 + 0.125 + c*0.25, cz + Math.sin(a)*1.35, -a + Math.PI/2, 0.68); }
  }
  // second, smaller observation periscope
  { const cx = -3.4, cz = 4.6;
    add(cyl(0.45, 0.5, 0.2, 8), concSlab, cx, RT2 + 0.1, cz).name = 'periscope collar';
    add(cyl(0.12, 0.12, 0.8, 8), mats.steel, cx, RT2 + 0.6, cz).name = 'periscope tube';
    add(box(0.36, 0.3, 0.3, 0.03), odSteel, cx, RT2 + 1.08, cz).name = 'periscope head';
    add(box(0.04, 0.12, 0.22, 0.01), mats.glass, cx + 0.18, RT2 + 1.1, cz).name = 'periscope glass';
  }
  // mushroom ventilators
  [[1.8,-5.6],[-5.4,2.6],[4.9,4.1],[-0.8,6.1],[4.9,-4.1]].forEach(([vx,vz]) => {
    add(cyl(0.32, 0.36, 0.12, 10), mats.steel, vx, RT2 + 0.06, vz).name = 'vent flange';
    add(cyl(0.17, 0.17, 0.7, 10), odSteel, vx, RT2 + 0.47, vz).name = 'vent pipe';
    add(cyl(0.05, 0.38, 0.22, 10), odSteel, vx, RT2 + 0.92, vz).name = 'vent cap';
    for(let k=0;k<3;k++){ const a = k*Math.PI*2/3; add(box(0.04, 0.2, 0.04, 0), mats.steel, vx + Math.cos(a)*0.2, RT2 + 0.85, vz + Math.sin(a)*0.2).name = 'vent strut'; }
  });
  // NBC filter housing with louvres
  { const x = 1.0, z = 3.6;
    add(box(1.5, 0.7, 1.0, 0.05), odSteel, x, RT2 + 0.35, z).name = 'filter housing';
    add(box(1.6, 0.06, 1.1, 0.02), mats.steel, x, RT2 + 0.73, z).name = 'filter lid';
    for(let k=0;k<5;k++) add(box(0.05, 0.06, 0.8, 0.01), mats.dark, x + 0.76, RT2 + 0.15 + k*0.11, z).name = 'louvre';
    add(cyl(0.12, 0.12, 0.6, 8), mats.steel, x - 0.95, RT2 + 0.3, z).name = 'filter pipe';
    add(box(0.5, 0.1, 0.1, 0.01), mats.steel, x - 0.7, RT2 + 0.5, z).name = 'filter pipe elbow';
  }
  // escape hatch
  { const x = -2.4, z = 1.6;
    add(box(1.4, 0.22, 1.4, 0.05), concSlab, x, RT2 + 0.11, z).name = 'hatch coaming';
    add(box(1.05, 0.1, 1.05, 0.03), odSteel, x, RT2 + 0.27, z).name = 'hatch';
    for(const sd of [-1,1]) add(cyl(0.06, 0.06, 0.25, 8), mats.steel, x - 0.55, RT2 + 0.27, z + sd*0.32).name = 'hinge';
    add(box(0.08, 0.06, 0.45, 0.01), mats.steel, x + 0.35, RT2 + 0.35, z).name = 'hatch handle';
    for(const sd of [-1,1]) add(box(0.06, 0.08, 0.06, 0), mats.steel, x + 0.35, RT2 + 0.32, z + sd*0.2).name = 'handle post';
  }
  // antennas with bases, cable run to the roof edge
  [[-4.6, 5.5, 3.4], [-5.6, 4.2, 2.3]].forEach(([x, z, hgt]) => {
    add(box(0.5, 0.2, 0.5, 0.03), mats.steel, x, RT2 + 0.1, z).name = 'antenna base';
    add(cyl(0.08, 0.1, 0.3, 8), mats.dark, x, RT2 + 0.35, z).name = 'antenna mount';
    add(cyl(0.05, 0.05, 0.2, 6), mats.rubber, x, RT2 + 0.6, z).name = 'antenna spring';
    add(cyl(0.015, 0.03, hgt, 5), mats.dark, x, RT2 + 0.7 + hgt/2, z).name = 'antenna whip';
  });
  add(box(0.07, 0.05, 1.4, 0), mats.rubber, -5.1, RT2 + 0.025, 4.85).name = 'cable';
  add(box(1.1, 0.05, 0.07, 0), mats.rubber, -4.6, RT2 + 0.025, 4.2).name = 'cable';
  // lifting loops cast into the slab
  [[6.6,2.4],[6.6,-2.4],[2.4,6.8],[2.6,-6.9],[-5.6,1.2],[-1.8,6.9]].forEach(([x,z]) => {
    const t = add(new THREE.TorusGeometry(0.16, 0.035, 5, 10, Math.PI), mats.steel, x, RT2, z); t.name = 'lifting loop';
    add(cyl(0.12, 0.12, 0.03, 8), seamM, x, RT2 + 0.012, z).name = 'loop pad';
  });
  // roof pour joints
  for(const z of [-3.2, 3.2]) add(box(12.5, 0.03, 0.08, 0), seamM, 0.3, RT2 + 0.012, z).name = 'roof joint';
  add(box(0.08, 0.03, 14.5, 0), seamM, 0.2, RT2 + 0.012, 0).name = 'roof joint';

  // entrance details: hinges, locking wheel, bolts, number plate, light, step irons
  { const x = dx0 - 0.15;
    for(const y of [0.45, 1.2, 1.95]) add(cyl(0.07, 0.07, 0.3, 8), mats.steel, x, y, 0.78).name = 'door hinge';
    const w = add(new THREE.TorusGeometry(0.2, 0.035, 5, 12), mats.steel, x - 0.05, 1.2, -0.25); w.rotation.y = Math.PI/2; w.name = 'locking wheel';
    for(let k=0;k<2;k++){ const sp = add(box(0.03, 0.4, 0.03, 0), mats.steel, x - 0.05, 1.2, -0.25); sp.rotation.x = k*Math.PI/2; sp.name = 'wheel spoke'; }
    add(cyl(0.05, 0.05, 0.12, 6), mats.steel, x - 0.0, 1.2, -0.25).rotation.z = Math.PI/2;
    add(box(0.06, 0.2, 0.32, 0.01), mats.glass, x, 1.85, 0).name = 'vision port';
    for(let k=0;k<6;k++) for(const y of [0.2, 2.2]) { const m = add(cyl(0.03, 0.03, 0.04, 6), mats.steel, x, y, (k/5 - 0.5)*1.2); m.rotation.z = Math.PI/2; m.name = 'door bolt'; }
    for(let k=0;k<5;k++) for(const z of [-0.62, 0.62]) { const m = add(cyl(0.03, 0.03, 0.04, 6), mats.steel, x, 0.45 + k*0.4, z); m.rotation.z = Math.PI/2; m.name = 'door bolt'; }
    add(box(0.05, 0.38, 1.0, 0.01), team, dx0 - 0.03, 2.95, 0).name = 'team door plate';
    for(let k=0;k<3;k++) add(box(0.02, 0.22, 0.08, 0), mats.lamp, dx0 - 0.06, 2.95, -0.25 + k*0.25).name = 'stencil';
    // bulkhead light
    add(box(0.06, 0.3, 0.3, 0.02), mats.steel, dx0 - 0.03, 2.95, -1.25).name = 'light base';
    const lb = add(cyl(0.1, 0.1, 0.2, 8), mats.lamp, dx0 - 0.16, 2.95, -1.25); lb.rotation.z = Math.PI/2; lb.name = 'light';
    for(const yy of [-0.08, 0.08]) add(box(0.26, 0.025, 0.025, 0), mats.steel, dx0 - 0.16, 2.95 + yy, -1.25).name = 'light cage';
    add(box(0.05, 0.62, 0.05, 0), mats.steel, dx0 - 0.03, 3.4, -1.25).name = 'conduit';
    // step irons up the portal
    for(let k=0;k<12;k++){ const y = 0.75 + k*0.3;
      add(box(0.04, 0.04, 0.42, 0), mats.steel, dx0 - 0.18, y, 1.65).name = 'step iron';
      for(const sd of [-1,1]) add(box(0.18, 0.04, 0.04, 0), mats.steel, dx0 - 0.09, y, 1.65 + sd*0.19).name = 'step iron leg';
    }
    // portal concrete detail
    for(const y of [1.3, 2.4, 3.5]) add(box(0.04, 0.06, 4.3, 0), seamM, dx0 - 0.005, y, 0).name = 'pour seam';
    for(const z of [-1.8, -1.35, 1.25, 2.05]) for(const y of [0.9, 1.85, 3.0, 3.95]) { const m = add(cyl(0.045, 0.045, 0.05, 6), holeM, dx0, y, z); m.rotation.z = Math.PI/2; m.name = 'tie hole'; }
    for(const sd of [-1,1]) for(const y of [1.5, 3.0]) add(box(2.6, 0.06, 0.04, 0), seamM, -7.1, y, sd*2.205).name = 'pour seam';
    // steel ladder from the portal cap up the slab fascia to the roof ledge
    { const lx = -7.46, lz = -1.75, y0 = capTop, y1 = RT + 0.75;
      for(const sd of [-1,1]) add(box(0.06, y1 - y0, 0.06, 0), mats.steel, lx, (y0 + y1)/2, lz + sd*0.24).name = 'ladder rail';
      for(let k=0;k<6;k++) add(box(0.04, 0.04, 0.48, 0), mats.steel, lx, y0 + 0.3 + k*0.3, lz).name = 'ladder rung';
      for(const y of [yb + hW + 0.25, RT - 0.2]) for(const sd of [-1,1]) add(box(0.14, 0.05, 0.05, 0), mats.steel, lx + 0.07, y, lz + sd*0.24).name = 'ladder bracket';
    }
    // trench revetment, pickets, duckboards
    for(const sd of [-1,1]){
      add(box(1.5, 0.44, 0.04, 0), mats.steel, -9.17, 0.28, sd*0.93).name = 'revetment sheet';
      for(let k=0;k<6;k++) add(box(0.05, 0.44, 0.04, 0), mats.dark, -9.85 + k*0.27, 0.28, sd*0.9).name = 'corrugation';
      for(const px of [-9.8, -9.05]) add(box(0.06, 1.3, 0.06, 0), mats.steel, px, 0.7, sd*0.88).name = 'picket';
    }
    for(let k=0;k<2;k++) add(box(0.1, 0.04, 1.7, 0), wood, -8.68 + k*0.13, 0.08, 0).name = 'duckboard';
  }
  // extra HESCO tiers at the rear corners
  for(const fi of [3, 5]) for(let k=0;k<2;k++) hescoUnit(faces[fi], (k - 0.5)*1.12, 0.03, 1.4, 1.1, 1.0);
  for(const sd of [-1, 1]) for(let k=0;k<2;k++) hescoUnit(faces[4], sd*(3.5 + k*1.12), 0.03, 1.4, 1.1, 1.0, k === 1);
  for(const fi of [3, 5]) hescoUnit(faces[fi], 0, -0.25, 2.4, 1.1, 1.0, true);
  for(const sd of [-1, 1]) hescoUnit(faces[4], sd*4.06, -0.25, 2.4, 1.1, 1.0, true);

  // ---------- STAGE 4: more structure detail ----------
  // third parapet course on the forward faces
  [7, 0, 1].forEach(i => { const P = ring[i], Q = ring[(i+1)%ring.length], L = Math.hypot(Q[0]-P[0], Q[1]-P[1]), e = 0.5/L;
    const a = along(P, Q, e), b = along(P, Q, 1-e); bagRow(a[0], a[1], b[0], b[1], RT + 0.625, 0, 0.62); });
  // raised roof tier: sloped faces with team bands, seams, observation slits, cap drip strip, ladder
  { const tH = RT2 - 0.3 - (RT - 0.02), tIn = 0.32, At = Math.atan(tIn / tH), cT = Math.cos(At), sT = Math.sin(At);
    const tly = h => h / cT;
    tierPts.forEach((P, i) => {
      const Q = tierPts[(i+1)%tierPts.length], f = faces[i], L0 = Math.hypot(Q[0]-P[0], Q[1]-P[1]);
      const X = new THREE.Vector3(f.nx*cT, sT, f.nz*cT), Y = new THREE.Vector3(-f.nx*sT, cT, -f.nz*sT), Z = new THREE.Vector3().crossVectors(X, Y);
      const g = group((P[0]+Q[0])/2, RT - 0.02, (P[1]+Q[1])/2);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      const Lh = h => L0 - 2*0.4142*h*(tIn/tH);
      const emb = embFaces.includes(i);
      // segmented team band near the top of the tier
      const hb = 1.2, Lb = Lh(hb) - 0.5, nseg = Math.max(2, Math.round(Lb / 1.5)), sl = Lb / nseg;
      for(let k=0;k<nseg;k++) add(box(0.05, 0.3, sl - 0.2, 0.01), team, 0.02, tly(hb), (k + 0.5)*sl - Lb/2, g).name = 'team band';
      for(let k=1;k<nseg;k++) add(box(0.04, tly(tH) - 0.12, 0.06, 0), seamM, 0.005, tly(tH)/2, k*sl - Lb/2, g).name = 'tier joint';
      // pour seam low on the tier
      add(box(0.04, 0.06, Lh(0.3) - 0.2, 0), seamM, 0.005, tly(0.3), 0, g).name = 'pour seam';
      // observation slits on the forward faces
      if(emb){
        const zs = i === 0 ? [-1.5, 1.5] : [0];
        zs.forEach(zz => {
          const yc = tly(0.8);
          add(box(0.16, 0.24, 1.2, 0.01), mats.pad, 0.0, yc, zz, g).name = 'vision slit';
          add(box(0.04, 0.12, 1.0, 0.005), mats.glass, 0.05, yc, zz, g).name = 'slit glass';
          add(box(0.34, 0.08, 1.5, 0.02), mats.steel, 0.15, yc + 0.17, zz, g).name = 'slit hood';
          add(box(0.24, 0.06, 1.4, 0.01), concSlab, 0.1, yc - 0.15, zz, g).name = 'slit sill';
          for(const sd of [-1,1]) add(box(0.22, 0.38, 0.08, 0.01), mats.steel, 0.1, yc, zz + sd*0.68, g).name = 'slit cheek';
          for(const sd of [-1,1]) { const m = add(cyl(0.03, 0.03, 0.04, 6), mats.steel, 0.33, yc + 0.17, zz + sd*0.55, g); m.rotation.z = Math.PI/2; m.name = 'bolt'; }
        });
      }
      // drip strip along the cap fascia
      const C = capPts[i], D = capPts[(i+1)%capPts.length], Lc = Math.hypot(D[0]-C[0], D[1]-C[1]), co = 0.06 + 0.02;
      const ds = add(box(Lc - 0.3, 0.06, 0.05, 0.01), seamM, (C[0]+D[0])/2 + f.nx*co, RT2 - 0.24, (C[1]+D[1])/2 + f.nz*co);
      ds.rotation.y = faceRY(f); ds.name = 'cap drip strip';
      // steel ladder up the rear tier face from the ledge to the tier roof
      if(i === 4){
        const lz = 1.75, top = tly(tH) + 0.95;
        for(const sd of [-1,1]) add(box(0.06, top, 0.06, 0), mats.steel, 0.3, top/2, lz + sd*0.24, g).name = 'ladder rail';
        for(let k=0;k<6;k++) add(box(0.04, 0.04, 0.48, 0), mats.steel, 0.3, 0.3 + k*0.3, lz, g).name = 'ladder rung';
        for(const yy of [0.5, tly(tH) - 0.4]) for(const sd of [-1,1]) add(box(0.3, 0.05, 0.05, 0), mats.steel, 0.15, yy, lz + sd*0.24, g).name = 'ladder bracket';
      }
    });
  }
  // concrete haunches carrying the overhanging slab
  const toLocal = (o, v) => [o*cA + v*sA, -o*sA + v*cA];
  faces.forEach((f, i) => {
    const a = toLocal(-(hW - 1.4)*tanA, hW - 1.4), b = toLocal(-hW*tanA, hW + 0.02), c = toLocal(-0.4, hW + 0.02);
    const half = faceLen(f, hW)/2 - 0.55;
    const ss = i === 4 ? [-half, -3.0, 3.0, half] : [-half, half];
    ss.forEach(sz => K.extrude([a, c, b], 0.45, concSlab, sz, fG[i], 0.03).name = 'haunch');
  });
  // floodlights tucked under the slab edge on the sides and rear
  [2, 3, 4, 5, 6].forEach(i => {
    const f = faces[i], P = slabOut[i], Q = slabOut[(i+1)%slabOut.length], q = along(P, Q, i === 4 ? 0.82 : 0.5);
    const y0 = yb + hW - 0.02, x = q[0] - f.nx*0.25, z = q[1] - f.nz*0.25;
    add(box(0.1, 0.2, 0.1, 0.01), mats.steel, x, y0 - 0.08, z).name = 'light bracket';
    const hsg = add(box(0.2, 0.16, 0.3, 0.02), mats.dark, x + f.nx*0.08, y0 - 0.24, z + f.nz*0.08); hsg.rotation.y = faceRY(f) + Math.PI/2; hsg.name = 'floodlight';
    const ln = add(box(0.03, 0.11, 0.24, 0.005), mats.lamp, x + f.nx*0.19, y0 - 0.25, z + f.nz*0.19); ln.rotation.y = faceRY(f) + Math.PI/2; ln.name = 'floodlight lens';
  });
  // concertina wire on the exposed HESCO tops
  function concertina(f, s0, s1, out, y){
    const n = Math.round((s1 - s0) / 0.2);
    for(let k=0;k<=n;k++){ const sz = s0 + (s1 - s0)*k/n, p = facePt(f, sz, 0, out);
      const t = add(new THREE.TorusGeometry(0.28, 0.018, 3, 10), wireM, p[0], y + 0.28, p[2]);
      t.rotation.y = faceRY(f) + Math.PI/2 + (k%2 ? 0.25 : -0.25); t.name = 'concertina'; }
    for(const sz of [s0 + 0.2, (s0 + s1)/2, s1 - 0.2]){ const p = facePt(f, sz, 0, out);
      add(box(0.05, 0.7, 0.05, 0), mats.steel, p[0], y + 0.35, p[2]).name = 'wire picket'; }
  }
  for(const fi of [2, 6]) concertina(faces[fi], -3.8, 3.8, 0.8, yb + 1.4);
  for(const fi of [3, 5]) concertina(faces[fi], -1.5, 1.5, 0.8, yb + 1.4);
  for(const sd of [-1, 1]) concertina(faces[4], sd < 0 ? -5.6 : 2.5, sd < 0 ? -2.5 : 5.6, 0.8, yb + 1.4);

  // blast cover of sandbags on the entrance portal cap
  for(let c=0;c<2;c++){ for(const xx of [-8.45, -8.0]) bagRow(xx, -1.35, xx, 2.0, capTop + 0.125 + c*0.25, c%2, 0.62); }
  // second course around the small periscope
  for(let c=0;c<2;c++) for(let k=0;k<9;k++){ const a = (k + (c%2)*0.5)/9*Math.PI*2;
    bag(-3.4 + Math.cos(a)*0.85, RT2 + 0.125 + c*0.25, 4.6 + Math.sin(a)*0.85, -a + Math.PI/2, 0.55); }
  // roof drains with grates
  [[3.0,-4.6],[3.0,4.6],[-4.6,-0.2],[0.2,-1.2],[6.4,0.2],[-1.0,4.4]].forEach(([x,z]) => {
    add(cyl(0.22, 0.22, 0.03, 8), mats.steel, x, RT2 + 0.015, z).name = 'drain';
    for(const dz of [-0.09, 0, 0.09]) add(box(0.36, 0.025, 0.03, 0), mats.dark, x, RT2 + 0.035, z + dz).name = 'drain grate';
  });
  // vertical expansion joints between the team band segments on the slab fascia
  faces.forEach((f, i) => {
    const P = slabOut[i], Q = slabOut[(i+1)%slabOut.length], L = Math.hypot(Q[0]-P[0], Q[1]-P[1]);
    const nseg = Math.max(2, Math.round((L - 0.8) / 1.5)), sl = (L - 0.8) / nseg;
    for(let k=1;k<nseg;k++){ const q = along(P, Q, (0.4 + sl*k)/L);
      const j = add(box(0.06, slabT - 0.25, 0.04, 0), seamM, q[0] + f.nx*fasciaOff, yb + hW + slabT/2, q[1] + f.nz*fasciaOff);
      j.rotation.y = faceRY(f); j.name = 'fascia joint'; }
  });

}});
