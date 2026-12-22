// GAZ Tigr-M — armoured light utility vehicle (4x4). Built from scratch.
// Axes: +X front, +Y up, +Z vehicle right. Units ≈ metres.
registerVehicle({ id:'tigr-m', nation:'Russia', name:'GAZ Tigr-M', role:'Armoured light utility vehicle (4×4)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;

  // ---------- materials ----------
  const body  = camo(['#56603a', '#a39468', '#352e22'], {scale:1.6, seed:19});
  const body2 = camo(['#56603a', '#a39468', '#352e22'], {scale:1.6, seed:23});
  const green = paint(0x4f5a34);
  const rimM  = paint(0x48512f);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass;
  const white = M(0xe9e6dc), black = M(0x161616);
  const amber = M(0xd98a1c, {roughness:0.5});
  const PI = Math.PI;

  // ---------- key dimensions ----------
  const XF = 2.66, XR = -2.78;          // front / rear body faces
  const HW = 1.10;                      // body half width
  const AX = 1.65, WR = 0.53, TZ = 1.0; // axle x, wheel radius, wheel centre z
  const Y0 = 0.62;                      // body underside
  const AR = 0.64;                      // wheel arch radius
  const YT = 1.40;                      // lower body (waist) top
  const YRoof = 2.02;

  // arch helper: points over a wheel arch, left→right (descending angle)
  const th0 = Math.asin((Y0 - WR) / AR);
  const arch = (cx, r, n=9) => { const p = []; for(let i=0;i<=n;i++){ const a = PI - th0 - (PI - 2*th0)*i/n; p.push([cx + Math.cos(a)*r, WR + Math.sin(a)*r]); } return p; };

  // ---------- lower body (side profile with wheel arches) ----------
  const prof = [[XR, Y0], ...arch(-AX, AR), ...arch(AX, AR), [2.46, Y0], [2.62, 0.80], [XF, 1.22], [2.56, 1.32], [0.85, YT], [XR, YT]];
  const hull = extrude(prof, HW*2, body, 0, undefined, 0.05); hull.name = 'lower body';
  // arch liners (dark wheel wells inboard of the tyres)
  for(const cx of [AX, -AX]){
    const pts = [...arch(cx, AR+0.01)].reverse().concat([[cx - AR, Y0 - 0.01]]).reverse();
    const lp = arch(cx, AR); const well = [...lp, [lp[lp.length-1][0], Y0+0.02], [lp[0][0], Y0+0.02]];
    extrude(well, 1.62, dark, 0, undefined, 0.0).name = 'wheel well';
  }
  // belly plate / chassis rails
  add(box(4.9, 0.16, 1.5, 0.04), dark, -0.15, Y0 - 0.06, 0).name = 'belly';
  for(const s of [-1, 1]) add(box(5.2, 0.14, 0.12, 0.02), steel, -0.1, Y0 - 0.02, s*0.55).name = 'frame rail';

  // flared fenders (arched bands proud of the body sides)
  for(const cx of [AX, -AX]) for(const s of [-1, 1]){
    const o = arch(cx, AR + 0.11, 10), i = arch(cx, AR, 10).reverse();
    const pts = [[o[0][0] - 0.06, Y0 + 0.02], ...o, [o[o.length-1][0] + 0.06, Y0 + 0.02], ...i];
    extrude(pts, 0.13, green, s*(HW + 0.04), undefined, 0.02).name = 'fender flare';
  }

  // bonnet hump + bonnet details
  extrude([[2.52, 1.30], [0.85, 1.38], [0.85, 1.47], [2.44, 1.40]], 1.46, body2, 0, undefined, 0.03).name = 'bonnet';
  const bonSlope = -Math.atan2(0.075, 1.6); // bonnet falls toward front
  for(const s of [-1, 1]){
    const v = add(box(0.55, 0.035, 0.34, 0.01), dark, 1.55, 1.475, s*0.36); v.rotation.z = bonSlope; v.name = 'bonnet louvre';
    for(let k=0;k<3;k++){ const sl = add(box(0.5, 0.02, 0.035, 0.005), steel, 1.55, 1.495, s*0.36 + (k-1)*0.1); sl.rotation.z = bonSlope; }
    const st = add(box(1.5, 0.012, 0.11, 0.004), team, 1.67, 1.468, s*0.62); st.rotation.z = bonSlope; st.name = 'bonnet stripe';
    add(box(0.1, 0.05, 0.06, 0.01), steel, 2.47, 1.36, s*0.55).name = 'bonnet latch';
  }

  // ---------- cabin (sloped greenhouse) ----------
  const cab = frustum([[0.85,-HW],[0.85,HW],[XR,HW],[XR,-HW]], [[0.42,-0.99],[0.42,0.99],[XR+0.06,0.99],[XR+0.06,-0.99]], YT, YRoof, body2);
  cab.name = 'cabin';
  // roof cap (slightly overhanging, chamfered)
  plate([[0.46,-0.97],[0.46,0.97],[XR+0.04,0.97],[XR+0.04,-0.97]], YRoof - 0.02, YRoof + 0.05, body, undefined, 0.025).name = 'roof';
  const sideTilt = Math.atan2(HW - 0.99, YRoof - YT);                 // inward lean of cabin sides
  const wsAng = Math.atan2(0.85 - 0.42, YRoof - YT);                  // windscreen lean
  const ws = (t) => [0.85 - (0.85-0.42)*t, YT + (YRoof-YT)*t];          // point up the windscreen face
  const sideZ = (y) => HW - (HW - 0.99) * (y - YT) / (YRoof - YT);

  // windscreen: two armoured panes, frame, centre post, wipers
  {
    const [mx, my] = ws(0.55);
    const nx = Math.cos(wsAng), ny = Math.sin(wsAng);
    const fr = add(box(0.03, 0.56, 1.9, 0.01), dark, mx + nx*0.005, my + ny*0.005, 0); fr.rotation.z = wsAng; fr.name = 'windscreen frame';
    for(const s of [-1, 1]){
      const p = add(box(0.03, 0.46, 0.82, 0.01), glass, mx + nx*0.02, my + ny*0.02, s*0.47); p.rotation.z = wsAng; p.name = 'windscreen pane';
      const [wx, wy] = ws(0.18);
      const wp = add(box(0.03, 0.03, 0.55, 0.005), black, wx + nx*0.04, wy + ny*0.04, s*0.45); wp.rotation.set(0.35*s, 0, wsAng); wp.name = 'wiper';
      add(cyl(0.025, 0.025, 0.05, 8), steel, wx + nx*0.02, wy + ny*0.02, s*0.2).rotation.z = wsAng - PI/2;
    }
    const cp = add(box(0.04, 0.5, 0.08, 0.01), body2, mx + nx*0.02, my + ny*0.02, 0); cp.rotation.z = wsAng; cp.name = 'centre post';
    // visor / rain strip above
    const [vx, vy] = ws(0.98);
    const vs = add(box(0.16, 0.03, 1.95, 0.01), green, vx + 0.04, vy + 0.03, 0); vs.name = 'visor';
  }

  // ---------- side: doors, windows, seams, handles, hinges, steps, stripes ----------
  const doors = [[0.80, -0.28], [-0.34, -0.98]];  // x front, x rear
  for(const s of [-1, 1]){
    const zs = s*(HW + 0.012);
    for(const [xa, xb] of doors){
      const w = xa - xb, xc = (xa + xb)/2;
      // lower door skin (proud panel)
      add(box(w - 0.05, 0.62, 0.03, 0.012), body, xc, 1.02, zs).name = 'door panel';
      // window: frame + glass, leaning with the cabin side
      const wy = 1.73, wz = s*(sideZ(wy) + 0.005);
      const f = add(box(w - 0.12, 0.38, 0.03, 0.01), dark, xc, wy, wz); f.rotation.x = -s*sideTilt; f.name = 'door window frame';
      const g = add(box(w - 0.2, 0.31, 0.03, 0.01), glass, xc, wy, s*(sideZ(wy) + 0.018)); g.rotation.x = -s*sideTilt; g.name = 'door window';
      // handle + backing plate
      add(box(0.16, 0.05, 0.03, 0.01), dark, xb + 0.16, 1.22, s*(HW + 0.03)).name = 'door handle plate';
      add(box(0.12, 0.025, 0.04, 0.008), steel, xb + 0.16, 1.22, s*(HW + 0.055)).name = 'door handle';
      // hinges on the front edge
      for(const hy of [0.88, 1.28]) add(cyl(0.025, 0.025, 0.12, 8), steel, xa - 0.04, hy, s*(HW + 0.035)).name = 'hinge';
      // team stripe segment on this door (waist band)
      add(box(w - 0.09, 0.09, 0.02, 0.006), team, xc, 1.315, s*(HW + 0.03)).name = 'door stripe';
    }
    // door seams (dark gaps) on the cabin upper
    for(const x of [0.82, -0.31, -1.0]){
      const sm = add(box(0.025, 0.56, 0.02, 0.005), black, x, 1.70, s*(sideZ(1.70) + 0.004)); sm.rotation.x = -s*sideTilt;
    }
    // rear quarter: small window + stripe + fender stripe
    { const wy = 1.73; const g = add(box(0.5, 0.26, 0.03, 0.01), glass, -1.65, wy, s*(sideZ(wy) + 0.01)); g.rotation.x = -s*sideTilt; g.name = 'rear side window';
      const f = add(box(0.58, 0.33, 0.02, 0.01), dark, -1.65, wy, s*(sideZ(wy) + 0.0)); f.rotation.x = -s*sideTilt; }
    add(box(1.62, 0.09, 0.02, 0.006), team, -1.93, 1.315, s*(HW + 0.012)).name = 'rear quarter stripe';
    add(box(1.4, 0.09, 0.02, 0.006), team, 1.65, 1.335, s*(HW + 0.012)).rotation.z = -Math.atan2(0.08, 1.7);
    // side step under doors on brackets
    add(box(1.7, 0.05, 0.2, 0.015), steel, 0.0, 0.5, s*(HW - 0.02)).name = 'side step';
    for(const x of [-0.7, 0.7]) add(box(0.06, 0.14, 0.14, 0.01), dark, x, 0.56, s*(HW - 0.08)).name = 'step bracket';
    // grab handle by the rear door
    add(cyl(0.018, 0.018, 0.4, 6), steel, -1.03, 1.12, s*(HW + 0.04)).name = 'grab handle';
    // mirror: arm from A-pillar + head
    {
      const arm = add(cyl(0.02, 0.02, 0.36, 6), steel, 0.86, 1.47, s*(HW + 0.16)); arm.rotation.x = PI/2; arm.name = 'mirror arm';
      add(box(0.06, 0.08, 0.08, 0.01), dark, 0.86, 1.47, s*(HW + 0.0)).name = 'mirror base';
      const st = add(cyl(0.015, 0.015, 0.2, 6), steel, 0.86, 1.56, s*(HW + 0.33)); st.name = 'mirror stalk';
      add(box(0.07, 0.3, 0.2, 0.02), dark, 0.84, 1.72, s*(HW + 0.33)).name = 'mirror head';
      add(box(0.02, 0.25, 0.16, 0.005), glass, 0.80, 1.72, s*(HW + 0.33)).name = 'mirror glass';
    }
    // mud flaps behind each wheel
    for(const cx of [AX, -AX]) add(box(0.03, 0.34, 0.32, 0.008), rubber, cx - 0.72, 0.45, s*(TZ + 0.02)).name = 'mud flap';
    // fuel filler (right only) / exhaust (left only)
    if(s > 0){
      add(cyl(0.07, 0.07, 0.04, 10), dark, -2.2, 1.1, HW + 0.02).rotation.x = PI/2;
    } else {
      const ex = add(cyl(0.05, 0.05, 0.6, 8), steel, 0.75, 0.52, -0.95); ex.rotation.z = PI/2; ex.name = 'exhaust';
      add(box(0.1, 0.08, 0.1, 0.01), dark, 0.5, 0.58, -0.95).name = 'exhaust hanger';
    }
  }

  // ---------- wheels ----------
  // tyre built from two staggered "gear" profiles → visible tread blocks
  function treadGeo(r, rIn, teeth, phase, width){
    const s = new THREE.Shape();
    for(let i=0;i<teeth;i++){
      const a0 = (i + phase)/teeth*PI*2, a1 = (i + phase + 0.55)/teeth*PI*2, am = (i + phase + 0.62)/teeth*PI*2, a2 = (i + phase + 0.93)/teeth*PI*2;
      const P = (a, rr) => [Math.cos(a)*rr, Math.sin(a)*rr];
      const pts = [P(a0, rIn), P(a0 + 0.02, r), P(a1, r), P(am, rIn), P(a2, rIn)];
      pts.forEach((p, k) => (i===0 && k===0) ? s.moveTo(p[0], p[1]) : s.lineTo(p[0], p[1]));
    }
    const g = new THREE.ExtrudeGeometry(s, {depth:width, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.015, bevelSegments:1});
    g.translate(0, 0, -width/2);
    return g;
  }
  const tA = treadGeo(WR - 0.015, WR - 0.055, 22, 0, 0.14), tB = treadGeo(WR - 0.015, WR - 0.055, 22, 0.5, 0.14);
  function wheel(parent, out){
    // out = +1 if outer face points +z
    add(tA, rubber, 0, 0, -0.08*out, parent).name = 'tyre tread';
    add(tB, rubber, 0, 0, 0.08*out, parent).name = 'tyre tread';
    const rim = add(cyl(0.3, 0.3, 0.32, 14), rimM, 0, 0, 0.02*out, parent); rim.rotation.x = PI/2; rim.name = 'rim';
    const hub = add(cyl(0.15, 0.17, 0.1, 10), green, 0, 0, 0.2*out, parent); hub.rotation.x = PI/2; hub.name = 'hub';
    const nuts = add(new THREE.TorusGeometry(0.22, 0.022, 4, 12), steel, 0, 0, 0.18*out, parent); nuts.name = 'lug ring';
    const cap = add(cyl(0.06, 0.07, 0.06, 8), steel, 0, 0, 0.27*out, parent); cap.rotation.x = PI/2; cap.name = 'CTIS valve';
  }
  for(const x of [AX, -AX]) for(const s of [-1, 1]){
    const g = group(x, WR, s*TZ); wheel(g, s);
  }
  // axles + differentials + suspension arms
  for(const x of [AX, -AX]){
    const a = add(cyl(0.07, 0.07, 1.75, 10), steel, x, WR, 0); a.rotation.x = PI/2; a.name = 'axle';
    add(box(0.42, 0.34, 0.36, 0.06), dark, x, WR - 0.05, 0).name = 'differential';
    for(const s of [-1, 1]){
      const sp = add(cyl(0.06, 0.06, 0.32, 8), dark, x + 0.12, WR + 0.18, s*0.62); sp.name = 'shock absorber';
      add(box(0.55, 0.08, 0.1, 0.02), steel, x - 0.2, WR + 0.02, s*0.5).name = 'suspension arm';
    }
  }

  // ---------- front: grille, headlights in guards, bumper, winch, bull bar, tow hooks ----------
  add(box(0.06, 0.4, 1.0, 0.015), black, XF + 0.0, 1.0, 0).name = 'grille recess';
  for(let k=0;k<5;k++) add(box(0.04, 0.035, 0.96, 0.008), green, XF + 0.025, 0.85 + k*0.075, 0).name = 'grille slat';
  add(box(0.05, 0.43, 0.06, 0.01), green, XF + 0.03, 1.0, 0).name = 'grille centre bar';
  for(const s of [-1, 1]){
    // headlight pod set into the guard
    const hz = s*0.82;
    add(box(0.1, 0.24, 0.3, 0.02), dark, XF - 0.01, 1.02, hz).name = 'headlight housing';
    const L = add(cyl(0.085, 0.085, 0.05, 12), mats.lamp, XF + 0.035, 1.05, hz - s*0.04); L.rotation.z = PI/2; L.name = 'headlight';
    add(box(0.04, 0.06, 0.08, 0.01), amber, XF + 0.035, 0.94, hz + s*0.08).name = 'indicator';
    // wire guard bars across the lamp
    for(const dz of [-0.07, 0.0, 0.07]) add(box(0.025, 0.26, 0.018, 0.004), steel, XF + 0.075, 1.02, hz + dz).name = 'lamp guard bar';
    add(box(0.11, 0.025, 0.3, 0.006), steel, XF + 0.035, 1.15, hz).name = 'lamp guard top';
    // tow hooks
    const th = add(new THREE.TorusGeometry(0.06, 0.018, 6, 10, PI*1.3), steel, XF + 0.2, 0.64, s*0.55); th.rotation.y = PI/2; th.name = 'tow hook';
    add(box(0.12, 0.08, 0.06, 0.01), dark, XF + 0.12, 0.66, s*0.55).name = 'tow hook mount';
  }
  // bumper
  add(box(0.2, 0.2, 2.18, 0.03), green, XF + 0.06, 0.7, 0).name = 'front bumper';
  add(box(0.03, 0.12, 0.42, 0.006), white, XF + 0.175, 0.72, -0.62).name = 'front number plate';
  add(box(0.012, 0.07, 0.36, 0.003), black, XF + 0.19, 0.72, -0.62);
  // winch: drum between frame horns + fairlead
  { const d = add(cyl(0.09, 0.09, 0.5, 10), steel, XF + 0.2, 0.68, 0.12); d.rotation.x = PI/2; d.name = 'winch drum';
    add(box(0.18, 0.2, 0.06, 0.01), dark, XF + 0.2, 0.68, -0.15).name = 'winch end';
    add(box(0.18, 0.2, 0.06, 0.01), dark, XF + 0.2, 0.68, 0.39).name = 'winch end';
    add(box(0.05, 0.1, 0.2, 0.01), steel, XF + 0.3, 0.7, 0.12).name = 'fairlead'; }
  // heavy bull bar: uprights from the bumper, top hoop, cross bars
  {
    const bx = XF + 0.3, bar = 0.035;
    for(const z of [-0.95, -0.42, 0.42, 0.95]){
      const u = add(cyl(bar, bar, 0.62, 8), dark, bx, 0.98, z); u.name = 'bull bar upright';
      const f = add(cyl(bar, bar, 0.2, 8), dark, bx - 0.1, 0.74, z); f.rotation.z = PI/2; f.name = 'bull bar mount';
    }
    const top = add(cyl(bar, bar, 1.96, 8), dark, bx, 1.28, 0); top.rotation.x = PI/2; top.name = 'bull bar top';
    const mid = add(cyl(bar*0.85, bar*0.85, 1.96, 8), dark, bx, 1.0, 0); mid.rotation.x = PI/2; mid.name = 'bull bar mid';
    for(const s of [-1, 1]){ const d = add(cyl(bar*0.8, bar*0.8, 0.62, 8), dark, bx, 1.0, s*0.68); d.rotation.x = PI/2 - s*0.45; d.name = 'bull bar diagonal'; }
  }

  // ---------- rear: door with spare wheel, lights, bumper, plate, jerrycans, hook ----------
  {
    const RZ = 0.15; // rear door centre (offset to the right)
    add(box(0.04, 1.2, 0.95, 0.015), body, XR - 0.015, 1.3, RZ).name = 'rear door';
    const rw = add(box(0.03, 0.26, 0.5, 0.01), glass, XR - 0.035, 1.78, RZ); rw.name = 'rear door window';
    for(const hy of [0.9, 1.7]) add(cyl(0.028, 0.028, 0.14, 8), steel, XR - 0.05, hy, RZ + 0.5).name = 'rear door hinge';
    add(box(0.04, 0.05, 0.14, 0.01), steel, XR - 0.05, 1.32, RZ - 0.4).name = 'rear door handle';
    // spare wheel carrier bolted to the door
    add(box(0.12, 0.5, 0.12, 0.02), dark, XR - 0.09, 1.2, RZ).name = 'spare carrier post';
    add(box(0.12, 0.1, 0.5, 0.02), dark, XR - 0.09, 1.18, RZ).name = 'spare carrier bar';
    const sp = group(XR - 0.32, 1.15, RZ); sp.rotation.y = PI/2; wheel(sp, -1);
    // tail lights (upper corners) and lower lamp clusters
    for(const s of [-1, 1]){
      add(box(0.05, 0.22, 0.12, 0.01), dark, XR - 0.02, 1.62, s*0.96).name = 'tail light housing';
      add(box(0.03, 0.08, 0.09, 0.006), mats.red, XR - 0.05, 1.67, s*0.96).name = 'tail light';
      add(box(0.03, 0.06, 0.09, 0.006), amber, XR - 0.05, 1.57, s*0.96).name = 'rear indicator';
      add(box(0.12, 0.08, 0.05, 0.01), dark, XR - 0.09, 1.62, s*0.96 - s*0.0).name = 'light guard';
    }
    // jerrycan rack on the rear left corner
    for(const k of [0, 1]){
      const z = -0.92 + k*0.0, y = 0.98 + k*0.0;
      const jz = -0.62 - k*0.28;
      add(box(0.18, 0.46, 0.25, 0.03), green, XR - 0.12, 0.98, jz).name = 'jerrycan';
      add(box(0.07, 0.06, 0.06, 0.01), dark, XR - 0.12, 1.24, jz + 0.06).name = 'jerrycan spout';
      add(box(0.21, 0.04, 0.27, 0.005), black, XR - 0.12, 1.06, jz).name = 'jerrycan strap';
    }
    add(box(0.16, 0.06, 0.6, 0.01), steel, XR - 0.1, 0.74, -0.76).name = 'jerrycan rack floor';
    add(box(0.04, 0.5, 0.6, 0.01), steel, XR - 0.02, 0.98, -0.76).name = 'jerrycan rack back';
    // rear bumper, plate, tow hitch
    add(box(0.18, 0.18, 2.16, 0.03), green, XR - 0.06, 0.68, 0).name = 'rear bumper';
    add(box(0.03, 0.12, 0.42, 0.006), white, XR - 0.16, 0.7, 0.45).name = 'rear number plate';
    add(box(0.012, 0.07, 0.36, 0.003), black, XR - 0.175, 0.7, 0.45);
    add(box(0.2, 0.12, 0.14, 0.02), dark, XR - 0.2, 0.6, 0.0).name = 'tow hitch';
    const hk = add(new THREE.TorusGeometry(0.06, 0.02, 6, 10, PI*1.4), steel, XR - 0.32, 0.6, 0.0); hk.rotation.y = PI/2; hk.name = 'pintle hook';
    // rear step
    add(box(0.22, 0.04, 0.5, 0.01), steel, XR - 0.14, 0.52, RZ).name = 'rear step';
    add(box(0.06, 0.14, 0.06, 0.01), dark, XR - 0.06, 0.58, RZ).name = 'rear step bracket';
  }

  // ---------- roof: hatch, ring mount, pintle MG with shield; antennas; rails; vents ----------
  const RY = YRoof + 0.05;
  {
    const hx = -0.75;
    add(cyl(0.48, 0.5, 0.08, 18), green, hx, RY + 0.04, 0).name = 'ring base';
    const ring = add(new THREE.TorusGeometry(0.47, 0.04, 6, 24), dark, hx, RY + 0.1, 0); ring.rotation.x = PI/2; ring.name = 'ring mount';
    // open hatch lid hinged at the rear, standing up as cover
    add(cyl(0.03, 0.03, 0.3, 8), steel, hx - 0.47, RY + 0.12, 0).rotation.x = PI/2;
    const lid = add(box(0.72, 0.06, 0.66, 0.02), green, hx - 0.47 - Math.cos(0.5)*0.36, RY + 0.12 + Math.sin(0.5)*0.36, 0); lid.rotation.z = -0.5; lid.name = 'hatch lid';
    const hh = add(box(0.05, 0.05, 0.3, 0.01), steel, hx - 0.47 - Math.cos(0.5)*0.5, RY + 0.17 + Math.sin(0.5)*0.5, 0); hh.rotation.z = -0.5; hh.name = 'hatch handle';
    // pintle on the ring (front), cradle, MG
    const px = hx + 0.42;
    add(box(0.16, 0.1, 0.16, 0.02), dark, px, RY + 0.15, 0).name = 'pintle carriage';
    add(cyl(0.035, 0.04, 0.42, 8), steel, px, RY + 0.39, 0).name = 'pintle post';
    add(box(0.14, 0.1, 0.18, 0.02), dark, px, RY + 0.62, 0).name = 'cradle';
    // Kord 12.7 mm style MG
    add(box(0.5, 0.14, 0.11, 0.02), dark, px + 0.05, RY + 0.72, 0).name = 'MG receiver';
    add(box(0.18, 0.1, 0.06, 0.01), dark, px - 0.24, RY + 0.69, 0).name = 'MG grips';
    const bl = add(cyl(0.028, 0.028, 0.95, 8), black, px + 0.75, RY + 0.74, 0); bl.rotation.z = PI/2; bl.name = 'MG barrel';
    const mz = add(cyl(0.045, 0.045, 0.12, 8), black, px + 1.24, RY + 0.74, 0); mz.rotation.z = PI/2; mz.name = 'muzzle brake';
    add(box(0.18, 0.16, 0.14, 0.02), green, px - 0.02, RY + 0.66, 0.13).name = 'ammo box';
    add(box(0.06, 0.12, 0.04, 0.01), dark, px + 0.3, RY + 0.84, 0).name = 'MG sight';
    // gun shield: centre plate with slot + angled wings, on arms from the cradle
    add(box(0.35, 0.05, 0.05, 0.01), steel, px + 0.18, RY + 0.6, 0).name = 'shield arm';
    add(box(0.04, 0.45, 0.5, 0.015), green, px + 0.36, RY + 0.72, 0).name = 'gun shield';
    for(const s of [-1, 1]){
      const w = add(box(0.04, 0.42, 0.3, 0.015), green, px + 0.29, RY + 0.71, s*0.37); w.rotation.y = s*0.5; w.name = 'shield wing';
    }
  }
  // antennas on bases (rear roof corners)
  for(const s of [-1, 1]){
    add(cyl(0.06, 0.07, 0.08, 10), dark, -2.45, RY + 0.04, s*0.78).name = 'antenna base';
    add(cyl(0.025, 0.03, 0.1, 8), steel, -2.45, RY + 0.13, s*0.78).name = 'antenna mount';
    add(cyl(0.007, 0.012, 1.5, 5), black, -2.45, RY + 0.92, s*0.78).name = 'antenna whip';
  }
  // roof rails + front roof spotlight + vents
  for(const s of [-1, 1]){
    add(box(2.1, 0.04, 0.04, 0.01), steel, -1.45, RY + 0.12, s*0.88).name = 'roof rail';
    for(const x of [-0.5, -1.45, -2.4]) add(box(0.05, 0.1, 0.05, 0.01), dark, x, RY + 0.05, s*0.88).name = 'rail post';
  }
  add(box(0.3, 0.07, 0.4, 0.02), dark, 0.1, RY + 0.035, 0.5).name = 'roof vent';
  add(box(0.3, 0.07, 0.4, 0.02), dark, -1.85, RY + 0.035, 0).name = 'roof vent';
  add(box(0.1, 0.12, 0.1, 0.02), dark, 0.25, RY + 0.06, -0.6).name = 'spotlight mount';
  { const sl = add(cyl(0.08, 0.07, 0.12, 10), dark, 0.28, RY + 0.17, -0.6); sl.rotation.z = PI/2; sl.name = 'spotlight';
    const sg = add(cyl(0.065, 0.065, 0.02, 10), mats.lamp, 0.35, RY + 0.17, -0.6); sg.rotation.z = PI/2; }
  // tactical number on the rear quarters (white plate)
  for(const s of [-1, 1]) add(box(0.36, 0.14, 0.015, 0.004), white, -2.35, 1.05, s*(HW + 0.01)).name = 'tactical number';
}});
