// Reinforced wall — one 20 m heavy rampart segment (tiles end to end along Z).
// Segment runs z = -10 .. +10 with flat ends, centred on x = 0, within x = -3 .. +3, underside y = 0.
// Both faces are identical (mirrored): buttresses, HESCO tiers, armour and team band on each side,
// with the fighting walkway and crenellations along the top centre.
registerVehicle({ id:'reinforced', name:'Reinforced wall', nation:'United States', role:'Heavy defensive wall segment', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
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

  wallRun(K.root, -10, 10);
}});
