// Office tower 4 (standalone RTS copy) — dark steel-and-glass International Style skyscraper (generic, US).
// Lot 36 x 36 m (x,z in -18..18). The tower itself fills the lot: no plaza, no street furniture.
// +X = street / main entrance, +Z = right side, +Y up.
registerVehicle({ id:'office-steel-rts', name:'Steel tower (standalone)', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats} = K;
  const team = mats.team;
  let seed = 4127; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const STEEL  = paint(0x1d1a17, {roughness:0.55});
  const SPAN   = paint(0x2a241e, {roughness:0.5});
  const GLASS  = paint(0x4d3b29, {roughness:0.25});
  const LGLASS = M(0x3f3428, {roughness:0.2, transparent:true, opacity:0.5});
  const LOUV   = paint(0x2e2a26, {roughness:0.6});
  const LOUV2  = paint(0x3b3630, {roughness:0.55});
  const BLIND  = M(0xcdc4b2);  const BLIND2 = M(0xa99f8c);
  const GRAN   = paint(0x4d4946);  const GRANL = paint(0x6f6a65);  const GRANP = paint(0x5d5853);
  const TRAV   = paint(0xd9cdb3);
  const CONC   = paint(0xb8b4ab);
  const ROOF   = paint(0x55534f);
  const BRONZE = paint(0x5a4630, {roughness:0.45});
  const MECH   = paint(0x8e8f8c);  const MECHD = paint(0x6c6d6a);
  const DARK = mats.dark, LAMP = mats.lamp, RED = mats.red, STL = mats.steel;
  const B = (w,h,d,mat,x,y,z,parent,bev=0) => add(box(w,h,d,bev), mat, x, y, z, parent);
  const BY = (w,h,d,mat,x,y0,z,parent,bev=0) => B(w,h,d,mat,x,y0+h/2,z,parent,bev);

  // ---------- key dimensions ----------
  const SLAB = 0.3, PLINTH = 1.5;
  const FL = 4.0;
  const L0 = 10.4, NL = 30, L1 = L0 + NL*FL;   // lower shaft 10.4 .. 130.4
  const NU = 12, L2 = L1 + NU*FL;              // upper shaft 130.4 .. 178.4
  const TX0 = -16.4, TX1 = 15.6;               // tower x extent (32 m)
  const LZ = 16, UZ = 12;                      // half-widths in z: lower 32 m, upper 24 m
  const PAR = 1.7;
  const MECHFLOOR = 15;
  const midX = (TX0+TX1)/2;

  // ================= THIN LOT SLAB + GRANITE PLINTH + STEPS =================
  BY(36, SLAB, 36, CONC, 0, 0, 0, undefined, 0.02);                       // slab, underside y=0
  const PX0 = -17.4, PX1 = 16.4, PZ = 17.4;
  BY(PX1-PX0, PLINTH-SLAB, 2*PZ, GRAN, (PX0+PX1)/2, SLAB, 0, undefined, 0.03);
  BY(PX1-PX0+0.1, 0.18, 2*PZ+0.1, GRANP, (PX0+PX1)/2, SLAB, 0);           // base course
  // coping
  BY(PX1-PX0, 0.12, 0.5, GRANL, (PX0+PX1)/2, PLINTH-0.06, PZ-0.2); BY(PX1-PX0, 0.12, 0.5, GRANL, (PX0+PX1)/2, PLINTH-0.06, -PZ+0.2);
  BY(0.5, 0.12, 2*PZ, GRANL, PX0+0.2, PLINTH-0.06, 0);
  for(const s of [-1,1]) BY(0.5, 0.12, 7.2, GRANL, PX1-0.2, PLINTH-0.06, s*13.8);
  // granite panel joints on the plinth walls
  for(let x=PX0+1.5; x<PX1-0.2; x+=1.5) for(const s of [-1,1]) BY(0.04, PLINTH-SLAB-0.3, 0.03, GRANL, x, SLAB+0.18, s*(PZ+0.005));
  for(let z=-PZ+1.5; z<PZ-0.2; z+=1.5){ BY(0.03, PLINTH-SLAB-0.3, 0.04, GRANL, PX0-0.005, SLAB+0.18, z); if(Math.abs(z)>10.1) BY(0.03, PLINTH-SLAB-0.3, 0.04, GRANL, PX1+0.005, SLAB+0.18, z); }
  // front steps z -10..10, right under the arcade
  const RISE = (PLINTH-SLAB)/4;
  for(let k=0;k<4;k++){
    const d = 0.4*(4-k); BY(d+0.02, RISE*(k+1), 20, k%2?GRANL:GRANP, PX1+d/2-0.01, SLAB, 0, undefined, 0.02);
  }
  // step handrails
  for(const z of [-9.7, -3.2, 3.2, 9.7]){
    const xs = [17.8, 17.0, 16.2];
    const tops = xs.map(x => SLAB + RISE*Math.min(4, Math.max(1, Math.ceil((18-x)/0.4))) + 0.9);
    xs.forEach((x,i) => BY(0.06, 0.9, 0.06, STL, x, tops[i]-0.9, z));
    const len = Math.hypot(xs[0]-xs[2], tops[2]-tops[0]) + 0.3;
    const r = B(len, 0.06, 0.07, STL, (xs[0]+xs[2])/2, (tops[0]+tops[2])/2, z); r.rotation.z = -Math.atan2(tops[2]-tops[0], xs[0]-xs[2]);
  }
  // plinth-top paving joints under the arcade
  for(let z=-15; z<=15.01; z+=2) BY(1.9, 0.012, 0.04, GRANL, 14.6, PLINTH, z);
  for(let x=-15; x<=13.01; x+=2) for(const s of [-1,1]) BY(0.04, 0.012, 1.9, GRANL, x, PLINTH, s*15.4);

  // ================= CURTAIN-WALL FACE BUILDER =================
  // local x along the face, local z outward; glass plane z = 0. Bays of 4 lights.
  function face(cx, cz, nx, nz, L, y0, nFl, o={}){
    const g = group(cx, 0, cz); g.rotation.y = Math.atan2(nx, nz);
    const nb = Math.round(L/6), nl = 4*nb, lw = L/nl, bw = 4*lw, y1 = y0 + nFl*FL;
    const xL = i => -L/2 + i*lw;
    if(o.fascia !== false) for(let b=0;b<nb;b++){ B(bw-0.72, 1.2, 0.66, o.teamBase ? team : SPAN, xL(4*b+2), y0+0.6, 0.31, g); B(bw-0.72, 0.12, 0.72, STEEL, xL(4*b+2), y0+1.26, 0.33, g); }
    for(let f=1; f<nFl; f++){
      const yf = y0 + f*FL;
      for(let b=0;b<nb;b++){
        const xc = xL(4*b+2);
        B(bw-0.7, 1.2, 0.14, SPAN, xc, yf+0.5, 0.05, g);
        B(bw-0.7, 0.1, 0.24, STEEL, xc, yf+1.15, 0.1, g);                        // sill ledge
        if(o.mech === f){
          B(bw-0.7, 2.7, 0.12, LOUV, xc, yf+2.55, 0.05, g);
          for(let k=0;k<5;k++){ const bl = B(bw-0.7, 0.08, 0.3, STEEL, xc, yf+1.45+k*0.55, 0.2, g); bl.rotation.x = 0.5; }
        }
      }
      if(o.mech !== f) for(let i=0;i<nl;i++) if(rnd() < 0.13){
        const h = 0.7 + rnd()*1.9; B(lw-0.3, h, 0.06, rnd()<0.6?BLIND:BLIND2, xL(i)+lw/2, yf+FL-0.05-h/2, 0, g);
      }
    }
    if(o.blindsFirst) for(let i=0;i<nl;i++) if(rnd() < 0.11){ const h = 0.7 + rnd()*1.5; B(lw-0.3, h, 0.06, BLIND, xL(i)+lw/2, y0+FL-0.05-h/2, 0, g); }
    const mb = o.fascia === false ? y0 : y0 + 1.2;
    for(let i=1;i<nl;i++){
      const x = xL(i);
      if(i%4 === 0) B(0.7, y1+PAR+0.1-y0, 0.75, STEEL, x, (y0+y1+PAR+0.1)/2, 0.33, g);
      else plate([[x-0.16,-0.03],[x+0.16,-0.03],[x+0.16,0.05],[x+0.04,0.05],[x+0.04,0.5],[x+0.14,0.5],[x+0.14,0.58],[x-0.14,0.58],[x-0.14,0.5],[x-0.04,0.5],[x-0.04,0.05],[x-0.16,0.05]], mb, y1, STEEL, g, 0);
    }
    if(o.parapet !== false) for(let b=0;b<nb;b++){ B(bw-0.72, PAR, 0.98, o.teamTop ? team : SPAN, xL(4*b+2), y1+PAR/2, 0.15, g); B(bw-0.72, 0.12, 1.04, STEEL, xL(4*b+2), y1-0.06, 0.17, g); }
    return g;
  }
  function corner(x, z, sx, sz, y0, y1){ B(1.0, y1-y0, 1.0, STEEL, x+0.22*sx, (y0+y1)/2, z+0.22*sz); }

  // ================= LOWER SHAFT (32 x 32) =================
  BY(TX1-TX0, L1-L0, 2*LZ, GLASS, midX, L0, 0);
  face(TX1, 0,  1, 0, 2*LZ, L0, NL, {mech:MECHFLOOR});
  face(TX0, 0, -1, 0, 2*LZ, L0, NL, {mech:MECHFLOOR});
  face(midX,  LZ, 0,  1, TX1-TX0, L0, NL, {mech:MECHFLOOR, teamBase:true, teamTop:true});
  face(midX, -LZ, 0, -1, TX1-TX0, L0, NL, {mech:MECHFLOOR, teamBase:true, teamTop:true});
  for(const [x,sx] of [[TX0,-1],[TX1,1]]) for(const [z,sz] of [[-LZ,-1],[LZ,1]]) corner(x, z, sx, sz, L0, L1+PAR+0.1);

  // ================= UPPER SHAFT (32 x 24, set back on both sides) =================
  BY(TX1-TX0, L2-L1, 2*UZ, GLASS, midX, L1, 0);
  face(TX1, 0,  1, 0, 2*UZ, L1, NU, {fascia:false, blindsFirst:true, mech:NU-1});
  face(TX0, 0, -1, 0, 2*UZ, L1, NU, {fascia:false, blindsFirst:true, mech:NU-1});
  face(midX,  UZ, 0,  1, TX1-TX0, L1, NU, {fascia:true, mech:NU-1});
  face(midX, -UZ, 0, -1, TX1-TX0, L1, NU, {fascia:true, mech:NU-1});
  for(const [x,sx] of [[TX0,-1],[TX1,1]]) for(const [z,sz] of [[-UZ,-1],[UZ,1]]) corner(x, z, sx, sz, L1, L2+PAR+0.1);

  // ================= GROUND FLOOR: exposed columns, recessed lobby =================
  const colX = [], colZ = [];
  for(let k=0;k<=5;k++){ colX.push(TX0 + k*(TX1-TX0)/5); colZ.push(-LZ + k*2*LZ/5); }
  const perim = (x,z) => x===colX[0] || x===colX[5] || z===colZ[0] || z===colZ[5];
  for(const x of colX) for(const z of colZ){
    if(!perim(x,z)) continue;
    BY(0.9, L0-PLINTH, 0.9, STEEL, x, PLINTH, z);
    BY(1.25, 0.35, 1.25, GRANL, x, PLINTH, z);
    BY(1.1, 0.18, 1.1, STEEL, x, L0-0.18, z);
    for(const s of [-1,1]) BY(1.1, L0-PLINTH-0.53, 0.08, STEEL, x, PLINTH+0.35, z+s*0.42);  // I-section flanges
  }
  // arcade soffit slab edge
  BY(TX1-TX0, 0.6, 2*LZ, SPAN, midX, L0-0.6, 0);
  const LX0 = TX0+2.6, LX1 = TX1-2.6, LW = LZ-2.6;
  const LH = L0 - 0.6 - PLINTH;
  BY(LX1-LX0, LH, 2*LW, LGLASS, (LX0+LX1)/2, PLINTH, 0);
  for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const along = nx ? 2*LW : LX1-LX0, cx = nx ? (nx>0?LX1:LX0) : (LX0+LX1)/2, cz = nz ? nz*LW : 0;
    const g = group(cx, 0, cz); g.rotation.y = Math.atan2(nx, nz);
    const n = 16;
    for(let k=0;k<=n;k++){ const x = -along/2 + k*along/n; B(k%n?0.14:0.3, LH, 0.3, STEEL, x, PLINTH+LH/2, 0, g); }
    for(const [y,h] of [[PLINTH+0.1,0.2],[PLINTH+3.2,0.14],[PLINTH+LH-0.12,0.24]]) B(along, h, 0.24, STEEL, 0, y, 0.02, g);
  }
  // revolving doors and bronze swing doors on the front
  for(const z of [-5.0, 5.0]){
    add(cyl(1.35,1.35,2.6,20), LGLASS, LX1, PLINTH+1.3, z);
    add(cyl(1.5,1.5,0.32,20), STEEL, LX1, PLINTH+2.76, z);
    add(cyl(1.45,1.45,0.08,20), STEEL, LX1, PLINTH+0.04, z);
    for(const s of [-1,1]) BY(0.12, 2.6, 0.12, BRONZE, LX1+0.4, PLINTH, z+s*1.3);
  }
  for(const s of [-1,1]){
    BY(0.12, 2.7, 1.1, BRONZE, LX1+0.08, PLINTH, s*0.6);
    BY(0.06, 1.0, 0.05, LAMP, LX1+0.17, PLINTH+0.9, s*0.15);
  }
  BY(0.9, 0.18, 3.4, STEEL, LX1+0.4, PLINTH+2.9, 0);
  BY(0.06, 0.5, 3.0, team, LX1+0.85, PLINTH+2.75, 0);                      // team sign strip over the doors
  BY(0.06, 1.0, 5.4, team, TX1+0.65, L0+0.1, 0);                          // team entrance panel on the front fascia bay
  for(const s of [-1,1]) BY(0.08, 1.1, 0.08, STL, TX1+0.66, L0+0.05, s*2.74);  // panel edge trims
  for(const s of [-1,1]) for(const x of [midX-4, midX+4]){                  // side entrances
    BY(2.2, 2.7, 0.12, BRONZE, x, PLINTH, s*(LW+0.08));
    BY(2.6, 0.16, 0.8, STEEL, x, PLINTH+2.85, s*(LW+0.35));
  }
  // lobby interior
  BY(10, LH, 10, TRAV, midX-2, PLINTH, 0);
  BY(1.0, 1.1, 4.2, BRONZE, LX1-2.4, PLINTH, 0);
  BY(1.1, 0.04, 4.4, GRANL, LX1-2.4, PLINTH+1.1, 0);
  // soffit downlights in the arcade
  for(let x=TX0+1; x<=TX1-0.5; x+=2) for(let z=-LZ+1; z<=LZ-0.99; z+=2){
    if(x>LX0-0.3 && x<LX1+0.3 && Math.abs(z)<LW+0.3) continue;
    B(0.5, 0.06, 0.5, LAMP, x, L0-0.63, z);
  }

  // ================= SETBACK TERRACES (y = L1, both sides) =================
  for(const s of [-1,1]){
    const zc = s*(UZ+LZ)/2;
    BY(TX1-TX0-1, 0.08, LZ-UZ-0.6, ROOF, midX, L1, zc);
    for(const x of [-12, -2, 8]){
      BY(3.0, 1.3, 1.5, MECH, x, L1+0.08, zc, undefined, 0.04);
      for(const dx of [-0.75, 0.75]){ add(cyl(0.55,0.55,0.12,14), MECHD, x+dx, L1+1.44, zc); add(cyl(0.5,0.5,0.04,14), DARK, x+dx, L1+1.52, zc); }
      for(const dx of [-1.6, 1.6]) BY(0.2, 0.4, 1.2, STL, x+dx*0.85, L1+0.08, zc);
    }
    for(const x of [-7, 3, 12]){ add(cyl(0.22,0.22,0.9,10), MECHD, x, L1+0.53, zc); add(cyl(0.45,0.35,0.25,10), MECH, x, L1+1.05, zc); }
    BY(TX1-TX0-2, 0.18, 0.25, STL, midX, L1+0.08, s*(UZ+0.4));
    BY(1.2, 0.5, 1.2, MECHD, -15.2, L1+0.08, zc);
    for(const x of [-15, -9.5, 0.5, 5.5]){ add(cyl(0.12,0.12,1.2,8), STL, x, L1+0.68, zc+s*0.6); add(cyl(0.2,0.2,0.1,8), STL, x, L1+1.3, zc+s*0.6); }
    BY(0.8, 0.4, 0.8, MECHD, 14.0, L1+0.08, zc); BY(0.12, 0.9, 0.12, STL, 14.0, L1+0.48, zc);
    const d = add(cyl(0.55,0.2,0.2,14), MECH, 14.0, L1+1.6, zc); d.rotation.z = 0.8;
    // davit sockets on the setback parapet
    for(let x=-14; x<=14.01; x+=4){ BY(0.3, 0.6, 0.3, STL, x, L1+PAR, s*(LZ-0.2)); BY(0.12, 1.4, 0.12, STL, x, L1+PAR+0.6, s*(LZ-0.2)); }
  }

  // ================= MAIN ROOF + LOUVRED PENTHOUSE =================
  BY(TX1-TX0-0.6, 0.08, 2*UZ-0.6, ROOF, midX, L2, 0);
  const PH0 = L2+0.08, PH1 = L2+10, PXa = -11, PXb = 5, PZh = 6.5;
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
  const MX = -3, MZ = 3.2;
  function mast(x, z, yb){
    BY(2.4, 0.6, 2.4, GRANP, x, yb, z, undefined, 0.04);
    let y = yb + 0.6;
    const secs = [[0.8, 8], [0.55, 8], [0.32, 4]];
    secs.forEach(([w, h]) => {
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
    B(0.3, 0.3, 0.3, RED, x, y-4.2, z+0.4);
    const g = group(x, yb+4.6, z + (z>0?0.8:-0.8));
    B(0.1, 0.1, 0.5, STEEL, 0, 0, (z>0?0.25:-0.25), g);
    const dish = add(cyl(0.6,0.25,0.25,16), MECH, 0, 0, (z>0?0.6:-0.6), g); dish.rotation.x = Math.PI/2;
    for(const sx of [-1,1]) BY(0.32, 1.6, 0.12, MECH, x+sx*0.55, yb+10, z+(z>0?0.62:-0.62));
  }
  mast(MX, MZ, CAP+0.5); mast(MX, -MZ, CAP+0.5);
  for(const z of [-MZ, MZ]){
    let y = CAP+0.5+0.6;
    for(const [w,h] of [[0.8,8],[0.55,8]]){
      for(let k=1;k<=h/2;k++){ const d = B(2*w*1.41, 0.06, 0.06, STEEL, MX, y+k*2-0.1, z); d.rotation.y = (k%2?1:-1)*Math.PI/4; }
      for(const dz of [-0.22, 0.22]) BY(0.05, h, 0.05, STL, MX+w+0.02, y, z+dz);
      for(let k=1;k<h/0.5;k++) if(k%4) B(0.04, 0.04, 0.44, STL, MX+w+0.02, y+k*0.5, z);
      BY(0.08, h, 0.08, DARK, MX-w+0.1, y, z+w-0.1);
      y += h + 0.12;
    }
  }

  // ================= ROOF EQUIPMENT =================
  for(const z of [-4.2, 4.2]){                         // cooling towers behind the penthouse
    BY(3.4, 3.0, 3.4, MECH, -13.6, L2+0.08, z, undefined, 0.05);
    for(let k=0;k<5;k++) BY(3.5, 0.1, 0.1, MECHD, -13.6, L2+0.5+k*0.5, z+Math.sign(z)*1.72);
    add(cyl(1.2,1.3,0.9,16), MECHD, -13.6, L2+3.53, z);
    add(cyl(1.15,1.15,0.06,16), DARK, -13.6, L2+4.0, z);
    BY(1.2, 0.5, 0.5, STL, -11.5, L2+1.4, z);                                  // duct into penthouse
    BY(0.3, 0.9, 0.3, STL, -12.2, L2+0.08, z*0.4);                             // pipe riser
    BY(0.3, 0.3, Math.abs(z)*0.6+0.3, STL, -12.2, L2+0.98, z*0.7);            // pipe header
  }
  BY(0.25, 0.25, 16, STL, -15.6, L2+0.4, 0);                                   // drain line along the back parapet
  for(const z of [-7, 7]) BY(0.25, 0.32, 0.25, STL, -15.6, L2+0.08, z);
  for(const s of [-1,1]) for(const x of [-15, -14]) BY(0.4, 0.5, 0.4, MECHD, x, L2+0.08, s*9.8);
  // building-maintenance unit on rails at the front
  for(const z of [-1.1, 1.1]) BY(0.18, 0.2, 20, STL, 11.0, L2+0.08, z);
  for(let k=-4;k<=4;k++) BY(0.5, 0.06, 2.6, STL, 11.0, L2+0.08, k*2.4);       // rail sleepers
  BY(2.0, 1.4, 3.0, MECH, 11.0, L2+0.28, 0, undefined, 0.05);
  BY(0.6, 3.2, 0.6, MECHD, 10.6, L2+1.68, 0);
  BY(6.8, 0.4, 0.4, MECH, 13.7, L2+4.8, 0);
  BY(0.3, 0.5, 2.6, MECHD, 17.0, L2+4.6, 0);
  const CY = L2 - 22;                                  // gondola cradle on the front face
  for(const dz of [-1.2, 1.2]) BY(0.04, L2+4.6-CY-1.1, 0.04, STL, 17.0, CY+1.1, dz);
  BY(0.7, 0.1, 4.0, MECHD, 16.8, CY, 0); BY(0.08, 1.0, 4.0, MECH, 17.12, CY+0.1, 0);
  for(const dz of [-1.95, 1.95]) BY(0.7, 1.0, 0.08, MECH, 16.8, CY+0.1, dz);
  BY(0.7, 0.06, 4.0, STL, 16.8, CY+1.08, 0); BY(0.5, 0.12, 2.6, MECHD, 17.0, CY+1.1, 0);
  for(const dz of [-1.6, 1.6]) BY(0.5, 0.1, 0.1, STL, 16.4, CY+0.5, dz);       // standoff rollers to the piers
  // exhaust fans and vents in the side strips
  for(const s of [-1,1]) for(const x of [-9, -3, 3, 8]){
    BY(1.1, 0.6, 1.1, MECHD, x, L2+0.08, s*9.3);
    add(cyl(0.45,0.55,0.5,12), MECH, x, L2+0.93, s*9.3);
    add(cyl(0.7,0.7,0.08,12), MECHD, x, L2+1.22, s*9.3);
  }
  for(const s of [-1,1]) BY(1.2, 0.5, 1.2, MECHD, 13.5, L2+0.08, s*8.5);     // roof hatches
  BY(TX1-TX0-3, 0.18, 0.25, STL, midX, L2+0.08, 11.0);                         // conduit runs
  BY(TX1-TX0-3, 0.18, 0.25, STL, midX, L2+0.08, -11.0);
  // ladder up the penthouse front
  for(const dz of [-0.25, 0.25]) BY(0.06, PH1+1.6-L2, 0.06, STL, PXb+0.62, L2+0.08, 4.0+dz);
  for(let k=0;k<14;k++) BY(0.06, 0.05, 0.5, STL, PXb+0.62, L2+0.6+k*0.8, 4.0);
  // lightning rods and obstruction lights on the parapet corners
  for(const x of [TX0+0.2, TX1+0.2]) for(const z of [-UZ-0.2, UZ+0.2]){
    add(cyl(0.03,0.05,2.2,6), STL, x, L2+PAR+0.1+1.1, z);
    B(0.22, 0.22, 0.22, RED, x, L2+PAR+0.21, z+(z>0?-0.3:0.3));
  }
  for(const x of [TX0+0.2, TX1+0.2]) for(const z of [-LZ-0.2, LZ+0.2]) B(0.22, 0.22, 0.22, RED, x, L1+PAR+0.21, z+(z>0?-0.3:0.3));
  // guard rail round the penthouse roof
  { const x0 = PXa-0.4, x1 = PXb+0.4, z0 = PZh+0.4, yr = CAP+0.5;
    for(let x=x0; x<=x1+0.01; x+=2) for(const s of [-1,1]) BY(0.06, 1.05, 0.06, STL, x, yr, s*z0);
    for(let z=-z0+2; z<z0-0.5; z+=2) for(const x of [x0, x1]) BY(0.06, 1.05, 0.06, STL, x, yr, z);
    for(const s of [-1,1]){ BY(x1-x0+0.06, 0.06, 0.06, STL, (x0+x1)/2, yr+1.0, s*z0); BY(0.06, 0.06, 2*z0, STL, s>0?x1:x0, yr+1.0, 0); }
  }
}});
