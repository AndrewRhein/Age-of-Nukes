// Market (standalone) — RTS version of the Market: one bold American grocery hall that fills its lot.
// Lot 44 m (X, street/front at +X) × 32 m (Z), same as the original Market. No parking, cars, carts, people or props.
// Hall walls ≈ 10.8 m (1.5× a real store), raised roof monitor ≈ 13.4 m, entrance tower ≈ 18 m + hip roof to ≈ 22.6 m.
// Layout (x): rear loading dock -21.3..-20 | hall -20..14 | entrance tower 12..17.5 | canopy 17.5..21
// Layout (z): grocery hall -14.5..6 | brick shop wing 6..14.5
registerVehicle({ id:'market-rts', name:'Market (standalone)', nation:'United States', role:'Trades resources and sends out trade trucks', build(K){
  const {THREE, add, box, cyl, frustum, extrude, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const concrete = paint(0xb3ada1), kerbC = paint(0xc9c4b7), joint = M(0x77736b), dockC = paint(0xa29d91);
  const wallTan = paint(0xc5b08c), wallTan2 = paint(0xb8a07a), eifs = paint(0xd9ccb0), trim = paint(0x7e6d55);
  const blockB = paint(0x7f624b), brick = paint(0x8f4e39), brickD = paint(0x6f3a2b), cream = paint(0xdcd2bb);
  const roofM = paint(0xc9c8c0), walkPad = paint(0x8f8e88), coping = M(0x666a6e, {roughness:0.6}), metalRoof = paint(0x45584f), metalRib = paint(0x3a4b43);
  const frame = M(0x36322d, {roughness:0.6}), glass = M(0x2b566c, {roughness:0.25}), glassL = M(0x3f6e86, {roughness:0.25});
  const signW = M(0xf1eee5), steelL = M(0x8a8f94, {roughness:0.5}), steel = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const hvac = paint(0xc4c6c1), hvacD = paint(0x979b97), galv = M(0x9ea3a3, {roughness:0.5});
  const doorS = paint(0x75807f), lamp = mats.lamp, white = M(0xeeeae0), yellowP = M(0xd8b02c);

  // ---------- helpers ----------
  const B  = (w,h,d,mat,x,y,z,bev=0.03) => add(box(w,h,d,bev), mat, x, y, z);
  const Bb = (w,h,d,mat,x,y0,z,bev=0.03) => add(box(w,h,d,bev), mat, x, y0+h/2, z);
  const BX = (x0,x1,y0,y1,z0,z1,mat,bev=0.03) => add(box(x1-x0,y1-y0,z1-z0,bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2);
  const C  = (r1,r2,h,mat,x,y0,z,seg=10) => add(cyl(r1,r2,h,seg), mat, x, y0+h/2, z);
  const Cx = (r,len,mat,x,y,z,seg=8) => { const m = add(cyl(r,r,len,seg), mat, x, y, z); m.rotation.z = Math.PI/2; return m; };
  const Cz = (r,len,mat,x,y,z,seg=8) => { const m = add(cyl(r,r,len,seg), mat, x, y, z); m.rotation.x = Math.PI/2; return m; };
  const P = 0.3;               // pad top / floor level
  const XB = -20, XF = 16.5;   // hall back / front wall faces
  const ZL = -14.5, ZM = 6, ZR = 14.5;  // hall left side, hall/wing split, wing right side
  const HH = 10.8, HW = 8.4;   // hall / wing wall tops
  const TX0 = 13, TX1 = 18.3, TZ0 = -9.5, TZ1 = 1.5, TH = 17.6; // entrance tower
  const TCX = (TX0+TX1)/2;

  // window on a face whose normal is ±X (xf = face plane, s = +1 / -1 outward)
  function winX(xf, s, z0, z1, y0, y1, nV=2, nH=1, gm=glass){
    BX(Math.min(xf, xf+s*0.05), Math.max(xf, xf+s*0.05), y0, y1, z0, z1, gm, 0.005);
    const fx0 = Math.min(xf, xf+s*0.11), fx1 = Math.max(xf, xf+s*0.11);
    BX(fx0, fx1, y0-0.09, y0, z0-0.06, z1+0.06, frame, 0.005);
    BX(fx0, fx1, y1, y1+0.09, z0-0.06, z1+0.06, frame, 0.005);
    BX(fx0, fx1, y0, y1, z0-0.06, z0, frame, 0.005); BX(fx0, fx1, y0, y1, z1, z1+0.06, frame, 0.005);
    for(let i=1;i<nV;i++){ const z = z0+(z1-z0)*i/nV; BX(fx0, fx1, y0, y1, z-0.035, z+0.035, frame, 0.005); }
    for(let j=1;j<=nH;j++){ if(nH===1 && j===1 && (y1-y0) < 1.6) break; const y = y0+(y1-y0)*j/(nH+1); BX(fx0, fx1, y-0.035, y+0.035, z0, z1, frame, 0.005); }
    // sill
    BX(Math.min(xf, xf+s*0.2), Math.max(xf, xf+s*0.2), y0-0.17, y0-0.07, z0-0.12, z1+0.12, cream, 0.01);
  }
  // window on a face whose normal is ±Z
  function winZ(zf, s, x0, x1, y0, y1, nV=2, nH=1, gm=glass){
    BX(x0, x1, y0, y1, Math.min(zf, zf+s*0.05), Math.max(zf, zf+s*0.05), gm, 0.005);
    const fz0 = Math.min(zf, zf+s*0.11), fz1 = Math.max(zf, zf+s*0.11);
    BX(x0-0.06, x1+0.06, y0-0.09, y0, fz0, fz1, frame, 0.005);
    BX(x0-0.06, x1+0.06, y1, y1+0.09, fz0, fz1, frame, 0.005);
    BX(x0-0.06, x0, y0, y1, fz0, fz1, frame, 0.005); BX(x1, x1+0.06, y0, y1, fz0, fz1, frame, 0.005);
    for(let i=1;i<nV;i++){ const x = x0+(x1-x0)*i/nV; BX(x-0.035, x+0.035, y0, y1, fz0, fz1, frame, 0.005); }
    for(let j=1;j<=nH;j++){ if(nH===1 && j===1 && (y1-y0) < 1.6) break; const y = y0+(y1-y0)*j/(nH+1); BX(x0, x1, y-0.035, y+0.035, fz0, fz1, frame, 0.005); }
    BX(x0-0.12, x1+0.12, y0-0.17, y0-0.07, Math.min(zf, zf+s*0.2), Math.max(zf, zf+s*0.2), cream, 0.01);
  }
  // wall-pack light on a ±Z face
  function lightZ(zf, s, x, y){ BX(x-0.18, x+0.18, y-0.14, y+0.14, Math.min(zf, zf+s*0.12), Math.max(zf, zf+s*0.12), dark, 0.02); BX(x-0.13, x+0.13, y-0.15, y-0.1, Math.min(zf+s*0.03, zf+s*0.2), Math.max(zf+s*0.03, zf+s*0.2), lamp, 0.005); BX(x-0.14, x+0.14, y-0.1, y+0.12, Math.min(zf+s*0.1, zf+s*0.22), Math.max(zf+s*0.1, zf+s*0.22), dark, 0.02); }
  function lightX(xf, s, z, y){ BX(Math.min(xf, xf+s*0.12), Math.max(xf, xf+s*0.12), y-0.14, y+0.14, z-0.18, z+0.18, dark, 0.02); BX(Math.min(xf+s*0.03, xf+s*0.2), Math.max(xf+s*0.03, xf+s*0.2), y-0.15, y-0.1, z-0.13, z+0.13, lamp, 0.005); BX(Math.min(xf+s*0.1, xf+s*0.22), Math.max(xf+s*0.1, xf+s*0.22), y-0.1, y+0.12, z-0.14, z+0.14, dark, 0.02); }
  // downspout on a ±Z face (from a scupper at yTop to the pad)
  function spoutZ(zf, s, x, yTop){
    const zc = zf + s*0.16;
    BX(x-0.28, x+0.28, yTop-0.55, yTop, Math.min(zf, zf+s*0.36), Math.max(zf, zf+s*0.36), galv, 0.02);   // collector head
    BX(x-0.08, x+0.08, P+0.25, yTop-0.55, zc-0.08, zc+0.08, galv, 0.01);
    BX(x-0.1, x+0.1, P, P+0.25, Math.min(zf, zf+s*0.45), Math.max(zf, zf+s*0.45), galv, 0.01);           // shoe
    for(let y=P+1.2; y<yTop-0.8; y+=2.0) BX(x-0.13, x+0.13, y, y+0.07, Math.min(zf, zf+s*0.27), Math.max(zf, zf+s*0.27), steel, 0.005);
  }
  function spoutX(xf, s, z, yTop){
    const xc = xf + s*0.16;
    BX(Math.min(xf, xf+s*0.36), Math.max(xf, xf+s*0.36), yTop-0.55, yTop, z-0.28, z+0.28, galv, 0.02);
    BX(xc-0.08, xc+0.08, P+0.25, yTop-0.55, z-0.08, z+0.08, galv, 0.01);
    BX(Math.min(xf, xf+s*0.45), Math.max(xf, xf+s*0.45), P, P+0.25, z-0.1, z+0.1, galv, 0.01);
    for(let y=P+1.2; y<yTop-0.8; y+=2.0) BX(Math.min(xf, xf+s*0.27), Math.max(xf, xf+s*0.27), y, y+0.07, z-0.13, z+0.13, steel, 0.005);
  }
  // rooftop packaged HVAC unit
  function hvacUnit(x, y0, z, w, d, h, rot=false){
    const W = rot ? d : w, D = rot ? w : d;
    Bb(W+0.3, 0.35, D+0.3, hvacD, x, y0, z, 0.03);                // curb
    Bb(W, h, D, hvac, x, y0+0.35, z, 0.05);                       // cabinet
    Bb(W+0.08, 0.08, D+0.08, hvacD, x, y0+0.35+h, z, 0.02);       // lid rim
    const yt = y0+0.43+h, nf = Math.max(1, Math.round((rot ? D : W)/1.3));
    for(let i=0;i<nf;i++){
      const t = (i+0.5)/nf, fx = rot ? x : x-W/2+W*t, fz = rot ? z-D/2+D*t : z;
      C(0.48, 0.48, 0.12, dark, fx, yt, fz, 12);                  // fan shroud
      C(0.42, 0.42, 0.03, steel, fx, yt+0.12, fz, 12);            // guard
      Bb(0.08, 0.05, 0.8, steelL, fx, yt+0.15, fz, 0.01);         // guard cross bar
    }
    // louvre strips on the two long faces
    const nl = 4;
    for(let k=0;k<nl;k++){
      const yy = y0+0.55+k*(h-0.4)/nl;
      if(rot){ BX(x-W/2-0.03, x-W/2, yy, yy+0.07, z-D/2+0.2, z+D/2-0.2, hvacD, 0.005); BX(x+W/2, x+W/2+0.03, yy, yy+0.07, z-D/2+0.2, z+D/2-0.2, hvacD, 0.005); }
      else   { BX(x-W/2+0.2, x+W/2-0.2, yy, yy+0.07, z-D/2-0.03, z-D/2, hvacD, 0.005); BX(x-W/2+0.2, x+W/2-0.2, yy, yy+0.07, z+D/2, z+D/2+0.03, hvacD, 0.005); }
    }
    // access panel + duct drop
    if(rot) BX(x+W/2, x+W/2+0.03, y0+0.5, y0+0.35+h-0.15, z-0.35, z+0.35, hvacD, 0.005);
    else    BX(x-0.35, x+0.35, y0+0.5, y0+0.35+h-0.15, z+D/2, z+D/2+0.03, hvacD, 0.005);
    Bb(0.7, 0.5, 0.7, galv, rot ? x-W/2-0.2 : x, y0, rot ? z : z-D/2-0.2, 0.02);
    // electrical disconnect on a post + conduit stub
    const ex = rot ? x+0.3 : x+W/2+0.35, ez = rot ? z+D/2+0.35 : z+0.3;
    Bb(0.12, 0.12, 0.12, dark, ex, y0, ez, 0.01); C(0.03, 0.03, 0.9, steel, ex, y0+0.12, ez, 6);
    Bb(0.3, 0.38, 0.18, galv, ex, y0+0.7, ez, 0.02);
    if(rot) BX(ex-0.03, ex+0.03, y0+0.8, y0+0.86, z+D/2, ez-0.09, steel, 0.005); else BX(x+W/2, ex-0.15, y0+0.8, y0+0.86, ez-0.03, ez+0.03, steel, 0.005);
  }
  // small mushroom exhaust fan / vent stack
  const exhaustFan = (x, y0, z) => { Bb(0.7, 0.3, 0.7, hvacD, x, y0, z, 0.02); C(0.22, 0.22, 0.4, galv, x, y0+0.3, z, 10); C(0.42, 0.25, 0.22, galv, x, y0+0.7, z, 10); C(0.1, 0.42, 0.1, galv, x, y0+0.92, z, 10); };
  const ventPipe = (x, y0, z) => { C(0.13, 0.13, 0.12, dark, x, y0, z, 8); C(0.07, 0.07, 0.55, steel, x, y0+0.12, z, 8); C(0.11, 0.11, 0.06, steel, x, y0+0.67, z, 8); };
  const drain = (x, y0, z) => { C(0.22, 0.22, 0.04, dark, x, y0, z, 8); C(0.14, 0.12, 0.08, steel, x, y0+0.04, z, 8); };
  function skylight(x, y0, z){ Bb(1.6, 0.35, 1.6, roofM, x, y0, z, 0.02); BX(x-0.72, x+0.72, y0+0.35, y0+0.55, z-0.72, z+0.72, glassL, 0.08); BX(x-0.82, x+0.82, y0+0.33, y0+0.4, z-0.82, z+0.82, steelL, 0.01); }

  // ======================= PAD (thin plinth right under the building) =======================
  BX(-21.6, 21.6, 0, 0.22, -15.4, 15.4, concrete, 0.03);
  BX(-21.6, 21.6, 0.2, P, -15.4, 15.4, kerbC, 0.02);
  // front walk scoring under the canopy and along the storefronts
  for(let z=-15; z<15.2; z+=1.5) BX(XF+0.1, 21.5, P, P+0.006, z-0.015, z+0.015, joint, 0);
  for(const x of [XF+1.6]) BX(x-0.015, x+0.015, P, P+0.006, -15.3, 15.3, joint, 0);
  // fire-lane yellow kerb edge at the front
  BX(21.5, 21.62, 0.12, P+0.01, -15.4, 15.4, yellowP, 0.005);

  // ======================= GROCERY HALL (x -20..14, z -14.5..6) =======================
  BX(XB, XF, P, HH, ZL, ZM, wallTan, 0.05);
  // split-face block wainscot on all exposed faces
  BX(XB-0.08, XB, P, 1.5, ZL, ZM, blockB, 0.01);
  BX(XB, XF, P, 1.5, ZL-0.08, ZL, blockB, 0.01);
  BX(XF, XF+0.08, P, 1.5, ZL, TZ0, blockB, 0.01); BX(XF, XF+0.08, P, 1.5, TZ1, ZM, blockB, 0.01);
  // reveal bands (left side + back), cornice (EIFS)
  for(const y of [1.5, 4.8, 7.4]) { BX(XB-0.07, XB, y, y+0.12, ZL, ZM, trim, 0.01); BX(XB, XF, y, y+0.12, ZL-0.07, ZL, trim, 0.01); }
  BX(XB-0.14, XB, HH-0.6, HH, ZL, ZM, eifs, 0.02);
  BX(XB, XF+0.12, HH-0.6, HH, ZL-0.14, ZL, eifs, 0.02);
  BX(XF, XF+0.14, HH-0.6, HH, ZL, TZ0, eifs, 0.02); BX(XF, XF+0.14, HH-0.6, HH, TZ1, ZM, eifs, 0.02);
  // pilasters on the left side wall (z = -14.5) and back wall (x = -20)
  const sidePil = Array.from({length:10}, (_, i) => -19.6 + i*(XF-0.4+19.6)/9);
  const bayC = i => (sidePil[i]+sidePil[i+1])/2;
  for(const x of sidePil){ BX(x-0.35, x+0.35, P, HH-0.6, ZL-0.22, ZL, wallTan2, 0.02); BX(x-0.42, x+0.42, HH-0.95, HH-0.6, ZL-0.28, ZL, trim, 0.02); BX(x-0.42, x+0.42, P, P+0.5, ZL-0.3, ZL, blockB, 0.02); }
  const backPil = [-14.1, -6.0, 1.6, 5.6];
  for(const z of backPil){ BX(XB-0.22, XB, P, HH-0.6, z-0.35, z+0.35, wallTan2, 0.02); BX(XB-0.28, XB, HH-0.95, HH-0.6, z-0.42, z+0.42, trim, 0.02); }
  // tilt-up panel joints between the pilasters (left side)
  for(let i=0;i<sidePil.length-1;i++){ const x = (sidePil[i]+sidePil[i+1])/2; BX(x-0.03, x+0.03, 1.62, HH-0.6, ZL-0.04, ZL, joint, 0); }
  // team band segments along the long left side
  for(let i=0;i<sidePil.length-1;i++){ const a = sidePil[i]+0.55, b = sidePil[i+1]-0.55; BX(a, b, 8.6, 9.5, ZL-0.1, ZL, team, 0.01); }
  // clerestory windows high on the left side
  for(let i=0;i<sidePil.length-1;i++){ const a = sidePil[i]+0.9, b = sidePil[i+1]-0.9; if(b-a > 1.5) winZ(ZL, -1, a, b, 5.4, 6.9, 3, 0, glass); }
  // wall packs + downspouts on the left side
  for(const i of [0, 3, 6, 8]) lightZ(ZL, -1, bayC(i), 4.3);
  for(const k of [2, 4, 6, 8]) spoutZ(ZL, -1, sidePil[k]+0.75, HH-0.65);
  // two steel exit doors with hoods on the left side
  for(const x of [bayC(1), bayC(5)]){
    BX(x-0.55, x+0.55, P, P+2.2, ZL-0.06, ZL, doorS, 0.01); BX(x-0.65, x+0.65, P+2.2, P+2.3, ZL-0.1, ZL, frame, 0.01);
    BX(x-0.62, x-0.55, P, P+2.2, ZL-0.1, ZL, frame, 0.005); BX(x+0.55, x+0.62, P, P+2.2, ZL-0.1, ZL, frame, 0.005);
    BX(x+0.28, x+0.42, P+1.0, P+1.06, ZL-0.12, ZL-0.06, steelL, 0.005);
    BX(x-0.9, x+0.9, P+2.55, P+2.7, ZL-1.0, ZL, metalRoof, 0.02);   // hood
    for(const dx of [-0.8, 0.8]){ const m = add(box(0.06, 0.06, 1.15, 0.01), steel, x+dx, P+2.25, ZL-0.48); m.rotation.x = -0.5; }
    BX(x-0.8, x+0.8, P, P+0.12, ZL-1.0, ZL, concrete, 0.01);       // stoop
  }
  // parapet walls, coping and roof membrane
  const PT = HH+1.3;
  BX(XB, XF, HH, PT, ZL, ZL+0.35, wallTan, 0.02);
  BX(XB, XB+0.35, HH, PT, ZL+0.35, ZM, wallTan, 0.02);
  BX(XF-0.35, XF, HH, PT, ZL+0.35, TZ0, wallTan, 0.02); BX(XF-0.35, XF, HH, PT, TZ1, ZM, wallTan, 0.02);
  BX(XB+0.35, XF-0.35, HH, PT, ZM-0.3, ZM, wallTan, 0.02); // parapet over the wing junction
  // segmented coping caps
  const copeSegX = (x0, x1, z0, z1, y) => { const n = Math.max(1, Math.round((x1-x0)/1.6)); for(let i=0;i<n;i++){ const a = x0+(x1-x0)*i/n, b = x0+(x1-x0)*(i+1)/n; BX(a+0.01, b-0.01, y, y+0.14, z0, z1, coping, 0.01); } };
  const copeSegZ = (z0, z1, x0, x1, y) => { const n = Math.max(1, Math.round((z1-z0)/1.6)); for(let i=0;i<n;i++){ const a = z0+(z1-z0)*i/n, b = z0+(z1-z0)*(i+1)/n; BX(x0, x1, y, y+0.14, a+0.01, b-0.01, coping, 0.01); } };
  copeSegX(XB-0.08, XF+0.08, ZL-0.08, ZL+0.43, PT);
  copeSegZ(ZL+0.43, ZM+0.08, XB-0.08, XB+0.43, PT);
  copeSegZ(ZL+0.43, TZ0, XF-0.43, XF+0.08, PT); copeSegZ(TZ1, ZM-0.38, XF-0.43, XF+0.08, PT);
  copeSegX(XB+0.43, XF-0.43, ZM-0.38, ZM+0.08, PT);
  BX(XB+0.35, XF-0.35, HH, HH+0.05, ZL+0.35, ZM-0.3, roofM, 0.01);
  // scuppers through the left parapet feed the downspouts (already at HH-0.65); roof drains
  for(const [x,z] of [[-16,-11],[-8,-11],[0,-11],[8,-11],[-16,3],[-8,3],[0,3],[8,3]]) drain(x, HH+0.05, z);
  // walkway pads across the roof
  for(let x=-18.5; x<12.5; x+=1.25) BX(x, x+1.1, HH+0.05, HH+0.09, -11.1, -10.5, walkPad, 0.005);

  // ---------- raised roof monitor (clerestory) over the sales floor ----------
  const MX0 = -14, MX1 = 8, MZ0 = -10, MZ1 = 1.5, MH = HH+2.6;
  BX(MX0, MX1, HH, MH, MZ0, MZ1, eifs, 0.04);
  BX(MX0-0.05, MX1+0.05, MH-0.12, MH+0.55, MZ0-0.05, MZ1+0.05, wallTan, 0.02);  // monitor parapet
  copeSegX(MX0-0.12, MX1+0.12, MZ0-0.12, MZ0+0.25, MH+0.55); copeSegX(MX0-0.12, MX1+0.12, MZ1-0.25, MZ1+0.12, MH+0.55);
  copeSegZ(MZ0+0.25, MZ1-0.25, MX0-0.12, MX0+0.25, MH+0.55); copeSegZ(MZ0+0.25, MZ1-0.25, MX1-0.25, MX1+0.12, MH+0.55);
  BX(MX0+0.2, MX1-0.2, MH+0.4, MH+0.45, MZ0+0.2, MZ1-0.2, roofM, 0.01);
  // clerestory glazing ribbons on both long faces
  for(let x=MX0+0.6; x<MX1-1.2; x+=2.5){ winZ(MZ0, -1, x, x+2.0, HH+0.7, MH-0.45, 3, 0, glassL); winZ(MZ1, 1, x, x+2.0, HH+0.7, MH-0.45, 3, 0, glassL); }
  // team band on the monitor ends
  BX(MX0-0.1, MX0, HH+0.9, HH+1.9, MZ0+0.6, MZ1-0.6, team, 0.01); BX(MX1, MX1+0.1, HH+0.9, HH+1.9, MZ0+0.6, MZ1-0.6, team, 0.01);
  for(const [x,z] of [[-11,-6],[-7,-6],[-3,-6],[1,-6],[5,-6],[-11,-2.5],[-7,-2.5],[-3,-2.5],[1,-2.5],[5,-2.5]]) skylight(x, MH+0.45, z);
  for(const x of [-12.5, -5, 2.5, 6.5]) exhaustFan(x, MH+0.45, -8.4);

  // ---------- rooftop equipment on the hall ----------
  hvacUnit(-17.2, HH+0.05, -12.2, 2.6, 1.6, 1.3);
  hvacUnit(-17.2, HH+0.05, -4.0, 2.6, 1.6, 1.3, true);
  hvacUnit(-17.2, HH+0.05, 3.4, 2.6, 1.6, 1.3);
  hvacUnit(-9.5, HH+0.05, 3.5, 3.2, 1.8, 1.4);
  hvacUnit(-2.0, HH+0.05, 3.5, 3.2, 1.8, 1.4);
  hvacUnit(11.0, HH+0.05, -12.3, 2.6, 1.6, 1.3);
  hvacUnit(10.6, HH+0.05, -4.0, 2.6, 1.6, 1.3, true);
  hvacUnit(12.0, HH+0.05, 3.4, 2.6, 1.6, 1.3);
  hvacUnit(-9.0, HH+0.05, -12.6, 2.8, 1.5, 1.2);
  hvacUnit(0.5, HH+0.05, -12.6, 2.8, 1.5, 1.2);
  // refrigeration condenser rack (long low unit with many fans)
  Bb(6.2, 0.3, 1.9, hvacD, 5.0+0.0, HH+0.05, 3.2, 0.02);
  Bb(6.0, 1.0, 1.7, hvac, 5.0, HH+0.35, 3.2, 0.04);
  for(let i=0;i<4;i++){ const fx = 5.0-2.25+i*1.5; C(0.55, 0.55, 0.1, dark, fx, HH+1.35, 3.2, 12); C(0.48, 0.48, 0.03, steel, fx, HH+1.45, 3.2, 12); Bb(0.07, 0.05, 1.0, steelL, fx, HH+1.48, 3.2, 0.01); }
  for(let i=0;i<7;i++) BX(5.0-2.9+i*0.95, 5.0-2.9+i*0.95+0.06, HH+0.35, HH+1.35, 3.2-0.88, 3.2-0.85, hvacD, 0.005);
  // refrigerant pipe run on sleepers from the rack to the monitor wall
  for(let x=0.8; x<=1.95; x+=1.2) Bb(0.25, 0.15, 0.5, dark, x, HH+0.05, 3.2, 0.01);
  Cx(0.07, 1.4, steelL, 1.3, HH+0.3, 3.05); Cx(0.05, 1.4, steelL, 1.3, HH+0.3, 3.3);
  // vent stacks, roof hatch with ladder rails, small exhaust fans
  for(const [x,z] of [[-12,-13.4],[-4,-13.4],[4,-13.4],[14,-13.4],[-12,4.8],[4,4.8],[-19,-8],[-19,0]]) ventPipe(x, HH+0.05, z);
  for(const [x,z] of [[-14,-12.6],[6,-12.6],[12.0,-0.5]]) exhaustFan(x, HH+0.05, z);
  Bb(1.2, 0.5, 1.2, hvacD, -18.5, HH+0.05, -10.0, 0.02); BX(-19.1, -17.9, HH+0.55, HH+0.65, -10.6, -9.4, galv, 0.02);
  for(const dz of [-0.35, 0.35]){ C(0.03, 0.03, 1.1, yellowP, -18.0, HH+0.55, -10.0+dz, 6); }
  // satellite dish on a bracket at the monitor wall
  BX(MX1, MX1+0.5, HH+0.05, HH+1.6, -9.0, -8.6, steel, 0.01);
  { const d = add(new THREE.CylinderGeometry(0.55, 0.12, 0.25, 12), white, MX1+0.75, HH+1.6, -8.8); d.rotation.z = -1.0; }

  // ======================= BRICK SHOP WING (x -20..14, z 6..14.5) =======================
  BX(XB, XF, P, HW, ZM, ZR, brick, 0.04);
  // limestone base course, soldier courses and cornice
  BX(XB, XF+0.06, P, 1.1, ZR, ZR+0.08, cream, 0.01); BX(XF, XF+0.08, P, 1.1, ZM, ZR+0.08, cream, 0.01); BX(XB-0.08, XB, P, 1.1, ZM, ZR+0.08, cream, 0.01);
  for(const y of [3.9, 5.7]) { BX(XB, XF+0.05, y, y+0.22, ZR, ZR+0.05, brickD, 0.005); BX(XB-0.05, XB, y, y+0.22, ZM, ZR+0.05, brickD, 0.005); }
  BX(XB-0.15, XF+0.15, HW-0.55, HW, ZR, ZR+0.18, cream, 0.02); BX(XF, XF+0.18, HW-0.55, HW, ZM, ZR+0.15, cream, 0.02); BX(XB-0.18, XB, HW-0.55, HW, ZM, ZR+0.15, cream, 0.02);
  // dentil row under the cornice on the long right side
  for(let x=XB+0.2; x<XF-0.1; x+=0.55) BX(x, x+0.25, HW-0.78, HW-0.55, ZR, ZR+0.12, cream, 0.005);
  // brick piers on the long right side + team band between them
  const wingPil = Array.from({length:10}, (_, i) => -19.7 + i*(XF-0.3+19.7)/9);
  for(const x of wingPil){ BX(x-0.3, x+0.3, 1.1, HW-0.78, ZR, ZR+0.2, brickD, 0.02); BX(x-0.36, x+0.36, 1.1, 1.4, ZR, ZR+0.26, cream, 0.01); }
  for(let i=0;i<wingPil.length-1;i++){ const a = wingPil[i]+0.45, b = wingPil[i+1]-0.45; BX(a, b, 6.25, 6.95, ZR, ZR+0.1, team, 0.01); }
  // two rows of windows per bay on the right side (ground + upper storey)
  for(let i=0;i<wingPil.length-1;i++){
    const a = wingPil[i]+0.8, b = wingPil[i+1]-0.8; if(b-a < 1.2) continue;
    const m = (a+b)/2;
    winZ(ZR, 1, m-1.0, m-0.15, 4.45, 5.55, 1, 0); winZ(ZR, 1, m+0.15, m+1.0, 4.45, 5.55, 1, 0);
    winZ(ZR, 1, m-1.0, m+1.0, 1.7, 3.45, 2, 1);
    BX(m-1.1, m+1.1, 3.45+0.09, 3.75, ZR, ZR+0.1, brickD, 0.005);    // brick lintel
    BX(m-1.1, m-0.05, 5.64, 5.7, ZR, ZR+0.06, brickD, 0.005);
  }
  for(const k of [2, 6]) lightZ(ZR, 1, wingPil[k]+0.72, 3.9);
  for(const k of [1, 4, 7]) spoutZ(ZR, 1, wingPil[k]+0.62, HW-0.6);
  // wing parapet, coping, roof
  const WPT = HW+0.9;
  BX(XB, XF, HW, WPT, ZR-0.3, ZR, brick, 0.02);
  BX(XB, XB+0.3, HW, WPT, ZM, ZR-0.3, brick, 0.02);
  BX(XF-0.3, XF, HW, WPT, ZM, ZR-0.3, brick, 0.02);
  copeSegX(XB-0.08, XF+0.08, ZR-0.38, ZR+0.08, WPT);
  copeSegZ(ZM, ZR-0.38, XB-0.08, XB+0.38, WPT); copeSegZ(ZM, ZR-0.38, XF-0.38, XF+0.08, WPT);
  BX(XB+0.3, XF-0.3, HW, HW+0.05, ZM, ZR-0.3, roofM, 0.01);
  // wing roof equipment
  hvacUnit(-14.0, HW+0.05, 10.3, 2.4, 1.5, 1.1);
  hvacUnit(-4.0, HW+0.05, 10.3, 2.4, 1.5, 1.1);
  hvacUnit(6.0, HW+0.05, 10.3, 2.4, 1.5, 1.1);
  hvacUnit(13.0, HW+0.05, 10.3, 2.4, 1.5, 1.1);
  for(const [x,z] of [[-18,8],[-9,12.8],[1,12.8],[11,8]]) ventPipe(x, HW+0.05, z);
  for(const [x,z] of [[-9,8.5],[1,8.5],[10.5,12.5]]) exhaustFan(x, HW+0.05, z);
  for(const [x,z] of [[-17,12],[-1,7.6],[9,12]]) drain(x, HW+0.05, z);

  // ======================= FRONT FACADE (x = 14) =======================
  // storefront glazing either side of the entrance tower
  function storefront(z0, z1, y0, y1, nV){
    BX(XF, XF+0.06, y0, y1, z0, z1, glass, 0.005);
    BX(XF, XF+0.12, y0-0.1, y0, z0-0.06, z1+0.06, frame, 0.005);
    BX(XF, XF+0.12, y1, y1+0.1, z0-0.06, z1+0.06, frame, 0.005);
    for(let i=0;i<=nV;i++){ const z = z0+(z1-z0)*i/nV; BX(XF, XF+0.12, y0, y1, z-0.045, z+0.045, frame, 0.005); }
    const yt = y0+(y1-y0)*0.72; BX(XF, XF+0.12, yt-0.04, yt+0.04, z0, z1, frame, 0.005);
  }
  storefront(ZL+0.6, TZ0-0.4, 1.6, 4.4, 9);
  storefront(TZ1+0.4, ZM-0.4, 1.6, 4.4, 7);
  BX(XF, XF+0.1, 1.5, 1.6, ZL+0.5, TZ0-0.3, cream, 0.005); BX(XF, XF+0.1, 1.5, 1.6, TZ1+0.3, ZM-0.3, cream, 0.005);
  // upper hall front: blank panels with reveals + team band
  for(const [a,b] of [[ZL+0.6, TZ0-0.4],[TZ1+0.4, ZM-0.4]]){
    BX(XF, XF+0.1, 6.3, 8.2, a+0.2, b-0.2, eifs, 0.02);
    BX(XF, XF+0.12, 8.6, 9.5, a, b, team, 0.01);
  }
  BX(XF, XF+0.08, 7.4, 7.52, ZL, TZ0, trim, 0.005); BX(XF, XF+0.08, 7.4, 7.52, TZ1, ZM, trim, 0.005);
  BX(XF, XF+0.08, 4.8, 4.92, ZL, TZ0, trim, 0.005); BX(XF, XF+0.08, 4.8, 4.92, TZ1, ZM, trim, 0.005);
  // front corner pier at the hall's left corner
  BX(XF-0.1, XF+0.3, P, HH, ZL-0.3, ZL+0.4, wallTan2, 0.03);

  // striped awning run (team colour / white): sloped canopy with a valance, on steel arms
  function awning(z0, z1, yTop, depth){
    const yB = yTop-0.95;
    const pts = [[XF, yTop], [XF+depth, yB], [XF+depth, yB-0.32], [XF+depth-0.08, yB-0.32], [XF+depth-0.08, yB+0.02], [XF, yTop-0.16]];
    const n = Math.max(2, Math.round((z1-z0)/0.5));
    for(let i=0;i<n;i++){ const a = z0+(z1-z0)*i/n, b = z0+(z1-z0)*(i+1)/n; extrude(pts, b-a, i%2 ? white : team, (a+b)/2, undefined, 0.005); }
    for(const z of [z0+0.15, (z0+z1)/2, z1-0.15]){
      const ax0 = XF+0.04, ay0 = yTop-1.1, ax1 = XF+depth-0.12, ay1 = yB-0.02;
      const len = Math.hypot(ax1-ax0, ay1-ay0), m = add(box(len, 0.06, 0.06, 0.01), steel, (ax0+ax1)/2, (ay0+ay1)/2, z);
      m.rotation.z = Math.atan2(ay1-ay0, ax1-ax0);
      BX(XF, XF+0.08, yTop-1.25, yTop-0.95, z-0.08, z+0.08, steel, 0.01);   // wall plate
    }
  }
  awning(ZL+0.5, TZ0-0.3, 5.6, 1.8);
  awning(TZ1+0.3, ZM-0.3, 5.6, 1.8);

  // ---------- shop wing front: three shopfronts ----------
  const shops = [[6.3, 9.0], [9.15, 11.85], [12.0, 14.3]];
  for(const [a,b] of shops){
    const m = (a+b)/2;
    BX(XF, XF+0.1, P, 0.9, a, b, cream, 0.01);                              // stall riser
    BX(XF, XF+0.06, 0.9, 3.3, a+0.1, m-0.55, glass, 0.005); BX(XF, XF+0.06, 0.9, 3.3, m+0.55, b-0.1, glass, 0.005);
    BX(XF, XF+0.06, P, 3.0, m-0.5, m+0.5, glassL, 0.005);                   // door glass
    BX(XF, XF+0.12, 3.0, 3.1, m-0.55, m+0.55, frame, 0.005);
    for(const z of [a+0.05, m-0.55, m+0.55, b-0.05]) BX(XF, XF+0.12, P, 3.3, z-0.05, z+0.05, frame, 0.005);
    BX(XF, XF+0.12, 3.3, 3.42, a, b, frame, 0.005);
    BX(XF, XF+0.06, 3.42, 3.95, a+0.1, b-0.1, glassL, 0.005);               // transom
    BX(XF+0.06, XF+0.16, 1.4, 1.46, m+0.15, m+0.4, steelL, 0.005);          // door pull
    BX(XF, XF+0.12, 4.9, 5.75, a+0.15, b-0.15, signW, 0.01);               // blank sign band
    BX(XF, XF+0.16, 4.82, 4.9, a+0.1, b-0.1, frame, 0.005); BX(XF, XF+0.16, 5.75, 5.83, a+0.1, b-0.1, frame, 0.005);
    winX(XF, 1, a+0.3, m-0.15, 6.2, 7.5, 1, 0); winX(XF, 1, m+0.15, b-0.3, 6.2, 7.5, 1, 0);
    // gooseneck sign lights
    for(const z of [a+0.6, b-0.6]){ BX(XF, XF+0.08, 6.0, 6.15, z-0.06, z+0.06, steel, 0.005); BX(XF, XF+0.45, 6.04, 6.1, z-0.03, z+0.03, steel, 0.005); C(0.1, 0.06, 0.12, dark, XF+0.45, 5.92, z, 8); }
  }
  for(const z of [9.07, 11.92]) BX(XF, XF+0.2, P, HW-0.55, z-0.12, z+0.12, brickD, 0.01);   // piers between shops
  BX(XF, XF+0.22, P, HW-0.55, ZR-0.2, ZR+0.2, brickD, 0.01);                                 // corner pier
  awning(6.3, 14.3, 4.75, 1.6);

  // ======================= ENTRANCE TOWER =======================
  BX(TX0, TX1, P, TH, TZ0, TZ1, wallTan, 0.05);
  // corner piers running full height
  for(const z of [TZ0, TZ1]) BX(TX1-0.35, TX1+0.25, P, TH, z-0.3, z+0.3, wallTan2, 0.03);
  for(const z of [TZ0, TZ1]) BX(TX0-0.25, TX0+0.35, HH, TH, z-0.3, z+0.3, wallTan2, 0.03);
  // block base on the tower's projecting faces
  BX(TX1, TX1+0.08, P, 1.2, TZ0+0.3, -7.9, blockB, 0.01); BX(TX1, TX1+0.08, P, 1.2, -0.1, TZ1-0.3, blockB, 0.01);
  for(const s of [-1, 1]){ const zf = s<0 ? TZ0 : TZ1; BX(XF, TX1-0.35, P, 1.2, Math.min(zf, zf+s*0.08), Math.max(zf, zf+s*0.08), blockB, 0.01); }
  // tall glazed entrance portal on the front face
  const PZ0 = -7.6, PZ1 = -0.4, PY1 = 9.2;
  BX(TX1, TX1+0.06, P, PY1, PZ0, PZ1, glass, 0.005);
  BX(TX1, TX1+0.14, PY1, PY1+0.12, PZ0-0.08, PZ1+0.08, frame, 0.005);
  for(let i=0;i<=6;i++){ const z = PZ0+(PZ1-PZ0)*i/6; BX(TX1, TX1+0.14, P, PY1, z-0.06, z+0.06, frame, 0.005); }
  for(const y of [3.0, 5.6, 7.4]) BX(TX1, TX1+0.14, y-0.05, y+0.05, PZ0, PZ1, frame, 0.005);
  // automatic sliding doors (two pairs) with header boxes
  for(const zc of [-5.6, -2.4]){
    BX(TX1+0.06, TX1+0.12, P, 2.9, zc-1.0, zc+1.0, glassL, 0.005);
    BX(TX1+0.06, TX1+0.16, P, 2.9, zc-0.03, zc+0.03, frame, 0.005);
    BX(TX1+0.06, TX1+0.32, 2.9, 3.25, zc-1.1, zc+1.1, steelL, 0.01);
    BX(TX1+0.32, TX1+0.34, 3.0, 3.1, zc-0.3, zc+0.3, mats.red, 0.005);   // motion sensor
  }
  // portal surround
  BX(TX1, TX1+0.28, P, PY1+0.4, PZ0-0.5, PZ0-0.08, eifs, 0.02); BX(TX1, TX1+0.28, P, PY1+0.4, PZ1+0.08, PZ1+0.5, eifs, 0.02);
  BX(TX1, TX1+0.28, PY1+0.12, PY1+0.5, PZ0-0.5, PZ1+0.5, eifs, 0.02);
  // blank sign panel above the portal (big, framed, lit)
  const SY0 = 10.0, SY1 = 14.2;
  BX(TX1, TX1+0.3, SY0-0.2, SY1+0.2, -8.6, 0.6, frame, 0.03);
  BX(TX1+0.3, TX1+0.36, SY0, SY1, -8.4, 0.4, signW, 0.01);
  for(const z of [-7.4, -4.0, -0.6]){ BX(TX1+0.25, TX1+0.95, SY1+0.22, SY1+0.3, z-0.04, z+0.04, steel, 0.005); BX(TX1+0.9, TX1+1.05, SY1+0.05, SY1+0.3, z-0.25, z+0.25, dark, 0.01); BX(TX1, TX1+0.3, SY1+0.2, SY1+0.36, z-0.08, z+0.08, steel, 0.005); }
  // tower faces: team band, louvre vents, cornice (all four faces)
  const BY0 = 15.0, BY1 = 15.8;
  BX(TX1, TX1+0.12, BY0, BY1, TZ0+0.3, TZ1-0.3, team, 0.01);
  BX(TX0-0.12, TX0, BY0, BY1, TZ0+0.3, TZ1-0.3, team, 0.01);
  BX(TX0+0.35, TX1-0.35, BY0, BY1, TZ0-0.12, TZ0, team, 0.01);
  BX(TX0+0.35, TX1-0.35, BY0, BY1, TZ1, TZ1+0.12, team, 0.01);
  // louvres between band and cornice
  for(const z of [-7.5, -4.0, -0.5]){ BX(TX1, TX1+0.08, 16.0, 16.85, z-0.7, z+0.7, frame, 0.005); for(let k=0;k<4;k++) BX(TX1+0.04, TX1+0.14, 16.08+k*0.2, 16.16+k*0.2, z-0.64, z+0.64, steelL, 0.005); }
  for(const z of [-6.5, -1.5]){ BX(TX0-0.08, TX0, 16.0, 16.85, z-0.7, z+0.7, frame, 0.005); for(let k=0;k<4;k++) BX(TX0-0.14, TX0-0.04, 16.08+k*0.2, 16.16+k*0.2, z-0.64, z+0.64, steelL, 0.005); }
  for(const s of [-1, 1]){ const zf = s<0 ? TZ0 : TZ1;
    for(const x of [TX0+1.5, TX1-1.5]){ BX(x-0.7, x+0.7, 16.0, 16.85, Math.min(zf, zf+s*0.08), Math.max(zf, zf+s*0.08), frame, 0.005); for(let k=0;k<4;k++) BX(x-0.64, x+0.64, 16.08+k*0.2, 16.16+k*0.2, Math.min(zf+s*0.04, zf+s*0.14), Math.max(zf+s*0.04, zf+s*0.14), steelL, 0.005); }
    // tall windows on the side faces above the hall roof and on the projecting part
    winZ(zf, s, TX0+0.9, TX0+2.35, 11.4, 14.4, 1, 1); winZ(zf, s, TX1-2.35, TX1-0.9, 11.4, 14.4, 1, 1);
    winZ(zf, s, XF+0.3, TX1-0.6, 1.7, 9.0, 1, 2);
    BX(XF+0.15, TX1-0.45, 9.4, 9.6, Math.min(zf, zf+s*0.1), Math.max(zf, zf+s*0.1), trim, 0.005);
  }
  // cornice with dentils
  BX(TX0-0.4, TX1+0.4, TH-0.7, TH-0.45, TZ0-0.4, TZ1+0.4, eifs, 0.02);
  BX(TX0-0.55, TX1+0.55, TH-0.45, TH, TZ0-0.55, TZ1+0.55, trim, 0.03);
  for(let z=TZ0-0.1; z<TZ1+0.1; z+=0.6){ BX(TX1+0.25, TX1+0.4, TH-0.95, TH-0.7, z, z+0.25, eifs, 0.005); BX(TX0-0.4, TX0-0.25, TH-0.95, TH-0.7, z, z+0.25, eifs, 0.005); }
  for(let x=TX0+0.1; x<TX1-0.1; x+=0.6){ BX(x, x+0.25, TH-0.95, TH-0.7, TZ0-0.4, TZ0-0.25, eifs, 0.005); BX(x, x+0.25, TH-0.95, TH-0.7, TZ1+0.25, TZ1+0.4, eifs, 0.005); }
  // green standing-seam hip roof
  const RY0 = TH, RY1 = TH+4.6, ex = 0.75, rx0 = TX0-ex, rx1 = TX1+ex, rz0 = TZ0-ex, rz1 = TZ1+ex;
  const ridge = [[TCX-0.85, -4.9], [TCX+0.85, -4.9], [TCX+0.85, -3.1], [TCX-0.85, -3.1]];
  frustum([[rx0, rz0], [rx1, rz0], [rx1, rz1], [rx0, rz1]], ridge, RY0, RY1, metalRoof);
  // fascia/eave band
  BX(rx0, rx1, RY0-0.05, RY0+0.25, rz0, rz0+0.25, metalRib, 0.02); BX(rx0, rx1, RY0-0.05, RY0+0.25, rz1-0.25, rz1, metalRib, 0.02);
  BX(rx0, rx0+0.25, RY0-0.05, RY0+0.25, rz0+0.25, rz1-0.25, metalRib, 0.02); BX(rx1-0.25, rx1, RY0-0.05, RY0+0.25, rz0+0.25, rz1-0.25, metalRib, 0.02);
  // hip caps along the four hips + standing seams on the slopes (thin ribs laid on the roof planes)
  const lerp = (a, b, t) => a + (b - a) * t;
  function ribOnSlope(p0, p1){ // p = [x,y,z]; rib from p0 to p1 sitting on the roof plane
    const dx = p1[0]-p0[0], dy = p1[1]-p0[1], dz = p1[2]-p0[2], len = Math.hypot(dx, dy, dz);
    const m = add(new THREE.BoxGeometry(0.09, 0.09, len), metalRib, (p0[0]+p1[0])/2, (p0[1]+p1[1])/2, (p0[2]+p1[2])/2);
    m.lookAt(m.position.x + dx, m.position.y + dy, m.position.z + dz);
    return m;
  }
  const corners = [[rx0, rz0], [rx1, rz0], [rx1, rz1], [rx0, rz1]];
  for(let i=0;i<4;i++) ribOnSlope([corners[i][0], RY0, corners[i][1]], [ridge[i][0], RY1, ridge[i][1]]).scale.set(1.8, 1.8, 1);
  // seams: on each face, lines from eave to the ridge edge/hips
  const faces = [[0,1],[1,2],[2,3],[3,0]];
  for(const [i,j] of faces){
    const n = 9;
    for(let k=1;k<n;k++){
      const t = k/n;
      const e = [lerp(corners[i][0], corners[j][0], t), RY0+0.25, lerp(corners[i][1], corners[j][1], t)];
      const r = [lerp(ridge[i][0], ridge[j][0], t), RY1, lerp(ridge[i][1], ridge[j][1], t)];
      // sit the rib just above the plane by nudging toward the ridge-top centre's outward normal
      const p0 = [lerp(e[0], r[0], 0.04), lerp(e[1], r[1], 0.04)+0.04, lerp(e[2], r[2], 0.04)];
      const p1 = [lerp(e[0], r[0], 0.97), lerp(e[1], r[1], 0.97)+0.04, lerp(e[2], r[2], 0.97)];
      ribOnSlope(p0, p1);
    }
  }
  // ridge cap + lantern with a team-colour banner on a pole
  BX(TCX-0.95, TCX+0.95, RY1-0.05, RY1+0.2, -5.0, -3.0, metalRib, 0.02);
  BX(TCX-0.6, TCX+0.6, RY1+0.2, RY1+1.4, -4.6, -3.4, eifs, 0.03);
  for(const s of [-1, 1]){ BX(TCX-0.4, TCX+0.4, RY1+0.45, RY1+1.2, s<0 ? -4.66 : -3.4, s<0 ? -4.6 : -3.34, frame, 0.005); BX(s<0 ? TCX-0.66 : TCX+0.6, s<0 ? TCX-0.6 : TCX+0.66, RY1+0.45, RY1+1.2, -4.4, -3.6, frame, 0.005); }
  frustum([[TCX-0.75, -4.75], [TCX+0.75, -4.75], [TCX+0.75, -3.25], [TCX-0.75, -3.25]], [[TCX-0.03, -4.03], [TCX+0.03, -4.03], [TCX+0.03, -3.97], [TCX-0.03, -3.97]], RY1+1.4, RY1+2.3, metalRoof);
  C(0.05, 0.05, 2.4, steelL, TCX, RY1+2.1, -4.0, 8);
  C(0.1, 0.1, 0.1, steelL, TCX, RY1+4.5, -4.0, 8);
  BX(TCX-0.03, TCX+0.03, RY1+3.4, RY1+4.3, -3.95, -2.55, team, 0.005);

  // ======================= ENTRANCE CANOPY =======================
  const CX0 = TX1, CX1 = 21.35, CZ0 = -8.8, CZ1 = 0.8, CY0 = 6.0, CY1 = 6.9;
  BX(CX0, CX1, CY0, CY1, CZ0, CZ1, eifs, 0.04);                         // deck
  BX(CX0, CX1+0.1, CY1, CY1+0.5, CZ0-0.1, CZ0+0.25, wallTan, 0.02);     // raised fascia parapet
  BX(CX0, CX1+0.1, CY1, CY1+0.5, CZ1-0.25, CZ1+0.1, wallTan, 0.02);
  BX(CX1-0.25, CX1+0.1, CY1, CY1+0.5, CZ0+0.25, CZ1-0.25, wallTan, 0.02);
  BX(CX0, CX1+0.16, CY1+0.5, CY1+0.62, CZ0-0.16, CZ1+0.16, coping, 0.01);
  BX(CX0+0.1, CX1-0.25, CY1, CY1+0.03, CZ0+0.25, CZ1-0.25, roofM, 0.005);
  // team band on the fascia (front + both sides)
  BX(CX1, CX1+0.12, CY0+0.15, CY1-0.1, CZ0+0.3, CZ1-0.3, team, 0.01);
  BX(CX0+0.4, CX1-0.2, CY0+0.15, CY1-0.1, CZ0-0.12, CZ0, team, 0.01);
  BX(CX0+0.4, CX1-0.2, CY0+0.15, CY1-0.1, CZ1, CZ1+0.12, team, 0.01);
  // soffit downlights
  for(const x of [CX0+0.7, (CX0+CX1)/2-0.15, CX1-1.2]) for(let z=CZ0+1.2; z<CZ1-0.8; z+=1.8){ C(0.16, 0.16, 0.05, steelL, x, CY0-0.05, z, 10); C(0.11, 0.11, 0.02, lamp, x, CY0-0.07, z, 10); }
  // four round columns with bases and capitals
  for(const z of [-8.2, -5.2, -2.0, 0.2]){
    Bb(0.75, 0.4, 0.75, cream, CX1-0.6, P, z, 0.03);
    C(0.27, 0.3, CY0-P-0.85, eifs, CX1-0.6, P+0.4, z, 14);
    C(0.38, 0.29, 0.25, cream, CX1-0.6, CY0-0.45, z, 14);
    Bb(0.75, 0.2, 0.75, cream, CX1-0.6, CY0-0.2, z, 0.02);
  }
  // entry mat strip under the canopy
  BX(TX1+0.1, TX1+1.7, P, P+0.02, PZ0+0.2, PZ1-0.2, dark, 0.005);

  // ======================= REAR LOADING DOCK (x = -20) =======================
  const DH = 1.25;   // dock height
  BX(-21.35, XB, P, P+DH, -13.6, 3.6, dockC, 0.03);
  BX(-21.42, -21.35, P+0.1, P+DH-0.05, -13.6, 3.6, joint, 0.005);   // steel edge angle
  // dock stair + rail
  for(let i=0;i<4;i++) BX(-21.35+i*0.0, -20.95 + 0*i, P, P+(i+1)*DH/4, 3.6+(3-i)*0.32, 3.6+(4-i)*0.32, concrete, 0.01);
  for(const z of [3.65, 4.85]) C(0.035, 0.035, 1.05, yellowP, -21.15, P+DH*0.25, z, 6);
  { const r = add(box(0.06, 0.06, 1.5, 0.01), yellowP, -21.15, P+DH+0.55, 4.25); r.rotation.x = -0.65; }
  // four dock doors with shelters, bumpers, lights; trade-truck bays
  for(const zc of [-11.6, -7.4, -3.2, 1.0]){
    const yd = P+DH;
    BX(XB-0.08, XB, yd, yd+3.3, zc-1.5, zc+1.5, doorS, 0.01);                       // roll-up door
    for(let k=1;k<10;k++) BX(XB-0.11, XB-0.08, yd+k*0.33, yd+k*0.33+0.03, zc-1.48, zc+1.48, steelL, 0.003);
    BX(XB-0.6, XB, yd+3.3, yd+3.9, zc-1.9, zc+1.9, rubber, 0.03);                   // shelter head
    BX(XB-0.6, XB, yd-0.05, yd+3.3, zc-1.9, zc-1.5, rubber, 0.03);
    BX(XB-0.6, XB, yd-0.05, yd+3.3, zc+1.5, zc+1.9, rubber, 0.03);
    BX(XB-0.62, XB-0.58, yd+3.35, yd+3.5, zc-1.85, zc+1.85, yellowP, 0.003);           // guide stripe
    for(const dz of [-1.2, 1.2]) BX(-21.55, -21.35, P+0.35, P+DH-0.15, zc+dz-0.22, zc+dz+0.22, rubber, 0.02);  // bumpers
    BX(-21.4, -21.35, P+DH-0.02, P+DH, zc-1.1, zc+1.1, steelL, 0.003);                // leveller lip
    lightX(XB, -1, zc+2.3, yd+3.0);
    BX(XB-0.35, XB, yd+0.9, yd+1.4, zc-2.15, zc-1.95, dark, 0.01);                    // control box
  }
  // dock canopy on brackets
  BX(-22.0, XB, P+DH+4.6, P+DH+4.85, -13.4, 3.4, metalRoof, 0.02);
  for(let z=-13; z<=3.1; z+=4.0){ const m = add(box(2.3, 0.08, 0.08, 0.01), steel, -21.0, P+DH+4.0, z); m.rotation.z = -0.48; BX(XB-0.1, XB, P+DH+3.4, P+DH+4.7, z-0.08, z+0.08, steel, 0.01); }
  // man door + compactor chute block on the back wall (wing)
  BX(XB-0.06, XB, P, P+2.2, 8.4, 9.5, doorS, 0.01); BX(XB-0.1, XB, P+2.2, P+2.3, 8.3, 9.6, frame, 0.005);
  BX(XB-0.08, XB, P+2.6, P+2.8, 8.2, 9.7, metalRoof, 0.01);
  BX(XB-1.0, XB, P, P+1.8, 10.6, 13.2, hvacD, 0.04); BX(XB-1.05, XB-0.95, P+1.0, P+1.6, 11.0, 12.8, dark, 0.01);
  for(const z of [7.2, 13.8]) spoutX(XB, -1, z, HW-0.6);
  for(const z of [-13.9, 4.6]) spoutX(XB, -1, z, HH-0.65);
  lightX(XB, -1, 10.0, 3.5);
  // team band segments on the back wall above the dock canopy
  for(const [a,b] of [[-13.6,-9.6],[-9.4,-5.5],[-5.3,-1.3],[-1.1,3.6]]) BX(XB-0.1, XB, 8.2, 9.0, a, b, team, 0.01);
  for(const [a,b] of [[6.4,10.2],[10.6,14.2]]) BX(XB-0.1, XB, 6.25, 6.95, a, b, team, 0.01);
  // utility meters + conduit on the back wall
  for(let i=0;i<4;i++){ BX(XB-0.25, XB, 2.2, 2.75, 5.0+i*0.4, 5.3+i*0.4, galv, 0.02); C(0.09, 0.09, 0.06, glassL, XB-0.28, 2.45, 5.15+i*0.4, 8).rotation.z = Math.PI/2; }
  BX(XB-0.15, XB, 2.75, HH-0.7, 5.55, 5.65, galv, 0.005);
  // ======================= EXTRA STRUCTURE DETAIL =======================
  // pad edge: vertical scoring joints around the plinth faces
  for(let x=-21; x<21.5; x+=1.5){ BX(x-0.02, x+0.02, 0.02, P-0.02, -15.43, -15.39, joint, 0); BX(x-0.02, x+0.02, 0.02, P-0.02, 15.39, 15.43, joint, 0); }
  for(let z=-14.9; z<15.2; z+=1.5){ BX(-21.63, -21.59, 0.02, P-0.02, z-0.02, z+0.02, joint, 0); }
  // quoins (alternating long / short blocks) at the building corners
  function quoins(cx, cz, sx, sz, y0, y1, mat, step=0.62){
    // corner at (cx,cz); sx, sz = outward directions (±1)
    let k = 0;
    for(let y=y0; y+0.45<=y1; y+=step, k++){
      const L = k%2 ? 0.55 : 0.95;
      BX(Math.min(cx-sx*L, cx+sx*0.06), Math.max(cx-sx*L, cx+sx*0.06), y, y+0.42, Math.min(cz-sz*0.45, cz+sz*0.06), Math.max(cz-sz*0.45, cz+sz*0.06), mat, 0.01);
      BX(Math.min(cx-sx*0.45, cx+sx*0.06), Math.max(cx-sx*0.45, cx+sx*0.06), y, y+0.42, Math.min(cz-sz*(1.5-L), cz+sz*0.06), Math.max(cz-sz*(1.5-L), cz+sz*0.06), mat, 0.01);
    }
  }
  quoins(TX1+0.25, TZ0-0.3, 1, -1, 1.4, TH-1.0, eifs);
  quoins(TX1+0.25, TZ1+0.3, 1, 1, 1.4, TH-1.0, eifs);
  quoins(TX0-0.25, TZ0-0.3, -1, -1, HH+1.4, TH-1.0, eifs);
  quoins(TX0-0.25, TZ1+0.3, -1, 1, HH+1.4, TH-1.0, eifs);
  quoins(XF+0.3, ZL-0.3, 1, -1, 1.6, HH-0.7, eifs);
  quoins(XB, ZL, -1, -1, 1.6, HH-0.7, eifs);
  quoins(XB, ZR, -1, 1, 1.2, HW-0.8, cream);
  quoins(XF+0.22, ZR+0.2, 1, 1, 1.2, HW-0.8, cream);
  // split-face block joints in the wainscot (left side + front)
  for(let x=XB+0.4; x<XF; x+=0.8) BX(x-0.02, x+0.02, P, 1.5, ZL-0.1, ZL-0.07, joint, 0);
  for(const y of [0.72, 1.12]) BX(XB, XF, y-0.02, y+0.02, ZL-0.1, ZL-0.07, joint, 0);
  for(let z=ZL+0.4; z<TZ0-0.1; z+=0.8) BX(XF+0.07, XF+0.1, P, 1.5, z-0.02, z+0.02, joint, 0);
  for(let z=TZ1+0.4; z<ZM; z+=0.8) BX(XF+0.07, XF+0.1, P, 1.5, z-0.02, z+0.02, joint, 0);
  // dentil course under the hall cornice (left side + back)
  for(let x=XB+0.3; x<XF-0.2; x+=0.55) BX(x, x+0.25, HH-0.78, HH-0.6, ZL-0.12, ZL, eifs, 0.005);
  for(let z=ZL+0.3; z<ZM-0.2; z+=0.55) BX(XB-0.12, XB, HH-0.78, HH-0.6, z, z+0.25, eifs, 0.005);
  // dentils under the wing cornice (back + front)
  for(let z=ZM+0.3; z<ZR-0.1; z+=0.55){ BX(XB-0.12, XB, HW-0.78, HW-0.55, z, z+0.25, cream, 0.005); BX(XF, XF+0.12, HW-0.78, HW-0.55, z, z+0.25, cream, 0.005); }
  // brick coursing lines on the wing's long side and back
  for(let y=1.55; y<7.6; y+=0.45){
    if(y > 3.85 && y < 4.15) continue; if(y > 5.65 && y < 5.95) continue; if(y > 6.2 && y < 6.98) continue;
    for(let i=0;i<wingPil.length-1;i++) BX(wingPil[i]+0.3, wingPil[i+1]-0.3, y, y+0.025, ZR, ZR+0.02, brickD, 0);
    BX(XB-0.02, XB, y, y+0.025, ZM, ZR, brickD, 0);
  }
  // roof membrane seams
  for(let x=XB+2.5; x<XF-0.5; x+=2.6){ BX(x-0.04, x+0.04, HH+0.05, HH+0.07, ZL+0.4, ZM-0.35, hvacD, 0); BX(x-0.04, x+0.04, HW+0.05, HW+0.07, ZM+0.05, ZR-0.35, hvacD, 0); }
  // walk pads to the wing units
  for(let x=-18.5; x<15; x+=1.25) BX(x, x+1.1, HW+0.05, HW+0.09, 8.0, 8.6, walkPad, 0.005);
  // gas line on sleepers across the hall roof, with drops to the units
  for(const zg of [-13.95, 5.0]){
    for(let x=XB+1.0; x<XF-1; x+=1.6){ Bb(0.3, 0.18, 0.3, dark, x, HH+0.05, zg, 0.01); C(0.025, 0.025, 0.18, steel, x, HH+0.23, zg, 6); }
    Cx(0.06, XF-XB-2.4, yellowP, (XB+XF)/2 - 0.2, HH+0.45, zg, 8);
  }
  // caged access ladder up the left side wall to the hall roof
  { const lx = sidePil[8]-0.62, zr = ZL-0.38, yb = P+0.2, yt = PT+1.0;
    for(const dx of [-0.22, 0.22]){
      BX(lx+dx-0.03, lx+dx+0.03, yb, yt, zr-0.03, zr+0.03, yellowP, 0.005);
      for(let y=yb+0.8; y<PT; y+=2.2) BX(lx+dx-0.03, lx+dx+0.03, y, y+0.06, zr, ZL, steel, 0.005);
    }
    BX(lx-0.25, lx+0.25, PT-0.06, PT+0.0, zr, ZL+0.4, steel, 0.005);   // top bracket over the coping
    for(let y=yb+0.3; y<yt-0.2; y+=0.3) BX(lx-0.22, lx+0.22, y, y+0.035, zr-0.02, zr+0.02, steel, 0.003);
    for(let y=2.6; y<yt-0.1; y+=0.9){
      BX(lx-0.38, lx+0.38, y, y+0.05, zr-0.73, zr-0.68, yellowP, 0.003);
      BX(lx-0.38, lx-0.33, y, y+0.05, zr-0.7, zr, yellowP, 0.003); BX(lx+0.33, lx+0.38, y, y+0.05, zr-0.7, zr, yellowP, 0.003);
      BX(lx-0.38, lx-0.19, y, y+0.05, zr-0.03, zr+0.03, yellowP, 0.003); BX(lx+0.19, lx+0.38, y, y+0.05, zr-0.03, zr+0.03, yellowP, 0.003);
    }
    for(const dx of [-0.36, 0, 0.36]) BX(lx+dx-0.02, lx+dx+0.02, 2.6, yt-0.1, zr-0.72, zr-0.68, yellowP, 0.003);
  }
  // short ladder from the wing roof up to the hall roof (on the hall wall above the wing)
  { const lx = -12.0, zr = ZM+0.3;
    for(const dx of [-0.22, 0.22]){ BX(lx+dx-0.03, lx+dx+0.03, HW+0.05, PT+0.9, zr-0.03, zr+0.03, yellowP, 0.005); BX(lx+dx-0.03, lx+dx+0.03, HW+1.2, HW+1.26, ZM, zr, steel, 0.005); }
    for(let y=HW+0.35; y<PT+0.7; y+=0.3) BX(lx-0.22, lx+0.22, y, y+0.035, zr-0.02, zr+0.02, steel, 0.003);
  }
  // canopy soffit beams
  for(const z of [-6.7, -3.6, -0.9]) BX(CX0, CX1, CY0-0.18, CY0, z-0.1, z+0.1, cream, 0.01);
  BX(CX1-0.85, CX1-0.35, CY0-0.18, CY0, CZ0+0.1, CZ1-0.1, cream, 0.01);
  // EIFS reveal bands on the monitor and tower
  for(const y of [HH+0.45, MH-0.25]){ BX(MX0-0.06, MX0, y, y+0.08, MZ0, MZ1, trim, 0.005); BX(MX1, MX1+0.06, y, y+0.08, MZ0, MZ1, trim, 0.005); }
  for(const y of [3.6, 6.2, 8.8]) for(const s of [-1, 1]){ const zf = s<0 ? TZ0 : TZ1; BX(XF+0.05, TX1-0.35, y, y+0.08, Math.min(zf, zf+s*0.06), Math.max(zf, zf+s*0.06), trim, 0.005); }
  // sunshade fins over the clerestory windows (left side) and the monitor glazing
  for(let i=0;i<sidePil.length-1;i++){ const a = sidePil[i]+0.8, b = sidePil[i+1]-0.8; if(b-a < 1.7) continue;
    BX(a, b, 7.08, 7.16, ZL-0.75, ZL, steelL, 0.01);
    for(const x of [a+0.1, b-0.1]){ const m = add(box(0.05, 0.05, 0.95, 0.01), steel, x, 7.4, ZL-0.36); m.rotation.x = 0.62; }
  }
  for(let x=MX0+0.6; x<MX1-1.2; x+=2.5) for(const s of [-1, 1]){ const zf = s<0 ? MZ0 : MZ1; BX(x-0.1, x+2.1, MH-0.32, MH-0.25, Math.min(zf, zf+s*0.55), Math.max(zf, zf+s*0.55), steelL, 0.01); }
  // scuppers through the parapets above the downspouts
  for(const k of [2, 4, 6, 8]){ const x = sidePil[k]+0.75; BX(x-0.18, x+0.18, HH-0.1, HH+0.18, ZL-0.42, ZL+0.35, galv, 0.01); }
  for(const k of [1, 4, 7]){ const x = wingPil[k]+0.62; BX(x-0.18, x+0.18, HW-0.1, HW+0.18, ZR-0.3, ZR+0.42, galv, 0.01); }
  // brick coursing on the wing front above the awnings, between the piers
  for(let y=6.0; y<7.7; y+=0.45) for(const [a,b] of shops){ BX(XF, XF+0.02, y, y+0.025, a+0.15, b-0.15, brickD, 0); }
  // membrane flashing turned up the inside of the parapets
  BX(XB+0.35, XF-0.35, HH+0.05, HH+0.35, ZL+0.35, ZL+0.4, roofM, 0.005);
  BX(XB+0.35, XB+0.4, HH+0.05, HH+0.35, ZL+0.4, ZM-0.3, roofM, 0.005);
  BX(XB+0.35, XF-0.35, HH+0.05, HH+0.35, ZM-0.35, ZM-0.3, roofM, 0.005);
  BX(XB+0.3, XF-0.3, HW+0.05, HW+0.3, ZR-0.35, ZR-0.3, roofM, 0.005);
  // windows on the tower's back face above the hall roof
  winX(TX0, -1, -7.6, -5.4, 11.6, 14.2, 2, 1); winX(TX0, -1, -2.6, -0.4, 11.6, 14.2, 2, 1);
  // panel joints between the monitor's glazing groups
  for(let x=MX0+0.6-0.25; x<MX1-0.5; x+=2.5){ BX(x-0.04, x+0.04, HH+0.1, MH-0.15, MZ0-0.04, MZ0, joint, 0); BX(x-0.04, x+0.04, HH+0.1, MH-0.15, MZ1, MZ1+0.04, joint, 0); }
  // pilasters framing the blank panels on the hall front
  for(const z of [ZL+0.5, TZ0-0.3, TZ1+0.3, ZM-0.3]){ BX(XF, XF+0.2, 5.65, HH-0.6, z-0.22, z+0.22, wallTan2, 0.02); BX(XF, XF+0.26, HH-0.95, HH-0.6, z-0.28, z+0.28, trim, 0.02); }
}});
