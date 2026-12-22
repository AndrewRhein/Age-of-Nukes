registerVehicle({ id:'2s7m-malka', nation:'Russia', name:'2S7M Malka', role:'Heavy 203 mm self-propelled gun', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const V = THREE.Vector3, PI = Math.PI;

  // ---------- materials ----------
  const CAM = camo(['#56603a', '#a39468', '#33291f'], {scale:0.8, seed:11});
  const CAM2 = camo(['#56603a', '#a39468', '#33291f'], {scale:1.3, seed:5});
  const green = paint(0x535d37);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const glass = M(0x4a8aa6, {roughness:0.3});
  const dirt = paint(0x6a5638), dirt2 = paint(0x56462e);
  const shellM = paint(0x4b5230), brass = mats.brass;

  // ---------- small helpers ----------
  const SIDES = [-1, 1];
  function rod(a, b, r, mat, seg = 8, rb){
    const d = new V(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const len = d.length();
    const m = add(cyl(r, rb === undefined ? r : rb, len, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(new V(0,1,0), d.normalize());
    return m;
  }
  // cylinder along X (rTop toward +x)
  function xcyl(r1, r0, len, mat, x, y, z, seg = 14, parent){
    const m = add(cyl(r1, r0, len, seg), mat, x, y, z, parent); m.rotation.z = -PI/2; return m;
  }
  // cylinder along Z (wheels, axles)
  function zcyl(r, len, mat, x, y, z, seg = 16, parent){
    const m = add(cyl(r, r, len, seg), mat, x, y, z, parent); m.rotation.x = PI/2; return m;
  }
  // merge many transformed geometries into one (non-indexed)
  function merged(list, mat){
    const pos = [], nor = [];
    list.forEach(({g, m}) => {
      const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(m); n.computeVertexNormals();
      pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return add(G, mat);
  }

  // ======================================================================
  // RUNNING GEAR  (T-80 derived: 7 road wheels, sprocket FRONT, idler rear)
  // ======================================================================
  const TZ = 1.38, TW = 0.6, TT = 0.09;          // track centre z, width, thickness
  const RW = 0.36, WY = RW + TT;                  // road wheel radius / centre height
  const wheelX = [-3.05, -2.08, -1.11, -0.14, 0.83, 1.8, 2.77];
  const SPR = [3.88, 0.78, 0.31], IDL = [-3.88, 0.76, 0.3];
  const rollerX = [2.1, 0.0, -2.0], RR = 0.1, RY = 1.07 - RR;

  // track path: circles in CCW order (seen from +z): idler -> wheels -> sprocket -> rollers
  const circles = [[IDL[0], IDL[1], IDL[2]]];
  wheelX.forEach(x => circles.push([x, WY, RW]));
  circles.push([SPR[0], SPR[1], SPR[2]]);
  rollerX.forEach(x => circles.push([x, RY, RR]));
  const C = circles.map(c => [c[0], c[1], c[2] + TT/2]);
  // tangent points
  const segs = [];
  for(let i=0;i<C.length;i++){
    const A = C[i], B = C[(i+1)%C.length];
    const dx = B[0]-A[0], dy = B[1]-A[1], L = Math.hypot(dx, dy);
    const th = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (A[2]-B[2])/L)));
    const na = th - al;
    segs.push({i, ang:na, p0:[A[0]+A[2]*Math.cos(na), A[1]+A[2]*Math.sin(na)], p1:[B[0]+B[2]*Math.cos(na), B[1]+B[2]*Math.sin(na)]});
  }
  // build path pieces: line seg i, then arc on circle i+1 from seg i angle to seg i+1 angle
  const pieces = [];
  for(let i=0;i<segs.length;i++){
    const s = segs[i], n = segs[(i+1)%segs.length], c = C[(i+1)%C.length];
    pieces.push({type:'L', a:s.p0, b:s.p1, len:Math.hypot(s.p1[0]-s.p0[0], s.p1[1]-s.p0[1])});
    let d = n.ang - s.ang; d = ((d % (2*PI)) + 2*PI) % (2*PI); if(d > 2*PI - 0.02) d = 0;
    pieces.push({type:'A', c, a0:s.ang, d, len:d*c[2]});
  }
  const total = pieces.reduce((a,p)=>a+p.len,0);
  function at(s){
    for(const p of pieces){
      if(s <= p.len || p === pieces[pieces.length-1]){
        if(p.type === 'L'){ const t = p.len ? s/p.len : 0; return {x:p.a[0]+(p.b[0]-p.a[0])*t, y:p.a[1]+(p.b[1]-p.a[1])*t, r:Math.atan2(p.b[1]-p.a[1], p.b[0]-p.a[0])}; }
        const a = p.a0 + (p.len ? s/p.c[2] : 0);
        return {x:p.c[0]+p.c[2]*Math.cos(a), y:p.c[1]+p.c[2]*Math.sin(a), r:a + PI/2};
      }
      s -= p.len;
    }
  }
  const NL = Math.round(total / 0.17), pitch = total / NL;
  SIDES.forEach(sd => {
    const links = [], pads = [];
    const gL = new THREE.BoxGeometry(pitch*0.84, TT, TW), gG = new THREE.BoxGeometry(pitch*0.5, 0.035, TW*0.92);
    const gH = new THREE.BoxGeometry(pitch*0.4, 0.07, 0.07);
    for(let k=0;k<NL;k++){
      const p = at(k*pitch + pitch/2);
      const q = new THREE.Quaternion().setFromAxisAngle(new V(0,0,1), p.r);
      const nx = Math.sin(p.r), ny = -Math.cos(p.r);     // outward normal (right of travel)
      links.push({g:gL.clone(), m:new THREE.Matrix4().compose(new V(p.x, p.y, sd*TZ), q, new V(1,1,1))});
      pads.push({g:gG.clone(), m:new THREE.Matrix4().compose(new V(p.x+nx*(TT/2+0.012), p.y+ny*(TT/2+0.012), sd*TZ), q, new V(1,1,1))});
      // centre guide horn (inward)
      pads.push({g:gH.clone(), m:new THREE.Matrix4().compose(new V(p.x-nx*(TT/2+0.03), p.y-ny*(TT/2+0.03), sd*TZ), q, new V(1,1,1))});
    }
    merged(links, mats.track).name = 'track';
    merged(pads, mats.pad).name = 'track grousers';
  });

  SIDES.forEach(sd => {
    // road wheels: twin rubber-tyred discs + hub
    wheelX.forEach(x => {
      zcyl(RW, 0.22, rubber, x, WY, sd*(TZ-0.15), 18).name = 'road wheel inner';
      zcyl(RW, 0.22, rubber, x, WY, sd*(TZ+0.15), 18).name = 'road wheel outer';
      zcyl(RW*0.78, 0.06, green, x, WY, sd*(TZ+0.27), 14).name = 'wheel disc';
      zcyl(0.1, 0.06, steel, x, WY, sd*(TZ+0.31), 8).name = 'hub';
      // swing arm to hull
      const a = add(box(0.5, 0.12, 0.12, 0.02), dark, x+0.2, WY+0.06, sd*1.02); a.rotation.z = 0.3;
    });
    // drive sprocket (front)
    zcyl(SPR[2], 0.12, steel, SPR[0], SPR[1], sd*(TZ-0.2), 12).name = 'sprocket ring in';
    zcyl(SPR[2], 0.12, steel, SPR[0], SPR[1], sd*(TZ+0.2), 12).name = 'sprocket ring out';
    zcyl(SPR[2]*0.75, 0.42, dark, SPR[0], SPR[1], sd*TZ, 10);
    zcyl(0.12, 0.1, green, SPR[0], SPR[1], sd*(TZ+0.3), 8).name = 'sprocket hub';
    zcyl(0.16, 0.2, dark, SPR[0], SPR[1], sd*1.12, 8).name = 'final drive';
    // idler (rear)
    zcyl(IDL[2], 0.22, steel, IDL[0], IDL[1], sd*(TZ-0.15), 16);
    zcyl(IDL[2], 0.22, steel, IDL[0], IDL[1], sd*(TZ+0.15), 16);
    zcyl(0.1, 0.08, dark, IDL[0], IDL[1], sd*(TZ+0.28), 8);
    zcyl(0.12, 0.16, dark, IDL[0], IDL[1], sd*1.1, 8);
    // return rollers on stub axles
    rollerX.forEach(x => {
      zcyl(RR, 0.32, rubber, x, RY, sd*TZ, 10).name = 'return roller';
      zcyl(0.04, 0.3, dark, x, RY, sd*1.12, 6);
    });
  });

  // ======================================================================
  // HULL
  // ======================================================================
  // lower hull between the tracks (side profile)
  extrude([[-4.05,0.42],[3.55,0.42],[4.38,1.0],[4.38,1.2],[-4.05,1.2],[-4.1,0.7]], 2.16, CAM, 0, undefined, 0.04).name = 'lower hull';
  // sponson / upper hull over tracks
  add(box(8.5, 0.26, 3.34, 0.05), CAM, 0.1, 1.33, 0).name = 'upper hull';
  // front glacis plate
  const gl = add(box(0.06, 0.62, 2.1, 0.02), CAM2, 4.02, 0.74, 0); gl.rotation.z = -0.95;
  // front fenders angling over the sprocket
  SIDES.forEach(sd => {
    const f = add(box(0.7, 0.05, 0.64, 0.015), green, 4.55, 1.27, sd*1.37); f.rotation.z = -0.35;
    const r = add(box(0.5, 0.05, 0.64, 0.015), green, -4.38, 1.27, sd*1.37); r.rotation.z = 0.3;
    // rubber mud flaps
    add(box(0.02, 0.32, 0.56, 0.005), rubber, 4.82, 1.05, sd*1.37);
  });

  // segmented side skirts with team band
  const skX = [-3.75, -2.55, -1.35, -0.15, 1.05, 2.25, 3.45];
  SIDES.forEach(sd => {
    skX.forEach((x, i) => {
      add(box(1.16, 0.36, 0.035, 0.012), CAM, x+0.6, 1.1, sd*1.69).name = 'skirt';
      add(box(0.06, 0.06, 0.03, 0.01), steel, x+0.15, 1.22, sd*1.715);
      add(box(0.06, 0.06, 0.03, 0.01), steel, x+1.05, 1.22, sd*1.715);
      if(i !== 3) add(box(1.0, 0.1, 0.02, 0.006), team, x+0.6, 1.08, sd*1.712).name = 'team stripe';
    });
  });

  // ---------- armoured crew cab (front) ----------
  extrude([[1.95,1.46],[4.25,1.46],[3.98,2.28],[3.68,2.72],[1.95,2.72]], 3.28, CAM, 0, undefined, 0.05).name = 'cab';
  // cab roof plate
  add(box(1.85, 0.05, 3.18, 0.02), CAM2, 2.8, 2.74, 0);
  // front windows (on the upper sloped face) with raised armoured shutters
  const wz = [-1.18, -0.4, 0.4, 1.18];
  wz.forEach(z => {
    const fr = add(box(0.04, 0.42, 0.7, 0.01), dark, 3.877, 2.528, z); fr.rotation.z = 0.59;
    const g = add(box(0.03, 0.32, 0.58, 0.01), glass, 3.897, 2.538, z); g.rotation.z = 0.59;
    const sh = add(box(0.46, 0.04, 0.72, 0.015), CAM2, 3.9, 2.9, z); sh.rotation.z = 0.7; sh.name = 'window shutter';
    add(box(0.06, 0.06, 0.1, 0.01), steel, 3.67, 2.75, z);   // hinge
  });
  // lower front: lights, plate, visor
  SIDES.forEach(sd => {
    // headlights in guards
    add(box(0.18, 0.18, 0.18, 0.03), dark, 4.36, 1.56, sd*1.32);
    zcyl(0.07, 0.04, mats.lamp, 4.46, 1.57, sd*1.32, 10).rotation.set(0, 0, PI/2);
    rod([4.3, 1.46, sd*1.2], [4.56, 1.68, sd*1.2], 0.015, steel, 5);
    rod([4.3, 1.46, sd*1.44], [4.56, 1.68, sd*1.44], 0.015, steel, 5);
    rod([4.56, 1.68, sd*1.2], [4.56, 1.68, sd*1.44], 0.015, steel, 5);
    // tow hooks
    add(box(0.16, 0.12, 0.08, 0.02), steel, 4.38, 0.98, sd*0.75);
    zcyl(0.06, 0.1, dark, 4.44, 0.92, sd*0.75, 8);
    // side windows + shutters, doors
    add(box(0.5, 0.3, 0.03, 0.01), glass, 3.35, 2.4, sd*1.645);
    add(box(0.6, 0.06, 0.05, 0.01), CAM2, 3.35, 2.6, sd*1.66);
    add(box(0.9, 1.0, 0.04, 0.02), CAM2, 2.55, 1.98, sd*1.645).name = 'cab door';
    add(box(0.4, 0.26, 0.03, 0.01), glass, 2.55, 2.32, sd*1.67);
    add(box(0.14, 0.04, 0.05, 0.01), steel, 2.2, 1.95, sd*1.68);
    add(box(0.12, 0.08, 0.05, 0.01), steel, 2.95, 2.3, sd*1.67);
    add(box(0.12, 0.08, 0.05, 0.01), steel, 2.95, 1.66, sd*1.67);
    rod([2.1, 1.55, sd*1.68], [2.1, 2.35, sd*1.68], 0.018, steel, 5);   // grab handle
    // team band on cab sides
    add(box(1.6, 0.13, 0.02, 0.006), team, 2.85, 2.58, sd*1.652).name = 'team stripe cab';
    // mirror on arm
    rod([4.0, 2.2, sd*1.64], [4.15, 2.3, sd*1.85], 0.015, steel, 5);
    add(box(0.04, 0.2, 0.14, 0.01), dark, 4.15, 2.36, sd*1.87);
  });
  // cab lower front: splash board, armoured vent grilles, step
  add(box(0.08, 0.12, 3.0, 0.02), CAM2, 4.17, 1.72, 0).rotation.z = -0.33;
  [-0.9, 0, 0.9].forEach(z => { const v = add(box(0.04, 0.24, 0.5, 0.01), dark, 4.08, 1.98, z); v.rotation.z = 0.32;
    for(let i=0;i<3;i++){ const sl = add(box(0.03, 0.025, 0.46, 0.004), green, 4.1, 1.91+i*0.07, z); sl.rotation.z = 0.32; } });
  // tactical number plate on cab front
  add(box(0.03, 0.16, 0.42, 0.01), M(0xe8e4d8), 4.2, 1.6, 0.6).rotation.z = 0.32;
  add(box(0.03, 0.12, 0.42, 0.01), team, 4.2, 1.6, -0.6).rotation.z = 0.32;
  // spare track links on the glacis
  for(let i=0;i<4;i++){ const l = add(box(0.17, 0.05, 0.6, 0.01), mats.track, 3.82+i*0.1, 0.7+i*0.14, -0.55); l.rotation.z = -0.95; }
  for(let i=0;i<3;i++){ const l = add(box(0.17, 0.05, 0.6, 0.01), mats.track, 3.82+i*0.1, 0.7+i*0.14, 0.55); l.rotation.z = -0.95; }
  // roof: hatches, periscopes, commander cupola
  [[2.7, -0.8], [2.7, 0.75]].forEach(([x, z], i) => {
    zcyl(0.32, 0.08, CAM2, x, 2.8, z, 12).rotation.x = 0;
    add(cyl(0.3, 0.32, 0.06, 12), CAM2, x, 2.86, z);
    add(box(0.12, 0.05, 0.08, 0.01), steel, x-0.26, 2.89, z);
    add(box(0.16, 0.12, 0.1, 0.02), dark, x+0.4, 2.82, z-0.22);
    add(box(0.16, 0.12, 0.1, 0.02), dark, x+0.4, 2.82, z+0.22);
    add(box(0.03, 0.06, 0.08, 0.01), glass, x+0.48, 2.83, z-0.22);
    add(box(0.03, 0.06, 0.08, 0.01), glass, x+0.48, 2.83, z+0.22);
  });
  // commander's sight
  add(cyl(0.16, 0.2, 0.22, 10), dark, 3.35, 2.87, -0.8);
  add(box(0.2, 0.14, 0.24, 0.02), dark, 3.4, 3.03, -0.8);
  add(box(0.03, 0.08, 0.16, 0.01), glass, 3.51, 3.04, -0.8);
  // roof vents / filter box
  add(box(0.5, 0.18, 0.6, 0.03), CAM2, 2.25, 2.85, 0);
  for(let i=0;i<4;i++) add(box(0.42, 0.02, 0.04, 0.005), dark, 2.25, 2.95, -0.21+i*0.14);
  // antennas on bases (roof rear corners)
  SIDES.forEach(sd => {
    add(cyl(0.07, 0.09, 0.14, 8), dark, 2.1, 2.83, sd*1.45);
    add(cyl(0.008, 0.016, 2.0, 5), dark, 2.1, 3.9, sd*1.45).name = 'antenna';
  });
  // folded travel lock on cab roof
  rod([2.05, 2.8, -0.45], [2.05, 2.8, 0.45], 0.05, steel, 8);
  rod([2.05, 2.8, -0.42], [3.3, 2.82, -0.2], 0.04, steel, 6);
  rod([2.05, 2.8, 0.42], [3.3, 2.82, 0.2], 0.04, steel, 6);
  add(box(0.18, 0.12, 0.6, 0.02), steel, 3.35, 2.84, 0);

  // ---------- engine compartment (behind cab) ----------
  frustum([[-1.3,-1.26],[1.95,-1.26],[1.95,1.26],[-1.3,1.26]], [[-1.2,-1.18],[1.95,-1.18],[1.95,1.18],[-1.2,1.18]], 1.45, 1.98, CAM).name = 'engine deck';
  // grilles
  [[-0.65, 0], [0.55, 0]].forEach(([x]) => {
    add(box(0.95, 0.04, 1.9, 0.01), dark, x, 2.0, 0);
    for(let i=0;i<7;i++) add(box(0.06, 0.04, 1.86, 0.008), green, x-0.42+i*0.14, 2.03, 0);
  });
  add(box(0.55, 0.05, 1.4, 0.015), CAM2, 1.55, 2.0, 0);                  // access hatch
  add(box(0.08, 0.04, 0.2, 0.01), steel, 1.55, 2.04, 0.45);
  add(box(0.08, 0.04, 0.2, 0.01), steel, 1.55, 2.04, -0.45);
  // exhaust on left side
  add(box(0.9, 0.36, 0.14, 0.03), dark, 0.4, 1.68, -1.3).name = 'exhaust';
  for(let i=0;i<5;i++) add(box(0.04, 0.3, 0.02, 0.005), steel, 0.04+i*0.18, 1.68, -1.375);
  // fender stowage boxes
  const boxM = CAM2;
  SIDES.forEach(sd => {
    [[-0.55, 1.1], [0.95, 1.4]].forEach(([x, w], i) => {
      if(sd < 0 && i === 0) return;   // exhaust there
      add(box(w, 0.42, 0.4, 0.03), boxM, x, 1.67, sd*1.46).name = 'stowage box';
      add(box(w+0.04, 0.04, 0.44, 0.01), green, x, 1.89, sd*1.46);
      add(box(0.08, 0.1, 0.03, 0.01), steel, x-w/4, 1.74, sd*1.67);
      add(box(0.08, 0.1, 0.03, 0.01), steel, x+w/4, 1.74, sd*1.67);
    });
    // rear fender boxes
    add(box(1.5, 0.34, 0.36, 0.03), boxM, -2.35, 1.63, sd*1.48).name = 'rear box';
    add(box(1.54, 0.04, 0.4, 0.01), green, -2.35, 1.81, sd*1.48);
    add(box(0.08, 0.1, 0.03, 0.01), steel, -2.7, 1.66, sd*1.67);
    add(box(0.08, 0.1, 0.03, 0.01), steel, -2.0, 1.66, sd*1.67);
    // tow cable along engine deck side
    rod([-1.15, 1.99, sd*1.2], [1.85, 1.99, sd*1.2], 0.03, steel, 6).name = 'tow cable';
    add(new THREE.TorusGeometry(0.08, 0.025, 5, 10), steel, -1.2, 2.0, sd*1.2).rotation.x = PI/2;
    add(new THREE.TorusGeometry(0.08, 0.025, 5, 10), steel, 1.9, 2.0, sd*1.2).rotation.x = PI/2;
    // jerrycans on the rear sponson
    add(box(0.15, 0.36, 0.25, 0.02), green, -3.55, 1.64, sd*1.5);
    add(box(0.15, 0.36, 0.25, 0.02), green, -3.36, 1.64, sd*1.5);
    add(box(0.05, 0.04, 0.12, 0.01), dark, -3.55, 1.84, sd*1.5);
  });
  // tools: shovel + crowbar on right fender
  add(box(0.9, 0.03, 0.05, 0.005), M(0x6b5438), -0.5, 1.48, 1.3);
  add(box(0.25, 0.03, 0.18, 0.005), steel, -0.95, 1.48, 1.3);
  add(box(1.1, 0.03, 0.04, 0.005), steel, -0.5, 1.48, 1.12);

  // ---------- rear gun deck ----------
  add(box(2.6, 0.05, 2.3, 0.015), green, -2.7, 1.47, 0).name = 'gun deck plate';
  for(let i=0;i<5;i++) add(box(0.04, 0.02, 2.2, 0.005), dark, -3.8+i*0.5, 1.505, 0);

  // ======================================================================
  // 203 mm 2A44 GUN — open mount on the rear hull
  // ======================================================================
  const TX = -2.7, TY = 2.85, EL = 30 * PI/180;
  const ce = Math.cos(EL), se = Math.sin(EL);
  const W = (lx, ly) => [TX + lx*ce - ly*se, TY + lx*se + ly*ce];   // gun-local -> world (x,y)
  // heavy trunnion brackets bolted to the hull
  SIDES.forEach(sd => {
    extrude([[-3.75,1.48],[-1.65,1.48],[-2.25,3.05],[-3.1,3.05]], 0.16, CAM, sd*0.6, undefined, 0.03).name = 'trunnion bracket';
    extrude([[-3.75,1.48],[-2.95,1.48],[-3.2,2.2]], 0.12, CAM2, sd*0.74, undefined, 0.02).name = 'bracket rib';
    extrude([[-2.45,1.48],[-1.65,1.48],[-2.2,2.2]], 0.12, CAM2, sd*0.74, undefined, 0.02);
    zcyl(0.22, 0.1, steel, TX, TY, sd*0.72, 14).name = 'trunnion cap';
    for(let i=0;i<5;i++) add(box(0.08, 0.06, 0.08, 0.01), steel, -3.6+i*0.45, 1.53, sd*0.6);   // base bolts
    add(box(0.2, 0.14, 0.04, 0.01), team, -2.67, 2.85-0.55, sd*0.688).name = 'team mark bracket';
  });
  zcyl(0.12, 1.5, steel, TX, TY, 0, 10).name = 'trunnion axle';

  const G = group(TX, TY, 0); G.rotation.z = EL;
  // cradle
  add(box(3.4, 0.78, 0.84, 0.06), CAM, 0.9, 0, 0, G).name = 'cradle';
  add(box(0.3, 0.86, 0.92, 0.03), CAM2, 2.45, 0, 0, G);
  add(box(0.3, 0.86, 0.92, 0.03), CAM2, -0.55, 0, 0, G);
  // recoil + recuperator cylinders
  SIDES.forEach(sd => {
    xcyl(0.13, 0.13, 3.9, steel, 1.05, 0.5, sd*0.22, 12, G).name = 'recoil cylinder';
    xcyl(0.15, 0.15, 0.1, dark, 3.0, 0.5, sd*0.22, 12, G);
    add(box(0.18, 0.14, 0.12, 0.02), dark, -0.6, 0.47, sd*0.22, G);
    // team bands on cradle sides
    add(box(2.6, 0.18, 0.02, 0.006), team, 0.9, 0.06, sd*0.431, G).name = 'team stripe cradle';
  });
  xcyl(0.16, 0.16, 3.3, steel, 1.1, -0.5, 0, 12, G).name = 'recuperator';
  xcyl(0.18, 0.18, 0.1, dark, 2.75, -0.5, 0, 12, G);
  // barrel
  xcyl(0.28, 0.3, 1.3, steel, 3.2, 0, 0, 16, G).name = 'barrel sleeve';
  xcyl(0.31, 0.31, 0.14, dark, 2.6, 0, 0, 16, G);
  xcyl(0.19, 0.24, 6.9, green, 7.3, 0, 0, 16, G).name = 'barrel';
  xcyl(0.215, 0.215, 0.45, green, 10.6, 0, 0, 16, G).name = 'muzzle band';
  xcyl(0.11, 0.11, 0.02, mats.pad, 10.83, 0, 0, 12, G).name = 'bore';
  xcyl(0.25, 0.25, 0.12, dark, 3.9, 0, 0, 16, G);
  // breech
  add(box(0.8, 0.74, 0.74, 0.05), steel, -1.15, 0, 0, G).name = 'breech';
  xcyl(0.42, 0.42, 0.18, dark, -0.72, 0, 0, 12, G).name = 'breech ring';
  add(box(0.06, 0.06, 0.45, 0.01), dark, -1.58, 0.15, 0.2, G);
  add(box(0.3, 0.05, 0.05, 0.01), dark, -1.45, 0.15, 0.45, G);
  // loading tray on swing arm (right of breech) with a shell on it
  add(box(1.3, 0.07, 0.36, 0.015), steel, -1.05, -0.12, 0.62, G).name = 'loading tray';
  add(box(1.3, 0.12, 0.04, 0.01), steel, -1.05, -0.06, 0.8, G);
  xcyl(0.1, 0.1, 0.9, shellM, -1.05, 0.03, 0.6, 10, G).name = 'shell on tray';
  xcyl(0.02, 0.1, 0.25, shellM, -0.48, 0.03, 0.6, 10, G);
  add(box(0.12, 0.1, 0.28, 0.02), dark, -0.55, -0.12, 0.43, G);
  // chain rammer housing (left of breech)
  add(box(1.5, 0.2, 0.22, 0.03), dark, -1.0, 0.0, -0.53, G).name = 'rammer';
  add(box(0.24, 0.3, 0.26, 0.03), steel, -1.65, 0.0, -0.53, G);
  // gunner's sight on left of cradle
  add(box(0.4, 0.3, 0.22, 0.03), dark, -0.1, 0.25, -0.53, G).name = 'sight box';
  add(box(0.2, 0.16, 0.16, 0.02), dark, -0.05, 0.47, -0.6, G);
  add(box(0.03, 0.1, 0.1, 0.01), glass, 0.06, 0.48, -0.6, G);
  // cradle straps
  [0.4, 1.4].forEach(x => add(box(0.1, 0.84, 0.9, 0.02), dark, x, 0, 0, G));

  // elevation rams: hull deck -> cradle underside
  SIDES.forEach(sd => {
    const b = W(1.4, -0.42), a = [-1.55, 1.62];
    const z = sd*0.34;
    add(box(0.26, 0.16, 0.22, 0.03), steel, a[0], 1.56, z);                          // deck lug
    const mx = a[0] + (b[0]-a[0])*0.55, my = a[1] + (b[1]-a[1])*0.55;
    rod([a[0], a[1], z], [mx, my, z], 0.1, steel, 10).name = 'elevation ram';
    rod([mx, my, z], [b[0], b[1], z], 0.055, M(0xb8b8b0, {roughness:0.4}), 8).name = 'ram rod';
    const lug = add(box(0.2, 0.14, 0.14, 0.02), steel, 1.4, -0.44, z, G);
  });

  // ======================================================================
  // GUN CREW PLATFORM (rear) with railings and ladder
  // ======================================================================
  add(box(0.6, 0.06, 2.4, 0.015), green, -4.33, 1.47, 0).name = 'rear platform';
  SIDES.forEach(sd => {
    rod([-4.05, 1.1, sd*1.0], [-4.55, 1.45, sd*1.0], 0.035, steel, 6);           // platform strut
    // railings
    [[-4.6, 1.17], [-3.4, 1.17], [-4.6, 0.25]].forEach(([x, z]) => {
      rod([x, 1.5, sd*z], [x, 2.35, sd*z], 0.022, steel, 5).name = 'rail post';
    });
    rod([-4.6, 2.35, sd*1.17], [-3.4, 2.35, sd*1.17], 0.022, steel, 5);
    rod([-4.6, 1.92, sd*1.17], [-3.4, 1.92, sd*1.17], 0.018, steel, 5);
    rod([-4.6, 2.35, sd*1.17], [-4.6, 2.35, sd*0.25], 0.022, steel, 5);
    rod([-4.6, 1.92, sd*1.17], [-4.6, 1.92, sd*0.25], 0.018, steel, 5);
    // loader's fold-down seat
    add(box(0.3, 0.05, 0.3, 0.01), dark, -3.9, 1.95, sd*0.9);
    rod([-3.9, 1.5, sd*0.9], [-3.9, 1.93, sd*0.9], 0.025, steel, 5);
  });
  // ladder on the right rear
  rod([-4.63, 1.47, 1.55], [-4.63, 0.42, 1.55], 0.02, steel, 5).name = 'ladder';
  rod([-4.63, 1.47, 1.25], [-4.63, 0.42, 1.25], 0.02, steel, 5);
  for(let i=0;i<4;i++) rod([-4.63, 0.55+i*0.25, 1.25], [-4.63, 0.55+i*0.25, 1.55], 0.015, steel, 4);
  add(box(0.6, 0.06, 0.42, 0.015), green, -4.33, 1.47, 1.4);
  // rear lights
  SIDES.forEach(sd => {
    add(box(0.06, 0.12, 0.18, 0.02), dark, -4.1, 1.3, sd*1.5);
    add(box(0.02, 0.06, 0.12, 0.005), mats.red, -4.14, 1.3, sd*1.5);
  });

  // ======================================================================
  // HYDRAULIC REAR SPADE (lowered and dug in)
  // ======================================================================
  zcyl(0.1, 2.3, steel, -4.12, 0.72, 0, 10).name = 'spade hinge';
  SIDES.forEach(sd => {
    add(box(0.25, 0.3, 0.2, 0.03), steel, -4.08, 0.72, sd*0.95);                   // hinge lug on hull
    rod([-4.12, 0.72, sd*0.95], [-4.98, 0.32, sd*0.95], 0.09, CAM2, 8).name = 'spade arm';
    const top = [-4.06, 1.25, sd*0.6], low = [-4.62, 0.52, sd*0.6];
    add(box(0.12, 0.18, 0.16, 0.02), steel, -4.1, 1.25, sd*0.6);
    const mx = top[0]+(low[0]-top[0])*0.5, my = top[1]+(low[1]-top[1])*0.5;
    rod(top, [mx, my, sd*0.6], 0.075, steel, 8).name = 'spade ram';
    rod([mx, my, sd*0.6], low, 0.04, M(0xb8b8b0, {roughness:0.4}), 6);
    rod(low, [-4.62, 0.52, sd*0.95], 0.04, steel, 6);
  });
  // blade (inclined, digging into the ground)
  extrude([[-5.3,0.0],[-4.86,0.0],[-4.8,0.62],[-4.98,0.7]], 3.1, CAM, 0, undefined, 0.03).name = 'spade blade';
  [-1.0, 0, 1.0].forEach(z => extrude([[-5.0,0.05],[-4.78,0.05],[-4.72,0.6],[-4.86,0.62]], 0.08, green, z, undefined, 0.01));
  rod([-4.98, 0.32, -1.0], [-4.98, 0.32, 1.0], 0.06, steel, 8);
  // dirt thrown up around the dug-in blade
  frustum([[-6.0,-1.8],[-5.05,-1.8],[-5.05,1.8],[-6.0,1.8]], [[-5.6,-1.4],[-5.2,-1.4],[-5.2,1.4],[-5.6,1.4]], 0, 0.32, dirt).name = 'dirt berm';
  frustum([[-5.3,-1.75],[-4.6,-1.75],[-4.6,1.75],[-5.3,1.75]], [[-5.1,-1.6],[-4.85,-1.6],[-4.85,1.6],[-5.1,1.6]], 0, 0.12, dirt2);
  [[-5.8, -1.1, 0.25], [-5.75, 0.6, 0.22], [-5.9, 1.5, 0.15]].forEach(([x, z, r]) => add(new THREE.DodecahedronGeometry(r, 0), dirt2, x, r*0.6, z));

  // ======================================================================
  // AMMUNITION RACK + HOIST (rear deck)
  // ======================================================================
  // ready-round rack on the left rear deck
  add(box(0.9, 0.55, 0.42, 0.03), dark, -3.0, 1.78, -1.05).name = 'ammo rack';
  [-3.3, -3.0, -2.7].forEach(x => {
    add(cyl(0.1, 0.1, 0.06, 10), brass, x, 2.07, -1.05).name = 'shell base';
  });
  add(box(0.08, 0.6, 0.48, 0.01), green, -3.48, 1.78, -1.05);
  add(box(0.08, 0.6, 0.48, 0.01), green, -2.52, 1.78, -1.05);
  // shell hoist (right rear) — post, jib, cradle with a projectile
  add(box(0.3, 0.3, 0.3, 0.03), steel, -3.15, 1.62, 1.05);
  add(cyl(0.06, 0.07, 1.25, 8), steel, -3.15, 2.35, 1.05).name = 'hoist post';
  rod([-3.15, 2.92, 1.05], [-3.8, 2.85, 1.05], 0.04, steel, 6).name = 'hoist jib';
  rod([-3.8, 2.85, 1.05], [-3.8, 2.4, 1.05], 0.01, dark, 4);
  add(box(0.24, 0.1, 0.24, 0.02), dark, -3.8, 2.37, 1.05);
  add(cyl(0.1, 0.1, 0.6, 10), shellM, -3.8, 2.02, 1.05).name = 'projectile';
  add(cyl(0.02, 0.1, 0.18, 10), shellM, -3.8, 2.41, 1.05).rotation.z = PI;
  add(box(0.32, 0.05, 0.32, 0.01), dark, -3.8, 1.71, 1.05);
  rod([-3.8, 1.71, 1.05], [-3.8, 1.5, 1.05], 0.02, steel, 5);
  // control panel on the left bracket
  add(box(0.3, 0.4, 0.12, 0.02), dark, -3.2, 1.75, -0.48);
  add(box(0.2, 0.1, 0.02, 0.005), mats.lamp, -3.2, 1.85, -0.415);
}});
