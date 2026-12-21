// Hospital (standalone) — RTS copy of the community hospital: one bold building filling its lot.
// Lot 46 m (X, front at +X) × 36 m (Z). Three-storey brick podium covering most of the lot, an
// eight-storey patient tower rising out of it, a glass stair core with a blank sign crown, a covered
// emergency entrance canopy at the front, rooftop plant, and an elevated helipad on the tower roof.
// No parking, vehicles, trees or people: the base is only a thin concrete pad under the building.
registerVehicle({ id:'hospital-rts', name:'Hospital (standalone)', nation:'United States', role:'Heals units and raises population growth', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const T = mats.team;
  const C = {
    conc: paint(0xc9c4b9), kerb: paint(0xb5b0a6), clad: paint(0xe8e4da), clad2: paint(0xd8d3c7), joint: M(0xaaa69d),
    brick: paint(0xa96b4d), brick2: paint(0x9a5f44), precast: paint(0xdcd5c5), glass: M(0x2e566e, {roughness:0.25, metalness:0.2}),
    glassL: M(0x47768f, {roughness:0.3}), frame: M(0x5a5f63, {roughness:0.6}), frameD: M(0x3b3f43),
    roof: M(0xb8bab7), coping: paint(0xd2cec4), metal: paint(0xa3a8ab), metalD: M(0x6e7478), steel: mats.steel,
    dark: mats.dark, rubber: mats.rubber, white: paint(0xf3f3ef), lamp: mats.lamp, yellow: M(0xe2b42a),
    green: M(0x58c878, {emissive:0x1e6a34}), deck: paint(0x8e9190), bollard: paint(0xe2b42a), red: M(0xb0301f),
    brass: mats.brass, orange: M(0xe8641e),
  };
  const G = 0.3;                     // pad top
  const FH = 4.2;                    // storey height
  const B = (x0,x1,y0,y1,z0,z1,m,bev=0.03,par) => add(box(x1-x0,y1-y0,z1-z0,bev), m, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, par);
  const Cy = (r,h,x,y0,z,m,seg=10,par) => add(cyl(r,r,h,seg), m, x, y0+h/2, z, par);
  // face helper: f = {ax:'x'|'z', p:plane, s:±1 outward}; u runs along the face, o = offset outward from the plane
  const F = (f,u0,u1,y0,y1,o0,o1,m,bev=0.02) => {
    const a = f.p + f.s*o0, b = f.p + f.s*o1, lo = Math.min(a,b), hi = Math.max(a,b);
    return f.ax === 'z' ? B(u0,u1,y0,y1,lo,hi,m,bev) : B(lo,hi,y0,y1,u0,u1,m,bev);
  };
  // point on a face: returns [x,z] at u along the face, offset o outward
  const P = (f,u,o) => f.ax === 'z' ? [u, f.p + f.s*o] : [f.p + f.s*o, u];
  function ribbon(f,u0,u1,y0,y1,sp=1.5,o={}){
    F(f,u0,u1,y0,y1,-0.05,0.04,o.glass||C.glass,0);
    const n = Math.max(1, Math.round((u1-u0)/sp));
    for(let i=0;i<=n;i++){ const u = u0+(u1-u0)*i/n; F(f,u-0.05,u+0.05,y0,y1,-0.02,0.12,C.frame,0); }
    F(f,u0,u1,y1-0.07,y1,-0.02,0.12,C.frame,0);
    F(f,u0-0.08,u1+0.08,y0-0.12,y0,-0.02,0.2,o.sill||C.coping,0.02);
    if(o.transom) F(f,u0,u1,o.transom-0.04,o.transom+0.04,-0.02,0.1,C.frame,0);
  }
  function door2(f,u0,u1,y0,y1){            // glass double door with frame and push bars
    F(f,u0,u1,y0,y1,-0.05,0.05,C.glassL,0);
    F(f,u0-0.08,u0+0.06,y0,y1+0.08,-0.02,0.14,C.frameD,0);
    F(f,u1-0.06,u1+0.08,y0,y1+0.08,-0.02,0.14,C.frameD,0);
    F(f,u0,u1,y1-0.02,y1+0.08,-0.02,0.14,C.frameD,0);
    F(f,(u0+u1)/2-0.04,(u0+u1)/2+0.04,y0,y1,-0.02,0.12,C.frameD,0);
    F(f,u0+0.15,(u0+u1)/2-0.15,y0+1.0,y0+1.06,0,0.16,C.metal,0);
    F(f,(u0+u1)/2+0.15,u1-0.15,y0+1.0,y0+1.06,0,0.16,C.metal,0);
  }
  function brace(x0,y0,z0,x1,y1,z1,m=C.steel,t=0.1){
    const dx=x1-x0, dy=y1-y0, dz=z1-z0, len = Math.hypot(dx,dy,dz);
    const b = add(new THREE.BoxGeometry(t,len,t),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(dx,dy,dz).normalize());
    return b;
  }

  // ================= PAD =================
  B(-23,23,0,G,-18,18,C.conc,0.06);
  B(-22.9,22.9,G-0.02,G+0.02,-17.9,-17.7,C.kerb,0); B(-22.9,22.9,G-0.02,G+0.02,17.7,17.9,C.kerb,0);
  B(-22.9,-22.7,G-0.02,G+0.02,-17.7,17.7,C.kerb,0); B(22.7,22.9,G-0.02,G+0.02,-17.7,17.7,C.kerb,0);

  // ================= PODIUM (3 storeys, brick) =================
  const PX0=-21.5, PX1=17, PZ0=-16.5, PZ1=16.5, PTOP=G+3*FH;     // 12.9
  B(PX0,PX1,G,PTOP,PZ0,PZ1,C.brick,0.05);
  const PR = PTOP+0.06;
  B(PX0+0.35,PX1-0.35,PTOP-0.05,PR,PZ0+0.35,PZ1-0.35,C.roof,0);
  // parapet + coping all round
  const ppar = (x0,x1,z0,z1) => { B(x0,x1,PTOP,PTOP+0.85,z0,z1,C.brick,0.02); B(x0-0.07,x1+0.07,PTOP+0.85,PTOP+0.97,z0-0.07,z1+0.07,C.coping,0.02); };
  ppar(PX0,PX1,PZ0,PZ0+0.35); ppar(PX0,PX1,PZ1-0.35,PZ1); ppar(PX0,PX0+0.35,PZ0+0.35,PZ1-0.35); ppar(PX1-0.35,PX1,PZ0+0.35,PZ1-0.35);
  const fFront = {ax:'x',p:PX1,s:1}, fBack = {ax:'x',p:PX0,s:-1}, fN = {ax:'z',p:PZ1,s:1}, fS = {ax:'z',p:PZ0,s:-1};
  const band = (f,u0,u1,y0,y1) => F(f,u0,u1,y0,y1,-0.02,0.1,C.precast,0.03);
  const fy0 = i => G+FH*i+1.0, fy1 = i => G+FH*i+3.1;
  // pilasters split each face into bays
  function pilasters(f,us){ for(const u of us) F(f,u-0.35,u+0.35,G,PTOP+0.97,-0.02,0.22,C.precast,0.03); }
  // generic bay: ribbon windows on given floors
  function bay(f,u0,u1,floors,sp=1.4){ for(const i of floors) ribbon(f,u0+0.7,u1-0.7,fy0(i),fy1(i),sp,{transom:fy0(i)+0.6}); }
  // floor-line bands, base course and the TEAM fascia band (segmented per bay) on a face
  function podiumBands(f,us,skip=[]){
    for(let k=0;k<us.length-1;k++){
      const a = us[k]+0.35, b = us[k+1]-0.35;
      if(skip.includes(k)) continue;
      band(f,a,b,G,G+0.6);
      for(const i of [1,2]) band(f,a,b,G+FH*i+0.25,G+FH*i+0.75);
    }
    for(let k=0;k<us.length-1;k++){
      const a = us[k]+0.35, b = us[k+1]-0.35;
      band(f,a,b,PTOP-1.4,PTOP-0.15);
      F(f,a+0.15,b-0.15,PTOP-1.2,PTOP-0.35,0.06,0.18,T,0.03);          // team band segment
    }
  }
  // ---- north (+Z) and south (-Z) long faces ----
  const LU = [PX0,-15,-8.5,-2,4.5,11,PX1];
  for(const f of [fN,fS]){
    pilasters(f,LU); podiumBands(f,LU);
    for(let k=0;k<LU.length-1;k++){
      const a = LU[k]+0.35, b = LU[k+1]-0.35;
      bay(f,a,b, k===2 ? [1,2] : [0,1,2]);
    }
    // ground-floor exit door in bay 2
    door2(f,-6.2,-4.4,G,G+2.8); F(f,-6.5,-4.1,G+2.95,G+3.15,0,0.9,C.metal,0.02);
    ribbon(f,-7.9,-6.8,G+1.0,G+3.1,1.1); ribbon(f,-3.8,-2.7,G+1.0,G+3.1,1.1);
  }
  // ---- back (-X) face: service side with two loading doors ----
  const BU = [PZ0,-10,-3.5,3.5,10,PZ1];
  pilasters(fBack,BU); podiumBands(fBack,BU);
  for(let k=0;k<BU.length-1;k++){ const a = BU[k]+0.35, b = BU[k+1]-0.35; bay(fBack,a,b,(k===4)?[0,1,2]:[1,2]); }
  ribbon(fBack,-15.45,-13.5,G+1.0,G+3.1,1.0,{transom:G+1.6}); ribbon(fBack,6.9,8.95,G+1.0,G+3.1,1.0,{transom:G+1.6});
  for(const [z0,z1] of [[-8.6,-5.0],[-1.8,1.8]]){
    F(fBack,z0-0.2,z1+0.2,G,G+4.0,-0.02,0.14,C.precast,0.02);
    F(fBack,z0,z1,G,G+3.7,0,0.16,C.metal,0);
    for(let k=1;k<10;k++){ const y = G+0.37*k; F(fBack,z0+0.05,z1-0.05,y-0.02,y+0.02,0.12,0.2,C.metalD,0); }
    F(fBack,z0-0.1,z1+0.1,G+3.7,G+4.1,0,0.45,C.metalD,0.02);          // coil housing
    F(fBack,z0+0.3,z0+0.6,G+0.15,G+0.9,0,0.3,C.rubber,0.02); F(fBack,z1-0.6,z1-0.3,G+0.15,G+0.9,0,0.3,C.rubber,0.02);
    for(const z of [z0-0.45,z1+0.45]){ const [x] = P(fBack,z,0.4); Cy(0.13,1.15,x,G,z,C.bollard,10); Cy(0.14,0.06,x,G+1.15,z,C.yellow,10); }
    F(fBack,z0-0.3,z1+0.3,G+4.3,G+4.45,-0.02,1.2,C.metal,0.02);          // dock canopy
    for(const z of [z0-0.2,z1+0.2]) brace(...[P(fBack,z,0.02)[0],G+3.6,z], ...[P(fBack,z,1.15)[0],G+4.32,z].slice(0,2), z, C.steel, 0.07);
  }
  door2(fBack,4.5,6.3,G,G+2.6); F(fBack,4.2,6.6,G+2.75,G+2.9,0,0.9,C.metal,0.02);
  door2(fBack,-12.9,-11.1,G,G+2.6); F(fBack,-13.2,-10.8,G+2.75,G+2.9,0,0.9,C.metal,0.02);
  // ---- front (+X) face ----
  const FU = [PZ0,-11.5,-3,1.5,7.5,13,PZ1];
  pilasters(fFront,FU); podiumBands(fFront,FU,[1]);
  bay(fFront,FU[0]+0.35,FU[1]-0.35,[0,1,2]);
  bay(fFront,FU[2]+0.35,FU[3]-0.35,[0,1,2]);
  bay(fFront,FU[3]+0.35,FU[4]-0.35,[1,2]); bay(fFront,FU[4]+0.35,FU[5]-0.35,[1,2]);
  bay(fFront,FU[5]+0.35,FU[6]-0.35,[0,1,2]);
  // atrium curtain wall over the main entrance (full height bay)
  { const a = FU[1]+0.35, b = FU[2]-0.35, y0 = G+0.4, y1 = PTOP-1.45;
    F(fFront,a,b,y0,y1,-0.05,0.05,C.glass,0);
    const n = 8; for(let i=0;i<=n;i++){ const u = a+(b-a)*i/n; F(fFront,u-0.06,u+0.06,y0,y1,-0.02,0.18,C.frameD,0); }
    for(let j=1;j<6;j++){ const y = y0+(y1-y0)*j/6; F(fFront,a,b,y-0.05,y+0.05,-0.02,0.16,C.frameD,0); }
    F(fFront,a,b,y1-0.08,y1+0.05,-0.02,0.2,C.frameD,0); F(fFront,a,b,y0-0.12,y0,-0.02,0.22,C.coping,0.02);
  }
  // emergency department ground floor: two pairs of doors + glazing either side
  door2(fFront,3.6,5.6,G,G+3.0); door2(fFront,9.4,11.4,G,G+3.0);
  ribbon(fFront,2.2,3.2,G+0.6,G+3.0,1.0); ribbon(fFront,6.0,7.0,G+0.6,G+3.0,1.0);
  ribbon(fFront,8.0,9.0,G+0.6,G+3.0,1.0); ribbon(fFront,11.8,12.4,G+0.6,G+3.0,0.6);
  F(fFront,2.2,12.4,G+3.15,G+3.6,-0.02,0.12,C.glass,0);                // transom glass strip
  // downspouts with scuppers
  function downspout(f,u){
    F(f,u-0.28,u+0.28,PTOP-0.75,PTOP-0.35,-0.02,0.4,C.metal,0.02);
    F(f,u-0.1,u+0.1,G+0.25,PTOP-0.65,0.22,0.4,C.metal,0);
    F(f,u-0.13,u+0.13,G+0.05,G+0.35,0.1,0.6,C.metal,0);
  }
  for(const u of [-15.7,-2.7,10.3]){ downspout(fN,u); downspout(fS,u); }
  downspout(fBack,-10.7); downspout(fBack,9.3);
  // wall-pack lights and security cameras on the podium
  function wallpack(f,u,y){ F(f,u-0.22,u+0.22,y,y+0.32,0,0.28,C.frameD,0.02); F(f,u-0.17,u+0.17,y-0.04,y,0.05,0.24,C.lamp,0); }
  function camera(f,u,y){ F(f,u-0.06,u+0.06,y,y+0.2,0,0.32,C.metalD,0); F(f,u-0.1,u+0.1,y-0.16,y+0.04,0.2,0.58,C.white,0.02); }
  for(const f of [fN,fS]) for(const u of [-18.2,-11.7,1.2,7.7,14]) wallpack(f,u,G+3.5);
  for(const u of [-13.2,0,13.2]) wallpack(fBack,u,G+4.6);
  for(const [f,u] of [[fN,-21],[fN,16.5],[fS,-21],[fS,16.5],[fBack,-16],[fBack,16],[fFront,-16],[fFront,16]]) camera(f,u,G+3.9);
  // fire department connection, knox box, alarm strobe by the main entrance
  F(fFront,-2.2,-1.2,G+0.45,G+0.9,-0.02,0.05,C.metal,0.01);
  F(fFront,-2.0,-1.8,G+0.6,G+0.75,0,0.14,C.brass,0); F(fFront,-1.6,-1.4,G+0.6,G+0.75,0,0.14,C.brass,0);
  F(fFront,-0.8,-0.5,G+1.6,G+1.95,-0.02,0.1,C.dark,0.01); F(fFront,-0.4,-0.2,G+2.7,G+2.9,-0.02,0.1,C.red,0.01);
  // corner pilasters
  for(const [x,z] of [[PX1,PZ1],[PX1,PZ0],[PX0,PZ1],[PX0,PZ0]]) B(x-0.4,x+0.4,G,PTOP+1.0,z-0.4,z+0.4,C.precast,0.04);

  // ================= MAIN ENTRANCE: vestibule + canopy =================
  { const z0 = -10.6, z1 = -3.9, xv = 19.2;
    B(PX1,xv,G,G+0.06,z0+0.6,z1-0.6,C.dark,0);                          // entry mat
    B(PX1,xv+0.15,3.9,4.15,z0+0.5,z1-0.5,C.metal,0.02);
    B(xv-0.06,xv+0.06,G,3.9,z0+0.6,z1-0.6,C.glass,0);
    for(const z of [z0+0.6,z1-0.6]) B(PX1,xv,G,3.9,z-0.05,z+0.05,C.glass,0);
    for(let i=0;i<=5;i++){ const z = z0+0.6+(z1-z0-1.2)*i/5; B(xv-0.1,xv+0.1,G,3.9,z-0.06,z+0.06,C.frameD,0); }
    for(const z of [z0+0.6,z1-0.6]) for(const x of [PX1+0.7,PX1+1.4]) B(x-0.05,x+0.05,G,3.9,z-0.08,z+0.08,C.frameD,0);
    B(xv-0.1,xv+0.1,2.9,2.98,z0+0.6,z1-0.6,C.frameD,0);
    // canopy slab, fascia with team accent, columns
    B(PX1,22.0,4.15,4.75,z0,z1,C.white,0.04);
    B(21.85,22.15,4.05,4.95,z0-0.1,z1+0.1,C.metal,0.02);
    for(const z of [z0,z1]) B(PX1,22.15,4.05,4.95,z-0.12,z+0.12,C.metal,0.02);
    for(let k=0;k<3;k++){ const a = z0+0.3+k*2.1; B(22.13,22.2,4.3,4.7,a,a+1.9,T,0.01); }
    for(const z of [z0+0.5,z1-0.5]){ Cy(0.22,4.15-G,21.4,G,z,C.white,12); Cy(0.34,0.3,21.4,G,z,C.conc,12); }
    for(const x of [19.9,21.0]) for(const z of [z0+1.6,(z0+z1)/2,z1-1.6]) add(cyl(0.16,0.16,0.04,10),C.lamp,x,4.13,z);
    // sign panel on the canopy (blank)
    B(21.95,22.12,4.95,5.75,z0+1.2,z1-1.2,C.white,0.03);
    B(22.1,22.16,5.1,5.6,z0+1.5,z0+2.0,T,0.01); B(22.1,22.14,5.28,5.42,z0+2.3,z1-1.5,C.metalD,0);
  }

  // ================= EMERGENCY ENTRANCE CANOPY =================
  const EZ0 = 1.0, EZ1 = 14.0, EX1 = 22.6, EY0 = 5.0, EY1 = 6.0;
  B(PX1,EX1,EY0,EY1,EZ0,EZ1,C.white,0.05);
  B(EX1-0.2,EX1+0.15,EY0-0.15,EY1+0.25,EZ0-0.15,EZ1+0.15,C.metal,0.03);
  for(const z of [EZ0,EZ1]) B(PX1,EX1+0.15,EY0-0.15,EY1+0.25,z-0.15,z+0.15,C.metal,0.03);
  // team band segments along the canopy fascia (front and both sides)
  for(let k=0;k<5;k++){ const a = EZ0+0.4+k*2.5; B(EX1+0.13,EX1+0.21,EY0+0.15,EY1+0.05,a,a+2.2,T,0.01); }
  for(const z of [EZ0-0.15,EZ1+0.15]) for(let k=0;k<2;k++){ const a = PX1+0.6+k*2.5; B(a,a+2.2,EY0+0.15,EY1+0.05,z-0.04,z+0.04,T,0.01); }
  // columns (precast, with bases and caps)
  for(const z of [EZ0+0.6,(EZ0+EZ1)/2,EZ1-0.6]){
    B(EX1-1.0,EX1-0.4,G,EY0,z-0.3,z+0.3,C.precast,0.04);
    B(EX1-1.1,EX1-0.3,G,G+0.6,z-0.4,z+0.4,C.conc,0.03);
    B(EX1-1.05,EX1-0.35,EY0-0.4,EY0,z-0.35,z+0.35,C.coping,0.02);
    B(EX1-1.2,EX1-0.2,G,G+0.05,z-0.5,z+0.5,C.yellow,0);
  }
  // downlights under the canopy
  for(const x of [18.4,20.2,21.7]) for(const z of [2.4,5.0,7.5,10.0,12.6]) add(cyl(0.16,0.16,0.04,10),C.lamp,x,EY0-0.02,z);
  // big blank sign panel standing on the canopy front: team-colour field, white frame
  B(EX1-0.15,EX1+0.15,EY1+0.25,EY1+2.15,3.0,12.0,C.white,0.04);
  B(EX1+0.12,EX1+0.22,EY1+0.45,EY1+1.95,3.3,11.7,T,0.02);
  B(EX1-0.2,EX1+0.2,EY1+2.15,EY1+2.3,2.9,12.1,C.frameD,0.02);
  for(const z of [3.6,7.5,11.4]) B(EX1-0.6,EX1-0.15,EY1+0.25,EY1+1.6,z-0.06,z+0.06,C.steel,0);
  // same panel on the canopy's two side fascias (smaller)
  for(const z of [EZ0-0.3,EZ1+0.3]){ const s = z<5?-1:1; B(18.6,21.6,EY1+0.25,EY1+1.4,Math.min(z,z-s*0.25),Math.max(z,z-s*0.25),C.white,0.03);
    B(18.9,21.3,EY1+0.45,EY1+1.2,Math.min(z+s*0.06,z-s*0.02),Math.max(z+s*0.06,z-s*0.02),T,0.01); }
  // red ambulance-bay strobe lights on the canopy columns' faces
  for(const z of [EZ0+0.6,EZ1-0.6]) B(EX1-0.4,EX1-0.25,EY0-0.9,EY0-0.6,z-0.12,z+0.12,C.red,0.01);
  // bollards protecting the ED doors (fixed to the pad right at the wall)
  for(const z of [2.0,7.0,8.1,12.8]){ Cy(0.12,1.05,PX1+0.55,G,z,C.bollard,10); Cy(0.13,0.06,PX1+0.55,G+1.05,z,C.yellow,10); }

  // ================= PATIENT TOWER (rises to 8 storeys) =================
  const TX0=-16, TX1=8, TZ0=-11, TZ1=7, TTOP=G+8*FH;     // 33.9
  B(TX0,TX1,PTOP-0.1,TTOP,TZ0,TZ1,C.clad,0.05);
  const tS = {ax:'z',p:TZ0,s:-1}, tN = {ax:'z',p:TZ1,s:1}, tE = {ax:'x',p:TX1,s:1}, tW = {ax:'x',p:TX0,s:-1};
  const wy0 = i => G+FH*i+1.0, wy1 = i => G+FH*i+3.1;
  function towerFace(f,u0,u1,sp=1.0){
    for(let i=3;i<8;i++){
      ribbon(f,u0+0.7,u1-0.7,wy0(i),wy1(i),sp,{sill:C.clad2, transom:wy0(i)+0.6});
      // horizontal sunshade: brackets + three blades
      const nb = Math.max(1,Math.round((u1-u0-1.4)/1.8));
      for(let k=0;k<=nb;k++){ const u = u0+0.7+(u1-u0-1.4)*k/nb; F(f,u-0.04,u+0.04,wy1(i)-0.02,wy1(i)+0.16,0.0,0.66,C.metal,0); }
      for(const [o0,o1] of [[0.1,0.27],[0.29,0.46],[0.48,0.65]]) F(f,u0+0.65,u1-0.65,wy1(i)+0.06,wy1(i)+0.1,o0,o1,C.metal,0);
      // spandrel panels up to the next ribbon (or to the team band at the top)
      const ya = wy1(i)+0.06, yb = i<7 ? wy0(i+1)-0.2 : TTOP-1.15;
      const n = Math.max(1,Math.round((u1-u0)/1.5));
      for(let k=0;k<n;k++){ const a = u0+(u1-u0)*k/n, b = u0+(u1-u0)*(k+1)/n; F(f,a+0.05,b-0.05,ya,yb,-0.02,0.06,k%2?C.clad:C.clad2,0.03); }
    }
    for(let i=4;i<8;i++) F(f,u0,u1,G+FH*i+0.75,G+FH*i+0.82,-0.01,0.03,C.joint,0);
    // base reveal where the tower meets the podium roof
    F(f,u0,u1,PTOP-0.1,PTOP+0.97,-0.02,0.1,C.precast,0.03);
    // TEAM MARKING: segmented band under the parapet
    const n = Math.max(2,Math.round((u1-u0)/2.6));
    for(let k=0;k<n;k++){ const a = u0+0.4+(u1-u0-0.8)*k/n, b = u0+0.4+(u1-u0-0.8)*(k+1)/n; F(f,a+0.12,b-0.12,TTOP-1.0,TTOP-0.2,-0.02,0.15,T,0.03); }
  }
  const CZ0 = -2.6, CZ1 = 2.6;                       // glass stair core on the front face
  towerFace(tS,TX0,TX1); towerFace(tN,TX0,TX1);
  towerFace(tW,TZ0,TZ1);
  towerFace(tE,TZ0,CZ0-0.2); towerFace(tE,CZ1+0.2,TZ1);
  // corner trims
  for(const [x,z] of [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]]) B(x-0.22,x+0.22,PTOP,TTOP,z-0.22,z+0.22,C.clad2,0.03);
  // parapet and coping
  const tpar = (x0,x1,z0,z1) => { B(x0,x1,TTOP,TTOP+1.0,z0,z1,C.clad,0.02); B(x0-0.08,x1+0.08,TTOP+1.0,TTOP+1.12,z0-0.08,z1+0.08,C.coping,0.02); };
  tpar(TX0,TX1,TZ0,TZ0+0.35); tpar(TX0,TX1,TZ1-0.35,TZ1); tpar(TX0,TX0+0.35,TZ0+0.35,TZ1-0.35); tpar(TX1-0.35,TX1,TZ0+0.35,TZ1-0.35);
  const TR = TTOP+0.06;
  B(TX0+0.35,TX1-0.35,TTOP-0.05,TR,TZ0+0.35,TZ1-0.35,C.roof,0);

  // ---- glass stair core with a solid crown carrying the blank sign ----
  const CX1 = TX1+1.3, CTOP = TTOP+2.2, CROWN = TTOP-1.4;
  B(TX1-0.1,CX1,PTOP-0.1,CROWN,CZ0,CZ1,C.glassL,0.03);
  const cE = {ax:'x',p:CX1,s:1}, cN = {ax:'z',p:CZ1,s:1}, cS = {ax:'z',p:CZ0,s:-1};
  for(let k=0;k<=4;k++){ const u = CZ0+0.1+(CZ1-CZ0-0.2)*k/4; F(cE,u-0.07,u+0.07,PTOP,CROWN,-0.02,0.12,C.frameD,0); }
  for(const f of [cN,cS]) for(const u of [TX1+0.1,TX1+0.7,CX1-0.1]) F(f,u-0.06,u+0.06,PTOP,CROWN,-0.02,0.12,C.frameD,0);
  for(let i=3;i<8;i++){
    const y = G+FH*i+0.6;
    F(cE,CZ0,CZ1,y-0.08,y+0.08,-0.02,0.14,C.frameD,0);
    for(const f of [cN,cS]) F(f,TX1,CX1,y-0.08,y+0.08,-0.02,0.14,C.frameD,0);
    // stair landing slabs visible through the glass
    F(cE,CZ0+0.15,CZ1-0.15,y+2.0,y+2.15,-0.5,-0.02,C.precast,0);
  }
  B(TX1-0.1,CX1+0.1,CROWN,CTOP,CZ0-0.1,CZ1+0.1,C.clad2,0.05);
  B(TX1-0.2,CX1+0.2,CTOP,CTOP+0.15,CZ0-0.2,CZ1+0.2,C.coping,0.02);
  // blank sign: white panel with dark frame on the crown front; team bands on the crown sides
  B(CX1+0.08,CX1+0.25,CROWN+0.5,CTOP-0.4,CZ0+0.25,CZ1-0.25,C.white,0.03);
  B(CX1+0.05,CX1+0.3,CTOP-0.4,CTOP-0.28,CZ0+0.15,CZ1-0.15,C.frameD,0.02);
  B(CX1+0.05,CX1+0.3,CROWN+0.38,CROWN+0.5,CZ0+0.15,CZ1-0.15,C.frameD,0.02);
  for(const f of [{ax:'z',p:CZ1+0.1,s:1},{ax:'z',p:CZ0-0.1,s:-1}]) F(f,TX1+0.1,CX1-0.1,CTOP-1.3,CTOP-0.45,-0.02,0.1,T,0.02);
  for(const z of [CZ0+0.6,CZ1-0.6]) B(CX1+0.1,CX1+0.4,CROWN+0.15,CROWN+0.38,z-0.15,z+0.15,C.frameD,0.02);   // sign lights
  // a second blank sign facing the back, on the tower's west parapet
  B(TX0-0.25,TX0-0.05,TTOP-0.2,TTOP+2.2,-6,2,C.white,0.03);
  B(TX0-0.3,TX0-0.22,TTOP+0.1,TTOP+1.9,-5.7,1.7,T,0.02);
  for(const z of [-5,-2,1]) B(TX0+0.0,TX0+0.6,TTOP+1.0,TTOP+2.0,z-0.06,z+0.06,C.steel,0);

  // ================= TOWER ROOF: penthouse =================
  const HX0=-15.2, HX1=-9.4, HZ0=-9.6, HZ1=5.6, HT=TR+4.0;
  B(HX0,HX1,TR,HT,HZ0,HZ1,C.clad2,0.05);
  B(HX0-0.1,HX1+0.1,HT,HT+0.14,HZ0-0.1,HZ1+0.1,C.coping,0.02);
  B(HX0+0.2,HX1-0.2,HT+0.06,HT+0.16,HZ0+0.2,HZ1-0.2,C.roof,0);
  const pS = {ax:'z',p:HZ0,s:-1}, pN = {ax:'z',p:HZ1,s:1}, pE = {ax:'x',p:HX1,s:1}, pW = {ax:'x',p:HX0,s:-1};
  for(const f of [pS,pN]) for(let k=0;k<3;k++){ const a = HX0+0.3+k*1.78; F(f,a,a+1.6,HT-0.85,HT-0.25,-0.02,0.12,T,0.02); }
  for(const f of [pE,pW]) for(let k=0;k<6;k++){ const a = HZ0+0.35+k*2.48; F(f,a,a+2.25,HT-0.85,HT-0.25,-0.02,0.12,T,0.02); }
  for(const [f,u0,u1] of [[pW,HZ0+0.8,HZ0+5.2],[pW,HZ0+7,HZ1-0.8],[pN,HX0+0.6,HX1-0.6],[pS,HX0+0.6,HX1-0.6],[pE,HZ0+0.8,HZ0+5.4]]){
    F(f,u0-0.08,u1+0.08,TR+0.6,TR+2.6,-0.02,0.06,C.frameD,0.01);
    for(let k=0;k<9;k++){ const y = TR+0.75+k*0.21; F(f,u0,u1,y,y+0.07,0.04,0.16,C.metal,0); }
  }
  // door toward the helipad stair
  F(pE,1.2,2.2,TR,TR+2.2,-0.02,0.08,C.metalD,0.01); F(pE,1.1,2.3,TR+2.2,TR+2.3,0,0.1,C.frameD,0);
  F(pE,1.0,2.4,TR+2.45,TR+2.55,0,0.8,C.metal,0.02);
  // elevator overrun
  B(-14.6,-12.0,HT,HT+1.4,-8.8,-5.6,C.clad2,0.04); B(-14.68,-11.92,HT+1.4,HT+1.52,-8.88,-5.52,C.coping,0.02);
  // high-plume exhaust stacks
  for(const z of [-2.4,-0.6,1.2]){ const x = -12.3; B(x-0.5,x+0.5,HT+0.14,HT+0.32,z-0.5,z+0.5,C.steel,0.02); Cy(0.4,0.8,x,HT+0.32,z,C.metal,12); Cy(0.22,2.0,x,HT+1.1,z,C.metal,10); Cy(0.26,0.2,x,HT+3.1,z,C.dark,10); }
  // windsock
  Cy(0.07,2.8,-10.3,HT+0.14,4.6,C.steel,8);
  B(-10.6,-10.0,HT+0.14,HT+0.26,4.3,4.9,C.steel,0.02);
  { const sockW = M(0xf3f3ef,{side:THREE.DoubleSide}), sockO = M(0xe8641e,{side:THREE.DoubleSide});
    const ring = add(new THREE.TorusGeometry(0.3,0.035,6,12),C.steel,-10.3,HT+2.85,4.92);
    B(-10.34,-10.26,HT+2.82,HT+2.88,4.6,4.92,C.steel,0);
    for(let k=0;k<4;k++){ const s = add(new THREE.CylinderGeometry(0.28-k*0.05,0.3-k*0.05,0.45,10,1,true),k%2?sockW:sockO,-10.3,HT+2.85,5.14+k*0.45); s.rotation.x = Math.PI/2; } }
  // dish + whip antennas
  B(-14.6,-13.9,HT+0.14,HT+0.32,2.6,3.3,C.steel,0.01); Cy(0.05,0.9,-14.25,HT+0.32,2.95,C.steel,6);
  { const d = add(new THREE.SphereGeometry(0.55,12,6,0,Math.PI*2,0,0.9),C.white,-14.25,HT+1.3,2.95); d.rotation.z = -Math.PI/2+0.5; }
  for(const [x,z] of [[-14.6,-1.0],[-14.6,0.8],[-10.0,-8.8]]){ B(x-0.13,x+0.13,HT+0.14,HT+0.26,z-0.13,z+0.13,C.steel,0.01); Cy(0.03,2.6,x,HT+0.26,z,C.dark,5); }
  // exhaust fans and vent pipes around the penthouse
  function fan(x,y,z,r=0.35){ B(x-r-0.1,x+r+0.1,y,y+0.25,z-r-0.1,z+r+0.1,C.metalD,0.02); Cy(r,0.45,x,y+0.25,z,C.metal,12); add(new THREE.ConeGeometry(r+0.12,0.3,12),C.metal,x,y+0.85,z); Cy(0.05,0.1,x,y+0.68,z,C.steel,6); }
  for(const [x,z] of [[-15.0,-10.3],[-13.2,-10.3],[-11.4,-10.3],[-15.0,6.3],[-13.2,6.3],[-11.4,6.3],[-8.6,-10.3],[-8.6,6.3]]) fan(x,TR,z,0.3);
  for(const [x,z] of [[-8.7,-6],[-8.7,4],[7.2,-10.3],[7.2,6.3]]){ Cy(0.08,0.55,x,TR,z,C.steel,8); Cy(0.12,0.06,x,TR+0.55,z,C.steel,8); }
  // window-washing davits and lightning terminals along the parapet
  for(let x=TX0+0.8; x<TX1; x+=2.3) for(const z of [TZ0+0.17,TZ1-0.17]) Cy(0.025,0.6,x,TTOP+1.12,z,C.steel,4);
  for(let z=TZ0+2.3; z<TZ1-1; z+=2.3) for(const x of [TX0+0.17,TX1-0.17]) Cy(0.025,0.6,x,TTOP+1.12,z,C.steel,4);

  // ================= HELIPAD (elevated on a steel frame) =================
  const DX0=-6.4, DX1=5.6, DZ0=-8.0, DZ1=4.0, DY=TR+3.2, DT=DY+0.32;
  const dcx = (DX0+DX1)/2, dcz = (DZ0+DZ1)/2;
  const colX = [DX0+0.4, dcx, DX1-0.4], colZ = [DZ0+0.4, dcz, DZ1-0.4];
  for(const x of colX) for(const z of colZ){ B(x-0.18,x+0.18,TR,DY-0.5,z-0.18,z+0.18,C.steel,0.02); B(x-0.32,x+0.32,TR,TR+0.08,z-0.32,z+0.32,C.steel,0.01); }
  for(const z of [colZ[0],colZ[2]]) for(let i=0;i<2;i++){ brace(colX[i],TR+0.1,z,colX[i+1],DY-0.55,z); brace(colX[i+1],TR+0.1,z,colX[i],DY-0.55,z); }
  for(const x of [colX[0],colX[2]]) for(let i=0;i<2;i++){ brace(x,TR+0.1,colZ[i],x,DY-0.55,colZ[i+1]); brace(x,TR+0.1,colZ[i+1],x,DY-0.55,colZ[i]); }
  for(const z of colZ) B(DX0+0.2,DX1-0.2,DY-0.55,DY,z-0.15,z+0.15,C.steel,0.02);
  for(const x of colX) B(x-0.15,x+0.15,DY-0.55,DY,DZ0+0.2,DZ1-0.2,C.steel,0.02);
  B(DX0,DX1,DY,DT,DZ0,DZ1,C.deck,0.03);
  const hS = {ax:'z',p:DZ0,s:-1}, hN = {ax:'z',p:DZ1,s:1}, hE = {ax:'x',p:DX1,s:1}, hW = {ax:'x',p:DX0,s:-1};
  for(const f of [hS,hN]) F(f,DX0,DX1,DY-0.6,DT,-0.02,0.1,C.metalD,0.02);
  for(const f of [hE,hW]) F(f,DZ0,DZ1,DY-0.6,DT,-0.02,0.1,C.metalD,0.02);
  // TEAM MARKING on the deck fascia, all four sides
  for(const f of [hS,hN,hE,hW]){ const [u0] = f.ax==='z'?[DX0]:[DZ0]; for(let k=0;k<4;k++){ const a = u0+0.3+k*2.85; F(f,a,a+2.55,DY-0.5,DY+0.16,0.06,0.18,T,0.02); } }
  // markings: white perimeter, yellow touchdown ring, white H
  const MY = DT;
  B(DX0+0.25,DX1-0.25,MY-0.01,MY+0.015,DZ0+0.25,DZ0+0.5,C.white,0); B(DX0+0.25,DX1-0.25,MY-0.01,MY+0.015,DZ1-0.5,DZ1-0.25,C.white,0);
  B(DX0+0.25,DX0+0.5,MY-0.01,MY+0.015,DZ0+0.5,DZ1-0.5,C.white,0); B(DX1-0.5,DX1-0.25,MY-0.01,MY+0.015,DZ0+0.5,DZ1-0.5,C.white,0);
  { const ring = add(new THREE.TorusGeometry(4.3,0.2,4,48),C.yellow,dcx,MY+0.005,dcz); ring.rotation.x = Math.PI/2; ring.scale.set(1,1,0.12); }
  B(dcx-1.6,dcx+1.6,MY-0.01,MY+0.03,dcz-1.6,dcz-1.0,C.white,0); B(dcx-1.6,dcx+1.6,MY-0.01,MY+0.03,dcz+1.0,dcz+1.6,C.white,0);
  B(dcx-0.3,dcx+0.3,MY-0.01,MY+0.03,dcz-1.0,dcz+1.0,C.white,0);
  // perimeter lights (green) on bases
  for(const f of [hS,hN,hE,hW]){
    const [u0,u1] = f.ax==='z' ? [DX0,DX1] : [DZ0,DZ1];
    for(let k=0;k<7;k++){ const u = u0+0.6+(u1-u0-1.2)*k/6; const [x,z] = P(f,u,-0.13);
      Cy(0.08,0.06,x,DT,z,C.steel,8); Cy(0.06,0.1,x,DT+0.06,z,C.green,8); }
  }
  // floodlights at the deck corners
  for(const [x,z] of [[DX0+0.55,DZ0+0.65],[DX1-0.55,DZ0+0.65],[DX0+0.55,DZ1-0.65],[DX1-0.55,DZ1-0.65]]){ B(x-0.12,x+0.12,DT,DT+0.2,z-0.12,z+0.12,C.steel,0.01); B(x-0.2,x+0.2,DT+0.2,DT+0.4,z-0.14,z+0.14,C.frameD,0.02); }
  // safety netting on the south, north and east sides
  const NW = 1.4, NY = DY-0.05;
  function netSide(f,u0,u1){
    const n = Math.max(1, Math.round((u1-u0)/2.0));
    for(let k=0;k<=n;k++){ const u = u0+(u1-u0)*k/n; F(f,u-0.05,u+0.05,NY-0.12,NY+0.04,0.05,NW,C.steel,0); }
    F(f,u0,u1,NY-0.06,NY-0.03,0.1,NW-0.05,C.dark,0);
    F(f,u0-0.05,u1+0.05,NY-0.05,NY+0.12,NW-0.1,NW+0.02,C.steel,0);
    for(let k=1;k<n*3;k++){ const u = u0+(u1-u0)*k/(n*3); F(f,u-0.015,u+0.015,NY-0.05,NY-0.01,0.1,NW-0.08,C.steel,0); }
  }
  netSide(hS,DX0,DX1+NW); netSide(hN,DX0,DX1+NW); netSide(hE,DZ0,DZ1);
  // access stair from the roof up to the deck along the west edge (rises toward -Z)
  { const sx0 = -8.9, sx1 = -7.6, zb = 4.2, zt = -1.0, rise = DT-TR, n = 13;
    for(const x of [sx0,sx1]){ brace(x,TR+0.1,zb,x,DT-0.1,zt,C.steel,0.14); }
    for(let k=0;k<n;k++){ const z = zb+(zt-zb)*(k+0.5)/n, y = TR+rise*(k+0.5)/n; B(sx0+0.06,sx1-0.06,y-0.04,y+0.02,z-0.17,z+0.17,C.metalD,0); }
    // handrails on posts
    for(const x of [sx0-0.04,sx1+0.04]){
      for(let k=0;k<=3;k++){ const z = zb+(zt-zb)*k/3, y = TR+rise*k/3; B(x-0.03,x+0.03,y,y+1.0,z-0.03,z+0.03,C.yellow,0); }
      brace(x,TR+1.0,zb,x,DT+1.0,zt,C.yellow,0.05);
    }
    // landing bridging to the deck
    B(sx0,DX0+0.05,DT-0.12,DT,zt-1.4,zt+0.1,C.metalD,0.01);
    B(sx0-0.1,sx0+0.1,TR,DT-0.12,zt-1.3,zt-1.1,C.steel,0); B(sx0-0.1,sx0+0.1,TR,DT-0.12,zt-0.1,zt+0.1,C.steel,0);
    B(sx0-0.04,DX0,DT+0.95,DT+1.01,zt-1.43,zt-1.37,C.yellow,0);
    for(const x of [sx0,(sx0+DX0)/2]) B(x-0.03,x+0.03,DT,DT+1.0,zt-1.43,zt-1.37,C.yellow,0);
    B(sx0-0.07,sx0-0.01,DT,DT+1.0,zt-1.4,zt+0.1,C.yellow,0);
  }
  // fire cabinet and foam extinguisher at the stair head
  B(DX0+0.2,DX0+0.75,DT,DT+0.9,-4.4,-3.9,C.red,0.02); B(DX0+0.25,DX0+0.7,DT+0.2,DT+0.8,-3.92,-3.87,C.glassL,0);
  Cy(0.18,0.8,DX0+0.5,DT,-5.4,C.red,10); Cy(0.05,0.12,DX0+0.5,DT+0.8,-5.4,C.dark,6);

  // ================= PODIUM ROOF PLANT =================
  function rtu(x,z,w,d,rot=0){
    const g = group(x,PR,z); g.rotation.y = rot;
    B(-w/2-0.1,w/2+0.1,0,0.3,-d/2-0.1,d/2+0.1,C.metalD,0.02,g);
    B(-w/2,w/2,0.3,1.7,-d/2,d/2,C.metal,0.05,g);
    for(let k=0;k<5;k++){ const xx = -w/2+0.3+k*(w*0.45-0.3)/4; B(xx-0.04,xx+0.04,0.55,1.5,d/2-0.02,d/2+0.04,C.metalD,0,g); B(xx-0.04,xx+0.04,0.55,1.5,-d/2-0.04,-d/2+0.02,C.metalD,0,g); }
    B(w*0.05,w/2-0.15,0.5,1.5,d/2-0.02,d/2+0.03,C.metalD,0,g);
    for(const fx of [-w/4,w/4]){ Cy(Math.min(d,w/2)*0.36,0.12,fx,1.7,0,C.dark,14,g); Cy(Math.min(d,w/2)*0.12,0.18,fx,1.7,0,C.metalD,8,g); }
    return g;
  }
  // front roof strip (between tower and front parapet)
  rtu(12.2,-13.6,3.4,2.0); rtu(12.2,-7.4,3.4,2.0,Math.PI); rtu(12.4,5.0,3.4,2.0); rtu(12.4,9.8,3.4,2.0,Math.PI);
  // north strip (z 7..16.5)
  for(const x of [-17.5,-11.0,-4.5,2.0]){ rtu(x,12.6,3.6,2.1); }
  for(const x of [-14.2,-7.7]) rtu(x,9.2,2.6,1.6,Math.PI/2);
  // ducts from the north units into the tower wall
  for(const x of [-17.5,-11.0,-4.5,2.0]){ B(x-0.4,x+0.4,PR,PR+0.85,TZ1,11.5,C.metalD,0.03); B(x-0.5,x+0.5,PR,PR+0.15,TZ1,11.5,C.steel,0.02); }
  // cooling tower (chiller plant) in the north-east corner
  { const x0=8.8, x1=15.8, z0=12.2, z1=15.6;
    for(const x of [x0+0.15,(x0+x1)/2,x1-0.15]) for(const z of [z0+0.15,z1-0.15]) B(x-0.12,x+0.12,PR,PR+0.6,z-0.12,z+0.12,C.steel,0.01);
    B(x0,x1,PR+0.6,PR+0.78,z0,z1,C.steel,0.02);
    B(x0+0.05,x1-0.05,PR+0.78,PR+3.0,z0+0.05,z1-0.05,C.metal,0.05);
    const fa = {ax:'z',p:z1-0.05,s:1}, fb = {ax:'z',p:z0+0.05,s:-1}, fc = {ax:'x',p:x1-0.05,s:1}, fd = {ax:'x',p:x0+0.05,s:-1};
    for(const f of [fa,fb]) for(let k=0;k<7;k++){ const y = PR+0.95+k*0.25; F(f,x0+0.25,x1-0.25,y,y+0.1,0,0.1,C.metalD,0); }
    for(const f of [fc,fd]) for(let k=0;k<7;k++){ const y = PR+0.95+k*0.25; F(f,z0+0.25,z1-0.25,y,y+0.1,0,0.1,C.metalD,0); }
    B(x0,x1,PR+3.0,PR+3.18,z0,z1,C.metalD,0.02);
    for(const x of [10.55,14.05]){ Cy(1.25,0.8,x,PR+3.18,13.9,C.metal,16); Cy(1.28,0.07,x,PR+3.98,13.9,C.steel,16); Cy(0.15,0.25,x,PR+3.9,13.9,C.dark,8);
      for(let k=0;k<3;k++){ const bl = B(x-1.05,x+1.05,PR+3.85,PR+3.9,13.83,13.97,C.dark,0); bl.rotation.y = k*Math.PI/3; } }
    // ladder on the west end
    for(const z of [13.6,14.1]) B(x0-0.12,x0-0.04,PR,PR+3.18,z-0.03,z+0.03,C.steel,0);
    for(let k=1;k<10;k++) B(x0-0.12,x0-0.04,PR+k*0.31,PR+k*0.31+0.04,13.6,14.1,C.steel,0);
    // chilled-water pipes into the tower
    for(const [z,r,m] of [[11.6,0.16,C.metal],[11.15,0.12,C.yellow]]){ const pp = add(cyl(r,r,x0-TX1,8),m,(x0+TX1)/2,PR+0.5+r,z); pp.rotation.z = Math.PI/2; }
    for(let k=0;k<3;k++){ const x = TX1+0.3+k*0.2*(x0-TX1); B(x-0.08,x+0.08,PR,PR+0.5,10.9,11.9,C.steel,0.01); }
    // tower meets pipes: pipes turn up at x=TX1... pipes run along z to the tower face
    for(const [x,r,m] of [[TX1+0.25,0.16,C.metal],[TX1+0.7,0.12,C.yellow]]){ const pp = add(cyl(r,r,11.6-TZ1+0.2,8),m,x,PR+0.5+r,(11.6+TZ1)/2); pp.rotation.x = Math.PI/2; }
  }
  // south strip (z -16.5..-11): split condensers and exhaust fans
  for(let k=0;k<12;k++){ const x = -19.6+k*1.55; B(x-0.55,x+0.55,PR,PR+0.15,-15.4,-14.5,C.steel,0.01); B(x-0.5,x+0.5,PR+0.15,PR+0.95,-15.35,-14.55,C.white,0.03); Cy(0.3,0.04,x,PR+0.95,-14.95,C.dark,10); }
  for(let k=0;k<12;k++){ const x = -19.6+k*1.55; B(x-0.05,x+0.05,PR,PR+0.3,-14.5,TZ0,C.metalD,0); }   // refrigerant line sets
  for(const x of [-20.2,-13.5,-6.5,0.5,6.5]) fan(x,PR,-12.4,0.32);
  // back strip (x -21.5..-16): fans and a roof hatch with guardrail
  for(const z of [-9,-4,3,9]) fan(-19.6,PR,z,0.35);
  B(-19.4,-18.4,PR,PR+0.65,-0.6,0.6,C.metalD,0.03);
  for(const [x,z] of [[-19.6,-0.8],[-18.2,-0.8],[-19.6,0.8],[-18.2,0.8]]) B(x-0.03,x+0.03,PR,PR+1.1,z-0.03,z+0.03,C.yellow,0);
  B(-19.63,-18.17,PR+1.05,PR+1.11,-0.83,-0.77,C.yellow,0); B(-19.63,-18.17,PR+1.05,PR+1.11,0.77,0.83,C.yellow,0); B(-19.63,-19.57,PR+1.05,PR+1.11,-0.8,0.8,C.yellow,0);
  // skylight over the atrium
  { const x0 = 13.6, x1 = 16.3, z0 = -11.0, z1 = -3.5;
    B(x0,x1,PR,PR+0.35,z0,z1,C.coping,0.02);
    K.frustum([[x0+0.15,z0+0.15],[x1-0.15,z0+0.15],[x1-0.15,z1-0.15],[x0+0.15,z1-0.15]],[[x0+0.9,z0+0.7],[x1-0.9,z0+0.7],[x1-0.9,z1-0.7],[x0+0.9,z1-0.7]],PR+0.35,PR+1.1,C.glassL);
    B(x0+0.85,x1-0.85,PR+1.08,PR+1.16,z0+0.65,z1-0.65,C.frameD,0.01);
    for(const z of [-9.1,-7.25,-5.4]) K.frustum([[x0+0.13,z-0.05],[x1-0.13,z-0.05],[x1-0.13,z+0.05],[x0+0.13,z+0.05]],[[x0+0.88,z-0.05],[x1-0.88,z-0.05],[x1-0.88,z+0.05],[x0+0.88,z+0.05]],PR+0.35,PR+1.12,C.frameD);
  }
  // walkway pads and vent pipes across the podium roof
  for(let k=0;k<12;k++) B(-19.5+k*1.25,-18.7+k*1.25,PR,PR+0.04,8.2,8.9,C.metalD,0);
  for(let k=0;k<7;k++) B(9.4,10.2,PR,PR+0.04,-12+k*1.25,-11.2+k*1.25,C.metalD,0);
  for(const [x,z] of [[-20.4,-14],[-20.4,14.8],[15.8,-15.6],[15.8,-1.5],[9.6,2.5],[-1,15.6],[-9,15.6],[5.5,-12.8]]) { Cy(0.08,0.5,x,PR,z,C.steel,8); Cy(0.12,0.06,x,PR+0.5,z,C.steel,8); }
  // lightning terminals on the podium parapet
  for(let x=PX0+1.5; x<PX1; x+=3.2) for(const z of [PZ0+0.17,PZ1-0.17]) Cy(0.025,0.5,x,PTOP+0.97,z,C.steel,4);
  for(let z=PZ0+3; z<PZ1-1; z+=3.2) for(const x of [PX0+0.17,PX1-0.17]) Cy(0.025,0.5,x,PTOP+0.97,z,C.steel,4);
  // ---- extra roof detail ----
  // walkway pads on the tower roof from the penthouse door to the helipad stair
  for(let k=0;k<5;k++) B(-9.3,-8.5,TR,TR+0.04,1.3+k*0.85,2.0+k*0.85,C.metalD,0);
  // wall lights on the penthouse
  for(const [f,u] of [[pE,0.2],[pE,-5],[pW,-2],[pN,-12.3],[pS,-12.3]]) wallpack(f,u,TR+2.9);
  // gooseneck vents on the podium roof
  for(const [x,z] of [[-18,6],[-12,6],[-6,15.2],[3,15.2],[10.2,-15.5],[15.6,6.8],[-20.5,-6.5],[-20.5,6.5]]){
    Cy(0.14,0.7,x,PR,z,C.metal,10); const h = add(new THREE.TorusGeometry(0.22,0.14,6,10,Math.PI),C.metal,x+0.22,PR+0.7,z); h.rotation.x = 0;
    Cy(0.14,0.2,x+0.44,PR+0.5,z,C.metal,10); }
  // roof drains on the ED canopy and the entrance canopy
  for(const [x,z] of [[18.5,2.5],[18.5,12.5],[21.5,2.5],[21.5,12.5]]) Cy(0.15,0.06,x,EY1,z,C.dark,8);
  // emergency generator exhaust stack on the back of the podium roof, strapped to the tower wall
  Cy(0.3,9.0,TX0-0.5,PR,-8.5,C.metalD,12); Cy(0.36,0.3,TX0-0.5,PR+9.0,-8.5,C.dark,12);
  for(const y of [PR+3,PR+6,PR+8.5]) B(TX0-0.6,TX0+0.02,y,y+0.12,-8.58,-8.42,C.steel,0);
}});
