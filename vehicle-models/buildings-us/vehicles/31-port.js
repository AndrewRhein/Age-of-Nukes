// Naval yard — modern US Navy shipyard corner: graving dry dock with a patrol ship on blocks,
// rail-mounted hammerhead crane, sawtooth-roof brick fabrication shop, pump house, slipway with cradle.
// Axes: +X = front (waterfront), +Y up, +Z right. Quay deck 3 m above a thin water slab.
registerVehicle({ id:'port', name:'Naval yard', nation:'United States', role:'Builds patrol boats and light warships', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const root = K.root;
  const T = mats.team;

  // ---------- materials ----------
  const conc   = paint(0xb3afa5), concD = paint(0x928e85), concW = paint(0x77746d), concL = paint(0xcac6bc);
  const water  = M(0x1c3b40, {roughness:0.3, metalness:0.1});
  const grey   = paint(0x80888c), greyD = paint(0x60686c), greyL = paint(0x9aa1a4), deckM = paint(0x55595b);
  const hullRed= paint(0x7d3127), boot = M(0x202224);
  const brick  = paint(0x8e4a36), brickD = paint(0x6f3828), clad = paint(0xa9b2b5), roofM = paint(0x70767a);
  const trim   = paint(0xd9d7cf), white = M(0xe9e7e0), yLine = M(0xe0b22a), yellow = paint(0xdba51e), yellowD = paint(0xb7861a);
  const wood   = paint(0x6e4c2d), woodL = paint(0x9a7a4e), primer = paint(0x8a4b35), zinc = paint(0x8f9a86), rust = paint(0x7a4b33);
  const plateS = paint(0x5c5a57), galv = M(0x9fa6a8, {roughness:0.6}), pipeM = paint(0x4f6f7a);
  const steel = mats.steel, dark = mats.dark, glass = mats.glass, rubber = mats.rubber, lamp = mats.lamp, red = mats.red;

  // ---------- helpers ----------
  const B  = (w,h,d,mat,x,y,z,bev=0.04,p=root) => add(box(w,h,d,bev),mat,x,y,z,p);
  const BB = (x0,y0,z0,x1,y1,z1,mat,bev=0.04,p=root) => B(x1-x0,y1-y0,z1-z0,mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,bev,p);
  const C  = (r,h,mat,x,y,z,seg=10,p=root) => add(cyl(r,r,h,seg),mat,x,y,z,p);
  const Cx = (r,h,mat,x,y,z,seg=10,p=root) => { const m = C(r,h,mat,x,y,z,seg,p); m.rotation.z = Math.PI/2; return m; };
  const Cz = (r,h,mat,x,y,z,seg=10,p=root) => { const m = C(r,h,mat,x,y,z,seg,p); m.rotation.x = Math.PI/2; return m; };
  const UP = new THREE.Vector3(0,1,0);
  function strut(a,b,t,mat,p=root){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(t, L + t, t), mat, (A.x+Bv.x)/2, (A.y+Bv.y)/2, (A.z+Bv.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function tube(a,b,r,mat,p=root,seg=6){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+Bv.x)/2, (A.y+Bv.y)/2, (A.z+Bv.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  const lerp = (a,b,t) => a + (b-a)*t;
  // hull outline from stations: xs stern→bow, hs half-breadths (last = 0, the stem)
  function outline(xs, hs, z0){
    const pts = [];
    for(let i=0;i<xs.length;i++) pts.push([xs[i], z0 - hs[i]]);
    for(let i=xs.length-2;i>=0;i--) pts.push([xs[i], z0 + hs[i]]);
    return pts;
  }
  const mixO = (A,Bo,t) => A.map((p,i) => [lerp(p[0],Bo[i][0],t), lerp(p[1],Bo[i][1],t)]);

  const QT = 3.25;     // quay deck top
  const WT = 0.25;     // water surface

  // =====================================================================
  // STAGE 1 — lot: quay deck, water slab, dry dock basin, slipway notch
  // =====================================================================
  plate([[-22,-17],[12,-17],[12,-10],[-12,-10],[-12,0],[12,0],[12,6],[0,6],[0,12],[12,12],[12,17],[-22,17]], 0, QT, conc, root, 0.06);
  BB(12, 0, -17, 22, WT, 17, water, 0.02);
  // dock floor and stepped altars (side walls step down toward the floor)
  BB(-12, 0, -10, 11, 0.3, 0, concW, 0.02);
  BB(-12, 0, -10, 11, 2.3, -9.4, concD, 0.03);  BB(-12, 0, -0.6, 11, 2.3, 0, concD, 0.03);  BB(-12, 0, -10, -11.4, 2.3, 0, concD, 0.03);
  BB(-12, 0, -10, 11, 1.35, -8.8, concD, 0.03); BB(-12, 0, -1.2, 11, 1.35, 0, concD, 0.03); BB(-12, 0, -10, -10.8, 1.35, 0, concD, 0.03);
  // floor drainage channels along each side and keel line markings
  BB(-10.8, 0.28, -8.75, 10.9, 0.33, -8.45, dark, 0.01); BB(-10.8, 0.28, -1.55, 10.9, 0.33, -1.25, dark, 0.01);
  for(let x=-10; x<=10; x+=2.5) BB(x-0.25, 0.28, -8.75, x+0.25, 0.34, -8.45, steel, 0.01);
  // copings (light concrete caps) along dock and water edges
  BB(-12.2, QT-0.15, -10.35, 11, QT+0.08, -9.95, concL, 0.03);
  BB(-12.2, QT-0.15, -0.05, 11, QT+0.08, 0.35, concL, 0.03);
  BB(-12.35, QT-0.15, -10.35, -11.95, QT+0.08, 0.35, concL, 0.03);
  BB(11.6, QT-0.15, -17, 12.15, QT+0.08, -10, concL, 0.03);
  BB(11.6, QT-0.15, 0, 12.15, QT+0.08, 6, concL, 0.03);
  BB(11.6, QT-0.15, 12, 12.15, QT+0.08, 17, concL, 0.03);
  BB(0, QT-0.15, 5.65, 11.6, QT+0.08, 6.05, concL, 0.03);
  BB(0, QT-0.15, 11.95, 11.6, QT+0.08, 12.35, concL, 0.03);

  // caisson gate (floating steel gate) at the water end
  BB(10.9, 0.3, -10, 12.2, QT+0.3, 0, greyD, 0.06);
  BB(12.2, 0.2, -9.9, 12.4, QT+0.1, -0.1, greyD, 0.03);                 // outer skin
  for(let z=-9; z<0; z+=1.5) BB(12.35, 0.25, z-0.08, 12.5, QT, z+0.08, grey, 0.02);   // stiffeners
  for(let i=0;i<3;i++) BB(12.4, 2.0, -9.6+i*3.2, 12.48, 2.55, -7.0+i*3.2, T, 0.02); // team band, segmented
  BB(10.85, QT+0.3, -10, 12.25, QT+0.4, 0, deckM, 0.02);                // walkway deck
  for(let z=-9.8; z<=0; z+=1.4){ BB(12.12, QT+0.4, z-0.03, 12.18, QT+1.4, z+0.03, yellow, 0.01); BB(10.95, QT+0.4, z-0.03, 11.01, QT+1.4, z+0.03, yellow, 0.01); }
  [[12.15, 1.38],[12.15, 0.9],[10.98, 1.38],[10.98, 0.9]].forEach(([x,h]) => BB(x-0.03, QT+h-0.03, -9.85, x+0.03, QT+h+0.03, -0.15, yellow, 0.01));
  // flooding valve hand-wheels and a small winch house on the caisson
  [-8, -2].forEach(z => { C(0.08, 0.5, steel, 11.5, QT+0.65, z, 8); const w = add(new THREE.TorusGeometry(0.28, 0.035, 5, 12), red, 11.5, QT+0.92, z); w.rotation.x = Math.PI/2; });
  BB(11.05, QT+0.4, -5.9, 12.0, QT+1.6, -4.1, greyL, 0.04); BB(11.0, QT+1.6, -6.0, 12.05, QT+1.7, -4.0, greyD, 0.02);
  BB(12.0, QT+0.6, -5.3, 12.03, QT+1.4, -4.7, dark, 0.01);

  // slipway ramp: concrete wedge running from the quay down into the water
  const SLx0 = 0, SLx1 = 20.5, slY = x => QT - (QT - 0.3) * (x - SLx0) / (SLx1 - SLx0);
  extrude([[SLx0,0],[SLx1,0],[SLx1,0.3],[SLx0,QT]], 6, concD, 9, root, 0.03);
  // slipway rails and ground ways
  [7.4, 10.6].forEach(z => {
    strut([SLx0+0.1, slY(SLx0+0.1)+0.05, z], [SLx1-0.1, slY(SLx1-0.1)+0.05, z], 0.16, steel);
    for(let x=1; x<20.2; x+=1.0) strut([x, slY(x)+0.02, z-0.25], [x, slY(x)+0.02, z+0.25], 0.08, dark);
  });
  strut([SLx0+0.1, slY(SLx0+0.1)+0.02, 9], [SLx1-0.2, slY(SLx1-0.2)+0.02, 9], 0.3, wood);   // centre launching way

  // =====================================================================
  // STAGE 2 — patrol ship on keel blocks in the dock
  // =====================================================================
  const z0 = -5;
  // keel blocks and bilge blocks
  for(let x=-9; x<=5; x+=2){
    BB(x-0.45, 0.3, z0-0.55, x+0.45, 1.05, z0+0.55, concL, 0.03);
    BB(x-0.4, 1.05, z0-0.45, x+0.4, 1.6, z0+0.45, wood, 0.02);
  }
  [-7, -3, 1].forEach(x => [-1, 1].forEach(s => {
    BB(x-0.4, 0.3, z0+s*1.0-0.3, x+0.4, 1.05, z0+s*1.0+0.3, concL, 0.03);
    BB(x-0.35, 1.05, z0+s*1.0-0.25, x+0.35, 1.6, z0+s*1.0+0.25, wood, 0.02);
  }));
  // hull: red bottom, black boot-top, haze grey topsides
  const HK = [[-9.4,-4,3,6,7.0], [1.5,1.6,1.2,0.5,0]], HW_ = [[-9.8,-4,3,7,9.0], [2.3,2.5,2.35,1.5,0]], HD = [[-10,-4,3,7,10.2], [2.5,2.7,2.6,1.9,0]];
  const OK = outline(...HK, z0), OW = outline(...HW_, z0), OD = outline(...HD, z0);
  const hb = ([xs,hs], x) => { if(x < xs[0] || x > xs[xs.length-1]) return 0; for(let i=0;i<xs.length-1;i++) if(x <= xs[i+1]) return lerp(hs[i], hs[i+1], (x-xs[i])/(xs[i+1]-xs[i])); return 0; };
  const hz = (x, y) => y <= 2.7 ? lerp(hb(HK,x), hb(HW_,x), (y-1.6)/1.1) : lerp(hb(HW_,x), hb(HD,x), (y-2.7)/1.9);
  const Ylk = 1.6, Yw = 2.7, Yd = 4.6;
  const O25 = mixO(OK, OW, (2.5-Ylk)/(Yw-Ylk)), O28 = mixO(OW, OD, (2.8-Yw)/(Yd-Yw));
  frustum(OK, O25, Ylk, 2.5, hullRed);
  frustum(O25, O28, 2.5, 2.8, boot);
  frustum(O28, OD, 2.8, Yd, grey);
  const ODi = outline([-9.85,-4,3,7,9.9], [2.35,2.55,2.45,1.75,0], z0);
  frustum(ODi, ODi, Yd, Yd+0.05, deckM);
  // hull numbers (white blocks) and draft marks near the bow
  [-1, 1].forEach(s => {
    [4.6, 5.2, 5.8].forEach(x => { const m = B(0.4, 0.75, 0.05, white, x, 3.75, z0 + s*(hz(x, 3.75) + 0.01)); m.rotation.y = s*0.19; });
    [-8.4, 4.4].forEach(x => { for(let i=0;i<4;i++){ const y = 1.85 + i*0.24; B(0.2, 0.07, 0.05, white, x, y, z0 + s*(hz(x, y) + 0.01)); } });
  });
  // anchors and hawse pipes
  [-1, 1].forEach(s => { const a = B(0.5, 0.6, 0.12, dark, 8.0, 3.9, z0 + s*(hz(8.0, 3.9) + 0.02)); a.rotation.y = s*0.45; });
  // superstructure
  const S0 = [[-4,z0-1.9],[4.2,z0-1.9],[5.2,z0],[4.2,z0+1.9],[-4,z0+1.9]];
  const S1 = [[-3.8,z0-1.65],[3.4,z0-1.65],[4.25,z0],[3.4,z0+1.65],[-3.8,z0+1.65]];
  frustum(S0, S1, Yd+0.05, 6.9, greyL);
  const BR0 = [[-1.2,z0-1.5],[2.9,z0-1.5],[3.7,z0],[2.9,z0+1.5],[-1.2,z0+1.5]];
  const BR1 = [[-1.1,z0-1.3],[2.3,z0-1.3],[2.95,z0],[2.3,z0+1.3],[-1.1,z0+1.3]];
  frustum(BR0, BR1, 6.9, 8.2, greyL);
  const BW0 = mixO(BR0, BR1, 0.25).map(([x,z]) => [x + (x>0?0.04:-0.04), z0 + (z-z0)*1.03]);
  const BW1 = mixO(BR0, BR1, 0.7).map(([x,z]) => [x + (x>0?0.04:-0.04), z0 + (z-z0)*1.03]);
  frustum(BW0, BW1, 7.22, 7.8, glass);
  BB(-1.3, 8.2, z0-1.35, 2.4, 8.3, z0+1.35, greyD, 0.02);    // bridge roof
  // side doors and portholes on the deckhouse
  [-1, 1].forEach(s => {
    BB(-2.6, Yd+0.1, z0+s*1.79-0.1, -1.8, Yd+1.9, z0+s*1.79+0.1, greyD, 0.02);
    for(let x=-3.4; x<3.2; x+=1.6) if(Math.abs(x+2.2)>0.8) Cz(0.12, 0.06, glass, x, 6.0, z0 + s*1.76, 8);
  });
  // mast: pole, yard, radar
  C(0.12, 3.6, greyL, 0.6, 10.0, z0, 8);
  strut([0.6, 8.3, z0-0.9], [0.6, 10.2, z0], 0.08, greyL); strut([0.6, 8.3, z0+0.9], [0.6, 10.2, z0], 0.08, greyL);
  BB(0.0, 9.9, z0-0.5, 1.2, 10.0, z0+0.5, greyD, 0.02);          // radar platform
  BB(0.45, 10.0, z0-0.12, 0.75, 10.35, z0+0.12, greyD, 0.02);     // radar pedestal
  BB(0.5, 10.35, z0-1.1, 0.7, 10.55, z0+1.1, white, 0.02);        // radar array
  BB(0.55, 11.1, z0-1.2, 0.65, 11.18, z0+1.2, greyL, 0.01);       // yardarm
  C(0.05, 0.8, dark, 0.6, 12.2, z0, 6); C(0.09, 0.12, lamp, 0.6, 11.85, z0, 6);
  [-1,1].forEach(s => { C(0.07, 0.1, s>0?mats.lamp:red, 0.6, 11.23, z0+s*1.1, 6); });
  // bow gun mount (25 mm), aft machine-gun mounts, RHIB on the stern
  C(0.45, 0.35, greyD, 6.4, Yd+0.22, z0, 10);
  BB(5.95, Yd+0.4, z0-0.45, 6.85, Yd+1.0, z0+0.45, greyL, 0.06);
  Cx(0.06, 1.6, dark, 7.6, Yd+0.75, z0, 6);
  C(0.1, 0.08, dark, 8.4, Yd+0.75, z0, 6).rotation.z = Math.PI/2;
  [-1, 1].forEach(s => {
    C(0.08, 0.9, greyD, -4.8, Yd+0.5, z0+s*1.9, 6);
    BB(-5.05, Yd+0.95, z0+s*1.9-0.15, -4.55, Yd+1.15, z0+s*1.9+0.15, dark, 0.02);
    Cx(0.03, 0.9, dark, -4.4, Yd+1.05, z0+s*1.9, 5);
  });
  BB(-9.3, Yd+0.05, z0-1.0, -6.0, Yd+0.35, z0+1.0, greyD, 0.03);   // RHIB cradle
  const rh = outline([-9.2,-7.4,-6.1], [0.85,0.9,0], z0);
  frustum(rh.map(([x,z]) => [x, z0+(z-z0)*0.7]), rh, Yd+0.35, Yd+0.85, M(0x2a2c2d));
  BB(-8.5, Yd+0.85, z0-0.5, -7.6, Yd+1.25, z0+0.5, greyL, 0.03);
  // davit crane for the RHIB
  C(0.12, 2.0, greyL, -5.6, Yd+1.0, z0+1.6, 8);
  strut([-5.6, Yd+1.95, z0+1.6], [-7.8, Yd+2.4, z0+0.2], 0.12, greyL);
  tube([-7.8, Yd+2.35, z0+0.2], [-7.8, Yd+1.25, z0+0.2], 0.015, dark);
  // deck edge stanchions and rails
  [-1, 1].forEach(s => {
    const st = [[-9.9,2.48],[-7,2.58],[-4,2.68],[-1,2.66],[2,2.63],[4.5,2.4],[6.5,2.0],[8.2,1.25],[9.6,0.4]];
    st.forEach(([x,h]) => BB(x-0.03, Yd, z0+s*(h-0.07)-0.03, x+0.03, Yd+1.0, z0+s*(h-0.07)+0.03, greyL, 0.01));
    for(let i=0;i<st.length-1;i++){
      const a = st[i], b = st[i+1];
      strut([a[0], Yd+0.98, z0+s*(a[1]-0.07)], [b[0], Yd+0.98, z0+s*(b[1]-0.07)], 0.04, greyL);
      strut([a[0], Yd+0.55, z0+s*(a[1]-0.07)], [b[0], Yd+0.55, z0+s*(b[1]-0.07)], 0.03, greyL);
    }
  });
  // bollards / cleats on deck and the exhaust stack
  [[-9.2,1.9],[-9.2,-1.9],[7.2,1.2],[7.2,-1.2],[2,2.2],[2,-2.2]].forEach(([x,dz]) => { C(0.1, 0.3, dark, x, Yd+0.2, z0+dz, 8); });
  frustum([[-3.2,z0-0.6],[-1.6,z0-0.6],[-1.6,z0+0.6],[-3.2,z0+0.6]], [[-3.1,z0-0.5],[-1.9,z0-0.5],[-1.9,z0+0.5],[-3.1,z0+0.5]], 6.9, 8.0, greyD);
  BB(-3.0, 8.0, z0-0.4, -2.0, 8.08, z0+0.4, dark, 0.02);
  // shafts, struts, propellers and rudders (visible because the dock is dry)
  [-1, 1].forEach(s => {
    const zz = z0 + s*0.9;
    tube([-4.5, 1.6, zz], [-8.6, 1.0, zz], 0.08, steel);
    strut([-7.8, 1.12, zz], [-7.8, 1.65, zz + s*0.1], 0.06, steel);
    const hub = Cx(0.16, 0.35, mats.brass, -8.8, 0.98, zz, 8);
    for(let k=0;k<3;k++){ const bl = B(0.08, 0.75, 0.32, mats.brass, -8.8, 0.98, zz, 0.01); bl.rotation.x = k*Math.PI*2/3; bl.translateY(0.3); }
    BB(-9.45, 0.75, zz-0.05, -9.05, 1.62, zz+0.05, greyD, 0.02);
  });

  // scaffolding along both sides of the hull
  [-1, 1].forEach(s => {
    const zi = z0 + s*3.0, zo = z0 + s*3.65;
    const xs = []; for(let x=-9; x<=5; x+=2) xs.push(x);
    xs.forEach(x => [zi, zo].forEach(z => {
      BB(x-0.12, 0.3, z-0.12, x+0.12, 0.36, z+0.12, steel, 0.01);
      C(0.04, 5.3, galv, x, 0.3+2.65, z, 6);
    }));
    [1.6, 3.0, 4.4].forEach(y => {
      [zi, zo].forEach(z => tube([xs[0]-0.1, y, z], [xs[xs.length-1]+0.1, y, z], 0.035, galv));
      xs.forEach(x => tube([x, y, zi - s*0.08], [x, y, zo + s*0.08], 0.035, galv));
    });
    [1.6, 3.0, 4.4].forEach(y => { for(let i=0;i<xs.length-1;i++) BB(xs[i]+0.08, y+0.035, Math.min(zi,zo)+0.02, xs[i+1]-0.08, y+0.09, Math.max(zi,zo)-0.02, woodL, 0.01); });
    [4.9, 5.4].forEach(y => tube([xs[0]-0.1, y, zo], [xs[xs.length-1]+0.1, y, zo], 0.03, galv));
    for(let i=0;i<xs.length-1;i++) tube([xs[i], i%2 ? 0.4 : 4.4, zo + s*0.06], [xs[i+1], i%2 ? 4.4 : 0.4, zo + s*0.06], 0.03, galv);
    // access ladder inside the first bay
    const lx = 3.5;
    [-0.22, 0.22].forEach(dx => tube([lx+dx, 0.32, (zi+zo)/2], [lx+dx, 4.45, (zi+zo)/2], 0.025, galv));
    for(let y=0.6; y<4.4; y+=0.35) tube([lx-0.22, y, (zi+zo)/2], [lx+0.22, y, (zi+zo)/2], 0.018, galv);
  });
  // gangway from the quay to the deck near the bow
  strut([7.3, QT+0.1, 0.5], [7.3, Yd+0.1, z0+1.6], 0.06, steel).scale.set(12, 1, 1);
  [-0.35, 0.35].forEach(dx => {
    tube([7.3+dx, QT+1.0, 0.5], [7.3+dx, Yd+1.0, z0+1.6], 0.025, yellow);
    tube([7.3+dx, QT+0.1, 0.5], [7.3+dx, QT+1.0, 0.5], 0.025, yellow);
    tube([7.3+dx, Yd+0.1, z0+1.6], [7.3+dx, Yd+1.0, z0+1.6], 0.025, yellow);
  });

  // =====================================================================
  // hammerhead crane on rails beside the dock
  // =====================================================================
  const RZ = [-15.5, -11.0];
  RZ.forEach(z => {
    BB(-10.3, QT-0.02, z-0.35, 11.3, QT+0.04, z+0.35, concL, 0.01);
    BB(-10, QT+0.04, z-0.07, 11, QT+0.18, z+0.07, steel, 0.01);
    for(let x=-9.5; x<11; x+=0.75){ BB(x-0.1, QT+0.04, z-0.2, x+0.1, QT+0.09, z+0.2, dark, 0.01); }
    [-10.25, 11.25].forEach(x => { BB(x-0.25, QT+0.04, z-0.3, x+0.25, QT+0.7, z+0.3, yellow, 0.03); BB(x-0.32*Math.sign(x)-0.06, QT+0.3, z-0.18, x-0.32*Math.sign(x)+0.06, QT+0.62, z+0.18, rubber, 0.02); });
  });
  // yellow hatched crane-travel zone lines
  BB(-10.3, QT, -16.0, 11.3, QT+0.02, -15.92, yLine, 0); BB(-10.3, QT, -10.58, 11.3, QT+0.02, -10.5, yLine, 0);

  const CR = group(-2, QT, -13.25);
  const gauge = 2.25, half = 2.6;
  // bogies with wheels
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    const bx = sx*half, bz = sz*gauge;
    BB(bx-1.1, 0.42, bz-0.32, bx+1.1, 1.0, bz+0.32, yellowD, 0.04, CR);
    [-0.6, 0.6].forEach(dx => Cz(0.3, 0.22, dark, bx+dx, 0.47, bz, 10, CR));
    BB(bx-0.35, 1.0, bz-0.35, bx+0.35, 1.3, bz+0.35, yellowD, 0.03, CR);
  }));
  // portal legs and girders
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    const lx = sx*half, lz = sz*gauge;
    strut([lx, 1.25, lz], [sx*1.3, 6.3, sz*1.3], 0.55, yellow, CR);
  }));
  BB(-1.6, 6.0, -1.6, 1.6, 6.9, 1.6, yellow, 0.06, CR);
  [-1, 1].forEach(sz => { strut([-half, 1.15, sz*gauge], [half, 1.15, sz*gauge], 0.3, yellowD, CR); strut([-half+0.2, 1.3, sz*gauge], [0, 5.9, sz*1.4], 0.16, yellowD, CR); strut([half-0.2, 1.3, sz*gauge], [0, 5.9, sz*1.4], 0.16, yellowD, CR); });
  [-1, 1].forEach(sx => strut([sx*half, 1.15, -gauge], [sx*half, 1.15, gauge], 0.3, yellowD, CR));
  // lattice tower
  const TB = 6.9, TT = 18.5, th = 1.3, bay = 1.0;
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => BB(sx*th-0.13, TB, sz*th-0.13, sx*th+0.13, TT, sz*th+0.13, yellow, 0.03, CR)));
  const nb = Math.round((TT-TB)/bay), bh = (TT-TB)/nb;
  for(let i=0;i<=nb;i++){
    const y = TB + i*bh;
    [-1, 1].forEach(s => { strut([-th, y, s*th], [th, y, s*th], 0.12, yellow, CR); strut([s*th, y, -th], [s*th, y, th], 0.12, yellow, CR); });
    if(i<nb){
      const y2 = y + bh, f = i%2 ? 1 : -1;
      [-1, 1].forEach(s => { strut([-th*f, y, s*th], [th*f, y2, s*th], 0.09, yellow, CR); strut([s*th, y, -th*f], [s*th, y2, th*f], 0.09, yellow, CR); });
    }
  }
  // internal ladder and rest platforms
  [-0.2, 0.2].forEach(d => tube([d, TB, 1.18], [d, TT, 1.18], 0.025, steel, CR));
  for(let y=TB+0.3; y<TT; y+=0.4) tube([-0.2, y, 1.18], [0.2, y, 1.18], 0.016, steel, CR);
  [TB + bh*3, TB + bh*6].forEach(y => BB(-th+0.1, y+0.06, -th+0.1, th-0.1, y+0.14, th-0.1, steel, 0.01, CR));
  // team band panels near the tower top, one on each face
  const yb = TT - bh*1.0;
  [-1, 1].forEach(s => { BB(-th, yb, s*(th+0.13)-0.04, th, yb+bh*0.75, s*(th+0.13)+0.04, T, 0.02, CR); BB(s*(th+0.13)-0.04, yb, -th, s*(th+0.13)+0.04, yb+bh*0.75, th, T, 0.02, CR); });
  // slewing ring
  C(1.7, 0.6, yellowD, 0, TT+0.3, 0, 16, CR);
  C(1.9, 0.15, dark, 0, TT+0.62, 0, 16, CR);
  // ---- slewing upper works ----
  const UP_ = group(0, TT+0.7, 0, CR); UP_.rotation.y = -Math.PI/6;
  BB(-2.3, 0, -1.6, 2.3, 2.4, 1.6, yellow, 0.08, UP_);                                       // machinery house
  BB(-2.4, 2.4, -1.7, 2.4, 2.5, 1.7, yellowD, 0.02, UP_);
  [-1, 1].forEach(s => {
    BB(-2.0, 1.3, s*1.6-0.04, 2.0, 1.85, s*1.6+0.04, T, 0.02, UP_);                        // team bands
    for(let x=-1.6; x<=1.6; x+=0.8) BB(x-0.25, 0.4, s*1.6-0.05, x+0.25, 1.0, s*1.6+0.05, yellowD, 0.01, UP_); // louvres
  });
  BB(-2.35, 0.3, -0.5, -2.28, 1.9, 0.5, steel, 0.01, UP_);
  // operator cab under the jib front
  BB(2.3, -0.7, 0.4, 4.2, 1.6, 1.6, yellow, 0.06, UP_);
  BB(4.18, -0.3, 0.5, 4.25, 1.3, 1.5, glass, 0.01, UP_);
  BB(2.5, -0.3, 1.58, 4.05, 1.3, 1.65, glass, 0.01, UP_);
  BB(2.5, -0.3, 0.35, 4.05, 1.3, 0.42, glass, 0.01, UP_);
  // jib truss (main and counter jib) on top of the machinery house
  const JX0 = -6.2, JX1 = 17, jw = 0.8, jy0 = 2.5, jy1 = 4.1;
  [-1, 1].forEach(s => {
    BB(JX0, jy0, s*jw-0.13, JX1, jy0+0.22, s*jw+0.13, yellow, 0.03, UP_);
    BB(JX0, jy1-0.18, s*jw-0.11, JX1-0.6, jy1, s*jw+0.11, yellow, 0.03, UP_);
  });
  strut([JX1, jy0+0.1, -jw], [JX1-0.6, jy1-0.1, -jw], 0.14, yellow, UP_); strut([JX1, jy0+0.1, jw], [JX1-0.6, jy1-0.1, jw], 0.14, yellow, UP_);
  const jstep = 1.15;
  for(let x=JX0+0.2, i=0; x<=JX1-0.6; x+=jstep, i++){
    [-1, 1].forEach(s => strut([x, jy0+0.2, s*jw], [x, jy1-0.18, s*jw], 0.09, yellow, UP_));
    strut([x, jy0+0.1, -jw], [x, jy0+0.1, jw], 0.09, yellow, UP_);
    strut([x, jy1-0.1, -jw], [x, jy1-0.1, jw], 0.08, yellow, UP_);
    const x2 = Math.min(x + jstep, JX1-0.6);
    if(x2 > x+0.2){
      [-1, 1].forEach(s => strut(i%2 ? [x, jy0+0.2, s*jw] : [x, jy1-0.18, s*jw], i%2 ? [x2, jy1-0.18, s*jw] : [x2, jy0+0.2, s*jw], 0.07, yellow, UP_));
      strut([x, jy0+0.1, -jw], [x2, jy0+0.1, jw], 0.06, yellow, UP_);
    }
  }
  // walkway grating with handrail along the main jib
  BB(2.5, jy1-0.06, -0.55, JX1-1, jy1, 0.55, steel, 0.01, UP_);
  for(let x=3; x<JX1-1; x+=1.6) BB(x-0.03, jy1, 0.5, x+0.03, jy1+1.0, 0.56, yellowD, 0.01, UP_);
  BB(2.9, jy1+0.95, 0.5, JX1-1.2, jy1+1.0, 0.56, yellowD, 0.01, UP_);
  // counterweight blocks on the counter jib
  for(let i=0;i<4;i++) BB(JX0+0.1+i*0.55, jy0-1.9, -1.0, JX0+0.6+i*0.55, jy0+0.05, 1.0, concL, 0.03, UP_);
  strut([JX0+0.2, jy0-1.9, -0.6], [JX0+2.4, jy0-1.9, -0.6], 0.12, dark, UP_);
  strut([JX0+0.2, jy0-1.9, 0.6], [JX0+2.4, jy0-1.9, 0.6], 0.12, dark, UP_);
  // hoist winch drums on the counter jib
  [-0.45, 0.45].forEach(z => Cz(0.32, 0.5, dark, -3.4, jy1+0.35, z, 12, UP_));
  BB(-4.1, jy1, -0.9, -2.7, jy1+0.08, 0.9, steel, 0.01, UP_);
  // A-frame apex and tie bars
  [-1, 1].forEach(s => { strut([-1.4, jy1, s*jw], [0, 7.4, s*0.35], 0.18, yellow, UP_); strut([1.4, jy1, s*jw], [0, 7.4, s*0.35], 0.18, yellow, UP_); });
  BB(-0.25, 7.2, -0.5, 0.25, 7.6, 0.5, yellowD, 0.03, UP_);
  [-1, 1].forEach(s => { strut([0, 7.4, s*0.35], [JX1-0.8, jy1, s*jw], 0.08, steel, UP_); strut([0, 7.4, s*0.35], [JX0+0.4, jy1, s*jw], 0.1, steel, UP_); });
  C(0.03, 1.2, dark, 0, 8.2, 0, 5, UP_); C(0.08, 0.1, red, 0, 8.85, 0, 6, UP_);          // aviation light
  // trolley, hoist ropes, hook block and a slung load
  const TX = 13.2;
  BB(TX-0.7, jy0-0.55, -0.95, TX+0.7, jy0, 0.95, yellowD, 0.04, UP_);
  [-0.9, 0.9].forEach(z => [-0.45, 0.45].forEach(dx => Cz(0.12, 0.1, dark, TX+dx, jy0+0.05, z*0.88, 8, UP_)));
  const hookY = 9.6 - QT - (TT+0.7);    // hook block about 9.6 m above the ground
  [-0.25, 0.25].forEach(dx => tube([TX+dx, jy0-0.55, 0], [TX+dx, hookY+0.5, 0], 0.03, dark, UP_));
  BB(TX-0.4, hookY-0.2, -0.25, TX+0.4, hookY+0.55, 0.25, yellow, 0.04, UP_);
  const hk = add(new THREE.TorusGeometry(0.2, 0.06, 5, 10, Math.PI*1.4), dark, TX, hookY-0.4, 0, UP_);
  C(0.05, 0.3, dark, TX, hookY-0.25, 0, 6, UP_);
  [[-0.9,-0.6],[0.9,-0.6],[-0.9,0.6],[0.9,0.6]].forEach(([dx,dz]) => tube([TX, hookY-0.55, 0], [TX+dx, hookY-2.2, dz], 0.02, dark, UP_));
  BB(TX-1.0, hookY-3.1, -0.7, TX+1.0, hookY-2.2, 0.7, greyL, 0.04, UP_);               // gun-mount module being lifted
  C(0.4, 0.5, greyL, TX, hookY-1.95, 0, 10, UP_);
  Cx(0.05, 1.0, dark, TX+0.8, hookY-1.9, 0, 6, UP_);

  // =====================================================================
  // fabrication shop: brick base, metal cladding, sawtooth roof
  // =====================================================================
  const WX0 = -21.5, WX1 = -4.5, WZ0 = 1, WZ1 = 16, BH = QT + 3.6, EH = QT + 7.5;
  BB(WX0, QT, WZ0, WX1, BH, WZ1, brick, 0.05);
  BB(WX0+0.04, BH, WZ0+0.04, WX1-0.04, EH, WZ1-0.04, clad, 0.04);
  BB(WX0-0.05, BH-0.05, WZ0-0.05, WX1+0.05, BH+0.05, WZ1+0.05, trim, 0.02);   // brick coping course
  // corrugation ribs on the cladding (long sides)
  [[WZ0,-1],[WZ1,1]].forEach(([wz,s]) => { for(let x=WX0+0.6; x<WX1-0.3; x+=0.85) BB(x-0.05, BH+0.05, Math.min(wz-s*0.06, wz), x+0.05, EH-0.02, Math.max(wz-s*0.06, wz), clad, 0.01); });
  // sawtooth roof: 4 teeth, glazed vertical faces looking toward the waterfront (+X)
  const nT = 4, tw = (WX1 - WX0)/nT, rh2 = 2.3;
  for(let i=0;i<nT;i++){
    const x0 = WX0 + i*tw, x1 = x0 + tw;
    extrude([[x0, EH],[x1, EH],[x1, EH+rh2]], WZ1-WZ0, roofM, (WZ0+WZ1)/2, root, 0.04);
    BB(x1-0.06, EH+0.25, WZ0+0.4, x1+0.04, EH+rh2-0.2, WZ1-0.4, glass, 0.01);
    for(let z=WZ0+0.4; z<=WZ1-0.39; z+=1.4) BB(x1, EH+0.2, z-0.05, x1+0.08, EH+rh2-0.15, z+0.05, steel, 0.01);
    BB(x1, EH+rh2*0.5-0.04, WZ0+0.4, x1+0.08, EH+rh2*0.5+0.04, WZ1-0.4, steel, 0.01);
    BB(x1-0.15, EH+rh2-0.1, WZ0, x1+0.1, EH+rh2+0.05, WZ1, trim, 0.02);              // ridge flashing
    // standing seams on the slope
    for(let z=WZ0+0.5; z<WZ1-0.3; z+=0.6) strut([x0+0.15, EH+0.02+0.15*rh2/tw, z], [x1-0.2, EH+rh2-0.2*rh2/tw, z], 0.05, roofM);
    // valley gutter
    BB(x0-0.2, EH-0.05, WZ0-0.1, x0+0.2, EH+0.12, WZ1+0.1, steel, 0.02);
  }
  // roof ventilators and exhaust stacks
  [[-18.5,4],[-14.2,12],[-10,5],[-6,11]].forEach(([x,z],i) => {
    const xr = x - (WX0 + Math.floor((x - WX0)/tw)*tw);
    const yr = EH + rh2 * xr / tw;
    C(0.35, 0.8, galv, x, yr+0.3, z, 10); C(0.5, 0.25, galv, x, yr+0.8, z, 10);
  });
  [[-15.8, 8],[-7.7, 3]].forEach(([x,z]) => {
    const xr = x - (WX0 + Math.floor((x - WX0)/tw)*tw), yr = EH + rh2 * xr / tw;
    C(0.22, 3.2, steel, x, yr+1.4, z, 8); C(0.3, 0.12, dark, x, yr+3.0, z, 8);
    strut([x, yr+2.2, z], [x-0.9, yr+0.1-0.9*rh2/tw, z], 0.04, steel);
  });
  // long-side windows, pilasters, downpipes and team fascia band
  [[WZ0, -1], [WZ1, 1]].forEach(([wz, s]) => {
    const ZR = (a, b) => [Math.min(wz+s*a, wz+s*b), Math.max(wz+s*a, wz+s*b)];
    for(let x=WX0+1.6; x<WX1-0.5; x+=2.8){
      BB(x-0.75, QT+1.05, wz+s*0.0-0.06, x+0.75, QT+2.85, wz+s*0.0+0.06, dark, 0.02);
      BB(x-0.65, QT+1.15, wz+s*0.05-0.02, x+0.65, QT+2.75, wz+s*0.05+0.02, glass, 0.01);
      BB(x-0.02, QT+1.15, wz+s*0.08-0.02, x+0.02, QT+2.75, wz+s*0.08+0.02, dark, 0.005);
      BB(x-0.85, QT+0.92, wz+s*0.1-0.1, x+0.85, QT+1.05, wz+s*0.1+0.1, trim, 0.02);   // sill
      BB(x-0.85, QT+2.85, wz+s*0.05-0.06, x+0.85, QT+3.05, wz+s*0.05+0.06, brickD, 0.02); // lintel
      { const [a,b] = ZR(-0.06, 0.03); BB(x-0.7, QT+5.0, a, x+0.7, QT+6.4, b, dark, 0.01); }      // clerestory frame
      { const [a,b] = ZR(0.0, 0.05); BB(x-0.62, QT+5.08, a, x+0.62, QT+6.32, b, glass, 0.01); }
    }
    for(let x=WX0+0.2; x<WX1; x+=2.8) BB(x-0.25, QT, wz+s*0.08-0.08, x+0.25, BH-0.05, wz+s*0.08+0.08, brickD, 0.03); // pilasters
    for(let x=WX0+0.4; x<WX1-0.5; x+=2.15){ const [a,b] = ZR(-0.06, 0.1); BB(x, BH+0.05, a, x+1.85, BH+0.5, b, T, 0.02); } // team fascia band
    [WX0+3, WX0+8.6, WX0+14.2].forEach(x => {
      { const [a,b] = ZR(0.12, 0.26); BB(x-0.07, QT+0.2, a, x+0.07, EH-0.1, b, steel, 0.01); }
      { const [a,b] = ZR(0.1, 0.4); BB(x-0.1, QT+0.05, a, x+0.1, QT+0.25, b, steel, 0.01); }
      [QT+2, BH+1.5, EH-0.6].forEach(y => { const [a,b] = ZR(-0.05, 0.2); BB(x-0.05, y, a, x+0.05, y+0.08, b, dark, 0.005); });
    });
    { const [a,b] = ZR(-0.03, 0.26); BB(WX0, EH-0.05, a, WX1, EH+0.15, b, steel, 0.02); }              // eaves gutter
  });
  // front (waterfront) facade: roll-up doors, personnel door, sign, lights
  const FX = WX1;
  [[3.0, 8.0], [10.0, 14.5]].forEach(([za, zb]) => {
    BB(FX-0.05, QT, za-0.25, FX+0.15, QT+5.8, za, steel, 0.02);
    BB(FX-0.05, QT, zb, FX+0.15, QT+5.8, zb+0.25, steel, 0.02);
    BB(FX-0.05, QT+5.55, za-0.25, FX+0.15, QT+5.85, zb+0.25, steel, 0.02);
    BB(FX-0.02, QT, za, FX+0.06, QT+5.55, zb, greyL, 0.01);
    for(let y=QT+0.35; y<QT+5.5; y+=0.45) BB(FX+0.04, y, za+0.05, FX+0.09, y+0.05, zb-0.05, greyD, 0.005);
    BB(FX+0.1, QT+5.85, za-0.1, FX+0.5, QT+6.3, zb+0.1, steel, 0.02);           // roller housing
    [za-0.6, zb+0.6].forEach(z => { BB(FX, QT, z-0.15, FX+0.6, QT+1.0, z+0.15, yellow, 0.03); }); // door bollards
  });
  BB(FX-0.02, QT, 8.9, FX+0.07, QT+2.2, 9.9, T, 0.01);     // personnel door (team colour)
  BB(FX, QT+2.2, 8.8, FX+0.1, QT+2.3, 10.0, steel, 0.01);
  BB(FX-0.02, QT+2.4, 8.7, FX+0.5, QT+2.5, 10.1, steel, 0.01);   // canopy
  BB(FX-0.06, QT+6.6, 4.5, FX+0.12, QT+7.4, 13.0, white, 0.02); // sign blank
  BB(FX+0.1, QT+6.55, 4.4, FX+0.16, QT+6.7, 13.1, T, 0.01); BB(FX+0.1, QT+7.3, 4.4, FX+0.16, QT+7.45, 13.1, T, 0.01);
  [2.2, 9.4, 15.4].forEach(z => { BB(FX-0.05, QT+5.9, z-0.15, FX+0.35, QT+6.05, z+0.15, dark, 0.01); BB(FX+0.25, QT+5.8, z-0.12, FX+0.4, QT+5.9, z+0.12, lamp, 0.01); });
  // rear wall windows and a side man-door
  for(let z=WZ0+2; z<WZ1-1; z+=3.2){ BB(WX0-0.06, QT+1.2, z-0.6, WX0+0.02, QT+2.6, z+0.6, dark, 0.01); BB(WX0-0.09, QT+1.3, z-0.5, WX0-0.04, QT+2.5, z+0.5, glass, 0.01); }
  BB(-6.6, QT, WZ1-0.02, -5.6, QT+2.2, WZ1+0.08, T, 0.01);
  BB(-6.9, QT, WZ1, -5.3, QT+0.18, WZ1+1.0, concL, 0.02);
  // compressed-air receiver and gas cylinder cage beside the shop
  C(0.55, 2.6, greyL, -3.6, QT+1.6, 16.3, 12); BB(-4.2, QT, 15.7, -3.0, QT+0.3, 16.9, concL, 0.02);
  BB(-3.9, QT, 1.2, -2.6, QT+0.12, 2.6, concL, 0.02);
  for(let i=0;i<6;i++) C(0.12, 1.4, i%2 ? T : galv, -3.75 + (i%3)*0.4, QT+0.82, 1.5 + Math.floor(i/3)*0.6, 8);
  [[ -3.95, 1.2, -2.55, 1.25],[ -3.95, 2.55, -2.55, 2.6]].forEach(([a,b,c,d]) => BB(a, QT+0.1, b, c, QT+1.4, d, galv, 0.005));

  // =====================================================================
  // pump house at the dock head with intake / discharge mains
  // =====================================================================
  const PX0 = -21, PX1 = -15.5, PZ0 = -9.5, PZ1 = -3.5, PH = QT + 5;
  BB(PX0, QT, PZ0, PX1, PH, PZ1, brick, 0.05);
  BB(PX0-0.1, PH, PZ0-0.1, PX1+0.1, PH+0.35, PZ1+0.1, trim, 0.03);
  BB(PX0+0.2, PH+0.35, PZ0+0.2, PX1-0.2, PH+0.42, PZ1-0.2, dark, 0.01);
  BB(PX0-0.05, QT, PZ0-0.05, PX1+0.05, QT+0.6, PZ1+0.05, concD, 0.02);
  BB(PX1-0.02, QT, -7.2, PX1+0.08, QT+2.6, -5.8, T, 0.01);                        // team door
  BB(PX1, QT+2.6, -7.35, PX1+0.12, QT+2.75, -5.65, trim, 0.01);
  [[-20, PZ0],[-17, PZ0],[-20, PZ1],[-17, PZ1]].forEach(([x,z]) => {
    const s = z < -6 ? -1 : 1;
    BB(x-0.6, QT+2.2, z-0.05, x+0.6, QT+3.8, z+0.05, dark, 0.01);
    for(let k=0;k<4;k++) BB(x-0.55, QT+2.35+k*0.38, z+s*0.06-0.03, x+0.55, QT+2.5+k*0.38, z+s*0.06+0.03, greyL, 0.005); // louvres
    BB(x-0.7, QT+2.08, z+s*0.08-0.08, x+0.7, QT+2.2, z+s*0.08+0.08, trim, 0.01);
  });
  BB(PX1-0.02, QT+3.0, -9.0, PX1+0.06, QT+4.3, -8.0, glass, 0.01); BB(PX1-0.02, QT+3.0, -5.0, PX1+0.06, QT+4.3, -4.0, glass, 0.01);
  [[-19.8,-8.2],[-16.8,-4.8]].forEach(([x,z]) => { BB(x-0.4, PH+0.42, z-0.4, x+0.4, PH+0.9, z+0.4, galv, 0.03); BB(x-0.5, PH+0.9, z-0.5, x+0.5, PH+1.0, z+0.5, galv, 0.02); });
  BB(-18.8, PH+0.42, -6.8, -17.2, PH+1.3, -5.4, greyL, 0.04); C(0.35, 0.1, dark, -18.0, PH+1.35, -6.1, 10);
  [-8.0, -5.0].forEach(z => {
    Cx(0.38, 3.7, pipeM, -13.8, QT+0.75, z, 12);
    C(0.38, QT+0.75-2.3, pipeM, -11.65, (QT+0.75+2.3)/2, z, 12);
    add(new THREE.SphereGeometry(0.42, 10, 6), pipeM, -11.65, QT+0.75, z);
    BB(-11.3, 2.3, z-0.5, -11.1, 3.0, z+0.5, dark, 0.01);
    Cx(0.5, 0.12, pipeM, -15.4, QT+0.75, z, 12); Cx(0.5, 0.12, pipeM, -13.0, QT+0.75, z, 12);
    [-14.8, -12.8].forEach(x => BB(x-0.25, QT, z-0.45, x+0.25, QT+0.4, z+0.45, concL, 0.02));
    C(0.1, 0.5, steel, -14.0, QT+1.3, z, 6); const hw = add(new THREE.TorusGeometry(0.22, 0.03, 5, 12), red, -14.0, QT+1.55, z); hw.rotation.x = Math.PI/2;
  });
  // electrical transformer pad by the pump house
  BB(-21, QT, -2.6, -18.6, QT+0.15, -0.6, concL, 0.02);
  BB(-20.7, QT+0.15, -2.3, -18.9, QT+1.9, -0.9, M(0x5e6b55), 0.05);
  for(let i=0;i<4;i++) BB(-20.8, QT+0.4, -2.2+i*0.38, -20.7, QT+1.7, -2.0+i*0.38, M(0x56634e), 0.01);
  [-20.3, -19.8, -19.3].forEach(x => { C(0.07, 0.4, white, x, QT+2.1, -1.6, 6); });
  // flagpole with plain team banner
  C(0.2, 0.25, concL, -21.3, QT+0.12, -10.4, 10); C(0.06, 9, galv, -21.3, QT+4.6, -10.4, 8);
  C(0.1, 0.12, galv, -21.3, QT+9.15, -10.4, 8);
  BB(-21.26, QT+7.0, -10.44, -19.1, QT+8.3, -10.36, T, 0.01);

  // =====================================================================
  // STAGE 3 — quay furniture: bollards, railings, ladders, fenders, lines
  // =====================================================================
  const bollard = (x,z) => { BB(x-0.3, QT, z-0.3, x+0.3, QT+0.08, z+0.3, dark, 0.01); C(0.17, 0.5, dark, x, QT+0.33, z, 10); C(0.24, 0.08, dark, x, QT+0.6, z, 10); };
  [-16.6, -13.25].forEach(z => bollard(11.2, z));
  [1, 3.2, 5.3].forEach(z => bollard(11.2, z));
  [12.8, 14.9].forEach(z => bollard(11.2, z));
  [-0.5, 4.5, 9.2].forEach(x => bollard(x, 1.0));
  // safety railings around the dock (posts and two rails)
  const railRun = (pts) => {
    for(let i=0;i<pts.length-1;i++){
      const [ax,az] = pts[i], [bx,bz] = pts[i+1], L = Math.hypot(bx-ax, bz-az), n = Math.max(1, Math.round(L/1.05));
      for(let k=0;k<=n;k++){ if(k===n && i<pts.length-2) continue; const x = lerp(ax,bx,k/n), z = lerp(az,bz,k/n); BB(x-0.03, QT+0.08, z-0.03, x+0.03, QT+1.1, z+0.03, yellow, 0.005); }
      [0.6, 1.07].forEach(h => strut([ax, QT+h, az], [bx, QT+h, bz], 0.04, yellow));
    }
  };
  railRun([[10.6, 0.15], [7.8, 0.15]]);
  railRun([[6.8, 0.15], [-12.1, 0.15], [-12.1, -4.3]]);
  railRun([[-12.1, -5.7], [-12.1, -6.6]]);
  railRun([[-12.1, -8.7], [-12.1, -10.15], [10.6, -10.15]]);
  // yellow safety edge lines on the deck
  BB(-11.8, QT, 0.4, 11.5, QT+0.015, 0.55, yLine, 0); BB(-11.8, QT, -10.55, 11.5, QT+0.015, -10.4, yLine, 0);
  BB(11.0, QT, 0.4, 11.15, QT+0.015, 5.6, yLine, 0); BB(11.0, QT, 12.4, 11.15, QT+0.015, 17, yLine, 0); BB(11.0, QT, -17, 11.15, QT+0.015, -10.55, yLine, 0);
  BB(0.4, QT, 5.45, 11.0, QT+0.015, 5.6, yLine, 0); BB(0.4, QT, 12.4, 11.0, QT+0.015, 12.55, yLine, 0);
  // pedestrian walkway lane (white dashes) along the shop front
  for(let x=-3.5; x<0; x+=0.9) BB(x, QT, 0.62, x+0.5, QT+0.015, 0.75, white, 0);
  // quay-face ladders and rubber fenders on the water side
  const ladder = (x, z, y0, y1) => {
    [-0.22, 0.22].forEach(d => BB(x-0.03, y0, z+d-0.03, x+0.05, y1, z+d+0.03, steel, 0.005));
    for(let y=y0+0.3; y<y1; y+=0.32) BB(x-0.0, y, z-0.22, x+0.05, y+0.04, z+0.22, steel, 0.005);
  };
  [[-14.5],[2.2],[14]].forEach(([z]) => { ladder(12.17, z, WT, QT+0.05); [-0.3, 0.3].forEach(d => tube([12.0, QT+0.08, z+d], [12.2, QT+0.9, z+d], 0.025, yellow)); });
  [[-16],[-12],[0.8],[4.2],[12.8],[16.2]].forEach(([z]) => { BB(12.05, 1.6, z-0.3, 12.4, QT-0.3, z+0.3, rubber, 0.04); BB(12.38, 1.45, z-0.45, 12.5, QT-0.2, z+0.45, greyD, 0.02); BB(12.48, 1.6, z-0.42, 12.52, QT-0.35, z+0.42, M(0x2a2c2d), 0.005); });
  // ladders on the slipway side walls and dock stairs
  ladder(-11.95+0.0, -7.0, 2.3, QT+0.05);   // dock head down to the first altar step
  for(let i=0;i<12;i++){
    const x0 = 7.8 + i*0.24, top = QT - (QT-0.3)*(i+1)/12;
    BB(x0, 0.3, -1.95, x0+0.26, top, -1.2, concL, 0.01);
  }
  BB(7.35, 0.3, -1.95, 7.8, QT, -0.55, concD, 0.02);
  [-1.92, -1.22].forEach(z => { tube([7.8, QT+0.9, z], [10.7, 1.2, z], 0.03, yellow); tube([10.7, 0.3, z], [10.7, 1.2, z], 0.03, yellow); tube([7.8, QT, z], [7.8, QT+0.9, z], 0.03, yellow); });
  // stair opening in the railing is bridged at the quay with a short gate post
  BB(7.75, QT, 0.0, 7.85, QT+1.1, 0.3, yellow, 0.005);

  // =====================================================================
  // slipway cradle with a small patrol boat
  // =====================================================================
  const ZS = 9, KY = 3.45;
  [7.4, 10.6].forEach(z => {
    strut([3.0, slY(3.0)+0.35, z], [13.6, slY(13.6)+0.35, z], 0.3, yellowD);                 // cradle runner
    [3.6, 6.6, 9.6, 12.6].forEach(x => { Cz(0.16, 0.18, dark, x, slY(x)+0.22, z + (z<9?-0.2:0.2), 8); });
  });
  [3.6, 6.6, 9.6, 12.6].forEach(x => {
    const yb = slY(x) + 0.45;
    strut([x, yb, 7.3], [x, yb, 10.7], 0.22, yellowD);
    BB(x-0.15, yb, ZS-0.25, x+0.15, KY, ZS+0.25, yellow, 0.02);                            // keel post
    if(x < 10) [-1, 1].forEach(s => { strut([x, yb, ZS+s*1.55], [x, KY+0.55, ZS+s*1.1], 0.16, yellow); BB(x-0.2, KY+0.45, ZS+s*1.1-0.15, x+0.2, KY+0.65, ZS+s*1.1+0.15, wood, 0.02); });
    BB(x-0.25, KY-0.1, ZS-0.3, x+0.25, KY, ZS+0.3, wood, 0.02);
  });
  // small boat
  const bx0 = 2.6, KYb = KY;
  const sK = outline([bx0+0.3, bx0+5, bx0+8.5, bx0+10], [0.6,0.7,0.3,0], ZS);
  const sC = outline([bx0, bx0+5, bx0+9, bx0+11], [1.25,1.35,0.8,0], ZS);
  const sD = outline([bx0, bx0+5, bx0+9.2, bx0+11.2], [1.6,1.7,1.0,0], ZS);
  frustum(sK, sC, KYb, KYb+0.7, hullRed);
  frustum(sC, mixO(sC, sD, 0.15), KYb+0.7, KYb+0.85, boot);
  frustum(mixO(sC, sD, 0.15), sD, KYb+0.85, KYb+1.7, grey);
  const sDi = outline([bx0+0.1, bx0+5, bx0+9.1, bx0+11.0], [1.45,1.55,0.9,0], ZS);
  frustum(sDi, sDi, KYb+1.7, KYb+1.74, deckM);
  frustum([[bx0+3.4,ZS-1.1],[bx0+6.6,ZS-1.1],[bx0+7.3,ZS],[bx0+6.6,ZS+1.1],[bx0+3.4,ZS+1.1]], [[bx0+3.6,ZS-0.95],[bx0+6.1,ZS-0.95],[bx0+6.6,ZS],[bx0+6.1,ZS+0.95],[bx0+3.6,ZS+0.95]], KYb+1.74, KYb+3.1, greyL);
  frustum([[bx0+5.7,ZS-1.0],[bx0+6.7,ZS-1.0],[bx0+7.15,ZS],[bx0+6.7,ZS+1.0],[bx0+5.7,ZS+1.0]], [[bx0+5.5,ZS-0.91],[bx0+6.15,ZS-0.91],[bx0+6.6,ZS],[bx0+6.15,ZS+0.91],[bx0+5.5,ZS+0.91]], KYb+2.3, KYb+2.85, glass);
  [-1, 1].forEach(s => { BB(bx0+3.8, KYb+2.3, ZS+s*1.03-0.02, bx0+5.4, KYb+2.8, ZS+s*1.03+0.02, glass, 0.005); });
  BB(bx0+3.5, KYb+3.1, ZS-1.0, bx0+6.3, KYb+3.18, ZS+1.0, greyD, 0.02);
  // radar arch, gun mounts, engines on the transom
  [-1, 1].forEach(s => strut([bx0+4.2, KYb+3.18, ZS+s*0.8], [bx0+4.6, KYb+4.1, ZS+s*0.5], 0.08, greyL));
  BB(bx0+4.35, KYb+4.0, ZS-0.6, bx0+4.85, KYb+4.12, ZS+0.6, greyL, 0.02);
  C(0.25, 0.1, white, bx0+4.6, KYb+4.2, ZS, 10);
  C(0.08, 0.8, greyD, bx0+9.2, KYb+2.1, ZS, 6); BB(bx0+9.0, KYb+2.5, ZS-0.12, bx0+9.5, KYb+2.7, ZS+0.12, dark, 0.02); Cx(0.03, 0.8, dark, bx0+9.8, KYb+2.6, ZS, 5);
  [-1, 1].forEach(s => { C(0.07, 0.75, greyD, bx0+1.6, KYb+2.1, ZS+s*1.2, 6); BB(bx0+1.4, KYb+2.45, ZS+s*1.2-0.1, bx0+1.85, KYb+2.6, ZS+s*1.2+0.1, dark, 0.02); });
  [-0.6, 0.6].forEach(dz => { BB(bx0-0.45, KYb+0.9, ZS+dz-0.25, bx0+0.05, KYb+1.9, ZS+dz+0.25, M(0x2a2c2d), 0.05); BB(bx0-0.3, KYb+0.4, ZS+dz-0.06, bx0-0.1, KYb+0.92, ZS+dz+0.06, dark, 0.01); });
  [-1, 1].forEach(s => { for(let x=bx0+0.4; x<bx0+10; x+=1.6) BB(x-0.025, KYb+1.74, ZS+s*(x<bx0+8.5?1.45:1.0)-0.025, x+0.025, KYb+2.4, ZS+s*(x<bx0+8.5?1.45:1.0)+0.025, greyL, 0.005);
    strut([bx0+0.4, KYb+2.38, ZS+s*1.45], [bx0+8.4, KYb+2.38, ZS+s*1.45], 0.035, greyL); });
  // winch house and cable at the slipway head
  BB(-1.4, QT, 7.8, 0.0, QT+1.6, 10.2, greyD, 0.05); BB(-1.5, QT+1.6, 7.7, 0.1, QT+1.72, 10.3, steel, 0.02);
  Cz(0.4, 1.4, dark, -0.4, QT+1.0, 9, 12);
  tube([0.0, QT+0.6, 9], [3.0, slY(3.0)+0.55, 9], 0.03, dark);

  // =====================================================================
  // yard equipment: plate stacks, hull modules, welders, forklift, truck crane
  // =====================================================================
  const plateStack = (x, z, n, w, d, mat = plateS) => {
    [-1, 1].forEach(s => BB(x - w/2 + 0.1, QT, z + s*d*0.3 - 0.1, x + w/2 - 0.1, QT+0.15, z + s*d*0.3 + 0.1, wood, 0.01));
    for(let i=0;i<n;i++) BB(x - w/2 + (i%2)*0.05, QT+0.15+i*0.07, z - d/2, x + w/2 - (i%2)*0.05, QT+0.15+(i+1)*0.07 - 0.005, z + d/2, mat, 0.01);
  };
  plateStack(-2.0, 3.0, 8, 2.6, 1.4); plateStack(-2.0, 5.2, 6, 2.6, 1.4); plateStack(-2.0, 13.8, 9, 2.6, 1.4);
  plateStack(-1.5, 15.8, 5, 1.8, 1.2, rust); plateStack(-20.0, -15.95, 7, 2.6, 1.2);
  // pipe and beam rack
  [10.4, 11.6].forEach(z => [-2.9, -1.1].forEach(x => BB(x-0.1, QT, z-0.1, x+0.1, QT+1.3, z+0.1, steel, 0.01)));
  [-2.9, -1.1].forEach(x => { BB(x-0.12, QT+0.5, 10.2, x+0.12, QT+0.6, 11.8, steel, 0.01); BB(x-0.12, QT+0.86, 10.2, x+0.12, QT+0.96, 11.8, steel, 0.01); });
  for(let i=0;i<5;i++) Cx(0.12, 2.6, i%2 ? rust : greyD, -2.0, QT+0.73, 10.4 + i*0.3, 8);
  for(let i=0;i<4;i++) BB(-3.2, QT+0.96+i*0.0, 10.45+i*0.38, -0.8, QT+1.18, 10.65+i*0.38, plateS, 0.01);
  // hull module 1: bottom block with frames (primer red), on timber dunnage
  const HMx = -14.8, HMz = -14.2;
  [-1.3, 1.3].forEach(dx => BB(HMx+dx-0.15, QT, HMz-1.6, HMx+dx+0.15, QT+0.3, HMz+1.6, wood, 0.01));
  frustum([[HMx-2,HMz-0.8],[HMx+2,HMz-0.8],[HMx+2,HMz+0.8],[HMx-2,HMz+0.8]], [[HMx-2,HMz-1.7],[HMx+2,HMz-1.7],[HMx+2,HMz+1.7],[HMx-2,HMz+1.7]], QT+0.3, QT+1.6, primer);
  for(let x=HMx-1.8; x<=HMx+1.81; x+=0.6) BB(x-0.05, QT+1.6, HMz-1.65, x+0.05, QT+2.4, HMz+1.65, primer, 0.01);
  [-1, 1].forEach(s => BB(HMx-2, QT+1.6, HMz+s*1.65-0.05, HMx+2, QT+2.5, HMz+s*1.65+0.05, primer, 0.01));
  BB(HMx-2, QT+1.6, HMz-0.05, HMx+2, QT+2.2, HMz+0.05, primer, 0.01);
  [-1.6, 1.6].forEach(dx => [-1.65, 1.65].forEach(dz => { C(0.07, 0.3, steel, HMx+dx, QT+2.6, HMz+dz, 6); }));
  // hull module 2: deck-house block (zinc primer) with openings
  const H2x = -19.2, H2z = -13.2;
  BB(H2x-1.6, QT, H2z-2.0, H2x+1.6, QT+0.25, H2z+2.0, wood, 0.01);
  BB(H2x-1.5, QT+0.25, H2z-1.9, H2x+1.5, QT+2.6, H2z+1.9, zinc, 0.03);
  [-1, 1].forEach(s => { BB(H2x-1.0, QT+0.6, H2z+s*1.9-0.04, H2x-0.2, QT+2.1, H2z+s*1.9+0.04, dark, 0.01); BB(H2x+0.3, QT+1.4, H2z+s*1.9-0.04, H2x+1.1, QT+2.0, H2z+s*1.9+0.04, dark, 0.01); });
  for(let z=H2z-1.5; z<=H2z+1.51; z+=0.75) BB(H2x+1.5, QT+0.3, z-0.04, H2x+1.56, QT+2.55, z+0.04, zinc, 0.005);
  BB(H2x-1.55, QT+2.6, H2z-1.95, H2x+1.55, QT+2.68, H2z+1.95, zinc, 0.01);
  // mobile welders (trailer-mounted) near the dock
  const welder = (x, z, rot) => {
    const g = group(x, QT, z); g.rotation.y = rot;
    BB(-1.1, 0.45, -0.6, 1.1, 0.6, 0.6, dark, 0.02, g);
    [-1, 1].forEach(s => { Cz(0.3, 0.18, rubber, 0, 0.3, s*0.72, 10, g); BB(-0.4, 0.62, s*0.6-0.07, 0.4, 0.7, s*0.6+0.07, dark, 0.01, g); });
    BB(-0.95, 0.6, -0.5, 0.75, 1.55, 0.5, T, 0.05, g);
    BB(-0.85, 0.85, -0.52, 0.65, 1.3, -0.5, dark, 0.005, g); BB(-0.85, 0.85, 0.5, 0.65, 1.3, 0.52, dark, 0.005, g);
    C(0.05, 0.4, steel, -0.6, 1.75, 0.25, 6, g);
    strut([1.1, 0.5, 0], [1.9, 0.4, 0], 0.08, dark, g); BB(1.85, 0.1, -0.06, 1.95, 0.45, 0.06, dark, 0.01, g); BB(1.8, 0, -0.12, 2.0, 0.06, 0.12, dark, 0.01, g);
    BB(-1.15, 0.0, -0.15, -1.05, 0.55, 0.15, steel, 0.01, g);
    const reel = Cz(0.25, 0.15, dark, 0.95, 0.95, 0, 10, g);
  };
  welder(3.2, 2.0, 0); welder(3.2, 4.4, 0.15); welder(-9.0, -13.25, 0);
  // welding lead coiled on the quay
  add(new THREE.TorusGeometry(0.4, 0.05, 5, 12), dark, 5.9, QT+0.05, 1.2).rotation.x = Math.PI/2;
  // forklift carrying a plate
  const FL = group(7.6, QT, 3.4);
  BB(-1.2, 0.35, -0.6, 0.9, 1.2, 0.6, yellow, 0.06, FL);
  BB(-1.6, 0.4, -0.55, -1.1, 1.3, 0.55, dark, 0.04, FL);              // counterweight
  [[-0.8, -0.62],[-0.8, 0.62],[0.55, -0.66],[0.55, 0.66]].forEach(([x,z]) => Cz(0.3, 0.22, rubber, x, 0.3, z, 10, FL));
  [[-0.9,-0.55],[-0.9,0.55],[0.3,-0.55],[0.3,0.55]].forEach(([x,z]) => BB(x-0.04, 1.2, z-0.04, x+0.04, 2.25, z+0.04, dark, 0.005, FL));
  BB(-1.0, 2.2, -0.6, 0.4, 2.3, 0.6, dark, 0.01, FL);
  BB(-0.5, 1.2, -0.3, -0.2, 1.65, 0.3, dark, 0.02, FL);                // seat
  [-0.25, 0.25].forEach(z => BB(0.88, 0.3, z-0.06, 1.0, 2.6, z+0.06, dark, 0.01, FL));  // mast
  BB(0.86, 2.4, -0.35, 1.02, 2.5, 0.35, dark, 0.01, FL);
  BB(1.0, 0.3, -0.45, 1.08, 1.1, 0.45, dark, 0.01, FL);                                  // carriage
  [-0.3, 0.3].forEach(z => BB(1.06, 0.32, z-0.06, 2.3, 0.4, z+0.06, steel, 0.005, FL)); // forks
  BB(1.1, 0.4, -0.8, 2.4, 0.46, 0.8, plateS, 0.01, FL);
  BB(0.85, 1.4, -0.55, 0.92, 1.55, -0.3, lamp, 0.01, FL); BB(0.85, 1.4, 0.3, 0.92, 1.55, 0.55, lamp, 0.01, FL);

  // truck-mounted crane on the quay, lowering an outboard motor onto the slipway boat
  const TC = group(5.6, QT, 14.55);
  BB(-5.2, 0.9, -1.25, 4.8, 1.55, 1.25, dark, 0.04, TC);                 // carrier frame
  [-4.3, -2.9, 1.9, 3.3].forEach(x => [-1, 1].forEach(s => { Cz(0.55, 0.45, rubber, x, 0.55, s*1.05, 12, TC); Cz(0.28, 0.47, steel, x, 0.55, s*1.05, 8, TC); }));
  BB(-5.3, 1.55, -1.3, 4.9, 1.75, 1.3, yellow, 0.04, TC);                // deck
  [-4.3, -2.9, 1.9, 3.3].forEach(x => [-1, 1].forEach(s => BB(x-0.7, 1.45, s*1.32-0.04, x+0.7, 1.6, s*1.32+0.04, dark, 0.01, TC)));  // mudguards
  BB(3.4, 1.55, -1.25, 5.3, 3.4, -0.15, yellow, 0.06, TC);               // carrier cab
  BB(5.28, 2.4, -1.15, 5.34, 3.2, -0.25, glass, 0.01, TC);
  BB(3.6, 2.4, -1.27, 5.1, 3.2, -1.24, glass, 0.01, TC);
  BB(5.3, 1.6, -1.2, 5.45, 1.95, 1.2, steel, 0.02, TC);                  // bumper
  [-1.0, 0.95].forEach(z => BB(5.28, 2.0, z-0.15, 5.36, 2.15, z+0.15, lamp, 0.005, TC));
  [-1, 1].forEach(sx => [-1, 1].forEach(s => {
    const ox = sx > 0 ? 2.6 : -4.8;
    BB(ox-0.25, 1.0, s*1.2, ox+0.25, 1.4, s*2.15, yellowD, 0.03, TC);      // outrigger beam
    BB(ox-0.15, 0.3, s*2.0-0.12, ox+0.15, 1.1, s*2.0+0.12, steel, 0.01, TC);
    BB(ox-0.45, 0, s*2.0-0.45, ox+0.45, 0.3, s*2.0+0.45, wood, 0.01, TC);  // timber mat
  }));
  const SS = group(-1.6, 1.75, 0, TC); SS.rotation.y = Math.PI/2;
  C(1.1, 0.3, dark, 0, 0.15, 0, 14, SS);
  BB(-2.0, 0.3, -1.2, 1.8, 1.45, 1.2, yellow, 0.06, SS);
  BB(-2.35, 0.3, -1.1, -1.75, 1.7, 1.1, yellowD, 0.04, SS);               // counterweight
  BB(1.0, 0.3, 0.45, 2.4, 1.95, 1.25, yellow, 0.05, SS);                  // crane cab
  BB(2.38, 0.9, 0.55, 2.44, 1.8, 1.15, glass, 0.01, SS);
  BB(1.2, 0.9, 1.23, 2.2, 1.8, 1.29, glass, 0.01, SS);
  for(let x=-1.6; x<0.6; x+=0.5) BB(x, 0.6, -1.24, x+0.3, 1.1, -1.18, yellowD, 0.005, SS);
  BB(-1.6, 1.45, -1.2, 0.2, 1.5, 1.2, T, 0.01, SS);                      // team stripe on the house roof
  [-1, 1].forEach(s => BB(-1.6, 0.9, s*1.21-0.03, 0.4, 1.2, s*1.21+0.03, T, 0.005, SS));
  const boom = group(0.6, 1.35, -0.3, SS); boom.rotation.z = 0.75;
  BB(-0.6, -0.35, -0.42, 4.0, 0.45, 0.42, yellow, 0.05, boom);
  BB(3.8, -0.27, -0.33, 5.6, 0.37, 0.33, yellow, 0.04, boom);
  BB(5.4, -0.2, -0.25, 6.65, 0.3, 0.25, yellow, 0.03, boom);
  Cz(0.3, 0.4, dark, 6.75, 0.05, 0, 10, boom);
  BB(0.3, 0.45, -0.43, 3.8, 0.5, -0.38, T, 0.005, boom); BB(0.3, 0.45, 0.38, 3.8, 0.5, 0.43, T, 0.005, boom);
  [-0.15, 0.15].forEach(dz => tube([1.2, 0.5, -0.3+dz], [2.16, 2.32, -0.3+dz], 0.11, steel, SS));   // lift rams
  root.updateMatrixWorld(true);
  const tipW = boom.localToWorld(new THREE.Vector3(6.75, -0.25, 0));
  const tipR = root.worldToLocal(tipW.clone());
  tube([tipR.x, tipR.y, tipR.z], [tipR.x, 9.4, tipR.z], 0.03, dark);
  BB(tipR.x-0.25, 8.85, tipR.z-0.18, tipR.x+0.25, 9.45, tipR.z+0.18, yellow, 0.03);
  C(0.04, 0.3, dark, tipR.x, 8.7, tipR.z, 6);
  [[-0.3,-0.25],[0.3,-0.25],[-0.3,0.25],[0.3,0.25]].forEach(([dx,dz]) => tube([tipR.x, 8.6, tipR.z], [tipR.x+dx, 7.9, tipR.z+dz], 0.015, dark));
  BB(tipR.x-0.35, 7.0, tipR.z-0.3, tipR.x+0.35, 7.9, tipR.z+0.3, M(0x2a2c2d), 0.05);   // outboard motor being lifted
  BB(tipR.x-0.1, 6.3, tipR.z-0.07, tipR.x+0.1, 7.02, tipR.z+0.07, dark, 0.01);

  // high-mast floodlights
  [[-3.2, 0.7], [11.3, 16.55], [-11.6, -16.4]].forEach(([x,z]) => {
    BB(x-0.4, QT, z-0.4, x+0.4, QT+0.4, z+0.4, concL, 0.03);
    add(cyl(0.12, 0.22, 13, 8), galv, x, QT+6.9, z);
    BB(x-0.9, QT+13.3, z-0.12, x+0.9, QT+13.5, z+0.12, galv, 0.01);
    BB(x-0.12, QT+13.3, z-0.9, x+0.12, QT+13.5, z+0.9, galv, 0.01);
    [[0.8,0],[-0.8,0],[0,0.8],[0,-0.8]].forEach(([dx,dz]) => { BB(x+dx-0.25, QT+13.0, z+dz-0.2, x+dx+0.25, QT+13.32, z+dz+0.2, dark, 0.02); BB(x+dx-0.2, QT+12.97, z+dz-0.15, x+dx+0.2, QT+13.0, z+dz+0.15, lamp, 0.005); });
  });
  // shore-power and service pedestals along the dock
  [-4, 0.6, 9.8].forEach(x => { BB(x-0.3, QT, 1.6, x+0.3, QT+1.1, 2.0, greyD, 0.03); BB(x-0.2, QT+0.6, 1.58, x+0.2, QT+0.9, 1.62, T, 0.005); });
  // fire hydrants
  [[-1.6, 0.75],[11.0, 11.0+1.6],[-13.0, -9.2]].forEach(([x,z]) => { C(0.14, 0.7, red, x, QT+0.35, z, 8); C(0.18, 0.08, red, x, QT+0.74, z, 8); Cx(0.06, 0.4, red, x, QT+0.45, z, 6); });
  // dumpster and job box
  BB(-3.1, QT+0.15, 5.95, -1.5, QT+1.3, 7.7, M(0x3b5a3a), 0.05);
  [[-2.95,6.1],[-1.65,6.1],[-2.95,7.55],[-1.65,7.55]].forEach(([x,z]) => C(0.08, 0.15, dark, x, QT+0.08, z, 6));
  BB(-3.15, QT+1.3, 5.9, -1.45, QT+1.38, 7.75, dark, 0.01);
  BB(-9.5, QT, 16.15, -8.2, QT+0.8, 16.95, T, 0.03); BB(-9.55, QT+0.8, 16.1, -8.15, QT+0.85, 17.0, dark, 0.01);

  // =====================================================================
  // STAGE 3b — extra detail
  // =====================================================================
  // concrete deck joints and manholes
  const jx = (x, z0_, z1_) => BB(x-0.03, QT, z0_, x+0.03, QT+0.012, z1_, concW, 0);
  const jz = (z, x0_, x1_) => BB(x0_, QT, z-0.03, x1_, QT+0.012, z+0.03, concW, 0);
  [-8, -4, 0, 4, 8].forEach(x => jx(x, -17, -10.4));
  [-17, -14].forEach(x => jx(x, -17, -10.4));
  jz(-13.25, -22, 11.6);
  [2, 6, 10].forEach(x => { jx(x, 0.6, 5.6); jx(x, 12.4, 17); });
  jz(3.0, 0, 11.6); jz(14.6, 0, 11.6);
  [4, 8, 12, 16].forEach(z => jz(z, -4.5, 0));
  jz(-1.7, -22, -12.4); jx(-17, -3.5, 1); jz(16.5, -21.5, -4.5);
  [[-8.6,-16.4],[1.5,-16.5],[9.8,-16.6],[5.0,2.0],[-1.0,9.0],[-14.2,-2.6],[3.0,15.6]].forEach(([x,z]) => C(0.35, 0.03, steel, x, QT+0.015, z, 10));

  // 20 ft container site office by the dock head
  const CX0 = -18.4, CX1 = -12.4, CZ0 = -3.35, CZ1 = -0.9, CH = QT + 2.6;
  const contM = paint(0x6f7d84);
  BB(CX0, QT+0.12, CZ0, CX1, CH, CZ1, contM, 0.04);
  [[CX0+0.4,CZ0+0.2],[CX1-0.4,CZ0+0.2],[CX0+0.4,CZ1-0.2],[CX1-0.4,CZ1-0.2]].forEach(([x,z]) => BB(x-0.25, QT, z-0.2, x+0.25, QT+0.12, z+0.2, concL, 0.01));
  [CZ0, CZ1].forEach(z => { const s = z < -2 ? -1 : 1; for(let x=CX0+0.3; x<CX1-0.2; x+=0.32) BB(x-0.05, QT+0.25, z+s*0.02-0.03, x+0.05, CH-0.12, z+s*0.02+0.03, contM, 0.005); });
  BB(CX1-0.02, QT+0.2, CZ0+0.15, CX1+0.04, CH-0.1, CZ1-0.15, paint(0x667379), 0.01);
  [CZ0+0.55, CZ0+1.0, CZ1-1.0, CZ1-0.55].forEach(z => BB(CX1+0.03, QT+0.3, z-0.03, CX1+0.08, CH-0.2, z+0.03, steel, 0.005));
  BB(CX0+1.0, QT+0.12, CZ1-0.02, CX0+1.9, QT+2.2, CZ1+0.04, T, 0.01);          // office door
  BB(CX0+2.6, QT+1.2, CZ1-0.02, CX0+3.8, QT+2.0, CZ1+0.04, glass, 0.01);
  BB(CX0+4.2, QT+1.4, CZ1, CX0+4.9, QT+1.95, CZ1+0.45, greyL, 0.03);           // window AC unit
  BB(CX0+0.85, QT, CZ1, CX0+2.05, QT+0.12, CZ1+0.8, wood, 0.01);
  BB(CX0+0.85, QT+0.12, CZ1+0.3, CX0+2.05, QT+0.24, CZ1+0.8, wood, 0.01);

  // flatbed truck between the crane rails with a load of frames
  const FT = group(6.5, QT, -13.25);
  BB(-4.0, 0.75, -0.5, 4.0, 1.05, 0.5, dark, 0.03, FT);
  [-3.0, -2.0, 2.9].forEach(x => [-1, 1].forEach(s => { Cz(0.5, 0.35, rubber, x, 0.5, s*0.95, 12, FT); Cz(0.26, 0.37, steel, x, 0.5, s*0.95, 8, FT); }));
  BB(-4.1, 1.05, -1.25, 1.7, 1.25, 1.25, woodL, 0.02, FT);
  for(let x=-3.9; x<1.6; x+=0.9) BB(x, 0.95, -1.27, x+0.12, 1.25, 1.27, steel, 0.01, FT);
  BB(1.8, 0.75, -1.2, 4.1, 3.0, 1.2, white, 0.08, FT);                    // cab
  BB(4.08, 1.9, -1.05, 4.13, 2.75, 1.05, glass, 0.01, FT);
  [-1, 1].forEach(s => { BB(2.5, 1.9, s*1.2-0.02, 3.8, 2.75, s*1.2+0.02, glass, 0.005, FT); BB(3.95, 2.0, s*1.32-0.03, 4.05, 2.5, s*1.32+0.03, dark, 0.005, FT); strut([3.9, 2.3, s*1.18], [4.0, 2.3, s*1.32], 0.03, dark, FT); BB(2.4, 0.9, s*1.22-0.04, 3.4, 1.1, s*1.22+0.04, steel, 0.005, FT); });
  BB(4.1, 0.75, -1.15, 4.25, 1.15, 1.15, steel, 0.02, FT); BB(4.11, 1.2, -1.1, 4.15, 1.65, 1.1, dark, 0.005, FT);
  C(0.08, 1.6, steel, 1.75, 2.6, 1.0, 6, FT);
  BB(1.7, 1.25, -1.2, 1.85, 2.3, 1.2, steel, 0.01, FT);                   // headboard
  for(let i=0;i<4;i++){ const x = -3.5 + i*1.25; strut([x, 1.25, -1.1], [x, 2.6, 0], 0.12, primer, FT); strut([x, 1.25, 1.1], [x, 2.6, 0], 0.12, primer, FT); strut([x, 1.3, -1.1], [x, 1.3, 1.1], 0.12, primer, FT); }
  strut([-3.6, 2.6, 0], [0.4, 2.6, 0], 0.1, primer, FT);
  [-2.9, -0.5].forEach(x => { strut([x, 1.25, -1.26], [x, 2.65, 0], 0.03, T, FT); strut([x, 1.25, 1.26], [x, 2.65, 0], 0.03, T, FT); });

  // yard tug moored at the quay face
  const TG = group(14.45, 0, -13.2); TG.rotation.y = -Math.PI/2;
  const tB = outline([-3.2,-1.0,2.2,3.2], [1.1,1.25,0.95,0], 0), tD = outline([-3.4,-1.0,2.4,3.5], [1.75,1.85,1.45,0], 0);
  frustum(tB, tD, 0.12, 1.45, M(0x1f2122), TG);
  frustum(mixO(tB, tD, 0.9).map(([x,z]) => [x*0.985, z*0.94]), mixO(tB, tD, 0.9).map(([x,z]) => [x*0.985, z*0.94]), 1.45, 1.5, deckM, TG);
  BB(-3.0, 1.45, -1.0, 1.4, 2.6, 1.0, white, 0.05, TG);                    // deckhouse
  BB(-0.6, 2.6, -0.85, 1.2, 3.55, 0.85, white, 0.05, TG);                  // wheelhouse
  BB(1.18, 2.95, -0.75, 1.24, 3.4, 0.75, glass, 0.01, TG);
  [-1, 1].forEach(s => { BB(-0.4, 2.95, s*0.85-0.02, 1.0, 3.4, s*0.85+0.02, glass, 0.005, TG); for(let x=-2.6; x<1.2; x+=0.9) Cz(0.1, 0.04, glass, x, 2.1, s*1.0, 8, TG); });
  BB(-0.7, 3.55, -0.95, 1.3, 3.62, 0.95, greyD, 0.01, TG);
  frustum([[-2.4,-0.4],[-1.5,-0.4],[-1.5,0.4],[-2.4,0.4]], [[-2.35,-0.35],[-1.65,-0.35],[-1.65,0.35],[-2.35,0.35]], 2.6, 3.9, paint(0xc9b17a), TG);   // stack
  BB(-2.4, 3.9, -0.37, -1.6, 4.05, 0.37, dark, 0.01, TG);
  C(0.06, 1.5, white, 0.3, 4.35, 0, 6, TG); BB(0.1, 4.3, -0.4, 0.5, 4.36, 0.4, white, 0.005, TG); C(0.06, 0.1, lamp, 0.3, 5.12, 0, 6, TG);
  BB(1.6, 1.5, -1.3, 1.9, 1.95, 1.3, greyD, 0.02, TG);                    // breakwater
  BB(3.2, 0.3, -0.55, 3.75, 1.6, 0.55, rubber, 0.08, TG);                 // bow push fender
  BB(-3.65, 0.4, -1.5, -3.25, 1.5, 1.5, rubber, 0.06, TG);                // stern fender
  [[-2.8,1.3],[0.1,1.4],[1.5,1.35]].forEach(([x,h]) => [-1,1].forEach(s => { const t = add(new THREE.TorusGeometry(0.3, 0.12, 5, 10), rubber, x, 1.0, s*(h+0.55)*1.0, TG); t.rotation.y = 0; }));
  [[-3.0,1.0],[2.3,0.9]].forEach(([x,dz]) => [-1,1].forEach(s => { C(0.1, 0.35, dark, x, 1.65, s*dz, 8, TG); C(0.1, 0.35, dark, x+0.35, 1.65, s*dz, 8, TG); BB(x, 1.7, s*dz-0.04, x+0.35, 1.76, s*dz+0.04, dark, 0.005, TG); }));
  [-1, 1].forEach(s => { strut([-3.3, 2.0, s*1.65], [-0.9, 2.0, s*1.75], 0.04, white, TG); [-3.3, -2.1, -0.9].forEach(x => BB(x-0.025, 1.45, s*1.7-0.025, x+0.025, 2.0, s*1.7+0.025, white, 0.005, TG)); });
  [-1, 1].forEach(s => C(0.07, 0.15, s>0 ? M(0x2f8a3a) : red, 0.5, 3.0, s*0.88, 6, TG));
  // mooring lines from the tug bitts to the quay bollards
  root.updateMatrixWorld(true);
  const bittW = (x, z) => root.worldToLocal(TG.localToWorld(new THREE.Vector3(x, 1.75, z)));
  [[bittW(-2.8, 1.0), [11.2, QT+0.52, -16.6]], [bittW(2.45, 0.9), [11.2, QT+0.52, -13.25]], [bittW(-2.8, 1.0), [11.2, QT+0.52, -13.25]]].forEach(([a, b]) => tube([a.x, a.y, a.z], b, 0.035, paint(0xd8cfb4)));

  // patrol ship extra detail: life-raft canisters, rub strake, vents, antennas, rails on the 01 level
  [-1, 1].forEach(s => {
    [-3.4, -2.3, -1.2].forEach(x => { BB(x-0.35, Yd+0.05, z0+s*2.25-0.25, x+0.35, Yd+0.2, z0+s*2.25+0.25, greyD, 0.01); Cx(0.24, 0.85, white, x, Yd+0.44, z0+s*2.25, 10); });
    const rs = [[-10, 4.3], [-4, 4.3], [3, 4.3], [7, 4.3], [9.5, 4.3]];
    for(let i=0;i<rs.length-1;i++){ const a = rs[i][0], b = rs[i+1][0]; strut([a, 4.3, z0+s*(hz(a,4.3)+0.04)], [b, 4.3, z0+s*(hz(b,4.3)+0.04)], 0.1, greyD); }
    [[5.4, 2.0], [-7.5, 2.1], [-6.5, 2.1]].forEach(([x, dz]) => { C(0.12, 0.45, greyL, x, Yd+0.27, z0+s*dz*0.8, 8); C(0.2, 0.12, greyL, x, Yd+0.5, z0+s*dz*0.8, 8); });
    C(0.04, 2.6, greyL, -0.9, 8.3+1.3, z0+s*1.1, 5); C(0.09, 0.2, dark, -0.9, 8.4, z0+s*1.1, 6);
    C(0.13, 0.22, greyD, 1.8, 8.41, z0+s*0.9, 8); Cx(0.14, 0.2, lamp, 1.95, 8.55, z0+s*0.9, 8);
  });
  { const top = S1; for(let i=0;i<top.length;i++){ const a = top[i], b = top[(i+1)%top.length]; if(a[0] > 0.5 && b[0] > 0.5) continue; const n = Math.max(1, Math.round(Math.hypot(b[0]-a[0], b[1]-a[1])/1.2));
      for(let k=0;k<n;k++){ const x = lerp(a[0], b[0], k/n), z = lerp(a[1], b[1], k/n); BB(x-0.025, 6.9, z-0.025, x+0.025, 7.85, z+0.025, greyL, 0.005); }
      strut([a[0], 7.83, a[1]], [b[0], 7.83, b[1]], 0.035, greyL); strut([a[0], 7.38, a[1]], [b[0], 7.38, b[1]], 0.03, greyL); } }
  [-0.3, 0.3].forEach(d => strut([-4.6, Yd+0.05, z0+d], [-3.75, 6.9, z0+d], 0.05, greyL));
  for(let t=0.15; t<0.95; t+=0.15) strut([lerp(-4.6, -3.75, t), lerp(Yd+0.05, 6.9, t), z0-0.3], [lerp(-4.6, -3.75, t), lerp(Yd+0.05, 6.9, t), z0+0.3], 0.03, greyL);
  add(new THREE.SphereGeometry(0.28, 8, 6), white, 1.6, 8.3, z0);  // satcom dome on the bridge roof
  C(0.1, 0.1, greyD, 1.6, 8.28, z0, 6);

  // scaffold toe boards and dock-floor equipment
  [-1, 1].forEach(s => {
    const zo = z0 + s*3.65;
    [1.6, 3.0, 4.4].forEach(y => { for(let x=-9; x<5; x+=2) BB(x+0.08, y+0.09, zo-0.02, x+1.92, y+0.27, zo+0.02, woodL, 0.005); });
  });
  // scissor lift under the bow
  const SLz = -7.0;
  BB(8.5, 0.3, SLz-0.6, 10.4, 0.75, SLz+0.6, yellow, 0.04);
  [[8.7,-0.55],[10.2,-0.55],[8.7,0.55],[10.2,0.55]].forEach(([x,dz]) => Cz(0.18, 0.12, rubber, x, 0.48, SLz+dz*1.05, 8));
  [-0.45, 0.45].forEach(dz => { strut([8.7, 0.75, SLz+dz], [10.2, 1.95, SLz+dz], 0.08, dark); strut([10.2, 0.75, SLz+dz], [8.7, 1.95, SLz+dz], 0.08, dark); });
  BB(8.45, 1.95, SLz-0.6, 10.45, 2.1, SLz+0.6, yellow, 0.02);
  [[8.5,-0.55],[10.4,-0.55],[8.5,0.55],[10.4,0.55],[9.45,-0.55],[9.45,0.55]].forEach(([x,dz]) => BB(x-0.025, 2.1, SLz+dz-0.025, x+0.025, 3.05, SLz+dz+0.025, yellow, 0.005));
  [-0.55, 0.55].forEach(dz => strut([8.5, 3.03, SLz+dz], [10.4, 3.03, SLz+dz], 0.035, yellow));
  [8.5, 10.4].forEach(x => strut([x, 3.03, SLz-0.55], [x, 3.03, SLz+0.55], 0.035, yellow));
  // spare keel blocks, hoses and puddles on the dock floor
  [[8.4, -3.2], [9.6, -3.2], [9.0, -3.2]].forEach(([x,z], i) => BB(x-0.25, 0.3 + (i===2 ? 0.45 : 0), z-0.5, x+0.25, 0.75 + (i===2 ? 0.45 : 0), z+0.5, i===2 ? wood : concL, 0.02));
  tube([-11.1, 0.36, -7.0], [-6.5, 0.36, -7.6], 0.06, dark); tube([-6.5, 0.36, -7.6], [-2.0, 0.36, -7.2], 0.06, dark);
  [[-5.5, -7.8, 1.6], [6.5, -2.6, 1.2], [-1.0, -2.4, 0.9]].forEach(([x,z,r]) => { const m = C(r, 0.02, M(0x3e4548, {roughness:0.2}), x, 0.305, z, 12); m.scale.z = 0.6; });
  BB(-11.0, 0.29, -5.6, -10.0, 0.34, -4.4, steel, 0.01);                   // sump grate
  for(let i=0;i<5;i++) BB(-10.95+i*0.2, 0.34, -5.55, -10.88+i*0.2, 0.36, -4.45, dark, 0.003);

  // caisson bollards and quay-face drain outlets, extra fenders
  [-9.2, -0.8].forEach(z => { C(0.15, 0.4, dark, 11.55, QT+0.6, z, 8); C(0.21, 0.07, dark, 11.55, QT+0.82, z, 8); });
  [-15.0, -11.0, 1.8, 3.6, 13.4, 15.6].forEach(z => BB(12.12, 1.0, z-0.18, 12.2, 1.3, z+0.18, dark, 0.005));
  [[-14.0],[-10.6],[2.8],[5.6],[14.4]].forEach(([z]) => { const f = Cz(0.25, 0.9, rubber, 12.35, QT-0.55, z, 8); f.rotation.set(0, 0, 0); f.rotation.x = 0; C(0.03, 0.6, steel, 12.2, QT-0.1, z, 4); });
  [-16.8, -12.2, 0.2, 5.8, 12.2, 16.8].forEach(z => { const r = add(new THREE.TorusGeometry(0.12, 0.025, 4, 8), steel, 11.9, QT+0.09, z); r.rotation.x = Math.PI/2; });

  // crane extras: portal platform with railing, cable reel, beacons, X-bracing
  BB(-1.75, 6.9, -1.75, 1.75, 6.98, 1.75, steel, 0.01, CR);
  for(let i=0;i<8;i++){ const a = i*Math.PI/4, r = 1.7; const px = Math.max(-1.7, Math.min(1.7, Math.cos(a)*r*1.42)), pz = Math.max(-1.7, Math.min(1.7, Math.sin(a)*r*1.42)); BB(px-0.025, 6.98, pz-0.025, px+0.025, 7.9, pz+0.025, yellowD, 0.005, CR); }
  [[-1.7,-1.7,1.7,-1.7],[1.7,-1.7,1.7,1.7],[1.7,1.7,-1.7,1.7],[-1.7,1.7,-1.7,-1.7]].forEach(([a,b,c,d]) => strut([a, 7.88, b], [c, 7.88, d], 0.04, yellowD, CR));
  Cx(0.7, 0.5, dark, -half-1.15, 2.2, 0, 14, CR); BB(-half-1.1, 1.0, -0.3, -half-0.9, 2.2, 0.3, yellowD, 0.02, CR);   // cable reel on the portal
  strut([-half-0.9, 1.6, 0], [-half+0.3, 1.15, -gauge+0.3], 0.12, yellowD, CR);
  strut([-half-0.9, 1.6, 0], [-half+0.3, 1.15, gauge-0.3], 0.12, yellowD, CR);
  tube([-half-1.15, 1.5, 0], [-half-1.15, 0.05, 0.6], 0.04, dark, CR);
  [[-1.6,-1.6],[1.6,1.6]].forEach(([x,z]) => { C(0.06, 0.25, dark, x, 7.03, z, 6, CR); C(0.09, 0.14, M(0xe8a020), x, 7.22, z, 8, CR); });
  [-1, 1].forEach(sz => { strut([-half+0.3, 1.3, sz*gauge], [half-0.3, 5.0, sz*(gauge-0.5)], 0.12, yellowD, CR); });
  BB(2.45, 1.6, 0.42, 4.15, 1.68, 1.58, yellowD, 0.01, UP_);                // cab roof visor
  C(0.08, 0.14, M(0xe8a020), 3.3, 1.75, 1.0, 8, UP_);
  for(let i=0;i<3;i++) BB(-2.0+i*1.4, 2.5, -1.0, -1.0+i*1.4, 2.9, -0.2, yellowD, 0.03, UP_);   // machinery hatches

  // pump house roof parapet rail and conduits
  for(let x=PX0+0.3; x<=PX1-0.2; x+=1.1) [PZ0+0.1, PZ1-0.1].forEach(z => BB(x-0.025, PH+0.35, z-0.025, x+0.025, PH+1.3, z+0.025, galv, 0.005));
  [PZ0+0.1, PZ1-0.1].forEach(z => strut([PX0+0.3, PH+1.28, z], [PX1-0.2, PH+1.28, z], 0.035, galv));
  [-16.2, -19.2].forEach(x => { tube([x, PH+0.4, PZ1+0.12], [x, QT+0.6, PZ1+0.12], 0.05, steel); BB(x-0.2, QT+1.2, PZ1, x+0.2, QT+1.8, PZ1+0.25, greyD, 0.02); });

  // workshop: rear cladding ribs and windows, extra roof fans
  for(let z=WZ0+0.5; z<WZ1-0.3; z+=0.85) BB(WX0-0.02, BH+0.05, z-0.05, WX0+0.06, EH-0.02, z+0.05, clad, 0.005);
  for(let z=WZ0+2; z<WZ1-1; z+=3.2){ BB(WX0-0.06, QT+5.0, z-0.7, WX0+0.04, QT+6.3, z+0.7, dark, 0.01); BB(WX0-0.09, QT+5.08, z-0.62, WX0-0.04, QT+6.22, z+0.62, glass, 0.01); BB(WX0-0.18, QT+1.1, z-0.7, WX0-0.02, QT+1.2, z+0.7, trim, 0.01); }
  [[-20.2,8],[-11.6,8],[-7.4,8]].forEach(([x,z]) => {
    const xr = x - (WX0 + Math.floor((x - WX0)/tw)*tw), yr = EH + rh2 * xr / tw;
    BB(x-0.55, yr-0.3, z-0.55, x+0.55, yr+0.5, z+0.55, galv, 0.04); BB(x-0.65, yr+0.5, z-0.65, x+0.65, yr+0.62, z+0.65, galv, 0.02);
  });
  // safety cones and a portable toilet
  [[1.2,4.9],[1.8,4.9],[6.8,1.4],[-11.4,-11.5],[-11.4,-12.4]].forEach(([x,z]) => { BB(x-0.2, QT, z-0.2, x+0.2, QT+0.04, z+0.2, M(0xe2571e), 0.005); add(cyl(0.03, 0.15, 0.6, 8), M(0xe2571e), x, QT+0.34, z); });
  BB(-11.0, QT, 16.05, -9.9, QT+2.3, 16.95, paint(0x3f6db0), 0.06); BB(-11.1, QT+2.3, 16.0, -9.8, QT+2.45, 17.0, white, 0.03);

  // =====================================================================
  // STAGE 3c — more detail
  // =====================================================================
  // block-assembly gantry crane straddling hull module 1
  const GX = HMx, GZ0 = -16.9, GZ1 = -11.0;
  [GZ0, GZ1].forEach(z => {
    BB(-21, QT-0.02, z-0.25, -12.6, QT+0.03, z+0.25, concL, 0.01);
    BB(-21, QT+0.03, z-0.06, -12.6, QT+0.15, z+0.06, steel, 0.01);
    for(let x=-20.5; x<-12.6; x+=1.0) BB(x-0.08, QT+0.03, z-0.18, x+0.08, QT+0.07, z+0.18, dark, 0.005);
    BB(GX-1.7, 0.4+QT, z-0.28, GX+1.7, 0.95+QT, z+0.28, yellowD, 0.03);
    [-1.2, 1.2].forEach(dx => Cz(0.25, 0.2, dark, GX+dx, QT+0.4, z, 10));
    [-1, 1].forEach(sx => strut([GX+sx*1.3, QT+0.95, z], [GX+sx*0.25, QT+6.5, z], 0.32, yellow));
    strut([GX-0.9, QT+3.0, z], [GX+0.9, QT+3.0, z], 0.18, yellowD);
    BB(GX-0.35, QT+6.3, z-0.35, GX+0.35, QT+6.6, z+0.35, yellowD, 0.03);
  });
  BB(GX-0.4, QT+6.6, GZ0-0.5, GX+0.4, QT+7.4, GZ1+0.5, yellow, 0.05);                     // box girder
  [-1, 1].forEach(s => BB(GX-0.42, QT+6.85, -13.95+s*1.0-0.6, GX+0.42, QT+7.15, -13.95+s*1.0+0.6, T, 0.01));
  const HZ = HMz;
  BB(GX-0.7, QT+7.4, HZ-0.6, GX+0.7, QT+8.0, HZ+0.6, yellowD, 0.04);                      // trolley
  [-0.45, 0.45].forEach(dz => [-1, 1].forEach(s => Cx(0.12, 0.08, dark, GX+s*0.45, QT+7.45, HZ+dz, 8)));
  [-0.15, 0.15].forEach(dx => tube([GX+dx, QT+6.6, HZ], [GX+dx, QT+4.3, HZ], 0.025, dark));
  BB(GX-0.3, QT+3.8, HZ-0.2, GX+0.3, QT+4.35, HZ+0.2, yellow, 0.03);
  C(0.05, 0.3, dark, GX, QT+3.65, HZ, 6);
  [[-1.6,-1.65],[1.6,-1.65],[-1.6,1.65],[1.6,1.65]].forEach(([dx,dz]) => tube([GX, QT+3.55, HZ], [HMx+dx, QT+2.72, HMz+dz], 0.02, dark));
  const lgx = y => GX + 1.3 - (y - QT - 0.95)*0.189;
  for(let y=QT+1.2; y<QT+6.2; y+=0.35) tube([lgx(y), y, GZ1+0.12], [lgx(y), y, GZ1+0.46], 0.015, steel);
  tube([lgx(QT+1.1), QT+1.1, GZ1+0.46], [lgx(QT+6.2), QT+6.2, GZ1+0.46], 0.02, steel);

  // chain-link security fence along the landward edge
  const mesh = M(0x9aa4a8, {transparent:true, opacity:0.42, roughness:0.6});
  for(let z=-16.9; z<=17.01; z+=2.26){
    BB(-21.9, QT, z-0.04, -21.82, QT+2.3, z+0.04, galv, 0.005);
    strut([-21.86, QT+2.28, z], [-22.15, QT+2.6, z], 0.03, galv);
  }
  BB(-21.88, QT+0.05, -16.9, -21.84, QT+2.2, 17.0, mesh, 0);
  tube([-21.86, QT+2.22, -16.9], [-21.86, QT+2.22, 17.0], 0.03, galv);
  [2.42, 2.52].forEach(h => tube([-21.86-(h-2.28)*0.9, QT+h, -16.9], [-21.86-(h-2.28)*0.9, QT+h, 17.0], 0.012, steel));

  // mooring dolphins in the water
  [[19.8, -15.2], [19.8, 15.4]].forEach(([x,z], i) => {
    [[-0.45,-0.35],[0.45,-0.35],[0,0.45]].forEach(([dx,dz]) => C(0.28, 2.9, M(0x5a4a3a), x+dx, 1.45, z+dz, 8));
    BB(x-0.9, 2.6, z-0.85, x+0.9, 3.2, z+0.95, concL, 0.04);
    C(0.15, 0.4, dark, x, 3.4, z, 8); C(0.21, 0.07, dark, x, 3.62, z, 8);
    C(0.05, 1.2, galv, x+0.6, 3.8, z+0.6, 6); C(0.12, 0.25, i ? M(0x2f8a3a) : red, x+0.6, 4.5, z+0.6, 8);
    BB(x-0.92, 0.3, z-0.4, x-0.88, 2.6, z+0.4, rubber, 0.005);
  });

  // dock-edge light poles on the crane strip
  [-7, 1, 7].forEach(x => {
    BB(x-0.25, QT, -16.95, x+0.25, QT+0.2, -16.45, concL, 0.02);
    C(0.08, 6.0, galv, x, QT+3.1, -16.7, 8);
    strut([x, QT+6.0, -16.7], [x, QT+6.0, -15.6], 0.07, galv);
    BB(x-0.25, QT+5.82, -15.85, x+0.25, QT+6.02, -15.35, dark, 0.02); BB(x-0.2, QT+5.8, -15.8, x+0.2, QT+5.83, -15.4, lamp, 0.005);
  });

  // dock altar ladders (three short ladders climbing the stepped walls)
  const wl = (x, zf, y0, y1, s) => {
    [-0.2, 0.2].forEach(d => BB(x+d-0.025, y0, zf - s*0.0 - 0.025, x+d+0.025, y1, zf + s*0.05, steel, 0.003));
    for(let y=y0+0.28; y<y1-0.05; y+=0.3) BB(x-0.2, y, zf, x+0.2, y+0.035, zf + s*0.06, steel, 0.003);
  };
  [-6, 2].forEach(x => {
    wl(x, 0.0, 2.3, QT+0.05, -1); wl(x, -0.6, 1.35, 2.3, -1); wl(x, -1.2, 0.3, 1.35, -1);
    wl(x+1, -10.0, 2.3, QT+0.05, 1); wl(x+1, -9.4, 1.35, 2.3, 1); wl(x+1, -8.8, 0.3, 1.35, 1);
  });

  // shop: front cladding ribs, roof-access ladder with cage
  for(let z=1.4; z<15.7; z+=0.85) BB(FX-0.06, QT+5.9, z-0.05, FX+0.02, EH-0.02, z+0.05, clad, 0.005);
  [14.8, 15.3].forEach(z => BB(WX0-0.12, QT+0.4, z-0.03, WX0-0.06, EH+0.9, z+0.03, steel, 0.003));
  for(let y=QT+0.7; y<EH+0.8; y+=0.32) BB(WX0-0.12, y, 14.8, WX0-0.08, y+0.035, 15.3, steel, 0.003);
  for(let y=QT+3.0; y<EH+0.6; y+=0.9){ const h = add(new THREE.TorusGeometry(0.38, 0.025, 4, 10, Math.PI), steel, WX0-0.1, y, 15.05); h.rotation.set(Math.PI/2, 0, Math.PI/2); }
  [15.05-0.38, 15.05+0.38].forEach(z => BB(WX0-0.5, QT+3.0, z-0.02, WX0-0.1, EH+0.6, z+0.02, steel, 0.003));
  tube([WX0-0.48, QT+3.0, 15.05-0.38], [WX0-0.48, EH+0.6, 15.05-0.38], 0.012, steel);

  // ship: repair patches in primer, hull portholes, jackstaff and ensign staff with team pennants, deck lockers
  [[-1.8, 3.6, 1.3], [1.2, 3.35, 0.9]].forEach(([x,y,w]) => { const m = B(w, 0.6, 0.05, primer, x, y, z0 + (hz(x, y) + 0.015)); m.rotation.y = 0.02; });
  [-1, 1].forEach(s => { for(let x=-8; x<=2; x+=1.5){ const m = Cz(0.1, 0.05, glass, x, 4.05, z0 + s*(hz(x, 4.05) + 0.0), 8); } });
  C(0.035, 1.6, greyL, 9.85, Yd+0.85, z0, 5); BB(9.86, Yd+1.15, z0-0.02, 10.5, Yd+1.55, z0+0.02, T, 0.003);
  C(0.035, 1.6, greyL, -9.7, Yd+0.85, z0, 5); BB(-10.4, Yd+1.15, z0-0.02, -9.72, Yd+1.55, z0+0.02, T, 0.003);
  [[4.6, 1.5],[4.6, -1.5],[-5.4, 0.6]].forEach(([x,dz]) => BB(x-0.35, Yd+0.05, z0+dz-0.25, x+0.35, Yd+0.6, z0+dz+0.25, greyD, 0.03));
  [[5.6, 0], [-6.6, -1.4]].forEach(([x,dz]) => BB(x-0.4, Yd+0.05, z0+dz-0.4, x+0.4, Yd+0.15, z0+dz+0.4, greyL, 0.02));   // hatches
  [-1, 1].forEach(s => { const r = add(new THREE.TorusGeometry(0.22, 0.05, 5, 10), M(0xe2571e), 0.3, 6.1, z0 + s*1.79); r.rotation.y = 0; });

  // truck crane extras and welder gas bottles
  [-1, 1].forEach(s => { BB(-3.8, 1.15, s*1.32-0.15, -1.6, 1.55, s*1.32+0.15, steel, 0.02, TC); });
  BB(3.5, 0.6, -1.35, 4.0, 0.7, -1.2, steel, 0.005, TC); BB(3.5, 1.05, -1.35, 4.0, 1.15, -1.2, steel, 0.005, TC);
  strut([5.2, 3.0, -1.25], [5.35, 3.0, -1.55], 0.04, dark, TC); BB(5.25, 2.6, -1.65, 5.4, 3.1, -1.5, dark, 0.005, TC);
  C(0.1, 0.15, M(0xe8a020), 4.6, 3.47, -0.6, 8, TC);
  C(0.1, 1.4, steel, 3.2, 2.45, 1.1, 6, TC); C(0.35, 1.0, steel, 0.0, 2.1, 1.0, 10, TC).rotation.z = Math.PI/2;
  [[3.2, 2.0],[3.2, 4.4]].forEach(([x,z]) => { C(0.13, 1.3, white, x-0.75, QT+1.3, z+0.38, 8); C(0.13, 1.3, M(0x2f6a3a), x-0.45, QT+1.3, z+0.38, 8); });
  tube([4.9, QT+0.5, 2.0], [6.6, QT+0.05, 0.9], 0.03, dark); tube([6.6, QT+0.05, 0.9], [6.8, QT+0.1, 0.35], 0.03, dark);

  // office front: pallets, crates, bench and bin
  [[-16.6, 0.2], [-14.6, 0.2]].forEach(([x,z], i) => {
    [-0.45, 0, 0.45].forEach(dz => BB(x-0.55, QT, z+dz-0.06, x+0.55, QT+0.1, z+dz+0.06, wood, 0.005));
    for(let k=0;k<5;k++) BB(x-0.6+k*0.28, QT+0.1, z-0.55, x-0.5+k*0.28, QT+0.14, z+0.55, woodL, 0.003);
    BB(x-0.5, QT+0.14, z-0.5, x+0.5, QT+0.14+(i?0.6:0.9), z+0.5, i ? woodL : greyL, 0.03);
    [-0.25, 0.25].forEach(dx => BB(x+dx-0.03, QT+0.14, z-0.52, x+dx+0.03, QT+0.16+(i?0.6:0.9), z+0.52, dark, 0.003));
  });
  BB(-13.4, QT+0.4, 0.4, -12.6, QT+0.47, 0.8, wood, 0.01); [-13.3, -12.7].forEach(x => BB(x-0.03, QT, 0.45, x+0.03, QT+0.4, 0.75, dark, 0.003));
  C(0.25, 0.9, M(0x3b5a3a), -18.9, QT+0.45, 0.5, 10);

  // extra caisson stiffener girders
  [1.2, 2.4].forEach(y => BB(12.35, y-0.06, -9.9, 12.45, y+0.06, -0.1, grey, 0.01));

  // =====================================================================
  // STAGE 3d — finishing detail
  // =====================================================================
  // vertical panel joints on the quay's outer faces
  for(let x=-19; x<12; x+=3){ BB(x-0.04, 0.05, 16.98, x+0.04, QT-0.1, 17.03, concD, 0.003); BB(x-0.04, 0.05, -17.03, x+0.04, QT-0.1, -16.98, concD, 0.003); }
  for(let z=-14; z<17; z+=3) BB(-22.03, 0.05, z-0.04, -21.98, QT-0.1, z+0.04, concD, 0.003);
  [-15.5, -13, -10.8, 1.4, 4.6, 13.2, 15.8].forEach(z => BB(11.98, 0.3, z-0.04, 12.03, QT-0.3, z+0.04, concD, 0.003));
  // bridge window mullions
  [-1, 1].forEach(s => { for(let x=-0.8; x<2.6; x+=0.55) BB(x-0.03, 7.2, z0+s*1.42-0.03, x+0.03, 7.82, z0+s*1.42+0.03, greyL, 0.003); });
  [-0.4, 0.4].forEach(dz => BB(3.3, 7.2, z0+dz-0.03, 3.4, 7.82, z0+dz+0.03, greyL, 0.003));
  // counter-jib walkway and railing
  BB(JX0+0.2, jy1-0.06, -0.55, -1.4, jy1, 0.55, steel, 0.01, UP_);
  for(let x=JX0+0.3; x<-1.4; x+=1.1) [-0.53, 0.53].forEach(z => BB(x-0.03, jy1, z-0.03, x+0.03, jy1+1.0, z+0.03, yellowD, 0.005, UP_));
  [-0.53, 0.53].forEach(z => BB(JX0+0.3, jy1+0.95, z-0.03, -1.5, jy1+1.0, z+0.03, yellowD, 0.005, UP_));
  // shop window transoms
  [[WZ0, -1], [WZ1, 1]].forEach(([wz, s]) => { for(let x=WX0+1.6; x<WX1-0.5; x+=2.8){ BB(x-0.65, QT+2.15, Math.min(wz, wz+s*0.09), x+0.65, QT+2.2, Math.max(wz, wz+s*0.09), dark, 0.003); BB(x-0.02, QT+5.08, Math.min(wz, wz+s*0.08), x+0.02, QT+6.32, Math.max(wz, wz+s*0.08), dark, 0.003); } });
  // base courses
  BB(WX0-0.06, QT, WZ0-0.06, WX1+0.06, QT+0.5, WZ1+0.06, concD, 0.02);
  // crane cable trench covers
  for(let x=-9.6; x<10.5; x+=1.5) BB(x, QT, -14.45, x+1.4, QT+0.025, -14.05, steel, 0.003);
  // tug extras
  [-1, 1].forEach(s => { const r = add(new THREE.TorusGeometry(0.2, 0.05, 5, 10), M(0xe2571e), -0.2, 2.2, s*1.03, TG); r.rotation.y = 0; });
  [-0.7, 0.7].forEach(dz => BB(-0.65, 3.62, dz-0.02, 1.25, 3.95, dz+0.02, white, 0.003, TG));
  [-0.6, 0.6].forEach(x => [-0.7, 0.7].forEach(dz => BB(x-0.02, 3.62, dz-0.02, x+0.02, 3.95, dz+0.02, white, 0.003, TG)));
  C(0.12, 0.15, greyD, 0.9, 3.7, 0, 8, TG); Cx(0.12, 0.2, lamp, 1.05, 3.85, 0, 8, TG);
  Cz(0.25, 0.7, dark, -2.6, 1.85, 0, 10, TG);                                       // towing winch drum
  BB(-3.0, 1.5, -0.45, -2.2, 1.65, 0.45, dark, 0.01, TG);
  // small boat extras
  [-0.4, 0.4].forEach(dz => BB(bx0+2.2, KYb+1.74, ZS+dz-0.25, bx0+2.7, KYb+2.3, ZS+dz+0.25, M(0x2a2c2d), 0.03));
  C(0.03, 1.4, dark, bx0+5.4, KYb+3.85, ZS+0.5, 5); C(0.03, 1.0, dark, bx0+5.6, KYb+3.65, ZS-0.5, 5);
  { const r = add(new THREE.TorusGeometry(0.2, 0.05, 5, 10), M(0xe2571e), bx0+3.4, KYb+2.5, ZS+1.0); }
  // more frames inside hull module 1 (longitudinal stringers)
  [-0.8, 0.8].forEach(dz => BB(HMx-1.9, QT+1.6, HMz+dz-0.04, HMx+1.9, QT+2.05, HMz+dz+0.04, primer, 0.005));
  for(let x=HMx-1.8; x<=HMx+1.81; x+=0.6) [-1, 1].forEach(s => BB(x-0.04, QT+0.4, HMz+s*(1.22)-0.05, x+0.04, QT+1.55, HMz+s*1.22+0.05, primer, 0.003));
  // job boxes, hose reels and lifebuoy stations on the quay
  [[8.2, 5.0], [-5.0, -16.4]].forEach(([x,z]) => { BB(x-0.6, QT, z-0.35, x+0.6, QT+0.75, z+0.35, T, 0.03); BB(x-0.63, QT+0.75, z-0.38, x+0.63, QT+0.8, z+0.38, dark, 0.005); BB(x-0.1, QT+0.55, z+0.35, x+0.1, QT+0.65, z+0.39, steel, 0.003); });
  [[10.0, 4.8], [-11.2, -14.6]].forEach(([x,z]) => { BB(x-0.3, QT, z-0.25, x+0.3, QT+0.08, z+0.25, steel, 0.005); [-0.22, 0.22].forEach(dz => BB(x-0.05, QT+0.08, z+dz-0.03, x+0.05, QT+0.75, z+dz+0.03, red, 0.003)); Cz(0.3, 0.36, red, x, QT+0.6, z, 10); Cz(0.33, 0.3, dark, x, QT+0.6, z, 10); });
  [[11.0, -12.0], [11.0, 2.4], [-4.1, 0.45], [-12.6, -9.8], [-12.6, -0.4], [-0.5, 5.6]].forEach(([x,z]) => {
    BB(x-0.12, QT, z-0.12, x+0.12, QT+0.08, z+0.12, steel, 0.005); C(0.04, 1.4, red, x, QT+0.75, z, 6);
    const r = add(new THREE.TorusGeometry(0.28, 0.07, 5, 10), M(0xe2571e), x, QT+1.1, z + 0.08); r.rotation.y = Math.PI/2*(Math.abs(x) > 10.5 ? 1 : 0);
  });

  // I-beam stock between the gantry rail and the pump house
  for(let L=0; L<3; L++){
    const yb = QT + L*0.33;
    [-20.4, -17.9].forEach(x => BB(x-0.1, yb, -10.72, x+0.1, yb+0.06, -9.62, wood, 0.003));
    for(let k=0;k<4;k++){
      const z = -10.55 + k*0.28, y = yb + 0.06;
      BB(-20.7, y, z-0.1, -17.6, y+0.03, z+0.1, plateS, 0.003);
      BB(-20.7, y+0.03, z-0.015, -17.6, y+0.24, z+0.015, plateS, 0.003);
      BB(-20.7, y+0.24, z-0.1, -17.6, y+0.27, z+0.1, plateS, 0.003);
    }
  }
  // pump house brick piers and roof drains
  [[PX0, PZ0],[PX1, PZ0],[PX0, PZ1],[PX1, PZ1]].forEach(([x,z]) => BB(x-0.12, QT+0.6, z-0.12, x+0.12, PH, z+0.12, brickD, 0.02));
  [-18.25].forEach(x => [PZ0, PZ1].forEach(z => BB(x-0.15, QT+0.6, z-0.08, x+0.15, PH, z+0.08, brickD, 0.02)));
  [[PX0+0.3, PZ1], [PX1-0.3, PZ0]].forEach(([x,z]) => { const s = z > -6 ? 1 : -1; BB(x-0.06, QT+0.6, z+s*0.06, x+0.06, PH+0.2, z+s*0.18, steel, 0.003); });
  // festoon power cable for the gantry
  [-15.5, -13.5].forEach(x => { C(0.05, 2.4, galv, x, QT+1.2, -11.45, 6); BB(x-0.06, QT, -11.51, x+0.06, QT+0.05, -11.39, steel, 0.003); });
  tube([-15.5, QT+2.35, -11.45], [-13.5, QT+2.35, -11.45], 0.025, dark);
  tube([-15.5, QT+2.35, -11.45], [-14.8, QT+6.5, -11.2], 0.025, dark);
}});
