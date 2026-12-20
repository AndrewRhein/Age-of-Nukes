registerVehicle({ id:'office-postmodern', name:'Postmodern tower', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, cyl, plate, frustum, group, paint, M, mats} = K;
  const root = K.root, team = mats.team, PI = Math.PI;

  // ---------- materials ----------
  const granite  = paint(0xc89a82);   // pink-tan granite (shaft)
  const graniteR = paint(0x99503f);   // red granite (podium)
  const plinthM  = paint(0x6c3a30);   // dark red base granite
  const stone    = paint(0xe6d3b8);   // light limestone trim
  const bronze   = M(0x4a3a2a, {roughness:0.5, metalness:0.2});
  const glass    = M(0x24343f, {roughness:0.3});
  const glassB   = M(0x18262f, {roughness:0.22});
  const copper   = paint(0x5f9c85);   // verdigris copper
  const copperD  = paint(0x4c826d);
  const gold     = M(0xc9a54a, {roughness:0.35, metalness:0.5});
  const concrete = paint(0xbdb8ae);
  const paver    = paint(0xd2c3aa);
  const paverD   = paint(0xa98f78);
  const asphalt  = paint(0x3b3c3e);
  const grass    = paint(0x5f7d3a);
  const mulch    = paint(0x5a3f2c);
  const leaf     = paint(0x3d6a2c), leaf2 = paint(0x55803a), hedge = paint(0x47702f);
  const bark     = M(0x5b4232);
  const water    = M(0x67aed3, {roughness:0.15});
  const foam     = M(0xe9f4fa, {roughness:0.3});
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
  // round ring (annulus) from y0 to y1
  function ringCyl(rIn, rOut, y0, y1, mat, x, z, p=root){
    const s = new THREE.Shape(); s.absarc(0,0,rOut,0,PI*2,false);
    const h = new THREE.Path(); h.absarc(0,0,rIn,0,PI*2,true); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {depth:y1-y0, bevelEnabled:false, curveSegments:14});
    g.rotateX(-PI/2); g.translate(0, y0, 0);
    return add(g, mat, x, 0, z, p);
  }
  const C = (rt, rb, h, seg, mat, x, y0, z, p=root) => add(cyl(rt, rb, h, seg), mat, x, y0 + h/2, z, p);

  // ---------- lot ----------
  const G = 0.15;               // top of lot slab
  BX(concrete, -18, 18, 0, G, -18, 18);

  // ---------- tower ----------
  const CX = -4;                // tower centre (x)
  const T = group(CX, 0, 0);
  const faces = [0,1,2,3].map(k => { const f = group(0,0,0,T); f.rotation.y = k*PI/2; return f; });

  // podium (red granite, 3 storeys)
  const PY = 14.5;
  slab(notched(13, 10, 11.5), G, PY, graniteR, T);
  // shaft core (inset 0.3 on main faces for punched windows)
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
  slab(notched(13.25, 10.25, 11.75), G, 1.04, plinthM, T);           // dark base course
  slab(notched(13.4, 10.4, 11.9), 13.9, PY + 0.06, stone, T);              // podium cornice
  slab(notched(13.55, 10.55, 12.05), PY - 0.22, PY - 0.04, stone, T);      // cornice drip
  // arched podium window with limestone surround, mezzanine window above
  function podiumWindow(F, u, w, markTeam){
    const sill = 1.8, rect = 6.2, r = w/2;
    shapeX(archShape(w, rect), 0.06, glass, 13.0, sill, u, F);                     // glass
    shapeX(archRing(r, r + 0.32, rect), 0.22, stone, 13.0, sill, u, F);              // arch surround
    BX(stone, 13.0, 13.22, sill, sill + rect, u - r - 0.32, u - r, F);                // jambs
    BX(stone, 13.0, 13.22, sill, sill + rect, u + r, u + r + 0.32, F);
    BX(stone, 13.0, 13.35, sill - 0.25, sill, u - r - 0.45, u + r + 0.45, F);         // sill
    BX(stone, 13.0, 13.32, sill + rect + r + 0.05, sill + rect + r + 0.75, u - 0.25, u + 0.25, F); // keystone
    BX(bronze, 13.0, 13.12, sill + 4.4, sill + 4.55, u - r, u + r, F);                // transom
    BX(bronze, 13.0, 13.12, sill, sill + rect + r, u - 0.06, u + 0.06, F);            // mullion
    // mezzanine window
    BX(glass, 13.0, 13.06, 10.9, 12.5, u - 0.8, u + 0.8, F);
    BX(stone, 13.0, 13.25, 10.7, 10.9, u - 0.95, u + 0.95, F);
    BX(stone, 13.0, 13.2, 12.5, 12.7, u - 0.95, u + 0.95, F);
  }
  faces.forEach((F, k) => {
    // fascia band with team segments on the two long sides (+Z / -Z)
    BX(stone, 13.0, 13.18, 12.95, 13.9, -10, 10, F);
    if(k === 0){
      podiumWindow(F, -8.2, 2.4); podiumWindow(F, 8.2, 2.4);
      for(const u of [-10, -6.6, 6.6, 10]) BX(stone, 13.0, 13.2, 1.1, 12.95, u - 0.35, u + 0.35, F);
      return;
    }
    const bays = [-6.6, -2.2, 2.2, 6.6];
    bays.forEach(u => podiumWindow(F, u, 2.6));
    for(const u of [-8.8, -4.4, 0, 4.4, 8.8]) BX(stone, 13.0, 13.2, 1.1, 12.95, u - 0.35, u + 0.35, F); // pilasters
    if(k === 1 || k === 3) bays.forEach(u => BX(team, 13.18, 13.26, 13.15, 13.7, u - 1.8, u + 1.8, F));
  });

  // ----- grand entrance (front face, local frame of face 0) -----
  {
    const F = faces[0], TY = 1.1;
    BX(paver, 13.0, 17.2, G, TY, -7.5, 7.5, F);                                     // entrance terrace
    BX(stone, 17.0, 17.2, TY - 0.05, TY + 0.02, -7.5, 7.5, F);                      // nosing
    for(let i = 0; i < 4; i++) BX(stone, 17.2, 17.2 + 0.38*(4 - i), G, G + 0.19*(i + 1), -6.5, 6.5, F);   // steps
    for(const s of [-1, 1]){                                                         // cheek walls
      BX(graniteR, 17.2, 18.75, G, TY + 0.25, s*6.5, s*7.5, F);
      BX(stone, 13.0, 18.85, TY + 0.25, TY + 0.4, s*7.4, s*7.6, F);
    }
    for(const z of [-2.2, 2.2]){                                                     // handrails
      for(const x of [17.35, 18.55]) C(0.04, 0.04, 1.0 + (x < 18 ? 0.6 : 0), 6, metal, x, G + (x < 18 ? 0.57 : 0.0), z, F);
      const rl = add(new THREE.BoxGeometry(1.45, 0.06, 0.06), metal, 17.95, 1.95 - 0.29, z, F); rl.rotation.z = -Math.atan(0.76/1.2);
    }
    // portal piers and arch head
    for(const s of [-1, 1]) BX(stone, 13.0, 14.2, TY, 12.0, s*2.6, s*4.6, F);
    const head = new THREE.Shape(); head.moveTo(-4.6, 7.0); head.lineTo(-2.6, 7.0);
    head.absarc(0, 7.0, 2.6, PI, 0, true); head.lineTo(4.6, 7.0); head.lineTo(4.6, 12.0); head.lineTo(-4.6, 12.0); head.lineTo(-4.6, 7.0);
    shapeX(head, 1.2, stone, 13.0, 0, 0, F);
    shapeX(archRing(2.6, 3.0, 7.0), 0.16, granite, 14.2, 0, 0, F);                  // archivolt
    BX(granite, 14.2, 14.36, TY, 7.0, 2.6, 3.0, F); BX(granite, 14.2, 14.36, TY, 7.0, -3.0, -2.6, F);
    BX(stone, 14.2, 14.55, 9.35, 10.4, -0.38, 0.38, F);                             // keystone
    // glazed entrance screen in the arch
    shapeX(archShape(5.2, 5.9), 0.06, glass, 13.0, TY, 0, F);
    for(const u of [-2.5, -0.85, 0.85, 2.5]) BX(bronze, 13.0, 13.2, TY, 7.0, u - 0.07, u + 0.07, F);
    BX(bronze, 13.0, 13.2, 3.75, 3.95, -2.6, 2.6, F);
    BX(bronze, 13.0, 13.2, 5.55, 5.7, -2.6, 2.6, F);
    BX(bronze, 13.0, 13.2, 6.95, 7.1, -2.6, 2.6, F);
    for(let i = 1; i < 6; i++){                                                      // fanlight spokes
      const ph = i*PI/6, bar = add(new THREE.BoxGeometry(0.14, 2.5, 0.08), bronze, 13.1, 7.0 + Math.sin(ph)*1.25, Math.cos(ph)*1.25, F);
      bar.rotation.x = PI/2 - ph;
    }
    for(const u of [-1.7, 0, 1.7]) BX(bronze, 13.0, 13.25, 2.2, 2.35, u - 0.35, u + 0.35, F);   // door pulls
    // giant order columns, entablature and pediment
    for(const u of [-5.6, -3.6, 3.6, 5.6]){
      BX(stone, 14.4, 15.6, TY, 2.3, u - 0.6, u + 0.6, F);
      C(0.55, 0.62, 0.3, 16, stone, 15.0, 2.3, u, F);
      C(0.42, 0.48, 8.0, 16, stone, 15.0, 2.6, u, F);
      C(0.62, 0.44, 0.4, 16, stone, 15.0, 10.6, u, F);
      BX(stone, 14.3, 15.7, 11.0, 11.4, u - 0.7, u + 0.7, F);
    }
    BX(stone, 13.0, 15.75, 11.4, 12.1, -6.4, 6.4, F);
    BX(graniteR, 13.0, 15.65, 12.1, 12.8, -6.3, 6.3, F);
    BX(stone, 13.0, 15.95, 12.8, 13.15, -6.6, 6.6, F);
    shapeX(triShape(13.2, 3.4), 2.85, stone, 13.0, 13.15, 0, F);                    // pediment
    shapeX(triShape(10.6, 2.55), 0.12, graniteR, 15.85, 13.4, 0, F);                // tympanum panel
    const ocu = add(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 20), glass, 15.95, 14.45, 0, F); ocu.rotation.z = PI/2;
    const ocr = add(new THREE.TorusGeometry(0.88, 0.14, 6, 20), stone, 16.0, 14.45, 0, F); ocr.rotation.y = PI/2;
    const al = Math.atan(3.4/6.6), rl = Math.hypot(6.6, 3.4) + 0.4;
    for(const s of [-1, 1]){
      const rc = add(new THREE.BoxGeometry(3.1, 0.34, rl), stone, 14.5, 13.15 + 1.7 + 0.1, s*3.3, F);
      rc.rotation.x = s*al;
    }
    C(0.05, 0.14, 1.2, 8, stone, 15.2, 13.15 + 3.4, 0, F);                          // acroterion
    for(const s of [-1, 1]){                                                         // lanterns on the cheek walls
      C(0.12, 0.16, 1.1, 8, bronze, 18.3, TY + 0.4, s*7.0, F);
      BX(white, 18.1, 18.5, TY + 1.5, TY + 2.1, s*7.0 - 0.2, s*7.0 + 0.2, F);
      C(0.05, 0.32, 0.3, 4, bronze, 18.3, TY + 2.1, s*7.0, F);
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
    // copper gable roof running into the pyramid
    shapeX(triShape(10.0, 7.4), 5.4, copper, 4.0, RY0, 0, F);
    // stone gable wall with arched window, raking copings and team band
    shapeX(triShape(10.6, 7.9), 0.6, stone, 9.3, RY0, 0, F);
    shapeX(archShape(1.8, 2.2), 0.06, glassB, 9.9, RY0 + 1.0, 0, F);
    shapeX(archRing(0.9, 1.15, 2.2), 0.12, granite, 9.9, RY0 + 1.0, 0, F);
    const ga = Math.atan(7.9/5.3), gl = Math.hypot(5.3, 7.9) + 0.3;
    for(const s of [-1, 1]){
      const cp = add(new THREE.BoxGeometry(0.9, gl, 0.35), stone, 9.65, RY0 + 3.95, s*2.65, F);
      cp.rotation.x = -s*(PI/2 - ga);
      // corner pinnacles
      BX(stone, 9.1, 9.9, RY0, RY0 + 1.6, s*5.0, s*5.8, F);
      C(0.06, 0.32, 1.4, 4, stone, 9.5, RY0 + 1.6, s*5.4, F);
    }
    BX(team, 9.9, 9.98, RY0 + 0.25, RY0 + 0.75, -4.4, 4.4, F);              // roof-top team band
    C(0.05, 0.16, 1.4, 8, stone, 9.6, RY0 + 7.9, 0, F);                      // apex finial
  });
  // standing-seam rings on the pyramid
  for(const y of [140.5, 144.5, 148.5]){
    const a = pyrHalf(y) + 0.06, b = pyrHalf(y + 0.35) + 0.06;
    frustum([[a,a],[-a,a],[-a,-a],[a,-a]], [[b,b],[-b,b],[-b,-b],[b,-b]], y, y + 0.35, copperD, T);
  }
  // lantern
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
  // LOT: plaza, fountain, landscaping, drive and garage entrance
  // =====================================================================
  const L = G + 0.05;   // top of surface layers
  BX(paver, 9.0, 16.6, G, L, -17.6, 13.4);                                    // plaza pavers
  for(const x of [11.0, 13.2, 15.4]) BX(paverD, x - 0.08, x + 0.08, G, L + 0.008, -17.6, 13.4);
  for(let z = -15; z <= 12; z += 3) BX(paverD, 9.0, 16.6, G, L + 0.008, z - 0.08, z + 0.08);
  BX(concrete, 16.6, 16.85, G, L + 0.02, -17.6, 13.4);                        // sidewalk joint
  // left lawn with hedge and trees
  BX(grass, -17.6, 9.0, G, L + 0.03, -17.6, -13.5);
  BX(concrete, -17.6, 9.0, G, L + 0.1, -13.5, -13.3);                         // kerb
  for(let i = 0; i < 6; i++){ const x0 = -16 + i*4; BX(hedge, x0, x0 + 3.6, L, L + 1.1, -14.6, -13.7); }
  // drive along the right side
  BX(asphalt, -11.0, 18.0, G, L, 13.8, 17.8);
  BX(concrete, -11.0, 16.6, G, L + 0.15, 13.4, 13.8);                         // raised kerb
  BX(concrete, -17.8, 18.0, G, L + 0.15, 17.8, 18.0);                         // boundary kerb
  for(let x = -8; x < 16; x += 3.2) BX(white, x, x + 1.6, L, L + 0.01, 15.73, 15.87);   // centre dashes
  BX(white, 15.2, 15.45, L, L + 0.01, 13.9, 15.7);                            // stop bar
  // arrow
  BX(white, 6.0, 8.2, L, L + 0.01, 16.65, 16.85);
  { const ah = add(new THREE.CylinderGeometry(0.0, 0.6, 0.01, 3), white, 5.7, L + 0.005, 16.75); ah.rotation.y = -PI/2; }

  // fountain
  {
    const fx = 13.9, fz = -11.0;
    ringCyl(2.3, 2.6, L, 0.78, graniteR, fx, fz);
    ringCyl(2.2, 2.75, 0.78, 0.9, stone, fx, fz);
    C(2.32, 2.32, 0.45, 24, water, fx, L, fz);
    C(0.55, 0.7, 1.0, 10, stone, fx, 0.6, fz);
    C(1.3, 0.45, 0.38, 16, stone, fx, 1.6, fz);
    C(1.18, 1.18, 0.05, 16, water, fx, 1.96, fz);
    C(0.26, 0.32, 0.95, 10, stone, fx, 1.98, fz);
    C(0.66, 0.22, 0.26, 12, stone, fx, 2.9, fz);
    C(0.58, 0.58, 0.04, 12, water, fx, 3.14, fz);
    C(0.05, 0.13, 1.4, 8, foam, fx, 3.15, fz);
    C(0.22, 0.02, 0.35, 8, foam, fx, 4.5, fz);
    for(let i = 0; i < 10; i++){
      const a = i*PI/5;
      C(0.045, 0.06, 1.1, 5, foam, fx + Math.cos(a)*1.26, 0.6, fz + Math.sin(a)*1.26);   // falling sheets from bowl
      C(0.03, 0.07, 0.75, 5, foam, fx + Math.cos(a + 0.3)*1.95, 0.58, fz + Math.sin(a + 0.3)*1.95);  // ring jets
    }
  }
  // benches facing the fountain, litter bins
  function bench(x, z, rotY){
    const g = group(x, 0, z); g.rotation.y = rotY;
    BX(stone, -0.9, -0.7, L, 0.45, -0.25, 0.25, g); BX(stone, 0.7, 0.9, L, 0.45, -0.25, 0.25, g);
    BX(bronze, -1.0, 1.0, 0.45, 0.52, -0.25, 0.25, g);
    for(const d of [-0.12, 0.0, 0.12]) BX(paverD, -1.0, 1.0, 0.52, 0.56, d - 0.05, d + 0.05, g);
  }
  bench(11.8, -15.6, 0); bench(15.9, -15.6, 0);
  for(const [x, z] of [[13.9, -15.8], [16.2, 6.9]]){
    C(0.3, 0.3, 0.85, 10, bronze, x, L, z); C(0.33, 0.33, 0.08, 10, darkM, x, L + 0.85, z);
  }
  // trees (in granite planters on the plaza, in the lawn on the left)
  function tree(x, z, h, planter){
    if(planter){ BX(graniteR, x - 0.9, x + 0.9, L, L + 0.6, z - 0.9, z + 0.9); BX(mulch, x - 0.75, x + 0.75, L + 0.6, L + 0.64, z - 0.75, z + 0.75); }
    const y0 = planter ? L + 0.6 : L;
    C(0.12, 0.18, h*0.55, 6, bark, x, y0, z);
    const f1 = add(new THREE.IcosahedronGeometry(h*0.26, 0), leaf, x, y0 + h*0.62, z);
    const f2 = add(new THREE.IcosahedronGeometry(h*0.2, 0), leaf2, x + h*0.12, y0 + h*0.78, z - h*0.07);
    const f3 = add(new THREE.IcosahedronGeometry(h*0.17, 0), leaf, x - h*0.1, y0 + h*0.85, z + h*0.08);
    f1.rotation.y = x; f2.rotation.x = z; f3.rotation.z = x + z;
  }
  tree(15.8, -7.4, 4.8, true); tree(15.8, 7.4, 4.8, true); tree(10.4, -15.8, 4.8, true); tree(10.4, 11.6, 4.8, true);
  for(const x of [-13.5, -7.0, -0.5, 6.0]) tree(x, -16.0, 6.0, false);
  // long planters flanking the entrance terrace
  for(const s of [-1, 1]){
    BX(graniteR, 9.3, 11.3, L, L + 0.8, s*8.0, s*9.6);
    BX(stone, 9.25, 11.35, L + 0.8, L + 0.9, s*7.95, s*9.65);
    for(const x of [9.8, 10.8]) add(new THREE.DodecahedronGeometry(0.55, 0), hedge, x, L + 1.2, s*8.8);
  }
  // blank monument sign in a flower bed
  {
    BX(paverD, 14.9, 17.1, G, L + 0.18, 8.1, 12.9);
    BX(mulch, 15.0, 17.0, L + 0.18, L + 0.22, 8.2, 12.8);
    BX(plinthM, 15.5, 16.5, L + 0.2, 0.75, 8.7, 12.3);
    BX(graniteR, 15.7, 16.3, 0.75, 2.55, 8.9, 12.1);
    BX(stone, 15.6, 16.4, 2.55, 2.72, 8.8, 12.2);
    BX(bronze, 16.3, 16.36, 1.15, 2.25, 9.3, 11.7);
    BX(team, 16.3, 16.37, 0.95, 1.05, 9.3, 11.7);
    const fl = [M(0xc8343a), M(0xf0c63a), M(0xe9e2f0)];
    for(let i = 0; i < 12; i++){
      const z = 8.5 + (i % 6)*0.8, x = i < 6 ? 15.25 : 16.75;
      add(new THREE.DodecahedronGeometry(0.22, 0), fl[i % 3], x, L + 0.36, z);
    }
    for(const z of [8.45, 12.55]){ const gl = add(new THREE.CylinderGeometry(0.12, 0.15, 0.25, 8), metal, 16.75, L + 0.32, z); gl.rotation.z = 0.5; }
  }
  // flagpole with a plain team banner
  {
    const x = 13.2, z = 11.6;
    C(0.6, 0.7, 0.4, 8, stone, x, L, z);
    C(0.07, 0.11, 12.0, 8, metal, x, L + 0.4, z);
    add(new THREE.SphereGeometry(0.16, 8, 6), gold, x, L + 12.45, z);
    BX(team, x - 0.04, x + 0.04, L + 9.6, L + 11.9, z + 0.08, z + 3.4);
  }
  // street lights
  for(const z of [-16.8, -4.0, 4.0, 13.05]){
    const x = 17.3;
    C(0.22, 0.28, 0.5, 8, darkM, x, L, z);
    C(0.07, 0.1, 6.0, 8, darkM, x, L + 0.5, z);
    BX(darkM, x - 1.1, x + 0.05, L + 6.3, L + 6.42, z - 0.05, z + 0.05);
    BX(darkM, x - 1.5, x - 0.85, L + 6.2, L + 6.45, z - 0.22, z + 0.22);
    BX(white, x - 1.45, x - 0.9, L + 6.14, L + 6.2, z - 0.17, z + 0.17);
  }
  // security bollards in front of the entrance
  for(let z = -3; z <= 3; z += 1.5){ C(0.16, 0.18, 0.85, 10, bronze, 17.4, L, z); C(0.19, 0.19, 0.08, 10, stone, 17.4, L + 0.85, z); }
  // fire hydrant
  C(0.15, 0.17, 0.6, 8, mats.red, 17.4, L, -9.0); C(0.08, 0.15, 0.15, 8, mats.red, 17.4, L + 0.6, -9.0);
  { const n = add(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 6), mats.red, 17.4, L + 0.4, -9.0); n.rotation.x = PI/2; }
  // bike rack on the lawn walk
  BX(concrete, 7.0, 8.9, G, L + 0.02, -13.3, -12.3);
  for(const x of [7.3, 7.9, 8.5]){
    const hp = add(new THREE.TorusGeometry(0.35, 0.04, 4, 10, PI), metal, x, L + 0.35, -12.8); hp.rotation.y = PI/2;
  }

  // parking garage entrance pavilion at the end of the drive
  {
    BX(concrete, -17.7, -11.0, G, 3.6, 13.8, 14.2);
    BX(concrete, -17.7, -11.0, G, 3.6, 17.3, 17.75);
    BX(concrete, -17.7, -17.3, G, 3.6, 14.2, 17.3);
    BX(darkM, -17.3, -11.1, G, 3.2, 14.2, 17.3);                              // dark ramp opening
    BX(concrete, -17.75, -10.8, 3.2, 4.0, 13.7, 17.8);                         // roof and header
    BX(stone, -10.86, -10.8, 3.35, 3.85, 14.4, 17.1);                          // blank header sign
    BX(team, -10.87, -10.8, 3.22, 3.32, 14.4, 17.1);
    BX(stone, -17.8, -10.75, 4.0, 4.15, 13.65, 17.85);                         // coping
    for(const z of [14.0, 17.5]){ BX(darkM, -10.95, -10.75, 2.6, 2.95, z - 0.12, z + 0.12); BX(white, -10.78, -10.72, 2.65, 2.9, z - 0.08, z + 0.08); }
    BX(asphalt, -17.3, -11.1, G, L + 0.02, 14.2, 17.3);
    // clearance bar and gate arm
    for(const z of [14.0, 17.5]) C(0.08, 0.08, 2.8, 8, metal, -9.8, L, z);
    BX(M(0xe0b030), -9.86, -9.74, 2.55, 2.85, 14.0, 17.5);
    BX(metal, -7.9, -7.3, L, L + 1.1, 13.85, 14.25);                           // gate motor
    BX(white, -7.68, -7.52, L + 0.85, L + 0.97, 14.25, 17.2);                  // gate arm
    BX(mats.red, -7.68, -7.52, L + 0.85, L + 0.97, 15.4, 15.8);
    BX(metal, -6.0, -5.4, L, L + 1.4, 13.85, 14.3);                            // ticket machine
    BX(darkM, -5.95, -5.45, L + 0.9, L + 1.25, 14.3, 14.33);
  }
  // cars on the drive
  function car(x, z, rotY, col){
    const g = group(x, 0, z); g.rotation.y = rotY;
    const body = M(col, {roughness:0.45});
    BX(body, -2.3, 2.3, L + 0.32, L + 0.95, -0.88, 0.88, g);
    frustum([[-1.25,-0.8],[1.0,-0.8],[1.0,0.8],[-1.25,0.8]], [[-0.85,-0.68],[0.45,-0.68],[0.45,0.68],[-0.85,0.68]], L + 0.95, L + 1.45, mats.glass, g);
    BX(body, -0.75, 0.35, L + 1.43, L + 1.48, -0.66, 0.66, g);
    for(const [wx, wz] of [[-1.45,-0.8],[1.45,-0.8],[-1.45,0.8],[1.45,0.8]]){
      const w = add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12), mats.rubber, wx, L + 0.33, wz, g); w.rotation.x = PI/2;
    }
    for(const d of [-0.6, 0.6]){
      BX(mats.lamp, 2.28, 2.33, L + 0.7, L + 0.82, d - 0.18, d + 0.18, g);
      BX(mats.red, -2.33, -2.28, L + 0.7, L + 0.82, d - 0.18, d + 0.18, g);
    }
    BX(darkM, 2.28, 2.36, L + 0.36, L + 0.5, -0.8, 0.8, g);
    BX(darkM, -2.36, -2.28, L + 0.36, L + 0.5, -0.8, 0.8, g);
  }
  car(1.5, 16.8, PI, 0x8a1f24);
  car(-3.8, 14.75, 0, 0x2b2f36);

  // emergency exit doors in the rear corner notches of the podium
  for(const s of [-1, 1]){
    const F = faces[2];
    BX(metal, 11.72, 11.8, G, 2.5, s*10.25, s*11.25, F);
    BX(darkM, 11.8, 11.84, 1.1, 1.18, s*10.4, s*10.7, F);
    BX(stone, 11.5, 12.3, 2.6, 2.75, s*10.1, s*11.4, F);
    BX(white, 11.9, 12.1, 2.45, 2.6, s*10.65, s*10.85, F);
  }
}});
