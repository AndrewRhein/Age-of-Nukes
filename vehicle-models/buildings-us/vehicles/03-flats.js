// Apartment complex — modern US four-storey mixed-material apartment block on its own lot.
// Lot: x -15..15 (front/street at +X), z -25..25. Building: x -2..11, z -24..9, roof ~14.3 m.
registerVehicle({ id:'flats', name:'Apartment complex', nation:'United States', role:'Dense housing that raises the population cap', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats} = K;
  const PI = Math.PI;

  // ---------- materials ----------
  const C = {
    brick:  paint(0x8c4a36), brickDk: paint(0x6b3628), white: paint(0xe2dfd6), char: paint(0x464a4f),
    wood:   paint(0xa86f3c), stone: paint(0xcdc5b3), conc: paint(0xb9b5ab), concDk: paint(0x9d998f),
    asph:   paint(0x36383b), roof: paint(0xa6a8a4), grass: paint(0x5e7b39), mulch: paint(0x5b4331),
    coping: M(0x8b8e91, {roughness:0.5}), frame: M(0x2a2b2d), rail: M(0x232425, {roughness:0.6}),
    line:   M(0xecebe4), yellow: M(0xd6ae35), metal: M(0x9a9d9f, {roughness:0.45}), alu: M(0xb4b7b9, {roughness:0.4}),
    hvac:   paint(0xc9c8bf), hvacDk: M(0x3a3c3e), trunk: M(0x5a4430), leaf: paint(0x4e7a33), leaf2: paint(0x5f8a3c),
    shrub:  paint(0x3f6a2e), dumpster: paint(0x2f5a3d), cmu: paint(0x8f8b82), fence: paint(0x8a6a48),
  };
  const glass = mats.glass, team = mats.team;

  // ---------- key dimensions ----------
  const X0 = -2, X1 = 11, Z0 = -24, Z1 = 9;          // building footprint
  const G = 0.1;                                       // lot surface (asphalt top)
  const P = 0.25;                                      // raised pads / sidewalks top
  const Y_BR0 = 0.45, Y_BELT = 3.7, Y_UP = 3.95, Y_ROOF = 13.4, Y_PAR = 14.2;
  const FL = [Y_UP, 7.1, 10.25, Y_ROOF];               // upper floor lines (L2, L3, L4, roof)
  const TX0 = 5, TX1 = 11.8, TZ0 = -10, TZ1 = -5, TH = 16.3;   // lobby / stair tower

  // B(x0,x1,y0,y1,z0,z1,mat) — axis-aligned chamfered box from extents
  function B(x0,x1,y0,y1,z0,z1,mat,bev,parent){
    return add(box(x1-x0, y1-y0, z1-z0, bev===undefined?0.04:bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, parent||K.root);
  }

  // ================= STAGE 1: lot and masses =================
  // asphalt lot
  B(-15,15, 0,G, -25,25, C.asph, 0.02);
  // building podium + rear/side walks
  B(-3.4,X1, G,P, -25,10.6, C.conc, 0.03);
  // front zone (beds, plaza, public sidewalk)
  B(X1,15, G,P, -25,10.6, C.conc, 0.03);
  // driveway apron
  B(13.2,15, G,0.14, 10.6,17.6, C.conc, 0.02);
  // right-front landscape island + sidewalk
  B(9.6,13.2, G,P, 17.6,23.1, C.grass, 0.03);
  B(13.2,15, G,P, 17.6,25, C.conc, 0.03);
  // right landscape strip, rear strip
  B(-15,13.2, G,P, 23.1,25, C.grass, 0.03);
  B(-15,-14.4, G,P, -25,23.1, C.grass, 0.03);

  // building
  B(X0-0.06,X1+0.06, P,Y_BR0, Z0-0.06,Z1+0.06, C.concDk, 0.03);   // foundation plinth
  B(X0,X1, Y_BR0,Y_BELT, Z0,Z1, C.brick);                          // brick base
  B(X0-0.1,X1+0.1, Y_BELT,Y_UP, Z0-0.1,Z1+0.1, C.stone, 0.03);     // cast-stone belt course
  B(X0,X1, Y_UP,Y_ROOF, Z0,Z1, C.white);                           // upper floors
  // parapet ring + coping
  const pr = 0.3;
  B(X0,X1, Y_ROOF,Y_PAR, Z0,Z0+pr, C.white); B(X0,X1, Y_ROOF,Y_PAR, Z1-pr,Z1, C.white);
  B(X0,X0+pr, Y_ROOF,Y_PAR, Z0+pr,Z1-pr, C.white); B(X1-pr,X1, Y_ROOF,Y_PAR, Z0+pr,Z1-pr, C.white);
  B(X0-0.05,X1+0.05, Y_PAR,Y_PAR+0.1, Z0-0.05,Z0+pr+0.05, C.coping, 0.02); B(X0-0.05,X1+0.05, Y_PAR,Y_PAR+0.1, Z1-pr-0.05,Z1+0.05, C.coping, 0.02);
  B(X0-0.05,X0+pr+0.05, Y_PAR,Y_PAR+0.1, Z0+pr,Z1-pr, C.coping, 0.02); B(X1-pr-0.05,X1+0.05, Y_PAR,Y_PAR+0.1, Z0+pr,Z1-pr, C.coping, 0.02);
  // roof membrane
  B(X0+pr,X1-pr, Y_ROOF,Y_ROOF+0.05, Z0+pr,Z1-pr, C.roof, 0.01);

  // lobby / stair tower (brick, rises above the roof)
  B(TX0-0.06,TX1+0.06, P,Y_BR0, TZ0-0.06,TZ1+0.06, C.concDk, 0.03);
  B(TX0,TX1, Y_BR0,TH, TZ0,TZ1, C.brick);
  B(TX0-0.08,TX1+0.08, TH,TH+0.12, TZ0-0.08,TZ1+0.08, C.coping, 0.02);
  // ================= STAGE 2: facades, balconies, lobby, roof, parking =================
  // facade groups: local x = u (along the wall), y up, local z = d (outward from the wall face)
  function face(side){
    const g = new THREE.Group(); K.root.add(g);
    if(side==='F'){ g.position.set(X1,0,0); g.rotation.y = PI/2; }
    if(side==='B'){ g.position.set(X0,0,0); g.rotation.y = -PI/2; }
    if(side==='R'){ g.position.set(0,0,Z1); }
    if(side==='L'){ g.position.set(0,0,Z0); g.rotation.y = PI; }
    return g;
  }
  function LB(g,u,w,y0,y1,d0,d1,mat,bev){ return add(box(w,y1-y0,d1-d0,bev===undefined?0.03:bev), mat, u,(y0+y1)/2,(d0+d1)/2, g); }
  function win(g,u,y0,w,h,d,o={}){
    const fr = 0.07, fd = 0.1;
    LB(g,u,w-0.04,y0,y0+h,d,d+0.04,glass,0);
    LB(g,u,w,y0+h-fr,y0+h,d,d+fd,C.frame,0);
    LB(g,u,w,y0,y0+fr,d,d+fd,C.frame,0);
    LB(g,u-w/2+fr/2,fr,y0+fr,y0+h-fr,d,d+fd,C.frame,0);
    LB(g,u+w/2-fr/2,fr,y0+fr,y0+h-fr,d,d+fd,C.frame,0);
    if(w > 1.3) LB(g,u,0.05,y0+fr,y0+h-fr,d,d+fd*0.8,C.frame,0);
    if(o.transom) LB(g,u,w-2*fr,y0+h*0.7,y0+h*0.7+0.05,d,d+fd*0.8,C.frame,0);
    if(o.sill !== null) LB(g,u,w+0.14,y0-0.07,y0,d,d+0.17,o.sill||C.frame,0);
    if(o.head) LB(g,u,w+0.3,y0+h,y0+h+0.24,d,d+0.04,o.head,0);
  }
  function balcony(g,u,yF,w,dep,d){
    const yS = yF+0.05, H = 1.07, e = d+dep;
    LB(g,u,w,yF-0.15,yS,d,e,C.conc,0.02);
    LB(g,u,w+0.04,yF-0.17,yF-0.01,e-0.05,e+0.02,C.char,0.01);
    for(const pu of [u-w/2+0.035, u+w/2-0.035]) LB(g,pu,0.05,yS,yS+H,e-0.08,e-0.03,C.rail,0);
    LB(g,u,w,yS+H-0.05,yS+H,e-0.09,e-0.02,C.rail,0);
    LB(g,u,w-0.04,yS+0.08,yS+0.12,e-0.07,e-0.04,C.rail,0);
    for(const s of [-1,1]){
      const pu = u+s*(w/2-0.035);
      LB(g,pu,0.05,yS+H-0.05,yS+H,d,e-0.06,C.rail,0);
      LB(g,pu,0.03,yS+0.08,yS+0.12,d,e-0.06,C.rail,0);
      for(let dd = d+0.2; dd < e-0.14; dd += 0.2) LB(g,pu,0.02,yS+0.12,yS+H-0.05,dd-0.01,dd+0.01,C.rail,0);
    }
    for(let pu = u-w/2+0.2; pu < u+w/2-0.12; pu += 0.18) LB(g,pu,0.02,yS+0.12,yS+H-0.05,e-0.065,e-0.045,C.rail,0);
  }
  function downspout(g,u){
    LB(g,u,0.3,13.5,13.72,0,0.26,C.coping,0);              // scupper through parapet
    LB(g,u,0.36,12.95,13.45,0.02,0.32,C.coping,0.02);      // conductor head
    add(cyl(0.065,0.065,12.95-P,8), C.coping, u, (12.95+P)/2, 0.17, g);
    for(let y = 2.2; y < 12.5; y += 2.6) LB(g,u,0.18,y,y+0.06,0,0.25,C.coping,0);
    LB(g,u,0.18,P,P+0.18,0.1,0.42,C.coping,0);              // shoe
    LB(g,u,0.4,P,P+0.04,0.3,0.9,C.concDk,0);                // splash block
  }

  const BAYS = [[-24,-20.5,'P'],[-20.5,-17,'B'],[-17,-13.5,'B'],[-13.5,-10,'P'],[-5,-1.5,'P'],[-1.5,2,'B'],[2,5.5,'B'],[5.5,9,'P']];
  for(const side of ['F','B']){
    const g = face(side), U = side==='F' ? (z => -z) : (z => z);
    BAYS.forEach(([z0,z1,type], bi) => {
      const u = U((z0+z1)/2), bw = z1-z0;
      // ground floor
      if(type==='B' && side==='F'){
        win(g,u,Y_BR0+0.05,1.8,2.3,0,{head:C.brickDk, sill:null});
        balcony(g,u,0.4,2.9,1.25,0);
      } else {
        win(g,u,1.35,1.6,1.65,0,{head:C.brickDk, sill:C.stone, transom:true});
      }
      if(type==='P'){
        LB(g,u,3.3,Y_UP,Y_PAR,0,0.5,C.char);
        LB(g,u,3.42,Y_PAR,Y_PAR+0.1,-0.06,0.56,C.coping,0.02);
        for(let f=0; f<3; f++){
          win(g,u,FL[f]+0.85,2.2,1.75,0.5,{transom:true});
          if(f>0) LB(g,u,3.3,FL[f]-0.015,FL[f]+0.015,0.5,0.52,C.frame,0);
        }
        for(const s of [-1,1]) LB(g,u+s*1.25,0.03,Y_UP+0.1,Y_ROOF,0.5,0.52,C.frame,0);   // vertical panel reveals
        LB(g,u,bw-0.5,13.5,14.08,0.5,0.55,team,0.01);
      } else {
        for(let f=0; f<3; f++){
          LB(g,u,3.1,FL[f]+0.03,FL[f+1]-0.03,0,0.05,C.wood,0.01);
          win(g,u,FL[f]+0.1,1.9,2.3,0.05,{sill:null, transom:true});
          balcony(g,u,FL[f],2.9,1.45,0.05);
        }
        LB(g,u,bw-0.3,13.5,14.08,0,0.05,team,0.01);
      }
    });
    // panel reveals on the white field (floor lines and bay joints)
    for(const [za,zb] of [[-20.5,-13.5],[-1.5,5.5]]){
      for(let f=1; f<3; f++) LB(g,U((za+zb)/2),zb-za,FL[f]-0.015,FL[f]+0.015,0,0.02,C.frame,0);
      LB(g,U(zb-3.5),0.03,Y_UP,Y_ROOF,0,0.02,C.frame,0);
    }
  }

  // --- front tower: lobby storefront, canopy, stair glazing ---
  {
    const g = face('F'), d = TX1-X1, uc = 7.5;
    LB(g,uc,3.9,Y_BR0,3.35,d,d+0.04,glass,0);
    for(const uu of [5.62,6.55,7.0,8.0,8.45,9.38]) LB(g,uu,0.09,Y_BR0,3.35,d,d+0.14,C.alu,0);
    for(const yy of [Y_BR0+0.04, 2.6, 3.31]) LB(g,uc,3.9,yy-0.04,yy+0.04,d,d+0.14,C.alu,0);
    LB(g,7.5,0.04,Y_BR0,2.56,d,d+0.12,C.alu,0);                       // door meeting stile
    for(const s of [-1,1]){ LB(g,7.5+s*0.18,0.04,1.1,1.8,d+0.1,d+0.14,C.metal,0); LB(g,7.5+s*0.18,0.04,1.2,1.26,d+0.04,d+0.11,C.metal,0); LB(g,7.5+s*0.18,0.04,1.64,1.7,d+0.04,d+0.11,C.metal,0); }   // pull handles
    LB(g,uc,4.2,3.35,3.6,d,d+0.05,C.char,0);                          // storefront head
    // canopy
    LB(g,uc,4.6,3.6,3.75,d,d+2.3,C.char,0.02);
    LB(g,uc,4.64,3.5,3.82,d+2.24,d+2.36,team,0.01);
    for(const s of [-1,1]) LB(g,uc+s*2.32,0.06,3.5,3.82,d,d+2.36,team,0.01);
    for(const s of [-1,1]){
      const rod = add(cyl(0.025,0.025,2.6,6), C.metal, uc+s*1.9, 4.45, d+1.1, g);
      rod.rotation.x = Math.atan2(-2.15, 1.45);
      LB(g,uc+s*1.9,0.14,5.1,5.3,d,d+0.06,C.metal,0);                  // wall plate
    }
    for(let k=0;k<3;k++) add(cyl(0.11,0.13,0.06,10), C.lamp, uc-1.3+k*1.3, 3.57, d+1.2, g);   // downlights
    // stair glazing strip, one landing mullion per half floor
    const y0 = 4.3, y1 = 13.7;
    LB(g,uc,1.36,y0,y1,d,d+0.04,glass,0);
    for(const s of [-1,1]) LB(g,uc+s*0.66,0.08,y0,y1,d,d+0.12,C.frame,0);
    for(let y = y0; y <= y1+0.01; y += (y1-y0)/6) LB(g,uc,1.4,y-0.04,y+0.04,d,d+0.12,C.frame,0);
    // blank address / name sign (white letters field)
    LB(g,5.95,1.1,5.75,7.15,d,d+0.06,C.white,0.01);
    LB(g,5.95,0.9,5.9,7.0,d+0.06,d+0.08,C.char,0);
    for(let k=0;k<3;k++) LB(g,5.95-(k===2?0.15:0),k===2?0.45:0.7,6.63-k*0.28,6.75-k*0.28,d+0.08,d+0.1,C.white,0);
    // brick soldier band and corbel at tower top
    LB(g,uc,5.0,TH-0.75,TH-0.5,d,d+0.06,C.brickDk,0);
  }
  // tower team bands (all four faces near the top) + side louvres + roof door
  B(TX1,TX1+0.05, 15.3,15.9, TZ0+0.25,TZ1-0.25, team, 0.01);
  B(TX0-0.05,TX0, 15.3,15.9, TZ0+0.25,TZ1-0.25, team, 0.01);
  B(TX0+0.3,TX1-0.3, 15.3,15.9, TZ0-0.05,TZ0, team, 0.01);
  B(TX0+0.3,TX1-0.3, 15.3,15.9, TZ1,TZ1+0.05, team, 0.01);
  for(const z of [TZ0-0.05, TZ1]){
    B(7.0,8.4, 14.5,15.0, z,z+0.05, C.metal, 0);
    for(let k=0;k<5;k++) B(7.05,8.35, 14.54+k*0.09,14.58+k*0.09, z+(z<TZ0?-0.03:0.05),z+(z<TZ0?0:0.08), C.coping, 0);
  }
  B(TX0-0.06,TX0, Y_ROOF+0.05,15.55, -8.05,-6.95, C.char, 0.01);          // roof access door
  B(TX0-0.1,TX0, 15.55,15.65, -8.15,-6.85, C.frame, 0);
  B(TX0-0.1,TX0-0.06, 14.3,14.42, -7.9,-7.7, C.metal, 0);
  B(TX0-0.9,TX0, Y_ROOF+0.05,Y_ROOF+0.2, -8.3,-6.7, C.concDk, 0.01);        // landing pad
  add(cyl(0.12,0.16,0.18,8), C.frame, TX0-0.12, 15.85, -7.5).rotation.z = PI/2;   // door light

  // --- rear tower zone: exit door, stair windows, band ---
  {
    const g = face('B'), u = -7.5;
    LB(g,u,1.1,Y_BR0,2.75,0,0.06,C.char,0.01);
    LB(g,u,1.3,2.75,2.85,0,0.08,C.frame,0);
    LB(g,u,0.18,1.2,1.26,0.06,0.14,C.metal,0);
    LB(g,u,1.8,2.95,3.08,0,1.0,C.char,0.01);                               // small canopy
    LB(g,u,2.2,P,P+0.1,0,1.4,C.conc,0.01);                                  // stoop
    add(cyl(0.1,0.12,0.16,8), C.frame, u+0.9, 2.6, 0.1, g).rotation.x = PI/2;  // wall light
    LB(g,u,1.6,Y_BELT-0.4,Y_BELT-0.1,0,0.04,C.brick,0);
    for(let f=0; f<3; f++) win(g,u,FL[f]+1.0,0.9,1.5,0,{});
    for(const [za,zb] of [[-10,-5]]) for(let f=1; f<3; f++) LB(g,(za+zb)/2,zb-za,FL[f]-0.015,FL[f]+0.015,0,0.02,C.frame,0);
    LB(g,u,4.7,13.5,14.08,0,0.05,team,0.01);
  }
  // front: white field band over the tower sides on the parapet (front wall beside tower is covered by the tower)

  // --- end walls ---
  for(const side of ['L','R']){
    const g = face(side), U = side==='R' ? (x => x) : (x => -x);
    const us = [0.8, 4.5, 8.2].map(U);
    us.forEach(u => win(g,u,1.35,1.4,1.65,0,{head:C.brickDk, sill:C.stone, transom:true}));
    LB(g,U(4.5),2.7,Y_UP,Y_ROOF,0,0.06,C.wood,0.01);
    for(let f=0; f<3; f++) us.forEach((u,i) => win(g,u,FL[f]+0.85,1.4,1.75,i===1?0.06:0,{transom:true}));
    for(let f=1; f<3; f++) for(const [xa,xb] of [[-2,3.15],[5.85,11]]) LB(g,U((xa+xb)/2),xb-xa,FL[f]-0.015,FL[f]+0.015,0,0.02,C.frame,0);
    for(const [xa,xb] of [[-1.7,3.0],[6.0,10.7]]) LB(g,U((xa+xb)/2),xb-xa-0.2,13.5,14.08,0,0.05,team,0.01);
    downspout(g,U(-1.45)); downspout(g,U(10.45));
  }
  // rear downspouts at wing joints
  { const g = face('B'); for(const z of [-10.35, -4.65]) downspout(g, z); }

  // --- rooftop equipment ---
  const RY = Y_ROOF+0.05;
  function condenser(x,z){
    B(x-0.45,x+0.45, RY,RY+0.12, z-0.4,z-0.3, C.hvacDk, 0);
    B(x-0.45,x+0.45, RY,RY+0.12, z+0.3,z+0.4, C.hvacDk, 0);
    B(x-0.42,x+0.42, RY+0.12,RY+0.92, z-0.42,z+0.42, C.hvac, 0.03);
    B(x-0.44,x+0.44, RY+0.2,RY+0.82, z-0.36,z+0.36, C.hvacDk, 0);          // coil louvre band
    add(cyl(0.33,0.33,0.05,14), C.hvacDk, x, RY+0.94, z);
    add(cyl(0.08,0.08,0.06,8), C.metal, x, RY+0.98, z);
    B(x+0.4,x+0.48, RY+0.3,RY+0.5, z-0.3,z-0.2, C.metal, 0);               // service valves
  }
  for(const z of [-22.6,-21.2,-19.8,-18.4,-17.0,-15.6,-14.2,-12.8, -3.2,-1.8,-0.4,1.0,2.4,3.8,5.2,6.6]){
    condenser(-0.6, z); condenser(1.0, z);
  }
  for(const z of [-22.6,-19.8,-17.0,-14.2, -1.8,1.0,3.8,6.6]) condenser(9.4, z);
  // refrigerant line rack along each condenser double row
  for(const [za,zb] of [[-23.2,-12.2],[-3.8,7.2]]){
    B(0.15,0.25, RY,RY+0.3, za,zb, C.hvacDk, 0);
    for(let z = za+0.3; z < zb; z += 1.4) B(0.1,0.3, RY,RY+0.06, z-0.15,z+0.15, C.frame, 0);
    B(0.14,0.26, RY+0.3,RY+0.36, za,zb, C.metal, 0);
  }
  // corridor make-up air units on curbs
  for(const z of [-17.5, 2.0]){
    B(3.2,6.0, RY,RY+0.4, z-0.9,z+0.9, C.hvacDk, 0.02);
    B(3.3,5.9, RY+0.4,RY+1.6, z-0.85,z+0.85, C.hvac, 0.04);
    for(let k=0;k<6;k++) B(3.45+k*0.38,3.7+k*0.38, RY+0.6,RY+1.4, z+0.85,z+0.9, C.hvacDk, 0);
    B(5.9,6.4, RY+0.7,RY+1.4, z-0.6,z+0.6, C.hvac, 0.02);                 // intake hood
    for(const x of [3.9, 5.2]) add(cyl(0.3,0.3,0.12,12), C.hvacDk, x, RY+1.66, z);
  }
  // exhaust fans (mushroom) and plumbing vents
  for(const [x,z] of [[4.0,-21.8],[4.0,-12.2],[4.0,-3.0],[4.0,6.8],[7.8,-21.0],[7.8,5.5]]){
    B(x-0.4,x+0.4, RY,RY+0.3, z-0.4,z+0.4, C.hvac, 0.02);
    add(cyl(0.22,0.22,0.35,12), C.metal, x, RY+0.47, z);
    add(cyl(0.12,0.5,0.28,12), C.metal, x, RY+0.78, z);
  }
  for(const [x,z] of [[2.6,-23.0],[2.6,-15.0],[2.6,-6.0],[2.6,4.6],[6.2,-18.6],[6.2,0.2],[8.0,-13.2],[8.0,7.9]]){
    add(cyl(0.06,0.06,0.5,8), C.hvacDk, x, RY+0.25, z);
    add(cyl(0.12,0.12,0.04,8), C.hvacDk, x, RY+0.02, z);
  }
  // roof drains
  for(const [x,z] of [[4.5,-18],[4.5,-1.5]]) add(cyl(0.22,0.22,0.06,10), C.hvacDk, x, RY+0.02, z);
  // walkway pads from tower door
  for(let k=0;k<6;k++) B(TX0-1.2-k*0.8,TX0-0.5-k*0.8, RY,RY+0.04, -7.9,-7.1, C.concDk, 0);

  // --- parking: stripes, wheel stops ---
  const LY = G+0.006;
  for(let k=0;k<=16;k++){ const z = -20.1+k*2.7; B(-14.4,-9.4, G,LY, z-0.06,z+0.06, C.line, 0); }
  for(let k=0;k<16;k++){ const z = -20.1+k*2.7+1.35; B(-14.1,-13.9, G,G+0.13, z-0.9,z+0.9, C.conc, 0.02); }
  for(let k=0;k<=7;k++){ const x = -9.4+k*2.7; B(x-0.06,x+0.06, G,LY, 17.6,23.1, C.line, 0); }
  for(let k=0;k<7;k++){ const x = -9.4+k*2.7+1.35; B(x-0.9,x+0.9, G,G+0.13, 22.7,22.9, C.conc, 0.02); }
  // accessible stall hatch (last right-row stall nearest the street) + stop bar at the exit
  for(let k=0;k<6;k++){ const z = 18.0+k*0.9; B(8.15,9.3, G,LY, z-0.05,z+0.05, C.line, 0); }
  B(8.1,8.16, G,LY, 17.6,23.1, C.line, 0);
  B(7.0,7.9, G,LY, 21.2,22.1, C.line, 0);
  B(12.6,12.9, G,LY, 10.9,14.0, C.line, 0);
  // centre line of the driveway
  for(let k=0;k<4;k++) B(1.5+k*3,3.0+k*3, G,LY, 14.05,14.15, C.yellow, 0);
  // ================= STAGE 3: site detail =================
  const ico = (r, det=0) => new THREE.IcosahedronGeometry(r, det);
  // --- front zone: beds, plaza, sidewalk joints, kerb ---
  B(14.8,15, P,P+0.03, -25,10.6, C.stone, 0.01);                          // street kerb
  B(14.8,15, P,P+0.03, 17.6,25, C.stone, 0.01);
  for(let z = -23.2; z < 10.6; z += 1.8) if(z < -11.2 || z > -3.6) B(13.2,14.8, P,P+0.008, z-0.02,z+0.02, C.concDk, 0);
  for(let z = 19.4; z < 25; z += 1.8) B(13.2,14.8, P,P+0.008, z-0.02,z+0.02, C.concDk, 0);
  B(13.18,13.22, P,P+0.008, -25,10.6, C.concDk, 0);
  B(11.8,13.2, P,P+0.02, -13.6,-3.8, C.concDk, 0.01);                      // entry plaza pavers
  for(let z = -13.1; z < -3.8; z += 0.9) B(11.82,13.18, P+0.02,P+0.026, z-0.015,z+0.015, C.conc, 0);
  // foundation planting beds with steel edging and shrubs
  const shrub = (x,y,z,r) => { add(ico(r,0), C.shrub, x, y+r*0.7, z).scale.set(1,0.8,1); };
  const beds = [[-24.6,-20.6],[-13.5,-13.6],[-5,-1.6],[5.4,10.4]];
  for(const [za,zb] of [[-24.6,-20.6],[-3.7,-1.6],[5.4,10.4]]){
    B(X1+0.05,13.0, P,P+0.07, za,zb, C.mulch, 0.01);
    B(12.98,13.06, P,P+0.12, za,zb, C.frame, 0);
    for(let z = za+0.55; z < zb-0.3; z += 0.9) shrub(12.1+((z*7)%2>1?0.35:-0.25), P+0.07, z, 0.42);
  }
  B(X1+0.05,13.0, P,P+0.07, -13.5,-13.0, C.mulch, 0.01);
  // left side strip (grass + shrubs), right walkway bed
  B(X0-1.4,13.2, P,P+0.03, -25,-24.06, C.grass, 0.01);
  for(let x = -2.6; x < 12.6; x += 1.5) if(x < 13) shrub(x, P+0.03, -24.55, 0.36);
  B(X0,X1, P,P+0.07, Z1+0.06,9.85, C.mulch, 0.01);
  for(let x = -1.2; x < 10.8; x += 1.7) if(Math.abs(x-0.8) > 0.5) shrub(x, P+0.07, 9.45, 0.32);
  B(X0-1.4,13.2, P-0.02,P+0.01, 10.5,10.6, C.stone, 0);                    // walk kerb lines
  B(-3.45,-3.35, P-0.02,P+0.01, -25,10.6, C.stone, 0);

  // entrance planters + bollards + bench + litter bin
  for(const z of [-10.6,-4.4]){
    B(12.0,12.9, P,P+0.6, z-0.45,z+0.45, C.concDk, 0.03);
    B(12.08,12.82, P+0.6,P+0.64, z-0.37,z+0.37, C.mulch, 0);
    add(ico(0.42,0), C.shrub2||C.leaf2, 12.45, P+0.95, z).scale.set(1,1.1,1);
  }
  for(let z = -12.9; z <= -4.0; z += 1.45){ add(cyl(0.1,0.1,0.9,10), C.char, 13.05, P+0.45, z); add(cyl(0.11,0.11,0.06,10), C.metal, 13.05, P+0.92, z); }
  B(11.2,11.6, P+0.02,P+0.44, -4.95,-3.85, C.wood, 0.02); B(11.04,11.14, P+0.02,P+0.84, -4.95,-3.85, C.wood, 0.02);
  for(const z of [-4.8,-4.0]) B(11.1,11.55, P+0.02,P+0.4, z-0.05,z+0.05, C.frame, 0);
  add(cyl(0.25,0.25,0.9,10), C.char, 12.6, P+0.45, -12.0); add(cyl(0.27,0.27,0.06,10), C.frame, 12.6, P+0.93, -12.0);
  // bike racks (inverted U) with two bikes, on the plaza
  for(let k=0;k<4;k++){
    const z = -13.25+k*0.75;
    const u = add(new THREE.TorusGeometry(0.38,0.03,6,12,PI), C.metal, 12.4, P+0.45, z);
    for(const s of [-1,1]) add(cyl(0.03,0.03,0.45,6), C.metal, 12.4+s*0.38, P+0.225, z);
  }
  function bike(x,z,col){
    const mt = M(col, {roughness:0.6});
    for(const s of [-1,1]) add(new THREE.TorusGeometry(0.33,0.025,6,16), C.rail, x+s*0.52, P+0.33, z);
    const bar = (x0,y0,x1,y1,m) => { const L = Math.hypot(x1-x0,y1-y0); const b = add(box(L,0.04,0.04,0), m, (x0+x1)/2, (y0+y1)/2, z); b.rotation.z = Math.atan2(y1-y0,x1-x0); };
    bar(x-0.52,P+0.33, x-0.05,P+0.72, mt); bar(x-0.52,P+0.33, x+0.05,P+0.36, mt); bar(x+0.05,P+0.36, x-0.05,P+0.72, mt);
    bar(x-0.05,P+0.72, x+0.38,P+0.76, mt); bar(x+0.38,P+0.76, x+0.52,P+0.33, mt);
    add(box(0.22,0.05,0.1,0), C.rail, x-0.08, P+0.78, z);
    add(box(0.05,0.05,0.45,0), C.rail, x+0.42, P+0.86, z);
    add(box(0.04,0.12,0.04,0), C.rail, x+0.41, P+0.8, z);
  }
  bike(12.4, -12.9, 0xb0402a); bike(12.4, -11.4, 0x2f6f6a);

  // --- street trees (young, staked, in grates) ---
  function tree(x,z,yb,s,grate){
    if(grate) B(x-0.6,x+0.6, yb,yb+0.03, z-0.6,z+0.6, C.frame, 0);
    else B(x-0.5,x+0.5, yb,yb+0.04, z-0.5,z+0.5, C.mulch, 0);
    add(cyl(0.07*s,0.1*s,2.7*s,7), C.trunk, x, yb+1.35*s, z);
    add(ico(1.05*s,1), C.leaf, x, yb+3.1*s, z).scale.set(1,1.05,1);
    add(ico(0.75*s,0), C.leaf2, x+0.35*s, yb+3.7*s, z-0.2*s);
    add(ico(0.7*s,0), C.leaf2, x-0.4*s, yb+2.75*s, z+0.35*s);
    for(const sd of [-1,1]){
      add(cyl(0.03,0.03,1.7,5), C.fence, x, yb+0.85, z+sd*0.38);
      B(x-0.02,x+0.02, yb+1.38,yb+1.43, Math.min(z,z+sd*0.38),Math.max(z,z+sd*0.38), C.rail, 0);
    }
  }
  for(const z of [-22.6,-17.0,-1.2,4.2,8.4]) tree(13.95, z, P, 1, true);
  for(const z of [20.0,23.6]) tree(13.95, z, P, 1, true);
  for(const x of [-12.5,-6.0,0.5,7.0]) tree(x, 23.9, P, 1.0, false);
  tree(10.4, 19.0, P, 0.95, false);

  // --- pedestrian lamps along the sidewalk ---
  function pedLamp(x,z){
    add(cyl(0.16,0.2,0.3,10), C.char, x, P+0.15, z);
    add(cyl(0.06,0.07,3.9,8), C.char, x, P+2.25, z);
    add(cyl(0.2,0.12,0.18,10), C.char, x, P+4.29, z);
    add(cyl(0.15,0.15,0.4,10), C.lamp, x, P+4.58, z);
    add(cyl(0.26,0.2,0.12,10), C.char, x, P+4.84, z);
  }
  for(const z of [-19.8,-14.2,1.6,6.3]) pedLamp(14.5, z);
  // --- parking-lot pole lights ---
  function poleLight(x,z,dx,dz){
    add(cyl(0.28,0.3,0.7,10), C.conc, x, G+0.35, z);
    add(cyl(0.07,0.1,7.2,8), C.char, x, G+0.7+3.6, z);
    const L = 1.3;
    B(Math.min(x,x+dx*L)-0.05,Math.max(x,x+dx*L)+0.05, G+7.75,G+7.87, Math.min(z,z+dz*L)-0.05,Math.max(z,z+dz*L)+0.05, C.char, 0);
    const hx = x+dx*(L+0.3), hz = z+dz*(L+0.3);
    B(hx-0.4,hx+0.4, G+7.68,G+7.9, hz-0.3,hz+0.3, C.char, 0.02);
    B(hx-0.32,hx+0.32, G+7.64,G+7.68, hz-0.22,hz+0.22, C.lamp, 0);
  }
  poleLight(-4.0, 24.05, 0, -1); poleLight(5.5, 24.05, 0, -1);
  poleLight(-14.7, -7.0, 1, 0); poleLight(-14.7, 8.0, 1, 0);

  // --- wood privacy fence along the rear lot line ---
  for(let z = -24.85, i = 0; z < 24.8; z += 2.4, i++){
    const z1 = Math.min(z+2.4, 24.85);
    add(box(0.12,1.95,0.12,0.02), C.fence, -14.85, P+0.975, z);
    B(-14.9,-14.8, P+0.05,P+1.8, z+0.06,z1-0.06, C.fence, 0.01);
    B(-14.93,-14.77, P+1.8,P+1.88, z,z1, C.fence, 0.01);
    for(let k=1;k<6;k++) if(z+k*0.4 < z1-0.15) B(-14.92,-14.78, P+0.1,P+1.75, z+k*0.4-0.01,z+k*0.4+0.01, C.trunk, 0);
  }
  add(box(0.12,1.95,0.12,0.02), C.fence, -14.85, P+0.975, 24.85);

  // --- dumpster enclosure (block walls, steel gates) ---
  {
    const x0 = -14.4, x1 = -10.5, z0 = -24.8, z1 = -20.6, h = 1.9;
    B(x0,x1+1.0, G,G+0.12, z0,z1, C.conc, 0.02);
    B(x0,x0+0.2, G+0.12,h, z0,z1, C.cmu, 0.02);
    B(x0,x1, G+0.12,h, z0,z0+0.2, C.cmu, 0.02); B(x0,x1, G+0.12,h, z1-0.2,z1, C.cmu, 0.02);
    B(x0-0.03,x0+0.23, h,h+0.08, z0-0.03,z1+0.03, C.stone, 0.01);
    B(x0,x1+0.03, h,h+0.08, z0-0.03,z0+0.23, C.stone, 0.01); B(x0,x1+0.03, h,h+0.08, z1-0.23,z1+0.03, C.stone, 0.01);
    for(let y = 0.5; y < h; y += 0.4){ B(x0+0.2,x1, y,y+0.015, z0+0.2,z0+0.21, C.concDk, 0); B(x0+0.2,x1, y,y+0.015, z1-0.21,z1-0.2, C.concDk, 0); }
    for(const [za,zb] of [[z0+0.2,(z0+z1)/2-0.02],[(z0+z1)/2+0.02,z1-0.2]]){
      B(x1-0.06,x1, G+0.25,h-0.1, za,zb, C.char, 0.01);
      for(let z = za+0.18; z < zb-0.1; z += 0.2) B(x1,x1+0.03, G+0.3,h-0.15, z-0.03,z+0.03, C.rail, 0);
    }
    for(const z of [z0+0.2, z1-0.2]) add(cyl(0.05,0.05,h,8), C.rail, x1+0.02, G+h/2+0.06, z);
    add(cyl(0.02,0.02,0.4,6), C.metal, x1+0.05, G+0.22, (z0+z1)/2+0.3);      // cane bolt
    // the dumpster
    const dc = (z0+z1)/2;
    B(-14.0,-11.9, G+0.18,G+1.3, dc-0.95,dc+0.95, C.dumpster, 0.04);
    for(const s of [-1,1]){
      const lid = add(box(1.9,0.06,0.95,0.01), C.rail, -12.95, G+1.36, dc+s*0.48); lid.rotation.z = -0.06;
      B(-13.6,-12.3, G+0.5,G+0.75, dc+s*0.95,dc+s*1.03, C.rail, 0);   // fork pockets
    }
    for(const [x,z] of [[-13.8,dc-0.8],[-13.8,dc+0.8],[-12.1,dc-0.8],[-12.1,dc+0.8]]) add(cyl(0.08,0.08,0.08,8), C.rail, x, G+0.14, z).rotation.x = PI/2;
    // recycling cart
    B(-11.4,-10.75, G+0.12,G+1.1, z1-0.95,z1-0.3, C.dumpster, 0.03); B(-11.45,-10.7, G+1.1,G+1.16, z1-1.0,z1-0.25, C.char, 0.01);
  }

  // --- parked cars ---
  const CARGLASS = M(0x1c2a33, {roughness:0.3});
  function car(x,z,ry,col,kind){
    const g = group(x,G,z); g.rotation.y = ry;
    const body = paint(col), dk = C.frame;
    const L = kind==='truck'?5.7:kind==='suv'?4.85:4.65, W = 1.86, cl = 0.3;
    const hb = kind==='sedan'?0.62:0.78;
    add(box(L,hb,W,0.1), body, 0, cl+hb/2, 0, g);
    const yb = cl+hb;
    let cx0, cx1, tx0, tx1, ch;
    if(kind==='sedan'){ cx0=-1.45; cx1=0.95; tx0=-1.0; tx1=0.35; ch=0.6; }
    else if(kind==='suv'){ cx0=-2.25; cx1=1.0; tx0=-2.2; tx1=0.55; ch=0.78; }
    else { cx0=-0.55; cx1=1.15; tx0=-0.45; tx1=0.75; ch=0.75; }
    K.frustum([[cx0,-0.86],[cx1,-0.86],[cx1,0.86],[cx0,0.86]], [[tx0,-0.74],[tx1,-0.74],[tx1,0.74],[tx0,0.74]], yb, yb+ch, CARGLASS, g);
    add(box(tx1-tx0+0.04,0.07,1.5,0.02), body, (tx0+tx1)/2, yb+ch+0.03, 0, g);
    for(const s of [-1,1]) add(box(0.14,ch-0.04,0.04,0), body, (cx0+cx1)/2-0.15, yb+ch/2, s*0.8, g);   // B-pillar
    if(kind==='truck'){
      for(const s of [-1,1]) add(box(2.9,0.42,0.08,0.02), body, -1.4, yb+0.2, s*0.89, g);
      add(box(0.08,0.42,1.86,0.02), body, -2.82, yb+0.2, 0, g);
      add(box(2.8,0.05,1.7,0), dk, -1.4, yb+0.02, 0, g);
    }
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const wx = sx*(L/2-(kind==='truck'?1.0:0.85));
      add(cyl(0.34,0.34,0.24,12), mats.rubber, wx, 0.34, sz*(W/2-0.1), g).rotation.x = PI/2;
      add(cyl(0.19,0.19,0.03,10), C.metal, wx, 0.34, sz*(W/2+0.035), g).rotation.x = PI/2;
    }
    add(box(0.12,0.2,W+0.02,0.03), dk, L/2, cl+0.12, 0, g);
    add(box(0.12,0.2,W+0.02,0.03), dk, -L/2, cl+0.12, 0, g);
    add(box(0.04,0.18,0.8,0), dk, L/2+0.02, cl+hb*0.6, 0, g);
    for(const s of [-1,1]){
      add(box(0.04,0.12,0.36,0), mats.lamp, L/2+0.02, cl+hb*0.72, s*0.66, g);
      add(box(0.04,0.13,0.3,0), mats.red, -L/2-0.02, cl+hb*0.72, s*0.7, g);
      add(box(0.18,0.11,0.1,0), body, cx1-0.08, yb+0.08, s*0.98, g);
    }
    add(box(0.03,0.15,0.32,0), C.line, -L/2-0.07, cl+0.32, 0, g);
  }
  const RZ = k => -20.1+1.35+k*2.7;
  [[1,0x8e1f1f,'sedan'],[2,0xd5d6d2,'suv'],[4,0x2a2c30,'truck'],[7,0x6f7478,'sedan'],[8,0x1f3a5a,'suv'],[11,0xe8e6df,'sedan'],[13,0x4a5a3a,'truck'],[15,0x9a9c9e,'suv']]
    .forEach(([k,c,t]) => car(t==='truck'?-11.7:-11.85, RZ(k), PI, c, t));
  const XR = k => -9.4+1.35+k*2.7;
  [[0,0x222326,'suv'],[2,0xb9b2a2,'sedan'],[3,0x7a2430,'suv'],[5,0x5c6a75,'sedan']]
    .forEach(([k,c,t]) => car(XR(k), 20.25, PI/2, c, t));

  // --- accessible-stall sign, monument sign, transformer, hydrant ---
  add(cyl(0.04,0.04,2.2,6), C.metal, 8.15, P+1.1, 23.4);
  B(8.0,8.3, P+1.65,P+2.1, 23.36,23.44, C.line, 0);
  B(8.04,8.26, P+1.7,P+2.05, 23.34,23.36, C.char, 0);
  // monument sign: brick base, blank panel, team stripe
  B(12.2,12.8, P,P+0.6, 18.0,21.0, C.brick, 0.03);
  B(12.3,12.7, P+0.6,P+1.7, 18.15,20.85, C.char, 0.03);
  B(12.7,12.74, P+0.8,P+1.4, 18.4,20.6, C.white, 0);
  B(12.7,12.76, P+1.45,P+1.6, 18.4,20.6, team, 0);
  B(12.15,12.85, P+1.7,P+1.8, 18.1,20.9, C.coping, 0.01);
  // pad-mounted transformer + guard posts
  B(9.9,11.5, P,P+0.15, 21.0,22.8, C.conc, 0.02);
  B(10.1,11.3, P+0.15,P+1.35, 21.3,22.5, C.dumpster, 0.03);
  B(11.3,11.33, P+0.4,P+1.1, 21.5,22.3, C.char, 0);
  for(const z of [21.0, 22.8]) add(cyl(0.08,0.08,1.0,8), C.yellow, 11.75, P+0.5, z);
  // fire hydrant at the driveway
  add(cyl(0.11,0.13,0.55,10), C.red || mats.red, 14.4, P+0.28, 9.9);
  add(cyl(0.13,0.1,0.1,10), mats.red, 14.4, P+0.6, 9.9);
  add(cyl(0.05,0.05,0.38,8), mats.red, 14.4, P+0.38, 9.9).rotation.x = PI/2;
  // electric meter bank + gas meters on the right end wall
  {
    const g = face('R');
    LB(g,2.9,1.6,0.9,2.4,0,0.25,C.metal,0.02);
    for(let k=0;k<4;k++) for(let r=0;r<2;r++) add(cyl(0.09,0.09,0.06,10), glass, 2.35+k*0.37, 1.3+r*0.7, 0.28, g).rotation.x = PI/2;
    LB(g,2.9,1.7,2.4,2.48,0,0.3,C.metal,0);
    add(cyl(0.05,0.05,0.9,6), C.frame, 2.2, P+0.45+0.2, 0.12, g);
    for(let k=0;k<3;k++){ LB(g,6.4+k*0.55,0.36,0.75,1.15,0.05,0.35,C.alu,0.02); add(cyl(0.025,0.025,0.5,6), C.yellow, 6.4+k*0.55, P+0.25, 0.2, g); }
    LB(g,6.95,1.8,0.6,0.66,0,0.25,C.yellow,0);
  }
  // wall packs over doors / along the walls
  for(const side of ['B','L','R']){
    const g = face(side);
    const us = side==='B' ? [-20.5,-13.5,0,6] : [-2.6+0.8, 6.3].map(v => side==='R'? v : -v);
    us.forEach(u => { LB(g,u,0.35,3.05,3.35,0,0.22,C.char,0.02); LB(g,u,0.28,3.02,3.05,0.04,0.2,C.lamp,0); });
  }
}});
