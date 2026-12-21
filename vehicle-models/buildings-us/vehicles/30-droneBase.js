// Drone facility (US remotely-piloted-aircraft site). Lot 40 m (X) x 30 m (Z). +X = street/gate side.
registerVehicle({ id:'droneBase', name:'Drone facility', nation:'United States', role:'Builds and controls drones', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats} = K;
  const root = K.root;
  const team = mats.team;
  const brassM = mats.brass;
  const PI = Math.PI, V3 = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------- materials ----------
  const gravel   = paint(0x8e897d);
  const asphalt  = paint(0x3c3d3f);
  const concrete = paint(0xb4b0a6);
  const concD    = paint(0x9a968c);
  const lineW    = M(0xe9e7df);
  const lineY    = M(0xd8b23a);
  const galv     = M(0x9aa0a4, {roughness:0.6, metalness:0.2});
  const galvD    = M(0x7c8286, {roughness:0.6, metalness:0.2});
  const link     = M(0xa7adb0, {roughness:0.6, metalness:0.2, side:THREE.DoubleSide});
  const tanS     = paint(0xcdbd96);   // shelter tan
  const tanL     = paint(0xcac2aa);
  const whiteS   = paint(0xe4e2da);
  const milTan   = paint(0xb49d72);
  const milTanD  = paint(0x8f7c58);
  const siding   = paint(0xd6cfbc);
  const trim     = paint(0xf0eee8);
  const skirtG   = paint(0x8b8d8c);
  const roofM    = paint(0xd8d8d2);
  const fabric   = M(0xc9b88f, {side:THREE.DoubleSide});
  const fabricD  = M(0x9c8c66, {side:THREE.DoubleSide});
  const dishW    = paint(0xefeee9);
  const steelP   = paint(0x6f7479);
  const frameG   = paint(0x8d9398);
  const ecuM     = paint(0xbcae88);
  const grille   = M(0x2e3030);
  const wood     = paint(0x9a7a52);
  const orange   = M(0xe0702a);
  const yellow   = M(0xe0b430);
  const blackM   = M(0x1e1e1e);
  const glass    = mats.glass, lamp = mats.lamp, dark = mats.dark, rubber = mats.rubber, steel = mats.steel, red = mats.red;
  const greenery = paint(0x4f6b38), greenD = paint(0x3e5a2e);
  const genGreen = paint(0x5b6440);

  // ---------- helpers ----------
  const G = 0.15; // lot surface (gravel top)
  const bc = (w,h,d,mat,x,y,z,p=root,bev=0.03) => add(box(w,h,d,bev),mat,x,y,z,p);          // centred
  const bb = (w,h,d,mat,x,y0,z,p=root,bev=0.03) => add(box(w,h,d,bev),mat,x,y0+h/2,z,p);    // bottom at y0
  const cy = (r,h,mat,x,y0,z,p=root,seg=10,r2) => add(cyl(r2===undefined?r:r2, r, h, seg),mat,x,y0+h/2,z,p); // r = bottom radius
  const cx = (r,len,mat,x,y,z,p=root,seg=10) => { const m = add(cyl(r,r,len,seg),mat,x,y,z,p); m.rotation.z = PI/2; return m; }; // along X
  const cz = (r,len,mat,x,y,z,p=root,seg=10) => { const m = add(cyl(r,r,len,seg),mat,x,y,z,p); m.rotation.x = PI/2; return m; }; // along Z
  const UP = V3(0,1,0);
  function rod(a,b,r,mat,p=root,seg=6){
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // a thin flat bar between two points (box), for braces/rails with a square look
  function bar(a,b,t,mat,p=root){
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(t,L,t), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // chain-link diamond mesh as one thin lattice panel in the local XY plane (w along X, h along Y)
  const linkCache = {};
  function linkGeo(w,h){
    const key = w.toFixed(2)+'x'+h.toFixed(2);
    if(linkCache[key]) return linkCache[key];
    const sp = 0.3, t = 0.028, pos = [];
    const strip = (x1,y1,x2,y2) => {
      const dx = x2-x1, dy = y2-y1, L = Math.hypot(dx,dy); if(L < 0.02) return;
      const nx = -dy/L*t/2, ny = dx/L*t/2;
      pos.push(x1+nx,y1+ny,0, x2+nx,y2+ny,0, x2-nx,y2-ny,0,  x1+nx,y1+ny,0, x2-nx,y2-ny,0, x1-nx,y1-ny,0);
    };
    for(const s of [1,-1]) for(let c = -(w+h); c <= w+h; c += sp){
      const pts = [];
      for(const x of [-w/2, w/2]){ const y = s*x + c; if(y >= -h/2 && y <= h/2) pts.push([x,y]); }
      for(const y of [-h/2, h/2]){ const x = (y-c)/s; if(x > -w/2 && x < w/2) pts.push([x,y]); }
      if(pts.length >= 2) strip(pts[0][0],pts[0][1],pts[1][0],pts[1][1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return (linkCache[key] = g);
  }
  // wheel: tyre + hub, axis along Z, centre given
  function wheel(x,y,z,r,w,p=root,hubMat=steel){
    const t = cz(r, w, rubber, x, y, z, p, 14);
    const h = cz(r*0.55, w+0.04, hubMat, x, y, z, p, 10);
    return [t,h];
  }

  // =====================================================================
  // LOT
  // =====================================================================
  bb(40, G, 30, gravel, 0, 0, 0, root, 0.02);
  const AS = 0.035, GA = G + AS; // asphalt top
  // asphalt: front apron + centre lane (one plan outline)
  plate([[10,-8.2],[19.6,-8.2],[19.6,7.6],[10,7.6],[10,2.9],[-8.4,2.9],[-8.4,-1.0],[10,-1.0]], G, GA, asphalt, root, 0.01);
  // paved strip segment (left side)
  plate([[-19.2,-14.1],[11.6,-14.1],[11.6,-9.4],[-19.2,-9.4]], G, GA, asphalt, root, 0.01);
  // concrete kerb around the strip
  bb(30.9, 0.1, 0.18, concrete, -3.8, G, -9.32);
  bb(0.18, 0.1, 4.85, concrete, 11.69, G, -11.75);

  // ---------- strip markings ----------
  const LM = GA + 0.004;
  for(let x = -15.5; x < 10.5; x += 3.0) bb(1.6, 0.006, 0.22, lineW, x, GA, -11.75, root, 0);    // centreline dashes
  bb(30.4, 0.006, 0.14, lineW, -3.8, GA, -13.85, root, 0);                                        // edge lines
  bb(30.4, 0.006, 0.14, lineW, -3.8, GA, -9.65, root, 0);
  for(let i = 0; i < 6; i++){ const z = -13.4 + i*0.66 + (i>2?0.24:0); bb(2.2, 0.006, 0.36, lineW, -17.6, GA, z, root, 0); bb(2.2, 0.006, 0.36, lineW, 10.0, GA, z, root, 0); } // piano keys
  bb(0.25, 0.006, 4.2, lineW, -18.95, GA, -11.75, root, 0);  // threshold bars
  bb(0.25, 0.006, 4.2, lineW, 11.35, GA, -11.75, root, 0);
  // aiming blocks
  bb(2.6, 0.006, 0.5, lineW, -13.5, GA, -12.9, root, 0); bb(2.6, 0.006, 0.5, lineW, -13.5, GA, -10.6, root, 0);
  bb(2.6, 0.006, 0.5, lineW, 6.0, GA, -12.9, root, 0);  bb(2.6, 0.006, 0.5, lineW, 6.0, GA, -10.6, root, 0);
  // edge lights (yellow-lens stake lights) along both edges of the strip
  for(let x = -18.5; x <= 11.5; x += 3.0) for(const z of [-14.25, -9.25]){
    if(z > -9.3){ cy(0.05, 0.12, concD, x, G, z, root, 8); }
    else cy(0.05, 0.12, concD, x, G, z, root, 8);
    cy(0.018, 0.28, steel, x, G+0.12, z, root, 6);
    cy(0.06, 0.1, x < -18 || x > 11 ? M(0x2fa84f) : yellow, x, G+0.4, z, root, 8, 0.045);
  }

  // ---------- apron markings ----------
  // parking stalls in front of the admin building (lines along Z)
  for(const x of [10.5, 13.2, 15.9]) bb(0.12, 0.006, 4.8, lineW, x, GA, 5.1, root, 0);
  bb(5.5, 0.006, 0.12, lineW, 13.2, GA, 2.75, root, 0);
  // stop bar + arrows inside gate
  bb(0.35, 0.006, 5.6, lineW, 17.2, GA, 0, root, 0);
  for(const z of [-1.6, 1.6]){ bb(1.4, 0.006, 0.16, lineW, 15.4, GA, z, root, 0); const h = bb(0.6, 0.006, 0.6, lineW, 14.6, GA, z, root, 0); h.rotation.y = PI/4; }
  // centre lane yellow edge lines
  bb(18.2, 0.006, 0.12, lineY, 0.7, GA, -0.85, root, 0);
  bb(18.2, 0.006, 0.12, lineY, 0.7, GA, 2.75, root, 0);
  // hatched no-park box in front of the comms mast
  for(let i = 0; i < 5; i++){ const s = bb(1.9, 0.006, 0.14, lineY, 13.6 + i*0.9, GA, -7.4, root, 0); s.rotation.y = PI/4; }

  // =====================================================================
  // PERIMETER FENCE (chain-link, 2.3 m posts, 3-strand barbed outriggers)
  // =====================================================================
  const FH = 2.15, FX = 19.6, FZ = 14.6;
  function fenceRun(x1,z1,x2,z2, ox, oz){
    const L = Math.hypot(x2-x1, z2-z1), n = Math.max(1, Math.ceil(L/2.5)), dx = (x2-x1)/L, dz = (z2-z1)/L;
    const ang = Math.atan2(-dz, dx), seg = L/n;
    const P = i => [x1 + dx*seg*i, z1 + dz*seg*i];
    const arm = (px,pz,f) => [px + ox*0.36*f, G + 2.22 + 0.34*f, pz + oz*0.36*f];
    for(let i = 0; i <= n; i++){
      const [px,pz] = P(i), end = (i===0 || i===n);
      cy(end?0.06:0.042, 2.25, galv, px, G, pz, root, 8);
      cy(end?0.075:0.055, 0.06, galvD, px, G+2.25, pz, root, 8);
      rod([px, G+2.2, pz], arm(px,pz,1), 0.022, galvD);
      if(end) cy(0.16, 0.08, concD, px, G, pz, root, 8); // footing collar
    }
    for(let i = 0; i < n; i++){
      const [ax,az] = P(i), [bx,bz] = P(i+1), mx = (ax+bx)/2, mz = (az+bz)/2;
      const pnl = add(linkGeo(seg - 0.09, FH - 0.08), link, mx, G + 0.06 + (FH-0.08)/2, mz);
      pnl.rotation.y = ang;
      rod([ax, G+FH, az], [bx, G+FH, bz], 0.026, galv);       // top rail
      rod([ax, G+0.08, az], [bx, G+0.08, bz], 0.012, galvD);  // tension wire
      for(const f of [0.36, 0.68, 1.0]) rod(arm(ax,az,f), arm(bx,bz,f), 0.01, galvD, root, 4); // barbed strands
    }
  }
  fenceRun(-FX,-FZ,  FX,-FZ, 0,-1);     // left side
  fenceRun(-FX, FZ,  FX, FZ, 0, 1);     // right side
  fenceRun(-FX,-FZ, -FX, FZ, -1, 0);    // back
  fenceRun( FX,-FZ,  FX,-3.1, 1, 0);    // front, left of gate
  fenceRun( FX, 3.1, FX, FZ, 1, 0);     // front, right of gate
  // gate posts (heavier)
  for(const z of [-3.1, 3.1]){ cy(0.22, 0.1, concD, FX, G, z, root, 10); cy(0.085, 2.45, galv, FX, G, z, root, 10); cy(0.1, 0.07, galvD, FX, G+2.45, z, root, 10); }
  // sliding gate, rolled open behind the right-hand fence
  {
    const gx = FX - 0.32, z0 = 3.3, z1 = 9.5, h0 = G + 0.2, h1 = G + 2.0;
    rod([gx,h0,z0],[gx,h0,z1],0.04,galv); rod([gx,h1,z0],[gx,h1,z1],0.04,galv);
    rod([gx,h0,z0],[gx,h1,z0],0.04,galv); rod([gx,h0,z1],[gx,h1,z1],0.04,galv);
    rod([gx,(h0+h1)/2,z0],[gx,(h0+h1)/2,z1],0.025,galv);
    rod([gx,h0,z0+0.1],[gx,h1,z1-0.1],0.02,galvD);
    const gp = add(linkGeo(z1-z0-0.1, h1-h0-0.08), link, gx, (h0+h1)/2, (z0+z1)/2); gp.rotation.y = PI/2;
    for(const z of [z0+0.5, z1-0.5]){ cz(0.11, 0.08, dark, gx, G+0.11, z, root, 10); bb(0.08,0.1,0.2,galvD,gx,G+0.12,z); }
    bb(0.12, 0.04, 6.6, steel, gx, G, (z0+z1)/2);   // track
    // guide rollers on a post
    cy(0.06, 2.2, galv, gx-0.2, G, z1+0.25, root, 8); bb(0.16,0.14,0.14,galvD,gx-0.1,G+1.9,z1+0.2);
    // warning sign on the gate
    bb(0.03, 0.45, 0.6, M(0xf2f0e6), gx+0.04, G+1.2, 5.0);
    bb(0.035, 0.12, 0.6, team, gx+0.045, G+1.28, 5.0);
  }

  // =====================================================================
  // GROUND CONTROL STATIONS (row of four shelters on skids)
  // =====================================================================
  function gcs(x, z, colour, n){
    const S = group(x, G, z); S.rotation.y = -PI/2;   // local +X -> world +Z (door faces centre lane)
    const L = 6, W = 2.5, y0 = 0.35, H = 2.45, yt = y0 + H;
    for(const zz of [-0.95, 0.95]){ bb(L+0.3, y0, 0.2, steel, 0, 0, zz, S); bb(0.16,0.12,0.12,steel, L/2+0.2, 0.1, zz, S); bb(0.16,0.12,0.12,steel, -L/2-0.2, 0.1, zz, S); }
    for(const xx of [-2.2, 0, 2.2]) bb(0.2, 0.1, 2.0, steel, xx, 0, 0, S);   // cribbing
    bb(L, H, W, colour, 0, y0, 0, S, 0.05);
    bb(L+0.08, 0.08, W+0.08, tanL, 0, yt, 0, S, 0.02);
    for(const xx of [-L/2+0.05, L/2-0.05]) for(const zz of [-W/2+0.05, W/2-0.05]){
      bb(0.2,0.2,0.2,steel,xx,y0-0.02,zz,S,0.02); bb(0.2,0.2,0.2,steel,xx,yt-0.15,zz,S,0.02);
    }
    for(const s of [-1,1]){
      for(const xx of [-1.5, 0, 1.5]) bb(0.08, H-0.2, 0.04, tanL, xx, y0+0.1, s*(W/2+0.01), S, 0.01);
      for(const [a,b2] of [[-2.85,-1.6],[-1.4,-0.1],[0.1,1.4],[1.6,2.85]]) bb(b2-a, 0.26, 0.03, team, (a+b2)/2, yt-0.5, s*(W/2+0.015), S, 0.01);
      for(const xx of [-2.4, 2.4]) bb(0.9, 0.06, 0.04, tanL, xx, y0+0.25, s*(W/2+0.01), S, 0.01); // kick strip
    }
    // door end (+X)
    const ex = L/2;
    bb(0.03, 2.12, 1.06, steelP, ex+0.01, y0+0.06, 0.4, S, 0.01);
    bb(0.05, 2.0, 0.92, colour, ex+0.03, y0+0.1, 0.4, S, 0.01);
    bb(0.06, 0.05, 0.16, dark, ex+0.06, y0+1.05, 0.72, S, 0.01);
    bb(0.08, 0.2, 0.24, dark, ex+0.05, y0+2.12, 0.4, S, 0.01);
    bb(0.04, 0.06, 0.18, lamp, ex+0.09, y0+2.13, 0.4, S, 0.01);
    bb(0.6, 0.05, 1.3, steelP, ex+0.3, y0+2.22, 0.4, S, 0.01);                  // canopy
    for(const zz of [-0.2, 1.0]) bar([ex+0.01, y0+1.9, zz],[ex+0.55, y0+2.22, zz],0.04,steelP,S);
    // stairs
    for(let i = 0; i < 3; i++) bb(0.3, 0.05, 1.0, galvD, ex+0.25+(2-i)*0.27, 0.07+i*0.15, 0.4, S, 0.01);
    for(const zz of [-0.12, 0.92]) bar([ex+0.05, y0+0.08, zz],[ex+0.95, 0.0, zz],0.05,galvD,S);
    rod([ex+0.88, 0, 0.95],[ex+0.88, 1.0, 0.95],0.025,galv,S); rod([ex+0.12, y0, 0.95],[ex+0.12, y0+1.0, 0.95],0.025,galv,S);
    rod([ex+0.88, 1.0, 0.95],[ex+0.12, y0+1.0, 0.95],0.025,galv,S);
    // fire extinguisher by the door
    bb(0.06, 0.12, 0.12, dark, ex+0.03, y0+0.9, -0.55, S, 0.01);
    cy(0.07, 0.42, red, ex+0.11, y0+0.7, -0.55, S, 8);
    // stencil/data plate
    bb(0.02, 0.22, 0.4, trim, ex+0.01, y0+1.5, -0.55, S, 0.005);
    // AC units on the far end (-X)
    for(const zz of [-0.6, 0.6]){
      const ax = -L/2 - 0.3;
      bb(0.6, 1.1, 0.9, ecuM, ax, y0+0.75, zz, S, 0.04);
      bb(0.03, 0.75, 0.72, grille, ax-0.31, y0+0.85, zz, S, 0.01);
      for(let k = 0; k < 3; k++) bb(0.05, 0.04, 0.74, ecuM, ax-0.33, y0+0.95+k*0.22, zz, S, 0.01);
      bb(0.66, 0.06, 0.96, tanL, ax, y0+1.85, zz, S, 0.02);
      bar([ax-0.25, y0+0.76, zz-0.35],[-L/2, 0.15, zz-0.35],0.05,steel,S);
      bar([ax-0.25, y0+0.76, zz+0.35],[-L/2, 0.15, zz+0.35],0.05,steel,S);
      rod([ax+0.1, y0+0.75, zz],[ax+0.1, 0, zz+0.2],0.02,dark,S);   // condensate line
    }
    // cable entry panel + cables down to grade (side facing -Z local)
    bb(0.7, 0.5, 0.08, steelP, -1.9, y0+0.35, -W/2-0.04, S, 0.01);
    for(const k of [-0.2, 0, 0.2]){ cy(0.035, 0.12, dark, -1.9+k, y0+0.23, -W/2-0.06, S, 6); rod([-1.9+k, y0+0.25, -W/2-0.06],[-1.9+k*1.5, 0, -W/2-0.5],0.03,blackM,S); }
    // louvred vents (+Z side)
    for(const xx of [-0.75, 0.75]){ bb(0.55, 0.38, 0.04, tanL, xx, y0+1.6, W/2+0.02, S, 0.01); for(let k=0;k<3;k++) bb(0.5, 0.04, 0.03, grille, xx, y0+1.65+k*0.1, W/2+0.045, S, 0); }
    // roof gear
    bb(0.3, 0.12, 0.3, steelP, -2.2, yt+0.08, -0.8, S, 0.01);
    cy(0.04, 1.8, galv, -2.2, yt+0.2, -0.8, S, 6);
    cy(0.012, 1.0, dark, -2.2, yt+2.0, -0.8, S, 4);
    for(const zz of [-0.7, 0.7]){ bb(0.12,0.08,0.12,dark,1.9,yt+0.08,zz,S,0.01); cy(0.012, 1.3, dark, 1.9, yt+0.16, zz, S, 4); }
    cy(0.1, 0.06, trim, 0.6, yt+0.08, 0.8, S, 10);
    bb(0.8, 0.1, 0.8, tanL, -0.3, yt+0.08, 0, S, 0.02);
    for(const xx of [-L/2+0.25, L/2-0.25]) for(const zz of [-W/2+0.25, W/2-0.25]){ const e = add(new THREE.TorusGeometry(0.06, 0.018, 4, 8), steel, xx, yt+0.13, zz, S); e.rotation.y = PI/2; }
    // shelter number board
    bb(0.03, 0.3, 0.3, trim, ex+0.01, y0+2.25, -0.55, S, 0.005);
    bb(0.035, 0.08, 0.18, team, ex+0.02, y0+2.3, -0.55, S, 0.005);
    // door hinges, kick plate, ground rod, side placard, extra whip
    for(const k of [0.3, 1.05, 1.8]) bb(0.06, 0.12, 0.05, steelP, ex+0.04, y0+0.1+k, -0.05, S, 0.005);
    bb(0.06, 0.2, 0.86, steelP, ex+0.06, y0+0.12, 0.4, S, 0.005);
    cy(0.015, 0.35, brassM, -L/2+0.4, 0, -W/2-0.35, S, 4); rod([-L/2+0.4, 0.3, -W/2-0.35],[-L/2+0.4, y0+0.1, -W/2-0.01], 0.01, M(0x2f8a3a), S, 4);
    bb(0.5, 0.35, 0.02, trim, 1.2, y0+1.6, -W/2-0.015, S, 0.005); bb(0.5, 0.08, 0.025, red, 1.2, y0+1.72, -W/2-0.02, S, 0.003);
    bb(0.14, 0.08, 0.14, dark, 2.6, yt+0.08, 0, S, 0.01); cy(0.04, 0.25, M(0xe6e5df), 2.6, yt+0.16, 0, S, 8);
    return S;
  }
  const gcsX = [-3.6, 0, 3.6, 7.2];
  gcsX.forEach((x,i) => gcs(x, -4.55, i%2 ? whiteS : tanS, i));
  // overhead cable tray along the back of the row, on posts
  for(let i = 0; i < 6; i++){ const x = -5.4 + i*2.86; cy(0.04, 1.2, galv, x, G, -8.75, root, 6); bb(0.5, 0.04, 0.06, galvD, x, G+1.2, -8.75); }
  bb(14.6, 0.06, 0.4, galvD, -5.4+7.15, G+1.24, -8.75, root, 0.01);
  for(const s of [-1,1]) bb(14.6, 0.08, 0.02, galvD, -5.4+7.15, G+1.3, -8.75+s*0.2, root, 0);
  bb(14.4, 0.06, 0.3, blackM, -5.4+7.15, G+1.3, -8.75, root, 0.01);

  // =====================================================================
  // SATELLITE UPLINK: two large dishes, radome, modem shelter
  // =====================================================================
  function slab(a,b,w,t,mat,p=root){   // flat panel between two points: w along local X, thickness t
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(w,L,t), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, p);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  function dish(x, z, R, az, elDeg){
    bb(R*1.5+0.7, 0.22, R*1.5+0.7, concrete, x, G, z, root, 0.04);
    const yb = G + 0.22;
    const D = group(x, yb, z); D.rotation.y = az;
    cy(0.62, 0.08, steelP, 0, 0, 0, D, 12);
    for(let k = 0; k < 8; k++){ const a = k/8*PI*2; cy(0.04, 0.12, steel, Math.cos(a)*0.52, 0.06, Math.sin(a)*0.52, D, 6); }
    cy(0.4, 1.6, dishW, 0, 0.08, 0, D, 14, 0.32);
    bb(1.1, 0.62, 0.95, dishW, 0, 1.66, 0, D, 0.05);
    bb(0.3, 0.3, 0.04, steelP, 0.3, 1.8, 0.49, D, 0.01);  // access panel
    for(const s of [-1,1]){ bb(0.32, 1.1, 0.14, dishW, 0, 2.26, s*0.55, D, 0.03); cz(0.16, 0.06, steelP, 0, 3.05, s*0.64, D, 12); }
    const pivot = 3.05;
    cz(0.09, 1.3, steel, 0, pivot, 0, D, 10);
    // ladder up the pedestal
    for(const s of [-0.18, 0.18]) rod([-0.42, 0.08, s],[-0.38, 1.66, s],0.02,galv,D);
    for(let k = 0; k < 6; k++) rod([-0.42+k*0.007, 0.3+k*0.25, -0.18],[-0.42+k*0.007, 0.3+k*0.25, 0.18],0.015,galv,D);
    // elevation jack
    rod([0.45, 1.98, 0],[0.75, 2.9, 0],0.07,steelP,D); rod([0.66, 2.62, 0],[0.95, 3.4, 0],0.045,steel,D);
    // reflector
    const E = group(0, pivot, 0, D); E.rotation.z = -(PI/2 - elDeg*PI/180);
    const f = 0.8*R, y0 = 0.42, pts = [];
    for(let i = 0; i <= 10; i++){ const r = 0.001 + R*i/10; pts.push(new THREE.Vector2(r, y0 + r*r/(4*f))); }
    for(let i = 10; i >= 0; i--){ const r = 0.001 + R*i/10; pts.push(new THREE.Vector2(r, y0 - 0.07 + r*r/(4*f) - (i===10?0:0.03))); }
    add(new THREE.LatheGeometry(pts.reverse(), 28), dishW, 0, 0, 0, E);
    const rimY = y0 + R*R/(4*f);
    const rim = add(new THREE.TorusGeometry(R, 0.05, 5, 28), dishW, 0, rimY - 0.02, 0, E); rim.rotation.x = PI/2;
    cy(0.32, 0.5, steelP, 0, -0.1, 0, E, 12);           // hub
    bb(0.9, 0.18, 0.5, steelP, 0, -0.05, 0, E, 0.02);    // hub to axle saddle
    for(let k = 0; k < 8; k++){ const a = k/8*PI*2, rr = [0.3, R*0.5, R*0.92], yy = r => y0 - 0.16 + r*r/(4*f);
      for(let j = 0; j < 2; j++) bar([Math.cos(a)*rr[j], yy(rr[j]), Math.sin(a)*rr[j]],[Math.cos(a)*rr[j+1], yy(rr[j+1]), Math.sin(a)*rr[j+1]],0.07,steelP,E); }
    const hoop = add(new THREE.TorusGeometry(R*0.5, 0.03, 4, 24), steelP, 0, y0 - 0.16 + R*R*0.25/(4*f), 0, E); hoop.rotation.x = PI/2;
    // quadripod feed support + feed horn
    const fy = y0 + f;
    for(let k = 0; k < 4; k++){ const a = PI/4 + k*PI/2; rod([Math.cos(a)*R*0.9, rimY-0.02, Math.sin(a)*R*0.9],[Math.cos(a)*0.12, fy-0.05, Math.sin(a)*0.12],0.03,dishW,E); }
    cy(0.16, 0.42, steelP, 0, fy-0.3, 0, E, 10, 0.12);
    cy(0.2, 0.06, dishW, 0, fy+0.1, 0, E, 12);
    bb(0.16, 0.14, 0.2, dark, 0.18, fy-0.2, 0, E, 0.01);
    // counterweight arm
    bar([0, -0.1, 0],[-0.2, -0.9, 0],0.1,steelP,E); bb(0.35,0.3,0.5,steel,-0.22,-1.15,0,E,0.03);
    // electronics cabinet and conduit on the pad
    bb(0.5, 1.2, 0.7, whiteS, R*0.62, 0, R*0.55, D, 0.03);
    bb(0.04, 0.9, 0.55, steelP, R*0.62+0.26, 0.15, R*0.55, D, 0.01);
    rod([0.3, 0.3, 0.2],[R*0.62-0.2, 0.3, R*0.55-0.2],0.04,blackM,D);
    return D;
  }
  dish(-16.1, -4.1, 1.95, -0.7, 34);
  dish(-10.9, -4.1, 1.95, -0.7, 34);
  // radome on its plinth
  {
    const x = -17.6, z = 0.4;
    bb(3.0, 0.2, 3.0, concrete, x, G, z, root, 0.03);
    cy(1.05, 1.3, whiteS, x, G+0.2, z, root, 16);
    bb(0.05, 0.95, 0.6, steelP, x+1.03, G+0.3, z, root, 0.01);
    bb(0.06, 0.05, 0.1, dark, x+1.07, G+0.75, z+0.2, root, 0.01);
    cy(1.15, 0.12, steelP, x, G+1.5, z, root, 16);
    const rd = add(new THREE.IcosahedronGeometry(1.35, 1), dishW, x, G+2.55, z); rd.scale.y = 0.95;
    cy(0.03, 0.6, dark, x, G+3.78, z, root, 6);
    cy(0.06, 0.08, red, x, G+4.38, z, root, 8);
    for(let k = 0; k < 4; k++){ const a = k*PI/2 + PI/4; rod([x+Math.cos(a)*1.0, G+1.5, z+Math.sin(a)*1.0],[x+Math.cos(a)*1.25, G+0.2, z+Math.sin(a)*1.25],0.03,steelP); }
  }
  // modem/baseband shelter between the dishes and the GCS row
  {
    const x = -13.4, z = 0.5;
    for(const zz of [-0.8, 0.8]) bb(3.0, 0.25, 0.16, steel, x, G, z+zz);
    bb(2.8, 2.3, 2.2, tanS, x, G+0.25, z, root, 0.05);
    bb(2.88, 0.07, 2.28, tanL, x, G+2.55, z, root, 0.02);
    bb(0.04, 1.95, 0.85, tanL, x+1.42, G+0.35, z-0.3, root, 0.01);
    bb(0.05, 0.05, 0.14, dark, x+1.45, G+1.3, z-0.6, root, 0.01);
    for(let k = 0; k < 3; k++) bb(0.26, 0.05, 0.9, galvD, x+1.6+(2-k)*0.24, G+0.02+k*0.09, z-0.3, root, 0.01);
    bb(0.55, 1.0, 0.85, ecuM, x-1.68, G+0.7, z, root, 0.04);
    bb(0.03, 0.7, 0.7, grille, x-1.96, G+0.8, z, root, 0.01);
    for(let k = 0; k < 2; k++) bb(0.04, 0.04, 0.72, ecuM, x-1.98, G+0.95+k*0.25, z, root, 0.01);
    bb(0.6, 0.05, 0.9, tanL, x-1.68, G+1.7, z, root, 0.02);
    for(const s of [-1,1]) for(const [a,b2] of [[-1.3,-0.05],[0.05,1.3]]) bb(b2-a, 0.24, 0.03, team, x+(a+b2)/2, G+1.95, z+s*1.115, root, 0.01);
    cy(0.03, 1.4, galv, x+0.8, G+2.62, z+0.7, root, 6); cy(0.08, 0.1, dark, x+0.8, G+4.0, z+0.7, root, 8);
    // waveguide/cable bridge from the dishes
    for(const px of [-15.0, -12.2]){ cy(0.04, 1.0, galv, px, G, -1.9, root, 6); }
    bb(3.4, 0.05, 0.3, galvD, -13.6, G+1.0, -1.9, root, 0.01);
    bb(3.3, 0.06, 0.2, blackM, -13.6, G+1.05, -1.9, root, 0.01);
    rod([-12.0, G+1.08, -1.9],[-12.6, G+1.2, -0.62],0.04,blackM);
    rod([-15.0, G+1.05, -1.9],[-15.3, G+0.36, -2.9],0.04,blackM);
    rod([-12.2, G+1.05, -1.9],[-11.4, G+0.36, -2.9],0.04,blackM);
  }

  // =====================================================================
  // SUNSHADE HANGAR (open steel frame, fabric roof) with launch rail + small drone
  // =====================================================================
  const HX = [-18.6, -15.6, -12.6, -9.6], HZ0 = 4.2, HZ1 = 13.0, HE = G+4.0, HR = G+5.4, HZm = (HZ0+HZ1)/2;
  {
    for(const x of HX){
      for(const z of [HZ0, HZ1]){
        cy(0.22, 0.12, concD, x, G, z, root, 10);
        bb(0.42, 0.03, 0.42, steelP, x, G+0.12, z, root, 0.01);
        bb(0.2, HE-G-0.12, 0.2, frameG, x, G+0.12, z, root, 0.02);
        const zi = z === HZ0 ? z+0.95 : z-0.95;
        bar([x, HE-0.8, z],[x, HE+ (Math.abs(zi-z)/4.4)*1.4 - 0.05, zi], 0.09, frameG);   // knee brace
      }
      bar([x, HE, HZ0],[x, HR, HZm], 0.2, frameG);
      bar([x, HE, HZ1],[x, HR, HZm], 0.2, frameG);
      bc(0.22, 0.12, 0.3, steelP, x, HR, HZm, root, 0.02);
    }
    const LX = HX[3]-HX[0], MX = (HX[0]+HX[3])/2;
    bc(LX+0.3, 0.2, 0.18, frameG, MX, HE+0.06, HZ0, root, 0.02);
    bc(LX+0.3, 0.2, 0.18, frameG, MX, HE+0.06, HZ1, root, 0.02);
    bc(LX+0.3, 0.16, 0.16, frameG, MX, HR+0.02, HZm, root, 0.02);
    const slope = Math.atan2(HR-HE, HZm-HZ0), sl = Math.hypot(HR-HE, HZm-HZ0);
    for(const f of [0.33, 0.66]) for(const s of [-1,1]){
      const z = s<0 ? HZ0 + (HZm-HZ0)*f : HZ1 - (HZ1-HZm)*f, y = HE + (HR-HE)*f + 0.12;
      bc(LX+0.3, 0.1, 0.1, galvD, MX, y, z, root, 0.01);
    }
    // side bracing in the end bays
    for(const z of [HZ0, HZ1]) for(const [a,b2] of [[0,1],[2,3]]){
      rod([HX[a], G+0.4, z],[HX[b2], HE-0.15, z],0.025,galvD); rod([HX[b2], G+0.4, z],[HX[a], HE-0.15, z],0.025,galvD);
    }
    // fabric roof panels (one per bay per slope) + team valance
    const ov = 0.45, pl = sl + ov;
    for(let i = 0; i < 3; i++){
      const bx = (HX[i]+HX[i+1])/2;
      for(const s of [-1,1]){
        const zc = s<0 ? HZm - Math.cos(slope)*pl/2 : HZm + Math.cos(slope)*pl/2;
        const yc = HR + 0.2 - Math.sin(slope)*pl/2;
        const p = bc(3.02, 0.05, pl, i===1?fabric:fabric, bx, yc, zc, root, 0.01); p.rotation.x = s<0 ? -slope : slope;
        // edge rope seam over each frame
        const ez = s<0 ? HZm - Math.cos(slope)*pl : HZm + Math.cos(slope)*pl, ey = HR + 0.2 - Math.sin(slope)*pl;
        bb(2.95, 0.45, 0.04, team, bx, ey-0.45, ez + s*0.02, root, 0.01);   // valance band
        bb(2.95, 0.06, 0.06, fabricD, bx, ey-0.48, ez + s*0.02, root, 0.01);
      }
    }
    for(const x of HX) for(const s of [-1,1]){ // seams over frames
      const zc = s<0 ? HZm - Math.cos(slope)*pl/2 : HZm + Math.cos(slope)*pl/2, yc = HR + 0.235 - Math.sin(slope)*pl/2;
      const sm = bc(0.12, 0.04, pl, fabricD, x, yc, zc, root, 0.01); sm.rotation.x = s<0 ? -slope : slope;
    }
    bc(LX+0.3, 0.1, 0.3, fabricD, MX, HR+0.26, HZm, root, 0.02);  // ridge cap
    // back gable fabric
    const gs = new THREE.Shape([new THREE.Vector2(HZ0,HE+0.1), new THREE.Vector2(HZ1,HE+0.1), new THREE.Vector2(HZm,HR+0.15)]);
    const gm = add(new THREE.ShapeGeometry(gs), fabric, HX[0]-0.12, 0, 0); gm.rotation.y = -PI/2;
  }
  // drone on its launch rail (pneumatic launcher trailer) under the shade
  function tacDrone(p, s=1){
    // fuselage, high wing, twin booms, inverted-V tail, pusher prop, sensor ball (local +X forward)
    bc(1.3*s, 0.26*s, 0.26*s, whiteS, 0, 0, 0, p, 0.06*s);
    const n = add(cyl(0.05*s, 0.14*s, 0.4*s, 10), whiteS, 0.85*s, 0, 0, p); n.rotation.z = -PI/2;
    bc(0.4*s, 0.05*s, 3.0*s, trim, 0.1*s, 0.16*s, 0, p, 0.02*s);
    for(const z of [-1,1]){ bc(0.3*s, 0.12*s, 0.02*s, whiteS, 0.08*s, 0.2*s, z*1.5*s, p, 0.005);
      rod([0.05*s, 0.15*s, z*0.55*s],[-1.25*s, 0.15*s, z*0.55*s], 0.035*s, trim, p);
      slab([-1.25*s, 0.15*s, z*0.55*s],[-1.28*s, -0.12*s, 0],0.28*s,0.025*s,whiteS,p);
      bc(0.36*s, 0.02*s, 0.4*s, team, 0.1*s, 0.19*s, z*1.05*s, p, 0.005); }
    cx(0.05*s, 0.14*s, dark, -0.72*s, 0, 0, p, 8);
    const pr = bc(0.03*s, 0.75*s, 0.07*s, blackM, -0.8*s, 0, 0, p, 0.005); pr.rotation.x = 0.4;
    add(new THREE.SphereGeometry(0.11*s, 10, 8), steelP, 0.35*s, -0.16*s, 0, p);
    cy(0.006*s, 0.25*s, dark, -0.2*s, 0.13*s, 0, p, 4);
  }
  {
    const T = group(-14.1, G, 8.6);
    // trailer frame and running gear
    for(const z of [-0.55, 0.55]) bb(5.0, 0.18, 0.14, steelP, 0, 0.62, z, T, 0.02);
    for(const x of [-2.2, -0.9, 0.4, 1.7]) bb(0.14, 0.14, 1.24, steelP, x, 0.64, 0, T, 0.02);
    cz(0.05, 1.9, steel, -1.0, 0.42, 0, T, 8);
    for(const z of [-0.95, 0.95]){ wheel(-1.0, 0.42, z, 0.42, 0.22, T, galvD); bb(0.95, 0.04, 0.3, steelP, -1.0, 0.86, z*0.98, T, 0.01); bar([-1.0, 0.7, z*0.6],[-1.0, 0.88, z*0.9], 0.05, steelP, T); }
    bar([2.5, 0.68, -0.5],[3.3, 0.55, 0], 0.1, steelP, T); bar([2.5, 0.68, 0.5],[3.3, 0.55, 0], 0.1, steelP, T);
    cy(0.06, 0.55, steel, 3.25, 0, 0, T, 8); cz(0.09, 0.14, rubber, 3.25, 0.09, 0, T, 10);
    for(const x of [-2.3, 2.3]) for(const z of [-0.55, 0.55]){ cy(0.04, 0.62, steel, x, 0, z, T, 6); bb(0.18,0.03,0.18,steel,x,0,z,T,0.005); }
    // inclined launch rail
    const r0 = [-2.5, 0.95], r1 = [2.6, 2.1], inc = Math.atan2(r1[1]-r0[1], r1[0]-r0[0]);
    for(const z of [-0.16, 0.16]) bar([r0[0], r0[1], z],[r1[0], r1[1], z], 0.1, galvD, T);
    for(let k = 0; k <= 8; k++){ const t = k/8, x = r0[0]+(r1[0]-r0[0])*t, y = r0[1]+(r1[1]-r0[1])*t; bc(0.06, 0.06, 0.42, galvD, x, y-0.06, 0, T, 0.01); }
    bar([r0[0]+0.3, r0[1]-0.08, 0],[r1[0]-0.3, r1[1]-0.1, 0], 0.05, galvD, T);
    // supports
    for(const z of [-0.5, 0.5]){ bar([1.7, 0.8, z],[2.2, 2.0, z*0.3], 0.09, steelP, T); bar([-0.2, 0.8, z],[0.0, 1.45, z*0.3], 0.08, steelP, T); }
    bar([-2.3, 0.8, 0],[-2.4, 0.95, 0], 0.12, steelP, T);
    // pneumatic accumulator and ram
    cx(0.22, 1.6, frameG, -0.6, 1.0, 0, T, 12);
    for(const x of [-1.2, 0.0]) bb(0.12, 0.2, 0.5, steelP, x, 0.78, 0, T, 0.01);
    bc(0.4, 0.3, 0.35, steelP, 1.2, 0.95, 0, T, 0.02);
    bb(0.35, 0.45, 0.3, yellow, 0.9, 0.8, -0.65, T, 0.02);
    // shuttle + drone at the back of the rail
    const sx = -1.7, sy = r0[1] + (sx-r0[0])*Math.tan(inc);
    const Sh = group(sx, sy + 0.05, 0, T); Sh.rotation.z = inc;
    bc(0.6, 0.1, 0.46, steelP, 0, 0, 0, Sh, 0.02);
    for(const z of [-0.12, 0.12]) bb(0.08, 0.14, 0.04, steelP, 0, 0.05, z, Sh, 0.005);
    const Dr = group(0.15, 0.2, 0, Sh); tacDrone(Dr, 1.0);
  }
  // maintenance corner at the back of the hangar
  {
    // rolling tool chests
    for(const [x,z] of [[-18.0, 5.0],[-18.0, 6.1]]){
      bb(0.6, 1.05, 0.95, red, x, G+0.1, z, root, 0.02);
      for(let k = 0; k < 5; k++) bb(0.02, 0.03, 0.8, steel, x+0.31, G+0.3+k*0.17, z, root, 0);
      bb(0.64, 0.04, 0.99, dark, x, G+1.15, z, root, 0.01);
      for(const dz of [-0.4, 0.4]) cy(0.05, 0.1, dark, x+0.2, G, z+dz, root, 6), cy(0.05, 0.1, dark, x-0.2, G, z+dz, root, 6);
    }
    // workbench with vice and a drone wing on it
    bb(0.8, 0.06, 2.4, wood, -18.0, G+0.88, 9.6, root, 0.01);
    for(const dz of [-1.1, 1.1]) for(const dx of [-0.32, 0.32]) bb(0.06, 0.88, 0.06, steelP, -18.0+dx, G, 9.6+dz, root, 0.01);
    bb(0.7, 0.04, 2.3, steelP, -18.0, G+0.25, 9.6, root, 0.01);
    bb(0.18, 0.14, 0.2, steelP, -17.75, G+0.94, 8.6, root, 0.02);
    bb(0.36, 0.04, 2.0, trim, -18.0, G+0.94, 9.8, root, 0.01);
    bb(0.3, 0.3, 0.4, steelP, -18.1, G+0.94, 10.6, root, 0.02);
    // air compressor
    cx(0.22, 0.9, red, -18.1, G+0.42, 12.0, root, 12); bb(0.35, 0.3, 0.35, dark, -18.1, G+0.64, 12.0, root, 0.02);
    for(const dx of [-0.35, 0.35]) bb(0.06, 0.2, 0.5, steel, -18.1+dx, G, 12.0, root, 0.01);
    // transport cases
    for(const [x,z,l] of [[-11.2, 5.2, 2.2],[-11.2, 12.2, 2.2],[-10.3, 12.2, 1.2]]){
      bb(0.7, 0.55, l, milTanD, x, G, z, root, 0.04);
      for(const dz of [-l/2+0.25, l/2-0.25]) bb(0.72, 0.06, 0.06, dark, x, G+0.4, z+dz, root, 0.01);
      bb(0.06, 0.05, 0.3, dark, x+0.37, G+0.4, z, root, 0.01);
    }
    // fire extinguisher stand
    bb(0.3, 1.2, 0.05, red, -9.3, G, 4.6, root, 0.01); cy(0.08, 0.5, red, -9.3, G+0.3, 4.7, root, 8);
  }

  // =====================================================================
  // OPEN-SIDED TENT: quadcopter racks and charging tables
  // =====================================================================
  function quad(x, y, z, p=root, s=1, rot=0){
    const Q = group(x, y, z, p); Q.rotation.y = rot;
    bb(0.24*s, 0.07*s, 0.16*s, dark, 0, 0.09*s, 0, Q, 0.015*s);
    bb(0.18*s, 0.03*s, 0.12*s, team, 0, 0.16*s, 0, Q, 0.01*s);
    for(let k = 0; k < 4; k++){
      const a = PI/4 + k*PI/2, ex = Math.cos(a)*0.3*s, ez = Math.sin(a)*0.3*s;
      rod([0, 0.12*s, 0],[ex, 0.13*s, ez], 0.012*s, dark, Q, 5);
      cy(0.03*s, 0.05*s, steel, ex, 0.11*s, ez, Q, 8);
      const pr = bc(0.26*s, 0.006*s, 0.025*s, blackM, ex, 0.17*s, ez, Q, 0); pr.rotation.y = a + 0.6;
    }
    for(const zz of [-0.08, 0.08]){ rod([-0.06*s, 0.06*s, zz*s],[-0.08*s, 0.0, zz*1.4*s], 0.008*s, dark, Q, 4); rod([0.06*s, 0.06*s, zz*s],[0.08*s, 0.0, zz*1.4*s], 0.008*s, dark, Q, 4);
      bb(0.26*s, 0.012*s, 0.012*s, dark, 0, 0, zz*1.4*s, Q, 0); }
    add(new THREE.SphereGeometry(0.035*s, 8, 6), steelP, 0.1*s, 0.05*s, 0, Q);
    return Q;
  }
  const TX0 = -6.6, TX1 = 0.4, TZ0 = 4.1, TZ1 = 10.1, TE = G+2.25, TR = G+3.2, TZm = (TZ0+TZ1)/2;
  {
    for(const x of [TX0, (TX0+TX1)/2, TX1]){
      for(const z of [TZ0, TZ1]){ cy(0.04, TE-G, galv, x, G, z, root, 8); bb(0.16, 0.02, 0.16, steel, x, G, z, root, 0); }
      cy(0.04, TR-G, galv, x, G, TZm, root, 8);
      rod([x, TE, TZ0],[x, TR, TZm], 0.035, galv); rod([x, TE, TZ1],[x, TR, TZm], 0.035, galv);
    }
    for(const z of [TZ0, TZ1, TZm]) rod([TX0, z===TZm?TR:TE, z],[TX1, z===TZm?TR:TE, z], 0.035, galv);
    const sl = Math.atan2(TR-TE, TZm-TZ0), L = Math.hypot(TR-TE, TZm-TZ0) + 0.25;
    for(const s of [-1,1]){
      const zc = TZm + s*Math.cos(sl)*L/2, yc = TR + 0.06 - Math.sin(sl)*L/2;
      const r = bc(TX1-TX0+0.4, 0.04, L, fabricD, (TX0+TX1)/2, yc, zc, root, 0.01); r.rotation.x = s<0 ? -sl : sl;
      const ez = TZm + s*Math.cos(sl)*L, ey = TR + 0.06 - Math.sin(sl)*L;
      bb(TX1-TX0+0.4, 0.3, 0.03, fabricD, (TX0+TX1)/2, ey-0.3, ez, root, 0.005);   // side valance
      // guy lines and stakes at each corner
      for(const x of [TX0, TX1]){ rod([x, TE-0.05, TZm + s*(TZ1-TZ0)/2],[x + (x<0? -0.9 : 0.9)*0.0, G, TZm + s*((TZ1-TZ0)/2 + 1.2)], 0.008, M(0xd8d2c0), root, 4); cy(0.025, 0.12, dark, x, G, TZm + s*((TZ1-TZ0)/2 + 1.2), root, 4); }
    }
    for(const x of [TX0, TX1]){ const gs = new THREE.Shape([new THREE.Vector2(TZ0-0.1,TE), new THREE.Vector2(TZ1+0.1,TE), new THREE.Vector2(TZm,TR+0.05)]); const gm = add(new THREE.ShapeGeometry(gs), fabricD, x + (x<0?-0.02:0.02), 0, 0); gm.rotation.y = -PI/2; }
    // folding tables with drones, laptops and chargers
    function table(x, z, len=1.8){
      bb(0.75, 0.05, len, trim, x, G+0.72, z, root, 0.01);
      for(const dz of [-len/2+0.1, len/2-0.1]) for(const dx of [-0.3, 0.3]) rod([x+dx, G, z+dz],[x+dx*0.9, G+0.72, z+dz], 0.018, steel, root, 5);
      return G + 0.77;
    }
    const t1 = table(-5.6, 6.0), t2 = table(-5.6, 8.3), t3 = table(-2.9, 9.1);
    quad(-5.6, t1, 5.6); quad(-5.6, t1, 6.45, root, 1, 0.5);
    quad(-5.6, t2, 8.8, root, 1, 0.3);
    // laptops
    for(const [x,y,z] of [[-5.65, t2, 7.8],[-2.9, t3, 8.6]]){ bb(0.32, 0.02, 0.24, dark, x, y, z, root, 0.005); const sc = bb(0.02, 0.22, 0.32, dark, x-0.16, y+0.01, z, root, 0.005); sc.rotation.z = -0.25; bb(0.005, 0.18, 0.27, glass, x-0.14, y+0.03, z, root, 0); }
    // charging table: chargers, battery packs and a power strip
    for(let k = 0; k < 4; k++){ const z = 8.45 + k*0.35; bb(0.2, 0.08, 0.26, dark, -3.1, t3, z, root, 0.01); bb(0.04, 0.02, 0.04, M(0x40d060), -3.0, t3+0.08, z+0.07, root, 0);
      bb(0.14, 0.05, 0.08, M(0x3a4a5a), -2.75, t3, z, root, 0.008); }
    bb(0.05, 0.04, 1.2, blackM, -2.6, t3, 9.0, root, 0.005);
    rod([-2.6, t3, 9.62],[-2.4, G, 9.9], 0.012, blackM, root, 4);
    quad(-2.9, t3, 9.7, root, 0.8, 0.2);
    // shelving racks with drones and cases
    for(const [rx, rz] of [[-0.6, 5.0],[-0.6, 7.2]]){
      for(const dz of [-0.9, 0.9]) for(const dx of [-0.25, 0.25]) bb(0.04, 1.8, 0.04, steel, rx+dx, G, rz+dz, root, 0.005);
      for(const h of [0.12, 0.65, 1.2, 1.75]) bb(0.56, 0.03, 1.86, galvD, rx, G+h, rz, root, 0.005);
      quad(rx, G+0.68, rz-0.45, root, 0.7, 0.4); quad(rx, G+0.68, rz+0.45, root, 0.7, -0.3);
      quad(rx, G+1.23, rz-0.4, root, 0.7, 0.1);
      bb(0.4, 0.3, 0.6, milTanD, rx, G+1.23, rz+0.5, root, 0.03); bb(0.42, 0.04, 0.04, dark, rx, G+1.45, rz+0.5, root, 0.005);
      for(const dz of [-0.6, -0.2, 0.2, 0.6]) bb(0.4, 0.22, 0.3, dark, rx, G+0.15, rz+dz, root, 0.02);
      bb(0.42, 0.05, 0.05, dark, rx, G+1.78, rz-0.5, root, 0.005);
    }
    // cases on the ground
    for(const [x,z,r] of [[-3.6, 5.0, 0],[-2.6, 5.1, 0.2],[-4.2, 7.3, 0.4]]){ const c = bb(0.9, 0.4, 0.55, blackM, x, G, z, root, 0.04); c.rotation.y = r; const h = bb(0.25, 0.04, 0.05, steel, x, G+0.4, z, root, 0.005); h.rotation.y = r; }
    // a quad in the open, ready to fly, on a landing pad
    for(const [px, r] of [[-5.2, 0.9],[-2.8, 0.3],[-0.4, -0.4]]){
      cy(0.58, 0.03, M(0x2c2f33), px, G, 3.52, root, 18);
      bb(0.42, 0.012, 0.06, lineW, px, G+0.03, 3.52, root, 0); bb(0.06, 0.012, 0.42, lineW, px-0.15, G+0.03, 3.52, root, 0); bb(0.06, 0.012, 0.42, lineW, px+0.15, G+0.03, 3.52, root, 0);
      quad(px, G+0.042, 3.52, root, 1.0, r);
    }
  }

  // =====================================================================
  // CATAPULT LAUNCHER TRAILER for small drones
  // =====================================================================
  {
    const C = group(4.6, G, 4.75);
    for(const z of [-0.5, 0.5]) bb(4.0, 0.16, 0.12, milTan, 0.2, 0.55, z, C, 0.02);
    for(const x of [-1.6, -0.4, 0.8, 2.0]) bb(0.12, 0.12, 1.1, milTan, x, 0.57, 0, C, 0.02);
    cz(0.05, 1.8, steel, -0.3, 0.38, 0, C, 8);
    for(const z of [-0.9, 0.9]){ wheel(-0.3, 0.38, z, 0.38, 0.22, C, milTanD); bb(0.85, 0.04, 0.3, milTanD, -0.3, 0.82, z*0.98, C, 0.01); bb(0.04,0.2,0.24,blackM,-0.75,0.6,z*0.98,C,0.005); }
    bar([-1.8, 0.6, -0.45],[-2.7, 0.5, 0], 0.09, milTan, C); bar([-1.8, 0.6, 0.45],[-2.7, 0.5, 0], 0.09, milTan, C);
    cy(0.05, 0.5, steel, -2.65, 0, 0, C, 8); cz(0.08, 0.12, rubber, -2.65, 0.08, 0, C, 10);
    for(const x of [-1.7, 2.1]) for(const z of [-0.5, 0.5]) cy(0.035, 0.55, steel, x, 0, z, C, 6);
    // pneumatic tank and control box
    cx(0.2, 1.4, milTanD, -0.6, 0.92, 0, C, 12);
    for(const x of [-1.1, -0.1]) bb(0.1, 0.18, 0.5, milTan, x, 0.71, 0, C, 0.01);
    bb(0.45, 0.5, 0.35, milTanD, 1.2, 0.71, -0.4, C, 0.02); bb(0.02, 0.3, 0.25, dark, 1.43, 0.8, -0.4, C, 0.005);
    // launch ramp
    const a0 = [-1.5, 1.2], a1 = [2.6, 2.05], inc = Math.atan2(a1[1]-a0[1], a1[0]-a0[0]);
    for(const z of [-0.14, 0.14]) bar([a0[0], a0[1], z],[a1[0], a1[1], z], 0.09, steelP, C);
    for(let k = 0; k <= 6; k++){ const t = k/6; bc(0.05, 0.05, 0.36, steelP, a0[0]+(a1[0]-a0[0])*t, a0[1]+(a1[1]-a0[1])*t-0.05, 0, C, 0.005); }
    bar([a0[0]+0.4, a0[1]-0.06, 0],[a1[0]-0.2, a1[1]-0.08, 0], 0.07, frameG, C);   // bungee/piston tube
    for(const z of [-0.45, 0.45]){ bar([2.0, 0.7, z],[2.3, 1.95, z*0.3], 0.08, milTan, C); bar([0.4, 0.7, z],[0.5, 1.6, z*0.3], 0.07, milTan, C); }
    bar([-1.55, 0.7, 0],[-1.5, 1.15, 0], 0.1, milTan, C);
    // small fixed-wing drone on the shuttle
    const sx = -0.9, sy = a0[1] + (sx-a0[0])*Math.tan(inc);
    const Sh = group(sx, sy + 0.04, 0, C); Sh.rotation.z = inc;
    bc(0.5, 0.08, 0.36, steelP, 0, 0, 0, Sh, 0.01);
    for(const z of [-0.08, 0.08]) bb(0.06, 0.12, 0.03, steelP, 0, 0.03, z, Sh, 0.005);
    const se = group(0.1, 0.16, 0, Sh);
    cx(0.09, 1.3, M(0x6f767c), 0, 0, 0, se, 10);
    const sn = add(cyl(0.03, 0.09, 0.22, 10), M(0x6f767c), 0.76, 0, 0, se); sn.rotation.z = -PI/2;
    add(new THREE.SphereGeometry(0.075, 8, 6), dark, 0.45, -0.07, 0, se);
    for(const z of [-1,1]){ const w = bc(0.26, 0.025, 1.45, M(0x6f767c), -0.25, 0.04, z*0.74, se, 0.01); w.rotation.y = z*0.35;
      bc(0.18, 0.2, 0.02, M(0x6f767c), -0.48, 0.12, z*1.4, se, 0.005); bc(0.18, 0.02, 0.2, team, -0.27, 0.06, z*0.95, se, 0.005); }
    const pp = bc(0.02, 0.5, 0.05, blackM, -0.68, 0, 0, se, 0.005); pp.rotation.x = 0.8;
    // team band on the trailer frame
    for(const z of [-0.565, 0.565]) bb(1.2, 0.1, 0.02, team, 0.2, 0.58, z, C, 0.005);
  }

  // =====================================================================
  // GENERATOR FARM + FUEL
  // =====================================================================
  function genset(x, z){
    const T = group(x, G, z);   // long axis along Z, tongue toward -Z
    for(const xx of [-0.5, 0.5]) bb(0.12, 0.14, 2.3, genGreen, xx, 0.46, 0.1, T, 0.02);
    cx(0.05, 1.5, steel, 0, 0.36, 0.3, T, 8);
    for(const s of [-1,1]){ wheel(s*0.72, 0.36, 0.3, 0.36, 0.2, T, genGreen); const fe = bb(0.3, 0.04, 0.8, genGreen, s*0.7, 0.76, 0.3, T, 0.01); }
    bar([-0.45, 0.5, -1.0],[0, 0.45, -1.75], 0.08, genGreen, T); bar([0.45, 0.5, -1.0],[0, 0.45, -1.75], 0.08, genGreen, T);
    cy(0.05, 0.45, steel, 0, 0, -1.6, T, 8); cz(0.07, 0.1, rubber, 0, 0.07, -1.6, T, 10);
    cy(0.035, 0.46, steel, -0.45, 0, 1.15, T, 6); cy(0.035, 0.46, steel, 0.45, 0, 1.15, T, 6);
    bb(1.3, 1.25, 2.0, genGreen, 0, 0.6, 0.1, T, 0.05);
    bb(1.36, 0.06, 2.06, genGreen, 0, 1.85, 0.1, T, 0.02);
    for(const s of [-1,1]){ for(let k = 0; k < 3; k++){ bb(0.03, 0.55, 0.42, grille, s*0.655, 0.95, -0.55+k*0.6, T, 0.005); bb(0.035, 0.04, 0.42, genGreen, s*0.665, 1.2, -0.55+k*0.6, T, 0.005); bb(0.035, 0.04, 0.42, genGreen, s*0.665, 1.06, -0.55+k*0.6, T, 0.005); } }
    bb(0.8, 0.6, 0.03, M(0x4a5236), 0, 0.95, -0.91, T, 0.01);   // control door
    bb(0.35, 0.25, 0.02, dark, 0, 1.05, -0.93, T, 0.005);
    cy(0.07, 0.55, dark, 0.35, 1.91, 0.6, T, 8); cy(0.1, 0.04, dark, 0.35, 2.46, 0.6, T, 8);
    cy(0.06, 0.06, steel, -0.4, 1.91, -0.5, T, 8);   // fuel cap
    const e = add(new THREE.TorusGeometry(0.07, 0.02, 4, 8), steel, 0, 1.98, 0.1, T);
    bb(0.18, 0.04, 0.6, team, 0, 1.91, 0.1, T, 0.005);
    // ground rod + output cable to the distribution panel
    cy(0.012, 0.4, brassM, 0.75, 0, -0.8, T, 4); rod([0.66, 0.7, -0.8],[0.75, 0.38, -0.8], 0.008, M(0x2f8a3a), T, 4);
    rod([0.5, 0.75, -0.92],[0.9, 0.0, -1.4], 0.03, blackM, T);
    return T;
  }
  for(const x of [2.0, 4.6, 7.2]) genset(x, 10.9);
  {
    // fuel tank in a spill berm
    const fx = 4.4, fz = 13.4;
    bb(5.0, 0.04, 1.5, concD, fx, G, fz, root, 0.01);
    for(const s of [-1,1]){ bb(5.0, 0.35, 0.08, yellow, fx, G+0.04, fz+s*0.71, root, 0.01); bb(0.08, 0.35, 1.36, yellow, fx+s*2.46, G+0.04, fz, root, 0.01); }
    for(const dx of [-1.4, 1.4]) bb(0.25, 0.4, 1.0, steelP, fx+dx, G+0.04, fz, root, 0.02);
    cx(0.55, 3.8, M(0xd9d6cc), fx, G+0.85, fz, root, 16);
    for(const s of [-1,1]){ const cap = add(new THREE.SphereGeometry(0.55, 14, 8, 0, PI*2, 0, PI/2), M(0xd9d6cc), fx+s*1.9, G+0.85, fz); cap.rotation.z = -s*PI/2; cap.scale.y = 0.3; }
    for(const dx of [-0.8, 0.8]) bb(0.1, 0.03, 1.12, steel, fx+dx, G+1.38, fz, root, 0.005);
    cy(0.04, 0.9, galv, fx+1.2, G+1.35, fz, root, 6); cy(0.08, 0.06, galvD, fx+1.2, G+2.25, fz, root, 6);
    cy(0.12, 0.08, steel, fx-0.6, G+1.38, fz, root, 8);
    bb(0.4, 0.3, 0.06, red, fx, G+1.0, fz-0.56, root, 0.01);   // placard
    // fuel lines to the generators
    for(const x of [2.0, 4.6, 7.2]) rod([fx + (x-fx)*0.3, G+0.32, fz-0.5],[x, G+0.6, 12.0], 0.022, dark);
    // ladder
    for(const dz of [-0.2, 0.2]) rod([fx-0.9, G, fz-0.85+dz*0],[fx-0.9, G+1.45, fz-0.5], 0.02, galv);
  }
  {
    // power distribution panel and cable run across the lane to the shelters
    const px = 8.9, pz = 12.2;
    for(const dz of [-0.5, 0.5]) cy(0.04, 1.6, galv, px, G, pz+dz, root, 6);
    bb(0.35, 1.0, 1.1, M(0x7f8670), px, G+0.55, pz, root, 0.03);
    bb(0.02, 0.8, 0.45, dark, px-0.18, G+0.65, pz-0.27, root, 0.005); bb(0.02, 0.8, 0.45, dark, px-0.18, G+0.65, pz+0.27, root, 0.005);
    bb(0.5, 0.06, 1.25, galvD, px, G+1.55, pz, root, 0.01);
    for(const x of [2.0, 4.6, 7.2]) rod([x+0.9, G+0.02, 9.5],[px-0.1, G+0.02, pz-0.4], 0.03, blackM);
    rod([px, G+0.55, pz-0.3],[px-0.5, G+0.02, 3.2], 0.04, blackM);
    // yellow-and-black cable protector ramps across the lane
    for(let k = 0; k < 5; k++){ const z = 2.7 - k*0.86; bb(0.6, 0.06, 0.84, k%2?yellow:blackM, 8.4, GA, z, root, 0.02); }
    rod([8.4, G+0.02, -1.2],[8.6, G+0.02, -2.0], 0.04, blackM);
  }

  // =====================================================================
  // ADMIN / OPERATIONS PREFAB (modular office on piers, ramp + deck)
  // =====================================================================
  {
    const ax = 14.2, az = 11.1, A = group(ax, G, az);
    const Lx = 8.5, Dz = 4.2, f = 0.55, wh = 2.6, top = f + wh, hz = Dz/2;
    const sidingD = paint(0xbfb8a6);
    bb(Lx-0.12, f, Dz-0.12, skirtG, 0, 0, 0, A, 0.01);
    for(let x = -3.6; x <= 3.7; x += 1.2) for(const s of [-1,1]) bb(0.04, f-0.06, 0.02, galvD, x, 0.02, s*(hz-0.05), A, 0);
    bb(Lx, wh, Dz, siding, 0, f, 0, A, 0.03);
    for(let k = 1; k < 9; k++) for(const s of [-1,1]) bb(Lx-0.04, 0.022, 0.02, sidingD, 0, f+k*0.28, s*(hz+0.006), A, 0);
    for(const x of [-Lx/2, Lx/2]) for(const s of [-1,1]) bb(0.1, wh, 0.1, trim, x, f, s*hz, A, 0.01);
    bb(Lx+0.3, 0.16, Dz+0.3, roofM, 0, top, 0, A, 0.02);
    for(const s of [-1,1]){
      bb(Lx+0.3, 0.2, 0.04, trim, 0, top-0.03, s*(hz+0.17), A, 0.005);
      for(let i = 0; i < 4; i++){ const x = -Lx/2 + 0.2 + i*(Lx+0.0)/4 + (Lx/4-0.25)/2 - 0.05; bb(Lx/4-0.25, 0.14, 0.03, team, x, top, s*(hz+0.2), A, 0.005); }
      bb(Lx+0.3, 0.09, 0.1, trim, 0, top-0.1, s*(hz+0.25), A, 0.01);    // gutter
    }
    for(const x of [-Lx/2+0.15, Lx/2-0.15]) for(const s of [-1,1]){ bb(0.08, top-0.1, 0.08, trim, x, 0, s*(hz+0.06), A, 0.01); bar([x, top-0.08, s*(hz+0.25)],[x, top-0.3, s*(hz+0.07)], 0.06, trim, A); }
    // windows (frame, glass, mullion, sill)
    function winZ(x, s, w=1.0, h=1.1, yc=f+1.55){
      bc(w+0.12, h+0.12, 0.04, trim, x, yc, s*(hz+0.02), A, 0.01);
      bc(w, h, 0.03, glass, x, yc, s*(hz+0.045), A, 0);
      bc(0.04, h, 0.03, trim, x, yc, s*(hz+0.06), A, 0);
      bc(w+0.22, 0.05, 0.1, trim, x, yc-h/2-0.09, s*(hz+0.06), A, 0.01);
    }
    function winX(z, s, w=1.0, h=1.1, yc=f+1.55){
      const xx = s*Lx/2;
      bc(0.04, h+0.12, w+0.12, trim, xx+s*0.02, yc, z, A, 0.01);
      bc(0.03, h, w, glass, xx+s*0.045, yc, z, A, 0);
      bc(0.03, h, 0.04, trim, xx+s*0.06, yc, z, A, 0);
      bc(0.1, 0.05, w+0.22, trim, xx+s*0.06, yc-h/2-0.09, z, A, 0.01);
    }
    [-3.4, -1.9, -0.4, 1.1].forEach(x => winZ(x, -1));
    [-1.4, 0.4, 2.2, 3.5].forEach(x => winZ(x, 1, x===3.5?0.6:1.0));
    winX(-0.9, 1); winX(0.6, -1);
    // doors
    function door(x, s){
      bc(1.06, 2.2, 0.04, trim, x, f+1.08, s*(hz+0.02), A, 0.01);
      bc(0.92, 2.08, 0.04, steelP, x, f+1.04, s*(hz+0.04), A, 0.01);
      bc(0.3, 0.4, 0.02, glass, x, f+1.6, s*(hz+0.065), A, 0);
      bc(0.12, 0.04, 0.05, dark, x+0.33, f+1.0, s*(hz+0.07), A, 0);
      bc(0.25, 0.14, 0.1, dark, x, f+2.4, s*(hz+0.06), A, 0.01); bc(0.18, 0.05, 0.04, lamp, x, f+2.34, s*(hz+0.11), A, 0);
      bc(1.4, 0.06, 0.8, trim, x, f+2.55, s*(hz+0.4), A, 0.01);
      for(const dx of [-0.6, 0.6]) bar([x+dx, f+2.15, s*(hz+0.01)],[x+dx, f+2.53, s*(hz+0.7)], 0.04, trim, A);
    }
    door(2.9, -1); door(-3.0, 1);
    // front deck, stairs, railings and access ramp
    bb(2.0, 0.08, 1.5, galvD, 2.9, f-0.08, -hz-0.75, A, 0.01);
    for(const dx of [-0.95, 0.95]) for(const dz of [-0.05, -1.45]) bb(0.08, f-0.08, 0.08, galv, 2.9+dx, 0, -hz+dz, A, 0.01);
    for(let i = 0; i < 3; i++) bb(0.28, 0.05, 1.1, galvD, 4.05+i*0.27, 0.36-i*0.14, -hz-0.75, A, 0.01);
    for(const dz of [-0.2, -1.3]) bar([3.9, f-0.05, -hz+dz],[4.85, 0, -hz+dz], 0.05, galvD, A);
    for(const dz of [-0.2, -1.3]){ rod([4.8, 0, -hz+dz],[4.8, 0.95, -hz+dz], 0.025, galv, A); rod([3.95, f, -hz+dz],[3.95, f+0.95, -hz+dz], 0.025, galv, A); rod([4.8, 0.95, -hz+dz],[3.95, f+0.95, -hz+dz], 0.025, galv, A); }
    for(const dx of [-0.95, 0.0]) rod([2.9+dx, f, -hz-1.47],[2.9+dx, f+0.95, -hz-1.47], 0.025, galv, A);
    rod([1.95, f+0.95, -hz-1.47],[3.95, f+0.95, -hz-1.47], 0.025, galv, A);
    rod([1.95, f+0.95, -hz-1.47],[1.95, f+0.95, -hz-1.3], 0.025, galv, A);
    // ramp (1:12) running along the front wall
    const r0 = -4.7, r1 = 1.9, rz = -hz-0.62, rw = 1.1, rh = x => 0.04 + (f-0.08-0.04)*(x-r0)/(r1-r0);
    K.extrude([[r0,0],[r1,0],[r1,f-0.06],[r0,0.04]], rw, concrete, rz, A, 0.01);
    for(const dzr of [-rw/2+0.04, rw/2-0.04]){
      const zz = rz + dzr;
      for(let x = r0+0.15; x <= r1+0.01; x += 1.3) rod([x, rh(x), zz],[x, rh(x)+0.9, zz], 0.022, galv, A);
      rod([r0+0.15, rh(r0+0.15)+0.9, zz],[r1, rh(r1)+0.9, zz], 0.022, galv, A);
      rod([r0+0.15, rh(r0+0.15)+0.45, zz],[r1, rh(r1)+0.45, zz], 0.016, galv, A);
    }
    // wall-mount AC units on each end, electric service
    for(const [s, z] of [[-1, -1.0],[1, 1.0]]){
      const xx = s*(Lx/2 + 0.22);
      bb(0.44, 1.6, 0.95, M(0xe3e0d6), xx, f+0.25, z, A, 0.03);
      bb(0.02, 0.8, 0.75, grille, xx+s*0.23, f+0.45, z, A, 0.005);
      for(let k = 0; k < 3; k++) bb(0.03, 0.03, 0.78, M(0xc8c5bb), xx+s*0.24, f+0.6+k*0.22, z, A, 0);
      bb(0.5, 0.06, 1.0, M(0xc8c5bb), xx, f+1.85, z, A, 0.01);
      bb(0.06, 0.25, 0.8, M(0xc8c5bb), xx+s*0.12, f+0.1, z, A, 0.01);
    }
    bb(0.12, 0.5, 0.32, M(0x9aa0a0), Lx/2+0.06, f+0.6, 0.0, A, 0.01); cy(0.07, 0.04, glass, Lx/2+0.13, f+0.7, 0.0, A, 8).rotation.z = PI/2;
    bb(0.14, 0.4, 0.3, M(0x7f8670), Lx/2+0.07, f+0.6, -0.5, A, 0.01);
    bb(0.06, f+0.6, 0.06, dark, Lx/2+0.04, 0, -0.5, A, 0.005);
    // wall packs
    for(const x of [-Lx/2+0.3, Lx/2-0.3]) for(const s of [-1,1]){ bc(0.25, 0.2, 0.14, dark, x, top-0.4, s*(hz+0.07), A, 0.01); bc(0.2, 0.04, 0.1, lamp, x, top-0.52, s*(hz+0.08), A, 0); }
    // roof: vents, exhaust fan, antenna
    for(const [x,z] of [[-2.5, 0.8],[1.2, -0.6]]) cy(0.05, 0.4, dark, x, top+0.16, z, A, 6);
    cy(0.25, 0.25, M(0xc8c5bb), -0.6, top+0.16, 0.6, A, 10); cy(0.32, 0.08, M(0xc8c5bb), -0.6, top+0.41, 0.6, A, 10);
    bb(0.3, 0.06, 0.3, dark, 3.2, top+0.16, 1.2, A, 0.01); cy(0.025, 2.0, galv, 3.2, top+0.22, 1.2, A, 6);
    // building sign by the door (team panel)
    bc(1.3, 0.5, 0.05, trim, 0.0, top-0.55, -hz-0.03, A, 0.01);
    bc(1.2, 0.16, 0.03, team, 0.0, top-0.48, -hz-0.06, A, 0);
    bc(1.0, 0.06, 0.03, dark, 0.0, top-0.66, -hz-0.06, A, 0);
    // shrubs along the back
    for(const x of [-3.2, -1.0, 1.5]){ const sh = add(new THREE.IcosahedronGeometry(0.45, 0), x<0?greenery:greenD, x, 0.38, hz+0.75, A); sh.scale.y = 0.8; }
    bb(Lx-1.0, 0.05, 0.9, M(0x5d4a38), -0.8, 0, hz+0.75, A, 0.01);
  }

  // =====================================================================
  // GATE HOUSE (guard booth), barriers, signage
  // =====================================================================
  {
    const bx = 17.6, bz = 5.0, B = group(bx, GA, bz);
    bb(1.9, 0.12, 1.9, concrete, 0, 0, 0, B, 0.02);
    bb(1.7, 1.0, 1.7, whiteS, 0, 0.12, 0, B, 0.03);
    for(const s of [-1,1]){ bc(1.5, 0.85, 0.03, glass, 0, 1.55, s*0.84, B, 0); bc(0.03, 0.85, 1.5, glass, s*0.84, 1.55, 0, B, 0); }
    for(const [x,z] of [[-0.82,-0.82],[0.82,-0.82],[-0.82,0.82],[0.82,0.82]]) bb(0.1, 1.0, 0.1, whiteS, x, 1.1, z, B, 0.01);
    bb(1.7, 0.2, 1.7, whiteS, 0, 2.0, 0, B, 0.02);
    bb(2.3, 0.14, 2.3, roofM, 0, 2.2, 0, B, 0.02);
    for(const s of [-1,1]) bb(2.32, 0.12, 0.03, team, 0, 2.21, s*1.16, B, 0.005), bb(0.03, 0.12, 2.32, team, s*1.16, 2.21, 0, B, 0.005);
    bb(0.04, 1.9, 0.75, steelP, -0.87, 0.12, 0.3, B, 0.01);
    bb(0.4, 0.45, 0.5, M(0xe3e0d6), 0.0, 2.34, 0.0, B, 0.02);
    cy(0.02, 1.0, galv, 0.6, 2.34, -0.6, B, 6);
    bb(0.2, 0.15, 0.12, dark, 0.86, 1.9, 0.0, B, 0.01);
  }
  for(const z of [4.1, 5.9]){ cy(0.1, 1.0, yellow, 16.3, GA, z, root, 10); cy(0.11, 0.05, dark, 16.3, GA+1.0, z, root, 10); }
  // jersey barriers shielding the mast compound
  function jersey(x, z, rotY){
    const m = K.extrude([[-0.3,0],[0.3,0],[0.3,0.08],[0.14,0.26],[0.1,0.81],[-0.1,0.81],[-0.14,0.26],[-0.3,0.08]], 2.0, concrete, 0, root, 0.02);
    m.rotation.y = rotY + PI/2; m.position.set(x, GA, z); return m;
  }
  jersey(13.9, -9.0, 0); jersey(15.95, -9.0, 0); jersey(18.0, -9.0, 0);
  // entrance sign blank
  for(const z of [-6.9, -5.1]) cy(0.05, 2.0, galv, 18.7, GA, z, root, 6);
  bb(0.06, 0.9, 1.9, trim, 18.7, GA+1.0, -6.0, root, 0.01);
  bb(0.07, 0.22, 1.8, team, 18.7, GA+1.6, -6.0, root, 0.005);
  for(let k = 0; k < 2; k++) bb(0.07, 0.06, 1.3-k*0.4, dark, 18.7, GA+1.25-k*0.15, -6.0, root, 0);
  // flagpole with a plain team banner
  {
    cy(0.25, 0.25, concrete, 18.9, G, 7.9, root, 12);
    cy(0.07, 8.0, galv, 18.9, G+0.25, 7.9, root, 8, 0.045);
    add(new THREE.SphereGeometry(0.09, 8, 6), brassM, 18.9, G+8.3, 7.9);
    bb(1.6, 0.95, 0.02, team, 18.06, G+7.25, 7.9, root, 0.005);
    rod([18.9, G+7.25, 7.9],[17.26, G+7.25, 7.9], 0.01, dark, root, 4);
  }

  // =====================================================================
  // COMMS MAST (self-supporting three-leg lattice, team banded top)
  // =====================================================================
  {
    const mx = 16.8, mz = -11.6, H = 15.0, NS = 10, r0 = 1.15, r1 = 0.32;
    bb(3.2, 0.3, 3.2, concrete, mx, G, mz, root, 0.04);
    const y0 = G + 0.3, rAt = y => r0 + (r1-r0)*(y-y0)/H;
    const legP = (k, y) => { const a = k*PI*2/3 + PI/6, r = rAt(y); return [mx + Math.cos(a)*r, y, mz + Math.sin(a)*r]; };
    for(let k = 0; k < 3; k++){ const p = legP(k, y0); bb(0.4, 0.06, 0.4, steelP, p[0], y0, p[2], root, 0.01); cy(0.05, 0.12, steel, p[0], y0+0.04, p[2], root, 6); }
    const white = M(0xf0efe9);
    for(let i = 0; i < NS; i++){
      const ya = y0 + H*i/NS, yb2 = y0 + H*(i+1)/NS;
      const band = i >= NS-4 ? (i%2 ? white : team) : galv;
      for(let k = 0; k < 3; k++){
        rod(legP(k, ya), legP(k, yb2), 0.055 - 0.02*i/NS, band, root, 6);
        rod(legP(k, yb2), legP((k+1)%3, yb2), 0.025, i >= NS-4 ? band : galvD, root, 5);
        rod(legP(k, ya), legP((k+1)%3, yb2), 0.02, galvD, root, 4);
      }
    }
    const yt = y0 + H;
    // top platform, lightning rod, obstruction light
    for(let k = 0; k < 3; k++) rod(legP(k, yt), [mx, yt + 1.4, mz], 0.02, galvD);
    cy(0.04, 2.6, galv, mx, yt, mz, root, 6);
    cy(0.08, 0.14, red, mx, yt + 2.6, mz, root, 8);
    // whip antennas on side arms
    for(let k = 0; k < 3; k++){
      const a = k*PI*2/3 + PI/6 + PI/3, ya = yt - 0.5;
      const p0 = [mx + Math.cos(a)*0.2, ya, mz + Math.sin(a)*0.2], p1 = [mx + Math.cos(a)*1.1, ya, mz + Math.sin(a)*1.1];
      rod(p0, p1, 0.03, galvD); cy(0.03, 2.4, dark, p1[0], ya, p1[2], root, 5, 0.012);
    }
    // sector panel antennas
    for(let k = 0; k < 3; k++){
      const a = k*PI*2/3 + PI/6, ya = y0 + H*0.78, r = rAt(ya);
      const px = mx + Math.cos(a)*(r+0.25), pz = mz + Math.sin(a)*(r+0.25);
      const pn = bb(0.12, 1.4, 0.32, M(0xe6e5df), px, ya-0.7, pz, root, 0.03); pn.rotation.y = -a;
      rod([mx + Math.cos(a)*r, ya, mz + Math.sin(a)*r],[px, ya, pz], 0.03, galvD);
      rod([mx + Math.cos(a)*r, ya-0.6, mz + Math.sin(a)*r],[px, ya-0.6, pz], 0.03, galvD);
    }
    // microwave dish drum
    {
      const ya = y0 + H*0.6, r = rAt(ya), a = PI*0.9, px = mx + Math.cos(a)*(r+0.35), pz = mz + Math.sin(a)*(r+0.35);
      const md = add(cyl(0.45, 0.45, 0.3, 16), whiteS, px, ya, pz); md.rotation.z = PI/2; md.rotation.y = -a;
      rod([mx + Math.cos(a)*(r-0.05), ya, mz + Math.sin(a)*(r-0.05)],[px, ya, pz], 0.05, galvD);
    }
    // cable ladder down a leg + equipment cabinet at the base
    const lp0 = legP(1, y0+0.5), lp1 = legP(1, yt - 1.0);
    rod([lp0[0]+0.12, lp0[1], lp0[2]],[lp1[0]+0.06, lp1[1], lp1[2]], 0.05, blackM);
    bb(0.7, 1.5, 0.8, M(0xd8d5cb), mx-1.0, y0, mz+1.0, root, 0.03);
    bb(0.02, 1.2, 0.6, steelP, mx-0.64, y0+0.15, mz+1.0, root, 0.005);
    bb(0.85, 0.06, 0.95, M(0xc8c5bb), mx-1.0, y0+1.5, mz+1.0, root, 0.01);
    rod([mx-0.65, y0+1.2, mz+0.8],[lp0[0]+0.1, lp0[1]+0.2, lp0[2]], 0.04, blackM);
  }

  // =====================================================================
  // VEHICLES: launch-and-recovery van, government pickup
  // =====================================================================
  {
    const Vn = group(13.6, GA, -5.4);   // facing +X
    for(const z of [-0.45, 0.45]) bb(6.6, 0.22, 0.16, dark, 0, 0.62, z, Vn, 0.02);
    // wheels: single front, dual rear
    for(const z of [-1, 1]){ wheel(2.25, 0.47, z*0.98, 0.47, 0.3, Vn, steelP); wheel(-1.55, 0.47, z*0.95, 0.47, 0.5, Vn, steelP); }
    cz(0.06, 1.7, dark, 2.25, 0.47, 0, Vn, 8); cz(0.08, 1.5, dark, -1.55, 0.47, 0, Vn, 8);
    // cab
    K.extrude([[1.5,0.82],[3.35,0.82],[3.42,1.55],[3.05,2.55],[1.5,2.6]], 2.3, milTan, 0, Vn, 0.05);
    const ws = bc(0.04, 0.95, 2.0, glass, 3.31, 2.07, 0, Vn, 0); ws.rotation.z = Math.atan2(0.37, 1.0);
    for(const s of [-1,1]){ bc(0.95, 0.6, 0.03, glass, 2.45, 2.0, s*1.165, Vn, 0); bc(0.06, 0.95, 0.03, milTanD, 1.92, 1.45, s*1.165, Vn, 0); bc(0.16, 0.04, 0.04, dark, 2.5, 1.55, s*1.175, Vn, 0);
      bar([2.95, 2.05, s*1.15],[3.05, 2.05, s*1.45], 0.04, dark, Vn); bc(0.08, 0.35, 0.2, dark, 3.05, 1.95, s*1.5, Vn, 0.01);
      bc(0.4, 0.05, 0.3, steelP, 2.6, 0.72, s*1.1, Vn, 0.01); }
    bc(0.05, 0.45, 1.3, dark, 3.4, 1.15, 0, Vn, 0.01);
    for(const s of [-1,1]){ bc(0.05, 0.16, 0.3, lamp, 3.42, 1.28, s*0.85, Vn, 0.01); bc(0.05, 0.1, 0.2, M(0xd88a2a), 3.42, 1.05, s*0.88, Vn, 0.01); }
    bc(0.2, 0.22, 2.4, dark, 3.48, 0.82, 0, Vn, 0.02);
    // box body
    bb(4.4, 2.4, 2.4, milTan, -1.0, 0.85, 0, Vn, 0.05);
    bb(4.46, 0.06, 2.46, milTanD, -1.0, 3.25, 0, Vn, 0.02);
    for(const s of [-1,1]){
      for(const [a,b2] of [[-3.1,-1.75],[-1.6,-0.25],[-0.1,1.1]]) bb(b2-a, 0.24, 0.03, team, (a+b2)/2, 2.7, s*1.215, Vn, 0.005);
      for(const x of [-2.6, -1.0, 0.6]) bb(0.06, 2.3, 0.03, milTanD, x, 0.9, s*1.21, Vn, 0.005);
      bb(0.55, 0.35, 0.06, milTanD, -2.7, 0.45, s*0.95, Vn, 0.01);   // mudflap bracket
    }
    // side door + steps (right side)
    bb(0.85, 1.95, 0.04, milTanD, 0.0, 0.95, 1.22, Vn, 0.01); bb(0.12, 0.04, 0.05, dark, 0.3, 1.9, 1.25, Vn, 0);
    for(let k = 0; k < 2; k++) bb(0.8, 0.05, 0.3, galvD, 0.0, 0.25+k*0.3, 1.33+(1-k)*0.25, Vn, 0.01);
    bar([-0.38, 0.85, 1.25],[-0.38, 0.25, 1.75], 0.04, galvD, Vn); bar([0.38, 0.85, 1.25],[0.38, 0.25, 1.75], 0.04, galvD, Vn);
    // rear doors, lights, bumper
    for(const z of [-0.58, 0.58]) bb(0.04, 2.2, 1.12, milTanD, -3.21, 0.95, z, Vn, 0.01);
    for(const s of [-1,1]){ bc(0.05, 0.2, 0.15, red, -3.24, 1.1, s*1.05, Vn, 0.01); bb(0.03, 0.4, 0.4, blackM, -3.0, 0.15, s*0.95, Vn, 0); }
    bc(0.2, 0.15, 2.4, dark, -3.3, 0.65, 0, Vn, 0.02);
    // AC unit over the cab, roof antennas, small tracking dish
    bb(0.55, 0.45, 1.2, M(0xd9d6cc), 1.45, 2.6, 0, Vn, 0.03); bb(0.02, 0.3, 0.9, grille, 1.73, 2.65, 0, Vn, 0);
    cy(0.35, 0.12, steelP, -0.6, 3.31, 0, Vn, 12); cy(0.1, 0.4, steelP, -0.6, 3.43, 0, Vn, 8);
    const sd = add(new THREE.SphereGeometry(0.55, 14, 8, 0, PI*2, 0, PI*0.32), whiteS, -0.6, 3.6, 0, Vn); sd.rotation.z = 0.9; sd.scale.y = 0.6;
    bb(0.24, 0.16, 0.24, dark, -0.6, 3.75, 0, Vn, 0.01);
    for(const [x,z] of [[-2.6,-0.8],[-2.6,0.8],[0.5,0.9]]){ bb(0.14, 0.06, 0.14, dark, x, 3.31, z, Vn, 0.01); cy(0.015, 1.6, dark, x, 3.37, z, Vn, 4); }
    bb(0.25, 0.12, 0.8, M(0xd88a2a), -2.9, 3.31, 0, Vn, 0.01);   // light bar
    // fuel tank, battery box
    cx(0.22, 0.9, steelP, 0.9, 0.55, -0.75, Vn, 10); bb(0.5, 0.35, 0.4, dark, 0.0, 0.4, -0.74, Vn, 0.01);
  }
  {
    const P = group(11.85, GA, 4.95); P.rotation.y = -PI/2;   // nose toward the admin building (+Z)
    for(const s of [-1,1]){ wheel(1.65, 0.4, s*0.82, 0.4, 0.26, P, galv); wheel(-1.6, 0.4, s*0.82, 0.4, 0.26, P, galv); }
    K.extrude([[-2.75,0.45],[2.6,0.45],[2.75,0.85],[2.6,1.1],[1.0,1.15],[-2.75,1.12]], 1.95, whiteS, 0, P, 0.05);
    K.extrude([[-0.75,1.1],[1.0,1.1],[0.45,1.85],[-0.65,1.85]], 1.75, whiteS, 0, P, 0.04);
    const ws = bc(0.03, 0.82, 1.55, glass, 0.77, 1.51, 0, P, 0); ws.rotation.z = Math.atan2(0.55, 0.75);
    bc(0.03, 0.55, 1.5, glass, -0.81, 1.48, 0, P, 0);
    for(const s of [-1,1]){ bc(1.05, 0.5, 0.03, glass, 0.0, 1.5, s*0.885, P, 0); bc(0.05, 0.6, 0.03, whiteS, 0.0, 1.5, s*0.89, P, 0);
      bc(2.0, 0.3, 0.06, whiteS, -1.75, 1.28, s*0.97, P, 0.01); bc(0.12, 0.04, 0.03, dark, 0.3, 1.0, s*0.99, P, 0);
      bar([0.75, 1.3, s*0.9],[0.8, 1.3, s*1.12], 0.03, dark, P); bc(0.06, 0.18, 0.14, dark, 0.8, 1.32, s*1.15, P, 0.01);
      bc(0.05, 0.12, 0.3, lamp, 2.73, 0.95, s*0.65, P, 0.01); bc(0.05, 0.2, 0.12, red, -2.77, 1.0, s*0.85, P, 0.01); }
    bc(0.06, 0.25, 1.0, dark, 2.72, 0.8, 0, P, 0.01);
    bc(0.18, 0.16, 1.95, dark, 2.8, 0.55, 0, P, 0.02); bc(0.18, 0.16, 1.95, dark, -2.82, 0.55, 0, P, 0.02);
    bc(2.0, 0.05, 1.8, dark, -1.75, 1.14, 0, P, 0.01);   // bed liner
    bc(0.08, 0.3, 1.9, whiteS, -2.75, 1.28, 0, P, 0.01);  // tailgate
    bc(0.6, 0.06, 0.3, M(0xd88a2a), -0.1, 1.88, 0, P, 0.01); // amber beacon bar
  }

  // =====================================================================
  // LIGHTS, WINDSOCK
  // =====================================================================
  function pole(x, z, dirX, dirZ, h=7.0){
    cy(0.22, 0.5, concD, x, G, z, root, 10);
    cy(0.09, h, galv, x, G+0.5, z, root, 8, 0.06);
    const ex = x + dirX*1.1, ez = z + dirZ*1.1, yt = G + 0.5 + h - 0.15;
    rod([x, yt, z],[ex, yt, ez], 0.04, galv);
    bc(0.55, 0.14, 0.3, M(0x5f6468), ex, yt-0.02, ez, root, 0.02).rotation.y = Math.atan2(-dirZ, dirX);
    bc(0.45, 0.03, 0.22, lamp, ex, yt-0.1, ez, root, 0).rotation.y = Math.atan2(-dirZ, dirX);
    bb(0.12, 0.3, 0.1, M(0x7f8670), x + 0.13*Math.sign(dirX||1), G+0.9, z, root, 0.01);
  }
  pole(18.9, -13.9, -0.7, 0.7); pole(-18.9, -8.4, 0.7, 0.0); pole(-19.1, 14.1, 0.7, -0.7);
  pole(19.0, 14.0, -0.7, -0.7); pole(18.8, -3.7, -1, 0); pole(-7.9, 3.4, 0.7, 0.7); pole(9.4, -1.6, 0, -1);
  {
    const wx = 11.2, wz = -8.8;
    cy(0.2, 0.15, concD, wx, G, wz, root, 10);
    cy(0.05, 4.2, M(0xf0efe9), wx, G+0.15, wz, root, 8);
    const yt = G + 4.2;
    const ring = add(new THREE.TorusGeometry(0.22, 0.02, 4, 12), dark, wx-0.03, yt, wz); ring.rotation.y = PI/2;
    const sockDir = -0.6;   // streaming toward -X
    for(let i = 0; i < 4; i++){
      const r0 = 0.22 - i*0.04, r1 = r0 - 0.04, x0 = wx - 0.05 - i*0.38;
      const sg = add(cyl(r1, r0, 0.38, 10), i%2 ? M(0xf0efe9) : orange, x0 - 0.19, yt - i*0.03, wz); sg.rotation.z = PI/2 + 0.08;
    }
    cy(0.06, 0.06, red, wx, G+4.35, wz, root, 6);
  }

  // =====================================================================
  // EXTRA SITE DETAIL
  // =====================================================================
  // storage containers (20 ft and 10 ft) along the right fence
  function conex(x, z, len, col, ry=0){
    const C = group(x, G, z); C.rotation.y = ry;
    bb(len, 2.5, 2.44, col, 0, 0.09, 0, C, 0.03);
    for(const zz of [-1.12, 1.12]) bb(len, 0.12, 0.2, steel, 0, 0, zz, C, 0.01);
    for(const xx of [-len/2+0.1, len/2-0.1]) for(const zz of [-1.12, 1.12]){ bb(0.2, 0.2, 0.2, steel, xx, 0, zz, C, 0.01); bb(0.2, 0.2, 0.2, steel, xx, 2.41, zz, C, 0.01); }
    const n = Math.floor((len-0.6)/0.32);
    for(const s of [-1,1]) for(let i = 0; i < n; i++) bb(0.12, 2.2, 0.03, col, -len/2+0.35+i*0.32, 0.22, s*1.23, C, 0.005);
    bb(len+0.02, 0.06, 2.46, col, 0, 2.56, 0, C, 0.01);
    // doors on the -X end
    for(const zz of [-0.6, 0.6]){ bb(0.04, 2.3, 1.15, col, -len/2-0.01, 0.18, zz, C, 0.01);
      for(const dz of [-0.3, 0.3]){ cy(0.022, 2.25, steel, -len/2-0.05, 0.2, zz+dz, C, 6); bb(0.06, 0.05, 0.08, steel, -len/2-0.06, 1.1, zz+dz+0.05, C, 0.005); } }
    for(const s of [-1,1]) for(const [a,b2] of [[-len/2+0.4,-0.1],[0.1,len/2-0.4]]) bb(b2-a, 0.28, 0.03, team, (a+b2)/2, 2.05, s*1.25, C, 0.005);
    return C;
  }
  conex(-4.75, 13.1, 6.06, paint(0x7d8a68));
  conex(0.1, 13.0, 3.0, paint(0x8a7a5c), -PI/2);
  // dumpster
  {
    const dx = -9.0, dz = 13.8, D = group(dx, G, dz);
    frustum([[-0.9,-0.55],[0.9,-0.55],[0.9,0.55],[-0.9,0.55]], [[-0.95,-0.7],[0.95,-0.7],[0.95,0.65],[-0.95,0.65]], 0.12, 1.2, paint(0x3f5f48), D);
    for(const s of [-1,1]) bb(1.9, 0.06, 0.66, blackM, 0, 1.2, s*0.0 + (s<0?-0.33:0.33), D, 0.01);
    for(const s of [-1,1]) bb(0.08, 0.1, 1.5, steel, s*0.98, 0.7, 0, D, 0.01);
    for(const x of [-0.75, 0.75]) for(const z of [-0.45, 0.45]) cy(0.06, 0.12, dark, x, 0, z, D, 6);
  }
  // utility vehicle (side-by-side) by the hangar
  {
    const U = group(-8.3, G, 10.3); U.rotation.y = PI/2;
    for(const x of [-0.95, 0.95]) for(const z of [-0.65, 0.65]) wheel(x, 0.32, z, 0.32, 0.25, U, milTanD);
    bb(2.6, 0.18, 1.1, dark, 0, 0.34, 0, U, 0.02);
    bb(1.0, 0.35, 1.3, milTan, 1.0, 0.45, 0, U, 0.04);
    bb(1.0, 0.35, 1.35, milTan, -0.95, 0.5, 0, U, 0.03); bb(0.9, 0.04, 1.25, dark, -0.95, 0.85, 0, U, 0.01);
    for(const z of [-0.3, 0.3]){ bb(0.5, 0.15, 0.45, blackM, 0.1, 0.52, z, U, 0.03); bb(0.12, 0.5, 0.45, blackM, -0.2, 0.62, z, U, 0.03); }
    for(const z of [-0.6, 0.6]){ rod([0.55, 0.8, z],[0.35, 1.75, z], 0.03, dark, U); rod([-0.45, 0.85, z],[-0.35, 1.75, z], 0.03, dark, U); }
    bb(1.0, 0.04, 1.3, dark, 0.0, 1.75, 0, U, 0.01);
    rod([0.5, 0.85, 0],[0.25, 1.1, -0.25], 0.025, dark, U); cz(0.1, 0.03, dark, 0.25, 1.12, -0.25, U, 10);
    bb(0.06, 0.08, 0.3, lamp, 1.52, 0.68, -0.4, U, 0.01); bb(0.06, 0.08, 0.3, lamp, 1.52, 0.68, 0.4, U, 0.01);
    bb(0.6, 0.06, 0.03, team, 1.0, 0.68, 0.665, U, 0.005); bb(0.6, 0.06, 0.03, team, 1.0, 0.68, -0.665, U, 0.005);
  }
  // fence warning signs (blank US-style placards with a team stripe)
  for(const [x,z,ry] of [[-12,-14.55,0],[0,-14.55,0],[12,-14.55,0],[-12,14.55,0],[0,14.55,0],[12,14.55,0],[-19.55,-6,PI/2],[-19.55,6,PI/2],[19.55,-9,PI/2]]){
    const s = bc(0.6, 0.45, 0.02, M(0xf2f0e6), x, G+1.35, z, root, 0.005); s.rotation.y = ry;
    const t = bc(0.6, 0.12, 0.025, team, x, G+1.52, z, root, 0.003); t.rotation.y = ry;
    const r = bc(0.4, 0.05, 0.025, red, x, G+1.3, z, root, 0.003); r.rotation.y = ry;
  }
  // folding chairs at the tent tables
  function chair(x, z, ry){
    const C = group(x, G, z); C.rotation.y = ry;
    bb(0.42, 0.04, 0.42, M(0x55595c), 0, 0.44, 0, C, 0.01);
    bb(0.04, 0.4, 0.42, M(0x55595c), -0.2, 0.5, 0, C, 0.01);
    for(const zz of [-0.18, 0.18]){ rod([0.18, 0, zz],[-0.18, 0.9, zz], 0.012, steel, C, 4); rod([-0.18, 0, zz],[0.12, 0.44, zz], 0.012, steel, C, 4); }
  }
  chair(-4.9, 5.7, PI); chair(-4.9, 6.6, PI); chair(-4.9, 8.0, PI); chair(-4.9, 8.8, PI); chair(-3.55, 9.0, 0); chair(-2.0, 8.6, PI);
  // rear stairs at the admin building
  {
    const sx = 14.2-3.0, sz = 11.1+2.1;
    for(let i = 0; i < 3; i++) bb(1.0, 0.05, 0.28, galvD, sx, G+0.36-i*0.14, sz+0.18+i*0.27, root, 0.01);
    for(const dx of [-0.48, 0.48]){ bar([sx+dx, G+0.5, sz+0.02],[sx+dx, G, sz+0.95], 0.05, galvD); rod([sx+dx, G, sz+0.92],[sx+dx, G+0.95, sz+0.92], 0.022, galv); rod([sx+dx, G+0.5, sz+0.08],[sx+dx, G+1.45, sz+0.08], 0.022, galv); rod([sx+dx, G+0.95, sz+0.92],[sx+dx, G+1.45, sz+0.08], 0.022, galv); }
  }
  // vehicle barrier arm at the gate
  {
    const gx = 18.3, gz = -2.9;
    bb(0.4, 1.0, 0.4, yellow, gx, GA, gz, root, 0.03);
    bb(0.3, 0.2, 0.3, dark, gx, GA+1.0, gz, root, 0.02);
    for(let i = 0; i < 6; i++) bc(0.08, 0.08, 0.92, i%2 ? red : M(0xf2f0e6), gx, GA+1.1, gz+0.6+i*0.9, root, 0.01);
    cy(0.04, 0.95, steel, gx, GA, gz+5.5, root, 6); bb(0.12, 0.08, 0.16, dark, gx, GA+0.95, gz+5.5, root, 0.01);
  }
  // concrete wheel stops in the parking stalls
  bb(0.2, 0.12, 1.6, concrete, 11.85, GA, 7.1, root, 0.02);
  bb(0.2, 0.12, 1.6, concrete, 14.55, GA, 7.1, root, 0.02);
  // bollards around the fuel tank and generators
  for(const [x,z] of [[1.5, 12.4],[7.3, 12.4],[1.5, 14.3],[7.3, 14.3],[0.8, 9.3],[8.2, 9.3]]){ cy(0.1, 1.0, yellow, x, G, z, root, 10); cy(0.105, 0.05, dark, x, G+0.8, z, root, 10); }
  // hangar high-bay lights and a ground power cart
  for(let i = 0; i < 3; i++){ const x = (HX[i]+HX[i+1])/2; rod([x, HR+0.05, HZm],[x, HR-0.6, HZm], 0.012, dark); bb(0.4, 0.12, 0.4, M(0x5f6468), x, HR-0.72, HZm, root, 0.02); bb(0.3, 0.02, 0.3, lamp, x, HR-0.74, HZm, root, 0); }
  {
    const P = group(-10.6, G, 9.8);
    bb(1.4, 0.8, 0.8, yellow, 0, 0.3, 0, P, 0.04); bb(1.44, 0.05, 0.84, dark, 0, 1.1, 0, P, 0.01);
    for(const x of [-0.45, 0.45]) for(const z of [-0.42, 0.42]) cz(0.15, 0.08, rubber, x, 0.15, z, P, 10);
    bb(0.03, 0.35, 0.5, dark, 0.72, 0.55, 0, P, 0.005); bar([0.7, 0.4, 0],[1.4, 0.05, 0], 0.04, dark, P);
    rod([-0.7, 0.6, 0.2],[-2.3, 0.0, -0.6], 0.025, blackM, P);
  }
  // spare wing set on a rack under the hangar
  {
    const rx = -16.6, rz = 12.2;
    for(const x of [-0.6, 0.6]){ bb(0.06, 1.3, 0.5, steelP, rx+x, G, rz, root, 0.01); bb(0.06, 0.06, 0.5, steelP, rx+x, G+0.5, rz, root, 0.005); }
    bb(1.3, 0.06, 0.5, steelP, rx, G+1.3, rz, root, 0.01);
    bb(2.8, 0.04, 0.4, trim, rx, G+1.36, rz, root, 0.01); bb(2.8, 0.04, 0.4, trim, rx, G+0.56, rz, root, 0.01);
    bb(0.4, 0.02, 0.38, team, rx+1.2, G+1.4, rz, root, 0.005);
  }
  // cable runs from the overhead tray down to each shelter
  for(const x of gcsX) for(const dz of [-0.25, 0.25]) rod([x+dz, G+1.3, -8.6],[x+dz, G+0.95, -8.15], 0.03, blackM);
  // floodlights on the tray posts
  for(let i = 0; i < 6; i += 2){ const x = -5.4 + i*2.86; cy(0.035, 1.6, galv, x, G+1.24, -8.75, root, 6); bb(0.35, 0.25, 0.12, M(0x5f6468), x, G+2.84, -8.65, root, 0.02); bb(0.3, 0.2, 0.02, lamp, x, G+2.86, -8.58, root, 0); }
  // picnic table + grill by the admin ramp
  {
    const px = 9.75, pz = 8.0;
    bb(1.8, 0.05, 0.75, wood, px, GA+0.72, pz-0.95, root, 0.01);
    for(const dz of [-0.55, 0.55]) bb(1.8, 0.04, 0.28, wood, px, GA+0.42, pz-0.95+dz, root, 0.01);
    for(const dx of [-0.75, 0.75]) for(const s of [-1,1]) rod([px+dx, G, pz-0.95+s*0.65],[px+dx, GA+0.72, pz-0.95+s*0.05], 0.025, steel);
  }
  // distance-remaining boards along the strip
  for(const x of [-12.0, -4.0, 4.0]){
    for(const dx of [-0.35, 0.35]) cy(0.03, 0.55, steel, x+dx, G, -14.45, root, 6);
    bb(1.0, 0.55, 0.12, dark, x, G+0.4, -14.45, root, 0.02);
    bb(0.3, 0.35, 0.13, M(0xf2f0e6), x, G+0.5, -14.45, root, 0.005);
  }
  // kerbs along the front apron edges
  for(const [x0,z0,x1,z1] of [[10.0,-8.2,10.0,-1.0],[10.0,2.9,10.0,7.6],[10.0,-8.2,19.6,-8.2],[10.0,7.6,19.6,7.6]]){
    const L = Math.hypot(x1-x0, z1-z0), n = Math.round(L/1.8), alongX = Math.abs(x1-x0) > 0.1;
    for(let i = 0; i < n; i++){ const t = (i+0.5)/n, x = x0+(x1-x0)*t + (alongX?0:-0.09), z = z0+(z1-z0)*t + (alongX?(z0<0?-0.09:0.09):0);
      bb(alongX ? L/n-0.04 : 0.16, 0.12, alongX ? 0.16 : L/n-0.04, concrete, x, G, z, root, 0.02); }
  }
  // threshold lights at both strip ends
  for(const x of [-19.08, 11.5]) for(let i = 0; i < 6; i++){ const z = -13.7 + i*0.78; cy(0.05, 0.06, concD, x, GA, z, root, 8); cy(0.045, 0.05, M(0x2fa84f), x, GA+0.06, z, root, 8, 0.03); }
  // ladder up the centre of the comms mast
  {
    const mx = 16.8, mz = -11.6, y0 = G+0.3, yt = y0 + 15.0;
    for(const dz of [-0.2, 0.2]) rod([mx, y0, mz+dz],[mx, yt+0.05, mz+dz], 0.02, galvD, root, 5);
    for(let y = y0+0.4; y < yt; y += 0.45) rod([mx, y, mz-0.2],[mx, y, mz+0.2], 0.012, galvD, root, 4);
  }
  // end-wall siding lines on the admin building
  for(const s of [-1,1]) for(let k = 1; k < 9; k++) bb(0.02, 0.022, 4.16, paint(0xbfb8a6), 14.2 + s*(4.25+0.006), G+0.55+k*0.28, 11.1, root, 0);
  // fire hydrant
  { const hx = -8.8, hz = -0.4; cy(0.13, 0.08, yellow, hx, G, hz, root, 10); cy(0.1, 0.6, yellow, hx, G+0.08, hz, root, 10); add(new THREE.SphereGeometry(0.11, 10, 6, 0, PI*2, 0, PI/2), yellow, hx, G+0.68, hz);
    cx(0.05, 0.32, yellow, hx, G+0.45, hz, root, 8); cz(0.065, 0.16, yellow, hx, G+0.45, hz+0.12, root, 8); }
}});
