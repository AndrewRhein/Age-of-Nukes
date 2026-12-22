// BMPT "Terminator" — tank support fighting vehicle on a T-72 chassis.
// Axes: +X front, +Y up, +Z right. Units ≈ metres.
registerVehicle({ id:'bmpt', nation:'Russia', name:'BMPT Terminator', role:'Tank support fighting vehicle', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const PI = Math.PI;

  // ---------- materials ----------
  const CAMO = ['#46512e', '#8c8260', '#2b361f', '#46512e', '#241f19'];       // mid green base, a little sand, dark green, black-brown
  const hullM   = camo(CAMO, {scale:1.7, seed:11});
  const turM    = camo(CAMO, {scale:1.8,  seed:5});
  const darkG   = paint(0x34401f);                 // small painted fittings
  const midG    = paint(0x434f2b);
  const eraM    = paint(0x4b5631);
  const eraM2   = paint(0x3e4829);
  const seam    = M(0x1f2616);
  const wheelM  = paint(0x3b4625);
  const steel   = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const drumM   = paint(0x3d4527);
  const woodM   = paint(0x5e4a30);
  const canvasM = paint(0x4f5134);
  const white   = M(0xd8d6cc);

  // track texture: links across the belt
  const trackTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
    const g = cv.getContext('2d');
    g.fillStyle = '#2c2c2b'; g.fillRect(0,0,64,32);
    g.fillStyle = '#1a1a1a'; g.fillRect(0,0,10,32); g.fillRect(32,0,6,32);
    g.fillStyle = '#3a3936'; g.fillRect(12,3,16,10); g.fillRect(12,19,16,10); g.fillRect(40,13,20,6);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const trackMat = len => { const t = trackTex.clone(); t.needsUpdate = true; t.repeat.set(len/0.3, 1); return M(0xffffff, {map:t, roughness:0.85}); };

  // rotated box helper
  function rb(w,h,d,mat,x,y,z,rx=0,ry=0,rz=0,parent,bev=0.03){
    const m = add(box(w,h,d,bev), mat, x,y,z, parent);
    m.rotation.set(rx,ry,rz); return m;
  }
  // cylinder along an axis: 'x' | 'z' | 'y'
  function cy(r1,r2,h,seg,mat,x,y,z,axis='z',parent){
    const m = add(cyl(r1,r2,h,seg), mat, x,y,z, parent);
    if(axis==='z') m.rotation.x = PI/2; else if(axis==='x') m.rotation.z = PI/2;
    return m;
  }

  // =====================================================================
  //  HULL
  // =====================================================================
  // lower hull (between the tracks) incl. nose and lower glacis
  extrude([[3.45,0.95],[3.08,1.12],[-3.45,1.12],[-3.45,0.72],[-3.18,0.45],[3.02,0.45]], 2.3, hullM, 0);
  // upper hull: glacis + deck, wider (sponsons over the tracks)
  extrude([[3.08,1.12],[2.25,1.5],[-3.36,1.5],[-3.45,1.4],[-3.45,1.12]], 2.7, hullM, 0);
  // belly plate seam & lower glacis weld line
  rb(0.05,0.03,2.2, seam, 3.26,0.71,0, 0,0,1.0);

  // fender shelves over the tracks (full length), with front mudguards
  [-1,1].forEach(s => {
    plate([[-3.45,1.3],[3.2,1.3],[3.2,1.8],[-3.45,1.8]].map(([x,z])=>[x,z*s]), 1.38, 1.44, midG, undefined, 0.015);
    // front mudguard angled down
    rb(0.42,0.04,0.5, midG, 3.37,1.33,s*1.55, 0,0,-0.6);
    // rear mudflap
    rb(0.04,0.42,0.5, rubber, -3.47,1.18,s*1.55);
    // stiffener lip under the shelf edge
    rb(6.6,0.06,0.04, darkG, -0.12,1.36,s*1.79);
  });

  // ---------- running gear ----------
  const TZ = 1.43, TW = 0.58;           // track centre & width
  const wheelX = [2.15,1.33,0.51,-0.31,-1.13,-2.1];
  const RW = 0.375, WY = 0.07 + RW;
  [-1,1].forEach(s => {
    const z = s*TZ;
    wheelX.forEach((x,i) => {
      cy(RW,RW,0.29,18, rubber, x,WY,z);
      cy(0.33,0.33,0.32,18, wheelM, x,WY,z);
      cy(0.17,0.17,0.36,8, darkG, x,WY,z);
      cy(0.075,0.09,0.42,6, steel, x,WY,z).name = 'hub';
      // torsion-bar arm from the hull side to the wheel (trailing toward rear)
      const ax = x + 0.2;
      rb(0.5,0.12,0.16, darkG, ax,WY+0.05,s*1.2, 0,0,-0.25);
    });
    // drive sprocket (rear) + final drive housing
    const SX = -3.05, SY = 0.78;
    cy(0.3,0.3,0.28,14, wheelM, SX,SY,z);
    cy(0.335,0.335,0.08,12, steel, SX,SY,z+0.1).rotation.y = 0.26;
    cy(0.335,0.335,0.08,12, steel, SX,SY,z-0.1).rotation.y = 0.26;
    cy(0.12,0.15,0.4,8, darkG, SX,SY,z+s*0.04);
    cy(0.2,0.24,0.2,10, darkG, SX,SY,s*1.2);
    // idler (front) on its crank
    const IX = 2.95, IY = 0.62;
    cy(0.3,0.3,0.1,16, wheelM, IX,IY,z+0.1);
    cy(0.3,0.3,0.1,16, wheelM, IX,IY,z-0.1);
    cy(0.2,0.2,0.24,10, darkG, IX,IY,z);
    cy(0.08,0.08,0.4,6, steel, IX,IY,z);
    rb(0.4,0.14,0.16, darkG, 2.8,IY+0.08,s*1.2, 0,0,0.35);
    // return rollers on stub axles
    [1.5, 0.0, -1.5].forEach(x => {
      cy(0.12,0.12,0.2,10, rubber, x,0.88,z);
      cy(0.07,0.07,0.26,8, darkG, x,0.88,z);
      cy(0.04,0.04,0.32,6, steel, x,0.88,s*1.25);
    });
    // track: chain of textured segments
    const P = [[-2.1,0.035],[2.15,0.035]];
    [-120,-60,0,55,100].forEach(a => P.push([IX+0.335*Math.cos(a*PI/180), IY+0.335*Math.sin(a*PI/180)]));
    P.push([1.5,1.035],[0.75,1.02],[0,1.035],[-0.75,1.02],[-1.5,1.035]);
    [80,140,190,240].forEach(a => P.push([SX+0.335*Math.cos(a*PI/180), SY+0.335*Math.sin(a*PI/180)]));
    for(let i=0;i<P.length;i++){
      const a = P[i], b = P[(i+1)%P.length];
      const dx = b[0]-a[0], dy = b[1]-a[1], L = Math.hypot(dx,dy)+0.05;
      const m = add(new THREE.BoxGeometry(L,0.07,TW), trackMat(L), (a[0]+b[0])/2,(a[1]+b[1])/2, z);
      m.rotation.z = Math.atan2(dy,dx); m.name = 'track';
    }
    // centre guide horns on the visible lower run
  });

  // ---------- side skirts: 6 panels, front three with ERA modules ----------
  const skX = [2.66,1.66,0.66,-0.34,-1.34,-2.4];
  [-1,1].forEach(s => {
    skX.forEach((x,i) => {
      const w = i===5 ? 1.08 : 0.96;
      rb(w,0.78,0.05, i<3?darkG:hullM, x,1.03,s*1.78);
      rb(0.06,0.06,0.03, steel, x-w/2+0.1,1.37,s*1.81);       // bolts to the shelf
      rb(0.06,0.06,0.03, steel, x+w/2-0.1,1.37,s*1.81);
      if(i<3){
        // ERA module: two layers of blocks bolted on the skirt
        rb(w-0.04,0.62,0.07, eraM, x,1.05,s*1.835);
        rb((w-0.12)/2,0.26,0.035, eraM, x-(w-0.04)/4,1.22,s*1.882);
        rb((w-0.12)/2,0.26,0.035, eraM, x+(w-0.04)/4,1.22,s*1.882);
        rb(w-0.1,0.13,0.03, team, x,0.93,s*1.885).name = 'stripe';
        rb(w-0.16,0.03,0.02, seam, x,0.79,s*1.875);
      } else {
        rb(w-0.06,0.13,0.025, team, x,0.93,s*1.81).name = 'stripe';
        rb(w-0.2,0.03,0.02, seam, x,0.72,s*1.805);
      }
    });
    // angled lead-in plate at the very front of the skirt
    rb(0.4,0.5,0.06, eraM, 3.25,1.17,s*1.78, 0,0,-0.7);
  });

  // ---------- glacis ERA (along the 25° slope) ----------
  const gA = Math.atan2(0.55,1.2);
  const G = group(2.85, 1.225, 0); G.rotation.z = -gA;          // local x along slope (front = +), local y = outward normal
  const gRows = [-0.45, -0.07, 0.31];
  gRows.forEach((lx,r) => {
    for(let k=0;k<7;k++){
      const z = (k-3)*0.355;
      if(r===0 && Math.abs(z)<0.2) continue;                 // driver's view gap at the top
      rb(0.34,0.11,0.33, (k+r)%2?eraM:eraM2, lx,0.055,z, 0,0,0, G, 0.025);
    }
  });
  // lower nose row
  for(let k=0;k<5;k++) rb(0.24,0.09,0.36, eraM, 0.62,-0.0,(k-2)*0.4, 0,0,0, G, 0.02);
  // splash board on top edge of glacis
  rb(0.08,0.12,2.0, darkG, -0.72,0.06,0, 0,0,0.4, G);
  // tow hooks (front)
  [-0.75,0.75].forEach(z => { rb(0.16,0.18,0.08, steel, 3.25,0.65,z, 0,0,0.45); rb(0.12,0.06,0.18, steel, 3.33,0.62,z, 0,0,0.45); });

  // headlights with wire guards on the fender shelves
  [-1,1].forEach(s => {
    const z = s*1.48;
    rb(0.14,0.16,0.16, darkG, 2.95,1.52,z);
    cy(0.075,0.075,0.06,10, mats.lamp, 3.04,1.54,z,'x');
    rb(0.04,0.22,0.03, steel, 3.1,1.52,z-0.1);               // guard
    rb(0.04,0.22,0.03, steel, 3.1,1.52,z+0.1);
    rb(0.16,0.03,0.24, steel, 3.04,1.63,z);
    cy(0.035,0.035,0.05,8, mats.red, 2.98,1.65,z+s*0.12,'x');  // small marker lamp
  });

  // driver's hatch, periscopes
  cy(0.32,0.32,0.06,14, midG, 1.72,1.53,0,'y');
  rb(0.18,0.05,0.12, darkG, 1.72,1.58,0.18);                   // hatch hinge/lock
  [-0.18,0,0.18].forEach((z,i) => { rb(0.16,0.12,0.14, dark, 2.05,1.56,z, 0,i===1?0:-z*1.6,0); rb(0.03,0.07,0.12, mats.glass, 2.13,1.58,z, 0,-z*1.6,0); });
  rb(0.1,0.04,0.7, darkG, 2.2,1.52,0);                          // periscope brow

  // hull grab handles on the deck edge
  [[1.2,1.31],[0.4,1.31],[1.2,-1.31],[0.4,-1.31]].forEach(([x,z]) => rb(0.28,0.05,0.04, steel, x,1.52,z));

  // ---------- engine deck ----------
  // louvre grilles
  [[-1.25,-0.62],[-1.25,0.62],[-2.25,-0.62],[-2.25,0.62]].forEach(([x,z]) => {
    rb(0.8,0.04,1.0, darkG, x,1.51,z);
    for(let k=0;k<3;k++) rb(0.05,0.03,0.9, seam, x-0.25+k*0.25,1.54,z);
  });
  // engine access hatch with hinges
  rb(0.55,0.05,0.5, midG, -3.0,1.52,0); rb(0.1,0.05,0.1, steel, -2.75,1.55,0.18); rb(0.1,0.05,0.1, steel, -2.75,1.55,-0.18);
  // exhaust on the left side (T-72 style) – louvred outlet on the shelf
  rb(0.6,0.16,0.3, dark, -2.45,1.48,-1.47);
  for(let k=0;k<3;k++) rb(0.04,0.03,0.28, steel, -2.62+k*0.17,1.57,-1.47);

  // ---------- fender stowage: fuel cells (right) and toolboxes (left) ----------
  [1.6, 0.9].forEach(x => { rb(0.62,0.38,0.42, hullM, x,1.63,1.56); cy(0.05,0.05,0.05,8, steel, x+0.18,1.84,1.56,'y'); rb(0.03,0.39,0.44, seam, x-0.15,1.63,1.56); });
  rb(0.7,0.3,0.42, midG, -0.55,1.59,1.56); rb(0.6,0.03,0.43, steel, -0.55,1.75,1.56);
  rb(0.75,0.32,0.42, midG, 1.6,1.6,-1.56); rb(0.08,0.06,0.43, steel, 1.6,1.77,-1.56);
  rb(0.6,0.28,0.42, midG, 0.8,1.58,-1.56);
  rb(0.5,0.3,0.42, hullM, -0.4,1.59,-1.56);
  // shovel and crowbar clipped onto the shelf (left)
  rb(1.0,0.035,0.06, woodM, -1.4,1.46,-1.65); rb(0.3,0.03,0.22, steel, -0.78,1.46,-1.65);
  rb(1.4,0.035,0.04, steel, -1.25,1.46,-1.42);
  rb(0.05,0.06,0.3, darkG, -1.1,1.47,-1.55); rb(0.05,0.06,0.3, darkG, -1.7,1.47,-1.55);
  // track spare links (right shelf, rear)
  [-1.35,-1.65,-1.95].forEach(x => rb(0.26,0.06,0.42, mats.track, x,1.47,1.58));

  // tow cables along the shelves (both sides)
  [-1,1].forEach(s => {
    const z = s*1.73;
    const pts = [[2.4,1.46],[1.6,1.47],[0.2,1.47],[-1.2,1.47],[-2.1,1.46],[-2.3,1.5],[-2.1,1.54],[-1.2,1.55]].map(([x,y],i)=>new THREE.Vector3(x,y,z - s*(i>4?0.06:0)));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.025, 6), steel, 0,0,0).name = 'cable';
    cy(0.06,0.06,0.04,10, steel, 2.45,1.47,z,'y'); cy(0.06,0.06,0.04,10, steel, -1.15,1.55,z,'y');
    rb(0.08,0.05,0.08, darkG, 0.8,1.46,z); rb(0.08,0.05,0.08, darkG, -0.6,1.46,z);   // cable clips
  });

  // ---------- rear: plate details, slat armour, fuel drums, unditching log ----------
  // rear tow hooks and tail lights
  [-0.8,0.8].forEach(z => { rb(0.16,0.18,0.1, steel, -3.5,0.75,z); rb(0.14,0.1,0.12, dark, -3.48,1.3,z*1.3); cy(0.04,0.04,0.04,8, mats.red, -3.56,1.3,z*1.3,'x'); });
  // rear slat cage across the rear plate (below the drums)
  const SLX = -3.72;
  [-1.2,-0.4,0.4,1.2].forEach(z => {
    rb(0.08,0.62,0.06, darkG, SLX,1.02,z);                                // posts
    rb(0.3,0.06,0.06, darkG, -3.58,1.25,z);                               // brackets to hull
    rb(0.3,0.06,0.06, darkG, -3.58,0.8,z);
  });
  rb(0.06,0.06,2.6, darkG, SLX,1.33,0); rb(0.06,0.06,2.6, darkG, SLX,0.72,0);
  for(let k=0;k<6;k++) rb(0.03,0.6,0.03, steel, SLX-0.02,1.02,-1.15+k*0.46).visible = true;
  for(let k=0;k<3;k++) rb(0.03,0.03,2.5, steel, SLX-0.02,0.87+k*0.15,0);
  // side slat panels on the engine compartment (above the rear skirts)
  [-1,1].forEach(s => {
    const z = s*1.86;
    [-3.35,-2.55,-1.75].forEach(x => { rb(0.06,0.5,0.06, darkG, x,1.7,z); rb(0.06,0.06,0.12, darkG, x,1.47,s*1.79); });
    rb(1.7,0.06,0.06, darkG, -2.55,1.94,z); rb(1.7,0.06,0.06, darkG, -2.55,1.48,z);
    for(let k=0;k<7;k++) rb(0.03,0.46,0.025, steel, -3.25+k*0.23,1.71,z+s*0.04);
    rb(1.6,0.03,0.025, steel, -2.55,1.71,z+s*0.04);
  });
  // fuel drums on cradles on the rear deck
  [-0.62,0.62].forEach(z => {
    rb(0.55,0.08,0.7, darkG, -3.2,1.54,z);                                   // cradle
    const d = cy(0.29,0.29,0.88,14, drumM, -3.2,1.88,z); d.name = 'drum';
    cy(0.3,0.3,0.03,14, steel, -3.2,1.88,z-0.25); cy(0.3,0.3,0.03,14, steel, -3.2,1.88,z+0.25);
    cy(0.05,0.05,0.04,6, steel, -3.2,1.98,z+s1(z)*0.45);
    rb(0.04,0.34,0.04, steel, -3.38,1.72,z+0.38); rb(0.04,0.34,0.04, steel, -3.38,1.72,z-0.38);   // cradle uprights
  });
  function s1(v){ return v<0?-1:1; }
  // fuel line between drums
  cy(0.025,0.025,0.6,6, steel, -3.2,1.68,0);
  // unditching log on brackets behind the drums
  const log = cy(0.13,0.13,3.0,10, woodM, -3.58,1.98,0); log.name = 'log';
  [-1.3,1.3].forEach(z => { rb(0.36,0.05,0.07, steel, -3.47,1.9,z, 0,0,0.6); rb(0.05,0.32,0.05, steel, -3.42,1.68,z); });
  cy(0.135,0.135,0.05,10, seam, -3.58,1.98,-0.9); cy(0.135,0.135,0.05,10, seam, -3.58,1.98,0.9);

  // =====================================================================
  //  TERMINATOR WEAPONS MODULE (turret)
  // =====================================================================
  const T = group(0.05, 0, 0);
  cy(1.08,1.12,0.1,24, darkG, 0,1.55,0,'y',T);                                 // turret ring
  const bot = [[1.3,-0.48],[1.3,0.48],[0.85,1.25],[-1.2,1.25],[-1.38,0.95],[-1.38,-0.95],[-1.2,-1.25],[0.85,-1.25]];
  const top = [[1.18,-0.42],[1.18,0.42],[0.78,1.15],[-1.12,1.15],[-1.3,0.88],[-1.3,-0.88],[-1.12,-1.15],[0.78,-1.15]];
  frustum(bot, top, 1.6, 2.12, turM, T);
  // roof plate (slightly inset), flat
  plate(top.map(([x,z])=>[x*0.97,z*0.96]), 2.1, 2.16, turM, T, 0.02);
  // roof weld seams
  rb(1.6,0.02,0.04, seam, -0.25,2.165,0.45,0,0,0,T,0.005); rb(1.6,0.02,0.04, seam, -0.25,2.165,-0.45,0,0,0,T,0.005);

  // ERA blocks on the turret front cheeks (sloped faces beside the mantlet)
  [-1,1].forEach(s => {
    // cheek face (mid-height) from (1.24, 0.45s) to (0.815, 1.2s)
    const p0 = [1.24, 0.45*s], d = [-0.425, 0.75*s], L = Math.hypot(d[0],d[1]);
    const n = [0.75/L, 0.425*s/L];                       // outward normal
    [0.2,0.5,0.8].forEach(t => {
      const fx = p0[0] + d[0]*t + n[0]*0.05, fz = p0[1] + d[1]*t + n[1]*0.05;
      rb(0.1,0.4,0.25, eraM, fx, 1.86, fz, 0, -Math.atan2(n[1],n[0]), 0, T, 0.02);
    });
  });

  // central armoured mantlet with twin 2A42 30 mm guns
  const MG = group(1.28, 2.12, 0, T);
  rb(0.7,0.2,0.9, turM, 1.0,2.08,0, 0,0,0,T,0.04);                       // raised gun-mount base on the roof
  rb(0.42,0.5,0.82, turM, 0,0,0, 0,0,0, MG, 0.05);
  rb(0.18,0.4,0.66, darkG, 0.26,0.0,0, 0,0,0, MG, 0.04);                  // front shield
  [-0.13, 0.13].forEach(z => {
    cy(0.085,0.085,0.42,10, dark, 0.55,0.02,z,'x',MG);                         // armoured barrel collar
    cy(0.055,0.055,0.35,8, steel, 0.92,0.02,z,'x',MG);                         // recoil jacket
    const b = cy(0.032,0.032,1.9,8, steel, 2.02,0.02,z,'x',MG); b.name = 'barrel';
    cy(0.048,0.04,0.16,8, dark, 3.02,0.02,z,'x',MG);                          // muzzle brake
    rb(0.08,0.04,0.12, dark, 1.3,0.02,z,0,0,0,MG,0.01);                        // barrel clamp
  });
  rb(0.06,0.04,0.38, dark, 1.3,0.02,0, 0,0,0, MG, 0.01);                       // clamp bridge between barrels
  // coaxial PKTM to the right of the mantlet
  rb(0.25,0.14,0.14, dark, 0.3,-0.12,0.48, 0,0,0, MG, 0.02);
  cy(0.016,0.016,0.6,6, steel, 0.7,-0.12,0.48,'x',MG);
  cy(0.025,0.025,0.06,6, dark, 1.0,-0.12,0.48,'x',MG);
  // gun dust covers / mantlet bolts
  [[-0.3],[0.3]].forEach(([z]) => rb(0.05,0.05,0.05, steel, 0.22,0.2,z, 0,0,0, MG, 0.01));

  // ---------- ATGM launcher boxes on side elevating arms ----------
  [-1,1].forEach(s => {
    const zA = s*1.28;
    // elevating arm plate bolted to the turret side
    const arm = extrude([[-0.45,1.68],[0.3,1.68],[0.6,2.05],[0.6,2.16],[-0.55,2.16],[-0.55,1.84]], 0.09, turM, zA, T, 0.02);
    // trunnion hub & bolt ring
    cy(0.14,0.14,0.2,12, darkG, -0.15,1.9,s*1.27,'z',T);
    cy(0.07,0.07,0.26,8, steel, -0.15,1.9,s*1.28,'z',T);
    for(let k=0;k<6;k++){ const a = k/6*PI*2; cy(0.02,0.02,0.22,6, steel, -0.15+Math.cos(a)*0.1,1.9+Math.sin(a)*0.1,s*1.28,'z',T); }
    // elevation ram (hydraulic) from turret wall to the arm
    const ram = cy(0.04,0.04,0.42,8, steel, 0.42,1.82,s*1.235,'y',T); ram.rotation.z = 0.5;
    cy(0.06,0.06,0.18,8, darkG, 0.33,1.7,s*1.235,'y',T).rotation.z = 0.5;
    // launcher box: armoured, sloped nose
    const bz = s*1.52;
    extrude([[-0.85,2.12],[1.0,2.12],[1.18,2.24],[1.18,2.58],[-0.88,2.58],[-0.95,2.38]], 0.38, turM, bz, T, 0.03);
    // two Ataka tube muzzles (stacked) with dark bores and caps
    [2.32,2.5].forEach(y => {
      cy(0.075,0.075,0.08,12, darkG, 1.21,y,bz,'x',T);
      cy(0.055,0.055,0.02,10, dark, 1.255,y,bz,'x',T);
      cy(0.07,0.07,0.06,10, darkG, -0.9,y,bz,'x',T);                         // rear end caps
    });
    rb(0.05,0.36,0.42, darkG, 1.19,2.41,bz, 0,0,0,T,0.015);                   // muzzle frame
    // clamp bands and roof ribs
    [-0.4,0.45].forEach(x => rb(0.08,0.48,0.42, darkG, x,2.35,bz, 0,0,0,T,0.02));
    rb(1.5,0.035,0.06, seam, 0.1,2.595,bz, 0,0,0,T,0.01);
    // team stripe on the outside face of the box
    rb(1.55,0.12,0.03, team, 0.1,2.36,s*1.715, 0,0,0,T,0.01).name = 'stripe';
    // inner hinge bracket tying box to arm
    rb(0.7,0.1,0.06, steel, 0.05,2.15,s*1.34, 0,0,0,T,0.01);
  });

  // team stripes on the turret sides (either side of the arm)
  [-1,1].forEach(s => {
    const sideTilt = Math.atan2(0.1,0.52);
    rb(0.55,0.12,0.03, team, -0.9,1.83,s*1.215, s*sideTilt,0,0,T,0.01).name = 'stripe';
    rb(0.18,0.12,0.03, team, 0.65,1.83,s*1.215, s*sideTilt,0,0,T,0.01).name = 'stripe';
  });

  // ---------- sights ----------
  // gunner's sight (left front) in armoured box with doors
  rb(0.55,0.36,0.42, turM, 0.35,2.33,-0.68, 0,0,0,T,0.04);
  rb(0.04,0.2,0.3, mats.glass, 0.63,2.36,-0.68, 0,0,0,T,0.01);
  rb(0.06,0.24,0.08, darkG, 0.66,2.36,-0.88, 0,0.6,0,T,0.01);             // armoured shutters
  rb(0.06,0.24,0.08, darkG, 0.66,2.36,-0.48, 0,-0.6,0,T,0.01);
  rb(0.6,0.05,0.46, darkG, 0.33,2.53,-0.68, 0,0,0,T,0.015);                // hood
  // commander's panoramic sight on a tall pedestal (right rear)
  rb(0.5,0.3,0.5, turM, -0.45,2.3,0.62, 0,0,0,T,0.04);                       // armoured base
  cy(0.16,0.18,0.3,12, darkG, -0.45,2.6,0.62,'y',T);                           // rotating neck
  rb(0.5,0.32,0.44, turM, -0.42,2.9,0.62, 0,0,0,T,0.05);                       // sight head
  rb(0.04,0.18,0.3, mats.glass, -0.16,2.92,0.62, 0,0,0,T,0.01);
  rb(0.04,0.14,0.14, mats.glass, -0.42,2.9,0.85, 0,0,0,T,0.01);               // side IR window
  rb(0.56,0.04,0.48, darkG, -0.42,3.07,0.62, 0,0,0,T,0.015);                  // top cover
  rb(0.07,0.04,0.36, darkG, -0.14,3.03,0.62, 0,0,-0.4,T,0.01);                 // sun shade
  rb(0.06,0.24,0.06, darkG, -0.14,2.75,0.84, 0,0,0,T,0.01);                    // armoured side guard
  rb(0.06,0.24,0.06, darkG, -0.14,2.75,0.40, 0,0,0,T,0.01);
  // laser warning / wind sensor mast
  cy(0.02,0.02,0.4,6, steel, -0.95,2.36,0.18,'y',T);
  cy(0.05,0.05,0.06,8, darkG, -0.95,2.58,0.18,'y',T);

  // ---------- hatches & periscopes ----------
  // commander hatch (right) and gunner hatch (left)
  cy(0.3,0.3,0.06,14, midG, -0.55,2.19,0.0,'y',T).position.z = 0.02;
  rb(0.18,0.06,0.1, darkG, -0.55,2.24,-0.2, 0,0,0,T,0.01);
  cy(0.27,0.27,0.06,14, midG, -0.45,2.19,-0.72,'y',T);
  rb(0.16,0.05,0.1, darkG, -0.45,2.23,-0.93, 0,0,0,T,0.01);
  [[-0.2,0.32,0.4],[-0.2,-0.28,-0.4],[0.0,-0.35,-0.3],[-0.85,-0.75,1.8]].forEach(([x,z,r]) => {
    rb(0.14,0.1,0.16, dark, x,2.21,z, 0,r,0,T,0.015);
    rb(0.04,0.06,0.12, mats.glass, x+0.06,2.23,z, 0,r,0,T,0.005);
  });

  // ---------- smoke grenade launchers on the front roof corners ----------
  [-1,1].forEach(s => {
    rb(0.18,0.1,0.42, darkG, 0.75,2.2,s*0.9, 0,0,0,T,0.02);
    for(let k=0;k<3;k++){
      const t = cy(0.045,0.045,0.26,8, dark, 0.83,2.3,s*(0.75+k*0.14),'y',T);
      t.rotation.z = -0.9; t.rotation.x = s*0.2;
    }
  });

  // ---------- rear stowage basket ----------
  rb(0.45,0.06,1.9, darkG, -1.55,1.82,0, 0,0,0,T,0.02);                     // floor
  [-0.92,-0.3,0.3,0.92].forEach(z => { rb(0.06,0.4,0.06, steel, -1.75,2.0,z, 0,0,0,T,0.01); rb(0.3,0.05,0.05, steel, -1.48,1.84,z, 0,0,0,T,0.01); });
  rb(0.05,0.05,1.9, steel, -1.75,2.18,0, 0,0,0,T,0.01);
  rb(0.38,0.26,1.6, canvasM, -1.56,1.98,0, 0,0,0,T,0.06);                   // tarp roll / kit
  rb(0.04,0.27,0.05, darkG, -1.56,1.98,0.45, 0,0,0,T,0.01);                 // straps
  rb(0.04,0.27,0.05, darkG, -1.56,1.98,-0.45, 0,0,0,T,0.01);
  // ammo boxes on the turret rear roof edge
  rb(0.3,0.18,0.42, midG, -1.05,2.25,-0.25, 0,0,0,T,0.02);

  // antennas on bases (rear corners)
  [-1,1].forEach(s => {
    cy(0.07,0.09,0.1,10, dark, -1.05,2.21,s*0.92,'y',T);
    cy(0.03,0.03,0.1,6, steel, -1.05,2.31,s*0.92,'y',T);
    cy(0.008,0.014,1.4,4, dark, -1.05,3.05,s*0.92,'y',T).name = 'antenna';
  });
  // lifting eyes on the turret roof
  [[0.6,0.7],[0.6,-0.25],[-1.0,0.75],[-1.0,-0.9]].forEach(([x,z]) => add(new THREE.TorusGeometry(0.05,0.015,4,8), steel, x,2.2,z,T));

  // tactical number plates (white) on the front fender boxes
  rb(0.03,0.14,0.3, white, 1.92,1.65,1.56, 0,0,0,undefined,0.005);
  rb(0.03,0.14,0.3, white, 1.98,1.62,-1.56, 0,0,0,undefined,0.005);
}});
