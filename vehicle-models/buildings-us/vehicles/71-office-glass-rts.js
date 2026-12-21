// Glass office tower (standalone RTS copy): the same chamfered-square curtain-wall skyscraper as the
// original, but the building now fills its 36 m x 36 m lot. A wide two-storey granite podium with a
// recessed double-height glass lobby, colonnade, revolving doors and entrance steps carries a fatter
// glass shaft that steps in twice, a lit louvred crown with rooftop plant, a window-washing machine and
// a spire with aviation lights. No plaza dressing: only a thin granite plinth and steps under the building.
registerVehicle({ id:'office-glass-rts', name:'Glass office tower (standalone)', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3;
  let seed = 90127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------- materials ----------------
  const concrete = paint(0xc8c3b8), kerbM = paint(0xb3afa6);
  const granite = paint(0x5f5d5b), graniteL = paint(0x8a8782), graniteW = paint(0x77746f);
  const alu = M(0xbfc6ca, {roughness:0.45}), aluD = M(0x7d878d, {roughness:0.5}), steel = mats.steel, dark = mats.dark;
  const coreGlass = M(0x1d4a53, {roughness:0.3});
  const panes = [M(0x3e8a90,{roughness:0.25}), M(0x357c86,{roughness:0.25}), M(0x2c6b75,{roughness:0.25}),
                 M(0x4f9ca0,{roughness:0.25}), M(0x3a7896,{roughness:0.25}), M(0x86bfc1,{roughness:0.2})];
  const paneW = [40, 18, 14, 14, 9, 5];
  const panesC = [M(0x6fb0b4,{roughness:0.2}), M(0x83bfc2,{roughness:0.2}), M(0x5ea2a8,{roughness:0.2})];
  const lobbyGlass = M(0x7fb3b5, {roughness:0.2}), lobbyGlassD = M(0x5f9a9f, {roughness:0.2}), ribbonGlass = M(0x2f6d78, {roughness:0.25});
  const clearGlass = M(0x9cc9cc, {roughness:0.15, transparent:true, opacity:0.5, side:THREE.DoubleSide});
  const membrane = paint(0x9a9c9a), plantGrey = paint(0xa8aca9), plantD = paint(0x6f7476);
  const led = M(0xeafcff, {emissive:new THREE.Color(0x8fe6ff), emissiveIntensity:0.9});
  const ledW = M(0xfff8e8, {emissive:new THREE.Color(0xffe9b8), emissiveIntensity:0.7});
  const redLight = M(0xff3a2a, {emissive:new THREE.Color(0xff2010), emissiveIntensity:0.9});
  const lamp = mats.lamp, red = mats.red, brass = mats.brass;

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
  const TX = 0, TZ = 0;                  // tower centre on the lot
  const FL = 4.0;                        // floor-to-floor height
  function section(h, c, y0, nFl, mod, teamFloors){
    const y1 = y0 + nFl*FL, H = y1 - y0;
    const inset = 0.12;
    plate(oct(TX,TZ,h-inset,c-inset*0.586), y0, y1, coreGlass, undefined, 0);
    const E = edges(oct(TX,TZ,h,c));
    E.forEach((e,i) => {
      const nb = Math.max(1, Math.round(e.L/mod)), w = e.L/nb;
      const teamFace = (i === 2 || i === 6);
      for(let f=0; f<nFl; f++){
        const yc = y0 + f*FL + FL/2;
        for(let b=0; b<nb; b++) onEdge(bx(w-0.03, FL-0.42, 0.1), (i%2) ? panesC[Math.floor(rnd()*3)] : pickPane(), e, (b+0.5)*w, -0.07, yc);
      }
      for(let f=0; f<=nFl; f++){
        const yb = y0 + f*FL;
        if(teamFace && teamFloors.includes(f)){
          for(let b=0; b<nb; b+=2){
            const n2 = Math.min(2, nb-b), sw = n2*w;
            onEdge(bx(sw-0.25, 1.6, 0.22), team, e, b*w + sw/2, -0.01, yb + 0.35);
          }
          onEdge(bx(e.L, 0.3, 0.12), aluD, e, e.L/2, -0.06, yb);
        } else if(f === nFl){
          onEdge(bx(e.L, 0.9, 0.3), alu, e, e.L/2, 0.0, y1 - 0.15);
        } else {
          onEdge(bx(e.L, 0.42, 0.16), alu, e, e.L/2, -0.04, yb);
        }
      }
      for(let b=1; b<nb; b++) onEdge(bx(0.11, H, 0.24), alu, e, b*w, -0.01, y0 + H/2);
    });
    oct(TX,TZ,h,c).forEach(([x,z]) => add(cyl(0.2,0.2,H,6), alu, x, y0 + H/2, z));
    return y1;
  }

  // ================= LOT: thin slab + granite plinth + steps =================
  add(bx(36, 0.15, 36), concrete, 0, 0.075, 0);                                   // lot slab, underside at y = 0
  const PH = 17.4, PC = 3.4;                                                       // plinth half-size / chamfer
  plate(oct(TX,TZ,PH,PC), 0.15, 0.45, granite, undefined, 0.02);
  edges(oct(TX,TZ,PH,PC)).forEach(e => onEdge(bx(e.L, 0.05, 0.08), graniteL, e, e.L/2, 0.0, 0.43));  // plinth nosing
  const GY = 0.45;                                                                 // lobby floor level
  // front entrance steps (full width of the lobby doors) with stainless handrails
  [[17.95, 0.25],[17.75, 0.35]].forEach(([x1,top]) => add(bx(x1 - PH + 0.02, top - 0.15, 16), graniteL, (PH + x1)/2 - 0.01, (0.15 + top)/2, 0));
  [-8.1, -3.0, 3.0, 8.1].forEach(z => {
    add(cyl(0.04,0.04,1.0,6), alu, 17.25, GY + 0.5, z);
    add(cyl(0.04,0.04,1.15,6), alu, 17.85, 0.25 + 0.57, z);
    rod(17.25, GY + 1.0, z, 17.85, 0.25 + 1.15, z, 0.04, alu);
  });
  // back service steps
  [[-17.95, 0.25],[-17.75, 0.35]].forEach(([x1,top]) => add(bx(-PH - x1 + 0.02, top - 0.15, 12), graniteL, (-PH + x1)/2 + 0.01, (0.15 + top)/2, 0));
  // side steps at the middle of each side
  [-1,1].forEach(s => [[17.95, 0.25],[17.75, 0.35]].forEach(([z1,top]) => add(bx(8, top - 0.15, z1 - PH + 0.02), graniteL, 0, (0.15 + top)/2, s*((PH + z1)/2 - 0.01))));

  // ================= LOBBY (double height, recessed under the podium) =================
  const LY0 = GY, LY1 = GY + 9.0;                 // lobby glass from plinth to 9.45 m
  const LH = 15.0, LC = 2.6;
  plate(oct(TX,TZ,LH-0.12,LC-0.07), LY0, LY1 - 0.4, paint(0xd8d0bf), undefined, 0); // lit interior volume
  const LE = edges(oct(TX,TZ,LH,LC));
  LE.forEach((e,i) => {
    if(i === 4){                                   // back face: granite service wall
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
    onEdge(bx(e.L, 0.22, 0.24), alu, e, e.L/2, -0.02, LY0 + tr);
    onEdge(bx(e.L, 0.18, 0.26), aluD, e, e.L/2, -0.02, LY0 + 0.09);
  });

  // ================= PODIUM (two granite storeys over the lobby) =================
  const PDH = 16.8, PDC = 3.2;                    // podium half-size / chamfer: fills most of the lot
  const PY0 = LY1 - 0.4, PY1 = LY1 + 8.0;         // soffit underside 9.05, podium roof 17.45
  plate(oct(TX,TZ,PDH,PDC), PY0, PY0 + 0.4, paint(0xe4e4e0), undefined, 0.02);     // soffit slab
  plate(oct(TX,TZ,PDH-0.3,PDC-0.15), PY0 + 0.4, PY1, granite, undefined, 0);       // podium core
  // colonnade carrying the podium
  const CI = PDH - 0.75, colPts = [];
  [-7.4, 7.4, -11.5, 11.5].forEach(t => colPts.push([CI, t]));
  [-11.5, -7, -2.3, 2.3, 7, 11.5].forEach(t => colPts.push([-CI, t], [t, CI], [t, -CI]));
  colPts.forEach(([x,z]) => {
    add(cyl(0.45,0.45,PY0-LY0,14), alu, x, LY0 + (PY0-LY0)/2, z);
    add(cyl(0.58,0.58,0.3,14), aluD, x, LY0 + 0.15, z);
    add(cyl(0.58,0.58,0.3,14), aluD, x, PY0 - 0.15, z);
  });
  // soffit downlights between the lobby glass and the colonnade
  edges(oct(TX,TZ,PDH,PDC)).forEach(e => { const n = Math.max(1, Math.round(e.L/2.4)); for(let k=0;k<n;k++) onEdge(cyl(0.16,0.16,0.06,10), ledW, e, (k+0.5)*e.L/n, -1.0, PY0 - 0.03); });
  // podium facade: piers, ribbon windows, spandrels; team band on the two side faces
  const PE = edges(oct(TX,TZ,PDH,PDC));
  PE.forEach((e,i) => {
    const nb = Math.max(1, Math.round(e.L/2.4)), w = e.L/nb;
    for(let f=0; f<2; f++){
      const yb = PY0 + 0.4 + f*3.8;
      for(let b=0;b<nb;b++) onEdge(bx(w-0.35, 2.3, 0.1), ribbonGlass, e, (b+0.5)*w, -0.25, yb + 1.75);
      for(let b=0;b<nb;b++) onEdge(bx(w-0.35, 0.08, 0.3), alu, e, (b+0.5)*w, -0.17, yb + 0.6);   // sills
      for(let b=0;b<nb;b++) onEdge(bx(0.06, 2.3, 0.12), aluD, e, (b+0.5)*w, -0.22, yb + 1.75);   // mid mullions
      onEdge(bx(e.L, 0.6, 0.3), graniteL, e, e.L/2, 0.0, yb + 0.3);                              // spandrel band
    }
    for(let b=0;b<=nb;b++) onEdge(bx(0.4, PY1-PY0-0.4, 0.4), graniteW, e, b*w, 0.0, (PY0 + 0.4 + PY1)/2);   // piers
    onEdge(bx(e.L, 0.7, 0.45), alu, e, e.L/2, 0.05, PY1 - 0.15);                                    // coping
    if(i === 2 || i === 6){
      for(let b=0;b<nb;b+=2){ const n2 = Math.min(2, nb-b), sw = n2*w; onEdge(bx(sw-0.5, 0.7, 0.12), team, e, b*w + sw/2, 0.22, PY1 - 0.9); }
    }
    if(i === 1 || i === 3 || i === 5 || i === 7) onEdge(bx(e.L*0.5, 0.7, 0.12), team, e, e.L/2, 0.22, PY1 - 0.9);
  });
  // blank sign panel on the front of the podium, team stripe under it
  add(bx(0.2, 1.6, 11), alu, PDH + 0.32, PY0 + 4.15, 0);
  add(bx(0.06, 1.3, 10.6), lamp, PDH + 0.44, PY0 + 4.15, 0);
  add(bx(0.08, 0.3, 11), team, PDH + 0.44, PY0 + 3.2, 0);
  [-5.2, 5.2].forEach(z => add(bx(0.25, 0.3, 0.3), steel, PDH + 0.3, PY0 + 5.05, z));
  // podium roof terrace: membrane, glass guard, rooftop units on the back ring, davits
  plate(oct(TX,TZ,PDH-0.25,PDC-0.1), PY1 - 0.05, PY1 + 0.1, membrane, undefined, 0.02);
  const RT = PY1 + 0.1;
  edges(oct(TX,TZ,PDH-0.45,PDC-0.2)).forEach(e => {
    onEdge(bx(e.L, 1.0, 0.04), clearGlass, e, e.L/2, 0, RT + 0.5);
    onEdge(bx(e.L, 0.08, 0.1), alu, e, e.L/2, 0, RT + 1.04);
    const n = Math.max(2, Math.round(e.L/2.5));
    for(let k=0;k<=n;k++) onEdge(bx(0.06, 1.05, 0.06), alu, e, k*e.L/n, 0, RT + 0.52);
  });
  [-9, -4.5, 4.5, 9].forEach(z => {                                   // packaged rooftop units on the back terrace
    add(bx(1.4, 1.2, 2.2), plantGrey, -15.55, RT + 0.6, z);
    add(bx(1.42, 0.05, 2.22), plantD, -15.55, RT + 1.0, z);
    add(cyl(0.4,0.4,0.2,12), plantD, -15.55, RT + 1.3, z - 0.5);
    for(let k=0;k<4;k++) add(bx(0.03, 0.8, 0.06), plantD, -16.27, RT + 0.6, z - 0.75 + k*0.5);
  });
  [-8, 8].forEach(x => [-1,1].forEach(s => {                         // exhaust vents on the side terraces
    add(bx(0.9, 0.7, 0.9), plantGrey, x, RT + 0.35, s*15.55);
    add(bx(1.1, 0.08, 1.1), plantD, x, RT + 0.74, s*15.55);
  }));

  // back service doors, canopies, fire department connection and meters on the granite wall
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
  for(let k=0;k<2;k++){
    const z = 0.95 + k*0.6;
    add(bx(0.3, 0.45, 0.4), aluD, BX - 0.35, LY0 + 1.0, z);
    add(cyl(0.035,0.035,0.8,6), steel, BX - 0.35, LY0 + 0.4, z);
    add(cyl(0.09,0.09,0.06,8), lamp, BX - 0.53, LY0 + 1.05, z).rotation.z = Math.PI/2;
  }
  add(cyl(0.05,0.05,1.2,6), steel, BX - 0.35, LY0 + 0.42, 1.25).rotation.x = Math.PI/2;

  // revolving doors on the front face
  const FX = TX + LH;
  [-3.2, 0, 3.2].forEach((z,j) => {
    const g = group(FX + 0.6, LY0, z);
    add(cyl(1.35,1.35,0.12,20), aluD, 0, 0.06, 0, g);
    add(cyl(1.45,1.45,0.5,20), alu, 0, 2.75, 0, g);
    add(cyl(1.0,1.0,0.03,20), ledW, 0, 2.49, 0, g);
    [0, Math.PI].forEach(t0 => add(new THREE.CylinderGeometry(1.32,1.32,2.4,16,1,true, t0 + Math.PI*0.22, Math.PI*0.56), clearGlass, 0, 1.32, 0, g));
    add(cyl(0.07,0.07,2.4,8), steel, 0, 1.32, 0, g);
    for(let k=0;k<4;k++){ const wing = add(bx(1.25, 2.2, 0.05), clearGlass, 0, 1.3, 0, g); wing.rotation.y = k*Math.PI/2 + j*0.3 + 0.4; wing.translateX(0.64); }
    for(let k=0;k<4;k++){ const p = add(bx(1.25, 0.06, 0.07), steel, 0, 2.42, 0, g); p.rotation.y = k*Math.PI/2 + j*0.3 + 0.4; p.translateX(0.64); }
  });
  [-5.6, 5.6].forEach(z => {
    add(bx(0.12, 2.6, 2.0), steel, FX + 0.06, LY0 + 1.3, z);
    add(bx(0.06, 2.3, 0.85), clearGlass, FX + 0.14, LY0 + 1.2, z - 0.47);
    add(bx(0.06, 2.3, 0.85), clearGlass, FX + 0.14, LY0 + 1.2, z + 0.47);
    add(bx(0.08, 0.05, 0.6), alu, FX + 0.2, LY0 + 1.1, z - 0.47);
    add(bx(0.08, 0.05, 0.6), alu, FX + 0.2, LY0 + 1.1, z + 0.47);
    add(bx(0.2, 0.3, 0.3), paint(0x2e5fa8), FX + 0.02, LY0 + 0.9, z + 1.2);
  });
  // entrance canopy: glass roof on steel beams under the podium, tie rods up to the soffit
  const CX0 = FX, CX1 = FX + 2.6, CY = LY0 + 5.2;
  add(bx(CX1-CX0, 0.35, 10.4), steel, (CX0+CX1)/2, CY, 0);
  add(bx(CX1-CX0-0.3, 0.06, 10.0), lobbyGlass, (CX0+CX1)/2 + 0.05, CY + 0.2, 0);
  add(bx(0.4, 0.55, 10.6), alu, CX1, CY + 0.05, 0);
  [-4.6, -1.6, 1.6, 4.6].forEach(z => add(bx(CX1-CX0, 0.2, 0.25), aluD, (CX0+CX1)/2, CY - 0.27, z));
  [-4.6, 4.6, -1.6, 1.6].forEach(z => rod(CX1 - 0.3, CY + 0.2, z, CX1 - 0.3, PY0, z, 0.06, steel));
  for(let k=0;k<5;k++) add(cyl(0.15,0.15,0.04,10), ledW, CX0 + 0.5 + k*0.4, CY - 0.19, k%2 ? -3 : 3);
  add(bx(0.06, 0.22, 10.2), team, CX1 + 0.22, CY + 0.05, 0);

  // ================= TOWER SHAFT =================
  const SH = 14.5, SC = 3.5;
  let y = section(SH, SC, PY1, 30, 1.5, [1, 15]);             // main shaft, team bands at base and mid-height
  plate(oct(TX,TZ,SH-0.2,SC-0.1), y, y + 0.25, membrane, undefined, 0.02);
  y += 0.25;
  const ledge1 = y;
  y = section(SH-1.2, SC+1.0, y, 3, 1.55, []);
  plate(oct(TX,TZ,SH-1.4,SC+0.9), y, y + 0.25, membrane, undefined, 0.02);
  y += 0.25;
  const ledge2 = y;
  y = section(SH-2.5, SC+2.0, y, 3, 1.5, []);
  const roofY = y;
  plate(oct(TX,TZ,SH-2.7,SC+1.9), roofY, roofY + 0.2, membrane, undefined, 0.02);

  // glass guard rails and davit sockets on the two setback ledges
  [[SH,SC,ledge1],[SH-1.2,SC+1.0,ledge2]].forEach(([ho,co,ly]) => {
    const E = edges(oct(TX,TZ,ho-0.35,co-0.2));
    E.forEach(e => {
      onEdge(bx(e.L, 1.0, 0.04), clearGlass, e, e.L/2, 0, ly + 0.5);
      onEdge(bx(e.L, 0.08, 0.1), alu, e, e.L/2, 0, ly + 1.04);
      const n = Math.max(2, Math.round(e.L/2.5));
      for(let k=0;k<=n;k++) onEdge(bx(0.06, 1.05, 0.06), alu, e, k*e.L/n, 0, ly + 0.52);
    });
    E.forEach((e,i) => { if(i%2===0) [0.3,0.7].forEach(t => onEdge(cyl(0.12,0.15,0.4,8), aluD, e, t*e.L, -0.6, ly + 0.2)); });
  });

  // ================= CROWN =================
  const CRH = SH - 2.6, CRC = SC + 1.95;
  const CR0 = roofY + 0.2;
  // the screen top slopes up toward the street: 7.5 m at the back, 13.5 m at the front
  const ctop = x => CR0 + 7.5 + (x - (TX - CRH)) * (6/(2*CRH));
  const finLit = M(0xa8dde2, {roughness:0.2, emissive:new THREE.Color(0x3a8a96), emissiveIntensity:0.35});
  function tiltEdge(geoW, h, dpt, mat, e, t0, t1, d, ya, yb){
    const L = (t1 - t0), dy = yb - ya, m = onEdge(bx(Math.hypot(L, dy) * geoW, h, dpt), mat, e, (t0 + t1)/2, d, (ya + yb)/2);
    m.rotation.z = Math.atan2(dy, L); return m;
  }
  const CE = edges(oct(TX,TZ,CRH,CRC));
  CE.forEach((e,i) => {
    const xa = e.ax, xb = e.ax + e.ux*e.L, ta = ctop(xa), tb = ctop(xb);
    const nf = Math.round(e.L/0.6), w = e.L/nf;
    for(let k=0;k<nf;k++){
      const t = (k+0.5)*w, top = ctop(e.ax + e.ux*t) - 0.25, hh = top - (CR0 + 0.25);
      const fin = onEdge(bx(0.09, hh, 0.55), (k%2)? alu : finLit, e, t, -0.3, CR0 + 0.25 + hh/2); fin.rotation.y += 0.5;
    }
    onEdge(bx(e.L, 0.3, 0.7), aluD, e, e.L/2, -0.3, CR0 + 0.15);
    tiltEdge(1, 0.3, 0.7, aluD, e, 0, e.L, -0.3, ta - 0.15, tb - 0.15);
    tiltEdge(1, 0.12, 0.14, led, e, 0, e.L, 0.1, ta - 0.15, tb - 0.15);
    onEdge(bx(e.L, 0.12, 0.14), led, e, e.L/2, 0.1, CR0 + 0.4);
    if(i%2===0){                                                                       // team band on each side
      tiltEdge(1, 0.9, 0.12, team, e, 0.1*e.L, 0.9*e.L, 0.1, ctop(e.ax + e.ux*0.1*e.L) - 1.6, ctop(e.ax + e.ux*0.9*e.L) - 1.6);
      [0.1,0.9].forEach(t => onEdge(bx(0.14, 0.9, 0.12), aluD, e, t*e.L, 0.0, ctop(e.ax + e.ux*t*e.L) - 1.6));
    }
  });
  oct(TX,TZ,CRH,CRC).forEach(([x,z]) => {
    const H = ctop(x) - CR0;
    add(cyl(0.22,0.22,H,6), alu, x, CR0 + H/2, z);
    add(cyl(0.1,0.1,H-0.6,6), led, x + Math.sign(x-TX)*0.18, CR0 + H/2, z + Math.sign(z-TZ)*0.18);
  });

  // rooftop plant inside the screen
  const RY = CR0, PX = TX - 1.0;
  add(bx(10, 5.5, 8), plantGrey, PX, RY + 2.75, TZ);                                    // mechanical penthouse
  add(bx(10.2, 0.3, 8.2), plantD, PX, RY + 5.6, TZ);
  [-2, 2].forEach(z => add(bx(0.08, 2.2, 1.0), steel, PX + 5.04, RY + 1.1, TZ + z));   // penthouse doors
  for(let k=0;k<6;k++) add(bx(0.06, 0.6, 7.2), aluD, PX - 5.03, RY + 1.2 + k*0.7, TZ); // intake louvres
  for(let k=0;k<4;k++) [-1,1].forEach(s => add(bx(1.6, 1.0, 0.06), aluD, PX - 3 + k*2, RY + 3.5, TZ + s*4.03)); // side grilles
  // cooling towers
  [[7.0,-1.6],[7.0,2.4],[-8.6,-2.6],[-8.6,1.6],[7.0,6.2]].forEach(([x,z]) => {
    add(bx(2.6, 2.4, 2.6), plantGrey, x, RY + 1.2, z);
    for(let k=0;k<4;k++) add(bx(2.62, 0.06, 2.62), plantD, x, RY + 0.5 + k*0.5, z);
    add(cyl(1.0,1.1,0.7,16), plantD, x, RY + 2.75, z);
    add(cyl(0.15,0.15,0.2,8), dark, x, RY + 3.15, z);
    for(let k=0;k<3;k++){ const bl = add(bx(1.7, 0.03, 0.3), dark, x, RY + 3.05, z); bl.rotation.y = k*Math.PI/3; }
  });
  // supply ducts from the cooling plant into the penthouse
  [-1.6, 2.4].forEach(z => add(bx(1.9, 0.7, 0.7), plantD, 4.75, RY + 0.35, z));
  [-2.6, 1.6].forEach(z => add(bx(1.9, 0.7, 0.7), plantD, -6.75, RY + 0.35, z));
  add(bx(0.7, 0.7, 2.6), plantD, 7.0, RY + 0.35, 4.3);
  // exhaust stacks on the penthouse roof
  [-1.6, 0, 1.6].forEach(z => { add(cyl(0.25,0.25,3.2,10), steel, PX - 3.2, RY + 7.2, TZ + z); add(cyl(0.32,0.32,0.25,10), dark, PX - 3.2, RY + 8.9, TZ + z); });
  // building maintenance unit (window-washing gantry) on a rail track
  const BZ = TZ - 8.2;
  [-1.0, 1.0].forEach(dz => add(bx(10, 0.15, 0.2), steel, TX, RY + 0.075, BZ + dz*0.8));
  for(let k=0;k<6;k++) add(bx(0.3, 0.1, 2.0), plantD, TX - 4.5 + k*1.8, RY + 0.05, BZ);
  const BM = group(TX + 1.0, RY + 0.15, BZ);
  const bmuW = paint(0xd9d6cc);
  add(bx(2.6, 1.0, 2.4), bmuW, 0, 0.5, 0, BM);
  for(let k=0;k<4;k++) add(cyl(0.2,0.2,0.18,10), dark, -1.0 + (k%2)*2.0, 0.1, (k<2? -0.9: 0.9), BM).rotation.x = Math.PI/2;
  add(bx(0.7, 10.5, 0.7), bmuW, 0, 6.2, 0, BM);
  add(bx(0.5, 0.4, 0.5), aluD, 0, 3.5, 0, BM);
  add(bx(1.1, 0.9, 1.1), bmuW, 0, 11.6, 0, BM);
  add(bx(1.0, 0.55, 5.8), bmuW, 0, 11.6, -2.4, BM);
  add(bx(0.6, 0.5, 3.0), plantD, 0, 11.6, 2.0, BM);
  add(bx(0.4, 0.4, 0.4), team, 0, 12.15, 0, BM);
  add(bx(0.8, 0.6, 0.8), aluD, 0, 11.1, -4.9, BM);
  [-0.9, 0.9].forEach(dx => rod(TX + 1.0 + dx*0.3, RY + 0.15 + 10.8, BZ - 4.9, TX + 1.0 + dx*1.4, RY + 0.15 + 6.1, BZ - 4.9, 0.03, dark, 4));
  add(bx(3.4, 0.25, 0.9), aluD, 0, 6.0, -4.9, BM);
  add(bx(3.4, 0.08, 0.9), alu, 0, 7.0, -4.9, BM);
  [-1.65, 1.65].forEach(dx => add(bx(0.08, 1.0, 0.9), alu, dx, 6.55, -4.9, BM));
  // spire on the penthouse
  const SY = RY + 5.75;
  add(bx(2.6, 1.0, 2.6), plantD, PX, SY + 0.5, TZ);
  add(cyl(0.75,0.95,9.0,12), alu, PX, SY + 5.5, TZ);
  add(cyl(0.4,0.65,8.5,12), alu, PX, SY + 14.25, TZ);
  add(cyl(0.08,0.32,4.0,8), alu, PX, SY + 20.5, TZ);
  [SY + 3, SY + 6, SY + 9.6].forEach((yy,k) => add(cyl(1.0-k*0.08,1.0-k*0.08,0.25,12), aluD, PX, yy, TZ));
  [SY + 10.2, SY + 14.0, SY + 18.0].forEach((yy,k) => add(cyl(0.7-k*0.1,0.7-k*0.1,0.2,12), led, PX, yy, TZ));
  add(new THREE.SphereGeometry(0.22, 8, 6), redLight, PX, SY + 22.55, TZ);
  [0,1,2,3].forEach(k => {
    const a = k*Math.PI/2, x = PX + Math.cos(a)*0.9, z = TZ + Math.sin(a)*0.9;
    rod(PX + Math.cos(a)*0.55, SY + 9.8, TZ + Math.sin(a)*0.55, x, SY + 9.8, z, 0.05, steel, 4);
    add(new THREE.SphereGeometry(0.16, 8, 6), redLight, x, SY + 9.95, z);
  });
  // penthouse roof: access hatch, satellite dish, edge rail, antennas
  add(bx(1.0, 0.4, 1.0), plantGrey, PX - 4.0, SY + 0.2, TZ + 2.6);
  add(cyl(0.12,0.12,0.9,8), steel, PX + 3.0, SY + 0.45, TZ - 2.6);
  const dish = add(new THREE.SphereGeometry(0.7, 12, 6, 0, Math.PI*2, 0, Math.PI*0.35), plantGrey, PX + 3.0, SY + 1.1, TZ - 2.6); dish.rotation.z = 1.0;
  [-1,1].forEach(s => { add(bx(10, 0.05, 0.05), aluD, PX, SY + 1.0, TZ + s*3.95); add(bx(0.05, 0.05, 8.0), aluD, PX + s*4.95, SY + 1.0, TZ); });
  for(let k=0;k<8;k++) [-1,1].forEach(s => add(bx(0.05, 1.0, 0.05), aluD, PX - 4.9 + k*1.4, SY + 0.5, TZ + s*3.95));
  [[3.5,3.0],[-4.4,-3.0],[1.0,3.0]].forEach(([dx,dz]) => { add(cyl(0.15,0.2,0.3,8), dark, PX + dx, SY + 0.15, TZ + dz); add(cyl(0.04,0.04,3.0,6), steel, PX + dx, SY + 1.8, TZ + dz); });
}});
