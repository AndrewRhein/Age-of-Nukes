// Glass office tower: a sleek 21st-century American curtain-wall skyscraper on a 36 m x 36 m plaza lot.
// Chamfered square plan that steps in twice near the top, lit louvred crown with rooftop plant and a
// window-washing machine, spire with aviation lights, double-height glass lobby with canopy and revolving
// doors, and a street plaza with a taxi lay-by, planters, trees, benches, bollards and a blank address sign.
registerVehicle({ id:'office-glass', name:'Glass office tower', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3;
  let seed = 90127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------- materials ----------------
  const concrete = paint(0xc8c3b8), paver = paint(0xd6d0c4), paverD = paint(0x9e988d), kerbM = paint(0xb3afa6);
  const granite = paint(0x5f5d5b), graniteL = paint(0x8a8782), asphalt = M(0x2f3033), lineW = M(0xe8e6de), lineY = M(0xe0b526);
  const alu = M(0xbfc6ca, {roughness:0.45}), aluD = M(0x7d878d, {roughness:0.5}), steel = mats.steel, dark = mats.dark;
  const coreGlass = M(0x1d4a53, {roughness:0.3});
  const panes = [M(0x3e8a90,{roughness:0.25}), M(0x357c86,{roughness:0.25}), M(0x2c6b75,{roughness:0.25}),
                 M(0x4f9ca0,{roughness:0.25}), M(0x3a7896,{roughness:0.25}), M(0x86bfc1,{roughness:0.2})];
  const paneW = [40, 18, 14, 14, 9, 5];
  const panesC = [M(0x6fb0b4,{roughness:0.2}), M(0x83bfc2,{roughness:0.2}), M(0x5ea2a8,{roughness:0.2})];
  const lobbyGlass = M(0x7fb3b5, {roughness:0.2}), lobbyGlassD = M(0x5f9a9f, {roughness:0.2});
  const clearGlass = M(0x9cc9cc, {roughness:0.15, transparent:true, opacity:0.5, side:THREE.DoubleSide});
  const membrane = paint(0x9a9c9a), plantGrey = paint(0xa8aca9), plantD = paint(0x6f7476);
  const led = M(0xeafcff, {emissive:new THREE.Color(0x8fe6ff), emissiveIntensity:0.9});
  const ledW = M(0xfff8e8, {emissive:new THREE.Color(0xffe9b8), emissiveIntensity:0.7});
  const redLight = M(0xff3a2a, {emissive:new THREE.Color(0xff2010), emissiveIntensity:0.9});
  const wood = paint(0x8f6842), leaf = [paint(0x4f7d3a), paint(0x5f8c41), paint(0x416d34)], hedge = paint(0x3f6633);
  const trunkM = paint(0x5c4733), mulch = paint(0x4b3a2b), grateM = M(0x2a2b2c);
  const taxiY = paint(0xf1b51c), black = paint(0x1c1d20), rubber = mats.rubber, lamp = mats.lamp, red = mats.red;
  const brass = mats.brass, utilGreen = paint(0x4f6b4a);

  // ---------------- helpers ----------------
  const geoCache = {};
  const bx = (w,h,d) => { const k = w.toFixed(3)+'_'+h.toFixed(3)+'_'+d.toFixed(3); return geoCache[k] || (geoCache[k] = new THREE.BoxGeometry(w,h,d)); };
  function rod(x1,y1,z1,x2,y2,z2,r,mat,seg=6){
    const a = new V3(x1,y1,z1), b = new V3(x2,y2,z2);
    const m = add(cyl(r,r,a.distanceTo(b),seg), mat, (x1+x2)/2, (y1+y2)/2, (z1+z2)/2);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), b.clone().sub(a).normalize());
    return m;
  }
  // chamfered square (octagon) plan, centre (cx,cz), half-size h, chamfer c. Edge 0 faces +X, 2 faces +Z, 4 -X, 6 -Z.
  const oct = (cx,cz,h,c) => [[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]].map(([x,z]) => [cx+x, cz+z]);
  function edges(P){
    return P.map((a,i) => {
      const b = P[(i+1)%P.length], dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx,dz), ux = dx/L, uz = dz/L;
      return {ax:a[0], az:a[1], L, ux, uz, nx:uz, nz:-ux, ry:-Math.atan2(uz,ux)};
    });
  }
  // place geometry along an edge: t = metres along edge, d = metres out from the face, y = height
  function onEdge(geo, mat, E, t, d, y){
    const m = add(geo, mat, E.ax + E.ux*t + E.nx*d, y, E.az + E.uz*t + E.nz*d);
    m.rotation.y = E.ry; return m;
  }
  const pickPane = () => { let r = rnd()*100; for(let i=0;i<paneW.length;i++){ r -= paneW[i]; if(r <= 0) return panes[i]; } return panes[0]; };

  // ---------------- curtain-wall section ----------------
  // builds glass core + one pane per module per floor + floor bands + mullions + corner fins
  const TX = -2.5, TZ = 0;               // tower centre on the lot
  const FL = 4.0;                        // floor-to-floor height
  function section(h, c, y0, nFl, mod, teamFloors){
    const y1 = y0 + nFl*FL, H = y1 - y0;
    const inset = 0.12;
    plate(oct(TX,TZ,h-inset,c-inset*0.586), y0, y1, coreGlass, undefined, 0);
    const E = edges(oct(TX,TZ,h,c));
    E.forEach((e,i) => {
      const nb = Math.max(1, Math.round(e.L/mod)), w = e.L/nb;
      const teamFace = (i === 2 || i === 6);
      // panes
      for(let f=0; f<nFl; f++){
        const yc = y0 + f*FL + FL/2;
        for(let b=0; b<nb; b++) onEdge(bx(w-0.03, FL-0.42, 0.1), (i%2) ? panesC[Math.floor(rnd()*3)] : pickPane(), e, (b+0.5)*w, -0.07, yc);
      }
      // floor bands (slab edges / spandrels); team-coloured segmented bands on the two side faces
      for(let f=0; f<=nFl; f++){
        const yb = y0 + f*FL;
        if(teamFace && teamFloors.includes(f)){
          for(let b=0; b<nb; b+=2){
            const n2 = Math.min(2, nb-b), sw = n2*w;
            onEdge(bx(sw-0.25, 1.6, 0.22), team, e, b*w + sw/2, -0.01, yb + 0.35);
          }
          onEdge(bx(e.L, 0.3, 0.12), aluD, e, e.L/2, -0.06, yb);
        } else if(f === nFl){
          onEdge(bx(e.L, 0.9, 0.3), alu, e, e.L/2, 0.0, y1 - 0.15);        // coping at section top
        } else {
          onEdge(bx(e.L, 0.42, 0.16), alu, e, e.L/2, -0.04, yb);
        }
      }
      // vertical mullions on module lines
      for(let b=1; b<nb; b++) onEdge(bx(0.11, H, 0.24), alu, e, b*w, -0.01, y0 + H/2);
    });
    // corner fins at every octagon vertex
    oct(TX,TZ,h,c).forEach(([x,z]) => add(cyl(0.2,0.2,H,6), alu, x, y0 + H/2, z));
    return y1;
  }

  // ================= LOT =================
  add(bx(36, 0.15, 36), concrete, 0, 0.075, 0);                                   // lot slab, underside at y = 0
  // taxi lay-by cut into the front sidewalk (tapered ends)
  const LB = [[14.8,-9],[14.8,9],[18,11.5],[18,-11.5]];
  plate(LB, 0.15, 0.17, asphalt, undefined, 0);
  plate([[-18,-18],[18,-18],[18,-11.5],[14.8,-9],[14.8,9],[18,11.5],[18,18],[-18,18]], 0.15, 0.3, paver, undefined, 0);
  const GY = 0.3;                                                                  // plaza walking level
  // granite kerb along the lay-by
  add(bx(0.3, 0.17, 18), kerbM, 14.95, 0.215, 0);
  [[-1,-9,-11.5],[1,9,11.5]].forEach(([s,z0,z1]) => {
    const L = Math.hypot(3.2, z1-z0) - 0.4, k = add(bx(0.3, 0.17, L), kerbM, 16.4, 0.215, (z0+z1)/2);
    k.rotation.y = Math.atan2(3.2, z1-z0);
  });
  // lay-by markings: edge line, yellow kerb paint, hatched end boxes
  add(bx(0.12, 0.01, 18.5), lineW, 17.75, 0.175, 0);
  add(bx(0.06, 0.012, 17.6), lineY, 15.13, 0.306, 0);
  [-7.6, -0.6, 6.4].forEach(z => add(bx(2.6, 0.01, 0.12), lineW, 16.4, 0.175, z));
  // street-side kerb strip along the lot front beyond the lay-by and lot edge trim on the other sides
  [[-14.75],[14.75]].forEach(([z]) => add(bx(0.35, 0.05, 6.5), kerbM, 17.8, GY + 0.025, z));

  // paving joints and decorative bands (kept off the tower footprint and lay-by)
  const inTower = (x,z) => x > -14.3 && x < 9.3 && Math.abs(z) < 11.8;
  const inLay = (x,z) => x > 14.7 && Math.abs(z) < 11.6;
  for(let gx=-16.5; gx<=17; gx+=3){                // joints running along z
    let z0 = null;
    for(let z=-17.9; z<=17.95; z+=0.1){
      const blocked = inTower(gx,z) || inLay(gx,z) || z > 17.85;
      if(!blocked && z0 === null) z0 = z;
      if((blocked || z >= 17.85) && z0 !== null){ const L = z - z0; if(L > 0.8) add(bx(0.07, 0.012, L), paverD, gx, GY + 0.006, z0 + L/2); z0 = null; }
    }
  }
  for(let gz=-16.5; gz<=17; gz+=3){                // joints running along x
    let x0 = null;
    for(let x=-17.9; x<=17.95; x+=0.1){
      const blocked = inTower(x,gz) || inLay(x,gz) || x > 17.85;
      if(!blocked && x0 === null) x0 = x;
      if((blocked || x >= 17.85) && x0 !== null){ const L = x - x0; if(L > 0.8) add(bx(L, 0.012, 0.07), paverD, x0 + L/2, GY + 0.006, gz); x0 = null; }
    }
  }
  // granite entrance walk band from lay-by to the doors
  add(bx(5.6, 0.02, 7.5), graniteL, 12.0, GY + 0.01, 0);
  [-3.9, 3.9].forEach(z => add(bx(5.6, 0.022, 0.3), granite, 12.0, GY + 0.011, z));

  // ================= LOBBY (double height) =================
  const LY0 = GY, LY1 = GY + 9.0;                 // lobby glass from plaza to 9.3 m
  const LH = 10.0, LC = 2.4;                       // lobby half-size and chamfer (recessed under the tower)
  plate(oct(TX,TZ,LH-0.12,LC-0.07), LY0, LY1 - 0.4, paint(0xd8d0bf), undefined, 0); // lit interior volume
  const LE = edges(oct(TX,TZ,LH,LC));
  LE.forEach((e,i) => {
    if(i === 4){                                   // back face: granite service wall with doors
      onEdge(bx(e.L, LY1-LY0-0.4, 0.3), granite, e, e.L/2, -0.05, LY0 + (LY1-LY0-0.4)/2);
      for(let k=1;k<6;k++) onEdge(bx(e.L, 0.03, 0.04), graniteL, e, e.L/2, 0.12, LY0 + k*1.45);
      return;
    }
    const nb = Math.max(1, Math.round(e.L/2.0)), w = e.L/nb, tr = 4.6;
    for(let b=0;b<nb;b++){
      onEdge(bx(w-0.05, tr-0.1, 0.08), lobbyGlass, e, (b+0.5)*w, -0.06, LY0 + tr/2);
      onEdge(bx(w-0.05, (LY1-0.4)-(LY0+tr)-0.1, 0.08), lobbyGlassD, e, (b+0.5)*w, -0.06, (LY0+tr + LY1-0.4)/2);
    }
    for(let b=0;b<=nb;b++) onEdge(bx(0.14, LY1-LY0-0.4, 0.3), alu, e, b*w, 0.0, LY0 + (LY1-LY0-0.4)/2);
    onEdge(bx(e.L, 0.22, 0.24), alu, e, e.L/2, -0.02, LY0 + tr);                   // transom
    onEdge(bx(e.L, 0.18, 0.26), aluD, e, e.L/2, -0.02, LY0 + 0.09);                // sill
  });
  // soffit under the tower overhang, with downlights
  plate(oct(TX,TZ,11.5,3), LY1 - 0.4, LY1, paint(0xe4e4e0), undefined, 0.02);
  // columns carrying the overhang
  const colPts = [];
  [-7.4, 7.4].forEach(t => colPts.push([TX+10.8, TZ+t]));
  [-7,-2.3,2.3,7].forEach(t => { colPts.push([TX-10.8, TZ+t], [TX+t, TZ+10.8], [TX+t, TZ-10.8]); });
  colPts.forEach(([x,z]) => {
    add(cyl(0.38,0.38,LY1-0.4-LY0,14), alu, x, LY0 + (LY1-0.4-LY0)/2, z);
    add(cyl(0.5,0.5,0.25,14), aluD, x, LY0 + 0.125, z);
  });
  edges(oct(TX,TZ,11.5,3)).forEach(e => { const n = Math.max(1, Math.round(e.L/2.4)); for(let k=0;k<n;k++) onEdge(cyl(0.16,0.16,0.06,10), ledW, e, (k+0.5)*e.L/n, -0.75, LY1 - 0.43); });
  // revolving doors on the front face (x = TX + LH)
  const FX = TX + LH;
  [-3.2, 0, 3.2].forEach((z,j) => {
    const g = group(FX + 0.6, LY0, z);
    add(cyl(1.35,1.35,0.12,20), aluD, 0, 0.06, 0, g);                                // floor ring
    add(cyl(1.45,1.45,0.5,20), alu, 0, 2.75, 0, g);                                  // drum canopy
    add(cyl(1.0,1.0,0.03,20), ledW, 0, 2.49, 0, g);
    [0, Math.PI].forEach(t0 => {                                                     // curved glass side walls
      const w = add(new THREE.CylinderGeometry(1.32,1.32,2.4,16,1,true, t0 + Math.PI*0.22, Math.PI*0.56), clearGlass, 0, 1.32, 0, g);
    });
    add(cyl(0.07,0.07,2.4,8), steel, 0, 1.32, 0, g);                                 // centre post
    for(let k=0;k<4;k++){ const wing = add(bx(1.25, 2.2, 0.05), clearGlass, 0, 1.3, 0, g); wing.rotation.y = k*Math.PI/2 + j*0.3 + 0.4; wing.translateX(0.64); }
    for(let k=0;k<4;k++){ const p = add(bx(1.25, 0.06, 0.07), steel, 0, 2.42, 0, g); p.rotation.y = k*Math.PI/2 + j*0.3 + 0.4; p.translateX(0.64); }
  });
  // accessible swing doors either side of the revolving doors
  [-5.6, 5.6].forEach(z => {
    add(bx(0.12, 2.6, 2.0), steel, FX + 0.06, LY0 + 1.3, z);
    add(bx(0.06, 2.3, 0.85), clearGlass, FX + 0.14, LY0 + 1.2, z - 0.47);
    add(bx(0.06, 2.3, 0.85), clearGlass, FX + 0.14, LY0 + 1.2, z + 0.47);
    add(bx(0.08, 0.05, 0.6), alu, FX + 0.2, LY0 + 1.1, z - 0.47);
    add(bx(0.08, 0.05, 0.6), alu, FX + 0.2, LY0 + 1.1, z + 0.47);
    add(bx(0.2, 0.3, 0.3), paint(0x2e5fa8), FX + 0.02, LY0 + 0.9, z + 1.2);        // push-button plate
  });
  // entrance canopy: cantilevered glass roof on steel beams with tie rods to the soffit
  const CX0 = FX, CX1 = FX + 5.2, CY = LY0 + 5.2;
  add(bx(CX1-CX0, 0.35, 10.4), steel, (CX0+CX1)/2, CY, 0);
  add(bx(CX1-CX0-0.3, 0.06, 10.0), lobbyGlass, (CX0+CX1)/2 + 0.05, CY + 0.2, 0);
  add(bx(0.4, 0.55, 10.6), alu, CX1, CY + 0.05, 0);                                  // fascia
  [-4.6, -1.6, 1.6, 4.6].forEach(z => add(bx(CX1-CX0, 0.2, 0.25), aluD, (CX0+CX1)/2, CY - 0.27, z));
  [-4.6, 4.6, -1.6, 1.6].forEach(z => rod(CX1 - 0.3, CY + 0.2, z, TX + 11.4, LY1 - 0.45, z, 0.06, steel));
  for(let k=0;k<5;k++) add(cyl(0.15,0.15,0.04,10), ledW, CX0 + 1 + k*0.9, CY - 0.19, k%2 ? -3 : 3);
  // team-coloured canopy fascia stripe
  add(bx(0.06, 0.22, 10.2), team, CX1 + 0.22, CY + 0.05, 0);
  // back service doors, canopy and fire department connection on the granite wall
  const BX = TX - LH;
  [-4.6, 4.6].forEach(z => {
    add(bx(0.12, 2.4, 1.9), steel, BX - 0.15, LY0 + 1.2, z);
    add(bx(0.06, 0.06, 0.5), alu, BX - 0.23, LY0 + 1.1, z + 0.4);
    add(bx(1.2, 0.15, 2.4), aluD, BX - 0.8, LY0 + 2.8, z);
    add(cyl(0.12,0.12,0.15,8), ledW, BX - 0.8, LY0 + 2.68, z);
  });
  add(bx(0.2, 0.35, 0.7), brass, BX - 0.2, LY0 + 0.8, 0);
  [-0.2,0.2].forEach(z => { const s = add(cyl(0.08,0.08,0.3,8), brass, BX - 0.38, LY0 + 0.8, z); s.rotation.z = Math.PI/2; });
  add(bx(0.06, 0.4, 0.4), red, BX - 0.13, LY0 + 1.5, 0);

  // ================= TOWER SHAFT =================
  let y = section(11.5, 3.0, LY1, 32, 1.5, [0, 16]);          // main shaft, team bands at base and mid-height
  // setback ledge 1
  plate(oct(TX,TZ,11.3,2.9), y, y + 0.25, membrane, undefined, 0.02);
  y += 0.25;
  const ledge1 = y;
  y = section(10.3, 4.0, y, 3, 1.55, []);
  plate(oct(TX,TZ,10.1,3.9), y, y + 0.25, membrane, undefined, 0.02);
  y += 0.25;
  const ledge2 = y;
  y = section(9.0, 5.0, y, 3, 1.5, []);
  const roofY = y;
  plate(oct(TX,TZ,8.8,4.9), roofY, roofY + 0.2, membrane, undefined, 0.02);

  // glass guard rails on the two setback ledges
  [[11.5,3.0,10.3,4.0,ledge1],[10.3,4.0,9.0,5.0,ledge2]].forEach(([ho,co,hi,ci,ly]) => {
    const E = edges(oct(TX,TZ,ho-0.35,co-0.2));
    E.forEach(e => {
      onEdge(bx(e.L, 1.0, 0.04), clearGlass, e, e.L/2, 0, ly + 0.5);
      onEdge(bx(e.L, 0.08, 0.1), alu, e, e.L/2, 0, ly + 1.04);
      const n = Math.max(2, Math.round(e.L/2.5));
      for(let k=0;k<=n;k++) onEdge(bx(0.06, 1.05, 0.06), alu, e, k*e.L/n, 0, ly + 0.52);
    });
    // davit sockets for the window cleaning cradle
    E.forEach((e,i) => { if(i%2===0) [0.3,0.7].forEach(t => onEdge(cyl(0.12,0.15,0.4,8), aluD, e, t*e.L, -0.6, ly + 0.2)); });
  });

  // ================= CROWN =================
  const CR0 = roofY + 0.2, CR1 = roofY + 10.2;
  // the screen top slopes up toward the street: 7.5 m at the back, 13.5 m at the front
  const ctop = x => CR0 + 7.5 + (x - (TX - 8.9)) * (6/17.8);
  const finLit = M(0xa8dde2, {roughness:0.2, emissive:new THREE.Color(0x3a8a96), emissiveIntensity:0.35});
  // tilted strip along an edge from height ya (at start) to yb (at end)
  function tiltEdge(geoW, h, dpt, mat, e, t0, t1, d, ya, yb){
    const L = (t1 - t0) * 1, dy = yb - ya, m = onEdge(bx(Math.hypot(L, dy) * geoW, h, dpt), mat, e, (t0 + t1)/2, d, (ya + yb)/2);
    m.rotation.z = Math.atan2(dy, L); return m;
  }
  const CE = edges(oct(TX,TZ,8.9,4.95));
  CE.forEach((e,i) => {
    const xa = e.ax, xb = e.ax + e.ux*e.L, ta = ctop(xa), tb = ctop(xb);
    // louvred mechanical screen: angled vertical fins between top and bottom rails
    const nf = Math.round(e.L/0.6), w = e.L/nf;
    for(let k=0;k<nf;k++){
      const t = (k+0.5)*w, top = ctop(e.ax + e.ux*t) - 0.25, hh = top - (CR0 + 0.25);
      const fin = onEdge(bx(0.09, hh, 0.55), (k%2)? alu : finLit, e, t, -0.3, CR0 + 0.25 + hh/2); fin.rotation.y += 0.5;
    }
    onEdge(bx(e.L, 0.3, 0.7), aluD, e, e.L/2, -0.3, CR0 + 0.15);
    tiltEdge(1, 0.3, 0.7, aluD, e, 0, e.L, -0.3, ta - 0.15, tb - 0.15);
    tiltEdge(1, 0.12, 0.14, led, e, 0, e.L, 0.1, ta - 0.15, tb - 0.15);                // lit top edge
    onEdge(bx(e.L, 0.12, 0.14), led, e, e.L/2, 0.1, CR0 + 0.4);
    if(i%2===0){                                                                       // team band on each side
      tiltEdge(1, 0.9, 0.12, team, e, 0.1*e.L, 0.9*e.L, 0.1, ctop(e.ax + e.ux*0.1*e.L) - 1.6, ctop(e.ax + e.ux*0.9*e.L) - 1.6);
      [0.1,0.9].forEach(t => onEdge(bx(0.14, 0.9, 0.12), aluD, e, t*e.L, 0.0, ctop(e.ax + e.ux*t*e.L) - 1.6));
    }
  });
  oct(TX,TZ,8.9,4.95).forEach(([x,z]) => {
    const H = ctop(x) - CR0;
    add(cyl(0.22,0.22,H,6), alu, x, CR0 + H/2, z);
    add(cyl(0.1,0.1,H-0.6,6), led, x + Math.sign(x-TX)*0.18, CR0 + H/2, z + Math.sign(z-TZ)*0.18);
  });

  // rooftop plant inside the screen
  const RY = CR0;
  add(bx(7.5, 5.5, 6), plantGrey, TX - 0.5, RY + 2.75, TZ);                           // mechanical penthouse
  add(bx(7.7, 0.3, 6.2), plantD, TX - 0.5, RY + 5.6, TZ);
  [-1.5, 1.5].forEach(z => add(bx(0.08, 2.2, 1.0), steel, TX + 3.27, RY + 1.1, TZ + z));   // penthouse doors
  for(let k=0;k<6;k++) add(bx(0.06, 0.6, 5.4), aluD, TX - 4.27, RY + 1.2 + k*0.7, TZ);     // intake louvres
  // cooling towers
  [[TX + 5.0, TZ - 0.6],[TX + 5.0, TZ + 3.2],[TX - 6.2, TZ - 2.3],[TX - 6.2, TZ + 2.3]].forEach(([x,z]) => {
    add(bx(2.6, 2.4, 2.6), plantGrey, x, RY + 1.2, z);
    for(let k=0;k<4;k++) add(bx(2.62, 0.06, 2.62), plantD, x, RY + 0.5 + k*0.5, z);
    add(cyl(1.0,1.1,0.7,16), plantD, x, RY + 2.75, z);
    add(cyl(0.15,0.15,0.2,8), dark, x, RY + 3.15, z);
    for(let k=0;k<3;k++){ const bl = add(bx(1.7, 0.03, 0.3), dark, x, RY + 3.05, z); bl.rotation.y = k*Math.PI/3; }
  });
  // ducts and pipes
  // supply ducts from the cooling plant into the penthouse
  [TZ - 0.6, TZ + 2.6].forEach(z => add(bx(0.55, 0.7, 0.7), plantD, TX + 3.45, RY + 0.35, z));
  [TZ - 2.3, TZ + 2.3].forEach(z => add(bx(0.75, 0.7, 0.7), plantD, TX - 4.6, RY + 0.35, z));
  [-1.6, 0, 1.6].forEach(z => { add(cyl(0.25,0.25,3.2,10), steel, TX - 2.5, RY + 7.2, TZ + z); add(cyl(0.32,0.32,0.25,10), dark, TX - 2.5, RY + 8.9, TZ + z); });
  // building maintenance unit (window-washing gantry) on a rail track
  [-1.0, 1.0].forEach(dz => add(bx(10, 0.15, 0.2), steel, TX, RY + 0.075, TZ - 5.2 + dz*0.8));
  const BM = group(TX + 1.0, RY + 0.15, TZ - 5.2);
  add(bx(2.6, 1.0, 2.4), paint(0xd9d6cc), 0, 0.5, 0, BM);
  for(let k=0;k<4;k++) add(cyl(0.2,0.2,0.18,10), dark, -1.0 + (k%2)*2.0, 0.1, (k<2? -0.9: 0.9), BM).rotation.x = Math.PI/2;
  add(bx(0.7, 10.5, 0.7), paint(0xd9d6cc), 0, 6.2, 0, BM);                             // telescopic mast
  add(bx(0.5, 0.4, 0.5), aluD, 0, 3.5, 0, BM);
  add(bx(1.1, 0.9, 1.1), paint(0xd9d6cc), 0, 11.6, 0, BM);                             // slew head
  const jib = add(bx(1.0, 0.55, 5.8), paint(0xd9d6cc), 0, 11.6, -2.4, BM);             // jib reaching over the screen
  add(bx(0.6, 0.5, 3.0), plantD, 0, 11.6, 2.0, BM);                                    // counterweight
  add(bx(0.4, 0.4, 0.4), team, 0, 12.15, 0, BM);
  add(bx(0.8, 0.6, 0.8), aluD, 0, 11.1, -4.9, BM);                                    // hoist block
  [-0.9, 0.9].forEach(dx => rod(TX + 1.0 + dx*0.3, RY + 0.15 + 10.8, TZ - 5.2 - 4.9, TX + 1.0 + dx*1.4, RY + 0.15 + 6.1, TZ - 5.2 - 4.9, 0.03, dark, 4));
  add(bx(3.4, 0.25, 0.9), aluD, 0, 6.0, -4.9, BM);                                    // cradle floor
  add(bx(3.4, 0.08, 0.9), alu, 0, 7.0, -4.9, BM);
  [-1.65, 1.65].forEach(dx => add(bx(0.08, 1.0, 0.9), alu, dx, 6.55, -4.9, BM));
  // spire on the penthouse
  const SY = RY + 5.75;
  add(bx(2.6, 1.0, 2.6), plantD, TX - 0.5, SY + 0.5, TZ);
  add(cyl(0.75,0.95,9.0,12), alu, TX - 0.5, SY + 5.5, TZ);
  add(cyl(0.4,0.65,8.5,12), alu, TX - 0.5, SY + 14.25, TZ);
  add(cyl(0.08,0.32,4.0,8), alu, TX - 0.5, SY + 20.5, TZ);
  [SY + 3, SY + 6, SY + 9.6].forEach((yy,k) => add(cyl(1.0-k*0.08,1.0-k*0.08,0.25,12), aluD, TX - 0.5, yy, TZ));
  [SY + 10.2, SY + 14.0, SY + 18.0].forEach((yy,k) => add(cyl(0.7-k*0.1,0.7-k*0.1,0.2,12), led, TX - 0.5, yy, TZ));
  add(new THREE.SphereGeometry(0.22, 8, 6), redLight, TX - 0.5, SY + 22.55, TZ);       // aviation light on the tip
  [0,1,2,3].forEach(k => {
    const a = k*Math.PI/2, x = TX - 0.5 + Math.cos(a)*0.9, z = TZ + Math.sin(a)*0.9;
    rod(TX - 0.5 + Math.cos(a)*0.55, SY + 9.8, TZ + Math.sin(a)*0.55, x, SY + 9.8, z, 0.05, steel, 4);
    add(new THREE.SphereGeometry(0.16, 8, 6), redLight, x, SY + 9.95, z);
  });
  // penthouse roof: access hatch, satellite dish, edge rail
  add(bx(1.0, 0.4, 1.0), plantGrey, TX - 3.2, SY + 0.2, TZ + 1.8);
  add(cyl(0.12,0.12,0.9,8), steel, TX + 1.8, SY + 0.45, TZ - 1.6);
  const dish = add(new THREE.SphereGeometry(0.7, 12, 6, 0, Math.PI*2, 0, Math.PI*0.35), plantGrey, TX + 1.8, SY + 1.1, TZ - 1.6); dish.rotation.z = 1.0;
  [-1,1].forEach(s => { add(bx(7.5, 0.05, 0.05), aluD, TX - 0.5, SY + 1.0, TZ + s*2.95); add(bx(0.05, 0.05, 6.0), aluD, TX - 0.5 + s*3.7, SY + 1.0, TZ); });
  for(let k=0;k<6;k++) [-1,1].forEach(s => add(bx(0.05, 1.0, 0.05), aluD, TX - 4.0 + k*1.4, SY + 0.5, TZ + s*2.95));
  // small antennas on the penthouse roof
  [[2.5,2.2],[-3.4,-2.2],[2.6,-2.3]].forEach(([dx,dz]) => { add(cyl(0.15,0.2,0.3,8), dark, TX - 0.5 + dx, SY + 0.15, TZ + dz); add(cyl(0.04,0.04,3.0,6), steel, TX - 0.5 + dx, SY + 1.8, TZ + dz); });

  // ================= PLAZA FURNITURE =================
  function tree(x, z, s=1, base=GY){
    if(base === GY) add(bx(1.6, 0.04, 1.6), grateM, x, GY + 0.02, z);
    add(cyl(0.12*s,0.18*s,4.2*s,8), trunkM, x, base + 2.1*s, z);
    [[0,5.2,0,1.9],[0.9,4.6,0.5,1.4],[-0.8,4.7,-0.4,1.5],[0.2,6.2,-0.3,1.3]].forEach(([dx,dy,dz,r],k) =>
      add(new THREE.IcosahedronGeometry(r*s, 0), leaf[k%3], x + dx*s, base + dy*s, z + dz*s));
  }
  function bench(x, z, ry){
    const g = group(x, GY, z); g.rotation.y = ry;
    [-0.8, 0.8].forEach(dx => add(bx(0.12, 0.42, 0.5), granite, dx, 0.21, 0, g));
    for(let k=0;k<4;k++) add(bx(2.0, 0.05, 0.1), wood, 0, 0.445, -0.18 + k*0.12, g);
    add(bx(2.0, 0.04, 0.5), steel, 0, 0.4, 0, g);
  }
  function planter(x, z, w, d, shrubs){
    add(bx(w, 0.65, d), granite, x, GY + 0.325, z);
    add(bx(w+0.12, 0.08, d+0.12), graniteL, x, GY + 0.69, z);
    add(bx(w-0.3, 0.05, d-0.3), mulch, x, GY + 0.74, z);
    for(let k=0;k<shrubs;k++){
      const t = (k+0.5)/shrubs, long = w > d;
      add(new THREE.IcosahedronGeometry(0.55 + rnd()*0.2, 0), leaf[k%3], x + (long? (t-0.5)*(w-0.8) : (rnd()-0.5)*0.3), GY + 1.05, z + (long? (rnd()-0.5)*0.3 : (t-0.5)*(d-0.8)));
    }
  }
  function bollard(x, z){ add(cyl(0.14,0.14,0.9,10), steel, x, GY + 0.45, z); add(cyl(0.16,0.16,0.06,10), alu, x, GY + 0.93, z); add(cyl(0.145,0.145,0.06,10), ledW, x, GY + 0.82, z); }
  function lampPost(x, z, ry){
    add(cyl(0.22,0.25,0.5,10), granite, x, GY + 0.25, z);
    add(cyl(0.07,0.09,6.0,8), aluD, x, GY + 3.5, z);
    const g = group(x, GY + 6.4, z); g.rotation.y = ry;
    add(bx(1.3, 0.1, 0.12), aluD, 0.6, 0, 0, g);
    add(bx(0.8, 0.14, 0.4), aluD, 1.2, -0.05, 0, g);
    add(bx(0.7, 0.03, 0.32), ledW, 1.2, -0.13, 0, g);
  }

  // front: bollard line along the kerb, lamps, address sign, hydrant
  for(let z=-8.4; z<=8.41; z+=1.4) if(Math.abs(z) > 2.5 || Math.abs(z) < 0.1) bollard(14.35, z);
  [-1.6, 1.6].forEach(z => bollard(14.35, z));
  lampPost(14.2, -10.6, 0); lampPost(14.2, 10.6, 0);
  [-8.0, 8.0].forEach(z => { add(cyl(0.04,0.04,2.6,6), aluD, 14.55, GY + 1.3, z); add(bx(0.04, 0.6, 0.45), lamp, 14.55, GY + 2.3, z); add(bx(0.045, 0.14, 0.45), team, 14.55, GY + 2.5, z); });
  // blank address monument sign (front left corner)
  add(bx(0.9, 0.35, 4.2), graniteL, 15.6, GY + 0.175, -14.6);
  add(bx(0.5, 1.6, 3.8), granite, 15.6, GY + 1.15, -14.6);
  add(bx(0.05, 0.9, 3.0), alu, 15.87, GY + 1.25, -14.6);
  add(bx(0.06, 0.12, 3.0), team, 15.88, GY + 0.65, -14.6);
  [-15.8, -13.4].forEach(z => { add(bx(0.3, 0.15, 0.3), dark, 16.4, GY + 0.075, z); add(bx(0.05, 0.08, 0.2), ledW, 16.26, GY + 0.16, z); });
  // fire hydrant (front right)
  add(cyl(0.16,0.18,0.6,10), red, 17.2, GY + 0.3, 14.8);
  add(new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI*2, 0, Math.PI/2), red, 17.2, GY + 0.6, 14.8);
  [-1,1].forEach(s => { const n = add(cyl(0.06,0.06,0.16,8), red, 17.2, GY + 0.42, 14.8 + s*0.2); n.rotation.x = Math.PI/2; });
  add(cyl(0.07,0.07,0.16,8), red, 17.33, GY + 0.36, 14.8).rotation.z = Math.PI/2;
  // front plaza planters flanking the walk
  planter(12.0, -7.5, 4.0, 1.4, 5); planter(12.0, 7.5, 4.0, 1.4, 5);
  bench(12.0, -6.4, 0); bench(12.0, 6.4, 0);
  tree(15.6, 15.0);

  // +Z side: allée of street trees with benches between
  [-12, -5.5, 1, 7.5, 14].forEach(x => tree(x, 15.4, 1.05));
  [-8.75, -2.25, 4.25, 10.75].forEach(x => bench(x, 15.4, 0));
  for(let x=-16; x<=16.5; x+=2.5) if(Math.abs(x - 2) < 40) bollard(x, 17.6);
  planter(-2.5, 12.9, 18, 1.1, 12);
  lampPost(-16.0, 13.2, Math.PI/2); lampPost(11.5, 13.2, Math.PI/2);

  // -Z side: seating planters, sculpture, bike racks
  planter(-10.5, -15.0, 6, 3, 6); planter(5.5, -15.0, 6, 3, 6);
  bench(-10.5, -13.1, 0); bench(5.5, -13.1, 0);
  tree(-10.5, -15.0, 0.9, GY + 0.75); tree(5.5, -15.0, 0.9, GY + 0.75);
  // stainless ring sculpture on a granite plinth
  add(bx(2.4, 0.6, 2.4), granite, -2.5, GY + 0.3, -15.0);
  const ring = add(new THREE.TorusGeometry(1.6, 0.28, 8, 28), alu, -2.5, GY + 0.6 + 1.6 + 0.28 - 0.05, -15.0); ring.rotation.y = 0.6;
  add(bx(0.5, 0.25, 0.5), aluD, -2.5, GY + 0.72, -15.0);
  // bike racks
  for(let k=0;k<5;k++){ const h = add(new THREE.TorusGeometry(0.42, 0.04, 6, 12, Math.PI), aluD, 12.5 + 0.0, GY, -12.8 - k*0.9); h.rotation.y = Math.PI/2; }
  lampPost(-16.0, -13.2, -Math.PI/2); lampPost(11.5, -13.2, -Math.PI/2);
  // trash and recycling bins
  [[13.4, -11.6],[13.4, 11.6],[-6.3, 13.9],[-6.3, -13.0]].forEach(([x,z],k) => {
    add(cyl(0.32,0.3,0.95,10), k%2 ? paint(0x3a5f8a) : aluD, x, GY + 0.475, z);
    add(cyl(0.35,0.35,0.08,10), dark, x, GY + 0.99, z);
  });

  // back: service strip with hedges, pad-mounted transformer and standby generator
  plate([[-17.6,-11],[-15.2,-11],[-15.2,-6],[-17.6,-6]], GY, GY + 0.15, concrete, undefined, 0.02);
  add(bx(1.8, 1.4, 2.0), utilGreen, -16.4, GY + 0.15 + 0.7, -8.5);
  add(bx(0.04, 0.9, 1.6), plantD, -15.48, GY + 0.85, -8.5);
  add(bx(2.0, 1.6, 4.2), paint(0xbdb9ae), -16.5, GY + 0.95, 7.0);
  add(cyl(0.12,0.12,1.0,8), dark, -16.5, GY + 2.25, 8.4);
  for(let k=0;k<5;k++) add(bx(0.04, 1.0, 0.15), plantD, -15.48, GY + 1.0, 5.6 + k*0.55);
  add(bx(2.2, 0.15, 4.4), concrete, -16.5, GY + 0.075, 7.0);
  [[-17.3, -3.5, 4.0],[-17.3, 2.0, 3.2],[-17.3, 13.6, 4.0],[-17.3, -14.2, 5.0]].forEach(([x,z,L]) => add(bx(1.0, 1.0, L), hedge, x, GY + 0.5, z));
  [-1.6, 1.6].forEach(z => lampPost(-15.6, z, Math.PI));
  // yellow pipe bollards guarding the transformer and generator, gas meter bank
  [[-15.0,-10.4],[-15.0,-8.5],[-15.0,-6.6],[-15.2,4.6],[-15.2,7.0],[-15.2,9.4]].forEach(([x,z]) => { add(cyl(0.11,0.11,1.0,8), lineY, x, GY + 0.5, z); add(new THREE.SphereGeometry(0.11, 8, 4, 0, Math.PI*2, 0, Math.PI/2), lineY, x, GY + 1.0, z); });
  for(let k=0;k<2;k++){
    const z = 0.95 + k*0.6;
    add(bx(0.3, 0.45, 0.4), aluD, BX - 0.35, LY0 + 1.0, z);
    add(cyl(0.035,0.035,0.8,6), steel, BX - 0.35, LY0 + 0.4, z);
    add(cyl(0.09,0.09,0.06,8), lamp, BX - 0.53, LY0 + 1.05, z).rotation.z = Math.PI/2;
  }
  add(cyl(0.05,0.05,1.2,6), steel, BX - 0.35, LY0 + 0.42, 1.25).rotation.x = Math.PI/2;

  // ================= TAXIS IN THE LAY-BY =================
  function car(x, z, ry, body, taxi){
    const g = group(x, 0.17, z); g.rotation.y = ry;
    add(box(4.7, 0.65, 1.82, 0.12), body, 0, 0.62, 0, g);
    frustum([[-1.45,-0.86],[1.05,-0.86],[1.05,0.86],[-1.45,0.86]], [[-1.0,-0.7],[0.55,-0.7],[0.55,0.7],[-1.0,0.7]], 0.94, 1.42, mats.glass, g);
    add(box(1.6, 0.06, 1.42, 0.02), body, -0.22, 1.44, 0, g);
    [-0.75, 0.25].forEach(px => [-1,1].forEach(s => add(bx(0.06, 0.46, 0.04), body, px, 1.18, s*0.79, g)));
    [[-1.5,-0.82],[-1.5,0.82],[1.45,-0.82],[1.45,0.82]].forEach(([wx,wz]) => {
      const w = add(cyl(0.34,0.34,0.24,12), rubber, wx, 0.34, wz, g); w.rotation.x = Math.PI/2;
      const h = add(cyl(0.18,0.18,0.26,10), alu, wx, 0.34, wz, g); h.rotation.x = Math.PI/2;
    });
    add(bx(0.15, 0.25, 1.86), dark, 2.37, 0.45, 0, g); add(bx(0.15, 0.25, 1.86), dark, -2.37, 0.45, 0, g);
    [-0.6, 0.6].forEach(s => { add(bx(0.06, 0.12, 0.35), lamp, 2.36, 0.72, s, g); add(bx(0.06, 0.12, 0.35), red, -2.36, 0.72, s, g); });
    [-1,1].forEach(s => { add(bx(0.18, 0.1, 0.16), body, 0.95, 1.0, s*0.98, g); add(bx(0.02, 0.6, 0.02), dark, 0.0, 0.62, s*0.915, g); });
    if(taxi){
      add(bx(0.9, 0.28, 0.32), lamp, -0.2, 1.61, 0, g);
      add(bx(0.95, 0.04, 0.36), dark, -0.2, 1.49, 0, g);
      [-1,1].forEach(s => add(bx(3.6, 0.1, 0.02), black, 0, 0.68, s*0.915, g));
    }
  }
  car(16.4, -4.0, Math.PI/2, taxiY, true);
  car(16.4, 2.6, Math.PI/2, taxiY, true);
}});
