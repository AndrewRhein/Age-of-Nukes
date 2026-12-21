registerVehicle({ id:'academy-rts', name:'Military academy (standalone)', nation:'United States', role:'Trains elite and specialist infantry', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats} = K;
  const team = mats.team, PI = Math.PI;

  // ---------- materials ----------
  const granite = paint(0x8f918e), graniteD = paint(0x737573), lime = paint(0xc6c0b1), limeD = paint(0xaaa497);
  const slate = paint(0x3c4247), slateD = paint(0x2c3135), lead = paint(0x5b6166);
  const plinthM = paint(0x7e807d), plinthD = paint(0x5f615f);
  const glassD = M(0x22394a, {roughness:0.3}), glassL = M(0x2f5872, {roughness:0.25, metalness:0.3});
  const wood = paint(0x4a3324), iron = M(0x232628, {roughness:0.6}), dark = mats.dark, lamp = mats.lamp;
  const white = M(0xebe9e2), copper = paint(0x6f8f7c);

  // ---------- dimensions ----------
  const P0 = 0.8;          // plinth top
  const HW = 17.6;         // eave / parapet base of the two ranges
  const RISE = 6.5;        // range roof rise
  const TT = 37;           // tower parapet base
  const FX0 = 5, FX1 = 19, RX0 = -19.5, RX1 = -5, ZW = 15;

  // ---------- helpers ----------
  const BX = (w,h,d,mat,x,y0,z,p=K.root,bev=0.04) => add(box(w,h,d,bev), mat, x, y0+h/2, z, p);
  const CY = (rt,rb,h,seg,mat,x,y0,z,p=K.root) => add(cyl(rt,rb,h,seg), mat, x, y0+h/2, z, p);
  const F  = (x,z,ry,y=0) => { const g = group(x,y,z); g.rotation.y = ry; return g; };   // wall frame: local x along wall, local z out of wall
  function archPts(w, h){
    const k = Math.min(h*0.55, w*0.8), y0 = h - k;
    const r = (w*w/4 + k*k)/w, cx = w/2 - r, aMax = Math.acos(-cx/r);
    const pts = [[-w/2, 0]];
    for(let i=0;i<=6;i++){ const a = aMax*i/6; pts.push([-(cx + r*Math.cos(a)), y0 + r*Math.sin(a)]); }
    for(let i=5;i>=0;i--){ const a = aMax*i/6; pts.push([cx + r*Math.cos(a), y0 + r*Math.sin(a)]); }
    pts.push([w/2, 0]);
    return pts;
  }
  const shapeOf = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const archGeo = (w,h,d) => new THREE.ExtrudeGeometry(shapeOf(archPts(w,h)), {depth:d, bevelEnabled:false});
  function ringGeo(wo, ho, wi, hi, d){
    const o = archPts(wo, ho), i = archPts(wi, hi).reverse();
    return new THREE.ExtrudeGeometry(shapeOf(o.concat(i)), {depth:d, bevelEnabled:false});
  }
  const AR = (w,h,d,mat,u,y0,p,z=0) => add(archGeo(w,h,d), mat, u, y0, z, p);
  const RING = (wo,ho,wi,hi,d,mat,u,y0,p,z=0) => add(ringGeo(wo,ho,wi,hi,d), mat, u, y0, z, p);

  // pointed window: recessed glass inside a stone surround, mullions, transoms, tracery, sill and hood mould
  function gwin(p, u, y0, w, h, lights=2, hood=true){
    RING(w+0.36, h+0.3, w, h+0.12, 0.22, lime, u, y0-0.12, p);
    AR(w, h, 0.08, glassD, u, y0, p);
    for(let i=1;i<lights;i++) BX(0.08, h*0.7, 0.08, lime, u - w/2 + i*w/lights, y0, 0.1, p, 0.01);
    if(h > 2.6) BX(w, 0.08, 0.08, lime, u, y0+h*0.42, 0.1, p, 0.01);
    if(h > 4.5) BX(w, 0.08, 0.08, lime, u, y0+h*0.2, 0.1, p, 0.01);
    if(w > 1.0){ const t = add(new THREE.TorusGeometry(Math.min(w*0.2, 0.5), 0.05, 4, 10), lime, u, y0+h*0.8, 0.1, p); }
    BX(w+0.5, 0.16, 0.36, lime, u, y0-0.24, 0.1, p, 0.02);
    if(hood){
      RING(w+0.75, h+0.52, w+0.38, h+0.34, 0.3, limeD, u, y0-0.12, p);
      const ky = y0 - 0.12 + (h+0.52) - Math.min((h+0.52)*0.55, (w+0.75)*0.8);
      for(const s of [-1, 1]) BX(0.26, 0.3, 0.34, limeD, u + s*(w+0.56)/2, ky - 0.3, 0.0, p, 0.02);
    }
  }
  // stepped buttress with a pinnacle rising above the parapet
  function buttress(p, u, top, pin=true, w=0.85, d=0.9){
    BX(w+0.15, 1.4, d+0.15, graniteD, u, P0, d/2, p, 0.03);
    BX(w, top*0.55-P0, d, granite, u, P0, d/2, p, 0.04);
    frustum([[u-w/2,0],[u+w/2,0],[u+w/2,d],[u-w/2,d]], [[u-w/2,0],[u+w/2,0],[u+w/2,d*0.66],[u-w/2,d*0.66]], top*0.55, top*0.55+0.4, limeD, p);
    BX(w*0.8, top-top*0.55, d*0.66, granite, u, top*0.55, d*0.33, p, 0.04);
    for(const y of [top*0.3, top*0.8]) BX(w+0.1, 0.2, d*0.66+0.08, lime, u, y, d*0.33, p, 0.02);
    if(pin){
      BX(w*0.7, 2.3, d*0.6, granite, u, top, d*0.33, p, 0.03);
      BX(w*0.8, 0.18, d*0.7, lime, u, top+2.3, d*0.33, p, 0.02);
      const c = CY(0, w*0.5, 1.5, 4, limeD, u, top+2.48, d*0.33, p); c.rotation.y = PI/4;
      CY(0.06, 0.06, 0.4, 6, limeD, u, top+3.9, d*0.33, p);
      const rr = w*0.5*(1-0.55/1.5);
      for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]) BX(0.15, 0.15, 0.15, lime, u + a*rr*0.71, top+2.48+0.48, d*0.33 + b*rr*0.71, p, 0.01);
    }
  }
  // crenellated parapet along a straight edge (x0,z0)->(x1,z1) at height y; (nx,nz) outward normal
  function crenel(x0,z0,x1,z1,y,nx,nz,th=0.5){
    const L = Math.hypot(x1-x0, z1-z0), ux=(x1-x0)/L, uz=(z1-z0)/L, alongX = Math.abs(ux) > 0.5;
    const cx=(x0+x1)/2 - nx*th/2, cz=(z0+z1)/2 - nz*th/2;
    BX(alongX?L:th, 0.75, alongX?th:L, granite, cx, y, cz, K.root, 0.03);
    BX(alongX?L:th+0.12, 0.16, alongX?th+0.12:L, lime, cx + nx*0.06, y+0.75, cz + nz*0.06, K.root, 0.02);
    BX(alongX?L:0.2, 0.3, alongX?0.2:L, limeD, (x0+x1)/2 + nx*0.08, y-0.3, (z0+z1)/2 + nz*0.08, K.root, 0.02);   // corbel table
    const n = Math.max(2, Math.round(L/1.3));
    for(let i=0;i<n;i++){
      const t = (i+0.5)/n*L, x = x0+ux*t - nx*th/2, z = z0+uz*t - nz*th/2;
      BX(alongX?0.75:th, 0.85, alongX?th:0.75, granite, x, y+0.91, z, K.root, 0.03);
      BX(alongX?0.85:th+0.1, 0.12, alongX?th+0.1:0.85, lime, x + nx*0.02, y+1.76, z + nz*0.02, K.root, 0.02);
      if(i%2===0) BX(alongX?0.12:0.06, 0.5, alongX?0.06:0.12, dark, x + nx*(th/2+0.01), y+1.05, z + nz*(th/2+0.01), K.root, 0.005);
    }
  }
  // octagonal turret with string courses, slits facing out, corbelled battlement and optional slate cap
  function turret(x, z, r, y0, y1, ox, oz, cap, rings, slitYs){
    CY(r+0.22, r+0.3, 1.5, 8, graniteD, x, y0, z);
    CY(r, r, y1-y0, 8, granite, x, y0, z);
    for(const y of rings) CY(r+0.1, r+0.1, 0.22, 8, lime, x, y, z);
    CY(r+0.38, r, 0.7, 8, limeD, x, y1-0.7, z);
    for(let k=0;k<8;k++){ const a = k*PI/4, rr = r*Math.cos(PI/8)*0.0 + r*0.97; const cb = BX(0.3, 0.55, 0.36, lime, x + Math.sin(a)*rr, y1-1.25, z + Math.cos(a)*rr, K.root, 0.02); cb.rotation.y = a; }
    CY(r+0.38, r+0.38, 0.75, 8, granite, x, y1, z);
    CY(r+0.45, r+0.45, 0.14, 8, lime, x, y1+0.75, z);
    const ap = (r+0.38)*Math.cos(PI/8);
    for(let k=0;k<8;k++){
      const a = PI/8 + k*PI/4, sa = Math.sin(a), ca = Math.cos(a);
      const m = BX(0.65*(r/1.8)+0.25, 0.85, 0.4, granite, x + sa*(ap-0.2), y1+0.89, z + ca*(ap-0.2), K.root, 0.03); m.rotation.y = a;
      const mc = BX(0.75*(r/1.8)+0.25, 0.12, 0.5, lime, x + sa*(ap-0.2), y1+1.74, z + ca*(ap-0.2), K.root, 0.02); mc.rotation.y = a;
      if(sa*ox + ca*oz > -0.05){
        const fp = F(x + sa*r*Math.cos(PI/8), z + ca*r*Math.cos(PI/8), a);
        for(const y of slitYs){
          BX(0.42, 1.5, 0.06, lime, 0, y-0.15, 0, fp, 0.01);
          BX(0.16, 1.2, 0.1, dark, 0, y, 0, fp, 0.005);
        }
      }
    }
    if(cap){
      CY(0, r+0.05, cap, 8, slate, x, y1+0.75, z);
      CY(0.08, 0.14, 0.5, 6, lime, x, y1+0.75+cap-0.1, z);
      CY(0.04, 0.04, 0.9, 6, iron, x, y1+0.75+cap+0.35, z);
    }
  }
  // slate courses on a roof slope; ridge along Z
  function slopeZ(ex, rx, y0, rise, z0, z1, mat=slateD){
    const run = rx - ex, len = Math.hypot(run, rise), a = Math.atan2(rise, Math.abs(run)), n = Math.floor(len/0.8);
    const nxv = -Math.sign(run)*Math.sin(a), nyv = Math.cos(a);
    for(let i=1;i<n;i++){
      const t = i/n, x = ex + run*t + nxv*0.03, y = y0 + rise*t + nyv*0.03;
      const s = add(new THREE.BoxGeometry(0.32, 0.05, z1-z0), mat, x, y, (z0+z1)/2);
      s.rotation.z = run < 0 ? a : -a;
    }
  }
  function slopeX(ez, rz, y0, rise, x0, x1, mat=slateD){
    const run = rz - ez, len = Math.hypot(run, rise), a = Math.atan2(rise, Math.abs(run)), n = Math.floor(len/0.8);
    const nzv = -Math.sign(run)*Math.sin(a), nyv = Math.cos(a);
    for(let i=1;i<n;i++){
      const t = i/n, z = ez + run*t + nzv*0.03, y = y0 + rise*t + nyv*0.03;
      const s = add(new THREE.BoxGeometry(x1-x0, 0.05, 0.32), mat, (x0+x1)/2, y, z);
      s.rotation.x = run < 0 ? -a : a;
    }
  }
  function beam(A, B, t, mat, round=false){
    const d = new THREE.Vector3(B[0]-A[0], B[1]-A[1], B[2]-A[2]), L = d.length();
    const m = add(round ? cyl(t, t, L, 8) : new THREE.BoxGeometry(L, t, t), mat, (A[0]+B[0])/2, (A[1]+B[1])/2, (A[2]+B[2])/2);
    m.quaternion.setFromUnitVectors(round ? new THREE.Vector3(0,1,0) : new THREE.Vector3(1,0,0), d.normalize());
    return m;
  }
  // a range bay: three storeys of pointed windows
  function bay(p, u, narrow=false){
    gwin(p, u, 1.9, narrow?0.9:1.1, 2.6, 2);
    gwin(p, u, 6.4, narrow?1.3:1.6, 4.6, 3);
    gwin(p, u-0.42, 12.5, 0.62, 3.1, 1); gwin(p, u+0.42, 12.5, 0.62, 3.1, 1);
  }


  // ashlar coursing lines on a wall face (frame p), skipping string-course heights
  const courseM = paint(0x7f817f);
  function courses(p, u0, u1, y0, y1, skip=[5.4, 11.9, 16.85, 9.6, 20.4, 25.4, 32.4]){
    for(let y=y0; y<=y1; y+=1.1){
      if(skip.some(v => Math.abs(y-v) < 0.45)) continue;
      BX(u1-u0, 0.06, 0.05, courseM, (u0+u1)/2, y, 0.0, p, 0.005);
    }
  }
  // crockets climbing a sloped coping from A to B (world coords)
  function crockets(A, B, n, up=0.35){
    for(let i=1;i<=n;i++){ const t = i/(n+1); const c = BX(0.3, 0.3, 0.3, limeD, A[0]+(B[0]-A[0])*t, A[1]+(B[1]-A[1])*t + up - 0.15, A[2]+(B[2]-A[2])*t, K.root, 0.03); c.rotation.y = PI/4; }
  }

  // ======================= PLINTH =======================
  BX(42.8, P0, 33.2, plinthM, 0, 0, 0, K.root, 0.03);
  BX(42.9, 0.17, 33.3, lime, 0, P0-0.14, 0, K.root, 0.02);
  BX(42.9, 0.22, 33.4, plinthD, 0, 0, 0, K.root, 0.02);
  // front steps up to the tower door
  for(let i=0;i<4;i++){ const w = 1.0 - i*0.25; BX(w, 0.2*(i+1), 9.2 - i*0.4, plinthM, 21.4 + w/2, 0, 0, K.root, 0.02); }
  for(const s of [-1, 1]){
    BX(1.0, 1.0, 0.6, lime, 21.9, 0, s*4.9, K.root, 0.03);
    BX(0.5, 0.5, 0.5, limeD, 21.9, 1.0, s*4.9, K.root, 0.03);
  }

  // ======================= MASSING =======================
  // front range, rear range, central hall, two cloister links
  BX(FX1-FX0, HW-P0, 2*ZW, granite, (FX0+FX1)/2, P0, 0, K.root, 0.05);
  BX(RX1-RX0, HW-P0, 2*ZW, granite, (RX0+RX1)/2, P0, 0, K.root, 0.05);
  BX(10.2, 14-P0, 18, granite, 0, P0, 0, K.root, 0.05);
  for(const s of [-1, 1]) BX(10.2, 6.5-P0, 6, granite, 0, P0, s*12, K.root, 0.05);
  // base courses and string courses wrapping the ranges
  for(const [x0,x1] of [[FX0,FX1],[RX0,RX1]]){
    BX(x1-x0+0.3, 1.3, 2*ZW+0.3, graniteD, (x0+x1)/2, P0, 0, K.root, 0.03);
    for(const y of [5.4, 11.9]) BX(x1-x0+0.24, 0.22, 2*ZW+0.24, lime, (x0+x1)/2, y, 0, K.root, 0.02);
    BX(x1-x0+0.3, 0.28, 2*ZW+0.3, limeD, (x0+x1)/2, 16.85, 0, K.root, 0.02);
  }
  for(const s of [-1, 1]){
    BX(10.5, 1.3, 0.3, graniteD, 0, P0, s*15.05, K.root, 0.03);
    BX(10.4, 0.2, 0.25, lime, 0, 5.4, s*15.04, K.root, 0.02);
  }

  // ---- range roofs (ridge along Z) with gables ----
  for(const [x0,x1] of [[FX0,FX1],[RX0,RX1]]){
    const xm = (x0+x1)/2, i0 = x0+0.5, i1 = x1-0.5;
    frustum([[i0,-ZW+0.3],[i1,-ZW+0.3],[i1,ZW-0.3],[i0,ZW-0.3]], [[xm,-ZW+0.3],[xm,-ZW+0.3],[xm,ZW-0.3],[xm,ZW-0.3]], HW, HW+RISE*(xm-i0)/(xm-i0), slate);
    BX(0.36, 0.3, 2*ZW-0.6, slateD, xm, HW+RISE-0.18, 0, K.root, 0.02);           // ridge roll
    for(let i=0;i<9;i++) BX(0.5, 0.35, 0.5, lead, xm, HW+RISE-0.1, -12 + i*3, K.root, 0.03);   // ridge cresting blocks
    for(let i=0;i<18;i++){ const z = -12.75 + i*1.5; if(i%2===0) continue; CY(0.03, 0.05, 0.55, 5, iron, xm, HW+RISE+0.1, z); CY(0, 0.09, 0.16, 5, iron, xm, HW+RISE+0.62, z); }
    // gables at both ends, with coping and apex finial
    for(const s of [-1, 1]){
      const gz = s*(ZW-0.25);
      frustum([[x0,gz-0.25],[x1,gz-0.25],[x1,gz+0.25],[x0,gz+0.25]], [[xm,gz-0.25],[xm,gz-0.25],[xm,gz+0.25],[xm,gz+0.25]], HW, HW+RISE*(xm-x0)/(xm-i0)+0.5, granite);
      const top = HW+RISE*(xm-x0)/(xm-i0)+0.5;
      beam([x0+0.2, HW+0.2, gz], [xm, top+0.1, gz], 0.6, lime);
      beam([x1-0.2, HW+0.2, gz], [xm, top+0.1, gz], 0.6, lime);
      crockets([x0+0.2, HW+0.2, gz], [xm, top+0.1, gz], 6); crockets([x1-0.2, HW+0.2, gz], [xm, top+0.1, gz], 6);
      BX(1.0, 1.4, 0.9, granite, xm, top-0.6, gz, K.root, 0.03);
      const c = CY(0, 0.6, 1.8, 4, limeD, xm, top+0.8, gz); c.rotation.y = PI/4;
      BX(1.1, 0.16, 1.0, lime, xm, top+0.8, gz, K.root, 0.02);
    }
  }
  // slate courses: front range (tower interrupts the front slope), rear range
  slopeZ(FX1-0.5, 12, HW, RISE, 6.4, ZW-0.3); slopeZ(FX1-0.5, 12, HW, RISE, -ZW+0.3, -6.4);
  slopeZ(FX0+0.5, 12, HW, RISE, -ZW+0.3, ZW-0.3);
  slopeZ(RX0+0.5, -12.25, HW, RISE, -ZW+0.3, ZW-0.3);
  slopeZ(RX1-0.5, -12.25, HW, RISE, -ZW+0.3, ZW-0.3);
  // central hall roof (ridge along X), runs into both range roofs
  frustum([[-8,-9.3],[8,-9.3],[8,9.3],[-8,9.3]], [[-8,0],[8,0],[8,0],[-8,0]], 14, 19.4, slate);
  BX(16, 0.28, 0.34, slateD, 0, 19.25, 0, K.root, 0.02);
  slopeX(9.2, 0, 14, 5.4, -5.2, 5.2); slopeX(-9.2, 0, 14, 5.4, -5.2, 5.2);
  for(const s of [-1, 1]){
    BX(10.5, 0.3, 0.5, limeD, 0, 13.75, s*9.05, K.root, 0.02);       // eave cornice
    BX(10.4, 0.12, 6, lead, 0, 6.5, s*12, K.root, 0.01);              // cloister leads
  }
  // fleche on the central hall
  {
    CY(1.0, 1.15, 2.4, 8, lead, 0, 18.4, 0);
    CY(1.1, 1.1, 0.16, 8, lime, 0, 20.8, 0);
    CY(0.9, 0.9, 1.8, 8, copper, 0, 20.96, 0);
    for(let k=0;k<8;k++){ const a = PI/8 + k*PI/4; const s = BX(0.36, 1.2, 0.08, dark, 0.86*Math.sin(a)*Math.cos(PI/8), 21.2, 0.86*Math.cos(a)*Math.cos(PI/8)); s.rotation.y = a; }
    CY(1.05, 1.05, 0.14, 8, lime, 0, 22.76, 0);
    CY(0, 1.0, 4.2, 8, copper, 0, 22.9, 0);
    CY(0.05, 0.05, 1.2, 6, iron, 0, 26.9, 0);
  }

  // ---- parapets with battlements along the eaves ----
  crenel(FX1, 6.25, FX1, 12.4, HW, 1, 0); crenel(FX1, -12.4, FX1, -6.25, HW, 1, 0);
  crenel(FX0, 3.4, FX0, ZW, HW, -1, 0); crenel(FX0, -ZW, FX0, -3.4, HW, -1, 0);
  crenel(RX1, 3.4, RX1, ZW, HW, 1, 0); crenel(RX1, -ZW, RX1, -3.4, HW, 1, 0);
  crenel(RX0, 3.3, RX0, 12.4, HW, -1, 0); crenel(RX0, -12.4, RX0, -3.3, HW, -1, 0);
  for(const s of [-1, 1]){ crenel(-5, s*ZW, 5, s*ZW, 6.5, 0, s); crenel(-5, s*9, 5, s*9, 6.5, 0, -s, 0.4); }

  // ======================= CORNER TURRETS =======================
  for(const [x,sx] of [[18.2,1],[-18.7,-1]]) for(const sz of [-1, 1]){
    turret(x, sz*14.2, 1.8, P0, 22.6, sx, sz, 3.4, [5.4, 11.9, 16.85], [3.0, 8.6, 14.6, 19.8]);
  }

  // ======================= FACADES =======================
  // front (+X), each side of the tower
  {
    const p = F(FX1, 0, PI/2);       // u = -z
    for(const s of [-1, 1]){
      bay(p, s*7.1); bay(p, s*10.3);
      buttress(p, s*8.7, HW);
      for(const u of [7.1, 10.3]) BX(2.2, 0.5, 0.08, team, s*u, 16.1, 0.03, p, 0.01);
    }
  }
  // rear (-X) with a gabled centre pavilion
  {
    const p = F(RX0, 0, -PI/2);      // u = +z
    for(const s of [-1, 1]){
      for(const u of [4.8, 7.8, 10.8]){ bay(p, s*u); BX(2.2, 0.5, 0.08, team, s*u, 16.1, 0.03, p, 0.01); }
      for(const u of [6.3, 9.3]) buttress(p, s*u, HW);
    }
    // pavilion
    const PX0 = RX0 - 0.9;
    BX(0.9, HW-P0, 6.4, granite, RX0-0.45, P0, 0, K.root, 0.05);
    BX(1.2, 1.3, 6.7, graniteD, RX0-0.45, P0, 0, K.root, 0.03);
    for(const y of [5.4, 11.9]) BX(1.0, 0.22, 6.6, lime, RX0-0.45, y, 0, K.root, 0.02);
    frustum([[PX0+0.2,-3.4],[-13,-3.4],[-13,3.4],[PX0+0.2,3.4]], [[PX0+0.2,0],[-13,0],[-13,0],[PX0+0.2,0]], HW, HW+5, slate);
    slopeX(3.4, 0, HW, 5, PX0+0.3, -15.5); slopeX(-3.4, 0, HW, 5, PX0+0.3, -15.5);
    frustum([[PX0,-3.2],[PX0+0.5,-3.2],[PX0+0.5,3.2],[PX0,3.2]], [[PX0,0],[PX0+0.5,0],[PX0+0.5,0],[PX0,0]], HW, HW+5.6, granite);
    beam([PX0+0.25, HW+0.2, -3.1], [PX0+0.25, HW+5.7, 0], 0.55, lime);
    beam([PX0+0.25, HW+0.2, 3.1], [PX0+0.25, HW+5.7, 0], 0.55, lime);
    crockets([PX0+0.25, HW+0.2, -3.1], [PX0+0.25, HW+5.7, 0], 3); crockets([PX0+0.25, HW+0.2, 3.1], [PX0+0.25, HW+5.7, 0], 3);
    const c = CY(0, 0.55, 1.6, 4, limeD, PX0+0.25, HW+5.9, 0); c.rotation.y = PI/4;
    BX(0.9, 0.7, 0.9, granite, PX0+0.25, HW+5.2, 0, K.root, 0.03);
    const q = F(PX0, 0, -PI/2);
    // rear door
    RING(3.4, 4.9, 2.6, 4.4, 0.35, lime, 0, P0, q);
    AR(2.6, 4.4, 0.22, wood, 0, P0, q);
    BX(0.06, 4.0, 0.14, iron, 0, P0, 0.2, q, 0.01);
    for(const y of [1.8, 3.3]) BX(2.4, 0.1, 0.14, iron, 0, y, 0.2, q, 0.01);
    gwin(q, 0, 7.0, 2.6, 7.4, 4);
    gwin(q, 0, HW+0.6, 1.0, 2.8, 1, false);
    BX(4.6, 0.6, 0.08, team, 0, 15.6, 0.03, q, 0.01);
    for(const s of [-1, 1]) buttress(q, s*3.35, HW+0.4, true, 0.75, 0.6);
  }
  // sides (±Z): front-range gable, cloister arcade, rear-range gable
  for(const sz of [-1, 1]){
    const p = F(0, sz*ZW, sz > 0 ? 0 : PI), sg = sz;     // u = sg*x
    for(const x of [7, 10, 13, -7, -10, -13]){ bay(p, sg*x); BX(2.2, 0.5, 0.08, team, sg*x, 16.1, 0.03, p, 0.01); }
    for(const x of [8.5, 11.5, 14.5, -8.5, -11.5, -14.5]) buttress(p, sg*x, HW);
    // gable windows
    for(const x of [12, -12.25]){ const g = F(x, sz*(ZW), sz > 0 ? 0 : PI); gwin(g, 0, HW+0.9, 1.8, 4.2, 2); }
    // cloister: blind pointed arcade with glazing
    for(const x of [-3.75, -1.25, 1.25, 3.75]){
      gwin(p, sg*x, 1.6, 1.5, 3.9, 2);
    }
    for(const x of [-2.5, 0, 2.5]) buttress(p, sg*x, 6.5, false, 0.6, 0.6);
    // central hall clerestory above the cloister
    const q = F(0, sz*9, sz > 0 ? 0 : PI);
    for(const x of [-3, 0, 3]) gwin(q, sg*x, 8.2, 1.4, 4.4, 2);
    for(const x of [-1.5, 1.5]) BX(0.6, 7.0, 0.45, granite, sg*x, 6.6, 0.22, q, 0.03);
    BX(9.6, 0.45, 0.08, team, 0, 13.0, 0.03, q, 0.01);
  }
  // inner faces of the ranges above the cloisters (seen over the cloister roofs)
  for(const [x, ry] of [[FX0, -PI/2], [RX1, PI/2]]) for(const sz of [-1, 1]){
    const p = F(x, sz*12, ry);
    for(const dz of [-1.6, 1.6]) { gwin(p, dz, 8.6, 1.2, 3.6, 2); gwin(p, dz, 12.6, 0.8, 2.8, 1); }
  }

  // ======================= CENTRAL TOWER =======================
  const TX0 = 10, TX1 = 20, TZ = 5, TXm = 15;
  BX(TX1-TX0, TT-P0, 2*TZ, granite, TXm, P0, 0, K.root, 0.05);
  BX(TX1-TX0+0.3, 1.5, 2*TZ+0.3, graniteD, TXm, P0, 0, K.root, 0.03);
  for(const y of [5.4, 9.6, 20.4, 25.4, 32.4]) BX(TX1-TX0+0.24, 0.24, 2*TZ+0.24, lime, TXm, y, 0, K.root, 0.02);
  BX(TX1-TX0+0.6, 0.6, 2*TZ+0.6, limeD, TXm, TT-0.6, 0, K.root, 0.03);
  crenel(TX0+1.2, TZ, TX1-1.2, TZ, TT, 0, 1, 0.6); crenel(TX0+1.2, -TZ, TX1-1.2, -TZ, TT, 0, -1, 0.6);
  crenel(TX1, -TZ+1.2, TX1, TZ-1.2, TT, 1, 0, 0.6); crenel(TX0, -TZ+1.2, TX0, TZ-1.2, TT, -1, 0, 0.6);
  // tower roof: lead flat with hatch and a flagpole flying a team banner
  BX(8.6, 0.12, 8.6, lead, TXm, TT, 0, K.root, 0.01);
  BX(1.4, 0.8, 1.2, lead, TXm-2.5, TT+0.12, -2.5, K.root, 0.04);
  CY(0.45, 0.55, 0.6, 8, granite, TXm, TT+0.12, 0);
  CY(0.09, 0.12, 8.5, 8, white, TXm, TT+0.72, 0);
  CY(0.18, 0.18, 0.25, 8, mats.brass, TXm, TT+9.2, 0);
  BX(0.05, 1.7, 2.8, team, TXm, TT+7.1, 1.48, K.root, 0.01);
  // corner turrets of the tower
  for(const x of [TX0, TX1]) for(const sz of [-1, 1]){
    turret(x, sz*TZ, 1.3, P0, TT+2.6, x > TXm ? 1 : -1, sz, 0, [5.4, 9.6, 20.4, 25.4, 32.4], x > TXm ? [4, 14, 22.6, 29.2, 35.4] : [23, 29.2, 35.4]);
    // tall crocketed pinnacle on each tower turret
    const y = TT+2.6+0.75;
    CY(0.75, 0.85, 1.6, 8, granite, x, y, sz*TZ);
    CY(0.85, 0.85, 0.14, 8, lime, x, y+1.6, sz*TZ);
    CY(0, 0.75, 3.6, 8, limeD, x, y+1.74, sz*TZ);
    for(let k=0;k<4;k++){ const a = k*PI/2 + PI/4; for(const h of [0.9, 2.0]){ const rr = 0.75*(1-h/3.6)+0.08; BX(0.22, 0.22, 0.22, lime, x + Math.sin(a)*rr, y+1.74+h, sz*TZ + Math.cos(a)*rr, K.root, 0.02); } }
    CY(0.05, 0.05, 0.7, 6, iron, x, y+5.2, sz*TZ);
  }
  // belfry, clocks and bands on all four tower faces
  const tfaces = [[TX1, 0, PI/2, 'front'], [TX0, 0, -PI/2, 'back'], [TXm, TZ, 0, 'side'], [TXm, -TZ, PI, 'side']];
  for(const [fx, fz, ry, kind] of tfaces){
    const p = F(fx, fz, ry);
    // belfry: twin tall louvred lancets
    for(const u of [-1.5, 1.5]){
      RING(1.9, 5.6, 1.3, 5.3, 0.25, lime, u, 26.3, p);
      AR(1.3, 5.2, 0.06, dark, u, 26.4, p);
      for(let i=0;i<7;i++) BX(1.3, 0.1, 0.16, limeD, u, 26.8 + i*0.48, 0.05, p, 0.01);
      BX(1.9, 0.18, 0.4, lime, u, 26.12, 0.12, p, 0.02);
    }
    BX(0.6, 5.0, 0.35, granite, 0, 26.3, 0.15, p, 0.03);
    RING(5.3, 6.8, 4.9, 6.4, 0.3, limeD, 0, 26.1, p);
    // team band below the battlements
    BX(6.6, 0.75, 0.08, team, 0, 33.4, 0.03, p, 0.01);
    for(const u of [-3.6, 3.6]) BX(0.4, 0.75, 0.1, lime, u, 33.4, 0.03, p, 0.01);
    if(kind !== 'side'){
      // clock
      const ck = add(cyl(1.3, 1.3, 0.2, 24), lime, 0, 22.9, 0.1, p); ck.rotation.x = PI/2;
      const cf = add(cyl(1.08, 1.08, 0.1, 24), white, 0, 22.9, 0.24, p); cf.rotation.x = PI/2;
      for(let k=0;k<12;k++){ const a = k*PI/6; const t = BX(0.08, 0.22, 0.04, iron, Math.sin(a)*0.88, 22.9 + Math.cos(a)*0.88 - 0.11, 0.3, p, 0.005); t.rotation.z = -a; }
      const hh = BX(0.1, 0.6, 0.05, iron, 0.18, 22.9, 0.33, p, 0.005); hh.rotation.z = -0.6;
      BX(0.08, 0.85, 0.05, iron, 0, 22.9, 0.33, p, 0.005);
      CY(0.08, 0.08, 0.06, 8, iron, 0, 22.88, 0.33, p).rotation.x = PI/2;
    } else {
      gwin(p, 0, 21.5, 1.4, 3.2, 2);
      gwin(p, -2.6, 13.4, 1.0, 3.4, 1); gwin(p, 2.6, 13.4, 1.0, 3.4, 1);
    }
    if(kind === 'back') { gwin(p, 0, 18.3, 1.2, 2.2, 1); }
  }
  // tower front: great door, traceried window, statue-less niches
  {
    const p = F(TX1, 0, PI/2);
    RING(6.2, 8.9, 5.2, 8.2, 0.6, lime, 0, P0, p);
    RING(5.2, 8.2, 4.4, 7.6, 0.45, limeD, 0, P0, p);
    RING(4.4, 7.6, 3.6, 7.0, 0.3, lime, 0, P0, p);
    AR(3.6, 7.0, 0.24, wood, 0, P0, p);
    BX(0.08, 6.0, 0.2, dark, 0, P0, 0.18, p, 0.005);
    for(const y of [2.0, 3.6, 5.2]) BX(3.4, 0.12, 0.2, iron, 0, y, 0.18, p, 0.01);
    for(const u of [-1.2, -0.5, 0.5, 1.2]) for(const y of [1.3, 2.8, 4.4]) CY(0.06, 0.06, 0.08, 6, iron, u, y, 0.27, p).rotation.x = PI/2;
    // gablet over the door
    frustum([[-3.4,0],[3.4,0],[3.4,0.7],[-3.4,0.7]], [[0,0],[0,0],[0,0.7],[0,0.7]], 9.5, 12.6, granite, p);
    BX(7.0, 0.25, 0.9, lime, 0, 9.35, 0.35, p, 0.02);
    // door lanterns on brackets
    for(const s of [-1, 1]){
      BX(0.12, 0.12, 0.7, iron, s*3.6, 4.6, 0.35, p, 0.01);
      BX(0.42, 0.6, 0.42, dark, s*3.6, 4.0, 0.75, p, 0.03);
      BX(0.3, 0.42, 0.3, lamp, s*3.6, 4.08, 0.75, p, 0.01);
      CY(0, 0.32, 0.3, 4, dark, s*3.6, 4.6, 0.75, p).rotation.y = PI/4;
      // niches flanking the door
      RING(1.1, 2.8, 0.7, 2.5, 0.2, lime, s*3.9, 6.2, p);
      AR(0.7, 2.5, 0.05, graniteD, s*3.9, 6.2, p);
      BX(1.2, 0.18, 0.4, lime, s*3.9, 6.02, 0.15, p, 0.02);
    }
    // great window
    gwin(p, 0, 13.0, 3.8, 6.8, 4);
    for(const u of [-0.95, 0.95]) add(new THREE.TorusGeometry(0.42, 0.06, 4, 10), lime, u, 13.0+6.8*0.66, 0.1, p);
    // team panels flanking the great window
    for(const s of [-1, 1]) BX(0.7, 5.0, 0.08, team, s*3.2, 13.6, 0.03, p, 0.01);
  }

  // ======================= STONE COURSING =======================
  courses(F(FX1+0.02, 0, PI/2), 6.25, 12.4, 2.4, 16.4); courses(F(FX1+0.02, 0, PI/2), -12.4, -6.25, 2.4, 16.4);
  courses(F(RX0-0.02, 0, -PI/2), 3.2, 12.4, 2.4, 16.4); courses(F(RX0-0.02, 0, -PI/2), -12.4, -3.2, 2.4, 16.4);
  for(const sz of [-1, 1]){
    const p = F(0, sz*(ZW+0.02), sz > 0 ? 0 : PI);
    courses(p, sz > 0 ? 5 : -16.4, sz > 0 ? 16.4 : -5, 2.4, 16.4);
    courses(p, sz > 0 ? -16.9 : 5, sz > 0 ? -5 : 16.9, 2.4, 16.4);
  }
  courses(F(TX1+0.02, 0, PI/2), -3.7, 3.7, 2.4, 36.2);
  courses(F(TX0-0.02, 0, -PI/2), -3.7, 3.7, 24.6, 36.2);
  for(const sz of [-1, 1]) courses(F(TXm, sz*(TZ+0.02), sz > 0 ? 0 : PI), -3.7, 3.7, 22.4, 36.2);

  // ======================= ROOF DETAILS =======================
  // gabled dormers: dir = +1 faces +X, -1 faces -X
  function dormer(xf, z, dir, eaveX, ridgeX){
    const yAt = x => HW + RISE*(x - eaveX)/(ridgeX - eaveX);
    const xb = xf - dir*2.4, yb = yAt(xf) - 0.2, h = 2.6;
    BX(2.4, h + 1.0, 1.8, granite, (xf+xb)/2, yb - 1.0 + 0.2, z, K.root, 0.03);
    const xa = Math.min(xf, xb) - 0.2, xc = Math.max(xf, xb) + 0.2;
    frustum([[xa,z-1.15],[xc,z-1.15],[xc,z+1.15],[xa,z+1.15]], [[xa,z],[xc,z],[xc,z],[xa,z]], yb+h, yb+h+1.3, slate);
    const p = F(xf, z, dir > 0 ? PI/2 : -PI/2);
    gwin(p, 0, yb+0.5, 0.8, 1.7, 1, false);
    frustum([[-0.95,0],[0.95,0],[0.95,0.25],[-0.95,0.25]], [[0,0],[0,0],[0,0.25],[0,0.25]], yb+h, yb+h+1.4, lime, p);
    CY(0.05, 0.05, 0.6, 6, iron, 0, yb+h+1.35, 0.12, p);
  }
  for(const z of [8.6, 11.8, -8.6, -11.8]) dormer(16.9, z, 1, FX1-0.5, 12);
  for(const z of [11.8, -11.8]) dormer(7.2, z, -1, FX0+0.5, 12);
  for(const z of [5.2, 8.2, 11.2, -5.2, -8.2, -11.2]) dormer(-17.6, z, -1, RX0+0.5, -12.25);
  // chimney stacks rising through the ridges near the gables
  for(const [x] of [[12],[-12.25]]) for(const sz of [-1, 1]){
    const z = sz*12.6;
    BX(1.2, 5.2, 2.0, granite, x+1.3, HW+3.6, z, K.root, 0.04);
    BX(1.45, 0.22, 2.25, lime, x+1.3, HW+8.8, z, K.root, 0.02);
    BX(1.3, 0.2, 2.1, granite, x+1.3, HW+7.0, z, K.root, 0.02);
    for(const dz of [-0.55, 0, 0.55]){ CY(0.17, 0.2, 0.7, 8, paint(0x8a5a40), x+1.3, HW+9.02, z+dz); }
  }
  // rainwater spouts / gargoyles at the corners of the parapets
  for(const [x, z, dx] of [[FX1, 6.6, 1],[FX1, -6.6, 1],[RX0, 3.6, -1],[RX0, -3.6, -1],[RX0, 12.0, -1],[RX0, -12.0, -1]]){
    beam([x - dx*0.1, HW-0.1, z], [x + dx*0.9, HW-0.35, z], 0.3, limeD);
  }
}});
