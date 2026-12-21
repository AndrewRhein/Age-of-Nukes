// Gatling AA tower (standalone) — RTS version: one bold armoured tower filling a 20 m × 20 m lot.
// Broad octagonal armoured base, tall tapered armoured shaft, railed platform carrying a big
// white-domed Phalanx-style 20 mm gatling mount. +X = front, +Y up, +Z right. Units metres.
registerVehicle({ id:'aa-phalanx-rts', name:'Gatling AA tower (standalone)', nation:'United States', role:'Fixed rapid-fire close-in air defence', build(K){
  const {THREE, add, box, cyl, group, plate, frustum, paint, M, mats} = K;
  const team = mats.team;
  const V3 = THREE.Vector3;
  const PI = Math.PI, S2 = Math.SQRT2;

  // ---------- materials ----------
  const padM     = paint(0x9c988e);
  const concrete = paint(0xaba79e);
  const concD    = paint(0x8f8b82);
  const wallM    = paint(0x8f8c7c);
  const plateM   = paint(0x9b9886);
  const plateD   = paint(0x7d7a6b);
  const towerM   = paint(0x8c8a7b);
  const galv     = M(0x9a9d99, {roughness:0.6});
  const mountG   = paint(0x99a0a3);
  const mountD   = M(0x6b7174, {roughness:0.7});
  const white    = paint(0xebe9e3);
  const yellow   = M(0xd9b02c, {roughness:0.6});
  const bagM     = paint(0xa99b73);
  const bagM2    = paint(0x9c8e68);
  const black    = mats.dark;
  const steel    = mats.steel;
  const glass    = mats.glass;
  const lamp     = M(0xf6f2df, {emissive:new THREE.Color(0x777060)});
  const redLamp  = M(0xd0261c, {emissive:new THREE.Color(0x601010)});
  const copper   = M(0xb87333);
  const red      = mats.red;

  // ---------- helpers ----------
  const rz = m => (m.rotation.z = PI/2, m);   // cylinder axis along X
  const rx = m => (m.rotation.x = PI/2, m);   // cylinder axis along Z
  function bar(a, b, t, mat, parent, round, seg, t2){
    const d = new V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const geo = round ? cyl(t, t, L, seg||6) : new THREE.BoxGeometry(t, L, t2 || t);
    const m = add(geo, mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(new V3(0,1,0), d.normalize());
    return m;
  }
  const BX = (w,h,d) => new THREE.BoxGeometry(w,h,d);
  const oct = (h, c) => [[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c],[-h+c,-h],[h-c,-h]];
  // the eight faces of an octagon: normal angle a, distance d, length L, straight?
  function faces(h, c){
    const r = [];
    for(let i=0;i<4;i++){
      r.push({a:i*PI/2, d:h, L:2*(h-c), s:true, i:r.length});
      r.push({a:i*PI/2+PI/4, d:(h-c/2)*S2, L:c*S2, s:false, i:r.length});
    }
    return r;
  }
  // local frame of a face: +x outward, y up, z along the face
  function fgroup(a){ const g = group(0,0,0); g.rotation.y = -a; return g; }
  function ring(hO, cO, hI, cI, y0, y1, mat){
    const s = new THREE.Shape(oct(hO,cO).map(p => new THREE.Vector2(p[0], -p[1])));
    s.holes.push(new THREE.Path(oct(hI,cI).map(p => new THREE.Vector2(p[0], -p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:y1-y0, bevelEnabled:false});
    g.rotateX(-PI/2); g.translate(0, y0, 0);
    return add(g, mat, 0, 0, 0);
  }

  // ================= PAD =================
  const P0 = 0.2;
  add(box(19.8, P0, 19.8, 0.03), padM, 0, P0/2, 0);

  // ================= ARMOURED BASE =================
  const WH = 8.5, WC = 1.9, GT = 1.4, WT = 6.0;          // wall half size, chamfer, glacis top, wall top
  frustum(oct(9.0, 2.19), oct(WH, WC), P0, GT, concrete); // sloped concrete glacis
  plate(oct(WH, WC), GT, WT, wallM);                      // armoured wall block
  plate(oct(8.6, 1.94), WT, WT+0.2, concD);               // roof slab with lip
  const RT = WT + 0.2;                                    // roof top 6.2
  ring(8.6, 1.94, 8.1, 1.73, RT, RT+1.0, concrete);       // parapet
  const PT = RT + 1.0;                                    // parapet top 7.2
  plate(oct(7.95, 1.69), RT-0.02, RT+0.03, concD, undefined, 0.01);  // roof membrane

  const BF = faces(WH, WC);
  const GLs = Math.atan(0.5/1.2);
  const ROWS = [[1.52, 3.55], [3.65, 5.0]];
  BF.forEach(f => {
    const g = fgroup(f.a), X = f.d;
    const door = f.s && (f.i === 0 || f.i === 4);
    const side = f.s && (f.i === 2 || f.i === 6);
    const n = f.s ? 8 : 2, pitch = f.s ? 1.65 : 1.3, w = pitch - 0.07;
    for(let j=0;j<n;j++){
      const zc = -n*pitch/2 + pitch*(j+0.5);
      ROWS.forEach(([y0,y1], r) => {
        if(door && r===0 && Math.abs(zc) < 1.7) return;
        const h = y1-y0, yc = (y0+y1)/2;
        add(box(0.1, h, w, 0.03), plateM, X+0.05, yc, zc, g);
        [-1,1].forEach(a => [-1,1].forEach(b => add(BX(0.05,0.07,0.07), steel, X+0.12, yc+a*(h/2-0.14), zc+b*(w/2-0.14), g)));
        // horizontal stiffener across the middle of the tall lower panels
        if(r===0) add(BX(0.05, 0.08, w-0.3), plateD, X+0.12, yc, zc, g);
      });
      add(BX(0.06, 0.42, w-0.1), team, X+0.03, 5.3, zc, g);             // team band
    }
    for(let j=1;j<n;j++){                                                   // cover battens between panels
      const zb = -n*pitch/2 + pitch*j;
      ROWS.forEach(([y0,y1], r) => {
        if(door && r===0 && Math.abs(zb) < 1.7) return;
        add(BX(0.06, y1-y0, 0.12), plateD, X+0.13, (y0+y1)/2, zb, g);
        [0.25, 0.5, 0.75].forEach(t => add(BX(0.04, 0.06, 0.06), steel, X+0.17, y0 + (y1-y0)*t, zb, g));
      });
    }
    add(BX(0.16, 0.2, f.L), concD, X+0.08, 5.86, 0, g);                  // coping strip
    add(BX(0.16, 0.12, f.L), concD, X+0.08, GT+0.06, 0, g);              // glacis kerb
    // glacis seams
    if(f.s) for(let k=1;k<8;k++){
      const z = -6.6 + k*1.65; if(door && Math.abs(z) < 1.7) continue;
      const s = add(BX(0.05, 1.3, 0.1), concD, 8.76, 0.8, z, g); s.rotation.z = GLs;
    }
    // bolted armour slabs on the glacis
    if(f.s) for(let k=0;k<8;k++){
      const z = -6.6 + 0.825 + k*1.65; if(door && Math.abs(z) < 1.7) continue;
      const sl = add(box(0.08, 1.15, 1.5, 0.02), plateD, 8.79, 0.8, z, g); sl.rotation.z = GLs;
      [-0.35, 0.35].forEach(dy => [-0.55, 0.55].forEach(dz => {
        const bt = add(BX(0.05, 0.06, 0.06), steel, 8.79 - dy*Math.sin(GLs) + 0.05*Math.cos(GLs), 0.8 + dy*Math.cos(GLs) + 0.05*Math.sin(GLs), z+dz, g); bt.rotation.z = GLs;
      }));
    }
    // parapet scuppers (drain spouts)
    if(f.s) [-4.5, 4.5].forEach(z => { if(door && f.i===4) return; add(BX(0.35, 0.12, 0.2), concD, 8.75, RT+0.12, z, g); });

    if(door){
      // stepped approach built into the glacis
      for(let k=1;k<=4;k++) add(box((5-k)*0.35, k*0.3, 2.4, 0.02), concrete, X + (5-k)*0.175, P0 + k*0.15, 0, g);
      [-1,1].forEach(s => {
        add(box(1.5, 1.4, 0.25, 0.03), concD, X+0.75, P0+0.7, s*1.32, g);   // cheek walls
        [0.25, 1.35].forEach(dx => add(BX(0.05, 1.0, 0.05), yellow, X+dx, P0+1.4+0.5 - (dx<1?0.0:0), s*1.32, g));
        bar([X+0.25, P0+2.4, s*1.32], [X+1.35, P0+2.4, s*1.32], 0.05, yellow, g);
        bar([X+0.25, P0+1.9, s*1.32], [X+1.35, P0+1.9, s*1.32], 0.04, yellow, g);
      });
      add(box(0.22, 2.45, 2.5, 0.03), plateD, X+0.11, GT+1.225, 0, g);      // door frame
      add(box(0.1, 2.15, 1.9, 0.03), plateM, X+0.26, GT+1.1, 0, g);         // blast door leaf
      [-0.5, 0.5].forEach(dy => add(BX(0.04, 0.06, 1.7), plateD, X+0.32, GT+1.1+dy, 0, g));
      [0.4, 1.1, 1.8].forEach(y => add(cyl(0.06,0.06,0.3,8), steel, X+0.3, GT+y, -0.98, g));   // hinges
      const wh = add(new THREE.TorusGeometry(0.22, 0.03, 5, 14), steel, X+0.36, GT+1.15, 0.35, g); wh.rotation.y = PI/2;
      add(BX(0.03, 0.44, 0.04), steel, X+0.36, GT+1.15, 0.35, g);
      add(BX(0.03, 0.04, 0.44), steel, X+0.36, GT+1.15, 0.35, g);
      add(cyl(0.05,0.05,0.12,8), steel, X+0.33, GT+1.15, 0.35, g).rotation.z = PI/2;
      [[0.95,0.75],[0.95,-0.75],[1.3,0],[ -0.95+0.0, 0 ]].forEach(([dy,dz]) => { if(dy < 0) return; add(BX(0.06, 0.08, 0.22), steel, X+0.32, GT+1.1+dy*0.9, dz, g); });
      add(box(0.65, 0.1, 2.8, 0.02), plateD, X+0.32, GT+2.5, 0, g);         // hood
      add(BX(0.14, 0.12, 0.24), steel, X+0.17, GT+2.7, 1.0, g);              // door light
      add(BX(0.03, 0.08, 0.2), lamp, X+0.25, GT+2.68, 1.0, g);
    }
    if(side){
      // armoured louvre vents
      [-4.125, 4.125].forEach(zc => {
        add(box(0.12, 1.3, 1.3, 0.02), plateD, X+0.16, 2.5, zc, g);
        for(let k=0;k<6;k++){ const s = add(BX(0.16, 0.05, 1.18), steel, X+0.25, 2.0+k*0.2, zc, g); s.rotation.z = -0.5; }
      });
      // periscope / vision blocks
      [-1.65, 1.65].forEach(zc => {
        add(box(0.3, 0.35, 0.7, 0.03), plateD, X+0.25, 4.3, zc, g);
        add(BX(0.03, 0.12, 0.5), glass, X+0.41, 4.27, zc, g);
        add(BX(0.4, 0.06, 0.8), plateD, X+0.25, 4.5, zc, g);
      });
    }
    if(!f.s){
      // floodlight on each corner of the parapet
      const PX = (8.6 - 0.97)*S2;
      add(BX(0.2, 0.5, 0.3), steel, PX+0.1, RT+0.6, 0, g);
      add(BX(0.35, 0.08, 0.12), steel, PX+0.3, RT+0.75, 0, g);
      const hd = add(box(0.22, 0.34, 0.48, 0.03), steel, PX+0.5, RT+0.62, 0, g); hd.rotation.z = -0.5;
      const ln = add(BX(0.03, 0.26, 0.4), lamp, PX+0.6, RT+0.57, 0, g); ln.rotation.z = -0.5;
    }
  });

  // ---------- sandbag course on the parapet ----------
  const PF = faces(8.35, 1.835);
  function bag(x, y, z, g, alt){ return add(box(0.58, 0.16, 0.34, 0.06), alt?bagM2:bagM, x, y, z, g).rotation.y = PI/2; }
  PF.forEach(f => {
    const g = fgroup(f.a), n = f.s ? 21 : 4;
    for(let c=0;c<3;c++){
      const m = n - (c % 2);
      for(let i=0;i<m;i++){
        const z = -m*0.3 + 0.3 + i*0.6;
        if(f.i === 4 && (Math.abs(z-4.8) < 0.75 || Math.abs(z+4.8) < 0.75)) continue;   // ladder gaps
        if(f.i === 1 && Math.abs(z) < 0.65) continue;                                    // conduit gap
        if(c === 2 && (i % 4 === 3 || !f.s)) continue;                                   // loopholes in the top course
        bag(f.d, PT+0.08+c*0.155, z, g, (i+c)%3===0);
      }
    }
  });

  // ---------- caged ladders up the rear (-X) wall ----------
  {
    const g = fgroup(PI), X = WH;
    const LX = X + 0.62, TOP = PT + 1.15;
    const hoopGeo = new THREE.TorusGeometry(0.38, 0.022, 4, 10, PI); hoopGeo.rotateX(PI/2); hoopGeo.rotateY(PI/2);
    [-4.8, 4.8].forEach(zc => {
      [-0.25, 0.25].forEach(dz => {
        add(BX(0.06, TOP-P0, 0.08), galv, LX, (P0+TOP)/2, zc+dz, g);
        add(BX(0.2, 0.04, 0.2), galv, LX, P0+0.02, zc+dz, g);
        [2.4, 4.4, 5.85].forEach(y => add(BX(LX-X-0.1, 0.08, 0.06), galv, (LX+X+0.1)/2, y, zc+dz, g));
        bar([LX, TOP, zc+dz], [X-0.1, PT+0.6, zc+dz], 0.05, galv, g);           // walk-over rails to the parapet
      });
      for(let y=0.5; y<PT+0.1; y+=0.3) rx(add(cyl(0.018,0.018,0.5,6), galv, LX, y, zc, g));
      add(BX(0.75, 0.05, 0.62), plateD, X-0.1+0.0, PT+0.025, zc, g);            // step-over plate on parapet top
      for(let y=2.6; y<=TOP-0.05; y+=0.62){
        const h = add(hoopGeo, galv, LX, y, zc, g); h.scale.x = 1.8;
        [-1,1].forEach(s => add(BX(0.04,0.04,0.16), galv, LX, y, zc+s*0.31, g));
      }
      [0.35, 0.95, 1.57, 2.2, 2.8].forEach(a => {
        const x = LX + Math.sin(a)*0.38*1.8, z = zc - Math.cos(a)*0.38;
        add(BX(0.035, TOP-0.1-2.6, 0.035), galv, x, (2.6+TOP-0.1)/2, z, g);
      });
    });
  }

  // ================= TOWER SHAFT =================
  const TB = RT, TTOP = 17.0, H0 = 4.2, H1 = 3.5, C0 = 0.9, C1 = 0.75;
  const hT = y => H0 + (H1-H0)*(y-TB)/(TTOP-TB);
  const cT = y => C0 + (C1-C0)*(y-TB)/(TTOP-TB);
  const dC = y => (hT(y) - cT(y)/2)*S2;
  const tilt = Math.atan((H0-H1)/(TTOP-TB));
  const tiltC = Math.atan((dC(TB)-dC(TTOP))/(TTOP-TB));
  frustum(oct(H0, C0), oct(H1, C1), TB, TTOP, towerM);
  plate(oct(4.6, 0.98), RT, RT+0.7, concrete);              // foot collar
  plate(oct(4.7, 1.0), RT+0.7, RT+0.82, concD, undefined, 0.02);
  const BAND = [15.1, 15.62];
  for(let i=0;i<4;i++){
    const g = fgroup(i*PI/2);
    for(let k=0;k<8;k++){
      const y0 = 7.0 + k*1.2, hh = 1.12, yc = y0 + hh/2;
      const W = 2*(hT(yc) - cT(yc)), pitch = W/4, w = pitch - 0.07;
      for(let j=0;j<4;j++){
        const zc = -W/2 + pitch*(j+0.5);
        const p = add(box(0.1, hh, w, 0.03), plateM, hT(yc)+0.05, yc, zc, g); p.rotation.z = tilt;
        [-1,1].forEach(a => [-1,1].forEach(b => {
          const y = yc + a*(hh/2-0.14); if(y > BAND[0]-0.05 && y < BAND[1]+0.05) return;
          add(BX(0.05,0.07,0.07), steel, hT(y)+0.12, y, zc + b*(w/2-0.14), g);
        }));
        [-1,1].forEach(b => add(BX(0.05,0.07,0.07), steel, hT(yc)+0.12, yc, zc + b*(w/2-0.14), g));
        if(k === 7){   // armoured vision slit in each top panel
          const y = yc + 0.1;
          add(box(0.22, 0.3, w*0.62, 0.02), plateD, hT(y)+0.16, y, zc, g);
          add(BX(0.03, 0.12, w*0.5), glass, hT(y)+0.28, y-0.03, zc, g);
          add(BX(0.32, 0.05, w*0.7), plateD, hT(y)+0.2, y+0.19, zc, g);
        }
        if(k === 2 && (j === 1 || j === 2)){   // ventilation louvres
          add(box(0.1, 0.7, w*0.7, 0.02), plateD, hT(yc)+0.15, yc, zc, g).rotation.z = tilt;
          for(let s=0;s<4;s++){ const y = yc - 0.24 + s*0.16; const l = add(BX(0.12, 0.04, w*0.62), steel, hT(y)+0.22, y, zc, g); l.rotation.z = -0.5; }
        }
      }
      // horizontal belt rib under each course
      const yb = y0 - 0.04, Wb = 2*(hT(yb) - cT(yb));
      add(BX(0.16, 0.08, Wb + 0.02), plateD, hT(yb)+0.08, yb, 0, g).rotation.z = tilt;
    }
    // segmented team band near the top of the shaft
    const yb = (BAND[0]+BAND[1])/2, Wb = 2*(hT(yb) - cT(yb));
    for(let j=0;j<4;j++){ const s = add(BX(0.06, BAND[1]-BAND[0], Wb/4-0.2), team, hT(yb)+0.14, yb, -Wb/2 + Wb/4*(j+0.5), g); s.rotation.z = tilt; }
    // brackets under the platform overhang
    [-2.0, 0, 2.0].forEach(z => {
      bar([hT(15.75)+0.1, 15.75, z], [5.45, 17.98, z], 0.22, plateD, g, false, 0, 0.28);
      add(BX(0.3, 0.45, 0.4), plateD, hT(15.75)+0.15, 15.75, z, g).rotation.z = tilt;
    });
  }
  // chamfered corners: armour edge strips, warning lights; conduits on the front-right corner
  for(let i=0;i<4;i++){
    const a = i*PI/2 + PI/4, g = fgroup(a);
    if(i === 0){
      [-0.3, 0, 0.3].forEach(z => bar([dC(RT+0.82)+0.13, RT+0.82, z], [dC(16.5)+0.13, 16.5, z], 0.07, black, g, true, 6));
      for(let y = 7.6; y < 16.3; y += 1.1) add(BX(0.1, 0.1, 0.92), steel, dC(y)+0.07, y, 0, g).rotation.z = tiltC;
      add(box(0.5, 0.75, 1.05, 0.03), steel, dC(16.6)+0.25, 16.75, 0, g);           // junction box
      [-0.3, 0, 0.3].forEach(z => add(cyl(0.07,0.07,0.75,6), black, dC(16.6)+0.25, 17.4, z, g));
    } else if(i === 2){
      // maintenance rung ladder up the rear-left corner to a hatch in the corbel
      const y0 = RT+0.82, y1 = 16.95;
      [-0.24, 0.24].forEach(z => {
        bar([dC(y0)+0.3, y0, z], [dC(y1)+0.3, y1, z], 0.06, galv, g, false, 0, 0.08);
        for(let y = y0+0.8; y < y1; y += 1.6) add(BX(0.3, 0.06, 0.06), galv, dC(y)+0.15, y, z, g);
      });
      for(let y = y0+0.3; y < y1-0.1; y += 0.3) rx(add(cyl(0.018,0.018,0.48,6), galv, dC(y)+0.3, y, 0, g));
      add(box(0.6, 0.12, 0.9, 0.02), plateD, dC(y1)+0.22, y1+0.06, 0, g);
    } else {
      add(BX(0.08, TTOP-RT-0.9, 0.42), plateD, dC((RT+TTOP)/2+0.4)+0.04, (RT+TTOP)/2+0.4, 0, g).rotation.z = tiltC;
      for(let y = 7.6; y < 16.3; y += 1.1) add(BX(0.05, 0.07, 0.07), steel, dC(y)+0.11, y, 0, g);
    }
    add(BX(0.22, 0.2, 0.2), steel, dC(12.0)+0.11, 12.0, 0.45, g);
    add(new THREE.SphereGeometry(0.1, 8, 5), redLamp, dC(12.0)+0.25, 12.05, 0.45, g);
  }

  // ---------- platform ----------
  frustum(oct(H1, C1), oct(5.0, 1.07), TTOP, 18.0, towerM);   // corbelled head
  const DH = 5.6, DC = 1.2, DT = 18.35;
  plate(oct(DH, DC), 18.0, DT, concD);
  const DF = faces(DH, DC);
  // deck plate seams
  for(let k=-18;k<=18;k++){ const z = k*0.29, L = 2*(Math.min(DH, 2*DH-DC-Math.abs(z)) - 0.25); add(BX(L, 0.025, 0.04), galv, 0, DT+0.012, z); }
  // railing with a gap where the stair arrives (-X side, world z 1.8 .. 2.9)
  const RH = 1.07;
  DF.forEach(f => {
    const g = fgroup(f.a), X = f.d - 0.06;
    const segs = f.i === 4 ? [[-f.L/2+0.05, -2.95], [-1.75, f.L/2-0.05]] : [[-f.L/2+0.05, f.L/2-0.05]];
    segs.forEach(([u0,u1]) => {
      const L = u1-u0, um = (u0+u1)/2, np = Math.max(1, Math.round(L/1.1));
      for(let p=0;p<=np;p++) add(BX(0.05, RH, 0.05), yellow, X, DT+RH/2, u0 + L*p/np, g);
      [RH, RH*0.52].forEach(h => add(BX(0.05, 0.05, L), yellow, X, DT+h-0.02, um, g));
      add(BX(0.02, 0.12, L), towerM, X, DT+0.06, um, g);
    });
    // team band on the deck fascia
    if(f.s) for(let j=0;j<4;j++) add(BX(0.03, 0.2, f.L/4-0.15), team, f.d+0.015, 18.18, -f.L/2 + f.L/4*(j+0.5), g);
    else add(BX(0.03, 0.2, f.L-0.2), team, f.d+0.015, 18.18, 0, g);
    // work lights under the deck edge
    if(f.s) [-2.5, 2.5].forEach(z => { add(BX(0.2, 0.16, 0.2), steel, f.d-0.25, 17.92, z, g); add(BX(0.16, 0.03, 0.16), lamp, f.d-0.25, 17.83, z, g); });
  });
  // obstruction light, lightning rod and whip antennas on the railing corners
  {
    const c = DH - DC/2 - 0.04;
    add(BX(0.05, 1.3, 0.05), yellow, c, DT+RH+0.6, c);
    add(cyl(0.07,0.07,0.06,8), steel, c, DT+RH+1.27, c);
    add(new THREE.SphereGeometry(0.09, 8, 5), redLamp, c, DT+RH+1.35, c);
    add(cyl(0.015,0.025,2.2,5), copper, -c, DT+RH+1.1, -c);
    add(cyl(0.04,0.04,0.12,6), steel, -c, DT+RH, -c);
    [[c,-c],[-c,c]].forEach(([x,z]) => { add(cyl(0.06,0.08,0.18,8), steel, x, DT+RH+0.09, z); add(cyl(0.012,0.022,3.2,5), black, x, DT+RH+1.78, z); });
  }
  // deck furniture bolted down: ready-ammo lockers, junction box, fire extinguisher, roof hatch
  [-1,1].forEach(s => {
    add(box(1.7, 0.8, 0.62, 0.03), mountD, 1.8, DT+0.4, s*4.75);
    add(BX(1.6, 0.05, 0.05), steel, 1.8, DT+0.62, s*(4.75-0.32));
    [1.4, 2.2].forEach(x => add(BX(0.1, 0.14, 0.04), steel, x, DT+0.45, s*(4.75-0.32)));
    add(BX(0.6, 0.12, 0.03), team, 1.8, DT+0.25, s*(4.75-0.32));
  });
  add(box(0.5, 0.6, 0.3, 0.03), steel, 3.6, DT+0.3, 4.9);
  add(cyl(0.07,0.07,0.42,8), red, -5.3, DT+0.5, -1.0);
  add(BX(0.06, 0.1, 0.1), steel, -5.45, DT+0.6, -1.0);
  add(box(1.0, 0.25, 1.0, 0.03), plateD, -3.4, DT+0.125, -2.6);         // hatch into the shaft
  add(BX(0.9, 0.04, 0.9), plateM, -3.4, DT+0.27, -2.6);
  add(BX(0.06, 0.08, 0.5), steel, -3.0, DT+0.32, -2.6);
  rz(add(cyl(0.05,0.05,0.8,6), steel, -3.4, DT+0.27, -3.1));
  // cable run from the conduit junction to the mount cabinet
  bar([4.0, DT+0.05, 0.0], [1.6, DT+0.05, 0.0], 0.06, black, undefined, true, 6);
  bar([4.0, DT+0.05, 0.0], [4.0, DT+0.05, 3.5], 0.06, black, undefined, true, 6);
  bar([4.0, DT+0.05, 3.5], [3.6, DT+0.05, 4.75], 0.06, black, undefined, true, 6);

  // ================= GATLING MOUNT (×2) =================
  const MG = group(0, DT, 0); MG.scale.setScalar(2.0);
  const CAB = 0.8;
  add(box(1.95, 0.08, 1.95, 0.02), mountD, 0, 0.04, 0, MG);
  add(box(1.8, CAB-0.08, 1.8, 0.04), mountG, 0, 0.08+(CAB-0.08)/2, 0, MG);
  [-1,1].forEach(s => {
    [-0.42, 0.42].forEach(u => {
      add(BX(0.02, 0.56, 0.74), mountD, s*0.905, 0.45, u, MG);
      add(BX(0.03, 0.12, 0.03), steel, s*0.92, 0.45, u - s*0.28, MG);
    });
    [-0.42, 0.42].forEach(u => add(BX(0.74, 0.56, 0.02), mountD, u, 0.38, s*0.905, MG));
    add(BX(1.5, 0.12, 0.03), team, 0, 0.72, s*0.91, MG);
    add(BX(0.03, 0.12, 1.5), team, s*0.91, 0.72, 0, MG);
  });
  for(let i=0;i<5;i++) add(BX(0.03, 0.03, 0.6), steel, -0.925, 0.28+i*0.07, 0.42, MG);

  const TR = group(0, CAB, 0, MG); TR.rotation.y = -0.32;
  add(cyl(0.92,0.92,0.07,24), mountD, 0, 0.035, 0, TR);
  for(let i=0;i<16;i++){ const a = i/16*2*PI; add(cyl(0.025,0.025,0.04,6), steel, Math.cos(a)*0.885, 0.09, Math.sin(a)*0.885, TR); }
  add(cyl(0.84,0.87,0.28,24), mountG, 0, 0.21, 0, TR);
  const EY = 1.38;
  [-1,1].forEach(s => {
    add(box(0.64, 1.2, 0.14, 0.03), mountG, 0, 0.35+0.6, s*0.64, TR);
    add(box(0.12, 0.9, 0.1, 0.02), mountG, -0.2, 0.8, s*0.75, TR);
    add(box(0.12, 0.9, 0.1, 0.02), mountG, 0.2, 0.8, s*0.75, TR);
    rx(add(cyl(0.17,0.17,0.12,12), mountD, 0, EY, s*0.77, TR));
    rx(add(cyl(0.08,0.08,0.06,8), steel, 0, EY, s*0.86, TR));
  });
  add(box(0.4, 0.34, 0.16, 0.03), mountD, -0.15, 0.95, 0.8, TR);
  add(box(0.45, 0.3, 0.32, 0.03), mountD, 0.15, 0.5, -0.88, TR);
  rx(add(cyl(0.08,0.08,0.12,8), steel, 0.15, 0.5, -1.07, TR));
  for(let i=0;i<4;i++){ const a = PI/4 + i*PI/2; const p = add(BX(0.02, 0.16, 0.3), mountD, Math.cos(a)*0.86, 0.21, Math.sin(a)*0.86, TR); p.rotation.y = -a; }
  [-1,1].forEach(s => [[-0.22,0.45],[0.22,0.45],[-0.22,1.2],[0.22,1.2]].forEach(([x,y]) => rx(add(cyl(0.025,0.025,0.04,6), steel, x, y, s*0.72, TR))));

  const E = group(0, EY, 0, TR); E.rotation.z = 0.3;
  rx(add(cyl(0.08,0.08,1.42,8), steel, 0, 0, 0, E));
  rz(add(cyl(0.36,0.36,1.5,16), mountG, -0.2, -0.2, 0, E));
  [-0.8, -0.2, 0.4].forEach(x => rz(add(cyl(0.38,0.38,0.05,16), mountD, x, -0.2, 0, E)));
  rz(add(cyl(0.3,0.3,0.06,14), mountD, 0.58, -0.2, 0, E));
  rz(add(cyl(0.2,0.34,0.14,14), mountG, -1.0, -0.2, 0, E));
  rz(add(cyl(0.365,0.365,0.12,16), yellow, -0.55, -0.2, 0, E));
  add(box(1.3, 0.22, 0.64, 0.03), mountD, -0.05, 0.27, 0, E);
  rz(add(cyl(0.17,0.17,0.62,12), mountG, 0.76, 0.3, 0, E));
  rz(add(cyl(0.08,0.08,0.3,8), mountD, 0.58, 0.3, 0.22, E));
  rz(add(cyl(0.14,0.14,0.06,12), mountD, 1.08, 0.3, 0, E));
  for(let k=0;k<6;k++){ const a = k/6*2*PI; rz(add(cyl(0.028,0.028,1.95,6), steel, 1.98, 0.3+Math.cos(a)*0.095, Math.sin(a)*0.095, E)); }
  for(let k=0;k<6;k++){ const a = k/6*2*PI; rz(add(cyl(0.018,0.018,0.02,6), black, 2.955, 0.3+Math.cos(a)*0.095, Math.sin(a)*0.095, E)); }
  rz(add(cyl(0.135,0.135,0.06,12), mountD, 2.0, 0.3, 0, E));
  rz(add(cyl(0.15,0.15,0.14,12), mountD, 2.84, 0.3, 0, E));
  [-1,1].forEach(s => {
    bar([0.1, 0.0, s*0.3], [0.45, 0.16, s*0.26], 0.1, mountD, E);
    bar([0.45, 0.16, s*0.26], [0.62, 0.3, s*0.15], 0.1, mountD, E);
  });
  // radar dome
  add(cyl(0.58,0.58,0.06,20), mountD, -0.05, 0.41, 0, E);
  add(cyl(0.55,0.55,0.95,20), white, -0.05, 0.38+0.475, 0, E);
  add(new THREE.SphereGeometry(0.55, 20, 8, 0, 2*PI, 0, PI/2), white, -0.05, 1.33, 0, E);
  add(cyl(0.3,0.3,0.72,14), white, 0.36, 0.8, 0, E);
  [0.86, 1.33].forEach(y => add(cyl(0.556,0.556,0.025,20), mountD, -0.05, y, 0, E));
  [-1,1].forEach(s => add(new THREE.TorusGeometry(0.05, 0.015, 4, 8), mountD, -0.05, 1.82, s*0.12, E));
  add(BX(0.4, 0.5, 0.02), M(0xdedcd5), -0.1, 0.95, 0.555, E);
  add(box(0.5, 0.5, 0.5, 0.04), mountG, -0.68, 0.62, 0, E);
  [0.5, 0.74].forEach(y => add(BX(0.04, 0.04, 0.3), steel, -0.945, y, 0, E));
  [-1,1].forEach(s => add(BX(0.3, 0.04, 0.04), steel, -0.68, 0.62, s*0.265, E));
  [[0.2,0.62],[0.0,0.62]].forEach(([x,y]) => rz(add(cyl(0.02,0.02,0.4,5), black, x-0.3, y-0.1, 0.5, E)));
  // EO/FLIR sensor
  add(box(0.2, 0.1, 0.3, 0.02), mountD, 0.2, 0.62, -0.62, E);
  add(box(0.42, 0.32, 0.3, 0.03), mountG, 0.25, 0.62, -0.86, E);
  rz(add(cyl(0.09,0.09,0.04,10), glass, 0.47, 0.62, -0.86, E));
  add(BX(0.12, 0.03, 0.32), mountD, 0.48, 0.79, -0.86, E);

  // ================= STAIR TOWER (rear, from the roof to the platform) =================
  {
    const XA = -6.2, XB = -7.4, XI = -5.65, XO = -7.95, ZE = 1.8, ZL = 2.9;
    const NF = 5, RISE = (DT - RT)/NF, NS = 12, r = RISE/NS, gq = 2*ZE/NS;
    // corner posts
    [XI, XO].forEach(x => [-ZL, -ZE, ZE, ZL].forEach(z => {
      const top = (x === XI && z > 0) ? DT + RH : (z > 0 ? RT + 3*RISE + RH : RT + 4*RISE + RH);
      add(BX(0.1, top-RT, 0.1), galv, x, (RT+top)/2, z);
      add(BX(0.22, 0.03, 0.22), galv, x, RT+0.015, z);
    }));
    // landings
    for(let L=1; L<NF; L++){
      const y = RT + L*RISE, e = (L % 2) ? 1 : -1, zc = e*(ZE+ZL)/2;
      add(BX(XI-XO, 0.07, ZL-ZE), galv, (XI+XO)/2, y-0.035, zc);
      for(let k=0;k<5;k++) add(BX(XI-XO-0.1, 0.02, 0.04), steel, (XI+XO)/2, y+0.005, zc - 0.44 + k*0.22);
      [ZE, ZL].forEach(z => add(BX(XI-XO+0.1, 0.16, 0.08), galv, (XI+XO)/2, y-0.15, e*z));
      // guard rails: outer end and both long sides
      [RH, RH*0.52].forEach(h => {
        add(BX(XI-XO, 0.05, 0.05), yellow, (XI+XO)/2, y+h, e*ZL);
        [XI, XO].forEach(x => add(BX(0.05, 0.05, ZL-ZE), yellow, x, y+h, zc));
      });
      // tie back to the shaft
      [-ZE, ZE].forEach(z => bar([XI, y-0.15, z], [-(hT(y)+0.1), y-0.15, z], 0.12, galv));
    }
    // top landing at deck level
    {
      const y = DT, zc = (ZE+ZL)/2;
      add(BX(XI-XA+0.55+0.06, 0.07, ZL-ZE), galv, (XI+0.05 + XA-0.55)/2, y-0.035, zc);
      [RH, RH*0.52].forEach(h => {
        add(BX(1.15, 0.05, 0.05), yellow, XA, y+h, ZL);
        add(BX(0.05, 0.05, ZL-ZE), yellow, XA-0.55, y+h, zc);
      });
      add(BX(0.05, RH, 0.05), yellow, XA-0.55, y+RH/2, ZE);
      add(BX(0.05, RH, 0.05), yellow, XA-0.55, y+RH/2, ZL);
    }
    // flights
    for(let F=0; F<NF; F++){
      const y0 = RT + F*RISE, dir = (F % 2) ? -1 : 1, xc = (F % 2) ? XB : XA, z0 = -dir*ZE;
      [-1,1].forEach(s => {
        const x = xc + s*0.53;
        bar([x, y0-0.12, z0], [x, y0+RISE-0.12, z0 + dir*2*ZE], 0.06, galv, undefined, false, 0, 0.26);
        bar([x, y0+RH, z0 + dir*0.15], [x, y0+RISE+RH, z0 + dir*(2*ZE)], 0.05, yellow);   // handrail
        bar([x, y0+RH*0.5, z0 + dir*0.15], [x, y0+RISE+RH*0.5, z0 + dir*(2*ZE)], 0.04, yellow);
        [0.15, ZE, 2*ZE-0.15].forEach(u => {
          const yy = y0 + RISE*u/(2*ZE);
          add(BX(0.05, RH+0.12, 0.05), yellow, x, yy + RH/2 - 0.06, z0 + dir*u);
        });
      });
      for(let j=1; j<NS; j++) add(BX(1.0, 0.04, gq-0.03), galv, xc, y0 + j*r - 0.02, z0 + dir*j*gq);
    }
  }

  // ================= ROOF EQUIPMENT =================
  // armoured cooling units either side of the shaft
  [-1,1].forEach(s => {
    const z = s*6.3;
    add(box(4.0, 1.1, 1.6, 0.04), plateM, 0, RT+0.55, z);
    add(BX(4.1, 0.08, 1.7), plateD, 0, RT+1.14, z);
    [-1.0, 1.0].forEach(x => {
      add(cyl(0.6,0.6,0.1,16), steel, x, RT+1.22, z);
      add(cyl(0.5,0.5,0.06,16), black, x, RT+1.28, z);
      add(BX(1.0, 0.04, 0.05), steel, x, RT+1.32, z);
      add(BX(0.05, 0.04, 1.0), steel, x, RT+1.32, z);
    });
    for(let k=0;k<9;k++) add(BX(0.05, 0.7, 0.04), plateD, -1.8+k*0.45, RT+0.55, z - s*0.81);
    add(BX(1.8, 0.12, 0.03), team, 0, RT+0.95, z + s*0.81);
    // ducts into the shaft
    bar([0, RT+0.6, z - s*0.8], [0, RT+0.6, s*(hT(RT+0.6)+0.3)], 0.22, plateD);
  });
  // hatches and mushroom vents
  [-1,1].forEach(s => {
    add(box(1.3, 0.3, 1.3, 0.03), plateD, 6.3, RT+0.15, s*3.0);
    add(BX(1.15, 0.06, 1.15), plateM, 6.3, RT+0.33, s*3.0);
    rx(add(cyl(0.06,0.06,1.0,6), steel, 5.65, RT+0.33, s*3.0));
    add(BX(0.06, 0.1, 0.5), steel, 6.85, RT+0.38, s*3.0);
    [[5.6, 5.4], [-4.0, 6.0]].forEach(([x,z]) => {
      add(cyl(0.12,0.12,0.7,8), steel, x, RT+0.35, s*z);
      add(cyl(0.35,0.3,0.18,10), plateD, x, RT+0.75, s*z);
    });
  });
  // conduit tray from the shaft corner over the parapet and down the wall (front-right corner)
  {
    const g = fgroup(PI/4);
    const c0 = (4.6-0.49)*S2, c1 = (8.1-0.865)*S2, wo = (WH - WC/2)*S2 + 0.1;
    add(BX(c1-c0, 0.12, 0.9), steel, (c0+c1)/2, RT+0.12, 0, g);
    [-1,1].forEach(s => add(BX(c1-c0, 0.12, 0.04), steel, (c0+c1)/2, RT+0.2, s*0.43, g));
    [-0.3, 0, 0.3].forEach(z => {
      bar([dC(RT+0.82)+0.13, RT+0.82, z], [c0+0.3, RT+0.22, z], 0.07, black, g, true, 6);
      bar([c0, RT+0.22, z], [c1-0.1, RT+0.22, z], 0.07, black, g, true, 6);
      bar([c1-0.1, RT+0.22, z], [c1-0.1, PT+0.15, z], 0.07, black, g, true, 6);
      bar([c1-0.1, PT+0.15, z], [wo+0.12, PT+0.15, z], 0.07, black, g, true, 6);
      bar([wo+0.12, PT+0.15, z], [wo+0.12, 1.9, z], 0.07, black, g, true, 6);
    });
    for(let y = 2.2; y < PT; y += 0.9) add(BX(0.14, 0.1, 0.9), steel, wo+0.05, y, 0, g);
    add(box(0.42, 0.7, 1.05, 0.03), steel, wo+0.12, 1.75, 0, g);
  }
}});
