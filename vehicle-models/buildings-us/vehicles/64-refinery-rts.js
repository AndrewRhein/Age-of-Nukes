// Refinery (standalone) — RTS version of the refinery: one compact, tall process unit that fills
// its 50 m x 40 m lot. No trucks, people, fences or tank farm: four distillation columns in a steel
// support structure, a big pipe rack spine with fin-fan coolers, a fired heater with a tall stack
// and a lattice flare derrick, an overhead drum structure, and two storage tanks piped into the rack.
// +X = front, +Z = right side, +Y up. Lot spans x -25..25, z -20..20.
registerVehicle({ id:'refinery-rts', name:'Refinery (standalone)', nation:'United States', role:'Turns crude oil into fuel', build(K){
  const {THREE, add, box, cyl, paint, M, mats} = K;
  const PI = Math.PI, TAU = PI*2, V = (x,y,z) => new THREE.Vector3(x,y,z), UP = V(0,1,0);
  const team = mats.team;

  // ---------- materials ----------
  const C = {
    conc: paint(0xbab6ac), concD: paint(0xa39f95), insul: paint(0xb8bcbe), insulD: M(0x9da2a5),
    steel: paint(0x5e686c), steelD: M(0x474e52), grate: M(0x4c5356), yellow: M(0xd8ab22, {roughness:0.7}),
    pipeA: paint(0xa3a8ab), pipeB: paint(0x737a7e), pipeY: paint(0xc9a227), pipeG: paint(0x5f7c5e), pipeR: paint(0x8e3b2d),
    heater: paint(0x7c7f80), stack: paint(0x8c8f90), soot: M(0x2e2c2a), redM: M(0xb23628), white: paint(0xe8e8e3),
    coping: M(0x8d9396), dark: mats.dark, black: M(0x202224), lamp: mats.lamp,
    flame: M(0xff7a1a, {emissive:new THREE.Color(0xff5a00), emissiveIntensity:0.9}), flameY: M(0xffd34a, {emissive:new THREE.Color(0xffb000), emissiveIntensity:1}),
  };
  const PAD = 0.3; // top of the slab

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
  function band(x,z,r,y0,y1,n,mat,gap=0.22){
    const th = TAU/n;
    for(let i=0;i<n;i++) add(new THREE.CylinderGeometry(r,r,y1-y0,6,1,true,i*th+gap/2,th-gap), mat, x, (y0+y1)/2, z);
  }
  function flangeX(x,y,z,r,mat=C.steelD){ const m = add(cyl(r,r,0.08,12), mat, x,y,z); m.rotation.z = PI/2; return m; }
  function flangeZ(x,y,z,r,mat=C.steelD){ const m = add(cyl(r,r,0.08,12), mat, x,y,z); m.rotation.x = PI/2; return m; }
  function hdrumX(x0,x1,y,z,r,mat,seg=18){
    const m = add(cyl(r,r,x1-x0,seg), mat, (x0+x1)/2, y, z); m.rotation.z = PI/2;
    for(const xe of [x0,x1]){ const h = add(new THREE.SphereGeometry(r,seg,8), mat, xe, y, z); h.scale.set(0.45,1,1); }
    return m;
  }
  function hdrumZ(z0,z1,y,x,r,mat,seg=18){
    const m = add(cyl(r,r,z1-z0,seg), mat, x, y, (z0+z1)/2); m.rotation.x = PI/2;
    for(const ze of [z0,z1]){ const h = add(new THREE.SphereGeometry(r,seg,8), mat, x, y, ze); h.scale.set(1,1,0.45); }
    return m;
  }
  function rail(pts, y, mat=C.yellow, h=1.05, step=1.5){
    for(let s=0;s<pts.length-1;s++){
      const [ax,az] = pts[s], [bx,bz] = pts[s+1], L = Math.hypot(bx-ax, bz-az), n = Math.max(1, Math.ceil(L/step));
      for(let i=(s?1:0);i<=n;i++){ const t=i/n; blk(ax+(bx-ax)*t-0.03, ax+(bx-ax)*t+0.03, y, y+h, az+(bz-az)*t-0.03, az+(bz-az)*t+0.03, mat); }
      rod(V(ax,y+h,az), V(bx,y+h,bz), 0.03, mat, 5);
      rod(V(ax,y+h*0.52,az), V(bx,y+h*0.52,bz), 0.022, mat, 5);
    }
  }
  function arcPlat(cx,cz,r0,r1,y,a0,a1,mat=C.grate){
    const s = new THREE.Shape(), n = Math.max(6, Math.ceil((a1-a0)/0.18));
    for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; s[i?'lineTo':'moveTo'](r1*Math.cos(a), r1*Math.sin(a)); }
    for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(r0*Math.cos(a), r0*Math.sin(a)); }
    const g = new THREE.ExtrudeGeometry(s, {depth:0.12, bevelEnabled:false}); g.rotateX(PI/2);
    return add(g, mat, cx, y, cz);
  }
  function arcRail(cx,cz,R,y,a0,a1,mat=C.yellow,h=1.05){
    const n = Math.max(2, Math.ceil((a1-a0)*R/1.4));
    for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; blk(cx+R*Math.cos(a)-0.03, cx+R*Math.cos(a)+0.03, y, y+h, cz+R*Math.sin(a)-0.03, cz+R*Math.sin(a)+0.03, mat); }
    const seg = Math.max(6, Math.ceil((a1-a0)*8));
    ring(cx, y+h, cz, R, 0.03, mat, seg, a1-a0, a0);
    ring(cx, y+h*0.52, cz, R, 0.022, mat, seg, a1-a0, a0);
  }
  // vertical ladder with safety cage; (px,pz) rail-plane centre, (dx,dz) outward direction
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
    let runs = [[hoops[0]]];
    for(let i=1;i<hoops.length;i++){ if(hoops[i]-hoops[i-1] > 1.0) runs.push([hoops[i]]); else runs[runs.length-1].push(hoops[i]); }
    for(const r of runs){ if(r.length < 2) continue;
      for(const deg of [15,55,90,125,165]){ const a = deg*PI/180, ox = HOOP_R*Math.cos(a), oy = HOOP_R*Math.sin(a);
        const sx = cx + ox*tx + oy*dx, sz = cz + ox*tz + oy*dz;
        blk(sx-0.025, sx+0.025, r[0], r[r.length-1], sz-0.025, sz+0.025, mat); }
    }
  }
  // inclined stair flight along X (xa,ya) -> (xb,yb), stringers at z0 and z1
  function stairX(xa,ya,xb,yb,z0,z1){
    const n = Math.max(3, Math.round(Math.abs(yb-ya)/0.22));
    for(const z of [z0,z1]) bar(V(xa,ya,z), V(xb,yb,z), 0.1, C.steel, 0.05);
    for(let i=1;i<n;i++){ const t=i/n; blk(xa+(xb-xa)*t-0.14, xa+(xb-xa)*t+0.14, ya+(yb-ya)*t-0.03, ya+(yb-ya)*t+0.02, z0, z1, C.grate); }
    for(const z of [z0,z1]){
      for(const t of [0.08,0.36,0.64,0.92]) blk(xa+(xb-xa)*t-0.03, xa+(xb-xa)*t+0.03, ya+(yb-ya)*t, ya+(yb-ya)*t+1.0, z-0.03, z+0.03, C.yellow);
      rod(V(xa+(xb-xa)*0.08, ya+(yb-ya)*0.08+1.0, z), V(xa+(xb-xa)*0.92, ya+(yb-ya)*0.92+1.0, z), 0.03, C.yellow, 5);
    }
  }
  // switch-back stair between two deck levels: flight A out along +-X, landing, flight B back
  function switchStair(xa, xb, xl, A0, A1, B0, B1, y0, y1){
    const ym = (y0+y1)/2;
    stairX(xa, y0, xb, ym, A0, A1);
    stairX(xb, ym, xa, y1, B0, B1);
    const lx0 = Math.min(xb, xl), lx1 = Math.max(xb, xl);
    blk(lx0, lx1, ym-0.12, ym, A0-0.05, B1+0.05, C.grate);
    for(const x of [lx0+0.1, lx1-0.1]) for(const z of [A0, B1]) blk(x-0.08, x+0.08, ym-0.6, ym-0.12, z-0.08, z+0.08, C.steel);
    const xo = xl;
    rail([[xo, A0-0.02],[xo, B1+0.02]], ym, C.yellow, 1.05, 1.2);
    // hanger posts from the landing up to the deck beam above
    for(const z of [A0, B1]) blk(xo-0.07, xo+0.07, ym, y1-0.3, z-0.07, z+0.07, C.steel);
  }
  // deck plate with rectangular and circular openings
  function deck(x0,x1,z0,z1,y,holes=[],mat=C.grate,t=0.15){
    const s = new THREE.Shape();
    s.moveTo(x0,-z0); s.lineTo(x1,-z0); s.lineTo(x1,-z1); s.lineTo(x0,-z1); s.lineTo(x0,-z0);
    for(const h of holes){
      const p = new THREE.Path();
      if(h.r){ p.absarc(h.x, -h.z, h.r, 0, TAU, true); }
      else { p.moveTo(h.x0,-h.z0); p.lineTo(h.x0,-h.z1); p.lineTo(h.x1,-h.z1); p.lineTo(h.x1,-h.z0); p.lineTo(h.x0,-h.z0); }
      s.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(s, {depth:t, bevelEnabled:false, curveSegments:20});
    g.rotateX(-PI/2); g.translate(0, y-t, 0);
    return add(g, mat);
  }
  // steel column on a pedestal from grade
  function post(x,z,y1,w=0.5){
    blk(x-w*0.9, x+w*0.9, PAD, PAD+0.45, z-w*0.9, z+w*0.9, C.conc);
    blk(x-w*0.65, x+w*0.65, PAD+0.45, PAD+0.5, z-w*0.65, z+w*0.65, C.steelD);
    blk(x-w/2, x+w/2, PAD+0.5, y1, z-w/2, z+w/2, C.steel);
    // flange stiffeners so posts read as H-sections
    blk(x-w/2-0.02, x+w/2+0.02, PAD+0.5, y1, z-0.05, z+0.05, C.steelD);
  }

  // =====================================================================
  // 1. SLAB (thin pad right under the unit, with a kerb and drain trenches)
  // =====================================================================
  blk(-25, 25, 0, PAD, -20, 20, C.conc);
  for(const [x0,x1,z0,z1] of [[-25,25,-20,-19.7],[-25,25,19.7,20],[-25,-24.7,-19.7,19.7],[24.7,25,-19.7,19.7]]) blk(x0,x1,PAD,PAD+0.12,z0,z1,C.concD);
  for(const z of [-5.2, 5.2]) blk(-24.4, 24.4, PAD, PAD+0.02, z-0.25, z+0.25, C.grate);

  // =====================================================================
  // 2. MAIN PIPE RACK (11 bents, three tiers) + fin-fan coolers on top
  // =====================================================================
  const BENTS = []; for(let i=0;i<=10;i++) BENTS.push(-22 + i*4.4);
  const RZ0 = -4, RZ1 = 4, T1 = 6, T2 = 10, T3 = 14;
  for(const x of BENTS){
    for(const z of [RZ0, RZ1]) post(x, z, T3);
    for(const y of [T1, T2, T3]) blk(x-0.22, x+0.22, y-0.45, y, RZ0-0.3, RZ1+0.3, C.steel);
    for(const [z,s] of [[RZ0,1],[RZ1,-1]]) for(const y of [T1, T2]) bar(V(x, y-1.3, z+s*0.2), V(x, y-0.45, z+s*1.1), 0.12, C.steel); // knee braces
  }
  for(let i=0;i<BENTS.length-1;i++) for(const z of [RZ0, RZ1]) for(const y of [T1, T2, T3])
    blk(BENTS[i]+0.25, BENTS[i+1]-0.25, y-0.32, y-0.08, z-0.1, z+0.1, C.steel);
  for(const i of [0, 3, 6, 9]) for(const z of [RZ0, RZ1]) for(const [ya,yb] of [[PAD+0.6, T1-0.4],[T1, T2-0.4],[T2, T3-0.4]]){ // X-bracing
    bar(V(BENTS[i]+0.25, ya, z), V(BENTS[i+1]-0.25, yb, z), 0.11, C.steel);
    bar(V(BENTS[i+1]-0.25, ya, z), V(BENTS[i]+0.25, yb, z), 0.11, C.steel);
  }
  const RX0 = -22.6, RX1 = 22.6;
  const TIER1 = [[-3.4,0.24,C.pipeA],[-2.6,0.36,C.pipeB],[-1.7,0.3,C.pipeA],[-0.9,0.18,C.pipeY],[-0.2,0.26,C.pipeG],[0.7,0.42,C.pipeA],[1.7,0.2,C.pipeR],[2.5,0.3,C.pipeA],[3.3,0.22,C.pipeB]];
  const TIER2 = [[-3.3,0.2,C.pipeY],[-2.5,0.3,C.pipeA],[-1.5,0.38,C.pipeB],[-0.5,0.24,C.pipeA],[0.4,0.2,C.pipeG],[1.3,0.32,C.pipeA],[2.3,0.18,C.pipeR],[3.2,0.26,C.pipeA]];
  const rackPipe = (z,r,mat,y,xa,xb) => { const m = add(cyl(r,r,xb-xa,12), mat, (xa+xb)/2, y+r, z); m.rotation.z = PI/2; return m; };
  for(const [tier, y] of [[TIER1, T1], [TIER2, T2]]) tier.forEach(([z,r,mat]) => {
    rackPipe(z, r, mat, y, RX0, RX1);
    for(const x of BENTS) blk(x-0.14, x+0.14, y, y+0.07, z-0.1, z+0.1, C.steelD);
    flangeX(RX0-0.04, y+r, z, r*1.35); flangeX(RX1+0.04, y+r, z, r*1.35);
    for(const x of [-11, 11]) flangeX(x, y+r, z, r*1.3);
  });
  // cable trays along both rack faces
  for(const [zi,zo] of [[RZ1+0.3, RZ1+1.0],[RZ0-1.0, RZ0-0.3]]){
    blk(RX0+0.4, RX1-0.4, T1+1.4, T1+1.5, zi, zo, C.steelD);
    for(const x of BENTS) bar(V(x, T1+1.45, zi-0.1), V(x, T1+1.45, zo), 0.1, C.steel);
  }
  // fin-fan air coolers on the top tier, two fans per bay
  const FY1 = T3 + 1.6;
  for(const x of BENTS) for(const z of [RZ0, RZ1]) blk(x-0.15, x+0.15, T3, FY1, z-0.15, z+0.15, C.steel);
  for(let b=0;b<10;b++){
    const xa = BENTS[b], xb = BENTS[b+1], cx = (xa+xb)/2;
    for(const z of [RZ0, RZ1]) blk(xa+0.15, xb-0.15, FY1-0.3, FY1, z-0.12, z+0.12, C.steel);
    blk(xa+0.4, xb-0.4, FY1, FY1+0.5, RZ0-0.1, RZ1+0.1, C.pipeA);
    for(let k=1;k<13;k++) blk(xa+0.4, xb-0.4, FY1+0.5, FY1+0.53, RZ0+k*0.62-0.03, RZ0+k*0.62+0.03, C.steelD);
    for(const xe of [xa+0.3, xb-0.3]) blk(xe-0.16, xe+0.16, FY1-0.1, FY1+1.0, RZ0, RZ1, C.steel); // headers
    for(const xe of [xa+0.3, xb-0.3]) for(let k=0;k<8;k++) vcyl(0.05, FY1+1.0, FY1+1.08, xe, RZ0+0.5+k*1.0, C.steelD, 6);
    for(const fz of [-2, 2]){
      blk(xa+0.5, xb-0.5, FY1+0.53, FY1+1.1, fz-1.85, fz+1.85, C.steel, 0.05);  // plenum
      add(new THREE.CylinderGeometry(1.45,1.45,0.7,22,1,true), C.steelD, cx, FY1+1.45, fz);
      vcyl(1.4, FY1+1.1, FY1+1.14, cx, fz, C.black, 22);
      for(const a of [0.3, 0.3+PI/3, 0.3+2*PI/3]){ const bl = add(new THREE.BoxGeometry(2.6, 0.04, 0.3), C.coping, cx, FY1+1.18, fz); bl.rotation.y = a + b + fz; }
      vcyl(0.2, FY1+1.1, FY1+1.4, cx, fz, C.steelD, 10);
      ring(cx, FY1+1.8, fz, 1.45, 0.07, C.steel, 22);
    }
  }
  // fan-deck walkways on both faces, with team-colour toe plates (the rack's long-side band)
  for(const s of [-1, 1]){
    const zi = s > 0 ? RZ1+0.15 : RZ0-1.2, zo = s > 0 ? RZ1+1.2 : RZ0-0.15, ze = s > 0 ? RZ1+1.17 : RZ0-1.17;
    blk(RX0+0.4, RX1-0.4, FY1-0.08, FY1+0.04, zi, zo, C.grate);
    for(const x of BENTS) bar(V(x, FY1-0.08, s>0?RZ1+0.1:RZ0-0.1), V(x, FY1-0.08, s>0?zo:zi), 0.14, C.steel);
    rail([[RX0+0.45, ze],[RX1-0.45, ze]], FY1+0.04, C.yellow, 1.05, 1.47);
    for(let b=0;b<10;b++) blk(BENTS[b]+0.35, BENTS[b+1]-0.35, FY1+0.04, FY1+0.5, ze-0.04*s-0.03, ze-0.04*s+0.03, team);
  }
  ladder(RX1+0.45, 1.2, 1, 0, PAD, FY1+0.04, 0.4, true, [FY1]);
  ladder(RX0-0.45, -1.2, -1, 0, PAD, FY1+0.04, 0.4, true, [FY1]);

  // =====================================================================
  // 3. COLUMN SUPPORT STRUCTURE (+Z side): three decks around the columns
  // =====================================================================
  const FZ0 = 6, FZ1 = 18.4, F1X = [-22, -13.2, -4.4, 4.4], F1D = [9, 18, 27];
  const C1 = {x:-17.6, z:12.2, r:2.8, H:46}, C2 = {x:-8.8, z:12.2, r:2.2, H:40}, C3 = {x:0, z:12.6, r:1.6, H:33};
  for(const x of F1X) for(const z of [FZ0, FZ1]) post(x, z, F1D[2]);
  for(const x of F1X) for(const y of F1D) blk(x-0.22, x+0.22, y-0.6, y-0.15, FZ0+0.25, FZ1-0.25, C.steel);
  for(let i=0;i<F1X.length-1;i++) for(const z of [FZ0, FZ1]) for(const y of F1D) blk(F1X[i]+0.25, F1X[i+1]-0.25, y-0.6, y-0.15, z-0.12, z+0.12, C.steel);
  for(const y of F1D){
    deck(F1X[0]-0.3, F1X[3]+0.3, FZ0-0.3, FZ1+0.3, y, [
      {x:C1.x, z:C1.z, r:C1.r+0.06}, {x:C2.x, z:C2.z, r:C2.r+0.06}, {x:C3.x, z:C3.z, r:C3.r+0.06},
      {x0:-3.0, x1:4.1, z0:6.3, z1:8.9}]);
    for(const c of [C1, C2, C3]) ring(c.x, y+0.02, c.z, c.r+0.08, 0.08, C.steelD, 28); // deck collars
    rail([[F1X[3]+0.25, 8.95],[F1X[3]+0.25, FZ1+0.25],[F1X[0]-0.25, FZ1+0.25],[F1X[0]-0.25, FZ0-0.25],[-3.0, FZ0-0.25]], y, C.yellow, 1.05, 1.47);
    rail([[-3.0, FZ0-0.25],[-3.0, 8.9],[4.4, 8.9]], y, C.yellow, 1.05, 1.47);
    // team-colour fascia segments along the outer (+Z) long side and the inner face
    for(let i=0;i<3;i++){
      blk(F1X[i]+0.4, F1X[i+1]-0.4, y-0.85, y-0.2, FZ1+0.14, FZ1+0.22, team);
      if(i < 2) blk(F1X[i]+0.4, F1X[i+1]-0.4, y-0.85, y-0.2, FZ0-0.22, FZ0-0.14, team);
    }
  }
  // X-bracing on the outer faces
  for(let i=0;i<3;i++) for(const z of [FZ0, FZ1]) for(let k=0;k<3;k++){
    if(z === FZ0 && i === 2) continue;
    const ya = k ? F1D[k-1] : PAD+0.6, yb = F1D[k]-0.6;
    bar(V(F1X[i]+0.25, ya, z), V(F1X[i+1]-0.25, yb, z), 0.12, C.steel);
    bar(V(F1X[i+1]-0.25, ya, z), V(F1X[i]+0.25, yb, z), 0.12, C.steel);
  }
  for(const x of [F1X[0], F1X[3]]) for(let k=0;k<3;k++){
    const ya = k ? F1D[k-1] : PAD+0.6, yb = F1D[k]-0.6;
    bar(V(x, ya, FZ0+0.25), V(x, yb, 12.2), 0.12, C.steel); bar(V(x, ya, FZ1-0.25), V(x, yb, 12.2), 0.12, C.steel);
  }
  // stair tower in the front bay
  switchStair(-3.3, 2.2, 4.1, 6.3, 7.3, 7.6, 8.6, PAD, F1D[0]);
  switchStair(-3.3, 2.2, 4.1, 6.3, 7.3, 7.6, 8.6, F1D[0], F1D[1]);
  switchStair(-3.3, 2.2, 4.1, 6.3, 7.3, 7.6, 8.6, F1D[1], F1D[2]);
  // tie beams from the structure back to the rack
  for(const x of [-22, -13.2, -4.4, 4.4]) for(const y of [T1, T2]) blk(x-0.15, x+0.15, y-0.5, y-0.2, RZ1+0.25, FZ0-0.25, C.steel);

  // =====================================================================
  // 4. DISTILLATION COLUMNS
  // =====================================================================
  function column(c, la, plats, ladFrom, bandY){
    const {x, z, r, H} = c, dx = Math.cos(la), dz = Math.sin(la);
    vcyl(r+0.6, PAD, PAD+0.6, x, z, C.conc, 10);
    const y0 = PAD+0.6, yS = H - r*0.5;
    vcyl(r, y0, y0+3.2, x, z, C.steel, 24);  // skirt
    blk(x-dx*(r+0.02)-0.4, x-dx*(r+0.02)+0.4, y0+0.25, y0+1.6, z-dz*(r+0.02)-0.4, z-dz*(r+0.02)+0.4, C.dark);
    vcyl(r+0.04, y0+3.2, y0+3.4, x, z, C.steelD, 24);
    vcyl(r, y0+3.4, yS, x, z, C.insul, 24);
    const head = add(new THREE.SphereGeometry(r, 24, 8, 0, TAU, 0, PI/2), C.insul, x, yS, z); head.scale.y = 0.5;
    for(let y=y0+5.2; y<yS-0.5; y+=2.6) ring(x, y, z, r+0.012, 0.035, C.insulD, 28);
    band(x, z, r+0.035, bandY, bandY+2.0, 6, team, 0.25);
    const allP = plats.concat([yS-0.05]);
    allP.forEach((py,i) => {
      const top = i === allP.length-1;
      const A0 = top ? 0 : la-2.2, A1 = top ? TAU : la+2.2, R1 = r+1.25;
      arcPlat(x, z, top ? r*0.55 : r, R1, py, A0, A1);
      arcRail(x, z, R1-0.06, py, A0+(top?0:0.02), A1-(top?0.001:0.02));
      if(!top) for(const a of [A0+0.2, A1-0.2]){ const ca=Math.cos(a), sa=Math.sin(a);
        rail([[x+(r+0.05)*ca, z+(r+0.05)*sa],[x+(R1-0.06)*ca, z+(R1-0.06)*sa]], py, C.yellow, 1.05, 2); }
      for(const a of top ? [0.5,2.6,4.7] : [la-1.5, la, la+1.5]){ const ca=Math.cos(a), sa=Math.sin(a);
        bar(V(x+r*ca, py-1.1, z+r*sa), V(x+(R1-0.15)*ca, py-0.1, z+(R1-0.15)*sa), 0.09, C.steel); }
    });
    ladder(x+dx*(r+0.4), z+dz*(r+0.4), dx, dz, ladFrom, yS-0.05, 0.4, true, allP);
    // nozzles with flanges
    const noz = [[0.15, 0.4], [0.3, -1.1], [0.45, 2.6], [0.6, 1.6], [0.72, 3.4], [0.85, -2.2], [0.24, 4.2], [0.52, -0.5]];
    for(const [f, a] of noz){ const y = y0+3.5+(yS-y0-3.5)*f, ca=Math.cos(la+a), sa=Math.sin(la+a);
      const n = rod(V(x+r*ca*0.95, y, z+r*sa*0.95), V(x+(r+0.5)*ca, y, z+(r+0.5)*sa), 0.14, C.pipeA, 8);
      const fl = add(cyl(0.26,0.26,0.1,10), C.pipeB, x+(r+0.5)*ca, y, z+(r+0.5)*sa); fl.quaternion.copy(n.quaternion); }
    // davit on the head
    const dav = la+PI*0.75, dvx = x+r*0.5*Math.cos(dav), dvz = z+r*0.5*Math.sin(dav);
    bar(V(dvx, yS, dvz), V(dvx, H+2.6, dvz), 0.16, C.yellow);
    bar(V(dvx, H+2.5, dvz), V(dvx+(r*0.5+1.3)*Math.cos(dav), H+2.5, dvz+(r*0.5+1.3)*Math.sin(dav)), 0.14, C.yellow);
    rod(V(dvx+(r*0.5+1.25)*Math.cos(dav), H+2.45, dvz+(r*0.5+1.25)*Math.sin(dav)), V(dvx+(r*0.5+1.25)*Math.cos(dav), H+1.6, dvz+(r*0.5+1.25)*Math.sin(dav)), 0.03, C.dark, 4);
    // relief valve, vent, aircraft warning light
    const rvx = x+r*0.35*Math.cos(la+1.4), rvz = z+r*0.35*Math.sin(la+1.4);
    vcyl(0.12, H-0.1, H+1.3, rvx, rvz, C.pipeA, 8);
    blk(rvx-0.2, rvx+0.2, H+0.5, H+0.9, rvz-0.2, rvz+0.2, C.redM);
    vcyl(0.1, H-0.2, H+0.9, x, z, C.steelD, 8); blk(x-0.18, x+0.18, H+0.9, H+1.2, z-0.18, z+0.18, C.redM);
    return {y0, yS};
  }
  column(C1, PI/2, [32, 37, 42], F1D[2], 37.8);
  column(C2, PI/2, [32, 36.5], F1D[2], 33.0);
  column(C3, PI/2, [], F1D[2], 28.6);
  // bridge walkway C1 <-> C2 at 37 and C2 <-> C3 at the C3 top
  for(const [a,b,y] of [[C1,C2,37],[C2,C3,C3.H-C3.r*0.5-0.05]]){
    const xa = a.x+a.r+1.2, xb = b.x-b.r-1.2, zc = (a.z+b.z)/2 + 0.2;
    blk(xa, xb, y-0.12, y, zc-0.45, zc+0.45, C.grate);
    for(const z of [zc-0.45, zc+0.45]) blk(xa, xb, y-0.35, y-0.12, z-0.07, z+0.07, C.steel);
    rail([[xa, zc+0.42],[xb, zc+0.42]], y, C.yellow, 1.05, 1.5); rail([[xa, zc-0.42],[xb, zc-0.42]], y, C.yellow, 1.05, 1.5);
  }
  // overhead vapour lines: column top -> down the rack-side face -> across to a fin-fan header
  const vap = (c, hx, r) => {
    const zo = c.z - c.r - 0.9;
    pipe([[c.x+0.6, c.H-0.1, c.z],[c.x+0.6, c.H+0.9, c.z],[c.x+0.6, c.H+0.9, zo],[c.x+0.6, FY1+2.6, zo],[c.x+0.6, FY1+2.6, RZ1-0.3],[hx, FY1+2.6, RZ1-0.3],[hx, FY1+1.0, RZ1-0.3]], r, C.pipeA, 12);
    for(let y=c.H-3; y>FY1+3.5; y-=4.5) bar(V(c.x+0.6, y, zo+r), V(c.x+0.6, y, c.z-c.r+0.1), 0.12, C.steel);
    bar(V(c.x+0.6, F1D[1], zo), V(c.x+0.6, FY1+2.6-r, zo), 0.16, C.steel);
  };
  vap(C1, BENTS[1]+0.3, 0.42); vap(C2, BENTS[3]-0.3, 0.34); vap(C3, BENTS[5]-0.3, 0.26);
  // feed lines from the rack into the column bottoms
  for(const c of [C1, C2, C3]){
    const fy = 4.6, zf = c.z - c.r;
    pipe([[c.x-0.8, T1+0.2, RZ1-0.4],[c.x-0.8, fy, RZ1-0.4],[c.x-0.8, fy, zf+0.1]], 0.2, C.pipeR, 10);
  }
  // reboilers hung on the first deck beside C1 and C2
  for(const c of [C1, C2]){
    const zr = FZ1-1.6;
    hdrumX(c.x-2.4, c.x+2.4, 5.2, zr, 0.65, C.pipeA);
    for(const x of [c.x-1.6, c.x+1.6]){ blk(x-0.25, x+0.25, PAD, 4.5, zr-0.35, zr+0.35, C.steel); blk(x-0.4, x+0.4, PAD, PAD+0.4, zr-0.5, zr+0.5, C.conc); }
    pipe([[c.x+2.5, 5.2, zr],[c.x+3.0, 5.2, zr],[c.x+3.0, 5.2, c.z+0.6],[c.x+c.r*0.75, 5.2, c.z+0.6]], 0.22, C.pipeA, 10);
  }

  // =====================================================================
  // 5. FIRED HEATER (furnace block) with stack
  // =====================================================================
  const HX0 = -18.2, HX1 = -7.8, HZ0 = -18.2, HZ1 = -8.2, HY0 = 3.6, HY1 = 17.0, HXc = (HX0+HX1)/2, HZc = (HZ0+HZ1)/2;
  for(const x of [HX0+0.4, HXc, HX1-0.4]) for(const z of [HZ0+0.4, HZc, HZ1-0.4]){
    blk(x-0.45, x+0.45, PAD, PAD+0.4, z-0.45, z+0.45, C.conc);
    blk(x-0.25, x+0.25, PAD+0.4, HY0, z-0.25, z+0.25, C.steel);
  }
  blk(HX0, HX1, HY0-0.35, HY0, HZ0, HZ1, C.steelD);
  blk(HX0, HX1, HY0, HY1, HZ0, HZ1, C.heater, 0.08);
  // buckstays on all four faces and horizontal wales
  for(let i=0;i<=7;i++){ const x = HX0+0.15+i*(HX1-HX0-0.3)/7;
    for(const z of [HZ0-0.06, HZ1+0.06]) blk(x-0.1, x+0.1, HY0, HY1, z-0.07, z+0.07, C.steel); }
  for(let i=0;i<=7;i++){ const z = HZ0+0.15+i*(HZ1-HZ0-0.3)/7;
    for(const x of [HX0-0.06, HX1+0.06]) blk(x-0.07, x+0.07, HY0, HY1, z-0.1, z+0.1, C.steel); }
  for(const y of [7.3, 11.0, 14.6]){
    for(const z of [HZ0-0.1, HZ1+0.1]) blk(HX0, HX1, y-0.1, y+0.1, z-0.05, z+0.05, C.steelD);
    for(const x of [HX0-0.1, HX1+0.1]) blk(x-0.05, x+0.05, y-0.1, y+0.1, HZ0, HZ1, C.steelD);
  }
  // peep doors (four rows)
  for(const y of [5.4, 9.1, 12.8, 16.0]){
    for(let i=0;i<6;i++){ const x = HX0+1.0+i*1.68; for(const z of [HZ0-0.04, HZ1+0.04]) blk(x-0.2, x+0.2, y-0.2, y+0.2, z-0.04, z+0.04, C.dark); }
    for(let i=0;i<6;i++){ const z = HZ0+1.0+i*1.6; for(const x of [HX0-0.04, HX1+0.04]) blk(x-0.04, x+0.04, y-0.2, y+0.2, z-0.2, z+0.2, C.dark); }
  }
  // burners under the floor
  for(let i=0;i<4;i++) for(const sz of [-1,1]){
    const bx = HX0+2+i*2.1, bz = HZc+sz*2.2;
    vcyl(0.32, HY0-1.3, HY0-0.35, bx, bz, C.steelD, 10); vcyl(0.15, HY0-1.75, HY0-1.3, bx, bz, C.pipeY, 8);
  }
  for(const sz of [-1,1]){ pipe([[HX0+1.4, HY0-1.55, HZc+sz*2.2],[HX1-1.4, HY0-1.55, HZc+sz*2.2]], 0.08, C.pipeY, 6); }
  // platforms: wraparound walkways on two levels with rails, and the roof deck
  for(const y of [9.1-0.9, 14.6-0.6]){
    deck(HX0-1.1, HX1+1.1, HZ0-1.1, HZ1+1.1, y, [{x0:HX0-0.02, x1:HX1+0.02, z0:HZ0-0.02, z1:HZ1+0.02}]);
    rail([[HX0-1.05,HZ0-1.05],[HX1+1.05,HZ0-1.05],[HX1+1.05,HZ1+1.05],[HX0-1.05,HZ1+1.05],[HX0-1.05,HZ0-1.05]], y, C.yellow, 1.05, 1.5);
    for(const x of [HX0+0.6, HXc, HX1-0.6]) for(const [z,s] of [[HZ0,-1],[HZ1,1]]) bar(V(x, y-1.0, z+s*0.08), V(x, y-0.15, z+s*1.0), 0.1, C.steel);
    for(const z of [HZ0+0.6, HZc, HZ1-0.6]) for(const [x,s] of [[HX0,-1],[HX1,1]]) bar(V(x+s*0.08, y-1.0, z), V(x+s*1.0, y-0.15, z), 0.1, C.steel);
  }
  blk(HX0, HX1, HY1, HY1+0.12, HZ0, HZ1, C.grate);
  rail([[HX0+0.05,HZ0+0.05],[HX1-0.05,HZ0+0.05],[HX1-0.05,HZ1-0.05],[HX0+0.05,HZ1-0.05],[HX0+0.05,HZ0+0.05]], HY1+0.12, C.yellow, 1.05, 1.5);
  ladder(HX1+1.1+0.05, HZ1-0.8, 1, 0, PAD, 8.2, 0.0, true, [8.2]);
  ladder(HX1+0.45, HZ0+1.2, 1, 0, 8.2, HY1+0.12, 0.38, true, [14.0, HY1]);
  // convection section, breeching and stack
  const CX0 = HXc-2.8, CX1 = HXc+2.8, CZ0 = HZc-2.6, CZ1 = HZc+2.6, CY1 = 24.5;
  blk(CX0, CX1, HY1+0.12, CY1, CZ0, CZ1, C.heater, 0.06);
  for(const z of [CZ0-0.3, CZ1]) blk(CX0-0.2, CX1+0.2, HY1+1.0, CY1-0.8, z, z+0.3, C.steel); // return-bend boxes
  for(let i=0;i<=4;i++){ const x = CX0+0.2+i*(CX1-CX0-0.4)/4; for(const z of [CZ0-0.35, CZ1+0.35]) blk(x-0.08, x+0.08, HY1+0.12, CY1, z-0.06, z+0.06, C.steelD); }
  K.frustum([[CX0,CZ0],[CX1,CZ0],[CX1,CZ1],[CX0,CZ1]], [[HXc-1.3,HZc-1.3],[HXc+1.3,HZc-1.3],[HXc+1.3,HZc+1.3],[HXc-1.3,HZc+1.3]], CY1, CY1+2.2, C.heater);
  const SY1 = 44;
  vcyl(1.25, CY1+2.2, SY1, HXc, HZc, C.stack, 20);
  for(const y of [29.5, 33.5, 37.5]) ring(HXc, y, HZc, 1.26, 0.06, C.steelD, 20);
  band(HXc, HZc, 1.28, 39.5, 41.5, 6, team, 0.25);
  vcyl(1.33, SY1-0.5, SY1, HXc, HZc, C.soot, 20);
  arcPlat(HXc, HZc, 1.25, 2.4, 36.0, 0, TAU); arcRail(HXc, HZc, 2.34, 36.0, 0, TAU);
  for(const a of [0.6, 2.7, 4.8]) bar(V(HXc+1.25*Math.cos(a), 34.9, HZc+1.25*Math.sin(a)), V(HXc+2.2*Math.cos(a), 35.9, HZc+2.2*Math.sin(a)), 0.1, C.steel);
  for(const sx of [-1,1]) blk(HXc+sx*1.3-0.15, HXc+sx*1.3+0.15, SY1-0.3, SY1+0.1, HZc-0.15, HZc+0.15, C.redM); // warning lights
  ladder(HXc+1.25+0.4, HZc, 1, 0, CY1+1.7, 36.0, 0.4, true, [36.0]);
  // walkway on top of the convection section and ladder up to it
  blk(CX0, CX1, CY1, CY1+0.1, CZ0, CZ1, C.grate);
  ladder(CX1+0.45, HZc+1.4, 1, 0, HY1+0.12, CY1+0.1, 0.4, true, [CY1]);
  // team panels on the radiant box (long sides)
  for(let i=0;i<3;i++){ const x0 = HX0+0.6+i*3.2; for(const z of [HZ0-0.13, HZ1+0.13]) blk(x0, x0+2.6, HY1-1.5, HY1-0.6, z-0.04, z+0.04, team); }
  // transfer line from the heater to the base of C1, under the rack
  pipe([[HXc+1.6, 4.6, HZ1+0.02],[HXc+1.6, 4.6, -4.8],[HXc+1.6, 4.4, 4.8],[HXc+1.6, 4.4, 8.3],[C1.x+0.6, 4.4, 8.3],[C1.x+0.6, 4.4, C1.z-C1.r+0.1]], 0.32, C.pipeA, 12);
  pipe([[HXc-1.6, T1+0.2, RZ0+0.4],[HXc-1.6, 4.8, RZ0+0.4],[HXc-1.6, 4.8, HZ1+0.02]], 0.24, C.pipeB, 10);
  for(const z of [-6.4]) for(const x of [HXc+1.6, HXc-1.6]){ blk(x-0.15, x+0.15, PAD, 4.25, z-0.15, z+0.15, C.steel); blk(x-0.7, x+0.7, 4.0, 4.25, z-0.15, z+0.15, C.steel); }
  for(const x of [HXc+1.6]) for(const z of [6.6]){ blk(x-0.15, x+0.15, PAD, 4.05, z-0.15, z+0.15, C.steel); blk(x-0.7, x+0.7, 3.8, 4.05, z-0.15, z+0.15, C.steel); }

  // =====================================================================
  // 6. FLARE: lattice derrick tied to the furnace block
  // =====================================================================
  const FX = -21.8, FZ = -15.4, FB = 2.2, FT = 0.7, FH = 50;
  const half = y => FB - (FB-FT)*(y-PAD)/(FH-PAD);
  const corner = (y,i) => { const h = half(y), sx = (i===0||i===3)?-1:1, sz = (i<2)?-1:1; return V(FX+sx*h, y, FZ+sz*h); };
  for(let i=0;i<4;i++){ const p = corner(PAD,i); blk(p.x-0.45, p.x+0.45, PAD, PAD+0.45, p.z-0.45, p.z+0.45, C.conc); }
  for(let i=0;i<4;i++) bar(corner(PAD+0.45,i), corner(FH,i), 0.24, C.steel);
  const LV = 12, levels = []; for(let k=0;k<=LV;k++) levels.push(PAD+0.45+(FH-PAD-0.45)*k/LV);
  for(let k=1;k<=LV;k++) for(let i=0;i<4;i++) bar(corner(levels[k],i), corner(levels[k],(i+1)%4), 0.12, k>=LV-1?C.redM:C.steel);
  for(let k=0;k<LV;k++) for(let i=0;i<4;i++){
    const mat = k>=LV-2 ? C.redM : C.steel;
    bar(corner(levels[k],i), corner(levels[k+1],(i+1)%4), 0.1, mat);
    bar(corner(levels[k],(i+1)%4), corner(levels[k+1],i), 0.1, mat);
  }
  vcyl(0.5, PAD, FH+2.0, FX, FZ, C.pipeA, 14);
  vcyl(0.85, PAD, PAD+0.6, FX, FZ, C.conc, 10);
  for(const k of [3,5,7,9]) for(const i of [0,1]) bar(corner(levels[k],i), corner(levels[k],i+2), 0.08, C.steel);
  band(FX, FZ, 0.53, 41.0, 43.0, 4, team, 0.3);
  vcyl(0.72, FH+2.0, FH+4.0, FX, FZ, C.soot, 14, 0.58);
  ring(FX, FH+4.0, FZ, 0.72, 0.07, C.soot, 14);
  add(new THREE.ConeGeometry(0.68, 3.0, 10), C.flame, FX, FH+5.5, FZ);
  add(new THREE.ConeGeometry(0.38, 2.1, 8), C.flameY, FX+0.05, FH+5.05, FZ);
  for(const a of [0.8, 2.4]) rod(V(FX+0.56*Math.cos(a), PAD+0.6, FZ+0.56*Math.sin(a)), V(FX+0.56*Math.cos(a), FH+3.5, FZ+0.56*Math.sin(a)), 0.05, C.pipeY, 5);
  blk(FX-1.5, FX+1.5, FH, FH+0.12, FZ-1.5, FZ+1.5, C.grate);
  rail([[FX-1.45,FZ-1.45],[FX+1.45,FZ-1.45],[FX+1.45,FZ+1.45],[FX-1.45,FZ+1.45],[FX-1.45,FZ-1.45]], FH+0.12, C.yellow, 1.05, 1.3);
  for(const [x0,x1,z0,z1] of [[FX-1.5,FX+1.5,FZ-1.5,FZ-1.42],[FX-1.5,FX+1.5,FZ+1.42,FZ+1.5],[FX-1.5,FX-1.42,FZ-1.42,FZ+1.42],[FX+1.42,FX+1.5,FZ-1.42,FZ+1.42]]) blk(x0,x1,FH+0.12,FH+0.5,z0,z1,team);
  for(const sx of [-1,1]) for(const sz of [-1,1]) blk(FX+sx*1.45-0.12, FX+sx*1.45+0.12, FH+1.17, FH+1.4, FZ+sz*1.45-0.12, FZ+sz*1.45+0.12, C.redM);
  // mid platforms on the derrick
  for(const k of [4, 8]){ const y = levels[k], h = half(y);
    blk(FX-h, FX+h, y+0.06, y+0.18, FZ-h, FZ+h, C.grate); }
  ladder(FX+0.5+0.4, FZ, 1, 0, PAD, FH, 0.4, true, [levels[4]+0.18, levels[8]+0.18, FH]);
  // tie beams from the derrick to the furnace block
  for(const k of [2, 4, 6]){ const y = levels[k];
    for(const i of [1, 2]){ const p = corner(y, i); bar(V(p.x, y, p.z), V(HX0-0.05, y, p.z), 0.16, C.steel); } }
  // knock-out drum and flare header from the rack
  hdrumZ(-11.6, -7.0, 1.7, FX, 1.15, C.pipeA);
  for(const z of [-10.8, -7.8]) blk(FX-0.7, FX+0.7, PAD, 1.0, z-0.25, z+0.25, C.conc);
  pipe([[RX0+0.3, T2+0.5, -3.0],[FX, T2+0.5, -3.0],[FX, T2+0.5, -8.4],[FX, 2.8, -8.4]], 0.36, C.pipeB, 12);
  pipe([[FX, 1.7, -11.9],[FX, 1.7, FZ+0.45]], 0.34, C.pipeB, 12);
  for(const z of [-5.6]){ blk(FX-0.18, FX+0.18, PAD, T2+0.14, z-0.18, z+0.18, C.steel); blk(FX-0.6, FX+0.6, T2, T2+0.14, z-0.18, z+0.18, C.steel); }

  // =====================================================================
  // 7. OVERHEAD DRUM / EXCHANGER STRUCTURE (-Z side, front) with a fourth column
  // =====================================================================
  const GZ0 = -18.4, GZ1 = -6, F2X = [-4.4, 4.4, 13.2, 22], F2D = [8, 16];
  const C4 = {x:8.8, z:-12.2, r:1.4, H:31};
  for(const x of F2X) for(const z of [GZ0, -12.2, GZ1]) post(x, z, F2D[1]);
  for(const x of F2X) for(const y of F2D) blk(x-0.22, x+0.22, y-0.6, y-0.15, GZ0+0.25, GZ1-0.25, C.steel);
  for(let i=0;i<3;i++) for(const z of [GZ0, -12.2, GZ1]) for(const y of F2D) blk(F2X[i]+0.25, F2X[i+1]-0.25, y-0.6, y-0.15, z-0.12, z+0.12, C.steel);
  for(const y of F2D){
    deck(F2X[0]-0.3, F2X[3]+0.3, GZ0-0.3, GZ1+0.3, y, [{x:C4.x, z:C4.z, r:C4.r+0.06}, {x0:14.0, x1:21.9, z0:-18.1, z1:-15.0}]);
    ring(C4.x, y+0.02, C4.z, C4.r+0.08, 0.08, C.steelD, 24);
    rail([[14.0, GZ0-0.25],[F2X[0]-0.25, GZ0-0.25],[F2X[0]-0.25, GZ1+0.25],[F2X[3]+0.25, GZ1+0.25],[F2X[3]+0.25, -15.0]], y, C.yellow, 1.05, 1.47);
    rail([[F2X[3]+0.25, -15.0],[14.0, -15.0],[14.0, GZ0-0.25]], y, C.yellow, 1.05, 1.47);
    for(let i=0;i<3;i++){
      blk(F2X[i]+0.4, F2X[i+1]-0.4, y-0.85, y-0.2, GZ0-0.22, GZ0-0.14, team);
      blk(F2X[i]+0.4, F2X[i+1]-0.4, y-0.85, y-0.2, GZ1+0.14, GZ1+0.22, team);
    }
  }
  for(let i=0;i<3;i++) for(const z of [GZ0, GZ1]) for(let k=0;k<2;k++){
    const ya = k ? F2D[0] : PAD+0.6, yb = F2D[k]-0.6;
    bar(V(F2X[i]+0.25, ya, z), V(F2X[i+1]-0.25, yb, z), 0.12, C.steel);
    bar(V(F2X[i+1]-0.25, ya, z), V(F2X[i]+0.25, yb, z), 0.12, C.steel);
  }
  for(const x of [F2X[0], F2X[3]]) for(let k=0;k<2;k++){
    const ya = k ? F2D[0] : PAD+0.6, yb = F2D[k]-0.6;
    bar(V(x, ya, GZ0+0.25), V(x, yb, -12.45), 0.12, C.steel); bar(V(x, ya, GZ1-0.25), V(x, yb, -11.95), 0.12, C.steel);
  }
  switchStair(13.7, 19.2, 21.7, -17.6, -16.6, -16.3, -15.3, PAD, F2D[0]);
  switchStair(13.7, 19.2, 21.7, -17.6, -16.6, -16.3, -15.3, F2D[0], F2D[1]);
  for(const x of [-4.4, 4.4, 13.2, 22]) for(const y of [T1, T2]) blk(x-0.15, x+0.15, y-0.5, y-0.2, GZ1+0.25, RZ0-0.25, C.steel);
  // fourth column (splitter) rising through the structure
  column(C4, -PI/2, [22, 26.5], F2D[1], 23.0);
  vap(C4, BENTS[7]+0.3, 0.24);
  // accumulator drums on the top deck
  const drums = [[-3.4, 3.4, -9.4, 1.5], [-3.2, 3.2, -15.2, 1.15], [14.0, 21.0, -9.4, 1.45]];
  for(const [x0,x1,z,r] of drums){
    hdrumX(x0, x1, F2D[1]+r+0.55, z, r, C.pipeA);
    for(const x of [x0+0.9, x1-0.9]) blk(x-0.22, x+0.22, F2D[1], F2D[1]+0.75+r*0.25, z-r*0.75, z+r*0.75, C.steel); // saddles
    for(const x of [x0+0.5, (x0+x1)/2, x1-0.5]) ring(x, F2D[1]+r+0.55, z, r+0.01, 0.03, C.insulD, 20).rotation.set(0,0,PI/2);
    const yt = F2D[1]+2*r+0.55;
    for(const x of [x0+1.3, x1-1.3]){ vcyl(0.14, yt-0.1, yt+0.4, x, z, C.pipeA, 8); vcyl(0.24, yt+0.4, yt+0.48, x, z, C.steelD, 10); }
    vcyl(0.1, yt-0.1, yt+1.1, (x0+x1)/2, z, C.pipeA, 8); blk((x0+x1)/2-0.18, (x0+x1)/2+0.18, yt+0.6, yt+0.95, z-0.18, z+0.18, C.redM); // PSV
    vcyl(0.35, F2D[1]+0.2, F2D[1]+0.6, x1-1.8, z, C.pipeA, 10); // boot
  }
  // stacked shell-and-tube exchangers on the first deck
  for(const ez of [-9.0, -11.0]){
    for(const ey of [F2D[0]+0.95, F2D[0]+2.15]){
      const sh = add(cyl(0.52,0.52,6.0,16), C.pipeA, 16.6, ey, ez); sh.rotation.z = PI/2;
      const ch = add(cyl(0.58,0.58,0.8,16), C.pipeB, 20.0, ey, ez); ch.rotation.z = PI/2;
      flangeX(19.62, ey, ez, 0.66); flangeX(20.42, ey, ez, 0.66);
      const bon = add(new THREE.SphereGeometry(0.58,16,8), C.pipeB, 20.42, ey, ez); bon.scale.set(0.35,1,1);
      const rc = add(new THREE.SphereGeometry(0.52,16,8), C.pipeA, 13.6, ey, ez); rc.scale.set(0.4,1,1);
      flangeX(13.6, ey, ez, 0.6);
    }
    for(const x of [14.6, 18.6]){ blk(x-0.25, x+0.25, F2D[0], F2D[0]+0.5, ez-0.55, ez+0.55, C.steel); blk(x-0.2, x+0.2, F2D[0]+1.45, F2D[0]+1.65, ez-0.35, ez+0.35, C.steel); }
    for(const x of [15.4, 17.8]) vcyl(0.16, F2D[0]+1.4, F2D[0]+1.7, x, ez, C.pipeA, 8);
    pipe([[19.9, F2D[0]+2.65, ez],[19.9, F2D[0]+3.4, ez],[19.9, F2D[0]+3.4, -6.6],[19.9, T2+0.1, -6.6],[19.9, T2+0.1, RZ0+0.6]], 0.15, C.pipeB, 8);
  }
  // exchangers under the first deck (hung on the frame) and a pump row at grade
  for(const ez of [-15.6, -17.2]){
    const sh = add(cyl(0.48,0.48,7.0,16), C.pipeA, 0.0, 4.8, ez); sh.rotation.z = PI/2;
    for(const xe of [-3.5, 3.5]){ const h = add(new THREE.SphereGeometry(0.48,16,8), C.pipeB, xe, 4.8, ez); h.scale.set(0.4,1,1); }
    for(const x of [-2.4, 2.4]){ blk(x-0.2, x+0.2, PAD, 4.4, ez-0.3, ez+0.3, C.steel); blk(x-0.35, x+0.35, PAD, PAD+0.35, ez-0.45, ez+0.45, C.conc); }
    pipe([[0.0, 5.25, ez],[0.0, 6.6, ez],[0.0, 6.6, -7.0],[0.0, T1+0.2, -7.0],[0.0, T1+0.2, RZ0+0.5]], 0.14, C.pipeR, 8);
  }
  for(const x of [-2.6, 1.4, 5.8, 10.6, 15.0, 19.4]){
    const z = -7.3;
    blk(x-0.95, x+0.95, PAD, PAD+0.32, z-0.45, z+0.45, C.conc);
    blk(x-0.9, x+0.9, PAD+0.32, PAD+0.38, z-0.4, z+0.4, C.steelD);
    const mo = add(cyl(0.27,0.27,0.85,12), C.pipeG, x+0.35, PAD+0.7, z); mo.rotation.z = PI/2;
    const cap = add(cyl(0.22,0.27,0.12,12), C.pipeG, x+0.83, PAD+0.7, z); cap.rotation.z = PI/2;
    blk(x-0.17, x+0.05, PAD+0.42, PAD+0.9, z-0.2, z+0.2, C.yellow);
    const pc = add(cyl(0.3,0.3,0.38,12), C.pipeB, x-0.42, PAD+0.72, z); pc.rotation.x = PI/2;
    const suc = add(cyl(0.12,0.12,0.6,8), C.pipeB, x-0.95, PAD+0.72, z); suc.rotation.z = PI/2;
    flangeX(x-0.68, PAD+0.72, z, 0.19);
    pipe([[x-0.42, PAD+1.0, z],[x-0.42, T1-0.6, z],[x-0.42, T1-0.6, RZ0-0.4],[x-0.42, T1+0.1, RZ0-0.4]], 0.11, C.pipeR, 8);
    blk(x-0.58, x-0.26, 2.4, 2.8, z-0.17, z+0.17, C.pipeG);
  }
  // air-cooled condenser deck on top of the drum structure's middle bay
  // (spill-over of the rack fin-fans, ties the -Z structure visually to the spine)

  // =====================================================================
  // 8. STORAGE TANKS (two cone-roof tanks on the +Z front corner) piped to the rack
  // =====================================================================
  const TKS = [{x:9.8}, {x:19.6}], TZ = 12.6, TR = 4.4, TY0 = PAD+0.5, TH = 14.0, TTOP = TY0+TH;
  const shellMat = C.white.clone(); shellMat.side = THREE.DoubleSide; shellMat.userData.ao = true;
  TKS.forEach(({x:cx}, ti) => {
    vcyl(TR+0.35, PAD, TY0, cx, TZ, C.conc, 30);
    add(new THREE.CylinderGeometry(TR, TR, TH, 32, 1, true), shellMat, cx, TY0+TH/2, TZ);
    for(const y of [TY0+2.4, TY0+4.8, TY0+7.2, TY0+9.6]) ring(cx, y, TZ, TR+0.01, 0.025, C.insulD, 32);
    ring(cx, TTOP, TZ, TR, 0.09, C.white, 32);
    ring(cx, TTOP-0.6, TZ, TR+0.18, 0.15, C.white, 32);
    band(cx, TZ, TR+0.03, TTOP-3.0, TTOP-1.6, 8, team, 0.2);
    add(new THREE.ConeGeometry(TR+0.08, 1.7, 32), C.white, cx, TTOP+0.85, TZ);
    vcyl(0.45, TTOP+1.5, TTOP+1.95, cx, TZ, C.steel, 12);
    for(const a of [0.7, 2.6, 4.4]){ const vx = cx+2.4*Math.cos(a), vz = TZ+2.4*Math.sin(a), vy = TTOP+1.7*(1-2.4/(TR+0.08));
      vcyl(0.28, vy-0.2, vy+0.5, vx, vz, C.steelD, 10); vcyl(0.38, vy+0.5, vy+0.62, vx, vz, C.steel, 10); }
    for(const a of [0.4, 2.0, 3.7, 5.2]){ const fx = cx+(TR+0.28)*Math.cos(a), fz = TZ+(TR+0.28)*Math.sin(a); blk(fx-0.22, fx+0.22, TTOP-0.5, TTOP+0.05, fz-0.22, fz+0.22, C.redM); }
    // spiral stair up the shell
    const a0 = ti ? 0.3 : 3.3, a1 = a0+(ti ? 2.3 : 2.5), nS = 46, rise = (TTOP-PAD)/nS, posts = [];
    for(let i=0;i<nS;i++){
      const a = a0+(a1-a0)*(i+0.5)/nS, y = PAD+rise*(i+1);
      const st = add(new THREE.BoxGeometry(0.95, 0.06, 0.32), C.grate, cx+(TR+0.48)*Math.cos(a), y-0.03, TZ+(TR+0.48)*Math.sin(a));
      st.rotation.y = -a;
      if(i%2===0 || i===nS-1) posts.push([a,y]);
    }
    for(let i=0;i<posts.length;i++){
      const [a,y] = posts[i], ox = cx+(TR+0.93)*Math.cos(a), oz = TZ+(TR+0.93)*Math.sin(a);
      blk(ox-0.03, ox+0.03, y, y+1.0, oz-0.03, oz+0.03, C.yellow);
      if(i){ const [pa,py] = posts[i-1], qx = cx+(TR+0.93)*Math.cos(pa), qz = TZ+(TR+0.93)*Math.sin(pa);
        rod(V(qx,py+1.0,qz), V(ox,y+1.0,oz), 0.03, C.yellow, 5);
        rod(V(qx,py-0.06,qz), V(ox,y-0.06,oz), 0.045, C.steel, 4); }
    }
    // roof walkway ring with rail
    arcRail(cx, TZ, TR-0.15, TTOP+0.12, 0, TAU);
    // shell nozzle -> pipe to the rack
    const pz0 = TZ-TR;
    pipe([[cx-1.2, TY0+1.2, pz0-0.05],[cx-1.2, TY0+1.2, 5.6],[cx-1.2, T1+0.3, 5.6],[cx-1.2, T1+0.3, RZ1-0.6]], 0.26, C.pipeB, 10);
    flangeZ(cx-1.2, TY0+1.2, pz0+0.05, 0.4);
    blk(cx-1.5, cx-0.9, TY0+0.85, TY0+1.55, 6.9, 7.3, C.pipeG);
    ring(cx-1.2, TY0+1.85, 7.1, 0.3, 0.03, C.redM, 12);
    bar(V(cx-1.2, TY0+1.55, 7.1), V(cx-1.2, TY0+1.85, 7.1), 0.05, C.steelD);
    pipe([[cx+1.2, TTOP-0.2, pz0+0.05],[cx+1.2, TTOP-0.2, 5.2],[cx+1.2, T2+0.3, 5.2],[cx+1.2, T2+0.3, RZ1-0.6]], 0.2, C.pipeA, 10);
    for(const y of [T1+3, T2+1.5]) bar(V(cx+1.2, y, pz0+0.1), V(cx+1.2, y, 5.2), 0.12, C.steel);
    bar(V(cx-1.2, TY0+3.5, pz0+0.1), V(cx-1.2, TY0+3.5, 5.6), 0.12, C.steel);
    for(const xs of [cx-1.2]) { blk(xs-0.2, xs+0.2, PAD, TY0+0.95, 6.5, 6.9, C.conc); }
  });
  // bridge between the two tank roofs
  {
    const y = TTOP+0.12, xa = TKS[0].x+TR-0.2, xb = TKS[1].x-TR+0.2;
    blk(xa, xb, y-0.12, y, TZ-0.5, TZ+0.5, C.grate);
    for(const z of [TZ-0.5, TZ+0.5]) blk(xa, xb, y-0.35, y-0.12, z-0.06, z+0.06, C.steel);
    rail([[xa, TZ+0.47],[xb, TZ+0.47]], y, C.yellow, 1.05, 1.0); rail([[xa, TZ-0.47],[xb, TZ-0.47]], y, C.yellow, 1.05, 1.0);
  }
}});
