registerVehicle({ id:'office-postmodern-rts', name:'Postmodern tower (standalone)', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, cyl, plate, frustum, group, paint, M, mats} = K;
  const root = K.root, team = mats.team, PI = Math.PI;

  // Standalone RTS copy: the same postmodern granite tower, but the podium is widened to fill
  // most of the 36 m lot. No plaza, no props: just a thin plinth and the entrance steps.

  // ---------- materials ----------
  const granite  = paint(0xc89a82);   // pink-tan granite (shaft)
  const graniteR = paint(0x99503f);   // red granite (podium)
  const plinthM  = paint(0x6c3a30);   // dark red base granite
  const stone    = paint(0xe6d3b8);   // light limestone trim
  const bronze   = M(0x4a3a2a, {roughness:0.5, metalness:0.2});
  const glass    = M(0x24343f, {roughness:0.3});
  const glassB   = M(0x18262f, {roughness:0.22});
  const glassL   = M(0x3c5a6a, {roughness:0.25});
  const copper   = paint(0x5f9c85);   // verdigris copper
  const copperD  = paint(0x4c826d);
  const gold     = M(0xc9a54a, {roughness:0.35, metalness:0.5});
  const concrete = paint(0xbdb8ae);
  const paver    = paint(0xd2c3aa);
  const roofM    = paint(0x8d8a84);   // membrane roof on the podium
  const white    = M(0xf0efe8);
  const metal    = M(0x6e7276, {roughness:0.5, metalness:0.3});
  const darkM    = mats.dark;

  // ---------- helpers ----------
  const BX = (mat, x0,x1, y0,y1, z0,z1, p=root) =>
    add(new THREE.BoxGeometry(x1-x0, y1-y0, z1-z0), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, p);
  // plan outline of a square with double-notched corners: main faces at +-Mm, spanning +-a, steps at depth b
  const notched = (Mm, a, b) => [
    [Mm,-a],[Mm,a],[b,a],[b,b],[a,b],[a,Mm],[-a,Mm],[-a,b],[-b,b],[-b,a],[-Mm,a],[-Mm,-a],
    [-b,-a],[-b,-b],[-a,-b],[-a,-Mm],[a,-Mm],[a,-b],[b,-b],[b,-a]];
  const slab = (pts, y0, y1, mat, p=root) => plate(pts, y0, y1, mat, p, 0);
  function ring(outer, inner, y0, y1, mat, p=root){
    const s = new THREE.Shape(outer.map(q => new THREE.Vector2(q[0], -q[1])));
    s.holes.push(new THREE.Path(inner.map(q => new THREE.Vector2(q[0], -q[1]))));
    const g = new THREE.ExtrudeGeometry(s, {depth:y1-y0, bevelEnabled:false});
    g.rotateX(-PI/2); g.translate(0, y0, 0);
    return add(g, mat, 0, 0, 0, p);
  }
  // shape drawn in (lateral u, y), extruded along +x from x0 (lateral u maps to -z)
  function shapeX(shape, depth, mat, x0, y, z, p){
    const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:false, curveSegments:10});
    g.rotateY(PI/2);
    return add(g, mat, x0, y, z, p);
  }
  function archShape(w, h){
    const s = new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(w/2,h);
    s.absarc(0, h, w/2, 0, PI, false); s.lineTo(-w/2, 0); return s;
  }
  function archRing(r, R, h){
    const s = new THREE.Shape(); s.moveTo(R,h); s.absarc(0,h,R,0,PI,false); s.lineTo(-r,h);
    s.absarc(0,h,r,PI,0,true); s.lineTo(R,h); return s;
  }
  function triShape(w, h){ const s = new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(0,h); s.lineTo(-w/2,0); return s; }
  const C = (rt, rb, h, seg, mat, x, y0, z, p=root) => add(cyl(rt, rb, h, seg), mat, x, y0 + h/2, z, p);

  // ---------- podium plan ----------
  const P = 16.2, PA = 12.5, PB = 14.35;    // podium main faces, face half-span, notch step
  const RW = 6.6, RX = 14.0;                // entrance recess on the front face: half-width, back wall
  const podPlan = d => {
    const pts = notched(P + d, PA + d, PB + d);
    // replace the front face edge [M,-a]->[M,a] with a recessed one
    return [[P + d, -PA - d], [P + d, -RW + d], [RX + d, -RW + d], [RX + d, RW - d], [P + d, RW - d], ...pts.slice(1)];
  };

  // ---------- plinth (thin base right under the building) ----------
  const G = 0.15;
  BX(concrete, -17.2, 18.0, 0, G, -17.2, 17.2);
  BX(paver, -17.0, 17.0, G, G + 0.04, -17.0, 17.0);           // paved apron band around the podium

  // ---------- tower ----------
  const T = group(0, 0, 0);
  const faces = [0,1,2,3].map(k => { const f = group(0,0,0,T); f.rotation.y = k*PI/2; return f; });

  // podium (red granite, 3 storeys) — widened to fill the lot
  const PY = 14.5;
  slab(podPlan(0), G, PY, graniteR, T);
  // shaft core (unchanged from the original)
  const SY0 = PY, FH = 3.9, NF = 27, SY1 = SY0 + FH*NF;   // 119.8
  slab(notched(11.7, 9, 10.5), SY0, SY1, granite, T);
  // setback tier
  const TY0 = SY1, TFH = 3.6, TNF = 4, TY1 = TY0 + TFH*TNF; // 134.2
  slab(notched(9.2, 7, 8.25), TY0, TY1, granite, T);
  // pyramid roof
  const RY0 = TY1 + 0.2, RY1 = 151.5;
  slab(notched(9.5, 7, 8.25), TY1, RY0, stone, T);
  frustum([[7.4,7.4],[-7.4,7.4],[-7.4,-7.4],[7.4,-7.4]], [[1.5,1.5],[-1.5,1.5],[-1.5,-1.5],[1.5,-1.5]], RY0, RY1, copper, T);

  // =====================================================================
  // PODIUM DETAIL
  // =====================================================================
  slab(podPlan(0.25), G, 1.04, plinthM, T);                                   // dark base course
  slab(podPlan(0.12), 1.04, 1.2, stone, T);                                   // base course cap
  slab(notched(P + 0.4, PA + 0.4, PB + 0.4), 13.9, PY + 0.06, stone, T);     // podium cornice (runs over the portico)
  slab(notched(P + 0.55, PA + 0.55, PB + 0.55), PY - 0.22, PY - 0.04, stone, T); // cornice drip
  // roof deck and parapet
  slab(notched(P + 0.1, PA + 0.1, PB + 0.1), PY + 0.06, PY + 0.14, roofM, T);
  ring(notched(P + 0.4, PA + 0.4, PB + 0.4), notched(P + 0.02, PA + 0.02, PB + 0.02), PY + 0.06, PY + 1.0, graniteR, T);
  ring(notched(P + 0.5, PA + 0.5, PB + 0.5), notched(P - 0.05, PA - 0.05, PB - 0.05), PY + 1.0, PY + 1.16, stone, T);

  // arched podium window with limestone surround, mezzanine window above
  function podiumWindow(F, u, w){
    const X = P, sill = 1.8, rect = 6.2, r = w/2;
    shapeX(archShape(w, rect), 0.06, glass, X, sill, u, F);                         // glass
    shapeX(archRing(r, r + 0.32, rect), 0.22, stone, X, sill, u, F);                 // arch surround
    BX(stone, X, X + 0.22, sill, sill + rect, u - r - 0.32, u - r, F);               // jambs
    BX(stone, X, X + 0.22, sill, sill + rect, u + r, u + r + 0.32, F);
    BX(stone, X, X + 0.35, sill - 0.25, sill, u - r - 0.45, u + r + 0.45, F);        // sill
    BX(stone, X, X + 0.32, sill + rect + r + 0.05, sill + rect + r + 0.75, u - 0.25, u + 0.25, F); // keystone
    BX(bronze, X, X + 0.12, sill + 4.4, sill + 4.55, u - r, u + r, F);               // transom
    BX(bronze, X, X + 0.12, sill + 2.2, sill + 2.32, u - r, u + r, F);               // lower transom
    BX(bronze, X, X + 0.12, sill, sill + rect + r, u - 0.06, u + 0.06, F);           // mullion
    // mezzanine window
    BX(glass, X, X + 0.06, 10.9, 12.5, u - 0.8, u + 0.8, F);
    BX(bronze, X, X + 0.1, 10.9, 12.5, u - 0.05, u + 0.05, F);
    BX(stone, X, X + 0.25, 10.7, 10.9, u - 0.95, u + 0.95, F);
    BX(stone, X, X + 0.2, 12.5, 12.7, u - 0.95, u + 0.95, F);
  }
  const pilaster = (F, u) => {
    BX(stone, P, P + 0.2, 1.2, 12.95, u - 0.35, u + 0.35, F);
    BX(stone, P, P + 0.3, 1.2, 1.7, u - 0.45, u + 0.45, F);                         // pilaster base
    BX(stone, P, P + 0.28, 12.45, 12.95, u - 0.45, u + 0.45, F);                    // pilaster capital
  };
  const SIDE_BAYS = [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5];
  faces.forEach((F, k) => {
    if(k === 0){
      // front: fascia only beside the recess
      for(const s of [-1, 1]) BX(stone, P, P + 0.18, 12.95, 13.9, ...(s > 0 ? [RW, PA] : [-PA, -RW]), F);
      podiumWindow(F, -9.75, 2.4); podiumWindow(F, 9.75, 2.4);
      for(const u of [-12.1, -7.35, 7.35, 12.1]) pilaster(F, u);
      for(const s of [-1, 1]) BX(team, P + 0.18, P + 0.26, 13.15, 13.7, s*9.75 - 1.8, s*9.75 + 1.8, F);
      return;
    }
    BX(stone, P, P + 0.18, 12.95, 13.9, -PA, PA, F);                                 // fascia band
    SIDE_BAYS.forEach(u => podiumWindow(F, u, 2.6));
    for(const u of [-12.1, -8.4, -4.2, 0, 4.2, 8.4, 12.1]) pilaster(F, u);
    // team segments on the fascia (all three non-entrance faces, the two long sides included)
    SIDE_BAYS.forEach(u => BX(team, P + 0.18, P + 0.26, 13.15, 13.7, u - 1.6, u + 1.6, F));
  });

  // corner notches: slit windows, service doors with canopies and lamps
  faces.forEach((F, k) => {
    for(const s of [-1, 1]){
      // step face at x = PB (spans u PA..PB) and inner face at x = PA (spans u PB..P)
      for(const [X, u0, u1] of [[PB, PA, PB], [PA, PB, P]]){
        const uc = s*(u0 + u1)/2, hw = (u1 - u0)/2 - 0.35;
        for(const [y0, y1] of [[4.2, 9.0], [10.9, 12.5]]){
          BX(glass, X, X + 0.05, y0, y1, uc - hw, uc + hw, F);
          BX(stone, X, X + 0.2, y0 - 0.2, y0, uc - hw - 0.15, uc + hw + 0.15, F);
          BX(stone, X, X + 0.16, y1, y1 + 0.15, uc - hw - 0.1, uc + hw + 0.1, F);
        }
      }
      // service door on the step face
      const uc = s*(PA + PB)/2;
      BX(metal, PB, PB + 0.33, G, 2.6, uc - 0.55, uc + 0.55, F);                     // door slab, set into the wall
      BX(darkM, PB + 0.33, PB + 0.37, 1.1, 1.18, uc - 0.4, uc - 0.1, F);
      BX(stone, PB, PB + 0.85, 2.75, 2.9, uc - 0.85, uc + 0.85, F);                  // canopy
      for(const d of [-0.7, 0.7]){                                                   // canopy brackets
        const br = add(new THREE.BoxGeometry(0.06, 0.6, 0.06), metal, PB + 0.45, 2.48, uc + d, F); br.rotation.z = 0.85;
      }
      BX(white, PB, PB + 0.3, 3.1, 3.35, uc - 0.1, uc + 0.1, F);            // lamp
      BX(team, PB + 0.33, PB + 0.36, 2.2, 2.35, uc - 0.55, uc + 0.55, F);            // team kick strip
    }
  });

  // ----- grand entrance portico, set into the recess of the front face -----
  {
    const F = faces[0], TY = 1.1, R = RX;
    // recess side walls get a tall niche window each
    for(const s of [-1, 1]){
      const zw = s*RW;
      BX(glass, R + 0.4, P - 0.2, 3.0, 9.0, zw - s*0.05, zw, F);
      BX(stone, R + 0.25, P - 0.05, 2.8, 3.0, zw - s*0.22, zw, F);
      BX(stone, R + 0.25, P - 0.05, 9.0, 9.25, zw - s*0.18, zw, F);
    }
    BX(paver, R, P + 1.0, G, TY, -RW, RW, F);                                        // entrance terrace
    BX(stone, P + 0.8, P + 1.0, TY - 0.05, TY + 0.02, -RW, RW, F);                   // nosing
    for(let i = 0; i < 4; i++) BX(stone, P + 1.0, P + 1.0 + 0.2*(4 - i), G, G + 0.24*(i + 1) - 0.01, -5.9, 5.9, F);  // steps
    for(const s of [-1, 1]){                                                         // cheek walls
      BX(graniteR, P, 18.0, G, TY + 0.25, s*5.9, s*6.9, F);
      BX(stone, P, 18.05, TY + 0.25, TY + 0.4, s*5.8, s*7.0, F);
    }
    for(const z of [-2.2, 2.2]){                                                     // handrails
      C(0.04, 0.04, 1.0, 6, metal, P + 1.05, TY, z, F);
      C(0.04, 0.04, 1.0, 6, metal, 17.85, G + 0.24, z, F);
      const rl = add(new THREE.BoxGeometry(0.06, 0.06, 0.06), metal, P + 1.05, TY + 1.0, z, F);
      const len = Math.hypot(17.85 - P - 1.05, TY - G - 0.24);
      const rr = add(new THREE.BoxGeometry(len, 0.06, 0.06), metal, (P + 1.05 + 17.85)/2, (TY + G + 0.24)/2 + 1.0, z, F);
      rr.rotation.z = -Math.atan((TY - G - 0.24)/(17.85 - P - 1.05));
    }
    // portal piers and arch head
    for(const s of [-1, 1]) BX(stone, R, R + 1.2, TY, 12.0, s*2.6, s*4.6, F);
    const head = new THREE.Shape(); head.moveTo(-4.6, 7.0); head.lineTo(-2.6, 7.0);
    head.absarc(0, 7.0, 2.6, PI, 0, true); head.lineTo(4.6, 7.0); head.lineTo(4.6, 12.0); head.lineTo(-4.6, 12.0); head.lineTo(-4.6, 7.0);
    shapeX(head, 1.2, stone, R, 0, 0, F);
    shapeX(archRing(2.6, 3.0, 7.0), 0.16, granite, R + 1.2, 0, 0, F);              // archivolt
    BX(granite, R + 1.2, R + 1.36, TY, 7.0, 2.6, 3.0, F); BX(granite, R + 1.2, R + 1.36, TY, 7.0, -3.0, -2.6, F);
    BX(stone, R + 1.2, R + 1.55, 9.35, 10.4, -0.38, 0.38, F);                       // keystone
    // glazed entrance screen in the arch
    shapeX(archShape(5.2, 5.9), 0.06, glass, R, TY, 0, F);
    for(const u of [-2.5, -0.85, 0.85, 2.5]) BX(bronze, R, R + 0.2, TY, 7.0, u - 0.07, u + 0.07, F);
    BX(bronze, R, R + 0.2, 3.75, 3.95, -2.6, 2.6, F);
    BX(bronze, R, R + 0.2, 5.55, 5.7, -2.6, 2.6, F);
    BX(bronze, R, R + 0.2, 6.95, 7.1, -2.6, 2.6, F);
    for(let i = 1; i < 6; i++){                                                      // fanlight spokes
      const ph = i*PI/6, bar = add(new THREE.BoxGeometry(0.14, 2.5, 0.08), bronze, R + 0.1, 7.0 + Math.sin(ph)*1.25, Math.cos(ph)*1.25, F);
      bar.rotation.x = PI/2 - ph;
    }
    for(const u of [-1.7, 0, 1.7]) BX(bronze, R, R + 0.25, 2.2, 2.35, u - 0.35, u + 0.35, F);   // door pulls
    // giant order columns, entablature and pediment
    for(const u of [-5.6, -3.6, 3.6, 5.6]){
      BX(stone, R + 1.4, R + 2.6, TY, 2.3, u - 0.6, u + 0.6, F);
      C(0.55, 0.62, 0.3, 16, stone, R + 2.0, 2.3, u, F);
      C(0.42, 0.48, 8.0, 16, stone, R + 2.0, 2.6, u, F);
      C(0.62, 0.44, 0.4, 16, stone, R + 2.0, 10.6, u, F);
      BX(stone, R + 1.3, R + 2.7, 11.0, 11.4, u - 0.7, u + 0.7, F);
    }
    BX(stone, R, R + 2.75, 11.4, 12.1, -RW, RW, F);
    BX(graniteR, R, R + 2.65, 12.1, 12.8, -RW, RW, F);
    BX(stone, R, R + 2.95, 12.8, 13.15, -RW - 0.2, RW + 0.2, F);
    BX(graniteR, R, P + 0.05, 13.15, 13.95, -RW, RW, F);                           // attic band behind the pediment
    shapeX(triShape(13.2, 3.4), 2.85, stone, R, 13.15, 0, F);                       // pediment
    shapeX(triShape(10.6, 2.55), 0.12, graniteR, R + 2.85, 13.4, 0, F);             // tympanum panel
    const ocu = add(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 20), glass, R + 2.95, 14.45, 0, F); ocu.rotation.z = PI/2;
    const ocr = add(new THREE.TorusGeometry(0.88, 0.14, 6, 20), stone, R + 3.0, 14.45, 0, F); ocr.rotation.y = PI/2;
    const al = Math.atan(3.4/6.6), rl = Math.hypot(6.6, 3.4) + 0.4;
    for(const s of [-1, 1]){
      const rc = add(new THREE.BoxGeometry(3.1, 0.34, rl), stone, R + 1.5, 13.15 + 1.7 + 0.1, s*3.3, F);
      rc.rotation.x = s*al;
    }
    C(0.05, 0.14, 1.2, 8, stone, R + 2.2, 13.15 + 3.4, 0, F);                       // acroterion
    BX(team, R + 2.65, R + 2.76, 12.2, 12.7, -RW + 0.2, RW - 0.2, F);               // team frieze band
    for(const s of [-1, 1]){                                                         // lanterns on the cheek walls
      C(0.12, 0.16, 1.1, 8, bronze, 17.6, TY + 0.4, s*6.4, F);
      BX(white, 17.4, 17.8, TY + 1.5, TY + 2.1, s*6.4 - 0.2, s*6.4 + 0.2, F);
      C(0.05, 0.32, 0.3, 4, bronze, 17.6, TY + 2.1, s*6.4, F);
    }
  }

  // =====================================================================
  // SHAFT: punched windows between granite piers, dark glass centre bay
  // =====================================================================
  const BANDS = [6, 12, 18, 24];
  faces.forEach((F, k) => {
    const long = (k === 1 || k === 3);
    for(const s of [-1, 1]){
      const lo = (a, b) => s > 0 ? [a, b] : [-b, -a];
      BX(glass, 11.7, 11.76, SY0, SY1, ...lo(3.6, 8.2), F);            // glazing behind piers
      BX(granite, 11.7, 12.0, SY0, SY1, ...lo(8.2, 9.0), F);           // end pier
      BX(granite, 11.7, 12.0, SY0, SY1, ...lo(4.8, 5.3), F);           // window piers
      BX(granite, 11.7, 12.0, SY0, SY1, ...lo(6.5, 7.0), F);
      BX(stone, 11.7, 12.3, SY0, SY1 - 0.9, ...lo(2.6, 3.6), F);       // bay pilaster
    }
    BX(glassB, 11.7, 11.78, SY0, SY1, -2.6, 2.6, F);                   // dark glass bay
    for(const u of [-1.3, 0, 1.3]) BX(bronze, 11.75, 11.9, SY0, SY1 - 0.9, u - 0.07, u + 0.07, F);
    for(let f = 0; f < NF; f++){
      const y = SY0 + f*FH;
      for(const s of [-1, 1]){
        const lo = (a, b) => s > 0 ? [a, b] : [-b, -a];
        if(f > 0) BX(granite, 11.7, 12.0, y, y + 1.7, ...lo(3.6, 8.2), F);  // spandrel
        for(const u of [4.2, 5.9, 7.6]){
          const zc = s*u;
          BX(stone, 11.95, 12.14, y + 1.6, y + 1.76, zc - 0.72, zc + 0.72, F);  // sill
          BX(stone, 11.76, 11.9, y + 1.7, y + FH, zc - 0.06, zc + 0.06, F);     // mullion
        }
        // slit windows on the corner notches
        BX(glass, 10.5, 10.55, y + 1.5, y + 3.6, s*9.45, s*10.05, F);
        BX(glass, 9.0, 9.05, y + 1.5, y + 3.6, s*10.95, s*11.55, F);
      }
      BX(bronze, 11.72, 11.86, y + 0.2, y + 1.5, -2.6, 2.6, F);            // bay spandrel
    }
    // stone band courses; team segments on the long sides
    if(long){
      const y = SY0 + 24*FH;
      for(const u of [-7.6, -5.9, -4.2, 4.2, 5.9, 7.6]) BX(team, 12.4, 12.48, y + 0.42, y + 1.28, u - 0.72, u + 0.72, F);
      for(const u of [-1.3, 1.3]) BX(team, 12.4, 12.48, y + 0.42, y + 1.28, u - 1.15, u + 1.15, F);
      for(const u of [-3.1, 3.1]) BX(stone, 12.4, 12.52, y + 0.3, y + 1.4, u - 0.42, u + 0.42, F);   // band blocks over pilasters
    }
  });
  BANDS.forEach(f => f === 24 ? slab(notched(12.4, 9.4, 10.9), SY0 + f*FH + 0.3, SY0 + f*FH + 1.4, stone, T)
                           : slab(notched(12.25, 9.25, 10.75), SY0 + f*FH + 0.5, SY0 + f*FH + 1.15, stone, T));
  slab(notched(12.3, 9.3, 10.8), SY0, SY0 + 0.6, stone, T);                 // base course of shaft
  // shaft cornice and terrace parapet
  slab(notched(12.4, 9.4, 10.9), SY1 - 0.9, SY1 + 0.05, stone, T);
  ring(notched(12.2, 9.2, 10.7), notched(11.85, 8.85, 10.35), SY1, SY1 + 1.2, granite, T);
  ring(notched(12.3, 9.3, 10.8), notched(11.75, 8.75, 10.25), SY1 + 1.2, SY1 + 1.38, stone, T);

  // =====================================================================
  // SETBACK TIER
  // =====================================================================
  faces.forEach((F, k) => {
    for(const s of [-1, 1]){
      const lo = (a, b) => s > 0 ? [a, b] : [-b, -a];
      BX(glass, 9.2, 9.26, TY0, TY1, ...lo(3.4, 6.4), F);
      BX(granite, 9.2, 9.5, TY0, TY1, ...lo(6.4, 7.0), F);
      BX(granite, 9.2, 9.5, TY0, TY1, ...lo(4.6, 5.2), F);
      BX(stone, 9.2, 9.75, TY0, TY1, ...lo(2.6, 3.4), F);
    }
    BX(glassB, 9.2, 9.28, TY0, TY1, -2.6, 2.6, F);
    for(const u of [-1.3, 0, 1.3]) BX(bronze, 9.25, 9.4, TY0, TY1, u - 0.07, u + 0.07, F);
    for(let f = 0; f < TNF; f++){
      const y = TY0 + f*TFH;
      for(const s of [-1, 1]){
        const lo = (a, b) => s > 0 ? [a, b] : [-b, -a];
        BX(granite, 9.2, 9.5, y, y + 1.4, ...lo(3.4, 6.4), F);
        for(const u of [4.0, 5.8]){
          BX(stone, 9.45, 9.64, y + 1.3, y + 1.46, s*u - 0.72, s*u + 0.72, F);
          BX(stone, 9.26, 9.4, y + 1.4, y + TFH, s*u - 0.06, s*u + 0.06, F);
        }
        BX(glass, 8.25, 8.3, y + 1.2, y + 3.3, s*7.35, s*7.9, F);
        BX(glass, 7.0, 7.05, y + 1.2, y + 3.3, s*8.6, s*9.15, F);
      }
      BX(bronze, 9.22, 9.36, y + 0.15, y + 1.25, -2.6, 2.6, F);
    }
  });
  slab(notched(9.85, 7.35, 8.6), TY1 - 0.8, TY1 + 0.1, stone, T);           // tier cornice

  // =====================================================================
  // CROWN: cross-gabled copper pyramid, lantern and finial
  // =====================================================================
  const pyrHalf = y => 7.4 - (y - RY0)*(5.9/(RY1 - RY0));
  faces.forEach((F, k) => {
    shapeX(triShape(10.0, 7.4), 5.4, copper, 4.0, RY0, 0, F);
    shapeX(triShape(10.6, 7.9), 0.6, stone, 9.3, RY0, 0, F);
    shapeX(archShape(1.8, 2.2), 0.06, glassB, 9.9, RY0 + 1.0, 0, F);
    shapeX(archRing(0.9, 1.15, 2.2), 0.12, granite, 9.9, RY0 + 1.0, 0, F);
    const ga = Math.atan(7.9/5.3), gl = Math.hypot(5.3, 7.9) + 0.3;
    for(const s of [-1, 1]){
      const cp = add(new THREE.BoxGeometry(0.9, gl, 0.35), stone, 9.65, RY0 + 3.95, s*2.65, F);
      cp.rotation.x = -s*(PI/2 - ga);
      BX(stone, 9.1, 9.9, RY0, RY0 + 1.6, s*5.0, s*5.8, F);
      C(0.06, 0.32, 1.4, 4, stone, 9.5, RY0 + 1.6, s*5.4, F);
    }
    BX(team, 9.9, 9.98, RY0 + 0.25, RY0 + 0.75, -4.4, 4.4, F);              // roof-top team band
    C(0.05, 0.16, 1.4, 8, stone, 9.6, RY0 + 7.9, 0, F);                      // apex finial
  });
  for(const y of [140.5, 144.5, 148.5]){
    const a = pyrHalf(y) + 0.06, b = pyrHalf(y + 0.35) + 0.06;
    frustum([[a,a],[-a,a],[-a,-a],[a,-a]], [[b,b],[-b,b],[-b,-b],[b,-b]], y, y + 0.35, copperD, T);
  }
  const LY = RY1;
  C(2.0, 2.0, 0.5, 8, stone, 0, LY - 0.1, 0, T);
  C(1.15, 1.15, 4.0, 8, glassB, 0, LY + 0.4, 0, T);
  for(let i = 0; i < 8; i++){
    const a = (i + 0.5)*PI/4;
    C(0.17, 0.17, 4.0, 6, stone, Math.cos(a)*1.6, LY + 0.4, Math.sin(a)*1.6, T);
  }
  C(2.05, 2.05, 0.5, 8, stone, 0, LY + 4.4, 0, T);
  C(0.15, 1.85, 2.8, 8, copper, 0, LY + 4.9, 0, T);
  C(0.5, 0.5, 0.3, 8, gold, 0, LY + 7.6, 0, T);
  C(0.05, 0.22, 4.6, 8, gold, 0, LY + 7.9, 0, T);
  add(new THREE.SphereGeometry(0.4, 10, 8), gold, 0, LY + 9.2, 0, T);

  // screened rooftop equipment on the setback terrace
  faces.forEach((F, k) => {
    for(const u of [-4.8, 4.8]){
      const y = SY1 + 0.05;
      BX(metal, 9.85, 11.6, y, y + 1.55, u - 1.4, u + 1.4, F);
      BX(darkM, 9.95, 11.5, y + 1.55, y + 1.62, u - 1.3, u + 1.3, F);
      for(const d of [-0.65, 0.65]) C(0.5, 0.5, 0.22, 12, darkM, 10.72, y + 1.6, u + d, F);
      for(const d of [-1.6, 1.6]) BX(metal, 11.88, 12.04, SY1 + 1.38, SY1 + 2.5, u + d - 0.08, u + d + 0.08, F);
      for(const h of [1.65, 2.0, 2.35]) BX(metal, 11.9, 12.0, SY1 + h, SY1 + h + 0.18, u - 1.68, u + 1.68, F);
    }
  });

  // =====================================================================
  // PODIUM ROOF: skylights, HVAC, hatches, vents, flagpoles (all on the roof deck)
  // =====================================================================
  const RD = PY + 0.14;     // top of roof deck
  faces.forEach((F, k) => {
    // copper-and-glass pyramid skylights along each face (front face: either side of the pediment)
    const sky = k === 0 ? [-9.6, 9.6] : [-8.4, 0, 8.4];
    for(const u of sky){
      BX(stone, 12.6, 15.0, RD, RD + 0.5, u - 1.2, u + 1.2, F);                     // curb
      frustum([[12.7, u - 1.1], [14.9, u - 1.1], [14.9, u + 1.1], [12.7, u + 1.1]],
              [[13.65, u - 0.15], [13.95, u - 0.15], [13.95, u + 0.15], [13.65, u + 0.15]], RD + 0.5, RD + 1.7, glassL, F);
      for(const d of [-0.55, 0, 0.55]){                                              // glazing ribs
        const rb = add(new THREE.BoxGeometry(0.06, 1.35, 0.06), copperD, 13.8, RD + 1.1, u + d, F);
        rb.rotation.x = d === 0 ? 0 : (d > 0 ? -0.62 : 0.62);
        if(d === 0){ rb.rotation.z = 0; rb.scale.set(1, 1, 1); }
      }
      C(0.06, 0.12, 0.4, 6, copper, 13.8, RD + 1.6, u, F);                           // finial
    }
    // HVAC units between skylights
    const hv = k === 0 ? [] : [-4.2, 4.2];
    for(const u of hv){
      BX(metal, 12.4, 14.8, RD, RD + 1.2, u - 1.1, u + 1.1, F);
      BX(darkM, 12.5, 14.7, RD + 1.2, RD + 1.26, u - 1.0, u + 1.0, F);
      for(const d of [-0.5, 0.5]) C(0.42, 0.42, 0.18, 12, darkM, 13.6, RD + 1.2, u + d, F);
      for(const d of [-0.9, 0, 0.9]) BX(darkM, 14.8, 14.84, RD + 0.2, RD + 1.0, u + d - 0.3, u + d + 0.3, F); // louvres
      BX(metal, 12.0, 12.4, RD + 0.3, RD + 0.6, u - 0.15, u + 0.15, F);              // duct into the shaft
    }
    // roof hatch, vent pipes and a gooseneck near each corner
    for(const s of [-1, 1]){
      const u = s*11.6;
      BX(metal, 12.3, 13.3, RD, RD + 0.6, u - 0.5, u + 0.5, F);
      BX(darkM, 12.25, 13.35, RD + 0.6, RD + 0.66, u - 0.55, u + 0.55, F);
      C(0.09, 0.09, 0.8, 8, darkM, 15.2, RD, u - s*0.9, F);
      C(0.13, 0.13, 0.12, 8, darkM, 15.2, RD + 0.8, u - s*0.9, F);
      C(0.09, 0.09, 0.6, 8, darkM, 15.4, RD, u - s*1.7, F);
    }
    // roof drains / scuppers on the parapet
    for(const u of [-6.3, 6.3]) BX(metal, P + 0.4, P + 0.7, PY + 0.2, PY + 0.45, u - 0.15, u + 0.15, F);
  });
  // two flagpoles with plain team banners on the podium roof, either side of the portico
  for(const s of [-1, 1]){
    const x = 15.4, z = s*7.6;
    C(0.35, 0.45, 0.4, 8, stone, x, RD, z);
    C(0.07, 0.1, 9.0, 8, metal, x, RD + 0.4, z);
    add(new THREE.SphereGeometry(0.16, 8, 6), gold, x, RD + 9.5, z);
    BX(team, x - 0.04, x + 0.04, RD + 6.6, RD + 8.9, z + s*0.08, z + s*3.0);
  }
}});
