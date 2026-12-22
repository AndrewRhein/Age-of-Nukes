registerVehicle({ id:'office-brutalist', name:'Brutalist Office Block', nation:'United States', role:'Large concrete office, an upside-down stepped pyramid', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  const PI = Math.PI;
  // ---------- materials ----------
  const conc = paint(0xc0b7a8), concL = paint(0xdcd3c2), concD = paint(0x8f887d), tower = paint(0xa39a8c), towerR = paint(0xbcb3a4),
        joint = M(0x78716a), hole = M(0x4a4641), pad = paint(0xa7a298), roofC = paint(0x4d4b49), walk = paint(0x8d857a),
        rust = paint(0x9a5230), frame = M(0x33291f, {roughness:0.6}), unit = paint(0xc9c8c0), unitD = M(0x4e5051), gal = M(0x9ba1a2, {roughness:0.6}),
        lit = M(0xffd98c, {emissive:0x6a4310}), sky = M(0x8cc3d6, {roughness:0.25}), white = M(0xf3efe4);
  const glass = [0x1c2f38, 0x28454f, 0x3a6170, 0x20383f].map(c => M(c, {roughness:0.3}));
  const cache = {}, B = (w,h,d) => cache[[w,h,d]] || (cache[[w,h,d]] = new THREE.BoxGeometry(w,h,d));
  // side profile (x,y) extruded across z, centred on z = 0
  function prof(pts, depth){ const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))), {depth, bevelEnabled:false}); g.translate(0,0,-depth/2); return g; }
  // four sides: local +x points out of the wall, local z runs along it. side 0 = street front, 2 = rear
  const S = [0,1,2,3].map(k => { const g = group(); g.rotation.y = k*PI/2; return g; });

  // ---------- pad ----------
  add(box(36,.3,36,.05), pad, 0,.15,0);
  for(let i=-6;i<=6;i++){ add(B(35.6,.05,.08), joint, 0,.305,i*2.7); add(B(.08,.05,35.6), joint, i*2.7,.307,0); }

  // ---------- dimensions: each storey reaches further out than the one below ----------
  const LOB = 5.5, FH = 4.2, W = [12.1, 13.2, 14.3, 15.4, 16.5, 17.6], PITCH = 2.9, SL = 1.05, L0 = 1.15;
  const YT = LOB + FH*W.length;                    // roof slab level
  const TC = 13, TH = 2.6, TI = TC-TH;           // corner tower centre, half width, inner face

  // lobby: dark glass behind heavy raked piers
  add(B(20.9, LOB-.2, 20.9), frame, 0, LOB/2+.1, 0);
  const pier = prof([[9.2,.3],[9.75,.3],[10.8,LOB+.05],[9.2,LOB+.05]], .75);
  S.forEach((g0,s) => { const g = group(L0,0,0,g0); for(let i=-3;i<=3;i++){
      if(s!==2 || Math.abs(i)>1){ add(B(.12,2.9,2.1), (i*3+s*5)%4===0 ? lit : glass[(i+s+8)%4], 9.36, 2.05, i*PITCH, g); add(B(.12,1.5,2.1), glass[(i+s+9)%4], 9.36, 4.4, i*PITCH, g); add(B(.2,.14,2.15), concD, 9.38, 3.58, i*PITCH, g); }
      if(i<3 && !((s===0||s===2) && (i===-1||i===0))) add(pier, concL, 0,0,(i+.5)*PITCH, g); }
    add(B(.5,.45,17), concD, 9.4,.5,0, s===0||s===2 ? group(0,-.2,0,g) : g); });

  // ---------- office storeys ----------
  W.forEach((h,k) => {
    const y = LOB + k*FH, hn = W[k+1] || h+.35, top = k===W.length-1, core = h-1.15;
    add(box(2*h, SL, 2*h, .06), k%2 ? conc : concL, 0, y+SL/2, 0);                  // thick floor slab
    add(B(2*h-.5,.12,2*h-.5), concD, 0, y-.05, 0);                                   // soffit shadow step
    add(B(2*core, FH-SL+.04, 2*core), frame, 0, y+SL+(FH-SL)/2, 0);
    const free = h > 15.8, lim = free ? h-1.9 : TI-.2;                               // the two top storeys wrap round the towers
    const n = Math.floor(lim/PITCH - (free?-.5:.0)), GH = FH-SL;
    const fin = prof([[core-.05,y+SL-.03],[h-.12,y+SL-.03],[hn-.3,y+FH+.03],[core-.05,y+FH+.03]], .5);
    const sill = prof([[core,y+SL-.02],[h-.3,y+SL-.02],[h-.3,y+SL+.1],[core,y+SL+.95]], PITCH-.48);
    const beam = B(.4,.42,PITCH-.46);
    const lintX = h-.12 + (hn-.18-h)*.85 - .3;
    S.forEach((g,s) => {
      for(let i=-n;i<=n;i++){ const z = i*PITCH;
        const v = (i*7+s*3+k*5+60)%11, c = free ? Math.max(core, TC+TH+.06) : core;
        add(B(.12,GH-.5,PITCH-.6), v===4 ? lit : glass[v%4], c+.06, y+SL+GH/2+.2, z, g);
        add(B(.14,GH-.5,.1), concD, c+.12, y+SL+GH/2+.2, z, g);
        add(B(.14,.1,PITCH-.6), concD, c+.13, y+SL+1.35, z, g);
        add(sill, glass[(v+1)%4], 0,0,z, g);                                            // sloped glazing at the foot of each coffer
        add(beam, k%2 ? concL : conc, lintX, y+FH-.2, z, g);                        // coffer head
        add(B(.1, SL-.24, .08), joint, h, y+SL/2, z+PITCH/2, g);                     // slab panel joint
        for(const t of [-.6,.6]) add(B(.09,.13,.13), hole, h, y+SL/2, z+t, g);       // form-tie holes
      }
      const m = n;
      if(!free) for(const e of [-1,1]) add(fin, concL, 0,0,e*(n+.5)*PITCH, g);
      for(let i=-m;i<m;i++) add(fin, concL, 0,0,(i+.5)*PITCH, g);
      if(free){ // solid mitred corner block
        const z0 = (n+.5)*PITCH-.25, z1 = h-.15; add(prof([[core-.05,y+SL-.03],[h-.12,y+SL-.03],[hn-.3,y+FH+.03],[core-.05,y+FH+.03]], z1-z0), conc, 0,0,(z0+z1)/2, g).geometry; add(prof([[core-.05,y+SL-.03],[h-.12,y+SL-.03],[hn-.3,y+FH+.03],[core-.05,y+FH+.03]], .5), concL, 0,0,-(n+.5)*PITCH, g);
      }
    });
  });

  // ---------- roof slab, parapet with the team band ----------
  const RH = 17.65, PH = 1.75;
  add(box(2*RH,.5,2*RH,.05), concL, 0, YT+.2, 0);
  add(B(2*RH-1.2,.14,2*RH-1.2), roofC, 0, YT+.48, 0);
  const YR = YT+.55;
  S.forEach((g,s) => {
    add(B(.62,PH,2*RH-(s%2?1.24:0)), conc, RH-.31, YT+.4+PH/2, 0, g);
    add(B(.9,.26,2*RH-(s%2?1.8:0)+(s%2?0:.1)), concL, RH-.4, YT+.4+PH+.1, 0, g);
    for(let i=-5;i<=5;i++) add(B(.1,1.15,2.45), team, RH+.01, YT+.4+PH/2-.02, i*PITCH, g);
    for(let i=-6;i<6;i++) add(B(.14,PH,.34), concL, RH+.0, YT+.4+PH/2, (i+.5)*PITCH, g);
  });

  // ---------- corner stair towers ----------
  const T0 = .3, TA = YT+4.6, TBt = YT+2.7;                                           // high outer edge, low inner edge
  const shaft = prof([[-TH,T0],[TH,T0],[TH,TA],[-TH,TBt]], 2*TH);
  const slope = Math.atan2(TA-TBt, 2*TH), SLn = Math.hypot(TA-TBt, 2*TH);
  [0,1,2,3].forEach(k => {
    const g = group(); g.rotation.y = k*PI/2; const t = group(TC,0,TC,g);
    add(shaft, tower, 0,0,0,t);
    add(B(2*TH+.35,.9,2*TH+.35), concD, 0,.72,0,t);
    // sloping cap: concrete rim, team-colour roof
    const cap = group(0,(TA+TBt)/2,0,t); cap.rotation.z = slope;
    add(B(SLn+.5,.34,2*TH+.5), concL, 0,.12,0,cap);
    add(B(SLn-.7,.14,2*TH-.7), team, 0,.33,0,cap);
    add(B(SLn-1.9,.1,2*TH-1.9), team, 0,.42,0,cap);
    // four faces: board-marked ribs with a deep stair-window slot between them
    for(let f=0;f<4;f++){ const w = group(0,0,0,t); w.rotation.y = f*PI/2; const out = f===0||f===3;   // f0 = +x, f3 = +z: the outside faces
      const hi = out ? YT-FH*2+.1 : LOB+.1;                                            // ribs stop under the storey that swallows the tower
      if(out){
        for(const z of [-2.3,-1.75,-1.2,1.2,1.75,2.3]) add(B(.34,hi-1.1,.3), towerR, TH+.1, 1.1+(hi-1.1)/2, z, w);
        add(B(.1,hi-2.6,1.5), frame, TH+.02, 2.2+(hi-2.6)/2, 0, w);
        const n = 13, p = (hi-2.5)/n; for(let i=0;i<n;i++){ add(B(.14,1.12,1.25), i%5===(k+f)%5 ? lit : glass[(i+k)%4], TH+.05, 2.9+i*p, 0, w); add(B(.4,.22,1.8), concL, TH+.14, 3.62+i*p, 0, w); }
      }
      // part above the roof
      const lo = YR, tp = f===0 ? TA : f===2 ? TBt : TBt+.6;
      for(let i=-3;i<=3;i++) add(B(.22, tp-lo-.7, .3), towerR, TH+.06, lo+(tp-lo-.7)/2, i*.76, w);
    }
    // roof door on the inner face
    add(B(.2,2.1,1.2), rust, -TH-.18, YR+1.05, 0, t); add(B(.7,.14,1.7), concL, -TH-.3, YR+2.2, 0, t); add(B(.16,.16,.16), lit, -TH-.32, YR+2.05, .75, t);
  });

  // ---------- entrance: raked concrete portal and slab canopy ----------
  { const g = S[0];
    const wall = prof([[9.3,.3],[13.2,.3],[16.9,4.3],[16.9,5.2],[9.3,5.2]], .8);
    for(const z of [-3.6,3.6]) add(wall, conc, 0,0,z,g);
    add(B(8.3,.9,9.2), concL, 13.2,5.0,0,g); add(B(.12,.6,8.6), team, 17.36,5.0,0,g);
    for(const z of [-2.4,-.8,.8,2.4]) for(const x of [11.2,13,14.8]) add(B(.7,.08,.7), lit, x,4.53,z,g);
    { const d = group(L0,0,0,g); add(B(.3,3.6,6.4), frame, 9.5,2.1,0,d);
    for(let i=-2;i<=2;i++){ add(B(.12,2.6,1.05), i%2?lit:glass[2], 9.68,1.65,i*1.25,d); add(B(.1,.8,.06), gal, 9.8,1.5,i*1.25+.35,d); }
    add(B(.14,.7,6), glass[1], 9.68,3.5,0,d); add(B(.2,.12,6.3), concD, 9.7,3.06,0,d); }
    for(let i=0;i<3;i++) add(B(4.6-i*1.1,.14,6.3), i%2?concL:walk, 13-i*.5,.37+i*.12,0,g);
  }
  // rear loading doors
  { const g = group(L0,0,0,S[2]); add(B(.8,4.6,8.6), conc, 9.6,2.6,0,g);
    for(const z of [-2.1,2.1]){ add(B(.14,3.3,3.3), rust, 10.02,2,z,g); for(let i=0;i<8;i++) add(B(.1,.08,3.2), frame, 10.08,.7+i*.4,z,g); }
    add(B(1.6,.3,8.6), concL, 10.4,4.1,0,g); for(const z of [-4,0,4]) add(B(.25,.3,.3), lit, 10.12,3.75,z,g); }

  // ---------- roof: big waffle skylight in the middle ----------
  const WQ = 7.2, NC = 4, CP = 2*WQ/NC;
  add(box(2*WQ+1.6,.7,2*WQ+1.6,.06), concD, 0,YR+.33,0);
  add(B(2*WQ,.2,2*WQ), frame, 0,YR+.72,0);
  for(let i=0;i<=NC;i++){ const p = -WQ+i*CP; add(B(2*WQ+.9,1.7,.7), concL, 0,YR+1.1,p); add(B(.7,1.66,2*WQ+.9), concL, p,YR+1.1,0); }
  { const pyr = new THREE.ConeGeometry((CP-.8)/Math.SQRT2, 1.7, 4), ridge = new THREE.BoxGeometry(.09,.09,2.72);
    for(let i=0;i<NC;i++) for(let j=0;j<NC;j++){ const x = -WQ+(i+.5)*CP, z = -WQ+(j+.5)*CP;
      add(pyr, (i+j)%3 ? sky : glass[2], x, YR+2.15, z).rotation.y = PI/4;
      add(B(CP-.7,.9,CP-.7), concD, x, YR+.9, z);
      for(let q=0;q<4;q++){ const c = group(x,YR+2.15,z); c.rotation.y = PI/4+q*PI/2; const r = add(ridge, white, 0,.03,(CP-.8)/Math.SQRT2/2, c); r.rotation.x = Math.atan2(1.7,(CP-.8)/Math.SQRT2); r.scale.z = Math.hypot(1.7,(CP-.8)/Math.SQRT2)/2.72; } } }

  // light cannons (raked concrete hoods) on the two long sides, plant on the other two
  const hood = prof([[-1,0],[1,0],[1,1.2],[-.4,2.6],[-1,2.6]], 1.9);
  for(const s of [1,3]) for(let i=-3;i<=3;i++){ const c = group(12.2,YR,i*2.45,S[s]); add(hood, concL, 0,-.05,0,c);
    const p = add(B(1.6,.12,1.4), sky, .32,1.93,0,c); p.rotation.z = -PI/4; add(B(.1,1.5,1.3), joint, -1.02,1.2,0,c); }
  const fanG = cyl(.72,.72,.24,14), fanD = cyl(.6,.6,.04,14), blade = new THREE.BoxGeometry(1.15,.06,.18), hub = cyl(.16,.16,.14,8);
  for(const s of [0,2]) for(const z of [-5.2,0,5.2]){ const c = group(12.3,YR,z,S[s]);
    add(B(2.6,.25,4.3), unitD, 0,.12,0,c); add(box(2.2,1.5,4,.06), unit, 0,.95,0,c);
    for(const t of [-1.05,1.05]){ add(fanG, gal, 0,1.8,t,c); add(fanD, unitD, 0,1.92,t,c); for(let i=0;i<3;i++) add(blade, gal, 0,1.96,t,c).rotation.y = i*PI/3; add(hub, unitD, 0,1.98,t,c); }
    for(const e of [-1,1]) for(let j=0;j<4;j++) add(B(.08,.09,3.6), unitD, e*1.12,.5+j*.28,0,c);
    add(B(2.6,.45,.7), gal, -1.9,.5,0,c); }
  // walkway slabs, vents and roof lights along the parapet
  S.forEach((g,s) => {
    for(let i=-4;i<=4;i++) add(B(1.1,.08,1.9), walk, 15.2,YR+.02,i*2.05,g);
    for(const z of [-7.9,7.9]){ add(cyl(.2,.2,1.1,10), gal, 10.4,YR+.5,z,g); add(cyl(.36,.36,.14,10), unitD, 10.4,YR+1.1,z,g); }
    for(let i=-6;i<=6;i++) add(B(.07,.6,.07), mats.steel, RH-.45, YT+PH+.9, i*1.4, g);
    for(const y of [.95,1.2]) add(B(.07,.06,17), mats.steel, RH-.45, YT+PH+y, 0, g);
  });
}});
