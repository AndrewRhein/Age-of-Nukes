// T-72B3M main battle tank — built from scratch for the RTS roster.
// Axes: +X front, +Y up, +Z vehicle's right. Units ≈ metres.
registerVehicle({ id:'t72b3m', nation:'Russia', name:'T-72B3M', role:'Main battle tank', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const {steel, dark, rubber, track, pad, glass, lamp, red, brass, canvas} = mats;

  // ---------- materials ----------
  const body  = camo(['#56603a', '#a5916a', '#2f2a22'], {scale:1.15, seed:41});
  const era   = camo(['#525c37', '#9f8c63', '#2c2820'], {scale:1.6, seed:58});
  const wheelM = paint(0x3d4529);
  const seam  = M(0x2b2f22);
  const metal = M(0x4a4b45, {roughness:0.6});
  const rope  = M(0x4c4a42);
  const wood  = paint(0x6a5338);
  const drumM = paint(0x46502e);
  const white = M(0xe8e6df);
  const slatM = M(0x3f4630, {roughness:0.8});

  const HP = Math.PI/2;
  const yAxis = m => (m.rotation.z = HP, m);   // cylinder along X
  const zAxis = m => (m.rotation.x = HP, m);   // cylinder along Z
  // box spanning two points in the XZ plane (for rails / arms)
  function beam(x1,y1,z1,x2,y2,z2,t,mat,parent){
    const dx=x2-x1, dy=y2-y1, dz=z2-z1, L=Math.hypot(dx,dy,dz);
    const m = add(new THREE.BoxGeometry(L,t,t), mat, (x1+x2)/2,(y1+y2)/2,(z1+z2)/2, parent);
    m.rotation.order = 'YZX';
    m.rotation.y = -Math.atan2(dz,dx);
    m.rotation.z = Math.atan2(dy, Math.hypot(dx,dz));
    return m;
  }

  // ---------- hull ----------
  const DECK = 1.42, GX = 2.05, NOSE = 3.45, NY = 0.88;
  const gl = (GX - NOSE) === 0 ? 0 : (DECK - NY)/(NOSE - GX);        // glacis drop per metre
  const glY = x => DECK - (x - GX)*gl;
  const gAng = Math.atan(gl);
  // central hull: rear plate, deck, long upper glacis, lower glacis, belly
  extrude([[-3.45,0.52],[-3.45,DECK],[GX,DECK],[NOSE,NY],[NOSE,0.8],[2.95,0.47],[-3.2,0.47]], 2.16, body, 0, undefined, 0.04);
  // sponsons above the tracks
  const SPX = GX + (DECK-1.1)/gl;
  [-1,1].forEach(sd => extrude([[-3.45,1.1],[-3.45,DECK],[GX,DECK],[SPX,1.1]], 0.38, body, sd*1.265, undefined, 0.03));
  // fender shelves (full length, kinked down at the front)
  [-1,1].forEach(sd => {
    extrude([[-3.55,1.1],[-3.55,1.145],[2.95,1.145],[3.5,0.98],[3.5,0.93],[2.95,1.1]], 0.34, body, sd*1.615, undefined, 0.015);
    add(box(6.5,0.04,0.03,0.01), seam, -0.3, 1.125, sd*1.79);          // fender lip
  });
  // glacis splash board
  { const b = add(box(0.1,0.18,2.3,0.02), body, 2.42, glY(2.42)+0.12, 0); b.rotation.z = -0.2; }
  // glacis ERA: four rows of Relikt blocks
  for(let r=0;r<4;r++){
    const x = 2.62 + r*0.2;
    for(let c=0;c<7;c++){
      const z = -1.38 + c*0.46;
      if(r===0 && Math.abs(z) < 0.3) continue;
      const e = add(box(0.2,0.08,0.42,0.02), era, x, glY(x)+0.05, z);
      e.rotation.z = -gAng;
    }
  }
  // ERA row seam rails
  [2.52, 3.32].forEach(x => { const s = add(box(0.04,0.04,2.95,0.01), seam, x, glY(x)+0.025, 0); s.rotation.z = -gAng; });
  // self-entrenching blade on the lower glacis
  { const b = add(box(0.08,0.36,2.1,0.02), body, NOSE+0.05, 0.66, 0); b.rotation.z = 0.5;
    [-0.8,0.8].forEach(z => add(box(0.12,0.1,0.12), steel, NOSE+0.02, 0.6, z)); }
  // tow hooks
  [-0.6, 0.6].forEach(z => { add(box(0.18,0.12,0.12), steel, NOSE+0.06, 0.82, z); add(new THREE.TorusGeometry(0.06,0.02,4,8), steel, NOSE+0.15, 0.82, z); });
  // driver's hatch + periscope
  add(cyl(0.28,0.3,0.08,10), body, 1.72, DECK+0.04, 0);
  add(cyl(0.2,0.2,0.04,10), seam, 1.72, DECK+0.09, 0);
  add(box(0.12,0.05,0.05), steel, 1.65, DECK+0.13, 0.1);
  add(box(0.1,0.1,0.3), body, 2.05, DECK+0.03, 0);
  add(box(0.03,0.07,0.24), glass, 2.11, DECK+0.04, 0);
  // headlight clusters with guards (both front fenders)
  [-1,1].forEach(sd => {
    const z = sd*1.42;
    add(box(0.14,0.16,0.24), steel, 2.95, 1.26, z);
    add(box(0.1,0.13,0.13), dark, 3.0, 1.38, z);
    add(cyl(0.055,0.055,0.04,8), lamp, 3.06, 1.38, z).rotation.z = HP;
    if(sd<0){ add(box(0.1,0.14,0.15), dark, 2.98, 1.38, z+0.16); add(cyl(0.06,0.06,0.04,8), red, 3.04, 1.38, z+0.16).rotation.z = HP; }
    // U-shaped guard
    [-0.17, 0.17 + (sd<0?0.16:0)].forEach(dz => add(box(0.03,0.26,0.03,0), steel, 3.12, 1.33, z+dz));
    add(box(0.03,0.03,0.37 + (sd<0?0.16:0),0), steel, 3.12, 1.46, z + (sd<0?0.08:0));
    beam(2.9,1.2,z-0.17, 3.12,1.22,z-0.17, 0.03, steel);
  });

  // ---------- engine deck ----------
  // radiator grilles: frames + louvres
  [[-1.9,0],[-2.95,0]].forEach(([x,z],k) => {
    add(box(0.9,0.04,1.9,0.01), seam, x, DECK+0.02, z);
    for(let i=0;i<5;i++) add(box(0.08,0.04,1.8,0.01), metal, x-0.34+i*0.17, DECK+0.05, z);
  });
  // access panels, hinges and lifting eyes
  [-1, 1].forEach(sd => {
    add(box(1.1,0.035,0.42,0.01), body, -1.0, DECK+0.02, sd*0.78);
    add(box(0.9,0.035,0.25,0.01), body, -2.4, DECK+0.02, sd*1.2);
    [-0.7,-1.3].forEach(x => add(cyl(0.03,0.03,0.12,5), steel, x, DECK+0.05, sd*0.56).rotation.x = HP);
    [-1.3, -3.3].forEach(x => { const e = add(new THREE.TorusGeometry(0.06,0.02,4,8), steel, x, DECK+0.05, sd*1.36); e.rotation.y = HP; });
  });
  // fuel filler caps and air intake
  [[-1.0,-0.78],[-1.0,0.78],[-2.4,1.2]].forEach(([x,z]) => add(cyl(0.07,0.07,0.05,8), brass, x, DECK+0.06, z));
  add(box(0.5,0.16,0.6), body, -0.9, DECK+0.08, -0.05);
  add(box(0.4,0.03,0.5,0.01), track, -0.9, DECK+0.17, -0.05);
  // left-side exhaust grille on the sponson
  add(box(0.6,0.24,0.06), dark, -1.5, 1.27, -1.47);
  for(let i=0;i<4;i++) add(box(0.55,0.025,0.06,0), metal, -1.5, 1.18+i*0.06, -1.49);

  // ---------- rear ----------
  add(box(0.04,0.7,2.0,0.01), seam, -3.47, 0.95, 0);
  [-1.2, 1.2].forEach(z => { add(box(0.06,0.12,0.18), red, -3.48, 1.32, z); add(box(0.06,0.1,0.14), lamp, -3.48, 1.32, z - Math.sign(z)*0.2); });
  [-0.35,0.35].forEach(z => { add(box(0.16,0.12,0.12), steel, -3.52, 0.62, z); add(new THREE.TorusGeometry(0.06,0.02,4,8), steel, -3.6, 0.62, z); });
  // two auxiliary fuel drums on brackets
  [-0.55, 0.55].forEach(z => {
    const d = zAxis(add(cyl(0.3,0.3,0.86,12), drumM, -3.8, 1.02, z));
    add(box(0.38,0.06,0.08), steel, -3.62, 0.72, z+0.32);   // cradle feet
    add(box(0.38,0.06,0.08), steel, -3.62, 0.72, z-0.32);
    add(cyl(0.05,0.05,0.04,6), brass, -3.8, 1.02, z + Math.sign(z)*0.45).rotation.x = HP;
    add(box(0.04,0.04,0.25), steel, -3.62, 1.02, z);         // feed pipe stub
  });
  add(box(0.08,0.5,1.9), steel, -3.5, 1.0, 0);             // drum carrier frame
  // unditching log above the drums
  const log = zAxis(add(cyl(0.14,0.14,3.0,8), wood, -3.78, 1.46, 0));
  [-1.35,1.35].forEach(z => zAxis(add(cyl(0.145,0.145,0.03,8), wood, -3.78, 1.46, z+Math.sign(z)*0.15)));
  [-1.0, 1.0].forEach(z => { add(box(0.4,0.05,0.06), steel, -3.6, 1.43, z); beam(-3.45,1.42,z, -3.68,1.58,z, 0.03, steel); });
  // mud flaps
  [-1,1].forEach(sd => add(box(0.05,0.42,0.56), rubber, -3.52, 0.9, sd*1.4));

  // ---------- running gear ----------
  const TZ = 1.4, TW = 0.58;
  const ID = [3.02, 0.62], SP = [-3.05, 0.68], RO = 0.36, RS = 0.4, TT = 0.08;
  const wx = [2.25, 1.38, 0.52, -0.36, -1.22, -2.1], WR = 0.375, WY = WR + TT;
  function trackBand(z){
    const outline = (off, h) => {
      const p = h || new THREE.Shape();
      const ro = RO-off, rs = RS-off;
      p.moveTo(-2.6, off);
      p.lineTo(2.6, off);
      p.absarc(ID[0], ID[1], ro, -Math.PI*0.32, HP, false);
      p.lineTo(SP[0], SP[1]+rs);
      p.absarc(SP[0], SP[1], rs, HP, Math.PI*1.3, false);
      p.lineTo(-2.6, off);
      return p;
    };
    const s = outline(0);
    const hole = new THREE.Path(); outline(TT, hole);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {depth:TW, bevelEnabled:false, curveSegments:8});
    g.translate(0,0,-TW/2);
    add(g, track, 0, 0, z);
  }
  [-1,1].forEach(sd => {
    const z = sd*TZ;
    trackBand(z);
    // track shoes on the ground run and the upper run
    for(let i=0;i<17;i++) add(box(0.14,0.045,TW+0.04,0.01), pad, -2.6 + i*0.325, 0.02, z);
    // road wheels (twin discs), hubs, swing arms
    wx.forEach(x => {
      zAxis(add(cyl(WR,WR,0.46,14), rubber, x, WY, z));
      zAxis(add(cyl(WR*0.8,WR*0.8,0.48,14), wheelM, x, WY, z));
      zAxis(add(cyl(0.11,0.13,0.08,8), metal, x, WY, z+sd*0.24));
      add(box(0.36,0.1,0.14), steel, x+0.12, WY+0.05, sd*1.12).rotation.z = 0.3;
    });
    // drive sprocket (rear) — toothed disc
    {
      const st = new THREE.Shape(); const N = 13;
      for(let i=0;i<N*2;i++){ const a = i/(N*2)*Math.PI*2, r = i%2 ? RS-0.05 : RS-0.1; i ? st.lineTo(Math.cos(a)*r, Math.sin(a)*r) : st.moveTo(Math.cos(a)*r, Math.sin(a)*r); }
      [-0.13, 0.13].forEach(dz => {
        const g = new THREE.ExtrudeGeometry(st, {depth:0.08, bevelEnabled:false}); g.translate(0,0,-0.04);
        add(g, metal, SP[0], SP[1], z+dz);
      });
      zAxis(add(cyl(0.2,0.2,0.34,10), wheelM, SP[0], SP[1], z));
      zAxis(add(cyl(0.1,0.12,0.1,8), steel, SP[0], SP[1], z+sd*0.2));
      add(box(0.3,0.3,0.12), body, -3.3, 0.72, sd*1.1);            // final drive housing
    }
    // idler (front)
    zAxis(add(cyl(RO-TT,RO-TT,0.44,12), wheelM, ID[0], ID[1], z));
    zAxis(add(cyl(0.1,0.1,0.52,8), steel, ID[0], ID[1], z));
    add(box(0.42,0.14,0.14), steel, 2.85, 0.68, sd*1.12).rotation.z = -0.3;   // idler crank arm
    // return rollers on stub axles
    [1.6, -0.0, -1.6].forEach(x => {
      const ty = ID[1]+RO + (SP[1]+RS - ID[1]-RO)*((ID[0]-x)/(ID[0]-SP[0]));
      zAxis(add(cyl(0.12,0.12,0.24,10), wheelM, x, ty-TT-0.12, z-sd*0.06));
      zAxis(add(cyl(0.04,0.04,0.3,6), steel, x, ty-TT-0.12, sd*1.18));
    });
  });

  // ---------- side skirts with ERA at the front ----------
  [-1,1].forEach(sd => {
    const z = sd*1.765;
    // front ERA modules (4) on armoured skirt plates
    for(let i=0;i<4;i++){
      const x = 2.62 - i*0.6;
      add(box(0.56,0.42,0.05,0.01), body, x, 0.93, z);
      add(box(0.52,0.36,0.1,0.02), era, x, 0.93, z+sd*0.06);
      add(box(0.44,0.06,0.02,0), seam, x, 0.88, z+sd*0.115);
      add(box(0.5,0.1,0.025,0), team, x, 1.02, z+sd*0.12);
      add(box(0.05,0.05,0.03,0), steel, x-0.2, 1.11, z+sd*0.03);
    }
    // hinged rubber/steel skirt panels behind
    for(let i=0;i<7;i++){
      const x = 0.0 - i*0.62 + 0.02;
      const w = i===6 ? 0.42 : 0.58;
      const xx = i===6 ? x+0.08 : x;
      add(box(w,0.36,0.04,0.01), body, xx, 0.94, z);
      add(box(w-0.14,0.025,0.015,0), seam, xx, 0.82, z+sd*0.025);
      add(box(w-0.04,0.1,0.02,0), team, xx, 1.0, z+sd*0.028);
      if(i%2===0) add(box(0.05,0.05,0.025,0), steel, xx, 1.1, z+sd*0.025);
    }
    // front angled mudguard
    const f = add(box(0.45,0.28,0.04,0.01), body, 3.27, 0.98, z); f.rotation.z = -0.3;
  });

  // ---------- fender stowage ----------
  // right fender: external fuel cells with connecting pipe
  [1.8, 1.05, 0.3].forEach(x => {
    add(box(0.68,0.27,0.3,0.06), body, x, 1.28, 1.62);
    add(box(0.6,0.025,0.31,0), seam, x, 1.26, 1.62);
    add(cyl(0.05,0.05,0.05,8), brass, x+0.2, 1.43, 1.62);
  });
  yAxis(add(cyl(0.03,0.03,2.2,6), steel, 1.05, 1.2, 1.79));
  // right rear: stowage box + toolbox
  add(box(0.8,0.26,0.3,0.03), body, -0.55, 1.28, 1.62);
  add(box(0.74,0.03,0.31,0), seam, -0.55, 1.36, 1.62);
  add(box(0.06,0.06,0.03,0), steel, -0.55, 1.28, 1.785);
  // left fender: stowage boxes, spare track links and tools
  [[1.7,0.7],[0.75,0.9],[-0.35,0.8]].forEach(([x,w]) => {
    add(box(w,0.25,0.3,0.03), body, x, 1.27, -1.62);
    add(box(w-0.06,0.03,0.31,0), seam, x, 1.35, -1.62);
    add(box(0.06,0.06,0.03,0), steel, x, 1.27, -1.785);
  });
  // shovel
  add(box(0.7,0.035,0.05,0), wood, 2.55, 1.17, -1.55);
  add(box(0.22,0.025,0.18,0.01), metal, 2.83, 1.165, -1.55);
  // crowbar + saw on right front fender
  yAxis(add(cyl(0.02,0.02,0.9,5), metal, 2.55, 1.17, 1.6));
  add(box(0.6,0.02,0.12,0), metal, 2.55, 1.16, 1.42);
  // spare track links (left front fender)
  for(let i=0;i<3;i++) add(box(0.15,0.05,0.28,0.01), track, 2.25 - i*0.18, 1.17, -1.42);
  // tow cables along both hull sides, eyes hooked to the front hooks
  [-1,1].forEach(sd => {
    for(let i=0;i<7;i++) yAxis(add(cyl(0.035,0.035,0.5,5), rope, -2.9 + i*0.5, DECK+0.035, sd*1.38));
    [-2.95, -1.0, 0.5].forEach(x => add(box(0.06,0.05,0.1,0), steel, x, DECK+0.04, sd*1.38));
    { const e = add(new THREE.TorusGeometry(0.07,0.025,4,8), rope, 0.65, DECK+0.035, sd*1.38); e.rotation.x = HP; }
  });

  // ---------- hull rear slat armour (engine compartment sides + rear screen) ----------
  [-1,1].forEach(sd => {
    const z = sd*1.83;
    const xs = [-3.5, -2.8, -2.1, -1.4];
    xs.forEach(x => { add(box(0.05,0.66,0.05,0), slatM, x, 1.47, z); add(box(0.05,0.05,0.07,0), steel, x, 1.17, sd*1.78); });
    add(box(2.15,0.05,0.05,0), slatM, -2.45, 1.78, z);
    add(box(2.15,0.05,0.05,0), slatM, -2.45, 1.2, z);
    for(let i=0;i<10;i++) add(box(0.03,0.56,0.03,0), slatM, -3.37 + i*0.21, 1.49, z);
    // stays back to the hull deck
    beam(-1.4,1.78,z, -1.4,DECK,sd*1.45, 0.035, slatM);
    beam(-3.5,1.78,z, -3.4,DECK,sd*1.45, 0.035, slatM);
  });
  // ===================== TURRET =====================
  const T = group(-0.05, DECK, 0);
  const AF = 1.16, AR = 1.28, W = 1.1, N = 18;
  const LAY = [[-0.02,0.94],[0.14,1.0],[0.36,1.0],[0.57,0.88],[0.75,0.7]];
  const ax = th => Math.cos(th) >= 0 ? AF : AR;
  const P = (th, s) => [ax(th)*Math.cos(th)*s, W*Math.sin(th)*s];
  const ring = s => Array.from({length:N}, (_,i) => P(i/N*Math.PI*2, s));
  for(let k=0;k<LAY.length-1;k++) frustum(ring(LAY[k][1]), ring(LAY[k+1][1]), LAY[k][0], LAY[k+1][0], body, T);
  const ROOF = LAY[LAY.length-1][0];
  add(cyl(1.08,1.12,0.08,18), seam, 0, 0.0, 0, T);       // turret ring collar
  // scale at height h and its slope
  const sAt = h => { for(let k=0;k<LAY.length-1;k++){ const [h0,s0]=LAY[k],[h1,s1]=LAY[k+1]; if(h<=h1){ const t=(h-h0)/(h1-h0); return [s0+(s1-s0)*t, (s1-s0)/(h1-h0)]; } } return [LAY[4][1],0]; };
  // place a child group on the turret surface at angle th, height h (local +X = outward normal, tilted to surface)
  function onSurf(th, h, out=0){
    const [s, ds] = sAt(h), [x,z] = P(th, s);
    const nx = Math.cos(th)/ax(th), nz = Math.sin(th)/W, nl = Math.hypot(nx,nz);
    const r = Math.hypot(...P(th,1));
    const g = group(x + nx/nl*out, h, z + nz/nl*out, T);
    g.rotation.order = 'YZX';
    g.rotation.y = -Math.atan2(nz, nx);
    g.rotation.z = Math.atan(-ds*r);
    return g;
  }

  // --- Relikt ERA on the front arc: two tiers of angled bricks each cheek ---
  [-1,1].forEach(sd => {
    for(let c=0;c<4;c++){
      const th = sd*(0.36 + c*0.27);
      const g = onSurf(th, 0.3, 0.1);
      add(box(0.2, 0.5, 0.4, 0.03), era, 0, 0, 0, g);           // two-tier Relikt module
      add(box(0.02, 0.03, 0.36, 0), seam, 0.105, 0, 0, g);      // tier joint
      const u = onSurf(th, 0.6, 0.05);
      add(box(0.14, 0.18, 0.36, 0.02), era, 0, 0, 0, u);        // upper wedge cap
    }
  });
  // roof ERA: flat bricks over the front roof
  [[0.55,-0.62],[0.55,-0.3],[0.25,-0.75],[0.25,-0.43],[-0.05,-0.85],[0.72,0.0],[0.45,0.0],[0.78,0.3],[0.15,0.95]].forEach(([x,z]) => {
    const e = add(box(0.28,0.07,0.28,0.02), era, x, ROOF+0.035, z, T);
  });
  // --- 125 mm 2A46M-5 gun with thermal sleeve ---
  const GY = 0.4;
  add(cyl(0.3,0.36,0.26,10), canvas, 1.2, GY, 0, T).rotation.z = -HP;    // dust cover boot
  add(box(0.3,0.48,0.62,0.04), body, 1.05, GY, 0, T);                      // gun mount cheeks
  const gun = [[1.32,2.7,0.135,0.13,body],[2.7,3.4,0.17,0.17,body],[3.4,4.6,0.125,0.12,body],[4.6,5.9,0.115,0.108,body],[5.9,6.1,0.1,0.1,steel]];
  gun.forEach(([x0,x1,r0,r1,m]) => { const c = add(cyl(r1,r0,x1-x0,12), m, (x0+x1)/2, GY, 0, T); c.rotation.z = -HP; });
  [1.9, 2.7, 3.4, 4.0, 4.6, 5.25, 5.9].forEach(x => { const c = add(cyl(0.14,0.14,0.05,12), steel, x, GY, 0, T); c.rotation.z = -HP; });
  add(box(0.1,0.06,0.06,0), steel, 6.0, GY+0.12, 0, T);                    // muzzle reference sensor
  add(cyl(0.06,0.06,0.02,8), dark, 6.1, GY, 0, T).rotation.z = HP;          // bore
  add(box(0.24,0.08,0.1,0), steel, 1.38, GY-0.05, 0.36, T);                 // coax PKT port
  yAxis(add(cyl(0.025,0.025,0.25,6), steel, 1.58, GY-0.05, 0.36, T));

  // --- Sosna-U gunner's sight box (roof, right front) ---
  add(box(0.6,0.42,0.5,0.04), body, 0.5, ROOF+0.21, 0.52, T);
  add(box(0.05,0.3,0.38,0.02), body, 0.82, ROOF+0.24, 0.52, T);
  add(box(0.03,0.2,0.16,0), glass, 0.84, ROOF+0.26, 0.44, T);
  add(box(0.03,0.14,0.12,0), glass, 0.84, ROOF+0.26, 0.64, T);
  add(box(0.5,0.03,0.42,0), seam, 0.5, ROOF+0.43, 0.52, T);
  [0.3,0.7].forEach(x => add(box(0.08,0.06,0.06,0), steel, x, ROOF+0.47, 0.52, T));
  // original 1A40 periscope (left front) and gunner's hatch
  add(box(0.32,0.22,0.26,0.03), body, 0.45, ROOF+0.11, -0.25, T);
  add(box(0.03,0.13,0.18,0), glass, 0.62, ROOF+0.13, -0.25, T);
  add(cyl(0.3,0.32,0.08,10), body, -0.25, ROOF+0.04, -0.5, T);
  add(cyl(0.22,0.22,0.04,10), seam, -0.25, ROOF+0.1, -0.5, T);
  add(box(0.2,0.05,0.05,0), steel, -0.25, ROOF+0.14, -0.62, T);
  [0, 1].forEach(i => { const v = add(box(0.08,0.07,0.14,0), glass, -0.25+0.26*Math.cos(2.4+i*1.4), ROOF+0.06, -0.5+0.26*Math.sin(2.4+i*1.4), T); v.rotation.y = -(2.4+i*1.4); });

  // --- commander's cupola with remote Kord 12.7 mm ---
  const C = group(-0.3, ROOF, 0.5, T);
  add(cyl(0.38,0.42,0.14,12), body, 0, 0.07, 0, C);
  add(cyl(0.3,0.3,0.06,12), body, 0, 0.17, 0, C);
  for(let i=0;i<6;i++){ const a = i/6*Math.PI*2 + 0.3; const v = add(box(0.07,0.07,0.14,0), glass, Math.cos(a)*0.39, 0.09, Math.sin(a)*0.39, C); v.rotation.y = -a; }
  add(box(0.24,0.2,0.22,0.03), body, 0.25, 0.27, 0, C);                // PK-PAN head
  add(box(0.03,0.12,0.15,0), glass, 0.38, 0.28, 0, C);
  // RWS pedestal and cradle
  add(cyl(0.07,0.09,0.22,8), steel, -0.12, 0.31, 0, C);
  const R = group(-0.12, 0.47, 0, C);
  add(box(0.42,0.18,0.3,0.03), body, 0, 0, 0, R);                       // cradle
  add(box(0.5,0.14,0.11,0.02), dark, 0.12, 0.02, -0.17, R);              // Kord receiver
  yAxis(add(cyl(0.025,0.025,0.95,6), dark, 0.84, 0.03, -0.17, R));       // barrel
  yAxis(add(cyl(0.04,0.04,0.12,6), dark, 1.3, 0.03, -0.17, R));          // muzzle brake
  add(box(0.24,0.2,0.12,0.02), body, -0.02, -0.04, 0.2, R);              // ammo box
  add(box(0.16,0.12,0.12,0.02), body, 0.12, 0.13, 0.08, R);              // sight
  add(box(0.02,0.07,0.08,0), glass, 0.21, 0.13, 0.08, R);
  add(box(0.04,0.06,0.04,0), steel, 0.76, 0.0, -0.17, R);                // barrel support

  // --- 902A smoke grenade launchers: two banks on the turret front sides ---
  [-1,1].forEach(sd => {
    const g = onSurf(sd*1.62, 0.5, 0.05);
    add(box(0.12,0.12,0.7,0.02), body, 0, -0.06, 0, g);           // mounting rail
    for(let i=0;i<6;i++){
      const t = add(cyl(0.045,0.045,0.24,8), steel, 0.08, 0.06, -0.3+i*0.12, g);
      t.rotation.z = -0.7;
    }
  });

  // --- turret rear stowage box, snorkel, antennas, wind sensor ---
  add(box(0.5,0.38,1.3,0.04), body, -1.45, 0.38, 0, T);
  add(box(0.44,0.03,1.24,0), seam, -1.45, 0.58, 0, T);
  [-0.4, 0.4].forEach(z => add(box(0.05,0.36,0.05,0), steel, -1.71, 0.38, z, T));
  // snorkel tube stowed across the box back
  zAxis(add(cyl(0.1,0.1,1.3,10), body, -1.82, 0.3, 0, T));
  [-0.4,0.4].forEach(z => zAxis(add(cyl(0.11,0.11,0.04,10), steel, -1.82, 0.3, z, T)));
  // antennas on bases
  [[-0.85,-0.55],[-0.9,0.55]].forEach(([x,z],i) => {
    add(cyl(0.07,0.09,0.12,8), steel, x, ROOF-0.0, z, T);
    add(cyl(0.012,0.016,i?1.8:2.3,4), dark, x, ROOF+(i?0.96:1.21), z, T);
  });
  add(cyl(0.02,0.02,0.4,5), steel, -0.95, ROOF+0.2, 0.0, T);           // wind sensor mast
  add(box(0.12,0.06,0.06,0), steel, -0.95, ROOF+0.42, 0.0, T);
  // lifting eyes, roof vent, fan dome
  [[0.65,-0.8],[0.62,0.85],[-0.85,-0.85],[-0.9,0.9]].forEach(([x,z]) => { const e = add(new THREE.TorusGeometry(0.05,0.018,4,6), steel, x*0.95, ROOF+0.02, z*0.75, T); e.rotation.y = HP; });
  add(cyl(0.14,0.17,0.08,8), body, -0.6, ROOF+0.04, -0.05, T);

  // --- slat cage around the turret rear ---
  const CA = th => [Math.cos(th) >= 0 ? 1.3 : 1.82, 1.3];
  const cP = th => [CA(th)[0]*Math.cos(th), CA(th)[1]*Math.sin(th)];
  const posts = [];
  for(let i=0;i<=6;i++) posts.push(1.45 + i*(Math.PI*2-2.9)/6);
  posts.forEach((th,i) => {
    const [x,z] = cP(th);
    add(box(0.05,0.56,0.05,0), slatM, x, 0.38, z, T);
    // bracket arm back to the turret wall (or stowage box)
    const [s] = sAt(0.38), [tx,tz] = P(th, s);
    if(i>=2 && i<=4) beam(x,0.38,z, -1.68, 0.38, z*0.6, 0.04, slatM, T);
    else beam(x,0.38,z, tx,0.38,tz, 0.04, slatM, T);
    if(i < posts.length-1){
      const [x2,z2] = cP(posts[i+1]);
      beam(x,0.64,z, x2,0.64,z2, 0.045, slatM, T);
      beam(x,0.12,z, x2,0.12,z2, 0.045, slatM, T);
      for(let k=1;k<=2;k++){ const t = k/3; add(box(0.025,0.5,0.025,0), slatM, x+(x2-x)*t, 0.38, z+(z2-z)*t, T); }
    }
  });

  // --- team-colour bands on both turret sides (follow the faceted cast wall) ---
  [-1,1].forEach(sd => {
    for(let i=0;i<4;i++){
      const th = sd*(1.0 + i*0.24);
      const g = onSurf(th, 0.28, 0.0);
      add(box(0.03, 0.13, 0.3, 0), team, 0.0, 0, 0, g);
    }
  });
  // tactical number plate on the stowage box sides
  [-1,1].forEach(sd => add(box(0.3,0.16,0.02,0), white, -1.45, 0.38, sd*0.66, T));
}});
