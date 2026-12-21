registerVehicle({ id:'oil-rts', name:'Oil well (standalone)', nation:'United States', role:'Pumps crude oil', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats} = K;
  const root = K.root;
  const team = mats.team;
  const PI = Math.PI;
  // Standalone RTS oil well. Lot: x -12..12 (front = +x), z -9..9 (same lot as the original).
  // One connected installation: tank battery (rear) -> production deck with separator,
  // heater-treater and scrubber (middle) -> giant pumpjack on a raised concrete well pad (front).

  // ---------- materials ----------
  const padM   = paint(0xc8bb98);   // thin caliche pad
  const conc   = paint(0xb6b3aa);
  const concD  = paint(0x8f8c84);
  const liner  = paint(0x55534e);
  const pj     = paint(0x8e9498);   // pumpjack grey
  const pjD    = paint(0x5f6468);
  const tankM  = paint(0xbea576);   // tan tanks
  const tankD  = paint(0xa48d60);
  const vesM   = paint(0xd0cab8);   // insulated vessels
  const vesD   = paint(0xaaa492);
  const deckM  = paint(0x6f7476);
  const frameM = paint(0x4f5559);
  const galv   = M(0xa4a9ab, {roughness:0.55});
  const pipeM  = M(0x55595b, {roughness:0.7});
  const motorM = paint(0x3e5363);
  const yellow = M(0xd8b02a, {roughness:0.6});
  const black  = mats.rubber;
  const red    = mats.red;
  const steel  = mats.steel;
  const dark   = mats.dark;
  const glass  = mats.glass;
  const lamp   = mats.lamp;

  // ---------- helpers ----------
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const UP = V(0,1,0);
  function orient(m, a, b){
    const d = V(b[0]-a[0], b[1]-a[1], b[2]-a[2]); const L = d.length();
    m.position.set((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return L;
  }
  const len3 = (a,b) => Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
  function rod(a, b, r, mat, seg=8, p=root){ const m = add(cyl(r, r, len3(a,b), seg), mat, 0,0,0, p); orient(m, a, b); return m; }
  function bar(a, b, w, d, mat, p=root, bev=0.012){ const m = add(box(w, len3(a,b), d, bev), mat, 0,0,0, p); orient(m, a, b); return m; }
  function ball(r, mat, x,y,z, p=root){ return add(new THREE.SphereGeometry(r, 10, 7), mat, x,y,z, p); }
  function cX(r, l, mat, x,y,z, seg=12, p=root, r2){ const m = add(cyl(r, r2===undefined?r:r2, l, seg), mat, x,y,z, p); m.rotation.z = PI/2; return m; }
  function cZ(r, l, mat, x,y,z, seg=12, p=root, r2){ const m = add(cyl(r, r2===undefined?r:r2, l, seg), mat, x,y,z, p); m.rotation.x = PI/2; return m; }
  function cY(r, l, mat, x,y0,z, seg=12, p=root, r2){ return add(cyl(r, r2===undefined?r:r2, l, seg), mat, x, y0+l/2, z, p); }
  // polyline pipe with elbow balls and flanges at the ends
  function run(pts, r, mat=pipeM, seg=8){
    for(let i=0;i<pts.length-1;i++) rod(pts[i], pts[i+1], r, mat, seg);
    for(let i=1;i<pts.length-1;i++) ball(r*1.25, mat, ...pts[i]);
  }
  function flangeAt(p, q, r, mat=pipeM){   // flange on segment p->q, placed 0.15 from p
    const L = len3(p,q), t = Math.min(0.25, L*0.3)/L;
    const c = [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t, p[2]+(q[2]-p[2])*t];
    const m = add(cyl(r*1.7, r*1.7, 0.07, 12), mat, 0,0,0); orient(m, c, [c[0]+(q[0]-p[0]), c[1]+(q[1]-p[1]), c[2]+(q[2]-p[2])]);
    m.position.set(...c);
    return m;
  }
  function bolts(cx, cy, cz, axis, rad, n, br, bl, mat=dark, a0=0){
    for(let i=0;i<n;i++){
      const a = a0 + i/n*PI*2, u = Math.cos(a)*rad, v = Math.sin(a)*rad;
      if(axis==='x') cX(br, bl, mat, cx, cy+u, cz+v, 6);
      else if(axis==='z') cZ(br, bl, mat, cx+u, cy+v, cz, 6);
      else add(cyl(br, br, bl, 6), mat, cx+u, cy, cz+v);
    }
  }
  // gate valve in a pipe along axis ('x','z','y'), pipe radius r
  function valve(x, y, z, axis, r, wheel=red){
    const s = r*2.2;
    if(axis==='x'){ add(box(s*1.3, s, s, 0.01), pipeM, x,y,z); cX(r*1.8, 0.05, pipeM, x-s*0.68, y, z, 10); cX(r*1.8, 0.05, pipeM, x+s*0.68, y, z, 10); }
    else if(axis==='z'){ add(box(s, s, s*1.3, 0.01), pipeM, x,y,z); cZ(r*1.8, 0.05, pipeM, x, y, z-s*0.68, 10); cZ(r*1.8, 0.05, pipeM, x, y, z+s*0.68, 10); }
    else { add(box(s, s*1.3, s, 0.01), pipeM, x,y,z); cY(r*1.8, 0.05, pipeM, x, y-s*0.68-0.025, z, 10); cY(r*1.8, 0.05, pipeM, x, y+s*0.68-0.025, z, 10); }
    if(axis==='y'){
      cX(r*0.6, s*1.6, pipeM, x+s*1.2, y, z, 8);
      const w = add(new THREE.TorusGeometry(r*1.9, r*0.24, 5, 14), wheel, x+s*2.0, y, z); w.rotation.y = PI/2;
    } else {
      cY(r*0.6, s*1.5, pipeM, x, y+s*0.5, z, 8);
      cY(r*0.18, s*0.6, steel, x, y+s*2.0, z, 6);
      const w = add(new THREE.TorusGeometry(r*1.9, r*0.24, 5, 14), wheel, x, y+s*2.05, z); w.rotation.x = PI/2;
      rod([x-r*1.9, y+s*2.05, z], [x+r*1.9, y+s*2.05, z], r*0.16, wheel, 4);
    }
  }
  // radial small part on a vertical cylinder (cx,cz) at radius rr, angle a, height y
  function radial(geo, mat, cx, cz, rr, a, y){
    const m = add(geo, mat, cx+Math.cos(a)*rr, y, cz+Math.sin(a)*rr); m.rotation.y = -a; return m;
  }
  // straight handrail along a polyline of [x,z] at deck height y (posts, top rail, knee rail, toe board)
  const postSet = new Set();
  function railing(pts, y, mat=yellow, h=1.07){
    for(let i=0;i<pts.length-1;i++){
      const [ax,az] = pts[i], [bx,bz] = pts[i+1];
      const L = Math.hypot(bx-ax, bz-az), n = Math.max(1, Math.ceil(L/1.5));
      for(let k=0;k<=n;k++){
        const x = ax+(bx-ax)*k/n, z = az+(bz-az)*k/n, key = x.toFixed(2)+','+z.toFixed(2)+','+y.toFixed(2);
        if(postSet.has(key)) continue; postSet.add(key);
        add(box(0.07, h, 0.07, 0.01), mat, x, y+h/2, z);
      }
      bar([ax, y+h, az], [bx, y+h, bz], 0.07, 0.07, mat);
      bar([ax, y+h*0.52, az], [bx, y+h*0.52, bz], 0.05, 0.05, mat);
      const tb = add(box(L, 0.13, 0.025, 0.004), mat, (ax+bx)/2, y+0.065, (az+bz)/2); tb.rotation.y = -Math.atan2(bz-az, bx-ax);
    }
  }
  // vertical ladder: rails at (x,z), y0..y1; n = outward normal [nx,nz] (climber stands on that side); cage from cy0
  function ladder(x, z, y0, y1, n, cy0, mat=yellow){
    const t = [-n[1], n[0]], hw = 0.23;
    for(const s of [-1,1]) rod([x+t[0]*hw*s, y0, z+t[1]*hw*s], [x+t[0]*hw*s, y1, z+t[1]*hw*s], 0.035, mat, 6);
    for(let y=y0+0.3; y<y1-0.05; y+=0.3) rod([x-t[0]*hw, y, z-t[1]*hw], [x+t[0]*hw, y, z+t[1]*hw], 0.02, mat, 5);
    if(cy0 === undefined || cy0 > y1-0.9) return;
    const cr = 0.4, d = Math.sqrt(cr*cr - hw*hw), alpha = Math.atan2(hw, d);
    const cx = x + n[0]*d, cz = z + n[1]*d, psi = Math.atan2(-n[1], n[0]);
    for(let y=cy0; y<=y1+0.01; y+=0.9){
      const g = group(cx, y, cz); g.rotation.y = psi;
      const h = add(new THREE.TorusGeometry(cr, 0.025, 4, 14, 2*PI-2*alpha), mat, 0,0,0, g);
      h.rotation.set(-PI/2, 0, -(PI-alpha));
    }
    for(const k of [-0.62, -0.31, 0, 0.31, 0.62]){
      const a = psi + k*(PI-alpha);   // around outward side
      const bx = cx + Math.cos(a)*cr, bz = cz - Math.sin(a)*cr;
      rod([bx, cy0, bz], [bx, Math.floor((y1-cy0)/0.9)*0.9+cy0, bz], 0.02, mat, 4);
    }
  }
  // team band segments on a straight face: from (x0,z0) to (x1,z1), centred height y, offset already applied
  function bandLine(x0, z0, x1, z1, y, h, nseg, th=0.05){
    const L = Math.hypot(x1-x0, z1-z0), seg = L/nseg, ang = -Math.atan2(z1-z0, x1-x0);
    for(let i=0;i<nseg;i++){
      const t = (i+0.5)/nseg, m = add(box(seg*0.8, h, th, 0.01), team, x0+(x1-x0)*t, y, z0+(z1-z0)*t);
      m.rotation.y = ang;
    }
  }
  // team band segments around a vertical cylinder
  function bandRing(cx, cz, r, y, h, nseg){
    for(let i=0;i<nseg;i++){
      const a0 = i/nseg*PI*2, len = PI*2/nseg*0.78;
      const m = add(new THREE.CylinderGeometry(r, r, h, 6, 1, true, a0, len), team, cx, y, cz);
      m.material = team;
    }
  }
  // C-shaped platform around a vertical vessel (gap centred on angle ga)
  function ringPlatform(cx, cz, r0, r1, y, ga, gap){
    const s = new THREE.Shape(), a1 = ga + gap/2, a2 = ga + 2*PI - gap/2;
    s.absarc(0, 0, r1, a1, a2, false); s.lineTo(Math.cos(a2)*r0, Math.sin(a2)*r0);
    s.absarc(0, 0, r0, a2, a1, true); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth:0.12, bevelEnabled:false, curveSegments:24});
    g.rotateX(PI/2);           // shape (x,y) -> (x, ., y)... depth goes down
    const m = add(g, deckM, cx, y, cz);
    // posts and rings on the outer edge
    const n = 14;
    for(let i=0;i<=n;i++){ const a = a1 + (a2-a1)*i/n; add(box(0.07, 1.07, 0.07, 0.01), yellow, cx+Math.cos(a)*(r1-0.05), y+0.535, cz+Math.sin(a)*(r1-0.05)); }
    for(const hh of [1.07, 0.55]){
      const tr = add(new THREE.TorusGeometry(r1-0.05, 0.035, 4, 28, a2-a1), yellow, cx, y+hh, cz);
      tr.rotation.set(PI/2, 0, a1);
    }
    // knee brackets under the platform to the shell
    for(let i=0;i<6;i++){ const a = a1 + (a2-a1)*(i+0.5)/6;
      bar([cx+Math.cos(a)*r0, y-0.9, cz+Math.sin(a)*r0], [cx+Math.cos(a)*(r1-0.15), y-0.1, cz+Math.sin(a)*(r1-0.15)], 0.08, 0.08, frameM); }
    return m;
  }

  // =====================================================================
  // 0. THIN BASE PAD (underside y = 0)
  // =====================================================================
  const G = 0.2;
  add(box(23.8, G, 17.8, 0.04), padM, 0, G/2, 0);

  // =====================================================================
  // 1. TANK BATTERY: two big bolted crude tanks in a concrete containment
  // =====================================================================
  const TX = -7.45, TR = 3.95, TB = G+0.6, TH = 9.8, TT = TB+TH, ROOF = 1.0;
  const TZS = [-4.5, 4.5];
  const RY = 8.6, HY = RY+0.5, GYR = RY+0.44;   // pipe rack top, fill header, gas line
  const roofY = r => TT + ROOF*(1 - Math.max(0, r-0.6)/(TR+0.06-0.6));
  // containment wall (low concrete bund) around both tanks
  {
    const WH = 1.4, x0 = -11.95, x1 = -3.2, zW = 8.9, t = 0.3;
    add(box(x1-x0, 0.03, 2*zW-0.1, 0.005), liner, (x0+x1)/2, G+0.015, 0);
    for(const s of [-1,1]){
      add(box(x1-x0, WH, t, 0.05), conc, (x0+x1)/2, G+WH/2, s*(zW-t/2));
      add(box(x1-x0+0.08, 0.1, t+0.08, 0.02), concD, (x0+x1)/2, G+WH+0.05, s*(zW-t/2));
      for(let x=x0+1.1; x<x1-0.3; x+=1.45) add(box(0.04, WH-0.1, 0.03, 0.004), concD, x, G+WH/2, s*(zW+0.005));
      bandLine(x0+0.3, s*(zW+0.02), x1-0.3, s*(zW+0.02), G+WH*0.55, 0.35, 5, 0.03);
    }
    add(box(t, WH, 2*zW, 0.05), conc, x0+t/2, G+WH/2, 0);
    add(box(t+0.08, 0.1, 2*zW+0.08, 0.02), concD, x0+t/2, G+WH+0.05, 0);
    for(let z=-8.4; z<8.5; z+=0.7) add(cyl(0.05, 0.05, 0.05, 6), dark, x0+t/2, G+WH+0.12, z);
    for(const sz of [-1,1]) for(let x=x0+0.5; x<x1-0.1; x+=0.7) add(cyl(0.05, 0.05, 0.05, 6), dark, x, G+WH+0.12, sz*(zW-t/2));
    for(let z=-7.5; z<8; z+=1.5) add(box(0.03, WH-0.1, 0.04, 0.004), concD, x0-0.005, G+WH/2, z);
    for(const s of [-1,1]) add(box(t, WH, 3.2, 0.05), conc, x1-t/2, G+WH/2, s*7.35);
  }
  for(const tz of TZS){
    const out = Math.sign(tz);     // outward (away from the gap)
    // ring foundation + shell + roof
    add(cyl(TR+0.25, TR+0.32, 0.6, 40), conc, TX, G+0.3, tz);
    add(cyl(TR, TR, TH, 40), tankM, TX, TB+TH/2, tz);
    add(cyl(TR+0.1, TR+0.1, 0.16, 40), tankD, TX, TT, tz);                // top angle
    add(cyl(0.6, TR+0.06, ROOF, 40), tankD, TX, TT+ROOF/2, tz);           // cone roof
    add(cyl(0.62, 0.62, 0.12, 16), tankM, TX, TT+ROOF+0.04, tz);
    add(cyl(TR+0.06, TR+0.06, 0.12, 40), tankD, TX, TB+0.06, tz);         // bottom chime
    // horizontal bolted seams with bolt rows, staggered vertical seams per course
    const NC = 6, ch = TH/NC;
    for(let k=1;k<NC;k++){
      const y = TB + k*ch;
      add(cyl(TR+0.035, TR+0.035, 0.08, 40), tankD, TX, y, tz);
      for(let i=0;i<30;i++) radial(box(0.06, 0.08, 0.08, 0.005), dark, TX, tz, TR+0.06, (i+0.5)/30*PI*2, y+0.09);
    }
    for(let k=0;k<NC;k++){
      for(let i=0;i<8;i++){
        const a = (i + (k%2)*0.5)/8*PI*2;
        radial(box(0.06, ch-0.12, 0.14, 0.005), tankD, TX, tz, TR+0.02, a, TB + (k+0.5)*ch);
        for(const f of [-0.3, 0, 0.3]) radial(box(0.05, 0.07, 0.07, 0.004), dark, TX, tz, TR+0.07, a, TB + (k+0.5+f)*ch);
      }
    }
    // team band near the top
    bandRing(TX, tz, TR+0.07, TT-1.55, 0.85, 12);
    // anchor chairs round the base
    for(let i=0;i<16;i++){
      const a = (i+0.25)/16*PI*2;
      radial(box(0.34, 0.55, 0.32, 0.02), tankD, TX, tz, TR+0.15, a, TB+0.28);
      radial(cyl(0.045, 0.045, 0.16, 6), dark, TX, tz, TR+0.2, a, TB+0.6);
    }
    // shell manway (outward side, low)
    {
      const a = out > 0 ? PI/2 : -PI/2, cx = TX, cz = tz + out*(TR+0.08);
      const mw = cZ(0.55, 0.16, tankD, cx, TB+1.35, cz, 18);
      cZ(0.62, 0.06, tankD, cx, TB+1.35, cz+out*0.09, 18);
      bolts(cx, TB+1.35, cz+out*0.13, 'z', 0.56, 16, 0.03, 0.06);
      rod([cx+0.6, TB+1.35, tz+out*TR], [cx+0.6, TB+2.4, tz+out*TR], 0.03, steel, 5);       // davit
      rod([cx+0.6, TB+2.4, tz+out*TR], [cx+0.6, TB+2.4, cz+out*0.1], 0.03, steel, 5);
    }
    // level gauge board (outward-rear side): guide pipe, float pulleys, target board
    {
      const a = out > 0 ? PI*0.62 : -PI*0.62;
      for(let y=TB+0.6; y<TT-0.3; y+=2.2) radial(box(0.3, 0.08, 0.1, 0.01), steel, TX, tz, TR+0.12, a, y);
      const gx = TX + Math.cos(a)*(TR+0.22), gz = tz + Math.sin(a)*(TR+0.22);
      rod([gx, TB+0.5, gz], [gx, TT+0.2, gz], 0.04, galv, 6);
      radial(box(0.34, 0.08, 0.1, 0.01), steel, TX, tz, TR+0.12, a, TT+0.12);
      radial(box(0.06, 0.5, 0.36, 0.01), lamp, TX, tz, TR+0.3, a, TB+5.6);
      radial(box(0.07, 0.08, 0.38, 0.005), red, TX, tz, TR+0.33, a, TB+5.7);
      const pu = add(new THREE.TorusGeometry(0.14, 0.04, 5, 12), steel, gx, TT+0.32, gz); pu.rotation.y = -a + PI/2;
    }
    // roof fittings: vent, thief hatch, gauge hatch, roof nozzles
    {
      const hz = tz - out*2.15, hy = roofY(2.15);
      cY(0.32, 0.35, tankD, TX, hy-0.05, hz, 14);  cY(0.38, 0.08, dark, TX, hy+0.3, hz, 14);  // thief hatch
      bolts(TX, hy+0.36, hz, 'y', 0.33, 8, 0.025, 0.05);
      add(box(0.08, 0.14, 0.3, 0.01), dark, TX+0.38, hy+0.38, hz);
      cY(0.18, 0.7, pipeM, TX-1.4, roofY(1.5)-0.1, tz-out*0.6, 10);              // pressure-vacuum vent
      add(cyl(0.34, 0.26, 0.3, 12), pipeM, TX-1.4, roofY(1.5)+0.75, tz-out*0.6);
      add(cyl(0.1, 0.36, 0.12, 12), pipeM, TX-1.4, roofY(1.5)+0.96, tz-out*0.6);
      cY(0.22, 0.4, tankD, TX+1.6, roofY(1.8)-0.1, tz+out*0.6, 12);              // gauge hatch
      cY(0.27, 0.07, dark, TX+1.6, roofY(1.8)+0.3, tz+out*0.6, 12);
      cY(0.12, 0.6, pipeM, TX, TT+ROOF-0.05, tz, 8);                             // centre vent
      add(cyl(0.05, 0.28, 0.2, 10), pipeM, TX, TT+ROOF+0.62, tz);
      cY(0.26, 0.5, tankD, TX-2.1, roofY(2.1)-0.1, tz+out*0.9, 12);              // roof manway
      cY(0.32, 0.07, dark, TX-2.1, roofY(2.1)+0.38, tz+out*0.9, 12);
      // roof edge handrail around the outer half
      const n = 10;
      for(let i=0;i<=n;i++){ const a = (out>0 ? 0 : PI) + (out>0 ? 1 : -1)*PI*i/n;
        add(box(0.07, 1.0, 0.07, 0.01), yellow, TX+Math.cos(a)*(TR-0.05), TT+0.55, tz+Math.sin(a)*(TR-0.05)); }
      const rr = add(new THREE.TorusGeometry(TR-0.05, 0.035, 4, 30, PI), yellow, TX, TT+1.05, tz);
      rr.rotation.set(PI/2, 0, out>0 ? 0 : PI);
    }
    // shell nozzles: fill (front, high, from the header), outlet + drain (low)
    {
      const fy = HY;                                       // matches header height
      const nx = TX + TR;
      cX(0.3, 0.12, tankD, nx+0.04, fy, tz, 14); bolts(nx+0.1, fy, tz, 'x', 0.25, 8, 0.025, 0.05);
      // outlet with valve, low front-outward
      const a = out*0.45, ox = TX + Math.cos(a)*TR, oz = tz + Math.sin(a)*TR;
      const p0 = [ox, TB+0.9, oz], p1 = [ox+0.9, TB+0.9, oz+out*0.42];
      rod(p0, p1, 0.12, pipeM, 10); valve((p0[0]+p1[0])/2, TB+0.9, (p0[2]+p1[2])/2, 'x', 0.12);
      cX(0.22, 0.08, pipeM, p1[0], TB+0.9, p1[2], 12);
      add(box(0.3, TB+0.9-G-0.12, 0.3, 0.02), concD, p1[0], (G+TB+0.78)/2, p1[2]);   // pipe stand
      // drain
      radial(cyl(0.09, 0.09, 0.5, 8), pipeM, TX, tz, TR+0.2, out*1.2, TB+0.35).rotation.z = PI/2;
    }
  }
  // equalizer line across the gap
  {
    const y = TB+1.6;
    rod([TX, y, -0.62], [TX, y, 0.62], 0.12, pipeM, 10);
    valve(TX, y, 0, 'z', 0.12);
    for(const s of [-1,1]) { cZ(0.22, 0.08, pipeM, TX, y, s*0.6, 12); }
  }

  // ---- catwalk over the tank gap, front column, T-platform, caged ladder from the deck ----
  const DY = 2.8;                     // production deck top
  const CY = TT + 0.55;               // catwalk deck top
  {
    // front column (lattice tower leg) with base plate
    const colX = -3.62;
    add(box(0.7, 0.08, 0.7, 0.01), dark, colX, G+0.04, 0);
    add(box(0.32, CY-G-0.1, 0.32, 0.02), frameM, colX, (G+CY-0.1)/2, 0);
    for(let y=G+0.4; y<CY-0.5; y+=1.6){ add(box(0.38, 0.06, 0.38, 0.005), frameM, colX, y, 0); }
    // struts from column to the deck frame
    bar([colX, DY-0.35, 0], [-3.05, DY-0.35, 0], 0.16, 0.16, frameM);
    bar([colX, DY+3.2, 0.15], [-3.05, DY-0.2, 1.2], 0.1, 0.1, frameM);
    bar([colX, DY+3.2, -0.15], [-3.05, DY-0.2, -1.2], 0.1, 0.1, frameM);
    // catwalk from x = -3.4 back to the T-platform
    const cx0 = -3.4, cx1 = TX + 0.7, w = 0.5;
    add(box(cx0-cx1, 0.1, 2*w, 0.01), deckM, (cx0+cx1)/2, CY-0.05, 0);
    for(const s of [-1,1]) add(box(cx0-cx1, 0.22, 0.08, 0.01), frameM, (cx0+cx1)/2, CY-0.2, s*w);
    for(let x=cx1+0.15; x<cx0; x+=0.3) add(box(0.025, 0.02, 2*w-0.05, 0.002), dark, x, CY+0.005, 0);
    // cross beams to both shells
    for(const x of [-5.0, -6.2]){
      const zs = TZS[1] - Math.sqrt(TR*TR - (x-TX)*(x-TX));
      add(box(0.18, 0.2, 2*zs+0.1, 0.01), frameM, x, CY-0.3, 0);
      for(const s of [-1,1]) add(box(0.3, 0.4, 0.06, 0.01), frameM, x, CY-0.3, s*(zs+0.03));
    }
    // T platform over both tank roofs
    const px0 = TX-0.7, px1 = TX+0.7, pw = 1.75;
    add(box(px1-px0, 0.1, 2*pw, 0.01), deckM, TX, CY-0.05, 0);
    for(const s of [-1,1]) add(box(px1-px0, 0.22, 0.08, 0.01), frameM, TX, CY-0.2, s*pw);
    for(let z=-pw+0.15; z<pw; z+=0.3) add(box(px1-px0-0.05, 0.02, 0.025, 0.002), dark, TX, CY+0.005, z);
    for(const s of [-1,1]) for(const x of [px0+0.1, px1-0.1]){
      const r = Math.hypot(x-TX, s*1.5 - TZS[s>0?1:0]);
      const y0 = roofY(r);
      add(box(0.1, CY-0.1-y0+0.05, 0.1, 0.01), frameM, x, (CY-0.1+y0-0.05)/2, s*1.5);
    }
    railing([[cx0, w], [px1, w], [px1, pw], [px0, pw], [px0, -pw], [px1, -pw], [px1, -w], [cx0, -w]], CY);
    // caged ladder from the deck up the front of the column
    ladder(-3.33, 0, DY, CY+1.1, [1, 0], DY+2.4);
    for(let y=DY+1.5; y<CY; y+=2.4) add(box(0.3, 0.08, 0.6, 0.01), frameM, -3.48, y, 0);   // ladder brackets
  }

  // =====================================================================
  // 2. PRODUCTION DECK (steel skid deck between tanks and well pad)
  // =====================================================================
  const DX0 = -3.05, DX1 = 1.45, DZ = 8.6;
  {
    add(box(DX1-DX0, 0.2, 2*DZ, 0.02), deckM, (DX0+DX1)/2, DY-0.1, 0);
    for(let z=-DZ+0.25; z<DZ; z+=0.5) add(box(DX1-DX0-0.1, 0.02, 0.03, 0.002), dark, (DX0+DX1)/2, DY+0.005, z);
    // fascia channels
    for(const s of [-1,1]){
      add(box(DX1-DX0+0.1, 0.36, 0.1, 0.01), frameM, (DX0+DX1)/2, DY-0.3, s*(DZ+0.02));
      bandLine(DX0+0.2, s*(DZ+0.08), DX1-0.2, s*(DZ+0.08), DY-0.3, 0.24, 2, 0.04);
    }
    for(const x of [DX0-0.02, DX1+0.02]){
      add(box(0.1, 0.36, 2*DZ+0.1, 0.01), frameM, x, DY-0.3, 0);
      bandLine(x + Math.sign(x)*0.06, -DZ+0.3, x + Math.sign(x)*0.06, DZ-0.3, DY-0.3, 0.24, 8, 0.04);
    }
    for(const x of [DX0-0.08, DX1+0.08]) for(let z=-DZ+0.3; z<DZ; z+=0.6) for(const y of [DY-0.42, DY-0.18]) add(box(0.04, 0.05, 0.05, 0.004), dark, x, y, z);
    // columns + bracing
    const cxs = [DX0+0.2, (DX0+DX1)/2, DX1-0.2], czs = [-DZ+0.2, -4.2, 0, 4.2, DZ-0.2];
    for(const x of cxs) for(const z of czs){
      add(box(0.26, DY-0.2-G, 0.26, 0.02), frameM, x, (G+DY-0.2)/2, z);
      add(box(0.5, 0.06, 0.5, 0.01), dark, x, G+0.03, z);
      bolts(x, G+0.07, z, 'y', 0.18, 4, 0.03, 0.05, dark, PI/4);
    }
    for(const x of [cxs[0], cxs[2]]) for(let i=0;i<czs.length-1;i++){
      bar([x, G+0.15, czs[i]], [x, DY-0.4, czs[i+1]], 0.08, 0.08, frameM);
      bar([x, G+0.15, czs[i+1]], [x, DY-0.4, czs[i]], 0.08, 0.08, frameM);
    }
    for(const z of [czs[0], czs[4]]) for(let i=0;i<2;i++){
      bar([cxs[i], G+0.15, z], [cxs[i+1], DY-0.4, z], 0.08, 0.08, frameM);
      bar([cxs[i+1], G+0.15, z], [cxs[i], DY-0.4, z], 0.08, 0.08, frameM);
    }
    // handrails (openings: ladder at rear centre, stair at front)
    railing([[DX0+0.05, 0.55], [DX0+0.05, DZ-0.05], [DX1-0.05, DZ-0.05], [DX1-0.05, -1.55]], DY);
    railing([[DX1-0.05, -2.65], [DX1-0.05, -DZ+0.05], [DX0+0.05, -DZ+0.05], [DX0+0.05, -0.55]], DY);
  }
  // short stair from the well pad up to the deck
  const PT = 1.8;   // well pad top
  {
    const z0 = -2.6, z1 = -1.6, n = 5;
    for(let i=0;i<n;i++){
      const y = PT + (i+0.5)*(DY-PT)/n, x = DX1 + 1.5 - (i+0.5)*0.3;
      add(box(0.3, 0.05, 1.0, 0.005), deckM, x, y, (z0+z1)/2);
    }
    for(const z of [z0, z1]){
      bar([DX1+1.6, PT, z], [DX1, DY-0.05, z], 0.06, 0.22, frameM);
      bar([DX1+1.6, PT+1.0, z], [DX1, DY+1.0, z], 0.05, 0.05, yellow);
      add(box(0.06, 1.0, 0.06, 0.01), yellow, DX1+1.55, PT+0.5, z);
    }
  }

  // ---- vessels on the deck ----
  const SX = -0.55, SZ = 5.3, SR = 1.3;      // vertical 3-phase separator
  const HX = -0.55, HZ = -5.3, HR2 = 1.5;    // heater-treater
  function vessel(x, z, r, skirtH, shellH, mat, matD){
    const y0 = DY;
    add(cyl(r*0.96, r*0.98, skirtH, 24), matD, x, y0+skirtH/2, z);
    add(cyl(r*1.18, r*1.18, 0.1, 24), dark, x, y0+0.05, z);                  // base ring
    for(let i=0;i<8;i++){ const a = (i+0.5)/8*PI*2; radial(cyl(0.05, 0.05, 0.14, 6), dark, x, z, r*1.08, a, y0+0.14); }
    const s0 = y0+skirtH, s1 = s0+shellH;
    add(cyl(r, r, shellH, 28), mat, x, (s0+s1)/2, z);
    const hd = add(new THREE.SphereGeometry(r, 28, 10, 0, PI*2, 0, PI/2), mat, x, s1, z); hd.scale.y = 0.5;
    add(cyl(r+0.03, r+0.03, 0.08, 28), matD, x, s1, z);
    add(cyl(r+0.03, r+0.03, 0.08, 28), matD, x, s0, z);
    for(let k=1;k<4;k++){ add(cyl(r+0.025, r+0.025, 0.05, 28), matD, x, s0 + k*shellH/4, z); }
    for(let i=0;i<24;i++){ const a = i/24*PI*2; radial(box(0.06, 0.1, 0.06, 0.004), dark, x, z, r+0.06, a, s1); radial(box(0.06, 0.1, 0.06, 0.004), dark, x, z, r+0.06, a, s0); }
    // skirt access opening
    radial(box(0.06, 0.8, 0.6, 0.01), dark, x, z, r*0.97, -PI/2*Math.sign(z), y0+0.6);
    return {s0, s1};
  }
  {
    const {s0, s1} = vessel(SX, SZ, SR, 1.2, 8.0, vesM, vesD);
    bandRing(SX, SZ, SR+0.04, s0+6.2, 0.7, 10);
    // manway (front)
    cX(0.42, 0.25, vesD, SX+SR+0.1, s0+1.2, SZ, 16); cX(0.5, 0.06, vesD, SX+SR+0.24, s0+1.2, SZ, 16);
    bolts(SX+SR+0.28, s0+1.2, SZ, 'x', 0.44, 14, 0.028, 0.06);
    // sight glass column
    const gx = SX + Math.cos(-0.5)*(SR+0.25), gz = SZ + Math.sin(-0.5)*(SR+0.25);
    rod([gx, s0+0.8, gz], [gx, s0+4.0, gz], 0.06, galv, 6);
    for(const y of [s0+0.8, s0+4.0]) radial(box(0.3, 0.1, 0.1, 0.01), galv, SX, SZ, SR+0.12, -0.5, y);
    radial(box(0.04, 2.6, 0.12, 0.005), glass, SX, SZ, SR+0.33, -0.5, s0+2.4);
    // top: gas outlet, relief valve
    const top = s1 + SR*0.5;
    cY(0.15, 0.35, pipeM, SX, top-0.05, SZ, 10);
    cY(0.12, 0.3, pipeM, SX+0.5, s1+0.4, SZ+0.3, 8); add(box(0.3, 0.3, 0.3, 0.02), red, SX+0.5, s1+0.85, SZ+0.3);
    cX(0.1, 0.4, pipeM, SX+0.75, s1+0.9, SZ+0.3, 8);
    // C platform + ladder
    const py = s0+7.4;
    ringPlatform(SX, SZ, SR+0.02, SR+0.95, py, 0, 0.55);
    ladder(SX+SR+0.32, SZ, DY, py+1.1, [1, 0], DY+2.4);
    for(let y=DY+1.4; y<py; y+=2.2) add(box(0.36, 0.08, 0.5, 0.01), frameM, SX+SR+0.14, y, SZ);
    // level controllers / gauges
    for(const [a,y] of [[2.6, s0+2.0],[2.6, s0+4.4],[-2.2, s0+3.0]]){
      radial(cyl(0.07, 0.07, 0.3, 8), pipeM, SX, SZ, SR+0.12, a, y).rotation.z = PI/2;
      radial(box(0.2, 0.32, 0.26, 0.02), red, SX, SZ, SR+0.33, a, y);
    }
  }
  {
    const {s0, s1} = vessel(HX, HZ, HR2, 1.0, 8.6, vesM, vesD);
    bandRing(HX, HZ, HR2+0.04, s0+6.8, 0.7, 10);
    // insulation jacket bands
    for(let k=0;k<9;k++) add(cyl(HR2+0.012, HR2+0.012, 0.04, 28), galv, HX, s0+0.5+k*0.95, HZ);
    // firebox / burner on the front
    add(box(0.9, 1.1, 1.1, 0.04), pjD, HX+HR2+0.2, s0+0.8, HZ);
    cX(0.38, 0.6, dark, HX+HR2+0.9, s0+0.8, HZ, 14);                         // flame arrestor
    cX(0.44, 0.08, steel, HX+HR2+1.22, s0+0.8, HZ, 14);
    bolts(HX+HR2+1.27, s0+0.8, HZ, 'x', 0.38, 10, 0.025, 0.05);
    run([[HX+HR2+0.5, s0+1.25, HZ+0.4], [HX+HR2+1.1, s0+1.25, HZ+0.4], [HX+HR2+1.1, DY+0.2, HZ+0.4]], 0.05);  // fuel train
    valve(HX+HR2+1.1, s0+0.4, HZ+0.4, 'y', 0.05);
    add(box(0.3, 0.4, 0.2, 0.02), mats.lamp, HX+HR2+0.85, s0+1.6, HZ+0.45);
    // exhaust stack beside the vessel
    const stx = HX+0.55, stz = HZ - HR2 - 0.42, sTop = DY + 13.2;
    run([[HX+0.55, s0+1.2, HZ-HR2+0.1], [stx, s0+1.2, stz]], 0.3, dark, 12);
    add(cyl(0.32, 0.32, sTop-(s0+1.2), 14), dark, stx, (s0+1.2+sTop)/2, stz);
    add(cyl(0.6, 0.12, 0.3, 14), dark, stx, sTop+0.35, stz);                  // rain cap
    for(let i=0;i<4;i++){ const a = i/4*PI*2+PI/4; bar([stx+Math.cos(a)*0.25, sTop, stz+Math.sin(a)*0.25], [stx+Math.cos(a)*0.35, sTop+0.3, stz+Math.sin(a)*0.35], 0.04, 0.04, dark); }
    for(let y=s0+3; y<sTop-0.5; y+=2.6){
      bar([stx, y, stz+0.25], [stx, y, HZ-HR2+0.05], 0.12, 0.12, frameM);
      add(cyl(0.36, 0.36, 0.12, 14), frameM, stx, y, stz);
    }
    bandRing(stx, stz, 0.34, sTop-1.4, 0.6, 6);
    // top fittings
    cY(0.14, 0.35, pipeM, HX, s1+HR2*0.5-0.05, HZ, 10);
    add(box(0.3, 0.3, 0.3, 0.02), red, HX, s1+HR2*0.5+0.4, HZ);
    // manway
    cX(0.42, 0.25, vesD, HX+HR2+0.1, s0+3.0, HZ, 16); cX(0.5, 0.06, vesD, HX+HR2+0.24, s0+3.0, HZ, 16);
    bolts(HX+HR2+0.28, s0+3.0, HZ, 'x', 0.44, 14, 0.028, 0.06);
    // platform + ladder
    const py = s0+8.0;
    ringPlatform(HX, HZ, HR2+0.02, HR2+0.95, py, 0, 0.5);
    ladder(HX+HR2+0.32, HZ+0.9, DY+1.9, py+1.1, [1, 0], DY+3.4);
    add(box(0.5, 0.08, 0.5, 0.01), frameM, HX+HR2+0.32, DY+1.85, HZ+0.9);
    rod([HX+HR2+0.32, DY, HZ+0.9], [HX+HR2+0.32, DY+1.82, HZ+0.9], 0.05, frameM, 6);
    for(let y=DY+3.0; y<py; y+=2.2) bar([HX+HR2+0.32, y, HZ+0.9], [HX+Math.cos(0.5)*HR2, y, HZ+Math.sin(0.5)*HR2], 0.08, 0.08, frameM);
    for(const [a,y] of [[2.5, s0+2.4],[2.5, s0+5.0],[-2.4, s0+4.0]]){
      radial(cyl(0.07, 0.07, 0.3, 8), pipeM, HX, HZ, HR2+0.12, a, y).rotation.z = PI/2;
      radial(box(0.2, 0.32, 0.26, 0.02), red, HX, HZ, HR2+0.33, a, y);
    }
  }
  // horizontal gas scrubber on saddles (centre of the deck)
  const GX = -0.55, GY = DY+1.55, GR = 0.85;
  {
    cZ(GR, 3.4, vesM, GX, GY, 0, 24);
    for(const s of [-1,1]){
      const hd = add(new THREE.SphereGeometry(GR, 24, 8, 0, PI*2, 0, PI/2), vesM, GX, GY, s*1.7); hd.rotation.x = s*PI/2; hd.scale.y = 0.55;
      cZ(GR+0.03, 0.08, vesD, GX, GY, s*1.7, 24);
      // saddle
      extrude([[GX-0.8, DY], [GX+0.8, DY], [GX+0.6, GY-0.45], [GX-0.6, GY-0.45]], 0.24, frameM, s*1.0, root, 0.02);
      add(box(1.8, 0.06, 0.4, 0.01), dark, GX, DY+0.03, s*1.0);
    }
    cZ(GR+0.02, 0.05, vesD, GX, GY, 0, 24);
    bandLine(GX+GR+0.03, -1.3, GX+GR+0.03, 1.3, GY, 0.4, 3, 0.04);
    cY(0.14, 0.4, pipeM, GX, GY+GR-0.1, 1.0, 10);  cY(0.14, 0.4, pipeM, GX, GY+GR-0.1, -1.0, 10);
    cY(0.12, 0.35, pipeM, GX+0.3, GY+GR-0.15, 0, 8); add(box(0.28, 0.28, 0.28, 0.02), red, GX+0.3, GY+GR+0.3, 0);
    cY(0.08, 0.5, pipeM, GX, DY, 0.4, 8);   // drain
  }
  // control cabinet + meter run on the deck front
  {
    add(box(0.6, 1.9, 1.4, 0.03), galv, 0.9, DY+0.95, 0.9);
    add(box(0.04, 1.6, 0.6, 0.005), steel, 1.21, DY+1.0, 0.6); add(box(0.04, 1.6, 0.6, 0.005), steel, 1.21, DY+1.0, 1.22);
    add(box(0.8, 0.08, 1.6, 0.01), galv, 0.9, DY+1.95, 0.9);
    add(box(0.05, 0.12, 0.12, 0.01), lamp, 1.23, DY+1.6, 0.25);
    // meter run along z
    const my = DY+0.75;
    run([[GX, GY+GR+0.3, -1.0], [GX, DY+3.0, -1.0], [0.9, DY+3.0, -1.0], [0.9, my, -1.0], [0.9, my, -1.4]], 0.12);
    add(box(0.5, 0.5, 0.5, 0.03), steel, 0.9, my, -1.15);                 // orifice fitting
    add(box(0.4, 0.5, 0.3, 0.02), galv, 0.9, my+0.55, -1.15);              // flow computer
    for(const z of [-1.4]) add(box(0.3, my-DY, 0.3, 0.02), frameM, 0.9, (DY+my)/2-0.1, z);
    run([[0.9, my, -1.4], [0.9, DY+0.12, -1.4]], 0.12);
  }
  // pipe rack across the deck rear
  {
    for(const z of [-2.6, 2.6]){
      for(const x of [-2.9, -1.95]){ add(box(0.24, RY-0.1-DY, 0.24, 0.02), frameM, x, (DY+RY-0.1)/2, z); add(box(0.4, 0.05, 0.4, 0.01), dark, x, DY+0.03, z); }
      for(const y of [RY-0.1, DY+4.0, DY+1.0]) add(box(1.2, 0.2, 0.2, 0.01), frameM, -2.425, y, z);
      bar([-2.9, DY+1.1, z], [-1.95, DY+3.9, z], 0.08, 0.08, frameM);
      bar([-1.95, DY+4.1, z], [-2.9, RY-0.2, z], 0.08, 0.08, frameM);
    }
    for(const [xb, xp] of [[-2.62, -2.9], [-2.2, -1.95]]){
      add(box(0.18, 0.2, 9.0, 0.01), frameM, xb, RY+0.1, 0);
      bar([xp, RY-2.0, -2.6], [xb, RY, -4.3], 0.1, 0.1, frameM);
      bar([xp, RY-2.0, 2.6], [xb, RY, 4.3], 0.1, 0.1, frameM);
    }
    // pipe shoes / U-bolts
    for(const z of [-4.2, -1.3, 1.3, 4.2]) add(box(0.14, 0.1, 0.36, 0.01), dark, -2.62, RY+0.25, z);
    for(const z of [1.3, 2.6, 4.2]) add(box(0.12, 0.1, 0.3, 0.01), dark, -2.2, RY+0.25, z);
  }
  // ---- pipework ----
  {
    const hy = HY, hx = -2.62;
    // treater -> header -> both tanks
    run([[HX-HR2+0.05, hy, HZ], [hx, hy, HZ], [hx, hy, 4.5], [-3.5, hy, 4.5]], 0.2);
    rod([hx, hy, -4.5], [-3.5, hy, -4.5], 0.2, pipeM, 10);
    valve(-3.1, hy, -4.5, 'x', 0.2); valve(-3.1, hy, 4.5, 'x', 0.2);
    cX(0.34, 0.08, pipeM, HX-HR2+0.08, hy, HZ, 14);
    for(const z of [-3.6, -1.5, 1.5, 3.6]) cZ(0.32, 0.07, pipeM, hx, hy, z, 14);
    // separator gas -> rack -> scrubber
    const gy = GYR, gxp = -2.2, top = DY+1.2+8.0+SR*0.5+0.25;
    run([[SX, top, SZ], [SX, top+0.4, SZ], [gxp, top+0.4, SZ], [gxp, gy, SZ], [gxp, gy, 1.0], [gxp, DY+3.0, 1.0], [GX, DY+3.0, 1.0], [GX, GY+GR+0.3, 1.0]], 0.14);
    for(const y of [DY+5.0, DY+7.5]) bar([gxp, y, SZ], [SX-SR*0.85, y, SZ-SR*0.5], 0.08, 0.08, frameM);
    valve(gxp, DY+4.5, 1.0, 'y', 0.14);
    // separator oil -> heater-treater (low header along the rack)
    const ly = DY+1.6, lx = -2.45;
    run([[SX-SR+0.05, ly, SZ], [lx, ly, SZ], [lx, ly, HZ], [HX-HR2+0.05, ly, HZ]], 0.12);
    valve(lx, ly, 2.0, 'z', 0.12); valve(lx, ly, -2.0, 'z', 0.12);
    for(const z of [-3.6, 3.6]) add(box(0.25, ly-DY-0.1, 0.25, 0.02), frameM, lx, DY+(ly-DY-0.1)/2, z);
    // water leg from the separator bottom to the deck drain
    run([[SX+0.6, DY+1.2, SZ-1.15], [SX+0.6, DY+0.4, SZ-1.6], [SX+0.6, DY+0.12, SZ-1.6]], 0.09);
  }

  // =====================================================================
  // 3. RAISED CONCRETE WELL PAD + GIANT PUMPJACK (+ flank equipment)
  // =====================================================================
  const PX0 = 1.55, PX1 = 11.85, PZW = 8.6;
  {
    add(box(PX1-PX0+0.1, 0.35, 2*PZW+0.2, 0.05), concD, (PX0+PX1)/2, G+0.175, 0);        // footing step
    add(box(PX1-PX0, PT-G, 2*PZW, 0.18), conc, (PX0+PX1)/2, (G+PT)/2, 0);
    // saw-cut joints on the top
    for(const x of [4.1, 6.7, 9.3]) add(box(0.04, 0.012, 2*PZW-0.4, 0.002), concD, x, PT+0.004, 0);
    for(const z of [-4.6, 4.6]) add(box(PX1-PX0-0.4, 0.012, 0.04, 0.002), concD, (PX0+PX1)/2, PT+0.004, z);
    // edge armour angles, panel joints and team bands on both long sides and the front
    for(const s of [-1,1]){
      add(box(PX1-PX0-0.2, 0.08, 0.08, 0.01), steel, (PX0+PX1)/2, PT-0.06, s*(PZW+0.01));
      bandLine(PX0+0.4, s*(PZW+0.03), PX1-0.4, s*(PZW+0.03), (G+PT)/2+0.1, 0.45, 6);
      for(let x=PX0+0.9; x<PX1-0.5; x+=1.7) add(box(0.05, PT-G-0.4, 0.03, 0.004), concD, x, (G+PT)/2, s*(PZW+0.005));
    }
    bandLine(PX1+0.03, -PZW+0.6, PX1+0.03, PZW-0.6, (G+PT)/2+0.1, 0.45, 8);
    add(box(0.08, 0.08, 2*PZW-0.2, 0.01), steel, PX1+0.01, PT-0.06, 0);
    for(let z=-PZW+1.0; z<PZW-0.5; z+=1.7) add(box(0.03, PT-G-0.4, 0.05, 0.004), concD, PX1+0.005, (G+PT)/2, z);
  }
  // pumpjack geometry (exaggerated: ~1.5x wide, very tall)
  const SB = PT + 0.7;                 // top of base rails
  const SHAFT = [4.4, 5.55];           // crankshaft
  const CA = 100*PI/180;               // crank (wrist-pin direction)
  const CL = 2.0;                      // wrist pin radius
  const PIN = [SHAFT[0]+Math.cos(CA)*CL, SHAFT[1]+Math.sin(CA)*CL];
  const PIV = [6.7, 14.0];             // saddle bearing
  const HRAD = 4.3;                    // horse-head arc radius
  const WX = PIV[0] + HRAD;            // 11.0 wellhead
  const BEAMY = 14.65, BEAMH = 1.2;
  const EQX = 3.9, EQY = 13.62;
  const CZ = 2.2;                      // crank arm plane
  const RZ = 3.1;                      // base rail z
  {
    // base: two long I-beam rails + cross members, grout pads, anchor bolts
    for(const s of [-1,1]){
      const z = s*RZ, xm = 6.25, L = 7.3;
      add(box(L, SB-PT-0.14, 0.1, 0.005), pj, xm, (PT+SB)/2, z);
      add(box(L, 0.07, 0.6, 0.008), pj, xm, PT+0.035, z);
      add(box(L, 0.07, 0.6, 0.008), pj, xm, SB-0.035, z);
      for(let x=2.9; x<9.8; x+=0.55) for(const f of [-1,1]) add(cyl(0.04, 0.04, 0.08, 6), dark, x, SB+0.02, z+f*0.22);
      for(let x=3.0; x<9.7; x+=0.9) for(const f of [-1,1]) add(box(0.04, SB-PT-0.16, 0.24, 0.004), pjD, x, (PT+SB)/2, z+f*0.15);
      for(const x of [2.9, 4.6, 6.3, 8.0, 9.7]) for(const f of [-1,1]) add(cyl(0.05, 0.05, 0.16, 6), dark, x, PT+0.1, z+f*0.38);
    }
    for(const x of [2.85, 5.85, 6.6, 7.9, 9.7]) add(box(0.32, 0.5, 2*RZ-0.1, 0.01), pj, x, PT+0.35, 0);
    // gear reducer sub-base
    add(box(2.4, 1.6, 2.6, 0.04), pj, SHAFT[0]+0.1, SB+0.8, 0);
    add(box(2.6, SB-PT, 2.8, 0.03), pjD, SHAFT[0]+0.1, (PT+SB)/2, 0);
    for(const s of [-1,1]) for(const x of [-0.9, 0, 0.9]) add(box(0.08, 1.4, 0.2, 0.005), pjD, SHAFT[0]+0.1+x, SB+0.8, s*1.32);
    const GB0 = SB+1.6;
    const gs = 1.6, gp = [[-1.0,-0.9],[0.98,-0.9],[0.98,-0.2],[0.78,0.33],[0.4,0.61],[0,0.68],[-0.4,0.61],[-0.78,0.33],[-1.0,-0.1]]
      .map(([x,y]) => [SHAFT[0] + x*gs, Math.max(GB0, SHAFT[1] + y*gs)]);
    extrude(gp, 2.4, pj, 0, root, 0.07);
    add(box(3.45, 0.14, 2.55, 0.01), pjD, SHAFT[0], SHAFT[1]-0.3*gs, 0);           // split-line flange
    for(let i=0;i<11;i++) for(const s of [-1,1]) add(cyl(0.045, 0.045, 0.16, 6), dark, SHAFT[0]-1.5+i*0.3, SHAFT[1]-0.3*gs+0.1, s*1.22);
    for(let i=0;i<5;i++) for(const s of [-1,1]) add(box(0.07, 0.8, 0.07, 0.005), pjD, SHAFT[0]-1.2+i*0.6, GB0+0.45, s*1.21);
    cY(0.12, 0.3, pjD, SHAFT[0]-0.6, SHAFT[1]+0.62*gs, 0.4, 8);                  // breather
    add(box(0.5, 0.1, 0.4, 0.01), pjD, SHAFT[0]+0.5, SHAFT[1]+0.64*gs, 0);        // inspection cover
    // crankshaft, bearing caps
    cZ(0.26, 5.0, steel, SHAFT[0], SHAFT[1], 0, 14);
    for(const s of [-1,1]){ cZ(0.5, 0.16, pjD, SHAFT[0], SHAFT[1], s*1.26, 16); bolts(SHAFT[0], SHAFT[1], s*1.35, 'z', 0.37, 8, 0.045, 0.08); }
    // input shaft + brake drum
    const INP = [SHAFT[0]-1.25, SHAFT[1]-0.75];
    cZ(0.13, 3.4, steel, INP[0], INP[1], -0.2, 10);
    cZ(0.4, 0.14, pjD, INP[0], INP[1], 1.25, 14);
    cZ(0.58, 0.25, dark, INP[0], INP[1], 1.46, 18);                          // brake drum
    // crank arms with big counterweights
    for(const s of [-1,1]){
      const g = group(SHAFT[0], SHAFT[1], s*CZ); g.rotation.z = CA;
      extrude([[2.4,-0.32],[2.4,0.32],[0.5,0.55],[-1.2,0.64],[-3.5,0.64],[-3.5,-0.64],[-1.2,-0.64],[0.5,-0.55]], 0.36, pj, 0, g, 0.05);
      cZ(0.6, 0.5, pjD, 0, 0, 0, 18, g);
      cZ(0.22, 1.2, steel, CL, 0, s*0.4, 12, g);                             // wrist pin
      for(const f of [-1,1]){
        extrude([[-1.6,-0.95],[-1.6,0.95],[-2.45,1.12],[-3.35,1.04],[-3.65,0.68],[-3.65,-0.68],[-3.35,-1.04],[-2.45,-1.12]], 0.36, pjD, f*0.36, g, 0.06);
        cZ(0.11, 1.0, steel, -2.55, 0, 0, 8, g);
        add(box(0.22, 1.25, 0.05, 0.008), dark, -2.05, 0, f*0.56, g);        // adjuster rack
        for(const yy of [-0.7, 0, 0.7]) cZ(0.07, 0.08, dark, -3.1, yy, f*0.56, 6, g);
        team && add(box(0.5, 0.9, 0.04, 0.01), team, -2.85, 0, f*0.565, g);   // team plate on the weights
      }
      for(let k=0;k<5;k++) cZ(0.075, 0.08, dark, 0.8+k*0.3, 0, s*0.2, 6, g);
    }
    // pitman arms + equalizer
    for(const s of [-1,1]){
      const z = s*3.0;
      bar([PIN[0], PIN[1], z], [EQX, EQY, z], 0.36, 0.24, pj);
      for(const t of [0.2, 0.4, 0.6, 0.8]){ const x = PIN[0]+(EQX-PIN[0])*t, y = PIN[1]+(EQY-PIN[1])*t; add(box(0.48, 0.07, 0.3, 0.005), pjD, x, y, z); }
      add(box(0.7, 0.7, 0.38, 0.03), pjD, PIN[0], PIN[1], z);
      add(box(0.62, 0.62, 0.38, 0.03), pjD, EQX, EQY, z);
      bolts(PIN[0], PIN[1], z+s*0.21, 'z', 0.24, 4, 0.045, 0.06, dark, PI/4);
      bolts(EQX, EQY, z+s*0.21, 'z', 0.21, 4, 0.045, 0.06, dark, PI/4);
    }
    add(box(0.62, 0.52, 6.3, 0.03), pj, EQX, EQY, 0);                         // equalizer
    add(box(0.9, BEAMY-BEAMH/2-EQY-0.2, 1.4, 0.03), pjD, EQX, (EQY+BEAMY-BEAMH/2)/2+0.05, 0);   // tail bearing
    cZ(0.14, 1.6, steel, EQX, (EQY+BEAMY-BEAMH/2)/2+0.05, 0, 8);
    // walking beam (wide I-beam)
    const BX0 = 3.3, BX1 = 10.0, BL = BX1-BX0, BC = (BX0+BX1)/2;
    add(box(BL, BEAMH-0.18, 0.2, 0.005), pj, BC, BEAMY, 0);
    add(box(BL, 0.1, 1.4, 0.012), pj, BC, BEAMY+BEAMH/2-0.05, 0);
    add(box(BL, 0.1, 1.4, 0.012), pj, BC, BEAMY-BEAMH/2+0.05, 0);
    for(let x=BX0+0.3; x<BX1-0.1; x+=0.6) for(const s of [-1,1]) add(box(0.07, BEAMH-0.22, 0.58, 0.004), pjD, x, BEAMY, s*0.39);
    for(let x=BX0+0.2; x<BX1; x+=0.45) for(const s of [-1,1]) add(cyl(0.04, 0.04, 0.06, 6), dark, x, BEAMY+BEAMH/2+0.02, s*0.55);
    for(const s of [-1,1]) bandLine(BX0+0.5, s*0.71, 9.0, s*0.71, BEAMY, 0.6, 5, 0.04);
    for(let x=BX0+0.2; x<BX1; x+=0.45) for(const s of [-1,1]) add(cyl(0.04, 0.04, 0.06, 6), dark, x, BEAMY-BEAMH/2-0.02, s*0.55);
    // horse head
    {
      const pts = [[9.2, BEAMY+BEAMH/2+0.25]];
      for(let i=0;i<=14;i++){ const a = (26 - i*52/14)*PI/180; pts.push([PIV[0]+HRAD*Math.cos(a), PIV[1]+HRAD*Math.sin(a)]); }
      pts.push([10.1, PIV[1]-1.85], [9.55, PIV[1]-1.2], [9.2, PIV[1]-0.3]);
      extrude(pts, 1.8, pj, 0, root, 0.06);
      const fp = add(new THREE.CylinderGeometry(HRAD+0.03, HRAD+0.03, 1.9, 40, 1, true, PI/2-26*PI/180, 52*PI/180), pjD, PIV[0], PIV[1], 0);
      fp.rotation.x = PI/2; fp.material = paint(0x5f6468, {side:THREE.DoubleSide});
      for(const s of [-1,1]){
        add(box(1.2, 0.08, 0.04, 0.006), pjD, 9.85, PIV[1], s*0.92);
        add(box(0.08, 3.0, 0.04, 0.006), pjD, 9.75, PIV[1]-0.1, s*0.92);
        add(box(0.6, 0.08, 0.04, 0.006), pjD, 10.15, PIV[1]-1.0, s*0.92);
        extrude([[9.45, PIV[1]+0.5],[10.35, PIV[1]+0.5],[10.45, PIV[1]+1.4],[9.45, PIV[1]+1.4]], 0.05, team, s*0.93, root, 0.01);
        for(const [x,y] of [[9.5,PIV[1]-0.8],[9.5,PIV[1]+1.6],[10.2,PIV[1]-1.4],[10.4,PIV[1]+1.7],[9.35,PIV[1]+0.2],[10.3,PIV[1]+0.2]]) cZ(0.05, 0.06, dark, x, y, s*0.93, 6);
        // grooved rope face rims
        const rim = add(new THREE.CylinderGeometry(HRAD+0.09, HRAD+0.09, 0.12, 20, 1, true, PI/2-26*PI/180, 52*PI/180), paint(0x5f6468, {side:THREE.DoubleSide}), PIV[0], PIV[1], s*0.9); rim.rotation.x = PI/2;
      }
      add(box(0.7, 0.5, 1.5, 0.03), pjD, 9.55, BEAMY, 0);                     // head-to-beam latch
      for(let i=0;i<=12;i++){ const a = (24 - i*48/12)*PI/180; for(const s of [-1,1]) cZ(0.045, 0.06, dark, PIV[0]+(HRAD-0.2)*Math.cos(a), PIV[1]+(HRAD-0.2)*Math.sin(a), s*0.92, 6); }
      cZ(0.11, 2.0, steel, 9.55, BEAMY, 0, 8);
    }
    // Samson post: 4 legs
    const ST = PIV[1]-0.45;
    const legs = [[[9.2, SB, RZ], [6.95, ST, 0.75]], [[9.2, SB, -RZ], [6.95, ST, -0.75]], [[6.25, SB, RZ-0.2], [6.45, ST, 0.75]], [[6.25, SB, -RZ+0.2], [6.45, ST, -0.75]]];
    for(const [a,b] of legs){ bar(a, b, 0.42, 0.42, pj); add(box(0.75, 0.1, 0.75, 0.01), pjD, a[0], SB+0.05, a[2]); bolts(a[0], SB+0.1, a[2], 'y', 0.28, 4, 0.04, 0.08, dark, PI/4); }
    const lp = (L, t) => [L[0][0]+(L[1][0]-L[0][0])*t, L[0][1]+(L[1][1]-L[0][1])*t, L[0][2]+(L[1][2]-L[0][2])*t];
    const TL = [0.18, 0.38, 0.58, 0.78];
    for(const t of TL){
      bar(lp(legs[0],t), lp(legs[1],t), 0.16, 0.16, pj);
      bar(lp(legs[2],t), lp(legs[3],t), 0.16, 0.16, pj);
      bar(lp(legs[0],t), lp(legs[2],t), 0.16, 0.16, pj);
      bar(lp(legs[1],t), lp(legs[3],t), 0.16, 0.16, pj);
    }
    const TP = [[0, TL[0]], [TL[0], TL[1]], [TL[1], TL[2]], [TL[2], TL[3]]];
    for(const [i,j] of [[0,2],[1,3]]) for(const [t0,t1] of TP.slice(1)) bar(lp(legs[i],t0), lp(legs[j],t1), 0.11, 0.11, pjD);
    for(const [t0,t1] of TP.slice(1)){ bar(lp(legs[0],t0), lp(legs[1],t1), 0.11, 0.11, pjD); bar(lp(legs[1],t0), lp(legs[0],t1), 0.11, 0.11, pjD); }
    for(const L of legs) for(const t of TL){ const p = lp(L,t); add(box(0.5, 0.5, 0.06, 0.01), pjD, p[0], p[1], p[2]); }   // gusset plates
    for(const L of legs) for(const t of TL) for(const [u,v] of [[-0.15,-0.15],[0.15,-0.15],[-0.15,0.15],[0.15,0.15]]){ const p = lp(L,t); cZ(0.04, 0.1, dark, p[0]+u, p[1]+v, p[2], 6); }
    // saddle bearing
    add(box(1.1, 0.16, 1.8, 0.02), pjD, PIV[0], ST+0.08, 0);
    add(box(0.9, 0.36, 1.6, 0.03), pjD, PIV[0], ST+0.33, 0);
    cZ(0.17, 2.1, steel, PIV[0], ST+0.33, 0, 10);
    for(const s of [-1,1]){ cZ(0.26, 0.08, pjD, PIV[0], ST+0.33, s*0.85, 12); bolts(PIV[0], ST+0.33, s*0.91, 'z', 0.18, 6, 0.03, 0.05); }
    add(box(1.5, 0.1, 1.5, 0.01), pjD, PIV[0], BEAMY-BEAMH/2-0.05, 0);
    // work platform under the saddle + caged ladder on the rear legs
    const PLY = ST - 1.3;
    add(box(1.8, 0.1, 2.8, 0.01), deckM, 6.75, PLY, 0);
    for(let z=-1.3; z<1.4; z+=0.3) add(box(1.75, 0.02, 0.025, 0.002), dark, 6.75, PLY+0.055, z);
    for(const s of [-1,1]) add(box(1.8, 0.2, 0.08, 0.01), frameM, 6.75, PLY-0.15, s*1.4);
    railing([[5.9, 0.35], [5.9, 1.4], [7.65, 1.4], [7.65, -1.4], [5.9, -1.4], [5.9, -0.35]], PLY+0.05);
    ladder(5.75, 0, SB, PLY+1.1, [-1, 0], 7.0);
    add(box(0.6, 0.06, 0.6, 0.01), pjD, 5.75, SB+0.03, 0);
    for(const t of TL){ const y = SB + (ST-SB)*t, xr = 6.25 + 0.2*t; add(box(xr-5.75+0.1, 0.1, 0.3, 0.01), pjD, (5.75+xr)/2, y, 0); }
    // prime mover: electric motor on a raised slide base
    const MX = 2.2, MZ = 0.1, MR = 0.68, MY = SB+0.95+MR;
    add(box(1.2, SB+0.95-PT, 1.5, 0.03), pjD, MX, (PT+SB+0.95)/2, MZ);
    for(const s of [-1,1]) add(box(1.1, 0.1, 0.14, 0.01), steel, MX, SB+0.98, MZ+s*0.5);
    for(const s of [-1,1]) for(const x of [-0.4, 0.4]) add(cyl(0.04, 0.04, 0.1, 6), dark, MX+x, SB+1.05, MZ+s*0.5);
    cZ(MR, 1.3, motorM, MX, MY, MZ, 20);
    for(let i=0;i<8;i++) cZ(MR+0.03, 0.05, motorM, MX, MY, MZ-0.56+i*0.16, 20);
    cZ(MR-0.06, 0.15, motorM, MX, MY, MZ+0.72, 20);
    cZ(MR-0.06, 0.15, motorM, MX, MY, MZ-0.72, 20);
    for(const s of [-1,1]) add(box(0.22, 0.3, 1.1, 0.01), motorM, MX+s*0.42, SB+1.1, MZ);   // feet
    add(box(0.42, 0.3, 0.36, 0.02), motorM, MX, MY+MR+0.1, MZ+0.15);           // terminal box
    cZ(0.08, 1.9, steel, MX, MY, MZ-0.95, 8);
    // belt guard on the brake-side
    {
      const c1 = [MX, MY, 0.55], c2 = [INP[0], INP[1], 0.75], pts = [];
      const ang = Math.atan2(c2[1]-c1[1], c2[0]-c1[0]);
      for(let i=0;i<=8;i++){ const a = ang+PI/2 + i/8*PI; pts.push([c1[0]+Math.cos(a)*c1[2], c1[1]+Math.sin(a)*c1[2]]); }
      for(let i=0;i<=8;i++){ const a = ang-PI/2 + i/8*PI; pts.push([c2[0]+Math.cos(a)*c2[2], c2[1]+Math.sin(a)*c2[2]]); }
      extrude(pts, 0.36, yellow, -1.55, root, 0.04);
      for(const [x,y] of [[MX, MY], [INP[0], INP[1]]]) cZ(0.12, 0.06, dark, x, y, -1.76, 8);
      bar([INP[0]+0.2, INP[1]-0.6, -1.55], [INP[0]+0.2, SB+0.6, -1.32], 0.1, 0.1, pjD);
      bar([MX, MY-0.5, -1.55], [MX, SB+0.8, -0.7], 0.1, 0.1, pjD);
    }
    // brake lever and stand
    bar([INP[0], INP[1]-0.5, 1.7], [3.0, SB+0.5, 1.75], 0.08, 0.08, red);
    add(box(0.3, SB+0.5-PT, 0.3, 0.02), pjD, 3.0, (PT+SB+0.5)/2, 1.75);
    // pump-off controller cabinet + conduit
    add(box(0.18, 1.4, 0.18, 0.01), galv, 2.3, PT+0.7, -3.9);
    add(box(0.5, 0.9, 0.7, 0.03), galv, 2.3, PT+1.6, -3.9);
    add(box(0.04, 0.7, 0.55, 0.005), steel, 2.57, PT+1.6, -3.9);
    add(box(0.06, 0.12, 0.12, 0.01), lamp, 2.3, PT+2.1, -3.52);
    run([[2.3, PT+1.2, -3.55], [2.3, PT+0.05, -3.55], [2.3, PT+0.05, -0.66]], 0.04, galv, 6);
  }
  // wellhead ("Christmas tree") on a cellar grate, bridle + polished rod
  const s = 1.6, WB = PT+0.06, TEEY = WB+1.3*s;
  {
    add(box(1.6, 0.06, 2.2, 0.01), dark, WX, PT+0.03, 0);
    for(let i=0;i<5;i++) add(box(0.04, 0.03, 2.1, 0.003), steel, WX-0.6+i*0.3, PT+0.075, 0);
    cY(0.26*s, 0.3*s, steel, WX, WB, 0, 16);
    cY(0.36*s, 0.07*s, steel, WX, WB+0.3*s, 0, 16); bolts(WX, WB+0.335*s, 0, 'y', 0.31*s, 8, 0.035, 0.16);
    cY(0.2*s, 0.25*s, steel, WX, WB+0.37*s, 0, 14);
    cY(0.29*s, 0.06*s, steel, WX, WB+0.62*s, 0, 14); bolts(WX, WB+0.65*s, 0, 'y', 0.24*s, 8, 0.032, 0.15);
    for(const f of [-1,1]){ cZ(0.06*s, 0.35*s, steel, WX, WB+0.18*s, f*0.42*s, 8); cZ(0.1*s, 0.08*s, steel, WX, WB+0.18*s, f*0.6*s, 10); }
    cY(0.085*s, 0.7*s, steel, WX, WB+0.68*s, 0, 10);
    valve(WX, WB+0.95*s, 0, 'y', 0.09*s);
    add(box(0.26*s, 0.26*s, 0.26*s, 0.02), steel, WX, TEEY, 0);
    cY(0.08*s, 0.3*s, steel, WX, TEEY+0.12*s, 0, 10);
    cY(0.12*s, 0.2*s, dark, WX, TEEY+0.38*s, 0, 12);                       // stuffing box
    cY(0.09*s, 0.08*s, dark, WX, TEEY+0.58*s, 0, 12);
    const CBY = 7.0;
    cY(0.05, CBY+0.4-(TEEY+0.6*s), galv, WX, TEEY+0.6*s, 0, 8);            // polished rod
    add(box(0.34, 0.18, 1.5, 0.02), pjD, WX+0.03, CBY, 0);                   // carrier bar
    add(box(0.28, 0.22, 0.28, 0.02), dark, WX, CBY+0.2, 0);                  // rod clamp
    for(const f of [-1,1]){
      rod([WX+0.06, CBY, f*0.6], [WX+0.06, PIV[1], f*0.6], 0.045, dark, 6);
      const t = add(new THREE.TorusGeometry(HRAD+0.07, 0.045, 4, 16, 24*PI/180), dark, PIV[0], PIV[1], f*0.6);
      add(box(0.16, 0.28, 0.16, 0.01), steel, WX+0.06, CBY+0.22, f*0.6);
    }
  }
  // free-water knockout: big horizontal vessel on the right flank of the pad
  const FZ = 6.85, FR = 1.2, FYc = PT + 0.55 + FR, FX0 = 3.1, FX1 = 10.0;
  {
    cX(FR, FX1-FX0, vesM, (FX0+FX1)/2, FYc, FZ, 26);
    for(const [x, d] of [[FX0, -1], [FX1, 1]]){
      const hd = add(new THREE.SphereGeometry(FR, 26, 8, 0, PI*2, 0, PI/2), vesM, x, FYc, FZ); hd.rotation.z = -d*PI/2; hd.scale.y = 0.55;
      cX(FR+0.03, 0.08, vesD, x, FYc, FZ, 26);
    }
    for(let k=1;k<4;k++) cX(FR+0.02, 0.05, vesD, FX0+k*(FX1-FX0)/4, FYc, FZ, 26);
    for(const x of [FX0, FX1]) for(let i=0;i<24;i++){ const a = i/24*PI*2; add(box(0.1, 0.06, 0.06, 0.004), dark, x, FYc+Math.cos(a)*(FR+0.06), FZ+Math.sin(a)*(FR+0.06)); }
    for(const x of [4.0, 6.55, 9.1]){
      extrude([[x-0.15, PT],[x+0.15, PT],[x+0.15, FYc-0.4],[x-0.15, FYc-0.4]], 2.0, frameM, FZ, root, 0.02);
      add(box(0.6, 0.08, 2.2, 0.01), dark, x, PT+0.04, FZ);
      for(const f of [-1,1]) add(cyl(0.04, 0.04, 0.1, 6), dark, x, PT+0.1, FZ+f*0.9);
    }
    for(const s2 of [-1,1]) bandLine(FX0+0.6, FZ+s2*(FR+0.03), FX1-0.6, FZ+s2*(FR+0.03), FYc+0.3, 0.5, 4, 0.04);
    // top walkway + railing, ladder at the front
    const wy = FYc+FR+0.25;
    for(const x of [4.0, 5.3, 6.55, 7.8, 9.1]) add(box(0.12, 0.3, 0.9, 0.01), frameM, x, FYc+FR+0.05, FZ);
    add(box(FX1-FX0-0.4, 0.1, 1.1, 0.01), deckM, (FX0+FX1)/2, wy, FZ);
    for(let x=FX0+0.4; x<FX1-0.3; x+=0.3) add(box(0.025, 0.02, 1.05, 0.002), dark, x, wy+0.055, FZ);
    railing([[FX1-0.2, FZ-0.55], [FX0+0.2, FZ-0.55], [FX0+0.2, FZ+0.55], [FX1-0.2, FZ+0.55]], wy+0.05);
    ladder(FX1+0.2, FZ+0.95, PT, wy+1.1, [1, 0]);
    add(box(0.5, 0.1, 0.4, 0.01), frameM, FX1-0.05, wy, FZ+0.95);
    // nozzles: manways on the outward side, gas outlet + relief on top
    for(const x of [4.6, 8.4]){
      cZ(0.42, 0.25, vesD, x, FYc, FZ+FR+0.1, 16); cZ(0.5, 0.06, vesD, x, FYc, FZ+FR+0.24, 16);
      bolts(x, FYc, FZ+FR+0.28, 'z', 0.44, 12, 0.028, 0.06);
    }
    cY(0.15, 0.6, pipeM, 3.6, FYc+FR-0.15, FZ-0.4, 10); add(box(0.3, 0.3, 0.3, 0.02), red, 3.6, FYc+FR+0.6, FZ-0.4);
    cY(0.15, 0.5, pipeM, 9.6, FYc+FR-0.2, FZ-0.45, 10); cY(0.22, 0.06, pipeM, 9.6, FYc+FR+0.3, FZ-0.45, 10);
    for(const x of [5.5, 7.6]){ const g = add(cyl(0.07, 0.07, 0.3, 8), pipeM, x, FYc, FZ-FR-0.12); g.rotation.x = PI/2; add(box(0.24, 0.32, 0.2, 0.02), red, x, FYc, FZ-FR-0.35); }
    // inlet from the wellhead, outlet to the separator on the deck
    run([[WX, TEEY, 0.2*s], [WX, TEEY, FZ], [FX1+0.5, TEEY, FZ]], 0.13);
    valve(WX, TEEY, 1.0, 'z', 0.13); valve(WX, TEEY, 4.4, 'z', 0.13);
    cZ(0.08*s, 0.25*s, steel, WX, TEEY, -0.25*s, 8);
    valve(WX, TEEY, -0.75, 'z', 0.09);
    for(const z of [3.0, 5.6]){ add(box(0.3, TEEY-PT-0.25, 0.3, 0.02), concD, WX, PT+(TEEY-PT-0.25)/2, z); add(box(0.36, 0.1, 0.12, 0.01), dark, WX, TEEY-0.18, z); }
    const oy = DY+0.35;
    run([[FX0-0.4, FYc-0.55, FZ], [2.0, FYc-0.55, FZ], [2.0, oy, FZ], [-0.55, oy, FZ], [-0.55, DY+5.0, FZ], [-0.55, DY+5.0, SZ+SR-0.05]], 0.13);
    valve(1.2, oy, FZ, 'x', 0.13);
    add(box(0.3, oy-DY-0.14, 0.3, 0.02), frameM, 0.2, DY+(oy-DY-0.14)/2, FZ);
    for(const y of [DY+1.8, DY+3.6]) add(box(0.12, 0.12, 0.35, 0.01), frameM, -0.55, y, SZ+SR+0.12);
    add(box(0.3, FYc-0.55-PT-0.14, 0.3, 0.02), concD, 2.3, PT+(FYc-0.55-PT-0.14)/2, FZ);
  }
  // left flank: steel motor-control house + chemical injection skid
  {
    const hx0 = 6.3, hx1 = 10.9, hz0 = -8.3, hz1 = -5.5, hh = 3.4;
    const hc = (hx0+hx1)/2, hzc = (hz0+hz1)/2;
    add(box(hx1-hx0+0.3, 0.2, hz1-hz0+0.3, 0.02), concD, hc, PT+0.1, hzc);
    add(box(hx1-hx0, hh, hz1-hz0, 0.04), paint(0xc9ccc6), hc, PT+0.2+hh/2, hzc);
    for(let x=hx0+0.25; x<hx1-0.1; x+=0.35) for(const zz of [hz0-0.02, hz1+0.02]) add(box(0.06, hh-0.1, 0.04, 0.005), paint(0xb3b6b0), x, PT+0.2+hh/2, zz);
    for(let z=hz0+0.25; z<hz1-0.1; z+=0.35) for(const xx of [hx0-0.02, hx1+0.02]) add(box(0.04, hh-0.1, 0.06, 0.005), paint(0xb3b6b0), xx, PT+0.2+hh/2, z);
    add(box(hx1-hx0+0.5, 0.18, hz1-hz0+0.5, 0.03), paint(0x8f948f), hc, PT+0.2+hh+0.09, hzc);   // roof
    for(const zz of [hz0-0.05, hz1+0.05]) bandLine(hx0+0.2, zz, hx1-0.2, zz, PT+0.2+hh-0.45, 0.4, 4, 0.04);
    add(box(0.06, 2.2, 1.0, 0.01), team, hx1+0.04, PT+0.2+1.1, hzc+0.3);      // door
    add(box(0.08, 0.06, 0.06, 0.01), dark, hx1+0.08, PT+1.3, hzc-0.1);
    add(box(0.25, 0.15, 0.2, 0.01), lamp, hx1+0.1, PT+0.2+2.5, hzc+0.3);
    add(box(0.9, 0.08, 1.4, 0.01), concD, hx1+0.45, PT+0.04, hzc+0.3);        // door step
    // wall AC unit + roof vents
    add(box(0.9, 0.7, 0.4, 0.02), galv, hx0+1.2, PT+0.2+2.2, hz0-0.22);
    for(let i=0;i<4;i++) add(box(0.8, 0.03, 0.05, 0.003), dark, hx0+1.2, PT+0.2+1.95+i*0.15, hz0-0.43);
    for(const x of [hx0+1.0, hx1-1.0]) { cY(0.22, 0.3, galv, x, PT+0.2+hh+0.18, hzc, 10); add(cyl(0.34, 0.24, 0.16, 10), galv, x, PT+0.2+hh+0.56, hzc); }
    // cable tray to the pumpjack motor
    const ty = PT+0.5;
    for(const x of [5.8, 4.6, 3.4]) add(box(0.1, ty-PT, 0.1, 0.01), galv, x, PT+(ty-PT)/2, -5.2);
    add(box(3.2, 0.08, 0.4, 0.01), galv, 4.6, ty, -5.2);
    for(const zz of [-5.0, -5.4]) add(box(3.2, 0.12, 0.03, 0.003), galv, 4.6, ty+0.08, zz);
    run([[hx0, PT+1.0, -5.6], [6.15, PT+1.0, -5.6], [6.15, ty+0.08, -5.2], [3.0, ty+0.08, -5.2], [3.0, ty+0.08, -0.6], [2.6, SB+0.6, -0.6]], 0.06, dark, 6);
    // chemical injection skid tied into the tree
    const ix = 4.0, iz = -7.3;
    add(box(2.2, 0.15, 1.8, 0.02), pjD, ix, PT+0.075, iz);
    cY(0.7, 2.4, lamp, ix-0.35, PT+0.15, iz, 18);
    add(cyl(0.2, 0.7, 0.28, 18), lamp, ix-0.35, PT+2.69, iz);
    cY(0.12, 0.15, dark, ix-0.35, PT+2.83, iz, 10);
    bandRing(ix-0.35, iz, 0.72, PT+1.7, 0.4, 6);
    add(box(0.5, 0.4, 0.4, 0.02), motorM, ix+0.65, PT+0.35, iz+0.35);
    add(box(0.3, 0.3, 0.3, 0.02), steel, ix+0.65, PT+0.35, iz-0.3);
    run([[ix+0.65, PT+0.5, iz-0.3], [ix+0.65, PT+0.5, -4.8], [WX-0.7, PT+0.5, -4.8], [WX-0.7, PT+0.5, -1.0], [WX-0.7, TEEY-0.15, -1.0], [WX-0.16, TEEY-0.15, -0.6]], 0.035, galv, 5);
  }
}});
