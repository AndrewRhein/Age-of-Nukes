// Reinforced wall — one 20 m heavy rampart segment (tiles end to end along Z).
// Segment runs z = -10 .. +10, faces +X, sits within x = -3 .. +3, underside y = 0.
registerVehicle({ id:'reinforced', name:'Reinforced wall', nation:'United States', role:'Heavy defensive wall segment', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const conc   = paint(0xa7a296);   // cast concrete
  const concD  = paint(0x8f8a7f);   // darker concrete (plinth, caps)
  const armour = paint(0x5f6343);   // olive-drab armour plate
  const armD   = paint(0x4b4f35);   // plate edges / bolts
  const liner  = paint(0xb7a57c);   // HESCO geotextile liner
  const earth  = paint(0x6f5d43);   // earth fill
  const bagM   = paint(0x9d8b62);   // sandbags (coyote)
  const bagM2  = paint(0x8f7e57);
  const wireM  = M(0x6f716a, {roughness:0.55, metalness:0.2});
  const steel  = paint(0x52555a);   // walkway steel
  const steelD = mats.steel;
  const dark   = mats.dark;
  const slitM  = M(0x111111);
  const lamp   = M(0xfff6d8, {emissive:new THREE.Color(0x6b6040), roughness:0.3});

  const Z0 = -10, Z1 = 10;
  // extrude()'s bevel grows the outline outward by the bevel size, so shrink profiles first
  function inset(pts, d){
    let A = 0; for (let i=0;i<pts.length;i++){ const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length]; A += x1*y2-x2*y1; }
    const sg = A > 0 ? 1 : -1, n = pts.length;
    const lines = pts.map((p,i) => { const q = pts[(i+1)%n]; let dx=q[0]-p[0], dy=q[1]-p[1]; const L=Math.hypot(dx,dy); dx/=L; dy/=L;
      const nx = -dy*sg, ny = dx*sg; return [p[0]+nx*d, p[1]+ny*d, dx, dy]; });
    return pts.map((p,i) => { const a = lines[(i-1+n)%n], b = lines[i];
      const den = a[2]*b[3]-a[3]*b[2]; if (Math.abs(den) < 1e-9) return [b[0], b[1]];
      const t = ((b[0]-a[0])*b[3]-(b[1]-a[1])*b[2])/den; return [a[0]+a[2]*t, a[1]+a[3]*t]; });
  }
  const ext = (pts, depth, mat, z, bev) => extrude(inset(pts, Math.min(bev, depth*0.2)), depth, mat, z, undefined, bev);
  // outer (+X) face of the cast core: sloped from x=1.4 at y=0.3 to x=0.6 at y=6.6
  const xc = y => 1.4 - 0.8*(y-0.3)/6.3;
  const SLOPE = Math.atan(0.8/6.3);
  const BUT = [-7.5, -2.5, 2.5, 7.5];         // buttress centres
  const BW = 0.9;                              // buttress width
  const inBut = (z, pad=0) => BUT.some(b => Math.abs(z-b) < BW/2 + pad);

  // ---------- ground slab ----------
  add(box(6.0, 0.3, 20, 0.05), concD, 0, 0.15, 0).name = 'slab';
  // inner toe / footing strip and outer footing under the baskets
  add(box(0.4, 0.35, 20, 0.06), concD, -1.38, 0.47, 0).name = 'innerToe';

  // ---------- cast concrete core (4 panels, chamfered seams) ----------
  const coreProf = [[-1.2,0.3],[1.4,0.3],[0.6,6.6],[-1.2,6.6]];
  for (let i=0;i<4;i++){
    const zc = -7.5 + i*5;
    ext(coreProf, 5, conc, zc, 0.07).name = 'corePanel';
    // parapet block on top of each panel
    add(box(1.15, 0.8, 5, 0.06), conc, 0.225, 7.0, zc).name = 'parapet';
    // firing step along the inner foot of the parapet
    add(box(0.45, 0.28, 5, 0.04), concD, -0.57, 6.74, zc).name = 'firingStep';
  }

  // ---------- buttresses on the outer face ----------
  const butProf = [[0.9,0.3],[2.85,0.3],[2.85,3.0],[1.05,6.6],[0.5,6.6]];
  const slopeLen = Math.hypot(1.8, 3.6), slopeAng = Math.atan2(1.8, 3.6);
  for (const zb of BUT){
    ext(butProf, BW, conc, zb, 0.07).name = 'buttress';
    add(box(0.3, 0.3, BW+0.2, 0.05), concD, 2.72, 0.45, zb).name = 'buttressFoot';
    // front armour plate
    add(box(0.08, 2.55, BW+0.06, 0.03), armour, 2.89, 1.65, zb).name = 'butPlateFront';
    for (const yy of [0.55, 1.65, 2.75]) for (const s of [-1,1])
      add(box(0.05, 0.09, 0.09, 0.015), armD, 2.94, yy, zb + s*0.36).name = 'bolt';
    add(box(0.04, 0.42, BW-0.04, 0.012), team, 2.94, 2.3, zb).name = 'teamBut';
    // sloped armour plate (follows the buttress back slope)
    const g = group(1.95 + 0.894*0.045, 4.8 + 0.447*0.045, zb);
    g.rotation.z = slopeAng;
    add(box(0.08, slopeLen-0.15, BW+0.06, 0.03), armour, 0, 0, 0, g).name = 'butPlateSlope';
    for (let k=-3;k<=3;k++) for (const s of [-1,1])
      add(box(0.05, 0.09, 0.09, 0.015), armD, 0.05, k*0.6, s*0.36, g).name = 'bolt';
    add(box(0.04, 0.42, BW-0.04, 0.012), team, 0.05, -0.3, 0, g).name = 'teamButS';
    // side armour plates on the upper flanks
    for (const s of [-1,1]){
      ext([[0.82,4.75],[1.95,4.75],[1.16,6.25],[0.64,6.25]], 0.06, armour, zb + s*(BW/2+0.03), 0.012).name = 'butPlateSide';
      for (const [bx,by] of [[1.0,4.95],[1.6,4.95],[0.85,5.9],[1.15,5.9]])
        add(box(0.08, 0.08, 0.04, 0.012), armD, bx, by, zb + s*(BW/2+0.075)).name = 'bolt';
    }
    // top cap where it meets the parapet
    add(box(0.75, 0.14, BW+0.1, 0.04), concD, 0.95, 6.63, zb).name = 'butCap';
  }

  // ---------- upper armour panels on the sloped core face ----------
  const bays = [];
  { let z = Z0;
    for (const b of BUT){ bays.push([z, b-BW/2]); z = b+BW/2; }
    bays.push([z, Z1]); }
  const PY0 = 4.45, PY1 = 6.5, PH = PY1-PY0, PYc = (PY0+PY1)/2;
  for (const [a,b] of bays){
    const n = Math.max(1, Math.round((b-a)/2.05));
    const w = (b-a)/n;
    for (let i=0;i<n;i++){
      const zc = a + w*(i+0.5);
      const g = group(xc(PYc)+0.05, PYc, zc);
      g.rotation.z = SLOPE;
      add(box(0.1, PH, w-0.08, 0.03), armour, 0, 0, 0, g).name = 'upperPlate';
      for (const yy of [-PH/2+0.15, 0, PH/2-0.15]) for (const s of [-1,1])
        add(box(0.05, 0.09, 0.09, 0.015), armD, 0.07, yy, s*(w/2-0.17), g).name = 'bolt';
      add(box(0.04, 0.42, w-0.3, 0.012), team, 0.07, 0.38, 0, g).name = 'teamOuter';
      add(box(0.04, 0.06, w-0.3, 0.01), armD, 0.07, -0.25, 0, g).name = 'plateRib';
      add(box(0.18, 0.06, w-0.08, 0.015), armD, 0.04, PH/2+0.02, 0, g).name = 'plateLip';
    }
  }

  // ---------- HESCO barrier baskets, two tiers in the bays ----------
  // basket grid has a 5 m period aligned with the buttresses, 3 baskets per bay
  function basket(x0,x1,y0,y1,z0,z1){
    const w = z1-z0, h = y1-y0, d = x1-x0, xm = (x0+x1)/2, ym = (y0+y1)/2, zm = (z0+z1)/2;
    add(box(d-0.04, h-0.02, w-0.03, 0.05), liner, xm, ym, zm).name = 'hescoBody';
    add(box(d-0.16, 0.08, w-0.16, 0.03), earth, xm, y1-0.02, zm).name = 'hescoEarth';
    // wire mesh on the front face
    const nh = 6;
    for (let k=1;k<=nh;k++) add(box(0.03, 0.035, w-0.04, 0.008), wireM, x1-0.005, y0 + h*k/(nh+1), zm).name = 'meshH';
    const nv = Math.max(1, Math.round(w/0.26)-1);
    for (let k=1;k<=nv;k++) add(box(0.03, h-0.06, 0.035, 0.008), wireM, x1-0.005, ym, z0 + w*k/(nv+1)).name = 'meshV';
    for (let k=1;k<=3;k++) add(box(d-0.08, 0.03, 0.03, 0.006), wireM, xm, y1+0.01, z0 + w*k/4).name = 'meshTopX';
    // top rim wire along front edge
    add(box(0.05, 0.05, w-0.04, 0.01), wireM, x1-0.02, y1-0.02, zm).name = 'meshTop';
  }
  function cornerPost(x1,y0,y1,z){
    add(box(0.06, y1-y0-0.02, 0.06, 0.01), wireM, x1-0.0, (y0+y1)/2, z).name = 'hescoPin';
  }
  const T1 = [1.38, 2.92, 0.3, 2.4], T2 = [1.08, 2.4, 2.4, 4.3];
  for (const T of [T1, T2]){
    for (let p=-3;p<=2;p++){
      const bayA = -10 + 5*p + 0.45 + 2.5 - 5, bW = (5-BW)/3; // bay starts after buttress at 2.5+5(p-1)
      for (let k=0;k<3;k++){
        let z0 = 2.5 + 5*(p-1) + BW/2 + k*bW, z1 = z0 + bW;
        if (z1 <= Z0 || z0 >= Z1) continue;
        const c0 = Math.max(z0, Z0), c1 = Math.min(z1, Z1);
        basket(T[0], T[1], T[2], T[3], c0, c1);
        if (z0 >= Z0) cornerPost(T[1], T[2], T[3], z0 + 0.02);
        if (z1 <= Z1) cornerPost(T[1], T[2], T[3], z1 - 0.02);
      }
    }
  }
  // filled earth behind the top tier (closes the wedge to the sloped core)
  for (const [a,b] of bays) add(box(0.4, 0.3, b-a-0.02, 0.05), earth, 0.98, 4.25, (a+b)/2).name = 'backfill';

  // ---------- sandbag course along the top of the upper tier ----------
  for (const [a,b] of bays){
    const n = Math.max(1, Math.round((b-a)/0.62)), L = (b-a)/n;
    for (let i=0;i<n;i++){
      const zc = a + L*(i+0.5);
      add(box(0.5, 0.22, L-0.04, 0.07), i%2?bagM:bagM2, 1.12+0.25, 4.41, zc).name = 'sandbag';
      if (i < n-1) add(box(0.5, 0.2, L-0.04, 0.07), i%2?bagM2:bagM, 1.12+0.25, 4.62, zc + L/2).name = 'sandbag';
    }
  }

  // ---------- concertina razor wire (between buttresses) ----------
  const ringG = new THREE.TorusGeometry(0.33, 0.028, 3, 10);
  function coil(xm, y0, z0, z1){
    const n = Math.max(2, Math.floor((z1-z0-0.2)/0.2));
    for (let i=0;i<=n;i++){
      const z = z0 + 0.2 + (z1-z0-0.4)*i/n;
      const r = add(ringG, wireM, xm, y0+0.33, z);
      r.rotation.y = (i%2 ? 0.35 : -0.35); r.rotation.x = (i%3-1)*0.08; r.name = 'razorRing';
    }
    // steel pickets holding the coil
    for (const z of [z0+0.15, z1-0.15]){
      add(box(0.06, 0.8, 0.06, 0.01), steelD, xm, y0+0.4, z).name = 'picket';
      add(box(0.32, 0.04, 0.05, 0.01), steelD, xm, y0+0.62, z).name = 'picketArm';
    }
  }
  for (const [a,b] of bays){
    coil(2.61, 2.4, a, b);      // on the lower-tier ledge
    coil(2.03, 4.3, a, b);      // along the front of the upper tier
  }

  // ---------- crenellations along the top ----------
  for (let k=0;k<8;k++){
    const zm = -8.75 + k*2.5;
    add(box(1.15, 0.92, 1.6, 0.06), conc, 0.225, 7.86, zm).name = 'merlon';
    add(box(1.27, 0.14, 1.72, 0.04), concD, 0.225, 8.38, zm).name = 'merlonCap';
    // armour plate on the outer face with a firing slit
    add(box(0.08, 0.86, 1.5, 0.025), armour, 0.84, 7.86, zm).name = 'merlonPlate';
    add(box(0.06, 0.52, 0.14, 0.01), slitM, 0.89, 7.88, zm).name = 'firingSlit';
    add(box(0.06, 0.52, 0.14, 0.01), slitM, -0.37, 7.88, zm).name = 'firingSlitIn';
    add(box(0.05, 0.06, 0.4, 0.01), armD, 0.89, 8.18, zm).name = 'slitHood';
    for (const s of [-1,1]) add(box(0.06, 0.12, 0.16, 0.015), steelD, 0.225 - 0.3, 8.5, zm + s*0.55).name = 'liftLug';
    for (const yy of [7.52, 8.2]) for (const s of [-1,1])
      add(box(0.05, 0.09, 0.09, 0.015), armD, 0.89, yy, zm + s*0.6).name = 'bolt';
  }
  // sandbags filling the crenels (lower course)
  for (let k=0;k<=8;k++){
    const zc = -10 + k*2.5;   // crenel centres (half crenels at the ends)
    const c0 = Math.max(zc-0.45, Z0), c1 = Math.min(zc+0.45, Z1);
    const n = Math.round((c1-c0)/0.45), L = (c1-c0)/n;
    for (let i=0;i<n;i++) for (const xb of [-0.07, 0.5])
      add(box(0.52, 0.2, L-0.03, 0.07), (i+k)%2?bagM:bagM2, xb, 7.5, c0 + L*(i+0.5)).name = 'crenelBag';
  }

  // ---------- fighting walkway on the inner (-X) top ----------
  const DX0 = -2.72, DX1 = -1.2, DY = 6.6;
  for (let i=0;i<8;i++){
    const zc = -8.75 + i*2.5;
    add(box(DX1-DX0+0.02, 0.1, 2.46, 0.02), steel, (DX0+DX1)/2, DY-0.05, zc).name = 'deck';
    for (let k=-4;k<=4;k++) add(box(DX1-DX0-0.1, 0.02, 0.05, 0.005), steelD, (DX0+DX1)/2, DY+0.005, zc + k*0.27).name = 'grating';
  }
  // fascia channel (team band on it)
  add(box(0.08, 0.32, 20, 0.02), steel, DX0-0.04, DY-0.1, 0).name = 'fascia';
  for (let i=0;i<8;i++) add(box(0.03, 0.2, 2.2, 0.008), team, DX0-0.09, DY-0.1, -8.75+i*2.5).name = 'teamFascia';
  // knee braces
  for (let i=0;i<8;i++){
    const zb = -8.75 + i*2.5;
    add(box(DX1-DX0, 0.18, 0.12, 0.02), steelD, (DX0+DX1)/2, DY-0.19, zb).name = 'braceBeam';
    const ax = -1.2, ay = 5.2, bx = -2.55, by = DY-0.24;
    const L = Math.hypot(bx-ax, by-ay), m = add(box(L, 0.12, 0.1, 0.02), steelD, (ax+bx)/2, (ay+by)/2, zb);
    m.rotation.z = Math.atan2(by-ay, bx-ax) - Math.PI; m.name = 'braceStrut';
    add(box(0.06, 1.7, 0.3, 0.02), steelD, -1.23, 5.6, zb).name = 'braceWallPlate';
    for (const yy of [4.9, 6.25]) add(box(0.05, 0.08, 0.08, 0.01), armD, -1.28, yy, zb).name = 'bolt';
  }
  // railing on the inner edge (gap at the ladder, z = 2.5)
  const LZ = 2.5;
  const RX = DX0 + 0.06;
  for (let i=0;i<16;i++){
    const z = -9.375 + i*1.25;
    add(box(0.06, 1.08, 0.06, 0.01), steelD, RX, DY+0.54, z).name = 'railPost';
  }
  for (const [a,b] of [[Z0,LZ-0.6],[LZ+0.6,Z1]]){
    add(box(0.07, 0.07, b-a, 0.01), team, RX, DY+1.08, (a+b)/2).name = 'topRail';
    add(box(0.05, 0.05, b-a, 0.01), steelD, RX, DY+0.58, (a+b)/2).name = 'midRail';
    add(box(0.03, 0.14, b-a, 0.005), steelD, RX, DY+0.07, (a+b)/2).name = 'toeBoard';
  }

  // ---------- access ladder on the inner face ----------
  const LX = -2.86, WX = -1.2;   // WX = inner face of the cast core
  for (const s of [-1,1]){
    add(box(0.07, 7.4, 0.07, 0.01), steelD, LX, 0.3+3.7, LZ + s*0.3).name = 'ladderRail';
    add(box(0.14, 0.05, 0.14, 0.01), steelD, LX, 0.325, LZ + s*0.3).name = 'ladderFoot';
    for (const yy of [2.0, 4.0, DY-0.12])
      add(box(LX*-1+WX+0.02, 0.06, 0.06, 0.01), steelD, (LX+WX)/2, yy, LZ + s*0.3).name = 'ladderStandoff';
  }
  for (let k=0;k<22;k++){
    const r = add(cyl(0.025, 0.025, 0.6, 6), steelD, LX, 0.6 + k*0.3, LZ);
    r.rotation.x = Math.PI/2; r.name = 'rung';
  }
  add(box(0.07, 0.07, 0.67, 0.01), steelD, LX, 7.7, LZ).name = 'ladderTop';

  // ---------- inner face: counterfort pilasters (half pilasters at the ends so tiles join) ----------
  const pilProf = [[-1.2,0.3],[-1.95,0.3],[-1.95,0.9],[-1.42,6.38],[-1.2,6.38]];
  const PIL = [[-9.85,0.3],[-5,0.6],[0,0.6],[5,0.6],[9.85,0.3]];
  for (const [pz,pw] of PIL){
    ext(pilProf, pw, concD, pz, 0.05).name = 'pilaster';
    add(box(0.62, 0.16, pw, 0.03), concD, -1.62, 0.6, pz).name = 'pilasterFoot';
    // armour strap up the counterfort face
    const g = group(-1.95 + 0.53*0.55, 0.9 + 5.48*0.55, pz); g.rotation.z = -Math.atan2(0.53, 5.48);
    g.position.x -= 0.045;
    add(box(0.06, 4.6, pw-0.14, 0.015), armour, 0, 0, 0, g).name = 'pilasterStrap';
    for (let k=-3;k<=3;k++) add(box(0.04, 0.08, 0.08, 0.01), armD, -0.04, k*0.65, 0, g).name = 'bolt';
  }
  // panels between pilasters
  const PAN = [[-9.7,-5.3],[-4.7,-0.3],[0.3,4.7],[5.3,9.7]];
  for (const [a,b] of PAN){
    const zc = (a+b)/2, w = b-a;
    add(box(0.04, 0.45, w, 0.01), team, WX-0.02, 3.2, zc).name = 'teamInner';
    add(box(0.03, 0.05, w, 0.005), concD, WX-0.01, 1.9, zc).name = 'liftJoint';
    add(box(0.03, 0.05, w, 0.005), concD, WX-0.01, 4.5, zc).name = 'liftJoint';
    for (const yy of [1.3, 2.45, 3.95, 5.25]) for (let k=0;k<5;k++){
      const t = add(cyl(0.05, 0.05, 0.04, 6), dark, WX-0.01, yy, a + w*(k+0.5)/5); t.rotation.z = Math.PI/2; t.name = 'formTie';
    }
    // through-bolt anchor plates tying the armour skin to the core
    for (const yy of [2.75, 3.65]) for (let k=0;k<3;k++){
      const zz = a + w*(k+0.5)/3;
      add(box(0.04, 0.26, 0.26, 0.01), steelD, WX-0.02, yy, zz).name = 'anchorPlate';
      const nut = add(cyl(0.06, 0.06, 0.06, 6), armD, WX-0.06, yy, zz); nut.rotation.z = Math.PI/2; nut.name = 'anchorNut';
    }
    add(box(0.05, 0.12, 0.2, 0.01), slitM, WX-0.01, 0.75, zc - w/4).name = 'weepHole';
    add(box(0.05, 0.12, 0.2, 0.01), slitM, WX-0.01, 0.75, zc + w/4).name = 'weepHole';
    // wall-pack light under the walkway
    add(box(0.2, 0.22, 0.34, 0.02), dark, WX-0.1, 5.8, zc).name = 'wallPack';
    add(box(0.02, 0.12, 0.26, 0.005), lamp, WX-0.21, 5.78, zc).name = 'wallPackLens';
    // stencil plate (segment number)
    add(box(0.03, 0.34, 0.6, 0.01), M(0xe9e6dc), WX-0.015, 1.3, zc + (zc>0?-1.6:1.6)).name = 'stencil';
    for (let k=0;k<3;k++) add(box(0.02, 0.22, 0.08, 0.002), dark, WX-0.035, 1.3, zc + (zc>0?-1.6:1.6) - 0.16 + k*0.16).name = 'stencilDigit';
  }
  // electrical cabinets at the foot of the wall
  for (const z of [-7.5, 7.5]){
    add(box(0.4, 1.1, 0.8, 0.03), paint(0x6b6e57), WX-0.2, 1.05, z).name = 'cabinet';
    add(box(0.02, 0.9, 0.02, 0.005), dark, WX-0.41, 1.05, z).name = 'cabinetSeam';
    add(box(0.03, 0.08, 0.1, 0.005), steelD, WX-0.42, 1.05, z+0.25).name = 'cabinetHandle';
    add(box(0.46, 0.06, 0.86, 0.01), steelD, WX-0.2, 1.63, z).name = 'cabinetHood';
    const c = add(cyl(0.04, 0.04, 4.1, 6), steelD, WX-0.06, 3.65, z+0.3); c.name = 'cableRiser';
  }
  // downpipes from walkway scuppers
  for (const z of [-7.5, -2.5, 7.5]){
    const zz = z + 0.6;
    const p = add(cyl(0.08, 0.08, 5.95, 8), steelD, WX-0.12, 0.62+2.975, zz); p.name = 'downpipe';
    add(box(0.3, 0.14, 0.24, 0.02), steelD, WX-0.1, 6.5, zz).name = 'scupper';
    add(box(0.28, 0.12, 0.2, 0.02), steelD, WX-0.16, 0.66, zz).name = 'pipeShoe';
    for (const yy of [1.8, 3.6, 5.2]) add(box(0.14, 0.06, 0.22, 0.01), steelD, WX-0.06, yy, zz).name = 'pipeClip';
  }

  // ---------- armour plates on the outer face of the parapet ----------
  for (let k=0;k<8;k++){
    const zm = -8.75 + k*2.5;
    add(box(0.08, 0.66, 2.38, 0.025), armour, 0.84, 7.0, zm).name = 'parapetPlate';
    for (const s of [-1,1]) for (const yy of [6.78, 7.22])
      add(box(0.05, 0.08, 0.08, 0.012), armD, 0.89, yy, zm + s*1.05).name = 'bolt';
    // horizontal firing slit under each merlon
    add(box(0.06, 0.12, 0.7, 0.01), slitM, 0.89, 7.05, zm).name = 'lowSlit';
  }

  // ---------- floodlights on brackets, with conduit ----------
  const cond = add(cyl(0.05, 0.05, 20, 8), steelD, -0.4, 7.15, 0); cond.rotation.x = Math.PI/2; cond.name = 'conduit';
  for (const zm of [-8.75, -3.75, 3.75, 8.75]){
    add(box(0.18, 0.25, 0.22, 0.02), steelD, -0.44, 7.15, zm).name = 'junctionBox';
    add(box(0.08, 1.2, 0.08, 0.01), steelD, -0.39, 7.85, zm + 0.2).name = 'lightConduit';
    add(box(0.32, 0.06, 0.32, 0.01), steelD, 0.0, 8.48, zm).name = 'lightBase';
    add(box(0.14, 0.75, 0.14, 0.02), steelD, 0.0, 8.86, zm).name = 'lightPost';
    add(box(0.56, 0.1, 0.12, 0.02), steelD, 0.22, 9.2, zm).name = 'lightArm';
    const g = group(0.52, 9.05, zm); g.rotation.z = -0.4;
    add(box(0.38, 0.46, 0.7, 0.04), dark, 0, 0, 0, g).name = 'floodHousing';
    add(box(0.03, 0.38, 0.6, 0.01), lamp, 0.2, 0, 0, g).name = 'floodLens';
    add(box(0.24, 0.04, 0.76, 0.01), dark, 0.12, 0.25, 0, g).name = 'floodVisor';
    for (let k=-2;k<=2;k++) add(box(0.2, 0.06, 0.03, 0.005), dark, -0.1, 0.25, k*0.13, g).name = 'floodFin';
    for (const s of [-1,1]) add(box(0.07, 0.5, 0.04, 0.01), steelD, -0.02, 0.0, s*0.37, g).name = 'floodYoke';
  }
}});
