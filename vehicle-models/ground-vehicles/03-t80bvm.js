// T-80BVM — gas-turbine main battle tank (Relikt ERA, slat cages, Sosna-U sight)
registerVehicle({ id:'t80bvm', nation:'Russia', name:'T-80BVM', role:'Gas-turbine main battle tank', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const {steel, dark, rubber, track, pad, glass, lamp, red, olive} = mats;

  // ---------- palette (a touch more olive than the standard green) ----------
  const G   = paint(0x545b2f);   // main paint
  const GD  = paint(0x41482a);   // rubber skirts, ERA lids
  const GL  = paint(0x5e6536);   // lighter cast-turret / stowage tone
  const WH  = paint(0x4b5229);   // road-wheel discs
  const seam = M(0x2c311d);
  const cable = M(0x4a4a42, {roughness:0.8});
  const rust = M(0x5a4a34);
  const wood = M(0x5b4630);
  const white = M(0xd8d6cc);

  const PI = Math.PI;
  // a bar between two plan points (x,z) at height y — used for rails, cages, stripes
  function bar(p1, p2, y, h, t, mat, parent){
    const dx = p2[0]-p1[0], dz = p2[1]-p1[1], L = Math.hypot(dx, dz);
    const m = add(box(L, h, t, Math.min(0.012, t*0.3)), mat, (p1[0]+p2[0])/2, y, (p1[1]+p2[1])/2, parent);
    m.rotation.y = Math.atan2(-dz, dx);
    return m;
  }
  const rotX = m => (m.rotation.x = PI/2, m);  // cylinder axis → Z
  const rotZ = m => (m.rotation.z = PI/2, m);  // cylinder axis → X
  // welded assemblies (slat cages, track pad belts): many bars merged into one mesh
  function weld(bars, mat, parent){
    const pos = [], nrm = [], uv = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    bars.forEach(b => {
      const g = new THREE.BoxGeometry(b[0], b[1], b[2]).toNonIndexed();
      e.set(0, b[6]||0, b[7]||0); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(b[3], b[4], b[5]), q, new THREE.Vector3(1,1,1));
      g.applyMatrix4(m4);
      pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return add(g, mat, 0, 0, 0, parent);
  }
  // bar between plan points as weld entry, plus evenly spaced vertical slats along it
  const wbar = (p1, p2, y, h, t) => { const dx=p2[0]-p1[0], dz=p2[1]-p1[1]; return [Math.hypot(dx,dz), h, t, (p1[0]+p2[0])/2, y, (p1[1]+p2[1])/2, Math.atan2(-dz,dx)]; };
  function slats(list, p1, p2, y0, y1, step, t, skipEnds){
    const L = Math.hypot(p2[0]-p1[0], p2[1]-p1[1]), n = Math.max(1, Math.round(L/step));
    for(let i = skipEnds?1:0; i <= n - (skipEnds?1:0); i++){
      const k = i/n; list.push([t, y1-y0, t, p1[0]+(p2[0]-p1[0])*k, (y0+y1)/2, p1[1]+(p2[1]-p1[1])*k]);
    }
  }

  // =====================================================================
  // HULL  (+X front, hull 7.0 m long, roof at 1.48 m)
  // =====================================================================
  // lower hull between the tracks, with the steep lower glacis
  extrude([[-3.45,0.42],[2.95,0.42],[3.48,1.0],[-3.45,1.0]], 2.3, G, 0);
  // upper hull: long shallow upper glacis, flat roof, short sloped rear plate top
  const GLx0 = 3.5, GLy0 = 1.0, GLx1 = 1.85, GLy1 = 1.48;
  const gs = (GLy1-GLy0)/(GLx0-GLx1), gA = Math.atan(gs);
  const glY = x => GLy0 + (GLx0 - x)*gs;
  extrude([[-3.5,0.98],[3.47,0.98],[3.5,1.02],[GLx1,GLy1],[-3.38,GLy1],[-3.5,1.38]], 2.7, G, 0);
  // fenders over the tracks with the upturned front mudguards
  [-1, 1].forEach(sd => extrude([[-3.56,1.0],[3.25,1.0],[3.62,1.13],[3.62,1.18],[3.25,1.06],[-3.56,1.06]], 0.4, G, sd*1.52, undefined, 0.02));
  // final-drive housings at the rear (sprocket at rear)
  [-1, 1].forEach(sd => { add(box(0.5,0.4,0.12), G, -3.12, 0.6, sd*1.17); });

  // ---------- upper glacis: Relikt ERA array ----------
  const gn = [Math.sin(gA), Math.cos(gA)];
  [0.34, 0.82].forEach(s => {
    const cx = GLx0 - s*Math.cos(gA) + gn[0]*0.055, cy = GLy0 + s*Math.sin(gA) + gn[1]*0.055;
    [-1.1,-0.66,-0.22,0.22,0.66,1.1].forEach(z => {
      add(box(0.45,0.1,0.4,0.025), GD, cx, cy, z).rotation.z = -gA;
    });
  });
  // dozer blade folded on the lower glacis
  const lgA = Math.atan2(0.58, 0.53);
  const blade = add(box(0.07, 0.62, 2.35), G, 3.26, 0.69, 0); blade.rotation.z = -(PI/2 - lgA);
  add(box(0.12, 0.08, 2.35), steel, 3.08, 0.44, 0);   // cutting edge
  // tow hooks
  [-0.78, 0.78].forEach(z => { add(box(0.16,0.14,0.14), steel, 3.48, 0.97, z); add(new THREE.TorusGeometry(0.06,0.022,4,8), steel, 3.56, 0.92, z); });
  // headlights with wire guards on the front fenders
  [-1, 1].forEach(sd => {
    const z = sd*1.5;
    add(box(0.18,0.18,0.22), G, 3.22, 1.15, z);
    add(box(0.04,0.12,0.15), lamp, 3.32, 1.16, z);
    [-0.14, 0.14].forEach(dz => add(box(0.04,0.3,0.04), steel, 3.34, 1.2, z+dz));
    add(box(0.04,0.04,0.32), steel, 3.34, 1.34, z);
    if(sd < 0) { add(box(0.14,0.12,0.14), G, 3.1, 1.13, -1.2); add(box(0.03,0.08,0.1), red, 3.18, 1.14, -1.2); } // IR lamp
  });
  // driver's hatch and periscopes (centre front)
  add(cyl(0.27,0.29,0.08,10), G, 1.95, glY(1.95)+0.03, 0).rotation.z = -gA;
  add(box(0.16,0.04,0.12), seam, 1.95, glY(1.95)+0.08, 0.12);
  [-0.22, 0, 0.22].forEach(z => {
    add(box(0.16,0.12,0.18), G, 2.28, glY(2.28)+0.07, z);
    add(box(0.03,0.06,0.14), glass, 2.37, glY(2.28)+0.09, z);
    add(box(0.12,0.03,0.2), seam, 2.3, glY(2.28)+0.145, z);   // rain cowl
  });

  // ---------- engine deck (gas turbine): big louvred intakes ----------
  [-0.6, 0.6].forEach(z => {
    add(box(1.0,0.03,0.95), track, -2.0, 1.495, z);
    for(let i=0;i<6;i++) add(box(0.07,0.045,0.9,0.01), steel, -1.6 - i*0.16, 1.52, z).rotation.z = 0.35;
  });
  // rear transverse exhaust/air grille across the deck
  add(box(0.5,0.03,2.3), track, -2.95, 1.495, 0);
  for(let i=0;i<7;i++) add(box(0.46,0.045,0.07,0.01), steel, -2.95, 1.52, -0.99 + i*0.33);
  // deck panel seams, fuel caps, grab handles
  add(box(0.03,0.02,2.5), seam, -1.4, 1.49, 0);
  add(box(0.03,0.02,2.5), seam, -2.6, 1.49, 0);
  [[-1.05,-1.12],[-1.05,1.12]].forEach(([x,z]) => add(cyl(0.09,0.09,0.05,8), rust, x, 1.505, z));
  [[-1.2,0],[-3.25,-0.6],[-3.25,0.6]].forEach(([x,z]) => add(box(0.3,0.05,0.04), steel, x, 1.51, z));
  // turret ring splash guard on the roof
  add(cyl(1.12,1.15,0.04,16), seam, 0.35, 1.49, 0);

  // ---------- rear: large rectangular exhaust grille, fuel drums, unditching log ----------
  add(box(0.05,0.32,1.8), track, -3.51, 1.18, 0);
  for(let i=0;i<5;i++) add(box(0.06,0.035,1.74,0.01), steel, -3.535, 1.06 + i*0.06, 0);
  [-1.22, 1.22].forEach(z => { add(box(0.05,0.08,0.18), red, -3.52, 1.3, z); });
  // fuel drums on brackets
  [-0.62, 0.62].forEach(z => {
    add(box(0.12,0.12,0.7), steel, -3.48, 0.6, z);          // shelf bracket on the rear plate
    rotX(add(cyl(0.29,0.29,0.88,12), olive, -3.78, 0.8, z));
    rotX(add(cyl(0.3,0.3,0.03,12), GD, -3.78, 0.8, z));
    add(box(0.62,0.04,0.05), dark, -3.66, 1.08, z);         // strap over the top
    rotX(add(cyl(0.035,0.035,0.04,6), rust, -3.78, 0.8, z + Math.sign(z)*0.45));   // bung
  });
  // unditching log across the rear deck edge, with chains
  rotX(add(cyl(0.12,0.12,2.6,8), wood, -3.42, 1.58, 0));
  [-1.32, 1.32].forEach(z => rotX(add(cyl(0.125,0.125,0.02,8), M(0x4a3926), -3.42, 1.58, z)));
  [-0.85, 0.85].forEach(z => { add(box(0.3,0.06,0.05), dark, -3.42, 1.68, z); add(box(0.06,0.2,0.05), dark, -3.31, 1.56, z); });
  // mud flaps behind the sprockets
  [-1, 1].forEach(sd => add(box(0.04,0.48,0.56), rubber, -3.53, 0.8, sd*1.42));

  // ---------- fender stowage + tow cables ----------
  [-1, 1].forEach(sd => {
    [-1.35,-2.2,-3.05].forEach((x,i) => {
      add(box(0.78,0.34,0.32), i===1 ? GL : G, x, 1.23, sd*1.52);
      add(box(0.06,0.06,0.03), steel, x, 1.2, sd*1.69);   // latch
    });
    // tow cable on the front fender with eyes at both ends
    rotZ(add(cyl(0.035,0.035,2.4,6), cable, 1.6, 1.1, sd*1.42));
    [0.35, 2.85].forEach(x => add(new THREE.TorusGeometry(0.07,0.025,4,8), cable, x, 1.1, sd*1.42).rotation.x = PI/2);
    add(box(0.08,0.06,0.12), steel, 1.0, 1.09, sd*1.42);   // clamp
    add(box(0.08,0.06,0.12), steel, 2.2, 1.09, sd*1.42);
  });
  // spare track links on the hull front side
  for(let i=0;i<3;i++) add(box(0.16,0.05,0.4), track, 0.55 + i*0.19, 1.09, -1.05);

  // =====================================================================
  // RUNNING GEAR — 6 spaced road wheels, 5 return rollers, rear sprocket, front idler
  // =====================================================================
  const IDX = 3.05, IDY = 0.56, SPX = -3.12, SPY = 0.6;
  function trackRun(sd){
    const zc = sd*1.4;
    const s = new THREE.Shape();
    s.moveTo(-2.62, 0); s.lineTo(2.55, 0);
    s.absarc(IDX, IDY, 0.36, -2.0, PI/2, false);
    s.lineTo(SPX, SPY+0.36);
    s.absarc(SPX, SPY, 0.36, PI/2, PI+1.1, false);
    s.closePath();
    const h = new THREE.Path();
    h.moveTo(-2.58, 0.07); h.lineTo(2.5, 0.07);
    h.absarc(IDX, IDY, 0.29, -2.1, PI/2, false);
    h.lineTo(SPX, SPY+0.29);
    h.absarc(SPX, SPY, 0.29, PI/2, PI+1.15, false);
    h.closePath();
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {depth:0.58, bevelEnabled:false, curveSegments:8});
    g.translate(0, 0, -0.29);
    add(g, track, 0, 0, zc);
    // track pads / grousers on the ground run
    const pads = [];
    for(let i=0;i<22;i++) pads.push([0.12,0.045,0.62, -2.55 + i*0.24, 0.02, zc]);
    weld(pads, pad);
    // road wheels (dual, rubber tyred)
    [2.3,1.37,0.44,-0.49,-1.42,-2.35].forEach(x => {
      rotX(add(cyl(0.33,0.33,0.17,14), rubber, x, 0.4, sd*1.54));
      rotX(add(cyl(0.33,0.33,0.17,14), rubber, x, 0.4, sd*1.26));
      rotX(add(cyl(0.25,0.25,0.19,12), WH, x, 0.4, sd*1.545));
      rotX(add(cyl(0.1,0.12,0.06,8), steel, x, 0.4, sd*1.65));
    });
    // return rollers
    [2.0,1.0,0.0,-1.0,-2.0].forEach(x => {
      rotX(add(cyl(0.085,0.085,0.3,8), rubber, x, 0.79, sd*1.3));
    });
    // drive sprocket (rear): two toothed rings + hub
    [-0.16, 0.16].forEach((dz,k) => { const sp = rotX(add(cyl(0.34,0.34,0.08,12), steel, SPX, SPY, zc+dz)); sp.rotation.y = k*PI/12; });
    rotX(add(cyl(0.18,0.2,0.46,8), G, SPX, SPY, zc+sd*0.05));
    // idler (front)
    rotX(add(cyl(0.29,0.29,0.18,12), WH, IDX, IDY, sd*1.54));
    rotX(add(cyl(0.29,0.29,0.18,12), WH, IDX, IDY, sd*1.26));
    rotX(add(cyl(0.09,0.09,0.5,8), steel, IDX, IDY, sd*1.42));
    // idler crank arm to hull
    add(box(0.3,0.12,0.1), steel, 3.15, 0.66, sd*1.18).rotation.z = 0.5;
  }
  trackRun(-1); trackRun(1);

  // ---------- side skirts: Relikt ERA modules (front half) + rubber panels (rear) ----------
  [-1, 1].forEach(sd => {
    [0.4,1.14,1.88,2.62].forEach(x => {
      add(box(0.72,0.56,0.12,0.025), G, x, 0.78, sd*1.74);
      add(box(0.66,0.12,0.02), team, x, 0.82, sd*1.807);
      add(box(0.62,0.045,0.02), seam, x, 1.0, sd*1.805);
    });
    add(box(2.95,0.08,0.03), rubber, 1.51, 0.46, sd*1.72);              // rubber flap under the ERA
    [-2.88,-2.06,-1.24,-0.42].forEach(x => {
      add(box(0.8,0.6,0.04,0.012), GD, x, 0.76, sd*1.71);
      add(box(0.76,0.12,0.02), team, x, 0.82, sd*1.735);
      add(box(0.7,0.04,0.02), seam, x, 1.0, sd*1.735);
    });
    const f = add(box(0.5,0.5,0.06), GD, 3.22, 0.92, sd*1.71); f.rotation.z = -0.55;   // front angled skirt
  });

  // =====================================================================
  // TURRET — cast, rounded, Relikt horseshoe
  // =====================================================================
  const T = group(0.35, 1.48, 0);
  const supPt = (a, o, k=1) => {
    const c = Math.cos(a), s = Math.sin(a);
    return [Math.sign(c)*Math.pow(Math.abs(c),0.7)*(c>0?o[0]:o[1])*k, Math.sign(s)*Math.pow(Math.abs(s),0.7)*o[2]*k];
  };
  const ring = (o, n=18) => Array.from({length:n}, (_, i) => supPt(i/n*PI*2, o));
  const L0 = [1.25,1.2,1.12], L1 = [1.29,1.23,1.15], L2 = [0.9,1.02,0.88];
  const lerpO = (a, b, t) => a.map((v,i) => v + (b[i]-v)*t);
  add(cyl(1.05,1.08,0.1,16), seam, 0, 0.05, 0, T);            // turret ring
  frustum(ring(L0), ring(L1), 0.08, 0.36, GL, T);             // lower cast band (bulged)
  frustum(ring(L1), ring(L2), 0.36, 0.7, GL, T);              // upper band to the roof
  // Relikt "horseshoe" ERA wedges around the frontal arc
  const Lu = lerpO(L1, L2, (0.6-0.36)/0.34);
  const segs = [[0.24,0.62],[0.62,1.02],[1.02,1.38]];
  [-1, 1].forEach(sd => segs.forEach(([a0,a1]) => {
    const A0 = sd*a0, A1 = sd*a1;
    const bot = [supPt(A0,L1,0.96), supPt(A0,L1,1.25), supPt(A1,L1,1.25), supPt(A1,L1,0.96)];
    const top = [supPt(A0,Lu,0.95), supPt(A0,Lu,1.1), supPt(A1,Lu,1.1), supPt(A1,Lu,0.95)];
    frustum(bot, top, 0.1, 0.6, G, T);
    const lid = [supPt(A0+sd*0.03,Lu,0.97), supPt(A0+sd*0.03,Lu,1.085), supPt(A1-sd*0.03,Lu,1.085), supPt(A1-sd*0.03,Lu,0.97)];
    frustum(lid, lid.map(([x,z]) => [x*0.99, z*0.99]), 0.6, 0.63, GD, T);
  }));
  // roof Relikt blocks on the front of the roof
  [-1, 1].forEach(sd => [[0.12,0.45],[0.45,0.8]].forEach(([a0,a1]) => {
    const A0 = sd*a0, A1 = sd*a1;
    const b = [supPt(A0,L2,0.6), supPt(A0,L2,0.96), supPt(A1,L2,0.96), supPt(A1,L2,0.6)];
    frustum(b, b.map(([x,z]) => [x*0.97, z*0.97]), 0.69, 0.79, GD, T);
  }));
  // team-colour stripe segments following the turret sides
  const Ls = lerpO(L0, L1, 0.55);
  [-1, 1].forEach(sd => {
    const angs = [1.42, 1.72, 2.02, 2.32];
    for(let i=0;i<3;i++) bar(supPt(sd*angs[i], Ls, 1.012), supPt(sd*angs[i+1], Ls, 1.012), 0.24, 0.13, 0.03, team, T);
  });

  // ---------- 125 mm gun with thermal sleeve ----------
  const GY = 0.42;
  add(box(0.52,0.46,0.64), G, 1.22, GY, 0, T);                // mantlet
  add(box(0.14,0.36,0.5), dark, 1.52, GY, 0, T);              // canvas dust cover
  rotZ(add(cyl(0.11,0.11,1.05,10), G, 2.1, GY, 0, T));        // thermal sleeve sections
  rotZ(add(cyl(0.15,0.15,0.55,10), G, 2.9, GY, 0, T));        // bore evacuator
  rotZ(add(cyl(0.1,0.1,1.15,10), G, 3.75, GY, 0, T));
  rotZ(add(cyl(0.095,0.095,1.05,10), G, 4.88, GY, 0, T));
  rotZ(add(cyl(0.085,0.09,0.48,10), steel, 5.64, GY, 0, T));  // muzzle
  [1.62, 4.33, 5.4].forEach(x => rotZ(add(cyl(0.12,0.12,0.05,10), seam, x, GY, 0, T)));
  add(box(0.1,0.06,0.06), steel, 5.55, GY+0.11, 0, T);        // muzzle reference sensor
  // coaxial PKT (right of the gun)
  add(box(0.25,0.12,0.12), steel, 1.45, GY-0.05, 0.4, T);
  rotZ(add(cyl(0.025,0.025,0.4,6), steel, 1.72, GY-0.05, 0.4, T));

  // ---------- roof: commander's cupola (right) with 12.7 mm MG, gunner's hatch, Sosna-U sight ----------
  const C = group(-0.2, 0.7, 0.45, T);
  add(cyl(0.36,0.38,0.14,12), G, 0, 0.07, 0, C);
  add(cyl(0.29,0.3,0.06,12), GD, 0, 0.17, 0, C);
  for(let i=0;i<5;i++){ const a = 0.6 + i*0.55; const v = add(box(0.06,0.07,0.13), glass, Math.cos(a)*0.36, 0.08, -Math.sin(a)*0.36, C); v.rotation.y = a; }
  add(box(0.2,0.16,0.16), G, 0.18, 0.2, -0.2, C);             // MG mount pedestal
  add(box(0.6,0.13,0.11), steel, 0.32, 0.33, -0.2, C);        // Kord receiver
  rotZ(add(cyl(0.024,0.024,0.95,6), steel, 1.08, 0.35, -0.2, C));
  rotZ(add(cyl(0.04,0.04,0.12,6), dark, 1.56, 0.35, -0.2, C));  // muzzle brake
  add(box(0.22,0.18,0.12), olive, 0.25, 0.3, -0.04, C);       // ammo box
  add(cyl(0.29,0.3,0.08,12), G, -0.25, 0.74, -0.42, T);       // gunner's hatch
  add(box(0.18,0.04,0.05), steel, -0.25, 0.8, -0.42, T);
  add(box(0.46,0.36,0.36), G, 0.22, 0.86, -0.56, T);          // Sosna-U sight housing
  add(box(0.04,0.22,0.26), glass, 0.46, 0.88, -0.56, T);
  add(box(0.24,0.04,0.36), seam, 0.3, 1.05, -0.56, T);        // armoured doors
  // wind sensor mast and antennas
  add(cyl(0.02,0.02,0.4,5), steel, -0.75, 0.9, 0, T);
  add(box(0.14,0.06,0.06), steel, -0.75, 1.1, 0, T);
  [-0.55, 0.55].forEach(z => {
    add(cyl(0.06,0.07,0.1,8), steel, -0.72, 0.75, z, T);
    add(cyl(0.008,0.014,1.9,4), dark, -0.72, 1.75, z, T);
  });
  // lifting eyes
  [[0.35,-0.88],[0.35,0.88],[-0.85,-0.65],[-0.85,0.65]].forEach(([x,z]) => { const e = add(new THREE.TorusGeometry(0.05,0.018,4,6), steel, x, 0.62, z, T); e.rotation.y = PI/2; });

  // ---------- smoke grenade launcher banks on the turret sides ----------
  [-1, 1].forEach(sd => {
    add(box(0.46,0.2,0.16), G, -0.02, 0.48, sd*1.02, T);
    for(let r=0;r<2;r++) for(let i=0;i<4;i++){
      const t = add(cyl(0.042,0.042,0.26,6), steel, -0.18 + i*0.11, 0.6 + r*0.08, sd*(1.1 + r*0.02), T);
      t.rotation.x = sd*(0.95 - r*0.25);
    }
  });

  // ---------- rear: stowage bin and stowed snorkel ----------
  add(box(0.52,0.42,1.4), G, -1.4, 0.38, 0, T);
  add(box(0.4,0.03,1.3), seam, -1.4, 0.6, 0, T);
  rotX(add(cyl(0.1,0.1,1.5,10), olive, -1.75, 0.42, 0, T));
  [-0.45, 0.45].forEach(z => add(box(0.24,0.26,0.04), dark, -1.72, 0.42, z, T));

  // ---------- slat armour cage around the turret rear ----------
  const tc = [[-0.35,1.38],[-1.05,1.38],[-1.7,1.12],[-2.08,0.7],[-2.08,-0.7],[-1.7,-1.12],[-1.05,-1.38],[-0.35,-1.38]];
  const tcl = [];
  for(let i=0;i<tc.length-1;i++){
    tcl.push(wbar(tc[i], tc[i+1], 0.16, 0.05, 0.05), wbar(tc[i], tc[i+1], 0.64, 0.05, 0.05));
    slats(tcl, tc[i], tc[i+1], 0.12, 0.68, 0.2, 0.035, i>0);
  }
  weld(tcl, G, T);
  // brackets to the turret / bin
  [[-0.35,1],[-1.05,1],[-0.35,-1],[-1.05,-1]].forEach(([x,sd]) => bar([x, sd*1.02], [x, sd*1.38], 0.4, 0.06, 0.06, steel, T));
  [-0.5, 0.5].forEach(z => bar([-1.66, z], [-2.08, z], 0.3, 0.06, 0.06, steel, T));

  // =====================================================================
  // SLAT CAGE around the engine compartment (sides on the fenders + rear frame)
  // =====================================================================
  const RX = -4.12;
  [-1, 1].forEach(sd => {
    const z = sd*1.7, sl = [];
    sl.push(wbar([-0.95, z], [RX, z], 1.54, 0.05, 0.05), wbar([-0.95, z], [-3.5, z], 1.1, 0.05, 0.05));
    slats(sl, [-0.95, z], [-3.45, z], 1.08, 1.56, 0.21, 0.032, false);
    weld(sl, G);
    bar([-3.45, z], [RX, z], 0.58, 0.05, 0.05, steel);                // lower support arm from the hull
    add(box(0.05,1.0,0.05,0.01), G, RX, 1.06, z);                      // rear corner post
    add(box(0.07,0.07,0.07), steel, -3.45, 0.58, z);                    // mount block
  });
  const rl = [wbar([RX,-1.7],[RX,1.7], 1.54, 0.05, 0.05), wbar([RX,-1.7],[RX,1.7], 0.58, 0.05, 0.05)];
  slats(rl, [RX,-1.7], [RX,1.7], 0.56, 1.56, 0.21, 0.032, true);
  weld(rl, G);

  // =====================================================================
  // MARKINGS: white tactical number boards on the turret bin sides
  // =====================================================================
  [-1, 1].forEach(sd => add(box(0.3,0.16,0.02), white, -1.4, 0.42, sd*0.71, T));
}});
