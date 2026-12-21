registerVehicle({ id:'aa-heavy', name:'Heavy AA encampment', nation:'United States', role:'Fixed 120 mm anti-aircraft gun position', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const V3 = THREE.Vector3, PI = Math.PI;
  let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const jit = a => (rnd() - 0.5) * 2 * a;

  // ---------------- materials ----------------
  const dirt    = paint(0x8a7656);
  const dirtD   = M(0x6c5b42);
  const gravel  = paint(0x9b958a);
  const conc    = paint(0xa9a69e);
  const concD   = M(0x7f7c75);
  const hesco   = paint(0xb7a37a);
  const wireM   = M(0x7a7e7b, {roughness:0.6});
  const bagA    = paint(0x9c8d62), bagB = paint(0x8f8358), bagC = paint(0xa59870);
  const od      = paint(0x4b5534);   // CARC green 383-ish
  const odD     = paint(0x3a4229);
  const odL     = paint(0x5e6843);
  const crateM  = paint(0x5f5f37);
  const wood    = paint(0x8a6d48);
  const stencil = M(0xd8cf9a);
  const white   = M(0xe9e7df);
  const net1    = paint(0x5d6440), net2 = M(0x48502f), net3 = M(0x776c48);
  const ocp     = paint(0x8b8466), coy = M(0x76664a), skin1 = M(0xc79a78), skin2 = M(0x8d6247);
  const radome  = M(0xb9bdb2);
  const fence   = M(0x8d918f, {roughness:0.55, metalness:0.2});
  const fenceGl = M(0x9aa09f, {transparent:true, opacity:0.2, side:THREE.DoubleSide, depthWrite:false});
  const netSide = M(0x5d6440, {side:THREE.DoubleSide});
  const black = mats.dark, steel = mats.steel, brass = mats.brass, rubber = mats.rubber;

  // ---------------- helpers ----------------
  function beam(a, b, r, mat, seg = 6, parent){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  function wire(a, b, t, mat, parent){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(L, t, t), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(1,0,0), d.normalize());
    return m;
  }
  const rx = (m, a) => (m.rotation.x = a, m), ry = (m, a) => (m.rotation.y = a, m), rz = (m, a) => (m.rotation.z = a, m);
  const bagMats = [bagA, bagB, bagC];
  function bag(x, y, z, a, parent){
    const m = add(box(0.54 + jit(0.03), 0.15, 0.3 + jit(0.02), 0.06), bagMats[(rnd()*3)|0], x, y + 0.075, z, parent);
    m.rotation.y = a + jit(0.06); m.rotation.z = jit(0.03);
    return m;
  }
  // straight sandbag wall, bags laid along the line, courses staggered
  function bagLine(x0, z0, x1, z1, courses, y0 = 0.1, parent){
    const dx = x1-x0, dz = z1-z0, L = Math.hypot(dx, dz), a = -Math.atan2(dz, dx);
    const n = Math.max(1, Math.round(L / 0.55));
    for(let c = 0; c < courses; c++){
      const off = (c % 2) ? 0.5 : 0, cnt = n - ((c % 2) ? 1 : 0);
      for(let i = 0; i < cnt; i++){
        const t = (i + 0.5 + off) / n;
        bag(x0 + dx*t, y0 + c*0.142, z0 + dz*t, a, parent);
      }
    }
  }
  function bagRing(cx, cz, r, courses, gapA = null, gapW = 0, y0 = 0.1){
    const n = Math.max(6, Math.round(2*PI*r / 0.55));
    for(let c = 0; c < courses; c++) for(let i = 0; i < n; i++){
      const a = (i + (c % 2) * 0.5) / n * 2*PI;
      if(gapA !== null){ let d = Math.abs(((a - gapA + 3*PI) % (2*PI)) - PI); if(d < gapW) continue; }
      bag(cx + Math.cos(a)*r, y0 + c*0.142, cz + Math.sin(a)*r, -a + PI/2);
    }
  }
  function flatCable(pts, y = 0.1){
    for(let i = 0; i + 1 < pts.length; i++){
      const [ax, az] = pts[i], [bx, bz] = pts[i+1];
      const L = Math.hypot(bx-ax, bz-az) + 0.05;
      const m = add(new THREE.BoxGeometry(L, 0.04, 0.05), black, (ax+bx)/2, y + 0.02, (az+bz)/2);
      m.rotation.y = -Math.atan2(bz-az, bx-ax);
    }
  }

  // ---------------- lot ----------------
  add(box(20, 0.1, 20, 0.03), dirt, 0, 0.05, 0).name = 'lot';
  const C = {x: 0.8, z: 1.2};                         // gun pit centre
  // gravel road from the gate to the pit opening, with tyre ruts
  add(box(5.4, 0.03, 4.4, 0.01), gravel, 7.3, 0.115, 1.2);
  [-0.85, 0.85].forEach(dz => add(new THREE.BoxGeometry(5.3, 0.012, 0.32), dirtD, 7.3, 0.135, 1.2 + dz));
  // gravel pads under the radar, generator and bunker
  add(box(5.8, 0.025, 3.2, 0.01), gravel, 5.8, 0.112, -7.3);
  add(box(3.0, 0.025, 1.8, 0.01), gravel, -7.3, 0.112, -2.8);
  add(box(6.4, 0.025, 3.8, 0.01), gravel, -6.0, 0.112, -7.2);
  // concrete gun pad
  add(cyl(3.95, 3.95, 0.1, 32), conc, C.x, 0.15, C.z);
  for(let i = 0; i < 4; i++){ const j = add(new THREE.BoxGeometry(7.6, 0.012, 0.04), concD, C.x, 0.204, C.z); j.rotation.y = PI/4 + i*PI/4 + PI/8; }
  // dirt clods and rocks
  for(let i = 0; i < 26; i++){
    const x = jit(9.2), z = jit(9.2);
    if(Math.hypot(x - C.x, z - C.z) < 5.6) continue;
    const r = add(new THREE.DodecahedronGeometry(0.08 + rnd()*0.12, 0), dirtD, x, 0.1, z);
    r.scale.y = 0.5; r.rotation.y = rnd()*PI;
  }

  // ---------------- HESCO revetment ring ----------------
  const RN = 27, RR = 4.72;
  for(let k = 0; k < RN; k++){
    if(k === 0 || k === 1 || k === RN-1) continue;      // opening toward the gate (+X)
    const a = k / RN * 2*PI;
    const g = group(C.x + Math.cos(a)*RR, 0.1, C.z + Math.sin(a)*RR); g.rotation.y = -a;
    add(box(1.02, 1.37, 1.06, 0.05), hesco, 0, 0.685, 0, g);
    // weld-mesh frame: corner posts, horizontal wires (outer and inner face), top rim
    [-1, 1].forEach(f => {
      [-0.53, 0.53].forEach(zz => add(new THREE.BoxGeometry(0.03, 1.4, 0.03), wireM, f*0.51, 0.7, zz, g));
      [0.3, 0.62, 0.94].forEach(y => add(new THREE.BoxGeometry(0.02, 0.02, 1.06), wireM, f*0.515, y, 0, g));
      add(new THREE.BoxGeometry(0.03, 0.03, 1.08), wireM, f*0.5, 1.385, 0, g);
    });
    // team band on the outer face (segmented, one per cell)
    add(new THREE.BoxGeometry(0.02, 0.24, 0.92), team, 0.525, 1.13, 0, g);
    // sandbag capping
    [-0.25, 0.25].forEach(zz => { const b = bag(0.12, 1.37, zz, PI/2, g); b.position.x = jit(0.08); });
  }

  // ---------------- 120 mm gun ----------------
  const Lc = group(C.x, 0.2, C.z);                    // lower carriage, on the pad
  add(cyl(1.05, 1.25, 0.62, 8), od, 0, 0.46, 0, Lc);
  add(cyl(1.3, 1.3, 0.08, 16), steel, 0, 0.78, 0, Lc);              // traverse ring
  add(box(0.6, 0.45, 0.5), odD, 0.85, 0.48, 0.75, Lc);              // hydraulic power unit
  add(box(0.4, 0.3, 0.35), odD, -0.9, 0.45, -0.7, Lc);              // traverse motor
  beam([0.85, 0.3, 1.0], [2.2, 0.03, 2.5], 0.03, black, 5, Lc);     // power lead to ground
  for(let k = 0; k < 4; k++){
    const lg = group(0, 0, 0, Lc); lg.rotation.y = k * PI/2;
    extrude([[0.8,0.2],[3.25,0.3],[3.25,0.52],[0.8,0.72]], 0.34, od, 0, lg, 0.03);
    [1.6, 2.3].forEach(x => [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.06, 0.2, 0.02), odD, x, 0.43 - (x-1.6)*0.05, s*0.18, lg)));
    rx(add(cyl(0.09, 0.09, 0.46, 8), steel, 1.15, 0.47, 0, lg), PI/2);   // hinge pin
    add(cyl(0.12, 0.12, 0.26, 8), odD, 3.05, 0.5, 0, lg);              // jack housing
    add(cyl(0.065, 0.065, 0.86, 6), steel, 3.05, 0.47, 0, lg);         // jack screw
    add(box(0.32, 0.04, 0.04), steel, 3.05, 0.88, 0, lg);              // crank
    add(cyl(0.3, 0.34, 0.08, 10), steel, 3.05, 0.04, 0, lg);           // jack pad
    [0, 2.1, 4.2].forEach(t => add(cyl(0.03, 0.03, 0.08, 5), black, 3.05 + Math.cos(t)*0.38, 0.04, Math.sin(t)*0.38, lg));
  }
  const U = group(0, 0.82, 0, Lc); U.rotation.y = 0.75;            // upper carriage, traversed
  ry(add(cyl(2.3, 2.3, 0.12, 8), odD, 0, 0.06, 0, U), PI/8);       // loader platform / deck
  for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.03, 0.01, 3.6), black, -1.6 + i*0.8, 0.125, 0, U);  // deck plate seams
  // side frames (cheeks)
  [-1, 1].forEach(s => {
    extrude([[-1.1,0.12],[1.35,0.12],[0.95,2.7],[0.65,3.2],[-0.05,3.2],[-0.35,2.7],[-0.95,1.0]], 0.18, od, s*0.68, U, 0.03);
    [[-0.5,0.95],[0.3,1.6],[0.9,0.7]].forEach(([x,h]) => add(new THREE.BoxGeometry(0.08, h, 0.05), odD, x, 0.12 + h/2, s*0.79, U));
    rx(add(cyl(0.23, 0.23, 0.06, 10), steel, 0.3, 2.9, s*0.8, U), PI/2);   // trunnion caps
    // equilibrator
    beam([1.05, 0.6, s*0.86], [0.45, 2.45, s*0.86], 0.09, odL, 8, U);
    beam([0.55, 2.1, s*0.86], [0.38, 2.65, s*0.86], 0.04, steel, 6, U);
    // handwheel + gearbox
    add(box(0.22, 0.22, 0.12), odD, 0.0, 1.5, s*0.83, U);
    rx(add(cyl(0.03, 0.03, 0.22, 6), steel, 0.0, 1.5, s*0.98, U), PI/2);
    add(new THREE.TorusGeometry(0.18, 0.025, 4, 12), steel, 0.0, 1.5, s*1.07, U);
    [0, PI/3, 2*PI/3].forEach(t => rz(add(new THREE.BoxGeometry(0.34, 0.02, 0.02), steel, 0, 1.5, s*1.07, U), t));
    add(cyl(0.02, 0.02, 0.1, 5), black, 0.16, 1.5, s*1.12, U).rotation.x = PI/2;
    // layer's seat
    add(cyl(0.035, 0.035, 0.55, 6), steel, -0.45, 0.39, s*1.1, U);
    add(box(0.36, 0.06, 0.34), black, -0.45, 0.68, s*1.1, U);
    add(box(0.05, 0.4, 0.3), black, -0.62, 0.88, s*1.1, U);
  });
  rx(add(cyl(0.16, 0.16, 1.75, 10), steel, 0.3, 2.9, 0, U), PI/2);        // trunnion pin
  // sight on the left cheek
  add(box(0.4, 0.22, 0.18), odD, 0.25, 2.4, -0.88, U);
  rz(add(cyl(0.05, 0.05, 0.18, 8), black, 0.0, 2.4, -0.88, U), PI/2);
  add(box(0.05, 0.14, 0.14), mats.glass, 0.47, 2.42, -0.88, U);
  // elevation pinion housing on the right cheek's inside
  add(box(0.26, 0.26, 0.25), odD, 0.52, 1.67, 0.46, U);
  // armoured shield: sloped front plate + side wings
  extrude([[1.6,0.12],[1.74,0.12],[1.4,2.5],[1.26,2.5]], 3.0, od, 0, U, 0.03);
  [-1, 1].forEach(s => {
    extrude([[-0.7,0.12],[1.66,0.12],[1.34,2.5],[-0.7,1.85]], 0.1, od, s*1.45, U, 0.02);
    // team band along the wing, parallel to its sloped top
    [[-0.15, 1.66], [0.86, 1.98]].forEach(([x, y]) => rz(add(new THREE.BoxGeometry(0.98, 0.24, 0.02), team, x, y, s*1.51, U), 0.31));
    // rim bolts
    for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.06, 0.06, 0.03), odD, -0.55 + i*0.5, 0.35, s*1.51, U);
  });
  for(let i = 0; i < 8; i++){
    const z = -1.3 + i*0.37;
    add(new THREE.BoxGeometry(0.03, 0.06, 0.06), odD, 1.72, 0.4, z, U);
    add(new THREE.BoxGeometry(0.03, 0.06, 0.06), odD, 1.44, 2.32, z, U);
  }
  [-0.6, 0.6].forEach(z => rz(add(new THREE.BoxGeometry(0.04, 0.08, 0.4), black, 1.48, 1.95, z, U), 0.136));  // vision slots
  add(box(0.06, 0.08, 3.0), odD, 1.33, 2.52, 0, U);                // top lip
  // fire-control computer + fuse setter on the deck
  add(box(0.45, 0.6, 0.38), odL, 1.05, 0.42, 1.0, U);
  add(box(0.02, 0.24, 0.26), black, 1.05, 0.55, 0.8, U);
  add(cyl(0.06, 0.08, 0.75, 8), steel, -1.65, 0.5, 0.1, U);         // fuse setter pedestal
  add(box(0.42, 0.42, 0.42), odL, -1.65, 1.05, 0.1, U);
  rz(add(cyl(0.1, 0.1, 0.1, 10), black, -1.42, 1.05, 0.1, U), PI/2);  // nose cup
  add(box(0.04, 0.14, 0.24), mats.lamp, -1.88, 1.12, 0.1, U);       // display
  beam([-1.65, 0.85, 0.1], [-0.2, 0.3, 0.6], 0.02, black, 4, U);   // cable
  // ready rack of three rounds on the deck
  add(box(0.3, 0.06, 0.8), steel, -1.3, 0.15, -1.15, U);
  [-0.38, 0.38].forEach(dz => add(box(0.06, 1.0, 0.06), steel, -1.42, 0.65, -1.15 + dz, U));
  add(box(0.06, 0.06, 0.82), steel, -1.42, 1.0, -1.15, U);
  [-0.25, 0, 0.25].forEach(dz => {
    const z = -1.15 + dz;
    add(cyl(0.075, 0.075, 0.7, 10), brass, -1.3, 0.53, z, U);
    add(cyl(0.06, 0.06, 0.25, 10), odL, -1.3, 1.0, z, U);
    add(cyl(0.012, 0.06, 0.22, 10), odL, -1.3, 1.235, z, U);
  });
  // safety railing around the rear of the deck, with a gap for the steps
  const rp = [110, 135, 158, 202, 225, 250].map(d => [Math.cos(d*PI/180)*2.05, Math.sin(d*PI/180)*2.05]);
  rp.forEach(([x, z]) => add(cyl(0.025, 0.025, 1.0, 5), steel, x, 0.62, z, U));
  for(let i = 0; i + 1 < rp.length; i++){ if(i === 2) continue;
    [1.1, 0.65].forEach(y => beam([rp[i][0], y, rp[i][1]], [rp[i+1][0], y, rp[i+1][1]], 0.022, steel, 5, U)); }
  // steps down from the deck
  [-1, 1].forEach(s => beam([-2.05, 0.06, s*0.38], [-2.85, -0.8, s*0.38], 0.03, steel, 5, U));
  [0.33, 0.66].forEach(t => add(box(0.28, 0.04, 0.8), odD, -2.05 - 0.8*t, 0.06 - 0.86*t, 0, U));

  // elevated mass: cradle, breech, barrel
  const E = group(0.3, 2.9, 0, U); E.rotation.z = PI/3;            // 60 degrees elevation
  add(box(2.7, 0.5, 0.9), od, -0.15, 0, 0, E);                       // cradle
  [-0.3, 0.3].forEach(z => add(box(2.5, 0.08, 0.16), odD, -0.15, 0.27, z, E));
  add(box(0.7, 0.72, 0.72), steel, -1.55, 0, 0, E);                 // breech ring
  add(box(0.26, 0.5, 0.5), black, -1.97, 0, 0, E);                  // breech block
  rz(add(box(0.6, 0.06, 0.06), steel, -1.55, -0.2, 0.4, E), 0.4);   // operating lever
  add(box(0.18, 0.18, 0.1), odD, -1.35, 0.25, 0.4, E);
  rz(add(cyl(0.105, 0.15, 7.65, 12), steel, 2.575, 0, 0, E), -PI/2); // barrel
  rz(add(cyl(0.175, 0.175, 1.6, 12), steel, 2.0, 0, 0, E), -PI/2);   // jacket
  [3.4, 4.3].forEach(x => rz(add(cyl(0.155, 0.155, 0.09, 12), black, x, 0, 0, E), -PI/2));
  rz(add(cyl(0.155, 0.14, 0.7, 12), steel, 5.1, 0, 0, E), -PI/2);    // bore evacuator
  add(box(0.65, 0.32, 0.32, 0.03), steel, 6.6, 0, 0, E);            // muzzle brake
  [6.4, 6.6, 6.8].forEach(x => [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.11, 0.2, 0.02), black, x, 0, s*0.165, E)));
  rz(add(cyl(0.12, 0.12, 0.06, 12), black, 6.94, 0, 0, E), -PI/2);
  // recoil / recuperator cylinders and the yoke that ties them to the barrel
  [-0.24, 0.24].forEach(z => {
    rz(add(cyl(0.085, 0.085, 3.4, 10), odL, 0.2, 0.38, z, E), -PI/2);
    rz(add(cyl(0.095, 0.095, 0.07, 10), black, 1.9, 0.38, z, E), -PI/2);
  });
  rz(add(cyl(0.1, 0.1, 3.2, 10), odL, 0.1, -0.36, 0, E), -PI/2);
  add(box(0.14, 0.96, 0.62), odD, 2.0, 0, 0, E);                    // yoke
  // elevating arc and its spokes
  const arc = add(new THREE.TorusGeometry(1.15, 0.06, 4, 14, PI/3), odD, 0, 0, 0.36, E); arc.rotation.z = -5*PI/6;
  beam([0, -0.24, 0.36], [0, -1.15, 0.36], 0.05, odD, 6, E);
  beam([-0.8, -0.24, 0.36], [-0.99, -0.57, 0.36], 0.05, odD, 6, E);

  // spent cases and crates on the pad
  for(let i = 0; i < 7; i++){
    const a = 2.0 + jit(0.35), r = 2.8 + rnd()*0.7;
    const c = add(cyl(0.075, 0.075, 0.7, 8), brass, C.x + Math.cos(a)*r, 0.275, C.z + Math.sin(a)*r);
    c.rotation.z = PI/2; c.rotation.y = rnd()*PI;
  }
  function crate(x, y, z, a, parent){
    const g = group(x, y, z, parent); g.rotation.y = a;
    add(box(1.25, 0.28, 0.33, 0.025), crateM, 0, 0.14, 0, g);
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.03, 0.06, 0.16), black, s*0.635, 0.17, 0, g));
    add(new THREE.BoxGeometry(0.5, 0.06, 0.005), stencil, 0.1, 0.15, 0.166, g);
    add(new THREE.BoxGeometry(0.04, 0.29, 0.34), odD, -0.4, 0.14, 0, g);
    add(new THREE.BoxGeometry(0.04, 0.29, 0.34), odD, 0.4, 0.14, 0, g);
    return g;
  }
  function pallet(x, z, a){
    const g = group(x, 0.1, z); g.rotation.y = a;
    [-0.5, 0, 0.5].forEach(zz => add(new THREE.BoxGeometry(1.3, 0.1, 0.12), wood, 0, 0.05, zz, g));
    for(let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.16, 0.025, 1.14), wood, -0.55 + i*0.22, 0.112, 0, g);
    return g;
  }
  // small stack of crates beside the gun
  { const a = 1.92, r = 3.45, x = C.x + Math.cos(a)*r, z = C.z + Math.sin(a)*r;
    crate(x, 0.2, z, -a, undefined); crate(x + 0.06, 0.48, z + 0.03, -a + 0.08, undefined); crate(x + 0.32, 0.2, z - 0.1, -a, undefined); }
  // ready-ammunition lockers against the inner wall
  [215, 245].forEach(d => {
    const a = d*PI/180, g = group(C.x + Math.cos(a)*3.5, 0.2, C.z + Math.sin(a)*3.5); g.rotation.y = -a + PI/2;
    [-0.45, 0.45].forEach(x => add(box(0.12, 0.08, 0.66), black, x, 0.04, 0, g));
    add(box(1.25, 0.72, 0.62, 0.03), od, 0, 0.44, 0, g);
    add(box(1.28, 0.08, 0.66, 0.02), odD, 0, 0.82, 0, g);        // lid
    [-0.35, 0.35].forEach(x => { add(new THREE.BoxGeometry(0.12, 0.08, 0.03), steel, x, 0.72, -0.325, g); add(new THREE.BoxGeometry(0.1, 0.05, 0.05), steel, x, 0.83, 0.33, g); });
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.04, 0.05, 0.25), steel, s*0.645, 0.6, 0, g));
    add(new THREE.BoxGeometry(0.6, 0.12, 0.005), stencil, 0, 0.5, -0.312, g);
    add(new THREE.BoxGeometry(0.06, 0.1, 0.005), mats.red, 0.45, 0.5, -0.312, g);
  });


  // ---------------- perimeter: chain-link fence topped with concertina wire ----------------
  const F = 9.6, FY0 = 0.18, FY1 = 2.1;
  const postKeys = new Set();
  function post(x, z, heavy){
    const k = x.toFixed(2) + ',' + z.toFixed(2); if(postKeys.has(k)) return; postKeys.add(k);
    const r = heavy ? 0.065 : 0.04, h = heavy ? 2.3 : 2.05;
    add(cyl(r, r, h, 8), fence, x, 0.1 + h/2, z);
    add(new THREE.SphereGeometry(r*1.2, 8, 4, 0, 2*PI, 0, PI/2), fence, x, 0.1 + h, z);
    add(cyl(r*2.4, r*2.6, 0.06, 8), concD, x, 0.13, z);
  }
  function meshPanel(sx, sz, ux, uz, Ls, y0, y1, s){
    const H = y1 - y0, P = (u, v) => [sx + ux*u, y0 + v, sz + uz*u];
    for(let c = -Ls + s*0.5; c < H; c += s){ const u0 = Math.max(0, -c), u1 = Math.min(Ls, H - c); if(u1 - u0 > 0.06) wire(P(u0, u0 + c), P(u1, u1 + c), 0.014, fence); }
    for(let c = s*0.5; c < Ls + H; c += s){ const u0 = Math.max(0, c - H), u1 = Math.min(Ls, c); if(u1 - u0 > 0.06) wire(P(u0, c - u0), P(u1, c - u1), 0.014, fence); }
    const pn = add(new THREE.BoxGeometry(Ls, H, 0.01), fenceGl, sx + ux*Ls/2, y0 + H/2, sz + uz*Ls/2); pn.rotation.y = -Math.atan2(uz, ux);
  }
  function fenceRun(ax, az, bx, bz){
    const L = Math.hypot(bx-ax, bz-az), n = Math.ceil(L / 2.6), ux = (bx-ax)/L, uz = (bz-az)/L, Ls = L/n;
    for(let i = 0; i <= n; i++) post(ax + ux*Ls*i, az + uz*Ls*i, i === 0 || i === n);
    beam([ax, FY1, az], [bx, FY1, bz], 0.024, fence, 5);                     // top rail
    wire([ax, FY0, az], [bx, FY0, bz], 0.016, fence);                        // bottom tension wire
    for(let i = 0; i < n; i++) meshPanel(ax + ux*Ls*i, az + uz*Ls*i, ux, uz, Ls, FY0, FY1, 0.62);
    // concertina coils resting on the top rail
    const cnt = Math.floor(L / 0.24), base = Math.abs(ux) > 0.5 ? PI/2 : 0;
    for(let i = 0; i < cnt; i++){
      const t = (i + 0.5) / cnt * L;
      const c = add(new THREE.TorusGeometry(0.27, 0.011, 3, 12), wireM, ax + ux*t, FY1 + 0.26, az + uz*t);
      c.rotation.set(jit(0.12), base + ((i % 2) ? 0.32 : -0.32), 0);
    }
  }
  fenceRun(-F, -F, F, -F);
  fenceRun(-F, F, F, F);
  fenceRun(-F, -F, -F, F);
  fenceRun(F, -F, F, -0.8);
  fenceRun(F, 3.2, F, F);
  // vehicle gate: two braced leaves, hinges, latch and a blank warning sign
  [[-0.73, 1.17], [1.23, 3.13]].forEach(([z0, z1], li) => {
    const y0 = 0.22, y1 = 2.05;
    [[z0, y0, z1, y0], [z0, y1, z1, y1]].forEach(([a, b, c, d]) => beam([F, b, a], [F, d, c], 0.03, fence, 6));
    [z0, z1].forEach(z => beam([F, y0, z], [F, y1, z], 0.03, fence, 6));
    beam([F, y0, li ? z1 : z0], [F, y1, li ? z0 : z1], 0.022, fence, 5);
    meshPanel(F, z0, 0, 1, z1 - z0, y0, y1, 0.7);
    const hz = li ? z1 + 0.04 : z0 - 0.04;
    [0.5, 1.75].forEach(y => add(new THREE.BoxGeometry(0.1, 0.1, 0.12), steel, F, y, hz));
  });
  add(new THREE.BoxGeometry(0.06, 0.12, 0.16), steel, F, 1.1, 1.2);
  add(cyl(0.015, 0.015, 0.9, 4), steel, F + 0.05, 0.6, 1.1);
  add(box(0.04, 0.6, 0.9, 0.01), white, F + 0.05, 1.35, 0.25);
  add(new THREE.BoxGeometry(0.045, 0.16, 0.9), mats.red, F + 0.055, 1.57, 0.25);
  add(new THREE.BoxGeometry(0.045, 0.05, 0.6), M(0x333333), F + 0.055, 1.3, 0.25);
  add(new THREE.BoxGeometry(0.045, 0.05, 0.45), M(0x333333), F + 0.055, 1.18, 0.25);

  // ---------------- soldiers ----------------
  function soldier(x, y, z, a, o = {}, parent){
    const g = group(x, y, z, parent); g.rotation.y = a;
    const sk = o.dark ? skin2 : skin1;
    [-0.1, 0.1].forEach(zz => {
      add(box(0.28, 0.12, 0.13, 0.02), coy, 0.04, 0.06, zz, g);
      add(box(0.16, 0.8, 0.15, 0.03), ocp, 0, 0.52, zz, g);
    });
    add(box(0.22, 0.18, 0.36, 0.03), ocp, 0, 0.95, 0, g);
    add(box(0.24, 0.56, 0.4, 0.04), ocp, 0, 1.3, 0, g);
    add(box(0.32, 0.4, 0.44, 0.04), coy, 0, 1.33, 0, g);
    [-0.12, 0, 0.12].forEach(zz => add(box(0.07, 0.11, 0.09, 0.01), coy, 0.18, 1.22, zz, g));
    [-1, 1].forEach(s => {
      add(box(0.13, 0.6, 0.12, 0.03), ocp, 0.02, 1.27, s*0.27, g);
      add(box(0.09, 0.1, 0.09, 0.01), sk, 0.03, 0.93, s*0.28, g);
    });
    add(box(0.19, 0.24, 0.19, 0.03), sk, 0, 1.69, 0, g);
    add(new THREE.SphereGeometry(0.15, 8, 4, 0, 2*PI, 0, PI/2), coy, 0, 1.75, 0, g).scale.set(1.08, 0.95, 1);
    add(box(0.05, 0.05, 0.08, 0.01), black, 0.15, 1.82, 0, g);
    if(o.rifle) rz(add(box(0.85, 0.07, 0.05, 0.01), black, 0.22, 1.25, 0.06, g), 0.6);
    return g;
  }
  soldier(-1.0, 0.12, 0.95, -0.3, {}, U);
  soldier(-0.95, 0.12, -0.6, 0.2, {dark:true}, U);
  { const a = 230*PI/180; soldier(C.x + Math.cos(a)*2.85, 0.2, C.z + Math.sin(a)*2.85, a + PI, {}); }

  // ---------------- command bunker: sandbagged modular shelter ----------------
  { const bx = -6.0, bz = -7.2, Lx = 5.2, Wz = 2.4, H = 2.6;
    const g = group(bx, 0.1, bz);
    add(box(Lx, H, Wz, 0.05), od, 0, H/2, 0, g);
    [-1, 1].forEach(s => {
      for(let i = 0; i < 17; i++){ const x = -2.4 + i*0.3; if(s > 0 && x > 0.6 && x < 1.8) continue; add(new THREE.BoxGeometry(0.08, 1.35, 0.04), odD, x, 1.85, s*(Wz/2 + 0.01), g); }
      const bands = s > 0 ? [[-2.0, 1.0], [-0.9, 1.0], [0.15, 0.85], [2.15, 0.65]] : [[-1.95, 1.1], [-0.65, 1.1], [0.65, 1.1], [1.95, 1.1]];
      bands.forEach(([x, w]) => add(new THREE.BoxGeometry(w, 0.26, 0.03), team, x, 2.05, s*(Wz/2 + 0.045), g));
      [-1, 1].forEach(e => [0.07, H - 0.07].forEach(y => add(box(0.18, 0.13, 0.18, 0.02), odD, e*(Lx/2 - 0.06), y, s*(Wz/2 - 0.06), g)));
    });
    // door, step, light, sign
    add(box(0.92, 2.02, 0.08, 0.02), odD, 1.2, 1.06, Wz/2 + 0.02, g);
    add(box(0.76, 1.86, 0.04, 0.01), odL, 1.2, 1.06, Wz/2 + 0.06, g);
    add(new THREE.BoxGeometry(0.05, 0.05, 0.12), steel, 0.92, 1.05, Wz/2 + 0.12, g);
    add(box(1.2, 0.12, 0.55, 0.02), conc, 1.2, 0.06, Wz/2 + 0.3, g);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.25), steel, 1.2, 2.3, Wz/2 + 0.12, g);
    add(box(0.22, 0.12, 0.14, 0.02), mats.lamp, 1.2, 2.25, Wz/2 + 0.24, g);
    add(box(0.5, 0.36, 0.02, 0.005), white, 0.3, 1.55, Wz/2 + 0.04, g);
    add(new THREE.BoxGeometry(0.5, 0.08, 0.025), mats.red, 0.3, 1.69, Wz/2 + 0.045, g);
    // environmental control unit on the west end
    add(box(0.55, 0.75, 1.0, 0.03), odL, -Lx/2 - 0.275, 1.78, 0.3, g);
    for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.02, 0.05, 0.8), black, -Lx/2 - 0.56, 1.55 + i*0.12, 0.3, g);
    [-0.1, 0.7].forEach(z => add(new THREE.BoxGeometry(0.5, 0.06, 0.06), steel, -Lx/2 - 0.25, 1.38, z, g));
    // sandbagged roof
    for(let i = 0; i < 9; i++) for(let j = 0; j < 7; j++) bag(-2.3 + i*0.575 + (j % 2)*0.1, H, -0.9 + j*0.3, 0, g);
    // antennas and satellite terminal on the roof
    add(cyl(0.045, 0.05, 4.4, 6), steel, -1.8, H + 2.2, -0.6, g);
    add(cyl(0.12, 0.14, 0.2, 6), odD, -1.8, H + 0.18, -0.6, g);
    [0, 2.1, 4.2].forEach(t => {
      beam([-1.8, H + 4.3, -0.6], [-1.8 + Math.cos(t)*0.75, H + 3.75, -0.6 + Math.sin(t)*0.75], 0.015, steel, 4, g);
      beam([-1.8, H + 2.8, -0.6], [-1.8 + Math.cos(t + 0.5)*1.05, H + 0.12, -0.6 + Math.sin(t + 0.5)*0.85], 0.006, black, 3, g);
    });
    [[1.9, -0.85], [2.3, 0.6]].forEach(([x, z]) => { add(cyl(0.06, 0.08, 0.16, 6), black, x, H + 0.2, z, g); add(cyl(0.008, 0.02, 2.4, 4), black, x, H + 1.48, z, g); });
    [[0, 0.95], [-0.5, 0.95], [-0.25, 0.55]].forEach(([dx, dz]) => beam([0.3 + dx*0.6, H + 0.14, -0.2 + dz - 0.7], [0.3, H + 0.75, -0.2], 0.02, steel, 4, g));
    const dg = new THREE.SphereGeometry(0.9, 12, 3, 0, 2*PI, 0, 0.6); dg.rotateX(PI); dg.translate(0, 0.9, 0);
    const dish = add(dg, M(0xc9ccc4, {side:THREE.DoubleSide}), 0.3, H + 0.8, -0.2, g); dish.rotation.set(0, 0, 0.6);
    beam([0.36, H + 0.84, -0.2], [0.02, H + 1.24, -0.2], 0.02, steel, 4, g);
    add(box(0.12, 0.12, 0.12, 0.02), black, 0.02, H + 1.24, -0.2, g);
  }
  // sandbag walls around the bunker, with a gap and a blast wall at the door
  bagLine(-8.92, -8.72, -3.08, -8.72, 7);
  bagLine(-8.92, -8.6, -8.92, -5.8, 7);
  bagLine(-3.08, -8.6, -3.08, -5.8, 7);
  bagLine(-8.92, -5.68, -5.45, -5.68, 7);
  bagLine(-4.15, -5.68, -3.08, -5.68, 7);
  bagLine(-5.95, -4.95, -3.75, -4.95, 6);
  soldier(-4.6, 0.1, -5.25, PI/2 + 0.2, {dark:true});

  // ---------------- fire-control radar on a trailer ----------------
  { const g = group(5.9, 0.1, -7.3);
    rx(add(cyl(0.06, 0.06, 2.3, 6), steel, -0.2, 0.45, 0, g), PI/2);
    [-1, 1].forEach(s => {
      rx(add(cyl(0.45, 0.45, 0.3, 12), rubber, -0.2, 0.45, s*1.05, g), PI/2);
      rx(add(cyl(0.22, 0.22, 0.32, 8), od, -0.2, 0.45, s*1.05, g), PI/2);
      add(box(0.9, 0.1, 0.12), steel, -0.2, 0.56, s*0.75, g);
      add(box(1.0, 0.05, 0.38), od, -0.2, 0.98, s*1.05, g);
      add(box(0.06, 0.3, 0.06), odD, -0.2, 0.84, s*0.92, g);
      add(box(4.2, 0.16, 0.12), odD, 0, 0.63, s*0.75, g);
      beam([2.1, 0.63, s*0.6], [3.0, 0.6, 0], 0.05, odD, 6, g);
      [-1.9, 1.9].forEach(x => {
        add(cyl(0.05, 0.05, 0.7, 6), steel, x, 0.39, s*0.8, g);
        add(cyl(0.14, 0.14, 0.04, 8), steel, x, 0.02, s*0.8, g);
        add(box(0.08, 0.12, 0.08), odD, x, 0.66, s*0.8, g);
      });
      add(box(0.3, 0.04, 0.06), mats.red, 2.12, 0.66, s*0.9, g);
    });
    add(box(4.2, 0.08, 1.8), od, 0, 0.75, 0, g);
    wire([2.6, 0.6, -0.3], [2.6, 0.6, 0.3], 0.06, odD, g);
    add(new THREE.TorusGeometry(0.1, 0.03, 4, 8), steel, 3.1, 0.6, 0, g).rotation.x = PI/2;
    add(cyl(0.04, 0.04, 0.58, 6), steel, 2.6, 0.31, 0, g);
    add(cyl(0.1, 0.1, 0.04, 8), steel, 2.6, 0.02, 0, g);
    // electronics shelter
    add(box(2.3, 1.55, 1.7, 0.04), od, 0.75, 1.565, 0, g);
    add(box(2.36, 0.08, 1.76, 0.02), odD, 0.75, 2.36, 0, g);
    add(box(0.8, 1.3, 0.03, 0.01), odL, 0.9, 1.5, 0.865, g);
    add(new THREE.BoxGeometry(0.04, 0.2, 0.04), steel, 0.6, 1.45, 0.89, g);
    for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.02, 0.05, 1.2), black, 1.91, 1.75 + i*0.1, 0, g);
    add(box(0.4, 0.5, 0.9, 0.03), odL, 2.1, 1.3, 0, g);
    for(let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.02, 0.4, 0.04), black, 2.31, 1.3, -0.3 + i*0.2, g);
    add(box(0.5, 0.4, 0.03, 0.01), odD, 0.2, 1.25, -0.865, g);
    [0.05, 0.2, 0.35].forEach(x => rx(add(cyl(0.04, 0.04, 0.08, 6), black, x, 1.2, -0.9, g), PI/2));
    add(new THREE.BoxGeometry(0.5, 0.1, 0.01), stencil, 1.3, 2.05, -0.86, g);
    add(cyl(0.3, 0.3, 0.25, 10), steel, -0.85, 0.92, 0.55, g).rotation.x = PI/2;   // cable reel
    add(cyl(0.18, 0.18, 0.27, 10), black, -0.85, 0.92, 0.55, g).rotation.x = PI/2;
    // telescopic mast
    add(box(0.6, 0.35, 0.6, 0.03), odD, -1.4, 0.965, 0, g);
    add(cyl(0.16, 0.16, 2.6, 10), odL, -1.4, 2.44, 0, g);
    add(cyl(0.2, 0.2, 0.1, 10), odD, -1.4, 3.74, 0, g);
    add(cyl(0.12, 0.12, 2.0, 10), odL, -1.4, 4.7, 0, g);
    add(cyl(0.15, 0.15, 0.08, 10), odD, -1.4, 5.7, 0, g);
    add(cyl(0.09, 0.09, 0.8, 8), odL, -1.4, 6.05, 0, g);
    add(cyl(0.24, 0.24, 0.3, 10), odD, -1.4, 6.55, 0, g);
    [[0, 1.9], [0, -1.9], [-2.8, 1.9], [-2.8, -1.9]].forEach(([x, z]) => {
      wire([-1.4, 3.74, 0], [x, 0.04, z], 0.014, black, g);
      add(cyl(0.03, 0.03, 0.2, 5), steel, x, 0.1, z, g);
      add(box(0.12, 0.03, 0.12, 0.005), steel, x, 0.015, z, g);
    });
    // rotating planar array with IFF bar
    const A = group(-1.4, 7.25, 0, g); A.rotation.set(0, 0.7, 0.33);
    add(box(0.26, 0.62, 0.26, 0.03), odD, -0.1, -0.45, 0, A);
    add(box(0.22, 1.25, 1.85, 0.03), odL, 0, 0, 0, A);
    add(box(0.03, 1.15, 1.75, 0.01), radome, 0.125, 0, 0, A);
    [-0.6, 0, 0.6].forEach(z => add(new THREE.BoxGeometry(0.06, 1.2, 0.08), odD, -0.13, 0, z, A));
    add(new THREE.BoxGeometry(0.06, 0.06, 1.7), odD, -0.13, 0, 0, A);
    add(box(0.12, 0.12, 1.95, 0.02), odD, 0, 0.7, 0, A);
    for(let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.03, 0.12, 0.03), steel, 0.07, 0.78, -0.8 + i*0.32, A);
  }
  bagLine(3.9, -5.15, 8.6, -5.15, 3);
  soldier(3.9, 0.1, -6.55, 0.4, {});
  // junction box and feeder cable up to the shelter
  add(cyl(0.03, 0.03, 0.5, 5), steel, 3.4, 0.35, -6.2);
  add(box(0.3, 0.4, 0.2, 0.02), odL, 3.4, 0.6, -6.2);
  beam([3.45, 0.5, -6.25], [5.5, 1.3, -7.0], 0.025, black, 4);

  // ---------------- generator ----------------
  { const g = group(-7.3, 0.1, -2.9);
    [-0.45, 0.45].forEach(z => add(box(2.4, 0.12, 0.12, 0.02), steel, 0, 0.06, z, g));
    add(box(2.3, 0.12, 1.02, 0.02), odD, 0, 0.18, 0, g);
    add(box(2.1, 1.0, 0.95, 0.05), od, 0, 0.74, 0, g);
    add(box(2.16, 0.06, 1.0, 0.02), odD, 0, 1.27, 0, g);
    for(let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.03, 0.06, 0.8), black, -1.065, 0.42 + i*0.12, 0, g);
    add(new THREE.BoxGeometry(0.02, 0.72, 0.8), black, 1.055, 0.75, 0, g);
    for(let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.03, 0.72, 0.04), odD, 1.065, 0.75, -0.32 + i*0.16, g);
    [-1, 1].forEach(s => [-0.5, 0.5].forEach(x => {
      add(new THREE.BoxGeometry(0.9, 0.78, 0.02), odL, x, 0.76, s*0.48, g);
      add(new THREE.BoxGeometry(0.12, 0.04, 0.04), steel, x + 0.3, 0.85, s*0.5, g);
    }));
    add(new THREE.BoxGeometry(0.3, 0.2, 0.02), white, -0.5, 0.95, -0.495, g);
    [-0.58, -0.5, -0.42].forEach(x => add(new THREE.BoxGeometry(0.04, 0.04, 0.02), black, x, 0.95, -0.505, g));
    add(cyl(0.05, 0.05, 0.6, 6), black, 0.7, 1.58, 0.25, g);
    add(cyl(0.08, 0.06, 0.06, 6), black, 0.7, 1.9, 0.25, g);
    [-0.6, 0.6].forEach(x => add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), steel, x, 1.36, 0, g));
    add(cyl(0.015, 0.015, 0.6, 4), brass, 1.4, 0.32, -0.6, g);
    beam([1.4, 0.55, -0.6], [1.1, 0.4, -0.45], 0.01, brass, 3, g);
    add(cyl(0.08, 0.08, 0.45, 8), mats.red, -1.35, 0.225, 0.62, g);
    add(cyl(0.03, 0.03, 0.08, 5), black, -1.35, 0.49, 0.62, g);
    add(box(0.25, 0.3, 0.18, 0.02), odD, 1.0, 0.45, 0.55, g);
  }
  // jerrycans
  [[-8.95, -2.2, 0], [-8.95, -1.8, 0.1], [-8.6, -1.6, 1.3]].forEach(([x, z, a]) => {
    const g = group(x, 0.1, z); g.rotation.y = a;
    add(box(0.17, 0.47, 0.35, 0.03), od, 0, 0.235, 0, g);
    [-0.08, 0, 0.08].forEach(zz => add(new THREE.BoxGeometry(0.03, 0.06, 0.03), odD, 0, 0.49, zz, g));
    add(cyl(0.025, 0.025, 0.05, 6), odD, 0, 0.49, 0.13, g);
  });
  // ground cables
  flatCable([[-7.3, -3.38], [-7.0, -4.4], [-6.8, -5.5]]);
  flatCable([[-6.2, -3.1], [-5.0, -3.9], [-3.5, -4.45]]);
  add(cyl(0.03, 0.03, 0.55, 5), steel, -3.4, 0.37, -4.55);
  add(box(0.35, 0.45, 0.22, 0.02), odL, -3.4, 0.65, -4.55);
  add(new THREE.BoxGeometry(0.04, 0.06, 0.24), mats.red, -3.2, 0.75, -4.55);
  flatCable([[-3.3, -4.6], [0.0, -4.62], [3.3, -4.62], [3.38, -6.05]]);
  beam([-3.4, 0.45, -4.55], [-3.32, 0.12, -4.6], 0.02, black, 4);
  beam([3.38, 0.12, -6.05], [3.4, 0.45, -6.15], 0.02, black, 4);

  // ---------------- camouflage netting over the shell store ----------------
  const netH = (x, z) => {
    const u = (x + 9.0) / 3.8, v = (z - 1.2) / 3.9;
    const sag = 0.22*Math.sin(PI*u)**2 + 0.22*Math.sin(PI*v)**2;
    const drop = 4*(Math.max(0, -9.0 - x) + Math.max(0, x + 5.2) + Math.max(0, 1.2 - z) + Math.max(0, z - 9.0));
    return 2.92 - sag - drop;
  };
  { const nx = 23, nz = 28, x0 = -9.4, x1 = -4.8, z0 = 0.9, z1 = 9.3, pos = [], idx = [];
    for(let j = 0; j <= nz; j++) for(let i = 0; i <= nx; i++){ const x = x0 + (x1-x0)*i/nx, z = z0 + (z1-z0)*j/nz; pos.push(x, netH(x, z), z); }
    for(let j = 0; j < nz; j++) for(let i = 0; i < nx; i++){ const a = j*(nx+1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, netSide, 0, 0, 0).name = 'net';
    [-9.0, -5.2].forEach(x => [1.2, 5.1, 9.0].forEach(z => {
      add(cyl(0.04, 0.04, 2.78, 6), wood, x, 1.49, z);
      add(new THREE.SphereGeometry(0.06, 6, 4), wood, x, 2.86, z);
    }));
    const gm = [net2, net3]; gm.forEach(m => m.side = THREE.DoubleSide);
    for(let i = 0; i < 150; i++){
      const x = -8.75 + rnd()*3.3, z = 1.45 + rnd()*7.3, h = netH(x, z);
      const n = new V3(-(netH(x + 0.05, z) - netH(x - 0.05, z))/0.1, 1, -(netH(x, z + 0.05) - netH(x, z - 0.05))/0.1).normalize();
      const p = add(new THREE.CircleGeometry(0.16 + rnd()*0.16, 5), gm[i % 2], x, h + 0.02, z);
      p.quaternion.setFromUnitVectors(new V3(0, 0, 1), n);
      p.rotateZ(rnd()*PI);
    }
  }
  // shell crates on pallets under the net
  [[-7.1, 2.9, 4], [-7.1, 6.9, 3]].forEach(([x, z, layers]) => {
    pallet(x, z, 0);
    for(let L = 0; L < layers; L++) for(let j = 0; j < 3; j++){ if(L === layers - 1 && j === 2) continue; crate(x + jit(0.03), 0.225 + L*0.28, z + (j - 1)*0.335, 0); }
  });
  crate(-6.2, 0.1, 4.6, 0.5); crate(-6.15, 0.38, 4.65, 0.45);
  soldier(-7.6, 0.1, 4.9, -0.3, {});

  // ---------------- storage container ----------------
  { const g = group(-1.6, 0.1, 8.0), cm = paint(0x7b7350), cmD = M(0x5f5a3e);
    add(box(6.06, 2.59, 2.44, 0.04), cm, 0, 1.295, 0, g);
    [-1, 1].forEach(s => {
      for(let i = 0; i < 19; i++) add(new THREE.BoxGeometry(0.1, 2.3, 0.05), cmD, -2.7 + i*0.3, 1.3, s*1.235, g);
      [0.1, 2.49].forEach(y => add(new THREE.BoxGeometry(6.06, 0.12, 0.06), cmD, 0, y, s*1.235, g));
      [-2.97, 2.97].forEach(x => [0.07, 2.52].forEach(y => add(box(0.18, 0.14, 0.18, 0.02), cmD, x, y, s*1.14, g)));
    });
    [-0.6, 0.6].forEach(z => add(box(0.04, 2.35, 1.16, 0.01), cm, 3.04, 1.3, z, g));
    [-1.0, -0.25, 0.25, 1.0].forEach(z => { add(cyl(0.025, 0.025, 2.3, 5), steel, 3.08, 1.3, z, g); add(new THREE.BoxGeometry(0.05, 0.05, 0.22), steel, 3.1, 1.0, z + 0.1, g); });
    add(new THREE.BoxGeometry(0.01, 0.3, 0.8), stencil, -3.035, 2.1, 0, g);
  }

  // ---------------- light tower ----------------
  { const g = group(3.0, 0.1, 8.3);
    rx(add(cyl(0.05, 0.05, 1.4, 6), steel, 0, 0.32, 0, g), PI/2);
    [-1, 1].forEach(s => {
      rx(add(cyl(0.32, 0.32, 0.22, 10), rubber, 0, 0.32, s*0.68, g), PI/2);
      rx(add(cyl(0.15, 0.15, 0.24, 8), od, 0, 0.32, s*0.68, g), PI/2);
      [-0.85, 0.85].forEach(x => {
        beam([x*0.9, 0.5, s*0.45], [x*1.25, 0.1, s*0.95], 0.035, steel, 5, g);
        add(cyl(0.09, 0.09, 0.03, 8), steel, x*1.25, 0.015, s*0.95, g);
      });
    });
    add(box(1.9, 0.9, 1.1, 0.04), odL, 0, 0.87, 0, g);
    for(let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.04, 0.5, 0.02), black, 0.3 + i*0.09, 0.9, 0.555, g);
    beam([0.95, 0.5, 0], [1.6, 0.4, 0], 0.04, steel, 5, g);
    add(cyl(0.03, 0.03, 0.32, 5), steel, 1.45, 0.22, 0, g);
    add(cyl(0.08, 0.08, 4.8, 8), steel, -0.6, 3.72, 0, g);
    add(cyl(0.11, 0.11, 0.1, 8), black, -0.6, 2.3, 0, g);
    add(box(0.12, 0.12, 1.5, 0.02), steel, -0.6, 6.15, 0, g);
    [-0.55, -0.18, 0.18, 0.55].forEach(z => {
      const l = add(box(0.18, 0.3, 0.3, 0.02), odD, -0.5, 6.3, z, g); l.rotation.z = -0.3;
      const f = add(new THREE.BoxGeometry(0.02, 0.24, 0.24), mats.lamp, -0.4, 6.33, z, g); f.rotation.z = -0.3;
    });
  }

  // ---------------- HMMWV parked by the gate ----------------
  { const g = group(7.7, 0.1, 6.85); g.rotation.y = -PI/2;
    [-1.55, 1.6].forEach(x => [-1, 1].forEach(s => {
      rx(add(cyl(0.45, 0.45, 0.34, 12), rubber, x, 0.45, s*0.85, g), PI/2);
      rx(add(cyl(0.24, 0.24, 0.36, 8), od, x, 0.45, s*0.85, g), PI/2);
      add(box(1.0, 0.06, 0.4, 0.02), odD, x, 0.98, s*0.86, g);
    }));
    add(box(4.0, 0.3, 1.3), black, 0, 0.62, 0, g);
    extrude([[-2.25,0.62],[2.2,0.62],[2.3,0.95],[2.15,1.12],[0.75,1.22],[0.6,1.25],[-2.25,1.25]], 2.1, od, 0, g, 0.04);
    frustum([[0.6,-1.0],[0.6,1.0],[-2.2,1.0],[-2.2,-1.0]], [[0.25,-0.9],[0.25,0.9],[-2.15,0.9],[-2.15,-0.9]], 1.25, 1.9, od, g);
    [-0.45, 0.45].forEach(z => rz(add(new THREE.BoxGeometry(0.03, 0.52, 0.8), mats.glass, 0.44, 1.58, z, g), 0.49));
    [-1, 1].forEach(s => {
      [-0.2, -1.2].forEach(x => rx(add(new THREE.BoxGeometry(0.75, 0.38, 0.03), mats.glass, x, 1.6, s*0.955, g), -s*0.153));
      [0.0, -1.0].forEach(x => add(new THREE.BoxGeometry(0.03, 0.55, 0.02), black, x, 0.95, s*1.05, g));
      beam([0.55, 1.45, s*0.98], [0.6, 1.5, s*1.25], 0.015, black, 4, g);
      add(box(0.05, 0.22, 0.14, 0.01), black, 0.6, 1.55, s*1.28, g);
      add(box(0.06, 0.12, 0.2, 0.01), mats.lamp, 2.28, 1.0, s*0.75, g);
      add(new THREE.BoxGeometry(0.03, 0.1, 0.12), mats.red, -2.27, 1.0, s*0.85, g);
    });
    rz(add(new THREE.BoxGeometry(0.03, 0.26, 0.9), black, 2.26, 0.98, 0, g), 0.5);
    add(box(0.16, 0.2, 2.1, 0.03), black, 2.35, 0.7, 0, g);
    add(box(0.03, 0.5, 0.9, 0.01), odD, -2.26, 1.55, 0, g);
    add(cyl(0.55, 0.55, 0.14, 12), odD, -0.8, 1.96, 0, g);
    add(cyl(0.06, 0.08, 0.12, 6), black, -2.0, 1.96, 0.7, g);
    add(cyl(0.008, 0.015, 2.6, 4), black, -2.0, 3.3, 0.7, g);
  }

  // ---------------- guard post at the gate ----------------
  bagRing(8.1, -3.2, 0.95, 4, PI, 0.5);
  soldier(8.25, 0.1, -3.2, 0.3, {rifle:true});
  add(cyl(0.03, 0.03, 1.0, 5), wood, 7.05, 0.6, -2.2);
  add(box(0.2, 0.22, 0.12, 0.02), odD, 7.05, 1.0, -2.2);
  soldier(6.4, 0.1, 0.0, PI*0.75, {rifle:true, dark:true});

  // ---------------- portable toilet ----------------
  { const g = group(-1.4, 0.1, -8.7);
    add(box(1.2, 0.08, 1.2, 0.02), M(0x3a3a3a), 0, 0.04, 0, g);
    add(box(1.12, 2.15, 1.12, 0.04), paint(0x56704e), 0, 1.15, 0, g);
    add(cyl(0.5, 0.62, 0.16, 8), M(0xd8d8d0), 0, 2.3, 0, g).rotation.y = PI/8;
    add(box(0.8, 1.85, 0.04, 0.01), paint(0x4a6143), 0, 1.07, 0.58, g);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.06), mats.red, 0.28, 1.2, 0.61, g);
    add(cyl(0.05, 0.05, 0.6, 6), black, 0.3, 2.5, -0.45, g);
  }

  // ---------------- extra site detail ----------------
  // jersey barriers flanking the road inside the gate
  [[8.3, -1.3], [8.3, 3.7]].forEach(([x, z]) => {
    const g = group(x, 0.1, z); g.rotation.y = PI/2;
    extrude([[-0.3,0],[0.3,0],[0.3,0.08],[0.12,0.33],[0.08,0.81],[-0.08,0.81],[-0.12,0.33],[-0.3,0.08]], 2.0, conc, 0, g, 0.02);
    [-0.6, 0.6].forEach(zz => add(new THREE.TorusGeometry(0.06, 0.015, 4, 8), steel, 0, 0.86, zz, g));
    add(new THREE.BoxGeometry(0.17, 0.12, 1.2), M(0xd9c34a), 0, 0.6, 0, g);
  });
  // wheel chocks and a jerrycan rack on the HMMWV
  [6.85, 8.55].forEach(x => add(box(0.18, 0.14, 0.3, 0.02), M(0xc9a227), x, 0.17, 4.9));
  // water trailer ("water buffalo")
  { const g = group(1.4, 0.1, -7.4);
    rx(add(cyl(0.05, 0.05, 1.7, 6), steel, 1.1, 0.38, 0, g), PI/2);
    [-1, 1].forEach(s => {
      rx(add(cyl(0.38, 0.38, 0.25, 10), rubber, 1.1, 0.38, s*0.82, g), PI/2);
      rx(add(cyl(0.18, 0.18, 0.27, 8), od, 1.1, 0.38, s*0.82, g), PI/2);
      add(box(0.85, 0.05, 0.3, 0.02), od, 1.1, 0.83, s*0.82, g);
      add(box(2.9, 0.14, 0.1, 0.02), odD, 1.3, 0.48, s*0.45, g);
      beam([2.75, 0.48, s*0.45], [3.3, 0.45, 0], 0.045, odD, 6, g);
      add(box(0.06, 0.32, 0.06), odD, 1.1, 0.66, s*0.66, g);
    });
    add(new THREE.TorusGeometry(0.09, 0.025, 4, 8), steel, 3.36, 0.45, 0, g).rotation.x = PI/2;
    add(cyl(0.035, 0.035, 0.42, 6), steel, 3.05, 0.24, 0, g);
    add(cyl(0.09, 0.09, 0.03, 8), steel, 3.05, 0.015, 0, g);
    [0.3, 2.3].forEach(x => add(box(0.12, 0.25, 0.95, 0.02), odD, x, 0.6, 0, g));
    rz(add(cyl(0.6, 0.6, 2.5, 14), od, 1.3, 1.25, 0, g), PI/2);
    [0.05, 2.55].forEach(x => rz(add(cyl(0.62, 0.62, 0.06, 14), odD, x, 1.25, 0, g), PI/2));
    add(cyl(0.22, 0.22, 0.12, 10), odD, 1.3, 1.88, 0, g);
    add(cyl(0.14, 0.14, 0.06, 10), steel, 1.3, 1.97, 0, g);
    [-0.25, 0, 0.25].forEach(z => { rz(add(cyl(0.035, 0.035, 0.14, 6), steel, -0.08, 0.85, z, g), PI/2); add(box(0.04, 0.06, 0.06, 0.01), black, -0.16, 0.85, z, g); });
    add(new THREE.BoxGeometry(0.7, 0.12, 0.01), stencil, 1.3, 1.25, -0.605, g);
    [-0.45, 0.45].forEach(z => add(cyl(0.02, 0.02, 0.9, 4), steel, -0.03, 1.15, z, g));
    [0.8, 1.05, 1.3].forEach(y => add(new THREE.BoxGeometry(0.03, 0.03, 0.92), steel, -0.03, y, 0, g));
  }
  // fire point under the net: extinguisher, sand bucket, shovel on a board
  { const g = group(-5.6, 0.1, 2.0); g.rotation.y = -PI/2;
    [-0.4, 0.4].forEach(x => add(cyl(0.035, 0.035, 1.5, 5), wood, x, 0.75, 0, g));
    add(box(1.0, 0.9, 0.04, 0.01), mats.red, 0, 1.05, 0.04, g);
    add(cyl(0.08, 0.08, 0.45, 8), mats.red, -0.22, 0.95, 0.15, g);
    add(box(0.08, 0.06, 0.06, 0.01), black, -0.22, 1.2, 0.15, g);
    add(cyl(0.13, 0.1, 0.25, 8), mats.red, 0.22, 0.88, 0.15, g);
    add(cyl(0.12, 0.12, 0.02, 8), M(0xc9b48a), 0.22, 1.0, 0.15, g);
    add(box(0.05, 0.8, 0.03, 0.01), wood, 0.0, 1.1, 0.1, g);
    add(box(0.18, 0.22, 0.03, 0.01), steel, 0.0, 0.65, 0.1, g);
  }
  // loose sandbags and empty pallets by the guard post
  for(let i = 0; i < 12; i++) bag(6.6 + (i % 4)*0.32 + jit(0.04), 0.1 + Math.floor(i / 4)*0.142, -4.3 + jit(0.03), PI/2);
  pallet(7.9, -4.65, 0.05);
  // obstruction lights and antennas
  add(cyl(0.06, 0.06, 0.08, 8), mats.red, 2.4, 6.35, 8.3);
  add(cyl(0.012, 0.02, 1.6, 4), black, 6.6, 2.46 + 0.8, -7.6);
  add(cyl(0.05, 0.06, 0.08, 6), black, 6.6, 2.5, -7.6);
  // junction box on the gun pad
  add(box(0.3, 0.4, 0.2, 0.02), odL, 3.1, 0.4, 3.8);
  add(cyl(0.03, 0.03, 0.3, 5), steel, 3.1, 0.25, 3.8);
  // more crew
  soldier(6.3, 0.1, 5.6, -PI/2 + 0.4, {});
  soldier(-5.9, 0.1, 6.4, PI, {dark:true});
  soldier(1.2, 0.1, -6.2, -1.2, {rifle:true});
  // grass tufts in the strip outside the fence
  { const tuft = [M(0x6f7440), M(0x857b4a), M(0x5c6a38)];
    for(let i = 0; i < 64; i++){
      const side = i % 4, t = -9.4 + rnd()*18.8, o = 9.74 + rnd()*0.06;
      const [x, z] = side === 0 ? [o, t] : side === 1 ? [-o, t] : side === 2 ? [t, o] : [t, -o];
      if(side === 0 && t > -1.2 && t < 3.6) continue;
      const c = add(new THREE.ConeGeometry(0.07 + rnd()*0.05, 0.22 + rnd()*0.18, 5), tuft[i % 3], x, 0.1, z);
      c.geometry.translate(0, c.geometry.parameters.height/2, 0); c.rotation.y = rnd()*PI;
    }
  }
  // blank warning signs wired to the fence
  [[F + 0.03, -5.5, 0], [F + 0.03, 6.2, 0], [-F - 0.03, -3.0, 0], [-F - 0.03, 4.0, 0], [-4.0, F + 0.03, 1], [4.5, F + 0.03, 1], [-3.0, -F - 0.03, 1], [5.0, -F - 0.03, 1]].forEach(([x, z, alongX]) => {
    const w = add(box(0.02, 0.4, 0.6, 0.005), white, x, 1.35, z); if(alongX) w.rotation.y = PI/2;
    const r = add(new THREE.BoxGeometry(0.025, 0.1, 0.6), mats.red, x, 1.5, z); if(alongX) r.rotation.y = PI/2;
  });
  // floodlight poles at two corners and a camera at the gate
  [[-9.0, -4.4], [9.0, 9.0]].forEach(([x, z]) => {
    add(cyl(0.18, 0.2, 0.25, 8), conc, x, 0.225, z);
    add(cyl(0.06, 0.08, 5.2, 8), steel, x, 2.95, z);
    beam([x, 5.4, z], [x - Math.sign(x)*0.7, 5.6, z - Math.sign(z)*0.7], 0.035, steel, 5);
    const h = add(box(0.4, 0.14, 0.3, 0.02), black, x - Math.sign(x)*0.75, 5.55, z - Math.sign(z)*0.75); h.rotation.y = Math.sign(x*z) > 0 ? -PI/4 : PI/4;
    add(box(0.3, 0.03, 0.22, 0.005), mats.lamp, x - Math.sign(x)*0.75, 5.47, z - Math.sign(z)*0.75).rotation.y = h.rotation.y;
    add(box(0.2, 0.3, 0.14, 0.02), odL, x, 1.3, z - Math.sign(z)*0.1);
  });
  add(new THREE.BoxGeometry(0.3, 0.06, 0.06), steel, F - 0.15, 2.25, -0.8);
  add(box(0.28, 0.13, 0.13, 0.02), M(0xd6d6cf), F - 0.32, 2.2, -0.8).rotation.z = -0.3;
  add(new THREE.BoxGeometry(0.02, 0.07, 0.07), black, F - 0.47, 2.15, -0.8);
  // flagpole with a team-colour banner by the bunker
  add(cyl(0.16, 0.18, 0.2, 8), conc, -2.5, 0.2, -5.1);
  add(cyl(0.035, 0.045, 6.2, 8), M(0xcfd0cb), -2.5, 3.4, -5.1);
  add(new THREE.SphereGeometry(0.07, 8, 6), brass, -2.5, 6.55, -5.1);
  add(box(1.3, 0.8, 0.02, 0.005), team, -1.83, 6.05, -5.1);
  // pallet of bottled water and a burn barrel
  pallet(-2.15, -6.4, 0.1);
  for(let i = 0; i < 6; i++) add(box(0.38, 0.26, 0.5, 0.02), M(0x9fc3d6), -2.15 - 0.4 + (i % 3)*0.4, 0.225 + 0.13 + Math.floor(i / 3)*0.26, -6.4 + (Math.floor(i / 3) ? 0.05 : -0.15) + jit(0.01)).rotation.y = 0.1;
  add(cyl(0.29, 0.29, 0.88, 10), M(0x4a3b2e), 2.6, 0.54, -4.0);
  add(cyl(0.3, 0.3, 0.04, 10), black, 2.6, 0.98, -4.0);
  // gun: rammer arm, hoses and the muzzle-velocity radar head
  beam([0.85, 0.7, 0.62], [0.35, 2.55, 0.55], 0.025, black, 4, U);
  beam([0.85, 0.7, -0.62], [0.35, 2.55, -0.55], 0.025, black, 4, U);
  add(box(0.22, 0.2, 0.3, 0.02), odL, 1.33, 2.66, 0.9, U);
  add(box(0.02, 0.15, 0.24, 0.005), radome, 1.45, 2.66, 0.9, U);
  for(let i = 0; i < 6; i++) [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.05, 0.05, 0.03), odD, -0.8 + i*0.35, 0.3, s*0.785, U));
  // extra crates by the lockers
  { const a = 265*PI/180, x = C.x + Math.cos(a)*3.45, z = C.z + Math.sin(a)*3.45; crate(x, 0.2, z, -a + PI/2); crate(x, 0.48, z, -a + PI/2 + 0.05); }
}});
