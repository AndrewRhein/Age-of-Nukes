registerVehicle({ id:'outpost', name:'Watch post', nation:'United States', role:'Cheap forward observation post', build(K){
  const {THREE, add, box, cyl, group, paint, camo, M, mats} = K;
  const PI = Math.PI;
  let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const dirt    = paint(0x7a6a4e);
  const fabric  = paint(0xab9771);
  const wire    = M(0x4c4f49, {roughness:0.6});
  const bagMats = [paint(0x9e8c64), paint(0x8f7e59), paint(0xa79876), paint(0x948662), paint(0x6f6c48)];
  const timber  = paint(0x7b5d3d);
  const timberD = paint(0x5f4831);
  const ply     = paint(0xb39263);
  const plyD    = paint(0x9c7d52);
  const tin     = M(0x7d817a, {roughness:0.55});
  const tinD    = M(0x63675f, {roughness:0.6});
  const conc    = paint(0x9b9a92);
  const net     = camo(['#4d5632', '#38401f', '#6a6640'], {scale:2.5, seed:5, side:THREE.DoubleSide});
  const rope    = M(0x3d3a2c);
  const team    = mats.team;
  const gunM    = M(0x23241f, {roughness:0.6});
  const odM     = paint(0x4f5531);

  const Y0 = 0.15;            // top of ground pad
  const WALL_IN = 6.65, WALL_OUT = 7.75, WALL_C = 7.2;
  const HES_T = 1.42, HES_N = 2, HES_H = HES_T*HES_N;   // two stacked HESCO courses
  const BAG_H = 0.165, STEP = 0.155;

  // ---------- ground pad ----------
  add(box(16, Y0, 16, 0.03), dirt, 0, Y0/2, 0);

  // ---------- sandbag geometry (chamfered pillow, length along X) ----------
  const bagCache = {};
  function bagGeo(L, H, W){
    const key = [L,H,W].map(v => v.toFixed(3)).join('_');
    if(bagCache[key]) return bagCache[key];
    const b = H*0.28, hw = L/2 - b, hh = H/2 - b, c = Math.min(hh*0.9, hw*0.3);
    const s = new THREE.Shape();
    s.moveTo(-hw+c, -hh); s.lineTo(hw-c, -hh); s.lineTo(hw, -hh+c); s.lineTo(hw, hh-c);
    s.lineTo(hw-c, hh); s.lineTo(-hw+c, hh); s.lineTo(-hw, hh-c); s.lineTo(-hw, -hh+c);
    const g = new THREE.ExtrudeGeometry(s, {depth:Math.max(0.01, W-2*b), bevelEnabled:true, bevelThickness:b, bevelSize:b, bevelSegments:1});
    g.translate(0, 0, -Math.max(0.01, W-2*b)/2);
    return bagCache[key] = g;
  }
  function bag(L, W, x, y, z, alongZ, parent){
    const m = add(bagGeo(L, BAG_H, W), bagMats[Math.floor(rnd()*bagMats.length)], x, y, z, parent);
    m.rotation.y = (alongZ ? PI/2 : 0) + (rnd()-0.5)*0.06;
    return m;
  }
  // sandbag wall over the rectangle [x0,x1]x[z0,z1]; bags laid as headers across the thin side,
  // running bond along the long side. skip(course, alongPos) -> true leaves a bag out.
  function sbWall(x0, x1, z0, z1, yb, courses, opt={}){
    const parent = opt.parent || K.root;
    const thinX = (x1-x0) <= (z1-z0);
    const tA = thinX ? [x0,x1] : [z0,z1], lA = thinX ? [z0,z1] : [x0,x1];
    const across = opt.across || Math.max(1, Math.round((tA[1]-tA[0])/0.55));
    const Lb = (tA[1]-tA[0])/across;
    const n = Math.max(1, Math.round((lA[1]-lA[0])/(opt.w || 0.36))), Wb = (lA[1]-lA[0])/n;
    for(let c=0;c<courses;c++){
      const y = yb + BAG_H/2 + c*STEP;
      const slots = [];
      if(c%2===0 || n<2){ for(let i=0;i<n;i++) slots.push([lA[0]+Wb*(i+0.5), Wb]); }
      else {
        slots.push([lA[0]+Wb/4, Wb/2]);
        for(let i=0;i<n-1;i++) slots.push([lA[0]+Wb*(i+1), Wb]);
        slots.push([lA[1]-Wb/4, Wb/2]);
      }
      for(const [p, w] of slots){
        if(opt.skip && opt.skip(c, p)) continue;
        for(let a=0;a<across;a++){
          const t = tA[0] + Lb*(a+0.5);
          // bag length runs across the thin side
          if(thinX) bag(Lb*1.01, w*0.97, t, y, p, false, parent);
          else      bag(Lb*1.01, w*0.97, p, y, t, true, parent);
        }
      }
    }
    return yb + BAG_H + (courses-1)*STEP;
  }

  // ---------- perimeter walls: built in a local frame per side (wall runs along local Z at x = +7.2) ----------
  const sides = [
    {rot:0,     segs:[[-7.75,0,'H'],[0,1.2,'S'],[3.4,4.6,'S'],[4.6,7.75,'H']], front:true},
    {rot:PI,    segs:[[-7.75,7.75,'H']]},
    {rot:PI/2,  segs:[[-6.65,6.65,'H']]},
    {rot:-PI/2, segs:[[-6.65,6.65,'H']]},
  ];
  const TOP = Y0 + HES_H + 2*STEP + BAG_H;    // top of the three sandbag courses on the HESCO
  for(const sd of sides){
    const G = group(0,0,0); G.rotation.y = sd.rot;
    for(const [z0, z1, type] of sd.segs){
      if(type === 'H'){
        const n = Math.max(1, Math.round((z1-z0)/1.1)), cw = (z1-z0)/n;
        for(let i=0;i<n;i++){
          const zc = z0 + cw*(i+0.5);
          for(let t=0;t<HES_N;t++){
            const yb = Y0 + t*HES_T;
            add(box(WALL_OUT-WALL_IN, HES_T-0.02, cw-0.04, 0.03), fabric, WALL_C, yb+HES_T/2, zc, G);
            // welded mesh: verticals (heavier coil joints at cell corners) and horizontal wires, both faces
            for(const fx of [WALL_OUT+0.018, WALL_IN-0.018]){
              add(box(0.04, HES_T, 0.05, 0.01), wire, fx, yb+HES_T/2, z0 + cw*i, G);
              add(box(0.03, HES_T, 0.03, 0.01), wire, fx, yb+HES_T/2, zc, G);
              for(const hy of [0.08, 0.71, 1.34]) add(box(0.03, 0.03, cw, 0.008), wire, fx, yb+hy, zc, G);
              if(i===n-1) add(box(0.04, HES_T, 0.05, 0.01), wire, fx, yb+HES_T/2, z1, G);
            }
          }
          // team-colour band on both faces of the upper course, one panel per cell
          for(const s of [1,-1]) add(box(0.02, 0.4, cw-0.12, 0.005), team, WALL_C + s*(WALL_OUT-WALL_C+0.008), Y0+HES_T+0.72, zc, G);
        }
        // mesh and team panel on an exposed end face at a corner of the lot
        for(const ze of [z0, z1]){
          if(Math.abs(Math.abs(ze) - WALL_OUT) > 0.01) continue;
          const fz = ze + Math.sign(ze)*0.018;
          for(let t=0;t<HES_N;t++){
            const yb = Y0 + t*HES_T;
            for(const vx of [WALL_IN+0.02, WALL_C, WALL_OUT-0.02]) add(box(0.04, HES_T, 0.04, 0.01), wire, vx, yb+HES_T/2, fz, G);
            for(const hy of [0.08, 0.71, 1.34]) add(box(WALL_OUT-WALL_IN, 0.03, 0.03, 0.008), wire, WALL_C, yb+hy, fz, G);
          }
          add(box(WALL_OUT-WALL_IN-0.14, 0.4, 0.02, 0.005), team, WALL_C, Y0+HES_T+0.72, ze + Math.sign(ze)*0.008, G);
        }
        // three courses of sandbags on top
        sbWall(WALL_IN, WALL_OUT, z0, z1, Y0+HES_H, 3, {parent:G});
        // concertina wire along the top on steel pickets
        const nc = Math.floor((z1-z0-0.3)/0.4);
        for(let i=0;i<=nc;i++){
          const tz = z0 + 0.15 + i*(z1-z0-0.3)/nc;
          const t = add(new THREE.TorusGeometry(0.36, 0.022, 3, 14), wire, WALL_C, TOP+0.33, tz, G);
          t.rotation.x = (i%2 ? 0.16 : -0.16);
        }
        const np = Math.max(1, Math.round((z1-z0)/3));
        for(let i=0;i<=np;i++){
          const pz = z0 + 0.2 + i*(z1-z0-0.4)/np;
          add(box(0.05, 0.85, 0.05, 0.01), wire, WALL_C, TOP+0.38, pz, G);
        }
      } else {
        // sandbag pier, full wall height (gate cheeks)
        sbWall(WALL_IN, WALL_OUT, z0, z1, Y0, 21, {parent:G});
      }
    }
  }

  // ---------- dog-leg entrance: baffle wall inside the gap, with a return to the front wall ----------
  sbWall(4.5, 5.5, 0.6, 4.6, Y0, 19);
  sbWall(4.5, WALL_IN, 4.6, 5.6, Y0, 19);
  // gate sign board on the right gate cheek (team colour with a pale stripe)
  add(box(0.04, 0.7, 1.0, 0.01), ply, WALL_OUT+0.05, 1.55, 4.0);
  add(box(0.03, 0.52, 0.82, 0.01), team, WALL_OUT+0.08, 1.55, 4.0);
  add(box(0.02, 0.1, 0.82, 0.005), mats.lamp, WALL_OUT+0.1, 1.55, 4.0);

  // ---------- observation tower ----------
  const LEG = 4.0, DECK = 4.7;
  const DY = 3.8;                      // deck raised from ~7.2 m to ~11 m (height rule)
  const DK_B = 6.6+DY, DK_J = 6.95+DY, DECK_Y = 7.21+DY;
  const roofY = x => 9.75 + DY + 0.06*x;    // underside of rafters
  const SL = Math.atan(0.06);

  // footings and legs
  const corners = [[LEG,LEG],[LEG,-LEG],[-LEG,LEG],[-LEG,-LEG]];
  const mids = [[LEG,0],[-LEG,0],[0,LEG],[0,-LEG]];
  for(const [x,z] of [...corners, ...mids]){
    add(box(0.95, 0.3, 0.95, 0.04), conc, x, Y0+0.15, z);
    for(const [dx,dz] of [[0.23,0],[-0.23,0],[0,0.23],[0,-0.23]])
      add(box(dx?0.03:0.3, 0.45, dz?0.03:0.3, 0.008), mats.steel, x+dx, Y0+0.3+0.22, z+dz);
  }
  for(const [x,z] of corners){
    const top = roofY(x) - 0.3;
    add(box(0.46, top-(Y0+0.3), 0.46, 0.04), timber, x, (top+Y0+0.3)/2, z);
  }
  for(const [x,z] of mids) add(box(0.42, DK_B-(Y0+0.3), 0.42, 0.04), timber, x, (DK_B+Y0+0.3)/2, z);

  // girts and X-bracing on the four faces
  const tiers = [[0.9, 4.1], [4.1, 7.25], [7.25, 10.25]];   // three bays of X-bracing
  for(let f=0; f<4; f++){
    // face frame: along a, at fixed b (outer)
    const alongX = f < 2, sgn = f%2 ? -1 : 1;
    for(const [ya, yb] of tiers){
      for(const [a0, a1] of [[-LEG,0],[0,LEG]]){
        const am = (a0+a1)/2, len = a1-a0, h = yb-ya;
        const off = sgn*(LEG+0.27);
        // girt at the bottom of each tier
        const gx = alongX ? am : off, gz = alongX ? off : am;
        add(box(alongX?len:0.12, 0.24, alongX?0.12:len, 0.02), timberD, gx, ya, gz);
        // two diagonals
        const ang = Math.atan2(h, len), dl = Math.hypot(len, h) - 0.3;
        for(const s of [1,-1]){
          const d = add(box(dl, 0.2, 0.07, 0.02), timber, alongX?am:off+sgn*0.02, (ya+yb)/2, alongX?off+sgn*0.02:am);
          if(alongX){ d.rotation.z = s*ang; }
          else { d.rotation.y = PI/2; d.rotation.x = 0; d.rotation.z = s*ang; }
          // bolt heads at both ends
          for(const e of [-1,1]){
            const t = e*(dl/2-0.12);
            const bx = alongX ? am + t*Math.cos(ang) : off+sgn*0.06, bz = alongX ? off+sgn*0.06 : am + t*Math.cos(ang);
            const bb = add(cyl(0.05,0.05,0.05,6), mats.steel, bx, (ya+yb)/2 + s*t*Math.sin(ang), bz);
            if(alongX) bb.rotation.x = PI/2; else bb.rotation.z = PI/2;
          }
        }
        // bolt plate at the crossing
        const pp = add(box(alongX?0.24:0.03, 0.24, alongX?0.03:0.24, 0.01), mats.steel, alongX?am:off+sgn*0.07, (ya+yb)/2, alongX?off+sgn*0.07:am);
      }
    }
  }

  // bearers (along X), knee braces, joists (along Z)
  for(const z of [-LEG, 0, LEG]) add(box(2*DECK, DK_J-DK_B, 0.32, 0.03), timberD, 0, (DK_B+DK_J)/2, z);
  for(let i=0;i<16;i++){
    const x = -DECK+0.15 + i*(2*DECK-0.3)/15;
    add(box(0.11, DECK_Y-0.04-DK_J, 2*DECK, 0.02), timber, x, (DK_J+DECK_Y-0.04)/2, 0);
  }
  // knee braces from legs out to the deck edge
  for(const [x,z] of [...corners, ...mids]){
    for(const [dx,dz] of [[Math.sign(x),0],[0,Math.sign(z)]]){
      if(!dx && !dz) continue;
      if((dx && !x) || (dz && !z)) continue;
      const kb = add(box(0.95, 0.16, 0.14, 0.02), timber, x+dx*0.42, DK_B-0.36, z+dz*0.42);
      if(dx) kb.rotation.z = dx*PI/4; else { kb.rotation.y = PI/2; kb.rotation.z = dz*PI/4; }
    }
  }
  // deck: plywood sheets with seams
  for(let i=0;i<4;i++) for(let j=0;j<4;j++){
    const s = 2*DECK/4;
    add(box(s-0.03, 0.045, s-0.03, 0.01), (i+j)%2 ? ply : plyD, -DECK+s*(i+0.5), DECK_Y-0.022, -DECK+s*(j+0.5));
  }
  // fascia boards round the deck edge, team colour in panels between timber battens
  for(let f=0; f<4; f++){
    const alongX = f<2, sgn = f%2 ? -1 : 1, off = sgn*(DECK+0.03);
    for(let k=0;k<4;k++){
      const a = -DECK + (2*DECK/4)*(k+0.5);
      add(box(alongX?2*DECK/4-0.14:0.05, 0.5, alongX?0.05:2*DECK/4-0.14, 0.01), team, alongX?a:off, DK_B+0.29, alongX?off:a);
    }
    for(let k=0;k<=4;k++){
      const a = -DECK + (2*DECK/4)*k;
      add(box(alongX?0.14:0.08, 0.62, alongX?0.08:0.14, 0.015), timberD, alongX?a:off+sgn*0.02, DK_B+0.3, alongX?off+sgn*0.02:a);
    }
  }

  // sandbag parapet (single headers), with an MG notch at the front, firing slits on the sides, ladder gap at the back
  const PW = 0.5;
  sbWall(DECK-PW, DECK, -DECK, DECK, DECK_Y, 7, {across:1, w:0.34, skip:(c,p) => c>=4 && Math.abs(p)<0.5});
  sbWall(-DECK, -DECK+PW, -DECK, DECK, DECK_Y, 7, {across:1, w:0.34, skip:(c,p) => Math.abs(p)<0.62});
  sbWall(-DECK+PW, DECK-PW, DECK-PW, DECK, DECK_Y, 7, {across:1, w:0.34, skip:(c,p) => c>=5 && Math.abs(p-1.0)<0.4});
  sbWall(-DECK+PW, DECK-PW, -DECK, -DECK+PW, DECK_Y, 7, {across:1, w:0.34, skip:(c,p) => c>=5 && Math.abs(p-1.0)<0.4});
  const PAR_TOP = DECK_Y + BAG_H + 6*STEP;

  // roof posts above the deck (back pair flanks the ladder hatch, one each side)
  const posts = [[-LEG, 0.95], [-LEG, -0.95], [0, LEG], [0, -LEG]];
  for(const [x,z] of posts){
    const top = Math.abs(z) > 3 ? roofY(x) - 0.3 : roofY(x) - 0.3;
    add(box(0.3, top-DECK_Y, 0.3, 0.03), timber, x, (top+DECK_Y)/2, z);
  }
  // header beams under the rafters
  for(const x of [LEG, -LEG]) add(box(0.3, 0.3, 2*LEG+0.42, 0.03), timberD, x, roofY(x)-0.15, 0);
  // roof (shed roof, rises to the front)
  const R = group(0, roofY(0), 0); R.rotation.z = SL;
  for(const z of [LEG, -LEG]) add(box(2*LEG+0.42, 0.3, 0.3, 0.03), timberD, 0, -0.15, z, R);
  const RX = 5.55, RZ = 5.55;
  for(let i=0;i<13;i++){
    const z = -RZ+0.15 + i*(2*RZ-0.3)/12;
    add(box(2*RX, 0.2, 0.1, 0.02), timber, 0, 0.1, z, R);
  }
  const nS = 11, sw = 2*RZ/nS;
  for(let i=0;i<nS;i++){
    const z = -RZ + sw*(i+0.5);
    const shm = i%4===2 ? tinD : tin;
    add(box(2*RX+0.1, 0.03, sw+0.04, 0.005), shm, 0, 0.215, z, R);
    for(let k=0;k<4;k++){
      const r = add(box(2*RX+0.1, 0.05, 0.05, 0.012), shm, 0, 0.24, z - sw/2 + sw*(k+0.5)/4, R);
    }
  }
  // fascia boards round the roof edge
  add(box(0.06, 0.26, 2*RZ+0.12, 0.01), timberD, RX+0.08, 0.12, 0, R);
  add(box(0.06, 0.26, 2*RZ+0.12, 0.01), timberD, -RX-0.08, 0.12, 0, R);
  add(box(2*RX+0.12, 0.26, 0.06, 0.01), timberD, 0, 0.12, RZ+0.06, R);
  add(box(2*RX+0.12, 0.26, 0.06, 0.01), timberD, 0, 0.12, -RZ-0.06, R);

  // ---------- helpers for the rest ----------
  const UP = new THREE.Vector3(0,1,0);
  function link(a, b, r, mat, seg=5, parent=K.root){
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = add(cyl(r, r, d.length(), seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  function sheet(nu, nv, fn, mat, parent=K.root){
    const pos = [], idx = [], uv = [];
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){ const p = fn(i/nu, j/nv); pos.push(...p); uv.push(p[0]*0.5+p[2]*0.3, p[1]*0.5+p[2]*0.3); }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){
      const a = j*(nu+1)+i, b = a+1, c = a+nu+1, d = c+1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return add(g, mat, 0, 0, 0, parent);
  }
  const wob = (a, b) => 0.5*Math.sin(a*2.3+b*1.1) + 0.3*Math.sin(a*5.1-b*3.7) + 0.2*Math.sin(a*9.3+b*7.9);

  // sandbags weighing down the roof sheets along the eaves
  for(let i=0;i<9;i++){
    const z = -RZ+0.7 + i*(2*RZ-1.4)/8;
    bag(0.56, 0.34, RX-0.4, 0.43, z + (rnd()-0.5)*0.2, false, R);
  }
  for(let i=0;i<5;i++){
    const x = 1.4 + i*0.8;
    bag(0.56, 0.34, x, 0.43, RZ-0.4, true, R);
    bag(0.56, 0.34, x+0.3, 0.43, -RZ+0.4, true, R);
  }

  // ---------- camouflage net: over the back of the roof, down the back (parted at the ladder) and the sides ----------
  const NX0 = -RX-0.2, NZ = RZ+0.2;
  sheet(16, 22, (u, v) => {
    const z = -(NZ+0.17) + 2*(NZ+0.17)*v;
    const xe = 0.6 + 0.6*Math.sin(z*1.3) + 0.3*Math.sin(z*3.1);
    const x = (NX0-0.17) + (xe - NX0 + 0.17)*u;
    const edge = Math.min(1, Math.min(u, 1-u, v, 1-v)*6);
    return [x, 0.37 + 0.08*wob(x, z)*edge - (1-edge)*0.03, z];
  }, net, R);
  const backX = x => x;   // world x of the drape top
  const nxw = NX0*Math.cos(SL), nyw = roofY(0) + NX0*Math.sin(SL) + 0.34;   // world position of the net's back edge
  for(const [za, zb] of [[-NZ-0.17, -0.95], [0.95, NZ+0.17]]){
    sheet(16, 8, (u, v) => {
      const z = za + (zb-za)*u;
      const bot = 7.75 + DY + 0.3*Math.sin(z*2.1) + 0.18*Math.sin(z*5.3);
      const y = nyw + (bot - nyw)*v;
      const x = nxw - 0.17 + Math.max(0, v-0.1)*0.5 - 0.1*Math.abs(Math.sin(z*2.4 + v*1.5))*Math.min(1, v*4) + 0.05*Math.sin(v*PI);
      return [x, y, z];
    }, net);
  }
  for(const sg of [1, -1]){
    sheet(22, 8, (u, v) => {
      const xr = NX0 - 0.17 + (1.07 - NX0)*u;              // along the roof (roof-local x)
      const xw = xr*Math.cos(SL), top = roofY(0) + xr*Math.sin(SL) + 0.34;
      const bot = 7.85 + DY + (9.5-7.85)*u*u + 0.22*Math.sin(xw*2.7) + 0.12*Math.sin(xw*6.1);
      const y = top + (bot - top)*v;
      const z = sg*(NZ + 0.17 - Math.max(0, v-0.1)*0.5 + 0.1*Math.abs(Math.sin(xw*2.4 + v*1.5))*Math.min(1, v*4) - 0.05*Math.sin(v*PI));
      return [xw, Math.min(y, top), z];
    }, net);
  }
  // tie-down ropes from the hanging net to the parapet corners and deck rim
  for(const sg of [1, -1]){
    for(const z of [2.6, 4.6]){
      const zz = sg*z, bot = 7.75 + DY + 0.3*Math.sin(zz*2.1) + 0.18*Math.sin(zz*5.3);
      link([nxw+0.25, bot+0.05, zz], [-DECK+0.05, PAR_TOP-0.05, sg*Math.min(z, DECK-0.1)], 0.018, rope);
    }
    for(const x of [-4.6, -2.8]){
      const bot = 7.85 + DY + (9.5-7.85)*Math.pow((x-NX0)/(0.9-NX0),2) + 0.22*Math.sin(x*2.7) + 0.12*Math.sin(x*6.1);
      link([x, bot+0.05, sg*(NZ-0.25)], [Math.max(x, -DECK+0.05), PAR_TOP-0.05, sg*(DECK-0.05)], 0.018, rope);
    }
  }

  // ---------- ladder up the back, through the parapet gap ----------
  {
    const footX = -5.95, ang = Math.atan2(1.2, DECK_Y - Y0), len = Math.hypot(1.2, DECK_Y - Y0) + 1.19;
    const nR = Math.floor((len - 0.45)/0.3) + 1;
    const Lg = group(footX, Y0, 0); Lg.rotation.z = -ang;
    for(const z of [-0.29, 0.29]){
      add(box(0.1, len, 0.08, 0.015), timber, 0, len/2, z, Lg);
      add(box(0.22, 0.08, 0.14, 0.015), timberD, 0.02, 0.04, z, Lg);   // foot block
    }
    for(let i=0;i<nR;i++) add(box(0.06, 0.05, 0.58, 0.01), timberD, 0, 0.3 + i*0.3, 0, Lg);
    // standoff brackets bolted to the deck fascia
    for(const z of [-0.29, 0.29]) add(box(0.22, 0.14, 0.1, 0.02), mats.steel, 0.1, (DK_B + 0.18 - Y0)/Math.cos(ang), z, Lg);
    // timber standoffs from the back-face girts to the ladder rails (steady the long ladder)
    for(const gyy of [4.1, 7.25]){
      const rx = footX + (gyy - Y0)*Math.tan(ang) + 0.04, gxx = -(LEG + 0.27) - 0.04;
      for(const z of [-0.29, 0.29]){
        add(box(gxx - rx, 0.14, 0.12, 0.02), timberD, (gxx + rx)/2, gyy, z);
        add(cyl(0.045, 0.045, 0.16, 6), mats.steel, rx + 0.02, gyy, z).rotation.x = PI/2;
      }
    }
    // grab rails on the hatch posts
    for(const z of [-0.8, 0.8]) add(box(0.06, 0.06, 0.32, 0.01), mats.steel, -LEG, DECK_Y+1.0, z > 0 ? 0.95-0.31 : -0.95+0.31);
  }

  // ---------- M240-style machine gun on a pintle at the front notch (scaled up to read) ----------
  {
    const gx = 3.95, gy = 8.18 + DY;
    add(cyl(0.07, 0.09, gy-0.12-DECK_Y, 8), mats.steel, gx, (gy-0.12+DECK_Y)/2, 0);       // pintle post
    add(box(0.36, 0.06, 0.36, 0.01), mats.steel, gx, DECK_Y+0.03, 0);                       // base plate
    add(box(0.22, 0.14, 0.2, 0.02), gunM, gx, gy-0.08, 0);                                  // cradle
    add(box(0.9, 0.2, 0.15, 0.03), gunM, gx+0.25, gy+0.06, 0);                              // receiver
    add(box(0.42, 0.06, 0.16, 0.015), gunM, gx+0.2, gy+0.18, 0);                            // feed cover
    add(cyl(0.035, 0.035, 1.1, 8), gunM, gx+1.25, gy+0.08, 0).rotation.z = PI/2;            // barrel
    add(cyl(0.03, 0.03, 0.85, 6), gunM, gx+1.05, gy+0.0, 0).rotation.z = PI/2;              // gas tube
    add(cyl(0.055, 0.05, 0.18, 8), gunM, gx+1.85, gy+0.08, 0).rotation.z = PI/2;            // flash hider
    add(box(0.22, 0.05, 0.05, 0.01), gunM, gx+0.95, gy+0.17, 0);                            // carry handle
    add(box(0.05, 0.08, 0.05, 0.01), gunM, gx+0.9, gy+0.13, 0);
    add(box(0.05, 0.08, 0.05, 0.01), gunM, gx+1.02, gy+0.13, 0);
    add(box(0.42, 0.16, 0.11, 0.03), gunM, gx-0.38, gy+0.03, 0);                            // stock
    add(box(0.07, 0.18, 0.09, 0.015), gunM, gx-0.05, gy-0.08, 0).rotation.z = -0.3;         // pistol grip
    add(box(0.1, 0.05, 0.04, 0.01), gunM, gx+0.13, gy+0.21, 0);                             // rear sight
    add(box(0.3, 0.24, 0.14, 0.02), odM, gx+0.18, gy-0.08, -0.2);                           // ammo can
    add(box(0.06, 0.05, 0.12, 0.01), odM, gx+0.18, gy+0.06, -0.2);
    for(let i=0;i<4;i++) add(box(0.05, 0.08, 0.04, 0.01), mats.brass, gx+0.16+i*0.05, gy+0.08, -0.1);   // belt
    // bipod legs folded under the barrel
    for(const z of [-0.04, 0.04]) add(box(0.45, 0.03, 0.03, 0.005), gunM, gx+1.25, gy-0.02, z);
  }

  // ---------- spotting scope on a tripod, front-left corner ----------
  {
    const sx = 3.35, sz = -3.0, hy = PAR_TOP + 0.2;
    for(let k=0;k<3;k++){
      const a = k*2*PI/3 + 0.4;
      link([sx + Math.cos(a)*0.55, DECK_Y, sz + Math.sin(a)*0.55], [sx, hy-0.08, sz], 0.025, mats.dark, 5);
    }
    add(cyl(0.05, 0.05, 0.2, 8), mats.dark, sx, hy-0.02, sz);
    add(box(0.16, 0.08, 0.14, 0.02), mats.dark, sx, hy+0.1, sz);
    const sc = group(sx, hy+0.24, sz); sc.rotation.y = 0.35;
    add(cyl(0.09, 0.09, 0.8, 10), odM, 0.1, 0, 0, sc).rotation.z = PI/2;
    add(cyl(0.13, 0.1, 0.25, 10), odM, 0.6, 0, 0, sc).rotation.z = PI/2;
    add(cyl(0.11, 0.11, 0.03, 10), mats.glass, 0.73, 0, 0, sc).rotation.z = PI/2;
    const ep = add(cyl(0.05, 0.06, 0.28, 8), mats.dark, -0.38, 0.08, 0, sc); ep.rotation.z = PI/2 - 0.7;
    add(box(0.12, 0.08, 0.1, 0.02), mats.dark, 0.05, -0.1, 0, sc);
  }

  // ---------- radio and whip antenna (mast on the roof, team bands and pennant) ----------
  {
    // radio set on a shelf against the back-right corner leg
    const rx = -LEG+0.5, rz = LEG-0.5;
    add(box(0.7, 0.05, 0.7, 0.01), ply, rx, DECK_Y+0.75, rz);
    for(const [dx,dz] of [[0.3,0.3],[0.3,-0.3],[-0.3,0.3],[-0.3,-0.3]]) add(box(0.06, 0.73, 0.06, 0.01), timberD, rx+dx, DECK_Y+0.37, rz+dz);
    add(box(0.5, 0.3, 0.42, 0.02), odM, rx, DECK_Y+0.93, rz);
    add(box(0.42, 0.18, 0.05, 0.01), mats.dark, rx+0.02, DECK_Y+0.95, rz-0.23);
    for(let k=0;k<3;k++) add(cyl(0.025,0.025,0.05,6), mats.steel, rx-0.12+k*0.12, DECK_Y+1.1, rz);
    // coax cable up the corner leg to the roof
    link([rx, DECK_Y+1.08, rz], [-LEG+0.22, DECK_Y+1.6, LEG-0.22], 0.02, mats.dark);
    link([-LEG+0.22, DECK_Y+1.6, LEG-0.22], [-LEG+0.22, roofY(-LEG)-0.3, LEG-0.22], 0.02, mats.dark);
    // mast on the roof
    const ax = -3.2, az = 3.2, ay = roofY(ax) + 0.28 + 0.3*0;  // top of the corrugation (approx.)
    const base = roofY(0) + ax*Math.sin(SL) + 0.26;
    add(box(0.5, 0.06, 0.5, 0.01), mats.steel, ax, base, az);
    add(cyl(0.09, 0.11, 0.3, 8), mats.dark, ax, base+0.18, az);
    add(cyl(0.06, 0.06, 2.6, 8), M(0x55594f), ax, base+1.6, az);
    add(cyl(0.065, 0.065, 0.3, 8), team, ax, base+1.3, az);
    add(cyl(0.065, 0.065, 0.3, 8), team, ax, base+2.4, az);
    add(cyl(0.05, 0.07, 0.25, 8), mats.dark, ax, base+3.0, az);               // spring base
    add(cyl(0.012, 0.025, 2.4, 5), mats.dark, ax, base+4.3, az);             // whip
    // team pennant
    const pg = new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(0.9,0.25), new THREE.Vector2(0,0.5)]);
    const pe = new THREE.ExtrudeGeometry(pg, {depth:0.02, bevelEnabled:false});
    add(pe, team, ax+0.05, base+2.65, az-0.01);
    // guy lines to the roof
    for(const [dx,dz] of [[1.1,0],[-0.9,0.9],[-0.6,-1.0]]){
      const gyb = roofY(0) + (ax+dx)*Math.sin(SL) + 0.27;
      link([ax, base+2.0, az], [ax+dx, gyb, az+dz], 0.012, rope, 4);
      add(box(0.1, 0.05, 0.1, 0.01), mats.steel, ax+dx, gyb+0.01, az+dz);
    }
  }

  // ---------- floodlights on the front corner posts ----------
  for(const z of [LEG, -LEG]){
    const ly = roofY(LEG) - 0.75;
    add(box(0.5, 0.06, 0.08, 0.01), mats.steel, LEG+0.42, ly, z);                    // arm
    add(box(0.12, 0.24, 0.12, 0.02), mats.steel, LEG+0.22, ly, z);                   // clamp
    const lh = add(box(0.22, 0.24, 0.3, 0.03), mats.dark, LEG+0.72, ly-0.06, z);     // lamp head
    lh.rotation.z = -0.35;
    const ln = add(box(0.03, 0.18, 0.24, 0.005), mats.lamp, LEG+0.84, ly-0.1, z);
    ln.rotation.z = -0.35;
    link([LEG+0.2, ly+0.1, z], [LEG+0.2, roofY(LEG)-0.32, z], 0.015, mats.dark);    // cable
  }
}});
