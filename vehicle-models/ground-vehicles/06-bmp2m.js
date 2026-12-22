registerVehicle({ id:'bmp2m', nation:'Russia', name:'BMP-2M Berezhok', role:'Upgraded infantry fighting vehicle — 30 mm cannon, AG-30, 4× Kornet ATGM', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI;
  const G = paint(0x545f2f);          // Russian green, slightly yellow
  const GD = paint(0x434c26);         // darker green (panels, seams)
  const seam = M(0x2f361b);
  const cable = M(0x4a4a42, {roughness:0.8});
  const wood = paint(0x6b5534);

  // ---------- loft helper: cross-sections (z,y) at stations along X ----------
  function loft(secs, mat, parent){
    const P = secs.map(([x,pts]) => pts.map(([z,y]) => [x,y,z]));
    const n = P[0].length, pos = [];
    const cen = arr => { const c=[0,0,0]; arr.forEach(p=>{c[0]+=p[0];c[1]+=p[1];c[2]+=p[2];}); return c.map(v=>v/arr.length); };
    const tri = (a,b,c,r) => {
      const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
      const mx=(a[0]+b[0]+c[0])/3-r[0], my=(a[1]+b[1]+c[1])/3-r[1], mz=(a[2]+b[2]+c[2])/3-r[2];
      if(nx*mx+ny*my+nz*mz < 0) pos.push(...a,...c,...b); else pos.push(...a,...b,...c);
    };
    for(let s=0;s<P.length-1;s++){
      const r = cen(P[s].concat(P[s+1]));
      for(let i=0;i<n;i++){ const j=(i+1)%n; tri(P[s][i],P[s][j],P[s+1][j],r); tri(P[s][i],P[s+1][j],P[s+1][i],r); }
    }
    const r0 = cen(P[0].concat(P[1])), r1 = cen(P[P.length-1].concat(P[P.length-2]));
    for(let i=1;i<n-1;i++){ tri(P[0][0],P[0][i],P[0][i+1],r0); const L=P[P.length-1]; tri(L[0],L[i],L[i+1],r1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.computeVertexNormals();
    const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ uv[i*2]=p.getX(i)+p.getZ(i)*0.7; uv[i*2+1]=p.getY(i)+p.getZ(i)*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
    return add(g, mat, 0,0,0, parent);
  }

  // ================= HULL =================
  // lower tub between the tracks, sharp lower nose plate
  extrude([[-3.34,0.6],[-3.18,0.42],[2.4,0.42],[3.34,0.86],[3.34,0.92],[-3.34,0.92]], 2.1, G, 0);
  // upper hull: wide fenders, inward-sloped side plates, flat roof, very long shallow glacis to a sharp nose
  const sec = (y0,y1,yr,wb=1.56,wt=1.2) => [[-wb,y0],[wb,y0],[wb,y1],[wt,yr],[-wt,yr],[-wb,y1]];
  loft([[-3.36, sec(0.88,1.0,1.66)], [1.75, sec(0.88,1.0,1.66)], [3.36, sec(0.86,0.92,0.98,1.56,1.3)]], G);

  const GA = Math.atan((1.66-0.98)/(3.36-1.75));        // glacis angle
  const gy = x => 1.66 - (x-1.75)*Math.tan(GA);          // glacis surface height
  const onGlacis = (geo, mat, x, z, lift=0) => { const m = add(geo, mat, x, gy(x)+lift, z); m.rotation.z = -GA; return m; };
  // point on the sloped upper side plate (t: 0 bottom .. 1 roof edge), off = outward offset
  const SA = Math.atan(0.36/0.66);
  const sideP = (x, t, sd, off=0) => [x, 1.0 + 0.66*t + Math.sin(SA)*off, sd*(1.56 - 0.36*t + Math.cos(SA)*off)];
  const onSide = (geo, mat, x, t, sd, off) => { const p = sideP(x,t,sd,off); const m = add(geo, mat, p[0],p[1],p[2]); m.rotation.x = -sd*SA; return m; };

  // --- glacis: folded trim vane (the ribbed board), engine grille, driver's station, lights ---
  onGlacis(box(0.86,0.05,2.24,0.02), GD, 2.86, 0, 0.03);
  for(let i=0;i<6;i++){ const x = 2.5 + i*0.14; onGlacis(box(0.05,0.05,2.14,0.015), G, x, 0, 0.075); }
  [-0.85, 0.85].forEach(z => onGlacis(box(0.12,0.08,0.14), mats.steel, 3.27, z, 0.04));          // vane hinges
  // engine louvre grille (front right)
  onGlacis(box(0.56,0.04,0.9,0.01), mats.dark, 2.1, 0.6, 0.02);
  for(let i=0;i<5;i++) onGlacis(box(0.06,0.05,0.86,0.01), mats.steel, 1.88 + i*0.11, 0.6, 0.045);
  onGlacis(box(0.62,0.03,0.05,0.01), GD, 2.1, 0.12, 0.02);                                         // panel seam
  // access panel with bolts on the left glacis
  onGlacis(box(0.4,0.03,0.45,0.01), GD, 2.15, -0.45, 0.015);
  [[1.98,-0.25],[1.98,-0.65],[2.32,-0.25],[2.32,-0.65]].forEach(([x,z]) => onGlacis(box(0.05,0.04,0.05,0.01), mats.steel, x, z, 0.035));
  // driver's hatch + periscopes (front left)
  add(cyl(0.25,0.27,0.07,10), G, 1.42, 1.695, -0.75);
  add(box(0.08,0.04,0.3), mats.steel, 1.42, 1.74, -0.75);
  onGlacis(box(0.14,0.1,0.62), GD, 1.85, -0.75, 0.04);
  [-0.95,-0.75,-0.55].forEach(z => onGlacis(box(0.05,0.07,0.15,0.01), mats.glass, 1.93, z, 0.06));
  // headlights with wire guards
  [-1, 1].forEach(sd => {
    const z = sd*1.08, x = 2.3, y = gy(x);
    add(box(0.16,0.12,0.2), G, x, y+0.06, z);
    add(box(0.12,0.18,0.16), mats.dark, x+0.02, y+0.17, z);
    const l = add(cyl(0.06,0.06,0.03,10), mats.lamp, x+0.095, y+0.18, z); l.rotation.z = PI/2;
    add(box(0.03,0.22,0.03,0.01), mats.steel, x+0.15, y+0.12, z-0.1);
    add(box(0.03,0.22,0.03,0.01), mats.steel, x+0.15, y+0.12, z+0.1);
    add(box(0.03,0.03,0.23,0.01), mats.steel, x+0.15, y+0.23, z);
  });
  // front tow hooks on the lower nose plate
  [-0.6, 0.6].forEach(z => { const h = add(box(0.16,0.12,0.14), mats.steel, 3.04, 0.7, z); h.rotation.z = -0.4; });

  // --- roof: 4 troop hatches in two rows, central spine, ventilator, tools ---
  add(box(2.3,0.08,0.28), GD, -1.8, 1.69, 0);
  [-1.25, -2.3].forEach(x => [-1, 1].forEach(sd => {
    add(box(0.66,0.06,0.48), G, x, 1.69, sd*0.52);
    add(box(0.52,0.05,0.06), mats.steel, x, 1.72, sd*0.3);                     // hinge
    add(box(0.05,0.05,0.18,0.01), mats.steel, x+0.22, 1.73, sd*0.6);           // handle
  }));
  add(cyl(0.12,0.16,0.12,8), GD, -0.82, 1.71, 0.0);                             // ventilator
  add(cyl(0.16,0.16,0.04,8), G, -0.82, 1.79, 0.0);
  // shovel (right) and crowbar (left) on the roof edge
  { const h = add(cyl(0.025,0.025,0.9,6), wood, -2.0, 1.69, 1.0); h.rotation.z = PI/2;
    add(box(0.26,0.03,0.2), mats.steel, -1.45, 1.68, 1.0);
    const c = add(cyl(0.02,0.02,1.1,6), mats.steel, -2.1, 1.68, -1.0); c.rotation.z = PI/2;
    [-2.5,-1.6].forEach(x => { add(box(0.05,0.05,0.12,0.01), mats.dark, x, 1.69, 1.0); add(box(0.05,0.05,0.1,0.01), mats.dark, x, 1.69, -1.0); }); }
  // hull antenna (rear left)
  add(cyl(0.07,0.09,0.1,8), mats.dark, -3.0, 1.71, -0.95);
  add(cyl(0.012,0.015,1.5,5), mats.dark, -3.0, 2.5, -0.95);

  // --- side plates: firing ports + vision blocks, exhaust, tow cables ---
  [-1, 1].forEach(sd => {
    [-0.75, -1.6, -2.45].forEach(x => {
      onSide(box(0.24,0.22,0.06), GD, x, 0.42, sd, 0.02);
      const b = onSide(cyl(0.06,0.07,0.08,8), mats.steel, x, 0.42, sd, 0.06); b.rotation.x += sd*PI/2;
      onSide(box(0.17,0.07,0.05,0.01), mats.glass, x, 0.86, sd, 0.015);
    });
    // tow cable along the lower edge of the side plate, with clamps and eyes
    const p0 = sideP(-2.95, 0.12, sd, 0.035);
    const c = add(cyl(0.032,0.032,3.6,6), cable, -1.15, p0[1], p0[2]); c.rotation.z = PI/2;
    [-2.6, -1.15, 0.3].forEach(x => onSide(box(0.06,0.09,0.06,0.01), mats.dark, x, 0.12, sd, 0.03));
    [-2.98, 0.68].forEach(x => { const e = add(new THREE.TorusGeometry(0.06,0.018,5,10), cable, x, p0[1], p0[2]); e.rotation.x = PI/2 - sd*SA; });
  });
  // stowage boxes on the rear of each side plate, with straps
  [-1, 1].forEach(sd => {
    onSide(box(0.5,0.34,0.16), GD, -3.0, 0.52, sd, 0.07);
    onSide(box(0.04,0.36,0.05,0.01), mats.dark, -3.12, 0.52, sd, 0.15);
    onSide(box(0.04,0.36,0.05,0.01), mats.dark, -2.88, 0.52, sd, 0.15);
  });
  // exhaust outlet on the right side, forward
  onSide(box(0.46,0.28,0.1), GD, 1.25, 0.5, 1, 0.04);
  [0.42,0.56].forEach(t => onSide(box(0.38,0.04,0.04,0.01), mats.dark, 1.25, t, 1, 0.1));

  // --- side skirts: segmented panels hung from the fender edge, team stripe on each ---
  [-1, 1].forEach(sd => {
    [-2.62,-1.72,-0.82,0.08,0.98,1.88].forEach((x,i) => {
      add(box(0.88,0.27,0.04,0.015), G, x, 0.755, sd*1.575);
      add(box(0.74,0.1,0.012,0.004), mats.team, x, 0.75, sd*1.6);
      add(box(0.05,0.05,0.02,0.01), mats.steel, x-0.36, 0.85, sd*1.6);
    });
    // front fender lip and rear mud flaps
    add(box(0.3,0.05,0.34), G, 3.15, 0.86, sd*1.33);
    add(box(0.04,0.36,0.32), mats.rubber, -3.32, 0.7, sd*1.33);
  });

  // --- rear: bulged fuel-tank doors, lights, hooks ---
  [-1, 1].forEach(sd => {
    add(box(0.06,0.84,0.64), G, -3.38, 1.08, sd*0.4);
    add(box(0.18,0.7,0.52,0.08), G, -3.47, 1.08, sd*0.4);                       // fuel-tank bulge
    add(box(0.04,0.4,0.03), seam, -3.56, 1.08, sd*0.4);
    add(box(0.05,0.05,0.2,0.01), mats.steel, -3.58, 1.12, sd*0.32);             // handle
    [0.8, 1.36].forEach(y => add(cyl(0.035,0.035,0.12,6), mats.steel, -3.39, y, sd*0.73));   // hinges
    add(box(0.06,0.12,0.18), mats.dark, -3.38, 1.52, sd*1.08);                  // tail light
    add(box(0.02,0.07,0.12), mats.red, -3.42, 1.53, sd*1.08);
    add(box(0.14,0.12,0.14), mats.steel, -3.4, 0.72, sd*0.75);                  // tow hook
  });
  // vision block in the left door
  add(box(0.04,0.08,0.14,0.01), mats.glass, -3.565, 1.3, -0.4);

  // ================= RUNNING GEAR =================
  const arc = (cx,cy,r,a0,a1,n) => { const o=[]; for(let i=0;i<=n;i++){ const a=(a0+(a1-a0)*i/n)*PI/180; o.push(new THREE.Vector2(cx+Math.cos(a)*r, cy+Math.sin(a)*r)); } return o; };
  const SPX = 2.95, IDX = -3.0, AY = 0.56;
  const outer = [new THREE.Vector2(-2.55,0), new THREE.Vector2(2.35,0), ...arc(SPX,AY,0.3,-100,90,7), ...arc(IDX,AY,0.3,90,260,7)];
  const inner = [new THREE.Vector2(-2.5,0.07), new THREE.Vector2(2.33,0.07), ...arc(SPX,AY,0.23,-100,90,7), ...arc(IDX,AY,0.23,90,260,7)];
  const tShape = new THREE.Shape(outer); tShape.holes.push(new THREE.Path(inner));
  const tGeo = new THREE.ExtrudeGeometry(tShape, {depth:0.3, bevelEnabled:false}); tGeo.translate(0,0,-0.15);
  const TZ = 1.33;
  [-1, 1].forEach(sd => {
    const zc = sd*TZ;
    add(tGeo, mats.track, 0, 0, zc);
    for(let i=0;i<11;i++) add(box(0.15,0.045,0.34,0.01), mats.pad, -2.4 + i*0.46, 0.022, zc);
    for(let i=0;i<9;i++) add(box(0.15,0.04,0.34,0.01), mats.pad, -2.6 + i*0.6, 0.84, zc);
    // road wheels: twin rubber-tyred discs, dished green hub, axle into the hull
    [2.05,1.2,0.35,-0.5,-1.35,-2.2].forEach(x => {
      [-0.075, 0.075].forEach(o => { const w = add(cyl(0.33,0.33,0.09,12), mats.rubber, x, 0.4, zc + o); w.rotation.x = PI/2; });
      const h = add(cyl(0.22,0.25,0.04,10), G, x, 0.4, zc + sd*0.135); h.rotation.x = PI/2;
      const a = add(cyl(0.06,0.06,0.32,6), mats.steel, x, 0.4, sd*1.17); a.rotation.x = PI/2;
    });
    // front drive sprocket
    { const s = add(cyl(0.25,0.25,0.22,12), mats.steel, SPX, AY, zc); s.rotation.x = PI/2;
      const r = add(cyl(0.17,0.17,0.06,10), GD, SPX, AY, zc + sd*0.13); r.rotation.x = PI/2;
      for(let k=0;k<6;k++){ const a = k/6*PI*2; const t = add(box(0.07,0.07,0.24,0.01), mats.dark, SPX+Math.cos(a)*0.25, AY+Math.sin(a)*0.25, zc); t.rotation.z = a; }
      const ax = add(cyl(0.09,0.09,0.34,8), mats.steel, SPX, AY, sd*1.12); ax.rotation.x = PI/2; }
    // rear idler
    { [-0.07,0.07].forEach(o => { const w = add(cyl(0.24,0.24,0.09,12), mats.rubber, IDX, AY, zc+o); w.rotation.x = PI/2; });
      const h = add(cyl(0.14,0.15,0.04,8), G, IDX, AY, zc + sd*0.13); h.rotation.x = PI/2;
      const arm = add(box(0.5,0.12,0.12), mats.steel, -3.05, 0.6, sd*1.1); arm.rotation.z = 0.25; }
    // return rollers
    [1.62, 0.35, -0.92].forEach(x => {
      const r = add(cyl(0.075,0.075,0.14,8), mats.rubber, x, 0.715, zc); r.rotation.x = PI/2;
      const a = add(cyl(0.03,0.03,0.28,6), mats.steel, x, 0.715, sd*1.17); a.rotation.x = PI/2;
    });
  });

  // ================= TURRET =================
  const T = group(0.35, 1.66, 0);
  const TY = 0.55;                                           // roof height in turret space
  add(cyl(0.86,0.89,0.1,16), GD, 0, 0.05, 0, T);
  frustum(
    [[0.95,-0.45],[0.95,0.45],[0.55,0.95],[-0.75,0.95],[-0.95,0.65],[-0.95,-0.65],[-0.75,-0.95],[0.55,-0.95]],
    [[0.6,-0.35],[0.6,0.35],[0.3,0.72],[-0.6,0.72],[-0.78,0.5],[-0.78,-0.5],[-0.6,-0.72],[0.3,-0.72]],
    0.08, TY, G, T);
  const TA = Math.atan(0.23/0.47);                           // turret side slope
  const tSide = (x, y, sd, off=0) => [x, y + Math.sin(TA)*off, sd*(0.95 - 0.23*(y-0.08)/0.47 + Math.cos(TA)*off)];
  // team stripes on turret sides
  [-1,1].forEach(sd => { const p = tSide(-0.12, 0.19, sd, 0.008); const s = add(box(1.14,0.11,0.02,0.005), mats.team, p[0],p[1],p[2], T); s.rotation.x = -sd*TA; });
  // mantlet + 2A42 30 mm cannon + coax PKT
  add(box(0.32,0.34,0.62), G, 1.0, 0.3, 0, T);
  add(box(0.1,0.24,0.42), GD, 1.18, 0.3, 0, T);
  const gun = (geo, x, y=0.3, z=0, mat=mats.steel) => { const m = add(geo, mat, x, y, z, T); m.rotation.z = PI/2; return m; };
  gun(cyl(0.075,0.075,0.42,10), 1.42);
  gun(cyl(0.045,0.05,1.72,8), 2.41);
  gun(cyl(0.062,0.062,0.2,8), 3.32);
  gun(cyl(0.05,0.062,0.06,8), 3.45);
  gun(cyl(0.025,0.025,0.32,6), 1.3, 0.2, 0.22);
  // smoke grenade launchers (3 per side) on the turret cheeks
  [-1,1].forEach(sd => {
    const g = group(0.68, 0.3, sd*0.65, T); g.rotation.y = -sd*0.675;
    add(box(0.2,0.18,0.3), GD, -0.02, 0, 0, g);
    [-0.09,0,0.09].forEach(z => { const t = add(cyl(0.04,0.04,0.22,6), mats.steel, 0.1, 0.04, z, g); t.rotation.z = -PI/2 + 0.5; });
  });
  // hatches
  [-1,1].forEach(sd => {
    add(cyl(0.26,0.27,0.06,10), G, -0.2, TY+0.03, sd*0.36, T);
    add(box(0.16,0.04,0.05,0.01), mats.steel, -0.2, TY+0.08, sd*0.36, T);
    add(box(0.12,0.06,0.06,0.01), mats.glass, -0.47, TY+0.03, sd*0.2, T);     // rear vision block
  });
  // gunner's new sight box with armoured doors (left front)
  add(box(0.36,0.24,0.34), G, 0.3, TY+0.12, -0.36, T);
  add(box(0.02,0.1,0.24,0.005), mats.glass, 0.485, TY+0.13, -0.36, T);
  [-0.28,-0.44].forEach(z => { const d = add(box(0.03,0.15,0.15,0.01), GD, 0.45, TY+0.31, z, T); d.rotation.z = 0.25; });
  // commander's day sight (right front) and PK-PAN panoramic sight (right rear)
  add(box(0.24,0.18,0.24), G, 0.3, TY+0.09, 0.36, T);
  add(box(0.02,0.08,0.16,0.005), mats.glass, 0.425, TY+0.11, 0.36, T);
  add(cyl(0.085,0.1,0.14,8), GD, -0.56, TY+0.07, 0.3, T);
  add(box(0.22,0.16,0.22), G, -0.56, TY+0.21, 0.3, T);
  add(box(0.02,0.08,0.14,0.005), mats.glass, -0.445, TY+0.22, 0.3, T);
  // antennas on the turret rear corners
  [-1,1].forEach(sd => {
    add(cyl(0.06,0.08,0.1,8), mats.dark, -0.68, TY+0.05, sd*0.47, T);
    add(cyl(0.012,0.015,1.7,5), mats.dark, -0.68, TY+0.9, sd*0.47, T);
  });
  // rear stowage basket
  add(box(0.24,0.04,1.0,0.01), mats.dark, -1.03, 0.22, 0, T);
  [-0.48, 0.48].forEach(z => add(box(0.26,0.3,0.04,0.01), mats.dark, -1.02, 0.36, z, T));
  add(box(0.04,0.04,1.0,0.01), mats.dark, -1.14, 0.5, 0, T);
  add(box(0.2,0.22,0.9,0.06), mats.canvas, -1.03, 0.35, 0, T);

  // AG-30 automatic grenade launcher on a bracket, turret left
  add(box(0.22,0.08,0.3), GD, 0.25, 0.45, -0.86, T);
  add(box(0.24,0.1,0.16), GD, 0.25, 0.53, -0.94, T);
  add(box(0.5,0.13,0.15), mats.steel, 0.32, 0.64, -0.94, T);
  { const b = add(cyl(0.028,0.03,0.42,6), mats.steel, 0.78, 0.66, -0.94, T); b.rotation.z = PI/2;
    const m = add(cyl(0.042,0.042,0.07,6), mats.dark, 1.0, 0.66, -0.94, T); m.rotation.z = PI/2; }
  add(box(0.2,0.16,0.12), M(0x3f4a24), 0.3, 0.62, -1.07, T);                     // ammo box
  add(box(0.16,0.05,0.04,0.01), mats.dark, 0.18, 0.74, -0.94, T);               // sight rail

  // Kornet ATGM launchers: two twin-tube launchers, one each side, on bolted brackets
  [-1,1].forEach(sd => {
    const yc = 0.46, zt = sd*1.15;
    const pa = tSide(-0.5, yc, sd, 0);
    add(box(0.22,0.12, 1.08 - Math.abs(pa[2]) + 0.04), GD, -0.5, yc, sd*(Math.abs(pa[2]) + 1.08)/2, T);  // arm from turret face
    const br = add(box(0.06,0.06,0.36,0.01), GD, -0.2, 0.3, sd*0.92, T); br.rotation.x = sd*0.5;       // brace
    add(box(0.9,0.44,0.04,0.01), GD, -0.55, yc, sd*1.07, T);                                         // cradle plate
    [0.36, 0.56].forEach(y => {
      const t = add(cyl(0.08,0.08,1.2,10), M(0x4d5a2c), -0.55, y, zt, T); t.rotation.z = PI/2;
      [-1.15, 0.05].forEach(x => { const c = add(cyl(0.092,0.092,0.06,10), mats.dark, x, y, zt, T); c.rotation.z = PI/2; });
    });
    [-0.9, -0.2].forEach(x => add(box(0.07,0.44,0.2,0.01), GD, x, yc, zt, T));                       // clamp bands
  });
}});
