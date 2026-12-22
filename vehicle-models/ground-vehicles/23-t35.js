registerVehicle({ id:'t35', nation:'Soviet Union', name:'T-35', role:'Soviet five-turret heavy tank (1930s)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const G   = paint(0x556036);          // 4BO green
  const GL  = paint(0x67723f);          // lighter green panels
  const GD  = paint(0x464f2b);          // darker green (rivets, seams on paint)
  const seam = M(0x2f3520);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass;
  const wood = paint(0x7a5a36);
  const cableM = M(0x45443d, {roughness:0.8});

  // ---------- local helpers ----------
  const X = Math.PI/2;
  const cx = (m) => { m.rotation.z = X; return m; };   // cylinder along X
  const cz = (m) => { m.rotation.x = X; return m; };   // cylinder along Z
  const xf = (g, x=0, y=0, z=0, rx=0, ry=0, rz=0) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), new THREE.Vector3(1,1,1));
    g.applyMatrix4(m); return g;
  };
  function mergeGeos(list){
    const pos = [], nor = [], uv = [];
    list.forEach(g0 => {
      const g = g0.index ? g0.toNonIndexed() : g0;
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        if(n) nor.push(n.getX(i), n.getY(i), n.getZ(i)); else nor.push(0,1,0);
        if(u) uv.push(u.getX(i), u.getY(i)); else uv.push(0,0);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  const merged = (list, mat, parent) => add(mergeGeos(list), mat, 0, 0, 0, parent);
  const riv = (r=0.024) => new THREE.SphereGeometry(r, 5, 3);
  // rivets along a straight line
  const rivLine = (a, b, n, r) => { const out = []; for(let i=0;i<n;i++){ const t = n === 1 ? 0.5 : i/(n-1); out.push(xf(riv(r), a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t)); } return out; };
  // rivets around a vertical circle (turret walls)
  const rivRing = (R, y, n, r, skip) => { const out = []; for(let i=0;i<n;i++){ const a = i/n*Math.PI*2; if(skip && skip(a)) continue; out.push(xf(riv(r), Math.cos(a)*R, y, Math.sin(a)*R)); } return out; };
  function rod(a, b, r, mat, parent, seg=6){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = add(cyl(r, r, d.length(), seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize());
    return m;
  }
  // cylindrical band (team stripe) around a turret wall: theta 0 = +Z (right side)
  const band = (R, y, h, th0, len, parent) => add(new THREE.CylinderGeometry(R, R, h, 20, 1, true, th0, len), new THREE.MeshStandardMaterial({color:team.color, roughness:0.6, flatShading:true, side:THREE.DoubleSide}), 0, y, 0, parent);
  // keep stripes in sync with the team-colour buttons: share the colour object
  const bandMats = [];
  const teamBand = (R, y, h, th0, len, parent) => { const m = band(R, y, h, th0, len, parent); m.material.color = team.color; bandMats.push(m); return m; };

  // ======================================================================
  // HULL
  // ======================================================================
  // lower hull: side profile across the full hull width (z ±1.0)
  extrude([[-4.62,0.6],[-4.3,0.55],[4.2,0.55],[4.68,0.95],[4.72,1.22],[4.38,1.5],[-4.62,1.5]], 2.0, G, 0, undefined, 0.04);
  // belly plate seam
  add(box(8.6,0.04,1.9,0.01), GD, -0.05, 0.56, 0);
  // upper hull (fighting compartment + engine deck) with sloped upper glacis and rear deck
  extrude([[-4.6,1.48],[4.36,1.48],[3.55,1.85],[-4.22,1.85],[-4.6,1.63]], 2.0, G, 0, undefined, 0.03);
  // raised platform for the main turret
  plate([[-0.92,-0.98],[1.32,-0.98],[1.42,-0.85],[1.42,0.85],[1.32,0.98],[-0.92,0.98],[-1.02,0.85],[-1.02,-0.85]], 1.83, 2.13, GL);
  // roof panel seams
  [[2.95,0],[-1.25,0],[-2.8,0]].forEach(([x,z]) => add(box(0.04,0.02,1.9,0.005), seam, x, 1.855, z));
  // roof edge rivets
  [-1,1].forEach(sd => {
    merged(rivLine([3.5,1.86,sd*0.96],[-4.15,1.86,sd*0.96], 40, 0.022), GD);
    merged(rivLine([4.3,1.52,sd*1.01],[-4.55,1.52,sd*1.01], 44, 0.022).concat(rivLine([3.5,1.82,sd*1.01],[-4.15,1.82,sd*1.01], 40, 0.022)), GD);
    merged(rivLine([1.38,2.11,sd*0.94],[-0.98,2.11,sd*0.94], 12, 0.022), GD);
    // vertical riveted seams on the superstructure side
    merged([2.6,0.9,-0.4,-2.0,-3.0].flatMap(x => rivLine([x,1.55,sd*1.01],[x,1.8,sd*1.01], 4, 0.02)), GD);
    // lower hull riveted seams (visible above the skirts from low angles)
    merged(rivLine([4.1,0.6,sd*1.01],[-4.2,0.6,sd*1.01], 36, 0.02), GD);
  });

  // ---------- driver's cab at the very front ----------
  plate([[3.25,-0.42],[4.32,-0.42],[4.32,0.42],[3.25,0.42]], 1.48, 1.98, G);
  add(box(1.0,0.04,0.78,0.01), GL, 3.8, 1.99, 0);
  // driver's vision hatch in the front plate
  add(box(0.06,0.3,0.5), GL, 4.34, 1.74, 0);
  add(box(0.04,0.04,0.3,0.005), glass, 4.38, 1.78, 0);
  add(box(0.08,0.06,0.36,0.01), G, 4.37, 1.84, 0);                       // visor lip
  [-0.18, 0.18].forEach(z => cz(add(cyl(0.025,0.025,0.1,6), steel, 4.37, 1.9, z)));
  add(box(0.06,0.04,0.12,0.005), steel, 4.38, 1.65, 0);                  // handle
  // cab roof periscope and cab rivets
  add(box(0.16,0.12,0.14), G, 3.6, 2.06, -0.2);
  add(box(0.03,0.06,0.1,0.005), glass, 3.69, 2.07, -0.2);
  merged(rivLine([4.33,1.96,-0.4],[4.33,1.96,0.4], 8, 0.02).concat(rivLine([4.33,1.52,-0.4],[4.33,1.52,0.4], 8, 0.02), rivLine([3.3,1.96,0.43],[4.3,1.96,0.43], 8, 0.02), rivLine([3.3,1.96,-0.43],[4.3,1.96,-0.43], 8, 0.02)), GD);
  // glacis: lower front plate seam, tow hooks, rivets
  merged(rivLine([4.7,1.2,-0.95],[4.7,1.2,0.95], 14, 0.022).concat(rivLine([4.45,0.8,-0.95],[4.45,0.8,0.95], 14, 0.022)), GD);
  [-0.65, 0.65].forEach(z => {
    add(box(0.16,0.16,0.18), steel, 4.7, 0.98, z);
    const h = add(new THREE.TorusGeometry(0.08, 0.022, 4, 8), steel, 4.8, 0.95, z); h.rotation.y = X;
  });
  // spare track links on the upper glacis
  const gl = Math.atan2(1.85-1.48, 4.36-3.55);
  [-0.7, 0.72].forEach(z => [0,1].forEach(i => {
    const x = 3.78 + i*0.3, l = add(box(0.24,0.05,0.5), dark, x, 1.85 - (x-3.55)*Math.tan(gl) + 0.02, z);
    l.rotation.z = -gl;
  }));
  // siren / horn on the glacis
  const sir = cx(add(cyl(0.05,0.07,0.14,8), steel, 4.1, 1.66, 0.55)); sir.rotation.z = -X + 0.4;

  // ---------- headlights with wire guards on the front fenders ----------
  [-1, 1].forEach(sd => {
    const z = sd*1.3;
    add(cyl(0.025,0.03,0.14,6), steel, 4.1, 1.6, z);
    cx(add(cyl(0.1,0.085,0.16,10), dark, 4.12, 1.73, z));
    cx(add(cyl(0.085,0.085,0.02,10), mats.lamp, 4.21, 1.73, z));
    // guard: arched bars from the fender over the lamp
    [-0.1, 0.1].forEach(dz => { const t = add(new THREE.TorusGeometry(0.17, 0.011, 4, 10, Math.PI), steel, 4.14, 1.54, z + dz); });
    rod([4.31,1.54,z],[4.31,1.71,z], 0.011, steel);
  });

  // ---------- fenders, mudguards ----------
  [-1, 1].forEach(sd => {
    add(box(8.88,0.06,0.64,0.015), G, -0.06, 1.51, sd*1.32);
    const fm = add(box(0.36,0.05,0.64,0.012), G, 4.54, 1.43, sd*1.32); fm.rotation.z = -0.62;
    const rm = add(box(0.34,0.05,0.64,0.012), G, -4.62, 1.42, sd*1.32); rm.rotation.z = 0.62;
    add(box(0.05,0.3,0.5,0.01), rubber, -4.76, 1.2, sd*1.32);            // rear mud flap
    // fender edge rivets
    merged(rivLine([4.3,1.545,sd*1.6],[-4.4,1.545,sd*1.6], 46, 0.018), GD);
  });

  // ======================================================================
  // RUNNING GEAR
  // ======================================================================
  const IDL = [4.3, 0.75], SPR = [-4.35, 0.78];
  function loop(off){
    const pts = [];
    pts.push([-3.6+off*0.5, off], [3.45-off*0.3, off]);
    const Ri = 0.44-off; for(let i=0;i<=12;i++){ const a = -1.745 + i/12*(1.745+X); pts.push([IDL[0]+Math.cos(a)*Ri, IDL[1]+Math.sin(a)*Ri]); }
    const Rs = 0.48-off; for(let i=0;i<=12;i++){ const a = X + i/12*(4.54-X); pts.push([SPR[0]+Math.cos(a)*Rs, SPR[1]+Math.sin(a)*Rs]); }
    return pts;
  }
  const innerTopY = x => 1.10 + (IDL[0]-x)/(IDL[0]-SPR[0])*0.07;
  const MSTA = [-3.12,-2.56, -1.3,-0.74, 0.52,1.08, 2.34,2.9];   // 8 road wheels in 4 bogies
  function runningGear(sd){
    const zc = sd*1.29;
    // track belt (outer loop with the inner loop cut out)
    const outer = loop(0), inner = loop(0.09).reverse();
    const sh = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], p[1])));
    sh.holes.push(new THREE.Path(inner.map(p => new THREE.Vector2(p[0], p[1]))));
    const tg = new THREE.ExtrudeGeometry(sh, {depth:0.52, bevelEnabled:false});
    tg.translate(0, 0, -0.26);
    add(tg, mats.track, 0, 0, zc);
    // track shoes / grousers along the outer loop (one merged mesh)
    const ol = outer.concat([outer[0]]), shoes = [];
    let carry = 0;
    for(let i=0;i<ol.length-1;i++){
      const a = ol[i], b = ol[i+1], dx = b[0]-a[0], dy = b[1]-a[1], L = Math.hypot(dx,dy), ang = Math.atan2(dy,dx);
      for(let t=carry; t<L; t+=0.17){ const x = a[0]+dx*t/L, y = a[1]+dy*t/L; shoes.push(xf(new THREE.BoxGeometry(0.08,0.035,0.54), x - Math.sin(ang)*0.012, Math.max(0.0175, y + Math.cos(ang)*0.012), zc, 0, 0, ang)); carry = t; }
      carry = (carry + 0.17) - L; if(carry < 0) carry = 0;
    }
    merged(shoes, mats.pad);
    // track guide horns (centre teeth) on the bottom run
    const horns = []; for(let x=-3.4;x<3.4;x+=0.34) horns.push(xf(new THREE.BoxGeometry(0.08,0.08,0.05), x, 0.12, zc));
    merged(horns, steel);
    // road wheels: two rubber-tyred discs per station straddling the guide horns
    MSTA.forEach(x => {
      [-0.12, 0.12].forEach(dz => cz(add(cyl(0.25,0.25,0.1,12), rubber, x, 0.34, zc + dz)));
      cz(add(cyl(0.07,0.07,0.06,8), dark, x, 0.34, zc + sd*0.19));
    });
    // bogies: beam between each wheel pair, pivot arm and spring tower up to the fender
    for(let k=0;k<4;k++){
      const xm = (MSTA[k*2]+MSTA[k*2+1])/2;
      add(box(0.72,0.1,0.16), steel, xm, 0.36, zc);
      add(box(0.12,0.26,0.1), steel, xm, 0.5, zc);
      cz(add(cyl(0.06,0.06,0.34,8), steel, xm, 0.6, sd*1.14));
    }
    // return rollers on stub axles
    [3.05, 1.7, 0.1, -1.55, -3.0].forEach(x => {
      const y = innerTopY(x) - 0.075;
      cz(add(cyl(0.08,0.08,0.3,8), rubber, x, y, zc));
      cz(add(cyl(0.035,0.035,0.34,6), steel, x, y, sd*1.12));
    });
    // rear drive sprocket (two toothed rings), hub and final-drive housing
    [-0.15, 0.15].forEach(dz => {
      cz(add(cyl(0.38,0.38,0.07,14), steel, SPR[0], SPR[1], zc + dz));
      const teeth = []; for(let i=0;i<14;i++){ const a = i/14*Math.PI*2; teeth.push(xf(new THREE.BoxGeometry(0.08,0.07,0.07), SPR[0]+Math.cos(a)*0.405, SPR[1]+Math.sin(a)*0.405, zc+dz, 0, 0, a)); }
      merged(teeth, steel);
    });
    cz(add(cyl(0.16,0.16,0.5,10), dark, SPR[0], SPR[1], zc));
    cz(add(cyl(0.11,0.13,0.08,8), steel, SPR[0], SPR[1], zc + sd*0.28));
    merged(rivRing(0.08, 0, 6, 0.018).map(g => xf(g, 0,0,0, X,0,0)).map(g => xf(g, SPR[0], SPR[1], zc + sd*0.32)), steel);
    cz(add(cyl(0.24,0.26,0.16,10), G, SPR[0], SPR[1], sd*1.02));
    // front idler (raised) with crank arm to the hull
    [-0.13, 0.13].forEach(dz => cz(add(cyl(0.34,0.34,0.08,12), steel, IDL[0], IDL[1], zc + dz)));
    cz(add(cyl(0.12,0.12,0.42,8), dark, IDL[0], IDL[1], zc));
    cz(add(cyl(0.08,0.09,0.06,8), steel, IDL[0], IDL[1], zc + sd*0.23));
    const arm = add(box(0.5,0.12,0.1), steel, 4.08, 0.82, sd*1.06); arm.rotation.z = -0.3;
    cz(add(cyl(0.09,0.09,0.12,8), steel, 3.86, 0.9, sd*1.04));
  }
  runningGear(-1); runningGear(1);

  // ======================================================================
  // ARMOURED SIDE SKIRTS
  // ======================================================================
  function skirt(sd){
    const z = sd*1.585, face = sd*1.61;
    // base plate with curved front end
    const prof = [[-3.85,0.42],[3.72,0.42]];
    for(let i=1;i<=8;i++){ const a = -X + i/8*X; prof.push([3.72+Math.cos(a)*0.62, 1.04+Math.sin(a)*0.62]); }
    prof.push([4.38,1.5],[-3.85,1.5]);
    extrude(prof, 0.05, G, z, undefined, 0.012);
    // lower stiffening strip and top angle
    add(box(7.55,0.06,0.03,0.008), GD, -0.07, 0.45, sd*1.618);
    // six riveted panels in lighter green, separated by grooves
    const P0 = -3.75, PW = 1.235;
    for(let i=0;i<6;i++){
      const x0 = P0 + i*PW + 0.025, x1 = x0 + PW - 0.05, xm = (x0+x1)/2, w = x1-x0;
      add(box(w,0.9,0.025,0.008), GL, xm, 0.97, sd*1.62);
      add(box(0.035,0.96,0.02,0.004), seam, x0 - 0.025, 0.97, sd*1.615);   // groove
      // team-colour stripe segment
      add(box(w-0.08,0.15,0.02,0.005), team, xm, 1.2, sd*1.637);
      // mud openings: one low slot and two small square ports
      add(box(0.38,0.13,0.02,0.004), dark, xm, 0.66, sd*1.636);
      add(box(0.12,0.09,0.02,0.004), dark, xm-0.3, 1.36, sd*1.636);
      add(box(0.12,0.09,0.02,0.004), dark, xm+0.3, 1.36, sd*1.636);
      // bolts: top & bottom rows, both vertical edges, and around the slot
      merged([].concat(
        rivLine([x0+0.05,1.39,sd*1.634],[x1-0.05,1.39,sd*1.634], 9, 0.02),
        rivLine([x0+0.05,0.55,sd*1.634],[x1-0.05,0.55,sd*1.634], 9, 0.02),
        rivLine([x0+0.04,0.6,sd*1.634],[x0+0.04,1.34,sd*1.634], 6, 0.02),
        rivLine([x1-0.04,0.6,sd*1.634],[x1-0.04,1.34,sd*1.634], 6, 0.02),
        rivLine([x0+0.2,1.04,sd*1.634],[x1-0.2,1.04,sd*1.634], 6, 0.018)), GD);
    }
    add(box(0.035,0.96,0.02,0.004), seam, P0 + 6*PW, 0.97, sd*1.615);
    // curved front end: rivets following the curve
    const cr = [];
    for(let i=0;i<=8;i++){ const a = -X + i/8*X; cr.push(xf(riv(0.02), 3.72+Math.cos(a)*0.55, 1.04+Math.sin(a)*0.55, face+sd*0.005)); }
    merged(cr.concat(rivLine([3.75,1.44,face],[4.3,1.44,face], 5, 0.02)), GD);
    // skirt hanger brackets under the fender
    [-3.6,-1.3,1.15,3.5].forEach(x => add(box(0.12,0.12,0.6), G, x, 1.42, sd*1.3));
    // rear tow shackle at the skirt end
    add(box(0.1,0.24,0.08), steel, -3.86, 0.95, sd*1.6);
  }
  skirt(-1); skirt(1);

  // ======================================================================
  // TURRETS
  // ======================================================================
  // ---------- main turret (76 mm) ----------
  const T = group(0.22, 2.13, 0);
  add(cyl(1.0,1.03,0.08,20), GD, 0, 0.04, 0, T);                               // ring
  add(cyl(0.94,0.97,0.82,20), G, 0, 0.49, 0, T);                               // body
  add(cyl(0.88,0.94,0.07,20), GL, 0, 0.935, 0, T);                             // roof
  add(box(0.62,0.58,1.12), G, -1.04, 0.46, 0, T);                              // rear bustle
  add(box(0.56,0.05,1.04,0.01), GL, -1.04, 0.765, 0, T);
  // mantlet and short 76 mm KT-28 gun
  add(box(0.3,0.5,0.62), G, 0.98, 0.6, 0, T);
  add(box(0.12,0.36,0.44), GL, 1.16, 0.6, 0, T);
  cx(add(cyl(0.11,0.11,0.45,10), G, 1.4, 0.6, 0, T));
  cx(add(cyl(0.058,0.058,0.85,10), steel, 2.04, 0.6, 0, T));
  cx(add(cyl(0.072,0.072,0.08,10), steel, 2.44, 0.6, 0, T));
  // coaxial DT on the left of the gun
  cx(add(cyl(0.03,0.03,0.28,6), steel, 1.3, 0.48, -0.22, T));
  // ball-mounted DT, front right
  { const a = 0.6, bx = Math.cos(a)*0.94, bz = Math.sin(a)*0.94;
    add(new THREE.SphereGeometry(0.1, 8, 6), G, bx, 0.5, bz, T);
    const b = add(cyl(0.03,0.03,0.34,6), steel, bx + Math.cos(a)*0.2, 0.5, bz + Math.sin(a)*0.2, T); b.rotation.set(0, -a, X); }
  // rear ball-mounted DT in the bustle
  add(new THREE.SphereGeometry(0.09, 8, 6), G, -1.36, 0.45, 0.25, T);
  cx(add(cyl(0.028,0.028,0.3,6), steel, -1.5, 0.45, 0.25, T));
  // commander's hatch (left) and loader's hatch (right) with hinges/handles
  [[-0.25,-0.38,0.3],[-0.3,0.38,0.26]].forEach(([x,z,r]) => {
    add(cyl(r,r+0.02,0.07,10), GL, x, 1.0, z, T);
    add(box(0.08,0.05,r*1.2,0.01), steel, x - r*0.95, 1.02, z, T);
    add(box(0.14,0.04,0.03,0.005), steel, x + r*0.4, 1.05, z, T);
  });
  // PT-1 periscope and observation periscope on the roof
  add(box(0.22,0.2,0.18), G, 0.42, 1.06, 0.3, T);
  add(box(0.03,0.1,0.14,0.005), glass, 0.54, 1.08, 0.3, T);
  add(cyl(0.07,0.08,0.16,8), G, 0.3, 1.04, -0.42, T);
  add(box(0.04,0.04,0.08,0.005), glass, 0.37, 1.1, -0.42, T);
  // roof vent
  add(cyl(0.12,0.14,0.08,8), GD, -0.62, 1.0, 0.0, T);
  // vision ports with armoured covers around the walls
  [1.25, 2.1, -1.25, -2.1].forEach(a => {
    const v = add(box(0.06,0.12,0.24,0.01), G, Math.cos(a)*0.96, 0.62, Math.sin(a)*0.96, T); v.rotation.y = -a;
    const s = add(box(0.02,0.03,0.16,0.003), glass, Math.cos(a)*0.995, 0.62, Math.sin(a)*0.995, T); s.rotation.y = -a;
  });
  // pistol ports
  [1.65, -1.65].forEach(a => { const p = cx(add(cyl(0.05,0.05,0.06,8), GD, Math.cos(a)*0.97, 0.38, Math.sin(a)*0.97, T)); p.rotation.y = -a; });
  // hand-rail frame antenna loop on brackets around the turret
  { const ring = add(new THREE.TorusGeometry(1.16, 0.022, 4, 32), steel, 0, 0.88, 0, T); ring.rotation.x = X;
    for(let i=0;i<8;i++){ const a = (i+0.5)/8*Math.PI*2;
      const r0 = (Math.abs(Math.cos(a)) > 0.8 && Math.cos(a) < 0) ? 1.2 : 0.955;   // rear posts sit on the bustle edge
      rod([Math.cos(a)*(Math.cos(a)<-0.8?1.15:0.955), Math.cos(a)<-0.8?0.75:0.7, Math.sin(a)*(Math.cos(a)<-0.8?1.15:0.955)], [Math.cos(a)*1.16, 0.88, Math.sin(a)*1.16], 0.016, steel, T); } }
  // lifting hooks and rivets
  [0.4, 2.6, -2.6, -0.4].forEach(a => { const h = add(new THREE.TorusGeometry(0.05, 0.014, 4, 8), steel, Math.cos(a)*0.86, 0.99, Math.sin(a)*0.86, T); h.rotation.y = -a + X; });
  merged(rivRing(0.965, 0.16, 40, 0.022), GD, T);
  merged(rivRing(0.95, 0.86, 40, 0.022, a => Math.abs(a - Math.PI) < 0.65), GD, T);
  merged(rivLine([-1.36,0.72,-0.5],[-1.36,0.72,0.5], 9, 0.02).concat(rivLine([-1.36,0.2,-0.5],[-1.36,0.2,0.5], 9, 0.02), rivLine([-1.3,0.72,-0.57],[-0.8,0.72,-0.57], 4, 0.02), rivLine([-1.3,0.72,0.57],[-0.8,0.72,0.57], 4, 0.02)), GD, T);
  // team stripes on both sides of the main turret and across the bustle
  teamBand(0.985, 0.3, 0.16, -0.95, 1.9, T);
  teamBand(0.985, 0.3, 0.16, Math.PI - 0.95 + 0.0, 1.9, T);
  [-1,1].forEach(sd => add(box(0.6,0.16,0.02,0.004), team, -1.04, 0.3, sd*0.565, T));

  // ---------- medium turrets (45 mm), BT-5 type with bustle ----------
  function mediumTurret(x, z, rotY, num){
    const g = group(x, 1.85, z); g.rotation.y = rotY;
    add(cyl(0.7,0.74,0.12,18), GL, 0, 0.06, 0, g);                         // raised base
    merged(rivRing(0.73, 0.08, 26, 0.02), GD, g);
    add(cyl(0.63,0.65,0.04,18), GD, 0, 0.14, 0, g);                        // ring
    add(cyl(0.58,0.6,0.5,18), G, 0, 0.41, 0, g);                           // body
    add(cyl(0.54,0.58,0.04,18), GL, 0, 0.68, 0, g);                        // roof
    add(box(0.36,0.36,0.62), G, -0.7, 0.42, 0, g);                         // bustle
    // mantlet, 45 mm gun, coax DT
    add(box(0.18,0.3,0.4), G, 0.6, 0.38, 0, g);
    cx(add(cyl(0.065,0.065,0.3,8), G, 0.83, 0.38, 0, g));
    cx(add(cyl(0.032,0.032,1.25,8), steel, 1.6, 0.38, 0, g));
    cx(add(cyl(0.042,0.042,0.06,8), steel, 2.2, 0.38, 0, g));
    cx(add(cyl(0.02,0.02,0.3,6), steel, 0.82, 0.3, 0.14, g));
    // hatch, periscope, vision slits, grab rails
    add(cyl(0.22,0.24,0.05,10), GL, -0.12, 0.725, 0, g);
    add(box(0.06,0.04,0.28,0.008), steel, -0.34, 0.735, 0, g);
    add(box(0.12,0.03,0.03,0.005), steel, 0.02, 0.765, 0, g);
    add(box(0.14,0.14,0.12), G, 0.28, 0.76, -0.24, g);
    add(box(0.03,0.06,0.08,0.005), glass, 0.36, 0.77, -0.24, g);
    [1.1, -1.1].forEach(a => {
      const v = add(box(0.05,0.08,0.2,0.008), G, Math.cos(a)*0.59, 0.5, Math.sin(a)*0.59, g); v.rotation.y = -a;
      const s = add(box(0.02,0.025,0.13,0.003), glass, Math.cos(a)*0.615, 0.5, Math.sin(a)*0.615, g); s.rotation.y = -a;
    });
    [-1,1].forEach(sd => rod([-0.55,0.6,sd*0.32],[-0.86,0.6,sd*0.32], 0.016, steel, g));
    add(box(0.02,0.04,0.66,0.004), steel, -0.885, 0.6, 0, g);             // rear rail across bustle
    merged(rivRing(0.6, 0.62, 30, 0.018, a => Math.abs(a - Math.PI) < 0.5).concat(rivRing(0.6, 0.2, 30, 0.018, a => Math.abs(a - Math.PI) < 0.5)), GD, g);
    // team stripes on both sides + bustle sides
    teamBand(0.605, 0.3, 0.12, -0.7, 1.4, g);
    teamBand(0.605, 0.3, 0.12, Math.PI - 0.7, 1.4, g);
    [-1,1].forEach(sd => add(box(0.34,0.12,0.02,0.004), team, -0.7, 0.3, sd*0.315, g));
    // white tactical number on the bustle rear
    add(box(0.02,0.14,0.22,0.004), M(0xe8e6dc), -0.885, 0.42, 0, g);
    add(box(0.022,0.08,0.03,0.003), seam, -0.887, 0.42, num, g);
    return g;
  }
  mediumTurret(2.25, 0.38, 0.12, 0.04);          // front right, gun forward
  mediumTurret(-1.7, -0.38, Math.PI - 0.25, -0.04);  // rear left, gun to the rear

  // ---------- small machine-gun turrets (DT) ----------
  function mgTurret(x, z, rotY){
    const g = group(x, 1.85, z); g.rotation.y = rotY;
    add(cyl(0.51,0.55,0.11,16), GL, 0, 0.055, 0, g);
    merged(rivRing(0.54, 0.07, 20, 0.019), GD, g);
    add(cyl(0.46,0.47,0.04,16), GD, 0, 0.13, 0, g);
    add(cyl(0.42,0.44,0.48,16), G, 0, 0.39, 0, g);
    add(cyl(0.39,0.42,0.04,16), GL, 0, 0.65, 0, g);
    // ball mount and DT with perforated jacket
    add(new THREE.SphereGeometry(0.09, 8, 6), G, 0.43, 0.36, 0, g);
    cx(add(cyl(0.045,0.045,0.22,8), dark, 0.6, 0.36, 0, g));
    cx(add(cyl(0.022,0.022,0.2,6), steel, 0.8, 0.36, 0, g));
    cx(add(cyl(0.032,0.026,0.05,6), steel, 0.91, 0.36, 0, g));
    // hatch, vision slits, rivets
    add(cyl(0.17,0.19,0.05,10), GL, -0.08, 0.69, 0, g);
    add(box(0.05,0.035,0.22,0.006), steel, -0.26, 0.7, 0, g);
    [1.3, -1.3, Math.PI].forEach(a => {
      const v = add(box(0.05,0.07,0.16,0.008), G, Math.cos(a)*0.43, 0.48, Math.sin(a)*0.43, g); v.rotation.y = -a;
      const s = add(box(0.02,0.022,0.1,0.003), glass, Math.cos(a)*0.455, 0.48, Math.sin(a)*0.455, g); s.rotation.y = -a;
    });
    merged(rivRing(0.44, 0.6, 24, 0.017).concat(rivRing(0.44, 0.18, 24, 0.017)), GD, g);
    teamBand(0.445, 0.3, 0.1, -0.6, 1.2, g);
    teamBand(0.445, 0.3, 0.1, Math.PI - 0.6, 1.2, g);
    return g;
  }
  mgTurret(2.86, -0.55, -0.15);                  // front left
  mgTurret(-2.3, 0.55, Math.PI + 0.3);           // rear right

  // ======================================================================
  // ENGINE DECK & REAR
  // ======================================================================
  // two louvred grilles
  [-0.47, 0.47].forEach(z => {
    add(box(1.2,0.05,0.8,0.012), steel, -3.55, 1.865, z);
    add(box(1.08,0.02,0.68,0.005), dark, -3.55, 1.89, z);
    for(let i=0;i<7;i++){ const s = add(box(0.06,0.04,0.7,0.006), GD, -4.05 + i*0.165, 1.9, z); s.rotation.z = 0.5; }
  });
  // central access hatch, filler caps, handles
  add(box(1.0,0.04,0.12,0.008), GL, -3.55, 1.87, 0);
  [-0.4, 0.4].forEach(x => add(box(0.03,0.04,0.1,0.004), steel, -3.55 + x, 1.9, 0));
  [[-2.95,0.6],[-2.95,-0.6]].forEach(([x,z]) => { add(cyl(0.09,0.1,0.05,10), mats.brass, x, 1.875, z); add(box(0.1,0.025,0.025,0.004), steel, x, 1.905, z); });
  // forward deck access plate in front of the grilles
  add(box(0.3,0.03,1.6,0.008), GL, -2.95, 1.86, 0);
  merged(rivLine([-2.82,1.88,-0.78],[-2.82,1.88,0.78], 10, 0.018).concat(rivLine([-3.08,1.88,-0.78],[-3.08,1.88,0.78], 10, 0.018)), GD);
  // outlet louvres on the sloped rear deck
  const rs = Math.atan2(1.85-1.63, 4.6-4.22);
  for(let i=0;i<4;i++){ const x = -4.27 - i*0.085; const l = add(box(0.07,0.03,1.7,0.005), GD, x, 1.85 - (-4.22 - x)*Math.tan(rs) + 0.025, 0); l.rotation.z = rs + 0.35; }
  // side air-intake boxes with louvres above the fenders
  [-1, 1].forEach(sd => {
    add(box(1.1,0.28,0.14,0.02), G, -3.55, 1.69, sd*1.06);
    for(let i=0;i<6;i++) add(box(0.05,0.22,0.03,0.005), dark, -3.98 + i*0.17, 1.69, sd*1.135);
    add(box(1.12,0.03,0.17,0.006), GL, -3.55, 1.845, sd*1.06);
  });
  // large exhaust silencer across the rear plate
  cz(add(cyl(0.2,0.2,1.6,14), M(0x3d3a33, {roughness:0.75}), -4.83, 1.24, 0));
  [-0.8, 0.8].forEach(z => cz(add(cyl(0.21,0.21,0.05,14), steel, -4.83, 1.24, z)));
  [-0.45, 0, 0.45].forEach(z => { const s = add(new THREE.TorusGeometry(0.205, 0.018, 4, 14), steel, -4.83, 1.24, z); });
  [-0.55, 0.55].forEach(z => add(box(0.24,0.08,0.12,0.01), steel, -4.68, 1.02, z));   // brackets to the rear plate
  [-0.55, 0.55].forEach(z => add(box(0.24,0.08,0.12,0.01), steel, -4.68, 1.46, z));
  rod([-4.9,1.06,0.62],[-5.0,0.86,0.75], 0.055, M(0x2b2925)); // outlet pipe
  // rear plate: access door, tail light, tow hooks, pintle, rivets
  add(box(0.04,0.42,0.7,0.01), GL, -4.64, 0.82, -0.05);
  [-0.3, 0.2].forEach(z => cz(add(cyl(0.025,0.025,0.12,6), steel, -4.67, 1.0, z)));
  add(box(0.05,0.12,0.1,0.01), mats.red, -4.64, 1.38, 0.82);
  add(box(0.08,0.08,0.06,0.01), steel, -4.66, 1.28, 0.82);
  [-0.8, 0.8].forEach(z => { add(box(0.14,0.14,0.16), steel, -4.66, 0.7, z); const h = add(new THREE.TorusGeometry(0.07, 0.02, 4, 8), steel, -4.75, 0.68, z); h.rotation.y = X; });
  add(box(0.2,0.12,0.16), steel, -4.7, 0.62, 0.3);
  merged(rivLine([-4.635,1.45,-0.95],[-4.635,1.45,0.95], 14, 0.02).concat(rivLine([-4.635,0.64,-0.95],[-4.635,0.64,-0.5], 4, 0.02), rivLine([-4.635,0.64,0.45],[-4.635,0.64,0.95], 4, 0.02)), GD);

  // ======================================================================
  // STOWAGE, TOOLS, CABLES, TIE-DOWNS
  // ======================================================================
  function stowBox(x, z, w, h, d){
    add(box(w,h,d,0.02), G, x, 1.54 + h/2, z);
    add(box(w+0.02,0.03,d+0.02,0.008), GL, x, 1.54 + h + 0.01, z);
    [-0.3, 0.3].forEach(f => add(box(0.05,0.08,0.02,0.004), steel, x + f*w, 1.54 + h - 0.05, z + Math.sign(z)*(d/2+0.005)));
    add(box(w*0.9,0.025,0.025,0.004), steel, x, 1.54 + h + 0.03, z - Math.sign(z)*(d/2-0.03)); // lid hinge
  }
  // right fender
  stowBox(3.0, 1.38, 0.9, 0.3, 0.42);
  stowBox(-0.35, 1.38, 1.1, 0.32, 0.42);
  // left fender
  stowBox(2.85, -1.38, 0.95, 0.3, 0.42);
  stowBox(0.85, -1.38, 1.05, 0.28, 0.42);
  // tow cables along both superstructure sides, resting on the fenders, eyes hooked on brackets
  [-1, 1].forEach(sd => {
    const zc = sd*1.065, pts = [];
    for(let i=0;i<=10;i++){ const x = -2.55 + i*0.48; pts.push(new THREE.Vector3(x, 1.58 + (i%2 ? 0.015 : 0), zc)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.032, 5), cableM, 0, 0, 0);
    [-2.62, 2.32].forEach(x => {
      const e = add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), cableM, x, 1.6, zc); e.rotation.y = 0;
      add(box(0.06,0.12,0.06,0.008), steel, x + (x<0?-0.05:0.05), 1.62, sd*1.02);
    });
  });
  // shovel (right fender)
  cx(add(cyl(0.022,0.022,0.9,6), wood, -1.65, 1.57, 1.45));
  add(box(0.3,0.02,0.22,0.004), steel, -2.22, 1.56, 1.45);
  [-1.9,-1.35].forEach(x => add(box(0.05,0.06,0.08,0.006), steel, x, 1.57, 1.45));
  // crowbar and jack (right fender)
  cx(add(cyl(0.02,0.02,1.1,6), steel, 1.25, 1.565, 1.52));
  [0.9,1.6].forEach(x => add(box(0.05,0.05,0.07,0.006), steel, x, 1.565, 1.52));
  cx(add(cyl(0.08,0.08,0.4,8), GD, 1.25, 1.62, 1.3));
  [1.1,1.4].forEach(x => add(box(0.04,0.18,0.2,0.006), steel, x, 1.62, 1.3));
  // axe and saw (left fender)
  cx(add(cyl(0.022,0.022,0.7,6), wood, -1.6, 1.57, -1.45));
  add(box(0.08,0.03,0.2,0.005), steel, -1.98, 1.565, -1.45);
  add(box(0.8,0.015,0.12,0.003), steel, -0.9, 1.555, -1.48);
  add(box(0.06,0.05,0.14,0.006), wood, -0.47, 1.565, -1.48);
  [-1.85,-1.35,-1.1,-0.65].forEach(x => add(box(0.05,0.06,0.08,0.006), steel, x, 1.57, x < -1.2 ? -1.45 : -1.48));
  // spare track links (left fender, rear)
  [-2.7,-2.45].forEach(x => add(box(0.2,0.05,0.4,0.01), dark, x, 1.565, -1.38));
  add(box(0.06,0.08,0.44,0.006), steel, -2.575, 1.58, -1.38);
  // tie-down rings on the fenders
  [[4.0,1],[4.0,-1],[-4.3,1],[-4.3,-1],[2.2,1],[-1.0,-1]].forEach(([x,sd]) => {
    add(box(0.07,0.04,0.05,0.006), steel, x, 1.56, sd*1.58);
    const r = add(new THREE.TorusGeometry(0.045, 0.012, 4, 8), steel, x, 1.6, sd*1.58);
  });
  // grab handles on the superstructure sides
  [-1,1].forEach(sd => [2.0, -1.5].forEach(x => add(box(0.28,0.04,0.04,0.006), steel, x, 1.78, sd*1.02)));
  // pistol ports on the hull sides
  [-1,1].forEach(sd => [3.1, 0.1].forEach(x => cz(add(cyl(0.05,0.05,0.04,8), GD, x, 1.7, sd*1.005))));
}});
