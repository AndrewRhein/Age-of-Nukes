registerVehicle({ id:'wallGate', name:'Concrete wall gate', nation:'United States', role:'Gate in a concrete wall', build(K){
  // ===== shared concrete-wall set kit (identical in 44-wall, 53-wall-corner, 54-wall-gate) =====
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const FOOT = 0.2;                 // footing slab top (underside y = 0)
  const FW = 2.05;                  // footing half-width
  const FL = 1.75;                  // T-wall base flange half-width
  const B = 0.06;                   // extrude bevel
  const TOP = 9.2;                  // finished top of panels
  const Y0 = 1.2, T0 = 0.56, T1 = 0.36;                 // stem foot height / foot + top half-thickness
  const half = y => T0 + (T1 - T0) * (y - Y0) / (TOP - Y0);
  const LEAN = Math.atan((T0 - T1) / (TOP - Y0));
  const BAND_Y = 7.2, BAND_H = 1.2;  // team band centre / height
  const CAP = 0.35;                  // coping cap height on posts

  const conc  = [paint(0xaba69b), paint(0xa39e93), paint(0xb1ab9f)];
  const footM = paint(0x8e8a81);
  const stain = paint(0x8c877d);
  const seal  = M(0x3a3936);
  const steel = mats.steel, dark = mats.dark;
  const galv  = M(0x7d8184, {roughness:0.55, metalness:0.2});
  const amber = M(0xf0a020, {roughness:0.4, emissive:new THREE.Color(0x3a2000)});
  const yell  = M(0xe2b21c, {roughness:0.7});
  const blk   = M(0x1d1d1d);

  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // part flat on a leaning stem face. side = +1 (+X face) or -1 (-X face). d = thickness normal to the face.
  function onFace(g, geo, mat, side, y, z, d, out=0){
    const m = add(geo, mat, side * (half(y) + d/2 - 0.004 + out), y, z, g);
    m.rotation.z = side * LEAN;
    return m;
  }

  // inverted-T profile (x, y); kit bevel grows the outline by B
  const prof = [
    [-(FL-B), FOOT-0.05], [FL-B, FOOT-0.05], [FL-B, 0.75-B], [1.5, 0.85-B],
    [T0-B, Y0], [T1-B, TOP-B], [-(T1-B), TOP-B], [-(T0-B), Y0], [-1.5, 0.85-B], [-(FL-B), 0.75-B]
  ];

  // footing slabs from z0 to z1 (flush), about 4 m each
  function footRun(g, z0, z1){
    const n = Math.max(1, Math.round((z1 - z0) / 4)), L = (z1 - z0) / n;
    for(let s=0;s<n;s++) add(box(FW*2, FOOT, L - 0.04, 0.03), footM, 0, FOOT/2, z0 + L/2 + s*L, g).name = 'footing';
  }

  // concertina razor wire from z0 to z1 (sits on the Y-brackets made by panelRun)
  const RR = 0.42, TILT = 0.32, CY = TOP + 0.36 + RR*Math.cos(TILT);
  function wireRun(g, z0, z1, inset0=0.3, inset1=0.3){
    const a = z0 + inset0, b = z1 - inset1;
    const NR = Math.max(2, Math.round((b - a) / 0.17) + 1);
    for(let r=0;r<NR;r++){
      const z = a + r * ((b - a) / (NR - 1));
      const c = group(0, CY, z, g); c.rotation.x = (r % 2 ? 1 : -1) * TILT;
      add(new THREE.TorusGeometry(RR, 0.03, 4, 14), galv, 0, 0, 0, c).name = 'coil';
      const ta = 0.35 + (r % 3) * 0.3, tb = 0.5 + (r % 2) * 0.35;   // barbs in mirrored pairs (same from both faces)
      for(const th of [ta, Math.PI - ta, -tb, Math.PI + tb]){
        const barb = add(box(0.11, 0.03, 0.05, 0.006), galv, RR*Math.cos(th), RR*Math.sin(th), 0, c);
        barb.rotation.z = th + Math.PI/2; barb.name = 'barb';
      }
    }
    const L = z1 - z0 - 0.04;
    for(const [x, y] of [[RR, CY], [-RR, CY], [0, CY - RR*Math.cos(TILT)]]){
      const w = add(cyl(0.026, 0.026, L, 5), galv, x, y, (z0 + z1)/2, g); w.rotation.x = Math.PI/2; w.name = 'linewire';
    }
  }

  // floodlight on a wall face. hx = face offset at ym, lean = face lean. Identical when called with side +1 and -1.
  function flood(g, sd, z, ym, hx, lean, conduitTo){
    const face = (geo, mat, y, zz, d, out=0) => {
      const hh = hx + (ym - y) * Math.tan(lean);
      const m = add(geo, mat, sd*(hh + d/2 - 0.004 + out), y, zz, g); m.rotation.z = sd*lean; return m;
    };
    face(box(0.05, 0.6, 0.32, 0.01), galv, ym, z, 0.05).name = 'lampplate';
    add(box(0.75, 0.09, 0.09, 0.015), galv, sd*(hx + 0.37), ym + 0.2, z, g).name = 'lamparm';
    const br = add(box(0.06, 0.55, 0.06, 0.01), galv, sd*(hx + 0.2), ym - 0.02, z, g); br.rotation.z = sd*0.75; br.name = 'lampbrace';
    for(const dz of [-0.23, 0.23]) add(box(0.06, 0.3, 0.035, 0.008), galv, sd*(hx + 0.7), ym + 0.06, z + dz, g).name = 'yoke';
    add(box(0.08, 0.04, 0.5, 0.008), galv, sd*(hx + 0.7), ym + 0.23, z, g).name = 'yoke';
    const h = group(sd*(hx + 0.7), ym - 0.04, z, g); h.rotation.z = -sd*0.5;
    add(box(0.26, 0.34, 0.42, 0.03), dark, 0, 0, 0, h).name = 'lamphead';
    add(box(0.03, 0.27, 0.35, 0.006), mats.lamp, sd*0.135, 0, 0, h).name = 'lens';
    add(box(0.16, 0.025, 0.46, 0.006), dark, sd*0.1, 0.18, 0, h).name = 'visor';
    for(const fz of [-0.12, 0, 0.12]) add(box(0.05, 0.28, 0.025, 0.005), dark, -sd*0.15, 0, fz, h).name = 'fin';
    if(conduitTo == null) return;
    // conduit down the face to a junction box
    const cz = z + 0.12, yb = conduitTo, L = (ym - 0.3) - (yb + 0.17);
    face(cyl(0.028, 0.028, L, 6), galv, yb + 0.17 + L/2, cz, 0.056, 0.03).name = 'conduit';
    face(box(0.09, 0.34, 0.26, 0.015), galv, yb, cz, 0.09).name = 'junction';
    for(const y of [yb + 0.17 + L*0.3, yb + 0.17 + L*0.7]) face(box(0.03, 0.06, 0.12, 0.005), steel, y, cz, 0.03, 0.056).name = 'strap';
  }

  // rotating amber beacon on a flat top at height y
  function beacon(g, x, y, z){
    add(cyl(0.2, 0.24, 0.12, 10), galv, x, y + 0.06, z, g).name = 'beaconbase';
    add(cyl(0.15, 0.15, 0.24, 10), amber, x, y + 0.24, z, g).name = 'beacon';
    add(new THREE.SphereGeometry(0.15, 10, 5, 0, Math.PI*2, 0, Math.PI/2), amber, x, y + 0.36, z, g).name = 'beacondome';
    for(let k=0;k<4;k++){ const a = k*Math.PI/2 + Math.PI/4;
      add(box(0.03, 0.4, 0.03, 0.005), galv, x + Math.cos(a)*0.17, y + 0.3, z + Math.sin(a)*0.17, g).name = 'beaconcage'; }
    add(cyl(0.05, 0.05, 0.04, 8), galv, x, y + 0.53, z, g).name = 'beaconcage';
  }

  // run of n T-wall panels from z0 to z1 along local Z. o.end0/o.end1: half sealant joints at the ends.
  // o.lights: list of z for floodlights (placed on BOTH faces at the same z).
  function panelRun(g, z0, z1, n, o={}){
    const PW = (z1 - z0) / n, zc = i => z0 + PW/2 + i*PW;
    for(let i=0;i<n;i++) extrude(prof, PW, conc[(i + (o.shade||0)) % 3], zc(i), g, B).name = 'panel';
    for(let i=0;i<n;i++){
      const z = zc(i);
      // streak pattern chosen once per panel and used on both faces
      const sN = 1 + (rnd() < 0.5 ? 1 : 0), streaks = [];
      for(let k=0;k<sN;k++) streaks.push([1.2 + rnd()*1.8, (rnd() - 0.5) * (PW - 0.5), 0.08 + rnd()*0.08]);
      for(const sd of [1,-1]){
        onFace(g, box(0.03, BAND_H, PW - 0.26, 0.01), team, sd, BAND_Y, z, 0.03).name = 'teamband';
        for(const dz of [-0.55, 0.55]) for(const y of [2.0, 3.3, 4.6, 5.9, 8.3]){
          const hl = onFace(g, cyl(0.05, 0.05, 0.02, 8), dark, sd, y, z + dz, 0.02);
          hl.rotation.z = sd*LEAN + Math.PI/2; hl.name = 'tiehole';
        }
        for(const dz of [-0.55, 0.55]){   // cast-in base anchor sockets
          const so = onFace(g, cyl(0.09, 0.09, 0.03, 8), steel, sd, 1.55, z + dz, 0.03);
          so.rotation.z = sd*LEAN + Math.PI/2; so.name = 'socket';
        }
        for(const dz of [-0.45, 0.45]) add(box(0.03, 0.2, 0.42, 0.006), dark, sd*(FL + 0.004), FOOT + 0.1, z + dz, g).name = 'drain';
        add(box(0.07, 0.05, PW - 0.12, 0.01), seal, sd*(FL + 0.015), FOOT + 0.025, z, g).name = 'mortar';
        for(const dz of [-0.5, 0.5]){
          add(cyl(0.075, 0.075, 0.015, 8), galv, sd*1.9, FOOT + 0.0075, z + dz, g).name = 'washer';
          add(cyl(0.045, 0.045, 0.07, 6), steel, sd*1.9, FOOT + 0.045, z + dz, g).name = 'bolt';
        }
        for(const [L, dz, w] of streaks) onFace(g, box(0.012, L, w, 0.004), stain, sd, TOP - 0.06 - L/2, z + dz, 0.012).name = 'streak';
      }
      const lh = add(cyl(0.075, 0.075, half(8.75)*2 + 0.02, 10), dark, 0, 8.75, z, g); lh.rotation.z = Math.PI/2; lh.name = 'lifthole';
      for(const dz of [-0.6, 0.6]){
        add(box(0.26, 0.02, 0.26, 0.005), steel, 0, TOP + 0.01, z + dz, g).name = 'loopplate';
        const lp = add(new THREE.TorusGeometry(0.11, 0.024, 5, 8, Math.PI), steel, 0, TOP + 0.015, z + dz, g);
        lp.rotation.y = Math.PI/2; lp.name = 'liftloop';
      }
      // Y-bracket for the razor wire
      add(box(0.36, 0.03, 0.2, 0.008), galv, 0, TOP + 0.015, z, g).name = 'bracketbase';
      add(box(0.06, 0.32, 0.06, 0.01), galv, 0, TOP + 0.19, z, g).name = 'bracketpost';
      add(box(0.34, 0.04, 0.08, 0.01), galv, 0, TOP + 0.35, z, g).name = 'saddle';
      for(const sx of [1,-1]){
        const arm = add(box(0.05, 0.36, 0.05, 0.01), galv, sx*0.27, TOP + 0.5, z, g);
        arm.rotation.z = -sx*0.5; arm.name = 'bracketarm';
      }
    }
    // joints between panels: sealant strip in each V-groove, cap clamp, cable-loop connectors on both faces
    for(let k=1;k<n;k++){
      const z = z0 + k*PW;
      for(const sd of [1,-1]){
        const j = add(box(0.03, TOP - 1.35, 0.05, 0.005), seal, sd*(half(5.2) - 0.02), 5.2, z, g); j.rotation.z = sd*LEAN; j.name = 'joint';
        add(box(0.03, 0.4, 0.05, 0.005), seal, sd*(FL - 0.015), FOOT + 0.28, z, g).name = 'joint';
        for(const y of [2.6, 5.3]){
          onFace(g, box(0.04, 0.3, 0.46, 0.008), galv, sd, y, z, 0.04, 0.02).name = 'connector';
          for(const dz of [-0.14, 0.14]){
            const bt = onFace(g, cyl(0.035, 0.035, 0.05, 6), steel, sd, y, z + dz, 0.05, 0.05);
            bt.rotation.z = sd*LEAN + Math.PI/2; bt.name = 'connbolt';
          }
        }
      }
      add(box(0.34, 0.03, 0.34, 0.008), galv, 0, TOP + 0.015, z, g).name = 'clamp';
      for(const dz of [-0.1, 0.1]) add(cyl(0.035, 0.035, 0.05, 6), steel, 0, TOP + 0.045, z + dz, g).name = 'clampbolt';
    }
    for(const [on, ez, dir] of [[o.end0, z0, 1], [o.end1, z1, -1]]){
      if(!on) continue;
      for(const sd of [1,-1]){
        const j = add(box(0.03, TOP - 1.35, 0.025, 0.004), seal, sd*(half(5.2) - 0.02), 5.2, ez + dir*0.0125, g); j.rotation.z = sd*LEAN; j.name = 'joint';
        add(box(0.03, 0.4, 0.025, 0.004), seal, sd*(FL - 0.015), FOOT + 0.28, ez + dir*0.0125, g).name = 'joint';
      }
    }
    for(const lz of (o.lights || [])) for(const sd of [1,-1]) flood(g, sd, lz, 8.35, half(8.35), LEAN, 5.6);
  }

  // square post block (corner post or gate jamb): centre (cx, cz), half-sizes hx (along X) and hz (along Z).
  // Stands on a flange plinth as tall as the T-wall base, rises to TOP and carries a coping cap.
  function post(g, cx, cz, hx, hz, px, pz, faces, diag){
    add(box(px*2, 0.95 - FOOT + 0.02, pz*2, 0.06), conc[1], cx, (0.95 + FOOT)/2, cz, g).name = 'postplinth';
    add(box(hx*2, TOP - 0.95 + 0.02, hz*2, 0.08), conc[2], cx, (TOP + 0.95)/2, cz, g).name = 'post';
    add(box(hx*2 + 0.3, CAP, hz*2 + 0.3, 0.06), conc[0], cx, TOP + CAP/2, cz, g).name = 'postcap';
    // faces: list of [nx, nz] outward normals that get the full face dress
    for(const [nx, nz, mode] of faces){
      const along = nx ? hz : hx, off = nx ? hx : hz;
      const P = (d, y, t) => [cx + nx*(off + d), y, cz + nz*(off + d)];
      const sz = (w, h, d) => nx ? box(d, h, w, 0.01) : box(w, h, d, 0.01);
      let p = P(0.015, BAND_Y);
      if(mode === 2){   // end face with a gate pocket slot: band split either side of the slot
        const w = along - 0.05 - 0.34;
        for(const t of [-1, 1]) add(sz(w, BAND_H, 0.03), team, p[0] + (nx ? 0 : t*(0.34 + w/2)), p[1], p[2] + (nx ? t*(0.34 + w/2) : 0), g).name = 'teamband';
      } else add(sz(along*2 - 0.1, BAND_H, 0.03), team, ...p, g).name = 'teamband';
      if(mode) for(const t of [-0.55, 0.55]) for(const y of [2.0, 3.3, 4.6, 5.9, 8.3]){
        p = P(0.01, y); const ti = add(cyl(0.05, 0.05, 0.02, 8), dark, p[0] + (nx ? 0 : t), y, p[2] + (nx ? t : 0), g);
        if(nx) ti.rotation.z = Math.PI/2; else ti.rotation.x = Math.PI/2; ti.name = 'tiehole';
      }
      // vertical chamfer-edge strips of the cast block
      for(const t of [-1, 1]){
        p = P(0.01, (TOP + 0.95)/2);
        add(sz(0.05, TOP - 1.4, 0.02), seal, p[0] + (nx ? 0 : t*(along - 0.2)), p[1], p[2] + (nx ? t*(along - 0.2) : 0), g).name = 'castline';
      }
      p = P(0.015, 0.95 + 0.06); add(sz(along*2 - 0.1, 0.1, 0.03), seal, ...p, g).name = 'bedjoint';
    }
    // steel angle guards on the four vertical edges, bolted through both legs
    const GH = TOP - 0.95 - 0.1, GY = 0.95 + 0.05 + GH/2;
    for(const ex of [-1, 1]) for(const ez of [-1, 1]){
      const x = cx + ex*hx, z = cz + ez*hz;
      add(box(0.03, GH, 0.24, 0.006), galv, x + ex*0.01, GY, z - ez*0.1, g).name = 'edgeguard';
      add(box(0.24, GH, 0.03, 0.006), galv, x - ex*0.1, GY, z + ez*0.01, g).name = 'edgeguard';
      for(let k=0;k<6;k++){
        const y = 1.4 + k*1.45;
        const b1 = add(cyl(0.035, 0.035, 0.04, 6), steel, x + ex*0.03, y, z - ez*0.12, g); b1.rotation.z = Math.PI/2; b1.name = 'guardbolt';
        const b2 = add(cyl(0.035, 0.035, 0.04, 6), steel, x - ex*0.12, y, z + ez*0.03, g); b2.rotation.x = Math.PI/2; b2.name = 'guardbolt';
      }
    }
    // lifting loops at the cap corners, drip grooves under the cap
    for(const ex of [-1, 1]) for(const ez of [-1, 1]){
      const x = cx + ex*(hx - 0.25), z = cz + ez*(hz - 0.25);
      add(box(0.24, 0.02, 0.24, 0.005), steel, x, TOP + CAP + 0.01, z, g).name = 'loopplate';
      const lp = add(new THREE.TorusGeometry(0.1, 0.022, 5, 8, Math.PI), steel, x, TOP + CAP + 0.015, z, g);
      lp.rotation.y = Math.PI/4 * (ex*ez); lp.name = 'liftloop';
    }
    for(const ex of [-1, 1]) add(box(0.02, 0.05, hz*2 + 0.2, 0.005), seal, cx + ex*(hx + 0.155), TOP + 0.08, cz, g).name = 'drip';
    for(const ez of [-1, 1]) add(box(hx*2 + 0.2, 0.05, 0.02, 0.005), seal, cx, TOP + 0.08, cz + ez*(hz + 0.155), g).name = 'drip';
    // team-colour band round the coping cap
    for(const ex of [-1, 1]) add(box(0.03, 0.14, hz*2 + 0.24, 0.005), team, cx + ex*(hx + 0.165), TOP + CAP*0.62, cz, g).name = 'capband';
    for(const ez of [-1, 1]) add(box(hx*2 + 0.24, 0.14, 0.03, 0.005), team, cx, TOP + CAP*0.62, cz + ez*(hz + 0.165), g).name = 'capband';
    // anchor bolts round the plinth top
    for(const ex of [-1, 1]) for(const ez of [-1, 1]) for(const [ox, oz] of [[0.4, 0], [0, 0.4]]){
      const x = cx + ex*(Math.max(px, hx + 0.3) - 0.25 - ox), z = cz + ez*(Math.max(pz, hz + 0.3) - 0.25 - oz);
      if(Math.abs(x - cx) < hx + 0.08 && Math.abs(z - cz) < hz + 0.08) continue;
      add(cyl(0.07, 0.07, 0.015, 8), galv, x, 0.95 + 0.0075, z, g).name = 'washer';
      add(cyl(0.04, 0.04, 0.07, 6), steel, x, 0.95 + 0.045, z, g).name = 'bolt';
    }
    // optional floodlights on the four edges, aimed out along the diagonals
    if(diag) for(let k=0;k<4;k++){
      const d = group(cx, 0, cz, g); d.rotation.y = Math.PI/4 + k*Math.PI/2;
      flood(d, 1, 0, 8.35, Math.hypot(hx, hz) - 0.12, 0, null);
    }
    beacon(g, cx, TOP + CAP, cz);
  }
  // ===== end shared kit =====
  // ---- gate segment: z = -10..+10 (flush ends), centred on x = 0, identical from +X and -X ----
  // T-wall stubs z = ±6.6..±10, jamb posts z = ±5..±6.6, 10 m opening closed by two pocket-sliding steel leaves on a ground rail.
  const R = K.root;
  const JX = 1.0, JZ0 = 5.0, JZ1 = 6.6, JC = (JZ0 + JZ1)/2, JH = (JZ1 - JZ0)/2;
  const gateM  = paint(0x5e6368);
  const frameM = paint(0x484c51);
  const rubber = mats.rubber;
  const sgreen = M(0x2fbf5a, {roughness:0.4, emissive:new THREE.Color(0x0a3014)});
  const sred   = M(0xb3281c, {roughness:0.4});

  // footing, stubs, wire
  footRun(R, -10, -JZ0); footRun(R, JZ0, 10);
  add(box(FW*2, FOOT, 2*JZ0 - 0.04, 0.03), footM, 0, FOOT/2, 0, R).name = 'sill';
  panelRun(R, JZ1, 10, 2, {end1:true, shade:0});
  panelRun(R, -10, -JZ1, 2, {end0:true, shade:1});
  wireRun(R, JZ1, 10, 0.27, 0.3);
  wireRun(R, -10, -JZ1, 0.3, 0.27);

  for(const s of [1, -1]){
    const cz = s*JC;
    post(R, 0, cz, JX, JH, FL, JH, [[1,0,1],[-1,0,1],[0,-s,2]]);
    // floodlight on both faces of each jamb
    for(const sd of [1,-1]) flood(R, sd, cz - s*0.12, 8.35, JX, 0, 5.6);
    // razor-wire tie-off bracket on the jamb cap
    { const a = group(0, TOP + CAP, s*(JZ1 - 0.12), R);
      add(box(0.5, 0.04, 0.24, 0.008), galv, 0, 0.02, 0, a).name = 'wireanchor';
      add(box(0.06, 0.3, 0.06, 0.01), galv, 0, 0.19, 0, a).name = 'wireanchor';
      add(box(0.34, 0.04, 0.08, 0.01), galv, 0, 0.35, 0, a).name = 'wireanchor';
      for(const sx of [1,-1]){ const arm = add(box(0.05, 0.36, 0.05, 0.01), galv, sx*0.27, 0.5, 0, a); arm.rotation.z = -sx*0.5; arm.name = 'wireanchor'; } }
    // pocket slot in the jamb end face where the leaf runs in
    add(box(0.46, 8.4 - FOOT, 0.03), dark, 0, FOOT + (8.4 - FOOT)/2, s*(JZ0 - 0.012), R).name = 'pocketslot';
    // slot edge guards (steel angles) both sides of the slot
    for(const sx of [1,-1]) add(box(0.06, 8.4 - 0.95, 0.06, 0.01), galv, sx*0.26, 0.95 + (8.4 - 0.95)/2, s*(JZ0 - 0.02), R).name = 'slotguard';
    // guide rollers at the slot mouth, both sides of the leaf, low and high
    for(const y of [1.35, 8.0]){
      for(const sx of [1,-1]){
        add(box(0.16, 0.1, 0.22, 0.01), galv, sx*0.3, y + 0.22, s*(JZ0 - 0.11), R).name = 'guidebracket';
        add(cyl(0.07, 0.07, 0.34, 10), dark, sx*0.25, y, s*(JZ0 - 0.11), R).name = 'guideroller';
        add(cyl(0.025, 0.025, 0.12, 6), galv, sx*0.25, y + 0.2, s*(JZ0 - 0.11), R).name = 'guideaxle';
      }
    }
    // red/green traffic signals on the end face, one each side of the slot (same from both faces)
    for(const sx of [1,-1]){
      const ez = s*(JZ0 - 0.1);
      add(box(0.32, 0.72, 0.2, 0.03), dark, sx*0.62, 3.2, ez, R).name = 'signal';
      add(box(0.06, 0.4, 0.06, 0.01), galv, sx*0.62, 2.7, s*(JZ0 - 0.03), R).name = 'signalbracket';
      for(const [y, m] of [[3.38, sred], [3.02, sgreen]]){
        const l = add(cyl(0.1, 0.1, 0.04, 10), m, sx*0.62, y, s*(JZ0 - 0.21), R); l.rotation.x = Math.PI/2; l.name = 'signallens';
        add(box(0.26, 0.03, 0.12, 0.006), dark, sx*0.62, y + 0.13, s*(JZ0 - 0.25), R).name = 'signalvisor';
      }
    }
  }

  // ground rail on the sill, running into both pockets
  const RL = 2*JZ0 + 0.6;
  add(box(0.42, 0.03, RL, 0.006), steel, 0, FOOT + 0.015, 0, R).name = 'railplate';
  add(box(0.12, 0.1, RL, 0.01), galv, 0, FOOT + 0.08, 0, R).name = 'rail';
  for(let k=0;k<=16;k++){
    const z = -4.8 + k*0.6;
    for(const sx of [1,-1]){
      add(box(0.09, 0.05, 0.13, 0.01), steel, sx*0.15, FOOT + 0.055, z, R).name = 'railclip';
      add(cyl(0.03, 0.03, 0.07, 6), steel, sx*0.17, FOOT + 0.065, z, R).name = 'railbolt';
    }
  }
  // painted hazard stripes on the sill, both sides of the rail (mirrored)
  for(const sx of [1,-1]){
    add(box(0.8, 0.012, 2*JZ0 - 0.2, 0.003), yell, sx*0.85, FOOT + 0.006, 0, R).name = 'sillpaint';
    for(let k=0;k<12;k++){
      const z = -4.5 + k*0.8, xa = sx*0.47, xb = sx*1.23;
      plate([[xa, z], [xa, z + 0.3], [xb, z + 0.6], [xb, z + 0.3]], FOOT + 0.006, FOOT + 0.016, blk, R, 0.002).name = 'sillstripe';
    }
  }

  // parallelogram stripe in a leaf face: u along z, v along y; geometry thin along x
  function para(u0, v0, w, h, sl, mat, x, zc, sd, parent){
    const pts = [[0,0],[w,0],[w+sl,h],[sl,h]].map(([a,b]) => new THREE.Vector2(a - (w+sl)/2, b - h/2));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth:0.02, bevelEnabled:false});
    g.translate(0, 0, -0.01); g.rotateY(-Math.PI/2);
    const m = add(g, mat, x, v0 + h/2, zc + u0 + (w+sl)/2, parent); m.name = 'hazard';
    if(sd < 0) m.scale.z = -1;     // mirror so it reads the same from the -X face
    return m;
  }

  // ---- the two leaves (closed) ----
  const YB = 0.62, YT = 8.15, LEAD = 0.06, OUT = JZ0 + 0.3;
  for(const s of [1, -1]){
    const zi = s*LEAD, zo = s*OUT, L = OUT - LEAD, zm = (zi + zo)/2;
    add(box(0.1, YT - YB - 0.2, L - 0.1, 0.02), gateM, 0, (YB + YT)/2, zm, R).name = 'leafplate';
    add(box(0.36, 0.42, L, 0.03), frameM, 0, YB + 0.21, zm, R).name = 'leafbottom';
    add(box(0.34, 0.3, L, 0.03), frameM, 0, YT - 0.15, zm, R).name = 'leaftop';
    add(box(0.32, BAND_H + 0.1, L, 0.03), frameM, 0, BAND_Y, zm, R).name = 'leafbandrail';
    for(const y of [2.9, 4.75]) add(box(0.3, 0.16, L, 0.02), frameM, 0, y, zm, R).name = 'leafrail';
    // stiles (z positions measured from the meeting edge)
    const st = [0.14, 1.45, 2.75, 4.05, L - 0.08];
    st.forEach((u, k) => add(box(k ? 0.3 : 0.36, YT - YB, k ? 0.16 : 0.28, 0.02), frameM, 0, (YB + YT)/2, zi + s*u, R).name = 'stile');
    // rubber bumper on the meeting edge
    add(box(0.3, YT - YB - 0.4, LEAD, 0.01), rubber, 0, (YB + YT)/2, s*LEAD/2, R).name = 'bumper';
    // diagonal braces in every bay, both faces, same orientation
    const rows = [[YB + 0.42, 2.82], [2.98, 4.67], [4.83, BAND_Y - BAND_H/2 - 0.05]];
    for(let k=0;k<3;k++){
      const ua = st[k] + (k ? 0.08 : 0.14), ub = st[k+1] - 0.08, w = ub - ua;
      for(const [ya, yb] of rows){
        const h = yb - ya, len = Math.hypot(w, h);
        for(const sd of [1,-1]){
          const b = add(box(0.06, len, 0.12, 0.01), frameM, sd*0.08, (ya + yb)/2, zi + s*(ua + ub)/2, R);
          b.rotation.x = s*Math.atan2(w, h); b.name = 'brace';
          for(const [u, y, du, dy] of [[ua, ya, 1, 1], [ub, yb, -1, -1]])
            add(box(0.05, 0.24, 0.24, 0.008), frameM, sd*0.075, y + dy*0.12, zi + s*(u + du*0.12), R).name = 'gusset';
        }
      }
    }
    // last (pocket) bay gets a single horizontal stiffener per row
    for(const [ya, yb] of rows) add(box(0.22, 0.1, (st[4] - st[3]) - 0.16, 0.01), frameM, 0, (ya + yb)/2, zi + s*(st[3] + st[4])/2, R).name = 'stiffener';
    for(const sd of [1,-1]){
      // team band on the band rail, one segment per bay
      for(let k=0;k<4;k++){
        const ua = st[k] + 0.12, ub = st[k+1] - 0.12;
        add(box(0.03, BAND_H, ub - ua, 0.01), team, sd*0.175, BAND_Y, zi + s*(ua + ub)/2, R).name = 'teamband';
      }
      // hazard stripes on the bottom beam
      add(box(0.02, 0.34, L - 0.12, 0.005), yell, sd*0.19, YB + 0.21, zm, R).name = 'hazardbase';
      for(let k=0;k<9;k++){
        const u = 0.12 + k*0.55;
        para(s > 0 ? u : -u - 0.42, YB + 0.05, 0.22, 0.32, 0.2, blk, sd*0.2, zi, sd*s, R);
      }
      // hazard blocks up the lead stile
      add(box(0.02, 5.4, 0.24, 0.005), yell, sd*0.19, 1.05 + 2.7, zi + s*0.14, R).name = 'hazardbase';
      for(let k=0;k<6;k++) add(box(0.02, 0.45, 0.24, 0.004), blk, sd*0.2, 1.05 + 0.225 + k*0.9, zi + s*0.14, R).name = 'hazard';
      // bolts where stiles cross the rails
      st.forEach((u, k) => { for(const y of [YB + 0.21, 2.9, 4.75, BAND_Y - BAND_H/2 + 0.08]){
        if(k === 0 && y === YB + 0.21) continue;
        const bt = add(cyl(0.04, 0.04, 0.04, 6), steel, sd*(k ? 0.17 : 0.2), y, zi + s*u, R); bt.rotation.z = Math.PI/2; bt.name = 'bolt';
      }});
      // rivets along the top beam
      for(let k=0;k<9;k++){ const rv = add(cyl(0.035, 0.035, 0.03, 6), steel, sd*0.175, YT - 0.15, zi + s*(0.45 + k*0.55), R); rv.rotation.z = Math.PI/2; rv.name = 'rivet'; }
      // latch hasp near the meeting edge
      add(box(0.05, 0.3, 0.16, 0.01), steel, sd*0.205, 1.7, zi + s*0.14, R).name = 'latch';
      add(box(0.12, 0.05, 0.05, 0.01), steel, sd*0.25, 1.82, zi + s*0.14, R).name = 'latchbar';
      // pull handle on the lead stile
      for(const y of [2.2, 2.65]) add(box(0.12, 0.05, 0.05, 0.01), steel, sd*0.24, y, zi + s*0.14, R).name = 'handle';
      add(box(0.05, 0.55, 0.05, 0.01), steel, sd*0.3, 2.425, zi + s*0.14, R).name = 'handle';
    }
    // rail wheels: housing under the bottom beam, cheek plates, flanged wheel, axle
    for(const u of [0.9, 3.9]){
      const z = zi + s*u;
      add(box(0.34, 0.1, 0.7, 0.01), steel, 0, YB - 0.04, z, R).name = 'wheelhousing';
      for(const sx of [1,-1]) add(box(0.03, 0.26, 0.5, 0.006), steel, sx*0.11, 0.47, z, R).name = 'cheek';
      const wh = add(cyl(0.12, 0.12, 0.08, 12), dark, 0, 0.45, z, R); wh.rotation.z = Math.PI/2; wh.name = 'wheel';
      for(const sx of [1,-1]){ const f = add(cyl(0.15, 0.15, 0.02, 12), dark, sx*0.07, 0.45, z, R); f.rotation.z = Math.PI/2; f.name = 'flange'; }
      const ax = add(cyl(0.03, 0.03, 0.3, 6), galv, 0, 0.45, z, R); ax.rotation.z = Math.PI/2; ax.name = 'axle';
    }
  }
}});
