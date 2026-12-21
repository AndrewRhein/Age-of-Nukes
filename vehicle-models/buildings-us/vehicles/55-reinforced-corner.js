// Reinforced wall corner — L-shaped corner on one 20 m grid cell, matching the reinforced wall set.
// Arm A runs along x = 0 from the cell centre to z = -10; arm B along z = 0 to x = +10 (flat flush ends).
// A squat armoured bastion stands where they meet. Both faces of each arm are identical (mirrored).
registerVehicle({ id:'reinforcedCorner', name:'Reinforced wall corner', nation:'United States', role:'Corner piece for reinforced walls', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const team = mats.team;

  // ---------- shared set palette (reinforced wall / corner / gate) ----------
  const conc   = paint(0xa7a291);   // cast concrete
  const concD  = paint(0x8e8a7b);   // plinth / cornice concrete
  const slabM  = paint(0x86837a);   // ground slab
  const seam   = M(0x6c695f);       // panel joints
  const armour = paint(0x77704f);   // bolted armour plate
  const armD   = paint(0x5f5a40);
  const liner  = paint(0xb7a57c);   // HESCO geotextile liner
  const earth  = paint(0x6f5d43);
  const bagM   = paint(0xa48f66);   // sandbags
  const bagD   = paint(0x927e58);
  const wireM  = M(0x6f716a, {roughness:0.55, metalness:0.2});
  const steel  = mats.steel, dark = mats.dark;
  const deckM  = paint(0x52555a);
  const slitM  = M(0x0e0f10);
  const lamp   = M(0xfff6d8, {emissive:new THREE.Color(0x6b6040), roughness:0.3});

  // ---------- helpers ----------
  function flipWinding(g){
    if (g.index){ const a = g.index.array; for (let i=0;i<a.length;i+=3){ const t=a[i+1]; a[i+1]=a[i+2]; a[i+2]=t; } g.index.needsUpdate = true; return; }
    for (const k in g.attributes){
      const at = g.attributes[k], s = at.itemSize, arr = at.array;
      for (let i=0;i+2<at.count;i+=3) for (let j=0;j<s;j++){ const p=(i+1)*s+j, q=(i+2)*s+j, t=arr[p]; arr[p]=arr[q]; arr[q]=t; }
      at.needsUpdate = true;
    }
  }
  // copy every mesh under H, mirrored x -> -x in P's frame, as plain meshes in P
  function bakeMirror(P, H){
    P.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(P.matrixWorld).invert(), S = new THREE.Matrix4().makeScale(-1,1,1);
    const list = []; H.traverse(o => { if (o.isMesh) list.push(o); });
    for (const o of list){
      const m4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld).premultiply(S);
      const g = o.geometry.clone(); g.applyMatrix4(m4); flipWinding(g);
      add(g, o.material, 0, 0, 0, P).name = o.name;
    }
  }
  // extrude()'s bevel grows the outline outward by the bevel size, so shrink profiles first
  function inset(pts, d){
    let A = 0; for (let i=0;i<pts.length;i++){ const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length]; A += x1*y2-x2*y1; }
    const sg = A > 0 ? 1 : -1, n = pts.length;
    const lines = pts.map((p,i) => { const q = pts[(i+1)%n]; let dx=q[0]-p[0], dy=q[1]-p[1]; const L=Math.hypot(dx,dy); dx/=L; dy/=L;
      const nx = -dy*sg, ny = dx*sg; return [p[0]+nx*d, p[1]+ny*d, dx, dy]; });
    return pts.map((p,i) => { const a = lines[(i-1+n)%n], b = lines[i];
      const den = a[2]*b[3]-a[3]*b[2]; if (Math.abs(den) < 1e-9) return [b[0], b[1]];
      const t = ((b[0]-a[0])*b[3]-(b[1]-a[1])*b[2])/den; return [a[0]+a[2]*t, a[1]+a[3]*t]; });
  }

  // ======================================================================
  // wall run along local Z from za to zb (pattern keyed to z = -10), built into group P
  // ======================================================================
  function wallRun(P, za, zb){
    const B = (w,h,d,mat,x,y,z,bev=0.04,par=P) => add(box(w,h,d,bev), mat, x,y,z, par);
    const ext = (pts, depth, mat, z, bev, par=P) => extrude(inset(pts, Math.min(bev, depth*0.2)), depth, mat, z, par, bev);
    const clip = (a, b) => { const c0 = Math.max(a, za), c1 = Math.min(b, zb); return c1 - c0 > 0.05 ? [c0, c1] : null; };
    const inside = (a, b) => a >= za - 1e-6 && b <= zb + 1e-6;
    const segs = (step) => { const out = []; for (let z=-10; z<10-1e-6; z+=step){ const c = clip(z, z+step); if (c) out.push(c); } return out; };

    const SL = 0.3, YTOP = 10.0;
    const xc = y => 1.7 - 0.4*(y-SL)/(YTOP-SL);       // core face
    const SLOPE = Math.atan(0.4/(YTOP-SL));
    const BUT = [-7.5, -2.5, 2.5, 7.5], BW = 0.9;
    const BAND = 8.8, BANDH = 0.46;                    // shared team-band height for the set

    // ---------------- centre (built once) ----------------
    for (const [a,b] of segs(5)) B(6.0, SL, b-a, slabM, 0, SL/2, (a+b)/2, 0.04).name = 'slab';
    for (const [a,b] of segs(5)) ext([[-1.7,SL],[1.7,SL],[1.3,YTOP],[-1.3,YTOP]], b-a, conc, (a+b)/2, 0.07).name = 'corePanel';
    // walkway deck with grating
    for (const [a,b] of segs(2.5)){
      B(1.62, 0.08, b-a-0.02, deckM, 0, YTOP+0.04, (a+b)/2, 0.02).name = 'deck';
      const n = Math.round((b-a)/0.27);
      for (let k=1;k<n;k++) B(1.5, 0.02, 0.05, steel, 0, YTOP+0.09, a + (b-a)*k/n, 0.005).name = 'grating';
    }
    // access hatches down into the core gallery
    for (const z of [-2.5, 2.5]) if (inside(z-0.45, z+0.45)){
      B(0.9, 0.08, 0.9, armD, 0, YTOP+0.12, z, 0.02).name = 'hatch';
      B(0.06, 0.06, 0.4, steel, 0.3, YTOP+0.19, z, 0.005).name = 'hatchHandle';
      for (const s of [-1,1]) B(0.12, 0.05, 0.08, steel, -0.36, YTOP+0.18, z+s*0.3, 0.005).name = 'hatchHinge';
    }
    // floodlight masts on the walkway centreline
    for (const z of [-7.5, 7.5]) if (inside(z-0.3, z+0.3)){
      B(0.36, 0.08, 0.36, steel, 0, YTOP+0.12, z, 0.01).name = 'mastBase';
      B(0.16, 2.3, 0.16, steel, 0, YTOP+0.16+1.15, z, 0.02).name = 'mast';
      B(0.3, 0.3, 0.24, dark, 0, YTOP+0.75, z+0.2, 0.02).name = 'mastBox';
      B(0.24, 0.1, 0.24, steel, 0, YTOP+2.5, z, 0.01).name = 'mastCap';
    }

    // ---------------- one face (+X), mirrored onto -X afterwards ----------------
    const H = group(0, 0, 0, P);
    const Bh = (w,h,d,mat,x,y,z,bev=0.04,par=H) => add(box(w,h,d,bev), mat, x,y,z, par);
    const exth = (pts, depth, mat, z, bev) => ext(pts, depth, mat, z, bev, H);
    const bolt = (x,y,z,par=H) => Bh(0.05, 0.09, 0.09, armD, x, y, z, 0.015, par).name = 'bolt';

    // cornice under the parapet, parapet blocks
    for (const [a,b] of segs(5)){
      Bh(0.32, 0.42, b-a, concD, 1.36, 9.79, (a+b)/2, 0.05).name = 'cornice';
      Bh(0.55, 0.9, b-a, conc, 1.075, YTOP+0.45, (a+b)/2, 0.06).name = 'parapet';
    }
    // parapet armour plates with a low firing slit
    for (let k=0;k<8;k++){
      const zm = -8.75 + k*2.5; if (!inside(zm-1.2, zm+1.2)) continue;
      Bh(0.08, 0.66, 2.38, armour, 1.39, YTOP+0.45, zm, 0.025).name = 'parapetPlate';
      for (const s of [-1,1]) for (const yy of [YTOP+0.23, YTOP+0.67]) bolt(1.44, yy, zm + s*1.05);
      Bh(0.06, 0.12, 0.7, slitM, 1.44, YTOP+0.47, zm, 0.01).name = 'lowSlit';
      // scupper through the cornice + wall-pack light under it
      Bh(0.3, 0.12, 0.2, concD, 1.6, 9.66, zm + 0.8, 0.02).name = 'scupper';
      Bh(0.2, 0.2, 0.3, dark, 1.58, 9.48, zm - 0.6, 0.02).name = 'wallPack';
      Bh(0.02, 0.1, 0.24, lamp, 1.69, 9.45, zm - 0.6, 0.005).name = 'wallPackLens';
    }
    // merlons with armoured outer faces
    for (let k=0;k<8;k++){
      const zm = -8.75 + k*2.5; if (!inside(zm-0.86, zm+0.86)) continue;
      Bh(0.6, 0.95, 1.6, conc, 1.075, 11.375, zm, 0.06).name = 'merlon';
      Bh(0.72, 0.14, 1.72, concD, 1.075, 11.92, zm, 0.04).name = 'merlonCap';
      Bh(0.08, 0.86, 1.5, armour, 1.415, 11.36, zm, 0.025).name = 'merlonPlate';
      Bh(0.06, 0.5, 0.14, slitM, 1.46, 11.38, zm, 0.01).name = 'firingSlit';
      Bh(0.06, 0.5, 0.14, slitM, 0.755, 11.38, zm, 0.01).name = 'firingSlitIn';
      Bh(0.05, 0.06, 0.4, armD, 1.46, 11.68, zm, 0.01).name = 'slitHood';
      for (const s of [-1,1]) Bh(0.12, 0.12, 0.16, steel, 1.075, 12.05, zm + s*0.55, 0.015).name = 'liftLug';
      for (const yy of [11.02, 11.7]) for (const s of [-1,1]) bolt(1.46, yy, zm + s*0.6);
    }
    // sandbags filling the crenels
    for (let k=0;k<=8;k++){
      const c = clip(-10 + k*2.5 - 0.45, -10 + k*2.5 + 0.45); if (!c) continue;
      const [c0,c1] = c, n = Math.max(1, Math.round((c1-c0)/0.45)), L = (c1-c0)/n;
      for (let i=0;i<n;i++) Bh(0.56, 0.2, L-0.03, (i+k)%2?bagM:bagD, 1.075, YTOP+1.0, c0 + L*(i+0.5), 0.07).name = 'crenelBag';
    }
    // conduit + junction boxes along the inner side of the parapet
    { const c = clip(-10, 10); const p = add(cyl(0.05, 0.05, c[1]-c[0], 8), steel, 0.75, YTOP+0.35, (c[0]+c[1])/2, H); p.rotation.x = Math.PI/2; p.name = 'conduit'; }
    for (const zm of [-6.25, -1.25, 3.75, 8.75]) if (inside(zm-0.15, zm+0.15)) Bh(0.12, 0.26, 0.24, steel, 0.74, YTOP+0.35, zm, 0.02).name = 'junctionBox';
    // flood head on each mast (this face's side)
    for (const z of [-7.5, 7.5]) if (inside(z-0.4, z+0.4)){
      Bh(0.62, 0.1, 0.12, steel, 0.31, YTOP+2.3, z, 0.02).name = 'floodArm';
      const g = group(0.7, YTOP+2.18, z, H); g.rotation.z = -0.45;
      Bh(0.38, 0.46, 0.7, dark, 0, 0, 0, 0.04, g).name = 'floodHousing';
      Bh(0.03, 0.38, 0.6, lamp, 0.2, 0, 0, 0.01, g).name = 'floodLens';
      Bh(0.24, 0.04, 0.76, dark, 0.12, 0.25, 0, 0.01, g).name = 'floodVisor';
      for (let k=-2;k<=2;k++) Bh(0.2, 0.06, 0.03, dark, -0.1, 0.25, k*0.13, 0.005, g).name = 'floodFin';
      for (const s of [-1,1]) Bh(0.07, 0.5, 0.04, steel, -0.02, 0.0, s*0.37, 0.01, g).name = 'floodYoke';
    }

    // buttresses
    const butProf = [[1.5,SL],[2.85,SL],[2.85,4.9],[1.45,9.4],[1.2,9.4]];
    const slopeLen = Math.hypot(1.4, 4.5), slopeAng = Math.atan2(1.4, 4.5);
    for (const zb0 of BUT){
      if (!inside(zb0-BW/2-0.1, zb0+BW/2+0.1)) continue;
      exth(butProf, BW, conc, zb0, 0.07).name = 'buttress';
      Bh(0.3, 0.3, BW+0.2, concD, 2.72, SL+0.15, zb0, 0.05).name = 'buttressFoot';
      Bh(0.08, 4.1, BW+0.06, armour, 2.89, 2.72, zb0, 0.03).name = 'butPlateFront';
      for (const yy of [0.85, 1.95, 3.05, 4.15]) for (const s of [-1,1]) bolt(2.94, yy, zb0 + s*0.36);
      Bh(0.04, 0.42, BW-0.04, team, 2.94, 3.6, zb0, 0.012).name = 'teamBut';
      // sloped armour plate following the buttress back slope
      const g = group(2.15 + 0.955*0.045, 7.15 + 0.297*0.045, zb0, H); g.rotation.z = slopeAng;
      Bh(0.08, slopeLen-0.15, BW+0.06, armour, 0, 0, 0, 0.03, g).name = 'butPlateSlope';
      for (let k=-3;k<=3;k++) for (const s of [-1,1]) bolt(0.05, k*0.66, s*0.36, g);
      Bh(0.04, BANDH, BW-0.04, team, 0.05, (BAND-7.15)/Math.cos(slopeAng), 0, 0.012, g).name = 'teamButS';
      // side armour on the upper flanks
      for (const s of [-1,1]){
        exth([[1.3,6.0],[2.45,6.0],[1.9,7.7],[1.25,7.7]], 0.06, armour, zb0 + s*(BW/2+0.03), 0.012).name = 'butPlateSide';
        for (const [bx,by] of [[1.5,6.2],[2.2,6.2],[1.45,7.45],[1.85,7.45]]) Bh(0.08, 0.08, 0.04, armD, bx, by, zb0 + s*(BW/2+0.075), 0.012).name = 'bolt';
      }
      Bh(0.5, 0.16, BW+0.1, concD, 1.4, 9.42, zb0, 0.04).name = 'butCap';
    }

    // bays between buttresses
    const bays = []; { let z = -10; for (const b of BUT){ bays.push([z, b-BW/2]); z = b+BW/2; } bays.push([z, 10]); }
    const vbays = bays.map(([a,b]) => clip(a,b)).filter(Boolean);

    // armour skin on the sloped core face: two rows, team band in the upper row
    const ROWS = [[5.0, 7.15, 'lower'], [7.2, 9.55, 'upper']];
    for (const [a0,b0] of bays){
      const n = Math.max(1, Math.round((b0-a0)/2.05)), w = (b0-a0)/n;
      for (let i=0;i<n;i++){
        const z0 = a0 + w*i, z1 = z0 + w; const c = clip(z0, z1); if (!c) continue;
        const [c0,c1] = c, ww = c1-c0, zc = (c0+c1)/2;
        for (const [y0,y1,row] of ROWS){
          const PH = y1-y0, PYc = (y0+y1)/2;
          const g = group(xc(PYc)+0.05, PYc, zc, H); g.rotation.z = SLOPE;
          Bh(0.1, PH, ww-0.08, armour, 0, 0, 0, 0.03, g).name = 'skinPlate';
          for (const yy of [-PH/2+0.15, 0, PH/2-0.15]) for (const s of [-1,1]) if (ww > 0.6) bolt(0.07, yy, s*(ww/2-0.17), g);
          if (row === 'upper'){
            Bh(0.04, BANDH, ww-0.3, team, 0.07, BAND-PYc, 0, 0.012, g).name = 'teamBand';
            Bh(0.04, 0.05, ww-0.3, armD, 0.07, BAND-PYc+0.32, 0, 0.01, g).name = 'bandRail';
            Bh(0.04, 0.05, ww-0.3, armD, 0.07, BAND-PYc-0.32, 0, 0.01, g).name = 'bandRail';
            Bh(0.18, 0.06, ww-0.08, armD, 0.04, PH/2+0.02, 0, 0.015, g).name = 'plateLip';
          } else if (ww > 1.2){
            // loophole with a hood
            Bh(0.08, 0.6, 0.5, armD, 0.07, 0.1, 0, 0.02, g).name = 'loopFrame';
            Bh(0.06, 0.38, 0.14, slitM, 0.1, 0.1, 0, 0.01, g).name = 'loophole';
            const h = Bh(0.26, 0.05, 0.6, armD, 0.17, 0.45, 0, 0.015, g); h.rotation.z = -0.5; h.name = 'loopHood';
            Bh(0.04, 0.06, ww-0.3, armD, 0.07, -0.75, 0, 0.01, g).name = 'plateRib';
          }
        }
      }
    }

    // HESCO barrier baskets, two tiers in the bays (3 baskets per bay, 5 m period)
    function basket(x0,x1,y0,y1,z0,z1){
      const w = z1-z0, h = y1-y0, d = x1-x0, xm = (x0+x1)/2, ym = (y0+y1)/2, zm = (z0+z1)/2;
      Bh(d-0.04, h-0.02, w-0.03, liner, xm, ym, zm, 0.05).name = 'hescoBody';
      Bh(d-0.16, 0.08, w-0.16, earth, xm, y1-0.02, zm, 0.03).name = 'hescoEarth';
      const nh = 7;
      for (let k=1;k<=nh;k++) Bh(0.03, 0.035, w-0.04, wireM, x1-0.005, y0 + h*k/(nh+1), zm, 0.008).name = 'meshH';
      const nv = Math.max(1, Math.round(w/0.26)-1);
      for (let k=1;k<=nv;k++) Bh(0.03, h-0.06, 0.035, wireM, x1-0.005, ym, z0 + w*k/(nv+1), 0.008).name = 'meshV';
      for (let k=1;k<=3;k++) Bh(d-0.08, 0.03, 0.03, wireM, xm, y1+0.01, z0 + w*k/4, 0.006).name = 'meshTopX';
      Bh(0.05, 0.05, w-0.04, wireM, x1-0.02, y1-0.02, zm, 0.01).name = 'meshTop';
    }
    const T1 = [1.56, 2.92, SL, 2.5], T2 = [1.48, 2.45, 2.5, 4.7], bW = (5-BW)/3;
    for (const T of [T1, T2]) for (let p=-3;p<=3;p++) for (let k=0;k<3;k++){
      const z0 = 2.5 + 5*(p-1) + BW/2 + k*bW, z1 = z0 + bW; const c = clip(z0, z1); if (!c) continue;
      basket(T[0], T[1], T[2], T[3], c[0], c[1]);
      if (z0 >= za) Bh(0.06, T[3]-T[2]-0.02, 0.06, wireM, T[1], (T[2]+T[3])/2, z0 + 0.02, 0.01).name = 'hescoPin';
      if (z1 <= zb) Bh(0.06, T[3]-T[2]-0.02, 0.06, wireM, T[1], (T[2]+T[3])/2, z1 - 0.02, 0.01).name = 'hescoPin';
    }
    // sandbag courses on the upper tier
    for (const [a,b] of vbays){
      const n = Math.max(1, Math.round((b-a)/0.62)), L = (b-a)/n;
      for (let i=0;i<n;i++){
        const zc = a + L*(i+0.5);
        Bh(0.5, 0.22, L-0.04, i%2?bagM:bagD, 1.95, 4.81, zc, 0.07).name = 'sandbag';
        if (i < n-1) Bh(0.5, 0.2, L-0.04, i%2?bagD:bagM, 1.92, 5.02, zc + L/2, 0.07).name = 'sandbag';
      }
    }
    // concertina razor wire on both tier ledges
    const ringG = new THREE.TorusGeometry(0.33, 0.028, 3, 10);
    function coil(xm, y0, z0, z1){
      if (z1 - z0 < 0.8) return;
      const n = Math.max(2, Math.floor((z1-z0-0.2)/0.2));
      for (let i=0;i<=n;i++){
        const r = add(ringG, wireM, xm, y0+0.33, z0 + 0.2 + (z1-z0-0.4)*i/n, H);
        r.rotation.y = (i%2 ? 0.35 : -0.35); r.rotation.x = (i%3-1)*0.08; r.name = 'razorRing';
      }
      for (const z of [z0+0.15, z1-0.15]){
        Bh(0.06, 0.8, 0.06, steel, xm, y0+0.4, z, 0.01).name = 'picket';
        Bh(0.32, 0.04, 0.05, steel, xm, y0+0.62, z, 0.01).name = 'picketArm';
      }
    }
    for (const [a,b] of vbays){ coil(2.66, 2.5, a, b); coil(2.3, 4.7, a, b); }

    bakeMirror(P, H);
  }


  // ======================================================================
  // arms: A along x = 0 toward -Z, B along z = 0 toward +X (same run, turned 90 degrees)
  // ======================================================================
  const ZB = -3.12;                      // arms end just inside the bastion
  wallRun(group(0, 0, 0), -10, ZB);
  { const g = group(0, 0, 0); g.rotation.y = -Math.PI/2; wallRun(g, -10, ZB); }

  // ======================================================================
  // corner bastion (four-way symmetric chamfered square)
  // ======================================================================
  const glass = mats.glass, olive = mats.olive;
  const amber = M(0xffb21e, {emissive:new THREE.Color(0x6a3a00), roughness:0.4});
  const redL  = M(0xe0301c, {emissive:new THREE.Color(0x5a0800), roughness:0.4});
  const B = (w,h,d,mat,x,y,z,bev=0.04,par) => add(box(w,h,d,bev), mat, x,y,z, par);
  const C = (r,h,mat,x,y,z,axis='y',par,seg=10) => {
    const m = add(cyl(r,r,h,seg), mat, x,y,z, par);
    if (axis==='x') m.rotation.z = Math.PI/2; else if (axis==='z') m.rotation.x = Math.PI/2;
    return m;
  };
  const oct = (s, c) => [[s,-s+c],[s,s-c],[s-c,s],[-s+c,s],[-s,s-c],[-s,-s+c],[-s+c,-s],[s-c,-s]];
  // face group: local +x = outward normal, y up, local z along the face
  function face(nx, nz, d){ const g = group(nx*d, 0, nz*d); g.rotation.y = Math.atan2(-nz, nx); return g; }
  const boltL = (g, x, y, z, r=0.045) => C(r, 0.06, steel, x, y, z, 'x', g, 6);

  const SL = 0.3, YG = 1.7, YT = 12.2, YC = 12.6, YP = 13.5, BAND = 8.8;
  const S = 3.5, CH = 0.9, FW = S - CH;           // body half-size, corner chamfer, half face width
  const DG = (2*S - CH) / Math.SQRT2;                          // distance of chamfer face from centre
  // slab, plinth, body, roof slab
  plate(oct(S+0.18, CH+0.07), 0, SL, slabM, undefined, 0.04).name = 'bastionSlab';
  frustum(oct(S+0.2, CH+0.08), oct(S, CH), SL, YG, concD).name = 'plinth';
  plate(oct(S-0.06, CH-0.025), YG, YT, conc, undefined, 0.06).name = 'bastionBody';
  plate(oct(S+0.07, CH+0.03), YT, YC, concD, undefined, 0.04).name = 'roofSlab';

  // reusable face details
  function seamH(g, y, u0, u1){ B(0.03, 0.07, u1-u0, seam, 0.012, y, (u0+u1)/2, 0, g); }
  function seamV(g, u, y0, y1){ B(0.03, y1-y0, 0.07, seam, 0.012, (y0+y1)/2, u, 0, g); }
  function armourPlate(g, uc, yc, w, h, t=0.12){
    B(t, h, w, armour, t/2, yc, uc, 0.04, g);
    const nu = Math.max(2, Math.round(w/0.48)), ny = Math.max(2, Math.round(h/0.5));
    for (let i=0;i<=nu;i++){ const u = uc - w/2 + 0.12 + (w-0.24)*i/nu; boltL(g, t+0.02, yc+h/2-0.12, u); boltL(g, t+0.02, yc-h/2+0.12, u); }
    for (let j=1;j<ny;j++){ const y = yc - h/2 + 0.12 + (h-0.24)*j/ny; boltL(g, t+0.02, y, uc-w/2+0.12); boltL(g, t+0.02, y, uc+w/2-0.12); }
  }
  function slit(g, uc, yc, len, x0=0){
    B(0.1, 0.62, len+0.5, armD, x0+0.05, yc, uc, 0.03, g);
    B(0.07, 0.15, len, slitM, x0+0.12, yc, uc, 0.01, g);
    const v = B(0.26, 0.06, len+0.24, armD, x0+0.19, yc+0.16, uc, 0.02, g); v.rotation.z = -0.42;
    B(0.18, 0.05, len+0.1, armD, x0+0.15, yc-0.12, uc, 0.02, g);
    for (const du of [-1,1]) for (const dy of [-1,1]) boltL(g, x0+0.11, yc+dy*0.22, uc+du*(len/2+0.17), 0.04);
  }
  function windowBand(g, uc, yc, w, h){
    B(0.14, h+0.22, w+0.22, steel, 0.07, yc, uc, 0.03, g);
    B(0.05, h, w, glass, 0.15, yc, uc, 0.01, g);
    const n = Math.round(w/0.75);
    for (let i=1;i<n;i++) B(0.07, h, 0.07, steel, 0.18, yc, uc - w/2 + w*i/n, 0.01, g);
    for (let i=0;i<=n*2;i++) B(0.04, h, 0.035, dark, 0.22, yc, uc - w/2 + 0.04 + (w-0.08)*i/(n*2), 0.005, g);
    B(0.05, 0.05, w, steel, 0.22, yc, uc, 0.01, g);
    const hood = B(0.42, 0.08, w+0.5, armD, 0.21, yc+h/2+0.2, uc, 0.03, g); hood.rotation.z = -0.3;
    for (const du of [-1,1]) B(0.36, 0.22, 0.06, armD, 0.18, yc+h/2+0.08, uc+du*(w/2+0.15), 0.01, g);
    B(0.32, 0.08, w+0.32, concD, 0.16, yc-h/2-0.15, uc, 0.03, g);
  }
  function teamBand(g, u0, u1, segs){
    const w = (u1-u0 - 0.06*(segs-1))/segs;
    for (let i=0;i<segs;i++) B(0.06, 0.5, w, team, 0.03, BAND, u0 + w/2 + i*(w+0.06), 0.015, g);
    B(0.05, 0.05, u1-u0+0.06, steel, 0.025, BAND+0.29, (u0+u1)/2, 0.01, g);
    B(0.05, 0.05, u1-u0+0.06, steel, 0.025, BAND-0.29, (u0+u1)/2, 0.01, g);
  }
  function flood(g, u, y, tilt=-0.5){
    B(0.12, 0.3, 0.3, steel, 0.06, y, u, 0.02, g);
    B(0.24, 0.08, 0.08, steel, 0.14, y, u, 0.01, g);
    const h = group(0.29, y-0.08, u, g); h.rotation.z = tilt;
    B(0.26, 0.24, 0.42, dark, 0, 0, 0, 0.03, h);
    B(0.03, 0.18, 0.34, lamp, 0.135, 0, 0, 0.005, h);
    B(0.2, 0.03, 0.46, dark, 0.05, 0.135, 0, 0.005, h);
    for (let i=-1;i<=1;i++) B(0.22, 0.04, 0.03, steel, -0.02, 0.0, i*0.13, 0.005, h);
  }
  function conduit(g, u, y0, y1, x=0.08){
    C(0.045, y1-y0, steel, x, (y0+y1)/2, u, 'y', g, 8);
    for (let y = y0+0.4; y < y1-0.2; y += 1.1) B(x+0.06, 0.06, 0.14, steel, (x+0.06)/2, y, u, 0.005, g);
  }
  function wallLamp(g, u, y){
    B(0.08, 0.2, 0.32, dark, 0.04, y, u, 0.01, g);
    B(0.2, 0.14, 0.26, dark, 0.14, y-0.02, u, 0.02, g);
    B(0.03, 0.08, 0.2, lamp, 0.25, y-0.04, u, 0.005, g);
    B(0.24, 0.025, 0.3, dark, 0.15, y+0.06, u, 0.005, g);
  }
  function kick(g, u, w){
    const t = Math.atan2(0.2, YG-SL), L = Math.hypot(0.2, YG-SL);
    const k = group(0.1 + Math.cos(t)*0.04, (SL+YG)/2 + Math.sin(t)*0.04, u, g); k.rotation.z = t;
    B(0.08, L-0.3, w, armour, 0, 0, 0, 0.03, k);
    for (const du of [-1, 0, 1]) for (const dy of [-1, 1]) boltL(k, 0.05, dy*(L/2-0.3), du*(w/2-0.15), 0.04);
  }

  // the four main faces: +X and -Z carry the wall arms, -X and +Z are free
  for (const [nx, nz, armed] of [[1,0,true],[0,-1,true],[-1,0,false],[0,1,false]]){
    const g = face(nx, nz, S);
    if (!armed){
      for (const u of [-1.75, 0, 1.75]) kick(g, u, 1.4);
      armourPlate(g, -1.3, 3.0, 2.2, 2.3); armourPlate(g, 1.3, 3.0, 2.2, 2.3);
      slit(g, -1.3, 3.05, 0.9, 0.12); slit(g, 1.3, 3.05, 0.9, 0.12);
      seamH(g, 4.4, -FW+0.05, FW-0.05);
      windowBand(g, 0, 5.5, 3.2, 0.8);
      seamH(g, 6.75, -FW+0.05, FW-0.05);
      armourPlate(g, -1.3, 7.55, 2.2, 1.2); armourPlate(g, 1.3, 7.55, 2.2, 1.2);
      teamBand(g, -FW+0.1, FW-0.1, 4);
      windowBand(g, 0, 10.25, 3.2, 0.8);
      for (const u of [-1.9, 1.9]) seamV(g, u, 9.2, YT-0.1);
      seamH(g, 11.35, -FW+0.05, FW-0.05);
      flood(g, 2.2, 11.6); conduit(g, 2.2, 9.2, 11.45);
      flood(g, -2.2, 11.6); conduit(g, -2.2, 9.2, 11.45);
      // CCTV on the centreline
      B(0.25, 0.25, 0.25, steel, 0.125, 11.75, 0, 0.02, g);
      { const cam = group(0.23, 11.65, 0, g); cam.rotation.z = -0.35;
        B(0.34, 0.16, 0.16, lamp, 0, 0, 0, 0.03, cam); B(0.04, 0.1, 0.1, glass, 0.18, 0, 0, 0.005, cam); B(0.46, 0.03, 0.22, dark, 0.0, 0.1, 0, 0.005, cam); }
    } else {
      // armoured door from the bastion onto the wall walkway, between the wall's parapets
      B(0.12, 1.85, 1.35, steel, 0.06, 10.08+0.925, 0, 0.02, g);
      B(0.06, 1.7, 1.1, armD, 0.14, 10.08+0.85, 0, 0.02, g);
      B(0.06, 0.06, 0.2, steel, 0.19, 10.9, 0.38, 0.005, g);
      for (const y of [10.4, 11.4]) B(0.06, 0.16, 0.06, steel, 0.18, y, -0.52, 0.005, g);
      wallLamp(g, 0, 12.0 - 0.02);
      for (const u of [-2.0, 2.0]){ B(0.1, 0.5, 0.9, armD, 0.05, 11.4, u, 0.02, g); B(0.07, 0.14, 0.6, slitM, 0.11, 11.4, u, 0.01, g); }
    }
    // parapet embrasures + scuppers (all four faces)
    const PF = face(nx, nz, S);
    for (const u of [-1.7, 0, 1.7]){
      B(0.05, 0.2, 0.75, slitM, 0.02, 13.1, u, 0.005, PF);
      B(0.1, 0.05, 0.9, steel, 0.04, 13.23, u, 0.005, PF);
      B(0.12, 0.05, 0.9, steel, 0.05, 12.97, u, 0.005, PF);
    }
    for (const u of [-0.9, 0.9]) B(0.42, 0.12, 0.2, concD, 0.21, YC+0.12, u, 0.02, PF);
    for (let u = -2.34; u <= 2.35; u += 0.52) C(0.05, 0.06, steel, 0.1, YT+0.18, u, 'x', PF, 6);   // tie-rod anchors on the roof slab edge
  }
  // chamfer faces: steel corner guards, band segment, flood, firing slit
  for (const [nx, nz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const g = face(nx*Math.SQRT1_2, nz*Math.SQRT1_2, DG);
    for (const u of [-0.5, 0.5]){
      B(0.06, YT-YG-0.6, 0.18, steel, 0.03, (YG+YT-0.6)/2 + 0.1, u, 0.01, g);
      for (let y = YG+0.5; y < YT-0.6; y += 0.9) boltL(g, 0.07, y, u, 0.035);
    }
    B(0.06, 0.5, 0.74, team, 0.03, BAND, 0, 0.015, g);
    armourPlate(g, 0, 3.0, 0.8, 1.6); slit(g, 0, 3.05, 0.3, 0.12);
    flood(g, 0, 11.3, -0.55); conduit(g, 0, 9.4, 11.15);
    for (let k=0;k<5;k++) B(0.05, 0.3, 0.74, k%2 ? M(0x1d1d1d) : M(0xe0ad1c, {roughness:0.6}), 0.025, YG+0.15+k*0.3, 0, 0.005, g);
  }

  // roof parapet ring
  const PT = 0.45, PS = S+0.07, PCH = CH+0.03, PDG = (2*PS - PCH)/Math.SQRT2 - PT/2 - 0.02;
  for (const [nx, nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const g = face(nx, nz, PS - PT/2);
    B(PT, YP-YC, 2*(PS-PCH)+0.1, conc, 0, (YC+YP)/2, 0, 0.05, g);
    B(PT+0.06, 0.06, 2*(PS-PCH)+0.1, concD, 0, YP+0.03, 0, 0.01, g);
  }
  for (const [nx, nz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const g = face(nx*Math.SQRT1_2, nz*Math.SQRT1_2, PDG);
    B(PT, YP-YC, 1.55, conc, 0, (YC+YP)/2, 0, 0.05, g);
    B(PT+0.06, 0.06, 1.55, concD, 0, YP+0.03, 0, 0.01, g);
  }
  // sandbags along the parapets (two courses)
  for (const [nx, nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const g = face(nx, nz, PS - PT/2);
    for (let c=0;c<2;c++){
      const n = 7 - c, L = 0.64;
      for (let i=0;i<n;i++) B(0.36, 0.24, 0.62, (i+c)%3===1 ? bagD : bagM, 0, YP+0.06+0.12+c*0.24, (i-(n-1)/2)*L, 0.09, g);
    }
  }
  for (const [nx, nz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const g = face(nx*Math.SQRT1_2, nz*Math.SQRT1_2, PDG);
    for (const u of [-0.33, 0.33]) B(0.36, 0.24, 0.62, bagD, 0, YP+0.18, u, 0.09, g);
    B(0.36, 0.24, 0.62, bagM, 0, YP+0.42, 0, 0.09, g);
  }

  // roof: ring-mounted heavy machine gun at the centre, searchlights on the inner and outer corners
  B(1.6, 0.12, 1.6, steel, 0, YC+0.06, 0, 0.02);
  C(0.7, 0.14, armD, 0, YC+0.19, 0, 'y', undefined, 16);
  C(0.1, 0.9, steel, 0, YC+0.71, 0);
  B(0.24, 0.14, 0.22, dark, 0, YC+1.2, 0, 0.01);
  { const mg = group(0.1, YC+1.34, 0); mg.rotation.y = Math.PI/4; mg.rotation.z = -0.06;
    B(0.78, 0.2, 0.2, dark, 0, 0, 0, 0.02, mg);
    B(0.5, 0.06, 0.18, dark, 0.05, 0.12, 0, 0.01, mg);
    C(0.06, 0.38, dark, 0.57, 0, 0, 'x', mg, 10);
    for (let i=0;i<4;i++) C(0.065, 0.03, steel, 0.43 + i*0.08, 0, 0, 'x', mg, 10);
    C(0.03, 1.1, dark, 1.3, 0, 0, 'x', mg, 8);
    C(0.045, 0.12, dark, 1.88, 0, 0, 'x', mg, 8);
    for (const o of [-1,1]) B(0.06, 0.18, 0.04, dark, -0.45, -0.02, o*0.07, 0.005, mg);
    B(0.32, 0.22, 0.14, olive, 0.05, -0.05, -0.2, 0.02, mg);
    B(0.04, 0.6, 0.8, armour, 0.32, 0.1, 0, 0.01, mg);
    B(0.04, 0.14, 0.16, slitM, 0.34, 0.14, -0.18, 0.003, mg);
  }
  for (const [sx, sz] of [[2.2, -2.2], [-2.2, 2.2]]){
    B(0.6, 0.12, 0.6, steel, sx, YC+0.06, sz, 0.02);
    C(0.13, 1.25, steel, sx, YC+0.12+0.625, sz);
    C(0.22, 0.1, dark, sx, YC+1.42, sz, 'y', undefined, 12);
    const dir = Math.atan2(-sz, sx);        // face outward along the diagonal
    const yk = group(sx, YC+1.46, sz); yk.rotation.y = dir;
    for (const o of [-1,1]) B(0.08, 0.5, 0.08, dark, 0, 0.24, o*0.4, 0.01, yk);
    B(0.1, 0.08, 0.88, dark, 0, 0, 0, 0.01, yk);
    const sl = group(0, 0.36, 0, yk); sl.rotation.z = -0.25;
    C(0.34, 0.7, dark, 0, 0, 0, 'x', sl, 14);
    C(0.29, 0.03, lamp, 0.36, 0, 0, 'x', sl, 14);
    C(0.36, 0.06, steel, 0.33, 0, 0, 'x', sl, 14);
    C(0.22, 0.12, dark, -0.41, 0, 0, 'x', sl, 10);
    for (const o of [-1,1]) C(0.06, 0.08, steel, 0, 0, o*0.37, 'z', sl, 8);
  }
  // radio mast on one free corner, hatch on the opposite corner
  { const ax = 2.1, az = 2.1;
    B(0.4, 0.3, 0.4, steel, ax, YC+0.15, az, 0.02);
    C(0.06, 1.2, steel, ax, YC+0.9, az);
    C(0.025, 2.4, dark, ax, YC+2.7, az, 'y', undefined, 6);
    C(0.06, 0.12, redL, ax, YC+3.95, az, 'y', undefined, 8);
    for (const o of [-1,1]){ const st = B(0.03, 1.3, 0.03, steel, ax, YC+0.75, az+o*0.35, 0.003); st.rotation.x = o*0.5; }
    B(0.3, 0.5, 0.5, olive, ax-0.5, YC+0.25, az, 0.03);
  }
  B(1.0, 0.25, 1.0, concD, -2.0, YC+0.125, -2.0, 0.03);
  B(0.9, 0.08, 0.9, armD, -2.0, YC+0.29, -2.0, 0.02);
  B(0.06, 0.06, 0.35, steel, -1.65, YC+0.36, -2.0, 0.005);
  for (const [vx, vz] of [[-1.3, 1.4], [1.4, -1.3]]){
    C(0.09, 0.55, steel, vx, YC+0.275, vz, 'y', undefined, 8);
    C(0.22, 0.12, steel, vx, YC+0.6, vz, 'y', undefined, 10);
  }
  // amber beacons on the door frames over the walkways
  for (const [nx, nz] of [[1,0],[0,-1]]){
    const g = face(nx, nz, S);
    B(0.3, 0.12, 0.2, steel, 0.15, 11.9 + 0.2, 0.9, 0.01, g);
    C(0.08, 0.16, amber, 0.2, 12.04 + 0.2, 0.9, 'y', g, 10);
  }
}});
