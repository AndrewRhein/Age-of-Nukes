registerVehicle({ id:'2a3-kondensator', nation:'Soviet Union', name:'2A3 Kondensator-2P', role:'Super-heavy 406 mm self-propelled gun (Soviet, 1957)', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const body = paint(0x4e5833);
  const bodyD = paint(0x434c2c);
  const metal = M(0x3a3c3c, {roughness:0.7});
  const gunM = paint(0x4a5431);
  const grate = M(0x2e302c);
  const T = mats.team;

  // ---------- key dimensions ----------
  const D = 1.68;           // deck height
  const A = 3.62;           // bore axis height (travel)
  const TX = -1.8;          // trunnion x
  const TRK_Z = 1.2, TRK_W = 0.66;

  // helpers
  const X_AXIS = new THREE.Vector3(1,0,0), Y_AXIS = new THREE.Vector3(0,1,0);
  function rod(a, b, r, mat, seg=8){
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(Y_AXIS, d.normalize());
    return m;
  }
  function xcyl(r1, r2, x0, x1, y, z, mat, seg=16){ // cylinder along X, r1 at x0, r2 at x1
    const m = add(cyl(r2, r1, x1-x0, seg), mat, (x0+x1)/2, y, z);
    m.rotation.z = -Math.PI/2; return m;
  }
  function zcyl(r, z0, z1, x, y, mat, seg=14){
    const m = add(cyl(r, r, z1-z0, seg), mat, x, y, (z0+z1)/2);
    m.rotation.x = Math.PI/2; return m;
  }

  // ================= HULL =================
  // lower hull (between tracks)
  extrude([[-5.0,0.5],[4.25,0.42],[5.1,0.92],[5.1,1.26],[-5.05,1.26],[-5.08,0.75]], 1.72, body, 0, undefined, 0.05);
  // upper hull with sloped front & rear
  frustum([[-5.06,-0.98],[5.12,-0.98],[5.12,0.98],[-5.06,0.98]], [[-4.98,-0.95],[4.78,-0.95],[4.78,0.95],[-4.98,0.95]], 1.24, D, body);
  // fenders (mudguards) along the full length
  for(const s of [-1,1]){
    add(box(10.3, 0.05, 0.72, 0.01), body, 0.02, 1.265, s*1.2);
    // outer lip / narrow skirt carrying the team stripe
    add(box(10.3, 0.2, 0.04, 0.01), body, 0.02, 1.18, s*1.565);
    for(let i=0;i<7;i++){
      const x = -4.3 + i*1.45;
      add(box(1.15, 0.08, 0.02, 0.005), T, x, 1.19, s*1.59);
    }
    // front & rear mudflaps (angled)
    const ff = add(box(0.42, 0.04, 0.7, 0.01), body, 5.3, 1.2, s*1.2); ff.rotation.z = -0.35;
    const rf = add(box(0.32, 0.04, 0.7, 0.01), body, -5.26, 1.2, s*1.2); rf.rotation.z = 0.5;
    // fender support brackets
  }

  // ================= RUNNING GEAR =================
  const wheelX = []; for(let i=0;i<8;i++) wheelX.push(-3.85 + i*(7.6/7));
  const WR = 0.36, WY = 0.44;
  const SPR = [-4.72, 0.78], IDL = [4.66, 0.70];
  for(const s of [-1,1]){
    const zc = s*TRK_Z;
    wheelX.forEach(x => {
      zcyl(WR, zc-0.27, zc+0.27, x, WY, metal, 16);
      zcyl(0.13, s>0 ? zc+0.26 : zc-0.31, s>0 ? zc+0.31 : zc-0.26, x, WY, mats.steel, 8); // hub cap
      zcyl(0.08, s>0 ? 0.8 : -0.95, s>0 ? 0.95 : -0.8, x, WY, mats.steel, 8); // axle stub
    });
    // drive sprocket (rear)
    zcyl(0.34, zc-0.3, zc+0.3, SPR[0], SPR[1], metal, 14);
    for(let k=0;k<9;k++){
      const a = k/9*Math.PI*2;
      const t = add(box(0.1,0.1,0.5,0.01), mats.dark, SPR[0]+Math.cos(a)*0.36, SPR[1]+Math.sin(a)*0.36, zc);
      t.rotation.z = a;
    }
    zcyl(0.18, s>0 ? zc+0.29 : zc-0.36, s>0 ? zc+0.36 : zc-0.29, SPR[0], SPR[1], mats.steel, 10);
    zcyl(0.2, s>0 ? 0.85 : -0.95, s>0 ? 0.95 : -0.85, SPR[0], SPR[1], metal, 10); // final drive housing
    // idler (front)
    zcyl(0.33, zc-0.27, zc+0.27, IDL[0], IDL[1], metal, 16);
    zcyl(0.335, zc-0.05, zc+0.05, IDL[0], IDL[1], mats.dark, 16);
    zcyl(0.12, s>0 ? zc+0.26 : zc-0.32, s>0 ? zc+0.32 : zc-0.26, IDL[0], IDL[1], mats.steel, 8);
    zcyl(0.1, s>0 ? 0.8 : -0.95, s>0 ? 0.95 : -0.8, IDL[0], IDL[1], metal, 8);

    // ---- track: convex hull around first/last wheel, idler, sprocket ----
    const circ = [[wheelX[0], WY, WR+0.04], [wheelX[7], WY, WR+0.04], [IDL[0], IDL[1], 0.37], [SPR[0], SPR[1], 0.38]];
    let pts = [];
    circ.forEach(([cx,cy,r]) => { for(let k=0;k<24;k++){ const a=k/24*Math.PI*2; pts.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } });
    pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
    const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const lo=[],hi=[];
    for(const p of pts){ while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); }
    for(const p of pts.slice().reverse()){ while(hi.length>=2&&cr(hi[hi.length-2],hi[hi.length-1],p)<=0) hi.pop(); hi.push(p); }
    const hull = lo.slice(0,-1).concat(hi.slice(0,-1));
    // merge very short edges
    const path = [];
    hull.forEach(p => { if(!path.length || Math.hypot(p[0]-path[path.length-1][0], p[1]-path[path.length-1][1]) > 0.38) path.push(p); });
    const cxm = path.reduce((a,p)=>a+p[0],0)/path.length, cym = path.reduce((a,p)=>a+p[1],0)/path.length;
    let perim = 0; const segs = [];
    for(let i=0;i<path.length;i++){
      const a = path[i], b = path[(i+1)%path.length];
      const L = Math.hypot(b[0]-a[0], b[1]-a[1]);
      const ang = Math.atan2(b[1]-a[1], b[0]-a[0]);
      const m = add(box(L+0.05, 0.08, TRK_W, 0.01), mats.track, (a[0]+b[0])/2, (a[1]+b[1])/2, zc);
      m.rotation.z = ang;
      segs.push({a, b, L, ang, s0:perim}); perim += L;
    }
    // grousers / track shoes
    const step = 0.6;
    for(let d=0.05; d<perim; d+=step){
      const sg = segs.find(q => d >= q.s0 && d < q.s0+q.L); if(!sg) continue;
      const t = (d-sg.s0)/sg.L;
      const px = sg.a[0]+(sg.b[0]-sg.a[0])*t, py = sg.a[1]+(sg.b[1]-sg.a[1])*t;
      let nx = -Math.sin(sg.ang), ny = Math.cos(sg.ang);
      if(nx*(px-cxm)+ny*(py-cym) < 0){ nx=-nx; ny=-ny; }
      const g = add(box(0.1, 0.05, TRK_W+0.04, 0.01), mats.pad, px+nx*0.045, py+ny*0.045, zc);
      g.rotation.z = sg.ang;
    }
    // return rollers under the top run
    for(const x of [2.3, -0.4, -3.1]){
      // top run y at x (line idler top -> sprocket top)
      const ytop = IDL[1]+0.37 + (SPR[1]+0.38 - IDL[1]-0.37) * (IDL[0]-x)/(IDL[0]-SPR[0]);
      const ry = ytop - 0.04 - 0.12;
      zcyl(0.12, zc-0.2, zc+0.2, x, ry, metal, 10);
    }
  }

  // ================= FRONT: DRIVER'S CAB, LIGHTS =================
  frustum([[3.15,-0.8],[4.4,-0.8],[4.4,0.8],[3.15,0.8]], [[3.25,-0.68],[4.12,-0.68],[4.12,0.68],[3.25,0.68]], D, D+0.78, body);
  // vision slits front (3) and sides
  for(const z of [-0.4, 0, 0.4]){ const v = add(box(0.06, 0.08, 0.26, 0.01), mats.glass, 4.27, D+0.5, z); v.rotation.z = 0.36; }
  for(const s of [-1,1]){
    add(box(0.3, 0.08, 0.04, 0.01), mats.glass, 3.75, D+0.5, s*0.75);
    add(box(0.42, 0.04, 0.05, 0.01), metal, 3.75, D+0.58, s*0.76); // rain guard
  }
  // roof hatch + periscopes
  add(cyl(0.3, 0.3, 0.07, 14), metal, 3.6, D+0.8, -0.2);
  add(box(0.1, 0.06, 0.12, 0.01), metal, 3.6, D+0.86, -0.42); // hatch hinge
  for(const z of [0.15, 0.4]){ add(box(0.12, 0.14, 0.18, 0.02), metal, 3.98, D+0.85, z); add(box(0.02, 0.07, 0.14, 0.005), mats.glass, 4.05, D+0.86, z); }
  // antenna on cab
  add(cyl(0.06, 0.08, 0.1, 8), metal, 3.35, D+0.83, 0.6);
  add(cyl(0.012, 0.012, 1.6, 4), mats.dark, 3.35, D+1.65, 0.6);
  // grab handles on cab
  for(const s of [-1,1]) add(box(0.4, 0.04, 0.04, 0.01), metal, 3.6, D+0.6, s*0.79);

  // headlights in guards on front fenders
  for(const s of [-1,1]){
    const z = s*1.25;
    add(box(0.16, 0.22, 0.16, 0.02), metal, 4.98, 1.39, z);        // bracket
    xcyl(0.11, 0.11, 4.92, 5.1, 1.56, z, body, 12);                 // lamp body
    xcyl(0.085, 0.085, 5.1, 5.12, 1.56, z, mats.lamp, 12);           // lens
    // guard cage
    rod([5.02,1.29,z-0.15],[5.22,1.72,z-0.15], 0.018, metal, 5);
    rod([5.02,1.29,z+0.15],[5.22,1.72,z+0.15], 0.018, metal, 5);
    rod([5.22,1.72,z-0.15],[5.22,1.72,z+0.15], 0.018, metal, 5);
    rod([5.16,1.58,z-0.15],[5.16,1.58,z+0.15], 0.018, metal, 5);
    // small convoy light
    add(box(0.08, 0.07, 0.08, 0.01), mats.red, 4.9, 1.31, s*1.48);
  }
  // tow hooks front + rear
  for(const s of [-1,1]){
    add(box(0.18, 0.16, 0.12, 0.02), metal, 5.13, 0.95, s*0.6);
    zcyl(0.05, s*0.6-0.1, s*0.6+0.1, 5.22, 0.95, mats.dark, 8);
    add(box(0.18, 0.16, 0.12, 0.02), metal, -5.12, 0.85, s*0.6);
    zcyl(0.05, s*0.6-0.1, s*0.6+0.1, -5.21, 0.85, mats.dark, 8);
  }
  // glacis: weld seam/plate edges and tow cable loops
  add(box(0.05, 0.04, 1.9, 0.01), bodyD, 5.04, 1.26, 0);
  // lifting eyes on the glacis
  for(const z of [-0.7, 0.7]){ const e = add(new THREE.TorusGeometry(0.06, 0.02, 5, 8), mats.steel, 4.9, 1.47, z); e.rotation.z = -0.5; }

  // ================= GUN TRAVEL LOCK (A-frame) =================
  const LX = 4.66;
  const rAt = x => 0.5 - (x + 4.0) * (0.18/18.9);
  const lockTop = A - rAt(LX) - 0.02;
  for(const s of [-1,1]){
    add(box(0.3, 0.1, 0.3, 0.02), metal, LX, D+0.04, s*0.72);       // foot plate
    zcyl(0.06, s*0.72-0.12, s*0.72+0.12, LX, D+0.14, mats.steel, 8); // hinge pin
    rod([LX, D+0.14, s*0.72], [LX, lockTop-0.18, s*0.18], 0.075, metal, 8);
    // diagonal brace back to the deck
    rod([LX-0.95, D+0.02, s*0.55], [LX, lockTop-0.5, s*0.3], 0.045, metal, 6);
    add(box(0.16, 0.06, 0.16, 0.01), metal, LX-0.95, D+0.03, s*0.55);
    // saddle jaws
    const jaw = add(box(0.3, 0.42, 0.1, 0.02), metal, LX, lockTop+0.08, s*(rAt(LX)+0.05));
    jaw.rotation.x = s*0.25;
  }
  add(box(0.36, 0.2, 0.62, 0.03), metal, LX, lockTop-0.1, 0);      // saddle
  add(box(0.3, 0.05, 0.4, 0.01), mats.rubber, LX, lockTop+0.005, 0); // pad
  // clamp strap over the barrel
  const strap = add(new THREE.TorusGeometry(rAt(LX)+0.03, 0.035, 5, 16, Math.PI), mats.steel, LX, A, 0);
  strap.rotation.y = Math.PI/2;

  // ================= GUN MOUNT: SIDE GIRDERS =================
  const gProf = [[-4.6,D],[0.9,D],[0.3,D+0.8],[-1.0,A+0.3],[-1.8,A+0.55],[-2.6,A+0.3],[-3.9,D+1.0],[-4.6,D+0.6]];
  for(const s of [-1,1]){
    extrude(gProf, 0.16, body, s*0.82, undefined, 0.03);
    // stiffening flange along the top edge
    rod([0.3, D+0.8, s*0.92], [-1.0, A+0.3, s*0.92], 0.04, bodyD, 6);
    rod([-2.6, A+0.3, s*0.92], [-3.9, D+1.0, s*0.92], 0.04, bodyD, 6);
    // vertical stiffeners (ribs) on outer face
    for(const x of [-3.6, -0.9]) add(box(0.1, 0.8, 0.06, 0.01), bodyD, x, D+0.42, s*0.92);
    // base flange to deck
    add(box(5.6, 0.08, 0.36, 0.02), metal, -1.85, D+0.04, s*0.82);
    // bolts along base
    // trunnion boss
    zcyl(0.4, s>0 ? 0.88 : -1.02, s>0 ? 1.02 : -0.88, TX, A, metal, 16);
    zcyl(0.2, s>0 ? 1.02 : -1.08, s>0 ? 1.08 : -1.02, TX, A, mats.steel, 10);
    // team stripe following the girder's sloped edges
    add(box(2.7, 0.2, 0.03, 0.01), T, -1.85, 3.1, s*0.915);
    const t1 = add(box(0.9, 0.14, 0.03, 0.01), T, -0.45, A-0.1, s*0.915); t1.rotation.z = -0.83;
  }
  // trunnion pin through cradle
  zcyl(0.22, -0.9, 0.9, TX, A, mats.steel, 12);
  // cross beams between girders
  add(box(0.3, 0.3, 1.5, 0.03), body, -4.3, D+0.35, 0);
  add(box(0.3, 0.25, 1.5, 0.03), body, 0.55, D+0.25, 0);

  // ================= CRADLE + RECOIL SYSTEM =================
  xcyl(0.66, 0.66, -3.9, 1.4, A, 0, gunM, 18);
  xcyl(0.72, 0.72, 1.25, 1.5, A, 0, metal, 18);   // front collar
  xcyl(0.72, 0.72, -3.95, -3.75, A, 0, metal, 18); // rear collar
  xcyl(0.7, 0.7, -2.0, -1.6, A, 0, metal, 18);    // trunnion band
  for(const s of [-1,1]){
    // recoil brake / recuperator cylinders on top
    xcyl(0.22, 0.22, -3.7, 1.25, A+0.72, s*0.34, gunM, 14);
    xcyl(0.25, 0.25, 1.2, 1.4, A+0.72, s*0.34, metal, 14);
    xcyl(0.12, 0.12, -4.0, -3.7, A+0.72, s*0.34, mats.steel, 10); // piston rod to breech
    // cylinder straps
    for(const x of [-2.6, -0.6]) xcyl(0.25, 0.25, x, x+0.12, A+0.72, s*0.34, metal, 14);
    // equilibrator cylinders (cradle side -> girder top)
    rod([0.9, A-0.1, s*0.68], [-0.95, A+0.1, s*0.75], 0.09, metal, 8);
  }
  // replenisher cylinder on top centre
  xcyl(0.13, 0.13, -3.2, 0.4, A+0.95, 0, gunM, 10);
  for(const x of [-2.8, -1.2, 0.2]) add(box(0.08, 0.22, 0.2, 0.01), metal, x, A+0.84, 0);
  // hydraulic lines
  rod([-3.6, A+0.95, 0.12], [-4.05, A+0.5, 0.45], 0.025, mats.dark, 5);

  // ---- elevating gear: big toothed arc ----
  {
    const r0 = 0.6, r1 = 1.85, a0 = 200*Math.PI/180, a1 = 262*Math.PI/180;
    const shp = [];
    for(let i=0;i<=10;i++){ const a=a0+(a1-a0)*i/10; shp.push([TX+Math.cos(a)*r1, A+Math.sin(a)*r1]); }
    for(let i=10;i>=0;i--){ const a=a0+(a1-a0)*i/10; shp.push([TX+Math.cos(a)*r0, A+Math.sin(a)*r0]); }
    extrude(shp, 0.14, metal, 0, undefined, 0.02);
    // lightening holes look (dark discs)
    for(const a of [215, 232, 248]){ const ar=a*Math.PI/180; zcyl(0.16, -0.08, 0.08, TX+Math.cos(ar)*1.2, A+Math.sin(ar)*1.2, mats.dark, 10); }
    // teeth
    for(let d=203; d<=260; d+=6){
      const a = d*Math.PI/180;
      const t = add(box(0.07, 0.1, 0.12, 0.01), mats.steel, TX+Math.cos(a)*(r1+0.04), A+Math.sin(a)*(r1+0.04), 0);
      t.rotation.z = a;
    }
    // pinion & gearbox
    const pa = 246*Math.PI/180, pr = r1+0.18;
    const px = TX+Math.cos(pa)*pr, py = A+Math.sin(pa)*pr;
    zcyl(0.14, -0.1, 0.1, px, py, mats.steel, 10);
    zcyl(0.05, -0.74, 0.74, px, py, mats.steel, 6); // cross shaft to girders
    add(box(0.55, Math.max(0.15, py-D), 0.5, 0.03), metal, px-0.4, D+(py-D)/2, 0);
    // electric drive motor
    xcyl(0.13, 0.13, px-1.1, px-0.65, D+0.2, 0.0, bodyD, 10);
    add(box(0.1, 0.24, 0.3, 0.02), metal, px-1.15, D+0.12, 0);
  }

  // ================= BARREL =================
  xcyl(0.5, 0.5, -4.05, 1.5, A, 0, gunM, 16); // inside cradle
  const secs = [1.5, 4.9, 8.4, 11.8, 14.55];
  for(let i=0;i<secs.length-1;i++){
    xcyl(rAt(secs[i]), rAt(secs[i+1]), secs[i], secs[i+1], A, 0, gunM, 16);
    if(i>0) xcyl(rAt(secs[i])+0.04, rAt(secs[i])+0.04, secs[i]-0.12, secs[i]+0.12, A, 0, gunM, 16); // band
  }
  xcyl(rAt(1.5)+0.05, rAt(1.5)+0.05, 1.5, 1.8, A, 0, gunM, 16);
  xcyl(0.36, 0.38, 14.55, 14.9, A, 0, gunM, 16);   // muzzle swell
  xcyl(0.2, 0.2, 14.9, 14.92, A, 0, mats.dark, 14); // bore
  // ================= BREECH =================
  add(box(1.0, 1.2, 1.2, 0.08), metal, -4.5, A, 0);
  add(box(0.12, 0.9, 0.9, 0.03), mats.steel, -5.06, A, 0);   // breech block face
  add(box(0.1, 0.12, 0.5, 0.02), mats.dark, -5.13, A+0.15, 0); // handle
  add(box(0.4, 0.18, 0.18, 0.02), mats.dark, -4.8, A+0.7, 0.3); // firing mechanism
  for(const s of [-1,1]) add(box(0.2, 0.3, 0.12, 0.02), metal, -4.3, A, s*0.66);

  // ================= REAR LOADING PLATFORM, RAMMER, CRANE =================
  const PR = 2.6;
  add(box(1.25, 0.08, 2.9, 0.02), grate, -5.35, PR, 0);
  // supports from hull
  for(const s of [-1,1]){
    rod([-4.85, D, s*0.8], [-4.85, PR-0.04, s*0.8], 0.06, metal, 8);
    rod([-5.06, 1.0, s*0.75], [-5.9, PR-0.04, s*0.9], 0.05, metal, 6);
    add(box(0.18, 0.18, 0.18, 0.02), metal, -5.08, 1.0, s*0.75);
  }
  // railing on the rear platform
  for(const z of [-1.4, -0.5, 0.5, 1.4]) rod([-5.93, PR, z], [-5.93, PR+0.95, z], 0.025, metal, 5);
  rod([-5.93, PR+0.95, -1.42], [-5.93, PR+0.95, 1.42], 0.025, metal, 5);
  rod([-5.93, PR+0.5, -1.42], [-5.93, PR+0.5, 1.42], 0.02, metal, 5);
  for(const s of [-1,1]) rod([-5.93, PR+0.95, s*1.42], [-4.78, PR+0.95, s*1.42], 0.025, metal, 5);
  for(const s of [-1,1]) rod([-4.78, PR, s*1.42], [-4.78, PR+0.95, s*1.42], 0.025, metal, 5);
  // rammer tray behind the breech
  for(const x of [-5.75, -5.25]) add(box(0.12, A-0.35-PR, 0.12, 0.02), metal, x, (PR+A-0.35)/2, 0);
  add(box(0.85, 0.06, 0.5, 0.01), metal, -5.5, A-0.32, 0);
  for(const s of [-1,1]) add(box(0.85, 0.16, 0.04, 0.01), metal, -5.5, A-0.24, s*0.25);
  // 406 mm shell on the tray
  xcyl(0.2, 0.2, -5.85, -5.35, A-0.08, 0, mats.olive, 12);
  xcyl(0.2, 0.04, -5.35, -5.12, A-0.08, 0, mats.olive, 12);
  xcyl(0.205, 0.205, -5.6, -5.55, A-0.08, 0, mats.brass, 12);
  // hydraulic rammer cylinder alongside
  xcyl(0.1, 0.1, -5.9, -5.1, A-0.25, 0.45, mats.steel, 8);
  add(box(0.1, A-0.25-PR, 0.1, 0.02), metal, -5.8, (PR+A-0.25)/2, 0.45);
  // loading crane: mast + jib + hook
  const CM = [-5.7, -1.2];
  add(box(0.3, 0.1, 0.3, 0.02), metal, CM[0], PR+0.08, CM[1]);
  rod([CM[0], PR+0.1, CM[1]], [CM[0], 5.62, CM[1]], 0.09, body, 10);
  add(cyl(0.13, 0.13, 0.12, 10), metal, CM[0], 5.55, CM[1]);
  rod([CM[0], 5.5, CM[1]], [-5.45, 5.5, 0.05], 0.065, body, 8);              // jib
  rod([CM[0], 4.7, CM[1]], [-5.52, 5.45, -0.3], 0.04, body, 6);              // jib brace
  add(cyl(0.08, 0.08, 0.12, 8), mats.dark, -5.45, 5.42, 0.05);              // pulley
  rod([-5.45, 5.38, 0.05], [-5.45, 4.0, 0.05], 0.012, mats.dark, 4);        // cable
  add(box(0.12, 0.14, 0.06, 0.01), mats.dark, -5.45, 3.95, 0.05);           // hook block
  // winch on the mast
  zcyl(0.1, CM[1]-0.12, CM[1]+0.12, CM[0]+0.14, 3.4, mats.steel, 8);
  add(box(0.1, 0.2, 0.2, 0.02), metal, CM[0]+0.06, 3.4, CM[1]);

  // ================= SIDE CREW PLATFORMS =================
  const PS = 2.55;
  for(const s of [-1,1]){
    // grating platform from girder outer face to beyond the fender
    add(box(5.0, 0.08, 0.68, 0.02), grate, -1.9, PS, s*1.24);
    // support posts down to the fender + diagonal braces to the girder
    for(const x of [-4.2, -1.9, 0.4]){
      rod([x, 1.29, s*1.5], [x, PS-0.04, s*1.5], 0.04, metal, 6);
      add(box(0.12, 0.04, 0.12, 0.01), metal, x, 1.3, s*1.5);
    }
    for(const x of [-3.0, -0.8]) rod([x, D+0.5, s*0.92], [x, PS-0.04, s*1.45], 0.035, metal, 6);
    // railings
    for(const x of [-4.35, -3.2, -2.05, -0.9, 0.3]) rod([x, PS, s*1.54], [x, PS+0.95, s*1.54], 0.025, metal, 5);
    rod([-4.37, PS+0.95, s*1.54], [0.32, PS+0.95, s*1.54], 0.025, metal, 5);
    rod([-4.37, PS+0.5, s*1.54], [0.32, PS+0.5, s*1.54], 0.02, metal, 5);
    rod([-4.37, PS+0.95, s*1.54], [-4.37, PS+0.95, s*0.95], 0.025, metal, 5);
    rod([-4.37, PS, s*0.95], [-4.37, PS+0.95, s*0.95], 0.025, metal, 5);
    // ladder at the front end of each platform, down to the fender
    for(const dz of [-0.2, 0.2]) rod([0.62, 1.29, s*1.24+dz], [0.5, PS, s*1.24+dz], 0.025, metal, 5);
    for(let i=1;i<5;i++){ const y = 1.29 + i*(PS-1.29)/5; const x = 0.62 - 0.12*i/5; rod([x, y, s*1.24-0.2], [x, y, s*1.24+0.2], 0.018, mats.steel, 4); }
    // hand rails beside ladder
    rod([0.5, PS, s*1.04], [0.62, PS+0.8, s*1.04], 0.02, metal, 4);
    // ammo / charge boxes on the platform rear
    add(box(0.6, 0.4, 0.45, 0.03), bodyD, -3.85, PS+0.24, s*1.22);
    add(box(0.62, 0.04, 0.47, 0.01), metal, -3.85, PS+0.44, s*1.22);
    // gun-laying sight on the left girder only
    if(s<0){
      add(box(0.3, 0.3, 0.16, 0.02), metal, -2.6, 3.35, -1.0);
      xcyl(0.06, 0.06, -2.4, -2.2, 3.45, -1.0, mats.dark, 8);
      add(box(0.04, 0.08, 0.06, 0.01), mats.glass, -2.19, 3.45, -1.0);
      zcyl(0.12, -1.15, -1.08, -2.7, 3.2, mats.steel, 10); // handwheel
    } else {
      zcyl(0.16, 1.08, 1.14, -2.7, 3.2, mats.steel, 12);   // elevation handwheel
      add(box(0.2, 0.2, 0.08, 0.02), metal, -2.7, 3.2, 1.03);
    }
  }

  // ================= FRONT DECK / FENDER DETAIL =================
  // engine-access hatches and grilles on the free deck area between mount and cab
  for(const z of [-0.45, 0.45]){
    add(box(1.0, 0.05, 0.7, 0.02), bodyD, 1.6, D+0.02, z);
    for(let i=0;i<3;i++) add(box(0.04, 0.03, 0.62, 0.005), mats.dark, 1.25+i*0.35, D+0.05, z);
  }
  add(box(0.7, 0.05, 1.5, 0.02), bodyD, 2.65, D+0.02, 0);
  for(const z of [-0.5, 0.5]) add(box(0.08, 0.05, 0.08, 0.01), mats.steel, 2.65, D+0.06, z);
  // spare track links on front glacis
  for(const z of [-0.4, 0.4]){ const l = add(box(0.06, 0.32, 0.36, 0.01), mats.track, 5.08, 1.1, z); l.rotation.z = -0.55; }
  // fender stowage: boxes, tools, cable, jerrycans
  for(const s of [-1,1]){
    const z = s*1.22;
    add(box(0.9, 0.42, 0.55, 0.03), bodyD, 1.6, 1.5, z);
    add(box(0.92, 0.04, 0.57, 0.01), metal, 1.6, 1.72, z);
    add(box(0.06, 0.08, 0.04, 0.01), mats.steel, 1.6, 1.6, z + s*0.29);
    add(box(0.7, 0.36, 0.55, 0.03), bodyD, 2.6, 1.47, z);
    // jerrycans
    for(const dx of [0, 0.24]){
      add(box(0.2, 0.36, 0.4, 0.02), body, 3.35+dx, 1.47, z);
    }
    // tow cable coil laid on the fender
    rod([3.85, 1.31, z-0.25], [4.75, 1.31, z-0.25], 0.035, mats.steel, 6);
    rod([3.85, 1.31, z+0.25], [4.75, 1.31, z+0.25], 0.035, mats.steel, 6);
    add(new THREE.TorusGeometry(0.25, 0.035, 5, 10, Math.PI), mats.steel, 4.75, 1.31, z).rotation.set(Math.PI/2, 0, -Math.PI/2);
    add(new THREE.TorusGeometry(0.25, 0.035, 5, 10, Math.PI), mats.steel, 3.85, 1.31, z).rotation.set(Math.PI/2, 0, Math.PI/2);
    // tools on the hull side above the fender
    if(s>0){
      rod([0.9, 1.32, 1.58], [2.2, 1.32, 1.58], 0.025, mats.brass, 5); // crowbar
      add(box(1.1, 0.04, 0.05, 0.01), M(0x6b5636), 3.6, 1.32, 1.6);  // shovel handle (on lip)
      add(box(0.26, 0.04, 0.2, 0.01), metal, 4.25, 1.32, 1.52);       // shovel blade
    } else {
      add(box(1.2, 0.08, 0.08, 0.01), M(0x6b5636), 3.7, 1.32, -1.55); // log/axe handle
      add(box(0.18, 0.12, 0.05, 0.01), metal, 4.35, 1.32, -1.55);       // axe head
      rod([0.9, 1.32, -1.58], [2.2, 1.32, -1.58], 0.025, mats.brass, 5);
    }
    // tool clamps on the lip
  }

  // ================= REAR HULL =================
  for(const s of [-1,1]){
    // exhausts on the rear plate
    add(box(0.5, 0.3, 0.12, 0.03), metal, -5.02, 1.0, s*0.4).rotation.y = Math.PI/2;
    xcyl(0.1, 0.1, -5.2, -5.06, 1.0, s*0.4, mats.dark, 10);
    // stowage boxes on rear plate
    add(box(0.3, 0.4, 0.7, 0.03), bodyD, -5.15, 0.6, s*0.45);
    add(box(0.32, 0.04, 0.72, 0.01), metal, -5.15, 0.82, s*0.45);
    // tail lights
    add(box(0.06, 0.08, 0.1, 0.01), mats.red, -5.1, 1.2, s*0.85);
    // rear fender stowage boxes (behind the side platforms)
    add(box(0.45, 0.3, 0.55, 0.03), bodyD, -4.75, 1.44, s*1.22);
  }
  // spare track links on the rear plate
  add(box(0.06, 0.3, 0.3, 0.01), mats.track, -5.1, 0.6, 0);
  // rear tow cable
  rod([-5.12, 1.18, -0.8], [-5.12, 1.18, 0.8], 0.035, mats.steel, 6);
  // rear deck: engine grille between girders
  add(box(0.25, 0.05, 1.3, 0.02), mats.dark, -4.85, D+0.02, 0);
}});
