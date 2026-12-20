// Refinery — compact US Gulf Coast-style refinery unit on a 50 m x 40 m lot.
// +X = street / front gate, +Z = right side, +Y up. Lot spans x -25..25, z -20..20.
registerVehicle({ id:'refinery', name:'Refinery', nation:'United States', role:'Turns crude oil into fuel', build(K){
  const {THREE, add, box, cyl, plate, paint, M, mats} = K;
  const PI = Math.PI, TAU = PI*2, V = (x,y,z) => new THREE.Vector3(x,y,z), UP = V(0,1,0);
  const team = mats.team;

  // ---------- materials ----------
  const C = {
    gravel: paint(0x8f8b82), gravelD: paint(0x7d7a72), asphalt: paint(0x3e4043), conc: paint(0xbab6ac), concD: paint(0xa39f95),
    white: paint(0xe8e8e3), insul: paint(0xb8bcbe), insulD: M(0x9da2a5), steel: paint(0x5e686c), steelD: M(0x474e52),
    grate: M(0x4c5356), yellow: M(0xd8ab22, {roughness:0.7}), pipeA: paint(0xa3a8ab), pipeB: paint(0x737a7e),
    pipeY: paint(0xc9a227), pipeG: paint(0x5f7c5e), pipeR: paint(0x8e3b2d), heater: paint(0x7c7f80), stack: paint(0x8c8f90),
    soot: M(0x2e2c2a), red: paint(0xb23628), redM: M(0xb23628), tilt: paint(0xd2c8b2), tiltD: M(0xb7ad98), roof: paint(0xcfd0cc),
    coping: M(0x8d9396), line: M(0xeeeeea), lineY: M(0xe2c23a), glass: mats.glass, dark: mats.dark, rubber: mats.rubber,
    chrome: M(0xc4c8cb, {roughness:0.4, metalness:0.3}), tank: paint(0xc9cdd0), cab: paint(0xe9e7e0), cabR: paint(0x8a2b24),
    fence: M(0x9ba1a4, {roughness:0.6}), fabric: new THREE.MeshStandardMaterial({color:0x9ba1a4, transparent:true, opacity:0.2, depthWrite:false, side:THREE.DoubleSide}),
    lamp: mats.lamp, flame: M(0xff7a1a, {emissive:new THREE.Color(0xff5a00), emissiveIntensity:0.9}), flameY: M(0xffd34a, {emissive:new THREE.Color(0xffb000), emissiveIntensity:1}),
    orange: M(0xe86a1c), green: M(0x2f8a4a), wood: paint(0x6b5a44), black: M(0x202224),
  };
  const G0 = 0.15; // top of the lot slab

  // ---------- helpers ----------
  const blk = (x0,x1,y0,y1,z0,z1,mat,bev=0) => add(box(x1-x0, y1-y0, z1-z0, bev), mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2);
  const vcyl = (r,y0,y1,x,z,mat,seg=12,rb) => add(cyl(r, rb===undefined?r:rb, y1-y0, seg), mat, x, (y0+y1)/2, z);
  function rod(a,b,r,mat,seg=6){
    const d = b.clone().sub(a), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  function bar(a,b,w,mat,d=w){
    const v = b.clone().sub(a), L = v.length();
    const m = add(new THREE.BoxGeometry(w,L,d), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(UP, v.normalize()); return m;
  }
  function pipe(pts, r, mat, seg=10){
    const P = pts.map(p => V(...p));
    for(let i=0;i<P.length-1;i++) rod(P[i], P[i+1], r, mat, seg);
    for(let i=1;i<P.length-1;i++) add(new THREE.SphereGeometry(r*1.06, seg, 6), mat, P[i].x, P[i].y, P[i].z);
  }
  function ring(x,y,z,R,t,mat,seg=24,arc=TAU,a0=0){
    const g = new THREE.TorusGeometry(R,t,4,seg,arc); g.rotateX(PI/2); if(a0) g.rotateY(-a0);
    return add(g, mat, x, y, z);
  }
  function band(x,z,r,y0,y1,n,mat,gap=0.22){ // segmented sleeve (open arcs) around a vertical cylinder
    const th = TAU/n;
    for(let i=0;i<n;i++) add(new THREE.CylinderGeometry(r,r,y1-y0,6,1,true,i*th+gap/2,th-gap), mat, x, (y0+y1)/2, z);
  }
  function flangeX(x,y,z,r,mat=C.steelD){ const m = add(cyl(r,r,0.08,12), mat, x,y,z); m.rotation.z = PI/2; return m; }
  function flangeZ(x,y,z,r,mat=C.steelD){ const m = add(cyl(r,r,0.08,12), mat, x,y,z); m.rotation.x = PI/2; return m; }
  function hdrumX(x0,x1,y,z,r,mat,seg=18){ // horizontal drum along X with dished heads
    const m = add(cyl(r,r,x1-x0,seg), mat, (x0+x1)/2, y, z); m.rotation.z = PI/2;
    for(const xe of [x0,x1]){ const h = add(new THREE.SphereGeometry(r,seg,8), mat, xe, y, z); h.scale.set(0.45,1,1); }
    return m;
  }
  // straight railing along a polyline of [x,z] points at deck height y
  function rail(pts, y, mat=C.yellow, h=1.05, step=1.5){
    for(let s=0;s<pts.length-1;s++){
      const [ax,az] = pts[s], [bx,bz] = pts[s+1], L = Math.hypot(bx-ax, bz-az), n = Math.max(1, Math.ceil(L/step));
      for(let i=(s?1:0);i<=n;i++){ const t=i/n; blk(ax+(bx-ax)*t-0.03, ax+(bx-ax)*t+0.03, y, y+h, az+(bz-az)*t-0.03, az+(bz-az)*t+0.03, mat); }
      rod(V(ax,y+h,az), V(bx,y+h,bz), 0.03, mat, 5);
      rod(V(ax,y+h*0.52,az), V(bx,y+h*0.52,bz), 0.022, mat, 5);
    }
  }
  // annular platform sector around a vertical axis (angles in the x-z plane, x = cos, z = sin)
  function arcPlat(cx,cz,r0,r1,y,a0,a1,mat=C.grate){
    const s = new THREE.Shape(), n = Math.max(6, Math.ceil((a1-a0)/0.18));
    for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; s[i?'lineTo':'moveTo'](r1*Math.cos(a), r1*Math.sin(a)); }
    for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(r0*Math.cos(a), r0*Math.sin(a)); }
    const g = new THREE.ExtrudeGeometry(s, {depth:0.1, bevelEnabled:false}); g.rotateX(PI/2);
    return add(g, mat, cx, y, cz);
  }
  function arcRail(cx,cz,R,y,a0,a1,mat=C.yellow,h=1.05){
    const n = Math.max(2, Math.ceil((a1-a0)*R/1.4));
    for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; blk(cx+R*Math.cos(a)-0.03, cx+R*Math.cos(a)+0.03, y, y+h, cz+R*Math.sin(a)-0.03, cz+R*Math.sin(a)+0.03, mat); }
    const seg = Math.max(6, Math.ceil((a1-a0)*8));
    ring(cx, y+h, cz, R, 0.03, mat, seg, a1-a0, a0);
    ring(cx, y+h*0.52, cz, R, 0.022, mat, seg, a1-a0, a0);
  }
  // vertical ladder; (px,pz) = centre of the rail plane, (dx,dz) = outward unit direction, standoff = gap back to the wall
  const HOOP_C = 0.281, HOOP_R = 0.36, HOOP_A0 = -Math.acos(0.225/0.36), HOOP_ARC = PI - 2*HOOP_A0;
  function ladder(px,pz,dx,dz,y0,y1,standoff,cage,skip=[],mat=C.yellow){
    const phi = Math.atan2(dx,dz), tx = Math.cos(phi), tz = -Math.sin(phi);
    for(const s of [-1,1]) blk(px+s*0.225*tx-0.03, px+s*0.225*tx+0.03, y0, y1+1.0, pz+s*0.225*tz-0.03, pz+s*0.225*tz+0.03, mat);
    for(let y=y0+0.3; y<y1-0.05; y+=0.34) rod(V(px-0.225*tx,y,pz-0.225*tz), V(px+0.225*tx,y,pz+0.225*tz), 0.018, mat, 4);
    if(standoff > 0.05) for(let y=y0+1.2; y<y1; y+=3.0) for(const s of [-1,1])
      bar(V(px+s*0.225*tx, y, pz+s*0.225*tz), V(px+s*0.225*tx-dx*standoff, y, pz+s*0.225*tz-dz*standoff), 0.05, C.steelD);
    if(!cage || y1-y0 < 3) return;
    const cx = px+dx*HOOP_C, cz = pz+dz*HOOP_C, yc0 = y0+2.3, hoops = [];
    for(let y=yc0; y<=y1+0.95; y+=0.9){ if(skip.some(s => Math.abs(y-s) < 0.55 && y < y1-0.3)) continue; hoops.push(y); }
    for(const y of hoops){
      const g = new THREE.TorusGeometry(HOOP_R, 0.022, 4, 10, HOOP_ARC); g.rotateZ(HOOP_A0); g.rotateX(PI/2); g.rotateY(phi);
      add(g, mat, cx, y, cz);
    }
    if(hoops.length < 2) return;
    // vertical cage straps, broken where the cage meets a platform
    let runs = [[hoops[0]]];
    for(let i=1;i<hoops.length;i++){ if(hoops[i]-hoops[i-1] > 1.0) runs.push([hoops[i]]); else runs[runs.length-1].push(hoops[i]); }
    for(const r of runs){ if(r.length < 2) continue;
      for(const deg of [15,55,90,125,165]){ const a = deg*PI/180, ox = HOOP_R*Math.cos(a), oy = HOOP_R*Math.sin(a);
        const sx = cx + ox*tx + oy*dx, sz = cz + ox*tz + oy*dz;
        blk(sx-0.025, sx+0.025, r[0], r[r.length-1], sz-0.025, sz+0.025, mat); }
    }
  }
  // inclined stair along X (from xa at ya to xb at yb), z between z0 and z1
  function stairX(xa,ya,xb,yb,z0,z1,mat=C.steel){
    const n = Math.max(3, Math.round(Math.abs(yb-ya)/0.22));
    for(const z of [z0,z1]) bar(V(xa,ya,z), V(xb,yb,z), 0.08, mat, 0.04);
    for(let i=1;i<n;i++){ const t=i/n; blk(xa+(xb-xa)*t-0.14, xa+(xb-xa)*t+0.14, ya+(yb-ya)*t-0.03, ya+(yb-ya)*t+0.02, z0, z1, C.grate); }
    for(const z of [z0,z1]){
      for(const t of [0.08,0.5,0.92]) blk(xa+(xb-xa)*t-0.03, xa+(xb-xa)*t+0.03, ya+(yb-ya)*t, ya+(yb-ya)*t+1.0, z-0.03, z+0.03, C.yellow);
      rod(V(xa+(xb-xa)*0.08, ya+(yb-ya)*0.08+1.0, z), V(xa+(xb-xa)*0.92, ya+(yb-ya)*0.92+1.0, z), 0.03, C.yellow, 5);
    }
  }
  // simple light pole
  function lightPole(x,z,h,dirx,dirz,y0=G0){
    vcyl(0.25, y0, y0+0.5, x, z, C.conc, 8);
    vcyl(0.07, y0+0.5, y0+h, x, z, C.fence, 8, 0.1);
    bar(V(x, y0+h-0.1, z), V(x+dirx*1.3, y0+h-0.1, z+dirz*1.3), 0.07, C.fence);
    blk(x+dirx*1.3-0.3, x+dirx*1.3+0.3, y0+h-0.28, y0+h-0.08, z+dirz*1.3-0.2, z+dirz*1.3+0.2, C.coping);
    blk(x+dirx*1.3-0.24, x+dirx*1.3+0.24, y0+h-0.32, y0+h-0.27, z+dirz*1.3-0.15, z+dirz*1.3+0.15, C.lamp);
  }

  // =====================================================================
  // 1. LOT
  // =====================================================================
  blk(-25, 25, 0, G0, -20, 20, C.gravel);
  // asphalt: truck lane from the front gate + front yard / parking
  plate([[6.5,4.4],[12.5,4.4],[12.5,-10],[25,-10],[25,13.8],[6.5,13.8]], G0, G0+0.04, C.asphalt, undefined, 0);
  // concrete pads: process unit, pipe-rack strip, control building walk
  plate([[-23.6,-2.0],[6.3,-2.0],[6.3,19.3],[-23.6,19.3]], G0, G0+0.07, C.conc, undefined, 0);
  plate([[-23.2,-8.3],[12.7,-8.3],[12.7,-2.0],[-23.2,-2.0]], G0, G0+0.06, C.concD, undefined, 0);
  plate([[13.6,-19.3],[24.4,-19.3],[24.4,-10.2],[13.6,-10.2]], G0, G0+0.1, C.conc, undefined, 0);
  const PAD = G0+0.07, RACKPAD = G0+0.06, ASPH = G0+0.04, WALK = G0+0.1;
  // lane markings
  for(let x=7.5; x<24; x+=3) blk(x, x+1.6, ASPH, ASPH+0.01, 9.05, 9.2, C.lineY);
  blk(23.2, 23.6, ASPH, ASPH+0.01, 4.6, 13.6, C.line); // stop bar at the gate

  // =====================================================================
  // 2. TANK FARM (4 white external floating-roof tanks in a concrete bund)
  // =====================================================================
  const BX0 = -23.6, BX1 = 11.6, BZ0 = -19.3, BZ1 = -8.7, BH = 1.45;
  blk(BX0+0.3, BX1-0.3, G0, G0+0.03, BZ0+0.3, BZ1-0.3, C.gravelD);
  blk(BX0, BX1, G0, BH, BZ0, BZ0+0.3, C.conc); blk(BX0, BX1, G0, BH, BZ1-0.3, BZ1, C.conc);
  blk(BX0, BX0+0.3, G0, BH, BZ0+0.3, BZ1-0.3, C.conc); blk(BX1-0.3, BX1, G0, BH, BZ0+0.3, BZ1-0.3, C.conc);
  for(const bx of [-14.4, 2.4]){ // step-over stairs across the bund wall
    for(const [s,zw] of [[1,BZ1],[-1,BZ1-0.3]]) for(let i=0;i<4;i++){ const y=G0+0.33*(i+1); blk(bx-0.5, bx+0.5, y-0.06, y, zw+s*(1.2-0.3*i)-0.15, zw+s*(1.2-0.3*i)+0.15, C.grate); }
    for(const [s,zw] of [[1,BZ1],[-1,BZ1-0.3]]) for(const xs of [bx-0.5,bx+0.5]) bar(V(xs,G0,zw+s*1.35), V(xs,BH,zw), 0.05, C.steel, 0.12);
    blk(bx-0.55, bx+0.55, BH, BH+0.05, BZ1-0.45, BZ1+0.15, C.grate);
    for(const xs of [bx-0.5,bx+0.5]) rail([[xs,BZ1-1.4],[xs,BZ1+1.1]], BH, C.yellow, 0.95, 1.3);
  }
  const TANKS = [-18.6, -10.2, -1.8, 6.6], TZ = -14.0, TR = 3.5, TY0 = G0+0.3, TH = 8.0, TTOP = TY0+TH;
  const shellMat = C.white.clone(); shellMat.side = THREE.DoubleSide; shellMat.userData.ao = true;
  TANKS.forEach((cx, ti) => {
    vcyl(TR+0.3, G0+0.03, TY0, cx, TZ, C.conc, 28);
    add(new THREE.CylinderGeometry(TR, TR, TH, 32, 1, true), shellMat, cx, TY0+TH/2, TZ);
    for(const y of [TY0+2.0, TY0+4.0, TY0+6.0]) ring(cx, y, TZ, TR+0.01, 0.022, C.insulD, 32);
    ring(cx, TTOP, TZ, TR, 0.07, C.white, 32);          // top angle
    ring(cx, TTOP-0.55, TZ, TR+0.16, 0.13, C.white, 32); // wind girder
    band(cx, TZ, TR+0.025, TTOP-2.1, TTOP-1.2, 8, team, 0.2);
    // floating roof deck sitting a little below the rim
    const ry = TTOP-1.05;
    vcyl(TR-0.06, ry-0.25, ry, cx, TZ, C.insul, 32);
    ring(cx, ry, TZ, TR-0.1, 0.05, C.dark, 32);   // rim seal
    vcyl(0.35, ry, ry+0.25, cx+0.9, TZ-0.6, C.steel, 10);  // centre vent
    vcyl(0.22, ry, ry+0.18, cx-1.4, TZ+1.1, C.steelD, 8);  // emergency drain
    vcyl(0.25, ry, ry+0.35, cx+1.8, TZ+1.6, C.pipeB, 8);   // vent
    // gauge pole and foam pourers
    vcyl(0.09, ry-0.2, TTOP+1.1, cx+TR*Math.cos(2.95)*0.93, TZ+TR*Math.sin(2.95)*0.93, C.steelD, 8);
    for(const a of [0.4, 2.0, 3.7, 5.2]){ const fx = cx+(TR+0.25)*Math.cos(a), fz = TZ+(TR+0.25)*Math.sin(a); blk(fx-0.2, fx+0.2, TTOP-0.4, TTOP+0.05, fz-0.2, fz+0.2, C.redM); }
    // spiral stair up the shell (rises anticlockwise from a0 to a1)
    const a0 = 0.30, a1 = 2.75, nS = 28, rise = (TTOP-(G0+0.03))/nS;
    const posts = [];
    for(let i=0;i<nS;i++){
      const a = a0+(a1-a0)*(i+0.5)/nS, y = G0+0.03+rise*(i+1);
      const st = add(new THREE.BoxGeometry(0.9, 0.05, 0.3), C.grate, cx+(TR+0.45)*Math.cos(a), y-0.025, TZ+(TR+0.45)*Math.sin(a));
      st.rotation.y = -a;
      if(i%2===0 || i===nS-1) posts.push([a,y]);
    }
    for(let i=0;i<posts.length;i++){
      const [a,y] = posts[i], ox = cx+(TR+0.88)*Math.cos(a), oz = TZ+(TR+0.88)*Math.sin(a);
      blk(ox-0.03, ox+0.03, y, y+1.0, oz-0.03, oz+0.03, C.yellow);
      if(i){ const [pa,py] = posts[i-1], qx = cx+(TR+0.88)*Math.cos(pa), qz = TZ+(TR+0.88)*Math.sin(pa);
        rod(V(qx,py+1.0,qz), V(ox,y+1.0,oz), 0.03, C.yellow, 5);
        rod(V(qx,py-0.05,qz), V(ox,y-0.05,oz), 0.04, C.steel, 4); }
    }
    // landing at the top of the stair, with the rolling ladder down onto the roof
    const la = a1+0.12, lx = cx+(TR+0.2)*Math.cos(la), lz = TZ+(TR+0.2)*Math.sin(la);
    const land = add(new THREE.BoxGeometry(1.6, 0.08, 1.6), C.grate, lx, TTOP+0.04, lz); land.rotation.y = -la;
    const ox = Math.cos(la), oz = Math.sin(la), tx = -Math.sin(la), tz = Math.cos(la);
    const lp = (u,v) => [lx+ox*u+tx*v, lz+oz*u+tz*v];
    rail([lp(0.75,-0.75), lp(0.75,0.75), lp(-0.6,0.75)], TTOP+0.08, C.yellow, 1.0, 1.0);
    const r0 = V(lx-ox*0.55, TTOP+0.08, lz-oz*0.55), r1 = V(cx+ox*0.6, ry, TZ+oz*0.6);
    for(const s of [-1,1]) rod(V(r0.x+tx*0.3*s, r0.y, r0.z+tz*0.3*s), V(r1.x+tx*0.3*s, r1.y+0.05, r1.z+tz*0.3*s), 0.035, C.steel, 5);
    for(let k=1;k<10;k++){ const t=k/10, p = r0.clone().lerp(r1, t); rod(V(p.x-tx*0.3, p.y, p.z-tz*0.3), V(p.x+tx*0.3, p.y, p.z+tz*0.3), 0.02, C.steel, 4); }
    for(const s of [-1,1]) vcyl(0.09, ry, ry+0.18, r1.x+tx*0.3*s, r1.z+tz*0.3*s, C.dark, 8); // ladder wheels on the deck track
    // side-entry mixer and level gauge
    const mx = cx+(TR)*Math.cos(-0.9), mz = TZ+(TR)*Math.sin(-0.9);
    const mix = add(cyl(0.28,0.28,0.9,10), C.pipeG, mx+0.35*Math.cos(-0.9), G0+1.2, mz+0.35*Math.sin(-0.9)); mix.rotation.z = PI/2; mix.rotation.y = 0.9;
    // product line: shell nozzle -> over the bund wall -> riser up to the rack
    const px = cx+TR*Math.cos(1.31)+0.05, pz0 = TZ+TR*Math.sin(1.31);
    pipe([[px,G0+1.0,pz0-0.05],[px,G0+1.0,-10.1],[px,G0+1.95,-10.1],[px,G0+1.95,-6.95],[px,4.68,-6.95]], 0.16, C.pipeB, 10);
    flangeZ(px, G0+1.0, pz0+0.05, 0.28);
    blk(px-0.22, px+0.22, G0+1.65, G0+2.25, -9.35, -9.0, C.pipeG); // valve body
    ring(px, G0+2.45, -9.17, 0.22, 0.025, C.redM, 12);            // hand wheel
    bar(V(px,G0+2.25,-9.17), V(px,G0+2.45,-9.17), 0.04, C.steelD);
    blk(px-0.3, px+0.3, G0+0.03, G0+0.84, -10.4, -9.8, C.conc);    // pipe sleeper
    // tank number plate in team colour
    const nx = cx+(TR+0.03)*Math.cos(1.0), nz = TZ+(TR+0.03)*Math.sin(1.0);
    const np = add(new THREE.BoxGeometry(0.06, 0.9, 1.4), team, nx, TY0+0.9, nz); np.rotation.y = -1.0;
  });

  // =====================================================================
  // 3. MAIN PIPE RACK (8 steel bents, two tiers, many lines) + fin-fan air coolers on top
  // =====================================================================
  const BENTS = [-21, -16.5, -12, -7.5, -3, 1.5, 6, 10.5], RZ0 = -7.4, RZ1 = -3.2, T1 = 4.5, T2 = 6.8;
  for(const x of BENTS){
    for(const z of [RZ0, RZ1]){
      blk(x-0.35, x+0.35, RACKPAD, RACKPAD+0.4, z-0.35, z+0.35, C.conc);
      blk(x-0.24, x+0.24, RACKPAD+0.4, RACKPAD+0.45, z-0.24, z+0.24, C.steelD);
      blk(x-0.15, x+0.15, RACKPAD+0.45, T2, z-0.15, z+0.15, C.steel);
    }
    blk(x-0.15, x+0.15, T1-0.3, T1, RZ0-0.25, RZ1+0.25, C.steel);
    blk(x-0.15, x+0.15, T2-0.3, T2, RZ0-0.25, RZ1+0.25, C.steel);
    for(const [z,s] of [[RZ0,1],[RZ1,-1]]) bar(V(x, T1-1.0, z+s*0.12), V(x, T1-0.3, z+s*0.85), 0.1, C.steel);
  }
  for(let i=0;i<BENTS.length-1;i++) for(const z of [RZ0, RZ1]) for(const y of [T1-0.15, T2-0.15])
    blk(BENTS[i]+0.15, BENTS[i+1]-0.15, y-0.1, y+0.1, z-0.08, z+0.08, C.steel);
  for(const i of [1, 5]) for(const z of [RZ0, RZ1]){ // vertical X-bracing in two bays
    bar(V(BENTS[i]+0.15, RACKPAD+0.6, z), V(BENTS[i+1]-0.15, T1-0.35, z), 0.09, C.steel);
    bar(V(BENTS[i+1]-0.15, RACKPAD+0.6, z), V(BENTS[i]+0.15, T1-0.35, z), 0.09, C.steel);
  }
  const RX0 = -21.9, RX1 = 10.8;
  const TIER1 = [[-6.95,0.18,C.pipeA],[-6.4,0.3,C.pipeB],[-5.75,0.25,C.pipeA],[-5.2,0.14,C.pipeY],[-4.75,0.2,C.pipeG],[-4.15,0.34,C.pipeA],[-3.55,0.14,C.pipeR]];
  const TIER2 = [[-6.9,0.14,C.pipeY],[-6.35,0.22,C.pipeA],[-5.6,0.3,C.pipeB],[-4.8,0.2,C.pipeA],[-4.15,0.16,C.pipeG],[-3.6,0.12,C.pipeA]];
  const rackPipe = (z,r,mat,y,xa,xb) => { const m = add(cyl(r,r,xb-xa,12), mat, (xa+xb)/2, y+r, z); m.rotation.z = PI/2; return m; };
  TIER1.forEach(([z,r,mat],i) => {
    const xb = i===2 ? 11.8 : i===4 ? 11.4 : i===5 ? 11.0 : RX1;
    rackPipe(z, r, mat, T1, RX0, xb);
    for(const x of BENTS) blk(x-0.12, x+0.12, T1, T1+0.06, z-0.08, z+0.08, C.steelD); // pipe shoes
    if(i!==2 && i!==4 && i!==5) flangeX(RX1+0.04, T1+r, z, r*1.35);
  });
  TIER2.forEach(([z,r,mat]) => { rackPipe(z, r, mat, T2, RX0, RX1); for(const x of BENTS) blk(x-0.12, x+0.12, T2, T2+0.06, z-0.08, z+0.08, C.steelD); flangeX(RX0-0.04, T2+r, z, r*1.35); });
  for(const [z,r] of TIER1) flangeX(RX0-0.04, T1+r, z, r*1.35);
  // expansion loop on one tier-2 line (rises over the fin fans' gap)
  // cable tray on the street side of the rack
  blk(RX0+0.1, RX1, T1+1.05, T1+1.15, RZ1+0.25, RZ1+0.85, C.steelD);
  blk(RX0+0.1, RX1, T1+1.15, T1+1.3, RZ1+0.82, RZ1+0.86, C.steelD);
  for(const x of BENTS) bar(V(x, T1+1.1, RZ1+0.15), V(x, T1+1.1, RZ1+0.86), 0.08, C.steel);
  // fin-fan air coolers on three bays
  const FY0 = T2, FY1 = 8.3;
  for(const x of [-16.5,-12,-7.5,-3]) for(const z of [RZ0,RZ1]) blk(x-0.12, x+0.12, FY0, FY1, z-0.12, z+0.12, C.steel);
  for(let b=0;b<3;b++){
    const xa = [-16.5,-12,-7.5][b], xb = xa+4.5, cx = xa+2.25;
    for(const z of [RZ0, RZ1]) blk(xa+0.12, xb-0.12, FY1-0.25, FY1, z-0.1, z+0.1, C.steel);
    blk(xa+0.45, xb-0.45, FY1, FY1+0.45, RZ0-0.05, RZ1+0.05, C.pipeA);               // tube bundle
    for(let k=1;k<7;k++) blk(xa+0.45, xb-0.45, FY1+0.45, FY1+0.47, RZ0+k*0.6-0.03, RZ0+k*0.6+0.03, C.steelD);
    for(const xe of [xa+0.3, xb-0.3]) blk(xe-0.15, xe+0.15, FY1-0.1, FY1+0.95, RZ0, RZ1, C.steel); // headers
    for(const xe of [xa+0.3, xb-0.3]) for(let k=0;k<6;k++) vcyl(0.05, FY1+0.95, FY1+1.03, xe, RZ0+0.35+k*0.7, C.steelD, 6); // plugs
    blk(xa+0.5, xb-0.5, FY1+0.47, FY1+1.0, RZ0+0.1, RZ1-0.1, C.steel, 0.05);          // plenum
    for(const fx of [cx-1.05, cx+1.05]){
      add(new THREE.CylinderGeometry(0.92,0.92,0.6,20,1,true), C.steelD, fx, FY1+1.3, (RZ0+RZ1)/2);
      vcyl(0.88, FY1+1.0, FY1+1.04, fx, (RZ0+RZ1)/2, C.black, 20);
      for(const a of [0.3, 0.3+PI/3, 0.3+2*PI/3]){ const bl = add(new THREE.BoxGeometry(1.6, 0.03, 0.2), C.coping, fx, FY1+1.08, (RZ0+RZ1)/2); bl.rotation.y = a + b; }
      vcyl(0.14, FY1+1.0, FY1+1.25, fx, (RZ0+RZ1)/2, C.steelD, 10);
      ring(fx, FY1+1.6, (RZ0+RZ1)/2, 0.92, 0.05, C.steel, 20);
    }
  }
  // fin-fan maintenance walkway on the street side
  blk(-16.5, -3.0, FY1-0.05, FY1+0.05, RZ1+0.15, RZ1+1.05, C.grate);
  for(const x of [-16.5,-12,-7.5,-3]) bar(V(x, FY1-0.05, RZ1+0.12), V(x, FY1-0.05, RZ1+1.05), 0.12, C.steel);
  rail([[-16.4,RZ1+1.02],[-3.1,RZ1+1.02]], FY1+0.05, C.yellow, 1.05, 1.5);
  ladder(-3.0+0.15+0.4, RZ1+0.6, 1, 0, RACKPAD+0.45, FY1, 0.4, true);

  // =====================================================================
  // 4. DISTILLATION COLUMNS
  // =====================================================================
  function column(x, z, r, H, la, plats, team_){
    const dx = Math.cos(la), dz = Math.sin(la);
    vcyl(r+0.6, PAD, PAD+0.55, x, z, C.conc, 8);
    const y0 = PAD+0.55, yS = H - r*0.5;
    vcyl(r, y0, y0+2.6, x, z, C.steel, 24);  // skirt
    blk(x-dx*(r+0.02)-0.35, x-dx*(r+0.02)+0.35, y0+0.2, y0+1.4, z-dz*(r+0.02)-0.35, z-dz*(r+0.02)+0.35, C.dark); // skirt access opening
    vcyl(r+0.03, y0+2.6, y0+2.75, x, z, C.steelD, 24);
    vcyl(r, y0+2.75, yS, x, z, C.insul, 24);
    const head = add(new THREE.SphereGeometry(r, 24, 8, 0, TAU, 0, PI/2), C.insul, x, yS, z); head.scale.y = 0.5;
    for(let y=y0+4.5; y<yS-0.5; y+=2.4) ring(x, y, z, r+0.012, 0.03, C.insulD, 28);
    if(team_) band(x, z, r+0.03, H-6.0, H-4.6, 6, team, 0.25);
    // platforms with railings and brackets
    const allP = plats.concat([yS-0.05]);
    allP.forEach((py,i) => {
      const top = i === allP.length-1;
      const A0 = top ? 0 : la-2.1, A1 = top ? TAU : la+2.1, R1 = r+1.15;
      arcPlat(x, z, top ? r*0.55 : r, R1, py, A0, A1);
      arcRail(x, z, R1-0.06, py, A0+(top?0:0.02), A1-(top?0.001:0.02));
      if(!top) for(const a of [A0+0.2, A1-0.2]){ const ca=Math.cos(a), sa=Math.sin(a);
        rail([[x+(r+0.05)*ca, z+(r+0.05)*sa],[x+(R1-0.06)*ca, z+(R1-0.06)*sa]], py, C.yellow, 1.05, 2); }
      for(const a of top ? [0.5,2.6,4.7] : [la-1.4, la+1.4]){ const ca=Math.cos(a), sa=Math.sin(a);
        bar(V(x+r*ca, py-1.0, z+r*sa), V(x+(R1-0.15)*ca, py-0.1, z+(R1-0.15)*sa), 0.08, C.steel); }
    });
    // caged ladder running the full height on the 'la' side
    ladder(x+dx*(r+0.4), z+dz*(r+0.4), dx, dz, PAD+0.55, yS-0.05, 0.4, true, allP);
    // nozzles with flanges
    const noz = [[0.2, 0.18], [0.45, -1.1], [0.62, 2.6], [0.8, 1.6], [0.33, 3.4]];
    for(const [f, a] of noz){ const y = y0+3+(yS-y0-3)*f, ca=Math.cos(la+a), sa=Math.sin(la+a);
      const n = rod(V(x+r*ca*0.95, y, z+r*sa*0.95), V(x+(r+0.45)*ca, y, z+(r+0.45)*sa), 0.12, C.pipeA, 8);
      const fl = add(cyl(0.22,0.22,0.1,10), C.pipeB, x+(r+0.45)*ca, y, z+(r+0.45)*sa); fl.quaternion.copy(n.quaternion); }
    // davit on the head
    const dav = la+PI*0.75, dvx = x+r*0.5*Math.cos(dav), dvz = z+r*0.5*Math.sin(dav);
    bar(V(dvx, yS, dvz), V(dvx, H+2.4, dvz), 0.14, C.yellow);
    bar(V(dvx, H+2.3, dvz), V(dvx+(r+1.0)*Math.cos(dav), H+2.3, dvz+(r+1.0)*Math.sin(dav)), 0.12, C.yellow);
    rod(V(dvx+(r+0.95)*Math.cos(dav), H+2.25, dvz+(r+0.95)*Math.sin(dav)), V(dvx+(r+0.95)*Math.cos(dav), H+1.6, dvz+(r+0.95)*Math.sin(dav)), 0.02, C.dark, 4);
    // relief valve and vent on the head
    const rvx = x+r*0.35*Math.cos(la+1.4), rvz = z+r*0.35*Math.sin(la+1.4);
    vcyl(0.1, H-0.1, H+1.2, rvx, rvz, C.pipeA, 8);
    blk(rvx-0.18, rvx+0.18, H+0.45, H+0.8, rvz-0.18, rvz+0.18, C.redM);
    return {y0, yS};
  }
  const C1 = {x:-16.2, z:4.5, r:1.7, H:30}, C2 = {x:-9.5, z:4.5, r:1.25, H:24}, C3 = {x:-4.0, z:5.6, r:0.85, H:18};
  column(C1.x, C1.z, C1.r, C1.H, 0, [6.5, 11.5, 16.5, 21.5], true);
  column(C2.x, C2.z, C2.r, C2.H, 0, [6.5, 11.5, 16.5], true);
  column(C3.x, C3.z, C3.r, C3.H, PI/2, [6.5, 12.0], false);
  // bridge walkway C1 <-> C2 at 16.5
  blk(C1.x+C1.r+1.05, C2.x-C2.r-1.05, 16.4, 16.5, C1.z+1.2, C1.z+2.0, C.grate);
  for(const z of [C1.z+1.2, C1.z+2.0]) blk(C1.x+C1.r+1.05, C2.x-C2.r-1.05, 16.2, 16.4, z-0.06, z+0.06, C.steel);
  rail([[C1.x+C1.r+1.05, C1.z+1.98],[C2.x-C2.r-1.05, C1.z+1.98]], 16.5, C.yellow, 1.05, 1.5);
  rail([[C1.x+C1.r+1.05, C1.z+1.22],[C2.x-C2.r-1.05, C1.z+1.22]], 16.5, C.yellow, 1.05, 1.5);
  // overhead vapour lines: column top -> down beside the column -> across to the fin-fan inlet headers
  const vap = (c, hx, r) => {
    const zo = c.z - c.r - 1.6;
    pipe([[c.x, c.H-0.05, c.z],[c.x, c.H+0.7, c.z],[c.x, c.H+0.7, zo],[c.x, 10.9, zo],[c.x, 10.9, -5.3],[hx, 10.9, -5.3],[hx, FY1+0.95, -5.3]], r, C.pipeA, 12);
    for(let y=c.H-3; y>11.5; y-=4.5) bar(V(c.x, y, zo+r), V(c.x, y, c.z-c.r), 0.1, C.steel); // pipe clips back to the shell
    // support post for the overhead run where it crosses the rack edge
    bar(V(c.x, T2, RZ1+0.0), V(c.x, 10.9-r, RZ1+0.0), 0.14, C.steel);
  };
  vap(C1, -16.2, 0.32); vap(C2, -11.7, 0.26); vap(C3, -7.2, 0.2);
  // feed lines from the rack into the columns, on T-supports
  for(const c of [C1, C2, C3]){
    const fy = 3.9, zf = c.z - c.r;
    pipe([[c.x+0.6, T1+0.2, RZ1+0.25],[c.x+0.6, fy, RZ1+0.25],[c.x+0.6, fy, zf-0.3],[c.x+0.6, fy, zf+0.1]], 0.15, C.pipeR, 10);
    const sz = (RZ1+zf)/2;
    blk(c.x+0.6-0.12, c.x+0.6+0.12, PAD, fy-0.15, sz-0.12, sz+0.12, C.steel);
    blk(c.x+0.1, c.x+1.1, fy-0.25, fy-0.15, sz-0.12, sz+0.12, C.steel);
    vcyl(0.3, PAD, PAD+0.15, c.x+0.6, sz, C.conc, 8);
  }
  // reboiler beside C1 (horizontal exchanger on legs)
  hdrumX(-21.4, -18.2, 2.0, 8.6, 0.55, C.pipeA);
  for(const x of [-20.8, -18.8]) blk(x-0.2, x+0.2, PAD, 1.5, 8.2, 9.0, C.conc);
  pipe([[-18.5, 2.0, 8.6],[-17.6, 2.0, 8.6],[-17.6, 2.0, C1.z+C1.r-0.05]], 0.2, C.pipeA, 10);
  pipe([[-19.8, 2.5, 8.6],[-19.8, 4.2, 8.6],[-17.0, 4.2, 8.6],[-17.0, 4.2, C1.z+C1.r-0.2]], 0.14, C.pipeA, 8);

  // =====================================================================
  // 5. FIRED HEATER with stack
  // =====================================================================
  const HX = -13.0, HZ = 15.5, HW = 2.5, HD = 2.2, HY0 = 2.6, HY1 = 10.5;
  for(const sx of [-1,1]) for(const sz of [-1,0,1]){
    blk(HX+sx*(HW-0.2)-0.35, HX+sx*(HW-0.2)+0.35, PAD, PAD+0.3, HZ+sz*(HD-0.2)-0.35, HZ+sz*(HD-0.2)+0.35, C.conc);
    blk(HX+sx*(HW-0.2)-0.17, HX+sx*(HW-0.2)+0.17, PAD+0.3, HY0, HZ+sz*(HD-0.2)-0.17, HZ+sz*(HD-0.2)+0.17, C.steel);
  }
  blk(HX-HW, HX+HW, HY0-0.25, HY0, HZ-HD, HZ+HD, C.steelD);
  blk(HX-HW, HX+HW, HY0, HY1, HZ-HD, HZ+HD, C.heater, 0.06);
  for(let i=0;i<=5;i++){ const x = HX-HW+0.1+i*(2*HW-0.2)/5;
    for(const z of [HZ-HD-0.04, HZ+HD+0.04]) blk(x-0.07, x+0.07, HY0, HY1, z-0.05, z+0.05, C.steel); }
  for(let i=0;i<=4;i++){ const z = HZ-HD+0.1+i*(2*HD-0.2)/4;
    for(const x of [HX-HW-0.04, HX+HW+0.04]) blk(x-0.05, x+0.05, HY0, HY1, z-0.07, z+0.07, C.steel); }
  for(const y of [4.5, 7.5]){ // peep doors
    for(let i=0;i<4;i++){ const x = HX-HW+0.75+i*1.17; for(const z of [HZ-HD-0.06, HZ+HD+0.06]) blk(x-0.15, x+0.15, y-0.15, y+0.15, z-0.04, z+0.04, C.dark); }
    for(let i=0;i<3;i++){ const z = HZ-HD+0.8+i*1.3; blk(HX+HW+0.02, HX+HW+0.1, y-0.15, y+0.15, z-0.15, z+0.15, C.dark); }
  }
  for(let i=0;i<3;i++) for(const sz of [-1,1]){ // burners under the floor
    const bx = HX-1.5+i*1.5, bz = HZ+sz*0.9;
    vcyl(0.25, HY0-1.05, HY0-0.25, bx, bz, C.steelD, 10); vcyl(0.12, HY0-1.4, HY0-1.05, bx, bz, C.pipeY, 8);
  }
  pipe([[HX-2.0, HY0-1.25, HZ-1.6],[HX+2.0, HY0-1.25, HZ-1.6]], 0.06, C.pipeY, 6);
  for(let i=0;i<3;i++) rod(V(HX-1.5+i*1.5, HY0-1.25, HZ-1.6), V(HX-1.5+i*1.5, HY0-1.25, HZ-0.9), 0.05, C.pipeY, 6);
  // convection section, breeching and stack
  blk(HX-1.6, HX+1.6, HY1, 14.0, HZ-1.4, HZ+1.4, C.heater, 0.05);
  for(const z of [HZ-1.4, HZ+1.4]) blk(HX-1.75, HX+1.75, 11.0, 13.5, z-(z<HZ?0.25:0)+(z<HZ?0:0), z+(z>HZ?0.25:0), C.steel); // return-bend boxes
  K.frustum([[HX-1.6,HZ-1.4],[HX+1.6,HZ-1.4],[HX+1.6,HZ+1.4],[HX-1.6,HZ+1.4]], [[HX-0.8,HZ-0.8],[HX+0.8,HZ-0.8],[HX+0.8,HZ+0.8],[HX-0.8,HZ+0.8]], 14.0, 15.2, C.heater);
  vcyl(0.78, 15.2, 27.0, HX, HZ, C.stack, 18);
  for(const y of [17.5, 20.5]) ring(HX, y, HZ, 0.79, 0.04, C.steelD, 18);
  band(HX, HZ, 0.81, 24.6, 25.6, 6, team, 0.25);
  vcyl(0.84, 26.7, 27.0, HX, HZ, C.soot, 18);
  arcPlat(HX, HZ, 0.78, 1.85, 22.5, 0, TAU); arcRail(HX, HZ, 1.8, 22.5, 0, TAU);
  for(const a of [0.6, 2.7, 4.8]) bar(V(HX+0.78*Math.cos(a), 21.6, HZ+0.78*Math.sin(a)), V(HX+1.7*Math.cos(a), 22.4, HZ+1.7*Math.sin(a)), 0.08, C.steel);
  ladder(HX+0.78+0.4, HZ, 1, 0, 14.45, 22.5, 0.4, true, [22.5]);
  // roof walkway around the convection section and access ladder from grade
  blk(HX-HW, HX+HW, HY1, HY1+0.06, HZ-HD, HZ+HD, C.grate);
  rail([[HX-HW+0.05,HZ-HD+0.05],[HX+HW-0.05,HZ-HD+0.05],[HX+HW-0.05,HZ+HD-0.05],[HX-HW+0.05,HZ+HD-0.05],[HX-HW+0.05,HZ-HD+0.05]], HY1+0.06, C.yellow, 1.05, 1.6);
  ladder(HX+HW+0.4, HZ+0.9, 1, 0, PAD, HY1+0.06, 0.4, true, [HY1]);
  blk(HX+HW, HX+HW+0.85, 6.4, 6.5, HZ-HD, HZ+HD, C.grate); // mid-level peep-door walkway
  rail([[HX+HW+0.82,HZ-HD],[HX+HW+0.82,HZ+HD]], 6.5, C.yellow, 1.05, 1.5);
  for(const z of [HZ-HD+0.3, HZ+HD-0.3]) bar(V(HX+HW, 5.6, z), V(HX+HW+0.8, 6.4, z), 0.08, C.steel);
  // transfer line from heater outlet to the base of C1, and charge line in from the rack
  pipe([[HX-1.2, 3.4, HZ-HD-0.02],[HX-1.2, 3.4, 9.6],[C1.x, 3.4, 9.6],[C1.x, 3.4, C1.z+C1.r-0.05]], 0.24, C.pipeA, 12);
  for(const z of [11.8]){ blk(HX-1.32, HX-1.08, PAD, 3.16, z-0.12, z+0.12, C.steel); blk(HX-1.7, HX-0.7, 3.06, 3.16, z-0.12, z+0.12, C.steel); }
  pipe([[HX+1.2, T1+0.2, RZ1+0.3],[HX+1.2, 4.2, RZ1+0.3],[HX+1.2, 4.2, HZ-HD-0.6],[HX+1.2, 4.2, HZ-HD+0.02]], 0.17, C.pipeB, 10);
  for(const z of [0.5, 7.5]){ blk(HX+1.08, HX+1.32, PAD, 4.03, z-0.12, z+0.12, C.steel); blk(HX+0.6, HX+1.8, 3.93, 4.03, z-0.12, z+0.12, C.steel); }

  // =====================================================================
  // 6. FLARE: lattice derrick with riser, tip and pilot flame
  // =====================================================================
  const FX = -20.6, FZ = 16.2, FB = 2.0, FT = 0.6, FH = 37.0;
  const half = y => FB - (FB-FT)*(y-PAD)/(FH-PAD);
  const corner = (y,i) => { const h = half(y), sx = (i===0||i===3)?-1:1, sz = (i<2)?-1:1; return V(FX+sx*h, y, FZ+sz*h); };
  for(let i=0;i<4;i++){ const p = corner(PAD,i); blk(p.x-0.4, p.x+0.4, PAD, PAD+0.4, p.z-0.4, p.z+0.4, C.conc); }
  for(let i=0;i<4;i++) bar(corner(PAD+0.4,i), corner(FH,i), 0.2, C.steel);
  const LV = 9, levels = []; for(let k=0;k<=LV;k++) levels.push(PAD+0.4+(FH-PAD-0.4)*k/LV);
  for(let k=1;k<=LV;k++) for(let i=0;i<4;i++) bar(corner(levels[k],i), corner(levels[k],(i+1)%4), 0.1, k>=LV-1?C.redM:C.steel);
  for(let k=0;k<LV;k++) for(let i=0;i<4;i++){
    const mat = k>=LV-2 ? C.redM : C.steel;
    bar(corner(levels[k],i), corner(levels[k+1],(i+1)%4), 0.08, mat);
    bar(corner(levels[k],(i+1)%4), corner(levels[k+1],i), 0.08, mat);
  }
  vcyl(0.42, PAD, FH+1.6, FX, FZ, C.pipeA, 14);
  vcyl(0.75, PAD, PAD+0.5, FX, FZ, C.conc, 10);
  for(const k of [3,5,7]) for(const i of [0,1]) bar(corner(levels[k],i), corner(levels[k],i+2), 0.07, C.steel); // riser guides
  band(FX, FZ, 0.45, 31.0, 32.6, 4, team, 0.3);
  vcyl(0.62, FH+1.6, FH+3.4, FX, FZ, C.soot, 14, 0.5);    // flare tip
  ring(FX, FH+3.4, FZ, 0.62, 0.06, C.soot, 14);
  add(new THREE.ConeGeometry(0.58, 2.6, 10), C.flame, FX, FH+4.7, FZ);
  add(new THREE.ConeGeometry(0.32, 1.8, 8), C.flameY, FX+0.05, FH+4.3, FZ);
  for(const a of [0.8, 2.4]) rod(V(FX+0.47*Math.cos(a), PAD+0.5, FZ+0.47*Math.sin(a)), V(FX+0.47*Math.cos(a), FH+3.0, FZ+0.47*Math.sin(a)), 0.045, C.pipeY, 5); // pilot gas lines
  // top platform with railing and team toe plates
  blk(FX-1.3, FX+1.3, FH, FH+0.1, FZ-1.3, FZ+1.3, C.grate);
  rail([[FX-1.25,FZ-1.25],[FX+1.25,FZ-1.25],[FX+1.25,FZ+1.25],[FX-1.25,FZ+1.25],[FX-1.25,FZ-1.25]], FH+0.1, C.yellow, 1.05, 1.3);
  for(const [x0,x1,z0,z1] of [[FX-1.3,FX+1.3,FZ-1.3,FZ-1.22],[FX-1.3,FX+1.3,FZ+1.22,FZ+1.3],[FX-1.3,FX-1.22,FZ-1.22,FZ+1.22],[FX+1.22,FX+1.3,FZ-1.22,FZ+1.22]]) blk(x0,x1,FH+0.1,FH+0.45,z0,z1,team);
  for(const sx of [-1,1]) for(const sz of [-1,1]) blk(FX+sx*1.25-0.1, FX+sx*1.25+0.1, FH+1.15, FH+1.35, FZ+sz*1.25-0.1, FZ+sz*1.25+0.1, C.redM); // obstruction lights
  ladder(FX+0.42+0.4, FZ, 1, 0, PAD, FH, 0.4, true, [FH]);
  // knock-out drum and flare header
  hdrumX(-23.0, -19.0, 1.75, 12.0, 1.0, C.pipeA);
  for(const x of [-22.3, -19.7]){ blk(x-0.25, x+0.25, PAD, 0.95, 11.2, 12.8, C.conc); }
  pipe([[RX0, T2+0.3, -5.6],[-22.4, T2+0.3, -5.6],[-22.4, T2+0.3, 12.0],[-22.4, 2.7, 12.0]], 0.3, C.pipeB, 12);
  for(const z of [0.0, 6.0]){ blk(-22.55, -22.25, PAD, T2, z-0.15, z+0.15, C.steel); blk(-23.0, -21.8, T2-0.15, T2, z-0.15, z+0.15, C.steel); blk(-22.8, -22.0, PAD, PAD+0.3, z-0.4, z+0.4, C.conc); }
  pipe([[FX, 2.7, 12.0],[FX, 3.3, 12.0],[FX, 3.3, FZ-0.4]], 0.28, C.pipeB, 12);
  vcyl(0.35, PAD, 0.75, -19.4, 12.0, C.pipeA, 8); // boot / drain pot

  // =====================================================================
  // 7. HEAT EXCHANGERS (stacked shell-and-tube) and PUMPS
  // =====================================================================
  for(const ez of [1.3, 3.4]){
    for(const ey of [1.25, 2.55]){
      const sh = add(cyl(0.5,0.5,5.0,16), C.pipeA, 1.9, ey, ez); sh.rotation.z = PI/2;
      const ch = add(cyl(0.56,0.56,0.7,16), C.pipeB, 4.75, ey, ez); ch.rotation.z = PI/2;
      flangeX(4.42, ey, ez, 0.64); flangeX(5.1, ey, ez, 0.64);
      const bon = add(new THREE.SphereGeometry(0.56,16,8), C.pipeB, 5.12, ey, ez); bon.scale.set(0.35,1,1);
      const rc = add(new THREE.SphereGeometry(0.5,16,8), C.pipeA, -0.6, ey, ez); rc.scale.set(0.4,1,1);
      flangeX(-0.6, ey, ez, 0.58);
    }
    for(const x of [0.2, 3.6]){ blk(x-0.25, x+0.25, PAD, 0.85, ez-0.55, ez+0.55, C.conc); blk(x-0.2, x+0.2, 1.65, 2.15, ez-0.3, ez+0.3, C.steel); }
    for(const x of [1.0, 3.0]) vcyl(0.15, 1.7, 2.1, x, ez, C.pipeA, 8); // shell-to-shell nozzles
    for(const x of [4.6, 4.95]) vcyl(0.13, 2.9, 3.25, x, ez, C.pipeB, 8);
    flangeZ(4.6, 3.3, ez, 0.01, C.steelD);
    pipe([[4.6, 3.2, ez],[4.6, 3.8, ez],[4.6, 3.8, RZ1+0.25+ (ez-1.3)*0.15],[4.6, T1+0.15, RZ1+0.25+(ez-1.3)*0.15]], 0.13, C.pipeB, 8);
    pipe([[0.2, 2.9, ez],[0.2, 3.55, ez],[0.2, 3.55, -1.6],[-0.6, 3.55, -1.6],[-0.6, T1+0.14, -1.6]], 0.12, C.pipeA, 8);
  }
  for(const ez of [1.3, 3.4]) vcyl(0.12, 2.9, 3.0, 0.2, ez, C.steelD, 8);
  // tie the exchanger lines into the rack with a small cantilever
  bar(V(-0.6, T1+0.02, -1.6), V(-0.6, T1+0.02, RZ1), 0.14, C.steel);
  bar(V(4.6, T1-0.05, RZ1+0.25), V(4.6, T1-0.05, RZ1+0.65), 0.12, C.steel);
  bar(V(-0.6, PAD, -1.6), V(-0.6, T1-0.1, -1.6), 0.14, C.steel);
  // pumps along the edge of the rack
  for(const x of [-19.5, -14.2, -10.6, -5.6, -1.8, 3.4]){
    const z = -1.1;
    blk(x-0.9, x+0.9, PAD, PAD+0.3, z-0.4, z+0.4, C.conc);
    blk(x-0.85, x+0.85, PAD+0.3, PAD+0.36, z-0.35, z+0.35, C.steelD);
    const mo = add(cyl(0.24,0.24,0.8,12), C.pipeG, x+0.35, PAD+0.65, z); mo.rotation.z = PI/2;
    const cap = add(cyl(0.2,0.24,0.12,12), C.pipeG, x+0.8, PAD+0.65, z); cap.rotation.z = PI/2;
    blk(x-0.15, x+0.05, PAD+0.4, PAD+0.85, z-0.18, z+0.18, C.yellow); // coupling guard
    const pc = add(cyl(0.28,0.28,0.35,12), C.pipeB, x-0.4, PAD+0.68, z); pc.rotation.x = PI/2;
    const suc = add(cyl(0.11,0.11,0.6,8), C.pipeB, x-0.95, PAD+0.68, z); suc.rotation.z = PI/2;
    flangeX(-0.68+x, PAD+0.68, z, 0.18);
    pipe([[x-0.4, PAD+0.95, z],[x-0.4, 3.3, z],[x-0.4, 3.3, -3.55],[x-0.4, T1, -3.55]], 0.1, C.pipeR, 8);
    blk(x-0.55, x-0.25, 2.2, 2.55, z-0.15, z+0.15, C.pipeG); // discharge valve
    blk(x+0.5, x+0.9, PAD, PAD+1.3, z+0.6, z+0.75, C.steelD);   // local start/stop station
    blk(x+0.45, x+0.95, PAD+1.3, PAD+1.6, z+0.55, z+0.8, C.dark);
  }

  // =====================================================================
  // 8. OVERHEAD DRUM STRUCTURE (accumulators on a steel deck)
  // =====================================================================
  const SX = [-1.5, 1.5, 4.5], SZ = [9.7, 17.3], DY = 5.9;
  for(const x of SX) for(const z of SZ){ blk(x-0.3, x+0.3, PAD, PAD+0.3, z-0.3, z+0.3, C.conc); blk(x-0.15, x+0.15, PAD+0.3, DY-0.1, z-0.15, z+0.15, C.steel); }
  for(const z of SZ) for(const y of [3.1, DY-0.25]) blk(SX[0], SX[2], y-0.13, y+0.13, z-0.1, z+0.1, C.steel);
  for(const x of SX) for(const y of [3.1, DY-0.25]) blk(x-0.1, x+0.1, y-0.13, y+0.13, SZ[0]+0.15, SZ[1]-0.15, C.steel);
  for(const x of [SX[0], SX[2]]){ bar(V(x, PAD+0.35, SZ[0]+0.2), V(x, 2.95, 13.5), 0.09, C.steel); bar(V(x, PAD+0.35, SZ[1]-0.2), V(x, 2.95, 13.5), 0.09, C.steel); }
  blk(SX[0]-0.1, SX[2]+0.1, DY-0.12, DY, SZ[0]-0.1, SZ[1]+0.1, C.grate);
  rail([[SX[0]-0.05,SZ[0]-0.05],[SX[2]+0.05,SZ[0]-0.05],[SX[2]+0.05,12.9]], DY, C.yellow, 1.05, 1.5);
  rail([[SX[2]+0.05,14.1],[SX[2]+0.05,SZ[1]+0.05],[SX[0]-0.05,SZ[1]+0.05],[SX[0]-0.05,SZ[0]-0.05]], DY, C.yellow, 1.05, 1.5);
  ladder(SX[2]+0.15+0.4, 13.5, 1, 0, PAD, DY, 0.4, true, [DY]);
  hdrumX(-0.7, 3.6, DY+1.35, 11.7, 1.0, C.pipeA);
  hdrumX(-0.4, 3.3, DY+1.0, 15.4, 0.7, C.pipeA);
  for(const x of [0.0, 2.9]){ blk(x-0.2, x+0.2, DY, DY+0.55, 11.0, 12.4, C.steel); blk(x-0.2, x+0.2, DY, DY+0.35, 14.9, 15.9, C.steel); }
  vcyl(0.3, DY+0.1, DY+0.38, 2.4, 11.7, C.pipeA, 10); // boot
  for(const [x,z,y] of [[0.4,11.7,DY+2.35],[2.6,11.7,DY+2.35],[1.4,15.4,DY+1.7]]){ vcyl(0.12, y-0.1, y+0.35, x, z, C.pipeA, 8); vcyl(0.2, y+0.35, y+0.42, x, z, C.steelD, 10); }
  vcyl(0.09, DY+2.3, DY+3.2, 1.5, 11.7, C.pipeA, 8); blk(1.35, 1.65, DY+2.7, DY+3.0, 11.55, 11.85, C.redM); // PSV
  // vertical vessel and pumps underneath
  vcyl(0.85, PAD+0.4, 4.2, 0.0, 13.5, C.pipeA, 18); vcyl(1.05, PAD, PAD+0.4, 0.0, 13.5, C.conc, 8);
  const vh = add(new THREE.SphereGeometry(0.85,18,6,0,TAU,0,PI/2), C.pipeA, 0.0, 4.2, 13.5); vh.scale.y = 0.45;
  for(const y of [1.8, 3.2]) ring(0, y, 13.5, 0.86, 0.025, C.insulD, 18);
  // drum outlets down to a ground pipe track toward the rack
  pipe([[-1.15, DY+1.35, 11.7],[-1.9, DY+1.35, 11.7],[-1.9, 0.65, 11.7],[-1.9, 0.65, -1.6],[-1.9, T1+0.1, -1.6]], 0.14, C.pipeB, 8);
  for(const z of [8.0, 4.0, 0.5]) blk(-2.25, -1.55, PAD, 0.51, z-0.2, z+0.2, C.conc);
  bar(V(-1.9, T1-0.05, -1.6), V(-1.9, T1-0.05, RZ1), 0.12, C.steel);
  blk(-2.02, -1.78, 1.0, T1-0.1, -1.72, -1.48, C.steel);

  // =====================================================================
  // 9. TRUCK LOADING RACK with canopy, platform, arms and a tanker truck
  // =====================================================================
  const LX0 = 11.0, LX1 = 21.0, LZ0 = 4.6, LZ1 = 13.6, CY = 6.3;
  for(const x of [11.4, 16.0, 20.6]) for(const z of [4.9, 13.3]){
    blk(x-0.35, x+0.35, ASPH, ASPH+0.35, z-0.35, z+0.35, C.conc);
    blk(x-0.17, x+0.17, ASPH+0.35, CY, z-0.17, z+0.17, C.steel);
    if(z > 10) for(let k=0;k<4;k++) blk(x-0.2, x+0.2, ASPH+0.35+k*0.3, ASPH+0.5+k*0.3, z-0.2, z+0.2, k%2?C.line:C.redM); // painted bollard base
  }
  for(const z of [4.9, 13.3]) blk(LX0+0.2, LX1-0.2, CY-0.45, CY, z-0.12, z+0.12, C.steel);
  for(const x of [11.4, 16.0, 20.6]) blk(x-0.12, x+0.12, CY-0.45, CY, LZ0+0.2, LZ1-0.2, C.steel);
  blk(LX0, LX1, CY, CY+0.35, LZ0, LZ1, C.roof, 0.05);
  blk(LX0-0.05, LX1+0.05, CY-0.05, CY+0.5, LZ0-0.05, LZ0+0.05, C.coping);
  blk(LX0-0.05, LX1+0.05, CY-0.05, CY+0.5, LZ1-0.05, LZ1+0.05, C.coping);
  blk(LX0-0.05, LX0+0.05, CY-0.05, CY+0.5, LZ0, LZ1, C.coping); blk(LX1-0.05, LX1+0.05, CY-0.05, CY+0.5, LZ0, LZ1, C.coping);
  for(let i=0;i<4;i++){ const x0 = LX0+0.3+i*2.45; for(const z of [LZ0-0.09, LZ1+0.09]) blk(x0, x0+2.1, CY+0.02, CY+0.4, z-0.03, z+0.03, team); }
  for(const x of [LX0-0.09, LX1+0.09]) for(let i=0;i<3;i++){ const z0 = LZ0+0.35+i*2.95; blk(x-0.03, x+0.03, CY+0.02, CY+0.4, z0, z0+2.6, team); }
  for(const x of [12.6, 15.0, 17.4, 19.8]) { blk(x-0.6, x+0.6, CY-0.12, CY, 9.85, 10.15, C.coping); blk(x-0.55, x+0.55, CY-0.15, CY-0.12, 9.9, 10.1, C.lamp); }
  // loading platform
  const PY = 3.6, PZ0 = 5.2, PZ1 = 7.6, PX0 = 12.4, PX1 = 19.8;
  blk(PX0, PX1, PY-0.12, PY, PZ0, PZ1, C.grate);
  for(const x of [12.6, 15.2, 17.8, 19.6]) for(const z of [5.35, 7.45]) blk(x-0.1, x+0.1, ASPH, PY-0.12, z-0.1, z+0.1, C.steel);
  for(const z of [PZ0, PZ1]) blk(PX0, PX1, PY-0.35, PY-0.12, z-0.06, z+0.06, C.steel);
  rail([[PX0+0.05,PZ1-0.05],[PX0+0.05,PZ0+0.05],[PX1-0.05,PZ0+0.05],[PX1-0.05,5.8]], PY, C.yellow, 1.05, 1.5);
  rail([[PX0+0.05,PZ1-0.05],[12.9,PZ1-0.05]], PY, C.yellow, 1.05, 1.5);
  rail([[15.6,PZ1-0.05],[19.75,PZ1-0.05],[19.75,6.7]], PY, C.yellow, 1.05, 1.5);
  stairX(PX1, PY, 23.1, ASPH, 5.75, 6.65);
  // product lines: from the rack along a small branch rack onto the platform
  for(const z of [-1.0, 2.8]){ for(const x of [10.8, 12.3]){ blk(x-0.3, x+0.3, G0, G0+0.3, z-0.3, z+0.3, C.conc); blk(x-0.1, x+0.1, G0+0.3, T1, z-0.1, z+0.1, C.steel); } blk(10.6, 12.5, T1-0.2, T1, z-0.1, z+0.1, C.steel); }
  const prod = [[11.0, 0.34, C.pipeA, -4.15, 5.45],[11.4, 0.2, C.pipeG, -4.75, 5.85],[11.8, 0.25, C.pipeA, -5.75, 6.25]];
  for(const [x, r, mat, z0, zp] of prod){
    pipe([[x-0.01, T1+r, z0],[x, T1+r, z0],[x, T1+r, zp],[x, PY+r+0.06, zp],[17.0+ (x-11)*1.5, PY+r+0.06, zp]], r*0.6, mat, 10);
    for(const xs of [13.5, 16.0]) blk(xs-0.1, xs+0.1, PY, PY+0.06, zp-0.12, zp+0.12, C.steelD);
  }
  // loading arms over the trailer hatches, with counterweights
  for(const [ax, az] of [[13.5, 5.85],[16.0, 6.25]]){
    const ry = PY+0.06+0.25;
    vcyl(0.12, ry, 5.3, ax, az, C.pipeA, 10);
    add(new THREE.SphereGeometry(0.18, 10, 6), C.steelD, ax, 5.3, az);
    pipe([[ax, 5.3, az-0.9],[ax, 5.3, 9.9],[ax, 4.2, 9.9]], 0.1, C.pipeA, 8);
    blk(ax-0.2, ax+0.2, 5.1, 5.5, az-1.25, az-0.85, C.steelD);
    vcyl(0.15, 3.85, 4.2, ax, 9.9, C.steelD, 10);
    blk(ax-0.08, ax+0.08, 4.4, 4.9, 9.75, 9.95, C.redM);
    bar(V(ax, PY, az), V(ax, PY, az+0.01), 0.3, C.steelD);
  }
  // fold-down gangway onto the trailer
  const gw = 14.75;
  bar(V(gw, PY-0.02, PZ1), V(gw, 3.42, 8.9), 0.8, C.grate, 0.06);
  for(const s of [-1,1]){ rod(V(gw+s*0.4, PY+1.0, PZ1), V(gw+s*0.4, 4.4, 8.9), 0.03, C.yellow, 5); bar(V(gw+s*0.4, PY, PZ1), V(gw+s*0.4, PY+1.0, PZ1), 0.05, C.yellow); bar(V(gw+s*0.4, 3.42, 8.9), V(gw+s*0.4, 4.4, 8.9), 0.05, C.yellow); }
  blk(PX0+0.3, PX0+1.4, PY, PY+2.2, PZ0+0.2, PZ0+1.1, C.tilt);              // metering booth
  blk(PX0+0.5, PX0+1.2, PY+1.2, PY+1.8, PZ0+1.1, PZ0+1.14, C.glass);
  blk(PX0+0.2, PX0+1.5, PY+2.2, PY+2.3, PZ0+0.1, PZ0+1.2, C.coping);
  blk(19.0, 19.3, PY, PY+1.2, PZ0+0.3, PZ0+0.5, C.redM);                      // emergency stop
  // tanker truck (tractor faces the gate, +X)
  const TRZ = 10.0, WY = ASPH+0.5;
  function wheel(x, z, w){
    const t = add(cyl(0.5,0.5,w,14), C.rubber, x, WY, z); t.rotation.x = PI/2;
    const h = add(cyl(0.28,0.28,w+0.02,10), C.chrome, x, WY, z); h.rotation.x = PI/2;
  }
  // tractor
  blk(15.6, 23.3, 0.85, 1.12, TRZ-0.5, TRZ+0.5, C.steelD);
  blk(23.2, 23.5, 0.6, 1.05, TRZ-1.2, TRZ+1.2, C.chrome, 0.05);                 // bumper
  K.frustum([[20.3,TRZ-1.0],[23.1,TRZ-0.95],[23.1,TRZ+0.95],[20.3,TRZ+1.0]], [[20.3,TRZ-0.85],[22.9,TRZ-0.75],[22.9,TRZ+0.75],[20.3,TRZ+0.85]], 1.05, 2.25, C.cabR); // hood
  blk(22.95, 23.15, 1.15, 2.1, TRZ-0.6, TRZ+0.6, C.chrome);                     // grille
  for(const s of [-1,1]){ blk(23.0, 23.2, 1.3, 1.5, TRZ+s*0.95-0.15, TRZ+s*0.95+0.15, C.lamp); blk(21.5, 23.0, 1.0, 1.35, TRZ+s*1.05-0.18, TRZ+s*1.05+0.18, C.cabR, 0.05); }
  blk(18.4, 20.4, 1.15, 3.3, TRZ-1.2, TRZ+1.2, C.cabR, 0.08);                    // cab
  blk(20.38, 20.44, 2.35, 3.1, TRZ-1.05, TRZ+1.05, C.glass);
  for(const s of [-1,1]){ blk(18.9, 20.2, 2.35, 3.05, TRZ+s*1.2-0.03, TRZ+s*1.2+0.03, C.glass); blk(18.5, 20.2, 1.15, 1.3, TRZ+s*1.2-0.03, TRZ+s*1.25, C.chrome); }
  blk(18.5, 20.0, 3.3, 3.55, TRZ-1.0, TRZ+1.0, C.cabR, 0.05);                    // roof fairing
  for(const s of [-1,1]){
    vcyl(0.1, 1.2, 4.2, 18.25, TRZ+s*1.0, C.chrome, 8);                        // exhaust stacks
    const ft = add(cyl(0.33,0.33,1.3,12), C.chrome, 19.4, 0.85, TRZ+s*0.95); ft.rotation.z = PI/2; // fuel tanks
    bar(V(20.4, 2.6, TRZ+s*1.2), V(20.8, 2.6, TRZ+s*1.45), 0.04, C.dark);     // mirror arm
    blk(20.7, 20.8, 2.2, 2.9, TRZ+s*1.45-0.08, TRZ+s*1.45+0.08, C.dark);
    blk(18.9, 19.9, 0.45, 0.55, TRZ+s*1.05-0.15, TRZ+s*1.05+0.15, C.chrome);   // step
  }
  blk(16.4, 17.6, 1.12, 1.25, TRZ-0.8, TRZ+0.8, C.dark);                         // fifth wheel
  wheel(22.1, TRZ-1.05, 0.32); wheel(22.1, TRZ+1.05, 0.32);
  for(const x of [17.6, 16.3]){ wheel(x, TRZ-0.88, 0.62); wheel(x, TRZ+0.88, 0.62); }
  for(const s of [-1,1]) blk(15.8, 18.1, 1.15, 1.25, TRZ+s*1.05-0.2, TRZ+s*1.05+0.2, C.dark); // mud flaps / fenders
  // tank trailer (elliptical aluminium barrel)
  const TX0 = 6.6, TX1 = 18.0, TCY = 2.15;
  const barrel = add(cyl(1.0,1.0,TX1-TX0,20), C.tank, (TX0+TX1)/2, TCY, TRZ); barrel.rotation.z = PI/2; barrel.scale.z = 1.22;
  for(const xe of [TX0, TX1]){ const e = add(new THREE.SphereGeometry(1.0,20,8), C.tank, xe, TCY, TRZ); e.scale.set(0.3,1,1.22); }
  for(const x of [9.5, 12.3, 15.1]) { const rb = add(cyl(1.02,1.02,0.08,20), C.chrome, x, TCY, TRZ); rb.rotation.z = PI/2; rb.scale.z = 1.22; }
  blk(TX0+0.3, TX1-0.3, TCY+0.98, TCY+1.05, TRZ-0.3, TRZ+0.3, C.grate);          // top walkway
  for(const s of [-1,1]) blk(TX0+0.3, TX1-0.3, TCY+0.98, TCY+1.3, TRZ+s*0.55-0.04, TRZ+s*0.55+0.04, C.chrome); // overturn rails
  for(const x of [8.6, 11.0, 13.5, 16.0]){ vcyl(0.3, TCY+0.95, TCY+1.12, x, TRZ, C.chrome, 12); const d = add(new THREE.SphereGeometry(0.3,12,6,0,TAU,0,PI/2), C.chrome, x, TCY+1.12, TRZ); d.scale.y = 0.4; }
  blk(6.9, 17.8, 0.95, 1.2, TRZ-0.45, TRZ+0.45, C.steelD);                       // subframe
  blk(6.3, 6.6, 0.7, 1.0, TRZ-1.2, TRZ+1.2, C.redM);                             // rear bumper
  for(let k=0;k<6;k++) rod(V(6.45, 1.0+k*0.3, TRZ-0.25), V(6.45, 1.0+k*0.3, TRZ+0.25), 0.02, C.chrome, 4); // rear ladder rungs
  for(const s of [-1,1]) blk(6.42, 6.52, 1.0, 3.1, TRZ+s*0.27-0.03, TRZ+s*0.27+0.03, C.chrome);
  for(const x of [8.0, 9.3]){ wheel(x, TRZ-0.88, 0.62); wheel(x, TRZ+0.88, 0.62); }
  blk(7.2, 10.1, 1.0, 1.15, TRZ-1.25, TRZ+1.25, C.dark);                          // trailer fenders
  for(const s of [-1,1]){ blk(15.0, 15.15, ASPH, 1.0, TRZ+s*0.6-0.07, TRZ+s*0.6+0.07, C.steelD); blk(14.9, 15.25, ASPH, ASPH+0.06, TRZ+s*0.6-0.18, TRZ+s*0.6+0.18, C.steelD); } // landing gear
  for(const x of [10.5, 13.2]){ blk(x-0.35, x+0.35, 0.75, 0.98, TRZ-0.35, TRZ+0.35, C.steelD); pipe([[x, 0.75, TRZ+0.2],[x, 0.75, TRZ+1.25]], 0.08, C.dark, 6); } // bottom-load valves
  blk(TX0+1.0, TX1-1.0, TCY-0.3, TCY+0.3, TRZ-1.235, TRZ-1.2, team); // team stripe on the barrel
  blk(TX0+1.0, TX1-1.0, TCY-0.3, TCY+0.3, TRZ+1.2, TRZ+1.235, team);
  for(const s of [-1,1]) blk(18.4, 20.4, 1.6, 2.0, TRZ+s*1.215-0.02, TRZ+s*1.215+0.02, team); // cab door stripe

  // =====================================================================
  // 10. CONTROL BUILDING (blast-resistant tilt-up, flat roof, rooftop units)
  // =====================================================================
  const BX0b = 14.5, BX1b = 23.5, BZ0b = -18.8, BZ1b = -11.2, BY0 = WALK, BY1 = 4.6, BY2 = 5.1;
  blk(BX0b, BX1b, BY0, BY2, BZ0b, BZ1b, C.tilt, 0.04);
  blk(BX0b+0.25, BX1b-0.25, BY2-0.05, BY2+0.01, BZ0b+0.25, BZ1b-0.25, C.roof); // roof membrane inside the parapet
  for(const [x0,x1,z0,z1] of [[BX0b-0.05,BX1b+0.05,BZ0b-0.05,BZ0b+0.3],[BX0b-0.05,BX1b+0.05,BZ1b-0.3,BZ1b+0.05],[BX0b-0.05,BX0b+0.3,BZ0b,BZ1b],[BX1b-0.3,BX1b+0.05,BZ0b,BZ1b]]) blk(x0,x1,BY2,BY2+0.12,z0,z1,C.coping);
  for(let x=BX0b+3; x<BX1b-0.5; x+=3) for(const z of [BZ0b-0.02, BZ1b+0.02]) blk(x-0.03, x+0.03, BY0, BY2, z-0.02, z+0.02, C.tiltD); // panel joints
  for(let z=BZ0b+2.53; z<BZ1b-0.5; z+=2.53) for(const x of [BX0b-0.02, BX1b+0.02]) blk(x-0.02, x+0.02, BY0, BY2, z-0.03, z+0.03, C.tiltD);
  for(let i=0;i<3;i++){ const x0 = BX0b+0.25+i*3; for(const z of [BZ0b-0.05, BZ1b+0.05]) blk(x0, x0+2.5, BY1-0.25, BY1+0.2, z-0.03, z+0.03, team); }
  for(let i=0;i<3;i++){ const z0 = BZ0b+0.25+i*2.53; for(const x of [BX0b-0.05, BX1b+0.05]) blk(x-0.03, x+0.03, BY1-0.25, BY1+0.2, z0, z0+2.03, team); }
  // door, canopy, windows
  const DZ = BZ1b;
  blk(18.4, 19.6, BY0, BY0+2.3, DZ, DZ+0.06, C.steelD); blk(18.5, 19.5, BY0, BY0+2.2, DZ+0.06, DZ+0.09, team);
  blk(18.0, 20.0, BY0+2.6, BY0+2.75, DZ, DZ+1.4, C.coping);
  for(const x of [18.05, 19.95]) bar(V(x, BY0+2.6, DZ+1.35), V(x, BY0+3.5, DZ), 0.05, C.coping);
  blk(18.9, 19.1, BY0+2.85, BY0+3.05, DZ, DZ+0.12, C.lamp);
  blk(18.2, 19.8, BY0-0.08, BY0, DZ, DZ+1.5, C.conc); // stoop is part of walk
  for(const x of [15.6, 21.4]){ blk(x-0.7, x+0.7, 1.6, 2.6, DZ, DZ+0.05, C.coping); blk(x-0.6, x+0.6, 1.7, 2.5, DZ+0.05, DZ+0.08, C.glass); blk(x-0.75, x+0.75, 1.52, 1.6, DZ, DZ+0.15, C.conc); }
  for(const z of [-17.0, -13.0]){ blk(BX1b, BX1b+0.05, 1.6, 2.6, z-0.7, z+0.7, C.coping); blk(BX1b+0.05, BX1b+0.08, 1.7, 2.5, z-0.6, z+0.6, C.glass); blk(BX1b, BX1b+0.15, 1.52, 1.6, z-0.75, z+0.75, C.conc); }
  blk(BX1b, BX1b+0.06, BY0, BY0+2.2, -15.4, -14.4, C.steelD); // rear exit door
  for(const [x,z] of [[BX0b+0.1,BZ1b+0.12],[BX1b-0.1,BZ1b+0.12],[BX0b+0.1,BZ0b-0.12],[BX1b-0.1,BZ0b-0.12]]){ blk(x-0.08, x+0.08, BY0, BY2-0.1, z-0.06, z+0.06, C.coping); blk(x-0.18, x+0.18, BY2-0.35, BY2-0.05, z-0.12, z+0.12, C.coping); }
  for(const x of [16.0, 21.0]) { blk(x-0.15, x+0.15, 3.4, 3.65, DZ, DZ+0.2, C.coping); blk(x-0.12, x+0.12, 3.35, 3.4, DZ+0.02, DZ+0.18, C.lamp); }
  // rooftop units, hatch, vents, antenna mast
  for(const [x,z] of [[16.6,-16.6],[20.6,-16.4]]){
    blk(x-1.1, x+1.1, BY2, BY2+0.15, z-0.8, z+0.8, C.steelD);
    blk(x-1.0, x+1.0, BY2+0.15, BY2+1.15, z-0.7, z+0.7, C.roof, 0.04);
    for(let k=0;k<5;k++) blk(x-0.95+k*0.38, x-0.75+k*0.38, BY2+0.3, BY2+1.0, z+0.7, z+0.73, C.steelD);
    vcyl(0.42, BY2+1.15, BY2+1.25, x+0.4, z, C.steelD, 14); vcyl(0.36, BY2+1.25, BY2+1.27, x+0.4, z, C.black, 14);
    pipe([[x-0.6, BY2+0.6, z-0.7],[x-0.6, BY2+0.6, z-1.2],[x-0.6, BY2+0.03, z-1.2]], 0.08, C.coping, 6);
  }
  blk(17.8, 18.8, BY2, BY2+0.35, -13.2, -12.4, C.coping);
  for(const [x,z] of [[15.6,-12.6],[22.4,-13.4],[22.0,-17.8]]) vcyl(0.09, BY2, BY2+0.6, x, z, C.coping, 8);
  vcyl(0.12, BY2, BY2+5.0, 22.6, -12.3, C.fence, 8); blk(22.3, 22.9, BY2, BY2+0.1, -12.6, -12.0, C.steelD);
  for(const y of [BY2+3.5, BY2+4.5]) bar(V(22.6, y, -12.3), V(22.6, y, -11.6), 0.04, C.fence);
  blk(22.5, 22.7, BY2+4.3, BY2+4.9, -11.7, -11.5, C.coping);
  // electrical panel and a/c condensing pad on the side
  blk(BX0b-0.25, BX0b, 0.9, 2.3, -15.8, -14.8, C.coping); blk(BX0b-0.6, BX0b, WALK, 0.35, -17.8, -16.6, C.conc); blk(BX0b-0.55, BX0b-0.05, 0.35, 1.2, -17.7, -16.7, C.roof);
  // flagpole with plain team banner, windsock
  vcyl(0.3, WALK, WALK+0.25, 23.9, -10.7, C.conc, 10); vcyl(0.06, WALK+0.25, 10.5, 23.9, -10.7, C.fence, 8, 0.08);
  add(new THREE.SphereGeometry(0.1,8,6), C.brassish || C.coping, 23.9, 10.55, -10.7);
  blk(23.95, 25.0-0.25, 9.0, 10.2, -10.73, -10.67, team);
  vcyl(0.25, WALK, WALK+0.25, 13.9, -18.9, C.conc, 10); vcyl(0.06, WALK+0.25, 8.0, 13.9, -18.9, C.fence, 8);
  ring(13.85, 7.9, -18.9, 0.25, 0.03, C.fence, 10).rotation.z = PI/2;
  const sock = add(new THREE.CylinderGeometry(0.1, 0.25, 1.6, 10, 1, true), C.orange, 13.85-0.8, 7.9, -18.9); sock.rotation.z = PI/2; sock.material = C.orange.clone(); sock.material.side = THREE.DoubleSide;
  for(const x of [13.6, 13.2]) ring(x, 7.9, -18.9, 0.23 - (13.9-x)*0.1, 0.02, C.line, 10).rotation.z = PI/2;

  // =====================================================================
  // 11. PARKING, PICKUPS, SITE FURNITURE
  // =====================================================================
  for(const x of [15.0, 17.8, 20.6, 23.4]) blk(x-0.06, x+0.06, ASPH, ASPH+0.01, -9.4, -4.2, C.line);
  for(const x of [16.4, 19.2, 22.0]) blk(x-0.8, x+0.8, ASPH, ASPH+0.14, -9.35, -9.05, C.conc);
  function pickup(x, z, mat){
    const y0 = ASPH;
    const wy = y0+0.4;
    for(const dz of [-1.6, 1.7]) for(const s of [-1,1]){ const t = add(cyl(0.4,0.4,0.28,12), C.rubber, x+s*0.85, wy, z+dz); t.rotation.z = PI/2; }
    blk(x-0.95, x+0.95, y0+0.45, y0+1.15, z-2.85, z+2.75, mat, 0.08);          // body
    blk(x-0.9, x+0.9, y0+1.15, y0+1.85, z-0.9, z+0.6, mat, 0.08);               // cab
    blk(x-0.86, x+0.86, y0+1.3, y0+1.78, z-0.93, z-0.89, C.glass);              // windshield (faces -z)
    blk(x-0.86, x+0.86, y0+1.3, y0+1.75, z+0.59, z+0.63, C.glass);
    for(const s of [-1,1]) blk(x+s*0.9-0.02, x+s*0.9+0.02, y0+1.3, y0+1.75, z-0.8, z+0.5, C.glass);
    blk(x-0.8, x+0.8, y0+1.12, y0+1.16, z+0.75, z+2.65, C.black);                // bed liner
    blk(x-0.98, x+0.98, y0+0.45, y0+0.75, z-2.95, z-2.85, C.chrome);            // grille/bumper
    blk(x-0.98, x+0.98, y0+0.4, y0+0.6, z+2.75, z+2.85, C.chrome);
    for(const s of [-1,1]) blk(x+s*0.7-0.15, x+s*0.7+0.15, y0+0.85, y0+1.0, z-2.88, z-2.84, C.lamp);
    for(const s of [-1,1]) blk(x+s*0.86-0.1, x+s*0.86+0.1, y0+0.75, y0+1.05, z+2.75, z+2.79, C.redM);
    blk(x-0.1, x+0.1, y0+0.1, y0+0.45, z+2.0, z+2.75, C.dark); // hitch receiver / spare
  }
  pickup(16.4, -6.6, paint(0xf0efe9)); pickup(19.2, -6.4, paint(0x2b3f5c));
  // light poles
  lightPole(12.0, -1.6, 9, 1, 0, G0); lightPole(-23.9, -1.0, 9, 1, 0, PAD - 0.07 + 0.0);
  lightPole(7.2, 18.8, 9, 0, -1, G0); lightPole(24.0, -9.6, 9, 0, 1, ASPH);
  // fire monitors and hydrants (red)
  for(const [x,z,y] of [[6.0, -0.4, PAD],[-7.2, 10.8, PAD],[-18.2, 11.4, PAD],[12.8, -8.9, ASPH],[5.8, 18.6, PAD]]){
    vcyl(0.15, y, y+1.1, x, z, C.redM, 10); add(new THREE.SphereGeometry(0.2,10,6), C.redM, x, y+1.2, z);
    const nz = add(cyl(0.06,0.11,0.8,8), C.redM, x+0.3, y+1.45, z); nz.rotation.z = -PI/3;
    ring(x, y+0.8, z, 0.2, 0.03, C.redM, 10);
  }
  for(const [x,z,y] of [[12.9, 3.8, G0],[-8.0, -1.9, PAD],[-23.0, 7.5, PAD],[5.9, 8.3, PAD]]){
    vcyl(0.14, y, y+0.7, x, z, C.yellow, 10); vcyl(0.16, y+0.7, y+0.85, x, z, C.yellow, 10, 0.12);
    for(const s of [-1,1]){ const n = add(cyl(0.06,0.06,0.15,8), C.yellow, x+s*0.18, y+0.5, z); n.rotation.z = PI/2; }
  }
  // safety shower / eye wash stations (green)
  for(const [x,z] of [[-12.0, 9.8],[2.0, 8.2]]){ vcyl(0.05, PAD, PAD+2.3, x, z, C.green, 8); bar(V(x, PAD+2.3, z), V(x+0.4, PAD+2.3, z), 0.05, C.green); add(cyl(0.18,0.08,0.12,10), C.green, x+0.4, PAD+2.2, z); blk(x-0.15, x+0.15, PAD+1.0, PAD+1.1, z-0.2, z+0.2, C.green); }
  // utility poles along the street fence with a pole-mount transformer
  const UP1 = [24.2, 16.8], UP2 = [24.2, -1.6];
  for(const [x,z] of [UP1, UP2]){
    vcyl(0.16, G0, 10.5, x, z, C.wood, 8, 0.2);
    blk(x-0.08, x+0.08, 9.8, 9.95, z-1.1, z+1.1, C.wood);
    for(const dz of [-0.9, 0, 0.9]) vcyl(0.05, 9.95, 10.15, x, z+dz, C.line, 6);
  }
  for(const dz of [-0.9, 0, 0.9]) rod(V(UP1[0], 10.15, UP1[1]+dz), V(UP2[0], 10.15, UP2[1]+dz), 0.02, C.black, 4);
  vcyl(0.35, 8.0, 9.2, UP2[0]-0.48, UP2[1], C.coping, 10); blk(UP2[0]-0.2, UP2[0]-0.1, 8.3, 8.9, UP2[1]-0.1, UP2[1]+0.1, C.steelD);
  pipe([[UP2[0]-0.15, 8.0, UP2[1]],[UP2[0]-0.15, G0+0.3, UP2[1]],[14.0, G0+0.3, -1.6]], 0.05, C.black, 6);

  // =====================================================================
  // 12. CHAIN-LINK SECURITY FENCE with barbed-wire outriggers and a rolling gate
  // =====================================================================
  const FXa = -24.5, FXb = 24.5, FZa = -19.5, FZb = 19.5, FHt = 2.2;
  const runs = [[[FXb,4.4],[FXb,FZa]], [[FXb,FZa],[FXa,FZa]], [[FXa,FZa],[FXa,FZb]], [[FXa,FZb],[FXb,FZb]], [[FXb,FZb],[FXb,13.8]]];
  for(const [[ax,az],[bx,bz]] of runs){
    const L = Math.hypot(bx-ax, bz-az), n = Math.ceil(L/2.6), ux = (bx-ax)/L, uz = (bz-az)/L;
    const ix = -uz, iz = ux; // left-hand normal; for this clockwise loop that points... compute inward below
    const inx = Math.sign(-((ax+bx)/2)) * Math.abs(ix), inz = Math.sign(-((az+bz)/2)) * Math.abs(iz); // toward the lot centre
    for(let i=0;i<=n;i++){
      const px = ax+(bx-ax)*i/n, pz = az+(bz-az)*i/n, big = (i===0||i===n);
      vcyl(big?0.06:0.04, G0, FHt, px, pz, C.fence, 6);
      bar(V(px, FHt-0.05, pz), V(px-inx*0.4, FHt+0.4, pz-inz*0.4), 0.04, C.fence);
    }
    rod(V(ax, FHt-0.05, az), V(bx, FHt-0.05, bz), 0.03, C.fence, 5);
    rod(V(ax, G0+0.1, az), V(bx, G0+0.1, bz), 0.012, C.fence, 4);
    for(let k=1;k<=3;k++) rod(V(ax-inx*0.13*k, FHt-0.05+k*0.13, az-inz*0.13*k), V(bx-inx*0.13*k, FHt-0.05+k*0.13, bz-inz*0.13*k), 0.01, C.dark, 3);
    for(let i=0;i<n;i++){ // fabric bays
      const t0 = i/n, t1 = (i+1)/n, mx = ax+(bx-ax)*(t0+t1)/2, mz = az+(bz-az)*(t0+t1)/2;
      const f = add(new THREE.PlaneGeometry(L/n, FHt-G0-0.1), C.fabric, mx, (G0+FHt)/2+0.03, mz);
      f.rotation.y = Math.atan2(-uz, ux);
    }
  }
  // rolling gate leaf parked open behind the north fence line, on rollers
  const gx = FXb-0.35;
  for(const z of [14.2, 19.2]) vcyl(0.06, G0, FHt, gx, z, C.fence, 8);
  rod(V(gx, FHt-0.05, 14.2), V(gx, FHt-0.05, 19.2), 0.04, C.fence, 5);
  rod(V(gx, G0+0.25, 14.2), V(gx, G0+0.25, 19.2), 0.04, C.fence, 5);
  bar(V(gx, G0+0.25, 14.2), V(gx, FHt-0.05, 19.2), 0.04, C.fence);
  const gf = add(new THREE.PlaneGeometry(5.0, FHt-G0-0.3), C.fabric, gx, (G0+FHt)/2+0.05, 16.7); gf.rotation.y = PI/2;
  for(const z of [14.6, 18.8]){ const w = add(cyl(0.14,0.14,0.08,10), C.dark, gx, G0+0.14, z); w.rotation.z = PI/2; }
  for(const z of [4.4, 13.8]) vcyl(0.09, G0, FHt+0.3, FXb, z, C.fence, 8); // gate posts
  blk(FXb-0.5, FXb-0.1, G0, 1.4, 2.9, 3.3, C.coping); blk(FXb-0.45, FXb-0.15, 1.0, 1.3, 3.3, 3.35, C.dark); // card reader pedestal
  // site sign by the gate (blank, team border)
  for(const z of [1.2, 3.0]) blk(FXb-0.9, FXb-0.8, G0, 2.3, z-0.05, z+0.05, C.steelD);
  blk(FXb-0.95, FXb-0.85, 1.3, 2.3, 1.1, 3.1, C.line); blk(FXb-0.97, FXb-0.95, 2.1, 2.3, 1.1, 3.1, team); blk(FXb-0.97, FXb-0.95, 1.3, 1.45, 1.1, 3.1, team);
  // =====================================================================
  // 13. ELECTRICAL SUBSTATION (north-front corner) fed from the street line
  // =====================================================================
  const SBX0 = 14.6, SBX1 = 21.4, SBZ0 = 15.2, SBZ1 = 19.0, SY = G0+0.15;
  blk(SBX0, SBX1, G0, SY, SBZ0, SBZ1, C.conc);
  const xfm = paint(0x8e9497);
  for(const tx of [15.9, 18.4]){
    blk(tx-0.8, tx+0.8, SY, SY+0.15, 16.3, 18.1, C.steelD);
    blk(tx-0.7, tx+0.7, SY+0.15, SY+1.9, 16.5, 17.9, xfm, 0.05);
    for(let k=0;k<5;k++){ const zz = 16.6+k*0.3; for(const s of [-1,1]) blk(tx+s*0.7+(s>0?0:-0.35), tx+s*0.7+(s>0?0.35:0), SY+0.3, SY+1.7, zz-0.03, zz+0.03, xfm); }
    for(let k=0;k<3;k++){ const bz = 16.75+k*0.45; vcyl(0.07, SY+1.9, SY+2.5, tx, bz, C.coping, 8); for(let j=0;j<3;j++) vcyl(0.12, SY+2.0+j*0.17, SY+2.08+j*0.17, tx, bz, C.coping, 8); }
    const cons = add(cyl(0.22,0.22,1.0,10), xfm, tx-0.45, SY+2.25, 17.2); cons.rotation.x = PI/2;
    blk(tx-0.5, tx-0.4, SY+1.9, SY+2.05, 17.1, 17.3, C.steelD);
    blk(tx-0.72, tx-0.7, SY+0.6, SY+0.9, 17.4, 17.7, C.line); // rating plate
  }
  blk(19.7, 21.1, SY, SY+2.2, 15.5, 16.6, xfm, 0.04); // switchgear
  for(const x of [20.1, 20.7]) { blk(x-0.02, x+0.02, SY+0.1, SY+2.1, 15.48, 15.5, C.steelD); blk(x+0.15, x+0.2, SY+1.0, SY+1.2, 15.47, 15.5, C.dark); }
  blk(19.6, 21.2, SY+2.2, SY+2.3, 15.4, 16.7, C.coping);
  // dead-end H-frame taking the overhead line
  for(const z of [16.0, 18.2]) blk(20.7, 20.95, SY, SY+8.2, z-0.12, z+0.12, C.fence);
  blk(20.7, 20.95, SY+7.8, SY+8.05, 15.6, 18.6, C.fence);
  for(const dz of [-0.9, 0, 0.9]){ vcyl(0.08, SY+7.45, SY+7.8, 20.82, 17.1+dz, C.coping, 8); rod(V(20.82, SY+7.45, 17.1+dz), V(UP1[0], 10.15, UP1[1]+dz*0.0+dz), 0.02, C.black, 4); }
  pipe([[20.82, SY+7.45, 16.2],[20.82, SY+2.4, 16.2],[20.4, SY+2.4, 16.2]], 0.05, C.black, 6);
  for(const tx of [15.9, 18.4]) pipe([[tx, SY+2.5, 17.2],[tx, SY+3.0, 17.2],[20.82, SY+3.0, 17.2]], 0.04, C.black, 6);
  // little fenced yard around the substation
  const sfp = [[SBX0+0.1,SBZ0+0.1],[SBX1-0.1,SBZ0+0.1],[SBX1-0.1,SBZ1-0.1],[SBX0+0.1,SBZ1-0.1],[SBX0+0.1,SBZ0+0.1]];
  for(let s=0;s<4;s++){
    const [ax,az] = sfp[s], [bx,bz] = sfp[s+1], L = Math.hypot(bx-ax,bz-az), n = Math.ceil(L/2.2);
    for(let i=(s?1:0);i<=n;i++) vcyl(0.035, SY, SY+2.0, ax+(bx-ax)*i/n, az+(bz-az)*i/n, C.fence, 6);
    rod(V(ax,SY+2.0,az), V(bx,SY+2.0,bz), 0.025, C.fence, 5);
    for(let i=0;i<n;i++){ const t=(i+0.5)/n; const f = add(new THREE.PlaneGeometry(L/n, 1.9), C.fabric, ax+(bx-ax)*t, SY+1.0, az+(bz-az)*t); f.rotation.y = Math.atan2(-(bz-az), bx-ax); }
  }
  blk(17.0, 18.0, SY+0.9, SY+1.3, SBZ0+0.06, SBZ0+0.09, C.redM); // danger sign blank
  vcyl(0.3, G0, G0+1.0, 14.2, 15.0, C.yellow, 10); vcyl(0.3, G0, G0+1.0, 21.8, 15.0, C.yellow, 10); // bollards

  // =====================================================================
  // 14. UTILITY SHED (metal building: instrument-air compressor / chemicals)
  // =====================================================================
  const SHX0 = 6.9, SHX1 = 10.2, SHZ0 = -1.3, SHZ1 = 3.3, SHY0 = G0+0.12, SHE = SHY0+3.0;
  blk(SHX0-0.2, SHX1+0.2, G0, SHY0, SHZ0-0.2, SHZ1+0.6, C.conc);
  const shedM = paint(0xe2dccd), shedR = paint(0x6b7f8f);
  blk(SHX0, SHX1, SHY0, SHE, SHZ0, SHZ1, shedM, 0.03);
  K.extrude([[SHX0-0.25,SHE-0.05],[SHX1+0.25,SHE-0.05],[(SHX0+SHX1)/2,SHE+0.75]], SHZ1-SHZ0+0.5, shedR, (SHZ0+SHZ1)/2, undefined, 0.03);
  K.extrude([[SHX0+0.02,SHE-0.02],[SHX1-0.02,SHE-0.02],[(SHX0+SHX1)/2,SHE+0.65]], SHZ1-SHZ0-0.02, shedM, (SHZ0+SHZ1)/2, undefined, 0);
  for(let x=SHX0+0.3; x<SHX1-0.1; x+=0.45) for(const z of [SHZ0-0.02, SHZ1+0.02]) blk(x-0.03, x+0.03, SHY0, SHE-0.05, z-0.02, z+0.02, C.tiltD);
  for(let z=SHZ0+0.3; z<SHZ1-0.1; z+=0.45) for(const x of [SHX0-0.02, SHX1+0.02]) blk(x-0.02, x+0.02, SHY0, SHE-0.05, z-0.03, z+0.03, C.tiltD);
  for(let z=SHZ0-0.2; z<=SHZ1+0.25; z+=0.5) for(const s of [-1,1]){ const xa = s<0?SHX0-0.25:SHX1+0.25; rod(V(xa, SHE-0.02, z), V((SHX0+SHX1)/2, SHE+0.77, z), 0.018, C.steelD, 4); }
  blk(7.3, 9.3, SHY0, SHY0+2.6, SHZ1+0.02, SHZ1+0.1, C.coping);                  // roll-up door
  for(let k=1;k<9;k++) blk(7.3, 9.3, SHY0+k*0.29, SHY0+k*0.29+0.03, SHZ1+0.1, SHZ1+0.12, C.steelD);
  blk(7.2, 9.4, SHY0+2.6, SHY0+2.9, SHZ1+0.02, SHZ1+0.25, C.coping);              // door hood
  for(const x of [7.25, 9.35]) blk(x-0.05, x+0.05, SHY0, SHY0+2.6, SHZ1+0.02, SHZ1+0.14, C.yellow);
  blk(9.55, 10.05, SHY0+1.6, SHY0+1.9, SHZ1+0.02, SHZ1+0.2, C.coping); blk(9.6, 10.0, SHY0+1.55, SHY0+1.6, SHZ1+0.04, SHZ1+0.18, C.lamp); // wall pack
  blk(SHX1+0.02, SHX1+0.08, SHY0, SHY0+2.1, 0.0, 0.95, C.steelD);                 // man door
  blk(SHX1+0.02, SHX1+0.3, SHY0+2.25, SHY0+2.35, -0.1, 1.05, C.coping);
  blk(SHX0-0.05, SHX0, SHY0+1.6, SHY0+2.4, 0.4, 1.4, C.steelD);                   // louvre
  for(let k=0;k<5;k++) blk(SHX0-0.09, SHX0-0.05, SHY0+1.65+k*0.15, SHY0+1.72+k*0.15, 0.45, 1.35, C.coping);
  blk(SHX0-0.8, SHX0, SHY0, SHY0+0.9, 1.9, 2.9, C.roof, 0.04);                     // a/c condenser on its pad
  vcyl(0.3, SHY0+0.9, SHY0+0.95, SHX0-0.4, 2.4, C.black, 12);
  vcyl(0.45, SHY0, SHY0+1.6, 8.0, -2.0, C.pipeA, 12); const rcv = add(new THREE.SphereGeometry(0.45,12,6,0,TAU,0,PI/2), C.pipeA, 8.0, SHY0+1.6, -2.0); rcv.scale.y = 0.5; // air receiver
  pipe([[8.0, SHY0+1.4, -1.55],[8.0, SHY0+1.4, SHZ0-0.02]], 0.05, C.pipeA, 6);
  vcyl(0.12, SHE+0.3, SHE+1.0, 9.2, 1.0, C.coping, 8); vcyl(0.18, SHE+1.0, SHE+1.15, 9.2, 1.0, C.coping, 8, 0.12); // roof vent
  for(const z of [SHZ0, SHZ1]) { blk(SHX1+0.25-0.08, SHX1+0.25, SHE-0.3, SHE-0.05, z-0.25, z+0.25, C.coping); }
  blk(SHX1+0.17, SHX1+0.25, SHY0, SHE-0.3, SHZ1+0.12, SHZ1+0.2, C.coping); // downspout
  for(const zf of [SHZ0-0.02, SHZ1-0.01]) blk(7.95, 9.15, SHE+0.04, SHE+0.34, zf, zf+0.03, team); // team panel on each gable
}});
