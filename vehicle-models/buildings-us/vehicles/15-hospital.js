// Hospital — modern American community hospital (economy building, United States)
// Lot 46 m (X, street/front at +X) × 36 m (Z). Five-storey patient tower over a two-storey podium,
// main entrance with drop-off canopy, emergency department with tall ambulance canopy, rooftop helipad.
registerVehicle({ id:'hospital', name:'Hospital', nation:'United States', role:'Heals units and raises population growth', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const T = mats.team;
  const C = {
    asphalt: M(0x3a3c3f), line: M(0xefeee6), yellow: M(0xe2b42a), conc: paint(0xc9c4b9), kerb: paint(0xb5b0a6),
    grass: M(0x5d7b3a), mulch: M(0x5b4331), clad: paint(0xe8e4da), clad2: paint(0xd8d3c7), joint: M(0xaaa69d),
    brick: paint(0xa96b4d), precast: paint(0xdcd5c5), glass: M(0x2e566e, {roughness:0.25, metalness:0.2}),
    glassL: M(0x47768f, {roughness:0.3}), frame: M(0x5a5f63, {roughness:0.6}), frameD: M(0x3b3f43),
    roof: M(0xb8bab7), coping: paint(0xd2cec4), metal: paint(0xa3a8ab), metalD: M(0x6e7478), steel: mats.steel,
    dark: mats.dark, rubber: mats.rubber, white: paint(0xf3f3ef), red: M(0xc22a1f), lamp: mats.lamp,
    amber: M(0xf0a020), green: M(0x58c878, {emissive:0x1e6a34}), trunk: M(0x5a4330), leaf: M(0x4f7233), leaf2: M(0x3e6029),
    leaf3: M(0x5d7f38), wood: paint(0x8a6a48), deck: paint(0x8e9190), utilGreen: paint(0x4f6a4b), dumpster: paint(0x3d5a48),
    tank: paint(0xe9ebe9), orange: M(0xe8641e), hydrant: M(0xd03a20), bollard: paint(0xe2b42a),
  };
  const G = 0.15;                    // lot surface height
  const FH = 4.1;                    // storey height
  const B = (x0,x1,y0,y1,z0,z1,m,bev=0.03,par) => add(box(x1-x0,y1-y0,z1-z0,bev), m, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, par);
  const Cy = (r,h,x,y0,z,m,seg=10,par) => add(cyl(r,r,h,seg), m, x, y0+h/2, z, par);
  // face helper: f = {ax:'x'|'z', p:plane, s:±1 outward}; u runs along the face, o = offset outward from the plane
  const F = (f,u0,u1,y0,y1,o0,o1,m,bev=0.02) => {
    const a = f.p + f.s*o0, b = f.p + f.s*o1, lo = Math.min(a,b), hi = Math.max(a,b);
    return f.ax === 'z' ? B(u0,u1,y0,y1,lo,hi,m,bev) : B(lo,hi,y0,y1,u0,u1,m,bev);
  };
  function ribbon(f,u0,u1,y0,y1,sp=1.5,o={}){
    F(f,u0,u1,y0,y1,-0.05,0.04,o.glass||C.glass,0);
    const n = Math.max(1, Math.round((u1-u0)/sp));
    for(let i=0;i<=n;i++){ const u = u0+(u1-u0)*i/n; F(f,u-0.05,u+0.05,y0,y1,-0.02,0.12,C.frame,0); }
    F(f,u0,u1,y1-0.07,y1,-0.02,0.12,C.frame,0);
    F(f,u0-0.08,u1+0.08,y0-0.12,y0,-0.02,0.2,o.sill||C.coping,0.02);
    if(o.transom) F(f,u0,u1,o.transom-0.04,o.transom+0.04,-0.02,0.1,C.frame,0);
  }
  function door2(f,u0,u1,y0,y1){            // glass double door with frame
    F(f,u0,u1,y0,y1,-0.05,0.05,C.glassL,0);
    F(f,u0-0.08,u0+0.06,y0,y1+0.08,-0.02,0.14,C.frameD,0);
    F(f,u1-0.06,u1+0.08,y0,y1+0.08,-0.02,0.14,C.frameD,0);
    F(f,u0,u1,y1-0.02,y1+0.08,-0.02,0.14,C.frameD,0);
    F(f,(u0+u1)/2-0.04,(u0+u1)/2+0.04,y0,y1,-0.02,0.12,C.frameD,0);
    F(f,u0+0.15,(u0+u1)/2-0.15,y0+1.0,y0+1.06,0,0.16,C.metal,0);
    F(f,(u0+u1)/2+0.15,u1-0.15,y0+1.0,y0+1.06,0,0.16,C.metal,0);
  }

  // ================= LOT =================
  B(-23,23,0,G,-18,18,C.asphalt,0);
  function bed(x0,x1,z0,z1,m=C.grass){ B(x0,x1,G-0.02,G+0.15,z0,z1,C.kerb,0.03); B(x0+0.15,x1-0.15,G+0.12,G+0.17,z0+0.15,z1-0.15,m,0); }
  const walk = (x0,x1,z0,z1) => B(x0,x1,G-0.02,G+0.14,z0,z1,C.conc,0.02);
  walk(4,7,-17.35,4.6);                         // front sidewalk
  walk(-6.2,4,3,4.6);                           // north sidewalk
  walk(-18.9,-6.2,3,4.3);                       // ED sidewalk under canopy
  walk(-23,-19,-17.4,3);                        // service yard pad
  bed(12.5,13.6,-17.3,2.1);                     // canopy island
  bed(18.6,23,-17.6,2.7);                       // street-front landscape strip (south of drive)
  bed(18.6,23,11.9,18);                         // street-front strip (north of drive)
  bed(-23,18.6,17.2,18);                        // north edge strip
  bed(-23,-4.2,12.5,17.2);                      // patient garden
  bed(-19,23,-18,-17.35);                       // back strip
  // garden path
  B(-21.5,-5.5,G+0.15,G+0.2,14.2,15.2,C.conc,0.01);
  B(-13.8,-12.8,G+0.15,G+0.2,12.65,14.2,C.conc,0.01);

  // ---- painted markings ----
  const PL = G+0.012;
  // front row stalls (cars along X, nose +X), stall lines along X
  for(let i=0;i<=7;i++){ const z = -17+2.7*i; B(13.75,18.4,G,PL,z-0.06,z+0.06,C.line,0); }
  // north row stalls (cars along Z, nose +Z)
  for(let i=0;i<=8;i++){ const x = -3.5+2.7*i; B(x-0.06,x+0.06,G,PL,12.1,17.15,C.line,0); }
  // wheel stops
  for(let i=0;i<7;i++){ const z = -17+2.7*(i+0.5); B(17.7,17.9,G-0.01,G+0.12,z-0.85,z+0.85,C.conc,0.02); }
  for(let i=0;i<8;i++){ const x = -3.5+2.7*(i+0.5); B(x-0.85,x+0.85,G-0.01,G+0.12,16.6,16.8,C.conc,0.02); }
  // drive centre line (yellow dashes) along the ED / entry drive
  for(let x=-5; x<18; x+=3) B(x,x+1.6,G,PL,8.15,8.3,C.yellow,0);
  // front drop-off lane edge line + dashes
  for(let z=-16; z<2; z+=3) B(9.7,9.82,G,PL,z,z+1.6,C.line,0);
  // stop bar at the street exit
  B(18.0,18.4,G,PL,4.8,8.1,C.line,0);
  // direction arrows (shaft + head)
  function arrow(x,z,dir){ // dir: 'x+','x-','z+','z-'
    if(dir[0]==='x'){ const s = dir[1]==='+'?1:-1; B(x-0.9,x+0.9,G,PL,z-0.12,z+0.12,C.line,0); const h=add(new THREE.CylinderGeometry(0.01,0.5,0.012,3),C.line,x+s*1.1,G+0.006,z); h.rotation.y = s>0?Math.PI/2:-Math.PI/2; h.scale.set(1,1,1.4); }
    else { const s = dir[1]==='+'?1:-1; B(x-0.12,x+0.12,G,PL,z-0.9,z+0.9,C.line,0); const h=add(new THREE.CylinderGeometry(0.01,0.5,0.012,3),C.line,x,G+0.006,z+s*1.1); h.rotation.y = s>0?0:Math.PI; h.scale.set(1.4,1,1); }
  }
  arrow(10.5,6,'x+'); arrow(1,10,'x-'); arrow(11,-6,'z-'); arrow(8.3,-12,'z-'); arrow(-4,6,'x-');
  // crosswalks
  for(let i=0;i<7;i++){ const z = -9.3+0.55*i; B(7.15,12.4,G,PL,z,z+0.3,C.line,0); }
  for(let i=0;i<10;i++){ const x = 4.4+0.55*i; B(x,x+0.3,G,PL,4.75,11.9,C.line,0); }
  // ambulance bay lines + "keep clear" hatch under ED canopy
  for(const x of [-17.0,-13.8,-11.2,-8.0]) B(x-0.06,x+0.06,G,PL,4.5,11.6,C.yellow,0);
  for(let i=0;i<5;i++){ const z = 5.2+1.3*i; const h = B(-13.2,-11.8,G,PL,z-0.06,z+0.06,C.yellow,0); }

  // ================= PODIUM (2 storeys) =================
  const PX0=-19, PX1=4, PZ0=-17, PZ1=3, PTOP=G+2*FH;   // 8.35
  B(PX0,PX1,G,PTOP,PZ0,PZ1,C.brick,0.05);
  B(PX0+0.3,PX1-0.3,PTOP-0.05,PTOP+0.06,PZ0+0.3,PZ1-0.3,C.roof,0);
  // parapet + coping (no parapet where the tower meets the rear edge)
  const par = (x0,x1,z0,z1) => { B(x0,x1,PTOP,PTOP+0.65,z0,z1,C.brick,0.02); B(x0-0.06,x1+0.06,PTOP+0.65,PTOP+0.75,z0-0.06,z1+0.06,C.coping,0.02); };
  par(PX1-0.3,PX1,PZ0,PZ1); par(PX0,PX1-0.3,PZ1-0.3,PZ1); par(PX0,PX0+0.3,PZ0,PZ1-0.3);
  par(PX0+0.3,-17,PZ0,PZ0+0.3); par(1,PX1-0.3,PZ0,PZ0+0.3);
  const fFront = {ax:'x',p:PX1,s:1}, fN = {ax:'z',p:PZ1,s:1}, fW = {ax:'x',p:PX0,s:-1}, fS = {ax:'z',p:PZ0,s:-1};
  const band = (f,u0,u1,y0,y1) => F(f,u0,u1,y0,y1,-0.02,0.1,C.precast,0.03);
  // front face
  ribbon(fFront,-16.3,-13.3,G+0.9,G+3.0,1.5,{transom:G+2.3}); ribbon(fFront,-1.6,2.3,G+0.9,G+3.0,1.3,{transom:G+2.3});
  ribbon(fFront,-16.3,-13.3,G+FH+1.0,G+FH+2.9,1.5); ribbon(fFront,-1.6,2.3,G+FH+1.0,G+FH+2.9,1.3);
  band(fFront,PZ0,-12.6,G+FH-0.25,G+FH+0.3); band(fFront,-2.4,PZ1,G+FH-0.25,G+FH+0.3);
  band(fFront,PZ0,PZ1,PTOP-0.8,PTOP-0.05);
  band(fFront,PZ0,PZ1,G,G+0.5);
  // atrium curtain wall over the main entrance
  F(fFront,-12.6,-2.4,G+0.4,PTOP-0.8,-0.05,0.05,C.glass,0);
  for(let i=0;i<=8;i++){ const u = -12.6+10.2*i/8; F(fFront,u-0.06,u+0.06,G+0.4,PTOP-0.8,-0.02,0.16,C.frameD,0); }
  for(const y of [G+3.85,G+5.8]) F(fFront,-12.6,-2.4,y-0.05,y+0.05,-0.02,0.14,C.frameD,0);
  // north face (emergency side)
  ribbon(fN,-18.3,-15.0,G+0.9,G+3.0,1.6,{transom:G+2.3}); ribbon(fN,-9.6,-6.9,G+0.9,G+3.0,1.35,{transom:G+2.3}); ribbon(fN,-2.4,3.3,G+0.9,G+3.0,1.4,{transom:G+2.3});
  ribbon(fN,-18.3,-7.0,5.85,7.45,1.2); ribbon(fN,-5.8,3.3,5.85,7.45,1.2);
  band(fN,PX0,PX1,G+FH-0.25,G+FH+0.3); band(fN,PX0,PX1,PTOP-0.8,PTOP-0.05); band(fN,PX0,PX1,G,G+0.5);
  door2(fN,-14.4,-12.4,G+0.14,G+2.9); door2(fN,-12.2,-10.2,G+0.14,G+2.9);
  F(fN,-14.6,-10.0,G+2.98,G+3.5,-0.02,0.12,C.glass,0);
  door2(fN,-5.4,-3.4,G+0.14,G+2.7);                         // walk-in ED door
  B(-6.0,-2.8,3.2,3.42,PZ1-0.02,4.4,C.metal,0.03);           // small canopy over walk-in door
  for(const x of [-5.9,-2.9]) { const rod = B(x-0.03,x+0.03,3.3,4.6,PZ1,PZ1+0.06,C.steel,0); }
  // west (rear / service) face
  ribbon(fW,-3.6,2.3,G+0.9,G+3.0,1.2); ribbon(fW,-16.3,2.3,G+FH+1.0,G+FH+2.9,1.2);
  band(fW,PZ0,PZ1,G+FH-0.25,G+FH+0.3); band(fW,PZ0,PZ1,PTOP-0.8,PTOP-0.05);
  for(const [z0,z1] of [[-9.4,-6.6]]){
    F(fW,z0-0.15,z1+0.15,G,G+3.8,-0.02,0.12,C.precast,0.02);
    F(fW,z0,z1,G,G+3.6,0,0.14,C.metal,0);
    for(let k=1;k<9;k++){ const y = G+0.4*k; F(fW,z0+0.05,z1-0.05,y-0.02,y+0.02,0.1,0.17,C.metalD,0); }
    F(fW,z0-0.05,z1+0.05,G+3.6,G+3.95,0,0.4,C.metalD,0.02);    // coil housing
    for(const z of [z0-0.35,z1+0.35]){ Cy(0.12,1.1,(PX0-0.4),G,z,C.bollard,10); Cy(0.13,0.05,PX0-0.4,G+1.1,z,C.yellow,10); }
    F(fW,z0+0.3,z0+0.55,G+0.2,G+0.9,0,0.25,C.rubber,0.02); F(fW,z1-0.55,z1-0.3,G+0.2,G+0.9,0,0.25,C.rubber,0.02);
  }
  F(fW,-5.4,-4.4,G,G+2.3,-0.02,0.08,C.metalD,0.01); F(fW,-5.5,-4.3,G+2.3,G+2.4,0,0.1,C.frameD,0);
  B(PX0-0.9,PX0,G+2.5,G+2.62,-5.6,-4.2,C.metal,0.02);
  // south face bits either side of the tower
  for(const [u0,u1] of [[-18.6,-17.4],[1.6,3.4]]){ ribbon(fS,u0,u1,G+0.9,G+3.0,1.2); ribbon(fS,u0,u1,G+FH+1.0,G+FH+2.9,1.2); }
  band(fS,PX0,-17,G+FH-0.25,G+FH+0.3); band(fS,1,PX1,G+FH-0.25,G+FH+0.3);
  band(fS,PX0,-17,PTOP-0.8,PTOP-0.05); band(fS,1,PX1,PTOP-0.8,PTOP-0.05);
  // downspouts with scuppers
  function downspout(f,u){
    F(f,u-0.25,u+0.25,PTOP-0.7,PTOP-0.3,-0.02,0.35,C.metal,0.02);
    F(f,u-0.09,u+0.09,G+0.25,PTOP-0.6,0.1,0.28,C.metal,0);
    F(f,u-0.12,u+0.12,G+0.1,G+0.35,0.05,0.5,C.metal,0);
    F(f,u-0.3,u+0.3,G-0.01,G+0.08,0.0,0.9,C.conc,0.01);
  }
  downspout(fN,-6.55); downspout(fN,3.6); downspout(fW,-16.6); downspout(fW,2.6); downspout(fFront,-16.7); downspout(fS,3.7);
  // wall-pack lights
  for(const u of [-17,-9.4,0.5]) { F(fN,u-0.2,u+0.2,G+3.3,G+3.6,0,0.25,C.frameD,0.02); F(fN,u-0.16,u+0.16,G+3.26,G+3.3,0.05,0.22,C.lamp,0); }
  for(const u of [-15.5,-2]) { F(fW,u-0.2,u+0.2,G+4.3,G+4.6,0,0.25,C.frameD,0.02); F(fW,u-0.16,u+0.16,G+4.26,G+4.3,0.05,0.22,C.lamp,0); }

  // ================= PATIENT TOWER (5 storeys) =================
  const TX0=-17, TX1=1, TZ0=-17.3, TZ1=-5, TTOP=G+5*FH;   // 20.65
  B(TX0,TX1,G,TTOP,TZ0,TZ1,C.clad,0.05);
  const tS = {ax:'z',p:TZ0,s:-1}, tN = {ax:'z',p:TZ1,s:1}, tE = {ax:'x',p:TX1,s:1}, tW = {ax:'x',p:TX0,s:-1};
  const wy0 = i => G+FH*i+1.0, wy1 = i => G+FH*i+3.0;
  function towerFace(f,u0,u1,fromFloor,sp){
    for(let i=fromFloor;i<5;i++){
      ribbon(f,u0+0.7,u1-0.7,wy0(i),wy1(i),sp,{sill:C.clad2, transom:wy0(i)+0.55});
      // horizontal sunshade over the ribbon: brackets + three blades
      const nb = Math.round((u1-u0-1.4)/1.8);
      for(let k=0;k<=nb;k++){ const u = u0+0.7+(u1-u0-1.4)*k/nb; F(f,u-0.04,u+0.04,wy1(i)-0.02,wy1(i)+0.16,0.0,0.62,C.metal,0); }
      for(const [o0,o1] of [[0.1,0.26],[0.28,0.44],[0.46,0.62]]) F(f,u0+0.65,u1-0.65,wy1(i)+0.06,wy1(i)+0.1,o0,o1,C.metal,0);
      // spandrel cladding panels above each ribbon (up to the next one, or to the team band at the top)
      const ya = wy1(i)+0.06, yb = i<4 ? wy0(i+1)-0.2 : TTOP-0.95;
      const n = Math.round((u1-u0)/1.5);
      for(let k=0;k<n;k++){ const a = u0+(u1-u0)*k/n, b = u0+(u1-u0)*(k+1)/n; F(f,a+0.05,b-0.05,ya,yb,-0.02,0.06,k%2?C.clad:C.clad2,0.03); }
    }
    // horizontal reveal at each floor line
    for(let i=Math.max(1,fromFloor);i<5;i++) F(f,u0,u1,G+FH*i+0.75,G+FH*i+0.82,-0.01,0.03,C.joint,0);
  }
  towerFace(tS,TX0,TX1,0,1.0); towerFace(tN,TX0,TX1,2,1.0);
  towerFace(tE,TZ0,TZ1,2,1.0); towerFace(tW,TZ0,TZ1,2,1.0);
  // ground-floor rear: base course and a stair exit door on the tower's back face
  F(tS,TX0,TX1,G,G+0.6,-0.02,0.1,C.precast,0.03);
  // corner trims
  for(const [x,z] of [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]]) B(x-0.18,x+0.18,(z===TZ1?PTOP:G),TTOP,z-0.18,z+0.18,C.clad2,0.03);
  // parapet and coping
  const tpar = (x0,x1,z0,z1) => { B(x0,x1,TTOP,TTOP+0.9,z0,z1,C.clad,0.02); B(x0-0.07,x1+0.07,TTOP+0.9,TTOP+1.0,z0-0.07,z1+0.07,C.coping,0.02); };
  tpar(TX0,TX1,TZ0,TZ0+0.3); tpar(TX0,TX1,TZ1-0.3,TZ1); tpar(TX0,TX0+0.3,TZ0+0.3,TZ1-0.3); tpar(TX1-0.3,TX1,TZ0+0.3,TZ1-0.3);
  B(TX0+0.3,TX1-0.3,TTOP-0.05,TTOP+0.06,TZ0+0.3,TZ1-0.3,C.roof,0);
  // TEAM MARKING: segmented band along both long sides of the tower, under the parapet
  for(const f of [tS,tN]){
    const n = 8;
    for(let k=0;k<n;k++){ const a = TX0+0.4+(TX1-TX0-0.8)*k/n, b = TX0+0.4+(TX1-TX0-0.8)*(k+1)/n; F(f,a+0.12,b-0.12,TTOP-0.8,TTOP-0.12,-0.02,0.14,T,0.03); }
  }
  // tower ground-floor rear exit
  F(tS,-3.6,-2.4,G,G+2.3,-0.02,0.1,C.metalD,0.01); B(-3.9,-2.1,G+2.45,G+2.57,TZ0-0.55,TZ0,C.metal,0.02);

  // ================= MAIN ENTRANCE + DROP-OFF CANOPY =================
  // glass vestibule
  B(4,6.8,3.75,4.0,-10.2,-4.8,C.metal,0.02);
  B(6.55,6.65,G+0.14,3.75,-10,-5,C.glass,0);
  B(4,6.6,G+0.14,3.75,-10.05,-9.95,C.glass,0); B(4,6.6,G+0.14,3.75,-5.05,-4.95,C.glass,0);
  for(let i=0;i<=4;i++){ const z = -10+5*i/4; B(6.52,6.72,G+0.14,3.75,z-0.06,z+0.06,C.frameD,0); }
  for(const z of [-10,-5]) for(const x of [4.9,5.8]) B(x-0.05,x+0.05,G+0.14,3.75,z-0.08,z+0.08,C.frameD,0);
  B(6.52,6.72,3.0,3.08,-10,-5,C.frameD,0);
  B(6.7,7.6,G+0.13,G+0.16,-8.2,-6.8,C.dark,0);              // entry mat
  // canopy roof, fascia, columns, downlights
  B(4,13.4,4.0,4.55,-13.2,-1.8,C.white,0.04);
  B(13.25,13.5,3.9,4.75,-13.3,-1.7,C.metal,0.02);
  B(4,13.5,3.9,4.75,-13.45,-13.2,C.metal,0.02); B(4,13.5,3.9,4.75,-1.8,-1.55,C.metal,0.02);
  for(let k=0;k<5;k++){ const a = -12.9+2.15*k; B(13.48,13.56,4.2,4.5,a,a+1.9,T,0.01); }  // team accent on canopy fascia
  for(const z of [-12.6,-7.5,-2.4]){ Cy(0.2,3.85-G,12.95,G+0.15,z,C.white,12); Cy(0.32,0.25,12.95,G+0.15,z,C.conc,12); }
  for(const x of [5.2,7.8,10.4]) for(const z of [-11.8,-9.2,-6.6,-4,-2.6]) if(!(x<7 && z>-10 && z<-4.8)) add(cyl(0.16,0.16,0.04,10),C.lamp,x,3.98,z);

  // ================= EMERGENCY DEPARTMENT CANOPY =================
  const EX0=-18.9, EX1=-6.2, EZ1=12.4;
  B(EX0,EX1,4.6,5.4,PZ1,EZ1,C.white,0.04);
  B(EX0-0.15,EX1+0.15,4.5,5.6,EZ1-0.05,EZ1+0.2,C.metal,0.03);
  B(EX0-0.15,EX0+0.1,4.5,5.6,PZ1,EZ1,C.metal,0.03); B(EX1-0.1,EX1+0.15,4.5,5.6,PZ1,EZ1,C.metal,0.03);
  for(const x of [-18.35,-12.55,-6.75]){
    B(x-0.28,x+0.28,G,4.6,11.6,12.16,C.precast,0.04);
    B(x-0.38,x+0.38,G-0.01,G+0.6,11.5,12.26,C.conc,0.03);
    B(x-0.33,x+0.33,4.2,4.6,11.55,12.21,C.coping,0.02);
  }
  for(const x of [-17.4,-14.8,-12.2,-9.6,-7.2]) for(const z of [5,7.5,10]) add(cyl(0.16,0.16,0.04,10),C.lamp,x,4.58,z);
  // EMERGENCY sign: blank white panel with a team-colour cross, standing on the canopy fascia
  B(-16.0,-9.2,5.6,7.0,EZ1-0.02,EZ1+0.2,C.white,0.04);
  B(-16.1,-9.1,6.98,7.1,EZ1-0.04,EZ1+0.24,C.frameD,0.02);
  B(-15.35,-14.85,5.8,6.8,EZ1+0.18,EZ1+0.27,T,0.01); B(-15.6,-14.6,6.05,6.55,EZ1+0.18,EZ1+0.27,T,0.01);
  B(-14.4,-9.6,6.15,6.45,EZ1+0.18,EZ1+0.25,T,0.01);           // team band "lettering" strip on the sign
  for(const x of [-15.8,-9.4]) B(x-0.06,x+0.06,5.3,5.62,EZ1-0.02,EZ1+0.1,C.steel,0);
  // same cross sign also faces the drive (east end of canopy)
  B(EX1+0.12,EX1+0.32,5.6,6.9,6.2,9.2,C.white,0.03);
  B(EX1+0.3,EX1+0.38,5.85,6.65,7.55,7.85,T,0.01); B(EX1+0.3,EX1+0.38,6.1,6.4,7.3,8.1,T,0.01);
  // bollards along ED sidewalk and front sidewalk
  for(const x of [-18.2,-16.4,-9.2,-7.0]){ Cy(0.11,1.0,x,G+0.14,4.15,C.bollard,10); Cy(0.12,0.05,x,G+1.14,4.15,C.yellow,10); }
  for(let z=-16.2; z<3; z+=1.8){ if(z>-10 && z<-6.2) continue; Cy(0.11,1.0,6.8,G+0.14,z,C.bollard,10); Cy(0.12,0.05,6.8,G+1.14,z,C.yellow,10); }

  // ================= VEHICLES =================
  function wheel(par,x,y,z,r,w,hub=C.metal){ const t = add(cyl(r,r,w,12),C.rubber,x,y,z,par); t.rotation.x = Math.PI/2; const h = add(cyl(r*0.55,r*0.55,w+0.04,8),hub,x,y,z,par); h.rotation.x = Math.PI/2; }
  function car(x,z,rot,col,type='sedan'){
    const g = group(x,G,z); g.rotation.y = rot;
    const L = type==='suv'?4.9:type==='pickup'?5.6:4.7, W = type==='sedan'?1.82:1.95;
    const bh = type==='sedan'?0.95:1.15, top = type==='sedan'?1.42:1.85;
    B(-L/2,L/2,0.3,bh,-W/2,W/2,col,0.12,g);
    if(type==='pickup'){
      B(-0.3,1.3,bh-0.05,top,-W/2+0.08,W/2-0.08,col,0.1,g);
      B(-0.25,1.25,bh+0.05,top-0.08,-W/2+0.06,W/2-0.06,C.glass,0,g);
      B(1.27,1.36,bh+0.05,top-0.1,-W/2+0.15,W/2-0.15,C.glass,0,g);
      B(-L/2,-0.35,bh-0.05,bh+0.25,-W/2,-W/2+0.1,col,0.02,g); B(-L/2,-0.35,bh-0.05,bh+0.25,W/2-0.1,W/2,col,0.02,g);
      B(-L/2,-L/2+0.1,bh-0.05,bh+0.25,-W/2,W/2,col,0.02,g);
    } else {
      const c0 = type==='suv'?-L/2+0.25:-1.35, c1 = type==='suv'?1.1:0.95;
      B(c0,c1,bh-0.05,top,-W/2+0.1,W/2-0.1,col,0.1,g);
      B(c0+0.06,c1-0.06,bh+0.04,top-0.08,-W/2+0.08,W/2-0.08,C.glass,0,g);
      B(c1-0.04,c1+0.04,bh+0.04,top-0.1,-W/2+0.18,W/2-0.18,C.glass,0,g);
      B(c0-0.04,c0+0.04,bh+0.08,top-0.12,-W/2+0.2,W/2-0.2,C.glass,0,g);
    }
    for(const s of [-1,1]){
      B(L/2-0.04,L/2+0.02,bh-0.3,bh-0.12,s*(W/2-0.38),s*(W/2-0.1),C.lamp,0,g);
      B(-L/2-0.02,-L/2+0.04,bh-0.3,bh-0.12,s*(W/2-0.38),s*(W/2-0.1),C.red,0,g);
      B(0.85,1.0,bh+0.02,bh+0.14,s*(W/2),s*(W/2+0.14),col,0,g);
    }
    B(L/2-0.05,L/2+0.05,0.3,0.48,-W/2+0.05,W/2-0.05,C.dark,0.02,g);
    B(-L/2-0.05,-L/2+0.05,0.3,0.48,-W/2+0.05,W/2-0.05,C.dark,0.02,g);
    B(L/2-0.03,L/2+0.03,0.55,bh-0.33,-0.45,0.45,C.dark,0,g);
    B(L/2+0.02,L/2+0.07,0.5,0.66,-0.16,0.16,C.white,0,g); B(-L/2-0.07,-L/2-0.02,0.5,0.66,-0.16,0.16,C.white,0,g);
    const r = type==='sedan'?0.33:0.39, wx = L/2-0.85;
    for(const xx of [wx,-wx]) for(const s of [-1,1]) wheel(g,xx,r,s*(W/2-0.12),r,0.24);
    if(type==='suv') for(const s of [-1,1]) B(-L/2+0.5,0.8,top,top+0.07,s*(W/2-0.25)-0.03,s*(W/2-0.25)+0.03,C.dark,0,g);
    return g;
  }
  function ambulance(x,z,rot){
    const g = group(x,G,z); g.rotation.y = rot;
    // patient module (box body)
    B(-3.5,1.55,0.78,3.0,-1.25,1.25,C.white,0.06,g);
    B(-3.52,1.57,1.32,1.58,-1.28,1.28,C.red,0.02,g);           // red stripe
    B(-3.52,1.57,2.62,2.72,-1.28,1.28,T,0.01,g);               // team stripe
    B(-3.5,1.55,0.62,0.8,-1.18,1.18,C.dark,0.02,g);            // chassis rail
    // cab
    B(1.5,2.75,0.7,2.45,-1.05,1.05,C.white,0.08,g);
    B(2.7,3.55,0.7,1.6,-1.0,1.0,C.white,0.1,g);
    B(2.72,2.8,1.65,2.35,-0.95,0.95,C.glass,0,g);
    for(const s of [-1,1]){
      B(1.65,2.6,1.6,2.3,s*1.03,s*1.08,C.glass,0,g);
      B(1.58,1.62,0.9,2.3,s*1.02,s*1.09,C.frameD,0,g);
      B(2.55,2.62,2.0,2.1,s*1.05,s*1.4,C.dark,0,g);             // mirror arm
      B(2.5,2.62,1.75,2.25,s*1.38,s*1.5,C.dark,0,g);            // mirror
      B(3.5,3.58,1.1,1.35,s*0.55,s*0.9,C.lamp,0,g);             // headlight
      // box: compartment doors, side window, corner warning lights
      B(-3.1,-1.9,0.95,2.4,s*1.24,s*1.29,C.white,0.01,g);
      B(-3.08,-1.92,2.0,2.38,s*1.27,s*1.3,C.metal,0,g);
      B(-1.6,-0.4,0.95,2.45,s*1.24,s*1.29,C.white,0.01,g);
      B(-1.3,-0.7,1.75,2.35,s*1.27,s*1.31,C.glass,0,g);
      B(0.0,1.2,0.95,2.4,s*1.24,s*1.29,C.white,0.01,g);
      B(1.2,1.45,2.75,2.95,s*1.2,s*1.3,C.red,0,g);
      B(-3.45,-3.2,2.75,2.95,s*1.2,s*1.3,C.red,0,g);
      B(-0.6,-0.3,2.78,2.92,s*1.24,s*1.3,C.amber,0,g);
    }
    B(1.65,2.55,2.45,2.62,-0.85,0.85,C.dark,0.02,g);            // light bar base
    B(1.7,2.5,2.62,2.76,-0.8,-0.05,C.red,0.02,g); B(1.7,2.5,2.62,2.76,0.05,0.8,C.lamp,0.02,g);
    B(3.53,3.6,0.72,1.0,-0.6,0.6,C.dark,0.02,g);               // grille
    B(3.5,3.72,0.45,0.72,-1.02,1.02,C.metal,0.03,g);            // bumper
    // rear doors, windows and step
    B(-3.56,-3.5,0.95,2.6,-1.1,-0.03,C.white,0.01,g); B(-3.56,-3.5,0.95,2.6,0.03,1.1,C.white,0.01,g);
    B(-3.6,-3.54,1.85,2.4,-0.95,-0.2,C.glass,0,g); B(-3.6,-3.54,1.85,2.4,0.2,0.95,C.glass,0,g);
    B(-3.9,-3.4,0.42,0.58,-1.0,1.0,C.metal,0.02,g);
    B(-3.58,-3.52,1.4,1.55,-0.95,0.95,C.red,0,g);
    B(-3.6,-3.52,2.72,2.92,-1.1,-0.8,C.red,0,g); B(-3.6,-3.52,2.72,2.92,0.8,1.1,C.red,0,g);
    // roof AC unit on module
    B(-2.4,-0.8,3.0,3.28,-0.7,0.7,C.metal,0.04,g);
    wheel(g,2.85,0.42,-1.0,0.42,0.3); wheel(g,2.85,0.42,1.0,0.42,0.3);
    for(const s of [-1,1]){ wheel(g,-2.05,0.42,s*0.95,0.42,0.3); wheel(g,-2.05,0.42,s*0.62,0.42,0.3); }
    return g;
  }
  ambulance(-15.45,8.15,-Math.PI/2);
  ambulance(-9.65,8.1,-Math.PI/2);
  const cols = [0xe9e9e6,0x1c1d20,0x9a9fa4,0x5b6066,0x22355e,0x8c1f1f,0xd8d4c8,0x3b4a3a,0x707a83];
  const ccol = i => paint(cols[i%cols.length]);
  const types = ['sedan','suv','sedan','pickup','suv','sedan','suv'];
  // front row (nose toward the street)
  [0,1,2,3,4,5,6].forEach((i,k) => car(16.0,-17+2.7*(i+0.5),0,ccol(k*2+1),types[k%7]));
  // north row (nose north)
  [0,1,2,3,4,5,6,7].forEach((i,k) => car(-3.5+2.7*(i+0.5),14.45,-Math.PI/2,ccol(k+3),types[(k+2)%7]));
  // a car dropping someone off under the main canopy
  car(8.6,-5.6,Math.PI/2,ccol(5),'suv');

  // ================= ROOFTOP: PODIUM =================
  const PR = PTOP+0.06;
  function rtu(x,z,w,d,rot=0){
    const g = group(x,PR,z); g.rotation.y = rot;
    B(-w/2-0.1,w/2+0.1,0,0.3,-d/2-0.1,d/2+0.1,C.metalD,0.02,g);
    B(-w/2,w/2,0.3,1.55,-d/2,d/2,C.metal,0.05,g);
    for(let k=0;k<5;k++){ const xx = -w/2+0.3+k*(w*0.45-0.3)/4; B(xx-0.04,xx+0.04,0.55,1.35,d/2-0.02,d/2+0.04,C.metalD,0,g); }
    B(w*0.05,w/2-0.15,0.5,1.35,d/2-0.02,d/2+0.03,C.metalD,0,g);
    for(const fx of [-w/4,w/4]){ Cy(Math.min(d,w/2)*0.36,0.12,fx,1.55,0,C.dark,14,g); Cy(Math.min(d,w/2)*0.12,0.18,fx,1.55,0,C.metalD,8,g); }
    B(-w/2+0.2,-w/2+0.7,-0.0,0.32,-d/2-0.4,-d/2-0.1,C.metalD,0.02,g);
    return g;
  }
  rtu(-14.5,-1.2,3.2,1.8); rtu(-9.0,-1.4,3.6,2.0); rtu(-3.2,-1.2,3.2,1.8); rtu(-15.5,1.4,2.4,1.4); rtu(-6.0,1.5,2.4,1.4);
  // duct runs from units to the tower wall
  for(const x of [-14.5,-9.0,-3.2]){ B(x-0.35,x+0.35,PR,PR+0.75,TZ1,-2.2,C.metalD,0.03); B(x-0.45,x+0.45,PR,PR+0.15,TZ1,-2.2,C.steel,0.02); }
  function fan(x,y,z,r=0.35){ B(x-r-0.1,x+r+0.1,y,y+0.25,z-r-0.1,z+r+0.1,C.metalD,0.02); Cy(r,0.45,x,y+0.25,z,C.metal,12); add(new THREE.ConeGeometry(r+0.12,0.3,12),C.metal,x,y+0.85,z); Cy(0.05,0.1,x,y+0.7,z,C.steel,6); }
  for(const [x,z] of [[0.5,1.6],[2.4,1.6],[-1.2,1.8],[-18.2,-3.6],[-18.2,0.6],[-18.2,-15.6]]) fan(x,PR,z);
  // skylight over the atrium
  B(1.3,3.5,PR,PR+0.3,-12,-3,C.coping,0.02);
  K.frustum([[1.45,-11.85],[3.35,-11.85],[3.35,-3.15],[1.45,-3.15]],[[2.2,-11.3],[2.6,-11.3],[2.6,-3.7],[2.2,-3.7]],PR+0.3,PR+0.9,C.glassL);
  B(2.15,2.65,PR+0.88,PR+0.96,-11.35,-3.65,C.frameD,0.01);
  for(const z of [-9.6,-7.5,-5.4]) K.frustum([[1.43,z-0.05],[3.37,z-0.05],[3.37,z+0.05],[1.43,z+0.05]],[[2.18,z-0.05],[2.62,z-0.05],[2.62,z+0.05],[2.18,z+0.05]],PR+0.3,PR+0.92,C.frameD);
  // roof hatch
  B(-1.8,-0.9,PR,PR+0.6,-3.6,-2.7,C.metalD,0.03);
  // drains / vent pipes
  for(const [x,z] of [[-12,0],[-7,-3.8],[0,-0.5],[-17.5,-12],[3,-14],[-17.6,-8]]) { Cy(0.08,0.45,x,PR,z,C.steel,8); Cy(0.12,0.06,x,PR+0.45,z,C.steel,8); }

  // ================= ROOFTOP: TOWER =================
  const TR = TTOP+0.06;
  // mechanical penthouse with team bands on each side
  const HX0=-16.3, HX1=-11.0, HZ0=-15.6, HZ1=-6.7, HT=TR+3.5;
  B(HX0,HX1,TR,HT,HZ0,HZ1,C.clad2,0.05);
  B(HX0-0.08,HX1+0.08,HT,HT+0.12,HZ0-0.08,HZ1+0.08,C.coping,0.02);
  B(HX0+0.2,HX1-0.2,HT+0.05,HT+0.14,HZ0+0.2,HZ1-0.2,C.roof,0);
  const pS = {ax:'z',p:HZ0,s:-1}, pN = {ax:'z',p:HZ1,s:1}, pE = {ax:'x',p:HX1,s:1}, pW = {ax:'x',p:HX0,s:-1};
  for(const f of [pS,pN]) for(let k=0;k<3;k++){ const a = HX0+0.3+k*1.62; F(f,a,a+1.45,HT-0.75,HT-0.2,-0.02,0.12,T,0.02); }
  for(const f of [pE,pW]) for(let k=0;k<4;k++){ const a = HZ0+0.3+k*2.05; F(f,a,a+1.85,HT-0.75,HT-0.2,-0.02,0.12,T,0.02); }
  // louvres on the west and north faces
  for(const [f,u0,u1] of [[pW,HZ0+0.8,HZ0+4.2],[pN,HX0+0.6,HX0+2.6],[pS,HX0+0.6,HX1-0.6]]){
    F(f,u0-0.08,u1+0.08,TR+0.6,TR+2.4,-0.02,0.06,C.frameD,0.01);
    for(let k=0;k<8;k++){ const y = TR+0.75+k*0.21; F(f,u0,u1,y,y+0.07,0.04,0.16,C.metal,0); }
  }
  // door toward the helipad stair
  F(pE,-8.3,-7.3,TR,TR+2.2,-0.02,0.08,C.metalD,0.01); F(pE,-8.4,-7.2,TR+2.2,TR+2.3,0,0.1,C.frameD,0);
  F(pE,-8.5,-7.1,TR+2.45,TR+2.55,0,0.8,C.metal,0.02);
  // elevator overrun on the penthouse
  B(-15.6,-13.4,HT,HT+1.2,-14.8,-12.2,C.clad2,0.04); B(-15.68,-13.32,HT+1.2,HT+1.3,-14.88,-12.12,C.coping,0.02);
  // windsock on the penthouse roof
  Cy(0.06,2.6,-12.0,HT+0.12,-14.6,C.steel,8);
  B(-12.25,-11.75,HT+0.12,HT+0.22,-14.85,-14.35,C.steel,0.02);
  const sockW = M(0xf3f3ef,{side:THREE.DoubleSide}), sockO = M(0xe8641e,{side:THREE.DoubleSide});
  { const ring = add(new THREE.TorusGeometry(0.28,0.03,6,12),C.steel,-11.75,HT+2.55,-14.6); ring.rotation.y = Math.PI/2;
    B(-12.0,-11.72,HT+2.52,HT+2.58,-14.62,-14.58,C.steel,0);
    for(let k=0;k<4;k++){ const s = add(new THREE.CylinderGeometry(0.26-k*0.045,0.28-k*0.045,0.42,10,1,true),k%2?sockW:sockO,-11.52+k*0.42,HT+2.55,-14.6); s.rotation.z = Math.PI/2; } }
  // exhaust fans on the tower roof
  for(const [x,z] of [[-16.3,-16.6],[-14.3,-16.6],[-12.3,-16.6],[-16.3,-5.8],[-14.3,-5.8],[-12.3,-5.8],[-10.6,-16.6],[-10.6,-5.8]]) fan(x,TR,z,0.3);
  // vent pipes
  for(const [x,z] of [[-16.6,-11],[-10.4,-11.5],[0.5,-16.6],[0.5,-5.6]]) { Cy(0.07,0.5,x,TR,z,C.steel,8); Cy(0.11,0.06,x,TR+0.5,z,C.steel,8); }

  // ---- helipad ----
  const DX0=-9.3, DX1=0.5, DZ0=-16.05, DZ1=-6.25, DY=23.0, DT=DY+0.3;
  const dcx = (DX0+DX1)/2, dcz = (DZ0+DZ1)/2;
  // steel columns and bracing
  const colX = [DX0+0.35, dcx, DX1-0.35], colZ = [DZ0+0.35, dcz, DZ1-0.35];
  for(const x of colX) for(const z of colZ){ B(x-0.16,x+0.16,TR,DY-0.45,z-0.16,z+0.16,C.steel,0.02); B(x-0.3,x+0.3,TR,TR+0.08,z-0.3,z+0.3,C.steel,0.01); }
  function brace(x0,y0,z0,x1,y1,z1){
    const dx=x1-x0, dy=y1-y0, dz=z1-z0, len = Math.hypot(dx,dy,dz);
    const m = add(new THREE.BoxGeometry(0.1,len,0.1),C.steel,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(dx,dy,dz).normalize());
  }
  for(const z of [colZ[0],colZ[2]]) for(let i=0;i<2;i++){ brace(colX[i],TR+0.1,z,colX[i+1],DY-0.5,z); brace(colX[i+1],TR+0.1,z,colX[i],DY-0.5,z); }
  for(const x of [colX[0],colX[2]]) for(let i=0;i<2;i++){ brace(x,TR+0.1,colZ[i],x,DY-0.5,colZ[i+1]); brace(x,TR+0.1,colZ[i+1],x,DY-0.5,colZ[i]); }
  // deck girders
  for(const z of colZ) B(DX0+0.2,DX1-0.2,DY-0.5,DY,z-0.14,z+0.14,C.steel,0.02);
  for(const x of colX) B(x-0.14,x+0.14,DY-0.5,DY,DZ0+0.2,DZ1-0.2,C.steel,0.02);
  // deck slab + edge fascia
  B(DX0,DX1,DY,DT,DZ0,DZ1,C.deck,0.03);
  const hS = {ax:'z',p:DZ0,s:-1}, hN = {ax:'z',p:DZ1,s:1}, hE = {ax:'x',p:DX1,s:1}, hW = {ax:'x',p:DX0,s:-1};
  for(const f of [hS,hN]) F(f,DX0,DX1,DY-0.55,DT,-0.02,0.1,C.metalD,0.02);
  for(const f of [hE,hW]) F(f,DZ0,DZ1,DY-0.55,DT,-0.02,0.1,C.metalD,0.02);
  // TEAM MARKING: band on each side of the helipad deck fascia
  for(const f of [hS,hN]) for(let k=0;k<4;k++){ const a = DX0+0.3+k*2.32; F(f,a,a+2.05,DY-0.45,DY+0.12,0.06,0.18,T,0.02); }
  for(const f of [hE,hW]) for(let k=0;k<4;k++){ const a = DZ0+0.3+k*2.3; F(f,a,a+2.0,DY-0.45,DY+0.12,0.06,0.18,T,0.02); }
  // markings: white perimeter, white cross, red H, touchdown circle
  const MY = DT;
  B(DX0+0.25,DX1-0.25,MY-0.01,MY+0.012,DZ0+0.25,DZ0+0.45,C.white,0); B(DX0+0.25,DX1-0.25,MY-0.01,MY+0.012,DZ1-0.45,DZ1-0.25,C.white,0);
  B(DX0+0.25,DX0+0.45,MY-0.01,MY+0.012,DZ0+0.45,DZ1-0.45,C.white,0); B(DX1-0.45,DX1-0.25,MY-0.01,MY+0.012,DZ0+0.45,DZ1-0.45,C.white,0);
  { const ring = add(new THREE.TorusGeometry(3.7,0.12,4,40),C.yellow,dcx,MY+0.005,dcz); ring.rotation.x = Math.PI/2; ring.scale.set(1,1,0.15); }
  B(dcx-3.0,dcx+3.0,MY-0.01,MY+0.02,dcz-1.0,dcz+1.0,C.white,0); B(dcx-1.0,dcx+1.0,MY-0.01,MY+0.02,dcz-3.0,dcz+3.0,C.white,0);
  B(dcx-0.7,dcx+0.7,MY,MY+0.035,dcz-0.75,dcz-0.45,C.red,0); B(dcx-0.7,dcx+0.7,MY,MY+0.035,dcz+0.45,dcz+0.75,C.red,0);
  B(dcx-0.15,dcx+0.15,MY,MY+0.035,dcz-0.45,dcz+0.45,C.red,0);
  // perimeter lights (green) on small bases
  for(const f of [hS,hN,hE,hW]){
    const [u0,u1] = f.ax==='z' ? [DX0,DX1] : [DZ0,DZ1];
    for(let k=0;k<6;k++){ const u = u0+0.6+(u1-u0-1.2)*k/5; const x = f.ax==='z'?u:f.p-f.s*0.12, z = f.ax==='z'?f.p-f.s*0.12:u;
      Cy(0.07,0.06,x,DT,z,C.steel,8); Cy(0.055,0.09,x,DT+0.06,z,C.green,8); }
  }
  // floodlights at the deck corners
  for(const [x,z] of [[DX0+0.5,DZ0+0.6],[DX1-0.5,DZ0+0.6],[DX0+0.5,DZ1-0.6],[DX1-0.5,DZ1-0.6]]){ B(x-0.12,x+0.12,DT,DT+0.18,z-0.12,z+0.12,C.steel,0.01); B(x-0.18,x+0.18,DT+0.18,DT+0.36,z-0.12,z+0.12,C.frameD,0.02); }
  // safety netting: brackets, net panels and outer rail on all sides (gap on the west side for the stair)
  const NW = 1.5, NY = DY-0.05;
  function netSide(f,u0,u1){
    const n = Math.max(1, Math.round((u1-u0)/2.0));
    for(let k=0;k<=n;k++){ const u = u0+(u1-u0)*k/n; F(f,u-0.05,u+0.05,NY-0.12,NY+0.04,0.05,NW,C.steel,0); }
    F(f,u0,u1,NY-0.06,NY-0.03,0.1,NW-0.05,C.dark,0);
    F(f,u0-0.05,u1+0.05,NY-0.05,NY+0.12,NW-0.1,NW+0.02,C.steel,0);
    // net mesh strands
    for(let k=1;k<n*3;k++){ const u = u0+(u1-u0)*k/(n*3); F(f,u-0.015,u+0.015,NY-0.05,NY-0.01,0.1,NW-0.08,C.steel,0); }
  }
  netSide(hS,DX0-NW,DX1+NW); netSide(hN,DX0-NW,DX1+NW); netSide(hE,DZ0,DZ1); netSide(hW,DZ0,-8.9); netSide(hW,-7.1,DZ1);
  // access stair from the roof up to the deck (west side)
  const SZ0=-8.65, SZ1=-7.35, SX0=-12.1, SX1=DX0;
  const nSteps = 12, rise = (DT-TR)/nSteps, run = (SX1-SX0)/nSteps;
  for(let k=0;k<nSteps;k++){ const x = SX0+run*k; const y = TR+rise*(k+1); B(x,x+run+0.05,y-0.06,y,SZ0+0.06,SZ1-0.06,C.metalD,0); }
  for(const z of [SZ0,SZ1]){
    brace(SX0,TR+0.05,z,SX1,DT-0.05,z);
    brace(SX0,TR+1.0,z,SX1,DT+1.0,z);
    for(const t of [0.05,0.5,0.95]){ const x = SX0+(SX1-SX0)*t, y = TR+(DT-TR)*t; B(x-0.03,x+0.03,y,y+1.0,z-0.03,z+0.03,C.steel,0); }
  }
  B(SX0-0.3,SX0+0.1,TR,TR+0.1,SZ0-0.1,SZ1+0.1,C.steel,0.01);
  // handrail posts at the stair head on the deck edge
  for(const z of [SZ0,SZ1]) B(DX0+0.05,DX0+0.12,DT,DT+1.0,z-0.03,z+0.03,C.steel,0);

  // ================= SERVICE YARD (rear) =================
  // bulk liquid-oxygen tank with vaporisers, fenced
  const LX=-21.6, LZ=-14.6;
  Cy(1.1,6.2,LX,G+0.6,LZ,C.tank,16);
  add(new THREE.SphereGeometry(1.1,16,6,0,Math.PI*2,0,Math.PI/2),C.tank,LX,G+6.8,LZ);
  for(const [dx,dz] of [[0.8,0.8],[-0.8,0.8],[0.8,-0.8],[-0.8,-0.8]]) B(LX+dx-0.08,LX+dx+0.08,G+0.12,G+0.9,LZ+dz-0.08,LZ+dz+0.08,C.steel,0.01);
  B(LX-1.2,LX+1.2,G+0.12,G+0.3,LZ-1.2,LZ+1.2,C.conc,0.02);
  Cy(0.05,2.5,LX,G+6.9,LZ,C.steel,6);
  B(LX+1.1,LX+1.4,G+1.0,G+1.3,LZ-0.2,LZ+0.2,C.steel,0.01); B(LX+1.2,LX+1.4,G+0.3,G+1.0,LZ-0.1,LZ+0.1,C.steel,0);
  for(const z0 of [-12.75,-11.55]){
    B(-22.5,-20.6,G+0.12,G+0.3,z0,z0+1.0,C.steel,0.02);
    for(let k=0;k<6;k++){ const x = -22.35+k*0.32; B(x-0.05,x+0.05,G+0.3,G+3.4,z0+0.1,z0+0.9,C.metal,0); }
    B(-22.5,-20.6,G+3.4,G+3.55,z0,z0+1.0,C.steel,0.02);
  }
  B(-21.7,-21.5,G+0.3,G+0.5,-13.5,-12.7,C.steel,0);
  // chain-link fence around the oxygen enclosure
  const wireM = M(0x8f9597,{roughness:0.7});
  function fence(x0,z0,x1,z1,h=2.1){
    const len = Math.hypot(x1-x0,z1-z0), n = Math.max(1,Math.round(len/2.4));
    for(let k=0;k<=n;k++){ const x = x0+(x1-x0)*k/n, z = z0+(z1-z0)*k/n; Cy(0.045,h,x,G+0.12,z,C.metal,6); Cy(0.06,0.06,x,G+0.12+h,z,C.metal,6); }
    const nw = Math.round(len/0.3);
    for(let k=1;k<nw;k++){ if(k % Math.round(nw/n) === 0) continue; const x = x0+(x1-x0)*k/nw, z = z0+(z1-z0)*k/nw; add(new THREE.BoxGeometry(0.025,h-0.1,0.025), wireM, x, G+0.12+(h-0.1)/2, z); }
    for(let k=0;k<6;k++){ const y = G+0.25+k*(h-0.3)/6; add(new THREE.BoxGeometry(x1===x0?0.025:Math.abs(x1-x0),0.025,z1===z0?0.025:Math.abs(z1-z0)), wireM, (x0+x1)/2, y, (z0+z1)/2); }
    const r = add(new THREE.BoxGeometry(x1===x0?0.06:Math.abs(x1-x0),0.06,z1===z0?0.06:Math.abs(z1-z0)), C.metal, (x0+x1)/2, G+0.12+h-0.05, (z0+z1)/2);
  }
  fence(-22.8,-17.1,-19.7,-17.1); fence(-22.8,-17.1,-22.8,-10.3); fence(-22.8,-10.3,-19.7,-10.3); fence(-19.7,-17.1,-19.7,-12.2);
  // dumpsters
  for(const z of [-4.9,-2.8]){
    B(-22.6,-20.7,G+0.15,G+1.35,z-0.95,z+0.95,C.dumpster,0.05);
    B(-22.75,-20.6,G+1.35,G+1.45,z-1.0,z+1.0,C.dark,0.03);
    for(const zz of [z-0.7,z+0.7]) Cy(0.09,0.12,-20.9,G+0.03,zz,C.rubber,8);
    B(-20.75,-20.55,G+0.9,G+1.0,z-0.8,z+0.8,C.steel,0);
  }
  // emergency generator enclosure + exhaust + belly tank
  B(-22.7,-20.4,G+0.12,G+0.7,-1.3,2.1,C.steel,0.03);
  B(-22.6,-20.5,G+0.7,G+2.6,-1.2,2.0,C.white,0.05);
  for(let k=0;k<6;k++){ const y = G+1.0+k*0.25; B(-20.56,-20.44,y,y+0.08,-0.9,0.6,C.metalD,0); }
  B(-20.52,-20.44,G+0.9,G+2.3,1.0,1.8,C.metalD,0.01);
  Cy(0.16,1.4,-21.9,G+2.6,1.5,C.steel,10); Cy(0.2,0.12,-21.9,G+4.0,1.5,C.dark,10);
  B(-22.1,-21.3,G+2.6,G+2.85,-0.8,0.4,C.metalD,0.02);
  // pad-mounted transformer
  B(-22.6,-21.0,G+0.12,G+0.28,2.25,3.0,C.conc,0.02);
  B(-22.45,-21.15,G+0.28,G+1.6,2.32,2.95,C.utilGreen,0.04);
  B(-21.18,-21.1,G+0.5,G+1.4,2.4,2.85,C.utilGreen,0.01);
  // bollards protecting the generator
  for(const z of [-1.6,2.25]) { Cy(0.11,1.0,-20.2,G+0.14,z,C.bollard,10); Cy(0.12,0.05,-20.2,G+1.14,z,C.yellow,10); }

  // ================= LANDSCAPING, LIGHTS, SIGNS =================
  function tree(x,z,s=1,kind=0){
    const y0 = G+0.15;
    Cy(0.12*s,1.8*s,x,y0,z,C.trunk,7);
    const lm = [C.leaf,C.leaf2,C.leaf3][kind%3];
    const a = add(new THREE.IcosahedronGeometry(1.15*s,0),lm,x,y0+2.4*s,z);
    const b = add(new THREE.IcosahedronGeometry(0.85*s,0),[C.leaf2,C.leaf3,C.leaf][kind%3],x+0.5*s,y0+2.0*s,z+0.3*s);
    const c = add(new THREE.IcosahedronGeometry(0.8*s,0),lm,x-0.45*s,y0+2.9*s,z-0.25*s);
    a.rotation.set(0.3*kind,0.7*kind,0); b.rotation.y = 1.1*kind;
    add(cyl(0.45*s,0.5*s,0.06,10),C.mulch,x,y0+0.02,z);
  }
  function shrub(x,z,r=0.5,m=C.leaf2){ const s = add(new THREE.DodecahedronGeometry(r,0),m,x,G+0.15+r*0.6,z); s.scale.set(1,0.75,1); s.rotation.y = x*1.7; }
  // street-front strip
  tree(20.9,-15.6,1.0,0); tree(20.9,-9.9,1.05,1); tree(20.9,-0.3,1.0,2); tree(20.9,15.0,1.0,1);
  for(const z of [-17.0,-13.4,-12.0,-7.6,-2.8,-1.4,1.9]) shrub(22.2,z,0.45);
  for(const x of [19.6,22.2]) for(const z of [12.8,17.2]) shrub(x,z,0.45,C.leaf);
  // canopy island trees
  tree(13.05,-15.8,0.7,2); tree(13.05,0.8,0.7,0);
  // patient garden
  tree(-20.6,16.2,1.05,1); tree(-15.2,16.3,0.95,0); tree(-9.2,16.2,1.0,2); tree(-5.6,13.6,0.8,1);
  for(const [x,z] of [[-22.1,13.2],[-18.2,13.1],[-11.4,13.1],[-16.8,16.7],[-7.4,16.7],[-21.9,16.9],[-12.2,16.9]]) shrub(x,z,0.5,C.leaf3);
  // north strip and back strip shrubs
  for(let x=-2; x<18; x+=3.4) shrub(x,17.55,0.26,C.leaf);
  for(let x=-18.4; x<22; x+=2.6) shrub(x,-17.65,0.25,x>4?C.leaf3:C.leaf2);
  // benches
  function bench(x,z,rot){
    const g = group(x,G+0.14,z); g.rotation.y = rot;
    for(const s of [-0.75,0.75]){ B(s-0.04,s+0.04,0,0.45,-0.22,0.22,C.frameD,0,g); B(s-0.04,s+0.04,0.45,0.9,0.16,0.22,C.frameD,0,g); }
    for(let k=0;k<3;k++) B(-0.9,0.9,0.42,0.47,-0.22+k*0.15,-0.1+k*0.15,C.wood,0.01,g);
    for(let k=0;k<2;k++) B(-0.9,0.9,0.58+k*0.17,0.68+k*0.17,0.2,0.25,C.wood,0.01,g);
  }
  bench(-18.6,14.0,0); bench(-10.2,14.0,0); bench(-16.0,15.6,Math.PI); bench(-7.6,15.6,Math.PI);
  bench(5.0,-15.6,Math.PI/2); bench(5.0,-0.8,Math.PI/2); bench(5.0,1.4,Math.PI/2);
  // trash cans + bike rack on the front sidewalk
  for(const [x,z] of [[4.6,-13.6],[4.6,-2.0],[-12.6,12.9]]) { Cy(0.28,0.95,x,G+0.14,z,C.frameD,10); Cy(0.31,0.06,x,G+1.09,z,C.metal,10); }
  for(let k=0;k<4;k++){ const z = -16.9+k*0.55; const r = add(new THREE.TorusGeometry(0.38,0.035,5,10,Math.PI),C.metal,5.6,G+0.14,z); r.rotation.y = Math.PI/2; }
  // light poles
  function pole(x,z,dirs,h=7.5){
    Cy(0.28,0.55,x,G+0.1,z,C.conc,10);
    Cy(0.08,h,x,G+0.65,z,C.metalD,8);
    for(const d of dirs){ const dx = Math.cos(d), dz = Math.sin(d);
      const arm = B(x+Math.min(0,dx*1.0)-0.05,x+Math.max(0,dx*1.0)+0.05,G+0.65+h-0.12,G+0.65+h-0.02,z+Math.min(0,dz*1.0)-0.05,z+Math.max(0,dz*1.0)+0.05,C.metalD,0);
      B(x+dx*1.15-0.3,x+dx*1.15+0.3,G+0.65+h-0.2,G+0.65+h,z+dz*1.15-0.3,z+dz*1.15+0.3,C.frameD,0.02);
      B(x+dx*1.15-0.24,x+dx*1.15+0.24,G+0.65+h-0.24,G+0.65+h-0.2,z+dz*1.15-0.24,z+dz*1.15+0.24,C.lamp,0);
    }
  }
  pole(19.3,-12.95,[Math.PI]); pole(19.3,-4.85,[Math.PI]); pole(19.3,2.0,[Math.PI,Math.PI/2]);
  pole(0.55,17.55,[-Math.PI/2]); pole(8.65,17.55,[-Math.PI/2]); pole(16.75,17.55,[-Math.PI/2]);
  pole(13.05,-14.2,[0,Math.PI],7.0); pole(13.05,-0.6,[0,Math.PI],7.0);
  // short garden lamp posts
  for(const x of [-19.5,-13.3,-7.0]) { Cy(0.06,2.6,x,G+0.17,14.7,C.frameD,8); B(x-0.18,x+0.18,G+2.77,G+3.15,14.52,14.88,C.lamp,0.02); B(x-0.22,x+0.22,G+3.15,G+3.25,14.48,14.92,C.frameD,0.02); }
  // monument sign with team cross at the street
  B(20.0,21.8,G+0.15,G+0.55,-7.2,-4.6,C.precast,0.03);
  B(20.6,21.2,G+0.55,G+2.6,-7.0,-4.8,C.brick,0.03);
  B(20.55,21.25,G+2.6,G+2.75,-7.05,-4.75,C.coping,0.02);
  B(20.5,20.62,G+1.6,G+2.4,-6.45,-6.15,T,0.01); B(20.5,20.62,G+1.85,G+2.15,-6.7,-5.9,T,0.01);
  B(20.5,20.6,G+1.9,G+2.1,-5.6,-5.0,C.white,0.01); B(20.5,20.6,G+1.6,G+1.75,-5.6,-5.2,C.white,0.01);
  for(const z of [-7.6,-4.2]) shrub(20.9,z,0.4,C.leaf3);
  // directional sign near the drive entrance: blank white panels on two posts
  for(const z of [12.7,13.9]) Cy(0.05,2.2,19.6,G+0.15,z,C.metalD,6);
  B(19.55,19.65,G+1.4,G+2.4,12.5,14.1,C.white,0.02); B(19.5,19.56,G+1.95,G+2.25,12.65,13.05,T,0.01);
  // flagpole with plain team banner
  Cy(0.4,0.3,21.4,G+0.15,-12.6,C.conc,10);
  Cy(0.07,9.5,21.4,G+0.45,-12.6,C.metal,8);
  add(new THREE.SphereGeometry(0.12,8,6),C.metal,21.4,G+10.0,-12.6);
  B(21.45,22.9,G+8.5,G+9.5,-12.62,-12.58,T,0); B(21.46,21.52,G+8.5,G+9.5,-12.66,-12.54,C.metal,0);
  // fire hydrant
  Cy(0.14,0.6,19.2,G+0.15,1.9,C.hydrant,8); Cy(0.17,0.08,19.2,G+0.75,1.9,C.hydrant,8); B(19.05,19.35,G+0.4,G+0.5,1.7,2.1,C.hydrant,0.01);
  // ED drive: bollards at the canopy columns' faces and a small ambulance-only sign
  Cy(0.05,2.1,-5.4,G+0.14,4.4,C.metalD,6); B(-5.45,-5.35,G+1.5,G+2.2,4.1,4.7,C.white,0.01); B(-5.48,-5.44,G+1.7,G+2.0,4.25,4.55,C.red,0);
  // ================= EXTRA DETAIL =================
  // cooling tower (chiller plant) on the podium roof
  { const x0=1.3, x1=3.6, z0=-16.5, z1=-12.6;
    for(const x of [x0+0.1,x1-0.1]) for(const z of [z0+0.1,z1-0.1]) B(x-0.1,x+0.1,PR,PR+0.5,z-0.1,z+0.1,C.steel,0.01);
    B(x0,x1,PR+0.5,PR+0.65,z0,z1,C.steel,0.02);
    B(x0+0.05,x1-0.05,PR+0.65,PR+2.6,z0+0.05,z1-0.05,C.metal,0.05);
    const fW2 = {ax:'z',p:z1-0.05,s:1}, fE2 = {ax:'z',p:z0+0.05,s:-1}, fX2 = {ax:'x',p:x1-0.05,s:1};
    for(const f of [fW2,fE2]) for(let k=0;k<6;k++){ const y = PR+0.8+k*0.2; F(f,x0+0.2,x1-0.2,y,y+0.08,0,0.1,C.metalD,0); }
    for(let k=0;k<6;k++){ const y = PR+0.8+k*0.2; F(fX2,z0+0.2,z1-0.2,y,y+0.08,0,0.1,C.metalD,0); }
    B(x0,x1,PR+2.6,PR+2.75,z0,z1,C.metalD,0.02);
    for(const z of [-15.5,-13.6]){ Cy(0.85,0.7,2.45,PR+2.75,z,C.metal,16); Cy(0.88,0.06,2.45,PR+3.45,z,C.steel,16); Cy(0.12,0.2,2.45,PR+3.4,z,C.dark,8);
      for(let k=0;k<3;k++){ const bl = B(1.75,3.15,PR+3.32,PR+3.36,z-0.06,z+0.06,C.dark,0); bl.rotation.y = k*Math.PI/3; } }
    for(let k=0;k<7;k++) B(x1-0.02,x1+0.04,PR+0.7+k*0.3,PR+0.74+k*0.3,-14.9,-14.4,C.steel,0);
    for(const z of [-14.9,-14.4]) B(x1-0.02,x1+0.06,PR+0.5,PR+2.75,z-0.03,z+0.03,C.steel,0);
    B(0.2,1.3,PR+0.6,PR+0.85,-14.1,-13.9,C.steel,0.01); B(0.2,0.45,PR,PR+0.85,-14.1,-13.9,C.steel,0.01);
  }
  // walkway pads across the podium roof to the units
  for(let k=0;k<14;k++) B(-17.5+k*1.25,-16.7+k*1.25,PR,PR+0.04,0.0,0.8,C.metalD,0);
  for(let k=0;k<4;k++) B(-0.9,-0.1,PR,PR+0.04,-2.2+k*1.0,-1.4+k*1.0,C.metalD,0);
  // gas / chilled-water pipe run on supports
  for(let k=0;k<6;k++){ const z = -4.5+k*1.35; B(-11.95,-11.35,PR,PR+0.35,z-0.08,z+0.08,C.steel,0.01); }
  for(const [x,r,m] of [[-11.8,0.08,C.yellow],[-11.5,0.11,C.metal]]){ const pp = add(cyl(r,r,7.0,8),m,x,PR+0.35+r,-1.15); pp.rotation.x = Math.PI/2; }
  // guardrail around the roof hatch
  for(const [x,z] of [[-2.0,-3.8],[-0.7,-3.8],[-2.0,-2.5],[-0.7,-2.5]]) B(x-0.03,x+0.03,PR,PR+1.05,z-0.03,z+0.03,C.yellow,0);
  B(-2.03,-0.67,PR+1.0,PR+1.06,-3.83,-3.77,C.yellow,0); B(-2.03,-0.67,PR+1.0,PR+1.06,-2.53,-2.47,C.yellow,0); B(-2.03,-1.97,PR+1.0,PR+1.06,-3.8,-2.5,C.yellow,0);
  // dish and whip antennas on the penthouse
  B(-15.2,-14.6,HT+0.12,HT+0.3,-9.0,-8.4,C.steel,0.01); Cy(0.05,0.8,-14.9,HT+0.3,-8.7,C.steel,6);
  { const d = add(new THREE.SphereGeometry(0.5,12,6,0,Math.PI*2,0,0.9),C.white,-14.9,HT+1.25,-8.7); d.rotation.z = Math.PI/2+0.5; d.material = C.white;
    B(-14.95,-14.5,HT+1.0,HT+1.06,-8.73,-8.67,C.steel,0); }
  for(const [x,z] of [[-12.0,-7.4],[-15.9,-7.4]]){ B(x-0.12,x+0.12,HT+0.12,HT+0.22,z-0.12,z+0.12,C.steel,0.01); Cy(0.025,2.2,x,HT+0.22,z,C.dark,5); }
  // window-washing davit bases along the tower roof edge
  for(const x of [-15,-12,-9,-6,-3,0]) for(const z of [TZ0+0.5,TZ1-0.5]) { if(x>-10 && x<1 && z<-6) continue; Cy(0.09,0.6,x,TR,z,C.steel,8); Cy(0.16,0.05,x,TR,z,C.steel,8); }
  // planters at the entrance and along the north sidewalk
  for(const [x,z] of [[5.9,-12.4],[5.9,-3.2],[-0.6,3.8],[2.4,3.8]]){ B(x-0.45,x+0.45,G+0.13,G+0.7,z-0.45,z+0.45,C.precast,0.04); B(x-0.38,x+0.38,G+0.65,G+0.72,z-0.38,z+0.38,C.mulch,0); const sh = add(new THREE.DodecahedronGeometry(0.4,0),C.leaf3,x,G+0.98,z); sh.scale.set(1,0.8,1); }
  // EV chargers on the north strip
  for(const x of [-0.8,1.9,4.6]){ B(x-0.22,x+0.22,G+0.15,G+0.3,17.25,17.65,C.conc,0.02); B(x-0.16,x+0.16,G+0.3,G+1.6,17.32,17.58,C.white,0.03); B(x-0.12,x+0.12,G+1.1,G+1.45,17.3,17.33,C.glass,0); B(x-0.1,x+0.1,G+0.8,G+0.95,17.28,17.32,C.dark,0); B(x-0.17,x+0.17,G+1.5,G+1.58,17.3,17.6,T,0.01); }
  // gas meter set on the rear wall
  { const f = fW; F(f,0.4,1.8,G,G+0.12,0,0.6,C.conc,0.01);
    for(const z of [0.75,1.45]){ F(f,z-0.2,z+0.2,G+0.6,G+1.1,0.15,0.45,C.metal,0.03); F(f,z-0.04,z+0.04,G+0.12,G+0.6,0.26,0.34,C.yellow,0); F(f,z-0.04,z+0.04,G+1.1,G+1.6,0.26,0.34,C.yellow,0); }
    F(f,0.6,1.6,G+1.55,G+1.63,0.0,0.34,C.yellow,0); }
  // utility poles with three-wire line along the street edge
  for(const z of [-16.9,16.9]){
    Cy(0.16,10.2,22.55,G+0.12,z,C.wood,8);
    B(22.42,22.68,G+9.4,G+9.55,z-0.95,z+0.95,C.wood,0.02);
    for(const dz of [-0.8,0,0.8]) Cy(0.05,0.2,22.55,G+9.55,z+dz,C.white,6);
    B(22.6,22.72,G+8.6,G+8.75,z-0.5,z+0.5,C.wood,0.01);
  }
  for(const dz of [-0.8,0,0.8]) B(22.53,22.57,G+9.72,G+9.76,-16.9+dz,16.9+dz,C.dark,0);
  Cy(0.32,0.9,22.08,G+7.4,-16.9,C.metalD,10); B(22.2,22.45,G+7.9,G+8.05,-17.0,-16.8,C.steel,0);
  // stop sign at the drive exit and pedestrian-crossing signs
  Cy(0.04,2.2,19.2,G+0.15,2.35,C.metal,6);
  { const st = add(cyl(0.38,0.38,0.04,8),C.red,19.25,G+2.1,2.35); st.rotation.z = Math.PI/2; st.rotation.x = Math.PI/8;
    const ri = add(cyl(0.3,0.3,0.05,8),C.white,19.26,G+2.1,2.35); ri.rotation.z = Math.PI/2; ri.rotation.x = Math.PI/8; const rc = add(cyl(0.26,0.26,0.06,8),C.red,19.27,G+2.1,2.35); rc.rotation.z = Math.PI/2; rc.rotation.x = Math.PI/8; }
  for(const [x,z] of [[13.05,-10.1],[6.5,4.3]]){ Cy(0.04,2.3,x,G+0.13,z,C.metal,6); const ds = B(x-0.03,x+0.03,G+2.0,G+2.55,z-0.28,z+0.28,C.yellow,0); ds.rotation.x = Math.PI/4; }
  // speed humps
  B(-0.4,0.4,G,G+0.07,4.6,11.8,C.yellow,0.03); B(7.15,12.4,G,G+0.07,-15.4,-14.8,C.yellow,0.03);
  // team accent segments along the ED canopy front fascia
  for(let k=0;k<5;k++){ const a = -18.6+2.45*k; B(a,a+2.2,4.75,5.05,EZ1+0.18,EZ1+0.24,T,0.01); }
  // pergola over the garden path
  for(const x of [-14.6,-11.9]) for(const z of [13.7,15.7]) B(x-0.09,x+0.09,G+0.17,G+2.6,z-0.09,z+0.09,C.wood,0.02);
  for(const z of [13.7,15.7]) B(-15.0,-11.5,G+2.6,G+2.8,z-0.08,z+0.08,C.wood,0.02);
  for(let k=0;k<8;k++){ const x = -14.85+k*0.45; B(x-0.05,x+0.05,G+2.8,G+2.92,13.4,16.0,C.wood,0.01); }
  // sidewalk score joints
  const jM = M(0x9f9a90);
  for(let z=-16; z<4.6; z+=1.5) B(4.05,6.95,G+0.14,G+0.152,z-0.025,z+0.025,jM,0);
  for(let x=-5.2; x<4; x+=1.5) B(x-0.025,x+0.025,G+0.14,G+0.152,3.05,4.55,jM,0);
  for(let x=-17.8; x<-6.2; x+=1.5) B(x-0.025,x+0.025,G+0.14,G+0.152,3.05,4.25,jM,0);
  for(let z=-16; z<3; z+=1.6) B(-22.95,-19.05,G+0.14,G+0.152,z-0.025,z+0.025,jM,0);
  // storm drains
  for(const [x,z] of [[9.9,-11],[9.9,0],[4.2,8.2],[-8,8.2],[15,8.2]]) B(x-0.4,x+0.4,G,G+0.02,z-0.25,z+0.25,C.dark,0);
  // garden: decorative metal fence along the drive side, with a gap for the path
  { const fz = 12.75, fm = C.frameD;
    for(const [a,b] of [[-22.8,-13.95],[-12.65,-4.4]]){
      B(a,b,G+0.25,G+0.29,fz-0.02,fz+0.02,fm,0); B(a,b,G+1.0,G+1.04,fz-0.02,fz+0.02,fm,0);
      for(let x=a; x<=b+0.01; x+=0.3) B(x-0.015,x+0.015,G+0.15,G+1.1,fz-0.015,fz+0.015,fm,0);
      for(const x of [a,b]) B(x-0.05,x+0.05,G+0.15,G+1.2,fz-0.05,fz+0.05,fm,0);
    } }
  // flower beds in the garden
  const flowers = [M(0xd9443a),M(0xf0c43a),M(0xe7e3f0),M(0xc95fa0)];
  for(let k=0;k<28;k++){ const x = -22.3+ (k%14)*1.25 + ((k*7)%5)*0.08, z = k<14 ? 13.35 : 16.75; if(Math.abs(x+13.3)<0.8) continue;
    const f = add(new THREE.DodecahedronGeometry(0.18,0),flowers[k%4],x,G+0.27,z+((k*3)%3-1)*0.12); f.scale.set(1,0.7,1); }
  // small split condensers on the podium roof
  for(let k=0;k<6;k++){ const x = -17.8+k*1.05; B(x-0.4,x+0.4,PR,PR+0.12,-4.5,-3.8,C.steel,0.01); B(x-0.38,x+0.38,PR+0.12,PR+0.75,-4.45,-3.85,C.white,0.03); Cy(0.24,0.03,x,PR+0.75,-4.15,C.dark,10); }
  // helipad: fire cabinet, hose reel and foam extinguisher at the stair head
  B(DX0+0.2,DX0+0.75,DT,DT+0.9,-9.8,-9.3,C.red,0.02); B(DX0+0.25,DX0+0.7,DT+0.2,DT+0.8,-9.32,-9.27,C.glassL,0);
  Cy(0.18,0.8,DX0+0.5,DT,-6.75,C.red,10); Cy(0.05,0.12,DX0+0.5,DT+0.8,-6.75,C.dark,6);
  // stair head landing rails
  B(DX0+0.05,DX0+0.12,DT+0.95,DT+1.01,SZ0-0.03,SZ1+0.03,C.steel,0);
  // accessible-parking signs (blank white panels) at the two stalls nearest the entrance
  for(const z of [-8.9,-6.2]){ Cy(0.04,2.0,18.75,G+0.15,z,C.metal,6); B(18.71,18.77,G+1.5,G+2.0,z-0.2,z+0.2,C.white,0.01); }
  // bicycles at the rack
  for(const z of [-16.62,-15.52]){
    for(const x of [5.15,6.05]){ const w = add(new THREE.TorusGeometry(0.3,0.03,5,12),C.dark,x,G+0.45,z); }
    B(5.15,6.05,G+0.66,G+0.7,z-0.02,z+0.02,C.red,0); B(5.4,5.44,G+0.45,G+0.9,z-0.02,z+0.02,C.red,0);
    B(5.32,5.56,G+0.9,G+0.94,z-0.06,z+0.06,C.dark,0); B(5.95,5.99,G+0.45,G+0.95,z-0.02,z+0.02,C.metal,0); B(5.92,6.02,G+0.95,G+0.98,z-0.22,z+0.22,C.dark,0);
  }
  // podium corner pilasters
  for(const [x,z] of [[PX1,PZ1],[PX1,PZ0],[PX0,PZ1],[PX0,PZ0]]) B(x-0.22,x+0.22,G,PTOP,z-0.22,z+0.22,C.precast,0.03);
  // street lights on the utility poles
  for(const z of [-16.9,16.9]){ B(21.3,22.4,G+8.2,G+8.3,z-0.05,z+0.05,C.metalD,0); B(20.95,21.45,G+8.05,G+8.3,z-0.18,z+0.18,C.frameD,0.03); B(21.0,21.4,G+8.0,G+8.05,z-0.14,z+0.14,C.lamp,0); }
  // "main entrance" sign panel on the drop-off canopy
  B(13.4,13.6,4.75,5.6,-10.2,-4.8,C.white,0.03); B(13.58,13.64,5.0,5.35,-9.7,-9.2,T,0.01); B(13.58,13.62,5.12,5.24,-8.9,-5.4,C.metalD,0);
  for(const z of [-10.0,-5.0]) B(13.38,13.5,4.55,4.8,z-0.05,z+0.05,C.steel,0);
  // roof racks on the SUVs are part of car(); flood lights under ED canopy columns
  for(const x of [-18.35,-12.55,-6.75]) { B(x-0.12,x+0.12,3.6,3.8,11.45,11.6,C.frameD,0.01); B(x-0.1,x+0.1,3.55,3.6,11.47,11.58,C.lamp,0); }
  // lightning-protection air terminals along the tower parapet
  for(let x=TX0+0.6; x<TX1; x+=2.2) for(const z of [TZ0+0.15,TZ1-0.15]) Cy(0.02,0.55,x,TTOP+1.0,z,C.steel,4);
  for(let z=TZ0+2.4; z<TZ1-1; z+=2.4) for(const x of [TX0+0.15,TX1-0.15]) Cy(0.02,0.55,x,TTOP+1.0,z,C.steel,4);
  // high-plume lab exhaust stacks on the penthouse roof
  for(const z of [-11.6,-10.2,-8.8]){ const x = -13.0; B(x-0.45,x+0.45,HT+0.12,HT+0.3,z-0.45,z+0.45,C.steel,0.02); Cy(0.36,0.7,x,HT+0.3,z,C.metal,12); Cy(0.2,1.8,x,HT+1.0,z,C.metal,10); Cy(0.24,0.18,x,HT+2.55,z,C.dark,10); }
  // fire department connection, knox box and alarm strobe by the entrance
  F(fFront,-1.95,-1.75,G+0.6,G+0.75,0,0.12,C.brass,0); F(fFront,-1.45,-1.25,G+0.6,G+0.75,0,0.12,C.brass,0);
  F(fFront,-2.1,-1.1,G+0.45,G+0.9,-0.02,0.04,C.metal,0.01); F(fFront,-2.0,-1.2,G+1.1,G+1.5,-0.02,0.04,C.red,0.01);
  F(fFront,-0.8,-0.5,G+1.6,G+1.95,-0.02,0.1,C.dark,0.01); F(fFront,-0.35,-0.15,G+2.6,G+2.8,-0.02,0.1,C.red,0.01);
  // fresh-air intake louvre on the north face
  F(fN,-18.6,-17.0,G+3.1,G+3.75,-0.02,0.05,C.frameD,0.01);
  for(let k=0;k<5;k++) F(fN,-18.5,-17.1,G+3.15+k*0.12,G+3.21+k*0.12,0.02,0.12,C.metal,0);
  // ambulance whip antennas
  for(const x of [-15.45,-9.65]) { Cy(0.025,0.9,x+0.3,G+3.0,7.2,C.dark,5); }
  // extra pole lighting the ED drive and garden edge
  pole(-4.6,13.1,[-Math.PI/2,0],6.5);
  // north sidewalk benches and bins
  bench(-1.9,4.15,Math.PI); bench(1.1,4.15,Math.PI);
  for(const [x,z] of [[3.6,4.1],[-16.9,3.75]]) { Cy(0.28,0.95,x,G+0.14,z,C.frameD,10); Cy(0.31,0.06,x,G+1.09,z,C.metal,10); }
  // low hedge along the front parking kerb and the north row
  for(let k=0;k<14;k++) shrub(19.15,-17.0+k*1.42,0.33,k%2?C.leaf:C.leaf2);
  for(let x=-0.3; x<18; x+=3.4) shrub(x,17.62,0.24,C.leaf3);
  // security cameras on the podium corners
  for(const [f,u] of [[fN,3.5],[fN,-18.5],[fFront,-16.5],[fFront,2.5],[fW,-16.5],[fW,2.5]]){ F(f,u-0.06,u+0.06,G+3.4,G+3.6,0,0.3,C.metalD,0); F(f,u-0.1,u+0.1,G+3.25,G+3.45,0.2,0.55,C.white,0.02); }
  // garden path bollard lights and a small fountain
  for(let k=0;k<8;k++){ const x = -21.0+k*2.1; if(Math.abs(x+17.3)<1.0) continue; const z = k%2 ? 15.4 : 14.0; Cy(0.08,0.75,x,G+0.17,z,C.frameD,8); Cy(0.09,0.08,x,G+0.92,z,C.lamp,8); }
  Cy(0.75,0.4,-17.3,G+0.2,14.7,C.precast,14); Cy(0.6,0.05,-17.3,G+0.57,14.7,C.glassL,14); Cy(0.12,0.5,-17.3,G+0.6,14.7,C.precast,8); Cy(0.25,0.08,-17.3,G+1.1,14.7,C.precast,10);
  // waiting bench under the ED canopy
  bench(-17.3,3.55,Math.PI);
  // shrubs around the flagpole base
  for(const [x,z] of [[20.8,-12.6],[22.0,-12.6],[21.4,-13.3],[21.4,-11.9]]) shrub(x,z,0.3,C.leaf3);
  // a few more exhaust fans on the podium roof
  for(const [x,z] of [[-18.0,-10.0],[-18.0,-6.2],[3.0,-1.6]]) fan(x,PR,z,0.3);
}});
