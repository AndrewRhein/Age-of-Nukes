// Military research center — secretive modern US defence laboratory campus.
// Lot 44 m (X) x 34 m (Z). +X = street / gate side, +Z = right, +Y up.
registerVehicle({ id:'research', name:'Military research center', nation:'United States', role:'Researches advanced military technology', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI;

  // ---------- materials ----------
  const white   = paint(0xe6e8e5);
  const offW    = paint(0xd2d5d2);
  const silver  = paint(0xb9bec0);
  const grey    = paint(0x8e9497);
  const dgrey   = paint(0x5b6064);
  const concrete= paint(0xbab6ac);
  const conc2   = paint(0xa7a399);
  const asphalt = paint(0x37393c);
  const grass   = paint(0x5d7a41);
  const gravel  = paint(0x8f8b82);
  const glass   = M(0x16232c, {roughness:0.22, metalness:0.25});
  const glassL  = M(0x2a4352, {roughness:0.25, metalness:0.2});
  const frameM  = M(0x3b4045);
  const lineW   = M(0xefeee6);
  const lineY   = M(0xe0b42a);
  const blackM  = M(0x1c1d1f);
  const steel   = mats.steel;
  const galv    = M(0x8c9396, {roughness:0.6});
  const mesh    = M(0x9ba3a6, {transparent:true, opacity:0.22, side:THREE.DoubleSide});
  const absorb  = M(0x26313a);
  const ramM    = paint(0x45494c);
  const trunk   = M(0x4b3b2b);
  const leaf    = paint(0x3f6b34);
  const leaf2   = paint(0x4f7d3b);
  const red     = mats.red, lamp = mats.lamp, rubber = mats.rubber;

  // ---------- helpers ----------
  const BX = (w,h,d,m,x,y,z,bev=0.03,p) => add(box(w,h,d,bev), m, x,y,z, p);         // centred
  const BB = (w,h,d,m,x,y0,z,bev=0.03,p) => add(box(w,h,d,bev), m, x,y0+h/2,z, p);   // from bottom
  const CY = (r,h,m,x,y0,z,seg=12,r2,p) => add(cyl(r, r2===undefined?r:r2, h, seg), m, x,y0+h/2,z, p);
  const CX = (r,len,m,x,y,z,seg=12,p) => { const o = add(cyl(r,r,len,seg), m, x,y,z, p); o.rotation.z = PI/2; return o; };
  const CZ = (r,len,m,x,y,z,seg=12,p) => { const o = add(cyl(r,r,len,seg), m, x,y,z, p); o.rotation.x = PI/2; return o; };
  const UP = new THREE.Vector3(0,1,0);
  function rod(a, b, r, m, seg=6, p){
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length();
    const o = add(cyl(r,r,L,seg), m, (A.x+Bv.x)/2, (A.y+Bv.y)/2, (A.z+Bv.z)/2, p);
    o.quaternion.setFromUnitVectors(UP, d.normalize());
    return o;
  }

  // ---------- levels ----------
  const GT = 0.12;    // grass top
  const AT = 0.17;    // asphalt top
  const PT = 0.25;    // building plinth top

  // ================= LOT =================
  BB(44, GT, 34, grass, 0, 0, 0, 0);
  // gravel clear zone between the two fences
  BB(2.2, 0.03, 34, gravel, 20.9, GT, 0, 0);
  BB(2.2, 0.03, 34, gravel, -20.9, GT, 0, 0);
  BB(39.6, 0.03, 2.2, gravel, 0, GT, 15.9, 0);
  BB(39.6, 0.03, 2.2, gravel, 0, GT, -15.9, 0);
  // asphalt: entrance road, front aisle, car park, service road
  BB(10.0, 0.05, 6.0, asphalt, 17.0, GT, 4.0, 0);
  BB(2.8, 0.05, 24.0, asphalt, 13.4, GT, -2.6, 0);
  BB(5.1, 0.05, 14.2, asphalt, 17.35, GT, -7.5, 0);
  BB(25.4, 0.05, 1.8, asphalt, -0.7, GT, 8.5, 0);

  // concrete sidewalk in front of the lab, kerbs
  BB(1.1, 0.1, 12.0, concrete, 11.45, GT, -8.6, 0.02);
  BB(0.15, 0.13, 24.0, conc2, 11.95, GT, -2.6, 0.02);     // kerb, lab side of aisle (behind sidewalk)
  // parking lines and wheel stops
  for(let k=0;k<6;k++) BB(4.8, 0.012, 0.1, lineW, 17.4, AT, -14.3 + 2.8*k, 0);
  for(let k=0;k<5;k++) BB(0.25, 0.12, 1.7, conc2, 19.25, AT, -12.9 + 2.8*k, 0.03);
  BB(0.1, 0.012, 14.2, lineW, 14.95, AT, -7.5, 0);
  for(let i=0;i<8;i++){ CY(0.13, 0.9, dgrey, 11.75, 0.22, -14.0 + 1.35*i, 10); CY(0.14, 0.06, lineY, 11.75, 0.85, -14.0 + 1.35*i, 10); }
  for(let i=0;i<4;i++) BB(0.4, 0.012, 2.0, lineW, 12.35 + i*0.7, AT, -9.6, 0);
  // road markings: centre dashes, stop bar
  for(let k=0;k<4;k++) BB(1.2, 0.012, 0.12, lineY, 12.8 + k*2.4, AT, 4.0, 0);
  BB(0.35, 0.012, 2.8, lineW, 15.4, AT, 5.5, 0);
  // service-road edge line
  BB(25.0, 0.012, 0.1, lineW, -0.7, AT, 7.75, 0);

  // ================= MAIN LAB BUILDING =================
  const LX0 = -6, LX1 = 10.5, LZ0 = -14.3, LZ1 = -5;
  const LXc = (LX0+LX1)/2, LZc = (LZ0+LZ1)/2, LW = LX1-LX0, LD = LZ1-LZ0;
  const ROOF = 8.4, PAR = 9.2;
  BB(LW+0.8, PT-GT+0.02, LD+0.6, concrete, LXc, GT-0.02, LZc, 0.02);       // plinth
  BB(LW, ROOF-PT, LD, white, LXc, PT, LZc, 0.05);                          // body
  BB(LW+0.06, 0.55, LD+0.06, conc2, LXc, PT, LZc, 0.02);                   // base course
  BB(LW-0.4, 0.08, LD-0.4, offW, LXc, ROOF-0.02, LZc, 0.01);               // roof membrane
  // parapet + coping
  for(const s of [-1,1]){
    BB(LW, PAR-ROOF, 0.25, white, LXc, ROOF, LZc + s*(LD/2-0.125), 0.03);
    BB(0.25, PAR-ROOF, LD-0.5, white, LXc + s*(LW/2-0.125), ROOF, LZc, 0.03);
    BB(LW+0.1, 0.08, 0.36, silver, LXc, PAR, LZc + s*(LD/2-0.12), 0.02);
    BB(0.36, 0.08, LD-0.4, silver, LXc + s*(LW/2-0.12), PAR, LZc, 0.02);
  }
  // long facades (z = LZ0 and LZ1): ribbon windows, mullions, sills, joints, team band
  const RX0 = LX0+0.9, RX1 = LX1-0.9, RL = RX1-RX0, RXc = (RX0+RX1)/2;
  for(const s of [-1,1]){
    const zf = s>0 ? LZ1 : LZ0;
    for(const [y0,y1,RX0,RX1] of [[1.25,3.3,LX0+2.1,LX1-0.9],[5.05,7.1,LX0+0.9,LX1-0.9]]){
      const h = y1-y0, yc = (y0+y1)/2, RL = RX1-RX0, RXc = (RX0+RX1)/2;
      BX(RL, h, 0.1, glass, RXc, yc, zf + s*0.03, 0.01);
      const n = Math.round(RL/1.45);
      for(let i=0;i<=n;i++) BX(0.07, h+0.04, 0.12, frameM, RX0 + RL*i/n, yc, zf + s*0.07, 0.01);
      BX(RL, 0.05, 0.1, frameM, RXc, y0+h*0.72, zf + s*0.08, 0.005);            // transom
      BX(RL+0.24, 0.08, 0.24, silver, RXc, y0-0.04, zf + s*0.11, 0.02);         // sill
      BX(RL+0.12, 0.07, 0.15, frameM, RXc, y1+0.035, zf + s*0.07, 0.01);        // head
      BX(RL+0.2, 0.06, 0.62, silver, RXc, y1+0.32, zf + s*0.36, 0.015);         // sunshade blade
      for(let i=0;i<=n;i+=2){ const b = BX(0.05, 0.28, 0.6, grey, RX0 + RL*i/n, y1+0.18, zf + s*0.33, 0.005); b.rotation.x = -s*0.4; }
    }
    // panel joints
    for(let i=1;i<6;i++) BX(0.035, ROOF-PT-0.6, 0.03, offW, LX0 + LW*i/6, (ROOF+PT+0.55)/2, zf + s*0.012, 0.005);
    BX(LW+0.02, 0.06, 0.04, offW, LXc, 4.2, zf + s*0.015, 0.005);              // floor line
    // team-colour fascia band, segmented
    const nb = 5, segL = (LW-0.6)/nb;
    for(let i=0;i<nb;i++) BX(segL-0.32, 0.5, 0.07, team, LX0+0.3 + segL*(i+0.5), 7.8, zf + s*0.035, 0.015);
    // downpipes with scuppers
    for(const x of [LX0+0.35, LXc+0.6, LX1-0.35]){
      CY(0.075, ROOF-PT+0.1, grey, x, PT, zf + s*0.13, 8);
      BX(0.3, 0.3, 0.3, grey, x, ROOF+0.05, zf + s*0.13, 0.02);
      BB(0.4, 0.06, 0.6, conc2, x, PT, zf + s*0.4, 0.01);
    }
    // wall packs
    for(const x of [LX0+3, LXc+3.5]){ BX(0.4, 0.25, 0.2, dgrey, x, 4.6, zf + s*0.1, 0.02); BX(0.3, 0.05, 0.12, lamp, x, 4.46, zf + s*0.13, 0.01); }
  }
  // exit doors on the long sides
  for(const s of [-1,1]){
    const zf = s>0 ? LZ1 : LZ0, x = LX0+1.1;
    BX(1.0, 2.2, 0.06, grey, x, PT+1.1, zf + s*0.03, 0.01);
    BX(1.2, 0.1, 0.9, silver, x, PT+2.55, zf + s*0.45, 0.02);
    BX(0.06, 0.04, 0.2, steel, x+0.35, PT+1.05, zf + s*0.1, 0.01);
  }
  // front (+X) curtain-wall lobby
  {
    const gz0 = LZ0+1.0, gz1 = LZ1-1.0, gL = gz1-gz0, gzc = (gz0+gz1)/2;
    BX(0.1, 7.3, gL, glass, LX1+0.03, PT+0.2+3.65, gzc, 0.01);
    const nm = Math.round(gL/1.2);
    for(let i=0;i<=nm;i++) BX(0.12, 7.34, 0.07, frameM, LX1+0.07, PT+0.2+3.65, gz0 + gL*i/nm, 0.01);
    for(const y of [PT+0.2, 2.9, 4.2, 6.0, PT+7.5]) BX(0.12, 0.07, gL, frameM, LX1+0.07, y, gzc, 0.01);
    // entrance doors
    for(const dz of [-0.55, 0.55]){ BX(0.08, 2.3, 1.0, frameM, LX1+0.1, PT+1.15, gzc+dz, 0.01); BX(0.1, 2.1, 0.8, glassL, LX1+0.11, PT+1.1, gzc+dz, 0.01); BX(0.06, 0.6, 0.04, silver, LX1+0.17, PT+1.1, gzc+dz*0.2, 0.01); }
    // canopy on two columns, team fascia
    BB(1.9, 0.28, 4.6, white, LX1+0.95, 3.25, gzc, 0.04);
    BX(0.06, 0.2, 4.2, team, LX1+1.92, 3.39, gzc, 0.01);
    for(const dz of [-2.0, 2.0]) CY(0.1, 3.0, silver, LX1+1.6, PT, gzc+dz, 10);
    for(const dz of [-1.2, 0, 1.2]) BX(0.3, 0.05, 0.3, lamp, LX1+0.95, 3.23, gzc+dz, 0.01);
    // front fascia band and blank sign letters
    const nf = 3, fl = (LD-0.6)/nf;
    for(let i=0;i<nf;i++) BX(0.07, 0.5, fl-0.3, team, LX1+0.035, 7.8, LZ0+0.3+fl*(i+0.5), 0.015);
  }
  // rear (-X) service end: loading dock, door, ladder, punched windows
  {
    const xf = LX0;
    BX(0.08, 3.3, 3.2, grey, xf-0.04, PT+1.65+0.6, LZc+1.6, 0.01);               // roll-up door
    for(let i=1;i<8;i++) BX(0.1, 0.03, 3.2, dgrey, xf-0.08, PT+0.6+i*0.41, LZc+1.6, 0.005);
    BB(1.6, 0.6, 3.8, concrete, xf-0.8, PT, LZc+1.6, 0.03);                      // dock platform
    for(const dz of [-1.4, 1.4]) BX(0.15, 0.4, 0.25, rubber, xf-1.66, PT+0.35, LZc+1.6+dz, 0.02);
    BB(2.0, 0.12, 4.4, silver, xf-1.0, PT+4.1, LZc+1.6, 0.02);                   // dock canopy
    for(const dz of [-2.0, 2.0]) rod([xf-1.9, PT+4.15, LZc+1.6+dz], [xf, PT+5.2, LZc+1.6+dz], 0.03, steel);
    BX(0.06, 2.2, 1.0, grey, xf-0.03, PT+1.1, LZc-2.2, 0.01);                    // personnel door
    for(let i=0;i<3;i++) BB(0.35, 0.18*(3-i), 1.2, concrete, xf-0.2-i*0.35, GT, LZc-2.2, 0.02);
    for(const z of [LZ0+1.6, LZc-2.2, LZc+1.6]){ BX(0.1, 1.4, 1.8, glass, xf-0.03, 6.1, z, 0.01); BX(0.2, 0.08, 2.0, silver, xf-0.08, 5.36, z, 0.02); }
    // roof ladder with cage
    const lz = LZ1-1.0;
    for(const d of [-0.25, 0.25]) rod([xf-0.22, PT, lz+d], [xf-0.22, PAR+1.0, lz+d], 0.03, steel);
    for(let y=PT+0.4; y<PAR+0.9; y+=0.35) rod([xf-0.22, y, lz-0.25], [xf-0.22, y, lz+0.25], 0.015, steel, 4);
    for(let y=2.6; y<PAR+0.9; y+=0.9){ const t = new THREE.TorusGeometry(0.38, 0.02, 3, 10, PI); const o = add(t, steel, xf-0.22, y, lz); o.rotation.x = PI/2; o.rotation.z = PI/2; }
    for(const d of [-0.38, 0.38]) rod([xf-0.22, 2.6, lz+d], [xf-0.22, PAR+0.8, lz+d], 0.015, steel, 4);
    for(const d of [-0.3, 0.3]) rod([xf-0.3, PAR+1.0, lz+d], [xf+0.3, PAR+1.0, lz+d], 0.03, steel);
    for(let i=1;i<6;i++) BX(0.03, ROOF-PT-0.6, 0.035, offW, xf-0.012, (ROOF+PT+0.55)/2, LZ0 + LD*i/6, 0.005);
  }
  // ---- lab roof equipment ----
  const RT = ROOF+0.06;
  // three high-plume lab exhaust fans
  for(const x of [-3.4, -0.6, 2.2]){
    const z = LZc-0.6;
    BB(2.0, 0.25, 2.0, steel, x, RT, z, 0.03);                 // curb
    BB(1.8, 1.0, 1.8, silver, x, RT+0.25, z, 0.05);            // plenum
    BX(0.06, 0.8, 1.3, dgrey, x+0.92, RT+0.75, z, 0.01);       // bypass damper
    CY(0.55, 1.1, grey, x, RT+1.25, z, 16);                    // fan housing
    CY(0.62, 0.12, steel, x, RT+1.25, z, 16);
    CY(0.62, 0.12, steel, x, RT+2.25, z, 16);
    CY(0.3, 2.6, silver, x, RT+2.35, z, 14, 0.44);             // nozzle
    CY(0.46, 0.55, grey, x, RT+3.9, z, 14);                    // windband
    for(const a of [0, 2.1, 4.2]) rod([x+Math.cos(a)*0.4, RT+4.0, z+Math.sin(a)*0.4], [x+Math.cos(a)*0.45, RT+2.4, z+Math.sin(a)*0.45], 0.03, steel, 4);
    BX(0.5, 0.5, 0.3, dgrey, x-0.7, RT+1.7, z, 0.02);          // motor box
  }
  // rooftop HVAC units with fan grilles and louvres
  for(const [x,z,r] of [[6.0,LZc-2.4,0],[6.0,LZc+2.4,0],[8.6,LZc,0]]){
    BB(2.7, 0.2, 1.8, steel, x, RT, z, 0.02);
    BB(2.6, 1.3, 1.7, offW, x, RT+0.2, z, 0.05);
    for(const dx of [-0.6, 0.6]){ CY(0.48, 0.08, blackM, x+dx, RT+1.5, z, 14); CY(0.1, 0.12, steel, x+dx, RT+1.5, z, 8); BX(0.92, 0.03, 0.04, steel, x+dx, RT+1.6, z, 0); BX(0.04, 0.03, 0.92, steel, x+dx, RT+1.6, z, 0); }
    for(const s of [-1,1]) for(let i=0;i<4;i++) BX(1.6, 0.05, 0.05, dgrey, x-0.3, RT+0.45+i*0.24, z+s*0.87, 0.005);
    BX(0.04, 0.6, 0.5, grey, x+1.32, RT+0.8, z, 0.01);
  }
  // supply duct from the HVAC units down into the roof
  BB(4.0, 0.6, 0.6, silver, 5.6, RT+0.35, LZc, 0.03);
  BB(0.7, 0.95, 0.7, silver, 3.9, RT, LZc, 0.03);
  for(const x of [5.0, 6.6]) BB(0.1, 0.35, 0.8, steel, x, RT, LZc, 0.01);
  // lightning-protection air terminals on the parapet
  for(let x=LX0+0.6; x<LX1-0.3; x+=2.0) for(const s of [-1,1]) CY(0.018, 0.6, steel, x, PAR+0.05, LZc + s*(LD/2-0.12), 4);
  for(let z=LZ0+1.6; z<LZ1-0.8; z+=2.2) for(const s of [-1,1]) CY(0.018, 0.6, steel, LXc + s*(LW/2-0.12), PAR+0.05, z, 4);
  // roof drains and a conduit run
  for(const [x,z] of [[-2.0,LZ0+0.9],[5.0,LZ0+0.9],[-2.0,LZ1-0.9],[7.5,LZ1-0.9]]) CY(0.18, 0.08, dgrey, x, RT, z, 8);
  BB(9.0, 0.08, 0.08, grey, 1.0, RT+0.2, LZ1-2.6, 0.005);
  for(let x=-3.2; x<5.6; x+=1.5) BB(0.06, 0.2, 0.25, conc2, x, RT, LZ1-2.6, 0.005);
  // roof hatch with guard rail
  BB(1.0, 0.35, 1.0, grey, -4.8, RT, LZ1-1.4, 0.03);
  for(const [a,b] of [[[-5.5,LZ1-2.1],[-4.1,LZ1-2.1]],[[-5.5,LZ1-0.7],[-4.1,LZ1-0.7]],[[-5.5,LZ1-2.1],[-5.5,LZ1-0.7]]]){
    rod([a[0], RT+1.0, a[1]], [b[0], RT+1.0, b[1]], 0.025, lineY, 5);
  }
  for(const [x,z] of [[-5.5,LZ1-2.1],[-4.1,LZ1-2.1],[-5.5,LZ1-0.7],[-4.1,LZ1-0.7]]) rod([x, RT, z], [x, RT+1.0, z], 0.025, lineY, 5);
  // comms mast with whips and GPS domes
  BB(0.8, 0.15, 0.8, steel, -4.6, RT, LZ0+1.4, 0.02);
  CY(0.07, 3.2, galv, -4.6, RT+0.15, LZ0+1.4, 8);
  for(const [dx,h] of [[-0.35,1.6],[0.35,2.2]]){ rod([-4.6, RT+2.6, LZ0+1.4], [-4.6+dx, RT+2.6, LZ0+1.4], 0.03, steel, 4); rod([-4.6+dx, RT+2.6, LZ0+1.4], [-4.6+dx, RT+2.6+h, LZ0+1.4], 0.012, blackM, 4); }
  for(const x of [-3.0, -2.2]){ CY(0.08, 0.5, steel, x, RT, LZ0+1.0, 6); const d = add(new THREE.SphereGeometry(0.16, 10, 6, 0, PI*2, 0, PI/2), offW, x, RT+0.5, LZ0+1.0); }
  // roof walkway pads
  for(let i=0;i<6;i++) BB(0.9, 0.03, 0.9, conc2, -5.0 + i*1.5, RT, LZ1-0.8, 0.01);
  // skylights over the labs
  for(const x of [-3.0, 1.0]){ BB(1.8, 0.35, 1.0, white, x, RT, LZ0+2.6, 0.03); BB(1.6, 0.06, 0.8, glassL, x, RT+0.35, LZ0+2.6, 0.01); }

  // electrical panels and conduit on the service end
  for(const [z,h] of [[-13.5,1.1],[-12.85,0.8]]){ BX(0.22, h, 0.55, grey, LX0-0.11, PT+1.0+h/2, z, 0.02); CY(0.04, 7.0-(PT+1.0+h), steel, LX0-0.1, PT+1.0+h, z, 6); }
  BX(0.15, 0.3, 0.25, offW, LX0-0.08, PT+1.4, -14.0, 0.01);
  // glazed link corridor from the lab to the test hall
  BB(2.4, 3.4, 1.6, white, -2.0, PT, -4.3, 0.04);
  for(const s of [-1,1]) BX(0.08, 2.2, 1.2, glass, -2.0 + s*1.22, PT+1.7, -4.3, 0.01);
  BB(2.6, 0.2, 1.8, silver, -2.0, PT+3.4, -4.3, 0.02);

  // ================= TEST HALL (cylindrical high bay, domed roof) =================
  const HX = -2, HZ = 1.5, HR = 5.5, HH = 11;
  CY(HR+0.5, PT-GT+0.02, concrete, HX, GT-0.02, HZ, 32);
  CY(HR, HH-PT, silver, HX, PT, HZ, 32);
  CY(HR+0.08, 0.6, conc2, HX, PT, HZ, 32);
  const tang = a => -a - PI/2;
  // vertical ribs
  for(let i=0;i<36;i++){
    const a = i/36*PI*2;
    const o = BX(0.12, HH-PT-1.0, 0.1, offW, HX + (HR+0.03)*Math.cos(a), (HH+PT+0.6)/2 - 0.2, HZ + (HR+0.03)*Math.sin(a), 0.01);
    o.rotation.y = tang(a);
  }
  // team band ring (segments) and clerestory windows
  for(let i=0;i<18;i++){
    const a = (i+0.5)/18*PI*2;
    const o = BX(1.55, 0.6, 0.1, team, HX + (HR+0.09)*Math.cos(a), 8.9, HZ + (HR+0.09)*Math.sin(a), 0.015);
    o.rotation.y = tang(a);
  }
  for(let i=0;i<16;i++){
    const a = (i+0.25)/16*PI*2;
    const o = BX(1.3, 0.7, 0.1, glass, HX + (HR+0.08)*Math.cos(a), 10.05, HZ + (HR+0.08)*Math.sin(a), 0.01);
    o.rotation.y = tang(a);
  }
  CY(HR+0.18, 0.35, grey, HX, HH-0.15, HZ, 32);          // eave ring
  // dome
  const dH = 4.2, Rs = (HR*HR + dH*dH)/(2*dH), thL = Math.acos((Rs-dH)/Rs), dCy = HH + dH - Rs;
  add(new THREE.SphereGeometry(Rs, 32, 10, 0, PI*2, 0, thL), white, HX, dCy, HZ);
  for(let i=0;i<16;i++){
    const g = group(HX, dCy, HZ); g.rotation.y = i/16*PI*2;
    const t = add(new THREE.TorusGeometry(Rs+0.02, 0.06, 4, 12, thL), offW, 0, 0, 0, g);
    t.rotation.z = PI/2 - thL;
  }
  // cupola with louvres, lightning rod and red light
  const dTop = HH + dH;
  CY(0.95, 0.8, offW, HX, dTop-0.25, HZ, 16);
  for(let i=0;i<8;i++){ const a = i/8*PI*2; const o = BX(0.5, 0.45, 0.06, dgrey, HX+0.95*Math.cos(a), dTop+0.17, HZ+0.95*Math.sin(a), 0.005); o.rotation.y = tang(a); }
  CY(0.15, 0.55, grey, HX, dTop+0.55, HZ, 16, 1.1);
  rod([HX, dTop+1.05, HZ], [HX, dTop+2.4, HZ], 0.03, steel, 5);
  add(new THREE.SphereGeometry(0.1, 8, 6), red, HX, dTop+2.45, HZ);
  {
    const g = group(HX, dCy, HZ); g.rotation.y = PI;
    const pt = (ang, d) => [Math.cos(ang)*(Rs+0.12), Math.sin(ang)*(Rs+0.12), d];
    const a0 = PI/2 - thL + 0.03, a1 = PI/2 - 0.17, N = 16;
    for(let i=0;i<=N;i++){ const ang = a0 + (a1-a0)*i/N; rod(pt(ang,-0.22), pt(ang,0.22), 0.015, steel, 4, g); }
    for(let k=0;k<4;k++){ const t0 = a0 + (a1-a0)*k/4, t1 = a0 + (a1-a0)*(k+1)/4; for(const d of [-0.22, 0.22]) rod(pt(t0,d), pt(t1,d), 0.025, steel, 4, g); }
  }
  // big rolling door facing the service road (+Z), on a doghouse frame
  {
    const g = group(HX, 0, HZ); g.rotation.y = -PI/2;        // local +X -> world +Z
    BB(1.6, 7.6, 5.8, offW, HR-0.3, PT, 0, 0.05, g);
    BB(0.08, 6.6, 4.6, grey, HR+0.52, PT, 0, 0.01, g);
    for(let i=1;i<12;i++) BX(0.1, 0.03, 4.6, dgrey, HR+0.56, PT + i*0.55, 0, 0.005, g);
    BB(0.4, 0.5, 5.8, silver, HR+0.5, PT+7.1, 0, 0.02, g);
    for(const d of [-2.6, 2.6]) BB(0.25, 0.25, 0.4, lineY, HR+0.8, AT, d, 0.02, g);
    for(const d of [-2.9, 2.9]) { BX(0.2, 0.2, 0.3, dgrey, HR+0.6, 6.6, d, 0.02, g); BX(0.06, 0.06, 0.24, lamp, HR+0.71, 6.52, d, 0.005, g); }
    for(const d of [-3.4, 3.4]) BB(0.3, 1.1, 0.3, lineY, HR+0.95, AT, d, 0.03, g);   // bollards
  }
  // personnel doors with canopies
  for(const a of [-0.45, PI*0.85]){
    const g = group(HX, 0, HZ); g.rotation.y = -a;
    BB(0.4, 2.6, 1.6, offW, HR-0.15, PT, 0, 0.03, g);
    BB(0.06, 2.2, 1.0, grey, HR+0.25, PT, 0, 0.01, g);
    BB(1.1, 0.12, 1.6, silver, HR+0.6, PT+2.6, 0, 0.02, g);
    BX(0.2, 0.2, 0.3, dgrey, HR+0.3, PT+2.95, 0, 0.02, g);
  }
  for(const a of [0.6, 1.25, 2.3, 2.9, 3.9, 5.2]){
    const g = group(HX, 0, HZ); g.rotation.y = -a;
    BX(0.22, 0.25, 0.4, dgrey, HR+0.11, 4.0, 0, 0.02, g); BX(0.06, 0.05, 0.3, lamp, HR+0.2, 3.86, 0, 0.005, g);
  }
  // pipe bridge from the hall to the wind-tunnel building
  for(const z of [7.45, 9.48]){ BB(0.3, 5.0, 0.3, grey, 2.0, GT, z, 0.02); BB(0.2, 0.25, 1.0, grey, 2.0, GT, z, 0.02); BX(1.0, 0.2, 0.25, grey, 2.0, 5.12, z, 0.02); }
  for(const [x,r] of [[1.7,0.12],[2.0,0.16],[2.3,0.1]]){ const o = CZ(r, 4.7, x===2.0 ? silver : grey, x, 5.22+r, 7.35, 10); }
  // wall louvres and a caged ladder to the eave
  for(const a of [0.25, 1.9, 3.6, 4.7]){
    const g = group(HX, 0, HZ); g.rotation.y = -a;
    BX(0.2, 1.2, 1.4, dgrey, HR+0.06, 4.5, 0, 0.02, g);
    for(let i=0;i<5;i++) BX(0.25, 0.05, 1.3, grey, HR+0.1, 4.0+i*0.24, 0, 0.005, g);
  }
  {
    const g = group(HX, 0, HZ); g.rotation.y = -PI;          // ladder on the back (-X)
    for(const d of [-0.25, 0.25]) rod([HR+0.3, PT, d], [HR+0.3, HH+1.0, d], 0.03, steel, 5, g);
    for(const d of [-0.25, 0.25]) rod([HR+0.05, HH-0.1, d], [HR+0.3, HH-0.1, d], 0.03, steel, 4, g);
    for(let y=PT+0.4; y<HH+0.8; y+=0.35) rod([HR+0.3, y, -0.25], [HR+0.3, y, 0.25], 0.015, steel, 4, g);
    for(let y=2.6; y<HH+0.8; y+=1.0){ const o = add(new THREE.TorusGeometry(0.38, 0.02, 3, 10, PI), steel, HR+0.3, y, 0, g); o.rotation.x = PI/2; o.rotation.z = -PI/2; }
    for(const d of [-0.38, 0.38]) rod([HR+0.3, 2.6, d], [HR+0.3, HH+0.6, d], 0.015, steel, 4, g);
    for(const d of [-0.38, 0.38]) rod([HR+0.3+0.0, 2.6, d], [HR+0.3, 2.6, d*0.65], 0.015, steel, 4, g);
  }

  // ================= WIND TUNNEL =================
  const WZ = 12, WY = 3.0;
  // test-section building
  BB(9.0, PT-GT+0.02, 5.4, concrete, 0.9, GT-0.02, WZ, 0.02);
  BB(8.2, 7.0, 4.8, white, 0.9, PT, WZ, 0.05);
  BB(8.2+0.06, 0.5, 4.8+0.06, conc2, 0.9, PT, WZ, 0.02);
  BB(8.0, 0.1, 4.6, offW, 0.9, PT+7.0, WZ, 0.01);
  for(const s of [-1,1]){
    BB(8.2, 0.5, 0.2, white, 0.9, PT+7.0, WZ + s*2.3, 0.02);
    BB(0.2, 0.5, 4.4, white, 0.9 + s*4.0, PT+7.0, WZ, 0.02);
  }
  for(let i=1;i<14;i++) for(const s of [-1,1]) BX(0.05, 6.4, 0.05, offW, -3.2 + 8.2*i/14, PT+3.5, WZ + s*2.42, 0.005);
  // road side (-Z): control-room windows, doors, lights, team band
  {
    const zf = WZ-2.4;
    BX(4.0, 1.2, 0.1, glass, 2.2, 4.9, zf-0.03, 0.01);
    for(let i=0;i<=4;i++) BX(0.07, 1.24, 0.12, frameM, 0.2 + i, 4.9, zf-0.07, 0.01);
    BX(4.2, 0.08, 0.22, silver, 2.2, 4.26, zf-0.11, 0.02);
    BX(3.0, 3.4, 0.08, grey, -1.4, PT+1.7, zf-0.04, 0.01);
    for(let i=1;i<9;i++) BX(3.0, 0.03, 0.1, dgrey, -1.4, PT+i*0.38, zf-0.08, 0.005);
    BX(1.0, 2.2, 0.06, grey, 3.9, PT+1.1, zf-0.03, 0.01);
    BB(1.3, 0.1, 0.9, silver, 3.9, PT+2.5, zf-0.45, 0.02);
    for(const x of [-1.4, 3.9]){ BX(0.35, 0.22, 0.2, dgrey, x, 4.0 + (x>0?-0.6:0.4), zf-0.1, 0.02); }
    const nb = 3, sl = 7.6/nb;
    for(let i=0;i<nb;i++) BX(sl-0.3, 0.4, 0.07, team, -2.9 + sl*(i+0.5), 6.7, zf-0.035, 0.015);
    for(let i=0;i<nb;i++) BX(sl-0.3, 0.4, 0.07, team, -2.9 + sl*(i+0.5), 6.7, WZ+2.435, 0.015);
  }
  // roof unit on the tunnel building
  BB(2.2, 1.1, 1.5, offW, -1.0, PT+7.1, WZ, 0.04);
  CY(0.42, 0.08, blackM, -1.4, PT+8.2, WZ, 12); CY(0.42, 0.08, blackM, -0.5, PT+8.2, WZ, 12);
  for(const x of [2.0, 3.2]) { CY(0.18, 0.7, grey, x, PT+7.1, WZ+1.0, 8); CY(0.26, 0.12, steel, x, PT+7.8, WZ+1.0, 8); }
  // settling chamber with stiffener frames and piers
  BX(4.2, 4.4, 4.4, offW, -7.7, WY, WZ, 0.06);
  for(const x of [-9.55, -8.4, -7.1, -5.85]) BX(0.16, 4.62, 4.62, grey, x, WY, WZ, 0.02);
  for(const x of [-8.9, -6.5]) BB(0.7, WY-2.2-GT+0.02, 4.0, conc2, x, GT, WZ, 0.03);
  // access door, steps and ladder on the settling chamber
  BX(0.9, 1.8, 0.06, grey, -7.7, 2.05, WZ-2.23, 0.01);
  for(let i=0;i<4;i++) BB(1.0, 0.25*(4-i), 0.3, galv, -7.7, GT, WZ-2.5-i*0.3, 0.01);
  for(const d of [-0.22, 0.22]) rod([-6.4+d, GT, WZ-2.32], [-6.4+d, WY+3.2, WZ-2.32], 0.025, steel, 5);
  for(let y=0.5; y<WY+3.0; y+=0.35) rod([-6.62, y, WZ-2.32], [-6.18, y, WZ-2.32], 0.013, steel, 4);
  // inlet flare and screen
  {
    const g = group(-9.8, WY, WZ); g.rotation.z = PI/2;        // local +Y -> world -X
    const sq = h => [[-h,-h],[h,-h],[h,h],[-h,h]];
    frustum(sq(2.2), sq(2.8), 0, 0.8, silver, g);
    BX(0.04, 5.1, 5.1, blackM, -10.62, WY, WZ, 0.0);
    for(let i=-2;i<=2;i++){ BX(0.08, 5.2, 0.08, steel, -10.66, WY, WZ + i*1.1, 0.0); BX(0.08, 0.08, 5.2, steel, -10.66, WY + i*1.1, WZ, 0.0); }
  }
  // contraction cone into the building
  {
    const g = group(-5.6, WY, WZ); g.rotation.z = -PI/2;       // local +Y -> world +X
    const sq = h => [[-h,-h],[h,-h],[h,h],[-h,h]];
    frustum(sq(2.2), sq(1.3), 0, 2.45, offW, g);
    BB(1.0, WY-1.6-GT, 2.6, conc2, -4.4, GT, WZ, 0.03);
  }
  // diffuser, fan housing, open exhaust with fan inside
  { const o = add(cyl(1.3, 2.1, 3.9, 20), offW, 6.9, WY, WZ); o.rotation.z = PI/2; }
  for(const [x,r] of [[5.4,1.42],[8.6,2.15]]) CX(r, 0.14, grey, x, WY, WZ, 20);
  const ductIn = M(0x30363a, {side:THREE.DoubleSide});
  const shellO = M(0xb9bec0, {roughness:0.7});
  const shell = (r0, r1, len, x, m) => { const o = add(new THREE.CylinderGeometry(r0, r1, len, 24, 1, true), m, x, WY, WZ); o.rotation.z = PI/2; return o; };
  shell(2.5, 2.5, 3.4, 10.5, shellO); shell(2.42, 2.42, 3.4, 10.5, ductIn);
  CX(2.45, 0.1, ductIn, 8.85, WY, WZ, 24);
  CX(2.64, 0.16, grey, 8.85, WY, WZ, 24);
  for(const [x,r] of [[9.9,2.52],[11.1,2.52],[12.15,2.52],[13.72,2.86]]){ const o = add(new THREE.TorusGeometry(r, 0.1, 4, 28), grey, x, WY, WZ); o.rotation.y = PI/2; }
  shell(2.5, 2.85, 1.5, 12.95, shellO); shell(2.42, 2.77, 1.5, 12.95, ductIn);
  CX(0.9, 2.6, silver, 10.4, WY, WZ, 14);
  { const o = add(cyl(0.05, 0.9, 0.9, 14), offW, 12.15, WY, WZ); o.rotation.z = -PI/2; }
  for(let i=0;i<8;i++){
    const a = i/8*PI*2, g = group(11.4, WY, WZ); g.rotation.x = a;
    const b = BX(0.08, 1.45, 0.55, grey, 0, 1.6, 0, 0.01, g); b.rotation.y = 0.5;
  }
  for(let i=0;i<4;i++){ const a = i/4*PI*2 + PI/4; rod([10.6, WY + Math.cos(a)*0.85, WZ + Math.sin(a)*0.85], [10.6, WY + Math.cos(a)*2.45, WZ + Math.sin(a)*2.45], 0.06, steel); }
  // saddles and piers
  for(const [x,r] of [[7.2,1.85],[9.5,2.5],[11.6,2.5],[13.2,2.7]]){
    const yb = WY - r*0.92;
    BB(0.8, yb-GT+0.05, 2.6, conc2, x, GT, WZ, 0.03);
    BB(0.3, 0.6, 2.8, steel, x, yb-0.05, WZ, 0.02);
  }
  // motor drive cabinet with conduit, ladder and top walkway
  BB(1.4, 1.75, 0.7, grey, 10.6, GT, 9.95, 0.03);
  BX(0.5, 0.06, 0.1, lamp, 10.6, 1.5, 9.58, 0.01);
  rod([11.1, 1.85, 10.0], [11.1, 2.3, 10.2], 0.06, dgrey, 6);
  {
    const lz = 14.72;
    for(const d of [-0.25, 0.25]) rod([10.2+d, GT, lz], [10.2+d, 6.6, lz], 0.03, steel, 5);
    for(let y=0.5; y<6.4; y+=0.35) rod([9.95, y, lz], [10.45, y, lz], 0.015, steel, 4);
    rod([10.2, 5.45, lz], [10.2, 5.45, WZ+2.3], 0.04, steel, 5);
    BB(2.8, 0.1, 1.0, galv, 10.5, WY+2.5, WZ, 0.01);
    for(const s of [-1,1]){
      for(const x of [9.2, 10.5, 11.8]) rod([x, WY+2.6, WZ+s*0.48], [x, WY+3.6, WZ+s*0.48], 0.025, lineY, 5);
      rod([9.2, WY+3.6, WZ+s*0.48], [11.8, WY+3.6, WZ+s*0.48], 0.025, lineY, 5);
      rod([9.2, WY+3.1, WZ+s*0.48], [11.8, WY+3.1, WZ+s*0.48], 0.02, lineY, 5);
    }
  }

  // ================= RADAR TEST RANGE: tower =================
  const TX = -16, TZ = 12.4, TTop = 18.5;
  const hw = y => 1.7 - 0.75*(y-GT)/(TTop-GT);
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    BB(0.9, 0.45, 0.9, concrete, TX+sx*1.7, GT-0.02, TZ+sz*1.7, 0.03);
    rod([TX+sx*1.7, GT+0.3, TZ+sz*1.7], [TX+sx*0.95, TTop+0.05, TZ+sz*0.95], 0.11, galv, 8);
  }
  const lv = []; for(let i=0;i<=8;i++) lv.push(0.6 + i*(TTop-0.6)/8);
  const corners = y => { const h = hw(y); return [[TX-h,TZ-h],[TX+h,TZ-h],[TX+h,TZ+h],[TX-h,TZ+h]]; };
  for(let i=0;i<lv.length;i++){
    const c = corners(lv[i]);
    for(let k=0;k<4;k++){ const a = c[k], b = c[(k+1)%4]; rod([a[0], lv[i], a[1]], [b[0], lv[i], b[1]], 0.05, galv, 5); }
    if(i < lv.length-1){
      const c2 = corners(lv[i+1]);
      for(let k=0;k<4;k++){
        const a = c[k], b = c[(k+1)%4], a2 = c2[k], b2 = c2[(k+1)%4];
        rod([a[0], lv[i], a[1]], [b2[0], lv[i+1], b2[1]], 0.035, galv, 4);
        rod([b[0], lv[i], b[1]], [a2[0], lv[i+1], a2[1]], 0.035, galv, 4);
      }
    }
  }
  {
    const lx = y => TX + hw(y) + 0.14;
    for(const d of [-0.25, 0.25]) rod([lx(GT), GT, TZ+d], [lx(TTop+1.0), TTop+1.0, TZ+d], 0.03, steel, 5);
    for(let y=GT+0.4; y<TTop; y+=0.4) rod([lx(y), y, TZ-0.25], [lx(y), y, TZ+0.25], 0.014, steel, 4);
    for(let y=2.6; y<TTop; y+=2.0) for(const d of [-0.25, 0.25]) rod([lx(y), y, TZ+d], [lx(y)-0.16, y, TZ+d], 0.02, steel, 4);
  }
  // waveguide run up the +Z face
  { const wz = y => TZ + hw(y) + 0.16;
    rod([TX+0.3, GT+2.3, wz(GT+2.3)], [TX+0.3, TTop, wz(TTop)], 0.05, dgrey, 6);
    for(let y=3.0; y<TTop; y+=1.8) rod([TX+0.3, y, wz(y)], [TX+0.3, y, wz(y)-0.18], 0.02, steel, 4); }
  // platform, team-colour toe boards, railing
  const PY = TTop + 0.18;
  BB(3.3, 0.18, 3.3, galv, TX, TTop, TZ, 0.02);
  for(const s of [-1,1]){
    BX(3.2, 0.3, 0.06, team, TX, PY+0.15, TZ+s*1.62, 0.01);
    BX(0.06, 0.3, 3.2, team, TX+s*1.62, PY+0.15, TZ, 0.01);
  }
  for(const x of [-1.6, 0, 1.6]) for(const z of [-1.6, 0, 1.6]){
    if(x === 0 && z === 0) continue;
    rod([TX+x, PY, TZ+z], [TX+x, PY+1.1, TZ+z], 0.03, galv, 5);
  }
  for(const s of [-1,1]) for(const y of [PY+0.6, PY+1.1]){
    rod([TX-1.6, y, TZ+s*1.6], [TX+1.6, y, TZ+s*1.6], 0.025, galv, 5);
    rod([TX+s*1.6, y, TZ-1.6], [TX+s*1.6, y, TZ+1.6], 0.025, galv, 5);
  }
  // RF electronics hut with team band, obstruction light mast
  BB(2.4, 1.7, 1.1, offW, TX, PY, TZ+0.85, 0.04);
  BB(2.5, 0.08, 1.2, silver, TX, PY+1.7, TZ+0.85, 0.02);
  for(const s of [-1,1]){ BX(2.42, 0.3, 0.06, team, TX, PY+1.3, TZ+0.85+s*0.55, 0.01); BX(0.06, 0.3, 1.12, team, TX+s*1.2, PY+1.3, TZ+0.85, 0.01); }
  BX(0.7, 1.4, 0.05, grey, TX+0.5, PY+0.72, TZ+0.28, 0.01);
  BX(0.6, 0.5, 0.25, dgrey, TX-0.6, PY+1.0, TZ+0.25, 0.02);
  CY(0.04, 1.9, steel, TX+1.0, PY+1.78, TZ+1.2, 6);
  add(new THREE.SphereGeometry(0.12, 8, 6), red, TX+1.0, PY+3.72, TZ+1.2);
  CY(0.02, 0.9, steel, TX-1.0, PY+1.78, TZ+1.2, 4);
  // antenna positioner and main dish (looking down-range toward -Z)
  CY(0.5, 0.35, grey, TX, PY, TZ-0.2, 16);
  CY(0.32, 1.55, silver, TX, PY+0.35, TZ-0.2, 14);
  BB(1.1, 0.75, 0.9, offW, TX, PY+1.9, TZ-0.2, 0.05);
  CX(0.2, 1.4, dgrey, TX, PY+2.3, TZ-0.2, 10);
  function dish(px, py, pz, dir, R, f, mat, parent){
    const g = group(px, py, pz, parent);
    g.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize());
    const pts = []; for(let i=0;i<=8;i++){ const r = 0.04 + (R-0.04)*i/8; pts.push(new THREE.Vector2(r, r*r/(4*f))); }
    add(new THREE.LatheGeometry(pts, 24), mat, 0, 0, 0, g);
    const rimY = R*R/(4*f);
    const tr = add(new THREE.TorusGeometry(R, Math.max(0.025, R*0.02), 4, 24), grey, 0, rimY, 0, g); tr.rotation.x = PI/2;
    CY(R*0.2, 0.32, grey, 0, -0.3, 0, 12, undefined, g);
    for(const a of [0.5, 2.6, 4.7]) rod([Math.cos(a)*R*0.97, rimY, Math.sin(a)*R*0.97], [0, f, 0], 0.02 + R*0.006, steel, 4, g);
    CY(R*0.07, R*0.18, dgrey, 0, f-R*0.06, 0, 8, R*0.1, g);
    for(let k=0;k<6;k++){ const a = k/6*PI*2; rod([Math.cos(a)*R*0.2, -0.05, Math.sin(a)*R*0.2], [Math.cos(a)*R*0.75, R*R*0.5625/(4*f)-0.05, Math.sin(a)*R*0.75], 0.02 + R*0.005, steel, 4, g); }
    return g;
  }
  const dishM = M(0xe9eae4, {side:THREE.DoubleSide});
  const tilt = 0.6;
  dish(TX, PY+2.3, TZ-0.95, [0, -Math.sin(tilt), -Math.cos(tilt)], 1.55, 1.05, dishM);
  // equipment shelter at the tower base with cable bridge
  BB(2.0, 2.5, 2.0, offW, -12.9, GT, 13.6, 0.04);
  BB(2.2, 0.1, 2.2, silver, -12.9, GT+2.5, 13.6, 0.02);
  BX(0.95, 2.1, 0.06, grey, -12.9, GT+1.05, 12.57, 0.01);
  BX(0.8, 1.0, 0.4, offW, -12.9, GT+1.5, 14.8, 0.03);
  for(let i=0;i<4;i++) BX(0.6, 0.04, 0.04, dgrey, -12.9, GT+1.2+i*0.22, 15.01, 0);
  BB(1.0, 0.12, 0.4, galv, -14.3, GT+2.2, 13.4, 0.01);
  rod([-14.0, GT, 13.4], [-14.0, GT+2.2, 13.4], 0.04, steel, 5);
  for(let x=-14.7; x<-13.9; x+=0.3) BX(0.04, 0.12, 0.4, dgrey, x, GT+2.38, 13.4, 0);

  // ================= RADAR TEST RANGE: pedestal, target, absorbers =================
  const QX = -16, QZ = -2.8;
  CY(2.0, 0.08, concrete, QX, GT-0.02, QZ, 24);
  CY(1.4, 0.12, steel, QX, GT+0.06, QZ, 24);
  for(let i=0;i<12;i++){ const a = i/12*PI*2; BX(0.15, 0.05, 0.08, dgrey, QX+1.3*Math.cos(a), GT+0.19, QZ+1.3*Math.sin(a), 0); }
  frustum([[0,1.3],[0.38,0],[0,-1.6],[-0.38,0]].map(([x,z]) => [QX+x, QZ+z]),
          [[0,0.45],[0.12,0],[0,-0.5],[-0.12,0]].map(([x,z]) => [QX+x, QZ+1.1+z]), GT+0.18, 7.1, ramM);
  CY(0.32, 0.25, dgrey, QX, 7.0, QZ+1.1, 10);
  {
    const ox = QX, oz = QZ+1.0, y0 = 7.2, y1 = 7.62;
    const bot = [[0,2.4],[1.9,-0.9],[0.8,-1.5],[-0.8,-1.5],[-1.9,-0.9]], top = [[0,1.4],[0.55,-0.3],[0.32,-0.95],[-0.32,-0.95],[-0.55,-0.3]];
    frustum(bot.map(([x,z]) => [ox+x, oz+z]), top.map(([x,z]) => [ox+x, oz+z]), y0, y1, dgrey);
    frustum(bot.map(([x,z]) => [ox+x*0.9, oz+z*0.9]), bot.map(([x,z]) => [ox+x, oz+z]), y0-0.12, y0, ramM);
    for(const s of [-1,1]){
      const t = frustum([[ox+s*0.35, oz-1.4],[ox+s*0.45, oz-1.4],[ox+s*0.45, oz-0.6],[ox+s*0.35, oz-0.6]],
                        [[ox+s*0.62, oz-1.55],[ox+s*0.67, oz-1.55],[ox+s*0.67, oz-1.15],[ox+s*0.62, oz-1.15]], y1-0.25, y1+0.5, dgrey);
    }
    BX(0.5, 0.06, 0.3, glassL, ox, y1+0.02, oz+0.5, 0.01);
  }
  // instrumentation shelter beside the pedestal
  BB(2.6, 2.4, 2.2, offW, -11.6, GT, -4.6, 0.04);
  BB(2.8, 0.1, 2.4, silver, -11.6, GT+2.4, -4.6, 0.02);
  BX(1.2, 0.5, 0.06, glass, -11.6, GT+1.6, -3.47, 0.01);
  BX(0.06, 2.0, 0.9, grey, -12.93, GT+1.0, -4.6, 0.01);
  BX(0.5, 0.7, 0.5, offW, -10.05, GT+1.4, -5.0, 0.03);
  // absorber field between pedestal and tower
  BB(5.8, 0.08, 9.4, blackM, -16, GT, 5.3, 0.01);
  const pyr = new THREE.ConeGeometry(0.37, 0.75, 4);
  for(let ix=0; ix<9; ix++) for(let iz=0; iz<13; iz++){
    const o = add(pyr, absorb, -18.6 + ix*0.65, GT+0.08+0.375, 0.95 + iz*0.72);
    o.rotation.y = PI/4;
  }
  // low absorber-clad fence screening the pedestal base
  for(let i=0;i<5;i++){ const o = BB(1.2, 1.1, 0.3, absorb, QX-2.4+i*1.2, GT, QZ+2.6, 0.03); }
  for(let i=0;i<5;i++){ const o = add(new THREE.ConeGeometry(0.4, 0.5, 4), absorb, QX-2.4+i*1.2, GT+1.35, QZ+2.6); o.rotation.y = PI/4; }

  // ================= GENERATOR YARD =================
  const YT = GT+0.1;
  BB(10.1, 0.1, 7.6, concrete, -14.55, GT, -10.8, 0.02);
  const genM = paint(0xc7c3b2);
  for(const gx of [-18.0, -14.8]){
    const gz = -11.9;
    BB(2.45, 0.5, 4.9, dgrey, gx, YT, gz, 0.03);
    BB(2.3, 2.3, 4.8, genM, gx, YT+0.5, gz, 0.06);
    BB(2.4, 0.08, 4.9, genM, gx, YT+2.8, gz, 0.02);
    for(const s of [-1,1]){
      for(let i=0;i<6;i++) BX(1.9, 0.05, 0.08, dgrey, gx, YT+0.9+i*0.28, gz+s*2.42, 0.005);
      for(const dz of [-1.5, 0, 1.5]){ BX(0.05, 1.9, 1.3, genM, gx+s*1.17, YT+1.6, gz+dz, 0.01); BX(0.06, 0.18, 0.05, steel, gx+s*1.21, YT+1.5, gz+dz+0.5, 0.005); }
    }
    BB(0.7, 0.3, 1.7, steel, gx, YT+2.88, gz+0.6, 0.02);
    CZ(0.32, 1.7, grey, gx, YT+3.5, gz+0.6, 12);
    CY(0.16, 1.5, grey, gx, YT+3.5, gz+1.3, 10);
    const cap = BX(0.42, 0.04, 0.42, steel, gx, YT+5.05, gz+1.3, 0.005); cap.rotation.x = 0.35;
    BX(0.5, 0.7, 0.25, grey, gx+0.7, YT+1.4, gz-2.5, 0.02);
  }
  // diesel day tank on saddles with ladder and fill box
  {
    const tx = -16.4, tz = -8.3, ty = YT+0.45+0.95;
    for(const dx of [-1.8, 0, 1.8]) BB(0.4, 0.55, 1.6, conc2, tx+dx, YT, tz, 0.02);
    const tankM = paint(0xe2e0d6);
    CX(0.95, 4.6, tankM, tx, ty, tz, 18);
    for(const s of [-1,1]){ const e = add(new THREE.SphereGeometry(0.95, 18, 8), tankM, tx+s*2.3, ty, tz); e.scale.set(0.3, 1, 1); }
    for(const dx of [-1.2, 1.2]) CX(0.98, 0.08, grey, tx+dx, ty, tz, 18);
    BB(1.0, 0.06, 0.5, galv, tx, ty+0.92, tz, 0.01);
    CY(0.06, 0.8, steel, tx+1.4, ty+0.9, tz, 6);
    CY(0.12, 0.12, steel, tx+1.4, ty+1.7, tz, 8);
    BB(0.6, 0.6, 0.4, grey, tx-2.9, YT, tz+0.9, 0.02);
    rod([tx-2.9, YT+0.5, tz+0.9], [tx-2.2, ty-0.3, tz+0.6], 0.04, steel, 5);
    for(const d of [-0.22, 0.22]) rod([tx+d, YT, tz+1.1], [tx+d, ty+1.0, tz+0.15], 0.025, steel, 5);
    for(let i=1;i<6;i++){ const t = i/6; rod([tx-0.22, YT+(ty+1.0-YT)*t, tz+1.1-0.95*t], [tx+0.22, YT+(ty+1.0-YT)*t, tz+1.1-0.95*t], 0.015, steel, 4); }
    BX(1.4, 0.3, 0.02, lineW, tx, ty, tz+0.96, 0);
  }
  // transformer and switchgear
  const xfM = paint(0x5a6e54);
  BB(1.9, 1.6, 1.6, xfM, -11.1, YT, -13.3, 0.05);
  for(let i=0;i<4;i++) BX(0.06, 1.2, 0.1, xfM, -10.12, YT+0.8, -13.9+i*0.4, 0.01);
  BB(1.0, 2.0, 2.6, grey, -11.0, YT, -10.4, 0.04);
  BX(0.06, 1.7, 1.1, silver, -10.48, YT+1.0, -10.95, 0.01);
  BX(0.06, 1.7, 1.1, silver, -10.48, YT+1.0, -9.8, 0.01);
  for(const z of [-10.4, -13.3]) rod([-11.8, YT+1.4, z], [-13.0, YT+2.6, -11.9], 0.05, dgrey, 6);
  // yard fence (chain link) with posts
  function smallFence(a, b, H){
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.round(L/2.4));
    for(let i=0;i<=n;i++){ const t = i/n; CY(0.035, H, galv, a[0]+(b[0]-a[0])*t, GT, a[1]+(b[1]-a[1])*t, 6); }
    rod([a[0], GT+H, a[1]], [b[0], GT+H, b[1]], 0.025, galv, 5);
    for(let i=0;i<n;i++){
      const t0 = i/n, t1 = (i+1)/n, mx = a[0]+(b[0]-a[0])*(t0+t1)/2, mz = a[1]+(b[1]-a[1])*(t0+t1)/2;
      const p = BX(L/n-0.06, H-0.12, 0.012, mesh, mx, GT+H/2+0.04, mz, 0); p.rotation.y = -Math.atan2(b[1]-a[1], b[0]-a[0]);
    }
  }
  smallFence([-9.4, -14.6], [-9.4, -12.2], 2.0);
  smallFence([-9.4, -9.3], [-9.4, -7.0], 2.0);
  smallFence([-19.6, -7.0], [-9.4, -7.0], 2.0);
  for(const z of [-12.1, -9.4]) CY(0.06, 2.2, galv, -9.4, GT, z, 8);
  for(const [x,z] of [[-12.2,-7.4],[-19.2,-7.4],[-12.2,-14.2]]) BB(0.25, 1.0, 0.25, lineY, x, YT, z, 0.03);

  // ================= SATELLITE DISH ROW =================
  for(const [z, R] of [[-3.0, 1.25], [0.0, 1.55], [3.05, 1.55], [6.0, 1.2]]){
    const x = 8.0;
    BB(2.7, 0.22, 2.7, concrete, x, GT-0.02, z, 0.03);
    const ph = 0.6 + R*0.75;
    CY(0.22, 0.3, steel, x, GT+0.2, z, 10);
    CY(0.14, ph, grey, x, GT+0.2, z, 10);
    BB(0.55, 0.4, 0.5, offW, x, GT+0.2+ph, z, 0.03);
    const el = 0.62, dir = [Math.cos(el), Math.sin(el), 0];
    rod([x, GT+0.4+ph, z], [x+dir[0]*0.35, GT+0.4+ph+dir[1]*0.35, z], 0.08, grey, 8);
    dish(x+dir[0]*0.55, GT+0.4+ph+dir[1]*0.55, z, dir, R, R*0.85, dishM);
    BX(0.3, 0.4, 0.2, grey, x-0.3, GT+0.2+ph*0.5, z, 0.02);
  }

  // ================= CAR PARK: government sedans =================
  const chrome = M(0xb5b9bb, {roughness:0.4});
  function car(x, z, colHex, suv){
    const col = paint(colHex), g = group(x, AT, z);
    const L = suv ? 5.0 : 4.85, hb = suv ? 0.42 : 0.34, hh = suv ? 0.78 : 0.62, ch = suv ? 0.62 : 0.46;
    for(const sx of [-1.45, 1.45]) for(const sz of [-0.8, 0.8]){
      CZ(suv?0.38:0.33, 0.22, rubber, sx, suv?0.38:0.33, sz, 12, g);
      CZ(0.19, 0.24, chrome, sx, suv?0.38:0.33, sz, 10, g);
    }
    BB(L, hh, 1.84, col, 0, hb, 0, 0.14, g);
    const yb = hb + hh;
    const cb = suv ? [[-2.3,-0.86],[1.0,-0.86],[1.0,0.86],[-2.3,0.86]] : [[-1.35,-0.86],[1.05,-0.86],[1.05,0.86],[-1.35,0.86]];
    const ct = suv ? [[-2.2,-0.74],[0.55,-0.74],[0.55,0.74],[-2.2,0.74]] : [[-0.85,-0.68],[0.45,-0.68],[0.45,0.68],[-0.85,0.68]];
    frustum(cb, ct, yb, yb+ch, glass, g);
    BB(ct[1][0]-ct[0][0]+0.04, 0.06, 1.5, col, (ct[1][0]+ct[0][0])/2, yb+ch-0.02, 0, 0.02, g);
    for(const s of [-1,1]) BX(0.1, ch*0.9, 0.05, col, suv?-0.6:-0.2, yb+ch*0.45, s*(0.79+ (suv?0.04:0.04)), 0.01, g);  // B-pillars
    for(const s of [-1,1]){
      BX(0.05, 0.12, 0.36, lamp, L/2+0.01, yb-0.22, s*0.6, 0.01, g);
      BX(0.05, 0.14, 0.36, red, -L/2-0.01, yb-0.2, s*0.6, 0.01, g);
      BX(0.14, 0.1, 0.2, col, 0.75, yb+0.05, s*1.0, 0.02, g);              // mirrors
      for(const dx of [-0.6, 0.5]) BX(0.16, 0.04, 0.03, chrome, dx, yb-0.15, s*0.93, 0.005, g);
    }
    BX(0.05, 0.16, 0.7, blackM, L/2+0.01, yb-0.36, 0, 0.01, g);              // grille
    for(const s of [-1,1]) BX(0.2, 0.18, 1.82, blackM, s*(L/2-0.05), hb+0.08, 0, 0.04, g);   // bumpers
    for(const s of [-1,1]) BX(0.02, 0.14, 0.32, lineW, s*(L/2+0.07), hb+0.22, 0, 0.005, g);  // plates
    return g;
  }
  car(17.0, -12.9, 0x1c1e21, false);
  car(17.0, -10.1, 0x1c1e21, true);
  car(17.0, -7.3, 0xe7e7e3, false);
  car(17.0, -4.5, 0x1c1e21, false);
  car(17.0, -1.7, 0x2b3036, false);

  // ================= GATE: guard booth, barrier arm, wedge barrier =================
  {
    const gx = 16.8, gz = 9.0, IT = GT+0.2;
    BB(2.8, 0.2, 3.2, concrete, gx, GT, gz, 0.04);
    BB(2.9, 0.06, 3.3, lineY, gx, GT, gz, 0.01);
    BB(2.4, 1.0, 2.4, white, gx, IT, gz, 0.04);
    BB(2.32, 1.1, 2.32, glass, gx, IT+1.0, gz, 0.01);
    for(const sx of [-1,1]) for(const sz of [-1,1]) BB(0.12, 1.1, 0.12, frameM, gx+sx*1.16, IT+1.0, gz+sz*1.16, 0.01);
    for(const s of [-1,1]){ BB(0.06, 1.1, 0.08, frameM, gx+s*1.17, IT+1.0, gz, 0.005); BB(0.08, 1.1, 0.06, frameM, gx, IT+1.0, gz+s*1.17, 0.005); }
    BB(2.5, 0.08, 2.5, silver, gx, IT+0.98, gz, 0.01);
    BB(3.1, 0.25, 3.1, white, gx, IT+2.1, gz, 0.04);
    for(const s of [-1,1]){ BX(3.12, 0.16, 0.05, team, gx, IT+2.22, gz+s*1.55, 0.01); BX(0.05, 0.16, 3.12, team, gx+s*1.55, IT+2.22, gz, 0.01); }
    BX(0.9, 2.0, 0.06, team, gx-0.5, IT+1.0, gz-1.23, 0.01);
    BX(0.06, 0.04, 0.16, steel, gx-0.15, IT+1.0, gz-1.28, 0.005);
    BX(0.7, 0.55, 0.5, offW, gx+1.45, IT+1.6, gz+0.4, 0.03);               // wall AC
    BB(0.8, 0.12, 0.25, red, gx, IT+2.35, gz, 0.02);                       // light bar
    CY(0.05, 0.6, galv, gx+1.2, IT+2.35, gz+1.2, 6);
    for(const sx of [-1,1]) for(const sz of [-1,1]) BB(0.22, 1.0, 0.22, lineY, gx+sx*1.25, IT, gz+sz*1.45, 0.03);
    // barrier arm across the entrance lane
    BB(0.45, 1.0, 0.45, lineY, 16.0, IT, 7.75, 0.03);
    CZ(0.07, 0.3, steel, 16.0, IT+0.85, 7.4, 8);
    BX(0.08, 0.1, 7.0, lineW, 16.0, IT+0.85, 3.95, 0.01);
    for(let i=0;i<6;i++) BX(0.1, 0.12, 0.55, team, 16.0, IT+0.85, 6.9 - i*1.15, 0.01);
    CY(0.05, IT+0.79-GT, lineY, 16.0, GT, 0.6, 8);
    BX(0.12, 0.06, 0.2, lineY, 16.0, IT+0.79, 0.6, 0.01);
    // blank sign and stop sign
    CY(0.04, 2.2, galv, 15.0, GT, 0.6, 6);
    BX(0.04, 0.8, 0.6, offW, 15.04, GT+1.8, 0.6, 0.01);
    BX(0.045, 0.12, 0.5, team, 15.05, GT+2.05, 0.6, 0.005);
    { const o = add(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 8), red, 15.04, GT+1.15, 0.6); o.rotation.z = PI/2; }
    // wedge crash barrier set in the lane
    BB(1.5, 0.05, 5.8, steel, 18.8, AT-0.02, 4.0, 0.01);
    BB(1.2, 0.05, 5.4, dgrey, 18.8, AT+0.03, 4.0, 0.01);
    for(let i=0;i<6;i++) BX(0.3, 0.015, 0.5, lineY, 18.8, AT+0.085, 1.75 + i*0.9, 0.0);
    for(const s of [-1,1]) BB(1.0, 0.6, 0.5, lineY, 18.8, GT, 4.0 + s*3.25, 0.03);
  }
  // parked-open sliding gate leaves
  function gateLeaf(x){
    const z0 = 7.9, z1 = 14.0, H = 2.3;
    for(const y of [GT+0.25, GT+H]) rod([x, y, z0], [x, y, z1], 0.05, galv, 6);
    for(let i=0;i<=4;i++){ const z = z0 + (z1-z0)*i/4; rod([x, GT+0.25, z], [x, GT+H, z], 0.04, galv, 6); }
    rod([x, GT+0.25, z0], [x, GT+H, z1], 0.03, galv, 5);
    const p = BX(0.012, H-0.3, z1-z0-0.05, mesh, x, GT+0.25+(H-0.25)/2, (z0+z1)/2, 0);
    for(const z of [z0+0.4, z1-0.4]) CZ(0.12, 0.06, steel, x, GT+0.12, z, 10);
    rod([x, GT+0.12, z0+0.4], [x, GT+0.25, z0+0.4], 0.03, steel, 4);
    rod([x, GT+0.12, z1-0.4], [x, GT+0.25, z1-0.4], 0.03, steel, 4);
  }
  gateLeaf(21.05); gateLeaf(19.75);

  // ================= DOUBLE SECURITY FENCE =================
  function fenceRun(a, b, H, out, razor){
    const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx, dz), n = Math.ceil(L/2.5), ang = Math.atan2(dz, dx);
    const ux = dx/L, uz = dz/L;
    for(let i=0;i<=n;i++){
      const t = i/n, px = a[0]+dx*t, pz = a[1]+dz*t, end = (i===0 || i===n);
      CY(end?0.075:0.045, H + (razor?0:0.05), galv, px, GT-0.02, pz, end?8:6);
      if(!razor) rod([px, GT+H-0.05, pz], [px+out[0]*0.42, GT+H+0.38, pz+out[1]*0.42], 0.025, galv, 4);
    }
    rod([a[0], GT+H, a[1]], [b[0], GT+H, b[1]], 0.03, galv, 5);
    rod([a[0], GT+0.12, a[1]], [b[0], GT+0.12, b[1]], 0.012, galv, 4);
    for(let i=0;i<n;i++){
      const mx = a[0]+dx*(i+0.5)/n, mz = a[1]+dz*(i+0.5)/n;
      const p = BX(L/n-0.08, H-0.1, 0.012, mesh, mx, GT+H/2+0.03, mz, 0); p.rotation.y = -ang;
    }
    if(!razor){
      const coil = new THREE.TorusGeometry(0.24, 0.012, 3, 10), m = Math.floor(L/0.42);
      for(let i=0;i<m;i++){
        const t = (i+0.5)/m, o = add(coil, galv, a[0]+dx*t+out[0]*0.24, GT+H+0.27, a[1]+dz*t+out[1]*0.24);
        o.rotation.y = -ang + PI/2; o.rotation.x = (i%2 ? 0.25 : -0.25);
      }
      for(const k of [0.35, 0.7, 1.0]) rod([a[0]+out[0]*0.42*k, GT+H-0.05+0.43*k, a[1]+out[1]*0.42*k], [b[0]+out[0]*0.42*k, GT+H-0.05+0.43*k, b[1]+out[1]*0.42*k], 0.01, steel, 3);
    } else {
      const coil = new THREE.TorusGeometry(0.3, 0.013, 3, 10);
      const m = Math.floor(L/0.42);
      for(let i=0;i<m;i++){
        const t = (i+0.5)/m, o = add(coil, galv, a[0]+dx*t, GT+H+0.3, a[1]+dz*t);
        o.rotation.y = -ang + PI/2; o.rotation.x = (i%2 ? 0.25 : -0.25);
      }
    }
  }
  for(const [F, H, razor] of [[21.4, 2.5, false], [20.1, 2.5, true]]){
    const Fz = F - 5.0;
    fenceRun([F, -Fz], [F, 0.4], H, [1,0], razor);
    fenceRun([F, 7.6], [F, Fz], H, [1,0], razor);
    fenceRun([F, Fz], [-F, Fz], H, [0,1], razor);
    fenceRun([-F, Fz], [-F, -Fz], H, [-1,0], razor);
    fenceRun([-F, -Fz], [F, -Fz], H, [0,-1], razor);
  }
  // fence warning signs (blank) on the outer fence
  for(const z of [-10, -4, 11]) BX(0.03, 0.4, 0.6, offW, 21.44, GT+1.3, z, 0.005);
  for(const x of [-14, -4, 6, 14]) for(const s of [-1,1]) BX(0.6, 0.4, 0.03, offW, x, GT+1.3, s*16.44, 0.005);

  // ================= CAMERAS, LIGHTS =================
  function camHead(x, y, z, yaw){
    const g = group(x, y, z); g.rotation.y = -yaw;
    BX(0.42, 0.17, 0.17, offW, 0.21, 0, 0, 0.02, g);
    BX(0.5, 0.03, 0.22, offW, 0.2, 0.11, 0, 0.005, g);
    BX(0.03, 0.1, 0.1, blackM, 0.43, 0, 0, 0.005, g);
    return g;
  }
  function camPole(x, z, h, yaw){
    BB(0.5, 0.25, 0.5, concrete, x, GT-0.02, z, 0.03);
    CY(0.08, h, galv, x, GT+0.2, z, 8, 0.11);
    const ex = x + Math.cos(yaw)*0.55, ez = z + Math.sin(yaw)*0.55, y = GT+0.2+h-0.15;
    rod([x, y, z], [ex, y, ez], 0.035, galv, 5);
    camHead(ex, y-0.12, ez, yaw);
    BX(0.4, 0.5, 0.2, grey, x, GT+1.4, z + (Math.abs(Math.sin(yaw))>0.5? 0 : 0.14), 0.02);
    const dx2 = x - Math.cos(yaw)*0.45, dz2 = z - Math.sin(yaw)*0.45;
    rod([x, y-0.5, z], [dx2, y-0.5, dz2], 0.03, galv, 5);
    add(new THREE.SphereGeometry(0.16, 10, 6, 0, PI*2, PI/2, PI/2), blackM, dx2, y-0.53, dz2);
  }
  camPole(19.4, -14.45, 6.0, Math.atan2(14.5, -19.5));
  camPole(19.4, 14.5, 6.0, Math.atan2(-14.6, -19.5));
  camPole(-19.4, 14.5, 6.0, Math.atan2(-14.6, 19.5));
  camPole(-19.55, -14.55, 6.0, Math.atan2(14.55, 19.55));
  camPole(19.5, 0.3, 5.0, PI);
  camPole(19.3, 7.75, 5.0, 0);
  camPole(-19.6, 0.0, 6.0, 0);
  // wall-mounted cameras on lab corners
  for(const [x, z, yaw] of [[LX1, LZ0, -0.6], [LX1, LZ1, 0.6], [LX0, LZ0, PI+0.6], [LX0, LZ1, PI-0.6]]){
    const sx = Math.sign(Math.cos(yaw)), sz = Math.sign(Math.sin(yaw));
    BX(0.2, 0.3, 0.2, grey, x + sx*0.1, 7.2, z + sz*0.1, 0.02);
    rod([x + sx*0.1, 7.2, z + sz*0.1], [x + sx*0.45, 7.2, z + sz*0.45], 0.03, galv, 5);
    camHead(x + sx*0.45, 7.08, z + sz*0.45, yaw);
  }
  function lampPole(x, z, h, yaw){
    BB(0.45, 0.35, 0.45, concrete, x, GT-0.02, z, 0.03);
    CY(0.06, h, dgrey, x, GT+0.3, z, 8, 0.09);
    const ex = x + Math.cos(yaw)*0.9, ez = z + Math.sin(yaw)*0.9, y = GT+0.3+h-0.1;
    rod([x, y, z], [ex, y, ez], 0.04, dgrey, 5);
    const hd = BX(0.7, 0.14, 0.38, dgrey, ex + Math.cos(yaw)*0.3, y-0.02, ez + Math.sin(yaw)*0.3, 0.03); hd.rotation.y = -yaw;
    const ln = BX(0.6, 0.03, 0.3, lamp, ex + Math.cos(yaw)*0.3, y-0.1, ez + Math.sin(yaw)*0.3, 0.005); ln.rotation.y = -yaw;
  }
  lampPole(19.7, -8.7, 6.5, PI);
  lampPole(19.7, -3.1, 6.5, PI);
  lampPole(5.0, 7.2, 6.5, PI/2);
  lampPole(-9.0, 7.2, 6.5, PI/2);
  lampPole(14.2, 10.4, 6.5, -PI/2);

  // perimeter floodlight poles inside the inner fence
  function flood(x, z, yaw){
    BB(0.35, 0.2, 0.35, concrete, x, GT-0.02, z, 0.02);
    CY(0.06, 5.2, galv, x, GT+0.15, z, 6);
    const cx = Math.cos(yaw), cz = Math.sin(yaw);
    rod([x - cz*0.4, GT+5.2, z + cx*0.4], [x + cz*0.4, GT+5.2, z - cx*0.4], 0.03, galv, 4);
    for(const d of [-0.35, 0.35]){ const h = BX(0.22, 0.2, 0.3, dgrey, x - cz*d + cx*0.08, GT+5.1, z + cx*d + cz*0.08, 0.02); h.rotation.y = -yaw; const l = BX(0.03, 0.15, 0.24, lamp, x - cz*d + cx*0.2, GT+5.1, z + cx*d + cz*0.2, 0.003); l.rotation.y = -yaw; }
  }
  for(const x of [-16.5, -8.0, 0.0, 8.0, 16.0]) flood(x, -14.75, PI/2);
  for(const x of [-6.5, 7.0, 16.6]) flood(x, 14.75, -PI/2);
  for(const z of [-4.0, 8.0]) flood(-19.75, z, 0);
  // fire hydrants
  const hyd = paint(0xc8a226);
  for(const [x,z] of [[6.3, 7.3], [-8.2, 7.3], [14.9, 0.7]]){
    CY(0.15, 0.08, hyd, x, GT, z, 8);
    CY(0.12, 0.55, hyd, x, GT+0.08, z, 8);
    CY(0.14, 0.12, red, x, GT+0.63, z, 8);
    CY(0.04, 0.08, hyd, x, GT+0.75, z, 6);
    CZ(0.05, 0.36, hyd, x, GT+0.45, z, 6);
    CX(0.06, 0.2, hyd, x+0.12, GT+0.42, z, 6);
  }
  // reserved-stall sign posts
  for(let k=0;k<5;k++){ const z = -12.9 + 2.8*k; CY(0.03, 1.9, galv, 19.75, GT, z, 5); BX(0.02, 0.45, 0.32, offW, 19.72, GT+1.65, z, 0.003); BX(0.022, 0.1, 0.3, team, 19.71, GT+1.78, z, 0.002); }
  // speed hump on the entrance road
  BB(0.7, 0.07, 5.8, asphalt, 13.4, AT-0.02, 4.0, 0.03);
  for(let i=0;i<5;i++) BB(0.5, 0.012, 0.5, lineY, 13.4, AT+0.05, 1.8 + i*1.1, 0);
  // picnic table on the lawn
  { const wood = M(0x7a6248); BB(1.8, 0.06, 0.8, wood, 5.0, 0.72, 2.5, 0.01);
    for(const s of [-1,1]) BB(1.8, 0.05, 0.3, wood, 5.0, 0.44, 2.5+s*0.6, 0.01);
    for(const dx of [-0.7, 0.7]) for(const s of [-1,1]) rod([5.0+dx, GT, 2.5+s*0.75], [5.0+dx, 0.73, 2.5], 0.03, dgrey, 4); }
  // cable trench covers from the dish row
  for(let i=0;i<10;i++) BB(0.5, 0.05, 0.9, conc2, 6.3, GT, -3.4 + i*1.0, 0.01);
  // ================= FLAG, SIGN, SITE FURNITURE, PLANTING =================
  BB(0.8, 0.12, 0.8, conc2, 11.45, 0.22, -3.6, 0.02);
  CY(0.05, 11.5, galv, 11.45, 0.3, -3.6, 8, 0.09);
  add(new THREE.SphereGeometry(0.11, 8, 6), lineY, 11.45, 11.85, -3.6);
  BX(0.03, 1.1, 1.8, team, 11.45, 11.1, -3.6-0.92, 0.0);
  BX(0.035, 0.14, 1.82, lineW, 11.45, 11.1, -3.6-0.92, 0.0);
  // monument sign
  BB(0.7, 0.35, 2.7, conc2, 11.0, GT, -1.2, 0.03);
  BB(0.35, 1.05, 2.4, offW, 11.0, GT+0.35, -1.2, 0.03);
  BX(0.04, 0.25, 2.2, team, 11.19, GT+1.18, -1.2, 0.005);
  for(const [w, y] of [[1.8, 0.85], [1.2, 0.62]]) BX(0.03, 0.1, w, dgrey, 11.19, GT+y, -1.2, 0.005);
  // bench and trash bin at the lobby
  BB(0.4, 0.06, 1.6, M(0x6b5b45), 11.2, 0.62, -12.9, 0.01);
  for(const dz of [-0.65, 0.65]) BB(0.4, 0.4, 0.06, dgrey, 11.2, 0.22, -12.9+dz, 0.01);
  CY(0.22, 0.85, dgrey, 11.2, 0.22, -11.75, 10);
  CY(0.24, 0.06, steel, 11.2, 1.07, -11.75, 10);
  // trees
  function tree(x, z, s){
    CY(0.12*s, 1.6*s, trunk, x, GT, z, 6);
    const f1 = add(new THREE.DodecahedronGeometry(1.2*s, 0), leaf, x, GT+2.4*s, z);
    const f2 = add(new THREE.DodecahedronGeometry(0.85*s, 0), leaf2, x+0.45*s, GT+3.2*s, z-0.3*s);
    const f3 = add(new THREE.DodecahedronGeometry(0.75*s, 0), leaf, x-0.4*s, GT+3.0*s, z+0.4*s);
    f1.rotation.y = x; f2.rotation.y = z;
  }
  tree(10.9, 2.3, 1.0); tree(10.9, 5.8, 0.9); tree(16.1, 13.0, 1.1); tree(18.6, 12.2, 0.85); tree(-8.6, -5.6, 0.9); tree(-9.5, 4.6, 0.8); tree(-11.6, 6.6, 0.75);
  function shrub(x, z, r, m){ add(new THREE.DodecahedronGeometry(r, 0), m || leaf2, x, GT+r*0.55, z).scale.y = 0.7; }
  for(const [x,z,r] of [[10.4,-2.4,0.4],[10.4,0.0,0.45],[11.7,0.2,0.35],[4.4,-4.6,0.4],[5.3,-4.55,0.35],[9.9,-4.6,0.4],[-12.2,11.9,0.4],[15.2,11.6,0.4],[-8.3,-3.2,0.4],[-7.6,-6.8,0.35],[-6.7,-3.7,0.35],[-10.2,2.0,0.4],[-12.4,-6.5,0.35]])
    shrub(x, z, r, (x*3+z)%2>0 ? leaf : leaf2);
}});
