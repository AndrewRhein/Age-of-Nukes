// Zubr-class (Project 12322) air-cushion landing craft — built from scratch for the RTS roster.
registerVehicle({ id:'zubr', nation:'Russia', name:'Zubr-class hovercraft', role:'Air-cushion landing craft (Project 12322)', naval:true, draft:0.4, build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  // Axes: +X bow, +Y up, +Z starboard. Metres.

  // ---------- materials ----------
  const grey   = paint(0x7d8489);          // superstructure
  const hullG  = paint(0x767d82);          // buoyancy platform sides
  const whG    = paint(0x858c91);          // wheelhouse, slightly lighter
  const deckM  = paint(0x545b5a);          // vehicle deck
  const roofM  = paint(0x5d6463);          // non-slip roof decks
  const seam   = M(0x5c6266);              // panel lines, frames
  const darkG  = M(0x3c4144);
  const skirtA = M(0x1d1e1f, {roughness:0.95});
  const skirtB = M(0x2a2c2d, {roughness:0.95});
  const skirtS = M(0x111212);
  const white  = M(0xe4e2da);
  const lineW  = M(0xd9d6c8);
  const raftM  = M(0xdedcd2);
  const orange = M(0xc8642a);
  const green  = paint(0x4e5a34);
  const {steel, dark, rubber, track, pad, glass, lamp, red} = mats;

  const DECK = 6.3;            // top of buoyancy platform
  const DY   = 6.36;           // top of deck plating in the well
  const ROOF = 12.4;           // superstructure roof
  const PA = 26.6, PB = 10.9, PR = 3.5;   // platform half-length, half-width, corner radius
  const SZ0 = 4.2, SZ1 = 10.3;            // superstructure inboard / outboard wall |z|
  const SX0 = -25.0, SX1 = 23.5;          // superstructure stern / bow extent

  // ---------- helpers ----------
  // sample points along a rounded rectangle (mid-points of segments) with outward normals
  function perim(a, b, r, step, arcN){
    const P = [], A = a - r, B = b - r;
    const line = (x0,z0,x1,z1,nx,nz) => { const L = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(L/step));
      for(let i=0;i<n;i++){ const t=(i+0.5)/n; P.push({x:x0+(x1-x0)*t, z:z0+(z1-z0)*t, nx, nz, len:L/n, arc:false}); } };
    const arc = (cx,cz,t0) => { for(let i=0;i<arcN;i++){ const t=t0+(i+0.5)/arcN*Math.PI/2;
      P.push({x:cx+r*Math.cos(t), z:cz+r*Math.sin(t), nx:Math.cos(t), nz:Math.sin(t), len:r*Math.PI/2/arcN, arc:true}); } };
    line(a,-B,a,B,1,0);    arc(A,B,0);
    line(A,b,-A,b,0,1);    arc(-A,B,Math.PI/2);
    line(-a,B,-a,-B,-1,0); arc(-A,-B,Math.PI);
    line(-A,-b,A,-b,0,-1); arc(A,-B,1.5*Math.PI);
    return P;
  }
  function rrOutline(a, b, r, n=8){
    const pts = [], A = a - r, B = b - r;
    [[A,B,0],[-A,B,Math.PI/2],[-A,-B,Math.PI],[A,-B,1.5*Math.PI]].forEach(([cx,cz,t0]) => {
      for(let i=0;i<=n;i++){ const t = t0 + i/n*Math.PI/2; pts.push([cx + r*Math.cos(t), cz + r*Math.sin(t)]); }
    });
    return pts;
  }
  const orient = p => { const g = group(p.x, 0, p.z); g.rotation.y = Math.atan2(-p.nz, p.nx); return g; };
  const rx = (m, a) => { m.rotation.x = a; return m; };
  const rz = (m, a) => { m.rotation.z = a; return m; };
  // a rail between two plan points at height y
  function railSeg(x0, z0, x1, z1, y, mat=steel, t=0.05){
    const L = Math.hypot(x1-x0, z1-z0);
    const m = add(box(L + 0.04, t, t, 0.01), mat, (x0+x1)/2, y, (z0+z1)/2);
    m.rotation.y = Math.atan2(-(z1-z0), x1-x0);
    return m;
  }
  // stanchion railing through a list of plan points
  function railing(pts, y0, h=1.05, closed=false){
    pts.forEach(([x,z]) => add(cyl(0.035,0.035,h,5), steel, x, y0 + h/2, z));
    const n = closed ? pts.length : pts.length - 1;
    for(let i=0;i<n;i++){
      const [x0,z0] = pts[i], [x1,z1] = pts[(i+1)%pts.length];
      railSeg(x0,z0,x1,z1, y0 + h);
      railSeg(x0,z0,x1,z1, y0 + h*0.5, steel, 0.035);
    }
  }
  // white pennant number painted on a canvas
  function numberMat(txt){
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const g = cv.getContext('2d');
    g.clearRect(0,0,256,128);
    g.fillStyle = '#ebe8de'; g.font = 'bold 104px Arial, Helvetica, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 128, 68);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({map:t, transparent:true, roughness:0.8, side:THREE.DoubleSide});
  }

  // =====================================================================
  // 1. BUOYANCY PLATFORM (hull)
  // =====================================================================
  plate(rrOutline(PA, PB, PR), 3.8, DECK, hullG, undefined, 0.08);
  // sheer rubbing strake / deck-edge cap
  plate(rrOutline(PA+0.14, PB+0.14, PR+0.14), 6.08, DECK+0.06, darkG, undefined, 0.03);
  // lower chine strake where the skirt bag is laced on
  plate(rrOutline(PA+0.1, PB+0.1, PR+0.1), 4.75, 5.0, darkG, undefined, 0.03);
  // vertical plating seams on the hull sides (port/starboard)
  [-1, 1].forEach(sd => {
    for(let x = -21; x <= 21; x += 3) add(box(0.06, 1.0, 0.05, 0.01), seam, x, 5.55, sd*(PB+0.02));
  });
  // seams on bow and stern faces
  [-1, 1].forEach(sx => { for(let z = -6; z <= 6; z += 3) add(box(0.05, 1.0, 0.06, 0.01), seam, sx*(PA+0.02), 5.55, z); });
  // team-colour band just below the sheer, segmented, both sides
  [-1, 1].forEach(sd => {
    for(let x = -22.2; x < 22; x += 3.3) add(box(2.9, 0.34, 0.08, 0.02), team, x + 1.45, 5.72, sd*(PB+0.04));
  });
  // team band across the bow face too
  for(let z = -6.6; z < 6.6; z += 3.3) add(box(0.08, 0.34, 2.9, 0.02), team, PA+0.04, 5.72, z + 1.65);

  // =====================================================================
  // 2. SKIRT: segmented inflatable bag + fingers all round
  // =====================================================================
  const BAG = [[-0.7,5.0],[0.25,5.0],[1.05,4.72],[1.65,4.15],[1.9,3.45],[1.75,2.8],[1.2,2.38],[0.35,2.22],[-0.7,2.35]];
  perim(PA, PB, PR, 2.6, 7).forEach((p, i) => {
    const g = orient(p);
    const k = p.arc ? (PR + 1.9)/PR : 1;
    extrude(BAG, p.len * k * 1.04, i % 2 ? skirtA : skirtB, 0, g, 0.06);
    if(!p.arc){
      // lacing seams / reinforcing strips at segment joints
      add(box(0.1, 1.5, 0.12, 0.02), skirtS, 1.86, 3.45, p.len/2, g);
      add(box(0.12, 0.12, p.len*0.9, 0.02), skirtS, 1.62, 4.2, 0, g);
    }
  });
  // fingers hanging under the bag, reaching just below the waterline
  perim(PA, PB, PR, 0.88, 8).forEach((p, i) => {
    const g = orient(p);
    const wi = p.len * 0.93, wo = p.len * 0.93 * (p.arc ? (PR + 1.5)/PR : 1), wm = p.len * 0.93 * (p.arc ? (PR + 0.4)/PR : 1);
    frustum([[-0.45,-wi/2],[0.4,-wm/2],[0.4,wm/2],[-0.45,wi/2]],
            [[-0.45,-wi/2],[1.55,-wo/2],[1.55,wo/2],[-0.45,wi/2]], 0, 2.62, i % 2 ? skirtA : skirtB, g);
  });

  // =====================================================================
  // 3. VEHICLE DECK (well) with ramp, tie-downs, markings
  // =====================================================================
  plate([[SX0+3, -SZ0], [24.5, -SZ0], [24.5, SZ0], [SX0+3, SZ0]], DECK-0.05, DY, deckM, undefined, 0.02);
  // bow apron forward of the ramp
  plate([[23.4,-9.5],[PA-0.4,-9.5],[PA-0.4,9.5],[23.4,9.5]], DECK-0.05, DY, roofM, undefined, 0.02);
  // outboard walkways
  [-1, 1].forEach(sd => plate([[SX0-1.2, sd*SZ1], [SX1+0.4, sd*SZ1], [SX1+0.4, sd*(PB-0.08)], [SX0-1.2, sd*(PB-0.08)]], DECK-0.05, DY, roofM, undefined, 0.02));
  // stern walkway
  plate([[-PA+0.4,-9.5],[SX0,-9.5],[SX0,9.5],[-PA+0.4,9.5]], DECK-0.05, DY, roofM, undefined, 0.02);
  // transverse deck plate seams
  for(let x = -20; x <= 22; x += 3) add(box(0.05, 0.02, 2*SZ0 - 0.1, 0.005), seam, x, DY + 0.01, 0);
  // lane markings (white dashes)
  [-3.85, 0, 3.85].forEach(z => { for(let x = -20.5; x < 22.5; x += 3) add(box(1.6, 0.02, 0.14, 0.005), lineW, x + 0.8, DY + 0.01, z); });
  // tie-down points: base plate + ring
  [-3.2, -1.1, 1.1, 3.2].forEach(z => {
    for(let x = -20.5; x <= 22.5; x += 2.6){
      add(cyl(0.13, 0.15, 0.06, 6), steel, x, DY + 0.03, z);
      const r = add(new THREE.TorusGeometry(0.11, 0.025, 4, 8), dark, x, DY + 0.08, z); r.rotation.x = Math.PI/2;
    }
  });

  // --- bow ramp (closed, leaning back between the superstructure noses) ---
  const rampProf = [[24.55, DECK], [24.6, DECK+0.35], [23.15, 11.1], [22.65, 11.1], [24.05, DECK]];
  extrude(rampProf, 2*SZ0 + 0.1, grey, 0, undefined, 0.06);
  const rSlope = Math.atan2(11.1 - DECK, 24.3 - 22.9); // angle of the ramp from horizontal
  // horizontal stiffeners on the outer face
  for(let i=1;i<=5;i++){
    const t = i/6, y = DECK + 0.2 + t*(11.1 - DECK - 0.3), x = 24.55 - t*(24.55 - 23.15) + 0.12;
    add(box(0.18, 0.16, 2*SZ0 - 0.4, 0.02), seam, x, y, 0);
  }
  // vertical ribs on the ramp face
  [-3.0, -1.0, 1.0, 3.0].forEach(z => {
    const len = Math.hypot(11.1 - DECK, 24.55 - 23.15);
    const r = add(box(0.16, len - 0.3, 0.14, 0.02), seam, (24.6 + 23.15)/2 + 0.1, (DECK + 11.1)/2, z);
    r.rotation.z = Math.atan2(24.6 - 23.15, 11.1 - DECK);
  });
  // hinge knuckles at the foot of the ramp
  for(let z = -3.6; z <= 3.61; z += 1.2) rx(add(cyl(0.18, 0.18, 0.6, 8), steel, 24.45, DECK + 0.16, z), Math.PI/2);
  // ramp locking dogs at the top corners and hydraulic rams to the superstructure noses
  [-1, 1].forEach(sd => {
    add(box(0.5, 0.4, 0.3), steel, 23.0, 10.7, sd*(SZ0 - 0.1));
    const ram = add(cyl(0.11, 0.11, 2.6, 6), steel, 23.25, 9.1, sd*(SZ0 - 0.35));
    ram.rotation.z = 0.5;
    add(cyl(0.16, 0.16, 1.0, 6), dark, 22.9, 8.4, sd*(SZ0 - 0.35)).rotation.z = 0.5;
  });
  // yellow-black warning chevrons along the ramp top edge
  const yel = M(0xc9a52c); for(let i = 0; i < 8; i++) add(box(0.06, 0.25, 0.5, 0.01), i % 2 ? yel : dark, 23.2, 10.95, -3.5 + i);

  // =====================================================================
  // 4. SIDE SUPERSTRUCTURES (troop compartments + engine rooms)
  // =====================================================================
  const SPROF = [[SX0, DECK], [SX1, DECK], [SX1, 9.0], [21.5, ROOF], [SX0, ROOF]];
  const roofTopAt = x => x <= 21.5 ? ROOF : 9.0 + (SX1 - x)/(SX1 - 21.5)*(ROOF - 9.0);
  [-1, 1].forEach(sd => {
    const zc = sd*(SZ0 + SZ1)/2, out = sd*SZ1, inn = sd*SZ0;
    extrude(SPROF, SZ1 - SZ0, grey, zc, undefined, 0.1);
    // roof non-slip deck and coaming
    plate([[SX0+0.3, sd*(SZ0+0.25)], [21.3, sd*(SZ0+0.25)], [21.3, sd*(SZ1-0.25)], [SX0+0.3, sd*(SZ1-0.25)]], ROOF - 0.02, ROOF + 0.05, roofM, undefined, 0.01);
    // sloped nose panel lines
    for(let i=1;i<4;i++){
      const t = i/4, x = SX1 - t*(SX1-21.5), y = 9.0 + t*(ROOF-9.0);
      add(box(0.12, 0.08, SZ1 - SZ0 - 0.3, 0.01), seam, x + 0.04, y + 0.03, zc).rotation.z = Math.atan2(ROOF-9.0, SX1-21.5);
    }
    // nose: navigation light boxes and a searchlight
    add(box(0.35, 0.35, 0.35), grey, SX1 - 0.4, 9.15, out - sd*0.4);
    add(box(0.12, 0.22, 0.22), sd > 0 ? M(0x2f8a3a) : red, SX1 - 0.15, 9.15, out - sd*0.4);
    // --- outer wall ---
    // segmented team-colour band
    for(let x = SX0 + 0.6; x < 20.5; x += 3.2) add(box(2.85, 0.6, 0.08, 0.02), team, x + 1.42, 9.05, out + sd*0.04);
    // row of troop-compartment windows (forward 2/3) with frames
    for(let x = -11.5; x <= 20.2; x += 1.25){
      if(Math.abs(x - 9) < 0.7 || Math.abs(x + 9) < 0.7) continue;
      add(box(0.8, 0.68, 0.06, 0.01), seam, x, 10.6, out + sd*0.03);
      add(box(0.62, 0.5, 0.06, 0.01), glass, x, 10.6, out + sd*0.06);
    }
    // engine-room air louvres (aft third)
    [-21.0, -16.4].forEach(x => {
      add(box(3.6, 2.2, 0.12, 0.02), darkG, x, 10.7, out + sd*0.05);
      for(let j=0;j<7;j++) add(box(3.4, 0.09, 0.14, 0.01), seam, x, 9.8 + j*0.3, out + sd*0.1);
    });
    // watertight doors with handles and sills
    [-19.0, -12.8, -3.4, 4.6, 15.2].forEach(x => {
      add(box(0.95, 1.85, 0.08, 0.02), seam, x, DY + 1.0, out + sd*0.04);
      add(box(0.75, 1.65, 0.08, 0.02), grey, x, DY + 1.0, out + sd*0.08);
      add(box(0.06, 0.25, 0.06, 0.01), steel, x + 0.25, DY + 1.0, out + sd*0.14);
      [0.4, 1.6].forEach(h => add(box(0.12, 0.08, 0.06, 0.01), steel, x - 0.36, DY + h, out + sd*0.13));
      add(box(1.0, 0.1, 0.25, 0.02), seam, x, DY + 0.05, out + sd*0.12);
    });
    // vertical panel seams on the outer wall
    for(let x = -23.4; x <= 21; x += 4.4) add(box(0.06, 1.9, 0.05, 0.01), seam, x, 7.55, out + sd*0.03);
    // ladders walkway → roof
    [-9, 9].forEach(x => {
      const h = ROOF - DY + 1.0;
      [-0.25, 0.25].forEach(dx => add(box(0.06, h, 0.06, 0.01), steel, x + dx, DY + h/2, out + sd*0.3));
      for(let y = DY + 0.4; y < ROOF; y += 0.42) add(box(0.5, 0.04, 0.04, 0.01), steel, x, y, out + sd*0.3);
      [DY + 1.0, ROOF - 0.5].forEach(y => add(box(0.06, 0.06, 0.3, 0.01), steel, x - 0.25, y, out + sd*0.16));
      [DY + 1.0, ROOF - 0.5].forEach(y => add(box(0.06, 0.06, 0.3, 0.01), steel, x + 0.25, y, out + sd*0.16));
    });
    // fire-hose boxes and fire extinguisher cabinets on the outer wall
    [-6.5, 11.5].forEach(x => { add(box(0.7, 0.9, 0.25), red, x, DY + 1.4, out + sd*0.13); add(box(0.5, 0.12, 0.05, 0.01), white, x, DY + 1.75, out + sd*0.27); });
    // cable trays running along the wall below the windows
    add(box(SX1 - SX0 - 4, 0.1, 0.14, 0.02), darkG, (SX0 + SX1)/2 - 1.6, 9.7, out + sd*0.08);
    // --- inboard wall (facing the vehicle deck) ---
    [-16, -4, 8, 18].forEach(x => {
      add(box(0.95, 1.85, 0.08, 0.02), seam, x, DY + 1.0, inn - sd*0.04);
      add(box(0.75, 1.65, 0.08, 0.02), grey, x, DY + 1.0, inn - sd*0.08);
      add(box(0.06, 0.25, 0.06, 0.01), steel, x + 0.25, DY + 1.0, inn - sd*0.14);
    });
    for(let x = -20; x <= 20; x += 2.0){
      add(box(0.12, ROOF - DY - 0.4, 0.1, 0.01), seam, x + 1.0, (DY + ROOF)/2 - 0.1, inn - sd*0.05);   // stiffeners
    }
    for(let x = -14; x <= 20; x += 2.0) {
      add(box(0.6, 0.45, 0.06, 0.01), glass, x, 10.9, inn - sd*0.05);
    }
    // deck lights along the inboard wall top
    for(let x = -18; x <= 18; x += 6){ add(box(0.3, 0.25, 0.3), darkG, x, 11.9, inn - sd*0.15); add(box(0.24, 0.08, 0.24, 0.01), lamp, x, 11.75, inn - sd*0.15); }
    // stern face doors and vents
    add(box(0.08, 1.85, 0.95, 0.02), seam, SX0 - 0.04, DY + 1.0, sd*7.25);
    add(box(0.08, 1.65, 0.75, 0.02), grey, SX0 - 0.08, DY + 1.0, sd*7.25);
    add(box(0.12, 1.2, 2.0, 0.02), darkG, SX0 - 0.06, 10.6, sd*7.25);
    for(let j=0;j<4;j++) add(box(0.14, 0.08, 1.9, 0.01), seam, SX0 - 0.1, 10.15 + j*0.3, sd*7.25);
  });

  // stern crossover structure closing the well aft (engine/gearbox room), carries the centre pylon
  extrude([[SX0, DECK], [-22.0, DECK], [-22.0, 10.6], [-22.6, 11.2], [SX0, 11.2]], 2*SZ0 + 0.1, grey, 0, undefined, 0.08);
  add(box(0.08, 1.85, 0.95, 0.02), seam, -21.96, DY + 1.0, 0);
  add(box(0.08, 1.65, 0.75, 0.02), grey, -21.92, DY + 1.0, 0);
  [-2.6, 2.6].forEach(z => { add(box(0.1, 0.9, 1.4, 0.02), darkG, -21.98, 9.4, z); for(let j=0;j<3;j++) add(box(0.14, 0.07, 1.3, 0.01), seam, -21.92, 9.1 + j*0.3, z); });
  for(let z = -3.6; z <= 3.6; z += 1.8) add(box(0.06, 0.4, 0.4, 0.01), lamp, -21.96, 10.2, z);

  // =====================================================================
  // 5. WHEELHOUSE (port forward) + mast
  // =====================================================================
  const WX0 = 10.0, WX1 = 17.2, WZ0 = -10.0, WZ1 = -4.8;
  const fx = y => WX1 + (y - ROOF)*0.2;   // forward-leaning bridge front
  frustum([[WX0,WZ0],[WX1,WZ0],[WX1,WZ1],[WX0,WZ1]], [[WX0,WZ0],[fx(14.3),WZ0],[fx(14.3),WZ1],[WX0,WZ1]], ROOF, 14.3, whG);
  frustum([[WX0+0.05,WZ0+0.05],[fx(14.3)-0.05,WZ0+0.05],[fx(14.3)-0.05,WZ1-0.05],[WX0+0.05,WZ1-0.05]],
          [[WX0+0.05,WZ0+0.05],[fx(15.35)-0.05,WZ0+0.05],[fx(15.35)-0.05,WZ1-0.05],[WX0+0.05,WZ1-0.05]], 14.3, 15.35, glass);
  plate([[WX0-0.25,WZ0-0.3],[fx(15.35)+0.35,WZ0-0.3],[fx(15.35)+0.35,WZ1+0.3],[WX0-0.25,WZ1+0.3]], 15.35, 15.7, whG, undefined, 0.05);
  // back wall over the glass band (rear has no windows)
  add(box(0.12, 1.05, WZ1 - WZ0 - 0.1, 0.02), whG, WX0 + 0.04, 14.83, (WZ0 + WZ1)/2);
  // window mullions: front (sloped) and sides
  const lean = Math.atan(0.2);
  for(let z = WZ0 + 0.55; z < WZ1 - 0.3; z += 0.85) add(box(0.1, 1.08, 0.1, 0.01), whG, fx(14.83) - 0.02, 14.83, z).rotation.z = -lean;
  [WZ0, WZ1].forEach(z => { for(let x = WX0 + 1.3; x < fx(14.3) - 0.2; x += 1.0) add(box(0.1, 1.06, 0.12, 0.01), whG, x, 14.83, z); });
  // sun visor over the front windows
  add(box(0.7, 0.08, WZ1 - WZ0 + 0.4, 0.02), whG, fx(15.35) + 0.5, 15.38, (WZ0 + WZ1)/2);
  // wipers
  for(let z = WZ0 + 0.95; z < WZ1 - 0.3; z += 1.7) add(box(0.04, 0.7, 0.05, 0.01), dark, fx(14.8) + 0.05, 14.8, z).rotation.z = -lean;
  // wheelhouse wall details: door, portholes, panel seams, wing lights
  add(box(0.95, 1.7, 0.08, 0.02), seam, WX0 + 1.0, ROOF + 0.95, WZ1 + 0.04);
  add(box(0.75, 1.5, 0.08, 0.02), whG, WX0 + 1.0, ROOF + 0.95, WZ1 + 0.08);
  add(box(0.06, 0.2, 0.06, 0.01), steel, WX0 + 1.25, ROOF + 0.95, WZ1 + 0.14);
  [WZ0, WZ1].forEach((z, k) => {
    const s = k ? 1 : -1;
    add(box(0.4, 0.4, 0.5), whG, fx(15.0) - 0.4, 15.0, z + s*0.3);          // bridge-wing searchlight pedestal
    rz(add(cyl(0.18, 0.22, 0.35, 8), steel, fx(15.0) - 0.4, 15.38, z + s*0.3), Math.PI/2);
    add(cyl(0.16, 0.16, 0.04, 8), lamp, fx(15.0) - 0.21, 15.38, z + s*0.3).rotation.z = Math.PI/2;
    add(box(0.06, 1.6, 0.05, 0.01), seam, WX0 + 3.5, ROOF + 0.95, z + s*0.03);
  });
  // ladder up the wheelhouse rear
  [-0.25, 0.25].forEach(dz => add(box(0.06, 3.9, 0.06, 0.01), steel, WX0 - 0.3, ROOF + 1.95, -6.0 + dz));
  for(let y = ROOF + 0.4; y < 15.8; y += 0.42) add(box(0.04, 0.04, 0.5, 0.01), steel, WX0 - 0.3, y, -6.0);
  [ROOF + 1.0, 15.0].forEach(y => add(box(0.32, 0.06, 0.06, 0.01), steel, WX0 - 0.15, y, -6.25));
  // roof railing on the wheelhouse
  railing([[WX0, WZ0 - 0.15], [fx(15.35) + 0.2, WZ0 - 0.15], [fx(15.35) + 0.2, WZ1 + 0.15], [WX0, WZ1 + 0.15]], 15.7, 0.9, true);
  // mast: tapered lattice-style tower on the wheelhouse roof
  const MX = 12.6, MZ = -7.4;
  frustum([[MX-0.8,MZ-0.8],[MX+0.8,MZ-0.8],[MX+0.8,MZ+0.8],[MX-0.8,MZ+0.8]], [[MX-0.3,MZ-0.3],[MX+0.3,MZ-0.3],[MX+0.3,MZ+0.3],[MX-0.3,MZ+0.3]], 15.7, 19.4, whG);
  for(let y = 16.3; y < 19.2; y += 0.7){ const w = 1.6 - (y - 15.7)/3.7*1.0 + 0.04; add(box(w, 0.08, w, 0.01), seam, MX, y, MZ); }
  plate([[MX-1.1,MZ-1.1],[MX+1.1,MZ-1.1],[MX+1.1,MZ+1.1],[MX-1.1,MZ+1.1]], 19.3, 19.45, whG, undefined, 0.02);  // radar platform
  railing([[MX-1.05,MZ-1.05],[MX+1.05,MZ-1.05],[MX+1.05,MZ+1.05],[MX-1.05,MZ+1.05]], 19.45, 0.6, true);
  add(cyl(0.3, 0.38, 0.6, 8), steel, MX, 19.75, MZ);                 // radar pedestal
  add(box(0.35, 0.35, 3.6, 0.04), darkG, MX, 20.2, MZ).rotation.y = 0.5;   // search radar antenna bar
  add(box(0.1, 0.45, 3.4, 0.02), seam, MX + 0.18*Math.cos(0.5), 20.2, MZ - 0.18*Math.sin(0.5)).rotation.y = 0.5;
  add(cyl(0.07, 0.09, 2.6, 6), steel, MX - 0.7, 20.75, MZ + 0.7);   // top pole
  add(box(0.08, 0.08, 2.2, 0.01), steel, MX - 0.7, 21.4, MZ + 0.7);  // yard
  [-1, 1].forEach(s => { add(cyl(0.02, 0.02, 1.0, 4), steel, MX - 0.7, 21.9, MZ + 0.7 + s*1.05); add(box(0.1, 0.12, 0.1, 0.01), lamp, MX - 0.7, 21.3, MZ + 0.7 + s*0.9); });
  add(cyl(0.08, 0.08, 0.14, 6), lamp, MX - 0.7, 22.1, MZ + 0.7);
  // navigation radar on a small bracket on the mast front
  add(box(0.7, 0.12, 0.3, 0.02), whG, MX + 0.75, 18.2, MZ);
  add(cyl(0.12, 0.12, 0.3, 6), steel, MX + 0.95, 18.4, MZ);
  add(box(0.18, 0.12, 1.6, 0.02), darkG, MX + 0.95, 18.6, MZ);
  // whip antennas and satcom domes on the wheelhouse roof
  [[WX0 + 0.6, WZ0 + 0.5], [WX0 + 0.6, WZ1 - 0.5], [15.8, WZ1 - 0.6]].forEach(([x,z]) => {
    add(cyl(0.12, 0.15, 0.3, 6), steel, x, 15.85, z);
    add(cyl(0.02, 0.03, 4.2, 4), dark, x, 18.05, z);
  });
  add(cyl(0.25, 0.3, 0.3, 8), steel, 15.4, 15.85, -9.2);
  add(new THREE.SphereGeometry(0.42, 8, 5, 0, Math.PI*2, 0, Math.PI/2), white, 15.4, 16.0, -9.2);

  // =====================================================================
  // 6. LIFT FANS — four big intakes on the superstructure roofs
  // =====================================================================
  [-1, 1].forEach(sd => [1.6, -9.0].forEach(x => {
    const z = sd*7.25, R = 2.35;
    add(cyl(R + 0.25, R + 0.4, 0.7, 16), grey, x, ROOF + 0.35, z);            // collar
    add(cyl(R, R, 0.06, 16), dark, x, ROOF + 0.71, z);                         // dark throat
    add(cyl(0.55, 0.65, 0.25, 10), steel, x, ROOF + 0.82, z);                  // fan hub
    add(cyl(0.2, 0.4, 0.3, 8), steel, x, ROOF + 1.05, z);
    for(let k=0;k<10;k++){                                                   // radial grille bars
      const b = add(box(R*2 - 0.1, 0.08, 0.1, 0.01), steel, x, ROOF + 0.76, z); b.rotation.y = k/10*Math.PI;
    }
    [0.95, 1.65].forEach(rr => { const t = add(new THREE.TorusGeometry(rr, 0.05, 4, 16), steel, x, ROOF + 0.77, z); t.rotation.x = Math.PI/2; });
    const rim = add(new THREE.TorusGeometry(R + 0.3, 0.08, 4, 18), seam, x, ROOF + 0.72, z); rim.rotation.x = Math.PI/2;
  }));

  // =====================================================================
  // 7. WEAPONS
  // =====================================================================
  // AK-630M six-barrel 30 mm CIWS mounts
  function ak630(x, z, yaw){
    add(cyl(1.0, 1.15, 0.5, 10), grey, x, ROOF + 0.25, z);                     // deck ring
    const T = group(x, ROOF + 0.5, z); T.rotation.y = yaw;
    add(cyl(0.95, 0.98, 0.18, 10), seam, 0, 0.09, 0, T);
    frustum([[-0.9,-0.75],[0.75,-0.75],[1.0,-0.35],[1.0,0.35],[0.75,0.75],[-0.9,0.75]],
            [[-0.7,-0.55],[0.55,-0.55],[0.7,-0.3],[0.7,0.3],[0.55,0.55],[-0.7,0.55]], 0.18, 1.25, grey, T);
    add(box(0.5, 0.45, 0.7, 0.04), grey, 1.05, 0.8, 0, T);                     // mantlet
    const jacket = rz(add(cyl(0.2, 0.22, 2.3, 10), steel, 2.35, 0.82, 0, T), Math.PI/2);
    rz(add(cyl(0.25, 0.25, 0.35, 10), dark, 3.45, 0.82, 0, T), Math.PI/2);    // muzzle cluster
    for(let k=0;k<6;k++){ const a = k/6*Math.PI*2; rz(add(cyl(0.035, 0.035, 0.3, 5), dark, 3.72, 0.82 + Math.cos(a)*0.14, Math.sin(a)*0.14, T), Math.PI/2); }
    add(box(0.5, 0.2, 0.5, 0.03), seam, -0.2, 1.33, 0, T);                     // roof hatch
    [-1, 1].forEach(s => add(box(0.3, 0.18, 0.08, 0.02), steel, 0.2, 0.55, s*0.78, T));
    return jacket;
  }
  ak630(6.4, -7.0, 0.15);
  ak630(8.6, 7.4, -0.1);
  // MR-123 fire-control radar on a small cabin, starboard forward
  add(box(3.0, 1.9, 2.4, 0.08), grey, 13.6, ROOF + 0.95, 7.25);
  add(box(0.06, 1.5, 0.8, 0.02), seam, 15.12, ROOF + 0.85, 7.25);
  add(box(0.6, 0.4, 0.06, 0.01), glass, 13.0, ROOF + 1.3, 7.25 + 1.22);
  add(cyl(0.55, 0.65, 0.6, 10), steel, 13.6, ROOF + 2.2, 7.25);
  add(new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI*2, 0, Math.PI/2), white, 13.6, ROOF + 2.45, 7.25);
  add(box(0.5, 0.5, 0.6, 0.03), grey, 14.15, ROOF + 2.0, 7.25);
  railing([[12.25, 6.2], [14.95, 6.2], [14.95, 8.3], [12.25, 8.3]], ROOF + 1.9, 0.75, true);
  // MS-227 140 mm rocket launchers (retractable) on the forward roofs
  function ms227(x, z){
    add(box(2.3, 0.35, 2.3, 0.06), seam, x, ROOF + 0.17, z);                   // retraction well cover
    add(cyl(0.85, 0.95, 0.35, 10), grey, x, ROOF + 0.52, z);                    // turntable
    [-0.7, 0.7].forEach(dz => add(box(0.7, 0.9, 0.18, 0.03), grey, x, ROOF + 1.1, z + dz));   // cradle cheeks
    const L = group(x, ROOF + 1.45, z); L.rotation.z = 0.32;
    add(box(2.2, 1.05, 1.25, 0.06), grey, 0, 0, 0, L);                       // launcher box
    add(box(0.08, 0.95, 1.15, 0.02), dark, 1.12, 0, 0, L);                     // front plate
    for(let r=0;r<3;r++) for(let c=0;c<4;c++)                                  // tube mouths
      rz(add(cyl(0.11, 0.11, 0.12, 8), steel, 1.17, -0.3 + r*0.3, -0.42 + c*0.28, L), Math.PI/2);
    add(box(0.5, 0.25, 1.0, 0.03), seam, -1.05, -0.45, 0, L);                  // breech box
    rz(add(cyl(0.12, 0.12, 0.8, 6), steel, 0.2, -0.72, 0, L), 0.9);             // elevation ram
  }
  ms227(19.4, -7.2);
  ms227(19.4, 7.2);
  // MANPADS (Igla) posts: pedestal, seat, launcher tube
  function manpads(x, z){
    add(cyl(0.35, 0.4, 0.15, 8), seam, x, ROOF + 0.07, z);
    add(cyl(0.09, 0.11, 1.2, 6), steel, x, ROOF + 0.75, z);
    add(box(0.5, 0.12, 0.4, 0.02), darkG, x - 0.15, ROOF + 1.0, z);
    rz(add(cyl(0.05, 0.05, 1.6, 6), M(0x4d5a3a), x + 0.1, ROOF + 1.45, z), Math.PI/2 - 0.35);
    add(box(0.2, 0.18, 0.12, 0.02), dark, x, ROOF + 1.32, z);
  }
  [-1, 1].forEach(sd => { manpads(-3.6, sd*5.0); manpads(-4.8, sd*5.0); });
  // ready-use lockers next to the MANPADS posts
  [-1, 1].forEach(sd => add(box(1.4, 0.7, 0.6, 0.05), grey, -4.2, ROOF + 0.35, sd*5.85));

  // =====================================================================
  // 8. STERN PROPULSION: three ducted propellers on pylons
  // =====================================================================
  const RO = 3.3, RI = 2.85, DL = 3.2;
  const ductProf = [[RI,-DL/2],[RI+0.25,-DL/2],[RO,-DL/2+0.6],[RO,DL/2-0.35],[RO-0.12,DL/2],[RI+0.05,DL/2],[RI-0.08,DL/2-0.5],[RI,-DL/2]].map(([r,y]) => new THREE.Vector2(r, y));
  function duct(x, z, yC, pylonBaseY){
    const D = group(x, yC, z);
    const ring = add(new THREE.LatheGeometry(ductProf, 28), grey, 0, 0, 0, D); ring.rotation.z = Math.PI/2;
    // team-colour band and stiffening hoops around the duct
    rz(add(new THREE.CylinderGeometry(RO + 0.05, RO + 0.05, 0.75, 28, 1, true), team, 0.2, 0, 0, D), Math.PI/2);
    [-0.95, 1.15].forEach(dx => { const t = add(new THREE.TorusGeometry(RO + 0.02, 0.07, 4, 28), seam, dx, 0, 0, D); t.rotation.y = Math.PI/2; });
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2 + Math.PI/8; const s = add(box(DL - 0.9, 0.12, 0.14, 0.02), seam, -0.15, Math.cos(a)*(RO + 0.04), Math.sin(a)*(RO + 0.04), D); s.rotation.x = -a; }
    // propeller: spinner, hub, four pitched blades
    rz(add(cyl(0.55, 0.6, 1.2, 10), steel, 0.1, 0, 0, D), Math.PI/2);
    rz(add(cyl(0.05, 0.55, 0.9, 10), steel, 1.15, 0, 0, D), -Math.PI/2);
    for(let k=0;k<4;k++){
      const a = k/4*Math.PI*2 + 0.4;
      const bl = add(box(0.14, 2.35, 0.75, 0.04), darkG, 0.1, Math.cos(a)*1.65, Math.sin(a)*1.65, D);
      bl.rotation.set(a, 0.55, 0);
    }
    // gearbox nacelle and stator struts behind the propeller
    rz(add(cyl(0.6, 0.45, 1.6, 10), grey, -0.95, 0, 0, D), Math.PI/2);
    for(let k=0;k<3;k++){ const a = k/3*Math.PI*2; const st = add(box(0.35, RI - 0.3, 0.16, 0.03), grey, -1.0, Math.cos(a)*(RI/2 + 0.2), Math.sin(a)*(RI/2 + 0.2), D); st.rotation.x = -a; }
    // protective grille on the intake face
    [-1.6, -0.8, 0, 0.8, 1.6].forEach(dz => { const h = 2*Math.sqrt(RI*RI - dz*dz); add(box(0.05, h, 0.05, 0.01), steel, DL/2 - 0.05, 0, dz, D); });
    [-1.6, -0.8, 0, 0.8, 1.6].forEach(dy => { const w = 2*Math.sqrt(RI*RI - dy*dy); add(box(0.05, 0.05, w, 0.01), steel, DL/2 - 0.08, dy, 0, D); });
    // two vertical rudder vanes behind the duct on top/bottom brackets
    [-1, 1].forEach(s => add(box(1.5, 0.22, 3.3, 0.04), grey, -DL/2 - 0.45, s*2.95, 0, D));
    [-1.15, 1.15].forEach(dz => {
      const v = add(box(1.0, 5.5, 0.16, 0.04), grey, -DL/2 - 0.75, 0, dz, D);
      add(cyl(0.07, 0.07, 5.8, 6), steel, -DL/2 - 0.3, 0, dz, D);               // rudder stock
      add(box(0.55, 0.12, 0.18, 0.02), team, -DL/2 - 0.85, 0, dz, D);           // vane marking stripe
    });
    // pylon down to the structure below
    const top = yC - RO + 0.25, ph = top - pylonBaseY;
    frustum([[x-2.6, z-1.1],[x+2.0, z-1.1],[x+2.0, z+1.1],[x-2.6, z+1.1]],
            [[x-1.4, z-0.45],[x+1.0, z-0.45],[x+1.0, z+0.45],[x-1.4, z+0.45]], pylonBaseY, top, grey);
    add(box(0.08, ph*0.8, 0.6, 0.02), seam, x + 1.62, pylonBaseY + ph*0.45, z).rotation.z = Math.atan2(1.0, ph);
    // pylon access ladder rungs on the back edge
    for(let y = pylonBaseY + 0.4; y < top - 0.2; y += 0.42){ const t = (y - pylonBaseY)/ph; add(box(0.04, 0.04, 0.5, 0.01), steel, x - 2.6 + t*1.2 - 0.12, y, z); }
    // base fairing plate
    add(box(5.2, 0.12, 2.6, 0.03), seam, x - 0.3, pylonBaseY + 0.06, z);
    // obstruction light on top
    add(box(0.3, 0.25, 0.3, 0.02), grey, 0, RO + 0.05, 0, D);
    add(cyl(0.08, 0.08, 0.15, 6), red, 0, RO + 0.25, 0, D);
  }
  const YC = 21.9 - RO;
  duct(-21.6, -7.25, YC, ROOF + 0.05);
  duct(-21.6, 7.25, YC, ROOF + 0.05);
  duct(-22.6, 0, YC, 11.2);

  // =====================================================================
  // 9. ROOF EQUIPMENT: gas-turbine exhausts, vents, life rafts, antennas
  // =====================================================================
  [-1, 1].forEach(sd => {
    // gas turbine exhaust stacks with dark mouths and heat shields
    [sd*5.7, sd*8.85].forEach(z => {
      add(box(2.4, 1.5, 1.9, 0.08), grey, -15.6, ROOF + 0.75, z);
      add(box(2.0, 0.08, 1.5, 0.02), dark, -15.6, ROOF + 1.52, z);
      [-0.6, 0, 0.6].forEach(dx => add(box(0.08, 0.1, 1.5, 0.01), steel, -15.6 + dx, ROOF + 1.55, z));
      add(box(2.5, 0.2, 2.0, 0.03), seam, -15.6, ROOF + 1.2, z);
    });
    // engine-room ventilation heads
    [-19.0, -12.0, -5.8, 4.8, 10.2].forEach((x, i) => {
      const z = sd*(i % 2 ? 9.2 : 5.3);
      add(box(0.9, 0.8, 0.9, 0.05), grey, x, ROOF + 0.4, z);
      add(box(0.1, 0.5, 0.7, 0.01), dark, x + 0.47, ROOF + 0.45, z);
      add(box(1.05, 0.1, 1.05, 0.02), grey, x, ROOF + 0.85, z);
    });
    // mushroom vents
    [-17.8, -13.4, -1.8, 7.0].forEach(x => { add(cyl(0.15, 0.15, 0.6, 6), steel, x, ROOF + 0.3, sd*6.4); add(cyl(0.32, 0.25, 0.2, 8), grey, x, ROOF + 0.65, sd*6.4); });
    // roof hatches
    [-6.0, 4.0, -13.0].forEach(x => { add(box(1.0, 0.18, 0.8, 0.04), grey, x, ROOF + 0.1, sd*8.2); add(box(0.5, 0.06, 0.06, 0.01), steel, x, ROOF + 0.22, sd*8.2); });
    // life-raft canisters (PSN) in cradles along the outboard roof edge
    [-12.6, -4.2, 4.6].concat(sd > 0 ? [11.2, 16.6] : []).forEach(x => {
      add(box(1.9, 0.35, 1.5, 0.04), seam, x, ROOF + 0.17, sd*9.4);                       // cradle
      [-0.38, 0.38].forEach(dz => {
        rz(add(cyl(0.34, 0.34, 1.6, 10), raftM, x, ROOF + 0.62, sd*9.4 + dz), Math.PI/2);
        [-0.45, 0.45].forEach(dx => rz(add(cyl(0.36, 0.36, 0.08, 10), orange, x + dx, ROOF + 0.62, sd*9.4 + dz), Math.PI/2));
      });
    });
    // whip antennas on insulator bases along the roof
    [-10.8, 0.8, 18.0].forEach(x => { add(cyl(0.12, 0.16, 0.4, 6), steel, x, ROOF + 0.2, sd*(SZ0 + 0.6)); add(cyl(0.02, 0.03, 4.5, 4), dark, x, ROOF + 2.6, sd*(SZ0 + 0.6)); });
    // deck floodlights on short masts
    [-21.0, 6.0].forEach(x => { add(cyl(0.06, 0.08, 1.5, 6), steel, x, ROOF + 0.75, sd*9.8); add(box(0.3, 0.25, 0.25, 0.02), darkG, x, ROOF + 1.6, sd*9.8); add(box(0.04, 0.18, 0.2, 0.01), lamp, x + 0.17, ROOF + 1.6, sd*9.8); });
    // roof railings: outboard edge and inboard (well) edge
    const outPts = [], inPts = [];
    for(let x = SX0 + 0.4; x <= 21.2; x += 2.05){ outPts.push([x, sd*(SZ1 - 0.15)]); inPts.push([x, sd*(SZ0 + 0.15)]); }
    railing(outPts, ROOF + 0.05, 1.05);
    railing(inPts, ROOF + 0.05, 1.05);
    // stern-end roof rail
    railing([[SX0 + 0.15, sd*(SZ0 + 0.15)], [SX0 + 0.15, sd*(SZ0 + 2.2)], [SX0 + 0.15, sd*(SZ1 - 2.2)], [SX0 + 0.15, sd*(SZ1 - 0.15)]], ROOF + 0.05, 1.05);
  });

  // =====================================================================
  // 10. MAIN DECK EDGE: railing, bollards, fairleads, pennant numbers
  // =====================================================================
  {
    const P = perim(PA - 0.3, PB - 0.3, PR - 0.3, 1.7, 4).map(p => [p.x, p.z]);
    railing(P, DY, 1.0, true);
  }
  // bollards and fairleads on bow, stern and walkways
  [[25.2, -7.5], [25.2, 7.5], [25.2, -5.0], [25.2, 5.0], [-25.8, -6.0], [-25.8, 6.0], [-25.8, -2.0], [-25.8, 2.0], [0, -10.6], [0, 10.6], [-14, -10.6], [-14, 10.6], [14, -10.6], [14, 10.6]].forEach(([x, z]) => {
    add(box(0.9, 0.12, 0.45, 0.03), steel, x, DY + 0.06, z);
    [-0.22, 0.22].forEach(dx => { add(cyl(0.13, 0.13, 0.45, 8), dark, x + dx, DY + 0.33, z); add(cyl(0.18, 0.18, 0.06, 8), dark, x + dx, DY + 0.57, z); });
  });
  // bow navigation lights and anchor-light post
  add(cyl(0.06, 0.08, 2.2, 6), steel, 25.6, DY + 1.1, 0);
  add(cyl(0.1, 0.1, 0.25, 6), lamp, 25.6, DY + 2.3, 0);
  add(box(0.5, 0.12, 0.5, 0.02), steel, 25.6, DY + 0.06, 0);
  // stern light
  add(cyl(0.06, 0.08, 1.4, 6), steel, -25.9, DY + 0.7, 0);
  add(cyl(0.1, 0.1, 0.2, 6), lamp, -25.9, DY + 1.5, 0);
  // stern fenders on the transverse structure face
  for(let z = -3.2; z <= 3.2; z += 1.6) rz(add(cyl(0.2, 0.2, 1.0, 8), rubber, SX0 - 0.2, 7.5, z), 0);
  // pennant numbers on both outer superstructure walls, forward
  const num = numberMat('722');
  [-1, 1].forEach(sd => {
    const pl = add(new THREE.PlaneGeometry(4.0, 2.0), num, 17.2, 7.65, sd*(SZ1 + 0.03));
    pl.rotation.y = sd > 0 ? 0 : Math.PI;
  });

  // =====================================================================
  // 11. CARGO: three original low-poly armoured vehicles chained on the deck
  // =====================================================================
  function tank(x, z){
    const T = group(x, DY, z);
    [-1, 1].forEach(s => {
      add(box(6.6, 0.95, 0.6, 0.12), track, 0, 0.47, s*1.55, T);
      for(let i=0;i<6;i++) rx(add(cyl(0.36, 0.36, 0.62, 8), dark, -2.35 + i*0.94, 0.42, s*1.55, T), Math.PI/2);
      add(box(6.2, 0.1, 0.75, 0.02), green, 0, 0.98, s*1.45, T);                        // fender
    });
    extrude([[-3.3,0.6],[3.0,0.6],[3.4,1.05],[2.7,1.65],[-3.3,1.65]], 2.5, green, 0, T, 0.06);
    frustum([[-1.8,-1.4],[1.2,-1.4],[2.0,-0.6],[2.0,0.6],[1.2,1.4],[-1.8,1.4]],
            [[-1.6,-1.0],[0.8,-1.0],[1.4,-0.4],[1.4,0.4],[0.8,1.0],[-1.6,1.0]], 1.65, 2.45, green, T);
    rz(add(cyl(0.09, 0.11, 4.2, 8), steel, 3.6, 2.05, 0, T), Math.PI/2);            // gun (traversed to the rear on transit? kept forward)
    add(cyl(0.3, 0.32, 0.18, 8), green, -0.7, 2.53, 0.5, T);
    add(box(0.6, 0.25, 2.4, 0.03), green, -2.0, 2.0, 0, T);                          // turret bustle box
    [-1, 1].forEach(s => { for(let j=0;j<4;j++) add(box(0.4, 0.22, 0.12, 0.02), green, 1.0 - j*0.48, 1.85, s*1.3, T); });  // ERA
    return T;
  }
  function btr(x, z){
    const T = group(x, DY, z);
    extrude([[-3.6,0.55],[2.6,0.55],[3.7,1.3],[2.6,1.95],[-3.4,2.05],[-3.7,1.4]], 2.8, green, 0, T, 0.06);
    [-1, 1].forEach(s => [-2.3, -1.0, 0.9, 2.2].forEach(wx => {
      rx(add(cyl(0.55, 0.55, 0.42, 10), rubber, wx, 0.55, s*1.3, T), Math.PI/2);
      rx(add(cyl(0.25, 0.25, 0.46, 8), steel, wx, 0.55, s*1.3, T), Math.PI/2);
    }));
    add(cyl(0.6, 0.65, 0.5, 8), green, 0.6, 2.25, 0, T);                           // small turret
    rz(add(cyl(0.05, 0.05, 2.0, 6), steel, 1.9, 2.35, 0, T), Math.PI/2);
    [-0.7, 0.7].forEach(s => add(box(0.45, 0.12, 0.5, 0.02), green, -1.8, 2.06, s, T));   // hatches
    return T;
  }
  function bmp(x, z){
    const T = group(x, DY, z);
    [-1, 1].forEach(s => {
      add(box(6.0, 0.8, 0.5, 0.1), track, 0, 0.4, s*1.4, T);
      for(let i=0;i<6;i++) rx(add(cyl(0.32, 0.32, 0.52, 8), dark, -2.2 + i*0.88, 0.36, s*1.4, T), Math.PI/2);
    });
    extrude([[-3.1,0.5],[2.4,0.5],[3.2,0.95],[2.1,1.75],[-3.1,1.85]], 2.9, green, 0, T, 0.06);
    frustum([[-0.9,-0.95],[0.8,-0.95],[1.1,-0.5],[1.1,0.5],[0.8,0.95],[-0.9,0.95]],
            [[-0.7,-0.7],[0.5,-0.7],[0.75,-0.35],[0.75,0.35],[0.5,0.7],[-0.7,0.7]], 1.8, 2.4, green, T);
    rz(add(cyl(0.12, 0.12, 1.6, 8), steel, 1.8, 2.1, 0, T), Math.PI/2);
    rz(add(cyl(0.04, 0.04, 1.8, 6), steel, 2.0, 2.15, 0.25, T), Math.PI/2);
    return T;
  }
  const cargo = [tank(12.0, 0), btr(1.0, -2.0), btr(-0.5, 2.0), bmp(-11.5, 0)];
  // tie-down chains (short dark diagonal bars from vehicle to deck rings)
  [[12.0, 0, 3.0, 1.9], [1.0, -2.0, 3.0, 1.45], [-0.5, 2.0, 3.0, 1.45], [-11.5, 0, 2.8, 1.75]].forEach(([x, z, dx, dz]) => {
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
      const c = add(box(0.06, 0.06, 0.9, 0.01), dark, x + sx*dx, DY + 0.28, z + sz*(dz + 0.32));
      c.rotation.x = sz*0.6;
    }));
  });
}});
