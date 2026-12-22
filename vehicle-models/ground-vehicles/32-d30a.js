registerVehicle({ id:'d30a', nation:'Russia', name:'D-30A', role:'Light 122 mm towed howitzer', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const G = paint(0x4f5a33);            // Russian green
  const G2 = paint(0x48522f);           // slightly darker green for trails
  const GD = paint(0x4f5a33, {side:THREE.DoubleSide});
  const MET = M(0x3a3d3d, {roughness:0.65});
  const DK = mats.dark, ST = mats.steel, RUB = mats.rubber;
  const X = new THREE.Vector3(1,0,0);
  const rodX = (r1, r2, len, seg, mat, x, y, z, parent) => { const m = add(cyl(r2, r1, len, seg), mat, x, y, z, parent); m.rotation.z = -Math.PI/2; return m; };
  const rodZ = (r, len, seg, mat, x, y, z, parent) => { const m = add(cyl(r, r, len, seg), mat, x, y, z, parent); m.rotation.x = Math.PI/2; return m; };

  // ================= firing pedestal / base plate / lower carriage =================
  add(cyl(0.48, 0.52, 0.06, 16), MET, 0, 0.03, 0).name = 'base plate';
  add(cyl(0.2, 0.24, 0.12, 12), DK, 0, 0.12, 0);                    // jack foot
  add(cyl(0.13, 0.13, 0.32, 12), ST, 0, 0.32, 0).name = 'firing jack';
  add(cyl(0.06, 0.06, 0.12, 8), MET, 0.17, 0.36, 0);                 // jack screw housing
  const hcr = add(box(0.03,0.03,0.28,0.01), ST, 0.24, 0.4, 0);       // jack crank bar
  add(cyl(0.44, 0.44, 0.2, 6), G, 0, 0.53, 0).name = 'lower carriage';
  add(cyl(0.38, 0.44, 0.06, 6), G, 0, 0.66, 0);
  // trail hinge lugs
  [Math.PI, -Math.PI/3, Math.PI/3].forEach(a => {
    for(const s of [-1,1]){
      const dx = Math.cos(a), dz = -Math.sin(a), px = -dz, pz = dx;
      add(box(0.1,0.24,0.04,0.01), MET, dx*0.42 + px*0.13*s, 0.52, dz*0.42 + pz*0.13*s).rotation.y = a;
    }
  });

  // ================= three trail legs =================
  function trail(a, isRear){
    const T = group(0, 0, 0); T.rotation.y = a;
    // tapered box-section leg (side profile in local x/y), slopes down to the ground
    extrude([[0.28,0.42],[0.28,0.64],[1.0,0.56],[2.55,0.30],[2.62,0.18],[2.55,0.12],[1.0,0.36]], 0.2, G2, 0, T, 0.03).name = 'trail leg';
    // top & bottom flanges
    // hinge pin through lugs
    rodZ(0.04, 0.32, 8, ST, 0.4, 0.52, 0, T);
    // lightening / stiffener plates on both sides
    for(const s of [-1,1]){
      add(box(0.06,0.18,0.02,0.005), MET, 0.75, 0.48, s*0.105, T);
      // team band
      const b = add(box(0.26,0.2,0.02,0.005), team, 1.3, 0.42, s*0.108, T); b.rotation.z = -0.1;
    }
    add(box(0.26,0.02,0.21,0.005), team, 1.3, 0.534, 0, T).rotation.z = -0.1;   // band top wrap
    // carrying handle (loop on top near the end)
    const h = add(new THREE.TorusGeometry(0.07, 0.012, 5, 10, Math.PI), ST, 2.2, 0.355, 0, T); h.rotation.z = -0.15;
    // spade + ground plate at the end
    add(box(0.34,0.035,0.44,0.01), MET, 2.66, 0.035, 0, T).name = 'ground plate';
    const sp = add(box(0.05,0.3,0.4,0.01), MET, 2.64, 0.2, 0, T); sp.rotation.z = -0.25;  // spade
    add(box(0.12,0.12,0.04,0.01), MET, 2.58, 0.18, 0.14, T);                              // gussets
    add(box(0.12,0.12,0.04,0.01), MET, 2.58, 0.18, -0.14, T);
    // ground stakes driven through the plate
    for(const z of [-0.15, 0.15]){
      add(cyl(0.022,0.022,0.18,6), ST, 2.74, 0.09, z, T);
      add(cyl(0.04,0.04,0.025,6), DK, 2.74, 0.18, z, T);
    }
    if(isRear){
      // towing/handspike socket and lifting handles on the rear trail
      rodX(0.04, 0.04, 0.22, 8, ST, 2.4, 0.3, 0, T).rotation.z = -Math.PI/2 + 0.17;
      for(const s of [-1,1]){ const hh = add(new THREE.TorusGeometry(0.06,0.012,5,10,Math.PI), ST, 1.95, 0.36, s*0.11, T); hh.rotation.x = s*Math.PI/2; }
    }
    return T;
  }
  trail(Math.PI, true); trail(-Math.PI/3, false); trail(Math.PI/3, false);

  // ================= raised wheels on swing arms =================
  for(const s of [-1,1]){
    const wx = -0.28, wy = 0.6, wz = s*0.83;
    const arm = add(box(0.5,0.12,0.1,0.02), G, -0.12, 0.6, s*0.48); arm.rotation.y = s*0.35;  // swing arm from carriage
    rodZ(0.045, 0.32, 8, ST, wx, wy, s*0.6);                                                  // stub axle
    add(cyl(0.08, 0.08, 0.08, 8), MET, wx, wy, s*0.6).rotation.x = Math.PI/2;               // axle bearing
    const tyre = add(new THREE.TorusGeometry(0.33, 0.1, 8, 18), RUB, wx, wy, wz); tyre.name = 'tyre';
    tyre.scale.set(1,1,1.25);
    rodZ(0.27, 0.2, 14, G, wx, wy, wz);                                                   // wheel disc
    rodZ(0.1, 0.24, 10, MET, wx, wy, wz);                                                  // hub
    rodZ(0.05, 0.28, 6, DK, wx, wy, wz);                                                   // hub cap
    // mudguard
    const mg = add(new THREE.CylinderGeometry(0.45,0.45,0.3,12,1,true,Math.PI*0.68,Math.PI*0.64), GD, wx, wy, wz); mg.rotation.x = Math.PI/2;
    add(box(0.06,0.2,0.04,0.01), G, wx+0.1, wy+0.36, s*0.68);                               // mudguard bracket
  }

  // ================= upper carriage (turntable + cheeks) =================
  add(cyl(0.34, 0.36, 0.08, 14), MET, 0, 0.73, 0).name = 'turntable';
  add(box(0.7,0.1,0.56,0.03), G, 0.05, 0.81, 0);
  for(const s of [-1,1]){
    extrude([[-0.25,0.76],[0.42,0.76],[0.34,1.08],[0.04,1.1],[-0.2,0.92]], 0.06, G, s*0.24, undefined, 0.015).name = 'cheek';
    rodZ(0.07, 0.08, 10, MET, 0.18, 1.0, s*0.29);       // trunnion caps
  }

  // ================= elevating mass (cradle, barrel, recoil system) =================
  const E = group(0.18, 1.0, 0); E.rotation.z = 0.14;
  rodZ(0.05, 0.6, 8, ST, 0, 0, 0, E);                   // trunnion axle
  // cradle
  add(box(1.9,0.26,0.32,0.05), G, 0.25, 0.0, 0, E).name = 'cradle';
  add(box(0.25,0.32,0.36,0.04), G, 1.15, 0.02, 0, E);    // cradle front collar
  // recoil / recuperator cylinders above barrel
  rodX(0.07, 0.07, 2.0, 10, G, 0.3, 0.22, -0.07, E).name = 'recoil cyl';
  rodX(0.07, 0.07, 2.0, 10, G, 0.3, 0.22, 0.07, E);
  rodX(0.075, 0.075, 0.08, 10, MET, 1.32, 0.22, -0.07, E);
  rodX(0.075, 0.075, 0.08, 10, MET, 1.32, 0.22, 0.07, E);
  add(box(0.12,0.2,0.3,0.02), G, -0.7, 0.16, 0, E);      // rear yoke
  // barrel
  rodX(0.088, 0.074, 3.8, 14, G, 1.95, 0.0, 0, E).name = 'barrel';
  rodX(0.1, 0.1, 0.3, 14, G, 0.0, 0, 0, E);              // thickened chase
  // multi-baffle muzzle brake
  const mbx = 4.05;
  rodX(0.1, 0.1, 0.52, 12, G, mbx, 0, 0, E).name = 'muzzle brake';
  for(let i=0;i<6;i++) rodX(0.135, 0.135, 0.035, 12, G, mbx-0.22+i*0.088, 0, 0, E);
  rodX(0.12, 0.12, 0.06, 12, G, mbx+0.27, 0, 0, E);
  rodX(0.062, 0.062, 0.03, 12, DK, mbx+0.3, 0, 0, E);   // bore
  // towing eye lug under the muzzle
  add(box(0.2,0.14,0.08,0.02), G, mbx-0.42, -0.14, 0, E);
  const eye = add(new THREE.TorusGeometry(0.07, 0.022, 6, 12), MET, mbx-0.42, -0.25, 0, E); eye.name = 'towing eye';
  add(new THREE.TorusGeometry(0.095, 0.014, 6, 12), MET, mbx-0.95, 0, 0, E).rotation.y = Math.PI/2; // barrel clamp
  // breech ring & block
  add(box(0.36,0.34,0.36,0.04), G, -1.1, 0.0, 0, E).name = 'breech ring';
  add(box(0.08,0.22,0.24,0.02), MET, -1.31, 0.0, 0, E);                      // breech block face
  add(box(0.05,0.05,0.18,0.01), ST, -1.36, 0.06, 0.08, E);
  const hd = add(cyl(0.018,0.018,0.26,6), ST, -1.36, -0.05, 0.22, E); hd.rotation.x = 0.7;  // breech handle
  add(cyl(0.035,0.035,0.08,8), DK, -1.36, -0.14, 0.31, E);                    // handle grip
  add(box(0.1,0.06,0.06,0.01), MET, -1.2, -0.17, 0, E);                       // firing lever bracket
  // elevating arc (toothed sector) under cradle
  add(new THREE.TorusGeometry(0.3, 0.03, 4, 10, 1.4), MET, 0, 0, -0.2, E).rotation.z = Math.PI + 0.2;

  // ================= gun shield (does not elevate) =================
  const S = group(0.48, 0.9, 0); S.rotation.z = 0.22;    // leaning back
  for(const s of [-1,1]){
    const p = add(box(0.03,0.82,0.72,0.012), G, 0, 0.18, s*0.5, S); p.name = 'shield';
    const w = add(box(0.03,0.62,0.24,0.012), G, -0.04, 0.12, s*0.95, S); w.rotation.y = s*0.35;  // angled wing
    add(box(0.035,0.16,0.62,0.006), team, 0.012, 0.36, s*0.52, S);          // team band (front face)
    add(box(0.035,0.16,0.62,0.006), team, -0.012, 0.36, s*0.52, S);         // team band (rear face)
    add(box(0.05,0.05,0.7,0.01), G, 0.0, 0.6, s*0.5, S);                    // top edge rib
  }
  add(box(0.03,0.3,0.32,0.012), G, 0, 0.47, 0, S);       // centre plate above barrel slot
  add(box(0.04,0.1,0.12,0.01), mats.glass, 0.005, 0.32, -0.6, S).name = 'sight window';
  add(box(0.05,0.12,0.16,0.01), DK, 0.0, 0.32, -0.6, S);
  for(const s of [-1,1]) add(box(0.32,0.06,0.06,0.015), G, -0.16, -0.08, s*0.25, S); // shield struts to carriage

  // ================= handwheels, sight =================
  // elevating handwheel (left, z<0)
  add(box(0.08,0.08,0.18,0.02), MET, -0.05, 0.88, -0.35);
  rodZ(0.02, 0.12, 6, ST, -0.05, 0.92, -0.48);
  const ew = add(new THREE.TorusGeometry(0.1, 0.013, 5, 14), ST, -0.05, 0.92, -0.54); ew.name = 'elev handwheel';
  for(let i=0;i<2;i++){ const sp2 = add(box(0.2,0.012,0.012,0.004), ST, -0.05, 0.92, -0.54); sp2.rotation.z = i*Math.PI/2; }
  add(cyl(0.012,0.012,0.08,5), DK, 0.05, 0.92, -0.58).rotation.x = Math.PI/2;
  // traverse handwheel (left, lower)
  add(box(0.14,0.1,0.1,0.02), MET, -0.32, 0.8, -0.27);
  const tw = add(new THREE.TorusGeometry(0.09, 0.012, 5, 14), ST, -0.32, 0.8, -0.38); tw.name = 'trav handwheel';
  for(let i=0;i<2;i++){ const sp3 = add(box(0.18,0.012,0.012,0.004), ST, -0.32, 0.8, -0.38); sp3.rotation.z = i*Math.PI/2; }
  rodZ(0.02, 0.12, 6, ST, -0.32, 0.8, -0.33);
  // panoramic sight on bracket (left)
  add(box(0.1,0.22,0.08,0.02), MET, 0.05, 1.07, -0.33).name = 'sight bracket';
  add(box(0.16,0.12,0.12,0.02), DK, 0.05, 1.22, -0.36);
  add(cyl(0.04,0.04,0.12,8), DK, 0.05, 1.33, -0.36);
  add(box(0.1,0.06,0.08,0.015), DK, 0.08, 1.42, -0.36);
  add(box(0.02,0.04,0.05,0.005), mats.glass, 0.135, 1.42, -0.36);
  rodX(0.025, 0.025, 0.1, 6, DK, -0.06, 1.22, -0.36);    // eyepiece

  // ================= ammunition crate against the rear trail =================
  const C = group(-1.5, 0, 0.31);
  add(box(0.9,0.2,0.42,0.02), paint(0x5b5a36), 0, 0.1, 0, C).name = 'ammo crate';
  for(const z of [-0.1, 0.1]){
    rodX(0.061, 0.061, 0.45, 10, mats.brass, -0.12, 0.25, z, C);              // cartridge case
    rodX(0.061, 0.03, 0.3, 10, M(0x4a4f3a), 0.25, 0.25, z, C);                 // projectile
    rodX(0.065, 0.065, 0.03, 10, M(0x8a6a3a), 0.09, 0.25, z, C);               // driving band
  }
  const lid = add(box(0.9,0.03,0.42,0.01), paint(0x5b5a36), 0, 0.06, 0.42, C); lid.rotation.x = 0; lid.position.y = 0.015; // open lid on ground
  add(box(0.06,0.04,0.03,0.008), MET, -0.3, 0.1, -0.22, C);   // rope handles
  add(box(0.06,0.04,0.03,0.008), MET, 0.3, 0.1, -0.22, C);
}});
