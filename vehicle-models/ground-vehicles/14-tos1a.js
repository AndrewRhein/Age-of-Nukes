// TOS-1A Solntsepyok — heavy thermobaric MRL on a T-72 chassis
registerVehicle({ id:'tos1a', nation:'Russia', name:'TOS-1A Solntsepyok', role:'Heavy thermobaric rocket launcher on a tank chassis', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const {steel, dark, rubber, track, pad, glass, lamp, red, brass, canvas, olive} = mats;

  // ---------- materials ----------
  const CAMO = ['#556139', '#a8956a', '#2e2a20'];
  const hullC = camo(CAMO, {scale:1.5, seed:11});
  const boxC  = camo(CAMO, {scale:1.6, seed:23});
  const ttC   = camo(CAMO, {scale:1.6, seed:5});
  const green = paint(0x535e37);
  const seam  = M(0x2b2f22);
  const eraM  = paint(0x56613a);
  const wheelM = paint(0x4b5532);
  const hubM  = M(0x2f3327);
  const cableM = M(0x4a4a42);
  const wood  = M(0x6b5236);
  const drumM = paint(0x4f5934);
  const white = M(0xe6e4da);

  // ---------- small helpers ----------
  const Y = new THREE.Vector3(0,1,0);
  function rod(a, b, r, mat, parent, seg=8){           // cylinder between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A), len = d.length();
    const m = add(cyl(r, r, len, seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, parent);
    m.quaternion.setFromUnitVectors(Y, d.normalize());
    return m;
  }
  const cX = (r, l, x, y, z, mat, p, s=10) => { const m = add(cyl(r,r,l,s), mat, x, y, z, p); m.rotation.z = Math.PI/2; return m; };
  const cZ = (r, l, x, y, z, mat, p, s=10) => { const m = add(cyl(r,r,l,s), mat, x, y, z, p); m.rotation.x = Math.PI/2; return m; };

  // ---------- hull (T-72) ----------
  const DECK = 1.68;
  const GL = Math.atan(0.70/1.70);                    // upper glacis slope from horizontal
  const glY = x => DECK - (x - 1.75) * (0.70/1.70);   // glacis surface height
  // lower hull between the tracks
  extrude([[-3.38,0.45],[3.05,0.45],[3.45,0.98],[1.75,DECK],[-3.45,DECK],[-3.45,0.62]], 2.26, hullC, 0);
  // sponsons / fenders over the tracks
  [-1, 1].forEach(sd => extrude([[-3.45,1.5],[1.6,1.5],[3.45,0.9],[3.45,0.98],[1.75,DECK],[-3.45,DECK]], 0.62, hullC, sd*1.42, undefined, 0.03));
  // glacis weld line and nose block
  add(box(0.08, 0.1, 3.3), seam, 3.44, 0.95, 0);

  // ERA (Kontakt-type) blocks in 3 rows on the upper glacis
  [2.12, 2.6, 3.08].forEach((x, row) => {
    [-1.45, -0.95, -0.45, 0.45, 0.95, 1.45].forEach(z => {
      const e = add(box(0.42, 0.12, 0.44, 0.03), eraM, x, glY(x) + 0.06/Math.cos(GL), z);
      e.rotation.z = -GL;
    });
    if(row) { const e = add(box(0.42, 0.12, 0.4, 0.03), eraM, x, glY(x) + 0.06/Math.cos(GL), 0); e.rotation.z = -GL; }
  });

  // self-entrenching dozer blade on the lower glacis
  extrude([[3.06,0.47],[3.26,0.47],[3.62,0.84],[3.62,0.97],[3.5,0.97],[3.2,0.62]], 2.5, green, 0, undefined, 0.03);
  for(let i=0;i<7;i++){ const r = add(box(0.05,0.32,0.06), seam, 3.44, 0.74, -1.05 + i*0.35); r.rotation.z = 0.8; }
  [-0.9, 0.9].forEach(z => { add(box(0.34,0.14,0.16), steel, 3.36, 0.56, z); add(box(0.2,0.12,0.12), steel, 3.6, 0.9, z); });
  // front tow hooks
  [-0.55, 0.55].forEach(z => add(box(0.16, 0.12, 0.14), steel, 3.48, 1.02, z));

  // headlights in wire guards on the glacis corners
  [-1, 1].forEach(sd => {
    const x = 1.98, z = sd*1.58, y = glY(x);
    add(box(0.2, 0.2, 0.22), green, x+0.02, y+0.11, z);
    cX(0.075, 0.06, x+0.13, y+0.15, z, lamp, undefined, 10);
    add(box(0.04, 0.26, 0.04), steel, x+0.22, y+0.12, z-0.12);
    add(box(0.04, 0.26, 0.04), steel, x+0.22, y+0.12, z+0.12);
    add(box(0.04, 0.04, 0.28), steel, x+0.22, y+0.26, z);
  });

  // driver's hatch, periscopes, splash board
  add(cyl(0.26, 0.28, 0.1, 10), hullC, 1.5, DECK + 0.05, 0);
  add(cyl(0.2, 0.2, 0.04, 10), seam, 1.5, DECK + 0.11, 0);
  add(box(0.08, 0.05, 0.22), steel, 1.42, DECK + 0.14, 0.08);
  add(box(0.16, 0.12, 0.26), green, 1.82, DECK + 0.02, 0);
  add(box(0.03, 0.08, 0.2), glass, 1.9, DECK + 0.06, 0);
  [-0.3, 0.3].forEach(z => { add(box(0.12, 0.1, 0.12), green, 1.78, DECK + 0.03, z); add(box(0.03,0.06,0.09), glass, 1.84, DECK + 0.05, z); });
  const spl = add(box(0.05, 0.1, 1.6), green, 1.98, glY(1.98)+0.06, 0); spl.rotation.z = -0.25;

  // engine deck: grilles, louvres, hatches
  add(box(1.35, 0.04, 1.9), track, -2.25, DECK + 0.01, 0);
  for(let i=0;i<8;i++) add(box(0.07, 0.05, 1.82), steel, -2.85 + i*0.17, DECK + 0.04, 0);
  add(box(0.7, 0.05, 0.9), hullC, -1.3, DECK + 0.02, -0.45);
  add(box(0.7, 0.05, 0.9), hullC, -1.3, DECK + 0.02, 0.5);
  [[-1.3,-0.1],[-1.3,0.95]].forEach(([x,z]) => add(box(0.24,0.05,0.05), steel, x, DECK+0.07, z));
  add(cyl(0.09, 0.09, 0.05, 8), brass, -1.05, DECK + 0.05, -0.75);
  add(cyl(0.09, 0.09, 0.05, 8), brass, -3.2, DECK + 0.05, 0.95);
  add(box(0.04, 0.02, 2.0), seam, -1.62, DECK + 0.01, 0);
  add(box(0.04, 0.02, 2.0), seam, -3.3, DECK + 0.01, 0);

  // exhaust outlet on the left fender
  add(box(0.5, 0.2, 0.16), steel, -0.95, 1.52, -1.76);
  for(let i=0;i<4;i++) add(box(0.04, 0.16, 0.04), dark, -1.13 + i*0.12, 1.52, -1.85);

  // rear plate: tail lights, tow hooks, number plate, hitch
  [-1.5, 1.5].forEach(z => { add(box(0.08, 0.12, 0.16), red, -3.48, 1.55, z); add(box(0.2, 0.14, 0.18), steel, -3.5, 0.8, z*0.5); });
  add(box(0.04, 0.22, 0.5), white, -3.47, 1.15, 0.0);
  add(box(0.03, 0.12, 0.08), dark, -3.49, 1.15, -0.12);
  add(box(0.03, 0.12, 0.08), dark, -3.49, 1.15, 0.0);
  add(box(0.03, 0.12, 0.08), dark, -3.49, 1.15, 0.12);
  add(box(0.22, 0.16, 0.26), steel, -3.52, 0.62, 0);

  // two 200 L fuel drums on rear brackets
  [-0.62, 0.62].forEach(z => {
    cZ(0.29, 0.86, -3.78, 1.36, z, drumM, undefined, 14);
    [-0.3, 0, 0.3].forEach(dz => cZ(0.3, 0.04, -3.78, 1.36, z + dz, seam, undefined, 14));
    add(cyl(0.05, 0.05, 0.05, 6), brass, -3.78, 1.66, z + 0.25);
    add(box(0.4, 0.06, 0.08), steel, -3.62, 1.06, z - 0.3);
    add(box(0.4, 0.06, 0.08), steel, -3.62, 1.06, z + 0.3);
    add(box(0.06, 0.62, 0.06), steel, -3.48, 1.35, z - 0.3);
    add(box(0.06, 0.62, 0.06), steel, -3.48, 1.35, z + 0.3);
  });
  // unditching log across the rear deck with chains
  cZ(0.14, 3.1, -3.22, DECK + 0.14, 0, wood, undefined, 8);
  [-1.3, 1.3].forEach(z => { cZ(0.15, 0.06, -3.22, DECK + 0.14, z, steel, undefined, 8); add(box(0.08, 0.06, 0.06), steel, -3.22, DECK + 0.02, z); });
  cX(0.14, 0.03, -3.22 + 0, DECK + 0.14, -1.56, M(0x8a6c48), undefined, 8).rotation.set(Math.PI/2, 0, 0);

  // fenders: stowage boxes (right), external fuel tanks (left), tow cables, tools
  [-2.95, -2.2, -1.45].forEach((x, i) => {
    add(box(0.68, 0.34, 0.52), green, x, DECK + 0.17, 1.42);
    add(box(0.5, 0.04, 0.04), steel, x, DECK + 0.26, 1.69);
    add(box(0.08, 0.36, 0.56), steel, x - 0.36 + 0.02, DECK + 0.17, 1.42);
  });
  [-2.55, -1.6].forEach(x => {
    cX(0.22, 0.8, x, DECK + 0.23, -1.42, drumM, undefined, 12);
    cX(0.23, 0.04, x - 0.25, DECK + 0.23, -1.42, seam, undefined, 12);
    cX(0.23, 0.04, x + 0.25, DECK + 0.23, -1.42, seam, undefined, 12);
    add(box(0.5, 0.06, 0.3), steel, x, DECK + 0.03, -1.42);
  });
  [-1, 1].forEach(sd => {
    // tow cable along the front fender with eyes and clamps
    cX(0.04, 1.6, 0.55, DECK + 0.05, sd*1.66, cableM, undefined, 6);
    cX(0.045, 1.6, 0.55, DECK + 0.05, sd*1.56, cableM, undefined, 6);
    [-0.3, 1.4].forEach(x => { const e = add(new THREE.TorusGeometry(0.08, 0.025, 4, 8), steel, x, DECK + 0.06, sd*1.61); e.rotation.x = Math.PI/2; });
    [0.1, 0.9].forEach(x => add(box(0.06, 0.08, 0.2), steel, x, DECK + 0.04, sd*1.61));
    // mudguards
    add(box(0.12, 0.08, 0.6), green, 3.38, 1.0, sd*1.42).rotation.z = -0.5;
    add(box(0.06, 0.42, 0.56), rubber, -3.47, 1.3, sd*1.42);
  });
  // shovel and crowbar on the right front fender
  add(box(0.8, 0.04, 0.05), wood, 1.1, DECK + 0.03, 1.32);
  add(box(0.26, 0.03, 0.2), steel, 1.62, DECK + 0.03, 1.32);
  add(box(1.1, 0.035, 0.035), steel, 0.95, DECK + 0.02, -1.3);
  // snorkel tube stowed on left rear
  cX(0.11, 1.0, -2.1, DECK + 0.47, -1.42, green, undefined, 10);
  [-2.4, -1.8].forEach(x => add(box(0.05, 0.12, 0.2), steel, x, DECK + 0.37, -1.42));

  // ---------- running gear ----------
  function trackSide(z){
    const out = Math.sign(z);
    const s = new THREE.Shape();
    s.moveTo(-2.95, 0.02); s.lineTo(2.95, 0.02);
    s.absarc(3.05, 0.55, 0.38, -Math.PI/2.3, Math.PI/2, false);
    s.lineTo(-3.0, 1.03);
    s.absarc(-3.0, 0.62, 0.41, Math.PI/2, Math.PI*1.45, false);
    s.closePath();
    // hollow belt so the road wheels show through the side
    const hole = new THREE.Path();
    hole.moveTo(-2.95, 0.1); hole.lineTo(2.95, 0.1);
    hole.absarc(3.05, 0.55, 0.3, -Math.PI/2.3, Math.PI/2, false);
    hole.lineTo(-3.0, 0.95);
    hole.absarc(-3.0, 0.62, 0.33, Math.PI/2, Math.PI*1.45, false);
    hole.closePath();
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {depth:0.58, bevelEnabled:false, curveSegments:6});
    g.translate(0, 0, -0.29);
    add(g, track, 0, 0, z);
    for(let i=0;i<25;i++) add(box(0.13, 0.05, 0.6, 0.015), pad, -2.9 + i*0.242, 0.015, z);
    for(let i=0;i<12;i++) add(box(0.11, 0.04, 0.6, 0.015), pad, -2.4 + i*0.44, 1.045, z);
    for(let i=0;i<6;i++){
      const x = 2.4 - i*0.86;
      const w = add(cyl(0.37, 0.37, 0.2, 12), wheelM, x, 0.38, z + out*0.15); w.rotation.x = Math.PI/2;
      const w2 = add(cyl(0.37, 0.37, 0.2, 12), wheelM, x, 0.38, z - out*0.13); w2.rotation.x = Math.PI/2;
      const h = add(cyl(0.13, 0.13, 0.06, 8), hubM, x, 0.38, z + out*0.27); h.rotation.x = Math.PI/2;
    }
    // drive sprocket at the rear, idler at the front
    const sp = add(cyl(0.34, 0.34, 0.2, 12), steel, -3.0, 0.62, z + out*0.15); sp.rotation.x = Math.PI/2;
    for(let k=0;k<12;k++){ const a = k/12*Math.PI*2; const t = add(box(0.08, 0.08, 0.16), steel, -3.0 + Math.cos(a)*0.37, 0.62 + Math.sin(a)*0.37, z + out*0.15); t.rotation.z = a; }
    cZ(0.14, 0.08, -3.0, 0.62, z + out*0.28, hubM, undefined, 8);
    const id = add(cyl(0.3, 0.3, 0.2, 12), wheelM, 3.05, 0.55, z + out*0.15); id.rotation.x = Math.PI/2;
    cZ(0.12, 0.07, 3.05, 0.55, z + out*0.27, hubM, undefined, 8);
    // return rollers
    [1.55, 0.05, -1.45].forEach(x => cZ(0.11, 0.24, x, 0.92, z - out*0.05, hubM, undefined, 8));
  }
  trackSide(-1.42); trackSide(1.42);

  // side skirts: segmented panels with grooves, bolts and team stripes
  [-1, 1].forEach(sd => {
    const z = sd*1.765, o = sd*0.045;
    for(let i=0;i<5;i++){
      const x = -2.81 + i*0.98;
      add(box(0.94, 0.7, 0.08, 0.025), hullC, x, 1.28, z);
      add(box(0.78, 0.03, 0.02), seam, x, 1.0, z + o);
      add(box(0.9, 0.17, 0.025), team, x, 1.26, z + o);
      add(box(0.06, 0.06, 0.03), seam, x - 0.36, 1.53, z + o);
      add(box(0.06, 0.06, 0.03), seam, x + 0.36, 1.53, z + o);
    }
    extrude([[1.62,0.93],[2.85,0.93],[3.3,1.0],[3.3,1.04],[1.62,1.62]], 0.08, hullC, z, undefined, 0.02);
    const fs = add(box(1.2, 0.15, 0.025), team, 2.3, 1.22, z + o); fs.rotation.z = -0.25;
    add(box(0.06, 0.06, 0.03), seam, 1.8, 1.48, z + o);
  });

  // ---------- turntable ----------
  const TX = 0.1;
  add(cyl(1.18, 1.18, 0.08, 16), seam, TX, DECK + 0.03, 0);
  const oct = (r, ang=Math.PI/8) => Array.from({length:8}, (_, i) => { const a = ang + i/8*Math.PI*2; return [TX + Math.cos(a)*r, Math.sin(a)*r]; });
  frustum(oct(1.16), oct(1.06), DECK + 0.06, DECK + 0.24, ttC);
  const TT = DECK + 0.24; // 1.92 turntable top
  // trunnion brackets (pivot frame)
  const PX = 0.35, PY = 2.06;
  [-1, 1].forEach(sd => {
    extrude([[PX-0.42,TT-0.02],[PX+0.42,TT-0.02],[PX+0.16,PY+0.06],[PX-0.16,PY+0.06]], 0.2, green, sd*0.78, undefined, 0.03);
    add(box(0.9, 0.06, 0.32), steel, PX, TT + 0.0, sd*0.78);
    [-0.32, 0.32].forEach(dx => add(cyl(0.035, 0.035, 0.05, 6), seam, PX + dx, TT + 0.04, sd*0.78 + 0.1));
  });
  cZ(0.085, 1.86, PX, PY, 0, steel, undefined, 10);
  [-1, 1].forEach(sd => cZ(0.13, 0.06, PX, PY, sd*0.93, seam, undefined, 10));
  // ram lower mounts at the turntable front
  [-1, 1].forEach(sd => add(box(0.3, 0.16, 0.22), green, TX + 1.02, TT + 0.0, sd*0.5));

  // armoured operator / sight module (left rear)
  frustum([[-0.9,-1.0],[-0.05,-1.0],[0.1,-0.82],[0.1,-0.25],[-0.9,-0.25]],
          [[-0.82,-0.94],[-0.15,-0.94],[-0.02,-0.8],[-0.02,-0.31],[-0.82,-0.31]], TT - 0.02, TT + 0.55, ttC);
  add(box(0.32, 0.3, 0.32), green, -0.2, TT + 0.68, -0.6);
  add(box(0.04, 0.2, 0.26), glass, -0.03, TT + 0.7, -0.6);
  add(box(0.2, 0.04, 0.34), green, 0.02, TT + 0.84, -0.6);  // sight visor
  add(cyl(0.22, 0.24, 0.07, 10), ttC, -0.58, TT + 0.58, -0.62);
  add(box(0.06, 0.05, 0.24), steel, -0.7, TT + 0.64, -0.62);
  [-0.82, -0.62, -0.42].forEach((x, i) => { const v = add(box(0.1, 0.07, 0.04), glass, x + 0.08, TT + 0.44, -0.99); });
  add(box(0.3, 0.05, 0.04), steel, -0.45, TT + 0.3, -1.03);
  // ballistic computer / sensor housing (right rear)
  add(box(0.7, 0.42, 0.6, 0.05), ttC, -0.48, TT + 0.2, 0.62);
  add(box(0.36, 0.2, 0.3), green, -0.48, TT + 0.5, 0.62);
  add(cyl(0.08, 0.08, 0.12, 8), steel, -0.48, TT + 0.66, 0.62);
  add(box(0.16, 0.08, 0.2), dark, -0.48, TT + 0.76, 0.62);           // met sensor head
  add(box(0.03, 0.14, 0.24), glass, -0.12, TT + 0.25, 0.62);
  [0.45, 0.8].forEach(z => add(box(0.5, 0.04, 0.04), steel, -0.48, TT + 0.43, z));
  // rear stowage basket on the turntable
  add(box(0.34, 0.06, 1.5), steel, -1.02, TT + 0.0, 0);
  [-0.7, 0, 0.7].forEach(z => add(box(0.05, 0.38, 0.05), steel, -1.17, TT + 0.2, z));
  add(box(0.05, 0.05, 1.5), steel, -1.17, TT + 0.38, 0);
  add(box(0.28, 0.26, 0.6), canvas, -1.02, TT + 0.16, -0.35);
  add(box(0.26, 0.2, 0.5), olive, -1.02, TT + 0.13, 0.4);
  // antennas
  [[-0.85,-0.85],[-0.85,0.95]].forEach(([x,z]) => {
    add(cyl(0.07, 0.09, 0.12, 8), steel, x, TT + 0.06, z);
    add(cyl(0.012, 0.018, 1.3, 5), dark, x, TT + 0.75, z);
  });

  // ---------- launcher box (24 × 220 mm tubes, 4 rows × 6) ----------
  const B = group(PX, PY, 0);
  B.rotation.z = 0.02;                                 // travel position: nearly flat
  const L = 5.15, H = 1.24, IW = 0.88;                 // length, height, inner half-width
  const ox = -0.15;                                    // rear of box behind the pivot
  // tube bundle housing
  add(box(L - 0.12, H - 0.12, IW*2, 0.02), dark, ox + (L - 0.12)/2, H/2, 0, B);
  // bottom and top armour plates
  add(box(L + 0.05, 0.08, IW*2 + 0.1), boxC, ox + (L + 0.05)/2, 0.04, 0, B);
  extrude([[ox, H - 0.1],[ox + L + 0.1, H - 0.1],[ox + L + 0.1, H - 0.02],[ox + L - 0.1, H + 0.02],[ox + 0.05, H + 0.02]], IW*2 + 0.36, boxC, 0, B, 0.03);
  // thick side armour (chamfered front edge)
  [-1, 1].forEach(sd => {
    extrude([[ox - 0.02, 0],[ox + L - 0.05, 0],[ox + L + 0.08, 0.25],[ox + L + 0.08, H],[ox - 0.02, H]], 0.18, boxC, sd*(IW + 0.09), B, 0.035);
    // bolted add-on plates with seams
    [0.3, 1.6, 2.9, 4.15].forEach((x, i) => {
      add(box(1.2, 0.03, 0.03), seam, ox + x + 0.6, 0.98, sd*(IW + 0.185), B);
      add(box(0.03, 0.9, 0.03), seam, ox + x - 0.02, 0.6, sd*(IW + 0.185), B);
      [0.2, 0.98].forEach(y => add(box(0.06, 0.06, 0.04), seam, ox + x + 0.1, y + 0.05, sd*(IW + 0.19), B));
      // long team band along the launcher side
      add(box(1.14, 0.22, 0.03), team, ox + x + 0.6, 0.62, sd*(IW + 0.19), B);
    });
    // lifting eyes on the top edge
    [0.6, L - 0.8].forEach(x => { const e = add(new THREE.TorusGeometry(0.07, 0.02, 4, 8), steel, ox + x, H + 0.08, sd*(IW + 0.1), B); });
    // smoke grenade launchers (902-type) on the side, rear
    const sg = group(ox + 0.95, 0.72, sd*(IW + 0.18), B);
    add(box(0.5, 0.1, 0.18), green, 0, -0.16, sd*0.06, sg);
    for(let i=0;i<3;i++){
      const t = add(cyl(0.05, 0.05, 0.3, 8), steel, -0.16 + i*0.16, 0, sd*0.1, sg);
      t.rotation.x = sd*0.55;
      add(cyl(0.035, 0.035, 0.02, 8), dark, -0.16 + i*0.16, 0.15, sd*0.18, sg).rotation.x = sd*0.55;
    }
    // stowage handrail
    [ox + 2.0, ox + 3.6].forEach(x => add(box(0.04, 0.12, 0.04), steel, x, H + 0.08, sd*0.55, B));
    add(box(1.64, 0.04, 0.04), steel, ox + 2.8, H + 0.14, sd*0.55, B);
  });
  // top plate seams, cover handles
  [1.3, 2.6, 3.9].forEach(x => add(box(0.03, 0.02, IW*2 + 0.2), seam, ox + x, H + 0.03, 0, B));
  [[0.7,0],[3.2,0],[4.5,0]].forEach(([x,z]) => add(box(0.26, 0.05, 0.05), steel, ox + x, H + 0.05, z, B));
  // front face: 24 muzzles with dark bores, framing bars
  const colZ = c => -0.725 + c*0.29, rowY = r => 0.205 + r*0.27;
  for(let r=0;r<4;r++) for(let c=0;c<6;c++){
    cX(0.13, 0.18, ox + L - 0.13, rowY(r), colZ(c), steel, B, 12);
    cX(0.095, 0.02, ox + L - 0.03, rowY(r), colZ(c), M(0x0b0b0b), B, 12);
  }
  [0.34, 0.61, 0.88].forEach(y => add(box(0.06, 0.03, IW*2), dark, ox + L - 0.08, y, 0, B));
  // rear face: tube breeches / end caps
  for(let r=0;r<4;r++) for(let c=0;c<6;c++) cX(0.11, 0.08, ox + 0.0, rowY(r), colZ(c), hubM, B, 10);
  add(box(0.06, 0.06, IW*2), steel, ox - 0.02, H - 0.08, 0, B);
  // underside: pivot lugs and ram lugs
  [-0.5, 0.5].forEach(z => add(box(0.3, 0.16, 0.14), steel, 0, -0.04, z, B));
  [-0.5, 0.5].forEach(z => add(box(0.26, 0.14, 0.16), steel, 2.2, -0.05, z, B));

  // elevation rams: cylinder + rod linking turntable mounts to the box lugs
  [-1, 1].forEach(sd => {
    const z = sd*0.5;
    const a = [TX + 1.02, TT + 0.02, z];
    const b = [PX + 2.2, PY - 0.06 + 2.2*0.02, z];
    const m = [a[0] + (b[0]-a[0])*0.55, a[1] + (b[1]-a[1])*0.55, z];
    rod(a, m, 0.085, green, undefined, 10);
    rod(m, b, 0.045, M(0xb8b8b0, {roughness:0.4, metalness:0.3}), undefined, 8);
    cZ(0.06, 0.24, a[0], a[1], z, steel, undefined, 8);
    cZ(0.05, 0.22, b[0], b[1], z, steel, undefined, 8);
  });
}});
