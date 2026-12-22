registerVehicle({ id:'typhoon-k', nation:'Russia', name:'KamAZ-63968 Typhoon-K', role:'MRAP armoured troop carrier (6×6)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  // +X front, +Y up, +Z right. Length ≈ 8.99 m (x -4.45 … 4.55), width 2.55, height ≈ 3.4
  const body  = paint(0x4b5634);
  const body2 = paint(0x434d2e);                 // slightly darker panels / doors
  const seam  = M(0x2c3220);
  const steel = mats.steel, dark = mats.dark, rub = mats.rubber, glass = mats.glass;
  const frameM = M(0x2f3324, {roughness:0.8});
  const white = M(0xe8e6dc);
  const amber = M(0xd98a1c, {roughness:0.5});
  const SIDES = [1, -1];

  // ===================================================== chassis + V-hull
  // ladder frame rails running the whole length
  for(const s of SIDES) add(box(8.3, 0.22, 0.14, 0.02), frameM, 0.1, 0.95, s*0.48).name = 'frame rail';
  // V-shaped blast hull under the troop module (visible between and below the wheels)
  frustum([[-3.8,-0.22],[1.6,-0.22],[1.6,0.22],[-3.8,0.22]],
          [[-3.95,-0.86],[1.75,-0.86],[1.75,0.86],[-3.95,0.86]], 0.6, 1.47, body2).name = 'V hull';
  // V-hull keel strip
  add(box(5.3, 0.06, 0.12, 0.02), seam, -1.1, 0.6, 0);
  // engine sump / lower cab tub under the cab
  add(box(2.45, 0.55, 1.58, 0.06), body2, 3.2, 1.2, 0).name = 'cab tub';
  add(box(2.2, 0.08, 1.2, 0.03), seam, 3.2, 0.93, 0);

  // ===================================================== wheels (r 0.64, w 0.45)
  const R = 0.64, TW = 0.45, TZ = 1.02;
  const axX = [3.25, -1.05, -2.55];
  function wheel(x, z, parent){
    const s = Math.sign(z) || 1;
    const g = group(x, R, z, parent);
    const t = add(cyl(R-0.02, R-0.02, TW, 22), rub, 0,0,0, g); t.rotation.x = Math.PI/2; t.name='tyre';
    const sw = add(new THREE.TorusGeometry(R-0.12, 0.055, 6, 22), rub, 0, 0, s*TW/2, g); sw.name='sidewall bead';
    const rim = add(cyl(0.37, 0.37, TW+0.03, 14), steel, 0,0,0, g); rim.rotation.x = Math.PI/2;
    const hub = add(cyl(0.2, 0.24, 0.1, 10), dark, 0,0, s*(TW/2+0.05), g); hub.rotation.x = Math.PI/2;
    // central tyre inflation: rotating union on hub + elbow pipe out to the rim valve
    const cti = add(cyl(0.06, 0.06, 0.08, 8), M(0x8a7a52), 0,0, s*(TW/2+0.13), g); cti.rotation.x = Math.PI/2; cti.name='CTIS union';
    const pipe = add(box(0.3, 0.035, 0.035, 0.008), M(0x8a7a52), 0.13, 0.0, s*(TW/2+0.12), g); pipe.name='CTIS pipe';
    add(box(0.05, 0.08, 0.06, 0.01), M(0x8a7a52), 0.27, 0.0, s*(TW/2+0.06), g);
    // lug nuts
    for(let i=0;i<4;i++){ const a = i/4*Math.PI*2 + 0.4; add(box(0.05,0.05,0.04,0.01), steel, Math.cos(a)*0.28, Math.sin(a)*0.28, s*(TW/2+0.02), g); }
    // tread blocks, staggered (directional)
    for(let i=0;i<10;i++){
      const a = i/10*Math.PI*2;
      const tb = add(box(0.06, 0.17, 0.19, 0.015), rub, Math.cos(a)*(R-0.005), Math.sin(a)*(R-0.005), (i%2?0.1:-0.1), g);
      tb.rotation.z = a; tb.name = 'tread';
    }
    return g;
  }
  for(const x of axX){
    for(const s of SIDES) wheel(x, s*TZ);
    const ax = add(cyl(0.08, 0.08, 2.0, 8), steel, x, R, 0); ax.rotation.x = Math.PI/2; ax.name='axle';
    add(box(0.42, 0.36, 0.5, 0.06), dark, x, R, 0).name = 'differential';
    // suspension link / spring from axle up to the frame
    for(const s of SIDES){ add(box(0.9, 0.08, 0.1, 0.02), steel, x, R+0.22, s*0.5); add(cyl(0.06,0.06,0.3,6), dark, x+0.2, R+0.15, s*0.62); }
  }

  // ===================================================== armoured cab (cab-over-engine)
  // lower cab section (full width, sits over front wheel), side profile with nose bevel
  extrude([[1.95,1.42],[4.42,1.42],[4.52,1.55],[4.52,2.08],[4.22,2.16],[1.95,2.16]], 2.5, body, 0, undefined, 0.05).name = 'cab lower';
  // upper cab with windscreen slope and slight side tumblehome
  frustum([[1.95,-1.25],[4.22,-1.25],[4.22,1.25],[1.95,1.25]],
          [[1.95,-1.12],[3.78,-1.12],[3.78,1.12],[1.95,1.12]], 2.16, 2.88, body).name = 'cab upper';
  // roof cap plate + sun visor lip over windscreen
  add(box(1.9, 0.06, 2.3, 0.02), body2, 2.88, 2.9, 0);
  const visor = add(box(0.22, 0.04, 2.24, 0.01), body2, 3.86, 2.88, 0); visor.rotation.z = -0.15;
  // windscreen: two armoured panes on the raked face
  const WS = 0.572;  // rake angle
  for(const s of SIDES){
    const p = add(box(0.03, 0.66, 1.0, 0.01), glass, 4.0+0.012, 2.52, s*0.53); p.rotation.z = WS; p.name='windscreen';
    const wip = add(box(0.02, 0.5, 0.025, 0.005), dark, 4.06, 2.36, s*0.4); wip.rotation.set(0.45*s, 0, WS); wip.name='wiper';
    add(box(0.05, 0.05, 0.08, 0.01), dark, 4.17, 2.18, s*0.48);
  }
  // windscreen frame (centre post + bottom sill)
  const post = add(box(0.06, 0.8, 0.07, 0.01), seam, 4.01, 2.52, 0); post.rotation.z = WS;
  add(box(0.08, 0.06, 2.3, 0.01), seam, 4.22, 2.17, 0);
  // side windows on upper cab, tilted with the side faces
  for(const s of SIDES){
    const w = add(box(0.85, 0.42, 0.03, 0.01), glass, 3.05, 2.52, s*1.195); w.rotation.x = -0.177*s; w.name='cab side window';
    const wf = add(box(0.95, 0.5, 0.02, 0.01), seam, 3.05, 2.52, s*1.185); wf.rotation.x = -0.177*s;
    // small rear quarter vision block
    const q = add(box(0.3, 0.3, 0.03, 0.01), glass, 2.3, 2.52, s*1.195); q.rotation.x = -0.177*s;
  }
  // doors (panel, outline, handle, hinges, step) on both sides
  for(const s of SIDES){
    const z = s*1.255;
    add(box(1.05, 0.68, 0.025, 0.01), body2, 3.05, 1.8, z).name = 'door';
    add(box(1.05, 0.03, 0.03, 0.005), seam, 3.05, 1.45, z);   // door lower seam
    add(box(0.03, 0.72, 0.03, 0.005), seam, 2.52, 1.8, z);
    add(box(0.03, 0.72, 0.03, 0.005), seam, 3.58, 1.8, z);
    add(box(0.2, 0.05, 0.06, 0.01), steel, 2.75, 1.95, s*1.285).name = 'door handle';
    for(const y of [1.6, 2.02]) { const h = add(cyl(0.035,0.035,0.14,8), steel, 3.6, y, s*1.28); h.name='hinge'; }
    // team stripe across the door
    add(box(1.0, 0.14, 0.02), team, 3.05, 1.72, s*1.272).name = 'team stripe cab';
    // tactical number plate
    add(box(0.32, 0.18, 0.015), white, 3.98, 1.85, s*1.258);
    add(box(0.22, 0.04, 0.012), seam, 3.98, 1.86, s*1.266);
    // boarding steps under the door, bracketed to the cab tub
    for(const [y, ext] of [[1.05, 0.0],[0.72, 0.03]]){
      add(box(0.55, 0.04, 0.24, 0.01), steel, 2.45, y, s*(1.0+ext)).name = 'cab step';
    }
    add(box(0.05, 0.42, 0.05, 0.01), steel, 2.2, 0.92, s*1.0);
    add(box(0.05, 0.42, 0.05, 0.01), steel, 2.7, 0.92, s*1.0);
    add(box(0.05, 0.5, 0.42, 0.01), steel, 2.2, 1.18, s*0.88);
    // grab handle beside the door
    add(box(0.03, 0.55, 0.03, 0.005), steel, 2.12, 1.85, s*1.29);
    for(const y of [1.6, 2.1]) add(box(0.03, 0.03, 0.06, 0.005), steel, 2.12, y, s*1.27);
    // mirror on a long tubular arm from the A-pillar
    add(box(0.12, 0.12, 0.06, 0.01), steel, 3.88, 2.3, s*1.24);
    const arm = add(box(0.04, 0.04, 0.3, 0.01), steel, 3.95, 2.32, s*1.37); arm.rotation.y = -0.3*s; arm.name='mirror arm';
    add(box(0.04, 0.42, 0.04, 0.01), steel, 3.99, 2.48, s*1.5);
    add(box(0.07, 0.42, 0.22, 0.02), dark, 4.0, 2.62, s*1.55).name = 'mirror';
    add(box(0.07, 0.18, 0.15, 0.02), dark, 4.0, 2.2, s*1.54).name = 'mirror lower';
    // front wheel arch flare + mudflap
    for(const [dx, ry] of [[-0.62, 0.55],[0, 0],[0.62, -0.55]]){
      const f = add(box(0.62, 0.05, 0.5, 0.01), body2, 3.25+dx, 1.4 - Math.abs(dx)*0.15, s*1.02); f.rotation.z = ry*0.6; f.name='front fender';
    }
    add(box(0.03, 0.42, 0.42, 0.005), rub, 2.5, 1.1, s*1.02).name = 'mudflap';
  }
  // nose: grille slots, headlights in guards, bumper, tow hooks, winch fairlead
  add(box(0.04, 0.42, 1.5, 0.01), dark, 4.535, 1.82, 0).name = 'grille recess';
  for(let i=0;i<5;i++) add(box(0.05, 0.035, 1.42, 0.005), body2, 4.555, 1.66+i*0.08, 0).name = 'grille slat';
  for(const s of SIDES){
    add(box(0.12, 0.28, 0.34, 0.03), dark, 4.56, 1.86, s*0.98).name = 'headlight housing';
    const hl = add(cyl(0.09, 0.09, 0.04, 12), mats.lamp, 4.62, 1.92, s*0.98); hl.rotation.z = Math.PI/2; hl.name='headlight';
    add(box(0.04, 0.06, 0.1, 0.01), amber, 4.63, 1.76, s*0.98);
    // tubular guard over the light
    for(const dz of [-0.13, 0.13]) add(box(0.14, 0.03, 0.03, 0.005), steel, 4.66, 1.86, s*0.98+dz);
    add(box(0.03, 0.34, 0.03, 0.005), steel, 4.72, 1.86, s*0.98);
    add(box(0.03, 0.03, 0.32, 0.005), steel, 4.72, 1.86, s*0.98);
    // tow hooks on bumper
    add(box(0.18, 0.08, 0.1, 0.02), steel, 4.72, 1.12, s*0.62);
    const hk = add(new THREE.TorusGeometry(0.07, 0.025, 6, 10, Math.PI*1.4), dark, 4.76, 1.12, s*0.62); hk.rotation.x = Math.PI/2; hk.name='tow hook';
    // corner marker / width indicator rods
    add(cyl(0.012, 0.012, 0.4, 5), dark, 4.47, 2.25, s*1.22);
    add(box(0.04, 0.04, 0.04, 0.01), amber, 4.47, 2.46, s*1.22);
  }
  add(box(0.3, 0.32, 2.5, 0.05), body2, 4.6, 1.12, 0).name = 'front bumper';
  add(box(0.06, 0.06, 2.46, 0.01), seam, 4.76, 1.22, 0);
  add(box(0.08, 0.16, 0.4, 0.02), steel, 4.77, 1.08, 0).name = 'winch fairlead';
  add(box(0.36, 0.08, 1.4, 0.02), steel, 4.5, 0.94, 0).name = 'skid plate';
  // cab roof: beacon, small vents, roof hatch
  add(box(0.6, 0.06, 0.6, 0.02), body2, 2.6, 2.95, 0).name = 'cab hatch';
  add(box(0.16, 0.05, 0.05, 0.01), steel, 2.6, 3.0, 0.15);
  add(box(0.25, 0.08, 0.18, 0.02), dark, 3.3, 2.95, 0.7).name = 'cab vent';
  add(box(0.25, 0.08, 0.18, 0.02), dark, 3.3, 2.95, -0.7);
  add(cyl(0.05, 0.06, 0.08, 8), dark, 3.55, 2.96, -0.35);
  add(cyl(0.04, 0.04, 0.06, 8), amber, 3.55, 3.03, -0.35).name = 'beacon';

  // ===================================================== troop module
  const MX0 = -4.05, MX1 = 1.9, MY0 = 1.45, MY1 = 2.97, ZB = 1.275, ZT = 1.15;
  frustum([[MX0,-ZB],[MX1,-ZB],[MX1,ZB],[MX0,ZB]],
          [[MX0,-ZT],[MX1,-ZT],[MX1,ZT],[MX0,ZT]], MY0, MY1, body).name = 'troop module';
  const sideZ = y => ZB - (y-MY0)*(ZB-ZT)/(MY1-MY0);
  const TILT = Math.atan((ZB-ZT)/(MY1-MY0));
  // bottom belt rail + roof edge rail
  for(const s of SIDES){
    add(box(5.95, 0.08, 0.05, 0.01), body2, (MX0+MX1)/2, MY0+0.06, s*(ZB+0.01));
    add(box(5.95, 0.06, 0.06, 0.01), body2, (MX0+MX1)/2, MY1-0.02, s*(ZT+0.005));
  }
  // gasket between cab and module
  add(box(0.08, 0.7, 2.3, 0.01), rub, 1.93, 2.5, 0);
  // module side: armoured windows with firing ports, panel seams, stripes
  const winX = [1.25, 0.15, -1.0, -2.15, -3.3];
  for(const s of SIDES){
    for(const x of winX){
      const yw = 2.43, zw = sideZ(yw) + 0.02;
      const fr = add(box(0.5, 0.42, 0.05, 0.01), seam, x, yw, s*zw); fr.rotation.x = -TILT*s; fr.name='window frame';
      const gl = add(box(0.38, 0.3, 0.03, 0.01), glass, x, yw, s*(zw+0.02)); gl.rotation.x = -TILT*s; gl.name='armoured window';
      // firing port with plug below the window
      const yp = 1.98, zp = sideZ(yp) + 0.02;
      const fp = add(cyl(0.075, 0.085, 0.05, 10), body2, x, yp, s*zp); fp.rotation.x = Math.PI/2; fp.name='firing port';
      const pl = add(cyl(0.04, 0.04, 0.04, 8), dark, x, yp, s*(zp+0.03)); pl.rotation.x = Math.PI/2;
    }
    // vertical panel seams between windows
    for(const x of [0.7, -0.42, -1.58, -2.72]){
      const sm = add(box(0.025, 1.35, 0.02, 0.005), seam, x, 2.2, s*(sideZ(2.2)+0.005)); sm.rotation.x = -TILT*s;
    }
    // segmented team stripe along the module side (between ports and windows level)
    const stripeSeg = [[1.25,0.95],[0.15,0.95],[-1.0,0.95],[-2.15,0.95],[-3.3,0.95]];
    for(const [x,w] of stripeSeg){
      const y = 1.72, st = add(box(w, 0.16, 0.025), team, x, y, s*(sideZ(y)+0.01)); st.rotation.x = -TILT*s; st.name='team stripe module';
    }
    // bolt heads row along bottom
    for(let i=0;i<8;i++){ const x = 1.6 - i*0.72; add(box(0.05,0.05,0.04,0.01), seam, x, 1.56, s*(sideZ(1.56)+0.015)); }
  }
  // module front wall: small vision block above cab roof + cable conduit
  for(const s of SIDES){ add(box(0.04, 0.18, 0.35, 0.01), glass, 1.92, 2.96-0.12, s*0.55); }

  // ---------- roof
  // roof hatches (2) with hinges & handles
  for(const [x, z] of [[0.75, 0.45],[-2.9, -0.45],[-2.9, 0.45]]){
    add(box(0.72, 0.07, 0.72, 0.02), body2, x, MY1+0.03, z).name = 'roof hatch';
    add(box(0.5, 0.025, 0.5, 0.01), seam, x, MY1+0.075, z);
    add(cyl(0.03, 0.03, 0.3, 6), steel, x-0.38, MY1+0.06, z).rotation.x = Math.PI/2;
    add(box(0.05, 0.04, 0.18, 0.01), steel, x+0.2, MY1+0.09, z);
  }
  // air-conditioning unit (front of roof, left)
  add(box(0.95, 0.3, 0.8, 0.04), body2, 0.95, MY1+0.15, -0.55).name = 'A/C unit';
  for(const dx of [-0.22, 0.22]){
    add(cyl(0.16, 0.16, 0.04, 14), dark, 0.95+dx, MY1+0.31, -0.55).name = 'A/C fan';
    add(box(0.32, 0.015, 0.03, 0.005), steel, 0.95+dx, MY1+0.335, -0.55);
  }
  add(box(0.9, 0.18, 0.03, 0.01), dark, 0.95, MY1+0.13, -0.97).name = 'A/C grille';
  // A/C ducting down the roof
  add(box(0.6, 0.08, 0.14, 0.02), body2, 0.25, MY1+0.04, -0.55);
  // remote weapon station (centre roof)
  const RX = -1.05;
  add(cyl(0.48, 0.52, 0.1, 18), dark, RX, MY1+0.05, 0).name = 'RWS ring';
  const T = group(RX, MY1+0.1, 0);
  add(box(0.7, 0.14, 0.62, 0.04), body2, 0, 0.07, 0, T).name = 'RWS base';
  add(box(0.42, 0.26, 0.38, 0.04), body, -0.05, 0.27, 0, T).name = 'RWS cradle';
  add(box(0.45, 0.15, 0.08, 0.02), body2, 0.06, 0.27, 0.22, T);
  add(box(0.3, 0.22, 0.2, 0.03), body2, -0.05, 0.25, -0.3, T).name = 'ammo box';
  add(box(0.04, 0.1, 0.18, 0.01), steel, 0.12, 0.3, -0.18, T);
  // machine gun (PKTM/Kord)
  add(box(0.6, 0.11, 0.1, 0.02), dark, 0.38, 0.33, 0.04, T).name = 'MG receiver';
  const bar = add(cyl(0.025, 0.025, 0.8, 8), dark, 1.05, 0.33, 0.04, T); bar.rotation.z = Math.PI/2; bar.name='MG barrel';
  const sh = add(cyl(0.035, 0.035, 0.3, 8), dark, 0.8, 0.33, 0.04, T); sh.rotation.z = Math.PI/2;
  const fh = add(cyl(0.035, 0.03, 0.08, 8), dark, 1.47, 0.33, 0.04, T); fh.rotation.z = Math.PI/2; fh.name='flash hider';
  // sight / sensor head on the right side
  add(box(0.08, 0.2, 0.06, 0.01), steel, 0.05, 0.42, 0.22, T);
  add(box(0.26, 0.16, 0.18, 0.03), body2, 0.08, 0.52, 0.22, T).name = 'RWS sensor';
  add(box(0.02, 0.07, 0.07, 0.01), glass, 0.22, 0.54, 0.18, T);
  add(box(0.02, 0.05, 0.05, 0.01), glass, 0.22, 0.54, 0.27, T);
  // smoke dischargers on RWS sides
  for(const s of SIDES) for(let i=0;i<2;i++){
    const sd = add(cyl(0.04, 0.04, 0.2, 8), dark, 0.15, 0.14+i*0.09, s*0.36, T); sd.rotation.z = -Math.PI/2+0.4; sd.name='smoke discharger';
  }
  // roof grab rails along both roof edges
  for(const s of SIDES){
    add(box(5.4, 0.03, 0.03, 0.005), steel, -1.15, MY1+0.14, s*1.05).name = 'roof rail';
    for(const x of [1.5, -0.2, -1.8, -3.0, -3.8]) add(box(0.03, 0.14, 0.03, 0.005), steel, x, MY1+0.07, s*1.05);
  }
  // antennas on bases (rear roof corners)
  for(const s of SIDES){
    add(cyl(0.06, 0.08, 0.12, 8), dark, -3.75, MY1+0.06, s*0.95).name = 'antenna base';
    add(cyl(0.035, 0.035, 0.08, 6), steel, -3.75, MY1+0.16, s*0.95);
    add(cyl(0.008, 0.014, 1.5, 5), dark, -3.75, MY1+0.95, s*0.95).name = 'antenna whip';
  }
  // GLONASS puck
  add(cyl(0.07, 0.08, 0.05, 10), M(0xcfcfc4), -3.6, MY1+0.03, 0);

  // ---------- rear face
  const RXF = MX0;
  // rear door (left of centre), with window, hinges, handle
  add(box(0.04, 1.3, 0.86, 0.02), body2, RXF-0.02, 2.1, -0.48).name = 'rear door';
  add(box(0.04, 0.26, 0.3, 0.01), glass, RXF-0.045, 2.5, -0.48).name = 'rear door window';
  add(box(0.04, 0.32, 0.36, 0.01), seam, RXF-0.035, 2.5, -0.48);
  for(const y of [1.65, 2.5]) add(cyl(0.04, 0.04, 0.16, 8), steel, RXF-0.05, y, -0.93).name = 'door hinge';
  add(box(0.06, 0.05, 0.22, 0.01), steel, RXF-0.07, 2.05, -0.15).name = 'door handle';
  add(box(0.04, 0.04, 0.04, 0.01), steel, RXF-0.06, 2.05, -0.06);
  const fpr = add(cyl(0.07, 0.08, 0.05, 10), body2, RXF-0.06, 1.95, -0.48); fpr.rotation.z = Math.PI/2;
  // folding boarding ladder hanging from the door sill
  add(box(0.3, 0.06, 0.9, 0.02), steel, RXF-0.12, 1.44, -0.48).name = 'door sill step';
  for(const dz of [-0.4, 0.4]){
    const rl = add(box(0.05, 0.95, 0.05, 0.01), steel, RXF-0.28, 0.98, -0.48+dz); rl.rotation.z = -0.3; rl.name='ladder rail';
  }
  for(const [y, dx] of [[1.15, 0.2],[0.8, 0.31],[0.5, 0.4]]) add(box(0.22, 0.04, 0.82, 0.01), steel, RXF-dx-0.05, y, -0.48).name = 'ladder rung';
  // spare wheel on swing-out carrier (right of door)
  add(box(0.12, 1.1, 0.1, 0.02), steel, RXF-0.06, 2.1, 1.05).name = 'carrier post';
  add(box(0.12, 0.1, 1.0, 0.02), steel, RXF-0.06, 2.12, 0.58).name = 'carrier arm';
  const sp = group(RXF-0.36, 2.12, 0.58);
  sp.rotation.y = Math.PI/2;
  const st = add(cyl(R-0.03, R-0.03, 0.42, 20), rub, 0,0,0, sp); st.rotation.x = Math.PI/2; st.name='spare tyre';
  add(new THREE.TorusGeometry(R-0.13, 0.05, 6, 20), rub, 0,0,-0.22, sp);
  const sr = add(cyl(0.36, 0.36, 0.44, 14), steel, 0,0,0, sp); sr.rotation.x = Math.PI/2;
  const sh2 = add(cyl(0.16, 0.18, 0.14, 10), dark, 0,0,-0.25, sp); sh2.rotation.x = Math.PI/2;
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; const tb = add(box(0.06,0.17,0.19,0.015), rub, Math.cos(a)*(R-0.02), Math.sin(a)*(R-0.02), i%2?0.1:-0.1, sp); tb.rotation.z = a; }
  // rear lights clusters + reflectors (lower corners)
  for(const s of SIDES){
    add(box(0.06, 0.2, 0.3, 0.02), dark, RXF-0.03, 1.6, s*1.08).name = 'rear light housing';
    add(box(0.03, 0.07, 0.09, 0.01), mats.red, RXF-0.065, 1.63, s*1.0);
    add(box(0.03, 0.07, 0.09, 0.01), amber, RXF-0.065, 1.63, s*1.12);
    add(box(0.03, 0.05, 0.2, 0.01), white, RXF-0.065, 1.55, s*1.08);
    // rear corner grab handles
    add(box(0.05, 0.6, 0.03, 0.005), steel, RXF-0.06, 2.45, s*1.17);
  }
  // rear bumper + tow hitch + rear mudflaps
  add(box(0.24, 0.22, 2.4, 0.04), body2, RXF+0.02, 1.0, 0).name = 'rear bumper';
  for(const s of SIDES) add(box(0.3, 0.3, 0.12, 0.02), steel, RXF+0.12, 1.2, s*0.48);
  add(box(0.22, 0.14, 0.24, 0.03), steel, RXF-0.12, 1.0, 0.3).name = 'tow hitch';
  const pin = add(cyl(0.025, 0.025, 0.24, 6), dark, RXF-0.18, 1.0, 0.3);
  // rear number plate
  add(box(0.02, 0.14, 0.42, 0.005), white, RXF-0.11, 1.0, -0.65);

  // ---------- below the module: fenders, lockers, steps, jerrycans
  for(const s of SIDES){
    // tandem mudguard over both rear axles
    add(box(2.45, 0.05, 0.56, 0.01), body2, -1.8, 1.42, s*1.02).name = 'rear mudguard';
    for(const x of [-0.42, -3.18]){
      const f = add(box(0.5, 0.05, 0.56, 0.01), body2, x + (x>-1?-0.13:0.13), 1.3, s*1.02); f.rotation.z = x>-1?0.6:-0.6;
    }
    add(box(0.03, 0.45, 0.45, 0.005), rub, -3.35, 1.1, s*1.02).name = 'rear mudflap';
    add(box(0.05, 0.05, 0.4, 0.01), steel, -3.33, 1.36, s*1.02);
    // stowage lockers between front and rear wheels
    add(box(1.0, 0.5, 0.42, 0.04), body2, 0.95, 1.2, s*1.02).name = 'side locker';
    add(box(0.94, 0.03, 0.02, 0.005), seam, 0.95, 1.3, s*1.235);
    for(const dx of [-0.3, 0.3]) add(box(0.08, 0.06, 0.03, 0.01), steel, 0.95+dx, 1.36, s*1.24);
    // boarding step bar between wheels
    add(box(0.55, 0.04, 0.22, 0.01), steel, 0.08, 0.82, s*1.05).name = 'side step';
    add(box(0.05, 0.6, 0.05, 0.01), steel, 0.08, 1.12, s*0.96);
    // rear locker behind the last axle
    add(box(0.5, 0.5, 0.4, 0.04), body2, -3.72, 1.2, s*1.0).name = 'rear locker';
    add(box(0.08, 0.06, 0.03, 0.01), steel, -3.72, 1.36, s*1.215);
    // exhaust (right side only), fuel tank (left)
    if(s > 0){
      const ex = add(cyl(0.06, 0.06, 0.5, 8), dark, 2.0, 1.2, 1.12); ex.name='exhaust'; ex.rotation.z = Math.PI/2;
      add(box(0.1, 0.12, 0.1, 0.02), dark, 1.72, 1.2, 1.12);
    } else {
      add(box(0.75, 0.42, 0.35, 0.06), body2, 0.12, 1.25, -0.95).name = 'fuel tank';
      add(cyl(0.05, 0.05, 0.05, 8), dark, 0.3, 1.48, -0.95);
    }
  }
  // jerrycan rack on left rear side of the module
  const jy = 1.85;
  add(box(0.95, 0.05, 0.22, 0.01), steel, -3.5, 1.56, -(sideZ(1.56)+0.11)).name = 'jerrycan rack';
  add(box(0.95, 0.04, 0.04, 0.005), steel, -3.5, 2.02, -(sideZ(2.02)+0.21));
  for(const dx of [-0.42, 0.42]) add(box(0.04, 0.5, 0.2, 0.005), steel, -3.5+dx, 1.8, -(sideZ(1.8)+0.1));
  for(const dx of [-0.2, 0.2]){
    add(box(0.35, 0.46, 0.16, 0.03), M(0x3c4628), -3.5+dx, jy, -(sideZ(jy)+0.11)).name = 'jerrycan';
    add(box(0.06, 0.05, 0.04, 0.01), dark, -3.5+dx+0.09, jy+0.25, -(sideZ(jy)+0.11));
    add(box(0.25, 0.03, 0.12, 0.01), seam, -3.5+dx, jy+0.245, -(sideZ(jy)+0.11));
  }
  // tow cable / shovel stowage on right rear side
  add(box(0.8, 0.06, 0.08, 0.01), M(0x5a4a32), -3.5, 1.9, sideZ(1.9)+0.05).name = 'shovel handle';
  add(box(0.25, 0.2, 0.03, 0.01), dark, -3.0, 1.9, sideZ(1.9)+0.04);
  for(const x of [-3.8, -3.25]) add(box(0.04, 0.12, 0.08, 0.01), steel, x, 1.9, sideZ(1.9)+0.03);
  // side marker lights along module
  for(const s of SIDES) for(const x of [1.6, -1.6, -3.92]) add(box(0.06, 0.05, 0.03, 0.01), amber, x, 1.62, s*(sideZ(1.62)+0.02));
}});
