// Barracks (camp) — modern US Army / Marine barracks compound. +X = street/gate side, +Z = right, +Y up.
registerVehicle({ id:'camp', name:'Barracks', nation:'United States', role:'Trains infantry', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const R = K.root, team = mats.team, PI = Math.PI;
  // ---------- materials ----------
  const C = {
    tan: paint(0xcdb48c), brick: paint(0xa77d58), brickD: paint(0x8b6648), trim: paint(0xe5dece),
    roof: paint(0x6b4f3d), seam: paint(0x80634d), conc: paint(0xc2bdb2), concD: paint(0xa5a096),
    asph: paint(0x3b3d3f), grass: paint(0x62803b), grassD: paint(0x527033), dirt: paint(0x8f7553),
    memb: paint(0xd9d7d1), frame: M(0x4b4037), metal: M(0x8c8f8f,{roughness:0.6}), galv: M(0xa8acac,{roughness:0.5}),
    white: M(0xedede8), yellow: M(0xe0b52a), acu: M(0xd5d1c7), grille: M(0x575959), wood: paint(0x8d6c47),
    green: paint(0x5a633c), greenD: paint(0x485031), glass: mats.glass, dark: mats.dark, tire: mats.rubber,
    leaf: paint(0x4f6d2f), leafD: paint(0x41592a), bark: paint(0x5b4733), rope: M(0xb9a77c), red: mats.red,
    canvas: paint(0x6b6a48), lamp: mats.lamp, steel: mats.steel,
    fence: M(0x9aa0a0, {transparent:true, opacity:0.22, depthWrite:false, side:THREE.DoubleSide}),
  };
  // ---------- helpers ----------
  const B = (w,h,d,mat,x,y0,z,p=R,bev=0.03) => add(box(w,h,d,bev),mat,x,y0+h/2,z,p);
  const Cy = (r,h,mat,x,y0,z,seg=10,p=R,r2) => add(cyl(r,r2===undefined?r:r2,h,seg),mat,x,y0+h/2,z,p);
  const UP = new THREE.Vector3(0,1,0), XX = new THREE.Vector3(1,0,0);
  function beam(a,b,r,mat,seg=6,p=R){
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const m = add(cyl(r,r,L,seg),mat,a[0]+D.x/2,a[1]+D.y/2,a[2]+D.z/2,p);
    m.quaternion.setFromUnitVectors(UP, D.normalize()); return m;
  }
  function bar(a,b,w,h,mat,p=R){
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const m = add(box(L,h,w,0.01),mat,a[0]+D.x/2,a[1]+D.y/2,a[2]+D.z/2,p);
    m.quaternion.setFromUnitVectors(XX, D.normalize()); return m;
  }
  // wall-face group: local +z = outward normal, local x along the wall, y up
  function face(x,z,n,p=R){ const g = group(x,0,z,p); g.rotation.y = {'+x':PI/2,'-x':-PI/2,'+z':0,'-z':PI}[n]; return g; }
  function win(g,u,y0,w,h,o={}){
    B(w+0.14,h+0.14,0.1,C.frame,u,y0-0.07,0,g,0.02);
    B(w,h,0.04,C.glass,u,y0,0.045,g,0.005);
    if(w>0.85) B(0.05,h,0.03,C.frame,u,y0,0.072,g,0);
    if(h>1.1) B(w,0.05,0.03,C.frame,u,y0+h*0.62,0.072,g,0);
    B(w+0.26,0.07,0.17,C.trim,u,y0-0.15,0.06,g,0.015);
    B(w+0.3,0.17,0.07,o.hdr||C.brick,u,y0+h+0.07,0.03,g,0.01);
    if(o.ac){ B(0.92,0.4,0.14,C.acu,u,y0-0.66,0.05,g,0.02); B(0.8,0.26,0.03,C.grille,u,y0-0.59,0.125,g,0); }
  }
  function door(g,u,y0,mat,w=0.95,h=2.15){
    B(w+0.16,h+0.08,0.1,C.frame,u,y0,0,g,0.02);
    B(w,h,0.05,mat,u,y0,0.06,g,0.01);
    B(0.05,0.05,0.1,C.metal,u+w*0.36,y0+1.0,0.1,g,0);
  }
  // stair flight from (x, y0, z0) to (x, y0+rise, z1), width across X
  function flight(x,y0,z0,z1,rise,wid,mat){
    const run = Math.abs(z1-z0), n = 10, t = run/n, r = rise/n, s = new THREE.Shape();
    s.moveTo(0,0);
    for(let i=0;i<n;i++){ s.lineTo(i*t,(i+1)*r); s.lineTo((i+1)*t,(i+1)*r); }
    s.lineTo(run, rise-0.28); s.lineTo(0,-0.28); s.lineTo(0,0);
    const g = new THREE.ExtrudeGeometry(s,{depth:wid,bevelEnabled:false}); g.translate(0,0,-wid/2);
    const m = add(g,mat,x,y0,z0); m.rotation.y = -Math.sign(z1-z0)*PI/2; return m;
  }

  // =====================================================================
  // LOT  (X -15..15, Z -20..20)
  // =====================================================================
  B(30,0.1,40,C.concD,0,0,0,R,0.02);                         // base slab, underside at y=0
  B(29.8,0.04,39.8,C.grass,0,0.1,0,R,0.01);                  // lawn (top 0.14)
  B(16.2,0.04,14.2,C.asph,6.5,0.13,12.6,R,0.01);             // parking + gate lane (X -1.6..14.9, Z 5.5..19.7)
  B(12.6,0.04,12.4,C.dirt,6.9,0.12,-13.0,R,0.01);            // PT field (X 0.6..13.2, Z -19.2..-6.8)
  B(1.4,0.08,31,C.conc,-1.9,0.12,-3.0,R,0.01);               // front sidewalk along barracks

  // =====================================================================
  // BARRACKS BLOCK  (X -13.5..-5, Z -14..6), floors at 0.4 / 3.7 / 7.0
  // =====================================================================
  const BX0 = -13.5, BX1 = -5.0, BZ0 = -14, BZ1 = 6, BZC = -4, FL = [0.4, 3.7, 7.0];
  const RX = -8.3, RTOP = 13.0, EAVE = 10.3, SL = (RTOP-EAVE)/5.8;   // roof underside y = RTOP - SL*|x-RX|
  const roofY = x => RTOP - SL*Math.abs(x-RX);
  B(11.1,0.3,20.6,C.concD,-8.15,0.1,BZC,R,0.02);              // plinth / ground-floor slab (X -13.7..-2.6)
  extrude([[BX0,0.4],[BX1,0.4],[BX1,roofY(BX1)],[RX,RTOP],[BX0,roofY(BX0)]], 20, C.tan, BZC, R, 0.04);
  // roof slab (standing seam), gable overhang 0.4
  extrude([[-14.1,EAVE],[RX,RTOP],[-2.5,EAVE],[-2.5,EAVE+0.25],[RX,RTOP+0.25],[-14.1,EAVE+0.25]], 20.8, C.roof, BZC, R, 0.03);

  // walkway slabs (floors 2 and 3) + columns
  for(const f of [FL[1],FL[2]]) B(2.25,0.28,20.4,C.conc,-3.925,f-0.28,BZC,R,0.02);
  for(const z of [-13.6,-8.8,-4,0.8,5.6]) B(0.32,roofY(-3.05)-0.4,0.32,C.tan,-3.05,0.4,z,R,0.02);

  // =====================================================================
  // STAIR TOWERS (open, X -6..-2.4) at both gable ends
  // =====================================================================
  function tower(zIn, dir){
    const zOut = zIn + dir*4.5, zM = zIn + dir*2.25;
    B(3.8,0.3,4.6,C.concD,-4.2,0.1,zM,R,0.02);
    for(const x of [-5.7,-2.7]) for(const z of [zIn+dir*0.3, zOut-dir*0.3]) B(0.6,10.0,0.6,C.brick,x,0.4,z,R,0.03);
    B(3.0,10.0,0.3,C.tan,-4.2,0.4,zOut-dir*0.15,R,0.02);      // outer end wall
    B(0.3,10.0,3.3,C.tan,-5.85,0.4,zM,R,0.02);                // back wall
    // landings
    for(const f of [FL[1],FL[2]]) B(3.1,0.25,1.1,C.conc,-4.2,f-0.25,zIn+dir*0.55,R,0.02);
    for(const f of [FL[0]+1.65,FL[1]+1.65]) B(3.1,0.25,1.1,C.conc,-4.2,f-0.25,zOut-dir*0.85,R,0.02);
    const z1 = zIn+dir*1.1, z2 = zOut-dir*1.4;
    for(const f of [FL[0],FL[1]]){
      flight(-3.45, f, z1, z2, 1.65, 1.4, C.conc);
      flight(-4.95, f+1.65, z2, z1, 1.65, 1.4, C.conc);
    }
    // roof
    B(4.3,0.25,5.2,C.trim,-4.2,10.4,zM,R,0.02);
    K.frustum([[-6.3,zM-2.55],[-2.1,zM-2.55],[-2.1,zM+2.55],[-6.3,zM+2.55]],
              [[-4.5,zM-0.7],[-3.9,zM-0.7],[-3.9,zM+0.7],[-4.5,zM+0.7]], 10.65, 12.1, C.roof);
  }
  tower(BZ0,-1); tower(BZ1,1);

  // =====================================================================
  // DINING / ADMIN WING (X -14..-3, Z 12.5..19.5), single storey
  // =====================================================================
  B(11,4.6,7,C.tan,-8.5,0.1,16,R,0.03);
  B(10.6,0.04,6.6,C.memb,-8.5,4.7,16,R,0.01);

  // =====================================================================
  // COVERED FORMATION AREA (X 0.8..9.2, Z -4.7..4.7)
  // =====================================================================
  B(8.4,0.2,9.4,C.conc,5,0.1,0,R,0.02);
  for(const x of [1.3,8.7]) for(const z of [-4.2,-1.4,1.4,4.2]) B(0.26,3.8,0.26,C.trim,x,0.3,z,R,0.02);
  extrude([[0.6,3.9],[5,4.9],[9.4,3.9],[9.4,4.1],[5,5.1],[0.6,4.1]], 9.8, C.roof, 0, R, 0.03);

  // =====================================================================
  // GATE + GUARD SHACK
  // =====================================================================
  B(3.6,0.18,2.4,C.conc,12.5,0.13,7.6,R,0.02);
  B(2.4,2.6,1.6,C.tan,12.5,0.31,7.6,R,0.03);
  B(3.0,0.25,2.2,C.trim,12.5,2.91,7.6,R,0.02);

  // =====================================================================
  // STAGE 2 — BARRACKS FEATURES
  // =====================================================================
  const bays = [...Array(8)].map((_,i) => -12.4 + 2.4*i);
  // rear facade (x = BX0, faces -X): two windows per bay per floor, PTAC under one
  const rear = face(BX0,0,'-x');
  for(const f of FL) for(const zc of bays){ if(f===FL[0] && zc===bays[3]) continue; win(rear, zc-0.55, f+0.95, 0.9, 1.4, {ac:true}); win(rear, zc+0.55, f+0.95, 0.9, 1.4, {ac:true}); }
  // pilasters + floor bands + base course on rear
  for(let i=0;i<=8;i++) B(0.4,9.9,0.07,C.brick,BZ0+0.4+2.4*i,0.4,0.02,rear,0.01);
  for(const y of [3.55,6.85]) B(20.1,0.2,0.08,C.brickD,BZC,y,0.03,rear,0.01);
  B(20.1,0.9,0.1,C.brickD,BZC,0.4,0.03,rear,0.01);
  // segmented team band near the eave on the rear wall
  for(const zc of bays) B(2.0,0.32,0.06,team,zc,9.55,0.06,rear,0.01);
  // front facade under walkway (x = BX1, faces +X): door + window per bay
  const front = face(BX1,0,'+x');
  for(const f of FL) for(const zc of bays){
    door(front, -(zc-0.45), f, C.brickD);
    B(0.22,0.14,0.04,C.white,-(zc-0.45),f+2.3,0.06,front,0);          // room number plate
    win(front, -(zc+0.55), f+0.95, 0.95, 1.3, {ac:true});
    B(0.18,0.18,0.08,C.lamp,-(zc+0.05),f+2.35,0.04,front,0.01);      // porch light
  }
  for(const y of [3.55,6.85]) B(20.1,0.2,0.08,C.brickD,-BZC,y,0.03,front,0.01);
  B(20.1,0.9,0.1,C.brickD,-BZC,0.4,0.03,front,0.01);
  // gable ends: windows + base
  for(const [zg,n] of [[BZ0,'-z'],[BZ1,'+z']]){
    const g = face(0,zg,n), sg = n==='-z' ? -1 : 1;      // local u = sg*x
    for(const f of FL) for(const x of [-12.2,-10.1,-8.0]) win(g, sg*x, f+0.95, 0.9, 1.4, {ac: x===-10.1});
    win(g, sg*-8.3, 10.4, 1.0, 0.8);                                  // attic louvre
    B(8.6,0.9,0.1,C.brickD,sg*-9.25,0.4,0.03,g,0.01);
    for(const y of [3.55,6.85]) B(8.6,0.2,0.08,C.brickD,sg*-9.25,y,0.03,g,0.01);
  }
  // walkway railings (floors 2 and 3)
  for(const f of [FL[1],FL[2]]){
    B(0.08,0.06,20.2,C.frame,-2.84,f+1.02,BZC,R,0.01);
    B(0.06,0.05,20.2,C.frame,-2.84,f+0.12,BZC,R,0.01);
    for(let z=-14.0; z<=6.01; z+=1.2) B(0.07,1.02,0.07,C.frame,-2.84,f,z,R,0.01);
    for(let z=-13.9; z<=5.95; z+=0.2) B(0.025,0.85,0.025,C.frame,-2.84,f+0.17,z,R,0);
    B(0.08,0.32,20.4,C.concD,-2.82,f-0.32,BZC,R,0.01);               // slab edge band
    for(const zc of bays) B(1.9,0.18,0.05,team,-2.78,f-0.27,zc,R,0.01).rotation.y = PI/2;
  }
  // column bases + caps
  for(const z of [-13.6,-8.8,-4,0.8,5.6]){ B(0.46,0.5,0.46,C.brickD,-3.05,0.4,z,R,0.02); B(0.44,0.18,0.44,C.trim,-3.05,roofY(-3.05)-0.2,z,R,0.02); }
  // roof: standing seams, ridge cap, fascia with team segments, gutters, downpipes
  const ang = Math.atan2(RTOP-EAVE, 5.8), sLen = 5.8/Math.cos(ang);
  for(let z=BZC-10.2; z<=BZC+10.21; z+=0.45){
    for(const sd of [-1,1]){
      const s = add(box(sLen-0.1,0.06,0.05,0.01), C.seam, RX+sd*2.9, (RTOP+EAVE)/2+0.28, z);
      s.rotation.z = -sd*ang;
    }
  }
  B(0.55,0.14,20.8,C.seam,RX,RTOP+0.18,BZC,R,0.02);
  for(const sd of [-1,1]){
    const xe = RX+sd*5.82;
    B(0.06,0.34,20.8,C.trim,xe+sd*0.02,EAVE-0.06,BZC,R,0.01);
    for(let i=0;i<8;i++) B(0.04,0.2,2.2,team,xe+sd*0.06,EAVE+0.04,BZC-8.75+i*2.5,R,0.005);
    B(0.16,0.14,20.8,C.trim,xe+sd*0.12,EAVE-0.12,BZC,R,0.02);       // gutter
    // team band on each roof slope, segmented along the ridge
    for(let i=0;i<5;i++){
      const st = add(box(0.9,0.04,3.4,0.01), team, RX+sd*1.6, RTOP-1.6*Math.tan(ang)+0.33, BZC-8+i*4);
      st.rotation.z = -sd*ang;
    }
  }
  for(const z of [-13.6,-6.4,0.8,5.6]){ Cy(0.06,9.5,C.trim,-13.64,0.4,z,8); beam([-13.64,9.85,z],[-14.22,EAVE-0.05,z],0.06,C.trim,8); Cy(0.09,0.1,C.trim,-13.64,0.4,z,8); }
  // roof vents
  for(const z of [-11,-6,-1,4]) Cy(0.08,0.5,C.dark,-12.0,roofY(-12.0)+0.1,z,8);
  for(const z of [-10,-2,6.0-4]) B(0.6,0.35,0.6,C.seam,-4.4,roofY(-4.4)+0.15,z,R,0.03);

  // ---------- stair tower details ----------
  function towerDetail(zIn, dir){
    const zOut = zIn + dir*4.5, zM = zIn + dir*2.25, z1 = zIn+dir*1.1, z2 = zOut-dir*1.4;
    // flight rails
    for(const f of [FL[0],FL[1]]){
      for(const [xe,za,zb,ya] of [[-2.72,z1,z2,f],[-4.2,z2,z1,f+1.65]]){
        bar([xe,ya+1.0,za],[xe,ya+2.65,zb],0.06,0.06,C.frame);
        for(const k of [0.08,0.36,0.64,0.92]) B(0.05,1.0,0.05,C.frame,xe,ya+1.65*k,za+(zb-za)*k,R,0);
      }
      bar([-5.62,f+2.65,z2],[-5.62,f+4.3,z1],0.06,0.06,C.frame);       // wall handrail
    }
    // landing guards on the open front side
    for(const f of [FL[1],FL[2]]){ B(0.06,0.06,0.55,C.frame,-2.55,f+1.0,zIn+dir*0.85); B(0.05,1.0,0.05,C.frame,-2.55,f,zIn+dir*1.08,R,0); }
    for(const f of [FL[0]+1.65,FL[1]+1.65]){ B(0.06,0.06,0.85,C.frame,-2.55,f+1.0,zOut-dir*1.02); B(0.05,1.0,0.05,C.frame,-2.55,f,zOut-dir*1.42,R,0); }
    // top-floor guard across the open stair well
    B(0.06,0.06,2.0,C.frame,-3.45,FL[2]+1.0,(z1+z2)/2); B(0.05,1.0,0.05,C.frame,-3.45,FL[2],z1+dir*0.05,R,0);
    // outer end wall: tall slot windows + vent
    const g = face(0, zOut, dir<0?'-z':'+z'), sg = dir<0 ? -1 : 1;
    for(const y of [1.6,4.9,8.2]) win(g, sg*-4.2, y, 0.7, 1.5, {hdr:C.brickD});
    // roof fascia team band on all four sides + piers caps
    B(0.06,0.3,5.0,team,-2.03,10.37,zM); B(0.06,0.3,5.0,team,-6.37,10.37,zM);
    B(4.2,0.3,0.06,team,-4.2,10.37,zM-2.63); B(4.2,0.3,0.06,team,-4.2,10.37,zM+2.63);
    for(const x of [-5.7,-2.7]) for(const z of [zIn+dir*0.3, zOut-dir*0.3]) B(0.72,0.25,0.72,C.trim,x,10.15,z,R,0.02);
    // stair light + exit sign over the walkway entry
    B(0.36,0.16,0.08,C.red,-3.9,FL[2]-0.28-0.16,zIn+dir*0.1,R,0.01);
    B(0.36,0.16,0.08,C.red,-3.9,FL[1]-0.28-0.16,zIn+dir*0.1,R,0.01);
    Cy(0.03,0.6,C.dark,-4.2,12.05,zM,6);                              // roof vent finial
  }
  towerDetail(BZ0,-1); towerDetail(BZ1,1);

  // =====================================================================
  // DINING / ADMIN WING DETAILS
  // =====================================================================
  {
    const DX0=-14, DX1=-3, DZ0=12.5, DZ1=19.5;
    // parapet + coping
    for(const [w,d,x,z] of [[11,0.25,-8.5,DZ0+0.125],[11,0.25,-8.5,DZ1-0.125],[0.25,6.5,DX0+0.125,16],[0.25,6.5,DX1-0.125,16]]){
      B(w,0.6,d,C.tan,x,4.7,z,R,0.02); B(w+0.1,0.1,d+0.12,C.trim,x,5.3,z,R,0.02);
    }
    B(11.06,0.6,7.06,C.brickD,-8.5,0.1,16,R,0.02);                      // brick base course
    const fr = face(DX1,0,'+x');                                          // front (u = -z)
    for(const y of [4.1]) for(const z of [13.4,14.6,15.6,16.4,17.4,18.6]) B(0.95,0.32,0.06,team,-z,y,0.03,fr,0.01);
    for(const z of [13.6,14.8,17.2,18.4]) win(fr,-z,1.1,1.0,1.9);
    door(fr,-15.55,0.1,C.glass,0.9,2.3); door(fr,-16.45,0.1,C.glass,0.9,2.3);
    // entrance canopy on posts
    B(1.6,0.2,3.0,C.trim,-2.2,2.9,16,R,0.02);
    B(0.06,0.22,3.0,team,-1.42,2.89,16,R,0.01);
    for(const z of [14.7,17.3]) B(0.14,2.8,0.14,C.frame,-1.55,0.14,z,R,0.01);
    B(1.4,0.08,2.6,C.conc,-2.3,0.12,16,R,0.01);                         // entry stoop
    B(2.6,0.6,0.08,team,-8.5,3.1,DZ0-0.04,R,0.01);                       // wing sign panel (side)
    B(2.2,0.2,0.04,C.white,-8.5,3.3,DZ0-0.09,R,0);
    const sd = face(0,DZ0,'-z');                                          // side toward barracks (u = -x)
    for(const x of [-12.8,-10.8,-6.2,-4.4]) win(sd,-x,1.1,1.0,1.6);
    for(const x of [-13.4,-11.6,-9.8,-8.0,-6.2,-4.4]) B(1.1,0.32,0.06,team,-x,4.1,0.03,sd,0.01);
    const sd2 = face(0,DZ1,'+z');                                         // fence side (u = x)
    for(const x of [-12.8,-10.8,-8.5,-6.2,-4.4]) win(sd2,x,1.1,1.0,1.6);
    for(const x of [-13.4,-11.6,-9.8,-8.0,-6.2,-4.4]) B(1.1,0.32,0.06,team,x,4.1,0.03,sd2,0.01);
    const bk = face(DX0,0,'-x');                                          // kitchen side (u = z)
    door(bk,14.2,0.1,C.metal,1.0,2.2); door(bk,17.8,0.1,C.metal,1.6,2.2);
    for(const z of [15.5,16.6]) { B(0.8,0.8,0.12,C.grille,z,2.6,0.05,bk,0.02); }
    // rooftop: package HVAC units, exhaust fans, hatch, vents
    for(const [x,z] of [[-11.5,14.5],[-8.5,17.6],[-5.6,14.6]]){
      B(2.4,0.15,1.4,C.dark,x,4.72,z,R,0.02);
      B(2.2,1.0,1.2,C.acu,x,4.86,z,R,0.04);
      Cy(0.42,0.08,C.grille,x+0.5,5.86,z,12); Cy(0.12,0.12,C.dark,x+0.5,5.9,z,8);
      for(const sx of [-1,1]) B(0.03,0.6,0.9,C.grille,x+sx*1.11,5.05,z,R,0);
      for(let i=0;i<5;i++) B(0.12,0.5,0.02,C.grille,x-0.8+i*0.2,5.06,z+0.61,R,0);
    }
    for(const [x,z] of [[-9.8,14.0],[-12.6,18.2]]){ B(0.7,0.4,0.7,C.dark,x,4.72,z,R,0.03); Cy(0.45,0.15,C.metal,x,5.12,z,10,R,0.3); Cy(0.12,0.3,C.metal,x,5.0,z,8); }
    B(0.9,0.35,0.9,C.concD,-4.6,4.72,18.6,R,0.03);                     // roof hatch
    for(const [x,z] of [[-6.8,13.4],[-7.4,18.8],[-13.2,13.5]]) Cy(0.06,0.5,C.dark,x,4.72,z,6);
    B(1.4,0.5,0.06,C.metal,-13.95,1.0,18.9,R,0.01);                      // electrical panel
    // covered walkway tower -> wing
    B(1.8,0.18,2.4,C.trim,-3.8,3.0,11.5,R,0.02);
    B(0.05,0.2,2.4,team,-2.88,2.99,11.5,R,0.01);
    for(const z of [10.6,12.4]) B(0.14,2.86,0.14,C.frame,-3.0,0.14,z,R,0.01);
    B(1.8,0.08,2.4,C.conc,-3.8,0.12,11.5,R,0.01);
  }

  // =====================================================================
  // FORMATION AREA DETAILS
  // =====================================================================
  {
    const a2 = Math.atan2(1,4.4), L2 = 4.4/Math.cos(a2);
    for(let z=-4.7; z<=4.71; z+=0.47) for(const sd of [-1,1]){
      const s = add(box(L2-0.08,0.05,0.045,0.01), C.seam, 5+sd*2.2, 4.4+0.22, z); s.rotation.z = -sd*a2;
    }
    B(0.4,0.1,9.8,C.seam,5,5.06,0,R,0.02);
    for(const x of [0.56,9.44]){
      B(0.05,0.26,9.8,C.trim,x,3.86,0,R,0.01);
      for(let i=0;i<4;i++) B(0.04,0.18,2.2,team,x+(x<5?-0.03:0.03),3.9,-3.6+i*2.4,R,0.005);
    }
    for(const x of [1.3,8.7]) B(0.24,0.3,9.6,C.trim,x,3.82,0,R,0.02);
    for(const z of [-4.2,-1.4,1.4,4.2]) B(7.7,0.18,0.12,C.trim,5,3.96,z,R,0.01);   // tie beams
    for(const z of [-2.8,0,2.8]) { B(0.5,0.08,0.3,C.lamp,5,4.7,z,R,0.01); Cy(0.02,0.25,C.dark,5,4.75,z,4); }
    for(const x of [1.3,8.7]) for(const z of [-4.2,-1.4,1.4,4.2]) B(0.36,0.3,0.36,C.concD,x,0.3,z,R,0.02);
    // painted formation lines (squad markers)
    for(const z of [-3,-1,1,3]) B(5.2,0.01,0.08,C.white,4.8,0.3,z,R,0);
    for(const x of [2.6,4.0,5.4,6.8]) B(0.3,0.01,0.3,C.yellow,x,0.3,-4.0,R,0);
    // benches at the back edge
    for(const z of [-3.2,-0.6,2.0]){
      B(0.45,0.06,1.6,C.wood,1.75,0.72,z+0.4,R,0.01);
      for(const dz of [-0.6,0.6]) B(0.4,0.42,0.08,C.dark,1.75,0.3,z+0.4+dz,R,0);
    }
    // reviewing stand / podium
    B(1.2,0.3,2.2,C.concD,8.3,0.3,0,R,0.02);
    B(0.5,1.1,0.6,C.wood,8.5,0.6,0,R,0.02);
    B(0.5,0.3,0.04,team,8.5,1.25,0.32,R,0.005);
  }

  // =====================================================================
  // PT FIELD + OBSTACLE COURSE
  // =====================================================================
  {
    const G0 = 0.16;
    // pull-up / chin-up rig
    const px = [1.8,3.4,5.0,6.6];
    for(const x of px){ Cy(0.2,0.08,C.conc,x,G0,-8.2,8); Cy(0.055,2.6,C.galv,x,G0,-8.2,8); }
    for(let i=0;i<3;i++) beam([px[i],G0+2.45-0.25*i,-8.2],[px[i+1],G0+2.45-0.25*i,-8.2],0.025,C.galv,6);
    // dip bars
    for(const z of [-8.45,-7.95]){ beam([8.2,G0+1.2,z],[9.8,G0+1.2,z],0.03,C.galv,6); for(const x of [8.3,9.7]) Cy(0.04,1.2,C.galv,x,G0,z,6); }
    // climbing wall
    B(0.2,2.2,2.4,C.wood,4.5,G0,-12.2,R,0.02);
    for(const z of [-13.45,-10.95]) B(0.22,2.6,0.2,C.bark,4.5,G0,z,R,0.02);
    for(let i=1;i<5;i++) for(const sd of [-1,1]) B(0.03,0.04,2.4,C.bark,4.5+sd*0.11,G0+i*0.44,-12.2,R,0);
    for(const z of [-12.9,-11.5]) bar([4.6,G0+1.9,z],[5.9,G0+0.02,z],0.12,0.12,C.bark);
    B(0.4,0.12,2.4,C.bark,3.9,G0+0.4,-12.2,R,0.01);                      // step log
    for(const z of [-13.0,-11.4]) B(0.1,0.4,0.1,C.bark,3.9,G0,z,R,0);
    // rope climb A-frame
    for(const z of [-13.6,-10.8]){ beam([8.3,G0,z],[9.5,G0+5.5,z],0.09,C.bark,6); beam([10.7,G0,z],[9.5,G0+5.5,z],0.09,C.bark,6); beam([8.75,G0+2,z],[10.25,G0+2,z],0.06,C.bark,6); }
    beam([9.5,G0+5.55,-13.75],[9.5,G0+5.55,-10.65],0.11,C.bark,8);
    for(const z of [-12.8,-12.2,-11.6]){ beam([9.5,G0+5.45,z],[9.5,G0+0.35,z],0.025,C.rope,5); Cy(0.05,0.12,C.rope,9.5,G0+0.35,z,6); Cy(0.06,0.04,C.metal,9.5,G0+5.42,z,6); }
    B(2.2,0.06,3.0,C.dirt,9.5,G0-0.03,-12.2,R,0.01);
    // low-crawl frame (posts + wire net over sand)
    B(6.2,0.05,2.4,paint(0xc2ab7c),4.8,G0-0.03,-16.5,R,0.01);
    const cx = [1.9,3.4,4.9,6.4,7.7];
    for(const x of cx) for(const z of [-17.5,-15.5]) Cy(0.05,0.65,C.bark,x,G0,z,6);
    for(const z of [-17.5,-15.5]) beam([1.9,G0+0.6,z],[7.7,G0+0.6,z],0.015,C.galv,4);
    for(const x of cx) beam([x,G0+0.6,-17.5],[x,G0+0.6,-15.5],0.015,C.galv,4);
    for(let i=0;i<4;i++) beam([cx[i],G0+0.6,-17.5],[cx[i+1],G0+0.6,-15.5],0.012,C.galv,4);
    // horizontal ladder (monkey bars)
    for(const z of [-16.9,-16.1]){ beam([9.2,G0+2.2,z],[12.6,G0+2.2,z],0.035,C.galv,6); for(const x of [9.2,12.6]) Cy(0.05,2.2,C.galv,x,G0,z,6); }
    for(let x=9.5; x<12.5; x+=0.34) beam([x,G0+2.2,-16.9],[x,G0+2.2,-16.1],0.02,C.galv,5);
    // tyre run
    for(let i=0;i<5;i++) for(const z of [-10.6,-9.85]){
      const t = add(new THREE.TorusGeometry(0.3,0.11,5,10), C.tire, 10.3+i*0.65, G0+0.1, z+(i%2)*0.12); t.rotation.x = PI/2;
    }
    // balance beams
    for(const [x,z] of [[2.5,-14.2],[5.5,-14.6]]){ beam([x-1.4,G0+0.55,z],[x+1.4,G0+0.55,z],0.1,C.bark,6); for(const dx of [-1.2,1.2]) Cy(0.08,0.5,C.bark,x+dx,G0,z,6); }
    // field edge timbers
    B(12.6,0.12,0.12,C.bark,6.9,0.12,-6.85,R,0.01); B(0.12,0.12,12.4,C.bark,0.65,0.12,-13,R,0.01); B(0.12,0.12,12.4,C.bark,13.15,0.12,-13,R,0.01);
  }

  // =====================================================================
  // GATE, GUARD SHACK, FLAGPOLE, SIGN
  // =====================================================================
  {
    const SX=12.5, SZ=7.6, y0=0.31;
    const fx = face(SX+1.2,SZ,'+x'), bx = face(SX-1.2,SZ,'-x'), lz = face(SX,SZ+0.8,'+z'), rz = face(SX,SZ-0.8,'-z');
    win(fx,0,y0+1.0,1.0,1.1); win(bx,0,y0+1.0,1.0,1.1);
    win(lz,-0.5,y0+1.0,0.8,1.1); door(lz,0.55,y0,C.frame,0.8,2.1);
    win(rz,0.3,y0+1.0,1.1,1.1);
    B(0.7,0.4,0.18,C.acu,-0.75,y0+1.2,0.05,rz,0.02);                     // through-wall AC
    B(2.44,0.35,1.64,C.brickD,SX,y0,SZ,R,0.02);
    B(3.06,0.26,0.06,team,SX,2.9,SZ+1.13,R,0.005); B(3.06,0.26,0.06,team,SX,2.9,SZ-1.13,R,0.005);
    B(0.06,0.26,2.26,team,SX+1.53,2.9,SZ,R,0.005); B(0.06,0.26,2.26,team,SX-1.53,2.9,SZ,R,0.005);
    B(0.3,0.25,0.3,C.lamp,SX+1.3,2.66,SZ+0.9,R,0.02);                    // gate floodlight
    Cy(0.18,0.35,C.red,SX,3.16,SZ,8); Cy(0.05,0.9,C.dark,SX-0.8,3.16,SZ-0.6,6);   // beacon + antenna
    for(const [x,z] of [[10.9,6.6],[14.1,6.6],[10.9,8.6],[14.1,8.6],[14.3,7.6]]){ Cy(0.11,1.0,C.yellow,x,0.31,z,8); Cy(0.12,0.06,C.dark,x,1.31,z,8); }
    // barrier arm (red/white) across the inbound lane
    B(0.4,1.05,0.4,C.yellow,13.6,0.31,9.0,R,0.03);
    B(0.5,0.3,0.3,C.dark,13.6,1.36,9.0,R,0.02);
    for(let i=0;i<7;i++) B(0.12,0.12,0.95,i%2?C.red:C.white,13.6,1.45,9.65+i*0.95,R,0.01);
    B(0.12,0.9,0.12,C.yellow,13.6,0.17,16.0,R,0.01); B(0.25,0.1,0.25,C.yellow,13.6,1.02,16.0,R,0.01);
    // speed bump + stop line + lane arrows
    B(0.5,0.08,6.8,C.yellow,11.0,0.15,12.5,R,0.02);
    B(0.25,0.01,3.2,C.white,12.6,0.17,11.0,R,0);
    for(const z of [11.0,14.2]){ B(1.6,0.01,0.18,C.white,7.5,0.17,z,R,0); }
    // jersey barriers (serpentine) along the lane edge
    for(const [x,z] of [[9.6,16.1],[7.2,8.9],[4.6,16.1]]){
      const g = group(x,0.17,z);
      extrude([[-1.5,0],[1.5,0],[1.5,0.2],[1.45,0.25],[1.45,0.8],[-1.45,0.8],[-1.45,0.25],[-1.5,0.2]],0.24,C.conc,0,g,0.02);
      B(3.0,0.2,0.6,C.conc,0,0,0,g,0.03);
    }
    // gate posts at the fence opening
    for(const z of [9.0,16.0]){ Cy(0.1,2.6,C.galv,14.72,0.14,z,8); Cy(0.12,0.08,C.galv,14.72,2.74,z,8); }
    // stop sign
    Cy(0.035,2.2,C.galv,14.2,0.17,9.3,6);
    const st = add(new THREE.CylinderGeometry(0.33,0.33,0.04,8), C.red, 14.2,2.2,9.3); st.rotation.z = PI/2; st.rotation.x = PI/8;
    // flagpole with plain team banner
    Cy(1.1,0.15,C.conc,12,0.12,0,16); Cy(0.6,0.12,C.concD,12,0.27,0,12);
    Cy(0.06,11.6,C.galv,12,0.39,0,10,R,0.09);
    add(new THREE.SphereGeometry(0.12,8,6),C.brass,12,12.05,0);
    B(2.1,1.3,0.03,team,13.08,10.45,0,R,0.005);
    for(const y of [10.55,11.6]) B(0.1,0.06,0.06,C.galv,12.06,y,0,R,0);
    for(const [x,z] of [[11.2,-0.9],[12.8,0.9],[12.9,-0.9],[11.1,0.9]]) add(new THREE.DodecahedronGeometry(0.38,0),C.leafD,x,0.42,z);
    for(const a of [0,PI/2,PI,1.5*PI]) B(0.2,0.12,0.2,C.lamp,12+Math.cos(a)*0.9,0.27,Math.sin(a)*0.9,R,0.02);  // uplights
    // monument sign (brick base + team panel, blank lettering)
    B(3.2,0.5,0.7,C.brickD,12.4,0.14,-4.4,R,0.03);
    B(2.8,1.0,0.3,team,12.4,0.64,-4.4,R,0.02);
    B(3.2,0.12,0.5,C.trim,12.4,1.64,-4.4,R,0.02);
    for(const z of [-4.56,-4.24]) for(const y of [0.86,1.16]) B(2.0,0.14,0.02,C.white,12.4,y,z+(z<-4.4?-0.0:0),R,0).position.z = z<-4.4 ? -4.565 : -4.235;
    for(const x of [11.0,13.8]) add(new THREE.DodecahedronGeometry(0.35,0),C.leaf,x-0.1,0.4,-4.4);
  }

  // =====================================================================
  // PARKING: lines, kerbs, vehicles
  // =====================================================================
  {
    for(const z of [6.6,9.4,12.2,15.0]) B(4.6,0.01,0.1,C.white,1.3,0.17,z,R,0);
    for(const z of [8.0,10.8,13.6]) B(0.2,0.14,1.6,C.concD,-1.25,0.17,z,R,0.02);    // wheel stops
    B(0.15,0.15,14.2,C.conc,-1.6,0.12,12.6,R,0.02);                               // kerb at lawn
    B(16.2,0.15,0.15,C.conc,6.5,0.12,5.5,R,0.02);
    // ---- M1151-style Humvee ----
    function hmmwv(x,z,ry){
      const g = group(x,0.17,z); g.rotation.y = ry;
      for(const wx of [1.6,-1.6]) for(const wz of [-0.9,0.9]){
        add(cyl(0.46,0.46,0.34,12), C.tire, wx,0.46,wz,g).rotation.x = PI/2;
        add(cyl(0.24,0.24,0.37,8), C.greenD, wx,0.46,wz+Math.sign(wz)*0.01,g).rotation.x = PI/2;
      }
      B(4.9,0.45,1.7,C.greenD,0,0.45,0,g,0.04);
      B(4.6,0.32,2.18,C.green,0,0.88,0,g,0.05);
      extrude([[0.5,1.18],[2.25,1.18],[2.3,1.4],[0.5,1.56]],2.04,C.green,0,g,0.03);
      extrude([[-1.0,1.18],[0.5,1.18],[0.5,1.56],[0.3,2.0],[-1.0,2.0]],2.06,C.green,0,g,0.03);
      B(1.4,0.82,2.06,C.green,-1.68,1.18,0,g,0.04);
      for(const zs of [-0.47,0.47]){ const w = B(0.04,0.42,0.82,C.glass,0.41,1.56,zs,g,0.005); w.rotation.z = Math.atan2(0.2,0.44); }
      for(const xs of [-0.62,0.08]) for(const zs of [-1.04,1.04]) B(0.56,0.36,0.03,C.glass,xs,1.6,zs,g,0.005);
      for(const xs of [-0.98,-0.28,0.48]) for(const zs of [-1.04,1.04]) B(0.03,0.7,0.03,C.dark,xs,1.2,zs,g,0);
      B(0.06,0.42,1.4,C.dark,2.3,0.84,0,g,0.01);
      for(const zs of [-0.66,0.66]) B(0.05,0.14,0.22,C.lamp,2.31,1.08,zs,g,0.01);
      B(0.2,0.22,2.1,C.greenD,2.4,0.56,0,g,0.03);
      for(const zs of [-0.75,0.75]) B(0.05,0.12,0.16,C.red,-2.4,1.25,zs,g,0.01);
      B(0.04,0.5,0.9,C.glass,-2.39,1.4,0,g,0.005);
      Cy(0.5,0.14,C.greenD,-0.35,2.0,0,12,g);
      B(0.08,0.55,1.0,C.green,0.12,2.12,0,g,0.02); B(0.03,0.2,0.3,C.glass,0.17,2.36,0,g,0);
      for(const zs of [-0.52,0.52]) B(0.62,0.5,0.06,C.green,-0.16,2.12,zs,g,0.02);
      B(0.45,0.16,0.16,C.dark,-0.1,2.3,0,g,0.01);
      beam([0.1,2.38,0],[1.15,2.38,0],0.03,C.dark,6,g);
      for(const zs of [-1.12,1.12]){ B(0.06,0.06,0.18,C.dark,0.46,1.55,zs*0.95,g,0); B(0.04,0.22,0.14,C.dark,0.46,1.48,zs*1.04,g,0.01); }
      Cy(0.05,0.1,C.dark,-2.1,2.0,0.8,6,g); beam([-2.1,2.08,0.8],[-2.3,3.6,0.8],0.012,C.dark,4,g);
      B(0.16,0.36,0.26,C.greenD,-2.45,1.3,-0.6,g,0.02);
      B(0.6,0.03,1.4,C.greenD,1.4,1.5,0,g,0.01);                              // hood bulge/vent
    }
    hmmwv(1.3,8.0,0); hmmwv(1.3,10.8,0); hmmwv(1.3,13.6,0);
    // ---- FMTV-style 7-ton cargo truck ----
    {
      const g = group(6.0,0.17,17.7);
      for(const wx of [2.6,-1.3,-2.8]) for(const wz of [-1.02,1.02]){
        add(cyl(0.58,0.58,0.42,12), C.tire, wx,0.58,wz,g).rotation.x = PI/2;
        add(cyl(0.3,0.3,0.45,8), C.greenD, wx,0.58,wz+Math.sign(wz)*0.01,g).rotation.x = PI/2;
      }
      for(const zs of [-0.45,0.45]) B(7.9,0.3,0.25,C.dark,-0.05,0.8,zs,g,0.02);
      B(0.18,0.35,2.45,C.greenD,-3.9,1.0,0,g,0.02);
      B(0.25,0.3,2.45,C.greenD,3.95,0.65,0,g,0.03);
      B(1.95,1.9,2.4,C.green,2.95,1.15,0,g,0.05);
      for(const zs of [-0.55,0.55]) B(0.04,0.7,1.0,C.glass,3.93,2.1,zs,g,0.005);
      B(0.05,0.65,1.5,C.dark,3.93,1.3,0,g,0.01);
      for(const zs of [-1.0,1.0]) B(0.06,0.18,0.25,C.lamp,4.08,0.7,zs,g,0.01);
      for(const zs of [-1.21,1.21]){ B(0.8,0.6,0.04,C.glass,2.95,2.15,zs,g,0.005); B(0.04,1.4,0.03,C.dark,2.45,1.3,zs,g,0); }
      B(1.4,0.12,0.5,C.greenD,2.6,1.2,1.0,g,0.02); B(1.4,0.12,0.5,C.greenD,2.6,1.2,-1.0,g,0.02);
      Cy(0.35,0.1,C.greenD,2.6,3.05,0.4,10,g);
      for(const zs of [-1.3,1.3]){ bar([3.6,2.4,zs*0.9],[3.85,2.4,zs*1.1],0.04,0.04,C.dark,g); B(0.05,0.45,0.22,C.dark,3.85,2.15,zs*1.12,g,0.01); }
      Cy(0.12,1.3,C.dark,1.85,2.0,1.05,8,g); Cy(0.16,0.12,C.dark,1.85,3.3,1.05,8,g);
      Cy(0.07,1.6,C.dark,1.85,1.5,-1.08,6,g);
      B(1.0,0.5,0.55,C.greenD,0.9,0.7,0.85,g,0.03); B(0.8,0.5,0.55,C.greenD,0.9,0.7,-0.85,g,0.03);
      B(5.7,0.15,2.45,C.greenD,-1.1,1.35,0,g,0.02);
      for(const zs of [-1.19,1.19]) B(5.7,0.6,0.08,C.green,-1.1,1.5,zs,g,0.02);
      B(0.08,0.6,2.45,C.green,1.71,1.5,0,g,0.02); B(0.08,0.6,2.45,C.green,-3.91,1.5,0,g,0.02);
      B(5.6,1.0,2.4,C.canvas,-1.1,2.1,0,g,0.08);
      for(let i=0;i<5;i++) B(0.1,1.06,2.46,C.greenD,-3.6+i*1.25,2.08,0,g,0.02);
      for(const zs of [-1.02,1.02]){ B(0.04,0.4,0.5,C.dark,-3.45,0.3,zs,g,0); B(0.05,0.12,0.16,C.red,-4.01,1.1,zs*0.8,g,0.01); }
      B(0.6,0.3,0.3,C.greenD,-3.85,0.75,0,g,0.02);                              // pintle hitch
    }
  }

  // =====================================================================
  // PERIMETER FENCE (chain link + barbed-wire outriggers)
  // =====================================================================
  {
    const FX = 14.72, FZ = 19.72;
    const runs = [[FX,-FZ,FX,9.0,1,0],[FX,16.0,FX,FZ,1,0],[-FX,-FZ,-FX,FZ,-1,0],[-FX,-FZ,FX,-FZ,0,-1],[-FX,FZ,FX,FZ,0,1]];
    for(const [x0,z0,x1,z1,ox,oz] of runs){
      const L = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(L/2.6));
      for(let i=0;i<=n;i++){
        const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n;
        Cy(0.045,2.2,C.galv,x,0.12,z,6);
        bar([x,2.28,z],[x+ox*0.22,2.78,z+oz*0.22],0.04,0.04,C.galv);
      }
      for(let i=0;i<n;i++){
        const xa = x0+(x1-x0)*i/n, za = z0+(z1-z0)*i/n, xb = x0+(x1-x0)*(i+1)/n, zb = z0+(z1-z0)*(i+1)/n;
        const p = add(new THREE.BoxGeometry(ox? 0.02 : Math.abs(xb-xa), 2.0, ox? Math.abs(zb-za) : 0.02), C.fence, (xa+xb)/2, 1.17, (za+zb)/2);
      }
      beam([x0,2.25,z0],[x1,2.25,z1],0.03,C.galv,5);
      beam([x0,0.2,z0],[x1,0.2,z1],0.012,C.galv,4);
      for(const k of [0.07,0.14,0.21]) beam([x0+ox*k,2.28+k*2,z0+oz*k],[x1+ox*k,2.28+k*2,z1+oz*k],0.012,C.dark,4);
    }
  }

  // =====================================================================
  // LIGHT POLES, TREES, SHRUBS, SITE FURNITURE
  // =====================================================================
  function pole(x,z,ax,az){
    Cy(0.25,0.5,C.conc,x,0.12,z,8); Cy(0.08,7.4,C.galv,x,0.62,z,8,R,0.11);
    bar([x,7.9,z],[x+ax*1.3,7.9,z+az*1.3],0.08,0.08,C.galv);
    B(0.7,0.16,0.36,C.dark,x+ax*1.45,7.82,z+az*1.45,R,0.03).rotation.y = Math.atan2(-az,ax);
    B(0.56,0.03,0.26,C.lamp,x+ax*1.45,7.8,z+az*1.45,R,0).rotation.y = Math.atan2(-az,ax);
  }
  pole(14.2,-6.2,-1,0); pole(14.2,4.9,-1,0); pole(8.5,19.2,0,-1); pole(-0.9,19.2,0.7,-0.7); pole(-0.7,-19.2,0.7,0.7); pole(-14.3,-19.2,0.7,0.7); pole(14.2,-19.2,-0.7,0.7);
  function tree(x,z,s,c=C.leaf){
    Cy(0.13*s,2.2*s,C.bark,x,0.12,z,6,R,0.17*s);
    add(new THREE.IcosahedronGeometry(1.25*s,0),c,x,2.9*s,z);
    add(new THREE.IcosahedronGeometry(0.85*s,0),C.leafD,x+0.45*s,3.7*s,z-0.3*s);
  }
  tree(10.4,-5.4,1.0); tree(13.5,2.8,0.9,C.leafD); tree(-0.8,-17.6,1.0); tree(-10.0,-17.4,0.95); tree(-11.0,9.6,0.9,C.leafD); tree(-0.9,4.6,0.8);
  for(const z of [12.9,13.6,18.4,19.1]) add(new THREE.DodecahedronGeometry(0.4,0),C.leafD,-2.4,0.45,z);
  for(const z of [-17.6,-16.2,-12,-8,-4,0,4]) add(new THREE.DodecahedronGeometry(0.38,0),C.leaf,-1.0,0.42,z+0.5);
  // picnic tables + grill under trees near the formation area
  for(const [x,z] of [[10.6,3.0],[11.4,-2.8]]){
    B(1.8,0.06,0.8,C.wood,x,0.78,z,R,0.01);
    for(const dz of [-0.6,0.6]) B(1.8,0.05,0.28,C.wood,x,0.46,z+dz,R,0.01);
    for(const dx of [-0.7,0.7]) for(const dz of [-0.55,0.55]) bar([x+dx,0.14,z+dz],[x+dx,0.78,z+dz*0.3],0.06,0.06,C.dark);
  }
  // bike rack + dumpster enclosure + hydrant
  for(let i=0;i<4;i++) beam([-1.0,0.14,-10.6+i*0.6],[-1.0,0.14+0.8,-10.6+i*0.6+0.001],0.025,C.galv,5);
  beam([-1.0,0.94,-10.62],[-1.0,0.94,-8.78],0.025,C.galv,5);
  {
    const x=-0.4, z=18.9;
    B(2.6,1.8,0.2,C.brick,x,0.17,z+0.75,R,0.02); B(0.2,1.8,1.6,C.brick,x-1.2,0.17,z,R,0.02); B(0.2,1.8,1.6,C.brick,x+1.2,0.17,z,R,0.02);
    B(1.8,1.2,1.1,C.green,x,0.3,z,R,0.04); B(1.9,0.08,1.2,C.greenD,x,1.5,z,R,0.02);
    for(const dx of [-0.7,0.7]) for(const dz of [-0.4,0.4]) Cy(0.07,0.13,C.dark,x+dx,0.17,z+dz,6);
  }
  Cy(0.12,0.6,C.yellow,-1.0,0.14,-13.6,8); Cy(0.14,0.08,C.yellow,-1.0,0.74,-13.6,8); B(0.4,0.1,0.1,C.yellow,-1.0,0.5,-13.6,R,0.01);

  // =====================================================================
  // STAGE 3 — DETAIL
  // =====================================================================
  // concertina wire coils along the top of the fence
  {
    const FX = 14.72, FZ = 19.72;
    const runs = [[FX,-FZ,FX,9.0,1,0],[FX,16.0,FX,FZ,1,0],[-FX,-FZ,-FX,FZ,-1,0],[-FX,-FZ,FX,-FZ,0,-1],[-FX,FZ,FX,FZ,0,1]];
    for(const [x0,z0,x1,z1,ox,oz] of runs){
      const L = Math.hypot(x1-x0,z1-z0), n = Math.floor(L/0.62);
      for(let i=0;i<=n;i++){
        const t = (i+0.5)/(n+1), c = add(new THREE.TorusGeometry(0.2,0.012,3,10), C.galv, x0+(x1-x0)*t+ox*0.06, 2.95, z0+(z1-z0)*t+oz*0.06);
        c.rotation.y = ox ? 0.25 : PI/2+0.25;
      }
    }
  }
  // corner piers on the barracks block
  for(const x of [BX0+0.2,BX1-0.2]) for(const z of [BZ0+0.2,BZ1-0.2]) B(0.56,x<-10?9.9:10.6,0.56,C.brick,x,0.4,z,R,0.02);
  // rear: blinds in some windows, hose bibs, utility meters on the north gable
  for(const f of FL) for(let i=0;i<8;i++) if((i*3+f*7|0)%3===0) B(0.84,0.42,0.02,C.trim,-12.4+2.4*i+0.55,f+1.88,0.075,rear,0);
  {
    const g = face(0,BZ1,'+z');
    for(let i=0;i<6;i++){ B(0.3,0.42,0.16,C.metal,-12.9+i*0.45,1.3,0.08,g,0.02); Cy(0.08,0.05,C.glass,-12.9+i*0.45,1.58,0.17,8,g).rotation.x = PI/2; }
    B(0.9,1.3,0.25,C.metal,-10.6+0.0,0.95,0.12,g,0.02);                    // main disconnect
    beam([-11.2*1,0.4,0.12],[-11.2,0.95,0.12],0.05,C.dark,6,g);
  }
  // ground-floor walkway: lights on columns, fire extinguisher cabinets, downpipes on columns
  for(const z of [-13.6,-8.8,-4,0.8,5.6]){
    for(const f of FL) B(0.12,0.22,0.16,C.lamp,-2.85,f+2.2,z,R,0.01);
    Cy(0.06,roofY(-3.05)-0.5,C.trim,-2.78,0.4,z+0.24,8);
  }
  for(const z of [-11.2,-1.6,3.2]) for(const f of FL) B(0.4,0.55,0.18,C.red,BX1+0.09,f+1.1,z+0.0,R,0.02);
  // central condensers + transformer on the lawn behind stair tower A
  for(let i=0;i<5;i++){
    const x = -12.6+i*1.3, z = -17.4;
    B(1.2,0.12,1.2,C.conc,x,0.14,z,R,0.02);
    B(1.0,0.9,1.0,C.acu,x,0.26,z,R,0.03);
    Cy(0.38,0.04,C.grille,x,1.16,z,12); Cy(0.1,0.06,C.dark,x,1.18,z,8);
    beam([x,0.5,z+0.5],[x,0.5,-14.1],0.035,C.metal,6);
  }
  B(1.6,0.1,1.4,C.conc,-12.2,0.14,-15.4,R,0.02);
  B(1.3,1.3,1.1,C.green,-12.2,0.24,-15.4,R,0.04);
  for(let i=0;i<4;i++) B(0.04,0.9,0.9,C.greenD,-12.88,0.4,-15.4,R,0).position.z = -15.75+i*0.24;
  for(const dz of [-0.9,0.9]){ Cy(0.07,0.9,C.yellow,-11.1,0.14,-15.4+dz,6); }
  // standby generator by the dining wing
  B(2.2,0.12,1.2,C.conc,-12.0,0.14,11.4,R,0.02);
  B(2.0,1.2,1.0,C.acu,-12.0,0.26,11.4,R,0.05);
  for(let i=0;i<5;i++) B(0.12,0.7,0.02,C.grille,-12.7+i*0.3,0.5,11.91,R,0);
  Cy(0.06,0.6,C.dark,-11.3,1.46,11.2,6);
  // guidons (team pennants) and trash cans at the formation area
  for(const z of [-3.4,-1.15,1.15,3.4]){
    Cy(0.18,0.06,C.dark,7.6,0.3,z,8); Cy(0.02,2.4,C.galv,7.6,0.36,z,6);
    B(0.03,0.42,0.6,team,7.6,2.3,z+0.31,R,0.005).rotation.y = 0;
    add(new THREE.ConeGeometry(0.04,0.12,6),C.brass,7.6,2.82,z);
  }
  for(const [x,z] of [[1.0,4.4],[1.0,-4.45],[-1.0,-6.0],[-1.0,9.0]]){ Cy(0.26,0.85,C.green,x,0.14,z,10); Cy(0.28,0.06,C.dark,x,0.99,z,10); }
  // ceiling fans under the formation roof
  for(const z of [-1.4,1.4]){
    Cy(0.02,0.35,C.dark,3.2,4.1,z,4); Cy(0.1,0.1,C.dark,3.2,4.0,z,8);
    for(let a=0;a<4;a++){ const b = B(0.9,0.02,0.14,C.wood,3.2,4.03,z,R,0); b.rotation.y = a*PI/4*2+0.3; }
    Cy(0.02,0.35,C.dark,6.8,4.1,z,4); Cy(0.1,0.1,C.dark,6.8,4.0,z,8);
    for(let a=0;a<4;a++){ const b = B(0.9,0.02,0.14,C.wood,6.8,4.03,z,R,0); b.rotation.y = a*PI/2+0.7; }
  }
  // drinking fountain + bench by the barracks walk
  B(0.4,0.9,0.5,C.metal,-1.2,0.2,-6.6,R,0.03); B(0.5,0.08,0.55,C.galv,-1.2,1.08,-6.6,R,0.01);
  for(const z of [-2.2,2.6]){ B(0.45,0.06,1.6,C.wood,-1.1,0.62,z,R,0.01); B(0.06,0.4,1.6,C.wood,-1.36,0.66,z,R,0.01); for(const dz of [-0.6,0.6]) B(0.4,0.42,0.06,C.dark,-1.15,0.2,z+dz,R,0); }
  // CCTV cameras on the gate floodlight pole + shack roof
  {
    Cy(0.06,4.5,C.galv,14.1,0.31,6.7,8);
    for(const a of [0.4,-0.6]){ const m = B(0.35,0.16,0.16,C.white,14.1+Math.cos(a)*0.25,4.6,6.7+Math.sin(a)*0.25,R,0.02); m.rotation.y = -a; }
    B(0.5,0.2,0.3,C.lamp,14.1,4.81,6.7,R,0.02);
    // inspection mirror on a stick + outbound barrier
    beam([11.4,0.31,8.4],[11.15,0.95,8.62],0.02,C.galv,5,R); Cy(0.25,0.03,C.glass,11.15,0.94,8.62,10);
  }
  // M149-style water trailer hitched behind the truck
  {
    const g = group(0.95,0.17,17.7);
    for(const wz of [-0.85,0.85]){ add(cyl(0.45,0.45,0.3,10),C.tire,0,0.45,wz,g).rotation.x = PI/2; add(cyl(0.22,0.22,0.33,8),C.greenD,0,0.45,wz+Math.sign(wz)*0.01,g).rotation.x = PI/2; }
    B(2.6,0.15,1.3,C.greenD,0,0.6,0,g,0.02);
    const tk = add(new THREE.CylinderGeometry(0.55,0.55,2.4,12),C.green,0,1.3,0,g); tk.rotation.z = PI/2;
    Cy(0.18,0.12,C.greenD,0.2,1.82,0,8,g);
    for(const wz of [-0.7,0.7]) B(1.0,0.06,0.3,C.greenD,0,0.92,wz,g,0.01);
    bar([1.3,0.65,0],[2.3,0.75,0],0.12,0.1,C.greenD,g);
    B(0.4,0.3,0.3,C.metal,-1.3,0.9,0.4,g,0.02);
    Cy(0.06,0.4,C.dark,-1.0,0.2,0,6,g);
  }
  // fourth Humvee pulling in through the gate
  hmmwvLane();
  function hmmwvLane(){
    // reuse the parking vehicle builder via a small inline copy of the key masses
    const g = group(8.2,0.17,12.4); g.rotation.y = PI;
    for(const wx of [1.6,-1.6]) for(const wz of [-0.9,0.9]){ add(cyl(0.46,0.46,0.34,12),C.tire,wx,0.46,wz,g).rotation.x = PI/2; add(cyl(0.24,0.24,0.37,8),C.greenD,wx,0.46,wz+Math.sign(wz)*0.01,g).rotation.x = PI/2; }
    B(4.9,0.45,1.7,C.greenD,0,0.45,0,g,0.04);
    B(4.6,0.32,2.18,C.green,0,0.88,0,g,0.05);
    extrude([[0.5,1.18],[2.25,1.18],[2.3,1.4],[0.5,1.56]],2.04,C.green,0,g,0.03);
    extrude([[-1.0,1.18],[0.5,1.18],[0.5,1.56],[0.3,2.0],[-1.0,2.0]],2.06,C.green,0,g,0.03);
    extrude([[-2.35,1.18],[-1.0,1.18],[-1.0,1.7],[-2.35,1.7]],2.06,C.green,0,g,0.03);   // cargo variant (soft back)
    B(1.3,0.6,2.0,C.canvas,-1.68,1.7,0,g,0.06);
    for(const zs of [-0.47,0.47]){ const w = B(0.04,0.42,0.82,C.glass,0.41,1.56,zs,g,0.005); w.rotation.z = Math.atan2(0.2,0.44); }
    for(const xs of [-0.62,0.08]) for(const zs of [-1.04,1.04]) B(0.56,0.36,0.03,C.glass,xs,1.6,zs,g,0.005);
    B(0.06,0.42,1.4,C.dark,2.3,0.84,0,g,0.01);
    for(const zs of [-0.66,0.66]) B(0.05,0.14,0.22,C.lamp,2.31,1.08,zs,g,0.01);
    B(0.2,0.22,2.1,C.greenD,2.4,0.56,0,g,0.03);
    for(const zs of [-1.12,1.12]){ B(0.06,0.06,0.18,C.dark,0.46,1.55,zs*0.95,g,0); B(0.04,0.22,0.14,C.dark,0.46,1.48,zs*1.04,g,0.01); }
    B(1.4,0.06,2.0,C.greenD,-0.25,2.0,0,g,0.01);
    Cy(0.05,0.1,C.dark,-2.1,1.7,-0.8,6,g); beam([-2.1,1.78,-0.8],[-2.2,3.3,-0.8],0.012,C.dark,4,g);
  }
  // shrubs along the rear wall and the walkway plinth
  for(let z=-12.6; z<=5.0; z+=1.6) add(new THREE.DodecahedronGeometry(0.34,0),(z*10|0)%2?C.leaf:C.leafD,-14.15,0.38,z+0.3);
  // mailbox cluster + sign posts by the dining entrance
  B(0.5,0.12,0.5,C.conc,-1.3,0.14,10.0,R,0.02); B(0.4,1.4,0.45,C.galv,-1.3,0.26,10.0,R,0.03); B(0.46,0.1,0.5,C.galv,-1.3,1.66,10.0,R,0.02);
  for(const [x,z] of [[-1.6,6.0],[4.5,5.8]]){ Cy(0.03,2.0,C.galv,x,0.14,z,6); B(0.04,0.5,0.4,C.white,x+0.04,1.7,z,R,0.005); B(0.02,0.16,0.3,team,x+0.07,1.86,z,R,0); }
  // crosswalk from the parking to the barracks walk
  for(let i=0;i<5;i++) B(0.4,0.01,2.0,C.white,-0.9+0*i,0.17,0,R,0).position.set(0.2+i*0.75,0.175,5.0);

  // ---------- more detail ----------
  // curtains in the walkway-side windows (u = -z on the front face)
  for(const f of FL) for(let i=0;i<8;i++) if((i+f*3|0)%2===0) B(0.36,1.2,0.02,i%3?C.trim:paint(0x9a8a6a),-(-12.4+2.4*i+0.55)-0.25,f+1.0,0.071,front,0);
  // team crest panel on each gable end (tallest wall)
  for(const [zg,sg] of [[BZ0-0.06,-1],[BZ1+0.06,1]]){
    const d = add(new THREE.CylinderGeometry(0.7,0.7,0.06,16), team, -8.3, 11.65, zg); d.rotation.x = PI/2;
    const r = add(new THREE.TorusGeometry(0.62,0.05,4,16), C.white, -8.3, 11.65, zg+sg*0.03);
    B(0.5,0.5,0.03,C.white,-8.3,11.4,zg+sg*0.04,R,0).rotation.z = PI/4;
  }
  // vending + ice machines under the ground-floor walkway by tower A
  for(const [z,c] of [[-13.0,C.red],[-12.1,paint(0x2f4f7a)],[-11.3,C.white]]){ B(0.8,1.85,0.85,c,-4.55,0.4,z,R,0.03); B(0.06,1.0,0.5,C.glass,-4.13,0.95,z,R,0.005); }
  // smokers' shelter by the dining wing
  {
    const x=-8.0, z=8.6;
    for(const dz of [-0.9,0.9]) for(const dx of [-0.5,0.5]) B(0.08,2.3,0.08,C.frame,x+dx,0.14,z+dz,R,0);
    B(1.3,0.1,2.1,C.trim,x,2.44,z,R,0.02); B(1.32,0.12,0.04,team,x,2.42,z-1.06,R,0);
    B(0.4,0.06,1.6,C.wood,x-0.35,0.6,z,R,0.01); Cy(0.2,0.8,C.galv,x+0.4,0.14,z+0.6,8);
  }
  // satellite dish + conduit on the dining roof
  { Cy(0.05,0.8,C.galv,-12.8,4.72,13.4,6); const dsh = add(new THREE.SphereGeometry(0.55,10,6,0,PI*2,0,0.9),C.white,-12.6,5.5,13.4); dsh.rotation.z = -1.0; B(0.4,0.3,0.4,C.dark,-12.8,4.72,13.4,R,0.02);
    bar([-11.5,4.8,13.4],[-12.8,4.8,13.4],0.06,0.06,C.metal); for(const x of [-6.8,-9.8]) B(1.4,0.04,0.7,C.concD,x,4.72,16.0,R,0.01); }
  // more PT obstacles: belly-over bar + tall ladder (Tough One)
  {
    const G0 = 0.16;
    for(const x of [8.8,11.8]) Cy(0.09,1.4,C.bark,x,G0,-18.6,6);
    beam([8.6,G0+1.3,-18.6],[12.0,G0+1.3,-18.6],0.12,C.bark,6);
    for(const x of [8.8,11.8]) Cy(0.07,0.8,C.bark,x,G0,-18.05,6);
    beam([8.6,G0+0.75,-18.05],[12.0,G0+0.75,-18.05],0.1,C.bark,6);
    for(const z of [-9.2,-8.0]) Cy(0.08,4.2,C.bark,12.6,G0,z,6);
    for(let i=1;i<9;i++) beam([12.6,G0+i*0.46,-9.2],[12.6,G0+i*0.46,-8.0],0.04,C.bark,5);
    // sit-up benches
    for(const x of [2.2,3.4]){ const b = B(0.45,0.08,1.4,C.dark,x,0.5,-10.6,R,0.01); b.rotation.x = 0.25; B(0.4,0.45,0.08,C.galv,x,0.16,-10.0,R,0); B(0.4,0.25,0.08,C.galv,x,0.16,-11.2,R,0); }
  }
  // extra trees + hedge along the front lawn and the PT field edge
  tree(13.6,-18.4,0.9); tree(-4.2,-19.0,0.8,C.leafD); tree(-13.8,7.4,0.75);
  for(let z=-5.8; z<=4.6; z+=1.05) add(new THREE.DodecahedronGeometry(0.32,0),(z*7|0)%2?C.leaf:C.leafD,14.2,0.38,z);
  for(let x=1.0; x<=12.6; x+=1.2) add(new THREE.DodecahedronGeometry(0.3,0),C.leafD,x,0.36,-6.3);
  // accessible parking bay + painted kerb ends
  B(2.4,0.01,2.6,paint(0x2f5c9a),1.3,0.17,16.4,R,0).position.y = 0.176;
  B(0.6,0.01,0.6,C.white,1.6,0.18,16.4,R,0);
  for(const z of [5.5,19.6]) B(0.6,0.16,0.18,C.yellow,-1.6,0.12,z,R,0.01);

  // rear exit door + wall packs + splash blocks
  door(rear, bays[3]-0.3, 0.4, C.metal, 0.95, 2.2); door(rear, bays[3]+0.7, 0.4, C.metal, 0.95, 2.2);
  B(1.2,0.12,2.6,C.trim,-14.1,2.75,bays[3]+0.2,R,0.02);
  for(const dz of [-1.1,1.1]) bar([-13.55,2.4,bays[3]+0.2+dz],[-14.55,2.78,bays[3]+0.2+dz],0.05,0.05,C.frame);
  B(1.4,0.1,2.6,C.conc,-14.0,0.14,bays[3]+0.2,R,0.01);
  for(const z of [-10.0,-0.4,2.0]) { B(0.3,0.22,0.18,C.dark,-13.62,3.0,z,R,0.02); B(0.24,0.05,0.12,C.lamp,-13.66,2.97,z,R,0); }
  for(const z of [-13.6,-6.4,0.8,5.6]) B(0.25,0.08,0.6,C.concD,-13.85,0.14,z,R,0.01);
  for(const [x,z] of [[-14.06,13.3],[-14.06,18.7]]) { B(0.18,0.25,0.3,C.dark,x,3.2,z,R,0.02); }
  // bollards at the dining entrance + walkway end
  for(const z of [14.3,15.2,16.8,17.7]) { Cy(0.1,0.9,C.yellow,-1.4,0.17,z,8); Cy(0.11,0.05,C.dark,-1.4,1.07,z,8); }
  // fence warning plates (blank) on the street side
  for(const z of [-17.1,-11.85,-6.6,-1.35,3.9,17.9]){ B(0.03,0.35,0.5,C.white,14.76,1.3,z,R,0); B(0.035,0.08,0.5,C.red,14.77,1.52,z,R,0); }
  // pavilion gable trims + gutter downpipes
  for(const z of [-4.92,4.92]) extrude([[0.6,4.1],[5,5.1],[9.4,4.1],[9.4,4.22],[5,5.22],[0.6,4.22]],0.06,C.trim,z,R,0.01);
  for(const x of [1.3,8.7]) for(const z of [-4.2,4.2]) Cy(0.045,3.6,C.trim,x+(x<5?-0.17:0.17),0.3,z,6);
  // spare shrubs/flower beds at the barracks walk corners
  for(const [x,z] of [[-1.0,-18.6],[-1.0,7.4],[-2.3,-15.0],[-2.3,7.0]]) { B(1.0,0.2,1.0,C.brickD,x,0.14,z,R,0.02); add(new THREE.DodecahedronGeometry(0.36,0),C.leaf,x,0.62,z); }

  // sandbag stacks on the PT field (low-crawl berm + by the wall)
  for(let c=0;c<3;c++) for(let i=0;i<5-c;i++) B(0.6,0.22,0.36,paint(0xa48d63),2.4+i*0.62+c*0.31,0.16+c*0.22,-18.4,R,0.07);
  for(let c=0;c<2;c++) for(let i=0;i<4-c;i++) B(0.6,0.22,0.36,paint(0x9a845c),5.8+i*0.62+c*0.31,0.16+c*0.22,-14.0+0.6,R,0.07);
  // fire department connection + hydrant at the barracks gable
  B(0.4,0.3,0.12,C.brass,-12.6,0.9,BZ1+0.05,R,0.02);
  for(const dx of [-0.1,0.1]) { const n = Cy(0.05,0.14,C.brass,-12.6+dx,1.05,BZ1+0.18,6); n.rotation.x = PI/2; n.position.y = 1.05; }
  Cy(0.12,0.6,C.red,-9.5,0.14,BZ1+1.2,8); Cy(0.14,0.08,C.red,-9.5,0.74,BZ1+1.2,8); B(0.38,0.1,0.1,C.red,-9.5,0.5,BZ1+1.2,R,0.01);
  // pavilion end benches
  for(const z of [-4.4,4.4]){ B(1.6,0.06,0.42,C.wood,4.4,0.72,z*0.92,R,0.01); for(const dx of [-0.6,0.6]) B(0.08,0.42,0.38,C.dark,4.4+dx,0.3,z*0.92,R,0); }

  bar([-12.8,5.5,13.4],[-12.25,5.72,13.4],0.04,0.04,C.galv);              // dish feed arm
  // bollard lights along the barracks walk
  for(const z of [-16.5,-12.4,-5.2,-0.6,3.6]){ Cy(0.09,0.9,C.dark,-0.9,0.14,z,8); Cy(0.1,0.12,C.lamp,-0.9,1.04,z,8); Cy(0.12,0.04,C.dark,-0.9,1.16,z,8); }
}});
