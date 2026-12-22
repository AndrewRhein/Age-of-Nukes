registerVehicle({ id:'home-midcentury', name:'Mid-Century Modern House', nation:'United States', role:'House: butterfly roof, breeze-block screens, stone chimney', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  // ---------- materials ----------
  const cedar = [0xb06a38, 0xa05e30, 0xbe7843, 0x94552b].map(c => paint(c)), cedarDk = paint(0x6b3b1e), beamM = paint(0x7d4825);
  const white = paint(0xf3eee0), roofT = [0x4a8580, 0x417b77, 0x538f89].map(c => paint(c)), seam = paint(0x7db3a9), block = paint(0xf6efdc), blockBk = paint(0x3d5a58);
  const stoneM = [0x8f7f6a, 0x6f6559, 0xa99579, 0x5b554e, 0xbba88a].map(c => paint(c)), mortar = paint(0x46413b);
  const conc = paint(0xcfc8b8), concDk = paint(0xb4ac9b), lawn = paint(0x6f9a48), gravel = paint(0xb9b2a2), orange = paint(0xf08a24), deckM = [0xb98a5a, 0xa97b4d].map(c => paint(c));
  const glass = mats.glass, dark = mats.dark, bronze = M(0x3a2f28,{roughness:.7}), steel = mats.steel, warm = M(0xffdf9a), metal = paint(0xb8bcba);
  let sd = 29; const R = () => (sd = (sd*16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(R()*a.length)];
  const UB = new THREE.BoxGeometry(1,1,1);
  const b = (g, mat, w,h,d, x,y,z) => { const m = add(UB, mat, x,y,z, g); m.scale.set(w,h,d); return m; };
  const span = (mat, x0,x1,y0,y1,z0,z1,g) => b(g, mat, x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  const face = (x,z,yaw) => { const g = group(x,0,z); g.rotation.y = yaw; return g; };   // local x along wall, +z outwards
  const Q = Math.PI/2;
  const poly = (g, pts, d, mat, z) => { const G = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))), {depth:d, bevelEnabled:false}); return add(G, mat, 0,0,z, g); };
  // long flat ledgestone courses
  function stone(x0,x1,y0,y1,z0,z1, faces='xXzZ', ch=0.25){
    span(mortar,x0,x1,y0,y1,z0,z1); const n = Math.round((y1-y0)/ch), h = (y1-y0)/n;
    for(const fc of faces){ const aZ = fc==='x'||fc==='X', a0 = (aZ?z0:x0)-0.05, a1 = (aZ?z1:x1)+0.05, at = {x:x0,X:x1,z:z0,Z:z1}[fc];
      for(let i=0;i<n;i++){ let a = a0; while(a < a1-0.01){ let w = 0.45+R()*1.0; if(a1-a-w < 0.35) w = a1-a; const t = 0.12+R()*0.12, y = y0+(i+0.5)*h, m = pick(stoneM);
        aZ ? b(undefined,m,t,h-0.05,w-0.05,at,y,a+w/2) : b(undefined,m,w-0.05,h-0.05,t,a+w/2,y,at); a += w; } } }
  }
  // breeze block: square unit with four petals cut out
  const BS = 0.62, blk = (() => { const s = new THREE.Shape(), r = BS/2-0.012; s.moveTo(-r,-r); s.lineTo(r,-r); s.lineTo(r,r); s.lineTo(-r,r); s.lineTo(-r,-r);
    for(let k=0;k<4;k++){ const a = k*Q+Math.PI/4, h = new THREE.Path(), P = (l,o) => [Math.cos(a)*l-Math.sin(a)*o, Math.sin(a)*l+Math.cos(a)*o];
      h.moveTo(...P(0.055,0)); h.lineTo(...P(0.2,0.13)); h.lineTo(...P(0.32,0.09)); h.lineTo(...P(0.36,0)); h.lineTo(...P(0.32,-0.09)); h.lineTo(...P(0.2,-0.13)); h.lineTo(...P(0.055,0)); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s,{depth:0.22,bevelEnabled:false}); g.translate(0,0,-0.11); return g; })();
  function screen(f, x0, y0, nx, ny, z){
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) add(blk, block, x0+(i+0.5)*BS, y0+(j+0.5)*BS, z, f);
    const W = nx*BS, H = ny*BS; b(f,white,W+0.44,0.2,0.42,x0+W/2,y0+H+0.1,z); b(f,white,W+0.44,0.16,0.36,x0+W/2,y0-0.08,z);
    for(const s of [0,1]) b(f,white,0.2,H+0.1,0.36,x0+s*W+(s?0.1:-0.1),y0+H/2,z);
  }
  // vertical cedar boards
  function boards(f, x0,x1,y0,y1){ const n = Math.round((x1-x0)/0.32), w = (x1-x0)/n; for(let i=0;i<n;i++) b(f, pick(cedar), w-0.035, y1-y0, 0.1+(i%2)*0.03, x0+(i+0.5)*w, (y0+y1)/2, 0.03); }
  // framed glazing: n bays, optional transom height
  function glaze(f, x0,x1,y0,y1,n,tr){ const W = x1-x0, H = y1-y0, cx = (x0+x1)/2, cy = (y0+y1)/2, w = W/n;
    b(f, glass, W,H,0.1, cx,cy,0.07); for(const y of [y0,y1]) b(f, white, W+0.16,0.13,0.24, cx,y,0.1);
    for(let i=0;i<=n;i++) b(f, i%n?bronze:white, i%n?0.08:0.14,H,0.2, x0+i*w,cy,0.1);
    if(tr) b(f, bronze, W,0.07,0.17, cx,y0+tr,0.09); for(let i=0;i<n;i++) b(f, bronze, w-0.1,0.06,0.15, x0+(i+0.5)*w,y0+0.1,0.09); }

  // ================= dimensions =================
  const FL = 0.3, XF = 5.0, XB = -5.5, XC = (XF+XB)/2, LX = XF-XB, ZV = -2.5, HW = 6.4, S = 0.42, ANG = Math.atan(S), C = Math.cos(ANG);
  const VY = 7.25, under = d => VY-0.32+S*Math.abs(d), F2 = 3.4, HD = 6.7;      // under() = roof underside at distance d from the valley
  const ZR = ZV+HW, ZL = ZV-HW;                                                    // house side walls

  // ================= ground =================
  add(box(13.9,0.12,19.9,0.03), lawn, 0,0.06,0);
  span(conc, XB-0.35,XF+0.5,0.05,FL,ZL-0.3,ZR+0.2);
  for(let i=0;i<4;i++) for(let j=0;j<2;j++) span(conc, -6.3+i*3.3,-6.3+i*3.3+3.24, 0.08,0.2, ZR+0.2+j*2.85,ZR+0.2+j*2.85+2.8);          // carport slab
  for(let i=0;i<3;i++) span(conc, XF+0.55+i*0.45,XF+0.95+i*0.45, 0.08,0.2, -4.6,-2.3);

  // ================= house body =================
  const body = [[-HW,FL],[HW,FL],[HW,under(HW)-0.02],[0,under(0)-0.02],[-HW,under(HW)-0.02]];
  { const G = new THREE.ExtrudeGeometry(new THREE.Shape(body.map(p => new THREE.Vector2(p[0],p[1]))), {depth:LX, bevelEnabled:false}); G.translate(0,0,-LX/2); G.rotateY(Q); add(G, white, XC,0,ZV); }
  const fF = face(XF,ZV,Q), fB = face(XB,ZV,-Q), fR = face(XC,ZR,0), fL = face(XC,ZL,Math.PI);
  // floor band in team colour, all the way round
  for(const [f,w] of [[fF,HW],[fB,HW],[fR,LX/2],[fL,LX/2]]){ const n = Math.round(w/0.9);
    for(let i=0;i<n;i++) b(f, team, 2*w/n-0.1,0.5,0.14, -w+(i+0.5)*2*w/n,F2+0.05,0.08);
    b(f, white, 2*w+0.3,0.12,0.26, 0,F2+0.37,0.06); b(f, white, 2*w+0.3,0.12,0.26, 0,F2-0.27,0.06);
    b(f, white, 2*w+0.24,0.22,0.24, 0,HD+0.1,0.06); }
  // clerestory glass: the bow-tie under the butterfly on front and rear, tall bands on the sides
  for(const f of [fF,fB]){
    for(const s of [-1,1]) poly(f, [[s*0.5,HD+0.2],[s*HW,HD+0.2],[s*HW,under(HW)],[s*0.5,under(0.5)]], 0.08, glass, 0.01);
    for(let i=1;i<=6;i++) for(const s of [-1,1]){ const d = i*HW/6-(i===6?0.08:0), h = under(d)-HD-0.1; b(f, i===6?white:bronze, i===6?0.22:0.1,h,0.2, s*d,HD+0.15+h/2,0.09); }
    for(const s of [-1,1]) b(f, bronze, HW*0.55,0.08,0.16, s*HW*0.72,HD+1.05,0.08);
  }
  for(const f of [fR,fL]){ const y0 = HD+0.2, y1 = under(HW)-0.12; b(f, glass, LX,y1-y0,0.1, 0,(y0+y1)/2,0.05);
    for(let i=0;i<=9;i++) b(f, i%9?bronze:white, i%9?0.1:0.22,y1-y0,0.22, -LX/2+i*LX/9+(i===0?0.08:i===9?-0.08:0),(y0+y1)/2,0.09); b(f, bronze, LX,0.08,0.18, 0,(y0+y1)/2,0.08); }

  // ================= butterfly roof =================
  const RX0 = -6.55, RX1 = 6.45, RL = RX1-RX0, RC = (RX0+RX1)/2, RUN = 7.3, D = RUN/C;
  const wing = s => { const g = group(RC,VY,ZV); g.rotation.order = 'YXZ'; g.rotation.set(-ANG, s>0?0:Math.PI, 0);  // local x = world x * s, +z runs up the wing
    b(g, roofT[1], RL-0.1,0.12,D, 0,-0.04,D/2); for(let i=0;i<24;i++) for(let k=0;k<4;k++) b(g, roofT[(i*2+k*(i%3)+k)%3], RL/24-0.02,0.08,D/4-0.03, -RL/2+(i+0.5)*RL/24,0.02,(k+0.5)*D/4); b(g, cedar[0], RL-0.3,0.12,D-0.1, 0,-0.16,D/2-0.05);
    for(const e of [-1,1]){ b(g, white, 0.2,0.56,D+0.1, e*(RL/2),-0.06,D/2+0.05); b(g, metal, 0.28,0.06,D+0.12, e*(RL/2),0.25,D/2+0.05); }
    b(g, white, RL+0.2,0.56,0.2, 0,-0.06,D); b(g, metal, RL+0.28,0.06,0.28, 0,0.25,D);
    for(let i=1;i<24;i++) b(g, seam, 0.07,0.13,D-0.35, -RL/2+i*RL/24,0.09,D/2+0.08);
    for(const x0 of [3.7]) for(let k=0;k<4;k++) b(g, team, RL/24*3-0.12,0.1,(D-0.7)/4-0.1, s*(-RL/2+RL/24*20.5+RL/24*0),0.13,0.5+(k+0.5)*(D-0.7)/4);
    for(const u of [-3.6,-0.4]) { const x = s*u; b(g, white, 1.5,0.3,1.3, x,0.15,D*0.55); b(g, glass, 1.28,0.06,1.08, x,0.32,D*0.55); b(g, white, 0.07,0.06,1.08, x,0.345,D*0.55); }
    return g; };
  wing(1); wing(-1);
  span(metal, RX0-0.05,RX1+0.05, VY-0.1,VY+0.12, ZV-0.28,ZV+0.28); span(dark, RX0+0.1,RX1-0.1, VY+0.1,VY+0.155, ZV-0.14,ZV+0.14);
  for(let i=0;i<12;i++) span(metal, RX0+0.5+i*1.08,RX0+0.62+i*1.08, VY+0.08,VY+0.2, ZV-0.24,ZV+0.24);
  // laminated roof beams running out under both overhangs
  for(const d of [-6.2,-4.7,-3.2,-1.7,0,1.7,3.2,4.7,6.2]) { const y = under(d)-0.03; for(const [x0,x1] of [[XF-0.1,RX1-0.15],[RX0+0.15,XB+0.1]]) span(beamM, x0,x1, y-0.32,y, ZV+d-0.11,ZV+d+0.11); }
  // valley spouts and drain pipes
  for(const [x,s] of [[RX1-0.4,1],[XB-0.16,-1]]){ add(cyl(0.11,0.11,VY-0.25,10), bronze, x,(VY-0.05)/2,ZV); add(cyl(0.3,0.2,0.4,10), bronze, x,VY-0.4,ZV); add(cyl(0.34,0.4,0.26,10), concDk, x,0.2,ZV); }

  // ================= front =================   (fF local x = -(z - ZV))
  // left as seen from the street: living room glass on both floors, cantilevered balcony
  glaze(fF, -6.1,-0.75, FL+0.1,F2-0.4, 5, 2.1); glaze(fF, -6.1,-0.75, F2+0.55,HD-0.1, 5, 2.1);
  { const x = -3.43, W = 5.7, dp = 1.15; b(fF, white, W,0.26,dp, x,F2+0.3,dp/2); b(fF, cedar[1], W-0.2,0.05,dp-0.1, x,F2+0.45,dp/2);
    for(let i=0;i<5;i++) b(fF, beamM, 0.16,0.22,dp-0.1, x-2.6+i*1.3,F2+0.08,dp/2);
    for(let i=0;i<=5;i++) b(fF, bronze, 0.08,1.05,0.08, x-W/2+0.06+i*(W-0.12)/5,F2+0.95,dp-0.06);
    b(fF, cedar[2], W,0.1,0.16, x,F2+1.5,dp-0.06);
    for(let i=0;i<5;i++) b(fF, [white,orange,white,blockBk,white][i], (W-0.12)/5-0.14,0.72,0.05, x-W/2+0.06+(i+0.5)*(W-0.12)/5,F2+0.95,dp-0.06);
    for(const s of [-1,1]){ b(fF, cedar[2], 0.14,0.1,dp, x+s*(W/2-0.06),F2+1.5,dp/2); for(let i=1;i<5;i++) b(fF, bronze, 0.05,0.95,0.05, x+s*(W/2-0.06),F2+0.95,i*dp/5); } }
  // entry: big orange door, slab canopy, stair glass above
  b(fF, white, 2.2,2.95,0.16, 1.05,FL+1.4,0.06); b(fF, orange, 1.25,2.45,0.14, 0.9,FL+1.24,0.14); b(fF, glass, 0.44,2.45,0.1, 1.83,FL+1.24,0.12);
  for(let i=0;i<3;i++) b(fF, glass, 0.3,0.3,0.06, 0.9,FL+0.7+i*0.55,0.2); b(fF, mats.brass, 0.08,0.6,0.1, 0.42,FL+1.2,0.25); for(let i=1;i<5;i++) b(fF, bronze, 0.5,0.05,0.08, 1.83,FL+i*0.49,0.15);
  b(fF, white, 2.0,0.2,1.35, 1.25,3.2,0.7); b(fF, cedar[0], 1.85,0.06,1.2, 1.25,3.08,0.68); b(fF, bronze, 0.1,2.95,0.1, 2.15,1.65,1.25); 
  glaze(fF, 0.35,1.95, F2+0.55,HD-0.1, 2, 1.4);
  // two-storey breeze-block screen on a deep teal wall
  b(fF, blockBk, 4.0,HD-FL-0.05,0.1, 4.35,(HD+FL)/2,0.05);
  screen(fF, 2.52, FL+0.25, 6, 10, 0.85);
  for(const y of [1.4,3.4,5.6]) for(const x of [2.42,6.34]) b(fF, white, 0.14,0.14,0.8, x,y,0.42);
  b(fF, conc, 4.3,0.3,0.7, 4.38,0.22,0.8);

  // ================= street-end carport with roof terrace (left empty) =================
  const CZ0 = ZR, CZ1 = 9.6, CX0 = -6.1, CX1 = 6.35, CY = 3.3;
  span(white, CX0,CX1, CY,CY+0.5, CZ0+0.05,CZ1); span(cedar[0], CX0+0.15,CX1-0.15, CY-0.06,CY+0.02, CZ0+0.1,CZ1-0.15);
  for(let i=0;i<9;i++) span(beamM, CX0+0.5+i*1.4,CX0+0.68+i*1.4, CY-0.28,CY+0.02, CZ0+0.1,CZ1-0.1);
  for(let i=0;i<10;i++){ const w = (CX1-CX0)/10; span(team, CX0+i*w+0.05,CX0+(i+1)*w-0.05, CY+0.08,CY+0.42, CZ1-0.02,CZ1+0.07); }
  for(let i=0;i<4;i++){ const w = (CZ1-CZ0-0.1)/4; span(team, CX1-0.02,CX1+0.07, CY+0.08,CY+0.42, CZ0+0.1+i*w+0.05,CZ0+0.1+(i+1)*w-0.05); }
  // rear part: gravel roof; front part: cedar terrace
  span(gravel, CX0+0.2,-0.3, CY+0.45,CY+0.56, CZ0+0.15,CZ1-0.2); span(metal, CX0,CX0+0.18, CY+0.45,CY+0.7, CZ0+0.05,CZ1); span(metal, CX0,-0.2, CY+0.45,CY+0.7, CZ1-0.18,CZ1);
  for(let i=0;i<20;i++) span(deckM[i%2], -0.25,CX1-0.12, CY+0.48,CY+0.6, CZ0+0.15+i*0.273,CZ0+0.4+i*0.273);
  const post = (x,z) => span(bronze, x-0.04,x+0.04, CY+0.45,CY+1.55, z-0.04,z+0.04);
  for(let i=0;i<=5;i++){ post(-0.25+i*1.3,CZ1-0.1); if(i<5) post(CX1-0.1,CZ0+0.3+i*1.06); } for(let i=0;i<=4;i++) post(-0.25,5.5+i*1.0);
  for(const [y,h,m] of [[1.5,0.1,cedar[2]],[1.2,0.04,bronze],[0.95,0.04,bronze],[0.72,0.04,bronze]]){ const w = h>0.05?0.07:0.02;
    span(m,-0.3,CX1-0.03,CY+y,CY+y+h,CZ1-0.1-w,CZ1-0.1+w); span(m,CX1-0.1-w,CX1-0.1+w,CY+y,CY+y+h,CZ0+0.2,CZ1-0.05); span(m,-0.25-w,-0.25+w,CY+y,CY+y+h,5.3,CZ1-0.05); }
  // carport posts: slanted steel pairs at the front, breeze-block wall along the rear of the open side
  const strut = (x0,y0,z0,x1,y1,z1,r) => { const a = new THREE.Vector3(x0,y0,z0), c = new THREE.Vector3(x1,y1,z1), m = add(cyl(r,r,a.distanceTo(c),8), bronze, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), c.clone().sub(a).normalize()); };
  for(const x of [5.0]) { strut(x,0.15,9.2,x+0.75,CY,9.2,0.08); strut(x,0.15,9.2,x-0.75,CY,9.2,0.08); add(cyl(0.24,0.28,0.2,10), concDk, x,0.26,9.2); }
  const fS = face(0,9.3,0); screen(fS, -5.85, 0.32, 13, 4, 0); b(fS, blockBk, 13*BS+0.1,4*BS+0.1,0.08, -1.82,0.32+2*BS,-0.14); b(fS, white, 8.4,0.32,0.4, -1.82,2.95,0); b(fS, conc, 8.5,0.2,0.5, -1.82,0.16,0); b(fS,white,8.4,0.2,0.36,-1.82,3.18,0);
  // carport interior: storage wall, side door, ceiling lights
  boards(fR, 1.6,LX/2-0.1, FL,F2-0.35); b(fR, white, 1.2,2.4,0.1, 3.4,FL+1.2,0.1); b(fR, orange, 0.98,2.2,0.08, 3.4,FL+1.12,0.15); b(fR, glass, 0.5,0.5,0.05,3.4,FL+1.7,0.2);
  for(const x of [-3.5,0,3.5]) add(cyl(0.22,0.22,0.14,12), warm, x,CY-0.1,6.8);

  // ================= stone chimney slab =================
  const SX0 = -3.9, SX1 = -0.7, SZ0 = ZR-0.1, SZ1 = ZR+1.15, ST = 12.9;
  stone(SX0,SX1,0.1,ST,SZ0,SZ1);
  add(box(SX1-SX0+0.5,0.26,SZ1-SZ0+0.5,0.05), white, (SX0+SX1)/2,ST+0.12,(SZ0+SZ1)/2);
  for(let i=0;i<3;i++){ const x = SX0+0.65+i*0.95; span(dark, x-0.28,x+0.28, ST+0.2,ST+0.55, (SZ0+SZ1)/2-0.28,(SZ0+SZ1)/2+0.28); span(metal, x-0.36,x+0.36, ST+0.52,ST+0.6, (SZ0+SZ1)/2-0.36,(SZ0+SZ1)/2+0.36); }
  for(const z of [SZ0-0.15,SZ1+0.15]) for(let i=0;i<3;i++) span(team, SX0-0.1+i*1.15,SX0+1.0+i*1.15, 11.75,12.4, z-0.05,z+0.05);
  for(const x of [SX0-0.15,SX1+0.15]) for(let i=0;i<2;i++) span(team, x-0.05,x+0.05, 11.75,12.4, SZ0-0.08+i*0.73,SZ0+0.6+i*0.73);

  // ================= upper wall over the terrace =================
  glaze(fR, 0.1,LX/2-0.3, CY+0.75,HD-0.1, 4, 2.1); boards(fR, -LX/2+0.1,-3.7, F2+0.5,HD);
  for(let i=0;i<2;i++) b(fR, mats.brass, 0.06,0.4,0.08, 2.4+i*0.35,CY+1.8,0.2);
  // ================= left side: cedar with high strip windows =================
  stone(XB+0.1,XF-0.1,0.1,F2-0.33,ZL,ZL+0.2,'z',0.28); boards(fL, -LX/2+0.1,LX/2-0.1, F2+0.5,HD);
  const box1 = (f,x0,x1,y0,y1,n,t) => { b(f,white,x1-x0+0.44,y1-y0+0.4,0.2,(x0+x1)/2,(y0+y1)/2,0.12); const g = group(0,0,0.18,f); glaze(g,x0,x1,y0,y1,n,t);
    b(f,white,x1-x0+0.5,0.14,0.44,(x0+x1)/2,y1+0.22,0.27); b(f,white,x1-x0+0.5,0.14,0.44,(x0+x1)/2,y0-0.22,0.27); for(const s of [x0-0.2,x1+0.2]) b(f,white,0.14,y1-y0+0.5,0.44,s,(y0+y1)/2,0.27); };
  box1(fL,-4.3,-1.2,1.1,2.65,3); box1(fL,0.6,1.7,1.1,2.65,1); box1(fL,2.7,4.4,1.1,2.65,2); box1(fL,-4.0,0.6,4.55,6.1,4); box1(fL,2.2,4.3,4.55,6.1,2);
  // ================= rear =================
  boards(fB, -HW+0.1,-3.3, FL+0.05,F2-0.35); boards(fB, 3.4,HW-0.1, FL+0.05,F2-0.35); boards(fB, -HW+0.1,HW-0.1, F2+0.5,HD);
  glaze(fB, -3.1,-0.45, FL+0.1,F2-0.4, 3, 2.2); glaze(fB, 0.45,3.2, FL+0.1,F2-0.4, 3, 2.2); boards(fB, -0.4,0.4, FL+0.05,F2-0.35); for(const x of [-1.45,-1.25,1.45,1.25]) b(fB, mats.brass, 0.06,0.4,0.08, x,FL+1.2,0.22);
  box1(fB,-5.4,-4.0,1.2,2.6,1); box1(fB,4.2,5.6,1.2,2.6,1); box1(fB,-5.4,-1.3,4.55,6.1,4); box1(fB,1.3,5.4,4.55,6.1,4);
  b(fB, conc, 7,0.22,1.1, 0,0.19,0.6);
  // house lamps
  for(const [f,x,y] of [[fF,-0.42,2.5],[fF,2.3,2.72],[fB,-3.5,2.6],[fB,3.6,2.6]]){ b(f,bronze,0.12,0.12,0.24,x,y,0.18); add(new THREE.SphereGeometry(0.17,10,8), warm, x,y,0.38,f); }
  // roof gear on the carport: condenser and domes
  { const x = -5.0, z = 8.2, y = CY+0.5; add(box(1.3,0.95,1.3,0.05), metal, x,y+0.55,z); add(cyl(0.5,0.5,0.08,16), dark, x,y+1.06,z); for(let i=0;i<4;i++) b(undefined,steel,1.0,0.04,0.05,x,y+1.12,z-0.36+i*0.24);
    for(let i=0;i<5;i++) b(undefined,steel,1.34,0.05,1.34,x,y+0.25+i*0.16,z);
    for(const dz of [6.1,8.2]){ b(undefined,white,1.35,0.3,1.35,-2.4,y+0.18,dz); add(new THREE.SphereGeometry(0.6,12,6,0,Math.PI*2,0,Q), glass, -2.4,y+0.3,dz).scale.y=0.55; } }
}});
