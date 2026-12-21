// Mining camp (standalone) — one bold mine building for RTS zoom. Lot 44 m (X) × 34 m (Z), same as the original.
// A red steel headframe with twin sheave wheels rises from a corrugated-steel collar house, backed by the hoist house
// and a big processing mill; an inclined conveyor gallery climbs from the headframe to a tall steel ore silo.
registerVehicle({ id:'mine-rts', name:'Mining camp (standalone)', nation:'United States', role:'Extracts stone and metal ore', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const root = K.root, team = mats.team, V3 = THREE.Vector3;
  const P = 0.3;                         // top of the pad
  const LX = 22, LZ = 17;                // half lot

  // ---------- materials ----------
  const padM    = paint(0x9c988e), concrete = paint(0xb9b4a8), concD = paint(0xa39e93);
  const cladT   = paint(0xcdbd96), ribT = paint(0xbcab83);           // mill / hoist / crusher house cladding (tan)
  const cladG   = paint(0xc4c7c5), ribG = paint(0xb0b4b2);           // collar house (light grey)
  const wain    = paint(0x76624b), trim = paint(0x5e4a39);
  const roofM   = paint(0xa9adab), roofR = paint(0x989c9a), membrane = paint(0xbdbdb6);
  const hf      = paint(0x93402a), hfD = paint(0x74301f);              // headframe red oxide
  const siloM   = paint(0xb5baba), siloR = paint(0xa2a7a7);
  const galv    = M(0x9aa0a0, {roughness:0.6}), galvD = M(0x7d8383, {roughness:0.6});
  const safety  = paint(0xdcae28), doorW = paint(0xdbd8ce), white = paint(0xe6e4dc);
  const glass = mats.glass, lamp = mats.lamp, steel = mats.steel, dark = mats.dark;
  const rope = M(0x262626, {roughness:0.5}), redL = M(0xc0281b, {emissive:0x400000});
  const ore = paint(0x6d6a63);

  // ---------- small helpers ----------
  function rod(a, b, r, mat, parent=root, seg=6){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize()); return m;
  }
  function bar(a, b, w, h, mat, parent=root){
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(box(L, h, w, 0.02), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(new V3(1,0,0), d.normalize()); return m;
  }
  const lerp = (a, b, t) => a + (b - a)*t;
  const lerp3 = (a, b, t) => [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)];

  // window on a wall facing ±Z (s = facing sign) or ±X
  function winZ(x, y, zf, s, w, h){
    add(box(w+0.16, h+0.16, 0.06, 0), white, x, y, zf + s*0.08);
    add(box(w, h, 0.04, 0), glass, x, y, zf + s*0.11);
    add(box(w+0.3, 0.07, 0.2, 0), white, x, y - h/2 - 0.1, zf + s*0.13);
    add(box(0.05, h, 0.05, 0), white, x, y, zf + s*0.13);
  }
  function winX(xf, s, y, z, w, h){
    add(box(0.06, h+0.16, w+0.16, 0), white, xf + s*0.08, y, z);
    add(box(0.04, h, w, 0), glass, xf + s*0.11, y, z);
    add(box(0.2, 0.07, w+0.3, 0), white, xf + s*0.13, y - h/2 - 0.1, z);
    add(box(0.05, h, 0.05, 0), white, xf + s*0.13, y, z);
  }
  // strip (clerestory) window
  function stripZ(x0, x1, y, zf, s, h){
    const w = x1 - x0, xc = (x0+x1)/2;
    add(box(w+0.16, h+0.16, 0.06, 0), white, xc, y, zf + s*0.08);
    add(box(w, h, 0.04, 0), glass, xc, y, zf + s*0.11);
    for(let x = x0; x <= x1 + 0.01; x += w/Math.max(1, Math.round(w/1.4))) add(box(0.06, h, 0.05, 0), white, x, y, zf + s*0.13);
  }
  function stripX(xf, s, z0, z1, y, h){
    const w = z1 - z0, zc = (z0+z1)/2;
    add(box(0.06, h+0.16, w+0.16, 0), white, xf + s*0.08, y, zc);
    add(box(0.04, h, w, 0), glass, xf + s*0.11, y, zc);
    for(let z = z0; z <= z1 + 0.01; z += w/Math.max(1, Math.round(w/1.4))) add(box(0.05, h, 0.06, 0), white, xf + s*0.13, y, z);
  }
  // overhead roller door (facing ±Z or ±X), bottom at y0
  function rollerZ(x, y0, zf, s, w, h){
    add(box(w, h, 0.06, 0), doorW, x, y0 + h/2, zf + s*0.08);
    for(let y = y0 + 0.5; y < y0 + h - 0.1; y += 0.5) add(box(w - 0.06, 0.04, 0.03, 0), trim, x, y, zf + s*0.125);
    add(box(w*0.5, 0.35, 0.03, 0), glass, x, y0 + h*0.62, zf + s*0.125);
    for(const k of [-1,1]) add(box(0.22, h + 0.25, 0.16, 0.02), trim, x + k*(w/2 + 0.11), y0 + (h+0.25)/2, zf + s*0.08);
    add(box(w + 0.66, 0.3, 0.16, 0.02), trim, x, y0 + h + 0.27, zf + s*0.08);
    add(box(w + 0.3, 0.55, 0.5, 0.04), galvD, x, y0 + h + 0.72, zf + s*0.25);
    add(box(0.32, 0.22, 0.22, 0.02), dark, x, y0 + h + 1.25, zf + s*0.12);
    add(box(0.24, 0.05, 0.14, 0), lamp, x, y0 + h + 1.12, zf + s*0.16);
  }
  function rollerX(xf, s, y0, z, w, h){
    add(box(0.06, h, w, 0), doorW, xf + s*0.08, y0 + h/2, z);
    for(let y = y0 + 0.5; y < y0 + h - 0.1; y += 0.5) add(box(0.03, 0.04, w - 0.06, 0), trim, xf + s*0.125, y, z);
    add(box(0.03, 0.35, w*0.5, 0), glass, xf + s*0.125, y0 + h*0.62, z);
    for(const k of [-1,1]) add(box(0.16, h + 0.25, 0.22, 0.02), trim, xf + s*0.08, y0 + (h+0.25)/2, z + k*(w/2 + 0.11));
    add(box(0.16, 0.3, w + 0.66, 0.02), trim, xf + s*0.08, y0 + h + 0.27, z);
    add(box(0.5, 0.55, w + 0.3, 0.04), galvD, xf + s*0.25, y0 + h + 0.72, z);
    add(box(0.22, 0.22, 0.32, 0.02), dark, xf + s*0.12, y0 + h + 1.25, z);
    add(box(0.14, 0.05, 0.24, 0), lamp, xf + s*0.16, y0 + h + 1.12, z);
  }
  // man door with canopy, facing ±Z / ±X
  function doorZ(x, y0, zf, s){
    add(box(1.1, 2.3, 0.06, 0), trim, x, y0 + 1.15, zf + s*0.08);
    add(box(0.92, 2.15, 0.04, 0), doorW, x, y0 + 1.1, zf + s*0.11);
    add(box(0.08, 0.06, 0.06, 0), steel, x + 0.3, y0 + 1.05, zf + s*0.15);
    add(box(0.4, 0.3, 0.03, 0), glass, x, y0 + 1.6, zf + s*0.14);
    add(box(1.6, 0.1, 0.9, 0.02), trim, x, y0 + 2.6, zf + s*0.5);
    for(const k of [-1,1]) bar([x + k*0.7, y0 + 2.56, zf + s*0.9], [x + k*0.7, y0 + 3.2, zf + s*0.06], 0.04, 0.04, steel);
    add(box(0.26, 0.18, 0.18, 0.02), dark, x, y0 + 3.0, zf + s*0.13);
    add(box(0.2, 0.05, 0.12, 0), lamp, x, y0 + 2.9, zf + s*0.18);
  }
  function doorX(xf, s, y0, z){
    add(box(0.06, 2.3, 1.1, 0), trim, xf + s*0.08, y0 + 1.15, z);
    add(box(0.04, 2.15, 0.92, 0), doorW, xf + s*0.11, y0 + 1.1, z);
    add(box(0.06, 0.06, 0.08, 0), steel, xf + s*0.15, y0 + 1.05, z + 0.3);
    add(box(0.03, 0.3, 0.4, 0), glass, xf + s*0.14, y0 + 1.6, z);
    add(box(0.9, 0.1, 1.6, 0.02), trim, xf + s*0.5, y0 + 2.6, z);
    for(const k of [-1,1]) bar([xf + s*0.9, y0 + 2.56, z + k*0.7], [xf + s*0.06, y0 + 3.2, z + k*0.7], 0.04, 0.04, steel);
    add(box(0.18, 0.18, 0.26, 0.02), dark, xf + s*0.13, y0 + 3.0, z);
    add(box(0.12, 0.05, 0.2, 0), lamp, xf + s*0.18, y0 + 2.9, z);
  }
  // louvre panel
  function louvreZ(x, y, zf, s, w, h){
    add(box(w + 0.14, h + 0.14, 0.08, 0), galvD, x, y, zf + s*0.08);
    for(let k = 0; k < Math.round(h/0.18); k++) add(box(w, 0.05, 0.06, 0), steel, x, y - h/2 + 0.09 + k*0.18, zf + s*0.14);
  }
  function louvreX(xf, s, y, z, w, h){
    add(box(0.08, h + 0.14, w + 0.14, 0), galvD, xf + s*0.08, y, z);
    for(let k = 0; k < Math.round(h/0.18); k++) add(box(0.06, 0.05, w, 0), steel, xf + s*0.14, y - h/2 + 0.09 + k*0.18, z);
  }
  // wall-pack light
  const wallLightZ = (x, y, zf, s) => { add(box(0.32, 0.22, 0.22, 0.02), dark, x, y, zf + s*0.13); add(box(0.24, 0.05, 0.14, 0), lamp, x, y - 0.12, zf + s*0.17); };
  const wallLightX = (xf, s, y, z) => { add(box(0.22, 0.22, 0.32, 0.02), dark, xf + s*0.13, y, z); add(box(0.14, 0.05, 0.24, 0), lamp, xf + s*0.17, y - 0.12, z); };

  // ======================================================================
  // pre-engineered steel building with a gable roof, ridge along X
  // ======================================================================
  function shed(o){
    const {x0,x1,z0,z1,y0,eave,rise} = o, xc=(x0+x1)/2, zc=(z0+z1)/2, Lx=x1-x0, Dz=z1-z0;
    const clad = o.clad, rib = o.rib, step = o.step || 0.6, ys0 = y0 + 2.3;
    add(box(Lx+0.3, 0.8, Dz+0.3, 0.03), concrete, xc, y0+0.4, zc);                          // plinth
    add(box(Lx, eave-y0-0.8, Dz, 0.03), clad, xc, y0+0.8+(eave-y0-0.8)/2, zc);               // walls
    add(box(Lx+0.08, 1.4, Dz+0.08, 0.02), wain, xc, y0+1.5, zc);                             // wainscot
    add(box(Lx+0.14, 0.08, Dz+0.14, 0), trim, xc, y0+2.24, zc);
    const gg = group(xc, eave - 0.02, zc); gg.rotation.y = Math.PI/2;                          // gable prism
    extrude([[-Dz/2,0],[Dz/2,0],[0,rise]], Lx, clad, 0, gg, 0.02);
    const phi = Math.atan2(rise, Dz/2), sl = Math.hypot(rise, Dz/2) + 0.5;
    const R = {xc, zc, Lx, Dz, phi, sl, eave, rise, y0};
    R.roofY = z => eave + rise*(1 - Math.abs(z - zc)/(Dz/2)) + 0.17;                         // roof surface height
    for(const s of [-1,1]){
      const rg = group(xc, eave + rise - (sl/2)*Math.sin(phi) + 0.1, zc + s*(sl/2)*Math.cos(phi));
      rg.rotation.x = s*phi;
      add(box(Lx+0.6, 0.14, sl, 0.02), o.roof || roofM, 0, 0, 0, rg);
      for(let x = -Lx/2; x <= Lx/2 + 0.01; x += 0.6) add(box(0.06, 0.07, sl-0.06, 0), roofR, x, 0.1, 0, rg);
      add(box(Lx+0.6, 0.2, 0.12, 0.02), trim, 0, -0.05, s*(sl/2), rg);                          // eave fascia
      for(const k of [-1,1]) add(box(0.1, 0.3, sl, 0.02), trim, k*(Lx/2+0.3), -0.02, 0, rg);   // barge boards
      const yE = eave + rise - sl*Math.sin(phi) + 0.1, zE = zc + s*sl*Math.cos(phi);
      add(box(Lx+0.5, 0.22, 0.22, 0.02), trim, xc, yE - 0.14, zE + s*0.08);                      // gutter
      for(const x of (o.spouts || [x0+0.25, x1-0.25])){
        const zw = zc + s*(Dz/2 + 0.14);
        add(box(0.14, yE - 0.3 - y0, 0.14, 0), trim, x, y0 + (yE - 0.3 - y0)/2, zw);
        bar([x, yE - 0.32, zw], [x, yE - 0.14, zE + s*0.08], 0.13, 0.13, trim);
        add(box(0.14, 0.14, 0.4, 0), trim, x, y0 + 0.1, zw + s*0.13);
      }
      // corrugation ribs on the long walls
      const zr = zc + s*(Dz/2 + 0.025);
      for(let x = x0 + 0.3; x < x1 - 0.2; x += step){
        const ys = o.ribZ ? o.ribZ(s, x) : ys0; if(ys === null || ys > eave - 0.5) continue;
        add(box(0.07, eave - 0.1 - ys, 0.05, 0), rib, x, (ys + eave - 0.1)/2, zr);
      }
      // ribs on the gable ends
      const xr = (s < 0 ? x0 : x1) + s*0.025;
      for(let z = z0 + 0.3; z < z1 - 0.2; z += step){
        const top = eave + rise*(1 - Math.abs(z - zc)/(Dz/2)) - 0.15;
        const ys = o.ribX ? o.ribX(s, z) : ys0; if(ys === null || ys > top - 0.4) continue;
        add(box(0.05, top - ys, 0.07, 0), rib, xr, (ys + top)/2, z);
      }
    }
    add(box(Lx+0.6, 0.18, 0.55, 0.02), trim, xc, eave + rise + 0.16, zc);                     // ridge cap
    for(const sx of [-1,1]) for(const sz of [-1,1])
      add(box(0.18, eave - y0 - 0.8, 0.18, 0.02), trim, xc + sx*(Lx/2+0.02), y0 + 0.8 + (eave-y0-0.8)/2, zc + sz*(Dz/2+0.02));
    return R;
  }
  // team fascia band (segmented) on a ±Z wall
  function bandZ(x0, x1, y, zf, s, h=0.55){
    const n = Math.max(2, Math.round((x1-x0)/2.6)), w = (x1-x0)/n;
    for(let k=0;k<n;k++) add(box(w - 0.35, h, 0.05, 0), team, x0 + w*(k+0.5), y, zf + s*0.085);
    add(box(x1-x0, 0.08, 0.06, 0), trim, (x0+x1)/2, y + h/2 + 0.08, zf + s*0.08);
    add(box(x1-x0, 0.08, 0.06, 0), trim, (x0+x1)/2, y - h/2 - 0.08, zf + s*0.08);
  }
  function bandX(xf, s, z0, z1, y, h=0.55){
    const n = Math.max(2, Math.round((z1-z0)/2.6)), w = (z1-z0)/n;
    for(let k=0;k<n;k++) add(box(0.05, h, w - 0.35, 0), team, xf + s*0.085, y, z0 + w*(k+0.5));
    add(box(0.06, 0.08, z1-z0, 0), trim, xf + s*0.08, y + h/2 + 0.08, (z0+z1)/2);
    add(box(0.06, 0.08, z1-z0, 0), trim, xf + s*0.08, y - h/2 - 0.08, (z0+z1)/2);
  }

  // ======================================================================
  // PAD — thin concrete slab under the building
  // ======================================================================
  add(box(LX*2, P, LZ*2, 0.05), padM, 0, P/2, 0);
  add(box(LX*2 - 0.6, 0.02, LZ*2 - 0.6, 0), concD, 0, P + 0.01, 0);

  // ======================================================================
  // PROCESSING MILL — the big shed
  // ======================================================================
  const MI = {x0:-21.0, x1:3.0, z0:-15.6, z1:2.0};
  const HO = {x0:-21.0, x1:-10.5, z0:2.0, z1:16.0};
  const CO = {x0:-5.0, x1:6.0, z0:2.0, z1:16.0, top:P+13};
  const CR = {x0:6.0, x1:20.5, z0:2.0, z1:16.0};
  const mill = shed({ ...MI, y0:P, eave:P+15.5, rise:4.3, clad:cladT, rib:ribT,
    ribZ:(s, x) => s < 0 ? P+2.3 : (x < HO.x1 + 0.1 ? P+11.4 : (x < CO.x0 ? P+2.3 : CO.top + 0.95)),
    ribX:(s, z) => (s > 0 && z > -11.6 && z < -6.9) ? P+4.4 : P+2.3,
    spouts:[MI.x0+0.25, -9.0, MI.x1-0.25] });
  {
    const {xc, zc, Lx, Dz} = mill, e = P+15.5;
    // team fascia bands on both long walls and on the front gable
    bandZ(MI.x0 + 0.6, MI.x1 - 0.6, e - 0.75, MI.z0, -1, 0.7);
    bandZ(MI.x0 + 0.6, MI.x1 - 0.6, e - 0.75, MI.z1, 1, 0.7);
    bandX(MI.x1, 1, MI.z0 + 0.6, MI.z1 - 0.6, e - 0.75, 0.7);
    bandX(MI.x0, -1, MI.z0 + 0.6, MI.z1 - 0.6, e - 0.75, 0.7);
    // clerestory strips + lower windows on the rear long wall (−Z)
    for(const [a,b] of [[-20.2,-14.4],[-13.0,-7.2],[-5.8,0.0]]) stripZ(a, b, P+12.3, MI.z0, -1, 1.2);
    for(const x of [-6.0, -3.0, -0.4]) winZ(x, P+3.6, MI.z0, -1, 1.3, 1.1);
    stripZ(-9.6, -1.2, P+12.3, MI.z1, 1, 1.2);
    // upper clerestory on the front gable, roller door, man door, louvres
    stripX(MI.x1, 1, -14.0, -1.0, P+12.3, 1.2);
    stripX(MI.x1, 1, -11.0, -4.0, P+16.8, 0.9);
    rollerX(MI.x1, 1, P, -13.6, 4.2, 5.4);
    doorX(MI.x1, 1, P, -4.6);
    winX(MI.x1, 1, P+3.6, -2.2, 1.2, 1.1);
    louvreX(MI.x1, 1, P+8.6, -1.6, 2.4, 1.6);
    louvreX(MI.x1, 1, P+8.6, -13.6, 2.4, 1.6);
    wallLightX(MI.x1, 1, P+7.4, -9.3);
    // rear gable: louvres, windows, man door
    for(const z of [-12.0, -4.0]) louvreX(MI.x0, -1, P+9.5, z, 2.4, 1.8);
    stripX(MI.x0, -1, -13.6, -2.4, P+12.3, 1.2);
    doorX(MI.x0, -1, P, -8.0);
    winX(MI.x0, -1, P+3.6, -12.0, 1.3, 1.1); winX(MI.x0, -1, P+3.6, -4.0, 1.3, 1.1);
    // wall lights
    for(const x of [-18, -10, -2]) wallLightZ(x, P+9.8, MI.z0, -1);
    // big front-gable sign blank in team colour
    add(box(0.08, 1.6, 5.0, 0.02), trim, MI.x1 + 0.08, P+15.0 + 2.0, -6.8);
    add(box(0.06, 1.3, 4.7, 0.01), team, MI.x1 + 0.13, P+15.0 + 2.0, -6.8);

    // ---- roof monitor (ridge ventilator) ----
    const ry = e + 4.3;
    add(box(19.0, 1.5, 2.0, 0.03), cladT, -9.5, ry + 0.55, zc);
    for(const s of [-1,1]){
      for(let k=0;k<4;k++) add(box(18.6, 0.06, 0.08, 0), steel, -9.5, ry + 0.6 + k*0.22, zc + s*1.04);
      for(let x = -18.6; x <= -0.4; x += 2.6) add(box(0.1, 1.2, 0.12, 0), trim, x, ry + 0.85, zc + s*1.06);
    }
    for(const s of [-1,1]){
      const mg = group(-9.5, ry + 1.55, zc + s*0.65); mg.rotation.x = s*0.35;
      add(box(19.6, 0.12, 1.5, 0.02), roofM, 0, 0, 0, mg);
      for(let x = -9.6; x <= 9.61; x += 0.8) add(box(0.05, 0.05, 1.45, 0), roofR, x, 0.08, 0, mg);
    }
    add(box(19.8, 0.14, 0.4, 0.02), trim, -9.5, ry + 1.85, zc);
    for(const x of [-19.05, 0.05]) add(box(0.1, 1.55, 2.1, 0.02), trim, x, ry + 0.65, zc);
    // ---- exhaust stacks through the rear roof slope ----
    for(const [x, z] of [[-17.0, -11.2], [-13.4, -11.2]]){
      const yr = mill.roofY(z);
      add(box(2.0, 1.0, 2.0, 0.04), concD, x, yr + 0.2, z);
      add(cyl(0.62, 0.7, 9.0, 16), galv, x, yr + 0.7 + 4.5, z);
      for(let k=0;k<4;k++) add(new THREE.TorusGeometry(0.66, 0.06, 6, 18), galvD, x, yr + 2.5 + k*2.0, z).rotation.x = Math.PI/2;
      add(cyl(0.72, 0.72, 0.3, 16), galvD, x, yr + 9.3, z);
      for(const k of [-1,1]) add(box(0.08, 0.9, 0.08, 0), steel, x + k*0.5, yr + 9.85, z);
      add(cyl(0.95, 1.05, 0.12, 16), galvD, x, yr + 10.35, z);
      // ladder up the stack
      const lz = z - 0.78;
      for(const k of [-1,1]) add(box(0.05, 8.0, 0.05, 0), safety, x + k*0.22, yr + 5.6, lz);
      for(let y = yr + 2.0; y < yr + 9.4; y += 0.4) add(box(0.44, 0.035, 0.035, 0), safety, x, y, lz);
      for(let y = yr + 2.5; y < yr + 9.4; y += 2.0) add(box(0.04, 0.04, 0.2, 0), steel, x, y, lz + 0.11);
      for(const k of [-1,1]){ const g = add(box(0.06, 0.06, 0.9, 0.01), steel, x + k*0.62, yr + 7.8, z + 0.38); g.rotation.x = 0.5; }
    }
    // ---- turbine vents along the front roof slope ----
    for(const x of [-19.5, -15.0, -10.5, -6.0, -1.5]) for(const s of [-1,1]){
      const z = zc + s*4.6; if(s < 0 && x < -12) continue;
      const yr = mill.roofY(z);
      add(box(0.9, 0.5, 0.9, 0.02), roofR, x, yr, z);
      add(cyl(0.24, 0.24, 0.45, 10), galv, x, yr + 0.45, z);
      add(new THREE.SphereGeometry(0.38, 10, 6), galv, x, yr + 0.85, z);
    }
    // ---- rooftop dust collector on the +Z slope ----
    {
      const x = -4.0, z = zc + 5.4, yr = mill.roofY(z + 1.2);
      add(box(3.6, 1.2, 3.0, 0.04), concD, x, yr, z);
      add(box(3.0, 2.6, 2.4, 0.04), galv, x, yr + 1.9, z);
      frustum([[x-1.5,z-1.2],[x+1.5,z-1.2],[x+1.5,z+1.2],[x-1.5,z+1.2]], [[x-0.3,z-0.3],[x+0.3,z-0.3],[x+0.3,z+0.3],[x-0.3,z+0.3]], yr + 0.6, yr - 0.4, galvD).position.y = 0;
      add(box(3.1, 0.2, 2.5, 0.02), galvD, x, yr + 3.3, z);
      for(let k=0;k<5;k++) add(box(0.06, 2.4, 0.06, 0), galvD, x - 1.2 + k*0.6, yr + 1.9, z + 1.23);
      add(cyl(0.35, 0.35, 2.8, 10), galv, x + 1.9, yr + 2.0, z);
      bar([x + 1.5, yr + 3.0, z], [x + 1.9, yr + 3.0, z], 0.4, 0.4, galv);
      add(cyl(0.4, 0.4, 0.2, 10), galvD, x + 1.9, yr + 3.5, z);
      for(const k of [-1,1]) add(box(3.0, 0.05, 0.05, 0), safety, x, yr + 3.85, z + k*1.2);
      for(const k of [-1,1]) for(const j of [-1,1]) add(box(0.05, 0.5, 0.05, 0), safety, x + j*1.45, yr + 3.6, z + k*1.2);
    }
    // ---- exterior stair tower on the rear wall (−Z) ----
    {
      const zf = MI.z0 - 0.12, zs = MI.z0 - 0.65, xA = -19.6, xB = -15.4, rise = 2.6, n = 6;
      for(let f = 0; f < n; f++){
        const ya = P + f*rise, yb = ya + rise, left = f % 2 === 0;
        const xs = left ? xA + 0.9 : xB - 0.9, xe = left ? xB - 0.9 : xA + 0.9;
        const steps = 13;
        for(let k = 0; k < steps; k++){
          const t = (k + 0.5)/steps;
          add(box(0.3, 0.05, 1.0, 0), galvD, lerp(xs, xe, t), lerp(ya, yb, t), zs);
        }
        for(const dz of [-0.52, 0.52]) bar([xs, ya - 0.1, zs + dz], [xe, yb - 0.1, zs + dz], 0.06, 0.22, steel);
        bar([xs, ya + 0.95, zs - 0.56], [xe, yb + 0.95, zs - 0.56], 0.05, 0.05, safety);
        bar([xs, ya + 0.5, zs - 0.56], [xe, yb + 0.5, zs - 0.56], 0.04, 0.04, safety);
        for(const t of [0.15, 0.5, 0.85]) add(box(0.05, 0.95, 0.05, 0), safety, lerp(xs, xe, t), lerp(ya, yb, t) + 0.48, zs - 0.56);
        // landing at the top of this flight
        const xl = left ? xB - 0.45 : xA + 0.45;
        add(box(1.0, 0.12, 1.1, 0.02), galvD, xl, yb - 0.06, zs);
        bar([xl, yb - 0.4, zs - 0.55], [xl, yb - 0.4, zf + 0.1], 0.12, 0.12, steel);
        bar([xl, yb - 0.4, zs - 0.55], [xl, yb - 1.4, zf + 0.1], 0.08, 0.08, steel);
        add(box(0.05, 1.0, 1.1, 0), safety, xl + (left ? 0.5 : -0.5), yb + 0.5, zs);
        add(box(1.0, 0.05, 0.05, 0), safety, xl, yb + 1.0, zs - 0.56);
      }
      add(box(0.9, 0.08, 0.6, 0.01), galvD, xA + 0.9 - 0.45, P + 0.04, zs);
      doorZ(-15.1 + 0.5, P + 5.2, MI.z0, -1);
      doorZ(-15.1 + 0.5, P + 10.4, MI.z0, -1);
    }
  }

  // ======================================================================
  // HOIST HOUSE — behind the headframe, with rope openings in its front gable
  // ======================================================================
  const hoist = shed({ ...HO, y0:P, eave:P+10.5, rise:2.6, clad:cladT, rib:ribT,
    ribZ:(s, x) => s < 0 ? null : P+2.3,
    ribX:(s, z) => (s > 0 && Math.abs(z - 9.0) < 2.6) ? P+9.6 : P+2.3 });
  {
    const zc = hoist.zc, e = P+10.5;
    bandZ(HO.x0 + 0.6, HO.x1 - 0.6, e - 0.7, HO.z1, 1);
    bandX(HO.x1, 1, HO.z0 + 0.6, HO.z1 - 0.6, e - 0.7);
    bandX(HO.x0, -1, HO.z0 + 0.6, HO.z1 - 0.6, e - 0.7);
    // rope openings (two slots) with steel frames, plus a louvre band between them
    for(const dz of [-1.4, 1.4]){
      add(box(0.06, 1.6, 1.2, 0), dark, HO.x1 + 0.06, P+8.6, zc + dz);
      add(box(0.16, 0.16, 1.5, 0.01), steel, HO.x1 + 0.1, P+9.45, zc + dz);
      add(box(0.16, 0.16, 1.5, 0.01), steel, HO.x1 + 0.1, P+7.75, zc + dz);
      for(const k of [-1,1]) add(box(0.16, 1.85, 0.16, 0.01), steel, HO.x1 + 0.1, P+8.6, zc + dz + k*0.67);
      // rope deflector roller in the slot
      add(cyl(0.18, 0.18, 1.1, 10), galvD, HO.x1 + 0.18, P+7.95, zc + dz).rotation.x = Math.PI/2;
    }
    louvreX(HO.x1, 1, P+5.0, zc, 3.0, 1.6);
    stripX(HO.x1, 1, HO.z0 + 1.2, zc - 2.6, P+5.0, 1.1);
    stripX(HO.x1, 1, zc + 2.6, HO.z1 - 1.2, P+5.0, 1.1);
    doorX(HO.x1, 1, P, HO.z1 - 2.0);
    // +Z long wall: windows, man door, louvres
    for(const x of [-20.0, -17.2, -14.4, -11.8]) winZ(x, P+6.6, HO.z1, 1, 1.4, 1.2);
    stripZ(-20.2, -11.4, P+8.6, HO.z1, 1, 0.8);
    doorZ(-13.6, P, HO.z1, 1);
    louvreZ(-18.4, P+3.4, HO.z1, 1, 2.0, 1.4);
    wallLightZ(-16.0, P+4.0, HO.z1, 1);
    // rear gable
    louvreX(HO.x0, -1, P+7.0, zc, 2.6, 1.6);
    for(const z of [5.0, 13.4]) winX(HO.x0, -1, P+4.0, z, 1.3, 1.1);
    // roof: two hoist-motor cooling fan units and turbine vents
    for(const x of [-18.6, -14.2]){
      const z = zc + 3.4, yr = hoist.roofY(z + 1.0);
      add(box(2.6, 0.9, 2.2, 0.04), concD, x, yr, z);
      add(box(2.3, 1.1, 1.9, 0.04), galv, x, yr + 0.95, z);
      add(cyl(0.7, 0.7, 0.25, 14), galvD, x, yr + 1.6, z);
      add(cyl(0.12, 0.12, 0.3, 8), dark, x, yr + 1.85, z);
      for(let k=0;k<4;k++) add(box(2.32, 0.05, 0.04, 0), steel, x, yr + 0.6 + k*0.22, z + 0.97);
    }
    for(const x of [-19.4, -16.4, -13.4]){
      const z = zc - 3.2, yr = hoist.roofY(z);
      add(box(0.9, 0.5, 0.9, 0.02), roofR, x, yr, z);
      add(cyl(0.24, 0.24, 0.45, 10), galv, x, yr + 0.45, z);
      add(new THREE.SphereGeometry(0.38, 10, 6), galv, x, yr + 0.85, z);
    }
  }

  // ======================================================================
  // COLLAR HOUSE — tall flat-roofed shed over the shaft, the headframe stands on it
  // ======================================================================
  const crRise = 2.2, crEave = P+7.5, crZc = (CR.z0+CR.z1)/2;
  const crRoofAt = z => crEave + crRise*(1 - Math.abs(z - crZc)/((CR.z1-CR.z0)/2)) + 0.45;
  {
    const {x0,x1,z0,z1,top} = CO, xc=(x0+x1)/2, zc=(z0+z1)/2, Lx=x1-x0, Dz=z1-z0;
    add(box(Lx+0.3, 0.8, Dz+0.3, 0.03), concrete, xc, P+0.4, zc);
    add(box(Lx, top-P-0.8, Dz, 0.03), cladG, xc, P+0.8+(top-P-0.8)/2, zc);
    add(box(Lx+0.08, 1.4, Dz+0.08, 0.02), wain, xc, P+1.5, zc);
    add(box(Lx+0.14, 0.08, Dz+0.14, 0), trim, xc, P+2.24, zc);
    for(const s of [-1,1]){ add(box(Lx+0.3, 0.8, 0.35, 0.03), cladG, xc, top + 0.4, zc + s*(Dz/2 - 0.025)); add(box(0.35, 0.8, Dz+0.3, 0.03), cladG, xc + s*(Lx/2 - 0.025), top + 0.4, zc); }   // parapet walls
    for(const s of [-1,1]){ add(box(Lx+0.5, 0.14, 0.5, 0.02), trim, xc, top + 0.87, zc + s*(Dz/2+0.0)); add(box(0.5, 0.14, Dz+0.5, 0.02), trim, xc + s*(Lx/2), top + 0.87, zc); }   // coping
    add(box(Lx-0.3, 0.1, Dz-0.3, 0.01), membrane, xc, top + 0.06, zc);             // roof membrane (inside parapet)
    for(const sx of [-1,1]) for(const sz of [-1,1]) add(box(0.2, top-P-0.8, 0.2, 0.02), trim, xc + sx*(Lx/2+0.03), P+0.8+(top-P-0.8)/2, zc + sz*(Dz/2+0.03));
    // ribs: +Z wall full height, −X wall full, −Z wall only beyond the mill, +X wall above the crusher roof
    for(let x = x0 + 0.3; x < x1 - 0.2; x += 0.6){
      add(box(0.07, top - P - 2.4, 0.05, 0), ribG, x, (P + 2.3 + top - 0.1)/2, z1 + 0.025);
      if(x > MI.x1 + 0.2) add(box(0.07, top - P - 2.4, 0.05, 0), ribG, x, (P + 2.3 + top - 0.1)/2, z0 - 0.025);
    }
    for(let z = z0 + 0.3; z < z1 - 0.2; z += 0.6){
      add(box(0.05, top - P - 2.4, 0.07, 0), ribG, x0 - 0.025, (P + 2.3 + top - 0.1)/2, z);
      const ys = crRoofAt(z) + 0.1; if(ys < top - 0.5) add(box(0.05, top - 0.1 - ys, 0.07, 0), ribG, x1 + 0.025, (ys + top - 0.1)/2, z);
    }
    // parapet ribs
    for(let x = x0 + 0.3; x < x1 - 0.2; x += 0.6) for(const s of [-1,1]) add(box(0.06, 0.7, 0.04, 0), ribG, x, top + 0.4, zc + s*(Dz/2 + 0.17));
    for(let z = z0 + 0.3; z < z1 - 0.2; z += 0.6) for(const s of [-1,1]) add(box(0.04, 0.7, 0.06, 0), ribG, xc + s*(Lx/2 + 0.17), top + 0.4, z);
    // team bands on the parapet faces (all four sides)
    bandZ(x0 + 0.4, x1 - 0.4, top + 0.4, z1 + 0.15, 1, 0.5);
    bandZ(x0 + 0.4, x1 - 0.4, top + 0.4, z0 - 0.15, -1, 0.5);
    bandX(x1 + 0.15, 1, z0 + 0.4, z1 - 0.4, top + 0.4, 0.5);
    bandX(x0 - 0.15, -1, z0 + 0.4, z1 - 0.4, top + 0.4, 0.5);
    // openings
    rollerZ(0.5, P, z1, 1, 4.6, 5.6);
    doorZ(4.4, P, z1, 1);
    for(const x of [-3.4, 4.4]) winZ(x, P+4.2, z1, 1, 1.3, 1.1);
    stripZ(x0 + 0.8, x1 - 0.8, P+9.4, z1, 1, 1.3);
    stripX(x0, -1, z0 + 1.2, z1 - 1.2, P+9.4, 1.3);
    louvreX(x0, -1, P+5.0, zc - 3.0, 2.2, 1.6);
    doorX(x0, -1, P, zc + 2.5);
    winX(x0, -1, P+4.4, zc + 5.0, 1.2, 1.0);
    stripX(x1, 1, z0 + 1.0, z1 - 1.0, top - 1.2, 0.9);
    wallLightZ(-2.0, P+7.0, z1, 1); wallLightZ(3.0, P+7.0, z1, 1);
    // roof: concrete pedestals under the headframe legs, rooftop unit, roof hatch
  }

  // ======================================================================
  // CRUSHER / ORE-HANDLING HOUSE — front wing
  // ======================================================================
  const crusher = shed({ ...CR, y0:P, eave:crEave, rise:crRise, clad:cladT, rib:ribT,
    ribX:(s, z) => s < 0 ? null : P+2.3, spouts:[CR.x0+0.4, CR.x1-0.25] });
  {
    const zc = crusher.zc;
    bandZ(CR.x0 + 0.6, CR.x1 - 0.6, crEave - 0.7, CR.z1, 1);
    bandZ(CR.x0 + 0.6, CR.x1 - 0.6, crEave - 0.7, CR.z0, -1);
    bandX(CR.x1, 1, CR.z0 + 0.6, CR.z1 - 0.6, crEave - 0.7);
    rollerX(CR.x1, 1, P, zc + 2.6, 4.4, 4.6);
    doorX(CR.x1, 1, P, CR.z0 + 1.6);
    winX(CR.x1, 1, P+3.8, CR.z0 + 3.6, 1.2, 1.0);
    louvreX(CR.x1, 1, P+7.6, zc, 2.4, 1.0);
    for(const x of [8.0, 10.8, 13.6, 16.4, 19.0]) winZ(x, P+4.2, CR.z1, 1, 1.3, 1.1);
    doorZ(12.2, P, CR.z1, 1);
    louvreZ(9.4, P+2.2 + 0.9, CR.z1, 1, 1.6, 1.0);
    for(const x of [9.0, 13.0, 17.0]) winZ(x, P+4.2, CR.z0, -1, 1.3, 1.1);
    louvreZ(15.0, P+3.2, CR.z0, -1, 2.0, 1.4);
    wallLightZ(15.0, P+5.6, CR.z1, 1); wallLightZ(11.0, P+5.6, CR.z0, -1);
    // ridge vents + skylights
    for(const x of [9.0, 13.0, 17.0]){
      add(cyl(0.24, 0.24, 0.5, 10), galv, x, crEave + crRise + 0.45, zc);
      add(new THREE.SphereGeometry(0.38, 10, 6), galv, x, crEave + crRise + 0.85, zc);
    }
    for(const s of [-1,1]) for(const x of [8.0, 11.0, 14.0, 17.0, 19.6]){
      const sg = group(x, crEave + crRise*0.5 + 0.27, zc + s*(CR.z1-CR.z0)/4); sg.rotation.x = s*crusher.phi;
      add(box(0.9, 0.06, 2.0, 0.01), M(0xe5ece8, {roughness:0.4}), 0, 0, 0, sg);
    }
  }

  // ======================================================================
  // HEADFRAME — tapered four-leg steel tower with back legs and twin sheaves
  // ======================================================================
  const HX = 0.5, HZ = 9.0;                        // shaft centre
  const yb = CO.top + 0.12, yt = P + 40.0;         // tower base (collar roof) and sheave deck
  const hb = 3.4, ht = 2.5, NL = 8;                // half-widths, levels
  const half = y => lerp(hb, ht, (y - yb)/(yt - yb));
  const corner = (sx, sz, y) => [HX + sx*half(y), y, HZ + sz*half(y)];
  {
    // concrete leg pedestals on the collar roof
    for(const sx of [-1,1]) for(const sz of [-1,1]) add(box(1.4, 0.8, 1.4, 0.04), concrete, HX + sx*hb, yb + 0.2, HZ + sz*hb);
    // legs
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      bar(corner(sx, sz, yb + 0.4), corner(sx, sz, yt), 0.62, 0.62, hf);
      add(box(1.0, 0.12, 1.0, 0.01), hfD, ...corner(sx, sz, yb + 0.66));
    }
    // girts + X-bracing on every face
    const lev = k => yb + 0.4 + k*(yt - yb - 0.4)/NL;
    for(let k = 1; k <= NL; k++){
      const y = lev(k), yp = lev(k-1);
      if(k < NL) for(const sz of [-1,1]) bar(corner(-1, sz, y), corner(1, sz, y), 0.34, 0.4, hf);
      if(k < NL) for(const sx of [-1,1]) bar(corner(sx, -1, y), corner(sx, 1, y), 0.34, 0.4, hf);
      // diagonals on ±Z faces
      for(const sz of [-1,1]){
        bar(corner(-1, sz, yp), corner(1, sz, y), 0.2, 0.22, hfD);
        bar(corner(1, sz, yp), corner(-1, sz, y), 0.2, 0.22, hfD);
      }
      // diagonals on ±X faces (front face open where the gallery leaves the bin)
      for(const sx of [-1,1]){
        if(sx > 0 && (k === 2)) continue;
        bar(corner(sx, -1, yp), corner(sx, 1, y), 0.2, 0.22, hfD);
        bar(corner(sx, 1, yp), corner(sx, -1, y), 0.2, 0.22, hfD);
      }
      // gusset plates at the leg joints
      if(k < NL) for(const sx of [-1,1]) for(const sz of [-1,1]){
        const c = corner(sx, sz, y);
        add(box(0.9, 0.7, 0.08, 0), hfD, c[0] - sx*0.3, y, c[2] + sz*0.32);
        add(box(0.08, 0.7, 0.9, 0), hfD, c[0] + sx*0.32, y, c[2] - sz*0.3);
      }
    }
    // plan bracing (horizontal X) at three levels
    for(const k of [3, 5, 7]){
      const y = lev(k);
      bar(corner(-1, -1, y), corner(1, 1, y), 0.18, 0.18, hfD);
      bar(corner(1, -1, y), corner(-1, 1, y), 0.18, 0.18, hfD);
    }
    // bolts on the leg splices
    for(let k = 1; k < NL; k += 2) for(const sx of [-1,1]) for(const sz of [-1,1]){
      const c = corner(sx, sz, lev(k) + 1.2);
      for(const dy of [-0.18, 0.18]) for(const dd of [-0.15, 0.15]){
        add(box(0.06, 0.06, 0.06, 0), steel, c[0] + dd, c[1] + dy, c[2] + sz*0.33);
        add(box(0.06, 0.06, 0.06, 0), steel, c[0] + sx*0.33, c[1] + dy, c[2] + dd);
      }
    }

    // ---- back legs (A-frame) down to footings in front of the hoist house ----
    const footX = -8.8;
    const BL = [-1,1].map(sz => ({ top: corner(-1, sz, yt - 0.6), foot: [footX, P, HZ + sz*(hb + 0.2)] }));
    BL.forEach(({top, foot}) => {
      add(box(1.8, 1.2, 1.8, 0.05), concrete, foot[0], P + 0.6, foot[2]);
      add(box(1.1, 0.12, 1.1, 0.01), hfD, foot[0], P + 1.26, foot[2]);
      bar([foot[0], P + 1.2, foot[2]], top, 0.8, 0.8, hf);
    });
    const blAt = (i, t) => lerp3([BL[i].foot[0], P + 1.2, BL[i].foot[2]], BL[i].top, t);
    // struts between the back legs and ties back to the tower
    const ties = [0.2, 0.36, 0.52, 0.68, 0.84];
    ties.forEach((t, j) => {
      const a = blAt(0, t), b = blAt(1, t);
      bar(a, b, 0.32, 0.36, hf);
      if(j < ties.length - 1){ const a2 = blAt(0, ties[j+1]), b2 = blAt(1, ties[j+1]); bar(a, b2, 0.18, 0.2, hfD); bar(b, a2, 0.18, 0.2, hfD); }
      // horizontal tie to the tower's back legs
      if(a[1] > yb + 1.5) for(const i of [0,1]){
        const p = blAt(i, t), sz = i ? 1 : -1;
        bar(p, corner(-1, sz, p[1]), 0.26, 0.3, hf);
      }
    });
    bar(blAt(0, 0.04), blAt(1, 0.04), 0.3, 0.3, hf);
    // bolts on the back-leg footings
    BL.forEach(({foot}) => { for(const dx of [-0.42, 0.42]) for(const dz of [-0.42, 0.42]) add(cyl(0.06, 0.06, 0.16, 6), steel, foot[0] + dx, P + 1.36, foot[2] + dz); });

    // ---- skip-dump ore bin inside the tower (feeds the gallery) ----
    const bx0 = HX - 2.6, bx1 = HX + 3.2, bz = 3.1, by0 = P + 18.0, by1 = P + 22.4;
    add(box(bx1 - bx0, by1 - by0, bz*2, 0.05), hf, (bx0+bx1)/2, (by0+by1)/2, HZ);
    for(let x = bx0 + 0.3; x < bx1 - 0.2; x += 0.5) for(const s of [-1,1]) add(box(0.06, by1 - by0 - 0.2, 0.05, 0), hfD, x, (by0+by1)/2, HZ + s*(bz + 0.02));
    for(const s of [-1,1]) for(let k=0;k<3;k++) add(box((bx1 - bx0)/3 - 0.3, 0.5, 0.04, 0), team, bx0 + (bx1-bx0)*(k+0.5)/3, by1 - 0.6, HZ + s*(bz + 0.06));
    add(box(bx1 - bx0 + 0.2, 0.15, bz*2 + 0.2, 0.02), hfD, (bx0+bx1)/2, by1 + 0.07, HZ);
    frustum([[bx0,HZ-bz],[bx1,HZ-bz],[bx1,HZ+bz],[bx0,HZ+bz]], [[HX-0.2,HZ-0.8],[HX+1.4,HZ-0.8],[HX+1.4,HZ+0.8],[HX-0.2,HZ+0.8]], by0, by0 - 2.0, hfD);
    add(box(1.6, 1.0, 1.6, 0.03), hfD, HX + 0.6, by0 - 2.4, HZ);              // bin gate
    for(const s of [-1,1]) add(cyl(0.12, 0.12, 1.2, 8), steel, HX + 0.6 + s*0.5, by0 - 2.2, HZ).rotation.z = 0.9*s;
    // skip guide rails from the bin roof to the deck, two skips on the ropes
    const shZ = [-1.4, 1.4], ropeX = HX - 0.2 + 2.3;
    for(const dz of shZ){
      for(const k of [-1,1]) add(box(0.14, yt - by1 - 0.3, 0.14, 0), steel, ropeX, (by1 + yt)/2 - 0.05, HZ + dz + k*0.62);
      for(let y = by1 + 2.0; y < yt - 0.5; y += 3.3) add(box(0.12, 0.12, 1.4, 0), galvD, ropeX, y, HZ + dz);
    }
    const skipY = [P + 24.6, P + 33.0];
    shZ.forEach((dz, i) => {
      const y = skipY[i];
      add(box(1.5, 2.6, 1.1, 0.04), galvD, ropeX, y, HZ + dz);
      add(box(1.6, 0.2, 1.28, 0.02), steel, ropeX, y + 1.35, HZ + dz);
      add(box(1.6, 0.2, 1.28, 0.02), steel, ropeX, y - 1.35, HZ + dz);
      add(box(0.5, 0.6, 0.5, 0.02), steel, ropeX, y + 1.75, HZ + dz);
      rod([ropeX, y + 2.0, HZ + dz], [ropeX, yt + 2.8, HZ + dz], 0.06, rope);
    });

    // ---- sheave deck ----
    const dh = 3.6, dy = yt;
    add(box(dh*2, 0.3, dh*2, 0.03), galvD, HX, dy + 0.15, HZ);
    for(let k = -3; k <= 3; k++){
      add(box(dh*2, 0.06, 0.08, 0), steel, HX, dy + 0.32, HZ + k*1.0);
      add(box(0.5, 0.5, dh*2 - 0.2, 0.02), hf, HX + k*1.0, dy - 0.25, HZ);
    }
    // deck fascia with team band on all four sides
    for(const s of [-1,1]){
      add(box(dh*2 + 0.1, 0.8, 0.1, 0.02), hfD, HX, dy - 0.1, HZ + s*(dh + 0.05));
      add(box(0.1, 0.8, dh*2 + 0.1, 0.02), hfD, HX + s*(dh + 0.05), dy - 0.1, HZ);
      for(let k = 0; k < 3; k++){
        add(box(2.0, 0.55, 0.05, 0), team, HX - 2.4 + k*2.4, dy - 0.1, HZ + s*(dh + 0.12));
        add(box(0.05, 0.55, 2.0, 0), team, HX + s*(dh + 0.12), dy - 0.1, HZ - 2.4 + k*2.4);
      }
    }
    // knee braces from the tower legs out to the deck edge
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const c = corner(sx, sz, yt - 2.0);
      bar(c, [HX + sx*(dh - 0.2), dy - 0.4, HZ + sz*(dh - 0.2)], 0.22, 0.22, hfD);
    }
    // railing (posts + two rails + toe board)
    for(const s of [-1,1]){
      for(let k = -3; k <= 3; k++){
        add(box(0.06, 1.1, 0.06, 0), safety, HX + k*1.18, dy + 0.85, HZ + s*(dh - 0.06));
        add(box(0.06, 1.1, 0.06, 0), safety, HX + s*(dh - 0.06), dy + 0.85, HZ + k*1.18);
      }
      for(const y of [dy + 1.38, dy + 0.85]){
        add(box(dh*2 - 0.1, 0.06, 0.06, 0), safety, HX, y, HZ + s*(dh - 0.06));
        add(box(0.06, 0.06, dh*2 - 0.1, 0), safety, HX + s*(dh - 0.06), y, HZ);
      }
      add(box(dh*2 - 0.1, 0.15, 0.03, 0), safety, HX, dy + 0.38, HZ + s*(dh - 0.06));
      add(box(0.03, 0.15, dh*2 - 0.1, 0), safety, HX + s*(dh - 0.06), dy + 0.38, HZ);
    }

    // ---- twin sheave wheels ----
    const SR = 2.3, sy = dy + 0.3 + 0.75 + SR, sx0 = HX - 0.2;
    for(const dz of shZ){
      const z = HZ + dz;
      add(new THREE.TorusGeometry(SR, 0.17, 6, 32), hf, sx0, sy, z);
      add(new THREE.TorusGeometry(SR - 0.25, 0.07, 4, 32), hfD, sx0, sy, z);
      for(const k of [-1,1]) add(new THREE.TorusGeometry(SR + 0.06, 0.05, 4, 32), hfD, sx0, sy, z + k*0.14);
      for(let i = 0; i < 10; i++){
        const a = i/10*Math.PI*2, r0 = 0.45, r1 = SR - 0.1;
        bar([sx0 + Math.cos(a)*r0, sy + Math.sin(a)*r0, z], [sx0 + Math.cos(a)*r1, sy + Math.sin(a)*r1, z], 0.1, 0.14, hfD);
      }
      add(cyl(0.55, 0.55, 0.5, 14), steel, sx0, sy, z).rotation.x = Math.PI/2;
      for(let i = 0; i < 6; i++){ const a = i/6*Math.PI*2; add(cyl(0.05, 0.05, 0.6, 6), galv, sx0 + Math.cos(a)*0.38, sy + Math.sin(a)*0.38, z).rotation.x = Math.PI/2; }
    }
    // axle + bearing pedestals on longitudinal girders
    add(cyl(0.18, 0.18, 5.6, 10), steel, sx0, sy, HZ).rotation.x = Math.PI/2;
    for(const zz of [HZ - 2.6, HZ, HZ + 2.6]){
      add(box(1.0, sy - dy - 0.3 - 0.1, 0.6, 0.03), hfD, sx0, (dy + 0.3 + sy - 0.1)/2 + 0.05, zz);
      add(box(1.3, 0.5, 0.75, 0.03), steel, sx0, sy - 0.05, zz);
      add(box(1.6, 0.2, 0.9, 0.02), hf, sx0, dy + 0.4, zz);
      for(const dx of [-0.6, 0.6]) add(cyl(0.06, 0.06, 0.2, 6), steel, sx0 + dx, dy + 0.55, zz);
    }

    // ---- hoist ropes: back tangent of each sheave down to the hoist-house slots ----
    for(const dz of shZ){
      const T = [HO.x1 + 0.1, P + 8.0], C = [sx0, sy];
      const vx = T[0]-C[0], vy = T[1]-C[1], d = Math.hypot(vx, vy), base = Math.atan2(vy, vx), off = Math.acos(SR/d);
      const cand = [base + off, base - off].map(a => [C[0] + Math.cos(a)*SR, C[1] + Math.sin(a)*SR]);
      const tp = cand[0][1] > cand[1][1] ? cand[0] : cand[1];
      rod([tp[0], tp[1], HZ + dz], [T[0], T[1], HZ + dz], 0.065, rope);
    }

    // ---- gantry and sheave-house canopy over the sheaves ----
    const gy = sy + SR + 1.2;
    for(const px of [-1,1]) for(const pz of [-1,1]){
      add(box(0.35, gy - dy - 0.3, 0.35, 0.02), hf, HX + px*(dh - 0.35), (dy + 0.3 + gy)/2, HZ + pz*(dh - 0.35));
    }
    for(const pz of [-1,1]) add(box(dh*2 - 0.3, 0.5, 0.35, 0.02), hf, HX, gy, HZ + pz*(dh - 0.35));
    for(const px of [-1,1]) add(box(0.35, 0.5, dh*2 - 0.3, 0.02), hf, HX + px*(dh - 0.35), gy, HZ);
    for(const px of [-1,1]) for(const pz of [-1,1]){
      bar([HX + px*(dh - 0.35), dy + 2.0, HZ + pz*(dh - 0.35)], [HX + px*(dh - 0.35), gy - 0.3, HZ - pz*(dh - 0.35)*0.0], 0.14, 0.14, hfD);
    }
    add(box(0.45, 0.6, dh*2 - 0.3, 0.02), hfD, sx0, gy - 0.05, HZ);                          // crane runway beam
    add(box(0.9, 0.5, 0.8, 0.03), safety, sx0, gy - 0.6, HZ + 1.0);                          // trolley hoist
    rod([sx0, gy - 0.85, HZ + 1.0], [sx0, gy - 1.8, HZ + 1.0], 0.03, rope);
    add(box(0.25, 0.3, 0.2, 0.02), safety, sx0, gy - 1.95, HZ + 1.0);
    // canopy roof (ridge along X), team band on its fascia
    const cr = 1.4, chalf = dh + 0.3, cphi = Math.atan2(cr, chalf), csl = Math.hypot(cr, chalf);
    for(const s of [-1,1]){
      const cg = group(HX, gy + 0.25 + cr/2, HZ + s*chalf/2); cg.rotation.x = s*cphi;
      add(box(dh*2 + 0.6, 0.14, csl, 0.02), roofM, 0, 0, 0, cg);
      for(let x = -dh; x <= dh + 0.01; x += 0.6) add(box(0.06, 0.07, csl - 0.06, 0), roofR, x, 0.1, 0, cg);
      add(box(dh*2 + 0.6, 0.45, 0.1, 0.02), team, 0, -0.18, s*csl/2, cg);
    }
    add(box(dh*2 + 0.7, 0.18, 0.5, 0.02), hfD, HX, gy + 0.3 + cr, HZ);
    // gable infill triangles (open below) + aviation light + lightning rods
    for(const px of [-1,1]){
      const tg = group(HX + px*(dh - 0.2), gy + 0.25, HZ); tg.rotation.y = Math.PI/2;
      extrude([[-chalf + 0.1, 0],[chalf - 0.1, 0],[0, cr]], 0.12, hf, 0, tg, 0.02);
    }
    add(cyl(0.06, 0.06, 1.6, 6), steel, HX, gy + 0.3 + cr + 0.85, HZ);
    add(new THREE.SphereGeometry(0.2, 8, 6), redL, HX, gy + 0.3 + cr + 1.72, HZ);
    for(const px of [-1,1]) rod([HX + px*dh, gy + 0.25, HZ], [HX + px*dh, gy + 2.6, HZ], 0.035, steel);

    // ---- caged ladder up the +Z face with rest platforms ----
    const lx = HX + 1.25, off = 0.5;
    const lz = y => HZ + half(y) + off;
    const ly0 = yb + 0.9, ly1 = yt;
    for(const k of [-1,1]) bar([lx + k*0.24, ly0, lz(ly0)], [lx + k*0.24, ly1 + 1.2, lz(ly1 + 1.2)], 0.06, 0.06, safety);
    for(let y = ly0 + 0.3; y < ly1; y += 0.3) add(box(0.48, 0.035, 0.035, 0), safety, lx, y, lz(y));
    for(let y = ly0 + 2.2; y < ly1 - 0.3; y += 1.0){
      const z = lz(y);
      for(const k of [-1,1]) bar([lx + k*0.24, y, z], [lx + k*0.4, y, z + 0.62], 0.04, 0.04, safety);
      bar([lx - 0.4, y, z + 0.62], [lx + 0.4, y, z + 0.62], 0.04, 0.04, safety);
    }
    for(const k of [-1, 0, 1]) bar([lx + k*0.4, ly0 + 2.2, lz(ly0 + 2.2) + 0.62], [lx + k*0.4, ly1 - 0.5, lz(ly1 - 0.5) + 0.62], 0.035, 0.035, safety);
    for(let k = 1; k < NL; k++){
      const y = lev(k), z = lz(y);
      for(const j of [-1,1]) bar([lx + j*0.24, y + 0.05, z], [lx + j*0.24, y + 0.05, HZ + half(y) + 0.05], 0.06, 0.06, steel);
    }
    for(const k of [2, 4, 6]){
      const y = lev(k) + 0.1, z0 = HZ + half(y) + 0.1;
      add(box(1.6, 0.08, 1.2, 0.01), galvD, lx - 1.1, y, z0 + 0.6);
      add(box(1.6, 0.05, 0.05, 0), safety, lx - 1.1, y + 1.05, z0 + 1.18);
      add(box(0.05, 0.05, 1.2, 0), safety, lx - 1.9, y + 1.05, z0 + 0.6);
      for(const xx of [lx - 1.9, lx - 0.3]) add(box(0.05, 1.05, 0.05, 0), safety, xx, y + 0.52, z0 + 1.18);
      bar([lx - 1.1, y - 0.04, z0 + 1.1], [lx - 1.1, y - 1.0, z0], 0.08, 0.08, steel);
    }

    // ---- headframe floodlights ----
    for(const sx of [-1,1]){
      const c = corner(sx, 1, lev(4));
      add(box(0.12, 0.12, 0.5, 0), steel, c[0], c[1] + 0.5, c[2] + 0.25);
      add(box(0.5, 0.35, 0.3, 0.02), dark, c[0], c[1] + 0.5, c[2] + 0.6);
      add(box(0.42, 0.28, 0.04, 0), lamp, c[0], c[1] + 0.5, c[2] + 0.76);
    }
  }

  // ======================================================================
  // ORE SILO — tall steel bin on a concrete skirt, spiral stair, head house
  // ======================================================================
  const SX = 14.1, SZ = -9.3, SRo = 6.5, sBase = P + 5.0, sTop = P + 22.2, cTop = sTop + 2.8;
  {
    add(cyl(7.0, 7.1, sBase - P, 24), concrete, SX, P + (sBase - P)/2, SZ);
    add(cyl(7.15, 7.15, 0.2, 24), concD, SX, sBase - 0.1, SZ);
    for(let i = 0; i < 12; i++){
      const a = i/12*Math.PI*2 + 0.13;
      if(Math.min(Math.abs(a), Math.abs(a - Math.PI/2), Math.abs(a - Math.PI*2)) < 0.42) continue;
      const p = add(box(0.7, sBase - P - 0.4, 0.4, 0.03), concD, SX + Math.cos(a)*7.05, P + (sBase - P - 0.4)/2, SZ + Math.sin(a)*7.05);
      p.rotation.y = -a;
    }
    // loadout tunnel openings in the skirt (+X and +Z sides)
    for(const a of [0, Math.PI/2]){
      const o = add(box(0.3, 3.4, 4.0, 0.02), dark, SX + Math.cos(a)*7.0, P + 1.7, SZ + Math.sin(a)*7.0); o.rotation.y = -a;
      const l = add(box(0.5, 0.4, 4.8, 0.03), concD, SX + Math.cos(a)*7.12, P + 3.6, SZ + Math.sin(a)*7.12); l.rotation.y = -a;
    }
    // steel shell
    add(cyl(SRo, SRo, sTop - sBase, 32), siloM, SX, (sBase + sTop)/2, SZ);
    for(let i = 0; i < 32; i++){
      const a = (i + 0.5)/32*Math.PI*2;
      const st = add(box(0.14, sTop - sBase, 0.16, 0), siloR, SX + Math.cos(a)*(SRo + 0.05), (sBase + sTop)/2, SZ + Math.sin(a)*(SRo + 0.05));
      st.rotation.y = -a;
    }
    for(const y of [sBase + 0.2, sBase + 4.4, sBase + 8.6, sBase + 12.8, sTop - 0.15])
      add(new THREE.TorusGeometry(SRo + 0.08, 0.1, 4, 40), siloR, SX, y, SZ).rotation.x = Math.PI/2;
    // segmented team band near the top
    for(let i = 0; i < 20; i++){
      const a = (i + 0.25)/20*Math.PI*2;
      const b = add(box(0.06, 1.3, 1.65, 0), team, SX + Math.cos(a)*(SRo + 0.14), sTop - 1.4, SZ + Math.sin(a)*(SRo + 0.14));
      b.rotation.y = -a;
    }
    // conical roof with radial ribs, perimeter railing
    add(cyl(1.3, SRo + 0.25, cTop - sTop, 32), roofM, SX, (sTop + cTop)/2, SZ);
    const rphi = Math.atan2(cTop - sTop, SRo + 0.25 - 1.3), rlen = Math.hypot(cTop - sTop, SRo + 0.25 - 1.3);
    for(let i = 0; i < 24; i++){
      const a = i/24*Math.PI*2, r0 = 1.3, r1 = SRo + 0.25;
      bar([SX + Math.cos(a)*r1, sTop + 0.06, SZ + Math.sin(a)*r1], [SX + Math.cos(a)*r0, cTop + 0.06, SZ + Math.sin(a)*r0], 0.07, 0.07, roofR);
    }
    const thTop = 5.26;
    for(let i = 0; i < 24; i++){
      const a = i/24*Math.PI*2;
      if(Math.abs(Math.atan2(Math.sin(a - thTop), Math.cos(a - thTop))) < 0.2) continue;
      add(box(0.06, 1.05, 0.06, 0), safety, SX + Math.cos(a)*(SRo + 0.1), sTop + 0.55, SZ + Math.sin(a)*(SRo + 0.1));
    }
    for(const y of [sTop + 0.55, sTop + 1.05]) add(new THREE.TorusGeometry(SRo + 0.1, 0.035, 4, 40), safety, SX, y, SZ).rotation.x = Math.PI/2;
    // roof vents and level-radar
    for(const a of [0.6, 2.4, 4.2]){
      const r = 3.6, y = sTop + (cTop - sTop)*(SRo + 0.25 - r)/(SRo + 0.25 - 1.3);
      add(cyl(0.35, 0.4, 0.9, 10), galv, SX + Math.cos(a)*r, y + 0.25, SZ + Math.sin(a)*r);
      add(cyl(0.55, 0.55, 0.12, 10), galvD, SX + Math.cos(a)*r, y + 0.76, SZ + Math.sin(a)*r);
    }
    // spiral stair from the skirt ledge to the roof
    const N = 82, th0 = 5.26 - 1.15*Math.PI*2, th1 = th0 + 1.15*Math.PI*2, ya = sBase + 0.05, yz = sTop;
    let prev = null;
    for(let i = 0; i < N; i++){
      const t = (i + 0.5)/N, a = lerp(th0, th1, t), y = lerp(ya, yz, t);
      const s = add(box(1.15, 0.06, 0.34, 0), galvD, SX + Math.cos(a)*(SRo + 0.6), y, SZ + Math.sin(a)*(SRo + 0.6));
      s.rotation.y = -a;
      if(i % 3 === 0){
        const px = SX + Math.cos(a)*(SRo + 1.15), pz = SZ + Math.sin(a)*(SRo + 1.15);
        add(box(0.05, 1.0, 0.05, 0), safety, px, y + 0.52, pz);
        const sp = add(box(1.1, 0.08, 0.08, 0), steel, SX + Math.cos(a)*(SRo + 0.55), y - 0.12, SZ + Math.sin(a)*(SRo + 0.55)); sp.rotation.y = -a;
        const cur = [px, y + 1.02, pz];
        if(prev) bar(prev, cur, 0.05, 0.05, safety);
        if(prev) bar([prev[0], prev[1] - 0.5, prev[2]], [cur[0], cur[1] - 0.5, cur[2]], 0.04, 0.04, safety);
        prev = cur;
      }
    }
    // outer stringer as short bars
    for(let i = 0; i < N - 1; i += 2){
      const t0 = (i + 0.5)/N, t1 = (i + 2.5)/N, a0 = lerp(th0, th1, t0), a1 = lerp(th0, th1, Math.min(1, t1));
      bar([SX + Math.cos(a0)*(SRo + 1.18), lerp(ya, yz, t0) - 0.06, SZ + Math.sin(a0)*(SRo + 1.18)], [SX + Math.cos(a1)*(SRo + 1.18), lerp(ya, yz, Math.min(1, t1)) - 0.06, SZ + Math.sin(a1)*(SRo + 1.18)], 0.06, 0.2, steel);
    }
    // top landing onto the roof
    { const a = th1 + 0.08; const l = add(box(1.6, 0.1, 1.3, 0.02), galvD, SX + Math.cos(a)*(SRo + 0.6), yz + 0.05, SZ + Math.sin(a)*(SRo + 0.6)); l.rotation.y = -a;
      const a2 = th1 + 0.2; add(box(0.05, 1.0, 0.05, 0), safety, SX + Math.cos(a2)*(SRo + 1.2), yz + 0.55, SZ + Math.sin(a2)*(SRo + 1.2));
      if(prev) bar(prev, [SX + Math.cos(a2)*(SRo + 1.2), yz + 1.05, SZ + Math.sin(a2)*(SRo + 1.2)], 0.05, 0.05, safety); }
    // caged ladder from the pad up the skirt to the stair foot
    {
      const a = th0 - 0.12, lr = 7.25, lxp = SX + Math.cos(a)*lr, lzp = SZ + Math.sin(a)*lr;
      const tx = -Math.sin(a), tz = Math.cos(a);
      for(const k of [-1,1]) add(box(0.05, sBase - P + 1.0, 0.05, 0), safety, lxp + tx*k*0.24, P + (sBase - P + 1.0)/2, lzp + tz*k*0.24);
      for(let y = P + 0.3; y < sBase + 0.9; y += 0.3) { const r = add(box(0.48, 0.035, 0.035, 0), safety, lxp, y, lzp); r.rotation.y = -a + Math.PI/2; }
      add(box(1.3, 0.08, 1.0, 0.01), galvD, SX + Math.cos(a)*(SRo + 0.75), sBase + 0.04, SZ + Math.sin(a)*(SRo + 0.75)).rotation.y = -a;
    }
    // head house on the roof (where the gallery arrives), turned to face the gallery
    const hh = group(SX, 0, SZ); hh.rotation.y = Math.atan2(-(SZ - 7.6), (SX - (HX + 3.2)));
    const hy0 = sTop + 2.0, hy1 = hy0 + 5.6;
    add(box(3.8, hy1 - hy0, 3.8, 0.04), cladT, 0, (hy0 + hy1)/2, 0, hh);
    for(let k = -1.6; k <= 1.61; k += 0.5) for(const s of [-1,1]) add(box(0.07, hy1 - hy0 - 0.2, 0.05, 0), ribT, k, (hy0 + hy1)/2, s*1.92, hh);
    add(box(4.1, 0.2, 4.1, 0.02), trim, 0, hy1 + 0.1, 0, hh);
    for(const s of [-1,1]) add(box(3.0, 0.45, 0.05, 0), team, 0, hy1 - 0.5, s*1.96, hh);
    add(box(0.06, 1.0, 1.4, 0), glass, 1.93, hy0 + 3.6, 0, hh);
    add(box(0.9, 0.5, 0.9, 0.03), galvD, -0.6, hy1 + 0.45, 0.6, hh);
    add(box(1.0, 2.1, 0.05, 0), doorW, -0.8, hy0 + 1.55, -1.93, hh);
  }

  // ======================================================================
  // INCLINED CONVEYOR GALLERY — headframe bin → silo head house
  // ======================================================================
  {
    const S = [HX + 3.2, P + 18.7, 7.6], E2 = [SX, SZ];
    const dx = E2[0] - S[0], dz = E2[1] - S[2], dd = Math.hypot(dx, dz), ux = dx/dd, uz = dz/dd;
    const Lh = dd - 1.9, ye = P + 22.2 + 2.0 + 1.3, rise = ye - S[1];
    const L = Math.hypot(Lh, rise), pitch = Math.atan2(rise, Lh);
    const g1 = group(S[0], S[1], S[2]); g1.rotation.y = Math.atan2(-dz, dx);
    const g = group(0, 0, 0, g1); g.rotation.z = pitch;
    const W = 1.5, H = 2.7, T = 1.1;
    add(box(L, 0.25, W*2 + 0.2, 0.03), galvD, L/2, 0.125, 0, g);                       // floor
    for(const s of [-1,1]){
      add(box(L, H, 0.1, 0.02), cladT, L/2, 0.25 + H/2, s*W, g);                          // side walls
      for(let x = 0.3; x < L - 0.2; x += 0.5) add(box(0.06, H - 0.1, 0.05, 0), ribT, x, 0.25 + H/2, s*(W + 0.06), g);
      add(box(L - 0.8, 0.5, 0.05, 0), glass, L/2, 0.25 + H*0.62, s*(W + 0.1), g);
      for(let x = 0.4; x <= L - 0.39; x += (L - 0.8)/12) add(box(0.08, 0.6, 0.06, 0), white, x, 0.25 + H*0.62, s*(W + 0.12), g);
      for(let k = 0; k < 6; k++) add(box(L/6 - 0.4, 0.4, 0.05, 0), team, L/12 + k*L/6, 0.25 + H - 0.35, s*(W + 0.1), g);
      add(box(L, 0.16, 0.14, 0.02), trim, L/2, 0.25 + H + 0.02, s*(W + 0.05), g);
    }
    add(box(L + 0.3, 0.16, W*2 + 0.5, 0.02), roofM, L/2, 0.25 + H + 0.12, 0, g);          // roof
    for(let x = 0.2; x < L; x += 0.6) add(box(0.06, 0.07, W*2 + 0.45, 0), roofR, x, 0.25 + H + 0.23, 0, g);
    // under-truss
    const n = 12, Pn = L/n;
    for(const s of [-1,1]){
      add(box(L, 0.24, 0.22, 0.02), hf, L/2, -T, s*W, g);
      for(let i = 0; i <= n; i++) add(box(0.16, T, 0.16, 0), hf, i*Pn, -T/2, s*W, g);
      for(let i = 0; i < n; i++){ const up = i % 2 === 0; bar([i*Pn, up ? -T : 0, s*W], [(i+1)*Pn, up ? 0 : -T, s*W], 0.1, 0.12, hfD, g); }
    }
    for(let i = 0; i <= n; i++) add(box(0.14, 0.14, W*2, 0), hf, i*Pn, -T, 0, g);
    // world position of a local point on the gallery
    const at = (s, ly, lz) => { root.updateMatrixWorld(true); return g.localToWorld(new V3(s, ly, lz)).toArray(); };
    // lattice trestle at 10 m along the plan line
    const sMid = 10.0/Math.cos(pitch);
    const legs = [];
    for(const ds of [-1.3, 1.3]) for(const k of [-1,1]) legs.push(at(sMid + ds, -T - 0.1, k*(W + 0.35)));
    legs.forEach(p => {
      add(box(1.1, 0.6, 1.1, 0.03), concrete, p[0], P + 0.3, p[2]);
      add(box(0.36, p[1] - P - 0.6, 0.36, 0.02), hf, p[0], P + 0.6 + (p[1] - P - 0.6)/2, p[2]);
    });
    const pairs = [[0,1],[2,3],[0,2],[1,3]];
    const yTopMin = Math.min(...legs.map(p => p[1]));
    for(let y = P + 2.6; y < yTopMin - 0.5; y += 3.2){
      pairs.forEach(([i, j]) => bar([legs[i][0], y, legs[i][2]], [legs[j][0], y, legs[j][2]], 0.2, 0.2, hf));
      const y2 = Math.min(y + 3.2, yTopMin - 0.5);
      if(y2 - y > 1.0) pairs.forEach(([i, j]) => bar([legs[i][0], y, legs[i][2]], [legs[j][0], y2, legs[j][2]], 0.12, 0.12, hfD));
    }
    pairs.forEach(([i, j]) => bar(legs[i], legs[j], 0.3, 0.3, hf));
    // head chute from the gallery into the silo head house roof edge is implicit; add end frames
    for(const xx of [0.05, L - 0.05]) add(box(0.16, H + 0.4, W*2 + 0.3, 0.02), trim, xx, 0.25 + H/2, 0, g);
  }

  // ======================================================================
  // FEEDER CONVEYOR — enclosed reclaim belt from the silo skirt into the mill
  // ======================================================================
  {
    const x0 = MI.x1 + 0.05, x1 = SX - 6.85, zc = SZ, y0 = P + 1.4, y1 = P + 4.0;
    add(box(x1 - x0, y1 - y0, 2.4, 0.04), cladT, (x0+x1)/2, (y0+y1)/2, zc);
    for(let x = x0 + 0.3; x < x1 - 0.1; x += 0.5) for(const s of [-1,1]) add(box(0.06, y1 - y0 - 0.1, 0.05, 0), ribT, x, (y0+y1)/2, zc + s*1.22);
    add(box(x1 - x0 + 0.2, 0.15, 2.7, 0.02), roofM, (x0+x1)/2, y1 + 0.07, zc);
    for(const s of [-1,1]) add(box(x1 - x0 - 0.6, 0.35, 0.05, 0), team, (x0+x1)/2, y1 - 0.4, zc + s*1.25);
    for(const x of [x0 + 1.4, x1 - 1.0]){
      add(box(0.8, y0 - P, 1.8, 0.03), concrete, x, P + (y0 - P)/2, zc);
    }
    add(box(x1 - x0, 0.2, 2.5, 0.02), trim, (x0+x1)/2, y0 + 0.05, zc);
  }
}});
