registerVehicle({ id:'lookout', name:'Observation tower', nation:'United States', role:'Long-range spotting', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const conc   = paint(0xaaa79e);
  const concD  = paint(0x8e8b82);
  const steel  = paint(0x8f978a);   // lattice steel (light grey-green, reads against the ground)
  const steelD = paint(0x5f665b);
  const galv   = paint(0xa7aca4);
  const cabM   = paint(0x5d6845);   // OD green cab
  const cabD   = paint(0x454f36);
  const roofM  = paint(0x50544f);
  const deckM  = paint(0x737870);
  const deckD  = paint(0x5c615a);
  const dark   = mats.dark, blk = mats.steel, rub = mats.rubber;
  const glass  = M(0x24343b, {roughness:0.25});
  const lampM  = mats.lamp;
  const redL   = M(0xd23a22, {roughness:0.4, emissive:new THREE.Color(0x3a0800)});
  const yel    = paint(0xc8a22a);

  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const UP = V(0,1,0);
  // box from point a to point b (cross-section w x d)
  function beam(a, b, w, d, mat, parent=K.root, bev=0.03){
    const A = V(...a), B = V(...b), dir = B.clone().sub(A), L = dir.length();
    const m = add(box(w, L, d, bev), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    return m;
  }
  function rod(a, b, r, mat, parent=K.root, seg=8){
    const A = V(...a), B = V(...b), dir = B.clone().sub(A), L = dir.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    return m;
  }
  // bolt head pointing along local +x
  function boltX(x, y, z, parent, r=0.045){
    const b = add(cyl(r, r, 0.06, 6), blk, x, y, z, parent); b.rotation.z = Math.PI/2; return b;
  }

  // ---------- key dimensions ----------
  const PAD = 0.35;            // pad thickness
  const y0 = 1.28, y1 = 54.0;  // leg foot (top of base plate) / deck underside (tower doubled for the RTS camera)
  const hb = 8.45, ht = 4.9;   // leg half-spacing at foot / at top
  const LW = 1.0;              // leg section (chunky so the tall legs read at RTS zoom)
  const h = y => hb + (ht-hb)*(y-y0)/(y1-y0);
  const a = Math.atan((hb-ht)/(y1-y0)), cosA = Math.cos(a);
  const S = y => (y-y0)/cosA;  // distance up a face
  // 13 bracing bays, a little taller at the wide base than near the top
  const NB = 13, LEV = [];
  for(let i=0;i<=NB;i++){ const t = i/NB; LEV.push(+(2.0 + (y1-0.3-2.0)*(t + 0.22*t*(1-t))).toFixed(2)); }
  const DECK0 = y1, DECK1 = y1+0.4, DE = 8.3;     // deck slab and half-size
  const LEVM = LEV.slice(0,-1);                    // levels below the deck
  const CW = 6.0;                                  // cab half-width at floor
  const THETA = [0, -Math.PI/2, Math.PI, Math.PI/2]; // faces +X, +Z, -X, -Z

  // ---------- pad + footings ----------
  add(box(19.8, PAD, 19.8, 0.06), conc, 0, PAD/2, 0);
  for(const s of [-1,1]){   // saw-cut joints in the pad
    add(box(19.6, 0.02, 0.06, 0), concD, 0, PAD+0.005, s*4.2);
    add(box(0.06, 0.02, 19.6, 0), concD, s*4.2, PAD+0.005, 0);
  }
  const corners = [[1,1],[1,-1],[-1,1],[-1,-1]];
  for(const [sx,sz] of corners){
    const cx = sx*hb, cz = sz*hb;
    frustum([[cx-1.25,cz-1.25],[cx+1.25,cz-1.25],[cx+1.25,cz+1.25],[cx-1.25,cz+1.25]],
            [[cx-0.9,cz-0.9],[cx+0.9,cz-0.9],[cx+0.9,cz+0.9],[cx-0.9,cz+0.9]], PAD-0.02, 1.2, conc);
    add(box(1.6, 0.08, 1.6, 0.02), steelD, cx, 1.24, cz);                 // base plate
    for(let i=0;i<8;i++){                                                    // anchor bolts + nuts
      const ang = i/8*Math.PI*2 + Math.PI/8, r = 0.68;
      const bx = cx + Math.cos(ang)*r*1.0, bz = cz + Math.sin(ang)*r*1.0;
      add(cyl(0.04,0.04,0.2,6), blk, bx, 1.36, bz);
      add(cyl(0.075,0.075,0.07,6), dark, bx, 1.31, bz);
    }
    // stiffener plates around the leg foot
    for(const [dx,dz,w,d] of [[0.58,0,0.3,0.06],[-0.58,0,0.3,0.06],[0,0.58,0.06,0.3],[0,-0.58,0.06,0.3]]){
      add(box(w, 0.5, d, 0.01), steelD, cx+dx - sx*0.02, 1.53, cz+dz - sz*0.02);
    }
  }

  // ---------- the four legs ----------
  const legP = (sx,sz,y) => [sx*h(y), y, sz*h(y)];
  const legDir = (sx,sz) => V(sx*(ht-hb), y1-y0, sz*(ht-hb)).normalize();
  function legFrame(sx, sz, y){
    const g = group(...legP(sx,sz,y)); g.quaternion.setFromUnitVectors(UP, legDir(sx,sz)); return g;
  }
  for(const [sx,sz] of corners){
    beam(legP(sx,sz,y0-0.02), legP(sx,sz,y1+0.25), LW, LW, steel, K.root, 0.06);
    // splice collars with bolts at every bracing level
    for(const y of LEVM){
      const g = legFrame(sx,sz,y);
      add(box(LW+0.14, 0.5, LW+0.14, 0.03), steelD, 0, 0, 0, g);
      for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const dy of [-0.13,0.13]) for(const dl of [-0.27,0.27]){
        const b = add(cyl(0.04,0.04,0.06,6), blk, nx*(LW/2+0.09) + nz*dl, dy, nz*(LW/2+0.09) + nx*dl, g);
        if(nx) b.rotation.z = Math.PI/2; else b.rotation.x = Math.PI/2;
      }
    }
    // team-colour bands on each leg
    for(const y of [11.0, 27.5, 44.0]){
      const g = legFrame(sx,sz,y);
      add(box(LW+0.06, 1.4, LW+0.06, 0.02), team, 0, 0, 0, g);
    }
  }

  // ---------- face bracing (girts, X-braces, gussets, bolts) ----------
  const faces = THETA.map(th => { const o = group(0,0,0); o.rotation.y = th; const f = group(hb, y0, 0, o); f.rotation.z = a; return f; });
  const sides = THETA.map(th => { const o = group(0,0,0); o.rotation.y = th; return o; });  // world-level side frames (local +x = outward)
  faces.forEach((f, fi) => {
    LEV.forEach((y, li) => {
      const hw = h(y), s = S(y);
      add(box(0.34, 0.42, 2*hw - 0.3, 0.03), steel, 0, s, 0, f);          // girt
      if(li < LEV.length-1){
        const y2 = LEV[li+1], hw2 = h(y2), s2 = S(y2);
        beam([-0.04, s, -hw+0.3], [-0.04, s2, hw2-0.3], 0.3, 0.3, steel, f);
        beam([ 0.04, s, hw-0.3],  [ 0.04, s2, -hw2+0.3], 0.3, 0.3, steel, f);
        // crossing gusset
        const t = hw/(hw+hw2), sc = s + t*(s2-s);
        add(box(0.06, 0.75, 0.75, 0.01), steelD, 0.2, sc, 0, f).rotation.x = Math.PI/4;
        for(const [ds,dl] of [[0.2,0],[-0.2,0],[0,0.2],[0,-0.2]]) boltX(0.25, sc+ds, dl, f);
      }
      // node gussets inboard of each leg
      if(li < LEV.length-1) for(const sd of [-1,1]){
        const lc = sd*(hw - 0.85);
        add(box(0.06, 1.15, 0.95, 0.01), steelD, 0.2, s+0.15, lc, f);
        for(const [ds,dl] of [[-0.12,-0.25],[-0.12,0.25],[0.4,-0.25],[0.4,0.25],[0.14,-0.25],[0.14,0.25]]) boltX(0.25, s+ds, lc+dl, f);
      }
    });
  });

  // ---------- central stair tower ----------
  const SX = 2.0, SZ = 1.3;
  for(const cx of [-SX,SX]) for(const cz of [-SZ,SZ]) add(box(0.26, DECK0-PAD+0.02, 0.26, 0.03), steelD, cx, (DECK0+PAD)/2, cz);
  const NF = 25, RISE = (DECK1-PAD)/NF;
  for(let k=0;k<NF;k++){
    const ya = PAD + k*RISE, yb = ya + RISE;
    const dirx = (k%2===0) ? 1 : -1, zc = (k%2===0) ? -0.65 : 0.65;
    const xa = -dirx*1.0, xb = dirx*1.0;
    for(const dz of [-0.58, 0.58]) beam([xa, ya-0.12, zc+dz], [xb, yb-0.12, zc+dz], 0.07, 0.3, steelD);  // stringers
    const NT = 13;
    for(let i=0;i<NT;i++){
      const t = (i+0.7)/(NT+0.4);
      add(box(0.26, 0.05, 1.12, 0.01), galv, xa + (xb-xa)*t, ya + (yb-ya)*t, zc);
    }
    const zo = zc + (zc<0 ? -0.6 : 0.6);   // outer handrail
    beam([xa, ya+0.95, zo], [xb, yb+0.95, zo], 0.06, 0.06, yel);
    const zi = zc + (zc<0 ? 0.6 : -0.6);
    beam([xa*0.85, ya+0.95+RISE*0.075, zi], [xb*0.85, yb+0.95-RISE*0.075, zi], 0.05, 0.05, yel);
    for(const t of [0.15, 0.85]) add(box(0.05, 0.98, 0.05, 0.01), yel, xa + (xb-xa)*t, ya + (yb-ya)*t + 0.47, zi);
    for(const t of [0.08, 0.92]){
      const px = xa + (xb-xa)*t, py = ya + (yb-ya)*t;
      add(box(0.06, 0.98, 0.06, 0.01), yel, px, py+0.47, zo);
    }
    if(k < NF-1){    // landing at the top of this flight
      add(box(1.02, 0.08, 2.6, 0.02), galv, dirx*1.5, yb-0.04, 0);
      add(box(0.06, 0.06, 2.6, 0.01), yel, dirx*(SX+0.02), yb+1.0, 0);
      add(box(0.06, 0.06, 2.6, 0.01), yel, dirx*(SX+0.02), yb+0.5, 0);
    }
  }
  // ties from stair tower to the tower faces
  for(const y of LEVM){
    const hw = h(y);
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      beam([sx*SX, y, sz*SZ], [sx*(hw-0.1), y, sz*SZ], 0.2, 0.2, steelD);
      beam([sx*SX, y, sz*SZ], [sx*SX, y, sz*(hw-0.1)], 0.2, 0.2, steelD);
    }
  }

  // ---------- deck + under-deck framing ----------
  add(box(2*DE, DECK1-DECK0, 2*DE, 0.05), deckM, 0, (DECK0+DECK1)/2, 0);
  sides.forEach((o, si) => {
    // fascia channel with segmented team band
    add(box(0.16, 0.55, 2*DE+0.32, 0.03), deckD, DE+0.08, DECK0+0.15, 0, o);
    for(let i=0;i<8;i++){
      const lc = -(DE-0.3) + (i+0.5)*(2*DE-0.6)/8;
      add(box(0.04, 0.32, (2*DE-0.6)/8 - 0.25, 0.01), team, DE+0.18, DECK0+0.18, lc, o);
    }
    // edge beam + outriggers + knee braces
    add(box(0.3, 0.36, 2*DE-0.3, 0.03), steelD, DE-0.3, DECK0-0.18, 0, o);
    for(const lc of [-ht, -1.5, 1.5, ht]) add(box(DE-ht, 0.34, 0.26, 0.03), steelD, (DE+ht)/2-0.1, DECK0-0.17, lc, o);
    const yk = LEV[NB-1], hk = h(yk);
    for(const lc of [-hk+0.4, 0, hk-0.4]) beam([hk-0.05, yk+0.1, lc], [DE-0.35, DECK0-0.3, lc], 0.24, 0.24, steelD, o);
    beam(legP(1,1,yk), [DE-0.45, DECK0-0.3, DE-0.45], 0.26, 0.26, steelD, o);   // corner knee
    // walkway deck-plate seams
    for(let lc=-CW+0.2; lc<CW; lc+=0.4) add(box(DE-CW-0.3, 0.025, 0.05, 0), deckD, (DE+CW)/2, DECK1+0.008, lc, o);
    for(let lc=CW+0.2; lc<DE-0.2; lc+=0.4) add(box(DE-CW-0.3, 0.025, 0.05, 0), deckD, (DE+CW)/2, DECK1+0.008, lc, o);
    // railing: posts, top rail, mid rail, toe board
    const RX = DE-0.22;
    for(let i=0;i<14;i++){
      const lc = -RX + i*(2*RX)/14;
      add(box(0.08, 1.1, 0.08, 0.01), yel, RX, DECK1+0.55, lc, o);
    }
    add(box(0.09, 0.09, 2*RX+0.09, 0.02), yel, RX, DECK1+1.1, 0, o);
    add(box(0.06, 0.06, 2*RX, 0.01), yel, RX, DECK1+0.58, 0, o);
    add(box(0.05, 0.16, 2*RX, 0.01), deckD, RX, DECK1+0.08, 0, o);
  });

  // ---------- cab ----------
  const CY0 = DECK1, CY1 = DECK1+1.1, GY1 = DECK1+3.8, GT = 6.42;   // wall top / glass top / glass top half-width
  add(box(2*CW, CY1-CY0, 2*CW, 0.05), cabM, 0, (CY0+CY1)/2, 0);
  frustum([[-CW+0.04,-CW+0.04],[CW-0.04,-CW+0.04],[CW-0.04,CW-0.04],[-CW+0.04,CW-0.04]],
          [[-GT,-GT],[GT,-GT],[GT,GT],[-GT,GT]], CY1-0.02, GY1+0.02, glass);
  add(box(2*CW+0.24, 0.12, 2*CW+0.24, 0.03), cabD, 0, CY1, 0);            // sill
  add(box(2*GT+0.16, 0.6, 2*GT+0.16, 0.04), cabD, 0, GY1+0.3, 0);         // header
  const RO = 7.1;
  add(box(2*RO, 0.5, 2*RO, 0.06), roofM, 0, GY1+0.85, 0);                  // roof slab with overhang
  const RT = GY1+1.1;                                                     // roof top
  sides.forEach((o, si) => {
    // mullions on the sloped glass
    for(let i=0;i<6;i++){
      const f = -1 + i/3;
      beam([CW+0.02, CY1, f*CW], [GT+0.02, GY1, f*GT], 0.15, 0.15, cabD, o);
    }
    // wall panel seams
    for(let i=0;i<9;i++) add(box(0.05, CY1-CY0-0.1, 0.07, 0.01), cabD, CW+0.02, (CY0+CY1)/2, -4.8+i*1.2, o);
    // segmented team band on roof fascia
    for(let i=0;i<6;i++) add(box(0.05, 0.3, 2.1, 0.01), team, RO+0.01, GY1+0.85, -6.0+i*2.4, o);
    // parapet
    add(box(0.14, 0.32, 2*RO-0.3, 0.02), roofM, RO-0.18, RT+0.16, 0, o);
    add(box(0.2, 0.05, 2*RO-0.2, 0.01), galv, RO-0.18, RT+0.33, 0, o);
    // floodlights under the eave
    for(const lc of [-3.6, 0, 3.6]){
      add(box(0.3, 0.12, 0.12, 0.02), blk, GT+0.23, GY1+0.4, lc, o);
      add(box(0.22, 0.3, 0.5, 0.03), dark, GT+0.45, GY1+0.27, lc, o);
      add(box(0.02, 0.22, 0.4, 0), lampM, GT+0.565, GY1+0.25, lc, o);
    }
    // gutters/drip edge
    add(box(0.12, 0.08, 2*RO, 0.01), galv, RO+0.02, GY1+0.58, 0, o);
  });
  // door on the rear (-X) face
  add(box(0.32, 2.35, 1.4, 0.03), cabD, -CW-0.14, CY0+1.17, 2.2);
  add(box(0.05, 2.05, 1.02, 0.01), team, -CW-0.31, CY0+1.05, 2.2);
  add(box(0.03, 0.5, 0.6, 0), glass, -CW-0.34, CY0+1.6, 2.2);
  add(box(0.08, 0.05, 0.16, 0), galv, -CW-0.36, CY0+1.0, 1.85);
  add(box(0.6, 0.08, 1.6, 0.02), cabD, -CW-0.5, CY0+2.38, 2.2);

  // ---------- binocular mounts on the walkway ----------
  function binos(x, z, yaw){
    const g = group(x, DECK1, z); g.rotation.y = yaw;
    add(cyl(0.22,0.28,0.08,10), blk, 0, 0.04, 0, g);
    add(cyl(0.08,0.1,1.05,8), steelD, 0, 0.58, 0, g);
    add(box(0.2,0.2,0.55,0.03), dark, 0, 1.13, 0, g);
    for(const dz of [-0.2,0.2]){
      add(box(0.12,0.32,0.06,0.01), dark, 0, 1.3, dz, g);
      const t = add(cyl(0.15,0.15,1.0,10), mats.olive, 0.15, 1.45, dz, g); t.rotation.z = Math.PI/2;
      const sh = add(cyl(0.17,0.17,0.22,10), dark, 0.72, 1.45, dz, g); sh.rotation.z = Math.PI/2;
      const ep = add(cyl(0.06,0.06,0.22,8), dark, -0.43, 1.5, dz, g); ep.rotation.z = Math.PI/2;
    }
    add(box(0.16,0.12,0.44,0.02), dark, 0.15, 1.45, 0, g);
  }
  const BX = DE-0.95;
  binos(BX, 3.2, 0); binos(BX, -3.2, 0); binos(-2.0, BX, -Math.PI/2); binos(2.0, -BX, Math.PI/2); binos(-BX, -4.6, Math.PI);

  // ---------- searchlights ----------
  function searchlight(x, y, z, yaw, sc=1){
    const g = group(x, y, z); g.rotation.y = yaw; g.scale.setScalar(sc);
    add(box(0.5,0.08,0.5,0.02), blk, 0, 0.04, 0, g);
    add(cyl(0.1,0.13,0.7,8), steelD, 0, 0.42, 0, g);
    add(cyl(0.24,0.24,0.12,10), dark, 0, 0.82, 0, g);
    for(const dz of [-0.52,0.52]) add(box(0.14,0.7,0.06,0.01), steelD, 0, 1.15, dz, g);
    add(box(0.14,0.08,1.1,0.01), steelD, 0, 0.86, 0, g);
    const d = add(cyl(0.46,0.42,0.85,14), cabD, 0.05, 1.4, 0, g); d.rotation.z = Math.PI/2;
    const r = add(cyl(0.5,0.5,0.1,14), dark, 0.5, 1.4, 0, g); r.rotation.z = Math.PI/2;
    const l = add(cyl(0.4,0.4,0.04,14), lampM, 0.56, 1.4, 0, g); l.rotation.z = Math.PI/2;
    const c = add(cyl(0.3,0.42,0.18,14), cabD, -0.45, 1.4, 0, g); c.rotation.z = Math.PI/2;
    for(const dz of [-0.48,0.48]){ const p = add(cyl(0.08,0.08,0.06,8), blk, 0, 1.4, dz, g); p.rotation.x = Math.PI/2; }
    add(box(0.06,0.06,0.5,0.01), blk, 0.05, 1.9, 0, g);
    for(const dz of [-0.2,0.2]) add(box(0.06,0.06,0.06,0), blk, 0.05, 1.85, dz, g);
  }
  searchlight(DE-1.0, DECK1, DE-1.0, Math.PI/4);
  searchlight(DE-1.0, DECK1, -(DE-1.0), -Math.PI/4);
  searchlight(-(DE-1.0), DECK1, DE-1.0, Math.PI*3/4);

  // ---------- roof equipment ----------
  // HVAC unit
  add(box(1.8, 0.9, 1.3, 0.05), galv, -4.2, RT+0.45, -1.6);
  add(cyl(0.45,0.45,0.08,12), dark, -4.6, RT+0.94, -1.6);
  for(let i=0;i<5;i++) add(box(0.02, 0.6, 0.12, 0), steelD, -3.29, RT+0.45, -1.6 - 0.44 + i*0.22);
  // radar mast (square lattice)
  const MB = RT, MT = RT + 4.8, MW = 0.55;
  add(box(1.6, 0.12, 1.6, 0.02), steelD, 0, RT+0.06, 0);
  for(const mx of [-MW,MW]) for(const mz of [-MW,MW]) add(box(0.14, MT-MB, 0.14, 0.02), steel, mx, (MB+MT)/2, mz);
  for(let i=0;i<=5;i++){
    const y = MB + 0.3 + i*(MT-MB-0.3)/5;
    for(const sd of [-1,1]){
      add(box(2*MW, 0.08, 0.08, 0.01), steel, 0, y, sd*MW);
      add(box(0.08, 0.08, 2*MW, 0.01), steel, sd*MW, y, 0);
    }
    if(i<5){
      const y2 = MB + 0.3 + (i+1)*(MT-MB-0.3)/5;
      for(const sd of [-1,1]){
        beam([-MW, y, sd*MW], [MW, y2, sd*MW], 0.06, 0.06, steel);
        beam([sd*MW, y, -MW], [sd*MW, y2, MW], 0.06, 0.06, steel);
      }
    }
  }
  add(box(1.9, 0.12, 1.9, 0.02), steelD, 0, MT+0.06, 0);                    // mast top platform
  for(const sd of [-1,1]){ add(box(1.9,0.22,0.03,0), team, 0, MT+0.02, sd*0.97); add(box(0.03,0.22,1.9,0), team, sd*0.97, MT+0.02, 0); }
  add(cyl(0.35,0.4,0.5,12), dark, 0, MT+0.37, 0);                           // rotator
  add(cyl(0.18,0.18,0.5,10), blk, 0, MT+0.85, 0);
  const rad = group(0, MT+1.4, 0); rad.rotation.y = 0.5;
  add(box(0.3, 0.35, 0.6, 0.03), dark, 0, -0.25, 0, rad);
  const pnl = add(box(0.35, 1.2, 3.4, 0.06), galv, 0.12, 0.25, 0, rad); pnl.rotation.z = 0.25;
  for(let i=0;i<6;i++){ const st = add(box(0.03, 1.1, 0.04, 0), steelD, 0.32, 0.27, -1.4 + i*0.56, rad); st.rotation.z = 0.25; }
  add(box(0.4, 0.3, 0.8, 0.03), dark, -0.3, 0.1, 0, rad);
  // warning light + lightning rod pole
  add(box(0.4, 0.1, 0.4, 0.02), steelD, 5.8, RT+0.05, 5.8);
  rod([5.8, RT, 5.8], [5.8, RT+4.2, 5.8], 0.07, steel);
  add(cyl(0.16,0.16,0.3,10), redL, 5.8, RT+4.35, 5.8);
  add(cyl(0.18,0.18,0.06,10), dark, 5.8, RT+4.18, 5.8);
  rod([5.8, RT+4.5, 5.8], [5.8, RT+5.6, 5.8], 0.03, blk);
  add(cyl(0.01,0.1,0.15,8), blk, 5.8, RT+4.5, 5.8);
  // whip antennas
  for(const [ax,az,hh] of [[-5.8,5.6,4.0],[-5.8,-5.8,3.4],[4.8,-5.8,3.0]]){
    add(box(0.4,0.16,0.4,0.03), dark, ax, RT+0.08, az);
    add(cyl(0.1,0.12,0.4,8), blk, ax, RT+0.36, az);
    rod([ax, RT+0.5, az], [ax, RT+0.5+hh, az], 0.04, dark);
    add(cyl(0.07,0.07,0.08,8), blk, ax, RT+0.6, az);
  }
  // satcom dome
  add(box(0.9,0.4,0.9,0.03), steelD, -2.4, RT+0.2, 5.0);
  add(new THREE.SphereGeometry(0.75, 14, 8, 0, Math.PI*2, 0, Math.PI*0.6), M(0xd8d6cc), -2.4, RT+0.35, 5.0);
  // EO/IR sensor ball on a front roof bracket
  add(box(0.6,0.12,0.6,0.02), steelD, 6.0, RT+0.06, -1.5);
  add(cyl(0.12,0.14,1.0,8), steelD, 6.0, RT+0.6, -1.5);
  add(cyl(0.28,0.28,0.2,12), dark, 6.0, RT+1.15, -1.5);
  add(new THREE.SphereGeometry(0.42, 14, 10), cabD, 6.0, RT+1.6, -1.5);
  add(box(0.1, 0.3, 0.42, 0.02), glass, 6.37, RT+1.6, -1.5);
  // big searchlight on the roof
  searchlight(3.2, RT, 4.4, 0.3, 1.25);
  // roof hatch + roof drains
  add(box(1.1,0.25,1.1,0.04), cabD, 1.0, RT+0.12, -5.0);
  add(box(1.2,0.06,1.2,0.02), roofM, 1.0, RT+0.28, -5.0);
  add(box(0.5,0.06,0.06,0.01), galv, 1.0, RT+0.34, -4.5);
  for(const dx of [-0.22,0.22]) add(box(0.05,0.08,0.05,0), galv, 1.0+dx, RT+0.32, -4.5);
  add(box(1.0,0.15,0.08,0.02), dark, -4.2, RT+0.95, -1.0);
  for(const [dx,dz] of [[6.3,6.3],[-6.3,6.3],[6.3,-6.3],[-6.3,-6.3]]) add(cyl(0.14,0.14,0.05,8), dark, dx, RT+0.02, dz);

  // ---------- caged ladder to the roof (rear face) ----------
  const LX = -RO-0.3, LZ = -2.6;
  for(const dz of [-0.28,0.28]){
    add(box(0.07, RT+1.3-DECK1, 0.07, 0.01), yel, LX, (DECK1+RT+1.3)/2, LZ+dz);
    beam([LX, RT+1.3, LZ+dz], [-RO+0.6, RT+1.3, LZ+dz], 0.07, 0.07, yel);           // goose-neck over parapet
    beam([-RO+0.6, RT+1.3, LZ+dz], [-RO+0.6, RT, LZ+dz], 0.07, 0.07, yel);
    beam([LX, DECK1+0.7, LZ+dz], [-CW, DECK1+0.7, LZ+dz], 0.06, 0.12, steelD);              // standoffs
    beam([LX, GY1+0.3, LZ+dz], [-GT-0.08, GY1+0.3, LZ+dz], 0.06, 0.12, steelD);
  }
  for(let y=DECK1+0.3; y<RT+1.2; y+=0.3) add(cyl(0.022,0.022,0.56,6), steel, LX, y, LZ).rotation.x = Math.PI/2;
  const HOOP0 = DECK1+1.9;
  for(let y=HOOP0; y<RT+1.2; y+=0.7){
    const hoop = add(new THREE.TorusGeometry(0.42, 0.03, 4, 12, Math.PI), yel, LX, y, LZ);
    hoop.rotation.x = Math.PI/2; hoop.rotation.z = Math.PI/2;
  }
  for(const ang of [0.4, Math.PI/2, Math.PI-0.4]){
    const dx = -Math.sin(ang)*0.42, dz = Math.cos(ang)*0.42;
    add(box(0.04, RT+1.2-HOOP0, 0.04, 0), yel, LX+dx, (HOOP0+RT+1.2)/2, LZ+dz);
  }

  // ---------- cable conduit down one leg ----------
  {
    const sx = -1, sz = -1, n = 16;
    const off = 0.65;
    const pA = legP(sx,sz,DECK0-0.2), pB = legP(sx,sz,y0+0.6);
    const oA = [pA[0]+sx*off*0.7, pA[1], pA[2]+sz*off*0.7], oB = [pB[0]+sx*off*0.7, pB[1], pB[2]+sz*off*0.7];
    rod(oA, oB, 0.08, dark);
    for(let i=0;i<=n;i++){
      const t = i/n, p = legP(sx,sz, pA[1] + (pB[1]-pA[1])*t);
      const o = [oA[0]+(oB[0]-oA[0])*t, oA[1]+(oB[1]-oA[1])*t, oA[2]+(oB[2]-oA[2])*t];
      beam(p, o, 0.1, 0.1, blk);
    }
    add(box(0.7, 0.9, 0.5, 0.04), galv, oB[0]+sx*0.1, 1.55, oB[2]+sz*0.45);
    rod([oB[0], oB[1], oB[2]], [oB[0]+sx*0.1, 1.9, oB[2]+sz*0.45], 0.08, dark);
  }

  // ---------- redundant horizontals at each X-brace crossing ----------
  faces.forEach(f => {
    for(let li=0; li<LEV.length-1; li++){
      const y = LEV[li], y2 = LEV[li+1], hw = h(y), hw2 = h(y2), s = S(y), s2 = S(y2);
      const sc = s + hw/(hw+hw2)*(s2-s), yc = y0 + sc*cosA, hc = h(yc);
      add(box(0.18, 0.22, 2*hc-0.3, 0.02), steel, -0.12, sc, 0, f);
      for(const sd of [-1,1]){
        add(box(0.06, 0.62, 0.62, 0.01), steelD, 0.2, sc, sd*(hc-0.68), f);
        for(const dl of [-0.15, 0.15]) boltX(0.25, sc+0.12, sd*(hc-0.68)+dl, f);
        boltX(0.25, sc-0.15, sd*(hc-0.68), f);
      }
    }
  });

  // ---------- horizontal corner braces (plan bracing) ----------
  for(const y of LEVM){
    const hw = h(y), d = 2.6;
    for(const [sx,sz] of corners){
      const p1 = [sx*hw, y, sz*(hw-d)], p2 = [sx*(hw-d), y, sz*hw];
      beam(p1, p2, 0.2, 0.2, steel);
      for(const p of [p1,p2]){
        const gx = p[0] - (p===p1 ? sx*0.12 : 0), gz = p[2] - (p===p2 ? sz*0.12 : 0);
        add(box(0.62, 0.05, 0.62, 0.01), steelD, gx, y+0.13, gz);
        for(const dd of [-0.16, 0.16]) add(cyl(0.04,0.04,0.06,6), blk, gx + (p===p1 ? 0 : dd), y+0.18, gz + (p===p1 ? dd : 0));
      }
    }
  }

  // ---------- under-deck joists ----------
  for(let i=0;i<9;i++) add(box(2*DE-0.7, 0.28, 0.2, 0.02), steelD, 0, DECK0-0.14, -7.2 + i*1.8);

  // ---------- stair-base security cage ----------
  {
    const cx = SX+0.15, cz = SZ+0.15, top = PAD+2.5;
    for(const sd of [-1,1]){
      for(const yy of [PAD+0.15, PAD+1.3, top]){
        add(box(2*cx+0.06, 0.06, 0.06, 0.01), steelD, 0, yy, sd*cz);
        add(box(0.06, 0.06, 2*cz+0.06, 0.01), steelD, sd*cx, yy, 0);
      }
      for(let x=-cx+0.3; x<cx-0.1; x+=0.3) add(box(0.035, top-PAD-0.1, 0.035, 0), galv, x, (top+PAD)/2+0.05, sd*cz);
      for(let z=-cz+0.3; z<cz-0.1; z+=0.3){
        if(sd<0 && z<-0.1 && z>-cz+0.2) continue;   // gate opening on the rear side
        add(box(0.035, top-PAD-0.1, 0.035, 0), galv, sd*cx, (top+PAD)/2+0.05, z);
      }
      for(const cz2 of [-cz, cz]) add(box(0.1, top-PAD, 0.1, 0.01), steelD, sd*cx, (top+PAD)/2, cz2);
    }
    // gate (team colour)
    add(box(0.06, 2.0, 1.1, 0.02), team, -cx-0.06, PAD+1.15, -0.75);
    add(box(0.1, 0.12, 0.1, 0.01), blk, -cx-0.12, PAD+1.15, -0.3);
  }

  // ---------- wall-mounted AC units on the cab ----------
  sides.forEach((o, si) => {
    const lc = si===2 ? -0.6 : -2.4;
    const ya = DECK1+0.55;
    add(box(0.55, 0.62, 1.0, 0.04), galv, CW+0.28, ya, lc, o);
    add(box(0.03, 0.46, 0.8, 0), dark, CW+0.57, ya, lc, o);
    for(const dz of [-0.25, 0, 0.25]) add(box(0.04, 0.04, 0.02, 0), steelD, CW+0.59, ya, lc+dz, o).scale.y = 10;
    for(const dz of [-0.4, 0.4]) add(box(0.6, 0.08, 0.08, 0.01), blk, CW+0.3, ya-0.35, lc+dz, o);
    // fire extinguisher cabinet
    add(box(0.18, 0.6, 0.45, 0.02), mats.red, CW+0.09, ya+0.05, lc+2.0, o);
    // transom bar across the glass
    const yt = DECK1+1.7, wt = CW-0.04 + (GT-CW+0.04)*(yt-CY1)/(GY1-CY1);
    add(box(0.1, 0.1, 2*wt, 0.01), cabD, wt+0.05, yt, 0, o);
  });

  // ---------- obstruction lights on the legs ----------
  for(const [sx,sz] of corners) for(const y of [19.3, 35.8, 49.5]){
    const p = legP(sx,sz,y), q = [p[0]+sx*0.7, y, p[2]+sz*0.7];
    beam(p, q, 0.1, 0.1, blk);
    add(cyl(0.16,0.16,0.08,8), dark, q[0], y+0.02, q[2]);
    add(cyl(0.12,0.14,0.26,8), redL, q[0], y+0.19, q[2]);
  }

  // ---------- lightning down-conductor on the front-right leg ----------
  {
    const sx = 1, sz = 1, n = 16, off = 0.52;
    const pA = legP(sx,sz,DECK0-0.2), pB = legP(sx,sz,y0+0.5);
    const oA = [pA[0]+sx*off, pA[1], pA[2]+sz*off], oB = [pB[0]+sx*off, pB[1], pB[2]+sz*off];
    rod(oA, oB, 0.035, mats.brass);
    for(let i=0;i<=n;i++){
      const t = i/n, p = legP(sx,sz, pA[1]+(pB[1]-pA[1])*t);
      beam(p, [oA[0]+(oB[0]-oA[0])*t, oA[1]+(oB[1]-oA[1])*t, oA[2]+(oB[2]-oA[2])*t], 0.06, 0.06, blk);
    }
    rod(oB, [oB[0], 1.15, oB[2]], 0.035, mats.brass);
  }

  // ---------- step bolts up the rear-left leg ----------
  {
    const sx = 1, sz = -1, g = legFrame(sx, sz, y0);
    const L = V(...legP(sx,sz,y1)).sub(V(...legP(sx,sz,y0))).length(), cb = (y1-y0)/L;
    let k = 0;
    for(let y=2.6; y<y1-0.6; y+=0.42, k++){
      const ly = (y-y0)/cb, off = (k%2) ? 0.16 : -0.16;
      const pg = add(cyl(0.035,0.035,0.34,6), galv, LW/2+0.15, ly, off, g); pg.rotation.z = Math.PI/2;
      add(cyl(0.06,0.06,0.04,6), blk, LW/2+0.32, ly, off, g).rotation.z = Math.PI/2;
    }
  }

  // ---------- leg cap plates under the deck ----------
  for(const [sx,sz] of corners){
    const p = legP(sx,sz,y1);
    add(box(1.5, 0.08, 1.5, 0.02), steelD, p[0], DECK0-0.04, p[2]);
    for(const [dx,dz] of [[0.6,0.6],[0.6,-0.6],[-0.6,0.6],[-0.6,-0.6],[0.6,0],[-0.6,0],[0,0.6],[0,-0.6]])
      add(cyl(0.045,0.045,0.06,6), blk, p[0]+dx, DECK0-0.1, p[2]+dz);
  }

  // ---------- clip plates where the stair ties meet the girts ----------
  for(const y of LEVM){
    const hw = h(y);
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      add(box(0.06, 0.4, 0.4, 0.01), steelD, sx*(hw-0.22), y, sz*SZ);
      for(const dz of [-0.11,0.11]) boltX(-sx*0.0 + sx*(hw-0.27), y, sz*SZ+dz, K.root, 0.04);
      add(box(0.4, 0.4, 0.06, 0.01), steelD, sx*SX, y, sz*(hw-0.22));
      for(const dx of [-0.11,0.11]){ const b = add(cyl(0.04,0.04,0.06,6), blk, sx*SX+dx, y, sz*(hw-0.27)); b.rotation.x = Math.PI/2; }
    }
  }

  // ---------- stair landing beams and toe boards ----------
  for(let k=0;k<NF-1;k++){
    const yb = PAD + (k+1)*RISE, dirx = (k%2===0) ? 1 : -1;
    for(const dz of [-1.25, 1.25]) add(box(1.0, 0.18, 0.1, 0.01), steelD, dirx*1.5, yb-0.17, dz);
    add(box(0.05, 0.14, 2.6, 0.01), steelD, dirx*(SX-0.03), yb+0.07, 0);
  }

  // ---------- radar mast base bolts + top railing ----------
  for(const [dx,dz] of [[0.7,0.7],[0.7,-0.7],[-0.7,0.7],[-0.7,-0.7],[0.7,0],[-0.7,0],[0,0.7],[0,-0.7]])
    add(cyl(0.04,0.04,0.06,6), blk, dx, RT+0.15, dz);
  for(const sd of [-1,1]){
    add(box(1.9, 0.05, 0.05, 0), yel, 0, MT+0.95, sd*0.92);
    add(box(0.05, 0.05, 1.9, 0), yel, sd*0.92, MT+0.95, 0);
    for(const t of [-0.92, 0, 0.92]){
      add(box(0.05, 0.85, 0.05, 0), yel, t, MT+0.54, sd*0.92);
      if(Math.abs(t)<0.5) add(box(0.05, 0.85, 0.05, 0), yel, sd*0.92, MT+0.54, t);
    }
  }

  // ---------- roof membrane seams + cable trays ----------
  for(let i=0;i<9;i++) add(box(2*RO-0.6, 0.02, 0.05, 0), roofM, 0, RT+0.01, -5.6+i*1.4).material = cabD;
  for(const [tx,tz] of [[-5.8,5.6],[-5.8,-5.8],[4.8,-5.8]]){
    const len = Math.hypot(tx,tz) - 1.0, ang = Math.atan2(tz, tx);
    const g = group(0, RT, 0); g.rotation.y = -ang;
    add(box(len, 0.1, 0.22, 0.02), steelD, 0.8 + len/2, 0.12, 0, g);
    for(let i=0;i<4;i++) add(box(0.12, 0.08, 0.4, 0.01), dark, 1.0 + i*(len-0.4)/3, 0.04, 0, g);
  }

  // ---------- walkway lockers + corner flood poles ----------
  sides.forEach((o, si) => {
    const lc = si===2 ? 4.4 : 4.2;
    add(box(0.55, 1.1, 1.2, 0.04), cabD, CW+0.28, DECK1+0.55, lc, o);
    add(box(0.03, 0.9, 0.02, 0), dark, CW+0.56, DECK1+0.6, lc, o);
    add(box(0.05, 0.12, 0.05, 0), galv, CW+0.58, DECK1+0.62, lc+0.3, o);
    // flood pole on the rail corner
    const RX = DE-0.22;
    add(box(0.1, 1.6, 0.1, 0.01), yel, RX, DECK1+1.9, RX, o);
    add(box(0.3, 0.08, 0.1, 0.01), blk, RX+0.1, DECK1+2.6, RX, o);
    add(box(0.18, 0.26, 0.4, 0.02), dark, RX+0.3, DECK1+2.55, RX, o);
    add(box(0.02, 0.2, 0.32, 0), lampM, RX+0.4, DECK1+2.53, RX, o);
  });

  // ---------- tactical plate on the front cab wall ----------
  add(box(0.04, 0.6, 1.6, 0.01), M(0xe6e3d8), CW+0.04, DECK1+0.55, 1.5);
  add(box(0.03, 0.16, 1.4, 0), team, CW+0.075, DECK1+0.55, 1.5);
}});
