registerVehicle({ id:'office-corporate', name:'Corporate Headquarters', nation:'United States', role:'Large 1980s office block in mirror glass and pale stone', build(K){
  const {THREE, add, box, cyl, group, plate, paint, M, mats, team} = K;
  const PI = Math.PI;
  // ---------- materials ----------
  const stone = paint(0xe6d6c0), stoneB = paint(0xd6c2a8), stoneD = paint(0xb7a288), seam = M(0xa08c74), granite = paint(0x7d5f55),
        pad = paint(0xb9b2a4), padJ = M(0x928b7e), gravel = paint(0x8f9292), paver = paint(0xb58f74), paverJ = M(0x8d6c55),
        roofM = paint(0x4c5a60), roofS = M(0x6d7d84, {roughness:0.6}), core = M(0x16303d), frame = M(0xd9dee0, {roughness:0.5}),
        bronze = M(0x4a3b30, {roughness:0.6}), unit = paint(0xd5d6d0), unitD = M(0x55595a), gal = M(0xa4abad, {roughness:0.6}),
        lit = M(0xffe2a6, {emissive:0x6a4a18}), white = M(0xf5f3ec);
  const mirror = [0x1d5270, 0x2f7396, 0x4b94b5, 0x7dbdd4, 0xb4dfea].map(c => M(c, {roughness:0.25}));

  // ---------- rounded-block outline: nodes in order, and one record per straight facet ----------
  const CX = -1;
  function outline(hx, hz, r, nx, nz, na, cx = CX){
    const N = [];
    for(let q=0;q<4;q++){
      const sx = (q===0||q===3)?1:-1, sz = q<2?1:-1, ox = cx + sx*(hx-r), oz = sz*(hz-r);
      for(let i=0;i<=na;i++){ const a = (q + i/na)*PI/2; N.push([ox + r*Math.cos(a), oz + r*Math.sin(a)]); }
      const a = (q+1)*PI/2, p = N[N.length-1], n = q%2 ? nz : nx, L = 2*((q%2 ? hz : hx) - r);
      for(let i=1;i<n;i++) N.push([p[0] - Math.sin(a)*L*i/n, p[1] + Math.cos(a)*L*i/n]);
    }
    return N;
  }
  const circle = (r, n, cx=0, cz=0) => Array.from({length:n}, (_,i) => [cx + r*Math.cos(i/n*2*PI), cz + r*Math.sin(i/n*2*PI)]);
  const facets = N => N.map((p,i) => { const q = N[(i+1)%N.length], dx = q[0]-p[0], dz = q[1]-p[1], w = Math.hypot(dx,dz);
    return {i, x:(p[0]+q[0])/2, z:(p[1]+q[1])/2, w, nx:dz/w, nz:-dx/w, ry:Math.atan2(dz,-dx), px:p[0], pz:p[1]}; });
  function ringPlate(outer, inner, y0, y1, mat){
    const V = p => new THREE.Vector2(p[0], -p[1]), s = new THREE.Shape(outer.map(V)); s.holes.push(new THREE.Path(inner.map(V)));
    const g = new THREE.ExtrudeGeometry(s, {depth:y1-y0, bevelEnabled:false}); g.rotateX(-PI/2); return add(g, mat, 0, y0, 0);
  }
  // put a geometry on facet f, `out` metres in front of it; geometries are cached by size
  const cache = {}, B = (w,h,d) => cache[[w.toFixed(2),h,d]] || (cache[[w.toFixed(2),h,d]] = new THREE.BoxGeometry(+w.toFixed(2),h,d));
  function on(f, geo, mat, y, out=0, side=0){ const m = add(geo, mat, f.x + f.nx*out + f.nz*side, y, f.z + f.nz*out - f.nx*side); m.rotation.y = f.ry; return m; }
  function atNode(f, geo, mat, y, out=0){ const m = add(geo, mat, f.px + f.nx*out, y, f.pz + f.nz*out); m.rotation.y = f.ry; return m; }
  const tint = (i, k) => { const v = (i*0.55 + k*1.3) % 9; const j = ((i*37 + k*91) % 11)/11;
    return mirror[v < 1.2 ? 4 : v < 2.6 ? 3 : v < 4.4 ? 2 : (v < 7 ? (j > .85 ? 2 : 1) : (j > .6 ? 1 : 0))]; };

  // ---------- pad ----------
  add(box(36, 0.3, 36, 0.05), pad, 0, 0.15, 0);
  for(let i=-5;i<=5;i++){ add(B(35.6,.05,.07), padJ, 0, .305, i*3.2); add(B(.07,.05,35.6), padJ, i*3.2, .306, 0); }

  // ---------- main dimensions ----------
  const LOB = 5.6, FH = 3.8, GL = 2.15;                 // lobby height, storey height, ribbon glass height
  const HX = 15.7, HZ = 16.7, R = 8.2, NX = 8, NZ = 9, NA = 8;
  const inBay = f => f.nx > .9 && Math.abs(f.z) < 3, inCore = f => f.nx < -.9 && Math.abs(f.z) < 2.9;

  // one ribbon-window storey: stone spandrel ring, recessed mirror panes, mullions, seams
  function storey(hx, hz, r, y, k, cx, skipCore, bandMat){
    const O = outline(hx, hz, r, NX, NZ, NA, cx), FO = facets(O), FI = facets(outline(hx-.5, hz-.5, r-.5, NX, NZ, NA, cx));
    const sp = FH - GL;
    plate(O, y, y+sp, bandMat || stone);
    plate(outline(hx+.12, hz+.12, r+.12, NX, NZ, NA, cx), y+sp-.16, y+sp+.02, stoneB);    // projecting sill
    plate(outline(hx+.06, hz+.06, r+.06, NX, NZ, NA, cx), y+.02, y+.16, bronze);          // drip edge over glass
    const gy = y + sp + GL/2;
    FI.forEach((f,i) => {
      if(inBay(f) || (skipCore && inCore(f))) return;
      on(f, B(f.w-.02, GL, .12), tint(i, k), gy, 0);
      atNode(f, B(.11, GL, .22), frame, gy, .06);
      on(FO[i], B(.05, sp-.4, .1), seam, y + sp/2, 0);
    });
    return y + FH;
  }

  // ---------- lobby: set back behind round columns ----------
  const LO = facets(outline(HX-2.4, HZ-2.4, R-2.4, NX, NZ, NA));
  plate(outline(HX-2.6, HZ-2.6, R-2.6, NX, NZ, NA), .3, LOB, core);
  plate(outline(HX-2.2, HZ-2.2, R-2.2, NX, NZ, NA), .3, .75, granite);
  LO.forEach((f,i) => { if(inCore(f)) return;
    on(f, B(f.w-.02, 2.9, .12), i%5===2 ? lit : mirror[i%3===0?1:0], 2.2, 0);
    on(f, B(f.w-.02, 1.7, .12), mirror[i%4===0?2:1], 4.62, 0);
    on(f, B(f.w, .14, .24), frame, 3.71, .04);
    atNode(f, B(.12, 4.8, .24), frame, 3.1, .05);
  });
  const colG = cyl(.52,.52,LOB-.3,16), colB = cyl(.72,.78,.5,16), colC = cyl(.74,.54,.4,16);
  facets(outline(HX-.95, HZ-.95, R-.95, 4, 5, 3)).forEach(f => {
    if(f.px > 13 && Math.abs(f.pz) < 4.5 || f.px < -14 && Math.abs(f.pz) < 3) return;
    add(colG, stone, f.px, .3+(LOB-.3)/2, f.pz); add(colB, granite, f.px, .55, f.pz); add(colC, stoneB, f.px, LOB-.2, f.pz);
  });

  // ---------- lower block: four ribbon storeys, parapet, terrace ----------
  let y = LOB;
  for(let k=0;k<4;k++) y = storey(HX, HZ, R, y, k, CX, true);
  const Y1 = y;                                                                            // terrace level
  const O1 = outline(HX, HZ, R, NX, NZ, NA), T1 = outline(HX-.7, HZ-.7, R-.7, NX, NZ, NA);
  plate(T1, Y1-.05, Y1+.45, paver);
  ringPlate(O1, T1, Y1-.02, Y1+1.5, team);
  ringPlate(outline(HX+.18, HZ+.18, R+.18, NX, NZ, NA), outline(HX-.85, HZ-.85, R-.85, NX, NZ, NA), Y1+1.5, Y1+1.78, stone);
  ringPlate(outline(HX+.1, HZ+.1, R+.1, NX, NZ, NA), T1, Y1-.05, Y1+.12, stoneB);
  facets(O1).forEach(f => { if(!inBay(f) && !inCore(f)) on(f, B(.09, 1.36, .12), stone, Y1+.81, 0); });
  // terrace paving joints (radial + ring)
  facets(outline(HX-1.85, HZ-1.85, R-1.85, NX, NZ, NA)).forEach(f => { if(inBay(f)) return;
    on(f, B(f.w, .05, .08), paverJ, Y1+.46, 0); atNode(f, B(.08, .05, 2.2), paverJ, Y1+.462, 0); });

  // ---------- upper block: two more ribbon storeys set back ----------
  const UX = 12.6, UZ = 13.2, UR = 7.4, UC = -1.3;
  plate(outline(UX+.25, UZ+.25, UR+.25, NX, NZ, NA, UC), Y1+.3, Y1+.95, granite);
  y = Y1+.5; for(let k=0;k<2;k++) y = storey(UX, UZ, UR, y, k+6, UC, true);
  const Y2 = y;
  // glass cores behind the ribbons
  plate(outline(HX-.62, HZ-.62, R-.62, NX, NZ, NA), LOB+.1, Y1-.1, core);
  plate(outline(UX-.62, UZ-.62, UR-.62, NX, NZ, NA, UC), Y1+.3, Y2-.05, core);
  const O2 = outline(UX, UZ, UR, NX, NZ, NA, UC), T2 = outline(UX-.65, UZ-.65, UR-.65, NX, NZ, NA, UC);
  plate(T2, Y2-.1, Y2+.4, gravel);
  ringPlate(O2, T2, Y2-.02, Y2+1.3, stone);
  ringPlate(outline(UX+.3, UZ+.3, UR+.3, NX, NZ, NA, UC), outline(UX-.8, UZ-.8, UR-.8, NX, NZ, NA, UC), Y2+1.3, Y2+1.56, stoneB);
  facets(O2).forEach(f => { if(!inBay(f)) on(f, B(.06, 1.1, .12), seam, Y2+.65, 0); });
  const YR = Y2+.4;

  // ---------- circular penthouse ----------
  const DX = -1.8, DR = 7.6, DN = 32, D0 = YR-.05, DH = 3.9;
  add(cyl(DR-.35, DR-.35, DH, DN), core, DX, D0+DH/2, 0);
  add(cyl(DR+.15, DR+.2, .55, DN), granite, DX, D0+.27, 0);
  facets(circle(DR-.3, DN, DX)).forEach((f,i) => {
    on(f, B(f.w-.02, 2, .14), i%8<5 ? tint(i*2, 3) : unitD, D0+1.55, 0);
    if(i%8>=5) for(let j=0;j<5;j++) on(f, B(f.w-.1, .09, .16), gal, D0+.8+j*.38, .06);
    atNode(f, B(.26, 2.3, .5), stone, D0+1.6, .12);
  });
  add(cyl(DR+.2, DR+.2, 1.25, DN), team, DX, D0+3.2, 0);
  add(cyl(DR+.62, DR+.5, .32, DN), stone, DX, D0+3.95, 0);
  const CY = D0+4.1, CH = 1.5, cr = 2.6;
  add(cyl(cr, DR+.3, CH, DN), roofM, DX, CY+CH/2, 0);
  { const L = Math.hypot(DR+.3-cr, CH), tilt = Math.atan2(CH, DR+.3-cr), sg = new THREE.BoxGeometry(L, .14, .12);
    for(let i=0;i<DN;i++){ const a = i/DN*2*PI, r = (DR+.3+cr)/2, h = add(sg, roofS, DX + r*Math.cos(a), CY+CH/2+.03, r*Math.sin(a)); h.rotation.order = 'YXZ'; h.rotation.set(0, -a, -tilt); } }
  add(cyl(cr+.15, cr+.15, .5, 24), stone, DX, CY+CH+.1, 0);
  add(new THREE.SphereGeometry(cr-.15, 16, 5, 0, 2*PI, 0, PI/2).scale(1,.5,1), mirror[3], DX, CY+CH+.32, 0);
  { const rib = new THREE.TorusGeometry(cr-.12, .06, 4, 16, PI); rib.scale(1,.5,1);
    for(let i=0;i<4;i++) add(rib, frame, DX, CY+CH+.32, 0).rotation.y = i*PI/4; }
  add(cyl(.22,.28,.3,10), frame, DX, CY+CH+1.63, 0);

  // ---------- front bay: full-height mirror-glass bullnose ----------
  const BX = 11.9, BR = 4.7, BN = 28, BT = Y2+1.9;
  add(cyl(BR-.25, BR-.25, BT-LOB, BN), core, BX, (BT+LOB)/2, 0);
  const FB = facets(circle(BR-.2, BN, BX));
  const LV = (BT-LOB-.75)/7, levels = []; for(let k=0;k<7;k++) levels.push(LOB + .6 + k*LV);
  FB.forEach((f,i) => { if(f.x < BX-.1) return;
    levels.forEach((ly,k) => { on(f, B(f.w-.02, +(LV-.1).toFixed(2), .14), tint(i*1.7, k*1.1+4), ly+LV/2, 0); });
    atNode(f, B(.13, BT-LOB-.6, .28), frame, (BT+LOB)/2+.3, .08);
  });
  levels.forEach(ly => add(cyl(BR-.05, BR-.05, .2, BN), frame, BX, ly, 0));
  add(cyl(BR+.25, BR+.25, .9, BN), stone, BX, LOB+.1, 0);
  add(cyl(BR+.1, BR+.1, 1.7, BN), stone, BX, BT+.6, 0);
  add(cyl(BR+.4, BR+.4, .3, BN), stoneB, BX, BT+1.5, 0);
  add(cyl(BR+.18, BR+.18, .25, BN), bronze, BX, BT-.15, 0);
  add(cyl(BR-.3, BR-.3, .12, BN), team, BX, BT+1.7, 0);
  for(let i=0;i<12;i++){ const a = -PI/2 + (i+.5)/12*PI; const m = add(B(.1,1.3,.1), seam, BX+(BR+.1)*Math.cos(a), BT+.6, (BR+.1)*Math.sin(a)); m.rotation.y = -a; }

  // plain three-bar company symbol: on the bay roof
  [1.7,2.9,4.1].forEach((h,i) => { add(B(h,.16,.95), white, BX-.1+(h-4.1)/2, BT+1.82, (i-1)*1.45); });

  // ---------- entrance: half-round canopy, revolving door, side doors ----------
  { const hc = (r,h) => new THREE.CylinderGeometry(r, r, h, 24, 1, false, 0, PI);
    const EX = 12.6;
    add(hc(5.1,.5), stone, EX, 4.35, 0); add(hc(5.2,.16), bronze, EX, 4.12, 0); add(hc(4.7,.1), team, EX, 4.63, 0);
    for(let i=0;i<9;i++){ const a = -PI/2 + (i+.5)/9*PI; add(cyl(.13,.13,.06,8), lit, EX+4.4*Math.cos(a), 4.03, 4.4*Math.sin(a)); }
    for(const s of [-1,1]){ add(cyl(.2,.2,3.8,12), frame, EX+3.6, 2.2, s*2.9); add(cyl(.34,.36,.35,12), granite, EX+3.6, .47, s*2.9); add(cyl(.32,.2,.2,12), frame, EX+3.6, 4.0, s*2.9); }
    const X = HX+CX-2.4;                                                                  // lobby glass line
    add(cyl(1.35,1.35,2.7,20), mirror[3], X+.5, 1.7, 0); add(cyl(1.5,1.5,.35,20), bronze, X+.5, 3.2, 0); add(cyl(1.45,1.45,.12,20), bronze, X+.5, .36, 0);
    for(let i=0;i<8;i++){ const a = i/8*2*PI; add(B(.1,2.7,.1), frame, X+.5+1.36*Math.cos(a), 1.7, 1.36*Math.sin(a)); }
    for(const s of [-1,1]){ add(B(.24,2.7,2), frame, X+.12, 1.65, s*2.9); for(const t of [-1,1]){ add(B(.28,2.3,.8), mirror[2], X+.13, 1.6, s*2.9+t*.45); add(B(.1,.7,.06), bronze, X+.3, 1.5, s*2.9+t*.12); } }
    for(let i=0;i<2;i++) add(B(1.2, .06, 3.4), i?bronze:granite, 15.9+i*1.2-.1, .34, 0);
  }

  // ---------- rear stone stair and lift shaft ----------
  { const X = -16.2, H = BT+.4, face = X-.95;
    add(box(4.6, H-.3, 6, .12), stone, X+1.35, .3+(H-.3)/2, 0);
    add(box(5, .4, 6.4, .06), stoneB, X+1.35, H+.1, 0); add(box(4.2,.15,5.6,.03), gravel, X+1.35, H+.36, 0);
    add(B(5.0, 1.3, 6.1), team, X+1.18, H-1.1, 0);
    for(let k=0;k<8;k++){ const ly = 4.6 + k*3.62; if(k) add(B(.12,.07,5.9), seam, face-.02, ly-.8, 0);
      for(const z of [-1.6,0,1.6]){ if(ly > H-3.5) continue; add(B(.16,2.1,.75), k%3===1&&!z?lit:mirror[1+(k+z*5+8|0)%3], face, ly+.6, z); add(B(.3,.12,1), stoneB, face-.05, ly-.52, z); add(B(.24,.1,.95), bronze, face-.03, ly+1.7, z); } }
    // service doors
    add(B(.16,2.9,3.2), bronze, face, 1.75, -.9); for(let j=0;j<7;j++) add(B(.12,.3,2.9), gal, face-.08, .6+j*.4, -.9);
    add(B(.16,2.4,1.1), bronze, face, 1.5, 1.95); add(B(.12,2.15,.9), unitD, face-.08, 1.42, 1.95);
    add(B(1.0,.18,5.6), stoneB, face-.35, 3.45, 0); for(const z of [-2.5,2.5]) add(B(.2,.3,.3), lit, face-.12, 3.1, z);
  }

  // ---------- roof equipment ----------
  const fanG = cyl(.62,.62,.2,14), hubG = cyl(.14,.14,.26,8), bladeG = new THREE.BoxGeometry(1.1,.05,.16);
  function fan(x,y,z,s=1,p){ const g = group(x,y,z,p); g.scale.set(s,1,s); add(fanG, gal, 0,.1,0,g); add(cyl(.52,.52,.02,14), unitD, 0,.215,0,g); for(let i=0;i<3;i++) add(bladeG, gal, 0,.25,0,g).rotation.y = i*PI/3; add(hubG, unitD, 0,.17,0,g); }
  function hvac(x, z, ry, n=2){ const g = group(x, YR, z); g.rotation.y = ry; const w = n*1.6+.3;
    add(box(w+.3,.25,2.1,.03), unitD, 0,.12,0,g); add(box(w,1.3,1.8,.06), unit, 0,.88,0,g);
    for(let i=0;i<n;i++) fan((i-(n-1)/2)*1.6, 1.52, 0, 1, g);
    for(const s of [-1,1]) for(let j=0;j<4;j++) add(B(w-.4,.08,.08), unitD, 0, .5+j*.24, s*.92, g); }
  hvac(-1.8, 10.2, 0, 3); hvac(-1.8, -10.2, 0, 3); hvac(-7.4, 9.2, -.5, 2); hvac(-7.4, -9.2, .5, 2); hvac(4.6, 9.3, .5, 2); hvac(4.6, -9.3, -.5, 2);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){ const x = 6.6+i*.1, z = s*(5.2+i*.95); add(cyl(.18,.18,1.1,10), gal, x, YR+.5, z); add(cyl(.32,.32,.12,10), unitD, x, YR+1.08, z); }
    add(box(1.7,.4,1.7,.04), frame, -10.6, YR+.2, s*5.6); add(box(1.4,.2,1.4,.04), mirror[3], -10.6, YR+.45, s*5.6);
    add(box(1.7,.4,1.7,.04), frame, -11.3, YR+.2, s*3.2+s*.2); add(box(1.4,.2,1.4,.04), mirror[3], -11.3, YR+.45, s*3.4);
  }
  // window-cleaning rail round the upper roof with one cradle crane
  facets(outline(UX-1.35, UZ-1.35, UR-1.35, NX, NZ, NA, UC)).forEach(f => { if(f.nx > .9 && Math.abs(f.z) < 5.2 || f.nx<-.9 && Math.abs(f.z)<3.2) return; on(f, B(f.w,.1,.12), unitD, YR+.22, 0); atNode(f, B(.14,.2,.4), gal, YR+.1, 0); });
  { const g = group(-1.3, YR, 11.85); add(B(1.8,.7,1), M(0xd9a21f), 0,.6,0,g); add(B(.35,1.5,.35), unitD, 0,1.5,0,g); add(B(.22,.22,2.6), M(0xd9a21f), 0,2.2,.8,g); add(B(.9,.5,.6), unitD, 0,2.1,-.55,g); for(const s of [-1,1]) add(B(1.6,.08,.08), gal, 0, 2.2, 2+s*.06, g); }
  // terrace: guard rail inside the parapet, wall lights, roof drains
  const RL = facets(outline(HX-.35, HZ-.35, R-.35, NX, NZ, NA));
  RL.forEach(f => { if(inBay(f)||inCore(f)) return; atNode(f, B(.07,.75,.07), frame, Y1+2.12, 0); on(f, B(f.w+.03,.08,.08), frame, Y1+2.5, 0); on(f, B(f.w+.03,.05,.05), frame, Y1+2.15, 0); });
  facets(outline(UX+.2, UZ+.2, UR+.2, 4, 4, 2, UC)).forEach(f => { if(inBay(f)||inCore(f)) return; on(f, B(.35,.5,.2), lit, Y1+1.4, -.05); });
  // rooftop ladder from upper roof onto the penthouse
  { const g = group(DX-DR-.45, D0, 0); for(const s of [-1,1]) add(B(.08,4.7,.08), mats.steel, 0,2.35,s*.28,g); for(let i=0;i<12;i++) add(B(.06,.06,.56), mats.steel, 0,.3+i*.37,0,g); for(const s of [-1,1]) add(B(.7,.08,.08), mats.steel, .3,4.6,s*.28,g); }
}});
