registerVehicle({ id:'oil', name:'Oil well', nation:'United States', role:'Pumps crude oil', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const root = K.root;
  const team = mats.team;
  const PI = Math.PI;
  // Lot: x -12..12 (front = +x, street side), z -9..9. Gravel (caliche) pad top at PAD.
  const PAD = 0.15;

  // ---------- materials ----------
  const caliche = paint(0xcdbf9e);
  const roadM   = paint(0xbcab88);
  const gravel  = paint(0x9f9480);
  const conc    = paint(0xb4b1a8);
  const pj      = paint(0x8e9498);   // pumpjack grey
  const pjD     = paint(0x62676b);
  const tankM   = paint(0xbea576);   // desert tan tanks
  const vesM    = paint(0xc9c2b0);   // insulated vessels
  const galv    = M(0xa4a9ab, {roughness:0.55});
  const pipeM   = M(0x55595b, {roughness:0.7});
  const motorM  = paint(0x3e5363);
  const wood    = paint(0x6f5c45);
  const white   = paint(0xeeeeea);
  const truckM  = paint(0xf1f1ee);
  const plant   = paint(0x6b7642);
  const yellow  = M(0xd8b02a, {roughness:0.6});
  const black   = mats.rubber;
  const red     = mats.red;
  const steel   = mats.steel;
  const dark    = mats.dark;
  const glass   = mats.glass;
  const lamp    = mats.lamp;

  // ---------- helpers ----------
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const UP = V(0,1,0);
  function orient(m, a, b){
    const d = V(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    m.position.set((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return L;
  }
  const len3 = (a,b) => Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
  function rod(a, b, r, mat, seg=8, p=root){ const m = add(cyl(r, r, len3(a,b), seg), mat, 0,0,0, p); orient(m, a, b); return m; }
  function bar(a, b, w, d, mat, p=root, bev=0.012){ const m = add(box(w, len3(a,b), d, bev), mat, 0,0,0, p); orient(m, a, b); return m; }
  function ball(r, mat, x,y,z, p=root){ return add(new THREE.SphereGeometry(r, 10, 7), mat, x,y,z, p); }
  // cylinder with its axis along x / z
  function cX(r, l, mat, x,y,z, seg=12, p=root, r2){ const m = add(cyl(r, r2===undefined?r:r2, l, seg), mat, x,y,z, p); m.rotation.z = PI/2; return m; }
  function cZ(r, l, mat, x,y,z, seg=12, p=root, r2){ const m = add(cyl(r, r2===undefined?r:r2, l, seg), mat, x,y,z, p); m.rotation.x = PI/2; return m; }
  function cY(r, l, mat, x,y0,z, seg=12, p=root, r2){ return add(cyl(r, r2===undefined?r:r2, l, seg), mat, x, y0+l/2, z, p); }
  // polyline pipe with elbow balls
  function run(pts, r, mat=pipeM, seg=8){
    for(let i=0;i<pts.length-1;i++) rod(pts[i], pts[i+1], r, mat, seg);
    for(let i=1;i<pts.length-1;i++) ball(r*1.25, mat, ...pts[i]);
  }
  // ring of bolts around an axis
  function bolts(cx, cy, cz, axis, rad, n, br, bl, mat=dark, a0=0){
    for(let i=0;i<n;i++){
      const a = a0 + i/n*PI*2, u = Math.cos(a)*rad, v = Math.sin(a)*rad;
      if(axis==='x') cX(br, bl, mat, cx, cy+u, cz+v, 6);
      else if(axis==='z') cZ(br, bl, mat, cx+u, cy+v, cz, 6);
      else add(cyl(br, br, bl, 6), mat, cx+u, cy, cz+v);
    }
  }
  // gate valve in a pipe running along axis ('x','z' or 'y'), centred at (x,y,z), pipe radius r
  function valve(x, y, z, axis, r, wheel=red){
    const s = r*2.2;
    if(axis==='x'){ add(box(s*1.3, s, s, 0.01), pipeM, x,y,z); cX(r*1.8, 0.04, pipeM, x-s*0.68, y, z, 10); cX(r*1.8, 0.04, pipeM, x+s*0.68, y, z, 10); }
    else if(axis==='z'){ add(box(s, s, s*1.3, 0.01), pipeM, x,y,z); cZ(r*1.8, 0.04, pipeM, x, y, z-s*0.68, 10); cZ(r*1.8, 0.04, pipeM, x, y, z+s*0.68, 10); }
    else { add(box(s, s*1.3, s, 0.01), pipeM, x,y,z); cY(r*1.8, 0.04, pipeM, x, y-s*0.68-0.02, z, 10); cY(r*1.8, 0.04, pipeM, x, y+s*0.68-0.02, z, 10); }
    { const fr = r*1.45, n = 4;
      for(const e of [-1,1]) for(let k=0;k<n;k++){ const a = k/n*PI*2+PI/4, u = Math.cos(a)*fr, v = Math.sin(a)*fr;
        if(axis==='x') cX(r*0.16, 0.07, dark, x+e*s*0.68, y+u, z+v, 5);
        else if(axis==='z') cZ(r*0.16, 0.07, dark, x+u, y+v, z+e*s*0.68, 5);
        else add(cyl(r*0.16, r*0.16, 0.07, 5), dark, x+u, y+e*s*0.68, z+v); } }
    if(axis==='y'){
      cX(r*0.7, s*1.6, pipeM, x+s*1.2, y, z, 8);
      const w = add(new THREE.TorusGeometry(r*1.9, r*0.22, 5, 14), wheel, x+s*2.0, y, z); w.rotation.y = PI/2;
    } else {
      cY(r*0.7, s*1.5, pipeM, x, y+s*0.5, z, 8);
      cY(r*0.18, s*0.6, steel, x, y+s*2.0, z, 6);
      const w = add(new THREE.TorusGeometry(r*1.9, r*0.22, 5, 14), wheel, x, y+s*2.05, z); w.rotation.x = PI/2;
      rod([x-r*1.9, y+s*2.05, z], [x+r*1.9, y+s*2.05, z], r*0.15, wheel, 4);
    }
  }

  // =====================================================================
  // 1. LOT: caliche pad with a cattle-guard pit at the front entrance
  // =====================================================================
  const GZ0 = 3.0, GZ1 = 7.4, GX0 = 10.4;            // cattle guard opening
  add(box(22.4, PAD, 18, 0.02), caliche, -0.8, PAD/2, 0);
  add(box(1.6, PAD, GZ0+9, 0.02), caliche, 11.2, PAD/2, (GZ0-9)/2);
  add(box(1.6, PAD, 9-GZ1, 0.02), caliche, 11.2, PAD/2, (GZ1+9)/2);
  add(box(1.6, 0.04, GZ1-GZ0, 0.01), dark, 11.2, 0.02, (GZ0+GZ1)/2);   // pit floor
  // lease road strip (slightly darker, packed caliche) from the guard to the truck
  add(box(9.6, 0.02, 4.0, 0.005), roadM, 5.6, PAD+0.01, 5.2);
  for(const tz of [4.05, 4.75, 5.65, 6.35]) add(box(9.2, 0.012, 0.3, 0.004), paint(0xab9a78), 5.6, PAD+0.026, tz);

  // =====================================================================
  // 2. PUMPJACK (conventional beam pump), centre plane z = PZ
  // =====================================================================
  const PZ = -4.3;
  const PIV = [1.5, 4.85];          // saddle bearing (beam pivot)
  const HR = 3.65;                  // horse-head arc radius → wellhead x
  const WX = PIV[0] + HR;           // 5.15
  const SHAFT = [-2.1, 2.15];       // crankshaft
  const CA = 200*PI/180;            // crank angle (pin direction)
  const PIN = [SHAFT[0]+Math.cos(CA), SHAFT[1]+Math.sin(CA)];
  const BEAMY = 5.15, BEAMH = 0.55;
  const EQX = -2.15, EQY = 4.55;

  // concrete foundation + steel skid base
  add(box(8.4, 0.12, 2.3, 0.03), conc, -0.55, PAD+0.06, PZ);
  const SKY0 = PAD+0.12, SKY1 = SKY0+0.5;
  for(const s of [-1,1]){
    const z = PZ + s*0.75;
    add(box(7.9, 0.42, 0.05, 0.005), pj, -0.55, (SKY0+SKY1)/2, z);
    add(box(7.9, 0.04, 0.32, 0.005), pj, -0.55, SKY0+0.02, z);
    add(box(7.9, 0.04, 0.32, 0.005), pj, -0.55, SKY1-0.02, z);
    for(let x=-4.2; x<3.3; x+=1.3) bolts(x, SKY0+0.02, z, 'y', 0.11, 2, 0.025, 0.08, dark, PI/2);
  }
  for(const x of [-4.35, -2.95, -1.25, 0.55, 2.1, 3.2]) add(box(0.22, 0.4, 1.55, 0.01), pj, x, SKY0+0.25, PZ);

  // gear reducer sub-base and gearbox
  add(box(1.9, 0.48, 1.25, 0.02), pj, -2.1, SKY1+0.24, PZ);
  const GB0 = SKY1+0.48;           // 1.25
  const gbProf = [[-3.1,GB0],[-1.12,GB0],[-1.12,1.95],[-1.32,2.48],[-1.7,2.76],[-2.1,2.83],[-2.5,2.76],[-2.88,2.48],[-3.1,2.05]];
  extrude(gbProf, 1.0, pj, PZ, root, 0.04);
  add(box(2.1, 0.07, 1.12, 0.01), pjD, -2.1, 1.95, PZ);                 // split-line flange
  for(let i=0;i<7;i++) for(const s of [-1,1]) add(cyl(0.025,0.025,0.1,6), dark, -3.0+i*0.3, 2.0, PZ+s*0.53);
  // crankshaft + bearing caps
  cZ(0.12, 1.9, steel, SHAFT[0], SHAFT[1], PZ, 12);
  for(const s of [-1,1]){ cZ(0.23, 0.08, pjD, SHAFT[0], SHAFT[1], PZ+s*0.53, 14); bolts(SHAFT[0], SHAFT[1], PZ+s*0.57, 'z', 0.17, 6, 0.022, 0.05); }
  // input shaft + brake drum
  const INP = [-2.85, 1.62];
  cZ(0.07, 2.1, steel, INP[0], INP[1], PZ+0.2, 10);
  cZ(0.2, 0.08, pjD, INP[0], INP[1], PZ+0.53, 14);
  cZ(0.2, 0.08, pjD, INP[0], INP[1], PZ-0.53, 14);
  cZ(0.33, 0.16, dark, INP[0], INP[1], PZ-0.75, 18);                     // brake drum
  // crank arms with counterweights
  for(const s of [-1,1]){
    const g = group(SHAFT[0], SHAFT[1], PZ + s*0.78); g.rotation.z = CA;
    extrude([[1.18,-0.15],[1.18,0.15],[0.25,0.26],[-0.6,0.3],[-1.7,0.3],[-1.7,-0.3],[-0.6,-0.3],[0.25,-0.26]], 0.14, pj, 0, g, 0.03);
    cZ(0.27, 0.2, pjD, 0, 0, 0, 16, g);
    cZ(0.1, 0.42, steel, 1.0, 0, s*0.12, 10, g);                         // wrist pin
    for(const f of [-1,1]){
      const w = extrude([[-0.82,-0.42],[-0.82,0.42],[-1.2,0.5],[-1.62,0.46],[-1.75,0.3],[-1.75,-0.3],[-1.62,-0.46],[-1.2,-0.5]], 0.14, pjD, f*0.14, g, 0.035);
      cZ(0.05, 0.36, steel, -1.25, 0, 0, 8, g);
      add(box(0.1, 0.55, 0.03, 0.005), dark, -1.0, 0, f*0.215, g);       // weight adjuster rack
    }
  }
  // pitman arms + equalizer
  for(const s of [-1,1]){
    const z = PZ + s*0.96;
    const a = [PIN[0], PIN[1], z], b = [EQX, EQY, z];
    bar(a, b, 0.15, 0.1, pj);
    add(box(0.3, 0.3, 0.16, 0.02), pjD, PIN[0], PIN[1], z);                // wrist-pin bearing
    add(box(0.26, 0.26, 0.16, 0.02), pjD, EQX, EQY, z);
  }
  add(box(0.28, 0.24, 2.12, 0.02), pj, EQX, EQY, PZ);                      // equalizer
  add(box(0.4, 0.2, 0.5, 0.02), pjD, EQX, (EQY+BEAMY-BEAMH/2)/2+0.05, PZ); // tail bearing
  // walking beam (I-beam)
  const BX0 = -2.45, BX1 = 3.7, BL = BX1-BX0, BC = (BX0+BX1)/2;
  add(box(BL, BEAMH-0.08, 0.06, 0.005), pj, BC, BEAMY, PZ);
  add(box(BL, 0.045, 0.42, 0.008), pj, BC, BEAMY+BEAMH/2-0.022, PZ);
  add(box(BL, 0.045, 0.42, 0.008), pj, BC, BEAMY-BEAMH/2+0.022, PZ);
  for(let x=BX0+0.3; x<BX1-0.1; x+=0.75) add(box(0.04, BEAMH-0.1, 0.38, 0.004), pj, x, BEAMY, PZ);   // web stiffeners
  // horse head (arc centred on the saddle bearing)
  {
    const pts = [[3.4, BEAMY+BEAMH/2+0.05]];
    for(let i=0;i<=12;i++){ const a = (20 - i*40/12)*PI/180; pts.push([PIV[0]+HR*Math.cos(a), PIV[1]+HR*Math.sin(a)]); }
    pts.push([4.2, 3.62], [3.75, 3.95], [3.4, 4.55]);
    extrude(pts, 0.64, pj, PZ, root, 0.03);
    // face plate (grooved wire-rope face)
    const fp = add(new THREE.CylinderGeometry(HR+0.02, HR+0.02, 0.7, 40, 1, true, PI/2-20*PI/180, 40*PI/180), pjD, PIV[0], PIV[1], PZ);
    fp.rotation.x = PI/2; fp.material = paint(0x62676b, {side:THREE.DoubleSide});
    for(const s of [-1,1]){
      add(box(0.9, 0.05, 0.02, 0.004), pjD, 4.15, 4.85, PZ+s*0.33);
      add(box(0.05, 1.6, 0.02, 0.004), pjD, 3.9, 4.75, PZ+s*0.33);
    }
  }
  // Samson post
  const ST = 4.56;
  for(const s of [-1,1]) bar([3.15, SKY1, PZ+s*0.72], [1.62, ST, PZ+s*0.2], 0.17, 0.17, pj);
  bar([-0.15, SKY1, PZ], [1.36, ST, PZ], 0.17, 0.17, pj);
  add(box(0.7, 0.1, 0.62, 0.02), pjD, 1.5, ST+0.04, PZ);
  add(box(0.5, 0.2, 0.62, 0.02), pjD, 1.5, ST+0.18, PZ);                    // saddle bearing housing
  cZ(0.09, 0.78, steel, PIV[0], ST+0.18, PZ, 10);
  for(const s of [-1,1]) cZ(0.14, 0.05, pjD, PIV[0], ST+0.18, PZ+s*0.33, 12);
  // Samson post bracing
  for(const t of [0.3, 0.62]){
    const y = SKY1 + (ST-SKY1)*t, x = 3.15 + (1.62-3.15)*t, w = 0.72 + (0.2-0.72)*t;
    bar([x, y, PZ-w], [x, y, PZ+w], 0.08, 0.08, pj);
  }

  // prime mover: electric motor on slide base
  const MX = -4.05, MY = 1.22, MZ = PZ+0.2;
  add(box(1.0, 0.1, 0.95, 0.01), pjD, MX, SKY1+0.05, MZ);
  for(const s of [-1,1]) add(box(0.9, 0.06, 0.08, 0.005), steel, MX, SKY1+0.13, MZ+s*0.35);
  cZ(0.33, 0.62, motorM, MX, MY, MZ, 18);
  for(let i=0;i<5;i++) cZ(0.345, 0.03, motorM, MX, MY, MZ-0.24+i*0.12, 18);
  cZ(0.3, 0.1, motorM, MX, MY, MZ-0.36, 18);
  cZ(0.29, 0.1, motorM, MX, MY, MZ+0.36, 18);
  for(const s of [-1,1]) add(box(0.18, 0.18, 0.5, 0.01), motorM, MX+s*0.22, MY-0.25, MZ);
  add(box(0.24, 0.16, 0.2, 0.01), motorM, MX, MY+0.38, MZ+0.05);           // terminal box
  cZ(0.045, 0.55, steel, MX, MY, MZ+0.55, 8);
  // belt guard (around motor and gearbox sheaves)
  {
    const c1 = [MX, MY, 0.4], c2 = [INP[0], INP[1], 0.66], pts = [];
    const ang = Math.atan2(c2[1]-c1[1], c2[0]-c1[0]);
    for(let i=0;i<=8;i++){ const a = ang+PI/2 + i/8*PI; pts.push([c1[0]+Math.cos(a)*c1[2], c1[1]+Math.sin(a)*c1[2]]); }
    for(let i=0;i<=8;i++){ const a = ang-PI/2 + i/8*PI; pts.push([c2[0]+Math.cos(a)*c2[2], c2[1]+Math.sin(a)*c2[2]]); }
    extrude(pts, 0.3, pjD, PZ+1.02, root, 0.03);
    cZ(0.06, 0.12, steel, INP[0], INP[1], PZ+1.2, 8);
    bar([INP[0], 1.1, PZ+1.0], [INP[0], SKY1, PZ+0.78], 0.06, 0.06, pjD);   // guard stay
  }

  // =====================================================================
  // 3. WELLHEAD (rod-pump "Christmas tree")
  // =====================================================================
  add(box(1.6, 0.1, 1.6, 0.02), conc, WX, PAD+0.05, PZ);
  const WB = PAD+0.1;
  cY(0.26, 0.3, steel, WX, WB, PZ, 16);
  cY(0.36, 0.07, steel, WX, WB+0.3, PZ, 16); bolts(WX, WB+0.335, PZ, 'y', 0.31, 8, 0.025, 0.11);
  cY(0.2, 0.25, steel, WX, WB+0.37, PZ, 14);
  cY(0.29, 0.06, steel, WX, WB+0.62, PZ, 14); bolts(WX, WB+0.65, PZ, 'y', 0.24, 8, 0.022, 0.1);
  for(const s of [-1,1]){ cZ(0.06, 0.35, steel, WX, WB+0.18, PZ+s*0.42, 8); cZ(0.1, 0.08, steel, WX, WB+0.18, PZ+s*0.6, 10); }   // casing valves outlets
  cY(0.085, (WB+1.3)-WB-0.68, steel, WX, WB+0.68, PZ, 10);
  valve(WX, WB+0.95, PZ, 'y', 0.09);                                  // master valve
  const TEEY = WB+1.3;
  add(box(0.26, 0.26, 0.26, 0.02), steel, WX, TEEY, PZ);              // pumping tee
  cY(0.08, 0.3, steel, WX, TEEY+0.12, PZ, 10);
  cY(0.12, 0.2, dark, WX, TEEY+0.38, PZ, 12);                         // stuffing box
  cY(0.09, 0.08, dark, WX, TEEY+0.58, PZ, 12);
  const CBY = 2.55;                                                   // carrier bar height
  cY(0.028, CBY+0.35-(TEEY+0.6), galv, WX, TEEY+0.6, PZ, 8);          // polished rod
  add(box(0.2, 0.09, 0.52, 0.01), pjD, WX+0.02, CBY, PZ);                 // carrier bar
  add(box(0.16, 0.12, 0.16, 0.01), dark, WX, CBY+0.1, PZ);            // rod clamp
  for(const s of [-1,1]){
    rod([WX+0.04, CBY, PZ+s*0.19], [WX+0.04, PIV[1], PZ+s*0.19], 0.022, dark, 6);
    const t = add(new THREE.TorusGeometry(HR+0.04, 0.022, 4, 16, 18*PI/180), dark, PIV[0], PIV[1], PZ+s*0.19);
  }
  // flowline out of the tee: wing valve, down, across to the separator
  const FY = 0.6, FZ = -2.3;
  run([[WX, TEEY, PZ+0.13], [WX, TEEY, PZ+0.95], [WX, FY, PZ+0.95], [WX, FY, FZ], [-1.25, FY, FZ], [-1.25, 1.5, FZ], [-1.25, 1.5, -0.4], [-1.64, 1.5, -0.4]], 0.07);
  valve(WX, TEEY, PZ+0.55, 'z', 0.07);
  cZ(0.05, 0.25, steel, WX, TEEY, PZ-0.25, 8);
  valve(WX, TEEY, PZ-0.45, 'z', 0.05);

  // =====================================================================
  // 4. TANK BATTERY: three 400 bbl tanks on a gravel berm, catwalk + stairs
  // =====================================================================
  const TX = -8.3, TZS = [-4.2, 0, 4.2], TR = 1.83, TB = PAD+0.1, TH = 6.1, TT = TB+TH;
  // berm (trapezoid gravel wall, mitred corners)
  {
    const o = [-11.3, -5.3, -7.0, 7.0], i = [-10.6, -6.0, -6.3, 6.3], h = PAD+0.55;
    const mid = (a,b,t) => a+(b-a)*t;
    const top = (p) => p; // helper
    const sides = [
      [[o[1],o[2]],[o[1],o[3]],[i[1],i[3]],[i[1],i[2]]],
      [[o[0],o[3]],[o[0],o[2]],[i[0],i[2]],[i[0],i[3]]],
      [[o[0],o[2]],[o[1],o[2]],[i[1],i[2]],[i[0],i[2]]],
      [[o[1],o[3]],[o[0],o[3]],[i[0],i[3]],[i[1],i[3]]],
    ];
    for(const q of sides){
      const tp = [[mid(q[0][0],q[3][0],0.35), mid(q[0][1],q[3][1],0.35)], [mid(q[1][0],q[2][0],0.35), mid(q[1][1],q[2][1],0.35)],
                  [mid(q[1][0],q[2][0],0.65), mid(q[1][1],q[2][1],0.65)], [mid(q[0][0],q[3][0],0.65), mid(q[0][1],q[3][1],0.65)]];
      frustum(q, tp, PAD-0.02, h, gravel);
    }
  }
  const tanks = [];
  TZS.forEach((tz, ti) => {
    const g = group(TX, 0, tz); tanks.push(g);
    cY(TR+0.1, 0.1, gravel, 0, PAD, 0, 28, g);                          // ring base
    cY(TR, TH, tankM, 0, TB, 0, 32, g);
    for(const y of [1.77, 3.3, 4.82]) cY(TR+0.012, 0.035, tankM, 0, TB+y, 0, 32, g);   // shell seams
    cY(TR+0.04, 0.09, tankM, 0, TT-0.09, 0, 32, g);                      // top angle
    add(cyl(0.35, TR+0.02, 0.22, 32), tankM, 0, TT+0.11, 0, g);          // cone roof
    // team band: segmented ring near the top
    for(let k=0;k<10;k++) add(new THREE.CylinderGeometry(TR+0.02, TR+0.02, 0.42, 6, 1, false, k/10*PI*2+0.06, PI*2/10-0.12), team, 0, TB+5.35, 0, g);
  });

  // catwalk across the tank roofs + landing + stairs
  const CWX = TX+1.0, CWY = TT+0.2, CW = 0.9, CZ0 = -6.0, CZ1 = 7.45;
  add(box(CW, 0.06, CZ1-CZ0, 0.01), galv, CWX, CWY, (CZ0+CZ1)/2);
  for(const tz of TZS) for(const dz of [-0.9, 0.9]) for(const dx of [-0.35, 0.35]){
    const x = CWX+dx-TX, r = Math.hypot(x, dz), ry = TT + 0.22*(1-(r-0.35)/(TR-0.33));
    add(box(0.08, CWY-ry, 0.08, 0.005), galv, CWX+dx, (CWY+ry)/2 - 0.01, tz+dz);
  }
  const SZ0 = 6.6, SZ1 = 7.4, SZM = (SZ0+SZ1)/2;
  for(const dx of [-0.4, 0.4]) add(box(0.1, CWY, 0.1, 0.01), galv, CWX+dx, CWY/2, 7.35);   // landing legs
  // stairs down toward the front (+x)
  const SX0 = CWX+CW/2, SX1 = -0.7;
  for(const z of [SZ0, SZ1]) bar([SX0, CWY, z], [SX1, PAD, z], 0.04, 0.22, galv);
  const nSt = 30;
  for(let k=1;k<nSt;k++){ const t = k/nSt; add(box(0.22, 0.035, SZ1-SZ0-0.04, 0.005), galv, SX0+(SX1-SX0)*t, CWY+(PAD-CWY)*t, SZM); }
  for(const t of [0.35, 0.7]) for(const z of [SZ0, SZ1]){ const x = SX0+(SX1-SX0)*t, y = CWY+(PAD-CWY)*t; add(box(0.08, y-PAD, 0.08, 0.005), galv, x, (y+PAD)/2, z); }

  // =====================================================================
  // 5. PRODUCTION SKID: vertical separator + heater-treater
  // =====================================================================
  const VX = -2.1, SEPZ = -0.4, HTZ = 2.5;
  add(box(2.4, 0.18, 5.0, 0.02), pjD, VX, PAD+0.09, 1.2);
  // separator
  {
    const r = 0.42, y0 = 1.0, h = 2.6;
    for(let k=0;k<4;k++){ const a = k*PI/2+PI/4; bar([VX+Math.cos(a)*0.5, PAD+0.18, SEPZ+Math.sin(a)*0.5], [VX+Math.cos(a)*0.36, y0+0.2, SEPZ+Math.sin(a)*0.36], 0.08, 0.08, pjD); }
    cY(r, h, vesM, VX, y0, SEPZ, 20);
    add(new THREE.SphereGeometry(r, 20, 8, 0, PI*2, 0, PI/2), vesM, VX, y0+h, SEPZ);
    add(new THREE.SphereGeometry(r, 20, 8, 0, PI*2, PI/2, PI/2), vesM, VX, y0, SEPZ);
  }
  // heater-treater
  {
    const r = 0.78, y0 = 0.75, h = 5.0;
    cY(r+0.03, y0-PAD-0.18+0.05, pjD, VX, PAD+0.18, HTZ, 24);            // skirt
    cY(r, h, vesM, VX, y0, HTZ, 28);
    add(new THREE.SphereGeometry(r, 28, 8, 0, PI*2, 0, PI/2), vesM, VX, y0+h, HTZ);
    for(const y of [1.6, 2.8, 4.0, 5.1]) cY(r+0.012, 0.03, vesM, VX, y, HTZ, 28);
    // fire tube burner box + stack
    add(box(0.6, 0.6, 0.7, 0.03), pjD, VX+r+0.25, 1.3, HTZ);
    cY(0.16, 7.4-1.0, pjD, VX+r+0.25, 1.6, HTZ+0.35, 12);
    cY(0.24, 0.1, pjD, VX+r+0.25, 7.0, HTZ+0.35, 12);
  }

  // =====================================================================
  // 8. PIPE FENCE + CATTLE GUARD
  // =====================================================================
  const FX0 = -11.75, FX1 = 11.75, FZ0 = -8.75, FZ1 = 8.75, FH = 1.25;
  function fenceLine(a, b, step){
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.round(L/step));
    const P = [];
    for(let k=0;k<=n;k++){ const t = k/n; P.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]); }
    for(const [x,z] of P){ cY(0.055, FH, steel, x, PAD, z, 8); add(new THREE.SphereGeometry(0.065, 8, 5, 0, PI*2, 0, PI/2), steel, x, PAD+FH, z); }
    for(let k=0;k<n;k++) for(const y of [FH, FH*0.72, FH*0.46, FH*0.2]) rod([P[k][0], PAD+y, P[k][1]], [P[k+1][0], PAD+y, P[k+1][1]], y===FH ? 0.042 : 0.018, steel, y===FH ? 6 : 4);
  }
  fenceLine([FX1, FZ0], [FX1, GZ0-0.1], 2.2);
  fenceLine([FX1, GZ1+0.1], [FX1, FZ1], 2.2);
  fenceLine([FX1, FZ1], [FX0, FZ1], 2.2);
  fenceLine([FX0, FZ1], [FX0, FZ0], 2.2);
  fenceLine([FX0, FZ0], [FX1, FZ0], 2.2);
  // cattle guard: pipe bars across the road over the pit
  for(const z of [GZ0+0.08, GZ1-0.08]) add(box(1.6, 0.3, 0.16, 0.02), conc, 11.2, 0.15, z);
  for(let k=0;k<7;k++) cZ(0.055, GZ1-GZ0, steel, GX0+0.15+k*0.215, PAD+0.01, (GZ0+GZ1)/2, 8);
  for(const z of [4.2, 5.2, 6.2]) add(box(1.5, 0.12, 0.1, 0.01), steel, 11.2, 0.1, z);

  // =====================================================================
  // 9. PUMPJACK DETAIL: ladder, crank guards, brake, markings, controller
  // =====================================================================
  {
    // ladder up the Samson post rear leg
    const a0 = [-0.42, SKY1], a1 = [1.12, ST-0.06];
    for(const s of [-1,1]) rod([a0[0], a0[1], PZ+s*0.2], [a1[0], a1[1], PZ+s*0.2], 0.025, galv, 6);
    const n = 13;
    for(let k=1;k<=n;k++){ const t = k/(n+1), x = a0[0]+(a1[0]-a0[0])*t, y = a0[1]+(a1[1]-a0[1])*t; rod([x, y, PZ-0.2], [x, y, PZ+0.2], 0.016, galv, 5); }
    for(const t of [0.25, 0.6, 0.92]){ const x = a0[0]+(a1[0]-a0[0])*t, y = a0[1]+(a1[1]-a0[1])*t; bar([x, y, PZ], [x+0.32, y-0.02, PZ], 0.05, 0.05, galv); }
    // team bands: horse head sides and walking beam web (segmented)
    for(const s of [-1,1]){
      add(box(0.62, 0.34, 0.02, 0.004), team, 3.85, 5.05, PZ+s*0.33);
      add(box(0.5, 0.34, 0.02, 0.004), team, 4.6, 5.05, PZ+s*0.33);
      for(let x=BX0+0.3; x<BX1-0.8; x+=0.75) add(box(0.6, 0.2, 0.02, 0.004), team, x+0.375, BEAMY, PZ+s*0.04);
    }
    // horse head latch pins + lifting eye
    for(const s of [-1,1]) cZ(0.07, 0.05, dark, 3.55, BEAMY, PZ+s*0.34, 8);
    add(new THREE.TorusGeometry(0.08, 0.025, 5, 10), dark, 3.9, BEAMY+BEAMH/2+0.12, PZ);
    // saddle + tail bearing bolts
    for(const s of [-1,1]) for(const dx of [-0.17, 0.17]){ cY(0.025, 0.12, dark, PIV[0]+dx, BEAMY+BEAMH/2-0.02, PZ+s*0.16, 6); cY(0.025, 0.12, dark, EQX+dx*0.8, BEAMY+BEAMH/2-0.02, PZ+s*0.16, 6); }
    // crank guards (pipe frame with rod pickets) on both sides
    for(const s of [-1,1]){
      const z = PZ + s*1.5, xs = [-4.45, -3.2, -1.95, -0.7], H = 1.55;
      for(const x of xs){ cY(0.04, H, steel, x, PAD, z, 8); add(box(0.16, 0.02, 0.16, 0.004), steel, x, PAD+0.01, z); }
      for(const y of [0.12, H*0.55, H]) rod([xs[0], PAD+y, z], [xs[3], PAD+y, z], 0.028, steel, 6);
      for(let x=xs[0]+0.16; x<xs[3]-0.05; x+=0.16) if(xs.every(p => Math.abs(p-x) > 0.06)) rod([x, PAD+0.12, z], [x, PAD+H, z], 0.011, steel, 4);
      for(const x of [xs[0], xs[3]]) rod([x, PAD+H*0.55, z], [x, PAD+H*0.55, PZ+s*0.95], 0.025, steel, 6);
    }
    // brake: band, lever on the gearbox, linkage rod to a hand lever at the back
    const bz = PZ-0.9;
    add(new THREE.TorusGeometry(0.34, 0.03, 5, 18), steel, INP[0], INP[1], PZ-0.75);
    bar([INP[0]+0.05, INP[1]+0.3, bz], [INP[0]-0.05, 2.25, bz], 0.06, 0.05, pjD);
    rod([INP[0]-0.05, 2.2, bz], [-4.38, 1.55, bz], 0.018, steel, 5);
    add(box(0.12, 0.3, 0.12, 0.01), pjD, -4.38, SKY1+0.15, bz);
    bar([-4.38, SKY1+0.25, bz], [-4.5, 1.85, bz], 0.05, 0.05, pjD);
    add(box(0.07, 0.18, 0.07, 0.008), black, -4.51, 1.9, bz);
    bar([INP[0], INP[1]+0.2, PZ-0.55], [INP[0], INP[1]+0.2, bz], 0.05, 0.05, pjD);
    // grease fittings / oil fill + sight on the gearbox, nameplate
    cY(0.04, 0.14, dark, -2.6, 2.7, PZ, 6); cY(0.06, 0.04, dark, -2.6, 2.84, PZ, 8);
    add(box(0.32, 0.18, 0.015, 0.003), galv, -2.75, 1.55, PZ+0.51);
    cZ(0.05, 0.04, glass, -1.5, 1.45, PZ+0.51, 8);
    // drain plug + breather
    cX(0.04, 0.12, dark, -1.08, 1.35, PZ, 6);
    // pump-off controller panel on a two-post stand
    const cx = -3.6, cz = -6.35;
    for(const dx of [-0.25, 0.25]){ add(box(0.06, 1.85, 0.06, 0.005), steel, cx+dx, PAD+0.925, cz); add(box(0.18, 0.02, 0.18, 0.004), steel, cx+dx, PAD+0.01, cz); }
    for(const y of [1.0, 1.7]) add(box(0.66, 0.05, 0.05, 0.005), steel, cx, y, cz+0.05);
    add(box(0.56, 0.72, 0.28, 0.02), white, cx, 1.38, cz+0.2);
    add(box(0.5, 0.64, 0.02, 0.005), M(0xdcdcd6), cx, 1.38, cz+0.35);
    add(box(0.03, 0.2, 0.03, 0.005), dark, cx+0.22, 1.38, cz+0.37);
    add(box(0.12, 0.08, 0.02, 0.003), glass, cx-0.1, 1.55, cz+0.37);
    add(box(0.8, 0.04, 0.55, 0.01), galv, cx, 1.9, cz+0.12);                           // sun shield
    cY(0.012, 0.6, dark, cx+0.3, 1.92, cz+0.1, 5); cY(0.03, 0.06, dark, cx+0.3, 1.9, cz+0.1, 6);
    // conduit: panel → motor, panel → power pole (laid on the pad on sleepers)
    const cr = 0.035, cy0 = PAD+0.05;
    run([[cx, 1.02, cz+0.2], [cx, cy0, cz+0.2], [-4.9, cy0, cz+0.2], [-4.9, cy0, MZ], [-4.9, 1.6, MZ], [MX-0.13, 1.6, MZ+0.05]], cr, dark, 6);
    run([[cx-0.1, 1.02, cz+0.2], [cx-0.1, cy0, cz+0.2], [cx-0.1, cy0, -7.55], [2.85, cy0, -7.55]], cr, dark, 6);
    for(let x=-3.0; x<2.6; x+=1.4) add(box(0.12, 0.06, 0.16, 0.01), conc, x, PAD+0.03, -7.55);
    add(box(0.12, 0.06, 0.16, 0.01), conc, -4.9, PAD+0.03, -5.3);
  }

  // =====================================================================
  // 10. WELLHEAD DETAIL, CHEMICAL INJECTION, WELL SIGN
  // =====================================================================
  {
    // casing-valve handwheels, tee pressure gauge, bleed valve
    for(const s of [-1,1]){ const w = add(new THREE.TorusGeometry(0.08, 0.015, 4, 10), red, WX, WB+0.18+0.17, PZ+s*0.45); w.rotation.x = PI/2; cY(0.015, 0.16, steel, WX, WB+0.18, PZ+s*0.45, 5); }
    cX(0.025, 0.22, steel, WX-0.24, TEEY, PZ, 6);
    cX(0.07, 0.04, M(0xe8e8e0), WX-0.37, TEEY, PZ, 12); cX(0.075, 0.02, dark, WX-0.35, TEEY, PZ, 12);
    // flowline check valve + pressure switch
    add(box(0.18, 0.16, 0.24, 0.01), pipeM, WX, FY, PZ+1.6);
    cY(0.02, 0.2, steel, WX, FY+0.08, PZ+1.6, 5); add(box(0.1, 0.1, 0.07, 0.01), M(0x9a2e1c), WX, FY+0.32, PZ+1.6);
    // chemical injection: poly tank on a stand, pump, solar panel, tubing to the tee
    const kx = 7.2, kz = -6.4;
    for(const dx of [-0.42, 0.42]) for(const dz of [-0.42, 0.42]) add(box(0.06, 0.6, 0.06, 0.005), steel, kx+dx, PAD+0.3, kz+dz);
    add(box(1.0, 0.06, 1.0, 0.01), steel, kx, PAD+0.63, kz);
    cY(0.38, 0.95, M(0xecebe4), kx, PAD+0.66, kz, 18);
    cY(0.12, 0.08, M(0x2a5aa0), kx, PAD+1.61, kz, 12);
    add(box(0.3, 0.25, 0.2, 0.01), M(0x2f3f4f), kx+0.3, PAD+0.79, kz+0.3);
    cY(0.04, 2.1, steel, kx-0.6, PAD, kz+0.3, 8);
    const sp = add(box(0.9, 0.04, 0.6, 0.01), M(0x1d2c44, {roughness:0.3}), kx-0.6, PAD+2.15, kz+0.3); sp.rotation.z = -0.6;
    add(box(0.94, 0.02, 0.64, 0.004), galv, kx-0.6, PAD+2.12, kz+0.3).rotation.z = -0.6;
    run([[kx+0.3, PAD+0.7, kz+0.3], [kx+0.3, PAD+0.04, kz+0.3], [WX+0.1, PAD+0.04, kz+0.3], [WX+0.1, PAD+0.04, PZ+0.3], [WX+0.1, TEEY-0.1, PZ+0.3], [WX+0.1, TEEY-0.1, PZ+0.13]], 0.012, M(0x2a5aa0), 4);
    // well sign (required lease/well ID sign): white panel with team border
    const sx = 6.5, sz = -5.5;
    for(const dz of [-0.35, 0.35]) cY(0.035, 1.5, steel, sx, PAD, sz+dz, 8);
    add(box(0.04, 0.6, 0.95, 0.01), team, sx+0.04, PAD+1.2, sz);
    add(box(0.02, 0.5, 0.85, 0.005), white, sx+0.07, PAD+1.2, sz);
    for(const y of [1.38, 1.28, 1.18, 1.08]) add(box(0.01, 0.04, 0.6, 0.003), dark, sx+0.085, PAD+y-0.02, sz);
  }

  // =====================================================================
  // 11. TANK DETAIL: hatches, vents, manways, gauges, lines
  // =====================================================================
  const roofY = r => TT + 0.22*(1 - Math.max(0, r-0.35)/(TR-0.33));
  tanks.forEach((g, ti) => {
    const tz = TZS[ti];
    // thief hatch
    const hx = 0.3, hz = 0.5, hy = roofY(Math.hypot(hx, hz));
    cY(0.2, 0.2, steel, hx, hy-0.05, hz, 14, g);
    cY(0.24, 0.05, steel, hx, hy+0.15, hz, 14, g);
    add(box(0.08, 0.08, 0.16, 0.01), dark, hx-0.24, hy+0.16, hz, g);
    rod([hx, hy+0.2, hz], [hx+0.3, hy+0.32, hz], 0.015, dark, 4, g);
    ball(0.05, dark, hx+0.3, hy+0.32, hz, g);
    // pressure/vacuum vent at the roof centre
    cY(0.08, 0.5, steel, 0, TT+0.18, 0, 10, g);
    add(box(0.26, 0.2, 0.26, 0.02), steel, 0, TT+0.75, 0, g);
    cY(0.18, 0.06, steel, 0, TT+0.85, 0, 12, g);
    cY(0.05, 0.1, steel, 0, TT+0.91, 0, 8, g);
    // vapour riser to the vapour header (behind the hatches)
    cY(0.06, 0.5, pipeM, -0.5, roofY(0.5)-0.04, 0, 8, g);
    add(box(0.12, 0.08, 0.3, 0.01), steel, -0.5, roofY(0.5)+0.02, -0.7, g); cY(0.03, 0.5, steel, -0.5, roofY(0.7)-0.04, -0.7, 6, g);
    // roof edge handrail stubs + gauge/level board on the shell
    const phi = -0.95;
    const bx = (TR+0.06)*Math.cos(phi), bz = (TR+0.06)*Math.sin(phi);
    const gb = add(box(0.04, 5.7, 0.16, 0.01), white, bx, TB+3.0, bz, g); gb.rotation.y = -phi;
    for(let k=0;k<12;k++){ const m = add(box(0.045, 0.02, 0.1, 0.003), dark, bx, TB+0.4+k*0.48, bz, g); m.rotation.y = -phi; }
    const gp = add(box(0.2, 0.14, 0.2, 0.01), steel, (TR+0.08)*Math.cos(phi), TT+0.05, (TR+0.08)*Math.sin(phi), g); gp.rotation.y = -phi;
    const ind = add(box(0.06, 0.12, 0.2, 0.01), red, (TR+0.1)*Math.cos(phi), TB+3.4-ti*0.9, (TR+0.1)*Math.sin(phi), g); ind.rotation.y = -phi;
    // manway on the rear shell, bolted cover + davit
    const my = TB+0.85;
    cX(0.43, 0.1, tankM, -TR-0.01, my, 0, 20, g);
    cX(0.38, 0.06, tankM, -TR-0.08, my, 0, 20, g);
    for(let k=0;k<16;k++){ const a = k/16*PI*2; cX(0.025, 0.08, dark, -TR-0.1, my+Math.cos(a)*0.405, Math.sin(a)*0.405, 6, g); }
    cY(0.035, 1.0, steel, -TR-0.06, my-0.15, -0.55, 6, g);
    rod([-TR-0.06, my+0.8, -0.55], [-TR-0.12, my+0.8, 0], 0.03, steel, 6, g);
    add(box(0.05, 0.12, 0.18, 0.01), steel, -TR-0.03, my+0.3, -0.55, g);
    // drain valve at the bottom rear
    run([[-TR*Math.cos(0.5)+0.05, TB+0.22, -TR*Math.sin(0.5)], [-TR*Math.cos(0.5)-0.35, TB+0.22, -TR*Math.sin(0.5)-0.05]].map(p => [p[0]+TX, p[1], p[2]+tz]), 0.05);
    valve(TX-TR*Math.cos(0.5)-0.25, TB+0.22, tz-TR*Math.sin(0.5)-0.04, 'x', 0.05);
    // inlet nozzle to the header on the front
    cX(0.065, 2.2-TR+0.05, pipeM, (TR+2.2)/2-0.03, 1.0, 0, 10, g);
    cX(0.12, 0.04, pipeM, TR+0.06, 1.0, 0, 12, g); cX(0.12, 0.04, pipeM, TR+0.1, 1.0, 0, 12, g);
    rod([TR+0.08, 1.0, 0], [TR+0.08, 1.25, 0.1], 0.015, red, 4, g);
    // tie-down anchor clips
    for(let k=0;k<8;k++){ const a = k/8*PI*2+0.2, cxk = Math.cos(a)*(TR+0.07), czk = Math.sin(a)*(TR+0.07); const m = add(box(0.14, 0.3, 0.1, 0.01), steel, cxk, TB+0.12, czk, g); m.rotation.y = -a; }
    // nameplate
    const np = add(box(0.02, 0.22, 0.34, 0.004), galv, -(TR+0.01)*Math.cos(0.6), TB+1.7, -(TR+0.01)*Math.sin(0.6), g); np.rotation.y = 0.6;
    // overflow / equaliser line to the next tank, near the top on the rear side
    if(ti < 2){
      const zA = tz + Math.sqrt(TR*TR-1), zB = tz + 4.2 - Math.sqrt(TR*TR-1), y = TB+5.85;
      rod([TX-1.0, y, zA-0.05], [TX-1.0, y, zB+0.05], 0.08, pipeM, 10);
      valve(TX-1.0, y, (zA+zB)/2, 'z', 0.08);
    }
  });
  // vapour header along the roofs, down beside tank 3, to the combustor
  {
    const vx = TX-0.5, vy = TT+0.46;
    run([[vx, vy, -4.5], [vx, vy, 6.25], [vx, 1.3, 6.25], [-4.6, 1.3, 6.25], [-4.6, 1.3, 5.55]], 0.06);
    for(const x of [-6.7, -4.9]){ cY(0.035, 1.2-PAD, steel, x, PAD, 6.25, 6); add(box(0.2, 0.05, 0.16, 0.005), steel, x, 1.21, 6.25); add(box(0.16, 0.02, 0.16, 0.004), steel, x, PAD+0.01, 6.25); }
    for(const tz of TZS) add(box(0.12, 0.04, 0.12, 0.005), steel, vx, vy-0.08, tz-0.7);
  }
  // header pipe inside the berm, fed from the treater
  {
    const hx = TX+2.2, hy = 1.0;
    run([[hx, hy, -4.4], [hx, hy, 4.4]], 0.065);
    for(const z of [-4.4, 4.4]) cZ(0.09, 0.04, pipeM, hx, hy, z+(z<0?-0.02:0.02), 10);
    for(const z of [-2.1, 2.1]){ cY(0.035, hy-PAD-0.06, steel, hx, PAD, z, 6); add(box(0.14, 0.04, 0.2, 0.005), steel, hx, hy-0.07, z); }
    valve(hx, hy, 1.2, 'z', 0.065);
    valve(hx, hy, -1.2, 'z', 0.065);
    // treater oil outlet → over the berm → header
    run([[VX-0.78, 1.0, HTZ], [hx, 1.0, HTZ]], 0.065);
    valve(-3.6, 1.0, HTZ, 'x', 0.065);
    for(const x of [-4.6]){ cY(0.035, 1.0-PAD-0.06, steel, x, PAD, HTZ, 6); add(box(0.2, 0.04, 0.14, 0.005), steel, x, 0.93, HTZ); add(box(0.16, 0.02, 0.16, 0.004), steel, x, PAD+0.01, HTZ); }
    // load line from the middle tank over the berm to a truck load-out stand
    const lz = -1.7;
    run([[TX+TR*Math.cos(-0.39)-0.03, 0.6, TR*Math.sin(-0.39)], [TX+2.0, 0.6, lz], [-5.6, 1.05, lz], [-4.7, 1.05, lz], [-4.7, 0.9, lz]], 0.065);
    cY(0.04, 0.9-PAD, steel, -4.7, PAD, lz-0.15, 6);
    valve(-4.7, 0.78, lz, 'y', 0.065);
    cX(0.09, 0.22, M(0xd8a020), -4.56, 0.62, lz, 10);                          // cam-lock + cap
    cY(0.22, 0.32, black, -4.45, PAD, lz, 14);                                  // catch bucket
    add(box(0.5, 0.04, 0.5, 0.005), steel, -4.6, PAD+0.02, lz);
  }
  // step-over stile across the front berm
  {
    const sz = -3.0;
    for(let k=0;k<3;k++){ const y = PAD+0.2+k*0.2; add(box(0.28, 0.04, 0.7, 0.005), galv, -4.75-k*0.25, y, sz); add(box(0.28, 0.04, 0.7, 0.005), galv, -6.55+k*0.25, y, sz); }
    add(box(0.75, 0.05, 0.7, 0.005), galv, -5.65, PAD+0.82, sz);
    for(const dz of [-0.35, 0.35]){
      bar([-4.62, PAD, sz+dz], [-5.3, PAD+0.82, sz+dz], 0.04, 0.12, galv);
      bar([-6.68, PAD, sz+dz], [-6.0, PAD+0.82, sz+dz], 0.04, 0.12, galv);
      for(const x of [-4.7, -5.65, -6.6]){ const y = x === -5.65 ? PAD+0.85 : PAD+0.1; cY(0.022, PAD+1.85-y, galv, x, y, sz+dz, 6); }
      run([[-4.7, PAD+1.85, sz+dz], [-5.65, PAD+1.85, sz+dz], [-6.6, PAD+1.85, sz+dz]], 0.022, galv, 6);
    }
  }

  // =====================================================================
  // 12. CATWALK + STAIR RAILS AND GRATING
  // =====================================================================
  {
    const xa = CWX-CW/2, xb = CWX+CW/2, ytop = CWY+0.03, RH = 1.05;
    for(let z=CZ0+0.15; z<CZ1-0.05; z+=0.32) add(box(CW-0.04, 0.02, 0.035, 0.004), galv, CWX, ytop+0.01, z);
    for(const x of [xa+0.01, xb-0.01]) add(box(0.02, 0.1, CZ1-CZ0, 0.004), galv, x, ytop+0.05, (CZ0+CZ1)/2);
    // rear rail full length, front rail up to the stair opening
    const posts = (x, z0, z1) => {
      const n = Math.max(1, Math.round((z1-z0)/1.2));
      for(let k=0;k<=n;k++) cY(0.024, RH, galv, x, ytop, z0+(z1-z0)*k/n, 6);
      for(const h of [RH, RH*0.5]) rod([x, ytop+h, z0], [x, ytop+h, z1], 0.022, galv, 6);
    };
    posts(xa+0.03, CZ0+0.03, CZ1-0.03);
    posts(xb-0.03, CZ0+0.03, SZ0-0.05);
    // end rails
    for(const z of [CZ0+0.03, CZ1-0.03]) for(const h of [RH, RH*0.5]) rod([xa+0.03, ytop+h, z], [xb-0.03, ytop+h, z], 0.022, galv, 6);
    // landing cross-bracing
    bar([CWX-0.4, PAD+0.5, 7.35], [CWX+0.4, CWY-0.6, 7.35], 0.05, 0.05, galv);
    bar([CWX+0.4, PAD+0.5, 7.35], [CWX-0.4, CWY-0.6, 7.35], 0.05, 0.05, galv);
    for(const y of [2.2, 4.3]) rod([CWX-0.4, y, 7.35], [CWX+0.4, y, 7.35], 0.025, galv, 6);
    // stair handrails
    const L = (t) => [SX0+(SX1-SX0)*t, CWY+(PAD-CWY)*t];
    for(const z of [SZ0-0.02, SZ1+0.02]){
      const n = 7;
      for(let k=0;k<=n;k++){ const t = 0.02+k*(0.97/n), [x, y] = L(t); cY(0.022, 0.95, galv, x, y, z, 6); }
      const [xA, yA] = L(0.02), [xB, yB] = L(0.99);
      rod([xA, yA+0.95, z], [xB, yB+0.95, z], 0.022, galv, 6);
      rod([xA, yA+0.5, z], [xB, yB+0.5, z], 0.02, galv, 6);
    }
    // fire extinguisher at the foot of the stairs
    cY(0.04, 1.1, steel, -0.2, PAD, 7.95, 6);
    cY(0.09, 0.45, red, -0.2, PAD+0.45, 8.06, 10);
    cY(0.03, 0.08, dark, -0.2, PAD+0.9, 8.06, 6);
    add(box(0.12, 0.04, 0.16, 0.005), steel, -0.2, PAD+0.7, 8.0);
  }

  // =====================================================================
  // 13. PRODUCTION SKID DETAIL: separator + heater-treater fittings, gas meter run
  // =====================================================================
  {
    // skid frame rails + deck plates
    for(const dx of [-1.15, 1.15]) add(box(0.12, 0.24, 5.0, 0.01), pjD, VX+dx, PAD+0.12, 1.2);
    for(const z of [-1.25, 1.2, 3.65]) add(box(2.4, 0.22, 0.12, 0.01), pjD, VX, PAD+0.12, z);
    // separator: nozzles, gauge, relief valve, dump valve, sight glass
    const sr = 0.42, sy0 = 1.0, sh = 2.6;
    cY(0.06, 0.25, steel, VX, sy0+sh+sr-0.04, SEPZ, 8);                     // gas outlet
    run([[VX, sy0+sh+sr+0.2, SEPZ], [-0.8, sy0+sh+sr+0.2, SEPZ], [-0.8, 0.75, SEPZ], [2.0, 0.75, SEPZ], [2.0, PAD, SEPZ]], 0.06);
    valve(-0.8, 2.6, SEPZ, 'y', 0.06);
    valve(1.75, 0.75, SEPZ, 'x', 0.06, M(0xd8b02a));
    cY(0.04, 0.25, steel, VX+0.2, sy0+sh+sr-0.1, SEPZ+0.2, 6); add(box(0.12, 0.16, 0.12, 0.01), red, VX+0.2, sy0+sh+sr+0.2, SEPZ+0.2);   // relief valve
    cZ(0.03, 0.2, steel, VX, sy0+1.8, SEPZ-sr-0.08, 6); cZ(0.08, 0.03, M(0xe8e8e0), VX, sy0+1.8, SEPZ-sr-0.2, 12);                   // gauge
    for(const y of [sy0+0.5, sy0+1.4]) cX(0.03, 0.14, steel, VX+sr+0.05, y, SEPZ-0.2, 6);
    cY(0.03, 0.95, glass, VX+sr+0.12, sy0+0.45, SEPZ-0.2, 6);                                                         // sight glass
    // liquid line separator → treater with a diaphragm dump valve
    run([[VX+sr-0.02, 1.15, SEPZ], [-1.5, 1.15, SEPZ], [-1.5, 1.15, 2.0]], 0.05);
    add(box(0.16, 0.16, 0.2, 0.01), pipeM, -1.5, 1.15, 0.55);
    cY(0.03, 0.2, steel, -1.5, 1.23, 0.55, 6); cY(0.17, 0.08, M(0xc23b22), -1.5, 1.43, 0.55, 14); add(new THREE.SphereGeometry(0.17, 14, 5, 0, PI*2, 0, PI/2), M(0xc23b22), -1.5, 1.51, 0.55);
    // treater: relief valve, sight glass, thermometer, burner front with flame arrestor, stack braces, rain cap
    const hr = 0.78, hy0 = 0.75, hh = 5.0, bx = VX+hr+0.25;
    cY(0.05, 0.4, steel, VX, hy0+hh+hr-0.08, HTZ, 8); add(box(0.16, 0.2, 0.16, 0.01), red, VX, hy0+hh+hr+0.35, HTZ);
    rod([VX, hy0+hh+hr+0.45, HTZ], [VX, hy0+hh+hr+1.0, HTZ], 0.04, steel, 6);
    for(const y of [1.9, 3.3]) cX(0.03, 0.16, steel, VX-hr-0.05, y, HTZ-0.3, 6);
    cY(0.03, 1.4, glass, VX-hr-0.13, 1.9, HTZ-0.3, 6);
    cX(0.03, 0.2, steel, VX-hr-0.05, 2.6, HTZ+0.35, 6); cX(0.07, 0.03, M(0xe8e8e0), VX-hr-0.16, 2.6, HTZ+0.35, 12);
    for(let k=0;k<6;k++) add(box(0.2, 0.46, 0.03, 0.004), steel, bx+0.33, 1.3, HTZ-0.25+k*0.1);
    cX(0.2, 0.14, pjD, bx+0.36, 1.3, HTZ, 14);                                     // arrestor housing
    add(box(0.2, 0.2, 0.2, 0.01), M(0x2f3f4f), bx, 1.75, HTZ-0.2);                // burner control
    rod([bx, 1.65, HTZ-0.2], [bx, 1.6, HTZ-0.1], 0.015, dark, 4);
    for(const y of [3.0, 4.6, 6.0]) bar([VX+hr*0.7, Math.min(y, hy0+hh+0.2), HTZ+hr*0.45], [bx, y, HTZ+0.35], 0.05, 0.05, pjD);
    cY(0.3, 0.06, pjD, bx, 7.35, HTZ+0.35, 12);
    for(let k=0;k<3;k++){ const a = k/3*PI*2; rod([bx+Math.cos(a)*0.14, 7.1, HTZ+0.35+Math.sin(a)*0.14], [bx+Math.cos(a)*0.24, 7.36, HTZ+0.35+Math.sin(a)*0.24], 0.015, pjD, 4); }
    // treater ladder to a small top platform
    const lz = HTZ - hr - 0.22;
    for(const dx of [-0.2, 0.2]) cY(0.022, hy0+hh+0.3-PAD-0.18, galv, VX+dx, PAD+0.18, lz, 6);
    for(let y=0.6; y<hy0+hh+0.2; y+=0.3) rod([VX-0.2, y, lz], [VX+0.2, y, lz], 0.014, galv, 4);
    for(const y of [1.5, 3.0, 4.5]) bar([VX, y, lz], [VX, y, HTZ-hr+0.02], 0.04, 0.04, galv);
    for(let k=0;k<5;k++){ const y = 3.1+k*0.6; add(new THREE.TorusGeometry(0.36, 0.015, 4, 12, PI), galv, VX, y, lz).rotation.x = -PI/2; for(const sx of [-1,1]) rod([VX+sx*0.2, y, lz], [VX+sx*0.36, y, lz], 0.012, galv, 4); }
    for(const a of [PI/4, PI/2, 3*PI/4]) rod([VX+Math.cos(a)*0.36, 3.1, lz-Math.sin(a)*0.36], [VX+Math.cos(a)*0.36, 5.5, lz-Math.sin(a)*0.36], 0.012, galv, 4);
    // gas meter run: orifice fitting, EFM with solar panel, stands
    for(const x of [0.0, 1.3]){ cY(0.035, 0.75-PAD-0.07, steel, x, PAD, SEPZ, 6); add(box(0.14, 0.04, 0.2, 0.005), steel, x, 0.68, SEPZ); add(box(0.16, 0.02, 0.16, 0.004), steel, x, PAD+0.01, SEPZ); }
    add(box(0.26, 0.3, 0.26, 0.01), steel, 0.65, 0.78, SEPZ);
    cY(0.07, 0.2, steel, 0.65, 0.92, SEPZ, 10); cY(0.1, 0.04, steel, 0.65, 1.12, SEPZ, 10);
    for(const dx of [-0.04, 0.04]) rod([0.65+dx, 0.85, SEPZ-0.13], [0.65+dx, 1.25, -1.0], 0.01, steel, 4);
    cY(0.04, 1.55, steel, 0.65, PAD, -1.05, 8);
    add(box(0.34, 0.42, 0.22, 0.01), M(0xd9d9d2), 0.65, 1.35, -0.98);
    add(box(0.3, 0.12, 0.02, 0.003), glass, 0.65, 1.42, -0.86);
    const sp = add(box(0.55, 0.03, 0.42, 0.006), M(0x1d2c44, {roughness:0.3}), 0.65, 1.78, -1.05); sp.rotation.x = 0.55;
    cY(0.01, 0.5, dark, 0.8, 1.7, -1.05, 4);
    // sales line riser into the ground
    add(box(0.3, 0.04, 0.3, 0.005), conc, 2.0, PAD+0.02, SEPZ);
  }

  // =====================================================================
  // 14. VAPOUR COMBUSTOR (enclosed flare) beside the battery
  // =====================================================================
  {
    const fx = -4.6, fz = 5.0;
    add(box(1.6, 0.14, 1.6, 0.01), conc, fx, PAD+0.07, fz);
    for(let k=0;k<4;k++){ const a = k*PI/2+PI/4; bar([fx+Math.cos(a)*0.72, PAD+0.14, fz+Math.sin(a)*0.72], [fx+Math.cos(a)*0.5, 1.1, fz+Math.sin(a)*0.5], 0.08, 0.08, pjD); }
    cY(0.52, 3.6, M(0x6c6c66), fx, 1.0, fz, 18);
    cY(0.56, 0.08, pjD, fx, 1.0, fz, 18);
    cY(0.56, 0.08, pjD, fx, 4.55, fz, 18);
    cY(0.48, 0.25, dark, fx, 4.6, fz, 18);
    for(let k=0;k<6;k++){ const a = k/6*PI*2; cX(0.1, 0.04, dark, fx+Math.cos(a)*0.54, 1.35, fz+Math.sin(a)*0.54, 8).rotation.y = -a; }
    add(box(0.18, 0.4, 0.3, 0.01), pjD, fx+0.5, 1.8, fz-0.35);                    // sight port
    add(box(0.3, 0.3, 0.18, 0.01), M(0x2f3f4f), fx-0.2, 1.6, fz+0.6);             // igniter panel
    add(box(0.5, 0.35, 0.32, 0.02), pjD, fx, 1.1, fz+0.62);                         // flame arrestor body
    cX(0.12, 0.3, pipeM, fx, 1.1, fz+0.62, 10);
    rod([fx, 1.3, fz+0.62], [fx, 1.3, 5.55], 0.06, pipeM, 8);
    ball(0.075, pipeM, fx, 1.3, 5.55);
    // windsock pole beside the combustor... (H2S practice): see section 17
  }

  // =====================================================================
  // 15. PICKUP TRUCK (white crew cab, oilfield whip flag)
  // =====================================================================
  {
    const T = group(4.05, PAD, 5.2); T.rotation.y = PI;    // local +x = truck front → faces -x (parked nose-in)
    const wr = 0.4, AF = 1.95, AR = -1.75, WZ = 0.86;
    for(const ax of [AF, AR]) for(const s of [-1,1]){
      cZ(wr, 0.3, black, ax, wr, s*WZ, 18, T);
      cZ(0.26, 0.31, galv, ax, wr, s*WZ, 12, T);
      cZ(0.1, 0.33, steel, ax, wr, s*WZ, 8, T);
      for(let k=0;k<6;k++){ const a = k/6*PI*2; cZ(0.018, 0.34, dark, ax+Math.cos(a)*0.16, wr+Math.sin(a)*0.16, s*WZ, 5, T); }
      const fl = add(new THREE.TorusGeometry(0.47, 0.045, 4, 12, PI), dark, ax, wr, s*1.0, T);
      add(box(0.04, 0.3, 0.26, 0.005), black, ax-0.55, 0.42, s*0.88, T);              // mud flap
    }
    add(box(5.3, 0.2, 1.1, 0.02), dark, -0.1, 0.55, 0, T);                              // frame
    rod([AF, wr, -0.75], [AF, wr, 0.75], 0.06, dark, 6, T); rod([AR, wr, -0.75], [AR, wr, 0.75], 0.08, dark, 6, T);
    // body
    add(box(2.0, 0.66, 2.0, 0.06), truckM, 1.95, 0.97, 0, T);                          // front end/hood
    add(box(1.9, 0.08, 1.7, 0.03), truckM, 1.85, 1.33, 0, T);                          // hood panel
    add(box(1.98, 0.76, 2.0, 0.05), truckM, 0.0, 0.98, 0, T);                          // cab lower
    frustum([[0.97,-0.97],[0.97,0.97],[-0.97,0.97],[-0.97,-0.97]], [[0.45,-0.86],[0.45,0.86],[-0.92,0.86],[-0.92,-0.86]], 1.36, 1.94, glass, T);
    add(box(1.42, 0.07, 1.76, 0.02), truckM, -0.235, 1.965, 0, T);                     // roof
    for(const s of [-1,1]){
      bar([0.97, 1.36, s*0.965], [0.47, 1.94, s*0.86], 0.07, 0.06, truckM, T);          // A pillar
      bar([0.02, 1.36, s*0.975], [-0.01, 1.94, s*0.865], 0.1, 0.06, truckM, T);          // B pillar
      bar([-0.95, 1.36, s*0.975], [-0.9, 1.94, s*0.865], 0.12, 0.06, truckM, T);         // C pillar
      for(const x of [0.98, 0.0, -0.96]) add(box(0.02, 0.7, 0.02, 0.003), dark, x, 1.0, s*1.005, T);   // door seams
      for(const x of [0.7, -0.25]) add(box(0.16, 0.04, 0.03, 0.005), dark, x, 1.22, s*1.01, T);         // handles
      add(box(2.6, 0.06, 0.18, 0.01), dark, 0.0, 0.62, s*1.06, T);                     // running board
      bar([0.98, 1.42, s*1.0], [1.0, 1.48, s*1.17], 0.04, 0.04, dark, T);               // mirror arm
      add(box(0.08, 0.24, 0.16, 0.02), dark, 1.0, 1.52, s*1.23, T);                     // mirror
    }
    add(box(0.06, 0.04, 1.7, 0.005), truckM, 0.47, 1.94, 0, T);
    // front: grille, bumper, headlights
    add(box(0.06, 0.4, 1.3, 0.01), dark, 2.96, 1.0, 0, T);
    for(let k=0;k<4;k++) add(box(0.02, 0.025, 1.25, 0.003), galv, 2.99, 0.86+k*0.09, 0, T);
    add(box(0.14, 0.2, 2.0, 0.03), dark, 2.98, 0.62, 0, T);
    for(const s of [-1,1]){ add(box(0.05, 0.16, 0.3, 0.01), lamp, 2.96, 1.1, s*0.8, T); add(box(0.05, 0.06, 0.2, 0.005), M(0xe08a1e), 2.96, 0.95, s*0.82, T); }
    // bed (open, with toolbox and headache rack)
    add(box(1.95, 0.08, 1.86, 0.01), dark, -2.0, 0.86, 0, T);
    for(const s of [-1,1]){ add(box(1.95, 0.5, 0.08, 0.02), truckM, -2.0, 1.1, s*0.96, T); add(box(1.95, 0.04, 0.12, 0.01), dark, -2.0, 1.36, s*0.96, T); }
    add(box(0.08, 0.5, 2.0, 0.02), truckM, -2.94, 1.1, 0, T);                          // tailgate
    add(box(0.08, 0.5, 1.86, 0.02), truckM, -1.03, 1.1, 0, T);                         // bed front
    add(box(0.45, 0.42, 1.94, 0.02), M(0x8f9497, {roughness:0.4}), -1.3, 1.58, 0, T);    // crossover toolbox
    for(const s of [-1,1]) add(box(0.32, 0.02, 0.6, 0.004), dark, -1.3, 1.8, s*0.45, T);
    for(const s of [-1,1]) bar([-1.06, 1.36, s*0.9], [-1.06, 2.05, s*0.88], 0.05, 0.05, dark, T);
    rod([-1.06, 2.05, -0.9], [-1.06, 2.05, 0.9], 0.03, dark, 6, T);
    for(const z of [-0.45, 0, 0.45]) rod([-1.06, 1.38, z], [-1.06, 2.04, z], 0.015, dark, 4, T);
    add(box(0.18, 0.08, 1.2, 0.01), M(0xe08a1e), -0.3, 2.04, 0, T);                    // roof amber light bar
    // rear: bumper, tail lights, plate, hitch, exhaust
    add(box(0.16, 0.18, 2.0, 0.03), galv, -3.0, 0.6, 0, T);
    for(const s of [-1,1]) add(box(0.04, 0.3, 0.12, 0.005), M(0xb5221a), -2.97, 1.12, s*0.93, T);
    add(box(0.02, 0.15, 0.3, 0.004), white, -3.09, 0.62, 0, T);
    add(box(0.3, 0.08, 0.08, 0.01), dark, -3.15, 0.55, 0, T); ball(0.04, galv, -3.28, 0.62, 0, T);
    cX(0.04, 0.2, galv, -2.9, 0.48, 0.6, 6, T);
    // whip flag on the bed corner (team colour pennant)
    add(box(0.08, 0.08, 0.08, 0.005), dark, -2.85, 1.4, -0.96, T);
    rod([-2.85, 1.42, -0.96], [-2.85, 4.2, -0.96], 0.01, M(0xd06a1e), 4, T);
    extrude([[0,0],[0,0.35],[-0.6,0.175]], 0.012, team, -0.96, T, 0).position.set(-2.85, 3.83, -0.96);
  }

  // =====================================================================
  // 16. POWER POLE: riser, cutouts, transformer, meter + disconnect, guy wire
  // =====================================================================
  {
    const px = 3.0, pz = -8.0, PH = 9.6;
    const porc = M(0x7d8c84, {roughness:0.4});
    cY(0.16, PH, wood, px, 0.0, pz, 10, root, 0.13);
    cY(0.135, 0.06, dark, px, PH, pz, 10);
    add(box(2.4, 0.12, 0.12, 0.01), wood, px, 9.0, pz);
    for(const s of [-1,1]) bar([px, 8.5, pz+0.12], [px+s*0.8, 8.95, pz+0.1], 0.05, 0.02, steel);
    for(const dx of [-1.05, 0, 1.05]){
      const zz = dx === 0 ? pz+0.0 : pz;
      if(dx !== 0){ cY(0.02, 0.12, steel, px+dx, 9.06, zz, 5); for(let k=0;k<3;k++) cY(0.07-k*0.01, 0.05, porc, px+dx, 9.13+k*0.06, zz, 10); }
    }
    cY(0.02, 0.15, steel, px, PH+0.03, pz, 5); for(let k=0;k<3;k++) cY(0.07-k*0.01, 0.05, porc, px, PH+0.1+k*0.06, pz, 10);
    // underground primary riser up the pole to terminators
    cY(0.06, 8.5, M(0x8a8f8a), px+0.18, 0.0, pz, 8);
    for(let y=1.5; y<8.4; y+=1.5) add(box(0.12, 0.06, 0.18, 0.005), steel, px+0.13, y, pz);
    cY(0.08, 0.25, porc, px+0.18, 8.5, pz, 10);
    for(const dx of [-1.05, 1.05]){
      // cutouts (fused) hanging off the crossarm, jumpers to transformer
      add(box(0.06, 0.06, 0.2, 0.005), steel, px+dx, 8.94, pz+0.14);
      rod([px+dx, 8.9, pz+0.22], [px+dx*0.9, 8.4, pz+0.25], 0.03, porc, 6);
      rod([px+dx, 9.2, pz], [px+dx, 8.94, pz+0.2], 0.012, dark, 4);
      rod([px+0.18, 8.75, pz], [px+dx, 9.25, pz], 0.012, dark, 4);
    }
    // transformer can on a bracket
    add(box(0.12, 0.6, 0.12, 0.01), steel, px, 7.3, pz+0.18);
    cY(0.32, 0.85, M(0x8b9290), px, 6.85, pz+0.5, 16);
    cY(0.34, 0.05, M(0x8b9290), px, 7.7, pz+0.5, 16);
    for(const dx of [-0.12, 0.12]){ cY(0.035, 0.2, porc, px+dx, 7.73, pz+0.5, 8); rod([px+dx, 7.93, pz+0.5], [px+dx*7.875, 8.4, pz+0.25], 0.012, dark, 4); }
    for(const dz of [-0.15, 0, 0.15]) cX(0.03, 0.14, porc, px+0.36, 7.3, pz+0.5+dz, 6);
    // secondary down the pole to meter base + disconnect on a backboard
    cY(0.04, 5.7, M(0x8a8f8a), px-0.18, 1.6, pz, 8);
    rod([px-0.18, 7.3, pz], [px+0.3, 7.3, pz+0.5], 0.02, dark, 4);
    add(box(0.8, 1.2, 0.05, 0.01), wood, px, 1.6, pz+0.18);
    add(box(0.3, 0.42, 0.18, 0.01), M(0x9aa0a0), px-0.2, 1.75, pz+0.3);
    cZ(0.09, 0.1, glass, px-0.2, 1.8, pz+0.42, 12);
    add(box(0.3, 0.45, 0.2, 0.01), M(0x8a9294), px+0.22, 1.5, pz+0.3);
    add(box(0.04, 0.16, 0.04, 0.005), red, px+0.38, 1.55, pz+0.35);
    cY(0.04, 1.3, M(0x8a8f8a), px+0.22, PAD, pz+0.3, 8);
    // ground wire, pole steps, guy wire + anchor with yellow guard
    cY(0.008, 9.4, M(0xb06a2c), px-0.12, 0.0, pz-0.08, 4);
    for(let k=0;k<6;k++){ const y = 2.6+k*0.55, s = k%2 ? 1 : -1; cZ(0.018, 0.25, steel, px, y, pz+s*0.2, 5); }
    const ga = [px+2.6, PAD, pz-0.55], gt = [px-0.05, 8.7, pz-0.1];
    rod(gt, ga, 0.012, dark, 4);
    add(box(0.3, 0.12, 0.3, 0.02), conc, ga[0], PAD+0.03, ga[2]);
    const gy = 2.0/8.55, gs = [ga[0]+(gt[0]-ga[0])*gy, PAD+2.0, ga[2]+(gt[2]-ga[2])*gy];
    rod([ga[0]+(gt[0]-ga[0])*0.01, PAD+0.08, ga[2]], gs, 0.035, yellow, 8);
    add(box(0.1, 0.1, 0.1, 0.01), steel, px-0.05, 8.7, pz-0.12);
    // pole tag
    add(box(0.02, 0.15, 0.1, 0.003), M(0xd8c04a), px-0.16, 2.0, pz);
  }

  // =====================================================================
  // 17. FENCE EXTRAS, SIGNS, WINDSOCK, DRUMS, BRUSH
  // =====================================================================
  {
    // heavy gate posts + H-braces at the corners and the cattle guard
    for(const z of [GZ0-0.1, GZ1+0.1]){ cY(0.1, 1.65, steel, FX1, PAD, z, 10); cY(0.11, 0.04, steel, FX1, PAD+1.65, z, 10); }
    const hb = (a, b) => { rod([a[0], PAD+0.85, a[1]], [b[0], PAD+0.85, b[1]], 0.04, steel, 6); rod([a[0], PAD+0.2, a[1]], [b[0], PAD+1.2, b[1]], 0.02, steel, 4); };
    hb([FX1, GZ0-0.1], [FX1, GZ0-1.8]);  hb([FX1, GZ1+0.1], [FX1, GZ1+0.9]);
    for(const [x,z] of [[FX1,FZ0],[FX1,FZ1],[FX0,FZ1],[FX0,FZ0]]){ cY(0.085, 1.4, steel, x, PAD, z, 10); }
    hb([FX0, FZ0], [FX0+2.35, FZ0]); hb([FX0, FZ1], [FX0+2.35, FZ1]); hb([FX1, FZ0], [FX1-2.35, FZ0]); hb([FX1, FZ1], [FX1-2.35, FZ1]);
    // cattle guard side rails (low wings)
    for(const z of [GZ0+0.05, GZ1-0.05]){ for(const x of [10.5, 11.9]) cY(0.05, 0.6, steel, x, 0.3, z, 8); rod([10.5, 0.9, z], [11.9, 0.9, z], 0.04, steel, 6); }
    for(let k=0;k<3;k++) add(box(0.06, 0.06, GZ1-GZ0-0.4, 0.005), steel, GX0+0.3+k*0.5, 0.18, (GZ0+GZ1)/2);
    // lease sign at the entrance (team panel, blank text bars)
    const lx = 11.25, lz = 1.6;
    for(const dz of [-0.75, 0.75]) cY(0.05, 2.1, steel, lx, PAD, lz+dz, 8);
    add(box(0.06, 0.95, 1.7, 0.02), team, lx+0.04, PAD+1.6, lz);
    add(box(0.02, 0.22, 1.4, 0.004), white, lx+0.08, PAD+1.85, lz);
    for(const [y,w] of [[1.55,1.3],[1.4,1.0],[1.27,1.15]]) add(box(0.02, 0.07, w, 0.004), white, lx+0.08, PAD+y, lz);
    // H2S / no-smoking warning signs on the front fence
    for(const [z,c] of [[-1.5, 0xd8b02a], [-3.9, 0xd8b02a], [9.0-0.6, 0xeeeeea]]){
      if(z > 8) continue;
      add(box(0.02, 0.45, 0.6, 0.005), M(c), FX1+0.06, PAD+0.95, z);
      add(box(0.01, 0.12, 0.5, 0.003), dark, FX1+0.075, PAD+1.06, z);
      add(box(0.01, 0.06, 0.4, 0.003), red, FX1+0.075, PAD+0.86, z);
    }
    // windsock on a pole (team colour sock)
    const wx = -4.6, wz = -7.8, WH = 6.4;
    add(box(0.4, 0.06, 0.4, 0.01), conc, wx, PAD+0.03, wz);
    cY(0.06, WH, galv, wx, PAD, wz, 8, root, 0.05);
    cY(0.07, 0.12, dark, wx, PAD+WH-0.1, wz, 8);
    rod([wx, PAD+WH-0.04, wz], [wx+0.45, PAD+WH-0.04, wz+0.0], 0.02, galv, 4);
    const sock = group(wx+0.45, PAD+WH-0.04, wz); sock.rotation.z = -0.25;
    const segs = [[0.0, 0.2, 0.17], [0.2, 0.17, 0.14], [0.4, 0.14, 0.11], [0.6, 0.11, 0.08], [0.8, 0.08, 0.06]];
    segs.forEach(([x0, r0, r1], k) => { const m = add(new THREE.CylinderGeometry(r1, r0, 0.4, 10), k%2 ? white : team, x0*2+0.2, 0, 0, sock); m.rotation.z = PI/2; });
    add(new THREE.TorusGeometry(0.2, 0.015, 4, 12), galv, 0, 0, 0, sock).rotation.y = PI/2;
    // drums on a pallet by the skid
    const dx0 = 0.6, dz0 = 3.4;
    for(let k=0;k<5;k++) add(box(1.1, 0.03, 0.12, 0.004), wood, dx0, PAD+0.13, dz0-0.48+k*0.24);
    for(const z of [-0.4, 0, 0.4]) add(box(1.1, 0.1, 0.1, 0.005), wood, dx0, PAD+0.05, dz0+z);
    for(const [x,z,c] of [[-0.28,-0.27,0x2a5aa0],[0.28,-0.27,0x2a5aa0],[-0.28,0.27,0x3f6b3a],[0.28,0.27,0x9a2e1c]]){
      cY(0.29, 0.88, M(c, {roughness:0.6}), dx0+x, PAD+0.145, dz0+z, 14);
      for(const y of [0.3, 0.6]) cY(0.3, 0.025, M(c, {roughness:0.6}), dx0+x, PAD+0.145+y, dz0+z, 14);
      cY(0.04, 0.03, dark, dx0+x+0.15, PAD+1.02, dz0+z, 6);
    }
    // creosote bush / mesquite clumps in the corners
    const bush = (x, z, s) => {
      const pts = [[0,0.35,0,0.42],[0.32,0.28,0.1,0.32],[-0.25,0.3,0.22,0.3],[0.05,0.55,-0.2,0.3],[-0.15,0.25,-0.3,0.28]];
      for(const [a,b,c,r] of pts) add(new THREE.IcosahedronGeometry(r*s, 0), plant, x+a*s, PAD+b*s, z+c*s);
    };
    bush(10.6, -8.0, 1.0); bush(10.7, 8.1, 0.9); bush(-11.0, 8.05, 0.8); bush(-11.0, -8.0, 0.9); bush(7.2, 8.0, 0.7); bush(-1.5, -8.2, 0.75); bush(-0.8, 8.2, 0.6);
  }

  // =====================================================================
  // 18. MORE DETAIL: tank seams/placards, LACT unit, bollards, pipe stands,
  //     pumpjack hardware, tote, lights, markers, brush along the fence
  // =====================================================================
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  tanks.forEach((g, ti) => {
    // vertical weld/stiffener lines on the lower three courses, staggered
    const courses = [[0, 1.77], [1.77, 3.3], [3.3, 4.82]];
    courses.forEach(([a, b], ci) => {
      for(let k=0;k<8;k++){
        const ang = (k + (ci%2)*0.5)/8*PI*2 + 0.2;
        if(Math.abs(Math.cos(ang) - 1) < 0.08) continue;                    // keep the placard face clear
        const m = add(box(0.025, b-a-0.06, 0.05, 0.004), tankM, Math.cos(ang)*(TR+0.01), TB+(a+b)/2, Math.sin(ang)*(TR+0.01), g);
        m.rotation.y = -ang;
      }
    });
    // NFPA-style hazard diamond on the front face + tank number plate
    const pd = group(TR+0.03, TB+2.55, 0, g); pd.rotation.x = PI/4;
    add(box(0.03, 0.56, 0.56, 0.004), white, 0, 0, 0, pd);
    for(const [c, a, b] of [[0x2b55b5, 0.11, 0.11], [0xc8281e, 0.11, -0.11], [0xe0c22a, -0.11, -0.11], [0xf2f2ee, -0.11, 0.11]]) add(box(0.02, 0.2, 0.2, 0.003), M(c), 0.02, a, b, pd);
    const npg = group(TR+0.02, TB+3.6, 0, g);
    add(box(0.03, 0.42, 0.6, 0.004), white, 0, 0, 0, npg);
    for(let k=0;k<=ti;k++) add(box(0.02, 0.28, 0.05, 0.003), dark, 0.02, 0, -0.06*ti + k*0.12, npg);
    // grounding clamp, cable and rod
    const ga = 2.4;
    add(box(0.08, 0.1, 0.06, 0.005), galv, Math.cos(ga)*(TR+0.03), TB+0.35, Math.sin(ga)*(TR+0.03), g);
    rod([Math.cos(ga)*(TR+0.05), TB+0.32, Math.sin(ga)*(TR+0.05)], [Math.cos(ga)*(TR+0.35), PAD+0.12, Math.sin(ga)*(TR+0.35)], 0.008, M(0xb06a2c), 4, g);
    cY(0.012, 0.12, M(0xb06a2c), Math.cos(ga)*(TR+0.35), PAD, Math.sin(ga)*(TR+0.35), 5, g);
  });

  // LACT unit (lease automatic custody transfer) skid at the front of the pad
  {
    const y0 = PAD+0.2, lz = -1.0;
    add(box(3.4, 0.2, 2.0, 0.02), pjD, 8.5, PAD+0.1, -0.9);
    for(const z of [-1.88, 0.08]) add(box(3.4, 0.08, 0.12, 0.01), pj, 8.5, y0+0.04, z);
    for(const x of [6.85, 10.15]) for(const z of [-1.85, 0.05]) { cY(0.03, 0.06, dark, x, y0, z, 6); }
    run([[7.05, y0, lz], [7.05, 0.6, lz], [7.65, 0.6, lz], [7.65, 0.6, -0.4], [7.8, 0.6, -0.4]], 0.06);
    valve(7.05, 0.42, lz, 'y', 0.06);
    cY(0.17, 0.55, pjD, 7.35, 0.33, lz, 14); cY(0.2, 0.05, pjD, 7.35, 0.88, lz, 14); bolts(7.35, 0.93, lz, 'y', 0.17, 6, 0.018, 0.04);  // strainer
    // pump + motor on a base
    add(box(1.1, 0.12, 0.5, 0.01), pjD, 8.2, y0+0.06, -0.4);
    add(box(0.3, 0.26, 0.3, 0.01), pjD, 7.9, y0+0.25, -0.4);
    cX(0.24, 0.2, M(0x3a5f8a), 7.9, 0.6, -0.4, 16);
    add(box(0.18, 0.24, 0.32, 0.01), yellow, 8.08, 0.6, -0.4);                             // coupling guard
    cX(0.19, 0.55, motorM, 8.45, 0.6, -0.4, 14);
    for(let k=0;k<4;k++) cX(0.2, 0.025, motorM, 8.28+k*0.12, 0.6, -0.4, 14);
    add(box(0.14, 0.12, 0.14, 0.01), motorM, 8.45, 0.84, -0.4);
    for(const dz of [-0.13, 0.13]) add(box(0.4, 0.18, 0.06, 0.005), motorM, 8.45, y0+0.2, -0.4+dz);
    // discharge → meter run at y 1.0
    run([[7.9, 0.84, -0.4], [7.9, 1.0, -0.4], [7.9, 1.0, lz], [9.95, 1.0, lz], [9.95, y0, lz]], 0.06);
    cY(0.12, 0.45, pjD, 8.35, 1.0, lz, 12); cY(0.05, 0.12, steel, 8.35, 1.45, lz, 8);       // air eliminator
    cY(0.03, 0.25, steel, 8.65, 1.0, lz, 6); add(box(0.12, 0.12, 0.12, 0.01), M(0x2f3f4f), 8.65, 1.3, lz);   // BS&W probe
    add(box(0.22, 0.22, 0.22, 0.01), pipeM, 8.95, 1.0, lz); cY(0.1, 0.22, M(0xc23b22), 8.95, 1.11, lz, 12);   // divert valve + actuator
    add(box(0.38, 0.36, 0.32, 0.02), M(0x8a9294), 9.3, 1.0, lz);                                             // PD meter
    cY(0.12, 0.14, dark, 9.3, 1.18, lz, 12); cY(0.1, 0.03, glass, 9.3, 1.32, lz, 12);
    cZ(0.02, 0.3, steel, 9.3, 0.9, lz+0.3, 5); cY(0.1, 0.4, M(0xd9d9d2), 9.3, 0.55, lz+0.5, 12); cY(0.03, 0.4-0.0, steel, 9.3, y0, lz+0.5, 6);   // sampler pot
    for(const x of [9.55, 9.75]){ cY(0.05, 0.3, pipeM, x, 1.0, lz, 8); cY(0.1, 0.04, pipeM, x, 1.3, lz, 10); bolts(x, 1.32, lz, 'y', 0.075, 4, 0.012, 0.03); }   // prover taps
    for(const x of [8.6, 9.65]){ cY(0.035, 0.75, steel, x, y0, lz-0.25, 6); rod([x, 0.95, lz-0.25], [x, 0.95, lz], 0.025, steel, 4); }
    // control panel
    cY(0.04, 1.5, steel, 7.1, y0, -1.75, 8);
    add(box(0.25, 0.5, 0.4, 0.01), white, 7.25, 1.35, -1.75);
    add(box(0.02, 0.1, 0.16, 0.003), glass, 7.38, 1.45, -1.75);
    add(box(0.4, 0.03, 0.55, 0.005), galv, 7.2, 1.65, -1.75);
    // sales line marker post
    cY(0.04, 1.4, M(0xe9e7df), 10.55, PAD, -1.6, 8); cY(0.045, 0.3, M(0xe0761c), 10.55, PAD+1.1, -1.6, 8);
  }

  // bollards (yellow pipe filled with concrete) protecting the wellhead and the power pole
  for(const [x,z] of [[4.3,-5.6],[6.2,-5.6],[6.4,-4.3],[6.4,-3.05],[2.2,-7.25],[3.8,-7.25],[-3.0,-5.95],[-4.2,-5.95]]){
    cY(0.1, 1.05, yellow, x, PAD, z, 12);
    add(new THREE.SphereGeometry(0.1, 10, 5, 0, PI*2, 0, PI/2), yellow, x, PAD+1.05, z);
    cY(0.16, 0.05, conc, x, PAD, z, 12);
  }
  // flowline pipe stands
  for(const [x,z] of [[4.0,-2.3],[2.5,-2.3],[1.0,-2.3],[-0.4,-2.3],[WX,-2.9]]){
    cY(0.035, FY-PAD-0.075, steel, x, PAD, z, 6);
    add(box(0.2, 0.04, 0.16, 0.005), steel, x, FY-0.075, z);
    add(box(0.16, 0.02, 0.16, 0.004), steel, x, PAD+0.01, z);
    add(new THREE.TorusGeometry(0.075, 0.01, 3, 8, PI), dark, x, FY, z).rotation.y = Math.abs(z+2.3) < 0.01 ? PI/2 : 0;
  }

  // pumpjack hardware: leg base plates, counterweight clamps, crank pin nuts, guard bolts, motor fan cover
  {
    for(const [x,z] of [[3.15, PZ-0.72], [3.15, PZ+0.72], [-0.15, PZ]]){
      add(box(0.36, 0.04, 0.36, 0.005), pjD, x, SKY1+0.02, z);
      for(const dx of [-0.13, 0.13]) for(const dz of [-0.13, 0.13]) cY(0.02, 0.07, dark, x+dx, SKY1+0.02, z+dz, 6);
    }
    for(const s of [-1,1]){
      const g = group(SHAFT[0], SHAFT[1], PZ + s*0.78); g.rotation.z = CA;
      for(const f of [-1,1]) for(const dy of [-0.28, 0.28]) cZ(0.035, 0.05, dark, -1.05, dy, f*0.23, 6, g);
      cZ(0.13, 0.05, dark, 1.0, 0, s*0.34, 8, g);
      cZ(0.06, 0.05, dark, 0, 0, s*0.12, 8, g);
    }
    for(let k=0;k<8;k++){ const t = k/8; cZ(0.025, 0.04, dark, MX + (INP[0]-MX)*t, (MY+INP[1])/2 + 0.48*Math.sin(t*PI*2)*0.0 + (t<0.5 ? 0.36 : 0.5) , PZ+1.18, 6); }
    for(let k=0;k<5;k++) add(box(0.5, 0.025, 0.02, 0.003), dark, MX, MY-0.2+k*0.1, MZ-0.42);
    add(box(0.18, 0.1, 0.01, 0.003), galv, MX, MY, MZ+0.0+0.335);
    // rod rotator + load cell on the carrier bar
    cY(0.07, 0.05, M(0xc23b22), WX+0.02, CBY+0.045, PZ, 10);
    add(box(0.16, 0.14, 0.14, 0.01), dark, WX+0.02, CBY+0.12, PZ+0.17);
    rod([WX+0.02, CBY+0.18, PZ+0.17], [WX+0.25, CBY+0.55, PZ+0.17], 0.015, dark, 4);
  }

  // chemical tote (IBC) in its cage by the drums
  {
    const tx = -0.4, tz = 4.9, ty = PAD;
    add(box(1.2, 0.14, 1.0, 0.01), dark, tx, ty+0.07, tz);
    add(box(1.1, 0.95, 0.9, 0.06), M(0xece9dc), tx, ty+0.62, tz);
    cY(0.12, 0.06, M(0x2a5aa0), tx, ty+1.09, tz, 10);
    cX(0.05, 0.12, dark, tx+0.6, ty+0.25, tz, 8);
    for(const dx of [-0.58, 0.58]) for(const dz of [-0.48, 0.48]) rod([tx+dx, ty+0.14, tz+dz], [tx+dx, ty+1.12, tz+dz], 0.018, galv, 4);
    for(const y of [0.45, 0.8, 1.12]){
      for(const dz of [-0.48, 0.48]) rod([tx-0.58, ty+y, tz+dz], [tx+0.58, ty+y, tz+dz], 0.015, galv, 4);
      for(const dx of [-0.58, 0.58]) rod([tx+dx, ty+y, tz-0.48], [tx+dx, ty+y, tz+0.48], 0.015, galv, 4);
    }
    for(const dx of [-0.3, 0, 0.3]) for(const dz of [-0.48, 0.48]) rod([tx+dx, ty+0.14, tz+dz], [tx+dx, ty+1.12, tz+dz], 0.012, galv, 4);
  }

  // safety-yellow stair nosings, denser catwalk grating, vessel manways, floodlights, oil stains
  {
    for(let k=1;k<nSt;k++){ const t = k/nSt; add(box(0.04, 0.04, SZ1-SZ0-0.06, 0.004), yellow, SX0+(SX1-SX0)*t+0.1, CWY+(PAD-CWY)*t+0.005, SZM); }
    for(let z=CZ0+0.31; z<CZ1-0.05; z+=0.32) add(box(CW-0.04, 0.015, 0.025, 0.003), galv, CWX, CWY+0.04, z);
    // treater manway
    const ma = 3.6, hr = 0.78, mx = VX+Math.cos(ma)*(hr+0.02), mz = HTZ+Math.sin(ma)*(hr+0.02);
    const mw = group(mx, 1.5, mz); mw.rotation.y = -ma;
    cX(0.32, 0.1, vesM, 0, 0, 0, 18, mw); cX(0.28, 0.06, vesM, 0.07, 0, 0, 18, mw);
    for(let k=0;k<12;k++){ const a = k/12*PI*2; cX(0.02, 0.08, dark, 0.09, Math.cos(a)*0.3, Math.sin(a)*0.3, 5, mw); }
    rod([0.06, 0.35, 0.33], [0.06, -0.35, 0.33], 0.025, steel, 5, mw);
    // separator manway
    const sw = group(VX-0.44, 1.7, SEPZ); sw.rotation.y = PI;
    cX(0.22, 0.08, vesM, 0, 0, 0, 16, sw); cX(0.19, 0.05, vesM, 0.05, 0, 0, 16, sw);
    for(let k=0;k<8;k++){ const a = k/8*PI*2; cX(0.018, 0.07, dark, 0.07, Math.cos(a)*0.205, Math.sin(a)*0.205, 5, sw); }
    // explosion-proof floodlights: catwalk landing and power pole
    const flood = (x, y, z, ry) => {
      const f = group(x, y, z); f.rotation.y = ry;
      add(box(0.06, 0.06, 0.2, 0.005), steel, 0, 0, 0, f);
      add(box(0.18, 0.16, 0.22, 0.02), dark, 0.12, -0.05, 0, f);
      add(box(0.02, 0.12, 0.18, 0.004), lamp, 0.22, -0.05, 0, f);
    };
    flood(CWX+CW/2-0.03+0.03, CWY+1.15, CZ1-0.03, 0);
    cY(0.024, 0.15, galv, CWX+CW/2-0.03, CWY+0.03+1.05, CZ1-0.03, 6);
    flood(3.0+0.16, 6.0, -8.0, 0);
    // oil stains on the pad / wellhead pad / load-out
    for(const [x,y,z,r] of [[WX+0.4, PAD+0.103, PZ-0.3, 0.45], [-4.5, PAD+0.004, -1.7, 0.5], [-2.95, SKY1+0.002, PZ+0.2, 0.0]]){ if(r > 0){ const st = add(cyl(r, r, 0.006, 14), M(0x3a342a, {roughness:1}), x, y, z); st.scale.z = 0.7; } }
  }

  // markers, delineators, boulders, tumbleweeds and grass at the fence line
  {
    for(const [x,z] of [[2.6, 0.1], [11.3, -7.2]]){ cY(0.04, 1.4, M(0xe9e7df), x, PAD, z, 8); cY(0.045, 0.3, M(0xe0761c), x, PAD+1.1, z, 8); add(box(0.02, 0.18, 0.12, 0.004), M(0xe0761c), x+0.05, PAD+0.85, z); }
    for(const [x,z] of [[8.9, 3.1], [8.9, 7.3], [7.7, 3.1], [7.7, 7.3]]){ add(box(0.08, 1.1, 0.03, 0.005), white, x, PAD+0.55, z); add(box(0.085, 0.15, 0.035, 0.004), red, x, PAD+0.95, z); }
    for(const [x,z,s] of [[10.1, 2.4, 0.45], [10.15, 8.0, 0.5], [9.4, 8.2, 0.35], [10.0, -8.2, 0.4]]){ const b = add(new THREE.DodecahedronGeometry(s, 0), paint(0xc9b994), x, PAD+s*0.55, z); b.scale.y = 0.65; b.rotation.y = s*7; }
    for(const [x,z] of [[11.55, -6.0], [1.5, 8.55], [-6.5, -8.55], [-11.55, 7.6], [8.0, -8.55], [-9.0, 8.55]]){
      for(let k=0;k<3;k++) add(new THREE.IcosahedronGeometry(0.28-k*0.05, 0), paint(0x9a8a62), x+(k-1)*0.16*(Math.abs(z)>8?1:0), PAD+0.24, z+(k-1)*0.16*(Math.abs(z)>8?0:1));
    }
    // grass tufts along the inside of the fence
    const tuft = (x, z) => { const h = 0.25+rnd()*0.25; add(new THREE.ConeGeometry(0.12+rnd()*0.08, h, 5), paint(rnd()<0.5 ? 0x8c8a55 : 0x7a7d4a), x, PAD+h/2, z); };
    for(let x=-11.0; x<11.2; x+=0.9){ if(rnd()<0.75) tuft(x+rnd()*0.5, -8.45+rnd()*0.15); if(rnd()<0.75) tuft(x+rnd()*0.5, 8.45-rnd()*0.15); }
    for(let z=-8.2; z<8.4; z+=0.9){ if(z > GZ0-0.6 && z < GZ1+0.4) continue; if(rnd()<0.7) tuft(11.45-rnd()*0.15, z+rnd()*0.4); }
    for(let z=-8.2; z<8.4; z+=0.9){ if(Math.abs(z) < 7.3) continue; tuft(-11.5, z); }
  }

  // =====================================================================
  // 19. FINISHING DETAIL
  // =====================================================================
  {
    // cone-roof radial seams + radar level transmitter on each tank
    tanks.forEach((g, ti) => {
      for(let k=0;k<8;k++){
        const a = k/8*PI*2 + 0.39, rg = group(0, 0, 0, g); rg.rotation.y = -a;
        const st = add(box(1.42, 0.025, 0.04, 0.004), tankM, 1.1, TT+0.125, 0, rg); st.rotation.z = -Math.atan2(0.22, TR-0.33);
      }
      cY(0.07, 0.2, steel, -0.4, roofY(0.75)-0.04, 0.6, 8, g);
      add(box(0.16, 0.14, 0.16, 0.01), M(0x3a4f6a), -0.4, roofY(0.75)+0.22, 0.6, g);
      cY(0.04, 0.12, steel, -0.4, roofY(0.75)+0.29, 0.6, 6, g);
      // thief hatch chain + stake
      rod([0.3+0.24, roofY(0.6)+0.18, 0.5], [0.3+0.4, roofY(0.8)+0.02, 0.62], 0.008, dark, 3, g);
    });
    // insulation jacket seams on the treater and separator
    for(const [cz, r, ys] of [[HTZ, 0.79, [[0.75, 1.6], [1.6, 2.8], [2.8, 4.0], [4.0, 5.1], [5.1, 5.75]]], [SEPZ, 0.43, [[1.0, 1.9], [1.9, 2.8], [2.8, 3.6]]]]){
      ys.forEach(([a, b], ci) => {
        for(let k=0;k<6;k++){ const ang = (k + (ci%2)*0.5)/6*PI*2 + 0.3; const m = add(box(0.02, b-a-0.04, 0.04, 0.004), vesM, VX+Math.cos(ang)*(r+0.005), (a+b)/2, cz+Math.sin(ang)*(r+0.005)); m.rotation.y = -ang; }
      });
    }
    // flanged joints along the long flowline and header (pairs of flanges + bolts)
    const flg = (x, y, z, axis, r) => {
      for(const e of [-0.025, 0.025]){ if(axis==='x') cX(r*1.8, 0.035, pipeM, x+e, y, z, 10); else cZ(r*1.8, 0.035, pipeM, x, y, z+e, 10); }
      for(let k=0;k<4;k++){ const a = k/4*PI*2+PI/4, u = Math.cos(a)*r*1.45, v = Math.sin(a)*r*1.45; if(axis==='x') cX(r*0.16, 0.1, dark, x, y+u, z+v, 5); else cZ(r*0.16, 0.1, dark, x+u, y+v, z, 5); }
    };
    for(const x of [3.3, 1.8, 0.3]) flg(x, FY, FZ, 'x', 0.07);
    flg(WX, FY, -3.0+0.4, 'z', 0.07);
    for(const z of [-3.2, 3.2]) flg(TX+2.2, 1.0, z, 'z', 0.065);
    for(const x of [-0.3, 1.0]) flg(x, 0.75, SEPZ, 'x', 0.06);
    for(const x of [-5.6, -6.8]) flg(x, 1.3, 6.25, 'x', 0.06);
    // gas scrubber beside the separator (small vertical vessel on legs)
    {
      const gx = -2.75, gz = 1.0, r = 0.22;
      for(let k=0;k<3;k++){ const a = k/3*PI*2; bar([gx+Math.cos(a)*0.28, PAD+0.24, gz+Math.sin(a)*0.28], [gx+Math.cos(a)*0.18, 0.95, gz+Math.sin(a)*0.18], 0.05, 0.05, pjD); }
      cY(r, 1.5, vesM, gx, 0.9, gz, 14);
      add(new THREE.SphereGeometry(r, 14, 6, 0, PI*2, 0, PI/2), vesM, gx, 2.4, gz);
      add(new THREE.SphereGeometry(r, 14, 6, 0, PI*2, PI/2, PI/2), vesM, gx, 0.9, gz);
      run([[gx, 2.6, gz], [gx, 2.85, gz], [gx, 2.85, SEPZ], [VX-0.4, 2.85, SEPZ]], 0.035);
      cX(0.03, 0.15, steel, gx-r-0.05, 1.6, gz, 6); cX(0.06, 0.03, M(0xe8e8e0), gx-r-0.14, 1.6, gz, 10);
      valve(gx, 0.66, gz+0.0, 'y', 0.035);
    }
    // pumpjack: extra bearing bolts, Samson diagonals + gussets, skid diagonals
    for(const s of [-1,1]){
      const z = PZ + s*0.96;
      for(const [px, py] of [PIN, [EQX, EQY]]) for(const dx of [-0.09, 0.09]) for(const dy of [-0.09, 0.09]) cZ(0.02, 0.18, dark, px+dx, py+dy, z, 5);
      // diagonal between front leg and rear leg
      bar([3.15-0.45, SKY1+1.15, PZ+s*(0.72-0.15)], [-0.15+0.48, SKY1+1.2, PZ+s*0.06], 0.06, 0.06, pj);
      add(box(0.3, 0.3, 0.02, 0.004), pjD, 3.0, SKY1+0.2, PZ+s*0.8);
    }
    for(const dx of [-0.17, 0.17]) for(const dz of [-0.24, 0.24]) cY(0.022, 0.12, dark, EQX+dx, EQY+0.1, PZ+dz, 5);
    for(const [a, b] of [[[-4.3, PZ-0.7], [-2.95, PZ+0.7]], [[0.6, PZ-0.7], [2.1, PZ+0.7]]]) bar([a[0], SKY1-0.03, a[1]], [b[0], SKY1-0.03, b[1]], 0.08, 0.05, pj);
    // catwalk under-deck cross channels + stair base plates
    for(let z=CZ0+0.4; z<CZ1; z+=1.2) add(box(CW+0.06, 0.1, 0.08, 0.008), galv, CWX, CWY-0.07, z);
    for(const z of [SZ0, SZ1]){ add(box(0.3, 0.03, 0.3, 0.005), galv, SX1-0.05, PAD+0.015, z); for(const dx of [-0.1, 0.1]) cY(0.018, 0.06, dark, SX1-0.05+dx, PAD+0.015, z, 5); }
    // truck extras: plate, tie-downs, stake pockets, wipers, antenna, side markers, tow hooks
    {
      const T = group(4.05, PAD, 5.2); T.rotation.y = PI;
      add(box(0.02, 0.15, 0.3, 0.004), white, 3.06, 0.62, 0, T);
      for(const s of [-1,1]){
        for(const x of [-1.25, -2.0, -2.75]) add(box(0.06, 0.02, 0.06, 0.004), dark, x, 1.385, s*0.96, T);
        add(box(0.05, 0.03, 0.03, 0.004), M(0xe08a1e), 2.6, 1.0, s*1.01, T);
        add(box(0.05, 0.03, 0.03, 0.004), M(0xb5221a), -2.8, 1.25, s*1.01, T);
        add(box(0.08, 0.06, 0.04, 0.005), M(0xd0d0d0), 3.05, 0.5, s*0.55, T);
        add(box(0.03, 0.02, 0.5, 0.003), dark, 0.98, 1.38, s*0.32, T).rotation.y = s*0.2;
        add(box(0.09, 0.06, 0.04, 0.004), dark, -1.3, 1.6, s*0.97, T);
      }
      cY(0.006, 0.6, dark, 1.7, 1.3, 0.85, 3, T);
      add(box(0.14, 0.1, 0.02, 0.003), dark, -2.97, 1.0, 0, T);
    }
    // ESD push station + H2S monitor with beacon on posts
    for(const [x, z, kind] of [[10.6, 2.9, 'esd'], [-0.6, 6.3, 'h2s'], [4.6, -6.6, 'h2s']]){
      cY(0.04, 1.6, steel, x, PAD, z, 8);
      add(box(0.18, 0.18, 0.04, 0.005), steel, x, PAD+1.2, z+0.04);
      if(kind === 'esd'){ add(box(0.22, 0.26, 0.14, 0.01), M(0xc8281e), x, PAD+1.2, z+0.12); cZ(0.05, 0.06, yellow, x, PAD+1.2, z+0.21, 10); }
      else { add(box(0.22, 0.3, 0.14, 0.01), M(0xd9d9d2), x, PAD+1.2, z+0.12); cY(0.05, 0.12, M(0xe0761c), x, PAD+1.6, z, 10); add(box(0.08, 0.06, 0.02, 0.003), glass, x, PAD+1.26, z+0.2); }
    }
    // spill kit drum + extinguisher at the wellhead side
    cY(0.3, 0.9, yellow, 7.6, PAD, -4.0, 14); cY(0.31, 0.05, dark, 7.6, PAD+0.9, -4.0, 14);
    cY(0.04, 1.1, steel, 6.9, PAD, -2.6, 6); cY(0.09, 0.45, red, 6.9, PAD+0.45, -2.49, 10); add(box(0.12, 0.04, 0.16, 0.005), steel, 6.9, PAD+0.7, -2.55);
    // lease-road caliche windrows along both edges
    for(const z of [3.05, 7.35]) frustum([[1.2, z-0.25], [10.3, z-0.25], [10.3, z+0.25], [1.2, z+0.25]], [[1.4, z-0.08], [10.2, z-0.08], [10.2, z+0.08], [1.4, z+0.08]], PAD-0.01, PAD+0.12, paint(0xc4b48f));
    // loose caliche stones scattered over the pad and berm
    const stoneM = [paint(0xbfb08c), paint(0xd9cfb4), paint(0xa99c80)];
    const clear = (x, z) => {
      const boxes = [[-11.4,-5.2,-7.1,7.1],[-4.6,3.5,PZ-1.6,PZ+1.6],[-3.4,-0.8,-1.4,3.8],[0.7,7.4,4.0,6.4],[6.7,10.3,-2.0,0.1],[4.2,6.1,-5.2,-3.4],[6.6,7.8,-7.0,-5.8],[-5.5,-3.7,4.1,5.9],[-1.1,0.3,4.3,5.5],[-7.9,-0.5,6.4,7.6],[0.0,1.2,2.8,4.0],[10.3,12,2.9,7.5]];
      return !boxes.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3]);
    };
    let placed = 0, guard = 0;
    while(placed < 210 && guard++ < 3000){
      const x = -11.4 + rnd()*22.8, z = -8.4 + rnd()*16.8;
      if(!clear(x, z)) continue;
      const s = 0.05 + rnd()*0.09;
      const st = add(new THREE.DodecahedronGeometry(s, 0), stoneM[placed%3], x, PAD+s*0.25, z);
      st.scale.y = 0.45; st.rotation.y = rnd()*3;
      placed++;
    }
  }

  // =====================================================================
  // 20. LAST DETAIL PASS
  // =====================================================================
  {
    // gearbox side ribs + belt guard louvres and hinges
    for(const s of [-1,1]) for(let k=0;k<5;k++) add(box(0.05, 0.6, 0.05, 0.005), pj, -2.95+k*0.4, 1.55, PZ+s*0.52);
    for(let k=0;k<6;k++) add(box(0.5, 0.03, 0.02, 0.003), dark, (MX+INP[0])/2+0.05, 1.2+k*0.11, PZ+1.18);
    for(const dy of [-0.25, 0.25]) add(box(0.06, 0.1, 0.05, 0.005), dark, INP[0]+0.62, INP[1]+dy, PZ+1.1);
    // brake drum spokes + motor nameplate face
    for(let k=0;k<4;k++){ const a = k/4*PI; const m = add(box(0.6, 0.04, 0.04, 0.004), dark, INP[0], INP[1], PZ-0.84); m.rotation.z = a; }
    // warning signs on the crank guards
    for(const s of [-1,1]){ add(box(0.5, 0.35, 0.02, 0.004), yellow, -2.6, PAD+1.0, PZ+s*1.53); add(box(0.4, 0.08, 0.01, 0.003), dark, -2.6, PAD+1.05, PZ+s*1.545); }
    add(box(0.02, 0.18, 0.3, 0.004), galv, 2.4, 2.6, PZ+0.48);
    // casing pressure gauges
    for(const s of [-1,1]){ cY(0.015, 0.18, steel, WX, WB+0.24, PZ+s*0.62, 5); cZ(0.06, 0.03, M(0xe8e8e0), WX, WB+0.48, PZ+s*0.62, 10); }
    // treater burner fuel-gas train: scrubber → regulators → burner
    run([[-2.75, 1.7, 1.22], [-2.75, 1.7, 1.62], [-1.12, 1.7, 1.62], [-1.12, 1.7, 2.21]], 0.025);
    for(const x of [-2.4, -1.95]){ cY(0.02, 0.12, steel, x, 1.7, 1.62, 5); cY(0.08, 0.05, M(0x2f6aa8), x, 1.82, 1.62, 10); add(new THREE.SphereGeometry(0.08, 10, 4, 0, PI*2, 0, PI/2), M(0x2f6aa8), x, 1.87, 1.62); }
    add(box(0.08, 0.08, 0.1, 0.005), red, -1.6, 1.7, 1.62);
    // combustor ladder
    {
      const fx = -4.6, fz = 5.0, lx = fx+0.62;
      for(const dz of [-0.2, 0.2]) cY(0.02, 4.3, galv, lx, PAD+0.14, fz+dz, 5);
      for(let y=0.5; y<4.4; y+=0.32) rod([lx, y, fz-0.2], [lx, y, fz+0.2], 0.013, galv, 4);
      for(const y of [1.4, 2.8, 4.2]) rod([lx, y, fz], [fx+0.5, y, fz], 0.02, galv, 4);
    }
    // tank level-gauge float cables and tape heads
    tanks.forEach((g) => {
      const phi = -0.95, r = TR+0.1;
      rod([r*Math.cos(phi), TT+0.0, r*Math.sin(phi)], [r*Math.cos(phi), TB+0.3, r*Math.sin(phi)], 0.006, dark, 3, g);
      const m = add(box(0.1, 0.1, 0.12, 0.01), dark, (TR+0.1)*Math.cos(phi), TB+0.3, (TR+0.1)*Math.sin(phi), g); m.rotation.y = -phi;
    });
    // tank battery ID sign on the berm front
    for(const dz of [-0.5, 0.5]) cY(0.035, 1.6, steel, -5.0, PAD, 0.9+dz, 6);
    add(box(0.04, 0.55, 1.2, 0.01), white, -4.97, PAD+1.3, 0.9);
    add(box(0.02, 0.1, 1.1, 0.003), team, -4.94, PAD+1.5, 0.9);
    for(const y of [1.32, 1.2, 1.1]) add(box(0.01, 0.05, 0.8, 0.003), dark, -4.94, PAD+y, 0.9);
    // load-out hose on a rack
    cY(0.03, 1.0, steel, -4.25, PAD, -2.25, 6);
    rod([-4.25, PAD+0.9, -2.25], [-4.25, PAD+0.9, -2.0], 0.02, steel, 4);
    add(new THREE.TorusGeometry(0.22, 0.05, 6, 14), black, -4.25, PAD+0.7, -2.02);
    // vessel leg base plates
    for(let k=0;k<4;k++){ const a = k*PI/2+PI/4; add(box(0.16, 0.02, 0.16, 0.003), pjD, VX+Math.cos(a)*0.5, PAD+0.19, SEPZ+Math.sin(a)*0.5); }
    for(let k=0;k<4;k++){ const a = k*PI/2+PI/4; add(box(0.2, 0.02, 0.2, 0.003), pjD, -4.6+Math.cos(a)*0.72, PAD+0.15, 5.0+Math.sin(a)*0.72); }
    // no-trespassing signs on the cattle-guard gate posts
    for(const z of [GZ0-0.1, GZ1+0.1]){ add(box(0.02, 0.3, 0.4, 0.004), white, FX1+0.11, PAD+1.3, z); add(box(0.01, 0.06, 0.3, 0.003), red, FX1+0.125, PAD+1.38, z); add(box(0.01, 0.04, 0.3, 0.003), dark, FX1+0.125, PAD+1.24, z); }
    // more loose stones on the pad
    let placed = 0, guard = 0;
    const stoneM = [paint(0xbfb08c), paint(0xd9cfb4), paint(0xa99c80)];
    const boxes = [[-11.4,-5.2,-7.1,7.1],[-4.6,3.5,PZ-1.6,PZ+1.6],[-3.4,-0.8,-1.4,3.8],[0.7,7.4,4.0,6.4],[6.7,10.3,-2.0,0.1],[4.2,6.1,-5.2,-3.4],[6.6,7.8,-7.0,-5.8],[-5.5,-3.7,4.1,5.9],[-1.1,0.3,4.3,5.5],[-7.9,-0.5,6.4,7.6],[0.0,1.2,2.8,4.0],[10.3,12,2.9,7.5]];
    while(placed < 150 && guard++ < 3000){
      const x = -11.4 + rnd()*22.8, z = -8.4 + rnd()*16.8;
      if(boxes.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])) continue;
      const s = 0.04 + rnd()*0.07;
      const st = add(new THREE.DodecahedronGeometry(s, 0), stoneM[placed%3], x, PAD+s*0.25, z);
      st.scale.y = 0.45; st.rotation.y = rnd()*3;
      placed++;
    }
    // gravel on the berm crest
    for(let k=0;k<40;k++){
      const t = rnd(), side = k%4, s = 0.06+rnd()*0.06;
      let x, z;
      if(side===0){ x = -5.65; z = -6.6+t*13.2; } else if(side===1){ x = -10.95; z = -6.6+t*13.2; }
      else if(side===2){ z = -6.65; x = -10.9+t*5.2; } else { z = 6.65; x = -10.9+t*5.2; }
      const st = add(new THREE.DodecahedronGeometry(s, 0), stoneM[k%3], x, PAD+0.53, z); st.scale.y = 0.5;
    }
  }

  // =====================================================================
  // 21. TOUCHES: test stations, gate, chime rings, berm-foot weeds
  // =====================================================================
  {
    // cathodic-protection test stations where the lines go underground
    for(const [x,z] of [[2.35, -0.75], [10.45, -0.3], [3.4, -7.4]]){ cY(0.05, 0.9, M(0xe9e7df), x, PAD, z, 8); cY(0.07, 0.1, M(0x2e6b3a), x, PAD+0.9, z, 8); }
    // tank bottom chime rings
    for(const tz of TZS) cY(TR+0.03, 0.06, tankM, TX, TB, tz, 32);
    // self-closing safety gate at the top of the stairs
    rod([SX0-0.02, CWY+0.6, SZ0+0.02], [SX0-0.02, CWY+0.6, SZ1-0.02], 0.02, yellow, 5);
    rod([SX0-0.02, CWY+1.0, SZ0+0.02], [SX0-0.02, CWY+1.0, SZ1-0.02], 0.02, yellow, 5);
    cY(0.03, 0.1, dark, SX0-0.02, CWY+0.75, SZ0+0.05, 6);
    // crossarm through-bolts
    for(const dx of [-0.5, 0.5]) cZ(0.02, 0.2, dark, 3.0+dx, 9.0, -8.0, 5);
    cZ(0.025, 0.4, dark, 3.0, 9.0, -8.0, 5);
    // weeds along the outer foot of the berm
    for(let k=0;k<26;k++){
      const t = rnd(); let x, z;
      if(k%2){ x = -5.15-rnd()*0.1; z = -6.6+t*13.2; } else { z = (rnd()<0.5 ? -1 : 1)*(7.12+rnd()*0.1); x = -11.0+t*5.5; }
      if(x > -6.9 && z > 6.0) continue;
      const h = 0.2+rnd()*0.2; add(new THREE.ConeGeometry(0.1+rnd()*0.06, h, 5), paint(rnd()<0.5 ? 0x8c8a55 : 0x7a7d4a), x, PAD+h/2, z);
    }
  }
}});
