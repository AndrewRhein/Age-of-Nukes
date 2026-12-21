// Apartment complex (standalone RTS copy) — one bold seven-storey US apartment block that fills its lot.
// Lot: x -15..15 (front/street at +X), z -25..25. Building: x -11.5..11.5, z -22..22 with balconies,
// a front lobby tower, a rear stair tower and two end stair towers. Roof ~23.2 m, towers to ~28 m.
registerVehicle({ id:'flats-rts', name:'Apartment complex (standalone)', nation:'United States', role:'Dense housing that raises the population cap', build(K){
  const {THREE, add, box, cyl, paint, M, mats} = K;
  const PI = Math.PI;

  // ---------- materials ----------
  const C = {
    brick:  paint(0x8c4a36), brickDk: paint(0x6b3628), white: paint(0xe2dfd6), char: paint(0x464a4f),
    wood:   paint(0xa86f3c), stone: paint(0xcdc5b3), conc: paint(0xb9b5ab), concDk: paint(0x9d998f),
    roof:   paint(0x8e918f), coping: M(0x8b8e91, {roughness:0.5}), frame: M(0x2a2b2d), rail: M(0x232425, {roughness:0.6}),
    metal:  M(0x9a9d9f, {roughness:0.45}), alu: M(0xb4b7b9, {roughness:0.4}),
    hvac:   paint(0xc9c8bf), hvacDk: M(0x3a3c3e), yellow: M(0xd6ae35),
  };
  const glass = mats.glass, team = mats.team;

  // ---------- key dimensions ----------
  const X0 = -11.5, X1 = 11.5, Z0 = -22, Z1 = 22;      // main block
  const P = 0.25;                                        // pad top
  const Y_BR0 = 0.55, Y_BELT = 4.0, Y_UP = 4.25;
  const FL = [Y_UP, 7.4, 10.55, 13.7, 16.85, 20.0, 23.15];   // upper floor lines ... roof
  const NF = FL.length - 1;                              // 6 upper floors
  const Y_ROOF = FL[NF], Y_PAR = Y_ROOF + 0.85;
  const BAND0 = Y_ROOF + 0.12, BAND1 = Y_PAR - 0.12;     // team fascia band
  // towers
  const LT = {x0:8.5, x1:13.6, z0:-3, z1:3, h:28.4};     // front lobby tower
  const RT = {x0:-13.6, x1:-8.5, z0:-3, z1:3, h:27.6};   // rear stair tower
  const ET = {x0:-2.5, x1:2.5, din:19.5, dout:23.6, h:27.6};   // end stair towers (|z|)

  function B(x0,x1,y0,y1,z0,z1,mat,bev,parent){
    return add(box(x1-x0, y1-y0, z1-z0, bev===undefined?0.04:bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, parent||K.root);
  }

  // ================= pad and masses =================
  B(-15,15, 0,P, -25,25, C.conc, 0.03);                                   // thin lot pad
  B(-14.9,14.9, P,P+0.02, -24.9,-24.88, C.concDk, 0);                     // pad edge reveal
  B(X0-0.08,X1+0.08, P,Y_BR0, Z0-0.08,Z1+0.08, C.concDk, 0.03);           // plinth
  B(X0,X1, Y_BR0,Y_BELT, Z0,Z1, C.brick);                                 // brick ground floor
  B(X0-0.12,X1+0.12, Y_BELT,Y_UP, Z0-0.12,Z1+0.12, C.stone, 0.03);        // cast-stone belt
  B(X0,X1, Y_UP,Y_ROOF, Z0,Z1, C.white);                                  // upper floors
  const pr = 0.35;
  B(X0,X1, Y_ROOF,Y_PAR, Z0,Z0+pr, C.white); B(X0,X1, Y_ROOF,Y_PAR, Z1-pr,Z1, C.white);
  B(X0,X0+pr, Y_ROOF,Y_PAR, Z0+pr,Z1-pr, C.white); B(X1-pr,X1, Y_ROOF,Y_PAR, Z0+pr,Z1-pr, C.white);
  B(X0-0.06,X1+0.06, Y_PAR,Y_PAR+0.12, Z0-0.06,Z0+pr+0.06, C.coping, 0.02); B(X0-0.06,X1+0.06, Y_PAR,Y_PAR+0.12, Z1-pr-0.06,Z1+0.06, C.coping, 0.02);
  B(X0-0.06,X0+pr+0.06, Y_PAR,Y_PAR+0.12, Z0+pr,Z1-pr, C.coping, 0.02); B(X1-pr-0.06,X1+0.06, Y_PAR,Y_PAR+0.12, Z0+pr,Z1-pr, C.coping, 0.02);
  B(X0+pr,X1-pr, Y_ROOF,Y_ROOF+0.06, Z0+pr,Z1-pr, C.roof, 0.01);           // membrane
  const RY = Y_ROOF+0.06;
  for(let z = Z0+pr+3.0; z < Z1-pr-1; z += 3.0) B(X0+pr,X1-pr, RY,RY+0.015, z-0.03,z+0.03, C.concDk, 0);   // membrane seams

  // towers (brick, rising above the roof)
  function tower(x0,x1,z0,z1,h){
    B(x0-0.08,x1+0.08, P,Y_BR0, z0-0.08,z1+0.08, C.concDk, 0.03);
    B(x0,x1, Y_BR0,h, z0,z1, C.brick);
    B(x0-0.1,x1+0.1, h,h+0.14, z0-0.1,z1+0.1, C.coping, 0.02);
    B(x0-0.06,x1+0.06, h-1.1,h-0.85, z0-0.06,z1+0.06, C.brickDk, 0.01);   // soldier course
    B(x0-0.04,x1+0.04, Y_BELT,Y_UP, z0-0.04,z1+0.04, C.stone, 0.02);     // belt carried round
  }
  tower(LT.x0,LT.x1,LT.z0,LT.z1,LT.h);
  tower(RT.x0,RT.x1,RT.z0,RT.z1,RT.h);
  tower(ET.x0,ET.x1,ET.din,ET.dout,ET.h);
  tower(ET.x0,ET.x1,-ET.dout,-ET.din,ET.h);
  // team bands on all four faces of every tower
  function towerBands(x0,x1,z0,z1,y0,y1){
    B(x1,x1+0.05, y0,y1, z0+0.25,z1-0.25, team, 0.01); B(x0-0.05,x0, y0,y1, z0+0.25,z1-0.25, team, 0.01);
    B(x0+0.25,x1-0.25, y0,y1, z0-0.05,z0, team, 0.01); B(x0+0.25,x1-0.25, y0,y1, z1,z1+0.05, team, 0.01);
  }
  towerBands(LT.x0,LT.x1,LT.z0,LT.z1, LT.h-0.75, LT.h-0.15);
  towerBands(RT.x0,RT.x1,RT.z0,RT.z1, RT.h-0.75, RT.h-0.15);
  towerBands(ET.x0,ET.x1,ET.din,ET.dout, ET.h-0.75, ET.h-0.15);
  towerBands(ET.x0,ET.x1,-ET.dout,-ET.din, ET.h-0.75, ET.h-0.15);

  // ================= facades =================
  // facade group: local x = u along the wall, y up, local z = d outward from the face
  function face(side, off){
    off = off || 0;
    const g = new THREE.Group(); K.root.add(g);
    if(side==='F'){ g.position.set(X1+off,0,0); g.rotation.y = PI/2; }
    if(side==='B'){ g.position.set(X0-off,0,0); g.rotation.y = -PI/2; }
    if(side==='R'){ g.position.set(0,0,Z1+off); }
    if(side==='L'){ g.position.set(0,0,Z0-off); g.rotation.y = PI; }
    return g;
  }
  function LB(g,u,w,y0,y1,d0,d1,mat,bev){ return add(box(w,y1-y0,d1-d0,bev===undefined?0.03:bev), mat, u,(y0+y1)/2,(d0+d1)/2, g); }
  function win(g,u,y0,w,h,d,o={}){
    const fr = 0.08, fd = 0.1;
    LB(g,u,w-0.04,y0,y0+h,d,d+0.04,glass,0);
    LB(g,u,w,y0+h-fr,y0+h,d,d+fd,C.frame,0);
    LB(g,u,w,y0,y0+fr,d,d+fd,C.frame,0);
    LB(g,u-w/2+fr/2,fr,y0+fr,y0+h-fr,d,d+fd,C.frame,0);
    LB(g,u+w/2-fr/2,fr,y0+fr,y0+h-fr,d,d+fd,C.frame,0);
    if(w > 1.3) LB(g,u,0.06,y0+fr,y0+h-fr,d,d+fd*0.8,C.frame,0);
    if(o.transom) LB(g,u,w-2*fr,y0+h*0.7,y0+h*0.7+0.06,d,d+fd*0.8,C.frame,0);
    if(o.sill !== null) LB(g,u,w+0.16,y0-0.08,y0,d,d+0.18,o.sill||C.frame,0);
    if(o.head) LB(g,u,w+0.3,y0+h,y0+h+0.26,d,d+0.05,o.head,0);
  }
  function balcony(g,u,yF,w,dep,d){
    const yS = yF+0.05, H = 1.07, e = d+dep;
    LB(g,u,w,yF-0.16,yS,d,e,C.conc,0.02);
    LB(g,u,w+0.04,yF-0.18,yF-0.01,e-0.05,e+0.02,C.char,0.01);
    for(const pu of [u-w/2+0.035, u+w/2-0.035]) LB(g,pu,0.06,yS,yS+H,e-0.09,e-0.03,C.rail,0);
    LB(g,u,w,yS+H-0.06,yS+H,e-0.1,e-0.02,C.rail,0);
    LB(g,u,w-0.04,yS+0.08,yS+0.12,e-0.07,e-0.04,C.rail,0);
    for(const s of [-1,1]){
      const pu = u+s*(w/2-0.035);
      LB(g,pu,0.06,yS+H-0.06,yS+H,d,e-0.06,C.rail,0);
      LB(g,pu,0.03,yS+0.08,yS+0.12,d,e-0.06,C.rail,0);
      for(let dd = d+0.25; dd < e-0.15; dd += 0.25) LB(g,pu,0.025,yS+0.12,yS+H-0.06,dd-0.012,dd+0.012,C.rail,0);
    }
    for(let pu = u-w/2+0.22; pu < u+w/2-0.14; pu += 0.22) LB(g,pu,0.025,yS+0.12,yS+H-0.06,e-0.067,e-0.043,C.rail,0);
  }
  function downspout(g,u){
    LB(g,u,0.32,Y_ROOF+0.1,Y_ROOF+0.34,0,0.28,C.coping,0);              // scupper
    LB(g,u,0.4,Y_ROOF-0.5,Y_ROOF+0.05,0.02,0.34,C.coping,0.02);         // conductor head
    add(cyl(0.07,0.07,Y_ROOF-0.5-P,8), C.coping, u, (Y_ROOF-0.5+P)/2, 0.18, g);
    for(let y = 2.2; y < Y_ROOF-1; y += 3.15) LB(g,u,0.2,y,y+0.07,0,0.27,C.coping,0);
    LB(g,u,0.2,P,P+0.2,0.1,0.44,C.coping,0);                            // shoe
  }
  function wallPack(g,u,y,d){ LB(g,u,0.36,y,y+0.3,d,d+0.22,C.char,0.02); LB(g,u,0.28,y-0.03,y,d+0.04,d+0.2,mats.lamp,0); }

  // --- long sides: front (F) and back (B) are built alike so the block reads the same from any side ---
  const BAYS = [[-22,-18.2,'P'],[-18.2,-14.4,'B'],[-14.4,-10.6,'B'],[-10.6,-6.8,'B'],[-6.8,-3,'P'],
                [3,6.8,'P'],[6.8,10.6,'B'],[10.6,14.4,'B'],[14.4,18.2,'B'],[18.2,22,'P']];
  for(const side of ['F','B']){
    const g = face(side), U = side==='F' ? (z => -z) : (z => z);
    BAYS.forEach(([z0,z1,type]) => {
      const u = U((z0+z1)/2), bw = z1-z0;
      // ground floor: tall windows with brick heads and stone sills, brick piers between bays
      if(type==='B'){
        win(g,u-0.85,1.2,1.3,2.1,0,{head:C.brickDk, sill:C.stone});
        win(g,u+0.85,1.2,1.3,2.1,0,{head:C.brickDk, sill:C.stone});
      } else {
        win(g,u,1.2,2.0,2.1,0,{head:C.brickDk, sill:C.stone, transom:true});
      }
      LB(g,U(z0)+(side==='F'?-0.2:0.2),0.4,Y_BR0,Y_BELT,0,0.12,C.brickDk,0.02);  // pier
      if(type==='P'){
        LB(g,u,bw-0.4,Y_UP,Y_PAR,0,0.5,C.char);
        LB(g,u,bw-0.28,Y_PAR,Y_PAR+0.12,-0.06,0.56,C.coping,0.02);
        for(let f=0; f<NF; f++){
          win(g,u,FL[f]+0.85,2.3,1.75,0.5,{transom:true});
          if(f>0) LB(g,u,bw-0.4,FL[f]-0.02,FL[f]+0.02,0.5,0.53,C.frame,0);
        }
        for(const s of [-1,1]) LB(g,u+s*1.3,0.04,Y_UP+0.1,Y_ROOF,0.5,0.53,C.frame,0);   // panel reveals
        LB(g,u,bw-0.6,BAND0,BAND1,0.5,0.56,team,0.01);
      } else {
        for(let f=0; f<NF; f++){
          LB(g,u,3.3,FL[f]+0.03,FL[f+1]-0.03,0,0.05,C.wood,0.01);
          for(let k=1;k<6;k++) LB(g,u-1.65+k*0.55,0.02,FL[f]+0.05,FL[f+1]-0.05,0.05,0.07,C.brickDk,0);  // cladding joints
          win(g,u,FL[f]+0.1,2.0,2.3,0.07,{sill:null, transom:true});
          balcony(g,u,FL[f],3.2,1.45,0.07);
        }
        LB(g,u,bw-0.3,BAND0,BAND1,0,0.06,team,0.01);
      }
    });
    // floor-line reveals across the white field
    for(const [za,zb] of [[-18.2,-6.8],[6.8,18.2]]){
      for(let f=1; f<NF; f++) LB(g,U((za+zb)/2),zb-za,FL[f]-0.02,FL[f]+0.02,0,0.025,C.frame,0);
    }
    // wall packs at ground floor
    for(const z of [-18.2,-10.6,10.6,18.2]) wallPack(g,U(z),3.3,0);
  }

  // --- front lobby tower: storefront, canopy, stair glazing, sign, rooftop penthouse ---
  {
    const g = face('F'), d = LT.x1-X1, uc = 0;
    LB(g,uc,4.4,Y_BR0,3.4,d,d+0.04,glass,0);
    for(const uu of [-2.12,-1.1,-0.5,0.5,1.1,2.12]) LB(g,uu,0.1,Y_BR0,3.4,d,d+0.15,C.alu,0);
    for(const yy of [Y_BR0+0.05, 2.65, 3.36]) LB(g,uc,4.4,yy-0.05,yy+0.05,d,d+0.15,C.alu,0);
    LB(g,uc,0.05,Y_BR0,2.6,d,d+0.13,C.alu,0);
    for(const s of [-1,1]){ LB(g,uc+s*0.2,0.05,1.1,1.85,d+0.11,d+0.16,C.metal,0); LB(g,uc+s*0.2,0.05,1.2,1.26,d+0.04,d+0.12,C.metal,0); LB(g,uc+s*0.2,0.05,1.7,1.76,d+0.04,d+0.12,C.metal,0); }
    LB(g,uc,4.8,3.4,3.7,d,d+0.06,C.char,0);
    // canopy with team edge and tie rods
    LB(g,uc,5.2,3.7,3.86,d,d+1.15,C.char,0.02);
    LB(g,uc,5.24,3.6,3.94,d+1.1,d+1.22,team,0.01);
    for(const s of [-1,1]) LB(g,uc+s*2.62,0.07,3.6,3.94,d,d+1.22,team,0.01);
    for(const s of [-1,1]){
      const rod = add(cyl(0.03,0.03,1.75,6), C.metal, uc+s*2.1, 4.55, d+0.55, g);
      rod.rotation.x = Math.atan2(-1.1, 1.45);
      LB(g,uc+s*2.1,0.16,5.15,5.35,d,d+0.07,C.metal,0);
    }
    for(let k=0;k<3;k++) add(cyl(0.11,0.13,0.06,10), mats.lamp, uc-1.5+k*1.5, 3.67, d+0.6, g);
    // full-height stair glazing with landing mullions
    const y0 = 4.6, y1 = LT.h-1.4;
    LB(g,uc,1.6,y0,y1,d,d+0.04,glass,0);
    for(const s of [-1,1]) LB(g,uc+s*0.78,0.1,y0,y1,d,d+0.13,C.frame,0);
    const nM = 12;
    for(let k=0;k<=nM;k++){ const y = y0+(y1-y0)*k/nM; LB(g,uc,1.66,y-0.05,y+0.05,d,d+0.13,C.frame,0); }
    // flanking narrow windows per floor
    for(let f=0; f<NF; f++) for(const s of [-1,1]) win(g,uc+s*1.85,FL[f]+0.9,0.7,1.6,d,{sill:C.stone});
    // blank name sign + brick soldier band
    LB(g,uc,3.6,y1+0.15,y1+0.95,d,d+0.07,C.white,0.01);
    LB(g,uc,3.3,y1+0.3,y1+0.8,d+0.07,d+0.09,C.char,0);
    for(let k=0;k<2;k++) LB(g,uc-0.3*k,k?2.2:2.8,y1+0.43+k*0.18,y1+0.53+k*0.18,d+0.09,d+0.11,C.white,0);
    // side faces of the lobby tower: windows per floor
    for(const zs of [-1,1]){
      const gs = new THREE.Group(); K.root.add(gs);
      gs.position.set(0,0,zs>0?LT.z1:LT.z0); if(zs<0) gs.rotation.y = PI;
      const us = zs>0 ? [12.6] : [-12.6];
      for(let f=0; f<NF; f++) us.forEach(u => win(gs,u,FL[f]+0.9,0.9,1.6,0,{sill:C.stone}));
      us.forEach(u => win(gs,u,1.2,0.9,2.0,0,{head:C.brickDk, sill:C.stone}));
    }
    // rooftop penthouse (elevator overrun) with louvres and team band
    const px0 = 9.0, px1 = 12.4, pz0 = -2.2, pz1 = 2.2, ph0 = LT.h+0.14, ph1 = LT.h+2.2;
    B(px0,px1, ph0,ph1, pz0,pz1, C.char, 0.04);
    B(px0-0.08,px1+0.08, ph1,ph1+0.12, pz0-0.08,pz1+0.08, C.coping, 0.02);
    for(const z of [pz0-0.05, pz1]){
      for(let k=0;k<6;k++) B(px0+0.4,px1-0.4, ph0+0.4+k*0.18,ph0+0.48+k*0.18, z,z+0.05, C.metal, 0);
    }
    B(px1,px1+0.05, ph1-0.6,ph1-0.15, pz0+0.2,pz1-0.2, team, 0.01);
    B(px0-0.05,px0, ph1-0.6,ph1-0.15, pz0+0.2,pz1-0.2, team, 0.01);
    // antenna mast on the penthouse
    add(cyl(0.12,0.15,0.2,8), C.metal, 10.2, ph1+0.22, 1.4);
    add(cyl(0.04,0.05,3.2,6), C.metal, 10.2, ph1+1.9, 1.4);
    add(box(0.5,0.08,0.08,0), C.metal, 10.2, ph1+2.9, 1.4);
    add(cyl(0.06,0.06,0.12,6), mats.red, 10.2, ph1+3.56, 1.4);
  }

  // --- rear stair tower: exit door, canopy, stair windows ---
  {
    const g = face('B'), d = X0-RT.x0, u = 0;
    LB(g,u,1.2,Y_BR0,2.8,d,d+0.06,C.char,0.01);
    LB(g,u,1.4,2.8,2.92,d,d+0.09,C.frame,0);
    LB(g,u,0.2,1.25,1.31,d+0.06,d+0.14,C.metal,0);
    LB(g,u,2.2,3.0,3.14,d,d+1.0,C.char,0.01);
    LB(g,u,2.24,2.92,3.2,d+0.95,d+1.04,team,0.01);
    LB(g,u,2.4,P,P+0.12,d,d+1.4,C.conc,0.01);
    wallPack(g,u+1.2,2.5,d);
    for(let f=0; f<NF; f++){ win(g,u,FL[f]+0.9,1.0,1.8,d,{sill:C.stone}); for(const s of [-1,1]) win(g,u+s*1.7,FL[f]+0.9,0.6,1.6,d,{sill:C.stone}); }
    for(let f=1; f<NF; f++) LB(g,u,5.4,FL[f]-0.03,FL[f]+0.03,d,d+0.04,C.brickDk,0);
    for(const zs of [-1,1]){
      const gs = new THREE.Group(); K.root.add(gs);
      gs.position.set(0,0,zs>0?RT.z1:RT.z0); if(zs<0) gs.rotation.y = PI;
      const uu = zs>0 ? -12.6 : 12.6;
      for(let f=0; f<NF; f++) win(gs,uu,FL[f]+0.9,0.9,1.6,0,{sill:C.stone});
    }
  }

  // --- end walls with stair towers ---
  for(const side of ['L','R']){
    const g = face(side), U = side==='R' ? (x => x) : (x => -x);
    const us = [-9.6,-6.8,-4.2,4.2,6.8,9.6].map(U);
    us.forEach(u => win(g,u,1.2,1.5,2.1,0,{head:C.brickDk, sill:C.stone, transom:true}));
    for(const xw of [-6.8,6.8]) LB(g,U(xw),2.8,Y_UP,Y_ROOF,0,0.06,C.wood,0.01);
    for(let f=0; f<NF; f++) us.forEach(u => win(g,u,FL[f]+0.85,1.5,1.75,(Math.abs(Math.abs(u)-6.8)<0.1)?0.06:0,{transom:true}));
    for(let f=1; f<NF; f++) for(const [xa,xb] of [[-11.5,-8.3],[-5.3,-2.5],[2.5,5.3],[8.3,11.5]]) LB(g,U((xa+xb)/2),xb-xa,FL[f]-0.02,FL[f]+0.02,0,0.025,C.frame,0);
    for(const [xa,xb] of [[-11.2,-2.8],[2.8,11.2]]) LB(g,U((xa+xb)/2),xb-xa,BAND0,BAND1,0,0.06,team,0.01);
    downspout(g,U(-10.9)); downspout(g,U(10.9));
    wallPack(g,U(-8.2),3.3,0); wallPack(g,U(8.2),3.3,0);
    // the end stair tower's outer face: glazing strip, door, small canopy
    const gt = face(side, ET.dout-Z1), y0 = 4.6, y1 = ET.h-1.4;
    LB(gt,0,1.4,y0,y1,0,0.04,glass,0);
    for(const s of [-1,1]) LB(gt,s*0.68,0.1,y0,y1,0,0.13,C.frame,0);
    for(let k=0;k<=12;k++){ const y = y0+(y1-y0)*k/12; LB(gt,0,1.46,y-0.05,y+0.05,0,0.13,C.frame,0); }
    LB(gt,0,1.2,Y_BR0,2.8,0,0.06,C.char,0.01);
    LB(gt,0,1.4,2.8,2.92,0,0.09,C.frame,0);
    LB(gt,0,2.0,3.0,3.14,0,0.9,C.char,0.01);
    LB(gt,0,2.04,2.92,3.2,0.85,0.94,team,0.01);
    LB(gt,0,2.2,P,P+0.12,0,1.2,C.conc,0.01);
    for(const s of [-1,1]) for(let f=0; f<NF; f++) win(gt,s*1.7,FL[f]+0.9,0.6,1.6,0,{sill:C.stone});
    // tower side faces: narrow windows
    for(const xs of [-1,1]){
      const gs = new THREE.Group(); K.root.add(gs);
      const zc = side==='R' ? (ET.din+ET.dout)/2 : -(ET.din+ET.dout)/2;
      gs.position.set(xs>0?ET.x1:ET.x0,0,0); gs.rotation.y = xs>0 ? PI/2 : -PI/2;
      const uu = xs>0 ? -(zc+0.8) : (zc+0.8);
      for(let f=0; f<NF; f++) win(gs,uu,FL[f]+0.9,0.7,1.6,0,{sill:C.stone});
    }
  }

  // --- roof access doors on the inner faces of the towers ---
  function roofDoor(x,z,rot){
    const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = rot; K.root.add(g);
    LB(g,0,1.1,RY,RY+2.2,0,0.07,C.char,0.01);
    LB(g,0,1.3,RY+2.2,RY+2.32,0,0.1,C.frame,0);
    LB(g,0.4,0.18,RY+1.0,RY+1.06,0.07,0.14,C.metal,0);
    LB(g,0,1.6,RY,RY+0.16,0,0.9,C.concDk,0.01);
    add(cyl(0.12,0.16,0.18,8), C.frame, 0, RY+2.6, 0.1, g).rotation.x = PI/2;
  }
  roofDoor(LT.x0, 1.6, -PI/2);
  roofDoor(RT.x1, -1.6, PI/2);
  roofDoor(-1.2, ET.din, PI);
  roofDoor(1.2, -ET.din, 0);
  // tower louvres above the roof
  for(const [x,z0,z1] of [[LT.x0,-2.2,-0.4],[RT.x1,0.4,2.2]]){
    const xo = x===LT.x0 ? x-0.05 : x;
    B(xo,xo+0.05, RY+0.8,RY+2.0, z0,z1, C.metal, 0);
    for(let k=0;k<5;k++) B(x===LT.x0?xo-0.04:xo+0.05, x===LT.x0?xo:xo+0.09, RY+0.9+k*0.22,RY+0.98+k*0.22, z0+0.08,z1-0.08, C.coping, 0);
  }

  // ================= rooftop equipment =================
  function condenser(x,z){
    B(x-0.45,x+0.45, RY,RY+0.12, z-0.4,z-0.3, C.hvacDk, 0);
    B(x-0.45,x+0.45, RY,RY+0.12, z+0.3,z+0.4, C.hvacDk, 0);
    B(x-0.42,x+0.42, RY+0.12,RY+0.92, z-0.42,z+0.42, C.hvac, 0.03);
    B(x-0.44,x+0.44, RY+0.2,RY+0.82, z-0.36,z+0.36, C.hvacDk, 0);
    add(cyl(0.33,0.33,0.05,14), C.hvacDk, x, RY+0.94, z);
    add(cyl(0.08,0.08,0.06,8), C.metal, x, RY+0.98, z);
    B(x+0.4,x+0.48, RY+0.3,RY+0.5, z-0.3,z-0.2, C.metal, 0);
  }
  const cz = [];
  for(let z = -18.4; z <= -4.6; z += 1.38) cz.push(z);
  for(let z = 4.6; z <= 18.4; z += 1.38) cz.push(z);
  for(const z of cz) for(const x of [-6.9,-5.5,5.5,6.9]) condenser(x, z);
  // refrigerant line racks
  for(const xr of [-4.75, 4.75]) for(const [za,zb] of [[-19,-4],[4,19]]){
    B(xr-0.05,xr+0.05, RY,RY+0.3, za,zb, C.hvacDk, 0);
    for(let z = za+0.3; z < zb; z += 1.4) B(xr-0.1,xr+0.1, RY,RY+0.06, z-0.15,z+0.15, C.frame, 0);
    B(xr-0.06,xr+0.06, RY+0.3,RY+0.36, za,zb, C.metal, 0);
  }
  // corridor make-up air units on curbs
  for(const z of [-11.5, 11.5]){
    B(-1.6,1.6, RY,RY+0.4, z-1.0,z+1.0, C.hvacDk, 0.02);
    B(-1.5,1.5, RY+0.4,RY+1.7, z-0.95,z+0.95, C.hvac, 0.04);
    for(let k=0;k<7;k++) B(-1.35+k*0.4,-1.1+k*0.4, RY+0.6,RY+1.5, z+0.95,z+1.0, C.hvacDk, 0);
    B(1.5,2.0, RY+0.7,RY+1.5, z-0.65,z+0.65, C.hvac, 0.02);
    for(const x of [-0.75, 0.75]) add(cyl(0.32,0.32,0.12,12), C.hvacDk, x, RY+1.76, z);
    B(-1.52,1.52, RY+1.7,RY+1.76, z-0.97,z+0.97, C.coping, 0.01);
  }
  // exhaust fans and plumbing vents
  for(const [x,z] of [[-9.0,-20.0],[9.0,-20.0],[-9.0,20.0],[9.0,20.0],[-2.0,-6.0],[2.0,6.0],[-9.4,-9.0],[9.4,9.0],[-9.4,9.0],[9.4,-9.0]]){
    B(x-0.4,x+0.4, RY,RY+0.3, z-0.4,z+0.4, C.hvac, 0.02);
    add(cyl(0.22,0.22,0.35,12), C.metal, x, RY+0.47, z);
    add(cyl(0.12,0.5,0.28,12), C.metal, x, RY+0.78, z);
  }
  for(const [x,z] of [[-3.2,-20.5],[3.2,-16.0],[-3.2,-2.0],[3.2,2.0],[-3.2,16.0],[3.2,20.5],[0,-17.5],[0,17.5],[-10.2,-14.5],[10.2,14.5],[-10.2,14.5],[10.2,-14.5]]){
    add(cyl(0.07,0.07,0.55,8), C.hvacDk, x, RY+0.27, z);
    add(cyl(0.13,0.13,0.04,8), C.hvacDk, x, RY+0.02, z);
  }
  for(const [x,z] of [[0,-8],[0,8],[-9,0],[9,-6]]) add(cyl(0.24,0.24,0.06,10), C.hvacDk, x, RY+0.02, z);
  // walkway pads linking the tower doors
  for(let k=0;k<7;k++){ const x = LT.x0-1.0-k*0.9; B(x-0.35,x+0.35, RY,RY+0.05, 1.2,2.0, C.concDk, 0); }
  for(let k=0;k<7;k++){ const x = RT.x1+1.0+k*0.9; B(x-0.35,x+0.35, RY,RY+0.05, -2.0,-1.2, C.concDk, 0); }
  for(let k=0;k<6;k++){ const z = ET.din-1.0-k*0.9; B(-1.6,-0.8, RY,RY+0.05, z-0.35,z+0.35, C.concDk, 0); }
  for(let k=0;k<6;k++){ const z = -ET.din+1.0+k*0.9; B(0.8,1.6, RY,RY+0.05, z-0.35,z+0.35, C.concDk, 0); }
  // roof ladders up the end stair towers (rails on stand-off brackets, inner face)
  for(const zs of [-1,1]){
    const za = zs*ET.din - zs*0.2, zb = zs*ET.din - zs*0.14, lo = Math.min(za,zb), hi = Math.max(za,zb);
    const xr = zs>0 ? [1.3,1.9] : [-1.9,-1.3];
    for(const xs of xr){
      B(xs-0.03,xs+0.03, RY,ET.h+0.6, lo,hi, C.metal, 0);
      for(const y of [RY+0.6, ET.h-1.4]) B(xs-0.03,xs+0.03, y,y+0.08, Math.min(zs*ET.din,za),Math.max(zs*ET.din,za), C.metal, 0);
    }
    for(let y = RY+0.4; y < ET.h+0.4; y += 0.32) B(xr[0],xr[1], y,y+0.04, lo,hi, C.metal, 0);
  }
}});
