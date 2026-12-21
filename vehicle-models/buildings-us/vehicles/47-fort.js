registerVehicle({ id:'fort', name:'Military base', nation:'United States', role:'Fortified stronghold', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const concrete = paint(0xa7a296), concreteD = paint(0x8e8a7f), concreteL = paint(0xb7b2a5);
  const slabM = paint(0x8b877c), gravel = paint(0x9d9686);
  const hesco = paint(0xb3a17a), hescoD = paint(0xa29170), sand = paint(0xc2ad84);
  const wire = M(0x6c6c64, {roughness:0.6});
  const bagA = paint(0xa89268), bagB = paint(0x9a865c), bagC = paint(0xb19c72);
  const od = paint(0x535a3b), odD = paint(0x41472f), odL = paint(0x626a47);
  const steel = mats.steel, dark = mats.dark, glass = mats.glass, lamp = mats.lamp;
  const deck = M(0x5c564b), rail = M(0x4c5038, {roughness:0.7}), yellow = M(0xd9b23a), white = M(0xe4e2da);
  const black = M(0x1e1e1e), gunM = M(0x2b2d2a, {roughness:0.6});
  const dishM = new THREE.MeshStandardMaterial({color:K.lin(0xd9d7cf), roughness:0.8, flatShading:true, side:THREE.DoubleSide});

  // box by extents
  function BB(x0,x1,y0,y1,z0,z1,mat,parent,bev){
    return add(box(x1-x0, y1-y0, z1-z0, bev===undefined?0.04:bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, parent);
  }
  // vertical cylinder between y0 and y1
  function CY(r, y0, y1, x, z, mat, parent, seg){ return add(cyl(r, r, y1-y0, seg||8), mat, x, (y0+y1)/2, z, parent); }
  // horizontal rod along X or Z
  function ROD(axis, r, a0, a1, y, c, mat, parent, seg){
    const m = add(cyl(r, r, a1-a0, seg||6), mat, 0, y, 0, parent);
    if(axis==='x'){ m.rotation.z = Math.PI/2; m.position.x = (a0+a1)/2; m.position.z = c; }
    else { m.rotation.x = Math.PI/2; m.position.z = (a0+a1)/2; m.position.x = c; }
    return m;
  }
  const bags = [bagA, bagB, bagC];
  let bagN = 0;
  // a row of sandbags along axis from a0 to a1 at cross position c, stacked n layers from y0
  function bagRow(g, axis, a0, a1, c, y0, n, depth){
    depth = depth || 0.36;
    const L = a1 - a0, bl = 0.56;
    for(let k=0;k<n;k++){
      const off = (k%2) ? bl/2 : 0;
      const cnt = Math.max(1, Math.floor((L - off + 0.01)/bl));
      const st = a0 + off + Math.max(0, (L - off - cnt*bl)/2);
      const y = y0 + k*0.17 + 0.09, dd = depth - k*0.02;
      for(let i=0;i<cnt;i++){
        const a = st + i*bl + bl/2;
        const mat = bags[(bagN++)%3];
        if(axis==='x') add(box(bl+0.01, 0.19, dd, 0.08), mat, a, y, c, g);
        else add(box(dd, 0.19, bl+0.01, 0.08), mat, c, y, a, g);
      }
    }
  }
  // sandbag ring around a rectangle (x0..x1, z0..z1), with an optional gap on one side
  function bagRing(g, x0, x1, z0, z1, y0, n, gap){
    bagRow(g, 'x', x0, x1, z0, y0, n); bagRow(g, 'x', x0, x1, z1, y0, n);
    if(gap==='x0'){ bagRow(g,'z', z0+0.3, (z0+z1)/2-0.5, x0, y0, n); bagRow(g,'z', (z0+z1)/2+0.5, z1-0.3, x0, y0, n); }
    else bagRow(g, 'z', z0+0.3, z1-0.3, x0, y0, n);
    bagRow(g, 'z', z0+0.3, z1-0.3, x1, y0, n);
  }
  // M2 heavy machine gun on a pintle, points along local +X of its group
  function hmg(parent, x, y, z, yaw, h){
    const g = group(x, y, z, parent); g.rotation.y = yaw; g.scale.setScalar(1.35);
    h = h || 0.9;
    CY(0.06, 0, h, 0, 0, steel, g, 8);                         // pintle post
    CY(0.2, 0, 0.06, 0, 0, steel, g, 8);                        // base plate
    BB(-0.12, 0.12, h-0.02, h+0.1, -0.1, 0.1, steel, g, 0.02);  // cradle
    BB(-0.45, 0.42, h+0.08, h+0.32, -0.12, 0.12, gunM, g, 0.03); // receiver
    BB(-0.45, -0.3, h+0.32, h+0.37, -0.1, 0.1, gunM, g, 0.01);  // top cover hinge
    ROD('x', 0.06, 0.4, 1.05, h+0.2, 0, gunM, g, 8);            // barrel jacket
    ROD('x', 0.03, 1.0, 1.55, h+0.2, 0, gunM, g, 6);            // barrel
    ROD('x', 0.05, 1.5, 1.62, h+0.2, 0, gunM, g, 6);            // muzzle
    for(const dz of [-0.07, 0.07]) ROD('x', 0.025, -0.62, -0.42, h+0.2, dz, gunM, g, 5); // spade grips
    BB(-0.2, 0.15, h+0.02, h+0.3, -0.42, -0.12, od, g, 0.02);   // ammo can
    BB(-0.12, 0.08, h+0.3, h+0.34, -0.36, -0.18, steel, g, 0.01);
    BB(0.3, 0.36, h-0.15, h+0.55, -0.42, 0.42, odL, g, 0.02);  // gun shield
    BB(0.3, 0.36, h+0.55, h+0.7, -0.3, 0.3, odL, g, 0.02);
    return g;
  }
  // floodlight on a bracket, facing local +X of parent frame, bracket back at x
  function flood(parent, x, y, z, s){
    s = s || 1;
    BB(x-0.05, x+0.35*s, y-0.04, y+0.04, z-0.05, z+0.05, steel, parent, 0.01);
    BB(x+0.25*s, x+0.5*s, y-0.18*s, y+0.12*s, z-0.22*s, z+0.22*s, dark, parent, 0.02);
    BB(x+0.5*s-0.02, x+0.52*s, y-0.14*s, y+0.08*s, z-0.18*s, z+0.18*s, lamp, parent, 0.005);
  }

  const G = 0.3;            // top of ground slab
  const XO = 17.6;          // outer face of the perimeter
  const WI = 14.1;          // inner face of the perimeter wall
  const WALK = 7.22;        // wall walkway / bunker terrace deck level
  const WT = 8.5;           // top of the perimeter T-walls
  const TW = 6.4;           // corner tower size
  const TC = XO - TW/2;     // tower centre (14.4)
  const TI = XO - TW;       // tower inner face (11.2)

  // ---------- ground slab ----------
  plate([[-17.92,-17.92],[17.92,-17.92],[17.92,17.92],[-17.92,17.92]], 0, G, slabM, K.root, 0.08);
  BB(-WI, WI, G, G+0.02, -WI, WI, gravel, K.root, 0.005);       // gravel courtyard skin

  // ================= PERIMETER WALLS =================
  // each side is built in a local frame: local +X points outward, the wall runs along local Z.
  const sides = [
    {rot:0, name:'front'}, {rot:Math.PI, name:'rear'}, {rot:-Math.PI/2, name:'right'}, {rot:Math.PI/2, name:'left'}
  ];

  // outer HESCO berm with concertina wire on top
  function berm(g, z0, z1){
    const L = z1 - z0, nb = Math.round(L/1.1), bw = L/nb;
    for(let i=0;i<nb;i++){
      const za = z0 + i*bw + 0.03, zb = z0 + (i+1)*bw - 0.03;
      BB(16.4, XO, G, 2.5, za, zb, i%2?hesco:hescoD, g, 0.05);               // lower course
      BB(XO-0.02, XO+0.03, G, 2.55, za-0.02, za+0.05, wire, g, 0.005);        // mesh corner post
      for(const y of [0.82, 1.38, 1.96]) BB(XO-0.02, XO+0.03, y, y+0.05, za, zb, wire, g, 0.005);
      BB(17.35, XO-0.08, 2.5, 2.6, za+0.08, zb-0.08, sand, g, 0.03);           // exposed sand ledge
      BB(16.45, 17.35, 2.5, 4.7, za+0.03, zb-0.03, i%2?hescoD:hesco, g, 0.05); // upper course, set back
      BB(16.53, 17.27, 4.7, 4.8, za+0.11, zb-0.11, sand, g, 0.03);             // sand fill at the top
      BB(17.33, 17.38, 2.5, 4.75, za+0.01, za+0.08, wire, g, 0.005);           // mesh corner post
      for(const y of [3.15, 3.75, 4.3]) BB(17.33, 17.38, y, y+0.05, za+0.03, zb-0.03, wire, g, 0.005);
    }
    // concertina coil
    const ring = new THREE.TorusGeometry(0.34, 0.022, 3, 10);
    const c0 = Math.max(z0, -TI+0.1), c1 = Math.min(z1, TI-0.1), CL = c1 - c0;
    const nr = Math.floor(CL/0.32);
    for(let i=0;i<nr;i++){
      const m = add(ring, steel, 16.9, 4.8+0.32, c0 + 0.16 + i*(CL/nr), g);
      m.rotation.y = (i%2? 0.35 : -0.35);
    }
  }

  function wallSeg(g, z0, z1, gaps){
    gaps = gaps || [];
    const L = z1 - z0;
    // concrete T-wall panels: x 16.0..16.42, y G..5.6
    const nt = Math.round(L/1.5), tw = L/nt;
    for(let i=0;i<nt;i++){
      const za = z0 + i*tw + 0.025, zb = z0 + (i+1)*tw - 0.025, zc = (za+zb)/2;
      BB(16.0, 16.42, G, WT-0.15, za, zb, i%3===1?concreteL:concrete, g, 0.05);
      BB(16.05, 16.37, WT-0.15, WT, za+0.06, zb-0.06, concreteD, g, 0.04);       // chamfered cap
      BB(16.42, 16.47, WT-1.05, WT-0.65, za+0.08, zb-0.08, team, g, 0.01);           // team band (outside)
      BB(15.96, 16.0, WT-0.75, WT-0.45, za+0.08, zb-0.08, team, g, 0.01);            // team band (inside)
      for(const dz of [-0.4, 0.4]) BB(16.17, 16.25, WT, WT+0.12, zc+dz-0.08, zc+dz+0.08, steel, g, 0.01); // lifting loops
      BB(16.42, 16.45, 4.85, 7.3, zc-0.02, zc+0.02, concreteD, g, 0.005);      // form seam
      BB(16.42, 16.48, 6.0, 6.08, za+0.04, zb-0.04, concreteD, g, 0.005);      // course joint (stacked panel)
    }
    // inner HESCO fill, two tiers: x WI..16.0
    const ni = Math.round(L/1.0), iw = L/ni;
    const tiers = [[G, 2.6], [2.6, 4.9], [4.9, WALK-0.12]];
    for(let t=0;t<3;t++){
      const [y0, y1] = tiers[t];
      for(let i=0;i<ni;i++){
        const za = z0 + i*iw + 0.03, zb = z0 + (i+1)*iw - 0.03;
        BB(WI, 16.0, y0, y1-0.02, za, zb, (i+t)%2?hesco:hescoD, g, 0.05);
        BB(WI-0.05, WI+0.02, y0, y1, za-0.02, za+0.04, wire, g, 0.005);
        BB(WI-0.05, WI+0.02, (y0+y1)/2-0.03, (y0+y1)/2+0.03, za, zb, wire, g, 0.005);
      }
    }
    // walkway deck on top of the inner HESCO
    const nd = Math.max(1, Math.round(L/2)), dw = L/nd;
    for(let i=0;i<nd;i++){
      const za = z0 + i*dw + 0.02, zb = z0 + (i+1)*dw - 0.02;
      BB(WI-0.1, 16.0, WALK-0.12, WALK, za, zb, deck, g, 0.02);
      BB(WI-0.14, WI-0.06, WALK-0.22, WALK+0.12, za, zb, rail, g, 0.01);             // toe board
    }
    // railing on the inner edge (split around bridge / ladder gaps)
    const runs = []; let a = z0;
    gaps.slice().sort((p,q)=>p[0]-q[0]).forEach(([g0,g1]) => { runs.push([a, g0]); a = g1; });
    runs.push([a, z1]);
    runs.forEach(([r0, r1]) => {
      const len = r1 - r0; if(len < 0.3) return;
      const np = Math.max(2, Math.round(len/1.6)+1), pw = (len-0.1)/(np-1);
      for(let i=0;i<np;i++){
        const z = r0 + 0.05 + i*pw;
        BB(WI-0.15, WI-0.07, WALK, WALK+1.1, z-0.04, z+0.04, rail, g, 0.01);
      }
      ROD('z', 0.035, r0+0.05, r1-0.05, WALK+1.08, WI-0.11, rail, g);
      ROD('z', 0.03, r0+0.05, r1-0.05, WALK+0.58, WI-0.11, rail, g);
    });
    // wall-top floodlights on posts, every ~7 m
    const nf = Math.max(1, Math.round(L/7));
    for(let i=0;i<nf;i++){
      const z = z0 + (i+0.5)*L/nf + 0.75;
      BB(15.8, 16.0, WALK+0.28, WT+0.8, z-0.08, z+0.08, steel, g, 0.02);
      BB(15.8, 16.0, WALK+0.6, WALK+0.7, z-0.12, z+0.12, steel, g, 0.01);
      const lg = group(15.9, WT+0.7, z, g); lg.rotation.y = Math.PI;   // light faces inward
      flood(lg, 0.0, 0, 0, 1.1);
      const lg2 = group(15.9, WT+0.55, z, g);                          // and outward
      flood(lg2, 0.1, 0, 0, 1.1);
    }
  }

  function ladder(g, x, zc, y0, y1, ext){
    // ladder against a face at local x (face pointing -X), rails at zc±0.25
    const xr = x - 0.12;
    for(const dz of [-0.25, 0.25]){
      BB(xr-0.04, xr+0.04, y0, y1+ext, zc+dz-0.035, zc+dz+0.035, rail, g, 0.01);
      BB(xr, x+0.02, y1-0.5, y1-0.42, zc+dz-0.03, zc+dz+0.03, rail, g, 0.005);   // wall brackets
      BB(xr, x+0.02, y0+0.6, y0+0.68, zc+dz-0.03, zc+dz+0.03, rail, g, 0.005);
    }
    const n = Math.floor((y1-y0)/0.32);
    for(let i=1;i<=n;i++) ROD('z', 0.022, zc-0.25, zc+0.25, y0 + i*0.32 - 0.1, xr, rail, g, 5);
  }

  // bridge from the bunker terrace (local x = 11.1) to the wall walkway (local x = WI), centred at zc
  function bridge(g, zc){
    const x0 = 10.9, x1 = WI + 0.1, w = 1.0;
    BB(x0, x1, WALK-0.12, WALK, zc-w, zc+w, deck, g, 0.02);
    for(const sz of [-1, 1]){
      BB(x0, x1, WALK-0.47, WALK-0.12, zc+sz*(w-0.08)-0.08, zc+sz*(w-0.08)+0.08, steel, g, 0.02);   // I-beam stringers
      BB(x0, x1, WALK-0.47, WALK-0.42, zc+sz*(w-0.08)-0.15, zc+sz*(w-0.08)+0.15, steel, g, 0.005);
      const n = 4;
      for(let i=0;i<=n;i++){
        const x = x0 + 0.15 + i*(x1-x0-0.3)/n;
        BB(x-0.04, x+0.04, WALK, WALK+1.1, zc+sz*(w-0.05)-0.04, zc+sz*(w-0.05)+0.04, rail, g, 0.01);
      }
      ROD('x', 0.035, x0+0.1, x1-0.1, WALK+1.08, zc+sz*(w-0.05), rail, g);
      ROD('x', 0.03, x0+0.1, x1-0.1, WALK+0.58, zc+sz*(w-0.05), rail, g);
      BB(x0+0.1, x1-0.1, WALK, WALK+0.15, zc+sz*(w-0.02)-0.02, zc+sz*(w-0.02)+0.02, rail, g, 0.005);
    }
    // cross beams under the deck
    for(let i=0;i<4;i++){ const x = x0 + 0.4 + i*(x1-x0-0.8)/3; BB(x-0.06, x+0.06, WALK-0.37, WALK-0.12, zc-w, zc+w, steel, g, 0.01); }
  }

  for(const s of sides){
    const g = group(0,0,0); g.rotation.y = s.rot;
    s.g = g;
    if(s.name==='front'){
      berm(g, 5.7, XO); berm(g, -XO+1.2, -5.7);
      wallSeg(g, -TI-0.25, -5.7, [[-8.75,-8.05]]); wallSeg(g, 5.7, TI+0.25, [[8.05,8.75]]);
      ladder(g, WI, 8.4, G, WALK, 1.0); ladder(g, WI, -8.4, G, WALK, 1.0);
    } else {
      berm(g, -XO+1.2, XO);
      // bridge positions (local z): rear z=0, right z=2, left z=-2 (all at world x = -2 or z = 0)
      const bz = s.name==='rear' ? 0 : s.name==='right' ? 2 : -2;
      const lz = s.name==='rear' ? 6.5 : s.name==='right' ? -6.5 : 6.5;
      wallSeg(g, -TI-0.25, TI+0.25, [[bz-1.0, bz+1.0], [lz-0.35, lz+0.35]]);
      ladder(g, WI, lz, G, WALK, 1.0);
      bridge(g, bz);
    }
  }

  // ================= CORNER TOWERS =================
  const oct = (r,kk) => [[-r+kk,-r],[r-kk,-r],[r,-r+kk],[r,r-kk],[r-kk,r],[-r+kk,r],[-r,r-kk],[-r,-r+kk]];
  function tower(sx, sz){
    const cx = sx*TC, cz = sz*TC;
    const g = group(cx, 0, cz);
    const h = TW/2, CT = 10.2;           // core top
    const cg = group(0, CT-7.2, 0, g);   // cab frame (built at the old 7.2 m datum, raised)
    frustum([[-h,-h],[h,-h],[h,h],[-h,h]], [[-h+0.25,-h+0.25],[h-0.25,-h+0.25],[h-0.25,h-0.25],[-h+0.25,h-0.25]], G, CT, concrete, g);
    const coreR = y => h - 0.25*(y-G)/(CT-G);
    // core face details in 4 rotated frames (local +X outward)
    for(let f=0; f<4; f++){
      const a = f*Math.PI/2;
      const fg = group(0,0,0,g); fg.rotation.y = a;
      // which world direction does this face point?
      const wx = Math.round(Math.cos(a)), wz = Math.round(-Math.sin(a));
      const outward = (wx!==0 && wx===sx) || (wz!==0 && wz===sz);
      // vertical precast seams and a horizontal band
      for(const z of [-1.6, 0, 1.6]){
        const r = coreR(4.8);
        BB(r-0.02, r+0.06, 2.6, CT-0.1, z-0.04, z+0.04, concreteD, fg, 0.005);
      }
      for(const yb of [3.05, 5.75, 8.45]) BB(coreR(yb+0.1)-0.03, coreR(yb+0.1)+0.08, yb, yb+0.25, -h+0.35, h-0.35, concreteD, fg, 0.01);
      if(outward){
        // firing slits with steel frames
        for(const ys of [3.9, 6.6, 9.3]) for(const z of [-1.0, 1.0]){
          const r = coreR(ys+0.3);
          BB(r-0.05, r+0.04, ys, ys+0.6, z-0.45, z+0.45, steel, fg, 0.02);
          BB(r-0.04, r+0.05, ys+0.15, ys+0.45, z-0.35, z+0.35, black, fg, 0.005);
          BB(r-0.02, r+0.18, ys+0.62, ys+0.7, z-0.5, z+0.5, steel, fg, 0.005);   // rain hood
        }
      }
    }
    // armoured cab, octagonal, overhanging
    const c = 3.3, k = 1.1;
    plate(oct(c+0.05, k), 7.2, 7.2+0.3, concreteD, cg, 0.05);                 // floor slab
    frustum(oct(c-0.15, k), oct(c+0.05, k), 7.2+0.3, 9.5, od, cg);            // flared armour walls
    plate(oct(c+0.12, k), 9.5, 9.75, odD, cg, 0.05);                        // roof
    const cabR = y => (c-0.15) + 0.2*(y-(7.2+0.3))/(9.5-7.2-0.3);
    for(let f=0; f<8; f++){
      const a = f*Math.PI/4;
      const fg = group(0,0,0,cg); fg.rotation.y = a;
      const chamf = f%2===1;
      const d = chamf ? (2*cabR(8.4) - k)/Math.SQRT2 : cabR(8.4);
      const dR = chamf ? (2*cabR(9.2) - k)/Math.SQRT2 : cabR(9.2);
      const wins = chamf ? [0] : [-0.95, 0.95];
      for(const z of wins){
        BB(d-0.06, d+0.05, 8.15, 8.7, z-0.55, z+0.55, odD, fg, 0.02);   // frame
        BB(d-0.05, d+0.08, 8.25, 8.6, z-0.45, z+0.45, glass, fg, 0.01);  // armoured glass slit
        BB(d, d+0.24, 8.72, 8.8, z-0.6, z+0.6, odL, fg, 0.01);          // visor hood
      }
      if(!chamf){
        BB(dR-0.05, dR+0.04, 9.0, 9.35, -1.85, 1.85, team, fg, 0.01);   // team band
        for(const z of [-1.95, -0.65, 0.65, 1.95]) BB(d-0.05, d+0.06, 7.2+0.4, 9.45, z-0.05, z+0.05, odD, fg, 0.005); // plate seams
        BB(cabR(7.8)-0.04, cabR(7.8)+0.06, 7.7, 7.8, -2.1, 2.1, odD, fg, 0.005);
      }
      // corbels under the overhang
      if(!chamf) for(const z of [-1.4, 1.4]) frustum([[2.7,z-0.25],[2.95,z-0.25],[2.95,z+0.25],[2.7,z+0.25]], [[2.9,z-0.25],[3.3,z-0.25],[3.3,z+0.25],[2.9,z+0.25]], 7.2-0.9, 7.2, concreteD, fg);
    }
    // roof: sandbag parapet, HMG, floodlight, antenna, hatch
    bagRing(cg, -2.65, 2.65, -2.65, 2.65, 9.75, 3);
    hmg(cg, sx*1.3, 9.75, sz*1.3, Math.atan2(-sz, sx), 0.75);
    BB(-1.6, -0.6, 9.75, 9.9, -1.6, -0.6, odD, cg, 0.03);              // roof hatch
    BB(-1.5, -0.7, 9.9, 9.95, -1.5, -0.7, odL, cg, 0.01);
    CY(0.06, 9.75, 13.2, -sx*2.0, -sz*2.0, steel, cg, 6);              // whip antenna on a base
    CY(0.15, 9.75, 10.0, -sx*2.0, -sz*2.0, dark, cg, 8);
    CY(0.025, 13.2, 14.4, -sx*2.0, -sz*2.0, steel, cg, 5);
    // searchlight on the roof edge
    const sl = group(sx*2.1, 9.75, -sz*1.9, cg);
    CY(0.12, 0, 0.6, 0, 0, steel, sl, 8);
    BB(-0.25, 0.25, 0.55, 0.65, -0.2, 0.2, steel, sl, 0.01);
    const lampHead = add(cyl(0.28, 0.24, 0.5, 10), dark, 0, 0.9, 0, sl); lampHead.rotation.z = Math.PI/2 * sx;
    const lens = add(cyl(0.25, 0.25, 0.04, 10), lamp, sx*0.26, 0.9, 0, sl); lens.rotation.z = Math.PI/2;
    // gutter / drain spout on the roof edge
    for(const [dx,dz] of [[1,1],[-1,1],[1,-1],[-1,-1]]) BB(dx*2.5-0.08, dx*2.5+0.08, 9.4, 9.6, Math.min(dz*3.3-0.1*dz, dz*3.3+0.12*dz), Math.max(dz*3.3-0.1*dz, dz*3.3+0.12*dz), steel, cg, 0.01);
    return {g, cx, cz, coreR};
  }
  const towers = [];
  for(const sx of [1,-1]) for(const sz of [1,-1]) towers.push({sx, sz, ...tower(sx, sz)});
  // tower doors onto the wall walkways (world coordinates)
  for(const t of towers){
    const r = t.coreR(WALK+1.1);
    // walkway of the X-facing wall meets the tower face pointing -sz*Z, at world x ≈ sx*15
    // face pointing back along Z (toward the X-side wall walkway)
    {
      const zf = t.cz - t.sz*r, x = t.sx*15.05;
      BB(x-0.55, x+0.55, WALK, WALK+2.3, zf - t.sz*0.06 - 0.08, zf - t.sz*0.06 + 0.08, odD, K.root, 0.02);
      BB(x-0.45, x+0.45, WALK, WALK+2.15, zf - t.sz*0.15 - 0.03, zf - t.sz*0.15 + 0.03, od, K.root, 0.01);
      BB(x+0.25, x+0.35, WALK+1.0, WALK+1.15, zf - t.sz*0.25 - 0.04, zf - t.sz*0.25 + 0.04, steel, K.root, 0.005);
      BB(x-0.7, x+0.7, WALK+2.3, WALK+2.45, zf - t.sz*0.25 - 0.18, zf - t.sz*0.25 + 0.18, concreteD, K.root, 0.02);
    }
    {
      const xf = t.cx - t.sx*r, z = t.sz*15.05;
      BB(xf - t.sx*0.06 - 0.08, xf - t.sx*0.06 + 0.08, WALK, WALK+2.3, z-0.55, z+0.55, odD, K.root, 0.02);
      BB(xf - t.sx*0.15 - 0.03, xf - t.sx*0.15 + 0.03, WALK, WALK+2.15, z-0.45, z+0.45, od, K.root, 0.01);
      BB(xf - t.sx*0.25 - 0.04, xf - t.sx*0.25 + 0.04, WALK+1.0, WALK+1.15, z+0.25, z+0.35, steel, K.root, 0.005);
      BB(xf - t.sx*0.25 - 0.18, xf - t.sx*0.25 + 0.18, WALK+2.3, WALK+2.45, z-0.7, z+0.7, concreteD, K.root, 0.02);
    }
  }
  // ================= GATE =================
  {
    const g = sides[0].g;
    for(const sz of [1,-1]){
      const z0 = sz>0 ? 3.5 : -5.7, z1 = sz>0 ? 5.7 : -3.5;
      BB(WI, XO+0.1, G, 9.6, z0, z1, concrete, g, 0.08);                         // gate pillar
      BB(WI-0.08, XO+0.18, 9.6, 9.8, z0-0.08, z1+0.08, concreteD, g, 0.05);       // cap
      BB(XO+0.1, XO+0.15, WT-1.05, WT-0.65, z0+0.15, z1-0.15, team, g, 0.01);             // team band
      BB(XO+0.1, XO+0.14, 0.5, 2.2, z0+0.3, z1-0.3, concreteL, g, 0.01);          // chevron board
      for(let i=0;i<4;i++) BB(XO+0.12, XO+0.17, 0.65+i*0.4, 0.82+i*0.4, z0+0.4, z1-0.4, i%2?black:yellow, g, 0.005);
      BB(XO+0.1, XO+0.13, 2.6, 2.65, z0+0.1, z1-0.1, concreteD, g, 0.005);
      BB(WI-0.04, WI, 0.6, 9.2, (z0+z1)/2-0.04, (z0+z1)/2+0.04, concreteD, g, 0.005);
      bagRing(g, WI+0.25, XO-0.15, z0+0.25, z1-0.25, 9.8, 3);
      for(const y of [3.0, 6.1]) BB(XO+0.1, XO+0.16, y, y+0.08, z0+0.1, z1-0.1, concreteD, g, 0.005);   // panel joints
      for(const y of [4.0, 6.5]){ BB(XO+0.08, XO+0.16, y, y+0.6, (z0+z1)/2-0.45, (z0+z1)/2+0.45, steel, g, 0.02); BB(XO+0.1, XO+0.18, y+0.15, y+0.45, (z0+z1)/2-0.35, (z0+z1)/2+0.35, black, g, 0.005); }
      // gate wheel rail housing in pillar face and gate post bumper
      BB(16.0, 16.45, G, 6.6, sz>0 ? 3.42 : -3.58, sz>0 ? 3.58 : -3.42, steel, g, 0.02);
    }
    // armoured gatehouse bridge over the opening
    BB(WI+0.3, XO-0.1, 6.82, 9.7, -3.6, 3.6, od, g, 0.08);
    BB(WI+0.25, XO-0.05, 9.6, 9.75, -3.65, 3.65, odD, g, 0.04);
    for(const x of [XO-0.1, WI+0.3]){
      const o = x > 16 ? 1 : -1;
      BB(x-0.03*o, x+0.05*o, 9.1, 9.45, -3.3, 3.3, team, g, 0.01);               // team band
      for(const z of [-2.4, -0.8, 0.8, 2.4]){
        BB(x-0.06*o, x+0.06*o, 7.95, 8.4, z-0.45, z+0.45, odD, g, 0.02);         // firing slit frames
        BB(x-0.04*o, x+0.08*o, 8.05, 8.3, z-0.35, z+0.35, black, g, 0.005);
      }
      for(const z of [-3.2, -1.6, 0, 1.6, 3.2]) BB(x-0.03*o, x+0.04*o, 6.87, 9.65, z-0.04, z+0.04, odD, g, 0.005);
    }
    bagRow(g, 'z', -3.4, 3.4, XO-0.4, 9.75, 2);
    bagRow(g, 'z', -3.4, 3.4, WI+0.55, 9.75, 2);
    hmg(g, 15.2, 9.75, 0, 0, 0.75);
    for(const z of [-3.2, 3.2]) flood(g, XO-0.15, 7.15, z, 0.8);
    // overhead guide track for the gate leaves
    BB(15.9, 16.5, 6.6, 6.82, -3.5, 3.5, steel, g, 0.02);
    // ground rail
    BB(16.1, 16.3, G, G+0.06, -5.6, 5.6, steel, g, 0.01);
    // sliding gate leaves with ribs, rails and wheels
    for(const sz of [1,-1]){
      const z0 = sz>0 ? 0.02 : -3.42, z1 = sz>0 ? 3.42 : -0.02;
      BB(16.0, 16.4, G+0.14, 6.6, z0, z1, odD, g, 0.04);
      for(let i=0;i<5;i++){ const z = z0 + 0.35 + i*(z1-z0-0.7)/4; BB(16.4, 16.52, G+0.2, 6.5, z-0.07, z+0.07, od, g, 0.02); BB(15.88, 16.0, G+0.2, 6.5, z-0.07, z+0.07, od, g, 0.02); }
      for(const y of [1.3, 2.7, 4.1, 5.5]){ BB(16.4, 16.55, y-0.08, y+0.08, z0+0.05, z1-0.05, odL, g, 0.02); BB(15.85, 16.0, y-0.08, y+0.08, z0+0.05, z1-0.05, odL, g, 0.02); }
      for(let i=0;i<6;i++){ const z0b = z0 + i*(z1-z0)/6; BB(16.52, 16.56, 0.45, 0.8, z0b+0.02, z0b+(z1-z0)/6-0.02, i%2?black:yellow, g, 0.005); }
      for(const z of [z0+0.5, z1-0.5]){ const wh = add(cyl(0.14,0.14,0.12,10), steel, 16.2, G+0.14, z, g); wh.rotation.x = Math.PI/2; wh.rotation.z = Math.PI/2; }
      BB(16.4, 16.6, 2.3, 2.5, sz>0?0.1:-0.3, sz>0?0.3:-0.1, steel, g, 0.01);      // lock box
    }
    // pop-up wedge (delta) barrier in front of the gate
    extrude([[16.7,G],[17.95,G],[17.95,G+0.1],[16.85,G+0.85],[16.7,G+0.85]], 6.4, odD, 0, g, 0.04);
    const ang = Math.atan2(0.75, -1.1);
    for(let i=0;i<8;i++){
      const z = -2.8 + i*0.8;
      const st = add(box(1.3, 0.04, 0.38, 0.005), i%2?black:yellow, 17.4+0.02, G+0.475+0.03, z, g);
      st.rotation.z = ang - Math.PI;
    }
    for(const sz of [1,-1]) BB(16.6, 18.0, G, G+0.6, sz*3.2-0.25, sz*3.2+0.25, steel, g, 0.03);  // hydraulic housings
  }

  // ================= COMMAND BUNKER =================
  const LY1 = 7.0, UY1 = 11.1, RY = UY1 + 0.3;   // two lower storeys + one upper storey
  // lower block (two storeys): x -11..9, z -11..11 (battered walls)
  frustum([[-11,-11],[9,-11],[9,11],[-11,11]], [[-10.7,-10.7],[8.7,-10.7],[8.7,10.7],[-10.7,10.7]], G, LY1, concrete, K.root);
  BB(-11.12, 9.12, LY1, WALK, -11.12, 11.12, concreteD, K.root, 0.06);              // terrace slab
  // upper storey: x -9.5..5.5, z -8.5..8.5
  frustum([[-9.5,-8.5],[5.5,-8.5],[5.5,8.5],[-9.5,8.5]], [[-9.3,-8.3],[5.3,-8.3],[5.3,8.3],[-9.3,8.3]], WALK, UY1, concrete, K.root);
  BB(-9.62, 5.62, UY1, RY, -8.62, 8.62, concreteD, K.root, 0.06);                 // roof slab
  // roof parapet
  BB(-9.6, 5.6, RY, RY+0.6, -8.6, -8.3, concrete, K.root, 0.04);
  BB(-9.6, 5.6, RY, RY+0.6, 8.3, 8.6, concrete, K.root, 0.04);
  BB(-9.6, -9.3, RY, RY+0.6, -8.3, 8.3, concrete, K.root, 0.04);
  BB(5.3, 5.6, RY, RY+0.6, -8.3, 8.3, concrete, K.root, 0.04);
  BB(-9.65, 5.65, RY+0.6, RY+0.68, -8.65, -8.25, concreteD, K.root, 0.02);
  BB(-9.65, 5.65, RY+0.6, RY+0.68, 8.25, 8.65, concreteD, K.root, 0.02);
  BB(-9.65, -9.25, RY+0.6, RY+0.68, -8.25, 8.25, concreteD, K.root, 0.02);
  BB(5.25, 5.65, RY+0.6, RY+0.68, -8.25, 8.25, concreteD, K.root, 0.02);

  const lowFaces = [
    {rot:0, d:9, zA:-11, zB:11, name:'front'}, {rot:Math.PI, d:11, zA:-11, zB:11, name:'rear'},
    {rot:-Math.PI/2, d:11, zA:-9, zB:11, name:'right'}, {rot:Math.PI/2, d:11, zA:-11, zB:9, name:'left'}];
  const upFaces = [
    {rot:0, d:5.5, zA:-8.5, zB:8.5, name:'front', door:0}, {rot:Math.PI, d:9.5, zA:-8.5, zB:8.5, name:'rear', door:0},
    {rot:-Math.PI/2, d:8.5, zA:-5.5, zB:9.5, name:'right', door:2}, {rot:Math.PI/2, d:8.5, zA:-9.5, zB:5.5, name:'left', door:-2}];
  const lowIn = y => 0.3*(y-G)/(LY1-G), upIn = y => 0.2*(y-WALK)/(UY1-WALK);

  function steelDoor(fg, x, zc, y0, w, h){
    BB(x-0.12, x+0.1, y0, y0+h+0.15, zc-w/2-0.15, zc+w/2+0.15, odD, fg, 0.02);
    BB(x-0.05, x+0.15, y0, y0+h, zc-w/2, zc-0.01, od, fg, 0.01);
    BB(x-0.05, x+0.15, y0, y0+h, zc+0.01, zc+w/2, od, fg, 0.01);
    for(const s of [-1,1]) BB(x+0.12, x+0.2, y0+h*0.45, y0+h*0.45+0.12, zc+s*0.12-0.04, zc+s*0.12+0.04, steel, fg, 0.005);
    BB(x-0.05, x+0.45, y0+h+0.15, y0+h+0.27, zc-w/2-0.3, zc+w/2+0.3, concreteD, fg, 0.02);   // hood
    BB(x+0.05, x+0.3, y0+h+0.0, y0+h+0.15, zc-0.15, zc+0.15, dark, fg, 0.01);              // door lamp
    BB(x+0.28, x+0.31, y0+h+0.03, y0+h+0.12, zc-0.11, zc+0.11, lamp, fg, 0.005);
  }

  for(const f of lowFaces){
    const fg = group(0,0,0); fg.rotation.y = f.rot;
    const L = f.zB - f.zA, nb = Math.round(L/2.5), bw = L/nb;
    for(let i=0;i<=nb;i++){
      const z = f.zA + i*bw;
      const corner = i===0 || i===nb;
      if(f.name==='front' && (Math.abs(z) < 3 || z > 2.5) && !corner) continue;
      const zz = corner ? z + (i===0 ? 0.35 : -0.35) : z;
      frustum([[f.d-0.2, zz-0.32],[f.d+0.7, zz-0.32],[f.d+0.7, zz+0.32],[f.d-0.2, zz+0.32]],
              [[f.d-0.5, zz-0.32],[f.d-0.15, zz-0.32],[f.d-0.15, zz+0.32],[f.d-0.5, zz+0.32]], G, LY1-0.08, concreteD, fg);
    }
    for(let i=0;i<nb;i++){
      const z = f.zA + (i+0.5)*bw;
      if(f.name==='front' && z > -3) continue;
      const dw = f.d - lowIn(2.3);
      if(i%2===0){
        // armoured slit window with steel shutter frame
        BB(dw-0.05, dw+0.08, 1.95, 2.65, z-0.75, z+0.75, steel, fg, 0.02);
        BB(dw-0.04, dw+0.1, 2.05, 2.55, z-0.62, z+0.62, glass, fg, 0.01);
        BB(dw, dw+0.3, 2.68, 2.76, z-0.8, z+0.8, steel, fg, 0.01);
        BB(dw-0.02, dw+0.2, 1.88, 1.95, z-0.8, z+0.8, concreteD, fg, 0.01);
      } else {
        // blast-valve ventilation grille
        const dv = f.d - lowIn(1.2);
        BB(dv-0.05, dv+0.12, 0.9, 1.6, z-0.45, z+0.45, steel, fg, 0.02);
        for(let k=0;k<4;k++) BB(dv+0.1, dv+0.16, 1.0+k*0.15, 1.06+k*0.15, z-0.4, z+0.4, dark, fg, 0.005);
        // wall-mounted AC unit on brackets
        const da = f.d - lowIn(2.6);
        BB(da-0.05, da+0.75, 2.2, 3.0, z-0.55, z+0.55, white, fg, 0.03);
        const fan = add(cyl(0.3,0.3,0.04,10), dark, da+0.77, 2.6, z, fg); fan.rotation.z = Math.PI/2;
        for(const s of [-1,1]) BB(da-0.05, da+0.7, 2.1, 2.2, z+s*0.4-0.04, z+s*0.4+0.04, steel, fg, 0.005);
        CY(0.03, G, 2.2, da+0.1, z+0.5, steel, fg, 5);                                    // drain line
      }
      // second storey: armoured window with shutter box
      if(!(f.name==='front' && z > 2.5)){
        const d2 = f.d - lowIn(5.2);
        BB(d2-0.05, d2+0.08, 4.85, 5.65, z-0.75, z+0.75, steel, fg, 0.02);
        BB(d2-0.04, d2+0.1, 4.95, 5.55, z-0.62, z+0.62, glass, fg, 0.01);
        BB(d2-0.02, d2+0.12, 4.95, 5.55, z-0.02, z+0.02, steel, fg, 0.005);
        BB(d2-0.02, d2+0.22, 4.77, 4.85, z-0.82, z+0.82, concreteD, fg, 0.01);
        BB(d2, d2+0.32, 5.68, 5.78, z-0.82, z+0.82, odD, fg, 0.01);
      }
      // team band under the terrace slab
      BB(f.d-lowIn(6.4)-0.02, f.d-lowIn(6.4)+0.05, 6.25, 6.6, z-bw/2+0.45, z+bw/2-0.45, team, fg, 0.01);
    }
    // string course between the two lower storeys
    BB(f.d-lowIn(3.9)-0.04, f.d-lowIn(3.9)+0.1, 3.82, 3.98, f.zA+0.2, f.zB-0.2, concreteD, fg, 0.01);
    // downpipes at the ends
    for(const z of [f.zA+0.9, f.zB-0.9]){
      CY(0.08, G, LY1+0.1, f.d+0.15, z, steel, fg, 6);
      BB(f.d-0.05, f.d+0.2, LY1-0.05, WALK-0.02, z-0.12, z+0.12, steel, fg, 0.01);
    }
  }
  // front entrance: blast door inside a concrete baffle vestibule
  {
    const g = K.root, dx = 9 - lowIn(1.6);
    steelDoor(g, dx, 0, G, 2.2, 2.7);
    BB(8.8, 11.2, G, 3.5, -2.45, -2.0, concrete, g, 0.05);
    BB(8.8, 11.2, G, 3.5, 2.0, 2.45, concrete, g, 0.05);
    BB(10.75, 11.2, G, 3.5, -2.45, 0.8, concrete, g, 0.05);
    BB(8.7, 11.3, 3.5, 3.85, -2.6, 2.6, concreteD, g, 0.05);
    BB(11.2, 11.25, 1.6, 2.6, -2.1, 0.5, white, g, 0.01);                            // sign blank
    BB(11.2, 11.26, 2.6, 2.8, -2.1, 0.5, team, g, 0.01);
    BB(11.2, 11.26, 1.4, 1.6, -2.1, 0.5, team, g, 0.01);
    flood(g, 11.2, 3.3, -1.6, 0.9);
    for(const z of [-2.45, 2.0]) BB(10.7, 11.25, G, 3.5, z, z+0.05, concreteD, g, 0.005);
    bagRow(g, 'z', -2.4, 2.4, 10.95, 3.85, 2);
  }
  // exterior steel switchback stair from the forecourt to the terrace (front face, +Z side)
  {
    const g = K.root, z0 = 3.2, z1 = 9.6, MID = (G + WALK)/2, n = 13;
    const flights = [[10.6, 11.8, G, MID, 1], [9.25, 10.45, MID, WALK, -1]];
    for(const [xa, xb, ya, yb, dir] of flights){
      const rise = (yb - ya)/n, run = (z1 - z0)/n;
      for(let i=0;i<n;i++){
        const za = dir > 0 ? z0 + i*run : z1 - (i+1)*run;
        BB(xa, xb, ya + (i+1)*rise - 0.05, ya + (i+1)*rise, za - 0.01, za + run + 0.01, deck, g, 0.01);
      }
      const slope = Math.atan2(yb - ya, z1 - z0), len = Math.hypot(yb - ya, z1 - z0);
      for(const x of [xa-0.04, xb+0.04]){
        const s1 = add(box(0.08, 0.28, len+0.1, 0.01), steel, x, (ya+yb)/2 - 0.05, (z0+z1)/2, g); s1.rotation.x = -dir*slope;
        const hr = add(box(0.06, 0.06, len, 0.005), rail, x, (ya+yb)/2 + 1.0, (z0+z1)/2, g); hr.rotation.x = -dir*slope;
        for(let i=1;i<n;i+=3){
          const z = dir > 0 ? z0 + (i+0.5)*run : z1 - (i+0.5)*run, y = ya + (i+1)*rise;
          BB(x-0.03, x+0.03, y, y + 1.05, z-0.03, z+0.03, rail, g, 0.005);
        }
      }
    }
    // mid landing on posts
    BB(9.2, 11.85, MID-0.12, MID, z1-0.05, 10.9, deck, g, 0.01);
    for(const [x, z] of [[11.78, z1+0.05], [11.78, 10.84], [9.3, 10.84]]) BB(x-0.06, x+0.06, G, MID-0.12, z-0.06, z+0.06, steel, g, 0.01);
    BB(9.2, 11.85, MID-0.3, MID-0.12, 10.78, 10.9, steel, g, 0.01);
    ROD('z', 0.035, z1+0.05, 10.88, MID+1.08, 11.84, rail, g);
    ROD('z', 0.03, z1+0.05, 10.88, MID+0.58, 11.84, rail, g);
    ROD('x', 0.035, 9.25, 11.84, MID+1.08, 10.88, rail, g);
    ROD('x', 0.03, 9.25, 11.84, MID+0.58, 10.88, rail, g);
    for(const [x, z] of [[11.84, 10.0], [11.84, 10.88], [10.5, 10.88], [9.3, 10.88]]) BB(x-0.03, x+0.03, MID, MID+1.1, z-0.03, z+0.03, rail, g, 0.005);
    // top landing onto the terrace, on posts
    BB(9.0, 10.5, WALK-0.12, WALK, 2.55, z0+0.05, deck, g, 0.01);
    for(const z of [2.62, 3.18]) BB(10.4, 10.5, G, WALK-0.12, z-0.05, z+0.05, steel, g, 0.01);
    for(const y of [1.6, 3.6, 5.6]) BB(10.42, 10.48, y-0.04, y+0.04, 2.62, 3.18, steel, g, 0.005);
    BB(10.46, 10.52, WALK, WALK+1.1, 2.57, 2.63, rail, g, 0.005);
    ROD('z', 0.035, 2.6, z0+0.05, WALK+1.08, 10.49, rail, g);
    ROD('x', 0.035, 9.1, 10.49, WALK+1.08, 2.6, rail, g);
    ROD('x', 0.03, 9.1, 10.49, WALK+0.58, 2.6, rail, g);
    BB(9.6, 9.66, WALK, WALK+1.1, 2.57, 2.63, rail, g, 0.005);
  }
  // terrace railing along the lower roof edge (gaps at bridges and the stair)
  function railLine(axis, a0, a1, c, gaps){
    const runs = []; let a = a0;
    gaps.forEach(([g0,g1]) => { runs.push([a, g0]); a = g1; }); runs.push([a, a1]);
    runs.forEach(([r0,r1]) => {
      const len = r1 - r0; if(len < 0.3) return;
      const np = Math.max(2, Math.round(len/1.6)+1), pw = (len-0.1)/(np-1);
      for(let i=0;i<np;i++){
        const p = r0 + 0.05 + i*pw;
        if(axis==='x') BB(p-0.04, p+0.04, WALK, WALK+1.1, c-0.04, c+0.04, rail, K.root, 0.01);
        else BB(c-0.04, c+0.04, WALK, WALK+1.1, p-0.04, p+0.04, rail, K.root, 0.01);
      }
      ROD(axis, 0.035, r0+0.05, r1-0.05, WALK+1.08, c, rail, K.root);
      ROD(axis, 0.03, r0+0.05, r1-0.05, WALK+0.58, c, rail, K.root);
    });
  }
  railLine('x', -10.95, 8.95, 10.95, [[-3.0,-1.0]]);
  railLine('x', -10.95, 8.95, -10.95, [[-3.0,-1.0]]);
  railLine('z', -10.95, 10.95, -10.95, [[-1.0, 1.0]]);
  railLine('z', -10.95, 10.95, 8.95, [[2.5, 3.3]]);

  const uo = WALK - 4.32;   // upper storey datum offset
  for(const f of upFaces){
    const fg = group(0,0,0); fg.rotation.y = f.rot;
    const L = f.zB - f.zA, nb = Math.round(L/2.5), bw = L/nb;
    // pilasters
    for(let i=0;i<=nb;i++){
      const z = f.zA + i*bw + (i===0 ? 0.3 : i===nb ? -0.3 : 0);
      BB(f.d-0.25, f.d+0.12, WALK, UY1, z-0.22, z+0.22, concreteD, fg, 0.03);
    }
    // horizontal string course
    BB(f.d-upIn(6.6+uo)-0.05, f.d-upIn(6.6+uo)+0.1, 6.55+uo, 6.7+uo, f.zA+0.1, f.zB-0.1, concreteD, fg, 0.01);
    for(let i=0;i<nb;i++){
      const z = f.zA + (i+0.5)*bw;
      const dW = f.d - upIn(5.6+uo);
      if(Math.abs(z - f.door) < bw/2){
        steelDoor(fg, f.d - upIn(5.4+uo), f.door, WALK, 1.4, 2.25);
      } else {
        BB(dW-0.06, dW+0.06, 5.0+uo, 6.2+uo, z-0.75, z+0.75, steel, fg, 0.02);            // window frame
        BB(dW-0.05, dW+0.09, 5.1+uo, 6.1+uo, z-0.64, z+0.64, glass, fg, 0.01);            // armoured glass
        BB(dW-0.02, dW+0.03, 5.1+uo, 6.1+uo, z-0.02, z+0.02, steel, fg, 0.005);           // mullion
        BB(dW-0.03, dW+0.25, 4.9+uo, 5.0+uo, z-0.85, z+0.85, concreteD, fg, 0.01);        // sill
        for(const s of [-1,1]) BB(dW, dW+0.1, 5.0+uo, 6.2+uo, z+s*0.82-0.07, z+s*0.82+0.07, odD, fg, 0.01); // shutter rails
        BB(dW, dW+0.35, 6.22+uo, 6.32+uo, z-0.85, z+0.85, odD, fg, 0.01);                 // armoured shutter box
      }
      BB(f.d-upIn(7.25+uo)-0.03, f.d-upIn(7.25+uo)+0.05, 6.95+uo, 7.45+uo, z-bw/2+0.3, z+bw/2-0.3, team, fg, 0.01); // team band
      // high ventilation louvre under the roof slab
      const dL = f.d - upIn(UY1-0.45);
      BB(dL-0.04, dL+0.07, UY1-0.65, UY1-0.25, z-0.5, z+0.5, steel, fg, 0.01);
      for(let k=0;k<2;k++) BB(dL+0.05, dL+0.1, UY1-0.58+k*0.17, UY1-0.52+k*0.17, z-0.45, z+0.45, dark, fg, 0.005);
    }
  }

  // ---------- terrace fighting positions ----------
  bagRing(K.root, 6.1, 8.7, -10.7, -8.0, WALK, 3);
  hmg(K.root, 7.6, WALK, -9.5, -0.6, 0.75);
  bagRing(K.root, 1.1, 3.8, 8.8, 10.75, WALK, 3);
  hmg(K.root, 2.5, WALK, 9.9, -Math.PI/2, 0.75);
  bagRing(K.root, -10.85, -9.65, -7.0, -3.5, WALK, 3);
  bagRing(K.root, -10.85, -9.65, 3.5, 7.0, WALK, 3);

  // ---------- roof equipment ----------
  // roof fighting positions with HMGs (front corners)
  for(const sz of [1,-1]){
    bagRing(K.root, 2.3, 5.2, sz>0?5.3:-8.2, sz>0?8.2:-5.3, RY, 4, 'x0');
    hmg(K.root, 4.1, RY, sz*6.8, sz*-0.5, 0.95);
    BB(2.6, 3.1, RY, RY+0.35, sz*6.0-0.2, sz*6.0+0.2, od, K.root, 0.02);          // ammo cans
    BB(2.6, 3.1, RY+0.35, RY+0.65, sz*6.0-0.2, sz*6.0+0.2, od, K.root, 0.02);
  }
  // stair penthouse
  BB(-3.2, -0.6, RY, RY+2.6, -7.9, -5.3, concrete, K.root, 0.05);
  BB(-3.3, -0.5, RY+2.6, RY+2.8, -8.0, -5.2, concreteD, K.root, 0.04);
  steelDoor(K.root, -0.6, -6.6, RY, 1.1, 2.1);
  BB(-0.65, -0.58, RY+0.6, RY+2.4, -7.8, -7.4, team, K.root, 0.005);
  // HVAC units
  for(const [x, z] of [[-1.5, 1.8], [-5.2, 1.8]]){
    BB(x-1.2, x+1.2, RY, RY+0.15, z-0.9, z+0.9, steel, K.root, 0.02);
    BB(x-1.1, x+1.1, RY+0.15, RY+1.25, z-0.8, z+0.8, white, K.root, 0.04);
    for(const dz of [-0.4, 0.4]){
      CY(0.33, RY+1.25, RY+1.33, x+0.45, z+dz, dark, K.root, 10);
      CY(0.06, RY+1.33, RY+1.36, x+0.45, z+dz, steel, K.root, 6);
    }
    for(let k=0;k<5;k++) BB(x-1.13, x-1.08, RY+0.3+k*0.18, RY+0.38+k*0.18, z-0.7, z+0.7, steel, K.root, 0.005);
    BB(x-0.9, x-0.2, RY+1.25, RY+1.4, z-0.3, z+0.3, steel, K.root, 0.01);
    ROD('x', 0.07, x-3.0+ (x<-3?0:0), x-1.1, RY+0.4, z+0.5, steel, K.root, 6);   // refrigerant line
  }
  // generator exhaust stacks at the rear
  for(const z of [-2.5, 2.5]){
    CY(0.18, RY, RY+2.4, -8.6, z, steel, K.root, 8);
    CY(0.24, RY+2.4, RY+2.6, -8.6, z, dark, K.root, 8);
    BB(-8.9, -8.3, RY, RY+0.4, z-0.3, z+0.3, concreteD, K.root, 0.02);
    for(const y of [RY+0.9, RY+1.8]) BB(-9.3, -8.4, y-0.04, y+0.04, z-0.04, z+0.04, steel, K.root, 0.005);
  }
  // mushroom vents and roof hatches
  for(const [x,z] of [[0.8,-2.5],[0.8,2.5],[-7.5,-1.0],[-3.5,5.5],[1.5,6.0],[-6.0,-3.0]]){
    CY(0.12, RY, RY+0.6, x, z, steel, K.root, 8);
    add(cyl(0.05, 0.3, 0.2, 8), steel, x, RY+0.7, z, K.root);
  }
  for(const [x,z] of [[-1.0,-2.2],[-4.0,-2.2]]){
    BB(x-0.6, x+0.6, RY, RY+0.3, z-0.6, z+0.6, concreteD, K.root, 0.03);
    BB(x-0.5, x+0.5, RY+0.3, RY+0.36, z-0.5, z+0.5, odD, K.root, 0.01);
    BB(x+0.3, x+0.45, RY+0.36, RY+0.42, z-0.05, z+0.05, steel, K.root, 0.005);
  }
  // cable tray from the mast to the penthouse
  BB(-6.3, -3.2, RY+0.3, RY+0.42, -6.9, -6.5, steel, K.root, 0.01);
  for(const x of [-5.8, -4.6, -3.6]) BB(x-0.04, x+0.04, RY, RY+0.3, -6.75, -6.65, steel, K.root, 0.005);

  // satellite dishes
  function dish(x, z, r, tilt, yaw, ph){
    const g = group(x, RY, z); g.rotation.y = yaw;
    BB(-0.5, 0.5, 0, 0.25, -0.5, 0.5, concreteD, g, 0.03);
    CY(0.12, 0.25, ph, 0, 0, steel, g, 8);
    BB(-0.2, 0.2, ph-0.1, ph+0.15, -0.25, 0.25, steel, g, 0.02);
    const hg = group(0, ph+0.2, 0, g); hg.rotation.z = -tilt;
    const pts = []; for(let i=0;i<=8;i++){ const rr = r*i/8; pts.push(new THREE.Vector2(rr, rr*rr/(4*r*0.8))); }
    const d = add(new THREE.LatheGeometry(pts, 16), dishM, 0, 0, 0, hg);
    add(cyl(r*0.18, r*0.12, 0.2, 10), steel, 0, 0.0, 0, hg);
    const fh = r*0.8;
    for(const a of [0, 2.1, 4.2]){
      const sx = Math.cos(a)*r*0.85, sz2 = Math.sin(a)*r*0.85, yy = (r*0.85)*(r*0.85)/(4*r*0.8);
      const len = Math.hypot(sx, fh - yy, sz2);
      const strut = add(cyl(0.02,0.02,len,4), steel, sx/2, (yy+fh)/2, sz2/2, hg);
      strut.lookAt(new THREE.Vector3(0, fh, 0).applyMatrix4(new THREE.Matrix4()));
      strut.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(-sx, fh-yy, -sz2).normalize());
    }
    BB(-0.12, 0.12, fh-0.08, fh+0.18, -0.1, 0.1, dark, hg, 0.02);
    return g;
  }
  dish(-6.3, 5.4, 1.5, 0.75, -0.3, 0.9);
  dish(-2.2, 6.4, 1.1, 0.85, 0.4, 0.8);
  dish(-1.6, -4.6, 0.7, 0.6, -0.8, 0.6);

  // ---------- lattice communications mast ----------
  {
    const mx = -6.8, mz = -6.0, y0 = RY, y1 = RY + 12.8, w = 0.5, yo = y1 - 21.0;
    BB(mx-0.9, mx+0.9, y0, y0+0.35, mz-0.9, mz+0.9, concreteD, K.root, 0.04);
    for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) BB(mx+dx*w-0.05, mx+dx*w+0.05, y0+0.3, y1, mz+dz*w-0.05, mz+dz*w+0.05, steel, K.root, 0.01);
    const nl = 15, lh = (y1-y0-0.5)/nl;
    for(let i=0;i<=nl;i++){
      const y = y0 + 0.5 + i*lh;
      const m = (i >= nl-3 || i === 6 || i === 7) ? team : (i%2 ? white : steel);
      BB(mx-w, mx+w, y-0.04, y+0.04, mz-w-0.04, mz-w+0.04, m, K.root, 0.005);
      BB(mx-w, mx+w, y-0.04, y+0.04, mz+w-0.04, mz+w+0.04, m, K.root, 0.005);
      BB(mx-w-0.04, mx-w+0.04, y-0.04, y+0.04, mz-w, mz+w, m, K.root, 0.005);
      BB(mx+w-0.04, mx+w+0.04, y-0.04, y+0.04, mz-w, mz+w, m, K.root, 0.005);
      if(i < nl){
        const dl = Math.hypot(2*w, lh), da = Math.atan2(lh, 2*w);
        const s = (i%2) ? 1 : -1;
        let b = add(box(dl, 0.04, 0.04, 0.005), steel, mx, y + lh/2, mz-w, K.root); b.rotation.z = s*da;
        b = add(box(dl, 0.04, 0.04, 0.005), steel, mx, y + lh/2, mz+w, K.root); b.rotation.z = -s*da;
        b = add(box(0.04, 0.04, dl, 0.005), steel, mx-w, y + lh/2, mz, K.root); b.rotation.x = s*da;
        b = add(box(0.04, 0.04, dl, 0.005), steel, mx+w, y + lh/2, mz, K.root); b.rotation.x = -s*da;
      }
    }
    // top cap, beacon and whips
    BB(mx-0.6, mx+0.6, y1, y1+0.12, mz-0.6, mz+0.6, steel, K.root, 0.01);
    CY(0.12, y1+0.12, y1+0.4, mx, mz, M(0xc23a22, {emissive:K.lin(0x501008)}), K.root, 8);
    CY(0.03, y1+0.12, y1+2.5, mx+0.45, mz+0.45, steel, K.root, 5);
    CY(0.03, y1+0.12, y1+1.8, mx-0.45, mz-0.45, steel, K.root, 5);
    // side-mounted panel antennas and microwave drum
    for(const [dx,dz,y] of [[1,0,18.5+yo],[-1,0,18.5+yo],[0,1,17.2+yo]]){
      const ax0 = mx+dx*(w-0.02), ax1 = mx+dx*(w+0.25), az0 = mz+dz*(w-0.02), az1 = mz+dz*(w+0.25);
      BB(Math.min(ax0,ax1)-0.05, Math.max(ax0,ax1)+0.05, y-0.05, y+0.05, Math.min(az0,az1)-0.05, Math.max(az0,az1)+0.05, steel, K.root, 0.005);
      BB(mx+dx*(w+0.25)-0.1, mx+dx*(w+0.25)+0.1, y-0.7, y+0.7, mz+dz*(w+0.25)-(dz?0.1:0.2), mz+dz*(w+0.25)+(dz?0.1:0.2), white, K.root, 0.02);
    }
    const drum = add(cyl(0.45, 0.45, 0.3, 12), white, mx, 15.6+yo, mz+w+0.3, K.root); drum.rotation.x = Math.PI/2;
    BB(mx-0.08, mx+0.08, 15.5+yo, 15.7+yo, mz+w-0.04, mz+w+0.18, steel, K.root, 0.005);
    // team banner on a yard arm
    BB(mx+w, mx+w+1.8, 19.6+yo, 19.7+yo, mz-0.05, mz+0.05, steel, K.root, 0.005);
    BB(mx+w+0.15, mx+w+1.75, 18.1+yo, 19.6+yo, mz-0.02, mz+0.02, team, K.root, 0.005);
    // climbing ladder up the mast face
    BB(mx+w+0.04, mx+w+0.1, y0+0.35, y1, mz-0.22, mz-0.17, rail, K.root, 0.005);
    BB(mx+w+0.04, mx+w+0.1, y0+0.35, y1, mz+0.17, mz+0.22, rail, K.root, 0.005);
    for(let y=y0+0.7; y<y1; y+=0.6) BB(mx+w+0.04, mx+w+0.1, y-0.02, y+0.02, mz-0.2, mz+0.2, rail, K.root, 0.005);
  }
}});
