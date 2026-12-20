// Mining camp — modern US aggregate quarry & ore-processing site. Lot 44 m (X) × 34 m (Z).
registerVehicle({ id:'mine', name:'Mining camp', nation:'United States', role:'Extracts stone and metal ore', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const root = K.root, team = mats.team, V3 = THREE.Vector3;
  const G = 0.12;                        // top of the lot surface
  const LX = 22, LZ = 17;                // half lot size
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const gravel  = paint(0x8f877a), road = paint(0x6c665c), dirt = paint(0x7b6a52), soil = paint(0x6a5a43);
  const rockA   = paint(0xb2a58c), rockB = paint(0x9e917a), rockC = paint(0x8a7f6c);
  const pileA   = paint(0x9b978f), pileB = paint(0xb39b78), pileC = paint(0x7e7a73);
  const grass   = paint(0x66753f), shrub = paint(0x4f6233), bark = M(0x5a4632);
  const concrete= paint(0xbab6ab), conc2 = paint(0xa4a097);
  const plantS  = paint(0x6b7379), plantD = M(0x4a5055), safety = paint(0xd8ae2a), guardY = paint(0xe0b42a);
  const galv    = M(0x9aa0a0, {roughness:0.6}), galvD = M(0x7d8383, {roughness:0.6});
  const meshM   = new THREE.MeshStandardMaterial({color:0x9aa0a0, transparent:true, opacity:0.22, roughness:0.6, side:THREE.DoubleSide, depthWrite:false});
  const belt    = M(0x1f1f1f), roller = M(0x3b3e40, {roughness:0.6});
  const sideTan = paint(0xcbc1a8), sideBrn = paint(0x6e5c47), trimBrn = paint(0x5a4a39), roofG = paint(0xaeb2b0);
  const doorW   = paint(0xd9d6cc), white = paint(0xe7e5de), offW = paint(0xd8d4c8), skirt = paint(0x8c8a84);
  const yellow  = paint(0xe0a521), yelD = paint(0xb8861a), blk = M(0x232323), rubber = mats.rubber;
  const glass = mats.glass, lamp = mats.lamp, steel = mats.steel, dark = mats.dark, red = mats.red;
  const amber = M(0xe39a1c, {emissive:0x3a2000}), redL = M(0xb3261b);
  const wood = paint(0x8a6a45), tankW = paint(0xdedbd2), brassM = () => mats.brass;

  // ---------- small helpers ----------
  // cylinder between two points
  function rod(a, b, r, mat, parent=root, seg=6){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize()); return m;
  }
  // square bar between two points (cross-section w×h)
  function bar(a, b, w, h, mat, parent=root){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(box(L, h, w, 0.02), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(1,0,0), d.normalize()); return m;
  }
  const blob = (r, mat, x, y, z, sx=1, sy=1, sz=1, parent=root) => {
    const m = add(new THREE.DodecahedronGeometry(r, 0), mat, x, y, z, parent);
    m.scale.set(sx, sy, sz); m.rotation.set(rnd()*3, rnd()*3, rnd()*3);
    if(parent === root){   // keep loose rocks above the ground and inside the lot
      m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m);
      if(bb.min.y < 0.01) m.position.y += 0.01 - bb.min.y;
      if(bb.max.x > LX-0.1) m.position.x -= bb.max.x - (LX-0.1);
      if(bb.max.z > LZ-0.1) m.position.z -= bb.max.z - (LZ-0.1);
      if(bb.min.z < -LZ+0.1) m.position.z += (-LZ+0.1) - bb.min.z;
    }
    return m;
  };
  const cone = (r, h, mat, x, z, seg=14, y0=G) => add(new THREE.ConeGeometry(r, h, seg), mat, x, y0 + h/2, z);

  // ======================================================================
  // LOT
  // ======================================================================
  add(box(LX*2, G, LZ*2, 0.03), gravel, 0, G/2, 0);
  // haul road (compacted, darker) — main run from the gate, plus spur to the ramp
  add(box(29.5, 0.03, 6.4, 0.01), road, 7.2, G+0.015, 4.75);
  plate([[-7.6,7.9],[-3.6,1.6],[0.5,1.6],[-1.6,7.9],[-3.0,12.0],[-7.0,15.6],[-8.6,15.6],[-8.6,11.2]], G, G+0.03, road, root, 0.01);
  // concrete apron in front of the shop doors and pad for the trailer
  add(box(12.6, 0.06, 1.5, 0.02), concrete, 5.0, G+0.03, 8.65);

  // ======================================================================
  // QUARRY: raised rock mass cut into benches
  // ======================================================================
  const rect = (x0, x1, z0, z1) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const IN = 0.7;
  const tiers = [ // x0, x1, z0, z1, y0, y1
    [-20.6, -7.0, -16.2, 12.0, G, G+3.0],
    [-20.6+0.2, -11.4, -16.2+0.2, 8.2, G+3.0, G+6.0],
    [-20.6+0.4, -15.6, -16.2+0.4, 4.0, G+6.0, G+9.0],
  ];
  tiers.forEach(([x0,x1,z0,z1,y0,y1], i) => {
    frustum(rect(x0,x1,z0,z1), rect(x0+IN,x1-IN,z0+IN,z1-IN), y0, y1, [rockA,rockB,rockA][i]);
  });
  // overburden soil cap with grass on the top bench
  const t2 = tiers[2];
  frustum(rect(t2[0]+IN,t2[1]-IN,t2[2]+IN,t2[3]-IN), rect(t2[0]+IN+0.5,t2[1]-IN-0.5,t2[2]+IN+0.5,t2[3]-IN-0.5), t2[5], t2[5]+0.7, soil);
  frustum(rect(t2[0]+IN+0.5,t2[1]-IN-0.5,t2[2]+IN+0.5,t2[3]-IN-0.5), rect(t2[0]+IN+0.6,t2[1]-IN-0.6,t2[2]+IN+0.6,t2[3]-IN-0.6), t2[5]+0.7, t2[5]+0.8, grass);

  // haul ramp up the right flank to the first bench (truck dump level)
  extrude([[-6.4,G],[-17.6,G+3.0],[-20.6,G+3.0],[-20.6,G],], 4.4, dirt, 13.4, root, 0.05);
  // safety berm along the ramp's outer edge
  extrude([[-7.6,G+0.25],[-17.6,G+3.0+0.05],[-20.5,G+3.05],[-20.5,G+3.6],[-17.6,G+3.6],[-7.6,G+0.75]], 0.7, soil, 15.25, root, 0.05);

  // ======================================================================
  // CONVEYOR builder (truss with troughed belt, walkway, idlers)
  // ======================================================================
  function conveyor(o){
    const {x0,y0,z0,x1,y1,z1,W} = o, walk = o.walk || 1;
    const dx = x1-x0, dz = z1-z0, hd = Math.hypot(dx,dz), dy = y1-y0, L = Math.hypot(hd,dy);
    const g1 = group(x0,y0,z0); g1.rotation.y = Math.atan2(-dz, dx);
    const g = group(0,0,0,g1); g.rotation.z = Math.atan2(dy, hd);
    const hw = W/2 + 0.1, T = o.T || 0.75;
    const C = {g, L, hw, T};
    C.world = (s, ly, lz) => { root.updateMatrixWorld(true); return g.localToWorld(new V3(s, ly, lz)).toArray(); };
    // chords
    for(const s of [-1,1]){
      add(box(L, 0.16, 0.1, 0.02), plantS, L/2, 0, s*hw, g);
      add(box(L, 0.12, 0.1, 0.02), plantS, L/2, -T, s*hw, g);
    }
    // truss panels: verticals + alternating diagonals each side, cross members underneath
    const n = Math.max(2, Math.round(L/1.7)), P = L/n;
    for(let i=0;i<=n;i++){
      const x = i*P;
      for(const s of [-1,1]) add(box(0.07, T, 0.07, 0.01), plantS, x, -T/2, s*hw, g);
      add(box(0.07, 0.07, hw*2, 0.01), plantS, x, -T, 0, g);
      if(i<n) for(const s of [-1,1]){
        const up = (i % 2 === 0);
        bar([x, up?-T:0, s*hw],[x+P, up?0:-T, s*hw], 0.05, 0.05, plantS, g);
      }
    }
    // troughed idlers + belt
    const a = 0.45, cw = W*0.36, ww = W*0.34;
    const ni = Math.max(2, Math.round((L-0.6)/0.9));
    for(let i=0;i<=ni;i++){
      const x = 0.3 + i*(L-0.6)/ni;
      add(box(0.07, 0.07, W+0.15, 0.01), plantD, x, 0.12, 0, g);
      const c = add(cyl(0.06,0.06,cw,8), roller, x, 0.22, 0, g); c.rotation.x = Math.PI/2;
      for(const s of [-1,1]){
        const wg = group(x, 0.22, s*(cw/2), g); wg.rotation.x = -s*a;
        const w = add(cyl(0.06,0.06,ww,8), roller, 0, 0, s*ww/2, wg); w.rotation.x = Math.PI/2;
      }
    }
    add(box(L+0.1, 0.025, cw, 0.005), belt, L/2, 0.295, 0, g);
    for(const s of [-1,1]){
      const wg = group(0, 0.295, s*(cw/2), g); wg.rotation.x = -s*a;
      add(box(L+0.1, 0.025, ww, 0.005), belt, L/2, 0, s*ww/2, wg);
    }
    // crushed rock riding on the belt
    add(box(L-0.4, 0.14, cw*1.25, 0.05), o.load || pileA, L/2 - 0.1, 0.37, 0, g);
    // return idlers
    for(let x=1.0; x<L-0.5; x+=2.6){ const r = add(cyl(0.05,0.05,W,8), roller, x, -0.45, 0, g); r.rotation.x = Math.PI/2; }
    add(box(L, 0.02, W*0.9, 0.005), belt, L/2, -0.5, 0, g);
    // walkway, brackets, handrail
    const wz = walk*(hw + 0.42);
    add(box(L, 0.05, 0.7, 0.01), galvD, L/2, -0.06, wz, g);
    for(let i=0;i<=n;i++){
      const x = i*P;
      add(box(0.06, 0.06, 0.8, 0.01), plantS, x, -0.12, walk*(hw+0.38), g);
      add(box(0.05, 1.0, 0.05, 0.01), safety, x, 0.45, walk*(hw+0.75), g);
    }
    add(box(L, 0.05, 0.05, 0.01), safety, L/2, 0.95, walk*(hw+0.75), g);
    add(box(L, 0.04, 0.04, 0.01), safety, L/2, 0.5, walk*(hw+0.75), g);
    add(box(L, 0.1, 0.02, 0.005), safety, L/2, 0.0, walk*(hw+0.76), g);
    // tail pulley + guard
    const tp = add(cyl(0.3,0.3,W+0.1,12), plantD, -0.1, 0.0, 0, g); tp.rotation.x = Math.PI/2;
    for(const s of [-1,1]) add(box(0.9, 0.7, 0.04, 0.01), safety, -0.05, -0.05, s*(hw+0.07), g);
    // head pulley, hood, drive
    const hp = add(cyl(0.38,0.38,W+0.1,14), plantD, L, 0.0, 0, g); hp.rotation.x = Math.PI/2;
    add(box(1.4, 1.0, hw*2+0.1, 0.04), o.hood || plantS, L-0.35, 0.35, 0, g);
    const dz2 = -walk*(hw + 0.3);
    add(box(0.7, 0.55, 0.5, 0.04), plantD, L-0.3, -0.05, dz2, g);           // gear reducer
    const mo = add(cyl(0.2,0.2,0.75,10), M(0x2c5a8a), L-0.95, -0.05, dz2 - 0.05, g); mo.rotation.z = Math.PI/2;
    add(box(0.5, 0.06, 0.6, 0.01), plantS, L-0.6, -0.35, dz2, g);           // drive base
    return C;
  }
  // support bent under a conveyor at distance s along it
  function bent(C, s, opts={}){
    const pts = [-1,1].map(k => C.world(s, -C.T, k*C.hw));
    pts.forEach(p => {
      add(box(0.22, p[1]-G, 0.22, 0.02), plantS, p[0], G + (p[1]-G)/2, p[2]);
      add(box(0.6, 0.25, 0.6, 0.03), concrete, p[0], G + 0.125, p[2]);
      add(box(0.4, 0.04, 0.4, 0.01), plantD, p[0], G + 0.27, p[2]);
    });
    bar(pts[0], pts[1], 0.16, 0.16, plantS);
    const h = pts[0][1] - G;
    if(h > 1.6){
      const lo = G + 0.4, hi = pts[0][1] - 0.2;
      bar([pts[0][0], lo, pts[0][2]], [pts[1][0], hi, pts[1][2]], 0.06, 0.06, plantS);
      bar([pts[1][0], lo, pts[1][2]], [pts[0][0], hi, pts[0][2]], 0.06, 0.06, plantS);
      bar([pts[0][0], lo, pts[0][2]], [pts[1][0], lo, pts[1][2]], 0.1, 0.1, plantS);
    }
  }
  // four-legged head tower between s0 and s1
  function tower(C, s0, s1){
    const legs = [];
    for(const s of [s0, s1]) for(const k of [-1,1]) legs.push(C.world(s, -C.T, k*(C.hw+0.05)));
    const yTop = Math.min(...legs.map(p => p[1]));
    const xs = [Math.min(legs[0][0], legs[2][0]), Math.max(legs[0][0], legs[2][0])];
    legs.forEach(p => {
      add(box(0.26, p[1]-G, 0.26, 0.02), plantS, p[0], G + (p[1]-G)/2, p[2]);
      add(box(0.7, 0.3, 0.7, 0.03), concrete, p[0], G + 0.15, p[2]);
    });
    const z0 = legs[0][2], z1 = legs[1][2];
    for(let y = G + 2.6; y < yTop - 0.4; y += 2.6){
      bar([xs[0], y, z0], [xs[1], y, z0], 0.12, 0.12, plantS);
      bar([xs[0], y, z1], [xs[1], y, z1], 0.12, 0.12, plantS);
      bar([xs[0], y, z0], [xs[0], y, z1], 0.12, 0.12, plantS);
      bar([xs[1], y, z0], [xs[1], y, z1], 0.12, 0.12, plantS);
      const yb = y - 2.6 + 0.15;
      for(const z of [z0, z1]){
        bar([xs[0], yb, z], [xs[1], y, z], 0.06, 0.06, plantS);
      }
      bar([xs[0], yb, z0], [xs[0], y, z1], 0.06, 0.06, plantS);
      bar([xs[1], yb, z1], [xs[1], y, z0], 0.06, 0.06, plantS);
    }
    return {xs, z0, z1, yTop};
  }

  // ======================================================================
  // PRIMARY JAW CRUSHER fed by a dump hopper at the first bench
  // ======================================================================
  const CZ = -11.8, CX = -5.0;
  {
    const dY = G + 2.0; // deck
    // steel frame: six legs + beams
    for(const x of [-6.9, -5.0, -3.0]) for(const z of [CZ-1.9, CZ+1.9]){
      add(box(0.3, dY-G, 0.3, 0.02), plantS, x, G + (dY-G)/2, z);
      add(box(0.7, 0.25, 0.7, 0.03), concrete, x, G + 0.125, z);
    }
    for(const z of [CZ-1.9, CZ+1.9]) add(box(4.3, 0.35, 0.3, 0.03), plantS, -4.95, dY - 0.17, z);
    for(const x of [-6.9, -5.0, -3.0]) add(box(0.3, 0.35, 3.9, 0.03), plantS, x, dY - 0.17, CZ);
    add(box(4.4, 0.08, 4.0, 0.02), galvD, -4.95, dY + 0.04, CZ);
    // X bracing on the long sides
    for(const z of [CZ-1.95, CZ+1.95]){
      bar([-6.9, G+0.3, z], [-5.0, dY-0.35, z], 0.07, 0.07, plantS);
      bar([-3.0, G+0.3, z], [-5.0, dY-0.35, z], 0.07, 0.07, plantS);
    }
    // vibrating grizzly feeder sloping down toward the jaw
    const fd = group(-6.0, dY + 0.55, CZ); fd.rotation.z = -0.12;
    add(box(2.4, 0.7, 1.8, 0.04), plantD, 0, 0, 0, fd);
    for(const s of [-1,1]) add(box(2.2, 0.12, 0.08, 0.02), safety, 0, 0.1, s*0.93, fd);
    for(const s of [-1,1]) for(const x of [-0.8, 0.8]){ const sp = add(cyl(0.12,0.12,0.4,8), steel, x, -0.5, s*0.75, fd); }
    // dump hopper (flared) above the feeder, rear lip on the bench edge
    frustum(rect(-7.1, -5.0, CZ-1.1, CZ+1.1), rect(-8.0, -4.4, CZ-2.0, CZ+2.0), dY + 0.85, G + 3.95, plantS);
    for(const z of [CZ-2.02, CZ+2.02]) add(box(3.4, 0.14, 0.06, 0.02), safety, -6.2, G+3.9, z);
    for(const x of [-6.6, -5.6]) for(const z of [CZ-1.62, CZ+1.62]) {
      const st = add(box(0.1, 1.2, 0.1, 0.02), plantS, x, dY + 0.75, z); st.rotation.x = Math.sign(z-CZ)*-0.6;
    }
    // concrete dump wall / bumper block on the bench
    add(box(0.8, 0.7, 4.8, 0.05), concrete, -8.4, G+3.35, CZ);
    // jaw crusher body with flywheels
    const jx = -3.85, jy = dY + 1.0;
    add(box(1.6, 1.9, 1.8, 0.06), M(0x3c4146), jx, jy + 0.05, CZ);
    frustum(rect(jx-0.8, jx+0.8, CZ-0.9, CZ+0.9), rect(jx-0.7, jx+0.5, CZ-0.8, CZ+0.8), jy+1.0, jy+1.35, M(0x3c4146));
    for(const s of [-1,1]){
      const fw = add(cyl(0.95,0.95,0.22,18), plantD, jx-0.1, jy+0.35, CZ + s*1.05); fw.rotation.x = Math.PI/2;
      const hb = add(cyl(0.2,0.2,0.3,10), steel, jx-0.1, jy+0.35, CZ + s*1.2); hb.rotation.x = Math.PI/2;
      for(let k=0;k<4;k++){ const sp = add(box(1.7, 0.1, 0.06, 0.01), plantD, jx-0.1, jy+0.35, CZ + s*1.12); sp.rotation.z = k*Math.PI/4; }
      add(box(1.5, 0.18, 0.12, 0.02), guardY, jx-0.1, jy-0.62, CZ + s*1.0);
    }
    // motor on a pivot base with belt guard
    add(box(1.0, 0.2, 0.9, 0.03), plantS, jx+1.25, dY + 0.18, CZ + 1.2);
    const mt = add(cyl(0.32,0.32,0.9,12), M(0x2c5a8a), jx+1.25, dY + 0.65, CZ + 1.2); mt.rotation.x = Math.PI/2;
    frustum(rect(jx-0.3, jx+1.6, CZ+1.42, CZ+1.62), rect(jx-0.3, jx+1.6, CZ+1.42, CZ+1.62), dY+0.25, dY+1.55, guardY);
    // discharge chute under the jaw down onto the conveyor tail
    frustum(rect(jx-0.6, jx+0.6, CZ-0.55, CZ+0.55), rect(jx-0.7, jx+0.7, CZ-0.7, CZ+0.7), G+1.1, dY, plantD);
    // access stair + platform rail on the deck
    for(const z of [CZ-1.95, CZ+1.95]) for(const x of [-7.05, -2.85]) add(box(0.05, 1.05, 0.05, 0.01), safety, x, dY + 0.6, z);
    for(const z of [CZ-1.95, CZ+1.95]) add(box(4.2, 0.05, 0.05, 0.01), safety, -4.95, dY + 1.1, z);
    for(const x of [-2.85]) add(box(0.05, 0.05, 3.9, 0.01), safety, x, dY + 1.1, CZ);
    const stg = group(-2.0, 0, CZ + 2.5);
    for(const s of [-1,1]) bar([1.6, G, s*0.4], [-0.95, dY, s*0.4], 0.06, 0.22, plantS, stg);
    for(let i=1;i<9;i++){ const t = i/9; add(box(0.25, 0.04, 0.8, 0.01), galvD, 1.6 - 2.55*t, G + dY*t - 0.05, 0, stg); }
    for(const s of [-1,1]) bar([1.6, G+1.0, s*0.42], [-0.95, dY+1.0, s*0.42], 0.05, 0.05, safety, stg);
    for(const s of [-1,1]) add(box(0.05, 1.0, 0.05, 0.01), safety, 1.55, G+0.5, s*0.42, stg);
    // control cab on the deck
    add(box(1.3, 1.5, 1.3, 0.05), white, -6.2, dY + 0.85, CZ + 2.55);
    add(box(1.4, 0.12, 1.4, 0.03), plantD, -6.2, dY + 1.66, CZ + 2.55);
    add(box(0.9, 0.6, 0.05, 0.01), glass, -6.2, dY + 1.1, CZ + 3.22);
    add(box(0.05, 0.6, 0.9, 0.01), glass, -5.53, dY + 1.1, CZ + 2.55);
    add(box(1.6, 0.25, 1.6, 0.03), plantS, -6.2, dY - 0.05, CZ + 2.55);
    for(const x of [-6.85, -5.55]) add(box(0.18, dY - G, 0.18, 0.02), plantS, x, G + (dY-G)/2, CZ + 3.2);
    const ac = add(box(0.5, 0.4, 0.4, 0.02), offW, -6.95, dY + 1.2, CZ + 2.55);
  }

  // ======================================================================
  // MAIN CONVEYOR C1: crusher → 12 m head over stockpile A
  // ======================================================================
  const C1 = conveyor({x0:-3.9, y0:G+0.95, z0:CZ, x1:13.6, y1:G+12.0, z1:CZ, W:1.0, walk:1, hood:plantS});
  [3.5, 7.2, 10.9, 14.6].forEach(s => bent(C1, s));
  const tw = tower(C1, C1.L - 2.0, C1.L - 0.6);
  // head hood carries the team band on both sides (tallest element)
  for(const s of [-1,1]){
    add(box(1.2, 0.3, 0.03, 0.01), team, C1.L-0.35, 0.45, s*(C1.hw+0.08), C1.g);
  }
  // discharge chute + falling stream + stockpile A
  const hA = C1.world(C1.L + 0.15, -0.2, 0);
  add(box(0.9, 1.3, 1.0, 0.04), plantD, hA[0] + 0.1, hA[1] - 0.45, CZ);
  const pA = {x: 14.6, z: CZ, r: 4.7, h: 5.4};
  cone(pA.r, pA.h, pileA, pA.x, pA.z, 16).scale.x = 1.15;
  rod([hA[0]+0.2, hA[1]-1.1, CZ], [pA.x-0.15, G+pA.h-0.25, CZ], 0.22, pileA, root, 6);

  // ======================================================================
  // PORTABLE SCREEN PLANT + stacker C2 → stockpile B
  // ======================================================================
  const SZ = -3.45;
  {
    // chassis on tandem axles with a gooseneck and landing legs
    for(const s of [-1,1]) add(box(6.6, 0.4, 0.22, 0.03), plantS, 5.3, G + 1.25, SZ + s*0.85);
    for(const x of [2.4, 4.2, 6.2, 8.2]) add(box(0.2, 0.3, 1.9, 0.02), plantS, x, G + 1.25, SZ);
    for(const x of [2.9, 4.1]) for(const s of [-1,1]){
      const w = add(cyl(0.55,0.55,0.42,14), rubber, x, G + 0.55, SZ + s*1.15); w.rotation.x = Math.PI/2;
      const h = add(cyl(0.3,0.3,0.44,10), plantD, x, G + 0.55, SZ + s*1.15); h.rotation.x = Math.PI/2;
      add(box(0.12, 0.5, 0.12, 0.02), plantD, x, G + 0.9, SZ + s*0.92);
    }
    for(const s of [-1,1]){ add(box(0.18, 1.0, 0.18, 0.02), plantD, 7.9, G + 0.55, SZ + s*0.7); add(box(0.4, 0.08, 0.4, 0.01), plantD, 7.9, G + 0.05, SZ + s*0.7); }
    // feed hopper at the rear (loader side)
    frustum(rect(2.0, 3.6, SZ-0.8, SZ+0.8), rect(1.5, 3.9, SZ-1.3, SZ+1.3), G+1.45, G+3.0, plantS);
    for(const z of [SZ-1.32, SZ+1.32]) add(box(2.4, 0.16, 0.05, 0.02), safety, 2.7, G+2.95, z);
    // inclined two-deck screen box on spring mounts
    const sc = group(5.5, G + 2.55, SZ); sc.rotation.z = -0.2;
    add(box(3.4, 0.9, 1.8, 0.05), plantS, 0, 0, 0, sc);
    for(const s of [-1,1]){
      add(box(3.3, 0.14, 0.06, 0.02), safety, 0, 0.2, s*0.92, sc);
      for(const x of [-1.2, -0.4, 0.4, 1.2]) add(box(0.06, 0.8, 0.04, 0.01), plantD, x, 0, s*0.92, sc);
      for(const x of [-1.4, 1.4]) add(cyl(0.13,0.13,0.45,8), steel, x, -0.6, s*0.75, sc);
    }
    add(box(0.7, 0.5, 0.6, 0.03), plantD, 0, 0.6, 0, sc);   // vibrator drive
    // engine/power unit under the hopper side
    add(box(1.5, 0.95, 1.6, 0.05), safety, 7.15, G + 1.95, SZ);
    add(box(0.8, 0.06, 1.0, 0.01), dark, 7.15, G + 2.44, SZ);
    rod([7.5, G+2.4, SZ+0.4], [7.5, G+3.0, SZ+0.4], 0.07, dark);
  }
  const C2 = conveyor({x0:8.6, y0:G+1.15, z0:SZ, x1:15.4, y1:G+6.4, z1:SZ, W:0.8, walk:-1, load:pileB, T:0.6});
  [2.6, 5.6].forEach(s => bent(C2, s));
  const hB = C2.world(C2.L + 0.15, -0.2, 0);
  add(box(0.75, 1.0, 0.8, 0.04), plantD, hB[0] + 0.1, hB[1] - 0.35, SZ);
  const pB = {x: 17.1, z: SZ, r: 3.9, h: 4.2};
  cone(pB.r, pB.h, pileB, pB.x, pB.z, 14);
  rod([hB[0]+0.2, hB[1]-0.85, SZ], [pB.x-0.1, G+pB.h-0.2, SZ], 0.17, pileB, root, 6);
  // side conveyor for oversize → small pile C
  const C3 = conveyor({x0:6.2, y0:G+1.5, z0:SZ-1.1, x1:6.2, y1:G+3.4, z1:SZ-4.6, W:0.6, walk:1, load:pileC, T:0.45});
  bent(C3, 2.4);
  const hC = C3.world(C3.L + 0.1, -0.2, 0);
  cone(1.7, 1.9, pileC, 6.2, SZ-5.4, 12);
  rod([hC[0], hC[1]-0.2, hC[2]], [6.2, G+1.75, SZ-5.3], 0.13, pileC, root, 6);

  // muck pile of blasted rock at the face toe
  for(let i=0;i<26;i++){
    const x = -7.3 + rnd()*2.6, z = -6.8 + rnd()*7.6, r = 0.35 + rnd()*0.55;
    blob(r, [rockA, rockB, rockC][i%3], x, G + r*0.55 + Math.max(0, (-x-5.2))*0.5, z, 1.2, 0.8, 1.1);
  }
  frustum(rect(-7.2, -5.4, -6.6, 0.8), rect(-7.4, -6.6, -6.0, 0.2), G, G+1.4, rockC);

  // ======================================================================
  // MAINTENANCE SHOP — pre-engineered steel building, ridge along X
  // ======================================================================
  const SH = {x0:-1.0, x1:11.0, z0:9.3, z1:16.0, eave:G+0.2+5.4, rise:1.0};
  {
    const {x0,x1,z0,z1,eave,rise} = SH, xc=(x0+x1)/2, zc=(z0+z1)/2, Lx=x1-x0, Dz=z1-z0, fy=G+0.2;
    add(box(Lx+0.5, 0.2, Dz+0.5, 0.03), concrete, xc, G+0.1, zc);                 // slab
    add(box(Lx, 1.1, Dz, 0.03), sideBrn, xc, fy+0.55, zc);                         // wainscot
    add(box(Lx-0.04, eave-fy-1.1, Dz-0.04, 0.03), sideTan, xc, fy+1.1+(eave-fy-1.1)/2, zc);
    add(box(Lx+0.04, 0.08, Dz+0.04, 0.01), trimBrn, xc, fy+1.12, zc);              // wainscot cap trim
    // gable triangles
    const gab = (x, mat, thick=0.06) => {
      const s = new THREE.Shape([new THREE.Vector2(-Dz/2,0), new THREE.Vector2(Dz/2,0), new THREE.Vector2(0,rise)]);
      const g = new THREE.ExtrudeGeometry(s, {depth:thick, bevelEnabled:false}); g.rotateY(Math.PI/2); g.translate(0,0,0);
      return add(g, mat, x, eave, zc);
    };
    gab(x0+0.02, sideTan, Lx-0.04); 
    // roof slabs with standing-seam ribs
    const phi = Math.atan2(rise, Dz/2), sl = Math.hypot(rise, Dz/2) + 0.4;
    for(const s of [-1,1]){
      const rg = group(xc, eave + rise - (sl/2)*Math.sin(phi) + 0.08, zc + s*(sl/2)*Math.cos(phi));
      rg.rotation.x = s*phi;
      add(box(Lx+0.6, 0.12, sl, 0.02), roofG, 0, 0, 0, rg);
      for(let x = -Lx/2; x <= Lx/2 + 0.01; x += 0.6) add(box(0.05, 0.06, sl-0.05, 0.01), roofG, x, 0.08, 0, rg);
      add(box(Lx+0.6, 0.14, 0.12, 0.02), trimBrn, 0, -0.04, s*(sl/2), rg);        // eave fascia
      // gutter + downspouts
      const ge = [xc, eave - 0.08 - 0.2*0, zc + s*(Dz/2 + 0.32)];
    }
    add(box(Lx+0.6, 0.14, 0.4, 0.02), trimBrn, xc, eave + rise + 0.12, zc);        // ridge cap
    for(const s of [-1,1]){
      const gz = zc + s*(Dz/2 + 0.36);
      add(box(Lx+0.5, 0.16, 0.16, 0.02), trimBrn, xc, eave - 0.05, gz);
      for(const x of [x0+0.15, x1-0.15]){
        add(box(0.12, eave-fy-0.1, 0.12, 0.02), trimBrn, x, fy + (eave-fy)/2 - 0.05, gz);
        add(box(0.12, 0.12, 0.3, 0.02), trimBrn, x, fy + 0.1, gz - s*0.1);
      }
      // team fascia band (segmented) along both long walls
      for(let k=0;k<5;k++) add(box(1.9, 0.38, 0.04, 0.01), team, x0 + 1.2 + k*2.4, eave - 0.45, zc + s*(Dz/2+0.02));
      // corrugation ribs on the long walls
      for(let x = x0+0.3; x < x1-0.2; x += 0.5){
        if(s < 0 && ((x > 0.3 && x < 4.6) || (x > 5.8 && x < 10.1) )) { add(box(0.05, eave-fy-5.1-0.0+0.0+0.4, 0.04, 0.005), sideTan, x, eave-0.4-0.2, zc + s*(Dz/2+0.02)); continue; }
        add(box(0.05, eave-fy-1.25, 0.04, 0.005), sideTan, x, fy+1.2+(eave-fy-1.25)/2, zc + s*(Dz/2+0.02));
      }
    }
    // ribs on the gable ends + louvres / exhaust fan
    for(const xs of [-1,1]){
      const xw = xs<0 ? x0 : x1;
      for(let z = z0+0.35; z < z1-0.2; z += 0.5) add(box(0.04, eave-fy-1.25, 0.05, 0.005), sideTan, xw + xs*0.02, fy+1.2+(eave-fy-1.25)/2, z);
      add(box(0.12, 0.8, 0.8, 0.02), plantD, xw + xs*0.06, eave - 0.2, zc);
      for(let k=0;k<4;k++) add(box(0.04, 0.05, 0.7, 0.005), steel, xw + xs*0.13, eave - 0.5 + k*0.2, zc);
    }
    // two overhead doors on the road side (−Z) with jambs, header and bollards
    for(const dx of [2.45, 8.0]){
      const dzF = z0 - 0.04;
      add(box(4.2, 4.6, 0.06, 0.01), doorW, dx, fy + 2.3, dzF);
      for(let k=1;k<8;k++) add(box(4.15, 0.04, 0.03, 0.005), trimBrn, dx, fy + k*0.575, dzF - 0.04);
      add(box(1.6, 0.35, 0.03, 0.005), glass, dx, fy + 3.3, dzF - 0.05);
      for(const s of [-1,1]){
        add(box(0.18, 4.8, 0.12, 0.02), trimBrn, dx + s*2.18, fy + 2.4, dzF - 0.03);
        add(cyl(0.12,0.12,1.1,10), safety, dx + s*2.5, G + 0.55, z0 - 0.4);
        add(cyl(0.13,0.13,0.06,10), safety, dx + s*2.5, G + 1.12, z0 - 0.4);
      }
      add(box(4.6, 0.25, 0.14, 0.02), trimBrn, dx, fy + 4.75, dzF - 0.03);
      add(box(0.7, 0.4, 0.3, 0.03), plantD, dx, fy + 5.05, dzF - 0.12);                   // opener housing / wall pack
      add(box(0.3, 0.2, 0.2, 0.02), dark, dx, eave - 0.85, dzF - 0.12);
      add(box(0.22, 0.06, 0.12, 0.01), lamp, dx, eave - 0.96, dzF - 0.16);
    }
    // man door + canopy at the front-right corner
    add(box(1.0, 2.15, 0.06, 0.01), sideBrn, x1 - 0.9, fy + 1.08, z0 - 0.04);
    add(box(0.06, 0.06, 0.04, 0.01), steel, x1 - 0.55, fy + 1.05, z0 - 0.09);
    add(box(1.5, 0.08, 0.9, 0.02), trimBrn, x1 - 0.9, fy + 2.5, z0 - 0.45);
    for(const s of [-1,1]) bar([x1-0.9+s*0.6, fy+2.46, z0-0.86], [x1-0.9+s*0.6, fy+3.2, z0-0.02], 0.04, 0.04, steel);
    // windows: rear wall row and front gable office windows
    const win = (x, y, z, w, h, axis) => {
      if(axis === 'z'){ add(box(w+0.16, h+0.16, 0.06, 0.01), white, x, y, z); add(box(w, h, 0.05, 0.005), glass, x, y, z + Math.sign(z-zc)*0.03); add(box(w+0.25, 0.06, 0.16, 0.01), white, x, y - h/2 - 0.1, z + Math.sign(z-zc)*0.05); add(box(0.04, h, 0.04, 0.005), white, x, y, z + Math.sign(z-zc)*0.05); }
      else { add(box(0.06, h+0.16, w+0.16, 0.01), white, x, y, z); add(box(0.05, h, w, 0.005), glass, x + Math.sign(x-xc)*0.03, y, z); add(box(0.16, 0.06, w+0.25, 0.01), white, x + Math.sign(x-xc)*0.05, y - h/2 - 0.1, z); add(box(0.04, h, 0.04, 0.005), white, x + Math.sign(x-xc)*0.05, y, z); }
    };
    for(const x of [1.0, 4.0, 7.0, 10.0]) win(x, fy + 3.2, z1 + 0.03, 1.4, 1.0, 'z');
    for(const z of [11.0, 14.6]) win(x1 + 0.03, fy + 2.0, z, 1.3, 1.0, 'x');
    // roof turbine vents along the ridge
    for(const x of [1.5, 5.0, 8.5]){
      add(cyl(0.2,0.2,0.4,10), galv, x, eave + rise + 0.35, zc);
      add(new THREE.SphereGeometry(0.33, 10, 6), galv, x, eave + rise + 0.65, zc);
    }
    // wall-pack lights on the rear and gable
    for(const x of [2.5, 8.5]){ add(box(0.3, 0.2, 0.2, 0.02), dark, x, eave - 0.8, z1 + 0.12); add(box(0.22, 0.05, 0.12, 0.01), lamp, x, eave - 0.92, z1 + 0.16); }
    // air compressor & dumpster, porta-john, stacked haul-truck tyres
    add(box(1.6, 0.9, 0.8, 0.04), M(0x3d6e9e), x0 - 0.75, G + 0.45 + 0.2, 10.6);
    add(cyl(0.38,0.38,1.4,12), M(0x3d6e9e), x0 - 0.75, G + 1.2 + 0.2, 10.6).rotation.z = Math.PI/2;
    add(box(0.18, 0.6, 0.18, 0.02), steel, x0 - 0.3, G + 1.3 + 0.2, 10.75);
  }

  // ======================================================================
  // SITE OFFICE TRAILER on blocks, stairs and landing
  // ======================================================================
  const OF = {x0:12.6, x1:20.6, z0:12.8, z1:16.0, f:G+0.8, h:2.7};
  {
    const {x0,x1,z0,z1,f,h} = OF, xc=(x0+x1)/2, zc=(z0+z1)/2, Lx=x1-x0, Dz=z1-z0;
    add(box(Lx, h, Dz, 0.04), white, xc, f + h/2, zc);
    add(box(Lx-0.1, f-G, Dz-0.1, 0.02), skirt, xc, G + (f-G)/2, zc);
    for(let x = x0+0.3; x < x1; x += 0.6) add(box(0.04, f-G-0.05, 0.03, 0.005), conc2, x, G + (f-G)/2, z0 + 0.04);
    add(box(Lx+0.2, 0.14, Dz+0.2, 0.02), offW, xc, f + h + 0.07, zc);                  // roof deck/fascia
    add(box(Lx-0.4, 0.06, Dz-0.4, 0.01), M(0xd0cfc8), xc, f + h + 0.17, zc);           // membrane
    // horizontal siding lines on the long faces
    for(const s of [-1,1]) for(let y = f + 0.3; y < f + h - 0.1; y += 0.3) add(box(Lx-0.02, 0.025, 0.02, 0.005), offW, xc, y, zc + s*(Dz/2+0.005));
    for(const s of [-1,1]) for(const x of [x0+0.02, x1-0.02]) add(box(0.1, h, 0.1, 0.01), offW, x, f + h/2, zc + s*(Dz/2-0.03));
    // windows with trim
    const w2 = (x, z, s) => { add(box(1.3, 1.0, 0.05, 0.01), offW, x, f + 1.6, z + s*0.03); add(box(1.1, 0.8, 0.04, 0.005), glass, x, f + 1.6, z + s*0.05); add(box(1.35, 0.06, 0.12, 0.01), offW, x, f + 1.05, z + s*0.07); };
    for(const x of [15.8, 18.0, 19.8]) w2(x, z0, -1);
    for(const x of [13.6, 16.6, 19.4]) w2(x, z1, 1);
    for(const s of [-1,1]){ const xx = s<0 ? x0 : x1; add(box(0.05, 1.0, 1.3, 0.01), offW, xx + s*0.03, f + 1.6, zc); add(box(0.04, 0.8, 1.1, 0.005), glass, xx + s*0.05, f + 1.6, zc); }
    // door + window AC unit + light
    add(box(0.95, 2.1, 0.05, 0.01), M(0x8b8f93), 13.9, f + 1.05, z0 - 0.03);
    add(box(0.05, 0.08, 0.05, 0.01), steel, 14.25, f + 1.0, z0 - 0.07);
    add(box(0.25, 0.2, 0.15, 0.02), dark, 13.9, f + 2.35, z0 - 0.08);
    add(box(0.6, 0.5, 0.75, 0.02), offW, x1 + 0.3, f + 0.9, 14.9);
    for(let k=0;k<4;k++) add(box(0.02, 0.03, 0.6, 0.005), steel, x1 + 0.61, f + 0.75 + k*0.1, 14.9);
    // stairs + landing with railings
    add(box(1.6, 0.08, 1.2, 0.02), galvD, 13.9, f - 0.04, z0 - 0.6);
    for(const x of [13.15, 14.65]) for(const z of [z0-0.05, z0-1.15]) add(box(0.08, f-G, 0.08, 0.01), galvD, x, G + (f-G)/2, z);
    for(let i=0;i<4;i++) add(box(1.0, 0.05, 0.28, 0.01), galvD, 13.9, G + 0.17 + i*0.17, z0 - 1.35 - i*0.0 - (3-i)*0.27);
    for(const s of [-1,1]) bar([13.9+s*0.52, G+0.05, z0-2.4], [13.9+s*0.52, f-0.05, z0-1.2], 0.05, 0.16, galvD);
    for(const s of [-1,1]){
      bar([13.9+s*0.58, G+0.95, z0-2.4], [13.9+s*0.58, f+0.95, z0-1.2], 0.04, 0.04, galv);
      add(box(0.04, 0.95, 0.04, 0.005), galv, 13.9+s*0.58, G+0.48, z0-2.4);
      add(box(0.04, 0.95, 0.04, 0.005), galv, 13.9+s*0.78, f+0.48, z0-1.15);
    }
    add(box(0.04, 0.04, 1.15, 0.005), galv, 14.68, f+0.95, z0-0.6);
    add(box(0.04, 0.04, 1.15, 0.005), galv, 13.12, f+0.95, z0-0.6);
    // concrete block piers visible under the skirt edges
    for(const x of [x0+0.6, xc, x1-0.6]) add(box(0.4, 0.2, 0.4, 0.02), conc2, x, G + 0.1, z0 + 0.1);
  }

  // ======================================================================
  // DIESEL TANK in a containment basin
  // ======================================================================
  {
    const x0=17.7, x1=21.3, z0=9.3, z1=11.8, xc=(x0+x1)/2, zc=(z0+z1)/2;
    add(box(x1-x0, 0.15, z1-z0, 0.02), concrete, xc, G + 0.075, zc);
    for(const s of [-1,1]){ add(box(x1-x0, 0.55, 0.15, 0.02), concrete, xc, G + 0.3, zc + s*((z1-z0)/2-0.075)); add(box(0.15, 0.55, z1-z0-0.3, 0.02), concrete, xc + s*((x1-x0)/2-0.075), G + 0.3, zc); }
    for(const x of [xc-0.95, xc+0.95]) frustum(rect(x-0.25, x+0.25, zc-0.8, zc+0.8), rect(x-0.2, x+0.2, zc-0.7, zc+0.7), G+0.15, G+0.6, conc2);
    const tk = add(cyl(0.85,0.85,3.0,16), tankW, xc, G + 1.4, zc); tk.rotation.z = Math.PI/2;
    for(const s of [-1,1]){ const e = add(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI*2, 0, Math.PI/2), tankW, xc + s*1.5, G + 1.4, zc); e.rotation.z = -s*Math.PI/2; e.scale.y = 0.25; }
    for(const x of [xc-0.95, xc+0.95]) add(box(0.12, 0.35, 1.5, 0.01), steel, x, G + 0.7, zc);   // straps
    add(box(1.4, 0.5, 0.04, 0.01), red, xc, G + 1.5, zc - 0.86);                                // hazard sign blank
    add(box(0.6, 0.12, 0.03, 0.005), white, xc, G + 1.5, zc - 0.89);
    rod([xc+0.8, G+2.2, zc], [xc+0.8, G+3.2, zc], 0.05, galv); add(cyl(0.1,0.1,0.12,8), galv, xc+0.8, G+3.25, zc);
    add(cyl(0.12,0.12,0.2,8), galv, xc-0.6, G+2.3, zc); add(box(0.3, 0.2, 0.3, 0.02), galv, xc, G + 2.3, zc + 0.2);
    // dispenser island with hose
    add(box(0.6, 0.2, 0.6, 0.02), concrete, x0 - 0.5, G + 0.1, zc - 0.5);
    add(box(0.45, 1.4, 0.35, 0.03), white, x0 - 0.5, G + 0.9, zc - 0.5);
    add(box(0.47, 0.25, 0.37, 0.02), red, x0 - 0.5, G + 1.4, zc - 0.5);
    add(box(0.3, 0.2, 0.05, 0.01), dark, x0 - 0.5, G + 1.05, zc - 0.7);
    rod([x0-0.5, G+1.2, zc-0.32], [x0, G+0.6, zc-0.2], 0.03, dark); rod([x0, G+0.6, zc-0.2], [x0+0.25, G+1.3, zc-0.4], 0.03, dark);
    rod([x0-0.5, G+0.4, zc-0.32], [x0+0.3, G+0.4, zc-0.32], 0.04, dark);
    for(const [x,z] of [[x0-0.25,z0-0.25],[x0-0.25,z1+0.25],[x0-1.0,zc-1.1]]){ add(cyl(0.1,0.1,1.0,10), safety, x, G+0.5, z); }
    // ladder to the tank top
    for(const s of [-1,1]) rod([xc-0.3+s*0.2, G+0.15, zc+1.05], [xc-0.3+s*0.2, G+2.3, zc+0.5], 0.025, galv);
    for(let k=1;k<6;k++){ const t=k/6; rod([xc-0.5, G+0.15+2.15*t, zc+1.05-0.55*t], [xc-0.1, G+0.15+2.15*t, zc+1.05-0.55*t], 0.02, galv); }
  }

  // ======================================================================
  // VEHICLES
  // ======================================================================
  function tyre(gp, x, y, z, r, w, rim, lugs){
    const t = add(cyl(r, r, w, 18), rubber, x, y, z, gp); t.rotation.x = Math.PI/2;
    const h = add(cyl(r*0.58, r*0.58, w+0.03, 14), rim, x, y, z, gp); h.rotation.x = Math.PI/2;
    const c = add(cyl(r*0.2, r*0.2, w+0.08, 8), steel, x, y, z, gp); c.rotation.x = Math.PI/2;
    for(let k=0;k<lugs;k++){
      const a = k/lugs*Math.PI*2;
      const l = add(box(r*0.28, 0.1, w*0.9, 0.01), rubber, x + Math.cos(a)*r, y + Math.sin(a)*r, z, gp);
      l.rotation.z = a + Math.PI/2; l.rotation.y = (k%2 ? 0.25 : -0.25);
    }
  }
  // ---- rigid-frame haul truck on the haul road, loaded, heading to the crusher (−X) ----
  {
    const T = group(8.3, G, 4.75); T.rotation.y = Math.PI;
    for(const s of [-1,1]) add(box(8.0, 0.55, 0.3, 0.03), blk, -0.4, 1.45, s*0.72, T);
    // axles + tyres (front singles, rear duals)
    const rA = add(cyl(0.32,0.32,3.6,10), blk, -2.0, 1.15, 0, T); rA.rotation.x = Math.PI/2;
    add(box(0.9, 0.9, 1.0, 0.05), blk, -2.0, 1.15, 0, T);
    const fA = add(cyl(0.22,0.22,3.4,10), blk, 2.9, 1.15, 0, T); fA.rotation.x = Math.PI/2;
    for(const s of [-1,1]){
      tyre(T, 2.9, 1.15, s*2.12, 1.15, 0.85, yellow, 20);
      tyre(T, -2.0, 1.15, s*2.17, 1.15, 0.82, yellow, 20);
      tyre(T, -2.0, 1.15, s*1.30, 1.15, 0.82, yellow, 12);
      // front suspension struts
      rod([2.9, 1.3, s*1.5], [2.5, 2.5, s*1.0], 0.13, steel, T);
      // fuel / hydraulic tanks between the axles
      add(box(1.6, 0.85, 0.5, 0.05), yellow, 0.6, 1.55, s*1.05, T);
    }
    // engine module, radiator, upper deck, cab
    add(box(1.7, 1.5, 2.0, 0.06), yellow, 3.15, 2.2, 0, T);
    add(box(0.08, 1.1, 1.6, 0.02), blk, 4.02, 2.2, 0, T);
    for(let k=0;k<6;k++) add(box(0.04, 0.05, 1.55, 0.005), steel, 4.06, 1.75 + k*0.18, 0, T);
    add(box(0.5, 0.5, 4.6, 0.04), yellow, 4.0, 1.05, 0, T);                           // bumper
    for(const s of [-1,1]){ add(box(0.06, 0.18, 0.4, 0.01), lamp, 4.27, 1.15, s*1.6, T); add(box(0.06, 0.16, 0.32, 0.01), lamp, 4.1, 3.25, s*1.9, T); }
    add(box(1.7, 0.14, 5.0, 0.03), yellow, 3.2, 3.02, 0, T);                          // upper deck
    for(const s of [-1,1]) for(const x of [2.5, 3.4, 4.0]) add(box(0.04, 0.85, 0.04, 0.005), safety, x, 3.5, s*2.45, T);
    for(const s of [-1,1]) add(box(1.55, 0.04, 0.04, 0.005), safety, 3.25, 3.92, s*2.45, T);
    add(box(0.04, 0.04, 2.0, 0.005), safety, 4.02, 3.92, 1.4, T);
    // diagonal access stair across the front
    bar([4.25, 0.75, 2.2], [4.15, 3.0, 0.2], 0.5, 0.08, blk, T);
    for(let k=0;k<6;k++){ const t=(k+0.5)/6; add(box(0.5, 0.04, 0.3, 0.005), galvD, 4.22, 0.8 + 2.2*t, 2.2 - 2.0*t, T); }
    bar([4.45, 1.6, 2.3], [4.4, 3.9, 0.4], 0.04, 0.04, safety, T);
    // cab on the left
    add(box(1.5, 1.8, 1.55, 0.05), yellow, 3.25, 3.99, -1.55, T);
    add(box(0.05, 1.0, 1.35, 0.01), glass, 4.01, 4.3, -1.55, T);
    add(box(1.2, 0.9, 0.05, 0.01), glass, 3.25, 4.3, -2.34, T);
    add(box(1.2, 0.9, 0.05, 0.01), glass, 3.25, 4.3, -0.76, T);
    for(const s of [-1,1]){ rod([3.9, 3.5, s*2.5], [4.5, 3.9, s*2.6], 0.03, blk, T); add(box(0.08, 0.5, 0.3, 0.01), blk, 4.5, 3.9, s*2.62, T); }
    // exhaust stacks
    for(const s of [-1,1]) rod([2.45, 3.05, s*0.6], [2.45, 3.9, s*0.6], 0.1, dark, T);
    // dump body with canopy, side ribs and load of rock
    extrude([[-4.9,2.6],[-4.5,1.95],[2.0,1.95],[2.35,2.25],[2.35,4.25],[4.35,4.55],[4.35,4.72],[2.0,4.6],[-4.9,3.95]], 5.0, yellow, 0, T, 0.06);
    for(const s of [-1,1]){
      for(const x of [-4.0, -2.9, -1.8, -0.7, 0.4, 1.5]) add(box(0.18, 1.7, 0.12, 0.02), yelD, x, 3.0, s*2.53, T);
      add(box(7.1, 0.2, 0.16, 0.02), yelD, -1.25, 3.95, s*2.53, T);
      add(box(0.2, 0.7, 0.2, 0.02), blk, -4.6, 2.2, s*2.2, T);
      add(box(0.06, 0.22, 0.2, 0.01), redL, -4.95, 2.25, s*1.9, T);
    }
    for(let k=0;k<5;k++) add(box(0.12, 0.1, 5.0, 0.02), yelD, 2.9 + k*0.35, 4.75, 0, T);   // canopy ribs
    frustum(rect(-4.6, 1.9, -2.3, 2.3), rect(-3.3, 1.0, -1.4, 1.4), 3.9, 4.65, rockB, T);
    for(let i=0;i<14;i++) blob(0.3 + rnd()*0.3, [rockA,rockB,rockC][i%3], -4.0 + rnd()*5.6, 4.15 + rnd()*0.35, -1.8 + rnd()*3.6, 1.1, 0.8, 1, T);
    // hoist cylinders
    for(const s of [-1,1]) rod([1.5, 1.6, s*0.95], [0.6, 2.05, s*0.95], 0.13, steel, T);
  }
  // ---- wheel loader digging at the muck pile (bucket toward −X) ----
  {
    const Ld = group(-1.25, G, -0.35); Ld.rotation.y = Math.PI + 0.12;
    for(const x of [1.65, -1.85]) for(const s of [-1,1]) tyre(Ld, x, 0.85, s*1.12, 0.85, 0.62, yellow, 12);
    for(const x of [1.65, -1.85]){ const a = add(cyl(0.18,0.18,1.7,8), blk, x, 0.85, 0, Ld); a.rotation.x = Math.PI/2; }
    // rear frame / engine hood tapering to the counterweight
    add(box(2.7, 0.7, 1.5, 0.05), yellow, -2.2, 1.25, 0, Ld);
    frustum(rect(-3.7, -1.0, -0.85, 0.85), rect(-3.6, -1.15, -0.7, 0.7), 1.55, 2.45, yellow, Ld);
    add(box(0.55, 1.4, 1.9, 0.06), yellow, -3.85, 1.3, 0, Ld);                      // counterweight
    for(let k=0;k<5;k++) add(box(0.04, 0.06, 1.3, 0.005), blk, -4.14, 1.0 + k*0.2, 0, Ld);
    for(const s of [-1,1]){ add(box(0.06, 0.16, 0.24, 0.01), redL, -4.14, 1.85, s*0.75, Ld); add(box(1.4, 0.08, 0.5, 0.02), yelD, -1.9, 1.75, s*1.15, Ld); }   // lights, fenders
    rod([-1.5, 2.45, 0.35], [-1.5, 3.1, 0.35], 0.07, dark, Ld);
    add(cyl(0.15,0.15,0.35,8), dark, -2.1, 2.62, -0.3, Ld);
    // cab with ROPS and glass
    add(box(1.4, 0.3, 1.6, 0.04), yellow, -0.45, 1.75, 0, Ld);
    add(box(1.3, 1.45, 1.45, 0.05), glass, -0.45, 2.62, 0, Ld);
    for(const x of [-1.08, 0.18]) for(const s of [-1,1]) add(box(0.1, 1.5, 0.1, 0.02), yellow, x, 2.62, s*0.74, Ld);
    add(box(1.55, 0.14, 1.7, 0.03), yellow, -0.45, 3.42, 0, Ld);
    for(const s of [-1,1]) add(box(0.06, 0.12, 0.18, 0.01), lamp, 0.33, 3.32, s*0.6, Ld);
    // articulation + front frame
    add(box(0.8, 0.6, 0.8, 0.04), blk, 0.45, 1.15, 0, Ld);
    add(box(1.9, 0.6, 1.0, 0.04), yellow, 1.55, 1.25, 0, Ld);
    for(const s of [-1,1]) add(box(1.1, 0.08, 0.5, 0.02), yelD, 1.7, 1.75, s*1.12, Ld);
    // lift arms, lift cylinders, tilt linkage
    for(const s of [-1,1]){
      bar([0.75, 2.3, s*0.62], [3.15, 0.75, s*0.62], 0.22, 0.32, yellow, Ld);
      rod([1.0, 1.1, s*0.55], [2.2, 1.55, s*0.65], 0.1, steel, Ld);
    }
    bar([1.6, 2.1, 0], [2.4, 1.5, 0], 0.3, 0.3, yellow, Ld);
    rod([0.85, 2.0, 0], [1.7, 2.35, 0], 0.1, steel, Ld);
    bar([2.4, 1.5, 0], [3.05, 1.2, 0], 0.18, 0.18, yellow, Ld);
    // bucket: side plates, floor, back, cutting edge and teeth, full of rock
    const bk = group(0, 0, 0, Ld);
    for(const s of [-1,1]) extrude([[2.95,1.45],[3.2,0.12],[4.45,0.04],[4.45,0.2],[3.75,1.05],[3.2,1.5]], 0.08, yellow, s*1.55, bk, 0.02);
    bar([3.2, 0.1, 0], [4.45, 0.04, 0], 3.1, 0.1, yellow, bk);
    bar([2.98, 1.45, 0], [3.22, 0.12, 0], 3.1, 0.12, yellow, bk);
    add(box(0.3, 0.06, 3.15, 0.01), steel, 4.45, 0.06, 0, bk);
    for(let k=0;k<8;k++) add(box(0.3, 0.08, 0.12, 0.01), steel, 4.65, 0.06, -1.33 + k*0.38, bk);
    frustum(rect(3.2, 4.3, -1.45, 1.45), rect(3.3, 3.9, -1.0, 1.0), 0.16, 1.0, rockB, bk);
    for(let i=0;i<6;i++) blob(0.22 + rnd()*0.15, [rockA,rockC][i%2], 3.4 + rnd()*0.6, 0.95, -1.0 + rnd()*2.0, 1, 0.8, 1, bk);
  }
  // ---- crew pickup with a buggy whip (team flag) parked by the trailer ----
  function pickup(px, pz, yaw, body, whip){
    const P = group(px, G, pz); P.rotation.y = yaw;
    const white = body;
    for(const x of [1.75, -1.75]) for(const s of [-1,1]) tyre(P, x, 0.4, s*0.86, 0.4, 0.3, galv, 0);
    add(box(5.8, 0.65, 1.95, 0.06), white, 0, 0.85, 0, P);
    frustum(rect(-0.9, 1.0, -0.95, 0.95), rect(-0.85, 0.35, -0.85, 0.85), 1.17, 1.95, white, P);
    add(box(0.05, 0.5, 1.6, 0.01), glass, 0.72, 1.6, 0, P).rotation.z = 0.85;
    for(const s of [-1,1]) add(box(1.1, 0.42, 0.04, 0.01), glass, -0.25, 1.6, s*0.93, P);
    add(box(1.65, 0.68, 1.95, 0.04), white, 1.95, 0.95, 0, P);                       // hood/front
    add(box(0.06, 0.4, 1.3, 0.01), M(0x9a9c9e), 2.9, 0.95, 0, P);                   // grille
    for(const s of [-1,1]){ add(box(0.06, 0.16, 0.35, 0.01), lamp, 2.88, 1.08, s*0.75, P); add(box(0.06, 0.3, 0.12, 0.01), redL, -2.9, 1.08, s*0.88, P); }
    add(box(0.2, 0.22, 2.0, 0.03), M(0x8d9093), 2.95, 0.6, 0, P);
    add(box(0.2, 0.22, 2.0, 0.03), M(0x8d9093), -2.95, 0.6, 0, P);
    // bed walls
    for(const s of [-1,1]) add(box(2.3, 0.45, 0.08, 0.02), white, -1.7, 1.38, s*0.94, P);
    add(box(0.08, 0.45, 1.95, 0.02), white, -2.86, 1.38, 0, P);
    add(box(2.3, 0.05, 1.8, 0.01), dark, -1.7, 1.2, 0, P);
    for(const s of [-1,1]){ add(box(0.06, 0.12, 0.28, 0.01), dark, 0.85, 1.45, s*1.12, P); add(box(0.2, 0.05, 0.05, 0.01), dark, 0.85, 1.4, s*1.0, P); }
    add(box(0.25, 0.1, 1.2, 0.02), amber, -0.25, 2.0, 0, P);                         // roof light bar
    for(const s of [-1,1]) add(box(0.06, 0.06, 0.06, 0.01), dark, -0.25, 1.96, s*0.5, P);
    if(whip){
      rod([-2.75, 1.4, 0.82], [-2.75, 4.6, 0.82], 0.02, M(0xd8a020), P);
      add(box(0.03, 0.35, 0.5, 0.005), team, -2.75, 4.38, 0.58, P);
    }
    add(box(0.04, 0.3, 0.25, 0.005), rubber, -1.75 - 0.45, 0.45, 0.95, P); add(box(0.04, 0.3, 0.25, 0.005), rubber, -1.75 - 0.45, 0.45, -0.95, P);
  }
  pickup(14.5, 10.5, 0, white, true);
  pickup(4.0, -13.95, Math.PI, paint(0xb9bdc0), true);

  // ======================================================================
  // LIGHT TOWERS (trailer, outriggers, telescoping mast, 4 lamps)
  // ======================================================================
  function lightTower(x, z, yaw, aim){
    const L = group(x, G, z); L.rotation.y = yaw;
    add(box(2.2, 1.1, 1.25, 0.05), offW, 0, 0.95, 0, L);
    add(box(2.25, 0.08, 1.3, 0.02), plantD, 0, 1.52, 0, L);
    for(let k=0;k<5;k++) add(box(0.04, 0.5, 0.02, 0.005), plantD, -0.6 + k*0.12, 0.95, 0.64, L);
    for(const s of [-1,1]){
      const w = add(cyl(0.33,0.33,0.2,12), rubber, 0.1, 0.33, s*0.72, L); w.rotation.x = Math.PI/2;
      add(box(0.8, 0.06, 0.28, 0.01), plantD, 0.1, 0.72, s*0.72, L);
    }
    bar([1.1, 0.55, 0], [2.0, 0.45, 0], 0.08, 0.08, plantD, L);
    add(box(0.08, 0.45, 0.08, 0.01), plantD, 1.9, 0.25, 0, L);
    for(const [ox, oz] of [[-0.9, 1], [-0.9, -1], [0.9, 1], [0.9, -1]]){
      bar([ox, 0.55, oz*0.55], [ox*1.1, 0.5, oz*1.35], 0.07, 0.07, plantD, L);
      add(box(0.06, 0.48, 0.06, 0.01), plantD, ox*1.1, 0.26, oz*1.35, L);
      add(box(0.22, 0.04, 0.22, 0.01), plantD, ox*1.1, 0.02, oz*1.35, L);
    }
    add(box(0.22, 3.2, 0.22, 0.02), galv, -0.75, 1.56 + 1.6, 0, L);
    add(box(0.17, 3.0, 0.17, 0.02), galv, -0.75, 4.7 + 1.5 - 0.1, 0, L);
    add(box(0.12, 2.6, 0.12, 0.02), galv, -0.75, 7.6 + 1.3 - 0.2, 0, L);
    const hy = 9.8;
    const hd = group(-0.75, hy, 0, L); hd.rotation.y = aim;
    add(box(0.1, 0.1, 1.6, 0.01), plantD, 0, 0, 0, hd);
    add(box(0.1, 0.1, 1.6, 0.01), plantD, 0, 0.55, 0, hd);
    for(const s of [-1,1]) add(box(0.06, 0.6, 0.06, 0.01), plantD, 0, 0.27, s*0.8, hd);
    for(const yy of [0.02, 0.57]) for(const s of [-1,1]){
      add(box(0.18, 0.4, 0.5, 0.02), plantD, 0.1, yy, s*0.42, hd);
      add(box(0.03, 0.32, 0.42, 0.005), lamp, 0.2, yy, s*0.42, hd);
    }
  }
  lightTower(-1.2, -15.0, 0, -0.6);
  lightTower(10.7, 0.55, Math.PI, 0.4);
  lightTower(-2.6, -6.9, 0.2, 2.4);
  // ======================================================================
  // ROCK DETAIL: strata bands, face blocks, talus, berms, drill rig, trees
  // ======================================================================
  tiers.forEach(([x0,x1,z0,z1,y0,y1], i) => {
    const at = t => rect(x0+IN*t-0.04, x1-IN*t+0.04, z0+IN*t-0.04, z1-IN*t+0.04);
    for(const [a,b] of [[0.30,0.36],[0.62,0.7]]) frustum(at(a), at(b), y0 + 3*a, y0 + 3*b, i%2 ? rockA : rockC);
    const face = (n, fn) => { for(let k=0;k<n;k++){ const t = 0.12 + rnd()*0.76, r = 0.35 + rnd()*0.45; const [x,z,sx,sz] = fn(t, rnd()); blob(r, [rockA,rockB,rockC][(k+i)%3], x, y0 + 3*t, z, sx, 0.75, sz); } };
    face(16, (t,u) => { let z = z0 + 1 + u*(z1-z0-2); if(i===0 && z > -15 && z < -8.6) z = z > -11.8 ? -8.4 : -15.2; return [x1 - IN*t, z, 0.45, 1.3]; });
    face(9,  (t,u) => [x0 + 1 + u*(x1-x0-2), z1 - IN*t, 1.3, 0.45]);
    face(7,  (t,u) => [x0 + 1 + u*(x1-x0-2), z0 + IN*t, 1.3, 0.45]);
    face(6,  (t,u) => [x0 + IN*t, z0 + 1 + u*(z1-z0-2), 0.45, 1.3]);
    // talus along the toe of each face
    for(let k=0;k<10;k++){ const r = 0.25 + rnd()*0.35; let z = z0 + 0.8 + rnd()*(z1-z0-1.6); if(i===0 && z > -15 && z < -7) continue; blob(r, [rockB,rockC][k%2], x1 + r*0.4 - (i? IN*0.15 : 0), y0 + r*0.5, z, 1.2, 0.7, 1.2); }
  });
  // safety berms on the bench crests
  extrude([[-8.9, G+3.0],[-7.75, G+3.0],[-8.3, G+3.55]], 18.6, soil, 1.6, root, 0.03);
  extrude([[-13.0, G+6.0],[-11.95, G+6.0],[-12.45, G+6.5]], 21.2, soil, -4.9, root, 0.03);
  // rock fill in the dump hopper
  frustum(rect(-7.85, -4.55, CZ-1.9, CZ+1.9), rect(-7.0, -5.4, CZ-1.1, CZ+1.1), G+3.8, G+4.3, rockB);
  for(let i=0;i<7;i++) blob(0.3 + rnd()*0.25, [rockA,rockC][i%2], -7.2 + rnd()*2.2, G+4.15, CZ - 1.3 + rnd()*2.6, 1, 0.7, 1);
  // crawler blasthole drill on the second bench + marked holes
  {
    const D = group(-13.75, G+6.0, -6.5); D.rotation.y = 0.1;
    for(const s of [-1,1]){
      add(box(2.8, 0.55, 0.45, 0.05), blk, 0, 0.3, s*0.8, D);
      for(let k=0;k<7;k++) add(box(0.08, 0.06, 0.47, 0.01), dark, -1.2 + k*0.4, 0.6, s*0.8, D);
    }
    add(box(2.3, 0.9, 1.4, 0.05), M(0xc8582a), -0.2, 1.05, 0, D);
    add(box(1.0, 1.1, 1.0, 0.04), M(0xc8582a), -0.6, 2.05, -0.15, D);
    add(box(0.05, 0.7, 0.8, 0.01), glass, -0.09, 2.15, -0.15, D);
    add(box(0.8, 0.7, 0.05, 0.01), glass, -0.6, 2.15, -0.66, D);
    add(box(0.35, 6.2, 0.35, 0.03), M(0xc8582a), 1.05, 3.6, 0.3, D);
    for(let k=0;k<8;k++) add(box(0.04, 0.04, 0.42, 0.005), dark, 1.24, 1.2 + k*0.75, 0.3, D);
    rod([1.0, 0.5, 0.3], [1.0, 6.7, 0.3], 0.05, steel, D);
    bar([0.1, 1.5, 0.3], [0.95, 3.6, 0.3], 0.14, 0.14, steel, D);
    add(cyl(0.3,0.3,0.8,10), offW, -1.0, 1.9, 0.45, D);
    for(let k=0;k<6;k++){
      const hx = -14.0 + (k%2)*0.8 - 0.2, hz = -3.5 + Math.floor(k/2)*1.6 + 0.5;
      add(cyl(0.11,0.14,0.12,8), soil, hx, G+6.06, hz);
      rod([hx+0.2, G+6.0, hz], [hx+0.2, G+6.8, hz], 0.012, steel);
      add(box(0.02, 0.15, 0.22, 0.005), amber, hx+0.2, G+6.72, hz+0.11);
    }
  }
  // cedars and scrub on the overburden cap
  for(let i=0;i<9;i++){
    const x = -18.0 + (i%2)*0.9 - 0.2, z = -14.2 + i*1.95, yb = t2[5] + 0.8, s = 0.8 + rnd()*0.45;
    add(cyl(0.1, 0.13, 0.7*s, 6), bark, x, yb + 0.35*s, z);
    add(new THREE.ConeGeometry(0.85*s, 1.6*s, 7), shrub, x, yb + 0.6*s + 0.8*s, z);
    add(new THREE.ConeGeometry(0.6*s, 1.2*s, 7), [shrub, grass][i%2], x, yb + 1.5*s + 0.6*s, z);
    blob(0.45, shrub, x + 0.7, yb + 0.2, z + 0.9, 1.2, 0.7, 1.0);
  }

  // ======================================================================
  // CHAIN-LINK PERIMETER FENCE with barbed wire and a double swing gate
  // ======================================================================
  const FX = LX - 0.45, FZ = LZ - 0.45, FH = 2.05;
  function fenceRun(xa, za, xb, zb, out){
    const L = Math.hypot(xb-xa, zb-za), n = Math.max(1, Math.ceil(L/3.05));
    const ux = (xb-xa)/L, uz = (zb-za)/L, ox = out[0], oz = out[1];
    for(let i=0;i<=n;i++){
      const x = xa + ux*L*i/n, z = za + uz*L*i/n, end = (i===0 || i===n);
      add(cyl(end?0.06:0.045, end?0.06:0.045, FH+0.05, 8), galv, x, G + (FH+0.05)/2, z);
      add(cyl(0.07, 0.07, 0.06, 8), galvD, x, G + FH + 0.08, z);
      bar([x, G+FH+0.05, z], [x + ox*0.35, G+FH+0.38, z + oz*0.35], 0.04, 0.04, galvD);
      if(i < n){
        const x2 = xa + ux*L*(i+1)/n, z2 = za + uz*L*(i+1)/n, mx = (x+x2)/2, mz = (z+z2)/2;
        const pn = add(new THREE.PlaneGeometry(L/n, FH-0.1), meshM, mx, G + FH/2 + 0.02, mz); pn.rotation.y = Math.atan2(-uz, ux);
        rod([x, G+FH-0.04, z], [x2, G+FH-0.04, z2], 0.025, galv);
        rod([x, G+0.12, z], [x2, G+0.12, z2], 0.012, galvD);
        for(const k of [0.5, 1]) rod([x + ox*0.35*k, G+FH+0.05+0.33*k, z + oz*0.35*k], [x2 + ox*0.35*k, G+FH+0.05+0.33*k, z2 + oz*0.35*k], 0.012, galvD);
        if(end || i % 3 === 0) bar([x, G+0.15, z], [x2, G+FH-0.1, z2], 0.025, 0.025, galvD);
      }
    }
  }
  const GZ0 = 1.45, GZ1 = 8.05;
  fenceRun(-FX, -FZ, FX, -FZ, [0,-1]);
  fenceRun(-FX, FZ, FX, FZ, [0,1]);
  fenceRun(-FX, -FZ, -FX, FZ, [-1,0]);
  fenceRun(FX, -FZ, FX, GZ0, [1,0]);
  fenceRun(FX, GZ1, FX, FZ, [1,0]);
  // gate posts + two leaves swung open inside the yard
  for(const [zp, s] of [[GZ0, 1], [GZ1, -1]]){
    add(cyl(0.1, 0.1, 2.6, 10), galv, FX, G + 1.3, zp);
    add(cyl(0.12, 0.12, 0.08, 10), galvD, FX, G + 2.62, zp);
    const lw = (GZ1-GZ0)/2 - 0.15, lg = group(FX - 0.15, G, zp + s*0.15);
    // leaf rotated to lie along the fence-side of the road edge
    lg.rotation.y = s > 0 ? Math.PI/2 + 0.25 : -Math.PI/2 - 0.25;
    const fr = (a,b,r=0.03) => rod(a, b, r, galv, lg);
    fr([0, 0.2, 0], [0, 2.0, 0], 0.04); fr([0, 0.2, -s*lw], [0, 2.0, -s*lw], 0.04);
    fr([0, 2.0, 0], [0, 2.0, -s*lw]); fr([0, 0.2, 0], [0, 0.2, -s*lw]); fr([0, 1.1, 0], [0, 1.1, -s*lw], 0.02);
    fr([0, 0.2, -s*lw], [0, 2.0, 0], 0.02);
    const gp = add(new THREE.PlaneGeometry(lw, 1.8), meshM, 0, 1.1, -s*lw/2, lg); gp.rotation.y = Math.PI/2;
    add(box(0.04, 0.55, 1.3, 0.01), team, 0.03, 1.45, -s*lw*0.55, lg);
    add(box(0.04, 0.12, 1.3, 0.01), white, 0.06, 1.45, -s*lw*0.55, lg);
    for(const y of [0.5, 1.7]) add(box(0.12, 0.12, 0.25, 0.01), galvD, 0, y, s*0.07, lg);
    add(cyl(0.06, 0.06, 0.25, 8), rubber, 0, 0.12, -s*(lw-0.1), lg);
  }
  // site sign at the gate (team band) and stop-sign blank
  for(const z of [9.0, 11.0]) add(box(0.1, 2.2, 0.1, 0.01), galvD, 21.2, G + 1.1, z);
  add(box(0.06, 1.2, 2.4, 0.02), white, 21.15, G + 1.75, 10.0);
  add(box(0.07, 0.35, 2.4, 0.01), team, 21.11, G + 1.95, 10.0);
  for(let k=0;k<3;k++) add(box(0.07, 0.07, 1.6 - k*0.4, 0.005), M(0x404548), 21.11, G + 1.6 - k*0.17, 10.0);
  add(box(0.08, 2.1, 0.08, 0.01), galvD, 21.0, G + 1.05, 0.95);
  const ss = add(cyl(0.38, 0.38, 0.04, 8), redL, 20.97, G + 2.25, 0.95); ss.rotation.z = Math.PI/2; ss.rotation.x = Math.PI/8;
  add(box(0.05, 0.12, 0.45, 0.005), white, 20.94, G + 2.25, 0.95);

  // ======================================================================
  // YARD PROPS
  // ======================================================================
  // truck scale on the haul road near the gate
  add(box(6.2, 0.16, 3.6, 0.03), conc2, 17.6, G + 0.08, 4.75);
  for(const s of [-1,1]) add(box(6.2, 0.08, 0.12, 0.01), steel, 17.6, G + 0.16, 4.75 + s*1.8);
  for(const x of [14.7, 20.5]) for(const s of [-1,1]) add(box(0.3, 0.25, 0.25, 0.02), plantD, x, G + 0.2, 4.75 + s*2.05);
  // jersey barriers along the road edge
  for(const x of [4.3, 6.6, 8.9]){
    frustum(rect(x-1.0, x+1.0, 1.0, 1.6), rect(x-1.0, x+1.0, 1.22, 1.38), G, G + 0.8, concrete);
    add(box(0.6, 0.12, 0.62, 0.01), safety, x, G + 0.45, 1.3);
  }
  // spare haul-truck tyres leaning on the shop gable
  for(const [x, y, z, up] of [[-2.45, G + 0.41, 12.4, 0], [-2.45, G + 1.24, 12.4, 0], [-1.47, G + 1.1, 14.4, 1]]){
    const t = add(cyl(1.1, 1.1, 0.82, 18), rubber, x, y, z); if(up) t.rotation.z = Math.PI/2;
    const h = add(cyl(0.55, 0.55, 0.84, 12), dark, x, y, z); if(up) h.rotation.z = Math.PI/2;
    for(let k=0;k<10;k++){ const a = k/10*Math.PI*2; 
      if(up){ const l = add(box(0.75, 0.08, 0.3, 0.01), rubber, x, y + Math.sin(a)*1.1, z + Math.cos(a)*1.1); l.rotation.x = Math.PI/2 - a; }
      else { const l = add(box(0.08, 0.75, 0.3, 0.01), rubber, x + Math.cos(a)*1.1, y, z + Math.sin(a)*1.1); l.rotation.y = -a; } }
  }
  // porta-john between shop and trailer
  add(box(1.1, 2.2, 1.1, 0.05), M(0x2f6e4f), 11.8, G + 1.1 + 0.05, 15.4);
  add(box(1.2, 0.12, 1.2, 0.03), offW, 11.8, G + 2.3, 15.4);
  add(box(0.06, 1.8, 0.8, 0.01), M(0x285d43), 11.22, G + 1.05, 15.4);
  add(box(0.04, 0.12, 0.2, 0.005), red, 11.18, G + 1.25, 15.15);
  // utility poles with service drops
  const pole = (x, z, h) => {
    add(cyl(0.13, 0.17, h, 8), wood, x, G + h/2, z);
    add(box(0.12, 0.12, 2.0, 0.01), wood, x + 0.15, G + h - 0.5, z);
    for(const s of [-0.85, 0, 0.85]) add(cyl(0.05, 0.05, 0.22, 6), M(0x6b7a5a), x + 0.15, G + h - 0.33, z + s);
    add(cyl(0.3, 0.3, 0.9, 10), galvD, x - 0.3, G + h - 2.0, z);
    add(box(0.08, 0.3, 0.08, 0.01), galvD, x - 0.16, G + h - 2.0, z);
    return [x + 0.15, G + h - 0.25, z];
  };
  const pA1 = pole(21.0, 12.4, 9.0), pA2 = pole(-2.3, 15.2, 9.0);
  rod(pA1, pA2, 0.015, dark);
  rod([pA1[0], pA1[1], pA1[2]+0.85], [pA2[0], pA2[1], pA2[2]+0.85], 0.015, dark);
  rod([pA1[0]-0.4, G+6.8, 12.4], [20.62, OF.f + OF.h - 0.2, 13.6], 0.015, dark);
  add(box(0.25, 0.4, 0.15, 0.02), galvD, 20.68, OF.f + OF.h - 0.35, 13.6);
  rod([pA2[0]-0.4, G+6.8, 15.2], [-1.02, SH.eave - 1.2, 15.6], 0.015, dark);
  add(box(0.15, 0.4, 0.3, 0.02), galvD, -1.06, SH.eave - 1.35, 15.6);
  // shrubs along the front fence
  for(let i=0;i<6;i++) blob(0.5 + rnd()*0.3, shrub, 20.9, G + 0.35, 13.0 + i*0.7, 1, 0.8, 1);
  for(let i=0;i<5;i++) blob(0.5 + rnd()*0.3, [shrub, grass][i%2], 20.9, G + 0.35, -15.6 + i*0.9, 1, 0.8, 1);
  // wheel stops in front of the trailer, pallets of idlers by the shop
  for(const x of [13.5, 16.0]) add(box(1.8, 0.15, 0.25, 0.03), concrete, x, G + 0.075, 11.75);
  for(const [x, z] of [[-2.5, 10.2]]){
    add(box(1.2, 0.15, 1.0, 0.02), wood, x, G + 0.075, z);
    for(let k=0;k<3;k++){ const r = add(cyl(0.08, 0.08, 1.05, 8), roller, x - 0.35 + k*0.35, G + 0.24, z); r.rotation.x = Math.PI/2; }
  }
  // ======================================================================
  // MORE PLANT & YARD DETAIL
  // ======================================================================
  // bigger team plates on the head tower (both sides) — the tallest element
  for(const z of [tw.z0 - 0.06, tw.z1 + 0.06]){
    add(box(tw.xs[1]-tw.xs[0]+0.3, 0.9, 0.04, 0.01), team, (tw.xs[0]+tw.xs[1])/2, tw.yTop - 1.6, z);
    add(box(tw.xs[1]-tw.xs[0]+0.3, 0.12, 0.05, 0.01), white, (tw.xs[0]+tw.xs[1])/2, tw.yTop - 1.6, z);
  }
  // conveyor extras: walkway grating bars, skirtboards, scraper, e-stop boxes, cable tray
  for(const [C, walk] of [[C1, 1], [C2, -1], [C3, 1]]){
    const wz = walk*(C.hw + 0.42);
    for(let x = 0.25; x < C.L; x += 0.55) add(box(0.04, 0.03, 0.7, 0.005), plantD, x, -0.02, wz, C.g);
    for(const s of [-1,1]) add(box(2.4, 0.35, 0.05, 0.01), plantD, 1.3, 0.48, s*(C.hw - 0.25), C.g);
    add(box(0.25, 0.3, C.hw*2 - 0.1, 0.02), plantD, C.L - 0.25, -0.38, 0, C.g);
    for(let x = 3; x < C.L - 1; x += 6) add(box(0.14, 0.2, 0.1, 0.01), redL, x, 0.75, walk*(C.hw+0.8), C.g);
    add(box(C.L - 1, 0.1, 0.25, 0.01), galvD, C.L/2, -0.25, walk*(C.hw + 0.2), C.g);
  }
  // spillage rocks around the stockpile toes
  for(let i=0;i<16;i++){ const a = rnd()*Math.PI*2, r = pA.r*1.02; blob(0.2 + rnd()*0.25, pileA, pA.x + Math.cos(a)*r*1.15, G + 0.15, pA.z + Math.sin(a)*r, 1.2, 0.7, 1.2); }
  for(let i=0;i<10;i++){ const a = rnd()*Math.PI*2, r = pB.r*1.02; blob(0.18 + rnd()*0.2, pileB, pB.x + Math.cos(a)*r, G + 0.15, pB.z + Math.sin(a)*r, 1.2, 0.7, 1.2); }
  // tyre tracks and edge delineators along the haul road
  for(const z of [3.0, 3.8, 5.7, 6.5]) add(box(28.5, 0.012, 0.45, 0.004), M(0x5b564e), 7.4, G + 0.033, z);
  for(let x = -3; x <= 20; x += 3.8) for(const z of [1.35, 8.15]){
    if(z > 8 && x > -1.5 && x < 11.5) continue;
    if(z < 2 && x > 2.5 && x < 10.5) continue;
    add(cyl(0.05, 0.05, 1.1, 6), white, x, G + 0.55, z);
    add(box(0.07, 0.2, 0.08, 0.01), amber, x, G + 0.95, z);
  }
  // windrow berm on the haul road's outer edge by the stockpiles
  extrude([[12.6, G], [18.6, G], [18.9, G+0.45], [12.9, G+0.45]], 0.6, soil, 1.1, root, 0.15);

  // ---- hydraulic excavator loading from a second rock pile at the face toe ----
  for(let i=0;i<14;i++){ const r = 0.35 + rnd()*0.45; blob(r, [rockA,rockB,rockC][i%3], -6.6 + rnd()*1.6, G + r*0.5 + rnd()*0.6, 3.4 + rnd()*4.0, 1.1, 0.8, 1.1); }
  frustum(rect(-7.1, -5.6, 3.2, 7.6), rect(-7.3, -6.6, 3.8, 7.0), G, G+1.1, rockC);
  {
    const E = group(-1.7, G, 5.3); E.rotation.y = Math.PI;
    const ex = paint(0xd99a1e);
    for(const s of [-1,1]){
      add(box(4.0, 0.8, 0.6, 0.06), blk, 0, 0.45, s*1.3, E);
      for(const x of [-1.75, 1.75]){ const w = add(cyl(0.38,0.38,0.62,10), dark, x, 0.45, s*1.3, E); w.rotation.x = Math.PI/2; }
      for(let k=0;k<4;k++){ const w = add(cyl(0.14,0.14,0.64,8), steel, -0.9 + k*0.6, 0.18, s*1.3, E); w.rotation.x = Math.PI/2; }
      for(let k=0;k<9;k++) add(box(0.08, 0.05, 0.62, 0.005), dark, -1.6 + k*0.4, 0.87, s*1.3, E);
    }
    add(box(2.2, 0.5, 2.0, 0.04), blk, 0, 0.55, 0, E);
    add(cyl(0.8, 0.8, 0.3, 14), dark, 0, 0.95, 0, E);
    add(box(2.9, 1.0, 2.5, 0.06), ex, -0.35, 1.6, 0, E);
    add(box(0.9, 1.1, 2.5, 0.08), ex, -1.95, 1.55, 0, E);                         // counterweight
    add(box(1.6, 0.4, 1.4, 0.04), ex, -0.95, 2.3, 0.35, E);                       // engine hood
    for(let k=0;k<4;k++) add(box(0.04, 0.05, 1.1, 0.005), blk, -1.4 + k*0.3, 2.52, 0.35, E);
    rod([-0.5, 2.3, 0.8], [-0.5, 3.0, 0.8], 0.06, dark, E);
    add(box(1.0, 1.55, 0.95, 0.04), ex, 0.6, 2.85, -0.75, E);                      // cab
    add(box(0.05, 1.0, 0.8, 0.01), glass, 1.11, 2.95, -0.75, E);
    add(box(0.8, 0.9, 0.05, 0.01), glass, 0.55, 2.95, -1.23, E);
    add(box(1.1, 0.08, 1.05, 0.02), ex, 0.6, 3.66, -0.75, E);
    for(const x of [-1.6, -0.6, 0.3]) add(box(0.04, 0.6, 0.04, 0.005), safety, x, 2.4, 1.2, E);
    add(box(1.9, 0.04, 0.04, 0.005), safety, -0.65, 2.7, 1.2, E);
    // boom, stick, bucket, cylinders
    bar([0.8, 1.9, 0.25], [2.9, 4.3, 0.25], 0.45, 0.6, ex, E);
    bar([2.9, 4.3, 0.25], [4.3, 3.3, 0.25], 0.4, 0.5, ex, E);
    bar([4.3, 3.5, 0.25], [4.5, 0.95, 0.25], 0.3, 0.42, ex, E);
    for(const s of [-1,1]) rod([0.95, 1.4, 0.25 + s*0.32], [2.0, 3.25, 0.25 + s*0.32], 0.09, steel, E);
    rod([2.6, 4.6, 0.25], [4.25, 3.95, 0.25], 0.08, steel, E);
    rod([4.2, 3.0, 0.25], [4.75, 1.35, 0.25], 0.07, steel, E);
    for(const s of [-1,1]) extrude([[4.35,1.25],[4.9,1.1],[5.15,0.35],[4.75,0.16],[4.3,0.5]], 0.06, ex, 0.25 + s*0.55, E, 0.01);
    bar([4.35, 1.25, 0.25], [4.3, 0.5, 0.25], 1.1, 0.08, ex, E);
    bar([4.3, 0.5, 0.25], [4.75, 0.16, 0.25], 1.1, 0.08, ex, E);
    for(let k=0;k<5;k++) add(box(0.22, 0.07, 0.1, 0.01), steel, 4.88, 0.14, -0.2 + k*0.22, E);
    frustum(rect(4.35, 4.85, -0.25, 0.75), rect(4.4, 4.75, -0.1, 0.6), 0.55, 1.15, rockB, E);
  }

  // ---- water truck climbing the haul ramp ----
  {
    const xc = -11.3, pitch = Math.atan2(3.0, 11.2), yR = G + 3.0*(-6.4 - xc)/11.2;
    const W = group(xc, yR, 13.4); W.rotation.order = 'YZX'; W.rotation.y = Math.PI; W.rotation.z = pitch;
    for(const s of [-1,1]) add(box(7.0, 0.3, 0.22, 0.02), blk, -0.3, 0.95, s*0.48, W);
    for(const [x, d] of [[2.4, 0], [-1.6, 1], [-2.9, 1]]) for(const s of [-1,1]){
      tyre(W, x, 0.52, s*(d ? 0.82 : 0.95), 0.52, 0.32, galv, 10);
      if(d) tyre(W, x, 0.52, s*1.16, 0.52, 0.3, galv, 0);
    }
    for(const x of [2.4, -1.6, -2.9]){ const a = add(cyl(0.1,0.1,1.9,8), blk, x, 0.52, 0, W); a.rotation.x = Math.PI/2; }
    // cab + long hood (conventional US truck)
    add(box(1.6, 1.0, 2.0, 0.08), white, 2.85, 1.55, 0, W);
    add(box(0.06, 0.75, 1.2, 0.01), M(0x9a9c9e), 3.67, 1.5, 0, W);
    add(box(0.2, 0.3, 2.3, 0.03), M(0x8d9093), 3.75, 0.85, 0, W);
    for(const s of [-1,1]){ add(box(0.06, 0.16, 0.26, 0.01), lamp, 3.68, 1.25, s*0.8, W); add(box(1.0, 0.1, 0.5, 0.02), white, 2.6, 1.0, s*1.05, W); }
    add(box(1.5, 1.6, 2.2, 0.08), white, 1.3, 2.1, 0, W);
    add(box(0.05, 0.7, 1.9, 0.01), glass, 2.06, 2.45, 0, W);
    for(const s of [-1,1]) add(box(0.8, 0.6, 0.05, 0.01), glass, 1.45, 2.45, s*1.11, W);
    for(const s of [-1,1]){ rod([1.9, 2.6, s*1.1], [2.1, 2.6, s*1.45], 0.025, dark, W); add(box(0.06, 0.45, 0.2, 0.01), dark, 2.1, 2.45, s*1.48, W); }
    rod([0.45, 1.2, 0.9], [0.45, 3.4, 0.9], 0.07, galv, W);
    // elliptical water tank with catwalk, ladder, spray bar and front cannon
    const tk = add(cyl(1.0, 1.0, 4.4, 16), M(0xc9c6bd), -1.55, 2.0, 0, W); tk.rotation.z = Math.PI/2; tk.scale.z = 1.15;
    for(const x of [0.65, -3.75]){ const e = add(cyl(1.02, 1.02, 0.08, 16), steel, x, 2.0, 0, W); e.rotation.z = Math.PI/2; e.scale.z = 1.15; }
    for(const x of [-0.4, -1.55, -2.7]){ const b = add(cyl(1.03, 1.03, 0.1, 16), steel, x, 2.0, 0, W); b.rotation.z = Math.PI/2; b.scale.z = 1.15; }
    add(box(3.8, 0.05, 0.5, 0.01), galvD, -1.55, 3.02, 0, W);
    add(cyl(0.3, 0.3, 0.15, 10), steel, -1.0, 3.07, 0, W);
    for(const s of [-1,1]) rod([-3.9, 0.9, s*0.3], [-3.9, 2.9, s*0.3], 0.025, galv, W);
    add(box(0.12, 0.12, 2.2, 0.02), steel, -4.0, 0.75, 0, W);
    for(const z of [-0.9, -0.3, 0.3, 0.9]) add(box(0.12, 0.12, 0.12, 0.01), M(0x2c5a8a), -4.05, 0.65, z, W);
    add(cyl(0.12, 0.12, 0.35, 8), steel, 3.9, 1.0, 0.6, W);
    rod([3.9, 1.2, 0.6], [4.2, 1.45, 0.6], 0.05, steel, W);
    for(const s of [-1,1]) add(box(0.9, 0.08, 0.55, 0.02), blk, -2.25, 1.1, s*1.05, W);
    add(box(0.06, 0.18, 0.18, 0.01), redL, -4.05, 1.1, 0.95, W); add(box(0.06, 0.18, 0.18, 0.01), redL, -4.05, 1.1, -0.95, W);
  }

  // ---- generator set + electrical (MCC) house powering the plant ----
  {
    const gx = 3.5, gz = -15.5;
    add(box(3.6, 0.3, 1.5, 0.03), plantD, gx, G + 0.15, gz);
    add(box(3.3, 1.8, 1.35, 0.06), safety, gx, G + 1.2, gz);
    for(let k=0;k<6;k++) add(box(0.04, 1.0, 0.04, 0.005), yelD, gx - 0.9 + k*0.25, G + 1.2, gz + 0.69);
    add(box(0.05, 1.2, 1.1, 0.01), dark, gx + 1.67, G + 1.2, gz);
    rod([gx - 0.9, G + 2.1, gz], [gx - 0.9, G + 2.9, gz], 0.09, dark);
    add(cyl(0.12, 0.09, 0.12, 8), dark, gx - 0.9, G + 2.95, gz);
    for(const s of [-1,1]) add(box(0.6, 0.6, 0.05, 0.01), yelD, gx + 0.6*s, G + 1.4, gz + 0.69);
    const mx = 7.4;
    add(box(3.2, 0.35, 2.2, 0.03), plantS, mx, G + 0.18, gz + 0.1);
    add(box(3.0, 2.5, 2.0, 0.05), offW, mx, G + 1.6, gz + 0.1);
    add(box(3.2, 0.12, 2.2, 0.02), plantD, mx, G + 2.9, gz + 0.1);
    add(box(0.9, 2.0, 0.05, 0.01), M(0x8b8f93), mx + 0.6, G + 1.4, gz + 1.12);
    add(box(0.6, 0.45, 0.4, 0.02), offW, mx - 0.7, G + 2.3, gz + 1.25);
    add(box(0.3, 0.3, 0.06, 0.01), red, mx - 0.6, G + 1.3, gz + 1.13);
    add(box(2.0, 0.08, 0.6, 0.02), galvD, mx + 0.6, G + 0.39, gz + 1.5);
    for(let i=0;i<3;i++) add(box(0.25, 0.05, 0.6, 0.01), galvD, mx + 0.6 - 0.25*i, G + 0.05 + 0.1*i, gz + 1.5 + 0.0);
    // ground cable trays to the crusher and conveyor drive
    add(box(2.2, 0.15, 0.35, 0.02), galvD, 5.4, G + 0.08, gz + 0.3);
    bar([gx - 1.8, G + 0.08, gz + 0.3], [-3.0, G + 0.08, CZ - 2.0], 0.35, 0.15, galvD);
    rod([mx + 1.3, G + 2.6, gz + 0.5], [mx + 3.6, G + 4.2, CZ - 1.0], 0.03, dark);
  }

  // ---- crusher catwalk around the hopper and stiffeners ----
  {
    const y = G + 3.2;
    add(box(0.9, 0.06, 4.6, 0.01), galvD, -4.05, y, CZ);
    for(const z of [CZ-2.3, CZ+2.3]) add(box(0.06, y - G - 2.0, 0.06, 0.01), plantS, -3.7, G + 2.0 + (y - G - 2.0)/2, z);
    for(const z of [CZ-2.25, CZ+2.25]) for(const x of [-4.45, -3.65]) add(box(0.05, 1.0, 0.05, 0.005), safety, x, y + 0.5, z);
    add(box(0.05, 0.05, 4.55, 0.005), safety, -3.62, y + 1.0, CZ);
    add(box(0.05, 0.05, 4.55, 0.005), safety, -3.62, y + 0.5, CZ);
    for(const zz of [-1, -0.33, 0.33, 1]) bar([-7.1, G + 2.85, CZ + zz*1.1], [-8.0, G + 3.95, CZ + zz*2.0], 0.08, 0.08, plantD);
    for(const k of [-1, 1]) for(const t of [0.33, 0.66]) bar([-7.1 + 2.1*t, G + 2.85, CZ + k*1.1], [-8.0 + 3.6*t, G + 3.95, CZ + k*2.0], 0.08, 0.08, plantD);
  }

  // ---- yard light pole, signs, extinguishers, dumpster, scrub on benches ----
  add(cyl(0.1, 0.14, 8.0, 8), galv, 11.7, G + 4.0, 8.6);
  add(box(0.5, 0.4, 0.5, 0.02), concrete, 11.7, G + 0.2, 8.6);
  for(const s of [-1,1]){ bar([11.7, G + 7.9, 8.6], [11.7 + s*0.9, G + 8.0, 8.6], 0.07, 0.07, galv); add(box(0.6, 0.15, 0.35, 0.02), galvD, 11.7 + s*1.15, G + 7.95, 8.6); add(box(0.5, 0.03, 0.28, 0.005), lamp, 11.7 + s*1.15, G + 7.86, 8.6); }
  const sign = (x, z, yaw, c) => { const g = group(x, G, z); g.rotation.y = yaw; add(box(0.07, 1.9, 0.07, 0.01), galvD, 0, 0.95, 0, g); add(box(0.04, 0.6, 0.6, 0.01), c, 0.05, 1.7, 0, g); add(box(0.05, 0.1, 0.45, 0.005), dark, 0.08, 1.65, 0, g); };
  sign(-1.8, -9.0, 0, safety); sign(9.6, 8.5, -Math.PI/2, white); sign(20.3, 8.6, 0, safety); sign(-6.0, 8.2, Math.PI/2, white);
  for(const [x, y, z, ry] of [[10.6, G + 1.5, 9.24, 0], [12.58, OF.f + 1.4, 13.6, Math.PI/2], [-3.0, G + 2.6, CZ + 1.98, 0]]){
    const g = group(x, y, z); g.rotation.y = ry;
    add(box(0.35, 0.55, 0.12, 0.02), red, 0, 0, -0.06, g);
    add(box(0.25, 0.08, 0.04, 0.005), white, 0, 0.18, -0.13, g);
  }
  frustum(rect(1.2, 3.2, -8.6, -7.4), rect(1.05, 3.35, -8.75, -7.25), G, G + 1.3, M(0x2d5d8a));
  add(box(2.35, 0.08, 1.55, 0.02), dark, 2.2, G + 1.34, -8.0);
  for(const s of [-1,1]) add(box(0.12, 0.25, 0.12, 0.01), steel, 2.2 + s*1.15, G + 0.9, -8.0);
  for(let i=0;i<10;i++) blob(0.35 + rnd()*0.25, [shrub, grass][i%2], -9.6 - rnd()*1.2, G + 3.25, -6 + i*1.7, 1.2, 0.7, 1.0);
  for(let i=0;i<6;i++) blob(0.3 + rnd()*0.2, shrub, -14.0 - rnd()*0.8, G + 6.2, 0.5 + i*1.0, 1.2, 0.7, 1.0);
  // no-trespassing sign blanks on the fence
  for(let x = -18; x <= 18; x += 6) for(const z of [-FZ - 0.03, FZ + 0.03]) add(box(0.6, 0.4, 0.02, 0.005), white, x + 1.5, G + 1.4, z);
  for(let z = -12; z <= 14; z += 6) add(box(0.02, 0.4, 0.6, 0.005), white, -FX - 0.03, G + 1.4, z + 1.5);
  // ======================================================================
  // FINISHING DETAIL
  // ======================================================================
  // caged ladder up the head tower (walkway side)
  {
    const lx = (tw.xs[0] + tw.xs[1])/2, lz = tw.z1 + 0.4, y0 = G + 0.1, y1 = tw.yTop - 0.1;
    for(const s of [-1,1]) rod([lx + s*0.22, y0, lz], [lx + s*0.22, y1, lz], 0.025, safety);
    for(let y = y0 + 0.3; y < y1; y += 0.4) rod([lx - 0.22, y, lz], [lx + 0.22, y, lz], 0.015, safety);
    for(let y = G + 2.6; y < y1 - 0.3; y += 2.6) for(const s of [-1,1]) bar([lx + s*0.22, y, lz], [lx + s*0.22, y, tw.z1], 0.05, 0.05, plantS);
    for(let y = G + 2.4; y < y1 - 0.2; y += 1.0){
      for(const s of [-1,1]) bar([lx + s*0.22, y, lz], [lx + s*0.36, y, lz + 0.55], 0.04, 0.04, safety);
      bar([lx - 0.36, y, lz + 0.55], [lx + 0.36, y, lz + 0.55], 0.04, 0.04, safety);
    }
    for(const s of [-1, 0, 1]) bar([lx + s*0.36, G + 2.4, lz + 0.55], [lx + s*0.36, y1 - 0.4, lz + 0.55], 0.03, 0.03, safety);
  }
  // walkway lights along C1
  for(let k=1;k<5;k++){ const s = k*C1.L/5; add(box(0.18, 0.12, 0.25, 0.01), dark, s, 1.05, C1.hw + 0.75, C1.g); add(box(0.14, 0.03, 0.2, 0.005), lamp, s, 0.98, C1.hw + 0.75, C1.g); }
  // more rock texture on the bench faces and the muck pile
  tiers.forEach(([x0,x1,z0,z1,y0], i) => {
    for(let k=0;k<12;k++){ const t = 0.15 + rnd()*0.7, r = 0.3 + rnd()*0.35; let z = z0 + 1 + rnd()*(z1-z0-2); if(i===0 && z > -15 && z < -8.6) continue; blob(r, [rockB,rockC,rockA][k%3], x1 - IN*t, y0 + 3*t, z, 0.45, 0.7, 1.2); }
    for(let k=0;k<6;k++){ const t = 0.15 + rnd()*0.7; blob(0.3 + rnd()*0.3, [rockB,rockC][k%2], x0 + 1 + rnd()*(x1-x0-2), y0 + 3*t, z1 - IN*t, 1.2, 0.7, 0.45); }
  });
  for(let i=0;i<16;i++){ const r = 0.25 + rnd()*0.3; blob(r, [rockA, rockC][i%2], -4.8 + rnd()*0.8, G + r*0.4, -6.4 + rnd()*7.0, 1.2, 0.7, 1.2); }
  // delineator posts along the ramp berm
  for(let k=0;k<6;k++){ const x = -8.0 - k*1.9, y = G + 3.0*Math.min(1, (-6.4 - x)/11.2); add(cyl(0.05, 0.05, 1.0, 6), white, x, y + 0.5 + 0.3, 14.8); add(box(0.08, 0.18, 0.07, 0.01), amber, x, y + 1.15, 14.8); }
  // skid steer at the first shop door
  {
    const S = group(2.45, G, 7.55); S.rotation.y = -Math.PI/2;
    for(const x of [0.55, -0.55]) for(const s of [-1,1]) tyre(S, x, 0.38, s*0.78, 0.38, 0.3, M(0x3a3a3a), 8);
    add(box(2.0, 0.55, 1.25, 0.05), yellow, 0, 0.6, 0, S);
    add(box(1.0, 1.2, 1.05, 0.04), blk, -0.25, 1.5, 0, S);
    add(box(0.05, 0.9, 0.85, 0.01), glass, 0.27, 1.45, 0, S);
    add(box(1.1, 0.08, 1.15, 0.02), yellow, -0.25, 2.13, 0, S);
    add(box(0.7, 0.7, 1.25, 0.04), yellow, -0.9, 1.15, 0, S);
    for(const s of [-1,1]){ bar([-0.95, 1.6, s*0.68], [0.65, 0.65, s*0.68], 0.14, 0.2, yellow, S); rod([-0.6, 0.9, s*0.6], [0.2, 1.2, s*0.6], 0.05, steel, S); }
    extrude([[0.65, 0.75],[0.75, 0.1],[1.45, 0.06],[1.45, 0.16],[0.85, 0.75]], 1.55, yellow, 0, S, 0.02);
    add(box(0.12, 0.05, 1.6, 0.01), steel, 1.47, 0.08, 0, S);
  }
  // team-banner flagpole by the office
  add(box(0.6, 0.25, 0.6, 0.03), concrete, 12.2, G + 0.12, 12.15);
  add(cyl(0.05, 0.07, 7.5, 8), galv, 12.2, G + 0.25 + 3.75, 12.15);
  add(new THREE.SphereGeometry(0.1, 8, 6), brassM(), 12.2, G + 7.85, 12.15);
  add(box(1.4, 0.85, 0.03, 0.005), team, 12.2 + 0.75, G + 7.25, 12.15);
  rod([12.2, G + 7.68, 12.17], [12.2, G + 6.8, 12.17], 0.01, white);
  // bench, trash can and spill pallet with drums
  add(box(1.4, 0.06, 0.4, 0.01), wood, 15.8, G + 0.45, 12.35);
  for(const x of [15.25, 16.35]) add(box(0.06, 0.42, 0.4, 0.01), galvD, x, G + 0.21, 12.35);
  add(cyl(0.28, 0.25, 0.85, 10), M(0x3a5a3a), 17.2, G + 0.43, 12.3);
  add(box(1.3, 0.25, 1.3, 0.03), safety, -2.35, G + 0.13, 9.45);
  for(const [dx, dz] of [[-0.3,-0.3],[0.3,-0.3],[-0.3,0.3],[0.3,0.3]]){ add(cyl(0.28, 0.28, 0.88, 12), [M(0x2d5d8a), red][(dx>0)+0], -2.35 + dx, G + 0.69, 9.45 + dz); add(cyl(0.29, 0.29, 0.04, 12), dark, -2.35 + dx, G + 0.9, 9.45 + dz); }
  // walkway + ladder on the screen plant
  for(const x of [4.3, 5.5, 6.7]) add(box(0.05, 1.0, 0.05, 0.005), safety, x, G + 2.35, SZ + 1.55);
  add(box(2.5, 0.05, 0.05, 0.005), safety, 5.5, G + 2.85, SZ + 1.55);
  add(box(2.6, 0.05, 0.5, 0.01), galvD, 5.5, G + 1.82, SZ + 1.3);
  for(const x of [4.4, 5.5, 6.6]){ add(box(0.08, 0.4, 0.08, 0.01), plantS, x, G + 1.6, SZ + 1.0); bar([x, G + 1.79, SZ + 1.5], [x, G + 1.45, SZ + 0.98], 0.05, 0.05, plantS); }
  for(const s of [-1,1]) rod([3.9 + s*0.2, G + 0.05, SZ + 1.6], [3.9 + s*0.2, G + 1.85, SZ + 1.35], 0.02, safety);
  for(let k=1;k<5;k++) rod([3.7, G + 0.05 + k*0.36, SZ + 1.6 - k*0.05], [4.1, G + 0.05 + k*0.36, SZ + 1.6 - k*0.05], 0.015, safety);
  // skylight strips on the shop roof
  for(const s of [-1,1]) for(const x of [1.0, 5.0, 9.0]){
    const phi = Math.atan2(SH.rise, (SH.z1-SH.z0)/2), zc = (SH.z0+SH.z1)/2;
    const sg = group(x, SH.eave + SH.rise*0.45 + 0.17, zc + s*((SH.z1-SH.z0)/2)*0.55); sg.rotation.x = s*phi;
    add(box(0.6, 0.04, 1.8, 0.01), M(0xe8efe9, {roughness:0.4}), 0, 0, 0, sg);
  }
}});
