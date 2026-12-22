// BMD-4M airborne infantry fighting vehicle — built from scratch for the RTS roster.
registerVehicle({ id:'bmd4m', nation:'Russia', name:'BMD-4M', role:'Airborne infantry fighting vehicle', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const PI = Math.PI;

  // ---------- materials ----------
  const body  = camo(['#a5976a', '#68723f', '#a99b6d', '#3a372b'], {scale:1.0, seed:11});
  const bodyT = camo(['#a5976a', '#68723f', '#a99b6d', '#3a372b'], {scale:1.0, seed:23});
  const sandP = paint(0x9a8c60);                 // plain sand paint for small fittings
  const greenP = paint(0x5f6a3a);
  const seam  = M(0x4d4630);
  const wheelM = M(0x4a5030);
  const hubM  = M(0x34382a);
  const cable = M(0x4a4a44, {roughness:0.6});
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber;

  // ---------- reference numbers ----------
  const SPON_Z = 1.5, SPON_TOPZ = 1.4, Y_SB = 0.86, Y_ROOF = 1.45;
  const sideSlope = Math.atan((SPON_Z - SPON_TOPZ) / (Y_ROOF - Y_SB));       // sponson side lean
  const sideZ = y => SPON_Z - (y - Y_SB) * (SPON_Z - SPON_TOPZ) / (Y_ROOF - Y_SB);
  const GL_X0 = 3.05, GL_X1 = 2.15;                                          // glacis bottom/top x
  const glSlope = Math.atan((Y_ROOF - 0.92) / (GL_X0 - GL_X1));
  const glY = x => 0.92 + (GL_X0 - x) * Math.tan(glSlope);

  // ================= HULL =================
  // lower hull (narrow tub between the tracks), with sloped bow plate
  extrude([[-3.0,0.46],[2.55,0.42],[3.05,0.82],[3.05,0.9],[-3.0,0.9]], 2.2, body, 0, undefined, 0.04);
  // upper hull / sponsons: faceted box with sloped glacis and slightly leaning sides
  frustum(
    [[GL_X0,-1.22],[GL_X0,1.22],[2.85,SPON_Z],[-3.0,SPON_Z],[-3.0,-SPON_Z],[2.85,-SPON_Z]],
    [[GL_X1,-1.12],[GL_X1,1.12],[2.0,SPON_TOPZ],[-2.95,SPON_TOPZ],[-2.95,-SPON_TOPZ],[2.0,-SPON_TOPZ]],
    Y_SB, Y_ROOF, body);
  // thin front lip at the glacis foot
  add(box(0.08,0.08,2.5,0.02), body, 3.04, 0.9, 0);
  // raised troop-compartment roof at the rear
  frustum(
    [[-0.95,-1.3],[-0.95,1.3],[-2.95,1.3],[-2.95,-1.3]],
    [[-1.25,-1.2],[-1.25,1.2],[-2.9,1.2],[-2.9,-1.2]],
    Y_ROOF - 0.01, 1.68, body);
  // roof panel seams
  add(box(0.03,0.02,2.2,0.005), seam, -0.85, Y_ROOF+0.005, 0);
  add(box(0.03,0.02,2.6,0.005), seam, 1.25, Y_ROOF+0.005, 0);
  add(box(2.2,0.02,0.03,0.005), seam, 0.2, Y_ROOF+0.005, -1.22);
  add(box(2.2,0.02,0.03,0.005), seam, 0.2, Y_ROOF+0.005, 1.22);

  // ---------- glacis: folded trim vane, lights, tow hooks, bow MG ----------
  {
    const xc = 2.6, len = 0.82;
    const v = add(box(len, 0.06, 2.1, 0.015), greenP, xc, glY(xc) + 0.05, 0); v.rotation.z = -glSlope;
    [-0.7, 0, 0.7].forEach(z => { const r = add(box(len-0.06, 0.05, 0.05, 0.01), sandP, xc, glY(xc) + 0.1, z); r.rotation.z = -glSlope; });
    const top = add(box(0.06, 0.06, 2.1, 0.015), sandP, xc - len/2*Math.cos(glSlope), glY(xc - len/2*Math.cos(glSlope)) + 0.08, 0);
    top.rotation.z = -glSlope;
    // hinges at the vane's foot
    [-0.85, 0.85].forEach(z => { const h = add(cyl(0.05,0.05,0.22,8), steel, 2.98, glY(2.98)+0.02, z); h.rotation.x = PI/2; });
    // retaining latches on the vane top
    [-0.45, 0.45].forEach(z => add(box(0.08,0.08,0.06,0.01), steel, 2.25, glY(2.25)+0.07, z));
  }
  // headlights inside guards on the front corners
  [-1, 1].forEach(sd => {
    const x = 2.72, z = sd*1.28, y = glY(x) + 0.12;
    add(box(0.2, 0.22, 0.2, 0.03), sandP, x, y - 0.04, z);               // housing on glacis
    add(box(0.04, 0.12, 0.14, 0.01), mats.lamp, x + 0.11, y, z);         // lens
    // U guard: two side bars + top bar welded to the glacis
    [-0.12, 0.12].forEach(dz => add(box(0.32, 0.03, 0.03, 0.005), steel, x + 0.08, y + 0.02, z + dz));
    add(box(0.03, 0.03, 0.27, 0.005), steel, x + 0.23, y + 0.02, z);
    add(box(0.03, 0.18, 0.03, 0.005), steel, x + 0.23, y - 0.06, z);
  });
  // small convoy light
  add(box(0.06,0.06,0.1,0.01), mats.red, 2.6, glY(2.6)+0.08, -1.05);
  // tow hooks on the bow
  [-0.75, 0.75].forEach(z => {
    add(box(0.16,0.12,0.14,0.02), steel, 3.08, 0.72, z);
    const hk = add(new THREE.TorusGeometry(0.06,0.02,5,8,PI*1.3), steel, 3.17, 0.72, z); hk.rotation.y = PI/2;
  });
  // bow machine-gun ball mount (left)
  {
    const x = 2.3, z = -0.62;
    const b = add(new THREE.SphereGeometry(0.11, 8, 6), sandP, x, glY(x)+0.02, z);
    const mg = add(cyl(0.025,0.025,0.45,6), dark, x + 0.25, glY(x)+0.04, z); mg.rotation.z = PI/2;
  }

  // ---------- front crew hatches with periscopes ----------
  function hatch(x, z, r, nPeri, periR){
    add(cyl(r+0.04, r+0.05, 0.05, 10), sandP, x, Y_ROOF+0.02, z);       // coaming
    add(cyl(r, r, 0.06, 10), body, x, Y_ROOF+0.06, z);                   // lid
    add(box(0.12, 0.06, r*1.2, 0.01), steel, x - r*0.85, Y_ROOF+0.06, z); // hinge
    add(box(0.18, 0.03, 0.04, 0.008), steel, x + r*0.3, Y_ROOF+0.1, z);  // handle
    for(let i=0;i<nPeri;i++){
      const a = (nPeri===1 ? 0 : (i/(nPeri-1)-0.5)*1.1);
      const px = x + Math.cos(a)*periR, pz = z + Math.sin(a)*periR;
      const p = add(box(0.1, 0.1, 0.16, 0.015), dark, px, Y_ROOF+0.06, pz); p.rotation.y = -a;
      const g = add(box(0.02, 0.06, 0.12, 0.005), mats.glass, px + Math.cos(a)*0.055, Y_ROOF+0.08, pz + Math.sin(a)*0.055); g.rotation.y = -a;
    }
  }
  hatch(1.72, 0, 0.25, 3, 0.36);         // driver, centre
  hatch(1.6, -0.82, 0.24, 2, 0.34);      // left crew
  hatch(1.6, 0.82, 0.24, 2, 0.34);       // right crew

  // ---------- sides: thin skirts, stripes, tow cables, stowage ----------
  [-1, 1].forEach(sd => {
    // skirt panels hanging under the sponson edge
    const xs = [2.25, 1.15, 0.05, -1.05, -2.15], w = 1.06;
    xs.forEach((x, i) => {
      add(box(i===0 ? 0.9 : w, 0.28, 0.035, 0.01), body, x + (i===0?-0.08:0), 0.74, sd*1.515);
      add(box(0.025, 0.2, 0.02, 0.004), seam, x + w/2 - 0.02, 0.74, sd*1.54);          // panel joint strap
    });
    // segmented team-colour stripe on the leaning sponson side
    [1.75, 0.65, -0.45, -1.55].forEach(x => {
      const y = 1.13, st = add(box(1.0, 0.15, 0.025, 0.006), team, x, y, sd*(sideZ(y)+0.008));
      st.rotation.x = -sd*sideSlope;
    });
    // tow cable along the upper side, held in clamps
    const y = 1.31, zc = sd*(sideZ(y) + 0.035);
    const pts = [[1.95,y,zc],[0.6,y,zc],[-0.8,y,zc],[-2.3,y,zc],[-2.55,y-0.06,zc],[-2.55,y-0.16,zc],[-2.3,y-0.2,zc],[-0.8,y-0.2,zc]].map(p => new THREE.Vector3(...p));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), 48, 0.028, 5, false);
    add(tube, cable, 0, 0, 0);
    [1.95, -0.8].forEach(x => { const e = add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), steel, x + (x>0?0.06:0.06), y - (x>0?0:0.2), zc); e.rotation.x = 0; });
    [1.4, 0.2, -1.6].forEach(x => { const c = add(box(0.06, 0.28, 0.06, 0.01), steel, x, y - 0.1, sd*(sideZ(y-0.1)+0.02)); c.rotation.x = -sd*sideSlope; });
    // mudflaps at both ends of the skirts
    add(box(0.05, 0.36, 0.3, 0.01), rubber, 2.82, 0.7, sd*1.33);
    add(box(0.05, 0.36, 0.3, 0.01), rubber, -2.98, 0.7, sd*1.33);
    // lashing rings at the four hull corners (parachute-drop tie-down points)
    [[2.95, 0.98], [-2.98, 1.0]].forEach(([x, yy]) => {
      const fx = x > 0 ? 1 : -1;
      add(box(0.12, 0.12, 0.12, 0.02), steel, x, yy, sd*1.35);
      const r = add(new THREE.TorusGeometry(0.075, 0.02, 5, 10), steel, x + fx*0.1, yy, sd*1.35); r.rotation.y = PI/2;
    });
  });
  // left side: exhaust outlet with heat shield; right side: stowage box + shovel
  {
    const y = 1.05, z = -(sideZ(y) + 0.06);
    const ex = add(box(0.55, 0.2, 0.12, 0.02), steel, -2.35, y, z); ex.rotation.x = sideSlope;
    for(let i=0;i<4;i++){ const s = add(box(0.03, 0.16, 0.05, 0.005), dark, -2.55 + i*0.13, y, z - 0.04); s.rotation.x = sideSlope; }
    const bx = add(box(0.7, 0.3, 0.16, 0.03), greenP, -1.45, 1.25, sideZ(1.25) + 0.07); bx.rotation.x = -sideSlope;
    add(box(0.05, 0.05, 0.18, 0.01), steel, -1.45, 1.36, sideZ(1.36) + 0.08);
    const sh = add(box(0.9, 0.03, 0.06, 0.008), M(0x6b5636), -0.25, Y_ROOF + 0.02, 1.32);
    add(box(0.22, 0.03, 0.18, 0.01), steel, 0.25, Y_ROOF + 0.02, 1.32);
    [-0.5, 0.05].forEach(x => add(box(0.04, 0.05, 0.12, 0.008), steel, x, Y_ROOF + 0.03, 1.32));
    // crowbar on the left roof edge
    add(box(1.0, 0.035, 0.035, 0.008), steel, -0.2, Y_ROOF + 0.02, -1.32);
    [-0.55, 0.15].forEach(x => add(box(0.04, 0.05, 0.1, 0.008), steel, x, Y_ROOF + 0.03, -1.32));
  }

  // ---------- rear: upward-opening troop hatch, water jets, lights ----------
  {
    // rear door panel on the rear plate, hinged at the top
    add(box(0.05, 0.55, 1.25, 0.015), body, -3.01, 1.28, 0);
    add(box(0.02, 0.03, 1.15, 0.005), seam, -3.04, 1.1, 0);
    [-0.4, 0.4].forEach(z => { const h = add(cyl(0.045,0.045,0.18,8), steel, -3.02, 1.57, z); h.rotation.x = PI/2; });
    add(box(0.04, 0.05, 0.3, 0.008), steel, -3.05, 1.18, 0);
    // roof part of the hatch on the raised roof, hinged at the front edge
    add(box(1.1, 0.05, 1.2, 0.015), body, -2.3, 1.69, 0);
    [-0.4, 0.4].forEach(z => { const h = add(cyl(0.04,0.04,0.2,8), steel, -1.75, 1.7, z); h.rotation.x = PI/2; });
    add(box(0.04, 0.03, 0.25, 0.006), steel, -2.75, 1.73, 0);
    // roof periscopes of the troop compartment
    [-0.85, 0.85].forEach(z => { add(box(0.12, 0.1, 0.16, 0.015), dark, -1.55, 1.72, z); add(box(0.02,0.05,0.12,0.005), mats.glass, -1.62, 1.74, z); });
    // engine air grilles on both sides of the raised roof
    [-1, 1].forEach(sd => {
      add(box(1.3, 0.03, 0.42, 0.01), dark, -2.15, Y_ROOF + 0.005, sd*1.18);
      for(let i=0;i<5;i++) add(box(0.06, 0.04, 0.4, 0.01), steel, -2.7 + i*0.27, Y_ROOF + 0.02, sd*1.18);
    });
    // tail lights in small guards
    [-1, 1].forEach(sd => {
      add(box(0.06, 0.12, 0.22, 0.01), mats.red, -3.02, 1.38, sd*1.15);
      add(box(0.12, 0.03, 0.28, 0.005), steel, -3.03, 1.46, sd*1.15);
    });
    // water-jet propulsors under the rear plate, with flap doors
    [-1, 1].forEach(sd => {
      const z = sd*0.72;
      add(box(0.18, 0.36, 0.48, 0.03), body, -3.05, 0.66, z);
      const n = add(cyl(0.16, 0.16, 0.06, 10), dark, -3.15, 0.66, z); n.rotation.z = PI/2;
      const f = add(box(0.04, 0.38, 0.4, 0.01), sandP, -3.19, 0.68, z); f.rotation.z = -0.15;
    });
    // rear tow hooks and boarding step
    [-1.15, 1.15].forEach(z => add(box(0.14, 0.12, 0.12, 0.02), steel, -3.06, 0.6, z));
    add(box(0.18, 0.04, 0.55, 0.01), steel, -3.1, 0.98, 0);
    [-0.25, 0.25].forEach(z => add(box(0.12, 0.08, 0.04, 0.008), steel, -3.06, 1.0, z));
    // jerrycans on the rear plate corner brackets
    [-1, 1].forEach(sd => {
      add(box(0.04, 0.05, 0.36, 0.008), steel, -3.02, 1.13, sd*0.92 + sd*0.0);
      add(box(0.14, 0.38, 0.28, 0.02), greenP, -3.1, 1.14, sd*0.86);
    });
  }

  // ================= RUNNING GEAR =================
  const TZ = 1.3;                 // track centre
  const WX = [1.95, 1.0, 0.05, -0.9, -1.85];
  const SPR = [-2.72, 0.5], IDL = [2.6, 0.48];
  function runningGear(sd){
    const z = sd*TZ;
    // track loop (outer and inner outline)
    const outer = [[-2.45,0],[2.3,0],[2.75,0.2],[2.94,0.48],[2.86,0.72],[2.6,0.82],[-2.72,0.86],[-2.98,0.76],[-3.08,0.5],[-2.95,0.22]];
    const inner = [[-2.42,0.07],[2.27,0.07],[2.67,0.24],[2.86,0.48],[2.8,0.68],[2.58,0.75],[-2.7,0.79],[-2.92,0.71],[-3.0,0.5],[-2.89,0.26]];
    const s = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], p[1])));
    s.holes.push(new THREE.Path(inner.map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:0.38, bevelEnabled:false}); g.translate(0, 0, -0.19);
    add(g, mats.track, 0, 0, z);
    // track shoes / grousers on the ground run and around the ends
    for(let i=0;i<11;i++) add(box(0.12, 0.035, 0.42, 0.01), mats.pad, -2.35 + i*0.46, 0.018, z);
    [[2.86,0.36,0.85],[2.92,0.6,1.6],[-3.03,0.35,-0.75],[-3.05,0.66,-1.6]].forEach(([x,y,r]) => { const p = add(box(0.1, 0.035, 0.42, 0.01), mats.pad, x, y, z); p.rotation.z = r; });
    // road wheels on hydropneumatic trailing arms
    WX.forEach(x => {
      const wy = 0.37;
      const t = add(cyl(0.3, 0.3, 0.26, 14), rubber, x, wy, z); t.rotation.x = PI/2;
      const d = add(cyl(0.24, 0.24, 0.28, 10), wheelM, x, wy, z); d.rotation.x = PI/2;
      const h = add(cyl(0.075, 0.09, 0.42, 8), hubM, x, wy, sd*(TZ - 0.05)); h.rotation.x = PI/2;
      // trailing arm: pivot ahead of the wheel on the hull side
      const px = x + 0.4, py = 0.56, len = Math.hypot(px - x, py - wy);
      const arm = add(box(len + 0.12, 0.1, 0.08, 0.02), steel, (px + x)/2, (py + wy)/2, sd*1.1);
      arm.rotation.z = Math.atan2(py - wy, px - x);
      // hydropneumatic strut from the arm up to the hull side
      const st = add(cyl(0.045, 0.055, 0.34, 6), dark, x + 0.24, 0.66, sd*1.08); st.rotation.z = -0.35;
    });
    // drive sprocket at the rear
    const sp = add(cyl(0.31, 0.31, 0.2, 12), steel, SPR[0], SPR[1], z); sp.rotation.x = PI/2;
    const tth = add(cyl(0.34, 0.34, 0.06, 12), dark, SPR[0], SPR[1], z); tth.rotation.x = PI/2; tth.rotation.y = PI/12;
    const sh = add(cyl(0.12, 0.15, 0.48, 8), hubM, SPR[0], SPR[1], sd*(TZ - 0.04)); sh.rotation.x = PI/2;
    // front idler on a crank
    const id = add(cyl(0.27, 0.27, 0.24, 12), wheelM, IDL[0], IDL[1], z); id.rotation.x = PI/2;
    const ih = add(cyl(0.08, 0.1, 0.44, 8), hubM, IDL[0], IDL[1], sd*(TZ - 0.04)); ih.rotation.x = PI/2;
    const cr = add(box(0.42, 0.1, 0.08, 0.02), steel, 2.42, 0.55, sd*1.1); cr.rotation.z = -0.4;
    // return rollers on stub axles
    [1.45, 0.5, -0.45, -1.4].forEach(x => {
      const r = add(cyl(0.075, 0.075, 0.3, 8), wheelM, x, 0.71, sd*1.24); r.rotation.x = PI/2;
    });
  }
  runningGear(-1); runningGear(1);

  // ================= TURRET (Bakhcha-U) =================
  const T = group(0.25, Y_ROOF, 0);
  add(cyl(0.98, 1.0, 0.1, 16), seam, 0, 0.05, 0, T);                     // ring
  const tb = [[1.0,-0.55],[1.0,0.55],[0.55,1.05],[-0.9,1.05],[-1.15,0.75],[-1.15,-0.75],[-0.9,-1.05],[0.55,-1.05]];
  const tt = [[0.7,-0.42],[0.7,0.42],[0.38,0.88],[-0.8,0.88],[-1.0,0.62],[-1.0,-0.62],[-0.8,-0.88],[0.38,-0.88]];
  const TY0 = 0.08, TY1 = 0.64;
  frustum(tb, tt, TY0, TY1, bodyT, T);
  const tSlope = Math.atan((1.05 - 0.88) / (TY1 - TY0));
  const tSideZ = y => 1.05 - (y - TY0) * (1.05 - 0.88) / (TY1 - TY0);
  // roof plate seams
  add(box(0.03, 0.02, 1.4, 0.005), seam, -0.05, TY1 + 0.005, 0, T);

  // mantlet carrying the 100 mm gun, the 30 mm cannon and the coax MG
  add(box(0.4, 0.5, 1.0, 0.04), bodyT, 1.02, 0.36, 0.0, T);
  add(box(0.22, 0.38, 0.74, 0.03), bodyT, 1.3, 0.38, -0.02, T);
  // 100 mm 2A70
  {
    const y = 0.42, z = -0.12;
    const sl = add(cyl(0.14, 0.15, 0.42, 10), bodyT, 1.6, y, z, T); sl.rotation.z = PI/2;
    const br = add(cyl(0.075, 0.085, 2.05, 10), greenP, 2.8, y, z, T); br.rotation.z = PI/2;
    const tc = add(cyl(0.095, 0.095, 0.55, 10), greenP, 2.15, y, z, T); tc.rotation.z = PI/2;     // thermal sleeve band
    const mz = add(cyl(0.095, 0.09, 0.18, 10), dark, 3.85, y, z, T); mz.rotation.z = PI/2;
  }
  // 30 mm 2A72 alongside (right)
  {
    const y = 0.32, z = 0.3;
    add(box(0.3, 0.16, 0.16, 0.02), bodyT, 1.5, y, z, T);
    const ja = add(cyl(0.05, 0.05, 0.6, 8), steel, 1.9, y, z, T); ja.rotation.z = PI/2;
    const br = add(cyl(0.028, 0.028, 1.5, 6), steel, 2.9, y, z, T); br.rotation.z = PI/2;
    const mb = add(cyl(0.045, 0.045, 0.14, 8), dark, 3.68, y, z, T); mb.rotation.z = PI/2;
  }
  // coaxial PKT (left)
  {
    const y = 0.3, z = -0.38;
    add(box(0.16, 0.1, 0.1, 0.015), dark, 1.46, y, z, T);
    const b = add(cyl(0.022, 0.022, 0.45, 6), dark, 1.72, y, z, T); b.rotation.z = PI/2;
  }
  // gunner's sight with armoured doors (front right of the roof)
  {
    const x = 0.28, z = 0.5, y = TY1 + 0.15;
    add(box(0.46, 0.32, 0.38, 0.04), bodyT, x, y, z, T);
    add(box(0.03, 0.18, 0.26, 0.01), mats.glass, x + 0.235, y + 0.02, z, T);
    [-1, 1].forEach(s => {
      const d = add(box(0.03, 0.22, 0.17, 0.01), sandP, x + 0.3, y + 0.02, z + s*0.2, T);
      d.rotation.y = s*0.9;
    });
    add(box(0.5, 0.04, 0.42, 0.01), seam, x, y + 0.17, z, T);
  }
  // commander's panoramic sight on a pedestal (left rear)
  {
    const x = -0.62, z = -0.5;
    add(cyl(0.13, 0.16, 0.18, 10), bodyT, x, TY1 + 0.09, z, T);
    add(cyl(0.09, 0.09, 0.12, 8), steel, x, TY1 + 0.24, z, T);
    add(box(0.34, 0.24, 0.32, 0.04), sandP, x, TY1 + 0.4, z, T);
    add(box(0.03, 0.12, 0.24, 0.01), mats.glass, x + 0.17, TY1 + 0.41, z, T);
    add(box(0.18, 0.04, 0.34, 0.01), dark, x + 0.12, TY1 + 0.53, z, T);       // armoured hood
  }
  // turret hatches
  [[-0.12, -0.42], [-0.3, 0.42]].forEach(([x, z]) => {
    add(cyl(0.27, 0.28, 0.05, 10), seam, x, TY1 + 0.025, z, T);
    add(cyl(0.24, 0.24, 0.07, 10), bodyT, x, TY1 + 0.06, z, T);
    add(box(0.1, 0.06, 0.28, 0.01), steel, x - 0.22, TY1 + 0.07, z, T);
    const p = add(box(0.1, 0.1, 0.14, 0.015), dark, x + 0.25, TY1 + 0.06, z, T);
  });
  // smoke grenade dischargers on the front corners (3 per side)
  [-1, 1].forEach(sd => {
    const gp = group(0.6, 0.4, sd*0.8, T); gp.rotation.y = sd*-0.55;
    add(box(0.24, 0.2, 0.36, 0.03), bodyT, -0.02, 0, 0, gp);
    for(let i=0;i<3;i++){
      const t = add(cyl(0.05, 0.05, 0.26, 8), steel, 0.12, 0.06, -0.12 + i*0.12, gp); t.rotation.z = -PI/2.8;
    }
  });
  // team-colour stripes on both turret sides (following the sloped armour)
  [-1, 1].forEach(sd => {
    const y = 0.32, st = add(box(1.2, 0.15, 0.025, 0.006), team, -0.22, y, sd*(tSideZ(y) + 0.008), T);
    st.rotation.x = -sd*tSlope;
  });
  // turret side stowage: grab rails on each side
  [-1, 1].forEach(sd => {
    const y = 0.52, z = sd*(tSideZ(y) + 0.04);
    add(box(0.9, 0.03, 0.03, 0.005), steel, -0.3, y, z, T);
    [-0.7, 0.1].forEach(x => add(box(0.04, 0.04, 0.08, 0.008), steel, x, y, sd*(tSideZ(y) + 0.01), T));
  });
  // rear bustle box with stowage rack
  add(box(0.34, 0.4, 1.3, 0.04), bodyT, -1.2, 0.34, 0, T);
  [-0.5, 0.5].forEach(z => add(box(0.36, 0.04, 0.04, 0.008), steel, -1.22, 0.56, z, T));
  add(box(0.28, 0.16, 0.7, 0.03), mats.canvas, -1.24, 0.64, 0.05, T);
  [-0.15, 0.25].forEach(z => add(box(0.3, 0.18, 0.03, 0.005), rubber, -1.24, 0.65, z, T));
  // antennas on bases (rear roof corners)
  [[-0.88, -0.66], [-0.88, 0.62]].forEach(([x, z]) => {
    add(cyl(0.07, 0.09, 0.08, 8), steel, x, TY1 + 0.04, z, T);
    add(cyl(0.035, 0.035, 0.12, 6), dark, x, TY1 + 0.14, z, T);
    add(cyl(0.008, 0.014, 1.3, 4), dark, x, TY1 + 0.85, z, T);
  });
  // wind sensor mast
  add(cyl(0.02, 0.02, 0.34, 5), steel, -0.55, TY1 + 0.17, 0.05, T);
  add(box(0.12, 0.05, 0.05, 0.008), steel, -0.55, TY1 + 0.35, 0.05, T);
  // laser-warning sensors and lifting eyes
  [-1, 1].forEach(sd => add(box(0.1, 0.08, 0.1, 0.015), dark, 0.45, TY1 + 0.04, sd*0.2, T));
  [[0.5, -0.72], [0.5, 0.72], [-0.88, -0.25], [-0.88, 0.25]].forEach(([x, z]) => {
    const e = add(new THREE.TorusGeometry(0.05, 0.016, 4, 6), steel, x, TY1 + 0.02, z, T); e.rotation.y = PI/2;
  });
  // roof ventilator
  add(cyl(0.12, 0.14, 0.07, 8), seam, 0.05, TY1 + 0.035, 0.05, T);
}});
