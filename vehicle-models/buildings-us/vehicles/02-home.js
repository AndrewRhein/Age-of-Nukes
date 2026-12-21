registerVehicle({ id:'home', name:'House', nation:'United States', role:'Family home that raises the population cap', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const PI = Math.PI;
  // seeded random so the model is the same every load
  let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- materials ----------
  const lawn    = paint(0x5f8a3c), lawnB = paint(0x6b9644), lawnD = paint(0x557d35);
  const conc    = paint(0xb9b5ab), concD = M(0x8c897f), concL = paint(0xc8c4ba);
  const found   = paint(0x9d9a92);
  const sidingM = paint(0xc9c4b5), lap = M(0xb3ad9c);
  const trim    = paint(0xf0ede4), trimM = M(0xe6e2d8);
  const shing   = paint(0x4c4d50), sh1 = M(0x56575b), sh2 = M(0x444549), sh3 = M(0x3c3d40), ridgeM = M(0x36373a);
  const brick   = paint(0x8f4c38), mortar = M(0xb7a998), stone = paint(0x9b948a);
  const shutter = paint(0x2f3a45), doorM = mats.team;
  const mulch   = paint(0x4b3324), bark = paint(0x5a4433);
  const leaf1   = paint(0x3f6b2e), leaf2 = paint(0x4a7a33), leaf3 = paint(0x365e28), leaf4 = paint(0x557f3a);
  const wood    = paint(0xa57d55), woodD = M(0x8b6644), woodL = paint(0xb38b62);
  const metal   = M(0x8e9396, {roughness:0.55}), metalD = M(0x5d6266, {roughness:0.6});
  const glass   = mats.glass, dark = mats.dark, team = mats.team, lampM = mats.lamp;
  const asph    = M(0x3a3b3d);

  // ---------- small helpers ----------
  function B(w,h,d,mat,x,y,z,parent,rx=0,ry=0,rz=0,bev=0.02){
    const m = add(box(w,h,d,bev), mat, x,y,z, parent);
    m.rotation.set(rx,ry,rz); return m;
  }
  function C(rt,rb,h,mat,x,y,z,seg=12,parent){ return add(cyl(rt,rb,h,seg), mat, x,y,z, parent); }
  // wall faces: pos(u,y,out) -> world point, ang = rotation.y so local +z points out of the wall
  const FRONT = X0 => ({ pos:(u,y,o)=>[X0+o,y,u], ang: PI/2 });
  const REAR  = X0 => ({ pos:(u,y,o)=>[X0-o,y,u], ang:-PI/2 });
  const RIGHT = Z0 => ({ pos:(u,y,o)=>[u,y,Z0+o], ang: 0 });
  const LEFT  = Z0 => ({ pos:(u,y,o)=>[u,y,Z0-o], ang: PI });
  function onFace(face, u, y, parent){ const g = group(...face.pos(u,y,0), parent); g.rotation.y = face.ang; return g; }
  // a board lying on the wall: length along wall, height, thickness out
  function faceBox(face, u, y, out, len, h, th, mat, bev=0.01){
    const m = add(box(len,h,th,bev), mat, ...face.pos(u,y,out)); m.rotation.y = face.ang; return m;
  }

  // ---------- key dimensions ----------
  const P = 2.5/3.1;              // roof pitch (rise/run), about 9.7/12
  const Y0 = 0.1;                 // lawn top
  const FF = 0.6;                 // first floor / top of foundation
  const EAVE = 6.0;               // main wall plate
  const HX0 = -4.6, HX1 = 1.6, HZ0 = -8.5, HZ1 = 1.5;   // main house
  const HC = (HX0+HX1)/2, HH = (HX1-HX0)/2;              // ridge line x, half depth
  const GX0 = -4.2, GX1 = 2.0, GZ0 = 1.5, GZ1 = 8.6, GE = 3.15; // garage
  const GC = (GX0+GX1)/2, GH = (GX1-GX0)/2;
  const BZ0 = -8.5, BZ1 = -4.3, BX1 = 2.2, BC = (BZ0+BZ1)/2, BH = (BZ1-BZ0)/2; // front bump-out with cross gable
  const T = 0.18, OHE = 0.45, OHR = 0.35;                // roof thickness, eave and rake overhangs

  // =====================================================================
  // LOT
  // =====================================================================
  plate([[-7,-10],[6.78,-10],[6.78,10],[-7,10]], 0, Y0, lawn, undefined, 0.02);
  // mowing stripes on the front lawn
  for(let i=0;i<6;i++){
    const x0 = 2.35 + i*0.74; if(x0 > 6.6) break;
    plate([[x0,-9.95],[Math.min(x0+0.36,6.7),-9.95],[Math.min(x0+0.36,6.7),1.9],[x0,1.9]], Y0-0.01, Y0+0.012, i%2?lawnB:lawnD, undefined, 0);
  }
  // street kerb along the front edge, with a lowered cut at the driveway
  [[-10,1.75],[8.35,10]].forEach(([z0,z1]) => {
    add(box(0.22,0.2,z1-z0,0.03), concL, 6.89, 0.1, (z0+z1)/2);
  });
  add(box(0.22,0.12,8.35-1.75,0.03), concL, 6.89, 0.06, (1.75+8.35)/2);
  // driveway slab with expansion joints
  plate([[2.0,2.0],[6.78,2.0],[6.78,8.1],[2.0,8.1]], 0.02, 0.13, conc, undefined, 0.02);
  [3.2,4.4,5.6].forEach(x => add(box(0.04,0.012,6.06,0), concD, x, 0.133, 5.05));
  add(box(4.76,0.012,0.04,0), concD, 4.39, 0.133, 5.05);
  // flared apron at the kerb
  [[2.0,1.75],[8.1,8.35]].forEach(([za,zb]) => {
    plate([[6.2,za],[6.78,zb],[6.78,za]], 0.02, 0.12, conc, undefined, 0);
  });

  // =====================================================================
  // HOUSE MASSING
  // =====================================================================
  // foundation (exposed concrete)
  plate([[HX0-0.04,HZ0-0.04],[HX1+0.04,HZ0-0.04],[HX1+0.04,BZ1],[BX1+0.04,BZ1],[BX1+0.04,HZ1],[HX0-0.04,HZ1]], 0, FF, found, undefined, 0.02);
  plate([[GX0-0.04,GZ0],[GX1+0.04,GZ0],[GX1+0.04,GZ1+0.04],[GX0-0.04,GZ1+0.04]], 0, 0.32, found, undefined, 0.02);
  // main two-storey block (walls + side gables in one profile)
  extrude([[HX0,FF-0.02],[HX1,FF-0.02],[HX1,EAVE],[HC,EAVE+HH*P],[HX0,EAVE]], HZ1-HZ0, sidingM, (HZ0+HZ1)/2, undefined, 0.0);
  // front bump-out under the cross gable (built in a frame turned so its ridge runs along X)
  const BG = group(0,0,0); BG.rotation.y = PI/2;      // local u = -world z, local z = world x
  extrude([[-BZ1,FF-0.02],[-BZ0,FF-0.02],[-BZ0,EAVE],[-BC,EAVE+BH*P],[-BZ1,EAVE]], BX1-0.6, sidingM, (BX1+0.6)/2, BG, 0.0);
  // garage
  extrude([[GX0,0.28],[GX1,0.28],[GX1,GE],[GC,GE+GH*P],[GX0,GE]], GZ1-GZ0, sidingM, (GZ0+GZ1)/2, undefined, 0.0);

  // =====================================================================
  // ROOFS
  // =====================================================================
  // gable roof in a local frame (u across, z along ridge). eaves: {lo:[z0,z1,teamBand], hi:[...]}
  function gableRoof(G, o){
    const {c, h, ye, a0, a1, r0, r1} = o;
    const uL = c-h-OHE, uR = c+h+OHE, yO = ye-OHE*P, yR = ye+h*P;
    const z0 = a0-r0, z1 = a1+r1, len = z1-z0, zm = (z0+z1)/2;
    const th = Math.atan(P), Ls = (h+OHE)*Math.sqrt(1+P*P);
    // slab parts: with eave overhang, and (optionally) a narrower part that runs back into a bigger roof
    const parts = o.split!=null ? [[o.split, z1, OHE], [z0, o.split+0.02, -0.06]] : [[z0, z1, OHE]];
    parts.forEach(([za, zb, oh]) => {
      const a = c-h-oh, b = c+h+oh, yo = ye-oh*P;
      extrude([[a,yo],[c,yR],[b,yo],[b,yo+T],[c,yR+T],[a,yo+T]], zb-za, shing, (za+zb)/2, G, 0.0);
      // shingle courses, broken into staggered tabs of three shades
      [-1,1].forEach(s => {
        let row = 0;
        for(let d=0.2; d<Ls-0.12; d+=0.25, row++){
          if((h+OHE) - d*Math.cos(th) > h+oh-0.06) continue;
          const u = c + s*(h+OHE) - s*d*Math.cos(th), y = yO + T + d*Math.sin(th);
          const nu = s*Math.sin(th)*0.016, ny = Math.cos(th)*0.016;
          let start = za + 0.02 + (row%2 ? 0.3 + rnd()*0.4 : 0);
          if(start > za + 0.02 && !(o.hide && o.hide(s, u, (za+start)/2))){ const sh = [sh1,sh2,sh3][Math.floor(rnd()*3)]; const m = add(box(0.17,0.03,start-za-0.05,0.008), sh, u+nu, y+ny, za+(start-za)/2, G); m.rotation.z = -s*th; }
          while(start < zb - 0.05){
            const seg = Math.min(1.1 + rnd()*1.5, zb - 0.02 - start);
            if(seg > 0.08 && !(o.hide && o.hide(s, u, start+seg/2))){
              const sh = [sh1,sh2,sh3][Math.floor(rnd()*3)];
              const m = add(box(0.17,0.03,seg-0.03,0.008), sh, u+nu, y+ny, start+seg/2, G);
              m.rotation.z = -s*th;
            }
            start += seg;
          }
        }
      });
    });
    // ridge cap
    const cz0 = o.split!=null ? z0+0.3 : z0-0.02;
    add(box(0.34,0.09,z1+0.02-cz0,0.02), ridgeM, c, yR+T+0.02, (cz0+z1+0.02)/2, G);
    if(o.ridgeVent) add(box(0.22,0.07,len-1.2,0.02), ridgeM, c, yR+T+0.09, zm, G);
    // rake boards on exposed gable ends
    (o.rakes||[1,1]).forEach((on,k) => {
      if(!on) return;
      const zz = k ? z1+0.03 : z0-0.03;
      [-1,1].forEach(s => {
        const m = add(box(Ls+0.1,0.24,0.06,0.015), trim, c + s*(h+OHE)/2, (yO+yR)/2 + T/2 - 0.03, zz, G);
        m.rotation.z = -s*th;
      });
    });
    // fascia, team band segments, gutters
    [['lo',-1,uL],['hi',1,uR]].forEach(([key,s,ue]) => {
      const e = o.eaves && o.eaves[key]; if(!e) return;
      const [e0,e1,band] = e, el = e1-e0, em = (e0+e1)/2;
      add(box(0.06,T+0.1,el,0.015), trim, ue + s*0.03, yO+T/2-0.03, em, G);
      // K-style gutter with end caps and hangers
      add(box(0.15,0.14,el,0.02), trimM, ue + s*0.12, yO+T-0.12, em, G);
      add(box(0.16,0.15,0.03,0), trim, ue + s*0.12, yO+T-0.12, e0+0.015, G);
      add(box(0.16,0.15,0.03,0), trim, ue + s*0.12, yO+T-0.12, e1-0.015, G);
      for(let zz=e0+0.6; zz<e1-0.3; zz+=0.9) add(box(0.2,0.025,0.035,0), metalD, ue + s*0.1, yO+T-0.05, zz, G);
    });
    return {uL,uR,yO,yR,z0,z1};
  }

  // main roof (ridge along Z)
  const MR = gableRoof(root(), {c:HC, h:HH, ye:EAVE, a0:HZ0, a1:HZ1, r0:OHR, r1:OHR, ridgeVent:true,
    hide:(s,u,z) => { if(s < 0 || u < -0.3 || Math.abs(z-BC) > BH+OHE-0.15) return false;
      return EAVE + (BH - Math.abs(z-BC))*P > EAVE + (HH - (u-HC))*P + 0.1; },
    eaves:{lo:[HZ0-OHR, HZ1+OHR, true], hi:[BZ1+OHE, HZ1+OHR, true]}});
  // cross gable over the bump-out (ridge along X)
  const CR = gableRoof(BG, {c:-BC, h:BH, ye:EAVE, a0:-0.5, a1:BX1, r0:0, r1:OHR, rakes:[0,1], split:HX1+0.05,
    eaves:{lo:[1.95, BX1+OHR, false], hi:[1.95, BX1+OHR, false]}});
  // garage roof (ridge along Z, butts into the house)
  const GR = gableRoof(root(), {c:GC, h:GH, ye:GE, a0:GZ0, a1:GZ1, r0:0, r1:OHR, rakes:[0,1],
    eaves:{lo:[GZ0, GZ1+OHR, false], hi:[GZ0+0.05, GZ1+OHR, false]}});

  // =====================================================================
  // WINDOWS, DOORS, SIDING
  // =====================================================================
  const shutterL = M(0x3b4855);
  const openings = new Map();   // face key -> list of {u0,u1,y0,y1}
  function opening(key, u0, u1, y0, y1){ if(!openings.has(key)) openings.set(key, []); openings.get(key).push({u0,u1,y0,y1}); }
  // double-hung window with casing, sill, grilles and louvred shutters
  function dhWindow(key, face, u, ySill, w, h, o={}){
    const g = onFace(face, u, ySill);
    const shut = o.shutters !== false;
    B(w, h, 0.03, glass, 0, h/2, 0.03, g, 0,0,0,0.005);
    B(w+0.3, 0.16, 0.08, trim, 0, h+0.08, 0.04, g);
    B(w+0.4, 0.045, 0.12, trim, 0, h+0.18, 0.06, g);
    [-1,1].forEach(s => B(0.12, h, 0.07, trim, s*(w/2+0.06), h/2, 0.035, g));
    B(w+0.34, 0.07, 0.17, trim, 0, -0.035, 0.085, g);
    B(w+0.06, 0.1, 0.04, trim, 0, -0.12, 0.02, g);
    // sashes
    B(w, 0.07, 0.05, trimM, 0, h/2, 0.05, g, 0,0,0,0.01);
    B(w, 0.08, 0.05, trimM, 0, 0.04, 0.05, g, 0,0,0,0.01);
    B(w, 0.06, 0.05, trimM, 0, h-0.03, 0.05, g, 0,0,0,0.01);
    [-1,1].forEach(s => B(0.05, h, 0.05, trimM, s*(w/2-0.025), h/2, 0.05, g, 0,0,0,0.01));
    if(o.grid !== false){
      B(0.03, h-0.12, 0.04, trimM, 0, h/2, 0.05, g, 0,0,0,0.005);
      B(w, 0.03, 0.04, trimM, 0, h*0.75, 0.05, g, 0,0,0,0.005);
      B(w, 0.03, 0.04, trimM, 0, h*0.25, 0.05, g, 0,0,0,0.005);
    }
    let half = w/2 + 0.17;
    if(shut){
      const sw = Math.min(0.42, w*0.46);
      [-1,1].forEach(s => {
        const x = s*(w/2 + 0.13 + sw/2);
        B(sw, h+0.04, 0.04, shutter, x, h/2, 0.03, g, 0,0,0,0.01);
        B(sw, 0.07, 0.03, shutter, x, h/2, 0.06, g, 0,0,0,0.008);
        const n = Math.max(3, Math.round(h/0.32));
        for(let k=0;k<n;k++){
          const yy = h/2 + 0.12 + k*((h/2-0.22)/(n-1));
          B(sw-0.08, 0.025, 0.025, shutterL, x, yy, 0.06, g, 0,0,0,0.006);
          B(sw-0.08, 0.025, 0.025, shutterL, x, h - yy, 0.06, g, 0,0,0,0.006);
        }
      });
      half = w/2 + 0.17 + sw;
    }
    opening(key, u-half, u+half, ySill-0.2, ySill+h+0.24);
    return g;
  }
  // siding courses on a wall, cut around openings. spans(y) -> [[u0,u1],...]
  function siding(key, face, spans, y0, y1, step=0.21){
    const ops = openings.get(key) || [];
    for(let y=y0+0.12; y<y1-0.04; y+=step){
      let segs = spans(y);
      ops.forEach(op => {
        if(y < op.y0 || y > op.y1) return;
        const out = [];
        segs.forEach(([a,b]) => {
          if(op.u1 <= a || op.u0 >= b){ out.push([a,b]); return; }
          if(op.u0 > a) out.push([a, op.u0]);
          if(op.u1 < b) out.push([op.u1, b]);
        });
        segs = out;
      });
      segs.forEach(([a,b]) => { if(b-a > 0.14) faceBox(face, (a+b)/2, y, 0.012, b-a, 0.045, 0.026, lap, 0.008); });
    }
  }
  // cedar-shake shingles for the gable triangles, staggered rows cut around openings
  const shakeA = paint(0x9e9786), shakeB = M(0x8f8877), shakeC = M(0xa8a190);
  function shakes(key, face, spans, y0, y1, step=0.17){
    const ops = openings.get(key) || [];
    let row = 0;
    for(let y=y0+0.1; y<y1-0.05; y+=step, row++){
      let segs = spans(y);
      ops.forEach(op => {
        if(y < op.y0 || y > op.y1) return;
        const out = [];
        segs.forEach(([a,b]) => { if(op.u1 <= a || op.u0 >= b){ out.push([a,b]); return; } if(op.u0 > a) out.push([a, op.u0]); if(op.u1 < b) out.push([op.u1, b]); });
        segs = out;
      });
      segs.forEach(([a,b]) => {
        let u = a + (row%2 ? 0.12 : 0);
        if(u > a+0.05 && u-a > 0.06) faceBox(face, (a+u)/2, y, 0.02, u-a-0.012, step+0.02, 0.03, shakeB, 0.006);
        while(u < b-0.04){
          const w = Math.min(0.2 + rnd()*0.14, b-u);
          if(w > 0.05) faceBox(face, u+w/2, y, 0.02 + (rnd()<0.3?0.008:0), w-0.012, step+0.02, 0.03, [shakeA,shakeB,shakeC][Math.floor(rnd()*3)], 0.006);
          u += w;
        }
      });
    }
  }
  const fF = FRONT(HX1), fB = FRONT(BX1), fG = FRONT(GX1), fR = REAR(HX0), fGR = REAR(GX0);
  const fL = LEFT(HZ0), fRH = RIGHT(HZ1), fGS = RIGHT(GZ1), fBS = RIGHT(BZ1), fGL = LEFT(GZ0);

  // ---- front of main block (behind the porch) ----
  const DZ = -2.3;                                     // front door centre
  dhWindow('F', fF, -0.15, 1.3, 0.95, 1.5);
  dhWindow('F', fF, DZ, 4.05, 0.85, 1.35);
  dhWindow('F', fF, -0.15, 4.05, 0.85, 1.35);
  // front door: team-colour panel door with sidelights, casing and lanterns
  {
    const g = onFace(fF, DZ, FF);
    B(0.95, 2.1, 0.06, doorM, 0, 1.05, 0.04, g);
    [0.42, 1.02, 1.62].forEach((yy,i) => [-1,1].forEach(s => B(0.3, i===2?0.62:0.5, 0.03, doorM, s*0.2, yy + (i===2?0.06:0), 0.085, g, 0,0,0,0.012)));
    C(0.035,0.035,0.06, M(0xc9a44a,{roughness:0.4}), -0.36, 1.0, 0.1, 10, g).rotation.x = PI/2;
    B(0.06, 0.18, 0.03, M(0xc9a44a,{roughness:0.4}), -0.36, 1.05, 0.08, g);
    [-1,1].forEach(s => {
      B(0.3, 1.75, 0.03, glass, s*0.7, 1.12, 0.03, g, 0,0,0,0.005);
      B(0.32, 0.3, 0.05, trim, s*0.7, 0.15, 0.04, g);
      for(let k=1;k<4;k++) B(0.3, 0.03, 0.04, trimM, s*0.7, 0.3 + k*0.44, 0.05, g, 0,0,0,0.005);
      B(0.08, 2.1, 0.07, trim, s*0.515, 1.05, 0.035, g);
      B(0.12, 2.24, 0.08, trim, s*0.92, 1.12, 0.04, g);
      // wall lantern
      B(0.1, 0.12, 0.08, dark, s*1.15, 1.75, 0.04, g);
      B(0.16, 0.26, 0.16, glass, s*1.15, 1.95, 0.13, g, 0,0,0,0.01);
      B(0.2, 0.05, 0.2, dark, s*1.15, 2.1, 0.13, g);
      B(0.1, 0.04, 0.1, dark, s*1.15, 1.8, 0.13, g);
    });
    B(1.96, 0.18, 0.09, trim, 0, 2.3, 0.045, g);
    B(2.06, 0.05, 0.13, trim, 0, 2.41, 0.065, g);
    B(1.9, 0.04, 0.12, M(0x8d8a82), 0, 0.0, 0.07, g);                 // threshold
    B(0.5, 0.12, 0.02, trim, 0.62, 2.65, 0.02, g);                     // house number plaque
    [0.47,0.57,0.67,0.77].forEach(xx => B(0.05, 0.08, 0.02, dark, xx, 2.65, 0.035, g, 0,0,0,0.005));
    opening('F', DZ-1.35, DZ+1.35, FF-0.1, FF+2.5);
  }
  siding('F', fF, () => [[BZ1, HZ1]], FF, EAVE);

  // ---- bump-out front with triple window, two upper windows and an attic vent ----
  {
    // mulled triple window: centre picture window flanked by double-hung units
    const g = onFace(fB, BC, 1.15);
    const ws = [0.62, 1.2, 0.62], hh = 1.55; let x = -1.37;
    B(2.9, 0.17, 0.08, trim, 0, hh+0.085, 0.04, g); B(3.0, 0.045, 0.12, trim, 0, hh+0.19, 0.06, g);
    B(2.94, 0.07, 0.17, trim, 0, -0.035, 0.085, g); B(2.7, 0.1, 0.04, trim, 0, -0.12, 0.02, g);
    ws.forEach((w,i) => {
      const cx = x + w/2;
      B(w, hh, 0.03, glass, cx, hh/2, 0.03, g, 0,0,0,0.005);
      B(w, 0.08, 0.05, trimM, cx, 0.04, 0.05, g, 0,0,0,0.01);
      B(w, 0.06, 0.05, trimM, cx, hh-0.03, 0.05, g, 0,0,0,0.01);
      if(i !== 1){ B(w, 0.07, 0.05, trimM, cx, hh/2, 0.05, g, 0,0,0,0.01); B(0.03, hh-0.1, 0.04, trimM, cx, hh/2, 0.05, g, 0,0,0,0.005); }
      else { B(w, 0.03, 0.04, trimM, cx, hh*0.8, 0.05, g, 0,0,0,0.005); }
      x += w + 0.08;
    });
    [-1.41, -0.71, 0.71, 1.41].forEach(xx => B(0.1, hh, 0.07, trim, xx, hh/2, 0.035, g));
    opening('B', BC-1.55, BC+1.55, 0.9, 1.15+hh+0.3);
    dhWindow('B', fB, BC-0.95, 4.05, 0.8, 1.35);
    dhWindow('B', fB, BC+0.95, 4.05, 0.8, 1.35);
    // louvred gable vent
    const v = onFace(fB, BC, 6.55);
    B(0.75, 0.75, 0.05, trim, 0, 0, 0.025, v, 0,0,PI/4);
    B(0.55, 0.55, 0.04, M(0xdedad0), 0, 0, 0.05, v, 0,0,PI/4);
    for(let k=-2;k<=2;k++) B(0.62 - Math.abs(k)*0.2, 0.035, 0.03, trimM, 0, k*0.12, 0.075, v, 0.3,0,0,0.005);
    opening('B', BC-0.6, BC+0.6, 6.0, 7.1);
    siding('B', fB, () => [[BZ0, BZ1]], FF, EAVE-0.15);
    shakes('B', fB, y => { const hw = BH - (y-EAVE+0.1)/P; return hw > 0.1 ? [[BC-hw+0.03, BC+hw-0.03]] : []; }, EAVE-0.12, EAVE+BH*P);
    // short return walls of the bump-out
    siding('BS', fBS, () => [[HX1, BX1]], FF, EAVE);
  }

  // ---- left gable end (with brick chimney) ----
  dhWindow('L', fL, -3.4, 1.3, 0.9, 1.5);
  dhWindow('L', fL, 0.55, 1.3, 0.9, 1.5);
  dhWindow('L', fL, -3.4, 4.05, 0.85, 1.35);
  dhWindow('L', fL, 0.55, 4.05, 0.85, 1.35);
  opening('L', -2.5, -0.5, 0, 12);                      // chimney
  siding('L', fL, () => [[HX0, BX1]], FF, EAVE-0.15);
  shakes('L', fL, y => { const hw = HH - (y-EAVE+0.1)/P; return hw > 0.1 ? [[HC-hw+0.03, HC+hw-0.03]] : []; }, EAVE-0.06, EAVE+HH*P);

  // ---- rear ----
  dhWindow('R', fR, -6.9, 1.3, 0.9, 1.5);
  dhWindow('R', fR, -0.6, 1.65, 1.1, 1.1, {shutters:false});     // kitchen window over the sink
  dhWindow('R', fR, -6.9, 4.05, 0.85, 1.35);
  dhWindow('R', fR, -3.6, 4.45, 0.6, 0.95, {grid:false});         // bathroom
  dhWindow('R', fR, -0.6, 4.05, 0.85, 1.35);
  {
    // sliding patio door
    const g = onFace(fR, -3.2, FF);
    B(1.9, 2.15, 0.06, trimM, 0, 1.075, 0.03, g);
    [-1,1].forEach(s => { B(0.82, 1.98, 0.03, glass, s*0.44, 1.07, 0.06, g, 0,0,0,0.005); B(0.04, 0.3, 0.03, dark, s*0.06, 1.05, 0.08, g); });
    B(0.06, 2.0, 0.05, trimM, 0, 1.07, 0.08, g);
    B(2.1, 0.16, 0.08, trim, 0, 2.23, 0.04, g);
    [-1,1].forEach(s => B(0.12, 2.2, 0.07, trim, s*1.0, 1.1, 0.035, g));
    opening('R', -4.3, -2.1, FF-0.1, FF+2.45);
    // floodlight over the door
    B(0.12, 0.1, 0.08, dark, 0, 2.55, 0.04, g);
    [-1,1].forEach(s => { const m = B(0.14, 0.12, 0.12, lampM, s*0.11, 2.52, 0.12, g); m.rotation.y = s*0.4; m.rotation.x = 0.4; });
  }
  siding('R', fR, () => [[HZ0, HZ1]], FF, EAVE);

  // ---- right gable of the main block, visible above the garage roof ----
  {
    const v = onFace(fRH, HC, 6.85);
    B(0.75, 0.75, 0.05, trim, 0, 0, 0.025, v, 0,0,PI/4);
    B(0.55, 0.55, 0.04, M(0xdedad0), 0, 0, 0.05, v, 0,0,PI/4);
    for(let k=-2;k<=2;k++) B(0.62 - Math.abs(k)*0.2, 0.035, 0.03, trimM, 0, k*0.12, 0.075, v, 0.3,0,0,0.005);
    opening('RH', HC-0.6, HC+0.6, 6.3, 7.4);
    siding('RH', fRH, y => {
      const out = [];
      if(y <= EAVE){
        const gw = (GE+GH*P+T - y)/P;                      // garage roof covers |x-GC| < gw
        if(gw <= 0) out.push([HX0, HX1]);
        else { if(GC-gw > HX0+0.1) out.push([HX0, GC-gw]); if(GC+gw < HX1) out.push([GC+gw, HX1]); else if(y > GE) {} }
        if(y < GE+0.3) out.push([HX0, GX0]);
        return out.filter(([a,b]) => b > a);
      }
      return [];
    }, FF, EAVE);
    shakes('RH', fRH, y => { const hw = HH - (y-EAVE+0.1)/P; return hw > 0.1 ? [[HC-hw+0.03, HC+hw-0.03]] : []; }, EAVE+0.25, EAVE+HH*P);
  }

  // ---- garage: two paneled sectional doors ----
  const DOORZ = [3.35, 6.75], DW = 2.6, DH = 2.2;
  DOORZ.forEach(dz => {
    const g = onFace(fG, dz, 0.15);
    B(DW, DH, 0.06, trimM, 0, DH/2, 0.03, g);
    for(let r=0;r<4;r++){
      const yy = 0.3 + r*0.53;
      for(let c=0;c<4;c++){
        const xx = -DW/2 + 0.33 + c*0.647;
        if(r === 3) B(0.52, 0.32, 0.03, glass, xx, yy+0.02, 0.07, g, 0,0,0,0.005);
        else B(0.54, 0.38, 0.04, trim, xx, yy, 0.075, g, 0,0,0,0.015);
      }
      if(r) B(DW, 0.025, 0.02, M(0xc9c5bb), 0, yy-0.265, 0.065, g, 0,0,0,0);
    }
    B(DW+0.3, 0.18, 0.08, trim, 0, DH+0.09, 0.04, g);
    [-1,1].forEach(s => B(0.15, DH, 0.07, trim, s*(DW/2+0.075), DH/2, 0.035, g));
    B(0.3, 0.04, 0.03, dark, 0, 0.35, 0.09, g);           // handle
    // carriage-style strap hinges and pull handles
    [-1,1].forEach(s => {
      [0.62, 1.68].forEach(yy => B(0.42, 0.05, 0.02, dark, s*(DW/2-0.25), yy, 0.105, g, 0,0,0,0.005));
      B(0.03, 0.2, 0.03, dark, s*0.18, 1.0, 0.11, g, 0,0,0,0.005);
    });
    opening('G', dz-DW/2-0.2, dz+DW/2+0.2, 0, DH+0.4);
  });
  // coach lights on the garage front
  [GZ0+0.45, 5.05, GZ1-0.45].forEach(z => {
    const g = onFace(fG, z, 1.85);
    B(0.12, 0.2, 0.06, dark, 0, 0, 0.03, g); B(0.05, 0.05, 0.12, dark, 0, 0.05, 0.1, g);
    B(0.18, 0.28, 0.18, glass, 0, 0.0, 0.2, g, 0,0,0,0.01); B(0.24, 0.05, 0.24, dark, 0, 0.16, 0.2, g); B(0.08, 0.06, 0.08, dark, 0, 0.21, 0.2, g); B(0.14,0.04,0.14, dark, 0,-0.16,0.2,g);
  });
  opening('G', GZ0+0.25, GZ0+0.65, 1.6, 2.2); opening('G', GZ1-0.65, GZ1-0.25, 1.6, 2.2); opening('G', 4.85, 5.25, 1.6, 2.2);
  siding('G', fG, () => [[GZ0, GZ1]], 0.32, GE);
  siding('GL', fGL, () => [[HX1, GX1]], 0.32, GE);
  // garage right side: service door and a window, plus the gable vent
  {
    const g = onFace(fGS, -1.3, 0.32);
    B(0.9, 2.05, 0.05, trim, 0, 1.025, 0.03, g);
    B(0.62, 0.7, 0.03, glass, 0, 1.55, 0.06, g, 0,0,0,0.005);
    B(0.03, 0.7, 0.04, trimM, 0, 1.55, 0.07, g, 0,0,0,0.005); B(0.62, 0.03, 0.04, trimM, 0, 1.55, 0.07, g, 0,0,0,0.005);
    [-1,1].forEach(s => { B(0.28, 0.6, 0.03, trimM, s*0.17, 0.55, 0.06, g, 0,0,0,0.01); B(0.12, 2.12, 0.07, trim, s*0.51, 1.06, 0.035, g); });
    B(1.14, 0.16, 0.08, trim, 0, 2.15, 0.04, g);
    C(0.035,0.035,0.05, M(0xc9a44a), 0.33, 1.0, 0.07, 10, g).rotation.x = PI/2;
    B(0.1, 0.16, 0.06, dark, 0, 2.45, 0.03, g); B(0.16, 0.22, 0.14, glass, 0, 2.45, 0.12, g, 0,0,0,0.01); B(0.2,0.04,0.18,dark,0,2.58,0.12,g);
    opening('GS', -1.95, -0.65, 0.2, 2.7);
    dhWindow('GS', fGS, -3.4, 1.25, 0.8, 1.2, {shutters:false});
    const v = onFace(fGS, GC, 4.3);
    B(0.62, 0.62, 0.05, trim, 0, 0, 0.025, v, 0,0,PI/4);
    B(0.44, 0.44, 0.04, M(0xdedad0), 0, 0, 0.05, v, 0,0,PI/4);
    for(let k=-1;k<=1;k++) B(0.5 - Math.abs(k)*0.2, 0.035, 0.03, trimM, 0, k*0.12, 0.075, v, 0.3,0,0,0.005);
    opening('GS', GC-0.5, GC+0.5, 3.8, 4.8);
    siding('GS', fGS, y => {
      if(y <= GE) return [[GX0, GX1]];
      const hw = GH - (y-GE)/P; return hw > 0.1 ? [[GC-hw+0.05, GC+hw-0.05]] : [];
    }, 0.32, GE+GH*P);
  }
  // garage rear window and siding
  dhWindow('GR', fGR, 5.0, 1.25, 0.8, 1.2, {shutters:false});
  siding('GR', fGR, () => [[GZ0, GZ1]], 0.32, GE);

  // ---- corner boards and skirt boards ----
  [[HX0,HZ0,FF,EAVE],[BX1,HZ0,FF,EAVE],[BX1,BZ1,FF,EAVE],[HX0,HZ1,FF,EAVE],
   [GX1,GZ0,0.3,GE],[GX1,GZ1,0.3,GE],[GX0,GZ1,0.3,GE]].forEach(([x,z,y0,y1]) => B(0.16, y1-y0, 0.16, trim, x, (y0+y1)/2, z, undefined, 0,0,0,0.015));
  // skirt (water table) boards
  [[fF,(BZ1+HZ1)/2,HZ1-BZ1],[fB,BC,BZ1-BZ0],[fL,(HX0+BX1)/2,BX1-HX0],[fR,(HZ0+HZ1)/2,HZ1-HZ0],[fBS,(HX1+BX1)/2,BX1-HX1]]
    .forEach(([f,u,l]) => faceBox(f, u, FF+0.07, 0.025, l, 0.14, 0.05, trim));
  [[fG,(GZ0+GZ1)/2,GZ1-GZ0],[fGS,(GX0+GX1)/2,GX1-GX0],[fGR,(GZ0+GZ1)/2,GZ1-GZ0],[fGL,(HX1+GX1)/2,GX1-HX1]]
    .forEach(([f,u,l]) => faceBox(f, u, 0.39, 0.025, l, 0.14, 0.05, trim));

  // ---- team-colour frieze bands under the eaves (long sides) and across each gable ----
  function band(face, u0, u1, y, n, skip){
    const sl = (u1-u0)/n;
    for(let i=0;i<n;i++){
      const a = u0 + sl*i + 0.07, b = u0 + sl*(i+1) - 0.07;
      if(skip && b > skip[0] && a < skip[1]) continue;
      faceBox(face, (a+b)/2, y, 0.03, b-a, 0.26, 0.05, team, 0.012);
    }
    faceBox(face, (u0+u1)/2, y+0.17, 0.02, u1-u0, 0.06, 0.04, trim, 0.008);
  }
  band(fR, HZ0, HZ1, 3.42, 6, [-4.35,-2.05]);
  band(fB, BZ0+0.1, BZ1-0.1, EAVE-0.3, 3);
  band(fL, HX0, BX1, EAVE-0.3, 5, [-2.5,-0.5]);
  band(fRH, HX0, HX1, EAVE+0.15, 4, [GC-0.4, GC+0.4]);
  band(fGS, GX0, GX1, GE-0.32, 4);
  band(fG, GZ0, GZ1, GE-0.25, 5);

  // =====================================================================
  // CHIMNEY (brick, on the left gable end)
  // =====================================================================
  {
    const cz0 = HZ0 - 0.85, cz1 = HZ0;      // depth out from wall
    const czm = (cz0+cz1)/2;
    // firebox base, sloped shoulders, tall stack
    B(1.9, 2.3, 0.85, brick, HC, 1.15, czm, undefined, 0,0,0,0.03);
    frustum([[HC-0.95,cz0],[HC+0.95,cz0],[HC+0.95,cz1],[HC-0.95,cz1]], [[HC-0.55,cz0],[HC+0.55,cz0],[HC+0.55,cz1],[HC-0.55,cz1]], 2.3, 3.0, brick);
    B(1.1, 5.85, 0.7, brick, HC, 5.925, HZ0-0.35, undefined, 0,0,0,0.03);
    // stone cap at the shoulder line, concrete crown, clay flue and rain cap
    B(1.98, 0.08, 0.92, stone, HC, 2.3, czm);
    B(1.3, 0.14, 0.9, concL, HC, 8.91, HZ0-0.35);
    C(0.13,0.13,0.35, M(0x9a5a3f), HC, 9.15, HZ0-0.35, 10);
    [-1,1].forEach(s => [-1,1].forEach(t => B(0.03, 0.22, 0.03, metalD, HC+s*0.16, 9.37, HZ0-0.35+t*0.16)));
    B(0.48, 0.03, 0.48, metalD, HC, 9.5, HZ0-0.35, undefined, 0,0,0,0.005);
    // mortar courses on the three exposed faces of the stack and base
    for(let y=0.35; y<8.8; y+=0.3){
      const w = y < 2.3 ? 1.9 : (y < 3.0 ? 0 : 1.1), d = y < 2.3 ? 0.85 : 0.7;
      if(!w) continue;
      const zc = y < 2.3 ? czm : HZ0-0.35, zo = y < 2.3 ? cz0 : HZ0-0.7;
      if(y > 8.15 && y < 8.55) continue;
      B(w+0.012, 0.025, 0.02, mortar, HC, y, zo-0.002, undefined, 0,0,0,0);
      [-1,1].forEach(s => B(0.02, 0.025, d, mortar, HC + s*(w/2+0.002), y, zc, undefined, 0,0,0,0));
    }
    // team-colour band around the top of the stack
    B(1.16, 0.3, 0.76, team, HC, 8.35, HZ0-0.35, undefined, 0,0,0,0.02);
    // ash dump door and step flashing
    B(0.3, 0.25, 0.03, metalD, HC, 0.6, cz0-0.01);
  }

  // =====================================================================
  // DOWNSPOUTS
  // =====================================================================
  const UP = new THREE.Vector3(0,1,0);
  // square or round bar between two points
  function rod(p0, p1, w, mat, round=false, seg=8, parent){
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = b.clone().sub(a), L = d.length();
    const m = add(round ? cyl(w/2, w/2, L, seg) : box(w, L, w, Math.min(0.01, w*0.15)), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  // downspout: drop from the gutter at (gx,gz), slope back to the wall at (wx,wz), run down, kick out onto a splash block
  function downspout(gx, gz, yTop, wx, wz, yBot, kick=true){
    const s = 0.09, yA = yTop - 0.15, yB = yA - 0.4;
    B(s, 0.2, s, trimM, gx, yTop-0.06, gz);
    rod([gx, yA+0.03, gz], [wx, yB-0.03, wz], s, trimM);
    const yE = kick ? yBot + 0.3 : yBot;
    B(s, yB - yE, s, trimM, wx, (yB+yE)/2, wz);
    for(let y = yE+0.9; y < yB-0.3; y += 1.5) B(s+0.04, 0.04, s+0.04, metalD, wx, y, wz);
    if(kick){
      const dx = Math.sign(gx-wx)*(Math.abs(gx-wx)>0.01), dz = Math.sign(gz-wz)*(Math.abs(gz-wz)>0.01);
      rod([wx, yE+0.04, wz], [wx+dx*0.25, yBot+0.06, wz+dz*0.25], s, trimM);
      B(0.3 + Math.abs(dx)*0.3, 0.05, 0.3 + Math.abs(dz)*0.3, concL, wx+dx*0.42, yBot+0.025, wz+dz*0.42);
    }
  }
  const yGm = EAVE - OHE*P + T - 0.19, yGg = GE - OHE*P + T - 0.19;
  downspout(HX0-OHE-0.12, HZ0+0.25, yGm, HX0-0.07, HZ0+0.25, Y0);
  downspout(HX0-OHE-0.12, HZ1-0.3, yGm, HX0-0.07, HZ1-0.3, Y0);
  downspout(BX1-0.2, HZ0-OHE-0.12, yGm, BX1-0.2, HZ0-0.07, Y0);
  downspout(BX1-0.2, BZ1+OHE+0.12, yGm, BX1-0.2, BZ1+0.07, 3.75, false);
  downspout(HX1+OHE+0.12, BZ1+0.7, yGm, HX1+0.07, BZ1+0.7, 3.86, false);
  downspout(GX1+OHE+0.12, GZ1-0.2, yGg, GX1+0.07, GZ1-0.2, Y0);
  downspout(GX1+OHE+0.12, GZ0+0.15, yGg, GX1+0.07, GZ0+0.15, Y0);
  downspout(GX0-OHE-0.12, GZ1-0.3, yGg, GX0-0.07, GZ1-0.3, Y0);
  // =====================================================================
  // FRONT PORCH
  // =====================================================================
  const PX1 = 3.45, PZ0 = BZ1+0.02, PZ1 = HZ1-0.04, PY = 0.55, CX = 3.26;
  {
    plate([[HX1,PZ0],[PX1,PZ0],[PX1,PZ1],[HX1,PZ1]], 0, PY-0.05, concL, undefined, 0.02);
    // composite deck boards running along the porch
    for(let x=HX1+0.08; x<PX1-0.02; x+=0.155) add(box(0.14,0.05,PZ1-PZ0-0.04,0.01), woodL, x, PY-0.025, (PZ0+PZ1)/2);
    add(box(0.06,0.3,PZ1-PZ0,0.01), woodD, PX1+0.02, PY-0.17, (PZ0+PZ1)/2);
    // two steps down to the walk
    [[PX1, PX1+0.36, 0.4],[PX1+0.36, PX1+0.72, 0.25]].forEach(([a,b,top]) => {
      plate([[a,DZ-0.9],[b,DZ-0.9],[b,DZ+0.9],[a,DZ+0.9]], 0, top-0.04, concL, undefined, 0.02);
      add(box(b-a,0.04,1.84,0.01), woodL, (a+b)/2, top-0.02, DZ);
    });
    // stair handrails on posts
    [-1,1].forEach(s => {
      const z = DZ + s*0.84;
      add(box(0.09,0.95,0.09,0.01), trim, PX1+0.66, 0.25+0.47, z);
      rod([CX+0.12, PY+0.9, z], [PX1+0.66, 0.25+0.92, z], 0.06, trim);
      rod([CX+0.12, PY+0.12, z], [PX1+0.66, 0.25+0.12, z], 0.05, trim);
      for(let k=1;k<5;k++){ const t = k/5, x = CX+0.12 + t*(PX1+0.66-CX-0.12), yb = PY + t*(0.25-PY); add(box(0.04, 0.8, 0.04, 0.005), trim, x, yb+0.5, z); }
    });
    // columns: plinth, square tapered shaft, capital
    const COLZ = [PZ0+0.2, DZ-1.0, DZ+1.0, PZ1-0.2];
    COLZ.forEach(z => {
      add(box(0.36,0.3,0.36,0.02), trim, CX, PY+0.15, z);
      add(box(0.4,0.05,0.4,0.01), trim, CX, PY+0.31, z);
      frustum([[CX-0.13,z-0.13],[CX+0.13,z-0.13],[CX+0.13,z+0.13],[CX-0.13,z+0.13]],[[CX-0.105,z-0.105],[CX+0.105,z-0.105],[CX+0.105,z+0.105],[CX-0.105,z+0.105]], PY+0.33, 2.79, trim);
      add(box(0.3,0.06,0.3,0.01), trim, CX, 2.81, z);
      add(box(0.36,0.06,0.36,0.01), trim, CX, 2.87, z);
    });
    // header beam with team-colour panels between the columns
    add(box(0.26,0.4,PZ1-PZ0,0.02), trim, CX, 3.08, (PZ0+PZ1)/2);
    for(let i=0;i<COLZ.length-1;i++){
      const a = COLZ[i]+0.22, b = COLZ[i+1]-0.22;
      add(box(0.04,0.2,b-a,0.01), team, CX+0.14, 3.0, (a+b)/2);
    }
    // railings between the columns (not across the steps)
    [[COLZ[0],COLZ[1]],[COLZ[2],COLZ[3]]].forEach(([a,b]) => {
      const zm = (a+b)/2, L = b-a-0.18;
      add(box(0.1,0.06,L,0.01), trim, CX, PY+0.92, zm);
      add(box(0.07,0.05,L,0.01), trim, CX, PY+0.12, zm);
      for(let z=a+0.2; z<b-0.15; z+=0.13) add(box(0.045,0.75,0.045,0.005), trim, CX, PY+0.52, z);
    });
    // shed roof
    const pr0 = 3.7, slope = (pr0-3.28)/(CX+0.0-HX1), xe = 3.66, ye = pr0 - (xe-HX1)*slope;
    extrude([[HX1,pr0],[xe,ye],[xe,ye+T],[HX1,pr0+T]], PZ1-PZ0+0.04, shing, (PZ0+PZ1)/2, undefined, 0.0);
    const th = Math.atan(slope), Lp = (xe-HX1)/Math.cos(th);
    for(let d=0.15, row=0; d<Lp-0.1; d+=0.3, row++){
      const x = xe - d*Math.cos(th), y = ye + T + d*Math.sin(th);
      let z = PZ0 + (row%2 ? 0.5 : 0.02);
      if(row%2) add(box(0.17,0.03,0.44,0.008), sh2, x+Math.sin(th)*0.016, y+Math.cos(th)*0.016, PZ0+0.25).rotation.z = -th;
      while(z < PZ1-0.05){ const seg = Math.min(1.2+rnd()*1.4, PZ1-0.02-z); if(seg>0.08){ const m = add(box(0.17,0.03,seg-0.03,0.008), [sh1,sh2,sh3][Math.floor(rnd()*3)], x+Math.sin(th)*0.016, y+Math.cos(th)*0.016, z+seg/2); m.rotation.z = -th; } z += seg; }
    }
    add(box(0.06,T+0.08,PZ1-PZ0+0.06,0.015), trim, xe+0.03, ye+T/2-0.02, (PZ0+PZ1)/2);
    add(box(0.15,0.14,PZ1-PZ0+0.06,0.02), trimM, xe+0.12, ye+T-0.12, (PZ0+PZ1)/2);
    // flashing strip where the porch roof meets the wall, and rake boards on the open ends
    add(box(0.06,0.08,PZ1-PZ0,0.01), metalD, HX1+0.03, pr0+T+0.03, (PZ0+PZ1)/2);
    [PZ0-0.01, PZ1+0.01].forEach(z => { const m = add(box(Lp-0.55,0.2,0.05,0.01), trim, (2.2+xe)/2+0.03, (pr0 - ((2.2+xe)/2-HX1)*slope) + T/2 - 0.03, z); m.rotation.z = -th; });
    downspout(xe+0.12, PZ1-0.12, ye+T-0.19, CX+0.16, PZ1-0.12, Y0);
    // hanging lantern
    const ly = pr0 - (2.55-HX1)*slope;
    add(cyl(0.01,0.01,0.5,4), dark, 2.55, ly-0.25, DZ);
    add(box(0.2,0.3,0.2,0.02), glass, 2.55, ly-0.65, DZ);
    add(box(0.26,0.05,0.26,0.01), dark, 2.55, ly-0.48, DZ);
    add(box(0.16,0.04,0.16,0.01), dark, 2.55, ly-0.82, DZ);
    // ceiling fan-free porch: rocking chairs, planters, mat
    [-0.55, 0.45].forEach(z => {
      const g = group(2.45, PY, z); g.rotation.y = -0.25;
      B(0.5, 0.05, 0.5, wood, 0, 0.45, 0, g);
      for(let k=-2;k<=2;k++) B(0.06, 0.6, 0.03, wood, k*0.1, 0.82, -0.25, g, -0.15,0,0);
      B(0.52, 0.06, 0.04, wood, 0, 1.12, -0.3, g, -0.15);
      [-1,1].forEach(s => {
        B(0.05, 0.05, 0.5, wood, s*0.26, 0.68, 0, g);
        B(0.04, 0.25, 0.04, wood, s*0.26, 0.56, 0.2, g);
        B(0.04, 0.4, 0.04, wood, s*0.23, 0.25, 0.2, g); B(0.04, 0.4, 0.04, wood, s*0.23, 0.25, -0.2, g);
        B(0.04, 0.05, 0.7, woodD, s*0.23, 0.04, 0, g);
        B(0.04, 0.05, 0.2, woodD, s*0.23, 0.07, 0.38, g, -0.35); B(0.04, 0.05, 0.2, woodD, s*0.23, 0.07, -0.38, g, 0.35);
      });
    });
    // seat cushion offsets: rockers sit on deck (y 0.02-0.07 above deck top)
    [[PX1-0.25, DZ-0.75],[PX1-0.25, DZ+0.75]].forEach(([x,z]) => {
      add(cyl(0.2,0.15,0.4,10), M(0x6b4a36), x, PY+0.2, z);
      add(cyl(0.21,0.21,0.04,10), M(0x5a3d2c), x, PY+0.39, z);
      const b = add(new THREE.IcosahedronGeometry(0.26,1), leaf2, x, PY+0.6, z); b.scale.set(1,0.85,1);
    });
    add(box(0.5,0.02,0.8,0.005), M(0x5a4a3a), HX1+0.4, PY+0.01, DZ);
  }

  // =====================================================================
  // WALKWAY, BEDS, SHRUBS, TREES
  // =====================================================================
  // concrete walk: from the steps out, then over to the driveway
  for(let i=0;i<2;i++) plate([[4.17+i*0.45+0.01,DZ-0.6],[4.17+(i+1)*0.45-0.01,DZ-0.6],[4.17+(i+1)*0.45-0.01,DZ+0.6],[4.17+i*0.45+0.01,DZ+0.6]], 0.02, 0.12, conc, undefined, 0.01);
  for(let z=DZ+0.6; z<2.0; z+=0.9){ const z1 = Math.min(z+0.89, 2.0); plate([[4.2,z+0.01],[5.07,z+0.01],[5.07,z1-0.01],[4.2,z1-0.01]], 0.02, 0.12, conc, undefined, 0.01); }
  function shrub(x, z, r, y=Y0+0.04, mat){
    const m = add(new THREE.IcosahedronGeometry(r, 1), mat || [leaf1,leaf2,leaf3,leaf4][Math.floor(rnd()*4)], x, y + r*0.75, z);
    m.scale.set(1, 0.8, 1); m.rotation.y = rnd()*3; return m;
  }
  function bed(x0, x1, z0, z1, plants){
    plate([[x0,z0],[x1,z0],[x1,z1],[x0,z1]], 0.02, Y0+0.04, mulch, undefined, 0.01);
    // edging blocks along the open edges
    for(let z=z0+0.16; z<z1-0.1; z+=0.34) add(box(0.12,0.1,0.3,0.015), stone, x1+0.04, Y0+0.04, z);
    plants.forEach(([x,z,r,m]) => shrub(x, z, r, Y0+0.04, m));
  }
  bed(BX1+0.05, 3.25, BZ0+0.1, BZ1-0.05, [[2.7,-8.0,0.42],[2.75,-7.05,0.5],[2.7,-5.8,0.5],[2.7,-4.8,0.4]]);
  bed(PX1+0.02, 4.1, DZ+1.0, PZ1, [[3.78,-0.7,0.36],[3.8,0.2,0.4],[3.78,1.05,0.33]]);
  bed(PX1+0.02, 4.1, PZ0, DZ-1.0, [[3.78,-3.75,0.36]]);
  // small flowering plants in the beds
  [[3.1,-7.5,leaf4],[3.1,-6.4,M(0xc9a03a)],[3.1,-5.3,leaf4],[4.0,-0.25,M(0xb04a6a)],[4.0,0.65,M(0xb04a6a)]].forEach(([x,z,m]) => shrub(x, z, 0.16, Y0+0.04, m));
  // foundation shrubs along the left side and rear
  [[-3.9,-8.95,0.32],[1.3,-8.95,0.34],[-1.0,1.85,0.0]].forEach(([x,z,r]) => { if(r) shrub(x, z, r); });

  function tree(x, z, h, spread, n){
    const trunkH = h*0.48;
    add(cyl(0.12,0.19,trunkH,8), bark, x, Y0 + trunkH/2, z);
    plate([[x-0.7,z-0.7],[x+0.7,z-0.7],[x+0.7,z+0.7],[x-0.7,z+0.7]], 0.02, Y0+0.035, mulch, undefined, 0.01);
    add(box(1.5,0.08,0.1,0.01), stone, x, Y0+0.04, z-0.75); add(box(1.5,0.08,0.1,0.01), stone, x, Y0+0.04, z+0.75);
    add(box(0.1,0.08,1.5,0.01), stone, x-0.75, Y0+0.04, z); add(box(0.1,0.08,1.5,0.01), stone, x+0.75, Y0+0.04, z);
    const top = [x, Y0+trunkH, z];
    for(let i=0;i<n;i++){
      const a = i/n*PI*2 + rnd()*0.5, r = spread*(0.45+rnd()*0.3), yy = Y0 + trunkH + h*(0.12 + rnd()*0.22);
      const tip = [x+Math.cos(a)*r*0.75, yy, z+Math.sin(a)*r*0.75];
      rod(top, tip, 0.12, bark, true, 6);
      const m = add(new THREE.IcosahedronGeometry(spread*(0.42+rnd()*0.12), 1), [leaf1,leaf2,leaf3][i%3], tip[0], tip[1]+spread*0.2, tip[2]);
      m.scale.y = 0.85;
    }
    add(cyl(0.06,0.11,h*0.3,6), bark, x, Y0+trunkH+h*0.15, z);
    add(new THREE.IcosahedronGeometry(spread*0.6, 1), leaf2, x, Y0+h-spread*0.55, z);
  }
  tree(4.55, -7.3, 7.0, 1.9, 6);
  tree(-5.75, 5.6, 5.0, 1.15, 5);

  // =====================================================================
  // DRIVEWAY CAR (silver sedan, nosed in toward the garage)
  // =====================================================================
  {
    const g = group(4.45, 0.13, DOORZ[0]); g.rotation.y = PI;
    const body = paint(0x56606b), trimC = M(0x2a2c2e), chrome = M(0xc9ccce,{roughness:0.4});
    const L = 4.6, Wd = 1.82;
    extrude([[-2.3,0.32],[2.28,0.32],[2.32,0.62],[2.2,0.8],[0.95,0.92],[-1.6,0.97],[-2.28,0.92],[-2.32,0.6]], Wd, body, 0, g, 0.06);
    // cabin glass and roof
    frustum([[-1.55,-0.86],[0.9,-0.86],[0.9,0.86],[-1.55,0.86]], [[-1.0,-0.7],[0.15,-0.7],[0.15,0.7],[-1.0,0.7]], 0.93, 1.42, glass, g);
    B(1.2, 0.05, 1.42, body, -0.42, 1.43, 0, g);
    // pillars
    [-1,1].forEach(s => {
      rod([0.88, 0.95, s*0.84], [0.14, 1.42, s*0.69], 0.07, body, false, 8, g);
      rod([-1.53, 0.95, s*0.84], [-0.98, 1.42, s*0.69], 0.12, body, false, 8, g);
      rod([-0.42, 0.95, s*0.86], [-0.42, 1.42, s*0.7], 0.07, body, false, 8, g);
    });
    // wheels
    [[1.4,1],[1.4,-1],[-1.4,1],[-1.4,-1]].forEach(([x,s]) => {
      const w = add(cyl(0.33,0.33,0.24,14), mats.rubber, x, 0.33, s*0.86, g); w.rotation.x = PI/2;
      const hcap = add(cyl(0.21,0.21,0.04,10), chrome, x, 0.33, s*0.99, g); hcap.rotation.x = PI/2;
      const nut = add(cyl(0.06,0.06,0.03,6), trimC, x, 0.33, s*1.02, g); nut.rotation.x = PI/2;
      add(box(0.85,0.1,0.06,0.01), trimC, x, 0.7, s*0.96, g);           // wheel-arch trim
    });
    // lights, grille, bumpers, plates
    [-1,1].forEach(s => {
      B(0.06, 0.12, 0.38, lampM, 2.36, 0.66, s*0.62, g);
      B(0.06, 0.12, 0.36, mats.red, -2.37, 0.75, s*0.62, g);
      // mirrors on little arms
      B(0.12, 0.05, 0.1, body, 0.8, 0.98, s*0.95, g); B(0.1, 0.14, 0.14, body, 0.78, 1.04, s*1.02, g);
      // door seams and handles
      B(0.02, 0.5, 0.02, trimC, 0.0, 0.62, s*0.975, g, 0,0,0,0); B(0.02, 0.5, 0.02, trimC, -1.15, 0.65, s*0.975, g, 0,0,0,0);
      B(0.16, 0.035, 0.03, chrome, -0.25, 0.8, s*0.98, g); B(0.16, 0.035, 0.03, chrome, -1.35, 0.82, s*0.98, g);
      B(1.6, 0.06, 0.03, trimC, -0.55, 0.42, s*0.975, g);              // rocker trim
    });
    B(0.05, 0.16, 0.8, trimC, 2.37, 0.58, 0, g);
    B(0.12, 0.14, 1.9, trimC, 2.36, 0.4, 0, g); B(0.12, 0.14, 1.9, trimC, -2.37, 0.42, 0, g);
    B(0.03, 0.15, 0.36, M(0xeeeeea), 2.43, 0.46, 0, g); B(0.03, 0.15, 0.36, M(0xeeeeea), -2.44, 0.6, 0, g);
    B(0.4, 0.04, 0.5, trimC, -2.1, 0.98, 0, g);                       // trunk lip spoiler
  }
  // =====================================================================
  // BACKYARD: privacy fence, patio, grill, table, AC unit
  // =====================================================================
  {
    const FH = 1.8, picket = woodL, rail = wood;
    // run of fence from (x0,z0) to (x1,z1); pickets face outward, rails on the inside
    function fenceRun(x0, z0, x1, z1, inSide, gateAt){
      const dx = x1-x0, dz = z1-z0, L = Math.hypot(dx, dz), ux = dx/L, uz = dz/L;
      const ang = Math.atan2(-dz, dx);              // rotation.y aligning local x with the run
      const nx = -uz*inSide, nz = ux*inSide;          // toward the yard
      const nb = Math.max(1, Math.round(L/2.4));
      for(let i=0;i<=nb;i++){
        const t = i/nb, px = x0+dx*t + nx*0.06, pz = z0+dz*t + nz*0.06;
        add(box(0.11, FH+0.12, 0.11, 0.015), wood, px, Y0+(FH+0.12)/2-0.02, pz);
        const cap = add(box(0.16, 0.05, 0.16, 0.01), woodD, px, Y0+FH+0.12, pz); cap.rotation.y = ang;
      }
      for(let i=0;i<nb;i++){
        const t0 = i/nb, t1 = (i+1)/nb, mx = x0+dx*(t0+t1)/2 + nx*0.055, mz = z0+dz*(t0+t1)/2 + nz*0.055;
        [0.35, FH-0.3].forEach(hy => { const r = add(box(L/nb-0.11, 0.09, 0.04, 0.01), rail, mx, Y0+hy, mz); r.rotation.y = ang; });
        if(gateAt === i){
          // Z-brace on the inside of the gate, hinges and latch
          const br = add(box(Math.hypot(L/nb-0.2, FH-0.75), 0.09, 0.035, 0.01), rail, mx+nx*0.03, Y0+FH/2, mz+nz*0.03);
          br.rotation.set(0, ang, 0); br.rotateZ(Math.atan2(FH-0.75, L/nb-0.2));
          [0.45, FH-0.4].forEach(hy => { const hg = add(box(0.25, 0.04, 0.02, 0), metalD, x0+dx*t0 + ux*0.18 - nx*0.01, Y0+hy, z0+dz*t0 + uz*0.18 - nz*0.01); hg.rotation.y = ang; });
          const la = add(box(0.12, 0.05, 0.03, 0), metalD, x0+dx*t1 - ux*0.15 - nx*0.01, Y0+1.05, z0+dz*t1 - uz*0.15 - nz*0.01); la.rotation.y = ang;
        }
      }
      const n = Math.floor(L/0.15);
      for(let k=0;k<n;k++){
        const t = (k+0.5)/n, px = x0+dx*t, pz = z0+dz*t;
        const hh = FH - 0.04 + ((k%2)?0:0.0);
        const m = add(box(0.135, hh, 0.025, 0.006), (k%7===3)?woodD:picket, px, Y0+hh/2, pz); m.rotation.y = ang;
      }
    }
    fenceRun(-6.88, -9.88, -6.88, 9.88, -1);         // back lot line (yard toward +x)
    fenceRun(-6.88, -9.88, -0.25, -9.88, 1);         // left side
    fenceRun(-0.25, -9.88, -0.25, HZ0-0.03, -1, 0);  // left return to the house, with the side gate
    fenceRun(-6.88, 9.88, -2.7, 9.88, -1);           // right side
    fenceRun(-2.7, 9.88, -2.7, GZ1+0.03, 1);         // right return to the garage

    // patio slab and back stoop
    plate([[-6.55,-7.7],[HX0-0.05,-7.7],[HX0-0.05,-1.3],[-6.55,-1.3]], 0.02, Y0+0.08, concL, undefined, 0.02);
    [-5.6].forEach(x => add(box(0.03,0.012,6.4,0), concD, x, Y0+0.082, -4.5));
    add(box(1.9,0.012,0.03,0), concD, -5.6, Y0+0.082, -4.5);
    plate([[HX0-0.5,-4.3],[HX0-0.02,-4.3],[HX0-0.02,-2.1],[HX0-0.5,-2.1]], 0.02, 0.42, concL, undefined, 0.02);

    // gas grill
    const gg = group(-5.95, Y0+0.08, -6.9); gg.rotation.y = PI/2;
    B(0.9, 0.62, 0.5, metalD, 0, 0.45, 0, gg);
    B(0.84, 0.5, 0.02, metal, 0, 0.42, 0.26, gg);
    B(1.0, 0.06, 0.56, metal, 0, 0.79, 0, gg);
    const lid = add(cyl(0.27,0.27,0.88,10,1,false,0,PI), metalD, 0, 0.82, 0, gg); lid.rotation.z = PI/2; lid.rotation.y = PI/2; lid.rotation.x = 0;
    lid.rotation.set(0, 0, PI/2);
    [-1,1].forEach(s => { B(0.34, 0.04, 0.48, metal, s*0.67, 0.8, 0, gg); B(0.04,0.04,0.3, metal, s*0.3, 0.78, 0.33, gg); });
    B(0.6, 0.04, 0.04, metal, 0, 0.9, 0.3, gg);
    [-1,1].forEach(s => [-1,1].forEach(t => { const w = add(cyl(0.06,0.06,0.04,8), dark, s*0.38, 0.06, t*0.22, gg); w.rotation.x = PI/2; }));
    add(cyl(0.14,0.14,0.42,10), M(0xe8e8e2), -0.25, 0.33, 0.0, gg);
    // patio table, umbrella (team colour) and four chairs
    const tx = -5.55, tz = -4.6;
    add(cyl(0.55,0.55,0.04,16), metalD, tx, Y0+0.08+0.74, tz);
    add(cyl(0.03,0.03,0.7,6), metalD, tx, Y0+0.08+0.37, tz);
    add(cyl(0.25,0.3,0.05,12), metalD, tx, Y0+0.1, tz);
    add(cyl(0.022,0.022,1.6,6), metal, tx, Y0+0.08+1.5, tz);
    add(new THREE.ConeGeometry(1.1, 0.45, 8), team, tx, Y0+0.08+2.2, tz);
    add(cyl(0.05,0.05,0.12,6), metal, tx, Y0+0.08+2.46, tz);
    for(let i=0;i<8;i++){ const a = i/8*PI*2; rod([tx, Y0+2.36, tz], [tx+Math.cos(a)*1.0, Y0+2.06, tz+Math.sin(a)*1.0], 0.02, metal, true, 4); }
    [0, PI/2, PI, 3*PI/2].forEach(a => {
      const g = group(tx + Math.cos(a)*0.85, Y0+0.08, tz + Math.sin(a)*0.85); g.rotation.y = -a + PI/2;
      B(0.46, 0.05, 0.44, metalD, 0, 0.45, 0, g);
      B(0.46, 0.45, 0.04, metalD, 0, 0.7, 0.22, g, -0.12);
      [-1,1].forEach(s => [-1,1].forEach(t => B(0.035, 0.45, 0.035, metalD, s*0.2, 0.22, t*0.19, g)));
    });

    // AC condenser on a pad beside the chimney
    const ax = -3.55, az = HZ0-0.62;
    add(box(0.95,0.1,0.95,0.02), concL, ax, Y0+0.05, az);
    add(box(0.78,0.72,0.78,0.03), M(0xb9bcbc), ax, Y0+0.1+0.36, az);
    add(box(0.8,0.04,0.8,0.01), M(0x8c9090), ax, Y0+0.1+0.74, az);
    add(cyl(0.3,0.3,0.03,16), dark, ax, Y0+0.1+0.77, az);
    add(cyl(0.06,0.06,0.05,8), metalD, ax, Y0+0.1+0.8, az);
    [-1,1].forEach(s => { add(box(0.62,0.02,0.02,0), dark, ax, Y0+0.89, az+s*0.12); add(box(0.02,0.02,0.62,0), dark, ax+s*0.12, Y0+0.89, az); });
    for(let k=0;k<7;k++){ const y = Y0+0.22+k*0.08; add(box(0.8,0.02,0.02,0), M(0x7c8080), ax, y, az-0.395); add(box(0.02,0.02,0.8,0), M(0x7c8080), ax-0.395, y, az); add(box(0.02,0.02,0.8,0), M(0x7c8080), ax+0.395, y, az); }
    // refrigerant line set and electrical disconnect on the wall
    rod([ax+0.25, Y0+0.5, az+0.39], [ax+0.25, Y0+0.5, HZ0-0.02], 0.05, M(0x222222), true, 6);
    rod([ax+0.33, Y0+0.45, az+0.39], [ax+0.33, Y0+0.45, HZ0-0.02], 0.025, M(0xa0663a), true, 6);
    add(box(0.25,0.32,0.1,0.01), M(0x9aa0a2), ax-0.25, 1.3, HZ0-0.05);
    rod([ax-0.25, 1.14, HZ0-0.05], [ax-0.25, Y0+0.6, az+0.3], 0.03, dark, true, 6);
    // gas meter and hose bib on the left wall
    add(box(0.3,0.35,0.2,0.02), M(0xa5a8a6), -4.15, 0.95, HZ0-0.1);
    rod([-4.15, 0.75, HZ0-0.1], [-4.15, Y0, HZ0-0.1], 0.05, M(0xc8b43a), true, 6);
    add(cyl(0.03,0.03,0.12,6), brassM(), 0.0, 0.75, HZ0-0.06).rotation.x = PI/2;
  }
  function brassM(){ return mats.brass; }

  // =====================================================================
  // STREET SIDE PROPS: mailbox, basketball hoop, bins, meter
  // =====================================================================
  {
    // mailbox on a post
    const mx = 6.45, mz = 1.25;
    add(box(0.11,1.05,0.11,0.01), woodL, mx, Y0+0.5, mz);
    add(box(0.55,0.08,0.12,0.01), woodL, mx-0.12, Y0+1.0, mz);
    add(box(0.5,0.22,0.24,0.02), dark, mx-0.1, Y0+1.15, mz);
    const top = add(cyl(0.12,0.12,0.5,10,1,false,0,PI), dark, mx-0.1, Y0+1.26, mz); top.rotation.set(0,0,PI/2); top.rotation.order='ZYX'; top.rotation.y = PI/2;
    add(box(0.04,0.2,0.02,0.005), mats.red, mx-0.15, Y0+1.32, mz+0.13);
    add(box(0.25,0.08,0.02,0), lampM, mx-0.12, Y0+0.75, mz+0.065);
    add(box(0.25,0.08,0.02,0), lampM, mx-0.12, Y0+0.75, mz-0.065);
    // basketball hoop beside the driveway
    const bx = 6.4, bz = 8.5;
    add(cyl(0.2,0.22,0.1,10), concL, bx, Y0+0.05, bz);
    add(cyl(0.06,0.06,3.0,10), dark, bx, Y0+1.5, bz);
    rod([bx, Y0+2.9, bz], [bx-0.62, Y0+3.05, bz-0.45], 0.07, dark);
    rod([bx, Y0+2.6, bz], [bx-0.62, Y0+2.75, bz-0.45], 0.06, dark);
    const bb = group(bx-0.66, Y0+3.05, bz-0.45);
    B(0.05, 1.05, 1.8, M(0xe8eaea), 0, 0, 0, bb);
    B(0.06, 0.05, 1.8, team, -0.01, 0.5, 0, bb); B(0.06, 0.05, 1.8, team, -0.01, -0.5, 0, bb);
    B(0.06, 1.05, 0.05, team, -0.01, 0, 0.88, bb); B(0.06, 1.05, 0.05, team, -0.01, 0, -0.88, bb);
    B(0.06, 0.45, 0.6, M(0xe8eaea), -0.03, -0.15, 0, bb);
    B(0.03, 0.85, 1.55, dark, 0.04, 0, 0, bb);
    B(0.07, 0.03, 0.6, team, -0.04, 0.06, 0, bb); B(0.07, 0.03, 0.6, team, -0.04, -0.36, 0, bb);
    B(0.07, 0.42, 0.03, team, -0.04, -0.15, 0.3, bb); B(0.07, 0.42, 0.03, team, -0.04, -0.15, -0.3, bb);
    B(0.15, 0.08, 0.06, M(0xd0522a), -0.1, -0.4, 0, bb);
    const rim = add(new THREE.TorusGeometry(0.23, 0.015, 6, 16), M(0xd0522a), -0.4, -0.42, 0, bb); rim.rotation.x = PI/2;
    add(cyl(0.22,0.15,0.4,10,1,true), M(0xf2f2f2,{side:THREE.DoubleSide}), -0.4, -0.63, 0, bb);
    // wheelie bins by the garage side
    [[0.55, 9.25, M(0x3c4044)], [1.35, 9.25, M(0x3d6b45)]].forEach(([x,z,m]) => {
      frustum([[x-0.28,z-0.3],[x+0.28,z-0.3],[x+0.28,z+0.3],[x-0.28,z+0.3]], [[x-0.33,z-0.36],[x+0.33,z-0.36],[x+0.33,z+0.36],[x-0.33,z+0.36]], Y0+0.04, Y0+1.0, m);
      add(box(0.72,0.06,0.78,0.02), m, x, Y0+1.03, z);
      add(box(0.08,0.06,0.7,0.01), m, x-0.37, Y0+0.98, z);
      [-1,1].forEach(s => { const w = add(cyl(0.1,0.1,0.06,10), dark, x-0.26, Y0+0.1, z+s*0.3); w.rotation.x = PI/2; });
    });
    // electric meter and service mast on the garage side wall
    add(box(0.32,0.45,0.12,0.02), M(0x9aa0a2), 0.55, 1.55, GZ1+0.06);
    add(cyl(0.11,0.11,0.1,12), glass, 0.55, 1.6, GZ1+0.15).rotation.x = PI/2;
    rod([0.55, 1.78, GZ1+0.05], [0.55, Y0, GZ1+0.05], 0.06, M(0x7a7f82), true, 6);
    add(box(0.4,0.6,0.12,0.02), M(0x9aa0a2), 0.0, 1.5, GZ1+0.06);
    // garden hose reel by the front bed
    add(box(0.4,0.04,0.3,0.01), M(0x3d6b45), 1.85, Y0+0.02, -9.2);
    add(cyl(0.22,0.22,0.25,12), M(0x3d6b45), 1.85, Y0+0.3, -9.2).rotation.x = PI/2;
    [-1,1].forEach(s => add(box(0.05,0.35,0.05,0.005), M(0x2d5235), 1.85, Y0+0.19, -9.2+s*0.14));
  }

  // =====================================================================
  // ROOF HARDWARE: box vents, plumbing stacks, satellite dish
  // =====================================================================
  {
    const th = Math.atan(P);
    // point on the rear slope of the main roof at horizontal distance d from the rear wall
    const rearY = x => EAVE + (x - HX0)*P + T;
    [[-2.9,-7.3],[-2.9,-5.4],[-2.9,-0.9],[-2.6,0.6]].forEach(([x,z]) => {
      const v = add(box(0.5,0.12,0.5,0.03), dark, x, rearY(x)+0.05, z); v.rotation.z = th;
      const c = add(box(0.38,0.09,0.42,0.03), dark, x+0.02, rearY(x)+0.14, z); c.rotation.z = th;
    });
    [[-3.6,-3.6],[-3.3,-1.8]].forEach(([x,z]) => {
      add(box(0.36,0.03,0.36,0.01), dark, x, rearY(x)+0.01, z).rotation.z = th;
      add(cyl(0.05,0.05,0.5,8), M(0x2b2b2b), x, rearY(x)+0.2, z);
      add(cyl(0.09,0.12,0.14,8), dark, x, rearY(x)+0.05, z);
    });
    // garage rear slope vent
    const gY = x => GE + (x - GX0)*P + T;
    [[-3.0,4.0],[-3.0,6.6]].forEach(([x,z]) => {
      add(box(0.5,0.12,0.5,0.03), dark, x, gY(x)+0.05, z).rotation.z = th;
      add(box(0.38,0.09,0.42,0.03), dark, x+0.02, gY(x)+0.14, z).rotation.z = th;
    });
    // small satellite dish on a bracket at the rear eave corner
    const sx = HX0-0.06, sy = 4.9, sz = HZ1-0.8;
    add(box(0.06,0.3,0.2,0.01), dark, sx-0.03, sy, sz);
    rod([sx-0.06, sy, sz], [sx-0.35, sy+0.2, sz], 0.05, M(0x9a9a9a), true, 6);
    const dish = add(cyl(0.3, 0.06, 0.1, 14), M(0xe6e6e2), sx-0.37, sy+0.22, sz);
    dish.rotation.z = PI/2 - 0.5;
    rod([sx-0.38, sy+0.2, sz], [sx-0.75, sy+0.38, sz], 0.025, M(0x9a9a9a), true, 4);
    add(box(0.08,0.08,0.08,0.01), dark, sx-0.78, sy+0.4, sz);
  }
  // =====================================================================
  // EXTRA DETAIL
  // =====================================================================
  {
    // stone veneer wainscot across the bump-out front and its return
    const stoneA = paint(0x8f877c), stoneB = M(0xa49c90), stoneC = M(0x7d766c);
    faceBox(fB, BC, 0.95, 0.04, BZ1-BZ0+0.1, 0.75, 0.08, stoneA, 0.02);
    faceBox(fB, BC, 1.36, 0.06, BZ1-BZ0+0.16, 0.07, 0.12, stone, 0.01);       // sill cap
    for(let r=0;r<4;r++){
      let u = BZ0 + (r%2 ? 0.25 : 0.05);
      while(u < BZ1-0.1){ const l = Math.min(0.35 + rnd()*0.35, BZ1-0.02-u); if(l > 0.12) faceBox(fB, u+l/2, 0.66 + r*0.17, 0.085, l-0.04, 0.13, 0.03, [stoneB,stoneC,stoneA][Math.floor(rnd()*3)], 0.012); u += l; }
    }
    // beadboard porch ceiling under the shed roof
    const pr0 = 3.7, slope = (pr0-3.28)/(CX-HX1);
    for(let x = HX1+0.12; x < CX-0.15; x += 0.16){
      const m = add(box(0.1, 0.02, PZ1-PZ0-0.1, 0.005), trimM, x, pr0 - (x-HX1)*slope - 0.02, (PZ0+PZ1)/2); m.rotation.z = -Math.atan(slope);
    }
    // hanging fern baskets on the porch beam
    [PZ0+0.75, PZ1-0.75].forEach(z => {
      add(cyl(0.008,0.008,0.45,4), dark, CX-0.05, 2.65, z);
      add(cyl(0.17,0.12,0.18,10), M(0x6b4a36), CX-0.05, 2.36, z);
      const f = add(new THREE.IcosahedronGeometry(0.24,1), leaf4, CX-0.05, 2.38, z); f.scale.set(1.1,0.7,1.1);
    });
    // vented soffit strips under the eaves of the main block and garage
    [[HX0-OHE*0.5, HZ0-0.2, HZ1+0.2, EAVE-OHE*0.5*P-0.01], [HX1+OHE*0.5, BZ1+0.4, HZ1+0.2, EAVE-OHE*0.5*P-0.01],
     [GX1+OHE*0.5, GZ0+0.1, GZ1+0.2, GE-OHE*0.5*P-0.01], [GX0-OHE*0.5, GZ0+0.1, GZ1+0.2, GE-OHE*0.5*P-0.01]].forEach(([x,z0,z1,y]) => {
      for(let z = z0+0.6; z < z1-0.6; z += 1.8) add(box(0.22, 0.02, 1.2, 0.005), M(0xd6d2c8), x, y, z);
    });
    // lamp post beside the front walk
    const lx = 5.25, lz = -0.2;
    add(cyl(0.12,0.14,0.12,8), dark, lx, Y0+0.06, lz);
    add(cyl(0.045,0.05,1.75,8), dark, lx, Y0+0.95, lz);
    add(box(0.22,0.06,0.22,0.01), dark, lx, Y0+1.84, lz);
    add(box(0.2,0.32,0.2,0.01), glass, lx, Y0+2.03, lz);
    add(new THREE.ConeGeometry(0.2,0.16,4), dark, lx, Y0+2.27, lz).rotation.y = PI/4;
    add(cyl(0.02,0.02,0.08,6), dark, lx, Y0+2.38, lz);
    // fire hydrant and storm drain at the kerb
    const hx = 6.4, hz = -9.0;
    add(box(0.3,0.06,0.3,0.01), concL, hx, Y0+0.03, hz);
    add(cyl(0.11,0.12,0.55,10), M(0xc8a02a), hx, Y0+0.33, hz);
    add(cyl(0.15,0.15,0.06,10), M(0xc8a02a), hx, Y0+0.63, hz);
    add(new THREE.SphereGeometry(0.11,10,5,0,PI*2,0,PI/2), M(0xc8a02a), hx, Y0+0.65, hz);
    [-1,1].forEach(s => add(cyl(0.05,0.05,0.12,8), M(0xc8a02a), hx, Y0+0.45, hz+s*0.14).rotation.x = PI/2);
    add(cyl(0.07,0.07,0.12,8), M(0xc8a02a), hx+0.14, Y0+0.42, hz).rotation.z = PI/2;
    add(box(0.12,0.03,0.9,0.005), M(0x2a2a2a), 6.92, 0.2, 5.0 - 10.5);
    // boxwood hedge along the left lot line in front of the gate
    for(let x = 0.4; x < 3.9; x += 0.62) shrub(x, -9.55, 0.36, Y0, leaf3);
    // stepping stones from the front lawn back to the side gate
    [[-0.05,-9.1],[0.5,-9.15],[1.05,-9.05]].forEach(([x,z]) => add(cyl(0.22,0.24,0.05,8), stone, x, Y0+0.02, z));
    // kids' bike leaning on the garage front corner
    {
      const g = group(2.5, Y0, 8.25); g.rotation.y = 0.15;
      const frame = M(0x2a7f6f);
      [-0.5, 0.5].forEach(x => {
        const w = add(new THREE.TorusGeometry(0.25, 0.03, 6, 14), mats.rubber, x, 0.27, 0, g);
        add(cyl(0.02,0.02,0.07,6), metal, x, 0.27, 0, g).rotation.x = PI/2;
        add(box(0.46,0.015,0.015,0), metal, x, 0.27, 0, g); add(box(0.015,0.46,0.015,0), metal, x, 0.27, 0, g);
      });
      rod([-0.5,0.27,0],[0.0,0.6,0],0.04,frame,true,6,g); rod([0.0,0.6,0],[0.45,0.62,0],0.04,frame,true,6,g);
      rod([-0.5,0.27,0],[0.05,0.3,0],0.035,frame,true,6,g); rod([0.05,0.3,0],[0.0,0.6,0],0.04,frame,true,6,g);
      rod([0.05,0.3,0],[0.45,0.62,0],0.04,frame,true,6,g); rod([0.5,0.27,0],[0.42,0.8,0],0.04,frame,true,6,g);
      rod([0.0,0.6,0],[-0.05,0.75,0],0.03,metal,true,6,g); B(0.24,0.05,0.12,dark,-0.06,0.78,0,g);
      B(0.04,0.04,0.5,dark,0.42,0.82,0,g); add(cyl(0.06,0.06,0.04,8), dark, 0.05, 0.3, 0.06, g).rotation.x = PI/2;
      g.rotation.x = -0.12;
    }
    // backyard garden shed with its own little gable roof
    {
      const sx0 = -6.7, sx1 = -4.75, sz0 = 7.45, sz1 = 9.6, sc = (sx0+sx1)/2, sh = (sx1-sx0)/2, sE = 2.05, sp = 0.7;
      const shedM = paint(0xb9b2a0);
      plate([[sx0-0.05,sz0-0.05],[sx1+0.05,sz0-0.05],[sx1+0.05,sz1+0.05],[sx0-0.05,sz1+0.05]], 0.02, 0.2, concL, undefined, 0.02);
      extrude([[sx0,0.18],[sx1,0.18],[sx1,sE],[sc,sE+sh*sp],[sx0,sE]], sz1-sz0, shedM, (sz0+sz1)/2, undefined, 0.0);
      const sy = sE + sh*sp, oh = 0.18, th2 = Math.atan(sp), Ls2 = (sh+oh)*Math.sqrt(1+sp*sp);
      extrude([[sx0-oh,sE-oh*sp],[sc,sy],[sx1+oh,sE-oh*sp],[sx1+oh,sE-oh*sp+0.1],[sc,sy+0.1],[sx0-oh,sE-oh*sp+0.1]], sz1-sz0+0.3, shing, (sz0+sz1)/2, undefined, 0.0);
      [-1,1].forEach(s => { for(let d=0.12; d<Ls2-0.08; d+=0.24){ const x = sc + s*(sh+oh) - s*d*Math.cos(th2), y = sE - oh*sp + 0.1 + d*Math.sin(th2); const m = add(box(0.15,0.025,sz1-sz0+0.26,0.006), [sh1,sh2,sh3][Math.floor(rnd()*3)], x+s*Math.sin(th2)*0.012, y+Math.cos(th2)*0.012, (sz0+sz1)/2); m.rotation.z = -s*th2; } });
      add(box(0.24,0.07,sz1-sz0+0.32,0.01), ridgeM, sc, sy+0.12, (sz0+sz1)/2);
      [sz0-0.165, sz1+0.165].forEach(z => [-1,1].forEach(s => { const m = add(box(Ls2,0.14,0.04,0.01), trim, sc + s*(sh+oh)/2, (sE-oh*sp+sy)/2+0.04, z); m.rotation.z = -s*th2; }));
      // double doors facing the house, with X-bracing and a hasp
      const dg = onFace(LEFT(sz0), sc, 0.2);
      [-1,1].forEach(s => {
        B(0.58, 1.65, 0.04, trim, s*0.3, 0.83, 0.02, dg);
        rod([s*0.08, 0.15, 0.06], [s*0.52, 1.5, 0.06], 0.07, trimM, false, 8, dg); rod([s*0.52, 0.15, 0.06], [s*0.08, 1.5, 0.06], 0.07, trimM, false, 8, dg);
        B(0.56, 0.08, 0.04, trimM, s*0.3, 0.12, 0.06, dg); B(0.56, 0.08, 0.04, trimM, s*0.3, 1.55, 0.06, dg);
        B(0.18, 0.03, 0.02, metalD, s*0.55, 0.45, 0.06, dg); B(0.18, 0.03, 0.02, metalD, s*0.55, 1.3, 0.06, dg);
      });
      B(0.06, 0.12, 0.03, metalD, 0, 0.95, 0.07, dg);
      B(1.32, 0.1, 0.06, trim, 0, 1.72, 0.03, dg);
      // window on the side facing the yard
      const wg = onFace(FRONT(sx1), 8.55, 1.0);
      B(0.6, 0.5, 0.03, glass, 0, 0.25, 0.02, wg); B(0.72, 0.62, 0.03, trim, 0, 0.25, 0.005, wg);
      B(0.03, 0.5, 0.04, trimM, 0, 0.25, 0.04, wg); B(0.6, 0.03, 0.04, trimM, 0, 0.25, 0.04, wg);
      [[sx0,sz0],[sx1,sz0],[sx0,sz1],[sx1,sz1]].forEach(([x,z]) => add(box(0.1, sE-0.18, 0.1, 0.01), trim, x, (sE+0.18)/2, z));
    }
    // raised vegetable bed behind the garage
    {
      const x0 = -6.45, x1 = -5.35, z0 = 1.9, z1 = 3.9;
      [[x0,z0,x1,z0],[x0,z1,x1,z1]].forEach(([a,za,b]) => add(box(b-a+0.08,0.3,0.06,0.01), woodL, (a+b)/2, Y0+0.15, za));
      [x0, x1].forEach(x => add(box(0.06,0.3,z1-z0,0.01), woodL, x, Y0+0.15, (z0+z1)/2));
      plate([[x0+0.03,z0+0.03],[x1-0.03,z0+0.03],[x1-0.03,z1-0.03],[x0+0.03,z1-0.03]], Y0, Y0+0.26, M(0x3e2c1f), undefined, 0.01);
      for(let i=0;i<6;i++){ shrub(x0+0.3+(i%2)*0.5, z0+0.35+Math.floor(i/2)*0.65, 0.17, Y0+0.22, i%3 ? leaf4 : M(0xa53a2a)); }
    }
    // shutter holdbacks are too small to read; instead give the windows' upper sashes their stiles
    // dryer and bath exhaust vents on the walls
    faceBox(fR, -5.0, 1.1, 0.05, 0.2, 0.2, 0.1, trimM);
    faceBox(fR, -1.7, 3.0, 0.05, 0.18, 0.18, 0.08, trimM);
    faceBox(fL, -4.25, 0.85, 0.05, 0.12, 0.1, 0.08, M(0x6a6a6a));
    // outdoor outlets and a keypad by the garage doors
    faceBox(fG, 5.05, 1.25, 0.04, 0.1, 0.16, 0.05, M(0x8a8f92));
    faceBox(fF, 0.85, 0.95, 0.03, 0.1, 0.14, 0.04, trimM);
    // car interior through the glass: seats and steering wheel
    {
      const g = group(4.45, 0.13, DOORZ[0]); g.rotation.y = PI;
      [-0.38, 0.38].forEach(z => { B(0.5,0.12,0.5,dark,0.0,0.88,z,g); B(0.12,0.5,0.48,dark,-0.25,1.1,z,g,0,0,0.15); });
      B(0.5,0.12,1.35,dark,-0.95,0.88,0,g); B(0.12,0.3,1.35,dark,-1.12,1.0,0,g);
      const sw = add(new THREE.TorusGeometry(0.17,0.025,5,12), dark, 0.42, 1.02, 0.38, g); sw.rotation.y = PI/2; sw.rotation.x = 0.4;
      B(0.35,0.18,1.6,dark,0.62,0.9,0,g);
    }
    // perennials along the front of the porch bed and by the mailbox
    [[4.0,-3.75],[3.65,-4.05],[6.3,1.0],[6.55,1.55],[6.25,1.6]].forEach(([x,z],i) => shrub(x, z, 0.13, Y0, [M(0xd9c34a),M(0x8f4fa8),leaf4,M(0xc94f3a),M(0xd9c34a)][i]));
    // fence kick boards along the bottom of each run (inside)
    [[-6.82,-9.8,-6.82,9.8],[-6.8,-9.82,-0.35,-9.82],[-6.8,9.82,-2.8,9.82]].forEach(([x0,z0,x1,z1]) => {
      const L = Math.hypot(x1-x0, z1-z0); const m = add(box(L, 0.15, 0.03, 0.005), woodD, (x0+x1)/2, Y0+0.075, (z0+z1)/2); m.rotation.y = Math.atan2(-(z1-z0), x1-x0);
    });
    // patio paver joints
    for(let z=-7.5; z<-1.4; z+=0.6) add(box(1.88,0.008,0.02,0), concD, -5.6, Y0+0.082, z);
  }
  {
    // small red ornamental maple on the front lawn
    const mx = 5.55, mz = -3.9;
    add(cyl(0.06,0.09,1.2,7), bark, mx, Y0+0.6, mz);
    for(let i=0;i<4;i++){ const a = i*PI/2+0.4; const tip = [mx+Math.cos(a)*0.45, Y0+1.55, mz+Math.sin(a)*0.45]; rod([mx,Y0+1.15,mz], tip, 0.06, bark, true, 5);
      const f = add(new THREE.IcosahedronGeometry(0.5,1), i%2 ? M(0x8e2f24) : M(0xa53b29), tip[0], tip[1]+0.15, tip[2]); f.scale.y = 0.75; }
    add(new THREE.IcosahedronGeometry(0.55,1), M(0x9a3426), mx, Y0+2.0, mz).scale.y = 0.75;
    add(cyl(0.45,0.45,0.03,10), mulch, mx, Y0+0.015, mz);
    // house-mounted flag bracket on the end porch column, flying a plain team-colour banner
    const fz = PZ1-0.2, fx = CX+0.13;
    add(box(0.05,0.18,0.1,0.01), dark, fx+0.02, 2.2, fz);
    rod([fx+0.04, 2.2, fz], [fx+1.05, 2.95, fz-0.05], 0.035, M(0xdedede), true, 6);
    add(new THREE.SphereGeometry(0.04,8,6), M(0xc9a44a), fx+1.08, 2.97, fz-0.05);
    const fl = add(box(0.9, 0.6, 0.015, 0.005), team, fx+0.775, 2.37, fz-0.04); fl.rotation.z = 0.64;
    // kerb joints
    for(let z=-9; z<10; z+=2) if(z < 1.7 || z > 8.4) add(box(0.23,0.21,0.02,0), concD, 6.89, 0.1, z);
  }

  function root(){ return K.root; }
}});
