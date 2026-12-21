// Bridge — modern-day US steel through-truss road bridge (Pratt / camelback style) for the RTS economy roster.
// Runs along Z from -24 to +24, 16 m wide (x -8..+8). Deck rises from road level at each end to ~7 m mid-span.
registerVehicle({ id:'bridge', name:'Bridge', nation:'United States', role:'Carries ground units over water', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------- materials ----------
  const steel  = paint(0x6c767c);          // bridge grey paint
  const steelD = paint(0x58626a);          // gusset / splice plates (a shade darker so the joints read)
  const rivM   = M(0x454d52);
  const conc   = paint(0xaaa69c);
  const concD  = paint(0x918d84);
  const stain  = paint(0x6e6c64);
  const asph   = paint(0x34373a);
  const yellow = M(0xd8ae22);
  const white  = M(0xe6e4dc);
  const water  = M(0x1d4a4e, {roughness:0.3});
  const waterL = M(0x2f6668, {roughness:0.3});
  const darkS  = M(0x2e3336, {roughness:0.7});
  const signY  = M(0xe0b526);

  // ---------- deck profile ----------
  const H  = z => 0.35 + 6.65*(0.5 + 0.5*Math.cos(Math.PI*z/24));         // road surface height
  const dH = z => -6.65*0.5*(Math.PI/24)*Math.sin(Math.PI*z/24);            // its slope
  const SIDES = [-1, 1];
  const xr = (s, a, b) => s > 0 ? [a, b] : [-b, -a];

  // solid following the deck curve: top(z)/bot(z) profiles between z0..z1, extruded across x (xa..xb)
  function sideSolid(top, bot, z0, z1, xa, xb, mat, step=0.5){
    const n = Math.max(1, Math.ceil((z1-z0)/step)), pts = [];
    for(let i=0;i<=n;i++){ const z = z0+(z1-z0)*i/n; pts.push(new THREE.Vector2(z, top(z))); }
    for(let i=n;i>=0;i--){ const z = z0+(z1-z0)*i/n; pts.push(new THREE.Vector2(z, bot(z))); }
    const W = xb - xa;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth:W, bevelEnabled:false, steps:1});
    g.translate(0, 0, -W/2); g.rotateY(-Math.PI/2);
    return add(g, mat, (xa+xb)/2, 0, 0);
  }
  const off = d => z => H(z) + d;
  const sideS = (s, dTop, dBot, z0, z1, a, b, mat, step) => { const [xa,xb] = xr(s,a,b); return sideSolid(off(dTop), off(dBot), z0, z1, xa, xb, mat, step); };

  // straight member between two points (box w across, d deep)
  function member(a, b, w, d, mat, ext=0, bev=0.03){
    const dir = b.clone().sub(a), L = dir.length();
    const m = add(box(w, d, L+ext, bev), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(V(0,0,1), dir.normalize());
    return m;
  }
  // thin box lying on the deck slope at z
  function onSlope(w, h, d, mat, x, yOff, z){
    const m = add(box(w, h, d, 0.01), mat, x, H(z)+yOff, z);
    m.rotation.x = -Math.atan(dH(z));
    return m;
  }
  // rivet heads (axis along x)
  const rivG = cyl(0.06, 0.06, 0.08, 6); rivG.rotateZ(Math.PI/2);
  const rivet = (x,y,z) => add(rivG, rivM, x, y, z);

  // =====================================================================
  // WATER (base strip between the abutments)
  // =====================================================================
  plate([[-8,-16],[8,-16],[8,16],[-8,16]], 0, 0.1, water, K.root, 0);
  const rip = [[-5,-12],[3,-10.5],[-1,-3.2],[5.2,-6],[-6,4.6],[1.5,5.4],[-3,12],[4.5,11.5],[6,1.8],[-6.5,-6.5],[0,13.6],[2.2,-14]];
  rip.forEach(([x,z],i) => add(box(1.6+(i%3)*0.8, 0.03, 0.14, 0.01), waterL, x, 0.11, z));

  // =====================================================================
  // ABUTMENTS + APPROACHES (both ends)
  // =====================================================================
  const ZA = 17.6;                      // abutment backwall face
  SIDES.forEach(e => {
    const zr = (a,b) => e > 0 ? [a,b] : [-b,-a];
    const [z0,z1] = zr(ZA, 24);
    // main fill block, top just under the asphalt
    sideSolid(off(-0.08), () => 0, z0, z1, -7.95, 7.95, conc);
    // bearing seat ledge facing the water
    { const [a,b] = zr(16.0, ZA); add(box(15.9, 0.3, b-a, 0.03), conc, 0, 0.15, (a+b)/2); }
    // wing blocks under the walkway ends
    SIDES.forEach(s => { const [a,b] = zr(16.0, ZA); const [xa,xb] = xr(s, 6.2, 7.95); sideSolid(off(-0.06), () => 0, a, b, xa, xb, conc); });
    // seat cap edge + drip line
    { const zc = e*16.05; add(box(15.9, 0.08, 0.14, 0.01), concD, 0, 0.26, zc); }
    // approach walkways, kerbs are full length (below)
    SIDES.forEach(s => {
      sideS(s, 0.2, -0.08, z0, z1, 5.35, 7.25, conc);
      // concrete parapet
      sideS(s, 0.95, -0.08, Math.min(z0+(e>0?0.8:0), z1), Math.max(z1-(e<0?0.8:0), z0), 7.25, 7.95, conc);
      // parapet coping
      sideS(s, 1.0, 0.92, Math.min(z0+(e>0?0.8:0), z1), Math.max(z1-(e<0?0.8:0), z0), 7.2, 7.95, concD);
      // team band on parapet outer face
      { const [a,b] = zr(18.8, 23.4); sideS(s, 0.62, 0.32, a, b, 7.95, 7.99, team); }
      // steel rail on parapet
      { const [a,b] = zr(18.5, 23.9); sideS(s, 1.5, 1.42, a, b, 7.5, 7.66, steel);
        for(let k=0;k<5;k++){ const zz = e*(18.8 + k*1.25); add(box(0.1, 0.44, 0.1, 0.02), steel, xr(s,7.53,7.63)[0]+0.05, H(zz)+1.21, zz); } }
      // end pylon where span railing meets parapet
      { const zc = e*18.0, yb = H(e*18.4)-0.08, yt = H(e*ZA)+1.75; const xc = s*7.55;
        add(box(0.8, yt-yb, 0.8, 0.04), conc, xc, (yb+yt)/2, zc);
        add(box(0.88, 0.14, 0.88, 0.03), concD, xc, yt+0.07, zc);
        add(box(0.6, 0.2, 0.06, 0.02), team, xc, yt-0.45, zc + e*0.42);   // team plaque, facing the road
        add(box(0.06, 0.2, 0.6, 0.02), team, s*7.97, yt-0.45, zc);        // and outward
      }
      // formwork joints on the abutment's outer face
      const xf = s*7.965;
      [0.55, 1.05].forEach(yl => {
        // z extent where the block is tall enough
        const zMax = 24/Math.PI*Math.acos(Math.min(1, Math.max(-1, (yl+0.16-0.35)/3.325 - 1)));
        if(zMax > ZA+0.3){ const [a,b] = zr(16.05, Math.min(zMax, 23.8)); add(box(0.04, 0.05, b-a, 0.01), concD, xf, yl, (a+b)/2); }
      });
      for(let zz = 16.8; zz < 24; zz += 1.6){ const top = (zz < ZA ? H(zz)-0.06 : H(zz)-0.08) - 0.05; if(top > 0.2) add(box(0.04, top-0.05, 0.05, 0.01), concD, xf, 0.05+(top-0.05)/2, e*zz); }
    });
    // weep drains on the abutment front face
    [-5.5,-3.3,-1.1,1.1,3.3,5.5].forEach(x => add(box(0.16, 0.12, 0.08, 0.01), darkS, x, 0.2, e*15.97));
    // expansion joint across the road + walkways at the backwall
    { const zj = e*17.55; onSlope(10.7, 0.04, 0.42, darkS, 0, 0.0, zj);
      for(let k=-8;k<=8;k++) onSlope(0.08, 0.05, 0.3, steel, k*0.6, 0.02, zj);
      SIDES.forEach(s => onSlope(1.6, 0.04, 0.3, darkS, s*7.0, 0.2, zj)); }
    // approach slab joint lines
    [20.2, 22.6].forEach(zz => onSlope(10.0, 0.02, 0.06, darkS, 0, 0.0, e*zz));
  });

  // =====================================================================
  // ROAD DECK (full length)
  // =====================================================================
  sideSolid(off(0), off(-0.08), -24, 24, -5.0, 5.0, asph, 0.4);                     // asphalt
  SIDES.forEach(s => sideS(s, 0.25, -0.08, -24, 24, 5.0, 5.35, conc, 0.4));        // kerbs
  sideSolid(off(-0.08), off(-0.5), -17.5, 17.5, -6.15, 6.15, conc, 0.4);           // span slab
  // markings: double yellow centre line, white edge lines
  [[-0.2,-0.08],[0.08,0.2]].forEach(([a,b]) => sideSolid(off(0.025), off(-0.01), -24, 24, a, b, yellow, 0.4));
  SIDES.forEach(s => sideS(s, 0.025, -0.01, -24, 24, 4.5, 4.65, white, 0.4));
  // raised pavement markers along the centre line
  for(let z = -22; z <= 22.01; z += 4) onSlope(0.14, 0.05, 0.14, yellow, 0, 0.03, z+0.0001*0);
  // kerb drains (scupper grates) at the gutters
  SIDES.forEach(s => { for(let z = -15; z <= 15.01; z += 5) onSlope(0.35, 0.03, 0.6, darkS, s*4.8, 0.005, z); });

  // =====================================================================
  // FLOOR SYSTEM (under the span)
  // =====================================================================
  const PZ = i => -17 + 4.25*i;
  const fbZ = []; for(let i=0;i<=16;i++) fbZ.push(-17 + 2.125*i);
  fbZ.forEach(z => {
    const y = H(z), dep = Math.abs(z) > 16.9 ? 0.32 : 0.72;            // end beams are shallow (they sit over the abutment seat)
    add(box(10.9, dep, 0.06, 0.01), steel, 0, y-0.53-dep/2, z);           // web
    add(box(10.9, 0.06, 0.38, 0.01), steel, 0, y-0.53, z);                // top flange
    add(box(10.9, 0.06, 0.38, 0.01), steel, 0, y-0.53-dep, z);            // bottom flange
    [-4.6,-2.3,0,2.3,4.6].forEach(x => add(box(0.05, dep-0.06, 0.3, 0.01), steelD, x, y-0.53-dep/2, z));   // stiffeners
  });
  [-3.8,-1.6,1.6,3.8].forEach(x => {
    sideSolid(off(-0.5), off(-1.12), -17.3, 17.3, x-0.04, x+0.04, steel, 0.4);
    sideSolid(off(-1.12), off(-1.18), -17.3, 17.3, x-0.17, x+0.17, steel, 0.4);
  });
  // bottom lateral bracing
  for(let i=0;i<8;i++){
    const za = PZ(i), zb = PZ(i+1);
    member(V(-5.2, H(za)-1.27, za), V(5.2, H(zb)-1.27, zb), 0.12, 0.08, steel);
    member(V(5.2, H(za)-1.27, za), V(-5.2, H(zb)-1.27, zb), 0.12, 0.08, steel);
    add(box(0.5, 0.04, 0.5, 0.01), steelD, 0, (H(za)+H(zb))/2-1.27, (za+zb)/2);
  }

  // =====================================================================
  // TRUSSES
  // =====================================================================
  const DEP = 6.4, XT = 5.75;
  const yB = i => H(PZ(i)) - 0.15;
  const yT = i => H(PZ(i)) + DEP;
  const nB = (x,i) => V(x, yB(i), PZ(i));
  const nT = (x,i) => V(x, yT(i), PZ(i));
  // in-plane "up" normal for a segment a->b (z increasing)
  const upN = (a,b) => { const d = b.clone().sub(a).normalize(); return V(0, d.z, -d.y); };

  SIDES.forEach(s => {
    const X = s*XT, so = s;          // so: outward sign
    // --- bottom chord
    for(let i=0;i<8;i++){
      const a = nB(X,i), b = nB(X,i+1);
      member(a, b, 0.8, 0.9, steel, 0.35);
      // splice plates with rivets on both faces
      const d = b.clone().sub(a).normalize(), n = upN(a,b), mid = a.clone().add(b).multiplyScalar(0.5);
      [-1,1].forEach(f => {
        member(mid.clone().addScaledVector(d,-0.45).setX(X+f*0.43), mid.clone().addScaledVector(d,0.45).setX(X+f*0.43), 0.05, 0.72, steelD, 0, 0.01);
        for(let u=-1;u<=1;u++) for(let v=-1;v<=1;v+=2){ const p = mid.clone().addScaledVector(d,u*0.3).addScaledVector(n,v*0.22); rivet(X+f*0.47, p.y, p.z); }
      });
    }
    // end extensions over the bearings
    member(V(X, yB(0)+0.0, PZ(0)-0.45), nB(X,0), 0.8, 0.9, steel, 0.0);
    member(nB(X,8), V(X, yB(8), PZ(8)+0.45), 0.8, 0.9, steel, 0.0);
    // --- end posts + top chord
    const posts = [[nB(X,0), nT(X,1)], [nT(X,7), nB(X,8)]];
    const tops = []; for(let i=1;i<7;i++) tops.push([nT(X,i), nT(X,i+1)]);
    [...posts, ...tops].forEach(([a,b], k) => {
      member(a, b, 0.8, 0.95, steel, 0.4);
      const n = upN(a,b);
      member(a.clone().addScaledVector(n,0.5), b.clone().addScaledVector(n,0.5), 1.05, 0.07, steel, 0.45, 0.02);   // cover plate
      // lacing bars on the underside
      const L = a.distanceTo(b), d = b.clone().sub(a).normalize(), cnt = Math.floor(L/0.55);
      for(let j=1;j<cnt;j++){
        const p = a.clone().addScaledVector(d, j*0.55).addScaledVector(n, -0.49);
        const q = p.clone().addScaledVector(d, 0.5); p.x = X-0.34*(j%2?1:-1); q.x = X+0.34*(j%2?1:-1);
        member(p, q, 0.12, 0.04, steelD, 0, 0.01);
      }
      // splice plates at mid-length on both faces, with rivets
      const mid = a.clone().add(b).multiplyScalar(0.5);
      [-1,1].forEach(f => {
        const sp = member(mid.clone().addScaledVector(d,-0.4).setX(X+f*0.43), mid.clone().addScaledVector(d,0.4).setX(X+f*0.43), 0.05, 0.75, steelD, 0, 0.01);
        for(let u=-1;u<=1;u+=2) for(let v=-1;v<=1;v++){ const p = mid.clone().addScaledVector(d,u*0.25).addScaledVector(n,v*0.25); rivet(X+f*0.47, p.y, p.z); }
      });
      // team band along the top chord's outer face (marks the tallest element)
      if(k >= 2){ member(a.clone().addScaledVector(d,0.9).setX(X+so*0.42), b.clone().addScaledVector(d,-0.9).setX(X+so*0.42), 0.04, 0.42, team, 0, 0.01); }
    });
    // --- verticals (two laced channels)
    for(let i=1;i<=7;i++){
      const z = PZ(i), y0 = yB(i)+0.4, y1 = yT(i)-0.45, L = y1-y0;
      [-1,1].forEach(f => add(box(0.56, L, 0.13, 0.02), steel, X, (y0+y1)/2, z+f*0.25));
      [-1,1].forEach(f => {
        const xs = X + f*0.29, cnt = Math.floor((L-0.3)/0.45);
        for(let j=0;j<cnt;j++){
          const ya = y0+0.15+j*0.45, alt = j%2 ? 1 : -1;
          member(V(xs, ya, z-alt*0.22), V(xs, ya+0.45, z+alt*0.22), 0.04, 0.08, steelD, 0.04, 0.01);
        }
        add(box(0.04, 0.3, 0.56, 0.01), steelD, xs, y0+0.1, z);          // tie plates
        add(box(0.04, 0.3, 0.56, 0.01), steelD, xs, y1-0.1, z);
      });
    }
    // --- diagonals (paired eye-bars with battens)
    const diags = [];
    for(let i=1;i<=3;i++) diags.push([nB(0,i+1), nT(0,i), 0.42]);
    for(let i=5;i<=7;i++) diags.push([nB(0,i-1), nT(0,i), 0.42]);
    diags.push([nB(0,3), nT(0,4), 0.3], [nB(0,5), nT(0,4), 0.3]);
    diags.forEach(([a,b,dd]) => {
      [-1,1].forEach(f => member(a.clone().setX(X+f*0.2), b.clone().setX(X+f*0.2), 0.12, dd, steel, -0.6));
      const d = b.clone().sub(a), L = d.length(); d.normalize();
      for(let t=1.6; t<L-1.4; t+=1.3){ const p = a.clone().addScaledVector(d,t).setX(X); const m = add(box(0.54, 0.2, 0.12, 0.01), steelD, p.x, p.y, p.z); m.quaternion.setFromUnitVectors(V(0,1,0), d); }
    });
    // --- gusset plates with rivets at every panel point
    const gus = [];
    for(let i=0;i<=8;i++) gus.push([PZ(i) + (i===0?0.35:i===8?-0.35:0), yB(i)+0.42]);
    for(let i=1;i<=7;i++) gus.push([PZ(i), yT(i)-0.5]);
    gus.forEach(([z,y]) => [-1,1].forEach(f => {
      const xp = X + f*0.435;
      add(box(0.05, 1.6, 2.0, 0.01), steelD, xp, y, z);
      for(let u=0;u<4;u++) for(let v=0;v<3;v++) rivet(xp + f*0.04, y-0.55+v*0.55, z-0.75+u*0.5);
    }));
    // --- inner guard rail on the kerb
    sideS(s, 0.86, 0.52, -17.3, 17.3, 5.22, 5.3, steel, 0.4);
    sideS(s, 0.74, 0.64, -17.3, 17.3, 5.15, 5.22, steel, 0.4);
    for(let k=0;k<=16;k++){ const z = -17+k*2.125 + (k===0?0.3:k===16?-0.3:0); add(box(0.1, 0.62, 0.1, 0.02), steel, s*5.25, H(z)+0.55, z); }
  });

  // --- top struts (latticed) with sway knee braces
  for(let i=1;i<=7;i++){
    const z = PZ(i), y = yT(i);
    add(box(10.7, 0.28, 0.32, 0.03), steel, 0, y+0.05, z);
    add(box(10.7, 0.24, 0.32, 0.03), steel, 0, y-1.05, z);
    for(let j=0;j<12;j++){
      const xa = -5.3 + j*0.883, alt = j%2;
      member(V(xa, alt? y-0.95 : y-0.05, z), V(xa+0.883, alt? y-0.05 : y-0.95, z), 0.12, 0.05, steelD, 0.05, 0.01);
    }
    SIDES.forEach(s => {
      member(V(s*5.42, y-2.7, z), V(s*4.0, y-1.12, z), 0.22, 0.22, steel, 0.1);
      add(box(0.9, 0.9, 0.05, 0.01), steelD, s*5.0, y-0.55, z+0.185);
    });
  }
  // top lateral X-bracing
  for(let i=1;i<7;i++){
    const za = PZ(i), zb = PZ(i+1);
    member(V(-5.3, yT(i), za), V(5.3, yT(i+1), zb), 0.14, 0.14, steel);
    member(V(5.3, yT(i), za), V(-5.3, yT(i+1), zb), 0.14, 0.14, steel);
    add(box(0.6, 0.05, 0.6, 0.01), steelD, 0, (yT(i)+yT(i+1))/2, (za+zb)/2);
  }

  // --- portal frames at both ends with team-colour band
  [[0,1],[8,7]].forEach(([ib, it]) => {
    const a = V(0, yB(ib), PZ(ib)), b = V(0, yT(it), PZ(it));
    const d = b.clone().sub(a), L = d.length();
    const g = group(a.x, a.y, a.z);
    g.rotation.x = Math.atan2(d.z, d.y);      // rotation about X maps local +Y to (0,cos,sin) = end-post direction
    const yc = L - 2.3;
    add(box(10.7, 1.5, 0.12, 0.02), steel, 0, yc, 0, g);
    add(box(10.7, 0.18, 0.5, 0.03), steel, 0, yc+0.8, 0, g);
    add(box(10.7, 0.18, 0.5, 0.03), steel, 0, yc-0.8, 0, g);
    [-1,1].forEach(f => {
      add(box(9.6, 0.6, 0.04, 0.01), team, 0, yc, f*0.08, g);                 // team band both faces
      for(let x=-4.9;x<=4.91;x+=0.7){ add(rivG, rivM, x, yc+0.58, f*0.08, g).rotation.y = Math.PI/2; add(rivG, rivM, x, yc-0.58, f*0.08, g).rotation.y = Math.PI/2; }
      // knee braces
      const kb = new THREE.Mesh(box(0.22, 2.4, 0.22, 0.03), steel); kb.castShadow = kb.receiveShadow = true;
      g.add(kb); kb.position.set(f*4.55, yc-1.75, 0); kb.rotation.z = f*0.62;
      add(box(1.1, 1.0, 0.05, 0.01), steelD, f*4.95, yc-1.2, 0.085, g);       // knee gussets
      add(box(1.1, 1.0, 0.05, 0.01), steelD, f*4.95, yc-1.2, -0.085, g);
    });
    // clearance sign hanging under the portal
    add(box(0.06, 0.25, 0.06, 0.01), darkS, -0.5, yc-1.0, 0, g);
    add(box(0.06, 0.25, 0.06, 0.01), darkS, 0.5, yc-1.0, 0, g);
    add(box(1.7, 0.45, 0.05, 0.01), signY, 0, yc-1.32, 0, g);
    add(box(1.2, 0.08, 0.06, 0.01), darkS, 0, yc-1.32, 0, g);
  });

  // =====================================================================
  // BEARINGS
  // =====================================================================
  function bearing(xc, zc, base){
    const slope = Math.atan(dH(zc)), seg = Math.cos(slope);
    const top = H(zc) - 0.15 - 0.45/seg - 0.02;
    add(box(1.2, 0.1, 1.2, 0.02), darkS, xc, base+0.05, zc);
    const bh = Math.max(0.12, top - 0.08 - (base+0.1));
    add(box(0.75, bh, 0.7, 0.03), darkS, xc, base+0.1+bh/2, zc);
    const sp = add(box(0.95, 0.1, 1.1, 0.02), darkS, xc, top-0.03, zc); sp.rotation.x = -slope;
    [[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45],[0.45,0.45]].forEach(([dx,dz]) => add(cyl(0.05,0.05,0.18,6), steel, xc+dx, base+0.15, zc+dz));
  }
  SIDES.forEach(e => SIDES.forEach(s => {
    const zc = e*17;
    add(box(1.5, 0.45, 1.4, 0.04), conc, s*XT, 0.3+0.225, zc);          // pedestal on the seat
    bearing(s*XT, zc, 0.75);
  }));

  // =====================================================================
  // PIERS with cutwaters
  // =====================================================================
  const CAPT = 3.45;
  SIDES.forEach(e => {
    const zc = e*8.5;
    const hex = (ax, bx, hz) => [[-ax,zc],[-bx,zc-hz],[bx,zc-hz],[ax,zc],[bx,zc+hz],[-bx,zc+hz]];
    plate(hex(7.6, 6.4, 1.2), 0, 0.6, concD, K.root, 0.04);                     // footing
    plate(hex(7.2, 6.1, 0.7), 0.6, CAPT-0.7, conc, K.root, 0.03);               // shaft
    plate(hex(7.23, 6.12, 0.73), 0.6, 1.05, stain, K.root, 0.01);               // water stain
    [1.5, 2.15].forEach(y => plate(hex(7.23, 6.12, 0.73), y, y+0.06, concD, K.root, 0.01));   // lift lines
    // cutwater armour angles
    SIDES.forEach(f => add(box(0.14, CAPT-1.3, 0.14, 0.02), darkS, f*7.2, 0.6+(CAPT-1.3)/2, zc));
    // pier cap
    add(box(14.6, 0.7, 1.7, 0.05), conc, 0, CAPT-0.35, zc);
    add(box(14.4, 0.06, 1.74, 0.01), concD, 0, CAPT-0.66, zc);
    // pedestals + bearings
    SIDES.forEach(s => {
      add(box(1.3, 0.5, 1.3, 0.03), conc, s*XT, CAPT+0.25, zc);
      bearing(s*XT, zc, CAPT+0.5);
    });
    // drain downpipes down the pier faces
    SIDES.forEach(s => {
      add(cyl(0.09,0.09,CAPT-1.3,8), darkS, s*3.0, 0.6+(CAPT-1.3)/2, zc - e*0.8);
      add(box(0.3, 0.12, 0.2, 0.02), darkS, s*3.0, 1.8, zc - e*0.78);
    });
  });

  // =====================================================================
  // WALKWAYS, FASCIA, RAILINGS on the span
  // =====================================================================
  SIDES.forEach(s => {
    // cantilever brackets at every floor beam
    fbZ.forEach(z => {
      const y = H(z), [a,b] = xr(s, 6.1, 7.8);
      const pts = s > 0 ? [[6.1,y-0.06],[7.8,y-0.06],[7.8,y-0.32],[6.1,y-1.1]] : [[-6.1,y-0.06],[-6.1,y-1.1],[-7.8,y-0.32],[-7.8,y-0.06]];
      extrude(pts, 0.14, steel, z, K.root, 0.02);
    });
    sideS(s, 0.2, -0.06, -17.55, 17.55, 6.15, 7.8, conc, 0.4);          // walkway slab
    sideS(s, 0.2, -0.45, -17.55, 17.55, 7.8, 7.9, steel, 0.4);          // fascia plate
    for(let k=0;k<8;k++) sideS(s, 0.06, -0.26, Math.max(PZ(k)+0.3,-15.9), Math.min(PZ(k+1)-0.3,15.9), 7.9, 7.95, team, 0.4);   // team band
    for(let z=-15.9; z<16; z+=2.125) onSlope(1.6, 0.02, 0.05, concD, s*6.97, 0.2, z);       // walkway joints
    // outer railing: posts, three rails, balusters
    for(let k=0;k<=16;k++){ const z = -17+k*2.125; add(box(0.14, 1.22, 0.14, 0.02), steel, s*7.68, H(z)+0.81, z); }
    sideS(s, 1.42, 1.3, -17.55, 17.55, 7.6, 7.76, steel, 0.4);
    sideS(s, 0.84, 0.78, -17.55, 17.55, 7.645, 7.715, steel, 0.4);
    sideS(s, 0.38, 0.32, -17.55, 17.55, 7.645, 7.715, steel, 0.4);
    const balG = new THREE.BoxGeometry(0.045, 0.94, 0.045);
    for(let z=-17.3; z<17.35; z+=0.3){
      if(Math.abs(((z+17) % 2.125 + 2.125) % 2.125) < 0.12 || Math.abs(((z+17) % 2.125 + 2.125) % 2.125 - 2.125) < 0.12) continue;
      add(balG, steel, s*7.68, H(z)+0.81, z);
    }
  });

  // =====================================================================
  // LAMP POSTS fixed to the railings
  // =====================================================================
  function lamp(s, z, xPole, baseY, clampY, armLen){
    const top = baseY + 5.4;
    add(box(0.36, 0.06, 0.36, 0.01), darkS, s*xPole, baseY+0.03, z);
    add(cyl(0.07, 0.1, 5.4, 8), darkS, s*xPole, baseY+2.7, z);
    if(clampY != null) add(box(0.3, 0.12, 0.14, 0.02), darkS, s*(xPole+0.15), clampY, z);
    const arm = add(box(armLen, 0.09, 0.09, 0.01), darkS, s*(xPole - armLen/2 + 0.05), top-0.05, z);
    member(V(s*xPole, top-0.9, z), V(s*(xPole-armLen*0.55), top-0.08, z), 0.06, 0.06, darkS);
    add(box(0.65, 0.16, 0.32, 0.03), darkS, s*(xPole-armLen+0.1), top-0.1, z);
    add(box(0.5, 0.04, 0.24, 0.01), mats.lamp, s*(xPole-armLen+0.1), top-0.2, z);
    add(cyl(0.12, 0.12, 0.06, 8), darkS, s*xPole, top+0.0, z);
  }
  SIDES.forEach(s => {
    [-10.625, -2.125, 2.125, 10.625].forEach(z => lamp(s, z, 7.48, H(z)+0.2, H(z)+1.36, 1.05));
    SIDES.forEach(e => lamp(s, e*18.0, 7.55, H(e*ZA)+1.89, null, 2.0));
  });
}});
