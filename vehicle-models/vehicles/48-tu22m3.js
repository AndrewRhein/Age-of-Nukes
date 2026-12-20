registerVehicle({ id:'tu22m3', name:'Tu-22M3 Backfire-C', nation:'Russia', role:'Supersonic long-range maritime strike bomber', build(K){
  const {THREE, add, box, cyl, extrude, paint, M, mats} = K;
  const team = mats.team;
  const DS = THREE.DoubleSide, PI = Math.PI;

  // ---------------- materials ----------------
  const P  = (c,o={}) => paint(c, Object.assign({flatShading:false, side:DS}, o));
  const Mm = (c,o={}) => M(c, Object.assign({flatShading:false, side:DS}, o));
  const body   = P(0x949ba1);          // light grey airframe
  const body2  = P(0x8d949a);          // slightly darker panels
  const body3  = P(0x9aa1a6);          // lighter panels
  const belly  = P(0x9ca2a7);
  const radome = P(0x4b5157);          // dark grey radome / dielectric
  const diel   = P(0x5a6066);
  const dark   = Mm(0x2a2d30);
  const intake = Mm(0x1c1e20);
  const metal  = Mm(0x7a7f84, {roughness:0.5});
  const steel  = Mm(0x4a4e52, {roughness:0.6});
  const burnt  = Mm(0x4d4743, {roughness:0.7});
  const burnt2 = Mm(0x6b625a, {roughness:0.6});
  const tyre   = Mm(0x1c1c1c);
  const hubM   = Mm(0x8d9296, {roughness:0.5});
  const glass  = Mm(0x1f4f6a, {roughness:0.3});
  const lamp   = Mm(0xf4f1e8);
  const navR   = Mm(0xc0281e, {emissive:new THREE.Color(0x400804)});
  const navG   = Mm(0x2fae4a, {emissive:new THREE.Color(0x063010)});
  const red    = Mm(0xb02a1e);
  const white  = P(0xe9ebec);
  const yellow = Mm(0xd9b52a);
  const green  = P(0x5f6a3a);

  // ---------------- geometry helpers ----------------
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  // build a mesh from positions + triangle indices, forcing outward winding (positive volume)
  function mk(pos, idx, mat, flipCheck=true){
    if(flipCheck){
      let vol = 0;
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        vol += pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1]) - pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c]) + pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]);
      }
      if(vol < 0) for(let i=0;i<idx.length;i+=3){ const t=idx[i+1]; idx[i+1]=idx[i+2]; idx[i+2]=t; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const p = g.attributes.position, uv = new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){ uv[i*2] = p.getX(i)*0.5 + p.getZ(i)*0.35; uv[i*2+1] = p.getY(i)*0.5 + p.getZ(i)*0.35; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return add(g, mat, 0, 0, 0);
  }
  // loft through rings of points (each ring same count, closed loop), capped at both ends
  function ringLoft(rings, mat, caps=[true,true]){
    const n = rings[0].length, pos = [], idx = [];
    rings.forEach(r => r.forEach(p => pos.push(p.x,p.y,p.z)));
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<n;j++){
      const a=i*n+j, b=i*n+(j+1)%n, c=(i+1)*n+(j+1)%n, d=(i+1)*n+j;
      idx.push(a,b,c, a,c,d);
    }
    [0, rings.length-1].forEach((ri,k) => {
      if(!caps[k]) return;
      const r = rings[ri], cc = V3(0,0,0); r.forEach(p => cc.add(p)); cc.multiplyScalar(1/n);
      const ci = pos.length/3; pos.push(cc.x,cc.y,cc.z);
      const b0 = pos.length/3; r.forEach(p => pos.push(p.x,p.y,p.z));
      for(let j=0;j<n;j++) idx.push(ci, b0+j, b0+(j+1)%n);
    });
    return mk(pos, idx, mat);
  }
  // closed curved panel: grid fn(u,v,layer) -> [x,y,z], two layers + walls
  function shell(nu, nv, fn, mat){
    const pos = [], idx = [], L = (nu+1)*(nv+1);
    for(let l=0;l<2;l++) for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const p = fn(i/nu, j/nv, l); pos.push(p[0],p[1],p[2]); }
    const id = (l,i,j) => l*L + i*(nv+1) + j;
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      idx.push(id(1,i,j),id(1,i+1,j),id(1,i+1,j+1), id(1,i,j),id(1,i+1,j+1),id(1,i,j+1));
      idx.push(id(0,i,j),id(0,i+1,j+1),id(0,i+1,j), id(0,i,j),id(0,i,j+1),id(0,i+1,j+1));
    }
    // walls get their own vertices so their normals don't bleed into the panel faces
    const dup = k => { pos.push(pos[k*3], pos[k*3+1], pos[k*3+2]); return pos.length/3 - 1; };
    const wall = (a0,a1,b0,b1) => { a0 = dup(a0); a1 = dup(a1); b0 = dup(b0); b1 = dup(b1); idx.push(a0,b1,b0, a0,a1,b1); };
    for(let i=0;i<nu;i++){ wall(id(0,i,0),id(0,i+1,0),id(1,i,0),id(1,i+1,0)); wall(id(1,i,nv),id(1,i+1,nv),id(0,i,nv),id(0,i+1,nv)); }
    for(let j=0;j<nv;j++){ wall(id(1,0,j),id(1,0,j+1),id(0,0,j),id(0,0,j+1)); wall(id(0,nu,j),id(0,nu,j+1),id(1,nu,j),id(1,nu,j+1)); }
    return mk(pos, idx, mat);
  }

  // ---- fuselage sections: superellipse {x, cy, cz, w, up, dn, n}; t angle from +Z (starboard) toward +Y ----
  function interp(st, x){
    if(x >= st[0].x) return st[0];
    for(let i=0;i<st.length-1;i++){
      const a = st[i], b = st[i+1];
      if(x <= a.x && x >= b.x){
        const k = (a.x - x)/(a.x - b.x), o = {x};
        ['cy','cz','w','up','dn','n'].forEach(f => { const av = a[f] ?? (f==='n'?2:0), bv = b[f] ?? (f==='n'?2:0); o[f] = av + (bv-av)*k; });
        return o;
      }
    }
    return st[st.length-1];
  }
  function secPt(s, t, off=0){
    const c = Math.cos(t), si = Math.sin(t), e = 2/(s.n||2);
    let dz = s.w*Math.sign(c)*Math.pow(Math.abs(c), e);
    let dy = (si>=0 ? s.up : s.dn)*Math.sign(si)*Math.pow(Math.abs(si), e);
    if(off){ const r = Math.hypot(dz, dy) || 1e-6, k = 1 + off/r; dz *= k; dy *= k; }
    return V3(s.x, s.cy + dy, (s.cz||0) + dz);
  }
  const surf = (st, x, t, off=0) => secPt(interp(st, x), t, off);
  function fuseLoft(st, mat, seg=40, step=0.5, caps=[true,true]){
    const xs = [];
    for(let i=0;i<st.length-1;i++){ const a = st[i].x, b = st[i+1].x, n = Math.max(1, Math.ceil((a-b)/step)); for(let k=0;k<n;k++) xs.push(a - (a-b)*k/n); }
    xs.push(st[st.length-1].x);
    const rings = xs.map(x => { const s = interp(st, x); const r = []; for(let j=0;j<seg;j++) r.push(secPt(s, -PI/2 + j/seg*2*PI)); return r; });
    return ringLoft(rings, mat, caps);
  }
  // panel on a lofted body between x1>x0 and angles t0..t1, offset off0..off1 from the skin
  const fpatch = (st, x0, x1, t0, t1, mat, off1=0.018, off0=-0.03, nu=3, nv=4) =>
    shell(nu, nv, (u,v,l) => { const p = surf(st, x1 - (x1-x0)*u, t0 + (t1-t0)*v, l ? off1 : off0); return [p.x,p.y,p.z]; }, mat);

  // ---- wings: sections {x,y,z (leading edge), c chord, t max thickness}; mode 'h' span along z, 'v' span along y ----
  function hthk(u){ const f = 0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u; return Math.max(0, f)/0.1003*0.5; }
  function lerpSec(A, B, v){ const o = {}; ['x','y','z','c','t'].forEach(f => o[f] = A[f] + (B[f]-A[f])*v); return o; }
  function wpt(s, mode, u, side, off=0){
    const h = side*(hthk(u)*s.t + off), x = s.x - u*s.c;
    return mode === 'h' ? V3(x, s.y + h, s.z) : V3(x, s.y, s.z + h);
  }
  function wingSolid(secs, mode, mat, nc=16){
    const us = []; for(let i=0;i<=nc;i++){ const a = i/nc; us.push(0.5 - 0.5*Math.cos(a*PI)); }
    const rings = secs.map(s => {
      const r = [];
      for(let i=nc;i>=0;i--) r.push(wpt(s, mode, us[i], 1));
      for(let i=1;i<nc;i++) r.push(wpt(s, mode, us[i], -1));
      return r;
    });
    return ringLoft(rings, mat);
  }
  // patch on a wing surface between sections A..B (span fraction v0..v1), chord u0..u1, on side +1/-1
  const wpatch = (A, B, mode, u0, u1, v0, v1, side, mat, off1=0.015, off0=-0.02, nu=4, nv=2) =>
    shell(nu, nv, (u,v,l) => { const s = lerpSec(A, B, v0 + (v1-v0)*v); const p = wpt(s, mode, u0 + (u1-u0)*u, side, l ? off1 : off0); return [p.x,p.y,p.z]; }, mat);
  // a point on a wing surface
  const wsurf = (A, B, mode, u, v, side, off=0) => wpt(lerpSec(A, B, v), mode, u, side, off);

  // orient a mesh so its local +Y points along n
  const qUp = new THREE.Vector3(0,1,0);
  function orient(m, n){ m.quaternion.setFromUnitVectors(qUp, n.clone().normalize()); return m; }
  // cylinder between two points
  function rod(a, b, r, mat, seg=10, r2){
    const d = b.clone().sub(a), L = d.length();
    const m = add(cyl(r2 ?? r, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    orient(m, d); return m;
  }

  // =====================================================================
  //  FUSELAGE
  // =====================================================================
  const RAD = [
    {x:21.23, cy:3.02, w:0.03, up:0.03, dn:0.03},
    {x:21.0,  cy:3.02, w:0.16, up:0.15, dn:0.14},
    {x:20.5,  cy:3.03, w:0.36, up:0.34, dn:0.31},
    {x:19.8,  cy:3.05, w:0.58, up:0.56, dn:0.52},
    {x:19.0,  cy:3.07, w:0.77, up:0.75, dn:0.71},
    {x:18.2,  cy:3.09, w:0.92, up:0.9,  dn:0.86},
    {x:17.6,  cy:3.1,  w:1.0,  up:0.98, dn:0.95},
  ];
  const FUS = [
    {x:17.6,  cy:3.1,  w:1.0,  up:0.98, dn:0.95},
    {x:16.6,  cy:3.14, w:1.1,  up:1.08, dn:1.08},
    {x:15.4,  cy:3.19, w:1.2,  up:1.18, dn:1.22, n:2.1},
    {x:13.8,  cy:3.24, w:1.3,  up:1.28, dn:1.36, n:2.2},
    {x:12.0,  cy:3.28, w:1.36, up:1.36, dn:1.46, n:2.3},
    {x:10.0,  cy:3.3,  w:1.33, up:1.4,  dn:1.52, n:2.5},
    {x:7.5,   cy:3.33, w:1.36, up:1.43, dn:1.57, n:2.7},
    {x:4.0,   cy:3.35, w:1.5,  up:1.45, dn:1.6,  n:2.8},
    {x:-3.0,  cy:3.35, w:1.5,  up:1.45, dn:1.6,  n:2.8},
    {x:-9.0,  cy:3.36, w:1.5,  up:1.4,  dn:1.5,  n:2.7},
    {x:-14.0, cy:3.42, w:1.38, up:1.24, dn:1.2,  n:2.5},
    {x:-17.5, cy:3.62, w:1.0,  up:0.9,  dn:0.72, n:2.3},
    {x:-19.8, cy:3.84, w:0.6,  up:0.55, dn:0.45},
    {x:-20.6, cy:3.88, w:0.36, up:0.36, dn:0.3},
  ];
  fuseLoft(RAD, radome, 40, 0.25);
  fuseLoft(FUS, body, 44, 0.5);

  // engine bay / rear fuselage (wraps both NK-25 engines and blends the intake ducts)
  const ENG = [
    {x:-8.3,  cy:3.06, w:2.56, up:1.08, dn:1.12, n:5},
    {x:-12.0, cy:3.0,  w:2.48, up:1.04, dn:1.06, n:4.5},
    {x:-15.5, cy:2.94, w:2.0,  up:0.95, dn:0.95, n:3.6},
    {x:-18.4, cy:2.88, w:1.64, up:0.8,  dn:0.8,  n:3.1},
    {x:-19.5, cy:2.86, w:1.56, up:0.77, dn:0.77, n:3},
  ];
  fuseLoft(ENG, body, 44, 0.5);

  // canopy hump over the four-seat cockpit
  const CAN = [
    {x:16.9, cy:3.6, w:0.4,  up:0.3,  dn:0.3},
    {x:16.2, cy:3.62, w:0.95, up:0.92, dn:0.6},
    {x:15.2, cy:3.66, w:1.12, up:1.3,  dn:0.7},
    {x:13.8, cy:3.7, w:1.18, up:1.38, dn:0.75},
    {x:12.4, cy:3.72, w:1.18, up:1.36, dn:0.75},
    {x:11.2, cy:3.72, w:1.05, up:1.22, dn:0.75},
    {x:9.6,  cy:3.72, w:0.75, up:1.12, dn:0.75},
    {x:7.5,  cy:3.72, w:0.45, up:1.06, dn:0.75},
    {x:5.5,  cy:3.72, w:0.3,  up:1.02, dn:0.75},
  ];
  fuseLoft(CAN, body, 36, 0.3);
  // dorsal spine and fin fillet
  const SPN = [
    {x:8.0,   cy:4.62, w:0.08, up:0.04, dn:0.2},
    {x:5.5,   cy:4.62, w:0.36, up:0.24, dn:0.3},
    {x:1.0,   cy:4.62, w:0.46, up:0.36, dn:0.35},
    {x:-5.0,  cy:4.6,  w:0.46, up:0.46, dn:0.35},
    {x:-10.0, cy:4.58, w:0.42, up:0.5,  dn:0.35},
    {x:-13.5, cy:4.5,  w:0.32, up:0.46, dn:0.3},
    {x:-15.5, cy:4.45, w:0.08, up:0.08, dn:0.08},
  ];
  fuseLoft(SPN, body, 28, 0.5);
  const DF = [ {x:-2.0, y:4.95, z:0, c:10.8, t:0.36}, {x:-12.9, y:7.3, z:0, c:3.6, t:0.3} ];   // dorsal fillet
  wingSolid(DF, 'v', body);

  // ---- intake ducts with raked wedge inlets and splitter plates ----
  const DUCT_IN = 1.5, DUCT_OUT = 2.56, DZ = (DUCT_IN + DUCT_OUT)/2, DW = DUCT_OUT - DUCT_IN;
  const inTop = [10.4, 4.42], inBot = [9.0, 2.05];
  const lipAng = Math.atan2(inTop[0]-inBot[0], inTop[1]-inBot[1]); // rake from vertical
  [-1,1].forEach(s => {
    extrude([[inTop[0],inTop[1]],[inBot[0],inBot[1]],[-11.6,2.0],[-11.6,4.12],[2,4.3]], DW, body, s*DZ, K.root, 0.12);
    // dark throat in the raked face (extrude bevel pushes the face 0.12 forward along its normal)
    const fx = (inTop[0]+inBot[0])/2, fy = (inTop[1]+inBot[1])/2, flen = Math.hypot(inTop[0]-inBot[0], inTop[1]-inBot[1]);
    const nx = Math.cos(lipAng), ny = -Math.sin(lipAng);
    const onFace = (d, along=0) => [fx + nx*d + Math.sin(lipAng)*along, fy + ny*d + Math.cos(lipAng)*along];
    let q = onFace(0.13);
    const th = add(box(0.05, flen-0.1, DW-0.16, 0.01), intake, q[0], q[1], s*DZ); th.rotation.z = -lipAng;
    // movable ramp plate inside the inlet (inboard wall) and its hinge line
    q = onFace(0.16);
    const rp = add(box(0.04, flen-0.25, 0.06, 0.01), steel, q[0], q[1], s*(DUCT_IN+0.16)); rp.rotation.z = -lipAng;
    q = onFace(0.165, 0);
    const rp2 = add(box(0.04, 0.05, DW-0.3, 0.01), steel, q[0], q[1], s*DZ); rp2.rotation.z = -lipAng;
    // lip frame around the inlet (outer, inner, top, bottom)
    q = onFace(0.16);
    const lo = add(box(0.1, flen+0.12, 0.08, 0.02), body3, q[0], q[1], s*(DUCT_OUT+0.02)); lo.rotation.z = -lipAng;
    const li = add(box(0.1, flen+0.12, 0.08, 0.02), body3, q[0], q[1], s*(DUCT_IN-0.02)); li.rotation.z = -lipAng;
    q = onFace(0.16, flen/2+0.06);
    const lt = add(box(0.1, 0.08, DW+0.12, 0.02), body3, q[0], q[1], s*DZ); lt.rotation.z = -lipAng;
    q = onFace(0.16, -flen/2-0.06);
    const lb = add(box(0.1, 0.08, DW+0.12, 0.02), body3, q[0], q[1], s*DZ); lb.rotation.z = -lipAng;
    // boundary-layer splitter plate, standing off the fuselage
    extrude([[11.3,4.45],[9.9,2.05],[7.2,2.05],[7.2,4.45]], 0.05, body3, s*(DUCT_IN-0.02), K.root, 0.015);
    // splitter struts to the fuselage
    [[10.6,3.9],[10.0,3.0],[8.4,4.1],[8.4,2.6],[9.4,3.6]].forEach(([x,y]) => {
      const fz = surf(FUS, x, 0).z;
      const sp = add(box(0.12, 0.06, DUCT_IN - fz + 0.06, 0.01), steel, x, y, s*(fz + DUCT_IN)/2);
    });
  });

  // =====================================================================
  //  WINGS
  // =====================================================================
  const WY = 3.25;
  const GL = [ {x:5.4, y:WY, z:2.3, c:13.9, t:0.62}, {x:-1.0, y:WY, z:6.6, c:5.8, t:0.42} ];   // fixed glove
  const OW = [ {x:-0.95, y:WY, z:5.8, c:5.25, t:0.32}, {x:-5.15, y:WY-0.05, z:17.14, c:1.75, t:0.11} ];  // outer panel, 20 deg sweep (spread)
  const ST = [ {x:-12.2, y:3.32, z:1.5, c:6.5, t:0.42}, {x:-17.9, y:3.32, z:7.3, c:1.9, t:0.12} ];   // all-moving tailplane
  const FIN= [ {x:-9.6, y:4.3, z:0, c:9.9, t:0.55}, {x:-17.1, y:11.05, z:0, c:2.75, t:0.18} ];
  const mir = (secs) => secs.map(s => Object.assign({}, s, {z:-s.z}));
  [GL, OW, ST].forEach(S => { wingSolid(S, 'h', body); wingSolid(mir(S), 'h', body); });
  wingSolid(FIN, 'v', body);

  // =====================================================================
  //  LANDING GEAR
  // =====================================================================
  function wheel(x, y, z, r, w, nTread=24){
    const tr = r - 0.025;
    // tyre: lathe profile (rounded) around Z
    const pr = [];
    const hw = w/2, rr = Math.min(0.08, w*0.3);
    pr.push(new THREE.Vector2(r*0.55, -hw));
    for(let i=0;i<=4;i++){ const a = -PI/2 + i/4*PI/2; pr.push(new THREE.Vector2(tr - rr + Math.cos(a)*rr, -hw + rr + Math.sin(a)*rr)); }
    for(let i=0;i<=4;i++){ const a = i/4*PI/2; pr.push(new THREE.Vector2(tr - rr + Math.cos(a)*rr, hw - rr + Math.sin(a)*rr)); }
    pr.push(new THREE.Vector2(r*0.55, hw));
    const tg = new THREE.LatheGeometry(pr, 28); tg.rotateX(PI/2);
    add(tg, tyre, x, y, z);
    // tread blocks
    for(let i=0;i<nTread;i++){
      const a = -PI/2 + i/nTread*2*PI;
      const b = add(box(0.07, 0.03, w*0.78, 0.006), tyre, x + Math.cos(a)*(r-0.015), y + Math.sin(a)*(r-0.015), z);
      b.rotation.z = a + PI/2;
    }
    // hub, hub cap, bolts
    const h = add(cyl(r*0.56, r*0.56, w+0.02, 20), hubM, x, y, z); h.rotation.x = PI/2;
    const so = Math.sign(z) || 1;
    const cap = add(cyl(r*0.22, r*0.26, 0.06, 14), metal, x, y, z + so*(w/2+0.03)); cap.rotation.x = PI/2;
    for(let i=0;i<8;i++){ const a = i/8*2*PI; const bt = add(cyl(0.022,0.022,0.04,6), steel, x + Math.cos(a)*r*0.4, y + Math.sin(a)*r*0.4, z + so*(w/2+0.02)); bt.rotation.x = PI/2; }
  }

  // ---- main gear: pods under the glove, six-wheel bogies (middle pair spread wider) ----
  const GZ = 3.65, GX = -3.2, WR = 0.52;
  [-1,1].forEach(s => {
    const POD = [
      {x:1.6,   cy:3.05, cz:s*GZ, w:0.15, up:0.2,  dn:0.12},
      {x:0.6,   cy:3.0,  cz:s*GZ, w:0.5,  up:0.4,  dn:0.36},
      {x:-1.2,  cy:2.96, cz:s*GZ, w:0.72, up:0.45, dn:0.46},
      {x:-6.5,  cy:2.96, cz:s*GZ, w:0.74, up:0.45, dn:0.46},
      {x:-9.5,  cy:3.0,  cz:s*GZ, w:0.6,  up:0.42, dn:0.38},
      {x:-11.6, cy:3.1,  cz:s*GZ, w:0.08, up:0.12, dn:0.08},
    ];
    fuseLoft(POD, body, 28, 0.5);
    const z0 = s*GZ;
    // oleo strut
    add(cyl(0.18, 0.18, 1.35, 16), metal, GX, 2.0, z0);
    add(cyl(0.21, 0.21, 0.12, 16), steel, GX, 2.62, z0);
    add(cyl(0.12, 0.12, 1.0, 14), hubM, GX, 1.05, z0);
    add(cyl(0.15, 0.15, 0.1, 14), steel, GX, 1.36, z0);
    // bogie beam & pivot
    add(box(3.05, 0.2, 0.24, 0.04), steel, GX, 0.66, z0);
    const pv = add(cyl(0.13, 0.13, 0.42, 14), metal, GX, 0.64, z0); pv.rotation.x = PI/2;
    // torque links
    const tl1 = add(box(0.06, 0.45, 0.08, 0.01), steel, GX+0.2, 1.42, z0); tl1.rotation.z = 0.45;
    const tl2 = add(box(0.06, 0.45, 0.08, 0.01), steel, GX+0.2, 1.06, z0); tl2.rotation.z = -0.45;
    // drag brace & retraction jack up into the pod
    rod(V3(GX, 2.05, z0), V3(GX-1.9, 2.62, z0), 0.07, steel);
    rod(V3(GX, 1.6, z0), V3(GX+1.6, 2.6, z0 - s*0.05), 0.06, metal);
    rod(V3(GX+0.05, 1.75, z0), V3(GX+0.15, 2.6, z0 + s*0.4), 0.05, steel);
    // bogie pitch damper
    rod(V3(GX-1.1, 0.74, z0+s*0.0), V3(GX-0.15, 1.3, z0), 0.04, steel);
    // axles and wheels
    [-1.3, 0, 1.3].forEach((dx, k) => {
      const spread = k===1 ? 0.62 : 0.3;
      const ax = add(cyl(0.07, 0.07, spread*2+0.1, 10), steel, GX+dx, WR, z0); ax.rotation.x = PI/2;
      add(box(0.24, 0.24, 0.26, 0.03), steel, GX+dx, 0.6, z0);
      if(k===1){ [-1,1].forEach(q => add(box(0.18, 0.18, spread-0.12, 0.03), steel, GX, 0.56, z0 + q*(spread/2+0.05))); }
      [-1,1].forEach(q => {
        wheel(GX+dx, WR, z0 + q*spread, WR, 0.34);
        // brake unit
        const bk = add(cyl(0.2, 0.2, 0.08, 12), dark, GX+dx, WR, z0 + q*(spread-0.21)); bk.rotation.x = PI/2;
      });
    });
    // brake lines along the leg
    rod(V3(GX+0.2, 2.55, z0+s*0.12), V3(GX+0.14, 0.8, z0+s*0.12), 0.018, dark, 6);
    rod(V3(GX-0.2, 2.55, z0-s*0.1), V3(GX-0.14, 0.8, z0-s*0.1), 0.018, dark, 6);
    // landing / taxi light on the leg
    add(box(0.12, 0.14, 0.14, 0.02), steel, GX+0.24, 1.95, z0);
    const ll = add(cyl(0.065, 0.065, 0.03, 12), lamp, GX+0.31, 1.95, z0); ll.rotation.z = PI/2;
    // gear doors: two long doors hinged on the pod underside, hanging open
    [-1,1].forEach(q => {
      const hz = z0 + q*0.42;
      const d = add(box(4.2, 0.85, 0.04, 0.015), body2, GX-0.6, 2.18, hz + q*0.16); d.rotation.x = q*0.33*s*s;
      add(box(4.2, 0.07, 0.07, 0.015), steel, GX-0.6, 2.56, hz);
      [-1.4, 0, 1.4].forEach(dx => add(box(0.08, 0.2, 0.08, 0.01), steel, GX-0.6+dx, 2.48, hz + q*0.05));
    });
    // small rear door on leg
    add(box(0.9, 0.95, 0.035, 0.01), body2, GX-0.05, 2.0, z0 + s*0.24);
  });

  // ---- nose gear: twin wheels, steerable leg, open doors ----
  const NX = 10.5, NR = 0.47;
  add(cyl(0.13, 0.13, 1.2, 14), metal, NX, 1.3, 0);
  add(cyl(0.085, 0.085, 0.65, 12), hubM, NX+0.05, 0.75, 0);
  add(cyl(0.16, 0.16, 0.1, 14), steel, NX, 1.9, 0);
  const nax = add(cyl(0.06, 0.06, 0.82, 10), steel, NX+0.08, NR, 0); nax.rotation.x = PI/2;
  add(box(0.24, 0.2, 0.3, 0.03), steel, NX+0.08, NR+0.05, 0);
  [-1,1].forEach(q => wheel(NX+0.08, NR, q*0.3, NR, 0.26, 22));
  rod(V3(NX, 1.6, 0), V3(NX-1.4, 1.84, 0), 0.06, steel);
  rod(V3(NX, 1.35, 0.05), V3(NX+1.0, 1.82, 0.05), 0.045, metal);
  const ntl = add(box(0.05, 0.36, 0.07, 0.01), steel, NX+0.14, 0.98, 0); ntl.rotation.z = 0.4;
  add(box(0.14, 0.12, 0.16, 0.02), steel, NX+0.15, 1.5, 0);
  [-1,1].forEach(q => { const nl = add(cyl(0.05, 0.05, 0.03, 12), lamp, NX+0.23, 1.5, q*0.05); nl.rotation.z = PI/2; });
  // nose bay doors
  [-1,1].forEach(q => {
    const d = add(box(2.4, 0.7, 0.035, 0.012), body2, NX-0.5, 1.5, q*0.5); d.rotation.x = q*0.12;
    add(box(2.4, 0.06, 0.06, 0.01), steel, NX-0.5, 1.84, q*0.46);
  });

  // =====================================================================
  //  COVERAGE TESTS (so surface detail is only placed where it is visible)
  // =====================================================================
  function inLoft(st, p, tol=0.02){
    if(p.x > st[0].x || p.x < st[st.length-1].x) return false;
    const q = interp(st, p.x), n = q.n || 2, dz = Math.abs(p.z - (q.cz||0)), dy = p.y - q.cy;
    const a = Math.pow(dz/Math.max(q.w,1e-3), n) + Math.pow(Math.abs(dy)/Math.max(dy>=0?q.up:q.dn,1e-3), n);
    return a < 1 - tol;
  }
  function inWing(secs, mode, p, tol=0.01){
    const A = secs[0], B = secs[1];
    const v = mode==='h' ? (p.z - A.z)/(B.z - A.z) : (p.y - A.y)/(B.y - A.y);
    if(v < 0 || v > 1) return false;
    const q = lerpSec(A, B, v), u = (q.x - p.x)/q.c;
    if(u < 0 || u > 1) return false;
    const h = hthk(u)*q.t;
    return Math.abs(mode==='h' ? p.y - q.y : p.z - q.z) < h - tol;
  }
  function inPoly(poly, x, y){ let c = false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,yi]=poly[i],[xj,yj]=poly[j]; if(((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi)+xi)) c = !c; } return c; }
    const PODS = [-1,1].map(s => [
      {x:1.6, cy:3.05, cz:s*GZ, w:0.15, up:0.2, dn:0.12}, {x:0.6, cy:3.0, cz:s*GZ, w:0.5, up:0.4, dn:0.36},
      {x:-1.2, cy:2.96, cz:s*GZ, w:0.72, up:0.45, dn:0.46}, {x:-6.5, cy:2.96, cz:s*GZ, w:0.74, up:0.45, dn:0.46},
      {x:-9.5, cy:3.0, cz:s*GZ, w:0.6, up:0.42, dn:0.38}, {x:-11.6, cy:3.1, cz:s*GZ, w:0.08, up:0.12, dn:0.08}]);
  const tests = {
    fus:  p => inLoft(FUS, p) || inLoft(RAD, p),
    eng:  p => inLoft(ENG, p),
    can:  p => inLoft(CAN, p),
    duct: p => p.x < 11.5 && p.x > -11.8 && Math.abs(p.z) > 1.42 && Math.abs(p.z) < 2.62 && p.y > 1.84 && p.y < 4.5,
    spine:p => inLoft(SPN, p) || inWing(DF, 'v', p),
    pods: p => PODS.some(st => inLoft(st, p)),
    wings:p => [GL, OW, ST].some(S => inWing(S, 'h', p) || inWing(mir(S), 'h', p)) || inWing(FIN, 'v', p),
  };
  const coveredBy = keys => p => keys.some(k => tests[k](p));

  // ---- panelling: raised skin panels with panel-line gaps ----
  const tones = [body, body2, body, body3, body, body2];
  let tone = 0;
  const nextTone = () => tones[(tone++) % tones.length];
  function panelize(st, xs, ts, cover, matFn=nextTone, gap=0.045){
    for(let i=0;i<xs.length-1;i++) for(let j=0;j<ts.length-1;j++){
      const x1 = xs[i], x0 = xs[i+1], t0 = ts[j], t1 = ts[j+1];
      const xm = (x0+x1)/2, tm = (t0+t1)/2, c = surf(st, xm, tm);
      if(cover(c)) continue;
      const q = interp(st, xm), r = Math.max(0.3, (q.w + q.up)/2), dt = gap/r;
      fpatch(st, x0+gap/2, x1-gap/2, t0+dt/2, t1-dt/2, matFn(), 0.014, -0.03, 3, Math.max(2, Math.ceil((t1-t0)*4)));
      // fastener row along the panel's forward edge
      const arc = (t1-t0)*r, nf = Math.max(1, Math.round(arc/FSP));
      for(let k=0;k<nf;k++){
        const t = t0 + dt + (t1-t0-2*dt)*(k+0.5)/nf, xe = x1 - gap/2 - 0.07;
        const a = surf(st, xe, t, 0.016), q2 = interp(st, xe);
        fastener(a, V3(0, a.y - q2.cy, a.z - (q2.cz||0)));
      }
    }
  }
  const FSP = 0.42;
  const fastM = P(0x7c8389);
  const fgeo = cyl(0.03, 0.034, 0.016, 6);
  function fastener(p, n){ const m = add(fgeo, fastM, p.x, p.y, p.z); orient(m, n); return m; }
  function wpanelize(A, B, mode, us, vs, sides, cover, matFn=nextTone, gap=0.045){
    const span = mode==='h' ? Math.abs(B.z - A.z) : Math.abs(B.y - A.y);
    sides.forEach(side => {
      for(let i=0;i<us.length-1;i++) for(let j=0;j<vs.length-1;j++){
        const um = (us[i]+us[i+1])/2, vm = (vs[j]+vs[j+1])/2, q = lerpSec(A, B, vm);
        const c = wsurf(A, B, mode, um, vm, side);
        if(cover(c)) continue;
        const du = gap/q.c/2, dv = gap/span/2;
        wpatch(A, B, mode, us[i]+du, us[i+1]-du, vs[j]+dv, vs[j+1]-dv, side, matFn(), 0.012, -0.02, 4, 2);
        // fastener row along the panel's inboard edge (spanwise seam)
        const ch = (us[i+1]-us[i])*q.c, nf = Math.max(1, Math.round(ch/FSP));
        for(let k=0;k<nf;k++){
          const u = us[i] + du + (us[i+1]-us[i]-2*du)*(k+0.5)/nf, v = vs[j] + dv + 0.06/span;
          const a = wsurf(A, B, mode, u, v, side, 0.014);
          fastener(a, mode==='h' ? V3(0, side, 0) : V3(0, 0, side));
        }
      }
    });
  }
  const range = (a, b, n) => { const r = []; for(let i=0;i<=n;i++) r.push(a + (b-a)*i/n); return r; };
  const symT = ts => ts.map(t => PI - t).reverse();

  // fuselage panels (starboard t list mirrored to port), top and belly
  const tS = [-1.5708, -1.25, -0.9, -0.55, -0.2, 0.2, 0.55, 0.9, 1.25, 1.5708];
  const tAll = tS.concat(symT(tS).slice(1));
  panelize(FUS, range(17.5, 11.2, 5), tAll, coveredBy(['can','duct','spine','wings','eng']));
  panelize(FUS, range(11.2, -20.4, 22), tAll, coveredBy(['can','duct','spine','wings','eng','pods']));
  panelize(ENG, range(-8.4, -19.4, 8), range(-PI/2, 3*PI/2, 20), coveredBy(['fus','duct','spine','wings']));
  panelize(CAN, range(11.0, 5.6, 4), range(-0.2, PI+0.2, 8), coveredBy(['fus','spine']));
  // wing / tail panels
  wpanelize(GL[0], GL[1], 'h', [0.0, 0.18, 0.4, 0.62, 0.82, 1.0], range(0.08, 0.98, 4), [1,-1], coveredBy(['fus','duct','eng','pods']));
  wpanelize(mir(GL)[0], mir(GL)[1], 'h', [0.0, 0.18, 0.4, 0.62, 0.82, 1.0], range(0.08, 0.98, 4), [1,-1], coveredBy(['fus','duct','eng','pods']));
  [OW, mir(OW)].forEach(S => {
    wpanelize(S[0], S[1], 'h', [0.14, 0.3, 0.45, 0.56], range(0.08, 0.99, 8), [1], coveredBy(['wings']));
    wpanelize(S[0], S[1], 'h', [0.04, 0.25, 0.48, 0.7], range(0.08, 0.99, 8), [-1], coveredBy(['wings']));
  });
  [ST, mir(ST)].forEach(S => wpanelize(S[0], S[1], 'h', [0.02, 0.3, 0.6, 0.98], range(0.0, 0.98, 4), [1,-1], coveredBy(['eng','fus'])));
  wpanelize(FIN[0], FIN[1], 'v', [0.03, 0.28, 0.5, 0.7], range(0.0, 0.98, 6), [1,-1], coveredBy(['eng','fus','spine']));

  // =====================================================================
  //  CONTROL SURFACES
  // =====================================================================
  [OW, mir(OW)].forEach((S, k) => {
    const sd = k ? -1 : 1;
    // leading-edge slats (4 segments)
    range(0.08, 0.99, 4).forEach((v, i, a) => { if(i < a.length-1) wpatch(S[0], S[1], 'h', 0.0, 0.12, v+0.004, a[i+1]-0.004, 1, body3, 0.02, -0.02, 5, 2); });
    // spoilers (4 segments) and three flap sections, upper and lower
    range(0.1, 0.8, 4).forEach((v, i, a) => { if(i < a.length-1) wpatch(S[0], S[1], 'h', 0.58, 0.69, v+0.004, a[i+1]-0.004, 1, body2, 0.018, -0.02, 2, 2); });
    [[0.08,0.38],[0.385,0.68],[0.685,0.97]].forEach(([v0,v1]) => {
      wpatch(S[0], S[1], 'h', 0.72, 0.985, v0, v1, 1, body2, 0.018, -0.02, 3, 2);
      wpatch(S[0], S[1], 'h', 0.72, 0.985, v0, v1, -1, body2, 0.018, -0.02, 3, 2);
      // flap slot line
      wpatch(S[0], S[1], 'h', 0.715, 0.725, v0, v1, 1, dark, 0.022, -0.02, 1, 2);
    });
    // flap track fairings (canoes) under the wing
    [0.2, 0.45, 0.7].forEach(v => {
      const a = wsurf(S[0], S[1], 'h', 0.55, v, -1), b = wsurf(S[0], S[1], 'h', 1.0, v, -1), q = lerpSec(S[0], S[1], v);
      const L = (q.c*0.6), x0 = a.x;
      fuseLoft([
        {x:x0+0.05, cy:a.y+0.02, cz:a.z, w:0.04, up:0.04, dn:0.04},
        {x:x0-L*0.2, cy:a.y-0.02, cz:a.z, w:0.11, up:0.06, dn:0.16},
        {x:x0-L*0.75, cy:a.y-0.02, cz:a.z, w:0.11, up:0.06, dn:0.15},
        {x:x0-L*1.05, cy:b.y-0.02, cz:a.z, w:0.03, up:0.03, dn:0.03}], body2, 14, 0.3);
    });
    // static dischargers on the trailing edge near the tip
    [0.84, 0.91, 0.975].forEach(v => {
      const e = wsurf(S[0], S[1], 'h', 1.0, v, 1);
      const d = add(cyl(0.012, 0.018, 0.36, 6), dark, e.x - 0.16, e.y, e.z); d.rotation.z = PI/2;
    });
    // wingtip navigation light and team tip band
    const tip = S[1];
    const nl = add(box(0.3, 0.07, 0.08, 0.02), sd > 0 ? navG : navR, tip.x - 0.25, tip.y, tip.z - sd*0.025);
    add(box(0.18, 0.05, 0.05, 0.01), lamp, tip.x - tip.c + 0.12, tip.y, tip.z - sd*0.015);
    wpatch(S[0], S[1], 'h', 0.02, 0.98, 0.9, 0.95, 1, team, 0.024, -0.02, 6, 1);
    wpatch(S[0], S[1], 'h', 0.02, 0.98, 0.9, 0.95, -1, team, 0.024, -0.02, 6, 1);
    // pivot seal strip at the glove junction
    wpatch(S[0], S[1], 'h', 0.0, 0.98, 0.07, 0.078, 1, dark, 0.02, -0.02, 6, 1);
  });
  // rudder (two sections) both sides
  [[0.05,0.48],[0.49,0.95]].forEach(([v0,v1]) => [1,-1].forEach(sd => wpatch(FIN[0], FIN[1], 'v', 0.72, 0.985, v0, v1, sd, body2, 0.016, -0.02, 3, 2)));
  // tailplane hinge strip & dischargers
  [ST, mir(ST)].forEach((S, k) => {
    [0.86, 0.96].forEach(v => { const e = wsurf(S[0], S[1], 'h', 1.0, v, 1); const d = add(cyl(0.012, 0.018, 0.34, 6), dark, e.x - 0.15, e.y, e.z); d.rotation.z = PI/2; });
    wpatch(S[0], S[1], 'h', 0.02, 0.98, 0.93, 0.975, 1, team, 0.022, -0.02, 6, 1);
  });

  // =====================================================================
  //  TEAM MARKINGS
  // =====================================================================
  // forward fuselage, segmented band on both sides
  range(17.2, 11.2, 5).forEach((x, i, a) => { if(i < a.length-1){
    fpatch(FUS, a[i+1]+0.12, x-0.12, -0.08, 0.2, team, 0.03, -0.02, 3, 3);
    fpatch(FUS, a[i+1]+0.12, x-0.12, PI-0.2, PI+0.08, team, 0.03, -0.02, 3, 3);
  }});
  // intake duct outer faces above the glove
  [-1,1].forEach(s => {
    range(8.6, -8.2, 8).forEach((x, i, a) => { if(i < a.length-1){ const L = x - a[i+1] - 0.25; add(box(L, 0.26, 0.03, 0.01), team, (x + a[i+1])/2, 3.78, s*(DUCT_OUT+0.012)); }});
  });
  // engine bay sides behind the glove
  range(-8.7, -12.0, 2).forEach((x, i, a) => { if(i < a.length-1){
    fpatch(ENG, a[i+1]+0.12, x-0.12, 0.23, 0.57, team, 0.03, -0.02, 3, 3);
    fpatch(ENG, a[i+1]+0.12, x-0.12, PI-0.57, PI-0.23, team, 0.03, -0.02, 3, 3);
  }});
  // fin bands, each side
  [1,-1].forEach(sd => {
    wpatch(FIN[0], FIN[1], 'v', 0.01, 0.99, 0.56, 0.66, sd, team, 0.026, -0.02, 8, 1);
    wpatch(FIN[0], FIN[1], 'v', 0.01, 0.99, 0.69, 0.72, sd, team, 0.026, -0.02, 8, 1);
  });
  // white tactical number plate under the cockpit (team edged)
  [-1,1].forEach(s => {
    fpatch(FUS, 15.3, 16.3, s>0 ? -0.42 : PI+0.22, s>0 ? -0.22 : PI+0.42, white, 0.026, -0.02, 2, 2);
  });

  // =====================================================================
  //  COCKPIT GLAZING
  // =====================================================================
  const gl = (x0, x1, t0, t1) => fpatch(CAN, x0, x1, t0, t1, glass, 0.022, -0.03, 6, 6);
  const fr = (x0, x1, t0, t1) => fpatch(CAN, x0, x1, t0, t1, steel, 0.038, -0.02, 6, 4);
  gl(15.5, 16.35, 1.2, 1.94);                       // centre windscreen
  [[0.5,1.16],[PI-1.16,PI-0.5]].forEach(([a,b]) => gl(15.35, 16.25, a, b));  // quarter panes
  [[0.12,0.62],[PI-0.62,PI-0.12]].forEach(([a,b]) => { gl(14.25, 15.2, a, b); gl(12.55, 13.55, a+0.05, b-0.05); gl(13.65, 14.15, a+0.05, b-0.1); });
  // frames
  [1.18, 1.96, PI-1.18, 0.48, PI-0.48].forEach(t => fr(15.35, 16.4, t-0.025, t+0.025));
  fr(15.42, 15.5, 0.45, PI-0.45);
  [[0.1,0.64],[PI-0.64,PI-0.1]].forEach(([a,b]) => { fr(15.2, 15.27, a, b); fr(14.17, 14.25, a, b); fr(13.56, 13.64, a, b); fr(12.47, 12.55, a, b); });
  // overhead crew hatches with small windows
  [[14.3, 15.2],[12.5, 13.5]].forEach(([x0,x1]) => [[0.72,1.48],[PI-1.48,PI-0.72]].forEach(([a,b]) => {
    fr(x0, x1, a, b);
    fpatch(CAN, x0+0.25, x1-0.25, a+0.2, b-0.2, glass, 0.045, -0.01, 2, 2);
  }));
  // wipers
  [-0.25, 0.25].forEach(dz => { const w = add(box(0.03, 0.5, 0.03, 0.005), dark, 16.05, surf(CAN, 16.05, PI/2).y - 0.12, dz); w.rotation.z = 0.9; });

  // =====================================================================
  //  NOSE DETAIL
  // =====================================================================
  // refuelling-probe fairing on the nose top
  fuseLoft([{x:17.9, cy:4.0, w:0.03, up:0.03, dn:0.03}, {x:17.5, cy:4.1, w:0.14, up:0.12, dn:0.12}, {x:16.6, cy:4.2, w:0.16, up:0.14, dn:0.14}, {x:16.3, cy:4.18, w:0.12, up:0.1, dn:0.1}], body2, 14, 0.2);
  // glazed optical bombsight blister under the cockpit
  const BS = [{x:15.6, cy:2.02, w:0.05, up:0.1, dn:0.05}, {x:15.2, cy:1.98, w:0.36, up:0.3, dn:0.2}, {x:14.2, cy:1.98, w:0.38, up:0.3, dn:0.22}, {x:13.5, cy:2.05, w:0.1, up:0.15, dn:0.05}];
  fuseLoft(BS, body2, 20, 0.2);
  fpatch(BS, 14.5, 15.3, -PI/2-0.9, -PI/2+0.9, glass, 0.02, -0.03, 3, 4);
  // pitot probes (L-shaped) and angle-of-attack vanes
  [-1,1].forEach(s => {
    const b = surf(FUS, 17.2, s>0 ? 0.35 : PI-0.35);
    add(box(0.25, 0.1, 0.06, 0.02), steel, b.x, b.y, b.z + s*0.02);
    rod(V3(b.x, b.y, b.z + s*0.03), V3(b.x, b.y, b.z + s*0.28), 0.025, metal, 8);
    rod(V3(b.x-0.02, b.y, b.z + s*0.28), V3(b.x + 0.7, b.y, b.z + s*0.28), 0.02, metal, 8);
    const cv = add(cyl(0.035, 0.035, 0.3, 8), red, b.x + 0.55, b.y, b.z + s*0.28); cv.rotation.z = PI/2;      // pitot cover
    const fl = add(box(0.04, 0.55, 0.012, 0.003), red, b.x + 0.62, b.y - 0.29, b.z + s*0.28);               // remove-before-flight streamer
    const a = surf(FUS, 16.4, s>0 ? -0.15 : PI+0.15);
    add(cyl(0.05, 0.05, 0.03, 10), steel, a.x, a.y, a.z).rotation.x = PI/2;
    const vane = add(box(0.18, 0.06, 0.012, 0.003), dark, a.x + 0.05, a.y, a.z + s*0.06);
    rod(V3(a.x, a.y, a.z), V3(a.x, a.y, a.z + s*0.06), 0.012, dark, 6);
  });
  // IFF / radio antennas on the radome-fuselage joint
  [-1,1].forEach(s => { const a = surf(FUS, 17.0, PI/2 + s*0.5); const ant = add(box(0.3, 0.18, 0.03, 0.01), dark, a.x, a.y + 0.06, a.z); ant.rotation.x = -s*0.5; });
  // radome joint band
  fpatch(FUS, 17.48, 17.62, -PI/2, 3*PI/2, steel, 0.012, -0.02, 1, 24);

  // =====================================================================
  //  ENGINE NOZZLES
  // =====================================================================
  [-1,1].forEach(s => {
    const z0 = s*0.78, y0 = 2.86;
    const sh = add(new THREE.CylinderGeometry(0.7, 0.75, 1.0, 28, 1, true), burnt2, -19.8, y0, z0); sh.rotation.z = PI/2;
    const inn = add(new THREE.CylinderGeometry(0.56, 0.62, 0.8, 24, 1, true), burnt, -19.95, y0, z0); inn.rotation.z = PI/2;
    add(box(0.05, 1.2, 1.2, 0.01), dark, -19.6, y0, z0);
    const ring = add(new THREE.TorusGeometry(0.42, 0.035, 6, 24), steel, -19.75, y0, z0); ring.rotation.y = PI/2;
    const cone = add(cyl(0.05, 0.22, 0.45, 14), steel, -19.85, y0, z0); cone.rotation.z = PI/2;
    [0, 1, 2, 3].forEach(i => { const a = i*PI/2 + PI/4; const sp = add(box(0.04, 0.4, 0.03, 0.005), steel, -19.75, y0 + Math.sin(a)*0.22, z0 + Math.cos(a)*0.22); sp.rotation.x = PI/2 - a; });
    const lip = add(new THREE.TorusGeometry(0.72, 0.04, 6, 28), burnt2, -20.3, y0, z0); lip.rotation.y = PI/2;
    const N = 20;
    for(let i=0;i<N;i++){
      const a = i/N*2*PI;
      const pt = add(box(0.6, 0.035, 0.22, 0.01), burnt, -20.55, y0 + Math.sin(a)*0.66, z0 + Math.cos(a)*0.66);
      pt.rotation.x = PI/2 - a;
      const sl = add(box(0.62, 0.05, 0.04, 0.008), steel, -20.55, y0 + Math.sin(a+PI/N)*0.68, z0 + Math.cos(a+PI/N)*0.68);
      sl.rotation.x = PI/2 - a - PI/N;
    }
    // actuator fairings on the nozzle shroud
    [0.5, 2.6, 4.2].forEach(a => { const af = add(box(0.7, 0.08, 0.1, 0.02), burnt2, -19.85, y0 + Math.sin(a)*0.75, z0 + Math.cos(a)*0.75); af.rotation.x = PI/2 - a; });
  });

  // =====================================================================
  //  TAIL TURRET AND RADAR
  // =====================================================================
  const bb = add(new THREE.SphereGeometry(0.36, 20, 14), body2, -20.6, 3.86, 0);
  add(box(0.25, 0.2, 0.4, 0.04), steel, -20.92, 3.84, 0);
  [-0.09, 0.09].forEach(dz => {
    const g = add(cyl(0.045, 0.05, 0.36, 10), dark, -21.06, 3.84, dz); g.rotation.z = PI/2;
    const mz = add(cyl(0.06, 0.06, 0.08, 10), steel, -21.19, 3.84, dz); mz.rotation.z = PI/2;
  });
  // radar fairing above the guns at the base of the rudder
  const RF = [{x:-19.2, cy:4.42, w:0.08, up:0.06, dn:0.06}, {x:-19.5, cy:4.42, w:0.26, up:0.24, dn:0.24}, {x:-20.2, cy:4.42, w:0.28, up:0.26, dn:0.26}, {x:-20.55, cy:4.42, w:0.18, up:0.16, dn:0.16}, {x:-20.68, cy:4.42, w:0.04, up:0.04, dn:0.04}];
  fuseLoft(RF, body2, 20, 0.15);
  fpatch(RF, -20.66, -20.35, -PI/2, 3*PI/2, diel, 0.012, -0.02, 2, 16);
  // fin tip antenna cap and tail light
  fuseLoft([{x:-16.9, cy:10.95, w:0.03, up:0.03, dn:0.03}, {x:-17.3, cy:10.97, w:0.12, up:0.1, dn:0.1}, {x:-19.7, cy:10.97, w:0.12, up:0.1, dn:0.1}, {x:-20.1, cy:10.96, w:0.04, up:0.04, dn:0.04}], diel, 14, 0.25);
  add(box(0.12, 0.08, 0.08, 0.02), lamp, -20.12, 10.96, 0);
  [-19.4, -19.6].forEach(x => { const d = add(cyl(0.012, 0.018, 0.34, 6), dark, x - 0.3, 10.9, 0); d.rotation.z = PI/2; });

  // =====================================================================
  //  KH-22 MISSILE ON THE BELLY PYLON
  // =====================================================================
  function kh22(mx0, my, mz, pf, pb, ptop){
    const ml = 11.65, mr = 0.46;
    const prof = [];
    for(let i=0;i<=10;i++){ const k = i/10; prof.push(new THREE.Vector2(Math.max(0.001, mr*Math.sqrt(1-(1-k)*(1-k))), 2.4*(1-k))); }
    const ng = new THREE.LatheGeometry(prof, 24); ng.rotateZ(-PI/2);
    add(ng, radome, mx0 - 2.4, my, mz);
    const bd = add(cyl(mr, mr, ml-3.0, 24), white, mx0 - 2.4 - (ml-3.0)/2, my, mz); bd.rotation.z = PI/2;
    const bt = add(cyl(mr, mr*0.8, 0.6, 24), white, mx0 - ml + 0.3, my, mz); bt.rotation.z = PI/2;
    const nz = add(cyl(0.3, 0.34, 0.25, 18), burnt, mx0 - ml - 0.05, my, mz); nz.rotation.z = PI/2;
    const nzi = add(cyl(0.22, 0.22, 0.02, 14), dark, mx0 - ml - 0.18, my, mz); nzi.rotation.z = PI/2;
    // section joints and a team band
    [mx0-2.5, mx0-4.8, mx0-7.4].forEach(x => { const r = add(cyl(mr+0.01, mr+0.01, 0.05, 24), steel, x, my, mz); r.rotation.z = PI/2; });
    const tb = add(cyl(mr+0.012, mr+0.012, 0.3, 24), team, mx0-3.2, my, mz); tb.rotation.z = PI/2;
    // delta mid wings
    [-1,1].forEach(s => {
      const w = add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(-2.4,0), new THREE.Vector2(-2.3,1.05), new THREE.Vector2(-1.7,1.05)]), {depth:0.05, bevelEnabled:false}), white, mx0-5.2, my, mz + s*0.42);
      w.rotation.x = s>0 ? PI/2 : -PI/2;
    });
    // cruciform tail: horizontal stabilisers, upper fin, folded ventral fin
    [-1,1].forEach(s => {
      const t = add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0,0), new THREE.Vector2(-1.2,0), new THREE.Vector2(-1.3,0.7), new THREE.Vector2(-0.9,0.7)]), {depth:0.04, bevelEnabled:false}), white, mx0-9.8, my, mz + s*0.42);
      t.rotation.x = s>0 ? PI/2 : -PI/2;
    });
    extrude([[mx0-9.8,my+0.42],[mx0-11.0,my+0.42],[mx0-11.05,my+0.62],[mx0-10.6,my+0.62]], 0.04, white, mz, K.root, 0.005);
    const vf = add(box(1.2, 0.04, 0.6, 0.01), white, mx0-10.5, my-0.36, mz + 0.3); vf.rotation.x = 0.3;
    // pylon and sway braces
    extrude([[pf, my+0.4],[pf-0.6, ptop],[pb+0.4, ptop],[pb, my+0.4]], 0.3, body2, mz, K.root, 0.04);
    [pf-0.9, pb+0.9].forEach(x => [-1,1].forEach(s => rod(V3(x, my+0.62, mz + s*0.1), V3(x, my+0.38, mz + s*0.3), 0.03, steel, 6)));
    add(box(pf-pb-1.2, 0.06, 0.12, 0.02), steel, (pf+pb)/2, my+mr+0.02, mz);
    // radar seeker joint and guidance antennas on the nose
    [-1,1].forEach(s => add(box(0.3, 0.04, 0.12, 0.01), dark, mx0-3.6, my, mz + s*(mr+0.01)));
  }
  kh22(6.4, 1.06, 0, 5.2, -3.0, 1.95);                     // belly station
  [-1,1].forEach(s => kh22(3.6, 2.25, s*6.1, -0.6, -6.2, 3.15));   // glove stations

  // =====================================================================
  //  SMALL DETAIL
  // =====================================================================
  // auxiliary blow-in doors on the outer face of each intake duct
  [-1,1].forEach(s => {
    [2.45, 3.0].forEach(y => [7.9, 7.3, 6.7, 6.1].forEach(x => {
      add(box(0.5, 0.42, 0.03, 0.01), body2, x, y, s*(DUCT_OUT+0.012));
      [-0.09, 0, 0.09].forEach(dy => add(box(0.4, 0.04, 0.03, 0.006), steel, x, y + dy, s*(DUCT_OUT+0.022)));
    }));
  });
  // cooling vents and scoops on the engine bay
  [-1,1].forEach(s => {
    range(-13.4, -16.4, 5).forEach(x => {
      const a = surf(ENG, x, s>0 ? -0.55 : PI+0.55, 0.012);
      const v = add(box(0.36, 0.06, 0.16, 0.01), dark, a.x, a.y, a.z); orient(v, V3(0, a.y - interp(ENG, x).cy, a.z));
    });
    [-13.0, -15.0].forEach(x => {
      const a = surf(ENG, x, s>0 ? 0.95 : PI-0.95, 0.0);
      const sc = add(box(0.6, 0.16, 0.22, 0.04), body2, a.x, a.y, a.z); orient(sc, V3(0, a.y - interp(ENG, x).cy, a.z));
      const mo = add(box(0.04, 0.1, 0.16, 0.01), intake, a.x + 0.3, a.y + 0.03, a.z); orient(mo, V3(0, a.y - interp(ENG, x).cy, a.z));
    });
  });
  // blade antennas on the spine and belly
  [[3.5, 1], [-1.5, 1], [-6.5, 1]].forEach(([x]) => {
    const a = surf(SPN, x, PI/2);
    add(box(0.3, 0.05, 0.14, 0.02), steel, a.x, a.y, 0);
    const b = add(box(0.36, 0.45, 0.04, 0.01), dark, a.x - 0.05, a.y + 0.24, 0); b.rotation.z = 0.25;
  });
  [12.4, -6.0, -8.5].forEach(x => {
    const a = surf(FUS, x, -PI/2);
    add(box(0.3, 0.05, 0.14, 0.02), steel, a.x, a.y, 0);
    const b = add(box(0.32, 0.4, 0.04, 0.01), dark, a.x - 0.05, a.y - 0.22, 0); b.rotation.z = -0.25;
  });
  // whip antenna behind the canopy
  { const a = surf(CAN, 10.2, PI/2); add(cyl(0.06, 0.08, 0.06, 10), steel, a.x, a.y + 0.02, 0); rod(V3(a.x, a.y + 0.04, 0), V3(a.x - 0.5, a.y + 0.9, 0), 0.012, dark, 6); }
  // anti-collision beacons, top and bottom
  [[-0.5, SPN, PI/2, 1], [-4.5, ENG, -PI/2, -1]].forEach(([x, st, t, d]) => {
    const a = surf(st, x, t);
    add(cyl(0.12, 0.12, 0.05, 14), steel, a.x, a.y + d*0.02, 0);
    const dome = add(new THREE.SphereGeometry(0.1, 12, 8, 0, 2*PI, 0, PI/2), navR, a.x, a.y + d*0.04, 0); if(d < 0) dome.rotation.x = PI;
  });
  // landing lights in the glove leading edge
  [-1,1].forEach(s => {
    const a = wsurf(GL[0], GL[1], 'h', 0.004, 0.17, -1), q = s>0 ? a : V3(a.x, a.y, -a.z);
    add(box(0.12, 0.2, 0.36, 0.03), steel, q.x - 0.02, q.y, q.z);
    const l = add(cyl(0.09, 0.09, 0.03, 12), lamp, q.x + 0.04, q.y, q.z); l.rotation.z = PI/2;
  });
  // static ports on the nose
  [-1,1].forEach(s => [16.0, 15.6].forEach(x => { const a = surf(FUS, x, s>0 ? 0.25 : PI-0.25, 0.01); const c = add(cyl(0.045, 0.045, 0.02, 10), steel, a.x, a.y, a.z); c.rotation.x = PI/2; }));
  // ECM / RWR dielectric fairings at the fin root
  [-1,1].forEach(s => {
    const a = wsurf(FIN[0], FIN[1], 'v', 0.08, 0.06, s);
    const f = add(box(1.1, 0.3, 0.12, 0.05), diel, a.x - 0.5, a.y, a.z);
  });
  // gear pod panels
  PODS.forEach(st => panelize(st, range(0.8, -10.8, 6), range(-PI/2, 3*PI/2, 8), coveredBy(['wings','fus','duct'])));
  // spine panels
  panelize(SPN, range(5.0, -13.0, 9), range(0.1, PI-0.1, 4), coveredBy(['fus','wings','can']));

  // crew boarding ladder on the port side up to the rear crew hatches
  {
    const top = surf(CAN, 13.0, PI - 0.56, 0.02), zb = -2.65;
    [12.75, 13.25].forEach(x => {
      rod(V3(x, 0.02, zb), V3(x, top.y, top.z - 0.03), 0.035, yellow, 8);
      add(box(0.16, 0.04, 0.22, 0.01), tyre, x, 0.02, zb);
      add(box(0.06, 0.18, 0.08, 0.01), tyre, x, top.y + 0.02, top.z + 0.02);
    });
    for(let k=1;k<=12;k++){ const f = k/13; add(box(0.5, 0.035, 0.07, 0.008), yellow, 13.0, f*top.y, zb + (top.z - 0.03 - zb)*f); }
  }
  // wheel chocks
  [-1,1].forEach(s => {
    [[GX+1.3+0.52, 0.6], [GX-1.3-0.52, -0.6]].forEach(([x, r]) => { const c = add(box(0.26, 0.2, 0.95, 0.03), yellow, x, 0.1, s*GZ); c.rotation.z = r*0; });
  });
  [NX+0.08+0.49, NX+0.08-0.49].forEach(x => add(box(0.26, 0.2, 0.9, 0.03), yellow, x, 0.1, 0));
}});
