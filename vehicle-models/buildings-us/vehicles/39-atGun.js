registerVehicle({ id:'atGun', name:'Anti-tank emplacement', nation:'United States', role:'Fixed anti-armour defence', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, T8 = Math.tan(PI/8);
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const conc   = paint(0x8f8a7e), concD = paint(0x6f6b63), concL = paint(0x9d988b);
  const slabM  = paint(0x77736b), joint = M(0x55524c);
  const od     = paint(0x4d5636), odD = paint(0x3d452b), odL = paint(0x58623f);
  const bags   = [paint(0xa8946a), paint(0x9b895f), paint(0xb09c72)];
  const hesco  = paint(0xb3a178), soil = paint(0x6a5a41);
  const wire   = M(0x3c3c38, {roughness:0.6});
  const steel  = mats.steel, dark = mats.dark, glass = mats.glass, team = mats.team;
  const netM   = paint(0x5a5e38, {side:THREE.DoubleSide});
  const garn   = [paint(0x6c6442), paint(0x485029), paint(0x7a7350)];
  const rust   = paint(0x6b5646), rustD = M(0x4a3d33);
  const brassM = mats.brass, treadM = paint(0x5e5d58);
  const white  = M(0xd8d6cc), yellow = M(0xc9a227), lamp = mats.lamp;

  // ---------- dimensions ----------
  const DS = 9.8;                      // slab flat distance (lot 19.6 m)
  const Y0 = 0.3;                      // slab top
  const FL = 0.5;                      // pit floor top
  const DO = 8.9, DT = 8.0, DI = 6.4, YT = 4.5;   // parapet: outer foot, outer top, inner face, wall top
  const YC = YT + 0.14;                // coping top
  const SA = Math.atan((DO-DT)/(YT-Y0)), cA = Math.cos(SA), sA = Math.sin(SA);
  const xs = y => DO - (y - Y0)*Math.tan(SA);      // outer slope radial position at height y
  const hl = d => d*T8;                             // half length of an octagon side at flat distance d
  const oct = d => { const p=[]; for(let i=0;i<8;i++){ const a = PI/8 + i*PI/4, r = d/Math.cos(PI/8); p.push([Math.cos(a)*r, Math.sin(a)*r]); } return p; };

  // side frames: local +x = outward normal, +z = along the side
  const sides = [];
  for(let k=0;k<8;k++){ const g = group(0,0,0); g.rotation.y = -k*PI/4; sides.push(g); }
  // box lying flush on the outer slope of a side (off = gap from the surface to the box's inner face)
  function slopeBox(g, y, z, w, h, t, mat, off=0, bev=0.02){
    const m = add(box(t, h, w, bev), mat, xs(y) + (off + t/2)*cA, y + (off + t/2)*sA, z, g);
    m.rotation.z = SA; return m;
  }
  // cylinder along local z / x
  const cylZ = (r, len, x, y, z, mat, g, seg=10) => { const m = add(cyl(r, r, len, seg), mat, x, y, z, g); m.rotation.x = PI/2; return m; };
  const cylXg = (r, len, x, y, z, mat, g, seg=10) => { const m = add(cyl(r, r, len, seg), mat, x, y, z, g); m.rotation.z = PI/2; return m; };

  // ================= BASE SLAB AND PARAPET =================
  plate(oct(DS), 0, Y0, slabM, undefined, 0.06).name = 'slab';
  plate(oct(DI+0.1), Y0-0.05, FL, concD, undefined, 0.03).name = 'pitFloor';

  sides.forEach((g,k) => {
    const bot = [[DI,-hl(DI)],[DO,-hl(DO)],[DO,hl(DO)],[DI,hl(DI)]];
    const top = [[DI,-hl(DI)],[DT,-hl(DT)],[DT,hl(DT)],[DI,hl(DI)]];
    frustum(bot, top, Y0-0.02, YT, conc, g).name = 'wall'+k;
    const a = DI-0.12, b = DT+0.12;
    const cp = [[a,-hl(a)],[b,-hl(b)],[b,hl(b)],[a,hl(a)]];
    frustum(cp, cp, YT-0.04, YC, concL, g).name = 'coping'+k;
    // coping joints
    for(const z of [-hl(7.3)*0.5, hl(7.3)*0.5]) add(box(b-a-0.05, 0.03, 0.05, 0.005), joint, (a+b)/2, YC+0.005, z, g);
    // steel edge angle round the slab, with bolts
    const el = hl(DS)*2 - 0.3;
    add(box(0.08, 0.12, el, 0.01), steel, DS - 0.02, Y0 - 0.04, 0, g);
    for(let i=0;i<6;i++) add(box(0.05, 0.06, 0.06, 0.005), dark, DS + 0.03, Y0 - 0.06, -el/2 + 0.4 + i*(el-0.8)/5, g);
    // lifting anchors cast into the coping
    for(const z of [-hl(6.5)*0.75, hl(6.5)*0.75]) add(new THREE.TorusGeometry(0.08, 0.025, 4, 8), steel, 6.5, YC + 0.02, z, g).rotation.y = PI/2;
    // steel base angle where the wall meets the slab, with anchor bolts
    const bl = hl(DO)*2 - 0.5;
    add(box(0.14, 0.12, bl, 0.01), steel, DO+0.02, Y0+0.06, 0, g);
    for(let i=0;i<9;i++) add(cyl(0.035,0.035,0.06,6), dark, DO+0.08, Y0+0.12, -bl/2 + 0.2 + i*(bl-0.4)/8, g);
  });

  // ================= OUTER SLOPE DETAIL =================
  const bandY = 3.6, plateYs = [1.15, 2.42];
  sides.forEach((g,k) => {
    // vertical expansion joints
    for(const z of [-1.08, 1.08]) slopeBox(g, (Y0+YT)/2, z, 0.07, (YT-Y0)/cA - 0.25, 0.03, joint, -0.01, 0.005);
    // formwork tie holes
    // horizontal pour (lift) joint between the two concrete lifts
    slopeBox(g, 3.12, 0, hl(xs(3.12))*2 - 0.2, 0.06, 0.03, joint, -0.01, 0.005);
    for(const y of [3.0, 4.15]) for(const z of [-2.6, -1.75, -0.45, 0.45, 1.75, 2.6]){
      if(Math.abs(z) > hl(xs(y)) - 0.35) continue;
      if(k === 3 && z < -1.5) continue;
      slopeBox(g, y, z, 0.11, 0.11, 0.03, joint, -0.01, 0.005);
    }
    // segmented team band
    for(const z of [-2.15, 0, 2.15]) slopeBox(g, bandY, z, 1.55, 0.42, 0.06, team, -0.01, 0.015);
    // drain scuppers through the wall
    for(const z of [-1.2, 1.2]){ if(k === 3 && z > 0) continue;
      const sc = add(cyl(0.09, 0.09, 0.6, 8), steel, xs(0.5) + 0.05, 0.5, z, g); sc.rotation.z = PI/2;
      add(cyl(0.06, 0.06, 0.02, 8), dark, xs(0.5) + 0.35, 0.5, z, g).rotation.z = PI/2; }
    // bolted steel applique plates on the lower slope
    for(const z of [-2.15, 0, 2.15]){
      if(k === 3 && z !== 0) continue;               // ladder and door on side 3
      for(const plateY of plateYs){
        slopeBox(g, plateY, z, 1.6, 1.15, 0.1, odL, -0.01, 0.03);
        for(const dz of [-0.62, -0.21, 0.21, 0.62]) for(const dy of [-0.42, 0, 0.42])
          slopeBox(g, plateY + dy*cA, z + dz, 0.09, 0.09, 0.05, dark, 0.08, 0.01);
      }
    }
  });

  // ================= PARAPET TOP: SANDBAGS AND HESCO =================
  const BAG = [0.66, 0.28, 0.4];
  function bagRow(g, x, y, z0, z1, stagger, skip){
    const P = BAG[0] + 0.01;
    const n = Math.floor((z1 - z0) / P);
    const start = (z0 + z1)/2 - (n-1)*P/2 + (stagger ? P/2 : 0);
    for(let i=0;i<n - (stagger?1:0);i++){
      const z = start + i*P;
      if(skip && skip(z)) continue;
      const m = add(box(BAG[0], BAG[1], BAG[2], 0.09), bags[(i + Math.round(x*7) + Math.round(y*11)) % 3], x, y, z, g);
      m.rotation.y = (rnd()-0.5)*0.06;
    }
  }
  const bagSides = [6,7,0,1,2], hescoSides = [3,4,5];
  // stepped sandbag berm along the outer edge: 4 courses
  const berm = [[7.77, 7.38, 6.99], [7.7, 7.31, 6.92], [7.64, 7.25, 6.86], [7.5, 7.11], [7.3]];
  bagSides.forEach(k => {
    const g = sides[k];
    for(let L=0; L<berm.length; L++){
      const y = YC + BAG[1]/2 + L*BAG[1] - 0.01;
      berm[L].forEach(x => bagRow(g, x, y, -hl(x) + 0.08, hl(x) - 0.08, L % 2 === 1, null));
    }
  });
  // HESCO bastion units on the rear sides
  const HX = 7.5, HS = 1.0;
  hescoSides.forEach(k => {
    const g = sides[k];
    for(let i=0;i<6;i++){
      const z = -2.55 + i*1.02;
      if(k === 3 && i === 0) continue;               // gap for the ladder
      const y0 = YC - 0.01;
      add(box(HS-0.04, HS-0.02, HS-0.04, 0.03), hesco, HX, y0 + HS/2, z, g);
      add(box(HS-0.16, 0.04, HS-0.16, 0.01), soil, HX, y0 + HS - 0.01, z, g);
      // corner posts
      for(const dx of [-1,1]) for(const dz of [-1,1]) add(box(0.05, HS, 0.05, 0.01), wire, HX + dx*(HS/2-0.03), y0 + HS/2, z + dz*(HS/2-0.03), g);
      // weld mesh on the outer and inner faces
      for(const dx of [-1,1]){
        for(const f of [-0.3, -0.1, 0.1, 0.3]) add(box(0.03, HS-0.04, 0.03, 0.005), wire, HX + dx*(HS/2-0.01), y0 + HS/2, z + f*HS, g);
        for(const f of [0.25, 0.5, 0.75]) add(box(0.03, 0.03, HS-0.06, 0.005), wire, HX + dx*(HS/2-0.01), y0 + f*HS, z, g);
      }
      // top rim wires
      for(const dz of [-1,1]) add(box(HS-0.04, 0.03, 0.03, 0.005), wire, HX, y0 + HS - 0.02, z + dz*(HS/2-0.02), g);
    }
  });

  // safety railing along the inner edge
  [2,3,4,5,6].forEach(k => {
    const g = sides[k], z0 = k === 3 ? -0.6 : -hl(6.36) + 0.3, z1 = hl(6.36) - 0.3, n = k === 3 ? 3 : 5;
    for(let i=0;i<n;i++) add(box(0.06, 1.0, 0.06, 0.01), steel, 6.36, YC + 0.5, z0 + i*(z1 - z0)/(n-1), g);
    for(const y of [0.5, 0.98]) add(box(0.05, 0.05, z1 - z0 + 0.06, 0.005), yellow, 6.36, YC + y, (z0 + z1)/2, g);
  });
  // second HESCO tier on the rear face
  for(const g of [sides[3], sides[4]]){
    for(let i=1;i<5;i++){
      const z = -2.55 + i*1.02, y0 = YC + HS - 0.02;
      add(box(HS-0.04, HS-0.02, HS-0.04, 0.03), hesco, HX + 0.05, y0 + HS/2, z, g);
      add(box(HS-0.16, 0.04, HS-0.16, 0.01), soil, HX + 0.05, y0 + HS - 0.01, z, g);
      for(const dx of [-1,1]) for(const dz of [-1,1]) add(box(0.05, HS, 0.05, 0.01), wire, HX + 0.05 + dx*(HS/2-0.03), y0 + HS/2, z + dz*(HS/2-0.03), g);
      for(const dx of [-1,1]){
        for(const f of [-0.3, -0.1, 0.1, 0.3]) add(box(0.03, HS-0.04, 0.03, 0.005), wire, HX + 0.05 + dx*(HS/2-0.01), y0 + HS/2, z + f*HS, g);
        for(const f of [0.25, 0.5, 0.75]) add(box(0.03, 0.03, HS-0.06, 0.005), wire, HX + 0.05 + dx*(HS/2-0.01), y0 + f*HS, z, g);
      }
    }
  }

  // ================= INNER FACE: LOCKERS, LAMPS, CONDUIT =================
  function locker(g, z){
    const x = DI, y0 = FL + 0.2, w = 1.25, h = 1.35;
    // concrete surround
    add(box(0.14, 0.14, w + 0.3, 0.02), concL, x - 0.06, y0 + h + 0.07, z, g);
    add(box(0.14, 0.12, w + 0.3, 0.02), concL, x - 0.06, y0 - 0.06, z, g);
    for(const s of [-1,1]) add(box(0.14, h, 0.14, 0.02), concL, x - 0.06, y0 + h/2, z + s*(w/2 + 0.08), g);
    // steel locker body and doors
    add(box(0.3, h, w, 0.03), odD, x - 0.13, y0 + h/2, z, g);
    for(const s of [-1,1]){
      add(box(0.04, h - 0.1, w/2 - 0.05, 0.01), od, x - 0.3, y0 + h/2, z + s*(w/4), g);
      add(box(0.05, 0.22, 0.05, 0.01), dark, x - 0.34, y0 + h/2, z + s*0.09, g);
      for(const hy of [0.25, h - 0.25]) add(box(0.06, 0.12, 0.05, 0.01), dark, x - 0.3, y0 + hy, z + s*(w/2 - 0.04), g);
    }
    add(box(0.02, 0.1, w - 0.2, 0.005), yellow, x - 0.33, y0 + h - 0.2, z, g);
    add(box(0.06, 0.1, 0.08, 0.01), brassM, x - 0.37, y0 + h/2 - 0.2, z, g);
    for(const s of [-1,1]) for(let i=0;i<3;i++) add(box(0.03, 0.04, w/2 - 0.2, 0.005), dark, x - 0.33, y0 + 0.2 + i*0.1, z + s*(w/4), g);
  }
  function lampAt(g, z, y){
    const x = DI;
    add(box(0.2, 0.08, 0.08, 0.01), dark, x - 0.1, y, z, g);
    add(box(0.22, 0.2, 0.32, 0.03), odD, x - 0.28, y - 0.02, z, g);
    add(box(0.03, 0.14, 0.24, 0.01), lamp, x - 0.4, y - 0.02, z, g);
    for(const dz of [-0.07, 0.07]) add(box(0.03, 0.2, 0.02, 0.005), wire, x - 0.42, y - 0.02, z + dz, g);
  }
  sides.forEach((g,k) => {
    // panel joints and floor weep holes
    for(const z of [-1.95, 1.95]) add(box(0.03, YT - FL - 0.05, 0.06, 0.005), joint, DI - 0.005, FL + (YT-FL)/2, z, g);
    for(const z of [-1.4, 0, 1.4]) add(box(0.04, 0.12, 0.2, 0.005), dark, DI - 0.01, FL + 0.08, z, g);
    // conduit with clips
    const cl = hl(DI - 0.08)*2 - 0.1;
    cylZ(0.045, cl, DI - 0.08, YT - 0.22, 0, steel, g, 8);
    for(const z of [-cl*0.4, -cl*0.13, cl*0.13, cl*0.4]) add(box(0.1, 0.12, 0.06, 0.01), dark, DI - 0.05, YT - 0.22, z, g);
    lampAt(g, k === 3 ? 0.4 : 0, YT - 0.55);
    if(k !== 3) lampAt(g, 0, FL + 2.35);
    add(box(0.14, 0.32, 0.26, 0.02), odD, DI - 0.07, YT - 0.38, k === 3 ? 0.9 : 0.5, g);      // junction box on the conduit
    if(k !== 3){ locker(g, -1.3); locker(g, 1.3); }
  });

  // ================= ACCESS: STAIRS, DOORS, LADDER (side 3) =================
  {
    const g = sides[3];
    const N = 11, run = 0.28, rise = (YT - FL)/12, sx0 = DI - 1.1;
    for(let i=0;i<N;i++){
      const top = YT - (i+1)*rise, z = -2.25 + i*run + run/2;
      add(box(1.1, top - FL + 0.01, run + 0.01, 0.02), concL, sx0 + 0.55, FL + (top - FL)/2, z, g);
      add(box(1.1, 0.03, 0.06, 0.005), yellow, sx0 + 0.55, top + 0.01, z - run/2 + 0.04, g);   // nosing
    }
    // landing block up to the coping
    add(box(1.1, YC - FL, 0.3, 0.02), concL, sx0 + 0.55, FL + (YC - FL)/2, -2.25 - 0.15 + 0.01, g);
    // handrail
    const posts = [];
    for(let i=0;i<N;i+=2){
      const top = YT - (i+1)*rise, z = -2.25 + i*run + run/2;
      add(box(0.06, 1.0, 0.06, 0.01), steel, sx0 + 0.04, top + 0.5, z, g); posts.push([z, top + 1.0]);
    }
    const [zA, yA] = posts[0], [zB, yB] = posts[posts.length-1];
    const rl = Math.hypot(zB - zA, yB - yA) + 0.1;
    const rail = add(box(0.06, 0.06, rl, 0.01), steel, sx0 + 0.04, (yA + yB)/2, (zA + zB)/2, g);
    rail.rotation.x = Math.atan2(yA - yB, zB - zA);
    // inner armoured door to the tunnel
    const dz = 1.45;
    add(box(0.1, 2.25, 1.45, 0.02), steel, DI - 0.04, FL + 1.12, dz, g);
    add(box(0.08, 2.0, 1.15, 0.02), odD, DI - 0.1, FL + 1.0, dz, g);
    for(const hy of [0.4, 1.6]) add(box(0.08, 0.18, 0.08, 0.01), dark, DI - 0.14, FL + hy, dz + 0.55, g);
    add(box(0.06, 0.06, 0.3, 0.01), dark, DI - 0.16, FL + 1.0, dz - 0.35, g);
    add(box(0.03, 0.18, 0.8, 0.005), team, DI - 0.145, FL + 1.75, dz, g);
    // outer portal with armoured door
    const pz = 1.8, px1 = 9.55;
    add(box(px1 - 7.5, 2.6, 2.3, 0.06), concL, (px1 + 7.5)/2, Y0 + 1.3 - 0.01, pz, g);
    add(box(px1 - 7.5 + 0.1, 0.22, 2.5, 0.04), conc, (px1 + 7.5)/2 + 0.05, Y0 + 2.6 + 0.1, pz, g);
    add(box(0.08, 2.1, 1.4, 0.02), steel, px1 + 0.03, Y0 + 1.08, pz, g);
    add(box(0.07, 1.95, 1.2, 0.02), odD, px1 + 0.08, Y0 + 1.0, pz, g);
    for(const hy of [0.35, 1.0, 1.65]) add(box(0.08, 0.16, 0.08, 0.01), dark, px1 + 0.13, Y0 + hy, pz + 0.57, g);
    add(box(0.05, 0.05, 0.32, 0.01), dark, px1 + 0.14, Y0 + 1.0, pz - 0.35, g);
    add(box(0.03, 0.16, 0.9, 0.005), team, px1 + 0.125, Y0 + 1.7, pz, g);
    add(box(0.25, 0.12, 0.3, 0.02), odD, px1 + 0.12, Y0 + 2.3, pz, g);
    add(box(0.03, 0.08, 0.22, 0.005), lamp, px1 + 0.25, Y0 + 2.26, pz, g);
    add(box(0.02, 0.22, 0.5, 0.005), white, px1 + 0.12, Y0 + 2.05, pz - 0.75, g);
    // ladder up the outer slope
    const lz = -2.4, sl = (YT - Y0)/cA + 0.6, lmid = (Y0 + YT)/2 + 0.25;
    for(const s of [-1,1]) slopeBox(g, lmid, lz + s*0.25, 0.06, sl, 0.07, steel, 0.12, 0.01);
    for(let i=0;i<14;i++){
      const y = Y0 + 0.25 + i*0.3*cA;
      const r = add(cyl(0.025, 0.025, 0.5, 6), steel, xs(y) + 0.155*cA, y + 0.155*sA, lz, g); r.rotation.x = PI/2;
    }
    for(const y of [0.7, 1.7, 2.7, 3.7, 4.4]) for(const s of [-1,1]) slopeBox(g, y, lz + s*0.25, 0.06, 0.08, 0.13, dark, 0, 0.005);
  }

  // ================= ANTI-TANK HEDGEHOGS =================
  const Lh = 1.7, up = new THREE.Vector3(1,1,1).normalize();
  function hedgehog(g, x, z, rot){
    const H = group(x, Y0 + Lh*0.289 + 0.02, z, g);
    H.quaternion.setFromUnitVectors(up, new THREE.Vector3(0,1,0));
    const H2 = group(0,0,0,H); H2.rotateOnAxis(up, rot);
    const axes = [[1,0,0],[0,1,0],[0,0,1]];
    axes.forEach((a,i) => {
      const web = add(box(i===0?Lh:0.04, i===1?Lh:0.04, i===2?Lh:0.04, 0.005), rust, 0,0,0, H2);
      // flanges: offset along a perpendicular axis
      const p = axes[(i+1)%3];
      for(const s of [-1,1]){
        const dims = [0.18,0.18,0.18]; dims[i] = Lh; dims[(i+1)%3] = 0.03;
        add(box(dims[0], dims[1], dims[2], 0.005), rust, p[0]*s*0.09, p[1]*s*0.09, p[2]*s*0.09, H2);
      }
    });
    add(box(0.26, 0.26, 0.26, 0.02), rustD, 0,0,0, H2);
    // anchor plates under the three feet
    H.updateMatrixWorld(true); g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    axes.forEach(a => {
      const v = new THREE.Vector3(-a[0], -a[1], -a[2]).multiplyScalar(Lh/2).applyMatrix4(H2.matrixWorld).applyMatrix4(inv);
      add(box(0.36, 0.05, 0.36, 0.01), dark, v.x, Y0 + 0.02, v.z, g);
    });
  }
  sides.forEach((g,k) => {
    const zs = k === 3 ? [0] : [-2.6, 0, 2.6];
    zs.forEach((z,i) => hedgehog(g, 9.03, z, 0.4 + k*0.7 + i*1.3));
  });

  // ================= PIT FLOOR AND PLINTH =================
  const TX = -1.0;                       // turret centre x
  const PR = 3.4;
  const TGY = 6.2;                       // turret base height (raised barbette)
  const P1 = 3.9, PT = TGY - 0.45, DR = 3.2; // concrete drum top, steel ring-mount drum top and radius
  add(cyl(PR, PR + 0.15, P1 - FL + 0.02, 24), conc, TX, FL + (P1 - FL)/2 - 0.01, 0).name = 'plinth';
  add(cyl(PR - 0.05, PR, 0.12, 24), concL, TX, P1, 0);
  // concrete drum: horizontal lift joints and vertical seams
  for(const y of [1.65, 2.8]) add(cyl(PR + 0.02 + 0.15*(1 - (y - FL)/(P1 - FL)), PR + 0.02 + 0.15*(1 - (y - FL)/(P1 - FL)), 0.05, 24), joint, TX, y, 0);
  for(let i=0;i<8;i++){ const a = (i+0.5)/8*PI*2, r = PR + 0.08; const m = add(box(0.05, P1 - FL - 0.2, 0.08, 0.005), joint, TX + Math.cos(a)*r, FL + (P1 - FL)/2, Math.sin(a)*r); m.rotation.y = -a; }
  // steel ring-mount drum with stiffener ribs, bolted bands and team panels
  add(cyl(DR, DR, PT - P1, 32), odD, TX, (P1 + PT)/2, 0).name = 'ringDrum';
  add(cyl(DR + 0.08, DR + 0.08, 0.16, 32), steel, TX, P1 + 0.14, 0);
  add(cyl(DR + 0.06, DR + 0.06, 0.12, 32), steel, TX, PT - 0.1, 0);
  for(let i=0;i<16;i++){
    const a = (i+0.5)/16*PI*2;
    const rb = add(box(0.18, PT - P1 - 0.3, 0.12, 0.01), od, TX + Math.cos(a)*(DR + 0.07), (P1 + PT)/2, Math.sin(a)*(DR + 0.07)); rb.rotation.y = -a;
    for(const y of [P1 + 0.14, PT - 0.1]){ const b = add(box(0.06, 0.07, 0.07, 0.01), dark, TX + Math.cos(a + PI/16)*(DR + 0.1), y, Math.sin(a + PI/16)*(DR + 0.1)); b.rotation.y = -a; }
    if(i % 2 === 0){ const tp = add(box(0.06, 0.4, 0.95, 0.01), team, TX + Math.cos(a + PI/16)*(DR + 0.02), PT - 0.5, Math.sin(a + PI/16)*(DR + 0.02)); tp.rotation.y = -(a + PI/16); }
  }
  // armoured access hatch in the drum (right rear)
  { const a = 0.75*PI, hx = TX + Math.cos(a)*(DR + 0.05), hz = Math.sin(a)*(DR + 0.05);
    const fr = add(box(0.1, 1.35, 1.0, 0.02), steel, hx, P1 + 0.95, hz); fr.rotation.y = -a;
    const dr = add(box(0.08, 1.15, 0.8, 0.02), od, TX + Math.cos(a)*(DR + 0.1), P1 + 0.95, Math.sin(a)*(DR + 0.1)); dr.rotation.y = -a;
    for(const dy of [-0.35, 0.35]){ const hg = add(box(0.08, 0.14, 0.08, 0.01), dark, TX + Math.cos(a - 0.12)*(DR + 0.15), P1 + 0.95 + dy, Math.sin(a - 0.12)*(DR + 0.15)); hg.rotation.y = -a; }
    const hd = add(box(0.06, 0.06, 0.28, 0.01), dark, TX + Math.cos(a + 0.08)*(DR + 0.16), P1 + 0.95, Math.sin(a + 0.08)*(DR + 0.16)); hd.rotation.y = -a;
  }
  add(cyl(3.25, 3.25, 0.3, 32), steel, TX, PT + 0.15, 0).name = 'ring';
  for(let i=0;i<32;i++){ const a = i/32*PI*2; add(cyl(0.05,0.05,0.08,6), dark, TX + Math.cos(a)*3.32, PT + 0.06, Math.sin(a)*3.32); }
  // plinth ladder (rear) up to the ring, stood off the steel drum on brackets, and drainage ring
  const LX = TX - PR - 0.12, nR = Math.floor((PT - 0.25 - FL - 0.35)/0.3) + 1;
  for(let i=0;i<nR;i++) cylZ(0.025, 0.5, LX, FL + 0.35 + i*0.3, 0, steel, undefined, 6);
  for(const s of [-1,1]) add(box(0.05, PT - FL - 0.05, 0.05, 0.01), steel, LX, FL + (PT - FL - 0.05)/2, s*0.25);
  for(const y of [P1 + 0.55, PT - 0.45]) for(const s of [-1,1]) add(box(PR + 0.12 - DR + 0.04, 0.06, 0.06, 0.01), dark, TX - (PR + 0.12 + DR)/2, y, s*0.25);
  for(const y of [1.5, 3.0]) for(const s of [-1,1]) add(box(0.14, 0.06, 0.06, 0.01), dark, LX + 0.06, y, s*0.25);
  { const dr = add(new THREE.TorusGeometry(PR + 0.45, 0.22, 3, 40), dark, TX, FL, 0); dr.rotation.x = PI/2; dr.scale.z = 0.12; }
  for(let i=0;i<40;i++){
    const a = (i+0.5)/40*PI*2, r = PR + 0.45;
    const m = add(box(0.05, 0.04, 0.46, 0.005), steel, TX + Math.cos(a)*r, FL + 0.02, Math.sin(a)*r); m.rotation.y = -a;
  }
  // anti-slip tread plates round the plinth
  for(let i=0;i<16;i++){
    const a = (i+0.5)/16*PI*2, r = PR + 1.25;
    const m = add(box(0.95, 0.04, 1.78, 0.01), treadM, TX + Math.cos(a)*r, FL + 0.02, Math.sin(a)*r); m.rotation.y = -a;
    for(const d of [-0.3, -0.1, 0.1, 0.3]){ const t = add(box(1.6, 0.03, 0.05, 0.005), steel, TX + Math.cos(a)*(r + d), FL + 0.05, Math.sin(a)*(r + d)); t.rotation.y = -a + PI/2; }
  }
  // plinth anchor bolts
  for(let i=0;i<24;i++){ const a = i/24*PI*2; add(box(0.12, 0.1, 0.12, 0.01), dark, TX + Math.cos(a)*(PR + 0.14), FL + 0.06, Math.sin(a)*(PR + 0.14)); }
  // floor drain grates
  for(const a of [PI/8 + PI/2, PI/8 + PI, PI/8 + 3*PI/2, PI/8]){
    const r = 5.9, gx = Math.cos(a)*r, gz = Math.sin(a)*r;
    const fr = add(box(0.6, 0.03, 0.6, 0.01), dark, gx, FL + 0.01, gz); fr.rotation.y = -a;
    for(const d of [-0.2, -0.07, 0.07, 0.2]){ const b = add(box(0.03, 0.03, 0.52, 0.005), steel, gx + Math.cos(a)*d, FL + 0.03, gz + Math.sin(a)*d); b.rotation.y = -a; }
    const rim = add(box(0.66, 0.02, 0.05, 0.005), steel, gx - Math.sin(a)*0.3, FL + 0.02, gz + Math.cos(a)*0.3); rim.rotation.y = -a;
  }
  // floor slab seams and tie-down rings
  for(let k=0;k<8;k++){
    const a = PI/8 + k*PI/4, r0 = PR + 0.8, r1 = DI/Math.cos(PI/8) - 0.1;
    const m = add(box(r1 - r0, 0.02, 0.05, 0.003), joint, Math.cos(a)*(r0+r1)/2, FL + 0.005, Math.sin(a)*(r0+r1)/2);
    m.rotation.y = -a;
    const ar = 5.4, ax = Math.cos(a)*ar, az = Math.sin(a)*ar;
    add(cyl(0.12,0.12,0.03,8), dark, ax, FL + 0.01, az);
    const ring = add(new THREE.TorusGeometry(0.09, 0.02, 4, 8), steel, ax, FL + 0.05, az); ring.rotation.y = -a;
  }

  // ================= TURRET =================
  const TG = group(TX, TGY, 0);
  const tb = [[2.8,-1.6],[2.8,1.6],[1.3,2.9],[-3.0,2.9],[-3.4,2.4],[-3.4,-2.4],[-3.0,-2.9],[1.3,-2.9]];
  const tt = [[2.2,-1.25],[2.2,1.25],[1.0,2.45],[-2.8,2.45],[-3.15,2.05],[-3.15,-2.05],[-2.8,-2.45],[1.0,-2.45]];
  const TH = 2.0;
  frustum(tb, tt, 0, TH, od, TG).name = 'turret';
  add(cyl(3.0, 3.05, 0.28, 24), odD, 0, -0.12, 0, TG);
  for(let i=0;i<24;i++){ const a = i/24*PI*2; add(box(0.1,0.1,0.1,0.01), dark, Math.cos(a)*3.04, -0.08, Math.sin(a)*3.04, TG); }
  // roof panels
  add(box(2.2, 0.06, 2.6, 0.02), odL, -0.9, TH + 0.02, 0, TG);
  add(box(1.0, 0.05, 1.4, 0.02), odD, -2.4, TH + 0.02, 0.9, TG);
  add(box(1.0, 0.05, 1.4, 0.02), odD, -2.4, TH + 0.02, -0.9, TG);
  // bustle (ready-round magazine) with blow-out panels and stowage basket
  add(box(1.3, 1.45, 4.0, 0.08), od, -3.85, 1.0, 0, TG).name = 'bustle';
  for(const z of [-1.2, 0, 1.2]) add(box(1.1, 0.05, 1.05, 0.02), odL, -3.85, 1.74, z, TG);
  for(const z of [-1.0, 1.0]) add(box(0.06, 0.5, 1.4, 0.02), odD, -4.52, 1.1, z, TG);
  for(const z of [-1.0, 1.0]) for(let i=0;i<5;i++) add(box(0.04, 0.04, 1.2, 0.005), dark, -4.57, 0.92 + i*0.09, z, TG);
  // basket: posts and rails on top of the bustle
  const bk = [[-3.3,-1.95],[-4.45,-1.95],[-4.45,1.95],[-3.3,1.95]];
  bk.forEach(([x,z]) => add(box(0.05, 0.45, 0.05, 0.01), steel, x, 1.95, z, TG));
  for(const y of [1.95, 2.15]){
    add(box(0.04, 0.04, 3.9, 0.005), steel, -4.45, y, 0, TG);
    for(const z of [-1.95, 1.95]) add(box(1.15, 0.04, 0.04, 0.005), steel, -3.875, y, z, TG);
  }
  for(let i=0;i<7;i++) add(box(0.03, 0.42, 0.03, 0.005), steel, -4.45, 1.95, -1.5 + i*0.5, TG);
  // stowed gear inside the basket (strapped)
  add(box(0.9, 0.3, 1.2, 0.08), mats.canvas, -3.9, 1.93, -1.1, TG);
  add(box(0.7, 0.32, 0.5, 0.03), odD, -3.85, 1.94, 0.3, TG);
  add(box(0.8, 0.28, 0.9, 0.08), mats.canvas, -3.95, 1.92, 1.25, TG);
  for(const z of [-1.4, -0.8, 0.3, 1.0, 1.5]) add(box(1.0, 0.36, 0.06, 0.01), dark, -3.9, 1.93, z, TG);   // ratchet straps

  // turret side helper (faces slope inward 0.45 m over 2 m)
  const tA = Math.atan(0.225);
  function tSide(s, x, y, len, h, t, mat, off=0, bev=0.02){
    const zf = 2.9 - 0.225*y;
    const m = add(box(len, h, t, bev), mat, x, y + (off + t/2)*Math.sin(tA), s*(zf + (off + t/2)*Math.cos(tA)), TG);
    m.rotation.x = -s*tA; return m;
  }
  for(const s of [-1,1]){
    // add-on reactive armour tiles, two rows
    for(const y of [0.42, 0.97]) for(let i=0;i<7;i++){
      const x = -2.48 + i*0.5;
      tSide(s, x, y, 0.46, 0.5, 0.14, i % 2 ? odL : od, -0.01, 0.025);
      tSide(s, x, y + 0.12, 0.07, 0.07, 0.04, dark, 0.13, 0.01);
      tSide(s, x, y - 0.12, 0.07, 0.07, 0.04, dark, 0.13, 0.01);
    }
    tSide(s, -0.95, 1.55, 1.6, 0.34, 0.05, team, -0.01, 0.01);
    tSide(s, 0.75, 1.55, 0.6, 0.34, 0.05, team, -0.01, 0.01);
    // grab handles along the roof edge
    for(const x of [-2.2, -1.2, -0.2]){
      for(const dx of [-0.2, 0.2]) add(box(0.04, 0.14, 0.04, 0.005), steel, x + dx, TH + 0.07, s*2.3, TG);
      add(box(0.44, 0.04, 0.04, 0.005), steel, x, TH + 0.14, s*2.3, TG);
    }
    // lifting eyes
    for(const x of [-2.6, 0.7]) add(box(0.16, 0.14, 0.05, 0.01), dark, x, TH + 0.07, s*2.15, TG);
    // smoke grenade launchers
    add(box(0.55, 0.14, 0.5, 0.02), odD, 1.15, TH + 0.07, s*1.75, TG);
    for(const dz of [-0.12, 0.12]) for(const dy of [0, 0.15]){
      const tube = add(cyl(0.07, 0.07, 0.38, 8), dark, 1.3, TH + 0.25 + dy, s*1.75 + dz, TG);
      tube.rotation.z = -PI/2 + 0.45; tube.rotation.x = s*0.2;
    }
    add(box(0.3, 0.32, 0.36, 0.02), odD, 1.05, TH + 0.22, s*1.75, TG);
    // antenna base and whip
    add(cyl(0.1, 0.13, 0.2, 8), dark, -2.4, TH + 0.1, s*1.85, TG);
    add(cyl(0.05, 0.05, 0.3, 6), steel, -2.4, TH + 0.35, s*1.85, TG);
    add(cyl(0.015, 0.025, 2.6, 5), dark, -2.4, TH + 1.8, s*1.85, TG);
  }
  // reactive tiles on the bustle sides
  for(const s of [-1,1]) for(const x of [-4.15, -3.55]) for(const y of [0.65, 1.3]){
    add(box(0.5, 0.55, 0.12, 0.02), y > 1 ? od : odL, x, y, s*2.06, TG);
    add(box(0.07, 0.07, 0.04, 0.01), dark, x, y, s*2.13, TG);
  }
  for(const y of [0.62, 1.78]) for(const z of [-0.9, -0.3, 0.3, 0.9]) add(box(0.05, 0.09, 0.09, 0.01), dark, 3.37, y, z, TG);
  // loader's periscopes
  for(const z of [-0.25, 0.25]){ add(box(0.3, 0.22, 0.3, 0.02), odD, -0.2, TH + 0.11, z - 1.0, TG); add(box(0.03, 0.1, 0.22, 0.005), glass, -0.04, TH + 0.14, z - 1.0, TG); }
  // roof edge bolts
  for(const s of [-1,1]) for(let i=0;i<9;i++) add(box(0.08, 0.05, 0.08, 0.01), dark, -2.6 + i*0.42, TH + 0.02, s*2.1, TG);
  for(let i=0;i<6;i++) add(box(0.08, 0.05, 0.08, 0.01), dark, 1.9, TH + 0.02, -1.0 + i*0.4, TG);
  // glacis bolts
  for(let i=0;i<6;i++) for(const y of [0.35, 1.75]){
    const z = -1.35 + i*0.54; if(Math.abs(z) < 1.2 && y > 1) continue;
    const xf = 2.8 - 0.3*y;
    add(box(0.06, 0.09, 0.09, 0.01), dark, xf + 0.02, y, z, TG);
  }
  // mantlet and gun shield
  add(box(1.0, 1.5, 2.3, 0.08), odD, 2.85, 1.2, 0, TG).name = 'mantlet';
  add(box(0.25, 1.2, 1.9, 0.05), od, 3.42, 1.2, 0, TG);
  for(const z of [-0.8, 0.8]) for(const y of [0.75, 1.65]) add(box(0.05, 0.1, 0.1, 0.01), dark, 3.56, y, z, TG);
  cylXg(0.07, 0.3, 3.6, 1.2, 0.7, dark, TG, 8);              // coax MG
  add(box(0.18, 0.2, 0.3, 0.02), glass, 3.5, 1.68, -0.6, TG);  // coax sight window frame
  // gunner's primary sight
  add(box(0.9, 0.75, 0.85, 0.05), odD, 0.45, TH + 0.37, -1.2, TG);
  add(box(0.04, 0.42, 0.62, 0.01), glass, 0.91, TH + 0.4, -1.2, TG);
  for(const s of [-1,1]){ const d = add(box(0.06, 0.5, 0.4, 0.01), od, 1.05, TH + 0.4, -1.2 + s*0.5, TG); d.rotation.y = s*0.7; }
  add(box(0.7, 0.06, 0.95, 0.01), od, 0.5, TH + 0.78, -1.2, TG);
  // commander's cupola
  add(cyl(0.78, 0.82, 0.45, 12), od, -0.8, TH + 0.22, 1.3, TG);
  for(let i=0;i<8;i++){
    const a = i/8*PI*2; const m = add(box(0.06, 0.16, 0.26, 0.01), glass, -0.8 + Math.cos(a)*0.8, TH + 0.27, 1.3 + Math.sin(a)*0.8, TG); m.rotation.y = -a;
  }
  add(cyl(0.62, 0.62, 0.1, 12), odL, -0.8, TH + 0.5, 1.3, TG);
  add(box(0.25, 0.12, 0.3, 0.02), dark, -1.5, TH + 0.5, 1.3, TG);
  add(box(0.3, 0.05, 0.05, 0.01), steel, -0.6, TH + 0.58, 1.3, TG);
  // commander's independent thermal viewer
  add(cyl(0.22, 0.28, 0.5, 10), odD, 0.55, TH + 0.25, 0.55, TG);
  add(box(0.7, 0.55, 0.65, 0.05), od, 0.6, TH + 0.75, 0.55, TG);
  add(box(0.04, 0.32, 0.45, 0.01), glass, 0.96, TH + 0.76, 0.55, TG);
  add(box(0.8, 0.05, 0.72, 0.01), odD, 0.62, TH + 1.05, 0.55, TG);
  // remote weapon station (.50 cal)
  add(cyl(0.42, 0.45, 0.25, 12), odD, -1.85, TH + 0.12, -1.1, TG);
  for(const s of [-1,1]) add(box(0.45, 0.6, 0.08, 0.02), od, -1.85, TH + 0.55, -1.1 + s*0.32, TG);
  add(box(0.9, 0.3, 0.5, 0.03), odD, -1.75, TH + 0.62, -1.1, TG);
  cylXg(0.05, 1.5, -0.6, TH + 0.62, -1.1, dark, TG, 8);
  add(cyl(0.08, 0.08, 0.14, 8), dark, 0.1, TH + 0.62, -1.1, TG).rotation.z = PI/2;
  add(box(0.4, 0.3, 0.25, 0.02), odL, -1.85, TH + 0.62, -1.48, TG);
  add(box(0.35, 0.28, 0.3, 0.02), odD, -1.7, TH + 0.95, -1.1, TG);
  add(box(0.03, 0.15, 0.2, 0.005), glass, -1.51, TH + 0.95, -1.1, TG);
  // NBC filter / vent on the left rear
  add(box(0.7, 0.4, 0.45, 0.03), odD, -2.2, TH + 0.2, -1.9, TG);
  for(let i=0;i<4;i++) add(box(0.6, 0.03, 0.03, 0.005), dark, -2.2, TH + 0.08 + i*0.09, -2.14, TG);

  // ---------- main gun (exaggerated 120 mm) ----------
  const BG = group(3.5, 1.2, 0, TG);
  const gX = (r0, r1, len, x0, mat, seg=16) => { const m = add(cyl(r1, r0, len, seg), mat, x0 + len/2, 0, 0, BG); m.rotation.z = -PI/2; return m; };
  gX(0.48, 0.46, 0.55, -0.05, odD);
  gX(0.36, 0.34, 2.4, 0.45, od);
  gX(0.34, 0.48, 0.25, 2.8, odD);
  gX(0.48, 0.48, 1.0, 3.05, odD).name = 'evacuator';
  gX(0.48, 0.34, 0.25, 4.05, odD);
  gX(0.34, 0.31, 1.95, 4.25, od);
  gX(0.3, 0.3, 0.15, 6.15, odD);
  for(const x of [1.15, 2.0, 4.8, 5.6]) gX(0.39, 0.39, 0.12, x, dark);
  for(const x of [0.8, 1.6, 2.4, 5.2]) gX(0.355, 0.355, 0.03, x, odD);
  gX(0.495, 0.495, 0.22, 3.45, team);                         // team ring on the bore evacuator
  // muzzle reference sensor
  add(box(0.12, 0.14, 0.1, 0.01), dark, 5.95, 0.38, 0, BG);
  add(box(0.22, 0.1, 0.16, 0.01), odD, 5.95, 0.47, 0, BG);
  // muzzle brake
  add(box(0.95, 0.76, 0.9, 0.06), odD, 6.72, 0, 0, BG).name = 'muzzleBrake';
  for(const s of [-1,1]) for(const x of [6.5, 6.92]) add(box(0.26, 0.5, 0.05, 0.01), dark, x, 0, s*0.45, BG);
  for(const y of [-0.38, 0.38]) add(box(0.85, 0.05, 0.6, 0.01), od, 6.72, y, 0, BG);
  add(cyl(0.2, 0.2, 0.06, 12), dark, 7.2, 0, 0, BG).rotation.z = PI/2;

  // ================= OBSERVATION POST (side 1) AND SENSOR MAST (side 7) =================
  {
    const g = sides[1];
    add(box(0.72, 0.7, 1.5, 0.05), odD, 6.62, YC + 0.35, 1.5, g);
    add(box(0.5, 0.45, 0.6, 0.04), od, 6.6, YC + 0.92, 1.5, g);
    add(box(0.04, 0.25, 0.45, 0.01), glass, 6.89, YC + 0.95, 1.5, g);
    add(box(0.5, 0.05, 0.7, 0.01), odD, 6.68, YC + 1.17, 1.5, g);
    // laser rangefinder on a fixed tripod
    for(let i=0;i<3;i++){ const a = i/3*PI*2; const l = add(cyl(0.025, 0.025, 1.0, 5), steel, 6.62 + Math.cos(a)*0.2, YC + 0.48, 0.5 + Math.sin(a)*0.2, g); l.rotation.set(Math.sin(a)*0.35, 0, -Math.cos(a)*0.35); }
    add(cyl(0.06, 0.06, 0.2, 6), dark, 6.62, YC + 1.0, 0.5, g);
    add(box(0.45, 0.25, 0.3, 0.03), odD, 6.65, YC + 1.2, 0.5, g);
    for(const dz of [-0.07, 0.07]) add(cyl(0.05,0.05,0.04,8), glass, 6.9, YC + 1.2, 0.5 + dz, g).rotation.z = PI/2;
  }
  {
    const g = sides[7];
    add(box(0.6, 0.3, 0.6, 0.03), concL, 6.6, YC + 0.15, -1.3, g);
    const MH = 5.0;
    add(cyl(0.08, 0.1, MH, 8), steel, 6.6, YC + 0.3 + MH/2, -1.3, g);
    add(box(0.3, 0.25, 0.4, 0.02), odD, 6.6, YC + 1.0, -1.15, g);
    for(const y of [1.9, 3.1, 4.3]) add(cyl(0.11, 0.11, 0.08, 8), dark, 6.6, YC + y, -1.3, g);   // mast section collars
    add(box(0.4, 0.12, 0.12, 0.01), dark, 6.6, YC + MH, -1.3, g);
    for(const s of [-1,1]){
      add(box(0.25, 0.25, 0.25, 0.03), odD, 6.6, YC + MH - 0.1, -1.3 + s*0.25, g);
      add(box(0.03, 0.18, 0.18, 0.005), lamp, 6.75, YC + MH - 0.1, -1.3 + s*0.25, g);
    }
    add(cyl(0.015, 0.03, 2.4, 5), dark, 6.6, YC + MH + 1.25, -1.3, g);
    add(box(0.2, 0.12, 0.5, 0.01), team, 6.6, YC + MH - 0.6, -1.3, g);
    for(const s of [-1,1]) add(box(0.04, 0.04, 0.6, 0.005), steel, 6.6, YC + 0.32, -1.3 + s*0.3, g);
  }

  // ================= CAMOUFLAGE NET OVER THE LEFT SIDE =================
  {
    const a0 = 235/180*PI, a1 = 305/180*PI, NU = 16, NV = 6, QH = 7.5, QF = 0.66, RD = 7.4;
    const rimR = a => { const k = Math.round(a/(PI/4)); return RD / Math.cos(a - k*PI/4); };
    const rimY = a => { const k = ((Math.round(a/(PI/4)) % 8) + 8) % 8; return hescoSides.includes(k) ? YC + HS - 0.01 : YC + berm.length*BAG[1] - 0.02; };
    const R = u => { const a = a0 + (a1 - a0)*u, r = rimR(a); return new THREE.Vector3(Math.cos(a)*r, rimY(a), Math.sin(a)*r); };
    const Q = u => { const p = R(u); return new THREE.Vector3(p.x*QF, QH, p.z*QF); };
    const P = (u, v) => { const q = Q(u), r = R(u); const p = q.clone().lerp(r, v); p.y -= 0.35*Math.sin(PI*v)*(0.6 + 0.4*Math.sin(PI*u)); if(v>0 && v<1) p.y += (rnd()-0.5)*0.12; return p; };
    const pts = []; for(let j=0;j<=NV;j++){ pts.push([]); for(let i=0;i<=NU;i++) pts[j].push(P(i/NU, j/NV)); }
    const pos = [];
    for(let j=0;j<NV;j++) for(let i=0;i<NU;i++){
      const A = pts[j][i], B = pts[j][i+1], C = pts[j+1][i+1], D = pts[j+1][i];
      pos.push(A.x,A.y,A.z, B.x,B.y,B.z, C.x,C.y,C.z, A.x,A.y,A.z, C.x,C.y,C.z, D.x,D.y,D.z);
    }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ng.computeVertexNormals();
    add(ng, netM).name = 'camoNet';
    // ridge beam and poles
    for(let i=0;i<8;i++){
      const a = Q(i/8), b = Q((i+1)/8), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b) + 0.08;
      const m = add(cyl(0.06, 0.06, len, 8), steel, mid.x, QH + 0.02, mid.z);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), b.clone().sub(a).normalize());
    }
    for(const u of [0, 0.5, 1]){
      const q = Q(u);
      add(cyl(0.07, 0.07, QH - FL + 0.05, 8), steel, q.x, FL + (QH - FL)/2, q.z);
      add(box(0.3, 0.05, 0.3, 0.01), dark, q.x, FL + 0.02, q.z);
      add(cyl(0.11, 0.11, 0.12, 8), dark, q.x, QH, q.z);
    }
    // diagonal braces from the poles to the parapet top
    for(const u of [0, 1]){
      const q = Q(u), r = R(u).clone(); r.y = YC + 0.05;
      const top = new THREE.Vector3(q.x, QH - 0.8, q.z), bot = new THREE.Vector3(q.x + (r.x - q.x)*0.55, YC, q.z + (r.z - q.z)*0.55);
      const mid = top.clone().add(bot).multiplyScalar(0.5), len = top.distanceTo(bot);
      const m = add(cyl(0.04, 0.04, len, 6), steel, mid.x, mid.y, mid.z);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), bot.clone().sub(top).normalize());
    }
    // garnish patches (scrim) and rim tie-downs
    for(let n=0;n<140;n++){
      const u = 0.03 + rnd()*0.94, v = 0.08 + rnd()*0.84;
      const i = Math.min(NU-1, Math.floor(u*NU)), j = Math.min(NV-1, Math.floor(v*NV));
      const fu = u*NU - i, fv = v*NV - j;
      const A = pts[j][i], B = pts[j][i+1], C = pts[j+1][i+1], D = pts[j+1][i];
      const p = A.clone().multiplyScalar((1-fu)*(1-fv)).add(B.clone().multiplyScalar(fu*(1-fv))).add(C.clone().multiplyScalar(fu*fv)).add(D.clone().multiplyScalar((1-fu)*fv));
      const nrm = B.clone().sub(A).cross(D.clone().sub(A)).normalize(); if(nrm.y < 0) nrm.negate();
      const m = add(box(0.28 + rnd()*0.3, 0.04, 0.24 + rnd()*0.26, 0.01), garn[n % 3], p.x + nrm.x*0.02, p.y + nrm.y*0.02, p.z + nrm.z*0.02);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), nrm);
      m.rotateY(rnd()*PI);
    }
    for(let i=0;i<=8;i++){ const r = R(i/8); add(box(0.12, 0.2, 0.12, 0.01), dark, r.x, r.y - 0.05, r.z); }
  }
}});
