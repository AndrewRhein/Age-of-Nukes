// Art Deco office tower, standalone RTS copy: the stepped tower fills its 36 x 36 m lot.
// Limestone piers, dark recessed spandrels, wedding-cake setbacks, stepped crown + spire.
// No plaza: only a granite plinth with entrance steps right under the building.
// Lot 36 x 36 m (x,z in -18..18). +X = street front (entrance), +Y up.
registerVehicle({ id:'office-deco-rts', name:'Art Deco tower (standalone)', nation:'United States', role:'Large office building', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const R = K.root;

  // ---------- materials ----------
  const LIME  = paint(0xdcd0b2);           // limestone piers
  const LIME2 = paint(0xcdbf9c);           // string courses, caps
  const LIMED = paint(0xb9a985);           // copings, shadowed trims
  const SPAN  = M(0x3d3a33);               // dark spandrels
  const GLASS = M(0x24343d, {roughness:0.3});
  const BRZ   = M(0x80603a, {roughness:0.5});  // bronze
  const BRZD  = M(0x4e3b26, {roughness:0.6});  // dark bronze mullions
  const GRAN  = M(0x2f2b2a, {roughness:0.45}); // granite plinth
  const GRANL = M(0x45403d, {roughness:0.45}); // lighter granite (steps, joints)
  const STEEL = M(0xbcc0c0, {roughness:0.4});  // crown steel
  const LOUV  = M(0x2a2d2f);
  const ROOF  = M(0x8b8b87);
  const UNIT  = paint(0x9ea3a2);
  const UNITD = M(0x5d6264);
  const YLW   = M(0xd9a91c);
  const LAMP  = mats.lamp, RED = M(0xd02a1a, {emissive:new THREE.Color(0x400000)}), TEAM = mats.team;
  const DARK = mats.dark;

  // plain box by centre
  const B = (w,h,d,mat,x,y,z,p=R) => add(new THREE.BoxGeometry(w,h,d), mat, x,y,z,p);
  // chamfered box by centre
  const C = (w,h,d,mat,x,y,z,p=R,bev=0.05) => add(box(w,h,d,bev), mat, x,y,z,p);
  // box by y-range
  const BY = (w,y0,y1,d,mat,x,z,p=R) => B(w, y1-y0, d, mat, x, (y0+y1)/2, z, p);
  const CY = (rt,rb,y0,y1,mat,x,z,seg=12,p=R) => add(cyl(rt,rb,y1-y0,seg), mat, x,(y0+y1)/2,z,p);

  // run fn on the 4 faces of a w x d block centred at (cx,0): local +x = outward normal, local z along face
  // fi: 0 +X, 1 -X, 2 +Z, 3 -Z.  H = half depth to face, L = half length of face
  function faces(cx, w, d, fn){
    const rots = [0, Math.PI, -Math.PI/2, Math.PI/2];
    for(let fi=0; fi<4; fi++){
      const g = group(cx, 0, 0); g.rotation.y = rots[fi];
      const H = fi<2 ? w/2 : d/2, L = fi<2 ? d/2 : w/2;
      fn(g, H, L, fi);
    }
  }

  const G0 = 0.45; // plinth top

  // ---- footprint ----
  const X0 = -1.25, W0 = 31.5, D0 = 33, Y1 = 32;     // broad base: x -17..14.5, z -16.5..16.5
  const XF = X0 + W0/2, XR = X0 - W0/2;               // front / rear face x

  // ================= PLINTH =================
  const PX0 = XR - 0.6, PX1 = XF + 1.4, PZ = D0/2 + 0.6;
  C(PX1-PX0, G0, 2*PZ, GRAN, (PX0+PX1)/2, G0/2, 0, R, 0.04);          // granite plinth, underside y=0
  // plinth course joints (vertical faces) and top band joints around the building
  for(let z = -PZ + 1.7; z < PZ - 0.5; z += 1.7){
    B(0.04, G0-0.08, 0.05, GRANL, PX1+0.005, G0/2, z);
    B(0.04, G0-0.08, 0.05, GRANL, PX0-0.005, G0/2, z);
  }
  for(let x = PX0 + 1.7; x < PX1 - 0.5; x += 1.7) for(const s of [-1,1]) B(0.05, G0-0.08, 0.04, GRANL, x, G0/2, s*(PZ+0.005));
  for(let x = PX0 + 1.7; x < PX1 - 0.3; x += 1.7) for(const s of [-1,1]) B(0.05, 0.012, 0.6, GRANL, x, G0+0.005, s*(D0/2+0.3));
  for(let z = -PZ + 1.7; z < PZ - 0.3; z += 1.7) B(0.6, 0.012, 0.05, GRANL, XR-0.3, G0+0.005, z);
  // front entrance steps right under the portal
  BY(0.6, 0, 0.3, 10.4, GRANL, PX1+0.3, 0);
  BY(0.6, 0, 0.15, 10.4, GRANL, PX1+0.9, 0);
  for(const z of [-5.0, 5.0]){                                       // stone cheek walls
    BY(1.25, 0, G0+0.25, 0.4, GRAN, PX1+0.6, z);
    B(1.3, 0.08, 0.5, GRANL, PX1+0.6, G0+0.29, z);
  }
  for(const z of [-2.6, 2.6]){                                        // bronze handrails
    CY(0.04, 0.04, 0.15, 1.15, BRZ, PX1+1.0, z, 6);
    CY(0.04, 0.04, G0, G0+1.0, BRZ, PX1-0.15, z, 6);
    const dx = 1.15, dy = 1.15 - (G0+1.0), len = Math.hypot(dx, dy);
    const r = add(cyl(0.045, 0.045, len+0.1, 6), BRZ, PX1+0.425, (G0+1.0+1.15)/2, z);
    r.rotation.z = Math.atan2(-dx, dy);
  }
  // rear service ramps
  for(const z of [-8.57, -4.29]){
    K.extrude([[PX0+0.05,0],[PX0+0.05,G0],[PX0-0.4,0.02],[PX0-0.4,0]], 3.2, GRANL, z, R, 0);
  }

  // ================= TOWER =================
  // generic tier: glass core, corner piers, intermediate piers, spandrels, mullions, setback crown
  function tier(cx, w, d, y0, y1, o={}){
    const dep = o.dep||0.7, cw = o.cw||1.6, pw = o.pw||0.9, fh = o.fh||4;
    const ym = (y0+y1)/2, h = y1-y0;
    B(w-2*dep+0.04, h, d-2*dep+0.04, GLASS, cx, ym, 0);
    for(const sx of [-1,1]) for(const sz of [-1,1]) C(cw, h, cw, LIME, cx+sx*(w/2-cw/2), ym, sz*(d/2-cw/2), R, 0.08);
    const floors = [];
    for(let y = y0 + (o.f0||3.6); y < y1 - 1.4; y += fh) floors.push(y);
    const info = [];
    faces(cx, w, d, (g,H,L,fi) => {
      const n = o.n ? o.n[fi>1?1:0] : Math.max(2, Math.round((2*L-2*cw)/3.1));
      const ow = (2*L-2*cw-(n-1)*pw)/n;
      const pz = k => -L+cw+k*ow+(k-0.5)*pw, oz = k => -L+cw+k*(ow+pw)+ow/2;
      info[fi] = {g,H,L,n,ow,pz,oz};
      const yb = o.pierFrom!=null ? o.pierFrom : y0;
      for(let k=1;k<n;k++){
        const deep = o.fin && (k===Math.floor(n/2) || k===Math.ceil(n/2));
        const x0 = H-dep-0.03, x1 = H + (deep?0.55:0);
        BY(x1-x0, yb, y1, pw, LIME, (x0+x1)/2, pz(k), g);
        if(deep){ BY(0.3, y1-6, y1, pw+0.24, LIME2, x1+0.05, pz(k), g); BY(0.22, y1-8.5, y1-6, pw-0.2, LIME2, x1+0.01, pz(k), g); } // fin head
      }
      for(let k=0;k<n;k++){
        if(o.skip && o.skip(fi,k)) continue;
        BY(0.12, o.mullFrom!=null?o.mullFrom:y0, y1, 0.14, BRZD, H-dep+0.06, oz(k), g);       // mullion
        floors.forEach((y,fiIdx) => {
          const top = fiIdx === floors.length-1;
          B(0.34, 1.3, ow+0.05, top ? BRZ : SPAN, H-dep+0.17, y, oz(k), g);
          if(o.tr !== false && y + fh/2 < y1 - 0.6) B(0.1, 0.1, ow+0.02, BRZD, H-dep+0.07, y + fh/2, oz(k), g);   // window transom
          if(top && o.orn!==false){                                     // deco chevron ornament
            for(const dz of [-ow*0.28, 0, ow*0.28]){
              const m = B(0.08, 0.34, 0.34, LIME2, H-dep+0.36, y, oz(k)+dz, g); m.rotation.x = Math.PI/4;
            }
          }
        });
      }
    });
    if(o.top !== false) setback(cx, w, d, y1, info, o);
    return info;
  }

  // setback crown on top of a tier: cap slab, roof, parapet, stepped fins, corner finials
  function setback(cx, w, d, y1, info, o){
    const cw = o.cw||1.6, pw = o.pw||0.9, dep = o.dep||0.7, ph = o.ph||1.6;
    B(w+0.3, 0.6, d+0.3, LIME2, cx, y1, 0);                         // cap / string course
    B(w-0.6, 0.04, d-0.6, ROOF, cx, y1+0.32, 0);                     // membrane roof
    for(const s of [-1,1]){
      BY(0.35, y1+0.3, y1+0.3+ph, d+0.3, LIME2, cx+s*(w/2+0.15-0.175), 0);
      BY(w+0.3, y1+0.3, y1+0.3+ph, 0.35, LIME2, cx, s*(d/2+0.15-0.175));
      B(0.5, 0.14, d+0.4, LIMED, cx+s*(w/2+0.15-0.175), y1+0.37+ph, 0);   // coping
      B(w+0.4, 0.14, 0.5, LIMED, cx, y1+0.37+ph, s*(d/2+0.15-0.175));
    }
    info.forEach((f,fi) => {
      const {g,H,n,ow,pz,oz} = f;
      for(let k=1;k<n;k++){
        const e = 0.8 + 2.4*(1 - Math.abs(k - n/2)/(n/2));
        const deep = o.fin && (k===Math.floor(n/2) || k===Math.ceil(n/2));
        const x0 = H-dep, x1 = H + (deep ? 0.6 : 0.38), top = y1+0.3+ph+e;
        if(deep) BY(0.3, y1, y1+0.3, pw+0.24, LIME2, H+0.6, pz(k), g);
        BY(x1-x0, y1+0.3, top, pw, LIME, (x0+x1)/2, pz(k), g);
        BY(x1-x0+0.12, top, top+0.22, pw+0.14, LIMED, (x0+x1)/2+0.03, pz(k), g);
        if(e > 2.4) BY(x1-x0-0.2, top+0.22, top+0.9, pw-0.3, LIME, (x0+x1)/2, pz(k), g);
      }
      if(o.team && o.team(fi)){
        for(let k=0;k<n;k++) B(0.06, 0.55, ow-0.2, TEAM, H+0.15+0.02, y1+0.3+ph*0.55, oz(k), g);
      }
    });
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const x = cx+sx*(w/2-cw/2), z = sz*(d/2-cw/2);
      let y = y1+0.3;
      [[cw+0.2,2.6],[cw-0.15,1.3],[cw-0.55,1.0]].forEach(([s,hh]) => { C(s, hh, s, LIME, x, y+hh/2, z, R, 0.06); y += hh; });
      const p = add(cyl(0, (cw-0.7)*0.7, 1.0, 4), LIMED, x, y+0.5, z); p.rotation.y = Math.PI/4;
    }
  }

  // ---- T0 broad base ----
  const svc = (fi,k) => fi===1 && (k===4 || k===5);                 // rear service bays
  const sideDoor = (fi,k) => fi>=2 && k===3;                        // side entrances
  const t0 = tier(X0, W0, D0, G0, Y1, {cw:2.0, pw:1.0, n:[7,7], f0:13.1, fh:4});
  B(W0+0.2, 1.6, D0+0.2, LIME2, X0, 9.8, 0);                        // frieze band
  B(W0+0.36, 0.25, D0+0.36, LIMED, X0, 10.65, 0);                   // frieze cornice
  B(W0+0.3, 0.2, D0+0.3, LIMED, X0, 11.3, 0);                       // second (upper) course
  t0.forEach((f,fi) => {
    const {g,H,n,ow,pz,oz} = f;
    for(let k=1;k<n;k++){
      BY(0.95, G0, 1.5, 1.2, GRAN, H-0.38, pz(k), g);                 // granite pier bases
      BY(0.85, 1.5, 1.62, 1.1, LIMED, H-0.4, pz(k), g);
      if(!(fi===0 && (k===3 || k===4))){                               // bronze sconces on the piers
        B(0.08, 0.5, 0.3, BRZ, H+0.04, 3.4, pz(k), g);
        B(0.3, 0.08, 0.08, BRZ, H+0.2, 3.4, pz(k), g);
        CY(0.12, 0.09, 3.45, 3.85, LAMP, H+0.32, pz(k), 6, g);
        CY(0.03, 0.13, 3.85, 3.95, BRZ, H+0.32, pz(k), 6, g);
      }
      for(const y of [4.6, 7.0]) B(0.06, 0.08, 0.7, LIMED, H+0.03, y, pz(k), g);   // pier reeding
    }
    for(let k=0;k<n;k++){
      const portal = fi===0 && k>=2 && k<=4;
      if(!portal && !svc(fi,k) && !sideDoor(fi,k)){
        BY(0.72, G0, 1.25, ow+0.05, GRAN, H-0.7+0.34, oz(k), g);    // stall riser
        B(0.2, 0.16, ow+0.05, BRZ, H-0.7+0.1, 6.2, oz(k), g);        // transom bar
        B(0.16, 0.12, ow+0.05, BRZ, H-0.7+0.08, 1.31, oz(k), g);     // sill bar
        for(const dz of [-ow/6, ow/6]) BY(0.09, 1.37, 6.12, 0.08, BRZD, H-0.7+0.06, oz(k)+dz, g);   // lobby mullions
        for(const dz of [-ow/4, ow/4]) BY(0.09, 6.28, 7.3, 0.08, BRZD, H-0.7+0.06, oz(k)+dz, g);    // transom lights
      }
      B(0.3, 1.6, ow+0.05, BRZ, H-0.7+0.15, 8.1, oz(k), g);          // bronze panel
      for(const dz of [-ow*0.3, 0, ow*0.3]){                           // panel rosettes
        const m = B(0.07, 0.42, 0.42, BRZD, H-0.7+0.32, 8.1, oz(k)+dz, g); m.rotation.x = Math.PI/4;
      }
      if(fi>=2) B(0.06, 0.7, ow-0.25, TEAM, H+0.1+0.02, 9.8, oz(k), g);  // team frieze band (±Z faces)
      else for(const dz of [-ow*0.25, ow*0.25]){ const m = B(0.06, 0.5, 0.5, LIMED, H+0.13, 9.8, oz(k)+dz, g); m.rotation.x = Math.PI/4; } // frieze lozenges
    }
  });
  for(const sx of [-1,1]) for(const sz of [-1,1]) C(2.25, 1.05, 2.25, GRAN, X0+sx*(W0/2-1.0), G0+0.52, sz*(D0/2-1.0));

  // ---- main entrance portal (+X face) ----
  {
    const f = t0[0], g = f.g, H = f.H;
    // stepped limestone surround
    BY(1.2, G0, 13.5, 0.9, LIME, H+0.6, 3.95, g); BY(1.2, G0, 13.5, 0.9, LIME, H+0.6, -3.95, g);
    BY(1.2, 11.9, 13.5, 8.8, LIME, H+0.6, 0, g);
    BY(1.0, 13.5, 14.3, 6.2, LIME2, H+0.5, 0, g); BY(0.9, 14.3, 15.1, 3.8, LIME2, H+0.45, 0, g); BY(0.8, 15.1, 15.9, 1.6, LIME2, H+0.4, 0, g);
    BY(0.9, G0, 11.9, 0.7, LIME2, H+0.45, 3.15, g); BY(0.9, G0, 11.9, 0.7, LIME2, H+0.45, -3.15, g);
    BY(0.9, 10.9, 11.9, 7.0, LIME2, H+0.45, 0, g);
    BY(0.6, G0, 10.9, 0.6, LIMED, H+0.3, 2.5, g); BY(0.6, G0, 10.9, 0.6, LIMED, H+0.3, -2.5, g);
    BY(0.6, 10.2, 10.9, 5.6, LIMED, H+0.3, 0, g);
    for(const z of [-3.95,3.95]) BY(1.3, G0, 1.4, 1.0, GRAN, H+0.6, z, g);   // granite jamb bases
    for(const z of [-3.95,3.95]) for(const y of [3, 5.5, 8, 10.5]) B(0.08, 0.1, 0.94, LIMED, H+1.22, y, z, g);   // jamb rustication
    // recess: dark bronze back, grille with chevrons
    BY(0.1, G0, 10.2, 4.45, BRZD, H+0.04, 0, g);
    BY(0.14, 4.6, 5.2, 4.45, BRZ, H+0.12, 0, g);                       // door transom
    for(let i=0;i<7;i++) BY(0.1, 5.2, 10.2, 0.1, BRZ, H+0.14, -1.8+i*0.6, g);
    for(const y of [6.6, 8.2, 9.7]) B(0.1, 0.12, 4.45, BRZ, H+0.16, y, 0, g);
    for(let j=0;j<3;j++){                                              // chevrons
      const y = 6.1 + j*1.4;
      for(const s of [-1,1]){ const m = B(0.08, 0.14, 2.3, LIME2, H+0.22, y + 0.3, s*1.0, g); m.rotation.x = s*0.45; }
    }
    // doors: revolving door + two swing doors
    CY(1.0, 1.0, G0, G0+0.12, BRZ, H+0.55, 0, 16, g);
    add(cyl(0.97, 0.97, 3.0, 16), M(0x2f4a58, {roughness:0.2, transparent:true, opacity:0.55}), H+0.55, G0+0.12+1.5, 0, g);
    CY(1.06, 1.06, G0+3.12, G0+3.55, BRZ, H+0.55, 0, 16, g);
    CY(0.06, 0.06, G0+0.12, G0+3.12, BRZD, H+0.55, 0, 8, g);
    for(let i=0;i<4;i++){ const m = BY(0.04, G0+0.15, G0+3.1, 0.9, BRZD, H+0.55, 0, g); m.rotation.y = i*Math.PI/4 + 0.3; }
    for(const s of [-1,1]){
      BY(0.08, G0, 3.0, 1.16, BRZ, H+0.12, s*1.62, g);                 // door frame
      BY(0.1, G0+0.1, 2.9, 0.96, GLASS, H+0.14, s*1.62, g);              // glass leaf
      BY(0.14, 1.1, 2.0, 0.05, BRZ, H+0.22, s*1.25, g);                  // pull handle
      BY(0.1, 3.0, 4.6, 1.16, BRZD, H+0.12, s*1.62, g);                  // transom panel
    }
    // canopy with tie rods, downlights and team fascia
    BY(3.0, 5.35, 5.85, 6.4, BRZ, H+0.3+1.5, 0, g);
    BY(0.08, 5.45, 5.75, 6.0, TEAM, H+3.32, 0, g);
    for(const s of [-1,1]) BY(2.8, 5.45, 5.75, 0.08, TEAM, H+1.8, s*3.22, g);   // fascia wraps the canopy ends
    BY(2.9, 5.85, 5.95, 6.3, BRZD, H+1.8, 0, g);
    for(const s of [-1,1]){
      const x0 = H+3.0, y0 = 5.85, x1 = H+0.9, y1 = 9.5, len = Math.hypot(x1-x0, y1-y0);
      const r = add(cyl(0.05, 0.05, len, 6), BRZD, (x0+x1)/2, (y0+y1)/2, s*3.0, g);
      r.rotation.z = Math.asin((x0-x1)/len);
      B(0.08, 0.3, 0.3, BRZ, H+0.92, 9.5, s*3.0, g);
    }
    for(const x of [1.2, 2.2, 3.0]) for(const z of [-2.2,-0.75,0.75,2.2]) B(0.3, 0.05, 0.3, LAMP, H+x, 5.33, z, g);
    // address plaque
    B(0.06, 0.5, 1.6, BRZ, H+1.23, 12.7, 0, g);
    // lanterns on the piers either side
    for(const s of [-1,1]){
      const z = s*f.pz(2) * -1;
      BY(0.08, 4.25, 5.0, 0.4, BRZ, H+0.04, z, g);
      B(0.85, 0.12, 0.12, BRZ, H+0.42, 4.6, z, g);
      CY(0.05, 0.34, 4.28, 4.55, BRZ, H+0.78, z, 8, g);
      CY(0.24, 0.2, 3.6, 4.3, LAMP, H+0.78, z, 8, g);
      for(let i=0;i<4;i++){ const a = i*Math.PI/2+Math.PI/4; BY(0.04, 3.6, 4.3, 0.04, BRZ, H+0.78+Math.cos(a)*0.22, z+Math.sin(a)*0.22, g); }
      CY(0.1, 0.02, 3.35, 3.6, BRZ, H+0.78, z, 8, g);
    }
    // flagpoles with team banners
    for(const s of [-1,1]){
      const z = s*f.pz(2) * -1, a = 0.61, len = 4.0;
      B(0.12, 0.5, 0.5, BRZ, H+0.06, 11.5, z, g);
      const pole = add(cyl(0.05, 0.06, len, 6), BRZD, H+0.1+Math.cos(a)*len/2, 11.5+Math.sin(a)*len/2, z, g);
      pole.rotation.z = -(Math.PI/2 - a);
      add(new THREE.SphereGeometry(0.1, 6, 5), BRZ, H+0.1+Math.cos(a)*len, 11.5+Math.sin(a)*len, z, g);
      const tn = Math.tan(a);
      K.extrude([[H+1.9,10.7],[H+3.0,10.7],[H+3.0,11.5+2.9*tn-0.02],[H+1.9,11.5+1.8*tn-0.02]], 0.04, TEAM, z, g, 0);
      BY(1.1, 10.55, 10.7, 0.05, BRZD, H+2.45, z, g);
    }
    // granite landing
    BY(1.6, G0-0.1, G0+0.08, 7.6, GRANL, H+0.8, 0, g);
  }

  // ---- side entrances (±Z faces, centre bay) ----
  [2,3].forEach(fi => {
    const f = t0[fi], g = f.g, H = f.H, z = f.oz(3), w = f.ow;
    BY(0.12, G0, 4.2, w+0.05, BRZD, H-0.64, z, g);                     // bronze door surround
    for(const s of [-1,1]){
      BY(0.12, G0+0.05, 3.0, 0.9, GLASS, H-0.56, z+s*0.5, g);           // glass leaves
      BY(0.1, 1.0, 1.9, 0.05, BRZ, H-0.48, z+s*0.15, g);                // pulls
      BY(0.16, G0, 3.1, 0.12, BRZ, H-0.55, z+s*0.98, g);                // frame jambs
    }
    B(0.16, 0.14, 2.1, BRZ, H-0.55, 3.07, z, g);                         // head
    for(let i=0;i<5;i++) B(0.06, 0.9, 0.06, BRZ, H-0.55, 3.65, z-0.8+i*0.4, g);   // transom grille
    // small canopy
    BY(1.6, 4.3, 4.6, w+0.5, BRZ, H+0.1, z, g);
    BY(0.06, 4.35, 4.55, w+0.3, TEAM, H+0.92, z, g);
    for(const x of [0.4, 0.8]) for(const dz of [-0.8, 0.8]) B(0.22, 0.04, 0.22, LAMP, H+x, 4.28, z+dz, g);
    for(const s of [-1,1]){ const r = add(cyl(0.04,0.04,2.0,6), BRZD, H+0.45, 5.4, z+s*(w/2), g); r.rotation.z = 0.45; }
    // stone steps
    BY(0.5, G0-0.05, G0+0.15, w+0.6, GRANL, H+0.25, z, g);
  });

  // ---- rear service bays (-X face) ----
  {
    const f = t0[1], g = f.g, H = f.H;
    for(const k of [4,5]){
      const z = f.oz(k), w = f.ow+0.05;
      BY(0.16, G0, 4.6, w, UNITD, H-0.62, z, g);
      for(let i=0;i<8;i++) B(0.05, 0.06, w, UNIT, H-0.52, G0+0.4+i*0.52, z, g);
      BY(0.55, 4.6, 5.3, w, UNIT, H-0.45, z, g);                         // coil housing
      B(0.3, 0.08, 0.3, LAMP, H-0.2, 5.25, z, g);
      for(const dz of [-w*0.45, w*0.45]) BY(0.18, G0, 1.2, 0.18, YLW, H-0.6, z+dz, g);   // jamb guards
    }
    // steel exit door in bay 1
    const z1 = f.oz(1);
    BY(0.12, G0, 2.6, 1.1, M(0x4f5b52), H-0.62, z1, g);
    B(0.06, 0.06, 0.4, STEEL, H-0.54, 1.5, z1-0.25, g);
    BY(1.1, 2.9, 3.05, 1.6, UNIT, H-0.2, z1, g);
    B(0.18, 0.18, 0.3, LAMP, H-0.6, 3.3, z1, g);
    // fire department connection on a pier
    const zp = f.pz(2);
    CY(0.09, 0.09, 0.9, 1.3, BRZ, H+0.05, zp, 8, g).rotation.z = Math.PI/2;
    for(const dz of [-0.22, 0.22]){ const c = add(cyl(0.07,0.07,0.25,8), BRZ, H+0.28, 1.1, zp+dz, g); c.rotation.z = Math.PI/2; }
    B(0.05, 0.2, 0.6, RED, H+0.02, 1.6, zp, g);
  }

  // ---- upper tiers ----
  const XU = X0 + 1;
  tier(XU, 23, 24, Y1, 90,  {cw:1.8, pw:0.95, fin:true, team:fi=>fi>=2});
  tier(XU, 19, 19.5, 90, 128, {cw:1.7, pw:0.9, fin:true});
  tier(XU, 15, 15, 128, 150, {cw:1.6, pw:0.85});
  tier(XU, 11.5, 11.5, 150, 164, {cw:1.5, pw:0.8, n:[3,3], ph:1.4});

  // ---- rooftop equipment on the setback terraces ----
  function condenser(x, y, z, rot){
    const g = group(x, y, z); g.rotation.y = rot;
    BY(1.5, 0, 0.14, 0.12, UNITD, 0, -0.42, g); BY(1.5, 0, 0.14, 0.12, UNITD, 0, 0.42, g);
    C(1.4, 0.95, 1.0, UNIT, 0, 0.14+0.475, 0, g, 0.04);
    for(const dx of [-0.35, 0.35]){ CY(0.3, 0.3, 1.09, 1.14, UNITD, dx, 0, 10, g); CY(0.05, 0.05, 1.14, 1.2, DARK, dx, 0, 6, g); }
    B(0.02, 0.6, 0.85, UNITD, 0.71, 0.6, 0, g);
  }
  function fan(x, y, z){
    BY(0.8, y, y+0.3, 0.8, UNIT, x, z);
    CY(0.28, 0.32, y+0.3, y+0.7, UNIT, x, z, 10);
    CY(0.5, 0.42, y+0.7, y+0.9, UNITD, x, z, 10);
  }
  function vent(x, y, z){ CY(0.09, 0.09, y, y+0.75, UNITD, x, z, 8); CY(0.17, 0.12, y+0.75, y+0.9, UNITD, x, z, 8); }
  function terrace(y, ox, ow, od, ix, iw, id, skipRear){
    const oi = {x0:ox-ow/2+0.35, x1:ox+ow/2-0.35, z0:-od/2+0.35, z1:od/2-0.35};   // inside parapet
    const ii = {x0:ix-iw/2, x1:ix+iw/2, z0:-id/2, z1:id/2};
    const strips = [
      {a:'x', c:(oi.x0+ii.x0)/2, wd:ii.x0-oi.x0, from:oi.z0+2.2, to:oi.z1-2.2},
      {a:'x', c:(oi.x1+ii.x1)/2, wd:oi.x1-ii.x1, from:oi.z0+2.2, to:oi.z1-2.2},
      {a:'z', c:(oi.z0+ii.z0)/2, wd:ii.z0-oi.z0, from:oi.x0+2.2, to:oi.x1-2.2},
      {a:'z', c:(oi.z1+ii.z1)/2, wd:oi.z1-ii.z1, from:oi.x0+2.2, to:oi.x1-2.2},
    ];
    let t = 0;
    strips.forEach((s,si) => {
      if(s.wd < 0.9 || (skipRear && si===0)) return;
      for(let u = s.from + 0.9; u < s.to - 0.9; u += 3.2){
        const [x,z] = s.a==='x' ? [s.c, u] : [u, s.c];
        const kind = t++ % 3;
        if(kind===0 && s.wd > 1.25) condenser(x, y, z, s.a==='x' ? Math.PI/2 : 0);
        else if(kind===1) fan(x, y, z);
        else { vent(x, y, z-0.25); vent(x+0.3, y, z+0.25); }
      }
    });
  }
  terrace(Y1+0.34, X0, W0, D0, XU, 23, 24, true);
  terrace(90.34, XU, 23, 24, XU, 19, 19.5);
  terrace(128.34, XU, 19, 19.5, XU, 15, 15);
  terrace(150.34, XU, 15, 15, XU, 11.5, 11.5);
  // cooling towers on the deep rear terrace of the base
  const XCT = XR+0.35+1.6;
  for(const z of [-7.5, -2.5, 2.5, 7.5]){
    C(2.4, 1.6, 2.6, UNIT, XCT, Y1+0.34+0.8, z, R, 0.05);
    for(let i=0;i<5;i++) B(0.02, 1.1, 0.36, UNITD, XCT-1.21, Y1+0.34+0.8, z-0.96+i*0.48, R);
    CY(0.85, 0.85, Y1+1.94, Y1+2.3, UNITD, XCT, z, 12);
    CY(0.12, 0.12, Y1+2.3, Y1+2.45, DARK, XCT, z, 6);
  }
  // pipe rack from the cooling towers into the tower wall
  for(const dy of [0.5, 0.9]) B(XU-11.5-XCT-1.2+0.8, 0.22, 0.22, UNITD, (XCT+1.2+XU-11.5+0.7)/2, Y1+0.34+dy, -9.6);
  for(const x of [XCT+1.6, XCT+2.6]) BY(0.12, Y1+0.34, Y1+1.3, 0.3, UNITD, x, -9.6);
  // window-washing davits on the base terrace
  for(const z of [-10, 10]){
    CY(0.12, 0.15, Y1+0.34, Y1+2.6, YLW, XF-0.9, z, 8);
    B(1.4, 0.14, 0.14, YLW, XF-0.4, Y1+2.55, z);
  }

  // ================= CROWN =================
  const YC = 164, S1 = 8;
  // C1: louvred mechanical crown with steel fins and team band
  BY(S1-1.4, YC, YC+10, S1-1.4, LOUV, XU, 0);
  for(const sx of [-1,1]) for(const sz of [-1,1]) BY(1.3, YC, YC+10, 1.3, LIME, XU+sx*(S1/2-0.65), sz*(S1/2-0.65));
  faces(XU, S1, S1, (g,H,L,fi) => {
    for(let i=0;i<7;i++) B(0.08, 0.12, S1-2.6, UNITD, H-0.66, YC+1.4+i*1.2, 0, g);   // louvre slats
    [-2.2,-1.1,0,1.1,2.2].forEach((z,i) => {
      const top = YC+10 + [1.0,2.0,3.3,2.0,1.0][i];
      BY(0.72, YC+0.3, top, 0.24, STEEL, H-0.39, z, g);
      BY(0.8, top, top+0.14, 0.34, STEEL, H-0.39, z, g);
    });
    for(const z of [-1.65,-0.55,0.55,1.65]) B(0.06, 0.9, 0.82, TEAM, H-0.67, YC+6.8, z, g);   // crown team band
    for(const z of [-3.05, 3.05]) B(0.06, 0.9, 0.35, TEAM, H+0.02, YC+6.8, z, g);              // band wraps corner piers
  });
  B(S1+0.3, 0.5, S1+0.3, LIME2, XU, YC+10, 0);
  for(const sx of [-1,1]) for(const sz of [-1,1]){                    // stepped corner buttresses
    const x = XU+sx*(S1/2-0.65), z = sz*(S1/2-0.65);
    let y = YC+10.25;
    [[1.4,2.4],[1.0,1.6],[0.6,1.2]].forEach(([s,hh]) => { C(s, hh, s, LIME, x, y+hh/2, z, R, 0.05); y += hh; });
    const p = add(cyl(0, 0.35, 0.8, 4), LIMED, x, y+0.4, z); p.rotation.y = Math.PI/4;
  }
  // C2 and C3: stepped limestone stages with slit windows
  tier(XU, 5.6, 5.6, YC+10.25, YC+17, {cw:1.0, pw:0.45, dep:0.5, n:[3,3], top:false, f0:2.6, fh:2.6, orn:false, tr:false});
  B(5.9, 0.45, 5.9, LIME2, XU, YC+17.1, 0);
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const x = XU+sx*2.3, z = sz*2.3; let y = YC+17.3;
    [[1.0,1.3],[0.6,1.0]].forEach(([s,hh]) => { C(s, hh, s, LIME, x, y+hh/2, z, R, 0.04); y += hh; });
  }
  tier(XU, 3.8, 3.8, YC+17.3, YC+22, {cw:0.8, pw:0.35, dep:0.4, n:[2,2], top:false, f0:2.2, fh:2.4, orn:false, tr:false});
  B(4.1, 0.4, 4.1, LIME2, XU, YC+22.1, 0);
  for(const sx of [-1,1]) for(const sz of [-1,1]) B(0.22, 0.22, 0.22, RED, XU+sx*1.85, YC+22.41, sz*1.85);   // obstruction lights
  // C4 lantern drum with lit slits
  CY(1.25, 1.35, YC+22.3, YC+25.5, LIME, XU, 0, 8);
  for(let i=0;i<8;i++){
    const a = (i+0.5)*Math.PI/4, r = 1.3*Math.cos(Math.PI/8);
    const m = B(0.32, 2.2, 0.16, LAMP, XU+Math.sin(a)*r, YC+23.9, Math.cos(a)*r); m.rotation.y = a;
  }
  CY(1.45, 1.45, YC+25.5, YC+25.75, LIME2, XU, 0, 8);
  CY(0.55, 1.35, YC+25.75, YC+26.5, STEEL, XU, 0, 8);
  // spire
  CY(0.04, 0.45, YC+26.5, YC+38.5, STEEL, XU, 0, 8);
  [[YC+28, 0.48],[YC+30.5, 0.4],[YC+33, 0.3]].forEach(([y, r]) => CY(r, r, y, y+0.25, STEEL, XU, 0, 8));
  add(new THREE.SphereGeometry(0.2, 8, 6), RED, XU, YC+38.55, 0);
}});
