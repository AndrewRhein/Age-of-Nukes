registerVehicle({ id:'samSite', name:'SAM battery', nation:'United States', role:'Long-range surface-to-air missile defence', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, D2R = PI/180;

  // ---------- materials ----------
  const slabC  = paint(0x77756e);
  const conc   = paint(0xa29e94);
  const conc2  = paint(0x958f84);
  const deckC  = paint(0x8b8982);
  const seamC  = M(0x5a5852);
  const green  = paint(0x56603e);
  const green2 = paint(0x626d48);
  const greenD = paint(0x434b31);
  const capC   = paint(0x3c4230);
  const radarC = M(0x30362e, {roughness:0.6});
  const tileC  = M(0x3d4539, {roughness:0.5});
  const steel = mats.steel, dark = mats.dark, team = mats.team, lamp = mats.lamp, glass = mats.glass;
  const yellow = M(0xc9a23a);
  const white  = M(0xd9d6cc);

  // ---------- helpers ----------
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  function rod(a, b, r, mat, seg=8, parent){
    const d = V(b[0]-a[0], b[1]-a[1], b[2]-a[2]), len = d.length();
    const m = add(cyl(r, r, len, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize());
    return m;
  }
  const bx = (w,h,d,mat,x,y,z,p,bev) => add(box(w,h,d,bev===undefined?0.04:bev), mat, x,y,z,p);

  // ---------- dimensions ----------
  const Y0 = 0.25;              // slab top
  const B = 13.2, T = 11.6;     // platform half-size at base / top
  const Y1 = 2.6;               // step ledge between the two revetment tiers
  const YT = 4.6, DECK = 4.8;   // platform top, deck surface
  // two stepped, sloped tiers: [half-size bottom, half-size top, y bottom, y top, panel rows, band height on the slope]
  const TIERS = [
    {Bb:13.2, Bt:12.6, ya:Y0, yb:Y1, rows:[[0.12,0.95],[1.45,2.3]], band:1.2, low:true},
    {Bb:12.1, Bt:T,    ya:Y1, yb:YT, rows:[[0.1,0.72],[1.24,1.98]], band:0.98, low:false},
  ];
  TIERS.forEach(t => { t.RUN = t.Bb - t.Bt; t.L = Math.hypot(t.RUN, t.yb - t.ya); t.TILT = Math.atan2(t.RUN, t.yb - t.ya); t.hw = s => t.Bb - t.RUN*(s/t.L); });

  // ========== MASS: slab, revetted platform, deck ==========
  bx(28, Y0, 28, slabC, 0, Y0/2, 0, undefined, 0.05).name = 'slab';
  // kerb around slab edge
  bx(28, 0.12, 0.3, conc2, 0, Y0+0.06, 13.85); bx(28, 0.12, 0.3, conc2, 0, Y0+0.06, -13.85);
  bx(0.3, 0.12, 27.4, conc2, 13.85, Y0+0.06, 0); bx(0.3, 0.12, 27.4, conc2, -13.85, Y0+0.06, 0);
  const sq = h => [[-h,-h],[h,-h],[h,h],[-h,h]];
  TIERS.forEach((t,i) => { frustum(sq(t.Bb), sq(t.Bt), t.ya, t.yb, i ? conc : conc2).name = 'platform' + i; });
  bx(23.5, DECK-YT, 23.5, deckC, 0, (YT+DECK)/2, 0, undefined, 0.06).name = 'deck';

  // sloped-face frames: local X along the face, Y up the slope, Z out of the face
  TIERS.forEach(t => {
    t.faces = {};
    [['pz',0, 0,1],['px',PI/2, 1,0],['nz',PI, 0,-1],['nx',-PI/2, -1,0]].forEach(([k,ry,nx,nz]) => {
      const g0 = group(t.Bb*nx, t.ya, t.Bb*nz); g0.rotation.y = ry;
      const g1 = group(0,0,0,g0); g1.rotation.x = -t.TILT;
      t.faces[k] = g1;
    });
  });

  // stair footprint on +Z face (u = world x)
  const STX0 = -9.8, STX1 = 0.6;
  const blocked = (k,u0,u1) => k === 'pz' && u1 > STX0-0.2 && u0 < STX1+0.2;

  // revetment panels, team band, lifting anchors, drains
  TIERS.forEach(t => Object.entries(t.faces).forEach(([k,g]) => {
    t.rows.forEach(([s0,s1], ri) => {
      const h = t.hw(s1) - 0.15, n = Math.floor(2*h/2.15), w = 2*h/n;
      for(let i=0;i<n;i++){
        const u = -h + w*(i+0.5);
        if(blocked(k, u-w/2, u+w/2)) continue;
        bx(w-0.14, s1-s0, 0.1, ri ? conc : conc2, u, (s0+s1)/2, 0.04, g, 0.03);
        bx(0.14, 0.1, 0.08, steel, u-w*0.25, s1-0.18, 0.12, g, 0);
        bx(0.14, 0.1, 0.08, steel, u+w*0.25, s1-0.18, 0.12, g, 0);
        if(!ri) bx(0.16, 0.12, 0.06, dark, u, s0+0.22, 0.11, g, 0);
      }
    });
    // team band, segmented, between the panel rows
    const hb = t.hw(t.band+0.2) - 0.4, nb = 9, wb = 2*hb/nb;
    for(let i=0;i<nb;i++){
      const u = -hb + wb*(i+0.5);
      if(blocked(k, u-wb/2, u+wb/2)) continue;
      bx(wb-0.35, 0.38, 0.08, team, u, t.band, 0.06, g, 0.02);
    }
    // drain scuppers below the lip
    for(const u of (t.low ? [-5.5,0,5.5] : [-8,-2.5,3,8.5])){
      if(blocked(k,u-0.3,u+0.3)) continue;
      bx(0.36, 0.26, 0.5, seamC, u, t.L-0.2, 0.2, g, 0.03);
    }
  }));
  // coping strip along the step ledge
  {
    const cw = TIERS[0].Bt - TIERS[1].Bb, cm = (TIERS[0].Bt + TIERS[1].Bb)/2, Lc = 2*TIERS[0].Bt;
    for(const s of [-1,1]){
      bx(cw-0.04, 0.08, Lc, conc2, s*cm, Y1+0.04, 0, undefined, 0.02);
      if(s < 0) bx(Lc, 0.08, cw-0.04, conc2, 0, Y1+0.04, -cm, undefined, 0.02);
    }
    // +Z ledge strip, split around the stair
    const a0 = -TIERS[0].Bt, a1 = STX0-0.05, b0 = STX1+0.9, b1 = TIERS[0].Bt;
    bx(a1-a0, 0.08, cw-0.04, conc2, (a0+a1)/2, Y1+0.04, cm, undefined, 0.02);
    bx(b1-b0, 0.08, cw-0.04, conc2, (b0+b1)/2, Y1+0.04, cm, undefined, 0.02);
    // ledge drain grates
    for(const u of [-9,-3,3,9]) for(const [x,z] of [[u,-cm],[cm,u],[-cm,u]].concat(u > STX1+1.2 || u < STX0-0.6 ? [[u,cm]] : [])){
      bx(Math.abs(z)===cm ? 0.5 : 0.3, 0.03, Math.abs(z)===cm ? 0.3 : 0.5, dark, x, Y1+0.095, z, undefined, 0);
    }
  }

  // ========== DECK DETAIL: seams, parapet with sandbags ==========
  for(const p of [-7.8,-3.9,0,3.9,7.8]){
    bx(0.08, 0.02, 23.3, seamC, p, DECK+0.005, 0, undefined, 0);
    bx(23.3, 0.02, 0.08, seamC, 0, DECK+0.005, p, undefined, 0);
  }
  const PE = 11.75, PT = 0.35, PH = 0.9, NSEG = 12, SEGL = 2*PE/NSEG;
  const sides = [ // [axis along, fixed coord sign]
    {along:'z', fix: PE-PT/2}, {along:'z', fix:-(PE-PT/2)}, {along:'x', fix: PE-PT/2}, {along:'x', fix:-(PE-PT/2)} ];
  sides.forEach(sd => {
    for(let k=0;k<NSEG;k++){
      const c = -PE + SEGL*(k+0.5);
      if(sd.along==='x' && sd.fix>0 && k===1) continue;                 // stair landing gap
      const P = (a, f) => sd.along==='x' ? [a, f] : [f, a];
      const [x,z] = P(c, sd.fix);
      const W = sd.along==='x' ? [SEGL-0.06, PT] : [PT, SEGL-0.06];
      bx(W[0], PH, W[1], conc, x, DECK+PH/2, z, undefined, 0.04);
      const Wc = sd.along==='x' ? [SEGL-0.06, PT+0.1] : [PT+0.1, SEGL-0.06];
      bx(Wc[0], 0.08, Wc[1], conc2, x, DECK+PH+0.04, z, undefined, 0.02);
      for(let b=0;b<3;b++){
        const a = c - SEGL/2 + SEGL*(b+0.5)/3;
        const [bxp,bzp] = P(a, sd.fix);
        const bw = sd.along==='x' ? [0.6, 0.38] : [0.38, 0.6];
        const bag = bx(bw[0], 0.26, bw[1], mats.canvas, bxp, DECK+PH+0.08+0.12, bzp, undefined, 0.09);
        bag.rotation.y = ((k*3+b)%3-1)*0.06;
      }
    }
  });

  // ========== STAIR (on +Z face, rising toward -X) ==========
  // two flights with a half landing at the step ledge
  const SW = 2.3, SZC = 11.55 + SW/2, SRUN = 0.27, SN1 = 13, SN2 = 12, SXA = 0.45;
  const SR1 = (Y1-Y0)/SN1, SR2 = (DECK-Y1)/SN2;
  const SXL0 = SXA - SN1*SRUN, SXL1 = SXL0 - 1.5, SXT = SXL1 - SN2*SRUN;   // flight 1 end, landing end, flight 2 end
  {
    const pts = [[SXA, Y0]];
    for(let i=0;i<SN1;i++){ const x = SXA - SRUN*i, y = Y0 + SR1*(i+1); pts.push([x, y], [x-SRUN, y]); }
    pts.pop(); pts.push([SXL1, Y1]);
    for(let i=0;i<SN2;i++){ const x = SXL1 - SRUN*i, y = Y1 + SR2*(i+1); pts.push([x, y], [x-SRUN, y]); }
    pts.pop(); pts.push([-9.8, DECK], [-9.8, Y0]);
    extrude(pts, SW, conc, SZC, undefined, 0.03).name = 'stair';
    for(let i=0;i<SN1;i++) bx(SRUN*0.9, 0.04, SW-0.3, yellow, SXA - SRUN*(i+0.5)+0.02, Y0 + SR1*(i+1)+0.01, SZC, undefined, 0);
    for(let i=0;i<SN2;i++) bx(SRUN*0.9, 0.04, SW-0.3, yellow, SXL1 - SRUN*(i+0.5)+0.02, Y1 + SR2*(i+1)+0.01, SZC, undefined, 0);
    const grate = M(0x6b6a64);
    bx(1.4, 0.04, SW-0.3, grate, (SXL0+SXL1)/2, Y1+0.01, SZC, undefined, 0);       // half-landing grating
    bx(1.9, 0.04, SW-0.3, grate, -8.8, DECK+0.01, SZC, undefined, 0);               // top landing grating
    const zr = SZC + SW/2 - 0.12;
    const yAt = x => x >= SXA ? Y0 : x > SXL0 ? Y0 + (SXA-x)/SRUN*SR1 : x >= SXL1 ? Y1 : x > SXT ? Y1 + (SXL1-x)/SRUN*SR2 : DECK;
    const rx = [];
    for(let i=0;i<=4;i++) rx.push(SXA - 0.25 + i*(SXL0 - (SXA-0.25))/4);
    rx.push(SXL1);
    for(let i=1;i<=4;i++) rx.push(SXL1 + i*(SXT - SXL1)/4);
    rx.push(-8.8, -9.7);
    rx.forEach(x => rod([x, yAt(x), zr], [x, yAt(x)+1.1, zr], 0.05, steel, 6));
    for(let i=0;i<rx.length-1;i++){
      const a = rx[i], b = rx[i+1];
      for(const hh of [1.05, 0.55]) rod([a, yAt(a)+hh, zr], [b, yAt(b)+hh, zr], 0.04, steel, 6);
    }
    // end rail across the landing back to the parapet
    rod([-9.7, DECK+1.05, zr], [-9.7, DECK+1.05, 11.75], 0.04, steel, 6);
    rod([-9.7, DECK+0.55, zr], [-9.7, DECK+0.55, 11.75], 0.04, steel, 6);
    // stair stringer plates along the outer side, one per flight
    for(const [xa, xb, ya, yb] of [[SXA, SXL0, Y0, Y1], [SXL1, SXT, Y1, DECK]]){
      bx(Math.hypot(xa-xb, yb-ya)+0.3, 0.25, 0.12, steel, (xa+xb)/2, (ya+yb)/2, SZC+SW/2+0.02, undefined, 0.02).rotation.z = -Math.atan2(yb-ya, xa-xb);
      for(let i=0;i<6;i++){ const t = (i+0.5)/6; bx(0.1, 0.1, 0.06, dark, xa + (xb-xa)*t, ya + (yb-ya)*t, SZC+SW/2+0.1, undefined, 0); }
    }
    bx(1.5, 0.25, 0.12, steel, (SXL0+SXL1)/2, Y1-0.1, SZC+SW/2+0.02, undefined, 0.02);
  }

  // ========== LAUNCHER ==========
  const LX = -1.0, LZ = -5.6, LPH = 3.2, LS = 1.15;     // launcher position, pedestal height, launcher scale
  const LRB = 6.0, LRT = 5.6;                            // pedestal vertex radius bottom / top (octagon)
  {
    const ped = add(cyl(LRT, LRB, LPH, 8), conc, LX, DECK+LPH/2, LZ); ped.rotation.y = PI/8; ped.name = 'launcherPedestal';
    const cap = add(cyl(LRT+0.12, LRT+0.12, 0.22, 8), conc2, LX, DECK+LPH-0.11, LZ); cap.rotation.y = PI/8;
    const toe = add(cyl(LRB+0.15, LRB+0.15, 0.3, 8), conc2, LX, DECK+0.15, LZ); toe.rotation.y = PI/8;
    const C8 = Math.cos(PI/8), S8 = Math.sin(PI/8);
    const ap0 = LRB*C8, ap1 = LRT*C8, PTILT = Math.atan2(ap0-ap1, LPH), PL = Math.hypot(ap0-ap1, LPH);
    const wAt = s => 2*(LRB - (LRB-LRT)*s/PL)*S8;
    for(let k=0;k<8;k++){
      const ph = k*PI/4;
      const g0 = group(LX + Math.sin(ph)*ap0, DECK, LZ + Math.cos(ph)*ap0); g0.rotation.y = ph;
      const g = group(0,0,0,g0); g.rotation.x = -PTILT;
      const isLadder = k === 2, isDoor = k === 6;
      // armour panels with bolts
      for(const [s0,s1] of [[0.4,1.35],[2.05,3.0]]){
        const w = wAt(s1) - 0.5;
        if(isDoor && s0 < 1) {
          // armoured access door, offset to one side
          bx(1.4, 2.4, 0.14, steel, -0.95, 1.25, 0.06, g, 0.03);
          bx(1.1, 2.15, 0.1, greenD, -0.95, 1.2, 0.14, g, 0.02);
          for(const y of [0.5, 1.2, 1.9]) bx(0.12, 0.2, 0.1, dark, -1.55, y, 0.18, g, 0);
          bx(0.36, 0.06, 0.08, steel, -0.55, 1.2, 0.22, g, 0);
          bx(1.7, 0.18, 0.4, conc2, -0.95, 2.55, 0.12, g, 0.03);   // door hood
          // cable entry gland box
          bx(1.0, 0.9, 0.3, steel, 1.0, 0.75, 0.12, g, 0.03);
          for(let i=0;i<3;i++) add(cyl(0.09,0.09,0.2,8), dark, 0.7+i*0.3, 0.32, 0.18, g);
          continue;
        }
        // on the door face the upper panel only covers the half beside the door
        const x0 = isDoor ? 0.0 : -w/2, x1 = w/2, pw = x1 - x0, pc = (x0 + x1)/2;
        bx(pw, s1-s0, 0.1, k%2 ? conc2 : conc, pc, (s0+s1)/2, 0.04, g, 0.03);
        for(const du of [-1,0,1]) for(const dv of [-1,1]) bx(0.12, 0.12, 0.08, dark, pc + du*(pw/2-0.2), (s0+s1)/2 + dv*((s1-s0)/2-0.15), 0.12, g, 0);
      }
      // team band
      {
        const hwb = wAt(1.7)/2 - 0.35, b0 = isDoor ? 0.0 : -hwb, bw = hwb - b0, bc = (b0 + hwb)/2;
        bx(bw, 0.4, 0.08, team, bc, 1.7, 0.06, g, 0.02);
        for(const du of [-1,1]) bx(0.1, 0.1, 0.06, dark, bc + du*(bw/2-0.12), 1.7, 0.12, g, 0);
      }
      // lifting anchors under the cap
      for(const du of [-0.6, 0.6]) bx(0.16, 0.12, 0.1, steel, du, PL-0.18, 0.08, g, 0);
      if(isLadder){
        // caged-free rung ladder up the pedestal face, standing off on brackets
        const top = PL + 1.0;
        for(const du of [-0.35, 0.35]){
          rod([du, 0.0, 0.3], [du, top, 0.3], 0.045, steel, 6, g);
          for(const s of [0.4, 1.6, 2.8]) bx(0.08, 0.08, 0.26, steel, du, s, 0.16, g, 0);
        }
        for(let s=0.3; s<PL-0.05; s+=0.3) rod([-0.35, s, 0.3], [0.35, s, 0.3], 0.035, steel, 6, g);
        rod([-0.35, top, 0.3], [-0.35, top, -0.25], 0.045, steel, 6, g);
        rod([0.35, top, 0.3], [0.35, top, -0.25], 0.045, steel, 6, g);
      }
    }
  }
  const lg = group(LX, DECK+LPH, LZ); lg.scale.setScalar(LS);
  add(cyl(4.0, 4.2, 0.45, 28), steel, 0, 0.22, 0, lg).name = 'baseRing';
  add(cyl(3.6, 3.65, 0.8, 24), green, 0, 0.85, 0, lg).name = 'turntable';
  add(cyl(3.7, 3.7, 0.14, 24), dark, 0, 0.52, 0, lg);                         // slew ring
  for(let i=0;i<36;i++){ const a = i/36*2*PI; add(cyl(0.07,0.07,0.1,6), dark, Math.cos(a)*3.88, 0.48, Math.sin(a)*3.88, lg); }
  for(let i=0;i<10;i++){
    const a = (i+0.5)/10*2*PI;
    const pnl = bx(1.0, 0.45, 0.06, greenD, Math.cos(a)*3.64, 0.88, Math.sin(a)*3.64, lg, 0.015); pnl.rotation.y = PI/2 - a;
  }
  bx(6.2, 1.5, 5.6, green, -0.3, 2.0, 0, lg, 0.14).name = 'carriage';
  // carriage edge trims and top hatch
  bx(6.3, 0.1, 0.12, greenD, -0.3, 2.72, 2.8, lg, 0); bx(6.3, 0.1, 0.12, greenD, -0.3, 2.72, -2.8, lg, 0);
  bx(1.3, 0.08, 1.0, greenD, 1.6, 2.78, 0, lg, 0.02);
  // yoke cheeks
  for(const s of [-1,1]){
    extrude([[-3.4,2.6],[2.0,2.6],[0.4,5.1],[-1.6,5.1],[-3.4,3.8]], 0.6, green2, s*2.55, lg, 0.06);
    for(const [hx,hy] of [[-1.0,3.3],[0.5,3.6]]) add(cyl(0.34,0.34,0.08,12), greenD, hx, hy, s*2.86, lg).rotation.x = PI/2;
    for(let i=0;i<7;i++) add(cyl(0.06,0.06,0.08,6), dark, -3.1+i*0.78, 2.78, s*2.87, lg).rotation.x = PI/2;
    // side equipment boxes
    bx(2.0, 1.2, 0.55, greenD, -0.5, 1.85, s*3.07, lg, 0.06);
    bx(1.6, 0.9, 0.05, green2, -0.5, 1.85, s*3.36, lg, 0.02);
    for(const hx of [-1.2, 0.2]) bx(0.08, 0.16, 0.08, dark, hx, 2.1, s*3.38, lg, 0);
  }
  const PVX = -2.2, PVY = 4.4;   // trunnion (relative to lg)
  add(cyl(0.5, 0.5, 5.8, 16), steel, PVX, PVY, 0, lg).rotation.x = PI/2;
  for(const s of [-1,1]){
    add(cyl(0.75, 0.75, 0.25, 16), dark, PVX, PVY, s*2.95, lg).rotation.x = PI/2;
    for(let i=0;i<6;i++){ const a = i/6*2*PI; add(cyl(0.07,0.07,0.1,6), steel, PVX+Math.cos(a)*0.55, PVY+Math.sin(a)*0.55, s*3.1, lg).rotation.x = PI/2; }
  }
  // rear electronics box hung on the carriage
  bx(0.6, 1.0, 3.2, greenD, -3.7, 2.05, 0, lg, 0.06);
  for(let i=0;i<4;i++) bx(0.05, 0.08, 2.6, dark, -4.02, 1.75+i*0.18, 0, lg, 0);
  // carriage handrail
  for(const z of [-2.3, -0.8, 0.8, 2.3]) rod([2.55, 2.75, z], [2.55, 3.55, z], 0.045, steel, 6, lg);
  rod([2.55, 3.5, -2.3], [2.55, 3.5, 2.3], 0.045, steel, 6, lg);
  // step ladder up the carriage front
  for(const z of [-0.45, 0.45]) rod([3.2, 1.25, z], [2.85, 2.75, z], 0.05, steel, 6, lg);
  for(let i=1;i<=3;i++){ const t = i/4; rod([3.2-0.35*t, 1.25+1.5*t, -0.45], [3.2-0.35*t, 1.25+1.5*t, 0.45], 0.04, steel, 6, lg); }

  // missile pack (pivoted at trunnion)
  const pk = group(PVX, PVY, 0, lg); pk.rotation.z = 38*D2R;
  const CL = 11.0, CW = 2.0, PX0 = -1.3, PY0 = 0.4, PX1 = PX0 + CL, PY1 = PY0 + 2*CW, HZ = CW;
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){
    const cy = PY0 + CW*r + CW/2, cz = (c - 0.5)*CW;
    bx(CL, CW-0.06, CW-0.06, green2, PX0 + CL/2, cy, cz, pk, 0.1).name = 'canister';
    // front frangible cover with frame and ribs
    bx(0.1, CW-0.4, CW-0.4, capC, PX1+0.04, cy, cz, pk, 0.02);
    bx(0.18, 0.14, CW-0.2, steel, PX1+0.05, cy+CW/2-0.17, cz, pk, 0.02);
    bx(0.18, 0.14, CW-0.2, steel, PX1+0.05, cy-CW/2+0.17, cz, pk, 0.02);
    bx(0.18, CW-0.48, 0.14, steel, PX1+0.05, cy, cz+CW/2-0.17, pk, 0.02);
    bx(0.18, CW-0.48, 0.14, steel, PX1+0.05, cy, cz-CW/2+0.17, pk, 0.02);
    for(const dy of [-0.4, 0, 0.4]) bx(0.08, 0.07, CW-0.6, greenD, PX1+0.11, cy+dy, cz, pk, 0);
    add(cyl(0.16,0.16,0.1,10), white, PX1+0.12, cy, cz, pk).rotation.z = PI/2;
    // rear cap, lugs and umbilical connector
    bx(0.12, CW-0.35, CW-0.35, dark, PX0-0.05, cy, cz, pk, 0.02);
    for(const [dy,dz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) bx(0.2, 0.22, 0.22, steel, PX0-0.08, cy+dy*(CW/2-0.22), cz+dz*(CW/2-0.22), pk, 0.02);
    add(cyl(0.18,0.18,0.25,10), steel, PX0-0.18, cy, cz, pk).rotation.z = PI/2;
  }
  // pack frame rings and corner angles
  const RX = [-0.85, 2.3, 5.5, 8.7];
  RX.forEach(x => {
    bx(0.36, 0.16, 2*HZ+0.3, greenD, x, PY1+0.07, 0, pk, 0.03);
    bx(0.36, 0.16, 2*HZ+0.3, greenD, x, PY0-0.07, 0, pk, 0.03);
    bx(0.36, PY1-PY0+0.3, 0.16, greenD, x, (PY0+PY1)/2, HZ+0.07, pk, 0.03);
    bx(0.36, PY1-PY0+0.3, 0.16, greenD, x, (PY0+PY1)/2, -HZ-0.07, pk, 0.03);
    for(const s of [-1,1]) for(const y of [PY0+0.35, PY1-0.35]) bx(0.12, 0.12, 0.08, dark, x, y, s*(HZ+0.17), pk, 0);
  });
  for(const y of [PY0, PY1]) for(const s of [-1,1]){
    bx(CL-0.2, 0.24, 0.24, greenD, PX0+CL/2, y, s*HZ, pk, 0.03);
    for(let i=0;i<12;i++){
      const x = PX0+0.5+i*0.9; if(RX.some(r => Math.abs(r-x) < 0.35)) continue;
      bx(0.1, 0.1, 0.06, dark, x, y + (y===PY0 ? 0.08 : -0.08), s*(HZ+0.13), pk, 0);
    }
  }
  // team bands down both sides of the pack, plus stencil plates
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const a = RX[i]+0.3, b = RX[i+1]-0.3;
      bx(b-a, 0.85, 0.06, team, (a+b)/2, (PY0+PY1)/2, s*(HZ+0.02), pk, 0.02);
    }
    bx(0.9, 0.3, 0.05, white, 9.4, PY1-0.55, s*(HZ+0.02), pk, 0);
    bx(0.9, 0.3, 0.05, white, 9.4, PY0+0.55, s*(HZ+0.02), pk, 0);
    bx(1.4, 0.22, 0.05, white, 0.7, PY1-0.5, s*(HZ+0.02), pk, 0);
  }
  // top conduit with clips, lifting eyes
  rod([-0.85, PY1+0.24, 0.9], [8.7, PY1+0.24, 0.9], 0.09, dark, 8, pk);
  for(const x of [1.0, 4.0, 7.1]) bx(0.2, 0.16, 0.3, steel, x, PY1+0.2, 0.9, pk, 0.02);
  for(const x of [0.6, 7.2]) for(const s of [-1,1]){
    const eye = add(new THREE.TorusGeometry(0.16, 0.05, 6, 12), steel, x, PY1+0.24, s*1.4, pk);
  }
  // elevation rams
  for(const s of [-1.2, 1.2]){
    bx(0.6, 0.35, 0.5, greenD, 4.5, PY0-0.17, s, pk, 0.03);
    bx(0.6, 0.3, 0.6, greenD, 2.2, 2.85, s, lg, 0.03);
    const a = [2.2, 2.95, s], b = [1.19, 7.37, s];
    const m = [a[0]+(b[0]-a[0])*0.58, a[1]+(b[1]-a[1])*0.58, s];
    rod(a, m, 0.24, greenD, 10, lg);
    rod([a[0]+(b[0]-a[0])*0.5, a[1]+(b[1]-a[1])*0.5, s], b, 0.12, steel, 8, lg);
    rod([a[0]+0.15, a[1]+0.1, s+0.22], [m[0]+0.15, m[1], s+0.22], 0.035, dark, 5, lg);
  }
  // umbilical cables from the pack rear to the carriage
  for(const z of [-0.6, 0.6]) rod([-3.95, 4.4, z], [-3.4, 2.65, z], 0.1, dark, 6, lg);

  // yellow safety ring on the deck around the launcher
  for(let i=0;i<40;i++){
    const a = i/40*2*PI, x = LX+Math.cos(a)*6.5, z = LZ+Math.sin(a)*6.5;
    if(z > -0.15 || z < -11.2 || x < -6.9 || x > 4.9) continue;
    const d = bx(0.55, 0.03, 0.16, yellow, x, DECK+0.015, z, undefined, 0);
    d.rotation.y = -a - PI/2;
  }

  // ========== RADAR ==========
  // tall stepped armoured plinth: [x0,x1,z0,x1] at the bottom and top of each step
  const RPH1 = 2.4, RPH = 4.4, RY = DECK + RPH;
  const RP = [
    {b:[1.9,11.2,1.9,10.6],  t:[2.15,11.05,2.05,10.45], y0:DECK,      y1:DECK+RPH1, mat:conc2},
    {b:[2.35,10.95,2.15,10.35], t:[2.45,10.9,2.2,10.3], y0:DECK+RPH1, y1:RY,        mat:conc},
  ];
  const rect = r => [[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]];
  RP.forEach((p,i) => { frustum(rect(p.b), rect(p.t), p.y0, p.y1, p.mat).name = 'radarPlinth' + i; });
  // ledge coping between the steps
  {
    const [a,b,c,d] = RP[0].t, y = DECK+RPH1+0.04;
    bx(b-a, 0.08, 0.26, conc, (a+b)/2, y, c+0.13, undefined, 0.02); bx(b-a, 0.08, 0.26, conc, (a+b)/2, y, d-0.13, undefined, 0.02);
    bx(0.26, 0.08, d-c-0.52, conc, a+0.13, y, (c+d)/2, undefined, 0.02); bx(0.26, 0.08, d-c-0.52, conc, b-0.13, y, (c+d)/2, undefined, 0.02);
  }
  // sloped face frames of each step (local x along the face, y up the slope, z out)
  const rpFaces = (p) => {
    const out = [];
    const [bx0,bx1,bz0,bz1] = p.b, [tx0,tx1,tz0,tz1] = p.t, H = p.y1 - p.y0;
    for(const [side, ry, inset, cx, cz, w0, w1] of [
      ['px', PI/2, bx1-tx1, bx1, (bz0+bz1)/2, bz1-bz0, tz1-tz0],
      ['nx', -PI/2, tx0-bx0, bx0, (bz0+bz1)/2, bz1-bz0, tz1-tz0],
      ['pz', 0, bz1-tz1, (bx0+bx1)/2, bz1, bx1-bx0, tx1-tx0],
      ['nz', PI, tz0-bz0, (bx0+bx1)/2, bz0, bx1-bx0, tx1-tx0]]){
      const g0 = group(cx, p.y0, cz); g0.rotation.y = ry;
      const g = group(0,0,0,g0); g.rotation.x = -Math.atan2(inset, H);
      out.push({side, g, w0, w1, L:Math.hypot(inset, H), cu: side==='px'||side==='nx' ? cz : cx});
    }
    return out;
  };
  // lower step: armour panels with bolts; upper step: team band and lifting anchors
  rpFaces(RP[0]).forEach(f => {
    const n = Math.max(2, Math.round(f.w1/2.2)), pw = (f.w1-0.4)/n;
    for(let i=0;i<n;i++){
      const u = -(f.w1-0.4)/2 + pw*(i+0.5);
      // the -X face keeps clear of the ladder and the cable tray
      if(f.side==='nx'){ const z = f.cu + u; if(z+pw/2 > 3.5 && z-pw/2 < 6.2) continue; }
      bx(pw-0.14, 1.7, 0.1, i%2 ? conc : conc2, u, 1.05, 0.04, f.g, 0.03);
      for(const du of [-1,1]) for(const dv of [-1,1]) bx(0.12, 0.12, 0.08, dark, u+du*(pw/2-0.25), 1.05+dv*0.68, 0.12, f.g, 0);
      bx(0.16, 0.12, 0.06, dark, u, 0.32, 0.11, f.g, 0);
    }
  });
  rpFaces(RP[1]).forEach(f => {
    const n = Math.max(2, Math.round(f.w1/1.9)), pw = (f.w1-0.6)/n;
    for(let i=0;i<n;i++){
      const u = -(f.w1-0.6)/2 + pw*(i+0.5);
      if(f.side==='nx'){ const z = f.cu + u; if(z+pw/2 > 4.7 && z-pw/2 < 6.1) continue; }
      bx(pw-0.3, 0.5, 0.08, team, u, 0.95, 0.06, f.g, 0.02);
      for(const du of [-1,1]) bx(0.1, 0.1, 0.06, dark, u+du*(pw/2-0.3), 0.95, 0.12, f.g, 0);
    }
    for(const du of [-0.3, 0.3]) bx(0.16, 0.12, 0.1, steel, du*f.w1, f.L-0.2, 0.08, f.g, 0);
    if(f.side !== 'nx') for(const du of [-0.42, 0, 0.42]) bx(0.36, 0.26, 0.4, seamC, du*f.w1, 0.35, 0.16, f.g, 0.03);
  });
  // ladder up the -X face of the plinth to the rear landing
  {
    const lx = h => 1.45 + 1.1*h/(RPH+1.0);
    const faceX = h => h <= RPH1 ? 1.9 + 0.25*h/RPH1 : 2.35 + 0.1*(h-RPH1)/(RPH-RPH1);
    for(const z of [5.0, 5.8]){
      rod([lx(0), DECK, z], [lx(RPH+1.0), RY+1.0, z], 0.05, steel, 6);
      for(const h of [0.6, 2.0, 3.6]) rod([lx(h)-0.03, DECK+h, z], [faceX(h)+0.05, DECK+h, z], 0.04, steel, 5);
    }
    for(let h=0.3; h<RPH-0.05; h+=0.3) rod([lx(h), DECK+h, 5.0], [lx(h), DECK+h, 5.8], 0.035, steel, 6);
    bx(0.5, 0.06, 1.2, M(0x6b6a64), lx(0)+0.05, DECK+0.03, 5.4, undefined, 0);
  }
  // cable gland box where the tray enters the plinth
  bx(0.45, 0.9, 1.1, steel, 1.86, DECK+0.55, 4.0, undefined, 0.03);
  for(let i=0;i<3;i++) add(cyl(0.08,0.08,0.2,8), dark, 1.62, DECK+0.75, 3.7+i*0.3).rotation.z = PI/2;
  bx(0.06, 0.5, 0.06, dark, 1.62, DECK+0.5, 4.5, undefined, 0);
  // rear landing railing on top of the plinth
  {
    const xr = 2.6;
    const segs = [[2.35, 4.85], [5.95, 10.15]];
    segs.forEach(([z0,z1]) => {
      const n = Math.max(1, Math.round((z1-z0)/1.2));
      for(let i=0;i<=n;i++){ const z = z0 + (z1-z0)*i/n; rod([xr, RY, z], [xr, RY+1.05, z], 0.045, steel, 6); }
      for(const hh of [1.0, 0.5]) rod([xr, RY+hh, z0], [xr, RY+hh, z1], 0.04, steel, 6);
    });
    for(const z of [2.35, 10.15]) for(const hh of [1.0, 0.5]) rod([xr, RY+hh, z], [3.55, RY+hh, z], 0.04, steel, 6);
    for(const z of [2.35, 10.15]) rod([3.5, RY, z], [3.5, RY+1.05, z], 0.045, steel, 6);
    bx(0.9, 0.05, 7.6, M(0x6b6a64), 3.0, RY+0.025, 6.25, undefined, 0);      // landing grating
  }

  // radar unit (scaled up a little about its base)
  const RZ = 6.25, RD = 6.4, ZA = RZ-RD/2, ZB = RZ+RD/2, RPX = 7.4, RS = 1.15;
  const rgO = group(RPX, RY, RZ); rgO.scale.setScalar(RS);
  const rg = group(-RPX, -RY, -RZ, rgO);
  let rf;
  const intoRadar = fn => { const n0 = K.root.children.length; fn(); K.root.children.slice(n0).forEach(c => rg.add(c)); };
  intoRadar(() => {
  extrude([[4.0,RY],[10.2,RY],[10.2,RY+0.8],[7.9,RY+7.0],[5.8,RY+7.0],[4.0,RY+4.2]], RD, green, RZ, undefined, 0.1).name = 'radarHousing';
  // base anchor strips
  bx(6.4, 0.25, 0.14, steel, 7.1, RY+0.12, ZA-0.05, undefined, 0.02); bx(6.4, 0.25, 0.14, steel, 7.1, RY+0.12, ZB+0.05, undefined, 0.02);
  bx(0.14, 0.25, RD+0.2, steel, 10.25, RY+0.12, RZ, undefined, 0.02);
  // array face (tilted back)
  const fA = Math.atan2(2.3, 6.2), FL = Math.hypot(2.3, 6.2);
  rf = group((10.2+7.9)/2, RY+0.8+3.1, RZ); rf.rotation.z = fA;
  bx(0.35, 6.0, 6.0, radarC, 0.1, 0.05, 0, rf, 0.06).name = 'array';
  const NT = 16, TP = 5.6/NT;
  for(let i=0;i<NT;i++) for(let j=0;j<NT;j++)
    bx(0.06, TP-0.06, TP-0.06, tileC, 0.29, 0.05-2.8+TP*(i+0.5), -2.8+TP*(j+0.5), rf, 0);
  bx(0.2, 0.16, 6.2, steel, 0.25, 0.05+3.02, 0, rf, 0.02); bx(0.2, 0.16, 6.2, steel, 0.25, 0.05-2.92, 0, rf, 0.02);
  bx(0.2, 6.0, 0.16, steel, 0.25, 0.05, 3.02, rf, 0.02);  bx(0.2, 6.0, 0.16, steel, 0.25, 0.05, -3.02, rf, 0.02);
  for(const y of [-2.8, 0.05, 2.9]) for(const z of [-3.02, 3.02]) bx(0.1, 0.14, 0.14, dark, 0.38, y, z, rf, 0);
  // IFF bar on top
  bx(0.3, 0.8, 5.8, greenD, 7.45, RY+7.4, RZ, undefined, 0.04);
  for(let i=0;i<14;i++) bx(0.12, 0.55, 0.12, dark, 7.66, RY+7.45, RZ-2.6+i*0.4, undefined, 0);
  for(const z of [RZ-2.4, RZ+2.4]) bx(0.5, 0.2, 0.3, steel, 7.45, RY+7.08, z, undefined, 0.02);
  // cooling fans on the roof
  for(const z of [RZ-1.6, RZ+1.6]){
    add(cyl(0.65,0.7,0.35,14), greenD, 6.4, RY+7.17, z);
    add(cyl(0.55,0.55,0.06,14), dark, 6.4, RY+7.36, z);
    bx(1.1, 0.05, 0.08, steel, 6.4, RY+7.4, z, undefined, 0); bx(0.08, 0.05, 1.1, steel, 6.4, RY+7.4, z, undefined, 0);
  }
  rod([6.6, RY+7.0, RZ+2.65], [6.6, RY+10.5, RZ+2.65], 0.04, dark, 5);
  add(cyl(0.15,0.2,0.25,8), steel, 6.6, RY+7.12, RZ+2.65);
  // sides: armour plates, bolts, side-lobe arrays, team bands
  for(const [z,s] of [[ZA,-1],[ZB,1]]){
    for(const [px,pw] of [[5.2,2.0],[7.7,2.2]]){
      bx(pw, 2.2, 0.1, green2, px, RY+1.5, z+s*0.05, undefined, 0.03);
      for(const dx of [-1,0,1]) for(const dy of [-1,1]) bx(0.12, 0.12, 0.06, dark, px+dx*(pw/2-0.18), RY+1.5+dy*0.92, z+s*0.12, undefined, 0);
    }
    bx(2.3, 0.6, 0.08, team, 5.4, RY+3.35, z+s*0.04, undefined, 0.02);
    bx(2.2, 0.6, 0.08, team, 7.85, RY+3.35, z+s*0.04, undefined, 0.02);
    bx(0.9, 0.9, 0.16, radarC, 7.0, RY+5.2, z+s*0.08, undefined, 0.03);
    bx(0.7, 0.7, 0.05, tileC, 7.0, RY+5.2, z+s*0.17, undefined, 0);
    for(let i=0;i<4;i++) bx(0.14, 0.4, 0.12, dark, 4.6+i*0.3, RY+4.6, z+s*0.06, undefined, 0);   // louvres
  }
  // rear: access door, equipment cabinets
  bx(0.14, 2.3, 1.3, steel, 3.95, RY+1.15, RZ-1.6, undefined, 0.02);
  bx(0.1, 2.1, 1.1, greenD, 3.88, RY+1.1, RZ-1.6, undefined, 0.02);
  bx(0.1, 0.1, 0.3, dark, 3.8, RY+1.1, RZ-1.25, undefined, 0);
  bx(0.36, 1.4, 1.8, greenD, 3.84, RY+1.0, RZ+1.4, undefined, 0.05);
  for(let i=0;i<5;i++) bx(0.05, 0.08, 1.5, dark, 3.64, RY+0.55+i*0.22, RZ+1.4, undefined, 0);
  // radar unit number
  bx(0.05, 0.5, 1.4, white, 10.25, RY+0.45, RZ+2.0, undefined, 0);
  });

  // ========== CONTROL SHELTER ==========
  const SX0 = -11.2, SX1 = -5.2, SZ0 = 2.5, SZ1 = 10.8, SH = 3.8;
  const scx = (SX0+SX1)/2, scz = (SZ0+SZ1)/2, SR = DECK+SH+0.7;
  bx(SX1-SX0, SH, SZ1-SZ0, conc, scx, DECK+SH/2, scz, undefined, 0.1).name = 'shelter';
  frustum([[SX0-0.2,SZ0-0.2],[SX1+0.2,SZ0-0.2],[SX1+0.2,SZ1+0.2],[SX0-0.2,SZ1+0.2]],
          [[SX0+0.4,SZ0+0.4],[SX1-0.4,SZ0+0.4],[SX1-0.4,SZ1-0.4],[SX0+0.4,SZ1-0.4]], DECK+SH, SR, conc2);
  // wall seams
  for(const z of [4.0, 5.3, 8.0, 9.3]) { bx(0.06, SH-0.2, 0.08, seamC, SX1+0.02, DECK+SH/2, z, undefined, 0); }
  for(const z of [4.6, 6.65, 8.7]) bx(0.06, SH-0.2, 0.08, seamC, SX0-0.02, DECK+SH/2, z, undefined, 0);
  for(const x of [-9.2, -7.2]) for(const z of [SZ0-0.02, SZ1+0.02]) bx(0.08, SH-0.2, 0.06, seamC, x, DECK+SH/2, z, undefined, 0);
  // team bands on all four walls
  for(const z of [SZ0, SZ1]) for(const x of [-10.2, -8.2, -6.2]) bx(1.6, 0.42, 0.08, team, x, DECK+3.05, z+(z>SZ0?0.03:-0.03), undefined, 0.02);
  for(const x of [SX0, SX1]) for(const z of [3.4, 4.65, 8.65, 9.9]) bx(0.08, 0.42, 1.05, team, x+(x>SX0?0.03:-0.03), DECK+3.05, z, undefined, 0.02);
  for(const z of [5.9, 7.4]) bx(0.08, 0.42, 1.05, team, SX0-0.03, DECK+3.05, z, undefined, 0.02);
  // armoured door on the +X wall
  const DZ = scz;
  bx(0.3, 2.8, 2.1, steel, SX1+0.1, DECK+1.4, DZ, undefined, 0.04);
  bx(0.16, 2.4, 1.6, greenD, SX1+0.3, DECK+1.25, DZ, undefined, 0.03);
  for(const y of [0.5, 1.25, 2.0]) add(cyl(0.08,0.08,0.3,8), steel, SX1+0.32, DECK+y, DZ-0.82);
  const wheel = add(new THREE.TorusGeometry(0.3, 0.045, 6, 14), steel, SX1+0.42, DECK+1.3, DZ+0.15); wheel.rotation.y = PI/2;
  bx(0.06, 0.6, 0.06, steel, SX1+0.42, DECK+1.3, DZ+0.15, undefined, 0); bx(0.06, 0.06, 0.6, steel, SX1+0.42, DECK+1.3, DZ+0.15, undefined, 0);
  bx(0.8, 0.22, 2.4, conc2, SX1+0.4, DECK+2.95, DZ, undefined, 0.04);            // door hood
  bx(0.9, 0.06, 1.8, M(0x6b6a64), SX1+0.45, DECK+0.03, DZ, undefined, 0);        // step plate
  for(const z of [DZ-1.4, DZ+1.4]){ bx(0.25, 0.25, 0.3, dark, SX1+0.12, DECK+2.55, z, undefined, 0.02); bx(0.04, 0.16, 0.2, lamp, SX1+0.26, DECK+2.52, z, undefined, 0); }
  // blast baffle in front of the door
  bx(0.45, 2.7, 3.2, conc, -3.5, DECK+1.35, DZ, undefined, 0.06);
  bx(0.55, 0.12, 3.3, conc2, -3.5, DECK+2.76, DZ, undefined, 0.02);
  bx(1.4, 0.45, 0.45, conc2, -4.0, DECK+0.22, DZ+1.4, undefined, 0.04);
  bx(1.4, 0.45, 0.45, conc2, -4.0, DECK+0.22, DZ-1.4, undefined, 0.04);
  // wall vents, extinguisher cabinet, cable entries
  for(const z of [3.6, 9.7]){
    bx(0.25, 0.8, 1.0, steel, SX1+0.1, DECK+1.8, z, undefined, 0.02);
    for(let i=0;i<4;i++) bx(0.08, 0.06, 0.9, dark, SX1+0.25, DECK+1.55+i*0.17, z, undefined, 0);
  }
  bx(0.2, 0.8, 0.55, mats.red, SX1+0.08, DECK+1.0, 8.6, undefined, 0.02);
  bx(0.4, 0.9, 0.7, steel, SX1+0.18, DECK+0.45, 4.0, undefined, 0.03);
  bx(0.7, 0.9, 0.4, steel, -7.0, DECK+0.45, SZ0-0.18, undefined, 0.03);
  // environmental control unit on the -Z wall
  bx(2.2, 1.6, 1.0, greenD, -9.6, DECK+0.8, SZ0-0.5, undefined, 0.06);
  add(cyl(0.5,0.5,0.08,14), dark, -10.0, DECK+0.9, SZ0-1.02).rotation.x = PI/2;
  bx(1.0, 0.06, 0.06, steel, -10.0, DECK+0.9, SZ0-1.08, undefined, 0); bx(0.06, 1.0, 0.06, steel, -10.0, DECK+0.9, SZ0-1.08, undefined, 0);
  for(let i=0;i<5;i++) bx(0.06, 1.2, 0.06, dark, -9.35+i*0.18, DECK+0.8, SZ0-1.02, undefined, 0);
  rod([-9.0, DECK+1.6, SZ0-0.4], [-9.0, DECK+2.4, SZ0-0.4], 0.07, dark, 6);
  rod([-9.0, DECK+2.4, SZ0-0.4], [-9.0, DECK+2.4, SZ0], 0.07, dark, 6);
  // ladder up the -Z wall
  for(const x of [-6.35, -5.75]) rod([x, DECK, SZ0-0.25], [x, SR+1.0, SZ0-0.25], 0.045, steel, 6);
  for(let i=1;i<=Math.floor((SR-DECK)/0.33);i++) rod([-6.35, DECK+i*0.33, SZ0-0.25], [-5.75, DECK+i*0.33, SZ0-0.25], 0.035, steel, 6);
  for(const x of [-6.35, -5.75]) { bx(0.08, 0.08, 0.3, steel, x, DECK+2.6, SZ0-0.12, undefined, 0); bx(0.08,0.08,0.7, steel, x, SR+0.95, SZ0, undefined, 0); }
  // roof: hatch, vents, mast, whips, banner, flood lamp
  bx(1.4, 0.15, 1.4, steel, -7.2, SR+0.07, 8.0, undefined, 0.02);
  bx(1.1, 0.12, 1.1, greenD, -7.2, SR+0.18, 8.0, undefined, 0.02);
  add(cyl(0.07,0.07,0.6,8), steel, -7.2, SR+0.2, 7.4).rotation.z = PI/2;
  for(const [x,z] of [[-8.0,4.2],[-8.0,5.8],[-9.6,5.0]]){
    add(cyl(0.18,0.18,0.7,10), steel, x, SR+0.35, z);
    add(cyl(0.42,0.3,0.25,12), greenD, x, SR+0.8, z);
  }
  {
    const mx = -9.6, mz = 8.9, mr = 0.55, mh = 13.0, NLV = Math.floor((mh-0.6)/1.25);
    bx(1.5, 0.12, 1.5, steel, mx, SR+0.06, mz, undefined, 0.02);
    const legs = [0,1,2].map(i => { const a = i/3*2*PI + 0.3; return [mx+Math.cos(a)*mr, mz+Math.sin(a)*mr]; });
    legs.forEach(([x,z]) => rod([x, SR, z], [x, SR+mh, z], 0.05, steel, 6));
    for(let lv=0; lv<=NLV; lv++){
      const y0 = SR + 0.6 + lv*1.25, y1 = y0 + 1.25;
      for(let i=0;i<3;i++){
        const [ax,az] = legs[i], [bxx,bzz] = legs[(i+1)%3];
        rod([ax, y0, az], [bxx, y0, bzz], 0.03, steel, 4);
        if(lv<NLV) rod([ax, y0, az], [bxx, y1, bzz], 0.025, steel, 4);
      }
    }
    add(cyl(0.7,0.7,0.1,12), steel, mx, SR+mh, mz);
    for(let i=0;i<3;i++){
      const a = i/3*2*PI + 0.3 + PI/3;
      const pa = bx(0.12, 1.4, 0.45, white, mx+Math.cos(a)*0.62, SR+mh-0.4, mz+Math.sin(a)*0.62, undefined, 0.02);
      pa.rotation.y = -a;
    }
    rod([mx, SR+mh, mz], [mx, SR+mh+2.2, mz], 0.04, dark, 5);
    add(cyl(0.1,0.1,0.12,8), lamp, mx, SR+mh+2.25, mz);
  }
  for(const z of [3.4, 10.0]){
    add(cyl(0.15,0.22,0.3,8), steel, -6.1, SR+0.15, z);
    rod([-6.1, SR+0.3, z], [-6.1, SR+5.0, z], 0.035, dark, 5);
  }
  {
    const px = -10.4, pz = 3.3;
    add(cyl(0.2,0.25,0.25,8), steel, px, SR+0.12, pz);
    rod([px, SR, pz], [px, SR+5.5, pz], 0.06, steel, 6);
    add(cyl(0.1,0.1,0.1,8), mats.brass, px, SR+5.55, pz);
    const ban = bx(1.8, 1.1, 0.05, team, px+0.94, SR+4.85, pz, undefined, 0.01); ban.name = 'banner';
  }
  {
    const px = -10.5, pz = 10.1;
    rod([px, SR, pz], [px, SR+2.6, pz], 0.07, steel, 6);
    bx(0.12, 0.12, 1.4, steel, px, SR+2.6, pz, undefined, 0);
    for(const dz of [-0.5, 0.5]){ bx(0.4, 0.35, 0.45, dark, px+0.22, SR+2.55, pz+dz, undefined, 0.03); bx(0.04, 0.26, 0.36, lamp, px+0.44, SR+2.55, pz+dz, undefined, 0); }
  }

  // ========== BLAST WALLS (T-walls between launcher and radar) ==========
  for(let i=0;i<9;i++){
    const x = -3.2 + i*1.5 + 0.75;
    bx(1.42, 4.4, 0.4, conc, x, DECK+2.2, 0.9, undefined, 0.05);
    bx(1.42, 0.5, 1.7, conc2, x, DECK+0.25, 0.9, undefined, 0.05);
    for(const dx of [-0.4, 0.4]){
      const lp = add(new THREE.TorusGeometry(0.12, 0.035, 6, 10, PI), steel, x+dx, DECK+4.4, 0.9);
    }
    bx(0.5, 0.3, 0.05, i%2 ? white : yellow, x, DECK+3.6, 0.9+0.21, undefined, 0);
    bx(0.5, 0.3, 0.05, i%2 ? white : yellow, x, DECK+3.6, 0.9-0.21, undefined, 0);
  }

  // ========== CABLE TRAYS ==========
  function tray(x0, z0, x1, z1){
    const alongX = Math.abs(x1-x0) > Math.abs(z1-z0), len = alongX ? Math.abs(x1-x0) : Math.abs(z1-z0);
    const cx = (x0+x1)/2, cz = (z0+z1)/2, Y = DECK+0.42;
    for(const o of [-0.28, 0.28]){
      if(alongX) bx(len, 0.12, 0.05, steel, cx, Y, cz+o, undefined, 0); else bx(0.05, 0.12, len, steel, cx+o, Y, cz, undefined, 0);
    }
    const n = Math.floor(len/0.5);
    for(let i=0;i<=n;i++){
      const t = -len/2 + 0.1 + (len-0.2)*i/n;
      if(alongX) bx(0.06, 0.04, 0.56, steel, cx+t, Y-0.04, cz, undefined, 0); else bx(0.56, 0.04, 0.06, steel, cx, Y-0.04, cz+t, undefined, 0);
    }
    if(alongX) bx(len-0.2, 0.12, 0.3, dark, cx, Y, cz, undefined, 0.02); else bx(0.3, 0.12, len-0.2, dark, cx, Y, cz, undefined, 0.02);
    const nl = Math.max(1, Math.floor(len/2));
    for(let i=0;i<=nl;i++){
      const t = -len/2 + 0.3 + (len-0.6)*i/nl;
      const [lx, lz] = alongX ? [cx+t, cz] : [cx, cz+t];
      bx(0.1, 0.38, 0.1, steel, lx, DECK+0.19, lz, undefined, 0);
      bx(alongX?0.12:0.7, 0.05, alongX?0.7:0.12, steel, lx, DECK+0.34, lz, undefined, 0);
    }
  }
  tray(SX1+0.35, 4.0, 1.9, 4.0);
  tray(-7.0, SZ0-0.35, -7.0, -4.6);
  tray(-7.3, -4.6, -6.55, -4.6);

  // ========== RELOAD HATCHES ==========
  function hatch(x, z, w, d){
    const y = DECK;
    bx(w, 0.1, 0.16, steel, x, y+0.05, z-d/2, undefined, 0.02); bx(w, 0.1, 0.16, steel, x, y+0.05, z+d/2, undefined, 0.02);
    bx(0.16, 0.1, d, steel, x-w/2, y+0.05, z, undefined, 0.02); bx(0.16, 0.1, d, steel, x+w/2, y+0.05, z, undefined, 0.02);
    bx(w-0.26, 0.12, d-0.26, greenD, x, y+0.07, z, undefined, 0.03);
    for(const dx of [-w*0.32, 0, w*0.32]) add(cyl(0.09,0.09,0.36,8), steel, x+dx, y+0.15, z-d/2+0.22).rotation.z = PI/2;
    for(const dx of [-w*0.25, w*0.25]){
      bx(0.06, 0.12, 0.06, steel, x+dx-0.18, y+0.18, z+d/2-0.35, undefined, 0);
      bx(0.06, 0.12, 0.06, steel, x+dx+0.18, y+0.18, z+d/2-0.35, undefined, 0);
      bx(0.42, 0.05, 0.06, steel, x+dx, y+0.25, z+d/2-0.35, undefined, 0);
    }
    for(const dx of [-1,1]) for(const dz of [-1,-0.33,0.33,1]) bx(0.08, 0.05, 0.08, dark, x+dx*(w/2-0.28), y+0.14, z+dz*(d/2-0.3), undefined, 0);
    for(const [dx,dz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) bx(0.4, 0.02, 0.4, yellow, x+dx*(w/2+0.28), y+0.01, z+dz*(d/2+0.28), undefined, 0);
    bx(w*0.4, 0.03, 0.3, white, x, y+0.14, z+0.1, undefined, 0);
  }
  hatch(6.4, -8.6, 2.4, 2.6); hatch(9.3, -8.6, 2.4, 2.6);
  hatch(6.4, -5.4, 2.4, 2.6); hatch(9.3, -5.4, 2.4, 2.6);
  hatch(-8.9, -8.6, 2.4, 2.6); hatch(-8.9, -5.4, 2.4, 2.6);
  hatch(-0.6, 7.4, 3.0, 2.2); hatch(-0.6, 10.0, 3.0, 2.0);
  hatch(6.4, -2.0, 2.4, 2.2); hatch(9.3, -2.0, 2.4, 2.2);

  // ========== FLOODLIGHT POLES at deck corners ==========
  for(const [x,z] of [[10.85,-10.85],[-10.85,-1.2],[-10.85,-10.85]]){
    bx(0.6, 0.1, 0.6, steel, x, DECK+0.05, z, undefined, 0.02);
    for(const [dx,dz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) bx(0.08,0.08,0.08, dark, x+dx*0.22, DECK+0.13, z+dz*0.22, undefined, 0);
    rod([x, DECK, z], [x, DECK+8.5, z], 0.11, steel, 8);
    const ang = Math.atan2(-z, -x);
    const arm = bx(1.6, 0.12, 0.12, steel, x, DECK+8.4, z, undefined, 0); arm.rotation.y = -ang + PI/2;
    for(const s of [-1,1]){
      const ox = Math.cos(ang+PI/2)*0.65*s, oz = Math.sin(ang+PI/2)*0.65*s;
      const hd = bx(0.45, 0.4, 0.5, dark, x+ox+Math.cos(ang)*0.12, DECK+8.2, z+oz+Math.sin(ang)*0.12, undefined, 0.03); hd.rotation.y = -ang;
      const ln = bx(0.04, 0.3, 0.38, lamp, x+ox+Math.cos(ang)*0.36, DECK+8.2, z+oz+Math.sin(ang)*0.36, undefined, 0); ln.rotation.y = -ang;
    }
    bx(0.3, 0.45, 0.2, steel, x, DECK+1.4, z + (z>0?-0.2:0.2), undefined, 0.02);
  }

  // ========== EXTRA DETAIL ==========
  // revetment: lower anchors, band bolts, lamps, corner caps
  TIERS.forEach(t => Object.entries(t.faces).forEach(([k,g]) => {
    t.rows.forEach(([s0,s1]) => {
      const h = t.hw(s1) - 0.15, n = Math.floor(2*h/2.15), w = 2*h/n;
      for(let i=0;i<n;i++){
        const u = -h + w*(i+0.5);
        if(blocked(k, u-w/2, u+w/2)) continue;
        for(const du of [-0.3, 0.3]) bx(0.12, 0.12, 0.08, steel, u+du*w, s0+0.2, 0.12, g, 0);
      }
    });
    const hb = t.hw(t.band+0.2) - 0.4, nb = 9, wb = 2*hb/nb;
    for(let i=0;i<nb;i++){
      const u = -hb + wb*(i+0.5);
      if(blocked(k, u-wb/2, u+wb/2)) continue;
      for(const du of [-1,1]) bx(0.1, 0.1, 0.06, dark, u+du*(wb/2-0.32), t.band, 0.12, g, 0);
    }
    if(!t.low) for(const u of [-5.5, 5.5]){
      if(blocked(k, u-0.4, u+0.4)) continue;
      const sl = t.L - 0.42;
      bx(0.3, 0.3, 0.35, steel, u, sl, 0.25, g, 0.02);
      bx(0.5, 0.25, 0.3, dark, u, sl-0.15, 0.5, g, 0.03);
      bx(0.42, 0.04, 0.22, lamp, u, sl-0.28, 0.52, g, 0);
    }
  }));
  TIERS.forEach(t => { for(const sx of [-1,1]) for(const sz of [-1,1]) rod([sx*(t.Bb-0.05), t.ya, sz*(t.Bb-0.05)], [sx*(t.Bt-0.02), t.yb, sz*(t.Bt-0.02)], 0.26, conc2, 8); });

  // parapet: second sandbag course, lifting anchors, drains
  sides.forEach(sd => {
    for(let k=0;k<NSEG;k++){
      const c = -PE + SEGL*(k+0.5);
      if(sd.along==='x' && sd.fix>0 && k===1) continue;
      const P = (a, f) => sd.along==='x' ? [a, f] : [f, a];
      for(let b=0;b<2;b++){
        const a = c - SEGL/2 + SEGL*(b+1)/3;
        const [px,pz] = P(a, sd.fix);
        const bw = sd.along==='x' ? [0.6, 0.36] : [0.36, 0.6];
        const bag = bx(bw[0], 0.24, bw[1], mats.canvas, px, DECK+PH+0.45, pz, undefined, 0.09);
        bag.rotation.y = (b ? 0.05 : -0.04);
      }
      const inward = sd.fix > 0 ? -1 : 1;
      for(const da of [-0.55, 0.55]){
        const [px,pz] = P(c+da, sd.fix + inward*(PT/2+0.03));
        bx(0.1, 0.12, 0.1, steel, px, DECK+PH-0.2, pz, undefined, 0);
      }
    }
    for(const a of [-4, 4]){
      const inward = sd.fix > 0 ? -1 : 1;
      const [gx,gz] = sd.along==='x' ? [a, sd.fix + inward*0.45] : [sd.fix + inward*0.45, a];
      const along = sd.along==='x';
      bx(along?1.2:0.55, 0.03, along?0.55:1.2, dark, gx, DECK+0.015, gz, undefined, 0);
      for(let i=0;i<5;i++){
        const t = -0.48 + i*0.24;
        bx(along?0.05:0.6, 0.05, along?0.6:0.05, steel, gx+(along?t:0), DECK+0.03, gz+(along?0:t), undefined, 0);
      }
    }
  });

  // blast-wall foot bolts and joint pins
  for(let i=0;i<9;i++){
    const x = -3.2 + i*1.5 + 0.75;
    for(const dx of [-0.45, 0.45]) for(const dz of [-0.6, 0.6]) bx(0.1, 0.06, 0.1, dark, x+dx, DECK+0.53, 0.9+dz, undefined, 0);
  }

  // launcher extras: slew motors, bolt rows, turntable bolt circle, canister ribs
  for(const s of [-1,1]){
    add(cyl(0.3,0.3,0.7,10), greenD, 3.05, 1.6, s*1.6, lg);
    add(cyl(0.34,0.34,0.08,10), dark, 3.05, 1.98, s*1.6, lg);
    rod([3.05, 1.9, s*1.3], [2.75, 2.4, s*1.0], 0.04, dark, 5, lg);
  }
  for(let i=0;i<8;i++) for(const y of [1.45, 2.55]) add(cyl(0.05,0.05,0.08,6), dark, 2.82, y, -2.4+i*0.68, lg).rotation.z = PI/2;
  for(let i=0;i<10;i++) for(const z of [-2.62, 2.62]) bx(0.09, 0.06, 0.09, dark, -3.0+i*0.62, 2.78, z, lg, 0);
  for(let i=0;i<28;i++){ const a = i/28*2*PI; add(cyl(0.06,0.06,0.08,6), dark, Math.cos(a)*3.42, 1.27, Math.sin(a)*3.42, lg); }
  for(let i=0;i<3;i++){
    const a = RX[i]+0.3, b = RX[i+1]-0.3;
    for(const t of [1/3, 2/3]){
      const x = a + (b-a)*t;
      bx(0.12, 0.06, 2*HZ-0.3, greenD, x, PY1+0.03, 0, pk, 0);
      bx(0.12, 0.06, 2*HZ-0.3, greenD, x, PY0-0.03, 0, pk, 0);
    }
  }
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){
    const cy = PY0 + CW*r + CW/2, cz = (c - 0.5)*CW;
    for(const [dy,dz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) bx(0.08, 0.1, 0.1, dark, PX1+0.15, cy+dy*(CW/2-0.17), cz+dz*(CW/2-0.35), pk, 0);
  }

  intoRadar(() => {
  // radar extras: bezel bolts, housing edge rivets, rear-slope louvres, plinth anchors
  for(let i=0;i<10;i++){
    const t = -2.7 + i*0.6;
    bx(0.08, 0.1, 0.1, dark, 0.36, 0.05+3.02, t, rf, 0); bx(0.08, 0.1, 0.1, dark, 0.36, 0.05-2.92, t, rf, 0);
    bx(0.08, 0.1, 0.1, dark, 0.36, 0.05+t, 3.02, rf, 0);  bx(0.08, 0.1, 0.1, dark, 0.36, 0.05+t, -3.02, rf, 0);
  }
  for(const [z,s] of [[ZA,-1],[ZB,1]]){
    for(let i=0;i<10;i++){
      const t = (i+0.5)/10, x = 10.2 - 2.3*t - 0.22, y = RY+0.8 + 6.2*t;
      bx(0.1, 0.1, 0.06, dark, x, y, z+s*0.04, undefined, 0);
    }
    for(let i=0;i<4;i++) bx(0.1, 0.1, 0.06, dark, 6.0+i*0.55, RY+6.78, z+s*0.04, undefined, 0);
    for(let i=0;i<10;i++) bx(0.1, 0.1, 0.06, dark, 4.3+i*0.6, RY+0.4, z+s*0.04, undefined, 0);
  }
  {
    const ra = Math.atan2(2.8, 1.8);
    const rs = group(4.9, RY+5.6, RZ); rs.rotation.z = ra;
    bx(0.12, 1.4, 3.6, steel, -0.04, 0, 0, rs, 0.02);
    for(let i=0;i<6;i++) bx(0.08, 0.06, 3.3, dark, 0.04, -0.55+i*0.22, 0, rs, 0);
  }
  });

  // shelter: formwork tie holes, door frame bolts, roof drip edges, lightning rods
  const tieRows = [DECK+0.6, DECK+1.35, DECK+2.1, DECK+SH-0.3];
  for(const y of tieRows){
    for(let z=SZ0+0.6; z<SZ1-0.3; z+=0.95){
      if(Math.abs(z-DZ) > 1.3 && !(y>DECK+1.3 && y<DECK+2.3 && (Math.abs(z-3.6)<0.7 || Math.abs(z-9.7)<0.7))) bx(0.04, 0.09, 0.09, seamC, SX1+0.01, y, z, undefined, 0);
      bx(0.04, 0.09, 0.09, seamC, SX0-0.01, y, z, undefined, 0);
    }
    for(let x=SX0+0.5; x<SX1-0.3; x+=0.95){
      if(!(x>-10.7 && x<-8.5 && y<DECK+1.7)) bx(0.09, 0.09, 0.04, seamC, x, y, SZ0-0.01, undefined, 0);
      bx(0.09, 0.09, 0.04, seamC, x, y, SZ1+0.01, undefined, 0);
    }
  }
  for(const dz of [-0.95, 0.95]) for(const y of [0.3, 1.0, 1.7, 2.5]) bx(0.06, 0.1, 0.1, dark, SX1+0.27, DECK+y, DZ+dz, undefined, 0);
  bx(SX1-SX0+0.5, 0.1, 0.12, steel, scx, DECK+SH+0.05, SZ0-0.22, undefined, 0);
  bx(SX1-SX0+0.5, 0.1, 0.12, steel, scx, DECK+SH+0.05, SZ1+0.22, undefined, 0);
  bx(0.12, 0.1, SZ1-SZ0+0.5, steel, SX0-0.22, DECK+SH+0.05, scz, undefined, 0);
  bx(0.12, 0.1, SZ1-SZ0+0.5, steel, SX1+0.22, DECK+SH+0.05, scz, undefined, 0);
  for(const [x,z] of [[-5.9,6.65],[-10.4,6.65]]){
    add(cyl(0.12,0.15,0.15,8), steel, x, SR+0.07, z);
    rod([x, SR, z], [x, SR+1.6, z], 0.03, mats.brass, 5);
  }
  rod([-9.6, SR+0.08, 8.35], [-6.6, SR+0.08, 8.35], 0.06, dark, 6);   // mast feeder conduit
  for(const x of [-9.0, -7.8]) bx(0.15, 0.1, 0.2, steel, x, SR+0.05, 8.35, undefined, 0);

  // hatch frame bolts and deck tie-down rings
  for(const [x,z,w,d] of [[6.4,-8.6,2.4,2.6],[9.3,-8.6,2.4,2.6],[6.4,-5.4,2.4,2.6],[9.3,-5.4,2.4,2.6],[-8.9,-8.6,2.4,2.6],[-8.9,-5.4,2.4,2.6],[-0.6,7.4,3.0,2.2],[-0.6,10.0,3.0,2.0],[6.4,-2.0,2.4,2.2],[9.3,-2.0,2.4,2.2]]){
    for(const dx of [-0.5, 0, 0.5]) for(const dz of [-1,1]) bx(0.07, 0.04, 0.07, dark, x+dx*w*0.8, DECK+0.11, z+dz*d/2, undefined, 0);
    for(const dz of [-0.35, 0.35]) for(const dx of [-1,1]) bx(0.07, 0.04, 0.07, dark, x+dx*w/2, DECK+0.11, z+dz*d, undefined, 0);
  }
  for(let i=0;i<8;i++){
    const a = (i+0.5)/8*2*PI, x = LX+Math.cos(a)*6.5, z = LZ+Math.sin(a)*6.5;
    if(z > -0.2 || z < -11.0 || x < -6.9 || x > 4.9) continue;
    bx(0.3, 0.04, 0.3, steel, x, DECK+0.02, z, undefined, 0);
    const ring = add(new THREE.TorusGeometry(0.1, 0.03, 6, 10), steel, x, DECK+0.1, z); ring.rotation.y = a;
  }

  // revetment toe kerb with drain slots
  [['pz',0,1],['nz',0,-1],['px',1,0],['nx',-1,0]].forEach(([k,nx,nz]) => {
    const n = 10, Lk = 2*B+0.6, sl = Lk/n;
    for(let i=0;i<n;i++){
      const u = -Lk/2 + sl*(i+0.5);
      const [x,z] = nx ? [nx*(B+0.18), u] : [u, nz*(B+0.18)];
      if(k==='pz' && u > STX0-0.3 && u < STX1+1.0) continue;
      bx(nx?0.36:sl-0.25, 0.3, nx?sl-0.25:0.36, conc2, x, Y0+0.15, z, undefined, 0.03);
      const [sx,sz] = nx ? [x+nx*0.0, u+sl/2] : [u+sl/2, z];
      if(i<n-1) bx(nx?0.3:0.25, 0.06, nx?0.25:0.3, dark, sx, Y0+0.03, sz, undefined, 0);
    }
  });
  // walkway lines from the shelter door toward the launcher
  for(const x of [-4.85, -4.05]) for(let z=8.0; z>-0.4; z-=0.9) bx(0.12, 0.025, 0.5, yellow, x, DECK+0.012, z, undefined, 0);
  // door threshold hazard stripes
  for(let i=0;i<8;i++) bx(0.5, 0.025, 0.2, i%2 ? dark : yellow, SX1+0.75+0.25, DECK+0.012, DZ-0.75+i*0.215, undefined, 0);
  intoRadar(() => {
  // radar roof railing and array sun hood
  for(const z of [ZA+0.15, ZB-0.15]){
    for(const x of [6.05, 6.9, 7.75]) rod([x, RY+7.0, z], [x, RY+8.0, z], 0.04, steel, 6);
    rod([6.05, RY+7.95, z], [7.75, RY+7.95, z], 0.035, steel, 6);
    rod([6.05, RY+7.5, z], [7.75, RY+7.5, z], 0.035, steel, 6);
  }
  for(const z of [RZ-0.6, RZ+0.6]) rod([6.05, RY+7.0, z], [6.05, RY+8.0, z], 0.04, steel, 6);
  rod([6.05, RY+7.95, ZA+0.15], [6.05, RY+7.95, ZB-0.15], 0.035, steel, 6);
  bx(0.9, 0.14, 6.4, greenD, 0.5, 3.2, 0, rf, 0.03);
  for(const z of [-2.6, 0, 2.6]) bx(0.7, 0.35, 0.12, greenD, 0.4, 3.0, z, rf, 0.02);
  for(const [z,s] of [[ZA,-1],[ZB,1]]) for(let i=0;i<3;i++) for(let j=0;j<3;j++)
    bx(0.04, 0.2, 0.2, dark, 6.78+i*0.22, RY+4.98+j*0.22, z+s*0.2, undefined, 0);
  });
  // shelter roof guard rail
  {
    const x0 = SX0+0.55, x1 = SX1-0.55, z0 = SZ0+0.55, z1 = SZ1-0.55, y = SR;
    const posts = [];
    for(let i=0;i<=4;i++) posts.push([x0+(x1-x0)*i/4, z0], [x0+(x1-x0)*i/4, z1]);
    for(let i=1;i<6;i++) posts.push([x0, z0+(z1-z0)*i/6], [x1, z0+(z1-z0)*i/6]);
    posts.forEach(([x,z]) => { if(!(x > -6.6 && z < 3.4)) rod([x, y, z], [x, y+1.0, z], 0.04, steel, 6); });
    for(const hh of [0.95, 0.5]){
      rod([x0, y+hh, z1], [x1, y+hh, z1], 0.035, steel, 6);
      rod([x0, y+hh, z0], [x1-0.75, y+hh, z0], 0.035, steel, 6);
      rod([x0, y+hh, z0], [x0, y+hh, z1], 0.035, steel, 6);
      rod([x1, y+hh, z0+0.9], [x1, y+hh, z1], 0.035, steel, 6);
    }
  }
  // pack ring bolts, turntable panel handles, stair stringer bolts, tray cables
  RX.forEach(x => { for(const z of [-1.2, -0.4, 0.4, 1.2]){ bx(0.1, 0.06, 0.1, dark, x, PY1+0.17, z, pk, 0); bx(0.1, 0.06, 0.1, dark, x, PY0-0.17, z, pk, 0); } });
  for(let i=0;i<10;i++){
    const a = (i+0.5)/10*2*PI;
    const hdl = bx(0.3, 0.06, 0.06, steel, Math.cos(a)*3.69, 0.95, Math.sin(a)*3.69, lg, 0); hdl.rotation.y = PI/2 - a;
  }
  for(const [a,b] of [[[SX1+0.35,DECK+0.5,4.0],[1.9,DECK+0.5,4.0]], [[-7.0,DECK+0.5,SZ0-0.35],[-7.0,DECK+0.5,-4.6]], [[-7.3,DECK+0.5,-4.6],[-6.55,DECK+0.5,-4.6]]]){
    for(const o of [-0.08, 0.08]){
      const alongX = Math.abs(b[0]-a[0]) > 1;
      rod([a[0]+(alongX?0.1:o), a[1], a[2]+(alongX?o:0.1)], [b[0]-(alongX?0.1:-o), b[1], b[2]+(alongX?o:-0.1)], 0.06, M(0x1e1e1e), 6);
    }
  }

  // extra deck tie-down points
  for(const [x,z] of [[4.4,-10.6],[4.4,-0.7],[-5.6,-10.9],[7.8,-10.6],[2.2,10.95],[-5.8,-0.5]]){
    bx(0.3, 0.04, 0.3, steel, x, DECK+0.02, z, undefined, 0);
    add(new THREE.TorusGeometry(0.1, 0.03, 6, 10), steel, x, DECK+0.1, z);
  }
}});
