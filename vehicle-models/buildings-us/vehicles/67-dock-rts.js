// Naval dock (standalone RTS copy): one bold raised concrete quay block that fills the lot, with a
// tall harbour operations building (control tower + radar mast) and a tall rail-mounted portal crane
// fixed to the quay. No ships, vehicles, containers, people or loose props.
// +X = front (shore end / main entrance), +Z = right side, +Y up. Lot 32 x 20 m like the original.
registerVehicle({ id:'dock-rts', name:'Naval dock (standalone)', nation:'United States', role:'Harbour that launches and supports ships', build(K){
  const {THREE, add, box, cyl, frustum, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const water  = M(0x1c3b3d, {roughness:0.35});
  const waterH = M(0x2a5254, {roughness:0.3});
  const conc   = paint(0xa7a49c);
  const concD  = paint(0x8f8c84);
  const concW  = paint(0x77746c);
  const algae  = paint(0x3f4a40);
  const yellow = M(0xe2b524);
  const white  = M(0xeeeeea);
  const blackM = M(0x202020);
  const clad   = paint(0xbcc2c7);     // metal panel cladding
  const cladD  = paint(0x969da3);
  const plinth = paint(0x9e9a91);     // concrete ground storey
  const trim   = paint(0x5f666b);
  const roofM  = paint(0x6d7174);
  const shed   = paint(0xa9b0b5);     // ribbed metal wing
  const doorM  = paint(0x7c8388);
  const craneY = paint(0xdcaa22);     // crane yellow
  const craneW = paint(0xd9d6cc);     // crane house off-white
  const fendP  = paint(0x3a3a3a);
  const steel = mats.steel, dark = mats.dark, rubber = mats.rubber, glass = mats.glass, lamp = mats.lamp;
  const redL = M(0xc0301e), greenL = M(0x3c9a3c);
  const rope = M(0x4a4a48);

  // ---------- helpers ----------
  const R = K.root;
  const B = (w,h,d,mat,x,y,z,p=R,bev=0.04) => add(box(w,h,d,bev), mat, x,y,z, p);
  const C = (r,h,mat,x,y,z,seg=10,p=R) => add(cyl(r,r,h,seg), mat, x,y,z, p);
  const UP = new THREE.Vector3(0,1,0);
  function rod(a,b,r,mat,seg=6){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function beam(a,b,w,h,mat){
    const d = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    const m = add(box(w,L,h,0.03), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  // straight railing from (x0,z0) to (x1,z1) standing on height y
  function railing(x0,z0,x1,z1,y,h=1.05,sp=0.8,mat=steel){
    const L = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(L/sp));
    for(let i=0;i<=n;i++){ const t=i/n; C(0.03, h, mat, x0+(x1-x0)*t, y+h/2, z0+(z1-z0)*t, 5); }
    rod([x0,y+h,z0],[x1,y+h,z1],0.035,mat,5);
    rod([x0,y+h*0.5,z0],[x1,y+h*0.5,z1],0.025,mat,5);
  }
  // window on a face whose normal is ±Z (s = +1/-1), centred at x, bottom at yb
  function winZ(x, yb, w, h, zf, s, mull=true){
    B(w, h, 0.1, glass, x, yb+h/2, zf + s*0.02, R, 0.01);
    B(w+0.2, 0.12, 0.22, trim, x, yb-0.06, zf + s*0.08, R, 0.02);          // sill
    B(w+0.12, 0.1, 0.16, trim, x, yb+h+0.05, zf + s*0.06, R, 0.02);        // head
    if(mull) B(0.07, h, 0.14, trim, x, yb+h/2, zf + s*0.06, R, 0.01);       // mullion
  }
  function winX(z, yb, w, h, xf, s, mull=true){
    B(0.1, h, w, glass, xf + s*0.02, yb+h/2, z, R, 0.01);
    B(0.22, 0.12, w+0.2, trim, xf + s*0.08, yb-0.06, z, R, 0.02);
    B(0.16, 0.1, w+0.12, trim, xf + s*0.06, yb+h+0.05, z, R, 0.02);
    if(mull) B(0.14, h, 0.07, trim, xf + s*0.06, yb+h/2, z, R, 0.01);
  }

  // ---------- key dimensions ----------
  const WT = 0.12;                                  // water surface
  const X0 = -15.2, X1 = 15.2, Z0 = -9.2, Z1 = 9.2; // quay block faces
  const DK = 3.2;                                   // quay deck top

  // ================= WATER SLAB =================
  add(new THREE.BoxGeometry(32, WT, 20), water, 0, WT/2, 0);
  [[-15.6,-6,1.6,0.25,1],[-15.6,4,1.2,0.25,1],[15.6,-5,1.4,0.25,1],[15.6,6,1.0,0.25,1],
   [-10,-9.65,0.25,2.2,0],[2,-9.65,0.25,1.6,0],[9,-9.65,0.25,2.0,0],[-6,9.65,0.25,1.8,0],[6,9.65,0.25,2.4,0]]
    .forEach(([x,z,a,b,v]) => add(new THREE.BoxGeometry(v?a*0.2:b, 0.012, v?a:a), waterH, x, WT+0.006, z));

  // ================= QUAY BLOCK =================
  const QL = X1-X0, QW = Z1-Z0;
  B(QL, DK-0.06, QW, conc, 0, 0.06 + (DK-0.06)/2, 0, R, 0.08);
  B(QL+0.08, 0.55, QW+0.08, algae, 0, WT + 0.2, 0, R, 0.04);                    // tide-line growth
  B(QL+0.4, 0.42, QW+0.4, concD, 0, DK-0.21, 0, R, 0.05);                       // overhanging coping
  B(QL+0.2, 0.3, QW+0.2, concW, 0, DK-0.6, 0, R, 0.03);                         // drip ledge under coping

  // pilasters, team bands, fenders, ladders on the four faces
  const fenderXs = [], panelXs = [];
  for(let x = X0+1.2; x < X1-0.6; x += 2.0) fenderXs.push(x);
  const endZs = []; for(let z = Z0+1.4; z < Z1-0.6; z += 2.1) endZs.push(z);
  // long faces (±Z)
  [-1,1].forEach(s => {
    const zf = s*Z1;
    for(let x = X0+0.2; x < X1; x += 2.0){
      B(0.5, DK-0.75, 0.18, concD, x, 0.1 + (DK-0.75)/2, zf + s*0.07, R, 0.03);   // pilaster
      B(0.6, 0.18, 0.26, concW, x, 0.42, zf + s*0.1, R, 0.02);                    // pilaster foot
    }
    fenderXs.forEach((x,i) => {
      if(i % 2 === 0) fender(x, zf, s, 'z');
      else {
        B(1.3, 0.38, 0.06, team, x, DK-1.35, zf + s*0.03, R, 0.01);              // team band segment
        // drainage scupper with a dark mouth
        B(0.32, 0.22, 0.1, concW, x, DK-2.1, zf + s*0.04, R, 0.02);
        B(0.2, 0.12, 0.06, dark, x, DK-2.12, zf + s*0.08, R, 0.01);
      }
    });
    [-9.2, 8.8].forEach(x => ladder(x + (s>0?0:0), zf, s, 'z'));
  });
  // end faces (±X)
  [-1,1].forEach(s => {
    const xf = s*X1;
    for(let z = Z0+0.35; z < Z1; z += 2.1){
      B(0.18, DK-0.75, 0.5, concD, xf + s*0.07, 0.1 + (DK-0.75)/2, z, R, 0.03);
      B(0.26, 0.18, 0.6, concW, xf + s*0.1, 0.42, z, R, 0.02);
    }
    endZs.forEach((z,i) => {
      if(i % 2 === 0) fender(z, xf, s, 'x');
      else B(0.06, 0.38, 1.3, team, xf + s*0.03, DK-1.35, z, R, 0.01);
    });
    ladder(s > 0 ? 3.55 : -3.55, xf, s, 'x');
  });

  // fender unit: steel mounting plate, rubber cone cell, steel frontal panel with UHMW pads, chains, rubbing strip
  function fender(u, f, s, ax){
    const P = (along, y, out, w, h, d, mat, bev=0.03) => ax==='z'
      ? B(w, h, d, mat, along, y, f + s*out, R, bev)
      : B(d, h, w, mat, f + s*out, y, along, R, bev);
    P(u, DK-1.45, 0.04, 0.95, 1.0, 0.08, steel);
    const cell = ax==='z' ? add(cyl(0.22, 0.36, 0.42, 12), rubber, u, DK-1.45, f + s*0.29)
                          : add(cyl(0.22, 0.36, 0.42, 12), rubber, f + s*0.29, DK-1.45, u);
    if(ax==='z') cell.rotation.x = s*Math.PI/2; else cell.rotation.z = -s*Math.PI/2;
    P(u, DK-1.45, 0.55, 1.2, 1.4, 0.16, fendP);
    P(u - 0.3, DK-1.45, 0.65, 0.4, 1.2, 0.05, blackM, 0.01);
    P(u + 0.3, DK-1.45, 0.65, 0.4, 1.2, 0.05, blackM, 0.01);
    P(u, DK-0.82, 0.6, 1.25, 0.1, 0.18, yellow, 0.01);
    P(u, 0.35 + (DK-2.6)/2, 0.06, 0.32, DK-2.4, 0.14, rubber);                   // rubbing strip below
    // weight chains from the panel top back to the coping
    [-0.45, 0.45].forEach(o => {
      if(ax==='z') rod([u+o, DK-0.8, f + s*0.6], [u+o*1.3, DK-0.42, f + s*0.2], 0.025, steel, 4);
      else rod([f + s*0.6, DK-0.8, u+o], [f + s*0.2, DK-0.42, u+o*1.3], 0.025, steel, 4);
    });
  }
  // recessed steel ladder down the quay face, with grab hoops above the deck
  function ladder(u, f, s, ax){
    const pt = (along, y, out) => ax==='z' ? [along, y, f + s*out] : [f + s*out, y, along];
    [-0.22, 0.22].forEach(o => {
      rod(pt(u+o, 0.15, 0.12), pt(u+o, DK-0.45, 0.12), 0.03, steel, 5);
      rod(pt(u+o, DK-0.45, 0.12), pt(u+o, DK-0.05, 0.3), 0.03, steel, 5);
      rod(pt(u+o, DK-0.05, 0.3), pt(u+o, DK+0.95, 0.05), 0.03, steel, 5);       // grab hoop up over the edge
    });
    for(let y = 0.4; y < DK-0.5; y += 0.3) rod(pt(u-0.22, y, 0.12), pt(u+0.22, y, 0.12), 0.022, steel, 4);
    [0.8, DK-0.9].forEach(y => {                                                  // stand-off brackets
      const a = pt(u, y, 0.0), b = pt(u, y, 0.12);
      if(ax==='z') B(0.5, 0.06, 0.14, steel, a[0], y, (a[2]+b[2])/2, R, 0.01); else B(0.14, 0.06, 0.5, steel, (a[0]+b[0])/2, y, a[2], R, 0.01);
    });
  }

  // ---- deck edge: concrete wheel-guard curb with yellow paint, bollards ----
  [-1,1].forEach(s => {
    B(QL-0.2, 0.24, 0.3, concD, 0, DK+0.12, s*(Z1-0.15), R, 0.03);
    for(let x = X0+0.6; x < X1-0.3; x += 1.0) B(0.55, 0.03, 0.31, yellow, x, DK+0.255, s*(Z1-0.15), R, 0.005);
    B(0.3, 0.24, QW-0.8, concD, s*(X1-0.15), DK+0.12, 0, R, 0.03);
    for(let z = Z0+0.8; z < Z1-0.5; z += 1.0) B(0.31, 0.03, 0.55, yellow, s*(X1-0.15), DK+0.255, z, R, 0.005);
  });
  function bollard(x, z){
    B(0.6, 0.08, 0.6, steel, x, DK+0.04, z, R, 0.02);
    C(0.17, 0.42, dark, x, DK+0.29, z, 10);
    add(cyl(0.26, 0.19, 0.12, 10), dark, x, DK+0.55, z);
    B(0.2, 0.04, 0.2, yellow, x, DK+0.62, z, R, 0.01);
  }
  fenderXs.forEach((x,i) => { if(i % 2 === 0){ bollard(x, Z1-0.75); bollard(x, Z0+0.75); } });
  endZs.forEach((z,i) => { if(i % 2 === 0){ bollard(X0+0.75, z); bollard(X1+(-0.75), z); } });
  // double bitts at the four corners
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([sx,sz]) => {
    const x = sx*(X1-1.0), z = sz*(Z1-1.0);
    B(1.3, 0.1, 0.6, steel, x, DK+0.05, z, R, 0.02);
    [-0.35, 0.35].forEach(o => { C(0.16, 0.5, dark, x+o, DK+0.35, z, 10); add(cyl(0.24, 0.18, 0.1, 10), dark, x+o, DK+0.62, z); });
    rod([x-0.35, DK+0.4, z], [x+0.35, DK+0.4, z], 0.05, dark, 6);
  });

  // ---- deck surface: joints, pits, walkway lines ----
  for(let x = -9; x <= 9; x += 6) B(0.06, 0.015, QW-0.8, concW, x, DK+0.007, 0, R, 0.004);
  B(QL-0.8, 0.015, 0.06, concW, 0, DK+0.007, 1.3, R, 0.004);
  for(let x = X0+1.5; x < X1-1; x += 2.0) B(1.1, 0.014, 0.12, white, x, DK+0.007, 1.55, R, 0.003);   // walkway dashes
  for(let x = X0+1.5; x < 0.5; x += 2.0) B(1.1, 0.014, 0.12, white, x, DK+0.007, -1.5, R, 0.003);
  [[-12.5,0.2],[-7.5,0.2],[-2.5,0.2],[14.0,-5.5],[14.0,-1.0],[-14.2,-5.0],[-14.2,-1.5],[9,1.9],[13,8.8-0.3]].forEach(([x,z]) => {
    B(1.0, 0.03, 0.7, steel, x, DK+0.015, z, R, 0.01);
    B(0.8, 0.035, 0.5, dark, x, DK+0.02, z, R, 0.005);
    B(0.12, 0.04, 0.12, yellow, x+0.38, DK+0.025, z, R, 0.005);
  });
  // shore-power pedestals bolted to the deck along the seaward (-Z) edge
  [-12.4, -8.6, -4.8, -1.0, 4.0, 8.0, 12.0].forEach(x => {
    B(0.5, 0.06, 0.4, steel, x, DK+0.03, Z0+1.35, R, 0.01);
    B(0.4, 0.9, 0.3, M(0x7d858a), x, DK+0.5, Z0+1.35, R, 0.02);
    B(0.44, 0.06, 0.34, trim, x, DK+0.98, Z0+1.35, R, 0.01);
    B(0.06, 0.12, 0.12, greenL, x+0.12, DK+0.82, Z0+1.35-0.16, R, 0.01);
    B(0.18, 0.2, 0.04, dark, x-0.05, DK+0.55, Z0+1.35-0.16, R, 0.01);
  });

  // ================= CRANE RAILS =================
  const RZa = 2.4, RZb = 8.2, RT = DK + 0.18;
  [RZa, RZb].forEach(z => {
    B(QL-0.6, 0.03, 0.8, concW, 0, DK+0.015, z, R, 0.005);
    B(QL-0.8, 0.18, 0.14, steel, 0, DK+0.09, z, R, 0.02);
    B(QL-0.8, 0.04, 0.3, dark, 0, DK+0.02, z, R, 0.01);
    for(let x = X0+0.9; x < X1-0.6; x += 0.8) [-1,1].forEach(o => B(0.2, 0.07, 0.12, dark, x, DK+0.06, z + o*0.16, R, 0.01));
    [-1,1].forEach(o => { for(let x = X0+0.9; x < X1-0.6; x += 0.9) B(0.45, 0.012, 0.07, yellow, x, DK+0.032, z + o*0.36, R, 0.003); });
    [-1,1].forEach(sx => {                                                         // rail end stops with buffers
      const x = sx*(X1-0.75);
      B(0.6, 0.9, 0.9, yellow, x, DK+0.45, z, R, 0.04);
      for(let k=0;k<3;k++) B(0.62, 0.12, 0.92, blackM, x, DK+0.2+k*0.28, z, R, 0.01);
      const bf = C(0.18, 0.4, rubber, x - sx*0.48, DK+0.55, z, 10); bf.rotation.z = Math.PI/2;
    });
  });

  // cable trench covers between the rails, and pad-eye tie-downs in the open deck
  for(let x = X0+1.4; x < X1-1.0; x += 1.5){
    B(1.3, 0.03, 0.6, concW, x, DK+0.015, RZa+1.1, R, 0.008);
    B(0.2, 0.035, 0.08, dark, x - 0.4, DK+0.02, RZa+1.1, R, 0.004);
    B(0.2, 0.035, 0.08, dark, x + 0.4, DK+0.02, RZa+1.1, R, 0.004);
  }
  for(let x = 2.0; x < 14.5; x += 3.0) [4.6, 6.8].forEach(z => {
    B(0.36, 0.04, 0.36, steel, x, DK+0.02, z, R, 0.008);
    const ring = add(new THREE.TorusGeometry(0.12, 0.03, 4, 8), dark, x, DK+0.1, z);
  });

  // ================= HARBOUR OPERATIONS BUILDING =================
  const MX0 = 1.0, MX1 = 12.8, MZ0 = -7.8, MZ1 = 0.6;
  const MW = MX1-MX0, MD = MZ1-MZ0, MCX = (MX0+MX1)/2, MCZ = (MZ0+MZ1)/2;
  const G1 = DK + 3.8;                     // top of concrete ground storey
  const ST = 3.4, NS = 3;                  // upper storeys
  const MT = G1 + ST*NS;                   // main roof (17.2)
  B(MW, 3.8, MD, plinth, MCX, DK + 1.9, MCZ, R, 0.05);
  B(MW-0.2, ST*NS, MD-0.2, clad, MCX, G1 + ST*NS/2, MCZ, R, 0.05);
  B(MW+0.14, 0.28, MD+0.14, trim, MCX, G1, MCZ, R, 0.03);                       // ground-storey cornice
  for(let k=1;k<NS;k++) B(MW-0.08, 0.14, MD-0.08, cladD, MCX, G1 + k*ST, MCZ, R, 0.02);  // floor-line bands
  // parapet walls + coping
  const PH = 0.9;
  B(MW, PH, 0.28, cladD, MCX, MT + PH/2, MZ0+0.14, R, 0.03);
  B(MW, PH, 0.28, cladD, MCX, MT + PH/2, MZ1-0.14, R, 0.03);
  B(0.28, PH, MD-0.5, cladD, MX0+0.14, MT + PH/2, MCZ, R, 0.03);
  B(0.28, PH, MD-0.5, cladD, MX1-0.14, MT + PH/2, MCZ, R, 0.03);
  B(MW+0.12, 0.1, 0.4, trim, MCX, MT + PH + 0.05, MZ0+0.14, R, 0.02);
  B(MW+0.12, 0.1, 0.4, trim, MCX, MT + PH + 0.05, MZ1-0.14, R, 0.02);
  B(0.4, 0.1, MD-0.4, trim, MX0+0.14, MT + PH + 0.05, MCZ, R, 0.02);
  B(0.4, 0.1, MD-0.4, trim, MX1-0.14, MT + PH + 0.05, MCZ, R, 0.02);
  B(MW-0.5, 0.06, MD-0.5, roofM, MCX, MT + 0.03, MCZ, R, 0.01);                  // membrane roof
  // segmented team band on the parapet, all four sides (long sides are ±Z)
  [-1,1].forEach(s => {
    for(let x = MX0+0.9; x < MX1-0.6; x += 1.65) B(1.3, 0.42, 0.05, team, x, MT + 0.45, (s>0?MZ1:MZ0) + s*0.02, R, 0.01);
    for(let z = MZ0+1.0; z < MZ1-0.6; z += 1.65) B(0.05, 0.42, 1.3, team, (s>0?MX1:MX0) + s*0.02, MT + 0.45, z, R, 0.01);
  });
  // corner pilasters (full height)
  [[MX0,MZ0],[MX0,MZ1],[MX1,MZ0],[MX1,MZ1]].forEach(([x,z]) => B(0.45, MT-DK+0.3, 0.45, trim, x, DK + (MT-DK+0.3)/2, z, R, 0.03));

  // windows, upper storeys, long faces (±Z)
  const colX = []; for(let x = MX0+1.0; x < MX1-0.6; x += 1.65) colX.push(x);
  [-1,1].forEach(s => {
    const zf = s>0 ? MZ1-0.1 : MZ0+0.1;
    for(let k=0;k<NS;k++) colX.forEach(x => winZ(x, G1 + k*ST + 0.85, 1.2, 1.75, zf, s));
    // vertical panel seams between window columns
    colX.forEach((x,i) => { if(i < colX.length-1) B(0.06, ST*NS-0.2, 0.05, cladD, x + 0.825, G1 + ST*NS/2, zf + s*0.02, R, 0.01); });
    // ground storey windows (concrete storey)
    const zg = s>0 ? MZ1 : MZ0;
    colX.forEach((x,i) => { if(!(s>0 && i===4)) winZ(x, DK + 1.1, 1.0, 1.6, zg, s); });
  });
  // sunshade fins over the upper-storey windows (long faces and front)
  [-1,1].forEach(s => { const zf = s>0 ? MZ1-0.1 : MZ0+0.1; for(let k=0;k<NS;k++) colX.forEach(x => B(1.4, 0.06, 0.5, cladD, x, G1 + k*ST + 2.78, zf + s*0.22, R, 0.01)); });
  for(let k=0;k<NS;k++) [-6.7, -5.05, -3.4, -1.75, -0.1].forEach(z => B(0.5, 0.06, 1.4, cladD, MX1 - 0.1 + 0.22, G1 + k*ST + 2.78, z, R, 0.01));
  // personnel door on the +Z ground storey (facing the crane rails)
  B(1.2, 2.3, 0.1, doorM, colX[4], DK + 1.15, MZ1 + 0.03, R, 0.01);
  B(1.45, 0.14, 0.22, trim, colX[4], DK + 2.38, MZ1 + 0.08, R, 0.02);
  B(1.8, 0.1, 1.0, trim, colX[4], DK + 2.9, MZ1 + 0.5, R, 0.02);                // small canopy
  [-0.8, 0.8].forEach(o => rod([colX[4]+o, DK+2.86, MZ1+0.95], [colX[4]+o, DK+3.6, MZ1+0.02], 0.025, steel, 4));
  B(0.06, 0.06, 0.04, steel, colX[4]+0.4, DK + 1.1, MZ1 + 0.1, R, 0.005);
  // front face (+X): windows on upper storeys, main entrance on the ground storey
  const colZ = [-6.7, -5.05, -3.4, -1.75, -0.1];
  for(let k=0;k<NS;k++) colZ.forEach(z => winX(z, G1 + k*ST + 0.85, 1.2, 1.75, MX1-0.1, 1));
  [-6.7, -5.05].forEach(z => winX(z, DK + 1.1, 1.0, 1.6, MX1, 1));
  // main entrance: glass double door, team surround, canopy on brackets
  const EZ = -2.4;
  B(0.1, 2.5, 2.2, glass, MX1+0.02, DK + 1.25, EZ, R, 0.01);
  B(0.14, 2.5, 0.08, trim, MX1+0.06, DK + 1.25, EZ, R, 0.01);
  B(0.12, 2.9, 0.22, team, MX1+0.05, DK + 1.45, EZ - 1.2, R, 0.01);
  B(0.12, 2.9, 0.22, team, MX1+0.05, DK + 1.45, EZ + 1.2, R, 0.01);
  B(0.12, 0.3, 2.62, team, MX1+0.05, DK + 2.75, EZ, R, 0.01);
  B(1.6, 0.18, 3.4, trim, MX1+0.8, DK + 3.25, EZ, R, 0.03);
  [-1.5, 1.5].forEach(o => rod([MX1+1.5, DK+3.2, EZ+o], [MX1+0.02, DK+3.9, EZ+o], 0.035, steel, 5));
  B(1.2, 0.04, 2.6, lamp, MX1+0.8, DK + 3.15, EZ, R, 0.005);
  B(0.06, 0.5, 2.0, white, MX1+0.03, DK + 3.55, EZ - 0.05, R, 0.01);            // blank sign panel
  B(1.6, 0.16, 3.0, concD, MX1+0.8, DK+0.08, EZ, R, 0.02);                       // entrance step
  B(0.8, 0.14, 2.6, concD, MX1+0.4, DK+0.2, EZ, R, 0.02);
  [-1.6, 1.6].forEach(o => { C(0.1, 0.9, yellow, MX1+1.5, DK+0.45, EZ+o, 8); });  // bollards built into the step
  // -X face (above the wing roof): windows on the top storeys
  for(let k=1;k<NS;k++) colZ.forEach(z => winX(z, G1 + k*ST + 0.85, 1.2, 1.75, MX0+0.1, -1));
  [0, 1].forEach(k => winX(-0.9, (k? G1 + 0.85 : DK + 1.1), 1.0, 1.6, k ? MX0+0.1 : MX0, -1));

  // downpipes at the four corners with wall brackets
  [[MX0+0.4, MZ0-0.12],[MX1-0.4, MZ0-0.12],[MX0+0.4, MZ1+0.12],[MX1-0.4, MZ1+0.12]].forEach(([x,z]) => {
    if(x < MX0 + 1 && z < 0) return;                                             // hidden by the wing
    C(0.09, MT-DK-0.1, cladD, x, DK + (MT-DK-0.1)/2 + 0.05, z, 8);
    B(0.3, 0.2, 0.3, cladD, x, MT+0.1, z, R, 0.02);                              // scupper head
    for(let y = DK+2; y < MT; y += 3.4) B(0.26, 0.06, 0.14, trim, x, y, z - Math.sign(z)*0.03, R, 0.01);
    B(0.3, 0.12, 0.3, cladD, x, DK+0.06, z, R, 0.02);                            // shoe
  });
  // wall floodlights on the long faces
  [-1,1].forEach(s => [MX0+2.6, MX1-2.6].forEach(x => {
    const z = (s>0?MZ1:MZ0);
    B(0.12, 0.3, 0.12, steel, x, G1 - 0.6, z + s*0.05, R, 0.01);
    B(0.5, 0.22, 0.4, trim, x, G1 - 0.4, z + s*0.3, R, 0.02);
    B(0.42, 0.04, 0.32, lamp, x, G1 - 0.52, z + s*0.3, R, 0.005);
  }));

  // ---- external steel fire stair on the front face (+X) ----
  const SX0 = MX1 + 0.12, SW = 1.25, SXc = SX0 + SW/2;     // stair occupies x 12.92..14.17
  const SZs = -7.5, SZe = -3.9;                             // flight runs along z
  const levels = [DK, G1, G1+ST, G1+2*ST];
  for(let k=0;k<levels.length-1;k++){
    const y0 = levels[k], y1 = levels[k+1], ym = (y0+y1)/2;
    // two flights per storey: up along +z to a mid landing, back along -z to the floor landing
    const flights = [[SZs+0.9, SZe-0.9, y0, ym], [SZe-0.9, SZs+0.9, ym, y1]];
    flights.forEach(([za, zb, ya, yb], fi) => {
      const xo = fi ? SXc + 0.0 : SXc;
      const n = Math.round((yb-ya)/0.19), dz = (zb-za)/n, dy = (yb-ya)/n;
      const xw = fi ? SX0 + SW*0.75 : SX0 + SW*0.25, ww = SW*0.48;
      for(let i=0;i<n;i++) B(ww, 0.05, Math.abs(dz)+0.04, steel, xw, ya + dy*(i+1) - 0.03, za + dz*(i+0.5), R, 0.01);
      [-1,1].forEach(o => beam([xw + o*ww/2, ya - 0.05, za], [xw + o*ww/2, yb - 0.05, zb], 0.06, 0.22, trim));
      rod([xw + (fi? 1: -1)*ww/2, ya + 1.0, za], [xw + (fi? 1: -1)*ww/2, yb + 1.0, zb], 0.03, yellow, 5);
    });
    // mid landing (far end, z = SZe) and floor landing (z = SZs)
    B(SW, 0.1, 1.0, steel, SXc, ym - 0.05, SZe - 0.45, R, 0.02);
    B(SW, 0.1, 1.0, steel, SXc, y1 - 0.05, SZs + 0.45, R, 0.02);
    railing(SX0+SW, SZe-0.95, SX0+SW, SZe+0.05, ym, 1.0, 0.5, yellow);
    railing(SX0+SW, SZs+0.95, SX0+SW, SZs-0.05, y1, 1.0, 0.5, yellow);
    // landing brackets back to the wall
    beam([MX1, ym - 0.3, SZe - 0.45], [SX0 + SW, ym - 0.1, SZe - 0.45], 0.08, 0.12, trim);
    beam([MX1, y1 - 0.3, SZs + 0.45], [SX0 + SW, y1 - 0.1, SZs + 0.45], 0.08, 0.12, trim);
    // exit door at each floor landing
    B(0.1, 2.2, 1.0, doorM, MX1 + 0.03, y1 + 1.1, SZs + 0.45, R, 0.01);
    B(0.18, 0.12, 1.2, trim, MX1 + 0.08, y1 + 2.26, SZs + 0.45, R, 0.01);
  }
  // stair posts to the deck
  [[SX0+0.05, SZs-0.02],[SX0+SW-0.05, SZs-0.02],[SX0+0.05, SZe+0.02],[SX0+SW-0.05, SZe+0.02]].forEach(([x,z]) =>
    B(0.12, levels[3]-DK, 0.12, trim, x, DK + (levels[3]-DK)/2, z, R, 0.01));

  // ---- roof equipment on the main block ----
  function hvac(x, z, w=2.2, d=1.5){
    B(w+0.2, 0.12, 0.2, steel, x, MT+0.12, z-d/2+0.2, R, 0.01);
    B(w+0.2, 0.12, 0.2, steel, x, MT+0.12, z+d/2-0.2, R, 0.01);
    B(w, 1.05, d, M(0xc9ccc8), x, MT+0.7, z, R, 0.04);
    [-w/4, w/4].forEach(o => {
      C(0.42, 0.08, dark, x+o, MT+1.26, z, 14);
      add(new THREE.TorusGeometry(0.42, 0.04, 4, 14), steel, x+o, MT+1.3, z).rotation.x = Math.PI/2;
      B(0.82, 0.03, 0.05, steel, x+o, MT+1.31, z, R, 0.005);
    });
    for(let k=0;k<5;k++) B(0.04, 0.6, d*0.8, trim, x - w/2 - 0.01, MT+0.65, z, R, 0.005).position.x += 0;
    for(let k=0;k<6;k++) B(w*0.14, 0.05, 0.03, trim, x - w*0.4 + k*w*0.16, MT+0.7, z + d/2 + 0.01, R, 0.004);
  }
  hvac(10.4, -2.0); hvac(10.4, -5.6); hvac(5.0, -6.3, 2.6, 1.4);
  [[8.0,-0.6],[8.0,-7.0],[12.0,-0.6],[2.0,-7.0],[7.4,-4.2]].forEach(([x,z]) => {      // mushroom vents
    C(0.14, 0.5, steel, x, MT+0.25, z, 8);
    add(cyl(0.3, 0.3, 0.12, 10), steel, x, MT+0.55, z);
  });
  B(1.0, 0.4, 1.0, cladD, 8.3, MT+0.2, -2.8, R, 0.03); B(1.1, 0.06, 1.1, trim, 8.3, MT+0.42, -2.8, R, 0.01);   // roof hatch
  // satellite dish on a tripod mount
  {
    const dx = 11.8, dz = -7.0;
    B(0.8, 0.1, 0.8, steel, dx, MT+0.05, dz, R, 0.01);
    C(0.07, 1.1, steel, dx, MT+0.6, dz, 8);
    B(0.3, 0.3, 0.3, steel, dx, MT+1.2, dz, R, 0.02);
    const dish = add(cyl(0.8, 0.2, 0.3, 16), M(0xe8e8e4), dx-0.15, MT+1.45, dz); dish.rotation.z = 0.9;
    const fa = rod([dx-0.2, MT+1.5, dz], [dx-0.85, MT+1.95, dz], 0.025, steel, 4);
    add(new THREE.SphereGeometry(0.08, 6, 4), dark, dx-0.85, MT+1.95, dz);
  }

  // ================= CONTROL TOWER =================
  const TX0 = 2.0, TX1 = 6.8, TZ0 = -4.0, TZ1 = 0.45;
  const TCX = (TX0+TX1)/2, TCZ = (TZ0+TZ1)/2, TW = TX1-TX0, TD = TZ1-TZ0;
  const TS = 3.9, TT = MT + TS*2;                       // shaft top (25.0)
  B(TW, TS*2, TD, clad, TCX, MT + TS, TCZ, R, 0.05);
  B(TW+0.12, 0.14, TD+0.12, cladD, TCX, MT + TS, TCZ, R, 0.02);
  [[TX0,TZ0],[TX0,TZ1],[TX1,TZ0],[TX1,TZ1]].forEach(([x,z]) => B(0.4, TS*2, 0.4, trim, x, MT + TS, z, R, 0.03));
  [-1,1].forEach(s => {
    const zf = s>0 ? TZ1 : TZ0;
    for(let k=0;k<2;k++) [TCX-1.4, TCX, TCX+1.4].forEach(x => winZ(x, MT + k*TS + 1.0, 0.95, 1.9, zf, s));
    const xf = s>0 ? TX1 : TX0;
    for(let k=0;k<2;k++) [TCZ-1.3, TCZ+0.0, TCZ+1.3].forEach(z => {
      if(s>0 && Math.abs(z - TCZ) < 0.5) return;        // ladder on the +X face
      winX(z, MT + k*TS + 1.0, 0.85, 1.9, xf, s);
    });
  });
  // team band around the top of the shaft (each side)
  [-1,1].forEach(s => {
    [TCX-1.5, TCX, TCX+1.5].forEach(x => B(1.25, 0.45, 0.05, team, x, TT - 0.45, (s>0?TZ1:TZ0) + s*0.02, R, 0.01));
    [TCZ-1.4, TCZ, TCZ+1.4].forEach(z => B(0.05, 0.45, 1.15, team, (s>0?TX1:TX0) + s*0.02, TT - 0.45, z, R, 0.01));
  });
  // caged ladder up the +X face from the main roof to the catwalk
  {
    const lx = TX1 + 0.18, lz = TCZ;
    [-0.25, 0.25].forEach(o => rod([lx, MT+0.05, lz+o], [lx, TT+1.3, lz+o], 0.03, steel, 5));
    for(let y = MT+0.35; y < TT+0.1; y += 0.3) rod([lx, y, lz-0.25], [lx, y, lz+0.25], 0.02, steel, 4);
    for(let y = MT+2.4; y < TT+0.6; y += 0.75){
      const hp = add(new THREE.TorusGeometry(0.38, 0.025, 4, 12, Math.PI), steel, lx, y, lz);
      hp.rotation.x = Math.PI/2; hp.rotation.z = -Math.PI/2;
    }
    [-0.32, 0, 0.32].forEach(o => {
      const zz = lz + o, xx = lx + Math.sqrt(Math.max(0, 0.38*0.38 - o*o));
      rod([xx, MT+2.4, zz], [xx, TT+0.25, zz], 0.02, steel, 4);
    });
    [MT+1.5, MT+4.5, TT-1.0].forEach(y => B(0.22, 0.06, 0.6, steel, TX1+0.09, y, lz, R, 0.01));
  }
  // catwalk deck and railing around the cab
  const CW = 7.6, CYb = TT, CY0 = TT + 0.4;
  B(CW, 0.4, CW, cladD, TCX, CYb + 0.2, TCZ, R, 0.04);
  B(CW+0.06, 0.12, CW+0.06, trim, TCX, CYb + 0.06, TCZ, R, 0.02);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz]) =>                                    // catwalk knee braces
    beam([TCX + sx*(TW/2), CYb - 1.4, TCZ + sz*(TD/2)], [TCX + sx*(CW/2-0.4), CYb + 0.02, TCZ + sz*(CW/2-0.4)], 0.12, 0.12, trim));
  {
    const h = CW/2 - 0.12;
    railing(TCX-h, TCZ-h, TCX+h, TCZ-h, CY0, 1.05, 0.7);
    railing(TCX+h, TCZ-h, TCX+h, TCZ-0.45, CY0, 1.05, 0.7);
    railing(TCX+h, TCZ+0.45, TCX+h, TCZ+h, CY0, 1.05, 0.7);
    railing(TCX+h, TCZ+h, TCX-h, TCZ+h, CY0, 1.05, 0.7);
    railing(TCX-h, TCZ+h, TCX-h, TCZ-h, CY0, 1.05, 0.7);
  }
  // control cab: solid sill band, flared glass, mullions, roof with team fascia
  const cb = 2.9, ct = 3.3, CG0 = CY0 + 0.7, CG1 = CG0 + 2.5;
  B(cb*2, 0.72, cb*2, trim, TCX, CY0 + 0.35, TCZ, R, 0.03);
  const sq = h => [[TCX-h,TCZ-h],[TCX+h,TCZ-h],[TCX+h,TCZ+h],[TCX-h,TCZ+h]];
  frustum(sq(cb), sq(ct), CG0 - 0.02, CG1, glass);
  {
    const bot = sq(cb+0.04), top = sq(ct+0.04);
    for(let i=0;i<4;i++){
      const j = (i+1)%4;
      for(let k=0;k<6;k++){
        const t = k/6;
        const pb = [bot[i][0]+(bot[j][0]-bot[i][0])*t, bot[i][1]+(bot[j][1]-bot[i][1])*t];
        const pt = [top[i][0]+(top[j][0]-top[i][0])*t, top[i][1]+(top[j][1]-top[i][1])*t];
        rod([pb[0], CG0, pb[1]], [pt[0], CG1, pt[1]], k ? 0.05 : 0.09, trim, 5);
      }
    }
  }
  const RF0 = CG1;
  B(7.4, 0.55, 7.4, cladD, TCX, RF0 + 0.27, TCZ, R, 0.05);
  B(7.0, 0.2, 7.0, trim, TCX, RF0 + 0.65, TCZ, R, 0.03);
  [-1,1].forEach(s => {
    [TCX-2.4, TCX, TCX+2.4].forEach(x => B(2.0, 0.36, 0.05, team, x, RF0 + 0.28, TCZ + s*3.72, R, 0.01));
    [TCZ-2.4, TCZ, TCZ+2.4].forEach(z => B(0.05, 0.36, 2.0, team, TCX + s*3.72, RF0 + 0.28, z, R, 0.01));
  });
  const RT0 = RF0 + 0.75;                     // cab roof top
  railing(TCX-3.4, TCZ-3.4, TCX+3.4, TCZ-3.4, RT0, 0.9, 0.85);
  railing(TCX+3.4, TCZ-3.4, TCX+3.4, TCZ+3.4, RT0, 0.9, 0.85);
  railing(TCX+3.4, TCZ+3.4, TCX-3.4, TCZ+3.4, RT0, 0.9, 0.85);
  railing(TCX-3.4, TCZ+3.4, TCX-3.4, TCZ-3.4, RT0, 0.9, 0.85);
  // whip antennas and an anemometer on the cab roof corners
  [[-1,-1],[1,1]].forEach(([sx,sz]) => {
    const x = TCX + sx*2.8, z = TCZ + sz*2.8;
    B(0.3, 0.2, 0.3, steel, x, RT0+0.1, z, R, 0.01);
    add(cyl(0.015, 0.04, 3.6, 5), dark, x, RT0+2.0, z);
  });
  {
    const x = TCX + 2.8, z = TCZ - 2.8;
    B(0.3, 0.2, 0.3, steel, x, RT0+0.1, z, R, 0.01);
    C(0.04, 2.0, steel, x, RT0+1.1, z, 6);
    rod([x-0.4, RT0+2.1, z], [x+0.4, RT0+2.1, z], 0.02, steel, 4);
    rod([x, RT0+2.1, z-0.4], [x, RT0+2.1, z+0.4], 0.02, steel, 4);
    [[x-0.4,z],[x+0.4,z],[x,z-0.4],[x,z+0.4]].forEach(([a,b]) => add(new THREE.SphereGeometry(0.07, 6, 4), steel, a, RT0+2.1, b));
  }
  // lattice radar mast
  {
    const yb = RT0, yt = RT0 + 5.0, hb = 0.9, ht = 0.45;
    B(2.2, 0.25, 2.2, trim, TCX, yb + 0.12, TCZ, R, 0.03);
    const cor = (h, y) => [[TCX-h, y, TCZ-h],[TCX+h, y, TCZ-h],[TCX+h, y, TCZ+h],[TCX-h, y, TCZ+h]];
    const cb0 = cor(hb, yb+0.2), ct0 = cor(ht, yt);
    for(let i=0;i<4;i++) rod(cb0[i], ct0[i], 0.07, craneW, 6);
    const lv = 4;
    for(let l=0;l<lv;l++){
      const t0 = l/lv, t1 = (l+1)/lv;
      const y0 = yb + 0.2 + (yt - yb - 0.2)*t0, y1 = yb + 0.2 + (yt - yb - 0.2)*t1;
      const a = cor(hb + (ht-hb)*t0, y0), b = cor(hb + (ht-hb)*t1, y1);
      for(let i=0;i<4;i++){
        const j = (i+1)%4;
        rod(a[i], b[j], 0.03, craneW, 4);
        rod(a[j], b[i], 0.03, craneW, 4);
        rod(b[i], b[j], 0.035, craneW, 4);
      }
    }
    B(1.6, 0.14, 1.6, steel, TCX, yt + 0.07, TCZ, R, 0.02);
    railing(TCX-0.75, TCZ-0.75, TCX+0.75, TCZ-0.75, yt+0.14, 0.7, 0.75);
    railing(TCX+0.75, TCZ+0.75, TCX-0.75, TCZ+0.75, yt+0.14, 0.7, 0.75);
    C(0.22, 0.5, dark, TCX, yt + 0.39, TCZ, 10);                                // radar pedestal
    B(0.6, 0.3, 0.5, trim, TCX, yt + 0.78, TCZ, R, 0.03);                        // turning unit
    const ar = B(4.2, 0.42, 0.26, white, TCX, yt + 1.15, TCZ, R, 0.04);          // slotted array antenna
    ar.rotation.y = 0.5;
    const ab = B(3.8, 0.12, 0.34, steel, TCX, yt + 0.95, TCZ, R, 0.02); ab.rotation.y = 0.5;
    // top pole with red aviation light, and two yardarm whips
    C(0.05, 2.0, steel, TCX + 0.6, yt + 1.14, TCZ + 0.6, 6);
    add(new THREE.SphereGeometry(0.12, 8, 6), redL, TCX + 0.6, yt + 2.2, TCZ + 0.6);
    rod([TCX-0.45, yt-1.0, TCZ-0.45], [TCX-1.5, yt-0.85, TCZ-1.5], 0.035, steel, 4);
    add(cyl(0.012, 0.03, 2.2, 4), dark, TCX-1.5, yt + 0.2, TCZ-1.5);
    add(new THREE.SphereGeometry(0.07, 6, 4), greenL, TCX+0.6, yt-0.8, TCZ+0.6).position.x = TCX + ht + 0.02;
  }

  // ================= LOW WING (stores + workshop), joined to the main block =================
  const WX0 = -13.6, WX1 = MX0, WZ0 = MZ0, WZ1 = -2.2;
  const WWd = WX1-WX0, WD = WZ1-WZ0, WCX = (WX0+WX1)/2, WCZ = (WZ0+WZ1)/2;
  const WG = DK + 3.8, WT2 = WG + 3.4;                   // 10.4
  B(WWd, 3.8, WD, plinth, WCX, DK + 1.9, WCZ, R, 0.05);
  B(WWd-0.16, 3.4, WD-0.16, shed, WCX, WG + 1.7, WCZ, R, 0.04);
  B(WWd+0.12, 0.24, WD+0.12, trim, WCX, WG, WCZ, R, 0.03);
  B(WWd, 0.7, 0.26, cladD, WCX, WT2 + 0.35, WZ0+0.13, R, 0.03);
  B(WWd, 0.7, 0.26, cladD, WCX, WT2 + 0.35, WZ1-0.13, R, 0.03);
  B(0.26, 0.7, WD-0.5, cladD, WX0+0.13, WT2 + 0.35, WCZ, R, 0.03);
  B(WWd+0.1, 0.08, 0.36, trim, WCX, WT2 + 0.74, WZ0+0.13, R, 0.02);
  B(WWd+0.1, 0.08, 0.36, trim, WCX, WT2 + 0.74, WZ1-0.13, R, 0.02);
  B(0.36, 0.08, WD-0.4, trim, WX0+0.13, WT2 + 0.74, WCZ, R, 0.02);
  B(WWd-0.4, 0.05, WD-0.4, roofM, WCX, WT2 + 0.025, WCZ, R, 0.01);
  // ribbed metal on the upper storey (vertical ribs), both long faces and the end
  [-1,1].forEach(s => {
    const zf = s>0 ? WZ1-0.08 : WZ0+0.08;
    for(let x = WX0+0.35; x < WX1-0.2; x += 0.55) B(0.08, 3.3, 0.06, cladD, x, WG + 1.7, zf + s*0.02, R, 0.01);
  });
  for(let z = WZ0+0.35; z < WZ1-0.2; z += 0.55) B(0.06, 3.3, 0.08, cladD, WX0+0.06, WG + 1.7, z, R, 0.01);
  // ribbon windows on the upper storey and team band on the parapet
  [-1,1].forEach(s => {
    const zf = s>0 ? WZ1-0.08 : WZ0+0.08;
    for(let x = WX0+1.3; x < WX1-0.8; x += 2.2) winZ(x, WG + 1.0, 1.6, 1.3, zf + s*0.04, s);
    for(let x = WX0+1.2; x < WX1-0.6; x += 1.8) B(1.4, 0.36, 0.05, team, x, WT2 + 0.35, (s>0?WZ1:WZ0) + s*0.02, R, 0.01);
  });
  [WCZ-1.4, WCZ+1.4].forEach(z => B(0.05, 0.36, 1.4, team, WX0 - 0.02, WT2 + 0.35, z, R, 0.01));
  // -Z (seaward) ground storey windows, -X end door + windows
  for(let x = WX0+1.4; x < WX1-0.8; x += 2.2) winZ(x, DK + 1.1, 1.1, 1.5, WZ0, -1);
  winX(WCZ - 1.6, WG + 1.0, 1.2, 1.3, WX0+0.02, -1);
  winX(WCZ + 1.6, WG + 1.0, 1.2, 1.3, WX0+0.02, -1);
  B(0.1, 2.3, 1.1, doorM, WX0 - 0.03, DK + 1.15, WCZ, R, 0.01);
  B(0.22, 0.12, 1.3, trim, WX0 - 0.08, DK + 2.38, WCZ, R, 0.01);
  winX(WCZ - 1.7, DK + 1.1, 1.0, 1.5, WX0, -1); winX(WCZ + 1.7, DK + 1.1, 1.0, 1.5, WX0, -1);
  // workshop roller doors on the +Z face (facing the crane rails)
  [-11.2, -7.0, -2.8].forEach(x => {
    const zf = WZ1;
    B(3.4, 3.1, 0.1, doorM, x, DK + 1.55, zf + 0.03, R, 0.01);
    for(let k=1;k<9;k++) B(3.36, 0.04, 0.05, trim, x, DK + k*0.34, zf + 0.08, R, 0.005);
    [-1,1].forEach(o => B(0.16, 3.3, 0.16, trim, x + o*1.78, DK + 1.65, zf + 0.08, R, 0.01));
    B(3.9, 0.5, 0.5, cladD, x, DK + 3.35, zf + 0.25, R, 0.03);                  // roller housing
    B(0.9, 0.16, 0.06, yellow, x, DK + 0.2, zf + 0.09, R, 0.01);                 // kick strip
    B(0.3, 0.22, 0.2, trim, x + 2.1, DK + 1.4, zf + 0.1, R, 0.01);               // control box
    B(0.4, 0.28, 0.35, trim, x, DK + 3.85, zf + 0.25, R, 0.02);                  // light over door
    B(0.3, 0.04, 0.26, lamp, x, DK + 3.7, zf + 0.3, R, 0.005);
    [-1,1].forEach(o => { C(0.11, 1.0, yellow, x + o*1.95, DK + 0.5, zf + 0.25, 8); C(0.12, 0.08, blackM, x + o*1.95, DK + 0.75, zf + 0.25, 8); });
  });
  // roof: ridge ventilators and skylights on the wing
  for(let x = WX0+1.6; x < WX1-1.0; x += 2.4){
    B(1.6, 0.18, 1.0, cladD, x, WT2 + 0.12, WCZ + 1.2, R, 0.02);
    B(1.4, 0.32, 0.8, M(0x9fd0e0, {roughness:0.3}), x, WT2 + 0.35, WCZ + 1.2, R, 0.05);
    C(0.22, 0.45, steel, x + 0.6, WT2 + 0.24, WCZ - 1.3, 10);
    add(new THREE.ConeGeometry(0.34, 0.25, 10), steel, x + 0.6, WT2 + 0.58, WCZ - 1.3);
  }
  // downpipes on the wing's seaward face
  [WX0+0.4, WCX].forEach(x => {
    C(0.08, WT2-DK, cladD, x, DK + (WT2-DK)/2, WZ0 - 0.12, 8);
    for(let y = DK+1.5; y < WT2; y += 2.6) B(0.24, 0.06, 0.12, trim, x, y, WZ0 - 0.06, R, 0.01);
  });

  // ================= RAIL-MOUNTED PORTAL CRANE =================
  const CX = -3.35, CZ = (RZa + RZb)/2;            // centre 5.3
  const LS = 3.0;
  const LX = [CX-LS, CX+LS], LZ = [RZa, RZb];
  const FT = RT + 1.2;                             // top of bogie feet
  const PB = DK + 11.0;                            // underside of portal girders (14.2)
  const PG = PB + 1.4;                             // top of portal (15.6)
  // bogies
  LX.forEach(lx => LZ.forEach(lz => {
    const wy = RT + 0.33;
    [-0.6, 0.6].forEach(o => {
      const w = C(0.33, 0.24, dark, lx+o, wy, lz, 14); w.rotation.x = Math.PI/2;
      [-1,1].forEach(sz => { const h = C(0.12, 0.1, steel, lx+o, wy, lz + sz*0.24, 8); h.rotation.x = Math.PI/2; });
    });
    [-1,1].forEach(sz => B(2.0, 0.7, 0.08, craneY, lx, wy + 0.1, lz + sz*0.17, R, 0.02));
    B(2.1, 0.18, 0.55, craneY, lx, wy + 0.5, lz, R, 0.02);
    B(1.1, FT - (wy + 0.59), 0.9, craneY, lx, (FT + wy + 0.59)/2, lz, R, 0.03);
    [-1,1].forEach(o => B(0.12, 0.35, 0.4, blackM, lx + o*1.04, RT + 0.3, lz, R, 0.01));   // rail sweepers
    B(0.5, 0.42, 0.4, trim, lx, wy + 0.2, lz + (lz > CZ ? 0.42 : -0.42), R, 0.02);          // drive motor
    C(0.12, 0.3, steel, lx, wy + 0.2, lz + (lz > CZ ? 0.22 : -0.22), 8).rotation.x = Math.PI/2;
  }));
  // legs with stiffener bands
  LX.forEach(lx => LZ.forEach(lz => {
    B(0.85, PB - FT + 0.2, 0.85, craneY, lx, (PB + FT)/2, lz, R, 0.04);
    for(let y = FT + 1.0; y < PB - 0.4; y += 1.3) B(0.95, 0.1, 0.95, craneY, lx, y, lz, R, 0.02);
  }));
  // sill beams and X-bracing in the two rail planes
  LZ.forEach(lz => {
    B(2*LS - 0.8, 0.6, 0.6, craneY, CX, FT + 0.6, lz, R, 0.03);
    beam([LX[0]+0.4, FT + 0.9, lz], [LX[1]-0.4, PB - 0.5, lz], 0.3, 0.3, craneY);
    beam([LX[1]-0.4, FT + 0.9, lz], [LX[0]+0.4, PB - 0.5, lz], 0.3, 0.3, craneY);
    B(2*LS - 0.8, 0.35, 0.35, craneY, CX, (FT + PB)/2 + 0.2, lz, R, 0.02);
  });
  // portal girders (along z) and end beams (along x), knee braces
  LX.forEach(lx => {
    B(1.0, PG - PB, (RZb - RZa) + 1.0, craneY, lx, (PB + PG)/2, CZ, R, 0.05);
    [-1,1].forEach(s => beam([lx, PB - 2.6, CZ + s*(CZ - RZa) - s*0.35], [lx, PB + 0.05, CZ + s*(CZ - RZa - 2.0)], 0.35, 0.35, craneY));
  });
  LZ.forEach(lz => B(2*LS + 1.0, 1.0, 0.9, craneY, CX, PB + 0.5 + 0.4, lz, R, 0.04));
  // portal deck with grating and railing
  B(2*LS + 1.6, 0.25, (RZb - RZa) + 1.2, trim, CX, PG + 0.12, CZ, R, 0.03);
  for(let x = CX - LS; x <= CX + LS + 0.01; x += 0.6) B(0.04, 0.02, (RZb - RZa) + 1.0, dark, x, PG + 0.25, CZ, R, 0.004);
  {
    const hx = LS + 0.7, hz = (RZb - RZa)/2 + 0.5;
    railing(CX-hx, CZ-hz, CX+hx, CZ-hz, PG + 0.25, 1.05, 0.8, yellow);
    railing(CX+hx, CZ-hz, CX+hx, CZ+hz, PG + 0.25, 1.05, 0.8, yellow);
    railing(CX+hx, CZ+hz, CX-hx, CZ+hz, PG + 0.25, 1.05, 0.8, yellow);
    railing(CX-hx, CZ+hz, CX-hx, CZ+0.8, PG + 0.25, 1.05, 0.8, yellow);
    railing(CX-hx, CZ-0.8, CX-hx, CZ-hz, PG + 0.25, 1.05, 0.8, yellow);
  }
  // floodlights under the portal deck corners
  [[-1,-1],[1,1],[-1,1],[1,-1]].forEach(([sx,sz]) => {
    const x = CX + sx*(LS + 0.5), z = CZ + sz*((RZb - RZa)/2 + 0.45);
    B(0.12, 0.4, 0.12, steel, x, PG - 0.15, z, R, 0.01);
    const f = B(0.55, 0.3, 0.4, trim, x, PG - 0.45, z + sz*0.15, R, 0.02); f.rotation.x = sz*0.4;
    const fl = B(0.45, 0.04, 0.3, lamp, x, PG - 0.62, z + sz*0.2, R, 0.005); fl.rotation.x = sz*0.4;
  });
  // slewing ring
  const SR0 = PG + 0.25;
  C(2.0, 0.6, dark, CX, SR0 + 0.3, CZ, 20);
  add(new THREE.TorusGeometry(2.02, 0.08, 4, 24), steel, CX, SR0 + 0.3, CZ).rotation.x = Math.PI/2;
  // revolving superstructure: base frame, machinery house, counterweight
  const HB = SR0 + 0.6, HH = 3.8, HT = HB + 0.4 + HH;
  const HX0 = CX - 2.6, HX1 = CX + 3.4, HCX = (HX0 + HX1)/2, HW = 3.8;
  B(HX1 - HX0 + 1.2, 0.4, HW + 0.2, craneY, HCX + 0.6, HB + 0.2, CZ, R, 0.03);
  B(HX1 - HX0, HH, HW, craneW, HCX, HB + 0.4 + HH/2, CZ, R, 0.05);
  B(HX1 - HX0 + 0.12, 0.16, HW + 0.12, trim, HCX, HT, CZ, R, 0.02);
  B(1.4, 2.6, HW + 0.2, concD, HX1 + 0.7, HB + 0.4 + 1.3, CZ, R, 0.04);         // counterweight
  for(let k=0;k<4;k++) B(1.42, 0.05, HW + 0.22, concW, HX1 + 0.7, HB + 0.9 + k*0.55, CZ, R, 0.005);
  // house sides: team band, louvres, windows, door, ladder
  [-1,1].forEach(s => {
    const zf = CZ + s*HW/2;
    for(let x = HX0 + 0.8; x < HX1 - 0.4; x += 1.25) B(1.0, 0.4, 0.05, team, x, HT - 0.55, zf + s*0.02, R, 0.01);
    [HX0 + 1.4, HX0 + 3.2].forEach(x => winZ(x, HB + 1.9, 0.9, 0.8, zf, s, false));
    for(let k=0;k<6;k++) B(1.3, 0.05, 0.06, trim, HX1 - 1.3, HB + 1.0 + k*0.2, zf + s*0.03, R, 0.005);
  });
  B(0.9, 2.1, 0.1, doorM, HX1 - 1.6, HB + 1.45, CZ - HW/2 - 0.03, R, 0.01);
  // house roof: railing, exhaust stack, vents
  railing(HX0+0.15, CZ-HW/2+0.15, HX1-0.15, CZ-HW/2+0.15, HT + 0.08, 0.9, 0.9, yellow);
  railing(HX0+0.15, CZ+HW/2-0.15, HX1-0.15, CZ+HW/2-0.15, HT + 0.08, 0.9, 0.9, yellow);
  C(0.18, 1.4, dark, HX1 - 0.7, HT + 0.7, CZ + 1.0, 8);
  C(0.24, 0.12, steel, HX1 - 0.7, HT + 1.4, CZ + 1.0, 8);
  B(1.0, 0.5, 0.8, M(0xc9ccc8), HX1 - 1.0, HT + 0.33, CZ - 1.0, R, 0.03);
  // operator cab on the front corner, with sloped glazing
  {
    const cx = HX0 - 0.75, cz = CZ + 1.15, y0 = HB + 1.0;
    B(1.6, 2.4, 1.5, craneW, cx, y0 + 1.2, cz, R, 0.04);
    const fg = B(0.08, 1.3, 1.3, glass, cx - 0.82, y0 + 1.6, cz, R, 0.01); fg.rotation.z = -0.25;
    B(1.2, 1.1, 0.08, glass, cx - 0.1, y0 + 1.65, cz + 0.76, R, 0.01);
    B(1.2, 1.1, 0.08, glass, cx - 0.1, y0 + 1.65, cz - 0.76, R, 0.01);
    B(1.8, 0.14, 1.7, trim, cx, y0 + 2.45, cz, R, 0.02);
    B(0.3, 0.6, 0.6, craneY, cx + 0.2, y0 - 0.25, cz, R, 0.02);
    B(0.1, 0.05, 0.6, team, cx - 0.86, y0 + 2.3, cz, R, 0.01);
  }
  // A-frame mast
  const AP = [CX + 0.4, HT + 5.6];
  [-1,1].forEach(s => {
    beam([HX0 + 1.0, HT, CZ + s*1.5], [AP[0], AP[1], CZ + s*1.0], 0.32, 0.32, craneY);
    beam([HX1 - 0.4, HT, CZ + s*1.5], [AP[0], AP[1], CZ + s*1.0], 0.28, 0.28, craneY);
    B(0.6, 0.3, 0.6, craneY, HX0 + 1.0, HT + 0.15, CZ + s*1.5, R, 0.02);
    B(0.6, 0.3, 0.6, craneY, HX1 - 0.4, HT + 0.15, CZ + s*1.5, R, 0.02);
    beam([HX0 + 1.0 + (AP[0]-HX0-1.0)*0.5, HT + 2.8, CZ + s*1.25], [HX1 - 0.4 + (AP[0]-HX1+0.4)*0.5, HT + 2.8, CZ + s*1.25], 0.16, 0.16, craneY);
  });
  B(0.6, 0.6, 2.6, craneY, AP[0], AP[1], CZ, R, 0.04);
  [-0.7, 0.7].forEach(o => { const sh = C(0.4, 0.14, dark, AP[0], AP[1] + 0.35, CZ + o, 12); sh.rotation.x = Math.PI/2; });
  add(new THREE.SphereGeometry(0.12, 8, 6), redL, AP[0], AP[1] + 0.42, CZ);
  // lattice boom, pinned at the house front, luffed up over the seaward end
  const ang = 62*Math.PI/180, BL = 18.6;
  const bp = [HX0 - 0.1, HB + 1.0];                         // pivot
  const dir = [-Math.cos(ang), Math.sin(ang)], nrm = [Math.sin(ang), Math.cos(ang)];
  [-1,1].forEach(s => B(0.8, 1.2, 0.3, craneY, HX0 + 0.1, HB + 0.9, CZ + s*0.95, R, 0.02));   // pivot lugs
  const pivot = C(0.18, 2.2, steel, bp[0], bp[1], CZ, 8); pivot.rotation.x = Math.PI/2;
  const chord = (t, side, zs) => {                          // side: +1 top chord, -1 bottom; zs: ±1
    const hd = 0.55 + (0.35 - 0.55)*t, hw = 0.8 + (0.35 - 0.8)*t;
    const a = t*BL;
    return [bp[0] + dir[0]*a + nrm[0]*hd*side, bp[1] + dir[1]*a + nrm[1]*hd*side, CZ + zs*hw];
  };
  const NSEG = 15;
  [-1,1].forEach(side => [-1,1].forEach(zs => rod(chord(0.0, side, zs), chord(1.0, side, zs), 0.1, craneY, 6)));
  for(let i=0;i<NSEG;i++){
    const t0 = i/NSEG, t1 = (i+1)/NSEG;
    [-1,1].forEach(zs => {                                 // side faces: verticals + diagonals
      rod(chord(t1, 1, zs), chord(t1, -1, zs), 0.05, craneY, 4);
      rod(i%2 ? chord(t0, 1, zs) : chord(t0, -1, zs), i%2 ? chord(t1, -1, zs) : chord(t1, 1, zs), 0.045, craneY, 4);
    });
    [-1,1].forEach(side => {                               // top/bottom faces: struts + diagonals
      rod(chord(t1, side, -1), chord(t1, side, 1), 0.045, craneY, 4);
      rod(chord(t0, side, i%2 ? -1 : 1), chord(t1, side, i%2 ? 1 : -1), 0.04, craneY, 4);
    });
  }
  // boom head with sheaves
  const tip = [bp[0] + dir[0]*BL, bp[1] + dir[1]*BL];
  const hd = B(1.0, 1.1, 0.9, craneY, tip[0] - 0.15, tip[1] + 0.2, CZ, R, 0.04); hd.rotation.z = ang - Math.PI/2;
  [-0.25, 0.25].forEach(o => { const sv = C(0.42, 0.12, dark, tip[0] - 0.45, tip[1] + 0.1, CZ + o, 14); sv.rotation.x = Math.PI/2; });
  B(0.2, 0.06, 0.3, team, tip[0] - 0.15, tip[1] + 0.78, CZ, R, 0.01).rotation.z = ang - Math.PI/2;
  // luffing ropes from the A-frame apex to the boom head
  [-0.35, 0.35].forEach(o => rod([AP[0], AP[1] + 0.3, CZ + o*2], [tip[0] + 0.1, tip[1] + 0.35, CZ + o], 0.04, rope, 4));
  [-0.35, 0.35].forEach(o => rod([AP[0] - 0.1, AP[1] - 0.1, CZ + o*2], [bp[0] + dir[0]*BL*0.62 + nrm[0]*0.5, bp[1] + dir[1]*BL*0.62 + nrm[1]*0.5, CZ + o*1.2], 0.035, rope, 4));
  // hoist ropes and hook block hanging just off the quay edge
  const hx = tip[0] - 0.6, hy = DK + 8.5;
  [-0.18, 0.18].forEach(o => rod([hx, tip[1] - 0.1, CZ + o], [hx, hy + 1.0, CZ + o], 0.035, rope, 4));
  B(0.8, 1.1, 0.6, craneY, hx, hy + 0.5, CZ, R, 0.04);
  for(let k=0;k<3;k++) B(0.82, 0.12, 0.62, blackM, hx, hy + 0.2 + k*0.32, CZ, R, 0.01);
  C(0.1, 0.4, steel, hx, hy - 0.15, CZ, 8);
  const hook = add(new THREE.TorusGeometry(0.28, 0.08, 6, 12, Math.PI*1.4), steel, hx, hy - 0.62, CZ); hook.rotation.z = Math.PI*0.8;
  // caged access ladder up the outer leg, with a rest platform
  {
    const lx = LX[1] + 0.55, lz = RZb;
    [-0.25, 0.25].forEach(o => rod([lx, FT, lz+o], [lx, PG + 1.2, lz+o], 0.03, steel, 5));
    for(let y = FT + 0.3; y < PG + 0.2; y += 0.3) rod([lx, y, lz-0.25], [lx, y, lz+0.25], 0.02, steel, 4);
    for(let y = FT + 2.4; y < PG; y += 0.8){
      const hp = add(new THREE.TorusGeometry(0.38, 0.025, 4, 12, Math.PI), steel, lx, y, lz);
      hp.rotation.x = Math.PI/2; hp.rotation.z = -Math.PI/2;
    }
    [-0.32, 0, 0.32].forEach(o => { const zz = lz + o, xx = lx + Math.sqrt(0.38*0.38 - o*o); rod([xx, FT + 2.4, zz], [xx, PG - 0.4, zz], 0.02, steel, 4); });
    [FT + 1.2, (FT + PB)/2, PB - 0.6].forEach(y => B(0.4, 0.06, 0.6, steel, LX[1] + 0.5, y, lz, R, 0.01));
    B(1.0, 0.08, 1.2, steel, LX[1] + 0.9, (FT + PB)/2 + 1.5, lz, R, 0.01);
    railing(LX[1] + 1.38, lz - 0.6, LX[1] + 1.38, lz + 0.6, (FT + PB)/2 + 1.54, 1.0, 0.4);
    beam([LX[1] + 0.42, (FT + PB)/2 + 0.8, lz], [LX[1] + 1.3, (FT + PB)/2 + 1.46, lz], 0.08, 0.08, steel);
  }
  // hazard striping on the crane leg feet
  LX.forEach(lx => LZ.forEach(lz => { for(let k=0;k<3;k++){ const st = B(0.95, 0.12, 0.95, blackM, lx, FT + 0.25 + k*0.3, lz, R, 0.01); } }));
}});
