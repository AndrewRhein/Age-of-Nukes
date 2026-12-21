// Advanced shipyard — modern US naval construction yard (module hall, goliath gantry, floating dry dock, quay).
// Axes: +X front (street side), +Z right, +Y up. Land is a 3 m concrete quay; water strip along the -Z side.
registerVehicle({ id:'shipyard', name:'Advanced shipyard', nation:'United States', role:'Builds destroyers, cruisers and submarines', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const V3 = THREE.Vector3;
  const Q = 3;                       // quay top level

  // ---------- materials ----------
  const concrete = paint(0xbab6ac), concreteD = paint(0x9b978d), concreteL = paint(0xcfcbc1);
  const asphalt = M(0x3b3d40), asphaltL = M(0x46494c);
  const lineW = M(0xeeeeea), lineY = M(0xe2b22a);
  const water = M(0x183a3c, {roughness:0.28});
  const clad = paint(0xe3e6e6), cladD = paint(0xc9cdce), roofM = paint(0xaeb4b7), trim = paint(0x5d6a72);
  const haze = paint(0x858d93), hazeD = paint(0x6c7378), deckM = paint(0x4b5054);
  const antifoul = paint(0x8e3326), boot = M(0x1e2124);
  const subBlack = paint(0x2a2d30), subD = M(0x18191b);
  const craneW = paint(0xeeeeea), craneG = paint(0xa9adb0), yellow = paint(0xe3b42c), safetyR = paint(0xb8342a);
  const wood = paint(0x8a6a44), woodD = paint(0x6e5434);
  const panelB = paint(0xd6cfc1), panelD = paint(0xb9b1a2), brick = paint(0x8c5a46);
  const steel = mats.steel, dark = mats.dark, glass = mats.glass, rubber = mats.rubber, team = mats.team, lamp = mats.lamp;
  const galv = paint(0x9ea4a6), rust = paint(0x7a4b34), green = paint(0x3f6b3a), greenD = paint(0x2f5530), bark = paint(0x5a4632);
  const tugHull = paint(0x23272b), tugRed = paint(0x9a3226), tugWhite = paint(0xeeeeea);
  const meshM = M(0x9aa0a0, {transparent:true, opacity:0.2});

  // ---------- helpers ----------
  const B = (w,h,d,mat,x,y,z,p,bev) => add(box(w,h,d,bev===undefined?0.04:bev), mat, x,y,z,p);       // centred box
  const Bb = (w,h,d,mat,x,y0,z,p,bev) => B(w,h,d,mat,x,y0+h/2,z,p,bev);                               // box standing on y0
  const C = (r,h,mat,x,y0,z,p,seg) => add(cyl(r,r,h,seg||10), mat, x,y0+h/2,z,p);                    // vertical cylinder standing on y0
  const CX = (r,len,mat,x,y,z,p,seg) => { const m = add(cyl(r,r,len,seg||12), mat, x,y,z,p); m.rotation.z = Math.PI/2; return m; };  // along X
  const CZ = (r,len,mat,x,y,z,p,seg) => { const m = add(cyl(r,r,len,seg||12), mat, x,y,z,p); m.rotation.x = Math.PI/2; return m; };  // along Z
  const up = new V3(0,1,0), fwd = new V3(0,0,1);
  function rod(a,b,r,mat,p,seg){ const A = new V3(...a), Bv = new V3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg||6), mat, (A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2,p); m.quaternion.setFromUnitVectors(up, d.normalize()); return m; }
  function beam(a,b,w,h,mat,p){ const A = new V3(...a), Bv = new V3(...b), d = Bv.clone().sub(A), L = d.length();
    const m = add(box(w,h,L,0.03), mat, (A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2,p); m.quaternion.setFromUnitVectors(fwd, d.normalize()); return m; }
  // railing between two points on level y (posts + top and mid rail)
  function rail(x0,z0,x1,z1,y,mat,p,h,step){ h = h||1.05; step = step||1.5;
    const L = Math.hypot(x1-x0,z1-z0), n = Math.max(1, Math.round(L/step));
    for(let i=0;i<=n;i++){ const t=i/n; C(0.035,h,mat,x0+(x1-x0)*t,y,z0+(z1-z0)*t,p,5); }
    rod([x0,y+h,z0],[x1,y+h,z1],0.035,mat,p); rod([x0,y+h*0.5,z0],[x1,y+h*0.5,z1],0.03,mat,p); }
  // vertical ladder
  function ladder(x,z,y0,y1,axis,mat,p){ const o = 0.22;
    const a = axis==='x' ? [o,0] : [0,o];
    rod([x-a[0],y0,z-a[1]],[x-a[0],y1,z-a[1]],0.03,mat,p); rod([x+a[0],y0,z+a[1]],[x+a[0],y1,z+a[1]],0.03,mat,p);
    for(let y=y0+0.3;y<y1;y+=0.6) rod([x-a[0],y,z-a[1]],[x+a[0],y,z+a[1]],0.022,mat,p); }

  // =====================================================================
  // STAGE 1 — lot: water strip, raised concrete quay, paving
  // =====================================================================
  Bb(50,0.3,10,water,0,0,-15,undefined,0);                      // water slab z -20..-10
  Bb(50,Q,30,concrete,0,0,5,undefined,0.05);                     // quay / land slab z -10..20
  // quay wall cap and yellow edge
  Bb(50,0.25,0.6,concreteL,0,Q,-9.7);
  for(let x=-24.5;x<25;x+=2) Bb(1.6,0.02,0.12,lineY,x+0.8,Q+0.25,-9.45,undefined,0);
  // quay face panels + rubber fenders on the water face
  for(let x=-24;x<=24;x+=4){ Bb(0.25,Q-0.2,0.18,concreteD,x,0.1,-10.05,undefined,0.02); }
  for(let x=-22;x<=22;x+=4){ if(x>-1 && x<3) continue; Bb(1.1,1.6,0.35,rubber,x,0.8,-10.15); }
  // asphalt: main road (z 9..12) from gate to turning area, parking area, crane apron
  Bb(28,0.05,3.2,asphalt,10.8,Q,10.5,undefined,0.01);
  Bb(10,0.05,15.6,asphalt,19.8,Q,0.6,undefined,0.01);
  for(let z=-6;z<8.5;z+=2.8) Bb(4.6,0.02,0.12,lineW,17.7,Q+0.05,z,undefined,0);        // stall lines
  for(let x=0;x<24;x+=3) Bb(1.5,0.02,0.12,lineY,x,Q+0.05,10.5,undefined,0);              // road centre dashes
  Bb(0.4,0.02,15,lineW,15.3,Q+0.05,0.8,undefined,0);                                     // stall head line
  // pedestrian sidewalk in front of the office + kerbs
  Bb(2.2,0.15,7.6,concreteL,23.7,Q,16.0); Bb(10.5,0.15,0.4,concreteL,17.3,Q,12.3);
  // building ledge (heavier concrete pad with keel-block tracks) under the gantry
  Bb(21,0.08,15,concreteD,-13.5,Q,-1.5,undefined,0.02);
  for(let z of [-8,4.6]) Bb(21,0.03,0.15,lineY,-13.5,Q+0.08,z,undefined,0);

  // =====================================================================
  // MODULE CONSTRUCTION HALL  (x -2..14, z -9..8.5, eave 18, ridge 21)
  // =====================================================================
  const HX0 = -2, HX1 = 14, HZ0 = -9, HZ1 = 8.5, EAVE = 18, RIDGE = 21, HZM = (HZ0+HZ1)/2;
  const HL = HX1-HX0;
  Bb(HL,0.4,HZ1-HZ0,concreteD,(HX0+HX1)/2,Q,HZM);                               // hall floor plinth
  Bb(HL,EAVE-Q-0.4,0.35,clad,(HX0+HX1)/2,Q+0.4,HZ0);                            // south long wall
  Bb(HL,EAVE-Q-0.4,0.35,clad,(HX0+HX1)/2,Q+0.4,HZ1);                            // north long wall
  // gables: rear (x=HX1) solid
  function gable(x, mat, zA, zB, y0){
    const g = new THREE.Shape([new THREE.Vector2(zA,y0),new THREE.Vector2(zB,y0),new THREE.Vector2(zB,EAVE),new THREE.Vector2(HZM,RIDGE),new THREE.Vector2(zA,EAVE)]);
    const geo = new THREE.ExtrudeGeometry(g,{depth:0.35,bevelEnabled:false}); geo.translate(0,0,-0.175);
    const m = add(geo, mat, x, 0, 0); m.rotation.y = -Math.PI/2; return m; }
  gable(HX1, clad, HZ0, HZ1, Q+0.4);
  // front gable (x=HX0) with a big door opening z -6..5.5, up to y 16
  const DZ0 = -6, DZ1 = 5.5, DTOP = 16;
  Bb(0.35,EAVE-Q-0.4,DZ0-HZ0,clad,HX0,Q+0.4,(HZ0+DZ0)/2);
  Bb(0.35,EAVE-Q-0.4,HZ1-DZ1,clad,HX0,Q+0.4,(HZ1+DZ1)/2);
  Bb(0.35,EAVE-DTOP,DZ1-DZ0,clad,HX0,DTOP,(DZ0+DZ1)/2);
  { const g = new THREE.Shape([new THREE.Vector2(HZ0,EAVE),new THREE.Vector2(HZ1,EAVE),new THREE.Vector2(HZM,RIDGE)]);
    const geo = new THREE.ExtrudeGeometry(g,{depth:0.35,bevelEnabled:false}); geo.translate(0,0,-0.175);
    const m = add(geo, clad, HX0, 0, 0); m.rotation.y = -Math.PI/2; }
  // roof slopes
  const slopeL = Math.hypot(HZM-HZ0+0.5, RIDGE-EAVE), slopeA = Math.atan2(RIDGE-EAVE, HZM-HZ0+0.5);
  [[-1,HZ0-0.5],[1,HZ1+0.5]].forEach(([s,ze]) => {
    const r = add(box(HL+1.0,0.3,slopeL+0.1,0.05), roofM, (HX0+HX1)/2, (EAVE+RIDGE)/2+0.12, (ze+HZM)/2);
    r.rotation.x = s<0 ? -slopeA : slopeA;
    // standing seams down the slope
    for(let x=HX0-0.2;x<=HX1+0.2;x+=1.2){
      const sm = add(box(0.08,0.12,slopeL,0), cladD, x, (EAVE+RIDGE)/2+0.33, (ze+HZM)/2); sm.rotation.x = r.rotation.x; }
    // team band on each roof side (near eave)
    const tb = add(box(HL-1,0.06,1.0,0), team, (HX0+HX1)/2, EAVE+0.27+0.75*Math.sin(slopeA)*1, ze - s*(0.75*Math.cos(slopeA)) - s*0.25); tb.rotation.x = r.rotation.x;
    // gutter + downpipes
    Bb(HL+1,0.25,0.3,trim,(HX0+HX1)/2,EAVE-0.25,ze+s*0.05);
    for(let x=HX0+0.5;x<HX1;x+=5) Bb(0.18,EAVE-Q-0.5,0.18,trim,x,Q,ze+s*0.0 - s*0.25);
  });
  Bb(HL+1,0.35,0.7,cladD,(HX0+HX1)/2,RIDGE+0.05,HZM);                          // ridge cap
  // ridge ventilators
  for(let x=HX0+1.5;x<HX1;x+=3){ Bb(1.4,0.7,1.0,cladD,x,RIDGE+0.3,HZM); Bb(1.7,0.12,1.3,trim,x,RIDGE+1.0,HZM); }
  // wall cladding ribs on long walls + clerestory light band + team fascia bands
  [[HZ0,-1],[HZ1,1]].forEach(([z,s]) => {
    const zo = z + s*0.2;
    for(let x=HX0+0.4;x<HX1;x+=0.8) Bb(0.1,EAVE-Q-0.9,0.08,cladD,x,Q+0.5,zo,undefined,0);
    Bb(HL-0.4,1.2,0.1,M(0x9cc0cf,{roughness:0.4}),(HX0+HX1)/2,13.2,zo+s*0.06,undefined,0);   // translucent panel band
    for(let x=HX0+0.4;x<HX1-1;x+=2.6) Bb(2.2,0.8,0.08,team,x+1.1,16.2,zo+s*0.1,undefined,0); // segmented team band
    Bb(HL,0.4,0.12,trim,(HX0+HX1)/2,Q+0.4,zo,undefined,0);                                 // base flashing
    // louvres and personnel doors
    for(let x of [1,6,11]){ Bb(1.4,1.4,0.12,trim,x,9.5,zo+s*0.06); for(let k=0;k<5;k++) Bb(1.3,0.06,0.16,cladD,x,9.0+k*0.25,zo+s*0.1,undefined,0); }
    for(let x of [3.5, 9.5]){ Bb(1.1,2.3,0.1,trim,x,Q+0.4,zo+s*0.06); Bb(1.5,0.12,0.6,trim,x,Q+2.8,zo+s*0.3); Bb(0.3,0.25,0.12,lamp,x,Q+3.1,zo+s*0.1); }
  });
  // rear gable ribs and a small door + sign blank
  for(let z=HZ0+0.5;z<HZ1;z+=0.8){ const h = EAVE-Q-0.9 + (RIDGE-EAVE)*(1-Math.abs(z-HZM)/(HZM-HZ0)) - 0.4; Bb(0.08,h,0.1,cladD,HX1+0.2,Q+0.5,z,undefined,0); }
  Bb(0.1,3.6,4.4,trim,HX1+0.25,Q+0.4,-3); Bb(0.12,3.3,4.1,cladD,HX1+0.3,Q+0.5,-3);           // truck door
  Bb(0.12,2.0,6,team,HX1+0.3,EAVE-2.6,HZM,undefined,0);                                    // team sign panel
  Bb(0.14,1.4,5.2,clad,HX1+0.37,EAVE-2.2,HZM,undefined,0);
  // front gable: roll-up door partly open + housing + guide rails
  Bb(0.6,1.0,DZ1-DZ0+0.8,trim,HX0-0.4,DTOP,(DZ0+DZ1)/2);                                   // coil housing
  Bb(0.18,4,DZ1-DZ0,cladD,HX0-0.25,DTOP-4,(DZ0+DZ1)/2);                                    // door curtain (raised to y 12)
  for(let y=DTOP-3.8;y<DTOP;y+=0.5) Bb(0.24,0.08,DZ1-DZ0,trim,HX0-0.3,y,(DZ0+DZ1)/2,undefined,0);
  Bb(0.3,0.25,DZ1-DZ0,yellow,HX0-0.3,DTOP-4.1,(DZ0+DZ1)/2);                               // bottom bar
  for(const z of [DZ0-0.15, DZ1+0.15]) Bb(0.4,DTOP-Q,0.3,trim,HX0-0.3,Q,z);                // guide rails
  for(const z of [DZ0-0.6, DZ1+0.6]){ Bb(0.6,0.9,0.3,yellow,HX0-0.5,Q,z); for(let k=0;k<3;k++) Bb(0.62,0.15,0.32,dark,HX0-0.5,Q+0.15+k*0.3,z,undefined,0); }
  for(let z=HZ0+0.5;z<HZ1;z+=0.8){ if(z>DZ0-0.4 && z<DZ1+0.4) continue; Bb(0.08,EAVE-Q-0.9,0.1,cladD,HX0-0.2,Q+0.5,z,undefined,0); }
  Bb(0.1,0.8,DZ0-HZ0-0.4,team,HX0-0.25,16.2,(HZ0+DZ0)/2,undefined,0);
  Bb(0.1,0.8,HZ1-DZ1-0.4,team,HX0-0.25,16.2,(HZ1+DZ1)/2,undefined,0);
  // hall interior: dark back, overhead bridge crane, and a grey hull block on a self-propelled transporter
  Bb(0.2,EAVE-Q-0.5,HZ1-HZ0-0.6,M(0x2c3236),HX1-0.3,Q+0.4,HZM,undefined,0);
  for(const z of [HZ0+0.6, HZ1-0.6]){ Bb(HL-0.6,0.6,0.5,yellow,(HX0+HX1)/2,14.5,z); for(let x=HX0+1;x<HX1;x+=3) Bb(0.4,0.6,0.5,trim,x,13.9,z+(z<0?-0.1:0.1)); }
  Bb(1.2,1.0,HZ1-HZ0-1.4,yellow,4,15.1,HZM); Bb(1.4,0.6,2,trim,4,14.5,-1.5);
  for(let k=0;k<4;k++) rod([3.8+k*0.15-0.2,14.5,-1.5],[3.8+k*0.15-0.2,10.5,-1.5],0.03,steel);
  Bb(2.2,0.3,0.6,steel,3.8,10.2,-1.5);
  // SPMT transporter
  Bb(11,0.6,7.5,yellow,4.5,Q+0.85,-0.3);
  for(let x=-0.5;x<=9.5;x+=1.25) for(const z of [-3.6,-1.6,1.0,3.0]){ const w = CZ(0.42,0.45,rubber,x,Q+0.82,z,undefined,10); }
  Bb(1.3,1.1,7.5,yellow,-0.6,Q+1.45,-0.3); Bb(0.1,0.5,1.2,glass,-1.27,Q+1.9,2.4,undefined,0);
  // hull block (midbody ring segment) on the SPMT
  { const g = group(4.5,Q+1.45,-0.3);
    Bb(9.5,2.2,7.0,antifoul,0,0,0,g); Bb(9.5,4.2,7.6,haze,0,2.2,0,g); Bb(9.7,0.25,7.8,hazeD,0,6.4,0,g);
    for(let x=-4.5;x<=4.5;x+=1.5) Bb(0.15,6.3,7.8,hazeD,x,0.1,0,g,0);           // frame lines
    Bb(0.15,0.4,7.7,boot,0,2.0,0,g,0);
    rail(-4.6,-3.7,4.6,-3.7,6.65,yellow,g,1.0,1.8); rail(-4.6,3.7,4.6,3.7,6.65,yellow,g,1.0,1.8); }

  // =====================================================================
  // GOLIATH GANTRY CRANE — rails along X at z = -9.2 and z = 12.4, parked at x = -13
  // =====================================================================
  const GX = -13, ZA = -9.2, ZB = 12.4, GB = 35, GT = 39;     // girder bottom/top
  for(const z of [ZA, ZB]){
    Bb(22,0.3,1.0,concreteD,-13.5,Q,z);                                   // rail beam
    Bb(22,0.25,0.18,steel,-13.5,Q+0.3,z,undefined,0.01);                 // crane rail
    Bb(0.6,0.9,1.2,yellow,-24.2,Q+0.3,z); Bb(0.6,0.9,1.2,yellow,-2.8,Q+0.3,z);   // end stops
    for(let x=-24;x<-3;x+=1.0) Bb(0.12,0.04,0.5,steel,x,Q+0.3,z,undefined,0);   // rail clips
  }
  function gantryLeg(z, rigid){
    const g = group(GX,0,z);
    // bogies: two per leg, each with 4 wheels
    for(const bx of [-4.2,4.2]){
      Bb(3.6,1.1,1.5,craneW,bx,Q+1.0,0,g);
      for(const wx of [-1.2,-0.4,0.4,1.2]){ CZ(0.45,0.3,dark,bx+wx,Q+0.92,0.45,g,12); CZ(0.45,0.3,dark,bx+wx,Q+0.92,-0.45,g,12); CZ(0.15,1.3,steel,bx+wx,Q+0.92,0,g,6); }
      Bb(0.4,0.6,0.8,yellow,bx-2.0,Q+1.2,0,g); Bb(0.4,0.6,0.8,yellow,bx+2.0,Q+1.2,0,g);   // buffers
      Bb(1.2,0.8,1.0,craneG,bx,Q+2.1,0,g);                                                  // drive motor
    }
    Bb(10.6,1.4,2.0,craneW,0,Q+2.9,0,g);                                    // sill beam
    for(let x=-5;x<=5;x+=1) Bb(0.06,1.3,2.04,craneG,x,Q+2.95,0,g,0);
    // two columns, splayed in X
    const yb = Q+4.3, yt = GB-1.6;
    const colW = rigid ? 1.6 : 1.1;
    for(const s of [-1,1]){
      const xb = s*4.0, xt = s*2.0, hw = colW/2, ht = colW*0.4;
      frustum([[xb-hw,-hw],[xb+hw,-hw],[xb+hw,hw],[xb-hw,hw]], [[xt-ht,-ht],[xt+ht,-ht],[xt+ht,ht],[xt-ht,ht]], yb, yt, craneW, g);
      // stiffener bands on each column
      for(let y=yb+3; y<yt; y+=4){ const t=(y-yb)/(yt-yb), xc = xb+(xt-xb)*t, hc = hw+(ht-hw)*t;
        Bb(hc*2+0.12,0.18,hc*2+0.12,craneG,xc,y,0,g,0); }
    }
    // cross bracing between the columns
    const lev = [yb+0.5, yb+8, yb+16, yb+24, yt-0.6];
    for(let i=0;i<lev.length;i++){ const t=(lev[i]-yb)/(yt-yb), xx = 4.0+(2.0-4.0)*t;
      beam([-xx,lev[i],0],[xx,lev[i],0],0.5,0.5,craneW,g);
      if(i<lev.length-1){ const t2=(lev[i+1]-yb)/(yt-yb), x2 = 4.0+(2.0-4.0)*t2;
        rod([-xx,lev[i],0],[x2,lev[i+1],0],0.18,craneG,g,8); rod([xx,lev[i],0],[-x2,lev[i+1],0],0.18,craneG,g,8); } }
    // header beam under the girders
    Bb(7.5,1.8,rigid?2.4:1.8,craneW,0,yt,0,g);
    // team band on the leg header and stair/ladder up one column
    Bb(7.0,0.6,(rigid?2.4:1.8)+0.06,team,0,yt+0.6,0,g,0);
    const lx = -4.0; for(let y=yb; y<yt-1; y+=3.0){ Bb(1.2,0.08,1.2,craneG,lx-0.9+((y-yb)/(yt-yb))*2.0,y,0,g,0); }
    ladder(-3.2+0.5, (rigid?1.0:0.75), yb, yt, 'x', yellow, g);
    // platform with railing at mid height
    Bb(2.2,0.12,2.2,craneG,-3.2,yb+12,0,g,0); rail(-4.2,-1.0,-4.2,1.0,yb+12.1,yellow,g,1.0,1.0);
    // machinery cabinet on the sill
    Bb(2.2,1.6,1.4,craneG,0,Q+3.6,0,g); Bb(2.0,0.3,1.5,trim,0,Q+5.2,0,g);
    return g;
  }
  gantryLeg(ZA, true); gantryLeg(ZB, false);
  // twin box girders
  const GZ0 = ZA-2.2, GZ1 = ZB+2.2, GL = GZ1-GZ0, GZM = (GZ0+GZ1)/2;
  for(const gx of [GX-1.6, GX+1.6]){
    Bb(1.6,GT-GB,GL,craneW,gx,GB,GZM);
    const so = gx<GX ? -1 : 1;
    for(let z=GZ0+0.8; z<GZ1; z+=1.6) Bb(0.06,GT-GB-0.1,0.12,craneG,gx+so*0.82,GB+0.05,z,undefined,0);   // web stiffeners
    for(let z=GZ0+2; z<GZ1-1; z+=3.2) Bb(0.08,1.0,2.6,team,gx+so*0.84,GB+2.6,z,undefined,0);           // team band (segmented)
    Bb(0.08,0.4,GL,safetyR,gx+so*0.84,GB+0.2,GZM,undefined,0);
    // walkway + railing on the outer side of the top
    rail(gx+so*0.7, GZ0+0.2, gx+so*0.7, GZ1-0.2, GT, yellow, undefined, 1.05, 1.4);
  }
  // end ties between girders
  for(const z of [GZ0+0.4, GZ1-0.4]) Bb(1.6,GT-GB,0.8,craneW,GX,GB,z);
  // trolley riding on both girders, with hoist house
  const TZ = -2.6;
  Bb(5.0,0.8,4.2,craneG,GX,GT,TZ); Bb(4.0,2.2,3.4,craneW,GX,GT+0.8,TZ); Bb(4.2,0.25,3.6,trim,GX,GT+3.0,TZ);
  for(const x of [-2.2,2.2]) for(const z of [-1.6,1.6]) CX(0.35,0.35,dark,GX+x*0.7,GT+0.15,TZ+z,undefined,10);
  for(let k=0;k<4;k++) Bb(0.5,0.6,0.08,trim,GX-1.2+k*0.8,GT+1.6,TZ-1.73,undefined,0);
  Bb(0.8,0.8,0.8,yellow,GX+1.5,GT+3.25,TZ+1.0);
  // operator cab hanging under the girders near the rigid leg
  Bb(2.6,0.4,2.4,craneG,GX,GB-0.4,ZA+2.6); Bb(2.4,2.2,2.2,craneW,GX,GB-2.6,ZA+2.6);
  Bb(2.42,1.0,2.22,glass,GX,GB-1.6,ZA+2.6,undefined,0.02);
  // machinery house at the flexible-leg end of the girders
  Bb(5.0,2.6,3.2,craneW,GX,GT,GZ1-2.0); Bb(5.2,0.25,3.4,trim,GX,GT+2.6,GZ1-2.0);
  for(let k=0;k<3;k++) Bb(0.06,0.8,0.8,trim,GX+2.52,GT+0.9,GZ1-3.0+k,undefined,0);
  Bb(0.5,0.8,0.5,lamp,GX,GT+2.85,GZ1-2.0);    // beacon base
  C(0.08,2.0,steel,GX+2.0,GT+2.85,GZ1-1.0,undefined,5); Bb(0.2,0.2,0.2,safetyR,GX+2.0,GT+4.85,GZ1-1.0);
  // hoist: ropes, lifting beam, hanging hull module (double-bottom block) over the bow block
  const HY = 24.4;
  for(const x of [-0.5,0.5]) for(const z of [-0.9,0.9]) rod([GX+x,GT+0.2,TZ+z],[GX+x,HY+0.9,TZ+z],0.06,steel);
  Bb(1.6,1.2,2.4,yellow,GX,HY,TZ);                                    // hook block
  Bb(7.5,0.6,1.0,yellow,GX,HY-0.6,TZ);                                // spreader beam
  const MY0 = 17.0, MY1 = 21.0;
  for(const x of [-3.4,3.4]) for(const z of [-2.6,2.6]) rod([GX+x*0.95,HY-0.6,TZ],[GX+x,MY1,TZ+z],0.05,steel);
  { const g = group(GX,0,TZ);
    Bb(8.0,MY1-MY0,6.4,haze,0,MY0,0,g); Bb(8.0,1.2,6.4,antifoul,0,MY0-1.15,0,g,0.04);
    for(let x=-3.5;x<=3.5;x+=1.4) Bb(0.12,MY1-MY0+1.2,6.5,hazeD,x,MY0-1.15,0,g,0);
    for(const x of [-3.4,3.4]) for(const z of [-2.6,2.6]) Bb(0.4,0.3,0.4,yellow,x,MY1,z,g);
    Bb(7.6,0.1,6.0,deckM,0,MY1,0,g,0);
    // tag lines
    rod([3.8,MY0,2.8],[6.0,Q+0.2,4.5],0.02,yellow,g); }

  // =====================================================================
  // DESTROYER BOW BLOCK on the building ledge (bow points -X), on keel blocks
  // =====================================================================
  const BWZ = -3.0, KY = Q+2.0;      // keel line height
  { const g = group(0,0,BWZ);
    const keel = [[-19.5,0],[-15,-1.1],[-10,-1.4],[-6.5,-1.4],[-6.5,1.4],[-10,1.4],[-15,1.1]];
    const wl   = [[-21.2,0],[-16.5,-2.8],[-11,-3.8],[-6.5,-4.0],[-6.5,4.0],[-11,3.8],[-16.5,2.8]];
    const dk   = [[-22.8,0],[-18.5,-3.7],[-12.5,-4.6],[-6.5,-4.8],[-6.5,4.8],[-12.5,4.6],[-18.5,3.7]];
    const Ylev = [KY, KY+3.0, KY+3.6, KY+8.8];
    const lerpO = (A,Bo,t) => A.map((p,i) => [p[0]+(Bo[i][0]-p[0])*t, p[1]+(Bo[i][1]-p[1])*t]);
    const o1 = keel, o2 = wl, o3 = lerpO(wl,dk,0.6/5.8), o4 = dk;
    frustum(o1,o2,Ylev[0],Ylev[1],antifoul,g);
    frustum(o2,o3,Ylev[1],Ylev[2],boot,g);
    frustum(o3,o4,Ylev[2],Ylev[3],haze,g);
    // deck, aft cut face with frames
    plate(dk.map(([x,z]) => [x<-20?x+0.6:x+0.15, z*0.96]), Ylev[3], Ylev[3]+0.12, deckM, g, 0.02);
    Bb(0.1,Ylev[3]-KY,9.4,hazeD,-6.45,KY,0,g,0);
    for(let z=-3.6;z<=3.6;z+=1.2) Bb(0.2,Ylev[3]-KY-0.4,0.12,trim,-6.3,KY+0.2,z,g,0);
    for(let y=KY+1;y<Ylev[3];y+=1.5) Bb(0.2,0.12,8.6,trim,-6.3,y,0,g,0);
    // sonar dome under the forepart
    { const d = add(new THREE.SphereGeometry(1,14,10), antifoul, -16.8, KY-0.2, 0, g); d.scale.set(3.4,1.2,1.1); }
    // hull frame weld lines (subtle), bullnose, hawse pipes, anchor pockets
    for(let x=-17;x<=-7.5;x+=1.9){ for(const s of [-1,1]){ const t = (x+21.2)/(21.2-6.5); const zz = s*(2.8+(4.0-2.8)*Math.min(1,t*1.6))+s*0.04; Bb(0.06,4.8,0.06,hazeD,x,Ylev[2]+0.2,zz,g,0); } }
    Bb(0.6,0.5,0.5,steel,-22.6,Ylev[3]-0.1,0,g);
    for(const s of [-1,1]){ const a = add(box(1.2,1.0,0.2,0.05), dark, -18.6, Ylev[3]-1.6, s*3.55, g); a.rotation.y = s*0.62;
      const an = add(box(0.9,0.7,0.2,0.05), steel, -18.6, Ylev[3]-1.6, s*3.62, g); an.rotation.y = s*0.62; }
    // deck fittings: stanchions, bitts, temporary staging tower, anchor windlass covers
    for(let i=0;i<9;i++){ const t = i/8, x = -18.5+t*11.8;
      const hz = x<-12.5 ? 3.7+(x+18.5)/6*0.9 : 4.6+(x+12.5)/6*0.2;
      for(const s of [-1,1]) C(0.03,1.0,yellow,x,Ylev[3]+0.12,s*(hz-0.15),g,5); }
    rod([-18.5,Ylev[3]+1.1,-3.55],[-6.7,Ylev[3]+1.1,-4.65],0.03,yellow,g); rod([-18.5,Ylev[3]+1.1,3.55],[-6.7,Ylev[3]+1.1,4.65],0.03,yellow,g);
    for(const [x,z] of [[-15,-2.6],[-15,2.6],[-9,-3.4],[-9,3.4]]){ C(0.18,0.5,steel,x,Ylev[3]+0.12,z-0.25,g,8); C(0.18,0.5,steel,x,Ylev[3]+0.12,z+0.25,g,8); }
    Bb(2.0,0.6,1.4,hazeD,-16.5,Ylev[3]+0.12,-1.1,g); Bb(2.0,0.6,1.4,hazeD,-16.5,Ylev[3]+0.12,1.1,g);
    C(1.4,0.35,hazeD,-11.5,Ylev[3]+0.12,0,g,16);                     // gun-mount ring (empty foundation)
    C(1.1,0.1,dark,-11.5,Ylev[3]+0.47,0,g,16);
    // team hull number board (blank) both sides
    for(const s of [-1,1]){ const tb = add(box(3.4,0.9,0.08,0), team, -9.2, KY+6.0, s*4.33, g); tb.rotation.x = s*0.15; }
    // keel blocks and bilge blocks
    for(let x=-18.5;x<=-7.2;x+=1.5){ const hw = 0.6;
      Bb(1.0,0.5,1.8,concreteD,x,Q,0,g); Bb(0.9,0.55,1.6,wood,x,Q+0.5,0,g); Bb(0.8,KY-Q-1.05+(x<-15?0:0),1.4,woodD,x,Q+1.05,0,g); }
    Bb(0.9,0.8,1.2,woodD,-16.8,Q+0.2,0,g);
    for(const x of [-14,-10,-7.5]) for(const s of [-1,1]){ const zz = s*(x<-12?1.6:2.1); rod([x,Q,zz*1.9],[x,KY+0.6,zz*0.92],0.14,woodD,g,6); Bb(0.8,0.4,0.8,concreteD,x,Q,zz*1.9,g); }
    // staging (scaffold) tower against the cut face
    for(const s of [-1,1]){ for(const [dx,dz] of [[0,0],[1.6,0],[0,1.6],[1.6,1.6]]) C(0.05,Ylev[3]-Q+1,galv,-6.0+dx,Q,s*2.0+dz*s*0.5,g,5);
      for(let y=Q+2;y<Ylev[3]+1;y+=2){ Bb(1.8,0.08,1.0,woodD,-5.2,y,s*2.4,g,0); rod([-6.0,y,s*2.0],[-4.4,y,s*2.0],0.03,galv,g); } }
  }

  // stacked hull modules and pipe spools on the ledge (north part, under the gantry)
  function module(x,y0,z,w,h,d,g,top){
    Bb(w,h,d,haze,x,y0,z,g); for(let k=-w/2+0.7;k<w/2;k+=1.2) Bb(0.1,h+0.02,d+0.06,hazeD,x+k,y0,z,g,0);
    Bb(w+0.04,0.15,d+0.04,trim,x,y0+h-0.15,z,g,0);
    if(top){ for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) Bb(0.3,0.25,0.3,yellow,x+a*(w/2-0.4),y0+h,z+b*(d/2-0.4),g); }
  }
  for(const [x,n] of [[-21.5,2],[-16.3,1],[-11,2]]){
    for(let k=0;k<n;k++){ Bb(4.2,0.35,0.6,woodD,x,Q+0.08+k*3.65,4.0,undefined,0.02); Bb(4.2,0.35,0.6,woodD,x,Q+0.08+k*3.65,8.0,undefined,0.02);
      module(x,Q+0.43+k*3.65,6.0,4.6,3.3,5.4,undefined,k===n-1); }
  }
  // pipe spool racks between the gantry rail and the rail spur
  function spools(x,z,nx){ Bb(nx*0.9+0.6,0.3,3.0,steel,x,Q,z); for(const dz of [-1.2,1.2]) Bb(0.15,1.4,0.2,steel,x-nx*0.45-0.2,Q+0.3,z+dz);
    for(let i=0;i<nx;i++){ CZ(0.38,2.8,i%2?galv:rust,x-nx*0.45+0.45+i*0.9,Q+0.68,z,undefined,10); }
    for(let i=0;i<nx-1;i++){ CZ(0.34,2.6,i%2?rust:galv,x-nx*0.45+0.9+i*0.9,Q+1.32,z,undefined,10); }
    // flanged elbow spool on top
    const e = add(new THREE.TorusGeometry(0.7,0.2,8,12,Math.PI/2), safetyR, x, Q+1.66+0.0, z); e.position.y = Q+1.66; e.position.x = x-0.2; }
  spools(-22,14.4,5); spools(-6.4,14.4,4);

  // =====================================================================
  // RAIL SPUR along z = 16 with a flatcar carrying pipe and a hull plate bundle
  // =====================================================================
  Bb(35,0.15,3.0,M(0x7a7266),-7.5,Q,16.2,undefined,0.02);           // ballast
  for(let x=-24.6;x<10;x+=0.75) Bb(0.24,0.12,2.5,woodD,x,Q+0.15,16.2,undefined,0);
  for(const z of [15.48,16.92]) Bb(35,0.15,0.1,steel,-7.5,Q+0.27,z,undefined,0);
  Bb(0.8,1.0,2.4,yellow,9.6,Q+0.15,16.2); Bb(0.4,0.4,2.0,safetyR,9.1,Q+0.7,16.2);      // bumper post
  { const fx = 0;
    for(const bx of [-5,5]){ Bb(2.2,0.6,1.8,dark,fx+bx,Q+0.6,16.2); for(const dx of [-0.6,0.6]) for(const z of [15.48,16.92]) CZ(0.42,0.14,steel,fx+bx+dx,Q+0.84,z,undefined,10); }
    Bb(16,0.5,2.8,M(0x5a4a3c),fx,Q+1.2,16.2); for(let x=-7.5;x<=7.5;x+=1.5) Bb(0.1,0.5,0.15,dark,fx+x,Q+1.2,17.62,undefined,0);
    for(let x=-7.5;x<=7.5;x+=1.5) Bb(0.1,0.5,0.15,dark,fx+x,Q+1.2,14.78,undefined,0);
    for(const x of [-6.5,-4.0,-1.5]) Bb(0.2,0.25,2.6,woodD,fx+x,Q+1.7,16.2,undefined,0);
    for(let i=0;i<3;i++) CX(0.42,7.2,i===1?rust:galv,fx-4,Q+2.37,15.3+i*0.9,undefined,10);
    CX(0.42,7.2,galv,fx-4,Q+3.1,15.75,undefined,10); CX(0.42,7.2,rust,fx-4,Q+3.1,16.65,undefined,10);
    Bb(6,0.9,2.4,hazeD,fx+4,Q+1.7,16.2); Bb(6.2,0.08,2.5,yellow,fx+4,Q+2.6,16.2,undefined,0);
    for(const s of [-1,1]) Bb(0.4,0.5,0.25,dark,fx+s*8.2,Q+1.0,16.2); }

  // =====================================================================
  // FLOATING DRY DOCK with a submarine hull section (water side, x -24..0)
  // =====================================================================
  const DX0 = -24.2, DX1 = 0.2, DZa = -19.7, DZb = -11.0, DD = 2.0, WT = 9.0;
  Bb(DX1-DX0,DD-0.05,DZb-DZa,paint(0x5c6266),(DX0+DX1)/2,0.05,(DZa+DZb)/2);           // pontoon
  Bb(DX1-DX0-0.2,0.06,DZb-DZa-3,concreteD,(DX0+DX1)/2,DD,(DZa+DZb)/2,undefined,0);     // dock floor
  for(let x=DX0+1;x<DX1;x+=2) Bb(0.12,DD-0.2,0.06,paint(0x4a5054),x,0.15,DZa-0.02,undefined,0);
  Bb(DX1-DX0,0.4,DZb-DZa+0.06,safetyR,(DX0+DX1)/2,0.4,(DZa+DZb)/2,undefined,0);       // red waterline band
  for(const [z,s] of [[DZa+0.75,-1],[DZb-0.75,1]]){
    Bb(DX1-DX0,WT-DD,1.5,paint(0x666c70),(DX0+DX1)/2,DD,z);                              // wing wall
    Bb(DX1-DX0,0.2,1.6,trim,(DX0+DX1)/2,WT,z,undefined,0.02);
    for(let x=DX0+1.5;x<DX1;x+=3) Bb(0.15,WT-DD-0.4,0.08,paint(0x575d61),x,DD+0.2,z-s*0.78,undefined,0);
    for(let x=DX0+2;x<DX1;x+=4) Bb(0.6,0.25,0.35,lamp,x,WT-1.0,z-s*0.8,undefined,0.02);
    rail(DX0+0.3,z+s*0.62,DX1-0.3,z+s*0.62,WT+0.2,yellow,undefined,1.05,1.6);
    // crane rails and a travelling jib crane on each wing wall
    for(const dz of [-0.45,0.45]) Bb(DX1-DX0-0.6,0.12,0.12,steel,(DX0+DX1)/2,WT+0.2,z+dz,undefined,0);
  }
  // wing wall cranes
  function wingCrane(x,z,s,jibAng){
    const g = group(x,WT+0.32,z); if(s<0) g.rotation.y = Math.PI;
    Bb(3.0,0.7,1.6,yellow,0,0,0,g); for(const dx of [-1.1,1.1]) for(const dz of [-0.45,0.45]) CZ(0.25,0.2,dark,dx,0.1,dz,g,8);
    C(0.55,4.0,yellow,0,0.7,0,g,10); Bb(2.2,1.6,1.8,yellow,0,4.7,0,g); Bb(0.9,1.0,0.1,glass,-0.6,5.0,-s*0.92,g,0);
    Bb(1.2,0.9,1.6,trim,1.2,4.7,0,g);    // counterweight
    const j = group(-0.9,5.6,0,g); j.rotation.z = jibAng;
    beam([0,0,0],[-11,0,0],0.5,0.6,yellow,j); rod([0,1.4,0],[-11,0.3,0],0.04,steel,j); C(0.12,1.4,yellow,0,0,0,j,6);
    for(let k=1;k<11;k+=1.5) Bb(0.05,0.55,0.52,trim,-k,0,0,j,0);
    const tx = -0.9 + (-10.8*Math.cos(jibAng) + 0.3*Math.sin(jibAng)), ty = 5.6 + (-10.8*Math.sin(jibAng) - 0.3*Math.cos(jibAng));
    rod([tx,ty,0],[tx,3.2,0],0.04,steel,g); Bb(0.4,0.5,0.4,safetyR,tx,2.75,0,g);
  }
  wingCrane(-21,DZa+0.75,-1,-0.3); wingCrane(-4,DZb-0.75,1,-0.26);
  // control house on the outer wing wall end
  Bb(3.4,2.6,1.5,clad,DX1-2.2,WT+0.2,DZa+0.75); Bb(3.0,0.8,0.08,glass,DX1-2.2,WT+1.4,DZa+0.0,undefined,0); Bb(3.6,0.2,1.7,trim,DX1-2.2,WT+2.8,DZa+0.75);
  C(0.06,3.0,steel,DX1-1.2,WT+3.0,DZa+0.75,undefined,5);
  // gangway from the quay to the dock wing wall
  beam([-1.5,Q+0.3,-9.5],[-1.5,WT+0.25,-10.4],1.0,0.15,galv); rod([-1.0,Q+1.3,-9.5],[-1.0,WT+1.25,-10.4],0.03,yellow); rod([-2.0,Q+1.3,-9.5],[-2.0,WT+1.25,-10.4],0.03,yellow);
  // submarine hull section on cradles
  const SZ = (DZa+DZb)/2, SR = 3.3, SY = DD+1.3+SR, SX0 = -20.5, SX1 = -6.5;
  CX(SR,SX1-SX0,subBlack,(SX0+SX1)/2,SY,SZ,undefined,24);
  for(let x=SX0+1.2;x<SX1;x+=1.6){ const r = add(new THREE.TorusGeometry(SR+0.02,0.04,4,24), subD, x, SY, SZ); r.rotation.y = Math.PI/2; }
  // open end (aft): dark interior + ring frames + deck
  { const d = CX(SR-0.15,0.1,M(0x1a1c1e),SX1+0.02,SY,SZ,undefined,24);
    for(let k=0;k<2;k++){ const r = add(new THREE.TorusGeometry(SR-0.15-k*0.02,0.12,6,24), hazeD, SX1-0.05-k*1.2, SY, SZ); r.rotation.y = Math.PI/2; }
    Bb(0.2,0.15,SR*1.6,hazeD,SX1+0.06,SY-0.9,SZ,undefined,0); Bb(0.2,SR*1.4,0.15,hazeD,SX1+0.06,SY-SR*0.8,SZ,undefined,0); }
  // closed end (forward): white protective shrink-wrap cover
  { const c = add(new THREE.SphereGeometry(SR+0.05,20,10,0,Math.PI*2,0,Math.PI/2), M(0xe9ebe9), SX0, SY, SZ); c.rotation.z = Math.PI/2; c.scale.set(0.35,1,1); }
  // cradles (blocks) under the hull
  for(let x=SX0+1.0; x<SX1; x+=2.4){ Bb(1.0,0.5,5.4,steel,x,DD+0.06,SZ); Bb(0.8,0.9,1.3,wood,x,DD+0.56,SZ-1.9); Bb(0.8,0.9,1.3,wood,x,DD+0.56,SZ+1.9); Bb(0.8,0.8,1.4,woodD,x,DD+0.56,SZ); }
  // work platform staging along one side of the sub
  for(let x=SX0+1.5;x<SX1-0.5;x+=3){ C(0.05,6.0,galv,x,DD+0.06,SZ+SR+0.5,undefined,5); }
  for(const y of [DD+3, DD+6]){ Bb(SX1-SX0-2,0.08,0.9,woodD,(SX0+SX1)/2,y,SZ+SR+0.5,undefined,0); rod([SX0+1.5,y+1,SZ+SR+0.9],[SX1-1.5,y+1,SZ+SR+0.9],0.03,galv); }
  // anechoic tile seam lines along the top
  Bb(SX1-SX0-0.4,0.04,0.12,subD,(SX0+SX1)/2,SY+SR-0.01,SZ,undefined,0);

  // =====================================================================
  // TUG moored at the quay (x 3..13, z ~ -11.9)
  // =====================================================================
  { const g = group(8,0,-11.95);
    const hb = [[-4.6,-1.3],[3.0,-1.3],[4.4,-0.6],[4.8,0],[4.4,0.6],[3.0,1.3],[-4.6,1.3]];
    const ht = [[-4.9,-1.75],[3.0,-1.75],[4.9,-0.8],[5.3,0],[4.9,0.8],[3.0,1.75],[-4.9,1.75]];
    frustum(hb,ht,0,1.7,tugHull,g); frustum(ht,ht.map(([x,z])=>[x,z]),1.7,2.3,tugRed,g);
    plate(ht.map(([x,z])=>[x*0.98,z*0.92]),2.3,2.4,deckM,g,0.01);
    // fender tyres along both sides + push knees bow fender
    for(let x=-4.0;x<=3.2;x+=1.2) for(const s of [-1,1]){ const t = add(new THREE.TorusGeometry(0.32,0.14,6,10), rubber, x, 1.6, s*1.85, g); }
    Bb(1.2,1.5,2.2,rubber,4.9,1.0,0,g,0.1);
    // superstructure and wheelhouse
    Bb(4.2,1.6,2.6,tugWhite,-0.2,2.4,0,g); Bb(2.6,1.3,2.4,tugWhite,0.3,4.0,0,g); Bb(2.8,0.15,2.7,trim,0.3,5.3,0,g);
    Bb(0.08,0.6,2.0,glass,1.62,4.5,0,g,0); for(const s of [-1,1]) Bb(2.0,0.6,0.08,glass,0.3,4.5,s*1.22,g,0);
    for(const s of [-1,1]) Bb(0.6,1.4,0.08,dark,-1.2,2.5,s*1.32,g,0);  // doors
    // stack with team band, mast with lights, radar
    Bb(0.9,1.8,1.6,tugWhite,-1.8,4.0,0,g); Bb(0.95,0.4,1.65,team,-1.8,5.2,0,g,0); Bb(0.95,0.25,1.65,dark,-1.8,5.8,0,g,0);
    C(0.06,2.4,steel,0.6,5.45,0,g,5); Bb(1.2,0.08,0.08,steel,0.6,7.0,0,g,0); Bb(0.15,0.2,0.15,lamp,0.6,7.85,0,g);
    Bb(1.4,0.08,0.25,dark,0.6,6.0,0,g,0);
    // aft deck: towing winch, H-bitt, rails
    C(0.45,1.0,dark,-3.2,2.4,0,g,10); Bb(0.5,1.1,2.0,tugRed,-3.2,2.4,0,g);
    Bb(0.3,0.9,0.3,steel,-4.2,2.4,-0.6,g); Bb(0.3,0.9,0.3,steel,-4.2,2.4,0.6,g); Bb(0.3,0.2,1.5,steel,-4.2,3.1,0,g);
    for(const s of [-1,1]) rail(-4.7,s*1.6,2.9,s*1.6,2.4,tugWhite,g,0.8,1.3);
    // mooring lines to quay bollards
    rod([-4.4,2.6,-1.0+2.7],[-4.8,Q+0.6,2.4],0.05,M(0xd8c9a0),g); rod([4.6,2.6,1.0],[5.2,Q+0.6,2.4],0.05,M(0xd8c9a0),g);
  }
  // quay bollards
  for(let x=-23;x<=23;x+=4) { C(0.22,0.55,dark,x+1.0,Q+0.25,-9.55,undefined,10); add(new THREE.SphereGeometry(0.26,8,6,0,Math.PI*2,0,Math.PI/2), dark, x+1.0, Q+0.8, -9.55); }
  // safety ladders down the quay face
  for(const x of [-1,16,22.5]) ladder(x,-10.18,0.3,Q+0.1,'x',yellow);

  // =====================================================================
  // OUTFITTING CRANE (level-luffing pedestal crane) on the quay apron, x 20, z -7.6
  // =====================================================================
  { const g = group(20.5,Q,-7.4);
    Bb(4.0,0.6,3.4,concreteD,0,0,0,g); C(1.0,11,craneG,0,0.6,0,g,14); Bb(2.4,0.4,2.4,yellow,0,11.6,0,g);
    for(let y=2;y<11;y+=3) C(1.06,0.2,trim,0,y,0,g,14);
    ladder(1.1,0,0.6,11.6,'z',yellow,g);
    const h = group(0,12.0,0,g); h.rotation.y = -0.55;
    Bb(4.2,2.4,2.8,yellow,0.6,0,0,h); Bb(1.4,1.2,1.2,craneW,-1.8,0.3,1.2,h); Bb(0.06,0.8,1.0,glass,-2.52,0.6,1.2,h,0);
    Bb(1.6,2.2,2.6,trim,3.0,0,0,h);                     // counterweight
    Bb(0.4,0.6,2.0,team,0.6,1.2,0,h,0);
    const j = group(-1.6,1.5,0,h); j.rotation.z = -0.5;
    for(const dz of [-0.5,0.5]) beam([0,0,dz],[-16,0,dz*0.3],0.35,0.5,yellow,j);
    for(let k=1;k<16;k+=1.6){ const w = 1.0-0.7*k/16; rod([-k,0,-w/2],[-k,0,w/2],0.05,yellow,j); rod([-k,0,-w/2],[-k-1.6,0,w/2*0.95],0.04,yellow,j); }
    beam([0,0,0],[0,3.0,0],0.4,0.4,yellow,j); rod([0,3.0,0],[-16,0,0],0.05,steel,j); rod([-0.16,4.13,0],[3.0,2.1,0],0.05,steel,h);
    Bb(0.6,0.4,0.6,yellow,-16,-0.4,0,j);
    rod([-15.83,8.65,0],[-15.83,-8.3,0],0.05,steel,h);
    Bb(0.5,0.7,0.5,safetyR,-15.83,-8.95,0,h); }

  // =====================================================================
  // ENGINEERING OFFICE  (x 12..22.5, z 12.5..19.5, 3 storeys, glass front to +X)
  // =====================================================================
  const OX0 = 12, OX1 = 22.5, OZ0 = 12.8, OZ1 = 19.4, OH = Q+12;
  Bb(OX1-OX0,OH-Q,OZ1-OZ0,panelB,(OX0+OX1)/2,Q,(OZ0+OZ1)/2);
  Bb(OX1-OX0+0.2,0.7,OZ1-OZ0+0.2,panelD,(OX0+OX1)/2,OH,(OZ0+OZ1)/2);                 // parapet
  Bb(0.12,0.7,OZ1-OZ0-0.6,team,OX1+0.12,OH,(OZ0+OZ1)/2,undefined,0);                  // team fascia band
  // glass curtain wall front
  Bb(0.2,OH-Q-0.4,OZ1-OZ0-1.0,glass,OX1+0.05,Q+0.2,(OZ0+OZ1)/2,undefined,0.02);
  for(let z=OZ0+0.5;z<=OZ1-0.4;z+=1.3) Bb(0.14,OH-Q-0.4,0.1,trim,OX1+0.18,Q+0.2,z,undefined,0);
  for(let y=Q+0.2;y<=OH;y+=4) Bb(0.14,0.14,OZ1-OZ0-1.0,trim,OX1+0.18,y,(OZ0+OZ1)/2,undefined,0);
  for(let y=Q+2.1;y<OH;y+=4) Bb(0.1,0.08,OZ1-OZ0-1.0,trim,OX1+0.2,y,(OZ0+OZ1)/2,undefined,0);
  // entrance canopy + doors
  Bb(2.2,0.25,4.0,trim,OX1+1.1,Q+3.1,(OZ0+OZ1)/2); for(const dz of [-1.8,1.8]) C(0.08,3.1,trim,OX1+2.0,Q,(OZ0+OZ1)/2+dz,undefined,6);
  Bb(0.1,2.4,2.0,M(0x2a5872,{roughness:0.3}),OX1+0.22,Q+0.15,(OZ0+OZ1)/2,undefined,0);
  // side walls: ribbon windows per floor, panel joints
  for(const [z,s] of [[OZ0,-1],[OZ1,1]]){
    for(let f=0;f<3;f++){ const y = Q+1.2+f*4;
      Bb(OX1-OX0-1.2,1.6,0.1,glass,(OX0+OX1)/2,y,z+s*0.04,undefined,0);
      Bb(OX1-OX0-1.0,0.12,0.25,panelD,(OX0+OX1)/2,y-0.12,z+s*0.1,undefined,0);
      for(let x=OX0+1.2;x<OX1-0.5;x+=1.6) Bb(0.08,1.6,0.14,trim,x,y,z+s*0.08,undefined,0); }
    for(let x=OX0+0.1;x<OX1;x+=3.5) Bb(0.05,OH-Q,0.04,panelD,x,Q,z+s*0.03,undefined,0);
  }
  // rear wall windows + service door
  for(let f=0;f<3;f++) for(let z=OZ0+1;z<OZ1-0.5;z+=1.6) Bb(0.1,1.5,1.0,glass,OX0-0.04,Q+1.3+f*4,z,undefined,0);
  Bb(0.1,2.3,1.1,trim,OX0-0.05,Q,OZ0+0.9,undefined,0);
  // rooftop: HVAC units, screen, hatch, vent stacks, antenna
  for(const [x,z] of [[14.5,14.5],[17.5,14.5],[15.5,17.6]]){ Bb(2.2,1.2,1.6,galv,x,OH,z); C(0.5,0.12,dark,x-0.5,OH+1.2,z,undefined,10); C(0.5,0.12,dark,x+0.5,OH+1.2,z,undefined,10);
    for(let k=0;k<4;k++) Bb(0.05,0.9,1.5,steel,x-0.8+k*0.5,OH+0.15,z+0.0,undefined,0); }
  Bb(1.0,0.6,1.0,panelD,20.5,OH,17.8); C(0.12,1.0,steel,21.2,OH,14.0,undefined,6); C(0.12,1.2,steel,19.8,OH,14.0,undefined,6);
  C(0.05,4.0,steel,13.0,OH,18.6,undefined,5); Bb(0.4,0.4,0.4,dark,13.0,OH,18.6);
  // landscaping: shrubs and trees in front of the office
  function tree(x,z,h){ C(0.14,h*0.45,bark,x,Q,z,undefined,6);
    const a = add(new THREE.IcosahedronGeometry(h*0.28,0), green, x, Q+h*0.62, z); const b = add(new THREE.IcosahedronGeometry(h*0.2,0), greenD, x+0.25, Q+h*0.86, z-0.2); }
  tree(23.9,13.0,5.5); tree(23.9,19.0,5.0);
  for(let z=13.8;z<19;z+=1.0) add(new THREE.IcosahedronGeometry(0.45,0), greenD, 22.95, Q+0.35, z);
  Bb(0.8,0.15,7.0,M(0x4a3a2c),22.95,Q,16.0,undefined,0.02);

  // =====================================================================
  // STAFF PARKING (x 15.3..20, z -6..8): cars
  // =====================================================================
  const carCols = [0x9aa0a6, 0x2e3a4c, 0xe6e6e2, 0x8b1e1e, 0x1f1f22, 0x5d6a4c];
  function car(x,z,col,truck){
    const g = group(x,Q+0.05,z), c = paint(col);
    const L = truck?5.6:4.6, Wd = 1.9;
    Bb(L,0.75,Wd,c,0,0.35,0,g,0.12);
    if(truck){ Bb(2.4,0.75,Wd-0.1,c,0.6,1.1,0,g,0.12); Bb(2.3,0.55,Wd-0.06,glass,0.6,1.2,0,g,0.08); Bb(2.3,0.25,Wd,c,-1.6,1.1,0,g,0); }
    else { Bb(2.5,0.65,Wd-0.12,c,-0.2,1.1,0,g,0.15); Bb(2.36,0.5,Wd-0.08,glass,-0.2,1.15,0,g,0.1); }
    for(const dx of [-L/2+0.85, L/2-0.85]) for(const s of [-1,1]) CZ(0.34,0.24,rubber,dx,0.34,s*(Wd/2-0.1),g,10);
    Bb(0.06,0.18,0.4,lamp,L/2,0.85,-0.6,g,0); Bb(0.06,0.18,0.4,lamp,L/2,0.85,0.6,g,0);
    Bb(0.06,0.18,0.4,mats.red,-L/2,0.85,-0.65,g,0); Bb(0.06,0.18,0.4,mats.red,-L/2,0.85,0.65,g,0);
    return g; }
  [[17.6,-4.6,0,0],[17.6,-1.8,1,1],[17.6,1.0,2,0],[17.6,6.6,3,0],[17.6,3.8,4,1]].forEach(([x,z,c,t]) => { const g = car(x,z,carCols[c],t); g.rotation.y = Math.PI; });
  for(let z=-6;z<8.5;z+=2.8) Bb(0.25,0.15,1.6,concreteL,15.6,Q+0.05,z+1.4,undefined,0.02);          // wheel stops
  // trucks on the road: a flatbed with a hull plate
  { const g = car(4.5,10.5,0xe3e3df,true); }
  { const g = group(-1.0,Q+0.05,10.5); Bb(7,1.0,2.4,yellow,0,0.4,0,g); for(const dx of [-2.5,0,2.5]) for(const s of [-1,1]) CZ(0.5,0.4,rubber,dx,0.5,s*1.0,g,10);
    Bb(2.0,1.6,2.3,yellow,2.6,1.4,0,g); Bb(0.06,0.8,2.0,glass,3.62,2.0,0,g,0); Bb(4.6,0.5,2.2,haze,-0.9,1.4,0,g); }

  // =====================================================================
  // FENCE + GATE + GUARD BOOTH (street side x = 24.8 and right side z = 19.8)
  // =====================================================================
  function fence(x0,z0,x1,z1){ const L = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(L/2.5)), h = 2.2;
    for(let i=0;i<=n;i++){ const t=i/n, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t; C(0.045,h+0.3,galv,x,Q,z,undefined,6);
      const ox = x0===x1 ? (x0>0?0.35:-0.35) : 0, oz = x0===x1 ? 0 : (z0>0?0.35:-0.35);
      rod([x,Q+h+0.25,z],[x+ox,Q+h+0.6,z+oz],0.025,galv); }
    for(const y of [Q+0.1, Q+1.1, Q+h]) rod([x0,y,z0],[x1,y,z1],0.025,galv);
    const m = beam([x0,Q+h/2+0.05,z0],[x1,Q+h/2+0.05,z1],0.02,h,meshM); }
  fence(24.8,-9.4,24.8,8.6); fence(24.8,12.4,24.8,14.6); fence(24.8,17.6,24.8,19.8); fence(-24.8,19.8,24.8,19.8); fence(-24.8,-9.4,-24.8,14.8);
  // gate: sliding gate (team panel) + barrier arm + booth
  Bb(0.3,1.4,0.3,dark,24.4,Q,8.9); Bb(0.3,1.4,0.3,dark,24.4,Q,12.1);
  { const arm = Bb(0.12,0.12,3.0,lineW,24.4,Q+1.15,10.5,undefined,0); for(let k=0;k<3;k++) Bb(0.13,0.13,0.4,mats.red,24.4,Q+1.15,9.4+k*1.0,undefined,0); }
  Bb(0.15,2.0,4.0,team,25.0-0.25,Q,6.5,undefined,0.02);     // gate leaf (rolled open, team colour)
  for(let z=4.7;z<8.5;z+=0.6) Bb(0.18,1.9,0.06,galv,24.9-0.2,Q+0.05,z,undefined,0);
  { const g = group(22.6,Q,8.4); Bb(2.0,2.6,1.6,clad,0,0,0,g); Bb(2.3,0.25,1.9,team,0,2.6,0,g); Bb(0.06,1.0,1.2,glass,1.02,1.2,0,g,0); Bb(1.4,1.0,0.06,glass,0,1.2,0.82,g,0); Bb(0.4,0.4,0.4,galv,-0.4,2.85,0,g); }
  // US-style blank sign on posts by the gate
  { C(0.08,3.4,galv,23.8,Q,-8.4,undefined,6); C(0.08,3.4,galv,23.8,Q,-5.6,undefined,6); Bb(0.15,1.4,3.4,team,23.8,Q+2.0,-7.0); Bb(0.17,1.0,3.0,clad,23.8,Q+2.2,-7.0,undefined,0); }

  // =====================================================================
  // LIGHT TOWERS, UTILITY POLES, BINS, MISC
  // =====================================================================
  function lightTower(x,z,h){ C(0.35,h,galv,x,Q,z,undefined,8); Bb(1.2,0.4,1.2,concreteD,x,Q,z);
    Bb(2.4,0.2,0.4,galv,x,Q+h,z); for(const dx of [-0.8,0,0.8]) Bb(0.6,0.5,0.25,lamp,x+dx,Q+h+0.2,z+0.2); ladder(x+0.45,z,Q+0.3,Q+h,'z',galv); }
  lightTower(-2.9,13.7,22); lightTower(-24.0,18.6,20); lightTower(24.0,-8.9,16);
  for(const [x,z] of [[4,19.2],[-6,19.2],[-20,19.2]]){ C(0.15,9,woodD,x,Q,z,undefined,7); Bb(1.8,0.12,0.12,woodD,x,Q+8.3,z); for(const dx of [-0.7,0.7]) C(0.05,0.2,dark,x+dx,Q+8.42,z,undefined,5);
    C(0.3,0.9,galv,x,Q+6.6,z+0.32,undefined,8); }
  rod([-20,Q+8.5,19.2],[-6,Q+8.5,19.2],0.02,dark); rod([-6,Q+8.5,19.2],[4,Q+8.5,19.2],0.02,dark);
  for(const [x,z,c] of [[-3.4,7.0,0x2e5a3a],[-3.4,5.0,0x3c4a6a],[15.6,-6.6,0x7a3b2a]]){ Bb(2.0,1.4,1.6,paint(c),x,Q,z); Bb(2.1,0.12,1.7,dark,x,Q+1.4,z,undefined,0); }
  // shipping container stores and gas bottle cage
  for(const [cx,cc] of [[-15.5,0x2f5b8a],[-9.2,0x8a3b2a]]){ Bb(6.0,2.6,2.3,paint(cc),cx,Q,18.62); for(let x=cx-2.8;x<cx+2.9;x+=0.4) Bb(0.06,2.4,0.06,paint(cc),x,Q+0.1,17.45,undefined,0); }
  Bb(2.0,1.8,1.4,galv,15.8,Q,-8.6); for(let k=0;k<5;k++) C(0.12,1.5,k%2?lineY:green,15.1+k*0.35,Q+0.1,-8.6,undefined,6);
  // hall-side yellow bollards protecting the door
  for(const z of [DZ0-1.2,DZ1+1.2,-8.2,7.7]) C(0.15,1.1,yellow,HX0-1.0,Q,z,undefined,8);
  // =====================================================================
  // STAGE 3 — detail: workers, lifts, forklifts, stairs, quay services, extra rolling stock
  // =====================================================================
  const hiVis = paint(0xf08a1c), hiVisY = paint(0xd7e03a), jeans = M(0x2d3a52), skin = M(0xc49a74), hatW = M(0xf2f2ee);
  function worker(x,y,z,rot,vest,p){ const g = group(x,y,z,p); g.rotation.y = rot||0;
    Bb(0.34,0.8,0.24,jeans,0,0,0,g,0.03); Bb(0.44,0.62,0.28,vest?hiVisY:hiVis,0,0.8,0,g,0.05);
    Bb(0.2,0.22,0.2,skin,0,1.42,0,g,0.03); C(0.15,0.1,hatW,0,1.62,0,g,8); return g; }
  // workers around the yard
  [[-4.5,Q+0.08,-4,0.5,1],[-4.0,Q+0.08,2.6,2,0],[-9,Q+0.08,2.4,1,1],[-19,Q+0.08,-8.4,0.2,0],[-12.5,KY+8.92,-5.5,1.2,1],[-15.5,KY+8.92,-1.0,2.6,0],
   [1.5,Q+0.4,-6.8,0.3,1],[2.5,Q+0.4,4.8,1.6,0],[6.5,Q+0.4,-7.5,0.1,0],[-14,DD+0.06,-17.6,1.0,1],[-9,DD+0.06,-13.1,2.0,0],[-16,WT+0.2,-12.0,0.5,1],
   [21.0,Q+0.05,3.0,1.4,0],[23.6,Q+0.15,14.0,3.0,1],[19.5,Q+0.05,-5.6,0.4,1],[-22,Q,10.5,1.2,0],[9.6,Q,13.3,0.0,0],[-6.0,Q,13.0,2.1,1]
  ].forEach(([x,y,z,r,v]) => worker(x,y,z,r,v));
  // articulating boom lift beside the bow block and a scissor lift by the hall door
  function boomLift(x,z,rot,ang,len){ const g = group(x,Q+0.08,z); g.rotation.y = rot;
    Bb(2.6,0.7,1.5,yellow,0,0.3,0,g); for(const dx of [-0.9,0.9]) for(const dz of [-0.75,0.75]) CZ(0.34,0.3,rubber,dx,0.34,dz,g,10);
    C(0.6,0.4,trim,0,1.0,0,g,10); Bb(1.4,0.9,1.0,yellow,-0.6,1.4,0,g); Bb(0.8,0.7,0.9,dark,-1.2,1.4,0,g);
    const b = group(0.3,1.8,0,g); b.rotation.z = ang; beam([0,0,0],[len,0,0],0.35,0.35,yellow,b);
    const j = group(len,0,0,b); j.rotation.z = -ang; Bb(0.3,0.9,0.3,yellow,0,-0.2,0,j);
    Bb(1.6,0.12,0.9,galv,0.7,0.6,0,j,0); rail(0.0,-0.45,1.4,-0.45,0.72,galv,j,1.0,1.4); rail(0.0,0.45,1.4,0.45,0.72,galv,j,1.0,1.4);
    rod([1.4,0.72,-0.45],[1.4,0.72,0.45],0.03,galv,j); rod([1.4,1.72,-0.45],[1.4,1.72,0.45],0.03,galv,j);
    worker(0.8,0.72,0,0,1,j); return g; }
  boomLift(-20.5,-8.6+0.6,0.15,0.9,9.0);
  { const g = group(-3.6,Q+0.08,-1.5); Bb(2.4,0.6,1.2,yellow,0,0.2,0,g); for(const dx of [-0.8,0.8]) for(const dz of [-0.6,0.6]) CZ(0.25,0.2,rubber,dx,0.26,dz,g,8);
    for(let k=0;k<4;k++){ rod([-0.9,0.8+k*0.9,-0.55],[0.9,1.7+k*0.9,-0.55],0.05,dark,g); rod([0.9,0.8+k*0.9,-0.55],[-0.9,1.7+k*0.9,-0.55],0.05,dark,g);
      rod([-0.9,0.8+k*0.9,0.55],[0.9,1.7+k*0.9,0.55],0.05,dark,g); rod([0.9,0.8+k*0.9,0.55],[-0.9,1.7+k*0.9,0.55],0.05,dark,g); }
    Bb(2.4,0.15,1.3,galv,0,4.4,0,g,0); rail(-1.1,-0.6,1.1,-0.6,4.55,yellow,g,1.0,1.1); rail(-1.1,0.6,1.1,0.6,4.55,yellow,g,1.0,1.1); worker(0,4.55,0,0,1,g); }
  // forklifts
  function forklift(x,z,rot,col){ const g = group(x,Q+0.05,z); g.rotation.y = rot; const c = paint(col);
    Bb(2.0,0.9,1.2,c,0,0.25,0,g); Bb(0.7,0.7,1.2,dark,-0.75,0.9,0,g); Bb(0.06,0.1,1.2,c,0,0,0,g,0);
    for(const dx of [-0.6,0.6]) for(const dz of [-0.55,0.55]) CZ(0.3,0.25,rubber,dx,0.3,dz,g,10);
    for(const dz of [-0.4,0.4]){ Bb(0.12,2.8,0.12,dark,1.05,0.1,dz,g,0); Bb(1.1,0.06,0.12,steel,1.65,0.12,dz,g,0); }
    Bb(0.1,0.8,0.9,dark,1.13,0.1,0,g,0);
    for(const dx of [-0.4,0.6]) for(const dz of [-0.5,0.5]) Bb(0.06,1.2,0.06,dark,dx,1.15,dz,g,0);
    Bb(1.2,0.06,1.1,dark,0.1,2.35,0,g,0); worker(0.1,0.55,0,0,0,g); return g; }
  forklift(9.0,10.5,0,0xe3b42c); forklift(-23.0,10.6,Math.PI/2,0xc23a2a);
  // pallets of stock plate and crates near the hall end
  for(const [x,z] of [[-23.2,1.0],[-23.2,-1.4],[-4.0,8.0]]){ Bb(1.2,0.15,1.2,wood,x,Q+0.08,z,undefined,0.02); Bb(1.1,0.6,1.1,i0(x),x,Q+0.23,z); }
  function i0(x){ return x<-10 ? galv : rust; }
  // portable welding machines + gas bottles + compressor trailer on the ledge
  for(const [x,z] of [[-5,-8.4],[-8.5,2.6],[-17,2.6]]){ Bb(0.8,0.8,0.6,safetyR,x,Q+0.08,z); Bb(0.3,0.1,0.3,dark,x,Q+0.88,z,undefined,0);
    C(0.12,1.3,green,x+0.6,Q+0.08,z,undefined,6); C(0.12,1.3,lineY,x+0.9,Q+0.08,z,undefined,6); }
  { const g = group(-1.2,Q+0.05,10.8); }
  // festoon cable trolleys + lights under the girders, aircraft warning lights on top
  for(let z=GZ0+1.5; z<GZ1-1; z+=1.8){ Bb(0.3,0.6,0.3,dark,GX,GB-0.6,z); }
  rod([GX,GB-0.3,GZ0+1.5],[GX,GB-0.3,GZ1-1.5],0.05,steel);
  for(const z of [GZ0+4, GZM, GZ1-4]) for(const s of [-1,1]){ Bb(0.25,0.4,0.5,dark,GX+s*1.6,GB-0.4,z); Bb(0.3,0.15,0.55,lamp,GX+s*1.6,GB-0.55,z,undefined,0); }
  for(const z of [GZ0+0.4, GZ1-0.4]) for(const s of [-1,1]){ C(0.05,0.8,steel,GX+s*1.6,GT,z,undefined,5); Bb(0.18,0.18,0.18,safetyR,GX+s*1.6,GT+0.8,z,undefined,0.02); }
  // inner walkway railing on the girders
  for(const gx of [GX-1.6, GX+1.6]){ const so = gx<GX ? 1 : -1; rail(gx+so*0.7, GZ0+5.8, gx+so*0.7, GZ1-4, GT, yellow, undefined, 1.05, 1.4); }
  // shore power pedestals and mooring rings along the quay
  for(let x=-22.5;x<=22.5;x+=5){ if(x>-3.5 && x<14.5) continue; Bb(0.5,1.0,0.4,paint(0x4e5d6a),x,Q+0.25,-9.3); Bb(0.4,0.2,0.3,lineY,x,Q+1.25,-9.3,undefined,0); }
  for(let x=-21;x<=21;x+=6) { const r = add(new THREE.TorusGeometry(0.22,0.05,5,10), dark, x, Q-0.4, -10.06); }
  // manhole covers + utility pits in the paving
  for(const [x,z] of [[0,11.6],[8,9.3],[16,11.6],[20,-2],[-8,10.2],[-20,10.4]]) C(0.45,0.04,dark,x,Q+0.05,z,undefined,10);
  // dry dock: bollards on wing walls, ballast pump houses, outer fenders, ladders
  for(const z of [DZa+0.75, DZb-0.75]) for(let x=DX0+1;x+1.2<DX1-0.4;x+=4.6){ C(0.18,0.45,dark,x+1.2,WT+0.2,z,undefined,8); }
  for(const z of [DZa+0.75, DZb-0.75]){ Bb(2.2,1.6,1.2,paint(0x8a9094),DX0+2.0,WT+0.2,z); Bb(2.4,0.15,1.3,trim,DX0+2.0,WT+1.8,z); C(0.25,0.8,trim,DX0+1.5,WT+1.95,z,undefined,8); }
  for(let x=DX0+2;x<DX1;x+=3) Bb(0.8,1.0,0.3,rubber,x,0.9,DZa-0.15);
  ladder(DX1-0.5,DZa+0.2,DD,WT+0.2,'x',yellow); ladder(DX0+0.6,DZb-0.2,DD,WT+0.2,'x',yellow);
  for(let x=DX0+3;x<DX1-1;x+=6){ Bb(0.6,0.6,0.6,lamp,x,WT+0.2,DZb-0.15,undefined,0.03); }
  // workboat moored to the dry dock end
  { const g = group(18.6,0,-11.25);
    frustum([[-2.6,-0.8],[2.0,-0.8],[2.8,0],[2.0,0.8],[-2.6,0.8]],[[-2.8,-1.1],[2.2,-1.1],[3.2,0],[2.2,1.1],[-2.8,1.1]],0,1.0,paint(0x3b5b7a),g);
    Bb(5.2,0.1,1.9,deckM,-0.2,1.0,0,g,0); Bb(1.6,1.2,1.4,tugWhite,0.4,1.1,0,g); Bb(0.06,0.5,1.2,glass,1.22,1.6,0,g,0);
    Bb(1.8,0.12,1.6,trim,0.4,2.3,0,g,0); C(0.04,1.0,steel,0.0,2.42,0,g,5);
    for(const s of [-1,1]) for(let x=-2;x<2;x+=1.3){ const t = add(new THREE.TorusGeometry(0.2,0.08,5,8), rubber, x, 0.8, s*1.15, g); }
    Bb(0.5,0.4,0.5,dark,-2.0,1.1,0,g); }
  // second railcar on the spur: a gondola with steel plate
  { const fx = -17;
    for(const bx of [-4,4]){ Bb(2.0,0.6,1.8,dark,fx+bx,Q+0.6,16.2); for(const dx of [-0.6,0.6]) for(const z of [15.48,16.92]) CZ(0.42,0.14,steel,fx+bx+dx,Q+0.84,z,undefined,10); }
    Bb(13,1.8,2.8,paint(0x5b3a2a),fx,Q+1.2,16.2); for(let x=-6;x<=6;x+=1.2) for(const z of [14.78,17.62]) Bb(0.1,1.8,0.12,paint(0x4a2e20),fx+x,Q+1.2,z,undefined,0);
    for(let i=0;i<4;i++) Bb(11,0.12,2.4,galv,fx,Q+2.6+i*0.12,16.2,undefined,0);
    for(const s of [-1,1]) Bb(0.4,0.5,0.25,dark,fx+s*6.7,Q+1.0,16.2); }
  // office: parking lamp posts, bench, bike rack, flagpole with a plain team banner
  for(const [x,z] of [[21.5,-6.6],[21.5,1.0],[21.5,8.0],[13.0,10.5]]){ C(0.08,7,galv,x,Q,z,undefined,6); Bb(1.0,0.1,0.25,galv,x+0.4,Q+7,z,undefined,0); Bb(0.5,0.18,0.35,lamp,x+0.8,Q+6.85,z,undefined,0.02); Bb(0.5,0.3,0.5,concreteD,x,Q,z); }
  { C(0.07,10,galv,23.9,Q+0.15,16.2,undefined,6); Bb(0.05,1.2,2.0,team,23.9,Q+8.6,15.15,undefined,0); add(new THREE.SphereGeometry(0.12,8,6), M(0xd4b24c), 23.9, Q+10.2, 16.2); }
  Bb(0.5,0.1,1.6,wood,24.2,Q+0.6,14.6,undefined,0.02); Bb(0.1,0.5,1.6,wood,24.45,Q+0.7,14.6,undefined,0.02); for(const dz of [-0.6,0.6]) Bb(0.5,0.45,0.1,dark,24.2,Q+0.15,14.6+dz,undefined,0);
  for(let k=0;k<5;k++) { const r = add(new THREE.TorusGeometry(0.35,0.03,4,10,Math.PI), galv, 23.1+k*0.3, Q+0.15, 18.0); r.rotation.y = Math.PI/2; }
  // hall: ground floor windows with sills, wall lamps, exhaust fans, roof skylights and ridge fall-arrest rail
  for(const [z,s] of [[HZ0,-1],[HZ1,1]]){ const zo = z + s*0.25;
    for(const x of [0.2,5.0,7.5,12.2]){ Bb(1.6,1.1,0.08,glass,x,Q+1.6,zo+s*0.02,undefined,0); Bb(1.8,0.1,0.25,cladD,x,Q+1.5,zo+s*0.08,undefined,0); Bb(1.8,0.08,0.12,trim,x,Q+2.7,zo+s*0.02,undefined,0); }
    for(let x=HX0+1.5;x<HX1;x+=3){ Bb(0.35,0.25,0.4,dark,x,EAVE-3.4,zo+s*0.15); Bb(0.3,0.1,0.3,lamp,x,EAVE-3.5,zo+s*0.3,undefined,0); }
    for(const x of [2.0,10.0]){ C(0.55,0.35,trim,x,11.0,zo+s*0.12,undefined,12).rotation.x = Math.PI/2; }
  }
  [[-1,HZ0-0.5],[1,HZ1+0.5]].forEach(([s,ze]) => { for(let x=HX0+0.9;x<HX1;x+=2.4){
    const sk = add(box(1.0,0.08,3.0,0), M(0xcfe3ea,{roughness:0.4}), x, (EAVE+RIDGE)/2+0.33+0.25*0, (ze+HZM)/2); sk.rotation.x = s<0 ? -slopeA : slopeA; } });
  for(let x=HX0;x<=HX1;x+=2) C(0.03,0.6,yellow,x,RIDGE+0.4,HZM,undefined,5);
  rod([HX0,RIDGE+1.0,HZM],[HX1,RIDGE+1.0,HZM],0.03,yellow);
  // trees and shrubs along the rear fence
  tree(-23.0,13.2,4.5); tree(10.8,18.4,4.8); tree(6.5,18.6,4.2);
  // barge with an outfitting module under the quay crane hook
  { const g = group(12,0,-17.1);
    Bb(14,1.6,5.0,paint(0x4f565b),0,0,0,g,0.08); Bb(14.1,0.3,5.1,tugRed,0,0.4,0,g,0); Bb(13.6,0.06,4.6,deckM,0,1.6,0,g,0);
    for(const x of [-6.2,6.2]) for(const z of [-2.0,2.0]) { C(0.15,0.4,dark,x,1.66,z-0.15,g,8); C(0.15,0.4,dark,x,1.66,z+0.15,g,8); }
    for(let x=-6.5;x<=6.5;x+=1.3) for(const z of [-2.45,2.45]) Bb(0.08,0.35,0.08,yellow,x,1.66,z,g,0);
    // pipe-rack module: steel frame with pipes and a deck
    const mx = -5, mz = 1.1;
    for(const dx of [-2.0,2.0]) for(const dz of [-1.2,1.2]) Bb(0.2,2.8,0.2,safetyR,mx+dx,1.66,mz+dz,g,0);
    for(const y of [1.8,3.2,4.4]){ for(const dz of [-1.2,1.2]) Bb(4.2,0.2,0.2,safetyR,mx,y,mz+dz,g,0); for(const dx of [-2.0,2.0]) Bb(0.2,0.2,2.6,safetyR,mx+dx,y,mz,g,0); }
    for(let k=0;k<4;k++){ CX(0.18,4.4,k%2?galv:lineY,mx,2.2,mz-0.9+k*0.6,g,8); CX(0.12,4.4,k%2?green:galv,mx,3.55,mz-0.9+k*0.6,g,8); }
    Bb(4.2,0.08,2.6,galv,mx,4.6,mz,g,0);
    for(const [dx,dz] of [[-2,-1.2],[2,-1.2],[-2,1.2],[2,1.2]]) rod([mx+dx,4.68,mz+dz],[-5,6.2,1.45],0.03,steel,g);
    // second block: a stack of curved shell plates on dunnage
    for(let k=0;k<3;k++){ Bb(0.3,0.3,4.2,woodD,1+k*1.8,1.66,0,g,0); }
    for(let k=0;k<4;k++) Bb(5.0,0.12,3.6,k%2?hazeD:haze,2.8,1.96+k*0.13,0,g,0);
    Bb(2.2,1.0,1.6,galv,5.8,1.66,-1.2,g); }
  // parked cars along the road (north kerb)
  [[0.8,0x6b7a8a],[5.6,0x1d2a3a]].forEach(([x,c]) => car(x,13.4,c,false));
  // pad-mounted transformers by the rear fence
  for(const x of [7.2,9.0]){ Bb(1.4,1.4,1.2,paint(0x52704a),x,Q+0.12,18.8); Bb(1.5,0.1,1.3,paint(0x44603e),x,Q+1.52,18.8,undefined,0); Bb(1.7,0.12,1.5,concreteD,x,Q,18.8,undefined,0.02); }
  for(const x of [6.2,10.0]) C(0.04,2.0,galv,x,Q,17.95,undefined,5);
  rod([6.2,Q+1.9,17.95],[10.0,Q+1.9,17.95],0.025,galv); rod([6.2,Q+1.0,17.95],[10.0,Q+1.0,17.95],0.025,galv);
  // staging along the bow block's port side
  for(let x=-15.5;x<=-7.5;x+=2){ for(const dz of [-5.4,-6.4]) C(0.05,9.2,galv,x,Q+0.08,BWZ+dz+0.6,undefined,5); }
  for(let y=Q+2.5;y<Q+10;y+=2.4){ Bb(8.4,0.08,1.0,woodD,-11.5,y,BWZ-5.3,undefined,0); rod([-15.5,y+1.0,BWZ-5.8],[-7.5,y+1.0,BWZ-5.8],0.03,galv); }
  for(let x=-15.5;x<-7.5;x+=2) rod([x,Q+0.5,BWZ-5.8],[x+2,Q+9.0,BWZ-5.8],0.03,galv);
  // office: rooftop guard rail and planters
  rail(OX0+0.3,OZ0+0.3,OX1-0.3,OZ0+0.3,OH+0.7,galv,undefined,1.0,1.8); rail(OX0+0.3,OZ1-0.3,OX1-0.3,OZ1-0.3,OH+0.7,galv,undefined,1.0,1.8);
  for(const z of [13.6,18.6]){ Bb(1.0,0.6,1.0,concreteD,OX1+1.7,Q+0.15,z); add(new THREE.IcosahedronGeometry(0.5,0), green, OX1+1.7, Q+1.05, z); }
  // submarine hull: longitudinal tile seams
  for(const a of [0.5,1.0,-0.5,-1.0]){ const m = add(box(SX1-SX0-0.4,0.04,0.1,0), subD, (SX0+SX1)/2, SY+Math.cos(a)*(SR+0.01), SZ+Math.sin(a)*(SR+0.01)); m.rotation.x = -a; }
  // ladder cages on the gantry leg ladders
  for(const z of [ZA, ZB]){ const lz = z + (z===ZA?1.0:0.75); for(let y=Q+7;y<GB-2;y+=1.2){ const r = add(new THREE.TorusGeometry(0.4,0.025,4,10,Math.PI), yellow, GX-2.7, y, lz+0.0); r.rotation.x = Math.PI/2; r.rotation.z = z===ZA? 0 : 0; } }
  // more crew on the quay, dock and ledge
  [[-23.5,Q+0.08,-5,0.3,1],[-23.8,Q+0.08,-4.4,2.4,0],[-6.5,Q+0.08,-0.5,1.0,0],[-12,Q+0.08,2.6,0.2,1],[-18,Q,10.8,2.2,1],[12.5,Q+0.05,10.0,1.0,0],
   [17.0,Q,-8.6,0.6,1],[22.5,Q+0.05,-3.0,2.6,0],[-19,DD+0.06,-13.0,1.4,0],[-7.5,DD+0.06,-17.8,3.0,1],[-3,WT+0.2,-19.0,0.4,0],[10,1.66,-15.6,1.1,1],
   [15.5,1.66,-18.0,2.1,0],[-10,KY+8.92,1.5,0.7,0]].forEach(([x,y,z,r,v]) => worker(x,y,z,r,v));
  // crates and pallets
  for(const [x,z,c,y] of [[23.2,-6.6,wood,Q],[23.2,-5.4,woodD,Q+0.05],[24.3,-6.6,woodD,Q],[-4.0,1.0,wood,Q+0.08],[-4.0,2.2,woodD,Q+0.08],[-23.5,7.5,wood,Q+0.0],[-23.5,5.0,woodD,Q+0.08]]){
    Bb(1.1,0.15,1.1,woodD,x,y,z,undefined,0.02); Bb(1.0,0.8,1.0,c,x,y+0.15,z); }
  // hall street gable: windows, canopy over truck door, wall lights, bollards
  for(const z of [-7.2,4.6,6.8]) for(const y of [Q+1.5,Q+5.5]){ Bb(0.08,1.2,1.4,glass,HX1+0.2,y,z,undefined,0); Bb(0.25,0.1,1.6,cladD,HX1+0.27,y-0.1,z,undefined,0); }
  Bb(1.6,0.2,5.2,trim,HX1+0.95,Q+4.4,-3); for(const dz of [-2.4,2.4]) rod([HX1+0.2,Q+5.6,-3+dz],[HX1+1.7,Q+4.6,-3+dz],0.04,trim);
  for(const z of [-6.0,0.2]){ Bb(0.4,0.3,0.3,dark,HX1+0.35,Q+5.0,z); Bb(0.3,0.1,0.3,lamp,HX1+0.5,Q+4.9,z,undefined,0); }
  for(const z of [-5.7,-0.3]) C(0.15,1.1,yellow,HX1+0.9,Q,z,undefined,8);
  // hall north side roll-up doors facing the road
  for(const x of [1.0,8.5]){ Bb(4.0,4.6,0.15,trim,x,Q+0.4,HZ1+0.24); Bb(3.7,4.3,0.12,cladD,x,Q+0.4,HZ1+0.3); for(let y=Q+0.8;y<Q+4.6;y+=0.5) Bb(3.7,0.06,0.16,trim,x,y,HZ1+0.32,undefined,0); }
  // roof exhaust stacks
  for(const x of [0,4,8,12]){ C(0.3,1.6,galv,x,EAVE+1.0+0.1,HZ0+4.2,undefined,8); C(0.42,0.12,trim,x,EAVE+2.65,HZ0+4.2,undefined,8); }
  // concrete jersey barriers along the quay edge by the parking
  for(let x=15.0;x<19;x+=2.1) frustum([[x-1,-9.6],[x+1,-9.6],[x+1,-9.0],[x-1,-9.0]],[[x-1,-9.4],[x+1,-9.4],[x+1,-9.2],[x-1,-9.2]],Q+0.25,Q+1.05,concreteL);
  // module hatches
  for(const [x,y] of [[-21.5,Q+0.43+3.65+3.3],[-16.3,Q+0.43+3.3],[-11,Q+0.43+3.65+3.3]]){ Bb(0.9,0.12,0.9,hazeD,x-1.0,y,5.4); C(0.35,0.12,hazeD,x+1.0,y,6.6,undefined,10); Bb(0.06,0.6,0.06,yellow,x,y,7.8,undefined,0); }
  // gantry: festoon cable reels on the sills, girder splice plates
  for(const z of [ZA, ZB]){ CZ(0.9,0.6,trim,GX+2.6,Q+4.5,z+1.3,undefined,14); Bb(0.4,0.9,0.4,trim,GX+2.6,Q+3.6,z+1.0); }
  for(const gx of [GX-1.6, GX+1.6]){ const so = gx<GX ? -1 : 1; for(const z of [GZ0+6.5, GZM, GZ1-6.5]) Bb(0.06,GT-GB-0.4,0.9,craneG,gx+so*0.86,GB+0.2,z,undefined,0); }
  // dry dock floor: spare keel blocks, air and power hoses
  for(let x=-4.5;x<=-1;x+=1.5){ Bb(0.9,0.5,1.4,woodD,x,DD+0.06,SZ); Bb(0.8,0.4,1.2,wood,x,DD+0.56,SZ); }
  rod([-5,DD+0.1,-12.6],[-12,DD+0.1,-12.6],0.07,dark); rod([-12,DD+0.1,-12.6],[-12.5,DD+1.0,SZ+SR-0.3],0.06,dark);
  // office rear wall window frames and entrance steps
  for(let f=0;f<3;f++) for(let z=OZ0+1;z<OZ1-0.5;z+=1.6) Bb(0.12,0.08,1.2,panelD,OX0-0.08,Q+1.22+f*4,z,undefined,0);
  Bb(0.4,0.15,2.4,concreteL,OX1+0.4,Q+0.15,(OZ0+OZ1)/2,undefined,0.02);
  tree(14.0,11.9,3.8); tree(19.8,11.9,3.6);
  // semi truck delivering a steel coil on the road
  { const g = group(17.5,Q+0.05,10.5);
    Bb(2.6,1.4,2.3,paint(0x2a4c7a),3.2,0.7,0,g,0.1); Bb(1.4,0.9,2.2,paint(0x2a4c7a),3.6,2.1,0,g,0.1); Bb(0.06,0.7,2.0,glass,4.52,1.6,0,g,0);
    Bb(0.06,0.6,1.8,glass,4.32,2.2,0,g,0); C(0.1,2.2,steel,2.05,1.3,-1.0,g,6); C(0.1,2.2,steel,2.05,1.3,1.0,g,6);
    Bb(7.5,0.5,2.4,dark,-2.0,1.0,0,g); Bb(1.5,0.3,2.2,steel,1.5,1.1,0,g,0);
    for(const dx of [3.6,1.8,1.0,-4.4,-5.3]) for(const s of [-1,1]) CZ(0.5,0.4,rubber,dx,0.5,s*0.95,g,10);
    const coil = add(new THREE.TorusGeometry(0.7,0.45,8,14), galv, -2.6, 2.65, 0, g); coil.rotation.y = 0;
    Bb(1.8,0.3,1.4,woodD,-2.6,1.5,0,g,0); for(const dx of [-3.3,-1.9]) rod([dx,1.6,-1.1],[dx,2.4,1.1],0.03,yellow,g); }
  // container corrugation on the street-facing sides and door ends
  for(const [cx,cc] of [[-15.5,0x2f5b8a],[-9.2,0x8a3b2a]]){ for(let x=cx-2.8;x<cx+2.9;x+=0.4) Bb(0.06,2.4,0.06,paint(cc),x,Q+0.1,19.78,undefined,0);
    for(const dz of [-0.5,0.5]) Bb(0.06,2.4,0.08,steel,cx+3.02,Q+0.1,18.62+dz,undefined,0); }
  // fire hydrants (US red with yellow caps)
  for(const [x,z] of [[3.3,12.3],[14.6,12.0],[-1.5,13.3],[23.0,-7.7]]){ C(0.17,0.7,mats.red,x,Q,z,undefined,8); C(0.21,0.1,yellow,x,Q+0.7,z,undefined,8); CX(0.08,0.55,yellow,x,Q+0.45,z,undefined,6); }
  // EV chargers at the parking head
  for(const z of [-3.2,2.4,8.0]){ Bb(0.35,1.3,0.25,paint(0x2e3a44),15.3,Q+0.05,z); Bb(0.3,0.25,0.27,team,15.3,Q+1.0,z,undefined,0); }
  // navigation buoys in the channel
  for(const [x,col] of [[22.5,0x2f7a3a],[-1.5,0xa8322a]]){ C(0.5,0.7,paint(col),x,0.2,-19.3,undefined,10); add(new THREE.ConeGeometry(0.35,0.9,8), paint(col), x, 1.35, -19.3); Bb(0.18,0.18,0.18,lamp,x,1.8,-19.3,undefined,0.02); }
  // tug: life rings, searchlight
  for(const s of [-1,1]){ const r = add(new THREE.TorusGeometry(0.3,0.08,6,10), safetyR, 8.3, 4.6, -11.95+s*1.24); }
  C(0.15,0.3,dark,8.8,5.45,-11.95,undefined,8);
  // gantry leg lights + girder end handrails
  for(const z of [ZA, ZB]) for(const s of [-1,1]){ Bb(0.4,0.3,0.4,dark,GX+s*3.0,Q+17.5,z+(z===ZA?0.85:0.6)); Bb(0.35,0.12,0.35,lamp,GX+s*3.0,Q+17.38,z+(z===ZA?0.85:0.6),undefined,0); }
  for(const z of [GZ0+0.1, GZ1-0.1]) rail(GX-2.3,z,GX+2.3,z,GT,yellow,undefined,1.05,1.15);
  // wing wall mooring winches and hose reels
  for(const x of [-14,-8]){ CX(0.35,0.9,safetyR,x,WT+0.6,DZb-0.5,undefined,10); Bb(0.3,0.5,0.5,dark,x-0.6,WT+0.2,DZb-0.5); Bb(0.3,0.5,0.5,dark,x+0.6,WT+0.2,DZb-0.5); }
  // south hall wall (water side): exhaust hoods and a pipe rack along the wall
  for(let x=0;x<13;x+=4){ Bb(1.0,0.8,0.6,trim,x+1,Q+7,HZ0-0.45); Bb(1.1,0.1,0.7,cladD,x+1,Q+7.8,HZ0-0.45,undefined,0); }
  for(let x=-1;x<14;x+=3) Bb(0.12,0.12,0.5,steel,x,Q+5.0,HZ0-0.45,undefined,0);
  for(const dz of [-0.35,-0.6]) CX(0.09,15,dz<-0.5?yellow:galv,6,Q+5.18,HZ0+dz,undefined,6);
}});
