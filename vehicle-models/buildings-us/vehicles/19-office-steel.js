// Office tower 4 — dark steel-and-glass International Style skyscraper (generic, US).
// Lot 36 x 36 m (x,z in -18..18). +X = street / main entrance, +Z = right side, +Y up.
registerVehicle({ id:'office-steel', name:'Steel tower', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;
  let seed = 4127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const STEEL  = paint(0x1d1a17, {roughness:0.55});          // black-bronze steel (mullions, piers)
  const SPAN   = paint(0x2a241e, {roughness:0.5});           // spandrel panels
  const GLASS  = paint(0x4d3b29, {roughness:0.25});          // bronze-tinted glass
  const LGLASS = M(0x3f3428, {roughness:0.2, transparent:true, opacity:0.5}); // lobby glass
  const LOUV   = paint(0x2e2a26, {roughness:0.6});           // louvre panels
  const LOUV2  = paint(0x3b3630, {roughness:0.55});
  const BLIND  = M(0xcdc4b2);  const BLIND2 = M(0xa99f8c);
  const GRAN   = paint(0x4d4946);  const GRANL = paint(0x6f6a65);  const GRANP = paint(0x5d5853);
  const TRAV   = paint(0xd9cdb3);  const JOINT = M(0xaa9c80);
  const CONC   = paint(0xb8b4ab);  const KERB = paint(0x9a968e);
  const ROOF   = paint(0x55534f);  const GRAV = paint(0x75716a);
  const BARK   = paint(0x4b3b2c);  const SOIL = M(0x3a2f24);
  const LEAF   = paint(0x4d6a32);  const LEAF2 = paint(0x5f7c3b); const SHRUB = paint(0x3f5a2b);
  const RUST   = paint(0x8a4a28);  const WOOD = paint(0x86664a);
  const BRONZE = paint(0x5a4630, {roughness:0.45});
  const MECH   = paint(0x8e8f8c);  const MECHD = paint(0x6c6d6a);
  const DARK = mats.dark, LAMP = mats.lamp, RED = mats.red, STL = mats.steel;
  const B = (w,h,d,mat,x,y,z,parent,bev=0) => add(box(w,h,d,bev), mat, x, y, z, parent);   // centre-placed box
  const BY = (w,h,d,mat,x,y0,z,parent,bev=0) => B(w,h,d,mat,x,y0+h/2,z,parent,bev);         // box from y0 up

  // ---------- key dimensions ----------
  const SLAB = 0.3, PLAZA = 0.4, PLINTH = 1.6;
  const FL = 4.0;                              // floor-to-floor
  const L0 = 10.4, NL = 30, L1 = L0 + NL*FL;   // lower shaft 10.4 .. 130.4
  const NU = 12, L2 = L1 + NU*FL;              // upper shaft 130.4 .. 178.4
  const TX0 = -17, TX1 = 7;                    // tower x extent (24 m)
  const LZ = 12, UZ = 9;                       // half-widths in z: lower 24 m, upper 18 m
  const PAR = 1.7;                             // parapet height
  const MECHFLOOR = 15;                        // lower-shaft floor index with louvred plant room

  // ================= LOT =================
  BY(36, SLAB, 36, CONC, 0, 0, 0, undefined, 0.02);                       // lot slab, underside y=0
  BY(34.4, 0.1, 33, TRAV, -0.8, SLAB, 0);                                 // travertine plaza x -18..16.4, z -16.5..16.5
  BY(1.6, 0.1, 36, CONC, 17.2, SLAB, 0);                                  // public sidewalk (front)
  BY(34.4, 0.1, 1.5, CONC, -0.8, SLAB, 17.25); BY(34.4, 0.1, 1.5, CONC, -0.8, SLAB, -17.25);
  BY(0.28, 0.14, 36, KERB, 17.86, SLAB, 0);                               // kerb line
  BY(34.4, 0.14, 0.28, KERB, -0.8, SLAB, 17.86); BY(34.4, 0.14, 0.28, KERB, -0.8, SLAB, -17.86);

  // ================= GRANITE PLINTH + STEPS =================
  const PX0 = -17.6, PX1 = 9, PZ = 14;
  BY(PX1-PX0, PLINTH-PLAZA, 2*PZ, GRAN, (PX0+PX1)/2, PLAZA, 0, undefined, 0.03);
  // coping
  BY(PX1-PX0, 0.12, 0.5, GRANL, (PX0+PX1)/2, PLINTH-0.06, PZ-0.2); BY(PX1-PX0, 0.12, 0.5, GRANL, (PX0+PX1)/2, PLINTH-0.06, -PZ+0.2);
  BY(0.5, 0.12, 2*PZ, GRANL, PX0+0.2, PLINTH-0.06, 0);
  BY(0.5, 0.12, 7.6, GRANL, PX1-0.2, PLINTH-0.06, 10.2); BY(0.5, 0.12, 7.6, GRANL, PX1-0.2, PLINTH-0.06, -10.2);
  // base course
  BY(PX1-PX0+0.1, 0.18, 2*PZ+0.1, GRANP, (PX0+PX1)/2, PLAZA, 0);
  // front steps z -10..10
  for(let k=0;k<4;k++){
    const d = 0.6*(4-k); BY(d+0.02, 0.3*(k+1), 20, k%2?GRANL:GRANP, PX1+d/2-0.01, PLAZA, 0, undefined, 0.02);
  }
  // step handrails (3 rails)
  for(const z of [-9.7, 0, 9.7]){
    const xs = [11.2, 10.2, 9.25]; const tops = xs.map(x => PLAZA + 0.3*Math.min(4, Math.max(1, Math.ceil((11.4-x)/0.6))) + 0.9);
    xs.forEach((x,i) => { const base = tops[i]-0.9; BY(0.06, 0.9, 0.06, STL, x, base, z); });
    const len = Math.hypot(xs[0]-xs[2], tops[2]-tops[0]) + 0.3;
    const r = B(len, 0.06, 0.07, STL, (xs[0]+xs[2])/2, (tops[0]+tops[2])/2, z); r.rotation.z = -Math.atan2(tops[2]-tops[0], xs[0]-xs[2]);
  }

  // ================= CURTAIN-WALL FACE BUILDER =================
  // A face is a group with local x along the face, local z outward; the glass plane is z = 0.
  function face(cx, cz, nx, nz, L, y0, nFl, o={}){
    const g = group(cx, 0, cz); g.rotation.y = Math.atan2(nx, nz);
    const nl = Math.round(L/1.5), y1 = y0 + nFl*FL;
    const xL = i => -L/2 + i*1.5;
    // bottom fascia band (team on marked faces), segmented by the piers
    if(o.fascia !== false) for(let b=0;b<nl/4;b++) { B(6-0.72, 1.2, 0.66, o.teamBase ? team : SPAN, xL(4*b+2), y0+0.6, 0.31, g); B(6-0.72, 0.12, 0.72, STEEL, xL(4*b+2), y0+1.26, 0.33, g); }
    // spandrels per floor, per bay; plant-room floor gets louvres
    for(let f=1; f<nFl; f++){
      const yf = y0 + f*FL;
      for(let b=0;b<nl/4;b++){
        const xc = xL(4*b+2);
        B(6-0.7, 1.2, 0.14, SPAN, xc, yf+0.5, 0.05, g);
        if(o.mech === f){
          B(6-0.7, 2.7, 0.12, LOUV, xc, yf+2.55, 0.05, g);
          for(let k=0;k<5;k++){ const bl = B(6-0.7, 0.08, 0.3, STEEL, xc, yf+1.45+k*0.55, 0.2, g); bl.rotation.x = 0.5; }
        }
      }
      // drawn blinds in a few windows
      if(o.mech !== f) for(let i=0;i<nl;i++) if(rnd() < 0.13){
        const h = 0.7 + rnd()*1.9; B(1.2, h, 0.06, rnd()<0.6?BLIND:BLIND2, xL(i)+0.75, yf+FL-0.05-h/2, 0, g);
      }
    }
    if(o.blindsFirst) for(let i=0;i<nl;i++) if(rnd() < 0.11){ const h = 0.7 + rnd()*1.5; B(1.2, h, 0.06, BLIND, xL(i)+0.75, y0+FL-0.05-h/2, 0, g); }
    // mullions: I-beams between lights, wider piers on the 6 m column lines
    const mb = o.fascia === false ? y0 : y0 + 1.2;
    for(let i=1;i<nl;i++){
      const x = xL(i);
      if(i%4 === 0) B(0.7, y1+PAR+0.1-y0, 0.75, STEEL, x, (y0+y1+PAR+0.1)/2, 0.33, g);
      else plate([[x-0.16,-0.03],[x+0.16,-0.03],[x+0.16,0.05],[x+0.04,0.05],[x+0.04,0.5],[x+0.14,0.5],[x+0.14,0.58],[x-0.14,0.58],[x-0.14,0.5],[x-0.04,0.5],[x-0.04,0.05],[x-0.16,0.05]], mb, y1, STEEL, g, 0);
    }
    // parapet / cornice band on top (team on marked faces)
    if(o.parapet !== false) for(let b=0;b<nl/4;b++) { B(6-0.72, PAR, 0.98, o.teamTop ? team : SPAN, xL(4*b+2), y1+PAR/2, 0.15, g); B(6-0.72, 0.12, 1.04, STEEL, xL(4*b+2), y1-0.06, 0.17, g); }
    return g;
  }
  function corner(x, z, sx, sz, y0, y1){ B(1.0, y1-y0, 1.0, STEEL, x+0.22*sx, (y0+y1)/2, z+0.22*sz); }

  // ================= LOWER SHAFT =================
  BY(TX1-TX0, L1-L0, 2*LZ, GLASS, (TX0+TX1)/2, L0, 0);                     // glass core 24 x 24
  const midX = (TX0+TX1)/2;
  face(TX1, 0,  1, 0, 2*LZ, L0, NL, {mech:MECHFLOOR});                        // front
  face(TX0, 0, -1, 0, 2*LZ, L0, NL, {mech:MECHFLOOR});                        // back
  face(midX,  LZ, 0,  1, TX1-TX0, L0, NL, {mech:MECHFLOOR, teamBase:true, teamTop:true}); // right side (marked)
  face(midX, -LZ, 0, -1, TX1-TX0, L0, NL, {mech:MECHFLOOR, teamBase:true, teamTop:true}); // left side (marked)
  for(const [x,sx] of [[TX0,-1],[TX1,1]]) for(const [z,sz] of [[-LZ,-1],[LZ,1]]) corner(x, z, sx, sz, L0, L1+PAR+0.1);

  // ================= UPPER SHAFT (setback on both sides) =================
  BY(TX1-TX0, L2-L1, 2*UZ, GLASS, midX, L1, 0);
  face(TX1, 0,  1, 0, 2*UZ, L1, NU, {fascia:false, blindsFirst:true, mech:NU-1});
  face(TX0, 0, -1, 0, 2*UZ, L1, NU, {fascia:false, blindsFirst:true, mech:NU-1});
  face(midX,  UZ, 0,  1, TX1-TX0, L1, NU, {fascia:true, mech:NU-1});
  face(midX, -UZ, 0, -1, TX1-TX0, L1, NU, {fascia:true, mech:NU-1});
  for(const [x,sx] of [[TX0,-1],[TX1,1]]) for(const [z,sz] of [[-UZ,-1],[UZ,1]]) corner(x, z, sx, sz, L1, L2+PAR+0.1);

  // ================= GROUND FLOOR: exposed columns, recessed lobby =================
  const colX = [-17,-11,-5,1,7], colZ = [-12,-6,0,6,12];
  for(const x of colX) for(const z of colZ){
    if(!(x===-17||x===7||z===-12||z===12)) continue;
    BY(0.9, L0-PLINTH, 0.9, STEEL, x, PLINTH, z);
    BY(1.25, 0.35, 1.25, GRANL, x, PLINTH, z);
    BY(1.1, 0.18, 1.1, STEEL, x, L0-0.18, z);
  }
  // lobby glass box (recessed 2.5 m)
  const LX0 = -14.5, LX1 = 4.5, LW = 9.5;
  BY(LX1-LX0, L0-PLINTH, 2*LW, LGLASS, (LX0+LX1)/2, PLINTH, 0);
  // lobby mullions, head, transom and sill on all four faces
  const LH = L0 - PLINTH;
  for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const along = nx ? 2*LW : LX1-LX0, cx = nx ? (nx>0?LX1:LX0) : (LX0+LX1)/2, cz = nz ? nz*LW : 0;
    const g = group(cx, 0, cz); g.rotation.y = Math.atan2(nx, nz);
    const n = 12;
    for(let k=0;k<=n;k++){ const x = -along/2 + k*along/n; B(k%n?0.14:0.3, LH, k%n?0.3:0.3, STEEL, x, PLINTH+LH/2, 0, g); }
    for(const [y,h] of [[PLINTH+0.1,0.2],[PLINTH+3.2,0.14],[L0-0.12,0.24]]) B(along, h, 0.24, STEEL, 0, y, 0.02, g);
  }
  // revolving doors and bronze swing doors on the front
  for(const z of [-3.6, 3.6]){
    add(cyl(1.35,1.35,2.6,20), LGLASS, LX1, PLINTH+1.3, z);
    add(cyl(1.5,1.5,0.32,20), STEEL, LX1, PLINTH+2.76, z);
    add(cyl(1.45,1.45,0.08,20), STEEL, LX1, PLINTH+0.04, z);
    for(const s of [-1,1]) BY(0.12, 2.6, 0.12, BRONZE, LX1+0.4, PLINTH, z+s*1.3);
  }
  for(const s of [-1,1]){
    BY(0.12, 2.7, 1.1, BRONZE, LX1+0.08, PLINTH, s*0.6);
    BY(0.06, 1.0, 0.05, LAMP, LX1+0.17, PLINTH+0.9, s*0.15);
  }
  BY(0.9, 0.18, 3.4, STEEL, LX1+0.4, PLINTH+2.9, 0);                       // door canopy
  for(const s of [-1,1]){                                                    // side entrances
    BY(2.2, 2.7, 0.12, BRONZE, -5, PLINTH, s*(LW+0.08));
    BY(2.6, 0.16, 0.8, STEEL, -5, PLINTH+2.85, s*(LW+0.35));
  }
  // lobby interior (seen through the glass in the viewer)
  BY(8, LH, 8, TRAV, -7, PLINTH, 0);
  BY(1.0, 1.1, 4.2, BRONZE, 1.6, PLINTH, 0);
  BY(1.1, 0.04, 4.4, GRANL, 1.6, PLINTH+1.1, 0);
  // soffit downlights in the arcade
  for(let x=-16;x<=6.01;x+=2) for(let z=-11;z<=11.01;z+=2){
    if(x>LX0-0.3 && x<LX1+0.3 && Math.abs(z)<LW+0.3) continue;
    B(0.5, 0.06, 0.5, LAMP, x, L0-0.02, z);
  }

  // ================= SETBACK TERRACES (y = L1, both sides) =================
  for(const s of [-1,1]){
    const zc = s*(UZ+LZ)/2;
    BY(TX1-TX0-1, 0.08, LZ-UZ-0.6, ROOF, midX, L1, zc);
    for(const x of [-12, -2]){                         // condensing units
      BY(3.0, 1.3, 1.5, MECH, x, L1+0.08, zc, undefined, 0.04);
      for(const dx of [-0.75, 0.75]){ add(cyl(0.55,0.55,0.12,14), MECHD, x+dx, L1+1.44, zc); add(cyl(0.5,0.5,0.04,14), DARK, x+dx, L1+1.52, zc); }
      for(const dx of [-1.6, 1.6]) BY(0.2, 0.4, 1.2, STL, x+dx*0.85, L1+0.08, zc);
    }
    for(const x of [-7, 3, 5.5]){ add(cyl(0.22,0.22,0.9,10), MECHD, x, L1+0.53, zc); add(cyl(0.45,0.35,0.25,10), MECH, x, L1+1.05, zc); }
    BY(TX1-TX0-2, 0.18, 0.25, STL, midX, L1+0.08, s*(UZ+0.4));            // conduit along the wall
    BY(1.2, 0.5, 1.2, MECHD, -16, L1+0.08, zc);                              // roof hatch
  }

  // ================= MAIN ROOF + LOUVRED PENTHOUSE =================
  BY(TX1-TX0-0.6, 0.08, 2*UZ-0.6, ROOF, midX, L2, 0);
  const PH0 = L2+0.08, PH1 = L2+10, PXa = -13, PXb = 3, PZh = 6;
  BY(PXb-PXa, PH1-PH0, 2*PZh, LOUV, (PXa+PXb)/2, PH0, 0);
  function screen(cx, cz, nx, nz, L){
    const g = group(cx, 0, cz); g.rotation.y = Math.atan2(nx, nz);
    const np = Math.round(L/4);
    for(let k=0;k<=np;k++) B(0.3, PH1+1.3-PH0, 0.55, STEEL, -L/2+k*L/np, (PH0+PH1+1.3)/2, 0.22, g);
    for(let j=0;j<np;j++) for(let k=0;k<18;k++){ const b = B(L/np-0.2, 0.06, 0.5, LOUV2, -L/2+(j+0.5)*L/np, PH0+0.6+k*0.5, 0.28, g); b.rotation.x = 0.6; }
    for(let k=0;k<np;k++){ const xc = -L/2+(k+0.5)*L/np; B(L/np-0.34, 1.2, 0.5, team, xc, PH1+0.6, 0.25, g); }
    return g;
  }
  screen(PXb, 0, 1, 0, 2*PZh); screen(PXa, 0, -1, 0, 2*PZh);
  screen((PXa+PXb)/2, PZh, 0, 1, PXb-PXa); screen((PXa+PXb)/2, -PZh, 0, -1, PXb-PXa);
  const CAP = PH1+1.2;
  BY(PXb-PXa+1.4, 0.4, 2*PZh+1.4, STEEL, (PXa+PXb)/2, CAP, 0, undefined, 0.05);
  BY(PXb-PXa+1.0, 0.1, 2*PZh+1.0, ROOF, (PXa+PXb)/2, CAP+0.4, 0);

  // ================= TWIN ANTENNA MASTS =================
  function mast(x, z, yb){
    BY(2.4, 0.6, 2.4, GRANP, x, yb, z, undefined, 0.04);
    let y = yb + 0.6;
    const secs = [[0.8, 8], [0.55, 8], [0.32, 4]];
    secs.forEach(([w, h], si) => {
      for(const sx of [-1,1]) for(const sz of [-1,1]) BY(0.14, h, 0.14, STEEL, x+sx*w, y, z+sz*w);
      for(let k=0;k<=h/2;k++){
        const yy = y + k*2;
        for(const s of [-1,1]){ B(2*w+0.1, 0.08, 0.08, STEEL, x, yy, z+s*w); B(0.08, 0.08, 2*w+0.1, STEEL, x+s*w, yy, z); }
      }
      const len = Math.hypot(2*w, 2), a = Math.atan2(2, 2*w);
      for(let p=0;p<h/2;p++){
        const yy = y + p*2 + 1, sg = p%2 ? 1 : -1;
        for(const s of [-1,1]){
          const d1 = B(len, 0.06, 0.06, STEEL, x, yy, z+s*w); d1.rotation.z = sg*a;
          const d2 = B(0.06, 0.06, len, STEEL, x+s*w, yy, z); d2.rotation.x = sg*a;
        }
      }
      y += h;
      BY(2*w+0.3, 0.12, 2*w+0.3, STEEL, x, y, z);
      y += 0.12;
    });
    add(cyl(0.06,0.1,6,8), STEEL, x, y+3, z);
    B(0.28, 0.28, 0.28, RED, x, y+6.1, z);
    B(0.3, 0.3, 0.3, RED, x, y-4.2, z+0.4);                             // mid-height obstruction light
    // dish and panel antennas
    const g = group(x, yb+4.6, z + (z>0?0.8:-0.8));
    B(0.1, 0.1, 0.5, STEEL, 0, 0, (z>0?0.25:-0.25), g);
    const dish = add(cyl(0.6,0.25,0.25,16), MECH, 0, 0, (z>0?0.6:-0.6), g); dish.rotation.x = Math.PI/2;
    for(const sx of [-1,1]) BY(0.32, 1.6, 0.12, MECH, x+sx*0.55, yb+10, z+(z>0?0.62:-0.62));
  }
  mast(-5, 3.2, CAP+0.5); mast(-5, -3.2, CAP+0.5);

  // ================= ROOF EQUIPMENT =================
  for(const z of [-4.2, 4.2]){                         // cooling towers behind the penthouse
    BY(3.4, 3.0, 3.4, MECH, -15.2, L2+0.08, z, undefined, 0.05);
    for(let k=0;k<5;k++) BY(3.5, 0.1, 0.1, MECHD, -15.2, L2+0.5+k*0.5, z+1.72);
    add(cyl(1.2,1.3,0.9,16), MECHD, -15.2, L2+3.53, z);
    add(cyl(1.15,1.15,0.06,16), DARK, -15.2, L2+4.0, z);
    BY(0.5, 0.5, 3.0, STL, -13.4, L2+1.4, z);                                 // duct into penthouse
  }
  // building-maintenance unit on rails at the front
  for(const z of [-1.1, 1.1]) BY(0.18, 0.2, 16, STL, 5.0, L2+0.08, z);
  BY(2.0, 1.4, 3.0, MECH, 5.0, L2+0.28, 0, undefined, 0.05);
  BY(0.6, 3.2, 0.6, MECHD, 4.6, L2+1.68, 0);
  BY(4.2, 0.4, 0.4, MECH, 6.4, L2+4.8, 0);
  BY(0.3, 0.5, 2.6, MECHD, 8.2, L2+4.6, 0);
  // gondola cradle hanging on the front face
  const CY = L2 - 22;
  for(const dz of [-1.2, 1.2]) BY(0.04, L2+4.6-CY-1.1, 0.04, STL, 8.2, CY+1.1, dz);
  BY(0.7, 0.1, 4.0, MECHD, 8.0, CY, 0); BY(0.08, 1.0, 4.0, MECH, 8.32, CY+0.1, 0);
  for(const dz of [-1.95, 1.95]) BY(0.7, 1.0, 0.08, MECH, 8.0, CY+0.1, dz);
  BY(0.7, 0.06, 4.0, STL, 8.0, CY+1.08, 0); BY(0.5, 0.12, 2.6, MECHD, 8.2, CY+1.1, 0);
  // exhaust fans and vents in the side strips
  for(const s of [-1,1]) for(const x of [-10, -3, 1.5]){
    BY(1.1, 0.6, 1.1, MECHD, x, L2+0.08, s*7.6);
    add(cyl(0.45,0.55,0.5,12), MECH, x, L2+0.93, s*7.6);
    add(cyl(0.7,0.7,0.08,12), MECHD, x, L2+1.22, s*7.6);
  }
  // ladder up the penthouse front
  for(const dz of [-0.25, 0.25]) BY(0.06, PH1+1.6-L2, 0.06, STL, PXb+0.62, L2+0.08, 4.0+dz);
  for(let k=0;k<14;k++) BY(0.06, 0.05, 0.5, STL, PXb+0.62, L2+0.6+k*0.8, 4.0);
  // lightning rods and obstruction lights on the parapet corners
  for(const x of [TX0+0.2, TX1+0.2]) for(const z of [-UZ-0.2, UZ+0.2]){
    add(cyl(0.03,0.05,2.2,6), STL, x, L2+PAR+0.1+1.1, z);
    B(0.22, 0.22, 0.22, RED, x, L2+PAR+0.21, z+(z>0?-0.3:0.3));
  }
  // ================= PLAZA, STREETSCAPE AND PROPS =================
  const PT = SLAB + 0.1;                               // plaza / sidewalk top
  // paving joints
  for(let z=-15; z<=15.01; z+=1.5) BY(4.5, 0.012, 0.05, JOINT, 13.8, PT, z);
  for(const x of [12.9, 14.4, 15.9]) BY(0.05, 0.012, 33, JOINT, x, PT, 0);
  for(let x=-16.5; x<=8.01; x+=1.5){ BY(0.05, 0.012, 2.4, JOINT, x, PT, -15.3); }
  BY(26.5, 0.012, 0.05, JOINT, -4.6, PT, -15.3);
  for(let z=-16.5; z<=16.51; z+=1.5) BY(0.03, 0.012, 1.5, KERB, 17.2, PT, z);    // sidewalk score lines
  for(let x=-16.5; x<=15.01; x+=1.5) for(const s of [-1,1]) BY(1.4, 0.012, 0.03, KERB, x, PT, s*17.25);
  // plinth-top paving in the arcade
  for(let z=-13; z<=13.01; z+=2) BY(1.9, 0.012, 0.04, GRANL, 8.0, PLINTH, z);
  for(let x=-16; x<=6.01; x+=2) for(const s of [-1,1]) BY(0.04, 0.012, 1.9, GRANL, x, PLINTH, s*13.0);

  // accessible ramp along the right side of the plinth
  extrude([[-6.5,PT],[7.8,PLINTH],[9,PLINTH],[9,PT]], 1.5, GRANP, PZ+0.75, undefined, 0.02);
  for(let k=0;k<=7;k++){ const x = -6 + k*2, top = PT + (PLINTH-PT)*Math.min(1,(x+6.5)/14.3) + 0.95; BY(0.06, top-PT-0.95+0.95, 0.06, STL, x, top-0.95, PZ+1.42); }
  { const len = Math.hypot(14.3, PLINTH-PT); const r = B(len, 0.06, 0.07, STL, 0.65, (PT+PLINTH)/2+0.95, PZ+1.42); r.rotation.z = Math.atan2(PLINTH-PT, 14.3); }
  BY(1.3, 0.06, 0.07, STL, 8.4, PLINTH+0.92, PZ+1.42); BY(0.06, 0.98, 0.06, STL, 8.95, PLINTH, PZ+1.42);

  // trees: planter or tree-grate, trunk, branches, foliage clusters
  function tree(x, z, sc=1, planter=true){
    let yb = PT;
    if(planter){ BY(1.7, 0.55, 1.7, GRANL, x, PT, z, undefined, 0.04); BY(1.45, 0.05, 1.45, SOIL, x, PT+0.52, z); yb = PT+0.55; }
    else { BY(1.3, 0.03, 1.3, DARK, x, PT, z); }
    const h = 3.0*sc; add(cyl(0.11*sc, 0.16*sc, h, 7), BARK, x, yb+h/2, z);
    for(const [dx,dz] of [[0.5,0],[-0.35,0.4],[-0.2,-0.45]]){ const b = add(cyl(0.05*sc,0.08*sc,1.4*sc,5), BARK, x+dx*sc*0.6, yb+h*0.85+0.35*sc, z+dz*sc*0.6); b.rotation.z = -dx*0.9; b.rotation.x = dz*0.9; }
    const cl = [[0,1.9,0,1.5],[0.9,1.3,0.3,1.1],[-0.8,1.4,0.5,1.1],[0.1,1.2,-0.95,1.15],[-0.3,2.6,-0.2,1.0],[0.6,2.3,0.7,0.9]];
    cl.forEach(([dx,dy,dz,r],i) => add(new THREE.IcosahedronGeometry(r*sc, 0), i%2?LEAF2:LEAF, x+dx*sc, yb+h+dy*sc-0.6*sc, z+dz*sc));
  }
  tree(13.6, -14.2); tree(13.6, 14.2, 0.95);
  for(const z of [-12.0, 12.0]) tree(16.5, z, 0.75, false);
  for(const x of [-14, -5, 4]) tree(x, -16.45, 0.7, false);
  for(const x of [-14, -2, 10.5]) tree(x, 16.45, 0.7, false);
  for(const x of [-15.5, -9, -2.5]) tree(x, -15.25, 0.8);

  // benches (steel frame, timber slats)
  function bench(x, z, ry){
    const g = group(x, PT, z); g.rotation.y = ry;
    for(const s of [-0.8, 0.8]){ BY(0.08, 0.45, 0.55, STL, s, 0, 0, g); BY(0.08, 0.5, 0.06, STL, s, 0.42, -0.25, g); }
    for(let k=0;k<3;k++) BY(1.9, 0.05, 0.13, WOOD, 0, 0.45, -0.17+k*0.17, g);
    for(let k=0;k<2;k++) BY(1.9, 0.12, 0.04, WOOD, 0, 0.6+k*0.2, -0.28, g);
  }
  bench(14.9, -2.6, Math.PI/2); bench(14.9, 2.6, Math.PI/2);
  bench(-12.2, -15.4, 0); bench(-5.7, -15.4, 0); bench(0.8, -15.4, 0);
  bench(11.8, -12.4, Math.PI/2); bench(11.8, 12.4, Math.PI/2);

  // sculpture on a granite plinth (abstract weathering-steel stabile)
  BY(2.8, 0.8, 2.8, GRAN, 13.7, PT, -7.2, undefined, 0.04);
  BY(3.0, 0.08, 3.0, GRANL, 13.7, PT+0.8, -7.2);
  { const sg = group(13.7, PT+0.88, -7.2);
    const f1 = extrude([[-1.1,0],[-0.5,0],[0.1,3.6],[-0.2,3.6]], 0.16, RUST, 0, sg, 0.02); f1.rotation.y = 0.5;
    const f2 = extrude([[0.3,0],[1.1,0],[0.0,4.4],[-0.25,4.2]], 0.16, RUST, 0, sg, 0.02); f2.rotation.y = -0.9;
    const ring = add(new THREE.TorusGeometry(0.9, 0.09, 6, 18), RUST, 0.1, 1.6, 0, sg); ring.rotation.y = 0.3;
    BY(1.4, 0.12, 1.0, RUST, 0, 0, 0, sg);
  }
  // blank monument sign
  BY(0.9, 0.25, 3.8, GRANL, 13.8, PT, 7.4);
  BY(0.5, 1.35, 3.5, GRAN, 13.8, PT+0.25, 7.4, undefined, 0.03);
  BY(0.05, 0.75, 2.9, BRONZE, 14.07, PT+0.55, 7.4);
  BY(0.06, 0.14, 3.5, team, 14.07, PT+1.45, 7.4);
  // team-colour banner on a flagpole
  BY(0.6, 0.3, 0.6, GRANL, 11.9, PT, 14.8);
  add(cyl(0.05,0.08,11,8), STL, 11.9, PT+0.3+5.5, 14.8);
  add(new THREE.SphereGeometry(0.12, 8, 6), BRONZE, 11.9, PT+11.38, 14.8);
  BY(0.04, 1.5, 2.4, team, 11.9, PT+9.8, 14.8+1.22);
  // bollards along the street edge
  for(let z=-9.75; z<=9.76; z+=1.5){ add(cyl(0.13,0.15,0.95,10), STEEL, 16.15, PT+0.475, z); add(cyl(0.16,0.16,0.06,10), STL, 16.15, PT+0.98, z); }
  // street lights
  function lamp(x, z, ry){
    const g = group(x, PT, z); g.rotation.y = ry;
    BY(0.4, 0.5, 0.4, STL, 0, 0, 0, g); add(cyl(0.06,0.1,6.5,8), STL, 0, 0.5+3.25, 0, g);
    BY(1.4, 0.08, 0.08, STL, -0.65, 6.7, 0, g); BY(0.7, 0.18, 0.32, STL, -1.35, 6.62, 0, g); BY(0.55, 0.04, 0.24, LAMP, -1.35, 6.52, 0, g);
  }
  for(const z of [-9.1, 0.0, 9.1]) lamp(17.35, z, 0);
  for(const x of [-9, 5]){ lamp(x, 17.35, -Math.PI/2); lamp(x, -17.35, Math.PI/2); }
  // litter bins, hydrant, bike rack, newspaper boxes, street sign
  for(const [x,z] of [[16.0,-11.0],[16.0,11.0],[-8, -16.2],[3.0,-16.2]]){ add(cyl(0.3,0.28,0.9,10), DARK, x, PT+0.45, z); add(cyl(0.34,0.34,0.08,10), STL, x, PT+0.94, z); }
  add(cyl(0.14,0.16,0.6,8), RED, 17.0, PT+0.3, -10.6); add(new THREE.SphereGeometry(0.15,8,5), RED, 17.0, PT+0.62, -10.6);
  B(0.42, 0.1, 0.1, RED, 17.0, PT+0.42, -10.6);
  for(let k=0;k<4;k++){ const z0 = 13.6 + k*0.75; for(const dz of [-0.25,0.25]) BY(0.06, 0.8, 0.06, STL, 16.9, PT, z0+dz); BY(0.06, 0.06, 0.56, STL, 16.9, PT+0.8, z0); }
  for(const [z,c] of [[-2.2, 0x9a2e1c],[-1.6, 0x2a5a8a],[-1.0, 0xd0c8b0]]){ BY(0.45, 1.0, 0.5, M(c), 17.45, PT, z); BY(0.4, 0.04, 0.3, mats.glass, 17.45, PT+0.85, z+0.1); }
  add(cyl(0.04,0.04,3.2,6), STL, 17.7, PT+1.6, 17.7); B(0.04, 0.22, 1.0, M(0x2f6b3a), 17.7, PT+3.0, 17.3); B(1.0, 0.22, 0.04, M(0x2f6b3a), 17.3, PT+2.75, 17.7);
  // planters with shrubs on the plinth terrace
  for(const s of [-1,1]){
    for(const x of [-15.2, -8.5, -2.5]){
      BY(3.6, 0.6, 1.2, GRANL, x, PLINTH, s*13.1, undefined, 0.03);
      for(const dx of [-1.2,-0.4,0.4,1.2]) add(new THREE.IcosahedronGeometry(0.42, 0), SHRUB, x+dx, PLINTH+0.75, s*13.1);
    }
    BY(1.2, 0.6, 3.0, GRANL, 8.2, PLINTH, s*12.0, undefined, 0.03);
    for(const dz of [-0.9, 0, 0.9]) add(new THREE.IcosahedronGeometry(0.42, 0), SHRUB, 8.2, PLINTH+0.75, s*12.0+dz);
  }
  // hot-dog cart on the plaza
  { const g = group(15.2, PT, -10.6);
    for(const dz of [-0.5,0.5]){ const w = add(cyl(0.3,0.3,0.08,12), mats.rubber, 0, 0.3, dz, g); w.rotation.x = Math.PI/2; }
    BY(0.9, 0.7, 1.6, M(0xc9c4b8), 0, 0.3, 0, g, 0.04); BY(0.06, 0.12, 1.6, team, 0.46, 0.75, 0, g);
    add(cyl(0.025,0.025,1.6,6), STL, 0, 1.0+0.8, 0, g);
    add(cyl(0.04,1.0,0.35,10), M(0xd8c25a), 0, 2.0, 0, g);
    BY(0.05, 0.05, 0.6, STL, -0.5, 0.95, 0, g);
  }
  // window-cleaning davit sockets on the setback parapets
  for(const s of [-1,1]) for(let x=-14; x<=4.01; x+=6){ BY(0.3, 0.6, 0.3, STL, x, L1+PAR, s*(LZ-0.2)); BY(0.12, 1.4, 0.12, STL, x, L1+PAR+0.6, s*(LZ-0.2)); }
  // column flanges: expose the steel I-section on the ground-floor columns
  for(const x of colX) for(const z of colZ){
    if(!(x===-17||x===7||z===-12||z===12)) continue;
    for(const s of [-1,1]) BY(1.1, L0-PLINTH-0.53, 0.08, STEEL, x, PLINTH+0.35, z+s*0.42);
  }
  // mast details: plan bracing, climbing rungs and feed lines
  for(const z of [-3.2, 3.2]){
    let y = CAP+0.5+0.6;
    for(const [w,h] of [[0.8,8],[0.55,8]]){
      for(let k=1;k<=h/2;k++){ const d = B(2*w*1.41, 0.06, 0.06, STEEL, -5, y+k*2-0.1, z); d.rotation.y = (k%2?1:-1)*Math.PI/4; }
      for(const dz of [-0.22, 0.22]) BY(0.05, h, 0.05, STL, -5+w+0.02, y, z+dz);
      for(let k=1;k<h/0.5;k++) if(k%4) B(0.04, 0.04, 0.44, STL, -5+w+0.02, y+k*0.5, z);
      BY(0.08, h, 0.08, DARK, -5-w+0.1, y, z+w-0.1);
      y += h + 0.12;
    }
  }
  // roof piping between the cooling towers and the penthouse
  for(const s of [-1,1]){
    BY(0.3, 0.3, 2.8, STL, -14.0, L2+0.6, s*2.4); BY(0.3, 0.9, 0.3, STL, -14.0, L2+0.08, s*1.2);
    for(const x of [-15.6, -14.8]) BY(0.4, 0.5, 0.4, MECHD, x, L2+0.08, s*7.8);
    BY(0.25, 0.25, 7, STL, -16.2, L2+0.4, s*4.5);
  }
  // kerb-ramp warning pads at the street corners
  for(const z of [-16.9, 16.9]) BY(0.9, 0.02, 1.2, M(0xc9a227), 17.4, PT, z);
  for(const x of [-16.9, 15.4]) for(const s of [-1,1]) BY(1.2, 0.02, 0.9, M(0xc9a227), x, PT, s*17.4);
  // flower planters at the front of the plaza
  for(const z of [-5.6, 5.6]){
    BY(1.2, 0.5, 2.2, GRANL, 12.2, PT, z, undefined, 0.03);
    for(const dz of [-0.6, 0, 0.6]) add(new THREE.IcosahedronGeometry(0.38, 0), dz ? SHRUB : M(0xb85c6a), 12.2, PT+0.65, z+dz);
  }
  // extra paving joints on the ramp side and beside the steps
  for(let x=-16.5; x<=-7.0; x+=1.5) BY(0.05, 0.012, 2.4, JOINT, x, PT, 15.3);
  for(const s of [-1,1]) for(let x=9.6; x<=11.41; x+=0.9) BY(0.05, 0.012, 6.0, JOINT, x, PT, s*13.4);
  // denser soffit downlights in front of the lobby
  for(let z=-11; z<=11.01; z+=2) B(0.5, 0.06, 0.5, LAMP, 5.75, L0-0.02, z);
  // granite panel joints on the plinth walls
  for(let x=PX0+1.5; x<PX1-0.2; x+=1.5) for(const s of [-1,1]) if(!(s>0 && x>-6.6)) BY(0.04, PLINTH-PT-0.25, 0.03, GRANL, x, PT+0.18, s*(PZ+0.005));
  for(let z=-PZ+1.5; z<PZ-0.2; z+=1.5){ BY(0.03, PLINTH-PT-0.25, 0.04, GRANL, PX0-0.005, PT+0.18, z); if(Math.abs(z)>10.1) BY(0.03, PLINTH-PT-0.25, 0.04, GRANL, PX1+0.005, PT+0.18, z); }
  // path-light bollards along the left side walk
  for(const x of [-12.2, -5.7, 0.8, 5.5]){ add(cyl(0.1,0.1,0.8,8), STEEL, x+2.2, PT+0.4, -14.35); B(0.22, 0.12, 0.22, LAMP, x+2.2, PT+0.86, -14.35); }
  // guard rail round the penthouse roof
  { const x0 = PXa-0.4, x1 = PXb+0.4, z0 = PZh+0.4, yr = CAP+0.5;
    for(let x=x0; x<=x1+0.01; x+=2) for(const s of [-1,1]) BY(0.06, 1.05, 0.06, STL, x, yr, s*z0);
    for(let z=-z0+2; z<z0-0.5; z+=2) for(const x of [x0, x1]) BY(0.06, 1.05, 0.06, STL, x, yr, z);
    for(const s of [-1,1]){ BY(x1-x0+0.06, 0.06, 0.06, STL, (x0+x1)/2, yr+1.0, s*z0); BY(0.06, 0.06, 2*z0, STL, s>0?x1:x0, yr+1.0, 0); }
  }
  // vent stacks and a small dish on each setback terrace
  for(const s of [-1,1]){
    const zc = s*(UZ+LZ)/2;
    for(const x of [-15, -9.5, 0.5]){ add(cyl(0.12,0.12,1.2,8), STL, x, L1+0.68, zc+s*0.6); add(cyl(0.2,0.2,0.1,8), STL, x, L1+1.3, zc+s*0.6); }
    BY(0.8, 0.4, 0.8, MECHD, 6.0, L1+0.08, zc); BY(0.12, 0.9, 0.12, STL, 6.0, L1+0.48, zc);
    const d = add(cyl(0.55,0.2,0.2,14), MECH, 6.0, L1+1.6, zc); d.rotation.z = 0.8;
  }
}});
