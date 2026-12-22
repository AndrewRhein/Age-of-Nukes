// 9K51M Tornado-G — 122 mm MRL on the Ural-4320 6x6 chassis.
// Built from scratch: long bonnet ahead of the cab, separate round wings, 3-axle running gear,
// rear turntable with elevating 40-tube pack resting on a travel lock.
registerVehicle({ id:'tornado-g', nation:'Russia', name:'9K51M Tornado-G', role:'122 mm multiple rocket launcher (Ural 6×6)', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats, team} = K;
  const body  = paint(0x535a3a);           // greyish Russian green
  const bodyD = paint(0x454b30);           // shaded green for under-structure
  const seam  = M(0x2b2f21);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const amber = M(0xc9862c), red = mats.red, white = M(0xe8e6dc), cable = M(0x3b3a34);
  const PI = Math.PI;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  // rod between two points (cylinder)
  function rod(a, b, r, mat, seg=8, parent){
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A);
    const m = add(cyl(r, r, d.length(), seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(V3(0,1,0), d.normalize());
    return m;
  }
  const sides = [-1, 1];

  // ================= CHASSIS FRAME =================
  sides.forEach(s => add(box(7.0, 0.26, 0.1, 0.02), bodyD, -0.12, 0.95, s*0.45).name = 'frameRail');
  [3.3, 1.9, -0.25, -1.75, -3.45].forEach(x => add(box(0.12, 0.18, 0.86, 0.02), bodyD, x, 0.95, 0));

  // ================= RUNNING GEAR =================
  const AX = [2.55, -1.05, -2.45], WZ = 0.97, R = 0.6;
  function wheel(x, z, parent){
    const o = Math.sign(z) || 1;
    const t = add(cyl(R, R, 0.44, 18), rubber, x, R, z, parent); t.rotation.x = PI/2; t.name = 'tyre';
    // tread shoulders (slightly smaller rings give a lugged edge)
    const sh = add(cyl(R-0.03, R-0.03, 0.47, 9), rubber, x, R, z, parent); sh.rotation.x = PI/2; sh.rotation.y = PI/9;
    const rim = add(cyl(0.35, 0.37, 0.06, 12), body, x, R, z + o*0.205, parent); rim.rotation.x = PI/2;
    const nuts = add(new THREE.TorusGeometry(0.22, 0.026, 4, 10), steel, x, R, z + o*0.24, parent);
    const hub = add(cyl(0.13, 0.17, 0.14, 8), steel, x, R, z + o*0.27, parent); hub.rotation.x = PI/2;
    // central tyre-inflation fitting on the hub cap + its hose to the rim
    const fit = add(cyl(0.045, 0.045, 0.1, 6), dark, x, R, z + o*0.36, parent); fit.rotation.x = PI/2;
    const hose = add(box(0.035, 0.26, 0.035, 0.008), dark, x, R + 0.15, z + o*0.3, parent);
    return t;
  }
  AX.forEach(x => sides.forEach(s => wheel(x, s*WZ)));
  // axles, differentials, half-shaft hubs
  AX.forEach(x => {
    const a = add(cyl(0.08, 0.08, 1.7, 8), bodyD, x, R, 0); a.rotation.x = PI/2;
    add(box(0.42, 0.36, 0.42, 0.06), bodyD, x, R, 0.12).name = 'diff';
  });
  // front leaf springs and rear balancer (bogie) springs
  sides.forEach(s => {
    add(box(1.45, 0.1, 0.09, 0.02), steel, 2.55, 0.76, s*0.5);
    add(box(0.12, 0.18, 0.1, 0.02), bodyD, 2.55, 0.68, s*0.5);
    add(box(1.75, 0.12, 0.1, 0.02), steel, -1.75, 0.7, s*0.55);
    const tr = add(cyl(0.12, 0.12, 0.16, 8), bodyD, -1.75, 0.8, s*0.55); tr.rotation.x = PI/2;
    add(box(0.18, 0.22, 0.1, 0.02), bodyD, -1.75, 0.92, s*0.5);   // trunnion bracket to the frame
  });
  // propeller shafts
  rod([2.3, 0.62, 0.1], [-0.85, 0.62, 0.1], 0.05, dark);
  rod([-1.25, 0.62, 0.1], [-2.25, 0.62, 0.1], 0.05, dark);
  add(box(0.55, 0.4, 0.5, 0.05), bodyD, 0.6, 0.78, 0.1).name = 'transferCase';

  // ================= FRONT END =================
  // bumper on frame horns
  add(box(0.18, 0.22, 2.36, 0.03), body, 3.58, 0.8, 0).name = 'bumper';
  sides.forEach(s => add(box(0.25, 0.16, 0.12, 0.02), bodyD, 3.44, 0.85, s*0.45));
  // tow hooks
  sides.forEach(s => {
    add(box(0.16, 0.1, 0.1, 0.02), steel, 3.72, 0.8, s*0.62);
    const h = add(new THREE.TorusGeometry(0.075, 0.026, 5, 8, PI*1.3), steel, 3.84, 0.8, s*0.62);
    h.rotation.z = -PI*0.15;
  });
  // winch drum behind the bumper, with fairlead in the bumper and cable
  const wd = add(cyl(0.12, 0.12, 0.72, 10), cable, 3.33, 0.78, 0); wd.rotation.x = PI/2;
  sides.forEach(s => { const f = add(cyl(0.17, 0.17, 0.04, 10), steel, 3.33, 0.78, s*0.38); f.rotation.x = PI/2; });
  add(box(0.06, 0.1, 0.26, 0.015), steel, 3.68, 0.8, 0).name = 'fairlead';
  // tactical number plate
  add(box(0.03, 0.12, 0.42, 0.01), white, 3.68, 0.83, -0.65);
  add(box(0.02, 0.06, 0.1, 0.005), dark, 3.695, 0.83, -0.78);

  // bonnet (side profile extruded across), engine ahead of the cab
  extrude([[1.6,0.98],[3.42,0.98],[3.42,1.74],[3.34,1.8],[1.6,1.87]], 1.12, body, 0, undefined, 0.04).name = 'bonnet';
  add(box(1.75, 0.02, 0.03, 0.005), seam, 2.5, 1.845, 0);               // bonnet centre hinge
  // grille: dark backing, frame and vertical slats
  add(box(0.04, 0.72, 0.98, 0.01), dark, 3.43, 1.36, 0);
  add(box(0.08, 0.07, 1.08, 0.02), body, 3.44, 1.74, 0);
  add(box(0.08, 0.07, 1.08, 0.02), body, 3.44, 1.0, 0);
  for(let i=0;i<9;i++) add(box(0.07, 0.68, 0.045, 0.01), body, 3.45, 1.37, -0.44 + i*0.11);
  // bonnet side louvres, latches, team stripe
  sides.forEach(s => {
    for(let i=0;i<5;i++) add(box(0.04, 0.26, 0.02, 0.005), dark, 1.76 + i*0.09, 1.6, s*0.567);
    [2.3, 3.15].forEach(x => add(box(0.07, 0.06, 0.04, 0.01), steel, x, 1.78, s*0.565));
    add(box(1.05, 0.12, 0.02, 0.005), team, 2.78, 1.66, s*0.57);
  });
  // separate rounded front wings over the front wheels
  function arch(cx, cy, rx, ry, a0, a1, n){ const p = []; for(let i=0;i<=n;i++){ const a = a0 + (a1-a0)*i/n; p.push([cx + Math.cos(a)*rx, cy + Math.sin(a)*ry]); } return p; }
  const outer = arch(2.55, 0.62, 0.98, 0.9, 0.24, PI-0.24, 10);
  const inner = arch(2.55, 0.62, 0.86, 0.78, PI-0.22, 0.22, 10);
  sides.forEach(s => {
    extrude(outer.concat(inner), 0.64, body, s*0.88, undefined, 0.03).name = 'wing';
    // headlight pod set into the wing front, lens, guard bar
    const hl = add(cyl(0.11, 0.12, 0.18, 10), body, 3.38, 1.18, s*0.88); hl.rotation.z = PI/2;
    const ln = add(cyl(0.09, 0.09, 0.03, 10), lamp, 3.48, 1.18, s*0.88); ln.rotation.z = PI/2;
    add(box(0.03, 0.03, 0.26, 0.005), steel, 3.5, 1.24, s*0.88);
    // side marker / indicator and blackout light on the wing top
    add(box(0.08, 0.06, 0.06, 0.01), amber, 3.3, 1.36, s*1.08);
    add(box(0.12, 0.07, 0.1, 0.015), dark, 2.95, 1.53, s*0.7);
    // mud flap behind the front wheel
    add(box(0.04, 0.5, 0.44, 0.01), rubber, 1.66, 0.82, s*0.95);
  });

  // ================= CAB =================
  add(box(1.17, 0.86, 2.24, 0.05), body, 1.035, 1.49, 0).name = 'cabLower';
  K.frustum([[0.45,-1.1],[1.62,-1.1],[1.62,1.1],[0.45,1.1]], [[0.5,-1.04],[1.45,-1.04],[1.45,1.04],[0.5,1.04]], 1.92, 2.52, body).name = 'cabUpper';
  add(box(1.06, 0.09, 2.14, 0.04), body, 0.97, 2.56, 0).name = 'cabRoof';
  // windscreen split in two + centre post + wipers
  const ws = Math.atan(0.17/0.6);
  sides.forEach(s => {
    const g = add(box(0.03, 0.5, 0.96, 0.01), glass, 1.548, 2.215, s*0.51); g.rotation.z = ws;
    const w = add(box(0.02, 0.36, 0.03, 0.005), dark, 1.59, 2.1, s*0.45); w.rotation.z = ws - 0.5;
  });
  const cp = add(box(0.05, 0.62, 0.06, 0.01), body, 1.545, 2.22, 0); cp.rotation.z = ws;
  // side door windows, rear quarter windows, door seams, handles, team stripe on doors
  const sw = Math.atan(0.06/0.6);
  sides.forEach(s => {
    const dw = add(box(0.55, 0.44, 0.03, 0.01), glass, 1.13, 2.2, s*1.083); dw.rotation.x = -s*sw;
    const qw = add(box(0.2, 0.36, 0.03, 0.01), glass, 0.66, 2.2, s*1.08); qw.rotation.x = -s*sw;
    add(box(0.03, 0.82, 0.02, 0.005), seam, 0.8, 1.5, s*1.125);
    add(box(0.03, 0.82, 0.02, 0.005), seam, 1.58, 1.5, s*1.125);
    add(box(0.14, 0.04, 0.05, 0.01), steel, 0.92, 1.8, s*1.135);
    add(box(0.7, 0.15, 0.02, 0.005), team, 1.19, 1.58, s*1.128);
    // grab handle on the cab rear corner
    add(box(0.04, 0.5, 0.04, 0.01), steel, 0.5, 1.6, s*1.14);
    // two-step boarding ladder under the door
    add(box(0.42, 0.04, 0.22, 0.01), steel, 1.18, 0.82, s*1.02);
    add(box(0.42, 0.04, 0.22, 0.01), steel, 1.18, 0.5, s*1.02);
    add(box(0.04, 0.6, 0.04, 0.01), dark, 0.98, 0.75, s*1.02);
    add(box(0.04, 0.6, 0.04, 0.01), dark, 1.38, 0.75, s*1.02);
    // mirrors on two arms
    rod([1.6, 1.95, s*1.1], [1.75, 2.06, s*1.3], 0.016, steel, 5);
    rod([1.5, 2.4, s*1.04], [1.75, 2.32, s*1.3], 0.016, steel, 5);
    add(box(0.05, 0.36, 0.2, 0.015), dark, 1.76, 2.19, s*1.32);
  });
  add(box(0.02, 0.3, 0.7, 0.008), glass, 0.475, 2.25, 0);                // rear window
  // roof marker lights and radio antenna with base
  [-0.5, 0, 0.5].forEach(z => add(box(0.06, 0.05, 0.08, 0.01), amber, 1.42, 2.62, z));
  add(cyl(0.06, 0.08, 0.1, 8), dark, 0.6, 2.65, -0.85);
  add(cyl(0.008, 0.012, 1.2, 4), dark, 0.6, 3.3, -0.85);
  add(cyl(0.07, 0.07, 0.04, 8), dark, 0.9, 2.62, 0.6);  // satnav antenna puck
  // folding armoured shields: windscreen shutters hinged at the roof front, swung up onto the roof
  const hinge = add(cyl(0.03, 0.03, 2.0, 6), steel, 1.47, 2.62, 0); hinge.rotation.x = PI/2;
  sides.forEach(s => {
    const sh = add(box(0.64, 0.035, 0.96, 0.012), body, 1.17, 2.7, s*0.51); sh.rotation.z = -0.16;
    add(box(0.05, 0.08, 0.05, 0.01), steel, 0.95, 2.67, s*0.75);          // rest stop on roof
    add(box(0.08, 0.02, 0.4, 0.005), seam, 1.25, 2.74, s*0.51).rotation.z = -0.16; // stiffener
    // side window shutters, hinged at the top of the doors and raised outwards
    const hs = add(cyl(0.02, 0.02, 0.62, 6), steel, 1.1, 2.5, s*1.06); hs.rotation.z = PI/2;
    const ss = add(box(0.6, 0.03, 0.4, 0.01), body, 1.1, 2.66, s*1.18); ss.rotation.x = s*0.9;
  });

  // ================= MID CHASSIS: tanks, boxes, spare wheel =================
  // fuel tank (left) with straps and cap
  const ft = add(cyl(0.24, 0.24, 1.1, 10), body, 0.2, 0.86, -0.85); ft.rotation.z = PI/2; ft.name = 'fuelTank';
  [-0.15, 0.55].forEach(x => { const st = add(new THREE.TorusGeometry(0.25, 0.018, 4, 10), dark, x, 0.86, -0.85); st.rotation.y = PI/2; });
  add(cyl(0.05, 0.05, 0.06, 8), dark, 0.4, 1.12, -0.85);
  add(box(0.08, 0.3, 0.36, 0.01), bodyD, 0.2, 1.0, -0.56);               // tank bracket to frame
  // battery box (right) with lid and air reservoir
  add(box(0.6, 0.38, 0.42, 0.03), body, 0.15, 0.88, 0.8).name = 'batteryBox';
  add(box(0.64, 0.04, 0.46, 0.01), bodyD, 0.15, 1.08, 0.8);
  [-0.05, 0.35].forEach(x => add(box(0.04, 0.08, 0.04, 0.01), steel, x, 0.98, 1.02));
  const ar = add(cyl(0.11, 0.11, 0.6, 8), bodyD, 0.15, 0.6, 0.62); ar.rotation.z = PI/2;
  // spare wheel upright on its carrier behind the cab
  const sp = add(cyl(R, R, 0.44, 18), rubber, 0.1, 1.74, 0); sp.rotation.z = PI/2; sp.name = 'spare';
  const sr = add(cyl(0.35, 0.35, 0.47, 12), body, 0.1, 1.74, 0); sr.rotation.z = PI/2;
  const sh2 = add(cyl(0.12, 0.12, 0.56, 8), steel, 0.1, 1.74, 0); sh2.rotation.z = PI/2;
  sides.forEach(s => add(box(0.1, 0.9, 0.1, 0.02), bodyD, 0.1, 1.5, s*0.66));  // carrier posts on the frame
  add(box(0.1, 0.1, 1.42, 0.02), bodyD, 0.1, 1.98, 0);                          // carrier top bar
  add(box(0.12, 0.12, 1.1, 0.02), bodyD, 0.1, 1.1, 0);                          // carrier base

  // ================= REAR PLATFORM =================
  sides.forEach(s => add(box(3.35, 0.16, 0.14, 0.02), bodyD, -1.92, 1.16, s*0.45));   // subframe
  add(box(3.4, 0.08, 2.36, 0.02), body, -1.92, 1.28, 0).name = 'deck';
  sides.forEach(s => {
    add(box(3.4, 0.12, 0.05, 0.015), body, -1.92, 1.26, s*1.19);                       // deck edge rail
    [-0.3, -1.75, -3.55].forEach(x => add(box(0.06, 0.12, 0.6, 0.01), bodyD, x, 1.18, s*0.86)); // outriggers
    add(box(0.05, 0.55, 0.42, 0.01), rubber, -3.15, 0.97, s*WZ);                       // rear mud flaps
    add(box(0.12, 0.1, 0.5, 0.01), bodyD, -3.15, 1.2, s*WZ);
    // tail light cluster on bracket
    add(box(0.08, 0.14, 0.32, 0.015), dark, -3.66, 1.1, s*0.9);
    add(box(0.03, 0.08, 0.1, 0.01), red, -3.71, 1.1, s*0.84);
    add(box(0.03, 0.08, 0.1, 0.01), amber, -3.71, 1.1, s*0.97);
    // stowed rear stabiliser jacks: bracket, cylinder, screw, foot pad
    add(box(0.26, 0.2, 0.26, 0.02), bodyD, -3.45, 1.14, s*0.95);
    add(cyl(0.09, 0.09, 0.55, 8), steel, -3.45, 0.84, s*0.95);
    add(cyl(0.05, 0.05, 0.22, 6), dark, -3.45, 0.5, s*0.95);
    add(cyl(0.16, 0.16, 0.05, 8), steel, -3.45, 0.38, s*0.95);
    add(box(0.06, 0.06, 0.18, 0.01), steel, -3.45, 1.02, s*0.95 - s*0.14).rotation.x = PI/2; // locking pin
  });
  // rear crossmember, towing pintle and tactical plate
  add(box(0.14, 0.22, 2.0, 0.03), body, -3.6, 1.03, 0);
  add(box(0.22, 0.12, 0.16, 0.02), steel, -3.73, 0.92, 0);
  add(new THREE.TorusGeometry(0.07, 0.02, 4, 8), steel, -3.83, 0.92, 0).rotation.x = PI/2;
  add(box(0.03, 0.12, 0.42, 0.01), white, -3.68, 1.05, -0.55);
  // jerrycans in a rack on the deck front corner
  [0.82, 1.0].forEach(z => add(box(0.32, 0.45, 0.16, 0.03), mats.olive, -0.55, 1.55, z));
  add(box(0.36, 0.04, 0.4, 0.01), dark, -0.55, 1.66, 0.91);

  // ================= LAUNCHER =================
  const TX = -2.3;
  add(cyl(0.72, 0.76, 0.12, 16), bodyD, TX, 1.38, 0).name = 'turntableRing';
  add(cyl(0.66, 0.66, 0.1, 16), steel, TX, 1.49, 0).name = 'traverseBearing';
  add(box(1.5, 0.34, 1.2, 0.04), body, TX - 0.05, 1.7, 0).name = 'traverseBase';
  // trunnion cheeks at the rear of the base
  const PX = -2.95, PY = 2.28;
  sides.forEach(s => {
    extrude([[-3.25,1.55],[-2.45,1.55],[-2.75,2.38],[-3.15,2.38]], 0.08, body, s*0.6, undefined, 0.015);
    const tn = add(cyl(0.1, 0.1, 0.12, 8), steel, PX, PY, s*0.68); tn.rotation.x = PI/2;
  });
  // elevating mass: cradle + 40-tube pack, pivoting at the rear trunnions
  const cr = group(PX, PY, 0);
  const EL = 0.0;
  cr.rotation.z = EL;
  const L0 = -0.5, L1 = 2.6, LM = (L0+L1)/2, LL = L1 - L0;
  sides.forEach(s => add(box(LL, 0.1, 0.12, 0.02), bodyD, LM, 0.0, s*0.6, cr));            // cradle rails
  add(box(LL - 0.1, 0.04, 1.5, 0.01), bodyD, LM, 0.07, 0, cr);                            // bottom plate
  // pack side frames (lower panel) with team stripe
  sides.forEach(s => {
    add(box(LL, 0.34, 0.05, 0.02), body, LM, 0.24, s*0.745, cr);
    add(box(LL - 0.4, 0.13, 0.02, 0.005), team, LM, 0.25, s*0.775, cr);
    [0.2, 1.05, 1.9].forEach(x => add(box(0.06, 0.06, 0.03, 0.01), seam, x, 0.38, s*0.775, cr));
  });
  // inner tube core, top row of tubes and the outer tubes of row 3
  add(box(LL - 0.06, 0.46, 1.2, 0.01), dark, LM, 0.36, 0, cr);
  const TR = 0.066, TS = 0.148, rowY = i => 0.17 + i*0.15;
  for(let j=0;j<10;j++){
    const t = add(cyl(TR, TR, LL - 0.02, 10), body, LM, rowY(3), (j-4.5)*TS, cr); t.rotation.z = PI/2;
  }
  sides.forEach(s => { const t = add(cyl(TR, TR, LL - 0.02, 10), body, LM, rowY(2), s*4.5*TS, cr); t.rotation.z = PI/2; });
  // clamping bands around the pack
  [0.05, 1.05, 2.05].forEach(x => add(box(0.08, 0.66, 1.58, 0.015), bodyD, x, 0.38, 0, cr));
  // end plates showing the tube mouths end-on
  const cv = document.createElement('canvas'); cv.width = 520; cv.height = 220;
  const g2 = cv.getContext('2d'); g2.fillStyle = '#3b3f2a'; g2.fillRect(0,0,520,220);
  for(let r=0;r<4;r++) for(let c=0;c<10;c++){
    const x = 30 + c*51.1, y = 30 + r*53;
    g2.fillStyle = '#6b6e58'; g2.beginPath(); g2.arc(x, y, 24, 0, PI*2); g2.fill();
    g2.fillStyle = '#0b0b0a'; g2.beginPath(); g2.arc(x, y, 18, 0, PI*2); g2.fill();
  }
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const endMat = M(0xffffff, {map:tex});
  [L0 - 0.01, L1 + 0.01].forEach(x => add(new THREE.BoxGeometry(0.03, 0.6, 1.48), endMat, x, 0.39, 0, cr));
  // gunner's panoramic sight on the left of the cradle
  add(box(0.2, 0.22, 0.14, 0.02), bodyD, 0.4, 0.2, -0.85, cr);
  add(cyl(0.05, 0.05, 0.18, 8), dark, 0.4, 0.4, -0.85, cr);
  add(box(0.12, 0.08, 0.1, 0.01), glass, 0.42, 0.52, -0.85, cr);
  // elevation rams from the front of the base to the cradle rails
  const toW = (lx, ly) => [PX + lx*Math.cos(EL) - ly*Math.sin(EL), PY + lx*Math.sin(EL) + ly*Math.cos(EL)];
  sides.forEach(s => {
    const [ux, uy] = toW(1.55, -0.05);
    const lo = [-1.65, 1.82, s*0.55], hi = [ux, uy, s*0.55];
    const mid = [(lo[0]+hi[0])/2, (lo[1]+hi[1])/2, s*0.55];
    rod(lo, mid, 0.075, steel, 8);
    rod(mid, hi, 0.04, M(0xb9bbb5, {roughness:0.4}), 8);
    add(box(0.16, 0.12, 0.16, 0.02), bodyD, lo[0], lo[1], lo[2]);           // lower clevis
    add(box(0.14, 0.1, 0.14, 0.02), bodyD, hi[0], hi[1], hi[2]);            // upper clevis
  });
  // elevation gear sector + traverse handwheel on the base
  extrude([[-2.6,1.86],[-1.9,1.86],[-2.2,2.15]], 0.05, steel, -0.62, undefined, 0.01);
  const hw = add(new THREE.TorusGeometry(0.13, 0.02, 4, 10), dark, -1.85, 1.75, -0.66);
  add(cyl(0.03, 0.03, 0.08, 6), dark, -1.85, 1.75, -0.62).rotation.x = PI/2;
  // travel lock: A-frame on the deck that the pack muzzle end rests on
  sides.forEach(s => add(box(0.1, 0.95, 0.1, 0.02), bodyD, -0.5, 1.8, s*0.55));
  add(box(0.14, 0.1, 1.24, 0.02), bodyD, -0.5, 2.26, 0);
  add(box(0.22, 0.04, 0.5, 0.01), rubber, -0.5, 2.31, 0);
  sides.forEach(s => rod([-0.5, 1.35, s*0.85], [-0.5, 2.05, s*0.58], 0.025, bodyD, 6)); // braces
  // operator control box on a pedestal with cable to the base
  add(box(0.08, 0.5, 0.08, 0.01), dark, -1.0, 1.57, 0.95);
  add(box(0.34, 0.36, 0.26, 0.03), body, -1.0, 1.95, 0.95).name = 'controlBox';
  add(box(0.02, 0.2, 0.18, 0.005), dark, -0.82, 1.98, 0.95);
  rod([-1.0, 1.36, 0.88], [-1.6, 1.62, 0.6], 0.02, cable, 5);

  // deck detail: tread-plate seams, stowage boxes, extinguisher, shovel, exhaust
  [-0.9, -2.0, -3.2].forEach(x => add(box(0.03, 0.02, 2.2, 0.005), seam, x, 1.325, 0));
  sides.forEach(s => {
    add(box(0.6, 0.34, 0.36, 0.03), body, -3.3, 1.49, s*0.9).name = 'stowBox';
    add(box(0.62, 0.03, 0.38, 0.01), bodyD, -3.3, 1.67, s*0.9);
    add(box(0.05, 0.08, 0.04, 0.01), steel, -3.3, 1.56, s*1.09);
  });
  add(cyl(0.07, 0.07, 0.4, 8), red, -3.0, 1.52, -0.55).name = 'extinguisher';
  add(box(0.06, 0.1, 0.1, 0.01), dark, -3.0, 1.75, -0.55);
  add(box(1.0, 0.04, 0.12, 0.01), M(0x6b5636), -2.0, 1.25, -1.24);            // shovel handle on deck edge
  add(box(0.26, 0.04, 0.2, 0.01), steel, -1.4, 1.25, -1.24);
  [-2.4, -1.5].forEach(x => add(box(0.05, 0.08, 0.06, 0.01), steel, x, 1.25, -1.22));
  const mf = add(cyl(0.13, 0.13, 0.6, 8), dark, 1.5, 0.62, 0.62); mf.rotation.z = PI/2; mf.name = 'muffler';
  rod([1.8, 0.62, 0.62], [1.9, 0.9, 0.55], 0.04, dark, 6);
  rod([1.2, 0.62, 0.62], [0.95, 0.5, 0.75], 0.04, dark, 6);
}});
