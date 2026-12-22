registerVehicle({ id:'2a65-msta-b', nation:'Russia', name:'2A65 Msta-B', role:'Medium 152 mm towed howitzer', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const G  = paint(0x526034);          // Russian green
  const G2 = paint(0x485530);          // slightly darker green for shading variety
  const MET = M(0x3b3e3e, {roughness:0.65});
  const BORE = M(0x0d0d0d);
  const HP = Math.PI/2;

  function rod(a, b, r, mat, parent=K.root, seg=8){
    const d = new THREE.Vector3().subVectors(b, a); const L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }
  // cylinder lying along Z (wheels, axles)
  const zcyl = (r, w, mat, x, y, z, parent, seg=16) => { const m = add(cyl(r,r,w,seg), mat, x,y,z, parent); m.rotation.x = HP; return m; };
  // cylinder lying along X (barrels)
  const xcyl = (r1, r2, L, mat, x, y, z, parent, seg=14) => { const m = add(cyl(r2,r1,L,seg), mat, x,y,z, parent); m.rotation.z = -HP; return m; };

  // ================= FIRING BASE & LOWER CARRIAGE =================
  add(cyl(0.52, 0.6, 0.1, 18), G2, 0, 0.05, 0);                 // firing base plate (on ground)
  for(let i=0;i<6;i++){ const a = i/6*Math.PI*2;                 // radial ribs of base plate
    const r = add(box(0.42, 0.08, 0.05, 0.01), G2, Math.cos(a)*0.32, 0.13, Math.sin(a)*0.32); r.rotation.y = -a; }
  add(cyl(0.17, 0.2, 0.36, 12), MET, 0, 0.27, 0);               // jack screw column
  add(cyl(0.24, 0.24, 0.14, 12), G, 0, 0.44, 0);                 // jack housing
  add(box(1.3, 0.4, 0.95, 0.06), G, -0.1, 0.66, 0);              // lower carriage body
  add(box(0.5, 0.18, 0.7, 0.04), G2, 0.45, 0.55, 0);             // front cross member
  zcyl(0.08, 2.0, MET, -0.12, 0.55, 0, K.root, 10);              // axle
  // suspension arms & brake drums
  for(const s of [-1,1]){
    const arm = add(box(0.5, 0.14, 0.16, 0.03), G, -0.12, 0.55, s*0.62); arm.rotation.z = 0.12;
    zcyl(0.2, 0.1, MET, -0.12, 0.55, s*0.72, K.root, 12);        // brake drum
  }
  // dual road wheels each side (just touching ground)
  const WR = 0.55;
  for(const s of [-1,1]){
    for(const zz of [0.86, 1.15]){
      const z = s*zz;
      zcyl(WR, 0.26, mats.rubber, -0.12, WR, z, K.root, 18);
      zcyl(0.33, 0.28, G, -0.12, WR, z, K.root, 14);            // painted disc hub
      // tread blocks hint: two raised rings
      const t = new THREE.TorusGeometry(WR-0.01, 0.025, 4, 18);
      const tr = add(t, mats.rubber, -0.12, WR, z + 0.1, K.root);
    }
    zcyl(0.15, 0.06, MET, -0.12, WR, s*1.3, K.root, 10);        // outer hub cap
    zcyl(0.06, 0.06, G2, -0.12, WR, s*1.34, K.root, 8);
    for(let i=0;i<6;i++){ const a = i/6*Math.PI*2;               // wheel nuts
      zcyl(0.025, 0.04, MET, -0.12 + Math.cos(a)*0.22, WR + Math.sin(a)*0.22, s*1.3, K.root, 6); }
    // mudguard over the dual wheels + support bracket
    const mg = new THREE.Group(); mg.position.set(-0.12, WR, s*1.0); K.root.add(mg);
    for(let i=0;i<5;i++){ const a = HP + (i-2)*0.32;
      const p = add(box(0.38, 0.04, 0.66, 0.01), G, Math.cos(a)*0.62, Math.sin(a)*0.62, 0, mg); p.rotation.z = a - HP; }
    rod(V(-0.12, 1.12, s*0.72), V(-0.12, 0.82, s*0.42), 0.04, G);
    rod(V(0.25, 1.06, s*0.72), V(0.2, 0.72, s*0.47), 0.03, G);
    // tow light / reflector on mudguard back
    add(box(0.06, 0.06, 0.12, 0.01), mats.red, -0.68, 0.95, s*1.0);
  }

  // ================= TOP (ROTATING) CARRIAGE =================
  add(box(1.75, 0.14, 1.05, 0.04), G, -0.05, 0.89, 0);           // upper turntable / carriage plate
  add(cyl(0.48, 0.5, 0.07, 18), MET, -0.1, 0.83, 0);             // traverse race ring
  const TX = -0.3, TY = 1.52;                                      // trunnion
  for(const s of [-1,1]){
    extrude([[-0.9,0.95],[0.8,0.95],[0.25,1.4],[-0.05,1.68],[-0.55,1.68],[-0.9,1.3]], 0.09, G, s*0.44);   // cheek plates
    zcyl(0.13, 0.1, MET, TX, TY, s*0.53, K.root, 12);            // trunnion caps
    zcyl(0.06, 0.04, G2, TX, TY, s*0.6, K.root, 8);
    rod(V(-0.85,1.0,s*0.44), V(-0.3,1.62,s*0.44), 0.03, G2);     // stiffening rib
  }
  // gearbox and elevation pinion on left cheek
  add(box(0.3, 0.26, 0.16, 0.03), G2, -0.2, 1.12, -0.56);
  // ---- handwheels ----
  function handwheel(x, y, z, s){
    const hw = add(new THREE.TorusGeometry(0.15, 0.022, 5, 14), MET, x, y, z);
    for(let i=0;i<3;i++){ const sp = add(box(0.28, 0.02, 0.02, 0.005), MET, x, y, z); sp.rotation.z = i*Math.PI/3; }
    zcyl(0.035, 0.18, MET, x, y, z - s*0.09, K.root, 8);       // shaft into carriage
    const kn = zcyl(0.025, 0.1, mats.dark, x + 0.15, y, z + s*0.05, K.root, 6);   // knob
    return hw;
  }
  handwheel(-0.72, 1.2, -0.62, -1);                               // elevation (left)
  add(box(0.22, 0.24, 0.14, 0.03), G2, -0.72, 1.2, -0.51);        // elevation gearbox
  handwheel(-0.8, 1.08, 0.62, 1);                                 // traverse (right)
  add(box(0.22, 0.24, 0.14, 0.03), G2, -0.8, 1.08, 0.51);         // traverse gearbox
  // gunner seat (left) + layer footrest
  rod(V(-0.95,0.95,-0.7), V(-1.05,1.2,-0.8), 0.03, MET);
  add(box(0.28, 0.06, 0.24, 0.02), mats.dark, -1.07, 1.23, -0.82);

  // ================= ELEVATING GUN (cradle, barrel, breech) =================
  const ELEV = 15*Math.PI/180, ce = Math.cos(ELEV), se = Math.sin(ELEV);
  const gp = (x,y,z) => V(TX + x*ce - y*se, TY + x*se + y*ce, z);  // gun-local → carriage coords
  const gun = group(TX, TY, 0); gun.rotation.z = ELEV;
  // cradle
  add(box(2.3, 0.36, 0.42, 0.05), G, 0.45, 0, 0, gun);
  add(box(0.5, 0.26, 0.9, 0.04), G, -0.05, 0, 0, gun);           // trunnion block
  // recoil (above) and recuperator (below) cylinders
  xcyl(0.1, 0.1, 2.6, G, 0.55, 0.3, 0, gun, 12);
  xcyl(0.1, 0.1, 2.6, G, 0.55, -0.3, 0, gun, 12);
  xcyl(0.07, 0.07, 0.14, MET, 1.92, 0.3, 0, gun, 10);
  xcyl(0.07, 0.07, 0.14, MET, 1.92, -0.3, 0, gun, 10);
  add(box(0.14, 0.78, 0.26, 0.03), G2, 1.85, 0, 0, gun);          // front yoke tying cylinders to barrel
  for(const x of [-0.4, 0.6, 1.4]){ add(box(0.1, 0.72, 0.22, 0.02), G2, x, 0, 0, gun); }  // cylinder clamps
  // barrel
  const MUZ = 6.55;
  xcyl(0.15, 0.13, 3.2, G, 0.4, 0, 0, gun, 14);                  // thick rear section
  xcyl(0.13, 0.112, MUZ-2.0, G, 2.0 + (MUZ-2.0)/2, 0, 0, gun, 14);   // long chase
  xcyl(0.14, 0.14, 0.12, G2, 2.1, 0, 0, gun, 14);                 // reinforcing collars
  xcyl(0.13, 0.13, 0.1, G2, 4.2, 0, 0, gun, 14);
  // muzzle brake: multi-baffle
  xcyl(0.15, 0.15, 0.2, MET, MUZ+0.02, 0, 0, gun, 12);           // brake mount collar
  xcyl(0.13, 0.13, 0.72, MET, MUZ+0.42, 0, 0, gun, 10);           // core
  for(const x of [MUZ+0.15, MUZ+0.42, MUZ+0.7]) add(box(0.09, 0.42, 0.5, 0.02), MET, x, 0, 0, gun);
  for(const sy of [-1,1]) add(box(0.66, 0.05, 0.3, 0.01), MET, MUZ+0.42, sy*0.19, 0, gun);
  xcyl(0.09, 0.09, 0.02, BORE, MUZ+0.76, 0, 0, gun, 10);          // bore
  // moving barrel shield plate (covers the slot in the main shield)
  add(box(0.04, 0.95, 0.6, 0.01), G, 1.12, 0.12, 0, gun);
  add(box(0.04, 0.12, 0.61, 0.005), team, 1.15, 0.38, 0, gun);
  // breech ring and block
  add(box(0.62, 0.44, 0.46, 0.05), G2, -1.4, 0, 0, gun);
  add(box(0.2, 0.36, 0.38, 0.03), MET, -1.78, -0.02, 0, gun);     // sliding wedge block
  add(box(0.06, 0.06, 0.5, 0.01), MET, -1.8, 0.16, 0, gun);
  rod(V(-1.6, 0.0, 0.25), V(-1.95, 0.22, 0.4), 0.025, MET, gun);  // breech opening handle
  add(box(0.05, 0.1, 0.05, 0.01), mats.dark, -1.97, 0.24, 0.41, gun);
  // loading tray behind breech + recoil guard rails
  add(box(0.7, 0.04, 0.32, 0.01), MET, -2.25, -0.18, 0, gun);
  for(const s of [-1,1]){
    add(box(0.7, 0.08, 0.03, 0.01), MET, -2.25, -0.14, s*0.16, gun);
    rod(V(-1.2, -0.2, s*0.24), V(-2.55, -0.2, s*0.3), 0.02, MET, gun);   // recoil guard rail
    rod(V(-2.55, -0.2, s*0.3), V(-2.55, -0.15, 0), 0.015, MET, gun);
  }
  rod(V(-1.75,-0.2,0), V(-1.92,-0.18,0), 0.04, MET, gun);         // tray hinge
  // elevating gear sector under the cradle (left)
  { const pts = []; for(let i=0;i<=8;i++){ const a = -HP - 0.5 + i*(1.0/8); pts.push([Math.cos(a)*0.62, Math.sin(a)*0.62]); }
    pts.push([0.05,-0.15],[-0.05,-0.15]);
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.05, bevelEnabled:false});
    add(g, MET, 0, 0, -0.33, gun);
    for(let i=0;i<7;i++){ const a = -HP - 0.42 + i*0.14;   // teeth
      const t = add(box(0.04,0.06,0.06,0.005), MET, Math.cos(a)*0.63, Math.sin(a)*0.63, -0.305, gun); t.rotation.z = a; }
  }
  // sights (left side): panoramic sight on its bracket + direct-fire telescope
  add(box(0.3, 0.12, 0.12, 0.02), G2, -0.45, 0.22, -0.3, gun);       // sight bracket on cradle
  add(box(0.14, 0.3, 0.14, 0.03), G2, -0.5, 0.36, -0.43, gun);       // sight body
  add(cyl(0.04,0.04,0.28,8), MET, -0.52, 0.62, -0.43, gun);          // panoramic periscope
  add(box(0.14, 0.1, 0.12, 0.02), mats.dark, -0.52, 0.8, -0.43, gun); // panoramic head
  add(box(0.02, 0.06, 0.08, 0.005), mats.glass, -0.44, 0.8, -0.43, gun);
  xcyl(0.035, 0.035, 0.18, mats.dark, -0.72, 0.36, -0.43, gun, 8);   // eyepiece
  add(box(0.1, 0.12, 0.1, 0.02), G2, 0.25, 0.2, -0.24, gun);          // direct sight mount
  xcyl(0.04, 0.05, 0.8, MET, 0.3, 0.3, -0.24, gun, 8);                // direct-fire telescope (looks through shield window)
  xcyl(0.05, 0.05, 0.04, mats.glass, 0.71, 0.3, -0.24, gun, 8);
  // equilibrators (balancing cylinders) either side
  for(const s of [-1,1]){
    const a = V(0.55, 0.97, s*0.36), b = gp(0.7, -0.25, s*0.32);
    const mid = a.clone().lerp(b, 0.55);
    rod(a, mid, 0.085, G);
    rod(mid, b, 0.05, MET);
    add(box(0.14, 0.08, 0.14, 0.02), G2, a.x, a.y, a.z);
    zcyl(0.05, 0.12, MET, b.x, b.y, b.z, K.root, 8);
  }

  // ================= GUN SHIELD =================
  const sh = group(0.86, 0.96, 0); sh.rotation.z = 0.22;  // leans back
  add(box(0.05, 0.42, 2.3, 0.01), G, 0, 0.21, 0, sh);                       // lower plate
  for(const s of [-1,1]){
    add(box(0.05, 1.0, 0.98, 0.01), G, 0, 0.9, s*0.79, sh);                 // side plates
    // wings angled back
    const w = group(0, 0, s*1.15, sh); w.rotation.y = s*0.55;
    add(box(0.05, 1.32, 0.55, 0.01), G, -0.0, 0.66, s*0.26, w);
    add(box(0.012, 0.12, 0.5, 0.004), team, 0.03, 0.95, s*0.26, w);
    add(box(0.012, 0.12, 0.5, 0.004), team, -0.03, 0.95, s*0.26, w);
    // team bands on both faces
    add(box(0.012, 0.12, 0.96, 0.004), team, 0.03, 0.95, s*0.79, sh);
    add(box(0.012, 0.12, 0.96, 0.004), team, -0.03, 0.95, s*0.79, sh);
    // top rim folded edge
    add(box(0.12, 0.04, 0.98, 0.01), G2, -0.03, 1.4, s*0.79, sh);
    // bolt rows
    for(let i=0;i<4;i++){
      const z = s*(0.4 + i*0.25);
      add(cyl(0.02,0.02,0.03,6), MET, 0.035, 0.47, z, sh).rotation.z = HP;
      add(cyl(0.02,0.02,0.03,6), MET, 0.035, 1.28, z, sh).rotation.z = HP;
    }
    // shield braces back to carriage
    rod(V(0.6, 1.9, s*0.75), V(0.2, 0.96, s*0.5), 0.03, G2);
    rod(V(0.72, 1.4, s*1.15), V(0.4, 0.96, s*0.52), 0.03, G2);
  }
  // sight window (left plate) with frame and hinged cover
  add(box(0.06, 0.2, 0.22, 0.01), mats.dark, 0, 0.98 - 0.36 + 0.36, -0.42, sh);
  add(box(0.08, 0.04, 0.3, 0.01), G2, 0.01, 1.1, -0.42, sh);
  const cov = add(box(0.03, 0.2, 0.26, 0.01), G, 0.08, 1.2, -0.42, sh); cov.rotation.z = -0.8;
  // lower plate bolts
  for(let i=0;i<8;i++) add(cyl(0.02,0.02,0.03,6), MET, 0.035, 0.3, -1.0 + i*(2.0/7), sh).rotation.z = HP;

  // ================= SPLIT TRAILS =================
  const PX = -0.62, PY = 0.64, TL = 4.9, SPREAD = 0.46, DROP = 0.065;
  for(const s of [-1,1]){
    // hinge on lower carriage
    add(box(0.32, 0.36, 0.16, 0.03), G2, PX+0.05, PY, s*0.36);
    add(cyl(0.06,0.06,0.5,8), MET, PX, PY, s*0.36);              // vertical hinge pin
    const O = group(PX, 0, s*0.36); O.rotation.y = s*SPREAD;
    const I = group(0, PY, 0, O); I.rotation.z = DROP;
    // box-section beam, tapering
    extrude([[0.05,-0.2],[0.05,0.18],[-TL,0.1],[-TL,-0.1]], 0.28, G, 0, I, 0.03);
    // top cover plate & bottom flange
    add(box(TL*0.8, 0.03, 0.32, 0.01), G2, -TL*0.45, 0.145 - 0.02, 0, I).rotation.z = 0.016;
    // inspection covers / lightening plates on side
    for(let i=0;i<3;i++){
      const x = -1.0 - i*1.1;
      add(box(0.42, 0.14, 0.02, 0.01), G2, x, 0.0, s*0.145, I);
      add(box(0.42, 0.14, 0.02, 0.01), G2, x, 0.0, -s*0.145, I);
    }
    // team-colour bands on both side faces
    add(box(0.9, 0.1, 0.012, 0.004), team, -2.45, 0.02, 0.146, I);
    add(box(0.9, 0.1, 0.012, 0.004), team, -2.45, 0.02, -0.146, I);
    // handspikes: rails along the top with lifting handles
    for(const hx of [-3.6, -4.55]){
      const hz = s*0.0;
      rod(V(hx, 0.1, -0.16), V(hx, 0.24, -0.2), 0.018, MET, I);
      rod(V(hx, 0.1, 0.16), V(hx, 0.24, 0.2), 0.018, MET, I);
      rod(V(hx, 0.24, -0.22), V(hx, 0.24, 0.22), 0.02, MET, I);
    }
    // end handspike sockets / crossbar handles at trail end
    rod(V(-TL+0.1, 0.0, -0.38), V(-TL+0.1, 0.0, 0.38), 0.025, MET, I);
    for(const e of [-1,1]) add(cyl(0.035,0.035,0.12,8), mats.dark, -TL+0.1, 0, e*0.42, I).rotation.x = HP;
    // folding castor wheel (raised, stowed on top near the end)
    add(box(0.24, 0.08, 0.22, 0.02), G2, -3.95, 0.14, 0, I);        // bracket
    for(const e of [-1,1]) add(box(0.36, 0.05, 0.03, 0.01), G2, -4.1, 0.2, e*0.1, I);   // fork arms
    zcyl(0.15, 0.1, mats.rubber, -4.25, 0.3, 0, I, 12);
    zcyl(0.07, 0.22, MET, -4.25, 0.3, 0, I, 8);
    rod(V(-3.95, 0.18, 0), V(-4.25, 0.3, 0), 0.03, MET, I);        // castor pivot strut
    // spade: dug into the ground at trail end (in yaw-only frame, world-height)
    const ex = -TL*Math.cos(DROP), ey = PY - TL*Math.sin(DROP);
    const sp = add(box(0.07, 0.62, 0.78, 0.02), G2, ex - 0.12, 0.3, 0, O); sp.rotation.z = -0.32;
    for(const e of [-1,1]){ const rib = add(box(0.3, 0.42, 0.04, 0.01), G2, ex - 0.02, ey - 0.12, e*0.2, O); rib.rotation.z = -0.3; }
    add(box(0.07, 0.08, 0.8, 0.01), MET, ex - 0.2, 0.04, 0, O).rotation.z = -0.32;   // spade cutting edge
    // ground spoil around the spade
    add(box(0.35, 0.06, 0.85, 0.02), M(0x5a4a34), ex - 0.42, 0.03, 0, O);
    // trail clamp near hinge
    add(box(0.3, 0.06, 0.34, 0.02), G2, -0.4, 0.17, 0, I);
    // stowage: tool box on the trail top
    add(box(0.6, 0.16, 0.26, 0.03), G2, -1.6, 0.2, 0, I);
    for(const xx of [-1.75, -1.45]) add(box(0.03, 0.17, 0.27, 0.004), mats.dark, xx, 0.2, 0, I);
  }
  // towing eye (lunette) on the right trail end, laid on top of the trail
  // trail locking bar on lower carriage rear
  add(box(0.16, 0.12, 0.9, 0.03), MET, -0.8, 0.48, 0);

  // lunette: compute end of right trail in carriage coords
  { const ex = PX - TL*Math.cos(DROP)*Math.cos(SPREAD), ez = 0.36 + TL*Math.cos(DROP)*Math.sin(SPREAD), ey = PY - TL*Math.sin(DROP);
    const lu = add(new THREE.TorusGeometry(0.11, 0.03, 6, 12), MET, ex - 0.02, ey + 0.15, ez - 0.02); lu.rotation.x = HP;
    add(box(0.2, 0.06, 0.08, 0.01), MET, ex + 0.12, ey + 0.13, ez - 0.08);
  }

  // ammunition: two shells resting against the left trail, touching it, plus a charge case
  { const ang = -SPREAD;
    const bx = PX - 1.2*Math.cos(ang), bz = -0.36 + 1.2*Math.sin(ang) - 0.0;
    for(let i=0;i<2;i++){
      const off = 0.25 + i*0.17;
      const cx = bx + Math.sin(-ang)*0 - 0.0, cz = bz - off;
      const sh1 = add(cyl(0.076, 0.076, 0.6, 10), M(0x6e7550), cx - i*0.05, 0.076, cz + 0.06); sh1.rotation.z = HP; sh1.rotation.y = -ang;
      const tip = add(cyl(0.0, 0.076, 0.24, 10), M(0x6e7550), 0, 0, 0); tip.position.set(cx - i*0.05 + Math.cos(ang)*0.42, 0.076, cz + 0.06 - Math.sin(ang)*0.42); tip.rotation.z = -HP; tip.rotation.y = -ang;
      const band = add(cyl(0.08, 0.08, 0.05, 10), mats.brass, 0, 0, 0); band.position.set(cx - i*0.05 + Math.cos(ang)*0.18, 0.076, cz + 0.06 - Math.sin(ang)*0.18); band.rotation.z = HP; band.rotation.y = -ang;
    }
  }
}});
