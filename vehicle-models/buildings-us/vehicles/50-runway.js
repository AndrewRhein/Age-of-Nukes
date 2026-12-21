// Runway — modern US military airfield, one complete short runway piece.
// 80 m long along Z (z = -40..+40), 30 m wide (x = -15..+15). Landing toward +Z uses the green end (z = -40).
registerVehicle({ id:'runway', name:'Runway', nation:'United States', role:'Lets aircraft land and take off', build(K){
  const {THREE, add, box, cyl, M, paint, mats} = K;
  const team = mats.team;

  // ---------- materials ----------
  const mBase   = paint(0x6a685b);            // graded gravel/earth pad
  const mJoint  = M(0x33332f);                // joint sealant under the slab gaps
  const mConc   = paint(0x8d8b84);            // weathered runway concrete
  const mConcB  = paint(0x86847d);            // slightly different panel tone
  const mShoul  = paint(0xa6a49b);            // lighter paved shoulders
  const mStrip  = paint(0x7a7871);            // end strips (overrun asphalt)
  const mGroove = M(0x75736d);                // saw-cut grooves
  const mWhite  = M(0xeeeeea, {roughness:0.8});
  const mYellow = M(0xd9ad2b, {roughness:0.8});
  const mSkid   = [M(0x4a4844), M(0x575550), M(0x63615c), M(0x403f3b)];
  const mPatch  = paint(0x99978f);           // newer concrete repairs
  const mCrack  = M(0x3e3d39);                // crack sealant
  const mGreen  = M(0x3fe07a, {roughness:0.3, emissive:new THREE.Color(0x0b4a22)});
  const mRed    = M(0xe0392a, {roughness:0.3, emissive:new THREE.Color(0x4a0d08)});
  const mAmber  = M(0xf0b43a, {roughness:0.3, emissive:new THREE.Color(0x4a3008)});
  const mLens   = M(0xf6f3e6, {roughness:0.3, emissive:new THREE.Color(0x3a382c)});
  const mPadC   = paint(0x9c9a92);            // small cast concrete pads
  const mGrate  = M(0x2b2b2b, {roughness:0.6});
  const steel = mats.steel, dark = mats.dark;

  // ---------- key heights ----------
  const B0 = 0.10;        // top of base pad
  const T  = 0.22;        // top of runway concrete
  const S  = 0.18;        // top of shoulders / end strips
  const HW = 11;          // runway half width (concrete)
  const CZ = 38.6;        // concrete runs z = -CZ..CZ

  // areas kept clear of handholes / drains (PAPI rows, arresting gear pits)
  const keep = [];
  const clear = (x, z, r) => keep.every(([x0,x1,z0,z1]) => x + r < x0 || x - r > x1 || z + r < z0 || z - r > z1);
  for(const e of [-1,1]){
    const sd = -e;
    keep.push(sd > 0 ? [11.8, 15, e*15.25 - 1.8, e*15.25 + 1.8] : [-15, -11.8, e*15.25 - 1.8, e*15.25 + 1.8]);
    keep.push([-15, -11.2, e*5.25 - 0.8, e*5.25 + 0.8], [11.2, 15, e*5.25 - 0.8, e*5.25 + 0.8]);
  }

  // ---------- base, slab, shoulders ----------
  add(box(30, B0, 80, 0.03), mBase, 0, B0/2, 0).name = 'base pad';
  add(new THREE.BoxGeometry(HW*2, 0.09, CZ*2), mJoint, 0, B0 + 0.045, 0).name = 'joint bed';
  const COLS = 4, ROWS = 13, gap = 0.08;
  const pw = (HW*2)/COLS, pl = (CZ*2)/ROWS;
  const panels = [];
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const x = -HW + pw*(c+0.5), z = -CZ + pl*(r+0.5);
    add(box(pw-gap, T-B0, pl-gap, 0.03), (r+c)%3===1 ? mConcB : mConc, x, (T+B0)/2, z).name = 'panel';
    panels.push([x, z]);
  }
  // shoulders, in segments
  const SEG = 6, sl = (CZ*2)/SEG;
  for(const sd of [-1,1]) for(let i=0;i<SEG;i++){
    add(box(3.5, S-B0, sl-0.06, 0.02), mShoul, sd*12.75, (S+B0)/2, -CZ + sl*(i+0.5)).name = 'shoulder';
  }
  // end strips (overrun) carrying the threshold / end light rows
  for(const e of [-1,1]) add(box(29, S-B0, 40-CZ-0.02, 0.02), mStrip, 0, (S+B0)/2, e*(CZ + (40-CZ)/2)).name = 'end strip';

  // ---------- grooves (saw-cut, transverse) ----------
  const gStep = 0.5;
  for(const [x,z] of panels){
    const n = Math.floor((pl-0.4)/gStep);
    for(let k=0;k<n;k++){
      const gz = z - (n-1)*gStep/2 + k*gStep;
      add(new THREE.BoxGeometry(pw-0.4, 0.008, 0.05), mGroove, x, T+0.0, gz);
    }
  }

  // ---------- paint markings (all sit on the concrete top) ----------
  const MH = 0.017, MY = T - 0.005 + MH/2;     // marking slab: 0.215..0.232
  const mark = (w, d, x, z, mat=mWhite) => { const m = add(new THREE.BoxGeometry(w, MH, d), mat, x, MY, z); m.name='marking'; return m; };

  // edge lines (full length both sides)
  for(const sd of [-1,1]) mark(0.4, CZ*2-0.1, sd*(HW-0.55), 0);
  // centreline dashes
  for(let k=0;k<10;k++) mark(0.45, 3, 0, -22.5 + 5*k);

  // 7-segment style runway designators
  const SEGS = { '0':'abcdef', '2':'abged', '7':'abc', '9':'abcdfg' };
  function digit(ch, cu, cz, dir){
    // cu = centre along reader-right axis, cz = centre along runway; dir = +1 reader faces +z
    const W = 3, L = 5, s = 0.6;
    const put = (u, v, wu, lv) => mark(wu, lv, -dir*(cu+u), cz + dir*v).name = 'designator';
    for(const g of SEGS[ch]){
      if(g==='a') put(0,  L/2 - s/2, W, s);
      if(g==='g') put(0,  0,         W, s);
      if(g==='d') put(0, -L/2 + s/2, W, s);
      if(g==='b') put( W/2 - s/2,  L/4, s, L/2);
      if(g==='c') put( W/2 - s/2, -L/4, s, L/2);
      if(g==='f') put(-W/2 + s/2,  L/4, s, L/2);
      if(g==='e') put(-W/2 + s/2, -L/4, s, L/2);
    }
  }

  function runwayEnd(e){
    // e = -1 : threshold end at z = -40 (aircraft land toward +z); e = +1 mirrored far end
    const Z = v => e * v;               // v measured from runway centre toward this end
    const dir = -e;                     // reading direction of an aircraft landing over this end
    // threshold bar
    mark(HW*2 - 0.3, 0.6, 0, Z(38.1));
    // piano keys: 4 each side of the centreline
    for(const sd of [-1,1]) for(let k=0;k<4;k++) mark(1.5, 6, sd*(1.9 + k*2.45), Z(34.4));
    // designator (two digits)
    const num = e < 0 ? '09' : '27';
    digit(num[0], -2.3, Z(27.5), dir);
    digit(num[1],  2.3, Z(27.5), dir);
    // touchdown zone: 3 bars, aiming point blocks, 2 bars
    for(const sd of [-1,1]){
      for(let k=0;k<3;k++) mark(0.6, 2.5, sd*(2.7 + k*1.0), Z(21.75));
      mark(3, 6.5, sd*3.7, Z(15.25));
      for(let k=0;k<2;k++) mark(0.6, 2.5, sd*(2.7 + k*1.0), Z(8.75));
    }
  }
  runwayEnd(-1); runwayEnd(1);

  // ---------- weathering on the slab: sealed cracks and repair patches ----------
  let wseed = 5; const wr = () => (wseed = (wseed*16807) % 2147483647) / 2147483647;
  panels.forEach(([x,z], i) => {
    if(i % 3 === 0){
      // a sealed crack wandering across part of the panel
      let cx = x + (wr()-0.5)*pw*0.5, cz = z - pl*0.35, ang = (wr()-0.5)*0.8;
      for(let k=0;k<4;k++){
        const len = 0.9 + wr()*0.8;
        const nx = cx + Math.sin(ang)*len, nz = cz + Math.cos(ang)*len;
        const c = add(new THREE.BoxGeometry(0.05, 0.01, len + 0.05), mCrack, (cx+nx)/2, T + 0.0, (cz+nz)/2);
        c.rotation.y = ang; c.name = 'sealed crack';
        cx = nx; cz = nz; ang += (wr()-0.5)*1.1;
        if(Math.abs(cx - x) > pw/2 - 0.5 || Math.abs(cz - z) > pl/2 - 1.6) break;
      }
    }
    if(i % 4 === 2){
      add(new THREE.BoxGeometry(0.8 + wr()*1.2, 0.012, 0.8 + wr()*1.4), mPatch, x + (wr()-0.5)*pw*0.5, T, z + (wr()-0.5)*pl*0.5).name = 'repair patch';
    }
  });

  // ---------- rubber skid marks in both touchdown zones ----------
  let seed = 11; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  for(const e of [-1,1]){
    for(let i=0;i<150;i++){
      const track = (i%2 ? 1 : -1) * (1.6 + (rnd()-0.5)*1.1);          // main gear tracks either side of centre
      const v = 6 + Math.pow(rnd(), 0.7) * 20;                            // densest near the aiming point
      const len = 0.8 + rnd()*2.6, w = 0.1 + rnd()*0.22;
      const m = add(new THREE.BoxGeometry(w, 0.012, len), mSkid[i%4], track, T - 0.005 + 0.006, e*v);
      m.rotation.y = (rnd()-0.5)*0.035; m.name = 'skid mark';
    }
  }

  // ---------- inset lights (centreline and touchdown zone barettes) ----------
  function inset(x, z, lens){
    add(cyl(0.15, 0.15, 0.022, 10), dark, x, T + 0.006, z).name = 'inset light';
    add(new THREE.BoxGeometry(0.12, 0.02, 0.05), lens, x, T + 0.024, z - 0.03).name = 'inset lens';
    add(new THREE.BoxGeometry(0.12, 0.02, 0.05), lens === mLens ? mLens : mRed, x, T + 0.024, z + 0.03).name = 'inset lens';
  }
  for(let k=0;k<25;k++){ const z = -36 + k*3; inset(0.55, z, Math.abs(z) > 27 ? mRed : mLens); }
  for(const e of [-1,1]) for(let r=0;r<8;r++){
    const z = e*(29 - r*3);
    for(const sd of [-1,1]) for(let k=0;k<3;k++) inset(sd*(6.1 + k*0.6), z, mLens);
  }

  // ---------- elevated runway edge lights + cable handholes ----------
  function elevated(x, y, z, lens, baseMat, h=0.36){
    add(cyl(0.26, 0.28, 0.05, 12), mPadC, x, y + 0.02, z).name = 'light pad';
    add(cyl(0.15, 0.16, 0.09, 12), baseMat, x, y + 0.085, z).name = 'light can';
    for(let b=0;b<4;b++){ const a = b*Math.PI/2 + Math.PI/4; add(cyl(0.022, 0.022, 0.03, 6), steel, x + Math.cos(a)*0.12, y + 0.14, z + Math.sin(a)*0.12).name = 'can bolt'; }
    add(cyl(0.06, 0.06, 0.06, 8), dark, x, y + 0.155, z).name = 'frangible coupling';
    add(cyl(0.035, 0.035, h, 8), steel, x, y + 0.18 + h/2, z).name = 'light stem';
    add(cyl(0.1, 0.09, 0.04, 10), dark, x, y + 0.18 + h + 0.015, z).name = 'lens holder';
    add(cyl(0.1, 0.1, 0.15, 10), lens, x, y + 0.18 + h + 0.105, z).name = 'lens';
    add(new THREE.ConeGeometry(0.11, 0.08, 10), dark, x, y + 0.18 + h + 0.215, z).name = 'light cap';
  }
  let li = 0;
  for(const sd of [-1,1]) for(let k=0;k<26;k++){
    const z = -37.5 + k*3;
    const lens = Math.abs(z) > 33 ? mAmber : mLens;
    elevated(sd*11.6, S, z, lens, (k%3===0) ? team : steel);
    // cable handhole beside each light
    if(clear(sd*12.5, z, 0.3)){
      add(box(0.55, 0.05, 0.55, 0.01), mPadC, sd*12.5, S + 0.015, z).name = 'handhole';
      add(new THREE.BoxGeometry(0.42, 0.02, 0.42), steel, sd*12.5, S + 0.045, z).name = 'handhole lid';
      add(new THREE.BoxGeometry(0.16, 0.012, 0.05), dark, sd*12.5, S + 0.058, z).name = 'lid lift slot';
    }
    li++;
  }

  // ---------- threshold (green) and runway end (red) light bars with wing bars ----------
  for(const e of [-1,1]){
    const z = e*39.3, lens = e < 0 ? mGreen : mRed;
    for(let k=0;k<15;k++) elevated(-10.5 + k*1.5, S, z, lens, steel, 0.16);
    for(const sd of [-1,1]) for(let k=0;k<4;k++) elevated(sd*(11.9 + k*0.8), S, z, lens, k===0 ? team : steel, 0.16);
  }

  // ---------- PAPI: four light units beside each touchdown zone ----------
  function papi(e){
    // e = -1: units on +x side facing -z (approach from z<-40); e = +1: on -x side facing +z
    const sd = -e, zc = e*15.25, face = e;          // face: -1 lenses look toward -z
    for(let k=0;k<4;k++){
      const x = sd*(12.2 + k*0.72);
      add(box(0.62, 0.08, 1.05, 0.02), mPadC, x, S + 0.03, zc).name = 'papi pad';
      for(const fz of [-0.32, 0.32]) for(const fx of [-0.2, 0.2]){
        add(box(0.12, 0.02, 0.12, 0.005), steel, x+fx, S + 0.075, zc+fz).name = 'papi foot';
        add(cyl(0.028, 0.028, 0.26, 6), steel, x+fx, S + 0.2, zc+fz).name = 'papi leg';
      }
      const hy = S + 0.33 + 0.22;
      add(box(0.56, 0.44, 0.92, 0.04), team, x, hy, zc).name = 'papi housing';
      add(box(0.6, 0.05, 0.96, 0.02), steel, x, hy + 0.245, zc).name = 'papi lid';
      add(box(0.28, 0.04, 0.05, 0.01), dark, x, hy + 0.285, zc).name = 'papi handle';
      // front hood and twin lenses
      add(box(0.6, 0.04, 0.2, 0.01), steel, x, hy + 0.2, zc + face*0.55).name = 'papi hood';
      for(const hx of [-0.28, 0.28]) add(new THREE.BoxGeometry(0.03, 0.3, 0.18), steel, x+hx, hy + 0.05, zc + face*0.55).name = 'papi hood cheek';
      add(new THREE.BoxGeometry(0.02, 0.1, 0.18), mWhite, x + sd*0.285, hy + 0.08, zc).name = 'papi data plate';
      for(const fz of [-0.32, 0.32]) for(const fx of [-0.2, 0.2]) add(cyl(0.045, 0.045, 0.04, 6), dark, x+fx, S + 0.25, zc+fz).name = 'papi leveling nut';
      for(const lx of [-0.13, 0.13]){
        const ring = add(cyl(0.11, 0.11, 0.05, 12), dark, x+lx, hy - 0.02, zc + face*0.475); ring.rotation.x = Math.PI/2; ring.name = 'papi bezel';
        const ln = add(cyl(0.085, 0.085, 0.03, 12), lx < 0 ? mRed : mLens, x+lx, hy - 0.02, zc + face*0.505); ln.rotation.x = Math.PI/2; ln.name = 'papi lens';
      }
      // rear junction box and conduit down to the pad
      add(box(0.3, 0.22, 0.12, 0.02), dark, x, hy - 0.05, zc - face*0.52).name = 'papi junction box';
      add(cyl(0.03, 0.03, 0.38, 6), steel, x, S + 0.25, zc - face*0.52).name = 'papi conduit';
    }
    // power / control cabinet behind the row
    const cx = sd*14.35, cz = zc - face*1.2;
    add(box(0.8, 0.08, 0.7, 0.02), mPadC, cx, S + 0.03, cz).name = 'cabinet pad';
    add(box(0.55, 0.75, 0.45, 0.03), team, cx, S + 0.07 + 0.375, cz).name = 'papi cabinet';
    add(box(0.6, 0.04, 0.5, 0.01), steel, cx, S + 0.07 + 0.77, cz).name = 'cabinet roof';
    add(new THREE.BoxGeometry(0.02, 0.55, 0.32), steel, cx - sd*0.28, S + 0.07 + 0.38, cz).name = 'cabinet door';
    add(new THREE.BoxGeometry(0.03, 0.12, 0.03), dark, cx - sd*0.3, S + 0.07 + 0.4, cz + 0.1).name = 'cabinet latch';
  }
  papi(-1); papi(1);

  // ---------- BAK-12 style arresting cable across each end ----------
  for(const e of [-1,1]){
    const z = e*5.25;
    for(const sd of [-1,1]) for(const ux of [2.75, 8.25]){
      const d = add(cyl(0.65, 0.65, MH, 20), mYellow, sd*ux, MY, z); d.name = 'cable disc';
    }
    const cy = T + 0.11;
    const cab = add(cyl(0.03, 0.03, 23.4, 6), dark, 0, cy, z); cab.rotation.z = Math.PI/2; cab.name = 'arresting cable';
    for(let k=0;k<12;k++){
      const x = -10.45 + k*1.9;
      const d = add(new THREE.TorusGeometry(0.12, 0.045, 6, 12), mats.rubber, x, T + 0.165, z); d.rotation.y = Math.PI/2; d.name = 'cable donut';
    }
    for(const sd of [-1,1]){
      // deck sheave housing at the runway edge, tape run to a covered absorber pit
      add(box(0.9, 0.22, 0.7, 0.04), steel, sd*11.75, S + 0.11, z).name = 'sheave housing';
      add(cyl(0.22, 0.22, 0.12, 12), dark, sd*11.75, S + 0.28, z).name = 'sheave cover';
      add(box(2.6, 0.12, 1.4, 0.03), mPadC, sd*13.45, S + 0.06, z).name = 'absorber pit';
      for(let k=0;k<4;k++){
        add(new THREE.BoxGeometry(0.58, 0.03, 1.2), steel, sd*(12.4 + k*0.62), S + 0.13, z).name = 'pit cover plate';
        for(const hz of [-0.4, 0.4]) add(new THREE.BoxGeometry(0.16, 0.025, 0.05), dark, sd*(12.4 + k*0.62), S + 0.155, z + hz).name = 'pit lift handle';
      }
      add(new THREE.BoxGeometry(0.9, 0.02, 0.14), dark, sd*12.45, S + 0.155, z - 0.2).name = 'purchase tape';
      add(new THREE.BoxGeometry(0.9, 0.02, 0.14), dark, sd*12.45, S + 0.155, z + 0.2).name = 'purchase tape';
    }
  }

  // ---------- drain inlets along the outer edge ----------
  for(const sd of [-1,1]) for(let k=0;k<12;k++){
    const z = -33 + k*6;
    if(!clear(sd*14.75, z, 0.5)) continue;
    add(box(0.46, 0.08, 0.9, 0.01), mPadC, sd*14.75, B0 + 0.03, z).name = 'drain frame';
    add(new THREE.BoxGeometry(0.3, 0.02, 0.74), mGrate, sd*14.75, B0 + 0.075, z).name = 'drain grate';
  }
}});
