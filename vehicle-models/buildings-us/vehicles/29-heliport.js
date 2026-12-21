// Helipad — US Army aviation forward operating site (two pads, clamshell hangar, flight ops, FARP fuel point, ammo pad)
registerVehicle({ id:'heliport', name:'Helipad', nation:'United States', role:'Builds and rearms helicopters', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, root = K.root;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z), UP = V3(0,1,0);

  // ---------- materials ----------
  const gravel   = paint(0x9a9282);
  const concrete = paint(0xbdb8ab);
  const concD    = paint(0xa9a497);
  const asphalt  = paint(0x3d3e3f);
  const white    = M(0xecebe4);
  const yellow   = M(0xd8ad2c);
  const joint    = M(0x6e6a62);
  const hescoF   = paint(0xc4b083);
  const dirt     = paint(0x7a664a);
  const earth    = paint(0x8d7656);
  const wire     = M(0x8a8f8e, {roughness:0.55});
  const galv     = M(0xa3a8a8, {roughness:0.5});
  const fabric   = M(0xa4aaa8, {transparent:true, opacity:0.2, side:THREE.DoubleSide, depthWrite:false});
  const tent     = paint(0xbcae88);
  const tentD    = paint(0xa89a74);
  const frameM   = paint(0x7d8283);
  const stucco   = paint(0xcbbd9a);
  const trim     = paint(0x6a5a45);
  const roofM    = paint(0x8e8f8a);
  const bronze   = M(0x3b3328);
  const od       = paint(0x4b5532);     // army green 383
  const odD      = paint(0x3c4429);
  const rubber   = mats.rubber, steel = mats.steel, dark = mats.dark, glass = mats.glass, team = mats.team;
  const red      = M(0xb3261e), orange = M(0xe8641c), blk = M(0x1e1f1e);
  const liner    = paint(0x2f3a2c);
  const bladder  = paint(0x2b2e28);
  const toolRed  = M(0xa8231d, {roughness:0.6});
  const lensG    = M(0x52e07a, {emissive:new THREE.Color(0x1d7a35)});
  const lensA    = M(0xffc44a, {emissive:new THREE.Color(0x7a5410)});
  const lensR    = M(0xff4a3a, {emissive:new THREE.Color(0x7a1a10)});
  const lampM    = M(0xfff6dc, {emissive:new THREE.Color(0x6a6450)});
  const wood     = paint(0x9b7a52);
  const sandbag  = paint(0xb3a079);
  const crateM   = paint(0x56603a);
  const plastic  = M(0x2f6b3f);
  const signW    = M(0xf2f0e8);
  const brassM   = mats.brass;
  const sockO    = M(0xe8641c, {side:THREE.DoubleSide}), sockW = M(0xf2f0e8, {side:THREE.DoubleSide});

  // ---------- helpers ----------
  const bx = (w,h,d,mat,x,y,z,p=root,bev=0.02) => add(box(w,h,d,bev), mat, x, y+h/2, z, p);           // y = bottom
  const cy = (rt,rb,h,mat,x,y,z,p=root,seg=12) => add(cyl(rt,rb,h,seg), mat, x, y+h/2, z, p);         // vertical, y = bottom
  const cz = (r,len,mat,x,y,z,p=root,seg=12) => { const m = add(cyl(r,r,len,seg), mat, x, y, z, p); m.rotation.x = PI/2; return m; };
  const cx = (r,len,mat,x,y,z,p=root,seg=12) => { const m = add(cyl(r,r,len,seg), mat, x, y, z, p); m.rotation.z = PI/2; return m; };
  const G  = (x,y,z,ry=0,p=root) => { const g = group(x,y,z,p); g.rotation.y = ry; return g; };
  const rod = (a,b,r,mat,p=root,seg=6) => {
    const v = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = v.length();
    const m = add(cyl(r,r,L,seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    m.quaternion.setFromUnitVectors(UP, v.normalize()); return m;
  };
  const beam = (a,b,s,mat,p=root,s2) => {
    const v = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = v.length();
    const m = add(new THREE.BoxGeometry(s, L, s2||s), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p);
    m.quaternion.setFromUnitVectors(UP, v.normalize()); return m;
  };
  const wheel = (p, x, z, r, w, side, hubMat=odD) => {      // axis along z, sits on y=0 of p
    cz(r, w, rubber, x, r, z, p, 16);
    cz(r*0.58, w+0.03, hubMat, x, r, z, p, 10);
    cz(r*0.2, w+0.08, dark, x, r, z + side*0.0, p, 8);
  };
  const GY = 0.1;   // top of the gravel lot

  // =====================================================================
  // LOT
  // =====================================================================
  bx(36, GY, 36, gravel, 0, 0, 0, root, 0.03);
  // central concrete apron (lane) from the hangar to the pads
  bx(30.4, 0.06, 10, concrete, -1, GY, 0, root, 0.01);
  // apron expansion joints
  for(let x=-15; x<=13; x+=4) bx(0.04, 0.01, 9.9, joint, x, GY+0.06, 0, root, 0);
  bx(30.2, 0.01, 0.04, joint, -1, GY+0.06, -2.5, root, 0); bx(30.2, 0.01, 0.04, joint, -1, GY+0.06, 2.5, root, 0);
  // yellow taxi centreline (dashed) and lead-ins to each pad
  for(let x=-14.5; x<=12; x+=2.5) bx(1.4, 0.012, 0.16, yellow, x, GY+0.06, 0, root, 0);
  // white lane edge lines
  bx(30.2, 0.012, 0.12, white, -1, GY+0.06, -4.85, root, 0); bx(30.2, 0.012, 0.12, white, -1, GY+0.06, 4.85, root, 0);
  // gate road (asphalt) through the front fence
  bx(4.2, 0.05, 6.4, asphalt, 15.9, GY, 0, root, 0.01);
  bx(0.25, 0.012, 6.2, white, 17.0, GY+0.05, 0, root, 0);   // stop bar
  for(const x of [14.6, 16.0]) bx(0.8, 0.012, 0.14, yellow, x, GY+0.05, 0, root, 0);

  // =====================================================================
  // HELIPADS (two 9 m concrete pads, H marking, edge lights, tie-downs)
  // =====================================================================
  function helipad(px, pz, num){
    const g = G(px, GY, pz);
    bx(9, 0.15, 9, concrete, 0, 0, 0, g, 0.05);
    const T = 0.15;
    // joints
    bx(8.9, 0.008, 0.04, joint, 0, T, 0, g, 0); bx(0.04, 0.008, 8.9, joint, 0, T, 0, g, 0);
    // white border
    bx(8.4, 0.012, 0.3, white, 0, T, -4.05, g, 0); bx(8.4, 0.012, 0.3, white, 0, T, 4.05, g, 0);
    bx(0.3, 0.012, 7.8, white, -4.05, T, 0, g, 0); bx(0.3, 0.012, 7.8, white, 4.05, T, 0, g, 0);
    // H
    bx(4.0, 0.02, 0.7, white, 0, T, -1.3, g, 0); bx(4.0, 0.02, 0.7, white, 0, T, 1.3, g, 0);
    bx(0.7, 0.02, 1.9, white, 0, T, 0, g, 0);
    // team corner marks
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      bx(1.4, 0.016, 0.3, team, sx*3.0, T, sz*3.55, g, 0);
      bx(0.3, 0.016, 1.1, team, sx*3.55, T, sz*3.15, g, 0);
    }
    // pad number (white blocks forming a simple numeral bar)
    for(let i=0;i<num;i++) bx(0.9, 0.016, 0.22, white, -3.0, T, -0.3 + i*0.4 - (num-1)*0.2 + 0.3, g, 0);
    // edge lights: 4 per side
    const lp = [-3.4,-1.7,0,1.7,3.4];
    for(const a of lp){
      for(const [lx,lz] of [[a,-4.37],[a,4.37],[-4.37,a],[4.37,a]]){
        cy(0.08, 0.1, 0.1, steel, lx, T, lz, g, 8);
        cy(0.06, 0.06, 0.08, lensG, lx, T+0.1, lz, g, 8);
      }
    }
    // tie-down rings
    for(const [tx,tz] of [[-2.2,-2.6],[2.2,-2.6],[-2.2,2.6],[2.2,2.6],[0,-3.2],[0,3.2]]){
      cy(0.16, 0.16, 0.012, steel, tx, T, tz, g, 10);
      const r = add(new THREE.TorusGeometry(0.1, 0.02, 5, 10), galv, tx, T+0.012, tz, g); r.rotation.x = PI/2;
    }
    return g;
  }
  helipad(9.5, -9.5, 1);
  helipad(9.5, 9.5, 2);

  // =====================================================================
  // PERIMETER FENCE (chain-link with barbed-wire outriggers) + gate
  // =====================================================================
  const FH = 2.4;
  function fenceRun(a, b, out){   // a,b = [x,z]; out = outward unit [x,z]
    const dx = b[0]-a[0], dz = b[1]-a[1], L = Math.hypot(dx,dz), n = Math.max(1, Math.round(L/2.0));
    for(let i=0;i<=n;i++){
      const t = i/n, x = a[0]+dx*t, z = a[1]+dz*t, end = (i===0||i===n);
      cy(end?0.05:0.035, end?0.05:0.035, FH, galv, x, GY, z, root, 8);
      cy(end?0.06:0.045, end?0.06:0.045, 0.05, galv, x, GY+FH, z, root, 8);
      cy(0.08, 0.08, 0.06, concD, x, GY, z, root, 8);   // footing
      rod([x, GY+FH-0.05, z], [x+out[0]*0.45, GY+FH+0.4, z+out[1]*0.45], 0.018, galv);
    }
    rod([a[0], GY+FH-0.08, a[1]], [b[0], GY+FH-0.08, b[1]], 0.025, galv);   // top rail
    rod([a[0], GY+0.1, a[1]], [b[0], GY+0.1, b[1]], 0.01, galv);           // tension wire
    for(const k of [0.15, 0.29, 0.43]) rod([a[0]+out[0]*k*0.9, GY+FH+k*0.85, a[1]+out[1]*k*0.9], [b[0]+out[0]*k*0.9, GY+FH+k*0.85, b[1]+out[1]*k*0.9], 0.008, wire, root, 4);
    // fabric (translucent)
    const f = add(new THREE.BoxGeometry(Math.abs(dx)+0.01, FH-0.1, Math.abs(dz)+0.01), fabric, (a[0]+b[0])/2, GY+0.05+(FH-0.1)/2, (a[1]+b[1])/2);
    f.castShadow = false;
  }
  const FL = 17.6;
  fenceRun([-FL,-FL], [-FL, FL], [-1,0]);
  fenceRun([-FL,-FL], [FL,-FL], [0,-1]);
  fenceRun([-FL, FL], [FL, FL], [0,1]);
  fenceRun([FL,-FL], [FL,-3.3], [1,0]);
  fenceRun([FL, 3.3], [FL, FL], [1,0]);
  // gate leaves, swung open inward
  for(const s of [-1,1]){
    const g = G(FL-0.18, GY, s*3.3, s*PI/2);
    // leaf runs along local -x... from hinge
    const L = 3.1;
    rod([0,0.08,0], [0, FH-0.1, 0], 0.03, galv, g);
    rod([-L,0.08,0], [-L, FH-0.1, 0], 0.03, galv, g);
    rod([0,FH-0.15,0], [-L,FH-0.15,0], 0.03, galv, g);
    rod([0,0.2,0], [-L,0.2,0], 0.03, galv, g);
    rod([0,1.2,0], [-L,1.2,0], 0.02, galv, g);
    rod([0,0.2,0], [-L,FH-0.15,0], 0.015, galv, g);
    const fb = add(new THREE.BoxGeometry(L, FH-0.35, 0.01), fabric, -L/2, 0.2+(FH-0.35)/2, 0, g); fb.castShadow = false;
    cy(0.05, 0.05, 0.12, steel, -L, 0, 0, g, 6);   // drop rod / wheel stop
    cz(0.07, 0.05, rubber, -0.1, 0.07, 0, g, 8); cz(0.07, 0.05, rubber, -L+0.1, 0.07, 0, g, 8);
  }

  // =====================================================================
  // HESCO BARRIERS (rear wall, ammo revetment, front blast walls)
  // =====================================================================
  const HU = 1.06, HH = 1.37;
  function hesco(x, z){
    bx(1.0, HH-0.04, 1.0, hescoF, x, GY, z, root, 0.03);
    bx(0.94, 0.05, 0.94, dirt, x, GY+HH-0.06, z, root, 0.01);
    for(const sx of [-1,1]) for(const sz of [-1,1]) bx(0.035, HH, 0.035, wire, x+sx*0.5, GY, z+sz*0.5, root, 0);
    for(const h of [0.45, 0.9]) bx(1.03, 0.025, 1.03, wire, x, GY+h, z, root, 0);
  }
  function hescoRow(x0, z0, dx, dz, n){ for(let i=0;i<n;i++) hesco(x0+dx*i*HU, z0+dz*i*HU); }
  // rear wall along x = -16.85
  const RW = -16.85;
  hescoRow(RW, -16.4, 0, 1, 31);
  // concertina wire on top of the rear wall
  for(let z=-16.6; z<=15.7; z+=0.32){
    const t = add(new THREE.TorusGeometry(0.33, 0.012, 4, 14), wire, RW, GY+HH+0.32, z);
    t.rotation.y = 0.28; t.castShadow = false;
  }
  // front blast walls each side of the gate road
  hescoRow(14.5, -4.2, 1, 0, 2);
  hescoRow(14.5, 4.2, 1, 0, 2);
  for(const z of [-4.2, 4.2]) for(let x=14.1; x<=15.9; x+=0.3){ const t = add(new THREE.TorusGeometry(0.33, 0.012, 4, 14), wire, x, GY+HH+0.32, z); t.rotation.y = PI/2 + 0.28; t.castShadow = false; }

  // =====================================================================
  // CLAMSHELL MAINTENANCE HANGAR (fabric on steel arches, door end open toward the lane)
  // =====================================================================
  const HG = G(-10.3, GY, -10.9);       // local: width along x (11 m), length along z (10 m), open end +z
  bx(11.8, 0.08, 11.4, concD, 0, 0, -0.3+0.6, HG, 0.02);   // hangar floor slab (runs out to the apron)
  const R = 5.5, LEG = 1.0, HL = 10, NB = 6, BAY = HL/NB;
  const arcPts = (r0, r1, a0=0, a1=PI, seg=18, legs=true) => {
    const out = [], inn = [];
    if(legs && a0 === 0){ out.push([-r1, 0]); inn.push([-r0, 0]); }
    for(let i=0;i<=seg;i++){ const a = PI - (a0 + (a1-a0)*i/seg); out.push([Math.cos(a)*r1, LEG + Math.sin(a)*r1]); inn.push([Math.cos(a)*r0, LEG + Math.sin(a)*r0]); }
    if(legs && a1 === PI){ out.push([r1, 0]); inn.push([r0, 0]); }
    return out.concat(inn.reverse());
  };
  const YH = 0.08;   // floor top
  const HGs = G(0, YH, 0, 0, HG);     // shell group sits on the floor
  // arches (ribs)
  for(let i=0;i<=NB;i++){
    const z = -HL/2 + i*BAY;
    const t = (i===NB) ? 0.32 : 0.18;
    extrude(arcPts(R-0.06, R+0.14), t, frameM, z, HGs, 0.02);
    // base plates + ballast blocks at rib feet
    for(const s of [-1,1]){
      bx(0.5, 0.04, 0.5, steel, s*(R+0.04), 0, z, HGs, 0.01);
      bx(0.6, 0.45, 0.6, concrete, s*(R+0.55), 0, z, HGs, 0.03);
      rod([s*(R+0.14), 0.6, z], [s*(R+0.5), 0.45, z], 0.025, steel, HGs);
    }
  }
  // fabric skin per bay, with team bands low on both sides
  for(let i=0;i<NB;i++){
    const z = -HL/2 + (i+0.5)*BAY;
    const d = BAY - 0.14;
    if(i < NB-1) extrude(arcPts(R-0.01, R+0.05), d, tent, z, HGs, 0.01);
    else extrude(arcPts(R-0.01, R+0.05, 0.62, PI-0.62, 10, false), d, tent, z, HGs, 0.01);   // last bay: lower sides rolled up
    if(i === NB-1) continue;
    // team band low on each side
    extrude(arcPts(R+0.05, R+0.08, 0.18, 0.36, 3, false), d-0.2, team, z, HGs, 0.005);
    extrude(arcPts(R+0.05, R+0.08, PI-0.36, PI-0.18, 3, false), d-0.2, team, z, HGs, 0.005);
    // tension straps over the fabric
    extrude(arcPts(R+0.05, R+0.075, 0.05, PI-0.05, 16, false), 0.05, tentD, z, HGs, 0);
  }
  // rolled-up side curtains on the last bay
  for(const s of [-1,1]){
    const a = 0.62, rx = Math.cos(a)*(R+0.05), ry = LEG + Math.sin(a)*(R+0.05);
    cz(0.14, BAY-0.2, tentD, s*rx, ry, HL/2 - BAY/2, HGs, 10);
  }
  // retracted clamshell door sections nested over the front bay
  for(let k=0;k<3;k++){
    const r0 = R + 0.17 + k*0.13, a0 = 0.32 + k*0.16;
    extrude(arcPts(r0, r0+0.07, a0, PI-a0, 14, false), 0.9 - k*0.12, tentD, HL/2 - 0.55 - k*0.18, HGs, 0.01);
  }
  // door drive arms
  for(const s of [-1,1]){
    rod([s*(R+0.14), 1.0, HL/2-0.2], [s*(R+0.45), 2.1, HL/2-0.6], 0.06, steel, HGs);
    cy(0.12, 0.12, 0.5, dark, s*(R+0.25), 0.4, HL/2-0.2, HGs, 8);
  }
  // rear end wall (fabric) with personnel door and vent
  {
    const pts = [];
    for(let i=0;i<=18;i++){ const a = PI - PI*i/18; pts.push([Math.cos(a)*(R+0.02), LEG + Math.sin(a)*(R+0.02)]); }
    pts.unshift([-(R+0.02), 0]); pts.push([R+0.02, 0]);
    extrude(pts, 0.06, tent, -HL/2 - 0.05, HGs, 0.01);
    bx(1.0, 2.1, 0.08, bronze, -2.5, 0, -HL/2 - 0.1, HGs, 0.01);
    bx(0.9, 2.0, 0.04, trim, -2.5, 0, -HL/2 - 0.16, HGs, 0.01);
    bx(1.4, 0.1, 0.5, frameM, -2.5, 2.15, -HL/2 - 0.3, HGs, 0.01);
    bx(1.2, 0.8, 0.12, wire, 2.4, 3.5, -HL/2 - 0.12, HGs, 0.01);
    bx(1.0, 0.6, 0.05, dark, 2.4, 3.6, -HL/2 - 0.2, HGs, 0.01);
    // environmental control unit (A/C) with ducts into the end wall
    bx(1.6, 1.1, 1.1, od, 2.6, 0, -HL/2 - 1.2, HGs, 0.04);
    bx(1.2, 0.7, 0.04, dark, 2.6, 0.25, -HL/2 - 1.77, HGs, 0.01);
    cz(0.22, 0.9, tentD, 2.2, 1.35, -HL/2 - 0.55, HGs, 10);
    cz(0.22, 0.9, tentD, 3.0, 1.35, -HL/2 - 0.55, HGs, 10);
    rod([2.2, 0.9, -HL/2-0.9], [2.2, 1.35, -HL/2-0.9], 0.2, tentD, HGs, 10);
    rod([3.0, 0.9, -HL/2-0.9], [3.0, 1.35, -HL/2-0.9], 0.2, tentD, HGs, 10);
  }
  // side base rails
  for(const s of [-1,1]) bx(0.24, 0.14, HL+0.2, steel, s*R, 0, 0, HGs, 0.01);
  // apex ridge vent + hanging lights from the ribs
  bx(0.5, 0.18, HL-0.4, frameM, 0, LEG+R+0.08, 0, HGs, 0.03);
  for(let i=1;i<NB;i++){
    const z = -HL/2 + i*BAY;
    rod([0, LEG+R-0.06, z], [0, LEG+R-1.3, z], 0.015, dark, HGs);
    const sh = add(cyl(0.12, 0.35, 0.25, 10), frameM, 0, LEG+R-1.42, z, HGs);
    cy(0.28, 0.28, 0.03, lampM, 0, LEG+R-1.58, z, HGs, 10);
  }

  // ----- hangar interior: tool cart, workbench, chests, shelves, blade rack, work stand -----
  const HI = HGs;
  // rolling tool cart (centre-front, by the door)
  {
    const c = G(0.8, 0, 2.6, 0.3, HI);
    bx(1.0, 0.85, 0.55, toolRed, 0, 0.12, 0, c, 0.03);
    for(let k=0;k<4;k++) bx(0.9, 0.012, 0.02, dark, 0, 0.3 + k*0.16, 0.28, c, 0);
    bx(1.04, 0.04, 0.6, dark, 0, 0.97, 0, c, 0.01);
    rod([-0.55, 0.85, -0.2], [-0.55, 0.85, 0.2], 0.018, galv, c);
    rod([-0.5, 0.85, -0.2], [-0.55, 0.85, -0.2], 0.018, galv, c); rod([-0.5, 0.85, 0.2], [-0.55, 0.85, 0.2], 0.018, galv, c);
    for(const [ax,az] of [[-0.42,-0.2],[0.42,-0.2],[-0.42,0.2],[0.42,0.2]]){ cy(0.03,0.03,0.06,steel,ax,0.06,az,c,6); cz(0.05,0.04,rubber,ax,0.05,az,c,8); }
    bx(0.3, 0.06, 0.2, steel, 0.1, 1.01, 0, c, 0.01); bx(0.15, 0.1, 0.08, yellow, -0.25, 1.01, 0.1, c, 0.01);
  }
  // workbench along left wall with vise and pegboard
  {
    const w = G(-4.4, 0, -1.0, PI/2, HI);
    bx(3.0, 0.06, 0.8, wood, 0, 0.86, 0, w, 0.01);
    for(const sx of [-1.4,1.4]) for(const sz of [-0.34,0.34]) bx(0.06, 0.86, 0.06, steel, sx, 0, sz, w, 0);
    bx(2.9, 0.04, 0.7, steel, 0, 0.25, 0, w, 0);
    bx(3.0, 1.0, 0.04, wood, 0, 0.92, -0.38, w, 0.01);
    bx(0.22, 0.16, 0.18, steel, 1.2, 0.92, 0.2, w, 0.02);
    for(let k=0;k<6;k++) bx(0.04, 0.25, 0.03, k%2?dark:toolRed, -1.1+k*0.35, 1.3, -0.34, w, 0);
    bx(0.5, 0.3, 0.35, toolRed, -0.6, 0.92, 0.0, w, 0.02);
    bx(0.3, 0.2, 0.3, od, 0.4, 0.92, 0.05, w, 0.02);
  }
  // roll-away tool chests along the right wall
  for(let k=0;k<3;k++){
    const t = G(4.5, 0, -3.2 + k*1.15, -PI/2, HI);
    bx(1.0, 1.1, 0.55, toolRed, 0, 0.1, 0, t, 0.03);
    for(let d=0; d<5; d++) bx(0.9, 0.012, 0.02, dark, 0, 0.3+d*0.17, 0.28, t, 0);
    bx(1.02, 0.35, 0.57, toolRed, 0, 1.2, 0, t, 0.03);
    bx(0.6, 0.03, 0.02, galv, 0, 1.4, 0.29, t, 0);
    for(const ax of [-0.42,0.42]) for(const az of [-0.2,0.2]) cy(0.05,0.05,0.1,rubber,ax,0,az,t,8);
  }
  // parts shelving at the rear
  for(let k=0;k<2;k++){
    const s = G(-2.6 + k*2.2, 0, -4.4, 0, HI);
    for(const sx of [-0.95,0.95]) for(const sz of [-0.28,0.28]) bx(0.05, 2.0, 0.05, frameM, sx, 0, sz, s, 0);
    for(let h=0; h<4; h++){
      bx(1.95, 0.03, 0.6, frameM, 0, 0.15 + h*0.6, 0, s, 0);
      for(let b=0;b<3;b++) bx(0.5, 0.25, 0.45, b%2 ? plastic : crateM, -0.6 + b*0.6, 0.18 + h*0.6, 0, s, 0.02);
    }
  }
  // spare rotor blade on two trestles (left side)
  {
    for(const z of [-2.0, 2.2]){
      const tr = G(-2.8, 0, z, 0, HI);
      rod([-0.4,0,0],[0,0.75,0],0.03,steel,tr); rod([0.4,0,0],[0,0.75,0],0.03,steel,tr);
      bx(0.5, 0.06, 0.12, rubber, 0, 0.72, 0, tr, 0.01);
    }
    bx(0.55, 0.06, 7.0, od, -2.8, 0.78, 0.1, HI, 0.02);
    bx(0.12, 0.08, 0.6, dark, -2.8, 0.78, -3.6, HI, 0.01);
    bx(0.55, 0.065, 0.3, yellow, -2.8, 0.78, 3.5, HI, 0.01);
  }
  // maintenance work stand (B-4 style) with stair and rails
  {
    const ws = G(2.2, 0, -0.8, 0, HI);
    bx(1.4, 0.06, 1.2, steel, 0, 1.8, 0, ws, 0.01);
    for(const sx of [-0.65,0.65]) for(const sz of [-0.55,0.55]) bx(0.06, 1.8, 0.06, yellow, sx, 0, sz, ws, 0);
    for(const sx of [-0.65,0.65]) for(const sz of [-0.55,0.55]) cy(0.06,0.06,0.08,rubber,sx,0,sz,ws,8);
    bx(1.4, 0.05, 1.2, yellow, 0, 0.3, 0, ws, 0);
    for(const sz of [-0.55,0.55]) { bx(1.4, 0.04, 0.04, yellow, 0, 2.8, sz, ws, 0); bx(0.04, 1.0, 0.04, yellow, -0.65, 1.86, sz, ws, 0); bx(0.04, 1.0, 0.04, yellow, 0.65, 1.86, sz, ws, 0); }
    // steps
    for(let k=0;k<6;k++) bx(0.3, 0.04, 0.9, steel, 0.85 + k*0.26, 1.55 - k*0.3, 0, ws, 0);
    for(const sz of [-0.45,0.45]) beam([0.7, 1.85, sz], [2.35, 0.0, sz], 0.06, yellow, ws);
  }
  // air compressor + oil drums near right side
  {
    const ac = G(3.8, 0, 2.6, 0, HI);
    cx(0.28, 1.2, toolRed, 0, 0.42, 0, ac, 12);
    for(const sx of [-0.45,0.45]) bx(0.08, 0.14, 0.5, steel, sx, 0, 0, ac, 0);
    bx(0.5, 0.35, 0.35, dark, 0.1, 0.7, 0, ac, 0.02);
    cy(0.1,0.1,0.2,steel,-0.35,0.7,0,ac,8);
    for(let k=0;k<3;k++){ cy(0.29,0.29,0.88,k===1?od:blk,4.5-k*0.1,0,4.2 - k*0.62 + 0.0,HI,12); cy(0.06,0.06,0.03,steel,4.5-k*0.1+0.12,0.88,4.2-k*0.62,HI,6); }
  }
  // wall-mounted floodlights on the front frame
  for(const s of [-1,1]){
    const fx = s*Math.cos(0.9)*(R+0.14), fy = LEG + Math.sin(0.9)*(R+0.14);
    bx(0.35, 0.25, 0.25, dark, fx, fy-0.1, HL/2 + 0.25, HGs, 0.02);
    bx(0.3, 0.2, 0.02, lampM, fx, fy-0.08, HL/2 + 0.38, HGs, 0);
  }
  // team sign panel above the open door
  bx(2.4, 0.7, 0.06, team, 0, LEG+R-1.0, HL/2 + 0.19, HGs, 0.01);
  bx(1.8, 0.35, 0.02, signW, 0, LEG+R-0.83, HL/2 + 0.23, HGs, 0);

  // =====================================================================
  // FLIGHT OPERATIONS BUILDING (two storeys + control cab)
  // =====================================================================
  const OPS = G(-12.45, GY, 11.25);
  const OW = 6.6, OD = 9.5, F1 = 0.2, STY = 3.2, ROOF = F1 + 2*STY;
  bx(OW+0.6, F1, OD+0.6, concrete, 0, 0, 0, OPS, 0.03);
  bx(OW, 2*STY, OD, stucco, 0, F1, 0, OPS, 0.03);
  // floor band + base course
  bx(OW+0.08, 0.22, OD+0.08, trim, 0, F1+STY-0.1, 0, OPS, 0.01);
  bx(OW+0.06, 0.4, OD+0.06, concD, 0, F1, 0, OPS, 0.01);
  // roof: parapet, coping, membrane
  bx(OW-0.3, 0.05, OD-0.3, roofM, 0, ROOF, 0, OPS, 0.01);
  for(const s of [-1,1]){
    bx(0.22, 0.55, OD, stucco, s*(OW/2-0.11), ROOF, 0, OPS, 0.01);
    bx(OW-0.44, 0.55, 0.22, stucco, 0, ROOF, s*(OD/2-0.11), OPS, 0.01);
    bx(0.3, 0.06, OD+0.06, trim, s*(OW/2-0.11), ROOF+0.55, 0, OPS, 0.01);
    bx(OW-0.3, 0.06, 0.3, trim, 0, ROOF+0.55, s*(OD/2-0.11), OPS, 0.01);
  }
  // team fascia bands, segmented, along both long sides (faces at x = ±OW/2)
  for(const s of [-1,1]) for(let k=0;k<5;k++) bx(0.04, 0.32, 1.7, team, s*(OW/2+0.02), ROOF+0.1, -3.8 + k*1.9, OPS, 0.005);
  // face groups: local +x = outward normal, local z runs along the face
  const face = (fx, fz, ry) => G(fx, 0, fz, ry, OPS);
  const fPX = face(OW/2, 0, 0), fNX = face(-OW/2, 0, PI), fPZ = face(0, OD/2, -PI/2), fNZ = face(0, -OD/2, PI/2);
  function win(g, u, y, w=1.2, h=1.25){
    bx(0.08, h, w, bronze, 0.03, y, u, g, 0.01);
    bx(0.03, h-0.14, w-0.14, glass, 0.07, y+0.07, u, g, 0);
    bx(0.04, h-0.14, 0.04, bronze, 0.09, y+0.07, u, g, 0);
    bx(0.14, 0.05, w+0.12, concD, 0.07, y-0.05, u, g, 0.01);
  }
  function door(g, u, y, teamCol){
    bx(0.08, 2.2, 1.1, bronze, 0.03, y, u, g, 0.01);
    bx(0.04, 2.05, 0.95, teamCol ? team : trim, 0.07, y, u, g, 0.01);
    bx(0.03, 0.5, 0.35, glass, 0.09, y+1.3, u, g, 0);
    bx(0.06, 0.03, 0.12, galv, 0.1, y+1.0, u+0.35, g, 0);
    bx(0.7, 0.08, 1.6, trim, 0.35, y+2.35, u, g, 0.01);   // canopy
    rod([0.02, y+2.95, u-0.7], [0.68, y+2.43, u-0.7], 0.015, steel, g);
    rod([0.02, y+2.95, u+0.7], [0.68, y+2.43, u+0.7], 0.015, steel, g);
    bx(0.12, 0.16, 0.2, dark, 0.06, y+2.5, u+0.8, g, 0.01); bx(0.02, 0.1, 0.14, lampM, 0.13, y+2.52, u+0.8, g, 0);
  }
  for(const g of [fPX, fNX]) for(const u of [-3.5,-1.2,1.2,3.5]){
    if(!(g === fPX && u === 3.5)) win(g, u, F1+1.0);
    win(g, u, F1+STY+0.9);
  }
  for(const u of [-2.0, 2.0]){ win(fPZ, u, F1+1.0); win(fPZ, u, F1+STY+0.9); }
  win(fNZ, 2.1, F1+1.0, 1.6); win(fNZ, -2.0, F1+STY+0.9, 1.6); win(fNZ, 1.2, F1+STY+0.9, 1.6);
  door(fNZ, -1.6, F1, true);                  // main entrance facing the lane
  door(fPX, 3.6, F1+STY, true);               // upper door off the outside stair
  door(fPZ, 0, F1, false);                    // rear door
  // entrance steps
  bx(1.6, 0.1, 0.8, concrete, -1.6, F1-0.2, -OD/2-0.4 , OPS, 0.01);
  // sign panel by the entrance
  {
    const sg = G(1.2, 0, -OD/2-2.2, 0, OPS);
    for(const sx of [-0.8,0.8]) cy(0.05,0.05,1.4,galv,sx,0,0,sg,8);
    bx(1.9, 0.8, 0.08, team, 0, 1.1, 0, sg, 0.01);
    bx(1.6, 0.5, 0.02, signW, 0, 1.25, -0.05, sg, 0);
  }
  // outside stair on the +x face up to the upper door
  {
    const st = G(OW/2, 0, 0, 0, OPS);
    const sx0 = 0.12, sx1 = 1.22, top = F1+STY, n = 16, rise = top/n, run = 0.27;
    const zTop = 2.85, zBot = zTop - n*run;
    bx(sx1-sx0+0.1, 0.08, 1.6, galv, (sx0+sx1)/2+0.05, top-0.08, 3.65, st, 0.01);     // landing
    for(const [lx,lz] of [[sx1, 2.9],[sx1, 4.4]]) bx(0.1, top-0.08, 0.1, galv, lx, 0, lz, st, 0);
    for(let k=0;k<n;k++) bx(sx1-sx0, 0.04, run+0.02, galv, (sx0+sx1)/2, (k+1)*rise - 0.04, zBot + (k+0.5)*run, st, 0);
    for(const x of [sx0+0.02, sx1]) beam([x, 0.0, zBot], [x, top, zTop], 0.06, galv, st, 0.22);
    // handrail on the outer side + landing rail
    for(let k=0;k<=4;k++){ const t = k/4; bx(0.04, 0.95, 0.04, galv, sx1, t*top, zBot + t*(zTop-zBot), st, 0); }
    rod([sx1, 0.95, zBot], [sx1, top+0.95, zTop], 0.022, galv, st);
    rod([sx1, top+0.95, zTop], [sx1, top+0.95, 4.42], 0.022, galv, st);
    rod([sx1, top+0.45, zTop], [sx1, top+0.45, 4.42], 0.015, galv, st);
    bx(0.04, 0.95, 0.04, galv, sx1, top, 4.42, st, 0);
    rod([0.1, top+0.95, 4.42], [sx1, top+0.95, 4.42], 0.022, galv, st);
    cy(0.16, 0.16, 0.05, concrete, sx1, 0, 2.9, st, 8); cy(0.16, 0.16, 0.05, concrete, sx1, 0, 4.4, st, 8);
  }
  // downspouts at the corners
  for(const [dx,dz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x = dx*(OW/2+0.07), z = dz*(OD/2-0.3);
    bx(0.1, ROOF+0.3, 0.1, trim, x, 0.05, z, OPS, 0.01);
    bx(0.25, 0.12, 0.26, trim, x + dx*0.02, ROOF+0.25, z, OPS, 0.01);
    bx(0.3, 0.08, 0.12, trim, x+dx*0.12, 0.05, z, OPS, 0.01);
  }
  // wall-pack lights
  for(const g of [fPX, fNX]) for(const u of [-2.4, 2.4]){ bx(0.14, 0.2, 0.26, dark, 0.07, F1+2.6, u, g, 0.01); bx(0.02, 0.1, 0.2, lampM, 0.15, F1+2.62, u, g, 0); }
  // mini-split condensers on the -x side? (rear) — on brackets on the +z face
  for(const u of [-1.8, 1.8]){
    bx(0.6, 0.06, 1.0, steel, 0.3, F1+0.75, u, fPZ, 0);
    bx(0.4, 0.65, 0.9, signW, 0.3, F1+0.81, u, fPZ, 0.02);
    cy(0.22, 0.22, 0.02, dark, 0.3, F1+1.46, u, fPZ, 12);
    rod([0.02, F1+1.6, u+0.3], [0.02, F1+2.8, u+0.3], 0.03, signW, fPZ);
    rod([0.12, F1+1.1, u+0.3], [0.02, F1+1.6, u+0.3], 0.03, signW, fPZ);
  }
  // ---- roof: control cab, HVAC, antennas ----
  const RY = ROOF + 0.05;
  const CAB = G(1.35, RY, -2.65, 0, OPS);
  {
    const cw = 3.0, cb = 0.95, ch = 1.5;
    bx(cw, cb, cw, stucco, 0, 0, 0, CAB, 0.02);
    // team band on each side of the cab (tallest element)
    for(const s of [-1,1]){ bx(0.04, 0.34, cw-0.3, team, s*(cw/2+0.02), 0.35, 0, CAB, 0.005); bx(cw-0.3, 0.34, 0.04, team, 0, 0.35, s*(cw/2+0.02), CAB, 0.005); }
    // slanted glazing (frustum, wider at the top)
    const h0 = cb, h1 = cb + ch, a = cw/2 - 0.05, b = cw/2 + 0.12;
    frustum([[-a,-a],[a,-a],[a,a],[-a,a]], [[-b,-b],[b,-b],[b,b],[-b,b]], h0, h1, glass, CAB);
    // mullions
    for(const s of [-1,1]) for(const t of [-1, -0.33, 0.33, 1]){
      beam([s*a, h0, t*a], [s*b, h1, t*b], 0.06, bronze, CAB);
      if(Math.abs(t) < 1) beam([t*a, h0, s*a], [t*b, h1, s*b], 0.06, bronze, CAB);
    }
    bx(cw+0.4, 0.06, cw+0.4, bronze, 0, h0-0.02, 0, CAB, 0.01);
    // roof slab with overhang + equipment
    bx(cw+0.9, 0.22, cw+0.9, trim, 0, h1, 0, CAB, 0.03);
    bx(cw+0.5, 0.06, cw+0.5, roofM, 0, h1+0.22, 0, CAB, 0.01);
    cy(0.04, 0.04, 2.6, galv, 0.9, h1+0.28, 0.9, CAB, 6);
    cy(0.09, 0.09, 0.12, lensR, 0.9, h1+2.88, 0.9, CAB, 8);
    cy(0.12, 0.14, 0.2, dark, -0.9, h1+0.28, -0.9, CAB, 10);
    cy(0.1, 0.1, 0.18, lensA, -0.9, h1+0.48, -0.9, CAB, 10);          // rotating beacon
    cy(0.03, 0.03, 1.5, galv, -1.0, h1+0.28, 0.9, CAB, 6);
    cy(0.015, 0.015, 1.2, galv, 0.9, h1+0.28, -1.0, CAB, 6);
    // wind sensor on the cab roof
    cy(0.03, 0.03, 0.9, galv, 0, h1+0.28, 0, CAB, 6);
    rod([-0.35, h1+1.18, 0], [0.35, h1+1.18, 0], 0.012, galv, CAB);
    for(const s of [-1,1]) cy(0.06, 0.03, 0.1, signW, s*0.35, h1+1.18, 0, CAB, 8);
    // roof access ladder up the cab wall
    for(const s of [-1,1]) bx(0.04, cb+0.1, 0.04, galv, s*0.22-0.6, 0, cw/2+0.25, CAB, 0);
    for(let k=0;k<3;k++) bx(0.46, 0.03, 0.03, galv, -0.6, 0.25+k*0.3, cw/2+0.25, CAB, 0);
    for(const s of [-1,1]) bx(0.04, 0.04, 0.25, galv, s*0.22-0.6, 0.8, cw/2+0.12, CAB, 0);
  }
  // HVAC units
  for(const [hx,hz] of [[-1.5, 1.5],[1.2, 2.6]]){
    const u = G(hx, RY, hz, 0, OPS);
    for(const s of [-1,1]) bx(0.15, 0.15, 1.3, steel, s*0.55, 0, 0, u, 0.01);
    bx(1.4, 0.9, 1.5, signW, 0, 0.15, 0, u, 0.03);
    for(let k=0;k<5;k++) bx(0.03, 0.6, 0.14, steel, 0.71, 0.3, -0.55 + k*0.27, u, 0);
    cy(0.42, 0.42, 0.06, dark, 0, 1.05, 0, u, 14);
    cy(0.38, 0.38, 0.02, steel, 0, 1.11, 0, u, 14);
    bx(0.4, 0.4, 0.5, steel, -0.5, 0, -0.95, u, 0.02);       // duct drop
  }
  // roof hatch, vent stacks, satellite dish, comms mast
  bx(0.9, 0.3, 0.9, trim, -1.6, RY, -1.5, OPS, 0.02);
  for(const [vx,vz] of [[0.4,0.6],[-2.4,3.6],[-0.4,-0.6]]){ cy(0.08,0.08,0.5,steel,vx,RY,vz,OPS,8); cy(0.13,0.13,0.08,steel,vx,RY+0.5,vz,OPS,8); }
  {
    const sd = G(-2.1, RY, -3.6, 0.6, OPS);
    bx(0.6, 0.06, 0.6, steel, 0, 0, 0, sd, 0);
    cy(0.04, 0.04, 0.7, steel, 0, 0.06, 0, sd, 6);
    const dish = add(new THREE.SphereGeometry(0.55, 12, 6, 0, PI*2, 0, 0.7), signW, 0.05, 0.85, 0, sd);
    dish.rotation.z = PI/2 + 0.6; dish.material = signW;
    rod([0.05, 0.85, 0], [0.5, 1.15, 0], 0.015, steel, sd);
    cy(0.04, 0.04, 0.12, dark, 0.5, 1.1, 0, sd, 6);
  }
  {
    const mx = -2.2, mz = 0.6, mh = 4.5;
    cy(0.06, 0.06, mh, galv, mx, RY, mz, OPS, 8);
    bx(0.5, 0.05, 0.5, steel, mx, RY, mz, OPS, 0);
    for(const [gx,gz] of [[-0.9,-1.2],[0.9,-1.2],[0,1.4]]) rod([mx, RY+mh*0.7, mz], [mx+gx, RY+0.02, mz+gz], 0.006, wire, OPS, 4);
    for(let k=0;k<3;k++) rod([mx-0.4, RY+2.5+k*0.6, mz], [mx+0.4, RY+2.5+k*0.6, mz], 0.012, galv, OPS);
    cy(0.015, 0.015, 1.4, galv, mx, RY+mh, mz, OPS, 6);
    bx(0.12, 0.6, 0.12, signW, mx+0.08, RY+3.4, mz, OPS, 0.01);
  }

  // =====================================================================
  // TACTICAL GENERATOR + PORTA-JOHNS + FLAGPOLE near ops
  // =====================================================================
  {
    const gn = G(-14.9, GY, 5.3, 0);
    bx(2.4, 0.12, 1.3, steel, 0, 0.42, 0, gn, 0.01);
    bx(2.0, 1.2, 1.1, od, -0.1, 0.54, 0, gn, 0.04);
    for(let k=0;k<4;k++) bx(0.3, 0.6, 0.02, odD, -0.85 + k*0.4, 0.8, 0.56, gn, 0);
    bx(0.5, 0.4, 0.02, dark, 0.6, 0.9, 0.56, gn, 0.01);
    cy(0.06, 0.06, 0.4, dark, 0.5, 1.74, 0.2, gn, 8);
    for(const s of [-1,1]) wheel(gn, -0.2, s*0.72, 0.42, 0.22, s);
    rod([1.2, 0.48, 0], [1.9, 0.3, 0], 0.04, steel, gn);
    cy(0.05, 0.05, 0.3, steel, 1.9, 0, 0, gn, 6);
    cy(0.06, 0.06, 1.2, galv, -1.4, 0, 0.6, gn, 6);   // ground rod + cable post
    // cable to the building
    rod([-0.8, 0.1, 0.5], [-0.8, 0.1, 1.0], 0.03, blk, gn);
  }
  for(let k=0;k<2;k++){
    const pj = G(-7.5 + k*1.25, GY, 16.6, PI);
    bx(1.15, 0.06, 1.15, plastic, 0, 0, 0, pj, 0.01);
    bx(1.1, 2.1, 1.1, plastic, 0, 0.06, 0, pj, 0.04);
    const roofP = add(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 4), signW, 0, 2.25, 0, pj); roofP.rotation.y = PI/4;
    bx(0.04, 1.9, 0.8, plastic, 0.57, 0.12, 0, pj, 0.01);
    bx(0.02, 0.1, 0.3, signW, 0.6, 1.4, 0, pj, 0);
    cy(0.05, 0.05, 0.1, dark, -0.3, 2.34, 0.3, pj, 6);
  }
  {
    // flagpole with plain team banner
    const fx = -8.4, fz = 5.6;
    cy(0.35, 0.4, 0.2, concrete, fx, GY, fz, root, 10);
    cy(0.04, 0.06, 7.5, galv, fx, GY+0.2, fz, root, 8);
    add(new THREE.SphereGeometry(0.08, 8, 6), galv, fx, GY+7.75, fz);
    const ban = add(new THREE.BoxGeometry(1.5, 0.95, 0.02), team, fx+0.79, GY+7.1, fz);
    rod([fx, GY+7.55, fz], [fx+0.05, GY+7.55, fz], 0.01, galv);
  }

  // =====================================================================
  // FUEL POINT: bladders in a berm, pump, filter-separator, hoses, nozzles
  // =====================================================================
  {
    const bx0 = -5.7, bx1 = 2.3, bz0 = 7.6, bz1 = 17.1, BH = 1.05;
    const wall = (a, b, outN) => {   // a,b along a side; trapezoid berm
      const w0 = 0.9, w1 = 0.25;
      const [ax,az] = a, [bxx,bzz] = b;
      if(outN === 'x'){ frustum([[ax-w0,az],[ax+w0,az],[ax+w0,bzz],[ax-w0,bzz]], [[ax-w1,az+0.6],[ax+w1,az+0.6],[ax+w1,bzz-0.6],[ax-w1,bzz-0.6]], GY, GY+BH, earth); }
      else { frustum([[ax,az-w0],[bxx,az-w0],[bxx,az+w0],[ax,az+w0]], [[ax+0.6,az-w1],[bxx-0.6,az-w1],[bxx-0.6,az+w1],[ax+0.6,az+w1]], GY, GY+BH, earth); }
    };
    wall([bx0, bz0], [bx0, bz1], 'x'); wall([bx1, bz0], [bx1, bz1], 'x');
    wall([bx0, bz0], [bx1, bz0], 'z'); wall([bx0, bz1], [bx1, bz1], 'z');
    // liner floor
    bx(bx1-bx0-1.0, 0.03, bz1-bz0-1.0, liner, (bx0+bx1)/2, GY, (bz0+bz1)/2, root, 0.01);
    // two collapsible fuel bladders
    for(const cxx of [-3.15, -0.25]){
      const cz0 = 12.35, hw = 1.25, hl = 3.6;
      frustum([[cxx-hw,cz0-hl],[cxx+hw,cz0-hl],[cxx+hw,cz0+hl],[cxx-hw,cz0+hl]], [[cxx-hw+0.35,cz0-hl+0.4],[cxx+hw-0.35,cz0-hl+0.4],[cxx+hw-0.35,cz0+hl-0.4],[cxx-hw+0.35,cz0+hl-0.4]], GY+0.03, GY+0.95, bladder);
      bx(2.0, 0.03, 0.12, blk, cxx, GY+0.93, cz0-1.2, root, 0); bx(2.0, 0.03, 0.12, blk, cxx, GY+0.93, cz0+1.2, root, 0);
      for(const s of [-1,1]){ bx(0.36, 0.08, 0.2, steel, cxx + s*0.55, GY+0.92, cz0, root, 0.01); cy(0.05,0.05,0.12,steel,cxx + s*0.55, GY+0.98, cz0, root, 6); }
      // end fitting, valve, hose over the berm toward the pump
      cz(0.12, 0.45, steel, cxx, GY+0.3, cz0-hl-0.1, root, 8);
      cy(0.08, 0.08, 0.2, yellow, cxx, GY+0.35, cz0-hl-0.25, root, 8);
      rod([cxx, GY+0.3, cz0-hl-0.32], [cxx, GY+BH+0.05, bz0+0.1], 0.075, blk, root, 8);
      rod([cxx, GY+BH+0.05, bz0+0.1], [cxx, GY+BH+0.05, bz0-0.2], 0.075, blk, root, 8);
      rod([cxx, GY+BH+0.05, bz0-0.2], [cxx+0.3, GY+0.08, bz0-1.0], 0.075, blk, root, 8);
    }
    // berm-top warning signs
    for(const sx of [-4.0, 0.6]){
      cy(0.03,0.03,1.0,galv,sx,GY+BH-0.05,bz0,root,6);
      bx(0.6,0.4,0.03,red,sx,GY+BH+0.6,bz0-0.03,root,0); bx(0.5,0.12,0.02,signW,sx,GY+BH+0.72,bz0-0.05,root,0);
    }
    // manifold along the berm toe
    rod([-3.0, GY+0.2, bz0-1.05], [0.4, GY+0.2, bz0-1.05], 0.09, steel, root, 8);
    rod([0.4, GY+0.2, bz0-1.05], [-0.1, GY+0.2, 6.15], 0.08, steel, root, 8);
    for(const x of [-2.85, 0.05]) { cy(0.06,0.06,0.2,yellow,x,GY+0.28,bz0-1.05,root,8); bx(0.25,0.08,0.25,steel,x,GY,bz0-1.05,root,0.01); }
    // pump skid
    const pu = G(1.4, GY, 6.15, 0);
    bx(1.6, 0.12, 0.9, steel, 0, 0, 0, pu, 0.01);
    bx(0.8, 0.6, 0.6, od, -0.3, 0.12, 0, pu, 0.03);
    cx(0.2, 0.5, odD, 0.35, 0.45, 0, pu, 10);
    bx(0.3, 0.3, 0.05, dark, -0.3, 0.35, 0.33, pu, 0.01);
    cy(0.04,0.04,0.35,dark,-0.55,0.72,0.15,pu,6);
    rod([0.6, 0.45, 0], [1.4, 0.45, 0], 0.07, steel, pu, 8);
    rod([-0.8, 0.2, 0], [-1.5, 0.2, 0], 0.08, steel, pu, 8);
    cy(0.05,0.05,0.2,steel,-1.5,0,0,pu,6);
    // filter-separator on legs
    const fs = G(3.25, GY, 6.15, 0);
    for(const sx of [-0.45,0.45]) for(const sz of [-0.3,0.3]) bx(0.06, 0.4, 0.06, steel, sx, 0, sz, fs, 0);
    bx(1.1, 0.06, 0.8, steel, 0, 0.4, 0, fs, 0);
    cx(0.3, 1.0, signW, 0, 0.78, 0, fs, 12);
    for(const sx of [-0.52,0.52]) cx(0.31, 0.05, steel, sx, 0.78, 0, fs, 12);
    cy(0.06,0.06,0.3,steel,0.2,1.06,0,fs,8); cy(0.09,0.09,0.12,dark,0.2,1.32,0,fs,8);
    // hose from the separator out to a nozzle stand at the edge of pad 2
    const hose = [[3.75, GY+0.45, 6.15],[4.2, GY+0.06, 6.0],[4.6, GY+0.06, 5.6],[4.7, GY+0.06, 5.1]];
    for(let i=0;i<hose.length-1;i++) rod(hose[i], hose[i+1], 0.06, blk, root, 6);
    rod([1.95,GY+0.45,6.15],[2.75,GY+0.45,6.15],0.07,steel,root,8);
    // nozzle stand / fuel point marker (pad 2 corner)
    const ns = G(4.75, GY, 4.6, 0);
    bx(0.4, 0.06, 0.4, steel, 0, 0, 0, ns, 0);
    bx(0.08, 1.1, 0.08, yellow, 0, 0.06, 0, ns, 0);
    bx(0.3, 0.3, 0.12, red, 0, 0.85, 0, ns, 0.01);
    bx(0.14, 0.12, 0.18, dark, 0.1, 0.7, 0, ns, 0.01);
    rod([0.06, 0.06, 0.45], [0.06, 0.76, 0.0], 0.04, blk, ns, 6);
    // spill kit drum + fire extinguisher at the fuel point
    cy(0.3, 0.3, 0.85, yellow, 3.0, GY, 7.25, root, 12); cy(0.32,0.32,0.06,yellow,3.0,GY+0.85,7.25,root,12);
  }

  // =====================================================================
  // FUEL TRUCK (HEMTT tanker) parked in the lane
  // =====================================================================
  function hemtt(x, y, z, ry){
    const t = G(x, y, z, ry);
    const r = 0.56, wx = [3.85, 2.4, -2.1, -3.55];
    for(const ax of wx) for(const s of [-1,1]) wheel(t, ax, s*1.0, r, 0.42, s, od);
    for(const ax of wx) cz(0.08, 1.6, dark, ax, r, 0, t, 6);   // axles
    // chassis rails
    for(const s of [-0.45, 0.45]) bx(9.6, 0.3, 0.22, dark, -0.1, 0.82, s, t, 0.01);
    // cab
    bx(1.9, 1.55, 2.4, od, 4.05, 1.05, 0, t, 0.05);
    extrude([[3.1,2.6],[4.6,2.6],[5.0,2.0],[5.0,1.05],[3.1,1.05]], 2.42, od, 0, t, 0.05);
    bx(0.06, 0.55, 2.0, glass, 4.82, 2.0, 0, t, 0);
    const ws = t.children[t.children.length-1]; ws.rotation.z = 0.98; ws.position.set(4.82, 2.3, 0);
    for(const s of [-1,1]){ bx(0.9, 0.55, 0.04, glass, 4.0, 1.9, s*1.22, t, 0); bx(0.75, 1.0, 0.03, odD, 3.95, 1.1, s*1.23, t, 0.01); }
    bx(0.3, 0.6, 2.4, od, 5.1, 0.8, 0, t, 0.03);    // bumper/grille
    for(let k=0;k<5;k++) bx(0.02, 0.06, 2.0, dark, 5.26, 0.85 + k*0.1, 0, t, 0);
    for(const s of [-1,1]){
      bx(0.06, 0.14, 0.2, lampM, 5.27, 1.25, s*0.9, t, 0);
      bx(0.06, 0.08, 0.12, lensA, 5.27, 1.42, s*1.05, t, 0);
      // mirrors on arms
      rod([4.6, 2.2, s*1.2], [4.7, 2.3, s*1.55], 0.02, dark, t);
      bx(0.06, 0.4, 0.22, dark, 4.7, 2.1, s*1.6, t, 0.01);
      // steps + fuel/air tanks
      bx(0.25, 0.05, 0.3, galv, 3.12, 0.6, s*1.3, t, 0); bx(0.04, 0.5, 0.04, galv, 3.12, 0.6, s*1.17, t, 0);
      cx(0.25, 1.0, galv, 1.3, 0.95, s*0.85, t, 10);
      // mud flaps
      bx(0.04, 0.5, 0.45, blk, -4.25, 0.35, s*1.0, t, 0);
      bx(0.04, 0.5, 0.45, blk, 1.7, 0.35, s*1.0, t, 0);
    }
    // exhaust stack behind cab
    cy(0.08, 0.08, 1.6, dark, 3.0, 1.2, 1.0, t, 8); cy(0.11, 0.11, 0.6, galv, 3.0, 1.6, 1.0, t, 8);
    // tank
    const tk = add(cyl(1.0, 1.0, 6.2, 16), od, -0.9, 1.95, 0, t); tk.rotation.z = PI/2; tk.scale.set(1, 1, 1.18);
    for(const ex of [2.2, -4.0]){ const e = add(cyl(1.0, 1.0, 0.12, 16), odD, ex, 1.95, 0, t); e.rotation.z = PI/2; e.scale.set(1,1,1.18); }
    // tank cradles
    for(const ex of [1.6, -0.9, -3.4]) bx(0.25, 0.4, 2.1, dark, ex, 0.95, 0, t, 0.01);
    // catwalk, hatches, rails
    bx(5.2, 0.05, 0.7, galv, -0.9, 2.95, 0, t, 0);
    for(const hx of [-2.8, -0.9, 1.0]){ cy(0.28,0.28,0.1,odD,hx,2.97,0,t,10); cy(0.1,0.1,0.08,dark,hx,3.07,0.12,t,6); }
    for(const s of [-1,1]){
      for(let k=0;k<5;k++) bx(0.04, 0.4, 0.04, galv, -3.3 + k*1.2, 2.97, s*0.34, t, 0);
      rod([-3.3, 3.37, s*0.34], [1.5, 3.37, s*0.34], 0.02, galv, t);
      // HAZMAT placard blanks on the tank sides and team stripe
      bx(0.04, 0.45, 0.45, signW, -0.9, 1.6, s*1.18 + s*0.0, t, 0).rotation.y = 0;
      bx(4.8, 0.18, 0.04, team, -0.9, 2.1, s*1.18, t, 0);
    }
    // rear pump compartment + hose reels
    bx(1.0, 1.2, 2.4, od, -4.7, 0.75, 0, t, 0.04);
    for(const s of [-1,1]){ cx(0.35, 0.3, steel, -4.7, 1.35, s*0.55, t, 12); cx(0.25, 0.32, blk, -4.7, 1.35, s*0.55, t, 12); }
    bx(0.04, 0.8, 2.2, dark, -5.22, 0.9, 0, t, 0.01);
    for(const s of [-1,1]){ bx(0.05, 0.12, 0.25, lensR, -5.24, 0.7, s*0.95, t, 0); }
    bx(0.3, 0.15, 2.4, dark, -5.1, 0.55, 0, t, 0.01);
    // spare / cab-top gear
    bx(1.0, 0.25, 1.4, odD, 3.8, 2.6, 0, t, 0.03);
    cy(0.04, 0.04, 1.5, dark, 3.4, 2.6, 0.9, t, 6);
    return t;
  }
  hemtt(1.2, GY+0.06, 2.2, 0);

  // =====================================================================
  // HMMWV parked by the ops building
  // =====================================================================
  function hmmwv(x, y, z, ry){
    const t = G(x, y, z, ry);
    const r = 0.46;
    for(const ax of [1.6, -1.65]) for(const s of [-1,1]) wheel(t, ax, s*0.93, r, 0.34, s, od);
    extrude([[-2.3,0.5],[-2.3,1.2],[-1.3,1.25],[-1.2,1.9],[0.6,1.9],[0.95,1.3],[2.25,1.15],[2.35,0.85],[2.2,0.5]], 2.15, od, 0, t, 0.05);
    // windows
    bx(0.04, 0.5, 1.8, glass, 0.75, 1.4, 0, t, 0).rotation.z = 0.5;
    for(const s of [-1,1]) for(const wx of [-0.75, 0.15]) bx(0.7, 0.45, 0.03, glass, wx, 1.35, s*1.08, t, 0);
    // door seams + handles
    for(const s of [-1,1]) for(const wx of [-1.2, -0.3, 0.6]) bx(0.03, 0.8, 0.02, odD, wx, 0.6, s*1.08, t, 0);
    // grille, lights, bumper
    bx(0.08, 0.35, 1.2, dark, 2.32, 0.75, 0, t, 0.01);
    for(const s of [-1,1]) bx(0.05, 0.14, 0.18, lampM, 2.3, 1.0, s*0.75, t, 0);
    bx(0.25, 0.2, 2.1, dark, 2.4, 0.45, 0, t, 0.02);
    bx(0.2, 0.2, 2.1, dark, -2.35, 0.45, 0, t, 0.02);
    // turret ring + gunner shield
    cy(0.55, 0.55, 0.12, odD, -0.35, 1.9, 0, t, 14);
    for(const a of [-0.6, 0, 0.6]){ const sh = bx(0.06, 0.5, 0.6, odD, -0.35 + Math.cos(a)*0.5, 2.02, Math.sin(a)*0.5, t, 0.01); sh.rotation.y = -a; }
    // antennas
    for(const s of [-1,1]){ cy(0.05,0.05,0.12,dark,-2.0,1.25,s*0.85,t,6); cy(0.012,0.012,2.2,dark,-2.0,1.37,s*0.85,t,4); }
    // mirrors
    for(const s of [-1,1]){ rod([0.7,1.35,s*1.08],[0.8,1.5,s*1.3],0.02,dark,t); bx(0.05,0.25,0.15,dark,0.8,1.4,s*1.32,t,0); }
    return t;
  }
  hmmwv(-10.6, GY+0.06, 3.5, PI);

  // =====================================================================
  // AMMO PAD: concrete, Hesco revetment, Hellfire crates on racks, rocket pods
  // =====================================================================
  {
    const ax0 = 0, az0 = -13.9;
    bx(7.4, 0.08, 6.8, concrete, ax0, GY, az0, root, 0.02);
    const AY = GY + 0.08;
    // revetment: back row + side rows (on the pad)
    hescoRow(-3.18, -16.75, 1, 0, 7);
    hescoRow(-3.18, -15.69, 0, 1, 5);
    hescoRow(3.18, -15.69, 0, 1, 5);
    // steel racks of Hellfire crates
    for(const rz of [-15.7, -14.3]){
      const rk = G(-0.2, AY, rz, 0);
      for(const sx of [-1.6,0,1.6]) for(const sz of [-0.3,0.3]) bx(0.06, 1.35, 0.06, steel, sx, 0, sz, rk, 0);
      for(const h of [0.15, 0.7, 1.25]) bx(3.3, 0.05, 0.66, steel, 0, h, 0, rk, 0.01);
      for(const h of [0.2, 0.75]) for(let k=0;k<4;k++){
        const cx0 = -1.2 + k*0.8;
        bx(0.34, 0.34, 0.62, crateM, cx0, h, 0, rk, 0.02);
        bx(0.36, 0.06, 0.64, odD, cx0, h+0.12, 0, rk, 0.01);
        bx(0.12, 0.08, 0.02, yellow, cx0, h+0.2, 0.32, rk, 0);
      }
      bx(0.36, 0.36, 0.64, crateM, -1.2, 1.3, 0, rk, 0.02); bx(0.36, 0.36, 0.64, crateM, -0.4, 1.3, 0, rk, 0.02);
    }
    // 19-tube rocket pods on a stand
    for(let k=0;k<3;k++){
      const pz = -12.4, px = -1.8 + k*1.2;
      const st = G(px, AY, pz, 0);
      for(const sz of [-0.55, 0.55]){ bx(0.6, 0.06, 0.08, steel, 0, 0, sz, st, 0); rod([-0.25,0.04,sz],[0,0.45,sz],0.025,steel,st); rod([0.25,0.04,sz],[0,0.45,sz],0.025,steel,st); bx(0.3,0.06,0.1,rubber,0,0.44,sz,st,0); }
      const pod = add(cyl(0.21, 0.21, 1.6, 14), od, 0, 0.71, 0, st); pod.rotation.x = PI/2;
      for(const e of [-0.8, 0.8]){ const ring = add(cyl(0.22,0.22,0.05,14), odD, 0, 0.71, e, st); ring.rotation.x = PI/2; }
      // tube ends on the front face
      const tubes = [[0,0]]; for(let i=0;i<6;i++) tubes.push([Math.cos(i*PI/3)*0.08, Math.sin(i*PI/3)*0.08]); for(let i=0;i<12;i++) tubes.push([Math.cos(i*PI/6+0.26)*0.155, Math.sin(i*PI/6+0.26)*0.155]);
      for(const [tx,ty] of tubes){ const tb = add(cyl(0.032,0.032,0.03,6), blk, tx, 0.71+ty, 0.83, st); tb.rotation.x = PI/2; }
      bx(0.06, 0.12, 0.5, dark, 0, 0.92, 0, st, 0.01);   // suspension lugs
    }
    // Hellfire missiles on a loading cart
    {
      const lc = G(1.7, AY, -12.2, 0);
      bx(1.0, 0.06, 1.9, yellow, 0, 0.35, 0, lc, 0.01);
      for(const sx of [-0.4,0.4]) for(const sz of [-0.8,0.8]){ cy(0.03,0.03,0.25,steel,sx,0.1,sz,lc,6); cx(0.08,0.06,rubber,sx,0.08,sz,lc,8); }
      rod([0, 0.38, 0.95], [0, 0.9, 1.4], 0.02, steel, lc);
      for(const mx of [-0.25, 0.25]){
        for(const sz of [-0.5,0.5]) bx(0.12, 0.12, 0.08, steel, mx, 0.41, sz, lc, 0);
        const ms = add(cyl(0.09,0.09,1.6,10), signW, mx, 0.62, 0, lc); ms.rotation.x = PI/2;
        const nose = add(new THREE.SphereGeometry(0.09, 10, 6, 0, PI*2, 0, PI/2), signW, mx, 0.62, 0.8, lc); nose.rotation.x = PI/2;
        bx(0.2, 0.03, 0.04, dark, mx, 0.6, 0.6, lc, 0);
        for(const a of [0, PI/2]){ const f = bx(0.36, 0.02, 0.18, dark, mx, 0.61, -0.68, lc, 0); f.rotation.z = a + PI/4; f.position.y = 0.62; }
        bx(0.19, 0.03, 0.02, yellow, mx, 0.6, 0.3, lc, 0);
      }
    }
    // shelter roof over the racks? -> canopy on posts
    for(const [px,pz] of [[-2.4,-16.2],[2.4,-16.2],[-2.4,-13.6],[2.4,-13.6]]) bx(0.08, 2.5, 0.08, steel, px, AY, pz, root, 0);
    bx(5.2, 0.06, 3.2, odD, 0, AY+2.5, -14.9, root, 0.01);
    bx(5.3, 0.25, 0.04, team, 0, AY+2.32, -13.28, root, 0);
    // signs + extinguisher
    { const s = G(2.7, AY, -11.2, 0); cy(0.03,0.03,1.3,galv,0,0,0,s,6); bx(0.6,0.45,0.03,red,0,1.05,-0.03,s,0); bx(0.5,0.12,0.02,signW,0,1.2,-0.05,s,0); }
  }

  // =====================================================================
  // FIRE EXTINGUISHER STANDS (one per pad) + GPU cart
  // =====================================================================
  function extStand(x, z, y=GY+0.06){
    const s = G(x, y, z, 0);
    bx(0.95, 0.04, 0.6, steel, 0.22, 0, 0.05, s, 0);
    bx(0.06, 1.4, 0.06, red, 0, 0.04, -0.2, s, 0);
    bx(0.45, 0.06, 0.06, red, 0, 1.35, -0.2, s, 0);
    bx(0.4, 0.35, 0.03, signW, 0, 1.45, -0.2, s, 0);
    cy(0.13, 0.13, 0.7, red, 0, 0.04, 0, s, 10);
    cy(0.05, 0.05, 0.12, dark, 0, 0.74, 0, s, 6);
    rod([0.05, 0.8, 0], [0.12, 0.6, 0.12], 0.012, blk, s);
    // wheeled 150-lb unit beside it
    const w = G(0.5, 0.04, 0.1, 0, s);
    cy(0.18, 0.18, 0.9, red, 0, 0.14, 0, w, 12);
    for(const sz of [-0.21,0.21]) cz(0.14, 0.06, rubber, 0, 0.14, sz, w, 10);
    cz(0.025, 0.5, steel, 0, 0.14, 0, w, 6);
    rod([0, 1.0, 0], [-0.25, 1.25, 0], 0.02, steel, w);
    rod([-0.25, 1.25, -0.15], [-0.25, 1.25, 0.15], 0.02, steel, w);
  }
  extStand(4.0, -4.45);
  extStand(14.6, 6.2, GY);
  {
    const gp = G(6.7, GY+0.06, -3.4, 0);
    bx(2.0, 0.1, 1.0, steel, 0, 0.32, 0, gp, 0.01);
    bx(1.7, 0.95, 0.95, od, -0.05, 0.42, 0, gp, 0.04);
    for(let k=0;k<3;k++) bx(0.35, 0.5, 0.02, odD, -0.6 + k*0.45, 0.6, 0.49, gp, 0);
    bx(0.4, 0.3, 0.03, dark, 0.5, 0.8, 0.49, gp, 0.01);
    cy(0.05, 0.05, 0.3, dark, -0.5, 1.37, 0.2, gp, 6);
    for(const s of [-1,1]) wheel(gp, -0.3, s*0.6, 0.3, 0.18, s);
    cy(0.05, 0.05, 0.3, steel, 0.75, 0.04, 0, gp, 6);
    rod([1.0, 0.35, 0], [1.7, 0.15, 0], 0.035, steel, gp);
    cx(0.3, 0.25, steel, 0.55, 1.42, 0, gp, 12); cx(0.22, 0.27, blk, 0.55, 1.42, 0, gp, 12);
    rod([0.55, 1.2, 0.2], [0.55, 0.06, 0.95], 0.03, blk, gp);
    rod([0.55, 0.06, 0.95], [0.55, 0.06, 2.0], 0.03, blk, gp);
  }

  // =====================================================================
  // WINDSOCK
  // =====================================================================
  {
    const wx = 15.6, wz = -12.4;
    cy(0.35, 0.4, 0.15, concrete, wx, GY, wz, root, 10);
    cy(0.06, 0.08, 6.0, galv, wx, GY+0.15, wz, root, 8);
    cy(0.1, 0.1, 0.15, dark, wx, GY+6.05, wz, root, 8);
    cy(0.04, 0.04, 0.3, galv, wx, GY+6.2, wz, root, 6);
    cy(0.06, 0.06, 0.08, lensR, wx, GY+6.5, wz, root, 6);
    rod([wx, GY+6.42, wz], [wx, GY+6.42, wz+0.34], 0.025, galv);          // swivel arm
    const ring = add(new THREE.TorusGeometry(0.4, 0.025, 6, 16), galv, wx, GY+6.02, wz+0.32);
    let r0 = 0.4, z0 = wz + 0.32, yy = GY+6.07;
    for(let k=0;k<5;k++){
      const L = 0.62, r1 = r0 - 0.055;
      const seg = add(new THREE.CylinderGeometry(r1, r0, L, 12, 1, true), k%2 ? sockW : sockO, wx, yy - 0.05, z0 + L/2);
      seg.rotation.x = PI/2 + 0.12;
      z0 += L - 0.02; yy -= 0.08; r0 = r1;
    }
  }

  // =====================================================================
  // LIGHT TOWERS (trailer-mounted) and CONEX container, guard booth, barriers
  // =====================================================================
  function lightTower(x, z, ry){
    const t = G(x, GY, z, ry);
    bx(2.2, 0.9, 1.2, yellow, 0, 0.35, 0, t, 0.04);
    bx(2.3, 0.08, 1.25, steel, 0, 0.32, 0, t, 0.01);
    for(const s of [-1,1]) wheel(t, -0.2, s*0.72, 0.33, 0.18, s, steel);
    rod([1.1, 0.4, 0], [1.8, 0.25, 0], 0.035, steel, t);
    cy(0.05,0.05,0.25,steel,1.8,0,0,t,6);
    // outriggers with jacks
    for(const [ox,oz] of [[0.9,1],[0.9,-1],[-0.9,1],[-0.9,-1]]){ rod([ox, 0.4, oz*0.6], [ox, 0.4, oz*1.15], 0.04, steel, t); bx(0.2,0.04,0.2,steel,ox,0,oz*1.15,t,0); bx(0.05,0.36,0.05,steel,ox,0.04,oz*1.15,t,0); }
    bx(0.25, 0.35, 0.25, dark, -0.5, 1.25, 0, t, 0.01);
    cy(0.08, 0.06, 6.5, galv, -0.5, 1.25, 0, t, 8);
    const top = 7.75;
    bx(0.08, 0.08, 1.5, galv, -0.5, top, 0, t, 0);
    for(const s of [-1,1]) for(const h of [0, 0.5]){
      const lz = s*0.45;
      bx(0.12, 0.3, 0.06, galv, -0.48, top - 0.3 + h*0.0 + (h?0.36:0), lz, t, 0);
      bx(0.25, 0.42, 0.42, dark, -0.33, top - 0.32 + (h?0.55:0), lz, t, 0.03);
      bx(0.02, 0.34, 0.34, lampM, -0.2, top - 0.28 + (h?0.55:0), lz, t, 0);
    }
    bx(0.08, 0.6, 0.08, galv, -0.5, top, 0, t, 0);
    return t;
  }
  lightTower(15.2, 16.1, PI/2);
  lightTower(4.6, -15.9, -PI/2);
  lightTower(-5.6, 6.05, 0);

  {
    // 20 ft CONEX container
    const cn = G(15.4, GY, 11.0, 0);
    for(const [px,pz] of [[-0.95,-2.8],[0.95,-2.8],[-0.95,2.8],[0.95,2.8]]) bx(0.3, 0.12, 0.3, wood, px, 0, pz, cn, 0);
    bx(2.44, 2.59, 6.06, paint(0x6c6a4e), 0, 0.12, 0, cn, 0.04);
    for(let k=0;k<16;k++){ bx(0.04, 2.3, 0.18, paint(0x5c5a42), 1.23, 0.26, -2.75 + k*0.367, cn, 0); bx(0.04, 2.3, 0.18, paint(0x5c5a42), -1.23, 0.26, -2.75 + k*0.367, cn, 0); }
    bx(2.3, 2.4, 0.04, paint(0x5c5a42), 0, 0.2, 3.04, cn, 0.01);
    for(const sx of [-0.4, 0.4]) bx(0.04, 2.3, 0.05, steel, sx, 0.24, 3.07, cn, 0);
    for(const sx of [-0.6,-0.4,0.4,0.6]) bx(0.05, 0.12, 0.05, dark, sx, 1.25, 3.09, cn, 0);
    bx(2.0, 0.2, 0.04, team, 0, 2.3, 3.07, cn, 0);
  }
  {
    // guard booth at the gate
    const gb = G(15.9, GY, -5.9, 0);
    bx(1.8, 0.12, 1.8, concrete, 0, 0, 0, gb, 0.02);
    bx(1.6, 1.0, 1.6, stucco, 0, 0.12, 0, gb, 0.02);
    for(const s of [-1,1]){ bx(1.6, 1.0, 0.06, glass, 0, 1.12, s*0.77, gb, 0); bx(0.06, 1.0, 1.4, glass, s*0.77, 1.12, 0, gb, 0); }
    for(const [px,pz] of [[-0.78,-0.78],[0.78,-0.78],[-0.78,0.78],[0.78,0.78]]) bx(0.08, 1.05, 0.08, trim, px, 1.1, pz, gb, 0);
    bx(2.1, 0.15, 2.1, trim, 0, 2.15, 0, gb, 0.03);
    bx(0.8, 0.12, 0.8, steel, 0, 2.3, 0, gb, 0.02);
    bx(0.04, 0.2, 1.4, team, 1.06, 2.12, 0, gb, 0);
    bx(0.04, 0.2, 1.4, team, -1.06, 2.12, 0, gb, 0);
    // drop-arm barrier across the inbound lane
    cy(0.15, 0.15, 1.0, signW, 0.6, 0.12, 1.2, gb, 8);
    const arm = bx(0.1, 0.1, 3.0, signW, 0.6, 0.95, 2.75, gb, 0.01);
    for(let k=0;k<5;k++) bx(0.11, 0.11, 0.3, red, 0.6, 0.945, 1.6 + k*0.6, gb, 0);
  }
  // jersey barriers staggered inside the gate
  for(const [jx,jz,ry] of [[12.6,-3.6,0],[12.6,3.6,0]]){
    const j = G(jx, GY+0.06, jz, ry);
    frustum([[-1.5,-0.3],[1.5,-0.3],[1.5,0.3],[-1.5,0.3]], [[-1.5,-0.1],[1.5,-0.1],[1.5,0.1],[-1.5,0.1]], 0, 0.8, concrete, j);
    bx(3.0, 0.07, 0.3, yellow, 0, 0.8, 0, j, 0.01);
  }
  // utility pole + transformer feeding the ops building
  {
    const px = -7.0, pz = 17.0, ph = 8.0;
    cy(0.14, 0.17, ph, wood, px, GY, pz, root, 8);
    bx(0.12, 0.12, 2.0, wood, px, GY+ph-0.6, pz, root, 0);
    for(const s of [-0.85, 0, 0.85]) cy(0.05, 0.05, 0.2, signW, px, GY+ph-0.48, pz+s, root, 6);
    cy(0.3, 0.3, 0.8, steel, px+0.32, GY+ph-2.0, pz, root, 10);
    bx(0.1, 0.1, 0.3, steel, px+0.15, GY+ph-1.6, pz, root, 0);
    // service drop to the ops roof edge
    rod([px, GY+ph-0.38, pz-0.85], [-9.15, GY+ROOF+0.6, 15.2], 0.015, blk, root, 4);
    rod([px, GY+ph-0.38, pz], [-17.5, GY+ph-0.9, pz], 0.012, blk, root, 4);
    cy(0.08, 0.08, ph-1.0, galv, -17.5, GY, pz, root, 6);
  }
  // sandbag ring at the ammo pad entrance and by the guard booth
  for(let k=0;k<6;k++) for(let l=0;l<3;l++) bx(0.6, 0.18, 0.35, sandbag, 15.0 + k*0.0, GY + l*0.18, -7.6 + k*0.62 + (l%2)*0.3 - 0.6, root, 0.06);

  // =====================================================================
  // EXTRA SITE DETAIL
  // =====================================================================
  // blue taxi-lane edge lights
  for(let x=-14.5; x<=3.6; x+=2.0) for(const z of [-4.6, 4.6]){
    cy(0.07, 0.09, 0.1, steel, x, GY+0.06, z, root, 8);
    cy(0.05, 0.05, 0.12, M(0x4a7bff, {emissive:new THREE.Color(0x1a2f7a)}), x, GY+0.16, z, root, 8);
  }
  // Hesco runs along the side fences in front of the ammo pad / container
  hescoRow(5.6, -16.85, 1, 0, 9);
  hescoRow(5.6, 16.85, 1, 0, 8);
  for(const [x0,x1,z] of [[5.3,14.6,-16.85],[5.3,13.5,16.85]]) for(let x=x0; x<=x1; x+=0.32){
    const t = add(new THREE.TorusGeometry(0.33, 0.012, 4, 14), wire, x, GY+HH+0.32, z);
    t.rotation.y = PI/2 + 0.28; t.castShadow = false;
  }
  // hangar guy straps and ground stakes
  for(let i=0;i<=NB;i++){
    const z = -HL/2 + i*BAY;
    for(const s of [-1,1]){
      rod([s*Math.cos(0.75)*(R+0.14), LEG+Math.sin(0.75)*(R+0.14), z+0.12], [s*(R+0.95), 0.05, z+0.12], 0.012, yellow, HGs, 4);
      cy(0.03, 0.03, 0.25, steel, s*(R+0.95), 0, z+0.12, HGs, 6);
    }
  }
  // aircraft tow tractor by the hangar door
  {
    const tg = G(-6.0, GY+0.06, -3.2, PI*0.85);
    bx(2.2, 0.55, 1.3, yellow, 0, 0.25, 0, tg, 0.05);
    bx(0.7, 0.55, 1.2, yellow, -0.6, 0.8, 0, tg, 0.05);
    bx(0.5, 0.35, 0.6, dark, 0.2, 0.8, 0, tg, 0.02);                     // seat
    bx(0.08, 0.6, 0.08, dark, 0.65, 0.8, 0, tg, 0);                      // steering column
    cy(0.2, 0.2, 0.04, dark, 0.6, 1.4, 0, tg, 10).rotation.z = 0.5;
    for(const [ax,s] of [[0.7,1],[0.7,-1],[-0.7,1],[-0.7,-1]]) wheel(tg, ax, s*0.6, 0.3, 0.22, s, steel);
    bx(0.12, 0.12, 0.5, dark, 1.15, 0.35, 0, tg, 0.01);
    rod([1.2, 0.4, 0], [2.6, 0.3, 0], 0.04, yellow, tg);
    bx(0.25, 0.15, 0.4, dark, 2.6, 0.22, 0, tg, 0.01);
    for(const s of [-1,1]) bx(0.05, 0.12, 0.18, lampM, 1.13, 0.55, s*0.45, tg, 0);
    cy(0.05,0.05,0.25,dark,-0.9,1.35,0.4,tg,6); cy(0.07,0.07,0.08,lensA,-0.9,1.6,0.4,tg,6);
  }
  // supply pallets (water / MRE) beside the ops building
  for(let k=0;k<2;k++){
    const pl = G(-7.6, GY, 7.0 + k*1.3, 0);
    for(const sz of [-0.5,0,0.5]) bx(1.1, 0.1, 0.12, wood, 0, 0, sz, pl, 0);
    bx(1.15, 0.04, 1.15, wood, 0, 0.1, 0, pl, 0);
    bx(1.05, 0.9, 1.05, k%2 ? paint(0xb7a37a) : paint(0x6f8aa0), 0, 0.14, 0, pl, 0.04);
    for(const sz of [-0.3,0.3]) bx(1.08, 0.02, 0.05, blk, 0, 0.7, sz, pl, 0);
    bx(1.06, 0.04, 1.06, signW, 0, 1.04, 0, pl, 0.01);
  }
  // dumpster by the generator end of the ops building
  {
    const dp = G(-7.3, GY, 12.6, PI/2);
    bx(1.8, 1.1, 1.1, paint(0x355a3a), 0, 0.12, 0, dp, 0.04);
    const lid = bx(1.85, 0.05, 1.15, blk, 0, 1.22, 0, dp, 0.01); lid.rotation.x = 0.06;
    for(const s of [-1,1]) bx(0.1, 0.1, 1.15, steel, s*0.7, 0.5, 0, dp, 0.01);
    for(const [ax,az] of [[-0.75,-0.4],[0.75,-0.4],[-0.75,0.4],[0.75,0.4]]) cy(0.06,0.06,0.12,rubber,ax,0,az,dp,8);
    bx(1.2, 0.3, 0.02, signW, 0, 0.7, 0.56, dp, 0);
  }
  // smoke pit: picnic table under a shade canopy, next to the hangar
  {
    const sp = G(15.5, GY, -15.0, 0);
    bx(2.6, 0.08, 2.0, concrete, 0, 0, 0, sp, 0.02);
    bx(1.8, 0.05, 0.7, wood, 0, 0.75, 0, sp, 0.01);
    for(const s of [-1,1]){ bx(1.8, 0.04, 0.26, wood, 0, 0.45, s*0.6, sp, 0.01); rod([-0.7, 0.08, s*0.65], [-0.7, 0.75, s*0.1], 0.03, wood, sp); rod([0.7, 0.08, s*0.65], [0.7, 0.75, s*0.1], 0.03, wood, sp); }
    for(const [px,pz] of [[-1.2,-0.9],[1.2,-0.9],[-1.2,0.9],[1.2,0.9]]) bx(0.07, 2.3, 0.07, steel, px, 0.08, pz, sp, 0);
    bx(2.7, 0.04, 2.1, M(0x5a6646), 0, 2.38, 0, sp, 0.01);
    cy(0.18, 0.15, 0.5, red, 1.0, 0.08, 0.6, sp, 10);                        // butt can
  }
  // yellow bollards around the pump and separator
  for(const [bx_, bz_] of [[0.4,5.4],[2.4,5.4],[4.1,5.4],[4.1,6.9],[0.4,7.0]]){
    cy(0.08, 0.08, 1.0, yellow, bx_, GY, bz_, root, 10);
    add(new THREE.SphereGeometry(0.08, 8, 4, 0, PI*2, 0, PI/2), yellow, bx_, GY+1.0, bz_);
    bx(0.17, 0.06, 0.17, blk, bx_, GY+0.7, bz_, root, 0);
  }
  // lane lamp poles
  for(const [lx,lz] of [[-5.0,-4.95],[3.8,4.95]]){
    cy(0.22, 0.25, 0.5, concD, lx, GY+0.06, lz, root, 10);
    cy(0.07, 0.09, 7.5, galv, lx, GY+0.56, lz, root, 8);
    for(const s of [-1,1]){
      rod([lx, GY+7.9, lz], [lx+s*0.9, GY+8.1, lz], 0.04, galv);
      bx(0.6, 0.12, 0.3, dark, lx+s*1.1, GY+8.0, lz, root, 0.02);
      bx(0.5, 0.02, 0.22, lampM, lx+s*1.1, GY+7.99, lz, root, 0);
    }
  }
  // road signs at the gate
  for(const [sx, sz, col] of [[14.3, -3.4, red], [14.3, 3.4, signW], [11.0, -4.6, signW]]){
    cy(0.035, 0.035, 2.2, galv, sx, GY, sz, root, 6);
    bx(0.04, 0.6, 0.6, col, sx+0.04, GY+1.6, sz, root, 0.01);
    bx(0.02, 0.15, 0.45, col === red ? signW : blk, sx+0.07, GY+1.82, sz, root, 0);
  }
  // sandbag fighting position beside the guard booth
  for(let l=0;l<4;l++){
    for(let k=0;k<5;k++) bx(0.35, 0.18, 0.6, sandbag, 13.4 - (l%2)*0.15, GY + l*0.18, -9.2 + k*0.62 + (l%2)*0.3, root, 0.06);
    for(let k=0;k<3;k++) bx(0.6, 0.18, 0.35, sandbag, 13.9 + k*0.62 + (l%2)*0.3, GY + l*0.18, -9.5, root, 0.06);
  }
  // container corner castings and lock bars
  for(const sx of [-1.15,1.15]) for(const sz of [-2.96,2.96]) for(const h of [0.12, 2.56]) bx(0.18, 0.15, 0.18, steel, 15.4+sx, GY+h, 11.0+sz, root, 0.01);
  // electrical panel, meter and conduit on the ops building (+x face)
  bx(0.2, 0.9, 0.7, signW, -9.05, GY+1.2, 14.2, root, 0.02);
  bx(0.14, 0.35, 0.3, steel, -9.05, GY+1.0, 13.5, root, 0.02);
  bx(0.08, 2.6, 0.08, steel, -9.1, GY+2.1, 14.2, root, 0);
  // drum rack (oil/lubricant) on a spill pallet beside the hangar
  {
    bx(2.6, 0.2, 1.4, yellow, -3.9, GY, -4.6+0.0, root, 0.02);
    for(let k=0;k<4;k++){ cy(0.29,0.29,0.88,k%2?blk:odD,-4.8+k*0.62,GY+0.2,-4.6,root,12); cy(0.07,0.07,0.04,steel,-4.8+k*0.62+0.12,GY+1.08,-4.6,root,6); }
  }

  // LMTV cargo truck with crates, parked in the lane by the ammo pad
  {
    const t = G(0.6, GY+0.06, -2.7, 0), r = 0.55;
    for(const ax of [2.0, -1.9]) for(const s of [-1,1]) wheel(t, ax, s*0.98, r, 0.4, s, od);
    for(const ax of [2.0, -1.9]) cz(0.08, 1.6, dark, ax, r, 0, t, 6);
    for(const s of [-0.42, 0.42]) bx(6.0, 0.28, 0.2, dark, -0.2, 0.75, s, t, 0.01);
    // cab-over
    bx(1.7, 1.3, 2.4, od, 2.2, 1.0, 0, t, 0.05);
    bx(1.6, 0.35, 2.35, od, 2.2, 2.3, 0, t, 0.05);
    bx(0.05, 0.6, 2.0, glass, 3.06, 1.75, 0, t, 0);
    for(const s of [-1,1]){ bx(0.8, 0.5, 0.04, glass, 2.25, 1.75, s*1.21, t, 0); bx(0.7, 0.9, 0.03, odD, 2.25, 1.05, s*1.22, t, 0.01); }
    bx(0.25, 0.4, 2.45, dark, 3.1, 0.65, 0, t, 0.02);
    for(let k=0;k<4;k++) bx(0.02, 0.05, 1.6, steel, 3.08, 1.15 + k*0.1, 0, t, 0);
    for(const s of [-1,1]){
      bx(0.05, 0.14, 0.22, lampM, 3.09, 1.1, s*0.95, t, 0);
      rod([2.9, 2.2, s*1.2], [3.0, 2.3, s*1.5], 0.02, dark, t); bx(0.05, 0.4, 0.2, dark, 3.0, 2.05, s*1.55, t, 0.01);
      bx(0.4, 0.05, 0.3, galv, 2.4, 0.55, s*1.28, t, 0);
      cx(0.24, 0.9, odD, 0.6, 0.95, s*0.9, t, 10);
      bx(0.04, 0.5, 0.4, blk, -2.52, 0.35, s*0.98, t, 0); bx(0.04, 0.2, 0.04, dark, -2.52, 0.85, s*0.98, t, 0);
    }
    cy(0.07, 0.07, 1.5, dark, 1.25, 1.1, 1.0, t, 8);
    // cargo bed with drop sides, bows and crates
    bx(4.4, 0.12, 2.4, odD, -1.0, 1.03, 0, t, 0.02);
    for(const s of [-1,1]) bx(4.4, 0.55, 0.06, od, -1.0, 1.15, s*1.18, t, 0.01);
    bx(0.06, 0.55, 2.4, od, -3.18, 1.15, 0, t, 0.01); bx(0.06, 0.55, 2.4, od, 1.18, 1.15, 0, t, 0.01);
    for(const bxp of [-2.9, -1.6, -0.3, 0.9]){
      for(const s of [-1,1]) bx(0.05, 1.3, 0.05, dark, bxp, 1.7, s*1.18, t, 0);
      rod([bxp, 3.0, -1.18], [bxp, 3.3, 0], 0.025, dark, t); rod([bxp, 3.3, 0], [bxp, 3.0, 1.18], 0.025, dark, t);
    }
    rod([-2.9, 3.3, 0], [0.9, 3.3, 0], 0.02, dark, t);
    for(let k=0;k<3;k++) for(let l=0;l<2;l++) bx(0.9, 0.55, 0.95, crateM, -2.6 + k*1.05, 1.15, -0.5 + l*1.0, t, 0.03);
    bx(0.9, 0.5, 0.95, wood, -2.6, 1.7, -0.5, t, 0.03);
    for(const s of [-1,1]) bx(0.05, 0.12, 0.22, lensR, -3.23, 1.25, s*0.9, t, 0);
    for(const s of [-1,1]) bx(2.6, 0.16, 0.03, team, -1.3, 1.45, s*1.22, t, 0);
  }
  // T700-type spare engine on a transport stand inside the hangar
  {
    const es = G(-1.4, 0, 3.0, 0, HI);
    bx(1.4, 0.08, 0.8, yellow, 0, 0.12, 0, es, 0.01);
    for(const [ax,az] of [[-0.6,-0.32],[0.6,-0.32],[-0.6,0.32],[0.6,0.32]]){ cy(0.025,0.025,0.06,steel,ax,0.06,az,es,6); cz(0.06,0.04,rubber,ax,0.06,az,es,8); }
    for(const sx of [-0.45,0.45]){ rod([sx,0.2,-0.25],[sx,0.55,0],0.025,yellow,es); rod([sx,0.2,0.25],[sx,0.55,0],0.025,yellow,es); }
    cx(0.26, 1.2, galv, 0, 0.75, 0, es, 12);
    cx(0.3, 0.12, steel, -0.5, 0.75, 0, es, 12); cx(0.2, 0.3, steel, 0.7, 0.75, 0, es, 10);
    bx(0.4, 0.2, 0.25, dark, 0, 1.0, 0.1, es, 0.02);
    rod([-0.2, 0.95, -0.25], [0.3, 1.0, -0.25], 0.03, brassM, es);
  }
  // corner line braces on the fence
  for(const [cx_, cz_, dx, dz] of [[-FL,-FL,1,0],[-FL,-FL,0,1],[-FL,FL,1,0],[-FL,FL,0,-1],[FL,-FL,-1,0],[FL,-FL,0,1],[FL,FL,-1,0],[FL,FL,0,-1]])
    rod([cx_, GY+FH*0.8, cz_], [cx_+dx*1.9, GY+0.15, cz_+dz*1.9], 0.025, galv);
  // lightning air terminals along the ops parapet
  for(const s of [-1,1]) for(let k=0;k<4;k++) cy(0.012, 0.012, 0.5, galv, s*(OW/2-0.11), ROOF+0.61, -3.6 + k*2.4, OPS, 4);
  rod([OW/2-0.11, ROOF+0.64, -3.6], [OW/2-0.11, ROOF+0.64, 3.6], 0.008, galv, OPS, 4);
  rod([-(OW/2-0.11), ROOF+0.64, -3.6], [-(OW/2-0.11), ROOF+0.64, 3.6], 0.008, galv, OPS, 4);
  // accessible ramp to the entrance
  {
    const rp = G(-2.6, 0, -OD/2-1.6, 0, OPS);
    extrude([[-1.6,0],[1.6,0],[1.6,0.2],[-1.6,0.02]], 1.2, concrete, 0, rp, 0.01);
    for(const s of [-1,1]){ for(const px of [-1.4, 0, 1.4]) bx(0.04, 0.9, 0.04, galv, px, 0.05 + (px+1.6)/3.2*0.15, s*0.55, rp, 0); rod([-1.4, 0.98, s*0.55], [1.4, 1.11, s*0.55], 0.02, galv, rp); }
  }
  // wheel stops for the HMMWV slot
  for(const z of [2.7, 4.3]) bx(0.2, 0.12, 0.9, concD, -13.3, GY+0.06, z, root, 0.03);
  // hangar side ventilation flaps, one per bay each side
  for(let i=1;i<NB-1;i++){
    const z = -HL/2 + (i+0.5)*BAY;
    for(const s of [-1,1]){ const a = 1.05, vx = s*Math.cos(a)*(R+0.06), vy = LEG + Math.sin(a)*(R+0.06);
      const v = bx(0.08, 0.55, 0.7, tentD, vx, vy-0.27, z, HGs, 0.01); v.rotation.z = s*a; }
  }
  // fire point board by the fuel point
  {
    const fp = G(-7.6, GY, 10.0, PI/2);
    for(const sx of [-0.7,0.7]) bx(0.08, 1.6, 0.08, wood, sx, 0, 0, fp, 0);
    bx(1.6, 0.9, 0.05, red, 0, 0.7, 0.05, fp, 0.01);
    for(const sx of [-0.45, 0.45]){ cy(0.12, 0.1, 0.25, red, sx, 0.75, 0.2, fp, 8); bx(0.04, 0.1, 0.06, galv, sx, 1.0, 0.1, fp, 0); }
    bx(0.08, 0.7, 0.03, wood, 0.05, 0.75, 0.1, fp, 0); bx(0.2, 0.2, 0.03, steel, 0.05, 0.65, 0.12, fp, 0);
    cy(0.1, 0.1, 0.5, red, 0, 0, 0.3, fp, 10);
  }
  // HEMTT extras: rear ladder, side tool boxes
  {
    const hx = 1.2, hz = 2.2, hy = GY+0.06;
    for(const s of [-1,1]){ bx(0.04, 1.05, 0.04, galv, hx-4.12, hy+1.95, hz+s*0.2, root, 0); bx(0.7, 0.45, 0.4, odD, hx-1.6, hy+0.75, hz+s*0.95, root, 0.02); bx(0.6, 0.03, 0.02, galv, hx-1.6, hy+1.05, hz+s*1.16, root, 0); }
    for(let k=0;k<3;k++) bx(0.04, 0.03, 0.44, galv, hx-4.12, hy+2.2+k*0.3, hz, root, 0);
  }
  // HMMWV extras: rear spare, jerrycans, crew weapon on the ring
  {
    const hx = -10.6, hz = 3.5, hy = GY+0.06;   // vehicle faces -x (rotated PI): rear is at +x
    const sp = cx(0.42, 0.3, rubber, hx+2.55, hy+0.95, hz, root, 14); sp.rotation.set(0, 0, PI/2);
    cx(0.24, 0.32, od, hx+2.56, hy+0.95, hz, root, 10);
    for(const s of [-1,1]) bx(0.32, 0.45, 0.18, od, hx+2.45, hy+0.55, hz+s*0.75, root, 0.03);
    bx(0.25, 0.25, 0.25, dark, hx+0.35, hy+2.02, hz, root, 0.02);
    cx(0.025, 1.0, dark, hx-0.25, hy+2.2, hz, root, 6);
    bx(0.5, 0.1, 0.12, dark, hx+0.3, hy+2.15, hz, root, 0.01);
  }
  // more ground-floor windows facing the lane
  win(fNZ, -3.3, F1+1.0, 1.2); win(fNZ, 0.4, F1+1.0, 1.0);
  // restricted-area sign blanks on the fence
  for(const [sx, sz, ry] of [[17.62,-9,0],[17.62,9,0],[-4,-17.62,PI/2],[8,-17.62,PI/2],[-4,17.62,-PI/2],[9,17.62,-PI/2]]){
    const g = G(sx, GY+1.3, sz, ry);
    bx(0.03, 0.45, 0.65, signW, 0.03, 0, 0, g, 0.005); bx(0.02, 0.12, 0.55, red, 0.05, 0.3, 0, g, 0);
  }
  // fuel truck hose run out to a nozzle at pad 1
  {
    const pts = [[-4.3+1.2, GY+0.9, 2.2-0.7],[-3.8, GY+0.08, 0.5],[-1.0, GY+0.08, -0.6],[3.4, GY+0.08, -0.6],[4.6, GY+0.08, -1.4],[4.95, GY+0.08, -4.65]];
    rod([-3.5, GY+1.4, 1.65], pts[0], 0.05, blk, root, 6);
    for(let i=0;i<pts.length-1;i++) rod(pts[i], pts[i+1], 0.05, blk, root, 6);
    const ns = G(4.95, GY+0.06, -4.8, 0);
    bx(0.5, 0.05, 0.3, yellow, 0, 0, 0, ns, 0.01);
    bx(0.12, 0.12, 0.35, dark, 0, 0.05, 0, ns, 0.01);
    bx(0.08, 0.06, 0.2, red, 0, 0.17, 0.1, ns, 0);
  }
  // A-frame gantry hoist over the spare engine
  {
    const gx = -1.4, gz = 3.0;
    for(const s of [-1,1]){ rod([gx+s*0.9, 0, gz-0.6], [gx+s*0.9, 2.6, gz], 0.04, yellow, HI); rod([gx+s*0.9, 0, gz+0.6], [gx+s*0.9, 2.6, gz], 0.04, yellow, HI); bx(0.14, 0.04, 1.3, yellow, gx+s*0.9, 0, gz, HI, 0); }
    bx(1.95, 0.12, 0.12, yellow, gx, 2.6, gz, HI, 0.01);
    bx(0.18, 0.25, 0.18, dark, gx, 2.36, gz, HI, 0.02);
    rod([gx, 2.36, gz], [gx, 1.05, gz], 0.01, steel, HI, 4);
  }
  // fire extinguishers on the hangar ribs
  for(const z of [-HL/2 + BAY, -HL/2 + 3*BAY, -HL/2 + 5*BAY]) for(const s of [-1,1]){
    cy(0.09, 0.09, 0.5, red, s*(R-0.18), 0.6, z+0.16, HGs, 8);
    bx(0.06, 0.06, 0.1, dark, s*(R-0.1), 0.9, z+0.12, HGs, 0);
  }
  // bench and bin by the ops entrance
  {
    const b = G(-10.0, GY, 6.0, 0);
    bx(1.5, 0.05, 0.4, wood, 0, 0.42, 0, b, 0.01); bx(1.5, 0.35, 0.05, wood, 0, 0.5, 0.2, b, 0.01);
    for(const sx of [-0.65,0.65]) bx(0.06, 0.42, 0.4, steel, sx, 0, 0, b, 0);
    cy(0.22, 0.2, 0.8, odD, 1.1, 0, 0, b, 10); cy(0.24, 0.24, 0.05, blk, 1.1, 0.8, 0, b, 10);
  }
  // extra tie-down rings on each pad
  for(const pz of [-9.5, 9.5]) for(const [tx,tz] of [[-3.2,0],[3.2,0],[-1.2,-3.5],[1.2,3.5]]){
    cy(0.16, 0.16, 0.012, steel, 9.5+tx, GY+0.15, pz+tz, root, 10);
    const r = add(new THREE.TorusGeometry(0.1, 0.02, 5, 10), galv, 9.5+tx, GY+0.162, pz+tz); r.rotation.x = PI/2;
  }
  // gate road edge reflectors
  for(const x of [14.4, 15.4, 16.4]) for(const z of [-3.05, 3.05]){ cy(0.04, 0.05, 0.9, signW, x, GY+0.05, z, root, 6); bx(0.06, 0.12, 0.06, lensA, x, GY+0.75, z, root, 0); }

  // pad number signs
  for(const [pz, n] of [[-9.5, 1], [9.5, 2]]){
    const sg = G(4.6, GY, pz + (pz < 0 ? -3.2 : 3.2), 0);
    for(const sz of [-0.35, 0.35]) cy(0.03, 0.03, 0.9, galv, 0, 0, sz, sg, 6);
    bx(0.05, 0.5, 0.9, team, 0, 0.6, 0, sg, 0.01);
    for(let k=0;k<n;k++) bx(0.02, 0.3, 0.08, signW, -0.035, 0.7, -0.1*(n-1)/2 + k*0.2, sg, 0);
  }
  // jerrycan rack by the pump
  {
    const jr = G(-1.7, GY, 5.9, 0);
    bx(1.6, 0.05, 0.5, steel, 0, 0.0, 0, jr, 0); bx(1.6, 0.04, 0.04, steel, 0, 0.45, 0.25, jr, 0);
    for(const sx of [-0.78, 0.78]) bx(0.04, 0.5, 0.5, steel, sx, 0, 0, jr, 0);
    for(let k=0;k<6;k++){ bx(0.17, 0.45, 0.34, k%3===2 ? red : od, -0.6 + k*0.24, 0.05, 0, jr, 0.02); bx(0.05, 0.05, 0.12, dark, -0.6 + k*0.24, 0.5, 0, jr, 0); }
  }
  // traffic cones marking the GPU parking spot
  for(const [cx_, cz_] of [[5.4,-1.6],[8.1,-1.6],[5.4,-4.6],[8.1,-4.6],[9.2,-2.6],[9.2,-3.8]]){
    bx(0.3, 0.03, 0.3, blk, cx_, GY+0.06, cz_, root, 0);
    cy(0.02, 0.12, 0.5, orange, cx_, GY+0.09, cz_, root, 8);
    cy(0.085, 0.1, 0.1, white, cx_, GY+0.26, cz_, root, 8);
  }
}});
